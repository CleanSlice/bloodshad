# Contributing

## Set up

Install Blood 0.0.25, Clang with wasm32 support, wasm-ld, Python 3, Node and npm. See the [README](../README.md). Run `blood pkg fetch` and `make dev` from this checkout. The gallery listens at http://127.0.0.1:4050/. Rerun `make build` after changing sources.

## Implement

Consult the [inventory](COMPONENTS.md) and [architecture](ARCHITECTURE.md). Put public markup and options in the library and keep browser-specific bridges generic. Use English throughout. Avoid product-specific data, private assets and credentials. Include a license notice for new third-party material. Prefer small commits with tests and an example that uses only public exports.

## Verify

With the local server running, use a second shell.

```sh
blood test
blood check
blood lint
make verify
npm ci
npx playwright install chromium
npm run test:browser
make cli
sh tests/cli.sh
node tests/consumer.js --source
```

Check small screens and keyboard behavior manually. A new component needs source extraction, a unique anchor and accessible naming. Extend interaction tests and document any limitations. The consumer test reads the rendered Copy code text, compiles it in a separate package and exercises its standalone module.

For a performance change, follow the [benchmark protocol](../bench/README.md). Compare the same hosting profile, preserve the raw samples and report the workload and browser. The Toggle runner builds the CLI from this checkout. Run the [screen benchmark](../bench/SCREENS.md) separately. Only publish complete runs after checking the results against the recorded assets. The main build uses the committed report and does not install comparison clients.

## Release

Create a new version directory, update the manifest, site links, README, tests and changelog, then rerun all checks. Publish the verified source commit and a new annotated tag. Copy the generated site into the Pages branch with all older release directories intact. Compare older directories against the previous Pages commit before pushing. Keep earlier tags immutable.

After deployment, run `node tests/consumer.js`, `GALLERY_URL=https://cleanslice.github.io/bloodshad/ npm run test:browser` and `node tests/host.js`. Confirm the published tag, asset checksums, favicon and full-height scrolling on the custom domain.
