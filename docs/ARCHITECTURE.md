# How Bloodshad works

The application has two compilation targets. A native Blood program writes the first document. A Blood WebAssembly module handles interaction and renders changed regions. Both call the same public package. The browser loads one small ES module and one Wasm file.

## Follow a request

1. [gallery/main.blood](../gallery/main.blood) reads the example functions, package signatures, block definitions and Quick Start. [gallery/page.blood](../gallery/page.blood) calls the catalogue to build HTML. Blood templates escape interpolated text and keep typed `html.Html` children as markup. The build also writes the source installer index and hosting fragment.
2. The [adapter](../runtime/bloodshad.js) reads the optional `bloodshad-module` meta tag. A consumer uses `bloodshad.wasm` by default. The documentation selects `site.wasm`. Preload the selected Wasm URL as a cross-origin fetch and the adapter as a module so the browser can request both in parallel. The adapter streams compilation for `application/wasm` and otherwise reads bytes from the same response. Each module exports `bs_event` and its own linear memory. See [runtime/main.blood](../runtime/main.blood) and [gallery/controller.blood](../gallery/controller.blood).
3. Delegated DOM events identify actions such as `data-input="search"`. The adapter collects a snapshot of the event, nearest `data-bs-root`, scoped children, form fields on submission, and the opaque previous app state. A hash change delivers a route event. Mount actions run at startup.
4. Blood decodes an [Event](../ui/protocol.blood). [bloodshad.update](../ui/events.blood) handles reusable behavior. The site also routes the event to the gallery model and [example screens](../gallery/demos.blood). A Blood handler computes a list of typed patches. The adapter applies each patch. A new app state is recorded before nested browser events can run.
5. A tab transition changes selected attributes and focus. A query changes matching cards. An invoice filter redraws only the result table. Native inputs retain their values, cursor positions and validation behavior while neighboring regions change.

## Browser builds

The [Makefile](../Makefile) passes `--release --opt z --lto full` to each Wasm build. Optimizing for size and linking the complete program allows LLVM to discard code unreachable from the exports. These flags apply only to the Wasm builds. The native site generator can still render the entire catalogue.

- [Full](../runtime/main.blood) is the default. It uses `bloodshad.update` and retains the low-level exports.
- [Core](../runtime/core/main.blood) uses `bloodshad.update_core`. Both entry points share event decoding, patch serialization, controls, navigation and keyboard handling. Core exposes the event ABI only. The full dispatcher also calls the handlers for data tables, calendars, conversations, notifications, virtual lists and advanced fields. Use the [coverage list](../README.md#choose-the-smallest-client-for-your-page) before selecting Core.
- [Gallery](../gallery/controller.blood) links the full dispatcher and its own application logic. It fetches only `site.wasm`.

An application chooses one module in its HTML. Neither the JS adapter nor the CLI tries to infer dependencies from visible markup. For a custom build, call `update_core` and add only the public event functions required by your application. For example, add `calendar_event` for the standalone Calendar. Check dependencies when combining complex controls. Each entry point must preserve the same input and output buffer protocol.

## State and composition

[gallery/shell.blood](../gallery/shell.blood) renders the same navigation links in the desktop sidebar and a mobile Bloodshad sheet. The controller updates the page title and active links on route changes, scrolls the reading pane to the top and remembers the collapsed sidebar setting. [shell.css](../gallery/assets/shell.css) keeps the header visible while the sidebar and content scroll independently. These layout rules apply only to the site.

Use typed data and immutable inputs at the view boundary. A view returns HTML and can accept other views as children. Native controls own editing, selection and submission by default. The host can initialize values, handle events and render a controlled update. Composite widgets place a serialized model in `data-state` on their own root. Each root owns its child indices, including inside a dialog or table. Supply unique IDs for cross-element references.

Effects address `@self`, `@root`, `@dialog`, indexed items such as `@0`, literal IDs prefixed by `id:`, root-relative selectors prefixed by `>`, or document selectors. Construct selectors from known component identifiers. Use text patches for strings and `Effects.render` with HTML templates for markup. Keep credentials and sensitive records out of serialized state. Client validation helps the user. An application accepting real credentials must validate them on its server.

The global model contains routes, search, category and display preferences. The site persists display preferences and explicit demo settings in browser storage. [Data examples](../gallery/data_demos.blood) and [form examples](../gallery/form_demos.blood) illustrate local models, event actions, validation, filtering and partial updates. Reloading clears transient tasks and table edits.

## Live examples

[home.blood](../gallery/home.blood) renders a Bloodshad tab group with Agent selected first, followed by Package and CLI. The agent prompt links to the release README. The package command joins the steps from the installation guide with `&&`. Each copy button targets the displayed code element. The shell prompt stays outside that element, and soft line breaks add no characters. [The consumer test](../tests/consumer.js) compares the text to the arguments used by each installation method in a fresh project.

[benchmarks.blood](../gallery/benchmarks.blood) turns [recorded measurements](../bench/results.json) into static tables and charts. The install banner uses the same startup percentages as the 1,000-toggle panel. Its benchmark link selects that workload through the existing tab handler. Each panel lists the four library builds first and then the two framework baselines. Only [the optional benchmark package](../bench/) compiles the pinned React and Vue components. The browser does not run any benchmark code or load other frameworks. Both `#benchmarks` and `#playground` focus and reveal the selected home section when opened directly.

[playground.blood](../gallery/playground.blood) defines three small, typed renderers. The native builder reads their function bodies once and embeds each template in its panel state. A control change updates that panel’s model in Wasm. The same values drive the public renderer and replace parameter names in the displayed source. The substitutions cover these three templates only. There is no in-browser compiler. Copy code reads the highlighted element’s text content. The consumer test compiles the resulting snippets alongside the catalogue and block examples.

The [component index](../gallery/component_index.blood) groups the same catalogue used by the grid. Its search is local to detail pages, so a reader can change components and return to their previous gallery filter. Preview, Code and Split change the layout around one instance of each example. The browser keeps the controls mounted while the reader changes views.

## Browser boundary

The ABI passes two pointer and length pairs for an input byte slice and a mutable output buffer. JSON is encoded as UTF-8. The returned size is the required number of bytes. The adapter retries with a larger buffer up to 16 MiB and releases allocations in finally blocks. Keep the dispatcher deterministic because a retry can repeat the calculation. The standalone build retains `bs_init`, `bs_step` and `bs_match` for low-level clients.

Blood 0.0.25 supports wasm32 and HTML construction. A standalone Wasm instance has no DOM references. The ES module provides event capture, memory transfer, DOM mutation, pointer capture, focus, top-layer primitives, measurements and placement, timers, browser history via hashes, storage and clipboard access. The component rules, keyboard transitions, search, route selection and view generation live in Blood. Browser tests exercise the actual compiled module.

## Hosting and navigation

GitHub Pages serves the application, static assets and versioned library releases. Direct hashes such as `#component/button` work under the project prefix. The application validates routes against the catalogue and guide list. The custom domain uses a one-page Bonsite host. The importer snapshots external assets, so the [host fragment](../gallery/host.blood) uses an inline document containing a second frame at the Pages origin. Both frames request the full dynamic viewport height. Scrolling occurs inside the app. A component's copy-link action uses its direct Pages URL because the host URL stays unchanged. Clipboard and storage policies can depend on the embedding browser.

## Add a component

1. Add a public renderer and tests to a family in `ui/`. Share lower-level building blocks. Keep the package capability-free.
2. Add a scoped action to `update` for behavior that needs Blood. Reuse the browser effects wherever possible.
3. Define one `example_slug` function in [gallery/examples.blood](../gallery/examples.blood). Include the matching name, slug, source family and description in the catalogue. The build extracts the compiled function body for Copy code.
4. Add per-component notes in [gallery/reference.blood](../gallery/reference.blood), styles in [ui/bloodshad.css](../ui/bloodshad.css), and an installer dependency list for new families. Update the inventory.
5. Test the packaged component outside the gallery. Follow the [verification sequence](CONTRIBUTING.md).
