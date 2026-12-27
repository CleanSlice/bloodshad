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

test("the 21 comparisons use the medians and sizes of the measured fixtures", async () => {
  assert.equal(report.samples,33)
  assert.equal(report.rows.length,21)
  assert.equal(report.results.length,21)
  assert.deepEqual(report.upstream,JSON.parse(await readFile("bench/vendor/sources.json","utf8")))
  for (const engine of ["core","custom","bloodshad","shadcn","shadcn-vue","react","vue"]) {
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
      assert.equal(row.wasmBytes > 0,["bloodshad","core","custom"].includes(engine))
      if (engine === "core" || engine === "custom") {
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
      const percent = Math.round(100 * (1 - ready("core")/ready(key)))
      const description = percent ? Math.abs(percent)+"% "+(percent > 0 ? "less" : "more")+" time than" : "about the same time as"
      assert.ok(panel.includes(description+" "+name))
      if (count === 1000) {
        const sign = percent > 0 ? "−" : percent < 0 ? "+" : ""
        const summaries = page.split('class="home-speed"').slice(1)
        assert.equal(summaries.length,2)
        for (const html of summaries) {
          const link = html.split("</a>")[0]
          assert.ok(link.includes("Local startup · 1,000 toggles"))
          assert.ok(link.includes("<strong>"+sign+Math.abs(percent)+"%</strong> vs "+name))
        }
      }
    }
    assert.deepEqual([...panel.matchAll(/data-engine="([^"]+)"/g)].map(m=>m[1]),
      ["core","custom","bloodshad","shadcn","shadcn-vue","react","vue"])
  }
})

test("the gallery preloads the module it actually runs and ships no benchmark clients",async () => {
  assert.deepEqual(page.match(/<script\b[^>]*>/g),['<script type="module" src="bloodshad.js">','<script type="module" src="assets/visit.js">'])
  assert.ok(page.includes('<link rel="modulepreload" href="bloodshad.js">'))
  const name = page.match(/<meta name="bloodshad-module" content="([^"]+)">/)[1]
  assert.ok(page.includes('<link rel="preload" as="fetch" href="'+name+'" crossorigin>'))
  assert.equal(await readFile("dist/bloodshad.js","utf8"), await readFile("runtime/wire.js","utf8") + await readFile("runtime/bloodshad.js","utf8"))
})

test("network medians use the same five library builds and separate observations", async () => {
  const network = JSON.parse(await readFile("bench/network.json","utf8"))
  assert.deepEqual(network.profile,{latencyMs:80,downloadMbps:10,uploadMbps:2})
  assert.equal(network.samples,15)
  assert.equal(network.diagnostics.length,15)
  assert.deepEqual(network.upstream,report.upstream)
  for (const engine of ["core","custom","bloodshad","shadcn","shadcn-vue"]) {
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

test("screen tables use all trusted visits and the published medians", async () => {
  const screens = JSON.parse(await readFile("bench/screens.json","utf8"))
  assert.equal(screens.quick,false)
  assert.equal(screens.samples,33)
  assert.equal(screens.rows.length,9)
  assert.equal(screens.results.length,9)
  assert.deepEqual(screens.upstream,JSON.parse(await readFile("bench/vendor/screens.json","utf8")))
  const panels = page.split('class="bench-screens"')[1].split("</details>")[0]
  const visible = [...panels.matchAll(/<tbody>(.*?)<\/tbody>/gs)].map(m => m[1])
  assert.equal(visible.length,3)
  const settings = page.split('class="home-speed screen-speed" href="#bundle"')[1].split("</a>")[0]
  assert.match(settings,/0 kB<\/strong> JS/)
  assert.match(settings,/0 kB<\/strong> Wasm/)
  const labels = ["shadcn/ui","shadcn-vue"]
  const ms = n => (Math.round(n*10)/10).toFixed(1)+" ms"
  for (const [index,screen] of ["dashboard","authentication","data-table"].entries()) {
    const link = page.split('class="home-speed screen-speed" href="#test-'+screen+'"')[1].split("</a>")[0]
    const base = screens.rows.find(row=>row.screen===screen && row.engine==="bloodshad")
    assert.ok(link.includes("test · localhost"))
    assert.ok(link.includes(ms(base.readyMs)+"</strong> ready"))
    assert.ok(link.includes(((base.htmlBytes+base.jsBytes+base.wasmBytes)/1000).toFixed(1)+" kB gzip"))
    for (const engine of ["bloodshad","shadcn","shadcn-vue"]) {
      const find = record => record.screen === screen && record.engine === engine
      const row = screens.rows.find(find)
      const raw = screens.results.find(find)
      if (engine !== "bloodshad") {
        const diff = Math.round(100*(1-base.readyMs/row.readyMs))
        const signed = (diff>0 ? "−" : diff<0 ? "+" : "")+Math.abs(diff)
        assert.ok(link.includes(signed+"%</strong> vs "+(engine==="shadcn" ? "shadcn/ui" : "shadcn-vue")))
      }
      assert.equal(row.renderMs, median(raw.renderMs))
      for (const field of ["htmlBytes","jsBytes","wasmBytes","client"]) assert.equal(row[field],raw[field])
      assert.equal(raw.visits.length,screens.samples)
      for (const visit of raw.visits) {
        assert.equal(visit.trusted,true)
        assert.equal(visit.event.name,"keydown")
        assert.equal(visit.event.duration,visit.eventMs)
        assert.ok(visit.event.interactionId > 0)
      }
      for (const key of ["readyMs","fcpMs","domMs","eventMs"]) {
        const values = raw.visits.map(v => v[key]).sort((a,b) => a-b)
        assert.ok(values.every(n => Number.isFinite(n) && n >= 0))
        assert.equal(row[key],values[Math.floor(values.length/2)])
      }
      const label = engine === "bloodshad" ? (index === 2 ? "Bloodshad Full" : "Bloodshad Core") :
        labels[engine === "shadcn" ? 0 : 1]
      const cells = visible[index].split(label+"</td>")[1].split("</tr>")[0]
      assert.ok(cells.includes("<td>"+ms(row.fcpMs)+"</td><td>"+ms(row.readyMs)+"</td>"))
      assert.ok(cells.includes("<td>"+ms(row.eventMs)+"</td>"))
    }
  }
})
