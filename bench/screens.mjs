import assert from "node:assert/strict"
import {execFileSync} from "node:child_process"
import {createHash} from "node:crypto"
import {createServer} from "node:http"
import {mkdirSync, readFileSync, writeFileSync} from "node:fs"
import {gzipSync} from "node:zlib"
import {cpus, arch, platform, release} from "node:os"
import {fileURLToPath} from "node:url"
import {chromium} from "playwright"
import {fixtures} from "./screens/fixtures.mjs"
import {probe} from "./screens/probe.mjs"

process.chdir(fileURLToPath(new URL("../", import.meta.url)))
process.env.NODE_ENV = "production"
const {verifySources} = await import("./registry.mjs")
const {compile} = await import("./screens/compile.mjs")
const read = path => readFileSync(path,"utf8")
const upstream = JSON.parse(read("bench/vendor/screens.json"))
verifySources(upstream)

const quick = process.argv.includes("--quick")
const samples = quick ? 3 : 33
const warmup = quick ? 3 : 20
const batch = 5
const blood = (...args) => execFileSync("blood", args, {encoding:"utf8"})
const executable = ".build/bench/screens-render"
mkdirSync(".build/bench",{recursive:true})
blood("--frozen","build","comparison.main","--release","-o",executable)
const screens = Object.keys(fixtures)
const engines = ["bloodshad","shadcn","shadcn-vue"]
const median = series => [...series].sort((a,b) => a-b)[Math.floor(series.length/2)]
const checksum = content => createHash("sha256").update(content).digest("hex")
const assets = new Map(["/bloodshad.js", "/bloodshad-core.wasm", "/bloodshad-full.wasm"]
  .map(path => [path, readFileSync("dist"+path)]))
const files = new Map()
function add(path, type, body) {
  const data = gzipSync(body, {level:9})
  files.set(path,{type,data,sha256:checksum(body)})
  return data.length
}

async function prepare(screen, engine) {
  const data = fixtures[screen]
  const fixture = JSON.stringify(data).replaceAll("<","\\u003c")
  const path = "/"+screen+"/"+engine
  const isBlood = engine === "bloodshad"
  const client = isBlood ? screen === "data-table" ? "full" : "core" : engine === "shadcn" ? "react" : "vue"
  const script = isBlood ? "/bloodshad.js" : path+".js"
  const module = "/bloodshad-"+client+".wasm"
  let html, renderMs = [], js
  if (isBlood) {
    const output = execFileSync(executable,[screen,String(batch),String(samples+warmup),fixture],{encoding:"utf8"})
    const split = output.indexOf("\n")
    html = output.slice(split+1)
    renderMs = JSON.parse(output.slice(0,split)).slice(warmup).map(ns => ns / batch / 1e6)
    js = assets.get(script)
  } else {
    const bundle = await compile(engine, screen)
    js = bundle.js
    const render = () => bundle.render(data)
    html = await render()
    for (let i=0; i<samples+warmup; i++) {
      let length = 0
      const start = process.hrtime.bigint()
      if (engine === "shadcn") {
        for (let n=0; n<batch; n++) length += render().length
      } else {
        for (let n=0; n<batch; n++) length += (await render()).length
      }
      const ns = Number(process.hrtime.bigint()-start)
      assert.equal(length, batch*html.length)
      if (i >= warmup) renderMs.push(ns / batch / 1e6)
    }
  }
  const jsBytes = add(script,"text/javascript",js)
  const wasmBytes = isBlood ? add(module,"application/wasm",assets.get(module)) : 0
  const resources = {[script]:jsBytes}
  if (isBlood) resources[module] = wasmBytes
  const preload = isBlood ? `<meta name="bloodshad-module" content="${module}">
    <link rel="preload" href="${module}" as="fetch" crossorigin>` : ""
  const props = isBlood ? "" : `<script type="application/json" id="fixture">${fixture}</script>`
  const document = `<!doctype html><html lang="en"><meta charset="utf-8"><link rel="icon" href="data:,">
    <link rel="modulepreload" href="${script}">${preload}
    <style>${read("bench/screens/screen.css")}</style>
    <script>
      const watcher = new MutationObserver(() => {
        if (document.documentElement.dataset.bloodshad === "ready") {
          window.readyTime = performance.now()
          watcher.disconnect()
        }
      })
      watcher.observe(document.documentElement,{attributes:true,attributeFilter:["data-bloodshad"]})
    </script>
    <main>${html}</main>${props}<script type="module" src="${script}"></script></html>`
  const htmlBytes = add(path,"text/html; charset=utf-8",document)
  assert.equal(renderMs.length, samples)
  console.log(screen, engine, client, "SSR ms", median(renderMs).toFixed(4), "gzip", htmlBytes+jsBytes+wasmBytes)
  return {screen,engine,client,path,resources,htmlBytes,jsBytes,wasmBytes,renderMs,visits:[]}
}

const results = []
for (const screen of screens) {
  for (const engine of engines) results.push(await prepare(screen,engine))
}

const server = createServer((req,res) => {
  const file = files.get(req.url)
  if (!file) return res.writeHead(404).end()
  res.writeHead(200,{
    "Content-Type":file.type,"Content-Encoding":"gzip","Content-Length":file.data.length,"Cache-Control":"no-store"
  }).end(file.data)
})
const browser = await chromium.launch()
const environment = {
  browser:browser.version(), viewport:[1280,800], node:process.version, blood:blood("--version").trim(),
  os:[platform(),release(),arch()].join(" "), cpu:cpus()[0].model,
  dependencies:JSON.parse(read("bench/package.json")).devDependencies,
  playwright:JSON.parse(read("node_modules/playwright/package.json")).version,
  lockSha256:checksum(read("bench/package-lock.json")),
  assetsSha256:Object.fromEntries(Array.from(files, ([name,file]) => [name,file.sha256]))
}
try {
  await new Promise(resolve => server.listen(0,"127.0.0.1",resolve))
  const origin = "http://127.0.0.1:"+server.address().port
  for (let round=-1; round<samples; round++) {
    for (let s=0; s<screens.length; s++) {
      for (let e=0; e<engines.length; e++) {
        const row = results[((s+round+1)%screens.length)*engines.length + (e+round+1)%engines.length]
        const visit = await probe(browser, origin+row.path, row, round < 0)
        if (round >= 0) row.visits.push(visit)
      }
    }
    console.log(round < 0 ? "Verified workflows" : "Round "+(round+1)+"/"+samples)
  }
} finally {
  server.close()
  await browser.close()
}

const rows = results.map(({screen,engine,client,renderMs,visits,htmlBytes,jsBytes,wasmBytes}) => {
  assert.equal(visits.length,samples)
  const metric = key => median(visits.map(v => v[key]))
  return {screen,engine,client,renderMs:median(renderMs),fcpMs:metric("fcpMs"),readyMs:metric("readyMs"),
    domMs:metric("domMs"),eventMs:metric("eventMs"),htmlBytes,jsBytes,wasmBytes}
})
console.table(rows)
const report = {quick,samples,batch,warmup,environment,upstream,rows,results}
writeFileSync(".build/bench/screens.json",JSON.stringify(report,null,2)+"\n")
