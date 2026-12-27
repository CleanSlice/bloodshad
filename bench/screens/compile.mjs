import {fileURLToPath} from "node:url"
import {build} from "esbuild"
import {registryOptions} from "../registry.mjs"

const here = new URL("../", import.meta.url)
const groups = {
  card:["Card","CardHeader","CardTitle","CardContent"],
  tabs:["Tabs","TabsList","TabsTrigger","TabsContent"],
  table:["Table","TableHeader","TableBody","TableHead","TableRow","TableCell"],
  input:["Input"],
  button:["Button"]
}
const screens = {
  dashboard:["tabs","card","table"],
  authentication:["card","input","button"],
  "data-table":["input","button","table"]
}

// Generate a separate static import graph for each screen, identical for SSR and hydration.
export async function compile(engine, screen) {
  const react = engine === "shadcn"
  const names = screens[screen].flatMap(group => groups[group])
  const imports = screens[screen].map(group => react
    ? `import {${groups[group]}} from "./vendor/shadcn/${group}.tsx"`
    : groups[group].map(name => `import ${name} from "./vendor/shadcn-vue/${group}/${name}.vue"`).join("\n")
  ).join("\n")
  const contents = `${imports}
    import {${screen === "data-table" ? "dataTable" : screen}} from "./screens/views.mjs"
    import {app} from "./screens/${react ? "react" : "vue"}.mjs"
    export const root = (data, ready) => app(${screen === "data-table" ? "dataTable" : screen}, {${names}}, data, ready)
  `
  const resolveDir = fileURLToPath(here)
  const file = new URL(".build/" + engine + "-" + screen + ".mjs", here)
  await build({
    absWorkingDir:resolveDir, stdin:{contents, resolveDir}, outfile:fileURLToPath(file), bundle:true,
    platform:"node", format:"esm", packages:"external", ...registryOptions(engine, true)
  })
  const {root} = await import(file.href)
  const {renderToString} = react ? await import("react-dom/server") : await import("vue/server-renderer")
  const boot = `
    function ready() { document.documentElement.dataset.bloodshad = "ready" }
    const tree = root(JSON.parse(document.getElementById("fixture").textContent), ready)
    const container = document.querySelector("main")
    ${react ? 'import {hydrateRoot} from "react-dom/client"; hydrateRoot(container, tree)' : 'tree.mount(container)'}
  `
  const result = await build({
    absWorkingDir:resolveDir, stdin:{contents:contents+boot, resolveDir}, bundle:true, format:"esm",
    platform:"browser", minify:true, write:false, ...registryOptions(engine),
    define:{"process.env.NODE_ENV":'"production"', __VUE_OPTIONS_API__:"true",
      __VUE_PROD_DEVTOOLS__:"false", __VUE_PROD_HYDRATION_MISMATCH_DETAILS__:"false"}
  })
  return {render:data => renderToString(root(data)), js:result.outputFiles[0].contents}
}
