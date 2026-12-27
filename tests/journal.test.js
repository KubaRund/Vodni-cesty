const test = require('node:test');
const assert = require('node:assert/strict');
const J = require('../app/assets/journal.js');

const today = '2026-03-01';
const stage = {river:'Řeka', from:'A', to:'B', stops:['Přestávka']};
const draft = {river:'Řeka', from:'A', to:'B', stops:'Přestávka', date:today, confirmed:true};

test('Plán ani poznámka se samy nezapočtou, chybějící údaje nejsou nuly', () => {
  const entry = J.entry({...draft, plannedKm:29, track:[1]}, {...stage, km:29}, today);
  assert.deepEqual(J.summary([entry, stage, {...entry, confirmed:false}]), {
    count:1, measuredKm:null, manualKm:null, elapsed:null, moving:null,
    known:{manualKm:0, elapsed:0, moving:0}
  });
  assert.deepEqual(entry.plan, stage);
  assert.equal(entry.track, undefined);
  assert.equal(J.summary([{...entry, deleted:true}]).count, 0);
});

test('Ruční vzdálenost, doba pohybu a celkový čas se sčítají nezávisle', () => {
  const a = J.entry({...draft, manualKm:'3,25', elapsed:'120', moving:'70'}, null, today);
  const b = J.entry({...draft, manualKm:'1.2', moving:'10'}, null, today);
  const c = J.entry({...draft, elapsed:'20'}, null, today);
  assert.deepEqual(J.summary([a,b,c]), {
    count:3, measuredKm:null, manualKm:4.45, elapsed:140, moving:80,
    known:{manualKm:2, elapsed:2, moving:2}
  });
});

test('Potvrzení, datum i vstupy se ověří ještě před uložením', () => {
  for (const invalid of [{confirmed:false}, {confirmed:'true'}, {date:'2026-02-29'},
    {date:'2026-03-02'}, {date:'1.3.2026'}, {elapsed:'10', moving:'11'},
    {elapsed:'-2'}, {moving:'2.2'}, {manualKm:'1e2'}, {manualKm:'NaN'}, {manualKm:'-1'},
    {manualKm:'3 km'}, {river:'', from:'', to:'', note:''}]) {
    assert.throws(() => J.entry({...draft,...invalid}, null, today));
  }
});

test('Změny etapy nezmění původní plán ani jeho uložený otisk', () => {
  const original = {...stage, stops:[...stage.stops]};
  const entry = J.entry({...draft, to:'C', stops:'Pauza\nJídlo', changes:'Změna cíle'}, original, today);
  assert.deepEqual(original,stage);
  original.stops.push('Další zastávka');
  assert.deepEqual(entry.plan,stage);
  assert.equal(entry.to,'C');
  assert.deepEqual(entry.stops,['Pauza','Jídlo']);
  assert.equal(entry.changes,'Změna cíle');
});

test('Měsíc a rok podle místního dne, nedatované pouze ve všech, koš mimo přehledy', () => {
  const entries = [today, '2026-02-28','2025-03-01',''].map(date => J.entry({...draft,date},null,today));
  entries.push({...entries[0],deleted:true});
  assert.equal(J.byPeriod(entries,'all',today).length,4);
  assert.equal(J.byPeriod(entries,'month',today).length,1);
  assert.equal(J.byPeriod(entries,'year',today).length,2);
  assert.equal(J.localDay(new Date(2026,0,1,0,1)), '2026-01-01');
});

test('Výpis vyžaduje volbu a obsahuje jen vybraná pole bez plánu, GPS a příloh', () => {
  const a = {...J.entry({...draft,note:'Poznámka',manualKm:'4'},stage,today),
    id:45, track:'citlivé', files:['citlivé'], nickname:'citlivé'};
  const entries = [a, {...a, deleted:true, note:'Smazáno'}];
  assert.throws(() => J.exportJSON(entries, {}));
  const compact = JSON.parse(J.exportJSON(entries, {summary:true}));
  assert.equal(compact.summary.count,1);
  assert.equal(compact.entries, undefined);
  assert.doesNotMatch(JSON.stringify(compact),/Řeka|Poznámka|2026|citlivé/);
  const chosen = J.exportJSON(entries, {note:true, date:true});
  assert.deepEqual(JSON.parse(chosen).entries,[{date:today,note:'Poznámka'}]);
  const full = J.exportJSON(entries,{summary:true, note:true, date:true, route:true, details:true});
  assert.doesNotMatch(full,/citlivé|Smazáno|"plan"|"id"/);
  assert.match(full,/Řeka/);
});

function context() {
  return {
    state:{plan:[stage]}, saves:0, save(){this.saves++;}, render(){this.html=J.render(this);},
    sheet(title,html){this.modal=html;}, close(){this.modal='';},
    toast(message){this.message=message;}, icon(){return '';},
    esc(value){return String(value).replaceAll('&','&amp;').replaceAll('<','&lt;')
      .replaceAll('>','&gt;').replaceAll('"','&quot;');},
    exportText(name, data){this.file={name,data};}
  };
}

test('Deník funguje s čistým úložištěm a text zápisu se vykreslí bezpečně', () => {
  const ctx = context();
  ctx.render();
  assert.match(ctx.html,/<h1>Deník<\/h1>/);
  assert.doesNotMatch(ctx.html,/0 km/);
  const script = '<img src=x onerror=alert(1)>';
  ctx.state.journal.entries = [{...J.entry({...draft,river:script,note:script},null,today),id:1}];
  ctx.render();
  J.click('j-edit-1',ctx);
  assert.doesNotMatch(ctx.html + ctx.modal,/<img/);
  assert.match(ctx.html,/&lt;img/);
  assert.match(ctx.modal,/&lt;img/);
});

test('Koš má náhled před potvrzením, přetrvá přes nové načtení a umí obnovit zápis', () => {
  const ctx = context();
  ctx.render();
  ctx.state.journal.entries = [{...J.entry(draft,null,today),id:1}];
  J.click('j-delete-1',ctx);
  assert.match(ctx.modal,/Řeka/);
  assert.equal(ctx.saves,0);
  J.click('j-remove-1',ctx);
  assert.equal(ctx.saves,1);
  ctx.state = JSON.parse(JSON.stringify(ctx.state));
  assert.equal(J.summary(ctx.state.journal.entries).count,0);
  J.click('j-trash',ctx);
  assert.match(ctx.modal,/j-restore-1/);
  J.click('j-restore-1',ctx);
  assert.equal(J.summary(ctx.state.journal.entries).count,1);
});

function controls(t, fields) {
  const previous = global.document;
  global.document = {getElementById(id) { return fields[id.slice(2)] || null; }};
  t.after(() => {
    if (previous) global.document = previous;
    else delete global.document;
  });
}

test('Výběr etapy, potvrzení změn, opakované uložení a úprava jednoho zápisu', t => {
  const ctx = context();
  ctx.render();
  J.click('j-plan',ctx);
  assert.match(ctx.modal,/j-stage-0/);
  J.click('j-stage-0',ctx);
  assert.match(ctx.modal,/value="Řeka"/);
  assert.match(ctx.modal,/j-confirm-0/);
  assert.doesNotMatch(ctx.modal,/checked/);
  const fields = {river:{value:'Řeka'},from:{value:'A'},to:{value:'C'},
    confirmed:{checked:false}, manualKm:{value:'4,2'},changes:{value:'Změna cíle'}};
  controls(t,fields);
  J.click('j-confirm-0',ctx);
  assert.equal(ctx.saves,0);
  assert.match(ctx.message,/Potvrď/);
  fields.confirmed.checked = true;
  J.click('j-confirm-0',ctx);
  assert.equal(ctx.saves,1);
  const entries = ctx.state.journal.entries;
  assert.equal(entries.length,1);
  assert.equal(entries[0].to,'C');
  assert.equal(entries[0].manualKm,4.2);
  assert.equal(entries[0].plan.to,'B');
  assert.equal(ctx.state.plan[0].to,'B');
  delete fields.confirmed;
  J.click('j-confirm-0',ctx);
  assert.equal(ctx.state.journal.entries.length,1);
  J.click('j-edit-1',ctx);
  assert.match(ctx.modal,/Změna cíle/);
  fields.confirmed = {checked:true};
  fields.manualKm.value = '';
  J.click('j-update-1',ctx);
  const updated = ctx.state.journal.entries;
  assert.equal(updated.length,1);
  assert.equal(updated[0].manualKm,null);
  assert.equal(updated[0].plan.to,'B');
  assert.equal(entries[0].manualKm,4.2);
});

test('Výběr výpisu, náhled před exportem a výslovné uložení stejného obsahu', t => {
  const ctx = context();
  ctx.render();
  ctx.state.journal.entries = [{...J.entry({...draft,note:'Soukromí'},null,today),id:1}];
  const fields = {};
  for (const key of ['summary','date','route','details','note']) fields['out-'+key] = {checked:false};
  controls(t, fields);
  J.click('j-export',ctx);
  assert.doesNotMatch(ctx.modal,/checked/);
  J.click('j-preview',ctx);
  assert.match(ctx.message,/Nejdřív vyber/);
  fields['out-summary'].checked = true;
  J.click('j-preview',ctx);
  assert.match(ctx.modal,/j-download/);
  assert.doesNotMatch(ctx.modal,/Soukromí/);
  assert.equal(ctx.file,undefined);
  const expected = J.exportJSON(ctx.state.journal.entries,{summary:true});
  assert.ok(ctx.modal.includes(ctx.esc(expected)));
  fields.preview = {textContent:expected};
  J.click('j-download',ctx);
  assert.equal(ctx.file.data,expected);
  assert.equal(ctx.file.name,'vodni-cesty-denik.json');
});

test('Chyba úložiště ponechá zápis otevřený a obnovené uložení ho nevytvoří dvakrát',t=>{
  const ctx=context();
  ctx.render();
  ctx.state.journal.period='month';
  const fields={confirmed:{checked:true},river:{value:'Řeka'},note:{value:'Rozepsaná poznámka'}};
  controls(t,fields);
  const old=structuredClone(ctx.state);
  J.click('j-stage-0',ctx);
  const modal=ctx.modal;
  ctx.save=()=>{ctx.toast('Chyba zápisu');return false;};
  J.click('j-confirm-0',ctx);
  assert.deepEqual(ctx.state,old);
  assert.equal(ctx.modal,modal);
  assert.equal(ctx.message,'Chyba zápisu');
  assert.equal(fields.note.value,'Rozepsaná poznámka');
  ctx.save=()=>true;
  J.click('j-confirm-0',ctx);
  assert.equal(ctx.state.journal.entries.length,1);
  assert.equal(ctx.state.journal.entries[0].note,fields.note.value);
  assert.equal(ctx.state.journal.period,'all');
});

test('Odmítnuté úpravy, koš, obnova, přezdívka a období nemění předchozí stav ani nezavřou dialog',t=>{
  const ctx=context();
  ctx.render();
  const fields={confirmed:{checked:true},river:{value:'Jiná'},note:{value:'Nová'},nickname:{value:'Přezdívka'}};
  controls(t,fields);
  ctx.state.journal.entries=[{...J.entry(draft,null,today),id:1}];
  ctx.state.journal.period='month';
  ctx.save=()=>{ctx.toast('Chyba zápisu');return false;};
  for (const [view,action] of [['j-edit-1','j-update-1'],['j-delete-1','j-remove-1'],['j-profile','j-nickname'],
    [null,'j-period-year'],['j-trash','j-restore-1']]) {
    if (view === 'j-trash') ctx.state.journal.entries[0].deleted=true;
    if (view) J.click(view,ctx);
    const old=structuredClone(ctx.state);
    const modal=ctx.modal;
    ctx.message='';
    J.click(action,ctx);
    assert.deepEqual(ctx.state,old,action);
    assert.equal(ctx.modal,modal,action);
    assert.equal(ctx.message,'Chyba zápisu',action);
  }
});
