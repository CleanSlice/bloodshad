# Changelog

## Gallery updates after 0.4.0

- Add four interactive starters with complete Blood programs, copyable prompts and condensed [agent runs](docs/AGENT-RUNS.md).
- Link starter comparisons to the relevant local screen tests. Show the active gallery document’s browser timings and let visitors explore the sizes of different clients.
- Use the primary foreground token for the check mark so it stays visible on light accents.

- Open the Home installer from the sidebar and the mobile menu. The installation guide keeps its original links.
- Connect the dashboard, invoice history and data table. Create invoices, mark payments, reopen receipts and inspect month and customer details.
- Add an interactive studio portfolio, demo sign-in, live profile and billing previews, editable tasks, notes and local resets.
- Reuse the packed event protocol and keep static documentation out of the gallery Wasm. Versioned package assets are unchanged.

## 0.4.0 · 2026-12-27

- Detect nested interactions in Blood-generated HTML. Static pages can load CSS alone. [Build a custom client](docs/CLI.md) from one or more pages and explicit dependencies for content inserted later.
- Change the default `bloodshad.wasm` to Core with a compact event protocol. For the previous JSON event ABI or advanced handlers, select `bloodshad-full.wasm`. See the [upgrade instructions](README.md#choose-the-smallest-client-for-your-page). Versioned 0.3.0 resources remain available.
- Place the measured startup comparison below the install prompt. Compare Core, a Toggle-only build and Full against the registry components. Add [screen fixtures](bench/SCREENS.md) for dashboard tabs, password visibility and invoice sorting.

## 0.3.0 · 2026-12-27

- Frame the install prompt with animated red drops generated in Blood. The control remembers the motion preference and respects reduced motion.
- Optimize all WebAssembly targets for size with full link-time optimization. The default client keeps all component handlers and low-level exports.
- Add an optional Core client that shares its event logic with the default client. See [client selection](README.md#choose-the-smallest-client-for-your-page) for coverage and setup.
- Include the Core binary in CLI installations and compare both clients in the [browser benchmark](bench/).

## 0.2.1 · 2026-12-27

- Preload the selected Wasm file and JS adapter in parallel. Stream Wasm compilation where supported and reuse the same response on hosts that serve generic bytes.
- Open Home with an agent installation prompt. Package and CLI commands remain available.
- Compare startup, HTML rendering, DOM updates and transfer sizes for three workloads using [reproducible measurements](bench/).
- Command Dialog now places the search field first so opening the dialog focuses it without requesting autofocus when an embedded page loads.

## Website updates

- Added a home page with copyable package and CLI commands, six links to working examples and guides, and a direct [Playground link](https://cleanslice.github.io/bloodshad/#playground).
- Added a collapsible sidebar, a mobile navigation sheet, direct links to all five applications and a shortcut to copy installation commands.
- Updated the gallery, playground and examples with Inter, neutral surfaces and an Ink accent that follows light and dark mode. Saved colors carry over.
- Added a live Blood playground, a searchable component index and a Split view for reading code beside a running example.
- Expanded the desktop layout to 1680 px and added a fourth gallery column on wide screens.
- Replaced the native chart menu with Bloodshad Select. Reporting periods filter the chart, totals and customer history together.
- Added palette, accent and radius previews to the theme editor. The published 0.2.0 library and client assets are unchanged.

## 0.2.0 · 2026-12-27

- Moved gallery routing, search, filtering, code mode, preferences and component transitions to Blood compiled to WebAssembly. Consumer applications use the same DOM adapter and a smaller package entry.
- Expanded the gallery from 42 to 96 documented entries. Added forms, application navigation, calendar ranges, tables, chart variants, virtual lists, conversations and notification queues. See the [contract inventory](docs/COMPONENTS.md) for partial implementations.
- Added 14 guides, per-component routes, compiled source samples, copyable blocks and five local applications.
- Added six color schemes, a live theme editor, keyboard and focus handling, new brand assets and a full-height host for the custom domain.
- Added a Blood CLI for installing editable source families into fresh projects and consumer tests for copied code.
- Keep stylesheet, JavaScript and Wasm assets on the same version. The new client uses the event ABI. Existing v0.1.0 URLs remain available.

## 0.1.0

Initial release with 42 component examples, a Blood HTML gallery, dark mode, search, source copying and Wasm support.
