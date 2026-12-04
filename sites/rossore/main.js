// Rossore — Il rosso prende forma.
// Regia: hero 3D in tempo reale → capitoli 01-03 in video scrubbato (piano sequenza) → 04-06 di nuovo 3D.
// Il rossetto (astuccio, meccanismo, bullet, cappuccio) è costruito in codice: nessun modello esterno.
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, boot, mediaReady,
  webglAvailable, noWebGLFallback, customCursor, particles, isMobile, reducedMotion,
} from './_shared/engine/core.js';

const lenis = smoothScroll();
customCursor();

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// ------------------------------------------------------------------ sfumature (nomi descrittivi, nessun claim)
const SHADES = [
  { name: 'Ciliegia', color: '#a8132c', bg: '#ecbfc1', fin: 'Satinata', mood: 'Rosso pieno, sottotono freddo', rough: 0.4, clear: 0.35 },
  { name: 'Rosa antico', color: '#b4546a', bg: '#f1d0d3', fin: 'Cremosa', mood: 'Rosa polveroso, caldo e morbido', rough: 0.3, clear: 0.6 },
  { name: 'Nude cipria', color: '#c08474', bg: '#f0dacf', fin: 'Opaca', mood: 'Il colore delle labbra, un tono sopra', rough: 0.72, clear: 0 },
  { name: 'Prugna', color: '#5a1830', bg: '#dbb5c1', fin: 'Lucida', mood: 'Profondo, quasi nero nella luce bassa', rough: 0.16, clear: 1 },
];
const shadeCol = SHADES.map((s) => new THREE.Color(s.color));
const shadeBg = SHADES.map((s) => new THREE.Color(s.bg));

// ------------------------------------------------------------------ stato dello scroll (target T, valori smussati P)
const T = { hero: 0, proc: 0, formaIn: 0, forma: 0, shadesIn: 0, shades: 0, gestoIn: 0 };
const P = { ...T };
const S = { intro: 0, flood: 0 };

// ------------------------------------------------------------------ pin (in ordine di pagina, prima di tutto il resto)
ScrollTrigger.create({
  trigger: '#hero', start: 'top top', end: () => '+=' + innerHeight * 0.8, pin: true,
  onUpdate: (s) => { T.hero = s.progress; },
});

const procTl = gsap.timeline({
  defaults: { ease: 'none' },
  scrollTrigger: {
    trigger: '#processo', start: 'top top', end: () => '+=' + innerHeight * 6, pin: true, scrub: true,
    onUpdate: (s) => { T.proc = s.progress; },
  },
});

ScrollTrigger.create({
  trigger: '#forma', start: 'top top', end: () => '+=' + innerHeight * 2.2, pin: true,
  onUpdate: (s) => { T.forma = s.progress; },
});
ScrollTrigger.create({
  trigger: '#sfumature', start: 'top top', end: () => '+=' + innerHeight * 4, pin: true,
  onUpdate: (s) => { T.shades = s.progress; },
});

const enter = (sel, key) => ScrollTrigger.create({
  trigger: sel, start: 'top bottom', end: 'top top',
  onUpdate: (s) => { T[key] = s.progress; }, onRefresh: (s) => { T[key] = s.progress; },
});
enter('#forma', 'formaIn');
enter('#sfumature', 'shadesIn');
enter('#gesto', 'gestoIn');

// ------------------------------------------------------------------ HERO: tipografia
const heroLines = $$('.hero__title .line > span');
gsap.set(heroLines, { yPercent: 115, rotate: 5 });
gsap.set(['.hero__foot', '.counter'], { autoAlpha: 0, y: 24 });
gsap.to('.hero__title', { yPercent: -18, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: () => '+=' + innerHeight * 1.6, scrub: true } });
gsap.to('.hero__foot', { opacity: 0, y: -30, ease: 'none', immediateRender: false, scrollTrigger: { trigger: '#hero', start: 'top top', end: () => '+=' + innerHeight * 0.7, scrub: true } });

function intro() {
  const tl = gsap.timeline();
  tl.to(heroLines, { yPercent: 0, rotate: 0, duration: 1.3, stagger: 0.09, ease: 'expo.out' }, 0.1)
    .to(S, { intro: 1, duration: reducedMotion ? 0.01 : 2.4, ease: 'power3.inOut' }, 0)
    .to(['.hero__foot', '.counter'], { autoAlpha: 1, y: 0, duration: 1, stagger: 0.1, ease: 'power3.out' }, 0.7);
}

// ------------------------------------------------------------------ PROCESSO: video scrubbato + testi + colata
const vA = $('.film__v--a');
const vB = $('.film__v--b');
// su mobile le varianti leggere (720 px), stesso piano sequenza
[vA, vB].forEach((v) => { v.src = isMobile ? v.dataset.src.replace('.mp4', '-mobile.mp4') : v.dataset.src; v.pause(); });

procTl.fromTo('.film', { clipPath: 'circle(0% at 50% 56%)' }, { clipPath: 'circle(76% at 50% 56%)', duration: 0.08, ease: 'power2.in' }, 0);
const STEPS = [[0.09, 0.29], [0.31, 0.5], [0.62, 0.87]];
$$('.step').forEach((el, i) => {
  const [a, b] = STEPS[i];
  const lines = $$('.line > span', el);
  const soft = [$('.label', el), $('.step__text', el)];
  procTl.set(el, { visibility: 'visible' }, a)
    .fromTo(lines, { yPercent: 115, rotate: 4 }, { yPercent: 0, rotate: 0, duration: 0.04, stagger: 0.012, ease: 'power3.out' }, a)
    .fromTo(soft, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.03, stagger: 0.01, ease: 'power2.out' }, a + 0.02)
    .to(lines, { yPercent: -115, duration: 0.03, stagger: 0.008, ease: 'power2.in' }, b - 0.035)
    .to(soft, { opacity: 0, y: -14, duration: 0.02 }, b - 0.035)
    .set(el, { visibility: 'hidden' }, b);
});
procTl.to(S, { flood: 1, duration: 0.12, ease: 'power1.in' }, 0.88);
procTl.to({}, { duration: 0.001 }, 0.999);

// pagliuzze in primo piano: terzo piano di parallasse sopra il video
const flecksEl = $('.flecks');
const flecks = Array.from({ length: isMobile ? 6 : 12 }, (_, i) => {
  const d = document.createElement('span');
  d.className = 'fleck';
  const depth = 0.5 + Math.random() * 1.1;
  const size = 4 + depth * 9;
  Object.assign(d.style, {
    width: size + 'px', height: size + 'px', left: Math.random() * 100 + '%', top: 20 + Math.random() * 110 + '%',
    opacity: 0.25 + depth * 0.3, filter: depth > 1.05 ? 'blur(3px)' : 'blur(.6px)',
    background: i % 4 === 0 ? '#c9a46a' : '#a8132c',
  });
  flecksEl.appendChild(d);
  return { el: d, depth, sway: Math.random() * 6.28 };
});

// bordo della colata: un'onda che cambia forma mentre sale
const floodPath = $('.flood__path');
function floodD(h, ph) {
  const W = 1440, H = 900, base = H + 20 - h * (H + 140);
  const amp = 8 + 54 * Math.sin(Math.PI * clamp(h * 1.05));
  let d = `M0 ${H} L0 ${base.toFixed(1)}`;
  for (let i = 1; i <= 36; i++) {
    const x = (i / 36) * W;
    const y = base + amp * Math.sin((x / W) * Math.PI * 3 + ph) + amp * 0.45 * Math.sin((x / W) * Math.PI * 7.2 - ph * 1.4);
    d += ` L${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d + ` L${W} ${H} Z`;
}

// seek di un solo video alla volta, al massimo uno per frame
const A_IN = 0.06, SWAP = 0.52, B_OUT = 0.9;
let shownB = false;
function syncVideo(p) {
  const useB = p >= SWAP;
  if (useB !== shownB) {
    shownB = useB;
    vA.style.visibility = useB ? 'hidden' : 'visible';
    vB.style.visibility = useB ? 'visible' : 'hidden';
  }
  if (p > 0.2 && vB.preload !== 'auto') vB.preload = 'auto';
  const v = useB ? vB : vA;
  if (!v.duration || v.seeking || v.readyState < 1) return;
  const k = useB ? clamp((p - SWAP) / (B_OUT - SWAP)) : clamp((p - A_IN) / (SWAP - A_IN));
  const t = k * (v.duration - 0.05);
  if (Math.abs(v.currentTime - t) > 1 / 48) v.currentTime = t;
}

// ------------------------------------------------------------------ FORMA / SFUMATURE / GESTO: reveal
const revealLines = (sel, trigger, start, end) => gsap.fromTo(`${sel} .line > span`, { yPercent: 115, rotate: 4 }, {
  yPercent: 0, rotate: 0, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger, start, end, scrub: true },
});
revealLines('.forma__copy', '#forma', 'top 55%', 'top 5%');
gsap.fromTo(['.forma__copy .label', '.forma__text'], { opacity: 0, y: 20 }, { opacity: 1, y: 0, stagger: 0.1, scrollTrigger: { trigger: '#forma', start: 'top 40%', end: 'top top', scrub: true } });
gsap.fromTo('.shades__head', { opacity: 0, y: 30 }, { opacity: 1, y: 0, scrollTrigger: { trigger: '#sfumature', start: 'top 50%', end: 'top top', scrub: true } });

const gestoLines = $$('.gesto__title .line > span');
gsap.set(gestoLines, { yPercent: 115, rotate: 4 });
ScrollTrigger.create({
  trigger: '#gesto', start: 'top 45%', once: true,
  onEnter: () => gsap.to(gestoLines, { yPercent: 0, rotate: 0, duration: 1.2, stagger: 0.1, ease: 'expo.out' }),
});
gsap.from(['.gesto__copy .label', '.gesto__text', '.gesto__copy .btn'], {
  opacity: 0, y: 30, stagger: 0.1, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '#gesto', start: 'top 40%' },
});
gsap.from('.card', {
  y: 140, rotate: (i) => [-24, 18, -14][i], opacity: 0, stagger: 0.12, ease: 'power3.out',
  scrollTrigger: { trigger: '#gesto', start: 'top 85%', end: 'top 15%', scrub: 1 },
});

// ------------------------------------------------------------------ microinterazioni
if (!isMobile && matchMedia('(pointer: fine)').matches) {
  $$('[data-magnetic]').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * 0.28);
      yTo((e.clientY - r.top - r.height / 2) * 0.4);
    });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
  $$('[data-tilt]').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = `rotate(var(--r)) rotateY(${px * 22}deg) rotateX(${-py * 22}deg) translateZ(30px)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });
} else if (!reducedMotion) {
  // touch: le card galleggiano piano al posto del tilt
  $$('[data-tilt]').forEach((el, i) => gsap.to(el, { y: -10, duration: 2.4 + i * 0.4, yoyo: true, repeat: -1, ease: 'sine.inOut' }));
}

// pallini delle sfumature: portano lo scroll alla tinta scelta
const shadesST = ScrollTrigger.getAll().find((st) => st.trigger === $('#sfumature') && st.pin);
$$('.shade-dot').forEach((b) => b.addEventListener('click', () => {
  const i = +b.dataset.i;
  const y = shadesST.start + (shadesST.end - shadesST.start) * (i / 4 + 0.06);
  if (lenis) lenis.scrollTo(y, { duration: 1.4 }); else window.scrollTo({ top: y, behavior: 'smooth' });
}));

// ------------------------------------------------------------------ elementi fissi: indice, numero, tipo di ripresa
const railItems = $$('.rail__list li');
const railBar = $('.rail__bar');
const railMode = $('.rail__mode-text');
const railEl = $('.rail');
const counterU = $('.counter__d--u');
const railN = $('.rail__mode-n');
let curCh = 0, curMode = '', curDark = null;
function setChapter(ch) {
  if (ch === curCh) return;
  curCh = ch;
  railItems.forEach((li, i) => li.classList.toggle('is-on', i === ch - 1));
  const li = railItems[ch - 1];
  if (li && li.offsetParent) railBar.style.transform = `translateY(${li.offsetTop + li.offsetHeight / 2 - 8}px)`;
  gsap.to(counterU, { yPercent: -(100 / 7) * ch, duration: 0.9, ease: 'expo.inOut' });
  railN.textContent = '0' + ch;
}
function setMode(video) {
  const m = video ? 'Video scrubbato' : '3D in tempo reale';
  if (m === curMode) return;
  curMode = m;
  railMode.textContent = m;
  railEl.classList.toggle('is-video', video);
}

// ------------------------------------------------------------------ sfumature: DOM
const shadesPin = $('.shades__pin');
const namesTrack = $('.shade-names__track');
const swatchPaths = $$('.swatch__p');
swatchPaths.forEach((p, i) => {
  const len = p.getTotalLength();
  p.style.stroke = SHADES[i].color;
  p.style.strokeDasharray = len;
  p.style.strokeDashoffset = len;
  p._len = len;
});
const finEl = $('.shade-info__fin'), moodEl = $('.shade-info__mood');
const cardShade = $('.card__shade'), cardFin = $('.card__fin');
const dots = $$('.shade-dot');
let curShade = -1;
const tmpC = new THREE.Color();
// ogni tinta resta ferma per il 65% del suo tratto, poi trascolora nella successiva
function shadeFloat(s) {
  const x = clamp(s) * 4;
  const i = Math.min(3, Math.floor(x));
  if (i >= 3) return 3;
  return i + smooth(0.65, 1, x - i);
}
function updateShadesDom(sf) {
  namesTrack.style.transform = `translateY(${-sf * 1.2}em)`;
  const i = Math.floor(sf), f = sf - i;
  tmpC.copy(shadeBg[i]).lerp(shadeBg[Math.min(3, i + 1)], f);
  shadesPin.style.setProperty('--shade-bg', '#' + tmpC.getHexString());
  swatchPaths.forEach((p, k) => {
    const draw = k === 0 ? smooth(0.45, 1, P.shadesIn) : smooth(k - 0.55, k - 0.02, sf);
    p.style.strokeDashoffset = (p._len * (1 - draw)).toFixed(1);
    p.style.opacity = (0.92 * (1 - smooth(k + 0.35, k + 0.85, sf))).toFixed(3);
  });
  const r = Math.round(sf);
  if (r !== curShade) {
    curShade = r;
    finEl.textContent = SHADES[r].fin;
    moodEl.textContent = SHADES[r].mood;
    cardShade.textContent = SHADES[r].name;
    cardFin.textContent = SHADES[r].fin;
    dots.forEach((d, k) => d.classList.toggle('is-on', k === r));
  }
}

// ------------------------------------------------------------------ loop DOM (gira anche senza WebGL)
const procSec = $('#processo');
let lastFlood = -1;
gsap.ticker.add((time, deltaMs) => {
  const k = 1 - Math.exp(-(deltaMs / 1000) * 9);
  for (const key in T) P[key] += (T[key] - P[key]) * k;

  const pr = procSec.getBoundingClientRect();
  const procOn = pr.top < innerHeight && pr.bottom > 0;
  if (procOn) {
    syncVideo(T.proc);
    const y = -T.proc * innerHeight * 1.8;
    flecks.forEach((f) => { f.el.style.transform = `translate3d(${Math.sin(time * 0.6 + f.sway) * 12 * f.depth}px, ${y * f.depth}px, 0)`; });
  }
  if (S.flood > 0 && S.flood < 1) { floodPath.setAttribute('d', floodD(S.flood, time * 1.6)); lastFlood = S.flood; } else if (S.flood !== lastFlood) {
    floodPath.setAttribute('d', floodD(S.flood, 0)); lastFlood = S.flood;
  }

  // capitolo corrente
  let ch = 1;
  if (P.gestoIn > 0.5) ch = 6; else if (P.shadesIn > 0.5) ch = 5; else if (P.formaIn > 0.5) ch = 4;
  else if (T.proc >= 0.53) ch = 3; else if (T.proc >= 0.3) ch = 2;
  setChapter(ch);
  setMode(T.proc > 0.05 && T.formaIn < 0.35);
  const dark = (T.proc > 0.97 || T.formaIn > 0) && T.shadesIn < 0.5;
  if (dark !== curDark) { curDark = dark; document.body.classList.toggle('is-dark', dark); }

  if (P.shadesIn > 0.01 && P.gestoIn < 0.999) updateShadesDom(shadeFloat(P.shades));
});

// ------------------------------------------------------------------ SCENA 3D
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// bullet: cilindro tagliato a becco di flauto con spigolo arrotondato (soft-min)
function bulletGeometry(r = 0.285, h = 1.05, slope = 0.78) {
  const g = new THREE.CylinderGeometry(r, r, h, 80, 56, false);
  g.translate(0, h / 2, 0);
  const p = g.attributes.position;
  const k = 0.07;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    const cut = h - (r - x) * slope;
    const hh = Math.max(k - Math.abs(y - cut), 0) / k;
    p.setY(i, Math.min(y, cut) - hh * hh * k * 0.25);
  }
  g.computeVertexNormals();
  return g;
}

function buildScene() {
  const stage = createStage({ fov: 30, cameraPosition: [0, 0, 9], exposure: 1.05 });
  const { scene, camera, renderer } = stage;
  const canvas = renderer.domElement;

  // ambiente da studio: fondale cipria e due softbox verticali (danno le strisce di luce sull'oro)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = canvasTex(1024, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#fff4f0'); gr.addColorStop(0.45, '#f1cfc8'); gr.addColorStop(0.62, '#b77f7c'); gr.addColorStop(1, '#4a1d24');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff';
    g.fillRect(w * 0.16, h * 0.12, w * 0.07, h * 0.52);
    g.fillRect(w * 0.64, h * 0.18, w * 0.035, h * 0.46);
    g.globalAlpha = 0.85; g.fillRect(w * 0.4, h * 0.02, w * 0.2, h * 0.08);
  });
  envTex.mapping = THREE.EquirectangularReflectionMapping;
  scene.environment = pmrem.fromEquirectangular(envTex).texture;

  const hemi = new THREE.HemisphereLight(0xfff1ec, 0xb06a6a, 0.55);
  const key = new THREE.DirectionalLight(0xfff0e6, 2.2); key.position.set(-3, 5, 5);
  const rim = new THREE.DirectionalLight(0xff9aa8, 1.6); rim.position.set(4, 2, -4);
  const fill = new THREE.PointLight(0xffd2c4, 6, 12); fill.position.set(2.5, -1, 4);
  scene.add(hemi, key, rim, fill);

  // materiali
  const gold = new THREE.MeshPhysicalMaterial({ color: 0xe2b97e, metalness: 1, roughness: 0.2, envMapIntensity: 1.25 });
  const goldBrushed = new THREE.MeshPhysicalMaterial({ color: 0xcfa36a, metalness: 1, roughness: 0.38, envMapIntensity: 1.1 });
  const enamel = new THREE.MeshPhysicalMaterial({ color: 0x3e0f1b, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 });
  const wax = new THREE.MeshPhysicalMaterial({
    color: shadeCol[0].clone(), roughness: 0.4, clearcoat: 0.35, clearcoatRoughness: 0.25,
    sheen: 0.4, sheenColor: new THREE.Color(0xffc7cf), sheenRoughness: 0.5,
  });

  // rossetto: lip (pivot) → inner (offset) → pezzi
  const lip = new THREE.Group();
  const inner = new THREE.Group();
  lip.add(inner);
  scene.add(lip);

  const caseG = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.0, 96), gold); body.position.y = 0.5;
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.08, 96), goldBrushed); foot.position.y = 0.04;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.424, 0.424, 0.13, 96), enamel); band.position.y = 0.74;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.395, 0.395, 0.32, 96, 1, true), goldBrushed); neck.position.y = 1.16;
  const lipRing = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.012, 12, 96), gold); lipRing.rotation.x = Math.PI / 2; lipRing.position.y = 1.32;
  caseG.add(body, foot, band, neck, lipRing);

  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.9, 96), goldBrushed);
  const sleeveRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.014, 12, 96), gold); sleeveRing.rotation.x = Math.PI / 2; sleeveRing.position.y = 0.45;
  sleeve.add(sleeveRing);
  const bullet = new THREE.Mesh(bulletGeometry(), wax);

  const cap = new THREE.Group();
  const capBody = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.12, 96, 1, true), gold); capBody.position.y = 0.56;
  const capTop = new THREE.Mesh(new THREE.CircleGeometry(0.42, 96), gold); capTop.rotation.x = -Math.PI / 2; capTop.position.y = 1.12;
  const capIn = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 1.1, 64, 1, true), new THREE.MeshStandardMaterial({ color: 0x2a0a12, side: THREE.BackSide, roughness: 0.8 }));
  capIn.position.y = 0.56;
  const capBand = new THREE.Mesh(new THREE.CylinderGeometry(0.424, 0.424, 0.05, 96), enamel); capBand.position.y = 0.16;
  cap.add(capBody, capTop, capIn, capBand);
  inner.add(caseG, sleeve, bullet);
  // il cappuccio non gira con il rossetto: così nella hero non attraversa il titolo
  const capPivot = new THREE.Group();
  capPivot.add(cap);
  lip.add(capPivot);

  // piedistallo in marmo cipria (finale)
  const marble = canvasTex(1024, 256, (g, w, h) => {
    g.fillStyle = '#f6ebe7'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = `rgba(${150 + Math.random() * 40},${100 + Math.random() * 30},${105 + Math.random() * 30},${0.08 + Math.random() * 0.16})`;
      g.lineWidth = 0.6 + Math.random() * 2.2;
      g.beginPath();
      let x = Math.random() * w, y = Math.random() * h;
      g.moveTo(x, y);
      for (let s = 0; s < 6; s++) { x += 40 + Math.random() * 140; y += (Math.random() - 0.5) * 80; g.lineTo(x, y); }
      g.stroke();
    }
  });
  marble.wrapS = THREE.RepeatWrapping;
  const pedMat = new THREE.MeshPhysicalMaterial({ map: marble, roughness: 0.32, clearcoat: 0.5, clearcoatRoughness: 0.3 });
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.5, 96), pedMat);
  scene.add(pedestal);

  // ombra morbida
  const shadowTex = canvasTex(256, 256, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, 'rgba(110,40,50,.55)'); gr.addColorStop(0.5, 'rgba(110,40,50,.18)'); gr.addColorStop(1, 'rgba(110,40,50,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
  });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, toneMapped: false }));
  shadow.rotation.x = -Math.PI / 2;
  scene.add(shadow);

  // polvere di pigmento (cremisi) e pagliuzze (oro)
  const dust = new THREE.Group();
  const red = particles({ count: isMobile ? 240 : 700, spread: [11, 7, 6], size: 0.055, color: 0xa8132c, opacity: 0.85 });
  const glit = particles({ count: isMobile ? 120 : 340, spread: [11, 7, 6], size: 0.035, color: 0xe8c27e, opacity: 0.95 });
  red.material.toneMapped = false; glit.material.toneMapped = false;
  dust.add(red, glit);
  scene.add(dust);

  // ---------------------------------------------------------------- pose per scena
  const M = isMobile;
  const basePose = () => ({ x: 0, y: 0, s: 1, rx: 0, ry: 0, rz: 0, twist: 0, ex: 0, cx: 0, cy: 1.0, cz: 0, crx: 0, crz: 0, op: 1, dust: 0, sh: 0, ped: 0, warm: 0 });
  const mix = (a, b, t) => { if (t <= 0) return a; const o = {}; for (const k in a) o[k] = lerp(a[k], b[k], t); return o; };

  function heroPose(t) {
    const i = S.intro, h = P.hero;
    const p = basePose();
    p.x = M ? 0.08 : 1.05; p.y = M ? -0.05 : -0.05; p.s = M ? 0.5 : 1.02;
    p.rz = -0.36 + h * 0.16 + Math.sin(t * 0.7) * 0.03;
    p.rx = 0.16;
    p.ry = -0.8 + t * 0.22 + h * Math.PI * 1.1 + (1 - i) * -1.4;
    p.twist = 0.45 * i + 0.55 * h;
    // il cappuccio si stacca e galleggia in alto a destra
    p.cx = lerp(0, M ? 0.56 : 1.15, i) + h * (M ? 0.1 : 0.35); p.cy = lerp(1.0, M ? 2.1 : 2.35, i) + h * (M ? 0.2 : 0.75) + Math.sin(t * 0.9) * 0.05 * i; p.cz = lerp(0, -0.4, i);
    p.crz = lerp(0, -0.55, i); p.crx = lerp(0, 0.35, i);
    p.dust = i; p.sh = 0.85 * i;
    p.y += (1 - i) * -0.6; p.s *= lerp(0.8, 1, i);
    // tuffo nel cerchio del video (inizio capitolo 01)
    const d = easeInOut(clamp(T.proc / 0.075));
    if (d > 0) {
      p.x = lerp(p.x, 0, d); p.y = lerp(p.y, -0.06 * visH(), d); p.s = lerp(p.s, 0.1, d);
      p.rz = lerp(p.rz, Math.PI * 0.85, d); p.cy += d * 3; p.dust *= 1 - d; p.sh *= 1 - d;
      p.op = 1 - smooth(0.55, 1, d);
    }
    if (T.proc > 0.08) p.op = 0;
    return p;
  }
  function formaPose(t) {
    const f = P.forma;
    const p = basePose();
    const ex = 1 - easeInOut(clamp((f - 0.08) / 0.72));
    p.x = M ? -0.32 : 0.95; p.y = M ? -0.95 : 0; p.s = lerp(M ? 0.6 : 1.0, M ? 0.38 : 0.62, ex);
    p.rx = 0.2; p.rz = 0.05 * ex;
    p.ry = -0.7 + f * Math.PI * 1.7;
    p.ex = ex; p.twist = 0.45 * ex;
    p.cx = 0.08 * ex; p.cy = 1.0 + 2.5 * ex; p.crz = -0.08 * ex;
    p.dust = 0.5; p.warm = 1;
    p.op = smooth(0.0, 0.55, P.formaIn);
    return p;
  }
  function shadesPose(t) {
    const p = basePose();
    p.x = M ? 0.3 : 1.35; p.y = M ? 0.3 : -0.1; p.s = M ? 0.58 : 1.05;
    p.rz = -0.5; p.rx = 0.32;
    p.ry = -0.35 + P.shades * Math.PI * 0.8 + Math.sin(t * 0.5) * 0.08;
    p.twist = 1; p.cx = 3.5; p.cy = 6; p.dust = 0.35; p.warm = 0.4;
    return p;
  }
  function gestoPose(t) {
    const p = basePose();
    const scrolled = Math.max(0, -gestoEl.getBoundingClientRect().top) * (visH() / innerHeight);
    p.x = M ? 0.05 : -1.55; p.y = (M ? 0.9 : -0.55) + scrolled; p.s = M ? 0.46 : 0.82;
    p.ry = -0.5 + Math.sin(t * 0.4) * 0.25; p.rx = 0.06;
    p.twist = 0.8; p.cx = 0.95; p.cy = 0; p.cz = 0.25;
    p.dust = 0.7; p.ped = 1; p.warm = 0.2;
    return p;
  }
  const gestoEl = $('#gesto');
  const visH = () => 2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360);

  // etichette dei pezzi (capitolo 04): seguono la proiezione dei pezzi a schermo
  const partEls = Object.fromEntries($$('.part').map((el) => [el.dataset.part, el]));
  const partMesh = { cap: [capBody, 0], bullet: [bullet, 0.5], sleeve: [sleeve, 0], case: [body, 0] };
  const vtmp = new THREE.Vector3();

  const ink = new THREE.Color(0xfff0e6), hot = new THREE.Color(0xffd7b8);
  let lastOp = -1;

  stage.onFrame((t, dt, ptr) => {
    let p = heroPose(t);
    p = mix(p, formaPose(t), easeInOut(clamp(P.formaIn)));
    p = mix(p, shadesPose(t), easeInOut(clamp(P.shadesIn)));
    p = mix(p, gestoPose(t), easeInOut(clamp(P.gestoIn)));

    // tra il capitolo 01 e la fine della colata il 3D è spento
    if (T.proc > 0.08 && T.formaIn <= 0) p.op = 0;
    const op = +p.op.toFixed(3);
    if (op !== lastOp) { canvas.style.opacity = op; lastOp = op; }
    if (op < 0.01) return;

    lip.position.set(p.x, p.y, 0);
    lip.scale.setScalar(p.s);
    lip.rotation.set(p.rx + ptr.sy * 0.08, ptr.sx * 0.25, p.rz);
    inner.rotation.y = p.ry;

    // esploso + vite
    inner.position.y = -1.15 - p.ex * 1.0;
    capPivot.position.y = inner.position.y;
    capPivot.rotation.y = p.ex * p.ry;
    caseG.position.y = -0.9 * p.ex;
    sleeve.position.y = 0.85 + p.twist * 0.45 + p.ex * 0.55;
    sleeve.rotation.y = p.twist * Math.PI * 1.2;
    bullet.position.y = 0.22 + p.twist * 1.0 + p.ex * 1.35;
    bullet.rotation.y = sleeve.rotation.y;
    bullet.position.x = 0.04 * p.ex;
    cap.position.set(p.cx, p.cy + p.ex * 0.4, p.cz);
    cap.rotation.set(p.crx, 0, p.crz);
    cap.visible = p.cy < 5;

    // tinta del bullet (morph di colore e finitura)
    const sf = shadeFloat(P.shades) * smooth(0, 1, P.shadesIn);
    const i0 = Math.floor(sf), i1 = Math.min(3, i0 + 1), f = sf - i0;
    wax.color.copy(shadeCol[i0]).lerp(shadeCol[i1], f);
    wax.roughness = lerp(SHADES[i0].rough, SHADES[i1].rough, f);
    wax.clearcoat = lerp(SHADES[i0].clear, SHADES[i1].clear, f);

    // luce che cambia con la scena
    key.intensity = 2.2 + p.warm * 0.8;
    rim.color.set(0xff9aa8).lerp(hot, p.warm);
    rim.intensity = 1.6 + p.warm * 1.6;
    key.color.copy(ink);
    key.position.x = -3 + Math.sin(t * 0.25) * 1.2;
    fill.intensity = 6 - p.warm * 3;

    // piedistallo, ombra, polvere
    pedestal.visible = p.ped > 0.01;
    if (pedestal.visible) {
      pedestal.position.set(p.x, p.y - 1.15 * p.s - 0.25 * p.ped, 0);
      pedestal.scale.set(p.s * p.ped, p.s * p.ped, p.s * p.ped);
      pedestal.position.y = p.y - p.s * 1.15 - 0.25 * p.s * p.ped;
      pedestal.rotation.y = t * 0.05;
    }
    shadow.material.opacity = Math.max(p.sh, p.ped * 0.9);
    shadow.position.set(p.x, p.ped > 0.5 ? pedestal.position.y - 0.26 * p.s : p.y - 1.55 * p.s, -0.2);
    shadow.scale.setScalar(p.s * (p.ped > 0.5 ? 3.2 : 2.2));

    dust.visible = p.dust > 0.01;
    red.material.opacity = 0.85 * p.dust;
    glit.material.opacity = 0.95 * p.dust;
    dust.rotation.y = t * 0.03 + ptr.sx * 0.15;
    dust.rotation.x = ptr.sy * 0.08;
    dust.position.y = Math.sin(t * 0.2) * 0.15 + (1 - S.intro) * -2;
    dust.scale.setScalar(lerp(0.4, 1, S.intro));
    red.visible = P.formaIn < 0.5 || P.shadesIn > 0.5;

    camera.position.x = ptr.sx * 0.35;
    camera.position.y = ptr.sy * 0.22;
    camera.position.z = 9 - (P.formaIn > 0 && P.shadesIn < 1 ? Math.sin(Math.PI * clamp(P.forma)) * 0.8 * (1 - P.shadesIn) : 0);
    camera.lookAt(0, 0, 0);

    // etichette dei pezzi
    const lab = p.ex * smooth(0.6, 1, P.formaIn) * (1 - P.shadesIn);
    for (const k in partEls) {
      const el = partEls[k];
      if (lab < 0.02) { if (el.style.opacity !== '0') el.style.opacity = '0'; continue; }
      const [m, oy] = partMesh[k];
      m.localToWorld(vtmp.set(0, oy, 0));
      vtmp.project(camera);
      const sx = (vtmp.x * 0.5 + 0.5) * innerWidth, sy = (-vtmp.y * 0.5 + 0.5) * innerHeight;
      const rpx = (0.45 * p.s * innerHeight) / visH();
      el.style.opacity = lab.toFixed(3);
      el.style.transform = `translate3d(${(sx + rpx + 10).toFixed(1)}px, ${(sy - 11).toFixed(1)}px, 0)`;
    }
  });
}

if (webglAvailable()) buildScene(); else noWebGLFallback();
boot([mediaReady(vA)], { onReady: intro });
