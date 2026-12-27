# Roadmap

## Live gallery

- [Forma Studio](ARCHITECTURE.md#forma-studio) links the dashboard and invoice ledger and includes local authentication, settings and task workflows. The gallery uses the packed event protocol and shares the package's existing browser adapter.

## Shipped in 0.4.0

- Select CSS, Core or Full from rendered Blood components. Compile a smaller client for one or more pages with the native CLI.
- Measure transfer and startup under network throttling. Compare three interactive screen fixtures, first paint and first keyboard feedback.
- Link the installation prompt to one benchmark summary and publish the underlying results.

## Shipped in 0.3.0

- Apply size optimization to the gallery and the full consumer module. Offer an opt-in Core binary for common interactions.
- Track compressed size budgets and test both clients in a clean project.

## Shipped in 0.2.1

- Start installation with a copyable agent prompt and a versioned setup guide.
- Fetch Wasm in parallel with the adapter and stream compilation on compatible hosts.
- Publish a [reproducible performance comparison](../bench/) and report the cost of cross-origin isolation separately.

## Shipped in 0.2.0

1. Preserve the published 0.1.0 client. Build an independent Blood wordmark and a one-page host for the gallery.
2. Replace JavaScript component and gallery state with a typed Blood event loop targeting the DOM. Keep native form controls, dialogs, disclosure and top-layer popovers.
3. Keep the grid and add component URLs, guides, source-derived code, application examples, blocks and a theme editor.
4. Port navigation, form controls and layout first, then data, time and chart patterns. Check each port against the [inventory](COMPONENTS.md).
5. Exercise the release as a separate consumer, including keyboard and responsive browser checks. Keep source installation and packaged installation interoperable.

The source installer copies component families from a local checkout. The browser suite checks all 96 component pages, including chart variants. [Five applications](https://cleanslice.github.io/bloodshad/#examples) exercise the same API.

## Next release

- Profile shared handler groups and CSS before splitting them further. Check size and keyboard behavior with dynamic content.
- Extend calendar keyboard traversal and localized input. Add async, grouped and multi-value composite pickers.
- Support variable-height rows, accessible row actions, typed column formatters and server-driven pagination.
- Add multiple chart series, axes and number formatting. Keep nonvisual value access.
- Review nested focus, long menus, draggable sheets and custom positioning across Chromium, WebKit and Firefox.
- Explore native hosting of the app assets on Bonsite with per-route metadata. Preserve current direct Pages URLs.
- Improve the source installer for established workspaces and local client rebuilds.

## Continued parity

A port needs a working user flow and tests for its contract. Track missing capabilities in the inventory. Prioritize keyboard and screen-reader coverage of composites, variable-size virtual lists, nested selection and motion, followed by richer content and messaging components. Recheck both catalogues at each release.

## Animation

See the [Inspira UI inventory and implementation sequence](MOTION.md). Ship motion as optional enhancements over the shadcn foundation. Start with controls and type, then cards, diagrams, backgrounds and GPU scenes. Preserve the same typed API and reduced-motion fallback throughout.
