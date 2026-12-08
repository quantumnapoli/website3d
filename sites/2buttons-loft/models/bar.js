// Il bar del loft: bancone a isola con il fronte cannettato (rosso o blu secondo il mood), piano in marmo,
// pedana e corrimano in ottone, sgabelli; dietro, la parete delle bottiglie: pannello in onice retroilluminato,
// mensole in vetro con LED e una vetrina essenziale: solo i cinque spiriti dei quattro cocktail del menu e i loro
// bicchieri (bottiglie senza marchi). In prima fila le bottiglie "di servizio" che il barman prende per i cocktail.
// Accanto, la console DJ: due giradischi con il disco che gira, un mixer vero con fader, crossfader e manopole che
// si trascinano direttamente nel 3D, misuratori a LED, una cassa con il woofer che pulsa sui bassi.
import * as THREE from 'three';
import { rbox, lathe, rcyl, cyl, sph, torus, mk, group, canvasTex, rng, merge, at } from '../clay.js';

/* ---------------- ingredienti (colori del liquido) ---------------- */
export const INGREDIENTS = {
  gin: { name: 'Gin', liquid: '#e9f4f4', clear: true, label: ['GIN', 'London dry'], paper: '#f1efe8', ink: '#16324a', shape: 'tall' },
  vodka: { name: 'Vodka', liquid: '#f2f5f7', clear: true, label: ['VODKA', 'Grain'], paper: '#e9edf2', ink: '#111216', shape: 'slim' },
  rum: { name: 'White rum', liquid: '#f3efe2', clear: true, label: ['RUM', 'Blanco'], paper: '#f4e7cf', ink: '#5b2a12', shape: 'squat' },
  tequila: { name: 'Tequila', liquid: '#f2ead0', clear: true, label: ['TEQUILA', 'Blanco'], paper: '#ece7da', ink: '#21452f', shape: 'stout' },
  whisky: { name: 'Whisky', liquid: '#b8661c', label: ['WHISKY', 'Bourbon'], paper: '#1d1d22', ink: '#e2b76a', shape: 'square' },
  vermouth: { name: 'Red vermouth', liquid: '#6e1418', label: ['VERMOUTH', 'Rosso'], paper: '#efe6d6', ink: '#7a1f24', shape: 'slim' },
  bitter: { name: 'Bitter', liquid: '#d3141f', label: ['BITTER', 'Aperitivo'], paper: '#f7f2ea', ink: '#c8141f', shape: 'tall' },
  prosecco: { name: 'Prosecco', liquid: '#f1e2a0', clear: true, label: ['PROSECCO', 'Brut'], paper: '#f6f1e2', ink: '#3b3a22', shape: 'wine' },
  coffee: { name: 'Coffee liqueur', liquid: '#2a140a', label: ['CAFÉ', 'Liqueur'], paper: '#2a1a12', ink: '#e8c99a', shape: 'squat' },
  elder: { name: 'Elderflower', liquid: '#ece6a4', clear: true, label: ['SAMBUCO', 'Fiori'], paper: '#eef3e0', ink: '#4a6a2a', shape: 'slim' },
  triple: { name: 'Triple sec', liquid: '#f6e9c8', clear: true, label: ['TRIPLE SEC', 'Orange'], paper: '#f29a2e', ink: '#2a1408', shape: 'stout' },
};
// le undici bottiglie degli otto cocktail del menu: sono le sole che si vedono
export const HERO_ORDER = ['gin', 'vermouth', 'bitter', 'whisky', 'rum', 'tequila', 'triple', 'vodka', 'coffee', 'prosecco', 'elder'];

/* ---------------- profili delle bottiglie ---------------- */
const SHAPES = {
  tall: [[0, 0], [0.04, 0], [0.042, 0.008], [0.042, 0.21], [0.038, 0.235], [0.016, 0.262], [0.014, 0.31], [0.0155, 0.316], [0, 0.318]],
  squat: [[0, 0], [0.05, 0], [0.052, 0.01], [0.052, 0.15], [0.044, 0.178], [0.017, 0.2], [0.015, 0.252], [0.0165, 0.258], [0, 0.26]],
  slim: [[0, 0], [0.034, 0], [0.036, 0.008], [0.036, 0.22], [0.026, 0.27], [0.012, 0.3], [0.011, 0.352], [0.0125, 0.357], [0, 0.358]],
  stout: [[0, 0], [0.045, 0], [0.048, 0.012], [0.048, 0.13], [0.043, 0.158], [0.018, 0.19], [0.017, 0.246], [0.0185, 0.252], [0, 0.254]],
  wine: [[0, 0], [0.043, 0], [0.045, 0.01], [0.045, 0.15], [0.04, 0.19], [0.02, 0.25], [0.0155, 0.275], [0.015, 0.325], [0.0175, 0.33], [0, 0.332]],
};
const SHAPE_H = { wine: 0.332, tall: 0.318, squat: 0.26, slim: 0.358, stout: 0.254, square: 0.3 };
const CAP_Y = { wine: 0.322, tall: 0.31, squat: 0.25, slim: 0.35, stout: 0.246, square: 0.29 };
const BODY_R = { wine: 0.045, tall: 0.042, squat: 0.052, slim: 0.036, stout: 0.048, square: 0.045 };
const BODY_H = { wine: 0.15, tall: 0.21, squat: 0.15, slim: 0.22, stout: 0.13, square: 0.2 };

function shapeGeo(kind, inset = 0, fill = 1) {
  if (kind === 'square') {
    const w = 0.09 - inset * 2, d = 0.065 - inset * 2, h = 0.2 * fill;
    return merge([at(rbox(w, h, d, 0.012, 3), [0, h / 2 + inset, 0]), ...(fill >= 1 ? [at(cyl(0.017 - inset, 0.024 - inset, 0.05, 20), [0, 0.225, 0]), at(cyl(0.014 - inset, 0.014 - inset, 0.05, 16), [0, 0.27, 0])] : [])]);
  }
  const p = SHAPES[kind];
  if (!inset) return lathe(p, 36);
  // liquido: il profilo ristretto, tagliato all'altezza del riempimento
  const top = p[p.length - 1][1] * fill;
  const q = [];
  for (let i = 0; i < p.length; i++) {
    const [r, y] = p[i];
    if (y > top) { const [r0, y0] = p[i - 1]; const k = (top - y0) / (y - y0); q.push([Math.max(0, r0 + (r - r0) * k - inset), top]); break; }
    q.push([Math.max(0, r - inset), Math.max(inset, y)]);
  }
  q.push([0, q[q.length - 1][1]]);
  return lathe(q, 32);
}

/* ---------------- texture ---------------- */
function labelTexture(ing) {
  return canvasTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = ing.paper; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = ing.ink; ctx.globalAlpha = 0.5; ctx.lineWidth = 2; ctx.strokeRect(10, 10, w - 20, h - 20); ctx.globalAlpha = 1;
    ctx.fillStyle = ing.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const word = ing.label[0];
    ctx.font = `700 ${word.length > 7 ? 26 : 34}px Gatega, system-ui, sans-serif`;
    ctx.fillText(word, w / 2, h * 0.44);
    ctx.font = '400 15px Gatega, system-ui, sans-serif'; ctx.globalAlpha = 0.8;
    ctx.fillText(ing.label[1], w / 2, h * 0.74);
  });
}
function onyxTexture() {
  // onice retroilluminato: venature calde che si piegano, centro più chiaro
  const R = rng(31);
  return canvasTex(1024, 512, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h * 0.55, 10, w / 2, h * 0.55, w * 0.62);
    g.addColorStop(0, '#fff3d6'); g.addColorStop(0.5, '#f6c37a'); g.addColorStop(1, '#c8742c');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      ctx.strokeStyle = `rgba(${150 + R() * 80},${70 + R() * 50},${20 + R() * 20},${0.06 + R() * 0.16})`;
      ctx.lineWidth = 1 + R() * 7;
      ctx.beginPath();
      let x = R() * w, y = R() * h; ctx.moveTo(x, y);
      for (let k = 0; k < 6; k++) { const nx = x + (R() - 0.3) * 260, ny = y + (R() - 0.5) * 120; ctx.quadraticCurveTo(x + (R() - 0.5) * 160, y + (R() - 0.5) * 160, nx, ny); x = nx; y = ny; }
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) { ctx.fillStyle = `rgba(255,240,210,${R() * 0.08})`; ctx.beginPath(); ctx.ellipse(R() * w, R() * h, 40 + R() * 120, 10 + R() * 40, R() * 3, 0, Math.PI * 2); ctx.fill(); }
  });
}
function marbleTexture() {
  const R = rng(12);
  return canvasTex(1024, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f1efea'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) {
      ctx.strokeStyle = `rgba(120,118,125,${0.05 + R() * 0.22})`; ctx.lineWidth = 0.6 + R() * 2.2;
      ctx.beginPath(); let x = R() * w, y = R() * h; ctx.moveTo(x, y);
      for (let k = 0; k < 5; k++) { const nx = x + (R() - 0.2) * 220, ny = y + (R() - 0.5) * 70; ctx.quadraticCurveTo(x + (R() - 0.5) * 90, y + (R() - 0.5) * 90, nx, ny); x = nx; y = ny; }
      ctx.stroke();
    }
  });
}
function platterTexture() {
  return canvasTex(256, 256, (ctx, w) => {
    ctx.fillStyle = '#141418'; ctx.fillRect(0, 0, w, w);
    ctx.translate(w / 2, w / 2);
    for (let r = 20; r < 124; r += 4) { ctx.strokeStyle = `rgba(255,255,255,${0.04 + (r % 12 === 0 ? 0.05 : 0)})`; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); }
    ctx.fillStyle = '#f3f2ee'; ctx.fillRect(-3, -122, 6, 34);
    ctx.fillStyle = '#26262c'; ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill();
  });
}

/* ---------------- materiali del bar ---------------- */
export function barMaterials() {
  const glass = new THREE.MeshPhysicalMaterial({ color: '#cfe0e6', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.46, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.6, depthWrite: false });
  const glassTint = new THREE.MeshPhysicalMaterial({ color: '#bfe0d8', roughness: 0.05, transparent: true, opacity: 0.48, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.6, depthWrite: false });
  return {
    glass, glassTint,
    // bordo e fondo dei bicchieri: quasi pieni, così il vetro si legge anche sul marmo chiaro
    glassRim: new THREE.MeshPhysicalMaterial({ color: '#f4fbff', roughness: 0.06, transparent: true, opacity: 0.9, clearcoat: 1, envMapIntensity: 1.8 }),
    glassBase: new THREE.MeshPhysicalMaterial({ color: '#b9cfd8', roughness: 0.08, transparent: true, opacity: 0.72, clearcoat: 1, envMapIntensity: 1.6 }),
    shelfGlass: new THREE.MeshPhysicalMaterial({ color: '#e8f3f1', roughness: 0.08, transparent: true, opacity: 0.28, clearcoat: 1, depthWrite: false }),
    brass: new THREE.MeshStandardMaterial({ color: '#c99d52', roughness: 0.22, metalness: 1 }),
    marble: new THREE.MeshPhysicalMaterial({ map: marbleTexture(), roughness: 0.18, clearcoat: 0.8, clearcoatRoughness: 0.08 }),
    onyx: new THREE.MeshBasicMaterial({ map: onyxTexture(), color: new THREE.Color(1.45, 1.25, 1.05) }),
    leather: new THREE.MeshPhysicalMaterial({ color: '#1e1d22', roughness: 0.48, clearcoat: 0.4, clearcoatRoughness: 0.35 }),
    ledWarm: new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd7a0').multiplyScalar(4) }),
    ledMood: new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff3b47').multiplyScalar(4) }),
    platter: new THREE.MeshStandardMaterial({ map: platterTexture(), roughness: 0.35, metalness: 0.3 }),
    rubber: new THREE.MeshStandardMaterial({ color: '#111114', roughness: 0.85 }),
    cone: new THREE.MeshStandardMaterial({ color: '#202026', roughness: 0.75 }),
  };
}

/* ---------------- bottiglia (mesh singole, per le bottiglie di servizio) ---------------- */
const LABELS = new Map();
export function bottle(key, B, M) {
  const ing = INGREDIENTS[key];
  const kind = ing.shape;
  const g = new THREE.Group();
  const glassMat = ing.clear ? B.glassTint : B.glass;
  const shell = mk(shapeGeo(kind), glassMat, { parent: g, cast: false });
  shell.renderOrder = 2;
  const liq = mk(shapeGeo(kind, 0.004, 0.72), new THREE.MeshStandardMaterial({ color: ing.liquid, roughness: 0.15, emissive: ing.liquid, emissiveIntensity: ing.clear ? 0.05 : 0.22, transparent: !!ing.clear, opacity: ing.clear ? 0.35 : 1 }), { parent: g, cast: false });
  liq.renderOrder = 1;
  if (!LABELS.has(key)) LABELS.set(key, new THREE.MeshStandardMaterial({ map: labelTexture(ing), roughness: 0.6 }));
  const lr = BODY_R[kind] + 0.0015;
  if (kind === 'square') mk(new THREE.PlaneGeometry(0.07, 0.08), LABELS.get(key), { parent: g, pos: [0, 0.1, 0.0335], cast: false });
  else mk(new THREE.CylinderGeometry(lr, lr, BODY_H[kind] * 0.42, 28, 1, true, -1.1, 2.2), LABELS.get(key), { parent: g, pos: [0, BODY_H[kind] * 0.48, 0], cast: false });
  mk(cyl(0.017, 0.017, 0.03, 18), key === 'whisky' || key === 'coffee' || key === 'prosecco' ? B.brass : M.black, { parent: g, pos: [0, CAP_Y[kind] + 0.008, 0] });
  g.userData = { key, h: SHAPE_H[kind], neck: CAP_Y[kind], liquid: ing.liquid };
  return g;
}

/* ---------------- vetrina sulle mensole ---------------- */
// poche cose, ben distanziate: sulla mensola centrale una bottiglia per ciascuno dei cinque spiriti del menu,
// sopra e sotto i bicchieri che servono ai quattro cocktail (coppe, tumbler, highball)
function shelfDisplay(parent, B, M, shelvesY) {
  const [y0, y1, y2] = shelvesY.map((y) => y + 0.009);
  HERO_ORDER.forEach((key, i) => {
    const b = bottle(key, B, M);
    b.position.set(-1.3 + i * 0.26, y1, -0.08);
    b.rotation.y = (i - 5) * 0.05;
    parent.add(b);
  });
  const glasses = [
    ['wine', y2, [-1.0, -0.85, -0.7]], ['highball', y2, [0.74, 0.86]],
    ['rocks', y0, [-0.86, -0.74]], ['coupe', y0, [0.7, 0.86]],
  ];
  for (const [kind, y, xs] of glasses) for (const x of xs) {
    const m = mk(glassGeo(kind), B.glass, { parent, pos: [x, y, -0.06], cast: false });
    m.renderOrder = 2;
    glassTrim(kind, B, m);
  }
  // una caraffa d'acqua e un vaso di agrumi: il resto della mensola resta vuoto, sull'onice
  mk(lathe([[0, 0], [0.05, 0], [0.055, 0.02], [0.058, 0.14], [0.046, 0.2], [0.05, 0.22], [0, 0.22]], 36), B.glass, { parent, pos: [0.98, y0, -0.06], cast: false }).renderOrder = 2;
  const jar = group(parent, [-0.08, y2, -0.06]);
  mk(lathe([[0, 0], [0.07, 0], [0.072, 0.15], [0.06, 0.16], [0, 0.16]], 36), B.glass, { parent: jar, cast: false }).renderOrder = 2;
  const lemon = new THREE.MeshStandardMaterial({ color: '#f0c419', roughness: 0.55 });
  [[0.025, 0.035, 0.01], [-0.028, 0.035, -0.012], [0.004, 0.09, 0.006]].forEach(([x, y, z]) => mk(sph(0.032, 16, 12), lemon, { parent: jar, pos: [x, y, z], scale: [1, 0.9, 1] }));
}

/* ---------------- bicchieri ---------------- */
export const GLASSES = {
  wine: { p: [[0, 0], [0.037, 0], [0.037, 0.004], [0.006, 0.012], [0.0045, 0.085], [0.02, 0.096], [0.046, 0.126], [0.051, 0.16], [0.047, 0.2], [0.045, 0.21]], inner: [[0, 0.094], [0.018, 0.098], [0.043, 0.127], [0.048, 0.16], [0.044, 0.2]], top: 0.188, from: 0.094 },
  rocks: { p: [[0, 0], [0.042, 0], [0.044, 0.004], [0.046, 0.085], [0.0475, 0.09]], inner: [[0, 0.012], [0.038, 0.012], [0.041, 0.085]], top: 0.08 },
  highball: { p: [[0, 0], [0.032, 0], [0.034, 0.005], [0.036, 0.15], [0.037, 0.155]], inner: [[0, 0.01], [0.029, 0.01], [0.033, 0.15]], top: 0.142 },
  coupe: { p: [[0, 0], [0.036, 0], [0.036, 0.004], [0.006, 0.012], [0.004, 0.09], [0.02, 0.098], [0.05, 0.115], [0.062, 0.14], [0.064, 0.145]], inner: [[0, 0.096], [0.018, 0.1], [0.047, 0.116], [0.06, 0.142]], top: 0.138, from: 0.096 },
};
// raggio interno del bicchiere all'altezza y
export function innerR(kind, y) {
  const p = GLASSES[kind].inner;
  if (y <= p[0][1]) return p[0][0];
  for (let i = 1; i < p.length; i++) if (y <= p[i][1]) { const k = (y - p[i - 1][1]) / (p[i][1] - p[i - 1][1]); return p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k; }
  return p[p.length - 1][0];
}
export function glassGeo(kind) { return lathe(GLASSES[kind].p, 40); }
// bordo lucido in cima e, nei bicchieri senza stelo, un fondo spesso: sono loro a far leggere il vetro
export function glassTrim(kind, B, parent) {
  const P = GLASSES[kind].p, [rTop, yTop] = P[P.length - 1];
  const rim = new THREE.Mesh(new THREE.TorusGeometry(rTop, 0.0022, 8, 44).rotateX(Math.PI / 2), B.glassRim);
  rim.position.y = yTop; rim.renderOrder = 5; rim.castShadow = false; parent.add(rim);
  if (!GLASSES[kind].from) { const base = new THREE.Mesh(new THREE.CylinderGeometry(P[1][0] - 0.002, P[1][0] - 0.003, 0.011, 36), B.glassBase); base.position.y = 0.0058; base.renderOrder = 2; base.castShadow = false; parent.add(base); }
  else { const foot = new THREE.Mesh(new THREE.CylinderGeometry(P[1][0], P[1][0], 0.004, 36), B.glassBase); foot.position.y = 0.002; foot.renderOrder = 2; foot.castShadow = false; parent.add(foot); const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.0046, 0.006, GLASSES[kind].from - 0.012, 12), B.glassBase); stem.position.y = 0.012 + (GLASSES[kind].from - 0.012) / 2; stem.renderOrder = 2; stem.castShadow = false; parent.add(stem); }
}
export function liquidGeo(kind) {
  const p = GLASSES[kind].inner;
  return lathe([[0, p[0][1]], ...p.slice(1)], 36);
}

/* ---------------- sgabello da bar ---------------- */
function barStool(M, B) {
  const g = new THREE.Group();
  mk(rcyl(0.2, 0.02, 0.01, 40), B.brass, { parent: g });
  mk(cyl(0.025, 0.03, 0.72, 16), M.black, { parent: g, pos: [0, 0.37, 0] });
  mk(torus(0.17, 0.011, 10, 40), B.brass, { parent: g, pos: [0, 0.3, 0], rot: [Math.PI / 2, 0, 0] });
  mk(lathe([[0, 0], [0.18, 0], [0.2, 0.02], [0.205, 0.05], [0.19, 0.075], [0, 0.08]], 40), B.leather, { parent: g, pos: [0, 0.72, 0] });
  mk(rbox(0.32, 0.18, 0.04, 0.02, 3), B.leather, { parent: g, pos: [0, 0.92, -0.17], rot: [-0.12, 0, 0] });
  return g;
}

/* =========================== il bar =========================== */
// origine: centro del bar a terra; +z verso chi guarda (lato clienti), -z la parete delle bottiglie
export function buildBar(M, B) {
  const g = new THREE.Group();
  const W = 3.8;

  /* ---- parete delle bottiglie ---- */
  const wall = group(g, [0, 0, -0.55]);
  // mobile basso con ante nere e zoccolo LED
  mk(rbox(W, 0.88, 0.46, 0.02, 4), M.black, { parent: wall, pos: [0, 0.44, 0] });
  for (let i = 0; i < 6; i++) mk(rbox(W / 6 - 0.02, 0.74, 0.015, 0.01, 2), M.blackMatte, { parent: wall, pos: [-W / 2 + (i + 0.5) * (W / 6), 0.46, 0.236] });
  mk(rbox(W + 0.04, 0.04, 0.5, 0.012, 3), B.marble, { parent: wall, pos: [0, 0.9, 0] });
  // pannello in onice retroilluminato e cornice in ottone
  const onyx = mk(new THREE.PlaneGeometry(W - 0.12, 1.56), B.onyx, { parent: wall, pos: [0, 1.72, -0.2], cast: false, receive: false });
  onyx.userData.noAO = true;
  mk(rbox(W, 1.68, 0.06, 0.02, 3), M.black, { parent: wall, pos: [0, 1.72, -0.25] });
  for (const x of [-W / 2 + 0.03, W / 2 - 0.03]) mk(rbox(0.05, 1.74, 0.42, 0.012, 3), M.black, { parent: wall, pos: [x, 1.77, -0.02] });
  for (const x of [-0.5, 0.5]) mk(cyl(0.012, 0.012, 1.6, 12), B.brass, { parent: wall, pos: [x, 1.72, 0.17] });
  mk(rbox(W + 0.04, 0.08, 0.46, 0.015, 3), M.black, { parent: wall, pos: [0, 2.62, -0.02] });
  // mensole di vetro con il filo LED davanti
  const shelvesY = [1.26, 1.66, 2.06];
  for (const y of shelvesY) {
    mk(rbox(W - 0.1, 0.018, 0.34, 0.006, 2), B.shelfGlass, { parent: wall, pos: [0, y, -0.02], cast: false });
    mk(rbox(W - 0.12, 0.008, 0.012, 0.003, 2), B.ledWarm, { parent: wall, pos: [0, y - 0.012, 0.15], cast: false, receive: false });
  }
  // faretti sotto il cappello
  for (let i = 0; i < 7; i++) mk(cyl(0.025, 0.025, 0.01, 18), B.ledWarm, { parent: wall, pos: [-W / 2 + 0.28 + i * ((W - 0.56) / 6), 2.575, 0.05], cast: false, receive: false });
  shelfDisplay(wall, B, M, shelvesY);
  // bottiglie di servizio in prima fila sul piano del mobile: si muovono per i cocktail
  const heroes = {};
  HERO_ORDER.forEach((key, i) => {
    const b = bottle(key, B, M);
    b.position.set(-1.05 + i * 0.21, 0.92, 0.1);
    b.userData.home = b.position.clone();
    b.userData.dynamic = true;
    wall.add(b);
    heroes[key] = b;
  });

  /* ---- bancone ---- */
  const counter = group(g, [0, 0, 0.65]);
  const CH = 1.06, CD = 0.62;
  mk(rbox(W, CH - 0.06, CD - 0.08, 0.03, 4), M.black, { parent: counter, pos: [0, (CH - 0.06) / 2, -0.02] });
  // fronte cannettato (colore del mood)
  const flute = [];
  const fw = 0.05, n = Math.floor((W - 0.06) / fw);
  for (let i = 0; i < n; i++) flute.push(at(new THREE.CylinderGeometry(fw / 2, fw / 2, CH - 0.2, 14, 1, false, -Math.PI / 2, Math.PI), [-W / 2 + 0.03 + (i + 0.5) * fw, (CH - 0.2) / 2 + 0.1, CD / 2 - 0.06]));
  mk(merge(flute), M.redPanel, { parent: counter });
  // piano in marmo sporgente, filo LED sotto il bordo, zoccolo e poggiapiedi in ottone
  mk(rbox(W + 0.12, 0.05, CD + 0.1, 0.018, 4), B.marble, { parent: counter, pos: [0, CH - 0.025, 0.02] });
  mk(rbox(W + 0.06, 0.01, 0.012, 0.004, 2), B.ledMood, { parent: counter, pos: [0, CH - 0.06, CD / 2 + 0.05], cast: false, receive: false });
  mk(rbox(W, 0.1, 0.05, 0.02, 3), M.black, { parent: counter, pos: [0, 0.05, CD / 2 - 0.08] });
  const rail = [];
  for (const x of [-W / 2 + 0.2, 0, W / 2 - 0.2]) rail.push(at(cyl(0.01, 0.01, 0.16, 10), [x, 0.2, CD / 2 + 0.02], [Math.PI / 2, 0, 0]));
  mk(merge(rail), B.brass, { parent: counter });
  mk(cyl(0.018, 0.018, W - 0.2, 20), B.brass, { parent: counter, pos: [0, 0.2, CD / 2 + 0.1], rot: [0, 0, Math.PI / 2] });
  // lato del barman: piano di lavoro più basso
  mk(rbox(W - 0.1, 0.03, 0.2, 0.01, 2), M.steel, { parent: counter, pos: [0, 0.86, -CD / 2 + 0.06] });

  // strumenti sul piano
  const topY = CH;
  const tools = group(counter, [0, topY, 0]);
  const shaker = group(tools, [-0.62, 0, -0.1]);
  const tin = mk(lathe([[0, 0], [0.042, 0], [0.044, 0.006], [0.05, 0.17], [0.051, 0.175], [0, 0.175]], 40), M.chrome, { parent: shaker });
  const cap = group(shaker, [0, 0.175, 0]);
  mk(lathe([[0, 0], [0.047, 0], [0.04, 0.06], [0.02, 0.085], [0.016, 0.1], [0.018, 0.105], [0, 0.11]], 36), M.chrome, { parent: cap });
  shaker.userData = { tin, cap, dynamic: true };
  const mixGlass = group(tools, [-0.3, 0, -0.12]);
  // vaso di mescola in acciaio, opaco: quello che ci si versa dentro non si vede (come lo shaker)
  mk(lathe([[0, 0], [0.046, 0], [0.05, 0.01], [0.052, 0.15], [0.055, 0.155], [0.054, 0.162], [0, 0.162]], 40), M.steel, { parent: mixGlass });
  mk(torus(0.0535, 0.0035, 8, 44), B.brass, { parent: mixGlass, pos: [0, 0.158, 0], rot: [Math.PI / 2, 0, 0] });
  mk(cyl(0.05, 0.05, 0.012, 36), M.black, { parent: mixGlass, pos: [0, 0.006, 0] });
  const spoon = mk(cyl(0.003, 0.003, 0.3, 8), M.silver, { parent: mixGlass, pos: [0.015, 0.16, 0], rot: [0, 0, 0.12] });
  mixGlass.userData = { spoon, dynamic: true };
  const jigger = mk(lathe([[0, 0], [0.018, 0], [0.024, 0.04], [0.008, 0.045], [0.008, 0.05], [0.024, 0.055], [0.018, 0.085], [0, 0.085]], 28), B.brass, { parent: tools, pos: [-0.1, 0, -0.14] });
  jigger.userData.dynamic = true;
  // agrumi in una ciotola
  const bowl = group(tools, [0.95, 0, -0.08]);
  mk(lathe([[0, 0], [0.05, 0], [0.09, 0.04], [0.1, 0.06], [0.098, 0.062]], 36), M.white, { parent: bowl });
  const fruitMat = { lime: new THREE.MeshStandardMaterial({ color: '#7cc23a', roughness: 0.55 }), orange: new THREE.MeshStandardMaterial({ color: '#f08a1c', roughness: 0.55 }) };
  [[0.03, 0.06, 0.02, 'lime'], [-0.035, 0.065, 0.01, 'orange'], [0, 0.07, -0.04, 'lime'], [0.02, 0.1, -0.005, 'orange']].forEach(([x, y, z, k]) => mk(sph(0.032, 18, 14), fruitMat[k], { parent: bowl, pos: [x, y, z], scale: [1, 0.92, 1] }));
  // tonica e soda da versare, un lime
  const small = {};
  small.tonic = mk(lathe([[0, 0], [0.024, 0], [0.025, 0.1], [0.012, 0.135], [0.011, 0.16], [0, 0.16]], 24), B.glassTint, { parent: tools, pos: [0.3, 0, -0.16], cast: false });
  small.soda = mk(lathe([[0, 0], [0.026, 0], [0.027, 0.085], [0.013, 0.125], [0.012, 0.16], [0, 0.16]], 24), new THREE.MeshPhysicalMaterial({ color: '#dfeaf2', roughness: 0.06, transparent: true, opacity: 0.55, clearcoat: 1, depthWrite: false }), { parent: tools, pos: [0.44, 0, -0.18], cast: false });
  small.lime = mk(sph(0.03, 18, 12), fruitMat.lime, { parent: tools, pos: [0.66, 0.028, -0.14], scale: [1, 0.85, 1] });
  Object.entries(small).forEach(([k, o]) => { o.userData.dynamic = true; o.userData.home = o.position.clone(); o.userData.neck = { tonic: 0.16, soda: 0.16, lime: 0.03 }[k]; });
  // segnaposto del bicchiere servito
  const serve = new THREE.Vector3(-0.1, topY, 0.2);

  /* ---- sgabelli ---- */
  [-1.4, -0.7, 0, 0.7, 1.4].forEach((x, i) => { const s = barStool(M, B); s.position.set(x, 0, 1.38); s.rotation.y = Math.PI + (i - 2) * 0.07; g.add(s); });

  g.userData = { wall, counter, tools, heroes, shaker, mixGlass, jigger, small, serve, topY, fruitMat };
  return g;
}

/* =========================== la console DJ =========================== */
// origine: centro del tavolo a terra; il DJ (Massimo) sta a -z, i comandi si leggono da +z.
// Due giradischi con piatto, disco, braccio, display, pitch, CUE, PLAY, SYNC, ◀ ▶ e quattro pad del campionatore;
// accanto a ciascuno una cassetta di dischi da sfogliare. Al centro un mixer a due canali: GAIN, HI, MID, LOW e
// FILTER per canale, fader con misuratori a LED, MASTER, ECHO e SPACE, quattro pad degli effetti e il crossfader.
// Ai lati due casse. Tutto si muove dalla musica (main.js) e tutto si tocca: ogni comando ha un proxy con userData.djc.
const MOOD_LABEL = { soft: '#3461ff', hard: '#ff3b47', rock: '#f0c24a' };
export const DECK_COL = ['#3461ff', '#ff3b47']; // deck A blu, deck B rosso: i due bottoni di 2Buttons
export const PADS = [
  [['horn', 'HORN', '#3461ff'], ['scratch', 'SCRATCH', '#22c3ee'], ['laser', 'LASER', '#7b5cff'], ['clap', 'CLAP', '#19d38a']],
  [['riser', 'RISER', '#ff3b47'], ['siren', 'SIREN', '#ff8a1e'], ['rewind', 'REWIND', '#f0c24a'], ['crash', 'CRASH', '#ff4fb3']],
];
export const FXPADS = [['echo', 'ECHO'], ['wash', 'SPACE'], ['sweep', 'SWEEP'], ['roll', 'ROLL']];

function recordTexture(label, text) {
  return canvasTex(512, 512, (ctx, w) => {
    ctx.fillStyle = '#0c0c10'; ctx.beginPath(); ctx.arc(w / 2, w / 2, w / 2, 0, Math.PI * 2); ctx.fill();
    ctx.translate(w / 2, w / 2);
    for (let r = 96; r < 250; r += 3) { ctx.strokeStyle = `rgba(255,255,255,${0.035 + ((r * 7) % 5) * 0.012})`; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); }
    if (ctx.createConicGradient) {
      const g = ctx.createConicGradient(0.6, 0, 0);
      g.addColorStop(0, 'rgba(255,255,255,0.0)'); g.addColorStop(0.08, 'rgba(255,255,255,0.14)'); g.addColorStop(0.16, 'rgba(255,255,255,0.0)');
      g.addColorStop(0.5, 'rgba(255,255,255,0.0)'); g.addColorStop(0.58, 'rgba(255,255,255,0.14)'); g.addColorStop(0.66, 'rgba(255,255,255,0.0)'); g.addColorStop(1, 'rgba(255,255,255,0.0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 250, 0, Math.PI * 2); ctx.arc(0, 0, 92, 0, Math.PI * 2, true); ctx.fill('evenodd');
    }
    ctx.fillStyle = label; ctx.beginPath(); ctx.arc(0, 0, 92, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.78)'; ctx.font = '700 30px Fustat, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text.toUpperCase().slice(0, 11), 0, -34);
    ctx.fillRect(-28, 6, 56, 3);
    ctx.fillStyle = '#f3f2ee'; ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
  }, { aniso: 4 });
}
// copertina di un disco nella cassetta: colore del carattere, un disegno diverso per ogni pezzo, titolo e genere
function sleeveTexture(tr, i) {
  const col = MOOD_LABEL[tr.mood] || MOOD_LABEL.soft;
  return canvasTex(256, 256, (ctx, w) => {
    ctx.fillStyle = '#f3f2ee'; ctx.fillRect(0, 0, w, w);
    ctx.fillStyle = col;
    const k = i % 4;
    if (k === 0) { ctx.beginPath(); ctx.arc(w * 0.62, w * 0.42, w * 0.3, 0, Math.PI * 2); ctx.fill(); }
    else if (k === 1) for (let j = 0; j < 6; j++) ctx.fillRect(0, 18 + j * 26, w, 13);
    else if (k === 2) { ctx.beginPath(); ctx.moveTo(0, w * 0.75); ctx.lineTo(w, w * 0.12); ctx.lineTo(w, w * 0.75); ctx.fill(); }
    else { ctx.fillRect(w * 0.12, w * 0.1, w * 0.34, w * 0.34); ctx.fillRect(w * 0.54, w * 0.3, w * 0.34, w * 0.34); }
    ctx.fillStyle = '#131317'; ctx.fillRect(0, w * 0.76, w, w * 0.24);
    ctx.fillStyle = '#f3f2ee'; ctx.font = '700 30px Fustat, system-ui, sans-serif'; ctx.textBaseline = 'middle';
    ctx.fillText(tr.name.toUpperCase().slice(0, 12), 14, w * 0.84);
    ctx.fillStyle = col; ctx.font = '600 18px Fustat, system-ui, sans-serif'; ctx.fillText(`${tr.genre} · ${tr.bpm}`, 14, w * 0.94);
  }, { aniso: 4 });
}
// scritta su un tasto (testo o glifo disegnato)
function keyTexture(txt, fg = '#f3f2ee') {
  return canvasTex(128, 64, (ctx) => {
    ctx.fillStyle = fg; ctx.strokeStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const tri = (x, dir, s = 12) => { ctx.beginPath(); ctx.moveTo(x + dir * s, 32); ctx.lineTo(x - dir * s * 0.8, 32 - s); ctx.lineTo(x - dir * s * 0.8, 32 + s); ctx.closePath(); ctx.fill(); };
    if (txt === '>') tri(64, 1, 15);
    else if (txt === '>||') { tri(48, 1, 13); ctx.fillRect(70, 19, 7, 26); ctx.fillRect(83, 19, 7, 26); }
    else if (txt === '<') tri(64, -1);
    else { ctx.font = `700 ${txt.length > 5 ? 22 : 26}px Fustat, system-ui, sans-serif`; ctx.fillText(txt, 64, 34); }
  }, { aniso: 4 });
}
// il display di un deck: titolo, BPM con il pitch, battuta e una barra di fase che corre a tempo
function makeDisplay(deckName, col) {
  const c = document.createElement('canvas'); c.width = 384; c.height = 96;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const draw = ({ name = '', genre = '', bpm = 0, pitch = 0, on = false, bar = 0, step = 0, load = false }) => {
    ctx.fillStyle = '#05080c'; ctx.fillRect(0, 0, 384, 96);
    ctx.fillStyle = col; ctx.fillRect(0, 0, 8, 96);
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    ctx.fillStyle = on ? '#9af7c2' : '#5d6672'; ctx.font = '700 22px Fustat, system-ui, sans-serif'; ctx.fillText(deckName, 20, 30);
    ctx.fillStyle = '#f3f2ee'; ctx.font = '600 28px Fustat, system-ui, sans-serif'; ctx.fillText(load ? 'LOADING…' : name, 52, 31);
    ctx.fillStyle = '#9aa4b0'; ctx.font = '500 18px Fustat, system-ui, sans-serif';
    ctx.fillText(genre, 20, 58);
    ctx.textAlign = 'right'; ctx.fillStyle = '#f3f2ee'; ctx.font = '700 22px Fustat, system-ui, sans-serif';
    ctx.fillText(`${bpm.toFixed(1)} BPM`, 372, 58);
    ctx.fillStyle = Math.abs(pitch) > 0.05 ? '#f2cf5b' : '#5d6672'; ctx.font = '600 16px Fustat, system-ui, sans-serif';
    ctx.fillText(`${pitch >= 0 ? '+' : ''}${pitch.toFixed(1)}%`, 372, 30);
    // fase: 16 caselle, si accende quella del passo; a sinistra il numero di battuta
    ctx.textAlign = 'left'; ctx.fillStyle = '#9aa4b0'; ctx.font = '600 15px Fustat, system-ui, sans-serif'; ctx.fillText(on ? `${bar + 1}.${Math.floor(step / 4) + 1}` : '--', 20, 86);
    for (let i = 0; i < 16; i++) { ctx.fillStyle = on && i <= step ? (i % 4 === 0 ? col : '#9af7c2') : '#1c232c'; ctx.fillRect(84 + i * 18, 76, 14, 10); }
    tex.needsUpdate = true;
  };
  return { tex, draw };
}

export function djConsole(M, B, tracks = []) {
  const g = new THREE.Group();
  const TW = 2.9, TH = 0.92, TD = 0.8;
  mk(rbox(TW, TH, TD, 0.03, 4), M.black, { parent: g, pos: [0, TH / 2, 0] });
  // fronte a doghe con il LED del mood alla base, piano in alluminio spazzolato
  const nStrip = 30;
  for (let i = 0; i < nStrip; i++) mk(rbox(0.07, TH - 0.14, 0.02, 0.008, 2), M.blackMatte, { parent: g, pos: [-TW / 2 + 0.07 + i * ((TW - 0.14) / (nStrip - 1)), TH / 2 + 0.02, TD / 2 + 0.005] });
  mk(rbox(TW - 0.06, 0.012, 0.012, 0.004, 2), B.ledMood, { parent: g, pos: [0, 0.06, TD / 2 + 0.012], cast: false, receive: false });
  mk(rbox(TW - 0.02, 0.012, TD - 0.02, 0.004, 2), M.wallDark, { parent: g, pos: [0, TH + 0.002, 0] });
  const top = group(g, [0, TH + 0.008, 0]);
  const controls = [];
  const ctl = (parent, size, pos, djc) => {
    const p = mk(new THREE.BoxGeometry(...size), M.proxy, { parent, pos, cast: false, receive: false, dynamic: true });
    p.userData.noAO = true; p.userData.djc = djc; controls.push(p); return p;
  };
  const label = (parent, txt, w, h, pos, fg) => mk(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: keyTexture(txt, fg), transparent: true, toneMapped: false, depthWrite: false }), { parent, pos, rot: [-Math.PI / 2, 0, 0], cast: false, receive: false });
  const rubber = new THREE.MeshStandardMaterial({ color: '#2b2c33', roughness: 0.78 });
  const capMat = new THREE.MeshStandardMaterial({ color: '#f3f2ee', roughness: 0.4 });
  const ringGeo = new THREE.TorusGeometry(1, 0.08, 8, 36).rotateX(Math.PI / 2);
  // tasto quadrato in gomma con il suo anello di luce: il materiale della luce si accende da main.js
  const squareKey = (parent, x, z, s, ledCol) => {
    const k = mk(rbox(s, 0.016, s, s * 0.22, 3), rubber, { parent, pos: [x, 0.008, z], dynamic: true });
    const led = new THREE.MeshBasicMaterial({ color: new THREE.Color(ledCol).multiplyScalar(0.25), toneMapped: false });
    mk(rbox(s + 0.008, 0.004, s + 0.008, s * 0.25, 2), led, { parent, pos: [x, 0.002, z], cast: false, receive: false });
    return { k, led, col: new THREE.Color(ledCol) };
  };
  const knobGeo = rcyl(0.021, 0.022, 0.006, 24), knobSkirt = rcyl(0.026, 0.004, 0.0015, 28);
  const knobs = [];
  const knob = (parent, x, z, djc, capM = M.keycap, ring = null) => {
    mk(knobSkirt, M.black, { parent, pos: [x, 0, z] });
    const kn = mk(knobGeo, capM, { parent, pos: [x, 0.003, z] });
    mk(rbox(0.004, 0.004, 0.016, 0.001, 1), M.white, { parent: kn, pos: [0, 0.0235, -0.009] });
    if (ring) mk(ringGeo, ring, { parent: kn, pos: [0, 0.018, 0], scale: [0.0215, 0.02, 0.0215], cast: false });
    kn.userData.dynamic = true;
    knobs.push({ kn, djc });
    ctl(parent, [0.062, 0.026, 0.062], [x, 0.013, z], djc);
    return kn;
  };

  /* ---- i due giradischi ---- */
  const decks = [];
  const DX = 0.74;
  for (const [k, sx] of [[0, -1], [1, 1]]) {
    const col = DECK_COL[k];
    const d = group(top, [sx * DX, 0, 0]);
    mk(rbox(0.64, 0.05, 0.72, 0.02, 3), M.black, { parent: d, pos: [0, 0.025, 0] });
    mk(rbox(0.6, 0.004, 0.68, 0.015, 2), M.wallDark, { parent: d, pos: [0, 0.051, 0] });
    const o = (v) => v * sx; // dal centro della console verso l'esterno
    const P = group(d, [0, 0.052, 0]);
    // piatto e disco
    const plat = group(P, [o(-0.03), 0, -0.02]); plat.userData.dynamic = true;
    mk(rcyl(0.18, 0.02, 0.006, 60), M.silver, { parent: plat });
    // i punti dello stroboscopio sul bordo del piatto
    const dots = [];
    for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; dots.push(at(new THREE.BoxGeometry(0.006, 0.004, 0.004), [Math.cos(a) * 0.181, 0.012, Math.sin(a) * 0.181], [0, -a, 0])); }
    mk(merge(dots), M.black, { parent: plat, cast: false });
    const recMat = new THREE.MeshStandardMaterial({ map: recordTexture(MOOD_LABEL.soft, '2buttons'), roughness: 0.28, metalness: 0.2 });
    const vinyl = new THREE.MeshStandardMaterial({ color: '#0c0c10', roughness: 0.4 });
    const recGeo = new THREE.CylinderGeometry(0.162, 0.162, 0.005, 64);
    const rec = new THREE.Mesh(recGeo, [vinyl, recMat, vinyl]);
    rec.position.set(0, 0.0225, 0); rec.castShadow = false; rec.receiveShadow = true; plat.add(rec);
    mk(cyl(0.005, 0.005, 0.03, 10), M.silver, { parent: plat, pos: [0, 0.035, 0], cast: false });
    // il disco che vola: sale dal piatto e va nella cassetta, l'altro arriva dalla cassetta (main.js)
    const flyMat = new THREE.MeshStandardMaterial({ map: recMat.map, roughness: 0.28, metalness: 0.2 });
    const fly = new THREE.Mesh(recGeo, [vinyl, flyMat, vinyl]); fly.visible = false; fly.castShadow = false; d.add(fly);
    // anello di luce attorno al piatto
    const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(2), toneMapped: false });
    mk(torus(0.192, 0.004, 8, 60), ringMat, { parent: P, pos: [o(-0.03), 0.004, -0.02], rot: [Math.PI / 2, 0, 0], cast: false, receive: false });
    // braccio: perno in alto verso il mixer, testina che si posa sul disco
    const pv = [o(-0.255), 0, -0.25];
    mk(cyl(0.03, 0.034, 0.03, 22), M.silver, { parent: P, pos: [pv[0], 0.015, pv[2]], cast: false });
    const arm = group(P, [pv[0], 0.04, pv[2]]); arm.userData.dynamic = true;
    mk(cyl(0.017, 0.017, 0.03, 16), M.silver, { parent: arm, pos: [0, 0.0, 0] });
    mk(cyl(0.0045, 0.0045, 0.32, 8), M.silver, { parent: arm, pos: [o(0.012), 0.008, 0.15], rot: [Math.PI / 2, 0, o(-0.04)] });
    mk(rbox(0.024, 0.012, 0.052, 0.004, 2), M.black, { parent: arm, pos: [o(0.02), 0.006, 0.31] });
    mk(cyl(0.013, 0.013, 0.05, 12), M.black, { parent: arm, pos: [0, 0.008, -0.065], rot: [Math.PI / 2, 0, 0] });
    // pitch: fader lungo sul lato esterno, 0 al centro
    const PZ0 = 0.17, PZ1 = -0.15, px = o(0.265);
    mk(rbox(0.008, 0.003, Math.abs(PZ0 - PZ1) + 0.04, 0.001, 1), M.black, { parent: P, pos: [px, 0.002, (PZ0 + PZ1) / 2] });
    for (let i = 0; i <= 8; i++) mk(new THREE.BoxGeometry(0.012, 0.002, 0.002), M.bookGrey, { parent: P, pos: [px + o(0.017), 0.002, PZ0 + (PZ1 - PZ0) * (i / 8)], cast: false });
    const pitch = mk(rbox(0.036, 0.016, 0.022, 0.005, 2), capMat, { parent: P, pos: [px, 0.01, (PZ0 + PZ1) / 2], dynamic: true });
    mk(rbox(0.03, 0.002, 0.003, 0.0005, 1), M.black, { parent: pitch, pos: [0, 0.0085, 0] });
    pitch.userData.z0 = PZ0; pitch.userData.z1 = PZ1;
    ctl(P, [0.07, 0.05, 0.36], [px, 0.02, (PZ0 + PZ1) / 2], { kind: 'pitch', deck: k, label: 'Pitch: tempo del disco', a: new THREE.Vector3(px, 0.01, PZ0), b: new THREE.Vector3(px, 0.01, PZ1) });
    label(P, 'PITCH', 0.05, 0.025, [px, 0.003, PZ1 - 0.04], '#9aa4b0');
    // display e tasti dei dischi
    const disp = makeDisplay(k ? 'B' : 'A', col);
    mk(rbox(0.31, 0.012, 0.085, 0.006, 2), M.black, { parent: P, pos: [o(0.025), 0.004, -0.305] });
    mk(new THREE.PlaneGeometry(0.29, 0.0725), new THREE.MeshBasicMaterial({ map: disp.tex, toneMapped: false }), { parent: P, pos: [o(0.025), 0.0105, -0.305], rot: [-Math.PI / 2, 0, 0], cast: false, receive: false });
    const trk = [];
    [[-1, o(0.215)], [1, o(0.27)]].forEach(([dir, x]) => {
      const kk = mk(rbox(0.042, 0.012, 0.03, 0.006, 2), M.blackMatte, { parent: P, pos: [x, 0.006, -0.3], dynamic: true });
      label(P, dir * sx < 0 ? '<' : '>', 0.036, 0.018, [x, 0.0125, -0.3]);
      trk.push(kk);
      ctl(P, [0.05, 0.04, 0.045], [x, 0.015, -0.3], { kind: dir * sx < 0 ? 'prev' : 'next', deck: k, label: dir * sx < 0 ? 'Disco precedente' : 'Disco successivo' });
    });
    // fila davanti: CUE, PLAY, quattro pad e SYNC
    const cue = squareKey(P, o(0.245), 0.29, 0.058, '#ff9a1e');
    label(P, 'CUE', 0.046, 0.023, [o(0.245), 0.0165, 0.29], '#ffb257');
    ctl(P, [0.07, 0.05, 0.07], [o(0.245), 0.02, 0.29], { kind: 'cue', deck: k, label: 'Cue: torna all’inizio' });
    const play = squareKey(P, o(0.165), 0.29, 0.066, '#1fe07a');
    label(P, '>||', 0.05, 0.025, [o(0.165), 0.0165, 0.29], '#7ff7b4');
    ctl(P, [0.078, 0.05, 0.078], [o(0.165), 0.02, 0.29], { kind: 'play', deck: k, label: 'Play / Pausa' });
    const pads = PADS[k].map(([name, txt, pc], i) => {
      const x = o(0.07 - i * 0.062);
      const mat = new THREE.MeshStandardMaterial({ color: '#202127', emissive: new THREE.Color(pc), emissiveIntensity: 0.18, roughness: 0.55 });
      const pk = mk(rbox(0.052, 0.012, 0.052, 0.008, 2), mat, { parent: P, pos: [x, 0.006, 0.29], dynamic: true });
      label(P, txt, 0.05, 0.025, [x, 0.0125, 0.29], '#e6e8ee');
      ctl(P, [0.06, 0.05, 0.06], [x, 0.02, 0.29], { kind: 'pad', deck: k, n: i, name, label: `Pad ${txt}` });
      return { k: pk, mat, col: new THREE.Color(pc) };
    });
    const sync = squareKey(P, o(-0.205), 0.29, 0.05, '#f2cf5b');
    label(P, 'SYNC', 0.044, 0.022, [o(-0.205), 0.0165, 0.29], '#f6dc86');
    ctl(P, [0.058, 0.05, 0.058], [o(-0.205), 0.02, 0.29], { kind: 'sync', deck: k, label: 'Sync: stesso tempo dell’altro disco' });
    // il piatto si tocca (play/pausa) e si gira (scratch)
    ctl(P, [0.4, 0.06, 0.4], [o(-0.03), 0.035, -0.02], { kind: 'platter', deck: k, label: 'Piatto: tocca per play, gira per lo scratch' });

    /* cassetta dei dischi, sul lato esterno */
    const cr = group(top, [sx * 1.245, 0, 0.0]);
    const wood = M.wood;
    mk(rbox(0.25, 0.012, 0.6, 0.004, 2), wood, { parent: cr, pos: [0, 0.006, 0] });
    for (const zz of [-0.295, 0.295]) mk(rbox(0.25, 0.13, 0.012, 0.004, 2), wood, { parent: cr, pos: [0, 0.065, zz] });
    for (const xx of [-0.119, 0.119]) mk(rbox(0.012, 0.11, 0.6, 0.004, 2), wood, { parent: cr, pos: [xx, 0.055, 0] });
    const sleeves = tracks.map((tr, i) => {
      const n = tracks.length, z = -0.24 + (i / Math.max(1, n - 1)) * 0.48;
      const sl = group(cr, [0, 0.012, z], [-0.32, 0, 0]);
      const art = new THREE.MeshStandardMaterial({ map: sleeveTexture(tr, i), roughness: 0.6 });
      const edge = new THREE.MeshStandardMaterial({ color: '#e9e6df', roughness: 0.7 });
      mk(new THREE.BoxGeometry(0.22, 0.22, 0.006), [edge, edge, edge, edge, art, edge], { parent: sl, pos: [0, 0.11, 0] });
      sl.userData.dynamic = true;
      ctl(sl, [0.22, 0.07, 0.012], [0, 0.185, 0.004], { kind: 'sleeve', deck: k, track: tr.id, label: `${tr.name} · ${tr.genre}` });
      return sl;
    });
    decks.push({ group: d, P, plat, rec, recMat, fly, flyMat, arm, disp, play, cue, sync, pads, pitch, trk, ringMat, crate: cr, sleeves, side: sx, col: new THREE.Color(col) });
  }

  /* ---- il mixer al centro ---- */
  const MW = 0.68, MD = 0.74;
  const mx = group(top, [0, 0, 0]);
  mk(rbox(MW, 0.06, MD, 0.018, 3), M.black, { parent: mx, pos: [0, 0.03, 0] });
  mk(rbox(MW - 0.03, 0.004, MD - 0.03, 0.012, 2), M.wallDark, { parent: mx, pos: [0, 0.061, 0] });
  const MY = 0.063;
  const CX = 0.175, KZ = { gain: -0.3, hi: -0.228, mid: -0.156, lo: -0.084, filter: -0.006 };
  // serigrafie
  mk(new THREE.PlaneGeometry(MW - 0.04, MD - 0.04), new THREE.MeshBasicMaterial({
    map: canvasTex(1024, 1124, (ctx, w, h) => {
      const sx = w / (MW - 0.04), sz = h / (MD - 0.04);
      const X = (x) => w / 2 + x * sx, Z = (z) => h / 2 + z * sz;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#cfd3da'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '700 22px Fustat, system-ui, sans-serif';
      for (const [key, z] of Object.entries(KZ)) for (const x of [-CX, CX]) { ctx.fillText(key.toUpperCase(), X(x), Z(z + 0.036)); }
      ctx.font = '700 26px Fustat, system-ui, sans-serif';
      ctx.fillStyle = DECK_COL[0]; ctx.fillText('A', X(-CX), Z(-0.348)); ctx.fillStyle = DECK_COL[1]; ctx.fillText('B', X(CX), Z(-0.348));
      ctx.fillStyle = '#cfd3da'; ctx.font = '700 20px Fustat, system-ui, sans-serif';
      ctx.fillText('MASTER', X(0), Z(-0.3 + 0.042)); ctx.fillText('ECHO', X(0), Z(-0.19 + 0.036)); ctx.fillText('SPACE', X(0), Z(-0.098 + 0.036));
      ctx.fillText('BEAT FX', X(0), Z(-0.03));
      ctx.fillText('CROSSFADER', X(0), Z(0.33));
      ctx.strokeStyle = 'rgba(207,211,218,0.5)'; ctx.lineWidth = 3;
      for (const x of [-CX, CX]) for (let i = 0; i <= 8; i++) { const z = 0.085 + i * 0.02; ctx.beginPath(); ctx.moveTo(X(x) + 26, Z(z)); ctx.lineTo(X(x) + 38, Z(z)); ctx.stroke(); }
      // il segno 2Buttons in basso: i due punti
      ctx.fillStyle = DECK_COL[1]; ctx.beginPath(); ctx.arc(X(-0.012), Z(0.352), 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = DECK_COL[0]; ctx.beginPath(); ctx.arc(X(0.012), Z(0.352), 7, 0, Math.PI * 2); ctx.fill();
    }, { aniso: 4 }), transparent: true, toneMapped: false, depthWrite: false,
  }), { parent: mx, pos: [0, MY + 0.0005, 0], rot: [-Math.PI / 2, 0, 0], cast: false, receive: false });
  const kz = group(mx, [0, MY, 0]);
  const filterRing = [new THREE.MeshBasicMaterial({ color: new THREE.Color(DECK_COL[0]).multiplyScalar(1.6), toneMapped: false }), new THREE.MeshBasicMaterial({ color: new THREE.Color(DECK_COL[1]).multiplyScalar(1.6), toneMapped: false })];
  const NAME = { gain: 'Gain', hi: 'Alti', mid: 'Medi', lo: 'Bassi', filter: 'Filtro' };
  [[0, -CX], [1, CX]].forEach(([k, x]) => {
    for (const [key, z] of Object.entries(KZ)) knob(kz, x, z, { kind: 'knob', deck: k, key, label: `${NAME[key]} ${k ? 'B' : 'A'}` }, key === 'filter' ? M.black : M.keycap, key === 'filter' ? filterRing[k] : null);
  });
  const masterCap = new THREE.MeshStandardMaterial({ color: '#d8dadf', roughness: 0.35, metalness: 0.5 });
  knob(kz, 0, -0.3, { kind: 'knob', key: 'vol', label: 'Master' }, masterCap);
  knob(kz, 0, -0.19, { kind: 'knob', key: 'echo', label: 'Eco' });
  knob(kz, 0, -0.098, { kind: 'knob', key: 'space', label: 'Spazio (riverbero)' });
  // pad degli effetti 2×2
  const fxPads = FXPADS.map(([key, txt], i) => {
    const x = (i % 2 ? 1 : -1) * 0.036, z = 0.025 + Math.floor(i / 2) * 0.07;
    const s = squareKey(kz, x, z, 0.05, i < 2 ? '#22c3ee' : '#ff8a1e');
    label(kz, txt, 0.046, 0.023, [x, 0.0165, z], '#e6e8ee');
    ctl(kz, [0.058, 0.05, 0.058], [x, 0.02, z], { kind: 'fx', key, label: { echo: 'Eco a tempo (resta acceso)', wash: 'Spazio: riverbero pieno (resta acceso)', sweep: 'Sweep: sale e cade', roll: 'Roll: balbetta a tempo' }[key] });
    return { ...s, key };
  });
  // fader di canale: 1 = in alto (verso il DJ), 0 = in basso
  const FZ0 = 0.245, FZ1 = 0.085;
  const faders = [];
  [[0, -CX], [1, CX]].forEach(([k, x]) => {
    mk(rbox(0.008, 0.003, Math.abs(FZ0 - FZ1) + 0.04, 0.001, 1), M.black, { parent: kz, pos: [x, 0.001, (FZ0 + FZ1) / 2] });
    const f = mk(rbox(0.036, 0.018, 0.022, 0.005, 2), capMat, { parent: kz, pos: [x, 0.009, FZ0], dynamic: true });
    mk(rbox(0.03, 0.002, 0.003, 0.0005, 1), M.black, { parent: f, pos: [0, 0.0095, 0] });
    f.userData.z0 = FZ0; f.userData.z1 = FZ1;
    faders.push(f);
    ctl(kz, [0.08, 0.05, 0.22], [x, 0.02, (FZ0 + FZ1) / 2], { kind: 'fader', deck: k, label: k ? 'Volume deck B' : 'Volume deck A', a: new THREE.Vector3(x, 0.009, FZ0), b: new THREE.Vector3(x, 0.009, FZ1) });
  });
  // crossfader
  const XZ = 0.3, XA = -0.13, XB = 0.13;
  mk(rbox(Math.abs(XB - XA) + 0.04, 0.003, 0.008, 0.001, 1), M.black, { parent: kz, pos: [0, 0.001, XZ] });
  const xf = mk(rbox(0.022, 0.018, 0.036, 0.005, 2), capMat, { parent: kz, pos: [0, 0.009, XZ], dynamic: true });
  mk(rbox(0.003, 0.002, 0.03, 0.0005, 1), M.black, { parent: xf, pos: [0, 0.0095, 0] });
  xf.userData.x0 = XA; xf.userData.x1 = XB;
  ctl(kz, [0.34, 0.05, 0.07], [0, 0.02, XZ], { kind: 'xfade', label: 'Crossfader', a: new THREE.Vector3(XA, 0.009, XZ), b: new THREE.Vector3(XB, 0.009, XZ) });
  // misuratori a LED: 12 per canale, sul bordo esterno
  const LN = 12;
  const leds = new THREE.InstancedMesh(new THREE.BoxGeometry(0.014, 0.003, 0.01), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), 2 * LN);
  const mtx = new THREE.Matrix4(), off = new THREE.Color('#1c1d22');
  [-0.285, 0.285].forEach((x, c) => { for (let i = 0; i < LN; i++) { mtx.makeTranslation(x, 0.002, 0.25 - i * 0.026); leds.setMatrixAt(c * LN + i, mtx); leds.setColorAt(c * LN + i, off); } });
  leds.castShadow = false; leds.receiveShadow = false;
  kz.add(leds);

  /* ---- due casse ai lati, e le cuffie appoggiate su quella di destra ---- */
  const cones = [];
  for (const sx of [-1, 1]) {
    const spk = group(g, [sx * 1.72, 0, -0.05], [0, -sx * 0.18, 0]);
    mk(rbox(0.42, 1.2, 0.4, 0.03, 4), M.black, { parent: spk, pos: [0, 0.6, 0] });
    const woofer = group(spk, [0, 0.44, 0.201]);
    mk(torus(0.14, 0.015, 10, 40), M.blackMatte, { parent: woofer });
    const cone = mk(lathe([[0, 0.05], [0.04, 0.045], [0.13, 0.0], [0.135, 0.0]], 40), B.cone, { parent: woofer, rot: [Math.PI / 2, 0, 0] });
    cone.userData.dynamic = true;
    mk(sph(0.036, 20, 14), B.rubber, { parent: woofer, pos: [0, 0, 0.03], scale: [1, 1, 0.6] });
    const tweet = group(spk, [0, 0.9, 0.201]);
    mk(torus(0.06, 0.01, 8, 32), M.blackMatte, { parent: tweet });
    mk(sph(0.03, 16, 12), M.silver, { parent: tweet, scale: [1, 1, 0.5] });
    mk(rbox(0.36, 0.012, 0.012, 0.004, 2), B.ledMood, { parent: spk, pos: [0, 1.12, 0.202], cast: false, receive: false });
    cones.push(cone);
    if (sx > 0) {
      const ph = group(spk, [0, 1.2, 0], [0, 0.4, 0]);
      mk(torus(0.085, 0.011, 10, 32, Math.PI), M.black, { parent: ph, pos: [0, 0.0, 0], rot: [-Math.PI / 2, 0, 0] });
      for (const s2 of [-1, 1]) mk(rcyl(0.045, 0.03, 0.01, 24), M.black, { parent: ph, pos: [s2 * 0.085, 0.0, 0], rot: [0, 0, Math.PI / 2] });
    }
  }

  // disco e display di un deck, quando cambia la base
  const paintRecord = (mat, tr) => {
    const colL = MOOD_LABEL[tr.mood] || MOOD_LABEL.soft;
    if (mat.map && mat.map !== decks[0].recMat.map && mat.map !== decks[1].recMat.map && mat.map !== decks[0].flyMat.map && mat.map !== decks[1].flyMat.map) mat.map.dispose();
    mat.map = recordTexture(colL, tr.name); mat.needsUpdate = true;
  };
  g.userData = { decks, controls, knobs, faders, xf, leds, ledCount: LN, cones, fxPads, top, mx, kz, paintRecord, size: { TW, TH, TD }, deckX: DX };
  return g;
}
