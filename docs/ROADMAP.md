# Roadmap

## First application release

1. Preserve the published 0.1.0 client. Build an independent Blood wordmark and a one-page host for the gallery.
2. Replace JavaScript component and gallery state with a typed Blood event loop targeting the DOM. Keep native form controls, dialogs, disclosure and top-layer popovers.
3. Keep the grid and add component URLs, guides, source-derived code, application examples, blocks and a theme editor.
4. Port navigation, form controls and layout first, then data, time and chart patterns. Check each port against the [inventory](COMPONENTS.md).
5. Exercise the release as a separate consumer, including keyboard and responsive browser checks. Keep source installation and packaged installation interoperable.

## Continued parity

A port needs a working user flow and tests for its contract. Track missing capabilities in the inventory. Prioritize keyboard and screen-reader coverage of composites, variable-size virtual lists, nested selection and motion, followed by the newer content and messaging components. Recheck both catalogues at each release.

## Animation

See the [Inspira UI inventory and implementation sequence](MOTION.md). Ship motion as optional enhancements over the shadcn foundation. Start with controls and type, then cards, diagrams, backgrounds and GPU scenes. Preserve the same typed API and reduced-motion fallback throughout.
