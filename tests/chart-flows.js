import assert from "node:assert/strict"

export async function chartFlows(page) {
  async function visit(slug) {
    await page.goto(new URL("#component/" + slug, page.url()).href)
    const preview = page.locator(".detail #tile-" + slug + " .preview")
    await preview.waitFor()
    return preview
  }
  await page.mouse.move(2, 2)
  for (const kind of ["area", "bar", "line", "radar", "radial", "pie"]) {
    const chart = await visit(kind + "-chart")
    const marks = chart.locator("svg g[tabindex='0']")
    const count = await marks.count()
    assert.ok(count >= 3)
    assert.equal(await chart.locator("[data-swatch]").count(), count)
    const mark = marks.first()
    const tip = mark.locator("[role=tooltip]")
    await mark.focus()
    await tip.waitFor()
    assert.equal(await tip.textContent(), await mark.getAttribute("aria-label"))
    await page.keyboard.press("Tab")
    await tip.waitFor({state:"hidden"})
    await marks.nth(1).locator("[role=tooltip]").waitFor()
    await page.keyboard.press("Escape")
    assert.equal(await chart.isVisible(), true)
    if (kind === "bar") {
      await mark.locator("rect").hover()
      await tip.waitFor()
      await page.mouse.move(2, 2)
      await tip.waitFor({state:"hidden"})
    }
  }
  const legend = await visit("chart-legend")
  assert.deepEqual(await legend.locator("b").allTextContents(), ["61", "27", "12"])
  const preview = await visit("chart-tooltip")
  const trigger = preview.locator("[tabindex='0']")
  const tip = preview.locator("[role=tooltip]")
  await trigger.hover()
  await tip.waitFor()
  assert.equal(await tip.textContent(), "April sales 1240")
  await page.mouse.move(2, 2)
  await tip.waitFor({state:"hidden"})
  await trigger.focus()
  await tip.waitFor()
  await page.keyboard.press("Escape")
  await tip.waitFor({state:"hidden"})
  assert.equal(await preview.isVisible(), true)
}
