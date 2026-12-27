import { createElement as h, useLayoutEffect } from "react"
import { Toggle } from "./vendor/shadcn/toggle.tsx"

function List({ count, ready }) {
  useLayoutEffect(ready, [])
  const items = []
  for (let i = 1; i <= count; i++) {
    const label = "Item " + i
    items.push(h(Toggle, { key: i, type: "button", "aria-label": label }, label))
  }
  return h("div", null, items)
}

export const tree = (count, ready = () => {}) => h(List, { count, ready })
