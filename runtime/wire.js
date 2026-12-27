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
