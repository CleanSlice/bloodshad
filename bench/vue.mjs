import { createSSRApp, h, onMounted, ref } from "vue"

const Toggle = {
  props: ["label"],
  setup(props) {
    const pressed = ref(false)
    return () => h("button", {
      type: "button", "data-slot": "toggle", "aria-label": props.label, "aria-pressed": pressed.value,
      onClick: () => { pressed.value = !pressed.value }
    }, props.label)
  }
}

const List = {
  props: ["count", "ready"],
  setup(props) {
    onMounted(props.ready)
    return () => {
      const items = []
      for (let i = 1; i <= props.count; i++) items.push(h(Toggle, { key: i, label: "Item " + i }))
      return h("div", items)
    }
  }
}

export const app = (count, ready = () => {}) => createSSRApp(List, { count, ready })
