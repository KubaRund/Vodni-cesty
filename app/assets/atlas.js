(function(){
 'use strict'
 const labels={
    source:'Pramen',mouth:'Ústí',tributary:'Přítoky a soutoky',dam:'Hráze',weir:'Jezy a stupně',
    barrier:'Hráz nebo jez',bridge:'Mosty',gauge:'Vodoměry',launch:'Nástupy',exit:'Výstupy',
    slipway:'Lodní rampy',portage:'Přenášení',camp:'Kempy',food:'Občerstvení',shop:'Obchody',
    rail:'Železnice',bus:'Autobusové zastávky',transport:'Doprava',access:'Přístup',
    restriction:'Omezení',warning:'Upozornění',place:'Místa',other:'Další body'}
 const titles={...labels,bridge:'Most',camp:'Kemp',food:'Občerstvení',shop:'Obchod',dam:'Hráz',
   weir:'Jez nebo stupeň',bus:'Autobusová zastávka',rail:'Železniční stanice',place:'Místo',
   exit:'Výstup',launch:'Nástup',slipway:'Rampa',gauge:'Vodoměr',tributary:'Soutok',other:'Záznam'}
 const accuracy={node:'Bod v OSM',end:'Koncový uzel toku na ose Ohře',cross:'Průsečík linií v OSM',
   vertex:'Vrchol hranice areálu nejblíže ose, nikoli vchod',edge:'První průsečík s hranicí objektu'}
 const located=r=>Number.isFinite(r.lat)&&Number.isFinite(r.lon)&&r.lat>=49.9&&r.lat<=50.7&&r.lon>=11.7&&r.lon<=14.3
 const km=n=>String(n).replace('.',',')
 const mark=r=>Number.isFinite(r.km)?'Ř. km '+km(r.km)+' · '+r.kmType:'Kilometráž · Nedostupná'
 const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
 const label=r=>titles[r.kind]||'Místo'
 function osmRows(osm){
   return osm.rows.filter(r=>/^[nw]\d+$/.test(r.id)).map(r=>({...r,
     name:r.name||label(r)+' · OSM '+r.id.slice(1),km:null,kmType:'Nedostupná',
     date:osm.snapshot.slice(0,10),source:'© OpenStreetMap contributors',license:'ODbL 1.0',
     url:'https://www.openstreetmap.org/'+(r.id[0]==='n'?'node':'way')+'/'+r.id.slice(1),
     accuracy:(accuracy[r.method]||'Bez polohy')+'. Přesnost v metrech není doložena.',
     confidence:'Komunitní evidence · bez místního ověření',
     note:'Značka OSM · '+r.tag+'. '+(r.access?'Omezení přístupu v OSM · '+r.access+'. ':'')+
       (r.kind==='bus'||r.kind==='rail'?'Konkrétní spoj ani přístup od řeky nejsou ověřené.':
        r.kind==='camp'||r.kind==='shop'||r.kind==='food'?'Otevírací doba, sezóna a možnost přístupu od vody jsou neznámé.':
        'Poloha na mapě nepotvrzuje použitelnost místa pro plavbu, vstup ani výstup.')}))
 }
 function filter(rows,section,kind,query,plans,photos){
   const q=norm(query)
   const number=/^(?:km\s*)?(\d+)(?:[,.](\d+))?$/.exec(q)
   const match=r=>number?Number.isFinite(r.km)&&(number[2]?
     r.km===Number(number[1]+'.'+number[2]):Math.floor(r.km)===Number(number[1])):
     !q||norm([r.name,r.source,r.note,r.id].join(' ')).includes(q)
   if(kind==='km')return rows.filter(r=>(!section||r.section===section)&&match(r)&&
     r.id.startsWith('w-135-')&&Number.isFinite(r.km)).sort((a,b)=>b.km-a.km)
   return rows.filter(r=>(!section||r.section===section)&&(!kind||
     (kind==='photo'?photos[r.id]:kind==='plan'?plans[r.planId||r.id]:
      kind==='alerts'?['restriction','warning'].includes(r.kind):kind===r.kind))&&
     match(r))
 }
 function projection(points,w,h,focus=null,limit=0){
   const xs=points.map(p=>p.lon),ys=points.map(p=>p.lat)
   const left=Math.min(...xs),right=Math.max(...xs),low=Math.min(...ys),high=Math.max(...ys)
   const cx=focus?focus.lon:(left+right)/2,cy=focus?focus.lat:(low+high)/2
   const x=111320*Math.cos(cy*Math.PI/180),y=111200
   const span=Math.max(55,(right-left)*x,(high-low)*y)
   const ppm=focus?Math.min(w,h)*.79/Math.min(limit||Infinity,span):
       Math.min((w-52)/Math.max(145,(right-left)*x),(h-48)/Math.max(145,(high-low)*y))
   return {ppm,point:p=>({x:w/2+(p.lon-cx)*x*ppm,y:h/2-(p.lat-cy)*y*ppm})}
 }
 const button=(a,t,cls='secondary')=>'<button type="button" class="'+cls+'" data-action="'+a+'">'+t+'</button>'
 function link(ctx,url,text){
    const i=ctx.links.indexOf(url)
    return i<0?'':button('source-ohre-'+i,ctx.esc(text)+' ↗','linkOut')
 }
 function detail(ctx,r){
    const e=ctx.esc, osm=!!r.method, geom=r.geometry||r
    const plan=(osm?ctx.osm:ctx.atlas).plans[r.planId||r.id]
    const pic=ctx.atlas.photos[r.id]
    const scale=plan&&plan.feature&&plan.feature.length&&(osm||plan.river?.length)
    const info=ctx.atlas.parts[r.section-1]||''
    const warnings=ctx.atlas.rows.filter(a=>a.section===r.section&&['restriction','warning'].includes(a.kind)&&a.id!==r.id)
    const station=r.stationId&&ctx.stations.some(s=>s.id===r.stationId)
    return `<div class="stack atlas-detail">
     <div><div class="eyebrow">${e(label(r))} · ${e(info)}</div><h2>${e(r.name)}</h2></div>
     <div class="card stack"><b>${e(mark(r))}</b><p>${e(r.note)}</p>
     ${r.kmUrl?link(ctx,r.kmUrl,'Kilometráž správce'):''}
     ${station?button('station-'+r.stationId,'Měření ČHMÚ'):''}</div>
     <div class="warn">${r.section===2?'V rezervaci Egertal bei Neuhaus platí zákaz plavby. ':''}${['weir','dam','barrier'].includes(r.kind)?'Migrační prostupnost pro živočichy nevypovídá o průjezdu lodi. ':''}Sjízdnost, přístup, přenášení i aktuální provoz ověř zvlášť. Kilometráž neudává zbývající délku plavby.</div>
     ${warnings.length&&!['warning','restriction'].includes(r.kind)?
       '<div class="nearby"><small>V tomto úseku</small>'+warnings.map(a=>button('a-warn-'+a.id,e(a.name),'linkOut')).join('')+'</div>':''}
     ${scale?`<details class="fold"><summary>Půdorys místa · offline</summary>
       <canvas id="ground" aria-label="Půdorys z doložené geometrie, sever nahoře"></canvas>
       <p class="mapkey"><b>▬</b> Prvek &nbsp; <strong>▬</strong> Osa toku${plan.banks?.length?' · Břehy podle podkladu':''}</p>
       <small>Sever nahoře · orientační měřítko. Výřez může končit uvnitř objektu. Linie neukazují dnešní stav vody, cestu přes jez ani bezpečný průjezd.</small>
       <small>${e(plan.source||r.source)} · ${e(plan.license||r.license)} · ${e(plan.date||r.date)}<br>${e(plan.ref||r.id)}</small>
       ${link(ctx,plan.url||r.url,'Zdroj půdorysu')}</details>`:'<small>Půdorys · nedostupný</small>'}
     ${pic?`<details class="fold"><summary>Fotografie · ${e(pic.date)}</summary>
       <div class="warn">Archivní snímek ze dne ${e(pic.date)}. Neprokazuje současný stav ani sjízdnost.</div>
       <img loading="lazy" src="${e(pic.file)}" alt="${e(pic.label)}"><b>${e(pic.label)}</b>
       <small>${e(pic.author)} · ${e(pic.license)} · Wikimedia Commons, zmenšený náhled<br>${e(pic.original||'')}</small>
       ${link(ctx,pic.url,'Originál a autor')}${link(ctx,pic.terms,'Licence snímku')}</details>`:'<small>Fotografie · nedostupná</small>'}
     <div class="card stack"><h3>Poloha a původ</h3>
       <p>${located(r)?r.lat.toFixed(5)+'° N · '+r.lon.toFixed(5)+'° E':'Poloha nedostupná'}<br>${e(r.accuracy)}</p>
       <p>${e(r.confidence)}</p><small>${e(r.source)} · ${e(r.license)}<br>Podklad k ${e(r.date)}</small>
       ${link(ctx,r.url,'Otevřít zdroj')}${osm?link(ctx,ctx.osm.terms,'Licence ODbL 1.0'):''}
       ${r.geometry?`<small>Spárovaný podklad ČÚZK · ${e(geom.name)}. ${e(geom.note)} ${e(geom.accuracy)} ${e(geom.license)}, ${e(geom.date)}.</small>${link(ctx,geom.url,'Zdroj geometrie')}`:''}
     </div>
     ${located(r)?button('a-locate-'+r.id,'Přiblížit na mapě'):''}
     ${button('sources','Zdroje a podmínky','ghost')}
     </div>`
 }
 let layer='official',section=0,kind='',query='',page=0,focus=null,pins=[],rows=[],repaint=()=>{}
 const size=20
 const source=ctx=>layer==='osm'?ctx.osm:ctx.atlas
 const current=ctx=>layer==='osm'?ctx.osmRows:ctx.atlas.rows
 const pageLabel=p=>String(p).padStart(2,'0')
 function render(ctx){
    const e=ctx.esc,os=layer==='osm',cat=source(ctx)
    const opt=(v,s,t)=>`<option value="${v}" ${v===s?'selected':''}>${e(t)}</option>`
    rows=filter(current(ctx),section,kind,query,cat.plans,ctx.atlas.photos)
    if(page*size>=rows.length)page=0
    const pageRows=rows.slice(page*size,(page+1)*size)
    pins=rows.filter(located)
    const count=current(ctx).filter(r=>!section||r.section===section)
    const options=Object.entries(labels).filter(([id])=>count.some(r=>r.kind===id)||kind===id)
    const alerts=ctx.atlas.rows.filter(r=>(!section||section===r.section)&&['restriction','warning'].includes(r.kind))
    const select=ctx.atlas.parts.map((t,i)=>opt(i+1,section,pageLabel(i+1)+' · '+t)).join('')
    const tip=os?'OSM · samostatné komunitní záznamy. Část bodů se překrývá s úředními daty.':
      section&&section<=2?'Německá mapa je ve vrstvě OSM.':'ČÚZK · česká část s mezerami. Německý tok najdeš v OSM.'
    return `<div class="stack atlas">
     <div class="between"><h2>Ohře · Eger</h2>${button('a-alerts','Omezení · '+alerts.length,'hot')}</div>
     <select id="a-part" aria-label="Úsek řeky">${opt(0,section,'Od pramene po Labe · 16 úseků')}${select}</select>
     ${section===2?'<div class="warn">Egertal bei Neuhaus · v rezervaci zákaz plavby. Otevři Omezení.</div>':''}
     <div class="choice">${button('a-official','Evidence a místa',os?'':'picked')}${button('a-osm','OSM',os?'picked':'')}${button('a-live','Měření')}</div>
     <div id="geo" class="atlasMap"><canvas id="a-canvas" role="img" aria-label="Poloha nalezených míst. Čísla udávají počet záznamů ve skupině."></canvas>
       <div class="zoom">${button('a-in','+','')}${button('a-out','−','')}${button('a-home',ctx.icon('compass'),'')}</div>
       <span class="north">↑ S</span>${button('sources',os?'© OpenStreetMap contributors · ODbL':'ČÚZK · AOPK ČR · ČHMÚ · CC BY 4.0','attrib')}
     </div>
     ${section===3?'<small>Hranice · společný tok Eger / Ohře od Hammermühle po soutok s Reslavou (Röslau). Pokračování vede po Ohři. Viz zdroj WWA Hof.</small>':''}
     <small>${tip} Číslo je počet blízkých bodů. Klepnutím otevřeš výběr.</small>
     <div class="a-query"><input id="a-query" aria-label="Hledat název nebo km" placeholder="Název, obec nebo km" value="${e(query)}" maxlength="100">
     ${button('a-find','Hledat','primary')}</div>
     <div class="a-query"><select id="a-kind" aria-label="Typ míst">${opt('',kind,'Všechny druhy')}${!os?opt('km',kind,'Kilometráž · pasport AOPK'):''}${opt('plan',kind,'S půdorysem')}${!os?opt('photo',kind,'S fotografií'):''}
     ${options.map(([id,n])=>opt(id,kind,n+' · '+count.filter(r=>r.kind===id).length)).join('')}</select>
     ${button('a-reset','Zrušit','ghost')}</div>
     ${kind==='km'?'<small>Pasport AOPK · sestupně podle zdrojového km. Pokrytí má mezery. Kilometry správce a měřicích profilů nejsou součástí tohoto řazení.</small>':''}
     <div class="a-pages"><b>Nalezeno · ${rows.length}</b>
     ${rows.length>size?button('a-prev','‹','secondary')+'<span>'+(page+1)+' / '+Math.ceil(rows.length/size)+'</span>'+button('a-next','›','secondary'):''}</div>
     <div class="card maplist">${pageRows.map((r,i)=>{
       const plan=cat.plans[r.planId||r.id],img=ctx.atlas.photos[r.id]
       return button('a-detail-'+r.id,`<span class="badge">${located(r)?ctx.icon('pin'):'–'}</span>
        <span class="grow">${e(r.name)}<small>${pageLabel(r.section)} · ${e(label(r))}${r.km!=null?' · '+e(mark(r)):''}
        ${plan?' · Půdorys':''}${img?' · Foto':''}${located(r)?'':' · Bez polohy'}</small></span>${ctx.icon('arrow')}`,'station')
      }).join('')||'<p class="muted">Žádný záznam pro tuto volbu. Zkus jinou vrstvu nebo filtr.</p>'}</div>
      <small>Úseky jsou orientační. Chybějící záznam nepotvrzuje volný průjezd. Říční km různých zdrojů se liší.</small>
     </div>`
 }
 let zoom=1,dx=0,dy=0
 function reset(){zoom=1;dx=0;dy=0;focus=null}
 function lines(ctx,os,part){
   if(os)return part?[ctx.osm.lines[part-1]]:ctx.osm.lines
   const all=ctx.geo.lines.filter(l=>l.river==='Ohře')
   const info=ctx.atlas.sections.find(s=>s.section===part)
   return (info?all.slice(info.first,info.first+info.count):part?[]:all).map(l=>l.points)
 }
 function surface(c){
   const w=c.clientWidth,h=c.clientHeight,d=Math.min(devicePixelRatio,3)
   c.width=w*d;c.height=h*d
   const g=c.getContext('2d');g.scale(d,d)
   g.lineJoin='round';g.lineCap='round'
   return {g,w,h}
 }
 function trace(g,path,project,color,width){
   g.strokeStyle=color;g.lineWidth=width
   for(const line of path){
     g.beginPath()
     for(let i=0;i<line.length;i++){
       const p=project({lon:line[i][0],lat:line[i][1]})
       if(i)g.lineTo(p.x,p.y);else g.moveTo(p.x,p.y)
     }
     g.stroke()
   }
 }
 function drawGround(ctx,r){
   const c=document.getElementById('ground')
   if(!c)return
   const paint=()=>{
     if(!c.clientWidth)return
     const {g,w,h}=surface(c),plan=(r.method?ctx.osm:ctx.atlas).plans[r.planId||r.id]
     const center=r.geometry||r
     const points=plan.feature.flat().map(([lon,lat])=>({lon,lat}))
     const f=projection(points,w,h,center,r.kind==='dam'?550:270)
     const ink=ctx.state.dark?'#d3faf5':'#123c48'
     trace(g,plan.banks||[],f.point,ctx.state.dark?'#6a9c92':'#78aaa1',1.25)
     trace(g,r.method?ctx.osm.lines:(plan.river||[]),f.point,ctx.state.dark?'#62cbe9':'#00789c',3)
     trace(g,plan.feature,f.point,ctx.state.dark?'#ffc487':'#ad421d',4)
     g.fillStyle=ink;g.strokeStyle=ink;g.lineWidth=2;g.font='bold 12px sans-serif'
     g.fillText('S ↑',12,20)
     const dist=[1,2,5,10,20,50,100,200,500].filter(d=>d*f.ppm<w*.31).pop()||1
     g.beginPath();g.moveTo(12,h-21);g.lineTo(12,h-15);g.lineTo(12+dist*f.ppm,h-15)
     g.lineTo(12+dist*f.ppm,h-21);g.stroke();g.fillText(dist+' m',12,h-26)
   }
   c.parentElement.addEventListener('toggle',paint)
   if(typeof ResizeObserver!=='undefined')new ResizeObserver(paint).observe(c)
 }
 function open(ctx,r){
   if(!r)return
   ctx.sheet('Místo na Ohři',detail(ctx,r),'place')
   drawGround(ctx,r)
 }
 function cluster(points,project,w,h){
   const groups=[]
   for(const r of points){
     const {x,y}=project(r)
     if(x<-5||x>w+5||y<-5||y>h+5)continue
     const nearest=groups.find(g=>(x-g.x)**2+(y-g.y)**2<32**2)
     if(nearest)nearest.rows.push(r)
     else groups.push({x,y,rows:[r]})
   }
   return groups
 }
 function mount(ctx){
   const c=document.getElementById('a-canvas')
   if(!c)return
   const os=layer==='osm',path=lines(ctx,os,section)
   const bases=query&&pins.length?pins:path.flat().map(([lon,lat])=>({lon,lat})).concat(pins)
   let hit=[],down=null
   repaint=()=>{
     if(!c.isConnected)return
     const {g,w,h}=surface(c)
     if(!bases.length){
       g.fillStyle=ctx.state.dark?'#cee':'#234544';g.font='bold 14px sans-serif'
       g.fillText('Bez ověřené polohy v této vrstvě',12,h/2)
       return
     }
     const center=focus||(query&&pins.length===1?pins[0]:null)
     const f=projection(bases,w-46,h-26,center,center?600:0)
     const project=p=>{const a=f.point(p)
       return {x:(a.x-(w-46)/2)*zoom+(w-46)/2+dx,y:(a.y-(h-26)/2)*zoom+(h-26)/2+dy}}
     trace(g,path,project,ctx.state.dark?'#75dad7':'#208aa6',2.8)
     hit=cluster(focus?[focus,...pins.filter(p=>p.id!==focus.id)]:pins,project,w,h)
     for(const {x,y,rows:group} of hit){
       const n=group.length,chosen=group.includes(focus)
       g.beginPath();g.arc(x,y,n>1?14:chosen?11:8,0,Math.PI*2);g.fillStyle=chosen?'#ae4015':'#06595e';g.fill()
       g.strokeStyle='white';g.lineWidth=1.8;g.stroke()
       if(n>1){
         g.fillStyle='white';g.textAlign='center';g.font='bold 12px sans-serif';g.fillText(n,x,y+4)
       }
     }
   }
   repaint()
   c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);down={x:e.clientX,y:e.clientY,a:dx,b:dy}}
   c.onpointermove=e=>{if(!down||(!focus&&zoom===1))return
     dx=down.a+e.clientX-down.x;dy=down.b+e.clientY-down.y;repaint()}
   let tap=false
   c.onpointercancel=()=>{down=null;tap=false}
   c.onpointerup=e=>{
     tap=!!down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<9;down=null
   }
   // Opening a sheet on pointerup would send the synthesized click to a new row.
   c.onclick=e=>{
     if(!tap)return
     tap=false
     const b=c.getBoundingClientRect()
     const p=hit.find(p=>Math.hypot(p.x-e.clientX+b.left,p.y-e.clientY+b.top)<17)
     if(!p)return
     if(p.rows.length===1)return open(ctx,p.rows[0])
     ctx.sheet('Místa ve skupině · '+p.rows.length,'<div class="stack">'+
       p.rows.map(r=>button('a-detail-'+r.id,ctx.esc(r.name)+' · '+ctx.esc(label(r)),'station')).join('')+'</div>','place')
   }
   const part=document.getElementById('a-part'),typ=document.getElementById('a-kind')
   const field=document.getElementById('a-query')
   part.onchange=()=>{section=Number(part.value);page=0;reset();ctx.render()}
   typ.onchange=()=>{kind=typ.value;page=0;reset();ctx.render()}
   field.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();click(ctx,'a-find')}}
 }
 function click(ctx,a){
   if(a.startsWith('a-detail-'))return open(ctx,current(ctx).find(r=>r.id===a.slice(9)))
   if(a.startsWith('a-warn-'))return open(ctx,ctx.atlas.rows.find(r=>r.id===a.slice(7)))
   if(a==='a-alerts'){
     const x=ctx.atlas.rows.filter(r=>(!section||r.section===section)&&['restriction','warning'].includes(r.kind))
     return ctx.sheet('Omezení a upozornění',`<div class="stack"><div class="warn">Výběr nemusí být úplný. Chybějící záznam neznamená povolení plavby. Ověř originál, místní značení a aktuální pokyny.</div>
       ${x.map(r=>button('a-warn-'+r.id,ctx.esc(r.name)+' · '+pageLabel(r.section))).join('')||'<p>Pro tento výběr nemáme doložené upozornění.</p>'}</div>`)
   }
   if(a==='a-in'||a==='a-out'){
     const old=zoom;zoom=Math.max(1,Math.min(256,zoom*(a==='a-in'?1.8:1/1.8)))
     dx*=zoom/old;dy*=zoom/old;repaint();return
   }
   if(a==='a-home'){reset();repaint();return}
   if(a.startsWith('a-locate-')){
     const p=rows.find(p=>p.id===a.slice(9))
     if(!p||!located(p))return
     ctx.close();reset();focus=p;page=Math.floor(rows.indexOf(p)/size)
     ctx.render();document.getElementById('geo').scrollIntoView({block:'center'});return
   }
   if(a==='a-find'){query=document.getElementById('a-query').value;page=0}
   if(a==='a-next')page=(page+1)*size>=rows.length?0:page+1
   if(a==='a-prev')page=page? page-1:Math.max(0,Math.ceil(rows.length/size)-1)
   if(a==='a-reset'){query='';kind='';page=0}
   if(a==='a-osm'||a==='a-official'){
     layer=a==='a-osm'?'osm':'official';kind='';query='';page=0
   }
   reset();ctx.render()
   if(['a-prev','a-next','a-find'].includes(a))document.getElementById('geo').scrollIntoView({block:'start'})
 }
 const api={cluster,mark,located,filter,osmRows,detail,projection,render,mount,click,labels}
 if(typeof module==='object')module.exports=api
 else {window.Atlas=api;window.addEventListener('resize',()=>repaint())}
})()
