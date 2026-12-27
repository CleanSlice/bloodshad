import assert from "node:assert/strict"
import {fixtures} from "./fixtures.mjs"

const actions = {
  dashboard:'[role=tab][aria-selected=false]',
  authentication:'button[aria-controls=password]',
  "data-table":"th:last-child button"
}

async function checkRows(table, expected, selection=false) {
  const actual = await table.locator("tbody tr").evaluateAll((rows, offset) =>
    rows.map(row => [...row.cells].slice(offset).map(cell => cell.textContent)), selection ? 1 : 0)
  assert.deepEqual(actual, expected)
}

async function check(page, screen, changed) {
  if (screen === "dashboard") {
    const {label, values, rows} = fixtures.dashboard.months[Number(changed)]
    const panel = page.locator('[role=tabpanel]:visible')
    assert.equal(await page.locator('[role=tab][aria-selected=true]').textContent(), label)
    assert.deepEqual(await panel.locator('[data-slot=card-content]').allTextContents(), values)
    await checkRows(panel, rows)
  } else if (screen === "authentication") {
    assert.equal(await page.locator("#password").getAttribute("type"), changed ? "text" : "password")
    assert.equal(await page.locator(actions[screen]).getAttribute("aria-pressed"), String(changed))
    assert.equal(await page.locator(actions[screen]).textContent(), changed ? "Hide" : "Show")
  } else {
    const rows = [...fixtures[screen].rows]
    if (changed) rows.sort((a,b) => a[3]-b[3])
    assert.equal(await page.locator("th:last-child").getAttribute("aria-sort"), changed ? "ascending" : "none")
    await checkRows(page, rows.slice(0,10), true)
  }
}

// Exercise more of the same page outside the timed path on the discarded warmup.
async function exercise(page, screen) {
  if (screen === "dashboard") {
    await page.locator(actions[screen]).click()
    await check(page, screen, false)
  } else if (screen === "authentication") {
    assert.equal(await page.locator("form").evaluate(form => form.checkValidity()), false)
    await page.locator("#email").fill("test@example.com")
    await page.locator("#password").fill("sample")
    await page.locator(actions[screen]).click()
    await check(page, screen, false)
    assert.equal(await page.locator("#password").inputValue(), "sample")
    await page.locator("button[type=submit]").click()
    assert.equal(await page.locator("output").textContent(), "Valid input. Nothing was sent.")
  } else {
    const sorted = [...fixtures[screen].rows].sort((a,b) => a[3]-b[3])
    await page.getByLabel("Next rows").click()
    await checkRows(page, sorted.slice(10,20), true)
    await page.locator('[type=search]').fill("Pending")
    const pending = sorted.filter(row => row[2] === "Pending")
    await checkRows(page, pending.slice(0,10), true)
    await page.locator("tbody input").first().check()
    await page.getByRole("button",{name:"Remove (1)"}).click()
    await checkRows(page, pending.slice(1,11), true)
    await page.getByRole("button",{name:"Columns"}).click()
    await page.locator("[popover] input").first().uncheck()
    assert.equal(await page.locator("th").count(), 4)
  }
}

function arm(screen) {
  const sample = window.sample = {}
  const observer = new PerformanceObserver(list => {
    const {name, startTime, duration, processingStart, processingEnd, interactionId} = list.getEntries()[0]
    sample.event = {name, startTime, duration, processingStart, processingEnd, interactionId}
    observer.disconnect()
  })
  observer.observe({type:"first-input", buffered:true})
  document.addEventListener("keydown", event => {
    sample.start = event.timeStamp
    sample.trusted = event.isTrusted && event.key === "Enter"
    const mutation = new MutationObserver(() => {
      const now = performance.now()
      const changed = screen === "dashboard"
        ? document.querySelector('[role=tab][aria-selected=true]').textContent === "June"
        : screen === "authentication"
          ? document.getElementById("password").type === "text"
          : document.querySelector("th:last-child").getAttribute("aria-sort") === "ascending"
      if (changed) {
        sample.domMs = now - sample.start
        mutation.disconnect()
      }
    })
    mutation.observe(document.querySelector("main"), {subtree:true, attributes:true, childList:true})
  }, {capture:true, once:true})
}

export async function probe(browser, url, row, warmup) {
  const viewport = {width:1280,height:800}
  if (warmup) {
    const ssr = await browser.newPage({viewport, javaScriptEnabled:false})
    try {
      await ssr.goto(url)
      await check(ssr, row.screen, false)
      assert.equal(await ssr.locator("html").getAttribute("data-bloodshad"), null)
    } finally {
      await ssr.close()
    }
  }
  const page = await browser.newPage({viewport})
  page.setDefaultTimeout(4500)
  const errors = []
  page.on("pageerror", e => errors.push(String(e)))
  page.on("console", msg => { if (["warning","error"].includes(msg.type())) errors.push(msg.text()) })
  const {screen} = row
  try {
    await page.goto(url)
    await page.waitForFunction(() => window.readyTime > 0 && performance.getEntriesByName("first-contentful-paint").length)
    const timings = await page.evaluate(() => ({
      readyMs:window.readyTime, fcpMs:performance.getEntriesByName("first-contentful-paint")[0].startTime,
      htmlBytes:performance.getEntriesByType("navigation")[0].encodedBodySize,
      resources:performance.getEntriesByType("resource").map(r => [new URL(r.name).pathname, r.encodedBodySize])
    }))
    assert.equal(timings.htmlBytes, row.htmlBytes)
    assert.deepEqual(timings.resources.sort(), Object.entries(row.resources).sort())
    await check(page, screen, false)
    await page.locator(actions[screen]).focus()
    await page.evaluate(arm, screen)
    await page.keyboard.press("Enter")
    await page.waitForFunction(() => window.sample.event && window.sample.domMs !== undefined)
    const sample = await page.evaluate(() => window.sample)
    assert.equal(sample.trusted, true)
    assert.equal(sample.event.name, "keydown")
    assert.ok(sample.event.interactionId > 0)
    assert.ok(Math.abs(sample.start - sample.event.startTime) < 1)
    await check(page, screen, true)
    if (warmup) await exercise(page, screen)
    assert.deepEqual(errors, [])
    return {fcpMs:timings.fcpMs, readyMs:timings.readyMs, ...sample, eventMs:sample.event.duration}
  } catch (error) {
    console.error(url, errors, await page.evaluate(() => window.sample).catch(() => null))
    throw error
  } finally {
    await page.close()
  }
}
