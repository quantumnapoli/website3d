// Il bar del loft: bancone a isola con il fronte cannettato (rosso o blu secondo il mood), piano in marmo,
// pedana e corrimano in ottone, sgabelli; dietro, la parete delle bottiglie: pannello in onice retroilluminato,
// mensole in vetro con LED e una vetrina essenziale: solo i cinque spiriti dei quattro cocktail del menu e i loro
// bicchieri (bottiglie senza marchi). In prima fila le bottiglie "di servizio" che il barman prende per i cocktail.
// Accanto, la console DJ: due piatti, il mixer con fader e manopole che seguono il mixer vero, misuratori a LED,
// una cassa con il woofer che pulsa sui bassi.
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
  triple: { name: 'Triple sec', liquid: '#f6e9c8', clear: true, label: ['TRIPLE SEC', 'Orange'], paper: '#f29a2e', ink: '#2a1408', shape: 'stout' },
};
// le quattro bottiglie dei tre cocktail del menu (Negroni, Spritz, Gin Tonic): sono le sole che si vedono
export const HERO_ORDER = ['gin', 'vermouth', 'bitter', 'prosecco'];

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
    b.position.set(-0.78 + i * 0.52, y1, -0.08);
    b.rotation.y = (i - 1.5) * 0.08;
    parent.add(b);
  });
  const glasses = [
    ['wine', y2, [-1.0, -0.85, -0.7]], ['highball', y2, [0.74, 0.86]],
    ['rocks', y0, [-0.86, -0.74]], ['wine', y0, [0.8]],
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
    b.position.set(-0.6 + i * 0.4, 0.92, 0.1);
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
  mk(lathe([[0, 0], [0.048, 0], [0.05, 0.01], [0.05, 0.15], [0.052, 0.155]], 40), B.glass, { parent: mixGlass, cast: false }).renderOrder = 2;
  { const rim = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.0026, 8, 44).rotateX(Math.PI / 2), B.glassRim); rim.position.y = 0.155; rim.renderOrder = 5; mixGlass.add(rim); const base = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.045, 0.014, 36), B.glassBase); base.position.y = 0.008; base.renderOrder = 2; mixGlass.add(base); }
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
// origine: centro del tavolo a terra; il DJ sta a -z, i comandi guardano +z
export function djConsole(M, B) {
  const g = new THREE.Group();
  const TW = 1.26, TH = 0.92, TD = 0.62;
  mk(rbox(TW, TH, TD, 0.03, 4), M.black, { parent: g, pos: [0, TH / 2, 0] });
  // fronte a doghe con LED del mood alla base
  for (let i = 0; i < 14; i++) mk(rbox(0.07, TH - 0.14, 0.02, 0.008, 2), M.blackMatte, { parent: g, pos: [-TW / 2 + 0.07 + i * ((TW - 0.14) / 13), TH / 2 + 0.02, TD / 2 + 0.005] });
  mk(rbox(TW - 0.06, 0.012, 0.012, 0.004, 2), B.ledMood, { parent: g, pos: [0, 0.06, TD / 2 + 0.012], cast: false, receive: false });
  const top = group(g, [0, TH, 0]);
  // due lettori con il piatto che gira
  const jogs = [];
  for (const sx of [-1, 1]) {
    const d = group(top, [sx * 0.42, 0, 0.02]);
    mk(rbox(0.34, 0.05, 0.44, 0.015, 3), M.black, { parent: d, pos: [0, 0.025, 0] });
    mk(rbox(0.3, 0.004, 0.08, 0.002, 2), M.screenSmall, { parent: d, pos: [0, 0.052, -0.15], cast: false });
    const ring = mk(torus(0.118, 0.006, 8, 48), B.ledMood, { parent: d, pos: [0, 0.056, 0.03], rot: [Math.PI / 2, 0, 0], cast: false, receive: false });
    void ring;
    const jog = mk(rcyl(0.11, 0.018, 0.006, 48), B.platter, { parent: d, pos: [0, 0.05, 0.03] });
    jog.userData.dynamic = true;
    jogs.push(jog);
    for (let k = 0; k < 2; k++) mk(rcyl(0.018, 0.012, 0.004, 20), k ? M.startLit : M.coinLit, { parent: d, pos: [-0.12 + k * 0.05, 0.05, 0.19] });
    // fader del pitch
    mk(rbox(0.012, 0.004, 0.16, 0.002, 2), M.wallDark, { parent: d, pos: [0.145, 0.051, 0.05] });
  }
  // il mixer al centro
  const mx = group(top, [0, 0, 0.02]);
  mk(rbox(0.36, 0.06, 0.44, 0.015, 3), M.wallDark, { parent: mx, pos: [0, 0.03, 0] });
  const xs = [-0.12, -0.04, 0.04, 0.12];
  const knobGeo = rcyl(0.011, 0.016, 0.004, 18);
  const knobs = { high: [], low: [], filter: [] };
  xs.forEach((x) => {
    const mkKnob = (z, list) => { const k = mk(knobGeo, M.keycap, { parent: mx, pos: [x, 0.06, z] }); mk(rbox(0.002, 0.004, 0.009, 0.001, 1), M.white, { parent: k, pos: [0, 0.0165, -0.006] }); k.userData.dynamic = true; list.push(k); };
    mkKnob(-0.17, knobs.high); mkKnob(-0.12, knobs.low); mkKnob(-0.07, knobs.filter);
  });
  // fader di canale: si muovono con quelli del mixer vero
  const faders = xs.map((x) => {
    mk(rbox(0.006, 0.003, 0.12, 0.001, 1), M.black, { parent: mx, pos: [x, 0.061, 0.06] });
    const f = mk(rbox(0.022, 0.016, 0.014, 0.004, 2), M.white, { parent: mx, pos: [x, 0.068, 0.06] });
    f.userData.dynamic = true;
    return f;
  });
  const xf = mk(rbox(0.014, 0.016, 0.022, 0.004, 2), M.white, { parent: mx, pos: [0, 0.068, 0.18] });
  mk(rbox(0.14, 0.003, 0.006, 0.001, 1), M.black, { parent: mx, pos: [0, 0.061, 0.18] });
  // colonne di LED dei misuratori
  const ledGeo = new THREE.BoxGeometry(0.008, 0.003, 0.006);
  const leds = new THREE.InstancedMesh(ledGeo, new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), 4 * 8);
  const mtx = new THREE.Matrix4();
  const off = new THREE.Color('#1c1d22');
  xs.forEach((x, c) => { for (let k = 0; k < 8; k++) { mtx.makeTranslation(x + 0.02, 0.0615, 0.11 - k * 0.012); leds.setMatrixAt(c * 8 + k, mtx); leds.setColorAt(c * 8 + k, off); } });
  leds.castShadow = false; leds.receiveShadow = false;
  mx.add(leds);
  // cuffie e una cassa alta accanto
  const spk = group(g, [0.95, 0, -0.05]);
  mk(rbox(0.38, 1.12, 0.36, 0.03, 4), M.black, { parent: spk, pos: [0, 0.56, 0] });
  const woofer = group(spk, [0, 0.42, 0.181]);
  mk(torus(0.13, 0.014, 10, 40), M.blackMatte, { parent: woofer });
  const cone = mk(lathe([[0, 0.05], [0.04, 0.045], [0.12, 0.0], [0.125, 0.0]], 40), B.cone, { parent: woofer, rot: [Math.PI / 2, 0, 0] });
  cone.userData.dynamic = true;
  mk(sph(0.035, 20, 14), B.rubber, { parent: woofer, pos: [0, 0, 0.03], scale: [1, 1, 0.6] });
  const tweet = group(spk, [0, 0.86, 0.181]);
  mk(torus(0.06, 0.01, 8, 32), M.blackMatte, { parent: tweet });
  mk(sph(0.03, 16, 12), M.silver, { parent: tweet, scale: [1, 1, 0.5] });
  woofer.userData.dynamic = true;
  g.userData = { jogs, knobs, faders, xf, leds, woofer, cone, ledCount: 8, top };
  return g;
}
