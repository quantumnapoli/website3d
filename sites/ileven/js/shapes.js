// Ileven — generatori delle configurazioni del campo di particelle.
// Ogni forma restituisce { p: Float32Array(n*3), c: Float32Array(n) }.
// c: 1 = arancio Ileven, 0 = luce fredda, -1 = pulviscolo (tenue).
// Le particelle sono sempre le stesse: cambiano solo le destinazioni, quindi ogni forma
// nasce dalla precedente (morphing) e non c'è mai un taglio.

export function rng(seed = 11) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TAU = Math.PI * 2;

function make(n) { return { p: new Float32Array(n * 3), c: new Float32Array(n) }; }
function put(s, i, x, y, z, c = 0) { s.p[i * 3] = x; s.p[i * 3 + 1] = y; s.p[i * 3 + 2] = z; s.c[i] = c; }

// pulviscolo: riempie un guscio ampio, dà profondità a ogni configurazione
function dust(s, i, R, r0 = 4, r1 = 9) {
  const u = R() * 2 - 1, th = R() * TAU, rr = r0 + (r1 - r0) * Math.pow(R(), 0.7);
  const q = Math.sqrt(1 - u * u);
  put(s, i, Math.cos(th) * q * rr, u * rr * 0.6, Math.sin(th) * q * rr - 2, -1);
}

// punto su un segmento con leggera dispersione
function onLine(R, a, b, jitter = 0.03) {
  const t = R();
  return [
    a[0] + (b[0] - a[0]) * t + (R() - 0.5) * jitter,
    a[1] + (b[1] - a[1]) * t + (R() - 0.5) * jitter,
    a[2] + (b[2] - a[2]) * t + (R() - 0.5) * jitter,
  ];
}

function inSphere(R, r) {
  const u = R() * 2 - 1, th = R() * TAU, rr = r * Math.cbrt(R()), q = Math.sqrt(1 - u * u);
  return [Math.cos(th) * q * rr, u * rr, Math.sin(th) * q * rr];
}

function onSphere(R, r) {
  const u = R() * 2 - 1, th = R() * TAU, q = Math.sqrt(1 - u * u);
  return [Math.cos(th) * q * r, u * r, Math.sin(th) * q * r];
}

/** 0 — Caos: la complessità prima dell'ordine. */
export function chaos(n, R) {
  const s = make(n);
  for (let i = 0; i < n; i++) {
    if (i % 5 === 0) { dust(s, i, R, 3, 10); continue; }
    // nubi turbolente, filamenti a spirale
    const arm = Math.floor(R() * 5), t = R();
    const ang = arm * (TAU / 5) + t * 4.2;
    const rad = 0.6 + t * 4.2;
    const x = Math.cos(ang) * rad + (R() - 0.5) * 1.6 * t;
    const y = (R() - 0.5) * 2.6 * (0.3 + t) + Math.sin(ang * 2) * 0.6;
    const z = Math.sin(ang) * rad * 0.7 + (R() - 0.5) * 1.6;
    put(s, i, x, y, z, R() < 0.12 ? 1 : 0);
  }
  return s;
}

/** Campiona i pixel del logo ufficiale: { x, y, orange } normalizzati. */
export function sampleLogo(img) {
  const w = img.naturalWidth, h = img.naturalHeight;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  const d = ctx.getImageData(0, 0, w, h).data;
  const all = [], mark = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const k = (y * w + x) * 4;
      if (d[k + 3] < 140) continue;
      const orange = d[k] > 150 && d[k + 2] < 110;
      all.push([x, y, orange ? 1 : 0]);
      // il segno "//" a destra del wordmark (esclude il puntino arancio della "i")
      if (orange && x > w * 0.75) mark.push([x, y]);
    }
  }
  return { w, h, all, mark };
}

/** Il marchio ileven: i due "1" inclinati di 30°, ricalcati dal logo registrato (coordinate SVG, viewBox 0 0 123 134). */
export const MARK_POLY = [
  [[51, 11.8], [79.9, 28.5], [19, 134], [0, 123], [50.7, 35.1], [29.6, 22.9]],
  [[93.4, 0], [122.3, 16.7], [61.4, 122.2], [42.4, 111.2], [93.1, 23.3], [72, 11.1]],
];
function inPoly(poly, x, y) {
  let a = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) a = !a;
  }
  return a;
}
/** Un punto del marchio: dentro la superficie o, con probabilità `edge`, sul contorno (che così si legge netto). */
export function markPoint(R, edge = 0.35) {
  if (R() < edge) {
    const poly = MARK_POLY[R() < 0.5 ? 0 : 1];
    let per = 0;
    const len = poly.map((p, i) => { const q = poly[(i + 1) % poly.length]; const l = Math.hypot(q[0] - p[0], q[1] - p[1]); per += l; return l; });
    let t = R() * per, k = 0;
    while (t > len[k]) t -= len[k++];
    const p = poly[k], q = poly[(k + 1) % poly.length], f = t / len[k];
    return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
  }
  for (;;) {
    const x = R() * 123, y = R() * 134;
    if (inPoly(MARK_POLY[0], x, y) || inPoly(MARK_POLY[1], x, y)) return [x, y];
  }
}

/** 1 — Il segno: le due barre parallele del logo, in particelle. */
export function mark(n, R, logo) {
  const s = make(n);
  const pts = logo.mark;
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  for (const [x, y] of pts) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, sc = 4.1 / (maxY - minY);
  for (let i = 0; i < n; i++) {
    if (i % 6 === 0) { dust(s, i, R, 3.5, 9); continue; }
    const [x, y] = pts[Math.floor(R() * pts.length)];
    const depth = (R() - 0.5) * 0.5 * (R() < 0.15 ? 3 : 1);
    put(s, i, (x + R() - cx) * sc, -(y + R() - cy) * sc, depth, i % 9 === 0 ? 0 : 1);
  }
  return s;
}

/** Wordmark completo "ileven //" per il finale. */
export function wordmark(n, R, logo) {
  const s = make(n);
  const pts = logo.all;
  const sc = 6.6 / logo.w;
  for (let i = 0; i < n; i++) {
    if (i % 7 === 0) { dust(s, i, R, 4, 10); continue; }
    const [x, y, o] = pts[Math.floor(R() * pts.length)];
    put(s, i, (x + R() - logo.w / 2) * sc, -(y + R() - logo.h / 2) * sc, (R() - 0.5) * 0.18, o);
  }
  return s;
}

// pila di dischi (il simbolo universale del database), riusata da "dati" e "alta affidabilità"
function dbStack(s, i, R, { x = 0, r = 1.45, h = 0.78, gap = 0.36, disks = 3, warmTop = true } = {}) {
  const k = Math.floor(R() * disks);
  const cy = (k - (disks - 1) / 2) * (h + gap);
  const roll = R();
  const th = R() * TAU;
  if (roll < 0.42) {
    // parete del cilindro
    put(s, i, x + Math.cos(th) * r, cy + (R() - 0.5) * h, Math.sin(th) * r, 0);
  } else if (roll < 0.8) {
    // bordi superiore e inferiore
    const top = R() < 0.55;
    const warm = warmTop && top && k === disks - 1;
    put(s, i, x + Math.cos(th) * r, cy + (top ? h / 2 : -h / 2), Math.sin(th) * r, warm ? 1 : 0);
  } else {
    // faccia superiore, a righe concentriche (le "tracce" del dato)
    const ring = Math.floor(R() * 5) + 1;
    const rr = r * ring / 6 + (R() - 0.5) * 0.02;
    put(s, i, x + Math.cos(th) * rr, cy + h / 2, Math.sin(th) * rr, (k === disks - 1 && ring === 3) ? 1 : 0);
  }
}

/** 2 — Data & Database */
export function data(n, R) {
  const s = make(n);
  for (let i = 0; i < n; i++) {
    if (i % 8 === 0) { dust(s, i, R); continue; }
    dbStack(s, i, R);
  }
  return s;
}

/** 3 — Alta affidabilità: primario e replica, con il flusso che li tiene allineati. */
export function twins(n, R) {
  const s = make(n);
  for (let i = 0; i < n; i++) {
    if (i % 8 === 0) { dust(s, i, R); continue; }
    const roll = R();
    if (roll < 0.74) {
      dbStack(s, i, R, { x: roll < 0.37 ? -1.75 : 1.75, r: 0.82, h: 0.5, gap: 0.24, warmTop: false });
    } else {
      // tre archi di replica tra i due sistemi
      const a = Math.floor(R() * 3), t = R();
      const yy = (a - 1) * 0.74;
      const x = -1.75 + 3.5 * t;
      const lift = Math.sin(t * Math.PI) * (0.38 + a * 0.08);
      put(s, i, x, yy + lift + (R() - 0.5) * 0.04, Math.sin(t * Math.PI) * 0.5 * (a - 1) + (R() - 0.5) * 0.04, 1);
    }
  }
  return s;
}

/** 4 — Infrastrutture: un reticolo, nodi e connessioni attive. */
export function lattice(n, R) {
  const s = make(n);
  const g = 5, step = 0.78, half = (g - 1) * step / 2;
  const active = new Set();
  const ra = rng(4);
  while (active.size < 6) active.add(Math.floor(ra() * g * g * 3));
  for (let i = 0; i < n; i++) {
    if (i % 8 === 0) { dust(s, i, R); continue; }
    if (R() < 0.18) {
      // nodi
      const a = Math.floor(R() * g), b = Math.floor(R() * g), c = Math.floor(R() * g);
      const [dx, dy, dz] = inSphere(R, 0.07);
      put(s, i, a * step - half + dx, b * step - half + dy, c * step - half + dz, 0);
      continue;
    }
    const line = Math.floor(R() * g * g * 3);
    const axis = Math.floor(line / (g * g)), rest = line % (g * g);
    const u = Math.floor(rest / g) * step - half, v = (rest % g) * step - half, t = (R() * 2 - 1) * half;
    const w = active.has(line) ? 1 : 0;
    const j = () => (R() - 0.5) * 0.02;
    if (axis === 0) put(s, i, t, u + j(), v + j(), w);
    else if (axis === 1) put(s, i, u + j(), t, v + j(), w);
    else put(s, i, u + j(), v + j(), t, w);
  }
  return s;
}

/** 5 — Software: strati applicativi sovrapposti (presentazione, logica, integrazione, dati). */
export function layers(n, R) {
  const s = make(n);
  const L = [[-1.25, -0.25], [-0.42, 0.18], [0.42, -0.12], [1.25, 0.28]];
  const W = 3.0, D = 2.0;
  for (let i = 0; i < n; i++) {
    if (i % 8 === 0) { dust(s, i, R); continue; }
    const k = Math.floor(R() * L.length);
    const [y, ox] = L[k];
    if (R() < 0.62) {
      // superficie a griglia di punti (moduli)
      const gx = Math.round((R() - 0.5) * 14) / 14 * W, gz = Math.round((R() - 0.5) * 10) / 10 * D;
      put(s, i, ox + gx + (R() - 0.5) * 0.02, y, gz + (R() - 0.5) * 0.02, 0);
    } else {
      // contorno della lastra
      const t = R() * 2 * (W + D);
      let x, z;
      if (t < W) { x = t - W / 2; z = -D / 2; } else if (t < W + D) { x = W / 2; z = t - W - D / 2; } else if (t < 2 * W + D) { x = t - W - D - W / 2; z = D / 2; } else { x = -W / 2; z = t - 2 * W - D - D / 2; }
      put(s, i, ox + x, y + (R() - 0.5) * 0.02, z, k === 2 ? 1 : 0);
    }
  }
  return s;
}

/** 6 — Cybersecurity: perimetro sferico che protegge un nucleo. */
export function shield(n, R) {
  const s = make(n);
  const r = 2.0;
  for (let i = 0; i < n; i++) {
    if (i % 8 === 0) { dust(s, i, R); continue; }
    const roll = R();
    if (roll < 0.58) {
      // gabbia di meridiani e paralleli
      if (R() < 0.5) {
        const m = Math.floor(R() * 12) * (TAU / 12), u = R() * Math.PI;
        put(s, i, Math.sin(u) * Math.cos(m) * r, Math.cos(u) * r, Math.sin(u) * Math.sin(m) * r, 0);
      } else {
        const p = (Math.floor(R() * 9) + 1) / 10 * Math.PI, th = R() * TAU;
        put(s, i, Math.sin(p) * Math.cos(th) * r, Math.cos(p) * r, Math.sin(p) * Math.sin(th) * r, 0);
      }
    } else if (roll < 0.72) {
      const [x, y, z] = onSphere(R, r);
      put(s, i, x, y, z, -1);
    } else {
      const [x, y, z] = inSphere(R, 0.62);
      put(s, i, x, y, z, 1);
    }
  }
  return s;
}

/** 7 — Cloud, Data & AI: una rete a strati, nodi e pesi. */
export function network(n, R) {
  const s = make(n);
  const layersX = [-2.2, -0.75, 0.75, 2.2], counts = [4, 6, 6, 3];
  const nodes = layersX.map((x, l) => Array.from({ length: counts[l] }, (_, k) => [x, (k - (counts[l] - 1) / 2) * 0.68, (l % 2 ? 0.25 : -0.25)]));
  const edges = [];
  for (let l = 0; l < nodes.length - 1; l++) for (const a of nodes[l]) for (const b of nodes[l + 1]) edges.push([a, b]);
  const flat = nodes.flat();
  for (let i = 0; i < n; i++) {
    if (i % 8 === 0) { dust(s, i, R); continue; }
    if (R() < 0.34) {
      const k = Math.floor(R() * flat.length), [x, y, z] = flat[k], [dx, dy, dz] = onSphere(R, 0.09 + R() * 0.05);
      put(s, i, x + dx, y + dy, z + dz, k >= flat.length - 3 || k % 5 === 2 ? 1 : 0);
    } else {
      const [a, b] = edges[Math.floor(R() * edges.length)];
      const [x, y, z] = onLine(R, a, b, 0.012);
      put(s, i, x, y, z, R() < 0.06 ? 1 : 0);
    }
  }
  return s;
}

/** Posizioni dei cinque poli dell'ecosistema (pentagono). */
export const HUBS = Array.from({ length: 5 }, (_, k) => {
  const a = Math.PI / 2 - k * (TAU / 5);
  return [Math.cos(a) * 2.35, Math.sin(a) * 2.05, 0];
});

/** 8 — Ecosistema, poli separati: competenze distinte. */
export function hubsApart(n, R) {
  const s = make(n);
  for (let i = 0; i < n; i++) {
    if (i % 7 === 0) { dust(s, i, R); continue; }
    const [hx, hy, hz] = HUBS[Math.floor(R() * 5)];
    const [x, y, z] = R() < 0.6 ? onSphere(R, 0.42) : inSphere(R, 0.42);
    put(s, i, hx * 1.18 + x, hy * 1.18 + y, hz + z, 0);
  }
  return s;
}

/** 9 — Ecosistema connesso: ogni polo parla con tutti, al centro il sistema. */
export function hubsLinked(n, R) {
  const s = make(n);
  const pairs = [];
  for (let a = 0; a < 5; a++) for (let b = a + 1; b < 5; b++) pairs.push([HUBS[a], HUBS[b]]);
  for (let i = 0; i < n; i++) {
    if (i % 8 === 0) { dust(s, i, R); continue; }
    const roll = R();
    if (roll < 0.36) {
      const [hx, hy, hz] = HUBS[Math.floor(R() * 5)];
      const [x, y, z] = onSphere(R, 0.3);
      put(s, i, hx + x, hy + y, hz + z, 0);
    } else if (roll < 0.62) {
      const [a, b] = pairs[Math.floor(R() * pairs.length)];
      const [x, y, z] = onLine(R, a, b, 0.015);
      put(s, i, x, y, z, 0);
    } else if (roll < 0.82) {
      // raggi verso il centro
      const h = HUBS[Math.floor(R() * 5)];
      const [x, y, z] = onLine(R, h, [0, 0, 0], 0.015);
      put(s, i, x, y, z, 1);
    } else {
      const [x, y, z] = inSphere(R, 0.42);
      put(s, i, x, y, z, 1);
    }
  }
  return s;
}

/** Percorso del metodo: una curva con cinque tappe. */
export const PATH_X = [-8, -4, 0, 4, 8];
export const pathY = (x) => Math.sin(x * 0.42) * 0.55;
export const pathZ = (x) => Math.cos(x * 0.31) * 0.7 - 0.7;

/** 10 — Il metodo: una linea continua che attraversa cinque fasi. */
export function path(n, R) {
  const s = make(n);
  for (let i = 0; i < n; i++) {
    if (i % 9 === 0) { dust(s, i, R, 4, 11); continue; }
    if (R() < 0.66) {
      const x = -10.5 + R() * 21, rr = 0.05 + R() * R() * 0.12, th = R() * TAU;
      put(s, i, x, pathY(x) + Math.cos(th) * rr, pathZ(x) + Math.sin(th) * rr, 0);
    } else {
      // anelli sulle tappe
      const k = Math.floor(R() * 5), x0 = PATH_X[k], th = R() * TAU;
      const rr = 0.62 + (R() - 0.5) * 0.04;
      put(s, i, x0 + (R() - 0.5) * 0.04, pathY(x0) + Math.cos(th) * rr, pathZ(x0) + Math.sin(th) * rr, 1);
    }
  }
  return s;
}

/**
 * 11 — Costellazione dei partner. `nodes` sono i punti di aggancio (coordinate mondo, z=0)
 * calcolati dalle card HTML; `center` è il segno Ileven al centro.
 */
export function constellation(n, R, nodes, center = [0, 0, 0]) {
  const s = make(n);
  for (let i = 0; i < n; i++) {
    if (i % 8 === 0) { dust(s, i, R, 5, 11); continue; }
    const roll = R();
    const k = Math.floor(R() * nodes.length);
    const nd = nodes[k];
    if (roll < 0.34) {
      // anello attorno al nodo
      const th = R() * TAU, rr = 0.2 + (R() - 0.5) * 0.03;
      put(s, i, nd[0] + Math.cos(th) * rr, nd[1] + Math.sin(th) * rr, (R() - 0.5) * 0.08, 0);
    } else if (roll < 0.74) {
      // flusso verso il centro, leggermente curvo
      const t = R();
      const mx = (nd[0] + center[0]) / 2, my = (nd[1] + center[1]) / 2 + 0.35 * Math.sign(nd[0] || 1);
      const x = (1 - t) * (1 - t) * nd[0] + 2 * (1 - t) * t * mx + t * t * center[0];
      const y = (1 - t) * (1 - t) * nd[1] + 2 * (1 - t) * t * my + t * t * center[1];
      put(s, i, x + (R() - 0.5) * 0.02, y + (R() - 0.5) * 0.02, (R() - 0.5) * 0.06, R() < 0.35 ? 1 : 0);
    } else {
      const [x, y, z] = inSphere(R, 0.34);
      put(s, i, center[0] + x, center[1] + y, center[2] + z * 0.5, 1);
    }
  }
  return s;
}
