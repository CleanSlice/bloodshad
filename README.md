# [![Bloodshad](brand/readme.svg)](https://bloodshad.org/)

[**Explore the components**](https://cleanslice.github.io/bloodshad/#components) · [Documentation](https://cleanslice.github.io/bloodshad/#docs) · [Live examples](https://cleanslice.github.io/bloodshad/#examples) · [Coverage](docs/COMPONENTS.md) · [Blood](https://github.com/anomalyco/blood)

**Fast to build. Ridiculously fast to run.**

Build web interfaces in Blood with your coding agent. Open the [home page](https://bloodshad.org/), choose **Dashboard**, **Authentication**, **Data table** or **Settings** and copy the full setup prompt. You can also use **Package** for shell commands or **CLI** for [editable sources](docs/CLI.md).

Switch between the interactive preview and its complete Blood program. Replay the [recorded agent milestones](docs/AGENT-RUNS.md) and explore [how component choices affect download size](https://cleanslice.github.io/bloodshad/#bundle).

Try the [live playground](https://cleanslice.github.io/bloodshad/#playground). Change a button’s size, disable a switch or drag the progress slider. The preview and the Blood expression update together.

Browse 96 documented examples, including component families, chart variants and application patterns. Search with `⌘ K`, `Ctrl K` or `/`. Open [Tabs](https://cleanslice.github.io/bloodshad/#component/tabs), choose **Split** and use the arrow keys in the preview while reading its code. Use the component index to jump to the next example.

Use the sidebar to copy the installation commands or jump straight to one of five interactive applications. Collapse it for more room to work. On mobile, open the menu in the top left to reach the same links.

[![Bloodshad installation and component library](docs/gallery.png)](https://bloodshad.org/)

Bloodshad targets web pages. The `bloodshad` package renders semantic HTML using Blood’s official `html` package. The gallery is itself a compiled Blood program. The [Blood application](gallery/controller.blood) handles routes, search, color settings, forms and state transitions in WebAssembly. A small JavaScript module connects these functions to browser events, focus and the DOM. Forms, details, popovers and dialogs use browser primitives. There is no Vue, React, npm or Tailwind dependency at runtime.

[Compare startup and download sizes](https://cleanslice.github.io/bloodshad/#benchmarks) for one, 100 and 1,000 toggles in Bloodshad, shadcn/ui and shadcn-vue. The [test protocol](bench/) covers standard localhost, cross-origin isolation and a simulated 10 Mbps connection. [Three screen tests](bench/SCREENS.md) track first paint, readiness and the first keyboard interaction. These tests use shared styles and omit library stylesheets.

## Set up

Install [Blood 0.0.25](https://github.com/anomalyco/blood/releases/tag/v0.0.25) and Clang. Blood is pre-alpha. Use the pinned version when working with these examples. Start with a new project.

```sh
blood new demo
cd demo
blood toolchain use 0.0.25
blood pkg add html
blood pkg add github:CleanSlice/bloodshad@v0.4.0 --path ui --name bloodshad
```

Use this [tested entry point](docs/quick-start.txt) as `main.blood`. See the [source installer](docs/CLI.md) if you prefer to edit component files in your project.

```blood
namespace demo

pub fn main() fails { std.sys.IoError } {
    provide { std.sys.Host } {
        let favorite = bloodshad.toggle("Favorite", html"Favorite")
        let alerts = bloodshad.switch("alerts", "Email alerts", bloodshad.Choice { checked: true })
        let body = html"<main class=\"bs-stack\">$alerts$favorite</main>"
        let assets = bloodshad.client_assets(body, "https://cleanslice.github.io/bloodshad/v0.4.0")
        let page = html"""
            <!doctype html>
            <html lang="en">
            <head>
              <meta charset="utf-8">
              <title>Bloodshad demo</title>
              $assets
            </head>
            <body>$body</body>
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

Serve the file with `python3 -m http.server 4050 --bind 127.0.0.1`. Open [the demo](http://127.0.0.1:4050/), then press Tab and Space to toggle **Email alerts** and **Favorite**. The browser runs the switch natively. Blood handles the Favorite button.

### Choose the smallest client for your page

Call `bloodshad.client_assets(body, base)` once in the document head with the complete rendered body and a trusted asset directory. Blood checks component slots and actions, including nested children, hidden panels and templates, before sending the document. There is no runtime scan for dependencies.

| Rendered page | What the browser requests |
| --- | --- |
| Static content, native inputs or a plain button | CSS only |
| Common controls such as Toggle, Tabs, Dialog or Select | CSS, the adapter and Core (`bloodshad.wasm`) |
| Calendar, Data Table, advanced fields, code blocks, notifications or virtual lists | CSS, the adapter and Full (`bloodshad-full.wasm`) |

To include a component that appears only after the initial render, replace the `let assets` line in Quick Start with the following lines, using the same indentation.

```blood
let client = bloodshad.client_features(body.as_str())
client.merge(bloodshad.client_component("calendar"))
let assets = client.assets("https://cleanslice.github.io/bloodshad/v0.4.0")
```

For a **page-specific build**, install the [Bloodshad CLI](docs/CLI.md) from this release and replace the same line with `let assets = bloodshad.client_build_assets(body, "public")`. Render first and run the build after each change.

```sh
blood run > index.html
bloodshad build index.html
```

The CLI links just the required handler groups. On the [Toggle fixture](bench/), the Wasm download falls from 146.0 kB for Full to 31.1 kB for Core and 7.9 kB for Toggle alone, with gzip. The shared adapter adds 4.6 kB and the optional library stylesheet adds 7.0 kB. A static page needs neither the adapter nor Wasm. Shared CSS rules stay intact. Pass all pages sharing a client to a single build and list components inserted later, for example `bloodshad build index.html settings.html calendar`. See the [CLI guide](docs/CLI.md) for pages that start empty.

When upgrading from 0.3, use a matching set of assets from one version directory. Core is now the default. If you previously relied on the full dispatcher or on `bs_event`, `bs_init`, `bs_step` or `bs_match`, explicitly preload `bloodshad-full.wasm` and set `<meta name="bloodshad-module" content="bloodshad-full.wasm">` to select it. The adapter resolves the module relative to its own URL. Serve Wasm as `application/wasm`. Earlier versioned URLs still serve their original builds.

## Learn from the site

- Start with the [application architecture](docs/ARCHITECTURE.md), [theming](docs/THEMING.md) and [accessibility notes](docs/ACCESSIBILITY.md).
- Copy a [block](https://cleanslice.github.io/bloodshad/#blocks) or choose a [palette and radius](https://cleanslice.github.io/bloodshad/#themes). Permanent links open the application directly on GitHub Pages. The custom domain embeds this application in Bonsite.
- Review the [porting notes](docs/PORTING.md), [roadmap](docs/ROADMAP.md), [animation inventory](docs/MOTION.md) and [changes](CHANGELOG.md).

### Try Forma Studio

The five examples use fictional data. Changes stay in your browser. No account is created and no money moves.

1. Open [Authentication](https://cleanslice.github.io/bloodshad/#examples/authentication), choose **Use demo credentials**, sign in and fill the sample code. Open the dashboard.
2. In [Dashboard](https://cleanslice.github.io/bloodshad/#examples/dashboard), choose **June**. Select the month below the chart to inspect its invoices.
3. Follow **Manage invoices** to the [Data Table](https://cleanslice.github.io/bloodshad/#examples/data-table). Open **INV-1053** and mark it paid. **View dashboard** shows June revenue rising from $4,450 to $5,370 with the original sample data.
4. In [Tasks](https://cleanslice.github.io/bloodshad/#examples/tasks), assign a launch task, add a note and change its status. Reload to check the saved work.
5. In [Settings](https://cleanslice.github.io/bloodshad/#examples/settings), preview a profile edit, discard it or save it. Change seats and billing frequency to see the local estimate.

Use **Reset demo** in Tasks or the Data Table to restore that dataset. **Manage data** in Settings resets the demo preferences. See [how the examples share state](docs/ARCHITECTURE.md#forma-studio).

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
