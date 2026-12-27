(function planModule() {
  'use strict';
  const core = typeof module === 'object' ? require('./core.js') : window.Core;
  const draft = new WeakMap();
  const rivers = {vltava:'Vltava',ohre:'Ohře'};
  const field = key => document.getElementById('p-'+key);
  const read = key => field(key).value.trim();
  const normalize = value => String(value).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const same = (a,b) => normalize(a) === normalize(b);
  const gap = (prev,next) => prev && next && (prev.river !== next.river || prev.to !== next.from);
  const runningText = 'Etapy můžeš upravit až po ukončení plavby.';
  const reference = 'Měřicí stanice jsou orientační body. Nepotvrzují přístup k vodě ani sjízdnost.';

  function button(ctx,action,text,icon,style='secondary') {
    return `<button type="button" class="${style}" data-action="p-${action}">${icon ? ctx.icon(icon) : ''}${text}</button>`;
  }

  function detail(ctx,item) {
    return `<div class="p-summary"><b>${ctx.esc(item.river)}</b>
      <div>${ctx.esc([item.from,...item.stops,item.to].join(' → '))}</div></div>`;
  }

  function list(ctx) {
    const {plan,planUndo,running} = ctx.state;
    const items = plan.map((item,i) => {
      const stopCount = item.stops.length;
      const title = `${i+1}. etapa · ${ctx.esc(item.river)}${stopCount ? ` · Zastávky ${stopCount}` : ''}`;
      return `<article class="card p-stage"><div>
        <div class="eyebrow">${title}</div>
        <strong>${ctx.esc(item.from)} → ${ctx.esc(item.to)}</strong>
        ${gap(plan[i-1],item) ? '<div class="p-gap">Start nenavazuje na předchozí cíl.</div>' : ''}
        </div>${running ? '' : button(ctx,`manage-${i}`,'Upravit','edit','ghost')}</article>`;
    }).join('');
    return `<section class="stack p-list"><div class="row between"><h2>Moje etapy</h2>
      ${running ? '' : button(ctx,'new','Přidat','plus','ghost')}</div>
      ${items || '<div class="muted">Vyber start a cíl první etapy.</div>'}
      ${plan.length ? '<div class="muted">Jde o pořadí bodů. Trasa, směr plavby a vzdálenost nejsou ověřené.</div>' : ''}
      ${running ? `<div class="muted">${runningText}</div>` :
        Array.isArray(planUndo) ? button(ctx,'undo','Vrátit poslední změnu',null,'ghost') : ''}
    </section>`;
  }

  function placeField(ctx,key,label,value,river,stops=[]) {
    const stations = ctx.stations.map((station,i) => station.river === river ?
      button(ctx,`pick-${key}-${i}`,ctx.esc(station.name),'pin','ghost') : '').join('');
    const existing = stops.map((s,i) => button(ctx,`use-${i}`,ctx.esc(s),null,'chip')).join('');
    return `<div>
      <label class="field">${label}<input type="text" autocomplete="off" id="p-${key}" maxlength="160" placeholder="Vlastní název" value="${ctx.esc(value)}"></label>
      ${existing ? `<div class="chips p-places">${existing}</div>` : ''}
      ${stations ? `<details id="p-choices-${key}"><summary>Vybrat stanici · ${label}</summary>
        <div class="p-choices">${stations}</div></details>` : ''}
    </div>`;
  }

  function editor(ctx,river,from,to,stops,index,byRiver={}) {
    draft.set(ctx.state,{river,plan:ctx.state.plan,index,byRiver});
    const creating = index === undefined;
    const options = Object.keys(rivers).map(id => {
      const current = rivers[id] === river;
      return `<button type="button" class="chip${current ? ' active' : ''}" aria-pressed="${current}" data-action="p-river-${id}">${rivers[id]}</button>`;
    }).join('');
    ctx.sheet(creating ? 'Nová etapa' : `Upravit etapu ${index+1}`,`<div class="stack p-form">
      ${creating ? `<div class="chips" role="group" aria-label="Řeka">${options}</div>` :
        `<div class="eyebrow">${ctx.esc(river)}</div>`}
      <div class="muted">${reference}</div>
      ${placeField(ctx,'from','Start',from,river)}
      ${placeField(ctx,'to','Cíl',to,river)}
      <label class="field">Zastávky · každá na nový řádek
        <textarea id="p-stops" rows="2" autocomplete="off" placeholder="Volitelné">${ctx.esc(stops.join('\n'))}</textarea>
      </label>
      <div class="muted">Zastávky napiš v pořadí plavby. Sousední etapy zůstanou beze změny.</div>
      ${button(ctx,creating ? 'save' : `update-${index}`,creating ? 'Přidat etapu' : 'Zkontrolovat změny','check','primary')}
    </div>`);
  }

  function switchRiver(ctx,form,id) {
    if (!form || !form.byRiver || form.index !== undefined || form.plan !== ctx.state.plan ||
        !Object.prototype.hasOwnProperty.call(rivers,id) || rivers[id] === form.river) return;
    const river = rivers[id];
    // Keep unsaved names scoped to their river, including any station selected on the map.
    form.byRiver[form.river] = {
      from:field('from').value,to:field('to').value,stops:field('stops').value.split('\n')
    };
    const last = form.plan[form.plan.length-1];
    const current = form.byRiver[river] || {from:last && last.river === river ? last.to : '',to:'',stops:[]};
    editor(ctx,river,current.from,current.to,current.stops,undefined,form.byRiver);
  }

  function open(ctx,start,end) {
    if (ctx.state.running) return ctx.toast(runningText);
    const river = (start && start.river) || (end && end.river) || ctx.state.river;
    if (!river || (start && end && start.river !== end.river)) return ctx.toast('Vyber místa na stejné řece.');
    const plan = ctx.state.plan;
    const last = plan[plan.length-1];
    const previous = last && last.river === river && !(end && same(end.name,last.to)) ? last.to : '';
    editor(ctx,river,start ? start.name : previous,end ? end.name : '',[]);
  }

  function manage(ctx,item,i) {
    const plan = ctx.state.plan;
    ctx.sheet(`${i+1}. etapa`,`<div class="stack p-form">
      ${detail(ctx,item)}
      ${button(ctx,`edit-${i}`,'Upravit místa a zastávky','edit')}
      ${button(ctx,`stop-${i}`,'Přidat zastávku','plus')}
      ${button(ctx,`split-${i}`,'Rozdělit etapu','list')}
      ${button(ctx,`end-${i}`,'Zkrátit nebo změnit cíl','pin')}
      ${plan.length > 1 ? `<div class="p-move">
        ${i ? button(ctx,`up-${i}`,'↑ Dříve') : ''}
        ${i+1 < plan.length ? button(ctx,`down-${i}`,'↓ Později') : ''}
      </div><div class="muted">Přesun změní jen pořadí. Potom zkontroluj návaznost etap.</div>` : ''}
      ${button(ctx,`delete-${i}`,'Odebrat etapu','trash','ghost')}
    </div>`);
  }

  const changes = {
    stop:['Zastávka','Nová zastávka se zařadí před cíl za všechny dosavadní zastávky.','add'],
    split:['Bod rozdělení','Vybraná zastávka se stane cílem první a startem druhé části. Ostatní zastávky zůstanou ve svém pořadí. Nový bod se vloží za všechny zastávky.','divide'],
    end:['Nový cíl','Při výběru zastávky se odeberou všechny následující body. Při zadání nového cíle zůstanou všechny zastávky. Další etapa se nezmění.','shorten']
  };

  function onePlace(ctx,op,item,i) {
    const [label,description,action] = changes[op];
    draft.set(ctx.state,{river:item.river,plan:ctx.state.plan,index:i});
    ctx.sheet(label,`<div class="stack p-form">
      ${detail(ctx,item)}<div>${description}</div>
      ${placeField(ctx,'place',label,'',item.river,op === 'stop' ? [] : item.stops)}
      <div class="muted">${reference}</div>
      ${button(ctx,`${action}-${i}`,op === 'stop' ? 'Přidat zastávku' : 'Zkontrolovat změny','check','primary')}
    </div>`);
  }

  function readStage(river) {
    const item = core.stage({river,name:read('from')},{river,name:read('to')});
    let result = [item];
    for (const name of read('stops').split('\n').map(s=>s.trim()).filter(Boolean)) {
      if (name.length > 160) throw Error('Název zastávky zkrať na 160 znaků.');
      result = core.edit(result,0,'stop',{river,name});
    }
    return result[0];
  }

  function change(plan,i,op,name) {
    const item = plan[i];
    const k = item.stops.findIndex(s=>same(s,name));
    if (k < 0 || op === 'stop') return core.edit(plan,i,op,{name,river:item.river});
    // Promote an existing stop to the boundary. Never count that point twice.
    const trimmed = plan.slice();
    trimmed[i] = {...item,stops:item.stops.slice(0,k)};
    const result = core.edit(trimmed,i,op,{name:item.stops[k],river:item.river});
    if (op === 'split') result[i+1].stops = item.stops.slice(k+1);
    return result;
  }

  function preview(ctx,next,i,label) {
    const plan = ctx.state.plan;
    draft.set(ctx.state,{plan,next});
    const count = 1+next.length-plan.length;
    const warnings = [];
    for (let k=i;k<=i+count;k++) {
      if (gap(next[k-1],next[k])) warnings.push(`Etapa ${k+1} nenavazuje na předchozí cíl.`);
    }
    ctx.sheet('Zkontrolovat změnu',`<div class="stack p-form">
      <strong>Původní etapa ${i+1}</strong>${detail(ctx,plan[i])}
      ${count ? '<strong>Po úpravě</strong>'+next.slice(i,i+count).map(item=>detail(ctx,item)).join('') :
        '<div>Odebere se celá etapa i její zastávky. Zápisy v deníku zůstanou.</div>'}
      ${warnings.length ? `<div class="warn">${warnings.join(' ')}</div>` : ''}
      <div class="muted">V plánu můžeš vrátit poslední změnu.</div>
      ${button(ctx,'apply',label,'check','primary')}
      ${button(ctx,'cancel','Ponechat původní plán')}
    </div>`);
  }

  function commit(ctx,plan,undo=false) {
    const state = ctx.state;
    const previous = {...state};
    if (undo) delete state.planUndo;
    else state.planUndo = state.plan;
    state.plan = plan;
    state.cursor = 0;
    state.checks = {};
    let saved = false;
    try {
      saved = ctx.save() !== false;
    } catch (error) {
      ctx.toast('Plán se nepodařilo uložit. Zkontroluj úložiště telefonu.');
    }
    if (!saved) {
      for (const key of ['plan','planUndo','cursor','checks']) {
        if (Object.prototype.hasOwnProperty.call(previous,key)) state[key] = previous[key];
        else delete state[key];
      }
      return;
    }
    draft.delete(state);
    ctx.close();
    ctx.render();
    ctx.toast(undo ? 'Předchozí plán obnoven' : 'Plán uložen');
  }

  function click(action,ctx) {
    const state = ctx.state;
    if (state.running) return ctx.toast(runningText);
    const plan = state.plan;
    const [,op,arg,choice] = action.split('-');
    const i = Number(arg);
    const item = plan[i];
    const form = draft.get(state);
    if (op === 'new') return open(ctx);
    if (op === 'river') return switchRiver(ctx,form,arg);
    if (op === 'cancel') {
      draft.delete(state);
      return ctx.close();
    }
    if (op === 'undo' && Array.isArray(state.planUndo)) return commit(ctx,state.planUndo,true);
    if (op === 'apply') {
      if (form && form.next && form.plan === plan) return commit(ctx,form.next);
      return;
    }
    if (op === 'pick' && form && ['from','to','place'].includes(arg)) {
      const station = ctx.stations[Number(choice)];
      if (station && station.river === form.river && field(arg)) {
        field(arg).value = station.name;
        const choices = field('choices-'+arg);
        if (choices) choices.open = false;
      }
      return;
    }
    if (op === 'use' && form && plan[form.index] && field('place')) {
      const stop = plan[form.index].stops[i];
      if (stop) field('place').value = stop;
      return;
    }
    try {
      if (op === 'save' && form && form.plan === plan && form.river && form.index === undefined) {
        return commit(ctx,[...plan,readStage(form.river)]);
      }
      if (!item) return;
      if (op === 'manage') return manage(ctx,item,i);
      if (op === 'edit') return editor(ctx,item.river,item.from,item.to,item.stops,i);
      if (op === 'up' && i>0) return commit(ctx,core.edit(plan,i,'up'));
      if (op === 'down' && i+1<plan.length) return commit(ctx,core.edit(plan,i+1,'up'));
      if (op === 'delete') return preview(ctx,core.edit(plan,i,'remove'),i,'Odebrat etapu');
      if (Object.prototype.hasOwnProperty.call(changes,op)) return onePlace(ctx,op,item,i);
      if (!form || form.plan !== plan || form.index !== i) return;
      if (op === 'update') {
        const next = plan.slice();
        next[i] = readStage(item.river);
        return preview(ctx,next,i,'Uložit změny');
      }
      if (op === 'add') return commit(ctx,change(plan,i,'stop',read('place')));
      if (op === 'divide') return preview(ctx,change(plan,i,'split',read('place')),i,'Rozdělit etapu');
      if (op === 'shorten') return preview(ctx,change(plan,i,'end',read('place')),i,'Změnit cíl');
    } catch (error) {
      ctx.toast(error.message);
    }
  }

  const api = {list,open,click};
  if (typeof window !== 'undefined') window.Plan = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
