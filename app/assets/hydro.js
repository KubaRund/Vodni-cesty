(function () {
  'use strict';

  const units = { H: 'CM', Q: 'M3_S', TH: '0C', H_F: 'CM', Q_F: 'M3_S' };
  const maxAge = 90 * 60 * 1000;

  // now/data uses UTC with a literal Z. Do not repair malformed calendar dates.
  function instant(dt) {
    if (typeof dt !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(dt)) return NaN;
    const time = Date.parse(dt);
    const iso = dt.length === 20 ? dt.slice(0, -1) + '.000Z' : dt;
    if (!Number.isFinite(time) || new Date(time).toISOString() !== iso) return NaN;
    return time;
  }

  function sample(rows, key, now, forecast, paired) {
    let best = null;
    let conflict = false;
    for (const row of rows) {
      if (!row || !Number.isFinite(row.value)) continue;
      if (key[0] === 'Q' && row.value < 0) continue;
      const time = instant(row.dt);
      if (!Number.isFinite(time) || (forecast ? time < now : time > now)) continue;
      // Missing quality information must not be interpreted as a clean observation.
      const affected = !forecast && row.affected !== 0;
      if (best && time === best.time) {
        if (row.value !== best.value) conflict = true;
        best.affected = best.affected || affected;
      } else if (!best || (forecast ? time < best.time : time > best.time)) {
        // Forecast time is a validity time. No issue time is supplied in this feed.
        const stale = forecast ? !paired || paired.stale : now - time >= maxAge;
        best = { value: row.value, time, stale, affected };
        conflict = false;
      }
    }
    return conflict ? null : best;
  }

  function read(raw, id, nowMs = Date.now()) {
    const result = { H: null, Q: null, TH: null, H_F: null, Q_F: null };
    if (!Number.isFinite(nowMs) || typeof id !== 'string' || !/^0-203-1-[A-Z]*\d{6}$/.test(id)
        || id === '0-203-1-110200') return result;
    if (!raw || !Array.isArray(raw.objList) || raw.objList.length !== 1) return result;
    const obj = raw.objList[0];
    if (!obj || obj.objID !== id || !Array.isArray(obj.tsList)) return result;

    for (const key of Object.keys(result)) {
      if (id === '0-203-1-CB110100' && key !== 'H') continue;
      const matches = obj.tsList.filter(s => s && s.tsConID === key);
      if (matches.length !== 1) continue;
      const series = matches[0];
      if (series.unit !== units[key] || !Array.isArray(series.tsData)) continue;
      result[key] = sample(series.tsData, key, nowMs, key.endsWith('_F'), result[key[0]]);
    }
    return result;
  }

  const api = Object.freeze({ read });
  if (typeof window !== 'undefined') window.Hydro = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
