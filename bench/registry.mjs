// Compile the pinned registry files for both SSR and hydration before timing.
import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import assert from "node:assert/strict"
import { build } from "esbuild"
import { parse, compileScript, registerTS } from "@vue/compiler-sfc"
import ts from "typescript"

const here = new URL(".", import.meta.url)
const digest = url => createHash("sha256").update(readFileSync(url)).digest("hex")
export const upstream = JSON.parse(readFileSync(new URL("vendor/sources.json", here), "utf8"))
export function verifySources(manifest) {
  for (const [engine, source] of Object.entries(manifest)) {
    assert.equal(digest(new URL("../" + source.localLicense, here)), source.licenseSha256, engine + " license")
    for (const [filename, sha256] of Object.entries(source.filesSha256)) {
      const file = new URL("vendor/" + engine + "/" + filename, here)
      assert.equal(digest(file), sha256, "Unexpected changes to " + file.pathname)
    }
  }
}
verifySources(upstream)

registerTS(() => ts)
export function registryOptions(engine, ssr = false) {
  if (engine === "shadcn") return { jsx:"automatic" }
  if (engine !== "shadcn-vue") return {}
  return {
    // Both upstream components import "cn". Keep each project's locked version.
    alias: { cn:"cn-vue" },
    plugins: [{
      name:"vue-registry",
      setup(builder) {
        builder.onLoad({filter:/\.vue$/}, ({path:filename}) => {
          const {descriptor, errors} = parse(readFileSync(filename,"utf8"), {filename})
          if (errors.length) throw errors[0]
          const {content} = compileScript(descriptor, {
            id:filename.split("/").pop().split(".")[0].toLowerCase(), isProd:true, inlineTemplate:true,
            templateOptions:{ssr, isProd:true}
          })
          return {contents:content, loader:"ts"}
        })
      }
    }]
  }
}

export async function registryServer(engine) {
  // External packages share the renderer's React/Vue instance.
  const file = new URL(".build/" + engine + ".mjs",here)
  await build({
    entryPoints:[fileURLToPath(new URL(engine + ".mjs",here))],
    outfile:fileURLToPath(file), bundle:true, platform:"node", format:"esm",
    packages:"external", ...registryOptions(engine,true)
  })
  return import(file.href)
}
