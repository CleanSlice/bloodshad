import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const { instance } = await WebAssembly.instantiate(await readFile("dist/bloodshad.wasm"))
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
  assert.ok(links.length >= 69)
  assert.equal(links.length, new Set(links.map(entry => entry[1])).size)
  for (const [, slug, name] of links) {
    assert.ok(page.includes('href="#component/' + slug + '"'))
    const source = await readFile('ui/' + name + '.blood', 'utf8')
    assert.ok(source.includes('pub fn ' + slug.replaceAll('-', '_') + '('), slug)
  }
  assert.equal((page.match(/<code id="sample-[^"]+">[^<]+<\/code>/g) || []).length, links.length)
})
