// ECO — cuffie di fantasia (Flat Depth Collection Vol. 03, passata "wow")
// Un foglio piatto fatto di piani, più un oggetto vero: la cuffia è un modello 3D costruito in codice (eco3d.js)
// che attraversa tutta la pagina su un canvas fisso. Ogni scena dice dove sta la cuffia in pixel (una "posa"):
// cambiando scena la cuffia vola dalla posa vecchia alla nuova, restando lo stesso oggetto.
import {
  gsap, ScrollTrigger, smoothScroll, createPointer, depthLayers, splitText, autoReveal,
  progress, preload, customCursor, clamp, lerp, span, ease, finePointer, reducedMotion,
} from './_shared/engine/flat/index.js';

const q = (s, r = document) => r.querySelector(s);
const qa = (s, r = document) => [...r.querySelectorAll(s)];
const backOut = (t) => { const c = 1.70158; const u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; };
const easeIn = (t) => t * t * t;
const easeOut = (t) => 1 - (1 - t) * (1 - t);
const TAU = Math.PI * 2;
const small = window.matchMedia('(max-width: 760px), (max-aspect-ratio: 1/1)').matches;
const root = document.documentElement;

/** Scrive una transform composta (solo translate/scale/rotate: resta sul compositor). */
function T(el, x, y, s = 1, r = 0) {
  el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${s.toFixed(4)})${r ? ` rotate(${r.toFixed(2)}deg)` : ''}`;
}

const pointer = createPointer({ smooth: 0.085 });
const lenis = smoothScroll();
const cursor = customCursor();

/* ---------- visibilità: ogni scena aggiorna i propri piani solo quando è a schermo ---------- */
const seen = new Map();
const io = new IntersectionObserver((es) => es.forEach((e) => seen.set(e.target.id, e.isIntersecting)), { rootMargin: '10% 0px' });
qa('main section[id]').forEach((s) => { seen.set(s.id, false); io.observe(s); });

/* ---------- tono della nav: segue il colore pieno della scena sotto ---------- */
const nav = q('.nav');
const tone = { base: 'ink', over: null };
const paintNav = () => { const t = tone.over || tone.base; if (nav.dataset.tone !== t) nav.dataset.tone = t; };
qa('main section[data-tone]').forEach((sec) => {
  ScrollTrigger.create({
    trigger: sec, start: 'top 40px', end: 'bottom 40px',
    onToggle: (st) => { if (st.isActive) { tone.sec = sec; tone.base = sec.dataset.tone; tone.over = null; paintNav(); } },
  });
});
const setOver = (id, v) => { if (tone.sec && tone.sec.id === id) { tone.over = v; paintNav(); } };

/* ---------- 3D: caricato a parte, solo se WebGL c'è. Senza, restano le immagini (.fb) ---------- */
let eco = null;
const CY = -0.145, CUPX = 0.98, CUPY = -0.78;      // centro del modello e del padiglione (come in eco3d.js)
const COL = {
  cob: { body: [0.118, 0.31, 0.8], dark: [0.1, 0.1, 0.115] },
  ges: { body: [0.9, 0.875, 0.82], dark: [0.17, 0.17, 0.19] },
  lav: { body: [0.165, 0.165, 0.185], dark: [0.07, 0.07, 0.08] },
};
function webgl() {
  if (new URLSearchParams(location.search).has('nowebgl')) return false;
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
}
const ready3d = !webgl() ? Promise.resolve() : import('./eco3d.js')
  .then((m) => { eco = m.createEco3D(q('#gl'), { mobile: small }); root.classList.add('has-3d'); })
  .catch((e) => { eco = null; console.warn('3D non disponibile, restano le immagini', e); });

const mkPose = () => ({ x: 0, y: 0, s: 100, rx: 0, ry: 0, rz: 0, fx: 0, fy: CY, fz: 0, ex: 0, vis: 1, sh: 0, body: [...COL.cob.body], dark: [...COL.cob.dark] });
const NUM = ['x', 'y', 's', 'rx', 'ry', 'rz', 'fx', 'fy', 'fz', 'ex', 'vis', 'sh'];   // sh: ombra d'appoggio
const poses = {};                                   // id della scena -> funzione che compila la posa
const setCol = (o, a, b = a, k = 0) => { for (let i = 0; i < 3; i++) { o.body[i] = lerp(a.body[i], b.body[i], k); o.dark[i] = lerp(a.dark[i], b.dark[i], k); } };
/** Rettangolo di un elemento come se la sua scena fosse ferma in alto (le scene sono sticky): la cuffia non insegue lo scroll. */
const R = { x: 0, y: 0, w: 0, h: 0 };
function rel(el, stage, clampTop = false) {
  const a = el.getBoundingClientRect(), top = stage.getBoundingClientRect().top;
  R.x = a.left + a.width / 2; R.y = a.top + a.height / 2 - (clampTop ? Math.max(0, top) : top); R.w = a.width; R.h = a.height;
  return R;
}
function stage3d() {
  let active = 'hero', shown = null, tSw = -9, off = 0;
  const cur = mkPose(), from = mkPose(), tgt = mkPose();
  qa('main section[id]').forEach((sec) => {
    ScrollTrigger.create({ trigger: sec, start: 'top 55%', end: 'bottom 55%', onToggle: (st) => { if (st.isActive) active = sec.id; } });
  });
  pointer.onFrame((P, t) => {
    if (!eco) return;
    tgt.rx = tgt.rz = tgt.fx = tgt.fz = tgt.ex = tgt.sh = 0; tgt.fy = CY; tgt.vis = 1;
    setCol(tgt, COL.cob);
    poses[active](tgt, P, t);
    if (active !== shown) {
      if (shown) { NUM.forEach((k) => { from[k] = cur[k]; }); for (let i = 0; i < 3; i++) { from.body[i] = cur.body[i]; from.dark[i] = cur.dark[i]; } tSw = t; }
      off = TAU * Math.round((cur.ry - tgt.ry) / TAU);   // riparte dall'angolo equivalente più vicino
      shown = active;
    }
    tgt.ry += off;
    const k = reducedMotion ? 1 : ease(ease(clamp((t - tSw) / 0.85)));
    NUM.forEach((n) => { cur[n] = lerp(from[n], tgt[n], k); });
    for (let i = 0; i < 3; i++) { cur.body[i] = lerp(from.body[i], tgt.body[i], k); cur.dark[i] = lerp(from.dark[i], tgt.dark[i], k); }
    eco.render(cur);
  });
}

/* ---------- eco tipografica: le copie del titolo salgono e sbiadiscono ---------- */
function echo(el) {
  const main = q('.echo__main', el);
  const reps = qa('.echo__rep', el);
  return (t, p) => {
    const h = main.offsetHeight * 0.86;
    reps.forEach((r, i) => T(r, (p ? p.sx : 0) * (i + 1) * 7, -h * (i + 1) * t + (p ? p.sy : 0) * (i + 1) * 4));
  };
}

/* ---------- 1. HERO ---------- */
function hero() {
  const stage = q('.hero__stage'), sheet = q('.sheet'), line = q('.hero__line');
  const el = {
    line, side: q('.hero__side'), e: q('.glyph--e'), c: q('.glyph--c:not(.glyph--front)'),
    cf: q('.glyph--front'), o: q('.glyph--o'), fig: q('.figure--main'), sh: q('.figure--shadow'), wv: q('.figure--waves'),
    badge: q('.badge'), bench: q('.hero__bench'), copy: qa('.hero__copy > *'),
  };
  const chars = splitText(q('.pl__in', line), 'chars');
  const rings = qa('i', el.wv);
  const st = { vis: 0, live: false, bin: 1, lk: 1, disc: null };   // lk: 0 = cuffia nel disco del loader, 1 = nel tondo   // vis: cuffia 3D, bin: ingresso del banco su mobile
  let U = 14, W = 0, H = 0, SH = 0, cx = 0, cy = 0, S = 8, p = 0, yb = 13.5, ox = 0, oy = 0, cpos = [];
  const measure = () => {
    U = sheet.offsetWidth / 100; W = stage.clientWidth; H = stage.clientHeight; SH = sheet.offsetHeight;
    yb = parseFloat(getComputedStyle(sheet).getPropertyValue('--yb')) || 13.5;
    cx = sheet.offsetLeft + 74.1 * U; cy = H - (yb + 16) * U;
    S = (Math.hypot(W, H) / (32 * U)) * 1.06;
    ox = 54.4 * U; oy = SH - (yb + 13.67) * U;     // il padiglione della figura, in coordinate del foglio
    cpos = chars.map((c) => ({ x: line.offsetLeft + c.offsetLeft + c.offsetWidth / 2, y: line.offsetTop + c.offsetTop + c.offsetHeight / 2 }));
  };
  measure();
  window.addEventListener('resize', measure);
  if (document.fonts) document.fonts.ready.then(measure);
  progress('#hero', (v) => { p = v; });

  /* onde sonore: anelli che partono dal padiglione e spostano ciò che incontrano */
  const DUR = 2.5, wave = rings.map(() => ({ t0: -99 }));
  let now = 0, lastEmit = -99, next = 0;
  const emit = () => { wave[next].t0 = now; next = (next + 1) % wave.length; lastEmit = now; };
  const D = [0, 0];
  function push(x, y) {                               // spinta radiale sommata su tutte le onde vive
    D[0] = D[1] = 0;
    const dx = x - ox, dy = y - oy, d = Math.hypot(dx, dy) || 1;
    for (const w of wave) {
      const age = (now - w.t0) / DUR;
      if (age <= 0 || age >= 1) continue;
      const g = Math.exp(-(((48 * U * easeOut(age) - d) / (7 * U)) ** 2)) * (1 - age);
      D[0] += (dx / d) * g; D[1] += (dy / d) * g;
    }
    return D;
  }
  stage.addEventListener('pointerdown', (e) => { if (st.live && !reducedMotion && !e.target.closest('a, button')) emit(); });

  const k = small ? 13 : 26;
  let charsDirty = false;
  pointer.onFrame((P, t) => {
    now = t;
    if (!seen.get('hero')) return;
    const px = P.sx * k, py = P.sy * k;
    const a = ease(span(p, 0, 0.62));      // la figura viene avanti
    const b = ease(span(p, 0.06, 0.7));    // le lettere si separano
    const z = easeIn(span(p, 0.4, 1));     // il disco diventa la scena dopo
    const waving = st.live && !reducedMotion;
    if (waving && p < 0.22 && t - lastEmit > 2.9) emit();
    const beat = waving ? Math.exp(-(t - lastEmit) * 4.5) : 0;

    const fs = 1 + (small ? 0.95 : 0.5) * a;
    const fx = px * 1.3 - 2 * U * a, fy = py * 1.3 + (small ? 5 : 2.4) * U * a;
    T(el.fig, fx, fy, fs);
    T(el.wv, fx, fy, fs);
    T(el.sh, px * 0.7 - (1.3 + 7.5 * a) * U, py * 0.7 + (0.9 + 4.4 * a) * U, fs * (1 + 0.05 * a));
    rings.forEach((r, i) => {
      const age = (t - wave[i].t0) / DUR;
      if (age <= 0 || age >= 1) { if (r.style.opacity !== '0') r.style.opacity = '0'; return; }
      r.style.opacity = (Math.pow(1 - age, 1.4) * 0.85).toFixed(3);
      r.style.transform = `scale(${(0.08 + 3.2 * easeOut(age)).toFixed(4)})`;
    });
    const ly = SH - (yb + 16) * U;
    let d = push(20.35 * U, ly);
    T(el.e, px * 0.3 - 40 * U * b + d[0] * U, py * 0.3 + d[1] * U, 1, -7 * b - d[0] * 1.6);
    d = push(49.35 * U, ly);
    const cxo = d[0] * 0.7 * U, cyo = d[1] * 0.7 * U;
    T(el.c, px * 0.3 - 3 * U * b + cxo, py * 0.3 + cyo, 1 + 0.12 * a);
    T(el.cf, px * 0.6 - 3 * U * b + cxo, py * 0.6 + cyo, 1 + 0.12 * a);
    d = push(74.1 * U, ly);
    T(el.o, (px * 0.9 + d[0] * 1.3 * U) * (1 - z) + (W / 2 - cx) * z, (py * 0.9 + d[1] * 1.3 * U) * (1 - z) + (H / 2 - cy) * z, (1 + (S - 1) * z) * (1 + 0.035 * beat * (1 - z)));

    // lettere del titolo: l'onda le solleva al passaggio, il puntatore le scosta
    if (waving && p < 0.3) {
      const mx = ((P.sx + 1) / 2) * W - sheet.offsetLeft, my = ((P.sy + 1) / 2) * H, near = 9 * U;
      chars.forEach((c, i) => {
        const cp = cpos[i];
        d = push(cp.x, cp.y);
        let x = d[0] * 0.85 * U, y = d[1] * 0.85 * U;
        if (finePointer && P.active) {
          const ddx = cp.x - mx, ddy = cp.y - my, dist = Math.hypot(ddx, ddy);
          if (dist < near) { const f = ((1 - dist / near) ** 2) * 1.5 * U; x += (ddx / (dist || 1)) * f; y += (ddy / (dist || 1)) * f; }
        }
        c.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
      });
      charsDirty = true;
    } else if (charsDirty) { chars.forEach((c) => { c.style.transform = ''; }); charsDirty = false; }

    const fade = 1 - span(p, 0.02, small ? 0.3 : 0.2);
    // mobile: il banco nero scende via mentre la figura cresce, senza mai scoprire il taglio del busto
    let by = 0;
    if (small) {
      const above = (yb - 19.5) * U - 50.06 * U * (fs - 1) * 0.54 - 5 * U * a;
      by = 40 * U * (1 - clamp((above + 4 * U) / ((yb - 15.5) * U))) + 46 * U * (1 - st.bin);
      T(el.bench, 0, by);
      el.copy.forEach((c) => T(c, 0, by));
    }
    T(el.line, -px * 0.5, -py * 0.5 - 3 * U * (1 - fade));
    T(el.side, -px * 0.3, -py * 0.3);
    d = push(small ? 55 * U : 88.2 * U, SH - (small ? 30.5 : 6.4) * U);
    T(el.badge, px * 2.4 + d[0] * U, py * 2.4 + d[1] * U + (small ? by : 4 * U * (1 - fade)));
    if (st.live) {
      el.line.style.opacity = el.side.style.opacity = el.badge.style.opacity = fade.toFixed(3);
      el.copy.forEach((c) => { c.style.opacity = fade.toFixed(3); c.style.pointerEvents = fade < 0.3 ? 'none' : ''; });
      el.badge.style.pointerEvents = fade < 0.3 ? 'none' : '';
    }
    setOver('hero', z > 0.55 ? 'paper' : null);
  });

  // la cuffia 3D sta nel tondo tratteggiato; scorrendo lo lascia, cambia colore e va dove la aspetta la scena dopo
  poses.hero = (o, P, t) => {
    const r = rel(el.badge, stage), vmin = Math.min(W, H) / 100;
    const fl = ease(span(p, 0.1, 0.9));
    o.x = lerp(r.x, small ? W * 0.5 : W * 0.27, fl);
    o.y = lerp(r.y - r.h * 0.03, small ? H * 0.31 : H * 0.54, fl);
    o.s = lerp(r.h * (small ? 1.02 : 1.2), vmin * 38, fl);
    o.ry = lerp(-0.5 + Math.sin(t * 0.7) * 0.5 + P.sx * 0.5, TAU + Math.PI / 2 - 0.9, fl);
    o.rx = 0.12 * (1 - fl); o.rz = -0.22 * (1 - fl);
    setCol(o, COL.cob, COL.ges, span(p, 0.45, 0.8));
    o.vis = st.vis;
    if (st.lk < 1 && st.disc) {                       // apertura: la cuffia sta nel disco del loader, Gesso sul cobalto
      const d = st.disc(), k = st.lk;
      o.x = lerp(d.x, o.x, k); o.y = lerp(d.y - d.w * 0.1, o.y, k); o.s = lerp(d.w * 0.5, o.s, k);
      o.ry = lerp(-0.62 + Math.sin(t * 1.3) * 0.55, o.ry, k); o.rx = lerp(0.18, o.rx, k); o.rz = lerp(-0.08, o.rz, k);
      setCol(o, COL.ges, COL.cob, k);
    }
  };

  return { el, st, sheet, chars, emit, geom: () => ({ U, W, H, cx, cy }) };
}

/* ---------- apertura: ogni pezzo del loader diventa un pezzo della pagina, niente dissolvenze tra due mondi ----------
   disco cobalto      -> la O dell'hero (stesso elemento)
   cuffia 3D nel disco -> la cuffia 3D nel tondo "Scorri" (stessa istanza, stesso canvas), da Gesso a Cobalto in volo
   anello interno     -> l'anello tratteggiato del tondo
   anelli esterni     -> le onde che escono dal padiglione della figura (atterrano sull'orecchio e ripartono come onda)
   contatore 100      -> l'indice "01" della riga laterale, da cui si srotola il resto della riga
   goccia del disco   -> la O del logo nella nav, da cui la nav si apre a cerchio
   didascalia         -> è già il titolo dell'hero, parcheggiato in piccolo: sale al suo posto; i testi si srotolano da lui
   onda d'urto        -> stampa la E e la C quando le raggiunge */
function opening(h) {
  const loader = q('.loader'), num = q('.loader__num'), rings = qa('.loader__rings i'), shock = q('.loader__shock'), txt = q('.loader__txt');
  const dot = q('.loader__dot');
  const inn = (e) => q('.pl__in', e);
  const oIn = inn(h.el.o), eIn = inn(h.el.e), cIn = [inn(h.el.c), inn(h.el.cf)], figIn = inn(h.el.fig), shIn = inn(h.el.sh);
  const lineIn = inn(h.el.line), badgeIn = inn(h.el.badge), idx = q('.hero__idx'), sideTxt = q('.hero__sidetxt');
  const g = h.geom(), dO = 32 * g.U;
  const S0 = small ? 0.5 : 0.3, S1 = small ? 0.95 : 0.62, MIN = reducedMotion ? 0.5 : 1.6;
  const FS = dO * S0 * 0.24;
  loader.style.setProperty('--do', (dO * S1 * 1.18).toFixed(1) + 'px');
  loader.style.setProperty('--fs', FS.toFixed(1) + 'px');
  const C = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height });

  // stato di partenza: il disco piccolo al centro; il titolo è la didascalia, piccolo e in basso
  gsap.set(num, { xPercent: -50, yPercent: -50 });
  gsap.set(oIn, { x: g.W / 2 - g.cx, y: g.H / 2 - g.cy, scale: S0 });
  const lr = C(lineIn.getBoundingClientRect()), ps = Math.min(small ? 0.42 : 0.5, (small ? 230 : 300) / lr.w);
  gsap.set(lineIn, { x: g.W / 2 - lr.x, y: g.H - (small ? 58 : 76) - lr.y, scale: ps });
  if (!reducedMotion) {
    gsap.set([eIn, ...cIn], { autoAlpha: 0, scale: 2.6 });
    gsap.set([figIn, shIn], { yPercent: 92, autoAlpha: 0 });
  }
  gsap.set(sideTxt, { clipPath: small ? 'inset(0% 100% 0% 0%)' : 'inset(0% 0% 100% 0%)' });
  gsap.set(idx, { autoAlpha: 0 });
  gsap.set(h.el.copy, { clipPath: 'inset(0% 100% 0% 0%)' });
  gsap.set([h.el.fig, h.el.sh, h.el.e, h.el.c, h.el.cf, h.el.side, h.el.badge, h.el.bench, ...h.el.copy, nav], { autoAlpha: 0 });
  gsap.set(h.el.line, { autoAlpha: 1 });
  if (!reducedMotion) h.st.bin = 0;
  h.st.lk = 0;                                   // la cuffia 3D sta nel disco
  h.st.disc = () => C(oIn.getBoundingClientRect());
  root.classList.add('is-in');
  // la cuffia compare nel disco appena il modello è pronto
  ready3d.then(() => { if (eco && h.st.lk < 1) gsap.to(h.st, { vis: 1, duration: reducedMotion ? 0 : 0.7, ease: 'back.out(1.8)' }); });

  // contatore vero: font, immagini dell'hero, modulo 3D e modello
  const tasks = [document.fonts ? document.fonts.ready : null, preload('media/figura.webp'), preload('media/figura-ombra.webp'), ready3d];
  let real = 0, n = 0, shown = 0, step = 0, skip = false, tl = null, over = false, sc = S0;
  tasks.forEach((p) => Promise.resolve(p).finally(() => { n++; real = n / tasks.length; }));
  const t0 = performance.now();

  const pulse = () => {                 // l'onda esce dal disco e torna indietro: è un'eco
    rings.forEach((r, i) => {
      gsap.fromTo(r, { scale: 1 }, { scale: 1.09, duration: 0.2, delay: i * 0.055, ease: 'sine.out', yoyo: true, repeat: 1, overwrite: true });
      gsap.fromTo(r, { scale: 1 }, { scale: 0.965, duration: 0.16, delay: 0.5 + (rings.length - 1 - i) * 0.05, ease: 'sine.out', yoyo: true, repeat: 1, immediateRender: false });
    });
  };
  const finish = () => {
    if (over) return;
    over = true;
    gsap.ticker.remove(tick);
    ['pointerdown', 'keydown', 'wheel', 'touchmove'].forEach((ev) => window.removeEventListener(ev, skipNow));
    window.removeEventListener('scroll', onScroll);
    loader.remove();
    gsap.set([nav, sideTxt, ...h.el.copy], { clearProps: 'clipPath' });
    h.el.line.classList.add('is-live');
    h.st.live = true; h.st.vis = 1; h.st.bin = 1; h.st.lk = 1;
    root.classList.add('is-ready');
    ScrollTrigger.refresh();
  };
  function outro() {
    gsap.killTweensOf(rings);
    gsap.set([h.el.fig, h.el.sh, h.el.e, h.el.c, h.el.cf], { autoAlpha: 1 });
    tl = gsap.timeline({ onComplete: finish });
    const big = !reducedMotion;
    // dove atterrano i pezzi (misurati adesso, a layout fermo)
    const bd = C(badgeIn.getBoundingClientRect()), ir = C(idx.getBoundingClientRect());
    const wv = C(q('i', h.el.wv).getBoundingClientRect()), no = C(q('.nav__o').getBoundingClientRect());
    const ring0 = rings[0].offsetWidth, cx = g.W / 2, cy = g.H / 2;
    const idxFs = parseFloat(getComputedStyle(idx).fontSize);
    gsap.set(badgeIn, { scale: 1, rotation: 0 });

    // 1. anticipo: il disco si stringe, gli anelli esterni rientrano un poco
    tl.to(oIn, { scale: S1 * 0.78, duration: 0.44, ease: 'power2.in' }, 0)
      .to(txt, { autoAlpha: 0, duration: 0.2 }, 0)
      // 2. il disco scatta al suo posto e diventa la O; l'onda d'urto stampa E e C
      .to(oIn, { x: 0, y: 0, scale: 1, duration: 0.95, ease: 'back.out(1.4)' }, 0.46)
      .to(eIn, { autoAlpha: 1, scale: 1, duration: 0.26, ease: 'power3.in' }, 0.6)
      .to(cIn, { autoAlpha: 1, scale: 1, duration: 0.26, ease: 'power3.in' }, 0.8)
      .fromTo(oIn, { scale: 1.06 }, { scale: 1, duration: 0.4, ease: 'power2.out', immediateRender: false }, 1.06);
    if (big) {
      tl.fromTo(shock, { scale: 0.06, opacity: 0.9 }, { scale: 1.5, opacity: 0, duration: 1, ease: 'power2.out' }, 0.46)
        .fromTo(h.sheet, { y: 9 }, { y: 0, duration: 0.4, ease: 'elastic.out(1.4, 0.3)' }, 0.86)
        .fromTo(h.sheet, { x: -8 }, { x: 0, duration: 0.45, ease: 'elastic.out(1.4, 0.3)' }, 1.06);
    }
    // 3. la cuffia 3D esce dal disco e vola nel tondo; l'anello interno la segue e diventa l'anello tratteggiato
    tl.to(h.st, { lk: 1, duration: 1.15, ease: 'power3.inOut' }, 0.05)
      .to(rings[0], { x: bd.x - cx, y: bd.y - cy, scale: (bd.w * 0.94) / ring0, opacity: 1, borderColor: small ? '#eae3d2' : '#111112', duration: 1.05, ease: 'power3.inOut' }, 0.1)
      .set(h.el.badge, { autoAlpha: 1 }, 1.15)
      .set(rings[0], { autoAlpha: 0 }, 1.15);
    // 4. gli anelli esterni volano sull'orecchio della figura, si stringono alla misura di un'onda e ripartono
    rings.slice(1).forEach((r, i) => {
      tl.to(r, { x: wv.x - cx, y: wv.y - cy, scale: (wv.w * 0.08) / r.offsetWidth, opacity: 0.85, duration: 1.0, ease: 'power3.inOut' }, 0.3 + i * 0.07);
    });
    tl.set(rings.slice(1), { autoAlpha: 0 }, 1.5).call(() => h.emit(), null, 1.5)
      // la figura sale da sotto e infila la testa nella C, mentre le onde la raggiungono
      .to([shIn, figIn], { yPercent: 0, autoAlpha: 1, duration: 1.2, ease: 'power4.out', stagger: 0.05 }, 0.75)
      .set(h.el.bench, { autoAlpha: 1 }, 0.9)
      .to(h.st, { bin: 1, duration: 0.9, ease: 'power4.out' }, 0.9);
    // 5. il contatore vola, si gira sul lato e diventa l'indice 01; la riga si srotola dall'indice
    tl.to(num, { x: ir.x - cx, y: ir.y - cy, rotation: small ? 0 : -90, scale: idxFs / FS, color: '#111112', duration: 0.9, ease: 'power3.inOut' }, 0.05)
      .to(num, { scaleY: 0.05, duration: 0.12, ease: 'power2.in' }, 0.38)
      .call(() => { num.textContent = '01'; }, null, 0.5)
      .to(num, { scaleY: idxFs / FS, duration: 0.2, ease: 'back.out(2)' }, 0.5)
      .set(h.el.side, { autoAlpha: 1 }, 0.95)
      .set(idx, { autoAlpha: 1 }, 0.95)
      .set(num, { autoAlpha: 0 }, 0.95)
      .to(sideTxt, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.7, ease: 'power3.out' }, 0.95);
    // 6. una goccia si stacca dal disco e diventa la O del logo; la nav si apre a cerchio da lì
    tl.fromTo(dot, { x: cx - 10, y: cy - 10, scale: (dO * S1 * 0.4) / 20, opacity: 1 },
      { x: no.x - 10, y: no.y - 10, scale: no.w / 20, duration: 0.9, ease: 'power3.inOut' }, 0.2)
      .set(nav, { autoAlpha: 1, clipPath: `circle(${(no.w / 2).toFixed(1)}px at ${no.x.toFixed(1)}px ${no.y.toFixed(1)}px)` }, 1.1)
      .set(dot, { autoAlpha: 0 }, 1.1)
      .to(nav, { clipPath: `circle(${Math.hypot(g.W, 120).toFixed(0)}px at ${no.x.toFixed(1)}px ${no.y.toFixed(1)}px)`, duration: 0.9, ease: 'power3.in' }, 1.1);
    // 7. la didascalia è il titolo: sale al suo posto; i testi dell'hero si srotolano da lui
    tl.to(lineIn, { x: 0, y: 0, scale: 1, duration: 1.0, ease: 'power3.inOut' }, 0.2)
      .set(h.el.copy, { autoAlpha: 1 }, 1.15)
      .to(h.el.copy, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.8, ease: 'power3.out', stagger: 0.12 }, 1.15)
      .set([eIn, ...cIn, figIn, shIn, oIn, lineIn, badgeIn], { clearProps: 'transform' }, 2.2);
    if (reducedMotion) tl.timeScale(2.5);
    if (skip) tl.progress(1);
  }
  function tick() {
    const el = (performance.now() - t0) / 1000;
    if (el > 2.6) loader.classList.add('is-slow');
    const target = el > 6 ? 1 : (skip ? real : Math.min(real, el / MIN));
    shown += (target - shown) * (skip ? 0.5 : 0.14);
    if (target - shown < 0.025) shown = target;
    num.textContent = String(Math.round(shown * 100)).padStart(3, '0');
    if (!tl) {
      sc = S0 + (S1 - S0) * shown;
      gsap.set(oIn, { scale: sc });
      gsap.set(num, { y: dO * sc * 0.3 });        // il numero sta nella parte bassa del disco, sotto la cuffia
    }
    const s = Math.floor(shown * 5 + 0.001);
    if (s > step) { step = s; if (!reducedMotion && !skip) pulse(); }
    if (shown >= 1 && !tl) { gsap.ticker.remove(tick); outro(); }
  }
  function skipNow() { skip = true; if (tl) tl.progress(1); }
  function onScroll() { if (window.scrollY > 6) skipNow(); }
  ['pointerdown', 'keydown', 'wheel', 'touchmove'].forEach((ev) => window.addEventListener(ev, skipNow, { passive: true }));
  window.addEventListener('scroll', onScroll, { passive: true });
  gsap.ticker.add(tick);
  setTimeout(() => { if (!over) { skip = true; real = 1; if (tl) tl.progress(1); } }, 8000);
}

/* ---------- 2. ONDA: cono di dischi piatti, la cuffia al centro ---------- */
function onda() {
  const stage = q('.onda__stage');
  const rings = qa('.onda .ring'), hp = q('.onda__hp'), wipe = q('.onda__wipe'), cone = q('.onda__cone');
  const items = qa('.onda__list li'), kick = q('.onda .kicker'), rips = qa('.onda__rip');
  const setEcho = echo(q('.onda .echo'));
  let p = 0, S = 12, vmin = 9, g = 0, w = 0, bump = 0, born = 0, rip = 0;
  const measure = () => {
    const W = stage.clientWidth, H = stage.clientHeight; vmin = Math.min(W, H) / 100;
    const x = cone.offsetLeft, y = cone.offsetTop;
    S = (Math.max(Math.hypot(x, y), Math.hypot(W - x, y), Math.hypot(x, H - y), Math.hypot(W - x, H - y)) / (10 * vmin)) * 1.05;
  };
  measure();
  window.addEventListener('resize', measure);
  // 0..1/3 la scena entra, poi resta ferma (sticky) fino a 1
  progress('#onda', (v) => { p = v; }, { start: 'top bottom', end: 'bottom bottom' });
  // tocco: parte un'onda dal padiglione e la cuffia sobbalza
  stage.addEventListener('pointerdown', (e) => {
    if (reducedMotion || e.target.closest('a, button')) return;
    const r = rips[rip]; rip = (rip + 1) % rips.length; bump = 1;
    gsap.fromTo(r, { scale: 0.12, opacity: 1 }, { scale: 2.4, opacity: 0, duration: 1.1, ease: 'power2.out', overwrite: true });
  });
  const n = rings.length;
  pointer.onFrame((P) => {
    if (!seen.get('onda')) return;
    g = Math.sin(clamp(span(p, 0.25, 1)) * Math.PI) * vmin * 0.9;   // il cono si sporge e rientra
    let count = 0;
    rings.forEach((r, i) => {
      const j = n - 1 - i, d = i + 1;                               // i = 0 è il disco più lontano
      const sp = span(p, 0.2 + j * 0.07, 0.44 + j * 0.07);
      if (sp > 0.05) count++;
      T(r, P.sx * d * 9 - g * d * 0.8, P.sy * d * 9 + g * d * 0.3, Math.max(0, backOut(sp)));
    });
    if (count > born) bump = 1;                                     // ogni disco che nasce dà un colpo alla cuffia
    born = count;
    bump *= 0.9;
    if (!eco) T(hp, P.sx * 64 - g * 5.6, P.sy * 64 + g * 2.1, Math.max(0, backOut(span(p, 0.06, 0.3))), lerp(-18, 0, ease(span(p, 0.06, 0.34))));
    setEcho(ease(span(p, 0.3, 0.68)), P);
    items.forEach((li, i) => { const t = ease(span(p, 0.42 + i * 0.07, 0.56 + i * 0.07)); li.style.opacity = t.toFixed(3); T(li, 0, 26 * (1 - t)); });
    kick.style.opacity = ease(span(p, 0.22, 0.36)).toFixed(3);
    w = easeIn(span(p, 0.86, 1));
    wipe.style.transform = `scale(${(S * w).toFixed(4)})`;
    setOver('onda', w > 0.5 ? 'night' : null);
  });
  poses.onda = (o, P) => {
    const r = rel(cone, stage);
    o.x = r.x + P.sx * 64 - g * 5.6; o.y = r.y + P.sy * 64 + g * 2.1;
    o.s = vmin * 38 * (1 + 0.09 * bump);
    o.ry = Math.PI / 2 + lerp(-0.9, 0.5, ease(span(p, 0.08, 0.9))) + P.sx * 0.35;
    o.rx = -P.sy * 0.16;
    setCol(o, COL.ges, COL.cob, span(p, 0.88, 1));
  };
}

/* ---------- 3. VOCE: il manifesto si accende, il disco di carta diventa la scena dopo ---------- */
function voce() {
  const stage = q('.voce__stage'), text = q('.voce__text'), rings = q('.voce__rings'), wipe = q('.voce__wipe'), front = q('.voce__front');
  splitText(text, 'words');
  const words = qa('.w', text);
  let lit = -1, p = 0, S = 10;
  const measure = () => {
    const W = stage.clientWidth, H = stage.clientHeight, vmin = Math.min(W, H) / 100;
    const x = wipe.offsetLeft + 10 * vmin, y = wipe.offsetTop + 10 * vmin;
    S = (Math.max(Math.hypot(x, y), Math.hypot(W - x, y), Math.hypot(x, H - y)) / (10 * vmin)) * 1.05;
  };
  measure();
  window.addEventListener('resize', measure);
  if (reducedMotion) words.forEach((w) => w.classList.add('is-lit'));
  // 0..0,4 la scena entra, poi resta ferma fino a 1
  progress('#voce', (v) => {
    p = v;
    if (reducedMotion) return;
    const k = Math.round(span(v, 0.3, 0.78) * words.length);
    if (k === lit) return;
    lit = k;
    words.forEach((w, i) => w.classList.toggle('is-lit', i < k));
  }, { start: 'top bottom', end: 'bottom bottom' });
  pointer.onFrame(() => {
    if (!seen.get('voce')) return;
    const w = easeIn(span(p, 0.84, 1));
    rings.style.transform = `scale(${lerp(0.45, 1, ease(span(p, 0.1, 0.5))).toFixed(4)})`;
    wipe.style.transform = `scale(${(S * w).toFixed(4)})`;
    front.style.opacity = (1 - span(p, 0.85, 0.94)).toFixed(3);
    setOver('voce', w > 0.5 ? 'ink' : null);
  });
  poses.voce = (o, P) => {
    const r = rel(rings, stage);
    o.x = r.x + P.sx * 34; o.y = r.y + P.sy * 34;
    o.s = r.w * 0.37;
    o.ry = Math.PI / 2 + 0.5 + p * 4.4 + P.sx * 0.3;
    o.rx = 0.1 - P.sy * 0.14; o.rz = -0.14;
  };
}

/* ---------- 4. GIRO: rotazione continua a 360°, con scroll, trascinamento a inerzia, frecce ---------- */
function giro() {
  const stage = q('.giro__stage'), obj = q('.giro__obj'), imgs = qa('.giro__turn img'), notes = qa('.giro__notes li');
  const deg = q('.giro__deg span'), floor = q('.giro__floor'), knob = q('.giro__dial b'), dial = q('.giro__dial');
  const arrows = qa('.giro .arrow');
  const s = { drag: 0 };
  let sp = 0, vel = 0, ang = 0, cur = 0, lastDeg = -1, dragging = false, x0 = 0, zoomA = 0, zoomB = 0;
  progress('#giro', (v) => { sp = v; });

  const step = (dir) => { vel = 0; gsap.to(s, { drag: s.drag + dir * Math.PI / 2, duration: reducedMotion ? 0 : 0.8, ease: 'power3.out', overwrite: true }); };
  arrows.forEach((b) => b.addEventListener('click', () => step(+b.dataset.dir)));
  obj.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { step(1); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { step(-1); e.preventDefault(); }
  });
  // trascinamento orizzontale (mouse e dito) con inerzia: lo scroll verticale resta libero (touch-action: pan-y)
  obj.addEventListener('pointerdown', (e) => { dragging = true; x0 = e.clientX; vel = 0; gsap.killTweensOf(s); obj.classList.add('is-drag'); obj.setPointerCapture(e.pointerId); });
  obj.addEventListener('pointermove', (e) => { if (!dragging) return; const d = (e.clientX - x0) * 0.011; x0 = e.clientX; s.drag += d; vel = lerp(vel, d, 0.6); });
  const end = () => { dragging = false; obj.classList.remove('is-drag'); };
  obj.addEventListener('pointerup', end);
  obj.addEventListener('pointercancel', end);

  pointer.onFrame(() => {
    if (!seen.get('giro')) return;
    if (!dragging && Math.abs(vel) > 0.0004) { s.drag += vel; vel *= reducedMotion ? 0 : 0.945; }
    ang = TAU * span(sp, 0.03, 0.97) + s.drag;
    const turn = ((ang % TAU) + TAU) % TAU, d = Math.round((turn * 180) / Math.PI) % 360;
    // punti caldi (seguono lo scroll): la camera si avvicina al piatto-tasto di profilo, poi ai cuscinetti
    zoomA = ease(span(sp, 0.16, 0.25)) * (1 - ease(span(sp, 0.34, 0.43)));
    zoomB = ease(span(sp, 0.56, 0.65)) * (1 - ease(span(sp, 0.74, 0.83)));
    const idx = d < 28 || d >= 335 ? 0 : d < 68 ? 1 : d < 140 ? 2 : 3;
    if (idx !== cur) {
      notes[cur].classList.remove('is-on'); imgs[cur].classList.remove('is-on');
      cur = idx;
      notes[cur].classList.add('is-on'); imgs[cur].classList.add('is-on');
    }
    if (!eco) {                                      // con il 3D l'ombra è quella di contatto, nel canvas
      floor.style.transform = `scaleX(${(0.62 + 0.38 * Math.abs(Math.cos(ang))).toFixed(4)})`;
      floor.style.opacity = (0.16 * (1 - Math.max(zoomA, zoomB))).toFixed(3);
    }
    knob.style.transform = `translate3d(${((turn / TAU) * dial.clientWidth).toFixed(1)}px,0,0)`;
    if (d !== lastDeg) { lastDeg = d; deg.textContent = String(d).padStart(3, '0') + '°'; }
  });
  poses.giro = (o, P) => {
    const r = rel(obj, stage);
    const zoom = 1 + 0.85 * zoomA + 0.6 * zoomB;
    o.x = r.x - (small ? 0 : r.w * 0.1 * zoomB); o.y = r.y + r.h * 0.02;
    o.s = r.h * 0.94 * zoom;
    o.ry = ang; o.rx = 0.1 - P.sy * 0.14 + 0.1 * zoomB;
    o.fx = -CUPX * zoomA + 0.66 * zoomB;
    o.fy = lerp(CY, CUPY, Math.max(zoomA, zoomB));
    o.sh = 1 - Math.max(zoomA, zoomB);             // ombra di contatto sul piano, sparisce nei primi piani
  };
}

/* ---------- 5. COLORI: scorrendo la cuffia gira e cambia colore sul materiale; il fondo entra a cerchio ---------- */
function colori() {
  const sec = q('#colori'), stage = q('.colori__stage'), wipe = q('.colori__wipe'), name = q('.colori__name span'), desc = q('.colori__desc');
  const tag = q('.colori__tag'), imgs = qa('.colori__obj img'), sws = qa('.colori .sw'), frame = q('.colori__frame');
  const C = { paper: '#eae3d2', ink: '#111112', blue: '#1e4fcc' };
  const states = [
    { name: 'Cobalto', desc: 'Il blu della cuffia in copertina. Si vede da lontano.', bg: C.paper, fg: C.ink, disc: C.ink, tone: 'ink', col: COL.cob },
    { name: 'Gesso', desc: 'Chiaro, opaco, un filo caldo. Sta bene con tutto.', bg: C.blue, fg: C.paper, disc: C.ink, tone: 'paper', col: COL.ges },
    { name: 'Lavagna', desc: 'Nero che non riflette. Per chi non vuole farsi notare.', bg: C.ink, fg: C.paper, disc: C.blue, tone: 'night', col: COL.lav },
  ];
  const m = { body: [...COL.cob.body], dark: [...COL.cob.dark], spin: 0 };
  let cur = 0, busy = null, sp = 0;
  const apply = (s) => {
    sec.style.setProperty('--fg', s.fg); sec.style.setProperty('--disc', s.disc);
    sec.dataset.tone = s.tone;
    if (tone.sec === sec) { tone.base = s.tone; paintNav(); }
  };
  function go(i, from) {
    if (i === cur) return;
    const s = states[i], prev = cur, dir = i > prev ? 1 : -1; cur = i;
    sws.forEach((b, k) => { b.classList.toggle('is-on', k === i); b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
    const r = stage.getBoundingClientRect(), fr = from.getBoundingClientRect();
    const x = fr.left + fr.width / 2 - r.left, y = fr.top + fr.height / 2 - r.top;
    const Rr = Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y)) + 20;
    if (busy) { busy.progress(1); }
    sec.style.setProperty('--nbg', s.bg);
    tag.textContent = `0${i + 1} / 03`;
    if (reducedMotion) {
      sec.style.setProperty('--bg', s.bg); apply(s); name.textContent = s.name; desc.textContent = s.desc;
      imgs[prev].classList.remove('is-on'); imgs[i].classList.add('is-on');
      for (let k = 0; k < 3; k++) { m.body[k] = s.col.body[k]; m.dark[k] = s.col.dark[k]; }
      return;
    }
    const st = { r: 0 };
    busy = gsap.timeline({ onComplete: () => { sec.style.setProperty('--bg', s.bg); wipe.style.clipPath = 'circle(0px at 50% 50%)'; busy = null; } });
    busy.to(st, { r: Rr, duration: 0.9, ease: 'power3.inOut', onUpdate: () => { wipe.style.clipPath = `circle(${st.r.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`; } }, 0)
      .call(() => apply(s), null, 0.38)
      .to(name, { yPercent: -110, duration: 0.3, ease: 'power2.in' }, 0)
      .call(() => { name.textContent = s.name; desc.textContent = s.desc; }, null, 0.32)
      .fromTo(name, { yPercent: 110 }, { yPercent: 0, duration: 0.6, ease: 'power4.out' }, 0.34)
      .fromTo(frame, { scale: 0.94 }, { scale: 1, duration: 0.7, ease: 'back.out(2.2)' }, 0.3);
    if (eco) {
      // un giro intero: a metà, quando la cuffia è di taglio, il materiale prende il colore nuovo
      busy.to(m, { spin: m.spin + dir * TAU, duration: 1.15, ease: 'power3.inOut' }, 0)
        .to(m.body, { endArray: s.col.body, duration: 0.34, ease: 'none' }, 0.36)
        .to(m.dark, { endArray: s.col.dark, duration: 0.34, ease: 'none' }, 0.36);
    } else {
      busy.to(imgs[prev], { xPercent: 46, rotation: 26, scale: 0.7, opacity: 0, duration: 0.42, ease: 'power2.in', onComplete: () => imgs[prev].classList.remove('is-on') }, 0)
        .set(imgs[prev], { clearProps: 'all' }, 0.44)
        .fromTo(imgs[i], { xPercent: -60, rotation: -34, scale: 0.55, opacity: 0 }, { xPercent: 0, rotation: 0, scale: 1, opacity: 1, duration: 0.85, ease: 'back.out(1.5)', onStart: () => imgs[i].classList.add('is-on') }, 0.26);
    }
  }
  // lo scroll sceglie il colore (un terzo ciascuno); il campione porta lo scroll al suo terzo
  const trig = progress('#colori', (v) => { sp = v; const i = v < 0.36 ? 0 : v < 0.7 ? 1 : 2; if (i !== cur) go(i, sws[i]); });
  const STOP = [0.14, 0.53, 0.9];
  sws.forEach((b) => b.addEventListener('click', () => {
    const y = trig.start + (trig.end - trig.start) * STOP[+b.dataset.i];
    if (lenis) lenis.scrollTo(y, { duration: 1 }); else window.scrollTo(0, y);
  }));
  poses.colori = (o, P) => {
    const r = rel(frame, stage);
    o.x = r.x + P.sx * 30; o.y = r.y + r.h * 0.03 + P.sy * 20;
    o.s = r.h * 0.96;
    o.ry = -0.6 + sp * 1.1 + m.spin + P.sx * 0.4;
    o.rx = 0.1 - P.sy * 0.14; o.rz = -0.06;
    for (let k = 0; k < 3; k++) { o.body[k] = m.body[k]; o.dark[k] = m.dark[k]; }
  };
}

/* ---------- 6. STRATI: il padiglione si apre davvero lungo il suo asse, poi si ricompone ---------- */
function strati() {
  const stage = q('.strati__stage'), scene = q('.strati__scene'), rig = q('.strati__rig'), layers = qa('.strati .layer');
  const list = qa('.strati__list li'), wipe = q('.strati__wipe');
  // ordine nel DOM: arco, piatto, scocca, driver, griglia, cuscinetto. z in "passi" lungo l'asse dell'orecchio.
  const z = [0.6, 2, 1, 0, -1, -2];
  let sp = 0, e = 0, S = 10;
  const measure = () => {
    const W = stage.clientWidth, H = stage.clientHeight, vmin = Math.min(W, H) / 100;
    const x = wipe.offsetLeft + 10 * vmin, y = wipe.offsetTop + 10 * vmin;
    S = (Math.max(Math.hypot(x, y), Math.hypot(W - x, y), Math.hypot(x, H - y), Math.hypot(W - x, H - y)) / (10 * vmin)) * 1.05;
  };
  measure();
  window.addEventListener('resize', measure);
  progress('#strati', (v) => { sp = v; });
  pointer.onFrame((P) => {
    if (!seen.get('strati')) return;
    e = ease(span(sp, 0.05, 0.6)) * (1 - ease(span(sp, 0.8, 0.93)));
    if (!eco) {
      const size = rig.offsetWidth, gap = size * (small ? 0.3 : 0.4) * e;
      rig.style.transform = `rotateX(${(7 - P.sy * 9).toFixed(2)}deg) rotateY(${(lerp(-24, -57, e) + P.sx * 13).toFixed(2)}deg)`;
      layers.forEach((l, i) => {
        const y = i === 0 ? -size * (0.6 + 0.2 * e) : 0;
        l.style.transform = `translate3d(0,${y.toFixed(1)}px,${(z[i] * gap).toFixed(1)}px)`;
      });
    }
    const k = Math.floor(span(sp, 0.06, 0.6) * (list.length + 0.5));
    list.forEach((li, i) => li.classList.toggle('is-on', i < k));
    wipe.style.transform = `scale(${(S * easeIn(span(sp, 0.9, 1))).toFixed(4)})`;
  });
  poses.strati = (o, P) => {
    const r = rel(scene, stage);
    o.x = r.x - r.w * 0.03 * e; o.y = r.y + r.h * 0.04 * e;
    o.s = Math.min(r.w * 0.66, r.h * 0.74) * lerp(1, small ? 0.8 : 1.02, e);   // aperto è più largo: su mobile si rimpicciolisce
    o.ry = lerp(-0.85, -0.5, e) + P.sx * 0.42;
    o.rx = 0.14 - P.sy * 0.24;
    o.rz = -0.05 * e;
    o.fx = (small ? 0.42 : 0.72) * e; o.fy = lerp(CY, CUPY + (small ? 0.1 : 0.28), e);
    o.ex = e;
    setCol(o, COL.cob, COL.ges, span(sp, 0.92, 1));
    for (let i = 0; i < 3; i++) o.dark[i] = lerp(o.dark[i], 0.26, e);   // sul nero il cuscinetto si schiarisce per staccarsi
  };
}

/* ---------- 7. FINE ---------- */
function fine() {
  const sec = q('#fine'), hp = q('.fine__hp');
  const setEcho = echo(q('.fine .echo'));
  let p = 0;
  progress('#fine', (v) => { p = v; }, { start: 'top 80%', end: 'bottom bottom' });
  pointer.onFrame((P) => { if (seen.get('fine')) setEcho(ease(span(p, 0.35, 1)), P); });
  poses.fine = (o, P) => {
    const r = rel(hp, sec, true), a = ease(span(p, 0.1, 0.85));
    o.x = r.x; o.y = r.y + (small ? r.h * 0.42 : 0); o.s = r.h * (small ? 1.5 : 1.02);
    o.ry = 0.62 + (1 - a) * 2.6 + P.sx * 0.45;
    o.rx = 0.12 - P.sy * 0.14; o.rz = -0.2;
    o.sh = 0.55 * a;
    setCol(o, COL.ges);
  };
  if (reducedMotion) return;
  // senza 3D: la cuffia ritagliata entra ruotando, come prima
  ready3d.then(() => {
    if (eco) return;
    gsap.from(['.fine__hp img', '.fine__shadow img'], {
      xPercent: 90, rotation: 50, ease: 'none',
      scrollTrigger: { trigger: '#fine', start: 'top 85%', end: 'top 12%', scrub: true },
    });
  });
  gsap.from('.fine__copy > p, .fine__copy > .btn', { y: 30, autoAlpha: 0, duration: 0.8, stagger: 0.1, ease: 'power3.out', clearProps: 'transform', scrollTrigger: { trigger: '.fine__copy', start: 'top 70%' } });
}

/* ---------- microinterazioni ---------- */
function micro() {
  // titoli che si inclinano con la velocità dello scroll
  const vels = qa('[data-vel], .echo');
  let last = window.scrollY, sk = 0, on = false;
  if (!reducedMotion) pointer.onFrame(() => {
    const y = window.scrollY, v = clamp((y - last) / 70, -1, 1); last = y;
    sk += (v - sk) * 0.12;
    if (Math.abs(sk) < 0.004) { if (on) { vels.forEach((el) => { el.style.transform = ''; }); on = false; } return; }
    on = true;
    const tr = `skewY(${(sk * -4.5).toFixed(2)}deg)`;
    vels.forEach((el) => { el.style.transform = tr; });
  });
  // cerchio al clic o al tocco
  if (!reducedMotion) {
    const tap = document.createElement('i');
    tap.className = 'tap'; tap.setAttribute('aria-hidden', 'true');
    document.body.appendChild(tap);
    window.addEventListener('pointerdown', (e) => {
      gsap.fromTo(tap, { x: e.clientX, y: e.clientY, scale: 0.15, opacity: 1 }, { scale: 1, opacity: 0, duration: 0.55, ease: 'power2.out', overwrite: true });
    }, { passive: true });
  }
  // cursore: stato "trascina" sulla cuffia, si stringe al clic
  if (cursor) {
    document.addEventListener('pointerover', (e) => cursor.classList.toggle('is-drag', !!(e.target.closest && e.target.closest('[data-drag]'))));
    window.addEventListener('pointerdown', () => cursor.classList.add('is-down'));
    window.addEventListener('pointerup', () => cursor.classList.remove('is-down'));
  }
  // pulsanti magnetici (solo mouse)
  if (!finePointer || reducedMotion) return;
  qa('[data-magnet]').forEach((b) => {
    const x = gsap.quickTo(b, 'x', { duration: 0.5, ease: 'power3' }), y = gsap.quickTo(b, 'y', { duration: 0.5, ease: 'power3' });
    b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * 0.28); y((e.clientY - r.top - r.height / 2) * 0.4); });
    b.addEventListener('pointerleave', () => { x(0); y(0); });
  });
}

const h = hero();
onda();
voce();
giro();
colori();
strati();
fine();
micro();
// piani semplici delle altre scene: [data-depth] segue il puntatore (su touch: deriva autonoma)
depthLayers(q('main'), pointer, { strength: small ? 22 : 26 });
autoReveal(q('main'));
stage3d();          // per ultimo: legge le posizioni dopo che le scene hanno scritto le loro
opening(h);
