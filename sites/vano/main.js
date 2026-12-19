// VANO — un corridoio pieno: pareti d'intonaco, pavimento in resina, soffitto con lastre di luce, otto opere appese.
// Lo scroll è il passo: la camera avanza con uno smorzamento morbido lungo un corridoio che curva appena.
// Toccata, un'opera si stacca dal muro, gira su sé stessa mostrando lo spessore e vola davanti alla camera;
// il corridoio si spegne dietro di lei e la scheda le resta legata con un filo. Tutto è reversibile in ogni istante.
// In fondo la parete, fatta di blocchi, si frantuma e la camera la attraversa.
import {
  gsap, ScrollTrigger, smoothScroll, loadTexture, splitText,
  webglAvailable, noWebGLFallback, reducedMotion, isMobile,
} from './_shared/engine/core.js';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const WORKS = [
  { id: 'marea', title: 'Marea ferma', kind: 'Pittura generativa', wall: 'R', ar: 0.8, depth: 0.12, tech: 'Immagine calcolata, ciclo continuo', size: 'Verticale, 4:5',
    text: 'Un orizzonte ridotto a fasce di colore. Il sole resta sospeso un attimo prima di toccare l\'acqua, e non scende mai.' },
  { id: 'alveare', title: 'Alveare', kind: 'Scultura di luce', wall: 'L', ar: 1, depth: 0.5, tech: 'Celle estruse, luce dall\'interno', size: 'Quadrato, 1:1',
    text: 'Centinaia di celle uguali, accese una per una. Da lontano è un disegno, da vicino è una città vista dall\'alto.' },
  { id: 'semina', title: 'Semina', kind: 'Sistema di particelle', wall: 'C', ar: 1.787, depth: 0.12, tech: 'Punti in movimento, regole semplici', size: 'Orizzontale, 16:9',
    text: 'Migliaia di punti lasciati liberi su un campo verde. Nessuno li guida, eppure finiscono tutti nello stesso vortice.' },
  { id: 'controluce', title: 'Controluce', kind: 'Studio sul movimento', wall: 'L', ar: 0.8, depth: 0.12, tech: 'Lunga esposizione', size: 'Verticale, 4:5',
    text: 'Un passo di danza tenuto aperto finché il corpo diventa scia. Resta il gesto, la persona è già altrove.' },
  { id: 'erbario', title: 'Erbario', kind: 'Botanica sintetica', wall: 'R', ar: 0.8, depth: 0.32, tech: 'Fiori modellati, luce da scanner', size: 'Verticale, 4:5',
    text: 'Tre fiori che non sono mai cresciuti, schiacciati sul vetro come campioni. Una classificazione di cose inventate.' },
  { id: 'moire', title: 'Moiré n. 4', kind: 'Arte ottica', wall: 'F', ar: 1, depth: 0.12, tech: 'Scacchiera deformata, solo bianco e nero', size: 'Quadrato, 1:1',
    text: 'Una scacchiera tirata verso il centro finché il pavimento sembra cedere. Sta sotto i piedi: conviene guardare dove si cammina.' },
  { id: 'corrente', title: 'Corrente', kind: 'Disegno al tratto', wall: 'R', ar: 1.787, depth: 0.12, tech: 'Linee parallele, un solo spessore', size: 'Orizzontale, 16:9',
    text: 'Linee tutte uguali che non si toccano mai. Basta spostarle di poco perché sembrino acqua.' },
  { id: 'neon', title: 'Vetro acceso', kind: 'Installazione', wall: 'L', ar: 0.8, depth: 0.55, tech: 'Tubi luminosi, stanza vuota', size: 'Verticale, 4:5',
    text: 'Quattro tubi di luce scendono dal soffitto e si piegano sul pavimento. Il resto della stanza serve a lasciarli parlare.' },
];
const WALL_NAME = { R: 'parete destra', L: 'parete sinistra', C: 'soffitto', F: 'pavimento' };

// ---------- geometria del corridoio ----------
const W = 8, H = 5;                       // larghezza e altezza della sezione
const hw = W / 2, hh = H / 2;
const Z_START = 34, Z_WALL = -136;        // inizio del corridoio (vestibolo dietro l'ingresso) e parete di fondo
const WZ = [-24, -34, -47, -62, -79, -98, -108, -118]; // profondità delle otto opere
const CAM_START = 5, CAM_INTRO = 27;      // camera all'ingresso; camera durante il caricamento
const EYE = -0.3;                         // altezza dello sguardo rispetto al centro della sezione
const AHEAD = 6;                          // l'opera "corrente" è quella a circa 6 unità davanti alla camera
const PORTAL_IN = -0.5, ROOM_Z = -70.5;      // portale d'ingresso; portale dove la sala scura diventa chiara
const SIGNAL = '#ff4a1c';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const io3 = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const out3 = (t) => 1 - Math.pow(1 - t, 3);
// dritto nel vestibolo e davanti alla parete di fondo, curve morbide in mezzo
const env = (z) => smooth(-6, -20, z) * smooth(Z_WALL + 2, Z_WALL + 20, z);
const pathX = (z) => 2.8 * Math.sin(z * 0.05) * env(z);
const pathY = (z) => 0.6 * Math.sin(z * 0.04 + 0.6) * env(z);

const $ = (s) => document.querySelector(s);
const pad = (n) => String(n).padStart(2, '0');
const html = document.documentElement;

// ---------- elenchi in HTML (indice, uscita, fallback) ----------
function buildLists() {
  $('#ticks').innerHTML = WORKS.map((w) => `<li><span>${w.title}</span><i></i></li>`).join('');
  $('#indexList').innerHTML = WORKS.map((w, i) => `<li><button type="button" data-go="${i}"><span class="index__n">${pad(i + 1)}</span><span class="index__t">${w.title}</span><span class="index__k">${w.kind}</span></button></li>`).join('');
  $('#exitList').innerHTML = WORKS.map((w, i) => `<li><span>${pad(i + 1)}</span>${w.title}</li>`).join('');
  $('#fallback').innerHTML = WORKS.map((w) => `<figure><img src="media/${w.id}.webp" alt="${w.title}, ${w.kind.toLowerCase()}" loading="lazy" decoding="async"><figcaption><strong>${w.title}</strong><span>${w.kind}</span><p>${w.text}</p></figcaption></figure>`).join('');
}
buildLists();

// reveal del titolo d'uscita (vale anche senza WebGL)
function exitReveal() {
  document.querySelectorAll('[data-split="words"]').forEach((el) => {
    const pieces = splitText(el, 'words');
    if (!reducedMotion) gsap.from(pieces, { yPercent: 110, duration: 0.9, ease: 'power4.out', stagger: 0.05, scrollTrigger: { trigger: el, start: 'top 85%' } });
  });
}

// pulsanti magnetici: solo con puntatore fine
function magnetic() {
  if (reducedMotion || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  document.querySelectorAll('.tool, .hud__open, .exit__btn, .sheet__next').forEach((el) => {
    const x = gsap.quickTo(el, 'x', { duration: 0.35, ease: 'power3' }), y = gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      x((e.clientX - r.left - r.width / 2) * 0.32); y((e.clientY - r.top - r.height / 2) * 0.32);
    });
    el.addEventListener('pointerleave', () => gsap.to(el, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1, 0.45)', overwrite: 'auto' }));
  });
}

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

const flatOnly = new URLSearchParams(location.search).has('nowebgl');
if (flatOnly || !webglAvailable()) {
  noWebGLFallback();
  html.classList.remove('is-intro');
  html.classList.add('is-ready');
  exitReveal();
  ScrollTrigger.refresh();
} else {
  start();
}

// generatore pseudo-casuale con seme: texture e frantumazione sempre uguali
function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }

async function start() {
  window.scrollTo(0, 0);
  const portrait = () => window.innerWidth / window.innerHeight < 0.8;
  const baseFov = () => (portrait() ? 70 : 54);

  // ----- renderer proprio: un solo ciclo (il ticker GSAP, lo stesso di Lenis) e disegno solo quando qualcosa cambia -----
  const canvas = $('#gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping; // tiene fedeli il segnale arancio e le opere
  renderer.toneMappingExposure = 1;
  renderer.setClearColor(0x0a0a0b, 1);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(baseFov(), window.innerWidth / window.innerHeight, 0.05, 160);
  camera.position.set(0, EYE, CAM_INTRO);
  scene.add(camera);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = pmrem.fromScene(room, 0.04).texture;
  pmrem.dispose();
  room.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
  scene.fog = new THREE.Fog(0x0a0a0b, 4, 16);

  let need = 3;
  const wake = () => { need = Math.max(need, 2); };
  let moving = false;
  // smorzamento esponenziale indipendente dal frame rate; segnala se c'è ancora movimento
  const damp = (a, b, l, dt) => { const d = b - a; if (Math.abs(d) < 1e-4) return b; moving = true; return a + d * (1 - Math.exp(-l * dt)); };

  // ----- luci: ambiente (RoomEnvironment + PMREM), una luce dall'alto, una lampada che accompagna la camera, un faro per la scheda -----
  const sun = new THREE.DirectionalLight(0xfff3e6, 1.0);
  sun.position.set(0.15, 1, 0.3);
  const lamp = new THREE.PointLight(0xfff0dc, 10, 30, 1.4);
  lamp.position.set(0, 0.8, 0.6);
  camera.add(lamp);
  const spot = new THREE.SpotLight(0xffffff, 0, 30, 0.5, 0.7, 1.1);
  spot.visible = false; // acceso solo con una scheda aperta (programmi già compilati, vedi più sotto)
  scene.add(sun, spot, spot.target);

  const THEME = {
    dark: { bg: new THREE.Color('#0a0a0b'), wall: new THREE.Color('#34323a'), ceil: new THREE.Color('#25242a'), floor: new THREE.Color('#141317'), front: new THREE.Color('#efece4'), env: 0.55 },
    light: { bg: new THREE.Color('#f2efe8'), wall: new THREE.Color('#ece7dd'), ceil: new THREE.Color('#f6f3ec'), floor: new THREE.Color('#cdc5b7'), front: new THREE.Color('#131313'), env: 0.95 },
  };
  const sigCol = new THREE.Color(SIGNAL), ink = new THREE.Color('#0a0a0b');

  // ----- texture disegnate su canvas: intonaco con giunti, resina, ombre morbide -----
  const rnd = rng(11);
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  function canvasTex(w, h, draw, { repeat = true, srgb = true } = {}) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = aniso;
    return t;
  }
  const grain = (g, w, h, n, lo, hi, amax) => {
    for (let i = 0; i < n; i++) {
      const v = (lo + rnd() * (hi - lo)) | 0, s = 1 + rnd() * 4;
      g.fillStyle = `rgba(${v},${v},${v},${0.05 + rnd() * amax})`;
      g.fillRect(rnd() * w, rnd() * h, s, s);
    }
  };
  // intonaco: grana fine, un giunto tra due lastre ogni 6 unità, scuretto d'ombra sotto il soffitto
  const plaster = (band) => canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, w, h);
    grain(g, w, h, 3200, 170, 255, 0.12);
    g.fillStyle = 'rgba(0,0,0,.34)'; g.fillRect(0, 0, 3, h);
    g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(3, 0, 1, h);
    if (band) {
      const gr = g.createLinearGradient(0, 0, 0, 30);
      gr.addColorStop(0, 'rgba(0,0,0,.6)'); gr.addColorStop(0.25, 'rgba(0,0,0,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, 30);
    }
  });
  const wallTex = plaster(true), ceilTex = plaster(false);
  // resina: chiazze larghissime e un giunto di dilatazione ogni 4 unità
  const floorTex = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#efefef'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 36; i++) {
      const x = rnd() * w, y = rnd() * h, r = 50 + rnd() * 140, v = rnd() < 0.5 ? '0,0,0' : '255,255,255';
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(${v},.06)`); gr.addColorStop(1, `rgba(${v},0)`);
      g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    grain(g, w, h, 1400, 200, 255, 0.05);
    g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, 0, 2, h);
  });
  // ombre di contatto: un rettangolo e un'ellisse sfocati (shadowBlur funziona ovunque, ctx.filter no)
  const softShape = (ellipse) => canvasTex(256, 256, (g) => {
    g.shadowColor = 'rgba(0,0,0,1)'; g.shadowBlur = 34; g.shadowOffsetX = 1000;
    g.fillStyle = '#000';
    if (ellipse) { g.beginPath(); g.ellipse(128 - 1000, 128, 92, 58, 0, 0, Math.PI * 2); g.fill(); }
    else g.fillRect(52 - 1000, 52, 152, 152);
  }, { repeat: false, srgb: false });
  const softRect = softShape(false), softOval = softShape(true);
  // alone di luce sulla parete sopra ogni opera (il faretto della galleria)
  const washTex = canvasTex(256, 256, (g) => {
    const gr = g.createRadialGradient(128, 70, 4, 128, 110, 128);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  }, { repeat: false });

  // ----- sistema di riferimento della sezione a profondità z (il corridoio resta dritto in piedi, niente avvitamenti) -----
  const V = () => new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);
  const P = (z, lx, ly, out) => out.set(pathX(z) + lx, pathY(z) + ly, z);
  const tangent = (z, out) => out.set((pathX(z + 0.05) - pathX(z - 0.05)) / 0.1, (pathY(z + 0.05) - pathY(z - 0.05)) / 0.1, 1).normalize();

  // ----- superfici del corridoio: strisce che seguono la curva, una geometria per materiale -----
  const STEP = 0.5;
  function strips(defs) {
    const pos = [], uv = [], idx = [];
    for (const [ax, ay, bx, by, uLen, vA, vB] of defs) {
      const base = pos.length / 3;
      let row = 0;
      for (let z = Z_START; z >= Z_WALL - 1e-3; z -= STEP, row++) {
        const cx = pathX(z), cy = pathY(z);
        pos.push(cx + ax, cy + ay, z, cx + bx, cy + by, z);
        const u = (Z_START - z) / uLen;
        uv.push(u, vA, u, vB);
        if (row > 0) { const a = base + (row - 1) * 2, b = a + 1, c = a + 2, d = a + 3; idx.push(a, b, c, b, d, c); }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  const wallMat = new THREE.MeshStandardMaterial({ color: THEME.dark.wall.clone(), map: wallTex, bumpMap: wallTex, bumpScale: 1.4, roughness: 0.93 });
  const ceilMat = new THREE.MeshStandardMaterial({ color: THEME.dark.ceil.clone(), map: ceilTex, bumpMap: ceilTex, bumpScale: 1.2, roughness: 0.95 });
  const floorMat = new THREE.MeshStandardMaterial({ color: THEME.dark.floor.clone(), map: floorTex, roughness: 0.26, envMapIntensity: 1.6 }); // resina lucida: riflette l'ambiente
  const skirtMat = new THREE.MeshStandardMaterial({ color: SIGNAL, roughness: 0.42 });
  const SK = 0.22, SKD = 0.05; // battiscopa: altezza e sporgenza
  scene.add(
    new THREE.Mesh(strips([[hw, -hh, hw, hh, 6, 0, 1], [-hw, hh, -hw, -hh, 6, 1, 0]]), wallMat),
    new THREE.Mesh(strips([[hw, hh, -hw, hh, 6, 0, 1]]), ceilMat),
    new THREE.Mesh(strips([[-hw, -hh, hw, -hh, 4, 0, 1]]), floorMat),
    new THREE.Mesh(strips([
      [hw - SKD, -hh, hw - SKD, -hh + SK, 4, 0, 1], [hw - SKD, -hh + SK, hw, -hh + SK, 4, 0, 1],
      [-hw + SKD, -hh + SK, -hw + SKD, -hh, 4, 0, 1], [-hw, -hh + SK, -hw + SKD, -hh + SK, 4, 0, 1],
    ]), skirtMat),
  );

  // ----- lastre di luce nel soffitto: il ritmo del passo; durante il caricamento si accendono dal fondo verso chi guarda -----
  const lampZ = [];
  for (let z = Z_START - 3; z > Z_WALL + 3; z -= 4) lampZ.push(z);
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const lamps = new THREE.InstancedMesh(new THREE.BoxGeometry(1.2, 0.06, 2.5), lampMat, lampZ.length);
  {
    const d = new THREE.Object3D(), tv = V();
    lampZ.forEach((z, i) => {
      P(z, 0, hh - 0.025, d.position); tangent(z, tv);
      d.lookAt(d.position.x + tv.x, d.position.y + tv.y, d.position.z + tv.z);
      d.updateMatrix(); lamps.setMatrixAt(i, d.matrix);
      lamps.setColorAt(i, new THREE.Color(0.06, 0.06, 0.06));
    });
  }
  scene.add(lamps);
  const lampOn = new THREE.Color(1, 0.97, 0.9), lampOff = new THREE.Color(0.05, 0.05, 0.055), lampC = new THREE.Color();
  function setLamps(litZ, t) {
    lampZ.forEach((z, i) => {
      let v = smooth(0, 2.6, litZ - z);
      if (v > 0 && v < 1) v *= Math.sin(t * 47 + z * 3.1) > -0.2 ? 1 : 0.25; // sfarfallio d'accensione
      lamps.setColorAt(i, lampC.copy(lampOff).lerp(lampOn, v));
    });
    lamps.instanceColor.needsUpdate = true;
  }

  // ----- portali: cornici piene in colore di segnale, all'ingresso e dove la sala cambia luce -----
  const portalMat = new THREE.MeshStandardMaterial({ color: SIGNAL, roughness: 0.38 });
  const jambGeo = new RoundedBoxGeometry(0.7, H, 0.9, 2, 0.06), lintelGeo = new RoundedBoxGeometry(W, 0.6, 0.9, 2, 0.06);
  function portal(z) {
    const g = new THREE.Group(), tv = V();
    P(z, 0, 0, g.position); tangent(z, tv);
    g.lookAt(g.position.x + tv.x, g.position.y + tv.y, g.position.z + tv.z);
    for (const s of [-1, 1]) { const j = new THREE.Mesh(jambGeo, portalMat); j.position.x = s * (hw - 0.35); g.add(j); }
    const l = new THREE.Mesh(lintelGeo, portalMat); l.position.y = hh - 0.3; g.add(l);
    scene.add(g);
  }
  portal(PORTAL_IN); portal(ROOM_Z);

  // ----- avanzamento vero del caricamento: font + otto immagini -----
  const load = { done: 0, total: 1 + WORKS.length, works: 0 };
  const tick = (p) => Promise.resolve(p).catch(() => null).then((v) => { load.done++; return v; });
  const fontP = tick(document.fonts ? document.fonts.load('800 200px "Bricolage Grotesque"') : null);
  const texP = WORKS.map((w) => tick(loadTexture(`media/${w.id}.webp`)).then((t) => { load.works++; return t; }));
  fontP.then(() => wake());

  // ----- stato -----
  const state = { p: 0, pT: 0, camZ: CAM_INTRO, current: -1, theme: 0, flipped: false, camEnd: Z_WALL + 10, shatter: 0, speed: 0 };
  const intro = { on: true, shown: 0, camZ: CAM_INTRO, fovKick: 0, lit: [{ v: 0 }, { v: 0 }, { v: 0 }, { v: 0 }], t0: performance.now(), min: reducedMotion ? 500 : 1600, entering: false, tl: null };

  // ----- lettere V-A-N-O: volumi estrusi in piedi sul pavimento, fronte avorio e fianchi in colore di segnale -----
  const glyph = {
    V: () => { const s = new THREE.Shape(); s.moveTo(0, 1); s.lineTo(0.27, 1); s.lineTo(0.46, 0.32); s.lineTo(0.65, 1); s.lineTo(0.92, 1); s.lineTo(0.6, 0); s.lineTo(0.32, 0); s.closePath(); return [s, 0.92]; },
    A: () => {
      const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.31, 1); s.lineTo(0.64, 1); s.lineTo(0.95, 0); s.lineTo(0.67, 0); s.lineTo(0.61, 0.2); s.lineTo(0.34, 0.2); s.lineTo(0.28, 0); s.closePath();
      const h = new THREE.Path(); h.moveTo(0.4, 0.4); h.lineTo(0.475, 0.68); h.lineTo(0.55, 0.4); h.closePath(); s.holes.push(h); return [s, 0.95];
    },
    N: () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0, 1); s.lineTo(0.25, 1); s.lineTo(0.62, 0.44); s.lineTo(0.62, 1); s.lineTo(0.87, 1); s.lineTo(0.87, 0); s.lineTo(0.62, 0); s.lineTo(0.25, 0.56); s.lineTo(0.25, 0); s.closePath(); return [s, 0.87]; },
    O: () => {
      const s = new THREE.Shape(); s.absellipse(0.48, 0.5, 0.48, 0.5, 0, Math.PI * 2, false);
      const h = new THREE.Path(); h.absellipse(0.48, 0.5, 0.21, 0.27, 0, Math.PI * 2, true); s.holes.push(h); return [s, 0.96];
    },
  };
  const letterSide = new THREE.MeshStandardMaterial({ color: SIGNAL, roughness: 0.4 });
  const letters = [...'VANO'].map((ch, i) => {
    const [shape, wd] = glyph[ch]();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.34, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.018, bevelSegments: 3, curveSegments: 28 });
    geo.translate(-wd / 2, 0, -0.17);
    const front = new THREE.MeshPhysicalMaterial({ color: THEME.dark.front.clone(), roughness: 0.32, clearcoat: 0.6, emissive: 0xffffff, emissiveIntensity: 0 });
    const m = new THREE.Mesh(geo, [front, letterSide]);
    const g = new THREE.Group(); g.add(m);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: softOval, color: 0x000000, transparent: true, opacity: 0.7, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2;
    scene.add(g, sh);
    return { g, m, front, sh, wd, i, rx: 0, ry: 0, open: 0 };
  });
  function placeLetters() {
    const pr = portrait();
    // desktop: il gruppo sta a destra, lascia il titolo libero; telefono: in fila al centro, sopra il titolo
    // passo tra le lettere più largo della lettera stessa: la N non copre più la O (che sembrava una D)
    const s = pr ? 1.6 : 1.45;
    letters.forEach((L, i) => {
      L.hx = pr ? [-2.25, -0.75, 0.75, 2.25][i] : [-1.2, 0.27, 1.74, 3.2][i];
      L.hz = pr ? [-12, -12.8, -13.6, -14.4][i] : [-5.2, -6, -6.8, -7.6][i];
      L.sgn = i < 2 ? -1 : 1;
      L.g.scale.setScalar(s);
      L.sh.scale.set(L.wd * s * 1.3, 0.34 * s * 2.6, 1);
    });
  }
  placeLetters();

  // ----- opere: tele e scatole luminose vere (spessore, retro, cornice), ombra di contatto e alone di luce sul muro -----
  const blank = new THREE.DataTexture(new Uint8Array([90, 90, 92, 255]), 1, 1);
  blank.colorSpace = THREE.SRGBColorSpace; blank.needsUpdate = true;
  const edgeLight = new THREE.MeshStandardMaterial({ color: '#e9e5dc', roughness: 0.72 });
  const edgeDark = new THREE.MeshPhysicalMaterial({ color: '#131215', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.18 });
  const imgMats = WORKS.map((w, i) => {
    const m = new THREE.MeshStandardMaterial({ map: blank, emissive: 0xffffff, emissiveMap: blank, emissiveIntensity: 0.32, roughness: 0.52 });
    texP[i].then((t) => { if (t) { t.anisotropy = aniso; m.map = t; m.emissiveMap = t; m.needsUpdate = true; wake(); } });
    return m;
  });
  // retro in colore di segnale, con il cartellino dell'opera
  const backMats = WORKS.map((w, i) => {
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.8 });
    const draw = () => {
      mat.map = canvasTex(320, 400, (g, cw, ch) => {
        g.fillStyle = SIGNAL; g.fillRect(0, 0, cw, ch);
        g.strokeStyle = 'rgba(10,10,11,.5)'; g.lineWidth = 2;
        g.strokeRect(22, 22, cw - 44, ch - 44); g.beginPath(); g.moveTo(22, ch / 2); g.lineTo(cw - 22, ch / 2); g.moveTo(cw / 2, 22); g.lineTo(cw / 2, ch - 22); g.stroke();
        g.fillStyle = '#0a0a0b'; g.font = '800 34px "Bricolage Grotesque", system-ui, sans-serif'; g.fillText('VANO', 40, 76);
        g.font = '500 17px "DM Mono", ui-monospace, monospace'; g.fillText(`${pad(i + 1)} / 08`, 40, ch - 70); g.fillText(w.title.toUpperCase(), 40, ch - 44);
      }, { repeat: false });
      mat.needsUpdate = true;
    };
    draw();
    fontP.then(draw); // ridisegna il cartellino quando il font è pronto
    return mat;
  });
  const pickMeshes = [];
  function buildWork(i, wd, ht, depth, thumb) {
    const g = new THREE.Group();
    const thick = depth > 0.2;
    const frame = new THREE.Mesh(new RoundedBoxGeometry(wd, ht, depth, 2, Math.min(0.045, depth * 0.4)), thick ? edgeDark : edgeLight);
    const b = thick ? 0.15 : thumb ? 0.025 : 0.05;
    const front = new THREE.Mesh(new THREE.PlaneGeometry(wd - 2 * b, ht - 2 * b), imgMats[i]);
    front.position.z = depth / 2 + 0.003;
    const back = new THREE.Mesh(new THREE.PlaneGeometry(wd - 0.08, ht - 0.08), backMats[i]);
    back.rotation.y = Math.PI; back.position.z = -depth / 2 - 0.003;
    g.add(frame, front, back);
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: softRect, color: 0x000000, transparent: true, opacity: 0.5, depthWrite: false }));
    scene.add(g, shadow);
    g.userData = {
      i, wd, ht, depth, thumb, shadow, lift: 0, hover: 0, tx: 0, ty: 0, ttx: 0, tty: 0, detached: false, flying: false,
      home: V(), homeQ: new THREE.Quaternion(), normal: V(), ax: V(), ay: V(), wz: 0, liftNow: 0,
    };
    frame.userData.work = g; front.userData.work = g;
    pickMeshes.push(frame, front);
    return g;
  }
  const X = V(), Y = V(), N = V(), T = V(), B = new THREE.Matrix4(), AX = V();
  const setHome = (m) => {
    const u = m.userData;
    B.makeBasis(X, Y, N);
    u.homeQ.setFromRotationMatrix(B);
    u.normal.copy(N); u.ax.copy(X); u.ay.copy(Y);
    u.wallP = u.home.clone();
    u.home.addScaledVector(N, u.depth / 2 + 0.03);
    m.position.copy(u.home); m.quaternion.copy(u.homeQ);
    u.shadow.quaternion.copy(u.homeQ);
  };
  const washes = [];
  const works = WORKS.map((w, i) => {
    let wd, ht;
    if (w.wall === 'R' || w.wall === 'L') { ht = w.ar > 1.2 ? 2.9 : 3.5; wd = ht * w.ar; } else { wd = w.ar > 1.2 ? 5.2 : 4.0; ht = wd / w.ar; }
    const m = buildWork(i, wd, ht, w.depth, false);
    const u = m.userData, z = WZ[i];
    u.wz = z;
    tangent(z, T);
    if (w.wall === 'R' || w.wall === 'L') {
      if (w.wall === 'R') { N.crossVectors(T, UP).normalize(); X.copy(T); } else { N.crossVectors(UP, T).normalize(); X.copy(T).negate(); }
      Y.crossVectors(N, X).normalize();
      P(z, w.wall === 'R' ? hw : -hw, 0.05, u.home);
    } else {
      if (w.wall === 'F') { N.copy(UP); Y.copy(T).negate(); } else { N.copy(UP).negate(); Y.copy(T); }
      X.crossVectors(Y, N).normalize(); Y.crossVectors(N, X).normalize();
      P(z, 0, w.wall === 'F' ? -hh : hh, u.home);
    }
    setHome(m);
    if (w.wall === 'R' || w.wall === 'L') {
      const wash = new THREE.Mesh(new THREE.PlaneGeometry(wd * 2.1, 4.6), new THREE.MeshBasicMaterial({ map: washTex, color: 0xfff1de, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      wash.position.copy(u.wallP).addScaledVector(N, 0.008).addScaledVector(Y, 0.15);
      wash.quaternion.copy(u.homeQ);
      scene.add(wash);
      washes.push({ mesh: wash, z });
    }
    return m;
  });

  // ----- parete di fondo: 40 blocchi pieni (intonaco, segnale, nero lucido) che a fine corsa si staccano -----
  const wallC = V(); P(Z_WALL, 0, 0, wallC);
  const wallQ = new THREE.Quaternion();
  const TILE_D = 0.32;
  const tileGeo = new RoundedBoxGeometry(0.96, 0.96, TILE_D, 2, 0.04);
  const tiles = [];
  const tr = rng(5);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const n = j * W + i, h = tr();
    tiles.push({
      kind: h < 0.18 ? 1 : h < 0.32 ? 2 : 0, lx: -hw + 0.5 + i, ly: -hh + 0.5 + j,
      seed: [Math.sin(n * 7.13) * 0.5, Math.cos(n * 3.71) * 0.5, 0.2 + 0.8 * Math.abs(Math.sin(n * 5.3 + 2))],
      axis: new THREE.Vector3(Math.sin(n * 1.7), Math.cos(n * 2.3), Math.sin(n * 0.9) * 0.6).normalize(),
    });
  }
  const tileMeshes = [wallMat, portalMat, edgeDark].map((mat, k) => {
    const list = tiles.filter((t) => t.kind === k);
    const im = new THREE.InstancedMesh(tileGeo, mat, list.length);
    list.forEach((t, n) => { t.mesh = im; t.n = n; });
    scene.add(im);
    return im;
  });
  const backing = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ color: '#0a0a0b' }));
  backing.position.copy(wallC).setZ(Z_WALL - 0.02);
  scene.add(backing);
  // miniature delle otto opere sulla parete
  const thumbs = WORKS.map((w, i) => {
    const boxW = 1.62, boxH = 1.95;
    let wd = boxW, ht = wd / w.ar; if (ht > boxH) { ht = boxH; wd = ht * w.ar; }
    const m = buildWork(i, wd, ht, 0.08, true);
    const u = m.userData;
    u.lx = -3 + (i % 4) * 2; u.ly = i < 4 ? 1.2 : -1.2;
    u.home.copy(wallC).add(new THREE.Vector3(u.lx, u.ly, TILE_D));
    X.set(1, 0, 0); Y.set(0, 1, 0); N.set(0, 0, 1);
    setHome(m);
    u.seed = [Math.sin(i * 12.9898) * 0.5, Math.cos(i * 78.233) * 0.5, 0.35 + 0.65 * Math.abs(Math.sin(i * 3.7 + 1))];
    u.axis = new THREE.Vector3(Math.sin(i * 2.1), Math.cos(i * 1.3), 0.4).normalize();
    return m;
  });
  const pickable = [...works, ...thumbs];
  const qA = new THREE.Quaternion(), dm = new THREE.Object3D();
  // posa di un blocco (o di una miniatura) a un certo punto della frantumazione
  function burst(target, u, e, zBase) {
    const len = Math.hypot(u.lx, u.ly) || 1;
    const rx = u.lx * (1 + e * 0.7) + (u.lx / len) * e * 2.2 + u.seed[0] * e * 2.4;
    const ry = u.ly * (1 + e * 0.7) + (u.ly / len) * e * 2.2 + u.seed[1] * e * 2.4;
    target.position.set(wallC.x + rx, wallC.y + ry, zBase + e * (9 - u.seed[2] * 26)); // alcuni vengono incontro, altri fuggono oltre
    target.quaternion.copy(wallQ).multiply(qA.setFromAxisAngle(u.axis, e * (0.6 + u.seed[2] * 2.4)));
  }
  function updateWall(s) {
    const e = Math.pow(clamp((s - 0.04) / 0.96), 0.85);
    for (const t of tiles) {
      burst(dm, t, e, Z_WALL + TILE_D / 2);
      dm.scale.setScalar(1 - smooth(0.6, 1, e) * 0.4);
      dm.updateMatrix(); t.mesh.setMatrixAt(t.n, dm.matrix);
    }
    tileMeshes.forEach((m) => { m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); });
    backing.visible = s < 0.004;
    for (const m of thumbs) {
      const u = m.userData;
      u.flying = s > 0.004;
      if (u.flying) { burst(m, u, e, Z_WALL + TILE_D + u.depth / 2 + 0.03); u.shadow.visible = false; }
    }
  }
  updateWall(0);

  // ----- percorso: lo scroll porta la camera fino alla parete, la tiene ferma un momento, poi la fa passare oltre -----
  const P_A = 0.81, P_B = 0.86, Z_END = Z_WALL - 7;
  const fitCamera = () => {
    const need = (hw + 1.7) / (Math.tan(THREE.MathUtils.degToRad(baseFov() / 2)) * camera.aspect);
    state.camEnd = Z_WALL + TILE_D + Math.max(9, need);
  };
  fitCamera();
  const zOf = (p) => (p <= P_A ? CAM_START + (state.camEnd - CAM_START) * (p / P_A)
    : p <= P_B ? state.camEnd : state.camEnd + (Z_END - state.camEnd) * ((p - P_B) / (1 - P_B)));

  const lenis = smoothScroll();
  if (lenis) lenis.stop();
  // lo scroll dà solo il bersaglio; la camera lo raggiunge con uno smorzamento per frame (vedi ciclo)
  const travel = ScrollTrigger.create({
    trigger: '#top', start: 'top top', endTrigger: '#indice', end: 'bottom bottom',
    onUpdate: (self) => { state.pT = self.progress; },
  });
  const scrollForZ = (z) => travel.start + (travel.end - travel.start) * clamp((z - CAM_START) / (state.camEnd - CAM_START)) * P_A;
  const goTo = (y, done) => {
    if (lenis) lenis.scrollTo(y, { duration: 1.6, onComplete: done });
    else { window.scrollTo({ top: y, behavior: 'auto' }); if (done) setTimeout(done, 60); }
  };
  const goToWork = (i, done) => goTo(scrollForZ(WZ[i] + AHEAD + 0.5), done);

  // ----- tema -----
  const themeColor = document.querySelector('meta[name="theme-color"]');
  let themeTarget = 0;
  function setTheme(light) {
    const t = light ? 1 : 0;
    if (t === themeTarget) return;
    themeTarget = t;
    html.dataset.theme = light ? 'light' : 'dark';
    themeColor.setAttribute('content', light ? '#f2efe8' : '#0a0a0b');
    $('#themeBtn').setAttribute('aria-pressed', String(light));
    gsap.to(state, { theme: t, duration: reducedMotion ? 0 : 0.9, ease: 'power2.inOut', overwrite: 'auto', onUpdate: wake });
  }
  html.dataset.theme = 'dark';
  $('#themeBtn').addEventListener('click', () => { state.flipped = !state.flipped; wake(); });

  // ----- HUD: il titolo dell'opera entra lettera per lettera da dietro una maschera -----
  const hudWork = $('#hudWork'), hudTitle = $('#hudTitle'), hudNum = $('#hudNum'), hudMeta = $('#hudMeta');
  const tickEls = [...document.querySelectorAll('#ticks li')];
  const introEl = $('.intro'), wall = $('.wall');
  const skewTitle = gsap.quickSetter(hudTitle, 'skewX', 'deg');
  function setCurrent(i) {
    if (i === state.current) return;
    state.current = i;
    tickEls.forEach((el, k) => el.classList.toggle('is-on', k === i));
    if (i < 0) return;
    const w = WORKS[i];
    const swap = () => {
      hudNum.textContent = pad(i + 1);
      hudTitle.textContent = w.title;
      hudMeta.textContent = `${w.kind} · ${WALL_NAME[w.wall]}`;
      return splitText(hudTitle, 'chars');
    };
    gsap.killTweensOf(hudMeta);
    if (reducedMotion) { swap(); return; }
    const old = hudTitle.querySelectorAll('.c');
    gsap.timeline()
      .to(old.length ? old : hudTitle, { yPercent: -110, duration: 0.2, ease: 'power2.in', stagger: 0.008 })
      .to(hudMeta, { autoAlpha: 0, duration: 0.15 }, 0)
      .add(() => {
        const chars = swap();
        gsap.fromTo(chars, { yPercent: 115, rotate: 8 }, { yPercent: 0, rotate: 0, duration: 0.6, ease: 'power4.out', stagger: 0.022 });
        gsap.fromTo(hudMeta, { autoAlpha: 0, x: -14 }, { autoAlpha: 1, x: 0, duration: 0.5, ease: 'power3.out', delay: 0.12 });
      });
  }

  // ----- puntatore -----
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  const hoverFine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || !hoverFine) return; // un dito non è uno sguardo: su touch la camera non segue i tocchi
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  }, { passive: true });
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2(0, 0);
  const tag = $('#tag'), tagText = $('#tagText'), ping = $('#ping');
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  let hovered = null;
  const head = { yaw: 0, pitch: 0, drag: false, moved: 0, lx: 0, ly: 0 };
  const tagX = gsap.quickTo(tag, 'x', { duration: 0.25, ease: 'power3' }), tagY = gsap.quickTo(tag, 'y', { duration: 0.25, ease: 'power3' });
  const uiTarget = (e) => !!(e.target.closest && e.target.closest('a, button, .sheet__card, .index, .s-uscita'));
  const hitLocal = V();
  function pick(clientX, clientY) {
    if (intro.on) return null;
    ndc.set((clientX / window.innerWidth) * 2 - 1, -(clientY / window.innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickMeshes, false)[0];
    if (!hit || hit.distance > 34) return null;
    const m = hit.object.userData.work;
    if (m.userData.flying || m.userData.detached) return null;
    // dove il cursore tocca l'opera: lei si inclina come se la si premesse lì
    hitLocal.copy(hit.point); m.worldToLocal(hitLocal);
    m.userData.ttx = clamp(hitLocal.y / (m.userData.ht / 2), -1, 1);
    m.userData.tty = clamp(hitLocal.x / (m.userData.wd / 2), -1, 1);
    return m;
  }
  function setHover(m) {
    if (m === hovered) return;
    if (hovered) { hovered.userData.hover = 0; hovered.userData.ttx = 0; hovered.userData.tty = 0; }
    hovered = m;
    if (m) { m.userData.hover = 1; tagText.textContent = 'Apri'; }
    tag.classList.toggle('is-on', !!m);
    document.body.classList.toggle('is-pointing', !!m);
    wake();
  }
  const headBack = () => gsap.to(head, { yaw: 0, pitch: 0, duration: 1.4, ease: 'power3.inOut', delay: 0.35, overwrite: 'auto', onUpdate: wake });
  const turnHead = (dx, dy) => {
    head.yaw = clamp(head.yaw + dx * 0.0052, -1.2, 1.2);
    head.pitch = clamp(head.pitch + dy * 0.004, -0.5, 0.5);
    wake();
  };

  // ----- scheda: l'opera vola davanti alla camera, il corridoio si spegne, la scheda le resta legata -----
  const sheet = $('#sheet'), card = $('#sheetCard'), link = $('#sheetLink'), linkLine = link.querySelector('i');
  const OPEN_DUR = reducedMotion ? 0.35 : 1.9, CLOSE_DUR = reducedMotion ? 0.3 : 1.25;
  const focus = {
    m: null, t: 0, tw: null, closing: false, textOn: false, textTl: null, after: null,
    S: V(), camPos: V(), camQ: new THREE.Quaternion(), workQ: new THREE.Quaternion(), d: 5,
    ry: 0, rx: 0, vy: 0, tx: 0, ty: 0, drag: false, moved: 0, lx: 0, ly: 0, lt: 0, cardW: 0, cardH: 0,
  };
  let lastFocus = null;
  function fillSheet(i) {
    const w = WORKS[i];
    $('#sheetKind').textContent = `${pad(i + 1)} / 08 · ${w.kind}`;
    $('#sheetTitle').textContent = w.title;
    $('#sheetText').textContent = w.text;
    $('#sheetTech').textContent = w.tech;
    $('#sheetSize').textContent = w.size;
    $('#sheetPlace').textContent = WALL_NAME[w.wall].replace(/^./, (c) => c.toUpperCase());
    $('#sheetNext').firstChild.textContent = i < WORKS.length - 1 ? 'Opera successiva ' : 'Vai alla parete di fondo ';
  }
  const baseP = V(), baseQ = new THREE.Quaternion();
  const sR = V(), sU = V(), sB = V(), sT = V(), mtx = new THREE.Matrix4();
  // posa d'arrivo: punto di scena davanti alla camera, camera che ci gira attorno di un angolo, opera di tre quarti
  function computeStage(m) {
    const u = m.userData, w = WORKS[u.i];
    const tanH = Math.tan(THREE.MathUtils.degToRad(baseFov() / 2)), asp = camera.aspect;
    const pr = portrait();
    // distanza perché l'opera occupi la sua metà di schermo (a sinistra su desktop, in alto su telefono)
    const d = pr ? Math.max(u.wd / (1.5 * tanH * asp), u.ht / (0.72 * tanH)) : Math.max(u.wd / (0.84 * tanH * asp), u.ht / (1.3 * tanH));
    const zs = state.camZ - (d + 2.4);
    P(zs, 0, EYE, focus.S);
    tangent(zs, sT);
    sB.copy(sT); sU.copy(UP); sR.crossVectors(sU, sB).normalize(); sU.crossVectors(sB, sR).normalize();
    const side = w.wall === 'R' ? 1 : w.wall === 'L' ? -1 : 1;
    const phi = -side * (reducedMotion ? 0.12 : 0.34);
    sB.applyAxisAngle(sU, phi); sR.applyAxisAngle(sU, phi);
    focus.camPos.copy(focus.S).addScaledVector(sB, d);
    mtx.lookAt(focus.camPos, focus.S, sU);
    focus.camQ.setFromRotationMatrix(mtx);
    // la camera ruota quanto basta per lasciare spazio alla scheda
    const nx = pr ? 0 : -0.42, ny = pr ? 0.4 : 0.02;
    focus.camQ.multiply(qA.setFromAxisAngle(AX.set(0, 1, 0), Math.atan(nx * tanH * asp)));
    focus.camQ.multiply(qA.setFromAxisAngle(AX.set(1, 0, 0), -Math.atan(ny * tanH)));
    // l'opera guarda la camera, girata di tre quarti per mostrare il fianco
    mtx.makeBasis(sR, sU, sB);
    focus.workQ.setFromRotationMatrix(mtx).multiply(qA.setFromAxisAngle(AX.set(0, 1, 0), reducedMotion ? 0 : -side * 0.26));
    focus.d = d;
  }
  function buildText() {
    const chars = splitText($('#sheetTitle'), 'chars');
    const rest = card.querySelectorAll('.sheet__text, .sheet__specs > div, .sheet__actions');
    if (focus.textTl) focus.textTl.kill();
    focus.textTl = gsap.timeline({ paused: true })
      .fromTo(linkLine, { scaleX: 0 }, { scaleX: 1, duration: 0.55, ease: 'power3.inOut' }, 0)
      .fromTo('#sheetClose', { autoAlpha: 0, scale: 0.6, rotate: -90 }, { autoAlpha: 1, scale: 1, rotate: 0, duration: 0.6, ease: 'back.out(2)' }, 0.1)
      .fromTo(card.querySelector('.sheet__kicker'), { autoAlpha: 0, x: -16 }, { autoAlpha: 1, x: 0, duration: 0.45, ease: 'power3.out' }, 0.3)
      .fromTo(chars, { yPercent: 118, rotate: 7 }, { yPercent: 0, rotate: 0, duration: 0.75, ease: 'power4.out', stagger: 0.022 }, 0.34)
      .fromTo(rest, { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.55, ease: 'power3.out', stagger: 0.06 }, 0.5);
    focus.textTl.progress(0);
  }
  function runFocus(to) {
    if (focus.tw) focus.tw.kill();
    focus.closing = !to;
    if (!to) {
      // stesso orientamento, angolo ridotto: la chiusura non fa giri in più
      focus.ry = Math.atan2(Math.sin(focus.ry), Math.cos(focus.ry));
      focus.vy = 0; focus.drag = false;
      if (focus.textTl) focus.textTl.timeScale(reducedMotion ? 8 : 2.4).reverse();
      focus.textOn = false;
    }
    const dur = Math.abs(to - focus.t) * (to ? OPEN_DUR : CLOSE_DUR);
    focus.tw = gsap.to(focus, { t: to, duration: Math.max(0.01, dur), ease: 'none', onUpdate: wake, onComplete: () => { if (!to) endFocus(); } });
  }
  function openWork(m) {
    if (intro.on || !m || m.userData.flying) return;
    if (focus.m && focus.m !== m) return;
    if (focus.m === m) { if (focus.closing) { focus.after = null; runFocus(1); } return; } // riapre a metà chiusura, senza salti
    setHover(null);
    gsap.killTweensOf(head);
    focus.m = m; focus.after = null; focus.ry = 0; focus.rx = 0; focus.vy = 0; focus.tx = 0; focus.ty = 0; focus.textOn = false;
    m.userData.detached = true;
    computeStage(m);
    if (lenis) lenis.stop();
    html.classList.add('is-open');
    fillSheet(m.userData.i);
    sheet.hidden = false;
    focus.cardW = card.offsetWidth; focus.cardH = card.offsetHeight;
    buildText();
    lastFocus = document.activeElement;
    runFocus(1);
  }
  function closeWork(after) {
    if (!focus.m) { if (after) after(); return; }
    focus.after = after || null;
    if (!focus.closing) runFocus(0);
  }
  function endFocus() {
    const m = focus.m;
    if (!m) return;
    m.userData.detached = false;
    focus.m = null; focus.closing = false;
    sheet.hidden = true;
    html.classList.remove('is-open');
    if (lenis) lenis.start();
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    const after = focus.after; focus.after = null;
    wake();
    if (after) after();
  }
  $('#sheetClose').addEventListener('click', () => closeWork());
  $('#sheetNext').addEventListener('click', () => {
    if (!focus.m) return;
    const i = focus.m.userData.i;
    // chiude, cammina fino alla prossima opera e la apre: un solo movimento continuo
    closeWork(() => (i < WORKS.length - 1
      ? goToWork(i + 1, () => gsap.delayedCall(reducedMotion ? 0.05 : 0.45, () => openWork(works[i + 1])))
      : goTo(scrollForZ(state.camEnd))));
  });
  $('#hudOpen').addEventListener('click', () => { if (state.current >= 0) openWork(works[state.current]); });

  function pickFocus(x, y) {
    ndc.set((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.intersectObjects(focus.m.children, false)[0] ? focus.m : null;
  }
  // trascinare l'opera aperta la fa girare (con inerzia); un tocco fuori la rimette al muro
  window.addEventListener('pointerdown', (e) => {
    if (!focus.m || focus.closing || uiTarget(e) || (e.pointerType === 'mouse' && e.button !== 0)) return;
    focus.drag = true; focus.moved = 0; focus.lx = e.clientX; focus.ly = e.clientY; focus.lt = performance.now(); focus.vy = 0;
  });
  window.addEventListener('pointermove', (e) => {
    if (!focus.drag) return;
    const dx = e.clientX - focus.lx, dy = e.clientY - focus.ly, now = performance.now();
    focus.moved += Math.abs(dx) + Math.abs(dy);
    if (focus.moved > 6) document.body.classList.add('is-grabbing');
    focus.ry += dx * 0.011; focus.rx = clamp(focus.rx + dy * 0.007, -0.75, 0.75);
    focus.vy = (dx * 0.011) / Math.max(0.008, (now - focus.lt) / 1000);
    focus.lx = e.clientX; focus.ly = e.clientY; focus.lt = now;
    wake();
  }, { passive: true });
  const focusUp = (e) => {
    if (!focus.drag) return;
    focus.drag = false;
    document.body.classList.remove('is-grabbing');
    if (performance.now() - focus.lt > 90) focus.vy = 0;
    if (focus.moved < 6 && focus.t > 0.9 && e.type === 'pointerup') {
      if (pickFocus(e.clientX, e.clientY)) focus.vy += 9; // un tocco sull'opera la fa girare
      else closeWork();
    }
    wake();
  };
  window.addEventListener('pointerup', focusUp);
  window.addEventListener('pointercancel', focusUp);
  // con la scheda aperta, la rotella riporta l'opera al muro e lascia riprendere il cammino
  window.addEventListener('wheel', (e) => { if (focus.m && !focus.closing && focus.t > 0.92 && Math.abs(e.deltaY) > 6) closeWork(); }, { passive: true });

  // sguardo e trascinamento per girare la testa nel corridoio
  if (fine) {
    window.addEventListener('pointermove', (e) => {
      tagX(e.clientX); tagY(e.clientY);
      if (head.drag) {
        const dx = e.clientX - head.lx, dy = e.clientY - head.ly;
        head.lx = e.clientX; head.ly = e.clientY; head.moved += Math.abs(dx) + Math.abs(dy);
        if (head.moved > 6) {
          turnHead(dx, dy);
          setHover(null); tagText.textContent = 'Gira'; tag.classList.add('is-on'); document.body.classList.add('is-grabbing');
        }
        return;
      }
      if (focus.m) {
        const ui = uiTarget(e);
        const over = !ui && focus.t > 0.9 && !!pickFocus(e.clientX, e.clientY);
        tagText.textContent = focus.drag || over ? 'Gira' : 'Chiudi';
        tag.classList.toggle('is-on', !ui && focus.t > 0.9 && !focus.closing);
        return;
      }
      if (uiTarget(e)) { setHover(null); return; }
      setHover(pick(e.clientX, e.clientY));
    }, { passive: true });
    window.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || focus.m || intro.on || uiTarget(e) || reducedMotion) return;
      gsap.killTweensOf(head);
      head.drag = true; head.moved = 0; head.lx = e.clientX; head.ly = e.clientY;
    });
    const up = () => {
      if (!head.drag) return;
      head.drag = false;
      document.body.classList.remove('is-grabbing');
      if (head.moved > 6) { tag.classList.remove('is-on'); headBack(); }
    };
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  } else if (!reducedMotion) {
    // touch: il trascinamento orizzontale gira la testa, quello verticale resta lo scroll
    window.addEventListener('touchstart', (e) => {
      if (focus.m || intro.on || uiTarget(e)) return;
      gsap.killTweensOf(head);
      head.drag = true; head.moved = 0; head.lx = e.touches[0].clientX;
    }, { passive: true });
    window.addEventListener('touchmove', (e) => {
      if (!head.drag) return;
      const dx = e.touches[0].clientX - head.lx;
      head.lx = e.touches[0].clientX; head.moved += Math.abs(dx);
      if (head.moved > 8) turnHead(dx * 1.6, 0);
    }, { passive: true });
    const end = () => { if (head.drag) { head.drag = false; headBack(); } };
    window.addEventListener('touchend', end, { passive: true });
    window.addEventListener('touchcancel', end, { passive: true });
  }
  window.addEventListener('click', (e) => {
    if (focus.m || intro.on || uiTarget(e) || head.moved > 6) return;
    const m = pick(e.clientX, e.clientY);
    if (!m) return;
    if (!reducedMotion) gsap.fromTo(ping, { x: e.clientX, y: e.clientY, scale: 0.2, autoAlpha: 1 }, { scale: 1.7, autoAlpha: 0, duration: 0.6, ease: 'power3.out' });
    openWork(m);
  });

  // ----- indice -----
  const indexPanel = $('#indexPanel');
  function toggleIndex(show) {
    if (show) {
      indexPanel.hidden = false; html.classList.add('is-index'); if (lenis) lenis.stop();
      gsap.fromTo(indexPanel, { autoAlpha: 0 }, { autoAlpha: 1, duration: reducedMotion ? 0 : 0.3 });
      gsap.fromTo('#indexList li', { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: reducedMotion ? 0 : 0.55, ease: 'power3.out', stagger: 0.04 });
      $('#indexClose').focus({ preventScroll: true });
    } else {
      html.classList.remove('is-index'); if (lenis && !focus.m) lenis.start();
      gsap.to(indexPanel, { autoAlpha: 0, duration: reducedMotion ? 0 : 0.25, onComplete: () => { indexPanel.hidden = true; } });
      $('#indexBtn').focus({ preventScroll: true });
    }
  }
  $('#indexBtn').addEventListener('click', () => toggleIndex(true));
  $('#indexClose').addEventListener('click', () => toggleIndex(false));
  $('#indexList').addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]');
    if (!b) return;
    toggleIndex(false);
    goToWork(+b.dataset.go);
  });
  window.addEventListener('keydown', (e) => {
    if (focus.m && !focus.closing && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { focus.vy += e.key === 'ArrowLeft' ? -6 : 6; wake(); return; }
    if (e.key !== 'Escape') return;
    if (focus.m) closeWork(); else if (!indexPanel.hidden) toggleIndex(false);
  });

  // ----- apertura: il loader è già il corridoio e ogni suo pezzo diventa un pezzo dell'interfaccia -----
  // percentuale → prima riga del titolo; barra → lineetta di "Scorri per entrare"; contatore delle opere → "08" dell'Indice;
  // riga di stato → suggerimento in basso; punto di fuga → logo; lastre accese → luce del corridoio.
  const countEl = $('#count'), numEl = $('#countNum'), maskEl = countEl.querySelector('.intro__mask');
  const barEl = $('#introBar'), barFill = barEl.querySelector('i'), loadEl = $('#introLoad'), loadWorksEl = $('#loadWorks');
  const titleLines = document.querySelectorAll('.intro__title [data-line]');
  const hintEl = $('.intro__hint'), hintText = $('#hintText'), hintLine = $('.intro__line'), textEl = $('.intro__text');
  const supEl = $('#indexBtn sup'), logoSvg = $('.nav__logo svg'), logoWords = document.querySelectorAll('.nav__name, .nav__sub'), tools = document.querySelectorAll('.nav__tools .tool');
  gsap.set(tools, { scaleX: 0, transformOrigin: '100% 50%' });
  gsap.set(supEl, { autoAlpha: 0 });
  gsap.set(logoSvg, { scale: 0 });
  gsap.set(logoWords, { clipPath: 'inset(0 100% 0 0)' });
  gsap.set(textEl, { clipPath: 'inset(100% 0 0 0)' });
  gsap.set([hintLine, hintText], { autoAlpha: 0 });
  // FLIP: di quanto spostare (e scalare) un elemento perché combaci con un altro
  const flip = (from, to, anchor = 'lb') => {
    const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    if (anchor === 'c') return { x: b.left + b.width / 2 - (a.left + a.width / 2), y: b.top + b.height / 2 - (a.top + a.height / 2), s: b.height / a.height, sx: b.width / a.width };
    if (anchor === 'lm') return { x: b.left - a.left, y: b.top + b.height / 2 - (a.top + a.height / 2), s: b.height / a.height, sx: b.width / a.width };
    return { x: b.left - a.left, y: b.bottom - a.bottom, s: b.height / a.height, sx: b.width / a.width };
  };
  function finishIntro() {
    intro.on = false; intro.camZ = CAM_START; intro.fovKick = 0;
    gsap.set([logoWords, textEl], { clearProps: 'clipPath' });
    gsap.set(tools, { clearProps: 'transform' });
    html.classList.remove('is-intro');
    html.classList.add('is-ready');
    countEl.remove();
    if (lenis) lenis.start();
    ScrollTrigger.refresh();
    wake();
  }
  function enter() {
    intro.entering = true;
    setLamps(1e3, 0);
    const k = reducedMotion ? 0.35 : 1; // reduced motion: stessa sequenza, più corta e senza scatto della camera
    const tl = intro.tl = gsap.timeline({ onComplete: finishIntro });
    // anticipo: le lettere si accendono una alla volta, la camera arretra di un passo
    intro.lit.forEach((l, i) => tl.to(l, { keyframes: [{ v: 1, duration: 0.06 }, { v: 0.2, duration: 0.07 }, { v: 1, duration: 0.12 }], ease: 'none' }, (0.05 + i * 0.13) * k));
    if (reducedMotion) tl.set(intro, { camZ: CAM_START }, 0);
    else {
      tl.to(intro, { camZ: CAM_INTRO + 2.6, duration: 0.8, ease: 'power2.out' }, 0);
      tl.to(intro, { camZ: CAM_START - 0.9, duration: 1.1, ease: 'power4.inOut' }, 0.8);
      tl.to(intro, { keyframes: [{ fovKick: 12, duration: 0.55, ease: 'power2.in' }, { fovKick: 0, duration: 0.9, ease: 'power3.out' }] }, 0.8);
      tl.to(intro, { camZ: CAM_START, duration: 0.85, ease: 'power2.inOut' }, 1.9);
    }
    // percentuale → titolo: la maschera del 100 vola e si ridimensiona sulla prima riga; il numero sale, il titolo sale dallo stesso taglio
    const dm1 = flip(maskEl, titleLines[0].parentElement);
    tl.to(maskEl, { x: dm1.x, y: dm1.y, scale: dm1.s, transformOrigin: '0% 100%', duration: 0.8 * k, ease: 'power3.inOut' }, 0.35 * k);
    tl.to(numEl, { yPercent: -112, duration: 0.45 * k, ease: 'power3.in' }, 1.05 * k);
    tl.fromTo(titleLines, { yPercent: 112, opacity: 1 }, { yPercent: 0, duration: 0.85 * k, ease: 'power4.out', stagger: 0.1 * k }, 1.3 * k);
    // barra di caricamento → lineetta del suggerimento
    const db = flip(barEl, hintLine, 'lm');
    tl.to(barEl, { x: db.x, y: db.y, scaleX: db.sx, duration: 0.9 * k, ease: 'power3.inOut' }, 0.5 * k);
    tl.set(hintLine, { autoAlpha: 1 }, 1.4 * k).set(barEl, { autoAlpha: 0 }, 1.4 * k).add(() => hintEl.classList.add('is-pulling'), 1.4 * k);
    // riga di stato → suggerimento: scivola al suo posto e cambia parola da dietro una maschera
    const dl = flip(loadEl, hintText, 'lm');
    tl.to(loadEl, { x: dl.x + 0, y: dl.y, duration: 0.9 * k, ease: 'power3.inOut' }, 0.5 * k);
    tl.to(loadEl.querySelector('.intro__loadin'), { yPercent: -110, duration: 0.35 * k, ease: 'power3.in' }, 1.35 * k);
    tl.fromTo(hintText, { autoAlpha: 1, yPercent: 110 }, { yPercent: 0, duration: 0.5 * k, ease: 'power3.out' }, 1.6 * k);
    // il testo d'ingresso si srotola verso l'alto a partire dal suggerimento
    tl.fromTo(textEl, { clipPath: 'inset(100% 0 0 0)', y: 18 }, { clipPath: 'inset(0% 0 0 0)', y: 0, duration: 0.8 * k, ease: 'power3.out' }, 1.75 * k);
    // contatore delle opere caricate → "08" dell'Indice, che poi srotola il suo pulsante
    const dw = flip(loadWorksEl, supEl, 'c');
    tl.to(loadWorksEl, { x: dw.x, y: dw.y, scale: dw.s, duration: 0.95 * k, ease: 'power3.inOut' }, 0.45 * k);
    tl.set(supEl, { autoAlpha: 1 }, 1.4 * k).set(loadWorksEl, { autoAlpha: 0 }, 1.4 * k);
    tl.to(tools, { scaleX: 1, duration: 0.7 * k, ease: 'expo.out', stagger: 0.08 * k }, 1.4 * k);
    // punto di fuga del corridoio → logo (il logo è il corridoio visto di fronte)
    const lr = logoSvg.getBoundingClientRect();
    tl.fromTo(logoSvg, { x: window.innerWidth / 2 - (lr.left + lr.width / 2), y: window.innerHeight * 0.45 - (lr.top + lr.height / 2), scale: 0, rotate: -90 },
      { x: 0, y: 0, scale: 1, rotate: 0, duration: 1.1 * k, ease: 'power3.inOut' }, 0.9 * k);
    tl.to(logoWords, { clipPath: 'inset(0 0% 0 0)', duration: 0.6 * k, ease: 'power3.out', stagger: 0.08 * k }, 1.85 * k);
    if (intro.skip) tl.timeScale(4);
  }
  // l'apertura si può saltare: un clic, un tasto o la rotella la portano subito all'ingresso
  const skip = () => { if (!intro.on) return; intro.skip = true; intro.min = 0; if (intro.tl) intro.tl.timeScale(4); };
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((ev) => window.addEventListener(ev, skip, { passive: true }));

  // ----- resize -----
  let lastSize = '';
  const onResize = () => {
    const key = `${window.innerWidth}x${window.innerHeight}`;
    if (key === lastSize) return;
    lastSize = key;
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.fov = baseFov();
    camera.updateProjectionMatrix();
    fitCamera(); placeLetters();
    if (focus.m) { computeStage(focus.m); focus.cardW = card.offsetWidth; focus.cardH = card.offsetHeight; }
    wake();
  };
  window.addEventListener('resize', onResize);
  onResize();

  // ----- posa "viva" di un'opera: si stacca dal muro quando la camera si avvicina, si gira verso chi passa -----
  const lp = V(), lq = new THREE.Quaternion(), toCam = V(), fx = V(), fy = V(), qT = new THREE.Quaternion(), eul = new THREE.Euler();
  function livePose(m, camPos, dt) {
    const u = m.userData;
    const k = u.thumb ? 0 : smooth(17, 8, camPos.z - u.wz) * (reducedMotion ? 0.6 : 1);
    u.lift = damp(u.lift, u.hover, 7, dt);
    u.tx = damp(u.tx, u.hover ? -u.ttx * 0.16 : 0, 6, dt);
    u.ty = damp(u.ty, u.hover ? u.tty * 0.2 : 0, 6, dt);
    const lift = u.lift * (u.thumb ? 0.5 : 0.55) + k * 0.6;
    lp.copy(u.home).addScaledVector(u.normal, lift);
    lq.copy(u.homeQ);
    const turn = u.thumb ? 0 : k * 0.42 + u.lift * 0.12;
    if (turn > 0.001) {
      toCam.copy(camPos).sub(lp).normalize();
      fx.crossVectors(u.ay, toCam).normalize(); fy.crossVectors(toCam, fx).normalize();
      qA.setFromRotationMatrix(B.makeBasis(fx, fy, toCam));
      lq.slerp(qA, Math.min(0.75, turn));
    }
    if (Math.abs(u.tx) + Math.abs(u.ty) > 1e-4) lq.multiply(qT.setFromEuler(eul.set(u.tx, u.ty, 0)));
    u.liftNow = lift;
  }
  const shadowAt = (u, lift, fade) => {
    const sh = u.shadow;
    sh.visible = fade > 0.01;
    if (!sh.visible) return;
    const l = Math.min(lift, 1.2);
    sh.position.copy(u.home).addScaledVector(u.normal, -u.depth / 2 - 0.018).addScaledVector(u.ax, l * 0.14).addScaledVector(u.ay, -0.06 - l * 0.32);
    const sc = 1.1 + l * 0.3;
    sh.scale.set(u.wd * sc, u.ht * sc, 1);
    sh.material.opacity = (0.62 - l * 0.24) * fade;
  };

  // ----- ciclo di disegno: un solo ticker, smorzamenti con dt, render solo se qualcosa si muove -----
  const look = V(), camP = V(), tmp = V(), tmp2 = V(), qS = new THREE.Quaternion(), qU = new THREE.Quaternion(), proj = V();
  const sway = { yaw: 0, pitch: 0, x: 0 };
  const mobileK = isMobile ? 1.4 : 1;
  const bg = new THREE.Color(), fogC = new THREE.Color();
  let prevZ = CAM_INTRO, vel = 0, fovNow = 0, lastShatter = 0, active = true, lastWorks = -1;
  const lastCam = { p: V().set(1e9, 0, 0), q: new THREE.Quaternion(), fov: 0 };
  const domCache = new Map();
  const setStyle = (el, prop, v) => { const key = (el.id || el.className) + prop; if (domCache.get(key) !== v) { domCache.set(key, v); el.style[prop] = v; } };
  // compila in anticipo i programmi con e senza faro: aprire la prima scheda non fa scatti
  spot.visible = true; renderer.compile(scene, camera); spot.visible = false; renderer.compile(scene, camera);
  const clock = new THREE.Clock();
  const dbg = {}; // stato del render su richiesta, leggibile dai test

  gsap.ticker.add(() => {
    if (document.hidden) return;
    onResize(); // su alcuni telefoni la misura vera arriva dopo il primo frame, senza evento resize
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    moving = false;
    pointer.sx = damp(pointer.sx, pointer.x, 3.6, dt);
    pointer.sy = damp(pointer.sy, pointer.y, 3.6, dt);

    // apertura: il contatore segue il caricamento vero (con una durata minima) e accende le lastre del soffitto
    if (intro.on && !intro.entering) {
      const el = performance.now() - intro.t0;
      const target = el > 6000 ? 1 : Math.min(load.done / load.total, intro.min ? el / intro.min : 1);
      intro.shown = Math.min(target, intro.shown + (target - intro.shown) * Math.min(1, dt * 7) + dt * 0.08);
      numEl.textContent = String(Math.round(intro.shown * 100)).padStart(3, '0');
      barFill.style.transform = `scaleX(${intro.shown.toFixed(4)})`;
      if (load.works !== lastWorks) { lastWorks = load.works; loadWorksEl.textContent = pad(load.works); }
      setLamps(-12 + io3(intro.shown) * (CAM_INTRO + 20), t);
      if (intro.shown >= 0.999) { intro.shown = 1; numEl.textContent = '100'; barFill.style.transform = 'scaleX(1)'; loadWorksEl.textContent = '08'; enter(); }
    }

    // scroll → camera: bersaglio smorzato (niente scatti anche se lo scroll arriva a strappi)
    state.p = reducedMotion ? state.pT : damp(state.p, state.pT, isMobile ? 5 : 6.5, dt);
    const camZ = intro.on ? intro.camZ : zOf(state.p);
    state.camZ = camZ;

    // velocità: allarga appena il campo visivo e inclina il titolo
    const raw = (camZ - prevZ) / Math.max(dt, 0.008); prevZ = camZ;
    vel += (raw - vel) * Math.min(1, dt * 6);
    const speedK = reducedMotion || intro.on ? 0 : clamp((Math.abs(vel) - 4) / 30);
    state.speed = speedK;
    skewTitle(reducedMotion ? 0 : clamp(vel * 0.25, -9, 9));

    // opera corrente e sguardo che le si rivolge
    const zf = camZ - AHEAD;
    let idx = 0;
    for (let i = 1; i < WZ.length; i++) if (Math.abs(WZ[i] - zf) < Math.abs(WZ[idx] - zf)) idx = i;
    const inGallery = !intro.on && camZ < WZ[0] + AHEAD + 7 && camZ > WZ[WZ.length - 1] - 1.5;
    if (!focus.m) setCurrent(inGallery ? idx : -1);
    const near = inGallery ? Math.max(0, 1 - Math.pow(Math.abs(zf - WZ[idx]) / 5, 2)) : 0;
    const wl = WORKS[idx].wall;
    const side = wl === 'R' ? 1 : wl === 'L' ? -1 : 0;
    sway.yaw = damp(sway.yaw, near * -0.36 * side * mobileK, 2.2, dt);
    sway.pitch = damp(sway.pitch, near * (wl === 'C' ? 0.3 : wl === 'F' ? -0.32 : 0) * mobileK, 2.2, dt);
    sway.x = damp(sway.x, -side * near * 1.5, 2.2, dt); // si scosta verso la parete opposta per guardare l'opera più di fronte

    // frantumazione della parete
    const s = clamp((state.p - P_B) / (1 - P_B));
    state.shatter = s;
    if (Math.abs(s - lastShatter) > 1e-5) { lastShatter = s; updateWall(s); }

    // posa base della camera (scroll + sguardo + testa)
    const pWallK = clamp((state.camEnd + 8 - camZ) / 6);
    const still = reducedMotion ? 0 : 1;
    const px = pointer.sx * still, py = pointer.sy * still;
    const calm = (1 - 0.7 * pWallK) * (intro.on ? 0.35 : 1);
    P(camZ, sway.x + px * 0.45 * calm, EYE + py * 0.26 * calm, camP);
    camera.position.copy(camP);
    P(camZ - 8, sway.x * 0.35, EYE + 0.05, look);
    camera.up.copy(UP);
    camera.lookAt(look);
    camera.rotateY(sway.yaw - px * 0.26 * calm + head.yaw);
    camera.rotateX(sway.pitch + py * 0.16 * calm + head.pitch);
    baseP.copy(camera.position); baseQ.copy(camera.quaternion);

    // scheda aperta: tutto discende da un solo valore focus.t (0 = al muro, 1 = davanti alla camera)
    let D = 0;
    if (focus.m) {
      const m = focus.m, u = m.userData, ft = focus.t;
      const L = out3(smooth(0, 0.2, ft)), Fy = io3(clamp((ft - 0.1) / 0.66)), Sp = io3(clamp((ft - 0.06) / 0.8)), C = io3(clamp((ft - 0.03) / 0.85)), K = smooth(0.82, 1, ft);
      D = smooth(0, 0.6, ft);
      livePose(m, baseP, dt);
      // traiettoria: si stacca lungo la normale del muro, poi curva fino al punto di scena
      tmp.copy(lp).addScaledVector(u.normal, L * 0.9);
      tmp2.copy(tmp).addScaledVector(u.normal, 1.5).lerp(focus.S, 0.35).addScaledVector(UP, 0.5);
      const a = 1 - Fy;
      m.position.set(0, 0, 0).addScaledVector(tmp, a * a).addScaledVector(tmp2, 2 * a * Fy).addScaledVector(focus.S, Fy * Fy);
      // un giro completo su sé stessa: si vedono il fianco e il retro arancio
      qS.slerpQuaternions(lq, focus.workQ, Fy).multiply(qA.setFromAxisAngle(AX.set(0, 1, 0), reducedMotion ? 0 : Math.PI * 2 * Sp));
      // a scheda aperta: trascinamento con inerzia e calamita verso il fronte, più un'inclinazione che segue il puntatore
      if (!focus.drag) {
        focus.ry += focus.vy * dt;
        focus.vy *= Math.exp(-2.6 * dt);
        if (Math.abs(focus.vy) > 0.02) moving = true;
        if (Math.abs(focus.vy) < 0.8) focus.ry = damp(focus.ry, Math.round(focus.ry / (Math.PI * 2)) * Math.PI * 2, 2.4, dt);
        focus.rx = damp(focus.rx, 0, 3, dt);
      }
      focus.ty = damp(focus.ty, fine && !focus.drag ? pointer.sx * 0.22 : 0, 4, dt);
      focus.tx = damp(focus.tx, fine && !focus.drag ? -pointer.sy * 0.14 : 0, 4, dt);
      m.quaternion.copy(qS).multiply(qU.setFromEuler(eul.set((focus.rx + focus.tx) * K, (focus.ry + focus.ty) * K, 0)));
      shadowAt(u, u.liftNow + L, 1 - L);
      // camera: vola davanti all'opera con un piccolo arco
      camera.position.lerpVectors(baseP, focus.camPos, C).addScaledVector(UP, Math.sin(Math.PI * C) * 0.45);
      camera.quaternion.slerpQuaternions(baseQ, focus.camQ, C);
      // faro sull'opera
      spot.visible = D > 0.001; spot.intensity = D * 60;
      spot.position.copy(focus.camPos).addScaledVector(UP, 3).addScaledVector(sR, 1.6);
      spot.target.position.copy(m.position); spot.target.updateMatrixWorld();
      // la scheda resta legata all'opera: ne segue il bordo proiettato, con un filo che le unisce
      if (ft > 0.6) {
        camera.updateMatrixWorld();
        const pr = portrait();
        tmp.set(pr ? 0 : u.wd / 2 + 0.06, pr ? -u.ht / 2 - 0.06 : 0, 0).applyQuaternion(qS).add(m.position);
        proj.copy(tmp).project(camera);
        const ax = (proj.x * 0.5 + 0.5) * window.innerWidth, ay = (-proj.y * 0.5 + 0.5) * window.innerHeight;
        const vw = window.innerWidth, vh = window.innerHeight, padPx = Math.max(18, Math.min(40, vw * 0.03));
        let cx, cy;
        if (pr) { cx = padPx; cy = vh - focus.cardH - padPx - 6; }
        else {
          cx = clamp(ax + 64, padPx, vw - focus.cardW - padPx);
          cy = clamp(ay - focus.cardH * 0.36, padPx + 70, vh - focus.cardH - padPx);
        }
        setStyle(card, 'transform', `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`);
        const ex = cx + (pr ? 4 : -10), ey = cy + (pr ? -10 : 10);
        const len = Math.hypot(ex - ax, ey - ay), ang = Math.atan2(ey - ay, ex - ax);
        setStyle(link, 'transform', `translate3d(${ax.toFixed(1)}px, ${ay.toFixed(1)}px, 0) rotate(${ang.toFixed(4)}rad)`);
        setStyle(link, 'width', `${len.toFixed(1)}px`);
      }
      if (!focus.closing && ft > 0.78 && !focus.textOn) {
        focus.textOn = true;
        focus.textTl.timeScale(reducedMotion ? 6 : 1).play();
        $('#sheetClose').focus({ preventScroll: true });
      }
    } else spot.visible = false;

    // FOV: base + velocità + colpo dell'apertura
    const fov = baseFov() + speedK * 8 * (1 - D) + intro.fovKick;
    fovNow = damp(fovNow || fov, fov, 8, dt);
    if (Math.abs(camera.fov - fovNow) > 0.01) { camera.fov = fovNow; camera.updateProjectionMatrix(); }

    // luce e colori: sala scura fino al secondo portale, chiara dopo; oltre la parete tutto diventa segnale
    const autoLight = camZ < ROOM_Z + 1.5;
    const out = smooth(0.5, 0.92, s);
    setTheme(out > 0.5 ? true : autoLight !== state.flipped);
    const th = state.theme;
    const intrK = intro.on && !intro.entering ? 0.08 + 0.92 * Math.pow(intro.shown, 1.4) : 1;
    bg.copy(THEME.dark.bg).lerp(THEME.light.bg, th).lerp(sigCol, out);
    fogC.copy(bg).lerp(ink, D * 0.92);
    renderer.setClearColor(fogC, 1);
    scene.fog.color.copy(fogC);
    const fogNear = intro.on && !intro.entering ? 4 : 10, fogFar = intro.on && !intro.entering ? 16 + 50 * Math.pow(intro.shown, 0.8) : 66 - 24 * out;
    scene.fog.near = fogNear + ((focus.d + 1.2) - fogNear) * D;
    scene.fog.far = fogFar + ((focus.d + 9) - fogFar) * D;
    wallMat.color.copy(THEME.dark.wall).lerp(THEME.light.wall, th);
    ceilMat.color.copy(THEME.dark.ceil).lerp(THEME.light.ceil, th);
    floorMat.color.copy(THEME.dark.floor).lerp(THEME.light.floor, th);
    scene.environmentIntensity = (THEME.dark.env + (THEME.light.env - THEME.dark.env) * th) * intrK * (1 - 0.72 * D);
    sun.intensity = (0.9 + 0.5 * th) * intrK * (1 - 0.8 * D);
    lamp.intensity = (12 - 4 * th) * intrK * (1 - 0.6 * D);
    lampMat.color.setScalar(1 - 0.75 * D);
    for (const w of washes) {
      const dist = camera.position.z - w.z;
      w.mesh.material.opacity = (1 - th) * 0.55 * smooth(60, 22, dist) * smooth(-3, 2, dist) * (1 - D) * intrK;
    }

    // lettere: accese dall'apertura, si aprono come battenti quando la camera le raggiunge, seguono il puntatore
    letters.forEach((L, i) => {
      const dz = camera.position.z - L.hz;
      L.open = damp(L.open, smooth(10.5, 3, dz), 9, dt);
      const sgn = L.sgn;
      P(L.hz, L.hx + sgn * L.open * 3.2, -hh + 0.005, L.g.position);
      L.ry = damp(L.ry, (fine ? pointer.sx * 0.3 : 0) * (1 - L.open), 3 + i * 0.6, dt);
      L.rx = damp(L.rx, fine ? -pointer.sy * 0.08 * (1 - L.open) : 0, 3, dt);
      L.g.rotation.set(L.rx, L.ry + sgn * L.open * 1.15, 0);
      L.front.color.copy(THEME.dark.front).lerp(THEME.light.front, th);
      L.front.emissiveIntensity = intro.lit[i].v * (intro.on ? 0.5 : 0) + 0.03;
      L.sh.position.set(L.g.position.x, L.g.position.y + 0.004, L.hz);
      L.sh.material.opacity = 0.75 * intrK;
      const vis = dz > 0.4;
      L.g.visible = vis; L.sh.visible = vis;
    });

    // opere al loro posto
    for (const m of pickable) {
      const u = m.userData;
      if (u.detached || u.flying) continue;
      livePose(m, baseP, dt);
      m.position.copy(lp); m.quaternion.copy(lq);
      shadowAt(u, u.liftNow, intrK);
    }

    // testi fissi
    const pIntro = clamp((CAM_START - camZ) / 5);
    setStyle(introEl, 'opacity', (1 - pIntro).toFixed(3));
    setStyle(introEl, 'transform', `translate3d(0, ${(-pIntro * 40).toFixed(1)}px, 0)`);
    setStyle(introEl, 'visibility', pIntro >= 1 ? 'hidden' : 'visible');
    hudWork.classList.toggle('is-on', inGallery && !focus.m);
    const pWall = clamp((state.camEnd + 5 - camZ) / 4) * (1 - smooth(0, 0.12, s));
    setStyle(wall, 'opacity', (focus.m ? 0 : pWall).toFixed(3));
    setStyle(wall, 'visibility', pWall <= 0 ? 'hidden' : 'visible');

    // disegna solo se la camera si è mossa o qualcosa è ancora in movimento
    const camMoved = lastCam.p.distanceToSquared(camera.position) > 1e-10 || 1 - Math.abs(lastCam.q.dot(camera.quaternion)) > 1e-10 || lastCam.fov !== camera.fov;
    if (camMoved || moving || intro.on || (focus.tw && focus.tw.isActive())) need = Math.max(need, 2);
    dbg.cam = camMoved; dbg.moving = moving; dbg.need = need;
    if (need > 0 && active) {
      need--;
      lastCam.p.copy(camera.position); lastCam.q.copy(camera.quaternion); lastCam.fov = camera.fov;
      renderer.render(scene, camera);
    }
  });

  // spegne il render quando l'uscita copre tutto lo schermo
  ScrollTrigger.create({ trigger: '#uscita', start: 'top top', onToggle: (self) => { active = !self.isActive; wake(); } });

  window.__vano = { dbg, scene, state, works, thumbs, tiles, intro, head, focus, openWork, closeWork, goToWork, goTo, scrollForZ, camera, renderer };

  exitReveal();
  magnetic();
}
