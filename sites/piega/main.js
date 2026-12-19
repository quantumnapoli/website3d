// PIEGA — carosello di bici pieghevoli: il modello al centro si stacca dal foglio su un pannello pieno,
// il pannello si allarga (FLIP con transform) fino a diventare configuratore. Niente WebGL: solo piani e ritagli.
import {
  gsap, ScrollTrigger, smoothScroll, createPointer, depthLayers, autoReveal, progress, preload, boot, customCursor,
  clamp, lerp, span, ease, reducedMotion,
} from './_shared/engine/flat/index.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const h = (tag, cls, html) => { const el = document.createElement(tag); if (cls) el.className = cls; if (html != null) el.innerHTML = html; return el; };
const euro = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + '\u00a0€';
const M = 'media/';

/* ───────────────────────── dati (di fantasia) ───────────────────────── */
// viste della Lampo in ordine di rotazione; k = altezza rispetto alla vista laterale
const VIEWS = [
  { src: 'lampo-34p.webp', k: 0.98 },
  { src: 'lampo-lato.webp', k: 1 },
  { src: 'lampo-34a.webp', k: 0.98 },
  { src: 'lampo-fronte.webp', k: 1.02 },
];
const SIDE = 1; // indice della vista laterale
const VW = [0.788, 1, 0.767, 0.295]; // larghezza di ogni vista rispetto a quella laterale
// wf = diametro ruota / larghezza del ritaglio: serve a dare a tutte le bici la stessa altezza di ruota
const ITEMS = [
  { name: 'Lampo', tag: 'Trave unica, ruote piene', price: 1290, mark: '01', wf: 0.298, ar: 1.4939, src: 'lampo-lato.webp', alt: 'Lampo, pieghevole gialla con telaio a trave unica' },
  { name: 'Corte', tag: 'Scavalco basso, portapacchi', price: 990, mark: '02', wf: 0.315, ar: 1.4836, src: 'corte-lato.webp', alt: 'Corte, pieghevole color panna con scavalco basso e sella in cuoio' },
  { name: 'Scatto', tag: 'Telaio teso, cambio a sette', price: 1490, mark: '03', wf: 0.3, ar: 1.5182, src: 'scatto-lato.webp', alt: 'Scatto, pieghevole verde menta con telaio a triangolo' },
  { name: 'Lampo su misura', tag: 'Scegli colore, ruote, manubrio', price: 1290, mark: '04', wf: 0.298, ar: 1.4939, views: VIEWS, cfg: true, alt: 'Lampo su misura, la pieghevole da configurare' },
];
const K = ITEMS.length - 1; // l'ultimo è quello che diventa configuratore
const N = ITEMS.length;

const COLORS = [
  { id: 'corallo', name: 'Corallo', hex: '#ee5d4d', panel: '#123c48', add: 50 },
  { id: 'sole', name: 'Sole', hex: '#f6b90f', panel: '#1d2452', add: 0 },
  { id: 'menta', name: 'Menta', hex: '#8fd0b0', panel: '#3a2060', add: 50 },
  { id: 'cielo', name: 'Cielo', hex: '#8cc3ee', panel: '#5b1b30', add: 50 },
];
const WHEELS = [
  { id: 'razze5', name: 'Cinque razze', desc: 'In lega, piene. Di serie.', add: 0 },
  { id: 'raggi', name: 'A raggi', desc: 'Leggere, per chi fa salite.', add: 60 },
  { id: 'razze3', name: 'Tre razze', desc: 'Rigide e facili da pulire.', add: 120 },
  { id: 'lenti', name: 'Lenticolari', desc: 'Disco pieno. Fanno scena.', add: 180 },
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
const hud = $('#hud');

function viewsHTML(it, shadow) {
  const list = it.views || [{ src: it.src, k: 1 }];
  return list.map((v, i) => {
    const main = it.views ? i === SIDE : true;
    const alt = !shadow && main ? it.alt : '';
    return `<img src="${M}${v.src}" alt="${alt}" ${alt ? '' : 'aria-hidden="true"'} style="height:${v.k * 100}%" class="${main ? 'is-on' : ''}" draggable="false" decoding="async">`;
  }).join('');
}

const els = ITEMS.map((it, i) => {
  const el = h('div', 'it');
  const panel = h('div', 'it__panel');
  const inner = h('div', 'it__inner');
  const flood = h('div', 'it__flood');
  const mark = h('div', 'it__mark', it.mark);
  mark.setAttribute('aria-hidden', 'true');
  const shadow = h('div', 'it__shadow views', viewsHTML(it, true));
  shadow.setAttribute('aria-hidden', 'true');
  inner.append(flood, mark, shadow);
  panel.append(inner);
  const bike = h('div', 'it__bike views', viewsHTML(it, false));
  const hit = h('button', 'it__hit');
  hit.setAttribute('aria-label', it.cfg ? `${it.name}: apri il configuratore` : `Mostra ${it.name}`);
  hit.dataset.hover = '';
  bike.append(hit);
  const head = h('div', 'it__head', `<p class="it__name">${it.name}</p><p class="it__tag">${it.tag}</p>`);
  const foot = h('div', 'it__foot', `<p class="it__price"><span>${it.cfg ? 'da' : 'prezzo'}</span><b>${euro(it.price)}</b></p>`);
  const add = h('button', 'it__add', it.cfg ? IC_SLIDERS : IC_PLUS + IC_OK);
  add.setAttribute('aria-label', it.cfg ? 'Configura la Lampo' : `Aggiungi ${it.name} al carrello`);
  foot.append(add);
  el.append(panel, bike, head, foot);
  itemsRoot.append(el);
  if (it.cfg) { bike.dataset.tint = COLORS[0].id; panel.style.backgroundColor = COLORS[0].panel; }
  return {
    it, i, el, panel, inner, flood, mark, shadow, bike, hit, head, foot, add,
    bImgs: $$('img', bike), sImgs: $$('img', shadow),
    c: { vis: true, z: 0, sx: 1, sy: 1, rad: -1, on: '', inert: false },
  };
});

/* ───────────────────────── misure ───────────────────────── */
const L = {};
function measure() {
  const W = stage.clientWidth, H = stage.clientHeight;
  const mob = W < 760;
  L.W = W; L.H = H; L.mob = mob;
  L.d = mob ? W * 0.148 : clamp(W * 0.062, 72, 112);            // diametro ruota nella fila
  L.S = mob ? W * 0.62 : clamp(W * 0.27, 300, 520);             // passo tra le bici
  L.yg = mob ? H * 0.645 : H * 0.745;                           // linea di terra
  L.pw = mob ? W * 0.6 : clamp(W * 0.235, 290, 400);            // pannello: scheda
  L.pTop = mob ? H * 0.275 : H * 0.19;
  L.ph = H - L.pTop + 40;
  L.sel = mob ? 1.5 : 1.62;                                      // scala della bici scelta
  L.pad = mob ? 20 : 28;
  L.cw = mob ? W : W * 0.5;                                      // pannello: mezza pagina
  L.ch = mob ? H * 0.53 : H;
  els.forEach((o) => {
    o.bw = L.d / o.it.wf; o.bh = o.bw / o.it.ar;
    for (const n of [o.bike, o.shadow]) { n.style.width = o.bw + 'px'; n.style.height = o.bh + 'px'; }
    o.panel.style.width = L.pw + 'px'; o.panel.style.height = L.ph + 'px';
    o.c.sx = o.c.sy = 0; o.c.rad = -1;
    o.head.style.setProperty('--hw', (o.it.cfg && !mob ? Math.max(L.pw - L.pad * 2, 300) : L.pw - L.pad * 2) + 'px');
  });
  const k = els[K];
  const cfgBikeW = mob ? Math.min(W * 1.02, H * 0.34 * 1.4939) : Math.min(W * 0.47, H * 0.62 * 1.4939);
  L.cfgBikeW = cfgBikeW;
  L.cfgScale = cfgBikeW / k.bw;
  L.cfgCx = mob ? W * 0.5 : W * 0.375;
  L.cfgYg = mob ? H * 0.575 : H * 0.78;
  L.extra = (L.sel - 1) * els[0].bw * 0.34;
  const y0 = window.scrollY;
  L.heroTop = heroSec.getBoundingClientRect().top + y0;
  L.heroH = heroSec.offsetHeight;
  L.per = (L.heroH * 0.9) / (N - 1);                             // scroll per passare da una bici alla successiva
  L.cfgTop = cfgSec.getBoundingClientRect().top + y0;
  L.cfgH = cfgSec.offsetHeight;
  L.showEnd = showroom.getBoundingClientRect().bottom + y0 - H;
}

/* ───────────────────────── stato ───────────────────────── */
const S = { pos: 0, c: 0, e: 0, u: -1, intro: reducedMotion ? 1 : 0, rise: reducedMotion ? 1 : 0, userA: 0, flood: 0, floodColor: '', lastIdx: -1, navMode: '' };
let lenis = null;
const pointer = createPointer({ smooth: 0.09 });

function scrollToY(y, dur = 0.9) {
  if (lenis) lenis.scrollTo(y, { duration: dur, easing: (t) => 1 - Math.pow(1 - t, 3), force: true });
  else window.scrollTo({ top: y, behavior: reducedMotion ? 'auto' : 'smooth' });
}
const itemY = (i) => L.heroTop + L.per * clamp(i, 0, N - 1);
const goTo = (i) => scrollToY(itemY(i));
const goConfig = () => scrollToY(L.cfgTop + (L.cfgH - L.H) * 0.62, 1.4);

function setViews(imgs, a, cacheKey, o) {
  // a = indice di vista continuo. La vista più vicina è piena, quella in arrivo entra in dissolvenza breve.
  const idx = clamp(Math.round(a), 0, imgs.length - 1);
  const f = a - idx;
  const nb = clamp(idx + Math.sign(f), 0, imgs.length - 1);
  const ghost = nb === idx ? 0 : span(Math.abs(f), 0.36, 0.5);
  const key = idx + ':' + nb + ':' + ghost.toFixed(2);
  if (o.c[cacheKey] === key) return;
  o.c[cacheKey] = key;
  imgs.forEach((img, i) => { img.style.opacity = i === idx ? 1 : i === nb ? ghost : 0; });
}

function render(p) {
  const { W, H, mob } = L;
  const y = window.scrollY;
  if (y > L.showEnd + H * 1.1) {                                 // palco fuori vista: niente lavoro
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
    let w = ease(clamp(1 - dist * 1.2));
    if (i === 0) w *= S.rise;
    let cx = W / 2 + rel * L.S + sgn * Math.min(1, dist) * L.extra;
    if (i > 0) cx += (1 - S.intro) * W * 0.7;
    const isK = i === K;
    if (!isK && e > 0) cx += (sgn || -1) * e * W * 0.9;
    const ee = isK ? e : 0;

    const vis = cx > -W * 0.4 && cx < W * 1.4;
    if (vis !== o.c.vis) { o.c.vis = vis; o.el.style.visibility = vis ? '' : 'hidden'; o.hit.tabIndex = vis ? 0 : -1; o.add.tabIndex = vis ? 0 : -1; }
    if (!vis) continue;
    const z = w > 0.5 ? 2 : 1;
    if (z !== o.c.z) { o.c.z = z; o.el.style.zIndex = z; }

    // bici
    let sq = 1, cfgCx = L.cfgCx;
    if (o.it.views) {
      const a = clamp(lerp(SIDE, SIDE + 1, ease(span(ee, 0.3, 0.95))) + S.userA * u, -0.2, VIEWS.length - 0.8);
      setViews(o.bImgs, a, 'va', o); setViews(o.sImgs, a, 'vs', o);
      sq = 1 - 0.3 * Math.abs(a - Math.round(a));                // la bici si stringe a metà del cambio vista: sembra girare
      if (!mob) {                                                 // il bordo destro della bici resta oltre il pannello, qualunque vista
        const a0 = clamp(Math.floor(a), 0, VW.length - 2), vw = lerp(VW[a0], VW[a0 + 1], clamp(a - a0));
        cfgCx = W * 0.575 - L.cfgBikeW * vw / 2;
      }
    }
    const s = lerp(1 + (L.sel - 1) * w, L.cfgScale, ee);
    const bx = lerp(cx, cfgCx, ee) + px * (mob ? 10 : 18) * w;
    const gy = lerp(L.yg, L.cfgYg, ee) - w * (mob ? 5 : 9) + py * 7 * w;
    const ry = px * 9 * w, rx = -py * 5 * w, rz = -2.5 * ee;
    o.bike.style.transform = `translate3d(${(bx - o.bw / 2).toFixed(1)}px,${(gy - o.bh).toFixed(1)}px,0) perspective(900px) rotateY(${ry.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg) rotate(${rz.toFixed(2)}deg) scale(${(s * sq).toFixed(4)},${s.toFixed(4)})`;

    // pannello: FLIP, solo transform. L'interno è contro-scalato così contenuto e ombra non si deformano.
    const X0 = cx - L.pw / 2 - px * 7 * w, Y0 = L.pTop + (1 - w) * (L.ph + 12) - py * 4 * w;
    const X = lerp(X0, 0, ee), Y = lerp(Y0, 0, ee), PW = lerp(L.pw, L.cw, ee), PH = lerp(L.ph, L.ch, ee);
    const sx = PW / L.pw, sy = PH / L.ph;
    o.panel.style.transform = `translate3d(${X.toFixed(1)}px,${Y.toFixed(1)}px,0) scale(${sx.toFixed(4)},${sy.toFixed(4)})`;
    if (sx !== o.c.sx || sy !== o.c.sy) {
      o.c.sx = sx; o.c.sy = sy;
      o.inner.style.transform = `scale(${(1 / sx).toFixed(5)},${(1 / sy).toFixed(5)})`;
      const rad = lerp(mob ? 22 : 28, mob ? 22 : 0, ee);
      o.panel.style.borderRadius = `${(rad / sx).toFixed(2)}px / ${(rad / sy).toFixed(2)}px`;
    }
    // ombra piena della bici sul pannello: più la bici è staccata, più l'ombra si allontana
    const so = 8 + 18 * w + 14 * ee;
    const shx = bx - X + so - px * 12 * w, shy = gy - Y + so * 0.8 - py * 8 * w;
    o.shadow.style.transform = `translate3d(${(shx - o.bw / 2).toFixed(1)}px,${(shy - o.bh).toFixed(1)}px,0) rotate(${rz.toFixed(2)}deg) scale(${(s * sq).toFixed(4)},${s.toFixed(4)})`;
    o.mark.style.transform = `translate3d(${(PW / 2 - px * 20 * w).toFixed(1)}px,${(lerp(L.ph * 0.36, PH * 0.47, ee) - py * 10 * w).toFixed(1)}px,0) translate(-50%,-50%)`;
    if (isK && S.flood > 0) {
      const need = Math.hypot(PW / 2, PH) * 2 / 100;
      o.flood.style.transform = `translate3d(${(PW / 2).toFixed(1)}px,${PH.toFixed(1)}px,0) scale(${(need * S.flood).toFixed(3)})`;
    }
    // testi sul pannello
    const headY = Y + lerp(L.pad, mob ? 72 : 104, ee);
    o.head.style.transform = `translate3d(${(X + lerp(L.pad, padPx(), ee)).toFixed(1)}px,${headY.toFixed(1)}px,0)`;
    const fo = span(w, 0.55, 1) * (1 - span(ee, 0, 0.35));
    o.foot.style.transform = `translate3d(${(X + L.pad).toFixed(1)}px,${(Math.min(Y + PH, H) - L.pad - 52).toFixed(1)}px,0)`;
    o.foot.style.opacity = fo.toFixed(3);
    const inert = fo < 0.5;
    if (inert !== o.c.inert) { o.c.inert = inert; o.foot.inert = inert; }
  }

  // titolo, comandi, configuratore
  stTitle.style.transform = `translate3d(${(-px * 8).toFixed(1)}px,${(-py * 5 - e * 40).toFixed(1)}px,0)`;
  stTitle.style.opacity = (1 - span(e, 0, 0.4)).toFixed(3);
  const hudO = 1 - span(e, 0, 0.3);
  hud.style.opacity = hudO.toFixed(3);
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
  const mode = y > L.showEnd - 40 ? 'bar' : e > 0.55 ? 'light' : '';
  if (mode !== S.navMode) { S.navMode = mode; nav.classList.toggle('nav--bar', mode === 'bar'); nav.classList.toggle('nav--light', mode === 'light'); }
}
function padPx() { return clamp(L.W * 0.034, 20, 56); }

/* ───────────────────────── trascinamento ───────────────────────── */
// Nel carosello il trascinamento sposta lo scroll (una sola fonte di verità) e al rilascio prosegue per inerzia
// fino alla bici più vicina. Nel configuratore lo stesso gesto gira la bici tra le viste.
const drag = { on: false, moved: false, mode: '', x0: 0, y0: 0, a0: 0, lx: 0, lt: 0, v: 0, id: 0 };
stage.addEventListener('pointerdown', (ev) => {
  if (ev.button > 0) return;
  if (ev.target.closest('.cfg, .rbtn, .it__add')) return;
  const inCfg = S.u >= 0.9;
  if (!inCfg && S.c > 0.02) return;
  if (inCfg && (L.mob ? ev.clientY > L.ch + 30 : ev.clientX > L.cw + 60)) return;
  Object.assign(drag, { on: true, moved: false, mode: inCfg ? 'spin' : 'row', x0: ev.clientX, y0: window.scrollY, a0: S.userA, lx: ev.clientX, lt: performance.now(), v: 0, id: ev.pointerId });
  gsap.killTweensOf(S, 'userA');
});
window.addEventListener('pointermove', (ev) => {
  if (!drag.on || ev.pointerId !== drag.id) return;
  const dx = ev.clientX - drag.x0;
  if (!drag.moved && Math.abs(dx) > 6) { drag.moved = true; stage.classList.add('is-grab'); try { stage.setPointerCapture(drag.id); } catch (_) { /* puntatore già rilasciato */ } }
  if (!drag.moved) return;
  const now = performance.now();
  const dt = Math.max(1, now - drag.lt);
  drag.v = lerp(drag.v, (ev.clientX - drag.lx) / dt, 0.5); drag.lx = ev.clientX; drag.lt = now;
  if (drag.mode === 'row') {
    const y = clamp(drag.y0 - dx * (L.per / L.S), L.heroTop, itemY(N - 1));
    if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo(0, y);
  } else {
    const lo = -SIDE - 1 - 0.15, hi = VIEWS.length - 1 - (SIDE + 1) + 0.15;
    S.userA = clamp(drag.a0 - dx / (L.mob ? L.W * 0.26 : L.W * 0.1), lo, hi);
  }
}, { passive: true });
function endDrag(ev) {
  if (!drag.on || (ev && ev.pointerId !== drag.id)) return;
  drag.on = false;
  stage.classList.remove('is-grab');
  if (!drag.moved) return;
  if (performance.now() - drag.lt > 90) drag.v = 0;
  if (drag.mode === 'row') {
    const proj = window.scrollY - drag.v * 260 * (L.per / L.S);   // inerzia: dove arriverebbe con la velocità del rilascio
    goTo(Math.round((proj - L.heroTop) / L.per));
  } else {
    const target = clamp(Math.round(S.userA - drag.v * 1.4), -SIDE - 1, VIEWS.length - 1 - (SIDE + 1));
    gsap.to(S, { userA: target, duration: 0.55, ease: 'power3.out' });
  }
  setTimeout(() => { drag.moved = false; }, 0);
}
window.addEventListener('pointerup', endDrag);
window.addEventListener('pointercancel', endDrag);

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
    if (Math.round(S.pos) !== o.i) goTo(o.i); else if (o.it.cfg) goConfig();
  });
  o.add.addEventListener('click', () => { if (o.it.cfg) goConfig(); else addToCart(o.add); });
});
$('#prev').addEventListener('click', () => goTo(Math.round(S.pos) - 1));
$('#next').addEventListener('click', () => { const i = Math.round(S.pos); if (i >= K) goConfig(); else goTo(i + 1); });
$('#cfgBack').addEventListener('click', () => goTo(K));
$$('[data-goto="config"]').forEach((a) => a.addEventListener('click', (ev) => { ev.preventDefault(); ev.stopImmediatePropagation(); goConfig(); }, true));
stage.addEventListener('keydown', (ev) => {
  if (S.u >= 0.9) {
    if (ev.target.closest('.cfg')) return;
    if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') gsap.to(S, { userA: clamp(Math.round(S.userA) + (ev.key === 'ArrowRight' ? 1 : -1), -SIDE - 1, VIEWS.length - 1 - (SIDE + 1)), duration: 0.5, ease: 'power3.out' });
    return;
  }
  if (ev.key === 'ArrowRight') goTo(Math.round(S.pos) + 1);
  if (ev.key === 'ArrowLeft') goTo(Math.round(S.pos) - 1);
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
function buildOpts(root, list, kind) {
  list.forEach((o, i) => {
    const b = h('button', 'opt' + (kind === 'color' ? ' opt--color' : kind === 'bar' ? ' opt--bar' : ''), kind === 'wheel' ? wheelSVG(o.id) : kind === 'bar' ? barSVG(o.id) : '');
    b.setAttribute('aria-label', o.name + (o.add ? `, più ${o.add} euro` : ''));
    b.setAttribute('aria-pressed', String(i === choice[kind]));
    if (kind !== 'color') b.dataset.hover = '';
    if (kind === 'color') b.style.setProperty('--sw', o.hex);
    b.addEventListener('click', () => {
      if (choice[kind] === i && kind === 'color') return;
      choice[kind] = i;
      $$('.opt', root).forEach((x, j) => x.setAttribute('aria-pressed', String(j === i)));
      if (kind === 'color') { $('#lblTelaio').textContent = o.name; setColor(o); }
      if (kind === 'wheel') { $('#lblRuote').textContent = o.name; showDetail('wheel', o); }
      if (kind === 'bar') { $('#lblManubrio').textContent = o.name; showDetail('bar', o); }
      refreshTotal();
    });
    root.append(b);
  });
}
function setColor(o) {
  kEl.bike.dataset.tint = o.id;
  // il colore nuovo allaga il pannello dal basso (un cerchio che scala), poi diventa il fondo
  kEl.flood.style.backgroundColor = o.panel;
  gsap.killTweensOf(S, 'flood');
  if (reducedMotion) { kEl.panel.style.backgroundColor = o.panel; return; }
  S.flood = 0.001;
  gsap.to(S, { flood: 1, duration: 0.7, ease: 'power2.out', onComplete: () => { kEl.panel.style.backgroundColor = o.panel; S.flood = 0; kEl.flood.style.transform = 'scale(0)'; } });
  gsap.fromTo(S, { userA: S.userA - 0.35 }, { userA: Math.round(S.userA), duration: 0.7, ease: 'power3.out' });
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

/* ───────────────────────── si piega ───────────────────────── */
const fold = { p: 0, on: false, step: -1, key: '' };
const foldRig = $('#foldRig'), foldBike = $('#foldBike'), foldSheet = $('#foldSheet'), foldFloor = $('.fold__floor');
const foldImgs = $$('img', foldBike);
const foldSteps = $$('#foldSteps li');
const dimW = $('.dim--w'), dimH = $('.dim--h'), dimD = $('.dim--d');
// larghezza e altezza di ogni fotogramma rispetto alla vista laterale (stessa ruota): aperta, a metà, piegata
const FOLD = [{ k: 1, ar: 1.4939 }, { k: 0.85, ar: 1.3721 }, { k: 0.87, ar: 1.1304 }];
const F = {};
function measureFold() {
  const r = foldRig.getBoundingClientRect();
  const mob = window.innerWidth < 760;
  F.w = r.width; F.h = r.height;
  F.bw = Math.min(r.width * (mob ? 0.92 : 0.8), r.height * (mob ? 0.46 : 0.56) * 1.4939);
  F.bh = F.bw / 1.4939;
  F.gy = r.height * (mob ? 0.62 : 0.75);
  F.cx = r.width * 0.5;
  F.fw = FOLD.map((f) => F.bh * f.k * f.ar);
  F.fh = FOLD.map((f) => F.bh * f.k);
  foldBike.style.width = F.bw + 'px'; foldBike.style.height = F.bh + 'px';
  foldImgs.forEach((img, i) => { img.style.height = FOLD[i].k * 100 + '%'; });
  F.sw = F.fw[2] * 1.3; F.sh = F.fh[2] * 1.26;
  foldSheet.style.width = F.sw + 'px'; foldSheet.style.height = F.sh + 'px';
  foldFloor.style.width = F.bw + 'px';
  dimW.style.width = F.fw[2] + 'px';
  dimH.style.height = F.fh[2] + 'px';
}
function renderFold(p) {
  if (!fold.on) return;
  const q = fold.p;
  const a = ease(span(q, 0.1, 0.36)) + ease(span(q, 0.42, 0.66));     // 0 aperta, 1 a metà, 2 piegata
  const lift = ease(span(q, 0.66, 0.88));
  const idx = clamp(Math.round(a), 0, 2), f = a - idx, nb = clamp(idx + Math.sign(f), 0, 2);
  const ghost = nb === idx ? 0 : span(Math.abs(f), 0.34, 0.5);
  const key = idx + ':' + nb + ':' + ghost.toFixed(2);
  if (key !== fold.key) { fold.key = key; foldImgs.forEach((img, i) => { img.style.opacity = i === idx ? 1 : i === nb ? ghost : 0; }); }
  const i0 = Math.min(1, Math.floor(a)), t = a - i0;
  const wNow = lerp(F.fw[i0], F.fw[i0 + 1], t);
  const sq = 1 - 0.16 * Math.abs(f) * 2;
  const px = p.sx, py = p.sy;
  const x = F.cx - wNow / 2 + px * 16;
  const yb = F.gy - lift * 8 + py * 6;
  foldBike.style.transform = `translate3d(${x.toFixed(1)}px,${(yb - F.bh).toFixed(1)}px,0) scale(${sq.toFixed(4)},1)`;
  foldFloor.style.transform = `translate3d(${(F.cx - F.bw / 2 - px * 6).toFixed(1)}px,${(F.gy - 9).toFixed(1)}px,0) scale(${(wNow / F.bw * 1.08).toFixed(4)},1)`;
  // il foglio con le quote: prima è steso a terra, poi si alza in piedi dietro la bici
  const so = span(q, 0.5, 0.62);
  foldSheet.style.opacity = so.toFixed(3);
  foldSheet.style.transform = `translate3d(${(F.cx - F.sw / 2 - px * 10).toFixed(1)}px,${(F.gy - F.sh + 4).toFixed(1)}px,0) rotateX(${lerp(84, 0, lift).toFixed(2)}deg) rotateY(${(px * 5 * lift).toFixed(2)}deg)`;
  const dw = ease(span(q, 0.8, 0.92)), dh = ease(span(q, 0.84, 0.96)), dd = ease(span(q, 0.88, 0.98));
  const pxl = F.cx - F.fw[2] / 2 + px * 26, pyl = py * 12;
  dimW.style.transform = `translate3d(${pxl.toFixed(1)}px,${(F.gy + 22 + pyl).toFixed(1)}px,0)`;
  dimW.firstElementChild.style.transform = `scaleX(${dw.toFixed(3)})`;
  dimW.style.opacity = span(dw, 0, 0.3).toFixed(2);
  dimH.style.transform = `translate3d(${(pxl + F.fw[2] + 22).toFixed(1)}px,${(F.gy - F.fh[2] + pyl).toFixed(1)}px,0)`;
  dimH.firstElementChild.style.transform = `scaleY(${dh.toFixed(3)})`;
  dimH.style.opacity = span(dh, 0, 0.3).toFixed(2);
  dimD.style.transform = `translate3d(${(F.cx - F.sw / 2 + 14 + px * 30).toFixed(1)}px,${(F.gy - F.sh + 18 + (1 - dd) * 20 + py * 14).toFixed(1)}px,0)`;
  dimD.style.opacity = dd.toFixed(2);
  const step = q < 0.25 ? 0 : q < 0.56 ? 1 : 2;
  if (step !== fold.step) { fold.step = step; foldSteps.forEach((li, i) => li.classList.toggle('is-on', i === step)); }
}

/* ───────────────────────── dove la porti ───────────────────────── */
function setupBands() {
  $$('[data-band]').forEach((band) => {
    const bike = $('[data-bike]', band), far = $('[data-far]', band), lid = $('[data-lid]', band);
    const kind = band.classList.contains('band--train') ? 'train' : band.classList.contains('band--desk') ? 'desk' : 'car';
    const draw = (q) => {
      const t = ease(span(q, 0.08, 0.86));
      const b = Math.sin(Math.PI * span(q, 0.7, 1)) * 0.035;      // piccolo assestamento all'arrivo
      if (kind === 'train') bike.style.transform = `translate3d(${lerp(-24, 0, t)}%,${lerp(62, 0, t)}%,0) rotate(${lerp(-9, 0, t)}deg) scale(${(lerp(2.1, 1, t) + b).toFixed(4)})`;
      if (kind === 'desk') bike.style.transform = `translate3d(${lerp(170, 0, t)}%,${lerp(26, 0, t)}%,0) rotate(${lerp(10, 0, t)}deg) scale(${(lerp(1.8, 1, t) + b).toFixed(4)})`;
      if (kind === 'car') bike.style.transform = `translate3d(${lerp(-150, 0, t)}%,${lerp(-66, 0, t)}%,0) rotate(${lerp(-16, 0, t)}deg) scale(${(lerp(1.9, 1, t) + b).toFixed(4)})`;
      if (far) far.style.transform = `translate3d(${lerp(34, -34, q).toFixed(1)}px,0,0)`;
      if (lid) lid.style.transform = `rotate(${lerp(-84, 14, ease(span(q, 0, 0.5))).toFixed(2)}deg)`;
    };
    if (reducedMotion) { draw(1); return; }
    progress($('.band__scene', band), draw, { start: 'top 92%', end: 'center 46%' });
  });
}

/* ───────────────────────── finale ───────────────────────── */
function setupEnd() {
  const end = $('#finale');
  const l1 = $('[data-end="1"]'), l2 = $('[data-end="2"]');
  const lanes = $$('.end__lane').map((el, i) => ({ el, speed: [46, 78, 128][i], x: [0.62, 0.12, 0.34][i], w: 0 }));
  let on = false, boostV = 0;
  ScrollTrigger.create({ trigger: end, start: 'top bottom', end: 'bottom top', onToggle: (st) => { on = st.isActive; } });
  if (!reducedMotion) progress(end, (q) => {
    const vw = window.innerWidth / 100;
    l1.style.transform = `translate3d(${(lerp(-16, 0, ease(q)) * vw).toFixed(1)}px,0,0)`;
    l2.style.transform = `translate3d(${(lerp(18, 0, ease(q)) * vw).toFixed(1)}px,0,0)`;
  }, { start: 'top bottom', end: 'bottom bottom' });
  const sizes = () => lanes.forEach((l) => { l.w = l.el.offsetWidth; });
  sizes(); window.addEventListener('resize', sizes);
  let last = performance.now();
  gsap.ticker.add(() => {
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!on) return;
    const W = window.innerWidth;
    const v = lenis ? Math.abs(lenis.velocity || 0) : 0;
    boostV = lerp(boostV, Math.min(3, v * 0.06), 0.1);
    for (const l of lanes) {
      if (!l.w) l.w = l.el.offsetWidth;
      if (!reducedMotion) l.x += (l.speed * (1 + boostV) * dt) / (W + l.w);
      if (l.x > 1) l.x -= 1;
      l.el.style.transform = `translate3d(${(l.x * (W + l.w) - l.w).toFixed(1)}px,0,0)`;
    }
  });
}

/* ───────────────────────── avvio ───────────────────────── */
function start() {
  lenis = smoothScroll();
  measure(); measureFold();
  let rz;
  window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { measure(); measureFold(); S.u = -1; }, 120); });
  ScrollTrigger.addEventListener('refresh', () => { measure(); measureFold(); });

  pointer.onFrame((p) => { render(p); renderFold(p); });
  ScrollTrigger.create({ trigger: '#piega', start: 'top bottom', end: 'bottom top', onToggle: (st) => { fold.on = st.isActive; } });
  progress('#piega', (q) => { fold.p = q; });
  setupBands();
  setupEnd();
  depthLayers($('#detRig'), pointer, { strength: 9 });
  autoReveal();
  customCursor();

  const lines = $$('.st__h1 .ln > span');
  if (!reducedMotion) gsap.set(lines, { yPercent: 110 });
  boot([preload(M + 'lampo-lato.webp'), preload(M + 'corte-lato.webp'), preload(M + 'scatto-lato.webp')], {
    onReady: () => {
      measure(); measureFold();
      if (reducedMotion) return;
      gsap.to(lines, { yPercent: 0, duration: 1, ease: 'power4.out', stagger: 0.09, delay: 0.15 });
      gsap.to(S, { intro: 1, duration: 1.3, ease: 'power3.out', delay: 0.1 });
      gsap.to(S, { rise: 1, duration: 1.1, ease: 'back.out(1.5)', delay: 0.45 });
    },
  });
}
start();
