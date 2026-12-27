# Install editable Bloodshad components

Use Blood 0.0.25 and the [build tools](../README.md) for v0.4.0. The native CLI reads sources, the component catalogue and prebuilt clients relative to its executable. Keep it in the checkout's `.build` directory.

```sh
git clone --branch v0.4.0 https://github.com/CleanSlice/bloodshad.git
cd bloodshad
make cli
export PATH="$PWD/.build:$PATH"
cd ..
blood new demo
cd demo
bloodshad init
bloodshad add toggle
blood check
```

## Render a page and build the client

Replace `main.blood` in the new demo with this example.

```blood
namespace demo

pub fn main() fails { std.sys.IoError } {
    provide { std.sys.Host } {
        let body = bloodshad.toggle("Pin", html"Pin")
        let head = bloodshad.client_build_assets(body, "public")
        let page = html"<html><head>$head</head><body>$body</body></html>"
        std.sys.Stdio.write_out(page.as_str())?
    }
}
```

```sh
blood check
blood run > index.html
bloodshad build
python3 -m http.server 4050 --bind 127.0.0.1
```

Open [the demo](http://127.0.0.1:4050/) and activate **Pin**. Its `aria-pressed` state should change. Serve Wasm as `application/wasm` to enable streaming compilation.

`client_build_assets(body, "public")` emits a stylesheet for static content. For interactive content it also loads the adapter and preloads `public/bloodshad.wasm`. Use this helper with the CLI so a page with advanced controls still requests the optimized binary. The hosted-package helper `client_assets` can request a separate Full binary.

## Choose which interactions to ship

`bloodshad build` reads the generated `index.html`. Pass every page sharing the same public directory in a single invocation. Each build replaces the previous selection, which also drops handlers for components you removed. For example, a site with three rendered pages and a calendar inserted later can run

```sh
bloodshad build index.html settings.html "reports/this month.html" calendar
```

- Supply the first HTML path before any extra catalogue slugs. Additional page paths must end in `.html` or `.htm`.
- Include slugs for components and nested children that JavaScript or a later server response inserts. When the initial markup is entirely static, use `bloodshad.client_default_assets("public")` to load the adapter for these future interactions.
- Render again after changing the page. Run `build` again after changing handlers or markup. The CLI reads HTML without rewriting it.
- For static pages the CLI removes its own previous Wasm output. The adapter stays on disk and the browser only requests CSS. The build targets event handlers. It keeps the shared stylesheet and adapter intact.

The CLI uses the library's `client_features` and `client_component` selectors. A temporary Blood workspace combines the project's editable UI sources with missing modules from the matching checkout. The generated dispatcher calls only selected handler groups. Blood compiles it for wasm32 with size optimization and full link-time optimization. Set `BLOOD_CC` to your LLVM Clang executable if necessary. The temporary workspace resolves dependencies offline using the cache populated by `make cli`. Build errors leave the previous binary in place.

## Install and manage files

Run `init` at the root of a fresh standalone package. It creates a workspace containing the application and `vendor/bloodshad`, registers the HTML and local UI dependencies, and copies the license, icons and asset helpers. It places the stylesheet, browser adapter and Core client in `public/`.

```sh
bloodshad add button
bloodshad add dialog
bloodshad add sidebar
bloodshad add calendar
bloodshad add --all
```

Use a catalogue slug with `add` to install a family and its supporting modules. The first component requiring extended handlers switches the prebuilt client to Full. After a selective build, adding an interaction extends the current selection. Use `add --all` for all sources and the prebuilt Full client. Run `build` before deployment to select handlers from the final markup and compile local interaction changes.

Existing sources, CSS and JavaScript survive repeated installs. The CLI records the selected handlers and a checksum in `.bloodshad/client.json`. Keep that file together with the generated `public/bloodshad.wasm` between runs. The CLI refuses to replace a modified or unrecognized Wasm file. Move a custom binary to another path before rebuilding. Only the served HTML and public assets belong on your static host.

For an existing workspace, register a vendor member yourself or use the Git dependency in the [README](../README.md). Keep one source for the package. You can run `bloodshad build` in a folder of rendered pages without `init`. With no vendored package it uses the checkout sources. The command copies missing CSS from the checkout and adds the adapter for interactive pages. Existing assets are preserved.

## Verify the installer

Run `make cli && sh tests/cli.sh` in the checkout. The tests install each family in a fresh Blood project, render pages, execute the generated Wasm in Node and verify preservation of user-edited files.
