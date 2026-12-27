SHELL := /bin/sh
BLOOD ?= blood
PORT ?= 4050
WASM_CC ?= $(or $(BLOOD_CC),$(firstword $(wildcard /opt/homebrew/opt/llvm/bin/clang /usr/local/opt/llvm/bin/clang)),clang)

WASM_FLAGS := --target wasm32 --emit cdylib --release --opt z --lto full

.PHONY: build test verify dev serve
build:
	mkdir -p dist/assets .build
	$(BLOOD) --frozen build gallery.main -o .build/gallery
	.build/gallery
	BLOOD_CC="$(WASM_CC)" $(BLOOD) --frozen build runtime.init $(WASM_FLAGS) -o dist/bloodshad-full.wasm
	BLOOD_CC="$(WASM_CC)" $(BLOOD) --frozen build core_client.dispatch $(WASM_FLAGS) -o dist/bloodshad-core.wasm
	BLOOD_CC="$(WASM_CC)" $(BLOOD) --frozen build gallery.dispatch $(WASM_FLAGS) -o dist/site.wasm
	cp dist/bloodshad-core.wasm dist/bloodshad.wasm
	cp ui/bloodshad.css dist/
	cat runtime/wire.js runtime/bloodshad.js > dist/bloodshad.js
	cp gallery/assets/* brand/* dist/assets/
	cp -R licenses LICENSE dist/
	mkdir -p dist/v0.4.0
	cp dist/bloodshad.css dist/bloodshad.js dist/bloodshad.wasm dist/bloodshad-core.wasm dist/bloodshad-full.wasm dist/v0.4.0/
	touch dist/.nojekyll

test:
	$(BLOOD) test

verify: test
	$(BLOOD) check
	$(BLOOD) lint
	$(MAKE) build
	node --test tests/*.mjs

dev: build
	$(MAKE) serve

serve:
	python3 -m http.server $(PORT) --bind 127.0.0.1 --directory dist

.PHONY: cli
cli: build
	$(BLOOD) --frozen build installer.main -o .build/bloodshad
