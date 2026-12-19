// ECO — cuffie di fantasia (Flat Depth Collection Vol. 03)
// Meccanica: un sandwich di piani piatti. Fondo, lettere, ombra, figura, arco della C, disco, dettaglio.
// Il puntatore fa scorrere i piani a velocità diverse; lo scroll porta la figura verso chi guarda
// e fa crescere il disco fino a diventare la scena successiva.
import {
  gsap, ScrollTrigger, smoothScroll, createPointer, depthLayers, splitText, autoReveal,
  progress, preload, boot, customCursor, clamp, lerp, span, ease, isMobile, finePointer, reducedMotion,
} from './_shared/engine/flat/index.js';

const q = (s, r = document) => r.querySelector(s);
const qa = (s, r = document) => [...r.querySelectorAll(s)];
const backOut = (t) => { const c = 1.70158; const u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; };
const easeIn = (t) => t * t * t;
const small = window.matchMedia('(max-width: 760px), (max-aspect-ratio: 1/1)').matches;

/** Scrive una transform composta (solo translate/scale/rotate: resta sul compositor). */
function T(el, x, y, s = 1, r = 0) {
  el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${s.toFixed(4)})${r ? ` rotate(${r.toFixed(2)}deg)` : ''}`;
}

const pointer = createPointer({ smooth: 0.085 });
smoothScroll();
customCursor();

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

/* ---------- eco tipografica: le copie del titolo salgono e sbiadiscono ---------- */
function echo(root) {
  const main = q('.echo__main', root);
  const reps = qa('.echo__rep', root);
  return (t, p) => {
    const h = main.offsetHeight * 0.86;
    reps.forEach((r, i) => T(r, (p ? p.sx : 0) * (i + 1) * 7, -h * (i + 1) * t + (p ? p.sy : 0) * (i + 1) * 4));
  };
}

/* ---------- 1. HERO ---------- */
function hero() {
  const stage = q('.hero__stage'), sheet = q('.sheet');
  const el = {
    line: q('.hero__line'), side: q('.hero__side'), e: q('.glyph--e'), c: q('.glyph--c:not(.glyph--front)'),
    cf: q('.glyph--front'), o: q('.glyph--o'), fig: q('.figure--main'), sh: q('.figure--shadow'),
    badge: q('.badge'), copy: qa('.hero__copy > *'),
  };
  let U = 14, W = 0, H = 0, cx = 0, cy = 0, S = 8, p = 0;
  const measure = () => {
    U = sheet.offsetWidth / 100; W = stage.clientWidth; H = stage.clientHeight;
    const yb = parseFloat(getComputedStyle(sheet).getPropertyValue('--yb')) || 13.5;
    cx = sheet.offsetLeft + 74.1 * U; cy = H - (yb + 16) * U;
    S = (Math.hypot(W, H) / (32 * U)) * 1.06;
  };
  measure();
  window.addEventListener('resize', measure);
  progress('#hero', (v) => { p = v; });

  const k = small ? 13 : 26;
  pointer.onFrame((P) => {
    if (!seen.get('hero')) return;
    const px = P.sx * k, py = P.sy * k;
    const a = ease(span(p, 0, 0.62));      // la figura viene avanti
    const b = ease(span(p, 0.06, 0.7));    // le lettere si separano
    const t = easeIn(span(p, 0.4, 1));     // il disco diventa la scena dopo
    const fs = 1 + 0.5 * a;
    T(el.fig, px * 1.3 - 2 * U * a, py * 1.3 + 2.4 * U * a, fs);
    T(el.sh, px * 0.7 - (1.3 + 7.5 * a) * U, py * 0.7 + (0.9 + 4.4 * a) * U, fs * (1 + 0.05 * a));
    T(el.e, px * 0.3 - 40 * U * b, py * 0.3, 1, -7 * b);
    T(el.c, px * 0.3 - 3 * U * b, py * 0.3, 1 + 0.12 * a);
    T(el.cf, px * 0.6 - 3 * U * b, py * 0.6, 1 + 0.12 * a);
    T(el.o, px * 0.9 * (1 - t) + (W / 2 - cx) * t, py * 0.9 * (1 - t) + (H / 2 - cy) * t, 1 + (S - 1) * t);
    const fade = 1 - span(p, 0.02, 0.2);
    T(el.line, -px * 0.5, -py * 0.5 - 3 * U * (1 - fade));
    T(el.side, -px * 0.3, -py * 0.3);
    T(el.badge, px * 2.4, py * 2.4 + 4 * U * (1 - fade));
    el.line.style.opacity = el.side.style.opacity = el.badge.style.opacity = fade.toFixed(3);
    el.copy.forEach((c) => { c.style.opacity = fade.toFixed(3); c.style.pointerEvents = fade < 0.3 ? 'none' : ''; });
    el.badge.style.pointerEvents = fade < 0.3 ? 'none' : '';
    if (tone.sec && tone.sec.id === 'hero') { tone.over = t > 0.55 ? 'paper' : null; paintNav(); }
  });

  // entrata: i piani arrivano uno dopo l'altro, dal fondo al davanti
  const chars = splitText(q('.hero__line .pl__in'), small ? 'words' : 'chars');
  return () => {
    if (reducedMotion) return;
    const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
    tl.from([q('.pl__in', el.e), q('.pl__in', el.c), q('.pl__in', el.cf)], { yPercent: 150, duration: 1.1, stagger: { each: 0.09, from: 0 } }, 0)
      .from(q('.pl__in', el.o), { scale: 0, duration: 1, ease: 'back.out(1.5)' }, 0.22)
      .from([q('.pl__in', el.sh), q('.pl__in', el.fig)], { yPercent: 70, duration: 1.25 }, 0.3)
      .from(chars, { yPercent: 115, duration: 0.8, stagger: small ? 0.07 : 0.018 }, 0.45)
      .from(el.copy, { y: 24, autoAlpha: 0, duration: 0.8, stagger: 0.08, clearProps: 'transform,visibility' }, 0.8)
      .from(q('.pl__in', el.badge), { scale: 0, rotation: -120, duration: 1, ease: 'back.out(1.6)' }, 0.85)
      .from(q('.pl__in', el.side), { autoAlpha: 0, duration: 0.6 }, 0.9);
  };
}

/* ---------- 2. ONDA: cono di dischi piatti ---------- */
function onda() {
  const stage = q('.onda__stage');
  const rings = qa('.onda .ring'), hp = q('.onda__hp'), wipe = q('.onda__wipe'), cone = q('.onda__cone');
  const items = qa('.onda__list li'), kick = q('.onda .kicker');
  const setEcho = echo(q('.onda .echo'));
  let p = 0, S = 12, vmin = 9;
  const measure = () => {
    const W = stage.clientWidth, H = stage.clientHeight; vmin = Math.min(W, H) / 100;
    const x = cone.offsetLeft, y = cone.offsetTop;
    S = (Math.max(Math.hypot(x, y), Math.hypot(W - x, y), Math.hypot(x, H - y), Math.hypot(W - x, H - y)) / (10 * vmin)) * 1.05;
  };
  measure();
  window.addEventListener('resize', measure);
  // 0..1/3 la scena entra, poi resta ferma (sticky) fino a 1
  progress('#onda', (v) => { p = v; }, { start: 'top bottom', end: 'bottom bottom' });
  const n = rings.length;
  pointer.onFrame((P) => {
    if (!seen.get('onda')) return;
    const g = Math.sin(clamp(span(p, 0.25, 1)) * Math.PI) * vmin * 0.9;   // il cono si sporge e rientra
    rings.forEach((r, i) => {
      const j = n - 1 - i, d = i + 1;                                     // i = 0 è il disco più lontano
      const s = backOut(span(p, 0.2 + j * 0.07, 0.44 + j * 0.07));
      T(r, P.sx * d * 9 - g * d * 0.8, P.sy * d * 9 + g * d * 0.3, Math.max(0, s));
    });
    T(hp, P.sx * 64 - g * 5.6, P.sy * 64 + g * 2.1, Math.max(0, backOut(span(p, 0.06, 0.3))), lerp(-18, 0, ease(span(p, 0.06, 0.34))));
    setEcho(ease(span(p, 0.3, 0.68)), P);
    items.forEach((li, i) => { const t = ease(span(p, 0.42 + i * 0.07, 0.56 + i * 0.07)); li.style.opacity = t.toFixed(3); T(li, 0, 26 * (1 - t)); });
    kick.style.opacity = ease(span(p, 0.22, 0.36)).toFixed(3);
    const w = easeIn(span(p, 0.86, 1));
    wipe.style.transform = `scale(${(S * w).toFixed(4)})`;
    if (tone.sec && tone.sec.id === 'onda') { tone.over = w > 0.5 ? 'night' : null; paintNav(); }
  });
}

/* ---------- 3. VOCE: il manifesto si accende parola per parola ---------- */
function voce() {
  const text = q('.voce__text');
  splitText(text, 'words');
  const words = qa('.w', text);
  if (reducedMotion) { words.forEach((w) => w.classList.add('is-lit')); return; }
  let lit = -1;
  progress('#voce', (v) => {
    const k = Math.round(span(v, 0.12, 0.8) * words.length);
    if (k === lit) return;
    lit = k;
    words.forEach((w, i) => w.classList.toggle('is-lit', i < k));
  }, { start: 'top 75%', end: 'bottom 85%' });
}

/* ---------- 4. GIRO: quattro viste dello stesso oggetto, scambiate come fotogrammi ---------- */
function giro() {
  const obj = q('.giro__obj'), imgs = qa('.giro__turn img'), notes = qa('.giro__notes li');
  const deg = q('.giro__deg span'), floor = q('.giro__floor'), knob = q('.giro__dial b'), dial = q('.giro__dial');
  const arrows = qa('.giro .arrow');
  const N = imgs.length;
  let sp = 0, off = 0, v = 0, cur = 0, lastDeg = -1, dragging = false;
  const base = () => clamp(sp * 1.12 - 0.04) * (N - 1);
  const bound = () => { off = clamp(base() + off, 0, N - 1) - base(); };
  progress('#giro', (val) => { sp = val; if (!dragging) off *= 0.9; });

  const step = (dir) => { off = clamp(Math.round(base() + off) + dir, 0, N - 1) - base(); };
  arrows.forEach((b) => b.addEventListener('click', () => step(+b.dataset.dir)));
  obj.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { step(1); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { step(-1); e.preventDefault(); }
  });
  // trascinamento orizzontale (mouse e dito): lo scroll verticale resta libero grazie a touch-action: pan-y
  let x0 = 0, off0 = 0;
  obj.addEventListener('pointerdown', (e) => { dragging = true; x0 = e.clientX; off0 = off; obj.classList.add('is-drag'); obj.setPointerCapture(e.pointerId); });
  obj.addEventListener('pointermove', (e) => { if (!dragging) return; off = off0 - ((e.clientX - x0) / obj.clientWidth) * 2.6; bound(); });
  const end = () => { if (!dragging) return; dragging = false; obj.classList.remove('is-drag'); off = Math.round(base() + off) - base(); bound(); };
  obj.addEventListener('pointerup', end);
  obj.addEventListener('pointercancel', end);

  pointer.onFrame(() => {
    if (!seen.get('giro')) return;
    const target = clamp(base() + off, 0, N - 1);
    v += (target - v) * (reducedMotion ? 1 : 0.16);
    const idx = clamp(Math.round(v), 0, N - 1), f = v - idx;
    if (idx !== cur) {
      imgs[cur].classList.remove('is-on'); notes[cur].classList.remove('is-on');
      cur = idx;
      imgs[cur].classList.add('is-on'); notes[cur].classList.add('is-on');
      arrows[0].disabled = cur === 0; arrows[1].disabled = cur === N - 1;
    }
    // a metà tra due viste l'oggetto si stringe: è il momento in cui "gira"
    const sq = 1 - 0.42 * Math.pow(Math.abs(f) * 2, 1.5);
    imgs[cur].style.transform = `translate3d(${(-f * obj.clientWidth * 0.16).toFixed(1)}px,0,0) scaleX(${sq.toFixed(4)})`;
    floor.style.transform = `scaleX(${(0.72 + 0.28 * sq).toFixed(4)})`;
    knob.style.transform = `translate3d(${((v / (N - 1)) * dial.clientWidth).toFixed(1)}px,0,0)`;
    const d = Math.round(v * 45);
    if (d !== lastDeg) { lastDeg = d; deg.textContent = String(d).padStart(3, '0') + '°'; }
  });
  arrows[0].disabled = true;
}

/* ---------- 5. COLORI: tre fogli pieni, il nuovo colore entra a cerchio dal campione scelto ---------- */
function colori() {
  const sec = q('#colori'), wipe = q('.colori__wipe'), name = q('.colori__name span'), desc = q('.colori__desc');
  const tag = q('.colori__tag'), imgs = qa('.colori__obj img'), sws = qa('.colori .sw');
  const C = { paper: '#eae3d2', ink: '#111112', blue: '#1e4fcc' };
  const states = [
    { name: 'Cobalto', desc: 'Il blu della cuffia in copertina. Si vede da lontano.', bg: C.paper, fg: C.ink, disc: C.ink, tone: 'ink' },
    { name: 'Gesso', desc: 'Chiaro, opaco, un filo caldo. Sta bene con tutto.', bg: C.blue, fg: C.paper, disc: C.ink, tone: 'paper' },
    { name: 'Lavagna', desc: 'Nero che non riflette. Per chi non vuole farsi notare.', bg: C.ink, fg: C.paper, disc: C.blue, tone: 'night' },
  ];
  let cur = 0, busy = null;
  const apply = (s) => {
    sec.style.setProperty('--fg', s.fg); sec.style.setProperty('--disc', s.disc);
    sec.dataset.tone = s.tone;
    if (tone.sec === sec) { tone.base = s.tone; paintNav(); }
  };
  function go(i, from) {
    if (i === cur) return;
    const s = states[i], prev = cur; cur = i;
    sws.forEach((b, k) => { b.classList.toggle('is-on', k === i); b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
    const r = sec.getBoundingClientRect(), fr = from.getBoundingClientRect();
    const x = fr.left + fr.width / 2 - r.left, y = fr.top + fr.height / 2 - r.top;
    const R = Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y)) + 20;
    if (busy) { busy.progress(1); }
    sec.style.setProperty('--nbg', s.bg);
    tag.textContent = `0${i + 1} / 03`;
    if (reducedMotion) {
      sec.style.setProperty('--bg', s.bg); apply(s); name.textContent = s.name; desc.textContent = s.desc;
      imgs[prev].classList.remove('is-on'); imgs[i].classList.add('is-on');
      return;
    }
    const st = { r: 0 };
    busy = gsap.timeline({ onComplete: () => { sec.style.setProperty('--bg', s.bg); wipe.style.clipPath = 'circle(0px at 50% 50%)'; busy = null; } });
    busy.to(st, { r: R, duration: 0.9, ease: 'power3.inOut', onUpdate: () => { wipe.style.clipPath = `circle(${st.r.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`; } }, 0)
      .call(() => apply(s), null, 0.38)
      .to(name, { yPercent: -110, duration: 0.3, ease: 'power2.in' }, 0)
      .call(() => { name.textContent = s.name; desc.textContent = s.desc; }, null, 0.32)
      .fromTo(name, { yPercent: 110 }, { yPercent: 0, duration: 0.6, ease: 'power4.out' }, 0.34)
      .to(imgs[prev], { xPercent: 46, rotation: 26, scale: 0.7, opacity: 0, duration: 0.42, ease: 'power2.in', onComplete: () => imgs[prev].classList.remove('is-on') }, 0)
      .set(imgs[prev], { clearProps: 'all' }, 0.44)
      .fromTo(imgs[i], { xPercent: -60, rotation: -34, scale: 0.55, opacity: 0 }, { xPercent: 0, rotation: 0, scale: 1, opacity: 1, duration: 0.85, ease: 'back.out(1.5)', onStart: () => imgs[i].classList.add('is-on') }, 0.26);
  }
  sws.forEach((b) => b.addEventListener('click', () => go(+b.dataset.i, b)));
}

/* ---------- 6. STRATI: il padiglione aperto in dischi piatti, messi in prospettiva ---------- */
function strati() {
  const rig = q('.strati__rig'), layers = qa('.strati .layer'), list = qa('.strati__list li');
  // ordine nel DOM: arco, piatto, scocca, driver, griglia, cuscinetto. z in "passi" lungo l'asse dell'orecchio.
  const z = [0.6, 2, 1, 0, -1, -2];
  let sp = 0;
  progress('#strati', (v) => { sp = v; });
  pointer.onFrame((P) => {
    if (!seen.get('strati')) return;
    const e = ease(span(sp, 0.06, 0.78));
    const size = rig.offsetWidth, gap = size * (small ? 0.3 : 0.4) * e;
    rig.style.transform = `rotateX(${(7 - P.sy * 9).toFixed(2)}deg) rotateY(${(lerp(-24, -57, e) + P.sx * 13).toFixed(2)}deg)`;
    layers.forEach((l, i) => {
      const y = i === 0 ? -size * (0.6 + 0.2 * e) : 0;
      l.style.transform = `translate3d(0,${y.toFixed(1)}px,${(z[i] * gap).toFixed(1)}px)`;
    });
    const k = Math.floor(span(sp, 0.1, 0.8) * (list.length + 0.5));
    list.forEach((li, i) => li.classList.toggle('is-on', i < k || sp > 0.8));
  });
}

/* ---------- 7. FINE ---------- */
function fine() {
  const setEcho = echo(q('.fine .echo'));
  let p = 0;
  progress('#fine', (v) => { p = v; }, { start: 'top 80%', end: 'bottom bottom' });
  pointer.onFrame((P) => { if (seen.get('fine')) setEcho(ease(span(p, 0.35, 1)), P); });
  if (reducedMotion) return;
  gsap.from(['.fine__hp img', '.fine__shadow img'], {
    xPercent: 90, rotation: 50, ease: 'none',
    scrollTrigger: { trigger: '#fine', start: 'top 85%', end: 'top 12%', scrub: true },
  });
  gsap.from('.fine__copy > p, .fine__copy > .btn', { y: 30, autoAlpha: 0, duration: 0.8, stagger: 0.1, ease: 'power3.out', clearProps: 'transform', scrollTrigger: { trigger: '.fine__copy', start: 'top 70%' } });
}

/* ---------- microinterazioni: pulsanti magnetici (solo mouse) ---------- */
function magnets() {
  if (!finePointer || reducedMotion) return;
  qa('[data-magnet]').forEach((b) => {
    const x = gsap.quickTo(b, 'x', { duration: 0.5, ease: 'power3' }), y = gsap.quickTo(b, 'y', { duration: 0.5, ease: 'power3' });
    b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * 0.28); y((e.clientY - r.top - r.height / 2) * 0.4); });
    b.addEventListener('pointerleave', () => { x(0); y(0); });
  });
}

const intro = hero();
onda();
voce();
giro();
colori();
strati();
fine();
magnets();
// piani semplici delle altre scene: [data-depth] segue il puntatore (su touch: deriva autonoma)
depthLayers(q('main'), pointer, { strength: small ? 22 : 26 });
autoReveal(q('main'));

boot([preload('media/figura.webp'), preload('media/figura-ombra.webp'), preload('media/cuffia-trequarti.webp')], { onReady: intro });
