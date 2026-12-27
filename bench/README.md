# When can a user toggle a button?

The [interactive comparison](https://cleanslice.github.io/bloodshad/#benchmarks) uses the [recorded samples](results.json) for six versions of the same list. Four use library components. Two measure custom buttons in React and Vue. Run the experiment on your target device before choosing an approach. The results describe small test pages served from memory over localhost. A production application has its own network, stylesheet, fonts, layout and event handlers.

## Reproduce the experiment

Use a current checkout with Git tags available, Blood 0.0.25, LLVM, LLD and Node 22. The adapter diagnostic reads the old `v0.2.0` tag without checking it out. Run from the repository root with other CPU-intensive work paused.

```sh
npm ci
npm ci --prefix bench
npx playwright install chromium
make build
npm --prefix bench run measure
```

The script writes `.build/bench/report.json` with the environment, raw per-visit measurements, summary rows and diagnostics. Use `npm --prefix bench run measure -- --quick` for a three-sample smoke test only. Review a complete run before copying the report to `bench/results.json` and running `make verify`. The native site builder consumes the report. The upstream components, their build tools and their dependencies live only in this optional benchmark package.

## Workload

Each page contains 1, 100 or 1,000 independently toggleable buttons. Each starts released and exposes a label, a button type and an ARIA pressed state. Every implementation has the same two CSS rules for size and active color. The test includes the components’ actual HTML attributes and class names but leaves out all library stylesheets, including Bloodshad CSS and Tailwind. The byte totals describe this workload. A fully styled application will have a different download size.

### Library components

- [Bloodshad](main.blood) renders the public `bloodshad.toggle` component with a native release build. The production [adapter](../runtime/bloodshad.js) delegates events to the default [full client](../runtime/main.blood) or the optional [Core client](../runtime/core/main.blood). Both builds use the same native rendering samples because only the browser binary changes. Each is timed in separate browser visits and signals readiness after mounting. Core includes the cost of the module selection meta tag.
- [shadcn/ui](shadcn.mjs) uses the registry’s [React Toggle](https://github.com/shadcn-ui/ui/blob/7d685c2bd1f478c9227ccf762c5724d98d15bbcd/apps/v4/registry/new-york-v4/ui/toggle.tsx) with Radix UI. It uses the same React renderer, hydration and ready signal as the React baseline.
- [shadcn-vue](shadcn-vue.mjs) uses the registry’s [Vue Toggle](https://github.com/unovue/shadcn-vue/tree/834601f3d2dc8ac892d6a6966e00f1711051c706/apps/v4/registry/new-york-v4/ui/toggle) with Reka UI. It uses the same Vue renderer, hydration and ready signal as the Vue baseline.

Both registry components use their default size and variant and manage their own state. Their wrappers and primitives do work beyond flipping a single attribute. The [build step](registry.mjs) verifies the [pinned sources and MIT licenses](vendor/sources.json) and compiles the TSX and Vue files for server and browser ahead of measurement. Each package uses its original version of `cn`. Browser checks verify the default classes and the primitive’s state in addition to the shared checks below.

### Framework baselines

- [React](react.mjs) uses a production [renderToString](https://react.dev/reference/react-dom/server/renderToString) render, [hydrateRoot](https://react.dev/reference/react-dom/client/hydrateRoot), one state hook per button and a layout effect on the list for readiness.
- [Vue](vue.mjs) uses [server rendering](https://vuejs.org/api/ssr.html) and [createSSRApp hydration](https://vuejs.org/guide/scaling-up/ssr.html) with one ref per button and the list’s mounted hook for readiness.

These last two rows help isolate the incremental work of the shadcn components in this specific list. Their results say little about a complex screen with menus, focus management or form validation.

### Shared checks

The fixture checks all button labels and initial states, exercises a press and release, rejects browser errors and warnings, and verifies compressed response sizes. Every page preloads its JS module. Bloodshad also preloads its Wasm file. React and Vue clients are minified production bundles. Each Bloodshad page uses the distributed JS module and one Wasm file built with `--release --opt z --lto full`.

## Reading the measurements

- **Startup** measures navigation start to observation of the ready attribute with `performance.now()` in Chromium. The server delivers pre-rendered HTML, so startup excludes server rendering. Each visit uses a fresh browser context at 1280 × 800 with no throttling, HTTP caching disabled and gzip at level 9. The browser stays open between visits. This metric excludes any wait for a subsequent paint.
- **Isolated** repeats startup with `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp`. The test checks the actual isolation flag. This changes browser startup costs and allows finer clock resolution. Compare values within a column.
- **Click** measures a programmatic click to the observed change in `aria-pressed` using the isolated clock. After a warm-up pair, the test performs five press/release pairs on animation frames, moving through the list when possible. The result is the median of per-visit medians. It excludes hardware input latency and paint.
- **Render** measures complete HTML list generation in memory. Each engine gets 20 warm-up batches followed by 33 measured batches. A batch produces 1,000 buttons across one or more lists and consumes each string’s length. Divide by lists per batch to get time per list. Compilation, process startup, disk I/O and transport are excluded.
- **Gzip** is the sum of encoded response bodies for the document with inline styles, client JS and any Wasm. The table uses decimal kB. Headers and transport overhead are excluded.

The [runner](measure.mjs) rotates the order of the clients and alternates which hosting profile runs first. It drops one warm-up navigation per case and retains 33 samples for each size, implementation and profile. The graph uses the median, rounded for display. Relative time savings are calculated from unrounded medians. Small differences can be noise. The site calculates the startup percentages against the two registry components using the standard hosting profile. The two framework baselines are separate. The 1,000-toggle list is a stress test. Switch to a single toggle to see the fixed cost of each client. See `readyQ1` and `readyQ3` for the middle half of the startup observations.

## Diagnosing startup

For 1,000 buttons the same run includes two extra pages.

- `baseline` loads the adapter from the v0.2.0 Git tag without either preload using the same Wasm binary and rendered list. Compare it to the new loader within each hosting profile.
- `control` renders the same list with a marker-only module. There is no Wasm or interaction. The first inline script records the time already spent navigating. A second timestamp shows when the browser executes the deferred module. This estimates browser overhead and is excluded from the interactive rankings.

The [initial measurement](https://github.com/CleanSlice/bloodshad/blob/1fe2806/bench/results.json) used isolation for all browser timings. Use the paired baseline in the current report for a before-and-after comparison. Changing the hosting profile alone can move the result substantially.

### Recorded run · 2026-12-27

Chromium 161 on an Apple M5 Pro, 33 measured visits per case. All times below are milliseconds from navigation start, rounded to a tenth. Every row uses 1,000 buttons.

| Milestone | Standard HTTP on localhost | Cross-origin isolated |
| --- | ---: | ---: |
| Control, first inline script | 3.2 | 25.5 |
| Control, deferred marker with no interaction | 10.9 | 32.5 |
| Previous adapter with the current full Wasm, interactive | 13.6 | 38.7 |
| Bloodshad, interactive | 12.7 | 34.9 |
| Bloodshad Core, interactive | 12.4 | 36.9 |
| shadcn/ui, interactive | 26.6 | 51.4 |
| shadcn-vue, interactive | 53.2 | 82.8 |
| React only, interactive | 18.8 | 43.8 |
| Vue only, interactive | 18.1 | 42.7 |

The isolated control passed 30 ms without any application logic. These figures describe the fixture, including navigation. The small difference between the two Bloodshad medians on localhost falls within the spread of the samples.

### Interpreting the 1,000-toggle test

Among the library builds, Core reached readiness first on standard localhost. The default Bloodshad build took 52% less time to reach readiness than shadcn/ui and 76% less than shadcn-vue. The latter transferred the fewest bytes of the library builds and produced the quickest click-to-DOM change at 107.5 µs, compared with 137.5 µs for Bloodshad, 145 µs for Core and 250 µs for shadcn/ui. These measurements exclude painting. They do not establish a speed ranking for a full application.

### Transfer size

Each column shows gzip-compressed bytes, including the inline style rules in the HTML. These pages omit application-specific styles, fonts and images. The earlier [v0.2.1 measurements](https://github.com/CleanSlice/bloodshad/blob/v0.2.1/bench/results.json) provide a comparison with the previous release. That row is separate from the adapter diagnostic above.

| Build | HTML | JS | Wasm | Total |
| --- | ---: | ---: | ---: | ---: |
| Bloodshad 0.2.1 | 6,434 | 3,862 | 216,980 | 227,276 |
| Bloodshad 0.3.0 | 6,434 | 3,862 | 146,078 | 156,374 |
| Bloodshad Core 0.3.0 | 6,468 | 3,862 | 47,405 | 57,735 |
| shadcn/ui | 9,094 | 82,803 | 0 | 91,897 |
| shadcn-vue | 9,336 | 44,614 | 0 | 53,950 |
| React only | 6,312 | 69,144 | 0 | 75,456 |
| Vue only | 6,310 | 28,304 | 0 | 34,614 |

The default module includes the full event dispatcher. Core covers common controls and omits the [advanced handlers](../README.md#choose-the-smallest-client-for-your-page). Both support the independent toggles used here. The framework baselines use only their client frameworks and the fixture components. A slower network can change the order of the startup results.

The [previous run](https://github.com/CleanSlice/bloodshad/blob/v0.3.0/bench/results.json) compared the two Bloodshad builds with the framework baselines. The current run measures all six clients together.

## Network test

How much does the download matter on a first visit? After setup, run the following command from the project root.

```sh
npm --prefix bench run measure -- --network
```

This separate [recording](network.json) uses the same four library builds, markup, gzip responses and readiness checks. Chromium emulates a 10 Mbps download, 2 Mbps upload and 80 ms latency on localhost. There is no CPU throttling or cross-origin isolation. The test rotates the builds, discards one warm-up per case and measures 15 visits in fresh browser contexts. The runner writes `.build/bench/network.json` separately from the main report.

Median milliseconds from navigation start on the same machine as the local test. The first three columns measure readiness at different list sizes. The last column shows when Chromium first painted any page content for the largest list.

| Build | Ready, 1 toggle | Ready, 100 | Ready, 1,000 | First contentful paint, 1,000 |
| --- | ---: | ---: | ---: | ---: |
| Bloodshad | 296.4 | 295.8 | 296.2 | 104.0 |
| Bloodshad Core | 216.6 | 217.5 | 216.7 | 104.0 |
| shadcn/ui | 253.6 | 256.8 | 260.7 | 104.0 |
| shadcn-vue | 217.8 | 229.8 | 264.5 | 104.0 |

The browser can paint the server-rendered buttons while the client downloads. Core reached readiness first with 1,000 toggles under this profile. The full Bloodshad client finished after both shadcn implementations. It includes handlers that the toggle list never calls. The local startup percentages on the homepage apply only to the unthrottled profile.

This is a lab simulation. It does not cover repeat visits, connection setup to a public host, mobile CPU limits or a complete application. [First contentful paint](https://web.dev/articles/fcp) records the first visible content. [Interaction to Next Paint](https://web.dev/articles/inp) covers the response through visual feedback. The click-to-DOM column in the local test stops earlier.
