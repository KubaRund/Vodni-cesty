const {test}=require('node:test')
const assert=require('node:assert/strict')
const map=require('../app/assets/map.js')
const station=(name,lat)=>({name,river:'Vltava',lat,lon:14,id:name})
test('Keep distinct map extracts and respect gaps',()=>{
 const rows=[station('A',48.8),station('B',50)]
 assert.deepEqual(map.region(rows,'jih'),rows.slice(0,1))
 assert.deepEqual(map.region(rows,'sever'),rows.slice(1))
 const lines=[{river:'Vltava',points:[[14,48],[14,49]]},{river:'Vltava',points:[[14,49.5],[14,50]]}]
 const paths=map.paths(lines,'Vltava',x=>({x:x.lon,y:x.lat}))
 assert.equal(paths.length,2)
 assert.equal(map.paths(lines,'Ohře',x=>x).length,0)
})
test('Filter only measured quantities, not forecast or missing data',()=>{
 const rows=[station('A',48.8),station('B',48.9)]
 assert.deepEqual(map.measured(rows,'Q',s=>s.name==='A'?{Q_F:{value:1}}:{Q:{value:0}}),[rows[1]])
})
