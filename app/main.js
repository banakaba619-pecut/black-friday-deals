// App boot and routing for the Black Friday deal finder.
// Routes: #/ (deal list), #/deal/<id> (one deal), #/method (how prices
// were checked). The list keeps its filters in memory while you browse;
// the detail and methodology pages are plain renders of the same data.
import { listView, dealView, methodView } from './views.js';

const root = document.getElementById('app');
const state = { q: '', group: 'All', store: 'All', minPct: 0, sort: 'discount' };

function render() {
  const hash = location.hash || '#/';
  if (hash.startsWith('#/deal/')) {
    root.innerHTML = dealView(decodeURIComponent(hash.slice(7)));
  } else if (hash === '#/method') {
    root.innerHTML = methodView();
  } else {
    root.innerHTML = listView(state);
    const q = document.getElementById('q');
    q.addEventListener('input', () => { state.q = q.value; render(); const nq = document.getElementById('q'); nq.focus(); nq.setSelectionRange(nq.value.length, nq.value.length); });
    root.querySelectorAll('.chip').forEach((c) => c.addEventListener('click', () => { state.group = c.dataset.group; render(); }));
    document.getElementById('store').addEventListener('change', (e) => { state.store = e.target.value; render(); });
    document.getElementById('minpct').addEventListener('change', (e) => { state.minPct = Number(e.target.value); render(); });
    document.getElementById('sort').addEventListener('change', (e) => { state.sort = e.target.value; render(); });
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener('hashchange', render);
render();
