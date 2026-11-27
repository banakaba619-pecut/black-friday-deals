// Views for the Black Friday deal finder: the deal list (search, group chips,
// store and discount filters, sorting), the deal detail page, and the
// methodology page. All prices shown come from data.js and every percentage
// and saving is computed from sale and list, so the numbers always add up.
import { DEALS, GROUPS, STORES, CHECKED_AT, CHECKED_NOTE, discountPct, savedUsd, money, verdict } from './data.js';

const GROUP_TILE = { 'Electronics': 'EL', 'Home & Kitchen': 'HK', 'Toys & Games': 'TG', 'Fashion & Beauty': 'FB', 'Fitness': 'FT' };

function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

function dealCard(d) {
  const v = verdict(d);
  const pct = discountPct(d);
  const listWord = d.listLabel === 'value' ? 'set value' : 'usual';
  return `<article class="card">
    <a class="card-main" href="#/deal/${d.id}">
      <span class="tile" aria-hidden="true">${GROUP_TILE[d.group] || 'BF'}</span>
      <span class="card-body">
        <span class="card-cat">${esc(d.cat)} · ${esc(d.store)}</span>
        <span class="card-name">${esc(d.name)}</span>
        <span class="card-price"><b>${money(d.sale)}</b> <s>${money(d.list)}</s> <em class="pct">−${pct}%</em></span>
        <span class="card-save">You save ${money(savedUsd(d))}</span>
      </span>
    </a>
    <span class="verdict ${v.cls}" title="${esc(v.why)}">${v.label}</span>
    ${d.code ? `<span class="code">Code: <b>${esc(d.code)}</b></span>` : ''}
    <span class="checked">Checked ${CHECKED_AT} · read on ${esc(d.source)}</span>
    <a class="buy" href="${esc(d.url)}" target="_blank" rel="noopener">Buy at ${esc(d.store)} ↗</a>
  </article>`;
}

function heroStats(list) {
  const totalSaved = list.reduce((s, d) => s + savedUsd(d), 0);
  const avgPct = list.length ? Math.round(list.reduce((s, d) => s + discountPct(d), 0) / list.length) : 0;
  const lows = DEALS.filter((d) => d.low === 'all-time').length;
  return `<section class="hero">
    <p class="kicker">Black Friday · 27 November 2026</p>
    <h1>Real Black Friday deals.<br>Checked today, not copied.</h1>
    <p class="lede">Every deal below was found and price-checked by an agent on ${CHECKED_AT} — each one names its store, its store link, its sale price, its usual price, and the page the price was read on. If a price could not be verified, the deal is not on this page.</p>
    <div class="stats">
      <div class="stat"><b>${DEALS.length}</b><span>verified deals</span></div>
      <div class="stat"><b>${money(totalSaved)}</b><span>total savings if you bought one of each</span></div>
      <div class="stat"><b>${avgPct}%</b><span>average discount</span></div>
      <div class="stat"><b>${lows}</b><span>all-time lows</span></div>
    </div>
  </section>`;
}

export function listView(state) {
  const q = state.q.trim().toLowerCase();
  let list = DEALS.filter((d) => {
    if (state.group !== 'All' && d.group !== state.group) return false;
    if (state.store !== 'All' && d.store !== state.store) return false;
    if (state.minPct > 0 && discountPct(d) < state.minPct) return false;
    if (q && !(d.name + ' ' + d.brand + ' ' + d.cat + ' ' + d.store).toLowerCase().includes(q)) return false;
    return true;
  });
  const sorts = {
    'discount': (a, b) => discountPct(b) - discountPct(a) || savedUsd(b) - savedUsd(a),
    'saved': (a, b) => savedUsd(b) - savedUsd(a),
    'price-asc': (a, b) => a.sale - b.sale,
    'price-desc': (a, b) => b.sale - a.sale,
    'az': (a, b) => a.name.localeCompare(b.name),
  };
  list = [...list].sort(sorts[state.sort] || sorts.discount);

  const chips = ['All', ...GROUPS].map((g) => {
    const n = g === 'All' ? DEALS.length : DEALS.filter((d) => d.group === g).length;
    return `<button class="chip${state.group === g ? ' on' : ''}" data-group="${esc(g)}">${esc(g)} <i>${n}</i></button>`;
  }).join('');
  const storeOpts = ['All', ...STORES].map((s) => `<option${state.store === s ? ' selected' : ''}>${esc(s)}</option>`).join('');
  const pctOpts = [[0, 'Any discount'], [25, '25% off or more'], [40, '40% off or more'], [50, '50% off or more']].map(([v, l]) => `<option value="${v}"${state.minPct === v ? ' selected' : ''}>${l}</option>`).join('');
  const sortOpts = [['discount', 'Biggest discount'], ['saved', 'Biggest $ saved'], ['price-asc', 'Lowest price'], ['price-desc', 'Highest price'], ['az', 'Name A–Z']].map(([v, l]) => `<option value="${v}"${state.sort === v ? ' selected' : ''}>${l}</option>`).join('');

  return `${heroStats(list)}
  <section class="filters" aria-label="Find deals">
    <input id="q" type="search" placeholder="Search deals — try “airpods”, “vacuum”, “lego”…" value="${esc(state.q)}" aria-label="Search deals">
    <div class="chips" role="group" aria-label="Category">${chips}</div>
    <div class="selects">
      <label>Store <select id="store">${storeOpts}</select></label>
      <label>Discount <select id="minpct">${pctOpts}</select></label>
      <label>Sort by <select id="sort">${sortOpts}</select></label>
    </div>
  </section>
  <p class="count">${list.length} deal${list.length === 1 ? '' : 's'}${state.group !== 'All' || state.store !== 'All' || state.minPct > 0 || q ? ' match your filters' : ''} · ${esc(CHECKED_NOTE)}</p>
  <section class="grid">${list.length ? list.map(dealCard).join('') : '<p class="empty">No deals match that search. Try a different word, or clear a filter.</p>'}</section>
  <p class="method-link"><a href="#/method">How every price on this page was checked →</a></p>`;
}

export function dealView(id) {
  const d = DEALS.find((x) => x.id === id);
  if (!d) return `<p class="empty">That deal is not on this page. <a href="#/">Back to all deals</a></p>`;
  const v = verdict(d);
  const pct = discountPct(d);
  const listWord = d.listLabel === 'value' ? 'stated set value' : 'usual price';
  const others = DEALS.filter((x) => x.group === d.group && x.id !== d.id).slice(0, 4);
  return `<article class="detail">
    <p class="back"><a href="#/">← All deals</a></p>
    <span class="tile big" aria-hidden="true">${GROUP_TILE[d.group] || 'BF'}</span>
    <p class="card-cat">${esc(d.cat)} · ${esc(d.group)} · ${esc(d.store)}</p>
    <h1>${esc(d.name)}</h1>
    <p class="detail-price"><b>${money(d.sale)}</b> <s>${money(d.list)}</s> ${esc(listWord)} <em class="pct big">−${pct}%</em></p>
    <p class="detail-save">You save <b>${money(savedUsd(d))}</b> off the ${esc(listWord)}.</p>
    <p><span class="verdict ${v.cls}">${v.label}</span></p>
    <p class="why">${esc(v.why)}</p>
    ${d.code ? `<p class="code-box">Use code <b>${esc(d.code)}</b> at checkout — the ${money(d.sale)} price only applies with the code.${d.id === 'jcrew-kenton-boots' ? ' Final sale, no returns.' : ''}</p>` : ''}
    ${d.note ? `<p class="note">${esc(d.note)}</p>` : ''}
    ${d.alsoAt ? `<p class="note">Also at: ${esc(d.alsoAt)}.</p>` : ''}
    <dl class="facts">
      <div><dt>Store</dt><dd>${esc(d.store)}</dd></div>
      <div><dt>Sale price</dt><dd>${money(d.sale)}</dd></div>
      <div><dt>${d.listLabel === 'value' ? 'Stated value' : 'Usual price'}</dt><dd>${money(d.list)}</dd></div>
      <div><dt>Discount</dt><dd>${pct}% — ${money(savedUsd(d))} off</dd></div>
      <div><dt>Checked</dt><dd>${CHECKED_AT}</dd></div>
      <div><dt>Price read on</dt><dd>${esc(d.source)}</dd></div>
    </dl>
    <p><a class="buy big" href="${esc(d.url)}" target="_blank" rel="noopener">Buy at ${esc(d.store)} ↗</a></p>
    <p class="checked">Prices move during Black Friday — re-check the price at the store before you buy.</p>
    ${others.length ? `<h2>More ${esc(d.group)}</h2><section class="grid">${others.map(dealCard).join('')}</section>` : ''}
  </article>`;
}

export function methodView() {
  return `<article class="method">
    <p class="back"><a href="#/">← All deals</a></p>
    <h1>How every price was checked</h1>
    <p>An agent read each price on a real page on ${CHECKED_AT} — Black Friday day — and cross-checked it against a second source where one was available. A deal only appears here if the price, the store and a working store link could all be verified together.</p>
    <h2>What each line on a deal means</h2>
    <ul>
      <li><b>Sale price</b> — the price the store or a reputable roundup showed on 27 Nov 2026.</li>
      <li><b>Usual price</b> — the store's own list price for the same item. One exception: the Sephora set, where $148 is the stated value of the 9-piece set, not a regular price — the page says so.</li>
      <li><b>Discount and savings</b> — computed from those two prices, so the numbers always add up.</li>
      <li><b>Checked · read on</b> — when the price was checked and the page it was read on. Amazon's own product pages return 403 to our page fetcher, so Amazon prices were verified on reputable roundups that link to the exact listing (ASINs confirmed) or on price trackers that name the listing.</li>
      <li><b>Code</b> — two deals only reach their price with a promo code at checkout. The code is shown on the card, and the page price before the code is noted.</li>
    </ul>
    <h2>What the verdict means</h2>
    <ul>
      <li><b>All-time low</b> — a source that checked this listing calls it the lowest price ever.</li>
      <li><b>Lowest in 90 days</b> — the lowest this listing has shown in the last 90 days.</li>
      <li><b>Strong price</b> — 40% or more off the usual price, with no low claim.</li>
      <li><b>Good price</b> — 25% or more off.</li>
      <li><b>Routine deal</b> — a real discount, but a modest one; not the headline price for that product.</li>
    </ul>
    <h2>What is not here</h2>
    <p>Deals whose price and store link could not be confirmed together were left out — a Roomba, a Dyson vacuum, a Breville espresso machine and a LEGO Harry Potter set were all dropped for that reason. Prices change by the hour on Black Friday, so re-check at the store before buying. This page carries no affiliate links: the store links are plain links to the listings.</p>
    <p><a href="#/">← Back to all deals</a></p>
  </article>`;
}
