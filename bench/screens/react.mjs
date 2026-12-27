import {createElement as h, useLayoutEffect, useState} from "react"

function App({view, components, data, ready}) {
  const [state,set] = useState({})
  useLayoutEffect(ready, [])
  return view({h, ...components}, data, state, patch => set(prev => ({...prev,...patch})))
}

export function app(view, components, data, ready = () => {}) {
  return h(App, {view, components, data, ready})
}
