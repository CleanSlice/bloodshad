# [![Bloodshad](brand/readme.svg)](https://cleanslice.github.io/bloodshad/)

[**Explore the components**](https://cleanslice.github.io/bloodshad/) · [Porting plan](docs/PORTING.md) · [Blood](https://github.com/anomalyco/blood)

42 shadcn-style web components in Blood. Try a preview, open its code with the `</>` button and copy the Blood expression. Search with `⌘ K`, `Ctrl K` or `/`. The [Tabs example](https://cleanslice.github.io/bloodshad/#component/tabs) is a good starting point for keyboard interaction.

[![Bloodshad component gallery](docs/gallery.png)](https://cleanslice.github.io/bloodshad/)

Bloodshad targets web pages. The `bloodshad` package renders semantic HTML using Blood’s official `html` package. The gallery is itself a compiled Blood program. Blood compiled to WebAssembly handles selection, keyboard movement, pagination and matching. A small JavaScript module connects these functions to browser events, focus and the DOM. Forms, details, popovers and dialogs use browser primitives. There is no Vue, React, npm or Tailwind dependency at runtime.

## Set up

Install [Blood 0.0.25](https://github.com/anomalyco/blood/releases/tag/v0.0.25) and Clang. Blood is pre-alpha. Use the pinned version when working with these examples. From a new project:

```sh
blood new demo
cd demo
blood toolchain use 0.0.25
blood pkg add html
blood pkg add github:CleanSlice/bloodshad@v0.1.0 --path ui --name bloodshad
```

Replace `main.blood` with this example.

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
              <link rel="stylesheet" href="https://cleanslice.github.io/bloodshad/v0.1.0/bloodshad.css">
              <script type="module" src="https://cleanslice.github.io/bloodshad/v0.1.0/bloodshad.js"></script>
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

## Component API

| Family | Public functions |
| --- | --- |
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

Keep the gallery server running for the browser suite. `make verify` runs Blood tests, checks, lint, native and WebAssembly builds and Node tests against the generated files. The browser suite opens every example, checks navigation, focus, clipboard, selection and filtering, measures five viewport widths in both themes and runs targeted axe-core checks. Use `CHANNEL=chrome` for Chrome or `GALLERY_URL=https://cleanslice.github.io/bloodshad/` to check the published site.

## Scope and credits

This is an independent web port inspired by [shadcn-vue](https://www.shadcn-vue.com/) and [shadcn/ui](https://ui.shadcn.com/). It covers the components listed above. It has no native GPU renderer or drop-in Vue compatibility. See [the plan](docs/PORTING.md) for scope and follow-up work.

Bloodshad is [MIT licensed](LICENSE). The [third-party notices](licenses/) cover shadcn, Lucide, GitHub Octicons, Geist and the demo portraits.
