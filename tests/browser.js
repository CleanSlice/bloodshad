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
  await page.goto(url)
  await ready()
  const count = await get(".tile").count()
  assert.ok(count >= 38)
  assert.deepEqual(await page.evaluate(() => [...document.images].filter(im => !im.naturalWidth).map(im => im.src)), [])
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('[id]')].map(el => el.id).filter((id,i,ids) => ids.indexOf(id) !== i)), [])
  for (const dark of [false, true]) {
    if (dark) await click("#theme")
    for (const width of [1440, 1100, 768, 390, 320]) {
      await page.setViewportSize({width, height: 900})
      const overflow = await page.evaluate(() => {
        const result = [...document.querySelectorAll('.preview,.tile,body')].filter(el => el.scrollWidth > el.clientWidth + 1)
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
  assert.equal(await get(".tile:visible").count(),2)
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
  await click("[data-next]")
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
  await get("#region").selectOption("us")
  assert.equal(await get("#region").inputValue(),"us")
  await get("[data-slot=accordion] summary").first().click()
  await get("[data-slot=accordion] summary").last().click()
  assert.equal(await get("[data-slot=accordion] details[open]").count(),1)
  await page.setViewportSize({width:390,height:844})
  for (const slug of await get(".tile").evaluateAll(entries => entries.map(el => el.dataset.slug))) {
    await click('[data-slug="' + slug + '"] .source')
    await wait("#inspect[open] #mount .preview")
    assert.ok(page.url().endsWith("#component/" + slug))
    assert.ok((await get("#inspect code").textContent()).includes("bloodshad."))
    if (slug === "button") {
      await click("#inspect [data-copy]")
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), await get('#inspect code').textContent())
    }
    if (slug === "dialog") {
      await click('#inspect [data-bs-open]')
      await wait("#prefs[open]")
      await key("Escape")
      await wait("#inspect[open]")
    }
    if (await get('#inspect').evaluate(el => el.scrollWidth > el.clientWidth)) errors.push('Inspector overflow ' + slug)
    await key("Escape")
    await get('#inspect').waitFor({state:"hidden"})
  }
  await page.goto(url + "#installation")
  await wait("#installation[open]")
  await key("Escape")
  await page.goto(url + "#component/tabs")
  await page.reload()
  await wait("#inspect[open] #profile-tab-0")
  await audit('inspector')
  assert.deepEqual(errors, [])
  console.log('OK – ' + count + ' previews and code dialogs, 5 viewport widths, both themes, keyboard, focus, clipboard, WASM, navigation and axe-core checks at ' + url)
} finally {
  if (errors.length) console.error(errors)
  await browser.close()
}
