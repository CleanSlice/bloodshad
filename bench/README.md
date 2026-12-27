# When can a user toggle a button?

The [interactive comparison](https://cleanslice.github.io/bloodshad/#benchmarks) uses the [recorded samples](results.json) for three independent implementations of the same list. Run the experiment on your target device before choosing an approach. The results describe small test pages served from memory over localhost. A production application has its own network, stylesheet, fonts, layout and event handlers.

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

- [Bloodshad](main.blood) renders the public `bloodshad.toggle` component with a native release build. The production [adapter](../runtime/bloodshad.js) delegates events to the full consumer Wasm module. It marks readiness after mounting.
- [React](react.mjs) uses a production [renderToString](https://react.dev/reference/react-dom/server/renderToString) render, [hydrateRoot](https://react.dev/reference/react-dom/client/hydrateRoot), one state hook per button and a layout effect on the list for readiness.
- [Vue](vue.mjs) uses [server rendering](https://vuejs.org/api/ssr.html) and [createSSRApp hydration](https://vuejs.org/guide/scaling-up/ssr.html) with one ref per button and the list’s mounted hook for readiness.

The fixture checks all button labels and initial states, exercises a press and release, rejects browser errors and warnings, and verifies compressed response sizes. Every page preloads its JS module. Bloodshad also preloads its Wasm file. React and Vue clients are minified production bundles. The Bloodshad client is the distributed JS and Wasm pair.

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

Chromium 161 on an Apple M5 Pro, 33 measured visits per case. All times below are milliseconds from navigation start, rounded to a tenth. The runtime and the control share the same list of 1,000 buttons.

| Milestone | Standard HTTP on localhost | Cross-origin isolated |
| --- | ---: | ---: |
| Control, first inline script | 3.2 | 25.4 |
| Control, deferred marker with no interaction | 10.8 | 32.4 |
| Previous adapter, interactive | 14.2 | 39.7 |
| New adapter with preloads, interactive | 13.0 | 37.8 |
| React, interactive | 19.1 | 45.3 |
| Vue, interactive | 18.1 | 43.5 |

The isolated control passed 30 ms before any application work was added. The new loader saved 1.9 ms in that profile and 1.2 ms on ordinary HTTP. The ordinary HTTP result describes a separate hosting profile. These figures measure the fixture only, including the browser’s navigation costs.

React rendered the list to HTML in less time, Vue updated a pressed state in less time and both transferred fewer bytes. The full Bloodshad Wasm module alone took 217.0 kB compressed. A slower network can change the order of the startup results.
