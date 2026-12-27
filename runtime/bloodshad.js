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
  if (target.dataset.slot === "toast" || !target.matches("[popover][data-slot]")) return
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

// The hidden control owns the submitted value. Keep keyboard focus on the combobox.
function picker(root) {
  const field = root.querySelector('[role=combobox]')
  const value = root.querySelector('input[type=hidden]')
  const list = root.querySelector(".bs-options")
  const items = [...list.querySelectorAll("[role=option]")]
  const command = root.dataset.slot === "command"
  const query = field.tagName === "INPUT"
  const selected = () => items.find(item => item.getAttribute("aria-selected") === "true")
  const available = () => items.filter(item => !item.hidden && item.getAttribute("aria-disabled") !== "true")
  function highlight(item) {
    items.forEach(el => el.toggleAttribute("data-active", el === item))
    if (item) {
      field.setAttribute("aria-activedescendant", item.id)
      item.scrollIntoView({block: "nearest"})
    } else field.removeAttribute("aria-activedescendant")
  }
  function open(text = "") {
    list.hidden = false
    field.setAttribute("aria-expanded", "true")
    for (const item of items) item.hidden = !matches(item.textContent, text)
    list.querySelector("[role=status]").hidden = items.some(el => !el.hidden)
    highlight(text ? available()[0] : selected() ?? available()[0])
  }
  function close() {
    if (!command) {
      list.hidden = true
      field.setAttribute("aria-expanded", "false")
      if (query) field.value = selected()?.textContent ?? ""
    }
    highlight(null)
  }
  function choose(item) {
    if (!available().includes(item)) return
    if (command) {
      field.value = ""
      open()
    } else {
      items.forEach(el => el.setAttribute("aria-selected", el === item))
      value.value = item.dataset.value
      if (!query) field.querySelector("span").textContent = item.textContent
      close()
    }
    emit(root, item.dataset.value)
  }
  field.addEventListener("click", () => {
    if (query) {
      if (list.hidden) { field.select(); open() }
    } else if (list.hidden) open()
    else close()
  })
  field.addEventListener("input", () => open(field.value))
  field.addEventListener("blur", close)
  field.addEventListener("keydown", e => {
    if (e.isComposing) return
    if (e.key === "Escape" && !list.hidden && (!command || field.value)) {
      e.preventDefault()
      if (command) { field.value = ""; open() }
      else close()
    }
    if (e.key === "Enter" && !list.hidden) {
      e.preventDefault()
      choose(items.find(el => el.hasAttribute("data-active")) ?? available()[0])
    }
    if (!["ArrowUp","ArrowDown","Home","End"].includes(e.key)) return
    if (query && ["Home","End"].includes(e.key)) return
    e.preventDefault()
    if (list.hidden) { open(); return }
    const choices = available()
    const index = choices.findIndex(el => el.hasAttribute("data-active"))
    highlight(choices[index < 0 ? 0 : step(commands[e.key], index, choices.length, 0)])
  })
  list.addEventListener("mousedown", e => e.preventDefault())
  list.addEventListener("click", e => choose(e.target.closest("[role=option]")))
}

const initialized = new WeakSet()
export function mount(root = document) {
  for (const el of root.querySelectorAll("[data-bs-picker]")) {
    if (initialized.has(el)) continue
    picker(el)
    initialized.add(el)
  }
}
mount()

const timers = new WeakMap()
export function showToast(id, duration = 3500) {
  const toast = document.getElementById(id)
  if (!toast.matches(":popover-open")) toast.showPopover()
  clearTimeout(timers.get(toast))
  timers.set(toast, setTimeout(() => toast.hidePopover(), duration))
}
document.addEventListener("click", e => {
  const trigger = e.target.closest("[data-bs-toast]")
  if (trigger) showToast(trigger.dataset.bsToast)
})
