(function () {
  'use strict';
  const Hydro = typeof module === 'object' ? require('./hydro.js') : window.Hydro;
  const labels = {H:'Stav', Q:'Průtok', TH:'Teplota'};
  const units = {H:'cm', Q:'m³/s', TH:'°C'};
  const zone = {timeZone:'Europe/Prague'};
  const day = new Intl.DateTimeFormat('cs-CZ', {...zone, day:'numeric', month:'numeric', year:'numeric'});
  const hour = new Intl.DateTimeFormat('cs-CZ', {...zone, hour:'2-digit', minute:'2-digit', hour12:false});
  const number = new Intl.NumberFormat('cs-CZ', {maximumFractionDigits:2});
  const valid = s => s && typeof s.id === 'string' && /^0-203-1-[A-Z]*\d{6}$/.test(s.id)
    && s.id !== '0-203-1-110200';

  function stamp(ms, short) {
    return '<time datetime="' + new Date(ms).toISOString() + '">' +
      (short ? '' : day.format(ms) + ' ') + hour.format(ms) + '</time>';
  }

  function button(action, label, style = 'secondary', disabled = false) {
    return '<button type="button" class="' + style + '" data-action="' + action + '"' +
      (disabled ? ' disabled' : '') + '>' + label + '</button>';
  }

  function choose() {
    return '<section class="card stack water-card"><strong>Podmínky na řece</strong>' +
      button('nav-map', 'Vybrat stanici na mapě') + '</section>';
  }

  function refresh(ctx, id) {
    const busy = ctx.loading.has(id);
    return button('refresh-' + id, ctx.icon('refresh') +
      (busy ? ' Stahuji…' : ctx.online ? ' Obnovit' : ' Offline'), 'ghost', busy || !ctx.online);
  }

  const formatValue = value => value !== 0 && Math.abs(value) < 0.01
    ? String(value).replace('.', ',') : number.format(value);

  function reading(key, point, short, model) {
    const label = '<span class="water-label">' + labels[key] + '</span>';
    if (!point) return '<div class="water-item">' + label + '<span class="water-empty">Nedostupné</span></div>';
    const value = formatValue(point.value);
    const warning = (point.stale ? (model ? 'Chybí čerstvé měření' : 'Staré měření') : '') +
      (point.stale && point.affected ? ' · ' : '') +
      (point.affected ? 'Možné ovlivnění' : '');
    return '<div class="water-item">' + label + '<strong class="water-value">' +
      value + ' <small>' + units[key] + '</small></strong>' +
      '<span class="water-time">' + (model ? 'Platnost ' : '') + stamp(point.time, short) + '</span>' +
      (warning ? '<span class="water-risk">' + warning + '</span>' : '') + '</div>';
  }

  function observations(data, compact, now) {
    return '<div class="water-grid">' + Object.keys(labels).map(key => {
      const point = data[key];
      const sameDay = point && day.format(point.time) === day.format(now);
      return reading(key, point, compact && sameDay, false);
    }).join('') + '</div>';
  }

  function card(ctx, s) {
    if (!valid(s)) return choose();
    const now = ctx.nowMs === undefined ? Date.now() : ctx.nowMs;
    const data = Hydro.read(ctx.raw[s.id], s.id, now);
    return '<section class="card stack water-card">' +
      '<div class="water-head"><div class="eyebrow">' + ctx.esc(s.river) + ' · ČHMÚ</div>' +
      '<h3>' + ctx.esc(s.name) + '</h3></div>' + observations(data, true, now) +
      '<div class="water-tools">' + refresh(ctx,s.id) +
      button('station-' + s.id, 'Profil ' + ctx.icon('arrow'), 'ghost') + '</div></section>';
  }

  function detail(ctx, s) {
    if (!valid(s)) return choose();
    const now = ctx.nowMs === undefined ? Date.now() : ctx.nowMs;
    const x = Hydro.read(ctx.raw[s.id], s.id, now);
    const fetched = ctx.received[s.id];
    const received = Number.isFinite(fetched) && fetched > 0 && fetched <= now
      ? 'Staženo ' + stamp(fetched, false) : 'Čas stažení není znám';
    const model = x.H_F || x.Q_F
      ? '<div class="water-grid water-pair">' + reading('H',x.H_F,false,true) +
        reading('Q',x.Q_F,false,true) + '</div><p class="water-note">Čas vydání modelu není znám.</p>'
      : '<p class="water-note">Nedostupné</p>';
    const profile = /^[0-9]+$/.test(s.profile) ? s.profile : null;
    return '<section class="stack water-detail">' +
      '<div class="water-head"><div class="eyebrow">' + ctx.esc(s.river) + ' · ČHMÚ</div>' +
      '<h2>' + ctx.esc(s.name) + '</h2></div>' +
      '<div class="water-tools"><h3>Měření</h3>' + refresh(ctx,s.id) + '</div>' +
      observations(x,false,now) +
      '<p class="water-note">' + received + ' · Český čas</p>' +
      '<p class="water-note">Měření ještě neprošla kontrolou. Od 90 minut je označujeme jako stará. ' +
      'Hladina ani průtok neurčují sjízdnost.</p>' +
      '<h3 class="water-divider">Modelová předpověď</h3>' + model +
      '<h3 class="water-divider">Bod plánu</h3>' +
      '<p class="water-note">Stanice slouží jen pro orientaci. Přístup k řece není ověřený.</p>' +
      '<div class="water-actions">' + button('start-' + s.id, 'Nastavit start') +
      button('end-' + s.id, 'Nastavit cíl') + '</div>' +
      '<h3 class="water-divider">Původ dat</h3>' +
      '<p class="water-note">ČHMÚ · CC BY 4.0 · Výběr hodnot a převod času<br>' +
      'Stanice ' + ctx.esc(s.id) + (profile ? ' · Profil ' + profile : '') + '</p>' +
      '<div class="water-actions">' + (profile ? button('hpps-' + s.id, 'Profil HPPS') : '') +
      button('sources', 'Zdroje a licence') + '</div></section>';
  }

  const api = Object.freeze({card,detail,formatValue});
  if (typeof window !== 'undefined') window.Water = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
