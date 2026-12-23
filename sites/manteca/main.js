// MANTECA — avvio, puntatore e passaggi di pagina. Ogni gusto ha il suo HTML e il suo indirizzo; dal clic
// la pagina si carica in sottofondo mentre il gelato sale a coprire lo schermo e il cono vola al suo nuovo posto.
import { gsap, ScrollTrigger, smoothScroll, createPointer, reducedMotion } from './_shared/engine/flat/index.js';
import { GUSTI } from './gusti.js';
import { $, $$, L, ROOT, misura, metti, posaGusto } from './util.js';
import { creaOnda } from './onda.js';
import { creaHome } from './home.js';
import { creaGusto } from './gusto.js';

// lo scroll lo rimettiamo noi: va ribadito su ogni voce della cronologia, altrimenti il browser salta prima del passaggio
const manuale = () => { history.scrollRestoration = 'manual'; };
manuale();
ScrollTrigger.clearScrollMemory('manual'); // anche ScrollTrigger la reimposta a ogni refresh
const pulita = (u) => new URL(u, location.href).pathname.replace(/index\.html$/, '');
const RADICE = pulita(ROOT);
let onda, velo = null, lenis = null, pagina = null, occupato = false, qui = pulita(location.href), tVelo = 0;
const V = { strati: [] };
const ptr = createPointer({ smooth: 0.06 });

/* ───────── scroll ───────── */
const vaiA = (y) => { if (lenis) { lenis.resize(); lenis.scrollTo(y, { immediate: true, force: true }); } window.scrollTo(0, y); };
function scorri(y) {
  if (lenis) lenis.scrollTo(y, { duration: 1.5 }); else window.scrollTo({ top: y, behavior: reducedMotion ? 'auto' : 'smooth' });
}
function quota(hash) {
  const id = (hash || '').slice(1);
  if (!id) return 0;
  const a = pagina?.ancora?.(id);
  if (a != null) return a;
  const el = document.getElementById(id);
  return el ? el.getBoundingClientRect().top + scrollY : 0;
}
let tSalva = 0;
const salva = () => { if (!occupato) { history.replaceState({ ...history.state, y: scrollY }, ''); manuale(); } };
addEventListener('scroll', () => { clearTimeout(tSalva); tSalva = setTimeout(salva, 180); }, { passive: true });
addEventListener('pagehide', salva);

/* ───────── pagina corrente ───────── */
function monta(opz = {}) {
  const b = document.body;
  pagina = b.dataset.pagina === 'gusto' ? creaGusto(b.dataset.gusto, { onda, ptr, ...opz }) : creaHome({ onda, ptr, scorri, ...opz });
}
const memoria = new Map();
function prendi(url) {
  const c = pulita(url);
  if (!memoria.has(c)) memoria.set(c, fetch(c).then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); }).catch((e) => { memoria.delete(c); throw e; }));
  return memoria.get(c);
}
// indirizzi relativi resi assoluti: l'URL cambia senza ricaricare, i percorsi devono restare validi
function assoluti(r, base) {
  for (const [sel, at] of [['[src]', 'src'], ['a[href]', 'href']]) $$(sel, r).forEach((e) => e.setAttribute(at, new URL(e.getAttribute(at), base).href));
  $$('[style*="url("]', r).forEach((e) => { e.setAttribute('style', e.getAttribute('style').replace(/url\((["']?)(?!https?:|data:|\/)([^)"']+)\1\)/g, (_, q, u) => `url(${new URL(u, base).href})`)); });
}
function cambia(html, url) {
  const d = new DOMParser().parseFromString(html, 'text/html');
  pagina.distruggi();
  const vecchia = $('#vista'), nuova = document.adoptNode(d.getElementById('vista'));
  assoluti(nuova, new URL(pulita(url), location.origin));
  vecchia.replaceWith(nuova);
  document.title = d.title;
  document.body.dataset.pagina = d.body.dataset.pagina; document.body.dataset.gusto = d.body.dataset.gusto;
  $('meta[name=theme-color]').content = d.querySelector('meta[name=theme-color]').content;
  $('#annuncio').textContent = d.title;
  qui = pulita(url);
}

/* ───────── passaggio ───────── */
function creaVelo() { if (!velo) { velo = creaOnda($('#velo'), { idle: false }); velo.misura(); } return velo; }
function decolla(img, k) {
  if (!img || reducedMotion) return null;
  const r = img.getBoundingClientRect();
  if (r.bottom < 0 || r.top > innerHeight) return null;
  const posa = img._posa || { x: r.left + r.width / 2, y: r.top + r.height / 2, H: img.offsetHeight, rot: +(img.dataset.rot || 0) };
  const c = new Image();
  c.src = `${ROOT}media/cono-${GUSTI[k].id}.webp`; c.className = 'cono'; c.alt = '';
  $('#volo').appendChild(c);
  const st = { ...posa };
  metti(c, st.x, st.y, st.H, st.rot);
  img._via = true; img.style.visibility = 'hidden'; img._on = false;
  return { el: c, st, vola: (a, o) => new Promise((ok) => gsap.to(st, { ...a, ...o, onUpdate: () => metti(c, st.x, st.y, st.H, st.rot), onComplete: ok })), togli: () => c.remove() };
}
const conoDi = (a) => (a.closest('.gusto') ? $$('#davanti .cono')[+a.closest('.gusto').dataset.i] : $('img', a));

async function naviga(url, { da = null, pop = false } = {}) {
  if (occupato) return;
  const u = new URL(url, location.href), c = pulita(u);
  const m = c.slice(RADICE.length).match(/^gusti\/([a-z]+)\/$/);
  const k = m ? GUSTI.findIndex((g) => g.id === m[1]) : -1;
  if (!pop) { salva(); history.pushState({ y: 0 }, '', u); manuale(); }
  occupato = true;
  document.documentElement.classList.add('in-volo');
  lenis?.stop();
  $('#nav').classList.remove('is-aperto'); $('#menu').setAttribute('aria-expanded', 'false');
  const testo = prendi(u);
  testo.catch(() => {});
  const colore = k >= 0 ? k : Math.max(0, pagina.k ?? 0);
  // cono che vola: quello cliccato, oppure (tornando alla home) quello della pagina
  let volo = null;
  if (k >= 0) volo = decolla(da, k);
  else if (pagina.cono && pagina.inScena()) volo = decolla(pagina.cono, pagina.k);
  try {
    creaVelo();
    await Promise.all([velo.carica(colore), onda.carica(colore)]);
    const rapido = reducedMotion ? 0.01 : 1;
    const s = { k: colore, hi: 1.15, lo: 9, flow: -0.085, amp: 0.13 };
    V.strati = [s];
    const sale = gsap.to(s, { hi: -0.5, flow: 0, duration: 0.95 * rapido, ease: 'power2.inOut' });
    let arrivoVolo = Promise.resolve();
    if (volo && k >= 0) arrivoVolo = volo.vola(posaGusto(), { duration: 1.35, delay: 0.12, ease: 'power3.inOut' });
    else if (volo) volo.vola({ rot: volo.st.rot + 8, y: volo.st.y - L.h * 0.02 }, { duration: 0.9, ease: 'sine.inOut' });
    const [html] = await Promise.all([testo, sale]);
    s.hi = -9;
    cambia(html, u);
    monta({ arrivo: !!volo, intro: false });
    const y = pop ? history.state?.y || 0 : quota(u.hash);
    vaiA(y); pagina.salta();
    ScrollTrigger.refresh();
    vaiA(y);
    if (k >= 0) {
      // la pagina nuova parte con lo stesso gelato a tutto schermo: il velo può sparire (se si è in cima)
      if (y > L.h * 0.05) { s.lo = 1.3; await gsap.to(s, { lo: -0.46, duration: 0.9 * rapido, ease: 'power2.inOut' }); }
      else { onda.misura(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); }
      V.strati = [];
      if (y > L.h * 0.05) { volo?.togli(); pagina.mostraCono(); } else { await arrivoVolo; pagina.mostraCono(); await new Promise((r) => requestAnimationFrame(r)); volo?.togli(); }
    } else {
      s.lo = 1.3;
      const giu = gsap.to(s, { lo: -0.46, duration: 1.05 * rapido, ease: 'power2.inOut' });
      const meta = volo && pagina.atterra(colore);
      if (volo && meta) {
        meta.el._via = true;
        await Promise.all([giu, volo.vola(meta.posa, { duration: 1, ease: 'power3.inOut' })]);
        meta.el._via = false; await new Promise((r) => requestAnimationFrame(r)); volo.togli();
      } else if (volo) { await Promise.all([giu, volo.vola({ y: -L.h * 0.7, rot: volo.st.rot - 160 }, { duration: 0.8, ease: 'power2.in' })]); volo.togli(); }
      else await giu;
      V.strati = [];
    }
    const h = $('#vista h1');
    if (h && !pop) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  } catch (e) {
    location.href = u.href; // rete assente o errore: navigazione normale
    return;
  } finally {
    lenis?.start();
    document.documentElement.classList.remove('in-volo');
    occupato = false;
  }
  // se nel frattempo si è premuto Indietro o Avanti, ci si rimette in pari
  if (pulita(location.href) !== qui) naviga(location.href, { pop: true });
}

document.addEventListener('click', (e) => {
  const a = e.target.closest?.('a[href]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
  const u = new URL(a.href);
  if (u.origin !== location.origin || !u.pathname.startsWith(RADICE)) return;
  e.preventDefault();
  if (occupato) return;
  $('#nav').classList.remove('is-aperto'); $('#menu').setAttribute('aria-expanded', 'false');
  if (a.classList.contains('skip')) { const m = $('#contenuto'); m.tabIndex = -1; m.focus({ preventScroll: true }); return; }
  if (pulita(u) === qui) { history.replaceState({ y: scrollY }, '', u.hash || u.pathname); scorri(quota(u.hash)); return; }
  naviga(u.href, { da: a.dataset.k ? conoDi(a) : null });
});
// il testo della pagina si prende già quando il puntatore o il dito si avvicina
const anticipa = (e) => { const a = e.target.closest?.('a[data-k]'); if (!a || !onda) return; prendi(a.href).catch(() => {}); creaVelo().carica(GUSTI.findIndex((g) => g.id === a.dataset.k)); };
document.addEventListener('pointerover', anticipa, { passive: true });
document.addEventListener('pointerdown', anticipa, { passive: true });
addEventListener('popstate', () => {
  manuale();
  if (occupato) return;
  if (pulita(location.href) !== qui) naviga(location.href, { pop: true });
  else scorri(history.state?.y ?? quota(location.hash));
});
$('#menu').addEventListener('click', () => { const on = $('#nav').classList.toggle('is-aperto'); $('#menu').setAttribute('aria-expanded', String(on)); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { $('#nav').classList.remove('is-aperto'); $('#menu').setAttribute('aria-expanded', 'false'); } });

/* ───────── avvio ───────── */
async function avvia() {
  manuale();
  misura();
  assoluti(document.body, new URL(location.pathname, location.origin));
  onda = creaOnda($('#gl'), { idle: !reducedMotion });
  const primo = Math.max(0, GUSTI.findIndex((g) => g.id === document.body.dataset.gusto));
  const attese = [document.fonts.load('860 40px Fraunces', 'M'), document.fonts.load('700 16px Manrope', 'M'), onda.carica(primo), ...$$('#ventaglio img, #gcono img').map((i) => i.decode().catch(() => {}))];
  let fatte = 0;
  attese.forEach((p) => p.finally(() => { $('#ldBar').style.transform = `scaleX(${++fatte / attese.length})`; }));
  await Promise.race([Promise.allSettled(attese), new Promise((r) => setTimeout(r, 7000))]);
  const inizio = history.state?.y ?? null;
  monta({ intro: !(inizio > 40) && !location.hash });
  lenis = smoothScroll();
  const y = inizio ?? (location.hash ? quota(location.hash) : 0);
  ScrollTrigger.refresh();
  if (y) { vaiA(y); pagina.salta(); }
  gsap.ticker.add((_, ms) => {
    if (document.hidden) return;
    const dt = Math.min(ms || 16, 60) / 1000;
    pagina.frame(dt);
    if (velo && (V.strati.length || tVelo)) { tVelo = V.strati.length; $('#velo').style.visibility = tVelo ? 'visible' : 'hidden'; velo.disegna(V.strati, 0); }
  });
  addEventListener('resize', () => { if (misura()) { onda.misura(); velo?.misura(); pagina.impagina(); ScrollTrigger.refresh(); } });
  const ld = $('#loader');
  gsap.to(ld, { yPercent: -110, duration: reducedMotion ? 0.01 : 0.75, ease: 'power3.inOut', onComplete: () => ld.remove() });
  // le altre foto ravvicinate arrivano una alla volta, a pagina già viva
  for (let i = 0; i < GUSTI.length; i++) await onda.carica(i);
  creaVelo(); // pronto prima del primo clic, così il passaggio parte subito
}
avvia();
