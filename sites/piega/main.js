// PIEGA — bici pieghevoli in 3D vero. Un solo modello parametrico (bike.js) in tre varianti, disegnato su un canvas
// trasparente che sta tra i fondi delle scene e i testi. Lo scroll è l'unica fonte di verità: da lì nascono le pose delle
// bici (posizione sullo schermo, rotazione, piega) e la camera. Senza WebGL le stesse pose muovono i ritagli fotografici.
import {
  gsap, ScrollTrigger, smoothScroll, createPointer, autoReveal, customCursor,
  clamp, lerp, span, ease, reducedMotion, finePointer,
} from './_shared/engine/flat/index.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const h = (tag, cls, html) => { const el = document.createElement(tag); if (cls) el.className = cls; if (html != null) el.innerHTML = html; return el; };
const euro = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + '\u00a0€';
const TAU = Math.PI * 2;
const M = 'media/';
const root = document.documentElement;

/* ───────────────────────── dati (di fantasia) ───────────────────────── */
const BLEN = 1.54;                                               // lunghezza della bici aperta, in metri
const ITEMS = [
  { name: 'Lampo', tag: 'Trave unica, ruote piene', price: 1290, mark: '01', variant: 'lampo', img: 'lampo-lato.webp', ar: 1.4939 },
  { name: 'Corte', tag: 'Scavalco basso, portapacchi', price: 990, mark: '02', variant: 'corte', img: 'corte-lato.webp', ar: 1.4836 },
  { name: 'Scatto', tag: 'Telaio teso, cambio a sette', price: 1490, mark: '03', variant: 'scatto', img: 'scatto-lato.webp', ar: 1.5182 },
  { name: 'Lampo su misura', tag: 'Scegli colore, ruote, manubrio', price: 1290, mark: '04', variant: 'lampo', img: 'lampo-lato.webp', ar: 1.4939, cfg: true },
];
const K = ITEMS.length - 1;                                      // l'ultimo è quello che diventa configuratore
const N = ITEMS.length;

const COLORS = [
  { id: 'corallo', name: 'Corallo', hex: '#ee5d4d', panel: '#123c48', add: 50 },
  { id: 'sole', name: 'Sole', hex: '#f6b90f', panel: '#1d2452', add: 0 },
  { id: 'menta', name: 'Menta', hex: '#8fd0b0', panel: '#3a2060', add: 50 },
  { id: 'cielo', name: 'Cielo', hex: '#8cc3ee', panel: '#5b1b30', add: 50 },
];
const WHEELS = [
  { id: 'razze5', name: 'Cinque razze', desc: 'In lega, piene. Di serie.', note: 'Cinque razze piene, niente raggi da centrare.', add: 0 },
  { id: 'raggi', name: 'A raggi', desc: 'Leggere, per chi fa salite.', note: 'A raggi: leggere, per chi fa salite.', add: 60 },
  { id: 'razze3', name: 'Tre razze', desc: 'Rigide e facili da pulire.', note: 'Tre razze: rigide e facili da pulire.', add: 120 },
  { id: 'lenti', name: 'Lenticolari', desc: 'Disco pieno. Fanno scena.', note: 'Lenticolari: disco pieno, fanno scena.', add: 180 },
];
const BARS = [
  { id: 'dritto', name: 'Dritto', desc: 'Guida pronta, polsi in linea.', add: 0 },
  { id: 'rialzato', name: 'Rialzato', desc: 'Schiena più dritta nel traffico.', add: 30 },
  { id: 'curvo', name: 'Curvo', desc: 'Manopole verso di te, andatura calma.', add: 45 },
];
const choice = { color: 0, wheel: 0, bar: 0 };

/* ───────────────────────── icone piatte (SVG) ───────────────────────── */
function wheelSVG(id) {
  const tyre = '<circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" stroke-width="8"/>';
  const hub = '<circle cx="50" cy="50" r="6" fill="currentColor"/>';
  const ray = (n, w) => Array.from({ length: n }, (_, i) => `<path d="M50 50V11" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" transform="rotate(${(360 / n) * i} 50 50)"/>`).join('');
  if (id === 'raggi') return `<svg viewBox="0 0 100 100">${tyre}${ray(18, 1.4)}${hub}</svg>`;
  if (id === 'razze3') return `<svg viewBox="0 0 100 100">${tyre}${Array.from({ length: 3 }, (_, i) => `<path d="M44 48 46 12h8l2 36z" fill="currentColor" transform="rotate(${120 * i} 50 50)"/>`).join('')}<circle cx="50" cy="50" r="9" fill="currentColor"/></svg>`;
  if (id === 'lenti') return `<svg viewBox="0 0 100 100">${tyre}<circle cx="50" cy="50" r="38" fill="currentColor"/><circle cx="50" cy="50" r="5" fill="#f0443c"/></svg>`;
  return `<svg viewBox="0 0 100 100">${tyre}${ray(5, 7)}<circle cx="50" cy="50" r="9" fill="currentColor"/></svg>`;
}
function barSVG(id) {
  const stem = '<path d="M50 30v24" stroke="currentColor" stroke-width="7" stroke-linecap="round" fill="none"/>';
  const d = id === 'rialzato' ? 'M8 14h20l12 14h20l12-14h20' : id === 'curvo' ? 'M8 34c2-16 14-22 30-10h24c16-12 28-6 30 10' : 'M8 26h84';
  const grips = id === 'rialzato' ? 'M8 14h12M80 14h12' : id === 'curvo' ? 'M8 34c.6-5 2-9 4.4-11.6M92 34c-.6-5-2-9-4.4-11.6' : 'M8 26h12M80 26h12';
  return `<svg viewBox="0 0 100 60"><path d="${d}" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="${grips}" stroke="#f0443c" stroke-width="9" stroke-linecap="round" fill="none"/>${stem}</svg>`;
}
const IC_PLUS = '<svg class="ic-plus" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2v12M2 8h12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
const IC_OK = '<svg class="ic-ok" viewBox="0 0 16 16" aria-hidden="true"><path d="m2.5 8.5 3.5 3.5 7.5-8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const IC_SLIDERS = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 5h12M2 11h12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="6" cy="5" r="2.4" fill="currentColor"/><circle cx="10.5" cy="11" r="2.4" fill="currentColor"/></svg>';

/* ───────────────────────── palco: costruzione ───────────────────────── */
const stage = $('#stage');
const itemsRoot = $('#items');
const heroSec = $('#hero');
const cfgSec = $('#configura');
const showroom = $('#showroom');
const nav = $('#nav');
const cfgEl = $('#cfg');
const cfgKids = [...cfgEl.children];
const cfgSpin = $('#cfgSpin');
const stTitle = $('#stTitle');
// copia bianca del titolo, ritagliata sul blu: dove c'è il blu il titolo è bianco, dove il blu se n'è andato è blu notte
const stTitleW = stTitle.cloneNode(true);
stTitleW.id = ''; stTitleW.classList.add('st__title--w'); stTitleW.setAttribute('aria-hidden', 'true');
stTitleW.querySelector('h1').outerHTML = stTitleW.querySelector('h1').outerHTML.replace(/^<h1/, '<p').replace(/h1>$/, 'p>');
stTitle.after(stTitleW);
const hud = $('#hud');
const ld = $('#ld');
const navLine = $('#navLine'), navLineFill = $('#navLine i'), navCart = $('.nav__cart'), navLinks = $$('.nav__links a > span'), navLogo = $('.nav__logo');

const els = ITEMS.map((it, i) => {
  const el = h('div', 'it');
  const panel = h('div', 'it__panel');
  const inner = h('div', 'it__inner');
  const flood = h('div', 'it__flood');
  const mark = h('div', 'it__mark', i === 0 ? `<span class="it__markN">${it.mark}</span><span class="it__markC">00</span>` : it.mark);
  mark.setAttribute('aria-hidden', 'true');
  inner.append(flood, mark);
  panel.append(inner);
  const hit = h('button', 'it__hit');
  hit.setAttribute('aria-label', it.cfg ? `${it.name}: apri il configuratore` : `${it.name}: piegala`);
  hit.dataset.hover = '';
  const head = h('div', 'it__head', `<p class="it__name">${it.name}</p><p class="it__tag">${it.tag}</p>`);
  const foot = h('div', 'it__foot', `<p class="it__price"><span>${it.cfg ? 'da' : 'prezzo'}</span><b>${euro(it.price)}</b></p>`);
  const add = h('button', 'it__add', it.cfg ? IC_SLIDERS : IC_PLUS + IC_OK);
  add.setAttribute('aria-label', it.cfg ? 'Configura la Lampo' : `Aggiungi ${it.name} al carrello`);
  foot.append(add);
  el.append(panel, hit, head, foot);
  itemsRoot.append(el);
  if (it.cfg) panel.style.backgroundColor = COLORS[0].panel;
  return { it, i, el, panel, inner, flood, mark, hit, head, foot, add, pose: null, fold: 0, c: { vis: true, z: 0, sx: 1, sy: 1, inert: false } };
});
const markC = $('.it__markC'), markN = $('.it__markN');

/* ───────────────────────── stato ───────────────────────── */
const S = {
  pos: 0, c: 0, e: 0, u: -1, flood: 0, lastIdx: -1, navMode: '',
  // apertura
  p: 0, real: 0, done: false, outro: false, intro: 0, cover: 1, row: 0, ui: 0, mark: 0, runX: 0, dip: 0, drop: 1.4, shown: false, ldOut: 0, lastLine: 0, light: true,
  dirty: 0, sum: 0,
};
// rotazione data dall'utente (trascinamento con inerzia), una per scena
const U = { cfg: { yaw: 0, v: 0, hold: false, t: 0 }, fold: { yaw: 0, v: 0 }, porta: { yaw: 0, v: 0 }, det: { yaw: 0, v: 0 } };
let lenis = null;
let B = null;                                                    // motore di disegno: Three.js oppure ritagli
const A = {};                                                    // attori: a (Lampo), b (Corte), c (Scatto), k (Lampo su misura)
const pointer = createPointer({ smooth: 0.09 });
let FOLD_LEN = 0.87, FOLD_H = 0.67, FOLD_D = 0.41, FOLD_CX = 0.336;   // ingombro da piegata: ricalcolato sul modello

/* ───────────────────────── misure ───────────────────────── */
const L = {};
const SEC = {};
const F = {}, PO = { a: [] }, D = {}, E = { lanes: [] };
const foldSec = $('#piega'), foldPin = $('.fold__pin'), foldRig = $('#foldRig'), foldSheet = $('#foldSheet');
const foldSteps = $$('#foldSteps li');
const dimW = $('.dim--w'), dimH = $('.dim--h'), dimD = $('.dim--d');
const carrySec = $('#porta'), carryPin = $('#carryPin'), carryHead = $('#carryHead');
const bands = $$('[data-band]').map((el) => ({ el, scene: $('.band__scene', el), txt: $('.band__txt', el), far: $('[data-far]', el), lid: $('[data-lid]', el), c: -1 }));
const floods = $$('.fl');
const detSec = $('#dettagli'), detFront = $('#detFront'), detHead = $('#detHead'), detWordB = $('#detWordB');
const spots = $$('.spot'), notes = $$('.note'), detOut = $('#detOut'), detHint = $('.det__hint');
const endSec = $('#finale'), endRoad = $('#endRoad');
const SPOTS = [
  { name: 'sella', dir: [0.22, 0.2, 1], dist: 0.4, yaw: 0.5 },
  { name: 'cerniera', dir: [0.12, 0.34, 1], dist: 0.27, yaw: -0.42 },
  { name: 'carter', dir: [-0.28, 0.14, 1], dist: 0.36, yaw: 0.3 },
  { name: 'ruota', dir: [0.3, 0.1, 1], dist: 0.42, yaw: 0.4 },
];
// tappe della scena dettagli lungo lo scroll: k = -1 bici intera, altrimenti il punto su cui la camera si avvicina
const DET_KN = [
  { q: 0, k: -1, yaw: 0 }, { q: 0.16, k: -1, yaw: TAU },
  { q: 0.27, k: 0 }, { q: 0.37, k: 0 }, { q: 0.46, k: 1 }, { q: 0.56, k: 1 },
  { q: 0.65, k: 2 }, { q: 0.75, k: 2 }, { q: 0.84, k: 3 }, { q: 0.92, k: 3 }, { q: 1, k: -1, yaw: TAU },
];
const DET_STOP = [0.32, 0.51, 0.7, 0.88];

/** Posizione di un elemento rispetto a un antenato posizionato, senza le trasformazioni in corso. */
function relBox(el, anc) {
  let x = 0, y = 0, n = el;
  while (n && n !== anc) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}
const secOf = (el) => ({ top: el.getBoundingClientRect().top + window.scrollY, h: el.offsetHeight });
/** Dove sta sullo schermo il bordo alto di un palco fisso (sticky) alto quanto la finestra. */
const pinTop = (s, y) => (y < s.top ? s.top - y : y <= s.top + s.h - L.H ? 0 : s.top + s.h - L.H - y);
const prog = (s, y) => clamp((y - s.top) / Math.max(1, s.h - L.H));

function measure() {
  const W = stage.clientWidth, H = stage.clientHeight;
  const mob = W < 760;
  L.W = W; L.H = H; L.mob = mob;
  L.d = mob ? Math.min(W * 0.148, H * 0.085) : clamp(W * 0.062, 72, 112);            // diametro ruota nella fila
  L.s0 = L.d / 0.5;                                              // px per metro nella fila
  L.S = mob ? W * 0.62 : clamp(W * 0.27, 300, 520);             // passo tra le bici
  L.yg = mob ? H * 0.645 : H * 0.745;                           // linea di terra
  L.pw = mob ? W * 0.6 : clamp(W * 0.235, 290, 400);            // pannello: scheda
  L.pTop = mob ? H * 0.275 : H * 0.19;
  L.ph = H - L.pTop + 40;
  L.sel = mob ? 1.5 : 1.62;                                      // scala della bici scelta
  L.pad = mob ? 20 : 28;
  L.cw = mob ? W : W * 0.5;                                      // pannello: mezza pagina
  L.ch = mob ? H * 0.53 : H;
  L.hw = BLEN * L.s0; L.hh = 1.02 * L.s0;
  els.forEach((o) => {
    o.panel.style.width = L.pw + 'px'; o.panel.style.height = L.ph + 'px';
    o.hit.style.width = L.hw + 'px'; o.hit.style.height = L.hh + 'px';
    o.c.sx = o.c.sy = 0;
    o.head.style.setProperty('--hw', (o.it.cfg && !mob ? Math.max(L.pw - L.pad * 2, 300) : L.pw - L.pad * 2) + 'px');
  });
  const cfgBikeW = mob ? Math.min(W * 0.96, H * 0.36 * BLEN) : Math.min(W * 0.44, H * 0.62 * 1.4939);
  L.cfgS = cfgBikeW / BLEN;
  L.cfgCx = mob ? W * 0.5 : W * 0.31;
  L.cfgYg = mob ? H * 0.47 : H * 0.78;
  L.extra = (L.sel - 1) * L.hw * 0.34;
  L.tb = { x: stTitle.offsetLeft, y: stTitle.offsetTop, w: stTitle.offsetWidth, h: stTitle.offsetHeight };
  const y0 = window.scrollY;
  L.heroTop = heroSec.getBoundingClientRect().top + y0;
  L.heroH = heroSec.offsetHeight;
  L.per = (L.heroH * 0.9) / (N - 1);                             // scroll per passare da una bici alla successiva
  L.cfgTop = cfgSec.getBoundingClientRect().top + y0;
  L.cfgH = cfgSec.offsetHeight;
  L.showEnd = showroom.getBoundingClientRect().bottom + y0 - H;
  SEC.show = secOf(showroom); SEC.fold = secOf(foldSec); SEC.porta = secOf(carrySec); SEC.det = secOf(detSec); SEC.end = secOf(endSec);

  // si piega
  const fr = relBox(foldRig, foldPin);
  F.box = fr;
  F.s = Math.min(fr.w * (mob ? 1.0 : 0.9), fr.h * (mob ? 0.7 : 0.66) * BLEN) / BLEN;
  F.x = fr.x + fr.w * 0.5; F.gy = fr.y + fr.h * (mob ? 0.64 : 0.74);
  F.fw = FOLD_LEN * F.s; F.fh = FOLD_H * F.s;
  F.sw = F.fw * 1.34; F.sh = F.fh * 1.3;
  foldSheet.style.width = F.sw + 'px'; foldSheet.style.height = F.sh + 'px';
  dimW.style.width = F.fw + 'px'; dimH.style.height = F.fh + 'px';

  // dove la porti: un appoggio per il titolo e uno per ogni scena
  const CX = [0.5, 0.53, 0.468], BY = [0.096, 0.092, 0.242], BW = [0.29, 0.28, 0.245];
  PO.a = [{ x: mob ? W * 0.5 : W * 0.7, y: H * (mob ? 0.84 : 0.8), s: Math.min(W * (mob ? 0.6 : 0.3), H * 0.5) / FOLD_LEN }];
  bands.forEach((b, j) => {
    const r = relBox(b.scene, carryPin);
    PO.a.push({ x: r.x + r.w * CX[j], y: r.y + r.h * (1 - BY[j]), s: (r.w * BW[j]) / FOLD_LEN });
  });

  // dettagli
  D.x = W / 2; D.gy = H * (mob ? 0.62 : 0.8);
  D.s = Math.min(W * (mob ? 0.9 : 0.5), 900, H * 0.54 * BLEN) / BLEN;
  const wb = relBox(detWordB, detWordB.offsetParent);
  D.wb = { x: wb.x + wb.w / 2, y: wb.y + wb.h / 2 };

  // finale: tre corsie
  const lw = mob ? [W * 0.38, W * 0.5, W * 0.7] : [clamp(W * 0.17, 150, 300), clamp(W * 0.23, 190, 400), clamp(W * 0.33, 250, 580)];
  E.road = endRoad.getBoundingClientRect().top + y0;
  [[46, 0.62, 10], [78, 0.12, 2], [128, 0.34, -14]].forEach(([speed, x, dy], i) => {
    const l = E.lanes[i] || (E.lanes[i] = { x, hop: 0, roll: 0 });
    l.speed = speed; l.w = lw[i]; l.dy = dy;
  });

  // linea di caricamento nella nav: parte dopo il logo e finisce sul pallino rosso del carrello
  const lr = navLogo.getBoundingClientRect(), dot = $('.nav__cartDot').getBoundingClientRect(), cr = navCart.getBoundingClientRect();
  const l0 = lr.right + 24, l1 = (dot.width ? dot.left : cr.left + 14) + 5;
  navLine.style.left = l0 + 'px'; navLine.style.width = Math.max(40, l1 - l0) + 'px';
  L.dotX = l1;
  L.lgx = lr.left + lr.width * 0.5; L.lgy = lr.top + lr.height * 0.5;   // centro del logo: è bianco solo finché il pannello blu ci sta sotto

  if (B) B.resize(window.innerWidth, glCanvasH());
}
const glCanvas = $('#gl');
const glCanvasH = () => glCanvas.clientHeight || window.innerHeight;

function scrollToY(y, dur = 0.9) {
  if (lenis) lenis.scrollTo(y, { duration: dur, easing: (t) => 1 - Math.pow(1 - t, 3), force: true });
  else window.scrollTo({ top: y, behavior: reducedMotion ? 'auto' : 'smooth' });
}
const itemY = (i) => L.heroTop + L.per * clamp(i, 0, N - 1);
const goTo = (i) => scrollToY(itemY(i));
const goConfig = () => scrollToY(L.cfgTop + (L.cfgH - L.H) * 0.62, 1.4);

/* ───────────────────────── pose ───────────────────────── */
const PKEYS = ['x', 'y', 's', 'yaw', 'tilt', 'roll', 'lift', 'sq', 'cx', 'f1', 'f2', 'f3', 'steer', 'z'];
const pose = (o) => ({ vis: true, x: 0, y: 0, s: 100, yaw: 0, tilt: 0.14, roll: 0, lift: 0, sq: 1, cx: 0, f1: 0, f2: 0, f3: 0, steer: 0, z: 0, ...o });
const HIDE = { vis: false };
function mix(a, b, t) {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const o = { vis: true };
  for (const k of PKEYS) o[k] = lerp(a[k], b[k], t);
  return o;
}

/* ───────────────────────── 1+2. carosello e configuratore ───────────────────────── */
function loaderPose(oy) {
  const { W, H, mob } = L;
  const p = S.p;
  const f3 = 1 - ease(span(p, 0.04, 0.34)), f2 = 1 - ease(span(p, 0.36, 0.66)), f1 = 1 - ease(span(p, 0.68, 0.99));
  const base = Math.min(W * (mob ? 0.84 : 0.5), H * 0.7);
  return pose({
    x: W / 2, y: H * (mob ? 0.6 : 0.66) + oy, s: base / lerp(BLEN, 1.02, f1), yaw: 0.55 + (1 - p) * TAU * 1.25, tilt: 0.27,
    f1, f2, f3, cx: FOLD_CX * f1, lift: S.drop,
  });
}

function stageFrame(p, y) {
  const { W, H, mob } = L;
  const oy = pinTop(SEC.show, y);
  if (oy <= -H) {                                                // palco fuori vista: niente lavoro
    for (const o of els) o.pose = HIDE;
    if (S.navMode !== 'bar') { S.navMode = 'bar'; nav.classList.add('nav--bar'); nav.classList.remove('nav--light'); }
    return;
  }
  S.pos = clamp((y - L.heroTop) / L.per, 0, N - 1);
  S.c = clamp((y - L.cfgTop) / (L.cfgH - H));
  const e = ease(span(S.c, 0.03, 0.42));
  const u = span(S.c, 0.36, 0.5);
  S.e = e;
  const px = p.sx, py = p.sy;

  for (const o of els) {
    const { i } = o;
    const rel = i - S.pos, dist = Math.abs(rel), sgn = Math.sign(rel);
    const w = ease(clamp(1 - dist * 1.2));
    let cx = W / 2 + rel * L.S + sgn * Math.min(1, dist) * L.extra;
    const em = i > 0 && i < K ? ease(clamp(S.row * 1.25 - (i - 1) * 0.25)) : 1;   // uscita da dietro la Lampo
    if (i > 0) cx = i < K ? lerp(W / 2 + L.pw * 0.5, cx, em) : cx + (1 - S.row) * W * 0.95;   // si staccano dal bordo della scheda
    const isK = i === K;
    if (!isK && e > 0) cx += (sgn || -1) * e * W * 0.9;
    const ee = isK ? e : 0;
    const full = isK ? e : i === 0 ? S.cover : 0;                // quanto il pannello è "aperto": mezza pagina (K) o tutto schermo (apertura)

    const vis = cx > -W * 0.4 && cx < W * 1.4 && (i === 0 || i === K || em > 0.015);
    if (vis !== o.c.vis) { o.c.vis = vis; o.el.style.visibility = vis ? '' : 'hidden'; o.hit.tabIndex = vis ? 0 : -1; o.add.tabIndex = vis ? 0 : -1; }
    if (!vis) { o.pose = HIDE; continue; }
    const z = w > 0.5 ? 2 : 1;
    if (z !== o.c.z) { o.c.z = z; o.el.style.zIndex = z; }

    // bici: posa nello spazio dello schermo
    const s = lerp(L.s0 * (1 + (L.sel - 1) * w), L.cfgS, ee);
    const bx = lerp(cx, L.cfgCx, ee) + px * (mob ? 10 : 18) * w;
    const gy = lerp(L.yg, L.cfgYg, ee) - w * (mob ? 5 : 9) + py * 7 * w;
    const rowYaw = 0.44 - 0.2 * w + rel * TAU + px * 0.32 * w + (i > 0 ? (1 - (i < K ? em : S.row)) * TAU * (0.75 + 0.25 * i) : 0);
    const cfgYaw = 0.5 + S.c * TAU * 0.75 + U.cfg.yaw;
    // piega: mentre esce (Corte, Scatto) o quando la si tocca nel carosello; i tre gesti uno dopo l'altro
    const fold = Math.max(1 - em, o.fold);
    const f1 = ease(span(fold, 0.45, 1)), f2 = ease(span(fold, 0.2, 0.62)), f3 = ease(span(fold, 0, 0.34));
    let ps = pose({ x: bx, y: gy + oy, s: s * lerp(0.82, 1, em), yaw: lerp(rowYaw, cfgYaw, ee), tilt: lerp(0.13 + 0.05 * w, 0.2, ee), steer: px * 0.3 * w * (1 - ee), z: w * 30, f1, f2, f3, cx: FOLD_CX * f1 });
    if (i === 0) {
      if (S.intro < 1) ps = mix(loaderPose(oy), ps, S.intro);
      ps.x += S.runX; ps.roll = S.dip; ps.vis = S.shown;
    }
    o.pose = ps;
    o.hit.style.transform = `translate3d(${(bx - L.hw / 2).toFixed(1)}px,${(gy - L.hh).toFixed(1)}px,0) scale(${(s / L.s0).toFixed(3)})`;

    // pannello: FLIP, solo transform. L'interno è contro-scalato così il contenuto non si deforma.
    const X0 = cx - L.pw / 2 - px * 7 * w, Y0 = L.pTop + (1 - w) * (L.ph + 12) - py * 4 * w;
    const TW = isK ? L.cw : W, TH = isK ? L.ch : H + 2;
    const X = lerp(X0, 0, full), Y = lerp(Y0, 0, full), PW = lerp(L.pw, TW, full), PH = lerp(L.ph, TH, full);
    if (i === 0) { S.p0X = X; S.p0Y = Y; }
    if (i === 0 && !S.done) {
      const t = L.tb, cl = `inset(${Math.max(0, Y - t.y).toFixed(1)}px ${Math.max(0, t.x + t.w - X - PW).toFixed(1)}px ${Math.max(0, t.y + t.h - Y - PH).toFixed(1)}px ${Math.max(0, X - t.x).toFixed(1)}px)`;
      if (cl !== S.clip) { S.clip = cl; stTitleW.style.clipPath = cl; }
    }
    const sx = PW / L.pw, sy = PH / L.ph;
    o.panel.style.transform = `translate3d(${X.toFixed(1)}px,${Y.toFixed(1)}px,0) scale(${sx.toFixed(4)},${sy.toFixed(4)})`;
    if (sx !== o.c.sx || sy !== o.c.sy) {
      o.c.sx = sx; o.c.sy = sy;
      o.inner.style.transform = `scale(${(1 / sx).toFixed(5)},${(1 / sy).toFixed(5)})`;
      const rad = lerp(mob ? 22 : 28, mob && isK ? 22 : 0, full);
      o.panel.style.borderRadius = `${(rad / sx).toFixed(2)}px / ${(rad / sy).toFixed(2)}px`;
    }
    o.mark.style.transform = `translate3d(${(PW / 2 - px * 20 * w).toFixed(1)}px,${(lerp(L.ph * 0.36, PH * 0.47, full) - py * 10 * w).toFixed(1)}px,0) translate(-50%,-50%)`;
    if (isK && S.flood > 0) {
      const need = Math.hypot(PW / 2, PH) * 2 / 100;
      o.flood.style.transform = `translate3d(${(PW / 2).toFixed(1)}px,${PH.toFixed(1)}px,0) scale(${(need * S.flood).toFixed(3)})`;
    }
    // testi sul pannello
    const headY = Y + lerp(L.pad, mob ? 72 : 104, ee);
    o.head.style.transform = `translate3d(${(X + lerp(L.pad, padPx(), ee)).toFixed(1)}px,${headY.toFixed(1)}px,0)`;
    o.head.style.opacity = S.ui.toFixed(3);
    const fo = span(w, 0.55, 1) * (1 - span(ee, 0, 0.35)) * S.ui;
    o.foot.style.transform = `translate3d(${(X + L.pad).toFixed(1)}px,${(Math.min(Y + PH, H) - L.pad - 52).toFixed(1)}px,0)`;
    o.foot.style.opacity = fo.toFixed(3);
    const inert = fo < 0.5;
    if (inert !== o.c.inert) { o.c.inert = inert; o.foot.inert = inert; }
  }

  // titolo, comandi, configuratore
  stTitle.style.transform = `translate3d(${(-px * 8).toFixed(1)}px,${(-py * 5 - e * 40).toFixed(1)}px,0)`;
  stTitle.style.opacity = (1 - span(e, 0, 0.4)).toFixed(3);
  if (!S.done) stTitleW.style.transform = stTitle.style.transform;
  hud.style.opacity = ((1 - span(e, 0, 0.3)) * S.ui).toFixed(3);
  if (u !== S.u) {
    S.u = u;
    cfgKids.forEach((k, j) => {
      const t = ease(span(u, j * 0.09, j * 0.09 + 0.46));
      k.style.opacity = t.toFixed(3);
      k.style.transform = `translate3d(${((1 - t) * 46).toFixed(1)}px,0,0)`;
    });
    cfgEl.inert = u < 0.9;
    hud.inert = u > 0.1;
    cfgSpin.style.opacity = u.toFixed(3);
  }
  const idx = Math.round(S.pos);
  if (idx !== S.lastIdx) {
    S.lastIdx = idx;
    $('#countNow').textContent = String(idx + 1).padStart(2, '0');
    $('#prev').disabled = idx === 0;
  }
  const mode = y > L.showEnd - 40 ? 'bar' : e > 0.55 || (S.cover > 0 && S.p0X < L.lgx && S.p0Y < L.lgy) ? 'light' : '';
  if (mode !== S.navMode) { S.navMode = mode; nav.classList.toggle('nav--bar', mode === 'bar'); nav.classList.toggle('nav--light', mode === 'light'); }
}
function padPx() { return clamp(L.W * 0.034, 20, 56); }

/* ───────────────────────── 3. si piega ───────────────────────── */
const fold = { step: -1 };
function foldPose(q, oy, p) {
  const f1 = ease(span(q, 0.08, 0.4)), f2 = ease(span(q, 0.4, 0.6)), f3 = ease(span(q, 0.6, 0.76));
  const settle = ease(span(q, 0.7, 0.84));
  // la bici oscilla tra i due tre quarti passando sempre dal profilo, mai di taglio: gesto 1 da davanti a dietro,
  // gesto 2 di nuovo verso davanti (il manubrio che scende si legge di tre quarti), gesto 3 e scheda di profilo
  const turn = lerp(0.95, -0.6, ease(span(q, 0.02, 0.38))) + 1.15 * ease(span(q, 0.38, 0.62)) - 0.55 * ease(span(q, 0.62, 0.84));
  return pose({
    x: F.x + p.sx * 14, y: oy + F.gy + p.sy * 6, s: F.s, yaw: turn + U.fold.yaw, tilt: lerp(0.4, 0.17, settle),
    f1, f2, f3, cx: FOLD_CX * f1,
  });
}
function foldFrame(p, y) {
  const oy = pinTop(SEC.fold, y);
  if (oy >= L.H || oy <= -L.H) return;
  const q = prog(SEC.fold, y);
  const px = p.sx, py = p.sy;
  const lift = ease(span(q, 0.74, 0.9));
  // il foglio con la griglia: steso a terra, poi si alza in piedi dietro la bici piegata
  foldSheet.style.opacity = span(q, 0.62, 0.74).toFixed(3);
  const bx = F.box.x, by = F.box.y;
  foldSheet.style.transform = `translate3d(${(F.x - bx - F.sw / 2 - px * 10).toFixed(1)}px,${(F.gy - by - F.sh + 6).toFixed(1)}px,0) rotateX(${lerp(84, 0, lift).toFixed(2)}deg) rotateY(${(px * 5 * lift).toFixed(2)}deg)`;
  const dw = ease(span(q, 0.84, 0.93)), dh = ease(span(q, 0.87, 0.96)), dd = ease(span(q, 0.9, 0.99));
  const pxl = F.x - bx - F.fw / 2 + px * 20, pyl = py * 10;
  dimW.style.transform = `translate3d(${pxl.toFixed(1)}px,${(F.gy - by + 26 + pyl).toFixed(1)}px,0)`;
  dimW.firstElementChild.style.transform = `scaleX(${dw.toFixed(3)})`;
  dimW.style.opacity = span(dw, 0, 0.3).toFixed(2);
  dimH.style.transform = `translate3d(${(pxl + F.fw + 22).toFixed(1)}px,${(F.gy - by - F.fh + pyl).toFixed(1)}px,0)`;
  dimH.firstElementChild.style.transform = `scaleY(${dh.toFixed(3)})`;
  dimH.style.opacity = span(dh, 0, 0.3).toFixed(2);
  dimD.style.transform = `translate3d(${(F.x - bx - F.sw / 2 + 14 + px * 30).toFixed(1)}px,${(F.gy - by - F.sh + 18 + (1 - dd) * 20 + py * 14).toFixed(1)}px,0)`;
  dimD.style.opacity = dd.toFixed(2);
  const step = q < 0.2 ? 0 : q < 0.6 ? 1 : 2;
  if (step !== fold.step) { fold.step = step; foldSteps.forEach((li, i) => li.classList.toggle('is-on', i === step)); }
}

/* ───────────────────────── 4. dove la porti ───────────────────────── */
const porta = { idx: -1 };
const portaIdx = (q) => ease(span(q, 0.12, 0.26)) + ease(span(q, 0.42, 0.56)) + ease(span(q, 0.7, 0.84));
function portaPose(q, oy, p) {
  const idx = portaIdx(q), i0 = Math.min(2, Math.floor(idx)), f = idx - i0;
  const a = PO.a[i0], b = PO.a[i0 + 1];
  const hop = Math.sin(Math.PI * f);
  return pose({
    x: lerp(a.x, b.x, f) + p.sx * 10, y: oy + lerp(a.y, b.y, f), s: lerp(a.s, b.s, f), yaw: 0.6 + idx * TAU + U.porta.yaw, tilt: 0.2,
    lift: hop * 0.55, roll: Math.sin(TAU * f) * 0.14, sq: 1 - 0.07 * Math.sin(Math.PI * span(f, 0.86, 1)) - 0.07 * Math.sin(Math.PI * span(f, 0, 0.14)) * (idx > 0.01 ? 1 : 0),
    f1: 1, f2: 1, f3: 1, cx: FOLD_CX,
  });
}
function portaFrame(p, y) {
  const oy = pinTop(SEC.porta, y);
  if (oy >= L.H || oy <= -L.H) return;
  const { W, H } = L;
  const q = prog(SEC.porta, y);
  const idx = portaIdx(q);
  if (Math.abs(idx - porta.idx) < 0.0005 && !p.active) return;
  porta.idx = idx;
  const hw = 1 - span(idx, 0.05, 0.5);
  carryHead.style.opacity = hw.toFixed(3);
  carryHead.style.transform = `translate3d(0,${(-(1 - hw) * 60).toFixed(1)}px,0)`;
  carryHead.inert = hw < 0.5;
  bands.forEach((b, j) => {
    const n = j + 1, a = PO.a[n];
    // il colore della scena si allarga da sotto la bici fino a diventare il fondo
    const fl = ease(span(idx, n - 0.72, n - 0.12));
    const need = (Math.hypot(Math.max(a.x, W - a.x), Math.max(a.y, H - a.y)) * 2) / 100 + 0.2;
    floods[j].style.transform = `translate3d(${(a.x - 50).toFixed(1)}px,${(a.y - 50).toFixed(1)}px,0) scale(${(need * fl).toFixed(3)})`;
    const d = idx - n;                                            // < 0 deve ancora arrivare, > 0 è passata
    const wgt = n === 3 ? span(d, -0.5, -0.08) : span(d, -0.5, -0.08) * (1 - span(d, 0.2, 0.55));
    const key = Math.round(wgt * 200) + Math.round(d * 400) * 1000;
    if (key === b.c) return;
    b.c = key;
    b.el.style.opacity = wgt.toFixed(3);
    b.el.style.visibility = wgt > 0.001 ? 'visible' : 'hidden';
    b.el.inert = wgt < 0.5;
    b.txt.style.transform = `translate3d(0,${((d < 0 ? 1 - wgt : -(1 - wgt)) * 70).toFixed(1)}px,0)`;
    b.scene.style.transform = `translate3d(0,${((d < 0 ? 1 - wgt : 0) * 40).toFixed(1)}px,0) scale(${lerp(0.9, 1, wgt).toFixed(4)})`;
    if (b.far) b.far.style.transform = `translate3d(${(clamp(d, -1, 1) * -46).toFixed(1)}px,0,0)`;
    if (b.lid) b.lid.style.transform = `rotate(${lerp(-84, 14, ease(span(d, -0.3, 0.12))).toFixed(2)}deg)`;
  });
}

/* ───────────────────────── 5. dettagli ───────────────────────── */
const det = { focus: -2, k: -1, fw: 0, a: null };
function detState(q) {
  let i = 0;
  while (i < DET_KN.length - 2 && q > DET_KN[i + 1].q) i++;
  const a = DET_KN[i], b = DET_KN[i + 1];
  const t = ease(span(q, a.q, b.q));
  const yawOf = (kn) => (kn.k < 0 ? kn.yaw : TAU + SPOTS[kn.k].yaw);
  return { a: a.k, b: b.k, t, yaw: lerp(yawOf(a), yawOf(b), t) };
}
function detPose(q, oy, p) {
  const st = detState(q);
  return pose({ x: D.x + p.sx * 10, y: oy + D.gy, s: D.s, yaw: st.yaw + U.det.yaw, tilt: 0.15, steer: p.sx * 0.22 });
}
const camBase = () => ({ x: 0, y: 0, z: B.S.D, tx: 0, ty: 0, tz: 0 });
const _cam = [{}, {}];
function camOf(k, slot) {
  if (k < 0 || !B.is3d) return camBase();
  const sp = SPOTS[k], a = A.k.anchor(sp.name);
  const n = Math.hypot(...sp.dir), dist = B.S.D * sp.dist * (L.mob ? 1.2 : 1);
  const o = _cam[slot];
  o.tx = a.x; o.ty = a.y; o.tz = a.z;
  o.x = a.x + (sp.dir[0] / n) * dist; o.y = a.y + (sp.dir[1] / n) * dist; o.z = a.z + (sp.dir[2] / n) * dist;
  return o;
}
function wordPlane(el, c, z) {
  // la parola sta su un piano a profondità z: quando la camera si muove scala e scorre come farebbe davvero
  const D0 = B.S.D, k = (D0 - z) / D0;
  const X = (c.x - L.W / 2) * k, Y = (B.S.H / 2 - c.y) * k;
  const p0 = B.project(X, Y, z), p1 = B.project(X + 100 * k, Y, z);
  const sc = Math.hypot(p1.x - p0.x, p1.y - p0.y) / 100;
  el.style.transform = `translate3d(${(p0.x - c.x).toFixed(1)}px,${(p0.y - c.y).toFixed(1)}px,0) scale(${sc.toFixed(4)})`;
}
function detFrame(p, y) {
  const oy = pinTop(SEC.det, y);
  const on = oy < L.H && oy > -L.H;
  if (!on) { if (det.on) { det.on = false; Object.assign(B.cam, camBase()); } return; }
  det.on = true;
  const q = prog(SEC.det, y);
  const st = detState(q);
  // camera: dolly vero tra la vista intera e i quattro punti
  const ca = camOf(st.a, 0), cb = camOf(st.b, 1), c = B.cam;
  for (const k of ['x', 'y', 'z', 'tx', 'ty', 'tz']) c[k] = lerp(ca[k], cb[k], st.t);
  c.x += p.sx * 16; c.y -= p.sy * 10;
  const focus = st.t > 0.5 ? st.b : st.a;
  const fw = st.a >= 0 && st.b >= 0 ? 1 : st.a >= 0 ? 1 - st.t : st.b >= 0 ? st.t : 0;   // quanto siamo "vicini"
  if (B.is3d) wordPlane(detWordB, D.wb, -0.8 * D.s);
  detWordB.style.opacity = (1 - 0.45 * fw).toFixed(3);
  // i punti stanno solo su parti che si vedono: sul lato destro (quello verso di noi) quando la bici lo mostra
  const face = B.is3d ? span(Math.cos(st.yaw + U.det.yaw), 0.2, 0.6) : 1;
  SPOTS.forEach((sp, i) => {
    const s = A.k.screen(sp.name);
    spots[i].style.transform = `translate3d(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px,0)`;
    const o = sp.name === 'sella' ? 1 : face;
    if (Math.abs(o - (spots[i]._o ?? -1)) > 0.01) { spots[i]._o = o; spots[i].style.opacity = o.toFixed(2); spots[i].style.visibility = o < 0.05 ? 'hidden' : ''; }
  });
  if (Math.abs(fw - det.fw) > 0.004 || focus !== det.focus) {
    det.fw = fw;
    const so = B.is3d ? 1 - span(fw, 0.05, 0.5) : 1;
    $('#detSpots').style.opacity = so.toFixed(3);
    $('#detSpots').inert = so < 0.5;
    detHead.style.opacity = (1 - span(fw, 0, 0.5)).toFixed(3);
    detHead.style.transform = `translate3d(0,${(-fw * 40).toFixed(1)}px,0)`;
    detHint.style.opacity = (1 - span(fw, 0, 0.3)).toFixed(3);
    detOut.style.opacity = span(fw, 0.6, 1).toFixed(3);
    detOut.inert = fw < 0.8;
  }
  if (focus !== det.focus) {
    det.focus = focus;
    notes.forEach((n, i) => n.classList.toggle('is-on', i === focus));
    spots.forEach((n, i) => n.classList.toggle('is-on', i === focus));
  }
}

/* ───────────────────────── 6. finale ───────────────────────── */
let endOn = false, boostV = 0;
function endFrame(dt, y) {
  const top = SEC.end.top - y;
  endOn = top < L.H * 1.05;
  if (!endOn) return null;
  const W = L.W;
  const v = lenis ? Math.abs(lenis.velocity || 0) : 0;
  boostV = lerp(boostV, Math.min(3, v * 0.06), 0.1);
  const q = clamp((L.H - top) / L.H);
  const vw = W / 100;
  endL1.style.transform = `translate3d(${(lerp(-16, 0, ease(q)) * vw).toFixed(1)}px,0,0)`;
  endL2.style.transform = `translate3d(${(lerp(18, 0, ease(q)) * vw).toFixed(1)}px,0,0)`;
  return E.lanes.map((l, i) => {
    if (!reducedMotion) l.x += (l.speed * (1 + boostV) * dt) / (W + l.w);
    if (l.x > 1) l.x -= 1;
    return pose({ x: l.x * (W + l.w) - l.w / 2, y: E.road - y + l.dy, s: l.w / BLEN, yaw: 0.24, tilt: 0.13, lift: l.hop, roll: l.roll, z: (i - 1) * 40 });
  });
}
const endL1 = $('[data-end="1"]'), endL2 = $('[data-end="2"]');

/* ───────────────────────── regia: un fotogramma ───────────────────────── */
let lastT = 0;
function frame(p, t) {
  const dt = Math.min(0.05, Math.max(0, t - lastT)); lastT = t;
  loadTick(dt);
  // inerzia delle rotazioni date dall'utente
  for (const k in U) {
    const u = U[k];
    if (!u.hold && Math.abs(u.v) > 0.002) { u.yaw += u.v * dt; u.v *= Math.pow(0.04, dt); } else if (!u.hold) u.v = 0;
  }
  if (S.u >= 0.9 && !U.cfg.hold && !reducedMotion && performance.now() - U.cfg.t > 2600) U.cfg.yaw += dt * 0.32;   // a riposo gira piano da sola

  const y = window.scrollY;
  stageFrame(p, y);
  if (!B) return;
  foldFrame(p, y); portaFrame(p, y);

  // K: la stessa bici attraversa quattro scene. Dove due scene si toccano, la posa è la miscela delle due.
  const H = L.H;
  let k = els[K].pose;
  const tF = 1 - clamp(pinTop(SEC.fold, y) / H), tP = 1 - clamp(pinTop(SEC.porta, y) / H), tD = 1 - clamp(pinTop(SEC.det, y) / H);
  if (tF > 0) {
    const fp = foldPose(prog(SEC.fold, y), pinTop(SEC.fold, y), p);
    k = k.vis ? mix(k, fp, ease(tF)) : fp;
    if (tF < 1) k.lift += Math.sin(Math.PI * tF) * 0.18;
  }
  if (tP > 0) {
    k = mix(k, portaPose(prog(SEC.porta, y), pinTop(SEC.porta, y), p), ease(tP));
    if (tP < 1) k.lift += Math.sin(Math.PI * tP) * 0.3;
  }
  if (tD > 0) {
    k = mix(k, detPose(prog(SEC.det, y), pinTop(SEC.det, y), p), ease(tD));
    if (tD < 1) k.lift += Math.sin(Math.PI * tD) * 0.25;
    const tE = 1 - clamp((SEC.end.top - y) / H);                  // verso il finale: parte e esce a destra
    if (tE > 0) { const r = tE * tE; k.x += r * (L.W * 0.62 + k.s); k.yaw = lerp(k.yaw, Math.round(k.yaw / TAU) * TAU + 0.2, span(tE, 0, 0.25)); k.roll = -0.12 * Math.sin(Math.PI * span(tE, 0, 0.3)); }
    if (k.x - k.s > L.W || k.y < -k.s * 0.2) k = HIDE;
  }
  A.k.apply(k);

  const lanes = endFrame(dt, y);
  if (lanes) { A.b.apply(lanes[0]); A.c.apply(lanes[1]); A.a.apply(lanes[2]); }
  else { A.a.apply(els[0].pose); A.b.apply(els[1].pose); A.c.apply(els[2].pose); }

  detFrame(p, y);

  // si ridisegna solo se qualcosa è cambiato
  let sum = B.cam.x + B.cam.y * 3 + B.cam.z * 7 + B.cam.tx * 11 + B.cam.ty * 13;
  for (const id of ['a', 'b', 'c', 'k']) {
    const a = A[id], ps = a.last;
    if (!ps || !ps.vis) continue;
    sum += ps.x * 1.3 + ps.y * 2.1 + ps.s * 3.7 + ps.yaw * 51 + ps.tilt * 17 + ps.roll * 19 + ps.lift * 23 + ps.f1 * 29 + ps.f2 * 31 + ps.f3 * 37 + ps.steer * 41 + ps.sq * 43 + a.spin * 5;
  }
  if (sum !== S.sum || performance.now() < S.dirty) { S.sum = sum; B.render(); }
}

/* ───────────────────────── ritagli (senza WebGL) ───────────────────────── */
function createSprites(holder) {
  const SS = { W: 1, H: 1, D: 1 };
  const cam = { x: 0, y: 0, z: 1, tx: 0, ty: 0, tz: 0 };
  const FR = { lato: { k: 1, ar: 1.4939 }, mezza: { k: 0.85, ar: 1.3721 }, piegata: { k: 0.87, ar: 1.1304 } };
  const AN = { sella: [0.27, 0.1], cerniera: [0.5, 0.47], carter: [0.4, 0.74], ruota: [0.85, 0.76], centro: [0.5, 0.5] };
  function addActor(variant) {
    const img = new Image();
    img.className = 'spr'; img.alt = ''; img.draggable = false; img.decoding = 'async';
    holder.append(img);
    const item = ITEMS.find((i) => i.variant === variant);
    let cur = '', lp = null;
    const a = {
      vis: false, spin: 0, last: null,
      apply(p) {
        a.vis = !!p.vis;
        img.style.visibility = a.vis ? 'visible' : 'hidden';
        if (!a.vis) return;
        lp = p;
        const fo = (p.f1 + p.f2 + p.f3) / 3;
        const st = variant !== 'lampo' || fo < 0.3 ? 'lato' : fo < 0.72 ? 'mezza' : 'piegata';
        if (st !== cur) { cur = st; img.src = M + (variant === 'lampo' ? `lampo-${st}.webp` : item.img); }
        const ar = st === 'lato' ? item.ar : FR[st].ar;
        const hgt = (BLEN * p.s / 1.4939) * FR[st].k, wid = hgt * ar;
        a.box = { x: p.x - wid / 2, y: p.y - hgt - p.lift * p.s, w: wid, h: hgt };
        img.style.width = '100px';
        img.style.transform = `translate3d(${(p.x - 50).toFixed(1)}px,${(p.y - p.lift * p.s - 100 / ar).toFixed(1)}px,0) rotate(${(-p.roll * 57.3).toFixed(2)}deg) scale(${(wid / 100).toFixed(4)})`;
      },
      anchor() { return { x: 0, y: 0, z: 0 }; },
      screen(name) { const b = a.box || { x: 0, y: 0, w: 0, h: 0 }, f = AN[name]; return { x: b.x + b.w * f[0], y: b.y + b.h * f[1] }; },
      setColor(hex, dur, id) { img.dataset.tint = id; },
      setWheels() {}, setBar() {},
    };
    return a;
  }
  return { is3d: false, S: SS, cam, addActor, resize(W, H) { SS.W = W; SS.H = H; SS.D = H * 1.87; cam.z = SS.D; }, render() {}, project: (x, y) => ({ x: x + SS.W / 2, y: SS.H / 2 - y }), warm() {} };
}

/* ───────────────────────── trascinamento ───────────────────────── */
// Nel carosello il trascinamento sposta lo scroll (una sola fonte di verità) e al rilascio prosegue per inerzia
// fino alla bici più vicina. Nelle altre scene lo stesso gesto fa girare la bici, che continua per inerzia.
const drag = { on: false, moved: false, x0: 0, y0: 0, lx: 0, lt: 0, v: 0, id: 0 };
stage.addEventListener('pointerdown', (ev) => {
  if (ev.button > 0 || !S.done) return;
  if (ev.target.closest('.cfg, .rbtn, .it__add')) return;
  if (S.c > 0.02) return;
  Object.assign(drag, { on: true, moved: false, x0: ev.clientX, y0: window.scrollY, lx: ev.clientX, lt: performance.now(), v: 0, id: ev.pointerId });
});
window.addEventListener('pointermove', (ev) => {
  if (!drag.on || ev.pointerId !== drag.id) return;
  const dx = ev.clientX - drag.x0;
  if (!drag.moved && Math.abs(dx) > 6) { drag.moved = true; stage.classList.add('is-grab'); try { stage.setPointerCapture(drag.id); } catch (_) { /* puntatore già rilasciato */ } }
  if (!drag.moved) return;
  const now = performance.now();
  const dt = Math.max(1, now - drag.lt);
  drag.v = lerp(drag.v, (ev.clientX - drag.lx) / dt, 0.5); drag.lx = ev.clientX; drag.lt = now;
  const y = clamp(drag.y0 - dx * (L.per / L.S), L.heroTop, itemY(N - 1));
  if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo(0, y);
}, { passive: true });
function endDrag(ev) {
  if (!drag.on || (ev && ev.pointerId !== drag.id)) return;
  drag.on = false;
  stage.classList.remove('is-grab');
  if (!drag.moved) return;
  if (performance.now() - drag.lt > 90) drag.v = 0;
  const proj = window.scrollY - drag.v * 260 * (L.per / L.S);     // inerzia: dove arriverebbe con la velocità del rilascio
  goTo(Math.round((proj - L.heroTop) / L.per));
  setTimeout(() => { drag.moved = false; }, 0);
}
window.addEventListener('pointerup', endDrag);
window.addEventListener('pointercancel', endDrag);

function spinDrag(el, st, when = () => true) {
  const d = { on: false, moved: false, x0: 0, lx: 0, lt: 0, id: 0 };
  el.addEventListener('pointerdown', (ev) => {
    if (ev.button > 0 || !when(ev) || ev.target.closest('button, a, .cfg')) return;
    Object.assign(d, { on: true, moved: false, x0: ev.clientX, lx: ev.clientX, lt: performance.now(), id: ev.pointerId });
    st.v = 0; st.hold = true; st.t = performance.now();
  });
  window.addEventListener('pointermove', (ev) => {
    if (!d.on || ev.pointerId !== d.id) return;
    if (!d.moved && Math.abs(ev.clientX - d.x0) > 6) { d.moved = true; el.classList.add('is-grab'); try { el.setPointerCapture(d.id); } catch (_) { /* puntatore già rilasciato */ } }
    if (!d.moved) return;
    const now = performance.now(), dt = Math.max(1, now - d.lt), k = L.mob ? 0.012 : 0.008;
    const dy = -(ev.clientX - d.lx) * k;
    st.yaw += dy; st.v = lerp(st.v, (dy / dt) * 1000, 0.5);
    d.lx = ev.clientX; d.lt = now; st.t = now;
  }, { passive: true });
  const end = (ev) => {
    if (!d.on || ev.pointerId !== d.id) return;
    d.on = false; st.hold = false; st.t = performance.now();
    el.classList.remove('is-grab');
    if (performance.now() - d.lt > 90) st.v = 0;
    st.v = clamp(st.v, -14, 14);
  };
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
}
spinDrag(stage, U.cfg, (ev) => S.u >= 0.9 && !(L.mob ? ev.clientY > L.ch + 30 : ev.clientX > L.cw + 60));
spinDrag(foldRig, U.fold);
spinDrag(carryPin, U.porta);
spinDrag(detFront, U.det);

/* ───────────────────────── azioni ───────────────────────── */
let cart = 0;
function addToCart(btn) {
  cart++;
  $('#cartCount').textContent = cart;
  if (!reducedMotion) gsap.fromTo('.nav__cart', { y: -8 }, { y: 0, duration: 0.6, ease: 'elastic.out(1,.45)' });
  if (btn) { btn.classList.add('is-added'); clearTimeout(btn._t); btn._t = setTimeout(() => btn.classList.remove('is-added'), 1800); }
}
els.forEach((o) => {
  o.hit.addEventListener('click', () => {
    if (drag.moved) return;
    if (S.c > 0.02) return;
    if (Math.round(S.pos) !== o.i) goTo(o.i); else if (o.it.cfg) goConfig(); else foldItem(o);
  });
  if (!o.it.cfg && finePointer && !reducedMotion) {
    // al passaggio del mouse la bici scelta accenna la piega (la sella scende un poco): invita al clic
    o.hit.addEventListener('pointerenter', () => { if (Math.round(S.pos) === o.i && !o.folded && S.done) gsap.to(o, { fold: 0.16, duration: 0.5, ease: 'power3.out', overwrite: true }); });
    o.hit.addEventListener('pointerleave', () => { if (!o.folded) gsap.to(o, { fold: 0, duration: 0.6, ease: 'power3.out', overwrite: true }); });
  }
  o.add.addEventListener('click', () => { if (o.it.cfg) goConfig(); else addToCart(o.add); });
});
/** Clic (o tocco) sulla bici scelta nel carosello: si piega nei tre gesti; un altro clic la riapre. */
function foldItem(o) {
  o.folded = !o.folded;
  o.hit.setAttribute('aria-label', `${o.it.name}: ${o.folded ? 'riaprila' : 'piegala'}`);
  gsap.to(o, { fold: o.folded ? 1 : 0, duration: reducedMotion ? 0 : 1.5, ease: 'power2.inOut', overwrite: true });
}
$('#prev').addEventListener('click', () => goTo(Math.round(S.pos) - 1));
$('#next').addEventListener('click', () => { const i = Math.round(S.pos); if (i >= K) goConfig(); else goTo(i + 1); });
$('#cfgBack').addEventListener('click', () => goTo(K));
$$('[data-goto="config"]').forEach((a) => a.addEventListener('click', (ev) => { ev.preventDefault(); ev.stopImmediatePropagation(); goConfig(); }, true));
stage.addEventListener('keydown', (ev) => {
  if (S.u >= 0.9) {
    if (ev.target.closest('.cfg')) return;
    if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') { U.cfg.t = performance.now(); gsap.to(U.cfg, { yaw: U.cfg.yaw + (ev.key === 'ArrowRight' ? -1 : 1) * (TAU / 8), duration: 0.5, ease: 'power3.out' }); }
    return;
  }
  if (ev.key === 'ArrowRight') goTo(Math.round(S.pos) + 1);
  if (ev.key === 'ArrowLeft') goTo(Math.round(S.pos) - 1);
});
const detY = (q) => SEC.det.top + (SEC.det.h - L.H) * q;
spots.forEach((b, i) => b.addEventListener('click', () => scrollToY(detY(DET_STOP[i]), 1.3)));
detOut.addEventListener('click', () => scrollToY(detY(0.1), 1.2));
endSec.addEventListener('pointerdown', (ev) => {                  // un tocco nel finale: la bici più vicina salta
  if (ev.target.closest('a, button') || reducedMotion || !E.lanes.length) return;
  let best = null, bd = 1e9;
  E.lanes.forEach((l) => { const d = Math.abs(l.x * (L.W + l.w) - l.w / 2 - ev.clientX); if (d < bd) { bd = d; best = l; } });
  if (!best || gsap.isTweening(best)) return;
  gsap.timeline().to(best, { hop: 0.42, roll: 0.3, duration: 0.3, ease: 'power2.out' }).to(best, { hop: 0, roll: 0, duration: 0.5, ease: 'bounce.out' });
});

/* ───────────────────────── configuratore ───────────────────────── */
const kEl = els[K];
const detail = $('#detail');
function total() { return ITEMS[K].price + COLORS[choice.color].add + WHEELS[choice.wheel].add + BARS[choice.bar].add; }
function refreshTotal() {
  const t = euro(total());
  $('#cfgTotal').textContent = t;
  $('.it__price b', kEl.foot).textContent = t;
}
function showDetail(kind, o, animate = true) {
  const fill = () => {
    $('#detailArt').innerHTML = kind === 'wheel' ? wheelSVG(o.id) : barSVG(o.id);
    $('#detailName').textContent = (kind === 'wheel' ? 'Ruote ' : 'Manubrio ') + o.name.toLowerCase();
    $('#detailDesc').textContent = o.desc;
    $('#detailPrice').textContent = o.add ? `+ ${euro(o.add)}` : 'Incluso';
  };
  if (!animate || reducedMotion) { fill(); return; }
  gsap.timeline()
    .to(detail, { rotationX: -88, duration: 0.18, ease: 'power2.in', transformPerspective: 700 })
    .add(fill)
    .to(detail, { rotationX: 0, duration: 0.5, ease: 'back.out(1.8)' })
    .fromTo('#detailArt', { rotation: kind === 'wheel' ? -160 : -14, scale: 0.7 }, { rotation: 0, scale: 1, duration: 0.8, ease: 'power3.out' }, '<');
}
function buildOpts(rootEl, list, kind) {
  list.forEach((o, i) => {
    const b = h('button', 'opt' + (kind === 'color' ? ' opt--color' : kind === 'bar' ? ' opt--bar' : ''), kind === 'wheel' ? wheelSVG(o.id) : kind === 'bar' ? barSVG(o.id) : '');
    b.setAttribute('aria-label', o.name + (o.add ? `, più ${o.add} euro` : ''));
    b.setAttribute('aria-pressed', String(i === choice[kind]));
    if (kind !== 'color') b.dataset.hover = '';
    if (kind === 'color') b.style.setProperty('--sw', o.hex);
    b.addEventListener('click', () => {
      if (choice[kind] === i) return;
      choice[kind] = i;
      $$('.opt', rootEl).forEach((x, j) => x.setAttribute('aria-pressed', String(j === i)));
      S.dirty = performance.now() + 1600;
      U.cfg.t = performance.now();
      if (kind === 'color') { $('#lblTelaio').textContent = o.name; setColor(o); }
      if (kind === 'wheel') { $('#lblRuote').textContent = o.name; showDetail('wheel', o); $('#noteWheel').textContent = o.note; if (A.k) A.k.setWheels(o.id, !reducedMotion); }
      if (kind === 'bar') { $('#lblManubrio').textContent = o.name; showDetail('bar', o); if (A.k) A.k.setBar(o.id, !reducedMotion); }
      refreshTotal();
    });
    rootEl.append(b);
  });
}
function setColor(o) {
  if (A.k) A.k.setColor(o.hex, reducedMotion ? 0 : 0.7, o.id);
  // il colore nuovo allaga il pannello dal basso (un cerchio che scala), poi diventa il fondo
  kEl.flood.style.backgroundColor = o.panel;
  gsap.killTweensOf(S, 'flood');
  if (reducedMotion) { kEl.panel.style.backgroundColor = o.panel; return; }
  S.flood = 0.001;
  gsap.to(S, { flood: 1, duration: 0.7, ease: 'power2.out', onComplete: () => { kEl.panel.style.backgroundColor = o.panel; S.flood = 0; kEl.flood.style.transform = 'scale(0)'; } });
  gsap.to(U.cfg, { yaw: U.cfg.yaw - TAU, duration: 1.1, ease: 'power3.inOut' });   // la bici fa un giro mentre cambia vernice
}
buildOpts($('#optTelaio'), COLORS, 'color');
buildOpts($('#optRuote'), WHEELS, 'wheel');
buildOpts($('#optManubrio'), BARS, 'bar');
$('#lblTelaio').textContent = COLORS[0].name;
showDetail('wheel', WHEELS[0], false);
refreshTotal();
$('#cfgAdd').addEventListener('click', (ev) => {
  addToCart(null);
  const sp = $('span', ev.currentTarget);
  sp.textContent = 'Aggiunta';
  clearTimeout(sp._t); sp._t = setTimeout(() => { sp.textContent = 'Aggiungi'; }, 1800);
});

/* ───────────────────────── micro-interazioni ───────────────────────── */
function microUI() {
  const cur = customCursor();
  if (cur) {
    cur.innerHTML = '<i></i>';
    window.addEventListener('pointermove', () => cur.classList.add('is-live'), { once: true, passive: true });
    // stato "trascina" solo dove c'è la bici: sopra titoli, note e testi il cursore resta un punto e non li copre
    let dz = false;
    const texts = $$('h1, h2, .kicker, .note, .fold__steps, .band__txt, .carry__head, .end__cta, .it__head, .st__hud');
    const overText = (x, y) => texts.some((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && x > r.left - 16 && x < r.right + 16 && y > r.top - 16 && y < r.bottom + 16 && getComputedStyle(el).opacity !== '0'; });
    document.addEventListener('pointerover', (e) => {
      const t = e.target.closest ? e.target : null;
      const dragZone = t && t.closest('[data-drag], .stage') && !t.closest('a, button, .cfg');
      dz = !!dragZone && (t.closest('[data-drag]') ? true : S.u >= 0.9 || S.c < 0.02);
      cur.classList.toggle('is-drag', dz && !overText(e.clientX, e.clientY));
    });
    window.addEventListener('pointermove', (e) => { if (dz) cur.classList.toggle('is-drag', !overText(e.clientX, e.clientY)); }, { passive: true });
    window.addEventListener('pointerdown', () => cur.classList.add('is-down'));
    window.addEventListener('pointerup', () => cur.classList.remove('is-down'));
  }
  if (finePointer && !reducedMotion) {
    // pulsanti magnetici: seguono il puntatore di qualche pixel e tornano con un rimbalzo
    $$('.btn, .rbtn, .it__add, .spot, .nav__cart').forEach((el) => {
      const xTo = gsap.quickTo(el, 'x', { duration: 0.35, ease: 'power3' }), yTo = gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power3' });
      el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * 0.28); yTo((e.clientY - r.top - r.height / 2) * 0.28); });
      el.addEventListener('pointerleave', () => { gsap.to(el, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1,.4)', overwrite: true }); });
    });
  }
  if (!reducedMotion) {
    // i titoli si inclinano con la velocità dello scroll
    const heads = $$('.fold__h2, .carry__head h2, .det__head h2, .band__txt h3');
    const sk = heads.map((el) => gsap.quickTo(el, 'skewX', { duration: 0.5, ease: 'power3' }));
    gsap.ticker.add(() => { const v = lenis ? clamp((lenis.velocity || 0) * -0.12, -7, 7) : 0; for (const f of sk) f(v); });
  }
}

/* ───────────────────────── apertura ───────────────────────── */
// Il loader è fatto dei pezzi della pagina, e ognuno diventa il suo pezzo della pagina:
//  · fondo blu             -> pannello della Lampo (si stringe fino a diventare la scheda)
//  · bici che si apre      -> la stessa bici, stessa istanza, nella scheda
//  · contatore 00-100      -> numero «01» della scheda (rulla: il 100 sale, l'01 arriva da sotto)
//  · linea rossa nella nav -> si ritira nel pallino del carrello; i link della nav salgono dietro di lei
//  · titolo bianco         -> titolo della hero (resta fermo, diventa blu notte quando il blu si ritira)
//  · «Salta l'apertura»    -> sale via e lascia il posto a suggerimento e frecce del carosello
//  · Corte e Scatto        -> escono piegate da dietro la Lampo e si aprono andando al loro posto
const lines = $$('.st__h1 .ln > span');
let tl = null, t0 = performance.now();
const add = (w) => { S.real = Math.min(1, S.real + w); };
function revealLine(k) {
  if (S.lastLine >= k) return;
  S.lastLine = k;
  const ln = lines.filter((_, j) => j % 2 === k - 1);             // la riga del titolo e della sua copia bianca
  if (reducedMotion) { gsap.set(ln, { yPercent: 0 }); return; }
  gsap.to(ln, { yPercent: 0, duration: 0.9, ease: 'power4.out' });
}
function loadTick(dt) {
  if (S.done) return;
  if (!S.outro) {
    const elapsed = (performance.now() - t0) / 1000;
    if (elapsed > 6 && S.real < 1) forceReady();
    const cap = reducedMotion ? 4 : 1 / 1.55;
    S.p = Math.min(S.real, S.p + dt * cap);
    const n = Math.round(S.p * 100);
    if (n !== S.lastN) { S.lastN = n; markC.textContent = String(n).padStart(2, '0'); }
    navLineFill.style.transform = `scaleX(${S.p.toFixed(4)})`;
    if (S.p > 0.18) revealLine(1);
    if (S.p > 0.52) revealLine(2);
    if (S.p >= 1 && B) startOutro();
  }
  // il contatore rulla nel numero della scheda
  markC.style.transform = `translate(-50%,${(-S.mark * 55).toFixed(2)}%)`;
  markC.style.opacity = (1 - S.mark).toFixed(3);
  markN.style.transform = `translate3d(0,${((1 - S.mark) * 55).toFixed(2)}%,0)`;
  markN.style.opacity = S.mark.toFixed(3);
  ld.style.transform = `translate3d(0,${(S.ldOut * -46).toFixed(1)}px,0)`;
  ld.style.opacity = (1 - S.ldOut).toFixed(3);
}
function forceReady() {
  if (!B) useSprites();
  S.real = 1;
}
/** Uscita della nav: la linea rossa si ritira nel pallino del carrello, i link salgono quando lei passa, il carrello si apre. */
function navOut(t, at) {
  const W = L.W;
  t.set(navLineFill, { transformOrigin: '100% 50%' }, at)
    .to(navLineFill, { scaleX: 0.004, duration: 0.75, ease: 'power3.inOut' }, at);
  const l0 = parseFloat(navLine.style.left) || 0, lw = parseFloat(navLine.style.width) || W;
  navLinks.forEach((sp) => {
    const r = sp.parentElement.getBoundingClientRect();
    const k = clamp((r.left + r.width / 2 - l0) / lw);
    t.to(sp, { yPercent: 0, duration: 0.6, ease: 'power3.out' }, at + 0.06 + k * 0.62);
  });
  const ox = (L.dotX || 0) - navCart.getBoundingClientRect().left;
  t.set(navCart, { opacity: 1, scaleX: 0.2, scaleY: 0.24, transformOrigin: `${ox.toFixed(0)}px 50%` }, at + 0.72)
    .to(navCart, { scaleX: 1, scaleY: 1, duration: 0.6, ease: 'back.out(2.2)' }, at + 0.72)
    .set(navLine, { visibility: 'hidden' }, at + 0.8);
}
function startOutro() {
  if (S.outro) return;
  S.outro = true;
  const W = L.W;
  revealLine(1); revealLine(2);
  if (reducedMotion) {
    Object.assign(S, { cover: 0, intro: 1, row: 1, ui: 1, mark: 1, ldOut: 1 });
    finish();
    return;
  }
  tl = gsap.timeline({ onComplete: finish });
  tl.to(S, { runX: -W * 0.05, duration: 0.4, ease: 'power2.out' }, 0)                 // anticipo: arretra
    .to(S, { ldOut: 1, duration: 0.45, ease: 'power2.in' }, 0.05)
    .to(S, { cover: 0, duration: 1.05, ease: 'expo.inOut' }, 0.32)                     // colpo: il fondo diventa il pannello
    .to(S, { intro: 1, duration: 1.0, ease: 'power3.inOut' }, 0.36)
    .to(S, { mark: 1, duration: 0.55, ease: 'power3.inOut' }, 0.55)                    // 100 -> 01
    .to(S, { runX: W * 0.045, duration: 0.6, ease: 'power3.in' }, 0.4)                 // scatto in avanti
    .to(S, { runX: 0, duration: 1.0, ease: 'elastic.out(1,.6)' }, 1.0)                 // frena e si assesta
    .to(S, { dip: -0.1, duration: 0.16, ease: 'power2.out' }, 1.0)
    .to(S, { dip: 0, duration: 0.8, ease: 'elastic.out(1,.38)' }, 1.16)
    .to(S, { row: 1, duration: 1.9, ease: 'power2.out' }, 1.0)                         // Corte e Scatto escono da dietro la Lampo
    .add(() => root.classList.add('is-in'), 1.4)
    .to(S, { ui: 1, duration: 0.7, ease: 'power2.out' }, 1.35)
    .fromTo(hud, { y: 46 }, { y: 0, duration: 0.7, ease: 'power3.out' }, 1.3);         // dove c'era «Salta l'apertura»
  navOut(tl, 0.5);
}
function finish() {
  if (S.done) return;
  S.done = true;
  S.mark = 1; S.ldOut = 1;
  markC.style.opacity = 0; markN.style.opacity = 1; markN.style.transform = 'none'; ld.style.opacity = 0;
  ld.inert = true;
  gsap.set(lines, { yPercent: 0 });
  gsap.set(navLinks, { yPercent: 0 }); gsap.set(navCart, { opacity: 1, scale: 1 }); navLine.style.visibility = 'hidden';
  gsap.set(hud, { y: 0 });
  stTitleW.style.display = 'none';
  root.classList.add('is-in', 'is-ready');
  root.classList.remove('is-loading');
  if (lenis) lenis.start();
  measure();
  ScrollTrigger.refresh();
}
function skipIntro() {
  if (S.done) return;
  if (!B) useSprites();
  S.real = 1; S.p = 1; S.drop = 0; S.shown = true;
  gsap.killTweensOf(S, 'drop');
  startOutro();
  if (tl) tl.progress(1);
}
$('#ldSkip').addEventListener('click', skipIntro);
window.addEventListener('keydown', (ev) => { if (!S.done && (ev.key === 'Escape' || ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); skipIntro(); } });

function showFirst() {
  S.shown = true;
  if (reducedMotion) { S.drop = 0; return; }
  gsap.to(S, { drop: 0, duration: 0.95, ease: 'bounce.out' });
}
const raf = () => new Promise((r) => requestAnimationFrame(() => r()));
function webglOK() {
  if (/[?&]nowebgl\b/.test(location.search)) return false;
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (_) { return false; }
}
function useSprites() {
  if (B) return;
  root.classList.add('no-webgl');
  B = createSprites($('#sprites'));
  B.resize(window.innerWidth, window.innerHeight);
  A.a = B.addActor('lampo'); A.b = B.addActor('corte'); A.c = B.addActor('scatto'); A.k = B.addActor('lampo');
  wrapActors();
  A.k.setColor(COLORS[0].hex, 0, COLORS[0].id);
  showFirst();
}
function wrapActors() {
  for (const id in A) { const a = A[id], ap = a.apply; a.apply = (ps) => { a.last = ps; ap(ps); }; }
}
async function load() {
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => add(0.1)); else add(0.1);
  if (!webglOK()) {
    useSprites();
    const imgs = ['lampo-lato.webp', 'lampo-mezza.webp', 'lampo-piegata.webp', 'corte-lato.webp', 'scatto-lato.webp'];
    await Promise.all(imgs.map((s) => new Promise((r) => { const i = new Image(); i.onload = i.onerror = () => { add(0.9 / imgs.length); r(); }; i.src = M + s; })));
    return;
  }
  try {
    const mod = await import('./gl.js');
    add(0.25);
    if (B) return;                                               // nel frattempo è scattato il tempo massimo: restano i ritagli
    const gl = mod.createGL(glCanvas, { mobile: L.mob });
    gl.resize(window.innerWidth, glCanvasH());
    A.a = gl.addActor('lampo');
    add(0.15);
    // ingombro reale da piegata: da qui vengono le quote e il centro di rotazione del pacco
    A.a.bike.setFold(1, 1, 1);
    const bb = A.a.bike.bounds();
    FOLD_LEN = bb.max.x - bb.min.x; FOLD_H = bb.max.y; FOLD_D = bb.max.z - bb.min.z; FOLD_CX = -(bb.max.x + bb.min.x) / 2;
    A.a.bike.setFold(0, 0, 0);
    const cm = (v) => Math.round(v * 100);
    $('#dimW').textContent = `${cm(FOLD_LEN)} cm`; $('#dimH').textContent = `${cm(FOLD_H)} cm`; $('#dimD').textContent = `${cm(FOLD_D)} cm di spessore`;
    $('#dimSr').textContent = `Piegata misura ${cm(FOLD_LEN)} per ${cm(FOLD_H)} per ${cm(FOLD_D)} centimetri.`;
    B = gl;
    wrapActors();
    measure();
    showFirst();
    await raf();
    A.b = gl.addActor('corte'); wrapOne('b'); add(0.1); await raf();
    A.c = gl.addActor('scatto'); wrapOne('c'); add(0.1); await raf();
    A.k = gl.addActor('lampo', { color: COLORS[0].hex }); wrapOne('k'); add(0.1); await raf();
    await gl.warm();
    add(0.25);
  } catch (err) {
    console.warn('PIEGA: 3D non disponibile, uso i ritagli.', err);
    if (!B || B.is3d) { B = null; for (const k in A) delete A[k]; useSprites(); }
    S.real = 1;
  }
}
function wrapOne(id) { const a = A[id], ap = a.apply; a.apply = (ps) => { a.last = ps; ap(ps); }; }

/* ───────────────────────── avvio ───────────────────────── */
function start() {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);
  root.classList.add('is-loading');
  lenis = smoothScroll();
  if (lenis) lenis.stop();
  measure();
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('is-boot')));
  let rz, lw = window.innerWidth, lh = window.innerHeight;
  window.addEventListener('resize', () => {
    // su telefono la barra dell'indirizzo cambia solo l'altezza: non vale un ricalcolo (e un salto del canvas)
    if (L.mob && window.innerWidth === lw && Math.abs(window.innerHeight - lh) < 140) return;
    lw = window.innerWidth; lh = window.innerHeight;
    clearTimeout(rz); rz = setTimeout(() => { measure(); S.u = -1; porta.idx = -1; bands.forEach((b) => { b.c = -1; }); }, 120);
  });
  ScrollTrigger.addEventListener('refresh', () => { measure(); });
  if (!reducedMotion) gsap.set(lines, { yPercent: 110 });
  gsap.set(navLinks, { yPercent: 115 });

  const safe = (p, t) => {
    if (!B) { loadTick(0.016); stageFrame(p, window.scrollY); return; }
    if (!A.k) { loadTick(Math.min(0.05, t - lastT)); lastT = t; stageFrame(p, window.scrollY); A.a.apply(els[0].pose); B.render(); return; }
    frame(p, t);
  };
  pointer.onFrame(safe);
  autoReveal();
  microUI();
  load();
}
start();
