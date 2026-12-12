/* CBK Macroeconomic Intelligence Dashboard — front-end engine.
 * Generic renderer for the Python-defined specs (cbk_dash/specs.py): one shared clock drives every
 * chart, KPI card, map and ranking; the president in office rides the tip of each line. */
(() => {
'use strict';
const D = window.CBK_DATA;
const MN = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const NAVY='#0F2942', EMERALD='#0B6E4F', CRIMSON='#B91C1C', AMBER='#D97706', SLATE='#475569', BLUE='#3B6EA5', PALE='#B6C4D8';
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const pad = n => String(n).padStart(2, '0');
const fmtM = m => `${MN[((Math.floor(m) % 12) + 12) % 12]} ${Math.floor(Math.floor(m) / 12)}`;
const isoM = m => `${Math.floor(m / 12)}-${pad(m % 12 + 1)}-01`;
const daysIn = (y, mo) => new Date(y, mo + 1, 0).getDate();
const isoF = f => { const m = Math.floor(f), fr = f - m, y = Math.floor(m / 12), mo = m % 12, dm = daysIn(y, mo);
  return `${y}-${pad(mo + 1)}-${pad(Math.min(dm, 1 + Math.floor(fr * dm)))}`; };
const msF = f => { const m = Math.floor(f), fr = f - m, y = Math.floor(m / 12), mo = m % 12;
  return Date.UTC(y, mo, 1) + fr * daysIn(y, mo) * 864e5; };
const mOf = s => { const [y, m] = s.split('-').map(Number); return y * 12 + m - 1; };
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
const ease = x => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
/* ── theme ── */
const root = document.documentElement;
let DARK = root.dataset.theme === 'dark';
const PALD = { '#0F2942': '#9CC3F2', '#475569': '#9DB0C8', '#3B6EA5': '#5B93D3', '#0B6E4F': '#34C38F', '#B91C1C': '#F26B6B', '#D97706': '#F2A23A', '#B6C4D8': '#6F89AE', '#CBD5E1': '#4A5F80',
  '#8A6D3B': '#D1AE66', '#0E7490': '#2CC3E0', '#6D28D9': '#A98BFB', '#BE185D': '#F472B6' };
const tc = c => (DARK && typeof c === 'string' && PALD[c.toUpperCase()]) || c;
const TH = () => DARK ? { grid: '#1F2E46', font: '#9DB0C8', line: '#33476A', zero: '#33476A', spike: '#6F89AE', hbg: '#0A1424', hfont: '#E6EEF8', land: '#1A2840', ocean: '#0E192B', country: '#0E192B', kenya: '#7A5A24', kline: '#E6EEF8',
    coast: '#3A5072', text: '#E6EEF8', amber: '#F2A23A', annbg: 'rgba(17,28,46,.78)', capfill: 'rgba(242,162,58,.12)', low: '#243756', mid: '#2F4A73', dot: '#111C2E' }
  : { grid: '#EEF2F7', font: '#475569', line: '#CBD5E1', zero: '#E2E8F0', spike: '#94A3B8', hbg: '#0F2942', hfont: '#fff', land: '#EEF2F7', ocean: '#F8FAFC', country: '#fff', kenya: '#F6D8A8', kline: '#fff',
    coast: '#CBD5E1', text: '#0F2942', amber: '#B45309', annbg: 'rgba(255,255,255,.7)', capfill: 'rgba(217,119,6,.10)', low: '#E3EBF5', mid: '#F1F5F9', dot: '#fff' };
const reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ── presidents ─────────────────────────────────────────── */
const PRES = D.presidents;
PRES.forEach(p => { p.m0 = mOf(p.start); p.m1 = p.end ? mOf(p.end) : 1e9; p.img = `assets/portraits/${p.portrait}.jpg`;
  p.term = `${MN[+p.start.slice(5, 7) - 1]} ${p.start.slice(0, 4)} – ${p.end ? MN[+p.end.slice(5, 7) - 1] + ' ' + p.end.slice(0, 4) : 'present'}`; });
const presAt = f => { const m = Math.floor(f), key = `${Math.floor(m / 12)}-${pad(m % 12 + 1)}-15`; let w = PRES[0];
  for (const p of PRES) if (key >= p.start && (!p.end || key < p.end)) w = p; return w; };
PRES.forEach(p => { const sd = +p.start.slice(8, 10), ed = p.end ? +p.end.slice(8, 10) : 0;
  p.f0 = sd > 15 ? p.m0 + 1 : p.m0; p.f1 = p.end ? (ed > 15 ? p.m1 : p.m1 - 1) : 1e9;
  p.ms0 = Date.parse(p.start + 'T00:00:00Z'); p.ms1 = p.end ? Date.parse(p.end + 'T00:00:00Z') : null; });
PRES.forEach(p => { const i = new Image(); i.src = p.img; });   // warm cache

/* ── series ─────────────────────────────────────────────── */
const SER = {};
const API = window.CBK_API || '';
const track = (name, params) => { try { window.fxTrack && window.fxTrack(name, params); } catch (e) {} };
/* The page ships no indicator values. Each view asks the data service for just the series it draws;
   the values live in a private Google Drive file and are fetched on demand. */
function addSeries(id, raw) {
  const t = raw.t, v = raw.v, n = t.length;
  const s = { id, t, v, n, meta: D.meta[id], first: t[0], last: t[n - 1], iso: t.map(isoM) };
  s.idx = m => { let lo = 0, hi = n - 1, r = -1; while (lo <= hi) { const mid = (lo + hi) >> 1; if (t[mid] <= m) { r = mid; lo = mid + 1; } else hi = mid - 1; } return r; };
  s.idxGE = m => { let lo = 0, hi = n - 1, r = n; while (lo <= hi) { const mid = (lo + hi) >> 1; if (t[mid] >= m) { r = mid; hi = mid - 1; } else lo = mid + 1; } return r; };
  s.at = m => { const i = s.idx(m); return i < 0 ? null : v[i]; };
  SER[id] = s;
}
const have = ids => ids.every(id => SER[id]);
const inflight = new Map();
function status(msg, bad, retry) {
  const n = $('#status'); if (!n) return; n.textContent = msg || ''; n.hidden = !msg; n.classList.toggle('bad', !!bad);
  if (msg && retry) { const b = el('button', 'btn', 'Try again'); b.onclick = retry; n.append(' ', b); }
}
async function fetchSeries(ids) {
  if (!API || API.startsWith('PASTE')) throw new Error('The data service is not configured yet (set CBK_API in config.js).');
  let r, j;
  try { r = await fetch(API + '?s=' + encodeURIComponent(ids.join(',')), { credentials: 'omit' }); j = await r.json(); }
  catch (e) { throw new Error('Could not reach the data service. Please try again in a moment.'); }
  if (!r.ok || j.error || !j.series) throw new Error(j.error || 'The data service is unavailable.');
  ids.forEach(id => { if (!j.series[id]) throw new Error('Some data is unavailable (' + id + ').'); addSeries(id, j.series[id]); });
}
function need(ids) {
  const want = [...new Set(ids)].filter(id => !SER[id]), waits = [], fresh = [];
  want.forEach(id => inflight.has(id) ? waits.push(inflight.get(id)) : fresh.push(id));
  for (let i = 0; i < fresh.length; i += 40) {
    const part = fresh.slice(i, i + 40), p = fetchSeries(part).finally(() => part.forEach(id => inflight.delete(id)));
    part.forEach(id => inflight.set(id, p)); waits.push(p);
  }
  return Promise.all(waits).then(() => {});
}
const lerpAt = (t, vals, f, step) => { // value at fractional month f from arrays t/vals
  let lo = 0, hi = t.length - 1, i = -1; while (lo <= hi) { const mid = (lo + hi) >> 1; if (t[mid] <= f) { i = mid; lo = mid + 1; } else hi = mid - 1; }
  if (i < 0) return null; if (step || i >= t.length - 1 || t[i + 1] - t[i] > 4) return vals[i];
  return vals[i] + (vals[i + 1] - vals[i]) * clamp((f - t[i]) / (t[i + 1] - t[i]), 0, 1); };
const unitSfx = u => u === '%' ? '%' : u === 'pp' ? ' pp' : u ? ' ' + u : '';
const num = (v, d) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const fmtVal = (id, v, unit = true) => (v == null || isNaN(v)) ? '—' : num(v, D.meta[id].dec) + (unit ? unitSfx(D.meta[id].unit) : '');
/* rolling 12-month sums on a dense monthly grid (for maps) */
const ttmCache = {};
const ttm = (id, m) => { let c = ttmCache[id]; const s = SER[id];
  if (!c) { const m0 = s.first, len = s.last - s.first + 1, a = new Float64Array(len + 1);
    const dense = new Float64Array(len).fill(NaN); s.t.forEach((t, i) => dense[t - m0] = s.v[i]);
    for (let i = 0; i < len; i++) a[i + 1] = a[i] + (isNaN(dense[i]) ? 0 : dense[i]);
    c = ttmCache[id] = { m0, len, a }; }
  const i = Math.floor(m) - c.m0; if (i < 0) return null; const hi = Math.min(i, c.len - 1), lo = hi - 11;
  return lo < 0 ? c.a[hi + 1] * 12 / (hi + 1) : c.a[hi + 1] - c.a[lo]; };

/* ── state ──────────────────────────────────────────────── */
const state = { tab: null, rangeKey: 'core', custom: null, dom: [0, 1], now: 0, playing: false, speed: 1, mps: 10, lastTs: 0,
  events: true, hoverM: null, charts: [], kpis: [], maps: [], extras: [], cur: {}, xp: { sel: ['infl_12m'], mode: 'overlay' }, drawn: -1 };
const TABS = D.tabs.concat([{ id: 'explorer', label: 'Trendline Explorer', explorer: true, blurb: 'Pick any indicators and watch them draw through four presidencies.' },
  { id: 'compare', label: 'Presidency Compare', compare: true, blurb: 'Line the presidencies up side by side — same indicator, each term started at month zero.' }]);
const tabById = id => TABS.find(t => t.id === id);

/* ═════════════════════ CHART ENGINE ═════════════════════ */
const RULE = {
  band: v => tc(v > 7.5 ? CRIMSON : v < 2.5 ? AMBER : PALE),
  sign: v => tc(v >= 0 ? EMERALD : CRIMSON),
  vol: v => tc(Math.abs(v) >= 1 ? CRIMSON : PALE),
};

/* compile a chart spec (+ switch option) into traces/axes the renderer can use */
function compile(ch, dom, extra = {}) {
  let spec = ch;
  if (ch.switch) { const cur = state.cur[ch.id] || ch.switch.default; const o = ch.switch.options.find(x => x.id === cur) || ch.switch.options[0];
    spec = { ...ch, traces: o.traces, sub_strip: o.sub || null, avatarS: o.avatarS, unit: o.unit ?? ch.unit, note: o.note }; }
  const traces = spec.traces.map(t => ({ ...t, axis: t.axis || 'y' }));
  const strip = spec.sub_strip ? { ...spec.sub_strip, axis: 'y2', strip: true } : null;
  const all = strip ? traces.concat([strip]) : traces;
  const avS = spec.avatarS || (spec.avatar === 'main' ? traces[0].s : spec.avatar);
  const avT = all.find(t => t.s === avS);
  const cs = { id: ch.id, spec, traces: all, main: traces, strip, dom, unit: spec.unit || '', axes: extra.axes || null,
    band: spec.band, hlines: spec.hlines, cap: spec.cap, eventsMode: spec.events, avatarS: avS };
  let first = Infinity, last = -Infinity;
  all.forEach(t => { const s = SER[t.s]; first = Math.min(first, s.first); last = Math.max(last, s.last); });
  cs.xmin = Math.max(dom[0], first); cs.xmax = Math.min(dom[1], last);
  cs.empty = !(cs.xmin < cs.xmax); cs.dataStart = first;
  all.forEach(t => { const s = SER[t.s]; t.ser = s; t.step = t.kind === 'step'; t.lo = s.idxGE(cs.xmin); t.hi = s.idx(cs.xmax);
    t.vals = t.vals || s.v;
    if (t.rule) t.colors = t.vals.map(RULE[t.rule]); });
  const inWin = t => t.ser.last >= cs.xmin && t.ser.first <= cs.xmax;
  const avOK = avT && inWin(avT), avFix = avOK ? avT : (all.find(inWin) || avT);
  cs.av = avFix ? { ser: avFix.ser, vals: avFix.vals, axis: avFix.axis, step: avFix.step, color: avFix.color }
              : { ser: SER[avS], vals: SER[avS].v, axis: 'y', step: false, color: NAVY };
  if (!cs.av.ser) cs.av = null;
  if (!cs.empty) computeRanges(cs);
  return cs;
}

function computeRanges(cs) {
  const byAxis = {};
  cs.traces.forEach(t => (byAxis[t.axis] = byAxis[t.axis] || []).push(t));
  cs.yr = {};
  for (const [ax, trs] of Object.entries(byAxis)) {
    let mn = Infinity, mx = -Infinity, base0 = false; const stacks = {};
    trs.forEach(t => {
      if (t.kind === 'bar' || t.kind === 'area') base0 = base0 || !t.noBase;
      const key = t.stack ? (t.stack === true ? 'bar' : t.stack) : null;
      for (let i = t.lo; i <= t.hi && i < t.ser.n; i++) { const v = t.vals[i]; if (v == null) continue;
        if (key) { const st = stacks[key] = stacks[key] || new Map(); st.set(t.ser.t[i], (st.get(t.ser.t[i]) || 0) + v); }
        else { if (v < mn) mn = v; if (v > mx) mx = v; } } });
    Object.values(stacks).forEach(st => st.forEach(v => { if (v > mx) mx = v; if (v < mn) mn = v; }));
    if (cs.band && ax === 'y') { mn = Math.min(mn, cs.band[0]); mx = Math.max(mx, cs.band[1]); }
    if (cs.hlines && ax === 'y') cs.hlines.forEach(h => { mn = Math.min(mn, h[0] - 0.4); mx = Math.max(mx, h[0] + 0.6); });
    if (!isFinite(mn)) { mn = 0; mx = 1; }
    const isStrip = trs.some(t => t.strip);
    if (base0) mn = Math.min(0, mn);
    const span = (mx - mn) || Math.abs(mx) || 1;
    if (base0) { mx += span * (isStrip ? .1 : .08); if (mn < 0) mn -= span * .08; }
    else { mn -= span * .08; mx += span * .1; }
    cs.yr[ax] = [mn, mx];
  }
}

const monthMs = 864e5 * 30.4;
function traceFor(t, cs) {
  const dec = t.dec != null ? t.dec : D.meta[t.s].dec, u = t.name_suffix != null ? t.name_suffix : unitSfx(t.unit != null ? t.unit : D.meta[t.s].unit);
  const base = { x: [isoF(cs.xmin)], y: [null], name: t.name || D.meta[t.s].label, xaxis: 'x', yaxis: t.axis === 'y' ? 'y' : t.axis, showlegend: false,
    hovertemplate: `%{y:,.${dec}f}${u}<extra>${t.name || D.meta[t.s].label}</extra>`, cliponaxis: true };
  const col = tc(t.color);
  switch (t.kind) {
    case 'bar': return { ...base, type: 'bar', marker: { color: t.colors ? [tc(PALE)] : col }, width: monthMs * (D.meta[t.s].freq === 'Q' ? 2.4 : .78) };
    case 'area': return { ...base, type: 'scatter', mode: 'lines', line: { color: col, width: t.stack ? .6 : 2 },
      ...(t.stack ? { stackgroup: t.stack, fillcolor: rgba(col, .82) } : { fill: 'tozeroy', fillcolor: rgba(col, .18) }) };
    default: return { ...base, type: 'scatter', mode: 'lines', line: { color: col, width: t.width || 2, shape: t.step ? 'hv' : 'linear', dash: t.kind === 'dash' ? 'dash' : 'solid' },
      ...(t.fill ? { fill: 'tozeroy', fillcolor: rgba(col, .09) } : {}) };
  }
}

function buildLayout(cs, wrapW) {
  const strip = !!cs.strip || cs.traces.some(t => t.strip), panels = cs.axes;
  const spanYears = (cs.xmax - cs.xmin) / 12;
  const hasBar = cs.traces.some(t => t.kind === 'bar');
  const pad = hasBar ? .6 : 0;
  const L = {
    margin: { l: 44, r: cs.axes && cs.axes.y2 && cs.axes.y2.side === 'right' ? 44 : 12, t: cs.noSecs ? 8 : 46, b: 26 }, paper_bgcolor: 'rgba(0,0,0,0)', plot_bgcolor: 'rgba(0,0,0,0)',
    font: { family: 'Inter, system-ui, sans-serif', size: 10, color: TH().font }, showlegend: false, hovermode: 'x unified', dragmode: false,
    hoverlabel: { bgcolor: TH().hbg, bordercolor: DARK ? '#33476A' : NAVY, font: { color: TH().hfont, size: 11, family: 'Inter, system-ui, sans-serif' } },
    barmode: 'stack', bargap: 0.12,
    xaxis: { type: 'date', range: [isoF(cs.xmin - pad), isoF(cs.xmax + pad)], fixedrange: true, showgrid: true, gridcolor: TH().grid,
      tickformat: '%Y', dtick: spanYears <= 7 ? 'M12' : spanYears <= 14 ? 'M24' : 'M60', tick0: '2000-01-01', ticklen: 0, hoverformat: '%b %Y',
      showline: true, linecolor: TH().line, zeroline: false, tickfont: { size: 10 }, showspikes: true, spikemode: 'across', spikethickness: 1, spikedash: 'dot', spikecolor: TH().spike, spikesnap: 'cursor' },
    shapes: [], annotations: [] };
  // y axes
  const axes = cs.axes || (strip ? { y: { domain: [.3, 1] }, y2: { domain: [0, .2] } } : { y: { domain: [0, 1] } });
  for (const [ax, a] of Object.entries(axes)) {
    const key = ax === 'y' ? 'yaxis' : 'yaxis' + ax.slice(1), yr = cs.yr[ax] || [0, 1];
    const sfx = (a.unit || (ax === 'y' ? cs.unit : '')) === '%' ? '%' : '';
    L[key] = { range: yr, domain: a.domain, fixedrange: true, gridcolor: TH().grid, zeroline: ax !== 'y2' || !strip ? true : false, zerolinecolor: TH().zero, tickfont: { size: 10 },
      ticksuffix: sfx, anchor: 'x', showline: false, side: a.side || 'left', overlaying: a.overlaying, automargin: false, nticks: a.domain[1] - a.domain[0] < .3 ? 3 : 6, ticklen: 0,
      ...(a.title ? { title: { text: a.title, font: { size: 10 }, standoff: 4 } } : {}), ...(a.side === 'right' ? { showgrid: false } : {}) };
  }
  const bottomAxis = Object.keys(axes).sort((a, b) => axes[a].domain[0] - axes[b].domain[0])[0];
  L.xaxis.anchor = bottomAxis === 'y' ? 'y' : bottomAxis;
  const X0 = isoF(cs.xmin), X1 = isoF(cs.xmax);
  // target band
  if (cs.band) { L.shapes.push({ type: 'rect', xref: 'paper', x0: 0, x1: 1, yref: 'y', y0: cs.band[0], y1: cs.band[1], fillcolor: TH().capfill, line: { width: 0 }, layer: 'below' });
    L.annotations.push({ xref: 'paper', x: .995, xanchor: 'right', yref: 'y', y: cs.band[1], yanchor: 'bottom', text: 'Ceiling 7.5%', showarrow: false, font: { size: 9, color: TH().amber } },
      { xref: 'paper', x: .995, xanchor: 'right', yref: 'y', y: cs.band[0], yanchor: 'top', text: 'Floor 2.5%', showarrow: false, font: { size: 9, color: TH().amber } }); }
  (cs.hlines || []).forEach(([y, c, label]) => { L.shapes.push({ type: 'line', xref: 'paper', x0: 0, x1: 1, yref: 'y', y0: y, y1: y, line: { color: tc(c), width: 1.3, dash: 'dash' } });
    L.annotations.push({ xref: 'paper', x: .005, xanchor: 'left', yref: 'y', y, yanchor: 'bottom', text: label, showarrow: false, font: { size: 9, color: tc(c) } }); });
  if (cs.cap) { const a = Math.max(cs.xmin, D.rate_cap.m0), b = Math.min(cs.xmax, D.rate_cap.m1);
    if (a < b) { L.shapes.push({ type: 'rect', xref: 'x', x0: isoM(a), x1: isoM(b), yref: 'paper', y0: 0, y1: 1, fillcolor: TH().capfill, line: { width: 0 }, layer: 'below' }); } }
  // era ribbon: who was in office
  PRES.forEach(p => { const a = Math.max(p.m0, cs.xmin), b = Math.min(p.m1, cs.xmax); if (a >= b) return;
    L.shapes.push({ type: 'rect', xref: 'x', x0: isoM(a), x1: isoM(b), yref: 'paper', y0: 0, y1: .013, fillcolor: tc(p.color), line: { width: 0 }, opacity: .9, layer: 'above' }); });
  // events
  if (state.events && cs.eventsMode) D.events.forEach(e => {
    if (e.m < cs.xmin || e.m > cs.xmax || (cs.eventsMode === 'plain' && !e.core)) return;
    L.shapes.push({ type: 'line', xref: 'x', x0: isoM(e.m), x1: isoM(e.m), yref: 'paper', y0: 0, y1: 1, line: { color: DARK ? 'rgba(242,162,58,.7)' : 'rgba(217,119,6,.75)', width: 1, dash: 'dot' } });
    if (cs.eventsMode === 'labels') L.annotations.push({ xref: 'x', x: isoM(e.m), yref: 'paper', y: .995, xanchor: 'right', yanchor: 'top', textangle: -90, text: e.label, showarrow: false, font: { size: 9, color: TH().amber }, bgcolor: TH().annbg, xshift: -1 });
  });
  return L;
}

const CFG = { displayModeBar: false, responsive: true, scrollZoom: false, doubleClick: false };

/* ── Chart object: owns one Plotly div, its overlay and avatar ── */
function makeChart(card, ch, dom, opts = {}) {
  const wrap = $('.plotwrap', card), gd = $('.plotdiv', wrap), ovl = $('.ovl', wrap), emptyEl = $('.empty', wrap);
  const S = opts.avatarSize || (wrap.clientHeight > 330 ? 46 : 36), tagged = !!opts.tag;
  let cs = null, ready = false, curPres = null, vis = null;
  const pin = el('div', 'pin');
  pin.style.setProperty('--s', S + 'px');
  pin.innerHTML = `<i class="dot"></i><i class="stem"></i><div class="face"><img alt=""></div>${tagged ? '<span class="tag"></span>' : ''}`;
  const face = $('.face', pin), img = $('img', pin), tag = $('.tag', pin);
  ovl.innerHTML = ''; const cross = el('div', 'cross'), secsEl = el('div', 'secs'), linesEl = el('div', 'termlines'); ovl.append(secsEl, linesEl, cross, pin);
  let secs = [], tlines = [], lastSecM = null;
  const api = { ch, card, gd, get cs() { return cs; } };

  api.build = (newDom, extra) => {
    cs = compile(ch, newDom || dom, extra || opts.extra || {}); dom = newDom || dom; cs.noSecs = !!opts.noSecs; secsEl.innerHTML = ''; linesEl.innerHTML = ''; secs = []; tlines = [];
    emptyEl.classList.toggle('on', cs.empty);
    if (cs.empty) { const st = Math.min(...cs.traces.map(t => t.ser.first)), en = Math.max(...cs.traces.map(t => t.ser.last));
      emptyEl.innerHTML = `<div><b>No data in this period</b><br>This series covers ${fmtM(st)} – ${fmtM(en)}.</div>`; try { Plotly.purge(gd); } catch (e) {} ready = false; pin.classList.remove('on'); return; }
    const L = buildLayout(cs), tr = cs.traces.map(t => traceFor(t, cs));
    ready = false; const p = Plotly.react(gd, tr, L, CFG); p.then(() => { ready = true; bind(); buildSecs(); api.draw(state.now, true); });
  };
  function bind() {
    if (gd._bound) return; gd._bound = true;
    gd.on('plotly_hover', e => { const x = e.points[0] && e.points[0].x; if (x) setHover(mOf(String(x).slice(0, 7)), api); });
    gd.on('plotly_unhover', () => setHover(null));
  }
  api.draw = (now, force) => {
    if (!cs || cs.empty || !ready) return;
    const xs = [], ys = [], idxs = [], cIdx = [], cols = [];
    cs.traces.forEach((t, j) => {
      const s = t.ser, k = Math.min(s.idx(now), t.hi);
      if (k < t.lo) { xs.push([isoF(cs.xmin)]); ys.push([null]); idxs.push(j); if (t.colors) { cIdx.push(j); cols.push([tc(PALE)]); } return; }
      let x = s.iso.slice(t.lo, k + 1), y = t.vals.slice(t.lo, k + 1);
      if (t.kind === 'bar') { const f = ease((now - s.t[k]) / .7); if (f < 1) y[y.length - 1] *= f; }
      else if (k < t.hi && now > s.t[k]) { x.push(isoF(now)); y.push(lerpAt(s.t, t.vals, now, t.step)); }
      else if (t.step && now > s.t[k] && now <= cs.xmax) { x.push(isoF(now)); y.push(y[y.length - 1]); }
      xs.push(x); ys.push(y); idxs.push(j);
      if (t.colors) { cIdx.push(j); cols.push(t.colors.slice(t.lo, k + 1)); }
    });
    Plotly.restyle(gd, { x: xs, y: ys }, idxs);
    if (cIdx.length) Plotly.restyle(gd, { 'marker.color': cols }, cIdx);
    placePin(now); updateSecs(now);
  };
  function placePin(now) {
    const a = cs.av; if (!a) return;
    const fl = gd._fullLayout; if (!fl || !fl.xaxis || !fl.xaxis._length) return;
    const tNow = Math.min(now, a.ser.last, cs.xmax);
    if (now < a.ser.first || a.ser.first > cs.xmax) { pin.classList.remove('on'); return; }
    const v = lerpAt(a.ser.t, a.vals, tNow, a.step); if (v == null) return;
    const xa = fl.xaxis, ya = fl[a.axis === 'y' ? 'yaxis' : 'yaxis' + a.axis.slice(1)] || fl.yaxis;
    const px = xa._offset + (msF(tNow) - xa._rl[0]) / (xa._rl[1] - xa._rl[0]) * xa._length;
    const yy = clamp(v, ya._rl[0], ya._rl[1]);
    const py = ya._offset + (1 - (yy - ya._rl[0]) / (ya._rl[1] - ya._rl[0])) * ya._length;
    const W = wrap.clientWidth, flip = py - S - 14 < (cs.noSecs ? 2 : 48);
    const sx = clamp(px - S / 2, 2, W - S - 2) - (px - S / 2);
    pin.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`;
    pin.classList.toggle('flip', flip); face.style.setProperty('--sx', sx + 'px');
    pin.style.setProperty('--c', tc(a.color || NAVY));
    const p = presAt(now);
    if (p !== curPres) { const first = curPres === null; curPres = p; img.src = p.img; pin.style.setProperty('--ring', tc(p.color));
      if (!first) { face.classList.remove('pop'); void face.offsetWidth; face.classList.add('pop'); } }
    if (tag) { tag.textContent = `${p.short} · ${fmtM(now)}`; tag.classList.toggle('left', px > W - 130); }
    pin.classList.add('on');
  }
  /* ── presidential term sections: portrait + running average + change vs previous leader, dotted line at handover ── */
  const avgOver = (a, lo, hi) => { const ser = a.ser; let n = 0, sum = 0; const i0 = ser.idxGE(lo), i1 = ser.idx(hi);
    for (let i = i0; i <= i1; i++) { const v = a.vals[i]; if (v != null && !isNaN(v)) { sum += v; n++; } } return n ? sum / n : null; };
  const fmtA = v => v == null ? '—' : num(v, cs.av.ser.meta.dec) + (cs.av.ser.meta.unit === '%' ? '%' : '');
  function buildSecs() {
    secsEl.innerHTML = ''; linesEl.innerHTML = ''; secs = []; tlines = []; lastSecM = null;
    if (!cs || cs.empty || !cs.av || cs.noSecs) return;
    let prev = null;
    PRES.forEach(p => { const lo = Math.max(p.f0, cs.xmin), hi = Math.min(p.f1, cs.xmax); if (lo > hi) return;
      const c = el('div', 'secchip', `<img src="${p.img}" alt=""><div><b></b><span></span></div>`); c.style.setProperty('--c', tc(p.color)); secsEl.append(c);
      const fin = avgOver(cs.av, lo, hi);
      secs.push({ p, lo, hi, c, b: $('b', c), sp: $('span', c), fin, prev: prev && prev.fin != null ? prev : null, key: null }); if (fin != null) prev = secs[secs.length - 1]; });
    PRES.forEach(p => { if (!p.ms1) return; const f = p.m1 + (+p.end.slice(8, 10) - 1) / 30; if (f <= cs.xmin || f >= cs.xmax) return;
      const l = el('div', 'termline', `<i>${p.short} term ends · ${fmtM(p.m1)}</i>`); l.style.setProperty('--c', tc(p.color)); linesEl.append(l); tlines.push({ p, f, l }); });
    layoutSecs(); updateSecs(state.now, true); }
  function layoutSecs() {
    const fl = gd._fullLayout; if (!fl || !fl.xaxis || !fl.xaxis._length || !secs.length && !tlines.length) return;
    const xa = fl.xaxis, X = ms => xa._offset + (ms - xa._rl[0]) / (xa._rl[1] - xa._rl[0]) * xa._length, x0 = xa._offset, x1 = xa._offset + xa._length, H = wrap.clientHeight;
    secs.forEach(o => { const a = clamp(X(msF(o.lo)), x0, x1), b = clamp(X(msF(o.hi + 1)), x0, x1), w = b - a; o.w = w;
      o.c.style.left = (a + 2) + 'px'; o.c.style.width = Math.max(34, Math.min(w - 4, 218)) + 'px'; o.c.classList.toggle('mini', w < 70); o.c.classList.toggle('compact', w >= 70 && w < 150); o.c.style.display = w < 24 ? 'none' : ''; });
    tlines.forEach(o => { const x = X(msF(o.f)); o.l.style.left = x + 'px'; o.l.style.height = (H - 22) + 'px'; o.l.classList.toggle('nolabel', H < 230); });
  }
  function updateSecs(now, force) {
    if (!secs.length && !tlines.length) return; const mk = Math.floor(now * 2); if (!force && mk === lastSecM) return; lastSecM = mk;
    secs.forEach(o => { const on = now >= o.lo; o.c.classList.toggle('on', on); if (!on) return;
      const cur = Math.min(now, o.hi + .999), avg = avgOver(cs.av, o.lo, cur), done = now > o.hi + 1;
      let pc = null; if (avg != null && o.prev && o.prev.fin) pc = (avg - o.prev.fin) / Math.abs(o.prev.fin) * 100;
      o.b.innerHTML = `${done ? '' : '<i class="live"></i>'}${o.p.short} · avg ${fmtA(avg)}`;
      const diff = (avg != null && o.prev) ? avg - o.prev.fin : null;
      o.sp.textContent = pc == null ? (o.prev ? '' : 'first in view') : `${pc >= 0 ? '▲ +' : '▼ −'}${Math.abs(pc).toFixed(1)}% vs ${o.prev.p.short}`;
      o.c.title = `${o.p.name}: average ${fmtA(avg)} over ${fmtM(o.lo)}–${fmtM(Math.min(o.hi, Math.floor(cur)))}` + (pc == null ? '' : `\n${pc >= 0 ? '+' : '−'}${Math.abs(pc).toFixed(2)}% vs ${o.prev.p.name}'s average of ${fmtA(o.prev.fin)}` + (cs.av.ser.meta.unit === '%' ? ` (${diff >= 0 ? '+' : '−'}${Math.abs(diff).toFixed(2)} pp)` : '')); });
    tlines.forEach(o => o.l.classList.toggle('on', now >= o.f)); }
  api.cross = m => { if (m == null || !cs || cs.empty || !ready) { cross.style.display = 'none'; return; }
    const xa = gd._fullLayout.xaxis; if (m < cs.xmin || m > cs.xmax) { cross.style.display = 'none'; return; }
    cross.style.left = (xa._offset + (msF(m) - xa._rl[0]) / (xa._rl[1] - xa._rl[0]) * xa._length) + 'px'; cross.style.display = 'block'; };
  api.relayoutPin = () => { if (ready) { placePin(state.now); layoutSecs(); } };
  api.destroy = () => { ready = false; ro.disconnect(); try { Plotly.purge(gd); } catch (e) {} };
  const ro = new ResizeObserver(() => { if (ready && gd.isConnected && gd._fullLayout && wrap.clientWidth > 0) Plotly.Plots.resize(gd).then(() => api.relayoutPin()).catch(() => {}); });
  ro.observe(wrap);
  api.build(dom);
  return api;
}

/* ═════════════════════ CARDS ═════════════════════ */
function legendHTML(items) { return (items || []).map(([k, c0, l]) => { const c = tc(c0); return `<span><i class="${k}" style="background:${k === 'dl' ? 'none' : c};color:${c}"></i>${l}</span>`; }).join(''); }

function cardShell(ch) {
  const c = el('article', 'card' + (ch.span <= 5 ? ' half' : ''));
  c.style.gridColumn = `span ${ch.span}`; c.id = 'card-' + ch.id;
  c.innerHTML = `<header><div><h3>${ch.title}</h3><p class="sub">${ch.sub || ''}</p></div><div class="tools"></div></header>
    ${ch.legend ? `<div class="legend">${legendHTML(ch.legend)}</div>` : ''}`;
  return c;
}

function buildChartCard(ch) {
  const card = cardShell(ch);
  if (ch.switch) { const seg = el('div', 'seg'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', ch.switch.label);
    state.cur[ch.id] = state.cur[ch.id] || ch.switch.default;
    ch.switch.options.forEach(o => { const b = el('button', null, o.label); b.setAttribute('aria-pressed', o.id === state.cur[ch.id]); b.onclick = () => {
      state.cur[ch.id] = o.id; $$('button', seg).forEach(x => x.setAttribute('aria-pressed', x === b)); api.build(); }; seg.append(b); });
    $('.tools', card).append(seg); }
  const wrap = el('div', 'plotwrap'); wrap.style.height = ch.h + 'px'; wrap.style.flex = 'none';
  wrap.innerHTML = '<div class="plotdiv"></div><div class="ovl"></div><div class="empty"></div>';
  card.append(wrap);
  const api = { card };
  requestAnimationFrame(() => { Object.setPrototypeOf(api, makeChart(card, ch, state.dom, { tag: ch.h >= 350 })); });
  return { card, api };
}

/* KPI cards */
function buildKpi(k) {
  const m = D.meta[k.s], card = el('article', 'card kpi');
  card.innerHTML = `<div class="k-top"><span class="k-lbl">${k.label}</span><span class="k-date"></span></div>
    <div class="k-val"><span class="v">—</span><small>${m.unit === '%' ? '' : m.unit}</small></div>
    <div class="k-row"><span class="badge d"></span><span class="badge s" style="display:none"></span></div>
    ${k.status === 'cover' ? '<div class="cover"><i></i><b style="left:50%"></b></div><div class="cover-l"><span>0</span><span>4.0 floor</span><span>8 mo</span></div>' : ''}
    <svg class="spark" viewBox="0 0 120 34" preserveAspectRatio="none"><path fill="none" stroke="${tc(k.spark)}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle r="3" fill="${tc(k.spark)}" stroke="${TH().dot}" stroke-width="1.5" cx="0" cy="0" style="display:none"/></svg>`;
  const R = { v: $('.v', card), date: $('.k-date', card), d: $('.badge.d', card), s: $('.badge.s', card), path: $('path', card), dot: $('circle', card), cov: $('.cover i', card) };
  const s = SER[k.s]; let sp = null;
  const prep = () => { const a = Math.max(state.dom[0], s.first), b = Math.min(state.dom[1], s.last); let mn = Infinity, mx = -Infinity;
    const lo = s.idxGE(a), hi = s.idx(b); for (let i = lo; i <= hi; i++) { mn = Math.min(mn, s.v[i]); mx = Math.max(mx, s.v[i]); }
    sp = { a, b, lo, hi, mn, mx: mx === mn ? mn + 1 : mx, ref: s.v[lo] }; };
  return { card, k, prep: () => { prep(); }, update(now) {
    if (!sp) prep();
    const mm = state.hoverM != null ? state.hoverM : now, i = Math.min(s.idx(mm), sp.hi);
    if (i < sp.lo) { R.v.textContent = '—'; R.date.textContent = 'no data in view'; if (R.cov) R.cov.style.width = '0%'; R.d.textContent = ''; R.s.style.display = 'none'; R.path.setAttribute('d', ''); R.dot.style.display = 'none'; return; }
    const v = s.v[i], ref = sp.ref, dv = v - ref;
    R.v.textContent = num(v, m.dec) + (m.unit === '%' ? '%' : ''); R.date.textContent = fmtM(s.t[i]);
    let txt, mag;
    if (k.delta === 'bps') { mag = dv * 100; txt = `${Math.abs(mag).toFixed(0)} bps`; }
    else if (k.delta === 'pct') { mag = ref ? dv / Math.abs(ref) * 100 : 0; txt = `${mag >= 0 ? '+' : '−'}${Math.abs(mag).toFixed(1)}%`; }
    else if (k.delta === 'pp') { mag = dv; txt = `${Math.abs(mag).toFixed(2)} pp`; }
    else { mag = dv; txt = `${Math.abs(mag).toFixed(1)} ${m.unit}`; }
    const arrow = Math.abs(mag) < 1e-9 ? '■' : mag > 0 ? '▲' : '▼';
    const up = mag > 0, flat = Math.abs(mag) < 1e-9;
    const cls = flat || k.good === 'neutral' ? '' : ((up && k.good === 'up') || (!up && k.good === 'down')) ? 'good' : 'bad';
    R.d.className = 'badge d ' + cls; R.d.innerHTML = `${arrow} ${txt} <small>vs ${fmtM(s.t[sp.lo])}</small>`;
    // status pill
    let st = null;
    if (k.status === 'band') st = v > 7.5 ? ['bad', 'Above 7.5% ceiling'] : v < 2.5 ? ['warn', 'Below 2.5% floor'] : (v > 7 || v < 3) ? ['warn', 'Near band edge'] : ['good', 'Within 2.5–7.5% band'];
    if (k.status === 'slope') st = v > .25 ? ['good', 'Normal slope'] : v < -.25 ? ['bad', 'Inverted'] : ['warn', 'Flat'];
    if (k.status === 'cover') { const c = SER.import_cover.at(mm); if (c != null) { st = c >= 4.5 ? ['good', `${c.toFixed(1)} mo cover · above 4.5`] : c >= 4 ? ['warn', `${c.toFixed(1)} mo cover · above 4.0`] : ['bad', `${c.toFixed(1)} mo cover · below 4.0`];
        if (R.cov) R.cov.style.width = clamp(c / 8 * 100, 0, 100) + '%'; if (k.s === 'import_cover') st = st; } }
    if (st) { R.s.style.display = ''; R.s.className = 'badge s ' + st[0]; R.s.textContent = '● ' + st[1]; } else R.s.style.display = 'none';
    // sparkline (drawn progressively)
    let d = '', lx = 0, ly = 0; const w = sp.b - sp.a || 1;
    for (let j = sp.lo; j <= i; j++) { lx = (s.t[j] - sp.a) / w * 120; ly = 32 - (s.v[j] - sp.mn) / (sp.mx - sp.mn) * 30; d += (j === sp.lo ? 'M' : 'L') + lx.toFixed(1) + ',' + ly.toFixed(1); }
    R.path.setAttribute('d', d); R.dot.setAttribute('cx', lx); R.dot.setAttribute('cy', ly); R.dot.style.display = '';
  } };
}

/* ── term-premium calculator ── */
function buildCalc(ch) {
  const card = cardShell(ch); const body = el('div', 'calc'); card.append(body);
  const s91 = SER.tb91, s182 = SER.tb182, s364 = SER.tb364;
  const toMon = m => `${Math.floor(m / 12)}-${pad(m % 12 + 1)}`;
  const first = Math.max(s91.first, s364.first), last = Math.min(s91.last, s364.last);
  state.calc = state.calc || { a: mOf('2017-01'), b: mOf('2020-03') };
  body.innerHTML = `<div class="big"><span id="tpv">—</span><small>pp</small></div><div id="tps"></div>
    <table><thead><tr><th></th><th><input type="month" id="ca" min="${toMon(first)}" max="${toMon(last)}" value="${toMon(state.calc.a)}" aria-label="Date A"></th>
    <th><input type="month" id="cb" min="${toMon(first)}" max="${toMon(last)}" value="${toMon(state.calc.b)}" aria-label="Date B"></th><th style="padding-left:6px">Now</th></tr></thead>
    <tbody><tr><td>91-day</td><td></td><td></td><td></td></tr><tr><td>182-day</td><td></td><td></td><td></td></tr><tr><td>364-day</td><td></td><td></td><td></td></tr>
    <tr class="sp"><td>Spread</td><td></td><td></td><td></td></tr></tbody></table>
    <p class="maplegend">Pick two months to compare the yield curve; “Now” follows the playhead.</p>`;
  const rows = $$('tbody tr', body);
  const col = (j, m) => { const v = [s91.at(m), s182.at(m), s364.at(m)]; v.push(v[0] != null && v[2] != null ? v[2] - v[0] : null);
    v.forEach((x, r) => rows[r].children[j].textContent = x == null ? '—' : (r === 3 ? (x >= 0 ? '+' : '−') + Math.abs(x).toFixed(2) : x.toFixed(2))); return v; };
  const upd = now => { const mm = state.hoverM != null ? state.hoverM : now; const n = col(3, Math.floor(mm)); col(1, state.calc.a); col(2, state.calc.b);
    $('#tpv', body).textContent = n[3] == null ? '—' : (n[3] >= 0 ? '+' : '−') + Math.abs(n[3]).toFixed(2);
    const v = n[3]; $('#tps', body).innerHTML = v == null ? '' : `<span class="badge ${v > .25 ? 'good' : v < -.25 ? 'bad' : 'warn'}">● ${v > .25 ? 'Normal slope' : v < -.25 ? 'Inverted curve' : 'Flat curve'}</span> <span class="k-date">${fmtM(s91.t[Math.max(0, s91.idx(mm))])}</span>`; };
  $('#ca', body).onchange = e => { if (e.target.value) { state.calc.a = mOf(e.target.value); upd(state.now); } };
  $('#cb', body).onchange = e => { if (e.target.value) { state.calc.b = mOf(e.target.value); upd(state.now); } };
  state.extras.push(upd); return card;
}

/* ═════════════════════ MAPS ═════════════════════ */
const geoBase = () => ({ showland: true, landcolor: TH().land, showocean: true, oceancolor: TH().ocean, showcountries: true, countrycolor: TH().country, countrywidth: .6,
  coastlinecolor: TH().coast, coastlinewidth: .6, showframe: false, showlakes: false, bgcolor: 'rgba(0,0,0,0)', resolution: 110 });
const mapLayout = () => ({ showlegend: false, margin: { l: 0, r: 0, t: 0, b: 0 }, paper_bgcolor: 'rgba(0,0,0,0)', font: { family: 'Inter, system-ui, sans-serif', size: 10, color: TH().text }, dragmode: false });
function arc(a, b, n = 40) { const r = Math.PI / 180, [lo1, la1] = [a[0] * r, a[1] * r], [lo2, la2] = [b[0] * r, b[1] * r];
  const d = 2 * Math.asin(Math.sqrt(Math.sin((la2 - la1) / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin((lo2 - lo1) / 2) ** 2)); const lon = [], lat = [];
  for (let i = 0; i <= n; i++) { const f = i / n, A = Math.sin((1 - f) * d) / Math.sin(d), B = Math.sin(f * d) / Math.sin(d);
    const x = A * Math.cos(la1) * Math.cos(lo1) + B * Math.cos(la2) * Math.cos(lo2), y = A * Math.cos(la1) * Math.sin(lo1) + B * Math.cos(la2) * Math.sin(lo2), z = A * Math.sin(la1) + B * Math.sin(la2);
    lat.push(Math.atan2(z, Math.hypot(x, y)) / r); lon.push(Math.atan2(y, x) / r); } return { lon, lat }; }

function buildMap(ch) {
  const card = cardShell(ch); const wrap = el('div', 'plotwrap'); wrap.style.height = ch.h + 'px'; wrap.style.flex = 'none';
  wrap.innerHTML = '<div class="plotdiv"></div><div class="ovl"><div class="mapbadge"><img alt=""><b></b></div></div>'; card.append(wrap);
  const gd = $('.plotdiv', wrap), badge = $('.mapbadge', wrap), bimg = $('img', badge), btxt = $('b', badge);
  const NB = [D.maps.nairobi.lon, D.maps.nairobi.lat];
  let draw = () => {}, ready = false, lastDraw = -9;
  const dom = () => state.dom;
  const colorTxt = TH().text;
  const kenya = { type: 'choropleth', locations: ['KEN'], z: [1], showscale: false, colorscale: [[0, TH().kenya], [1, TH().kenya]], marker: { line: { color: TH().kline, width: .8 } }, hoverinfo: 'skip' };
  if (ch.map === 'corridors') {
    const C = D.maps.corridors, arcs = C.map(c => arc([c.lon, c.lat], NB));
    let vmax = 0; C.forEach(c => { const s = SER[c.s]; for (let m = s.first + 11; m <= s.last; m++) vmax = Math.max(vmax, ttm(c.s, m) || 0); });
    const tr = [kenya, ...C.map((c, i) => ({ type: 'scattergeo', mode: 'lines', lon: arcs[i].lon, lat: arcs[i].lat, line: { color: tc(c.color), width: 2 }, opacity: .8, hoverinfo: 'skip' })),
      { type: 'scattergeo', mode: 'markers+text', lon: C.map(c => c.lon), lat: C.map(c => c.lat), text: C.map(c => c.name), textposition: 'top center', textfont: { size: 10, color: colorTxt, family: 'Inter' },
        marker: { size: [10, 10, 10], color: C.map(c => tc(c.color)), line: { color: TH().kline, width: 1.5 }, opacity: .95 }, hovertemplate: '%{text}<extra></extra>' },
      { type: 'scattergeo', mode: 'markers+text', lon: [NB[0]], lat: [NB[1]], text: ['Nairobi'], textposition: 'bottom center', textfont: { size: 10, color: TH().amber }, marker: { symbol: 'diamond', size: 11, color: tc(AMBER), line: { color: TH().kline, width: 1.5 } }, hoverinfo: 'skip' }];
    const L = { ...mapLayout(), geo: { ...geoBase(), projection: { type: 'natural earth' }, lonaxis: { range: [-112, 96] }, lataxis: { range: [-27, 62] } } };
    requestAnimationFrame(() => Plotly.newPlot(gd, tr, L, CFG).then(() => ready = true));
    draw = now => { const vals = C.map(c => ttm(c.s, now)); const tot = vals.reduce((a, b) => a + (b || 0), 0);
      Plotly.restyle(gd, { 'line.width': vals.map(v => v == null ? 0 : 1 + 15 * Math.sqrt(v / vmax)) }, [1, 2, 3].slice(0, C.length));
      Plotly.restyle(gd, { 'marker.size': [vals.map(v => v == null ? 4 : 10 + 30 * Math.sqrt(v / vmax))],
        text: [C.map((c, i) => vals[i] == null ? c.name : `${c.name}<br><b>$${(vals[i] / 1000).toFixed(2)} bn</b>`)] }, [C.length + 1]);
      btxt.innerHTML = `${fmtM(now)} · $${(tot / 1000).toFixed(2)} bn <small>12-mo</small>`; };
  } else if (ch.map === 'origins') {
    const O = D.maps.origins; let zmax = 0; O.forEach(o => { const s = SER[o.s]; for (let m = s.first + 11; m <= s.last; m++) zmax = Math.max(zmax, ttm(o.s, m) || 0); });
    const tr = [kenya, { type: 'choropleth', locations: O.map(o => o.iso), z: O.map(() => 0), zmin: 0, zmax: Math.sqrt(zmax), showscale: false,
      colorscale: [[0, TH().low], [.35, DARK ? '#4F7DB8' : '#8FB0D6'], [1, tc(NAVY)]], marker: { line: { color: TH().kline, width: .8 } }, text: O.map(o => o.name), hovertemplate: '%{text}<extra></extra>' },
      { type: 'scattergeo', mode: 'text', lon: O.map(o => o.lon), lat: O.map(o => o.lat), text: O.map(o => o.name), textfont: { size: 9.5, color: TH().text, family: 'Inter' }, hoverinfo: 'skip' },
      { type: 'scattergeo', mode: 'markers', lon: [NB[0]], lat: [NB[1]], marker: { symbol: 'diamond', size: 10, color: tc(AMBER), line: { color: TH().kline, width: 1.5 } }, hoverinfo: 'skip' }];
    const L = { ...mapLayout(), geo: { ...geoBase(), projection: { type: 'natural earth' }, lonaxis: { range: [-130, 150] }, lataxis: { range: [-42, 66] } } };
    requestAnimationFrame(() => Plotly.newPlot(gd, tr, L, CFG).then(() => ready = true));
    draw = now => { const vals = O.map(o => ttm(o.s, now)); let tot = 0;
      Plotly.restyle(gd, { z: [vals.map(v => v == null ? 0 : Math.sqrt(v))], text: [O.map((o, i) => `${o.name}: KSh ${vals[i] == null ? '—' : Math.round(vals[i]).toLocaleString()} bn`)] }, [1]);
      const top = vals.map((v, i) => i).sort((a, b) => (vals[b] || 0) - (vals[a] || 0)).slice(0, 6);
      Plotly.restyle(gd, { text: [O.map((o, i) => vals[i] == null || !top.includes(i) ? '' : `${o.name.replace('United Kingdom','UK').replace('United States','USA')}<br><b>${Math.round(vals[i]).toLocaleString()}</b>`)] }, [2]);
      vals.forEach(v => tot += v || 0); btxt.innerHTML = `${fmtM(now)} · KSh ${Math.round(tot).toLocaleString()} bn <small>12-mo, itemised</small>`; };
  } else if (ch.map === 'eac') {
    const E = D.maps.eac; let zabs = 8;
    const tr = [{ type: 'choropleth', locations: ['KEN'], z: [1], showscale: false, colorscale: [[0, TH().kenya], [1, TH().kenya]], marker: { line: { color: TH().kline, width: 1 } }, hoverinfo: 'skip' },
      { type: 'choropleth', locations: E.map(e => e.iso), z: E.map(() => 0), zmin: -zabs, zmax: zabs, showscale: false, marker: { line: { color: TH().kline, width: 1 } },
        colorscale: [[0, tc(AMBER)], [.5, TH().mid], [1, tc(NAVY)]], text: E.map(e => e.name), hovertemplate: '%{text}<extra></extra>' },
      { type: 'scattergeo', mode: 'text', lon: [32.4, 34.8, 28.7, 28.7, 37.9], lat: [1.4, -6.3, -1.7, -3.6, 0.4], textposition: ['middle center', 'middle center', 'middle left', 'middle left', 'middle center'], text: [], textfont: { size: 10, family: 'Inter', color: TH().text }, hoverinfo: 'skip' }];
    const L = { ...mapLayout(), geo: { ...geoBase(), scope: 'africa', resolution: 50, projection: { type: 'mercator' }, lonaxis: { range: [23, 43.5] }, lataxis: { range: [-12.5, 6.5] }, showcoastlines: true } };
    requestAnimationFrame(() => Plotly.newPlot(gd, tr, L, CFG).then(() => ready = true));
    draw = now => { const d0 = Math.max(dom()[0], 0); const chg = E.map(e => { const s = SER[e.s], i0 = s.idxGE(d0), i = s.idx(now); if (i < i0 || i0 >= s.n) return null; return (s.v[i] / s.v[i0] - 1) * 100; });
      zabs = Math.max(5, ...E.map(e => { const s = SER[e.s], i0 = s.idxGE(d0); let mx = 0; if (i0 >= s.n) return 0; for (let i = i0; i <= s.idx(dom()[1]); i++) mx = Math.max(mx, Math.abs(s.v[i] / s.v[i0] - 1) * 100); return mx; }));
      Plotly.restyle(gd, { z: [chg.map(c => c == null ? 0 : c)], zmin: -zabs, zmax: zabs, text: [E.map((e, i) => `${e.name}: ${chg[i] == null ? '—' : (chg[i] >= 0 ? '+' : '−') + Math.abs(chg[i]).toFixed(1) + '% (' + e.cur + ' per KSh)'}`)] }, [1]);
      Plotly.restyle(gd, { text: [E.map((e, i) => `${e.name}<br><b>${chg[i] == null ? '' : (chg[i] >= 0 ? '+' : '−') + Math.abs(chg[i]).toFixed(1) + '%'}</b>`).concat(['Kenya'])] }, [2]);
      btxt.innerHTML = `${fmtM(now)} <small>vs ${fmtM(Math.max(d0, SER.fx_ugx.first))}</small>`; };
    const lg = el('div', 'maplegend', `<span style="color:${tc(NAVY)}">■</span> Shilling gained · <span style="color:${tc(AMBER)}">■</span> shilling lost against that currency. Rwanda & Burundi are small on this scale.`); card.append(lg);
  }
  state.maps.push({ draw: now => { if (!ready) return; const p = presAt(now); bimg.src = p.img; badge.style.setProperty('--ring', p.color); if (Math.abs(now - lastDraw) < .09 && now !== state.dom[1]) return; lastDraw = now; draw(now); }, gd, force() { lastDraw = -9; } });
  return card;
}

/* ═════════════════════ RACE (ranking) ═════════════════════ */
function buildRace(ch) {
  const card = cardShell(ch), O = D.maps.origins, RH = 27; const box = el('div', 'race'); box.style.height = (O.length * RH + 6) + 'px'; card.append(box);
  let gmax = 0; O.forEach(o => { const s = SER[o.s]; for (let m = s.first + 11; m <= s.last; m++) gmax = Math.max(gmax, ttm(o.s, m) || 0); });
  const rows = O.map((o, i) => { const r = el('div', 'row'); r.innerHTML = `<span class="nm">${o.name}</span><div class="bar"><i></i></div><span class="vl"></span>`; box.append(r); return r; });
  state.extras.push(now => { const vals = O.map(o => ttm(o.s, now) || 0); const order = vals.map((v, i) => i).sort((a, b) => vals[b] - vals[a]); const mx = Math.max(...vals, 1);
    const scale = Math.max(gmax * .55, mx); order.forEach((i, rank) => { const r = rows[i]; r.style.transform = `translateY(${rank * RH}px)`; $('i', r).style.width = (vals[i] / scale * 100) + '%'; $('.vl', r).textContent = Math.round(vals[i]).toLocaleString(); }); });
  return card;
}

/* ═════════════════════ TIMELINE / CHROME ═════════════════════ */
function buildTimeline() {
  const [d0, d1] = state.dom, span = d1 - d0 || 1, eras = $('#tlEras'), axis = $('#tlAxis');
  eras.innerHTML = ''; axis.innerHTML = '';
  if (state.tab && state.tab.compare) { const st = span / 12 <= 12 ? 1 : span / 12 <= 24 ? 2 : 5;
    for (let y = 0; y * 12 <= d1; y += st) { const e = el('span', null, 'Yr ' + y); e.style.left = ((y * 12 - d0) / span * 100) + '%'; axis.append(e); } return; }
  PRES.forEach(p => { const a = Math.max(p.m0, d0), b = Math.min(p.m1, d1); if (a >= b) return; const w = (b - a) / span * 100;
    const e = el('div', 'era', `${w > 9 ? `<img src="${p.img}" alt="">` : ''}${w > 14 ? p.short : ''}`); e.style.cssText = `left:${(a - d0) / span * 100}%;width:${w}%;background:${p.color}`; e.title = `${p.name} · ${p.term}`; eras.append(e); });
  const yrs = span / 12, step = yrs <= 8 ? 1 : yrs <= 16 ? 2 : yrs <= 32 ? 5 : 10;
  for (let y = Math.ceil(d0 / 12); y * 12 <= d1; y++) { if (y % step) continue; const s = el('span', null, y); s.style.left = ((y * 12 - d0) / span * 100) + '%'; axis.append(s); }
}
let lastPres = null;
function updateChrome(now) {
  const p = presAt(now), [d0, d1] = state.dom;
  $('#clockDate').textContent = state.tab && state.tab.compare ? `Month ${Math.floor(now)} · Yr ${Math.floor(now / 12) + 1}` : fmtM(now);
  $('#tlHead').style.left = (clamp((now - d0) / (d1 - d0 || 1), 0, 1) * 100) + '%';
  if (p !== lastPres) { const first = lastPres === null; lastPres = p; $('#prezImg').src = p.img; $('#prezName').textContent = p.name; $('#prezTerm').textContent = `${p.ordinal} · ${p.term}`;
    $('.prez-img').style.setProperty('--ring', p.color);
    if (!first) { const pi = $('.prez-img'); pi.classList.remove('pop'); void pi.offsetWidth; pi.classList.add('pop'); } }
  $('#btnPlay').textContent = state.playing ? '❚❚' : '▶';
}
function setupTimelineDrag() {
  const tl = $('#timeline'); let drag = false;
  const at = e => { const r = tl.getBoundingClientRect(); const f = clamp((e.clientX - r.left) / r.width, 0, 1); state.now = state.dom[0] + f * (state.dom[1] - state.dom[0]); renderAll(true); };
  tl.addEventListener('pointerdown', e => { drag = true; tl.setPointerCapture(e.pointerId); pause(); at(e); });
  tl.addEventListener('pointermove', e => { if (drag) at(e); });
  tl.addEventListener('pointerup', () => drag = false);
  tl.addEventListener('keydown', e => { const stp = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (stp) { pause(); state.now = clamp(Math.round(state.now) + stp, state.dom[0], state.dom[1]); renderAll(true); e.preventDefault(); } });
}

/* ═════════════════════ CLOCK ═════════════════════ */
function renderAll(force) {
  const now = state.now; updateChrome(now);
  state.kpis.forEach(k => k.update(now));
  state.charts.forEach(c => c.draw(now));
  state.maps.forEach(m => m.draw(now));
  state.extras.forEach(f => f(now));
}
function frame(ts) {
  if (state.playing) {
    const dt = Math.min(100, ts - state.lastTs) / 1000; state.lastTs = ts;
    state.now = Math.min(state.dom[1], state.now + dt * state.mps * state.speed);
    if (state.now >= state.dom[1]) { state.playing = false; }
    renderAll();
  }
  requestAnimationFrame(frame);
}
function play() { if (state.now >= state.dom[1] - .01) state.now = state.dom[0]; state.playing = true; state.lastTs = performance.now(); }
function pause() { state.playing = false; updateChrome(state.now); }
function setDomain(dom, autoplay = true) {
  state.dom = dom; state.mps = Math.max(10, (dom[1] - dom[0]) / 16); state.now = dom[0]; state.hoverM = null;
  buildTimeline(); lastPres = null;
  state.charts.forEach(c => c.build && c.build(dom)); state.kpis.forEach(k => k.prep());
  state.maps.forEach(m => m.force && m.force());
  if (autoplay && !reduceMotion) { state.playing = true; state.lastTs = performance.now(); } else { state.playing = false; if (reduceMotion) state.now = dom[1]; }
  renderAll();
}
function setHover(m, src) {
  state.hoverM = m;
  state.charts.forEach(c => c !== src && c.cross && c.cross(m));
  if (!state.playing) { state.kpis.forEach(k => k.update(state.now)); state.extras.forEach(f => f(state.now)); }
}

/* ═════════════════════ RANGE CHIPS ═════════════════════ */
function tabBounds() { const t = state.tab; return t.explorer ? state.xpBounds : { span: t.span_idx, max: t.max_idx }; }
function domainFor() {
  const { span, max } = tabBounds(), k = state.rangeKey;
  if (k === 'core') return [span[0], span[1]];
  if (k === 'all') return [max[0], max[1]];
  if (k === 'custom' && state.custom) return [clamp(state.custom[0], max[0], max[1] - 1), clamp(state.custom[1], max[0] + 1, max[1])];
  const p = PRES.find(x => x.id === k); if (p) return [Math.max(p.m0, max[0]), Math.min(p.m1 - 1, max[1])];
  return [span[0], span[1]];
}
function buildChips() {
  const { span, max } = tabBounds(), box = $('#rangeChips'); box.innerHTML = '';
  const same = span[0] === max[0] && span[1] === max[1];
  const add = (key, html, disabled, color) => { const b = el('button', 'chip', html); b.setAttribute('aria-pressed', state.rangeKey === key); b.disabled = !!disabled; if (color) b.style.setProperty('--c', color);
    b.onclick = () => { state.rangeKey = key; track('range_change', { range: key }); buildChips(); applyRange(); }; box.append(b); };
  add('core', same ? `All ${Math.floor(span[0] / 12)}–${String(Math.floor(span[1] / 12)).slice(2)}` : `Core ${Math.floor(span[0] / 12)}–${String(Math.floor(span[1] / 12)).slice(2)}`);
  if (!same) add('all', `All ${Math.floor(max[0] / 12)}–${String(Math.floor(max[1] / 12)).slice(2)}`);
  PRES.forEach(p => { const a = Math.max(p.m0, max[0]), b = Math.min(p.m1 - 1, max[1]); add(p.id, `<img src="${p.img}" alt="">${p.short}`, b - a < 11, p.color); });
  const y0 = Math.floor(max[0] / 12), y1 = Math.floor(max[1] / 12), f = $('#yFrom'), t = $('#yTo'); f.innerHTML = t.innerHTML = '';
  for (let y = y0; y <= y1; y++) { f.append(new Option(y, y)); t.append(new Option(y, y)); }
  const dom = domainFor(); f.value = Math.floor(dom[0] / 12); t.value = Math.floor(dom[1] / 12);
  const chg = () => { let a = +f.value, b = +t.value; if (b <= a) { b = Math.min(y1, a + 1); a = Math.min(a, b - 1); t.value = b; f.value = a; }
    state.rangeKey = 'custom'; state.custom = [Math.max(a * 12, max[0]), Math.min(b * 12 + 11, max[1])]; $$('.chip', box).forEach(c => c.setAttribute('aria-pressed', false)); applyRange(); };
  f.onchange = chg; t.onchange = chg;
}

/* ═════════════════════ VIEWS ═════════════════════ */
function clearView() {
  state.charts.forEach(c => c.destroy && c.destroy()); state.maps.forEach(m => { try { Plotly.purge(m.gd); } catch (e) {} });
  state.charts = []; state.kpis = []; state.maps = []; state.extras = []; state.hoverM = null; $('#view').innerHTML = '';
}
function buildStandardView(t) {
  const v = $('#view');
  v.append(el('div', 'tabhead', `<div><h2>${t.label}</h2><p>${t.blurb}</p></div><p>Hover for a synchronized crosshair · drag the timeline to scrub · ⏸ to explore</p>`));
  const kp = el('div', 'kpis'); kp.style.setProperty('--kc', t.kpis.length);
  t.kpis.forEach(k => { const kk = buildKpi(k); state.kpis.push(kk); kp.append(kk.card); }); v.append(kp);
  const g = el('div', 'grid');
  t.charts.forEach(ch => { let card;
    if (ch.kind === 'calculator') card = buildCalc(ch); else if (ch.kind === 'map') card = buildMap(ch); else if (ch.kind === 'race') card = buildRace(ch);
    else { const r = buildChartCard(ch); card = r.card; state.charts.push(r.api); }
    g.append(card); });
  v.append(g);
}
function startPlayback(autoplay = true) {
  const dom = state.dom; state.mps = Math.max(10, (dom[1] - dom[0]) / 16); state.now = dom[0];
  state.kpis.forEach(k => k.prep());
  if (reduceMotion) { state.now = dom[1]; state.playing = false; } else if (autoplay) { state.playing = true; state.lastTs = performance.now(); }
  renderAll();
}
let showSeq = 0;
function showTab(id) {
  const t = tabById(id), seq = ++showSeq, ids = t.needs || [];
  if (have(ids)) { status(''); return showTab0(id); }
  pause(); clearView(); state.tab = t; history.replaceState(null, '', '#' + id);
  $$('.tab').forEach(b => b.setAttribute('aria-selected', b.dataset.id === id));
  status('Loading data…');
  need(ids).then(() => { if (seq === showSeq) { status(''); showTab0(id); } },
    e => { track('data_error', { tab: id }); if (seq === showSeq) status(e.message, true, () => showTab(id)); });
}
function showTab0(id) {
  pause(); clearView(); state.tab = tabById(id); history.replaceState(null, '', '#' + id);
  $$('.tab').forEach(b => b.setAttribute('aria-selected', b.dataset.id === id));
  document.body.dataset.mode = state.tab.compare ? 'compare' : '';
  if (state.tab.explorer) { buildExplorer(); return; }
  if (state.tab.compare) { buildCompare(); return; }
  if (!validRange()) state.rangeKey = 'core';
  buildChips(); state.dom = domainFor(); buildTimeline(); lastPres = null;
  buildStandardView(state.tab);
  setTimeout(() => startPlayback(), 450);
}
function validRange() { const k = state.rangeKey; if (k === 'core' || k === 'all' || k === 'custom') return true;
  const p = PRES.find(x => x.id === k), { max } = tabBounds(); return p && Math.min(p.m1 - 1, max[1]) - Math.max(p.m0, max[0]) >= 11; }
function applyRange() { if (state.tab.explorer) { xpRefresh(false); return; }
  state.dom = domainFor(); buildTimeline(); lastPres = null; state.charts.forEach(c => c.build && c.build(state.dom)); state.maps.forEach(m => m.force && m.force());
  startPlayback(); }

/* ═════════════════════ EXPLORER ═════════════════════ */
const XP_COLORS = [NAVY, AMBER, EMERALD, BLUE];
const xc = i => tc(XP_COLORS[i]);
function xpBoundsFor(sel) { let a = Infinity, b = -Infinity; sel.forEach(id => { a = Math.min(a, SER[id].first); b = Math.max(b, SER[id].last); });
  return isFinite(a) ? { span: [a, b], max: [a, b] } : { span: [0, 1], max: [0, 1] }; }
function buildExplorer() {
  const v = $('#view');
  v.append(el('div', 'tabhead', `<div><h2>Trendline Explorer</h2><p>Pick up to four indicators — each line draws itself through time with the president in office riding its tip.</p></div><p>Overlay · Indexed · Panels</p>`));
  const wrap = el('div', 'xp'), side = el('aside', 'card xp-side'), main = el('div');
  side.innerHTML = `<h4>Quick views</h4><div class="presets"></div><h4>Layout</h4><div class="seg" id="xpMode" style="margin-bottom:10px">
    <button data-m="overlay">Overlay</button><button data-m="indexed" title="Every series rebased to 100 at the start of the period">Indexed</button><button data-m="panels">Panels</button></div>
    <h4>Selected <span id="xpCount"></span></h4><div class="sel-chips" id="xpSel"></div><div class="xp-note" id="xpNote"></div>
    <h4>Indicators</h4><input type="search" id="xpSearch" placeholder="Search indicators…" aria-label="Search indicators"><div id="xpList"></div>`;
  const card = el('article', 'card'); card.id = 'card-xp';
  card.innerHTML = `<header><div><h3 id="xpTitle">—</h3><p class="sub" id="xpSub"></p></div><div class="tools"></div></header><div class="legend" id="xpLegend"></div>
    <div class="plotwrap" style="height:500px;flex:none"><div class="plotdiv"></div><div class="ovl"></div><div class="empty"></div></div>`;
  const score = el('div', 'score'); score.id = 'xpScore'; main.append(card, score); wrap.append(side, main); v.append(wrap);
  const pr = $('.presets', side); D.presets.forEach(p => { const b = el('button', null, p.label); b.onclick = () => { state.xp.sel = p.series.slice(); state.xp.mode = p.mode; $('#xpSearch').value = ''; xpRefresh(true); }; pr.append(b); });
  $$('#xpMode button', side).forEach(b => b.onclick = () => { state.xp.mode = b.dataset.m; xpRefresh(false); });
  $('#xpSearch', side).oninput = xpList;
  xpRefresh(true);
}
let xpChart = null;
function xpList() {
  const q = ($('#xpSearch').value || '').toLowerCase().trim(), box = $('#xpList'), sel = state.xp.sel; box.innerHTML = '';
  D.groups.forEach(g => { const ids = Object.keys(D.meta).filter(id => D.meta[id].explore && D.meta[id].group === g && (!q || (D.meta[id].label + ' ' + g).toLowerCase().includes(q)));
    if (!ids.length) return; const gr = el('div', 'grp', `<div>${g}</div>`);
    ids.forEach(id => { const m = D.meta[id], on = sel.includes(id), dis = !on && sel.length >= 4;
      const l = el('label', 'opt' + (dis ? ' dis' : ''), `<input type="checkbox" ${on ? 'checked' : ''} ${dis ? 'disabled' : ''}><span>${m.label}<small>${m.unit} · ${fmtM(m.first)}–${fmtM(m.last)}</small></span>`);
      $('input', l).onchange = e => { if (e.target.checked) state.xp.sel.push(id); else state.xp.sel = state.xp.sel.filter(x => x !== id); xpRefresh(true); };
      gr.append(l); }); box.append(gr); });
}
function xpRefresh(boundsChanged) {
  const ids = state.xp.sel;
  if (have(ids)) { status(''); return xpRefresh0(boundsChanged); }
  pause(); status('Loading data…');
  need(ids).then(() => { status(''); xpRefresh0(boundsChanged); }, e => { track('data_error', { tab: 'explorer' }); status(e.message, true, () => xpRefresh(boundsChanged)); });
}
function xpRefresh0(boundsChanged) {
  track('explorer_select', { indicators: state.xp.sel.join(','), layout: state.xp.mode });
  const sel = state.xp.sel; pause();
  state.xpBounds = xpBoundsFor(sel);
  if (boundsChanged) { if (!validRange()) state.rangeKey = 'core'; buildChips(); }
  state.dom = domainFor(); buildTimeline(); lastPres = null;
  $$('#xpMode button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === state.xp.mode));
  $('#xpCount').textContent = `(${sel.length}/4)`;
  const chips = $('#xpSel'); chips.innerHTML = '';
  sel.forEach((id, i) => { const c = el('span', 'sel-chip', `<i style="background:${xc(i)}"></i>${D.meta[id].label}<button aria-label="Remove ${D.meta[id].label}">✕</button>`);
    $('button', c).onclick = () => { state.xp.sel = state.xp.sel.filter(x => x !== id); xpRefresh(true); }; chips.append(c); });
  xpList();
  state.charts.forEach(c => c.destroy && c.destroy()); state.charts = []; state.extras = []; state.kpis = [];
  const card = $('#card-xp'), emptyEl = $('.empty', card);
  if (!sel.length) { $('#xpTitle').textContent = 'Choose an indicator'; $('#xpSub').textContent = ''; $('#xpLegend').innerHTML = ''; $('#xpScore').innerHTML = '';
    emptyEl.classList.add('on'); emptyEl.innerHTML = '<div><b>Nothing selected</b><br>Pick a quick view or tick an indicator on the left.</div>'; $('#xpNote').textContent = ''; return; }
  emptyEl.classList.remove('on');
  const dom = state.dom, units = [...new Set(sel.map(id => D.meta[id].unit))];
  let mode = state.xp.mode, note = '';
  if (mode === 'overlay' && units.length > 2) { mode = 'indexed'; note = 'Three or more different units — shown indexed (start = 100) so they share one axis.'; }
  const traces = sel.map((id, i) => { const s = SER[id], t = { s: id, kind: 'line', name: D.meta[id].label, color: XP_COLORS[i], width: 2.4, axis: 'y' };
    if (mode === 'indexed') { const lo = s.idxGE(Math.max(dom[0], s.first)), base = s.v[Math.min(lo, s.n - 1)];
      t.vals = s.v.map(x => base > 0 ? x / base * 100 : 100 + (x - base)); t.name_suffix = ' idx'; t.dec = 1; if (!(base > 0)) t.name += ' (Δ from start)'; }
    return t; });
  if (mode === 'indexed' && traces.some(t => t.vals && Math.max(...t.vals.slice(SER[t.s].idxGE(dom[0]), SER[t.s].idx(dom[1]) + 1)) > 1500)) note = (note ? note + ' ' : '') + 'An index above 1,500 means the series started near zero — Overlay or Panels reads better.';
  let axes;
  if (mode === 'overlay') { axes = { y: { domain: [0, 1], unit: units[0], title: units[0] } };
    if (units.length > 1) { axes.y2 = { domain: [0, 1], side: 'right', overlaying: 'y', unit: units[1], title: units[1] }; traces.forEach(t => { if (D.meta[t.s].unit === units[1]) t.axis = 'y2'; }); } }
  else if (mode === 'indexed') axes = { y: { domain: [0, 1], title: 'Index (start = 100)' } };
  else { const n = traces.length, gap = .07, h = (1 - gap * (n - 1)) / n; axes = {};
    traces.forEach((t, i) => { const id = i === 0 ? 'y' : 'y' + (i + 1); t.axis = id; axes[id] = { domain: [1 - (i + 1) * h - i * gap, 1 - i * h - i * gap], unit: D.meta[t.s].unit, title: D.meta[t.s].unit }; }); }
  const years = (dom[1] - dom[0]) / 12;
  const ch = { id: 'xp', span: 12, traces, avatar: 'main', events: years >= 10 ? 'labels' : 'plain', unit: units[0] };
  $('#xpTitle').textContent = sel.map(id => D.meta[id].label).join(' · ');
  $('#xpSub').textContent = { overlay: 'Raw values' + (units.length > 1 ? ' on two axes' : ''), indexed: 'Indexed to 100 at the start of the selected period', panels: 'One panel per indicator, shared time axis' }[mode];
  const none = sel.filter(id => SER[id].last < dom[0] || SER[id].first > dom[1]).map(id => D.meta[id].label);
  if (none.length) note = (note ? note + ' ' : '') + `No data in this period for: ${none.join(', ')}.`;
  const nt = $('#xpNote'); nt.textContent = note; nt.className = 'xp-note' + (note ? ' warn' : '');
  $('#xpLegend').innerHTML = traces.map(t => `<span><i class="ln" style="background:${tc(t.color)}"></i>${t.name}</span>`).join('');
  xpChart = makeChart(card, ch, dom, { extra: { axes }, tag: true, avatarSize: 50 }); state.charts.push(xpChart);
  xpScorecards(dom);
  setTimeout(() => startPlayback(), 500);
}
function xpScorecards(dom) {
  const box = $('#xpScore'); box.innerHTML = '';
  state.xp.sel.forEach(id => { const s = SER[id], m = D.meta[id], card = el('article', 'card');
    const pctUnit = m.unit === '%' || m.unit === 'pp';
    let rows = '', prevAvg = null;
    PRES.forEach(p => { const a = Math.max(p.m0, dom[0], s.first), b = Math.min(p.m1 - 1, dom[1], s.last), lo = s.idxGE(a), hi = s.idx(b);
      if (a > b || hi < lo) { rows += `<tr><td><img src="${p.img}" alt="" style="--c:${p.color}">${p.short}</td><td colspan="5" class="na">no data in period</td></tr>`; return; }
      let sum = 0; for (let i = lo; i <= hi; i++) sum += s.v[i]; const avg = sum / (hi - lo + 1), v0 = s.v[lo], v1 = s.v[hi], d = v1 - v0;
      const vp = prevAvg ? (avg - prevAvg.v) / Math.abs(prevAvg.v) * 100 : null, vsTxt = vp == null || !isFinite(vp) ? '—' : `<b class="vsp ${vp >= 0 ? 'up' : 'dn'}">${vp >= 0 ? '▲ +' : '▼ −'}${Math.abs(vp).toFixed(1)}%</b> <small>vs ${prevAvg.p.short}</small>`; prevAvg = { v: avg, p };
      const chg = pctUnit ? `${d >= 0 ? '+' : '−'}${Math.abs(d).toFixed(2)} pp` : (v0 ? `${d >= 0 ? '+' : '−'}${Math.abs(d / Math.abs(v0) * 100).toFixed(1)}%` : '—');
      rows += `<tr><td><img src="${p.img}" alt="" style="--c:${p.color}">${p.short}</td><td>${fmtM(s.t[lo])} – ${fmtM(s.t[hi])}</td><td>${fmtVal(id, avg, false)}</td><td>${fmtVal(id, v0, false)} → ${fmtVal(id, v1, false)}</td><td><b>${chg}</b></td><td>${vsTxt}</td></tr>`; });
    card.innerHTML = `<h3>${m.label} — by presidency</h3><p class="sub">${m.unit} · within the selected period · average, first → last reading, change, and % change of the average from the previous leader</p>
      <table><thead><tr><th>President</th><th>Covered</th><th>Avg</th><th>Start → end</th><th>Change</th><th>Avg vs previous leader</th></tr></thead><tbody>${rows}</tbody></table>`;
    box.append(card); });
}


/* ═════════════════════ PRESIDENCY COMPARE ═════════════════════ */
const CMP_PRESETS = [['Inflation', 'infl_12m'], ['Policy rate', 'cbr'], ['USD / KES', 'fx_usd'], ['Public debt', 'debt_total'], ['Private credit growth', 'cred_growth'],
  ['GDP growth', 'gdp_growth'], ['FX reserves', 'res_official'], ['Remittances (12m)', 'rem_ttm'], ['Revenue (12m)', 'rev_ttm']];
const CMP_MATRIX = ['infl_12m', 'cbr', 'tb91', 'lend', 'fx_usd', 'res_official', 'import_cover', 'cred_growth', 'bk_npl_ratio', 'nasi', 'rem_total', 'debt_total',
  'debt_ext_share', 'gdp_growth', 'rev_total', 'exp_total', 'int_share', 'mm_accounts'].filter(id => D.meta[id]);
state.cmp = { id: 'infl_12m', rebase: false };
function cmpTerms(id, rebase) {
  const s = SER[id], pctU = s.meta.unit === '%' || s.meta.unit === 'pp';
  return PRES.map(p => { const lo = s.idxGE(p.f0), hi = s.idx(Math.min(p.f1, s.last));
    if (lo >= s.n || hi < lo || s.t[lo] > p.f1) return { p, none: true };
    const t0 = s.t[lo], xs = [], raw = []; for (let i = lo; i <= hi; i++) { xs.push(s.t[i] - t0); raw.push(s.v[i]); }
    const b = raw[0], ys = raw.map(v => !rebase ? v : pctU || !b ? v - b : (v / b - 1) * 100), cum = []; let acc = 0; raw.forEach(v => cum.push(acc += v));
    const closed = p.f1 < 1e9, t1 = s.t[hi];
    return { p, xs, raw, ys, cum, t0, t1, n: raw.length, avg: acc / raw.length, first: b, last: raw[raw.length - 1], xmax: xs[xs.length - 1], closed,
      full: !closed || t1 >= p.f1 - 1, late: t0 > p.f0 + 1, hi: Math.max(...raw), lo: Math.min(...raw) }; }); }
const runAvg = (T, x) => { let k = -1; for (let i = 0; i < T.xs.length && T.xs[i] <= x; i++) k = i; return k < 0 ? null : T.cum[k] / (k + 1); };
const pctChg = (a, b) => (a == null || b == null || !b) ? null : (a - b) / Math.abs(b) * 100;
const sgnTxt = (v, d = 1) => `${v >= 0 ? '▲ +' : '▼ −'}${Math.abs(v).toFixed(d)}%`;
const cmpAvgTxt = (id, v) => v == null ? '—' : fmtVal(id, v, false);

function buildCompare() {
  const v = $('#view'), C = state.cmp;
  v.append(el('div', 'tabhead', `<div><h2>Presidency Compare</h2><p>${state.tab.blurb}</p></div><p>Each line starts at the first reading in that presidency · dotted line = end of a term</p>`));
  const ctl = el('div', 'cmp-ctl'), sel = el('select'); sel.setAttribute('aria-label', 'Indicator');
  D.groups.forEach(g => { const og = el('optgroup'); og.label = g; Object.keys(D.meta).filter(id => D.meta[id].explore && D.meta[id].group === g).forEach(id => og.append(new Option(`${D.meta[id].label} (${D.meta[id].unit})`, id))); if (og.children.length) sel.append(og); });
  sel.value = C.id; ctl.append(sel);
  const seg = el('div', 'seg'); [['raw', 'Actual values'], ['since', 'Change since start of term']].forEach(([k, l]) => { const b = el('button', null, l); b.dataset.k = k; seg.append(b); }); ctl.append(seg);
  const pr = el('div', 'presets'); CMP_PRESETS.forEach(([l, id]) => { if (!D.meta[id]) return; const b = el('button', null, l); b.onclick = () => { C.id = id; sel.value = id; cmpRefresh(); }; pr.append(b); }); ctl.append(pr);
  v.append(ctl);
  const card = el('article', 'card'); card.id = 'card-cmp';
  card.innerHTML = `<header><div><h3 id="cmpTitle">—</h3><p class="sub" id="cmpSub"></p></div><div class="tools"></div></header><div class="cmp-legend" id="cmpLegend"></div>
    <div class="plotwrap" style="height:440px;flex:none"><div class="plotdiv"></div><div class="ovl"></div><div class="empty"></div></div>`;
  v.append(card);
  const cards = el('div', 'cmpcards'); cards.id = 'cmpCards'; v.append(cards);
  const mx = el('article', 'card matrix'); mx.id = 'cmpMatrix'; v.append(mx);
  sel.onchange = () => { C.id = sel.value; cmpRefresh(); };
  $$('button', seg).forEach(b => b.onclick = () => { C.rebase = b.dataset.k === 'since'; cmpRefresh(); });
  cmpRefresh(true);
}
let cmpApi = null;
function cmpRefresh(first) {
  const ids = [state.cmp.id, ...CMP_MATRIX];
  if (have(ids)) { status(''); return cmpRefresh0(first); }
  pause(); status('Loading data…');
  need(ids).then(() => { status(''); cmpRefresh0(first); }, e => { track('data_error', { tab: 'compare' }); status(e.message, true, () => cmpRefresh(first)); });
}
function cmpRefresh0(first) {
  track('compare_indicator', { indicator: state.cmp.id, mode: state.cmp.rebase ? 'since_start' : 'actual' });
  const C = state.cmp, id = C.id, m = D.meta[id], card = $('#card-cmp'), wrap = $('.plotwrap', card), gd = $('.plotdiv', wrap), ovl = $('.ovl', wrap), emptyEl = $('.empty', wrap);
  pause(); state.charts.forEach(c => c.destroy && c.destroy()); state.charts = []; state.extras = []; ovl.innerHTML = '';
  const T = cmpTerms(id, C.rebase), have = T.filter(t => !t.none), pctU = m.unit === '%' || m.unit === 'pp';
  $$('.cmp-ctl select option').forEach(o => o.selected = o.value === id); $$('.cmp-ctl .seg button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.k === 'since') === C.rebase));
  const yU = C.rebase ? (pctU ? 'pp change' : '% change') : m.unit;
  $('#cmpTitle').textContent = m.label + (C.rebase ? ' — change since start of each term' : ' — by presidency');
  $('#cmpSub').textContent = `${m.unit} · ${m.group} · x-axis = years into the period covered in each presidency`;
  $('#cmpLegend').innerHTML = T.map(t => `<span style="--c:${tc(t.p.color)}${t.none ? ';opacity:.45' : ''}"><img src="${t.p.img}" alt="">${t.p.short}${t.none ? ' · no data' : ''}</span>`).join('');
  const maxX = Math.max(12, ...have.map(t => t.xmax)); state.dom = [0, maxX]; buildTimeline(); lastPres = null;
  if (!have.length) { emptyEl.classList.add('on'); emptyEl.innerHTML = '<div><b>No data</b><br>This indicator has no readings in any presidency.</div>'; try { Plotly.purge(gd); } catch (e) {} }
  else { emptyEl.classList.remove('on');
    let mn = Infinity, mx = -Infinity; have.forEach(t => t.ys.forEach(y => { if (y != null) { mn = Math.min(mn, y); mx = Math.max(mx, y); } }));
    if (C.rebase) { mn = Math.min(mn, 0); mx = Math.max(mx, 0); } const sp = (mx - mn) || Math.abs(mx) || 1; mn -= sp * .08; mx += sp * .1; const yr = [mn, mx];
    const tv = [], tt = [], stepY = maxX > 240 ? 60 : maxX > 120 ? 24 : 12; for (let x = 0; x <= maxX + 1; x += stepY) { tv.push(x); tt.push('Yr ' + x / 12); }
    const dec = m.dec, u = unitSfx(m.unit);
    const tr = T.map(t => ({ type: 'scatter', mode: 'lines', x: [0], y: [null], name: t.p.short, line: { color: tc(t.p.color), width: 2.6 }, showlegend: false,
      hovertemplate: `${t.p.short} · month %{x}<br>%{y:,.${dec}f}${C.rebase ? (pctU ? ' pp' : '%') : u}<extra></extra>` }));
    const L = { margin: { l: 50, r: 16, t: 50, b: 28 }, paper_bgcolor: 'rgba(0,0,0,0)', plot_bgcolor: 'rgba(0,0,0,0)', font: { family: 'Inter, system-ui, sans-serif', size: 10, color: TH().font },
      showlegend: false, hovermode: 'x', dragmode: false, hoverlabel: { bgcolor: TH().hbg, bordercolor: DARK ? '#33476A' : NAVY, font: { color: TH().hfont, size: 11 } },
      xaxis: { range: [-1, maxX + 2], tickvals: tv, ticktext: tt, fixedrange: true, gridcolor: TH().grid, showline: true, linecolor: TH().line, zeroline: false, ticklen: 0, title: { text: 'Time into the period covered', font: { size: 10 }, standoff: 6 } },
      yaxis: { range: yr, fixedrange: true, gridcolor: TH().grid, zeroline: true, zerolinecolor: TH().zero, ticklen: 0, ticksuffix: (C.rebase ? (pctU ? ' pp' : '%') : m.unit === '%' ? '%' : ''), title: { text: yU, font: { size: 10 }, standoff: 4 } } };
    const S = 46, pins = T.map(t => { if (t.none) return null; const pin = el('div', 'pin'); pin.style.setProperty('--s', S + 'px'); pin.style.setProperty('--ring', tc(t.p.color)); pin.style.setProperty('--c', tc(t.p.color));
      pin.innerHTML = `<i class="dot"></i><i class="stem"></i><div class="face"><img alt="" src="${t.p.img}"></div><span class="tag">${t.p.short}</span>`; return pin; });
    const lines = T.map(t => { if (t.none || !t.closed) return null; const l = el('div', 'termline', `<i>${t.p.short} ${t.full ? 'term ends' : 'data ends'} · ${fmtM(t.t1)}</i>`); l.style.setProperty('--c', tc(t.p.color)); return l; });
    const linesEl = el('div', 'termlines'); lines.forEach(l => l && linesEl.append(l)); ovl.append(linesEl); pins.forEach(p => p && ovl.append(p));
    let ready = false;
    const geo = () => { const fl = gd._fullLayout; return fl && fl.xaxis && fl.xaxis._length ? fl : null; };
    const layout = () => { const fl = geo(); if (!fl) return; const xa = fl.xaxis, X = x => xa._offset + (x - xa._rl[0]) / (xa._rl[1] - xa._rl[0]) * xa._length;
      lines.forEach((l, i) => { if (!l) return; l.style.left = X(T[i].xmax) + 'px'; l.style.height = (wrap.clientHeight - 24) + 'px'; }); };
    const draw = now => { if (!ready) return; const xs = [], ys = [], idx = []; const fl = geo(); if (!fl) return;
      const xa = fl.xaxis, ya = fl.yaxis, X = x => xa._offset + (x - xa._rl[0]) / (xa._rl[1] - xa._rl[0]) * xa._length, Y = y => ya._offset + (1 - (clamp(y, ya._rl[0], ya._rl[1]) - ya._rl[0]) / (ya._rl[1] - ya._rl[0])) * ya._length;
      T.forEach((t, i) => { const pin = pins[i]; if (t.none) { xs.push([0]); ys.push([null]); idx.push(i); return; }
        let k = -1; for (let j = 0; j < t.xs.length && t.xs[j] <= now; j++) k = j;
        const x = t.xs.slice(0, k + 1), y = t.ys.slice(0, k + 1); let tipX = k >= 0 ? t.xs[k] : 0, tipY = k >= 0 ? t.ys[k] : null;
        if (k >= 0 && k < t.xs.length - 1 && t.xs[k + 1] - t.xs[k] <= 4) { const f = (now - t.xs[k]) / (t.xs[k + 1] - t.xs[k]); tipX = now; tipY = t.ys[k] + (t.ys[k + 1] - t.ys[k]) * f; x.push(tipX); y.push(tipY); }
        if (!x.length) { x.push(0); y.push(null); }
        xs.push(x); ys.push(y); idx.push(i);
        if (k < 0 || tipY == null) pin.classList.remove('on'); else { const px = X(tipX), py = Y(tipY), W = wrap.clientWidth, flip = py - S - 14 < 50;
          pin.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`; pin.classList.toggle('flip', flip); $('.face', pin).style.setProperty('--sx', (clamp(px - S / 2, 2, W - S - 2) - (px - S / 2)) + 'px');
          $('.tag', pin).classList.toggle('left', px > W - 110); pin.classList.add('on'); } });
      Plotly.restyle(gd, { x: xs, y: ys }, idx); lines.forEach((l, i) => l && l.classList.toggle('on', now >= T[i].xmax)); };
    const api = { ch: { id: 'compare', title: m.label + ' by presidency' }, gd, draw, destroy() { ready = false; ro.disconnect(); try { Plotly.purge(gd); } catch (e) {} }, relayoutPin() { layout(); draw(state.now); },
      rows() { const xsAll = [...new Set(have.flatMap(t => t.xs))].sort((a, b) => a - b); return { head: ['Months into period', ...T.map(t => `${t.p.name} (${m.unit})`)],
        rows: xsAll.map(x => [x, ...T.map(t => { const k = t.xs.indexOf(x); return k < 0 ? '' : t.raw[k]; })]) }; } };
    const ro = new ResizeObserver(() => { if (ready && gd.isConnected && gd._fullLayout && wrap.clientWidth > 0) Plotly.Plots.resize(gd).then(() => api.relayoutPin()).catch(() => {}); }); ro.observe(wrap);
    state.charts.push(api); cmpApi = api;
    Plotly.react(gd, tr, L, CFG).then(() => { ready = true; layout(); draw(state.now); });
  }
  // president stat cards (running average at the same point in each term)
  const box = $('#cmpCards'); box.innerHTML = '';
  const prevOf = i => { for (let j = i - 1; j >= 0; j--) if (!T[j].none) return T[j]; return null; };
  const maxAbs = Math.max(...have.map(t => Math.abs(t.avg)), 1e-9);
  const els = T.map((t, i) => { const c = el('article', 'card pcard' + (t.none ? ' none' : '')); c.style.setProperty('--c', tc(t.p.color));
    const head = `<div class="ph"><img src="${t.p.img}" alt=""><div><b>${t.p.name}</b><span>${t.p.ordinal} · ${t.p.term}</span></div></div>`;
    if (t.none) { c.innerHTML = head + `<div class="lbl">No data</div><p class="sub" style="margin:6px 0 0">${m.label} has no readings in this presidency.</p>`; box.append(c); return null; }
    const pv = prevOf(i), chg = pctU ? t.last - t.first : (t.first ? (t.last / t.first - 1) * 100 : null);
    c.innerHTML = head + `<div class="big"><span class="av">—</span><small>${m.unit === '%' ? '' : m.unit} avg</small></div><div class="lbl">Average in term · running</div>
      <div class="bar"><i></i></div><div class="vsprev"></div>
      <dl><dt>Covered</dt><dd>${fmtM(t.t0)} – ${fmtM(t.t1)}${t.late || !t.full ? ' <small title="Data covers only part of this term">(partial)</small>' : ''}</dd>
      <dt>Start → end</dt><dd>${fmtVal(id, t.first, false)} → ${fmtVal(id, t.last, false)}</dd>
      <dt>Change in term</dt><dd>${chg == null ? '—' : pctU ? `${chg >= 0 ? '+' : '−'}${Math.abs(chg).toFixed(2)} pp` : `${chg >= 0 ? '+' : '−'}${Math.abs(chg).toFixed(1)}%`}</dd>
      <dt>High / low</dt><dd>${fmtVal(id, t.hi, false)} / ${fmtVal(id, t.lo, false)}</dd></dl>`;
    box.append(c); return { t, pv, c, av: $('.av', c), bar: $('.bar i', c), vs: $('.vsprev', c) }; });
  const upd = now => els.forEach(o => { if (!o) return; const a = runAvg(o.t, now); o.av.textContent = cmpAvgTxt(id, a); o.bar.style.width = a == null ? '0%' : (Math.min(1, Math.abs(a) / maxAbs) * 100) + '%';
    if (!o.pv) { o.vs.innerHTML = a == null ? '' : '<span>first presidency with data</span>'; return; }
    const pa = runAvg(o.pv, now), pc = pctChg(a, pa);
    o.vs.innerHTML = pc == null ? '' : `<img src="${o.pv.p.img}" alt="">${sgnTxt(pc)} avg vs ${o.pv.p.short}`; });
  state.extras.push(upd);
  // matrix
  const mx = $('#cmpMatrix'); const rows = CMP_MATRIX.map(rid => { const R = cmpTerms(rid, false), mm = D.meta[rid];
    const tds = R.map((t, i) => { if (t.none) return '<td class="na">—</td>'; let pv = null; for (let j = i - 1; j >= 0; j--) if (!R[j].none) { pv = R[j]; break; }
      const pc = pv ? pctChg(t.avg, pv.avg) : null; return `<td>${fmtVal(rid, t.avg, false)}${pc == null ? '<small>&nbsp;</small>' : `<small>${sgnTxt(pc)}</small>`}</td>`; }).join('');
    return `<tr class="row${rid === id ? ' sel' : ''}" data-id="${rid}"><td>${mm.label}<small>${mm.unit}</small></td>${tds}</tr>`; }).join('');
  mx.innerHTML = `<h3>Average by presidency — key indicators</h3><p class="sub">Average over each president’s time in office (where data exist) · small figure = % change of that average from the previous leader · click a row to chart it</p>
    <table><thead><tr><th>Indicator</th>${PRES.map(p => `<th style="--c:${tc(p.color)}"><img src="${p.img}" alt="">${p.short}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`;
  $$('tr.row', mx).forEach(r => r.onclick = () => { state.cmp.id = r.dataset.id; cmpRefresh(); window.scrollTo({ top: $('#card-cmp').offsetTop - 140, behavior: 'smooth' }); });
  setTimeout(() => startPlayback(), first ? 450 : 250);
}

/* ═════════════════════ THEME ═════════════════════ */
function syncThemeBtn() { const b = $('#themeBtn'); if (b) { b.textContent = DARK ? '☀ Light' : '☾ Dark'; b.setAttribute('aria-pressed', DARK); } }
function applyTheme(t) {
  track('theme_change', { theme: t });
  DARK = t === 'dark'; root.dataset.theme = t; try { localStorage.setItem('cbk-theme', t); } catch (e) {} syncThemeBtn();
  if (!state.tab) return; const now = state.now, dom0 = state.dom.slice(), was = state.playing;
  showTab(state.tab.id);
  setTimeout(() => { if (state.dom[0] === dom0[0] && state.dom[1] === dom0[1]) state.now = clamp(now, state.dom[0], state.dom[1]);
    state.playing = was && state.now < state.dom[1] - .01; state.lastTs = performance.now(); renderAll(true); }, 850);
}

/* ═════════════════════ BOOT ═════════════════════ */
function init() {
  const tabs = $('#tabs'); TABS.forEach((t, i) => { const b = el('button', 'tab' + (t.explorer || t.compare ? ' new' : ''), `<span class="n">${i + 1}</span>${t.label}`);
    b.dataset.id = t.id; b.setAttribute('role', 'tab'); b.onclick = () => { track('tab_view', { tab: t.id }); showTab(t.id); }; tabs.append(b); });
  syncThemeBtn(); $('#themeBtn').onclick = () => applyTheme(DARK ? 'light' : 'dark');
  $('#btnPlay').onclick = () => state.playing ? pause() : play();
  $('#btnReplay').onclick = () => { state.now = state.dom[0]; play(); };
  $('#btnEnd').onclick = () => { pause(); state.now = state.dom[1]; renderAll(true); };
  $('#btnSpeed').onclick = () => { const sp = [.5, 1, 2, 4]; state.speed = sp[(sp.indexOf(state.speed) + 1) % sp.length]; $('#btnSpeed').textContent = state.speed + '×'; };
  $('#evToggle').onchange = e => { state.events = e.target.checked; state.charts.forEach(c => c.build && c.build()); };
  document.addEventListener('keydown', e => { if (e.code === 'Space' && (e.target === document.body || e.target.id === 'view')) { e.preventDefault(); state.playing ? pause() : play(); } });
  const last = Math.max(...Object.values(D.meta).filter(m => m.explore).map(m => m.last)); $('#dataThrough').textContent = fmtM(last) + ' (latest series)';
  if (D.notes.length) { const n = $('#dataNotes'); n.textContent = ` · ${D.notes.length} source-data correction${D.notes.length > 1 ? 's' : ''} applied (hover)`; n.title = D.notes.join('\n'); }
  setupTimelineDrag(); requestAnimationFrame(frame);
  window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (tabById(h) && state.tab && state.tab.id !== h) showTab(h); });
  const id = location.hash.slice(1); showTab(tabById(id) ? id : 'overview');
}
window.CBK = { state, SER, presAt, renderAll, showTab, applyTheme };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
