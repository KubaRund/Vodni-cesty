(function(){
 'use strict'
 const el=id=>document.getElementById(id)
 const shape={
 wave:'M2 7q2-3 5 0t5 0 5 0 5 0M2 13q2-3 5 0t5 0 5 0 5 0M2 19q2-3 5 0t5 0 5 0 5 0',
 map:'M3 5l6-3 6 3 6-3v17l-6 3-6-3-6 3zM9 2v17M15 5v17',
 book:'M5 3h15v18H5q-2 0-2-2V5q0-2 2-2M8 3v18m3-12h6m-6 4h4',
 calendar:'M3 5h18v16H3zM3 10h18M8 3v4m8-4v4M8 15h3m2 0h3',
 edit:'M4 20l1-5L18 2l4 4L9 19zM15 5l4 4',
 moon:'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12z',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 compass:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7 17l3-7 7-3-3 7z',
 arrow:'M9 5l7 7-7 7',close:'M5 5l14 14M5 19 19 5',plus:'M4 12h16M12 4v16',
 check:'M3 12l6 6L21 5',lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3',
 pin:'M12 22S4 14 4 10a8 8 0 1 1 16 0c0 4-8 12-8 12M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6m0-10v.4',
 user:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21q0-7 8-7t8 7',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 list:'M8 5h13M8 12h13M8 19h13M3 5h1m-1 7h1m-1 7h1',
 download:'M4 16v5h16v-5M12 3v13m-5-5 5 5 5-5',
 settings:'M3 7h3m6 0h9M3 17h9m6 0h3M12 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0M18 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 trash:'M3 6h18M9 6V3h6v3m3 0-1 15H7L6 6m4 5v5m4-5v5',
 refresh:'M20 9a8 8 0 1 0 0 7m0-13v6h-6'
 }
 const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${shape[k]||shape.info}"/></svg>`
 const art=`<svg class="art" viewBox="0 0 124 148" aria-hidden="true">
 <circle cx="68" cy="50" r="32" fill="#ffbf82"/>
 <g stroke="#41918e" stroke-width="2.4">${[0,1,2,3,4,5].map(i=>`<path d="M5 ${68+i*11}q14 -9 27 0t28 0 28 0 28 0"/>`).join('')}</g>
 <g transform="rotate(29 63 77)" fill="#d9f6e5"><rect x="61" y="12" width="4" height="100" rx="2"/><rect x="56" y="12" width="14" height="5" rx="2"/>
 <path d="M63 85L53 99V129Q63 135 73 129V99Z"/><path d="M63 95v30" stroke="#07595d" stroke-width="1.5"/></g></svg>`
 const esc=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch])
 const btn=(a,t,i='',cls='secondary',disabled=false)=>`<button type="button" class="${cls}" data-action="${a}" ${disabled?'disabled':''}>${i?icon(i):''}${t}</button>`
 const tabs=[['plan','Plán','calendar'],['map','Mapa','map'],['water','Na vodě','compass'],['journal','Deník','book']]
 const state={dark:false,plan:[],river:'Vltava',cursor:0,running:0,station:'',checks:{},lastTime:0}
 let tab='plan',modal='',selected='',locked=false,locating=false,fix=null,toastTimer,init=false,download=null,readError=false
 const ctx={state,esc,icon,stations:[],raw:{},received:{},loading:new Set(),online:false,save,render,sheet,close,toast,station,
    exportText:(_,text)=>Device.exportJson(text)}
 function toast(text){
   const message=el(modal?'sheetStatus':'toast')
   el('sheetStatus').hidden=true;el('toast').hidden=true
   message.textContent=text;message.hidden=false
   clearTimeout(toastTimer);toastTimer=setTimeout(()=>{message.hidden=true},3200)
 }
 function notice(text){toast(text);Device.signal(!!state.buzz,!!state.beep)}
 function save(){
   if(readError||!Device.save('state',JSON.stringify(state))){
     toast('Změny se neuložily. Ověř úložiště telefonu.');return false
   }
   return true
 }
 function sheet(title,html,kind='form'){
   modal=kind;el('overlay').hidden=false;el('shell').setAttribute('inert','')
   el('sheet').innerHTML=`<div class="row between sheetTop"><h2 id="modalName">${esc(title)}</h2><button aria-label="Zavřít" data-action="close">${icon('close')}</button></div>${html}`
   el('sheet').scrollTop=0
 }
 function close(){modal='';el('sheetStatus').hidden=true;el('overlay').hidden=true;el('sheet').innerHTML='';el('shell').removeAttribute('inert')}
 const byId=id=>ctx.stations.find(s=>s.id===id)
 function station(id) {
   const s=byId(id);if(!s)return
   selected=id
   if(!locked){state.station=id;state.river=s.river;save()}
   sheet('Měřicí profil',Water.detail(ctx,s),'station')
 }
 function selectedStation(current){
   const chosen=byId(state.station)
   if(current)return chosen?.river===current.river?chosen:null
   if(chosen && chosen.river===state.river)return chosen
   return ctx.stations.find(s=>s.river===state.river)
 }
 function planPage(){
   const planned=state.plan.length>0,cur=Core.next(state.plan,state.cursor)
   const action=planned?'nav-water':'p-new'
   return `<div class="stack">
   <div class="row between"><h1>Moje plavby</h1>${btn('settings','Volby','settings','ghost')}</div>
   <div class="hero">${art}<div class="copy">
   <div class="eyebrow">${planned?esc(cur?.river||state.river):'Nová výprava'}</div>
   <h2>${planned?(state.running?'Plavba běží':'Plán je v telefonu'):'Kam vyrazíš?'}</h2>
   <p>${planned?'Etapy v plánu · '+state.plan.length:'Zvol řeku, start a cíl první etapy.'}</p>
   ${btn(action,planned?'Na vodě':'Nový plán',planned?'compass':'plus','primary')}</div></div>
   ${planned||state.planUndo?.length?Plan.list(ctx):''}
   <div class="short">${btn('nav-map','Mapa a místa','map','')}${btn('pack','Bez připojení','download','')}</div>
   ${ctx.atlas?btn('ohre','Ohře · místa a půdorysy','map','secondary'):''}
   ${Water.card(ctx,selectedStation(cur))}
   ${btn('checklist','Před odjezdem','list')}
   <div class="foot">Testovací verze 0.2.0 · Údaje neurčují sjízdnost.</div></div>`
 }
 function time(ms){
    const sec=Math.max(0,Math.floor(ms/1000))
    return [Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60].map(n=>String(n).padStart(2,'0')).join(':')
 }
 function gpsText(){
   const p=Core.position(fix,Date.now())
   return !locating?'Poloha vypnutá':p?'Poloha · přesnost ±'+Math.ceil(p.accuracy)+' m':'Poloha nedostupná'
 }
 function waterPage(){
   const item=Core.next(state.plan,state.cursor)
   return `<div class="stack">
     <div class="row between"><h1>Na vodě</h1>${btn(locked?'unlock':'lock',locked?'Odemknout':'Zamknout','lock','ghost')}</div>
     ${locked?'<p class="warn">Úpravy zamčené. Časomíru můžeš ukončit.</p>':''}
     <div class="hero stack"><div class="eyebrow">${item?esc(item.river)+' · Etapa '+item.stage+' · Bod '+(state.cursor+1)+' z '+item.count:'Ruční režim'}</div>
     <small>Příští bod</small><div class="point">${item?esc(item.title):'Bez plánu'}</div>
     <p>Zbývá po trase · Nedostupné</p><small>${item?'Pořadí podle tvého plánu.':'Nejdřív zvol start a cíl.'} Automatický postup není zapnutý.</small></div>
     ${item?`<div class="short">${btn('prev','Předchozí','', 'long',locked||state.cursor===0)}${btn('next','Další bod','arrow','long',locked||!Core.next(state.plan,state.cursor+1))}</div>`:btn('nav-plan','Otevřít plán','calendar','secondary',locked)}
     <div class="card stack"><div class="between"><b>${state.running?'Celkový čas':state.lastTime?'Poslední čas':'Časomíra'}</b><h2 class="num" id="timer">${time(state.running?Date.now()-state.running:state.lastTime)}</h2></div>
     ${state.running?btn('stop','Ukončit časomíru','clock','primary long'):btn('run','Spustit časomíru','clock','primary long',locked)}
     <small>Celý uplynulý čas včetně pauz. Nejde o dobu pohybu. Zápis v deníku potvrzuješ zvlášť.</small></div>
     <div class="card stack"><b id="fix">${gpsText()}</b>
     <p class="muted">Volitelná kontrola GPS pouze při otevření této záložky za běhu časomíry. Souřadnice ani stopa se neukládají.</p>
     ${btn(locating?'gps-stop':'gps',locating?'Vypnout polohu':'Použít polohu','pin','secondary',!locating&&(!state.running||locked))}</div>
     ${btn('settings','Zvuk a vibrace','settings','ghost',locked)}
     <p class="foot">Žádný údaj nepotvrzuje bezpečný průjezd.</p></div>`
 }
 function header(){
   el('head').innerHTML=`<div class="brand grow">${icon('wave')}VODNÍ CESTY</div>
    ${btn('pack',ctx.online?'Podklady':'Offline','download','ghost')}
    <button class="circle" aria-label="${state.dark?'Světlý režim':'Tmavý režim'}" data-action="theme">${icon(state.dark?'sun':'moon')}</button>`
 }
 function render(){
   document.documentElement.classList.toggle('dark',state.dark)
   Device.theme(!!state.dark);header()
   el('nav').innerHTML=tabs.map(([id,label,ico])=>`<button class="${id===tab?'current':''}" data-action="nav-${id}" aria-current="${id===tab?'page':'false'}"><span>${icon(ico)}</span>${label}</button>`).join('')
   el('main').innerHTML=({plan:planPage,water:waterPage,map:()=>PilotMap.render(ctx),journal:()=>Journal.render(ctx)})[tab]()
   if(tab==='map')PilotMap.mount(ctx)
 }
 function navigate(next){
   if(tab==='water'&&next!=='water')disableGPS()
   if(tab==='plan'&&next==='map'){
     const current=Core.next(state.plan,state.cursor)
     PilotMap.focus(current?.river||state.river,selectedStation(current))
   }
   close();tab=next;render();el('main').scrollTop=0
 }
 function disableGPS(){locating=false;fix=null;Device.locate(false)}
 function settings(){
   sheet('Volby',`<div class="stack">
   <h3>Vzhled a upozornění</h3>
   ${btn('theme',state.dark?'Přepnout na Lagunu':'Přepnout na Noc',state.dark?'sun':'moon')}
   <p class="muted">Text při spuštění, ukončení a změně bodu mohou doprovodit vibrace nebo krátký tón. Nejde o varování před překážkami.</p>
   ${btn('buzz','Vibrace · '+(state.buzz?'zapnuto':'vypnuto'))}${btn('beep','Zvuk · '+(state.beep?'zapnuto':'vypnuto'))}
   ${btn('sample','Vyzkoušet zprávu','info','ghost')}
   <h3 class="line">Správa dat</h3>${btn('pack','Stažené podklady','download')}${btn('sources','Zdroje a licence','book')}
   <p class="muted">Vodní cesty · Android 0.2.0 · Testovací verze bez přihlášení. Plán ani deník se neposílají na server.</p></div>`,'settings')
 }
 function sources(){
   sheet('Zdroje a licence',`<div class="stack">
   <h3>ČHMÚ · otevřená data</h3><p>Český hydrometeorologický ústav. Výběr stanic a operativních řad, převod do českého času. Data nejsou validována. Modelová předpověď není měření.</p>
   ${btn('source-hydro','ČHMÚ · hydrologie','wave')}
   <h3>ČÚZK, ${esc(ctx.geo.year)}</h3><p>${esc(ctx.geo.source)}. Oddělené výřezy os vodních toků. Mezery nejsou doplněny. Osy nepotvrzují trasu ani přístup. Mapové dlaždice OSM se nepoužívají.</p>
   ${btn('source-geo','Metadata distribuce ČÚZK','map')}
   <p>ČHMÚ a uvedená data ČÚZK · CC BY 4.0. Licence kódu aplikace není zvolena.</p>
   ${ctx.atlas?`<h3>Ohře · místní evidence</h3>
   <p>© AOPK ČR, ČÚZK a ČHMÚ · CC BY 4.0. Výběr, zaokrouhlení, přiřazení katastrů RÚIAN a adres AD, průsečíky a výřezy linie toku, objektů a břehů. Další odkazy a licence jsou u jednotlivých míst. Fotografie jsou archivní, podmínky jsou u každé zvlášť.</p>
   <h3>© OpenStreetMap contributors</h3>
   <p>Samostatná databáze OSM pod ODbL 1.0 · Geofabrik, ${esc(ctx.osm.snapshot.slice(0,10))}. Výběr z regionů, průsečíky a členění na úseky. Tyto záznamy se s evidencí mohou překrývat. Data nejsou potvrzením provozu, sjízdnosti ani přístupu.</p><small>Odkazy na vodácké průvodce vedou na jejich vlastní stránky. Jejich mapky ani databáze nejsou v aplikaci.</small>
   ${ctx.atlas.sources.map(([t,url])=>btn('source-ohre-'+ctx.links.indexOf(url),esc(t)+' ↗')).join('')}` :''}
   ${btn('source-cc','Creative Commons BY 4.0','book')}
   <small>Odkazy otevře externí prohlížeč. Měření ani poloha nejsou podkladem pro rozhodnutí o bezpečnosti plavby.</small></div>`,'sources')
 }
 function checklist(){
   sheet('Před odjezdem',`<div class="stack"><p>Vlastní kontrola přípravy. Zaškrtnutí nepotvrzuje bezpečnost.</p>
   ${['Projít návaznost etap','Ověřit přístup a zastávky','Ověřit tábořiště a dopravu','Zkontrolovat čas měření','Prověřit podklady offline'].map((t,i)=>`<label class="row card"><input type="checkbox" data-task="${i}" ${state.checks[i]?'checked':''}>${t}</label>`).join('')}
   <small>Provoz kempu i konkrétní dopravní spoj jsou nedostupné. Ověř je zvlášť.</small>${btn('pack','Zkontrolovat podklady','download')}</div>`)
 }
 function pack(){
   const n=ctx.stations.length
   sheet('Podklady v telefonu',`<div class="stack">
   <div class="hero stack"><div class="eyebrow">${ctx.online?'Připojení dostupné':'Offline'}</div>
   <h2>ČHMÚ · ${Object.keys(ctx.received).length} z ${n} obnoveno</h2>
   <p>Součástí instalace jsou stanice a výchozí kopie měření. Obnova z internetu ukládá každý profil zvlášť, včetně času stažení.</p></div>
   ${btn('refresh-all',ctx.loading.size?'Stahuji · zbývá '+ctx.loading.size:'Stáhnout všechna měření','download','primary',ctx.loading.size>0||!ctx.online)}
   <small>Starší odpověď nenahradí novější měření. Při výpadku zůstane poslední uložená kopie. Stáří se vždy počítá od měření.</small>
   <h3>ČÚZK · ${ctx.geo.lines.length} linií</h3><p class="muted">Mapové výřezy obou řek jsou součástí instalace. Nejde o spojitou trasu.</p>
   ${ctx.atlas?`<h3>Ohře · offline</h3><p>${ctx.atlas.rows.length} karet v evidenci, ${ctx.osmRows.length} samostatných záznamů OSM. Součástí instalace jsou půdorysy i ${Object.keys(ctx.atlas.photos).length} archivních fotografií. Odkazy vyžadují internet.</p>`:''}
   <h3>Plán a deník</h3><p class="muted">V tomto telefonu. Při odinstalování se místní obsah odstraní.</p>
   ${btn('sources','Zdroje a licence','info')}
   <h3>ČHMÚ · poslední stažení</h3>
   ${ctx.stations.map(s=>`<button class="station" data-action="station-${s.id}"><span class="grow">${esc(s.name)}<small>${esc(s.river)} · ${ctx.received[s.id]?new Date(ctx.received[s.id]).toLocaleString('cs-CZ',{timeZone:'Europe/Prague'}):'Základ z instalace'}</small></span>${icon('arrow')}</button>`).join('')}</div>`,'pack')
 }
 function update(){
   const scroll=el('sheet').scrollTop
   if(modal==='station')sheet('Měřicí profil',Water.detail(ctx,byId(selected)),'station')
   if(modal==='pack')pack()
   if(modal==='station'||modal==='pack')el('sheet').scrollTop=scroll
   if(tab==='map'&&!PilotMap.inAtlas(ctx)||tab==='plan')render()
 }
 function refresh(ids){
   if(ctx.loading.size){toast('Aktualizace už probíhá.');return}
   download={ok:0,n:ids.length}
   for(const id of ids)if(byId(id)&&Device.refresh(id))ctx.loading.add(id)
   if(!ctx.loading.size)toast('Stažení nelze spustit.')
   update()
 }
 function received(id,text,received){
   if(!ctx.loading.delete(id))return
   try{
     const raw=JSON.parse(text)
     if(Core.accept(ctx.raw[id],raw,id)&&Device.save(id,JSON.stringify({received,raw}))){
       ctx.raw[id]=raw;ctx.received[id]=received;download.ok++
     }
   }catch(e){ /* Retain the previous copy after a malformed or failed response. */ }
   if(!ctx.loading.size)toast('Uloženo '+download.ok+' z '+download.n+' profilů.'+(download.ok===download.n?'':' Ostatní zůstaly beze změny.'))
   update()
 }
 const actionable=action=>['close','unlock','stop','gps-stop','pack','sources'].includes(action)||
   action.startsWith('source-')||action.startsWith('hpps-')||action.startsWith('station-')
 function handle(a){
   if(locked&&!actionable(a)){toast('Nejprve odemkni úpravy.');return}
   if(a==='close'){close();return}
   if(a.startsWith('nav-'))return navigate(a.slice(4))
   if(a.startsWith('j-'))return Journal.click(a,ctx)
   if(a.startsWith('p-'))return Plan.click(a,ctx)
   if(a==='ohre'){
     navigate('map');handle('m-area-ohre');return
   }
   if(a==='a-live'){PilotMap.change('m-live');render();return}
   if(a.startsWith('a-'))return Atlas.click(ctx,a)
   if(a.startsWith('m-')){
      PilotMap.change(a)
      if(a.startsWith('m-area-')){
         const group=PilotMap.region(ctx.stations,a.slice(7))
         state.river=a.endsWith('ohre')?'Ohře':'Vltava'
         if(!group.some(s=>s.id===state.station))state.station=group[0]?.id||''
         save()
      }
      render();return
   }
   if(a.startsWith('source-'))return Device.source(a.slice(7))
   if(a.startsWith('hpps-'))return Device.source(a.slice(5))
   if(a.startsWith('station-')){station(a.slice(8));render();return}
   if(a.startsWith('start-')||a.startsWith('end-')){
     const start=a.startsWith('start-'),s=byId(a.slice(start?6:4))
     if(!s)return
     navigate('plan')
     Plan.open(ctx,start?s:null,start?null:s);return
   }
   if(a.startsWith('refresh-'))return refresh(a==='refresh-all'?ctx.stations.map(s=>s.id):[a.slice(8)])
   switch(a){
     case 'settings':return settings()
     case 'sample':return notice('Zkušební zpráva')
     case 'theme':state.dark=!state.dark;save();render();if(modal==='settings')settings();return
     case 'buzz':case 'beep':state[a]=!state[a];save();return settings()
     case 'pack':return pack()
     case 'sources':return sources()
     case 'checklist':return checklist()
     case 'run':state.running=Date.now();state.lastTime=0;notice('Časomíra spuštěna.');break
     case 'stop':
       if(!state.running)return
       state.lastTime=Math.max(0,Date.now()-state.running);state.running=0
       disableGPS();locked=false;notice('Časomíra ukončena. Zápis potvrď v deníku.');break
     case 'next':case 'prev':{
       const i=state.cursor+(a==='next'?1:-1)
       if(Core.next(state.plan,i)){state.cursor=i;notice('Bod plánu · '+Core.next(state.plan,i).title)}
       break
     }
     case 'lock':locked=true;break
     case 'unlock':locked=false;break
     case 'gps':if(state.running)Device.locate(true);return
     case 'gps-stop':disableGPS();break
     default:return
   }
   save();render()
 }
 document.addEventListener('click',e=>{
   if(e.target===el('overlay'))return close()
   const target=e.target.closest('button[data-action]')
   if(target&&!target.disabled)handle(target.dataset.action)
 })
 document.addEventListener('change',e=>{
   if(e.target.dataset.task!=null){state.checks[e.target.dataset.task]=e.target.checked;save()}
 })
 window.goBack=()=>{
   if(modal){close();return true}
   if(locked){toast('Nejprve odemkni úpravy.');return true}
   if(tab!=='plan'){navigate('plan');return true}
   return false
 }
 function network(){
   const on=Device.online()
   if(ctx.online!==on){ctx.online=on;header();update()}
 }
 window.onDevice=(kind,...args)=>{
   if(!init)return
   if(kind==='water')return received(...args)
   if(kind==='resume'){network();update();return}
   if(kind==='position'&&locating){
     fix={lat:args[0],lon:args[1],accuracy:args[2],at:args[3]}
   }else if(kind==='waiting'){
     if(!state.running||tab!=='water')return disableGPS()
     locating=true;fix=null
   }else if(['lost','invalid','denied'].includes(kind)){
     fix=null;locating=kind==='invalid'&&locating
     if(kind==='denied')notice('Poloha není dostupná. Ruční režim zůstává zapnutý.')
   }
   if(tab==='water')render()
 }
 async function start(){
   const [stations,raw,geo]=await Promise.all(['stations','water','geometry'].map(async name=>{
      const response=await fetch(name+'.json')
      if(!response.ok)throw Error('Chybí místní data')
      return response.json()
   }))
   if(window.Atlas){
     try{
       const read=async n=>(await fetch(n+'.json')).json()
       const [atlas,osm,links]=await Promise.all(['atlas','osm','links'].map(read))
       if(!Array.isArray(atlas?.rows)||atlas.parts?.length!==16||!atlas.plans||!atlas.photos||
           !Array.isArray(links)||!Array.isArray(osm?.rows)||osm.lines?.length!==16)throw Error()
       Object.assign(ctx,{atlas,osm,links,osmRows:Atlas.osmRows(osm)})
     }catch(e){toast('Podklady Ohře se neotevřely. Plán, měření a deník zůstávají dostupné.')}
   }
   ctx.stations=Core.catalogue(stations)
   ctx.raw=raw;ctx.geo=geo;ctx.online=Device.online()
   try {
     const memory=JSON.parse(Device.load('state')||'{}')
     if(memory.plan&&!Array.isArray(memory.plan))throw Error()
     Object.assign(state,memory)
   }catch(e){readError=true;toast('Osobní data nelze načíst. Původní soubor zůstává zachovaný.')}
   for(const s of ctx.stations){
     const text=Device.load(s.id)
     if(!text)continue
     try {
       const copy=JSON.parse(text)
       if(Core.accept(raw[s.id],copy.raw,s.id)){
          ctx.raw[s.id]=copy.raw;ctx.received[s.id]=copy.received
       }
     } catch(e){ /* Independent per-station fallback to the bundled copy. */ }
   }
   init=true;render()
   setInterval(()=>{
     const timer=el('timer')
     if(timer&&state.running)timer.textContent=time(Date.now()-state.running)
     if(el('fix'))el('fix').textContent=gpsText()
   },1000)
   setInterval(network,5000)
   setInterval(()=>{if(!modal || modal==='station')update()},60000)
 }
 start().catch(()=>{
   el('main').innerHTML='<h1>Podklady nedostupné</h1><p>Otevření se nezdařilo. Zkontroluj instalaci a systémovou komponentu Android WebView.</p>'
 })
})()
