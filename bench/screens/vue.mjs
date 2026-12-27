import {createSSRApp, h as vnode, onMounted, shallowRef} from "vue"

function h(tag, props, ...children) {
  if (props?.popoverTarget) {
    const {popoverTarget,...rest} = props
    props = {...rest, popovertarget:popoverTarget}
  }
  if (tag === "label") props = {for:props.htmlFor}
  if (typeof tag === "string") return vnode(tag, props, children)
  return vnode(tag, props, children.length ? {default:() => children} : undefined)
}

export function app(view, components, data, ready = () => {}) {
  return createSSRApp({
    setup() {
      const state = shallowRef({})
      onMounted(ready)
      return () => view({h, ...components}, data, state.value, patch => {
        state.value = {...state.value, ...patch}
      })
    }
  })
}
