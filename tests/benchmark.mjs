import test from "node:test"
import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"

const report = JSON.parse(await readFile("bench/results.json","utf8"))
const page = await readFile("dist/index.html","utf8")

function median(values) {
  assert.equal(values.length, report.samples)
  assert.ok(values.every(n => Number.isFinite(n) && n > 0))
  return [...values].sort((a,b) => a-b)[Math.floor(values.length/2)]
}

test("the twelve comparisons use the medians and sizes of the measured fixtures", () => {
  assert.equal(report.samples,33)
  assert.equal(report.rows.length,12)
  assert.equal(report.results.length,12)
  for (const engine of ["bloodshad","core","react","vue"]) {
    for (const count of [1,100,1000]) {
      const match = row => row.engine === engine && row.count === count
      const row = report.rows.find(match)
      const observations = report.results.find(match)
      for (const key of ["ready","isolated","render","update"]) {
        assert.equal(row[key+"Ms"],median(observations[key]))
      }
      for (const key of ["html","js","wasm"]) {
        assert.equal(row[key+"Bytes"],observations.gzip[key])
      }
      assert.equal(row.wasmBytes > 0,engine === "bloodshad" || engine === "core")
      if (engine === "core") {
        const full = report.rows.find(r => r.engine === "bloodshad" && r.count === count)
        assert.equal(row.renderMs,full.renderMs)
        assert.equal(row.jsBytes,full.jsBytes)
        assert.ok(row.wasmBytes < full.wasmBytes)
      }
      const panel = page.split('data-toggles="'+count+'"')[1].split('class="bench-result"')[0]
      const time = panel.split('data-engine="'+engine+'"')[1].split("<strong>")[1].split("</strong>")[0]
      assert.equal(time,(Math.round(row.readyMs*10)/10).toFixed(1)+" ms")
    }
  }
  for (const mode of ["ready","isolated"]) {
    median(report.baseline[mode])
    median(report.control[mode])
  }
  assert.equal(report.control.gzip.wasm,0)
  assert.equal(report.baseline.gzip.wasm,report.rows.find(r => r.engine === "bloodshad").wasmBytes)
})

test("the gallery preloads the module it actually runs and ships no benchmark clients",async () => {
  assert.deepEqual(page.match(/<script\b[^>]*>/g),['<script type="module" src="bloodshad.js">'])
  assert.ok(page.includes('<link rel="modulepreload" href="bloodshad.js">'))
  const name = page.match(/<meta name="bloodshad-module" content="([^"]+)">/)[1]
  assert.ok(page.includes('<link rel="preload" as="fetch" href="'+name+'" crossorigin>'))
  assert.equal(await readFile("dist/bloodshad.js","utf8"), await readFile("runtime/bloodshad.js","utf8"))
})
