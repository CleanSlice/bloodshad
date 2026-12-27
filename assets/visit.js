// Read the gallery document's own navigation and resource timings. The
// embedding host and the separately measured benchmark pages have other clocks.
function showVisit() {
  const [navigation] = performance.getEntriesByType("navigation")
  if (navigation?.loadEventEnd) {
    const load = document.getElementById("visit-ready")
    load.textContent = "Gallery load " + Math.round(navigation.loadEventEnd) + " ms"
    load.hidden = false
  }
  const url = new URL(document.querySelector('meta[name="bloodshad-module"]').content, document.baseURI)
  const resource = performance.getEntriesByName(url.href, "resource").find(entry => entry.encodedBodySize > 0)
  if (resource) {
    const wasm = document.getElementById("visit-wasm")
    wasm.textContent = "Site Wasm " + (resource.encodedBodySize / 1000).toFixed(1) + " kB"
    wasm.hidden = false
  }
}

// loadEventEnd is populated after the load listener returns.
window.addEventListener("load", () => setTimeout(showVisit, 0), {once:true})
