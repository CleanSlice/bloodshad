import { shellFlows } from "./shell-flows.js"
import { homeFlows } from "./home-flows.js"
import { playgroundFlows } from "./playground-flows.js"
import { indexFlows } from "./index-flows.js"
import { themeFlows } from "./theme-flows.js"
import { chartFlows } from "./chart-flows.js"
import { contentFlows } from "./content-flows.js"
import { dataFlows } from "./data-flows.js"
import { dashboardFlows } from "./dashboard-flows.js"
import { invoiceFlows } from "./invoice-flows.js"
import { taskFlows } from "./tasks-flows.js"
import { formFlows, fieldFlows } from "./form-flows.js"
import { navigationFlows } from "./navigation-flows.js"
import { chromium } from "playwright"
import { AxeBuilder } from "@axe-core/playwright"
import assert from "node:assert/strict"

const url = process.env.GALLERY_URL || 'http://127.0.0.1:4050/'
const browser = await chromium.launch({channel: process.env.CHANNEL || undefined})
const context = await browser.newContext({permissions: ['clipboard-read', 'clipboard-write']})
const page = await context.newPage()
page.setDefaultTimeout(5000)
const errors = []
page.on("pageerror", e => errors.push(String(e)))
page.on("console", message => { if (message.type() === "error") errors.push(message.text()) })
page.on("response", res => { if (!res.ok() && res.status() !== 304) errors.push(res.url() + " " + res.status()) })
const get = s => page.locator(s)
const click = s => get(s).click()
const wait = s => get(s).waitFor()
const key = k => page.keyboard.press(k)
const ready = () => wait('html[data-bloodshad="ready"]')
async function audit(label) {
  const report = await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()
  for (const issue of report.violations) errors.push([label, issue.id, issue.nodes.length, issue.nodes[0].target.join(' '),issue.nodes[0].failureSummary])
}
try {
  await page.goto(url + "#components")
  await ready()
  const modules = await page.evaluate(() => performance.getEntriesByType("resource")
    .filter(entry => new URL(entry.name).pathname.endsWith("/site.wasm")))
  assert.equal(modules.length,1,"the Wasm preload should be reused by fetch")
  const count = await get(".tile").count()
  assert.ok(count >= 96)
  assert.deepEqual(await page.evaluate(() => [...document.images].filter(im => !im.naturalWidth).map(im => im.src)), [])
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('[id]')].map(el => el.id).filter((id,i,ids) => ids.indexOf(id) !== i)), [])
  for (const dark of [false, true]) {
    if (dark) await click("#theme")
    for (const width of [1920, 1440, 1280, 1024, 768, 390, 320]) {
      await page.setViewportSize({width, height: 900})
      const overflow = await page.evaluate(() => {
        const result = [...document.querySelectorAll('.preview,.tile,.content,.top,.top h1,body')].filter(el => el.scrollWidth > el.clientWidth + 1)
        return result.map(el => el.closest('.tile')?.dataset.slug || el.tagName)
      })
      if (overflow.length) errors.push({width,dark,overflow})
    }
    await page.setViewportSize({width: 1280, height: 860})
    await audit(dark ? 'dark' : 'light')
  }
  await page.reload()
  await ready()
  await wait("html.dark")
  await click("#theme")
  await key('Control+k')
  await page.keyboard.type("forms input")
  assert.equal(await get(".tile:visible").count(), await get('[data-category="Forms"][data-slug*="input"]').count())
  await key("Escape")
  await get("#search").fill("no-such-component")
  await click("#reset")
  await click('[data-filter="Actions"]')
  assert.ok(await get(".tile:visible").count() < count)
  await click('[data-layout="list"]')
  await wait(".gallery.list")
  await click('[data-layout="grid"]')
  await click('[data-filter="All"]')
  assert.equal(await get(".tile:visible").count(),count)
  await click('[aria-label="Favorite"]')
  await wait('[aria-label="Favorite"][aria-pressed=true]')
  await click("label:has(#mail)")
  assert.equal(await get("#mail").isChecked(),false)
  await get('#volume').press("ArrowRight")
  assert.equal(await get("output[for=volume]").textContent(),"66")
  await get('#profile-tab-0').press("End")
  await wait('#profile-panel-2')
  await key('ArrowRight')
  await wait('#profile-panel-0')
  await click("#tile-pagination [data-next]")
  await wait('[data-page="3"][aria-current="page"]')
  await click('[popovertarget=actions]')
  await wait('#actions:popover-open')
  await wait('#actions button[value="copy"]:focus')
  await key('ArrowDown')
  await wait('#actions button[value="save"]:focus')
  await key("Escape")
  await click('[popovertarget=view]')
  await wait('#view:popover-open')
  await key("Escape")
  for (const id of ['prefs','discard','filters','details']) {
    await click('[data-bs-open="' + id + '"]')
    await wait('#' + id + '[open]')
    await key("Escape")
    await wait('[data-bs-open="' + id + '"]:focus')
  }
  await click("#select-demo")
  await key("ArrowDown")
  await key("Enter")
  assert.equal(await get('input[name="select-demo"]').inputValue(),"german")
  await get("#combobox-demo").fill("svel")
  await key("Enter")
  assert.equal(await get('input[name="combobox-demo"]').inputValue(),"svelte")
  await get("#command-demo").fill("theme")
  await key("Enter")
  await wait("html.dark")
  await click("#theme")
  await click("#tile-toast [data-bs-toast]")
  await wait("#saved:popover-open")
  await click("#saved button")
  await get("#saved").waitFor({state:"hidden"})
  await get("#region").selectOption("us")
  assert.equal(await get("#region").inputValue(),"us")
  await get("#tile-accordion [data-slot=accordion] summary").first().click()
  await get("#tile-accordion [data-slot=accordion] summary").last().click()
  assert.equal(await get("#tile-accordion [data-slot=accordion] details[open]").count(),1)
  await page.setViewportSize({width:390,height:844})
  for (const slug of await get(".tile").evaluateAll(entries => entries.map(el => el.dataset.slug))) {
    await click('[data-slug="' + slug + '"] .source')
    const tile = "#tile-" + slug
    await wait(tile + " .example-code")
    assert.ok(page.url().endsWith("#component/" + slug))
    const code = await get("#sample-" + slug).textContent()
    assert.ok(code.includes("bloodshad."), slug)
    assert.ok((await get(tile + ' h3 + pre code').textContent()).includes(slug.replaceAll("-", "_") + "("), slug)
    if (slug === "button") {
      await click(tile + " .example-code [data-copy]")
      await wait('#notice:text("Copied to clipboard")')
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), code)
    }
    if (await get(tile).evaluate(el => el.scrollWidth > el.clientWidth + 1)) errors.push('Code overflow ' + slug)
    await click(tile + ' [data-mode="preview"]')
    await wait(tile + ' .preview')
    if (slug === "dialog") {
      await click(tile + ' [data-bs-open]')
      await wait("#prefs[open]")
      await key("Escape")
      await wait(tile + " .preview")
    }
    await key("Escape")
    await wait(".toolbar")
  }
  await page.goto(url + "#installation")
  await wait("#guide-installation")
  await page.goto(url + "#component/tabs")
  await page.reload()
  await wait(".detail #profile-tab-0")
  await audit("component")
  await click('[data-bs-open=site-sheet]')
  await click('#site-sheet [data-nav="themes"]')
  await wait("#view-themes")
  await themeFlows(page)
  await click('[data-theme-scheme="slate"]')
  await click('[data-theme-radius="12"]')
  await get('#accent').fill("#ffff22")
  assert.match(await get("#theme-code").textContent(), /--primary-foreground: #000000/)
  await get('#accent').fill("#312689")
  await page.reload()
  await ready()
  assert.equal(await get("html").getAttribute("data-scheme"),"slate")
  assert.match(await get("#theme-code").textContent(), /#312689;.*12px/s)
  await click('[data-click="defaults"]')
  await key("Control+k")
  await page.keyboard.type("calendar", {delay:20})
  await wait("#tile-calendar")
  assert.equal(await get(".tile:visible").count(), 2)
  await wait("#tile-range-calendar")
  await key("Escape")
  for (const section of ["home","docs/quick-start","themes","blocks","examples/dashboard","examples/tasks","examples/settings","examples/authentication","examples/data-table"]) {
    await page.goto(url + "#" + section)
    const [view, demo] = section.split("/")
    await wait("#" + (view === "examples" ? "demo-" + demo : "view-" + view))
    for (const dark of [false, true]) {
      if (await get("html.dark").count() !== Number(dark)) await click("#theme")
      for (const width of [320,390,768,1024,1280,1440,1920]) {
        await page.setViewportSize({width, height:900})
        const size = await page.evaluate(() => {
          const content = document.querySelector(".content")
          return Math.max(document.documentElement.scrollWidth,innerWidth + content.scrollWidth - content.clientWidth)
        })
        if (size > width + 1) errors.push({section, width, dark, size})
      }
      await page.setViewportSize({width:1280,height:860})
      await audit(section + (dark ? " dark" : " light"))
    }
  }
  await click("#theme")
  await navigationFlows(page)
  await dashboardFlows(page)
  await dataFlows(page)
  await invoiceFlows(page)
  await taskFlows(page)
  await formFlows(page)
  await fieldFlows(page)
  await contentFlows(page)
  await chartFlows(page)
  await indexFlows(page)
  await homeFlows(page)
  await playgroundFlows(page)
  await shellFlows(page)
  await page.setViewportSize({width:390,height:844})
  await click("[data-bs-open=site-sheet]")
  await wait("#site-sheet[open]")
  await audit("mobile navigation")
  await key("Escape")
  assert.deepEqual(errors, [])
  console.log('OK – ' + count + ' previews and code pages, 7 viewport widths, both themes, keyboard, focus, clipboard, WASM, navigation and axe-core checks at ' + url)
} finally {
  if (errors.length) console.error(errors)
  await browser.close()
}
