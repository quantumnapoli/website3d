// PILA — studio di web design (brand di fantasia). Flat Depth Collection Vol. 03, passata "wow".
// Cuore del sito: una pila di fogli solidi (faccia, retro, spessore) in prospettiva CSS.
// Apertura: i fogli cadono uno a uno sul contatore di caricamento, poi la pila si apre e diventa la hero.
import {
  gsap, ScrollTrigger, smoothScroll, createPointer, autoReveal, splitText,
  clamp, lerp, span, ease, isMobile, finePointer, reducedMotion,
} from './_shared/engine/flat/index.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rm = reducedMotion;
const root = document.documentElement;
const pad2 = (n) => String(n).padStart(2, '0');
root.classList.toggle('rm', rm);

/* ---------- 3D reale: la pila, la moneta e l'orologio sono oggetti Three.js; senza WebGL (o con ?nowebgl) resta il CSS 3D ---------- */
const want3D = !rm && !/[?&]nowebgl/.test(location.search) && (() => {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
})();
if (want3D) root.classList.add('d3'); else document.body.setAttribute('data-no-webgl', '');
let D3 = null;
const mod3D = want3D ? import('./scene3d.js').catch((e) => { console.warn('3D non disponibile', e); return null; }) : Promise.resolve(null);

const lenis = smoothScroll();
const pointer = createPointer({ smooth: 0.09 });

const scrollToY = (y, immediate = false, duration = 1.1) => {
  if (lenis) lenis.scrollTo(y, { immediate, duration: immediate ? 0 : duration, force: true });
  else window.scrollTo({ top: y, behavior: immediate || rm ? 'auto' : 'smooth' });
};
/** Avanzamento "a gradini": resta fermo su ogni intero per una parte del tratto, poi passa al successivo. */
const stepped = (raw, a = 0.25, b = 0.75) => { const f = Math.floor(raw); return f + ease(span(raw - f, a, b)); };
/** Tiene traccia di quando una sezione è a schermo, per non calcolare scene fuori vista. */
const watch = (el) => { const s = { on: false }; new IntersectionObserver((es) => { s.on = es[es.length - 1].isIntersecting; }, { rootMargin: '20% 0px' }).observe(typeof el === 'string' ? $(el) : el); return s; };

/* =========================================================
   Cursore con stati (etichetta, pressione) e velocità di scroll
   ========================================================= */
let cursorLabel = () => {};
if (finePointer && !rm) {
  const dot = document.createElement('div');
  dot.className = 'cursor'; dot.setAttribute('aria-hidden', 'true');
  const lab = document.createElement('b'); dot.appendChild(lab);
  document.body.appendChild(dot);
  const xTo = gsap.quickTo(dot, 'x', { duration: 0.3, ease: 'power3' }), yTo = gsap.quickTo(dot, 'y', { duration: 0.3, ease: 'power3' });
  let last = null;
  cursorLabel = (target = last) => {
    last = target;
    const el = target && target.closest ? target.closest('[data-cursor]') : null;
    const txt = el ? el.dataset.cursor : '';
    if (lab.textContent !== txt) lab.textContent = txt;
    dot.classList.toggle('is-label', !!txt);
    dot.classList.toggle('is-hover', !txt && !!(target && target.closest && target.closest('a, button')));
  };
  window.addEventListener('pointermove', (e) => { xTo(e.clientX); yTo(e.clientY); cursorLabel(e.target); }, { passive: true });
  window.addEventListener('pointerdown', () => dot.classList.add('is-down'));
  window.addEventListener('pointerup', () => dot.classList.remove('is-down'));
}
// inclinazione dei titoli in base alla velocità di scroll
const V = { s: 0 };
if (lenis) gsap.ticker.add(() => { V.s += (clamp((lenis.velocity || 0) * 0.07, -4, 4) - V.s) * 0.12; });

/* =========================================================
   1. LA PILA
   ========================================================= */
const hero = $('#pila');
const deck = $('.deck');
const rig = $('.deck__rig');
const sheets = $$('.sheet');
const shadow = $('.deck__shadow');
const N = 10;                       // progetti
const NS = sheets.length;           // + il foglio bianco che diventa la pagina dopo
const EXTRA = 1.4;                  // tratto di scroll in più per il foglio bianco
const word = $('.hero__word');
const counterEl = $('.hero__counter');
const introBox = $('.hero__intro');
const metas = $$('.hero__meta');
const hint = $('.hero__hint');
const table = $('.hero__table');
const elCat = $('.hero__cat'), elName = $('.hero__name'), elNum = $('.hero__count b');

const S = { r: -1, rT: -1, active: -1, pile: rm ? 0 : 1, press: 0, hit: 0, landed: 0, live: -1 };
const D = sheets.map((_, i) => ({ on: false, k: 0, kr: 0, jx: (Math.sin(i * 12.9) * 0.5) * (isMobile ? 16 : 34), jr: Math.sin(i * 7.3 + 1) * 8, spin: (i % 2 ? -1 : 1) * (14 + (i * 5) % 12) }));
const R = { ry: 0, rx: 0, v: 0, hold: false, idx: -1, tween: null };   // giro libero del foglio in primo piano
let G = null;
let panT0 = 0;
let heroST = null;
let introOn = false;

// ogni foglio diventa un solido: retro con il nome del progetto e tre bordi di spessore
if (!rm) {
  sheets.forEach((el, i) => {
    const back = document.createElement('div');
    back.className = 'sheet__back'; back.setAttribute('aria-hidden', 'true');
    if (i < N) {
      const a = document.createElement('span'); a.className = 'mono'; a.textContent = `PILA · foglio ${pad2(i + 1)} di 10`;
      const b = document.createElement('strong'); b.textContent = el.dataset.name;
      const c = document.createElement('span'); c.className = 'mono'; c.textContent = el.dataset.cat;
      back.append(a, b, c);
    }
    el.appendChild(back);
    for (const side of ['b', 'l', 'r']) { const e = document.createElement('i'); e.className = `sheet__edge sheet__edge--${side}`; el.appendChild(e); }
    if (i >= N) return;
    // titolo che si scrive: ogni carattere in uno span, più il cursore di testo e la freccia finta
    const h = $('.ms__h', el), chars = [];
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          for (const ch of n.textContent) { const s = document.createElement('span'); s.className = 'ch'; s.textContent = ch; frag.appendChild(s); chars.push(s); }
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    };
    walk(h);
    const caret = document.createElement('span'); caret.className = 'ms__caret'; h.appendChild(caret);
    const arrow = document.createElement('i'); arrow.className = 'ms__cur'; $('.ms', el).appendChild(arrow);
    el._chars = chars;
  });
}

function setLive(i) {
  if (i === S.live) return;
  const prev = sheets[S.live];
  if (prev) { prev.classList.remove('is-live'); gsap.killTweensOf(prev._chars); gsap.set(prev._chars, { opacity: 1 }); }
  S.live = i;
  const el = sheets[i];
  if (!el) return;
  el.classList.add('is-live');
  gsap.fromTo(el._chars, { opacity: 0 }, { opacity: 1, duration: 0.01, stagger: 0.032, delay: 0.12 });
}

function measureDeck() {
  // misure dall'ombra, che ha la stessa forma dei fogli ed è sempre nel layout (i fogli fuori vista vanno in display:none)
  const vh = hero.offsetHeight, vw = hero.offsetWidth, H = shadow.offsetHeight, W = shadow.offsetWidth;
  const yA = vh * 0.5 + H * 0.5 + (isMobile ? vh * 0.0 : vh * 0.05);   // bordo inferiore del foglio attivo
  const m = parseFloat(getComputedStyle(root).getPropertyValue('--m')) || 24;
  // il foglio in primo piano sta più vicino alla camera: la prospettiva lo ingrandisce, quindi si compensa
  const zA = isMobile ? 50 : 90, P = isMobile ? 1000 : 1500, pf = P / (P - zA - 20), oy = vh * 0.42;
  // su mobile il foglio a tutto schermo si regola sull'altezza (46% dello schermo) e la camera lo percorre di lato
  const sFull = (isMobile ? Math.max((vw * 0.96) / W, (vh * 0.42) / H) : Math.min((vw - m * 2) / W, (vh - 62 - 96) / H)) / pf;
  G = {
    vh, vw, H, W, yA, sFull,
    pan: isMobile ? Math.max(0, (W * sFull * pf - vw * 0.94) / 2) : 0,
    yFull: isMobile ? vh * 0.5 + H * sFull * 0.5 : oy + (vh - 96 - oy) / pf,
    sCover: Math.max(vw / W, vh / H) * 1.03,
    yS: yA - H + H * 0.12,                    // base del primo foglio della pila, dietro a quello attivo
    gap: Math.min(Math.max(H * 0.115, vh * 0.04), (isMobile ? 70 : 110) * 0.56),      // passo verticale tra le basi
    zgap: isMobile ? 70 : 110,                // passo in profondità
    tilt: 58, zA,
    yF: vh + H * 0.3, zF: isMobile ? 150 : 240, rF: -74,
    pileY: vh * (isMobile ? 0.56 : 0.76), rise: isMobile ? 8 : 13, pileR: 66,
  };
  if (D3) D3.setView(view3D());
}
/** la camera del canvas coincide con la prospettiva CSS del .deck (stessa distanza, stesso punto di fuga) */
const view3D = () => ({ vw: G.vw, vh: G.vh, P: isMobile ? 1000 : 1500, ox: G.vw * 0.5, oy: G.vh * 0.42, W: G.W, H: G.H, T: isMobile ? 7 : 12 });

function setActive(i) {
  if (i === S.active) return;
  S.active = i;
  if (i < 0) return;
  const el = sheets[i];
  elCat.textContent = el.dataset.cat;
  elName.textContent = el.dataset.name;
  elNum.textContent = pad2(i + 1);
  gsap.fromTo([elName, elNum], { yPercent: 60, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.45, ease: 'power3.out', overwrite: true });
}

function renderDeck(p) {
  if (!G) return;
  S.r += (S.rT - S.r) * 0.16;
  if (Math.abs(S.rT - S.r) < 0.0004) S.r = S.rT;
  const r = S.r, t = stepped(Math.min(r, N));
  const { vh, H, yA, yS, tilt, zA, yF, zF, rF } = G;
  const u = clamp(-t);                         // 1 = pila chiusa (inizio), 0 = primo foglio in piedi
  const near = Math.round(clamp(r, 0, N - 1)), dn = Math.abs(r - near);
  // il foglio fermo in primo piano cresce fino a riempire lo schermo
  const grow = r > -0.5 && r < N - 0.5 ? ease(span(0.27 - dn, 0, 0.15)) : 0;
  // l'undicesimo foglio, bianco, cresce oltre lo schermo e diventa la pagina dopo
  const cover = ease(span(r, N - 0.06, N + EXTRA - 1.03));
  const pile = S.pile;
  // il passo in profondità cresce insieme a quello verticale: così i fogli dietro restano dietro
  const gap = G.gap * (1 + u * 0.4), zgap = G.zgap * (1 + u * 0.4);
  const maxD = (isMobile ? 4.6 : 5.2) + u * (isMobile ? 4.5 : 2.6);

  // giro libero: inerzia, poi il foglio si ferma di faccia o di retro
  if (R.idx !== near || grow < 0.25) { if (R.idx !== near || grow < 0.05) panT0 = performance.now(); R.idx = near; R.v = 0; R.hold = false; if (R.tween) { R.tween.kill(); R.tween = null; } R.ry += (0 - R.ry) * 0.25; if (Math.abs(R.ry) < 0.1) R.ry = 0; R.rx *= 0.8; }
  else if (!R.hold && !R.tween) {
    R.ry += R.v; R.v *= 0.95; R.rx *= 0.86;
    if (Math.abs(R.v) < 0.9) { const goal = Math.round(R.ry / 180) * 180; R.ry += (goal - R.ry) * 0.13; R.v *= 0.7; if (Math.abs(goal - R.ry) < 0.05 && goal % 360 === 0) R.ry = 0; }
  }

  // mentre il foglio gira, si stringe un po' e la pila dietro arretra per fargli spazio
  const turn = Math.min(1, Math.abs(Math.sin(R.ry * Math.PI / 180)) * 1.3) * grow;
  let live = -1, actS = 1, actY = yA;
  const list3 = D3 ? new Array(NS).fill(null) : null;
  for (let i = 0; i < NS; i++) {
    const d = i - t;
    // niente opacità sui fogli (sotto 1 il browser li appiattisce e lo spessore sparisce): chi esce di scena
    // si infila dietro al foglio davanti o cade fuori dallo schermo, poi va in display:none
    let x = 0, y, z, rx, ry = 0, rz = 0, sc = 1, vis = true, shade = 0;
    const cast = clamp(1 - Math.abs(d - 1) * 1.4) * clamp(1 - u * 1.5);   // ombra del foglio in piedi su quello subito dietro
    if (d >= 1) {
      y = yS - (d - 1) * gap; z = -40 - (d - 1) * zgap - turn * 520; rx = tilt;
      const over = d - 1 - maxD;
      if (over > 0) { y += Math.min(over, 1) * gap; vis = over < 1; }
      shade = clamp((d - 1) * 0.05, 0, 0.34);
    } else if (d >= 0) {
      const e = ease(1 - d);
      y = lerp(yS, yA, e); z = lerp(-40, zA, e); rx = lerp(tilt, 0, e);
    } else if (d >= -1) {
      const e = -d * -d * (0.6 + 0.4 * -d);    // parte piano, poi cade
      y = lerp(yA, yF, e); z = lerp(zA, zF, e); rx = lerp(0, rF, ease(-d));
    } else {
      y = yF + (-d - 1) * vh * 0.5; z = zF; rx = rF; vis = d > -1.8;
    }
    const turning = i === near && i < N && grow > 0;
    if (turning) {
      sc = lerp(1, G.sFull, grow) * (1 - turn * 0.3); y = lerp(y, G.yFull, grow); z += grow * 20;
      if (G.pan) x = Math.cos((performance.now() - panT0) * 0.00042) * G.pan * grow * (1 - turn);   // carrellata lenta: parte dal bordo sinistro (il titolo), va a destra e torna
      ry = (R.ry + p.sx * 7) * grow; rx += (R.rx - p.sy * 4) * grow;
      actS = sc; actY = y;
      if (grow > 0.7 && pile === 0) live = i;
    }
    if (i === N) {
      if (cover > 0) { sc = lerp(1, G.sCover, cover); y = lerp(y, vh + 6, cover); z += cover * 30; }
      if (pile > 0) vis = false;
    } else if (pile > 0.001) {
      // apertura: posa "pila sul tavolo" (fogli distesi, un po' storti), con la caduta dall'alto
      const dd = D[i];
      const q = pile >= 1 ? 1 : 1 - ease(clamp((1 - pile) * 1.4 - i * 0.04));
      const py = G.pileY - i * G.rise + S.press * i * 1.3 + (i < S.landed ? S.hit * 7 : 0) - (1 - dd.k) * vh * 1.15;
      x = dd.jx * q; y = lerp(y, py, q); z = lerp(z, 0, q);
      rx = lerp(rx, lerp(24, G.pileR, dd.kr), q); rz = (dd.jr + (1 - dd.kr) * dd.spin) * q;
      if (!dd.on) vis = false;
      shade *= 1 - q;
    }
    const el = sheets[i];
    if (D3) {
      // nel canvas la lastra vera; il foglio HTML (vivo, animato) le si posa sopra solo a tutto schermo e quasi di faccia
      list3[i] = null;
      if (!vis) { if (el._vis !== 0) { el.style.display = 'none'; el._vis = 0; } continue; }
    } else {
      if (!vis) { if (el._vis !== 0) { el.style.display = 'none'; el._vis = 0; } continue; }
      if (el._vis !== 1) { el.style.display = ''; el._vis = 1; }
      if (el._turn !== turning) { el._turn = turning; el.classList.toggle('is-turn', turning); }
    }
    let tf = `translate3d(${x.toFixed(1)}px,${(y - H).toFixed(1)}px,${z.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg)`;   // stessa stringa per DOM e canvas
    if (rz) tf += ` translateY(${(-H / 2).toFixed(1)}px) rotateZ(${rz.toFixed(2)}deg) translateY(${(H / 2).toFixed(1)}px)`;
    if (ry) tf += ` rotateY(${ry.toFixed(2)}deg)`;
    if (sc !== 1) tf += ` scale(${sc.toFixed(4)})`;
    if (D3) {
      list3[i] = tf;
      const domK = turning && pile === 0 ? ease(span(grow, 0.8, 1)) * (1 - clamp((Math.abs(ry) - 5) / 12)) : 0;
      if (domK <= 0.001) { if (el._vis !== 0) { el.style.display = 'none'; el._vis = 0; } continue; }
      if (el._vis !== 1) { el.style.display = 'block'; el._vis = 1; }
      el.style.opacity = domK >= 0.999 ? '' : domK.toFixed(3);
    }
    el.style.transform = tf;
    el.style.setProperty('--shade', shade.toFixed(3));
    el.style.setProperty('--cast', (cast * 0.3).toFixed(3));
  }
  setLive(live);

  // ombra piena: a terra sotto la pila durante l'apertura, poi dietro al foglio in piedi (opposta al puntatore)
  if (pile > 0.5) {
    shadow.style.transform = `translate3d(${isMobile ? 12 : 26}px,${(G.pileY - H + (isMobile ? 10 : 18)).toFixed(1)}px,-4px) rotateX(${G.pileR}deg)`;
    shadow.style.opacity = (0.16 * clamp(S.landed) * clamp(pile * 2 - 1)).toFixed(3);
  } else {
    const lift = r > -0.5 && r < N - 0.4 ? ease(clamp(1 - dn * 2.4)) : 0;
    const ox = (isMobile ? 12 : 26) - p.sx * 16, oy = (isMobile ? 12 : 26) - p.sy * 12;
    shadow.style.transform = `translate3d(${(ox * lift).toFixed(1)}px,${(actY - H + oy * lift).toFixed(1)}px,${(zA - 60).toFixed(1)}px) scale(${actS.toFixed(4)})`;
    shadow.style.opacity = (lift * 0.2 * (1 - Math.min(1, Math.abs(R.ry) / 40))).toFixed(3);
  }

  // tutta la pila si inclina verso il puntatore
  const k = 1 - pile, flat = 1 - cover;
  const s = 1 + u * (isMobile ? 0.06 : 0.12) * k;
  const rigTf = `translate3d(0px,${(u * vh * (isMobile ? 0.1 : 0.2) * k).toFixed(1)}px,0px) rotateX(${(-p.sy * 4 * flat).toFixed(2)}deg) rotateY(${(p.sx * 9 * flat).toFixed(2)}deg) scale(${s.toFixed(3)})`;
  rig.style.transform = rigTf;
  if (D3) {
    const fo = 0.24 * clamp(S.landed) * clamp(pile * 2 - 1);
    D3.frame(rigTf, list3, `translate3d(0px,${(G.pileY - H).toFixed(1)}px,0px) rotateX(${G.pileR}deg)`, fo, ease(span(cover, 0.35, 0.95)));
  }

  // piano dietro: la parola gigante si muove al contrario e sparisce quando si comincia a sfogliare
  const wo = clamp(u * 1.5 - 0.15);
  word.style.opacity = wo.toFixed(3);
  word.style.transform = `translate3d(${(-p.sx * 22).toFixed(1)}px,${(-p.sy * 12 - (1 - u) * vh * 0.1).toFixed(1)}px,0) scale(${(0.9 + u * 0.1).toFixed(3)})`;
  word.style.visibility = wo < 0.01 ? 'hidden' : 'visible';
  if (introOn) counterEl.style.transform = word.style.transform;   // il contatore sta sullo stesso piano della parola
  introBox.style.opacity = clamp(u * 2.4 - 1.2).toFixed(3);
  introBox.style.visibility = u < 0.52 ? 'hidden' : 'visible';
  const mo = (clamp(1.6 - u * 3) * (1 - span(r, N - 0.8, N - 0.5))).toFixed(3);
  metas[0].style.opacity = mo; metas[1].style.opacity = mo; hint.style.opacity = mo;
  table.style.opacity = ease(span(r, N - 0.88, N - 0.4)).toFixed(3);

  setActive(t > -0.55 ? clamp(Math.round(t), 0, N - 1) : -1);
  const cl = grow > 0.5 ? 'Gira' : 'Trascina';
  if (deck.dataset.cursor !== cl) { deck.dataset.cursor = cl; cursorLabel(); }
}

const yOfR = (r) => heroST.start + ((r + 1) / (N + EXTRA)) * (heroST.end - heroST.start);
function goTo(i) { if (heroST) { restR = clamp(i, -1, N - 1); scrollToY(yOfR(restR), false, 0.9); } }
let restR = -1;

const texReady = sheets.map(() => !want3D);
function no3D() { D3 = null; root.classList.remove('d3'); document.body.setAttribute('data-no-webgl', ''); texReady.fill(true); }
if (!rm) {
  measureDeck();
  mod3D.then((m) => {
    if (!m) return no3D();
    try {
      D3 = m.createDeck3D({
        host: deck,
        sheets: sheets.map((el, i) => { const cs = getComputedStyle(el); return { blank: i >= N, name: el.dataset.name, cat: el.dataset.cat, bg: cs.getPropertyValue('--bg').trim(), fg: cs.getPropertyValue('--fg').trim() }; }),
        urls: sheets.map((_, i) => (i < N ? `media/sheets/${isMobile ? 'm' : 'd'}${pad2(i + 1)}.webp` : null)),
        onTexture: (i) => { texReady[i] = true; },
      });
      texReady[N] = true;
      sheets.forEach((el) => { el.style.display = 'none'; el._vis = 0; });
      D3.setView(view3D());
      if (/[?&]debug3d/.test(location.search)) window.__D3 = D3;
    } catch (e) { console.warn('3D non disponibile', e); no3D(); }
  });
  const heroOn = { on: true };
  const rOf = (st) => -1 + st.progress * (N + EXTRA);
  heroST = ScrollTrigger.create({
    trigger: hero, start: 'top top', end: () => '+=' + Math.round(window.innerHeight * (isMobile ? 0.5 : 0.62) * (N + EXTRA)),
    pin: true, scrub: true, anticipatePin: 1,
    onUpdate: (st) => { S.rT = rOf(st); },
    onRefresh: (st) => { measureDeck(); S.rT = rOf(st); },
    onToggle: (st) => { heroOn.on = st.isActive || st.progress === 0; },
  });
  pointer.onFrame((p) => { if (heroOn.on || window.scrollY < window.innerHeight) renderDeck(p); });

  // fermo sul foglio: quando lo scroll si ferma, la pila si assesta sul progetto verso cui si stava andando
  let idle = 0, touching = false, drag = null;
  const settle = () => {
    if (!heroST.isActive || touching || drag || introOn || (lenis && Math.abs(lenis.velocity || 0) > 1)) return;
    const r = S.rT;
    if (r > N - 1 + 0.14) { restR = N - 1; return; }
    const dlt = r - restR;
    const tr = clamp(Math.abs(dlt) < 0.002 ? restR : dlt > 0 ? Math.ceil(r - 0.14) : Math.floor(r + 0.14), -1, N - 1);
    restR = tr;
    if (Math.abs(tr - r) > 0.004) scrollToY(yOfR(tr), false, 0.6);
  };
  const arm = () => { clearTimeout(idle); idle = setTimeout(settle, 170); };
  window.addEventListener('scroll', arm, { passive: true });
  window.addEventListener('touchstart', () => { touching = true; }, { passive: true });
  window.addEventListener('touchend', () => { touching = false; arm(); }, { passive: true });

  // i link "torna in cima" puntano a una sezione fissata: si va a zero, non dove la sezione si trova in quel momento
  $$('a[href="#pila"]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); e.stopImmediatePropagation(); restR = -1; scrollToY(0, false, 1.6); }, true));
  $$('.ctrl').forEach((b) => b.addEventListener('click', () => goTo((S.active < 0 ? -1 : S.active) + Number(b.dataset.dir))));

  // trascinamento: in verticale si sfoglia la pila (con lancio), in orizzontale si gira in 3D il foglio in primo piano
  const isFront = () => S.live >= 0;
  deck.addEventListener('pointerdown', (e) => {
    if (introOn || (e.pointerType === 'mouse' && e.button !== 0)) return;
    drag = { x: e.clientX, y: e.clientY, s: window.scrollY, mode: '', moved: 0, t: performance.now(), lx: e.clientX, ly: e.clientY, vx: 0, vy: 0, mouse: e.pointerType === 'mouse', ry: R.ry, sheet: D3 && !e.target.closest('.sheet') ? D3.pick(e.clientX, e.clientY) : sheets.indexOf(e.target.closest('.sheet')) };
  });
  window.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.moved = Math.max(drag.moved, Math.abs(dx), Math.abs(dy));
    const now = performance.now(), dt = Math.max(1, now - drag.t);
    drag.vx = lerp(drag.vx, (e.clientX - drag.lx) / dt, 0.5); drag.vy = lerp(drag.vy, (e.clientY - drag.ly) / dt, 0.5);
    drag.lx = e.clientX; drag.ly = e.clientY; drag.t = now;
    if (!drag.mode && drag.moved > 6) {
      if (isFront() && Math.abs(dx) > Math.abs(dy)) { drag.mode = 'spin'; R.hold = true; if (R.tween) { R.tween.kill(); R.tween = null; } }
      else if (drag.mouse) drag.mode = 'page';
      else { drag = null; return; }             // su touch il verticale resta allo scorrimento del dito
      deck.classList.add('is-grab');
    }
    if (drag.mode === 'spin') { R.ry = drag.ry + dx * (isMobile ? 0.7 : 0.32); R.rx = clamp(-dy * 0.06, -14, 14); }
    else if (drag.mode === 'page') scrollToY(clamp(drag.s - dy * 3, heroST.start, heroST.end), true);
  });
  const release = () => {
    if (!drag) return;
    const d = drag; drag = null; deck.classList.remove('is-grab');
    if (d.mode === 'spin') { R.hold = false; R.v = clamp(d.vx * 16 * (isMobile ? 0.7 : 0.32), -42, 42); }
    else if (d.mode === 'page') { const v = clamp(-d.vy * 3 * 260, -heroST.end, heroST.end); if (Math.abs(v) > 30) scrollToY(clamp(window.scrollY + v, heroST.start, heroST.end), false, 0.8); else arm(); }
    else if (d.moved < 6 && d.sheet >= 0 && d.sheet < N) {
      // clic: un foglio della pila viene avanti; quello già in primo piano si volta e mostra il retro
      if (d.sheet === S.live) { if (R.tween) R.tween.kill(); R.v = 0; R.tween = gsap.to(R, { ry: Math.round(R.ry / 180) * 180 + 180, duration: 0.9, ease: 'back.out(1.3)', onComplete: () => { R.tween = null; if (Math.round(R.ry) % 360 === 0) R.ry = 0; } }); }
      else goTo(d.sheet);
    }
  };
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
}

/* =========================================================
   2. STUDIO — i blocchi arrivano a ventaglio come carte in mano, si posano, si staccano dal foglio, poi volano via
   ========================================================= */
if (!rm) {
  const wrap = $('.strati');
  const strati = $$('.strato').map((el) => ({ el, body: $('.strato__body', el), chip: $('.strato__chip', el), ox: 0, oy: 0, h: 0, tx: 0, ty: 0, rx: 0, ry: 0, hov: 0, hv: 0, pr: 0 }));
  const P = { a: 0, b: 0 };
  const measure = () => {
    const ww = wrap.offsetWidth, wh = wrap.offsetHeight;
    strati.forEach((s) => {
      s.h = s.el.offsetHeight;
      s.ox = ww / 2 - (s.el.offsetLeft - wrap.offsetLeft + s.el.offsetWidth / 2);
      s.oy = wh - (s.el.offsetTop - wrap.offsetTop + s.h);
    });
  };
  measure();
  ScrollTrigger.create({ trigger: wrap, start: 'top 96%', end: isMobile ? 'top 30%' : 'top 34%', scrub: true, onUpdate: (st) => { P.a = st.progress; }, onRefresh: (st) => { measure(); P.a = st.progress; } });
  ScrollTrigger.create({ trigger: wrap, start: 'bottom 62%', end: 'bottom 2%', scrub: true, onUpdate: (st) => { P.b = st.progress; }, onRefresh: (st) => { P.b = st.progress; } });
  strati.forEach((s) => {
    s.el.addEventListener('pointermove', (e) => { const r = s.el.getBoundingClientRect(); s.tx = clamp((e.clientX - r.left) / r.width) * 2 - 1; s.ty = clamp((e.clientY - r.top) / r.height) * 2 - 1; s.hov = 1; });
    s.el.addEventListener('pointerleave', () => { s.tx = 0; s.ty = 0; s.hov = 0; });
    s.el.addEventListener('pointerdown', () => { gsap.to(s, { pr: 1, duration: 0.1, overwrite: true }); });
    const up = () => { gsap.to(s, { pr: 0, duration: 0.8, ease: 'elastic.out(1, 0.32)', overwrite: true }); if (!finePointer) { s.tx = 0; s.ty = 0; s.hov = 0; } };
    s.el.addEventListener('pointerup', up); s.el.addEventListener('pointercancel', up);
  });
  const on = watch('.studio');
  pointer.onFrame((p) => {
    if (!on.on) return;
    const vh = window.innerHeight, L = isMobile ? 10 : 18;
    // la luce segue il puntatore: i blocchi si staccano dalla parte opposta all'ombra
    const dx = -(0.85 + p.sx * 0.75), dy = -(0.85 + p.sy * 0.75);
    const rise = 1 - ease(span(P.a, 0, 0.36)), open = ease(span(P.a, 0.04, 0.5)), place = ease(span(P.a, 0.46, 0.94)), lift = ease(span(P.a, 0.86, 1));
    strati.forEach((s, i) => {
      const out = ease(span(P.b, i * 0.09, 0.6 + i * 0.09)), side = i - 2;
      const rot = side * 13 * open * (1 - place);
      const rad = rot * Math.PI / 180, piv = s.h * 0.9;
      const x = s.ox * (1 - place) + Math.sin(rad) * piv + out * side * vh * 0.09;
      const y = s.oy * (1 - place) + (1 - Math.cos(rad)) * piv + rise * vh * 0.6 - out * vh * 1.05;
      s.rx += (-s.ty * 9 - s.rx) * 0.14; s.ry += (s.tx * 9 - s.ry) * 0.14; s.hv += (s.hov - s.hv) * 0.14;
      s.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${(out * 120).toFixed(1)}px) rotateZ(${(rot + out * side * 11 + out * (i % 2 ? 9 : -9)).toFixed(2)}deg) rotateX(${(s.rx * lift + out * 62).toFixed(2)}deg) rotateY(${(s.ry * lift).toFixed(2)}deg)`;
      s.el.style.zIndex = out > 0.01 || place < 0.99 ? 3 + i : '';
      const l = L * lift * (1 - out) * (1 + s.hv * 0.9) * (1 - s.pr);
      s.body.style.transform = `translate3d(${(dx * l).toFixed(1)}px,${(dy * l).toFixed(1)}px,0)`;
      s.chip.style.transform = `translate3d(${(dx * l * 0.75).toFixed(1)}px,${(dy * l * 0.75).toFixed(1)}px,0)`;
    });
  });
}

/* =========================================================
   3. FORMATI — le schede vengono distribuite, scorrono in fila (anche trascinandole), l'ultima cresce e diventa il fondo del Metodo
   ========================================================= */
if (!rm) {
  const sec = $('.formati'), pin = $('.formati__pin'), track = $('.formati__track'), head = $('.formati__head');
  const cards = $$('.card').map((el) => ({ el, body: $('.card__body', el), thumb: $('.card__thumb', el), sh: $('.card__sh', el), kids: [...$('.card__body', el).children], tx: 0, ty: 0, rx: 0, ry: 0 }));
  const last = cards[cards.length - 1];
  const F = { p: 0, d: 0, x0: 0, x1: 0, ft: 0.6, sc: 3, cy: 0, travel: 0 };
  const measure = () => {
    cards.forEach((c) => { c.el.style.transform = ''; });
    const vw = window.innerWidth, vh = window.innerHeight, tw = track.scrollWidth, cw = cards[0].el.offsetWidth, ch = cards[0].el.offsetHeight;
    F.x0 = isMobile ? vw * 0.13 - cards[0].el.offsetLeft : vw * 0.5 - cw * 0.5 - cards[0].el.offsetLeft;
    F.x1 = Math.min(vw - tw, vw * 0.5 - cw * 0.5 - last.el.offsetLeft);
    cards.forEach((c) => { c.cx = c.el.offsetLeft + cw / 2; });
    F.travel = Math.abs(F.x1 - F.x0) * 1.15;
    F.ft = F.travel / (F.travel + vh * 0.9);
    F.sc = Math.max(vw / cw, vh / ch) * 1.08;
    F.cy = vh / 2 - (last.el.getBoundingClientRect().top - pin.getBoundingClientRect().top + ch / 2);
  };
  const draw = () => {
    const vw = window.innerWidth, pt = span(F.p, 0, F.ft), pc = span(F.p, F.ft, 1);
    const x = lerp(F.x0, F.x1, pt), cov = ease(span(pc, 0.1, 1));
    track.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
    head.style.opacity = (1 - span(pc, 0, 0.35)).toFixed(3);
    cards.forEach((c, i) => {
      const k = ease(1 - clamp(Math.abs(c.cx + x - vw / 2) / (vw * (isMobile ? 0.5 : 0.3)))) * (c === last ? 1 - cov : 1);
      const e = 1 - ease(span(F.d, i * 0.08, 0.56 + i * 0.09));       // distribuzione: arrivano da destra, ruotate
      c.el.style.transform = e > 0.001 ? `translate3d(${(e * (vw * 0.8 + i * 60)).toFixed(1)}px,${(e * (i % 2 ? 50 : -50)).toFixed(1)}px,0) rotate(${(e * (12 + i * 5)).toFixed(2)}deg)` : '';
      c.rx += (-c.ty * 10 - c.rx) * 0.14; c.ry += (c.tx * 12 - c.ry) * 0.14;
      if (c === last && cov > 0) {
        c.body.style.transform = `translate3d(${((vw / 2 - (c.cx + x)) * cov).toFixed(1)}px,${(F.cy * cov).toFixed(1)}px,0) scale(${lerp(1, F.sc, cov).toFixed(4)})`;
      } else {
        c.body.style.transform = `translate3d(${(-k * 12).toFixed(1)}px,${(-k * 22).toFixed(1)}px,0) rotateX(${c.rx.toFixed(2)}deg) rotateY(${c.ry.toFixed(2)}deg)`;
      }
      c.thumb.style.transform = `translate3d(${(-k * 14 + c.ry * 1.2).toFixed(1)}px,${(-k * 54 - c.rx * 1.2).toFixed(1)}px,0) rotate(${(-k * 5).toFixed(2)}deg) scale(${(1 + k * 0.1).toFixed(3)})`;
      c.sh.style.opacity = (k > 0.02 ? 1 : 0);
    });
    const ko = (1 - span(pc, 0, 0.3)).toFixed(3);
    if (last._ko !== ko) { last._ko = ko; last.kids.forEach((n) => { n.style.opacity = ko; }); last.el.classList.toggle('is-top', pc > 0); }
  };
  measure();
  ScrollTrigger.create({ trigger: sec, start: 'top 96%', end: 'top top', scrub: true, onUpdate: (st) => { F.d = st.progress; }, onRefresh: (st) => { F.d = st.progress; } });
  const st = ScrollTrigger.create({
    trigger: sec, start: 'top top', end: () => '+=' + Math.round(F.travel + window.innerHeight * 0.9), pin, scrub: true,
    onUpdate: (s) => { F.p = s.progress; }, onRefresh: (s) => { measure(); F.p = s.progress; },
  });
  const on = watch(sec);
  pointer.onFrame(() => { if (on.on) draw(); });
  cards.forEach((c) => {
    c.el.addEventListener('pointermove', (e) => { const r = c.el.getBoundingClientRect(); c.tx = clamp((e.clientX - r.left) / r.width) * 2 - 1; c.ty = clamp((e.clientY - r.top) / r.height) * 2 - 1; });
    const off = () => { c.tx = 0; c.ty = 0; };
    c.el.addEventListener('pointerleave', off); c.el.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') off(); });
  });
  // la fila si trascina di lato e si lancia: il gesto guida lo scroll
  let drag = null;
  track.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button !== 0) return; drag = { x: e.clientX, s: window.scrollY, lx: e.clientX, t: performance.now(), v: 0, on: false }; });
  window.addEventListener('pointermove', (e) => {
    if (!drag || !st.isActive) return;
    const dx = e.clientX - drag.x, now = performance.now();
    drag.v = lerp(drag.v, (e.clientX - drag.lx) / Math.max(1, now - drag.t), 0.5); drag.lx = e.clientX; drag.t = now;
    if (!drag.on && Math.abs(dx) > 8) drag.on = true;
    if (drag.on) scrollToY(clamp(drag.s - dx * 1.15, st.start, st.start + F.travel), true);
  });
  const up = () => { if (drag && drag.on && Math.abs(drag.v) > 0.15) scrollToY(clamp(window.scrollY - drag.v * 1.15 * 320, st.start, st.start + F.travel), false, 0.9); drag = null; };
  window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
}

/* =========================================================
   4. METODO — il quadrato nero gira come una moneta; all'ultimo giro mostra una faccia bianca che diventa la pagina dopo
   ========================================================= */
const STEPS = [
  ['Ascolto', 'Una settimana di domande: a chi parli, cosa vendi, cosa non ha funzionato finora.'],
  ['Struttura', 'Mappa delle pagine e testi veri, prima di qualsiasi colore.'],
  ['Disegno', 'Prototipo navigabile: lo provi sul tuo telefono e ci dici dove inciampi.'],
  ['Codice', 'Costruzione, prove, messa online. Poi le chiavi sono tue.'],
];
if (!rm) {
  const pin = $('.metodo__pin'), wrap = $('.coin-wrap'), coin = $('.coin'), floor = $('.coin__floor'), right = $('.metodo__r');
  const fa = $('.coin__face--a'), fb = $('.coin__face--b'), corners = $$('.coin__corner');
  const title = $('.metodo__title'), desc = $('.metodo__desc'), num = $('.metodo__num b'), ticks = $$('.metodo__ticks i');
  const C = { p: 0, step: -1, fa: -1, fb: -1, off: 0, sc: 4, fm: 0.74, blank: false };
  let COIN = null;
  const setFace = (el, i) => {
    el.firstElementChild.textContent = pad2(i + 1); el.lastElementChild.textContent = STEPS[i][0];
    if (COIN) COIN.setFace(el === fa ? 0 : 1, pad2(i + 1), STEPS[i][0], el === fa && C.blank);
  };
  const measure = () => {
    const vw = window.innerWidth, vh = window.innerHeight, cs = wrap.offsetWidth;
    const a = wrap.getBoundingClientRect(), b = pin.getBoundingClientRect();
    const cx = a.left - b.left + cs / 2, cy = a.top - b.top + cs / 2;
    C.sc = 2 * Math.max(cx, vw - cx, cy, vh - cy) / cs * 1.12;
    // la moneta vera: canvas grande quanto la scena, camera nel centro della moneta come la prospettiva CSS
    if (COIN) COIN.setView({ w: pin.offsetWidth, h: pin.offsetHeight, cx, cy, cs, P: isMobile ? 800 : 1100 });
  };
  mod3D.then((m) => {
    if (!m || !D3) return;
    try { COIN = m.createCoin3D({ host: pin }); measure(); C.fa = C.fb = -1; } catch (e) { console.warn(e); }
  });
  const on = watch('.metodo');
  ScrollTrigger.create({ trigger: '.metodo', start: 'top top', end: () => '+=' + Math.round(window.innerHeight * 3.5), pin, scrub: true, onUpdate: (st) => { C.p = st.progress; }, onRefresh: (st) => { measure(); C.p = st.progress; } });
  // la moneta si afferra e si fa girare: al rilascio torna con una molla
  let drag = null;
  wrap.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, o: C.off }; gsap.killTweensOf(C, 'off'); });
  window.addEventListener('pointermove', (e) => { if (drag) C.off = drag.o + (e.clientX - drag.x) * 0.55; });
  const up = () => { if (!drag) return; drag = null; gsap.to(C, { off: Math.round(C.off / 360) * 360, duration: 1.3, ease: 'elastic.out(1, 0.35)', onComplete: () => { C.off = 0; } }); };
  window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  let ang = 0;
  pointer.onFrame((p) => {
    if (!on.on) return;
    const p4 = span(C.p, 0, C.fm), pc = span(C.p, C.fm, 1);
    const target = stepped(p4 * 3, 0.2, 0.8) * 180 + ease(span(pc, 0, 0.6)) * 180;
    ang += (target - ang) * 0.14;
    const cov = ease(span(pc, 0.3, 1)), keep = 1 - cov;
    // la faccia nascosta cambia testo mentre non si vede
    const a = ang < 180 ? 0 : 2, b = ang < 360 ? 1 : 3;
    if (a !== C.fa) { C.fa = a; setFace(fa, a); }
    if (b !== C.fb) { C.fb = b; setFace(fb, b); }
    const blank = ang > 630;
    if (blank !== C.blank) { C.blank = blank; fa.classList.toggle('is-blank', blank); if (COIN) COIN.setFace(0, pad2(C.fa + 1), STEPS[C.fa][0], blank); }
    const ry = ang + (p.sx * 14 + C.off) * keep;
    const ctf = `scale(${lerp(1, C.sc, cov).toFixed(4)}) rotateX(${(-p.sy * 12 * keep).toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    coin.style.transform = ctf;
    if (COIN) { const fd = 1 - span(pc, 0.05, 0.3); COIN.frame(ctf, fd, fd, ease(span(pc, 0.3, 0.85))); }
    floor.style.transform = `scaleX(${(Math.abs(Math.cos(ry * Math.PI / 180)) * 0.9 + 0.1).toFixed(3)})`;
    const fade = (1 - span(pc, 0.05, 0.3)).toFixed(3);
    if (C.fade !== fade) { C.fade = fade; floor.style.opacity = (0.16 * fade).toFixed(3); right.style.opacity = fade; corners.forEach((c) => { c.style.opacity = fade; }); }
    title.style.transform = `translate3d(${(-C.p * 1.2 - p.sx * 0.8 + 1).toFixed(2)}vw,0,0) skewX(${(-V.s * 2.2).toFixed(2)}deg)`;
    const step = clamp(Math.round(Math.min(ang, 540) / 180), 0, 3);
    if (step !== C.step) {
      C.step = step;
      title.textContent = STEPS[step][0]; desc.textContent = STEPS[step][1]; num.textContent = pad2(step + 1);
      ticks.forEach((t, i) => t.classList.toggle('is-on', i <= step));
      gsap.fromTo(desc, { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.45, ease: 'power3.out', overwrite: true });
      gsap.fromTo(title, { yPercent: 18 }, { yPercent: 0, duration: 0.5, ease: 'back.out(2)', overwrite: true });
    }
  });
}

/* =========================================================
   5. PAROLE — pillole con molla: piovono dall'alto, seguono il puntatore (o il dito), al clic schizzano via e tornano
   ========================================================= */
if (!rm) {
  const sec = $('#parole'), h = $('.parole__h');
  const pills = $$('.pill').reverse().map((el) => ({ el, x: 0, y: 0, vx: 0, vy: 0, w: 0 }));   // la prima è la testa ("tuo")
  let rect = null, init = false;
  const Q = { e: 0, x: 0 };
  const on = watch(sec);
  const dial = $('.disc-wrap');
  // passaggio a Ora: le pillole si dispongono sul bordo del quadrante che sale e diventano le sue tacche
  ScrollTrigger.create({ trigger: '#ora', start: 'top 72%', end: 'top 18%', scrub: true, onUpdate: (st) => { Q.x = st.progress; }, onRefresh: (st) => { Q.x = st.progress; } });
  const size = () => { pills.forEach((q) => { q.w = q.el.offsetWidth; }); };
  size(); window.addEventListener('resize', size);
  ScrollTrigger.create({ trigger: sec, start: 'top 85%', end: 'top 5%', scrub: true, onUpdate: (st) => { Q.e = st.progress; }, onRefresh: (st) => { Q.e = st.progress; } });
  sec.addEventListener('pointerdown', (e) => {
    const r = sec.getBoundingClientRect(), cx = e.clientX - r.left, cy = e.clientY - r.top;
    pills.forEach((q) => { const dx = q.x + q.w / 2 - cx, dy = q.y - cy, d = Math.hypot(dx, dy) || 1, f = isMobile ? 34 : 60; q.vx += (dx / d) * f + (Math.random() - 0.5) * 20; q.vy += (dy / d) * f - 14; });
  });
  pointer.onFrame((p, t) => {
    if (!on.on) { init = false; return; }
    rect = sec.getBoundingClientRect();
    const cx = (p.x + 1) / 2 * window.innerWidth, cy = (p.y + 1) / 2 * window.innerHeight;
    const inside = p.active && cy > rect.top && cy < rect.bottom;
    let tx, ty;
    if (inside) { tx = cx - rect.left + 16; ty = cy - rect.top + 20; }
    else { tx = rect.width * (0.5 + Math.sin(t * 0.55) * (isMobile ? 0.2 : 0.3)) - pills[0].w / 2; ty = rect.height * (0.5 + Math.cos(t * 0.8) * 0.3); }
    tx = clamp(tx, 8, rect.width - pills[0].w - 12);
    if (!init) { pills.forEach((q, i) => { q.x = rect.width * (0.2 + 0.12 * i); q.y = -80 - i * 90; q.vx = 0; q.vy = 0; }); init = true; }
    const gx0 = ease(span(Q.x, 0, 0.55)), shrink = ease(span(Q.x, 0.55, 1));
    let dc = null;
    if (gx0 > 0) { const d = dial.getBoundingClientRect(); dc = { x: d.left + d.width / 2 - rect.left, y: d.top + d.height / 2 - rect.top, r: d.width * 0.5 * lerp(1.25, 0.87, shrink) }; }
    pills.forEach((q, i) => {
      const lead = pills[i - 1];
      let gx = i ? lead.x - q.w * 0.42 : tx, gy = i ? lead.y - 26 : ty;
      let rot = clamp(q.vx * 1.4, -28, 28), sc = 1;
      if (dc) {
        const a = t * 0.9 + (i / pills.length) * Math.PI * 2;
        const rx = dc.x + Math.sin(a) * dc.r - q.w / 2, ry = dc.y - Math.cos(a) * dc.r - 14;
        gx = lerp(gx, rx, gx0); gy = lerp(gy, ry, gx0);
        rot = lerp(rot, a * 180 / Math.PI, gx0); sc = 1 - shrink * 0.92;
      }
      q.vx = (q.vx + (gx - q.x) * 0.075) * 0.8; q.vy = (q.vy + (gy - q.y) * 0.075) * 0.8;
      if (dc) { q.x = lerp(q.x + q.vx, gx, gx0 * 0.5); q.y = lerp(q.y + q.vy, gy, gx0 * 0.5); } else { q.x += q.vx; q.y += q.vy; }
      q.el.style.transform = `translate3d(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px,0) rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
      const vis = sc > 0.1;
      if (q._v !== vis) { q._v = vis; q.el.style.visibility = vis ? '' : 'hidden'; }
    });
    // la frase arriva grande, come vista attraverso il foglio bianco appena voltato, e si inclina con la velocità
    h.style.transform = `scale(${lerp(1.45, 1, ease(Q.e)).toFixed(4)}) skewX(${(-V.s * 1.6).toFixed(2)}deg)`;
  });
}

/* =========================================================
   6. ORA — il disco nero segna l'ora vera (fuso di Roma); lo scroll carica le lancette, poi il disco cresce e diventa il fondo nero
   ========================================================= */
{
  const ticks = $('.disc__ticks');
  for (let i = 0; i < 60; i++) {
    const el = document.createElement('i');
    el.style.transform = `rotate(${i * 6}deg)`;
    if (i % 5 === 0) el.className = 'is-q';
    ticks.appendChild(el);
  }
  let CLOCK = null;
  const hh = $('.hand--h'), hm = $('.hand--m'), hs = $('.hand--s'), out = $('.ora__time'), state = $('.ora__state');
  const fmt = new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short', hour12: false });
  const tick = () => {
    const parts = Object.fromEntries(fmt.formatToParts(new Date()).map((x) => [x.type, x.value]));
    const h = Number(parts.hour) % 24, m = Number(parts.minute), s = Number(parts.second);
    out.textContent = `${pad2(h)}:${pad2(m)}`;
    hh.style.transform = `rotate(${(h % 12) * 30 + m * 0.5}deg)`;
    hm.style.transform = `rotate(${m * 6 + s * 0.1}deg)`;
    hs.style.transform = `rotate(${s * 6}deg)`;
    if (CLOCK) CLOCK.setTime(h, m, s);
    const open = !/sab|dom/i.test(parts.weekday) && h >= 9 && h < 18;
    state.textContent = open ? 'Studio aperto' : 'Studio chiuso';
    state.classList.toggle('is-closed', !open);
  };
  tick(); setInterval(tick, 1000);
  if (!rm) {
    const sec = $('#ora'), wrap = $('.disc-wrap'), sides = $$('.ora__side');
    const layers = $$('[data-depth]', wrap).map((el) => ({ el, d: parseFloat(el.dataset.depth) }));
    const hands = $('.disc__hands');
    const O = { p: 0, e: 0, spin: 0, v: 0, cov: 3.4, fade: -1 };
    const discEl = $('.disc', wrap);
    mod3D.then((m) => {
      if (!m || !D3) return;
      try { CLOCK = m.createClock3D({ host: wrap }); if (/[?&]debug3d/.test(location.search)) window.__CLOCK = CLOCK; CLOCK.setSize(Math.round(wrap.offsetWidth * 2.04)); tick(); } catch (e) { console.warn(e); }
    });
    window.addEventListener('resize', () => { if (CLOCK) CLOCK.setSize(Math.round(wrap.offsetWidth * 2.04)); });
    const measure = () => {
      const tf = wrap.style.transform; wrap.style.transform = '';
      const a = wrap.getBoundingClientRect(), b = sec.getBoundingClientRect();
      wrap.style.transform = tf;
      const cx = a.left - b.left + a.width / 2, cy = a.top - b.top + a.height / 2, vw = window.innerWidth, vh = window.innerHeight;
      O.cov = 2 * Math.hypot(Math.max(cx, vw - cx), Math.max(cy, vh - cy)) / a.width * 1.06;
    };
    ScrollTrigger.create({ trigger: sec, start: 'top 92%', end: 'top top', scrub: true, onUpdate: (st) => { O.e = st.progress; }, onRefresh: (st) => { O.e = st.progress; } });
    ScrollTrigger.create({ trigger: sec, start: 'top top', end: () => '+=' + Math.round(window.innerHeight * 1.5), pin: true, scrub: true, onUpdate: (st) => { O.p = st.progress; }, onRefresh: (st) => { measure(); O.p = st.progress; } });
    // la corona di tacche si afferra e si fa girare, con inerzia
    let drag = null;
    const angle = (e) => { const r = wrap.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI; };
    wrap.addEventListener('pointerdown', (e) => { drag = { a: angle(e) }; O.v = 0; });
    window.addEventListener('pointermove', (e) => { if (!drag) return; const a = angle(e); let d = a - drag.a; if (d > 180) d -= 360; if (d < -180) d += 360; drag.a = a; O.spin += d; O.v = lerp(O.v, d, 0.5); });
    const up = () => { drag = null; };
    window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    const on = watch(sec);
    pointer.onFrame((p) => {
      if (!on.on) return;
      if (!drag) { O.spin += O.v; O.v *= 0.96; }
      const str = isMobile ? 6 : 12, wind = 1 - ease(span(O.p, 0, 0.5)), cov = ease(span(O.p, 0.55, 1));
      for (const { el, d } of layers) {
        let tf = `translate3d(${(p.sx * d * str).toFixed(2)}px,${(p.sy * d * str).toFixed(2)}px,0)`;
        if (el === hands) tf += ` rotate(${(-wind * 540 + O.spin * 0.5).toFixed(2)}deg)`;
        el.style.transform = tf;
      }
      ticks.style.transform = `rotate(${(O.e * 60 + O.p * 120 + O.spin - 45).toFixed(2)}deg)`;
      if (CLOCK) {
        // l'orologio vero si inclina verso il puntatore; prima di crescere si rimette di faccia e passa il testimone al disco piatto
        const tk = 1 - span(O.p, 0.3, 0.48), hand = 1 - span(O.p, 0.5, 0.56);
        CLOCK.frame({ rx: -p.sy * 16 * tk, ry: p.sx * 22 * tk, tick: O.e * 60 + O.p * 120 + O.spin - 45, wind: -wind * 540 + O.spin * 0.5, k: 1 - span(O.p, 0.52, 0.66) });
        CLOCK.canvas.style.opacity = hand >= 0.999 ? '' : hand.toFixed(3);
        discEl.style.opacity = (1 - hand).toFixed(3);
      }
      wrap.style.transform = `scale(${(lerp(0.25, 1, ease(O.e)) * lerp(1, O.cov, cov)).toFixed(4)})`;
      const fade = (1 - span(O.p, 0.52, 0.66)).toFixed(3);
      if (fade !== O.fade) {
        O.fade = fade;
        layers.forEach(({ el }) => { if (!el.classList.contains('disc')) el.style.opacity = el.classList.contains('disc__shadow') ? (0.14 * fade).toFixed(3) : fade; });
        ticks.style.opacity = fade;
      }
      const so = (1 - span(O.p, 0.5, 0.68)).toFixed(3), sx = ease(span(O.p, 0.45, 0.75)) * window.innerWidth * 0.2;
      sides[0].style.opacity = so; sides[1].style.opacity = so;
      sides[0].style.transform = `translate3d(${(-sx).toFixed(1)}px,0,0)`; sides[1].style.transform = `translate3d(${sx.toFixed(1)}px,0,0)`;
    });
  }
}

/* =========================================================
   7. CHIUSURA — sul fondo nero le fasce cadono dall'alto e si impilano con rimbalzo; le lettere PILA arrivano come timbri
   ========================================================= */
if (!rm) {
  const pin = $('.chiusura__pin');
  const order = ['.fascia--lilla', '.fascia--arancio', '.fascia--menta', '.fascia--bianca'].map((s) => $(s));
  const letters = $$('.fascia__word span'), wordEl = $('.fascia__word'), end = $('.fascia__end');
  const lead = splitText($('.chiusura__lead'), 'words');
  // il colpo usa yPercent: non tocca la y con cui le fasce cadono (e risalgono se si torna indietro)
  const shake = (amt) => gsap.fromTo([...order.filter((b) => b._down), wordEl], { yPercent: (i, el) => (amt / Math.max(60, el.offsetHeight)) * 100 }, { yPercent: 0, duration: 0.55, ease: 'elastic.out(1, 0.35)' });
  const stages = [];
  const build = () => {
    stages.forEach((s) => s.tl.kill()); stages.length = 0;
    const H = pin.offsetHeight;
    order.forEach((b, i) => {
      b._down = false;
      const from = -(b.offsetTop + b.offsetHeight + 60);
      const tl = gsap.timeline({ paused: true });
      tl.fromTo(b, { y: from, rotation: i % 2 ? 2.4 : -2.4 }, { y: 0, rotation: 0, duration: 0.8, ease: 'bounce.out' }, 0)
        .call(() => { b._down = !tl.reversed(); if (b._down) shake(9); }, null, 0.3);
      if (i === 3) tl.fromTo(lead, { yPercent: 110 }, { yPercent: 0, duration: 0.7, ease: 'power4.out', stagger: 0.05 }, 0.32);
      stages.push({ th: 0.05 + i * 0.12, tl, on: false });
    });
    gsap.set(wordEl, { y: 0 });
    letters.forEach((l, i) => {
      const tl = gsap.timeline({ paused: true });
      tl.fromTo(l, { scale: 2.6, yPercent: -18, autoAlpha: 0, transformOrigin: '50% 80%' }, { scale: 1, yPercent: 0, autoAlpha: 1, duration: 0.24, ease: 'power4.in' }, 0)
        .call(() => { if (!tl.reversed()) shake(i === 3 ? 16 : 10); }, null, 0.24);
      stages.push({ th: 0.56 + i * 0.075, tl, on: false });
    });
    const tlEnd = gsap.timeline({ paused: true }).fromTo(end, { y: 26, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.6, ease: 'power3.out' });
    stages.push({ th: 0.87, tl: tlEnd, on: false });
    stages.forEach((s) => s.tl.progress(0));
    void H;
  };
  const update = (p) => { for (const s of stages) { const want = p >= s.th; if (want !== s.on) { s.on = want; if (want) s.tl.timeScale(1).play(); else s.tl.timeScale(2.2).reverse(); } } };
  build();
  const endST = ScrollTrigger.create({ trigger: '.chiusura', start: 'top top', end: () => '+=' + Math.round(window.innerHeight * 2.3), pin, scrub: true, onUpdate: (st) => update(st.progress), onRefresh: (st) => update(st.progress) });
  // "Contatti" e "Parliamone" portano dove i contatti sono già costruiti, non all'inizio della caduta
  $$('a[href="#chiusura"]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); e.stopImmediatePropagation(); scrollToY(endST.end, false, 1.6); }, true));
  let lw = window.innerWidth;
  window.addEventListener('resize', () => { if (window.innerWidth !== lw) { lw = window.innerWidth; build(); } });
  const on = watch('.chiusura');
  const xTo = gsap.quickTo(wordEl, 'x', { duration: 0.6, ease: 'power3' });
  pointer.onFrame((p) => { if (on.on) xTo(p.sx * (isMobile ? 6 : 18)); });
}

/* =========================================================
   Microinterazioni
   ========================================================= */
if (!rm) {
  if (finePointer) {
    $$('[data-magnet]').forEach((el) => {
      const xTo = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'power3' }), yTo = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'power3' });
      el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * 0.3); yTo((e.clientY - r.top - r.height / 2) * 0.4); });
      el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
    });
  }
  // risposta al clic: il pulsante si schiaccia e torna con una molla
  $$('.ctrl, .btn, .nav__cta').forEach((el) => el.addEventListener('pointerdown', () => gsap.fromTo(el, { scale: 0.86 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1, 0.4)', overwrite: 'auto' })));
  $('.strati').querySelectorAll('.strato').forEach((el) => { el.dataset.cursor = 'Premi'; });
  $('.formati__track').dataset.cursor = 'Trascina';
  $('.coin-wrap').dataset.cursor = 'Gira';
  $('.disc-wrap').dataset.cursor = 'Gira';
  $('#parole').dataset.cursor = 'Clic';
}

autoReveal();
ScrollTrigger.sort();

/* =========================================================
   APERTURA — il caricamento è la prima scena: un foglio cade per ogni decimo caricato, poi la pila diventa la hero
   ========================================================= */


/* ---------- linea dell'intestazione: dopo l'apertura segna quanto della pagina hai letto (parte da 1/10, il primo foglio) ---------- */
const rule = $('.nav__rule');
const ruleAt = () => { const h = document.documentElement.scrollHeight - window.innerHeight; return 0.1 + 0.9 * clamp(h > 0 ? window.scrollY / h : 0); };
let ruleLive = false;
const ruleTick = () => { if (ruleLive) rule.style.transform = `scaleX(${ruleAt().toFixed(4)})`; };
window.addEventListener('scroll', ruleTick, { passive: true });

const counter = counterEl, digits = $$('b', counter), load = $('.hero__load'), loadTxt = $('.hero__loadtxt'), pct = $('.hero__pct'), skip = $('.hero__skip');
const navParts = [$('.nav__logo'), $('.nav__links'), $('.nav__cta')];
const ctrlBtns = $$('.ctrl'), titleLines = $$('.hero__title .ln > span'), lead = $('.hero__lead'), leadTxt = $('.hero__lead > span');
const letters = $$('span', word);
const topNav = sheets[N - 1] && $('.ms__nav', sheets[N - 1]);       // il foglio in cima alla pila di carico
let morph = null;
/** riquadro a schermo di un foglio: dalla lastra 3D se c'è, altrimenti dal foglio CSS */
const sheetRect = (i, part) => (D3 && D3.rect(i)) || (part || sheets[i]).getBoundingClientRect();

/** Stato finale dell'interfaccia: lo stesso sia a fine apertura sia saltandola. */
function settleUI() {
  gsap.set(letters, { clearProps: 'transform', autoAlpha: 1 });
  gsap.set([counter, load, skip, pct], { autoAlpha: 0 });
  gsap.set(navParts, { clearProps: 'transform', autoAlpha: 1 });
  gsap.set(titleLines, { yPercent: 0 });
  gsap.set(lead, { autoAlpha: 1 });
  gsap.set(ctrlBtns, { clearProps: 'transform', autoAlpha: 1 });
  gsap.set(rule, { autoAlpha: 1, transformOrigin: '0% 50%', scaleX: ruleAt() });
  if (topNav) topNav.style.visibility = '';
  if (morph) { morph.remove(); morph = null; }
  ruleLive = true;
}

function ready() {
  introOn = false;
  root.classList.remove('is-opening');
  settleUI();
  root.classList.add('is-in', 'is-ready');
  deck.classList.add('is-clip');
  gsap.globalTimeline.timeScale(1);
  if (lenis) lenis.start();
  ScrollTrigger.refresh();
  ruleTick();
}

if (rm) {
  // versione breve: niente coreografia, ma la percentuale di caricamento è già la linea dell'intestazione
  root.classList.add('is-in');
  const fonts = document.fonts;
  gsap.set(rule, { transformOrigin: '0% 50%', scaleX: 0 });
  let k = 0;
  const step = () => { k++; if (!ruleLive) rule.style.transform = `scaleX(${(k / 2).toFixed(3)})`; };
  [fonts ? fonts.ready : null, new Promise((r) => { if (document.readyState === 'complete') r(); else window.addEventListener('load', r, { once: true }); })].forEach((t) => Promise.resolve(t).catch(() => {}).then(step));
  const done = () => { if (ruleLive) return; ruleLive = true; ScrollTrigger.refresh(); root.classList.add('is-ready'); gsap.to(rule, { scaleX: ruleAt(), duration: 0.4, ease: 'power2.out' }); };
  (fonts ? fonts.ready : Promise.resolve()).finally(() => setTimeout(done, 350));
  setTimeout(done, 1500);
} else {
  const L = { frac: 0, force: false, next: 0, done: false };

  // stato iniziale: l'interfaccia non c'è ancora, nascerà dagli elementi del caricamento
  gsap.set(navParts, { autoAlpha: 0 });
  gsap.set(rule, { autoAlpha: 0 });
  gsap.set(ctrlBtns, { autoAlpha: 0 });
  gsap.set(titleLines, { yPercent: 115 });
  gsap.set(lead, { autoAlpha: 0 });
  gsap.set(letters, { autoAlpha: 0 });
  gsap.set([counter, load], { visibility: 'visible' });
  root.classList.add('is-in', 'is-opening');

  const out = gsap.timeline({ paused: true, onComplete: ready });
  const centerOf = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  const SCR = 'PILA0123456789/·';
  const scramble = (src, dst, p) => {
    const n = dst.length, k = Math.floor(p * n);
    let o = dst.slice(0, k);
    for (let j = k; j < Math.min(n, k + 3); j++) o += dst[j] === ' ' ? ' ' : SCR[(Math.random() * SCR.length) | 0];
    return o + src.slice(Math.min(src.length, k + 3), Math.max(k + 3, Math.round(src.length * (1 - p))));
  };

  const buildOut = () => {
    const vw = window.innerWidth;
    const hr = hero.getBoundingClientRect();

    // 1. le cifre del contatore ruotano come un contachilometri e diventano la P e la A di PILA, volando al loro posto
    const pairs = [[digits[0], letters[0], 'P'], [digits[1], letters[3], 'A']];
    const fly = pairs.map(([d, l, ch]) => {
      const a = centerOf(d.getBoundingClientRect()), b = centerOf(l.getBoundingClientRect());
      d.innerHTML = `<span class="roll"><span>${d.textContent}</span><span>${ch}</span></span>`;
      return { x: b.x - a.x, y: b.y - a.y };
    });
    const rolls = digits.map((d) => d.firstElementChild);

    // 2. "Impilo i lavori" diventa la riga sotto il titolo: si sposta al suo posto e le lettere si rimescolano
    const lr = leadTxt.getBoundingClientRect(), sr = loadTxt.getBoundingClientRect();
    morph = document.createElement('p');
    morph.className = 'hero__morph'; morph.setAttribute('aria-hidden', 'true');
    morph.style.width = `${Math.ceil(lr.width) + 1}px`;
    const top0 = sr.top - hr.top + (sr.height - 12 * 1.4) / 2;
    morph.style.left = `${(sr.left - hr.left).toFixed(1)}px`; morph.style.top = `${top0.toFixed(1)}px`;
    const src = loadTxt.textContent, dst = leadTxt.textContent;
    morph.textContent = src;
    hero.appendChild(morph);
    const mv = { p: 0 };

    // 3. la percentuale si schiaccia in una linea, sale all'intestazione e si srotola: diventa la sua linea
    const pr = pct.getBoundingClientRect();
    const rl = rule.offsetLeft, rw = rule.offsetWidth, rb = rule.offsetTop + rule.offsetHeight;

    // 4. intestazione: si stacca dal bordo superiore del foglio in cima alla pila
    const tr = sheetRect(N - 1, topNav);
    const s = tr.width / vw;
    const navFrom = navParts.map((el) => {
      const r = el.getBoundingClientRect();
      if (!r.width) return null;
      const c = centerOf(r);
      return { el, x: tr.left + c.x * s - c.x, y: tr.top + c.y * s - c.y, s };
    }).filter(Boolean);

    out
      // anticipo: la pila si schiaccia, le cifre cominciano a girare
      .to(S, { press: 2.4, duration: 0.3, ease: 'power2.in' }, 0)
      .to(rolls, { yPercent: -50, duration: 0.6, ease: 'power3.inOut', stagger: 0.07 }, 0.04)
      .to(digits, { x: (i) => fly[i].x, y: (i) => fly[i].y, duration: 0.85, ease: 'expo.inOut' }, 0)
      .set([loadTxt, skip], { autoAlpha: 0 }, 0)
      .to(mv, { p: 1, duration: 0.95, ease: 'power2.inOut', onUpdate: () => { if (morph) morph.textContent = scramble(src, dst, mv.p); } }, 0.05)
      .to(morph, { x: lr.left - sr.left, y: lr.top - hr.top - top0, duration: 0.95, ease: 'expo.inOut' }, 0.05)
      .to(pct, { scaleY: 0.16, scaleX: 1.4, transformOrigin: '100% 100%', duration: 0.22, ease: 'power2.in' }, 0)
      .to(pct, { x: rl + rw - pr.right, y: rb - pr.bottom, duration: 0.5, ease: 'expo.inOut' }, 0.2)
      .set(pct, { autoAlpha: 0 }, 0.7)
      .fromTo(rule, { autoAlpha: 1, transformOrigin: '100% 50%', scaleX: (pr.width * 1.4) / rw }, { scaleX: 1, duration: 0.55, ease: 'power3.inOut', immediateRender: false }, 0.7)
      // colpo: la pila scatta in prospettiva; dal foglio in cima si stacca l'intestazione
      .to(S, { press: 0, duration: 0.2 }, 0.3)
      .to(S, { pile: 0, duration: 1.2, ease: 'expo.out' }, 0.3)
      .fromTo(deck, { y: isMobile ? 10 : 18 }, { y: 0, duration: 0.8, ease: 'elastic.out(1, 0.38)' }, 0.3)
      .call(() => { if (topNav && !D3) topNav.style.visibility = 'hidden'; }, null, 0.28)
      .fromTo(navFrom.map((n) => n.el), { x: (i) => navFrom[i].x, y: (i) => navFrom[i].y, scale: (i) => navFrom[i].s, rotationX: -70, transformPerspective: 500, transformOrigin: '50% 0%', autoAlpha: 1 },
        { x: 0, y: 0, scale: 1, rotationX: 0, duration: 1.0, ease: 'expo.out', stagger: 0.07, immediateRender: false }, 0.28)
      // le cifre, ormai lettere, passano il testimone alle lettere vere; I e L escono da dietro la pila
      .set([letters[0], letters[3]], { autoAlpha: 1 }, 0.86)
      .set(counter, { autoAlpha: 0 }, 0.86)
      .fromTo([letters[1], letters[2]], { x: (i, el) => { const r = el.getBoundingClientRect(); return vw / 2 - (r.left + r.width / 2); }, scale: 0.2, autoAlpha: 1 },
        { x: 0, scale: 1, duration: 0.9, ease: 'back.out(1.5)', stagger: 0.07, immediateRender: false }, 0.5)
      // la riga arrivata al suo posto diventa testo vero; il titolo sale da lei
      .call(() => { gsap.set(lead, { autoAlpha: 1 }); if (morph) { morph.remove(); morph = null; } }, null, 1.0)
      .call(() => root.classList.remove('is-opening'), null, 0.86)
      .to(titleLines, { yPercent: 0, duration: 0.8, ease: 'power4.out', stagger: 0.09 }, 0.92)
      // la linea si riavvolge fino a 1/10: il primo foglio della pila
      .set(rule, { transformOrigin: '0% 50%' }, 1.26)
      .to(rule, { scaleX: 0.1, duration: 0.7, ease: 'power3.inOut' }, 1.3)
      // i comandi escono dallo spessore del foglio davanti, in basso a destra
      .call(() => {
        const e = sheetRect(0);
        ctrlBtns.forEach((b, i) => {
          const r = b.getBoundingClientRect();
          gsap.fromTo(b, { x: e.right - 12 - r.left - (1 - i) * 8, y: e.bottom - 8 - r.top, scaleX: 0.3, scaleY: 0.12, transformOrigin: '0% 50%', autoAlpha: 1 },
            { x: 0, y: 0, scaleX: 1, scaleY: 1, duration: 0.75, delay: i * 0.08, ease: 'back.out(1.5)' });
        });
      }, null, 1.0)
      .to({}, { duration: 0.1 }, 1.95);
  };

  const land = (i) => {
    S.landed = i + 1;
    const n = pad2(i + 1);
    digits[0].textContent = n[0]; digits[1].textContent = n[1];
    pct.textContent = `${(i + 1) * 10}%`;
    gsap.fromTo(digits[1], { yPercent: -7 }, { yPercent: 0, duration: 0.3, ease: 'back.out(3)', overwrite: true });
    if (n[1] === '0') gsap.fromTo(digits[0], { yPercent: -7 }, { yPercent: 0, duration: 0.3, ease: 'back.out(3)', overwrite: true });
    gsap.fromTo(S, { hit: 1 }, { hit: 0, duration: 0.32, ease: 'power2.out', overwrite: 'auto' });
  };
  const dropNext = () => {
    if (L.done) return;
    if (L.next >= N) { gsap.delayedCall(0.42, () => { if (!L.done) { L.done = true; buildOut(); out.play(); } }); return; }
    // un foglio cade solo quando è davvero caricato: la sua immagine (texture della lastra) e il decimo di font e pagina
    if (L.force || (texReady[L.next] && L.frac * N >= L.next + 1 - 0.001)) {
      const i = L.next++, d = D[i];
      d.on = true;
      gsap.to(d, { k: 1, duration: 0.6, ease: 'bounce.out' });
      gsap.to(d, { kr: 1, duration: 0.5, ease: 'power2.out' });
      gsap.delayedCall(0.6 * 0.364, land, [i]);
      gsap.delayedCall(0.15, dropNext);
    } else gsap.delayedCall(0.05, dropNext);
  };
  const finish = () => {                           // salto immediato: tutto al suo posto
    if (!introOn) return;
    L.done = true;
    gsap.killTweensOf(D); gsap.killTweensOf(dropNext); gsap.killTweensOf(land);
    D.forEach((d) => { d.on = true; d.k = 1; d.kr = 1; });
    S.landed = N;
    out.kill();
    gsap.killTweensOf([S, deck, ...digits, pct, rule, ...navParts, ...letters, ...titleLines, ...ctrlBtns]);
    S.press = 0; S.pile = 0; gsap.set(deck, { y: 0 });
    ready();
  };

  if (window.scrollY > 8) {
    // pagina riaperta a metà: niente apertura
    D.forEach((d) => { d.on = true; d.k = 1; d.kr = 1; });
    S.pile = 0;
    ready();
  } else {
    introOn = true;
    if (lenis) lenis.stop();
    const fonts = document.fonts;
    const tasks = [
      fonts ? fonts.ready : null,
      fonts ? fonts.load('800 80px Archivo') : null,
      fonts ? fonts.load('400 12px "DM Mono"') : null,
      fonts ? fonts.load('400 40px "Instrument Serif"') : null,
      fonts ? fonts.load('800 40px Unbounded') : null,
      mod3D,
      new Promise((res) => { if (document.readyState === 'complete') res(); else window.addEventListener('load', res, { once: true }); }),
    ];
    let done = 0;
    tasks.forEach((t) => Promise.resolve(t).catch(() => {}).then(() => { done++; L.frac = done / tasks.length; }));
    setTimeout(() => { L.force = true; }, 6000);
    setTimeout(() => { if (introOn) finish(); }, 8000);
    gsap.delayedCall(0.15, dropNext);
    gsap.delayedCall(2.6, () => { if (introOn && !L.done) gsap.set(skip, { visibility: 'visible' }); });
    // saltabile: un clic, un tasto o la rotella accelerano tutto; uno scroll vero porta subito alla hero
    const fast = () => { if (introOn) gsap.globalTimeline.timeScale(5); };
    ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((ev) => window.addEventListener(ev, fast, { passive: true }));
    window.addEventListener('scroll', () => { if (introOn && window.scrollY > 4) finish(); }, { passive: true });
  }
}
