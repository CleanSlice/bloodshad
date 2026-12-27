import { createSSRApp, h, onMounted } from "vue"
import { Toggle } from "./vendor/shadcn-vue/index.ts"

const List = {
  props: ["count", "ready"],
  setup(props) {
    onMounted(props.ready)
    return () => {
      const items = []
      for (let i = 1; i <= props.count; i++) {
        const label = "Item " + i
        items.push(h(Toggle, { key: i, type: "button", "aria-label": label }, () => label))
      }
      return h("div", items)
    }
  }
}

export const app = (count, ready = () => {}) => createSSRApp(List, { count, ready })
