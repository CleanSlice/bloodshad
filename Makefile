SHELL := /bin/sh
BLOOD ?= blood
PORT ?= 4050
WASM_CC ?= $(or $(BLOOD_CC),$(firstword $(wildcard /opt/homebrew/opt/llvm/bin/clang /usr/local/opt/llvm/bin/clang)),clang)

.PHONY: build test verify dev serve
build:
	mkdir -p dist/assets .build
	$(BLOOD) --frozen build gallery.main -o .build/gallery
	.build/gallery
	BLOOD_CC="$(WASM_CC)" $(BLOOD) --frozen build runtime.init --target wasm32 --emit cdylib -o dist/bloodshad.wasm
	BLOOD_CC="$(WASM_CC)" $(BLOOD) --frozen build gallery.dispatch --target wasm32 --emit cdylib -o dist/site.wasm
	cp ui/bloodshad.css runtime/bloodshad.js dist/
	cp gallery/assets/* brand/* dist/assets/
	cp -R licenses LICENSE dist/
	mkdir -p dist/v0.2.1
	cp dist/bloodshad.css dist/bloodshad.js dist/bloodshad.wasm dist/v0.2.1/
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
