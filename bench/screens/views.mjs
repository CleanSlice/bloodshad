// Use the same app logic with each registry's actual component constructors.
function card({h, Card, CardHeader, CardTitle, CardContent}, title, body, description = "") {
  return h(Card, {key:title},
    h(CardHeader, null, h(CardTitle, null, title), h("p", null, description)),
    h(CardContent, null, body))
}

function table({h, Table, TableHeader, TableBody, TableRow}, title, headings, rows) {
  return h(Table, {"aria-label":title},
    h(TableHeader, null, h(TableRow, null, ...headings)),
    h(TableBody, null, ...rows))
}

export function dashboard(ui, {months}) {
  const {h, Tabs, TabsList, TabsTrigger, TabsContent, TableHead, TableRow, TableCell} = ui
  return h(Tabs, {defaultValue:months[0].label, activationMode:"manual"},
    h(TabsList, {"aria-label":"Period"}, ...months.map(({label}) =>
      h(TabsTrigger, {key:label, value:label}, label))),
    ...months.map(({label, values, rows}) =>
      h(TabsContent, {key:label, value:label, forceMount:true},
        h("div", {"data-stats":""}, ...["Revenue","Customers","Orders"].map((title,i) =>
          card(ui, title, values[i]))),
        h("h2", null, "Recent invoices"),
        table(ui, "Recent invoices",
          ["Customer","Status","Amount"].map(title => h(TableHead, {key:title, scope:"col"}, title)),
          rows.map(row => h(TableRow, {key:row[0]}, ...row.map((value,i) => h(TableCell, {key:i}, value)))))
      )))
}

export function authentication(ui, _, {visible=false, valid=false}, update) {
  const {h, Input, Button} = ui
  return card(ui, "Sign in", h("form", {id:"sign-in", method:"post", onSubmit:event => {
    event.preventDefault()
    update({valid:true})
  }},
    h("label", {htmlFor:"email"}, "Email"),
    h(Input, {id:"email", name:"email", type:"email", required:true}),
    h("label", {htmlFor:"password"}, "Password"),
    h("div", {"data-slot":"input-group"},
      h(Input, {id:"password", name:"password", type:visible ? "text" : "password", required:true, "aria-label":"Password"}),
      h(Button, {type:"button", variant:"ghost", size:"sm", "aria-controls":"password",
        "aria-pressed":visible, onClick:() => update({visible:!visible})}, visible ? "Hide" : "Show")),
    h(Button, {type:"submit"}, "Validate"),
    h("output", {role:"status"}, valid ? "Valid input. Nothing was sent." : "")
  ), "Local validation only")
}

const toggle = (items,id) => items.includes(id) ? items.filter(x => x !== id) : [...items,id]

export function dataTable(ui, {rows}, state, update) {
  const {h, Input, Button, TableRow, TableHead, TableCell} = ui
  const {page=0, query="", descending=false, sort=0, selected=[], hidden=[], removed=[]} = state
  const headers = ["Invoice","Customer","Status","Amount"]
  const columns = headers.map((_,i) => i).filter(i => !hidden.includes(i))
  const indices = rows.map((_,i) => i).filter(i => !removed.includes(i) &&
    rows[i].join(" ").toLowerCase().includes(query.toLowerCase()))
  indices.sort((i,j) => {
    const a = rows[i][sort], b = rows[j][sort]
    const cmp = sort === 3 ? Number(a)-Number(b) : a === b ? 0 : a < b ? -1 : 1
    return descending ? -cmp : cmp
  })
  const last = Math.max(0, Math.ceil(indices.length / 10) - 1)
  const body = indices.slice(page*10, page*10+10).map(i => h(TableRow, {key:i},
    h(TableCell, null, h("input", {type:"checkbox", "aria-label":"Select row "+(i+1),
      checked:selected.includes(i), onChange:() => update({selected:toggle(selected,i)})})),
    ...columns.map(j => h(TableCell, {key:j}, rows[i][j]))))
  if (!body.length) body.push(h(TableRow, {key:"empty"},
    h(TableCell, {colSpan:columns.length+1}, "No matching rows")))
  const headings = [h(TableHead, {key:"pick", scope:"col"}, "Pick"), ...columns.map(i =>
    h(TableHead, {key:i, scope:"col", "aria-sort":sort !== i ? "none" : descending ? "descending" : "ascending"},
      h("button", {type:"button", onClick:() => update({sort:i, descending:sort === i && !descending, page:0})},
        headers[i]+" "+(sort !== i ? "↕" : descending ? "↓" : "↑"))))]
  return h("div", {id:"invoices"},
    h("div", {"data-row":""},
      h(Input, {type:"search", placeholder:"Filter rows…", "aria-label":"Filter Invoices",
        onInput:e => update({query:e.target.value, page:0})}),
      h(Button, {type:"button", popoverTarget:"cols"}, "Columns"),
      h("div", {id:"cols", popover:"auto"}, ...headers.slice(1).map((label,i) =>
        h("label", {key:label}, h("input", {type:"checkbox", checked:!hidden.includes(i+1),
          onChange:() => update({hidden:toggle(hidden,i+1)})}), label)))),
    table(ui, "Invoices", headings, body),
    h("div", {"data-row":""},
      h(Button, {type:"button", size:"sm", variant:"outline", disabled:!selected.length,
        onClick:() => update({removed:[...removed,...selected], selected:[], page:0})},
        "Remove ("+selected.length+")"),
      h("output", {"aria-live":"polite"}, indices.length+" rows · "+(page+1)+"/"+(last+1)),
      h("button", {type:"button", "aria-label":"Previous rows", disabled:page===0,
        onClick:() => update({page:page-1})}, "‹"),
      h("button", {type:"button", "aria-label":"Next rows", disabled:page===last,
        onClick:() => update({page:page+1})}, "›")))
}
