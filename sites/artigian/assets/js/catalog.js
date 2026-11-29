// Artigian — catalogo: linee, ricerca, filtri, ordinamento, stato nell'URL.
import { gsap, reduced, isMobile, scrollToEl } from './common.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const cards = $$('[data-card]');
const groups = $$('[data-group]');
const tabs = $$('[data-cat-tab]');
const form = $('[data-filters]');
const q = $('[data-q]');
const countEl = $('[data-count]');
const empty = $('[data-empty]');
const fCount = $('[data-filter-count]');
const order = new Map(cards.map((c, i) => [c, i]));
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

const state = { cat: '', q: '', fryer: false, time: '', canale: '', formats: false, sort: '' };
const params = new URLSearchParams(location.search);
state.cat = params.get('cat') || '';
state.q = params.get('q') || '';
state.canale = params.get('canale') || '';
if (state.q) q.value = state.q;
if (state.canale) { const r = form.querySelector(`[name="canale"][value="${state.canale}"]`); if (r) r.checked = true; }

function apply(animate = true) {
  const terms = norm(state.q).split(/\s+/).filter(Boolean);
  let shown = 0;
  const ch = { pub: 'pub', bar: 'bar', gastronomia: 'gastro' }[state.canale];
  cards.forEach((c) => {
    const d = c.dataset;
    const ok = (!state.cat || d.cat === state.cat)
      && terms.every((t) => norm(d.search).includes(t))
      && (!state.fryer || d.fryer === '1')
      && (!state.time || (d.time && Number(d.time) <= Number(state.time)))
      && (!ch || Number(d[ch]) >= 3)
      && (!state.formats || d.formats === '1');
    c.hidden = !ok;
    if (ok) shown++;
  });
  groups.forEach((g) => {
    const any = $$('[data-card]', g).some((c) => !c.hidden);
    g.hidden = !any;
    const list = $('.grid', g);
    const items = $$('[data-card]', g);
    items.sort((a, b) => state.sort === 'az' ? a.querySelector('.card__name').textContent.localeCompare(b.querySelector('.card__name').textContent, 'it')
      : state.sort === 'time' ? (Number(a.dataset.time) || 99) - (Number(b.dataset.time) || 99) : order.get(a) - order.get(b));
    items.forEach((i) => list.appendChild(i));
  });
  countEl.textContent = `${shown} ${shown === 1 ? 'prodotto' : 'prodotti'}`;
  empty.hidden = shown > 0;
  tabs.forEach((t) => t.setAttribute('aria-selected', String(t.dataset.catTab === state.cat)));
  const n = [state.fryer, state.time, state.canale, state.formats].filter(Boolean).length;
  fCount.textContent = n ? `(${n})` : '';
  const p = new URLSearchParams();
  if (state.cat) p.set('cat', state.cat);
  if (state.q) p.set('q', state.q);
  if (state.canale) p.set('canale', state.canale);
  history.replaceState(null, '', p.toString() ? `?${p}` : location.pathname);
  if (animate && !reduced) gsap.fromTo(cards.filter((c) => !c.hidden).slice(0, 12), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.03, ease: 'power3.out', overwrite: true });
}

tabs.forEach((t) => t.addEventListener('click', () => { state.cat = t.dataset.catTab; apply(); scrollToEl($('.catalog__results')); }));
let qt;
q.addEventListener('input', () => { clearTimeout(qt); qt = setTimeout(() => { state.q = q.value.trim(); apply(); }, 120); });
form.addEventListener('change', () => {
  const fd = new FormData(form);
  state.fryer = fd.has('fryer'); state.formats = fd.has('formats');
  state.time = fd.get('time') || ''; state.canale = fd.get('canale') || ''; state.sort = fd.get('sort') || '';
  apply();
});
form.addEventListener('reset', () => setTimeout(() => { Object.assign(state, { fryer: false, time: '', canale: '', formats: false, sort: '' }); apply(); }));
$('[data-reset]')?.addEventListener('click', () => { form.reset(); q.value = ''; state.q = ''; state.cat = ''; });
const toggle = $('[data-filters-toggle]');
toggle.addEventListener('click', () => {
  const open = !form.classList.contains('is-open');
  form.classList.toggle('is-open', open);
  toggle.setAttribute('aria-expanded', String(open));
});
if (isMobile) {
  const close = document.createElement('button');
  close.type = 'button'; close.className = 'btn btn--dark'; close.textContent = 'Mostra i risultati';
  close.addEventListener('click', () => toggle.click());
  form.appendChild(close);
}
apply(false);
