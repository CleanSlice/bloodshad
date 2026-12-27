import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

import { encodeWire, decodeWire } from "../runtime/wire.js"

const { instance } = await WebAssembly.instantiate(await readFile("dist/bloodshad-full.wasm"))
const { bs_step: step, bs_match: match, memory, blood_alloc: alloc, blood_free: free } = instance.exports

test('Blood exports initialize and wrap focus without wrapping pagination', () => {
  assert.equal(instance.exports.bs_init(), 1)
  for (let count = 1; count <= 50; count++) {
    for (let pos = 0; pos < count; pos++) {
      assert.equal(step(2, step(1, pos, count, 0), count, 0), pos)
      assert.equal(step(3, pos, count, 0), 0)
      assert.equal(step(4, pos, count, 0), count - 1)
      assert.equal(step(5, pos, count, 500), count - 1)
      assert.equal(step(6, pos, count, 0), Math.min(pos + 1, count - 1))
      assert.equal(step(7, pos, count, 0), Math.max(pos - 1, 0))
    }
  }
})

test('UTF-8 search through exported linear memory', () => {
  const target = Buffer.from('café input forms')
  for (const [terms, expected] of [['forms   input',1], ['café',1], ['input cmd',0], ['',1]]) {
    const data = Buffer.concat([target, Buffer.from(terms)])
    const ptr = alloc(data.length, 16)
    try {
      new Uint8Array(memory.buffer, ptr, data.length).set(data)
      assert.equal(match(ptr, target.length, ptr + target.length, data.length - target.length), expected)
    } finally {
      free(ptr, data.length)
    }
  }
})

test('every component has a unique link, compiled example and source file', async () => {
  const page = await readFile("dist/index.html", "utf8")
  const links = [...page.matchAll(/data-slug="([^"]+)" data-category="[^"]+" data-file="([^"]+)"/g)]
  assert.ok(links.length >= 96)
  assert.equal(links.length, new Set(links.map(entry => entry[1])).size)
  for (const [, slug, name] of links) {
    assert.ok(page.includes('href="#component/' + slug + '"'))
    const source = await readFile('ui/' + name + '.blood', 'utf8')
    assert.ok(source.includes('pub fn ' + slug.replaceAll('-', '_') + '('), slug)
  }
  assert.equal((page.match(/<code id="sample-[^"]+">[^<]+<\/code>/g) || []).length, links.length)
})

test('Core and full clients stay within their compressed size budgets',async () => {
  const {gzipSync} = await import('node:zlib')
  const size = async name => gzipSync(await readFile("dist/"+name+".wasm"),{level:9}).length
  const core = await size("bloodshad-core")
  const full = await size("bloodshad-full")
  assert.deepEqual(await readFile("dist/bloodshad.wasm"),await readFile("dist/bloodshad-core.wasm"))
  const gallery = await size("site")
  assert.ok(core <= 35000, "Core grew to "+core+" bytes")
  assert.ok(full <= 160000, "Full client grew to "+full+" bytes")
  assert.ok(gallery <= 270000, "Gallery grew to "+gallery+" bytes")
})

test('Core emits the same patches as the full client for common actions',async () => {
  const {instance:core} = await WebAssembly.instantiate(await readFile("dist/bloodshad-core.wasm"))
  const dispatch = ({exports:wasm},event) => {
    const input = wasm.bs_dispatch ? encodeWire(event) : Buffer.from(JSON.stringify(event))
    const ptr = wasm.blood_alloc(input.length,16)
    const out = wasm.blood_alloc(8192,16)
    try {
      new Uint8Array(wasm.memory.buffer,ptr,input.length).set(input)
      const length = (wasm.bs_dispatch || wasm.bs_event)(ptr,input.length,out,8192)
      assert.ok(length <= 8192)
      if (wasm.bs_dispatch) return decodeWire(new Uint8Array(wasm.memory.buffer,out,length))
      return JSON.parse(Buffer.from(wasm.memory.buffer,out,length).toString())
    } finally { wasm.blood_free(out,8192); wasm.blood_free(ptr,input.length) }
  }
  for (const event of [
    {action:"toggle",kind:"click",checked:false},
    {action:"open",arg:"\ufeffΔιαλόγος — 設定 🩸\0test"},
    {action:"tabs",kind:"click",index:1,items:[{controls:"один"},{controls:"дві 🩸"}]},
    {action:"key",key:"Tab",modal:true,first:true,shift:true},
    {action:"pick",slot:"combobox",kind:"input",value:"café",items:[{text:"Café",selected:true},{text:"Борщ",disabled:true}]},
    {action:"tabs",kind:"keydown",key:"End",items:[{},{disabled:true},{}]},
    {action:"key",key:"Tab",last:true,modal:true},
    {action:"key",key:"Escape"},
    {action:"password",checked:true},
    {action:"digits",value:"01x2"},
    {action:"slider",value:"20",arg:"50"},
    {action:"slide",arg:"next",state:"0",items:[{},{}]},
    {action:"resize",key:"ArrowRight",state:"40"},
    {action:"menu",kind:"keydown",key:"ArrowRight",items:[{controls:"child"}]}
  ]) {
    const expected = dispatch(instance,event)
    assert.ok(expected.length>0,event.action)
    assert.deepEqual(dispatch(core,event),expected,event.action)
  }
  const calendar = {slot:"calendar",action:"month",value:"2024-01-01",arg:"next"}
  assert.ok(dispatch(instance,calendar).some(p=>p.op==="html"))
  assert.deepEqual(dispatch(core,calendar),[])
})

test("the generated SVG can interpolate each outline and playback curve",async () => {
  const svg = await readFile("dist/assets/drips.svg","utf8")
  const outlines = new Set()
  for (const [element] of svg.matchAll(/<animate(?:Transform)?\s[^>]+>/g)) {
    const attrs = Object.fromEntries([...element.matchAll(/(\w+)="([^"]+)"/g)].map(([,k,v])=>[k,v]))
    const times = attrs.keyTimes.split(";").map(Number)
    const values = attrs.values.split(";")
    assert.equal(times.length,values.length,element)
    assert.equal(times[0],0)
    assert.equal(times.at(-1),1)
    assert.ok(times.slice(1).every((time,i) => time > times[i]))
    if (attrs.calcMode === "spline") assert.equal(attrs.keySplines.split(";").length,times.length-1)
    if (attrs.attributeName !== "d") continue
    const commands = d => d.match(/[A-Za-z]/g)
    for (const d of values) assert.deepEqual(commands(d),commands(values[0]))
    assert.equal(values[0],values.at(-1))
    outlines.add(values[0])
  }
  assert.ok(outlines.size >= 3)
})

test("packed events reject malformed frames and support large replies", async () => {
  const {instance:{exports:wasm}} = await WebAssembly.instantiate(await readFile("dist/bloodshad.wasm"))
  wasm.__wasm_call_ctors?.()
  const run = (input, capacity) => {
    const ptr = wasm.blood_alloc(input.length,16)
    const out = wasm.blood_alloc(capacity,16)
    try {
      new Uint8Array(wasm.memory.buffer,ptr,input.length).set(input)
      const n = wasm.bs_dispatch(ptr,input.length,out,capacity)
      return n <= capacity ? decodeWire(new Uint8Array(wasm.memory.buffer,out,n)) : n
    } finally {
      wasm.blood_free(out,capacity)
      wasm.blood_free(ptr,input.length)
    }
  }
  const valid = encodeWire({kind:"click", action:"toggle", fields:[{id:"foo",value:"bar"}]})
  for (let end=1; end<valid.length; end++) assert.deepEqual(run(valid.slice(0,end),128),[])
  for (const bad of [
    Uint8Array.from([...valid,0]),
    valid.slice().fill(255,8,12),
    valid.slice().fill(255,valid.length-1),
    encodeWire({action:"open"}).fill(255,-4)
  ]) assert.deepEqual(run(bad,128),[])
  const value = "🩸".repeat(3000)
  const input = encodeWire({action:"open",arg:value})
  const length = run(input,8192)
  assert.ok(length>8192)
  assert.deepEqual(run(input,length),[{op:"modal",target:"",value,name:""}])
})
