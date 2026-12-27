import assert from "node:assert/strict"

export async function homeFlows(page) {
  const original = page.viewportSize()
  const home = page.locator("#view-home")
  const goHome = async () => {
    await page.goto(new URL("#home",page.url()).href)
    await home.waitFor()
    await page.waitForFunction(() => document.querySelector(".content").scrollTop === 0)
  }
  await goHome()
  await page.evaluate(() => document.fonts.ready)
  const tabs = home.getByRole("tablist",{name:"Installation method"})
  const agentTab = tabs.getByRole("tab",{name:"Agent"})
  const packageTab = tabs.getByRole("tab",{name:"Package"})
  const cliTab = tabs.getByRole("tab",{name:"CLI"})
  assert.deepEqual(await tabs.getByRole("tab").allTextContents(),["Agent","Package","CLI"])
  assert.equal(await agentTab.getAttribute("aria-selected"),"true")
  const prompt = home.locator("#home-agent")
  assert.match(await prompt.textContent(),/client_assets.*blood check/)
  assert.doesNotMatch(await home.locator(".home-command:visible").textContent(),/\$/)
  await page.setViewportSize({width:1440,height:900})
  await page.emulateMedia({reducedMotion:"no-preference"})
  const animation = home.getByRole("button",{name:"Animated drops"})
  const command = home.locator(".home-command:visible")
  const background = () => command.evaluate(el=>getComputedStyle(el,"::after").backgroundImage)
  assert.match(await background(),/drips\.svg/)
  const box = await command.boundingBox()
  const edge = () => page.screenshot({clip:{x:box.x,y:Math.ceil(box.y+box.height),width:box.width,height:22}})
  const first = await edge()
  await page.waitForTimeout(450)
  assert.ok(!first.equals(await edge()),"drops should move below the border")
  await animation.press("Space")
  assert.equal(await background(),"none")
  await packageTab.click()
  assert.equal(await animation.getAttribute("aria-pressed"),"false")
  await page.reload()
  await page.locator("html[data-bloodshad=ready]").waitFor()
  assert.equal(await background(),"none")
  await animation.click()
  assert.match(await background(),/drips\.svg/)
  await page.emulateMedia({reducedMotion:"reduce"})
  assert.equal(await background(),"none")
  assert.equal(await animation.count(),0)
  await page.emulateMedia({reducedMotion:"no-preference"})
  for (const [width,height] of [[320,568],[390,844],[768,1024],[1024,768],[1280,720],[1440,1000],[1920,1080]]) {
    await page.setViewportSize({width,height})
    for (const [tab,id] of [[agentTab,"home-agent"],[packageTab,"home-package"],[cliTab,"home-cli"]]) {
      await tab.click()
      const visible = await home.evaluate((view,id) => {
        const rect = selector => view.querySelector(selector).getBoundingClientRect()
        const pane = view.closest(".content").getBoundingClientRect()
        const active = view.querySelector("#"+id).closest(".home-start")
        const speed = active.querySelector(".home-speed").getBoundingClientRect()
        const command = rect("#"+id)
        const next = id === "home-agent" ? active.querySelector(".agent-run").getBoundingClientRect() : rect("#bundle")
        return speed.width > 0 && speed.left >= pane.left && speed.right <= pane.right &&
          speed.top > command.bottom && speed.bottom < rect("#why-title").top && command.top > pane.top &&
          !active.querySelector("nav") && active.querySelector(".home-speed").scrollWidth <= Math.ceil(speed.width) &&
          command.right < rect("[data-arg="+id+"]").left &&
          speed.top < pane.bottom && next.top > speed.bottom && pane.width >= active.scrollWidth
      },id)
      assert.ok(visible, id + " and the benchmark fit at " + width)
    }
  }
  const copy = async id => {
    const command = home.locator("#"+id)
    await command.waitFor()
    const value = await command.textContent()
    const name = id.startsWith("home-agent") ? "Copy agent prompt" : "Copy install command"
    await home.getByRole("button",{name,exact:true}).click()
    await page.waitForFunction(async expected => (await navigator.clipboard.readText()) === expected, value)
  }
  await cliTab.press("ArrowRight")
  assert.equal(await agentTab.getAttribute("aria-selected"),"true")
  await copy("home-agent")
  await starterFlows(page,home,copy)
  await page.locator("#theme").click()
  assert.equal(await page.locator("#use-toggle + span").evaluate(el =>
    getComputedStyle(el,"::after").borderRightColor !== getComputedStyle(el).backgroundColor),true)
  await page.locator("#theme").click()
  await agentTab.press("ArrowRight")
  assert.equal(await packageTab.getAttribute("aria-selected"),"true")
  await copy("home-package")
  await packageTab.press("ArrowRight")
  assert.equal(await cliTab.getAttribute("aria-selected"),"true")
  await copy("home-cli")
  await cliTab.press("ArrowLeft")
  await page.setViewportSize({width:390,height:844})
  await home.locator('a[href="#benchmarks"]:visible').click()
  const comparison = home.locator("#benchmarks")
  await home.locator("#benchmarks:focus").waitFor()
  await page.reload()
  await page.locator("html[data-bloodshad=ready]").waitFor()
  await home.locator("#benchmarks:focus").waitFor()
  const sizes = comparison.getByRole("tablist",{name:"Number of toggles"})
  for (const [key,count] of [[null,1000],["Home",1],["ArrowRight",100],["End",1000]]) {
    if (key) await sizes.getByRole("tab",{selected:true}).press(key)
    const result = comparison.locator(".bench-results:visible")
    assert.equal(await result.getAttribute("data-toggles"),String(count))
    assert.deepEqual(await result.locator("tbody tr td:first-child").allTextContents(),
      ["Bloodshad","Toggle only","Full","shadcn/ui","shadcn-vue","React only","Vue only"])
    assert.equal(await result.locator("[data-engine]").count(),7)
  }
  await sizes.getByRole("tab",{selected:true}).press("Home")
  assert.equal(await comparison.locator(".bench-results:visible").getAttribute("data-toggles"),"1")
  await packageTab.click()
  await home.locator(".home-speed:visible").press("Enter")
  await home.locator("#benchmarks:focus").waitFor()
  assert.equal(await comparison.locator(".bench-results:visible").getAttribute("data-toggles"),"1000")
  const screens = comparison.locator("summary")
  await screens.press("Enter")
  assert.equal(await comparison.locator(".bench-screens table:visible").count(),3)
  for (const width of [320,390,768,1024,1280,1440,1920]) {
    await page.setViewportSize({width,height:844})
    assert.ok(await comparison.locator(".bench-screens [data-slot=table]").evaluateAll(
      tables => tables.every(t=>t.scrollWidth <= t.clientWidth+1)), "Screen comparison at "+width)
  }
  await screens.press("Space")
  await comparison.locator('a[href="#docs/webassembly"]:visible').click()
  await page.locator("#guide-webassembly #core-module").waitFor()
  await page.locator('#guide-webassembly a[href="#benchmarks"]').click()
  await home.locator("#benchmarks:focus").waitFor()
  await goHome()
  await home.locator('a[href="#playground"]:visible').click()
  const play = page.locator("#playground")
  await page.locator("#playground:focus").waitFor()
  await page.reload()
  await page.locator("html[data-bloodshad=ready]").waitFor()
  assert.ok(await play.evaluate(el => {
    const pane = el.closest(".content").getBoundingClientRect()
    const box = el.getBoundingClientRect()
    return box.top >= pane.top && box.bottom <= pane.bottom
  }))
  await goHome()
  const targets = ["#playground","#guide-webassembly","#guide-deployment","#tile-dialog","#view-themes","#demo-data-table"]
  const links = home.locator(".benefit-grid a")
  assert.equal(await links.count(),targets.length)
  for (const [index,target] of targets.entries()) {
    await links.nth(index).click()
    await page.locator(target).waitFor()
    await goHome()
  }
  await page.setViewportSize(original)
}

async function starterFlows(page,home,copy) {
  const tab = i => home.locator("#starters-tab-"+i)
  await page.setViewportSize({width:1280,height:860})
  const setup = home.locator("#home-agent .setup").first()
  assert.equal(await setup.isVisible(),false)
  await home.locator("#more-home-agent").click()
  await setup.waitFor()
  await home.locator("#more-home-agent").press("Space")
  await setup.waitFor({state:"hidden"})
  const replay = home.locator("#replay-dashboard")
  await replay.click()
  const frame = home.locator("#run-dashboard [data-frame]")
  await frame.nth(0).waitFor()
  await frame.nth(1).waitFor()
  assert.match(await frame.nth(1).innerText(),/starter_dashboard/)
  await replay.click()
  await home.locator("#run-dashboard .run-preview").waitFor()
  for (const [i,slug] of ["dashboard","authentication","data-table","settings"].entries()) {
    await tab(i).click()
    const id = i === 0 ? "home-agent" : "home-agent-"+slug
    const prompt = home.locator("#"+id)
    assert.match(await prompt.textContent(),/Install Bloodshad v0\.4\.0.*client_assets.*blood check.*README.md/)
    await copy(id)
    const run = home.locator("#run-"+slug)
    assert.equal(await run.locator(".run-result > a").getAttribute("href"),"#examples/"+slug)
    await run.getByRole("tab",{name:"Code",exact:true}).click()
    const code = await run.locator("code#starter-source-"+slug).textContent()
    assert.ok(code.startsWith("namespace demo"))
    await run.locator("[data-copy]").click()
    await page.waitForFunction(async text=>await navigator.clipboard.readText()===text,code)
    await run.getByRole("tab",{name:"Preview",exact:true}).click()
    if (slug === "dashboard") {
      await run.getByRole("tab",{name:"May"}).click()
      assert.match(await run.locator(".run-preview").innerText(),/12,480/)
    } else if (slug === "authentication") {
      await run.locator("#run-auth-email").fill("bad")
      assert.equal(await run.locator("form").evaluate(f=>f.checkValidity()),false)
      await run.locator("#run-auth-email").fill("demo@example.test")
      await run.locator("#run-auth-password").fill("sample")
      await run.locator("[data-click=password]").click()
      assert.equal(await run.locator("#run-auth-password").getAttribute("type"),"text")
      await run.locator("[type=submit]").click()
      assert.match(await run.locator("output").innerText(),/Nothing was sent/)
    } else if (slug === "data-table") {
      await run.getByRole("button",{name:/Amount/}).click()
      assert.match(await run.locator("tbody tr").first().innerText(),/99\.00/)
      await run.locator('input[placeholder="Filter rows…"]').fill("sofia")
      assert.match(await run.locator("tbody").innerText(),/Sofia/)
    } else {
      await run.locator("#run-prefs-digest").selectOption("never")
      await run.locator("#run-prefs-push").press("Space")
      await run.locator("button[type=reset]").click()
      assert.equal(await run.locator("#run-prefs-digest").inputValue(),"weekly")
      assert.equal(await run.locator("#run-prefs-push").isChecked(),false)
    }
    await home.locator(".screen-speed:visible").click()
    const target = slug==="settings" ? "#bundle" : "#test-"+slug
    await home.locator(target+":focus").waitFor()
    if (i === 0) {
      await page.reload()
      await home.locator(target+":focus").waitFor()
    }
    await page.goto(new URL("#home",page.url()).href)
    await page.waitForFunction(()=>document.querySelector(".content").scrollTop === 0)
  }
  for (const [id,build] of [["toggle","native"],["tabs","core"],["data-table","full"],["tabs","full"],["data-table","native"],["toggle","toggle"]]) {
    await home.locator("#use-"+id).press("Space")
    await home.locator("[data-build="+build+"]").waitFor()
  }
  await tab(0).click()
  await page.locator("#visit-ready").waitFor()
  assert.match(await page.locator("#visit-ready").innerText(),/Gallery load \d+ ms/)
  assert.match(await page.locator("#visit-wasm").innerText(),/Site Wasm [\d.]+ kB/)
  const details = home.locator("#benchmarks details")
  if (await details.evaluate(el=>el.open)) await details.locator("summary").click()
}
