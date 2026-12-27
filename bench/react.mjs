import { createElement as h, useLayoutEffect, useState } from "react"

function Toggle({ label }) {
  const [pressed, setPressed] = useState(false)
  return h("button", {
    type: "button", "data-slot": "toggle", "aria-label": label, "aria-pressed": pressed,
    onClick: () => setPressed(value => !value)
  }, label)
}

function List({ count, ready }) {
  useLayoutEffect(ready, [])
  const items = []
  for (let i = 1; i <= count; i++) items.push(h(Toggle, { key: i, label: "Item " + i }))
  return h("div", null, items)
}

export const tree = (count, ready = () => {}) => h(List, { count, ready })
