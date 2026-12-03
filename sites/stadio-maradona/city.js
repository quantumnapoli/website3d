// Fuorigrotta attorno allo stadio, ricostruita dai dati OpenStreetMap (media/city.json, © OpenStreetMap contributors,
// ODbL; generato da scripts/osm-city.py). Tracciati di strade, binari, aree verdi e impronte degli edifici sono [V];
// altezze degli edifici (quasi nessun edificio ha height o building:levels), alberi nei parchi, traffico e treni sono [S].
import * as THREE from 'three';

const E = 1150; // metà lato dell'area coperta dai dati (metri)

/* ---------------------------------------------------------------- utilità */
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const pairs = (f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i], f[i + 1]]); return o; };
function signedArea(p) { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }
function inPoly(x, z, p) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  }
  return c;
}
function polyLen(p) { let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L; }

/** percorso: punti + lunghezze cumulate, con campionamento per distanza */
function makePath(pts) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = cum[cum.length - 1];
  function at(s, out) {
    s = Math.max(0, Math.min(L, s));
    let lo = 0, hi = cum.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; }
    const seg = cum[hi] - cum[lo] || 1, k = (s - cum[lo]) / seg;
    const a = pts[lo], b = pts[hi];
    out.x = a[0] + (b[0] - a[0]) * k; out.z = a[1] + (b[1] - a[1]) * k;
    out.dx = (b[0] - a[0]) / seg; out.dz = (b[1] - a[1]) / seg;
    return out;
  }
  return { pts, L, at };
}

/** unisce polilinee che condividono gli estremi in catene più lunghe */
function chain(lines) {
  const key = (p) => `${p[0]},${p[1]}`;
  const pool = lines.map((l) => l.slice());
  const out = [];
  while (pool.length) {
    let cur = pool.pop();
    let grown = true;
    while (grown) {
      grown = false;
      for (let i = 0; i < pool.length; i++) {
        const s = pool[i];
        if (key(s[0]) === key(cur[cur.length - 1])) cur = cur.concat(s.slice(1));
        else if (key(s[s.length - 1]) === key(cur[cur.length - 1])) cur = cur.concat(s.slice(0, -1).reverse());
        else if (key(s[s.length - 1]) === key(cur[0])) cur = s.concat(cur.slice(1));
        else if (key(s[0]) === key(cur[0])) cur = s.slice().reverse().concat(cur.slice(1));
        else continue;
        pool.splice(i, 1); grown = true; break;
      }
    }
    out.push(cur);
  }
  return out;
}

/* ---------------------------------------------------------------- suolo */
const AREA_COL = {
  campus: '#57544e', stadium: '#8f8b83', construction: '#7a6e5c', railway: '#6a6159', grass: '#5d7d44', park: '#527a3e',
  wood: '#3e6233', sport: '#4d7a48', parking: '#3c3e43', plaza: '#9c978d', pitch: '#4f8c3d', water: '#2e6f9c',
};
function drawGround(data, W, night) {
  const c = document.createElement('canvas'); c.width = c.height = W;
  const g = c.getContext('2d');
  const k = W / (2 * E);
  const X = (x) => (x + E) * k, Z = (z) => (z + E) * k;
  const path = (f, close) => { g.beginPath(); for (let i = 0; i < f.length; i += 2) (i ? g.lineTo : g.moveTo).call(g, X(f[i]), Z(f[i + 1])); if (close) g.closePath(); };
  g.lineCap = g.lineJoin = 'round';
  if (night) {
    // bagliore dei lampioni: strade principali più calde, vie secondarie più tenui
    g.fillStyle = '#000'; g.fillRect(0, 0, W, W);
    g.filter = `blur(${Math.max(2, W / 700)}px)`;
    for (const [major, w, , , f] of data.r) {
      if (major === 0 && w < 4) continue;
      path(f); g.strokeStyle = major === 2 ? 'rgba(255,170,90,.85)' : major === 1 ? 'rgba(255,190,120,.5)' : 'rgba(255,200,140,.25)';
      g.lineWidth = (w + (major === 2 ? 10 : 6)) * k; g.stroke();
    }
    for (const [kind, f] of data.a) if (kind === 'plaza' || kind === 'stadium' || kind === 'parking') { path(f, true); g.fillStyle = kind === 'stadium' ? 'rgba(255,215,160,.55)' : 'rgba(255,200,140,.28)'; g.fill(); }
    g.filter = 'none';
    fadeEdge(g, W, '0,0,0');
    return c;
  }
  // fondo urbano: cortili e isolati non mappati
  g.fillStyle = '#4b4b49'; g.fillRect(0, 0, W, W);
  // grana leggera
  const r = rng(7);
  for (let i = 0; i < W * 6; i++) { const v = 60 + r() * 30; g.fillStyle = `rgba(${v},${v},${v - 4},.25)`; g.fillRect(r() * W, r() * W, 2, 2); }
  for (const [kind, f] of data.a) {
    path(f, true); g.fillStyle = AREA_COL[kind]; g.fill();
    if (kind === 'pitch') { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = Math.max(1, 0.25 * k * 2); g.stroke(); }
    if (kind === 'water') { g.strokeStyle = '#d8d2c4'; g.lineWidth = 1.2 * k; g.stroke(); }
    if (kind === 'park' || kind === 'grass' || kind === 'wood') {
      // macchie di prato per non avere tinte piatte
      g.save(); path(f, true); g.clip();
      const xs = f.filter((_, i) => i % 2 === 0), zs = f.filter((_, i) => i % 2 === 1);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
      const n = Math.min(400, ((x1 - x0) * (z1 - z0)) / 60);
      for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? 'rgba(20,40,10,.12)' : 'rgba(150,170,90,.10)'; g.beginPath(); g.arc(X(x0 + r() * (x1 - x0)), Z(z0 + r() * (z1 - z0)), (2 + r() * 6) * k, 0, 7); g.fill(); }
      g.restore();
    }
  }
  // binari: massicciata e rotaie
  for (const f of data.rail) { path(f); g.strokeStyle = '#776d62'; g.lineWidth = 4.2 * k; g.stroke(); }
  for (const f of data.rail) { path(f); g.strokeStyle = '#2c2a28'; g.lineWidth = Math.max(1, 1.7 * k); g.stroke(); }
  // marciapiedi, poi asfalto: prima le minori, sopra le principali
  const roads = [...data.r].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  for (const [major, w, , , f] of roads) {
    if (w < 4) continue;
    path(f); g.strokeStyle = '#8b877f'; g.lineWidth = (w + 3.2) * k; g.stroke();
  }
  for (const [major, w, , , f] of roads) {
    path(f);
    if (w < 4) { g.strokeStyle = '#a7a196'; g.lineWidth = Math.max(1, w * k); g.stroke(); continue; }
    g.strokeStyle = major === 2 ? '#2a2c31' : '#33353a'; g.lineWidth = w * k; g.stroke();
  }
  // mezzeria tratteggiata sulle strade principali
  g.setLineDash([3 * k, 6 * k]); g.strokeStyle = 'rgba(240,240,230,.6)'; g.lineWidth = Math.max(1, 0.18 * k * 1.6);
  for (const [major, w, , oneway, f] of roads) if (major === 2 && !oneway && w >= 9) { path(f); g.stroke(); }
  g.setLineDash([]);
  fadeEdge(g, W, '61,62,64');
  return c;
}
// bordo morbido: i dati finiscono a ±1150 m, l'esterno sfuma nel terreno generico
const R_IN = 860, R_OUT = 1110;
function fadeEdge(g, W, rgb) {
  const k = W / (2 * E);
  const gr = g.createRadialGradient(W / 2, W / 2, R_IN * k, W / 2, W / 2, R_OUT * k);
  gr.addColorStop(0, `rgba(${rgb},0)`); gr.addColorStop(1, `rgba(${rgb},1)`);
  g.fillStyle = gr; g.fillRect(0, 0, W, W);
}
const within = (x, z, r = R_OUT - 40) => x * x + z * z < r * r;

/* ---------------------------------------------------------------- edifici */
const PAL = {
  // facciate napoletane: tufo, ocra, rosa antico, bianco sporco, grigio [S]
  0: ['#d8c6a3', '#e4d2b0', '#c8ad86', '#d7b28b', '#e8e0cf', '#c39a76', '#b9b3a7', '#dfcd9e', '#cf9f86', '#ece4d4'],
  1: ['#ebdfc6', '#e3d2b2'], 2: ['#cbbfa8', '#bab4a8', '#c7b49a'], 3: ['#9ea8b1', '#c5c1b7', '#a9b2b8'],
  4: ['#8e8c87', '#a19d94'], 5: ['#6e7176'], 6: ['#d8c6a3', '#cdbb98', '#e2d6bf', '#bcb4a6', '#d2a988', '#c9c3b5'],
};
function buildingsMesh(data) {
  const pos = [], nor = [], col = [], win = [];
  const c = new THREE.Color(), cr = new THREE.Color();
  const r = rng(11);
  for (let bi = 0; bi < data.b.length; bi++) {
    const [kind, h0, f] = data.b[bi];
    if (!within(f[0], f[1])) continue;
    let p = pairs(f);
    if (signedArea(p) < 0) p = p.reverse();
    const shelter = h0 < 0;
    const top = shelter ? -h0 : h0, bot = shelter ? top - 0.45 : 0;
    const pal = PAL[kind] || PAL[6];
    c.set(pal[Math.floor(r() * pal.length)]);
    const seed = r();
    const winOn = !shelter && kind !== 4 && kind !== 5 && top > 6 ? 1 : 0;
    // pareti: normale esterna (dz, -dx) per poligono antiorario in (x, z)
    let u = 0;
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length];
      const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
      const nx = dz / L, nz = -dx / L;
      const quad = [[a, bot, u], [b, top, u + L], [b, bot, u + L], [a, bot, u], [a, top, u], [b, top, u + L]];
      for (const [q, y, uu] of quad) {
        pos.push(q[0], y, q[1]); nor.push(nx, 0, nz); col.push(c.r, c.g, c.b); win.push(uu, y, winOn, top + seed * 0.001);
      }
      u += L;
    }
    // tetto piano (più scuro, guaine e lastrici)
    cr.copy(c).multiplyScalar(0.72).lerp(new THREE.Color('#7d7a74'), 0.5);
    const contour = p.map(([x, z]) => new THREE.Vector2(x, z));
    let tris;
    try { tris = THREE.ShapeUtils.triangulateShape(contour, []); } catch { tris = []; }
    for (const t of tris) {
      const A = p[t[0]], B = p[t[1]], C = p[t[2]];
      const cy = (B[1] - A[1]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[1] - A[1]);
      const tri = cy >= 0 ? [A, B, C] : [A, C, B];
      for (const q of tri) { pos.push(q[0], top, q[1]); nor.push(0, 1, 0); col.push(cr.r, cr.g, cr.b); win.push(0, top, 0, top); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aWin', new THREE.Float32BufferAttribute(win, 4));
  const uniforms = { uNight: { value: 0 } };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0 });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uNight = uniforms.uNight;
    sh.vertexShader = 'attribute vec4 aWin; varying vec4 vWin;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWin = aWin;');
    sh.fragmentShader = 'uniform float uNight; varying vec4 vWin;\nfloat hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\n' + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
  // finestre: griglia di piani (3,2 m) e campate (3,4 m) sulle pareti, piano terra escluso
  float isWin = 0.0; vec2 cellId = vec2(0.0);
  if (vWin.z > 0.5) {
    vec2 cell = vec2(vWin.x / 3.4, (vWin.y - 3.6) / 3.2);
    vec2 fc = fract(cell); cellId = floor(cell);
    isWin = step(0.22, fc.x) * step(fc.x, 0.74) * step(0.28, fc.y) * step(fc.y, 0.8) * step(3.6, vWin.y) * step(vWin.y, vWin.w - 1.2);
    // marcapiano e persiane: piccola variazione di tono per piano
    diffuseColor.rgb *= 0.94 + 0.08 * step(0.92, fc.y);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.19, 0.22), isWin * 0.8);
  }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  if (isWin > 0.5) {
    float r = hh(cellId + fract(vWin.w * 1000.0) * 91.0);
    float lit = step(r, 0.34 * uNight);
    vec3 warm = mix(vec3(1.0, 0.72, 0.4), vec3(0.75, 0.86, 1.0), step(0.8, hh(cellId * 1.7 + 3.1)));
    totalEmissiveRadiance += warm * lit * (0.9 + 0.8 * hh(cellId + 7.0));
  }`);
  };
  const mesh = new THREE.Mesh(g, mat);
  mesh.receiveShadow = true;
  return { mesh, uniforms };
}

/* ---------------------------------------------------------------- alberi */
function treesMesh(data, hiQ) {
  const pts = pairs(data.t).filter(([x, z]) => within(x, z)).map(([x, z]) => [x, z, 0]);
  // nei parchi e nei boschi: alberi distribuiti a caso (densità [S]); nella Mostra prevalgono i pini a ombrello
  const r = rng(23);
  const dens = { park: 1 / 160, wood: 1 / 110, grass: 1 / 900, campus: 1 / 1400 };
  const extra = [];
  for (const [kind, f] of data.a) {
    const d = dens[kind]; if (!d) continue;
    const p = pairs(f);
    const A = Math.abs(signedArea(p));
    let n = Math.round(A * d);
    const xs = p.map((q) => q[0]), zs = p.map((q) => q[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    let guard = n * 6;
    while (n > 0 && guard-- > 0) {
      const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0);
      if (!within(x, z) || !inPoly(x, z, p)) continue;
      extra.push([x, z, kind === 'wood' ? 1 : 0]); n--;
    }
  }
  // mescola e limita
  for (let i = extra.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [extra[i], extra[j]] = [extra[j], extra[i]]; }
  const all = pts.concat(extra.slice(0, hiQ ? 5200 : 1200));
  const n = all.length;
  const trunkG = new THREE.CylinderGeometry(0.22, 0.32, 1, 5); trunkG.translate(0, 0.5, 0);
  const crownG = new THREE.IcosahedronGeometry(1, hiQ ? 1 : 0);
  const trunk = new THREE.InstancedMesh(trunkG, new THREE.MeshStandardMaterial({ color: '#4a3b2e', roughness: 1 }), n);
  const crown = new THREE.InstancedMesh(crownG, new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }), n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  const greens = ['#3f6a2e', '#4c7a35', '#36592a', '#557f3a', '#2f5226'];
  for (let i = 0; i < n; i++) {
    const [x, z, wood] = all[i];
    const pine = !wood && r() < 0.45; // pino a ombrello: fusto alto, chioma larga e piatta
    const H = pine ? 9 + r() * 5 : 5 + r() * 5;
    const th = pine ? H * 0.78 : H * 0.42;
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.28);
    m.compose(p.set(x, 0, z), q, s.set(1, th, 1)); trunk.setMatrixAt(i, m);
    const cw = pine ? 3.4 + r() * 1.6 : 2.2 + r() * 1.6;
    const ch = pine ? 1.4 + r() * 0.5 : cw * (0.9 + r() * 0.3);
    m.compose(p.set(x, th + ch * 0.6, z), q, s.set(cw, ch, cw)); crown.setMatrixAt(i, m);
    crown.setColorAt(i, c.set(greens[Math.floor(r() * greens.length)]).multiplyScalar(0.85 + r() * 0.3));
  }
  const g = new THREE.Group(); g.add(trunk, crown);
  crown.castShadow = false; trunk.castShadow = false;
  return { group: g, count: n };
}

/* ---------------------------------------------------------------- lampioni (luce notturna) */
function lampPoints(data, dot, hiQ) {
  const p = [];
  for (const [major, w, , , f] of data.r) {
    if (major === 0) continue;
    const pts = pairs(f), step = major === 2 ? 30 : 42;
    let acc = step * 0.5;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!L) continue;
      const nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L;
      while (acc < L) {
        const k = acc / L, side = (Math.floor(acc / step) % 2 ? 1 : -1);
        if (within(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k)) p.push(a[0] + (b[0] - a[0]) * k + nx * side * (w / 2 + 1.2), 8, a[1] + (b[1] - a[1]) * k + nz * side * (w / 2 + 1.2));
        acc += step;
      }
      acc -= L;
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  const mat = new THREE.PointsMaterial({ size: hiQ ? 5 : 7, map: dot, color: '#ffc27a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  return new THREE.Points(g, mat);
}

/* ---------------------------------------------------------------- traffico */
function trafficMesh(data, hiQ) {
  const lines = { 2: [], 1: [] };
  for (const [major, w, bridge, oneway, f] of data.r) if (major >= 1 && w >= 6) lines[major].push({ pts: pairs(f), w, oneway });
  const paths = [];
  for (const major of [2, 1]) {
    // le catene si formano tra strade dello stesso rango; le corsie stanno a 1/4 della carreggiata
    const byW = new Map();
    for (const l of lines[major]) { const k = `${l.w}|${l.oneway}`; if (!byW.has(k)) byW.set(k, []); byW.get(k).push(l.pts); }
    for (const [k, ls] of byW) {
      const [w, oneway] = k.split('|').map(Number);
      for (const c of chain(ls)) {
        const L = polyLen(c); if (L < (major === 2 ? 120 : 220)) continue;
        paths.push({ path: makePath(c), w, oneway: !!oneway, major });
      }
    }
  }
  const r = rng(31);
  const cars = [];
  for (const P of paths) {
    const per = P.major === 2 ? 38 : 85;
    const dirs = P.oneway ? [1] : [1, -1];
    for (const d of dirs) {
      const n = Math.max(1, Math.floor(P.path.L / per));
      for (let i = 0; i < n; i++) cars.push({ P, d, s: r() * P.path.L, v: (P.major === 2 ? 10 : 7) * (0.75 + r() * 0.5), lane: P.oneway ? (r() < 0.5 ? -1 : 1) * P.w * 0.22 : P.w * 0.25 });
    }
  }
  for (let i = cars.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cars[i], cars[j]] = [cars[j], cars[i]]; }
  const list = cars.slice(0, hiQ ? 340 : 90);
  // auto: scocca + abitacolo; fari (aLight 1) davanti, stop (aLight 2) dietro; la macchina guarda +x
  const parts = [];
  const body = new THREE.BoxGeometry(4.2, 0.85, 1.8); body.translate(0, 0.65, 0); parts.push([body, 0]);
  const cab = new THREE.BoxGeometry(2.2, 0.65, 1.6); cab.translate(-0.25, 1.38, 0); parts.push([cab, 3]);
  const head = new THREE.BoxGeometry(0.06, 0.22, 1.5); head.translate(2.12, 0.78, 0); parts.push([head, 1]);
  const tail = new THREE.BoxGeometry(0.06, 0.2, 1.5); tail.translate(-2.12, 0.8, 0); parts.push([tail, 2]);
  const pos = [], nor = [], lit = [];
  for (const [p0, l] of parts) { const p = p0.toNonIndexed(); pos.push(...p.attributes.position.array); nor.push(...p.attributes.normal.array); for (let i = 0; i < p.attributes.position.count; i++) lit.push(l); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('aLight', new THREE.Float32BufferAttribute(lit, 1));
  const uniforms = { uNight: { value: 0 } };
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.4 });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uNight = uniforms.uNight;
    sh.vertexShader = 'attribute float aLight; varying float vLight;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLight = aLight;');
    sh.fragmentShader = 'uniform float uNight; varying float vLight;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n if (vLight > 2.5) diffuseColor.rgb = vec3(0.08, 0.1, 0.13);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  if (vLight > 0.5 && vLight < 1.5) totalEmissiveRadiance += vec3(1.0, 0.93, 0.8) * (0.25 + uNight * 3.0);
  if (vLight > 1.5 && vLight < 2.5) totalEmissiveRadiance += vec3(1.0, 0.08, 0.05) * (0.15 + uNight * 2.2);`);
  };
  const mesh = new THREE.InstancedMesh(g, mat, list.length);
  mesh.frustumCulled = false;
  const cols = ['#e9ecef', '#1d2228', '#8f969d', '#b8bdc2', '#2b4f86', '#9c2b2b', '#3a3f45', '#d6d0c4', '#37b6ea'];
  list.forEach((c, i) => mesh.setColorAt(i, new THREE.Color(cols[Math.floor(r() * cols.length)])));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const o = {};
  function update(dt) {
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      c.s += c.v * dt * c.d;
      const L = c.P.path.L;
      if (c.s > L) c.s -= L; else if (c.s < 0) c.s += L;
      c.P.path.at(c.s, o);
      const dx = o.dx * c.d, dz = o.dz * c.d;
      // corsia a destra del verso di marcia: destra = (-dz, dx)
      p.set(o.x - dz * c.lane, 0, o.z + dx * c.lane);
      q.setFromAxisAngle(up, Math.atan2(-dz, dx));
      // comparsa/scomparsa morbida agli estremi della catena
      const edge = Math.min(c.s, L - c.s), k = within(p.x, p.z) ? Math.min(1, edge / 12) : 0;
      m.compose(p, q, sc.setScalar(Math.max(k, 0.0001)));
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  return { mesh, uniforms, update, count: list.length };
}

/* ---------------------------------------------------------------- treni sui binari in superficie */
function trainsMesh(data, hiQ, carsUniforms) {
  const chains = chain(data.rail.map(pairs)).map((c) => makePath(c)).filter((p) => p.L > 300).sort((a, b) => b.L - a.L);
  const tracks = chains.slice(0, hiQ ? 3 : 1);
  const CARS = 4, CL = 20, GAP = 1.2;
  const g0 = new THREE.BoxGeometry(CL, 3.6, 2.9); g0.translate(0, 2.3, 0);
  const strip = new THREE.BoxGeometry(CL - 1.5, 0.8, 2.96); strip.translate(0, 2.8, 0);
  const pos = [], nor = [], lit = [];
  for (const [p0, l] of [[g0, 0], [strip, 1]]) { const p = p0.toNonIndexed(); pos.push(...p.attributes.position.array); nor.push(...p.attributes.normal.array); for (let i = 0; i < p.attributes.position.count; i++) lit.push(l); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('aLight', new THREE.Float32BufferAttribute(lit, 1));
  const mat = new THREE.MeshStandardMaterial({ color: '#d9dde1', roughness: 0.4, metalness: 0.5 });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uNight = carsUniforms.uNight;
    sh.vertexShader = 'attribute float aLight; varying float vLight;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLight = aLight;');
    sh.fragmentShader = 'uniform float uNight; varying float vLight;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n if (vLight > 0.5) diffuseColor.rgb = vec3(0.12, 0.16, 0.2);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n if (vLight > 0.5) totalEmissiveRadiance += vec3(0.85, 0.95, 1.0) * uNight * 1.6;');
  };
  const trains = tracks.map((path, i) => ({ path, s: path.L * (0.2 + i * 0.3), dir: i % 2 ? -1 : 1, v: 0, pause: 0 }));
  const mesh = new THREE.InstancedMesh(g, mat, Math.max(1, trains.length * CARS));
  mesh.frustumCulled = false;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0), o = {};
  const VMAX = 14, LEN = CARS * (CL + GAP), zero3 = new THREE.Vector3(0.0001, 0.0001, 0.0001);
  function update(dt) {
    trains.forEach((t, ti) => {
      // corsa avanti e indietro tra i capolinea del tratto visibile, con sosta
      if (t.pause > 0) { t.pause -= dt; if (t.pause <= 0) t.dir *= -1; }
      else {
        const remain = t.dir > 0 ? t.path.L - LEN / 2 - t.s : t.s - LEN / 2;
        const target = remain < 60 ? Math.max(1.5, remain / 60 * VMAX) : VMAX;
        t.v += (target - t.v) * Math.min(1, dt * 0.6);
        t.s += t.v * dt * t.dir;
        if (remain <= 0.5) { t.v = 0; t.pause = 6; }
      }
      for (let k = 0; k < CARS; k++) {
        const s = t.s + (k - (CARS - 1) / 2) * (CL + GAP);
        t.path.at(s, o);
        p.set(o.x, 0.3, o.z);
        q.setFromAxisAngle(up, Math.atan2(-o.dz, o.dx));
        m.compose(p, q, within(o.x, o.z) ? one : zero3);
        mesh.setMatrixAt(ti * CARS + k, m);
      }
    });
    mesh.instanceMatrix.needsUpdate = true;
  }
  if (!trains.length) mesh.visible = false;
  return { mesh, update };
}

/* ---------------------------------------------------------------- etichette dei luoghi */
const LABEL_KIND = { station: '#37b6ea', monument: '#ffd23f', place: '#ffffff' };
function labelSprites(data, buildings) {
  const grp = new THREE.Group();
  // altezza: sopra l'edificio più alto entro 25 m dal punto
  const tops = pairs([]); void tops;
  const RENAME = { 'Piazzale Vincenzo Tecchio': 'Piazzale Tecchio', 'RAI - Centro Produzione di Napoli': 'RAI Napoli', 'Palacongressi Mostra d\'Oltremare': 'Palacongressi', 'Antico Gasometro di Fuorigrotta': 'Gasometro' };
  const raw = data.l.filter((l) => !['Mostra', 'Colonnato Nord', 'Teatro Mediterraneo'].includes(l[0]) && l[3] !== 'monument').map((l) => [RENAME[l[0]] || l[0], l[1], l[2], l[3]]);
  raw.unshift(['Mostra d\'Oltremare', 330, 470, 'place']);
  // niente etichette sovrapposte: si tiene la prima entro 90 m
  const list = [];
  for (const l of raw) if (!list.some((o) => Math.hypot(o[1] - l[1], o[2] - l[2]) < 90)) list.push(l);
  for (const [name, x, z, kind] of list) {
    let top = 0;
    for (const [, h, f] of buildings) { if (Math.abs(f[0] - x) > 90 || Math.abs(f[1] - z) > 90) continue; const p = pairs(f); if (inPoly(x, z, p)) top = Math.max(top, Math.abs(h)); }
    const c = document.createElement('canvas'); const g = c.getContext('2d');
    const font = '400 40px beNapoli, sans-serif';
    const txt = name.replace(/^Napoli /, '').replace(/^Palacongressi /, 'Palacongressi ').toUpperCase();
    g.font = font; const tw = Math.ceil(g.measureText(txt).width);
    c.width = tw + 96; c.height = 128;
    g.font = font; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(7,11,20,.82)'; g.beginPath(); g.roundRect(4, 6, c.width - 8, 64, 32); g.fill();
    g.fillStyle = LABEL_KIND[kind]; g.beginPath(); g.arc(38, 38, 10, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.fillText(txt, 60, 40);
    // stelo verso il punto
    g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(c.width / 2 - 2, 70, 4, 58);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false }));
    s.center.set(0.5, 0);
    s.userData.aspect = c.width / c.height;
    s.position.set(x, top + 4, z);
    s.renderOrder = 11;
    s.userData.name = name;
    grp.add(s);
  }
  return grp;
}

/* ---------------------------------------------------------------- creazione */
export function createCity(data, { hiQ = true, aniso = 4, dot } = {}) {
  const group = new THREE.Group();
  // 2048 anche su desktop: a 4096 la memoria grafica in più ha fatto perdere il contesto WebGL su un Mac reale
  const W = 2048;
  const day = new THREE.CanvasTexture(drawGround(data, W, false));
  day.colorSpace = THREE.SRGBColorSpace; day.anisotropy = Math.min(aniso, 8);
  const glow = new THREE.CanvasTexture(drawGround(data, 1024, true));
  glow.colorSpace = THREE.SRGBColorSpace;
  const groundMat = new THREE.MeshStandardMaterial({ map: day, roughness: 0.95, emissive: '#ffffff', emissiveMap: glow, emissiveIntensity: 0 });
  // dentro lo stadio il terreno del quartiere non si disegna: stava 4 cm sotto campo e pista e da lontano
  // la profondità non li distingueva più (strisce radiali che sfarfallano). Superellisse del catino allargata di 40 m.
  groundMat.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec2 vWxz;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWxz = (modelMatrix * vec4(transformed, 1.0)).xz;');
    sh.fragmentShader = 'varying vec2 vWxz;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n  if (pow(abs(vWxz.x) / 134.0, 2.4) + pow(abs(vWxz.y) / 92.0, 2.4) < 1.0) discard;');
  };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(2 * E, 2 * E), groundMat);
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.04;
  ground.receiveShadow = hiQ;
  group.add(ground);

  const b = buildingsMesh(data);
  b.mesh.receiveShadow = hiQ;
  group.add(b.mesh);
  const trees = treesMesh(data, hiQ);
  group.add(trees.group);
  const lamps = lampPoints(data, dot, hiQ);
  group.add(lamps);
  const traffic = trafficMesh(data, hiQ);
  group.add(traffic.mesh);
  const trains = trainsMesh(data, hiQ, traffic.uniforms);
  group.add(trains.mesh);
  const labels = labelSprites(data, data.b);
  group.add(labels);

  function update(t, dt, camera, night) {
    b.uniforms.uNight.value = night;
    traffic.uniforms.uNight.value = night;
    groundMat.emissiveIntensity = night * 0.55;
    lamps.material.opacity = night * 0.9;
    traffic.update(dt);
    trains.update(dt);
    // etichette a dimensione costante sullo schermo
    const vis = labels.visible;
    if (vis && camera) {
      const k = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 0.075;
      for (const s of labels.children) {
        const d = camera.position.distanceTo(s.position);
        const h = d * k;
        s.scale.set(h * s.userData.aspect, h, 1);
      }
    }
  }
  return {
    group, labels, update,
    stats: { buildings: data.b.length, trees: trees.count, cars: traffic.count, trains: trains.mesh.count / 4 },
  };
}

/* ---------------------------------------------------------------- orizzonte: rilievi lontani */
// Silhouette alla direzione geografica vera (azimut dal centro del campo). Profili e quote [S] da cartografia generale:
// Vesuvio (Gran Cono 1.281 m, Somma 1.132 m, ~19,7 km a est), collina di Posillipo (~150 m, 1,3-2,8 km tra est e sud-est),
// Camaldoli (458 m, ~3,4 km a nord). Si muovono con la camera in proporzione alla distanza, come oggetti lontani:
// così da quota stadio il Vesuvio resta dietro Posillipo e compare solo salendo in volo.
export function createHorizon(meta) {
  const brg = THREE.MathUtils.degToRad(meta.xBearingDeg);
  const ax = [Math.sin(brg), Math.cos(brg)];   // asse x scena in (est, nord)
  const az = [ax[1], -ax[0]];
  const toScene = (e, n) => [e * ax[0] + n * ax[1], e * az[0] + n * az[1]];
  const D = 2150; // distanza a cui si disegnano
  const items = [];
  // profilo con la base che sfuma nella foschia: nessun bordo netto sotto il rilievo
  const ridgeMat = () => new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color('#1a2438') }, opacity: { value: 1 } },
    vertexShader: 'varying float vY; void main(){ vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 color; uniform float opacity; varying float vY; void main(){ gl_FragColor = vec4(color, opacity * (0.12 + 0.88 * smoothstep(-10.0, 190.0, vY))); }',
    side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: false,
  });
  const mat = ridgeMat();
  const matNear = ridgeMat();
  Object.defineProperty(mat, 'color', { get: () => mat.uniforms.color.value });
  Object.defineProperty(matNear, 'color', { get: () => matNear.uniforms.color.value });
  function ridge(bearingDeg, distM, prof, near) {
    // prof: [[laterale m (positivo = a destra guardando verso il rilievo), quota m], ...]
    const b = THREE.MathUtils.degToRad(bearingDeg);
    const fwd = toScene(Math.sin(b), Math.cos(b));
    const right = toScene(Math.sin(b + Math.PI / 2), Math.cos(b + Math.PI / 2));
    const Dr = Math.min(D, distM);
    const k = Dr / distM;
    // la base scende molto sotto l'orizzonte: la nasconde il terreno, così il rilievo non "galleggia"
    const shape = new THREE.Shape();
    shape.moveTo(prof[0][0] * k, -260);
    for (const [l, h] of prof) shape.lineTo(l * k, h * k);
    shape.lineTo(prof[prof.length - 1][0] * k, -260);
    const geo = new THREE.ShapeGeometry(shape, 1);
    const mesh = new THREE.Mesh(geo, near ? matNear : mat);
    // piano verticale perpendicolare alla direzione di vista
    const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(right[0], 0, right[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-fwd[0], 0, -fwd[1]));
    mesh.quaternion.setFromRotationMatrix(m);
    mesh.userData.base = new THREE.Vector3(fwd[0] * Dr, 0, fwd[1] * Dr);
    mesh.userData.k = k;
    mesh.renderOrder = -1;
    items.push(mesh);
    return mesh;
  }
  const grp = new THREE.Group();
  // Vesuvio: Somma a sinistra (nord), Gran Cono a destra (sud) guardando a est
  grp.add(ridge(92, 19700, [[-8200, 0], [-6200, 160], [-4600, 480], [-3300, 820], [-2400, 1040], [-1700, 1132], [-1250, 1100], [-800, 980], [-300, 870], [200, 900], [700, 1110], [1150, 1281], [1500, 1265], [1800, 1180], [2600, 880], [3800, 520], [5400, 220], [7400, 40], [8600, 0]]));
  // Camaldoli: dorsale a nord
  grp.add(ridge(8, 3400, [[-3200, 40], [-2500, 110], [-1700, 230], [-1000, 350], [-450, 430], [0, 455], [300, 458], [700, 440], [1200, 380], [1800, 290], [2500, 170], [3300, 60]]));
  // collina di Posillipo: crinale tra est e sud-est, vicino
  grp.add(ridge(118, 1900, [[-2400, 40], [-1900, 90], [-1300, 135], [-700, 150], [0, 160], [700, 150], [1400, 130], [2100, 95], [2700, 55], [3200, 20]], true));
  const tmp = new THREE.Vector3();
  const HAZE = new THREE.Color('#58708e');
  function update(camera, fogColor, skyLow) {
    void skyLow;
    // tinta: nebbia atmosferica, il rilievo vicino un po' più scuro
    mat.color.copy(fogColor).lerp(HAZE, 0.45).multiplyScalar(0.8);
    matNear.color.copy(fogColor).lerp(HAZE, 0.3).multiplyScalar(0.55);
    // dall'alto il profilo diventerebbe una quinta piatta: sfuma salendo, pieno ad altezza d'uomo e dagli spalti
    const o = 1 - THREE.MathUtils.smoothstep(camera.position.y, 140, 520) * 0.82;
    mat.uniforms.opacity.value = matNear.uniforms.opacity.value = o;
    grp.visible = o > 0.02;
    for (const it of items) {
      const k = it.userData.k;
      // oggetto lontano: segue la camera di (1 - k)
      tmp.copy(camera.position).multiplyScalar(1 - k);
      it.position.copy(it.userData.base).add(tmp);
    }
  }
  return { group: grp, update, toScene, north: toScene(0, 1), east: toScene(1, 0) };
}

/* ---------------------------------------------------------------- sole */
// posizione apparente del sole (algoritmo NOAA semplificato): elevazione e azimut in gradi, azimut da nord in senso orario
export function sunPosition(date, lat = 40.828, lon = 14.193) {
  const rad = Math.PI / 180;
  const jd = date.getTime() / 86400000 + 2440587.5;
  const n = jd - 2451545.0;
  const L = (280.46 + 0.9856474 * n) % 360;
  const g = ((357.528 + 0.9856003 * n) % 360) * rad;
  const lam = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
  const eps = (23.439 - 0.0000004 * n) * rad;
  const dec = Math.asin(Math.sin(eps) * Math.sin(lam));
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam));
  const gmst = (18.697374558 + 24.06570982441908 * n) % 24;
  const lst = (gmst * 15 + lon) * rad;
  const ha = lst - ra;
  const phi = lat * rad;
  const el = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(ha));
  const az = Math.atan2(-Math.sin(ha), Math.tan(dec) * Math.cos(phi) - Math.sin(phi) * Math.cos(ha));
  return { el: el / rad, az: ((az / rad) + 360) % 360 };
}
