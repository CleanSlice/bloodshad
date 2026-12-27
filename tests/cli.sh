#!/bin/sh
set -eu
root=$(pwd)
cli=$root/.build/bloodshad
scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT
cd "$scratch"
blood new demo
cd demo
"$cli" init
test -s public/bloodshad.css
test -s public/bloodshad.js
test -s public/bloodshad.wasm
cmp public/bloodshad.wasm "$root/dist/bloodshad-core.wasm"
cp -R vendor "$scratch/base"
cp .bloodshad/client.json "$scratch/core.json"
for name in $(awk '!seen[$2]++{print $1}' "$root/.build/components.txt"); do
    echo "Checking $name"
    rm -rf vendor
    cp -R "$scratch/base" vendor
    cp "$scratch/core.json" .bloodshad/client.json
    cp "$root/dist/bloodshad-core.wasm" public/bloodshad.wasm
    "$cli" add "$name"
    case "$name" in
        calendar|data-table|sonner|virtual-scroll) cmp public/bloodshad.wasm "$root/dist/bloodshad-full.wasm" ;;
        button|input|tabs|dialog) cmp public/bloodshad.wasm "$root/dist/bloodshad-core.wasm" ;;
    esac
    blood check
done
"$cli" add button
echo '// local edit' >> vendor/bloodshad/actions.blood
"$cli" add dialog
"$cli" add sidebar
"$cli" add --all
cmp public/bloodshad.wasm "$root/dist/bloodshad-full.wasm"
grep -q 'local edit' vendor/bloodshad/actions.blood
if "$cli" add ../invalid; then exit 1; fi
cp "$root/docs/quick-start.txt" main.blood
blood check
blood run > index.html
grep -q 'Email alerts' index.html

# Exercise builds in a real project, including source edits, multiple pages and a
# dynamically inserted dialog. Compile exactly the same markup that the app renders.
cat > main.blood <<'BLOOD'
namespace demo

pub fn main() fails { std.sys.IoError } {
    provide { std.sys.Host } {
        let body = bloodshad.toggle("Pin", html"Pin")
        let head = bloodshad.client_build_assets(body, "public")
        let page = html"<html><head>$head</head><body>$body</body></html>"
        std.sys.Stdio.write_out(page.as_str())?
    }
}
BLOOD
blood run > index.html
cp index.html "$scratch/original.html"
grep -q 'public/bloodshad.wasm' index.html
cp package.lock "$scratch/lock"
"$cli" build
test "$(wc -c < public/bloodshad.wasm)" -lt "$(wc -c < "$root/dist/bloodshad-core.wasm")"
cp public/bloodshad.wasm "$scratch/toggle.wasm"
sed 's/bloodshad.toggle("Pin", html"Pin")/bloodshad.calendar("start", "Start", "2026-04-02")/' main.blood > other.blood.txt
mv other.blood.txt main.blood
blood run > "another page.html"
sed 's/out.send("emit","@root",e.value)/out.send("emit","@root","edited")/' vendor/bloodshad/calendar.blood > edited.txt
mv edited.txt vendor/bloodshad/calendar.blood
"$cli" build index.html "another page.html" dialog
test "$(wc -c < public/bloodshad.wasm)" -lt "$(wc -c < "$root/dist/bloodshad-full.wasm")"
cmp index.html "$scratch/original.html"
cmp package.lock "$scratch/lock"
cp "$root/runtime/wire.js" "$scratch/wire.mjs"
node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { encodeWire, decodeWire } from '../wire.mjs'

for (const [file, combined] of [['../toggle.wasm', false], ['public/bloodshad.wasm', true]]) {
  const { instance } = await WebAssembly.instantiate(await readFile(file))
  const wasm = instance.exports
  wasm.__wasm_call_ctors?.()
  function dispatch(action, slot, value = '') {
    const bytes = encodeWire({kind: 'click', action, slot, value})
    const input = wasm.blood_alloc(bytes.length, 16)
    const output = wasm.blood_alloc(4096, 16)
    new Uint8Array(wasm.memory.buffer, input, bytes.length).set(bytes)
    const size = wasm.bs_dispatch(input, bytes.length, output, 4096)
    assert.ok(size <= 4096)
    const patches = decodeWire(new Uint8Array(wasm.memory.buffer, output, size))
    wasm.blood_free(output, 4096)
    wasm.blood_free(input, bytes.length)
    return patches
  }
  assert.ok(dispatch('toggle', 'toggle').some(p => p.name === 'aria-pressed' && p.value === 'true'))
  const day = dispatch('day', 'calendar', '2026-04-05')
  if (combined) assert.ok(day.some(p => p.op === 'emit' && p.value === 'edited'))
  else assert.deepEqual(day, [])
  assert.equal(dispatch('open', 'dialog').some(p => p.op === 'modal'), combined)
}
JS

# A failed compilation or invalid argument leaves the previous client intact.
cp public/bloodshad.wasm "$scratch/working.wasm"
if BLOOD_CC="$scratch/missing-clang" "$cli" build; then exit 1; fi
if "$cli" build index.html not-a-component; then exit 1; fi
if "$cli" build index.html missing.html; then exit 1; fi
cmp public/bloodshad.wasm "$scratch/working.wasm"

# Purge static pages without clobbering custom assets or removing unrelated files.
echo '/* local */' >> public/bloodshad.css
echo '<article>Static content</article>' > static.html
"$cli" build static.html
test ! -e public/bloodshad.wasm
echo "custom binary" > public/bloodshad.wasm
"$cli" init
if "$cli" build static.html; then exit 1; fi
grep -q 'custom binary' public/bloodshad.wasm
grep -q 'local' public/bloodshad.css
grep -q 'local edit' vendor/bloodshad/actions.blood

# A package-manager project can build from a standalone HTML directory.
mkdir "$scratch/standalone"
cd "$scratch/standalone"
echo '<p>Static</p>' > index.html
"$cli" build
cmp public/bloodshad.css "$root/dist/bloodshad.css"
test ! -e public/bloodshad.js
test ! -e public/bloodshad.wasm
echo '/* custom */' >> public/bloodshad.css
cp "$scratch/original.html" index.html
"$cli" build
test -s public/bloodshad.wasm
grep -q 'custom' public/bloodshad.css
cmp public/bloodshad.js "$root/dist/bloodshad.js"
test ! -e vendor
test ! -e workspace.blood
