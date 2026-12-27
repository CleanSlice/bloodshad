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
const version = "v0.2.1"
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
const server = createServer((req,res) => {
  const file = new URL(req.url,"http://localhost").pathname
  const type = {js:"text/javascript",css:"text/css",wasm:"application/wasm",jpg:"image/jpeg",svg:"image/svg+xml"}[file.split(".").pop()]
  if (file === "/" || file === "/examples") {
    res.setHeader("Content-Type","text/html; charset=utf-8")
    res.end(readFileSync(join(cwd,file === "/" ? "index.html" : "examples.html")))
  } else if (/^\/(?:assets|public)\/[\w.-]+$/.test(file) && type) {
    res.setHeader("Content-Type",type)
    res.end(readFileSync(join(file.startsWith("/assets/") ? "dist" : cwd,file)))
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
  const main = local ? starter.replaceAll(`https://cleanslice.github.io/bloodshad/${version}/`,"public/") : starter
  writeFileSync(join(cwd,"main.blood"), main)
  run("check")
  writeFileSync(join(cwd,"index.html"),run("run"))
  const bodies = code.map((value,i) => 'priv fn example_'+i+'() -> html.Html {\n'+value+'\n}').join("\n\n")
  const calls = code.map((_,i)=>'example_'+i+'()').join(",\n")
  const program = main.replace(/        let save = [\s\S]*?        let page = /, "        let examples = html.Html.concat([\n"+calls+"\n])\n        let page = ").replace("$alerts$save","$examples")
  writeFileSync(join(cwd,"main.blood"),program+"\n"+bodies+"\n")
  run("check")
  writeFileSync(join(cwd,"examples.html"),run("run"))
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve))
  const url = "http://127.0.0.1:"+server.address().port
  const ready = () => page.locator("html[data-bloodshad=ready]").waitFor({timeout:15000})
  await page.goto(url)
  await ready()
  await page.locator("#alerts").press("Space")
  assert.equal(await page.locator("#alerts").isChecked(),false)
  if (local) {
    // Misconfigured static hosts can serve Wasm as opaque bytes. Reuse the response.
    let requests = 0
    await page.route("**/bloodshad.wasm", async route => {
      requests++
      await route.fulfill({path:join(cwd,"public/bloodshad.wasm"),contentType:"application/octet-stream"})
    })
    await page.reload()
    await ready()
    await page.locator("#alerts").press("Space")
    assert.equal(await page.locator("#alerts").isChecked(),false)
    assert.equal(requests,1)
  }
  await page.goto(url+"/examples")
  await ready()
  await page.locator("#profile-tab-0").press("End")
  await page.locator("#profile-panel-2").waitFor()
  await page.locator("[data-bs-open=prefs]").click()
  await page.locator("#prefs[open]").waitFor()
  await page.keyboard.press("Escape")
  assert.deepEqual(failures,[])
  console.log("OK – clean "+(local ? "source install" : "GitHub package")+" and "+code.length+" copied snippets")
} finally {
  server.close()
  await browser.close()
  rmSync(tmp,{recursive:true,force:true})
}
