// Binary transport for size-optimized clients. Field order matches ui/protocol.blood.
const utf8 = new TextEncoder()
const reader = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true })
const eventText = ["kind", "action", "key", "id", "root", "slot", "arg", "value", "state", "app", "hash"]
const eventFlags = ["checked", "opened", "editing", "modal", "popup", "shift", "first", "last", "modified"]
const nodeText = ["id", "value", "text", "controls"]
const nodeFlags = ["selected", "disabled", "active"]

export function encodeWire(event) {
  const items = event.items || [], fields = event.fields || []
  // UTF-8 needs at most three bytes per UTF-16 code unit.
  const space = (obj, keys) => keys.reduce((n, key) => n + 4 + 3 * (obj[key]?.length || 0), 0)
  let capacity = 16 + space(event, eventText)
  for (const list of [items, fields]) for (const node of list) capacity += 4 + space(node, nodeText)
  const bytes = new Uint8Array(capacity)
  const view = new DataView(bytes.buffer)
  let at = 0
  function word(n) {
    view.setUint32(at, n, true)
    at += 4
  }
  function flags(obj, keys) {
    word(keys.reduce((n, key, bit) => obj[key] ? n | (1 << bit) : n, 0))
  }
  function text(obj, keys) {
    for (const key of keys) {
      const value = obj[key] || ""
      const size = value ? utf8.encodeInto(value, bytes.subarray(at + 4)).written : 0
      word(size)
      at += size
    }
  }
  flags(event, eventFlags)
  word(event.index)
  text(event, eventText)
  for (const list of [items, fields]) {
    word(list.length)
    for (const node of list) {
      flags(node, nodeFlags)
      text(node, nodeText)
    }
  }
  return bytes.subarray(0, at)
}

export function decodeWire(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length)
  let at = 0
  function text() {
    const n = view.getUint32(at, true)
    at += 4
    if (n > bytes.length - at) throw Error("Invalid Bloodshad patch")
    at += n
    return n ? reader.decode(bytes.subarray(at - n, at)) : ""
  }
  const patches = []
  while (at < bytes.length) patches.push({ op: text(), target: text(), value: text(), name: text() })
  return patches
}
// Browser transport for Blood. The same adapter serves the package and the docs.
const moduleURL = new URL(document.querySelector('meta[name="bloodshad-module"]')?.content || "bloodshad.wasm", import.meta.url)
const binary = await fetch(moduleURL)
if (!binary.ok) throw Error("Bloodshad WebAssembly failed to load")
// Start compiling while the response arrives. Static hosts may serve Wasm as generic bytes.
const stream = WebAssembly.instantiateStreaming && binary.headers.get("content-type")?.split(";")[0].trim() === "application/wasm"
const { instance } = stream ? await WebAssembly.instantiateStreaming(binary) : await WebAssembly.instantiate(await binary.arrayBuffer())
const wasm = instance.exports
wasm.__wasm_call_ctors?.()
const encoder = new TextEncoder(), decoder = new TextDecoder()
const all = (root, selector) => Array.from(root.querySelectorAll(selector))
const byId = id => document.getElementById(id)
function allocate(n) {
  const p = wasm.blood_alloc(n, 16) >>> 0
  if (!p) throw Error("Bloodshad allocation failed")
  return p
}
function dispatch(event) {
  const input = wasm.bs_dispatch ? encodeWire(event) : encoder.encode(JSON.stringify(event))
  const ptr = allocate(input.length)
  try {
    new Uint8Array(wasm.memory.buffer, ptr, input.length).set(input)
    for (let size = 8192; size <= 16 * 1024 * 1024;) {
      const cap = size, output = allocate(cap)
      try {
        size = (wasm.bs_dispatch || wasm.bs_event)(ptr, input.length, output, cap) >>> 0
        if (size <= cap) {
          const bytes = new Uint8Array(wasm.memory.buffer, output, size)
          return wasm.bs_dispatch ? decodeWire(bytes) : JSON.parse(decoder.decode(bytes))
        }
      } finally { wasm.blood_free(output, cap) }
    }
    throw Error("Bloodshad response too large")
  } finally { wasm.blood_free(ptr, input.length) }
}

const timers = new WeakMap(), anchors = new Map()
function later(el, delay, fn) {
  clearTimeout(timers.get(el))
  timers.set(el, setTimeout(fn, delay))
}
export function showToast(id, duration = 3500) {
  const el = byId(id)
  if (!el.matches(":popover-open")) el.showPopover()
  later(el, duration, () => el.hidePopover())
}
function place(pop, trigger) {
  const b = trigger.getBoundingClientRect(), p = pop.getBoundingClientRect()
  pop.style.top = Math.max(6, b.bottom + 12 + p.height < innerHeight ? b.bottom + 6 : b.top - p.height - 6) + "px"
  pop.style.left = Math.max(6, Math.min(innerWidth - p.width - 6, b.x + (b.width - p.width) / 2)) + "px"
}
function reposition() {
  for (const [pop, anchor] of anchors) place(pop, anchor)
}
window.addEventListener("resize", reposition)
document.addEventListener("scroll", reposition, true)
async function copy(el, value) {
  try {
    await navigator.clipboard.writeText(value || el.textContent)
    send("copied", el)
  } catch {
    const range = document.createRange()
    range.selectNodeContents(el)
    getSelection().removeAllRanges()
    getSelection().addRange(range)
    send("denied", el)
  }
}

let state = ""
function snapshot(el) {
  return {id: el.id, controls: el.getAttribute("aria-controls") || "", value: String(el.dataset.value ?? el.value ?? ""), text: el.textContent.trim(),
    selected: el.matches('[aria-selected=true],[aria-current=page],[aria-pressed=true],:checked'),
    disabled: el.matches(':disabled,[aria-disabled=true]'), active: el.hasAttribute('data-active')}
}
function tabStops(dialog) {
  const controls = all(dialog, "a[href],button,input,select,textarea,summary,[tabindex],[contenteditable]")
    .filter(el => el.tabIndex >= 0 && !el.matches(":disabled,[inert] *") && el.checkVisibility({visibilityProperty: true}))
  return controls.filter(el => {
    if (el.type !== "radio" || !el.name) return true
    const group = controls.filter(other => other.type === "radio" && other.form === el.form && other.name === el.name)
    return (group.find(r => r.checked) || group[0]) === el
  })
}
function send(action, el, ev = {}, value = el.value ?? "", arg = el.dataset.arg || "") {
  const root = el.closest("[data-bs-root]") || el
  const dialog = el.closest("dialog[open]")
  const stops = ev.key === "Tab" && dialog ? tabStops(dialog) : []
  const nodes = (root === el && el.hasAttribute("data-bs-item")) ? [el] :
    all(root, root.dataset.bsItems || "[data-bs-item]").filter(node => node.closest("[data-bs-root]") === root)
  const fields = ev.type === "submit" ? [...new FormData(el)].map(([id,v]) => ({id, value: String(v)})) : []
  const patches = dispatch({kind: ev.type || "", action, id: el.id, root: root.id, slot: root.dataset.slot || "",
    arg, value: String(value), state: root.dataset.state || "", app: state, hash: location.hash,
    key: ev.key || "", modified: !!(ev.metaKey || ev.ctrlKey), modal: !!document.querySelector("dialog[open]"),
    popup: !!document.querySelector("[popover]:not([popover=manual]):popover-open"),
    shift: !!ev.shiftKey, first: stops[0] === el, last: stops.at(-1) === el,
    editing: el.matches("input,textarea,select,[contenteditable]"), checked: !!el.checked || el.ariaPressed === "true",
    opened: ev.type === "toggle" ? ev.newState === "open" : !!root.querySelector('[aria-expanded=true]'),
    index: nodes.indexOf(el) >>> 0, items: nodes.map(snapshot), fields})
  function targets(s) {
    if (!s || s === "@self") return [el]
    if (s === "@root") return [root]
    if (s === "@dialog") return [el.closest("dialog")]
    if (s === "@previous") return [root.previousElementSibling]
    if (s === "@first") return [stops[0]]
    if (s === "@last") return [stops.at(-1)]
    if (s.startsWith("@")) return [nodes[Number(s.slice(1))]]
    if (s.startsWith(">")) return all(root, s.slice(1))
    if (s.startsWith("id:")) return [byId(s.slice(3))]
    return all(document, s)
  }
  for (const patch of patches) if (patch.op === "app") state = patch.value
  for (const {op, target, name, value: v} of patches) {
    for (const node of targets(target).filter(Boolean)) {
      switch (op) {
        case "app": break
        case "prevent": ev.preventDefault(); break
        case "stop": ev.stopPropagation(); break
        case "attr": node.setAttribute(name, v); break
        case "remove": node.removeAttribute(name); break
        case "flag": node.toggleAttribute(name, v === "true"); break
        case "style": node.style.setProperty(name, v); break
        case "class": node.classList.toggle(name, v === "true"); break
        case "text": node.textContent = v; break
        case "html": node.innerHTML = v; mount(node); break
        case "value": node.value = v; break
        case "output": for (const o of document.querySelectorAll("output[for]")) if (o.htmlFor.contains(node.id)) o.value = v; break
        case "focus": node.focus({preventScroll: name === "still"}); break
        case "select": node.select(); break
        case "blur": node.blur(); break
        case "reveal": node.scrollIntoView({block: "nearest"}); break
        case "scroll-end": node.scrollTop = node.scrollHeight; break
        case "scroll": window.scrollTo(0, 0); break
        case "title": document.title = v; break
        case "hash": location.hash = v; break
        case "copy": copy(node, v); break
        case "load": try { send(name, node, {}, localStorage.getItem(v) || "") } catch {} break
        case "save": try { localStorage.setItem(name, v) } catch { send("storage-error", node) } break
        case "delay": later(node, +v, () => send(name, node)); break
        case "cancel": clearTimeout(timers.get(node)); break
        case "forward": send(name, node, ev); break
        case "modal": byId(v).showModal(); break
        case "close": node.close(); break
        case "show": node.showPopover({source: node.previousElementSibling}); break
        case "dismiss": node.hidePopover(); break
        case "toast": showToast(v, +name || 3500); break
        case "emit": node.dispatchEvent(new CustomEvent("bloodshad:change", {bubbles:true, detail:{value:name === "json" ? JSON.parse(v) : v}})); break
        case "files": node.files = ev.dataTransfer.files; node.dispatchEvent(new Event("change", {bubbles:true})); break
        case "validity": node.setCustomValidity(v); break
        case "capture": node.setPointerCapture(ev.pointerId); break
      }
    }
  }
}

// Event names and actions come from the rendered Blood markup. Delegation also
// covers controls inserted after boot without attaching a second set of listeners.
function receive(ev) {
  if (ev.isComposing || !(ev.target instanceof Element)) return
  const type = ev.type === "bloodshad:change" ? "emit" : ev.type
  const attr = "data-" + type
  const target = ev.target
  if (type === "scroll" && !target.hasAttribute("data-scroll")) return
  if (type === "toggle" && target.matches('[popover]:not([popover=manual])')) {
    if (ev.newState === "open") {
      const anchor = ev.source || target.previousElementSibling
      if (anchor) { anchors.set(target, anchor); place(target, anchor) }
    } else anchors.delete(target)
  }
  const el = target.closest("[" + attr + "]" + (type === "click" ? ",[data-bs-open],[data-bs-close],[data-bs-toast]" : ""))
  if (el && !el.matches(":disabled") && (type !== "toggle" || target === el)) {
    if (type === "pointerout" && ev.relatedTarget instanceof Node && el.contains(ev.relatedTarget)) return
    const invoke = el.getAttribute(attr) || (el.hasAttribute("data-bs-open") ? "open" : el.hasAttribute("data-bs-close") ? "close" : "toast")
    let value = type === "emit" ? ev.detail.value : el.value
    if (type === "scroll") value = target.scrollTop
    if (type === "change" && el.files) value = Array.from(el.files, file => file.name).join(", ")
    if (type === "pointermove") {
      if (!el.hasPointerCapture(ev.pointerId)) return
      const b = el.parentElement.getBoundingClientRect()
      value = Math.round((ev.clientX - b.left) * 100 / b.width)
    }
    send(invoke, el, ev, value, el.dataset.bsOpen ?? el.dataset.bsToast ?? el.dataset.arg)
  }
  if (type === "keydown" && !ev.defaultPrevented) send("key", target, ev)
}
for (const type of ["click","keydown","input","change","submit","focusin","focusout","pointerover","pointerout","pointerdown","pointermove","mousedown","contextmenu","dragover","drop","scroll","toggle","bloodshad:change"]) {
  document.addEventListener(type, receive, type === "toggle" || type === "scroll")
}
export function mount(container = document) {
  for (const el of container.querySelectorAll("[data-mount]")) send(el.dataset.mount, el)
}
window.addEventListener("hashchange", () => send("route", document.body))
mount()
document.documentElement.dataset.bloodshad = "ready"
