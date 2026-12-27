// Run against the published one-page host after a Pages deployment.
import { chartPicker } from "./data-flows.js"
import { chromium } from "playwright"
import { mkdir } from "node:fs/promises"
import assert from "node:assert/strict"
const browser = await chromium.launch()
const errors = []
try {
  await mkdir(".build", {recursive:true})
  const page = await browser.newPage()
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (message.type() === "error" && message.location().url.startsWith("https://cleanslice.github.io/bloodshad/")) errors.push(message.text())
  })
  const wasm = page.waitForResponse(res => res.url().endsWith("/site.wasm") && res.ok())
  await page.goto("https://bloodshad.org/", { waitUntil:"domcontentloaded" })
  const icon = await page.locator('head link[rel="icon"]').first().getAttribute("href")
  assert.equal(icon,await page.locator('head link[rel="apple-touch-icon"]').first().getAttribute("href"))
  const png = await page.request.get(icon)
  assert.ok(png.ok())
  assert.equal(png.headers()["content-type"].split(";")[0], "image/png")
  assert.equal((await png.body()).readUInt32BE(16),64)
  const root = page.frameLocator("iframe[title^=Bloodshad]").frameLocator("iframe[title=Bloodshad]")
  await Promise.all([wasm,root.locator('html[data-bloodshad=ready]').waitFor()])
  const tabs = root.getByRole("tablist",{name:"Installation method"})
  const agent = tabs.getByRole("tab",{name:"Agent"})
  const pkg = tabs.getByRole("tab",{name:"Package"})
  const cli = tabs.getByRole("tab",{name:"CLI"})
  const checkCopy = async id => {
    const notice = root.locator("#notice:not(:empty)")
    await notice.waitFor({state:"hidden"})
    await root.locator("[data-arg="+id+"]").click()
    await notice.waitFor()
    if (await notice.textContent() !== "Copied to clipboard") {
      const content = root.locator("#"+id)
      assert.equal(await content.evaluate(() => window.getSelection().toString()), await content.textContent())
      if (id === "home-agent") {
        // The clipboard fallback exposes the entire prompt for manual copying.
        // Return to the initial compact view before measuring other viewports.
        const more = root.locator("#more-home-agent")
        assert.equal(await more.getAttribute("aria-pressed"),"true")
        await more.click()
        assert.equal(await more.getAttribute("aria-pressed"),"false")
      }
    }
  }
  for (const width of [1280,390,320,768,1024,1440,1920]) {
    const height = width < 500 ? 844 : 900
    await page.setViewportSize({width,height})
    const nav = async selector => {
      if (width < 768) await root.locator("[data-bs-open=site-sheet]").click()
      await root.locator((width < 768 ? "#site-sheet " : "#site-sidebar ") + selector).click()
    }
    await nav(".brand")
    await root.locator("#view-home").waitFor()
    const inner = await root.locator("body").evaluate(() => [innerWidth, innerHeight,document.documentElement.scrollWidth])
    assert.deepEqual(inner, [width,height,width])
    assert.ok(await root.locator(".content").evaluate(el => el.scrollWidth <= el.clientWidth + 1))
    assert.equal((await page.locator("iframe[title^=Bloodshad]").boundingBox()).height, height)
    const starter = await root.locator("#run-dashboard").boundingBox()
    assert.ok(starter.y < height - 24 && starter.x + starter.width <= width)
    assert.equal(await agent.getAttribute("aria-selected"),"true")
    await root.locator("#home-agent").waitFor()
    if ([390,1280].includes(width)) await page.screenshot({path:".build/bloodshad-"+width+".png"})
    if (width === 1280) await checkCopy("home-agent")
    await agent.press("ArrowRight")
    await root.locator("#home-package").waitFor()
    await pkg.press("ArrowRight")
    await root.locator("#home-cli").waitFor()
    await cli.press("ArrowLeft")
    await root.locator("#home-package").waitFor()
    if (width === 1280) await checkCopy("home-package")
    await pkg.press("ArrowLeft")
    await root.locator("#home-agent").waitFor()
    if (width === 390 || width === 1280) {
      await root.locator("#starters-tab-3").click()
      await root.locator("#run-prefs-form").waitFor()
      await root.locator("#starters-tab-0").click()
      await root.locator('#view-home a[href="#test-dashboard"]:visible').click()
      await root.locator("#test-dashboard:focus").waitFor()
      await pkg.click()
      await root.locator('#view-home a[href="#benchmarks"]:visible').click()
      await root.locator("#benchmarks:focus").waitFor()
      await root.locator('#bench-tab-1').click()
      const panel = root.locator('.bench-results[data-toggles="100"]')
      await panel.waitFor()
      assert.deepEqual(await panel.locator("tbody tr td:first-child").allTextContents(),
        ["Bloodshad","Toggle only","Full","shadcn/ui","shadcn-vue","React only","Vue only"])
      await root.locator('#bench-tab-1').press("End")
      await root.locator('.bench-results[data-toggles="1000"]').waitFor()
      await agent.click()
    }
    await root.locator('#view-home a[href="#playground"]:visible').click()
    await root.locator("#playground:focus").waitFor()
    await root.locator("#play-tab-2").click()
    const slider = root.locator("#live-percent")
    await slider.press(width < 500 ? "Home" : "End")
    const amount = width < 500 ? 0 : 100
    assert.equal(await root.locator(".play-target progress").getAttribute("value"), String(amount))
    assert.equal(await root.locator("#live-source-progress").textContent(), 'bloodshad.progress("Storage", ' + amount + ')')
    await root.locator("#play-tab-0").click()
    await chartPicker(root.locator("#home-overview"),"Line")
    const opening = root.locator("#home-chart")
    await opening.click()
    if ([390,1280].includes(width)) await root.locator("#home-overview .dd-charts").screenshot({path:".build/bloodshad-chart-"+width+".png"})
    await opening.press("Escape")
    await root.locator("#theme").click()
    await root.locator("#search").fill("calendar")
    await root.locator("#tile-calendar").waitFor()
    await root.locator("#search").press("Escape")
    await root.locator("#tile-chart-tooltip").waitFor()
    const footer = root.locator("footer.bottom")
    await footer.scrollIntoViewIfNeeded()
    const bounds = await footer.boundingBox()
    assert.ok(bounds.y >= 0 && bounds.y+ bounds.height <= height + 1)
    await nav('[data-app=dashboard]')
    await root.locator('#demo-dashboard').waitFor()
    await chartPicker(root.locator("#demo-dashboard"), "Bar")
    assert.equal(await root.locator('#demo-dashboard .dd-graph svg rect').count(),6)
    if (width === 390 || width === 1280) {
      await root.getByRole("link",{name:"Manage invoices"}).click()
      const ledger = root.locator("#iv-ledger")
      await ledger.getByRole("button",{name:/^Pending/}).click()
      await ledger.getByRole("button",{name:"INV-1053"}).click()
      await root.getByRole("dialog",{name:"INV-1053"}).waitFor()
      await page.keyboard.press("Escape")
      await ledger.getByRole("button",{name:/^All/}).click()
      await nav('[data-app=tasks]')
      await root.locator("#dd-tasks [data-bs-open=dd-new-dialog]").click()
      await root.locator("#dd-new-dialog[open] #dd-new-title:focus").waitFor()
      await page.keyboard.press("Escape")
    }
    await nav(".install-link")
    await root.locator("#home-agent").waitFor()
    assert.equal(await root.locator(".content").evaluate(el => el.scrollTop), 0)
  }
  await root.locator("#search").fill("Command Dialog")
  await root.locator("[data-bs-open=find-action]").click()
  await root.locator("#find-option:focus").waitFor()
  await page.keyboard.press("Escape")
  await root.locator("#find-action").waitFor({state:"hidden"})
  assert.deepEqual(errors, [])
  console.log("OK – bloodshad.org PNG icon, both frames, Wasm, installation tabs, agent starters, scrolling, search, live snippets and charts at seven widths")
} finally {
  await browser.close()
}
