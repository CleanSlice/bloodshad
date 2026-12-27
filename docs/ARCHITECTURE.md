# How Bloodshad works

The application has two compilation targets. A native Blood program writes the first document. A Blood WebAssembly module handles interaction and renders changed regions. Both call the same public package. The gallery uses a shared browser adapter and one Wasm file. A separate gallery-only module reads browser performance entries.

## Follow a request

1. [gallery/main.blood](../gallery/main.blood) reads the example functions, package signatures, block definitions and Quick Start. [gallery/page.blood](../gallery/page.blood) calls the catalogue to build HTML. Blood templates escape interpolated text and keep typed `html.Html` children as markup. The build also writes the source installer index and hosting fragment.
2. The [adapter](../runtime/bloodshad.js) reads the optional `bloodshad-module` meta tag. A consumer uses `bloodshad.wasm` by default. The documentation selects `site.wasm`. Preload the selected Wasm URL as a cross-origin fetch and the adapter as a module so the browser can request both in parallel. The adapter streams compilation for `application/wasm` and otherwise reads bytes from the same response. Each module exports its own linear memory and one event entry point. See [runtime/main.blood](../runtime/main.blood) and [gallery/controller.blood](../gallery/controller.blood).
3. Delegated DOM events identify actions such as `data-input="search"`. The adapter collects a snapshot of the event, nearest `data-bs-root`, scoped children, form fields on submission, and the opaque previous app state. A hash change delivers a route event. Mount actions run at startup.
4. Blood decodes an [Event](../ui/protocol.blood). [bloodshad.update](../ui/events.blood) handles reusable behavior. The site also routes the event to the gallery model and [example screens](../gallery/demos.blood). A Blood handler computes a list of typed patches. The adapter applies each patch. A new app state is recorded before nested browser events can run.
5. A tab transition changes selected attributes and focus. A query changes matching cards. An invoice filter redraws only the result table. Native inputs retain their values, cursor positions and validation behavior while neighboring regions change.

## Browser builds

The [Makefile](../Makefile) passes `--release --opt z --lto full` to each Wasm build. Optimizing for size and linking the complete program allows LLVM to discard code unreachable from the exports. These flags apply only to the Wasm builds. The native site generator can still render the entire catalogue.

- [Core](../runtime/core/main.blood) calls `bloodshad.update_core` and exports `bs_dispatch`. Both `bloodshad.wasm` and `bloodshad-core.wasm` contain this same binary.
- [Full](../runtime/main.blood) uses `bloodshad.update` and retains the low-level exports. It adds data tables, calendars, conversations, notifications, virtual lists and advanced fields. Its filename is `bloodshad-full.wasm`.
- [Gallery](../gallery/controller.blood) links the full dispatcher and the site application. It fetches only `site.wasm`. All 96 previews, including hidden routes, share this application.
- A [custom CLI build](../cli/build.blood) exports `bs_dispatch` from a generated entry point containing only calls to selected Blood handlers. A project can also supply its own application dispatcher.

### Choosing handlers at build time

The [asset helpers](../ui/client.blood) inspect rendered start tags. They recognize actual slots and action attributes inside nested and hidden markup and skip comments, escaped source examples, script bodies, styles and textarea text. This is a scanner for Bloodshad output. It does not evaluate arbitrary source code, execute scripts or predict future renders. A page containing a native switch can omit Wasm. A dialog inside a card still needs its event handlers.

For packaged assets, `client_assets` chooses CSS alone, Core or Full. Merge explicitly required slugs into `ClientFeatures` before calling `.assets(base)` if future content uses additional controls. Only pass trusted asset directories. Invalid bases produce no tags.

For a [local build](CLI.md), use `client_build_assets` with the local public directory. This helper points interactive pages at one filename regardless of the selected handlers. Use `client_default_assets` for a static first view that must handle future interactions. Run `bloodshad build` after rendering, with all pages sharing the file and any extra slugs. Each invocation recomputes the union. The CLI uses 13 handler groups, including a dedicated standalone Toggle handler. Related components can retain a shared handler, for example keyboard navigation across menus and tabs. No unused handler module is fetched on demand.

The CLI copies local UI sources into a temporary workspace and fills missing files from its checkout. Only known function names enter the generated source. The compiler removes unreachable code. Changes to HTML, component sources or future dependencies require rebuilding. The CLI protects modified Wasm through a local checksum and keeps the previous output if compilation fails. It preserves existing CSS and JS files. When upgrading, update those files together. Stylesheets and the shared adapter are outside this code elimination pass.

## State and composition

[gallery/shell.blood](../gallery/shell.blood) renders the same navigation links in the desktop sidebar and a mobile Bloodshad sheet. The controller updates the page title and active links on route changes, scrolls the reading pane to the top and remembers the collapsed sidebar setting. [shell.css](../gallery/assets/shell.css) keeps the header visible while the sidebar and content scroll independently. These layout rules apply only to the site.

Use typed data and immutable inputs at the view boundary. A view returns HTML and can accept other views as children. Native controls own editing, selection and submission by default. The host can initialize values, handle events and render a controlled update. Composite widgets place a serialized model in `data-state` on their own root. Each root owns its child indices, including inside a dialog or table. Supply unique IDs for cross-element references.

Effects address `@self`, `@root`, `@dialog`, indexed items such as `@0`, literal IDs prefixed by `id:`, root-relative selectors prefixed by `>`, or document selectors. Construct selectors from known component identifiers. Use text patches for strings and `Effects.render` with HTML templates for markup. Keep credentials and sensitive records out of serialized state. Client validation helps the user. An application accepting real credentials must validate them on its server.

The global model contains routes, search, category, display preferences and the shared invoice view. The site persists display preferences and explicit demo edits in browser storage. The **Install Bloodshad** link goes to the Home installer. The Package tab links to the separate Installation guide.

## Forma Studio

The [five screens](../gallery/demos.blood) use the same app dispatcher as the rest of the site. They run without a backend. To trace an interaction, start in the [invoice ledger](../gallery/invoices.blood).

1. A new invoice form submits the customer, project, whole-dollar amount and date to Blood. The sample covers January through June 2026 and allows up to 60 invoices. Blood validates the fields, assigns an invoice number and keeps entries in posting order.
2. The two tables call the public `bloodshad.data_table` renderer. It owns filtering, sorting, numeric comparison, pagination, selection and visible columns. A mount action or a table update forwards the visible row controls to Blood. Each original row index resolves to a stable invoice number. The application supplies the customer, project, status and receipt control in those cells. Values stay escaped and the sort keys stay numeric.
3. Opening a receipt dispatches `iv-open`. The local payment action updates the shared records. The [dashboard](../gallery/data_demos.blood) derives totals, trend lines, monthly details and recent transactions for its active period. The table and the dashboard share changes, including bulk removals. Their search, period and chart controls are transient. The Home and Themes previews use fixed samples.
4. The browser adapter stores the edited ledger under `bloodshad.examples.invoices`. An empty storage value restores the fixtures. A serialized empty list represents a deliberately emptied table. Resetting the ledger leaves task and profile changes intact.

[Tasks](../gallery/tasks_demo.blood) stores its own versioned state in `bloodshad.demo.tasks.v1`. The selected task, owner, priority, status and notes survive a reload. The original rendered task state is captured before restoration so the demo can reset to its initial contents. Filters start clear on reload.

[Authentication and Settings](../gallery/form_demos.blood) demonstrate local validation, a sample verification code, profile previews and per-section preferences. The application clears password and code inputs when leaving authentication. It stores no sign-in credentials. The billing controls calculate a preview. They have no payment or email integration. Use fictitious data. A browser can partition storage between the embedded site and a direct GitHub Pages visit.

## Live examples

[home.blood](../gallery/home.blood) renders a Bloodshad tab group with Agent selected first, followed by Package and CLI. The agent prompt links to the release README. The package command joins the steps from the installation guide with `&&`. Each copy button targets the displayed code element. The shell prompt stays outside that element, and soft line breaks add no characters. [The consumer test](../tests/consumer.js) compares the text to the arguments used by each installation method in a fresh project.

[starters.blood](../gallery/starters.blood) renders the four agent examples with the public component API. The builder reads the same functions and appends [a shared entry point](../gallery/starter-main.txt) to form each copyable main.blood. A Blood event handler steps through [recorded milestones](AGENT-RUNS.md) with cancellable browser timers. The preview remains mounted during a replay. The browser never sends prompts to a model.

[benchmarks.blood](../gallery/benchmarks.blood) reads [screen measurements](../bench/screens.json) for the Agent comparisons. The native settings starter checks its rendered markup for client dependencies. Package and CLI link to the [1,000-toggle comparison](../bench/results.json). The native builder computes all ratios. The browser loads no React or Vue clients.

[bundle.blood](../gallery/bundle.blood) uses the public feature map at build time. Each checkbox carries the smallest compatible client for that component. Blood selects the applicable size report in the browser. Each report uses recorded gzip sizes, including a separate Toggle-only CLI measurement. Changing a simulated page never downloads another Wasm file.

[visit.js](../gallery/assets/visit.js) reads the gallery document’s loadEventEnd and the preloaded Wasm resource’s encodedBodySize from browser timing entries. It writes available values to the footer once after load. All measurements stay on the device. Cache hits can still have a nonzero encoded body size.

[playground.blood](../gallery/playground.blood) defines three small, typed renderers. The native builder reads their function bodies once and embeds each template in its panel state. A control change updates that panel’s model in Wasm. The same values drive the public renderer and replace parameter names in the displayed source. The substitutions cover these three templates only. There is no in-browser compiler. Copy code reads the highlighted element’s text content. The consumer test compiles the resulting snippets alongside the catalogue and block examples.

The [component index](../gallery/component_index.blood) groups the same catalogue used by the grid. The native build resolves each record to a description and a compiled preview. Wasm uses the compact index for search and routing. The guide bodies and component descriptions stay in the generated HTML. Its search is local to detail pages, so a reader can change components and return to their previous gallery filter. Preview, Code and Split change the layout around one instance of each example. The browser keeps the controls mounted while the reader changes views.

## Browser boundary

The ABI passes two pointer and length pairs for an input byte slice and a mutable output buffer. Full exposes `bs_event` with UTF-8 JSON. The gallery, Core and CLI builds expose `bs_dispatch` with the [packed transport](../runtime/wire.js). Event flags and index are followed by eleven length-prefixed strings and two counted lists of nodes. Each node carries flags and four strings. The output repeats four strings per patch in op, target, value and name order. Counts, flags and UTF-8 byte lengths are little-endian 32-bit words. Truncated frames, invalid UTF-8 and trailing bytes decode to an empty event. Removing generic JSON decoding from simple clients reduces the Wasm download. The Makefile combines both transports into one ES module. The adapter chooses a codec from the exported entry point. The returned size is the required number of bytes. The adapter retries with a larger buffer up to 16 MiB and releases allocations in finally blocks. Keep the dispatcher deterministic because a retry can repeat the calculation. Full retains `bs_init`, `bs_step` and `bs_match` for low-level clients.

Blood 0.0.25 supports wasm32 and HTML construction. A standalone Wasm instance has no DOM references. The ES module provides event capture, memory transfer, DOM mutation, pointer capture, focus, top-layer primitives, measurements and placement, timers, browser history via hashes, storage and clipboard access. The component rules, keyboard transitions, search, route selection and view generation live in Blood. Browser tests exercise the actual compiled module.

## Hosting and navigation

GitHub Pages serves the application, static assets and versioned library releases. Direct hashes such as `#component/button` work under the project prefix. The application validates routes against the catalogue and guide list. The custom domain uses a one-page Bonsite host. The importer snapshots external assets, so the [host fragment](../gallery/host.blood) uses an inline document containing a second frame at the Pages origin. Both frames request the full dynamic viewport height. Scrolling occurs inside the app. A component's copy-link action uses its direct Pages URL because the host URL stays unchanged. Clipboard and storage policies can depend on the embedding browser.

## Add a component

1. Add a public renderer and tests to a family in `ui/`. Share lower-level building blocks. Keep the package capability-free.
2. Add a scoped action to `update` for behavior that needs Blood. Reuse the browser effects wherever possible. Map slots, child actions and explicit slugs in `ui/client.blood`. If introducing a handler group, update the dispatcher in `cli/build.blood` and test both detection and a compiled client.
3. Define one `example_slug` function in [gallery/examples.blood](../gallery/examples.blood). Add a `slug|name|category|source` row in the catalogue index, then match the slug to the description and preview with `item.describe`. The build extracts the compiled function body for Copy code.
4. Add per-component notes in [gallery/reference.blood](../gallery/reference.blood), styles in [ui/bloodshad.css](../ui/bloodshad.css), and an installer dependency list for new families. Update the inventory.
5. Test the packaged component outside the gallery. Follow the [verification sequence](CONTRIBUTING.md).
