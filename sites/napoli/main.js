// SSC Napoli — Pe' cient'anne
// Regia: una parete azzurra con NAPOLI ritagliato (maschera WebGL) → volo sul Golfo → fumo azzurro → stadio →
// pallone 3D a 32 pannelli → particelle che scrivono gli anni degli scudetti → rosa 2026/27 → simboli → saluto.
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, splitText, autoReveal,
  mediaReady, webglAvailable, noWebGLFallback, customCursor, particles, isMobile, reducedMotion,
} from './_shared/engine/core.js';
import { paesaggioSonoro } from './audio.js';

// Rosa 2026/27 da https://sscnapoli.it/stagione/rosa (numero, nome, cognome, ruolo, file) — nomi come sul sito ufficiale
const ROSA = [
  [1, 'Alex', 'Meret', 'Portieri', 'alex-meret'], [12, 'Claudio', 'Pugliese', 'Portieri', 'claudio-pugliese'],
  [14, 'Nikita', 'Contini', 'Portieri', 'nikita-contini'], [32, 'Vanja', 'Milinković-Savić', 'Portieri', 'vanja-milinkovic-savic'],
  [4, 'Alessandro', 'Buongiorno', 'Difensori', 'alessandro-buongiorno'], [5, 'Benoît Ntambue', 'Badiashile', 'Difensori', 'benoit-ntambue-badiashile'],
  [13, 'Amir', 'Am. Rrahmani', 'Difensori', 'amir-am-rrahmani'], [16, 'Rafael', 'Rafa Marín', 'Difensori', 'rafael-rafa-marin'],
  [17, 'Mathias', 'Olivera', 'Difensori', 'mathias-olivera'], [22, 'Giovanni', 'Di Lorenzo', 'Difensori', 'giovanni-di-lorenzo'],
  [31, 'Sam', 'Beukema', 'Difensori', 'sam-beukema'], [35, 'Luca', 'Marianucci', 'Difensori', 'luca-marianucci'],
  [37, 'Leonardo', 'Spinazzola', 'Difensori', 'leonardo-spinazzola'],
  [2, 'Costantino', 'Favasuli', 'Centrocampisti', 'costantino-favasuli'], [6, 'Billy Clifford', 'Gilmour', 'Centrocampisti', 'billy-clifford-gilmour'],
  [8, 'Scott Francis', 'McTominay', 'Centrocampisti', 'scott-francis-mctominay'], [11, 'Kevin', 'De Bruyne', 'Centrocampisti', 'kevin-de-bruyne'],
  [68, 'Stanislav', 'Lobotka', 'Centrocampisti', 'stanislav-lobotka'], [99, 'Andre Frank', 'Anguissa', 'Centrocampisti', 'andre-frank-anguissa'],
  [7, 'David', 'Neres', 'Attaccanti', 'david-neres'], [19, 'Rasmus Winther', 'Højlund', 'Attaccanti', 'rasmus-winther-hojlund'],
  [20, 'Lorenzo', 'Lucca', 'Attaccanti', 'lorenzo-lucca'], [21, 'Matteo', 'Politano', 'Attaccanti', 'matteo-politano'],
  [23, '', 'Giovane', 'Attaccanti', 'giovane'], [26, 'Antonio', 'Vergara', 'Attaccanti', 'antonio-vergara'],
  [27, '', 'Alisson', 'Attaccanti', 'alisson'], [70, 'Noa Noell', 'Lang', 'Attaccanti', 'noa-noell-lang'],
];

const AZZ = '#00a7e1', VERDE = '#00a752', ROSSO = '#ed1b23', GIALLO = '#edd922';
const q = (s, r = document) => r.querySelector(s);
const qa = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (v, a, b) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hasGL = webglAvailable();

/* ---------- rosa: le schede nascono dai dati ufficiali ---------- */
const track = q('.rosa__track');
let ruolo = '';
ROSA.forEach(([n, nome, cognome, r, file]) => {
  if (r !== ruolo) {
    ruolo = r;
    const d = document.createElement('div');
    d.className = 'ruolo';
    d.innerHTML = `<span>${r}</span>`;
    track.appendChild(d);
  }
  const a = document.createElement('article');
  a.className = 'card';
  a.innerHTML = `<span class="card__n" aria-hidden="true">${n}</span>
    <img src="media/rosa/${file}.webp" alt="${`${nome} ${cognome}`.trim()}, numero ${n}" width="440" height="501" loading="lazy" decoding="async">
    <div class="card__info"><small>${nome || '&nbsp;'}</small><strong>${cognome}</strong></div>`;
  track.appendChild(a);
});

smoothScroll();
customCursor();

/* ---------- film: due riprese in catena, un solo video decodificato alla volta ---------- */
const vHero = q('#v-hero'), vStadio = q('#v-stadio'), shade = q('.film__shade'), nav = q('.nav');
[vHero, vStadio].forEach((v) => { v.src = isMobile ? v.dataset.srcMobile : v.dataset.src; v.pause(); });
window.addEventListener('touchstart', () => {
  // su iOS il seek parte solo dopo un primo play
  [vHero, vStadio].forEach((v) => { const p = v.play(); if (p) p.then(() => v.pause()).catch(() => {}); });
}, { once: true, passive: true });

/* ---------- avanzamento delle scene (sticky CSS, niente pin-spacer) ---------- */
const P = { golfo: 0, stadio: 0, pallone: 0, palmares: 0, saluto: 0 };
const scrub = reducedMotion ? true : 0.6;
['golfo', 'stadio', 'pallone', 'palmares'].forEach((k) => {
  gsap.to(P, { [k]: 1, ease: 'none', scrollTrigger: { trigger: `#${k}`, start: 'top top', end: 'bottom bottom', scrub } });
});
const scena = (trigger) => {
  const t = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger, start: 'top top', end: 'bottom bottom', scrub } });
  t.to({}, { duration: 1 }, 0);
  return t;
};

// 1. Golfo
const chars = splitText(q('[data-chars]'), 'chars');
const parole = (el) => splitText(el, 'words');
const wGolfo = parole(q('.golfo__quote [data-words]'));
scena('#golfo')
  .to('.golfo__ui', { autoAlpha: 0, duration: 0.05 }, 0.03)
  .to(shade, { opacity: 1, duration: 0.08 }, 0.17)
  .fromTo('.golfo__payoff', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, 0.24)
  .from(chars, { yPercent: 90, rotate: 7, opacity: 0, stagger: 0.006, duration: 0.07, ease: 'power3.out' }, 0.24)
  .from('.golfo__sub', { opacity: 0, y: 20, duration: 0.04 }, 0.32)
  .to('.golfo__payoff', { autoAlpha: 0, scale: 1.12, duration: 0.05, ease: 'power2.in' }, 0.53)
  .fromTo('.golfo__quote', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.03 }, 0.6)
  .fromTo(wGolfo, { opacity: 0.3 }, { opacity: 1, stagger: 0.01, duration: 0.03 }, 0.62)
  .to('.golfo__quote', { autoAlpha: 0, duration: 0.05 }, 0.88);

// 2. Stadio: testo gigante orizzontale (docs/gsap 010) + dati + cerchio azzurro che parte dal pallone
const PALLA = '50% 59%';   // posizione del pallone nell'ultimo fotogramma reale di stadio.mp4
const giant = q('.stadio__giant');
const wStadio = parole(q('.stadio__quote [data-words]'));
scena('#stadio')
  .fromTo(giant, { xPercent: 0, x: 0 }, { xPercent: -100, x: -window.innerWidth * 1.04, duration: 0.62 }, 0.02)
  .fromTo('.stadio__quote', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.03 }, 0.3)
  .fromTo(wStadio, { opacity: 0.22 }, { opacity: 1, stagger: 0.012, duration: 0.03 }, 0.32)
  .to('.stadio__quote', { autoAlpha: 0, duration: 0.04 }, 0.56)
  .fromTo('.stadio__card', { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: 0.05, ease: 'power2.out' }, 0.54)
  .to('.stadio__card', { autoAlpha: 0, duration: 0.04 }, 0.82)
  .fromTo('.wipe', { clipPath: `circle(0% at ${PALLA})` }, { clipPath: `circle(125% at ${PALLA})`, duration: 0.12, ease: 'power2.in' }, 0.88);

// 3. Pallone: tre capitoli in sequenza (docs/gsap 009)
const tPallone = scena('#pallone').to('.wipe', { autoAlpha: 0, duration: 0.05 }, 0.015);
qa('.cap').forEach((cap, i) => {
  const a = [0.17, 0.46, 0.78][i], b = [0.4, 0.72, 0.95][i];
  const da = isMobile ? { y: 40 } : { x: -50 };
  tPallone.fromTo(cap, { autoAlpha: 0, ...da }, { autoAlpha: 1, x: 0, y: 0, duration: 0.04, ease: 'power2.out' }, a)
    .to(cap, { autoAlpha: 0, duration: 0.03 }, b);
});

// 5. Rosa: scorrimento orizzontale pinnato (docs/gsap 011 / 033) con tre piani di profondità
const corsa = () => Math.max(0, track.scrollWidth - window.innerWidth);
const railBar = q('.rosa__rail i');
let rosaOn = false;
const rosaTween = gsap.to(track, {
  x: () => -corsa(), ease: 'none',
  scrollTrigger: {
    trigger: '.rosa__pin', pin: true, start: 'top top', end: () => `+=${corsa()}`, scrub, invalidateOnRefresh: true,
    onUpdate: (st) => { railBar.style.transform = `scaleX(${st.progress})`; },
  },
});
ScrollTrigger.create({ trigger: '.rosa', start: 'top 60px', end: 'bottom 60px', onToggle: (st) => { rosaOn = st.isActive; } });
qa('.card').forEach((card) => {
  const st = { trigger: card, containerAnimation: rosaTween, start: 'left right', end: 'right left', scrub: true };
  gsap.fromTo(q('.card__n', card), { xPercent: 26 }, { xPercent: -26, ease: 'none', scrollTrigger: st });
  gsap.fromTo(q('img', card), { xPercent: -5 }, { xPercent: 5, ease: 'none', scrollTrigger: { ...st } });
  if (!isMobile && window.matchMedia('(pointer: fine)').matches) {
    // tilt col puntatore (docs/gsap 039); su touch resta la parallasse dello scroll
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      gsap.to(card, { rotationY: ((e.clientX - r.left) / r.width - 0.5) * 12, rotationX: -((e.clientY - r.top) / r.height - 0.5) * 9, transformPerspective: 800, duration: 0.4, overwrite: 'auto' });
    });
    card.addEventListener('pointerleave', () => gsap.to(card, { rotationY: 0, rotationX: 0, duration: 0.7, ease: 'power3.out', overwrite: 'auto' }));
  }
});

// 6. Cento anni: marquee opposti legati allo scroll (docs/gsap 024) + reveal standard
qa('.marquee__row').forEach((row) => {
  const d = +row.dataset.dir;
  gsap.fromTo(row, { xPercent: d < 0 ? 0 : -32 }, { xPercent: d < 0 ? -32 : 0, ease: 'none', scrollTrigger: { trigger: '.cento', start: 'top bottom', end: 'bottom top', scrub: true } });
});
autoReveal();
// momenti storici: le righe entrano in sequenza
gsap.from('.momenti__list li', { opacity: 0, x: -28, duration: 0.7, ease: 'power3.out', stagger: 0.035, scrollTrigger: { trigger: '.momenti__list', start: 'top 82%' } });
// voce del nav accesa sul capitolo in vista
qa('.nav__links a').forEach((a) => {
  ScrollTrigger.create({ trigger: q(a.getAttribute('href')), start: 'top 55%', end: 'bottom 55%', onToggle: (st) => a.classList.toggle('is-on', st.isActive) });
});
gsap.to(P, { saluto: 1, ease: 'none', scrollTrigger: { trigger: '#saluto', start: 'top bottom', end: 'bottom bottom', scrub } });

// pulsanti magnetici (solo puntatore fine)
if (window.matchMedia('(pointer: fine)').matches) {
  qa('.btn, .nav__cta').forEach((b) => {
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * 0.22, y: (e.clientY - r.top - r.height / 2) * 0.3, duration: 0.3, overwrite: 'auto' });
    });
    b.addEventListener('pointerleave', () => gsap.to(b, { x: 0, y: 0, duration: 0.6, ease: 'elastic.out(1, 0.5)', overwrite: 'auto' }));
  });
}

// hero in quiete: il Golfo respira dentro le lettere e segue appena il puntatore (terzo piano di profondità)
if (!reducedMotion) {
  const respiro = gsap.fromTo(vHero, { scale: 1.05 }, { scale: 1.1, duration: 8, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  const hx = gsap.quickTo(vHero, 'x', { duration: 0.9, ease: 'power3' }), hy = gsap.quickTo(vHero, 'y', { duration: 0.9, ease: 'power3' });
  let quiete = true;
  window.addEventListener('pointermove', (e) => {
    if (!quiete) return;
    hx((e.clientX / window.innerWidth - 0.5) * -22); hy((e.clientY / window.innerHeight - 0.5) * -14);
  }, { passive: true });
  gsap.ticker.add(() => {
    const ora = P.golfo < 0.03;
    if (ora === quiete) return;
    quiete = ora;
    if (ora) gsap.to(vHero, { scale: 1.05, duration: 0.8, ease: 'power2.out', onComplete: () => { if (quiete) respiro.restart(); } });
    else { respiro.pause(); hx(0); hy(0); gsap.to(vHero, { scale: 1, duration: 0.8, ease: 'power2.out' }); }
  });
}

// audio: paesaggio sonoro sintetizzato, spento finché il visitatore non lo accende
const audio = paesaggioSonoro(P), btnAudio = q('.nav__audio');
btnAudio.addEventListener('click', async () => {
  const on = await audio.toggle();
  btnAudio.setAttribute('aria-pressed', String(on));
  btnAudio.setAttribute('aria-label', on ? "Spegni l'audio" : "Attiva l'audio");
});
gsap.ticker.add((t, dt) => audio.update(dt / 1000));
window.__audioNapoli = audio;   // per i test automatici (livello d'uscita)

// film, scrub e colore del nav: girano anche senza WebGL
const seek = (v, p) => {
  if (reducedMotion || v.seeking || v.readyState < 2 || !v.duration) return;
  const t = clamp(p) * (v.duration - 0.05);
  if (Math.abs(v.currentTime - t) > 1 / 30) v.currentTime = t;
};
let stadioPronto = false, veloPrima = 1;
gsap.ticker.add(() => {
  const heroOn = P.stadio < 0.002 && P.pallone < 0.002;
  const stadioOn = !heroOn && P.pallone < 0.2;
  vHero.classList.toggle('is-on', heroOn);
  vStadio.classList.toggle('is-on', stadioOn);
  if (heroOn) seek(vHero, P.golfo); else if (stadioOn) seek(vStadio, P.stadio);
  // lo stadio resta dietro al pallone 3D per un attimo, poi lascia il posto al blu notte
  const velo = stadioOn ? 1 - sstep(P.pallone, 0.07, 0.19) : 1;
  if (velo !== veloPrima) { veloPrima = velo; vStadio.style.opacity = velo; }
  if (!stadioPronto && P.golfo > 0.25) { stadioPronto = true; vStadio.preload = 'auto'; vStadio.load(); }
  nav.classList.toggle('nav--ink', (hasGL && P.golfo < 0.1) || rosaOn);
});

/* ---------- WebGL ---------- */
let scenaGL = null;

function buildScene() {
  const stage = createStage({ fov: 35, cameraPosition: [0, 0, 8], exposure: 1.05 });
  const { scene, camera, renderer } = stage;
  const canvas = renderer.domElement;
  const aspect = () => window.innerWidth / window.innerHeight;
  const DIST = isMobile ? 10.5 : 7.6, DIST_P = isMobile ? 11.5 : 9;

  // ambiente per i riflessi: cielo blu notte → azzurro con quattro "riflettori"
  {
    const env = new THREE.Scene();
    const sky = new THREE.Mesh(new THREE.SphereGeometry(20, 24, 12), new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec3 p; void main(){ float h = clamp(p.y / 20. * .5 + .5, 0., 1.); gl_FragColor = vec4(mix(vec3(.02, .05, .1), vec3(.05, .42, .62), h * h), 1.); }',
    }));
    env.add(sky);
    [[8, 9, 6, 6], [-9, 7, 4, 5], [0, 12, -8, 7], [-6, -4, 9, 3]].forEach(([x, y, z, s]) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 6, 6.4), side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
    });
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(env, 0.035).texture;
    pm.dispose();
  }
  scene.add(new THREE.HemisphereLight(0xdff3ff, 0x0b192d, 0.5));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(3, 5, 6); scene.add(key);
  const rim = new THREE.PointLight(0x00a7e1, 90, 0, 2); rim.position.set(-4.5, 2, -3); scene.add(rim);
  const warm = new THREE.PointLight(0xffd27a, 0, 0, 2); warm.position.set(3.5, -1.5, 3.5); scene.add(warm);

  /* --- maschera tipografica: parete azzurra con NAPOLI ritagliato --- */
  const maskTex = new THREE.CanvasTexture(document.createElement('canvas'));
  maskTex.minFilter = maskTex.magFilter = THREE.LinearFilter; maskTex.generateMipmaps = false;
  const mU = {
    uTex: { value: maskTex }, uZoom: { value: 1 }, uOpen: { value: 1.08 }, uAlpha: { value: 1 }, uTime: { value: 0 },
    uPivot: { value: new THREE.Vector2(0.5, 0.5) }, uPtr: { value: new THREE.Vector2() },
    uA: { value: new THREE.Color(AZZ).convertLinearToSRGB() }, uB: { value: new THREE.Color('#0d93cf').convertLinearToSRGB() },
  };
  const mask = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: mU, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `
      precision highp float;
      uniform sampler2D uTex; uniform float uZoom, uOpen, uAlpha, uTime; uniform vec2 uPivot, uPtr; uniform vec3 uA, uB;
      varying vec2 vUv;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){
        vec2 p = (vUv - uPivot) / uZoom + uPivot + uPtr / uZoom;
        float d = texture2D(uTex, p).r;
        if (p.x < 0. || p.x > 1. || p.y < 0. || p.y > 1.) d = 0.;
        float w = max(fwidth(d) * .8, .004);
        float dentro = smoothstep(uOpen - w, uOpen + w, d);
        vec3 col = mix(uB, uA, smoothstep(0., 1., vUv.y));
        col += (hash(vUv * vec2(1387., 921.) + uTime) - .5) * .02;
        col += smoothstep(uOpen - .25, uOpen, d) * (1. - dentro) * .09;   // bordo chiaro lungo le lettere
        gl_FragColor = vec4(col, (1. - dentro) * uAlpha);
      }`,
  }));
  mask.frustumCulled = false; mask.renderOrder = 10;
  scene.add(mask);

  function drawMask() {
    const c = maskTex.image, W = 2048, H = Math.min(4096, Math.round(W / aspect()));
    c.width = W; c.height = H;
    const x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
    const rows = aspect() < 0.8 ? ['NAP', 'OLI'] : ['NAPOLI'];
    const fam = 'beNapoli, "Arial Narrow", sans-serif';
    x.font = `400 100px ${fam}`;
    const w100 = Math.max(...rows.map((r) => x.measureText(r).width));
    const cap100 = x.measureText('N').actualBoundingBoxAscent || 72;
    let fs = (100 * W * (rows.length > 1 ? 0.86 : 0.9)) / w100;
    const maxH = H * (rows.length > 1 ? 0.6 : 0.56);
    fs = Math.min(fs, (maxH / (rows.length * cap100 * 1.14)) * 100);
    x.font = `400 ${fs}px ${fam}`;
    const cap = (cap100 * fs) / 100, gap = cap * 0.14, block = rows.length * cap + (rows.length - 1) * gap;
    let base = (H - block) / 2 + cap;
    x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
    if ('filter' in x) x.filter = `blur(${Math.max(2, fs * 0.006)}px)`;   // bordo sfumato: fa da distanza per la soglia
    let pivot = null;
    rows.forEach((r) => {
      const x0 = (W - x.measureText(r).width) / 2;
      x.fillText(r, x0, base);
      if (!pivot) pivot = { x0: x0 + x.measureText('NA').width, w: x.measureText('P').width, y: base - cap * 0.22 };
      base += cap + gap;
    });
    x.filter = 'none';
    // il perno dello zoom è l'asta della P: lì la lettera è piena e lo zoom "attraversa" il muro
    const y = Math.round(pivot.y), xs = Math.round(pivot.x0), n = Math.round(pivot.w);
    const px = x.getImageData(xs, y, n, 1).data;
    let a = -1, b = -1;
    for (let i = 0; i < n; i++) { if (px[i * 4] > 128) { if (a < 0) a = i; b = i; } else if (a >= 0) break; }
    const cx = a >= 0 ? xs + (a + b) / 2 : xs + n * 0.2;
    mU.uPivot.value.set(cx / W, 1 - y / H);
    maskTex.dispose();   // la tela cambia dimensione: la texture va riallocata
    maskTex.needsUpdate = true;
  }
  stage.onResize(drawMask);

  /* --- pallone: icosaedro troncato, 12 pentagoni azzurri + 20 esagoni bianchi --- */
  const ball = new THREE.Group(), orient = new THREE.Group();
  ball.add(orient); scene.add(ball);
  const panels = [];
  {
    const R = 1, t = (1 + Math.sqrt(5)) / 2;
    const V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map((v) => new THREE.Vector3(...v));
    const F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    const cut = (a, b) => V[a].clone().lerp(V[b], 1 / 3);
    const polys = F.map(([a, b, c]) => ({ hex: true, pts: [cut(a, b), cut(b, a), cut(b, c), cut(c, b), cut(c, a), cut(a, c)] }));
    V.forEach((v, i) => {
      const nb = new Set();
      F.forEach((f) => { if (f.includes(i)) f.forEach((k) => k !== i && nb.add(k)); });
      const n = v.clone().normalize();
      const u = new THREE.Vector3().subVectors(V[[...nb][0]], v).projectOnPlane(n).normalize();
      const w = new THREE.Vector3().crossVectors(n, u);
      const pts = [...nb].map((k) => cut(i, k)).sort((p1, p2) => {
        const d1 = p1.clone().sub(v), d2 = p2.clone().sub(v);
        return Math.atan2(d1.dot(w), d1.dot(u)) - Math.atan2(d2.dot(w), d2.dot(u));
      });
      polys.push({ hex: false, pts });
    });

    // grana della pelle
    const gc = document.createElement('canvas'); gc.width = gc.height = 128;
    const gx = gc.getContext('2d'), im = gx.createImageData(128, 128);
    for (let i = 0; i < 128 * 128; i++) { const v = 140 + Math.random() * 115; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
    gx.putImageData(im, 0, 0);
    const grana = new THREE.CanvasTexture(gc); grana.wrapS = grana.wrapT = THREE.RepeatWrapping; grana.repeat.set(2, 2);
    const mat = (color) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.44, clearcoat: 0.55, clearcoatRoughness: 0.32, bumpMap: grana, bumpScale: 0.6, envMapIntensity: 1 });
    const mBianco = mat(0xf1f4f8), mAzz = mat(0x0a94d6);
    const mDentro = new THREE.MeshStandardMaterial({ color: 0x0b192d, roughness: 0.8, side: THREE.BackSide });

    const N = isMobile ? 5 : 7;
    polys.forEach(({ hex, pts }) => {
      const c = pts.reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / pts.length);
      const nrm = c.clone().normalize(), C = nrm.clone().multiplyScalar(R);
      const tx = new THREE.Vector3().subVectors(pts[0], c).normalize(), ty = new THREE.Vector3().crossVectors(nrm, tx);
      const pos = [], uv = [], idx = [], seen = new Map();
      const vert = (wc, a, wa, b, wb) => {
        const p = new THREE.Vector3().addScaledVector(c, wc).addScaledVector(a, wa).addScaledVector(b, wb);
        const k = `${p.x.toFixed(4)},${p.y.toFixed(4)},${p.z.toFixed(4)}`;
        if (seen.has(k)) return seen.get(k);
        const e = 1 - wc, flat = p.clone().sub(c);                       // e: 0 al centro, 1 sul bordo
        const s = sstep(e, 0.78, 1);
        const r = R * (1 + 0.018 * (1 - e * e) - 0.055 * s);            // pannello bombato, cucitura incassata
        const v3 = c.clone().addScaledVector(flat, 0.975).normalize().multiplyScalar(r).sub(C);
        pos.push(v3.x, v3.y, v3.z); uv.push(flat.dot(tx) * 1.4 + 0.5, flat.dot(ty) * 1.4 + 0.5);
        seen.set(k, pos.length / 3 - 1);
        return pos.length / 3 - 1;
      };
      for (let s = 0; s < pts.length; s++) {
        const a = pts[s], b = pts[(s + 1) % pts.length], row = [];
        for (let i = 0; i <= N; i++) { row[i] = []; for (let j = 0; j <= i; j++) row[i][j] = vert(1 - i / N, a, (i - j) / N, b, j / N); }
        for (let i = 0; i < N; i++) for (let j = 0; j <= i; j++) {
          idx.push(row[i][j], row[i + 1][j], row[i + 1][j + 1]);
          if (j < i) idx.push(row[i][j], row[i + 1][j + 1], row[i][j + 1]);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx); g.computeVertexNormals();
      if (new THREE.Vector3().fromBufferAttribute(g.attributes.normal, 0).dot(nrm) < 0) {
        for (let i = 0; i < idx.length; i += 3) { const k = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = k; }
        g.setIndex(idx); g.computeVertexNormals();
      }
      const m = new THREE.Mesh(g, hex ? mBianco : mAzz);
      m.add(new THREE.Mesh(g, mDentro));
      m.position.copy(C);
      m.userData = { C, amp: 0.9 + Math.random() * 1.3, ang: (Math.random() - 0.5) * 3.4, axis: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(), seed: Math.random() * 6.28 };
      orient.add(m); panels.push(m);
    });
    // un pentagono azzurro guarda la camera: il cerchio azzurro della transizione "è" quel pannello
    orient.quaternion.setFromUnitVectors(V[0].clone().normalize(), new THREE.Vector3(0, 0, 1));
  }
  const core = new THREE.PointLight(0x7fd8ff, 0, 0, 2); ball.add(core);
  const setBall = (E, shrink, t) => {
    panels.forEach((m) => {
      const u = m.userData, k = 1 + E * u.amp + (E > 0 ? Math.sin(t * 0.7 + u.seed) * 0.04 * E : 0);
      m.position.copy(u.C).multiplyScalar(k);
      m.quaternion.setFromAxisAngle(u.axis, E * u.ang + (E > 0 ? Math.sin(t * 0.5 + u.seed) * 0.12 * E : 0));
      m.scale.setScalar(1 - shrink);
    });
  };

  /* --- particelle che cambiano figura: sfera → 1987 → 1990 → 2023 → 2025 → scudetto --- */
  const COUNT = isMobile ? 5200 : 14000;
  const CY = 0.35;
  const visW = () => 2 * DIST_P * Math.tan(THREE.MathUtils.degToRad(17.5)) * aspect();
  const targets = [];
  // i colori passano allo shader già in sRGB (ShaderMaterial non li converte)
  const [cBianco, cAzz, cGiallo, cVerde, cRosso] = ['#ffffff', '#27b6ee', GIALLO, VERDE, ROSSO].map((c) => new THREE.Color(c).convertLinearToSRGB());
  const sample = (draw, color, width, zDepth = 0.16) => {
    const cw = 900, ch = 520, c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const x = c.getContext('2d'); draw(x, cw, ch);
    const d = x.getImageData(0, 0, cw, ch).data, pix = [];
    for (let i = 0; i < cw * ch; i += 2) if (d[i * 4 + 3] > 128) pix.push(i);
    const pos = new Float32Array(COUNT * 3), col = new Float32Array(COUNT * 3), k = width / cw, tmp = new THREE.Color();
    for (let i = 0; i < COUNT; i++) {
      const p = pix[(Math.random() * pix.length) | 0], px = p % cw, py = (p / cw) | 0;
      pos[i * 3] = (px + Math.random() - cw / 2) * k;
      pos[i * 3 + 1] = -(py + Math.random() - ch / 2) * k + CY;
      pos[i * 3 + 2] = (Math.random() - 0.5) * zDepth;
      color(tmp, px / cw, py / ch, d, p);
      col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
    }
    return { pos, col };
  };
  const alza = (t, dy) => { for (let i = 1; i < t.pos.length; i += 3) t.pos[i] += dy; return t; };
  function buildTargets() {
    targets.length = 0;
    // 0: sfera, dove un attimo prima c'era il pallone
    const pos = new Float32Array(COUNT * 3), col = new Float32Array(COUNT * 3);
    for (let i = 0; i < COUNT; i++) {
      const u = Math.random() * 2 - 1, a = Math.random() * 6.283, r = Math.sqrt(1 - u * u), R = 1.02 + Math.random() * 0.03;
      pos[i * 3] = r * Math.cos(a) * R; pos[i * 3 + 1] = u * R + CY; pos[i * 3 + 2] = r * Math.sin(a) * R;
      const c = Math.random() < 0.38 ? cAzz : cBianco; col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    targets.push({ pos, col });
    const w = Math.min(isMobile ? 3.2 : 6.2, visW() * 0.84);
    ['1987', '1990', '2023', '2025'].forEach((anno) => targets.push(sample((x, cw, ch) => {
      x.font = '400 400px beNapoli, "Arial Narrow", sans-serif';
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
      const m = x.measureText(anno); x.save(); x.translate(cw / 2, ch / 2 + 16); x.scale(Math.min(1, (cw * 0.96) / m.width), 1); x.fillText(anno, 0, 0); x.restore();
    }, (c) => { const r = Math.random(); c.copy(r < 0.62 ? cBianco : r < 0.94 ? cAzz : cGiallo); }, w)));
    // 5: lo scudetto tricolore
    targets.push(alza(sample((x, cw, ch) => {
      const s = ch * 0.92, x0 = cw / 2 - s * 0.39, y0 = ch * 0.04, W = s * 0.78;
      x.beginPath(); x.moveTo(x0, y0); x.lineTo(x0 + W, y0); x.lineTo(x0 + W, y0 + s * 0.5);
      x.quadraticCurveTo(x0 + W, y0 + s * 0.86, x0 + W / 2, y0 + s); x.quadraticCurveTo(x0, y0 + s * 0.86, x0, y0 + s * 0.5); x.closePath();
      x.fillStyle = '#fff'; x.fill();
    }, (c, u) => { const k = (u - 0.5) / 0.4; c.copy(k < -0.33 ? cVerde : k > 0.33 ? cRosso : cBianco); }, Math.min(isMobile ? 3 : 4, visW() * 0.86), 0.3), isMobile ? 1.2 : 1.3));
  }
  const pGeo = new THREE.BufferGeometry();
  const aFrom = new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3), aTo = new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3);
  const cFrom = new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3), cTo = new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3);
  const seeds = new Float32Array(COUNT); for (let i = 0; i < COUNT; i++) seeds[i] = Math.random();
  pGeo.setAttribute('position', aTo); pGeo.setAttribute('aFrom', aFrom); pGeo.setAttribute('aColFrom', cFrom); pGeo.setAttribute('aColTo', cTo);
  pGeo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  const pU = { uMix: { value: 0 }, uTime: { value: 0 }, uOpacity: { value: 0 }, uSize: { value: isMobile ? 26 : 36 }, uSwirl: { value: reducedMotion ? 0 : 1 } };
  const points = new THREE.Points(pGeo, new THREE.ShaderMaterial({
    uniforms: pU, transparent: true, depthWrite: false,
    vertexShader: `
      attribute vec3 aFrom, aColFrom, aColTo; attribute float aSeed;
      uniform float uMix, uTime, uSize, uSwirl; varying vec3 vCol; varying float vA;
      void main(){
        float m = clamp((uMix - aSeed * .34) / .66, 0., 1.); m = m * m * (3. - 2. * m);
        vec3 p = mix(aFrom, position, m);
        float sw = sin(m * 3.14159) * uSwirl;
        p += sw * vec3(sin(aSeed * 40. + uTime * .9), cos(aSeed * 33. + uTime * .7), sin(aSeed * 17. + uTime * .5)) * (.5 + aSeed * .9);
        p.xy += .008 * vec2(sin(uTime * 1.3 + aSeed * 90.), cos(uTime * 1.1 + aSeed * 70.)) * uSwirl;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * (.55 + aSeed * .9) / -mv.z;
        vCol = mix(aColFrom, aColTo, m); vA = .75 + .25 * sin(uTime * 2. + aSeed * 50.);
      }`,
    fragmentShader: `
      uniform float uOpacity; varying vec3 vCol; varying float vA;
      void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vCol, smoothstep(.5, .28, d) * uOpacity * vA); }`,
  }));
  points.frustumCulled = false; points.visible = false; scene.add(points);
  let passo = -1;
  const setPasso = (i) => {
    passo = i;
    aFrom.array.set(targets[i].pos); aTo.array.set(targets[i + 1].pos);
    cFrom.array.set(targets[i].col); cTo.array.set(targets[i + 1].col);
    aFrom.needsUpdate = aTo.needsUpdate = cFrom.needsUpdate = cTo.needsUpdate = true;
  };
  stage.onResize(() => { if (targets.length) { buildTargets(); setPasso(Math.max(0, passo)); } });

  // coriandoli d'ambiente, due piani di profondità
  const nC = isMobile ? 110 : 340;
  const cor1 = particles({ count: nC, spread: [18, 11, 9], size: 0.07, color: 0x4fc6f2, opacity: 0.85 });
  const cor2 = particles({ count: nC, spread: [22, 13, 14], size: 0.045, color: 0xffffff, opacity: 0.7 });
  scene.add(cor1, cor2);

  // didascalie del palmarès: si accendono quando la figura è composta
  const steps = qa('.palmares__steps li'), trofei = q('.trofei'), titolo = q('.palmares__title');
  const stato = new Map();
  const mostra = (el, on) => {
    if (stato.get(el) === on) return;
    stato.set(el, on);
    gsap.to(el, { autoAlpha: on ? 1 : 0, y: on ? 0 : 24, duration: on ? 0.5 : 0.25, ease: 'power2.out', overwrite: true });
  };
  [...steps, trofei, titolo].forEach((el) => gsap.set(el, { autoAlpha: 0, y: 24 }));

  const look = new THREE.Vector3();
  stage.onFrame((t, dt, ptr) => {
    const g = P.golfo, s = P.stadio, b = P.pallone, m = P.palmares, f = P.saluto;
    const z = clamp(g / 0.2);
    const maskOn = z < 1 && s < 0.002;
    const ballOn = (s > 0.9 && m < 0.12) || f > 0.02;
    const partOn = m > 0.004 && f < 0.02 && m < 0.9995;
    // durante il volo e la discesa nello stadio lavora solo il video: il canvas si riaccende per il pallone
    const active = maskOn || (s > 0.86 && m < 0.9995) || f > 0.02;
    canvas.style.visibility = active ? 'visible' : 'hidden';
    stage.setActive(active);
    if (!active) return;

    // maschera: zoom esponenziale dentro l'asta della P
    mask.visible = maskOn;
    if (maskOn) {
      mU.uZoom.value = Math.pow(120, z * z);
      mU.uAlpha.value = 1 - sstep(z, 0.8, 1);
      mU.uTime.value = t;
      mU.uPtr.value.set(ptr.sx * 0.006, ptr.sy * 0.006);
    }

    // pallone
    ball.visible = ballOn;
    let E = 0;
    if (ballOn && f <= 0.02) {
      const dolly = sstep(b, 0, 0.16), side = sstep(b, 0.1, 0.3) * (1 - sstep(b, 0.88, 1));
      E = sstep(b, 0.44, 0.6) * (1 - sstep(b, 0.76, 0.9));
      const D = sstep(m, 0, 0.08);
      setBall(E + D * 1.5, D, t);
      ball.position.set(isMobile ? 0 : side * 1.75, lerp(isMobile ? side * 1.1 : 0, CY, sstep(b, 0.88, 1)), 0);
      ball.scale.setScalar(1);
      ball.rotation.set(Math.sin(b * 5) * 0.28 * dolly, b * Math.PI * 2.4 + t * 0.12 * dolly * (1 - E * 0.6), 0);
      const dist = lerp(lerp(1.43, DIST, dolly), DIST_P, sstep(m, 0, 0.1));
      const a = Math.sin(clamp((b - 0.14) / 0.8) * Math.PI * 2) * 0.42;
      camera.position.set(Math.sin(a) * dist + ptr.sx * 0.3 * dolly, 0.25 * dolly + ptr.sy * 0.2 * dolly, Math.cos(a) * dist);
      look.set(0, CY * sstep(b, 0.88, 1), 0);
    } else if (f > 0.02) {
      // saluto: il pallone torna, piccolo, in basso
      setBall(0, 0, t);
      ball.position.set(isMobile ? 0.9 : 4.3, lerp(-4.6, isMobile ? -3.1 : -1.9, sstep(f, 0.1, 0.8)), 0);
      ball.scale.setScalar(isMobile ? 0.62 : 0.85);
      ball.rotation.set(0.3, t * 0.35, 0);
      camera.position.set(ptr.sx * 0.3, ptr.sy * 0.2, 8); look.set(0, 0, 0);
    } else {
      const dist = m > 0 ? DIST_P : 8;
      camera.position.set(ptr.sx * 0.35, ptr.sy * 0.22 + (m > 0 ? 0.25 : 0), dist); look.set(0, m > 0 ? CY : 0, 0);
    }
    camera.lookAt(look);

    // luce: fredda sul pallone intero, calda quando si apre
    warm.intensity = E * 70 + (partOn ? 12 : 0);
    core.intensity = E * 26;
    key.intensity = 2.2 - E * 0.7;
    rim.intensity = 90 + E * 60;

    // particelle
    points.visible = partOn;
    if (partOn) {
      const S = m * 5.6, i = Math.min(4, Math.floor(S)), fr = S - i;
      if (i !== passo) setPasso(i);
      pU.uMix.value = clamp((fr - 0.3) / 0.6);
      pU.uTime.value = t;
      pU.uOpacity.value = sstep(m, 0.015, 0.07);
      points.rotation.set(-ptr.sy * 0.1, ptr.sx * 0.2, 0);
      steps.forEach((el, k) => mostra(el, S > k + 0.85 && S < k + 1.3));
      mostra(trofei, S > 4.9);
    }
    mostra(titolo, m > 0.03 && m < 0.9995);

    cor1.rotation.y = t * 0.03; cor1.position.y = Math.sin(t * 0.2) * 0.4;
    cor2.rotation.y = -t * 0.02; cor2.rotation.x = Math.sin(t * 0.1) * 0.1;
    cor1.visible = cor2.visible = !maskOn;
  });

  return {
    ready() { drawMask(); buildTargets(); setPasso(0); },
    apri() { gsap.to(mU.uOpen, { value: 0.5, duration: reducedMotion ? 0 : 1.7, ease: 'power3.out' }); },
  };
}

if (hasGL) scenaGL = buildScene(); else noWebGLFallback();

/* ---------- avvio: il contatore 1926 → 2026 segue il caricamento reale ---------- */
const anno = q('.intro__year'), barra = q('.intro__bar i'), conta = { v: 1926 };
const font = document.fonts ? Promise.all([document.fonts.load('400 100px beNapoli'), document.fonts.load('400 16px "Work Sans"'), document.fonts.ready]) : Promise.resolve();
const logo = new Promise((r) => { const i = new Image(); i.onload = i.onerror = r; i.src = 'media/brand/sscn-tondo.svg'; });
const compiti = [font, logo, mediaReady(vHero)];
let fatti = 0;
compiti.forEach((p) => Promise.resolve(p).catch(() => {}).finally(() => {
  fatti++;
  gsap.to(conta, { v: 1926 + (100 * fatti) / compiti.length, duration: 0.6, ease: 'power2.out', onUpdate: () => { anno.textContent = Math.round(conta.v); } });
  gsap.to(barra, { scaleX: fatti / compiti.length, duration: 0.5 });
}));
Promise.race([Promise.allSettled(compiti), new Promise((r) => setTimeout(r, 6000))]).then(() => {
  if (scenaGL) scenaGL.ready();
  document.documentElement.classList.add('is-ready');
  ScrollTrigger.refresh();
  const intro = q('.intro');
  gsap.timeline({ delay: reducedMotion ? 0 : 0.75, onComplete: () => intro.remove() })
    .to('.intro__core', { autoAlpha: 0, scale: 0.9, duration: 0.35, ease: 'power2.in' })
    .add(() => { if (scenaGL) scenaGL.apri(); })
    .to('.intro__half--a', { yPercent: -101, duration: 1, ease: 'expo.inOut' }, '<')
    .to('.intro__half--b', { yPercent: 101, duration: 1, ease: 'expo.inOut' }, '<')
    .from('.golfo__ui > *', { opacity: 0, y: 18, stagger: 0.08, duration: 0.8, ease: 'power3.out' }, '-=0.45');
});
