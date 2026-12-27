const test = require('node:test');
const assert = require('node:assert/strict');
const Plan = require('../app/assets/plan.js');

function context() {
  const river = 'Ohře';
  return {
    state:{river,plan:[],running:0,cursor:4},
    stations:[{river,name:'A',id:'1'}, {river,name:'B',id:'2'}, {river:'Vltava',name:'A',id:'3'}],
    esc:s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),
    icon:()=>'', save(){this.saved = true;}, render(){this.html=Plan.list(this);},
    sheet(title,html){this.modal=html;}, close(){this.modal='';},toast(value){this.toastText=value;}
  };
}
const plan = [
  {river:'Ohře',from:'A',to:'B',stops:['První','Druhá','Třetí']},
  {river:'Ohře',from:'B',to:'C',stops:[]}
];
function setup() {
  const ctx = context();
  ctx.state.plan = structuredClone(plan);
  return ctx;
}
function form(t, fields) {
  const previous = global.document;
  const elements = {};
  for (const [k,v] of Object.entries(fields)) elements['p-'+k] = {value:v};
  global.document = {getElementById(id){return elements[id] || null;}};
  t.after(() => {
    if (previous) global.document=previous;
    else delete global.document;
  });
  return elements;
}

test('Prázdný plán a nový start podle řeky z mapy, stanice nejsou nástupy', t=>{
  const ctx = context();
  assert.match(Plan.list(ctx),/Moje etapy/);
  assert.match(Plan.list(ctx),/p-new/);
  Plan.open(ctx,ctx.stations[0],null);
  assert.match(ctx.modal,/value="A"/);
  assert.match(ctx.modal,/p-pick-to-1/);
  assert.doesNotMatch(ctx.modal,/p-pick-to-2/);
  assert.match(ctx.modal,/přístup/i);
  const fields = form(t,{from:'A',to:'',stops:'Název místa'});
  Plan.click('p-pick-to-1',ctx);
  assert.equal(fields['p-to'].value,'B');
  Plan.click('p-save',ctx);
  assert.deepEqual(ctx.state.plan,[{river:'Ohře',from:'A',to:'B',stops:['Název místa']}]);
  assert.equal(ctx.state.cursor,0);
  assert.equal(ctx.state.river,'Ohře');
  assert.ok(ctx.saved);
  assert.deepEqual(ctx.state.planUndo,[]);
  Plan.click('p-undo',ctx);
  assert.deepEqual(ctx.state.plan,[]);
});

test('Vlastní start i cíl, automatické navázání jen na stejné řece', t=>{
  const ctx = setup();
  Plan.open(ctx,null,null);
  assert.match(ctx.modal,/value="C"/);
  ctx.state.river = 'Vltava';
  Plan.click('p-new',ctx);
  assert.doesNotMatch(ctx.modal,/value="C"/);
  form(t,{from:' Jinde ',to:' Cíl ',stops:'\n Zastávka \n'});
  Plan.click('p-save',ctx);
  assert.deepEqual(ctx.state.plan[2],{river:'Vltava',from:'Jinde',to:'Cíl',stops:['Zastávka']});
  assert.match(ctx.html,/nenavazuje/);
});

test('Nesmí vzniknout etapa se dvěma různými řekami nebo prázdným cílem', t=>{
  const ctx = context();
  Plan.open(ctx,ctx.stations[0],ctx.stations[2]);
  assert.equal(ctx.modal,undefined);
  assert.ok(ctx.toastText);
  form(t,{from:'A',to:'  ',stops:''});
  Plan.click('p-new',ctx);
  Plan.click('p-save',ctx);
  assert.deepEqual(ctx.state.plan,[]);
  assert.equal(ctx.state.cursor,4);
});

test('Úprava pořadí oběma směry a návrat o krok i po novém načtení',()=>{
  const ctx = setup();
  Plan.click('p-down-0',ctx);
  assert.deepEqual(ctx.state.plan,[plan[1],plan[0]]);
  assert.deepEqual(ctx.state.planUndo,plan);
  ctx.state = JSON.parse(JSON.stringify(ctx.state));
  Plan.click('p-undo',ctx);
  assert.deepEqual(ctx.state.plan,plan);
  Plan.click('p-up-1',ctx);
  assert.deepEqual(ctx.state.plan,[plan[1],plan[0]]);
});

test('Rozdělení v zastávce zachová pořadí obou stran a čerstvý vlastní bod rozdělí za nimi',t=>{
  const ctx = setup();
  const inputs = form(t,{place:'druha'});
  Plan.click('p-split-0',ctx);
  assert.match(ctx.modal,/zastáv/i);
  Plan.click('p-divide-0',ctx);
  assert.deepEqual(ctx.state.plan,plan);
  Plan.click('p-apply',ctx);
  assert.deepEqual(ctx.state.plan,[
    {...plan[0],to:'Druhá',stops:['První']},
    {...plan[0],from:'Druhá',stops:['Třetí']},plan[1]
  ]);
  assert.deepEqual(ctx.state.planUndo,plan);
  Plan.click('p-undo',ctx);
  inputs['p-place'].value='Nové místo';
  Plan.click('p-split-0',ctx);
  Plan.click('p-divide-0',ctx);
  Plan.click('p-apply',ctx);
  assert.deepEqual(ctx.state.plan[0].stops,plan[0].stops);
  assert.deepEqual(ctx.state.plan[1].stops,[]);
});

test('Změna cíle zkrátí etapu až po náhledu a varuje před nenavazujícím startem',t=>{
  const ctx = setup();
  form(t,{place:'Druhá'});
  Plan.click('p-end-0',ctx);
  Plan.click('p-shorten-0',ctx);
  assert.match(ctx.modal,/Třetí/);
  assert.match(ctx.modal,/nenavazuje/);
  assert.deepEqual(ctx.state.plan,plan);
  Plan.click('p-apply',ctx);
  assert.deepEqual(ctx.state.plan,[{...plan[0],to:'Druhá',stops:['První']},plan[1]]);
  assert.equal(ctx.state.cursor,0);
});

test('Zastávky nelze zdvojit, upravit lze i jejich pořadí a názvy',t=>{
  const ctx = setup();
  const inputs = form(t,{place:'prvni',from:'A',to:'B',stops:'Třetí\nPrvní'});
  Plan.click('p-stop-0',ctx);
  Plan.click('p-add-0',ctx);
  assert.deepEqual(ctx.state.plan,plan);
  inputs['p-place'].value='Další';
  Plan.click('p-add-0',ctx);
  assert.deepEqual(ctx.state.plan[0].stops,[...plan[0].stops,'Další']);
  Plan.click('p-edit-0',ctx);
  Plan.click('p-update-0',ctx);
  Plan.click('p-apply',ctx);
  assert.deepEqual(ctx.state.plan[0].stops,['Třetí','První']);
});

test('Odebrání je až po potvrzení a stejný náhled nelze použít dvakrát',()=>{
  const ctx = setup();
  Plan.click('p-delete-0',ctx);
  assert.match(ctx.modal,/První/);
  assert.match(ctx.modal,/p-apply/);
  assert.deepEqual(ctx.state.plan,plan);
  Plan.click('p-apply',ctx);
  Plan.click('p-apply',ctx);
  assert.deepEqual(ctx.state.plan,[plan[1]]);
  Plan.click('p-undo',ctx);
  assert.deepEqual(ctx.state.plan,plan);
});

test('Probíhající plavbu nelze změnit ani dříve otevřeným náhledem',()=>{
  const ctx = setup();
  Plan.click('p-delete-0',ctx);
  ctx.state.running = 123;
  ctx.state.planUndo = [];
  Plan.open(ctx,null,null);
  for (const action of ['p-apply','p-down-0','p-up-1','p-save','p-undo','p-add-0']) Plan.click(action,ctx);
  assert.deepEqual(ctx.state.plan,plan);
  assert.equal(ctx.state.cursor,4);
  assert.equal(ctx.saved,undefined);
  assert.doesNotMatch(Plan.list(ctx),/data-action="p-/);
});

test('Všechny názvy ve formuláři, přehledu i potvrzení se escapují',()=>{
  const ctx = setup();
  ctx.state.plan[0].from = '"><img src=x>';
  ctx.state.plan[0].stops = ['</textarea><script>1</script>'];
  Plan.click('p-edit-0',ctx);
  assert.doesNotMatch(ctx.modal+Plan.list(ctx),/<img|<script/);
  assert.match(ctx.modal,/&lt;img/);
  Plan.click('p-delete-0',ctx);
  assert.doesNotMatch(ctx.modal,/<img|<script/);
});

test('Nezdařené uložení zachová aktivní formulář, původní plán a možnost opakovat změnu', t=>{
  const ctx=setup();
  const inputs=form(t,{from:'C',to:'D',stops:'Poznámka'});
  const old=structuredClone(ctx.state);
  const oldPlan=ctx.state.plan;
  Plan.click('p-new',ctx);
  const modal=ctx.modal;
  ctx.save=()=>{ctx.toast('Chyba úložiště');return false;};
  Plan.click('p-save',ctx);
  assert.deepEqual(ctx.state,old);
  assert.equal(ctx.state.plan,oldPlan);
  assert.equal(ctx.modal,modal);
  assert.equal(ctx.html,undefined);
  assert.equal(ctx.toastText,'Chyba úložiště');
  assert.equal(inputs['p-stops'].value,'Poznámka');
  ctx.save=()=>true;
  Plan.click('p-save',ctx);
  assert.equal(ctx.state.plan.length,3);
  assert.equal(ctx.state.plan[2].to,'D');
  assert.deepEqual(ctx.state.planUndo,old.plan);
});

test('Po odmítnutí smazání funguje náhled znovu a po chybě návratu zůstane krok zpět',()=>{
  const ctx=setup();
  ctx.state.planUndo=[];
  ctx.state.checks={access:true,measurement:true};
  const old=structuredClone(ctx.state);
  Plan.click('p-delete-0',ctx);
  let fail=true;
  ctx.save=()=>!fail;
  Plan.click('p-apply',ctx);
  assert.deepEqual(ctx.state,old);
  assert.match(ctx.modal,/p-apply/);
  fail=false;
  Plan.click('p-apply',ctx);
  assert.deepEqual(ctx.state.checks,{});
  ctx.state.checks.access=true;
  const removed=structuredClone(ctx.state);
  assert.deepEqual(removed.plan,[plan[1]]);
  fail=true;
  Plan.click('p-undo',ctx);
  assert.deepEqual(ctx.state,removed);
  fail=false;
  Plan.click('p-undo',ctx);
  assert.deepEqual(ctx.state.plan,plan);
  assert.deepEqual(ctx.state.checks,{});
});

test('Kontrola před odjezdem se vynuluje při přesunu i při návratu',()=>{
  const ctx=setup();
  ctx.state.checks={access:true};
  Plan.click('p-down-0',ctx);
  assert.deepEqual(ctx.state.checks,{});
  ctx.state.checks.measurement=true;
  Plan.click('p-undo',ctx);
  assert.deepEqual(ctx.state.checks,{});
});

test('Řeku lze změnit bez přenosu stanic a bez ztráty rozepsaných údajů druhé řeky',t=>{
  const ctx=setup();
  const fields=form(t,{from:'C', to:'Rozpracováno',stops:'Jedna\nDvě'});
  Plan.click('p-new',ctx);
  assert.match(ctx.modal,/p-river-ohre/);
  assert.match(ctx.modal,/p-river-vltava/);
  Plan.click('p-river-vltava',ctx);
  assert.match(ctx.modal,/p-pick-from-2/);
  assert.doesNotMatch(ctx.modal,/p-pick-from-0|value="C"|Rozpracováno|Jedna/);
  fields['p-from'].value='Vlastní start';
  fields['p-to'].value='Vlastní cíl';
  fields['p-stops'].value='Zastávka';
  Plan.click('p-river-ohre',ctx);
  assert.match(ctx.modal,/value="C"/);
  assert.match(ctx.modal,/Rozpracováno/);
  assert.match(ctx.modal,/Jedna\nDvě/);
  fields['p-from'].value='C';
  fields['p-to'].value='Rozpracováno';
  fields['p-stops'].value='Jedna\nDvě';
  Plan.click('p-river-vltava',ctx);
  assert.match(ctx.modal,/Vlastní start/);
  assert.match(ctx.modal,/Vlastní cíl/);
  assert.match(ctx.modal,/Zastávka/);
  fields['p-from'].value='Vlastní start';
  fields['p-to'].value='Vlastní cíl';
  fields['p-stops'].value='Zastávka';
  assert.equal(ctx.saved,undefined);
  Plan.click('p-save',ctx);
  assert.equal(ctx.state.river,'Ohře');
  assert.deepEqual(ctx.state.plan[2],{river:'Vltava',from:'Vlastní start',to:'Vlastní cíl',stops:['Zastávka']});
});
