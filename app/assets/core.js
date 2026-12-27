(function () {
  'use strict'
  const hydro=typeof module==='object'?require('./hydro.js'):window.Hydro
  const normalize=x=>String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim()
  function catalogue(rows) {
    const seen=new Set()
    return rows.filter(s=>{
      if(!s || !['Vltava','Ohře'].includes(s.river) || !s.name ||
        !/^0-203-1-[A-Z]*\d{6}$/.test(s.id) || s.id.endsWith('-110200') ||
        !Number.isFinite(s.lat) || !Number.isFinite(s.lon) || seen.has(s.id)) return false
      if((s.id.endsWith('CB110100') || s.profile==='307039' || normalize(s.name)==='cesky krumlov')
        && !(s.id==='0-203-1-CB110100' && s.river==='Vltava' && s.profile==='307039')) return false
      seen.add(s.id)
      return true
    })
  }
  function filter(rows,river,term) {
    return rows.filter(s=>(!river||river===s.river) && normalize(s.name+' '+s.river).includes(normalize(term)))
  }
  function stage(a,b) {
    if(!a||!b||a.river!==b.river||!a.name||!b.name||normalize(a.name)===normalize(b.name)) throw Error('Vyber dvě různá místa na stejné řece.')
    return {river:a.river,from:a.name,to:b.name,stops:[]}
  }
  function edit(plan,i,op,place) {
    const copy=plan.slice(), t=copy[i]
    if(!t) throw Error('Etapa nenalezena.')
    if(op==='remove') copy.splice(i,1)
    else if(op==='up' && i>0) [copy[i-1],copy[i]]=[t,copy[i-1]]
    else {
      if(!place || place.river!==t.river || !normalize(place.name) ||
        [t.from,t.to,...t.stops].some(x=>normalize(x)===normalize(place.name)))
        throw Error('Zadej jiné místo na stejné řece.')
      if(op==='stop') copy[i]={...t,stops:[...t.stops,place.name]}
      else if(op==='end') copy[i]={...t,to:place.name}
      else if(op==='split') copy.splice(i,1,{...t,to:place.name},{...t,from:place.name,stops:[]})
      else throw Error('Neznámá změna.')
    }
    return copy
  }
  function next(plan,index) {
    const list=[]
    plan.forEach((s,i)=>{
      const start=i && plan[i-1].river===s.river && plan[i-1].to===s.from ? []:[s.from]
      for(const title of [...start,...s.stops,s.to]) list.push({title,river:s.river,stage:i+1,distance:null})
    })
    return list[index]?{...list[index],count:list.length}:null
  }
  const allowed=(locked,op)=>!locked||['read','stop','unlock'].includes(op)
  function position(p,now) {
    if(!p||![p.lat,p.lon,p.at,p.accuracy,now].every(Number.isFinite)||Math.abs(p.lat)>90||Math.abs(p.lon)>180||
      now-p.at>=60000||p.at>now||p.accuracy<0||p.accuracy>100) return null
    return p
  }
  const fact=(facts,k)=>facts&&Object.prototype.hasOwnProperty.call(facts,k)&&facts[k]||'Nedostupné'
  function projector(points,w,h) {
    const xs=points.map(p=>p.lon),ys=points.map(p=>p.lat)
    const mx=(Math.min(...xs)+Math.max(...xs))/2,my=(Math.min(...ys)+Math.max(...ys))/2
    const ratio=Math.cos(my*Math.PI/180)
    const scale=Math.min((w-52)/Math.max(.02,(Math.max(...xs)-Math.min(...xs))*ratio),
        (h-52)/Math.max(.02,Math.max(...ys)-Math.min(...ys)))
    return p=>({x:w/2+(p.lon-mx)*scale*ratio,y:h/2-(p.lat-my)*scale})
  }
  function accept(prev,raw,id,now=Date.now()) {
    const last=hydro.read(prev,id,now), update=hydro.read(raw,id,now)
    const keys=['H','Q','TH']
    return keys.some(k=>update[k]) && keys.every(k=>!last[k] || (update[k] ? update[k].time>=last[k].time : last[k].stale))
  }
  const api={catalogue,filter,stage,edit,next,allowed,position,fact,projector,accept}
  if(typeof module==='object') module.exports=api
  else window.Core=api
})()
