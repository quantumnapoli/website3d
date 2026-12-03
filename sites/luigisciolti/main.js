// Luigi Sciolti — Il libro.
// Regia: il libro chiuso galleggia nel buio → lo scroll lo apre e ne sfoglia le pagine (una per respiro della sinossi)
// → le ultime pagine frullano e le lettere volano via → la carta invade lo schermo con l'estratto
// → le lettere si ricompongono nel titolo → l'autore → il libro torna chiuso e si offre al lettore.
import { CONTENT } from './content.js';
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, autoReveal, boot,
  webglAvailable, noWebGLFallback, customCursor, isMobile, reducedMotion,
} from './_shared/engine/core.js';

/* ------------------------------------------------------------------ contenuti */
const get = (path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), CONTENT);
const isPlaceholder = (s) => typeof s === 'string' && /^\[.*\]$/.test(s.trim());
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

function fill() {
  document.querySelectorAll('[data-c]').forEach((el) => {
    const v = get(el.dataset.c);
    if (v == null || v === '') { el.hidden = true; return; }
    el.textContent = v;
    if (isPlaceholder(v)) el.classList.add('is-placeholder');
  });
  document.querySelectorAll('.js-buy').forEach((a) => { a.href = CONTENT.links[0].href; });
  document.querySelectorAll('.js-official').forEach((a) => { a.href = CONTENT.official; });

  // pannelli della sinossi: alternati a sinistra e a destra del libro aperto
  const wrap = document.querySelector('.leaf__panels');
  CONTENT.synopsis.forEach((s, i) => {
    const art = document.createElement('article');
    art.className = `panel panel--${i % 2 ? 'r' : 'l'}`;
    art.innerHTML = `<span class="panel__n">${ROMAN[i]}</span><h2></h2><p></p>`;
    art.querySelector('h2').textContent = s.label;
    art.querySelector('p').textContent = s.text;
    wrap.appendChild(art);
  });
  document.querySelector('.leaf__counter span').textContent = String(CONTENT.synopsis.length).padStart(2, '0');

  // schede del libro (solo valori presenti)
  const dl = document.querySelector('.facts');
  CONTENT.facts.filter((f) => f.v).forEach((f) => {
    const d = document.createElement('div');
    d.innerHTML = '<dt></dt><dd></dd>';
    d.querySelector('dt').textContent = f.k;
    d.querySelector('dd').textContent = f.v;
    dl.appendChild(d);
  });
  if (!dl.children.length) dl.remove();

  // foto dell'autore, se fornita
  if (CONTENT.author_bio.image) {
    const img = new Image();
    img.src = CONTENT.author_bio.image; img.alt = CONTENT.author; img.loading = 'lazy'; img.decoding = 'async';
    document.querySelector('.author__frame').appendChild(img);
  }

  // call to action finali
  const ctas = document.querySelector('.outro__ctas');
  CONTENT.links.forEach((l, i) => {
    const a = document.createElement('a');
    a.className = `btn${i === 0 ? ' btn--primary' : ''}`;
    a.href = l.href; a.target = '_blank'; a.rel = 'noopener';
    a.textContent = l.label + (i === 0 ? '' : ' ↗');
    ctas.appendChild(a);
  });

  // estratto: una parola per span, si accende con lo scroll
  const q = document.querySelector('.quote__text');
  const words = q.textContent.split(/\s+/).filter(Boolean);
  q.setAttribute('aria-label', q.textContent);
  q.innerHTML = '';
  words.forEach((w, i) => {
    const s = document.createElement('span');
    s.className = 'qw'; s.setAttribute('aria-hidden', 'true'); s.textContent = w;
    q.appendChild(s);
    if (i < words.length - 1) q.appendChild(document.createTextNode(' '));
  });
}

fill();
const lenis = smoothScroll();
customCursor();
autoReveal();

/* ------------------------------------------------------------- microinterazioni DOM */
// pulsanti magnetici
if (!isMobile && matchMedia('(pointer: fine)').matches) {
  document.querySelectorAll('.btn').forEach((b) => {
    const xTo = gsap.quickTo(b, 'x', { duration: 0.5, ease: 'power3' });
    const yTo = gsap.quickTo(b, 'y', { duration: 0.5, ease: 'power3' });
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * 0.25);
      yTo((e.clientY - r.top - r.height / 2) * 0.35);
    });
    b.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
  // tilt della cornice autore
  const tilt = document.querySelector('[data-tilt] .author__frame');
  const rx = gsap.quickTo(tilt, 'rotationX', { duration: 0.8, ease: 'power3' });
  const ry = gsap.quickTo(tilt, 'rotationY', { duration: 0.8, ease: 'power3' });
  tilt.parentElement.addEventListener('pointermove', (e) => {
    const r = tilt.getBoundingClientRect();
    ry(((e.clientX - r.left) / r.width - 0.5) * 14);
    rx(-((e.clientY - r.top) / r.height - 0.5) * 14);
  });
  tilt.parentElement.addEventListener('pointerleave', () => { rx(0); ry(0); });
  // parallax del titolo hero col puntatore (piano più vicino del libro)
  const hx = gsap.quickTo('.hero__copy', 'x', { duration: 1.2, ease: 'power3' });
  const hy = gsap.quickTo('.hero__copy', 'y', { duration: 1.2, ease: 'power3' });
  addEventListener('pointermove', (e) => { hx((e.clientX / innerWidth - 0.5) * -18); hy((e.clientY / innerHeight - 0.5) * -12); }, { passive: true });
}

// estratto: wipe circolare di carta + parole che si accendono
const qWords = [...document.querySelectorAll('.quote__text .qw')];
const qPin = document.querySelector('.quote__pin');
const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp01 = (v) => Math.min(1, Math.max(0, v));
let lit = -1;
const cover = { quote: false, author: false };
ScrollTrigger.create({
  trigger: '.quote', start: 'top top', end: 'bottom bottom',
  onUpdate(self) {
    const p = self.progress;
    let r = 150;
    if (p < 0.22) r = 150 * easeIO(p / 0.22);
    else if (p > 0.86) r = 150 * (1 - easeIO((p - 0.86) / 0.14));
    if (!reducedMotion) qPin.style.clipPath = `circle(${r.toFixed(2)}% at 50% 55%)`;
    const k = Math.round(clamp01((p - 0.2) / 0.56) * qWords.length);
    if (k !== lit) { qWords.forEach((w, i) => w.classList.toggle('is-on', i < k)); lit = k; }
    cover.quote = p > 0.22 && p < 0.86;
  },
  onLeave() { cover.quote = false; qPin.style.clipPath = 'circle(0% at 50% 55%)'; },
  onLeaveBack() { cover.quote = false; qPin.style.clipPath = 'circle(0% at 50% 55%)'; },
});
ScrollTrigger.create({
  trigger: '.author', start: 'top top', end: 'bottom bottom',
  onToggle(self) { cover.author = self.isActive; },
});

/* ------------------------------------------------------------------- texture */
const PAPER = '#efe6d6';
const INK = '#2a231c';

function canvasTex(w, h, draw, { srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function wrapLines(ctx, text, maxW) {
  const words = text.split(/\s+/);
  const lines = [];
  let line = '';
  words.forEach((w) => {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test;
  });
  if (line) lines.push(line);
  return lines;
}

// carta: fondo caldo con leggera vignettatura e fibre
function paperBase(ctx, w, h, seed = 1) {
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, w, h);
  const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, h * 0.8);
  g.addColorStop(0, 'rgba(255,250,240,0.25)'); g.addColorStop(1, 'rgba(120,90,50,0.18)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  let s = seed * 9301;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  ctx.globalAlpha = 0.05; ctx.fillStyle = '#6b5638';
  for (let i = 0; i < 900; i++) ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1);
  ctx.globalAlpha = 1;
}

// righe di testo astratte (texture tipografica, nessun contenuto reale)
function textBlock(ctx, x, y, w, h, seed, lineH = 22) {
  let s = seed * 7919;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  ctx.fillStyle = 'rgba(42,35,28,0.62)';
  for (let yy = y; yy < y + h; yy += lineH) {
    const para = rnd() < 0.12;
    const lw = para ? w * (0.3 + rnd() * 0.4) : w * (0.94 + rnd() * 0.06);
    let xx = x + (rnd() < 0.08 ? 28 : 0);
    while (xx < x + lw) {
      const ww = 10 + rnd() * 46;
      ctx.fillRect(xx, yy, Math.min(ww, x + lw - xx), 6);
      xx += ww + 7;
    }
    if (para) yy += lineH * 0.6;
  }
}

function pageTex(kind, i) {
  return canvasTex(512, 768, (ctx, w, h) => {
    paperBase(ctx, w, h, i + 3);
    const recto = kind === 'recto';
    const inner = recto ? 64 : 56, outer = recto ? 56 : 64;
    const x0 = recto ? inner : outer;
    const tw = w - inner - outer;
    if (recto && i < CONTENT.synopsis.length) {
      ctx.fillStyle = '#9b2d1f';
      ctx.font = 'italic 300 150px Newsreader, serif';
      ctx.textAlign = 'center';
      ctx.fillText(ROMAN[i], w / 2, 250);
      ctx.fillStyle = INK;
      ctx.font = '600 15px Manrope, sans-serif';
      ctx.fillText(CONTENT.synopsis[i].label.toUpperCase().split('').join(' '), w / 2, 300);
      ctx.fillRect(w / 2 - 20, 330, 40, 1.5);
      textBlock(ctx, x0, 380, tw, 320, i + 11);
    } else {
      textBlock(ctx, x0, 70, tw, 620, i * 3 + (recto ? 1 : 2));
    }
    ctx.fillStyle = 'rgba(42,35,28,0.55)';
    ctx.font = '400 13px Newsreader, serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(i * 2 + (recto ? 9 : 10)), w / 2, h - 34);
  });
}

function coverTex() {
  return canvasTex(1024, 1536, (ctx, w, h) => {
    ctx.fillStyle = CONTENT.cover.bg; ctx.fillRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, 'rgba(255,255,255,0.07)'); g.addColorStop(1, 'rgba(0,0,0,0.25)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // tela: trama fine
    ctx.globalAlpha = 0.06; ctx.fillStyle = '#000';
    for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1);
    for (let x = 0; x < w; x += 4) ctx.fillRect(x, 0, 1, h);
    ctx.globalAlpha = 1;
    // cerniera vicino al dorso
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(58, 0, 6, h);
    ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(64, 0, 3, h);
    const fg = CONTENT.cover.fg;
    ctx.strokeStyle = fg; ctx.globalAlpha = 0.55; ctx.lineWidth = 2;
    ctx.strokeRect(130, 130, w - 210, h - 260);
    ctx.globalAlpha = 1;
    ctx.fillStyle = fg; ctx.textAlign = 'center';
    ctx.font = '600 30px Manrope, sans-serif';
    ctx.fillText(CONTENT.author.toUpperCase().split('').join(' '), w / 2 + 30, 300);
    ctx.font = '300 128px Newsreader, serif';
    const lines = wrapLines(ctx, CONTENT.title, w - 320);
    const lh = 132;
    const y0 = h / 2 - ((lines.length - 1) * lh) / 2 + 30;
    lines.forEach((l, i) => ctx.fillText(l, w / 2 + 30, y0 + i * lh));
    if (CONTENT.subtitle) {
      ctx.font = 'italic 300 46px Newsreader, serif';
      ctx.globalAlpha = 0.8;
      wrapLines(ctx, CONTENT.subtitle, w - 360).forEach((l, i) => ctx.fillText(l, w / 2 + 30, y0 + lines.length * lh + 30 + i * 56));
      ctx.globalAlpha = 1;
    }
    ctx.beginPath(); ctx.arc(w / 2 + 30, h - 280, 10, 0, Math.PI * 2); ctx.fill();
  });
}

function endpaperTex() {
  return canvasTex(512, 768, (ctx, w, h) => {
    ctx.fillStyle = '#3b1610'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(239,230,214,0.12)'; ctx.lineWidth = 1.2;
    for (let i = -h; i < w + h; i += 22) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + h * 0.6, h); ctx.stroke(); }
    for (let i = -h; i < w + h; i += 22) { ctx.beginPath(); ctx.moveTo(i, h); ctx.lineTo(i + h * 0.6, 0); ctx.stroke(); }
  });
}

function halfTitleTex() {
  return canvasTex(512, 768, (ctx, w, h) => {
    paperBase(ctx, w, h, 99);
    ctx.fillStyle = INK; ctx.textAlign = 'center';
    ctx.font = '600 13px Manrope, sans-serif';
    ctx.fillText(CONTENT.author.toUpperCase().split('').join(' '), w / 2, 250);
    ctx.font = '300 46px Newsreader, serif';
    wrapLines(ctx, CONTENT.title, w - 150).forEach((l, i) => ctx.fillText(l, w / 2, 320 + i * 50));
    ctx.fillStyle = '#9b2d1f'; ctx.fillRect(w / 2 - 16, 470, 32, 2);
  });
}

function edgeTex(vertical) {
  const t = canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#e6dac4'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(110,90,60,0.25)';
    for (let i = 0; i < 256; i += 3) {
      if (vertical) ctx.fillRect(i, 0, 1, h); else ctx.fillRect(0, i, w, 1);
    }
  });
  return t;
}

// atlante di glifi per le particelle-lettere
const GLYPHS = 'abcdefghilmnopqrstuvzàèìòùAELSIT';
function glyphAtlas() {
  return canvasTex(512, 256, (ctx) => {
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'italic 300 50px Newsreader, serif';
    [...GLYPHS].forEach((g, i) => ctx.fillText(g, (i % 8) * 64 + 32, Math.floor(i / 8) * 64 + 34));
  }, { srgb: false });
}

/* -------------------------------------------------------------------- shader pagina */
const pageVert = /* glsl */`
  uniform float uAngle; uniform float uCurl; uniform float uZ; uniform float uW;
  varying vec2 vUv; varying vec3 vN; varying float vK;
  void main() {
    float d = position.x;
    float k = d / uW;
    float a = clamp(uAngle + uCurl * k * k, 0.0, 3.14159);
    vec3 p = vec3(d * cos(a), position.y, d * sin(a) + uZ);
    float da = 2.0 * uCurl * k / uW;
    vec3 T = vec3(cos(a) - d * sin(a) * da, 0.0, sin(a) + d * cos(a) * da);
    vN = normalize(normalMatrix * normalize(vec3(-T.z, 0.0, T.x)));
    vUv = uv; vK = k;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }`;
const pageFrag = /* glsl */`
  uniform sampler2D uFront; uniform sampler2D uBack;
  uniform vec3 uLightDir; uniform vec3 uLightColor; uniform vec3 uAmbient;
  varying vec2 vUv; varying vec3 vN; varying float vK;
  void main() {
    vec3 n = normalize(vN);
    vec4 c;
    if (gl_FrontFacing) { c = texture2D(uFront, vUv); }
    else { n = -n; c = texture2D(uBack, vec2(1.0 - vUv.x, vUv.y)); }
    float diff = max(dot(n, normalize(uLightDir)), 0.0);
    float gutter = 0.55 + 0.45 * smoothstep(0.0, 0.2, vK);
    float edge = 1.0 - 0.12 * smoothstep(0.9, 1.0, vK);
    vec3 col = c.rgb * (uAmbient + uLightColor * diff) * gutter * edge;
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

/* ----------------------------------------------------------------- shader lettere */
const glyphVert = /* glsl */`
  attribute vec3 aSource; attribute vec3 aScatter; attribute vec3 aTarget; attribute float aGlyph; attribute float aSeed;
  uniform float uTime; uniform float uSpread; uniform float uMorph; uniform float uAlpha; uniform float uSize; uniform float uPR;
  varying float vGlyph; varying float vRot; varying float vA; varying float vM;
  void main() {
    float m = clamp(uMorph * 1.45 - aSeed * 0.45, 0.0, 1.0);
    m = m * m * (3.0 - 2.0 * m);
    vec3 p = mix(aSource, aScatter, uSpread);
    float ang = uTime * (0.04 + aSeed * 0.08);
    p.xz = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * p.xz;
    p.y += sin(uTime * 0.7 + aSeed * 40.0) * 0.12;
    p = mix(p, aTarget, m);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = uSize * uPR * (0.55 + aSeed * 0.9) * mix(1.0, 0.62, m) * (10.0 / -mv.z);
    gl_Position = projectionMatrix * mv;
    vGlyph = aGlyph;
    vRot = (aSeed - 0.5) * 6.0 * (1.0 - m) + uTime * (aSeed - 0.5) * 0.8 * (1.0 - m);
    vA = uAlpha * mix(0.25 + 0.6 * aSeed, 1.0, m);
    vM = m;
  }`;
const glyphFrag = /* glsl */`
  uniform sampler2D uAtlas; uniform vec3 uColor; uniform vec3 uColor2;
  varying float vGlyph; varying float vRot; varying float vA; varying float vM;
  void main() {
    vec2 pc = gl_PointCoord - 0.5;
    float c = cos(vRot), s = sin(vRot);
    pc = mat2(c, -s, s, c) * pc + 0.5;
    if (pc.x < 0.0 || pc.x > 1.0 || pc.y < 0.0 || pc.y > 1.0) discard;
    float gx = mod(vGlyph, 8.0), gy = floor(vGlyph / 8.0);
    vec2 uv = vec2((gx + pc.x) / 8.0, 1.0 - (gy + pc.y) / 4.0);
    float a = texture2D(uAtlas, uv).a * vA;
    if (a < 0.02) discard;
    gl_FragColor = vec4(mix(uColor2, uColor, vM), a);
  }`;

/* --------------------------------------------------------------------- scena */
const W = 1.7, H = 2.55, T = 0.34, CT = 0.035, N = 8, GAP = 0.0035;

// stato animato dalla timeline unica: ogni frame lo traduce nella scena
const POSE = {
  hero: isMobile ? { x: 0, y: 1.7, z: 0, rx: -0.12, ry: 0.5, rz: 0.04, s: 0.98 } : { x: 2.35, y: -0.05, z: 0, rx: -0.14, ry: 0.52, rz: 0.05, s: 1 },
  open: isMobile ? { x: 0, y: 1.35, z: 0, rx: -0.4, ry: 0, rz: 0, s: 0.98 } : { x: 0, y: 0.05, z: 0, rx: -0.42, ry: 0, rz: 0, s: 1 },
  away: isMobile ? { x: 0, y: 1.2, z: -1.6, rx: -0.75, ry: 0.15, rz: 0, s: 1 } : { x: 0, y: -0.15, z: -1.6, rx: -0.75, ry: 0.15, rz: 0, s: 1 },
  gone: { y: -7 },
  outro: isMobile ? { x: 0.2, y: 2.1, z: 0, rx: -0.1, ry: 0.35, rz: -0.03, s: 0.9 } : { x: 2.55, y: 0, z: 0.3, rx: -0.12, ry: 0.32, rz: -0.04, s: 1 },
};
const S = {
  ...POSE.hero, open: 0, spread: 0.1, alpha: 0.55, morph: 0, warm: 0, camZ: isMobile ? 15.5 : 9,
  pages: Array.from({ length: N }, () => ({ f: 0 })),
};
const intro = { k: reducedMotion ? 1 : 0 };

function buildScene() {
  const stage = createStage({ fov: 35, cameraPosition: [0, 0, S.camZ], exposure: 1.05 });
  const { scene, camera, renderer } = stage;
  scene.fog = new THREE.Fog(0x14110e, 12, 26);

  // luci: chiave calda (lampada da lettura), controluce di ceralacca, ambiente basso
  const hemi = new THREE.HemisphereLight(0xfff1dc, 0x1a120c, 0.55); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffd2a1, 2.4); key.position.set(3, 4, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xc4492f, 2.2); rim.position.set(-5, 2, -4); scene.add(rim);
  const warmA = new THREE.Color(0xffd2a1), warmB = new THREE.Color(0xfff3e2), warmC = new THREE.Color(0xff9a6a);

  const root = new THREE.Group(); scene.add(root);
  const inner = new THREE.Group(); root.add(inner);

  // copertina posteriore
  const edgeMat = new THREE.MeshStandardMaterial({ color: CONTENT.cover.bg, roughness: 0.75 });
  const endMat = new THREE.MeshStandardMaterial({ map: endpaperTex(), roughness: 0.9 });
  const back = new THREE.Mesh(new THREE.BoxGeometry(W + 0.05, H + 0.07, CT), [edgeMat, edgeMat, edgeMat, edgeMat, endMat, edgeMat]);
  back.position.set(W / 2, 0, -T / 2 + CT / 2); inner.add(back);

  // dorso
  const spine = new THREE.Mesh(new THREE.BoxGeometry(CT, H + 0.07, 1), edgeMat);
  inner.add(spine);

  // copertina anteriore incernierata sul dorso
  const coverMap = CONTENT.coverImage ? new THREE.TextureLoader().load(CONTENT.coverImage, (t) => { t.colorSpace = THREE.SRGBColorSpace; }) : coverTex();
  const coverMat = new THREE.MeshStandardMaterial({ map: coverMap, roughness: 0.62, metalness: 0.02 });
  const pivot = new THREE.Group(); inner.add(pivot);
  const front = new THREE.Mesh(new THREE.BoxGeometry(W + 0.05, H + 0.07, CT), [edgeMat, edgeMat, edgeMat, edgeMat, coverMat, endMat]);
  front.position.set(W / 2, 0, T / 2 - CT / 2); pivot.add(front);

  // blocchi di pagine (destra e sinistra), profondità animata con l'apertura
  const edgeV = edgeTex(true), edgeH = edgeTex(false);
  const sideMat = new THREE.MeshStandardMaterial({ map: edgeV, roughness: 0.95 });
  const topMat = new THREE.MeshStandardMaterial({ map: edgeH, roughness: 0.95 });
  const restMat = new THREE.MeshStandardMaterial({ map: pageTex('recto', N), roughness: 0.95 });
  const halfMat = new THREE.MeshStandardMaterial({ map: halfTitleTex(), roughness: 0.95 });
  const blockGeo = new THREE.BoxGeometry(W - 0.03, H - 0.03, 1);
  const blockR = new THREE.Mesh(blockGeo, [sideMat, sideMat, topMat, topMat, restMat, sideMat]);
  const blockL = new THREE.Mesh(blockGeo, [sideMat, sideMat, topMat, topMat, halfMat, sideMat]);
  blockR.position.x = W / 2 - 0.0; blockL.position.x = -W / 2;
  inner.add(blockR, blockL);

  // pagine che si sfogliano
  const pageGeo = new THREE.PlaneGeometry(W - 0.04, H - 0.04, 28, 1);
  pageGeo.translate((W - 0.04) / 2, 0, 0);
  const lightView = new THREE.Vector3();
  const pages = S.pages.map((st, i) => {
    const mat = new THREE.ShaderMaterial({
      vertexShader: pageVert, fragmentShader: pageFrag, side: THREE.DoubleSide,
      uniforms: {
        uAngle: { value: 0 }, uCurl: { value: 0 }, uZ: { value: 0 }, uW: { value: W - 0.04 },
        uFront: { value: pageTex('recto', i) }, uBack: { value: pageTex('verso', i) },
        uLightDir: { value: lightView }, uLightColor: { value: new THREE.Color() }, uAmbient: { value: new THREE.Color(0.32, 0.29, 0.26) },
      },
    });
    const m = new THREE.Mesh(pageGeo, mat);
    m.frustumCulled = false;
    inner.add(m);
    return m;
  });

  // lettere: dal libro al vortice al titolo
  const count = isMobile ? 1100 : 2600;
  const src = new Float32Array(count * 3), sca = new Float32Array(count * 3), tgt = new Float32Array(count * 3);
  const gly = new Float32Array(count), seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    src[i * 3] = (Math.random() - 0.5) * W * 2.4;
    src[i * 3 + 1] = (Math.random() - 0.5) * H * 1.3;
    src[i * 3 + 2] = (Math.random() - 0.5) * 1.2;
    const r = 2 + Math.pow(Math.random(), 0.7) * (isMobile ? 4 : 7);
    const th = Math.random() * Math.PI * 2;
    sca[i * 3] = Math.cos(th) * r;
    sca[i * 3 + 1] = (Math.random() - 0.5) * (isMobile ? 9 : 6);
    sca[i * 3 + 2] = Math.sin(th) * r * 0.6 - 1;
    gly[i] = Math.floor(Math.random() * GLYPHS.length);
    seed[i] = Math.random();
  }
  sampleTitle(tgt, count);
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  pg.setAttribute('aSource', new THREE.BufferAttribute(src, 3));
  pg.setAttribute('aScatter', new THREE.BufferAttribute(sca, 3));
  pg.setAttribute('aTarget', new THREE.BufferAttribute(tgt, 3));
  pg.setAttribute('aGlyph', new THREE.BufferAttribute(gly, 1));
  pg.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const gMat = new THREE.ShaderMaterial({
    vertexShader: glyphVert, fragmentShader: glyphFrag, transparent: true, depthWrite: false,
    uniforms: {
      uTime: { value: 0 }, uSpread: { value: 0 }, uMorph: { value: 0 }, uAlpha: { value: 0 },
      uSize: { value: isMobile ? 18 : 17 }, uPR: { value: renderer.getPixelRatio() },
      uAtlas: { value: glyphAtlas() }, uColor: { value: new THREE.Color(0xefe6d6) }, uColor2: { value: new THREE.Color(0xd9a58a) },
    },
  });
  const letters = new THREE.Points(pg, gMat);
  letters.frustumCulled = false;
  scene.add(letters);

  // profondità di blocchi e pagine in funzione dell'apertura
  const full = T - 2 * CT - N * GAP;
  const half = (T - 2 * CT) / 2 - (N * GAP) / 2;

  stage.onFrame((t, dt, p) => {
    stage.setActive(!(cover.quote || cover.author));
    const ik = intro.k;
    const float = Math.sin(t * 0.8) * 0.05 * (1 - S.open * 0.7);
    root.position.set(S.x + p.sx * 0.08, S.y + float - (1 - ik) * 1.6, S.z);
    root.rotation.set(S.rx + p.sy * 0.1 + (1 - ik) * 0.6, S.ry + p.sx * 0.18 - (1 - ik) * 1.2, S.rz);
    root.scale.setScalar(S.s * (0.85 + 0.15 * ik));
    inner.position.x = (-W / 2) * (1 - S.open);

    const o = S.open;
    pivot.rotation.y = -Math.PI * 0.995 * o;
    const dR = full + (half - full) * o, dL = Math.max(0.0005, half * o);
    blockR.scale.z = dR; blockR.position.z = -T / 2 + CT + dR / 2;
    blockL.scale.z = dL; blockL.position.z = -T / 2 + CT + dL / 2;
    blockL.visible = o > 0.55; // il blocco sinistro esiste solo a libro davvero aperto
    const sp = 1 - o * 0.85;
    spine.scale.z = T * sp; spine.position.set(-CT / 2, 0, -T / 2 + (T * sp) / 2);
    const zR0 = -T / 2 + CT + dR, zL0 = -T / 2 + CT + dL;

    key.color.copy(warmA).lerp(warmB, Math.min(S.warm, 1)).lerp(warmC, Math.max(S.warm - 1, 0));
    lightView.copy(key.position).normalize().transformDirection(camera.matrixWorldInverse);
    pages.forEach((m, i) => {
      const f = S.pages[i].f;
      const u = m.material.uniforms;
      u.uAngle.value = f * Math.PI;
      u.uCurl.value = 0.95 * Math.sin(Math.PI * f);
      const zr = zR0 + (N - i) * GAP, zl = zL0 + (i + 1) * GAP;
      u.uZ.value = zr + (zl - zr) * f + Math.sin(Math.PI * f) * 0.04;
      u.uLightColor.value.copy(key.color).multiplyScalar(key.intensity * 0.42);
      m.visible = o > 0.01;
    });

    const gu = gMat.uniforms;
    gu.uTime.value = t;
    gu.uSpread.value = S.spread;
    gu.uMorph.value = S.morph;
    gu.uAlpha.value = S.alpha * ik;
    letters.position.set(root.position.x * (1 - S.morph), (S.y + float) * (1 - S.morph), 0);
    letters.visible = gu.uAlpha.value > 0.005;

    camera.position.set(p.sx * 0.35, p.sy * 0.2, S.camZ);
    camera.lookAt(0, 0, 0);
  });
  stage.onResize(() => { gMat.uniforms.uPR.value = renderer.getPixelRatio(); });
  return stage;
}

// campiona il titolo in punti (target del morph)
function sampleTitle(out, count) {
  const c = document.createElement('canvas');
  const cw = 1400;
  const ctx = c.getContext('2d');
  const font = '300 190px Newsreader, serif';
  ctx.font = font;
  const lines = wrapLines(ctx, CONTENT.title, isMobile ? 760 : 1300);
  c.width = cw; c.height = lines.length * 210 + 40;
  ctx.font = font; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  lines.forEach((l, i) => ctx.fillText(l, cw / 2, 125 + i * 210 - 10));
  const data = ctx.getImageData(0, 0, c.width, c.height).data;
  const pts = [];
  for (let y = 0; y < c.height; y += 3) for (let x = 0; x < cw; x += 3) if (data[(y * cw + x) * 4 + 3] > 140) pts.push(x, y);
  const worldW = isMobile ? 3.3 : 8.6;
  const sc = worldW / (isMobile ? 800 : cw);
  const yOff = isMobile ? 0.9 : 0.25;
  for (let i = 0; i < count; i++) {
    const j = pts.length ? (Math.floor(Math.random() * (pts.length / 2)) * 2) : 0;
    const px = pts.length ? pts[j] : cw / 2, py = pts.length ? pts[j + 1] : 0;
    out[i * 3] = (px - cw / 2) * sc + (Math.random() - 0.5) * 0.02;
    out[i * 3 + 1] = -(py - c.height / 2) * sc + yOff;
    out[i * 3 + 2] = (Math.random() - 0.5) * 0.15;
  }
}

/* --------------------------------------------------------- timeline unica di scroll */
// Unità della timeline = pixel di scroll: ogni scena si aggancia alla posizione reale della sua sezione.
let master;
function buildTimeline() {
  if (master) { master.scrollTrigger && master.scrollTrigger.kill(); master.kill(); }
  const vh = innerHeight;
  const sec = (id) => {
    const el = document.getElementById(id);
    const top = el.getBoundingClientRect().top + scrollY;
    return { top, h: el.offsetHeight, len: Math.max(1, el.offsetHeight - vh) };
  };
  const L = sec('sfoglia'), Q = sec('estratto'), M = sec('titolo'), A = sec('autore'), O = sec('acquista');
  const total = Math.max(1, document.documentElement.scrollHeight - vh);
  const at = (s, f) => s.top + s.len * f;

  // riporta tutto allo stato iniziale prima di ricostruire
  Object.assign(S, POSE.hero, { open: 0, spread: 0.1, alpha: 0.55, morph: 0, warm: 0 });
  S.pages.forEach((p) => { p.f = 0; });

  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: document.documentElement, start: 0, end: total, scrub: 0.9, invalidateOnRefresh: false } });
  const panels = gsap.utils.toArray('.panel');
  const counterB = document.querySelector('.leaf__counter b');
  const counterBar = document.querySelector('.leaf__counter i');

  // 1. dall'hero al leggio: il libro si gira, si centra e si apre
  tl.to('.hero__copy', { autoAlpha: 0, yPercent: -18, duration: vh * 0.6, ease: 'power1.in' }, 0)
    .to('.scroll-hint', { autoAlpha: 0, duration: vh * 0.2 }, 0)
    .to(S, { ...POSE.open, duration: L.top + L.len * 0.1, ease: 'power2.inOut' }, 0)
    .to(S, { alpha: 0, spread: 0, duration: L.top, ease: 'power1.in' }, 0)
    .to(S, { open: 1, warm: 1, duration: L.len * 0.16, ease: 'power2.inOut' }, L.top - vh * 0.35);

  // 2. una pagina per ogni respiro della sinossi
  const slot = 0.17;
  panels.forEach((pn, i) => {
    const a = 0.14 + i * slot;
    tl.fromTo(pn, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: L.len * 0.045, ease: 'power2.out', immediateRender: false }, at(L, a))
      .to(pn, { autoAlpha: 0, y: -40, duration: L.len * 0.035, ease: 'power2.in' }, at(L, a + 0.125))
      .to(S.pages[i], { f: 1, duration: L.len * 0.1, ease: 'power1.inOut' }, at(L, a + 0.125));
  });
  const counter = { v: 0 };
  tl.to(counter, {
    v: 1, duration: L.len * 0.76, onUpdate() {
      counterBar.style.setProperty('--p', counter.v.toFixed(3));
      counterB.textContent = String(Math.min(panels.length, 1 + Math.floor(counter.v * panels.length * 0.999))).padStart(2, '0');
    },
  }, at(L, 0.12));
  tl.fromTo('.leaf__counter', { autoAlpha: 0 }, { autoAlpha: 1, duration: L.len * 0.04, immediateRender: false }, at(L, 0.1))
    .to('.leaf__counter', { autoAlpha: 0, duration: L.len * 0.04 }, at(L, 0.84));
  // camera che si avvicina al leggio durante la lettura
  tl.to(S, { camZ: isMobile ? 15 : 8.1, duration: L.len * 0.6, ease: 'sine.inOut' }, at(L, 0.15));

  // 3. le ultime pagine frullano, le lettere si staccano e il libro arretra
  for (let i = panels.length; i < N; i++) {
    tl.to(S.pages[i], { f: 1, duration: L.len * 0.05, ease: 'power2.inOut' }, at(L, 0.86 + (i - panels.length) * 0.025));
  }
  tl.to(S, { spread: 1, alpha: 0.95, duration: L.len * 0.16, ease: 'power2.out' }, at(L, 0.86))
    .to(S, { ...POSE.away, camZ: isMobile ? 15.5 : 9, warm: 2, duration: L.len * 0.14, ease: 'power2.inOut' }, at(L, 0.87));

  // 4. sotto la carta dell'estratto il libro esce di scena (non si vede: il canvas è coperto)
  tl.to(S, { ...POSE.gone, duration: vh * 0.1 }, at(Q, 0.4));

  // 5. le lettere si ricompongono nel titolo
  tl.to(S, { morph: 1, alpha: 1, duration: M.len * 0.62 + vh * 0.15, ease: 'power2.inOut' }, M.top - vh * 0.15)
    .fromTo('.morph__kicker', { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: M.len * 0.15, immediateRender: false }, at(M, 0.55));

  // 6. sotto la sezione autore (opaca) tutto torna al libro chiuso
  const hid = A.top + Math.max(0, A.h - vh) * 0.2;
  tl.to(S, { ...POSE.outro, open: 0, morph: 0, spread: 0.12, alpha: 0.5, warm: 0.6, duration: vh * 0.12 }, hid);
  S.pages.forEach((p) => tl.to(p, { f: 0, duration: vh * 0.12 }, hid));

  // 7. finale: il libro si socchiude verso il lettore
  tl.to(S, { open: 0.1, ry: POSE.outro.ry - 0.25, duration: Math.max(vh * 0.6, O.top - A.top - A.h + vh * 0.5), ease: 'power2.out' }, O.top - vh * 0.6);

  tl.to({}, { duration: 0 }, total);
  master = tl;
}

/* ---------------------------------------------------------------------- avvio */
let lastW = innerWidth;
const fontsReady = Promise.all([
  document.fonts.load('300 120px Newsreader'), document.fonts.load('italic 300 120px Newsreader'), document.fonts.load('600 20px Manrope'),
]).catch(() => {});

fontsReady.then(() => {
  if (webglAvailable()) buildScene(); else noWebGLFallback();
  return boot([], {
    onReady() {
      buildTimeline();
      ScrollTrigger.refresh();
      gsap.to(intro, { k: 1, duration: reducedMotion ? 0 : 2.2, ease: 'expo.out', delay: 0.15 });
    },
  });
});

addEventListener('resize', () => {
  if (Math.abs(innerWidth - lastW) < 2) return; // le barre del browser mobile non ricostruiscono la regia
  lastW = innerWidth;
  clearTimeout(window.__rb);
  window.__rb = setTimeout(() => { buildTimeline(); ScrollTrigger.refresh(); }, 250);
});
if (lenis) window.__lenis = lenis;
