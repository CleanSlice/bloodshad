// Compile the exact text offered by Copy code in a fresh package.
// Use --source before a release to test the local CLI and local assets.
import { chromium } from "playwright"
import { execFileSync } from "node:child_process"
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { createServer } from "node:http"
import assert from "node:assert/strict"
const local = process.argv.includes("--source")
const version = "v0.4.0"
const packageArgs = [
  ["pkg","add","html"],
  ["pkg","add",`github:CleanSlice/bloodshad@${version}`,"--path","ui","--name","bloodshad"]
]
const cliArgs = [["init"],["add","--all"]]
const commands = (bin,steps) => steps.map(args => [bin,...args].join(" "))
const tmp = mkdtempSync(join(tmpdir(),"bloodshad-"))
const cwd = join(tmp,"demo")
const run = (...args) => execFileSync("blood",args,{cwd,encoding:"utf8",maxBuffer:8*1024*1024})
const browser = await chromium.launch()
const starters = ["dashboard","authentication","data-table","settings"]
const server = createServer((req,res) => {
  const file = new URL(req.url,"http://localhost").pathname
  const type = {js:"text/javascript",css:"text/css",wasm:"application/wasm",jpg:"image/jpeg",svg:"image/svg+xml"}[file.split(".").pop()]
  if (["/", "/examples", "/core", "/custom", "/static", ...starters.map(id => "/"+id)].includes(file)) {
    res.setHeader("Content-Type","text/html; charset=utf-8")
    res.end(readFileSync(join(cwd,file === "/" ? "index.html" : file.slice(1)+".html")))
  } else if (/^\/(?:assets|public|release)\/[\w.-]+$/.test(file) && type) {
    res.setHeader("Content-Type",type)
    res.end(readFileSync(file.startsWith("/release/") ? join("dist",version,file.slice(9)) :
      join(file.startsWith("/assets/") ? "dist" : cwd,file)))
  } else { res.writeHead(404).end() }
})
try {
  execFileSync("blood",["new","demo"],{cwd:tmp})
  if (local) {
    const cli = resolve(".build/bloodshad")
    for (const args of cliArgs) execFileSync(cli,args,{cwd})
  } else {
    run("toolchain","use","0.0.25")
    for (const args of packageArgs) run(...args)
    console.log(run("pkg","info","bloodshad"))
  }
  const page = await browser.newPage()
  const failures = []
  page.on("pageerror",error=>failures.push(error.message))
  page.on("response",response=>{if (response.status()>=400) failures.push(response.url())})
  await page.setContent(readFileSync("dist/index.html","utf8").replace(/<script[^>]*><\/script>/g,""))
  const install = commands("blood",packageArgs)
  const prompt = await page.locator("code#home-agent").textContent()
  assert.ok(prompt.startsWith(`Install Bloodshad ${version} `))
  assert.ok(prompt.endsWith(`https://raw.githubusercontent.com/CleanSlice/bloodshad/${version}/README.md`))
  assert.equal(await page.locator("code#install").textContent(),install.join("\n"))
  assert.equal(await page.locator("code#home-package").textContent(),install.join(" && "))
  assert.equal(await page.locator("code#home-cli").textContent(),commands("bloodshad",cliArgs).join(" && "))
  const code = await page.locator('code[id^=sample-],code[id^=block-],code[id^=live-source-]').allTextContents()
  assert.ok(code.length >= 102)
  const starter = await page.locator("#quick-start").textContent()
  assert.equal(starter,readFileSync("docs/quick-start.txt","utf8"))
  const paths = source => local ? source.replaceAll(`https://cleanslice.github.io/bloodshad/${version}`,"release") : source
  for (const id of starters) {
    const source = await page.locator("#starter-source-"+id).textContent()
    writeFileSync(join(cwd,"main.blood"),paths(source))
    run("check")
    writeFileSync(join(cwd,id+".html"),run("run"))
  }
  const main = paths(starter)
  const custom = await page.locator("#core-module").textContent()
  assert.ok(custom.includes('bloodshad.client_build_assets(body, "public")'))
  writeFileSync(join(cwd,"main.blood"), main)
  run("check")
  writeFileSync(join(cwd,"index.html"),run("run"))
  function compileExamples(file,template,snippets) {
    const bodies = snippets.map((value,i) => 'priv fn example_'+i+'() -> html.Html {\n'+value+'\n}').join("\n\n")
    const calls = snippets.map((_,i)=>'example_'+i+'()').join(",\n")
    const program = template.replace(/        let favorite = [\s\S]*?        let body = /, "        let examples = html.Html.concat([\n"+calls+"\n])\n        let body = ").replace("$alerts$favorite","$examples")
    writeFileSync(join(cwd,"main.blood"),program+"\n"+bodies+"\n")
    run("check")
    writeFileSync(join(cwd,file),run("run"))
  }
  compileExamples("examples.html",main,code)
  // The same starter selects CSS, Core or Full based on the final rendered markup.
  const ids = ["toggle","tabs","dialog","password-input","input-otp","resizable","tree-view","select"]
  const examples = await Promise.all(ids.map(id => page.locator("#sample-"+id).textContent()))
  compileExamples("core.html",main,examples)
  compileExamples("static.html",main,['    bloodshad.switch("alerts", "Email alerts", bloodshad.Choice { checked: true })'])
  writeFileSync(join(cwd,"main.blood"),custom)
  run("check")
  writeFileSync(join(cwd,"custom.html"),run("run"))
  if (local) execFileSync(resolve(".build/bloodshad"),["build","custom.html"],{cwd})
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve))
  const url = "http://127.0.0.1:"+server.address().port
  const ready = () => page.locator("html[data-bloodshad=ready]").waitFor({timeout:15000})
  const wasm = []
  page.on("request",req=>{if (req.url().endsWith(".wasm")) wasm.push(req.url().split("/").pop())})
  await page.goto(url+"/static")
  assert.equal(await page.locator("script,link[rel=preload],link[rel=modulepreload]").count(),0)
  assert.equal(await page.locator("link[rel=stylesheet]").count(),1)
  await page.locator("#alerts").press("Space")
  assert.equal(await page.locator("#alerts").isChecked(),false)
  assert.deepEqual(wasm,[])
  const favorite = page.getByRole("button",{name:"Favorite",exact:true})
  await page.goto(url)
  await ready()
  assert.deepEqual(wasm,["bloodshad.wasm"])
  await favorite.press("Space")
  assert.equal(await favorite.getAttribute("aria-pressed"),"true")
  await page.locator("#alerts").press("Space")
  assert.equal(await page.locator("#alerts").isChecked(),false)
  if (local) {
    // Misconfigured static hosts can serve Wasm as opaque bytes. Reuse the response.
    let requests = 0
    await page.route("**/bloodshad.wasm", async route => {
      requests++
      await route.fulfill({path:join(cwd,"public/bloodshad.wasm"),contentType:"application/octet-stream"})
    })
    await page.goto(url+"/custom")
    await ready()
    await favorite.click()
    assert.equal(await favorite.getAttribute("aria-pressed"),"true")
    await page.locator("#alerts").press("Space")
    assert.equal(await page.locator("#alerts").isChecked(),false)
    assert.equal(requests,1)
    await page.unroute("**/bloodshad.wasm")
  }
  for (const [path,client] of [["examples","bloodshad-full.wasm"],["core","bloodshad.wasm"]]) {
    wasm.length = 0
    await page.goto(url+"/"+path)
    await ready()
    await page.locator("#profile-tab-0").press("End")
    await page.locator("#profile-panel-2").waitFor()
    await page.locator("[data-bs-open=prefs]").click()
    await page.locator("#prefs[open]").waitFor()
    await page.keyboard.press("Escape")
    await page.locator("#prefs[open]").waitFor({state:"hidden"})
    await page.locator('[data-click=password][aria-controls=secret]').click()
    assert.equal(await page.locator("#secret").getAttribute("type"),"text")
    await page.locator("#pin").fill("0a12")
    assert.equal(await page.locator("#pin").inputValue(),"012")
    const toggle = page.locator('[data-slot=toggle][aria-label=Bold]').first()
    await toggle.press("Space")
    assert.equal(await toggle.getAttribute("aria-pressed"),"true")
    if (path === "examples") {
      const column = page.locator('[data-slot=data-table] [data-click=sort]').first()
      const order = () => column.locator("..").getAttribute("aria-sort")
      const before = await order()
      await column.click()
      assert.equal(await order(),before === "ascending" ? "descending" : "ascending")
    }
    assert.deepEqual(wasm,[client])
  }
  for (const id of starters) {
    wasm.length = 0
    await page.goto(url+"/"+id)
    if (id === "settings") {
      assert.equal(await page.locator('script,link[rel=preload]').count(),0)
      await page.locator("#run-prefs-push").press("Space")
      assert.equal(await page.locator("#run-prefs-push").isChecked(),true)
      await page.getByRole("button",{name:"Reset to defaults"}).click()
      assert.equal(await page.locator("#run-prefs-push").isChecked(),false)
      assert.deepEqual(wasm,[])
    } else {
      await ready()
      assert.deepEqual(wasm,[id === "data-table" ? "bloodshad-full.wasm" : "bloodshad.wasm"])
      if (id === "dashboard") {
        await page.getByRole("tab",{name:"May"}).click()
        assert.match(await page.getByRole("tabpanel").innerText(),/12,480/)
      } else if (id === "authentication") {
        await page.locator("[data-click=password]").click()
        assert.equal(await page.locator("#run-auth-password").getAttribute("type"),"text")
      } else {
        await page.getByRole("button",{name:/Amount/}).click()
        assert.match(await page.locator("tbody tr").first().innerText(),/99\.00/)
      }
    }
  }
  assert.deepEqual(failures,[])
  console.log("OK – clean "+(local ? "source install" : "GitHub package")+" and "+code.length+" copied snippets and four complete starters")
} finally {
  server.close()
  await browser.close()
  rmSync(tmp,{recursive:true,force:true})
}
