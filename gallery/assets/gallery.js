import { matches } from "../bloodshad.js"

const $ = selector => document.querySelector(selector)
const all = selector => [...document.querySelectorAll(selector)]
const gallery = $("#gallery")
const search = $("#search")
const inspector = $("#inspect")
const install = $("#installation")
const cards = all(".tile")
const theme = $("#theme")
let category = "All"
let inspected
let timer

theme.setAttribute("aria-pressed", document.documentElement.classList.contains("dark"))
theme.onclick = () => {
  const dark = document.documentElement.classList.toggle("dark")
  theme.setAttribute("aria-pressed", dark)
  try { localStorage.setItem("theme", dark ? "dark" : "light") } catch {}
}

function filter() {
  let count = 0
  for (const card of cards) {
    const text = card.querySelector(".caption a").textContent + " " + card.dataset.category
    card.hidden = (category !== "All" && category !== card.dataset.category) || !matches(text, search.value.trim())
    if (!card.hidden) count++
  }
  $("#count").textContent = count
  $("#empty").hidden = count !== 0
  $(".search kbd").hidden = !!search.value
  for (const btn of all("[data-filter]")) btn.setAttribute("aria-pressed", btn.dataset.filter === category)
}

function reset() {
  category = "All"
  search.value = ""
  filter()
}

$("#reset").onclick = reset
search.oninput = filter
for (const btn of all("[data-filter]")) btn.onclick = () => {
  category = btn.dataset.filter
  filter()
}
for (const btn of all("[data-layout]")) btn.onclick = () => {
  for (const item of all("[data-layout]")) item.setAttribute("aria-pressed", item === btn)
  gallery.classList.toggle("list", btn.dataset.layout === "list")
}
document.addEventListener("keydown", e => {
  if (document.querySelector("dialog[open]")) return
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k" ||
      e.key === "/" && !e.target.matches("input,textarea,select,[contenteditable]")) {
    e.preventDefault()
    search.focus()
    search.select()
  }
  if (e.key === "Escape" && document.activeElement === search) {
    search.value = ""
    filter()
    search.blur()
  }
})

function notify(message) {
  const target = $("#notice")
  clearTimeout(timer)
  target.textContent = message
  timer = setTimeout(() => target.textContent = "", 2200)
}
document.addEventListener("bloodshad:change", e => {
  if (e.target.id !== "actions") return
  if (e.detail.value === "copy") copy(location.href.split("#")[0] + "#component/dropdown-menu", "Link copied")
  if (e.detail.value === "save") {
    try {
      localStorage.setItem("bookmark", "#component/dropdown-menu")
      notify("Bookmark saved in this browser")
    } catch { notify("Storage unavailable") }
  }
})
async function copy(value, message, button) {
  try {
    await navigator.clipboard.writeText(value)
    if (!button) return notify(message)
    const text = button.lastChild
    text.textContent = " Copied"
    setTimeout(() => text.textContent = " Copy code", 1600)
  } catch {
    if (button) {
      const range = document.createRange()
      range.selectNodeContents(button.parentNode.nextElementSibling)
      getSelection().removeAllRanges()
      getSelection().addRange(range)
      button.lastChild.textContent = " Select and copy"
    } else notify("Clipboard unavailable")
  }
}
for (const button of all("[data-copy]")) button.onclick = () => {
  copy(button.parentNode.nextElementSibling.textContent, "Copied", button)
}

// Move the live preview instead of cloning controls or duplicating their IDs.
function restore() {
  if (!inspected) return
  inspected.prepend($("#mount .preview"))
  inspected = null
}
function closeOverlay(dialog) {
  if (dialog === inspector) restore()
  dialog.close()
  history.replaceState(null, "", location.pathname + location.search)
  document.title = "Components · Bloodshad"
}
for (const dialog of [inspector, install]) {
  dialog.querySelector(".dismiss").onclick = () => closeOverlay(dialog)
  dialog.oncancel = e => { e.preventDefault(); closeOverlay(dialog) }
  dialog.addEventListener("click", e => {
    if (e.target !== dialog) return
    const rect = dialog.getBoundingClientRect()
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) closeOverlay(dialog)
  })
}
function route() {
  restore()
  inspector.close()
  install.close()
  document.title = "Components · Bloodshad"
  const hash = location.hash
  if (hash === "#installation") {
    document.title = "Installation · Bloodshad"
    install.showModal()
    return
  }
  if (hash.startsWith("#component/")) {
    const card = cards.find(item => "#component/" + item.dataset.slug === hash)
    if (!card) return
    inspected = card
    const name = card.querySelector("a").textContent
    document.title = name + " · Bloodshad"
    $("#title").textContent = name
    $("#inspect .summary").textContent = card.querySelector(".caption span").textContent
    $("#mount").append(card.querySelector(".preview"))
    $("#inspect code").textContent = card.querySelector("code").textContent
    $("#source").href = "https://github.com/CleanSlice/bloodshad/blob/main/ui/" + card.dataset.file + ".blood"
    inspector.showModal()
    inspector.scrollTop = 0
    return
  }
  if (hash === "#components" || hash.startsWith("#group/")) {
    reset()
    if (hash === "#group/forms") category = "Forms"
    filter()
    window.scrollTo(0, 0)
    history.replaceState(null, "", location.pathname + location.search)
  }
}
for (const card of cards) {
  card.querySelector(".source").onclick = () => location.hash = "component/" + card.dataset.slug
  const preview = card.querySelector(".preview")
  if (["button", "button-group", "alert-dialog"].includes(card.dataset.slug)) {
    preview.addEventListener("click", e => {
      const button = e.target.closest('[data-slot=button]:not([data-bs-open])')
      if (!button) return
      const text = button.textContent.trim()
      if (text === "Discard") notify("Demo draft discarded")
      else if (text !== "Cancel") {
        let output = preview.querySelector(".demo-result")
        if (!output) {
          output = document.createElement("output")
          output.className = "demo-result"
          preview.append(output)
        }
        output.textContent = text + " clicked"
        clearTimeout(output.timer)
        output.timer = setTimeout(() => output.remove(), 1500)
      }
    })
  }
}
window.addEventListener("hashchange", route)
filter()
route()

$("#command-demo").closest("[data-bs-picker]").addEventListener("bloodshad:change", ({detail}) => {
  if (detail.value === "toggle-theme") theme.click()
  if (detail.value === "view-buttons") location.hash = "component/button"
  if (detail.value === "open-installation") location.hash = "installation"
})
