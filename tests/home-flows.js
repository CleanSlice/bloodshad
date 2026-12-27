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
  for (const [width,height] of [[320,568],[390,844],[768,1024],[1024,768],[1280,720],[1440,1000],[1920,1080]]) {
    await page.setViewportSize({width,height})
    const visible = await home.evaluate(view => {
      const rect = selector => view.querySelector(selector).getBoundingClientRect()
      const pane = view.closest(".content").getBoundingClientRect()
      const command = rect("#home-package")
      const benefits = rect(".benefit-grid")
      return command.top > pane.top && command.bottom < rect("#why-title").top &&
        command.right < rect("[data-arg=home-package]").left &&
        benefits.top < pane.bottom - 16 && benefits.bottom > pane.bottom
    })
    assert.ok(visible, "Install and beginning of benefits at " + width)
  }
  const packageTab = home.getByRole("tab",{name:"Package"})
  const cliTab = home.getByRole("tab",{name:"CLI"})
  const copy = async id => {
    const command = home.locator("#"+id)
    await command.waitFor()
    const value = await command.textContent()
    await home.getByRole("button",{name:"Copy install command"}).click()
    await page.waitForFunction(async expected => (await navigator.clipboard.readText()) === expected, value)
  }
  await copy("home-package")
  await packageTab.press("ArrowRight")
  assert.equal(await cliTab.getAttribute("aria-selected"),"true")
  await copy("home-cli")
  await cliTab.press("ArrowLeft")
  await page.setViewportSize({width:390,height:844})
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
  const targets = ["#tile-button","#guide-webassembly","#guide-deployment","#tile-dialog","#view-themes","#demo-data-table"]
  const links = home.locator(".benefit-grid a")
  assert.equal(await links.count(),targets.length)
  for (const [index,target] of targets.entries()) {
    await links.nth(index).click()
    await page.locator(target).waitFor()
    await goHome()
  }
  await page.setViewportSize(original)
}
