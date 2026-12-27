const {test}=require('node:test')
const assert=require('node:assert/strict')
const atlas=require('../app/assets/atlas.js')
const s={id:'w-test',name:'Jez <A>',kind:'weir',section:7,km:0,kmType:'Evidence A',source:'Úřad',license:'CC BY 4.0',
  confidence:'Záznam',accuracy:'Bez polohy',date:'2026-12-27',url:'https://example.org/a',note:'Text & poznámka',lat:null,lon:null}
const esc=s=>String(s).replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('& ','&amp; ')
test('Map clusters preserve every record at its real position and separate on zoom',()=>{
 const pts=[{x:10,y:15,id:'a'},{x:10,y:15,id:'b'},{x:38,y:15,id:'c'},{x:100,y:30,id:'d'}]
 const m=atlas.cluster(pts,p=>p,120,70)
 assert.deepEqual(m.map(g=>g.rows.length),[3,1])
 assert.equal(m[0].x,10)
 assert.deepEqual(atlas.cluster(pts,p=>({x:p.x*2,y:p.y}),240,70).map(g=>g.rows.length),[2,1,1])
})
test('Stationing view keeps the current AOPK dataset separate from archives and gauges',()=>{
 const a={...s,id:'w-135-1',kmType:'Pasport AOPK · RICNI_KM',km:2.5}
 const b={...a,id:'w-135-2',km:51.62}
 assert.deepEqual(atlas.filter([a,s,b,{...b,id:'w-117-13',kmType:'Archiv'}],0,'km','',{},{}),[b,a])
})
test('Section context is visible on the obstacle card but does not change it into a warning',()=>{
 const warning={...s,id:'p-027',kind:'warning',name:'Zpráva HZS',section:7}
 const html=atlas.detail({...ctx,atlas:{...ctx.atlas,rows:[s,warning]}},s)
 assert.match(html,/Zpráva HZS/)
 assert.match(html,/a-warn-p-027/)
 assert.doesNotMatch(atlas.detail({...ctx,atlas:{...ctx.atlas,rows:[s,warning]}},{...s,section:8}),/Zpráva HZS/)
})
test('Unlocated rows remain in search results but never enter marker clusters',()=>{
 const rows=[s,{...s,lat:50.1,lon:12.3}]
 assert.equal(atlas.cluster(rows.filter(atlas.located),()=>({x:12,y:14}),100,100)[0].rows.length,1)
})
const ctx={esc,state:{},stations:[],geo:{lines:[]},atlas:{rows:[s],photos:{},plans:{},parts:[]},osm:{rows:[],plans:{},lines:[]},links:[s.url]}
test('Unlocated facts cannot be pinned, a real river km zero remains visible with provenance',()=>{
 assert.equal(atlas.located(s),false)
 assert.equal(atlas.located({...s,lat:50.1,lon:null}),false)
 assert.equal(atlas.located({...s,lat:50.1,lon:12.33}),true)
 assert.match(atlas.mark(s),/0.*Evidence A/)
 assert.match(atlas.mark({...s,km:null}),/Nedostupná/)
})
test('Missing plans and photos are explicit. Source links are restricted to the manifest',()=>{
 const html=atlas.detail(ctx,s)
 assert.match(html,/Půdorys · nedostupný/)
 assert.match(html,/Fotografie · nedostupná/)
 assert.doesNotMatch(html,/<img|<canvas|<A>/)
 assert.match(html,/Jez &lt;A&gt;/)
 assert.match(html,/source-ohre-0/)
 assert.doesNotMatch(atlas.detail(ctx,{...s,url:'javascript:alert(1)'}),/javascript:|source-ohre-/)
})
test('A dated historical image cannot be mistaken for present conditions',()=>{
 const photo={file:'p123.jpg',date:'2017-01-03',label:'Voda',author:'Autor',license:'CC BY 4.0',url:s.url,terms:s.url}
 const html=atlas.detail({...ctx,atlas:{...ctx.atlas,photos:{[s.id]:photo}}},s)
 assert.match(html,/Archivní/);assert.match(html,/2017-01-03/);assert.match(html,/Autor/)
 assert.match(html,/p123.jpg/);assert.match(html,/současný stav/)
})
test('OSM stays separate with object URL, attribution and no invented chainage',()=>{
 const osm={snapshot:'2026-12-26T21:21:21Z',rows:[{id:'w123',section:1,kind:'bridge',lat:50,lon:12,name:'',method:'cross'}]}
 const [a]=atlas.osmRows(osm)
 assert.equal(a.url,'https://www.openstreetmap.org/way/123')
 assert.equal(a.km,null);assert.match(a.license,/ODbL/);assert.match(a.source,/OpenStreetMap/)
 assert.match(a.accuracy,/Průsečík/)
})
test('Filters search diacritics, distinguish sections, keep empty counts and unavailable location',()=>{
 const x=[s,{...s,section:8,name:'Přívoz',kind:'transport'}]
 assert.deepEqual(atlas.filter(x,8,'','privoz',{},{}),[x[1]])
 assert.deepEqual(atlas.filter(x,7,'weir','',{},{}),[s])
 assert.equal(atlas.filter(x,0,'photo','',{},{}).length,0)
 assert.deepEqual(atlas.filter(x,7,'plan','',{[s.id]:{}},{}),[s])
})
test('A kilometer query does not search ID numbers and accepts decimal points and commas',()=>{
 const rows=[{...s,km:25.95},{...s,id:'w-135-5',km:null},{...s,km:135.25}]
 for(const q of ['km 25.95','25,95','25.950'])assert.deepEqual(atlas.filter(rows,0,'',q,{},{}),[rows[0]])
 assert.deepEqual(atlas.filter(rows,0,'','135',{},{}),[rows[2]])
 assert.deepEqual(atlas.filter(rows,0,'','w-135-5',{},{}),[rows[1]])
})
test('Plan scale uses the metric projection and no imaginary continuation between lines',()=>{
 const f=atlas.projection([{lat:50,lon:12},{lat:50.01,lon:12.01}],320,240)
 assert.ok(f.point({lat:50,lon:12}).y>f.point({lat:50.01,lon:12}).y)
 assert.ok(f.ppm>0 && Number.isFinite(f.ppm))
})
