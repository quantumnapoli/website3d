// Onda — quattro hero uno sotto l'altro. In ognuno otto prodotti 3D scorrono in orizzontale su un'onda:
// bicchieri da asporto, tazzine da espresso, bottiglie di vino, lattine di birra.
// Tutto procedurale: profili di rivoluzione, materiali fisici, grafiche disegnate su canvas. Nessuna immagine.
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, autoReveal, boot,
  webglAvailable, noWebGLFallback, customCursor, isMobile, reducedMotion,
} from './_shared/engine/core.js';

// ================================================================ dati (brand di fantasia "Onda")
const HEROES = [
  {
    id: 'tazze', nav: 'Tazze', theme: 'light', bg: '#efe6d8', kind: 'cup',
    kicker: 'Onda Coffee · da asporto', title: 'Il caffè che segue la corrente',
    lead: 'Otto bicchieri di carta in fila su un\'onda. Scorri per farli passare, trascinali o passaci sopra con il mouse.',
    items: [
      { name: 'Espresso', sub: 'Caffè', c: '#7a2a1c', ink: '#f6ecdc' },
      { name: 'Americano', sub: 'Caffè lungo', c: '#c9a35a', ink: '#2a1612' },
      { name: 'Cappuccino', sub: 'Con latte', c: '#1b1515', ink: '#f6ecdc', mark: '#d9662b' },
      { name: 'Mocaccino', sub: 'Con cacao', c: '#d9662b', ink: '#fff5e8' },
      { name: 'Latte', sub: 'Con latte', c: '#efe3cc', ink: '#5a2418' },
      { name: 'Ginseng', sub: 'Bevanda', c: '#8a9a6a', ink: '#1f2414' },
      { name: 'Orzo', sub: 'Bevanda', c: '#a3262a', ink: '#fff1e6' },
      { name: 'Cortado', sub: 'Con latte', c: '#3a2a24', ink: '#e8c98a' },
    ],
  },
  {
    id: 'tazzine', nav: 'Tazzine', theme: 'dark', bg: '#22140f', kind: 'espresso',
    kicker: 'Onda Espresso · al banco', title: 'Una tazzina dopo l\'altra',
    lead: 'Porcellana smaltata, piattino e crema in superficie. L\'onda le porta avanti senza versare una goccia.',
    items: [
      { name: 'Ristretto', sub: 'Espresso', c: '#f4efe6' },
      { name: 'Lungo', sub: 'Espresso', c: '#b4532f' },
      { name: 'Macchiato', sub: 'Con latte', c: '#e9dcc4' },
      { name: 'Corretto', sub: 'Espresso', c: '#1a1414' },
      { name: 'Decaffeinato', sub: 'Espresso', c: '#7d8a5c' },
      { name: 'Doppio', sub: 'Espresso', c: '#c9a24a' },
      { name: 'Marocchino', sub: 'Con cacao', c: '#6e1a28' },
      { name: 'Al vetro', sub: 'Espresso', c: '#2f4a5a' },
    ],
  },
  {
    id: 'bottiglie', nav: 'Bottiglie', theme: 'light', bg: '#e9ddd2', kind: 'bottle',
    kicker: 'Onda Cantina · vini', title: 'Otto vini, una sola onda',
    lead: 'Vetro scuro e vetro chiaro, capsule metalliche ed etichette di carta. Il vino si vede dove il vetro lo lascia vedere.',
    items: [
      { name: 'Aglianico',   sub: 'Rosso',  shape: 'bordeaux', glass: 0x1d2a18, flint: false, cap: 0x6e1a28, paper: '#f3ead9', ink: '#2a1316', mark: '#6e1a28' },
      { name: 'Falanghina',  sub: 'Bianco', shape: 'burgundy', glass: 0xd9e4cf, flint: true,  wine: 0xd9a92e, cap: 0xc9a24a, paper: '#2a1316', ink: '#efe6d8', mark: '#c9a24a' },
      { name: 'Piedirosso',  sub: 'Rosso',  shape: 'bordeaux', glass: 0x3a2210, flint: false, cap: 0x141012, paper: '#c97a4a', ink: '#1d0f0c', mark: '#1d0f0c' },
      { name: 'Fiano',       sub: 'Bianco', shape: 'burgundy', glass: 0xe5eadb, flint: true,  wine: 0xcfa83a, cap: 0x7d8a5c, paper: '#f3ead9', ink: '#2c3320', mark: '#7d8a5c' },
      { name: 'Rosato',      sub: 'Rosato', shape: 'bordeaux', glass: 0xf2e6e2, flint: true,  wine: 0xe0605f, cap: 0xc9867a, paper: '#efe6d8', ink: '#5a1f24', mark: '#c9606a' },
      { name: 'Greco',       sub: 'Bianco', shape: 'burgundy', glass: 0x52653a, flint: false, cap: 0xefe6d8, paper: '#e3c65f', ink: '#2a1316', mark: '#2a1316' },
      { name: 'Primitivo',   sub: 'Rosso',  shape: 'bordeaux', glass: 0x120d0e, flint: false, cap: 0xc9a24a, paper: '#141012', ink: '#e8d9b8', mark: '#c9a24a' },
      { name: 'Pallagrello', sub: 'Bianco', shape: 'burgundy', glass: 0x6b4a1c, flint: false, cap: 0xb4532f, paper: '#f3ead9', ink: '#3a1a10', mark: '#b4532f' },
    ],
  },
  {
    id: 'lattine', nav: 'Lattine', theme: 'dark', bg: '#10302b', kind: 'can',
    kicker: 'Onda Birra · in lattina', title: 'Fresca, in fila, in movimento',
    lead: 'Alluminio spazzolato, linguetta e grafica a tutto giro. Girano su se stesse mentre l\'onda le solleva.',
    items: [
      { name: 'Lager', sub: 'Bionda', c: '#e9b949', ink: '#1a1414', alt: '#d9662b' },
      { name: 'IPA', sub: 'Luppolata', c: '#2f7a4e', ink: '#f6ecdc', alt: '#e9d36a' },
      { name: 'Stout', sub: 'Scura', c: '#161112', ink: '#e8c98a', alt: '#6e1a28' },
      { name: 'Weiss', sub: 'Di frumento', c: '#f1e4c8', ink: '#2a3a6a', alt: '#6f8fc9' },
      { name: 'Red Ale', sub: 'Ambrata', c: '#a3262a', ink: '#fff1e6', alt: '#f0b04a' },
      { name: 'Pils', sub: 'Bionda', c: '#7fb7c9', ink: '#0f2430', alt: '#f6ecdc' },
      { name: 'Blanche', sub: 'Di frumento', c: '#f6f0e6', ink: '#b4532f', alt: '#e9b949' },
      { name: 'APA', sub: 'Luppolata', c: '#d9662b', ink: '#1a1414', alt: '#2f7a4e' },
    ],
  },
];

const pad = (n) => String(n).padStart(2, '0');
const swatch = (kind, it) => {
  if (kind !== 'bottle') return it.c;
  const h = it.flint ? it.wine : it.cap === 0xefe6d8 ? it.glass : it.cap;
  return '#' + h.toString(16).padStart(6, '0');
};

// ================================================================ markup delle hero
document.querySelector('[data-heroes]').innerHTML = HEROES.map((h, hi) => `
  <section class="hero" id="${h.id}" data-theme="${h.theme}" aria-label="${h.nav}">
    <div class="hero__stage">
      <p class="hero__index">${pad(hi + 1)} — ${h.nav}</p>
      <div class="hero__count" aria-live="polite"><b data-count>01</b><span>/ ${pad(h.items.length)}</span></div>
      <div class="hero__copy">
        <p class="kicker">${h.kicker}</p>
        ${hi === 0 ? '<h1' : '<h2'} class="hero__title" data-split="words">${h.title}${hi === 0 ? '</h1>' : '</h2>'}
        <p class="hero__lead">${h.lead}</p>
      </div>
      <div class="hero__now" aria-live="polite">
        <span class="hero__dot" data-dot></span>
        <div><p class="hero__type" data-type></p><p class="hero__name" data-name></p></div>
      </div>
      <div class="hero__progress" aria-hidden="true"><i data-bar></i></div>
      ${hi === 0 ? '<p class="hero__hint" aria-hidden="true">Scorri</p>' : ''}
    </div>
  </section>`).join('');
document.querySelector('[data-nav]').innerHTML = HEROES.map((h, i) => `<a href="#${h.id}"${i === 0 ? ' aria-current="true"' : ''}>${h.nav}</a>`).join('');

smoothScroll();
customCursor();
autoReveal();

// stato per hero: avanzamento, trascinamento, elementi UI
HEROES.forEach((h) => {
  const el = document.getElementById(h.id);
  h.el = el;
  h.stageEl = el.querySelector('.hero__stage');
  h.ui = { count: el.querySelector('[data-count]'), name: el.querySelector('[data-name]'), type: el.querySelector('[data-type]'), dot: el.querySelector('[data-dot]'), bar: el.querySelector('[data-bar]') };
  h.p = 0; h.drag = 0; h.dragVel = 0; h.active = -1;
  ScrollTrigger.create({
    trigger: el, start: 'top top', end: 'bottom bottom',
    onUpdate: (st) => { h.p = st.progress; h.ui.bar.style.transform = `scaleX(${st.progress})`; },
  });
  // colore di pagina e tema del testo seguono la hero al centro dello schermo
  ScrollTrigger.create({
    trigger: el, start: 'top 55%', end: 'bottom 55%',
    onToggle: (st) => {
      if (!st.isActive) return;
      gsap.to(document.body, { backgroundColor: h.bg, duration: 0.9, ease: 'power2.out' });
      document.documentElement.dataset.theme = h.theme;
      document.querySelectorAll('[data-nav] a').forEach((a) => a.toggleAttribute('aria-current', a.getAttribute('href') === `#${h.id}`));
    },
  });
  setActive(h, 0, true);
});
document.body.style.backgroundColor = HEROES[0].bg;
document.documentElement.dataset.theme = HEROES[0].theme;
gsap.to('.hero__hint', { autoAlpha: 0, scrollTrigger: { trigger: '#tazze', start: 'top top', end: '+=200', scrub: true } });
ScrollTrigger.create({ trigger: '#nota', start: 'top 55%', onEnter: () => gsap.to(document.body, { backgroundColor: '#1c1012', duration: 0.6 }), onLeaveBack: () => gsap.to(document.body, { backgroundColor: HEROES[3].bg, duration: 0.6 }) });

function setActive(h, i, instant = false) {
  if (i === h.active) return;
  h.active = i;
  const it = h.items[i];
  h.ui.count.textContent = pad(i + 1);
  h.ui.dot.style.background = swatch(h.kind, it);
  if (instant) { h.ui.name.textContent = it.name; h.ui.type.textContent = it.sub; return; }
  const els = [h.ui.name, h.ui.type];
  if (h.tl) h.tl.kill();
  h.tl = gsap.timeline()
    .to(els, { yPercent: -40, autoAlpha: 0, duration: 0.16, ease: 'power2.in' })
    .add(() => { h.ui.name.textContent = it.name; h.ui.type.textContent = it.sub; })
    .fromTo(els, { yPercent: 40, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.4, ease: 'power3.out', stagger: 0.04 });
}

// ================================================================ utilità canvas
function canvasTex(w, h, draw, { repeatSeam = false } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeatSeam) t.wrapS = THREE.RepeatWrapping;
  return t;
}
function grain(g, w, h, n = 2400, a = 0.05) {
  for (let k = 0; k < n; k++) {
    g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * a})`;
    g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }
}
function text(g, str, x, y, font, color, spacing = 0) {
  g.font = font; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.letterSpacing = `${spacing}px`;
  g.fillText(str, x, y);
  g.letterSpacing = '0px';
}
// icona: tazzina con vapore, tracciata (originale, non copiata dal riferimento)
function steamCup(g, cx, cy, s, color, lw) {
  g.strokeStyle = color; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(cx - 90 * s, cy - 20 * s);
  g.bezierCurveTo(cx - 90 * s, cy + 70 * s, cx + 90 * s, cy + 70 * s, cx + 90 * s, cy - 20 * s);
  g.closePath(); g.stroke();
  g.beginPath(); g.ellipse(cx + 104 * s, cy + 4 * s, 22 * s, 26 * s, 0, -1.4, 1.4); g.stroke();
  g.beginPath(); g.ellipse(cx, cy + 74 * s, 150 * s, 18 * s, 0, 0.15, Math.PI - 0.15); g.stroke();
  for (let k = -1; k <= 1; k++) {
    g.beginPath();
    const x0 = cx + k * 38 * s;
    g.moveTo(x0, cy - 40 * s);
    g.bezierCurveTo(x0 - 22 * s, cy - 70 * s, x0 + 22 * s, cy - 95 * s, x0, cy - 130 * s);
    g.stroke();
  }
}
function wave(g, x0, y0, w, amp, cycles, color, lw, ph = 0) {
  g.strokeStyle = color; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath();
  for (let x = 0; x <= w; x += 4) {
    const y = y0 + Math.sin((x / w) * Math.PI * 2 * cycles + ph) * amp;
    x === 0 ? g.moveTo(x0 + x, y) : g.lineTo(x0 + x, y);
  }
  g.stroke();
}

// ================================================================ ambiente da studio (softbox nei riflessi)
function studioEnv(renderer) {
  const env = new THREE.Scene();
  // stanza a gradiente: soffitto chiaro, pavimento caldo che rimbalza luce dal basso
  const room = new THREE.Mesh(new THREE.SphereGeometry(14, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'varying vec3 vP; void main(){ float h = normalize(vP).y; vec3 top = vec3(1.05,1.0,0.94); vec3 mid = vec3(0.5,0.45,0.4); vec3 low = vec3(0.62,0.47,0.34); gl_FragColor = vec4(h > 0.0 ? mix(mid, top, pow(h, 0.8)) : mix(mid, low, pow(-h, 0.6)), 1.0); }',
  }));
  env.add(room);
  const box = (w, h, x, y, z, ry, k, rx = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k * 0.97, k * 0.92), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.rotation.set(rx, ry, 0); env.add(m);
  };
  box(1.6, 10, -8, 0, 3, Math.PI / 2, 5.5);      // striscia sinistra (il riflesso verticale sul vetro)
  box(1.0, 10, 8, 0, 2, -Math.PI / 2, 3.8);      // striscia destra, più stretta
  box(2.2, 10, -5, 0, -8, 0.4, 3);             // controluce dietro a sinistra
  box(2.2, 10, 5, 0, -8, -0.4, 3);             // controluce dietro a destra
  box(9, 5, 0, 8, 1, 0, 5, Math.PI / 2);       // softbox dall'alto
  box(7, 3, 0, 1, 11, Math.PI, 1.4);           // fronte morbido
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(env, 0.035).texture;
  pm.dispose();
  return tex;
}

const SEG = isMobile ? 48 : 96;
const lathe = (pts, smooth = 120) => {
  const curve = new THREE.SplineCurve(pts.map(([r, y]) => new THREE.Vector2(r, y)));
  const g = new THREE.LatheGeometry(curve.getPoints(smooth), SEG, Math.PI, Math.PI * 2);
  g.computeVertexNormals();
  return g;
};
const shared = {};
const once = (key, fn) => shared[key] || (shared[key] = fn());

// texture di rilievo condivise (generate a runtime, nessuna immagine)
function dataTex(w, h, draw, repeat = [1, 1]) {
  const t = canvasTex(w, h, draw);
  t.colorSpace = THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  return t;
}
const paperBump = () => once('paperBump', () => dataTex(512, 512, (g, w, h) => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
  for (let k = 0; k < 9000; k++) {          // fibre corte in tutte le direzioni
    const x = Math.random() * w, y = Math.random() * h, a = Math.random() * 6.28, l = 2 + Math.random() * 9;
    g.strokeStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${0.05 + Math.random() * 0.12})`;
    g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
}, [3, 2]));
const ridgeBump = () => once('ridgeBump', () => dataTex(256, 16, (g, w, h) => {
  for (let x = 0; x < w; x += 4) { g.fillStyle = x % 8 ? '#6a6a6a' : '#a0a0a0'; g.fillRect(x, 0, 4, h); }
}, [6, 1]));
// condensa: gocce grandi e piccole, la stessa disposizione per rilievo e lucidità
const condensation = () => once('drops', () => {
  const drops = [];
  for (let k = 0; k < 700; k++) drops.push({ x: Math.random() * 2048, y: 80 + Math.random() * 860, r: Math.random() < 0.15 ? 7 + Math.random() * 9 : 1.5 + Math.random() * 4.5 });
  const paint = (bump) => (g, w, h) => {
    g.fillStyle = bump ? '#7a7a7a' : '#5a5a5a'; g.fillRect(0, 0, w, h);
    drops.forEach((d) => {
      if (d.r > 9) { // goccia che cola: scia verticale
        g.fillStyle = bump ? 'rgba(150,150,150,.5)' : 'rgba(10,10,10,.6)';
        g.fillRect(d.x - d.r * 0.35, d.y, d.r * 0.7, 40 + d.r * 6);
      }
      const gr = g.createRadialGradient(d.x - d.r * 0.25, d.y - d.r * 0.25, 0, d.x, d.y, d.r);
      if (bump) { gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.7, '#c8c8c8'); gr.addColorStop(1, 'rgba(122,122,122,0)'); }
      else { gr.addColorStop(0, '#050505'); gr.addColorStop(0.85, '#101010'); gr.addColorStop(1, 'rgba(90,90,90,0)'); }
      g.fillStyle = gr; g.beginPath(); g.ellipse(d.x, d.y, d.r, d.r * 1.15, 0, 0, 6.29); g.fill();
    });
  };
  return { bump: dataTex(2048, 1024, paint(true)), rough: dataTex(2048, 1024, paint(false)) };
});

// vetro: più trasparente dove lo si guarda di fronte, più riflettente sui bordi (Fresnel)
function fresnelGlass(params, edge = 0.85) {
  const m = new THREE.MeshPhysicalMaterial(params);
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>',
      `float fres = pow(1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 2.2);
       diffuseColor.a = mix(diffuseColor.a, 1.0, fres * ${edge.toFixed(2)});
       #include <opaque_fragment>`);
  };
  return m;
}

// ================================================================ 1. bicchiere da asporto
function makeCup(it, i) {
  const G = once('cup', () => {
    const body = new THREE.CylinderGeometry(0.5, 0.36, 1.66, SEG, 1, true, Math.PI, Math.PI * 2);
    body.translate(0, 0.87, 0);
    const inner = new THREE.CylinderGeometry(0.49, 0.35, 1.64, SEG, 1, true);
    inner.translate(0, 0.87, 0);
    const skirt = lathe([[0.355, 0.0], [0.36, 0.04], [0.362, 0.06]], 8); // fondo rientrante con orlo
    const bottom = new THREE.CircleGeometry(0.358, SEG); bottom.rotateX(Math.PI / 2); bottom.translate(0, 0.06, 0);
    const rim = new THREE.TorusGeometry(0.505, 0.026, 14, SEG); rim.rotateX(Math.PI / 2); rim.translate(0, 1.7, 0);
    // coperchio a gradini: bordo a scatto, gola, anello rialzato, cupola, zona del beccuccio
    const lid = lathe([[0.0, 1.93], [0.16, 1.93], [0.25, 1.925], [0.3, 1.9], [0.34, 1.9], [0.37, 1.93], [0.4, 1.935], [0.43, 1.91],
      [0.45, 1.86], [0.48, 1.84], [0.515, 1.83], [0.54, 1.8], [0.545, 1.75], [0.54, 1.705], [0.52, 1.675], [0.5, 1.668]], 160);
    const sip = new THREE.CapsuleGeometry(0.032, 0.13, 4, 12); sip.rotateZ(Math.PI / 2); sip.scale(1, 0.5, 1); sip.translate(0, 1.935, 0.385);
    return { body, inner, skirt, bottom, rim, lid, sip };
  });
  const tex = canvasTex(2048, 1400, (g, w, h) => {
    g.fillStyle = it.c; g.fillRect(0, 0, w, h);
    // ombreggiatura di stampa e giunta laterale della carta (sul retro, u = 0)
    const sh = g.createLinearGradient(0, 0, 0, h); sh.addColorStop(0, 'rgba(255,255,255,.05)'); sh.addColorStop(1, 'rgba(0,0,0,.08)');
    g.fillStyle = sh; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 0, 6, h); g.fillRect(w - 26, 0, 3, h);
    g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(w - 23, 0, 23, h);
    grain(g, w, h, 4000, 0.035);
    const cx = w / 2;
    const mark = it.mark || it.ink;
    steamCup(g, cx, 470, 1.35, mark, 16);
    text(g, 'ONDA', cx, 900, '800 300px Manrope, sans-serif', it.ink, 6);
    text(g, it.name.toUpperCase(), cx - 210, 150, '800 60px Manrope, sans-serif', it.ink, 4);
    text(g, 'COFFEE', cx - 210, 215, '800 60px Manrope, sans-serif', it.ink, 4);
    text(g, 'Tostato con calma,', cx + 230, 160, '400 34px Manrope, sans-serif', it.ink);
    text(g, 'bevuto in movimento.', cx + 230, 205, '400 34px Manrope, sans-serif', it.ink);
    wave(g, cx - 330, 1140, 660, 14, 3, mark, 10, i);
    text(g, 'ONDA', 260, 640, '800 120px Manrope, sans-serif', it.ink, 4);
    text(g, 'ONDA', w - 260, 640, '800 120px Manrope, sans-serif', it.ink, 4);
  });
  const root = new THREE.Group();
  const paperProps = { roughness: 0.62, bumpMap: paperBump(), bumpScale: 0.35, sheen: 0.06, sheenRoughness: 0.9, sheenColor: 0xffffff, envMapIntensity: 0.75 };
  const body = new THREE.Mesh(G.body, new THREE.MeshPhysicalMaterial({ map: tex, ...paperProps }));
  root.add(body);
  root.add(new THREE.Mesh(G.inner, new THREE.MeshStandardMaterial({ color: 0xefe6d6, roughness: 0.85, side: THREE.BackSide })));
  const paperC = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(it.c), ...paperProps, side: THREE.DoubleSide });
  root.add(new THREE.Mesh(G.skirt, paperC));
  root.add(new THREE.Mesh(G.bottom, new THREE.MeshStandardMaterial({ color: 0xe8ddca, roughness: 0.8, side: THREE.DoubleSide })));
  root.add(new THREE.Mesh(G.rim, new THREE.MeshPhysicalMaterial({ color: new THREE.Color(it.c).lerp(new THREE.Color(0xffffff), 0.06), ...paperProps })));
  const lidMat = new THREE.MeshPhysicalMaterial({ color: 0x1b1918, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.35, envMapIntensity: 1.1, side: THREE.DoubleSide });
  root.add(new THREE.Mesh(G.lid, lidMat));
  root.add(new THREE.Mesh(G.sip, new THREE.MeshStandardMaterial({ color: 0x050404, roughness: 0.7 })));
  root.position.y = -0.98;
  return { obj: root, hit: body, baseRotX: 0.08 };
}

// ================================================================ 2. tazzina da espresso con piattino
// un solo profilo continuo: piede, parete esterna, bordo spesso arrotondato, parete interna, fondo.
const ESP_PTS = [[0.0, 0.0], [0.15, 0.0], [0.168, 0.01], [0.172, 0.035], [0.2, 0.05], [0.25, 0.14], [0.31, 0.32], [0.355, 0.5], [0.378, 0.605],
  [0.386, 0.632], [0.38, 0.648], [0.367, 0.642], [0.359, 0.605], [0.33, 0.46], [0.27, 0.27], [0.18, 0.13], [0.08, 0.1], [0.0, 0.1]];
const ESP_LIP_V = 10 / (ESP_PTS.length - 1); // v del colmo del bordo: sotto è smalto colorato, sopra è bianco
function makeEspresso(it, i) {
  const G = once('esp', () => {
    const cup = lathe(ESP_PTS, 200);
    const coffee = new THREE.CircleGeometry(0.335, SEG); coffee.rotateX(-Math.PI / 2); coffee.translate(0, 0.5, 0);
    // manico a orecchio: tubo lungo una curva, attaccato alla parete
    const ear = new THREE.CatmullRomCurve3([[0.33, 0.5], [0.42, 0.55], [0.5, 0.5], [0.52, 0.38], [0.47, 0.25], [0.38, 0.2], [0.27, 0.19]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
    const handle = new THREE.TubeGeometry(ear, 48, 0.03, 14, false);
    handle.scale(1, 1, 0.75);
    const saucer = lathe([[0.0, 0.012], [0.2, 0.012], [0.215, 0.0], [0.235, 0.0], [0.25, 0.018], [0.3, 0.04], [0.31, 0.05], [0.33, 0.045],
      [0.5, 0.07], [0.64, 0.115], [0.7, 0.14], [0.712, 0.152], [0.703, 0.162], [0.64, 0.14], [0.5, 0.098], [0.34, 0.075], [0.3, 0.072], [0.25, 0.066], [0.0, 0.066]], 220);
    saucer.translate(0, -0.066, 0);
    return { cup, coffee, handle, saucer };
  });
  const crema = once('crema', () => canvasTex(512, 512, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, '#b06c34'); gr.addColorStop(0.5, '#c9894a'); gr.addColorStop(0.82, '#8a4d24'); gr.addColorStop(0.95, '#4a240f'); gr.addColorStop(1, '#2a1408');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
    for (let k = 0; k < 40; k++) { // tigratura della crema
      const a = Math.random() * 6.28, r0 = Math.random() * w * 0.12, r1 = w * (0.25 + Math.random() * 0.2);
      g.strokeStyle = `rgba(${Math.random() < 0.5 ? '90,40,12' : '230,175,110'},${0.15 + Math.random() * 0.2})`;
      g.lineWidth = 2 + Math.random() * 6; g.beginPath();
      g.moveTo(w / 2 + Math.cos(a) * r0, w / 2 + Math.sin(a) * r0);
      g.quadraticCurveTo(w / 2 + Math.cos(a + 0.4) * r1 * 0.6, w / 2 + Math.sin(a + 0.4) * r1 * 0.6, w / 2 + Math.cos(a + 0.2) * r1, w / 2 + Math.sin(a + 0.2) * r1);
      g.stroke();
    }
    for (let k = 0; k < 1400; k++) { // microbolle
      const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * w * 0.47;
      g.fillStyle = `rgba(${Math.random() < 0.5 ? '70,30,10' : '240,200,150'},${Math.random() * 0.3})`;
      g.beginPath(); g.arc(w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r, Math.random() * 3 + 0.6, 0, 6.28); g.fill();
    }
  }));
  const col = new THREE.Color(it.c);
  const light = col.getHSL({}).l > 0.6;
  const glazeTex = canvasTex(1024, 1024, (g, w, h) => {
    const yLip = (1 - ESP_LIP_V) * h;                 // la v cresce verso l'alto, il canvas verso il basso
    g.fillStyle = '#f7f3ec'; g.fillRect(0, 0, w, h);  // interno bianco
    g.fillStyle = it.c; g.fillRect(0, yLip, w, h - yLip);
    g.fillStyle = '#c9a24a'; g.fillRect(0, yLip - 2, w, 10); // filo oro sul colmo del bordo
    const ty = yLip + (h - yLip) * 0.3;
    text(g, 'ONDA', w / 2, ty, '700 56px "Bodoni Moda", Georgia, serif', light ? '#6e1a28' : '#f1e7d6', 14);
    wave(g, w / 2 - 60, ty + 46, 120, 6, 2, light ? '#6e1a28' : '#c9a24a', 4, i);
  });
  const porcelain = (map, color = 0xffffff) => new THREE.MeshPhysicalMaterial({
    color, map, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.15, sheen: 0.15, sheenColor: 0xffffff,
  });
  const root = new THREE.Group();
  const cup = new THREE.Mesh(G.cup, porcelain(glazeTex));
  root.add(cup);
  root.add(new THREE.Mesh(G.coffee, new THREE.MeshPhysicalMaterial({ map: crema, bumpMap: crema, bumpScale: 0.6, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.2, envMapIntensity: 0.5 })));
  root.add(new THREE.Mesh(G.handle, porcelain(null, col)));
  root.add(new THREE.Mesh(G.saucer, porcelain(null, col.clone().lerp(new THREE.Color(0xf7f3ec), 0.6))));
  root.scale.setScalar(2.15);
  root.position.y = -0.62;
  return { obj: root, hit: cup, baseRotX: 0.4 };
}

// ================================================================ 3. bottiglia di vino
function bottleProfile(shape, inset = 0) {
  // fondo con rientranza (punt), corpo, spalla, collo, cercine
  const pts = shape === 'bordeaux'
    ? [[0.0, 0.17], [0.09, 0.15], [0.2, 0.06], [0.3, 0.0], [0.355, 0.03], [0.37, 0.12], [0.37, 1.48], [0.362, 1.6], [0.31, 1.76], [0.2, 1.9], [0.146, 2.0], [0.132, 2.12], [0.126, 2.44], [0.142, 2.47], [0.142, 2.58], [0.128, 2.6], [0.0, 2.6]]
    : [[0.0, 0.17], [0.09, 0.15], [0.2, 0.06], [0.32, 0.0], [0.375, 0.04], [0.388, 0.14], [0.388, 1.18], [0.37, 1.42], [0.31, 1.66], [0.22, 1.86], [0.152, 2.02], [0.132, 2.14], [0.126, 2.44], [0.142, 2.47], [0.142, 2.58], [0.128, 2.6], [0.0, 2.6]];
  return new THREE.SplineCurve(pts.map(([r, y]) => new THREE.Vector2(Math.max(0, r - inset), y))).getPoints(140);
}
function makeBottle(it, i) {
  const G = once('bottle-' + it.shape, () => {
    const body = new THREE.LatheGeometry(bottleProfile(it.shape), SEG); body.computeVertexNormals();
    // parete interna: dà spessore al vetro chiaro (bordi più densi, come il vetro vero)
    const innerP = bottleProfile(it.shape, 0.022).filter((p) => p.y > 0.2 && p.y < 2.5);
    const inner = new THREE.LatheGeometry(innerP, SEG); inner.computeVertexNormals();
    const level = it.shape === 'bordeaux' ? 1.74 : 1.68;
    const liq = bottleProfile(it.shape, 0.026).filter((p) => p.y <= level && p.y >= 0.19).concat([new THREE.Vector2(0, level)]);
    liq.unshift(new THREE.Vector2(0, 0.19));
    const liquid = new THREE.LatheGeometry(liq, SEG); liquid.computeVertexNormals();
    const r = it.shape === 'bordeaux' ? 0.37 : 0.388;
    const label = new THREE.CylinderGeometry(r + 0.003, r + 0.003, 0.78, SEG, 1, true, -1.25, 2.5);
    label.translate(0, it.shape === 'bordeaux' ? 0.78 : 0.68, 0);
    const capsule = lathe([[0.128, 2.105], [0.137, 2.11], [0.139, 2.3], [0.147, 2.46], [0.149, 2.55], [0.149, 2.6], [0.14, 2.612], [0.0, 2.615]], 80);
    const crimp = new THREE.TorusGeometry(0.147, 0.006, 8, SEG); crimp.rotateX(Math.PI / 2); crimp.translate(0, 2.5, 0);
    const band = new THREE.CylinderGeometry(0.134, 0.141, 0.16, SEG, 1, true, -1.3, 2.6); band.translate(0, 2.0, 0);
    return { body, inner, liquid, label, capsule, crimp, band };
  });
  // etichetta: colore + maschera della stampa a caldo (oro lucido dove la maschera è bianca)
  const foil = it.mark === '#c9a24a' || it.name === 'Aglianico';
  const markC = foil ? '#c9a24a' : it.mark;
  const drawLabel = (mask) => (g, w, h) => {
    const C = (c) => (mask ? (c === markC && foil ? '#ffffff' : '#000000') : c);
    g.fillStyle = mask ? '#000' : it.paper; g.fillRect(0, 0, w, h);
    if (!mask) grain(g, w, h, 3000, 0.05);
    g.strokeStyle = C(markC); g.lineWidth = 5; g.strokeRect(150, 36, 724, 648);
    g.lineWidth = 2; g.strokeRect(166, 52, 692, 616);
    text(g, 'CANTINA', 519, 118, '600 30px Manrope, sans-serif', C(it.ink), 14);
    text(g, 'ONDA', 523, 222, '700 128px "Bodoni Moda", Georgia, serif', C(foil ? markC : it.ink), 22);
    wave(g, 332, 318, 360, 16, 2, C(markC), 6, i);
    text(g, it.name, 512, 448, `italic 500 ${it.name.length > 10 ? 78 : 92}px "Bodoni Moda", Georgia, serif`, C(it.ink));
    text(g, `VINO ${it.sub.toUpperCase()}`, 518, 560, '600 28px Manrope, sans-serif', C(markC), 12);
    text(g, `N° ${pad(i + 1)}`, 515, 624, '500 30px "Bodoni Moda", Georgia, serif', C(it.ink), 6);
  };
  const tex = canvasTex(1024, 720, drawLabel(false));
  const labelMat = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.7, bumpMap: paperBump(), bumpScale: 0.25, envMapIntensity: 0.6 });
  if (foil) {
    const fm = canvasTex(1024, 720, drawLabel(true)); fm.colorSpace = THREE.NoColorSpace;
    labelMat.metalnessMap = fm; labelMat.metalness = 1;
    const rm = canvasTex(1024, 720, (g, w, h) => { g.drawImage(fm.image, 0, 0); g.globalCompositeOperation = 'difference'; g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, w, h); });
    rm.colorSpace = THREE.NoColorSpace; labelMat.roughnessMap = rm; labelMat.roughness = 1;
  }
  const root = new THREE.Group();
  const glass = it.flint
    ? fresnelGlass({ color: it.glass, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.8, transparent: true, opacity: 0.2, depthWrite: false, specularIntensity: 1 }, 0.6)
    : new THREE.MeshPhysicalMaterial({ color: it.glass, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.2, specularIntensity: 1 });
  const body = new THREE.Mesh(G.body, glass); body.renderOrder = 3; root.add(body);
  if (it.flint) {
    const innerGlass = fresnelGlass({ color: it.glass, roughness: 0.05, envMapIntensity: 1.2, transparent: true, opacity: 0.05, depthWrite: false, side: THREE.BackSide }, 0.5);
    const inn = new THREE.Mesh(G.inner, innerGlass); inn.renderOrder = 1; root.add(inn);
    const liqMat = fresnelGlass({ color: it.wine, roughness: 0.05, transparent: true, opacity: 0.9, envMapIntensity: 0.8, emissive: it.wine, emissiveIntensity: 0.06, clearcoat: 1 }, 0.3);
    const liq = new THREE.Mesh(G.liquid, liqMat); liq.renderOrder = 2; root.add(liq);
  }
  const lbl = new THREE.Mesh(G.label, labelMat); lbl.renderOrder = 4; root.add(lbl);
  const capMat = new THREE.MeshPhysicalMaterial({ color: it.cap, roughness: 0.3, metalness: 0.7, clearcoat: 0.8, clearcoatRoughness: 0.15, bumpMap: ridgeBump(), bumpScale: 0.3 });
  root.add(new THREE.Mesh(G.capsule, capMat));
  root.add(new THREE.Mesh(G.crimp, capMat));
  const band = new THREE.Mesh(G.band, new THREE.MeshPhysicalMaterial({ color: new THREE.Color(it.paper), roughness: 0.7, bumpMap: paperBump(), bumpScale: 0.25 }));
  band.renderOrder = 4; root.add(band);
  root.position.y = -1.3;
  return { obj: root, hit: body, baseRotX: 0.05 };
}

// ================================================================ 4. lattina di birra
function makeCan(it, i) {
  const G = once('can', () => {
    // fondo a cupola con anello d'appoggio, corpo, collo a gradini, bordo arrotolato
    const shell = lathe([[0.0, 0.1], [0.12, 0.085], [0.25, 0.03], [0.29, 0.0], [0.32, 0.0], [0.36, 0.03], [0.392, 0.1], [0.4, 0.2], [0.4, 1.72],
      [0.396, 1.77], [0.384, 1.8], [0.379, 1.81], [0.366, 1.85], [0.358, 1.86], [0.345, 1.9], [0.333, 1.94], [0.335, 1.975], [0.342, 1.99], [0.334, 2.003], [0.318, 1.995], [0.306, 1.975]], 240);
    const top = lathe([[0.306, 1.975], [0.29, 1.96], [0.25, 1.958], [0.1, 1.962], [0.0, 1.963]], 30);
    const sleeve = new THREE.CylinderGeometry(0.4025, 0.4025, 1.5, SEG, 1, true, Math.PI, Math.PI * 2); sleeve.translate(0, 0.95, 0);
    const tabShape = new THREE.Shape();
    tabShape.absarc(0, 0.05, 0.075, 0, Math.PI, false); tabShape.lineTo(-0.075, -0.12); tabShape.absarc(0, -0.12, 0.075, Math.PI, Math.PI * 2, false); tabShape.lineTo(0.075, 0.05);
    const hole = new THREE.Path(); hole.absellipse(0, 0.06, 0.045, 0.032, 0, Math.PI * 2, true); tabShape.holes.push(hole);
    const tab = new THREE.ExtrudeGeometry(tabShape, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 24 });
    tab.rotateX(-Math.PI / 2); tab.translate(0, 1.968, -0.06);
    const rivet = new THREE.SphereGeometry(0.02, 12, 8); rivet.scale(1, 0.4, 1); rivet.translate(0, 1.966, -0.06);
    const mouth = new THREE.CircleGeometry(0.06, 24); mouth.scale(1.25, 0.75, 1); mouth.rotateX(-Math.PI / 2); mouth.translate(0, 1.9645, 0.145);
    const score = new THREE.TorusGeometry(0.075, 0.004, 6, 40); score.scale(1.2, 0.8, 1); score.rotateX(Math.PI / 2); score.translate(0, 1.963, 0.14);
    return { shell, top, sleeve, tab, rivet, mouth, score };
  });
  const tex = canvasTex(2048, 1024, (g, w, h) => {
    g.fillStyle = it.c; g.fillRect(0, 0, w, h);
    for (let b = 0; b < 3; b++) {
      g.fillStyle = b === 1 ? it.ink : it.alt;
      g.globalAlpha = b === 1 ? 0.18 : 0.9;
      g.beginPath();
      const y0 = 700 + b * 80;
      g.moveTo(0, h);
      for (let x = 0; x <= w; x += 8) g.lineTo(x, y0 + Math.sin((x / w) * Math.PI * 8 + b) * 40);
      g.lineTo(w, h); g.closePath(); g.fill();
    }
    g.globalAlpha = 1;
    const cx = w / 2;
    text(g, 'ONDA', cx, 210, '800 120px Manrope, sans-serif', it.ink, 30);
    text(g, it.name.toUpperCase(), cx, 440, `800 ${it.name.length > 5 ? 190 : 250}px Manrope, sans-serif`, it.ink, 4);
    text(g, `BIRRA ${it.sub.toUpperCase()}`, cx, 600, '600 46px Manrope, sans-serif', it.ink, 14);
    text(g, `N° ${pad(i + 1)}`, 300, 300, '800 70px Manrope, sans-serif', it.ink, 6);
    text(g, 'ONDA', w - 300, 300, '800 70px Manrope, sans-serif', it.ink, 12);
    g.fillStyle = it.ink; g.fillRect(0, 0, w, 14); g.fillRect(0, h - 14, w, 14);
  });
  const drops = condensation();
  const root = new THREE.Group();
  const alu = new THREE.MeshPhysicalMaterial({ color: 0xdcdcda, metalness: 1, roughness: 0.22, anisotropy: 0.7, anisotropyRotation: Math.PI / 2, envMapIntensity: 1.3 });
  const aluTop = new THREE.MeshPhysicalMaterial({ color: 0xc9c9c5, metalness: 1, roughness: 0.3, anisotropy: 0.5, envMapIntensity: 1.2 });
  root.add(new THREE.Mesh(G.shell, alu));
  root.add(new THREE.Mesh(G.top, aluTop));
  root.add(new THREE.Mesh(G.tab, alu));
  root.add(new THREE.Mesh(G.rivet, alu));
  root.add(new THREE.Mesh(G.score, aluTop));
  root.add(new THREE.Mesh(G.mouth, new THREE.MeshStandardMaterial({ color: 0x9a9a96, metalness: 1, roughness: 0.35 })));
  // stampa su alluminio con condensa: rilievo e lucidità dalle stesse gocce
  const sleeve = new THREE.Mesh(G.sleeve, new THREE.MeshPhysicalMaterial({
    map: tex, metalness: 0.55, roughness: 1, roughnessMap: drops.rough, bumpMap: drops.bump, bumpScale: 1.2,
    clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 1.1,
  }));
  root.add(sleeve);
  root.position.y = -1.0;
  return { obj: root, hit: sleeve, baseRotX: 0.1 };
}

const MAKERS = { cup: makeCup, espresso: makeEspresso, bottle: makeBottle, can: makeCan };
// regia per tipo di prodotto: passo, scala, ampiezza dell'onda (bassa: un'onda morbida), quota
const LAYOUT = {
  cup:      { S: 1.85, Sm: 1.32, scale: 0.95, scaleM: 0.86, A: 0.17, y: 0.55, yM: 0.95 },
  espresso: { S: 2.05, Sm: 1.5,  scale: 0.8,  scaleM: 0.62, A: 0.13, y: 0.6,  yM: 1.05 },
  bottle:   { S: 1.9,  Sm: 1.32, scale: 0.95, scaleM: 0.86, A: 0.16, y: 0.5,  yM: 0.95 },
  can:      { S: 1.8,  Sm: 1.3,  scale: 0.98, scaleM: 0.86, A: 0.18, y: 0.5,  yM: 0.95 },
};

// ================================================================ scena
async function buildScene() {
  try {
    await Promise.all([
      document.fonts.load('700 128px "Bodoni Moda"'), document.fonts.load('italic 500 92px "Bodoni Moda"'),
      document.fonts.load('600 28px Manrope'), document.fonts.load('800 120px Manrope'), document.fonts.load('400 34px Manrope'),
    ]);
  } catch (e) { /* font di riserva */ }

  const M = isMobile;
  const camZ = M ? 13 : 11;
  const stage = createStage({ fov: 28, cameraPosition: [0, 0.2, camZ], exposure: 1.05 });
  const { scene, camera, renderer } = stage;
  scene.environment = studioEnv(renderer);
  scene.add(new THREE.HemisphereLight(0xfff4e6, 0x6b4a3a, 0.7));
  const key = new THREE.DirectionalLight(0xfff1dd, 1.7); key.position.set(-4, 6, 7); scene.add(key);
  // ombre morbide tra gli oggetti (solo desktop: su mobile costano troppo)
  if (!M) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -10, right: 10, top: 7, bottom: -7, near: 1, far: 30 });
    key.shadow.bias = -0.0004; key.shadow.normalBias = 0.025; key.shadow.radius = 6;
  }
  const fill = new THREE.DirectionalLight(0xffe2c4, 0.35); fill.position.set(0, -4, 5); scene.add(fill); // rimbalzo caldo dal basso
  const rim = new THREE.DirectionalLight(0xffd9b0, 1.1); rim.position.set(5, 2, -4); scene.add(rim);
  const halfH = camZ * Math.tan(THREE.MathUtils.degToRad(14));

  HEROES.forEach((h) => {
    const lay = LAYOUT[h.kind];
    h.S = M ? lay.Sm : lay.S;
    h.scale = M ? lay.scaleM : lay.scale;
    h.A = lay.A * (M ? 0.8 : 1);
    h.y = M ? lay.yM : lay.y;
    h.L = h.items.length * h.S;
    h.k = (Math.PI * 2) / (h.S * 5.2); // onda lunga: circa una cresta e mezza sullo schermo
    h.group = new THREE.Group();
    scene.add(h.group);
    h.objs = h.items.map((it, i) => {
      const made = MAKERS[h.kind](it, i);
      const root = new THREE.Group();
      const tilt = new THREE.Group();
      const spinG = new THREE.Group();
      root.add(tilt); tilt.add(spinG); spinG.add(made.obj);
      root.scale.setScalar(h.scale);
      root.traverse((m) => { if (m.isMesh) { m.castShadow = !m.material.transparent; m.receiveShadow = true; } });
      h.group.add(root);
      return { root, tilt, spinG, hit: made.hit, baseRotX: made.baseRotX, hover: 0, spin: 0, side: i % 2 ? 1 : -1 };
    });
    h.cur = 0; h.prev = 0; h.energy = 0;

    // trascinamento orizzontale (mouse e touch: touch-action pan-y lascia libero lo scroll verticale)
    let dragging = false, lastX = 0, lastT = 0;
    const perPx = () => (2 * halfH * camera.aspect) / innerWidth;
    h.stageEl.addEventListener('pointerdown', (e) => { dragging = true; h.dragging = true; lastX = e.clientX; lastT = performance.now(); h.dragVel = 0; });
    h.stageEl.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const now = performance.now();
      const d = (e.clientX - lastX) * perPx() * 1.2;
      h.drag -= d;
      h.dragVel = -d / Math.max(0.008, (now - lastT) / 1000);
      lastX = e.clientX; lastT = now;
    });
    const end = () => { dragging = false; h.dragging = false; };
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => h.stageEl.addEventListener(ev, end));
    h.stageEl.addEventListener('wheel', (e) => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) h.drag += e.deltaX * perPx(); }, { passive: true });
    h.stageEl.addEventListener('click', () => {
      if (h.hovered && Math.abs(h.dragVel) < 2) gsap.to(h.hovered, { spin: h.hovered.spin + Math.PI * 2, duration: 1.4, ease: 'power3.inOut' });
    });
  });

  // chicchi di caffè, acini, luppolo: particelle a tema per ogni hero, su tre profondità
  const bean = new THREE.SphereGeometry(0.12, 18, 12); bean.scale(1, 0.62, 1.35);
  const PART = {
    cup: { geo: bean, mat: new THREE.MeshPhysicalMaterial({ color: 0x3a1f12, roughness: 0.35, clearcoat: 0.8, envMapIntensity: 0.8 }) },
    espresso: { geo: bean, mat: new THREE.MeshPhysicalMaterial({ color: 0x4a2a16, roughness: 0.35, clearcoat: 0.8, envMapIntensity: 0.8 }) },
    bottle: { geo: new THREE.SphereGeometry(0.11, 20, 14), mat: new THREE.MeshPhysicalMaterial({ color: 0x3b1430, roughness: 0.35, clearcoat: 0.8, sheen: 0.6, sheenColor: 0x9a7fa8, envMapIntensity: 0.8 }) },
    can: { geo: new THREE.ConeGeometry(0.1, 0.24, 7, 1), mat: new THREE.MeshPhysicalMaterial({ color: 0x9fbf5a, roughness: 0.5, clearcoat: 0.3, flatShading: true, envMapIntensity: 0.7 }) },
  };
  HEROES.forEach((h) => {
    const n = M ? 12 : 22;
    h.parts = new THREE.InstancedMesh(PART[h.kind].geo, PART[h.kind].mat, n);
    h.pData = Array.from({ length: n }, (_, i) => ({
      x: Math.random() * h.L * 1.2, y: (Math.random() - 0.5) * (M ? 6 : 4.6),
      z: [-3, 1.6, 3.2][i % 3] + Math.random() * 0.6, s: (i % 3 === 2 ? 0.45 : 0.6) + Math.random() * (i % 3 === 2 ? 0.4 : 0.8),
      par: [0.55, 1.25, 1.6][i % 3], ph: Math.random() * 6.28,
    }));
    h.parts.castShadow = true;
    h.group.add(h.parts);
  });
  const dummy = new THREE.Object3D();

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2(9, 9);
  const finePointer = matchMedia('(pointer: fine)').matches;
  if (finePointer) addEventListener('pointermove', (e) => ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), { passive: true });

  stage.onFrame((t, dt, p) => {
    const worldPerPxV = (2 * halfH) / innerHeight;
    let anyVisible = false, pointerCursor = false;
    const wt = reducedMotion ? 0 : t * 0.4;

    HEROES.forEach((h) => {
      // la scena segue lo stage sticky: entra dal basso, resta ferma, esce in alto
      const top = h.stageEl.getBoundingClientRect().top;
      const visible = top < innerHeight && top > -innerHeight;
      h.group.visible = visible;
      if (!visible) return;
      anyVisible = true;
      h.group.position.y = h.y - top * worldPerPxV;

      if (!h.dragging) { h.drag += h.dragVel * dt; h.dragVel *= Math.pow(0.04, dt); }
      if (!reducedMotion) h.drift = (h.drift || 0) + dt * 0.1;
      const target = h.p * h.L * 1.5 + (h.drift || 0) + h.drag;
      h.cur += (target - h.cur) * (1 - Math.exp(-dt * 2.6)); // inseguimento morbido dello scroll
      const vel = (h.cur - h.prev) / Math.max(dt, 1e-3);
      h.prev = h.cur;
      h.energy += (Math.min(Math.abs(vel) * 0.018, 0.14) - h.energy) * (1 - Math.exp(-dt * 1.5));
      const A = (reducedMotion ? 0.15 : h.A) + h.energy;

      h.hovered = null;
      if (finePointer && !h.dragging && Math.abs(top) < 2) {
        ray.setFromCamera(ndc, camera);
        const hit = ray.intersectObjects(h.objs.map((o) => o.hit), false)[0];
        if (hit) h.hovered = h.objs.find((o) => o.hit === hit.object);
        if (h.hovered) pointerCursor = true;
      }

      const L = h.L;
      let best = 0, bestD = Infinity;
      h.objs.forEach((o, i) => {
        const x = ((((i * h.S - h.cur + L / 2) % L) + L) % L) - L / 2;
        const ph = x * h.k - wt;
        const y = Math.sin(ph) * A;
        const slope = Math.cos(ph) * A * h.k;
        o.hover += ((o === h.hovered ? 1 : 0) - o.hover) * Math.min(1, dt * 8);
        o.root.position.set(x, y + o.hover * 0.16, Math.cos(ph) * 0.22 - x * x * 0.018);
        o.tilt.rotation.z = Math.atan(slope) * 0.45 + o.side * 0.06;
        o.tilt.rotation.x = o.baseRotX + Math.sin(ph) * 0.025;
        o.spinG.rotation.y = -x * 0.2 + Math.sin(t * 0.3 + i * 1.7) * 0.12 + o.spin + vel * 0.008 + o.hover * 0.35;
        o.root.scale.setScalar(h.scale * (1 + o.hover * 0.06));
        if (Math.abs(x) < bestD) { bestD = Math.abs(x); best = i; }
      });
      setActive(h, best);

      h.pData.forEach((d, i) => {
        const span = L * 1.2;
        const x = ((((d.x - h.cur * d.par) % span) + span) % span) - span / 2;
        dummy.position.set(x, d.y + Math.sin(t * 0.7 + d.ph) * 0.15, d.z);
        dummy.rotation.set(t * 0.3 + d.ph, d.ph, t * 0.2);
        dummy.scale.setScalar(d.s);
        dummy.updateMatrix();
        h.parts.setMatrixAt(i, dummy.matrix);
      });
      h.parts.instanceMatrix.needsUpdate = true;
    });

    stage.setActive(anyVisible);
    document.documentElement.style.cursor = pointerCursor ? 'pointer' : '';
    camera.position.x = p.sx * 0.35;
    camera.position.y = 0.2 + p.sy * 0.22;
    camera.lookAt(0, 0.12, 0);
  });
}

const ready = webglAvailable() ? buildScene() : (noWebGLFallback(), Promise.resolve());
boot([ready]);
