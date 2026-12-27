'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Hydro = require('../app/assets/hydro.js');

// Synthetic rows, unrelated to actual water levels.
const station = '0-203-1-111000';
const krumlov = '0-203-1-CB110100';
const other = '0-203-1-110200';
const now = Date.parse('2026-12-27T20:00:00Z');
const empty = { H: null, Q: null, TH: null, H_F: null, Q_F: null };
const row = (minutes, value, affected = 0) => ({
  dt: new Date(now + minutes * 60000).toISOString().replace('.000Z', 'Z'),
  value, affected
});
const series = (tsConID, unit, ...tsData) => ({ tsConID, unit, tsData });
const raw = (objID, ...tsList) => ({ objList: [{ objID, tsList }] });
const read = (...ts) => Hydro.read(raw(station, ...ts), station, now);
const h = series('H', 'CM', row(-5, 0));
const q = series('Q', 'M3_S', row(-10, 1.25));

test('use newest actual observation per series, keep zero and negative gauge values', () => {
  const x = read(h, q, series('TH', '0C', row(-1, 0), row(-15, 2)));
  assert.equal(x.H.value, 0);
  assert.equal(x.Q.value, 1.25);
  assert.equal(x.TH.value, 0);
  assert.equal(x.TH.time, now - 60000);
  assert.equal(read(series('H', 'CM', row(-2, -3))).H.value, -3);
});

test('one object, exact identifier, never mix the two Český Krumlov profiles', () => {
  assert.deepEqual(Hydro.read(raw(other, h), krumlov, now), empty);
  assert.deepEqual(Hydro.read(raw(other, h), other, now), empty);
  assert.deepEqual(Hydro.read({objList: [...raw(station,h).objList, ...raw(other,q).objList]}, station, now), empty);
  const x = Hydro.read(raw(krumlov, h, q, series('H_F', 'CM', row(1, 7))), krumlov, now);
  assert.deepEqual(x, {...empty, H: read(h).H});
});

test('age follows observation time even after a new fetch, boundary is inclusive', () => {
  const x = read(series('H', 'CM', row(-90, 2)), series('Q', 'M3_S', row(-89, 3, 1)));
  assert.equal(x.H.stale, true);
  assert.equal(x.Q.stale, false);
  assert.equal(x.Q.affected, true);
  assert.equal(x.H.affected, false);
});

test('timestamps ending Z stay UTC across Prague winter and summer time', () => {
  for (const [month, hour] of [['12', 13], ['07', 14]]) {
    const dt = '2026-' + month + '-15T12:00:00Z';
    const sample = series('H', 'CM', {dt, value: 11, affected: 0});
    const x = Hydro.read(raw(station, sample), station, Date.parse(dt));
    assert.equal(x.H.time, Date.parse(dt));
    const localHour = new Intl.DateTimeFormat('cs-CZ', { timeZone:'Europe/Prague', hour:'numeric' });
    assert.equal(Number(localHour.format(x.H.time)), hour);
  }
});

test('millisecond UTC form keeps precision, missing quality is flagged', () => {
  const dt = new Date(now - 123).toISOString();
  const sample = read(series('H', 'CM', {dt, value: 7})).H;
  assert.equal(sample.time, now - 123);
  assert.equal(sample.affected, true);
});

test('reject invalid, unzoned and future observations, do not manufacture a zero', () => {
  const rows = [null, {}, ...[null, '', NaN, Infinity, '0', false].map(v => row(-1, v)),
    row(1, 2), {dt:'2026-02-31T12:00:00Z', value:1}, {dt:'2026-12-26T17:00:00', value:3}];
  assert.deepEqual(read(series('Q', 'M3_S', ...rows)), empty);
  assert.equal(read(series('H', 'CM', row(-100, 8), ...rows)).H.stale, true);
  assert.deepEqual(Hydro.read(raw(station, h), station, NaN), empty);
});

test('reject ambiguous series, conflicting simultaneous values and mismatched units', () => {
  assert.deepEqual(read(h, h, series('TH', 'CM', row(-1, 8)), series('Q', 'M3_S', row(0, 5), row(0, 1))), empty);
  assert.deepEqual(read(series('H', 'M', row(-5, 2)), series('Q', 'M3_S', row(-1, -999))), empty);
  for (const bad of [null, undefined, {}, false, {objList:[null]}, {objList:'x'}, raw(station, null, {}, {tsConID:'H',unit:'CM',tsData:{}})]) {
    assert.deepEqual(Hydro.read(bad, station, now), empty);
  }
});

test('nearest unexpired model is separate and never replaces an actual observation', () => {
  const forecast = series('H_F', 'CM', row(120, 21), {dt:row(60).dt, value:20}, row(-3, 19));
  const x = read(q, forecast, series('Q_F', 'M3_S', row(-1, 3)));
  assert.equal(x.H, null);
  assert.equal(x.H_F.value, 20);
  assert.equal(x.H_F.time, now + 3600000);
  assert.equal(x.Q.value, 1.25);
  assert.equal(x.Q_F, null);
  assert.equal(x.H_F.stale, true);
  assert.equal(read(h, forecast).H_F.stale, false);
});
