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
        const benefits = rect(".home-comparison")
        return speed.width > 0 && speed.left >= pane.left && speed.right <= pane.right &&
          speed.top > command.bottom && speed.bottom < rect("#why-title").top && command.top > pane.top &&
          !active.querySelector("nav") && active.querySelector(".home-speed").scrollWidth <= Math.ceil(speed.width) &&
          command.right < rect("[data-arg="+id+"]").left &&
          benefits.top < pane.bottom - 16 && benefits.bottom > pane.bottom
      },id)
      assert.ok(visible, id + " and beginning of benefits at " + width)
    }
  }
  const copy = async id => {
    const command = home.locator("#"+id)
    await command.waitFor()
    const value = await command.textContent()
    const name = id === "home-agent" ? "Copy agent prompt" : "Copy install command"
    await home.getByRole("button",{name,exact:true}).click()
    await page.waitForFunction(async expected => (await navigator.clipboard.readText()) === expected, value)
  }
  await cliTab.press("ArrowRight")
  assert.equal(await agentTab.getAttribute("aria-selected"),"true")
  await copy("home-agent")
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
