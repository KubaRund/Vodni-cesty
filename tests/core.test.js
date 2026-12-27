const {test}=require('node:test')
const assert=require('node:assert/strict')
const c=require('../app/assets/core.js')
const S=(name,id,lat,river='Vltava',profile=null)=>({name,id:'0-203-1-'+id,river,profile,lon:14,lat})
const a=S('Začátek','123456',49),b=S('Cíl','123457',50),d=S('Mezibod','123458',49.5)
test('Match streams before names and keep textual IDs',()=>{
 const exact=S('Český Krumlov','CB110100',49,'Vltava','307039')
 const bad=[S(exact.name,'110200',49,'Polečnice'),S(exact.name,'110200',49),S(exact.name,'CB110100',49,'Vltava','307216')]
 assert.deepEqual(c.catalogue([...bad,exact,exact]),[exact])
 assert.deepEqual(c.filter([a,b,d],'Vltava','cil'),[b])
})
test('Keep private plans separate by river and support reversible edits',()=>{
 assert.throws(()=>c.stage(a,S('X','123459',50,'Ohře')))
 assert.throws(()=>c.stage(a,a))
 const one=[c.stage(a,b)]
 const two=c.edit(one,0,'split',d)
 assert.equal(one.length,1)
 assert.deepEqual(two.map(x=>[x.from,x.to]),[['Začátek','Mezibod'],['Mezibod','Cíl']])
 assert.equal(c.edit(two,1,'up')[0].from,d.name)
 assert.equal(c.edit(one,0,'end',d)[0].to,d.name)
 assert.equal(c.edit(one,0,'stop',d)[0].stops[0],d.name)
 assert.equal(c.edit(one,0,'remove').length,0)
})
test('No geometry implies no distance even with coordinates. Lock leaves stop and reading available',()=>{
 const trip=[c.stage(a,b)]
 assert.equal(c.next(trip,0).distance,null)
 assert.equal(c.next(trip,0).title,a.name)
 assert.equal(c.next(trip,1).title,b.name)
 assert.equal(c.next(trip,2),null)
 assert.equal(c.allowed(true,'next'),false)
 assert.equal(c.allowed(true,'stop'),true)
 assert.equal(c.allowed(true,'read'),true)
 assert.equal(c.allowed(true,'unlock'),true)
})
test('Stale or imprecise GPS cannot masquerade as current position',()=>{
 const p={lat:50,lon:14,accuracy:12,at:1000}
 assert.equal(c.position(p,62000),null)
 assert.equal(c.position({...p,accuracy:800},1400),null)
 assert.equal(c.position(null,1400),null)
 assert.equal(c.position(p,1500).lat,50)
})
test('Unknown site and transit state stay independent of adjacent evidence',()=>{
 assert.equal(c.fact({restaurant:'otevřeno'},'camp'),'Nedostupné')
 assert.equal(c.fact({timetable:'jízdní řád'},'connection'),'Nedostupné')
})
test('Map projects relative positions from real coordinates without snapping or joining lines',()=>{
 const m=c.projector([a,b],320,280)
 assert.ok(m(a).y>m(b).y)
 assert.ok(Number.isFinite(c.projector([a],300,200)(a).x))
})
test('Reject damaged or mismatched offline data, do not overwrite newer measurements',()=>{
 const raw=(t,id=a.id)=>({objList:[{objID:id,tsList:[{tsConID:'H',unit:'CM',tsData:[{dt:t,value:7,affected:0}]}]}]})
 let current=raw('2026-01-03T08:00:00Z')
 assert.equal(c.accept(current,{},a.id),false)
 assert.equal(c.accept(current,raw('2026-01-03T07:00:00Z'),a.id),false)
 assert.equal(c.accept(null,raw('2026-01-03T08:00:00Z',b.id),a.id),false)
 assert.equal(c.accept(null,current,a.id),true)
})
