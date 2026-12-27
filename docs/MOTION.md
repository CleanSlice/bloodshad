# Animation roadmap

[Bloodshad](../README.md) uses shadcn as its base. This second, optional layer takes inspiration from [Inspira UI](https://inspira-ui.com/docs/en) and builds on the same Blood controls, tokens, events and focus model.

This is a backlog of 155 documentation entries from the [English catalogue at cc384ec](https://github.com/unovue/inspira-ui/tree/cc384ec/content/en/2.components). None of these names implies a shipped port. Recheck the reference, licensing and reduced-motion behavior before beginning each item. The proposed rendering paths are engineering estimates.

## Home page animation

The installation panel uses an original [Blood SVG generator](../gallery/drips.blood). The native build writes one scalable image for all three tabs. Blood defines the contours, timing, color and highlights. The browser interpolates the paths and transforms in SVG without a JavaScript animation loop.

- A heavy drop draws out a thread. The thread recoils as the drop accelerates, rounds out and leaves two smaller beads behind.
- A finer stream drains independently beside it. A shallow pool on the right spills twice from different points.
- The liquid between them stays attached above the links. [Home styles](../gallery/assets/home.css) reserve the fall area and fade its lower edge. The SVG scales the streams to fit that area on narrow or short screens.

To adjust a stream, change its `Flow` period and phase together with the keyframes. Keep the same sequence of path commands across each contour and align the last attached frame with the falling drop.

The droplet button toggles the effect using the gallery’s Blood preferences. It works with Space and Enter. The red outline stays visible when motion is off. With reduced motion, the browser omits the animation and its control. This site decoration is independent of the port inventory below.

## Order of work

1. **Controls and type.** Start with Shimmer Button, Ripple Button, Interactive Hover Button, Number Ticker and Blur Reveal. Preserve button semantics and accessible names. Use CSS for transitions and keyframes, and Blood for triggers, durations, sequences and interruption.
2. **Cards and layout.** Start with Card Stack, Cube Carousel and pointer interactions. Reuse the base carousel and keyboard navigation. Drive spring state from Blood using the official motion package and a shared frame clock.
3. **Illustration and data.** Use SVG for paths, masks and diagrams. Keep computations in Blood. For dense scenes, expose typed draw commands to a Canvas host.
4. **GPU and experiments.** Prototype Ribbon Background and one HTML-in-Canvas example before expanding. Measure memory and frame time on mobile. Load graphics adapters only when requested.

## Contract for each port

- Compose existing semantic markup. Keep important text selectable, provide static content for assistive technology, hide decorative layers and provide keyboard equivalents for gestures.
- Respect the operating system's reduced-motion preference and an explicit off switch. Render a stable final state. Disable cursor following and autoplay. Pause offscreen and on hidden tabs, and cancel pending frames on unmount.
- Expose typed speed, timing, color and replay controls where relevant. Support light and dark themes without a second token set. Provide deterministic tests at fixed times, interruption and cleanup tests, disabled and reduced-motion states, plus visual checks at 320–1920 px.
- Keep Vue, Nuxt, Motion for Vue, Three.js and other JS frameworks out of the client. WebGL and Canvas calls may need a browser bridge. Keep fallback content usable without those APIs.

## Inventory


### Backgrounds

| Component | Candidate path | Status |
|---|---|---|
| [Aurora Background](https://inspira-ui.com/docs/en/components/backgrounds/aurora-background) | Blood + motion | Planned |
| [Black Hole Background](https://inspira-ui.com/docs/en/components/backgrounds/black-hole-background) | Blood + Canvas | Planned |
| [Bubbles Background](https://inspira-ui.com/docs/en/components/backgrounds/bubbles-bg) | Blood + motion | Planned |
| [Cosmic Portal](https://inspira-ui.com/docs/en/components/backgrounds/cosmic-portal) | Blood + WebGL | Planned |
| [Falling Stars Background](https://inspira-ui.com/docs/en/components/backgrounds/falling-stars) | Blood + Canvas | Planned |
| [Flickering Grid](https://inspira-ui.com/docs/en/components/backgrounds/flickering-grid) | Blood + Canvas | Planned |
| [Interactive Grid Pattern](https://inspira-ui.com/docs/en/components/backgrounds/interactive-grid-pattern) | Blood + SVG | Planned |
| [Lamp Effect](https://inspira-ui.com/docs/en/components/backgrounds/lamp-effect) | Blood + motion | Planned |
| [Liquid Background](https://inspira-ui.com/docs/en/components/backgrounds/liquid-background) | Blood + WebGL | Planned |
| [Neural Background](https://inspira-ui.com/docs/en/components/backgrounds/neural-background) | Blood + WebGL | Planned |
| [Particle Whirlpool](https://inspira-ui.com/docs/en/components/backgrounds/particle-whirlpool-bg) | Blood + motion | Planned |
| [Particles Background](https://inspira-ui.com/docs/en/components/backgrounds/particles-bg) | Blood + Canvas | Planned |
| [Pattern Background](https://inspira-ui.com/docs/en/components/backgrounds/pattern-background) | Blood + motion | Planned |
| [Ribbon Background](https://inspira-ui.com/docs/en/components/backgrounds/ribbon-background) | Blood + WebGL | Planned |
| [Ripple](https://inspira-ui.com/docs/en/components/backgrounds/ripple) | Blood + motion | Planned |
| [Silk Background](https://inspira-ui.com/docs/en/components/backgrounds/silk-background) | Blood + WebGL | Planned |
| [Singularity Background](https://inspira-ui.com/docs/en/components/backgrounds/singularity-background) | Blood + WebGL | Planned |
| [Snowfall Background](https://inspira-ui.com/docs/en/components/backgrounds/snowfall-bg) | Blood + Canvas | Planned |
| [Sparkles](https://inspira-ui.com/docs/en/components/backgrounds/sparkles) | Blood + Canvas | Planned |
| [Stars Background](https://inspira-ui.com/docs/en/components/backgrounds/stars-background) | Blood + motion | Planned |
| [Stractium Background](https://inspira-ui.com/docs/en/components/backgrounds/stractium-background) | Blood + WebGL | Planned |
| [Tetris](https://inspira-ui.com/docs/en/components/backgrounds/tetris) | Blood + motion | Planned |
| [Thunderstorm Background](https://inspira-ui.com/docs/en/components/backgrounds/thunderstorm-background) | Blood + WebGL | Planned |
| [Video Text](https://inspira-ui.com/docs/en/components/backgrounds/video-text) | Blood + motion | Planned |
| [Vortex Background](https://inspira-ui.com/docs/en/components/backgrounds/vortex) | Blood + motion | Planned |
| [Warp Background](https://inspira-ui.com/docs/en/components/backgrounds/warp-background) | Blood + motion | Planned |
| [Wavy Background](https://inspira-ui.com/docs/en/components/backgrounds/wavy-background) | Blood + motion | Planned |

### Buttons

| Component | Candidate path | Status |
|---|---|---|
| [Gradient Button](https://inspira-ui.com/docs/en/components/buttons/gradient-button) | CSS + Blood | Planned |
| [Interactive Hover Button](https://inspira-ui.com/docs/en/components/buttons/interactive-hover-button) | CSS + Blood | Planned |
| [Rainbow Button](https://inspira-ui.com/docs/en/components/buttons/rainbow-button) | CSS + Blood | Planned |
| [Ripple Button](https://inspira-ui.com/docs/en/components/buttons/ripple-button) | CSS + Blood | Planned |
| [Shimmer Button](https://inspira-ui.com/docs/en/components/buttons/shimmer-button) | CSS + Blood | Planned |

### Cards

| Component | Candidate path | Status |
|---|---|---|
| [3D Card Effect](https://inspira-ui.com/docs/en/components/cards/3d-card) | Blood + motion | Planned |
| [Apple Card Carousel](https://inspira-ui.com/docs/en/components/cards/apple-card-carousel) | Blood + motion | Planned |
| [Card Spotlight](https://inspira-ui.com/docs/en/components/cards/card-spotlight) | Blood + motion | Planned |
| [Card Stack](https://inspira-ui.com/docs/en/components/cards/card-stack) | Blood + motion | Planned |
| [Cube Carousel](https://inspira-ui.com/docs/en/components/cards/cube-carousel) | Blood + motion | Planned |
| [Direction Aware Hover Card](https://inspira-ui.com/docs/en/components/cards/direction-aware-hover) | Blood + motion | Planned |
| [Fey Cards](https://inspira-ui.com/docs/en/components/cards/fey-cards) | Blood + motion | Planned |
| [Flip Card](https://inspira-ui.com/docs/en/components/cards/flip-card) | Blood + motion | Planned |
| [Floating Card](https://inspira-ui.com/docs/en/components/cards/floating-card) | Blood + motion | Planned |
| [Glare Card](https://inspira-ui.com/docs/en/components/cards/glare-card) | Blood + motion | Planned |

### Cursors

| Component | Candidate path | Status |
|---|---|---|
| [Fluid Cursor](https://inspira-ui.com/docs/en/components/cursors/fluid-cursor) | Blood + WebGL | Planned |
| [Image Trail Cursor](https://inspira-ui.com/docs/en/components/cursors/image-trail-cursor) | Blood + motion | Planned |
| [Sleek Line Cursor](https://inspira-ui.com/docs/en/components/cursors/sleek-line-cursor) | Blood + WebGL | Planned |
| [Smooth Cursor](https://inspira-ui.com/docs/en/components/cursors/smooth-cursor) | Blood + motion | Planned |
| [Tailed Cursor](https://inspira-ui.com/docs/en/components/cursors/tailed-cursor) | Blood + WebGL | Planned |

### Device Mocks

| Component | Candidate path | Status |
|---|---|---|
| [iPhone Mockup](https://inspira-ui.com/docs/en/components/device-mocks/iphone-mockup) | Blood + SVG | Planned |
| [Safari Mockup](https://inspira-ui.com/docs/en/components/device-mocks/safari-mockup) | Blood + SVG | Planned |

### HTML in Canvas

| Component | Candidate path | Status |
|---|---|---|
| [HTML ASCII](https://inspira-ui.com/docs/en/components/html-in-canvas/html-ascii) | Blood + WebGL | Planned |
| [HTML Blaze](https://inspira-ui.com/docs/en/components/html-in-canvas/html-blaze) | Blood + WebGL | Planned |
| [HTML Chromatic](https://inspira-ui.com/docs/en/components/html-in-canvas/html-chromatic) | Blood + WebGL | Planned |
| [HTML Cloth](https://inspira-ui.com/docs/en/components/html-in-canvas/html-cloth) | Blood + WebGL | Planned |
| [HTML Drag](https://inspira-ui.com/docs/en/components/html-in-canvas/html-drag) | Blood + WebGL | Planned |
| [HTML in Canvas](https://inspira-ui.com/docs/en/components/html-in-canvas/html-in-canvas) | Blood + WebGL | Planned |
| [HTML Liquid](https://inspira-ui.com/docs/en/components/html-in-canvas/html-liquid) | Blood + WebGL | Planned |

### Input And Forms

| Component | Candidate path | Status |
|---|---|---|
| [Balance Slider](https://inspira-ui.com/docs/en/components/input-and-forms/balance-slider) | Blood + motion | Planned |
| [Color Picker](https://inspira-ui.com/docs/en/components/input-and-forms/color-picker) | Blood + motion | Planned |
| [File Upload](https://inspira-ui.com/docs/en/components/input-and-forms/file-upload) | Blood + motion | Planned |
| [Halo Search](https://inspira-ui.com/docs/en/components/input-and-forms/halo-search) | Blood + motion | Planned |
| [Input](https://inspira-ui.com/docs/en/components/input-and-forms/input) | Blood + motion | Planned |
| [Placeholders And Vanish Input](https://inspira-ui.com/docs/en/components/input-and-forms/placeholders-and-vanish-input) | Blood + motion | Planned |

### Miscellaneous

| Component | Candidate path | Status |
|---|---|---|
| [Animate Grid](https://inspira-ui.com/docs/en/components/miscellaneous/animate-grid) | Blood + motion | Planned |
| [Animated Circular Progress Bar](https://inspira-ui.com/docs/en/components/miscellaneous/animated-circular-progressbar) | Blood + motion | Planned |
| [Animated List](https://inspira-ui.com/docs/en/components/miscellaneous/animated-list) | Blood + motion | Planned |
| [Animated Modal](https://inspira-ui.com/docs/en/components/miscellaneous/animated-modal) | Blood + motion | Planned |
| [Animated Tabs](https://inspira-ui.com/docs/en/components/miscellaneous/animated-tabs) | Blood + motion | Planned |
| [Animated Tooltip](https://inspira-ui.com/docs/en/components/miscellaneous/animated-tooltip) | Blood + motion | Planned |
| [Bento Grid](https://inspira-ui.com/docs/en/components/miscellaneous/bento-grid) | Blood + motion | Planned |
| [Book](https://inspira-ui.com/docs/en/components/miscellaneous/book) | Blood + motion | Planned |
| [Circular Gallery](https://inspira-ui.com/docs/en/components/miscellaneous/circular-gallery) | Blood + motion | Planned |
| [Compare](https://inspira-ui.com/docs/en/components/miscellaneous/compare) | Blood + motion | Planned |
| [Container Scroll](https://inspira-ui.com/docs/en/components/miscellaneous/container-scroll) | Blood + motion | Planned |
| [Dock](https://inspira-ui.com/docs/en/components/miscellaneous/dock) | Blood + motion | Planned |
| [Expandable Gallery](https://inspira-ui.com/docs/en/components/miscellaneous/expandable-gallery) | Blood + motion | Planned |
| [Float](https://inspira-ui.com/docs/en/components/miscellaneous/float) | Blood + motion | Planned |
| [Images Slider](https://inspira-ui.com/docs/en/components/miscellaneous/images-slider) | Blood + motion | Planned |
| [Lens](https://inspira-ui.com/docs/en/components/miscellaneous/lens) | Blood + motion | Planned |
| [Link Preview](https://inspira-ui.com/docs/en/components/miscellaneous/link-preview) | Blood + motion | Planned |
| [Marquee](https://inspira-ui.com/docs/en/components/miscellaneous/marquee) | Blood + motion | Planned |
| [Media Text](https://inspira-ui.com/docs/en/components/miscellaneous/media-text) | Blood + motion | Planned |
| [Morphing Tabs](https://inspira-ui.com/docs/en/components/miscellaneous/morphing-tabs) | Blood + motion | Planned |
| [Multi Step Loader](https://inspira-ui.com/docs/en/components/miscellaneous/multi-step-loader) | Blood + motion | Planned |
| [Parallax Float](https://inspira-ui.com/docs/en/components/miscellaneous/parallax-float) | Blood + motion | Planned |
| [Path Marquee](https://inspira-ui.com/docs/en/components/miscellaneous/path-marquee) | Blood + SVG | Planned |
| [Photo Gallery](https://inspira-ui.com/docs/en/components/miscellaneous/photo-gallery) | Blood + motion | Planned |
| [Scroll Island](https://inspira-ui.com/docs/en/components/miscellaneous/scroll-island) | Blood + motion | Planned |
| [Shader Toy Viewer](https://inspira-ui.com/docs/en/components/miscellaneous/shader-toy) | Blood + WebGL | Planned |
| [SVG Mask](https://inspira-ui.com/docs/en/components/miscellaneous/svg-mask) | Blood + SVG | Planned |
| [Timeline](https://inspira-ui.com/docs/en/components/miscellaneous/timeline) | Blood + motion | Planned |
| [Tracing Beam](https://inspira-ui.com/docs/en/components/miscellaneous/tracing-beam) | Blood + motion | Planned |

### Special Effects

| Component | Candidate path | Status |
|---|---|---|
| [Animated Beam](https://inspira-ui.com/docs/en/components/special-effects/animated-beam) | Blood + SVG | Planned |
| [Border Beam](https://inspira-ui.com/docs/en/components/special-effects/border-beam) | Blood + motion | Planned |
| [Confetti](https://inspira-ui.com/docs/en/components/special-effects/confetti) | Blood + Canvas | Planned |
| [Dither Shader](https://inspira-ui.com/docs/en/components/special-effects/dither-shader) | Blood + WebGL | Planned |
| [Glow Border](https://inspira-ui.com/docs/en/components/special-effects/glow-border) | Blood + motion | Planned |
| [Glowing Effect](https://inspira-ui.com/docs/en/components/special-effects/glowing-effect) | Blood + motion | Planned |
| [Images Badge](https://inspira-ui.com/docs/en/components/special-effects/images-badge) | Blood + motion | Planned |
| [Meteors](https://inspira-ui.com/docs/en/components/special-effects/meteors) | Blood + motion | Planned |
| [Neon Border](https://inspira-ui.com/docs/en/components/special-effects/neon-border) | Blood + motion | Planned |
| [Particle Image](https://inspira-ui.com/docs/en/components/special-effects/particle-image) | Blood + Canvas | Planned |
| [Progressive Blur](https://inspira-ui.com/docs/en/components/special-effects/progressive-blur) | Blood + motion | Planned |
| [Scales](https://inspira-ui.com/docs/en/components/special-effects/scales) | Blood + motion | Planned |
| [Scratch To Reveal](https://inspira-ui.com/docs/en/components/special-effects/scratch-to-reveal) | Blood + motion | Planned |
| [Spring Calendar](https://inspira-ui.com/docs/en/components/special-effects/spring-calendar) | Blood + motion | Planned |

### Testimonials

| Component | Candidate path | Status |
|---|---|---|
| [Animated Testimonials](https://inspira-ui.com/docs/en/components/testimonials/animated-testimonials) | Blood + motion | Planned |
| [Design Testimonials](https://inspira-ui.com/docs/en/components/testimonials/design-testimonials) | Blood + motion | Planned |
| [Testimonial Slider](https://inspira-ui.com/docs/en/components/testimonials/testimonial-slider) | Blood + motion | Planned |

### Text Animations

| Component | Candidate path | Status |
|---|---|---|
| [3D Text](https://inspira-ui.com/docs/en/components/text-animations/3d-text) | CSS + Blood | Planned |
| [Blur Reveal](https://inspira-ui.com/docs/en/components/text-animations/blur-reveal) | CSS + Blood | Planned |
| [Box Reveal](https://inspira-ui.com/docs/en/components/text-animations/box-reveal) | CSS + Blood | Planned |
| [Breathing Text](https://inspira-ui.com/docs/en/components/text-animations/breathing-text) | CSS + Blood | Planned |
| [Colourful Text](https://inspira-ui.com/docs/en/components/text-animations/colorful-text) | CSS + Blood | Planned |
| [Container Text Flip](https://inspira-ui.com/docs/en/components/text-animations/container-text-flip) | CSS + Blood | Planned |
| [Encrypted Text](https://inspira-ui.com/docs/en/components/text-animations/encrypted-text) | CSS + Blood | Planned |
| [Flip Words](https://inspira-ui.com/docs/en/components/text-animations/flip-words) | CSS + Blood | Planned |
| [Focus](https://inspira-ui.com/docs/en/components/text-animations/focus) | CSS + Blood | Planned |
| [Highlight Text](https://inspira-ui.com/docs/en/components/text-animations/highlight-text) | CSS + Blood | Planned |
| [Hyper Text](https://inspira-ui.com/docs/en/components/text-animations/hyper-text) | CSS + Blood | Planned |
| [Letter Pullup](https://inspira-ui.com/docs/en/components/text-animations/letter-pullup) | CSS + Blood | Planned |
| [Letter Swap](https://inspira-ui.com/docs/en/components/text-animations/letter-swap) | CSS + Blood | Planned |
| [Line Shadow Text](https://inspira-ui.com/docs/en/components/text-animations/line-shadow-text) | CSS + Blood | Planned |
| [Morphing Text](https://inspira-ui.com/docs/en/components/text-animations/morphing-text) | CSS + Blood | Planned |
| [Number Ticker](https://inspira-ui.com/docs/en/components/text-animations/number-ticker) | CSS + Blood | Planned |
| [Radiant Text](https://inspira-ui.com/docs/en/components/text-animations/radiant-text) | CSS + Blood | Planned |
| [Screw Text](https://inspira-ui.com/docs/en/components/text-animations/screw-text) | CSS + Blood | Planned |
| [Scroll Swap Text](https://inspira-ui.com/docs/en/components/text-animations/scroll-swap-text) | CSS + Blood | Planned |
| [Sparkles Text](https://inspira-ui.com/docs/en/components/text-animations/sparkles-text) | CSS + Blood | Planned |
| [Spinning Text](https://inspira-ui.com/docs/en/components/text-animations/spinning-text) | CSS + Blood | Planned |
| [Text Generate Effect](https://inspira-ui.com/docs/en/components/text-animations/text-generate-effect) | CSS + Blood | Planned |
| [Text Glitch](https://inspira-ui.com/docs/en/components/text-animations/text-glitch) | CSS + Blood | Planned |
| [Text Highlight](https://inspira-ui.com/docs/en/components/text-animations/text-highlight) | CSS + Blood | Planned |
| [Text Hover Effect](https://inspira-ui.com/docs/en/components/text-animations/text-hover-effect) | CSS + Blood | Planned |
| [Text Reveal Card](https://inspira-ui.com/docs/en/components/text-animations/text-reveal-card) | CSS + Blood | Planned |
| [Text Reveal](https://inspira-ui.com/docs/en/components/text-animations/text-reveal) | CSS + Blood | Planned |
| [Text Scroll Reveal](https://inspira-ui.com/docs/en/components/text-animations/text-scroll-reveal) | CSS + Blood | Planned |
| [Typewriter Text](https://inspira-ui.com/docs/en/components/text-animations/typewriter-text) | CSS + Blood | Planned |
| [Underline Text](https://inspira-ui.com/docs/en/components/text-animations/underline-text) | CSS + Blood | Planned |
| [Variable Letter Text](https://inspira-ui.com/docs/en/components/text-animations/variable-letter-text) | CSS + Blood | Planned |
| [Variable Text](https://inspira-ui.com/docs/en/components/text-animations/variable-text) | CSS + Blood | Planned |

### Visualization

| Component | Candidate path | Status |
|---|---|---|
| [Bending Gallery](https://inspira-ui.com/docs/en/components/visualization/bending-gallery) | Blood + WebGL | Planned |
| [3D Carousel](https://inspira-ui.com/docs/en/components/visualization/carousal-3d) | Blood + WebGL | Planned |
| [File Tree](https://inspira-ui.com/docs/en/components/visualization/file-tree) | Blood + SVG | Planned |
| [Github Globe](https://inspira-ui.com/docs/en/components/visualization/github-globe) | Blood + SVG | Planned |
| [Globe](https://inspira-ui.com/docs/en/components/visualization/globe) | Blood + SVG | Planned |
| [Icon Cloud](https://inspira-ui.com/docs/en/components/visualization/icon-cloud) | Blood + SVG | Planned |
| [Infinite Grid](https://inspira-ui.com/docs/en/components/visualization/infinite-grid) | Blood + WebGL | Planned |
| [Light Speed](https://inspira-ui.com/docs/en/components/visualization/light-speed) | Blood + WebGL | Planned |
| [Liquid Glass Effect](https://inspira-ui.com/docs/en/components/visualization/liquid-glass) | Blood + SVG | Planned |
| [Liquid Logo](https://inspira-ui.com/docs/en/components/visualization/liquid-logo) | Blood + WebGL | Planned |
| [Animated Logo Cloud](https://inspira-ui.com/docs/en/components/visualization/logo-cloud) | Blood + SVG | Planned |
| [Logo Origami](https://inspira-ui.com/docs/en/components/visualization/logo-origami) | Blood + SVG | Planned |
| [Orbit](https://inspira-ui.com/docs/en/components/visualization/orbit) | Blood + SVG | Planned |
| [Spline](https://inspira-ui.com/docs/en/components/visualization/spline) | Blood + SVG | Planned |
| [World Map](https://inspira-ui.com/docs/en/components/visualization/world-map) | Blood + SVG | Planned |
