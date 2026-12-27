# When can a user toggle a button?

The [interactive comparison](https://cleanslice.github.io/bloodshad/#benchmarks) uses the [recorded samples](results.json) for three implementations of the same list, including both Bloodshad client builds. Run the experiment on your target device before choosing an approach. The results describe small test pages served from memory over localhost. A production application has its own network, stylesheet, fonts, layout and event handlers.

## Reproduce the experiment

Use a checkout with the `v0.2.0` tag, Blood 0.0.25, LLVM, LLD and Node 22. Run from the repository root with other CPU-intensive work paused.

```sh
npm ci
npm ci --prefix bench
npx playwright install chromium
make build
npm --prefix bench run measure
```

The script writes `.build/bench/report.json` with the environment, raw per-visit measurements, summary rows and diagnostics. Use `npm --prefix bench run measure -- --quick` for a three-sample smoke test only. Review a complete run before copying the report to `bench/results.json` and running `make verify`. The native site builder consumes the report. React, Vue and esbuild live only in this optional benchmark package.

## Workload

Each page contains 1, 100 or 1,000 independently toggleable buttons. Each starts released and exposes a label, a button type and an ARIA pressed state. The same two CSS rules control size and active color. There are no component libraries on top of React or Vue.

- [Bloodshad](main.blood) renders the public `bloodshad.toggle` component with a native release build. The production [adapter](../runtime/bloodshad.js) delegates events to the default [full client](../runtime/main.blood) or the optional [Core client](../runtime/core/main.blood). Both builds use the same native rendering samples because only the browser binary changes. Each is timed in separate browser visits and signals readiness after mounting. Core includes the cost of the module selection meta tag.
- [React](react.mjs) uses a production [renderToString](https://react.dev/reference/react-dom/server/renderToString) render, [hydrateRoot](https://react.dev/reference/react-dom/client/hydrateRoot), one state hook per button and a layout effect on the list for readiness.
- [Vue](vue.mjs) uses [server rendering](https://vuejs.org/api/ssr.html) and [createSSRApp hydration](https://vuejs.org/guide/scaling-up/ssr.html) with one ref per button and the list’s mounted hook for readiness.

The fixture checks all button labels and initial states, exercises a press and release, rejects browser errors and warnings, and verifies compressed response sizes. Every page preloads its JS module. Bloodshad also preloads its Wasm file. React and Vue clients are minified production bundles. Each Bloodshad page uses the distributed JS module and one Wasm file built with `--release --opt z --lto full`.

## Reading the measurements

- **Startup** measures navigation start to observation of the ready attribute with `performance.now()` in Chromium. The server delivers pre-rendered HTML, so startup excludes server rendering. Each visit uses a fresh browser context at 1280 × 800 with no throttling, HTTP caching disabled and gzip at level 9. The browser stays open between visits. This metric excludes any wait for a subsequent paint.
- **Isolated** repeats startup with `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp`. The test checks the actual isolation flag. This changes browser startup costs and allows finer clock resolution. Compare values within a column.
- **Click** measures a programmatic click to the observed change in `aria-pressed` using the isolated clock. After a warm-up pair, the test performs five press/release pairs on animation frames, moving through the list when possible. The result is the median of per-visit medians. It excludes hardware input latency and paint.
- **Render** measures complete HTML list generation in memory. Each engine gets 20 warm-up batches followed by 33 measured batches. A batch produces 1,000 buttons across one or more lists and consumes each string’s length. Divide by lists per batch to get time per list. Compilation, process startup, disk I/O and transport are excluded.
- **Gzip** is the sum of encoded response bodies for the document with inline styles, client JS and any Wasm. The table uses decimal kB. Headers and transport overhead are excluded.

The [runner](measure.mjs) rotates the order of the clients and alternates which hosting profile runs first. It drops one warm-up navigation per case and retains 33 samples for each size, implementation and profile. The graph uses the median, rounded for display. Relative time savings are calculated from unrounded medians. Small differences can be noise. See `readyQ1` and `readyQ3` for the middle half of the startup observations.

## Diagnosing startup

For 1,000 buttons the same run includes two extra pages.

- `baseline` loads the adapter from the v0.2.0 Git tag without either preload using the same Wasm binary and rendered list. Compare it to the new loader within each hosting profile.
- `control` renders the same list with a marker-only module. There is no Wasm or interaction. The first inline script records the time already spent navigating. A second timestamp shows when the browser executes the deferred module. This estimates browser overhead and is excluded from the interactive rankings.

The [initial measurement](https://github.com/CleanSlice/bloodshad/blob/1fe2806/bench/results.json) used isolation for all browser timings. Use the paired baseline in the current report for a before-and-after comparison. Changing the hosting profile alone can move the result substantially.

### Recorded run · 2026-12-27

Chromium 161 on an Apple M5 Pro, 33 measured visits per case. All times below are milliseconds from navigation start, rounded to a tenth. Every row uses 1,000 buttons.

| Milestone | Standard HTTP on localhost | Cross-origin isolated |
| --- | ---: | ---: |
| Control, first inline script | 3.2 | 26.0 |
| Control, deferred marker with no interaction | 10.7 | 33.1 |
| Previous adapter with the current full Wasm, interactive | 13.5 | 38.7 |
| Bloodshad, interactive | 12.5 | 37.3 |
| Bloodshad Core, interactive | 12.2 | 36.6 |
| React, interactive | 18.5 | 43.9 |
| Vue, interactive | 17.9 | 43.6 |

The isolated control passed 30 ms without any application logic. These figures describe the fixture, including navigation. The small difference between the two Bloodshad medians on localhost falls within the spread of the samples.

### Transfer size

Each column shows gzip-compressed bytes, including the inline style rules in the HTML. These pages omit application-specific styles, fonts and images. The earlier [v0.2.1 measurements](https://github.com/CleanSlice/bloodshad/blob/v0.2.1/bench/results.json) provide a comparison with the previous release. That row is separate from the adapter diagnostic above.

| Build | HTML | JS | Wasm | Total |
| --- | ---: | ---: | ---: | ---: |
| Bloodshad 0.2.1 | 6,434 | 3,862 | 216,980 | 227,276 |
| Bloodshad 0.3.0 | 6,434 | 3,862 | 146,078 | 156,374 |
| Bloodshad Core 0.3.0 | 6,468 | 3,862 | 47,405 | 57,735 |
| React | 6,312 | 69,144 | 0 | 75,456 |
| Vue | 6,310 | 28,304 | 0 | 34,614 |

The default module includes the full event dispatcher. Core covers common controls and omits the [advanced handlers](../README.md#choose-the-smallest-client-for-your-page). Both support the independent toggles used here. React and Vue use just their client frameworks and the fixture components. Both rendered HTML in less time than Bloodshad in this run, and Vue used the fewest bytes and updated the DOM in less time. A slower network can change the order of the startup results.
