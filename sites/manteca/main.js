// MANTECA — sei coni fotografici, uno per mese. Niente WebGL: foto scontornate con ombra e profondità simulata.
// Apertura: i sei coni in vetrina, a ventaglio. Scorrendo il ventaglio si scioglie in un nastro: ogni cono
// esce di lato e lascia il posto al successivo, mentre il fondo si divide in due tinte e la parola gigante
// del gusto vecchio viene tagliata da quella nuova (la linea di taglio è la stessa per colore e parola).
import { gsap, ScrollTrigger, smoothScroll, reducedMotion, finePointer, clamp } from './_shared/engine/flat/index.js';
import { HERO, GUSTI } from './gusti.js';

const $ = (s, r = document) => r.querySelector(s);
const N = GUSTI.length;
const STATI = [HERO, ...GUSTI];
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };
const mix = (a, b, t) => a + (b - a) * t;

// heroK 0..1 (apertura), f 0..N-1 (mesi), p = posizione sul nastro (0 = vetrina, k+1 = gusto k)
const st = { heroK: 0, f: 0, p: 0, ps: 0, t: 0, hud: -1, ptr: { x: 0, y: 0, sx: 0, sy: 0 }, intro: 0 };
let lenis = null, L = null;

/* ───────────────────────── impaginazione (in px, ricalcolata al resize) ───────────────────────── */
function layout() {
  const w = innerWidth, h = innerHeight, mob = w <= 760 || w / h < 0.8;
  L = { w, h, mob };
  // cono a riposo nei mesi
  L.cH = mob ? h * 0.47 : h * 0.74;
  L.cX = w * 0.5;
  L.cY = mob ? h * 0.38 : h * 0.53;
  // vetrina d'apertura: ventaglio
  L.fH = mob ? h * 0.3 : h * 0.5;
  L.fY = mob ? h * 0.58 : h * 0.6;
  L.fStep = mob ? w * 0.15 : Math.min(w * 0.085, h * 0.17);
  // nastro: distanza tra un cono e il successivo
  L.span = mob ? w * 1.05 : w * 0.62;
  // posti degli ingredienti: x, y (frazioni dello schermo), profondità (<1 dietro, >1 davanti)
  L.slots = mob
    ? [[0.16, 0.15, 0.8], [0.84, 0.13, 0.9], [0.87, 0.43, 1.25], [0.13, 0.47, 1.15], [0.5, 0.07, 0.65], [0.76, 0.62, 0.8]]
    : [[0.33, 0.2, 0.75], [0.64, 0.13, 0.9], [0.7, 0.5, 1.3], [0.37, 0.64, 1.15], [0.78, 0.82, 1.0], [0.58, 0.9, 0.7]];
  L.iS = mob ? w * 0.2 : Math.min(w * 0.095, h * 0.17);
  fitWords();
}

/* ───────────────────────── scena (DOM) ───────────────────────── */
const coni = [], gruppi = [], pans = [];
function build() {
  const scena = $('#scena');
  // due pannelli di fondo, ciascuno con la sua parola gigante: il secondo entra da destra con clip-path
  for (let i = 0; i < 2; i++) {
    const p = document.createElement('div');
    p.className = 'pan';
    p.innerHTML = '<p class="pan__w"><span></span></p>';
    scena.appendChild(p);
    pans.push({ el: p, w: p.firstElementChild, s: p.querySelector('span'), stato: -1 });
  }
  // ingredienti: un gruppo per stato (apertura + sei mesi)
  STATI.forEach((g, k) => {
    gruppi.push(g.ingr.map((n, j) => {
      const im = new Image();
      im.src = `media/i-${n}.webp`; im.alt = ''; im.decoding = 'async';
      im.className = 'ingr';
      scena.appendChild(im);
      return { el: im, seed: k * 7.13 + j * 3.71 };
    }));
  });
  // coni: ombra a terra + foto con ombra portata
  GUSTI.forEach((g) => {
    const w = document.createElement('div');
    w.className = 'cono';
    w.innerHTML = `<i class="cono__ombra"></i><img class="cono__img" src="media/cono-${g.id}.webp" alt="" decoding="async">`;
    scena.appendChild(w);
    coni.push({ el: w, img: w.querySelector('img'), ombra: w.querySelector('i') });
  });
}

function setPan(pan, k) {
  if (pan.stato === k) return;
  pan.stato = k;
  const g = STATI[k];
  pan.el.style.background = g.bg;
  pan.el.style.color = g.word3d;
  pan.s.textContent = g.parola;
  fitWord(pan);
}
function fitWord(pan) {
  if (!L || pan.stato < 0) return;
  // la parola riempie la larghezza, senza superare un terzo dell'altezza
  const n = STATI[pan.stato].parola.length;
  const fs = Math.min(L.h * (L.mob ? 0.2 : 0.34), (L.w * 0.96) / (n * 0.66));
  pan.w.style.fontSize = `${fs}px`;
}
function fitWords() { pans.forEach(fitWord); }

/* ───────────────────────── fotogramma ───────────────────────── */
function frame(_, dt) {
  const d = Math.min(dt || 16, 50) / 1000;
  if (!reducedMotion) st.t += d;
  // posizione sul nastro: apertura (0..1) + mese, con pausa attorno ai valori interi
  const fi = Math.floor(st.f), fr = st.f - fi;
  st.p = st.heroK + fi + sstep(0.22, 0.78, fr);
  st.ps += (st.p - st.ps) * (reducedMotion ? 1 : 0.16);
  if (Math.abs(st.p - st.ps) < 1e-4) st.ps = st.p;
  const p = clamp(st.ps, 0, N);
  st.ptr.sx += (st.ptr.x - st.ptr.sx) * 0.06;
  st.ptr.sy += (st.ptr.y - st.ptr.sy) * 0.06;
  const px = st.ptr.sx, py = st.ptr.sy;

  // fondo e parola: pannello A = stato corrente, pannello B = successivo, che taglia da destra
  const s = Math.min(Math.floor(p), N), tr = p - s;
  setPan(pans[0], s);
  setPan(pans[1], Math.min(s + 1, N));
  const cut = s < N ? tr : 0;
  pans[1].el.style.clipPath = `inset(0 0 0 ${((1 - cut) * 100).toFixed(3)}%)`;
  pans[0].w.style.transform = `translate3d(${(-cut * 14 - px * 1.2).toFixed(2)}vw,${(-py * 0.8).toFixed(2)}vh,0)`;
  pans[1].w.style.transform = `translate3d(${((1 - cut) * 14 - px * 1.2).toFixed(2)}vw,${(-py * 0.8).toFixed(2)}vh,0)`;
  const cur = cut > 0.5 && s < N ? STATI[s + 1] : STATI[s];
  const rs = document.documentElement.style;
  rs.setProperty('--ink', cur.ink);
  rs.setProperty('--bg', cur.bg);
  rs.setProperty('--accent', cur.side);

  // coni
  const hk = clamp(p, 0, 1);
  coni.forEach((c, i) => {
    const ar = c.img.naturalWidth ? c.img.naturalWidth / c.img.naturalHeight : 0.42;
    // sul nastro (off = 0: al centro)
    const off = i + 1 - p;
    let x = L.cX + off * L.span;
    let y = L.cY + Math.abs(off) ** 2 * L.h * 0.05;
    let H = L.cH * (1 - Math.min(Math.abs(off), 1.5) * 0.12);
    let rot = off * 16;
    // in vetrina: ventaglio; ogni cono lascia il ventaglio un attimo dopo il precedente
    const fo = i - (N - 1) / 2;
    const fx = L.cX + fo * L.fStep, fy = L.fY + fo * fo * L.h * 0.012, frot = fo * 7;
    const w = sstep(0.04 + i * 0.07, 0.5 + i * 0.07, hk);
    x = mix(fx, x, w); y = mix(fy, y, w); H = mix(L.fH, H, w); rot = mix(frot, rot, w);
    // ingresso: salgono dal basso uno dopo l'altro
    const ii = sstep(i * 0.08, 0.5 + i * 0.08, st.intro);
    y += (1 - ii) * L.h * 0.9; rot += (1 - ii) * (i % 2 ? 12 : -12);
    // galleggiano; il puntatore li inclina appena in prospettiva
    const bobS = reducedMotion ? 0 : Math.sin(st.t * 1.3 + i * 1.7);
    const bob = bobS * L.h * 0.008;
    const near = Math.max(0, 1 - Math.abs(off) * 1.2) * w + (1 - w);
    const ry = px * 9 * near, rx = -py * 6 * near;
    const W = H * ar;
    const visible = x + W > 0 && x - W < L.w;
    c.el.style.visibility = visible ? 'visible' : 'hidden';
    if (!visible) return;
    c.el.style.width = `${W.toFixed(1)}px`;
    c.el.style.height = `${H.toFixed(1)}px`;
    c.el.style.transform = `translate3d(${(x - W / 2).toFixed(1)}px,${(y - H / 2 + bob).toFixed(1)}px,0) perspective(1400px) rotateY(${ry.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg) rotate(${rot.toFixed(2)}deg)`;
    c.el.style.zIndex = String(20 - Math.round(Math.abs(off) * 3));
    // ombra a terra: si stringe e schiarisce quando il cono sale
    const lift = (bobS + 1) / 2;
    c.ombra.style.transform = `translate3d(${(-rot * 0.9 - px * 10).toFixed(1)}px,0,0) scale(${(1 - lift * 0.12).toFixed(3)})`;
    c.ombra.style.opacity = ((0.55 - lift * 0.12) * w + 0.35 * (1 - w)).toFixed(3);
    c.img.style.filter = `drop-shadow(${(-px * 14 - 6).toFixed(1)}px ${(24 - py * 8).toFixed(1)}px 20px rgba(40,18,10,.3))`;
  });

  // ingredienti: ogni gruppo viaggia col suo stato, con parallasse per profondità
  gruppi.forEach((items, k) => {
    const off = k - p;
    const show = Math.abs(off) <= 1.4 && st.intro > 0.25;
    items.forEach((o, j) => {
      o.el.style.visibility = show ? 'visible' : 'hidden';
      if (!show) return;
      const [sx, sy, dp] = L.slots[j];
      const sz = L.iS * dp;
      const tt = st.t * (0.5 + (o.seed % 1) * 0.4) + o.seed;
      const x = sx * L.w + off * L.w * 1.1 * dp + Math.sin(tt) * L.w * 0.006 - px * 18 * dp;
      let y = sy * L.h + Math.cos(tt * 0.8) * L.h * 0.012 - py * 12 * dp + Math.abs(off) * L.h * 0.18 * (j % 2 ? 1 : -1);
      if (k === 0) y = mix(y, (L.mob ? 0.25 + sy * 0.3 : 0.15 + sy * 0.45) * L.h, 1 - hk); // in apertura: tra il titolo e la vetrina
      const rot = Math.sin(tt * 0.7) * 14 + off * 90 * (j % 2 ? 1 : -1);
      o.el.style.width = `${sz.toFixed(1)}px`;
      o.el.style.transform = `translate3d(${(x - sz / 2).toFixed(1)}px,${(y - sz / 2).toFixed(1)}px,0) rotate(${rot.toFixed(1)}deg)`;
      o.el.style.zIndex = dp > 1.05 ? '30' : '5';
      o.el.style.filter = dp < 0.8 ? 'blur(3px)' : dp > 1.2 ? 'blur(1.5px)' : 'none';
    });
  });

  // HUD: il testo cambia a metà dello scambio
  const idx = clamp(Math.round(p) - 1, 0, N - 1);
  if (p > 0.5 && idx !== st.hud) { fillHud(idx, true); st.hud = idx; }
}

/* ───────────────────────── HUD ───────────────────────── */
function buildHud() {
  $('#mesi').innerHTML = GUSTI.map((g, i) => `<li><button type="button" data-k="${i}" aria-label="${g.mese}: ${g.nome}"><i style="--c:${g.scoop.color}"></i><span>${g.mese.slice(0, 3)}</span></button></li>`).join('');
  $('#mesi').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) goTo(+b.dataset.k); });
  $('#prev').addEventListener('click', () => goTo(st.hud - 1 < 0 ? N - 1 : st.hud - 1));
  $('#next').addEventListener('click', () => goTo((Math.max(0, st.hud) + 1) % N));
}
const tempObj = { v: -12 };
function fillHud(k, animate) {
  const g = GUSTI[k];
  const apply = () => {
    $('#hMese').textContent = g.mese;
    $('#hN').textContent = String(k + 1).padStart(2, '0');
    $('#hNome').textContent = g.nome;
    $('#hFrase').textContent = g.frase;
    $('#hTesto').textContent = g.testo;
    $('#hCono').textContent = g.cono;
    $('#hBase').textContent = g.base;
    $('#hIngr').innerHTML = g.ingredienti.map((t) => `<li>${t}</li>`).join('');
    document.querySelectorAll('#mesi button').forEach((b, i) => b.setAttribute('aria-current', i === k ? 'true' : 'false'));
  };
  gsap.to(tempObj, { v: g.temp, duration: reducedMotion || !animate ? 0 : 0.9, ease: 'power2.out', onUpdate: () => { $('#hTemp').textContent = String(Math.round(tempObj.v)); } });
  if (!animate || reducedMotion) { apply(); return; }
  // il testo esce a sinistra con il cono vecchio ed entra da destra con quello nuovo
  const els = ['#hNome', '#hFrase', '#hCono'];
  gsap.killTweensOf(els);
  gsap.to(els, { xPercent: -30, opacity: 0, duration: 0.2, ease: 'power2.in', stagger: 0.03, onComplete: () => {
    apply();
    gsap.fromTo(els, { xPercent: 30, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 0.6, ease: 'power3.out', stagger: 0.05 });
  } });
}

/* ───────────────────────── scroll ───────────────────────── */
// il mese k è a riposo quando f = k; f = progresso · (N − 0,5) − 0,25: primo e ultimo hanno una pausa
function sectionY(k) {
  const s = $('.gusti');
  const top = s.getBoundingClientRect().top + scrollY;
  return top + (s.offsetHeight - innerHeight) * ((k + 0.25) / (N - 0.5));
}
function goTo(k) {
  const y = sectionY(k);
  if (lenis) lenis.scrollTo(y, { duration: 1.4 }); else scrollTo({ top: y, behavior: reducedMotion ? 'auto' : 'smooth' });
}
function setupScroll() {
  ScrollTrigger.create({ trigger: '.banco', start: 'top top', end: 'bottom top', onUpdate: (s) => { st.heroK = s.progress; } });
  ScrollTrigger.create({
    trigger: '.gusti', start: 'top top', end: 'bottom bottom',
    onUpdate: (s) => { st.f = clamp(s.progress * (N - 0.5) - 0.25, 0, N - 1); },
  });
  ScrollTrigger.create({ trigger: '.gusti', start: 'top 55%', end: 'bottom bottom', onToggle: (s) => $('#hud').classList.toggle('is-on', s.isActive) });
}

/* ───────────────────────── avvio ───────────────────────── */
async function start() {
  build();
  buildHud();
  layout();
  setPan(pans[0], 0); setPan(pans[1], 1);
  const ldT = $('#ldT'), bar = $('#ldBar');
  const prog = (q) => { const v = Math.round(20 - q * 32); ldT.textContent = v > 0 ? `+${v}` : String(v); bar.style.transform = `scaleX(${q})`; };
  // il termometro scende mentre arrivano le foto dei coni
  const imgs = coni.map((c) => c.img);
  let done = 0;
  await Promise.all([
    document.fonts ? document.fonts.ready : Promise.resolve(),
    ...imgs.map((im) => (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(() => prog(++done / imgs.length))),
  ]);
  prog(1);
  fitWords();
  lenis = smoothScroll();
  if (finePointer && !reducedMotion) addEventListener('pointermove', (e) => { st.ptr.x = (e.clientX / innerWidth) * 2 - 1; st.ptr.y = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
  addEventListener('resize', layout);
  fillHud(0, false);
  st.hud = 0;
  setupScroll();
  gsap.ticker.add(frame);
  const ld = $('#loader');
  gsap.to(ld, { clipPath: 'inset(0 0 100% 0)', duration: reducedMotion ? 0.01 : 0.9, delay: 0.25, ease: 'power3.inOut', onComplete: () => ld.remove() });
  gsap.from(['.banco__kicker', '.banco__claim', '.banco__foot', '.nav'], { y: 24, autoAlpha: 0, duration: 0.8, stagger: 0.08, delay: reducedMotion ? 0 : 1.0, ease: 'power3.out' });
  if (reducedMotion) st.intro = 1; else gsap.to(st, { intro: 1, duration: 1.8, delay: 0.5, ease: 'none' });
  requestAnimationFrame(() => ScrollTrigger.refresh());
}
start();
