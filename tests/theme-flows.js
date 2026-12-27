import assert from "node:assert/strict"

export async function themeFlows(page) {
  const editor = page.locator("#view-themes .theme-editor")
  const selected = group => editor.locator('[data-theme-' + group + '][aria-pressed=true]')
  const choose = (group, value) => editor.locator('[data-theme-' + group + '="' + value + '"]').click()
  const current = group => selected(group).getAttribute("value")
  const reset = () => editor.getByRole("button", {name:"Reset", exact:true}).click()
  const picker = page.locator("#accent")
  const css = page.locator("#theme-code")
  const root = page.locator("html")
  const ready = () => page.locator("html[data-bloodshad=ready]").waitFor()
  await reset()
  for (const name of ["blood", "neutral", "slate", "zinc", "gray", "stone"]) {
    await choose("scheme", name)
    assert.equal(await current("scheme"), name)
    assert.equal(await root.getAttribute("data-scheme"), name)
  }
  for (const radius of ["0", "4", "8", "12", "16"]) {
    await choose("radius", radius)
    assert.equal(await current("radius"), radius)
    assert.ok((await css.textContent()).includes("--radius: " + radius + "px"))
  }
  for (const color of ["#ce1834", "#f59e0b", "#059669", "#2563eb", "#7c3aed", "#db2777"]) {
    await choose("accent", color)
    assert.equal(await current("accent"), color)
    assert.equal(await picker.inputValue(), color)
    assert.equal(await page.locator("#accent-value").innerText(), color)
    assert.ok((await css.textContent()).includes("--primary: " + color))
  }
  const amber = editor.getByRole("button", { name:"Amber" })
  await amber.focus()
  await amber.press("Space")
  assert.equal(await current("accent"), "#f59e0b")
  assert.match(await css.textContent(), /--primary-foreground: #000000/)
  await editor.getByRole("button", {name:"Switch theme"}).click()
  await page.reload()
  await ready()
  assert.ok(await page.locator("html.dark").count())
  assert.equal(await current("scheme"), "stone")
  assert.equal(await current("radius"), "16")
  assert.equal(await current("accent"), "#f59e0b")
  await picker.fill("#fff552")
  assert.equal(await selected("accent").count(), 0)
  assert.match(await css.textContent(), /--primary-foreground: #000000/)
  await reset()
  assert.equal(await page.locator("html.dark").count(), 0)
  assert.equal(await current("scheme"), "blood")
  assert.equal(await current("radius"), "8")
  assert.equal(await current("accent"), "#ce1834")
}
