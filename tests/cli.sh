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
test -s public/bloodshad-core.wasm
cp -R vendor "$scratch/base"
for name in $(awk '!seen[$2]++{print $1}' "$root/.build/components.txt"); do
    echo "Checking $name"
    rm -rf vendor
    cp -R "$scratch/base" vendor
    "$cli" add "$name"
    blood check
done
"$cli" add button
echo '// local edit' >> vendor/bloodshad/actions.blood
"$cli" add dialog
"$cli" add sidebar
"$cli" add --all
grep -q 'local edit' vendor/bloodshad/actions.blood
if "$cli" add ../invalid; then exit 1; fi
cp "$root/docs/quick-start.txt" main.blood
blood check
blood run > index.html
grep -q 'Email alerts' index.html
