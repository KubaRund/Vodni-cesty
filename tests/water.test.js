'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Water = require('../app/assets/water.js');

const s = {id:'0-203-1-111000', name:'Pokus <x>', river:'Vltava', profile:'307156'};
const nowMs = Date.parse('2026-12-27T20:00:00Z');
const sample = (tsConID,unit,value,mins,affected=0) => ({
  tsConID, unit, tsData:[{dt:new Date(nowMs + mins * 60000).toISOString(), value, affected}]
});
const data = {objList:[{objID:s.id, tsList:[
  sample('H','CM',0,-2), sample('Q','M3_S',5.25,-90), sample('TH','0C',4,-4,1),
  sample('H_F','CM',999,60)
]}]};
const ctx = {
  raw:{[s.id]:data}, received:{[s.id]:nowMs}, nowMs, online:true, loading:new Set(),
  esc:value=>String(value).replace(/</g,'&lt;').replace(/>/g,'&gt;'), icon:()=>''
};
const actions = html => Array.from(html.matchAll(/data-action=["']([^"']+)["']/g), m=>m[1]);

test('missing station leads to the map, never an unusable request', () => {
  assert.deepEqual(actions(Water.card(ctx,null)),['nav-map']);
});

test('card shows three measurements in Czech time, flags risks, omits model', () => {
  const html = Water.card(ctx,s);
  for (const re of [/Pokus &lt;x&gt;/,/Vltava/,/20:58/,/19:30/,/20:56/,/5,25/,/\b0\b/,/m³\/s/,/°C/,/staré/i,/ovlivně/i]) assert.match(html,re);
  assert.doesNotMatch(html,/<x>|999|href=/);
  for (const a of ['refresh-', 'station-']) assert.ok(actions(html).includes(a+s.id));
});

test('details separate forecast, observation and fetch, identify the license and reference points', () => {
  const html = Water.detail(ctx,s);
  for (const re of [/20:58/,/staženo/i,/21:00/,/platnost/i,/22:00/,/model/i,/999/,/ČHMÚ/,/CC BY 4.0/,/307156/,/přístup/i,/sjízdnost/i]) assert.match(html,re);
  assert.doesNotMatch(html,/href=|<x>/);
  for (const a of ['refresh-', 'start-', 'end-', 'hpps-']) assert.ok(actions(html).includes(a+s.id));
  assert.ok(actions(html).includes('sources'));
});

test('offline without a matching response never invents measurements, dates or profile links', () => {
  const offline = {...ctx, raw:{}, received:{}, online:false};
  for (const render of [Water.card,Water.detail]) {
    const html = render(offline,{...s,profile:null});
    assert.match(html,/offline/i);
    assert.match(html,/nedostupné/i);
    assert.doesNotMatch(html,/NaN|undefined|hpps-|21:00|0 cm/);
    assert.match(html,/data-action="refresh-[^"]+"[^>]*disabled/);
  }
});

test('cached data retain observation times and refreshing never enables a second request', () => {
  const html = Water.detail({...ctx, received:{}, loading:new Set([s.id])},s);
  assert.match(html,/20:58/);
  assert.match(html,/data-action="refresh-[^"]+"[^>]*disabled/);
  assert.match(html,/Čas stažení není znám/);
  assert.doesNotMatch(html.replace(/<[^>]+>/g,''),/21:00/);
});

test('malformed station identifiers cannot add actions', () => {
  for (const render of [Water.card,Water.detail]) {
    const html = render(ctx,{...s,id:'" onclick="bad'});
    assert.deepEqual(actions(html),['nav-map']);
    assert.doesNotMatch(html,/onclick/);
  }
});
