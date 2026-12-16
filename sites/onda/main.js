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
      { name: 'Falanghina',  sub: 'Bianco', shape: 'burgundy', glass: 0xd9e4cf, flint: true,  wine: 0xe2c25a, cap: 0xc9a24a, paper: '#2a1316', ink: '#efe6d8', mark: '#c9a24a' },
      { name: 'Piedirosso',  sub: 'Rosso',  shape: 'bordeaux', glass: 0x3a2210, flint: false, cap: 0x141012, paper: '#c97a4a', ink: '#1d0f0c', mark: '#1d0f0c' },
      { name: 'Fiano',       sub: 'Bianco', shape: 'burgundy', glass: 0xe5eadb, flint: true,  wine: 0xd8bf62, cap: 0x7d8a5c, paper: '#f3ead9', ink: '#2c3320', mark: '#7d8a5c' },
      { name: 'Rosato',      sub: 'Rosato', shape: 'bordeaux', glass: 0xf2e6e2, flint: true,  wine: 0xe87d7a, cap: 0xc9867a, paper: '#efe6d8', ink: '#5a1f24', mark: '#c9606a' },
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
  env.add(new THREE.Mesh(new THREE.BoxGeometry(20, 12, 20), new THREE.MeshBasicMaterial({ color: 0x8a7a68, side: THREE.BackSide })));
  const box = (w, h, x, y, z, ry, k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k * 0.97, k * 0.92), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.rotation.y = ry; env.add(m);
  };
  box(1.6, 9, -7, 0, 2, Math.PI / 2, 7);
  box(1.2, 9, 7, 0, 1, -Math.PI / 2, 5);
  box(10, 2, 0, 5.5, 3, 0, 3);
  box(6, 4, 0, 0, 9.5, Math.PI, 1.6);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 3.9, 3.7) }));
  top.position.y = 5.9; top.rotation.x = Math.PI / 2; env.add(top);
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(env, 0.035).texture;
  pm.dispose();
  return tex;
}

const SEG = isMobile ? 40 : 64;
const lathe = (pts, smooth = 90) => {
  const curve = new THREE.SplineCurve(pts.map(([r, y]) => new THREE.Vector2(r, y)));
  const g = new THREE.LatheGeometry(curve.getPoints(smooth), SEG, Math.PI, Math.PI * 2);
  g.computeVertexNormals();
  return g;
};
const shared = {};
const once = (key, fn) => shared[key] || (shared[key] = fn());

// ================================================================ 1. bicchiere da asporto
function makeCup(it, i) {
  const G = once('cup', () => {
    const body = new THREE.CylinderGeometry(0.5, 0.36, 1.7, SEG, 1, true, Math.PI, Math.PI * 2);
    body.translate(0, 0.85, 0);
    const inner = new THREE.CylinderGeometry(0.49, 0.35, 1.68, SEG, 1, true);
    inner.translate(0, 0.85, 0);
    const bottom = new THREE.CircleGeometry(0.36, SEG); bottom.rotateX(Math.PI / 2); bottom.translate(0, 0.01, 0);
    const rim = new THREE.TorusGeometry(0.5, 0.022, 10, SEG); rim.rotateX(Math.PI / 2); rim.translate(0, 1.7, 0);
    const lid = lathe([[0.0, 1.95], [0.2, 1.95], [0.3, 1.93], [0.37, 1.885], [0.43, 1.86], [0.49, 1.835], [0.53, 1.79], [0.535, 1.73], [0.515, 1.67], [0.49, 1.665]], 70);
    const sip = new THREE.CapsuleGeometry(0.03, 0.12, 4, 10); sip.rotateZ(Math.PI / 2); sip.translate(0, 1.93, 0.33);
    return { body, inner, bottom, rim, lid, sip };
  });
  const tex = canvasTex(2048, 1400, (g, w, h) => {
    g.fillStyle = it.c; g.fillRect(0, 0, w, h);
    grain(g, w, h, 3000, 0.04);
    const cx = w / 2;
    const mark = it.mark || it.ink;
    steamCup(g, cx, 470, 1.35, mark, 16);
    text(g, 'ONDA', cx, 900, '800 300px Manrope, sans-serif', it.ink, 6);
    text(g, it.name.toUpperCase(), cx - 210, 150, '800 60px Manrope, sans-serif', it.ink, 4);
    text(g, 'COFFEE', cx - 210, 215, '800 60px Manrope, sans-serif', it.ink, 4);
    text(g, 'Tostato con calma,', cx + 230, 160, '400 34px Manrope, sans-serif', it.ink);
    text(g, 'bevuto in movimento.', cx + 230, 205, '400 34px Manrope, sans-serif', it.ink);
    wave(g, cx - 330, 1140, 660, 14, 3, mark, 10, i);
    // retro
    text(g, 'ONDA', 260, 640, '800 120px Manrope, sans-serif', it.ink, 4);
    text(g, 'ONDA', w - 260, 640, '800 120px Manrope, sans-serif', it.ink, 4);
  });
  const root = new THREE.Group();
  const paper = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, envMapIntensity: 0.7 });
  const body = new THREE.Mesh(G.body, paper);
  root.add(body);
  root.add(new THREE.Mesh(G.inner, new THREE.MeshStandardMaterial({ color: 0xf1e9dc, roughness: 0.8, side: THREE.BackSide })));
  root.add(new THREE.Mesh(G.bottom, new THREE.MeshStandardMaterial({ color: new THREE.Color(it.c), roughness: 0.7, side: THREE.DoubleSide })));
  root.add(new THREE.Mesh(G.rim, new THREE.MeshStandardMaterial({ color: new THREE.Color(it.c), roughness: 0.55 })));
  const lidMat = new THREE.MeshPhysicalMaterial({ color: 0x1a1717, roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.3, envMapIntensity: 1, side: THREE.DoubleSide });
  root.add(new THREE.Mesh(G.lid, lidMat));
  root.add(new THREE.Mesh(G.sip, new THREE.MeshStandardMaterial({ color: 0x060505, roughness: 0.6 })));
  root.position.y = -0.98;
  return { obj: root, hit: body, baseRotX: 0.1 };
}

// ================================================================ 2. tazzina da espresso con piattino
function makeEspresso(it, i) {
  const G = once('esp', () => {
    const outer = lathe([[0.0, 0.0], [0.17, 0.0], [0.205, 0.02], [0.225, 0.06], [0.27, 0.2], [0.33, 0.42], [0.37, 0.58], [0.382, 0.63]], 70);
    const inner = lathe([[0.366, 0.63], [0.352, 0.56], [0.31, 0.4], [0.25, 0.22], [0.15, 0.13], [0.0, 0.12]], 60);
    const rim = new THREE.TorusGeometry(0.374, 0.011, 8, SEG); rim.rotateX(Math.PI / 2); rim.translate(0, 0.63, 0);
    const coffee = new THREE.CircleGeometry(0.338, SEG); coffee.rotateX(-Math.PI / 2); coffee.translate(0, 0.5, 0);
    const handle = new THREE.TorusGeometry(0.12, 0.032, 12, 32, Math.PI * 1.25);
    handle.rotateZ(-Math.PI * 0.62); handle.translate(0.37, 0.36, 0);
    const saucer = lathe([[0.0, 0.0], [0.26, 0.0], [0.3, 0.02], [0.32, 0.035], [0.5, 0.06], [0.66, 0.12], [0.7, 0.14], [0.69, 0.155], [0.64, 0.135], [0.5, 0.085], [0.33, 0.06], [0.0, 0.06]], 80);
    saucer.translate(0, -0.06, 0);
    return { outer, inner, rim, coffee, handle, saucer };
  });
  const crema = once('crema', () => canvasTex(512, 512, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, '#a5642f'); gr.addColorStop(0.55, '#c98a4c'); gr.addColorStop(0.85, '#8a4d24'); gr.addColorStop(1, '#3a1d0e');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
    for (let k = 0; k < 900; k++) { // bollicine e striature della crema
      const a = Math.random() * 6.28, r = Math.random() * w * 0.45;
      g.fillStyle = `rgba(${Math.random() < 0.5 ? '70,30,10' : '235,190,130'},${Math.random() * 0.25})`;
      g.beginPath(); g.arc(w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r, Math.random() * 4 + 1, 0, 6.28); g.fill();
    }
  }));
  const light = new THREE.Color(it.c).getHSL({}).l > 0.6;
  const glazeTex = canvasTex(1024, 256, (g, w, h) => {
    g.fillStyle = it.c; g.fillRect(0, 0, w, h);
    g.fillStyle = '#c9a24a'; g.fillRect(0, 10, w, 7); // filo oro sotto il bordo
    text(g, 'ONDA', w / 2, h * 0.5, '700 64px "Bodoni Moda", Georgia, serif', light ? '#6e1a28' : '#f1e7d6', 14);
    wave(g, w / 2 - 70, h * 0.74, 140, 6, 2, light ? '#6e1a28' : '#c9a24a', 4, i);
  });
  const porcelain = (map, color = 0xffffff) => new THREE.MeshPhysicalMaterial({ color, map, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.1 });
  const root = new THREE.Group();
  const outer = new THREE.Mesh(G.outer, porcelain(glazeTex));
  root.add(outer);
  root.add(new THREE.Mesh(G.inner, new THREE.MeshPhysicalMaterial({ color: 0xf7f3ec, roughness: 0.15, clearcoat: 1, side: THREE.DoubleSide })));
  root.add(new THREE.Mesh(G.rim, porcelain(null, 0xf7f3ec)));
  root.add(new THREE.Mesh(G.coffee, new THREE.MeshPhysicalMaterial({ map: crema, roughness: 0.3, clearcoat: 0.6, envMapIntensity: 0.5 })));
  root.add(new THREE.Mesh(G.handle, porcelain(null, new THREE.Color(it.c))));
  root.add(new THREE.Mesh(G.saucer, porcelain(null, new THREE.Color(it.c).lerp(new THREE.Color(0xf7f3ec), 0.55))));
  root.scale.setScalar(2.15);
  root.position.y = -0.62;
  return { obj: root, hit: outer, baseRotX: 0.42 };
}

// ================================================================ 3. bottiglia di vino
function bottleProfile(shape) {
  const pts = shape === 'bordeaux'
    ? [[0.0, 0.03], [0.30, 0.0], [0.355, 0.03], [0.37, 0.12], [0.37, 1.48], [0.362, 1.6], [0.31, 1.76], [0.2, 1.9], [0.146, 2.0], [0.132, 2.12], [0.126, 2.44], [0.142, 2.47], [0.142, 2.58], [0.128, 2.6], [0.0, 2.6]]
    : [[0.0, 0.03], [0.32, 0.0], [0.375, 0.04], [0.388, 0.14], [0.388, 1.18], [0.37, 1.42], [0.31, 1.66], [0.22, 1.86], [0.152, 2.02], [0.132, 2.14], [0.126, 2.44], [0.142, 2.47], [0.142, 2.58], [0.128, 2.6], [0.0, 2.6]];
  return new THREE.SplineCurve(pts.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(110);
}
function makeBottle(it, i) {
  const G = once('bottle-' + it.shape, () => {
    const prof = bottleProfile(it.shape);
    const body = new THREE.LatheGeometry(prof, SEG); body.computeVertexNormals();
    const level = it.shape === 'bordeaux' ? 1.72 : 1.66;
    const liq = prof.filter((p) => p.y <= level).map((p) => new THREE.Vector2(Math.max(0, p.x * 0.93 - 0.004), Math.max(0.03, p.y))).concat([new THREE.Vector2(0, level)]);
    const liquid = new THREE.LatheGeometry(liq, SEG);
    const r = it.shape === 'bordeaux' ? 0.37 : 0.388;
    const label = new THREE.CylinderGeometry(r + 0.004, r + 0.004, 0.78, SEG, 1, true, -1.25, 2.5);
    label.translate(0, it.shape === 'bordeaux' ? 0.78 : 0.68, 0);
    const capsule = new THREE.CylinderGeometry(0.146, 0.14, 0.5, SEG); capsule.translate(0, 2.355, 0);
    const band = new THREE.CylinderGeometry(0.134, 0.14, 0.16, SEG, 1, true, -1.3, 2.6); band.translate(0, 2.0, 0);
    return { body, liquid, label, capsule, band };
  });
  const tex = canvasTex(1024, 720, (g, w, h) => {
    g.fillStyle = it.paper; g.fillRect(0, 0, w, h);
    grain(g, w, h);
    g.strokeStyle = it.mark; g.lineWidth = 4; g.strokeRect(150, 36, 724, 648);
    g.lineWidth = 1.5; g.strokeRect(164, 50, 696, 620);
    text(g, 'CANTINA', 519, 118, '600 30px Manrope, sans-serif', it.ink, 14);
    text(g, 'ONDA', 523, 222, '700 128px "Bodoni Moda", Georgia, serif', it.ink, 22);
    wave(g, 332, 318, 360, 16, 2, it.mark, 6, i);
    text(g, it.name, 512, 448, `italic 500 ${it.name.length > 10 ? 78 : 92}px "Bodoni Moda", Georgia, serif`, it.ink);
    text(g, `VINO ${it.sub.toUpperCase()}`, 518, 560, '600 28px Manrope, sans-serif', it.mark, 12);
    text(g, `N° ${pad(i + 1)}`, 515, 624, '500 30px "Bodoni Moda", Georgia, serif', it.ink, 6);
  });
  const root = new THREE.Group();
  const glass = new THREE.MeshPhysicalMaterial({
    color: it.glass, roughness: 0.07, clearcoat: 1, clearcoatRoughness: 0.04,
    envMapIntensity: it.flint ? 1.6 : 1.25, transparent: it.flint, opacity: it.flint ? 0.34 : 1, depthWrite: !it.flint,
  });
  const body = new THREE.Mesh(G.body, glass); body.renderOrder = 2; root.add(body);
  if (it.flint) {
    const liq = new THREE.Mesh(G.liquid, new THREE.MeshPhysicalMaterial({ color: it.wine, roughness: 0.18, transparent: true, opacity: 0.82, envMapIntensity: 0.6, emissive: it.wine, emissiveIntensity: 0.12 }));
    liq.renderOrder = 1; root.add(liq);
  }
  const lbl = new THREE.Mesh(G.label, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, envMapIntensity: 0.55 }));
  lbl.renderOrder = 3; root.add(lbl);
  root.add(new THREE.Mesh(G.capsule, new THREE.MeshPhysicalMaterial({ color: it.cap, roughness: 0.32, metalness: 0.55, clearcoat: 0.6 })));
  const band = new THREE.Mesh(G.band, new THREE.MeshStandardMaterial({ color: new THREE.Color(it.paper), roughness: 0.6 }));
  band.renderOrder = 3; root.add(band);
  root.position.y = -1.3;
  return { obj: root, hit: body, baseRotX: 0.06 };
}

// ================================================================ 4. lattina di birra
function makeCan(it, i) {
  const G = once('can', () => {
    const shell = lathe([[0.0, 0.05], [0.18, 0.0], [0.3, 0.0], [0.37, 0.04], [0.395, 0.12], [0.4, 0.2], [0.4, 1.72], [0.385, 1.82], [0.345, 1.9], [0.33, 1.95], [0.336, 1.985], [0.326, 2.0], [0.3, 1.975]], 90);
    const top = new THREE.CircleGeometry(0.302, SEG); top.rotateX(-Math.PI / 2); top.translate(0, 1.965, 0);
    const sleeve = new THREE.CylinderGeometry(0.403, 0.403, 1.5, SEG, 1, true, Math.PI, Math.PI * 2); sleeve.translate(0, 0.95, 0);
    const tab = new THREE.BoxGeometry(0.17, 0.012, 0.3); tab.translate(0, 1.975, -0.05);
    const ring = new THREE.TorusGeometry(0.05, 0.012, 6, 20); ring.rotateX(Math.PI / 2); ring.translate(0, 1.982, -0.13);
    const mouth = new THREE.CircleGeometry(0.06, 20); mouth.scale(1.2, 0.7, 1); mouth.rotateX(-Math.PI / 2); mouth.translate(0, 1.968, 0.14);
    return { shell, top, sleeve, tab, ring, mouth };
  });
  const tex = canvasTex(2048, 1024, (g, w, h) => {
    g.fillStyle = it.c; g.fillRect(0, 0, w, h);
    // fasce a onda a tutto giro (passo multiplo della larghezza: nessuna giunzione visibile)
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
  const root = new THREE.Group();
  const alu = new THREE.MeshPhysicalMaterial({ color: 0xd8d8d6, metalness: 1, roughness: 0.24, envMapIntensity: 1.2 });
  root.add(new THREE.Mesh(G.shell, alu));
  root.add(new THREE.Mesh(G.top, new THREE.MeshPhysicalMaterial({ color: 0xc8c8c4, metalness: 1, roughness: 0.32 })));
  root.add(new THREE.Mesh(G.tab, alu));
  root.add(new THREE.Mesh(G.ring, alu));
  root.add(new THREE.Mesh(G.mouth, new THREE.MeshBasicMaterial({ color: 0x1a1a1a })));
  const sleeve = new THREE.Mesh(G.sleeve, new THREE.MeshPhysicalMaterial({ map: tex, metalness: 0.45, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.1, envMapIntensity: 0.9 }));
  root.add(sleeve);
  root.position.y = -1.0;
  return { obj: root, hit: sleeve, baseRotX: 0.12 };
}

const MAKERS = { cup: makeCup, espresso: makeEspresso, bottle: makeBottle, can: makeCan };
// regia per tipo di prodotto: passo tra gli oggetti, scala, ampiezza dell'onda, quota
const LAYOUT = {
  cup:      { S: 1.85, Sm: 1.32, scale: 0.95, scaleM: 0.86, A: 0.38, y: 0.55, yM: 0.95 },
  espresso: { S: 2.05, Sm: 1.5,  scale: 0.8,  scaleM: 0.62, A: 0.32, y: 0.6,  yM: 1.05 },
  bottle:   { S: 1.9,  Sm: 1.32, scale: 0.95, scaleM: 0.86, A: 0.36, y: 0.5,  yM: 0.95 },
  can:      { S: 1.8,  Sm: 1.3,  scale: 0.98, scaleM: 0.86, A: 0.4,  y: 0.5,  yM: 0.95 },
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
  const key = new THREE.DirectionalLight(0xfff1dd, 1.6); key.position.set(-3, 5, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffd9b0, 1.1); rim.position.set(5, 2, -4); scene.add(rim);
  const halfH = camZ * Math.tan(THREE.MathUtils.degToRad(14));

  HEROES.forEach((h) => {
    const lay = LAYOUT[h.kind];
    h.S = M ? lay.Sm : lay.S;
    h.scale = M ? lay.scaleM : lay.scale;
    h.A = lay.A * (M ? 0.8 : 1);
    h.y = M ? lay.yM : lay.y;
    h.L = h.items.length * h.S;
    h.k = (Math.PI * 2) / (h.S * 2.7);
    h.group = new THREE.Group();
    scene.add(h.group);
    h.objs = h.items.map((it, i) => {
      const made = MAKERS[h.kind](it, i);
      const root = new THREE.Group();
      const tilt = new THREE.Group();
      const spinG = new THREE.Group();
      root.add(tilt); tilt.add(spinG); spinG.add(made.obj);
      root.scale.setScalar(h.scale);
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
    const wt = reducedMotion ? 0 : t * 0.9;

    HEROES.forEach((h) => {
      // la scena segue lo stage sticky: entra dal basso, resta ferma, esce in alto
      const top = h.stageEl.getBoundingClientRect().top;
      const visible = top < innerHeight && top > -innerHeight;
      h.group.visible = visible;
      if (!visible) return;
      anyVisible = true;
      h.group.position.y = h.y - top * worldPerPxV;

      if (!h.dragging) { h.drag += h.dragVel * dt; h.dragVel *= Math.pow(0.04, dt); }
      if (!reducedMotion) h.drift = (h.drift || 0) + dt * 0.16;
      const target = h.p * h.L * 1.5 + (h.drift || 0) + h.drag;
      h.cur += (target - h.cur) * Math.min(1, dt * 5);
      const vel = (h.cur - h.prev) / Math.max(dt, 1e-3);
      h.prev = h.cur;
      h.energy += (Math.min(Math.abs(vel) * 0.05, 0.55) - h.energy) * Math.min(1, dt * 3);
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
        o.root.position.set(x, y + o.hover * 0.22, Math.cos(ph) * 0.55 - x * x * 0.025);
        o.tilt.rotation.z = Math.atan(slope) * 0.7 + o.side * 0.1;
        o.tilt.rotation.x = o.baseRotX + Math.sin(ph) * 0.05;
        o.spinG.rotation.y = -x * 0.2 + Math.sin(t * 0.45 + i * 1.7) * 0.22 + o.spin + vel * 0.02 + o.hover * 0.4;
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
