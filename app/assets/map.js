(function(){
 'use strict'
 const region=(rows,key)=>rows.filter(s=>key==='ohre'?s.river==='Ohře':s.river==='Vltava'&&(key==='jih'?s.lat<49.6:s.lat>=49.6))
 const measured=(rows,key,get)=>key?rows.filter(s=>get(s)[key]):rows
 function paths(lines,river,project) {
   return lines.filter(l=>l.river===river).map(l=>l.points.map(([lon,lat])=>project({lon,lat})))
 }
 let live=false
 let zoom=1, panX=0,panY=0,key='jih',metric='', repaint=()=>{}
 function change(action) {
   if(action==='m-area-ohre')live=false
   if(action==='m-live')live=true
   if(action==='m-plus')zoom=Math.min(32,zoom*1.6)
   else if(action==='m-minus')zoom=Math.max(1,zoom/1.6)
   else if(action.startsWith('m-filter-'))metric=action.slice(9)
   else {
     if(action.startsWith('m-area-')) key=action.slice(7)
     panX=panY=0;zoom=1
   }
   if(zoom===1)panX=panY=0
 }
 function focus(river,station){
   const area=river==='Ohře'?'ohre':station?(station.lat<49.6?'jih':'sever'):key==='ohre'?'jih':key
   if(area!==key){change('m-area-'+area);metric=''}
 }
 const val=s=>s?Water.formatValue(s.value):'—'
 function inAtlas(ctx){return key==='ohre'&&!live&&!!ctx.atlas}
 function render(ctx) {
   const {stations,esc,icon,state}=ctx
   const rows=region(stations,key)
   const read=s=>Hydro.read(ctx.raw[s.id],s.id)
   const list=measured(rows,metric,read)
   const selector=(prefix,id,label,selected)=>`<button class="chip${selected?' active':''}" data-action="m-${prefix}-${id}" aria-pressed="${selected}">${label}</button>`
   return `<section class="stack"><div class="row between"><h1>Mapa</h1>
   <button class="ghost" data-action="sources">${icon('info')} Zdroje</button></div>
   <div class="chips areas">${[['jih','Vltava · jih'],['sever','Vltava · sever'],['ohre','Ohře']].map(([k,t])=>selector('area',k,t,k===key)).join('')}</div>
   ${inAtlas(ctx)?Atlas.render(ctx)+'</section>':(key==='ohre'&&ctx.atlas?'<button class="secondary" data-action="m-area-ohre">Zpět na místa Ohře</button>':'')+`<div id="geo"><canvas id="rivers" role="img" aria-label="Osy toků a číslované profily. Stejná místa jsou v seznamu níže."></canvas>
    <div class="zoom"><button data-action="m-plus" aria-label="Přiblížit">+</button><button data-action="m-minus" aria-label="Oddálit">−</button><button data-action="m-home" aria-label="Celá oblast">${icon('compass')}</button></div>
    <span class="north">↑ S</span><button data-action="sources" class="attrib">ČÚZK, ${esc(ctx.geo.year)} · ČHMÚ · CC BY 4.0</button>
   </div>
   <small class="muted">Výřezy toků s mezerami. Čísla odkazují na seznam stanic, neurčují pořadí plavby.</small>
   <div class="chips">${[['','Vše'],['H','Stav'],['Q','Průtok'],['TH','Teplota']].map(([k,t])=>selector('filter',k,t,k===metric)).join('')}</div>
   <div class="card maplist"><h3>Stanice · ${list.length}</h3>
   ${list.map(s=>{
     const x=read(s)[metric||'H']
     const time=x?new Date(x.time).toLocaleString('cs-CZ',{timeZone:'Europe/Prague',day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'}):''
     return `<button data-action="station-${s.id}" class="station"><span class="badge ${s.id===state.station?'chosen':''}">${rows.indexOf(s)+1}</span><span class="grow">${esc(s.name)}<small>${x?(x.stale?'Staré · ':'')+(x.affected?'Ovlivněné · ':'')+time:'Nedostupné'}</small></span><b>${x?val(x)+' '+({Q:'m³/s',TH:'°C'}[metric]||'cm'):'—'}</b>${icon('arrow')}</button>`
   }).join('') || '<p>Pro tento filtr nejsou dostupná měření.</p>'}</div></section>`}`
 }
 function mount(ctx) {
   if(inAtlas(ctx))return Atlas.mount(ctx)
   const c=document.getElementById('rivers')
   if(!c)return
   const rows=region(ctx.stations,key), active=measured(rows,metric,s=>Hydro.read(ctx.raw[s.id],s.id))
   if(!rows.length)return
   let hit=[],down=null
   repaint=()=>{
     if(!c.isConnected)return
     const w=c.clientWidth,h=c.clientHeight, dpr=Math.min(devicePixelRatio,3)
     c.width=w*dpr;c.height=h*dpr
     const g=c.getContext('2d');g.scale(dpr,dpr)
     const base=Core.projector(rows,w-42,h-20)
     const project=p=>{const a=base(p);return {x:(a.x-(w-42)/2)*zoom+(w-42)/2+panX,y:(a.y-(h-20)/2)*zoom+(h-20)/2+panY}}
     g.lineJoin='round';g.lineCap='round';g.strokeStyle=ctx.state.dark?'#71DAD6':'#2897AD';g.lineWidth=2.6
     for(const pts of paths(ctx.geo.lines,rows[0].river,project)){
       g.beginPath()
       pts.forEach(({x,y},i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()
     }
     hit=[]
     for(const s of active){
       const {x,y}=project(s), n=rows.indexOf(s)+1
       if(x<-15||x>w+15||y<-15||y>h+15)continue
       let px=x,py=y
       for(let j=0;j<20&&hit.some(p=>Math.hypot(px-p.x,py-p.y)<30);j++){
         const angle=j*2.4, radius=30+Math.floor(j/6)*18
         px=Math.max(15,Math.min(w-50,x+radius*Math.cos(angle)))
         py=Math.max(15,Math.min(h-25,y+radius*Math.sin(angle)))
       }
       const color=s.id===ctx.state.station?'#A34521':'#075D60'
       g.strokeStyle=color;g.lineWidth=1.5;g.beginPath();g.moveTo(x,y);g.lineTo(px,py);g.stroke()
       g.fillStyle=color;g.beginPath();g.arc(x,y,3,0,Math.PI*2);g.fill()
       g.beginPath();g.arc(px,py,13,0,Math.PI*2);g.fill()
       g.lineWidth=2;g.strokeStyle='#fff';g.stroke();g.fillStyle='white';g.font='bold 14px sans-serif';g.textAlign='center';g.fillText(n,px,py+5)
       hit.push({x:px,y:py,id:s.id})
     }
   }
   repaint()
   c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);down={x:e.clientX,y:e.clientY,dx:panX,dy:panY}}
   c.onpointermove=e=>{if(!down||zoom===1)return
     panX=Math.max(-zoom*c.clientWidth/2,Math.min(zoom*c.clientWidth/2,down.dx+e.clientX-down.x))
     panY=Math.max(-zoom*c.clientHeight/2,Math.min(zoom*c.clientHeight/2,down.dy+e.clientY-down.y))
     repaint()
   }
   c.onpointercancel=()=>{down=null}
   c.onpointerup=e=>{
     const tap=down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<8;down=null
     if(!tap)return
     const box=c.getBoundingClientRect()
     const point=hit.find(p=>Math.hypot(e.clientX-box.left-p.x,e.clientY-box.top-p.y)<17)
     if(point)ctx.station(point.id)
   }
 }
 const api={inAtlas,region,measured,paths,render,mount,change,focus}
 if(typeof module==='object')module.exports=api
 else {window.PilotMap=api;window.addEventListener('resize',()=>repaint())}
})()
