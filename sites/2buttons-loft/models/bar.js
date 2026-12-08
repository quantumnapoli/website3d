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
  const W = 3.0;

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
  [-1.05, -0.35, 0.35, 1.05].forEach((x, i) => { const s = barStool(M, B); s.position.set(x, 0, 1.38); s.rotation.y = Math.PI + (i - 1.5) * 0.08; g.add(s); });

  g.userData = { wall, counter, tools, heroes, shaker, mixGlass, jigger, small, serve, topY, fruitMat };
  return g;
}

/* =========================== la console DJ =========================== */
// origine: centro del tavolo a terra; il DJ sta a -z, i comandi guardano +z.
// Due giradischi (piatto con disco, braccio con testina, display, Prev/Play/Next) e al centro un mixer vero: quattro
// manopole (alti, bassi, filtro, eco del master), due fader di canale con i LED, il crossfader. Tutto si muove
// dalla musica (main.js) e tutto si tocca: ogni comando ha il suo proxy con userData.djc.
const MOOD_LABEL = { soft: '#3461ff', hard: '#ff3b47', rock: '#f0c24a' };

function recordTexture(label, text) {
  return canvasTex(512, 512, (ctx, w) => {
    ctx.fillStyle = '#0c0c10'; ctx.beginPath(); ctx.arc(w / 2, w / 2, w / 2, 0, Math.PI * 2); ctx.fill();
    ctx.translate(w / 2, w / 2);
    for (let r = 96; r < 250; r += 3) { ctx.strokeStyle = `rgba(255,255,255,${0.035 + ((r * 7) % 5) * 0.012})`; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); }
    // riflesso lucido del vinile: due spicchi chiari opposti
    if (ctx.createConicGradient) {
      const g = ctx.createConicGradient(0.6, 0, 0);
      g.addColorStop(0, 'rgba(255,255,255,0.0)'); g.addColorStop(0.08, 'rgba(255,255,255,0.14)'); g.addColorStop(0.16, 'rgba(255,255,255,0.0)');
      g.addColorStop(0.5, 'rgba(255,255,255,0.0)'); g.addColorStop(0.58, 'rgba(255,255,255,0.14)'); g.addColorStop(0.66, 'rgba(255,255,255,0.0)'); g.addColorStop(1, 'rgba(255,255,255,0.0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 250, 0, Math.PI * 2); ctx.arc(0, 0, 92, 0, Math.PI * 2, true); ctx.fill('evenodd');
    }
    ctx.fillStyle = label; ctx.beginPath(); ctx.arc(0, 0, 92, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.78)'; ctx.font = '700 30px Fustat, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text.toUpperCase().slice(0, 10), 0, -34);
    ctx.fillRect(-28, 6, 56, 3);
    ctx.fillStyle = '#f3f2ee'; ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
  }, { aniso: 4 });
}
// glifi dei tasti disegnati con tracciati (nessun carattere speciale da trovare nel font): prev, play, next
function glyphTexture(kind, fg = '#f3f2ee') {
  return canvasTex(64, 64, (ctx) => {
    ctx.fillStyle = fg;
    const tri = (x, dir) => { ctx.beginPath(); ctx.moveTo(x + dir * 14, 32); ctx.lineTo(x - dir * 10, 18); ctx.lineTo(x - dir * 10, 46); ctx.closePath(); ctx.fill(); };
    if (kind === 'play') tri(34, 1);
    else if (kind === 'next') { tri(26, 1); ctx.fillRect(40, 18, 6, 28); }
    else { tri(38, -1); ctx.fillRect(18, 18, 6, 28); }
  }, { aniso: 4 });
}
// il display di un deck: una canvas che si ridisegna quando cambia il disco
function makeDisplay(deckName) {
  const c = document.createElement('canvas'); c.width = 320; c.height = 80;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const draw = (name, sub, on, color) => {
    ctx.fillStyle = '#05080c'; ctx.fillRect(0, 0, 320, 80);
    ctx.fillStyle = color; ctx.fillRect(0, 0, 8, 80);
    ctx.fillStyle = on ? '#9af7c2' : '#5d6672'; ctx.font = '700 22px Fustat, system-ui, sans-serif'; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    ctx.fillText(deckName, 22, 30);
    ctx.fillStyle = '#f3f2ee'; ctx.font = '600 30px Fustat, system-ui, sans-serif'; ctx.fillText(name, 62, 38);
    ctx.fillStyle = '#9aa4b0'; ctx.font = '500 20px Fustat, system-ui, sans-serif'; ctx.fillText(sub, 22, 68);
    tex.needsUpdate = true;
  };
  return { tex, draw };
}

export function djConsole(M, B) {
  const g = new THREE.Group();
  const TW = 1.8, TH = 0.92, TD = 0.74;
  mk(rbox(TW, TH, TD, 0.03, 4), M.black, { parent: g, pos: [0, TH / 2, 0] });
  // fronte a doghe con LED del mood alla base
  const nStrip = 18;
  for (let i = 0; i < nStrip; i++) mk(rbox(0.07, TH - 0.14, 0.02, 0.008, 2), M.blackMatte, { parent: g, pos: [-TW / 2 + 0.07 + i * ((TW - 0.14) / (nStrip - 1)), TH / 2 + 0.02, TD / 2 + 0.005] });
  mk(rbox(TW - 0.06, 0.012, 0.012, 0.004, 2), B.ledMood, { parent: g, pos: [0, 0.06, TD / 2 + 0.012], cast: false, receive: false });
  const top = group(g, [0, TH, 0]);
  const controls = [];
  const proxyMat = M.proxy;
  const ctl = (parent, size, pos, djc) => {
    const p = mk(new THREE.BoxGeometry(...size), proxyMat, { parent, pos, cast: false, receive: false, dynamic: true });
    p.userData.noAO = true; p.userData.djc = djc; controls.push(p); return p;
  };
  const capMat = new THREE.MeshStandardMaterial({ color: '#f3f2ee', roughness: 0.4 });
  const padMat = new THREE.MeshStandardMaterial({ color: '#2a2a30', roughness: 0.5 });

  /* ---- i due giradischi ---- */
  const decks = [];
  for (const [k, sx] of [[0, -1], [1, 1]]) {
    const d = group(top, [sx * 0.58, 0, 0.0]);
    mk(rbox(0.58, 0.05, 0.64, 0.015, 3), M.black, { parent: d, pos: [0, 0.025, 0] });
    // piatto che gira + disco
    const plat = group(d, [0, 0.05, 0.02]); plat.userData.dynamic = true;
    mk(rcyl(0.172, 0.018, 0.005, 56), M.silver, { parent: plat, pos: [0, 0, 0] });
    const recMat = new THREE.MeshStandardMaterial({ map: recordTexture(MOOD_LABEL.soft, '2buttons'), roughness: 0.28, metalness: 0.2 });
    const rec = new THREE.Mesh(new THREE.CylinderGeometry(0.158, 0.158, 0.005, 64), [new THREE.MeshStandardMaterial({ color: '#0c0c10', roughness: 0.4 }), recMat, new THREE.MeshStandardMaterial({ color: '#0c0c10' })]);
    rec.position.set(0, 0.0205, 0); rec.castShadow = false; rec.receiveShadow = true; plat.add(rec);
    mk(cyl(0.005, 0.005, 0.03, 10), M.silver, { parent: plat, pos: [0, 0.035, 0], cast: false });
    // il disco può mancare: quando non c'è, il piatto resta nudo
    // braccio con testina: gira attorno al suo perno, in alto a destra (a sinistra per il deck B)
    const arm = group(d, [-sx * 0.235, 0.07, -0.24]); arm.userData.dynamic = true;
    mk(cyl(0.028, 0.032, 0.03, 20), M.silver, { parent: d, pos: [-sx * 0.235, 0.065, -0.24], cast: false });
    mk(cyl(0.016, 0.016, 0.03, 16), M.silver, { parent: arm, pos: [0, 0.012, 0] });
    mk(cyl(0.004, 0.004, 0.31, 8), M.silver, { parent: arm, pos: [sx * 0.015, 0.02, 0.145], rot: [Math.PI / 2, 0, sx * 0.04] });
    mk(rbox(0.022, 0.012, 0.05, 0.004, 2), M.black, { parent: arm, pos: [sx * 0.026, 0.02, 0.3] });
    mk(cyl(0.012, 0.012, 0.045, 12), M.black, { parent: arm, pos: [-sx * 0.002, 0.02, -0.06], rot: [Math.PI / 2, 0, 0] });
    arm.rotation.y = 0;
    // display
    const disp = makeDisplay(k ? 'B' : 'A');
    mk(new THREE.PlaneGeometry(0.27, 0.0675), new THREE.MeshBasicMaterial({ map: disp.tex, toneMapped: false }), { parent: d, pos: [0.0, 0.0515, -0.285], rot: [-Math.PI / 2, 0, 0], cast: false, receive: false });
    // comandi: precedente, play/stop, successivo
    const playMat = new THREE.MeshStandardMaterial({ color: '#2a2a30', emissive: '#000000', roughness: 0.4 });
    const btn = (x, mat, ch, size) => {
      const b = mk(rcyl(size, 0.016, 0.004, 24), mat, { parent: d, pos: [x, 0.05, 0.275], dynamic: true });
      mk(new THREE.PlaneGeometry(size * 1.3, size * 1.3), new THREE.MeshBasicMaterial({ map: glyphTexture(ch), transparent: true, toneMapped: false }), { parent: d, pos: [x, 0.0665, 0.275], rot: [-Math.PI / 2, 0, 0], cast: false, receive: false });
      return b;
    };
    btn(-0.16, padMat, 'prev', 0.032); btn(0, playMat, 'play', 0.04); btn(0.16, padMat, 'next', 0.032);
    ctl(d, [0.09, 0.05, 0.09], [-0.16, 0.07, 0.275], { kind: 'prev', deck: k, label: 'Disco precedente' });
    ctl(d, [0.11, 0.05, 0.11], [0, 0.07, 0.275], { kind: 'play', deck: k, label: 'Play / Stop' });
    ctl(d, [0.09, 0.05, 0.09], [0.16, 0.07, 0.275], { kind: 'next', deck: k, label: 'Disco successivo' });
    ctl(d, [0.4, 0.06, 0.4], [0, 0.085, 0.02], { kind: 'platter', deck: k, label: 'Piatto: play / stop' });
    // LED del mood sull'anello del piatto
    mk(torus(0.178, 0.004, 8, 56), B.ledMood, { parent: d, pos: [0, 0.056, 0.02], rot: [Math.PI / 2, 0, 0], cast: false, receive: false });
    decks.push({ group: d, plat, rec, recMat, arm, disp, playMat, side: sx });
  }

  /* ---- il mixer al centro ---- */
  const mx = group(top, [0, 0, 0]);
  mk(rbox(0.46, 0.06, 0.66, 0.015, 3), M.wallDark, { parent: mx, pos: [0, 0.03, 0] });
  // serigrafie: nomi dei comandi
  mk(new THREE.PlaneGeometry(0.44, 0.64), new THREE.MeshBasicMaterial({
    map: canvasTex(704, 1024, (ctx, w, h) => {
      ctx.scale(2, 2); w /= 2; h /= 2;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#cfd3da'; ctx.font = '600 17px Fustat, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      [['HI', -0.15], ['LO', -0.05], ['FILTER', 0.05], ['ECHO', 0.15]].forEach(([t, x]) => ctx.fillText(t, w / 2 + x / 0.44 * w, 62));
      ctx.fillText('A', w / 2 - 0.07 / 0.44 * w, 120); ctx.fillText('B', w / 2 + 0.07 / 0.44 * w, 120);
      ctx.font = '600 15px Fustat, system-ui, sans-serif'; ctx.fillText('A', w / 2 - 0.15 / 0.44 * w, 404); ctx.fillText('B', w / 2 + 0.15 / 0.44 * w, 404);
      ctx.fillText('CROSSFADER', w / 2, 462);
      ctx.strokeStyle = 'rgba(207,211,218,0.5)'; ctx.lineWidth = 2;
      for (const x of [-0.07, 0.07]) { const px = w / 2 + x / 0.44 * w; for (let i = 0; i <= 8; i++) { const y = 150 + i * 25; ctx.beginPath(); ctx.moveTo(px + 18, y); ctx.lineTo(px + 26, y); ctx.stroke(); } }
    }, { aniso: 4 }), transparent: true, toneMapped: false,
  }), { parent: mx, pos: [0, 0.0615, 0], rot: [-Math.PI / 2, 0, 0], cast: false, receive: false });
  // manopole del master
  const knobGeo = rcyl(0.018, 0.02, 0.005, 22);
  const knobs = {};
  [['high', -0.15], ['low', -0.05], ['filter', 0.05], ['echo', 0.15]].forEach(([key, x]) => {
    const kn = mk(knobGeo, M.keycap, { parent: mx, pos: [x, 0.06, -0.2] });
    mk(rbox(0.003, 0.004, 0.014, 0.001, 1), M.white, { parent: kn, pos: [0, 0.0205, -0.008] });
    kn.userData.dynamic = true; knobs[key] = kn;
    ctl(mx, [0.07, 0.06, 0.07], [x, 0.075, -0.2], { kind: 'knob', key, label: { high: 'Alti', low: 'Bassi', filter: 'Filtro', echo: 'Eco' }[key] });
  });
  // fader di canale: 1 = in alto (verso il DJ), 0 = in basso
  const FZ0 = 0.12, FZ1 = -0.1; // z a valore 0 e a valore 1
  const faders = [];
  [[0, -0.07], [1, 0.07]].forEach(([k, x]) => {
    mk(rbox(0.008, 0.003, Math.abs(FZ0 - FZ1) + 0.04, 0.001, 1), M.black, { parent: mx, pos: [x, 0.062, (FZ0 + FZ1) / 2] });
    const f = mk(rbox(0.032, 0.018, 0.02, 0.005, 2), capMat, { parent: mx, pos: [x, 0.07, FZ0] });
    mk(rbox(0.026, 0.002, 0.003, 0.0005, 1), M.black, { parent: f, pos: [0, 0.0095, 0] });
    f.userData.dynamic = true; f.userData.z0 = FZ0; f.userData.z1 = FZ1;
    faders.push(f);
    ctl(mx, [0.08, 0.05, 0.3], [x, 0.075, (FZ0 + FZ1) / 2], { kind: 'fader', deck: k, label: k ? 'Volume deck B' : 'Volume deck A', a: new THREE.Vector3(x, 0.07, FZ0), b: new THREE.Vector3(x, 0.07, FZ1) });
  });
  // crossfader
  const XZ = 0.235, XA = -0.11, XB = 0.11;
  mk(rbox(Math.abs(XB - XA) + 0.04, 0.003, 0.008, 0.001, 1), M.black, { parent: mx, pos: [0, 0.062, XZ] });
  const xf = mk(rbox(0.02, 0.018, 0.034, 0.005, 2), capMat, { parent: mx, pos: [0, 0.07, XZ] });
  mk(rbox(0.003, 0.002, 0.026, 0.0005, 1), M.black, { parent: xf, pos: [0, 0.0095, 0] });
  xf.userData.dynamic = true; xf.userData.x0 = XA; xf.userData.x1 = XB;
  ctl(mx, [0.3, 0.05, 0.08], [0, 0.075, XZ], { kind: 'xfade', label: 'Crossfader', a: new THREE.Vector3(XA, 0.07, XZ), b: new THREE.Vector3(XB, 0.07, XZ) });
  // misuratori a LED: due colonne da 8 accanto ai fader (A a sinistra, B a destra)
  const ledGeo = new THREE.BoxGeometry(0.012, 0.003, 0.009);
  const leds = new THREE.InstancedMesh(ledGeo, new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), 2 * 8);
  const mtx = new THREE.Matrix4();
  const off = new THREE.Color('#1c1d22');
  [-0.165, 0.165].forEach((x, c) => { for (let k = 0; k < 8; k++) { mtx.makeTranslation(x, 0.0625, 0.125 - k * 0.032); leds.setMatrixAt(c * 8 + k, mtx); leds.setColorAt(c * 8 + k, off); } });
  leds.castShadow = false; leds.receiveShadow = false;
  mx.add(leds);

  // cassa alta accanto, con il woofer che pulsa sui bassi
  const spk = group(g, [1.22, 0, -0.05]);
  mk(rbox(0.4, 1.14, 0.38, 0.03, 4), M.black, { parent: spk, pos: [0, 0.57, 0] });
  const woofer = group(spk, [0, 0.42, 0.191]);
  mk(torus(0.13, 0.014, 10, 40), M.blackMatte, { parent: woofer });
  const cone = mk(lathe([[0, 0.05], [0.04, 0.045], [0.12, 0.0], [0.125, 0.0]], 40), B.cone, { parent: woofer, rot: [Math.PI / 2, 0, 0] });
  cone.userData.dynamic = true;
  mk(sph(0.035, 20, 14), B.rubber, { parent: woofer, pos: [0, 0, 0.03], scale: [1, 1, 0.6] });
  const tweet = group(spk, [0, 0.86, 0.191]);
  mk(torus(0.06, 0.01, 8, 32), M.blackMatte, { parent: tweet });
  mk(sph(0.03, 16, 12), M.silver, { parent: tweet, scale: [1, 1, 0.5] });
  woofer.userData.dynamic = true;

  // disco e display di un deck, quando cambia la base
  const paintDeck = (k, tr, playing) => {
    const D = decks[k];
    const col = MOOD_LABEL[tr.mood] || MOOD_LABEL.soft;
    if (D.recMat.map) D.recMat.map.dispose();
    D.recMat.map = recordTexture(col, tr.name); D.recMat.needsUpdate = true;
    D.disp.draw(tr.name, `${tr.genre} · ${tr.bpm} BPM`, playing, col);
  };
  g.userData = { decks, controls, knobs, faders, xf, leds, woofer, cone, ledCount: 8, top, mx, paintDeck, size: { TW, TH, TD } };
  return g;
}
