// Only the resulting measurements are used by the site builder.
import { execFileSync } from "node:child_process"
import { createServer } from "node:http"
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { gzipSync } from "node:zlib"
import { cpus, arch, platform, release } from "node:os"
import { fileURLToPath } from "node:url"
import { build } from "esbuild"
import { chromium } from "playwright"
import assert from "node:assert/strict"

process.chdir(fileURLToPath(new URL("../",import.meta.url)))
process.env.NODE_ENV = "production"
const { tree } = await import("./react.mjs")
const { app } = await import("./vue.mjs")
const { renderToString: reactSSR } = await import("react-dom/server")
const { renderToString: vueSSR } = await import("vue/server-renderer")
const { upstream, registryOptions, registryServer } = await import("./registry.mjs")
const { tree: shadcnTree } = await registryServer("shadcn")
const { app: shadcnApp } = await registryServer("shadcn-vue")
// Keep network sensitivity out of the unthrottled and isolated medians.
const network = process.argv.includes("--network")
const profile = {latencyMs:80, downloadMbps:10, uploadMbps:2}
const engines = network ? ["bloodshad", "core", "custom", "shadcn", "shadcn-vue"] :
  ["bloodshad", "core", "custom", "react", "vue", "shadcn", "shadcn-vue"]
const usesReact = engine => engine === "react" || engine === "shadcn"
const sizes = [1,100,1000]
const quick = process.argv.includes("--quick")
const warmup = quick ? 3 : 20
const samples = quick ? 3 : network ? 15 : 33
const clicks = 10
function percentile(list, fraction) {
  const ordered = [...list].sort((a,b) => a - b)
  const position = (ordered.length - 1) * fraction
  const lower = ordered[Math.floor(position)]
  return lower + (ordered[Math.ceil(position)] - lower) * (position % 1)
}
const median = list => percentile(list,0.5)
const read = file => readFileSync(file, "utf8")
const run = (...args) => execFileSync("blood", args, {encoding:"utf8"})
const exe = ".build/bench/render"
mkdirSync(".build/bench",{recursive:true})
run("--frozen","build","comparison.main","--release","-o",exe)

async function ssr(engine, count) {
  const batch = 1000 / count
  const rounds = samples + warmup
  if (engine === "bloodshad") {
    const output = execFileSync(exe, [count, batch, rounds].map(String), {encoding:"utf8"})
    const split = output.indexOf("\n")
    return {html:output.slice(split+1), times:JSON.parse(output.slice(0,split)).slice(warmup).map(ns => ns / batch / 1e6)}
  }
  const react = usesReact(engine)
  const component = {react:tree, vue:app, shadcn:shadcnTree, "shadcn-vue":shadcnApp}[engine]
  const render = react ? () => reactSSR(component(count)) : () => vueSSR(component(count))
  const html = await render()
  const times = []
  for (let i = 0; i < rounds; i++) {
    let bytes = 0
    const start = process.hrtime.bigint()
    if (react) {
      for (let j = 0; j < batch; j++) bytes += render().length
    } else {
      for (let j = 0; j < batch; j++) bytes += (await render()).length
    }
    const ns = Number(process.hrtime.bigint() - start)
    assert.equal(bytes, html.length * batch)
    if (i >= warmup) times.push(ns / batch / 1e6)
  }
  return {html,times}
}

async function client(engine) {
  if (engine === "bloodshad") return read("dist/bloodshad.js")
  const boot = usesReact(engine) ?
    'import {hydrateRoot} from "react-dom/client"; import {tree} from "./'+engine+'.mjs"; hydrateRoot(root, tree(count, ready))' :
    'import {app} from "./'+engine+'.mjs"; app(count, ready).mount(root)'
  const result = await build({
    stdin:{contents:'const root=document.querySelector("main"), count=Number(root.dataset.count); function ready(){document.documentElement.dataset.bloodshad="ready"}\n'+boot,resolveDir:fileURLToPath(new URL(".",import.meta.url))},
    bundle:true, minify:true, format:"esm", platform:"browser", write:false,
    ...registryOptions(engine),
    define:{"process.env.NODE_ENV":'"production"',__VUE_OPTIONS_API__:"true",__VUE_PROD_DEVTOOLS__:"false",__VUE_PROD_HYDRATION_MISMATCH_DETAILS__:"false"}
  })
  return result.outputFiles[0].contents
}

const files = new Map()
function add(path, type, body) {
  const data = gzipSync(body,{level:9})
  files.set(path,{type,data})
  return data.length
}

const results = []
const bloodLists = new Map()
const baseline = {engine:"previous",count:1000,ready:[],isolated:[]}
// A diagnostic, never an interactive result. It has the same DOM but no event handlers.
const control = {engine:"control",count:1000,ready:[],isolated:[],firstScript:[],isolatedFirstScript:[]}
const marker = add("/control.js","text/javascript",'document.documentElement.dataset.bloodshad="ready"')
const original = execFileSync("git",["show","v0.2.0:runtime/bloodshad.js"])
const previousJs = add("/previous.js","text/javascript",original)
run("--frozen","build","installer.main","-o",".build/bloodshad")
for (const engine of engines) {
  // All Bloodshad builds share the native renderer and browser adapter.
  const custom = engine === "custom"
  if (custom) {
    const cwd = ".build/bench/toggle"
    mkdirSync(cwd,{recursive:true})
    writeFileSync(cwd+"/index.html", bloodLists.get(1000).html)
    execFileSync(process.cwd()+"/.build/bloodshad",["build","index.html"],{cwd})
  }
  const core = engine === "core"
  const adapter = (core || custom) ? "bloodshad" : engine
  const js = add("/"+adapter+".js","text/javascript",await client(adapter))
  const module = custom ? "toggle.wasm" : core ? "bloodshad-core.wasm" : "bloodshad-full.wasm"
  const wasm = adapter === "bloodshad" ? add("/"+module,"application/wasm",readFileSync(custom ? ".build/bench/toggle/public/bloodshad.wasm" : "dist/"+module)) : 0
  for (const count of sizes) {
    const {html,times} = (core || custom) ? bloodLists.get(count) : await ssr(engine,count)
    if (engine === "bloodshad") bloodLists.set(count,{html,times})
    const preload = (wasm ? '<meta name="bloodshad-module" content="'+module+'">' : '') +
      '<link rel="modulepreload" href="/'+adapter+'.js">' +
      (wasm ? '<link rel="preload" href="/'+module+'" as="fetch" crossorigin>' : '')
    const page = `<!doctype html><html lang="en"><meta charset="utf-8">${preload}<link rel="icon" href="data:,">
      <style>button{width:80px;height:36px}button[aria-pressed=true]{background:black;color:white}</style>
      <script>
        window.firstScript = performance.now()
        const watcher = new MutationObserver(() => {
          if (document.documentElement.dataset.bloodshad === "ready") {
            window.readyTime = performance.now()
            watcher.disconnect()
          }
        })
        watcher.observe(document.documentElement, {attributes:true, attributeFilter:["data-bloodshad"]})
      </script>
      <main data-count="${count}">${html}</main><script type="module" src="/${adapter}.js"></script></html>`
    const documentBytes = add("/"+engine+"/"+count,"text/html",page)
    console.log(engine,count,"HTML ms",median(times).toFixed(6),"gzip JS/Wasm",js,wasm)
    results.push({engine,count,render:times,ready:[],isolated:[],update:[],gzip:{html:documentBytes,js,wasm}})
    if (engine === "bloodshad" && count === baseline.count) {
      files.set("/bloodshad.wasm",files.get("/bloodshad-full.wasm"))
      const before = page.replace(preload,"").replace("/bloodshad.js","/previous.js")
      baseline.gzip = {html:add("/previous/"+count,"text/html",before),js:previousJs,wasm}
      const passive = before.replace("/previous.js","/control.js")
      control.gzip = {html:add("/control/"+count,"text/html",passive),js:marker,wasm:0}
    }
  }
}

// Keep the HTTP path, compression and cache policy the same for all fixtures.
const server = createServer((request,response) => {
  const url = new URL(request.url,"http://localhost")
  const file = files.get(url.pathname)
  if (!file) return response.writeHead(404).end()
  if (url.searchParams.has("isolated")) {
    response.setHeader("Cross-Origin-Opener-Policy","same-origin")
    response.setHeader("Cross-Origin-Embedder-Policy","require-corp")
  }
  response.writeHead(200,{
    "Content-Type":file.type, "Content-Encoding":"gzip","Content-Length":file.data.length,
    "Cache-Control":"no-store"
  })
  response.end(file.data)
})
const browser = await chromium.launch()
await new Promise(resolve => server.listen(0,"127.0.0.1",resolve))
const origin = "http://127.0.0.1:"+server.address().port
async function visit({engine,count,gzip}, isolated) {
  const context = await browser.newContext({viewport:{width:1280,height:800}})
  try {
    const page = await context.newPage()
    if (network) {
      const cdp = await context.newCDPSession(page)
      await cdp.send("Network.enable")
      await cdp.send("Network.emulateNetworkConditions", {
        offline:false, latency:profile.latencyMs,
        downloadThroughput:profile.downloadMbps * 125000,
        uploadThroughput:profile.uploadMbps * 125000
      })
    }
    const errors = []
    page.setDefaultTimeout(8000)
    page.on("pageerror", error => errors.push(error.message))
    page.on("console", message => {
      if (["warning","error"].includes(message.type())) errors.push(message.text())
    })
    await page.goto(origin+"/"+engine+"/"+count+(isolated ? "?isolated" : ""))
    await page.waitForFunction(() => window.readyTime > 0)
    const sample = await page.evaluate(async ({count,clicks,isolated,passive,registry}) => {
      if (crossOriginIsolated !== isolated) throw new Error("Isolation mismatch")
      const buttons = document.querySelectorAll("main button")
      if (buttons.length !== count) throw new Error("Button count mismatch")
      for (const [i,button] of buttons.entries()) {
        const label = "Item "+(i+1)
        if (button.type !== "button" || button.textContent !== label ||
            button.ariaLabel !== label || button.ariaPressed !== "false") throw new Error("Different markup")
        if (registry && (button.dataset.slot !== "toggle" || button.dataset.state !== "off" ||
            !button.classList.contains("inline-flex") || !button.classList.contains("h-9"))) {
          throw new Error("Missing registry Toggle attributes or default classes")
        }
      }
      const times = []
      // One warm-up pair, then independent on/off pairs across the list.
      for (let i=0; !passive && i<clicks+2; i++) {
        const button = buttons[Math.floor(i/2) * 47 % count]
        const next = i%2 === 0 ? "true" : "false"
        const time = await new Promise((resolve,reject) => requestAnimationFrame(() => {
          const timeout = setTimeout(() => reject(new Error("Toggle did not update")),2000)
          const observer = new MutationObserver(() => {
            const elapsed = performance.now() - start
            observer.disconnect()
            clearTimeout(timeout)
            if (button.ariaPressed !== next) reject(new Error("Wrong button state"))
            if (registry && button.dataset.state !== (next === "true" ? "on" : "off")) {
              reject(new Error("Primitive state differs from aria-pressed"))
            }
            resolve(elapsed)
          })
          observer.observe(button,{attributes:true,attributeFilter:["aria-pressed"]})
          const start = performance.now()
          button.click()
        }))
        if (i >= 2) times.push(time)
      }
      const bytes = [...performance.getEntriesByType("navigation"),...performance.getEntriesByType("resource")]
        .reduce((sum,entry) => sum + entry.encodedBodySize,0)
      return {ready:window.readyTime,firstScript:window.firstScript,times,bytes}
    },{count,clicks:isolated && engine!=="previous" ? clicks : 0,isolated,passive:engine==="control",registry:Object.hasOwn(upstream,engine)})
    assert.deepEqual(errors,[])
    assert.equal(sample.bytes,gzip.html+gzip.js+gzip.wasm)
    if (network) {
      await page.waitForFunction(() => performance.getEntriesByName("first-contentful-paint").length > 0)
      return await page.evaluate(() => ({
        ready:window.readyTime,
        paint:performance.getEntriesByName("first-contentful-paint")[0].startTime,
        download:Math.max(...performance.getEntriesByType("resource").map(r=>r.responseEnd)),
        ttfb:performance.getEntriesByType("navigation")[0].responseStart
      }))
    }
    return {ready:sample.ready,firstScript:sample.firstScript,update:sample.times.length ? median(sample.times) : null}
  } finally {
    await context.close()
  }
}

const cases = network
  ? results.map(({engine,count,gzip})=>({engine,count,gzip,observations:[]}))
  : [...results,baseline,control]
try {
  // Rotate engine order within each size. Use a fresh context for every navigation.
  for (let round = -1; round < samples; round++) {
    const modes = network ? [false] : round%2===0 ? [false,true] : [true,false]
    for (const isolated of modes) {
      for (const count of sizes) {
        const group = cases.filter(row => row.count === count)
        for (let i=0; i<group.length; i++) {
          const row = group[(i+round+group.length)%group.length]
          const visitData = await visit(row,isolated)
          if (round < 0) continue
          if (network) {
            row.observations.push(visitData)
            continue
          }
          const {ready,firstScript,update} = visitData
          row[isolated ? "isolated" : "ready"].push(ready)
          if (row === control) row[isolated ? "isolatedFirstScript" : "firstScript"].push(firstScript)
          if (update !== null) row.update.push(update)
        }
      }
    }
    if (round>=0 && (round+1)%5===0) console.log("Finished round",round+1)
  }
} finally {
  await browser.close()
  server.close()
}
const versions = JSON.parse(read("bench/package.json")).devDependencies
const environment = {date:new Date().toISOString().slice(0,10),cpu:cpus()[0].model,os:[platform(),arch(),release()].join(" "),
  blood:run("--version").trim(),node:process.version,chromium:browser.version(),...versions}
if (network) {
  const diagnostics = cases.map(row => ({
    ...row,
    fcpMs:median(row.observations.map(x=>x.paint)),
    readyMs:median(row.observations.map(x=>x.ready))
  }))
  console.table(diagnostics.map(({engine,count,fcpMs,readyMs}) => ({engine,count,fcpMs,readyMs})))
  writeFileSync(".build/bench/network.json", JSON.stringify({environment,upstream,samples,profile,diagnostics},null,2)+"\n")
} else {
  const rows = results.map(({engine,count,render,ready,isolated,update,gzip}) => ({
    engine,count,renderMs:median(render),readyMs:median(ready),isolatedMs:median(isolated),updateMs:median(update),
    readyQ1:percentile(ready,0.25),readyQ3:percentile(ready,0.75),
    jsBytes:gzip.js,wasmBytes:gzip.wasm,htmlBytes:gzip.html
  }))
  console.table(rows)
  console.log("Previous adapter without preloads, 1,000 toggles (ms)",median(baseline.ready),median(baseline.isolated))
  console.log("Non-interactive control, 1,000 buttons (ms)",median(control.ready),median(control.isolated))
  writeFileSync(".build/bench/report.json", JSON.stringify({environment,upstream,samples,warmup,clicks,rows,results,baseline,control},null,2)+"\n")
}
