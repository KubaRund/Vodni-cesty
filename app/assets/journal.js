(function journalModule() {
  'use strict';

  const clean = value => String(value == null ? '' : value).trim();
  const pad = n => String(n).padStart(2, '0');
  const localDay = (now = new Date()) => `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}`;
  const active = item => item.confirmed === true && !item.deleted;
  const periodNames = {month:'Tento měsíc', year:'Letos', all:'Vše'};
  const values = ['manualKm','elapsed','moving'];

  function number(value, metric) {
    const raw = clean(value).replace(',', '.');
    if (!raw) return null;
    const distance = metric === 'manualKm';
    const format = distance ? /^\d{1,6}(\.\d{1,3})?$/ : /^\d{1,7}$/;
    if (!format.test(raw)) {
      throw new Error(distance ? 'Zadej nezápornou délku v km, nejvýš tři desetinná místa.' :
        'Čas vyplň v celých nezáporných minutách.');
    }
    return Number(raw);
  }

  function route(input) {
    const stops = Array.isArray(input.stops) ? input.stops : clean(input.stops).split('\n');
    return {river:clean(input.river), from:clean(input.from), to:clean(input.to),
      stops:stops.map(clean).filter(Boolean)};
  }

  function entry(fields, original, today = localDay()) {
    if (fields.confirmed !== true) throw new Error('Potvrď, že plavba proběhla podle vyplněných údajů.');
    const date = clean(fields.date);
    if (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > today || date < '0001-01-01' ||
      !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0,10) !== date)) {
      throw new Error('Zkontroluj datum. Plavbu lze potvrdit nejdřív v den konání.');
    }
    const item = {...route(fields), date, note:clean(fields.note), confirmed:true,
      changes:original ? clean(fields.changes) : '', plan:original ? route(original) : null};
    if (!item.river && !item.from && !item.to && !item.note) {
      throw new Error('Vyplň aspoň řeku, místo nebo poznámku.');
    }
    for (const key of values) item[key] = number(fields[key],key);
    if (item.elapsed !== null && item.moving !== null && item.moving > item.elapsed) {
      throw new Error('Doba pohybu nemůže přesáhnout celkový čas.');
    }
    return item;
  }

  function byPeriod(entries, period, today = localDay()) {
    const prefix = today.slice(0, period === 'month' ? 7 : 4);
    return entries.filter(item => active(item) && (period === 'all' || clean(item.date).startsWith(prefix)));
  }

  function summary(entries) {
    const items = entries.filter(active);
    const total = {count:items.length, measuredKm:null, known:{}};
    for (const key of values) {
      const known = items.filter(item => Number.isFinite(item[key]));
      total.known[key] = known.length;
      const scale = key === 'manualKm' ? 1000 : 1;
      total[key] = known.length ? known.reduce((sum,item) => sum + Math.round(item[key]*scale), 0)/scale : null;
    }
    return total;
  }

  // Explicit field allowlist. A future photo, track or internal ID must stay local by default.
  function exportJSON(entries, selection) {
    const items = entries.filter(active);
    const result = {};
    if (selection.summary === true) result.summary = summary(items);
    const keys = [];
    if (selection.date === true) keys.push('date');
    if (selection.route === true) keys.push('river','from','to','stops');
    if (selection.note === true) keys.push('note');
    if (selection.details === true) keys.push(...values);
    if (keys.length) result.entries = items.map(item => {
      const row = {};
      for (const key of keys) row[key] = item[key];
      return row;
    });
    if (!Object.keys(result).length) throw new Error('Nejdřív vyber obsah výpisu.');
    return JSON.stringify(result,null,2);
  }

  function getJournal(ctx) {
    const journal = ctx.state.journal || (ctx.state.journal = {});
    if (!Array.isArray(journal.entries)) journal.entries = [];
    if (!Object.prototype.hasOwnProperty.call(periodNames,journal.period)) journal.period = 'all';
    return journal;
  }

  function button(ctx, action, label, icon, style='secondary') {
    return `<button type="button" class="${style}" data-action="j-${action}">${icon ? ctx.icon(icon) : ''}${label}</button>`;
  }

  const missing = 'Nedostupné';
  const km = value => value == null ? missing : `${String(value).replace('.',',')} km`;
  const duration = mins => mins == null ? missing : mins < 60 ? `${mins} min` :
    `${Math.floor(mins/60)} h ${pad(mins%60)} min`;
  const dateLabel = day => day ? day.split('-').reverse().join('. ') : 'Bez data';
  const places = item => [item.from,item.to].filter(Boolean).join(' → ');
  const name = item => [item.river,places(item)].filter(Boolean).join(' · ') || 'Plavba';
  const input = key => document.getElementById('j-'+key);

  function row(label, value) {
    return `<div class="j-row"><span>${label}</span><b>${value}</b></div>`;
  }

  function totals(stats) {
    function covered(key, format) {
      const n = stats.known[key];
      return format(stats[key]) + (n && n !== stats.count ? ` <small>(${n} z ${stats.count})</small>` : '');
    }
    return `<div class="hero j-summary">
      <div class="j-pair">
        <div>Potvrzené plavby<strong class="num">${stats.count}</strong></div>
        <div>Ruční odhad<strong>${covered('manualKm',km)}</strong></div>
      </div>
      ${row('Měřená délka',missing)}
      ${row('Celkový čas',covered('elapsed',duration))}
      ${row('Doba pohybu',covered('moving',duration))}
    </div>`;
  }

  function card(ctx, item, deleted=false) {
    const id = Number(item.id);
    const metrics = [
      item.manualKm == null ? '' : 'Odhad '+km(item.manualKm),
      item.elapsed == null ? '' : 'Celkem '+duration(item.elapsed),
      item.moving == null ? '' : 'Pohyb '+duration(item.moving)
    ].filter(Boolean);
    return `<article class="card j-record">
      <div class="eyebrow">${ctx.esc(dateLabel(item.date))}</div>
      <h3>${ctx.esc(name(item))}</h3>
      ${item.stops.length ? `<div class="muted">Zastávky · ${ctx.esc(item.stops.join(' · '))}</div>` : ''}
      ${metrics.length ? `<p>${ctx.esc(metrics.join(' · '))}</p>` : ''}
      ${item.note ? `<p class="j-note">${ctx.esc(item.note)}</p>` : ''}
      ${item.changes ? `<p class="j-note">Změny · ${ctx.esc(item.changes)}</p>` : ''}
      <div class="j-tools">
        ${deleted ? button(ctx,`restore-${id}`,'Obnovit','check') :
        button(ctx,`edit-${id}`,'Upravit','edit','ghost') +
        button(ctx,`delete-${id}`,'Smazat','trash','ghost')}
      </div>
    </article>`;
  }

  function render(ctx) {
    const journal = getJournal(ctx);
    const entries = byPeriod(journal.entries,journal.period)
      .sort((a,b) => b.date.localeCompare(a.date) || b.id-a.id);
    const removed = journal.entries.filter(item => item.deleted).length;
    const hasPlan = !!(ctx.state.plan && ctx.state.plan.length);
    const periods = Object.keys(periodNames).map(key =>
      `<button type="button" class="chip${key === journal.period ? ' active' : ''}" aria-pressed="${key === journal.period}" data-action="j-period-${key}">${periodNames[key]}</button>`
    ).join('');
    return `<section class="stack j-page">
      <div class="row between"><h1>Deník</h1>${button(ctx,'profile','Moje karta','user','ghost')}</div>
      ${journal.nickname ? `<div class="muted">${ctx.esc(journal.nickname)} · Jen v tomto zařízení</div>` : ''}
      <div class="chips">${periods}</div>
      ${totals(summary(entries))}
      <div class="muted">Časy i odhady zadáváš ručně. Započtou se jen vyplněné hodnoty. Tato verze neměří trasu.</div>
      ${button(ctx,'new','Přidat zápis','plus','primary')}
      ${hasPlan ? button(ctx,'plan','Vybrat etapu z plánu','list') : ''}
      ${entries.length ? `<h2>Zápisy</h2>${entries.map(item => card(ctx,item)).join('')}` :
        `<div class="card"><strong>${journal.period === 'all' ? 'Zatím bez zápisů' : 'Za toto období zatím nic'}</strong>
          <p class="muted">${journal.period === 'all' ? 'Po plavbě přidej vzpomínku nebo potvrď etapu z plánu.' :
            'Starší zápisy a plavby bez data najdeš pod volbou Vše.'}</p></div>`}
      <div class="j-tools">${entries.length ? button(ctx,'export','Výpis JSON','download','ghost') : ''}
      ${button(ctx,'trash',`Koš (${removed})`,'trash','ghost')}</div>
    </section>`;
  }

  function field(ctx, key, title, value, options='') {
    const attrs = `id="j-${key}" autocomplete="off"`;
    const content = ctx.esc(value == null ? '' : String(value));
    const control = options === 'multiline' ?
      `<textarea ${attrs} rows="3" maxlength="4000">${content}</textarea>` :
      `<input ${attrs} value="${content}" ${options || 'type="text" maxlength="160"'}>`;
    return `<label class="field">${title}${control}</label>`;
  }

  function checkbox(key, title) {
    return `<label class="j-check"><input type="checkbox" id="j-${key}"><span>${title}</span></label>`;
  }

  function edit(ctx, original, saved, action) {
    const data = saved || (original ? route(original) : {stops:[]});
    const day = localDay();
    ctx.sheet(saved ? 'Upravit zápis' : 'Nový zápis',`<div class="stack j-form">
      ${original ? `<div class="card">Původní plán<br><strong>${ctx.esc(name(original))}</strong>
        ${original.stops.length ? `<p>${ctx.esc(original.stops.join(' · '))}</p>` : ''}
        <div class="muted">Dole uprav skutečný průběh. Plán zůstane beze změny.</div></div>` : ''}
      ${field(ctx,'date','Datum plavby · volitelné',saved ? data.date : day,`type="date" max="${day}"`)}
      ${field(ctx,'river','Řeka',data.river)}
      <div class="j-pair">${field(ctx,'from','Start',data.from)}${field(ctx,'to','Cíl',data.to)}</div>
      ${field(ctx,'stops','Zastávky · každá na nový řádek',data.stops.join('\n'),'multiline')}
      ${original ? field(ctx,'changes','Co se změnilo oproti plánu?',data.changes,'multiline') : ''}
      ${field(ctx,'manualKm','Ruční odhad délky (km)',data.manualKm,'inputmode="decimal" maxlength="10"')}
      <div class="j-pair">
        ${field(ctx,'elapsed','Celkem (min)',data.elapsed,'inputmode="numeric" maxlength="7"')}
        ${field(ctx,'moving','Pohyb (min)',data.moving,'inputmode="numeric" maxlength="7"')}
      </div>
      <div class="muted">Celkový čas zahrnuje i pauzy. Neznámé údaje nech prázdné.</div>
      ${field(ctx,'note','Poznámka',data.note,'multiline')}
      ${checkbox('confirmed','Potvrzuji, že zápis včetně změn odpovídá skutečnému průběhu plavby.')}
      ${button(ctx,action,'Uložit zápis','check','primary')}
    </div>`);
  }

  function finish(ctx,changes,message) {
    const previous = ctx.state.journal;
    ctx.state.journal = {...previous,...changes};
    let saved = false;
    try {
      saved = ctx.save() !== false;
    } catch (error) {
      ctx.toast('Deník se nepodařilo uložit. Zkontroluj úložiště telefonu.');
    }
    if (!saved) {
      ctx.state.journal = previous;
      return;
    }
    if (message) ctx.close();
    ctx.render();
    if (message) ctx.toast(message);
  }

  function writeEntry(ctx,journal,item,message) {
    const entries = journal.entries.slice();
    const index = entries.findIndex(e => e.id === item.id);
    if (index < 0) entries.push(item);
    else entries[index] = item;
    const period = item.deleted || byPeriod([item],journal.period).length ? journal.period : 'all';
    finish(ctx,{entries,period},message);
  }

  function store(ctx, journal, plan, existing) {
    const confirmation = input('confirmed');
    if (!confirmation) return;
    const fields = {confirmed:confirmation.checked};
    for (const key of ['date','river','from','to','stops','changes','note',...values]) {
      const control = input(key);
      if (control) fields[key] = control.value;
    }
    let item;
    try {
      item = entry(fields,plan);
    } catch (error) {
      ctx.toast(error.message);
      return;
    }
    item.id = existing ? existing.id : journal.entries.reduce((max,e) => Math.max(max,e.id),0) + 1;
    writeEntry(ctx,journal,item,'Uloženo v deníku');
  }

  const exportOptions = {
    summary:'Souhrn období',
    date:'Data plaveb',
    route:'Řeky, místa a zastávky',
    details:'Ruční odhady v km a časy v minutách',
    note:'Poznámky'
  };

  function showExport(ctx, journal, preview) {
    const entries = byPeriod(journal.entries,journal.period);
    if (!entries.length) return ctx.toast('Ve vybraném období nejsou žádné zápisy.');
    if (!preview) {
      return ctx.sheet('Vlastní výpis',`<div class="stack j-form">
        <b>${periodNames[journal.period]} · Počet zápisů ${entries.length}</b>
        <div class="muted">Přezdívka, původní plán, změny, koš, GPS stopy a přílohy se do výpisu nepřidají.</div>
        ${Object.keys(exportOptions).map(key => checkbox('out-'+key,exportOptions[key])).join('')}
        ${button(ctx,'preview','Zkontrolovat obsah','list','primary')}
      </div>`);
    }
    const selected = {};
    for (const key of Object.keys(exportOptions)) {
      const option = input('out-'+key);
      if (!option) return;
      selected[key] = option.checked;
    }
    let text;
    try {
      text = exportJSON(entries,selected);
    } catch (error) {
      return ctx.toast(error.message);
    }
    ctx.sheet('Náhled výpisu',`<div class="stack j-form">
      <div class="warn">Zkontroluj místa i osobní údaje v textu. Zvolená složka se může synchronizovat do cloudu.</div>
      <pre id="j-preview">${ctx.esc(text)}</pre>
      ${button(ctx,'download','Uložit JSON','download','primary')}${button(ctx,'export','Změnit výběr')}
    </div>`);
  }

  function click(action,ctx) {
    const journal = getJournal(ctx);
    const plan = ctx.state.plan || [];
    const [,op,arg] = action.split('-');
    const item = journal.entries.find(e => e.id === Number(arg));
    switch (op) {
      case 'period':
        if (!Object.prototype.hasOwnProperty.call(periodNames,arg)) return;
        return finish(ctx,{period:arg});
      case 'profile':
        return ctx.sheet('Moje karta',`<div class="stack j-form">
          ${field(ctx,'nickname','Přezdívka · volitelná',journal.nickname,'maxlength="40"')}
          <div class="muted">Bez veřejného profilu. Zápisy může číst i někdo další s přístupem k telefonu.</div>
          ${button(ctx,'nickname','Uložit kartu','check','primary')}
          <h3>Moje zkratky</h3>${button(ctx,'new','Nový zápis','plus')}
          ${plan.length ? button(ctx,'plan','Zapsat etapu','list') : ''}
          ${button(ctx,'export','Výpis období','download')}${button(ctx,'trash','Koš','trash')}
        </div>`);
      case 'nickname':
        if (!input('nickname')) return;
        return finish(ctx,{nickname:clean(input('nickname').value).slice(0,40)},'Karta uložena');
      case 'new': return edit(ctx,null,null,'save');
      case 'plan':
        return ctx.sheet('Vybrat etapu',`<div class="stack j-form">
          <div class="muted">Každou etapu potvrď zvlášť. Vynechanou etapu nezapisuj.</div>
          ${plan.map((stage,i) => button(ctx,`stage-${i}`,`${i+1}. ${ctx.esc(name(stage))}`)).join('')}
        </div>`);
      case 'stage':
        if (plan[arg]) return edit(ctx,route(plan[arg]),null,`confirm-${arg}`);
        return;
      case 'confirm':
        if (plan[arg]) return store(ctx,journal,plan[arg]);
        return;
      case 'save': return store(ctx,journal,null);
      case 'edit':
        if (item && active(item)) return edit(ctx,item.plan,item,`update-${item.id}`);
        return;
      case 'update':
        if (item && active(item)) return store(ctx,journal,item.plan,item);
        return;
      case 'delete':
        if (!item || !active(item)) return;
        return ctx.sheet('Přesunout do koše?',`<div class="stack j-form">
          <strong>${ctx.esc(name(item))} · ${ctx.esc(dateLabel(item.date))}</strong>
          <div>Ze souhrnů ubude jedna plavba. Zápis i poznámku můžeš obnovit z koše. Uložené výpisy zůstanou beze změny.</div>
          ${totals(summary([item]))}
          ${button(ctx,`remove-${item.id}`,'Přesunout do koše','trash','primary')}
          ${button(ctx,'cancel','Ponechat zápis')}
        </div>`);
      case 'remove':
        if (!item || !active(item)) return;
        return writeEntry(ctx,journal,{...item,deleted:true},'Zápis přesunut do koše');
      case 'cancel': return ctx.close();
      case 'trash': {
        const deleted = journal.entries.filter(e => e.deleted);
        return ctx.sheet('Koš',`<div class="stack j-form">${deleted.length ?
          deleted.map(e => card(ctx,e,true)).join('') : 'Koš je prázdný.'}</div>`);
      }
      case 'restore': {
        if (!item || !item.deleted) return;
        const restored = {...item};
        delete restored.deleted;
        return writeEntry(ctx,journal,restored,'Zápis obnoven');
      }
      case 'export': return showExport(ctx,journal,false);
      case 'preview': return showExport(ctx,journal,true);
      case 'download': {
        const preview = input('preview');
        if (preview) return ctx.exportText('vodni-cesty-denik.json',preview.textContent);
        return;
      }
    }
  }

  const api = {render,click,entry,summary,byPeriod,localDay,exportJSON};
  if (typeof window !== 'undefined') window.Journal = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
