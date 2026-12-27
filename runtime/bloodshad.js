// DOM adapter for the Blood selection and search functions.
const binary = await fetch(new URL("bloodshad.wasm", import.meta.url))
if (!binary.ok) throw new Error("Bloodshad WebAssembly failed to load")
const { instance } = await WebAssembly.instantiate(await binary.arrayBuffer())
const wasm = instance.exports
if (wasm.bs_init() !== 1) throw new Error("Incompatible Bloodshad runtime")
const step = wasm.bs_step
const commands = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: 2, ArrowUp: 2, Home: 3, End: 4 }
const encoder = new TextEncoder()

export function matches(text, query) {
  if (!query) return true
  const a = encoder.encode(text.toLowerCase())
  const b = encoder.encode(query.toLowerCase())
  const size = a.length + b.length
  const ptr = wasm.blood_alloc(size, 16)
  try {
    const buf = new Uint8Array(wasm.memory.buffer, ptr, size)
    buf.set(a)
    buf.set(b, a.length)
    return Boolean(wasm.bs_match(ptr, a.length, ptr + a.length, b.length))
  } finally {
    wasm.blood_free(ptr, size)
  }
}

function emit(el, value) {
  el.dispatchEvent(new CustomEvent("bloodshad:change", { bubbles: true, detail: { value } }))
}

function markTab(tab, action) {
  const list = tab.parentElement
  const tabs = [...list.querySelectorAll('[role="tab"]')]
  const index = tabs.indexOf(tab)
  const chosen = step(action, index, tabs.length, index)
  tabs.forEach((el, i) => {
    el.setAttribute("aria-selected", i === chosen)
    el.tabIndex = i === chosen ? 0 : -1
    document.getElementById(el.getAttribute("aria-controls")).hidden = i !== chosen
  })
  tabs[chosen].focus()
  emit(list.parentElement, chosen)
}

function paginate(control) {
  const root = control.parentElement
  const pages = [...root.querySelectorAll("[data-page]")]
  const current = pages.findIndex(el => el.getAttribute("aria-current") === "page")
  const command = control.hasAttribute("data-next") ? 6 : control.hasAttribute("data-prev") ? 7 : 5
  const next = step(command, current, pages.length, pages.indexOf(control))
  pages.forEach((el, i) => el.setAttribute("aria-current", i === next ? "page" : "false"))
  root.querySelector("[data-prev]").disabled = next === 0
  root.querySelector("[data-next]").disabled = next === pages.length - 1
  if (control.disabled) pages[next].focus()
  emit(root, next + 1)
}

function toggle(control) {
  const group = control.closest('[data-slot="toggle-group"]')
  const single = group?.dataset.multiple === "false"
  const pressed = control.getAttribute("aria-pressed") === "true"
  if (single) {
    for (const item of group.children) item.setAttribute("aria-pressed", "false")
  }
  control.setAttribute("aria-pressed", single || !!step(1, +pressed, 2, 0))
  emit(control, control.getAttribute("aria-pressed") === "true")
}

document.addEventListener("click", event => {
  const button = event.target.closest("button")
  if (!button) return
  if (button.matches("[data-bs-open]")) document.getElementById(button.dataset.bsOpen).showModal()
  if (button.matches("[data-bs-close]")) button.closest("dialog").close()
  if (button.matches('[data-slot="toggle"]')) toggle(button)
  if (button.matches('[data-slot="tabs"] > [role="tablist"] > button')) markTab(button, 5)
  if (button.matches('[data-slot="pagination"] > button')) paginate(button)
  if (button.matches('[data-slot="dropdown-menu"] > button')) {
    const menu = button.parentElement
    menu.hidePopover()
    emit(menu, button.value)
  }
})

document.addEventListener("input", ({ target }) => {
  if (!target.matches('[data-slot="slider"]')) return
  target.style.setProperty("--bs-percent", 100 * target.valueAsNumber / Number(target.max) + "%")
  for (const output of document.querySelectorAll("output[for]")) {
    if (output.htmlFor.contains(target.id)) output.value = target.value
  }
})

function place(pop, trigger) {
  const box = trigger.getBoundingClientRect()
  const { width, height } = pop.getBoundingClientRect()
  const below = box.bottom + 6
  const top = below + height < innerHeight - 6 ? below : box.top - height - 6
  pop.style.top = Math.max(6, top) + "px"
  pop.style.left = Math.max(6, Math.min(innerWidth - width - 6, box.x + (box.width - width) / 2)) + "px"
}

const opened = new Map()
document.addEventListener("toggle", ({ target, newState }) => {
  if (!target.matches("[popover][data-slot]")) return
  if (newState !== "open") return void opened.delete(target)
  const trigger = target.previousElementSibling
  opened.set(target, trigger)
  place(target, trigger)
  target.querySelector('[role="menuitem"]:enabled')?.focus()
}, true)

function reposition() {
  for (const [pop, trigger] of opened) place(pop, trigger)
}
window.addEventListener("resize", reposition)
document.addEventListener("scroll", reposition, true)

document.addEventListener("keydown", event => {
  const { key, target } = event
  if (key === "Escape") {
    document.querySelectorAll('[data-slot="tooltip"]:is(:hover,:focus-within)').forEach(el => el.dataset.dismissed = "")
  }
  const action = commands[key]
  if (target.matches('[data-slot="tabs"] > [role="tablist"] > button') && ["ArrowLeft", "ArrowRight", "Home", "End"].includes(key)) {
    event.preventDefault()
    markTab(target, action)
  }
  const menu = target.closest('[data-slot="dropdown-menu"]')
  if (menu && key === "Tab") menu.hidePopover()
  if (menu && action) {
    event.preventDefault()
    const items = [...menu.querySelectorAll("button:enabled")]
    items[step(action, items.indexOf(target), items.length, 0)]?.focus()
  }
})
for (const event of ["focusin", "pointerover"]) {
  document.addEventListener(event, e => {
    const tip = e.target.closest('[data-slot="tooltip"]')
    if (tip && !tip.contains(e.relatedTarget)) delete tip.dataset.dismissed
  })
}
document.documentElement.dataset.bloodshad = "ready"
