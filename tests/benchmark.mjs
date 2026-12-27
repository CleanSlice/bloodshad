import test from "node:test"
import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"

const report = JSON.parse(await readFile("bench/results.json","utf8"))
const page = await readFile("dist/index.html","utf8")

function median(values, samples = report.samples) {
  assert.equal(values.length, samples)
  assert.ok(values.every(n => Number.isFinite(n) && n > 0))
  return [...values].sort((a,b) => a-b)[Math.floor(values.length/2)]
}

test("the eighteen comparisons use the medians and sizes of the measured fixtures", async () => {
  assert.equal(report.samples,33)
  assert.equal(report.rows.length,18)
  assert.equal(report.results.length,18)
  assert.deepEqual(report.upstream,JSON.parse(await readFile("bench/vendor/sources.json","utf8")))
  for (const engine of ["bloodshad","core","shadcn","shadcn-vue","react","vue"]) {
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

test("startup claims use library toggles and keep bare framework controls separate", () => {
  for (const count of [1,100,1000]) {
    const panel = page.split('data-toggles="'+count+'"')[1].split('class="bench-key"')[0]
    const ready = engine => report.rows.find(r => r.count === count && r.engine === engine).readyMs
    for (const [key, name] of [["shadcn","shadcn/ui"], ["shadcn-vue","shadcn-vue"]]) {
      const percent = Math.round(100 * (1 - ready("bloodshad")/ready(key)))
      const description = percent ? Math.abs(percent)+"% "+(percent > 0 ? "less" : "more")+" time than" : "about the same time as"
      assert.ok(panel.includes(description+" "+name))
      if (count === 1000) {
        const sign = percent > 0 ? "−" : percent < 0 ? "+" : ""
        const summaries = page.split('class="home-speed"').slice(1)
        assert.equal(summaries.length,3)
        for (const html of summaries) {
          const link = html.split("</a>")[0]
          assert.ok(link.includes("Local startup · 1,000 toggles"))
          assert.ok(link.includes("<strong>"+sign+Math.abs(percent)+"%</strong> vs "+name))
        }
      }
    }
    assert.deepEqual([...panel.matchAll(/data-engine="([^"]+)"/g)].map(m=>m[1]),
      ["bloodshad","core","shadcn","shadcn-vue","react","vue"])
  }
})

test("the gallery preloads the module it actually runs and ships no benchmark clients",async () => {
  assert.deepEqual(page.match(/<script\b[^>]*>/g),['<script type="module" src="bloodshad.js">'])
  assert.ok(page.includes('<link rel="modulepreload" href="bloodshad.js">'))
  const name = page.match(/<meta name="bloodshad-module" content="([^"]+)">/)[1]
  assert.ok(page.includes('<link rel="preload" as="fetch" href="'+name+'" crossorigin>'))
  assert.equal(await readFile("dist/bloodshad.js","utf8"), await readFile("runtime/wire.js","utf8") + await readFile("runtime/bloodshad.js","utf8"))
})

test("network medians use the same four library builds and separate observations", async () => {
  const network = JSON.parse(await readFile("bench/network.json","utf8"))
  assert.deepEqual(network.profile,{latencyMs:80,downloadMbps:10,uploadMbps:2})
  assert.equal(network.samples,15)
  assert.equal(network.diagnostics.length,12)
  assert.deepEqual(network.upstream,report.upstream)
  for (const engine of ["bloodshad","core","shadcn","shadcn-vue"]) {
    for (const count of [1,100,1000]) {
      const match = row => row.engine === engine && row.count === count
      const row = network.diagnostics.find(match)
      assert.deepEqual(row.gzip,report.results.find(match).gzip)
      for (const [key,metric] of [["paint","fcpMs"],["ready","readyMs"]]) {
        assert.equal(row[metric],median(row.observations.map(o=>o[key]),network.samples))
      }
    }
  }
})
