# Install editable source

The native Blood CLI runs from a checkout. It finds the source tree relative to its executable. Keep the executable inside `.build` or put that directory on PATH. Use Blood 0.0.25 and the build tools in the [README](../README.md).

```sh
git clone --branch v0.3.0 https://github.com/CleanSlice/bloodshad.git
cd bloodshad
make cli
export PATH="$PWD/.build:$PATH"
cd ..
blood new demo
cd demo
bloodshad init
bloodshad add button
bloodshad add dialog
bloodshad add sidebar
blood check
```

Run init at the root of a fresh standalone project. It registers the root and `vendor/bloodshad` as workspace members, asks `blood pkg add` to resolve html and the local dependency, and copies the license, icons and four browser assets. Include `public/bloodshad.css` and load `public/bloodshad.js` as a module from your page. Keep the chosen Wasm binary beside the module. The default is `public/bloodshad.wasm`. For [Core](../README.md#choose-the-smallest-client-for-your-page), set the meta value to `bloodshad-core.wasm` and preload `public/bloodshad-core.wasm`. Only one binary is requested. Theme tokens live in the stylesheet.

Use a catalogue slug with `add`. This copies the entire family file and its supporting modules. Use `bloodshad add --all` for all sources including the event dispatcher. Commands skip existing source and asset files. To change a client interaction, rebuild the Wasm module from the matching checkout. Editing a renderer alone does not rebuild the precompiled client.

For a workspace you maintain, add a vendor member to the existing members list, copy `ui` into that folder and register its relative path with `blood pkg add` in the consumer. Keep one source for the package. For the packaged installation use the Git dependency in the README instead.

Run `make cli && sh tests/cli.sh` in the repository to exercise each family in isolation and verify that local edits survive repeated installs.
