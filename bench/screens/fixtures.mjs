const rows = Array.from({length:100}, (_,i) => [
  "INV-"+(1000+i), "Customer "+(i+1), i%3 ? "Paid" : "Pending", String(100+((i*37+5)%100)*10)
])
export const fixtures = {
  dashboard:{months:[
    {label:"May", values:["$41,920","1,027","384"], rows:rows.slice(0,8).map(row => row.slice(1))},
    {label:"June", values:["$53,700","1,294","473"], rows:rows.slice(8,16).map(row => row.slice(1))}
  ]},
  authentication:{},
  "data-table":{rows}
}
