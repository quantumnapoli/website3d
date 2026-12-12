// STRATUM — costanti del mondo e funzioni pure.
// Tutto ciò che serve sia alla geometria (JS) sia agli shader (GLSL) è scritto con sole somme di seni,
// così le due versioni coincidono esattamente: la curva di frattura, le pieghe degli strati, l'asse del pozzo.
// Il rumore (value noise con hash intero) serve solo a JS: scolpisce il campo di quota una volta sola.

export const WORLD = {
  X: 72,            // semi-larghezza del paesaggio
  Z0: -104,         // bordo lontano
  Z1: 58,           // bordo vicino (alle spalle della camera)
  BASE: -22,        // quota a cui finiscono le pareti dei blocchi
  TOP: 21,          // sopra questa quota non c'è terreno: il taglio parte da qui
  CUT_MIN: -7,      // taglio più profondo
  GAP_HERO: 3.1,    // spostamento di ogni blocco quando la frattura è aperta
  GAP_LAB: 6.4,     // allargamento ulteriore del blocco est nella sezione interattiva
  SHAFT_Z: -9,      // z dell'imbocco del pozzo
};

const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
/** Direzione verso il sole: basso, alle spalle del massiccio e leggermente a destra (luce radente). */
export const SUN_DIR = norm([0.34, 0.2, -0.92]);

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const smoothstep = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;

// ---------------------------------------------------------------- frattura
/** Curva di frattura x = f(z). */
export const fracture = (z) => 2.3 * Math.sin(z * 0.052 + 0.6) + 1.1 * Math.sin(z * 0.131 + 2.1) + 0.45 * Math.sin(z * 0.37 + 0.4);
export const fractureD = (z) => 2.3 * 0.052 * Math.cos(z * 0.052 + 0.6) + 1.1 * 0.131 * Math.cos(z * 0.131 + 2.1) + 0.45 * 0.37 * Math.cos(z * 0.37 + 0.4);
export const FRACTURE_GLSL = /* glsl */ `
float fractureX(float z){ return 2.3 * sin(z * .052 + .6) + 1.1 * sin(z * .131 + 2.1) + .45 * sin(z * .37 + .4); }
`;

// ---------------------------------------------------------------- strati
// Coordinata stratigrafica s: la quota deformata da pieghe ampie. Le unità (strati) hanno spessori irregolari:
// u = strataU(s) è monotòna, floor(u) è l'indice dell'unità. Colore, durezza e velocità delle onde vengono da una
// tabella di 16 voci indicizzata da quell'indice.
export const strataS = (x, y, z) => y + 1.9 * Math.sin(x * 0.043 + z * 0.021 + 0.7) + 1.2 * Math.sin(z * 0.067 - x * 0.018 + 2.3) + 0.5 * Math.sin(x * 0.13 + z * 0.11) + x * 0.03;
export const strataU = (s) => s * 0.5 + 0.6 * Math.sin(s * 0.31 + 1.2) + 0.25 * Math.sin(s * 0.83 + 0.4);
export const unitIndex = (x, y, z) => { const id = Math.floor(strataU(strataS(x, y, z))); return ((id % 16) + 16) % 16; };

// palette degli strati (sRGB): beige sedimentario e grigio minerale dominano; ardesia, ruggine e rame ossidato
// compaiono come unità sottili. L'arancione magmatico non c'è: è riservato a onde e magma.
export const UNIT_COLORS = [
  '#d9c7a3', '#8a8780', '#a8926a', '#3b3936', '#c9ad8b', '#b3b0a6', '#6e4c38', '#cdbb94',
  '#211f1d', '#9a9488', '#3f8f83', '#b59f77', '#5c5a55', '#ab8e5e', '#e0d2b4', '#7d7a72',
];
// durezza (0 tenero … 1 duro: gli strati duri sporgono) e velocità relativa delle onde sismiche
export const UNIT_HARD = [0.35, 0.8, 0.45, 0.15, 0.4, 0.9, 0.6, 0.3, 0.1, 0.75, 0.55, 0.4, 0.85, 0.5, 0.25, 0.7];
export const UNIT_SPEED = [0.78, 1.25, 0.86, 0.62, 0.82, 1.34, 1.05, 0.8, 0.58, 1.18, 1.0, 0.84, 1.3, 0.95, 0.72, 1.12];
export const UNIT_NAMES = [
  'arenaria chiara', 'calcare grigio', 'arenaria', 'ardesia', 'siltite', 'calcare compatto', 'livello ferroso', 'arenaria fine',
  'livello carbonioso', 'dolomia', 'livello a rame ossidato', 'arenaria', 'calcare scuro', 'ocra', 'marna chiara', 'calcare',
];

// ---------------------------------------------------------------- rumore (solo JS)
const imul = Math.imul;
function h2(ix, iz) {
  let h = (imul(ix, 374761393) + imul(iz, 668265263)) | 0;
  h = imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function vnoise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const ux = fx * fx * fx * (fx * (fx * 6 - 15) + 10), uz = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
  const a = h2(ix, iz), b = h2(ix + 1, iz), c = h2(ix, iz + 1), d = h2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}
export function fbm(x, z, oct = 4) {
  let a = 0.5, s = 0;
  for (let i = 0; i < oct; i++) {
    s += a * vnoise(x, z);
    const nx = (0.8 * x - 0.6 * z) * 2.02, nz = (0.6 * x + 0.8 * z) * 2.02;
    x = nx; z = nz; a *= 0.5;
  }
  return s;
}
/** Rumore a creste: ogni ottava è pesata dalla precedente, così le creste restano nette e le valli lisce. */
export function ridged(x, z, oct = 6) {
  let a = 0.5, s = 0, w = 1;
  for (let i = 0; i < oct; i++) {
    let n = 1 - Math.abs(vnoise(x, z) * 2 - 1);
    n *= n;
    s += n * a * w;
    w = clamp(n * 1.7);
    const nx = (0.8 * x - 0.6 * z) * 2.03, nz = (0.6 * x + 0.8 * z) * 2.03;
    x = nx; z = nz; a *= 0.5;
  }
  return s;
}

/**
 * Quota del terreno (funzione deterministica): creste con dominio deformato, un massiccio centrale che la
 * frattura attraversa, catene più alte in lontananza e una conca verso la camera che apre la vista.
 */
export function heightRaw(x, z) {
  const wx = x + 10 * (fbm(x * 0.017 + 3.1, z * 0.017 - 1.7, 3) - 0.47);
  const wz = z + 10 * (fbm(x * 0.017 - 8.2, z * 0.017 + 4.4, 3) - 0.47);
  const r = ridged(wx * 0.027 + 1.3, wz * 0.027 + 5.2, 6);
  const fine = fbm(x * 0.23 + 7, z * 0.23 - 3, 3) - 0.5;
  const dx = x - 1.5, dz = z + 18;
  const massif = Math.exp(-(dx * dx / 330 + dz * dz / 520));
  const far = smoothstep(26, -84, z);
  const near = smoothstep(14, 58, z);
  return r * (6 + 9 * far) + massif * (9 + 15 * r) + fine * (0.5 + 0.8 * r) - 3.4 - near * 2.2;
}

// ---------------------------------------------------------------- pozzo
// Zone della discesa in quota di mondo (y). I confini coincidono con le battute dello scroll.
export const ZONES = {
  floor: -19,        // fondo del canyon: l'imbocco del pozzo
  sediment: [-24, -72],
  basalt: [-72, -120],
  geode: [-120, -168],
  fault: [-168, -212],
  magma: [-212, -250],
  chamber: { y: -288, rx: 64, ry: 44, lake: -296.5 },
};
/** Monolite finale: proporzioni del marchio (quadrato tagliato da una faglia), leggermente più alto che largo. */
export const MONOLITH = { w: 12.5, h: 14.2, d: 5.4 };

/** Asse del pozzo: scende in verticale e serpeggia; l'ampiezza cresce sotto il fondo del canyon. */
export function shaftAxis(y, out = [0, 0]) {
  const k = smoothstep(-22, -60, y);
  const x0 = fracture(WORLD.SHAFT_Z) + (WORLD.GAP_LAB) * 0.5;
  out[0] = x0 + k * (3.4 * Math.sin((y + 20) * 0.031) + 1.5 * Math.sin((y + 20) * 0.083 + 1.3));
  out[1] = WORLD.SHAFT_Z + k * (3.2 * Math.sin((y + 20) * 0.027 + 2.1) + 1.4 * Math.sin((y + 20) * 0.069 + 0.5));
  return out;
}

/** Profondità simulata (metri, narrativa) in funzione della quota di mondo della macchina. */
const DEPTH_KEYS = [[4, 0], [-19, 180], [-72, 1900], [-120, 6200], [-168, 11800], [-212, 19500], [-250, 31000], [-300, 38000]];
export function simulatedDepth(y) {
  if (y >= DEPTH_KEYS[0][0]) return 0;
  for (let i = 1; i < DEPTH_KEYS.length; i++) {
    if (y >= DEPTH_KEYS[i][0]) {
      const a = DEPTH_KEYS[i - 1], b = DEPTH_KEYS[i];
      return lerp(a[1], b[1], (a[0] - y) / (a[0] - b[0]));
    }
  }
  return DEPTH_KEYS[DEPTH_KEYS.length - 1][1];
}
