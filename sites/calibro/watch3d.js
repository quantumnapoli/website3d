// CALIBRO — orologi meccanici 3D procedurali (Three.js, solo codice: niente GLB né foto).
// Ogni orologio è costruito pezzo per pezzo con le misure del modello (in centimetri: 1 unità = 10 mm):
//   cassa e lunetta   solidi di rotazione con profilo smussato (revolve), zigrinatura e tacche nel profilo
//   anse              profilo laterale estruso con bisello, barretta a molla tra le due anse
//   corona, pulsanti  solidi di rotazione sull'asse delle 3, zigrinati
//   quadrante         disco con texture disegnata su canvas (indici, scritte, contatori), soleil con anisotropia,
//                     guilloché e perlage come bump map, indici applicati in 3D con inserti luminescenti
//   lancette          sagome estruse con bisello, segnano l'ora vera (secondi a 8 battiti al secondo)
//   vetro zaffiro     cupola con trasmissione e indice di rifrazione 1,77
//   movimento         platina perlata, ponti a Côtes de Genève, ruote dentate, bilanciere che oscilla a 4 Hz,
//                     rubini, viti azzurrate, massa oscillante; si separa in esploso
//   cinturino         sezione arrotondata spazzata lungo l'anello del polso: pelle con cuciture, fori e fibbia,
//                     gomma, oppure bracciale a maglie istanziate
// Materiali MeshPhysicalMaterial, RoomEnvironment + PMREM con strisce di luce, ACES, ombre morbide e di contatto.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export { THREE };
const V3 = THREE.Vector3;
const TAU = Math.PI * 2;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const sstep = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

// ———————————————————————————— geometria: solido di rotazione con normali vere ————————————————————————————
/**
 * Solido di rotazione attorno all'asse Z (l'asse dell'orologio). profile = [[r, z, corner?], ...] percorso in senso
 * antiorario nel piano (r, z): parete esterna dal basso in alto, faccia sopra verso l'asse, e così via.
 * Gli spigoli (corner = true) hanno normali separate. mod(theta, r, z) → spostamento radiale (zigrinature, tacche).
 * planar = raggio della texture: UV planari (x, y) invece che (angolo, profilo).
 */
function revolve(profile, segs = 128, { mod = null, planar = 0, arc = TAU, a0 = 0 } = {}) {
  // anelli: ogni punto del profilo, doppio sugli spigoli
  const rings = [];
  let len = 0;
  for (let i = 0; i < profile.length; i++) {
    const [r, z, corner] = profile[i];
    if (i > 0) len += Math.hypot(r - profile[i - 1][0], z - profile[i - 1][1]);
    const prev = profile[Math.max(0, i - 1)], next = profile[Math.min(profile.length - 1, i + 1)];
    const dIn = [r - prev[0], z - prev[1]], dOut = [next[0] - r, next[1] - z];
    const nrm = (d) => { const l = Math.hypot(d[0], d[1]) || 1; return [d[1] / l, -d[0] / l]; };
    if (corner && i > 0 && i < profile.length - 1) {
      rings.push({ r, z, n: nrm(dIn), s: len }, { r, z, n: nrm(dOut), s: len });
    } else {
      const a = (i === 0) ? dOut : (i === profile.length - 1) ? dIn : [dIn[0] + dOut[0], dIn[1] + dOut[1]];
      rings.push({ r, z, n: nrm(a), s: len });
    }
  }
  const cols = segs + 1, pos = [], nor = [], uv = [], idx = [];
  const P = (th, ring) => {
    const dr = mod ? mod(th, ring.r, ring.z) : 0;
    const rr = Math.max(0, ring.r + dr);
    return [rr * Math.cos(th), rr * Math.sin(th), ring.z];
  };
  const e = 1e-3;
  for (let i = 0; i < rings.length; i++) {
    const g = rings[i];
    for (let j = 0; j < cols; j++) {
      const th = a0 + (j / segs) * arc;
      const p = P(th, g);
      pos.push(...p);
      let n;
      if (mod) {
        // normale numerica: derivata lungo l'angolo × derivata lungo il profilo (direzione della tangente 2D)
        const pa = P(th + e, g), pb = P(th - e, g);
        const t1 = [pa[0] - pb[0], pa[1] - pb[1], pa[2] - pb[2]];
        const td = [-g.n[1], g.n[0]];  // tangente del profilo (r, z)
        const g2 = { r: g.r + td[0] * e, z: g.z + td[1] * e }, g3 = { r: g.r - td[0] * e, z: g.z - td[1] * e };
        const q1 = P(th, g2), q2 = P(th, g3);
        const t2 = [q1[0] - q2[0], q1[1] - q2[1], q1[2] - q2[2]];
        n = [t1[1] * t2[2] - t1[2] * t2[1], t1[2] * t2[0] - t1[0] * t2[2], t1[0] * t2[1] - t1[1] * t2[0]];
        const l = Math.hypot(...n) || 1; n = n.map((v) => v / l);
        const ref = [g.n[0] * Math.cos(th), g.n[0] * Math.sin(th), g.n[1]];
        if (n[0] * ref[0] + n[1] * ref[1] + n[2] * ref[2] < 0) n = n.map((v) => -v);
      } else n = [g.n[0] * Math.cos(th), g.n[0] * Math.sin(th), g.n[1]];
      nor.push(...n);
      if (planar) uv.push(p[0] / (2 * planar) + 0.5, p[1] / (2 * planar) + 0.5);
      else uv.push(j / segs, g.s / (len || 1));
    }
  }
  for (let i = 0; i < rings.length - 1; i++) {
    if (rings[i].r === rings[i + 1].r && rings[i].z === rings[i + 1].z) continue; // doppio di uno spigolo
    for (let j = 0; j < segs; j++) {
      const a = i * cols + j, b = a + 1, c = a + cols, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/** Disco piatto (faccia verso +Z) con UV planari sul raggio R; hole = raggio interno. */
function disc(R, z, segs = 128, hole = 0, uvR = R) {
  const g = hole > 0 ? new THREE.RingGeometry(hole, R, segs, 1) : new THREE.CircleGeometry(R, segs);
  g.translate(0, 0, z);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (2 * uvR) + 0.5, p.getY(i) / (2 * uvR) + 0.5);
  return g;
}

/** Normali lisce lungo le cuciture (vertici doppi nello stesso punto). */
function smoothNormals(g) {
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, acc = new Map(), keys = new Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const k = `${Math.round(p.getX(i) * 1e4)}|${Math.round(p.getY(i) * 1e4)}|${Math.round(p.getZ(i) * 1e4)}`;
    keys[i] = k;
    const a = acc.get(k);
    if (a) { a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); } else acc.set(k, [n.getX(i), n.getY(i), n.getZ(i)]);
  }
  for (let i = 0; i < p.count; i++) { const a = acc.get(keys[i]), l = Math.hypot(a[0], a[1], a[2]) || 1; n.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); }
  n.needsUpdate = true;
  return g;
}

/** Estrusione di una sagoma 2D (piano XY) verso +Z con bisello; z0 = quota della base. */
function extrude(shape, depth, bevel, z0 = 0, curve = 24) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(1e-4, depth - 2 * bevel), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: curve });
  g.translate(0, 0, z0 + bevel);
  return g;
}

function circlePath(r, x = 0, y = 0, cw = false) {
  const p = new THREE.Path();
  p.absarc(x, y, r, 0, TAU, cw);
  return p;
}

/** Ruota dentata: sagoma con n denti, mozzo e razze (holes). */
function gearShape(r, n, { tooth = 0.06, spokes = 4, hub = 0.18, rim = 0.12, escape = false } = {}) {
  const s = new THREE.Shape();
  const N = n * 4;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * TAU, k = i % 4;
    let rr;
    if (escape) rr = r - tooth + tooth * ((i % 4) / 3);            // denti a uncino della ruota di scappamento
    else rr = (k === 1 || k === 2) ? r : r - tooth;
    const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
    if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
  }
  if (spokes > 0 && r > 0.15) {
    const ri = r - tooth - r * rim, rh = r * hub;
    for (let k = 0; k < spokes; k++) {
      const a0 = (k / spokes) * TAU + 0.18 * TAU / spokes, a1 = ((k + 1) / spokes) * TAU - 0.18 * TAU / spokes;
      const h = new THREE.Path();
      h.absarc(0, 0, ri, a0, a1, false);
      h.absarc(0, 0, rh, a1, a0, true);
      s.holes.push(h);
    }
  }
  return s;
}

// ———————————————————————————— texture disegnate su canvas ————————————————————————————
function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function tex(c, { srgb = true, repeat = false, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.anisotropy = aniso;
  return t;
}
function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

/** Mappa di anisotropia: direzione radiale (soleil) o circolare (spazzolatura concentrica). */
function anisoMap(size, mode = 'radial') {
  const c = canvas(size), g = c.getContext('2d'), im = g.createImageData(size, size), d = im.data;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let dx = x - size / 2 + 0.5, dy = -(y - size / 2 + 0.5);
    const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    if (mode === 'circular') { const t = dx; dx = -dy; dy = t; }
    const i = (y * size + x) * 4;
    d[i] = (dx * 0.5 + 0.5) * 255; d[i + 1] = (dy * 0.5 + 0.5) * 255; d[i + 2] = 255; d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  return tex(c, { srgb: false, aniso: 4 });
}

/** Rilievo del quadrante: guilloché a clou de Paris, onde, azzurrato dei contatori. Bianco = alto. */
function bumpDial(size, kind) {
  const c = canvas(size), g = c.getContext('2d'), im = g.createImageData(size, size), d = im.data;
  const cell = size / 46;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let h = 0.5;
    const cx = x - size / 2, cy = y - size / 2, r = Math.hypot(cx, cy) / (size / 2);
    if (kind === 'clous') {
      // piramidi ruotate di 45°
      const u = (cx + cy) / cell / Math.SQRT2, v = (cx - cy) / cell / Math.SQRT2;
      const fu = u - Math.floor(u) - 0.5, fv = v - Math.floor(v) - 0.5;
      h = 1 - Math.max(Math.abs(fu), Math.abs(fv)) * 2;
      if (r > 0.86) h = 0.5;
    } else if (kind === 'waves') {
      const a = Math.atan2(cy, cx);
      h = 0.5 + 0.5 * Math.sin(r * 160 + Math.sin(a * 12) * 1.4);
      if (r > 0.86) h = 0.5;
    } else if (kind === 'grain') {
      h = 0.5 + (hash(x * 1.3 + y * 7.7) - 0.5) * 0.4;
    }
    const i = (y * size + x) * 4, v8 = Math.max(0, Math.min(255, h * 255));
    d[i] = d[i + 1] = d[i + 2] = v8; d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  return tex(c, { srgb: false, aniso: 4 });
}

/** Perlage (platina) e Côtes de Genève (ponti): rilievo e un filo di colore. */
function finishTex(size, kind) {
  const c = canvas(size), g = c.getContext('2d');
  g.fillStyle = '#808080'; g.fillRect(0, 0, size, size);
  if (kind === 'perlage') {
    const step = size / 26;
    for (let row = 0; row < 30; row++) for (let col = 0; col < 30; col++) {
      const x = col * step + (row % 2) * step / 2, y = row * step * 0.86;
      const gr = g.createRadialGradient(x, y, 0, x, y, step * 0.75);
      gr.addColorStop(0, '#6a6a6a'); gr.addColorStop(0.55, '#a8a8a8'); gr.addColorStop(0.8, '#7a7a7a'); gr.addColorStop(1, 'rgba(128,128,128,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, step * 0.75, 0, TAU); g.fill();
    }
  } else {
    // strisce diagonali a sezione curva
    g.save(); g.translate(size / 2, size / 2); g.rotate(-0.5);
    const w = size / 9;
    for (let k = -12; k < 12; k++) {
      const gr = g.createLinearGradient(k * w, 0, (k + 1) * w, 0);
      gr.addColorStop(0, '#5a5a5a'); gr.addColorStop(0.5, '#c8c8c8'); gr.addColorStop(1, '#5a5a5a');
      g.fillStyle = gr; g.fillRect(k * w, -size, w, size * 2);
    }
    g.restore();
  }
  return tex(c, { srgb: false, repeat: true, aniso: 4 });
}

/** Grana della pelle (bump, ripetibile) e righe della gomma. */
function strapBump(kind) {
  const S = 256, c = canvas(S), g = c.getContext('2d');
  g.fillStyle = '#808080'; g.fillRect(0, 0, S, S);
  if (kind === 'leather' || kind === 'croc') {
    for (let i = 0; i < 2600; i++) {
      const x = hash(i) * S, y = hash(i + 0.5) * S, r = 1 + hash(i + 0.3) * 3.2;
      g.fillStyle = `rgba(${hash(i + 0.7) > 0.5 ? '40,40,40' : '210,210,210'},${0.12 + hash(i + 0.9) * 0.2})`;
      for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { g.beginPath(); g.arc(x + ox, y + oy, r, 0, TAU); g.fill(); }
    }
    if (kind === 'croc') {
      // squame: rettangoli arrotondati in file
      g.strokeStyle = 'rgba(30,30,30,0.85)'; g.lineWidth = 3;
      for (let row = 0; row < 6; row++) for (let col = 0; col < 3; col++) {
        const w = S / 3, h = S / 6, x = col * w + (row % 2) * w * 0.5, y = row * h;
        for (const ox of [-S, 0]) { g.beginPath(); g.roundRect(x + ox + 3, y + 3, w - 6, h - 6, 10); g.stroke(); }
      }
    }
  } else {
    for (let y = 0; y < S; y += 16) { g.fillStyle = '#3a3a3a'; g.fillRect(0, y, S, 5); }
  }
  return tex(c, { srgb: false, repeat: true, aniso: 4 });
}

/** Alone morbido per l'ombra di contatto. */
function blobTex() {
  const c = canvas(128), g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return tex(c, { srgb: false });
}

// ———————————————————————————— materiali ————————————————————————————
const ANISO = {};
function M(o) { return new THREE.MeshPhysicalMaterial(o); }
export function metal(kind, { brushed = false } = {}) {
  const C = { steel: '#d4d7dc', gold: '#f2c98a', rose: '#efb497', ti: '#a9adb3', black: '#2a2a2d', rhodium: '#e2e4e8', gilt: '#dcb874', blue: '#2b4fb8' }[kind] || kind;
  const m = M({ color: C, metalness: 1, roughness: brushed ? 0.3 : 0.11, envMapIntensity: 1.25 });
  if (kind === 'black') { m.metalness = 0.6; m.roughness = brushed ? 0.42 : 0.22; }
  if (kind === 'blue') { m.roughness = 0.28; }
  if (brushed) {
    if (!ANISO.circ) ANISO.circ = anisoMap(256, 'circular');
    m.anisotropy = 0.75;
  }
  return m;
}

// ———————————————————————————— lancette ————————————————————————————
/** Sagome delle lancette: puntano verso +Y, perno nell'origine. L = lunghezza, w = larghezza. */
function handShape(style, L, w) {
  const s = new THREE.Shape(), lume = new THREE.Shape();
  if (style === 'sword') {
    s.moveTo(-w * 0.22, -L * 0.14); s.lineTo(-w * 0.5, L * 0.12); s.lineTo(-w * 0.44, L * 0.78); s.lineTo(0, L); s.lineTo(w * 0.44, L * 0.78); s.lineTo(w * 0.5, L * 0.12); s.lineTo(w * 0.22, -L * 0.14); s.closePath();
    s.holes.push(circlePath(w * 0.16, 0, 0));
    lume.moveTo(-w * 0.3, L * 0.18); lume.lineTo(-w * 0.27, L * 0.76); lume.lineTo(0, L * 0.93); lume.lineTo(w * 0.27, L * 0.76); lume.lineTo(w * 0.3, L * 0.18); lume.closePath();
  } else if (style === 'dauphine') {
    s.moveTo(0, -L * 0.1); s.lineTo(-w * 0.5, L * 0.16); s.lineTo(0, L); s.lineTo(w * 0.5, L * 0.16); s.closePath();
    return { s, lume: null, ridge: true };
  } else if (style === 'baton') {
    s.moveTo(-w * 0.5, -L * 0.12); s.lineTo(-w * 0.5, L * 0.96); s.quadraticCurveTo(0, L * 1.04, w * 0.5, L * 0.96); s.lineTo(w * 0.5, -L * 0.12); s.closePath();
    lume.moveTo(-w * 0.28, L * 0.25); lume.lineTo(-w * 0.28, L * 0.92); lume.lineTo(w * 0.28, L * 0.92); lume.lineTo(w * 0.28, L * 0.25); lume.closePath();
  } else if (style === 'pilot') {
    // spada larga con coda: numeri grandi, lancette grandi
    s.moveTo(-w * 0.18, -L * 0.2); s.lineTo(-w * 0.5, L * 0.3); s.lineTo(-w * 0.34, L * 0.86); s.lineTo(0, L); s.lineTo(w * 0.34, L * 0.86); s.lineTo(w * 0.5, L * 0.3); s.lineTo(w * 0.18, -L * 0.2); s.closePath();
    lume.moveTo(-w * 0.32, L * 0.33); lume.lineTo(-w * 0.2, L * 0.82); lume.lineTo(0, L * 0.92); lume.lineTo(w * 0.2, L * 0.82); lume.lineTo(w * 0.32, L * 0.33); lume.closePath();
  } else if (style === 'skeleton') {
    s.moveTo(-w * 0.5, -L * 0.1); s.lineTo(-w * 0.5, L * 0.86); s.lineTo(0, L); s.lineTo(w * 0.5, L * 0.86); s.lineTo(w * 0.5, -L * 0.1); s.closePath();
    const h = new THREE.Path();
    h.moveTo(-w * 0.26, L * 0.12); h.lineTo(w * 0.26, L * 0.12); h.lineTo(w * 0.26, L * 0.8); h.lineTo(0, L * 0.9); h.lineTo(-w * 0.26, L * 0.8); h.closePath();
    s.holes.push(h);
    return { s, lume: null };
  } else if (style === 'needle') {
    // lancetta dei secondi: ago con contrappeso
    s.moveTo(-w * 0.5, -L * 0.24); s.lineTo(-w * 0.32, L); s.lineTo(w * 0.32, L); s.lineTo(w * 0.5, -L * 0.24); s.closePath();
    const tail = new THREE.Shape(); tail.absarc(0, -L * 0.2, w * 2.6, 0, TAU, false);
    return { s, lume: null, extra: tail };
  } else if (style === 'lollipop') {
    s.moveTo(-w * 0.5, -L * 0.26); s.lineTo(-w * 0.3, L); s.lineTo(w * 0.3, L); s.lineTo(w * 0.5, -L * 0.26); s.closePath();
    const dot = new THREE.Shape(); dot.absarc(0, L * 0.72, w * 2.4, 0, TAU, false);
    const lumeDot = new THREE.Shape(); lumeDot.absarc(0, L * 0.72, w * 1.7, 0, TAU, false);
    return { s, lume: lumeDot, extra: dot };
  } else if (style === 'arrow') {
    // GMT: asta sottile con freccia
    s.moveTo(-w * 0.18, -L * 0.16); s.lineTo(-w * 0.18, L * 0.8); s.lineTo(-w * 0.75, L * 0.8); s.lineTo(0, L); s.lineTo(w * 0.75, L * 0.8); s.lineTo(w * 0.18, L * 0.8); s.lineTo(w * 0.18, -L * 0.16); s.closePath();
    return { s, lume: null };
  }
  return { s, lume };
}

function makeHand(style, L, w, mat, lumeMat, z, th = 0.014) {
  const grp = new THREE.Group();
  const { s, lume, extra, ridge } = handShape(style, L, w);
  const bev = Math.min(w * 0.12, 0.006);
  let geo = extrude(s, th, bev, 0, 6);
  if (ridge) {
    // dauphine: spigolo centrale, le due falde scendono verso i bordi
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { if (p.getZ(i) > th * 0.5) { const x = Math.abs(p.getX(i)); p.setZ(i, p.getZ(i) + th * 0.9 * (1 - Math.min(1, x / (w * 0.5)))); } }
    geo.computeVertexNormals();
  }
  const parts = [geo];
  if (extra) parts.push(extrude(extra, th, bev, 0, 16));
  const m = new THREE.Mesh(parts.length > 1 ? mergeGeometries(parts.map((g) => g.toNonIndexed ? (g.index ? g.toNonIndexed() : g) : g)) : geo, mat);
  m.castShadow = true;
  grp.add(m);
  if (lume && lumeMat) {
    const lm = new THREE.Mesh(extrude(lume, 0.006, 0.002, th - 0.002, 8), lumeMat);
    grp.add(lm);
  }
  grp.position.z = z;
  return grp;
}

// ———————————————————————————— lettere 3D estruse ————————————————————————————
/** Sagome di una lettera dal JSON dei glifi (m, l, q, c, z). Ritorna { shapes, adv }. */
export function glyphShapes(G, ch) {
  const gl = G.g[ch];
  if (!gl) return { shapes: [], adv: 300 };
  const paths = [];
  let cur = null;
  for (const c of gl.p) {
    if (c[0] === 'm') { cur = new THREE.Path(); cur.moveTo(c[1], c[2]); paths.push(cur); }
    else if (c[0] === 'l') cur.lineTo(c[1], c[2]);
    else if (c[0] === 'q') cur.quadraticCurveTo(c[1], c[2], c[3], c[4]);
    else if (c[0] === 'c') cur.bezierCurveTo(c[1], c[2], c[3], c[4], c[5], c[6]);
  }
  // contorni esterni (orari nei font TrueType) e buchi
  const items = paths.map((p) => { const pts = p.getPoints(6); return { p, pts, cw: THREE.ShapeUtils.isClockWise(pts), area: Math.abs(THREE.ShapeUtils.area(pts)) }; });
  const outers = items.filter((i) => i.cw).sort((a, b) => b.area - a.area);
  const holes = items.filter((i) => !i.cw);
  const inside = (pt, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if (((a.y > pt.y) !== (b.y > pt.y)) && (pt.x < (b.x - a.x) * (pt.y - a.y) / (b.y - a.y) + a.x)) c = !c; } return c; };
  const shapes = outers.map((o) => { const s = new THREE.Shape(); s.curves = o.p.curves; s.currentPoint = o.p.currentPoint; return { s, o }; });
  for (const h of holes) {
    const host = shapes.find(({ o }) => inside(h.pts[0], o.pts));
    if (host) host.s.holes.push(h.p);
  }
  return { shapes: shapes.map((x) => x.s), adv: gl.a };
}

const LETTER_CACHE = new Map();
/** Geometria di una lettera estrusa, altezza delle maiuscole = 1. Cache per carattere. */
export function letterGeometry(G, ch, depth = 0.2) {
  const key = ch + depth;
  if (LETTER_CACHE.has(key)) return LETTER_CACHE.get(key);
  const { shapes, adv } = glyphShapes(G, ch);
  const k = 1 / G.cap;
  const g = new THREE.ExtrudeGeometry(shapes, { depth: depth / k - 24, bevelEnabled: true, bevelThickness: 12, bevelSize: 9, bevelSegments: 3, curveSegments: 10 });
  g.scale(k, k, k);
  g.computeBoundingBox();
  const bb = g.boundingBox;
  const cx = (bb.min.x + bb.max.x) / 2;
  g.translate(-cx, 0, -depth / 2);
  const out = { geo: g, adv: adv * k, w: bb.max.x - bb.min.x };
  LETTER_CACHE.set(key, out);
  return out;
}

// ———————————————————————————— scena ————————————————————————————
/** Ambiente da studio scuro con softbox e strisce luminose: i riflessi lunghi sui bisellati danno il contrasto del metallo. */
function studioEnv(renderer) {
  // la stanza di RoomEnvironment, scurita (pareti e mobili al 22%), più i nostri pannelli luminosi
  const env = new RoomEnvironment();
  env.traverse((o) => { if (o.isMesh && o.material && o.material.isMeshStandardMaterial) { o.material = o.material.clone(); o.material.color.multiplyScalar(0.22); } });
  const panel = (w, h, pos, i, col = [1, 1, 1]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col[0] * i, col[1] * i, col[2] * i), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 2, 0); env.add(m);
  };
  panel(12, 7, [-9, 11, 9], 5.5);                 // softbox chiave in alto a sinistra
  panel(1.6, 16, [-15, 5, -3], 7);                // striscia lunga a sinistra
  panel(1.6, 16, [15, 5, 5], 5.5);                // striscia lunga a destra
  panel(10, 10, [0, 17, 0], 2.2);                 // cielo
  panel(16, 2, [0, 7, -18], 4, [1, 0.96, 0.9]);   // controluce caldo
  panel(14, 6, [4, -5, 12], 0.9);                 // rimbalzo dal piano
  const pm = new THREE.PMREMGenerator(renderer);
  const t = pm.fromScene(env, 0.03).texture;
  pm.dispose();
  return t;
}

export function createStage(canvasEl, { mobile = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas: canvasEl, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  scene.environment = studioEnv(renderer);
  scene.environmentIntensity = 1.0;
  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.castShadow = true;
  key.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  key.shadow.radius = 5;
  key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02;
  const fill = new THREE.DirectionalLight(0xfff1e6, 0.6);
  scene.add(key, key.target, fill, fill.target);
  const camera = new THREE.PerspectiveCamera(24, 1, 0.5, 400);
  const st = { renderer, scene, camera, key, fill, W: 1, H: 1, mobile };
  st.resize = () => {
    const w = canvasEl.clientWidth || innerWidth, h = canvasEl.clientHeight || innerHeight;
    if (w === st.W && h === st.H) return false;
    st.W = w; st.H = h;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    return true;
  };
  /** Camera in orbita attorno a target: az, el in radianti, dist; (cx, cy) = dove cade il target sullo schermo. */
  st.cam = ({ az = 0, el = 0.2, dist = 30, target, cx = st.W / 2, cy = st.H / 2, fov = 24 }) => {
    camera.fov = fov;
    const ce = Math.cos(el);
    camera.position.set(target.x + dist * Math.sin(az) * ce, target.y + dist * Math.sin(el), target.z + dist * Math.cos(az) * ce);
    camera.lookAt(target);
    camera.setViewOffset(st.W, st.H, st.W / 2 - cx, st.H / 2 - cy, st.W, st.H);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  };
  /** Luce chiave e ombra centrate sul punto c, raggio r. */
  st.light = (c, r = 12) => {
    key.target.position.copy(c);
    key.position.copy(c).add(new V3(-0.55, 1.0, 0.75).normalize().multiplyScalar(r * 3));
    const sc = key.shadow.camera;
    sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.near = r * 0.5; sc.far = r * 6;
    sc.updateProjectionMatrix();
    fill.target.position.copy(c);
    fill.position.copy(c).add(new V3(0.8, 0.3, -0.6).multiplyScalar(r * 3));
  };
  st.project = (v, out = {}) => {
    const p = v.clone().project(camera);
    out.x = (p.x * 0.5 + 0.5) * st.W; out.y = (-p.y * 0.5 + 0.5) * st.H; out.z = p.z;
    return out;
  };
  st.render = () => renderer.render(scene, camera);
  st.resize();
  return st;
}

/** Pavimento: rosa di indici orari disegnata (solo linee, il colore pieno è la pagina), ombra vera e di contatto. */
export function makeFloor(mobile) {
  const grp = new THREE.Group();
  const S = mobile ? 1024 : 2048, c = canvas(S), g = c.getContext('2d');
  const draw = (hour) => {
    g.clearRect(0, 0, S, S);
    g.save(); g.translate(S / 2, S / 2);
    const R = S * 0.48;
    g.strokeStyle = '#fff'; g.fillStyle = '#fff';
    // cerchi
    g.lineWidth = S * 0.0016; g.globalAlpha = 0.55;
    for (const k of [1, 0.74, 0.38]) { g.beginPath(); g.arc(0, 0, R * k, 0, TAU); g.stroke(); }
    // 60 tacche dei minuti e 12 indici
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * TAU, big = i % 5 === 0;
      g.globalAlpha = big ? 0.8 : 0.45; g.lineWidth = big ? S * 0.004 : S * 0.0018;
      g.beginPath(); g.moveTo(Math.sin(a) * R * (big ? 0.88 : 0.94), -Math.cos(a) * R * (big ? 0.88 : 0.94)); g.lineTo(Math.sin(a) * R, -Math.cos(a) * R); g.stroke();
    }
    // stella: dodici raggi a losanga, quello dell'ora corrente pieno
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU, L = i % 3 === 0 ? 0.72 : 0.5, wdt = i % 3 === 0 ? 0.055 : 0.035;
      g.save(); g.rotate(a);
      g.beginPath(); g.moveTo(0, -R * L); g.lineTo(R * wdt, -R * 0.12); g.lineTo(0, 0); g.lineTo(-R * wdt, -R * 0.12); g.closePath();
      g.globalAlpha = i === hour ? 0.75 : 0.18; g.fill();
      g.globalAlpha = 0.6; g.lineWidth = S * 0.0014; g.stroke();
      g.restore();
    }
    g.restore();
    t.needsUpdate = true;
  };
  const t = tex(c, { srgb: true, aniso: 8 });
  const rose = new THREE.Mesh(new THREE.PlaneGeometry(22, 22), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false }));
  rose.rotation.x = -Math.PI / 2; rose.position.y = 0.002; rose.renderOrder = -2;
  const shadowM = new THREE.ShadowMaterial({ color: '#000', opacity: 0.32, depthWrite: false });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), shadowM);
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.004; shadow.receiveShadow = true; shadow.renderOrder = -1;
  const blobM = new THREE.MeshBasicMaterial({ map: blobTex(), color: '#000', transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false });
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), blobM);
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.006; blob.renderOrder = -1;
  grp.add(rose, shadow, blob);
  let lastHour = -1;
  return {
    grp, rose, shadow, blob,
    setHour(h) { if (h !== lastHour) { lastHour = h; draw(h); } },
    setColors(line, shade) { rose.material.color.set(line); shadowM.color.set(shade); blobM.color.set(shade); },
    setOpacity(k) { rose.material.opacity = 0.5 * k; shadowM.opacity = 0.32 * k; blobM.opacity = 0.45 * k; grp.visible = k > 0.01; },
  };
}

/** Archi di lancetta che girano attorno all'orologio (passano davanti e dietro): scie sottili con la coda sfumata. */
export function makeArcs(n = 7) {
  const grp = new THREE.Group();
  const c = canvas(256, 4), g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 256, 0);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.75, 'rgba(255,255,255,0.7)'); gr.addColorStop(0.97, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 4);
  const alpha = tex(c, { srgb: false });
  const mat = new THREE.MeshBasicMaterial({ color: '#fff', alphaMap: alpha, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const items = [];
  for (let i = 0; i < n; i++) {
    const r = 3.6 + i * 0.85 + hash(i) * 0.6, arc = 0.9 + hash(i + 3) * 1.3;
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.012 + hash(i + 5) * 0.01, 4, 160, arc), mat);
    const pivot = new THREE.Group();
    pivot.rotation.set((hash(i + 9) - 0.5) * 1.3, (hash(i + 11) - 0.5) * 1.0, hash(i + 13) * TAU);
    pivot.add(m);
    // puntino luminoso in testa alla scia
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.9, toneMapped: false }));
    dot.position.set(Math.cos(arc) * r, Math.sin(arc) * r, 0);
    m.add(dot);
    grp.add(pivot);
    items.push({ m, pivot, dot, speed: (0.25 + hash(i + 17) * 0.45) * (i % 2 ? -1 : 1), arc });
  }
  return {
    grp, mat,
    update(t) { for (const it of items) it.m.rotation.z = t * it.speed; },
    setColor(col) { mat.color.set(col); for (const it of items) it.dot.material.color.set(col); },
    setOpacity(k) { mat.opacity = 0.8 * k; for (const it of items) it.dot.material.opacity = 0.9 * k; grp.visible = k > 0.01; },
  };
}

// ———————————————————————————— disegni su canvas: quadrante, lunetta, rehaut, fondello ————————————————————————————
const FONT = "'Schibsted Grotesk', 'Helvetica Neue', Arial, sans-serif";
const ROMAN = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
/** Testo lungo una circonferenza (centrato sull'angolo a, da ore 12 in senso orario). outward: base verso il centro. */
function arcText(g, text, r, a, size, { weight = 600, spacing = 0.12, inward = false } = {}) {
  g.save();
  // il canvas lavora in unità di quadrante (corpi < 1px): misuro a 100px e scalo, altrimenti le larghezze
  // arrotondate superano il giro e l'arco esce con le lettere in ordine inverso
  const K = 100 / size;
  g.font = `${weight} 100px ${FONT}`;
  const chars = [...text], widths = chars.map((c) => g.measureText(c).width / K + size * spacing);
  const total = widths.reduce((s, w) => s + w, 0);
  let ang = a - (inward ? -1 : 1) * total / r / 2;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  chars.forEach((c, i) => {
    const da = widths[i] / r;
    ang += (inward ? -1 : 1) * da / 2;
    g.save(); g.rotate(ang); g.translate(0, inward ? r : -r); if (inward) g.rotate(Math.PI);
    g.scale(1 / K, 1 / K); g.fillText(c, 0, 0); g.restore();
    ang += (inward ? -1 : 1) * da / 2;
  });
  g.restore();
}
function ticks(g, n, r0, r1, w, every = 0, r0b = r0, wb = w, skip = null) {
  for (let i = 0; i < n; i++) {
    if (skip && skip(i)) continue;
    const big = every && i % every === 0, a = (i / n) * TAU;
    g.lineWidth = big ? wb : w;
    g.beginPath(); g.moveTo(Math.sin(a) * (big ? r0b : r0), -Math.cos(a) * (big ? r0b : r0)); g.lineTo(Math.sin(a) * r1, -Math.cos(a) * r1); g.stroke();
  }
}

/** Quadrante: canvas S×S che copre [-Rd, Rd]. */
function paintDial(spec, sw, S) {
  const c = canvas(S), g = c.getContext('2d'), k = S / 2, Rd = 1;  // coordinate normalizzate: raggio = 1
  g.save(); g.translate(k, k); g.scale(k, k);
  const st = spec.dial.style;
  if (st === 'skeleton') {
    g.clearRect(-1, -1, 2, 2);
    // anello dei minuti, pieno, con numeri romani; il centro è vuoto (si vede il movimento)
    g.fillStyle = sw.base; g.beginPath(); g.arc(0, 0, 1.0, 0, TAU); g.arc(0, 0, 0.7, 0, TAU, true); g.fill();
    g.strokeStyle = sw.ink; g.fillStyle = sw.ink;
    ticks(g, 60, 0.9, 0.97, 0.008, 5, 0.86, 0.018);
    g.lineWidth = 0.008; g.beginPath(); g.arc(0, 0, 0.72, 0, TAU); g.stroke();
    g.font = `500 0.1px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.save(); g.rotate(a); g.translate(0, -0.79); g.fillText(ROMAN[i], 0, 0); g.restore(); }
    arcText(g, 'CALIBRO', 0.62, 0, 0.055, { weight: 700, spacing: 0.4 });
    g.restore();
    return c;
  }
  // fondo con una leggera vignettatura (il soleil vero lo fa il materiale)
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  gr.addColorStop(0, sw.base); gr.addColorStop(0.78, sw.base); gr.addColorStop(1, shade(sw.base, -0.22));
  g.fillStyle = gr; g.fillRect(-1, -1, 2, 2);
  g.strokeStyle = sw.ink; g.fillStyle = sw.ink;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const word = (t, y, size, weight = 700, sp = 0.35, col = sw.ink) => {
    g.save(); g.fillStyle = col; g.font = `${weight} ${size}px ${FONT}`;
    if ('letterSpacing' in g) g.letterSpacing = `${size * sp}px`;
    g.fillText(t, size * sp * 0.5, y); g.restore();
  };
  if (st === 'dive') {
    ticks(g, 60, 0.9, 0.98, 0.012, 5, 0.86, 0.022, (i) => i % 5 === 0);
    word('CALIBRO', -0.42, 0.085, 700, 0.42);
    word(spec.name, -0.31, 0.05, 600, 0.5, sw.accent);
    word('AUTOMATICO', 0.34, 0.05, 600, 0.3);
    word('300 m', 0.45, 0.06, 700, 0.15, sw.accent);
  } else if (st === 'pilot') {
    // binario dei minuti e numeri grandi
    g.lineWidth = 0.008; g.beginPath(); g.arc(0, 0, 0.975, 0, TAU); g.stroke(); g.beginPath(); g.arc(0, 0, 0.915, 0, TAU); g.stroke();
    ticks(g, 60, 0.915, 0.975, 0.008, 5, 0.88, 0.02);
    g.fillStyle = sw.lume; g.font = `700 0.24px ${FONT}`;
    for (let i = 1; i < 12; i++) {
      const a = i / 12 * TAU, r = 0.7;
      g.fillText(String(i), Math.sin(a) * r, -Math.cos(a) * r + 0.012);
    }
    // triangolo con due punti alle 12
    g.beginPath(); g.moveTo(0, -0.58); g.lineTo(-0.09, -0.86); g.lineTo(0.09, -0.86); g.closePath(); g.fill();
    g.beginPath(); g.arc(-0.15, -0.84, 0.028, 0, TAU); g.arc(0.15, -0.84, 0.028, 0, TAU); g.fill();
    word('CALIBRO', -0.34, 0.07, 700, 0.4);
    word('CARICA MANUALE', 0.36, 0.04, 600, 0.3);
  } else if (st === 'chrono') {
    // flangia tachimetrica
    g.fillStyle = sw.sub; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.arc(0, 0, 0.84, 0, TAU, true); g.fill();
    g.strokeStyle = sw.base; g.fillStyle = sw.base;
    ticks(g, 60, 0.95, 0.995, 0.007, 5, 0.93, 0.014);
    g.font = `600 0.052px ${FONT}`;
    for (const v of [60, 70, 80, 90, 100, 120, 150, 200, 250, 300, 400]) {
      const sec = 3600 / v, a = sec / 60 * TAU;
      g.save(); g.rotate(a); g.translate(0, -0.885); g.fillText(String(v), 0, 0); g.restore();
    }
    arcText(g, 'TACHYMETRE', 0.885, 0, 0.04, { weight: 700, spacing: 0.3 });
    g.strokeStyle = sw.ink; g.fillStyle = sw.ink;
    ticks(g, 60, 0.79, 0.83, 0.006, 5, 0.77, 0.012);
    // contatori alle 3 e alle 9: azzurrato a cerchi concentrici
    for (const [x, kind] of [[0.44, 'min'], [-0.44, 'sec']]) {
      g.save(); g.translate(x, 0);
      g.fillStyle = sw.sub; g.beginPath(); g.arc(0, 0, 0.27, 0, TAU); g.fill();
      for (let r = 0.02; r < 0.27; r += 0.009) { g.strokeStyle = `rgba(255,255,255,${(Math.round(r / 0.009) % 2) ? 0.06 : 0.0})`; g.lineWidth = 0.004; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); }
      g.strokeStyle = sw.base; g.fillStyle = sw.base;
      ticks(g, kind === 'min' ? 30 : 60, 0.22, 0.26, 0.005, kind === 'min' ? 5 : 5, 0.2, 0.01);
      g.font = `600 0.06px ${FONT}`;
      const labels = kind === 'min' ? [[30, 0], [10, 1 / 3], [20, 2 / 3]] : [[60, 0], [20, 1 / 3], [40, 2 / 3]];
      for (const [t, f] of labels) { const a = f * TAU; g.fillText(String(t), Math.sin(a) * 0.15, -Math.cos(a) * 0.15); }
      g.restore();
    }
    g.fillStyle = sw.ink;
    word('CALIBRO', -0.44, 0.075, 700, 0.42);
    word('CRONOGRAFO', 0.4, 0.045, 600, 0.32);
    word('AUTOMATICO', 0.49, 0.035, 500, 0.3, sw.accent);
  } else if (st === 'dress') {
    g.lineWidth = 0.005;
    g.beginPath(); g.arc(0, 0, 0.965, 0, TAU); g.stroke(); g.beginPath(); g.arc(0, 0, 0.925, 0, TAU); g.stroke();
    ticks(g, 60, 0.925, 0.965, 0.005);
    g.beginPath(); g.arc(0, 0, 0.62, 0, TAU); g.lineWidth = 0.004; g.stroke();
    word('CALIBRO', -0.36, 0.06, 600, 0.45);
    word('CARICA MANUALE', 0.42, 0.032, 500, 0.32);
  } else if (st === 'gmt') {
    g.fillStyle = sw.sub; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.arc(0, 0, 0.86, 0, TAU, true); g.fill();
    g.fillStyle = sw.accent; g.font = `700 0.062px ${FONT}`;
    for (let h = 2; h <= 24; h += 2) { const a = h / 24 * TAU; g.save(); g.rotate(a); g.translate(0, -0.93); g.fillText(h === 24 ? '▲' : String(h), 0, 0); g.restore(); }
    g.strokeStyle = sw.ink;
    ticks(g, 24, 0.87, 0.9, 0.006, 0, 0.87, 0.006, (i) => i % 2 === 0);
    g.fillStyle = sw.ink;
    word('CALIBRO', -0.42, 0.08, 700, 0.42);
    word('GMT', -0.31, 0.055, 700, 0.3, sw.accent);
    word('AUTOMATICO', 0.38, 0.045, 600, 0.3);
    // finestrella della data alle 3: telaio bianco, il numero lo scrive setDate
    g.fillStyle = '#f4f2ee'; g.fillRect(0.6, -0.075, 0.17, 0.15);
    g.strokeStyle = shade(sw.base, -0.4); g.lineWidth = 0.008; g.strokeRect(0.6, -0.075, 0.17, 0.15);
  }
  g.restore();
  return c;
}
/** Schiarisce (k > 0) o scurisce un colore esadecimale. */
export function shade(hex, k) {
  const c = new THREE.Color(hex);
  if (k < 0) c.multiplyScalar(1 + k); else c.lerp(new THREE.Color('#fff'), k);
  return '#' + c.getHexString();
}

function paintInsert(spec, S) {
  const c = canvas(S), g = c.getContext('2d'), k = S / 2;
  const R = spec.R, ri = spec.Rin, ro = R - 0.1;       // raggi in unità; texture copre [-R, R]
  g.save(); g.translate(k, k); g.scale(k / R, k / R);
  g.fillStyle = spec.bezel.color; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill();
  g.fillStyle = spec.bezel.ink; g.strokeStyle = spec.bezel.ink; g.textAlign = 'center'; g.textBaseline = 'middle';
  const mid = (ri + ro) / 2, band = ro - ri;
  if (spec.bezel.type === 'dive') {
    g.font = `600 ${band * 0.48}px ${FONT}`;
    for (let i = 0; i < 60; i++) {
      const a = i / 60 * TAU;
      g.save(); g.rotate(a);
      if (i === 0) { g.beginPath(); g.moveTo(0, -mid + band * 0.34); g.lineTo(-band * 0.3, -mid - band * 0.3); g.lineTo(band * 0.3, -mid - band * 0.3); g.closePath(); g.fill(); }
      else if (i % 10 === 0) { g.translate(0, -mid); g.fillText(String(i), 0, 0); }
      else if (i % 5 === 0) { g.fillRect(-band * 0.06, -mid - band * 0.26, band * 0.12, band * 0.52); }
      else if (i < 15) { g.fillRect(-band * 0.025, -mid - band * 0.2, band * 0.05, band * 0.32); }
      g.restore();
    }
  } else if (spec.bezel.type === 'gmt') {
    g.font = `600 ${band * 0.44}px ${FONT}`;
    for (let h = 0; h < 24; h++) {
      const a = h / 24 * TAU;
      g.save(); g.rotate(a);
      if (h === 0) { g.beginPath(); g.moveTo(0, -mid + band * 0.32); g.lineTo(-band * 0.28, -mid - band * 0.28); g.lineTo(band * 0.28, -mid - band * 0.28); g.closePath(); g.fill(); }
      else if (h % 2 === 0) { g.translate(0, -mid); g.fillText(String(h), 0, 0); }
      else { g.beginPath(); g.arc(0, -mid, band * 0.07, 0, TAU); g.fill(); }
      g.restore();
    }
  }
  g.restore();
  return c;
}

function paintRehaut(spec, sw, S) {
  const c = canvas(S), g = c.getContext('2d'), k = S / 2, R = spec.R;
  g.save(); g.translate(k, k); g.scale(k / R, k / R);
  g.fillStyle = spec.dial.style === 'skeleton' ? '#1b1b1e' : shade(sw.base, -0.08); g.fillRect(-R, -R, 2 * R, 2 * R);
  g.strokeStyle = sw.ink; g.globalAlpha = 0.85;
  const r0 = spec.Rd + 0.01, r1 = spec.Rr - 0.01;
  ticks(g, 60, r0 + (r1 - r0) * 0.45, r1, 0.008, 5, r0 + (r1 - r0) * 0.1, 0.016);
  g.restore();
  return c;
}

function paintCaseback(spec, S) {
  const c = canvas(S), g = c.getContext('2d'), k = S / 2, R = spec.R;
  g.save(); g.translate(k, k); g.scale(k / R, k / R);
  g.fillStyle = '#c8c8c8'; g.fillRect(-R, -R, 2 * R, 2 * R);
  // spazzolatura circolare
  for (let r = spec.Rw; r < R; r += 0.004) { g.strokeStyle = `rgba(${hash(r * 999) > 0.5 ? '255,255,255' : '60,60,60'},${0.05 + hash(r * 313) * 0.08})`; g.lineWidth = 0.003; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); }
  g.fillStyle = '#3a3a3a';
  const rr = (spec.Rw + R * 0.84) / 2;
  arcText(g, `CALIBRO · ${spec.name} · ${spec.cal} · ACCIAIO E ZAFFIRO · ${spec.wr} · N. 0${spec.hour}7/240`, rr, 0, 0.085, { weight: 600, spacing: 0.25, inward: false });
  g.restore();
  return c;
}

// ———————————————————————————— movimento ————————————————————————————
function buildMovement(spec, mats, Rm, zA, zB) {
  const T = zB - zA, L = {};
  const grp = (name) => { const gr = new THREE.Group(); gr.name = name; L[name] = gr; return gr; };
  const mesh = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; o.receiveShadow = true; return o; };
  const pos = {
    barrel: [0.36 * Rm, 0.3 * Rm, 0.4 * Rm], center: [0, 0, 0.34 * Rm], third: [-0.2 * Rm, 0.46 * Rm, 0.25 * Rm],
    fourth: [-0.52 * Rm, 0.16 * Rm, 0.22 * Rm], escape: [-0.66 * Rm, -0.16 * Rm, 0.14 * Rm], balance: [-0.36 * Rm, -0.5 * Rm, 0.3 * Rm],
  };
  // platina (lato quadrante): perlage; nello scheletrato è traforata
  const plateZ0 = zA + 0.6 * T, plateTh = 0.4 * T;
  let plateShape;
  if (spec.dial.style === 'skeleton') {
    plateShape = new THREE.Shape(); plateShape.absarc(0, 0, Rm, 0, TAU, false);
    plateShape.holes.push(circlePath(Rm * 0.88));
    const inner = new THREE.Shape(); // ponti traforati: anello esterno + tre bracci + mozzo
    const ringS = new THREE.Shape(); ringS.absarc(0, 0, Rm, 0, TAU, false); ringS.holes.push(circlePath(Rm * 0.88, 0, 0, true));
    const arms = [];
    for (let i = 0; i < 3; i++) {
      const a = i / 3 * TAU + 0.4, s = new THREE.Shape(), w = Rm * 0.07;
      const ca = Math.cos(a), sa = Math.sin(a), cp = Math.cos(a + Math.PI / 2), sp = Math.sin(a + Math.PI / 2);
      s.moveTo(cp * w, sp * w); s.lineTo(ca * Rm * 0.92 + cp * w, sa * Rm * 0.92 + sp * w); s.lineTo(ca * Rm * 0.92 - cp * w, sa * Rm * 0.92 - sp * w); s.lineTo(-cp * w, -sp * w); s.closePath();
      arms.push(s);
    }
    const hub = new THREE.Shape(); hub.absarc(0, 0, Rm * 0.14, 0, TAU, false);
    plateShape = [ringS, ...arms, hub];
    void inner;
  } else plateShape = (() => { const s = new THREE.Shape(); s.absarc(0, 0, Rm, 0, TAU, false); return s; })();
  const plateG = new THREE.ExtrudeGeometry(plateShape, { depth: plateTh - 0.02, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2, curveSegments: 64 });
  plateG.translate(0, 0, plateZ0 + 0.01);
  planarUV(plateG, Rm);
  grp('plate').add(mesh(plateG, spec.dial.style === 'skeleton' ? mats.nac : mats.plate));

  // ruote (tra platina e ponti)
  const wz = zA + 0.46 * T, wth = Math.max(0.025, 0.07 * T);
  const wheels = grp('wheels');
  const spinners = [];
  for (const [name, n, spokes, esc] of [['barrel', 80, 0, false], ['center', 72, 4, false], ['third', 60, 4, false], ['fourth', 56, 4, false], ['escape', 20, 0, true]]) {
    const [x, y, r] = pos[name];
    const geo = extrude(gearShape(r, n, { tooth: Math.min(0.035, r * 0.08), spokes, escape: esc }), wth, 0.004, 0, 6);
    const m = mesh(geo, name === 'escape' ? mats.steelP : mats.gilt);
    m.position.set(x, y, wz);
    wheels.add(m);
    spinners.push({ m, speed: { barrel: 0.002, center: 0.01, third: 0.08, fourth: 0.5, escape: 2.4 }[name] });
    // perno
    const pin = mesh(new THREE.CylinderGeometry(0.02, 0.02, T * 0.6, 10).rotateX(Math.PI / 2), mats.steelP);
    pin.position.set(x, y, wz); wheels.add(pin);
  }
  // pignoni piccoli sopra le ruote
  // ponti (lato fondello): Côtes de Genève; un taglio separa il ponte del bariletto da quello del treno
  const bz0 = zA + 0.22 * T, bth = 0.17 * T;
  const bridges = grp('bridges');
  const bA = new THREE.Shape();
  bA.absarc(0, 0, Rm * 0.97, -0.62, 2.0, false); bA.lineTo(Math.cos(2.0) * Rm * 0.2, Math.sin(2.0) * Rm * 0.2); bA.absarc(0, 0, Rm * 0.2, 2.0, -0.62, true); bA.closePath();
  const bB = new THREE.Shape();
  bB.absarc(0, 0, Rm * 0.97, 2.12, 3.42, false); bB.lineTo(Math.cos(3.42) * Rm * 0.3, Math.sin(3.42) * Rm * 0.3); bB.absarc(0, 0, Rm * 0.3, 3.42, 2.12, true); bB.closePath();
  bB.holes.push(circlePath(pos.fourth[2] * 0.75, pos.fourth[0], pos.fourth[1], true));
  const bC = new THREE.Shape(); // ponte basso tra scappamento e bariletto
  bC.absarc(0, 0, Rm * 0.97, 4.42, 5.55, false); bC.lineTo(Math.cos(5.55) * Rm * 0.25, Math.sin(5.55) * Rm * 0.25); bC.absarc(0, 0, Rm * 0.25, 5.55, 4.42, true); bC.closePath();
  for (const s of [bA, bB, bC]) {
    const geo = new THREE.ExtrudeGeometry(s, { depth: bth - 0.016, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 48 });
    geo.translate(0, 0, bz0 + 0.008);
    planarUV(geo, Rm * 0.5);
    bridges.add(mesh(geo, spec.dial.style === 'skeleton' ? mats.nac : mats.bridge));
  }
  // rubini con castone e viti azzurrate
  const jewelG = new THREE.CylinderGeometry(0.03, 0.03, 0.012, 16).rotateX(Math.PI / 2);
  const chatonG = new THREE.TorusGeometry(0.045, 0.012, 8, 24);
  const screwG = new THREE.CylinderGeometry(0.045, 0.045, 0.02, 20).rotateX(Math.PI / 2);
  const slotG = new THREE.BoxGeometry(0.085, 0.012, 0.012);
  for (const n of ['barrel', 'center', 'third', 'fourth', 'escape']) {
    const [x, y] = pos[n];
    const j = mesh(jewelG, mats.ruby); j.position.set(x, y, bz0 - 0.004); bridges.add(j);
    const ch = mesh(chatonG, mats.gilt); ch.position.set(x, y, bz0 - 0.004); bridges.add(ch);
  }
  for (let i = 0; i < 7; i++) {
    const a = [-0.3, 0.6, 1.6, 2.4, 3.2, 4.6, 5.3][i], r = Rm * (i % 2 ? 0.82 : 0.6);
    const s = mesh(screwG, mats.blue); s.position.set(Math.cos(a) * r, Math.sin(a) * r, bz0 - 0.008); s.rotation.z = a * 3; bridges.add(s);
    const sl = new THREE.Mesh(slotG, mats.dark); sl.position.set(Math.cos(a) * r, Math.sin(a) * r, bz0 - 0.018); sl.rotation.z = a * 3; bridges.add(sl);
  }
  // bariletto a vista per i manuali: ruota a cricchetto spazzolata a soleil sopra il ponte
  if (!spec.auto) {
    const [x, y, r] = pos.barrel;
    const rw = mesh(extrude(gearShape(r * 0.92, 64, { tooth: 0.03, spokes: 0 }), 0.04, 0.006, 0, 4), mats.steelB);
    rw.position.set(x, y, bz0 - 0.05); bridges.add(rw);
    spinners.push({ m: rw, speed: 0.004 });
    const s = mesh(screwG, mats.blue); s.position.set(x, y, bz0 - 0.06); bridges.add(s);
    const cw = mesh(extrude(gearShape(r * 0.42, 30, { tooth: 0.025, spokes: 0 }), 0.035, 0.005, 0, 4), mats.steelB);
    cw.position.set(Rm * 0.78, -Rm * 0.1, bz0 - 0.045); bridges.add(cw);
  }
  // bilanciere: anello con razze, viti sul bordo, spirale; ponte del bilanciere sopra
  const bal = grp('balance');
  const [bx, by, br] = pos.balance;
  const balW = new THREE.Group();
  balW.add(mesh(new THREE.TorusGeometry(br, 0.022, 10, 64), mats.gilt));
  for (let i = 0; i < 3; i++) { const sp = mesh(new THREE.BoxGeometry(br * 2, 0.03, 0.02), mats.gilt); sp.rotation.z = i / 3 * Math.PI; balW.add(sp); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, sc = mesh(new THREE.SphereGeometry(0.018, 8, 6), mats.gilt); sc.position.set(Math.cos(a) * (br + 0.028), Math.sin(a) * (br + 0.028), 0); balW.add(sc); }
  const spiral = []; for (let i = 0; i <= 220; i++) { const t = i / 220, a = t * TAU * 11, r = 0.04 + t * br * 0.72; spiral.push(new V3(Math.cos(a) * r, Math.sin(a) * r, -0.02)); }
  balW.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiral), 600, 0.0035, 4, false), mats.blue));
  balW.position.set(bx, by, zA + 0.34 * T);
  bal.add(balW);
  const cock = new THREE.Shape(); // ponte del bilanciere: braccio che arriva dal bordo
  const ca = Math.atan2(by, bx), ex = Math.cos(ca) * Rm * 0.97, ey = Math.sin(ca) * Rm * 0.97, w = br * 0.35;
  const px = -Math.sin(ca), py = Math.cos(ca);
  cock.moveTo(ex + px * w * 1.6, ey + py * w * 1.6); cock.lineTo(bx + px * w * 0.5, by + py * w * 0.5);
  cock.absarc(bx, by, w * 0.7, ca + Math.PI / 2, ca - Math.PI / 2 + TAU, false);
  cock.lineTo(ex - px * w * 1.6, ey - py * w * 1.6); cock.closePath();
  const cockG = new THREE.ExtrudeGeometry(cock, { depth: bth * 0.8, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 24 });
  cockG.translate(0, 0, bz0 - 0.02);
  planarUV(cockG, Rm * 0.5);
  bal.add(mesh(cockG, spec.dial.style === 'skeleton' ? mats.nac : mats.bridge));
  const cj = mesh(jewelG, mats.ruby); cj.position.set(bx, by, bz0 - 0.026); bal.add(cj);
  const cch = mesh(chatonG, mats.gilt); cch.position.set(bx, by, bz0 - 0.026); bal.add(cch);
  // massa oscillante (automatici): settore di 180° con bordo pesante
  let rotor = null;
  if (spec.auto) {
    const rz = zA + 0.04 * T, rth = Math.max(0.04, 0.09 * T);
    const rs = new THREE.Shape(); rs.absarc(0, 0, Rm * 0.98, 0, Math.PI, false); rs.absarc(0, 0, Rm * 0.16, Math.PI, 0, true); rs.closePath();
    rs.holes.push((() => { const h = new THREE.Path(); h.absarc(0, 0, Rm * 0.74, 0.35, Math.PI - 0.35, false); h.absarc(0, 0, Rm * 0.3, Math.PI - 0.6, 0.6, true); h.closePath(); return h; })());
    const plate = new THREE.ExtrudeGeometry(rs, { depth: rth * 0.5, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 64 });
    planarUV(plate, Rm * 0.5);
    const rimS = new THREE.Shape(); rimS.absarc(0, 0, Rm * 0.98, 0.05, Math.PI - 0.05, false); rimS.absarc(0, 0, Rm * 0.78, Math.PI - 0.05, 0.05, true); rimS.closePath();
    const rim = new THREE.ExtrudeGeometry(rimS, { depth: rth, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 3, curveSegments: 64 });
    rim.translate(0, 0, -rth * 0.5);
    rotor = new THREE.Group();
    rotor.add(mesh(plate, mats.bridge), mesh(rim, mats.gold));
    const hubM = mesh(new THREE.CylinderGeometry(Rm * 0.15, Rm * 0.15, rth * 0.9, 32).rotateX(Math.PI / 2), mats.steelP);
    rotor.add(hubM);
    const rj = mesh(jewelG, mats.ruby); rj.position.z = -rth * 0.46; rotor.add(rj);
    rotor.position.z = rz + rth * 0.3;
    grp('rotor').add(rotor);
  }
  return { L, spinners, balW, rotor };
}

/** UV planari (x, y) per le geometrie estruse dei ponti. */
function planarUV(g, R) {
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (2 * R) + 0.5, p.getY(i) / (2 * R) + 0.5);
}

// ———————————————————————————— cinturino e bracciale ————————————————————————————
/** Anello del polso: ellisse (larghezza : spessore = 1,3 : 1) con circonferenza C in cm. */
export function wristAxes(C) { const s = C / 7.257; return { ay: 1.3 * s, az: s }; }

/** Percorso di un pezzo del cinturino (nel piano YZ): dalla barretta a molla attorno al polso fino a phiEnd. */
function strapPath(sb, ax, side, phiEnd, t) {
  const a = ax.ay + t / 2, b = ax.az + t / 2, cz = -ax.az;
  const ys = Math.abs(sb.y) - 0.28;                   // parte appena sotto la cassa: l'estremità resta nascosta
  const phi0 = Math.asin(Math.min(0.97, ys / a));
  const E = (ph) => new V3(0, a * Math.sin(ph), cz + b * Math.cos(ph));
  const D = new V3(0, ys - a * Math.sin(phi0), sb.z - 0.02 - E(phi0).z);
  const pts = [];
  const n = 40;
  for (let i = 0; i <= n; i++) {
    const ph = phi0 + (phiEnd - phi0) * (i / n);
    const k = 1 - sstep(phi0, phi0 + 0.75, ph);   // vicino all'ansa segue la barretta, poi il polso
    const p = E(ph).addScaledVector(D, k);
    p.y *= side;
    pts.push(p);
  }
  return new THREE.CatmullRomCurve3(pts, false, 'centripetal');
}

/** Spazzata di una sezione a rettangolo arrotondato lungo il percorso. wFn, tFn: larghezza e spessore in funzione di s (0..1). */
function sweep(curve, wFn, tFn, cz, segs = 160, ring = 28, p = 4) {
  const frames = [], L = curve.getLength();
  const X = new V3(1, 0, 0), T = new V3(), N = new V3(), P = new V3();
  void _s3;
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const s = i / segs;
    curve.getPointAt(s, P); curve.getTangentAt(s, T);
    N.crossVectors(X, T).normalize();
    // la normale deve guardare fuori dal polso (lontano dal centro dell'ellisse)
    const out = new V3(0, P.y, P.z - cz);
    if (N.dot(out) < 0) N.negate();
    const w = wFn(s), th = tFn(s);
    const Xs = new V3().crossVectors(T, N).normalize();   // laterale: (Xs, T, N) sempre destrorso
    frames.push({ P: P.clone(), T: T.clone(), N: N.clone(), X: Xs, w, th, s: s * L });
    for (let j = 0; j <= ring; j++) {
      const a = (j / ring) * TAU, ca = Math.cos(a), sa = Math.sin(a);
      const x = Math.sign(ca) * Math.pow(Math.abs(ca), 2 / p) * w / 2, y = Math.sign(sa) * Math.pow(Math.abs(sa), 2 / (p * 0.9)) * th / 2;
      const Xs = frames[frames.length - 1].X;
      pos.push(P.x + Xs.x * x + N.x * y, P.y + Xs.y * x + N.y * y, P.z + Xs.z * x + N.z * y);
      uv.push((j / ring) * (w + th) * 2, s * L);
    }
  }
  // tappi: un anello in più a ogni estremità, chiuso sul centro
  const cols = ring + 1;
  const capRing = (f) => { for (let j = 0; j <= ring; j++) { pos.push(f.P.x, f.P.y, f.P.z); uv.push(j / ring, f.s); } };
  const nr = segs + 1;
  capRing(frames[0]); capRing(frames[frames.length - 1]);
  for (let j = 0; j < ring; j++) {
    const c0 = nr * cols + j, c1 = (nr + 1) * cols + j;
    idx.push(c0, j, c0 + 1, j, j + 1, c0 + 1);
    const e = segs * cols + j;
    idx.push(e, c1, e + 1, c1, c1 + 1, e + 1);
  }
  for (let i = 0; i < segs; i++) for (let j = 0; j < ring; j++) {
    const a = i * cols + j, b = a + 1, c = a + cols, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  smoothNormals(g);
  // verso delle facce: se la normale del primo vertice in alto punta dentro, inverti
  return { g, frames, L };
}

/** Sistema di riferimento su un punto del pezzo a distanza s (cm) dall'inizio. */
function frameAt(frames, s) {
  let i = 0; while (i < frames.length - 2 && frames[i + 1].s < s) i++;
  const a = frames[i], b = frames[i + 1], t = clamp01((s - a.s) / ((b.s - a.s) || 1));
  const T = a.T.clone().lerp(b.T, t).normalize(), N = a.N.clone().lerp(b.N, t).normalize();
  return { P: a.P.clone().lerp(b.P, t), T, N, X: new V3().crossVectors(T, N).normalize(), w: lerp(a.w, b.w, t), th: lerp(a.th, b.th, t) };
}
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s3 = new V3();
function basisMatrix(f, off = new V3(), scale = new V3(1, 1, 1)) {
  const X = f.X;
  _m4.makeBasis(X, f.T, f.N);
  _q.setFromRotationMatrix(_m4);
  const p = f.P.clone().addScaledVector(X, off.x).addScaledVector(f.T, off.y).addScaledVector(f.N, off.z);
  return new THREE.Matrix4().compose(p, _q, scale);
}

// ———————————————————————————— orologio completo ————————————————————————————
let SHARED = null;
function shared(mobile) {
  if (SHARED) return SHARED;
  SHARED = {
    radial: anisoMap(mobile ? 256 : 512, 'radial'),
    circular: anisoMap(256, 'circular'),
    clous: bumpDial(mobile ? 1024 : 2048, 'clous'),
    perlage: finishTex(512, 'perlage'),
    cotes: finishTex(512, 'cotes'),
    leather: strapBump('leather'), croc: strapBump('croc'), rubber: strapBump('rubber'),
  };
  return SHARED;
}

/**
 * Costruisce un orologio. spec: misure e stile del modello (vedi MODELS in main.js).
 * Sistema dell'orologio: origine al centro del fondello, asse +Z verso chi guarda il quadrante, ore 12 su +Y.
 */
export function buildWatch(spec, { mobile = false } = {}) {
  const SH = shared(mobile);
  const R = spec.R, H = spec.H, wide = spec.bezel.type === 'dive' || spec.bezel.type === 'gmt';
  const zb = 0.16 * H, zm = 0.66 * H, zbz = 0.87 * H, zd = 0.69 * H;
  spec.Rin = wide ? 0.79 * R : 0.9 * R;
  spec.Rd = wide ? 0.72 * R : 0.85 * R;
  spec.Rr = wide ? 0.8 * R : 0.9 * R;
  spec.Rw = 0.62 * R;
  const Rd = spec.Rd, Rr = spec.Rr, Rin = spec.Rin;
  const zc0 = zbz - (wide ? 0.075 : 0.05) * Math.min(1, H / 1.1);
  const hz = Math.min(1, (zc0 - zd) / 0.14);          // spazio tra quadrante e vetro: le lancette ci stanno dentro
  const TEX = mobile ? 1024 : 2048;

  // materiali
  const caseB = metal(spec.metal, { brushed: true });
  const caseP = metal(spec.metal);
  const mats = {
    plate: M({ color: '#d9dce1', metalness: 1, roughness: 0.32, bumpMap: SH.perlage, bumpScale: 2.2 }),
    bridge: M({ color: '#dfe2e6', metalness: 1, roughness: 0.24, bumpMap: SH.cotes, bumpScale: 1.6 }),
    nac: M({ color: '#4a4c52', metalness: 1, roughness: 0.26, bumpMap: SH.cotes, bumpScale: 1.4 }),
    gilt: metal('gilt'), gold: metal('gold'), steelP: metal('steel'), blue: metal('blue'),
    steelB: M({ color: '#d4d7dc', metalness: 1, roughness: 0.3, anisotropy: 0.9, anisotropyMap: SH.radial }),
    ruby: M({ color: '#9a0820', roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.02, emissive: '#3a0008', metalness: 0.1 }),
    dark: M({ color: '#111', roughness: 0.6 }),
  };
  const handM = metal(spec.hands.metal);
  const lumeM = M({ color: spec.hands.lume || '#eef1e2', roughness: 0.55, emissive: spec.hands.lume || '#eef1e2', emissiveIntensity: 0.06 });
  const crystalM = M({ color: '#ffffff', metalness: 0, roughness: 0.0, transmission: 1, ior: 1.77, thickness: 0.12, specularIntensity: 1, envMapIntensity: 1.3, transparent: false });
  const glassBack = M({ color: '#ffffff', metalness: 0, roughness: 0.02, transmission: 1, ior: 1.77, thickness: 0.06, envMapIntensity: 1.2 });

  const root = new THREE.Group(), spin = new THREE.Group(), content = new THREE.Group(), head = new THREE.Group();
  root.add(spin); spin.add(content); content.add(head);
  const mesh = (geo, m, parent) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; o.receiveShadow = true; if (parent) parent.add(o); return o; };
  const layer = (name) => { const g = new THREE.Group(); g.name = name; head.add(g); return g; };
  const L = { back: layer('back'), mid: layer('mid'), top: layer('top'), dial: layer('dial'), hands: layer('hands') };

  // — carrure (cassa centrale): fianco spazzolato appena bombato, smussi lucidi
  mesh(revolve([
    [R * 0.8, zb, 1], [R - 0.07, zb, 1], [R, zb + 0.06, 1], [R + 0.012, (zb + zm) / 2], [R, zm - 0.05, 1], [R - 0.05, zm, 1], [R * 0.8, zm, 1], [R * 0.8, zb, 1],
  ], 160), caseB, L.mid);
  // — lunetta
  const notch = spec.bezel.type === 'dive' ? 120 : spec.bezel.type === 'gmt' ? 96 : 0;
  const bezelMod = notch ? (th, r, z) => (r > R - 0.02 && z > zm + 0.02 && z < zbz - 0.04 ? -(notch > 100 ? 0.028 : 0.01) * Math.pow(0.5 + 0.5 * Math.cos(th * notch), 3) : 0) : null;
  if (wide) {
    mesh(revolve([
      [Rin, zm - 0.03, 1], [R + 0.03, zm - 0.03, 1], [R + 0.045, zm + 0.02, 1], [R + 0.045, zbz - 0.05], [R + 0.01, zbz, 1], [R - 0.09, zbz, 1], [R - 0.1, zbz - 0.04, 1], [Rin, zbz - 0.06, 1], [Rin, zm - 0.03, 1],
    ], 360, { mod: bezelMod }), caseP, L.top);
    const insM = M({ map: tex(paintInsert(spec, TEX)), metalness: spec.bezel.metallic ? 0.6 : 0.0, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.06 });
    mesh(revolve([[Rin, zbz - 0.095, 1], [R - 0.1, zbz - 0.095, 1], [R - 0.1, zbz - 0.035, 1], [Rin, zbz - 0.055, 1], [Rin, zbz - 0.095, 1]], 180, { planar: R }), insM, L.top);
  } else if (spec.bezel.type === 'stepped') {
    mesh(revolve([[Rin, zm - 0.03, 1], [R + 0.01, zm - 0.03, 1], [R + 0.015, zm + 0.01], [R - 0.02, zm + 0.05, 1], [R * 0.95, zm + 0.05, 1], [R * 0.95, zbz - 0.02], [R * 0.93, zbz, 1], [Rin, zbz - 0.01, 1], [Rin, zm - 0.03, 1]], 200), caseP, L.top);
  } else {
    // lunetta liscia bombata
    const pts = [[Rin, zm - 0.03, 1], [R + 0.01, zm - 0.03, 1]];
    for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; pts.push([Rin + (R + 0.01 - Rin) * Math.cos(a), zm + (zbz - zm) * Math.sin(a)]); }
    pts.push([Rin, zbz, 1], [Rin, zm - 0.03, 1]);
    mesh(revolve(pts, 200), spec.bezel.type === 'black' ? metal('black') : caseP, L.top);
  }
  // — vetro zaffiro: cupola appena bombata
  const Rc = Rin + 0.01;
  mesh(revolve([[0.001, zc0 + 0.03], [Rc, zc0, 1], [Rc, zc0 + (H - zc0) * 0.55, 1], [Rc * 0.7, H - 0.012], [0.001, H]], 96), crystalM, L.top);
  // — rehaut con le tacche dei minuti
  const swatch0 = spec.dials[0];
  const rehM = M({ map: tex(paintRehaut(spec, swatch0, TEX / 2)), roughness: 0.45, metalness: 0.1 });
  mesh(revolve([[Rr + 0.005, zc0 + 0.004], [Rd - 0.004, zd + 0.004]], 160, { planar: R }), rehM, L.top);

  // — quadrante: due texture e un settore che spazza dall'una all'altra (ricolorazione in tempo reale)
  const dialU = { uMap2: { value: null }, uSweep: { value: 0 } };
  const dialM = M({ map: null, roughness: 0.35, metalness: 0.25 });
  dialM.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, dialU);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uMap2; uniform float uSweep;')
      .replace('#include <map_fragment>', /* glsl */`
      #ifdef USE_MAP
        vec4 c1 = texture2D(map, vMapUv);
        vec4 c2 = texture2D(uMap2, vMapUv);
        vec2 dd = vMapUv - 0.5;
        float aa = fract(atan(dd.x, dd.y) / 6.2831853 + 1.0);
        float kk = smoothstep(uSweep - 0.006, uSweep, aa);
        diffuseColor *= mix(c2, c1, kk);
      #endif`);
  };
  dialM.customProgramCacheKey = () => 'dialsweep';
  const dialGeo = disc(Rd + 0.02, zd, 160, spec.dial.style === 'skeleton' ? 0 : 0, Rd);
  const dialMesh = mesh(dialGeo, dialM, L.dial);
  dialMesh.castShadow = false;
  let dialIndex = 0;
  const dialTex = [];
  const finish = (sw) => {
    const f = sw.finish || spec.dial.finish;
    dialM.anisotropy = 0; dialM.anisotropyMap = null; dialM.bumpMap = null; dialM.clearcoat = 0; dialM.alphaTest = 0; dialM.transparent = false;
    if (f === 'sunburst') { dialM.roughness = 0.3; dialM.metalness = 0.45; dialM.anisotropy = 0.9; dialM.anisotropyMap = SH.radial; }
    else if (f === 'matte') { dialM.roughness = 0.78; dialM.metalness = 0.0; }
    else if (f === 'clous') { dialM.roughness = 0.32; dialM.metalness = 0.55; dialM.bumpMap = SH.clous; dialM.bumpScale = 1.2; }
    else if (f === 'enamel') { dialM.roughness = 0.12; dialM.metalness = 0.0; dialM.clearcoat = 1; dialM.clearcoatRoughness = 0.02; }
    else if (f === 'grain') { dialM.roughness = 0.5; dialM.metalness = 0.3; }
    if (spec.dial.style === 'skeleton') { dialM.alphaTest = 0.5; }
    dialM.needsUpdate = true;
  };
  const dateDraw = (c) => {
    if (spec.dial.style !== 'gmt') return;
    const g = c.getContext('2d'), k = c.width / 2;
    g.save(); g.translate(k, k); g.scale(k, k);
    g.fillStyle = '#f4f2ee'; g.fillRect(0.605, -0.07, 0.16, 0.14);
    g.fillStyle = '#16181c'; g.font = `700 0.105px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(new Date().getDate()), 0.685, 0.006);
    g.restore();
  };
  const getDialTex = (i) => {
    if (!dialTex[i]) { const c = paintDial(spec, spec.dials[i], TEX); dateDraw(c); dialTex[i] = tex(c); }
    return dialTex[i];
  };
  dialM.map = getDialTex(0); dialU.uMap2.value = dialM.map; finish(spec.dials[0]);

  // — indici applicati in 3D, con inserto luminescente
  const idx = spec.indices;
  if (idx && idx.type !== 'none') {
    const iz = zd + 0.002, ih = 0.035 * hz + 0.012;
    const iM = metal(idx.metal || spec.hands.metal);
    for (let i = 0; i < 12; i++) {
      if (idx.skip && idx.skip.includes(i)) continue;
      const a = i / 12 * TAU, len = (idx.len || 0.18) * Rd * (i % 3 === 0 && idx.long ? 1.25 : 1), w = (idx.w || 0.06) * Rd;
      const rC = Rd * (idx.r || 0.82) - len / 2;
      const items = (i === 0 && idx.double) ? [-w * 0.75, w * 0.75] : [0];
      for (const off of items) {
        let geo;
        if (idx.type === 'faceted') {
          const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, ih * 0.45); s.lineTo(0, ih); s.lineTo(-w / 2, ih * 0.45); s.closePath();
          geo = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false });
          geo.translate(0, 0, -len / 2); geo.rotateX(-Math.PI / 2);     // estrusione lungo Y, cresta su +Z
        } else {
          geo = new RoundedBoxGeometry(w, len, ih, 2, Math.min(w, ih) * 0.3);
          geo.translate(0, 0, ih / 2);
        }
        const g = mesh(geo, iM, L.dial);
        g.position.set(Math.sin(a) * rC + Math.cos(a) * off, Math.cos(a) * rC - Math.sin(a) * off, iz);
        g.rotation.z = -a;
        if (idx.lume) {
          const lg = new RoundedBoxGeometry(w * 0.55, len * 0.8, 0.01, 1, 0.004); lg.translate(0, 0, ih + 0.003);
          const lm = mesh(lg, lumeM, L.dial); lm.position.copy(g.position); lm.rotation.z = -a;
        }
      }
    }
  }

  // — lancette (ora vera)
  const hs = spec.hands;
  const hW = R * (hs.wh || 0.075), mW = R * (hs.wm || 0.055);
  const hourH = makeHand(hs.h, Rd * 0.6, hW, handM, hs.lume ? lumeM : null, zd + 0.035 * hz + 0.012);
  const minH = makeHand(hs.m, Rd * 0.93, mW, handM, hs.lume ? lumeM : null, zd + 0.06 * hz + 0.012);
  L.hands.add(hourH, minH);
  let secH = null, gmtH = null, subS = null, subM = null;
  if (hs.s) { secH = makeHand(hs.s, Rd * 0.97, R * 0.016, hs.sMetal ? metal(hs.sMetal) : handM, hs.lume ? lumeM : null, zd + 0.085 * hz + 0.012, 0.01); L.hands.add(secH); }
  if (spec.gmt) { gmtH = makeHand('arrow', Rd * 0.98, R * 0.04, M({ color: spec.gmt, roughness: 0.4, metalness: 0.2, clearcoat: 0.6 }), null, zd + 0.072 * hz + 0.012, 0.01); L.hands.add(gmtH); }
  if (spec.chrono) {
    for (const [x, which] of [[Rd * 0.44, 'm'], [-Rd * 0.44, 's']]) {
      const hnd = makeHand('needle', Rd * 0.24, R * 0.014, handM, null, zd + 0.012, 0.008);
      hnd.position.x = x; L.hands.add(hnd);
      const cap = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 16).rotateX(Math.PI / 2), handM, L.hands); cap.position.set(x, 0, zd + 0.022);
      if (which === 's') subS = hnd; else subM = hnd;
    }
  }
  const capTop = mesh(new THREE.CylinderGeometry(R * 0.028, R * 0.03, 0.02, 24).rotateX(Math.PI / 2), handM, L.hands);
  capTop.position.z = zd + 0.1 * hz + 0.012;

  // — anse: profilo laterale estruso con bisello
  const lugT = spec.lugT || 0.3, lugIn = spec.lugW / 2 + 0.01, y1 = spec.l2l / 2, y0 = R * 0.55;
  const zt0 = zm - 0.02, zt1 = zb + (zm - zb) * 0.55, zbt = zb + 0.05, zbt1 = zb + 0.08;
  const lugShape = (sgn) => {
    const s = new THREE.Shape();
    s.moveTo(sgn * y0, zbt); s.lineTo(sgn * y0, zt0);
    s.quadraticCurveTo(sgn * (y0 + (y1 - y0) * 0.55), zt0 + 0.01, sgn * (y1 - 0.12), zt1);
    s.quadraticCurveTo(sgn * (y1 + 0.03), zt1 - 0.02, sgn * y1, zt1 - 0.16);
    s.lineTo(sgn * (y1 - 0.06), zbt1);
    s.quadraticCurveTo(sgn * (y0 + (y1 - y0) * 0.5), zbt1 - 0.02, sgn * y0, zbt);
    return s;
  };
  const lugBasis = new THREE.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1);
  for (const sgn of [1, -1]) for (const side of [1, -1]) {
    const bev = 0.045;
    const geo = new THREE.ExtrudeGeometry(lugShape(sgn), { depth: lugT - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.9, bevelSegments: 4, curveSegments: 20 });
    geo.applyMatrix4(lugBasis);
    geo.translate(side > 0 ? lugIn + bev : -lugIn - lugT + bev, 0, 0);
    const pp = geo.attributes.position, xc = side * (lugIn + lugT / 2);
    for (let i = 0; i < pp.count; i++) {
      const f = sstep(R * 0.7, y1, Math.abs(pp.getY(i)));
      const x = pp.getX(i), inner = side * (x - xc) < 0;
      // il lato interno resta dritto (ci passa il cinturino), quello esterno si allarga verso la cassa
      if (!inner) pp.setX(i, xc + (x - xc) * lerp(1.9, 1.0, f));
    }
    mesh(geo, [caseB, caseP], L.mid);
  }
  const sb = { y: y1 - 0.2, z: (zt1 + zbt1) / 2 - 0.03 };   // barretta a molla (dentro il cinturino)
  // — corona zigrinata (e protezioni o pulsanti)
  const zc = (zb + zm) / 2;
  const cr = spec.crown || {};
  const crR = cr.r || 0.3, crL = cr.l || 0.32;
  const crownProf = [[0.001, 0], [crR * 0.5, 0, 1], [crR * 0.5, 0.1, 1], [crR * 0.92, 0.11, 1], [crR, 0.15], [crR, crL - 0.06], [crR * 0.9, crL, 1], [0.001, crL + 0.01]];
  const knurl = cr.onion
    ? (th, r, z) => (r > crR * 0.7 && z > 0.12 ? -crR * 0.14 * Math.abs(Math.cos((z - 0.12) / (crL - 0.1) * Math.PI * 1.5)) - 0.012 * Math.pow(0.5 + 0.5 * Math.cos(th * 18), 2) : 0)
    : (th, r, z) => (r > crR * 0.95 && z > 0.16 && z < crL - 0.05 ? -0.022 * Math.pow(0.5 + 0.5 * Math.cos(th * (cr.teeth || 26)), 2) : 0);
  const crownG = revolve(crownProf, 144, { mod: knurl });
  crownG.rotateY(Math.PI / 2);
  const crown = mesh(crownG, caseP, L.mid);
  crown.position.set(R - 0.04, 0, zc);
  if (cr.guards) {
    for (const sgn of [1, -1]) {
      const gd = mesh(new RoundedBoxGeometry(0.3, 0.2, (zm - zb) * 0.62, 3, 0.07), caseB, L.mid);
      gd.position.set(R + 0.05, sgn * (crR + 0.11), zc);
    }
  }
  if (spec.chrono) {
    for (const sgn of [1, -1]) {
      const pg = revolve([[0.001, 0], [0.07, 0, 1], [0.07, 0.14, 1], [0.12, 0.15, 1], [0.13, 0.19], [0.13, 0.3], [0.11, 0.33, 1], [0.001, 0.335]], 64);
      pg.rotateY(Math.PI / 2);
      const a = sgn * 0.62, p = mesh(pg, caseP, L.mid);
      p.position.set(Math.cos(a) * (R - 0.04), Math.sin(a) * (R - 0.04), zc); p.rotation.z = a;
    }
  }
  // — fondello con vetro zaffiro e incisione
  const cbM = M({ map: tex(paintCaseback(spec, TEX / 2)), metalness: 1, roughness: 0.3, color: '#ffffff' });
  mesh(revolve([[spec.Rw, 0.02, 1], [R * 0.78, 0.0, 1], [R * 0.86, 0.05, 1], [R * 0.86, zb + 0.02, 1], [spec.Rw + 0.05, zb, 1], [spec.Rw, 0.06, 1], [spec.Rw, 0.02, 1]], 160, { planar: R }), cbM, L.back);
  mesh(revolve([[0.001, 0.03], [spec.Rw + 0.02, 0.03, 1], [spec.Rw + 0.02, 0.07, 1], [0.001, 0.075]], 96), glassBack, L.back);

  // — movimento
  const mv = buildMovement(spec, mats, R * 0.78, zb + 0.01, zd - 0.02);
  for (const [k, g] of Object.entries(mv.L)) { head.add(g); L[k] = g; }

  // — cinturino / bracciale
  const strap = new THREE.Group(); content.add(strap);
  const sp = spec.strap, isBracelet = sp.type === 'bracelet';
  let strapIndex = 0;
  const strapC = sp.colors[0];
  const strapM = isBracelet ? null : M(sp.type === 'rubber'
    ? { color: strapC.color, roughness: 0.68, sheen: 0.4, sheenColor: shade(strapC.color, 0.3), sheenRoughness: 0.6, bumpMap: SH.rubber, bumpScale: 0.8 }
    : { color: strapC.color, roughness: 0.58, sheen: 0.7, sheenColor: shade(strapC.color, 0.35), sheenRoughness: 0.45, bumpMap: sp.type === 'croc' ? SH.croc : SH.leather, bumpScale: sp.type === 'croc' ? 2.2 : 1.0, clearcoat: sp.type === 'croc' ? 0.35 : 0.08, clearcoatRoughness: 0.4 });
  if (strapM) { strapM.side = THREE.DoubleSide; if (strapM.bumpMap) { strapM.bumpMap = strapM.bumpMap.clone(); strapM.bumpMap.repeat.set(1, 1); } }
  const stitchM = M({ color: strapC.stitch || '#efe6d2', roughness: 0.85, sheen: 0.6, sheenColor: '#ffffff' });
  const holeM = M({ color: '#0c0a09', roughness: 1 });
  const linkB = isBracelet ? metal(spec.metal, { brushed: true }) : null;
  const linkP = isBracelet ? metal(spec.metal) : null;
  let wrist = 17, axes = wristAxes(17);
  const strapTh = isBracelet ? 0.38 : sp.type === 'rubber' ? 0.42 : 0.36;
  const disposeStrap = () => { strap.traverse((o) => { if (o.isMesh && o.userData.own) o.geometry.dispose(); }); strap.clear(); };
  const buildStrap = () => {
    disposeStrap();
    axes = wristAxes(wrist);
    const cz = -axes.az, own = (o) => { o.userData.own = true; return o; };
    const pieces = [{ side: 1, end: 2.32, tail: false }, { side: -1, end: 2.62, tail: true }];
    for (const pc of pieces) {
      const curve = strapPath(sb, axes, pc.side, pc.end, strapTh);
      const Lc = curve.getLength();
      if (isBracelet) {
        const pitch = 0.62, n = Math.max(4, Math.floor((Lc - 0.15) / pitch));
        const { frames } = sweep(curve, () => spec.lugW, () => strapTh, cz, 60, 4);
        const linkG = (w, th, r) => {
          const sh = new THREE.Shape();
          sh.moveTo(-w / 2 + r, -th / 2); sh.lineTo(w / 2 - r, -th / 2); sh.quadraticCurveTo(w / 2, -th / 2, w / 2, -th / 2 + r);
          sh.lineTo(w / 2, th / 2 - r); sh.quadraticCurveTo(w / 2, th / 2, w / 2 - r, th / 2); sh.lineTo(-w / 2 + r, th / 2);
          sh.quadraticCurveTo(-w / 2, th / 2, -w / 2, th / 2 - r); sh.lineTo(-w / 2, -th / 2 + r); sh.quadraticCurveTo(-w / 2, -th / 2, -w / 2 + r, -th / 2);
          const g = new THREE.ExtrudeGeometry(sh, { depth: pitch * 0.9 - 0.06, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025, bevelSegments: 3, curveSegments: 8 });
          g.translate(0, 0, -(pitch * 0.9 - 0.06) / 2);
          g.rotateX(-Math.PI / 2);   // estrusione lungo Y (tangente), spessore lungo Z (normale)
          return g;
        };
        const centerG = linkG(spec.lugW * 0.34, strapTh * 1.12, strapTh * 0.5);
        const outerG = linkG(spec.lugW * 0.3, strapTh, strapTh * 0.42);
        const cI = own(new THREE.InstancedMesh(centerG, linkP, n)), oI = own(new THREE.InstancedMesh(outerG, linkB, n * 2));
        for (let k = 0; k < n; k++) {
          const s = 0.15 + pitch * (k + 0.5), f = frameAt(frames, s), w = spec.lugW * lerp(1, 0.84, s / Lc);
          cI.setMatrixAt(k, basisMatrix(f, new V3(0, 0, 0.012), new V3(w / spec.lugW, 1, 1)));
          oI.setMatrixAt(2 * k, basisMatrix(f, new V3(w * 0.335, 0, 0), new V3(w / spec.lugW, 1, 1)));
          oI.setMatrixAt(2 * k + 1, basisMatrix(f, new V3(-w * 0.335, 0, 0), new V3(w / spec.lugW, 1, 1)));
        }
        cI.castShadow = oI.castShadow = true; cI.receiveShadow = oI.receiveShadow = true;
        strap.add(cI, oI);
        if (!pc.tail) {
          const f = frameAt(frames, Lc - 0.9), cl = own(new THREE.Mesh(new RoundedBoxGeometry(spec.lugW * 0.86, 2.0, strapTh * 1.25, 3, 0.08), linkP));
          cl.applyMatrix4(basisMatrix(f, new V3(0, 0, 0.04))); cl.castShadow = true; strap.add(cl);
        }
        continue;
      }
      const w0 = spec.lugW, w1 = spec.lugW * (sp.taper || 0.82), tipL = 0.95;
      const wFn = (s) => { const d = s * Lc; let w = lerp(w0, w1, s); if (pc.tail && d > Lc - tipL) w *= Math.sqrt(Math.max(0.02, 1 - ((d - (Lc - tipL)) / tipL) ** 2)); return w; };
      const tFn = (s) => { const d = s * Lc; let t = strapTh * (1 + 0.18 * Math.exp(-d * 1.2)); if (pc.tail && d > Lc - tipL) t *= lerp(1, 0.75, (d - (Lc - tipL)) / tipL); return t; };
      const { g, frames } = sweep(curve, wFn, tFn, cz, 180, 28, sp.type === 'rubber' ? 3.2 : 4.5);
      const m = own(new THREE.Mesh(g, strapM)); m.castShadow = m.receiveShadow = true; strap.add(m);
      // cuciture lungo i bordi (pelle)
      if (sp.type !== 'rubber') {
        const step = 0.13, n0 = Math.floor((Lc - (pc.tail ? tipL + 0.2 : 0.5)) / step);
        const stG = new THREE.CapsuleGeometry(0.016, 0.07, 2, 6);
        const inst = own(new THREE.InstancedMesh(stG, stitchM, n0 * 2));
        for (let k = 0; k < n0; k++) {
          const s = 0.35 + k * step, f = frameAt(frames, s);
          for (const e of [1, -1]) inst.setMatrixAt(2 * k + (e > 0 ? 0 : 1), basisMatrix(f, new V3(e * (f.w / 2 - 0.13), 0, f.th / 2 - 0.004)));
        }
        strap.add(inst);
      }
      if (pc.tail) {
        // fori per l'ardiglione
        const hG = new THREE.CircleGeometry(0.06, 20);
        for (let k = 0; k < 5; k++) {
          const s = Lc - tipL - 0.35 - k * 0.62, f = frameAt(frames, s);
          const h = own(new THREE.Mesh(hG, holeM)); h.applyMatrix4(basisMatrix(f, new V3(0, 0, f.th / 2 + 0.004))); strap.add(h);
        }
      } else {
        // fibbia ad ardiglione e passante
        const f = frameAt(frames, Lc - 0.05);
        const bw = f.w / 2 + 0.16, bl = 1.35;
        const pts = [[-bw, -0.05], [-bw, bl - 0.3], [-bw + 0.25, bl], [bw - 0.25, bl], [bw, bl - 0.3], [bw, -0.05]].map(([x, y]) => new V3(x, y, 0));
        const frame = new THREE.CatmullRomCurve3([...pts, new V3(0, -0.12, 0)], true, 'catmullrom', 0.1);
        const bk = new THREE.Group();
        bk.add(own(new THREE.Mesh(new THREE.TubeGeometry(frame, 80, 0.08, 12, true), caseP)));
        const bar = own(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, bw * 2, 12).rotateZ(Math.PI / 2), caseP)); bk.add(bar);
        const prong = own(new THREE.Mesh(new THREE.CapsuleGeometry(0.035, bl - 0.15, 4, 10), caseP)); prong.position.set(0, bl / 2 - 0.02, 0.05); bk.add(prong);
        bk.traverse((o) => { if (o.isMesh) o.castShadow = true; });
        bk.applyMatrix4(basisMatrix(f, new V3(0, 0, 0)));
        strap.add(bk);
        const kf = frameAt(frames, Lc - 0.75);
        const kp = new THREE.CatmullRomCurve3([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => new V3(x * (kf.w / 2 + 0.05), 0, z * (kf.th / 2 + 0.05))), true, 'catmullrom', 0.2);
        const keeper = own(new THREE.Mesh(new THREE.TubeGeometry(kp, 48, 0.05, 8, true), strapM));
        keeper.scale.set(1, 3.2, 1);
        keeper.applyMatrix4(basisMatrix(kf));
        keeper.castShadow = true; strap.add(keeper);
      }
    }
    // l'anello poggia a terra: il punto più basso del polso tocca y = 0
    root.position.y = axes.ay + strapTh;
    content.position.z = axes.az;
  };
  buildStrap();

  // ombra a terra sotto il punto più basso
  const api = {
    spec, root, spin, content, head, strap, layers: L, mats, dialM, dialU,
    get axes() { return axes; }, strapTh,
    explode: 0, strapDrop: 0,
    setWrist(C) { wrist = C; buildStrap(); api.setStrapDrop(api.strapDrop); },
    get wrist() { return wrist; },
    /** Ricolora il quadrante: prepara la seconda texture; poi si anima dialU.uSweep 0 → 1 e si chiama commitDial. */
    aimDial(i) { dialU.uMap2.value = getDialTex(i); dialU.uSweep.value = 0; dialIndex = i; },
    commitDial() { dialM.map = dialU.uMap2.value; dialU.uSweep.value = 0; finish(spec.dials[dialIndex]); },
    setDial(i) { api.aimDial(i); api.commitDial(); },
    get dialIndex() { return dialIndex; },
    setStrap(i) {
      strapIndex = i; const c = sp.colors[i];
      if (isBracelet) {
        linkB.color.set(c.color); linkP.color.set(c.center || c.color);
      } else { strapM.color.set(c.color); strapM.sheenColor.set(shade(c.color, 0.35)); stitchM.color.set(c.stitch || '#efe6d2'); }
    },
    strapColorTarget(i) { const c = sp.colors[i]; return isBracelet ? [linkB.color, new THREE.Color(c.color), linkP.color, new THREE.Color(c.center || c.color)] : [strapM.color, new THREE.Color(c.color), stitchM.color, new THREE.Color(c.stitch || '#efe6d2')]; },
    get strapIndex() { return strapIndex; },
    /** Lancette all'ora vera. */
    setTime(d) {
      const ms = d.getMilliseconds(), s = d.getSeconds() + Math.floor(ms / 125) * 0.125, m = d.getMinutes() + s / 60, h = (d.getHours() % 12) + m / 60;
      hourH.rotation.z = -h / 12 * TAU;
      minH.rotation.z = -m / 60 * TAU;
      if (secH) secH.rotation.z = spec.chrono ? 0 : -s / 60 * TAU;
      if (subS) subS.rotation.z = -s / 60 * TAU;
      if (subM) subM.rotation.z = 0;
      if (gmtH) { const uh = d.getUTCHours() + d.getUTCMinutes() / 60; gmtH.rotation.z = -uh / 24 * TAU; }
    },
    /** Bilanciere a 4 Hz (o 3 Hz), ruote del treno e massa oscillante. */
    update(t) {
      mv.balW.rotation.z = Math.sin(t * TAU * (spec.hz || 4)) * 3.4;
      for (const s of mv.spinners) s.m.rotation.z = -t * s.speed;
      if (mv.rotor) mv.rotor.rotation.z = Math.sin(t * 0.7) * 2.2 + t * 0.15;
    },
    setExplode(e) {
      api.explode = e;
      const k = e * (spec.H / 1.2 + 0.4);
      const off = { back: -2.8, rotor: -2.25, bridges: -1.7, balance: -1.45, wheels: -1.05, plate: -0.55, mid: 0, dial: 0.55, hands: 0.95, top: 1.45 };
      for (const [n, g] of Object.entries(L)) g.position.z = (off[n] || 0) * k;
    },
    setStrapDrop(k) {
      api.strapDrop = k;
      strap.position.y = -k * 9; strap.visible = k < 0.999;
    },
    /** Punti dei pezzi per le etichette dell'esploso (nel sistema dell'orologio). */
    anchors() {
      const Rm = R * 0.78;
      const P = (layer, x, y, z) => { const v = new V3(x, y, z); v.z += L[layer] ? L[layer].position.z : 0; return v; };
      return {
        back: P('back', R * 0.7, -R * 0.55, 0.02),
        rotor: mv.rotor ? P('rotor', -Rm * 0.6, Rm * 0.55, zb) : P('bridges', Rm * 0.36, Rm * 0.3, zb + 0.05),
        balance: P('balance', -Rm * 0.36, -Rm * 0.5, zb + 0.15),
        bridges: P('bridges', Rm * 0.75, Rm * 0.2, zb + 0.1),
        plate: P('plate', -Rm * 0.85, Rm * 0.2, zd - 0.1),
        dial: P('dial', Rd * 0.7, Rd * 0.6, zd),
      };
    },
    zd, zb, H,
  };
  api.setTime(new Date());
  return api;
}
