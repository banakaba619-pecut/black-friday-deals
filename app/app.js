// DEALGRID — offline deal finder. All logic runs on the verified data in
// data.js. Nothing fetches anything. Verdicts are computed below from sale /
// usual / usual_class, never hand-written.
(function () {
  'use strict';
  var DATA = window.BF_DATA || { deals: [], rejected: [], meta: {}, zero_deal_stores: [] };
  var DEALS = DATA.deals.slice();
  var $ = function (id) { return document.getElementById(id); };
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- helpers ----------
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(cur, v) {
    try { return new Intl.NumberFormat('en-US', { style: 'currency', currency: cur }).format(v); }
    catch (e) { return cur + ' ' + v.toFixed(2); }
  }
  function pct(x) { return Math.round(x * 100); }
  function discOf(d) { return (d.usual - d.sale) / d.usual; }
  function normName(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
  function parseTime(s) { var t = Date.parse(s); return isNaN(t) ? null : t; }
  function timeAgo(s) {
    var t = parseTime(s); if (t == null) return 'check time unknown';
    var mins = Math.max(0, Math.round((Date.now() - t) / 60000));
    if (mins < 60) return 'checked ' + mins + ' min ago';
    var h = Math.floor(mins / 60);
    if (h < 48) return 'checked ' + h + 'h ago';
    return 'checked ' + Math.floor(h / 24) + 'd ago';
  }
  function fmtUTC(s) {
    var t = parseTime(s); if (t == null) return '—';
    return new Date(t).toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
  }
  function fmtLocal(s) {
    var t = parseTime(s); if (t == null) return '—';
    return new Date(t).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  // ---------- verdict: computed in code from the verified data ----------
  var VERDICT_META = {
    real: { label: 'Real deal', icon: '✓' },
    decent: { label: 'Decent', icon: '◐' },
    meh: { label: 'Meh', icon: '–' },
    inflated: { label: 'Inflated discount', icon: '!' }
  };
  // Same product, same currency, another store's usual price far below this
  // deal's usual price => this store's was-price looks padded.
  var byNameCur = {};
  DEALS.forEach(function (d) {
    var k = normName(d.name) + '|' + d.currency;
    (byNameCur[k] = byNameCur[k] || []).push(d);
  });
  function crossStorePadded(d) {
    var group = byNameCur[normName(d.name) + '|' + d.currency] || [];
    return group.some(function (o) { return o.store !== d.store && o.usual <= d.usual * 0.8; });
  }
  function verdictFor(d) {
    var disc = discOf(d), p = pct(disc);
    if (d.usual_class === 'was' && crossStorePadded(d)) {
      return { key: 'inflated', reason: '−' + p + '% vs a was-price other stores beat by a wide margin — the usual price looks padded.' };
    }
    if (d.usual_class === 'list') {
      if (disc >= 0.55) return { key: 'inflated', reason: '−' + p + '% vs the launch list price — the street price was likely far below it.' };
      if (disc >= 0.40) return { key: 'decent', reason: '−' + p + '% vs list price (not a store was-price).' };
      if (disc >= 0.20) return { key: 'meh', reason: '−' + p + '% vs list price — a normal promo, not a real cut.' };
      return { key: 'meh', reason: 'Only −' + p + '% vs list price.' };
    }
    // was-class: the store's own was / regular / catalogue price.
    if (d.lowest_known != null) {
      var nearLow = d.sale <= d.lowest_known * 1.05;
      if (nearLow && disc >= 0.25) return { key: 'real', reason: '−' + p + '% vs usual · at or near the lowest known price (' + money(d.currency, d.lowest_known) + ').' };
      if (disc >= 0.25) return { key: 'decent', reason: '−' + p + '% vs usual · above the lowest known price.' };
    }
    if (disc >= 0.40) return { key: 'real', reason: '−' + p + '% vs the store’s own was-price — a deep, verified cut.' };
    if (disc >= 0.25) return { key: 'decent', reason: '−' + p + '% vs the store’s own was-price.' };
    if (disc >= 0.10) return { key: 'meh', reason: 'Only −' + p + '% vs the store’s own was-price.' };
    return { key: 'meh', reason: 'Barely below the usual price (−' + p + '%).' };
  }
  DEALS.forEach(function (d) { d.verdict = verdictFor(d); d.disc = discOf(d); });
  var VERDICT_ORDER = { real: 0, decent: 1, meh: 2, inflated: 3 };
  var VERDICT_COLOR = { real: '#34d399', decent: '#60a5fa', meh: '#fbbf24', inflated: '#f87171' };

  var USUAL_LABEL = {
    'was-page': 'Store was-price (product page)',
    'was-low30': 'Lowest price in the last 30 days (German PAngV)',
    'was-cat': 'Store was-price (store category / guide page)',
    'was-ticket': 'Store catalogue ticket price',
    'was-comp': 'Store comparison value',
    'was-reg': 'Store regular price',
    'list-uvp': 'Manufacturer list price (UVP) shown on the page',
    'list-msrp': 'Manufacturer list price (MSRP) shown on the page'
  };

  // ---------- state ----------
  var state = {
    q: '', cats: new Set(), stores: new Set(), region: '', currency: '',
    minDisc: 0, maxPrice: null, verdicts: new Set(), maxAgeH: null,
    savedOnly: false, view: 'grid', sortKey: 'disc', sortDir: -1
  };
  var saved = new Set(), compare = [];
  try { (JSON.parse(localStorage.getItem('dealgrid-saved') || '[]')).forEach(function (id) { saved.add(id); }); } catch (e) {}
  function persistSaved() { try { localStorage.setItem('dealgrid-saved', JSON.stringify(Array.from(saved))); } catch (e) {} }
  var recentSearches = [];

  function filtered() {
    var now = Date.now();
    return DEALS.filter(function (d) {
      if (state.q) {
        var hay = (d.name + ' ' + d.store + ' ' + d.category + ' ' + d.region).toLowerCase();
        if (hay.indexOf(state.q.toLowerCase()) === -1) return false;
      }
      if (state.cats.size && !state.cats.has(d.category)) return false;
      if (state.stores.size && !state.stores.has(d.store)) return false;
      if (state.region && d.region !== state.region) return false;
      if (state.currency && d.currency !== state.currency) return false;
      if (d.disc < state.minDisc / 100) return false;
      if (state.maxPrice != null && d.sale > state.maxPrice) return false;
      if (state.verdicts.size && !state.verdicts.has(d.verdict.key)) return false;
      if (state.maxAgeH != null) {
        var t = parseTime(d.checked_at);
        if (t == null || (now - t) / 3600000 > state.maxAgeH) return false;
      }
      if (state.savedOnly && !saved.has(d.id)) return false;
      return true;
    });
  }
  function sorted(list) {
    var k = state.sortKey, dir = state.sortDir;
    return list.slice().sort(function (a, b) {
      var va, vb;
      if (k === 'name') { va = a.name; vb = b.name; return va.localeCompare(vb) * dir; }
      if (k === 'store') { va = a.store; vb = b.store; return va.localeCompare(vb) * dir; }
      if (k === 'sale') { va = a.sale; vb = b.sale; }
      else if (k === 'disc') { va = a.disc; vb = b.disc; }
      else if (k === 'verdict') { va = VERDICT_ORDER[a.verdict.key]; vb = VERDICT_ORDER[b.verdict.key]; }
      else { va = a.disc; vb = b.disc; }
      return (va - vb) * dir;
    });
  }

  // ---------- stats + ticker ----------
  function animateCount(el, target, suffix) {
    suffix = suffix || '';
    if (reducedMotion) { el.textContent = target + suffix; return; }
    var start = null, dur = 900;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min(1, (ts - start) / dur), eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased) + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  function renderStats() {
    var real = DEALS.filter(function (d) { return d.verdict.key === 'real'; }).length;
    var avg = DEALS.reduce(function (s, d) { return s + d.disc; }, 0) / Math.max(1, DEALS.length);
    var stores = new Set(DEALS.map(function (d) { return d.store; })).size;
    var regions = new Set(DEALS.map(function (d) { return d.region; })).size;
    var targets = { deals: DEALS.length, stores: stores, regions: regions, real: real, rejected: DATA.rejected.length };
    document.querySelectorAll('[data-stat]').forEach(function (el) {
      var k = el.getAttribute('data-stat');
      if (k === 'avgdisc') { animateCount(el, Math.round(avg * 100), '%'); }
      else animateCount(el, targets[k] || 0);
    });
    var last = DEALS.map(function (d) { return parseTime(d.checked_at); }).filter(function (t) { return t != null; });
    var latest = last.length ? Math.max.apply(null, last) : null;
    $('lastCheck').textContent = latest ? 'Last check ' + fmtUTC(new Date(latest).toISOString()) + '.' : '';
    $('navMeta').textContent = DEALS.length + ' deals · ' + stores + ' stores · ' + regions + ' regions';
  }
  function renderTicker() {
    var top = DEALS.slice().sort(function (a, b) {
      return (VERDICT_ORDER[a.verdict.key] - VERDICT_ORDER[b.verdict.key]) || (b.disc - a.disc);
    }).slice(0, 10);
    var items = top.map(function (d) {
      return '<span><b>' + esc(d.name) + '</b> ' + money(d.currency, d.sale) + ' · −' + pct(d.disc) + '%<span class="tk-verdict" style="background:' + VERDICT_COLOR[d.verdict.key] + '22;color:' + VERDICT_COLOR[d.verdict.key] + '">' + VERDICT_META[d.verdict.key].label + '</span></span>';
    }).join('<span aria-hidden="true">·</span>');
    $('ticker').innerHTML = items + '<span aria-hidden="true">·</span>' + items;
  }

  // ---------- charts (hand-built SVG, no libraries) ----------
  function svgEl(tag, attrs) {
    var el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (var k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  }
  function renderDonut() {
    var counts = { real: 0, decent: 0, meh: 0, inflated: 0 };
    DEALS.forEach(function (d) { counts[d.verdict.key]++; });
    var total = DEALS.length, cx = 110, cy = 110, r = 84, C = 2 * Math.PI * r, off = 0;
    var svg = svgEl('svg', { viewBox: '0 0 220 220', width: '220', height: '220' });
    Object.keys(counts).forEach(function (k) {
      var frac = counts[k] / total;
      var c = svgEl('circle', { cx: cx, cy: cy, r: r, fill: 'none', 'stroke-width': 26, stroke: VERDICT_COLOR[k], 'stroke-dasharray': (frac * C) + ' ' + C, 'stroke-dashoffset': -off, class: 'slice', tabindex: '0', role: 'button', 'aria-label': VERDICT_META[k].label + ': ' + counts[k] + ' deals. Activate to filter.' });
      c.addEventListener('click', function () { toggleVerdict(k); });
      c.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleVerdict(k); } });
      svg.appendChild(c);
      off += frac * C;
    });
    var t = svgEl('text', { x: cx, y: cy - 4, 'text-anchor': 'middle', fill: 'currentColor', 'font-size': 30, 'font-weight': 800 }); t.textContent = total;
    var t2 = svgEl('text', { x: cx, y: cy + 20, 'text-anchor': 'middle', fill: 'currentColor', 'font-size': 12 }); t2.textContent = 'verified deals';
    svg.appendChild(t); svg.appendChild(t2);
    var host = $('donut'); host.innerHTML = ''; host.appendChild(svg);
    $('donutAlt').innerHTML = Object.keys(counts).map(function (k) {
      return '<span class="dot" style="background:' + VERDICT_COLOR[k] + '"></span><b>' + VERDICT_META[k].label + '</b> ' + counts[k];
    }).join(' · ');
  }
  function renderHist() {
    var buckets = [0, 10, 20, 30, 40, 50, 60], counts = buckets.map(function () { return 0; });
    DEALS.forEach(function (d) {
      var p = pct(d.disc), i = Math.min(6, Math.floor(p / 10));
      counts[i]++;
    });
    var max = Math.max.apply(null, counts), W = 560, H = 190, bw = (W - 20) / 7;
    var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%' });
    counts.forEach(function (c, i) {
      var h = max ? (c / max) * 130 : 0, x = 10 + i * bw + 6;
      var rect = svgEl('rect', { x: x, y: 150 - h, width: bw - 12, height: h, rx: 4, fill: i >= 4 ? '#a3e635' : '#22d3ee', class: 'bar-rect', tabindex: '0', role: 'button', 'aria-label': buckets[i] + ' to ' + (buckets[i] + 10) + ' percent discount: ' + c + ' deals. Activate to set minimum discount.' });
      rect.addEventListener('click', function () { setMinDisc(buckets[i]); });
      rect.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setMinDisc(buckets[i]); } });
      svg.appendChild(rect);
      var lab = svgEl('text', { x: x + (bw - 12) / 2, y: 168, 'text-anchor': 'middle', fill: 'currentColor', 'font-size': 11 }); lab.textContent = buckets[i] + '%';
      var num = svgEl('text', { x: x + (bw - 12) / 2, y: 144 - h, 'text-anchor': 'middle', fill: 'currentColor', 'font-size': 12, 'font-weight': 700 }); num.textContent = c;
      svg.appendChild(lab); svg.appendChild(num);
    });
    var host = $('hist'); host.innerHTML = ''; host.appendChild(svg);
    $('histAlt').innerHTML = counts.map(function (c, i) { return '<b>' + buckets[i] + '–' + (buckets[i] + 10) + '%</b> ' + c; }).join(' · ');
  }
  function renderStoreBars() {
    var agg = {};
    DEALS.forEach(function (d) { (agg[d.store] = agg[d.store] || { n: 0, sum: 0 }).n++; agg[d.store].sum += d.disc; });
    var rows = Object.keys(agg).map(function (s) { return { store: s, n: agg[s].n, avg: agg[s].sum / agg[s].n }; })
      .sort(function (a, b) { return b.avg - a.avg; });
    var max = rows.length ? rows[0].avg : 0, W = 560, rowH = 34, H = rows.length * rowH + 8;
    var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%' });
    rows.forEach(function (r, i) {
      var y = 8 + i * rowH;
      var lab = svgEl('text', { x: 0, y: y + 15, fill: 'currentColor', 'font-size': 12.5 }); lab.textContent = r.store;
      var barW = max ? (r.avg / max) * 300 : 0;
      var rect = svgEl('rect', { x: 150, y: y + 3, width: Math.max(2, barW), height: 16, rx: 4, fill: '#22d3ee', class: 'bar-rect', tabindex: '0', role: 'button', 'aria-label': r.store + ': average discount ' + Math.round(r.avg * 100) + ' percent across ' + r.n + ' deals. Activate to filter.' });
      rect.addEventListener('click', function () { toggleStore(r.store); });
      rect.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleStore(r.store); } });
      var val = svgEl('text', { x: 150 + Math.max(2, barW) + 8, y: y + 15, fill: 'currentColor', 'font-size': 12, 'font-weight': 700 }); val.textContent = Math.round(r.avg * 100) + '% · ' + r.n;
      svg.appendChild(lab); svg.appendChild(rect); svg.appendChild(val);
    });
    var host = $('storeBars'); host.innerHTML = ''; host.appendChild(svg);
    $('storeAlt').innerHTML = rows.map(function (r) { return '<b>' + esc(r.store) + '</b> ' + Math.round(r.avg * 100) + '% (' + r.n + ')'; }).join(' · ');
  }
  function renderCatBubbles() {
    var counts = {};
    DEALS.forEach(function (d) { counts[d.category] = (counts[d.category] || 0) + 1; });
    var cats = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; });
    var W = 560, H = 190, x = 20, y = 60, rowH = 86;
    var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%' });
    cats.forEach(function (c, i) {
      var r = 16 + Math.sqrt(counts[c]) * 9;
      if (x + r * 2 > W - 10) { x = 20; y += rowH; }
      var g = svgEl('g', { class: 'bubble', tabindex: '0', role: 'button', 'aria-label': c + ': ' + counts[c] + ' deals. Activate to filter.' });
      var circle = svgEl('circle', { cx: x + r, cy: y, r: r, fill: i % 2 ? 'rgba(34,211,238,.22)' : 'rgba(163,230,53,.22)', stroke: i % 2 ? '#22d3ee' : '#a3e635', 'stroke-width': 1.5 });
      var t = svgEl('text', { x: x + r, y: y - 1, 'text-anchor': 'middle', fill: 'currentColor', 'font-size': 13, 'font-weight': 700 }); t.textContent = counts[c];
      var t2 = svgEl('text', { x: x + r, y: y + 15, 'text-anchor': 'middle', fill: 'currentColor', 'font-size': 10.5 }); t2.textContent = c.length > 14 ? c.slice(0, 13) + '…' : c;
      g.appendChild(circle); g.appendChild(t); g.appendChild(t2);
      g.addEventListener('click', function () { toggleCat(c); });
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleCat(c); } });
      svg.appendChild(g);
      x += r * 2 + 16;
    });
    var host = $('catBubbles'); host.innerHTML = ''; host.appendChild(svg);
    $('catAlt').innerHTML = cats.map(function (c) { return '<b>' + esc(c) + '</b> ' + counts[c]; }).join(' · ');
  }
  function renderRegionMap() {
    var counts = {};
    DEALS.forEach(function (d) { counts[d.region] = (counts[d.region] || 0) + 1; });
    var shapes = {
      US: { d: 'M40 90 Q120 40 210 70 Q260 90 230 150 Q190 200 110 185 Q50 170 40 90 Z', x: 130, y: 125, fill: 'rgba(34,211,238,.25)', stroke: '#22d3ee' },
      UK: { d: 'M300 60 Q330 45 345 70 Q350 100 325 115 Q300 105 300 60 Z', x: 322, y: 95, fill: 'rgba(163,230,53,.25)', stroke: '#a3e635' },
      EU: { d: 'M330 130 Q400 95 470 120 Q500 160 460 195 Q390 210 340 180 Q325 155 330 130 Z', x: 405, y: 160, fill: 'rgba(96,165,250,.25)', stroke: '#60a5fa' },
      APAC: { d: 'M500 60 Q570 40 600 90 Q610 150 560 180 Q510 170 495 120 Q495 85 500 60 Z', x: 552, y: 125, fill: 'rgba(251,191,36,.22)', stroke: '#fbbf24' }
    };
    var svg = svgEl('svg', { viewBox: '0 0 640 220', width: '100%' });
    Object.keys(shapes).forEach(function (r) {
      var s = shapes[r];
      var g = svgEl('g', { class: 'region-shape', tabindex: '0', role: 'button', 'aria-label': r + ': ' + (counts[r] || 0) + ' deals. Activate to filter.' });
      g.appendChild(svgEl('path', { d: s.d, fill: s.fill, stroke: s.stroke, 'stroke-width': 1.5 }));
      var t = svgEl('text', { x: s.x, y: s.y - 4, 'text-anchor': 'middle', fill: 'currentColor', 'font-size': 15, 'font-weight': 800 }); t.textContent = (counts[r] || 0) + ' deals';
      var t2 = svgEl('text', { x: s.x, y: s.y + 14, 'text-anchor': 'middle', fill: 'currentColor', 'font-size': 12 }); t2.textContent = r;
      g.appendChild(t); g.appendChild(t2);
      g.addEventListener('click', function () { setRegion(r); });
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setRegion(r); } });
      svg.appendChild(g);
    });
    var host = $('regionMap'); host.innerHTML = ''; host.appendChild(svg);
    $('mapAlt').innerHTML = Object.keys(counts).map(function (r) { return '<b>' + r + '</b> ' + counts[r]; }).join(' · ') + ' — stylised shapes, not a geographic map.';
  }

  // ---------- category art + region flags (hand-drawn inline SVG) ----------
  var CAT_GLYPH = {
    'TVs': '<rect x="10" y="12" width="44" height="28" rx="2"/><line x1="32" y1="40" x2="32" y2="48"/><line x1="20" y1="48" x2="44" y2="48"/>',
    'Laptops': '<rect x="12" y="14" width="40" height="24" rx="2"/><path d="M8 44h48l-5-6H13z"/>',
    'Headphones': '<path d="M14 40a18 18 0 0 1 36 0"/><rect x="10" y="38" width="8" height="16" rx="3"/><rect x="46" y="38" width="8" height="16" rx="3"/>',
    'Audio': '<circle cx="32" cy="32" r="20"/><circle cx="32" cy="32" r="7"/><circle cx="32" cy="18" r="2"/>',
    'Cameras': '<rect x="10" y="20" width="44" height="26" rx="4"/><circle cx="32" cy="33" r="9"/><circle cx="32" cy="33" r="3"/><rect x="24" y="14" width="16" height="6" rx="2"/>',
    'Smartwatches': '<rect x="22" y="18" width="20" height="28" rx="6"/><line x1="27" y1="18" x2="27" y2="10"/><line x1="37" y1="18" x2="37" y2="10"/><line x1="27" y1="46" x2="27" y2="54"/><line x1="37" y1="46" x2="37" y2="54"/>',
    'Smart Home': '<path d="M12 34 32 14l20 20"/><path d="M18 32v16h28V32"/>',
    'Game Consoles': '<rect x="10" y="22" width="44" height="20" rx="10"/><circle cx="22" cy="32" r="3"/><circle cx="42" cy="29" r="2"/><circle cx="46" cy="35" r="2"/>',
    'Home Appliances': '<path d="M20 22h20v22a4 4 0 0 1-4 4H24a4 4 0 0 1-4-4z"/><path d="M40 26h6l-3 8"/><path d="M24 22v-6h12"/>',
    'Furniture': '<rect x="16" y="10" width="32" height="44" rx="2"/><line x1="16" y1="24" x2="48" y2="24"/><line x1="16" y1="38" x2="48" y2="38"/>',
    'Fashion': '<path d="M14 14h22l16 16-22 22-16-16z"/><circle cx="24" cy="24" r="4"/>',
    'Toys': '<rect x="12" y="28" width="16" height="16"/><rect x="32" y="28" width="16" height="16"/><rect x="22" y="12" width="16" height="16"/>'
  };
  var CAT_GRAD = {
    'TVs': '#0e7490,#164e63', 'Laptops': '#1d4ed8,#1e3a8a', 'Headphones': '#7c3aed,#4c1d95',
    'Audio': '#0f766e,#134e4a', 'Cameras': '#b45309,#78350f', 'Smartwatches': '#be185d,#831843',
    'Smart Home': '#15803d,#14532d', 'Game Consoles': '#6d28d9,#3b0764', 'Home Appliances': '#b91c1c,#7f1d1d',
    'Furniture': '#92400e,#451a03', 'Fashion': '#db2777,#500724', 'Toys': '#ca8a04,#713f12'
  };
  function glyph(cat) {
    var g = CAT_GLYPH[cat] || CAT_GLYPH['Toys'];
    return '<svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">' + g + '</svg>';
  }
  function flag(region) {
    var inner = {
      US: '<rect width="22" height="15" fill="#fff"/><rect y="0" width="22" height="2" fill="#b22234"/><rect y="4.3" width="22" height="2" fill="#b22234"/><rect y="8.6" width="22" height="2" fill="#b22234"/><rect y="12.9" width="22" height="2" fill="#b22234"/><rect width="9" height="7" fill="#3c3b6e"/><circle cx="3" cy="2.4" r=".8" fill="#fff"/><circle cx="6" cy="4.8" r=".8" fill="#fff"/>',
      UK: '<rect width="22" height="15" fill="#012169"/><path d="M0 0l22 15M22 0L0 15" stroke="#fff" stroke-width="2.4"/><path d="M11 0v15M0 7.5h22" stroke="#fff" stroke-width="4"/><path d="M11 0v15M0 7.5h22" stroke="#c8102e" stroke-width="1.6"/>',
      EU: '<rect width="22" height="15" fill="#003399"/><g fill="#ffcc00"><circle cx="11" cy="3" r="1"/><circle cx="15.5" cy="5.2" r="1"/><circle cx="15.5" cy="9.8" r="1"/><circle cx="11" cy="12" r="1"/><circle cx="6.5" cy="9.8" r="1"/><circle cx="6.5" cy="5.2" r="1"/></g>',
      APAC: '<rect width="22" height="15" fill="#0f766e"/><circle cx="11" cy="6.5" r="3.4" fill="#fbbf24"/><path d="M0 12q5.5-3 11 0t11 0" stroke="#fff" stroke-width="1.4" fill="none"/>'
    }[region] || '';
    return '<svg class="flag" viewBox="0 0 22 15" role="img" aria-label="' + esc(region) + ' region">' + inner + '</svg>';
  }
  function ring(p) {
    var C = 2 * Math.PI * 22;
    return '<svg class="disc-ring" viewBox="0 0 52 52" role="img" aria-label="Discount ' + p + ' percent"><circle cx="26" cy="26" r="22" fill="none" stroke="rgba(128,140,160,.3)" stroke-width="5"/><circle cx="26" cy="26" r="22" fill="none" stroke="#a3e635" stroke-width="5" stroke-linecap="round" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + (C * (1 - p / 100)).toFixed(1) + '" transform="rotate(-90 26 26)"/><text x="26" y="30" text-anchor="middle" font-size="11" font-weight="800" fill="currentColor">−' + p + '%</text></svg>';
  }
  function posBar(d) {
    var w = Math.max(2, Math.min(100, (d.sale / d.usual) * 100));
    var low = '';
    if (d.lowest_known != null) {
      low = '<span class="pos-low" style="left:' + Math.min(100, (d.lowest_known / d.usual) * 100) + '%" title="Lowest known ' + money(d.currency, d.lowest_known) + '"></span>';
    }
    return '<div><div class="pos-bar" role="img" aria-label="Sale ' + money(d.currency, d.sale) + ' versus usual ' + money(d.currency, d.usual) + '"><div class="pos-sale" style="width:' + w.toFixed(1) + '%"></div>' + low + '</div><div class="pos-labels"><span>Sale ' + money(d.currency, d.sale) + '</span><span>Usual ' + money(d.currency, d.usual) + '</span></div></div>';
  }
  function highlight(name) {
    var q = state.q.trim();
    if (!q) return esc(name);
    var i = name.toLowerCase().indexOf(q.toLowerCase());
    if (i === -1) return esc(name);
    return esc(name.slice(0, i)) + '<mark>' + esc(name.slice(i, i + q.length)) + '</mark>' + esc(name.slice(i + q.length));
  }
  function staleClass(d) {
    var t = parseTime(d.checked_at);
    if (t == null) return 'old';
    var h = (Date.now() - t) / 3600000;
    return h < 6 ? '' : (h < 24 ? 'stale' : 'old');
  }

  // ---------- results ----------
  function cardHTML(d) {
    var v = d.verdict, meta = VERDICT_META[v.key];
    return '<article class="card" role="listitem" data-id="' + d.id + '">'
      + '<div class="card-art" style="background:linear-gradient(120deg,' + (CAT_GRAD[d.category] || '#334155,#1e293b') + ')">' + glyph(d.category) + '<span class="cat-tag">' + esc(d.category) + '</span></div>'
      + '<div class="card-body">'
      + '<div class="card-top"><span class="store-badge">' + esc(d.store) + '</span>' + flag(d.region) + '<span>' + esc(d.region) + '</span></div>'
      + '<h3><a href="#/deal/' + d.id + '">' + highlight(d.name) + '</a></h3>'
      + '<div class="price-row"><span class="sale">' + money(d.currency, d.sale) + '</span><span class="usual">' + money(d.currency, d.usual) + '</span><span class="save">save ' + money(d.currency, d.usual - d.sale) + '</span>' + ring(pct(d.disc)) + '</div>'
      + '<span class="verdict ' + v.key + '"><span class="v-ico">' + meta.icon + '</span>' + meta.label + '</span>'
      + '<p class="reason">' + esc(v.reason) + '</p>'
      + posBar(d)
      + '<p class="checked-line"><span class="dot ' + staleClass(d) + '"></span>' + timeAgo(d.checked_at) + ' · ' + esc(d.region) + ' · ' + esc(d.currency) + '</p>'
      + '<div class="card-actions"><a class="open-store" href="' + esc(d.url) + '" target="_blank" rel="noopener">Open store ↗</a>'
      + '<button type="button" data-act="save" aria-pressed="' + saved.has(d.id) + '">' + (saved.has(d.id) ? 'Saved ✓' : 'Save') + '</button>'
      + '<button type="button" data-act="compare" aria-pressed="' + (compare.indexOf(d.id) !== -1) + '">Compare</button></div>'
      + '</div></article>';
  }
  var spotList = [], spotIdx = 0;
  function renderResults() {
    var list = sorted(filtered());
    $('resultCount').textContent = '· ' + list.length + ' of ' + DEALS.length;
    $('emptyMsg').hidden = list.length !== 0;
    var grid = $('grid'), tableWrap = $('tableWrap'), spotWrap = $('spotWrap');
    grid.hidden = state.view !== 'grid';
    tableWrap.hidden = state.view !== 'table';
    spotWrap.hidden = state.view !== 'spot';
    if (state.view === 'grid') {
      grid.innerHTML = list.map(cardHTML).join('');
    } else if (state.view === 'table') {
      $('dealTableBody').innerHTML = list.map(function (d) {
        return '<tr data-id="' + d.id + '"><td>' + highlight(d.name) + '</td><td>' + esc(d.store) + '</td><td>' + money(d.currency, d.sale) + '</td><td>−' + pct(d.disc) + '%</td><td><span class="verdict ' + d.verdict.key + '">' + VERDICT_META[d.verdict.key].label + '</span></td><td>' + timeAgo(d.checked_at) + '</td></tr>';
      }).join('');
    } else {
      spotList = list.slice().sort(function (a, b) { return (VERDICT_ORDER[a.verdict.key] - VERDICT_ORDER[b.verdict.key]) || (b.disc - a.disc); }).slice(0, 8);
      if (spotIdx >= spotList.length) spotIdx = 0;
      renderSpot();
    }
    renderPills();
    renderCompareTray();
    $('shortlistCount').textContent = saved.size;
  }
  function renderSpot() {
    var host = $('spotCard');
    if (!spotList.length) { host.innerHTML = '<p class="empty">No spotlight deals match the filters.</p>'; $('spotPos').textContent = ''; return; }
    host.innerHTML = cardHTML(spotList[spotIdx]);
    $('spotPos').textContent = (spotIdx + 1) + ' of ' + spotList.length + ' — best verdicts first';
  }

  // ---------- filters ----------
  function buildFilters() {
    var cats = {}, stores = {}, regions = [], curs = [];
    DEALS.forEach(function (d) {
      cats[d.category] = (cats[d.category] || 0) + 1;
      stores[d.store] = (stores[d.store] || 0) + 1;
      if (regions.indexOf(d.region) === -1) regions.push(d.region);
      if (curs.indexOf(d.currency) === -1) curs.push(d.currency);
    });
    $('catChips').innerHTML = Object.keys(cats).sort().map(function (c) {
      return '<button type="button" class="chip" data-cat="' + esc(c) + '" aria-pressed="false">' + esc(c) + ' ' + cats[c] + '</button>';
    }).join('');
    $('storeList').innerHTML = Object.keys(stores).sort().map(function (s) {
      return '<label><input type="checkbox" data-store="' + esc(s) + '"> ' + esc(s) + ' <span style="color:var(--muted)">(' + stores[s] + ')</span></label>';
    }).join('');
    regions.sort().forEach(function (r) { $('regionSel').insertAdjacentHTML('beforeend', '<option>' + esc(r) + '</option>'); });
    curs.sort().forEach(function (c) { $('currencySel').insertAdjacentHTML('beforeend', '<option>' + esc(c) + '</option>'); });
    $('verdictToggles').innerHTML = Object.keys(VERDICT_META).map(function (k) {
      return '<button type="button" class="chip" data-verdict="' + k + '" aria-pressed="false">' + VERDICT_META[k].icon + ' ' + VERDICT_META[k].label + '</button>';
    }).join('');
  }
  function toggleCat(c) {
    if (state.cats.has(c)) state.cats.delete(c); else state.cats.add(c);
    syncFilterUI(); renderResults(); writeHash();
  }
  function toggleStore(s) {
    if (state.stores.has(s)) state.stores.delete(s); else state.stores.add(s);
    syncFilterUI(); renderResults(); writeHash();
  }
  function toggleVerdict(k) {
    if (state.verdicts.has(k)) state.verdicts.delete(k); else state.verdicts.add(k);
    syncFilterUI(); renderResults(); writeHash();
  }
  function setRegion(r) {
    state.region = state.region === r ? '' : r;
    syncFilterUI(); renderResults(); writeHash();
    document.getElementById('deals').scrollIntoView();
  }
  function setMinDisc(v) {
    state.minDisc = v;
    syncFilterUI(); renderResults(); writeHash();
  }
  function syncFilterUI() {
    document.querySelectorAll('#catChips .chip').forEach(function (b) { b.setAttribute('aria-pressed', state.cats.has(b.getAttribute('data-cat'))); });
    document.querySelectorAll('#storeList input').forEach(function (cb) { cb.checked = state.stores.has(cb.getAttribute('data-store')); });
    document.querySelectorAll('#verdictToggles .chip').forEach(function (b) { b.setAttribute('aria-pressed', state.verdicts.has(b.getAttribute('data-verdict'))); });
    $('regionSel').value = state.region;
    $('currencySel').value = state.currency;
    $('discSlider').value = state.minDisc;
    $('discVal').textContent = state.minDisc ? 'At least −' + state.minDisc + '%' : 'Any discount';
    var mp = $('maxPrice');
    if (state.currency) {
      mp.disabled = false;
      var maxSale = Math.max.apply(null, DEALS.filter(function (d) { return d.currency === state.currency; }).map(function (d) { return d.sale; }));
      mp.max = Math.ceil(maxSale / 50) * 50;
      $('priceHint').textContent = '(' + state.currency + ', up to ' + money(state.currency, maxSale) + ')';
      $('maxPriceVal').textContent = state.maxPrice == null ? 'Any price' : 'Up to ' + money(state.currency, state.maxPrice);
    } else {
      mp.disabled = true;
      $('priceHint').textContent = '(pick one currency first)';
      $('maxPriceVal').textContent = 'Any price';
    }
    $('ageSel').value = state.maxAgeH == null ? '' : String(state.maxAgeH);
    $('savedOnly').checked = state.savedOnly;
    $('search').value = state.q;
  }
  function renderPills() {
    var pills = [];
    if (state.q) pills.push({ label: 'Search: “' + state.q + '”', clear: function () { state.q = ''; } });
    state.cats.forEach(function (c) { pills.push({ label: c, clear: function () { state.cats.delete(c); } }); });
    state.stores.forEach(function (s) { pills.push({ label: s, clear: function () { state.stores.delete(s); } }); });
    if (state.region) pills.push({ label: 'Region ' + state.region, clear: function () { state.region = ''; } });
    if (state.currency) pills.push({ label: state.currency, clear: function () { state.currency = ''; state.maxPrice = null; } });
    if (state.minDisc) pills.push({ label: '−' + state.minDisc + '% or more', clear: function () { state.minDisc = 0; } });
    if (state.maxPrice != null) pills.push({ label: 'Up to ' + money(state.currency, state.maxPrice), clear: function () { state.maxPrice = null; } });
    state.verdicts.forEach(function (k) { pills.push({ label: VERDICT_META[k].label, clear: function () { state.verdicts.delete(k); } }); });
    if (state.maxAgeH != null) pills.push({ label: 'Last ' + state.maxAgeH + 'h', clear: function () { state.maxAgeH = null; } });
    if (state.savedOnly) pills.push({ label: 'Saved only', clear: function () { state.savedOnly = false; } });
    $('activePills').innerHTML = pills.map(function (p, i) {
      return '<span class="pill">' + esc(p.label) + '<button type="button" data-pill="' + i + '" aria-label="Remove filter ' + esc(p.label) + '">×</button></span>';
    }).join('');
    $('activePills').querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () {
        pills[+b.getAttribute('data-pill')].clear();
        syncFilterUI(); renderResults(); writeHash();
      });
    });
  }
  function resetFilters() {
    state.q = ''; state.cats.clear(); state.stores.clear(); state.region = ''; state.currency = '';
    state.minDisc = 0; state.maxPrice = null; state.verdicts.clear(); state.maxAgeH = null; state.savedOnly = false;
    syncFilterUI(); renderResults(); writeHash();
  }

  // ---------- hash routing ----------
  function writeHash() {
    var p = new URLSearchParams();
    if (state.q) p.set('q', state.q);
    if (state.cats.size) p.set('cat', Array.from(state.cats).join(','));
    if (state.stores.size) p.set('store', Array.from(state.stores).join(','));
    if (state.region) p.set('region', state.region);
    if (state.currency) p.set('cur', state.currency);
    if (state.minDisc) p.set('mind', state.minDisc);
    if (state.maxPrice != null) p.set('maxp', state.maxPrice);
    if (state.verdicts.size) p.set('verdict', Array.from(state.verdicts).join(','));
    if (state.maxAgeH != null) p.set('age', state.maxAgeH);
    if (state.savedOnly) p.set('saved', '1');
    if (state.view !== 'grid') p.set('view', state.view);
    var qs = p.toString();
    history.replaceState(null, '', qs ? '#/f/?' + qs : '#/');
  }
  function readHash() {
    var h = location.hash || '#/';
    if (h.indexOf('#/deal/') === 0) { openDeal(h.slice(7)); return; }
    if (h.indexOf('#/f/?') === 0) {
      var p = new URLSearchParams(h.slice(5));
      state.q = p.get('q') || '';
      state.cats = new Set((p.get('cat') || '').split(',').filter(Boolean));
      state.stores = new Set((p.get('store') || '').split(',').filter(Boolean));
      state.region = p.get('region') || '';
      state.currency = p.get('cur') || '';
      state.minDisc = +(p.get('mind') || 0);
      state.maxPrice = p.get('maxp') == null ? null : +p.get('maxp');
      state.verdicts = new Set((p.get('verdict') || '').split(',').filter(Boolean));
      state.maxAgeH = p.get('age') == null ? null : +p.get('age');
      state.savedOnly = p.get('saved') === '1';
      state.view = p.get('view') || 'grid';
    }
  }

  // ---------- detail drawer ----------
  var lastFocus = null;
  function openDeal(id) {
    var d = DEALS.find(function (x) { return x.id === id; });
    if (!d) return;
    lastFocus = document.activeElement;
    var v = d.verdict, meta = VERDICT_META[v.key];
    var why = '';
    if (d.usual_class === 'list') {
      why = '<p>The usual price is the manufacturer’s list price shown on the store page, not a price the store itself charged recently. That is why a very large “discount” is treated with suspicion instead of celebrated.</p>';
    } else if (d.lowest_known != null) {
      why = '<p>The verdict uses the store’s own was-price and the lowest known price from ' + esc(d.history_source || 'a price-history source') + '.</p>';
    } else {
      why = '<p>No price-history source was readable for this product, so the verdict rests on the store’s own was-price alone.</p>';
    }
    if (d.usual_class === 'was' && crossStorePadded(d)) {
      why += '<p>Another store sells the same product with a usual price at least 20% lower — that is why this one is flagged as inflated.</p>';
    }
    $('drawerContent').innerHTML =
      '<p class="eyebrow">' + esc(d.store) + ' · ' + esc(d.region) + ' · ' + esc(d.category) + '</p>'
      + '<h2 id="drawerTitle">' + esc(d.name) + '</h2>'
      + '<div class="price-row"><span class="sale">' + money(d.currency, d.sale) + '</span><span class="usual">' + money(d.currency, d.usual) + '</span><span class="save">save ' + money(d.currency, d.usual - d.sale) + '</span>' + ring(pct(d.disc)) + '</div>'
      + '<p><span class="verdict ' + v.key + '"><span class="v-ico">' + meta.icon + '</span>' + meta.label + '</span></p>'
      + '<p class="reason">' + esc(v.reason) + '</p>'
      + posBar(d)
      + '<dl class="kv">'
      + '<dt>Usual price</dt><dd>' + money(d.currency, d.usual) + ' — ' + esc(USUAL_LABEL[d.usual_code] || d.usual_code) + '</dd>'
      + '<dt>Discount</dt><dd>−' + pct(d.disc) + '% in ' + esc(d.currency) + ' (computed from the two prices above)</dd>'
      + '<dt>Checked</dt><dd>' + fmtUTC(d.checked_at) + ' · ' + fmtLocal(d.checked_at) + ' local</dd>'
      + '<dt>Evidence</dt><dd>' + esc(d.evidence || 'Store page read on 28 November 2026.') + '</dd>'
      + '<dt>Lowest known</dt><dd>' + (d.lowest_known != null ? money(d.currency, d.lowest_known) + ' (' + esc(d.history_source || '') + ')' : 'Not available — no history source was readable') + '</dd>'
      + '</dl>'
      + '<div class="why"><h3>Why this verdict</h3>' + why + '</div>'
      + '<div class="drawer-actions"><a href="' + esc(d.url) + '" target="_blank" rel="noopener">Open store ↗</a><button type="button" id="drawerCopy">Copy link</button><button type="button" id="drawerSave">' + (saved.has(d.id) ? 'Saved ✓' : 'Save deal') + '</button></div>';
    $('drawer').hidden = false; $('drawerBackdrop').hidden = false;
    $('drawerCopy').addEventListener('click', function () {
      var link = location.origin + location.pathname + '#/deal/' + d.id;
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(function () { $('drawerCopy').textContent = 'Copied ✓'; }, function () { $('drawerCopy').textContent = link; });
      else $('drawerCopy').textContent = link;
    });
    $('drawerSave').addEventListener('click', function () {
      if (saved.has(d.id)) saved.delete(d.id); else saved.add(d.id);
      persistSaved(); $('drawerSave').textContent = saved.has(d.id) ? 'Saved ✓' : 'Save deal';
      renderResults();
    });
    $('drawerClose').focus();
  }
  function openCompare() {
    if (compare.length < 2) return;
    lastFocus = document.activeElement;
    var rows = compare.map(function (id) { return DEALS.find(function (x) { return x.id === id; }); }).filter(Boolean);
    var head = rows.map(function (d) { return '<th>' + esc(d.name) + '</th>'; }).join('');
    function row(label, fn) { return '<tr><th>' + label + '</th>' + rows.map(function (d) { return '<td>' + fn(d) + '</td>'; }).join('') + '</tr>'; }
    $('drawerContent').innerHTML = '<p class="eyebrow">Compare · ' + rows.length + ' deals</p><h2 id="drawerTitle">Side by side</h2>'
      + '<table class="compare-table"><thead><tr><th></th>' + head + '</tr></thead><tbody>'
      + row('Store', function (d) { return esc(d.store); })
      + row('Sale', function (d) { return money(d.currency, d.sale); })
      + row('Usual', function (d) { return money(d.currency, d.usual); })
      + row('Discount', function (d) { return '−' + pct(d.disc) + '%'; })
      + row('Verdict', function (d) { return VERDICT_META[d.verdict.key].label; })
      + row('Checked', function (d) { return timeAgo(d.checked_at); })
      + '</tbody></table>'
      + '<p class="reason">Currencies are not converted — compare within one currency, or read the percentages only.</p>';
    $('drawer').hidden = false; $('drawerBackdrop').hidden = false;
    $('drawerClose').focus();
  }
  function closeDrawer() {
    $('drawer').hidden = true; $('drawerBackdrop').hidden = true;
    if (location.hash.indexOf('#/deal/') === 0 || location.hash.indexOf('#/f/') === 0) history.replaceState(null, '', '#/');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  // ---------- compare tray ----------
  function renderCompareTray() {
    var tray = $('compareTray');
    if (!compare.length) { tray.hidden = true; return; }
    tray.hidden = false;
    $('compareCount').textContent = compare.length;
    $('compareList').innerHTML = compare.map(function (id) {
      var d = DEALS.find(function (x) { return x.id === id; });
      return d ? '<span>' + esc(d.name.length > 26 ? d.name.slice(0, 25) + '…' : d.name) + '<button type="button" data-unpin="' + id + '" aria-label="Remove ' + esc(d.name) + ' from compare">×</button></span>' : '';
    }).join('');
    $('compareList').querySelectorAll('[data-unpin]').forEach(function (b) {
      b.addEventListener('click', function () {
        compare = compare.filter(function (x) { return x !== b.getAttribute('data-unpin'); });
        renderResults();
      });
    });
  }

  // ---------- method + rejected ----------
  function renderMethod() {
    var wasN = DEALS.filter(function (d) { return d.usual_class === 'was'; }).length;
    var listN = DEALS.length - wasN;
    var stores = new Set(DEALS.map(function (d) { return d.store; })).size;
    $('methodNotes').innerHTML =
      '<div><b>' + DEALS.length + ' deals · ' + stores + ' stores · 4 regions</b><p>Every deal was opened and read on the store’s own page on 28 November 2026. Prices are in native currency; discounts are computed in that currency only.</p></div>'
      + '<div><b>Usual prices: ' + wasN + ' was-price · ' + listN + ' list price</b><p>Most usual prices are the store’s own was-price. The rest are the manufacturer’s list price (UVP/MSRP) shown on the page — those verdicts are capped, and −55% or more vs list is called inflated.</p></div>'
      + '<div><b>No price history was readable</b><p>Keepa, CamelCamelCamel and Google Shopping gave no readable history for these products, so no “lowest ever” claim appears anywhere.</p></div>'
      + '<div><b>' + DATA.rejected.length + ' candidates rejected</b><p>Blocked pages, no price shown, expired offers, out-of-stock listings and padded was-prices — all in the trophy case below, with reasons.</p></div>';
    $('zeroStores').textContent = (DATA.zero_deal_stores || []).join(', ') + '.';
  }
  function renderRejected() {
    $('rejectedCount').textContent = '· ' + DATA.rejected.length;
    $('rejectList').innerHTML = DATA.rejected.map(function (r) {
      return '<li><b>' + esc(r.product || 'Unnamed candidate') + '</b><span class="rj-store">' + esc(r.store || '') + (r.url ? ' · <a href="' + esc(r.url) + '" target="_blank" rel="noopener">store page</a>' : '') + '</span><p class="rj-reason">' + esc(r.reason || '') + '</p></li>';
    }).join('');
  }

  // ---------- events ----------
  function bind() {
    document.addEventListener('keydown', function (e) {
      var typing = /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '');
      if (e.key === '/' && !typing) { e.preventDefault(); $('search').focus(); }
      if (e.key === 'Escape') {
        if (!$('drawer').hidden) { closeDrawer(); return; }
        if (document.body.classList.contains('filters-open')) { document.body.classList.remove('filters-open'); return; }
        if (typing && document.activeElement === $('search')) { $('search').value = ''; state.q = ''; renderResults(); writeHash(); }
      }
      if (e.key === 'Tab' && !$('drawer').hidden) {
        var f = $('drawer').querySelectorAll('button, a[href]');
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    var search = $('search');
    search.addEventListener('input', function () { state.q = search.value.trim(); renderResults(); writeHash(); });
    search.addEventListener('focus', function () {
      if (!recentSearches.length) return;
      $('recentSearches').hidden = false;
      $('recentSearches').innerHTML = recentSearches.map(function (q) { return '<button type="button">' + esc(q) + '</button>'; }).join('');
      $('recentSearches').querySelectorAll('button').forEach(function (b) {
        b.addEventListener('click', function () { state.q = b.textContent; syncFilterUI(); renderResults(); writeHash(); $('recentSearches').hidden = true; });
      });
    });
    search.addEventListener('blur', function () { setTimeout(function () { $('recentSearches').hidden = true; }, 150); });
    search.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && state.q) {
        recentSearches = [state.q].concat(recentSearches.filter(function (q) { return q !== state.q; })).slice(0, 5);
      }
    });
    $('catChips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-cat]'); if (b) toggleCat(b.getAttribute('data-cat'));
    });
    $('verdictToggles').addEventListener('click', function (e) {
      var b = e.target.closest('[data-verdict]'); if (b) toggleVerdict(b.getAttribute('data-verdict'));
    });
    $('storeList').addEventListener('change', function (e) {
      var cb = e.target.closest('[data-store]'); if (!cb) return;
      if (cb.checked) state.stores.add(cb.getAttribute('data-store')); else state.stores.delete(cb.getAttribute('data-store'));
      renderResults(); writeHash();
    });
    $('storeSearch').addEventListener('input', function (e) {
      var q = e.target.value.toLowerCase();
      document.querySelectorAll('#storeList label').forEach(function (l) { l.style.display = l.textContent.toLowerCase().indexOf(q) === -1 ? 'none' : ''; });
    });
    $('regionSel').addEventListener('change', function (e) { state.region = e.target.value; renderResults(); writeHash(); });
    $('currencySel').addEventListener('change', function (e) {
      state.currency = e.target.value;
      if (!state.currency) state.maxPrice = null;
      else { var mp = $('maxPrice'); if (state.maxPrice == null || state.maxPrice > +mp.max) state.maxPrice = +mp.max; }
      syncFilterUI(); renderResults(); writeHash();
    });
    $('discSlider').addEventListener('input', function (e) { setMinDisc(+e.target.value); });
    $('maxPrice').addEventListener('input', function (e) {
      state.maxPrice = +e.target.value >= +e.target.max ? null : +e.target.value;
      syncFilterUI(); renderResults(); writeHash();
    });
    $('ageSel').addEventListener('change', function (e) { state.maxAgeH = e.target.value ? +e.target.value : null; renderResults(); writeHash(); });
    $('savedOnly').addEventListener('change', function (e) { state.savedOnly = e.target.checked; renderResults(); writeHash(); });
    $('resetFilters').addEventListener('click', resetFilters);
    $('shortlistBtn').addEventListener('click', function () {
      state.savedOnly = !state.savedOnly;
      $('shortlistBtn').setAttribute('aria-pressed', state.savedOnly);
      syncFilterUI(); renderResults(); writeHash();
      document.getElementById('deals').scrollIntoView();
    });
    $('viewGridBtn').addEventListener('click', function () { setView('grid'); });
    $('viewTableBtn').addEventListener('click', function () { setView('table'); });
    $('viewSpotBtn').addEventListener('click', function () { setView('spot'); });
    $('dealTable').addEventListener('click', function (e) {
      var th = e.target.closest('[data-sort]');
      if (th) {
        var k = th.getAttribute('data-sort');
        if (state.sortKey === k) state.sortDir *= -1; else { state.sortKey = k; state.sortDir = k === 'name' || k === 'store' ? 1 : -1; }
        renderResults(); return;
      }
      var tr = e.target.closest('tr[data-id]');
      if (tr) openDeal(tr.getAttribute('data-id'));
    });
    $('grid').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-act]');
      if (!btn) return;
      var card = btn.closest('[data-id]'); if (!card) return;
      var id = card.getAttribute('data-id');
      if (btn.getAttribute('data-act') === 'save') {
        if (saved.has(id)) saved.delete(id); else saved.add(id);
        persistSaved(); renderResults();
      } else {
        if (compare.indexOf(id) !== -1) compare = compare.filter(function (x) { return x !== id; });
        else if (compare.length < 3) compare.push(id);
        renderResults();
      }
    });
    $('spotCard').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-act]');
      if (!btn) return;
      var card = btn.closest('[data-id]'); if (!card) return;
      var id = card.getAttribute('data-id');
      if (btn.getAttribute('data-act') === 'save') {
        if (saved.has(id)) saved.delete(id); else saved.add(id);
        persistSaved(); renderResults();
      } else {
        if (compare.indexOf(id) !== -1) compare = compare.filter(function (x) { return x !== id; });
        else if (compare.length < 3) compare.push(id);
        renderResults();
      }
    });
    $('spotPrev').addEventListener('click', function () { if (spotList.length) { spotIdx = (spotIdx - 1 + spotList.length) % spotList.length; renderSpot(); } });
    $('spotNext').addEventListener('click', function () { if (spotList.length) { spotIdx = (spotIdx + 1) % spotList.length; renderSpot(); } });
    $('compareGo').addEventListener('click', openCompare);
    $('compareClear').addEventListener('click', function () { compare = []; renderResults(); });
    $('drawerClose').addEventListener('click', closeDrawer);
    $('drawerBackdrop').addEventListener('click', closeDrawer);
    $('tickerPause').addEventListener('click', function () {
      var t = $('ticker'), paused = t.classList.toggle('paused');
      $('tickerPause').textContent = paused ? 'Play' : 'Pause';
      $('tickerPause').setAttribute('aria-pressed', paused);
    });
    $('themeToggle').addEventListener('click', function () {
      var html = document.documentElement;
      var next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      html.setAttribute('data-theme', next);
      $('themeToggle').textContent = next === 'dark' ? 'Light' : 'Dark';
      try { localStorage.setItem('dealgrid-theme', next); } catch (e) {}
    });
    window.addEventListener('hashchange', function () {
      if (location.hash.indexOf('#/deal/') === 0) { openDeal(location.hash.slice(7)); return; }
      if (!$('drawer').hidden) closeDrawer();
      readHash(); syncFilterUI(); setView(state.view, true); renderResults();
    });
    // Mobile filters bottom sheet toggle.
    var fab = document.createElement('button');
    fab.className = 'filters-fab'; fab.type = 'button'; fab.textContent = 'Filters';
    fab.addEventListener('click', function () { document.body.classList.toggle('filters-open'); });
    document.body.appendChild(fab);
  }
  function setView(v, silent) {
    state.view = v;
    $('viewGridBtn').setAttribute('aria-pressed', v === 'grid');
    $('viewTableBtn').setAttribute('aria-pressed', v === 'table');
    $('viewSpotBtn').setAttribute('aria-pressed', v === 'spot');
    if (!silent) { renderResults(); writeHash(); }
  }

  // ---------- init ----------
  function init() {
    try {
      var savedTheme = localStorage.getItem('dealgrid-theme');
      if (savedTheme) { document.documentElement.setAttribute('data-theme', savedTheme); $('themeToggle').textContent = savedTheme === 'dark' ? 'Light' : 'Dark'; }
    } catch (e) {}
    readHash();
    buildFilters();
    syncFilterUI();
    setView(state.view, true);
    renderStats();
    renderTicker();
    renderDonut(); renderHist(); renderStoreBars(); renderCatBubbles(); renderRegionMap();
    renderMethod(); renderRejected();
    renderResults();
    bind();
    window.__shotReady = true;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
