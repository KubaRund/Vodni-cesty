const { test }=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const id='0-203-1-123456'
const station={id,name:'Výběr',profile:'300000',river:'Vltava',lat:49,lon:14}
const now=new Date(Date.now()-120*60000).toISOString().replace(/\.\d+Z$/,'Z')
const raw={objList:[{objID:id,tsList:[{tsConID:'H',unit:'CM',tsData:[{value:12,dt:now,affected:0}]}]}]}
function launch(db,withAtlas=false) {
 const elements=new Map()
 const el=k=>{
   if(!elements.has(k)) elements.set(k,{hidden:k==='overlay',innerHTML:'',scrollTop:0,addEventListener(){},setAttribute(){},removeAttribute(){},classList:{toggle(){}}})
   return elements.get(k)
 }
 const events={}
 const c={document:{getElementById:el,documentElement:el('html'),addEventListener:(k,v)=>events[k]=v},console,
   fetch:async f=>({ok:true,json:async()=>({'stations.json':[station],'water.json':{},'geometry.json':{lines:[]}}[f])}),
   Device:{load:k=>db[k]||'',save:(k,v)=>{db[k]=v;return true},online:()=>false,theme(){},locate(){},signal(){}},
   addEventListener(){},setTimeout(){},setInterval(){},clearTimeout(){},clearInterval(){},window:null}
 c.window=c;vm.createContext(c)
 for(const name of ['hydro','water','core','plan','journal',...(withAtlas?['atlas']:[]),'map','app']){
  vm.runInContext(fs.readFileSync('app/assets/'+name+'.js','utf8'),c)
 }
 const click=action=>events.click({target:{closest:()=>({dataset:{action}})}})
 return {c,el,events,click}
}
test('A damaged optional atlas must not lock users out of their plan and Vltava',async()=>{
 const db={state:JSON.stringify({plan:[{river:'Vltava',from:'Domov',to:'Cíl',stops:[]}]})}
 const {el,click}=launch(db,true)
 await new Promise(resolve=>setImmediate(resolve))
 assert.match(el('main').innerHTML,/Domov/)
 click('nav-map')
 assert.match(el('main').innerHTML,/Vltava · jih/)
 assert.doesNotMatch(el('main').innerHTML,/a-canvas/)
})
test('Feedback inside a dialog has its own area, leaving form controls uncovered', async()=>{
 const {el,click}=launch({})
 await new Promise(resolve=>setImmediate(resolve))
 click('settings');click('sample')
 assert.match(el('sheetStatus').textContent||'',/Zkušební/)
 click('close')
 assert.equal(el('sheetStatus').hidden,true)
})
test('Losing GPS removes the accuracy in the active screen and never saves coordinates',async()=>{
 const db={}
 const {el,click,c}=launch(db)
 await new Promise(resolve=>setImmediate(resolve))
 click('nav-water')
 let requested=false
 c.Device.locate=v=>{requested=v}
 click('gps');assert.equal(requested,false)
 click('run');click('gps');assert.equal(requested,true)
 c.onDevice('waiting')
 c.onDevice('position',48.12345,14.23456,11,Date.now())
 assert.match(el('main').innerHTML,/±11 m/)
 click('lock');click('next')
 c.onDevice('invalid')
 assert.doesNotMatch(el('main').innerHTML,/±11 m/)
 assert.match(el('main').innerHTML,/Poloha nedostupná/)
 click('stop')
 assert.equal(requested,false)
 assert.equal(JSON.parse(db.state).running,0)
 assert.doesNotMatch(db.state,/48\.12345|14\.23456/)
})
test('Preparation checklist keeps unverified camp and specific train unavailable',async()=>{
 const {el,click}=launch({})
 await new Promise(resolve=>setImmediate(resolve))
 click('checklist')
 assert.match(el('sheet').innerHTML,/Provoz kempu i konkrétní dopravní spoj jsou nedostupné/)
})
test('A tiny nonzero flow must stay nonzero in the map list, just as on the detail card',async()=>{
 const {el,click}=launch({[id]:JSON.stringify({raw:{objList:[{objID:id,tsList:[
   {tsConID:'Q',unit:'M3_S',tsData:[{value:0.004,dt:now,affected:0}]}
 ]}]},received:Date.now()})})
 await new Promise(resolve=>setImmediate(resolve))
 click('nav-map');click('m-filter-Q')
 assert.match(el('main').innerHTML,/0,004 m³\/s/)
})
test('Allow undo after deleting the last stage, even after restart',async()=>{
 const {el}=launch({state:JSON.stringify({plan:[],planUndo:[{river:'Vltava',from:'A',to:'B',stops:[]}]})})
 await new Promise(resolve=>setImmediate(resolve))
 assert.match(el('main').innerHTML,/p-undo/)
})
test('A new Ohře plan must not inherit the Vltava card from the previous selection',async()=>{
 const {el,click}=launch({state:JSON.stringify({plan:[{river:'Ohře',from:'A',to:'B',stops:[]}],river:'Vltava',station:id})})
 await new Promise(resolve=>setImmediate(resolve))
 assert.doesNotMatch(el('main').innerHTML,/Výběr/)
 assert.match(el('main').innerHTML,/Vybrat stanici/)
 click('nav-map')
 assert.match(el('main').innerHTML,/data-action="m-area-ohre" aria-pressed="true"/)
})
test('Switching rivers does not silently retain a station on the other river',async()=>{
 const {el}=launch({state:JSON.stringify({plan:[],river:'Ohře',station:id})})
 await new Promise(resolve=>setImmediate(resolve))
 assert.doesNotMatch(el('main').innerHTML,/Výběr/)
})
test('Cold offline start uses persisted station data and its measurement time, not fetch time',async()=>{
 const db={[id]:JSON.stringify({raw,received:Date.now()})}
 const {el}=launch(db)
 await new Promise(resolve=>setImmediate(resolve))
 assert.match(el('main').innerHTML,/Staré měření/)
 assert.match(el('main').innerHTML,/12 <small>cm/)
 assert.match(el('head').innerHTML,/Offline/)
})
test('Keep legitimate prior session data even if a cached JSON packet is broken',async()=>{
 const {el}=launch({[id]:'{',state:JSON.stringify({station:id,plan:[{river:'Vltava',from:'Odkud',to:'Kam',stops:[]}]})})
 await new Promise(resolve=>setImmediate(resolve))
 assert.match(el('main').innerHTML,/Odkud/)
 assert.match(el('main').innerHTML,/Nedostupné/)
})
