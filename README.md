# [![Bloodshad](brand/readme.svg)](https://bloodshad.org/)

[**Explore the components**](https://cleanslice.github.io/bloodshad/#components) · [Documentation](https://cleanslice.github.io/bloodshad/#docs) · [Live examples](https://cleanslice.github.io/bloodshad/#examples) · [Coverage](docs/COMPONENTS.md) · [Blood](https://github.com/anomalyco/blood)

Build web interfaces in Blood. Open the [home page](https://bloodshad.org/) and copy the **Agent** prompt into your coding assistant. It points to the setup instructions for this release and asks the agent to verify the installation. Choose **Package** for shell commands or **CLI** to copy editable sources after [setting up the installer](docs/CLI.md).

Try the [live playground](https://cleanslice.github.io/bloodshad/#playground). Change a button’s size, disable a switch or drag the progress slider. The preview and the Blood expression update together.

Browse 96 documented examples, including component families, chart variants and application patterns. Search with `⌘ K`, `Ctrl K` or `/`. Open [Tabs](https://cleanslice.github.io/bloodshad/#component/tabs), choose **Split** and use the arrow keys in the preview while reading its code. Use the component index to jump to the next example.

Use the sidebar to copy the installation commands or jump straight to one of five interactive applications. Collapse it for more room to work. On mobile, open the menu in the top left to reach the same links.

[![Bloodshad installation and component library](docs/gallery.png)](https://bloodshad.org/)

Bloodshad targets web pages. The `bloodshad` package renders semantic HTML using Blood’s official `html` package. The gallery is itself a compiled Blood program. The [Blood application](gallery/controller.blood) handles routes, search, color settings, forms and state transitions in WebAssembly. A small JavaScript module connects these functions to browser events, focus and the DOM. Forms, details, popovers and dialogs use browser primitives. There is no Vue, React, npm or Tailwind dependency at runtime.

[Compare startup, HTML rendering, DOM updates and download sizes](https://cleanslice.github.io/bloodshad/#benchmarks) for 1, 100 and 1,000 Toggle components in Bloodshad, Bloodshad Core, shadcn/ui and shadcn-vue. Custom React and Vue buttons provide a baseline. The [method and raw data](bench/) cover both ordinary static hosting and cross-origin isolation on localhost. The test uses shared CSS and excludes library stylesheets.

## Set up

Install [Blood 0.0.25](https://github.com/anomalyco/blood/releases/tag/v0.0.25) and Clang. Blood is pre-alpha. Use the pinned version when working with these examples. Start with a new project.

```sh
blood new demo
cd demo
blood toolchain use 0.0.25
blood pkg add html
blood pkg add github:CleanSlice/bloodshad@v0.3.0 --path ui --name bloodshad
```

Use this [tested entry point](docs/quick-start.txt) as `main.blood`. See the [source installer](docs/CLI.md) if you prefer to edit component files in your project.

```blood
namespace demo

pub fn main() fails { std.sys.IoError } {
    provide { std.sys.Host } {
        let save = bloodshad.button(html"Save changes", bloodshad.Button {})
        let alerts = bloodshad.switch("alerts", "Email alerts", bloodshad.Choice { checked: true })
        let page = html"""
            <!doctype html>
            <html lang="en">
            <head>
              <meta charset="utf-8">
              <title>Bloodshad demo</title>
              <link rel="preload" as="fetch" href="https://cleanslice.github.io/bloodshad/v0.3.0/bloodshad.wasm" crossorigin>
              <link rel="modulepreload" href="https://cleanslice.github.io/bloodshad/v0.3.0/bloodshad.js">
              <link rel="stylesheet" href="https://cleanslice.github.io/bloodshad/v0.3.0/bloodshad.css">
              <script type="module" src="https://cleanslice.github.io/bloodshad/v0.3.0/bloodshad.js"></script>
            </head>
            <body><main class="bs-stack">$alerts$save</main></body>
            </html>
            """
        std.sys.Stdio.write_out(page.as_str())?
    }
}
```

### Verify

```sh
blood check
blood run > index.html
```

Serve the file over HTTP. You should see a checked switch and a red button. Press Tab and Space to toggle the switch. For self-hosting, copy `bloodshad.css`, `bloodshad.js` and `bloodshad.wasm` together from the same release. Serve the JS as a module and use `application/wasm` for the binary.

### Choose the smallest client for your page

- **CSS only** works for static content and native controls such as a plain checkbox, link or text input. Omit both preloads and the script if your page uses no Blood interactions.
- **Core** (47.4 kB of Wasm with gzip) covers common forms, tabs, menus, dialogs, pickers, trees and layout controls. To use it, replace the Wasm preload in Quick Start with the two lines below, keeping both at the original indentation. Keep the same CSS and ES module. You can also copy the complete [Core starter](https://cleanslice.github.io/bloodshad/#docs/webassembly).
- **Full** (146.1 kB of Wasm with gzip) is the default. Use it for Calendar, Range Calendar, Data Table, Tags Input, Stepper, Code Block, Questionnaire, Sonner, Rich Notifications, Virtual Scroll and Message Scroller. Include it if any nested component needs it. Core has no automatic fallback.

```html
<meta name="bloodshad-module" content="bloodshad-core.wasm">
<link rel="preload" as="fetch" href="https://cleanslice.github.io/bloodshad/v0.3.0/bloodshad-core.wasm" crossorigin>
```

The adapter resolves the meta value relative to its own URL. When self-hosting, keep the selected Wasm file beside the adapter and use its actual URL in the preload. The [benchmarks](bench/) show total compressed test page sizes, including the shared JS adapter and HTML.

## Learn from the site

- Start with the [application architecture](docs/ARCHITECTURE.md), [theming](docs/THEMING.md) and [accessibility notes](docs/ACCESSIBILITY.md).
- Explore [Dashboard](https://cleanslice.github.io/bloodshad/#examples/dashboard), [Authentication](https://cleanslice.github.io/bloodshad/#examples/authentication), [Settings](https://cleanslice.github.io/bloodshad/#examples/settings), [Data Table](https://cleanslice.github.io/bloodshad/#examples/data-table) and [Tasks](https://cleanslice.github.io/bloodshad/#examples/tasks). The examples use illustrative local data. Authentication demonstrates validation only. No messages or payments are sent.
- Copy a [block](https://cleanslice.github.io/bloodshad/#blocks) or choose a [palette and radius](https://cleanslice.github.io/bloodshad/#themes). Permanent links open the application directly on GitHub Pages. The custom domain embeds this application in Bonsite.
- Review the [porting notes](docs/PORTING.md), [roadmap](docs/ROADMAP.md), [animation inventory](docs/MOTION.md) and [changes](CHANGELOG.md).

## Component API

| Family | Public functions |
| --- | --- |
| [Application layouts](ui/layout.blood) | `sidebar`, `navigation_menu`, `hover_card`, `item`, `menubar`, `context_menu`, `carousel`, `aspect_ratio`, `resizable`, `direction`, `typography`, `command_dialog`, `responsive_dialog` |
| [Trees](ui/tree.blood) | `tree_view`, `nested_navigation`, `nested_dropdown_menu`, `breadcrumb_collapsing` |
| [Controls](ui/controls.blood) and [composites](ui/fields.blood) | `form`, `password_input`, `input_otp`, `pin_input`, `multi_select`, `tags_input`, `file_upload`, `file_drop`, `number_field`, `stepper`, `color_picker`, `date_picker`, `date_range_picker`, `time_picker`, `range_calendar` |
| [Calendar](ui/calendar.blood), [data](ui/data.blood) and [charts](ui/charts.blood) | `calendar`, `data_table`, `chart`, `area_chart`, `bar_chart`, `line_chart`, `pie_chart`, `radar_chart`, `radial_chart`, `chart_legend`, `chart_tooltip` |
| [Conversation](ui/conversation.blood), [lists](ui/virtual.blood) and [notifications](ui/notifications.blood) | `attachment`, `bubble`, `marker`, `message`, `code_block`, `trace`, `questionnaire`, `virtual_scroll`, `message_scroller`, `sonner`, `rich_notifications` |
| [Actions](ui/actions.blood) and [groups](ui/navigation.blood) | `button`, `button_group`, `toggle`, `toggle_group` |
| [Forms](ui/form.blood) | `input`, `input_group`, `label`, `field`, `textarea`, `checkbox`, `switch`, `radio_group`, `native_select`, `slider` |
| [Pickers](ui/picker.blood) | `select`, `combobox`, `command` |
| [Display](ui/display.blood) | `avatar`, `badge`, `card`, `kbd`, `separator`, `scroll_area`, `table` |
| [Feedback](ui/display.blood) | `alert`, `empty`, `progress`, `skeleton`, `spinner` |
| [Navigation and disclosure](ui/navigation.blood) | `tabs`, `pagination`, `breadcrumb`, `accordion`, `collapsible` |
| [Overlays](ui/overlay.blood) | `dialog`, `alert_dialog`, `sheet`, `drawer`, `tooltip`, `popover`, `dropdown_menu`, `toast` |

- Pass text through `html` templates for escaping. Use `html.Html` to compose children. See [compiled examples](gallery/examples.blood) for every function. The avatar example needs your own image paths.
- Supply unique IDs for controls, tabs, pickers, popovers and overlays. Connect hints with `aria-describedby` and give icon buttons an accessible label through `html.Attrs`.
- Native inputs use standard `input` and `change` events. The DOM module dispatches a bubbling `bloodshad:change` event from custom controls. `event.detail.value` contains a zero-based tab index, one-based page number, toggle boolean, or picker/menu item value. Your app provides actions such as saving a file.
- For dynamically inserted pickers call `mount(container)` from the browser module. Use `showToast(id)` or `data-bs-toast` on a trigger. Dialog triggers and close buttons use `data-bs-open` and `data-bs-close`.
- Override `--primary`, `--background`, `--foreground`, `--radius` and other [theme variables](ui/bloodshad.css) after the stylesheet. Add `dark` to the HTML element for the dark theme. Use `data-slot`, `data-variant` and `data-size` for targeted styles.

## Develop the gallery

The workspace pins the compiler and locks the official HTML dependency. Building the browser module also requires Clang with a WebAssembly target and `wasm-ld`. On Apple Silicon macOS, `brew install llvm lld` supplies both. Set `WASM_CC` if Clang is elsewhere.

```sh
blood pkg fetch
make dev
```

Open [127.0.0.1:4050](http://127.0.0.1:4050/). The local server uses Python 3. Rerun `make build` after edits and refresh. The build writes portable assets under `dist/`. The public site serves the `gh-pages` branch.

### Verify the library and gallery

```sh
make verify
npm ci
npx playwright install chromium
npm run test:browser
```

Keep the gallery server running for the browser suite. `make verify` runs Blood tests, checks, lint, native and WebAssembly builds and Node tests against the generated files. The browser suite opens every example, checks navigation, focus, clipboard, selection and filtering, measures seven viewport widths in both themes and runs targeted axe-core checks. Use `CHANNEL=chrome` for Chrome or `GALLERY_URL=https://cleanslice.github.io/bloodshad/` to check the published site.

Use `make cli && sh tests/cli.sh` for per-family installations. Run `node tests/consumer.js --source` to compile all copied examples and blocks using editable sources. Omit `--source` to check the released Git tag. See [Contributing](docs/CONTRIBUTING.md) for the release checks.

## Scope and credits

This is an independent web port inspired by [shadcn-vue](https://www.shadcn-vue.com/) and [shadcn/ui](https://ui.shadcn.com/). It covers the components listed above. It has no native GPU renderer or drop-in Vue compatibility. See [the plan](docs/PORTING.md) for scope and follow-up work.

Bloodshad is [MIT licensed](LICENSE). The [third-party notices](licenses/) cover shadcn, Lucide, GitHub Octicons, Inter, Geist Mono and the demo portraits.
