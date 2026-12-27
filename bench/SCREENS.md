# Screen benchmarks

These fixtures compare three isolated workflows built with Bloodshad, shadcn/ui and shadcn-vue. They share the same data, viewport, stylesheet and first action. They measure small pages served over loopback. Results depend on the device, Chromium build, fixture, application state, and the work performed by the component libraries.

## Reproduce

Run from the repository root with Blood 0.0.25, LLVM, LLD, Node 22 and npm installed. Close other CPU-intensive applications first.

```sh
npm ci
npm ci --prefix bench
npx playwright install chromium
make build
npm --prefix bench run screens
```

For a three-sample smoke test, use `npm --prefix bench run screens -- --quick`. Both commands replace `.build/bench/screens.json`. Publish only a reviewed full run with `quick: false`. The [Toggle comparison](README.md) has separate commands and results.

## Workloads

| Screen | Visible content and first trusted Enter | Bloodshad client | Additional verification outside timing |
| --- | --- | --- | --- |
| Dashboard | Switch from May to June. Each panel contains three metric cards and eight recent invoices. | Core | Compare all values and rows and switch back. |
| Authentication | Reveal the password field on a required email and password form. | Core | Reject empty fields, fill synthetic values, hide the password, verify the value survives and submit for local validation. |
| Data Table | Sort 100 invoices by numeric amount ascending with ten rows per page. | Full | Compare the ordered rows, move forward, filter, select and remove a row, then hide a column. |

[Shared fixtures](screens/fixtures.mjs) contain synthetic records. Both tab panels are server-rendered and stay mounted. The form starts empty. The table starts sorted by invoice number. Data stays on the page and the form never contacts an authentication service.

[Blood code](screens.blood) calls public Tabs, Card, Table, Form, Input, Password Input, Button and Data Table APIs. The page loads the production adapter and explicitly selects `bloodshad-core.wasm` or `bloodshad-full.wasm` through `meta[name=bloodshad-module]`. The Full build includes the table event handler. Both clients come from the same checkout.

[React and Vue views](screens/views.mjs) compose the registry's Tabs, Card, Table, Button and Input components. They use framework state for the password and table interactions. Sorting, filtering, pagination, column visibility and selection run in shared application code. The fixture uses the registry's Table primitives without a separate table engine. The Bloodshad Data Table uses its own built-in state and rendering logic. Client code and rendering strategies differ across the three implementations.

The [registry manifest](vendor/screens.json) records upstream paths, revisions, SHA-256 digests and local MIT notices for [shadcn/ui](../licenses/shadcn-ui.txt) and [shadcn-vue](../licenses/shadcn-vue.txt). The runner checks the files before building. [Compilation](screens/compile.mjs) imports the required components for each page, runs production React and Vue SSR, and bundles minified browser modules. The original registry class strings stay in the output. All pages use [one inline stylesheet](screens/screen.css) without Tailwind or a library stylesheet. Bundle sizes cover these fixtures only.

## Measurements

- **Server render** (`renderMs`) measures a complete component tree rendered to an HTML string from in-memory inputs. The native Blood renderer is a release build. React uses `renderToString` and Vue awaits its server renderer. Each observation averages five renders, checking output length. The runner discards 20 warmup batches, then retains 33 per case. Compilation, process startup, fixture decoding, page shell construction, embedding framework hydration inputs, compression and HTTP are outside the render timer.
- **First Contentful Paint** (`fcpMs`) comes from Chromium's `first-contentful-paint` performance entry. The navigation serves pre-rendered content. FCP measures the first content painted since navigation, which may precede hydration or follow client readiness.
- **Ready** (`readyMs`) starts at navigation and ends at a common observer of the document readiness marker. Bloodshad sets it when the adapter is installed and Wasm is ready. React sets it from the root layout effect and Vue from the mounted hook. This marker describes client setup. A subsequent action verifies the behavior.
- **DOM response** (`domMs`) runs from the trusted Enter keydown timestamp to the mutation observer callback that sees the selected tab, revealed password type or ascending sort header. This includes event dispatch and scheduling. The callback can run before painting.
- **First-input duration** (`eventMs`) is the [Event Timing](https://www.w3.org/TR/event-timing/) duration of that same keydown, observed as `first-input`. This estimates time through the next presentation opportunity. Chromium [rounds duration to 8 ms](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceEventTiming/duration). Zero is a valid rounded value. The report keeps every observation, including values below the ordinary event observer threshold. Frame alignment and rounding can mask differences between fast operations. Treat nearby values as inconclusive. One controlled keyboard interaction per visit cannot establish a site's INP.
- **Bytes** (`htmlBytes`, `jsBytes`, `wasmBytes`) are gzip level 9 response bodies. HTML includes shared inline CSS, the timing marker and serialized state needed by each client. Each navigation checks the encoded sizes and resource paths reported by the browser. HTTP headers are excluded.

[The runner](screens.mjs) uses one headless Playwright Chromium process and a fresh browser context for every 1280 × 800 navigation. It serves compressed in-memory responses with `Cache-Control: no-store` over localhost, preloads each module and preloads Wasm where applicable. There is no CPU or network throttling. Each case starts with an untimed SSR check with scripts disabled, then an untimed interactive visit. The 33 measured rounds rotate the screen and engine order. Browser navigation timing excludes the separate server render measurement.

[The probe](screens/probe.mjs) waits for readiness and FCP, checks initial state, focuses the target programmatically, then sends Enter through Playwright's keyboard. It checks the trusted key, the first-input entry's name, timestamp and interaction ID, and the resulting state on every visit. A failed assertion, page error or console warning or error stops the run. The extra workflows in the table run on the discarded interactive visit. The quick variant uses three warmup batches, three measured render batches and three measured visits per case.

## Report

Open the [recorded results](screens.json) or expand **Compare three application screens** in the [interactive comparison](https://cleanslice.github.io/bloodshad/#benchmarks).

`rows` contains medians and transfer sizes for each combination of `screen`, `engine` and `client`. `results` includes raw render batches and per-visit measurements, including first-input processing timestamps. `environment` records the toolchain, CPU, OS, package versions, lockfile digest and hashes of the served assets. `upstream` embeds the registry manifest. These measurements describe the documented fixtures. A deployment with routing, network latency, custom fonts, external data or more client logic needs its own tests.
