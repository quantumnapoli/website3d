// MONTAMONDO — i monumenti costruiti in codice, in metri veri.
// Ogni monumento è un elenco di PEZZI. Un pezzo ha la sua geometria già in posizione finale, più i dati per muoverlo
// (perno, da dove arriva, quanto è ruotato, quando parte). I dati stanno in una piccola texture letta dal vertex shader:
// così tutto il montaggio, avanti e indietro, lo fa la scheda video e lo scroll resta leggero.
import * as THREE from './three.mjs';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
const UP = V(0, 1, 0);
function caso(seme) { let a = seme >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const fra = (pts, y) => { for (let k = 1; k < pts.length; k++) if (y <= pts[k][0]) { const [a, va] = pts[k - 1], [b, vb] = pts[k]; return va + ((vb - va) * (y - a)) / (b - a); } return pts[pts.length - 1][1]; };

/* ───────── geometrie di base ───────── */
/** Scatola appoggiata a quota y. */
const cassa = (w, h, d, x = 0, y = 0, z = 0, ry = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); return g.translate(x, y + h / 2, z); };
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion();
/** Trave tra due punti. */
const trave = (a, b, s) => {
  const d = b.clone().sub(a), l = d.length(), g = new THREE.BoxGeometry(s, l, s);
  Q.setFromUnitVectors(UP, d.divideScalar(l));
  return g.applyMatrix4(M4.compose(a.clone().add(b).multiplyScalar(0.5), Q, V(1, 1, 1)));
};
const tubo = (r0, r1, h, x, y, z, n = 16, aperto = false) => new THREE.CylinderGeometry(r1, r0, h, n, 1, aperto).translate(x, y + h / 2, z);
const tornio = (pts, n = 24, a0 = 0, a = TAU) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n, a0, a);
/** Pannello con arco (a tutto sesto o acuto), spessore t verso -z. */
function arcata(w, h, aw, ah, t, acuto = false) {
  const s = new THREE.Shape(), r = aw / 2;
  s.moveTo(-w / 2, 0); s.lineTo(-r, 0);
  if (acuto) { const sp = ah - r * 1.15; s.lineTo(-r, sp); s.quadraticCurveTo(-r * 0.96, sp + r * 0.75, 0, ah); s.quadraticCurveTo(r * 0.96, sp + r * 0.75, r, sp); } else { s.lineTo(-r, ah - r); s.absarc(0, ah - r, r, Math.PI, 0, true); }
  s.lineTo(r, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -t);
}
const posa = (g, x, y, z, ry = 0, sx = 1) => { const c = g.clone(); if (sx !== 1) c.scale(sx, 1, 1); if (ry) c.rotateY(ry); return c.translate(x, y, z); };

/* ───────── raccolta dei pezzi ───────── */
class Cantiere {
  constructor(m, fasi, { apri = 0.55, alza = 0.12, schiaccia = 0.8 } = {}) { this.m = m; this.fasi = fasi; this.P = []; this.r = caso(m.metri * 97 + 5); this.o = { apri, alza, schiaccia }; }
  /** geos: elenco di [geometria, tono, spigoli]. f = fase, o = ordine 0..1 nella fase. */
  pezzo(geos, { f, o = 0, off, rot, via = 0, leva = 0, perno } = {}) { this.P.push({ geos: geos.map((g) => (Array.isArray(g) ? [g[0], g[1], g[2] ?? 1] : [g, 'c', 1])), f, o, off, rot, via, leva, perno }); }
  chiudi() { return this; }
  vecchio(nPunti) {
    const { m, P, r, o } = this, nF = this.fasi.length;
    const col = {}; for (const k of ['c', 'testo', 'scuro', 'chiaro', 'pietra']) col[k] = new THREE.Color(m[k]);
    col.vetro = new THREE.Color(m.scuro).lerp(new THREE.Color('#10131a'), 0.35); col.ferro = new THREE.Color('#4a4f57');
    // conta
    let nv = 0, ni = 0, ne = 0;
    for (const p of P) for (const g of p.geos) { if (!g[0].index) { g[0].setIndex([...Array(g[0].attributes.position.count).keys()]); } nv += g[0].attributes.position.count; ni += g[0].index.count; g[3] = g[2] ? new THREE.EdgesGeometry(g[0], 28).attributes.position : null; if (g[3]) ne += g[3].count; }
    const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 4), cl = new Uint8Array(nv * 4), id = new Float32Array(nv), ix = new Uint32Array(ni);
    const ep = new Float32Array(ne * 3), eid = new Float32Array(ne);
    const D = new Float32Array(P.length * 4 * 4), t0 = [], cime = [];
    let v = 0, i = 0, e = 0; const R = Math.max(m.largo, m.alto) / m.scala, tri = [], c = new THREE.Color(), bb = new THREE.Box3(), pv = V(0, 0, 0);
    P.forEach((p, k) => {
      const luce = 0.95 + r() * 0.1; bb.makeEmpty();
      for (const [g, tono, , ed] of p.geos) {
        const a = g.attributes.position, n = g.attributes.normal, base = v; c.copy(col[tono]).multiplyScalar(luce);
        for (let q = 0; q < a.count; q++, v++) {
          pos[v * 3] = a.getX(q); pos[v * 3 + 1] = a.getY(q); pos[v * 3 + 2] = a.getZ(q); bb.expandByPoint(pv.fromBufferAttribute(a, q));
          nor[v * 4] = n.getX(q) * 127; nor[v * 4 + 1] = n.getY(q) * 127; nor[v * 4 + 2] = n.getZ(q) * 127;
          cl[v * 4] = Math.min(255, c.r * 255); cl[v * 4 + 1] = Math.min(255, c.g * 255); cl[v * 4 + 2] = Math.min(255, c.b * 255); cl[v * 4 + 3] = 255; id[v] = k;
        }
        for (let q = 0; q < g.index.count; q++) ix[i++] = base + g.index.array[q];
        if (!p.via) for (let q = i - g.index.count; q < i; q += 3) tri.push(q);
        if (ed) for (let q = 0; q < ed.count; q++, e++) { ep[e * 3] = ed.getX(q); ep[e * 3 + 1] = ed.getY(q); ep[e * 3 + 2] = ed.getZ(q); eid[e] = k; }
      }
      const pn = p.perno || bb.getCenter(V(0, 0, 0)), l = Math.hypot(pn.x, pn.z), an = l > R * 0.03 ? Math.atan2(pn.z, pn.x) : r() * TAU;
      const d = R * o.apri * (0.35 + 0.65 * r()) * (l > R * 0.03 ? 1 : 0.8);
      const off = p.off || V(Math.cos(an) * d, R * o.alza * (0.3 + r()) - pn.y * (1 - o.schiaccia), Math.sin(an) * d);
      const rot = p.rot || V((r() - 0.5) * 1.1, (r() - 0.5) * 1.5, (r() - 0.5) * 1.1);
      const t = p.leva ? (p.f + p.o) / nF : (p.f + p.o * 0.98) / nF; t0.push(t); if (!p.via) cime.push([t, p.leva ? 0 : bb.max.y]);
      D.set([pn.x, pn.y, pn.z, t, off.x, off.y, off.z, r(), rot.x, rot.y, rot.z, p.via, p.leva, 0, 0, 0], k * 16);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true));
    geo.setAttribute('color', new THREE.BufferAttribute(cl, 4, true)); geo.setAttribute('aId', new THREE.BufferAttribute(id, 1)); geo.setIndex(new THREE.BufferAttribute(ix, 1));
    const lin = new THREE.BufferGeometry(); lin.setAttribute('position', new THREE.BufferAttribute(ep, 3)); lin.setAttribute('aId', new THREE.BufferAttribute(eid, 1));
    const tex = new THREE.DataTexture(D, 4, P.length, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true;
    // puntini sulla superficie finita: sono il "puntellato" che aspetta i pezzi
    const A = V(0, 0, 0), B = V(0, 0, 0), C = V(0, 0, 0), cum = new Float32Array(tri.length); let tot = 0;
    tri.forEach((q, k) => { A.fromArray(pos, ix[q] * 3); B.fromArray(pos, ix[q + 1] * 3); C.fromArray(pos, ix[q + 2] * 3); tot += B.sub(A).cross(C.sub(A)).length(); cum[k] = tot; });
    const pt = new Float32Array(nPunti * 4);
    for (let k = 0; k < nPunti; k++) {
      const x = r() * tot; let lo = 0, hi = cum.length - 1; while (lo < hi) { const md = (lo + hi) >> 1; if (cum[md] < x) lo = md + 1; else hi = md; }
      const q = tri[lo]; let a = r(), b = r(); if (a + b > 1) { a = 1 - a; b = 1 - b; }
      A.fromArray(pos, ix[q] * 3); B.fromArray(pos, ix[q + 1] * 3).sub(A); C.fromArray(pos, ix[q + 2] * 3).sub(A); A.addScaledVector(B, a).addScaledVector(C, b);
      pt.set([A.x * m.scala, A.y * m.scala, A.z * m.scala, t0[id[ix[q]]]], k * 4);
    }
    t0.sort((a, b) => a - b); cime.sort((a, b) => a[0] - b[0]); const maxY = Math.max(...cime.map((q) => q[1]));
    /** Quota raggiunta dai pezzi già al loro posto, riportata all'altezza vera. */
    const quota = (b) => { let y = 0; for (const [t, h] of cime) { const s = Math.min(1, Math.max(0, (b * 1.16 - t) / 0.16)); if (s <= 0) break; y = Math.max(y, h * s * s * (3 - 2 * s)); } return (y / maxY) * m.metri; };
    return { m, geo, lin, tex, quota, punti: new THREE.BufferAttribute(pt, 4), t0, fasi: this.fasi, pezzi: P.filter((p) => !p.via).length, vertici: nv };
  }
}

/** Ponteggio lungo una linea di punti: montanti, traversi, diagonali. Pezzi provvisori: a lavoro finito si smontano. */
function ponteggio(K, linea, h, passo, f, s) {
  for (let k = 0; k < linea.length - 1; k++) {
    const [ax, az, bx, bz] = linea[k], [cx, cz, dx, dz] = linea[k + 1], g = [];
    const n = Math.ceil(h / passo);
    for (const [x, z] of [[ax, az], [bx, bz]]) g.push([trave(V(x, 0, z), V(x, h + passo * 0.3, z), s), 'ferro', 0]);
    for (let j = 1; j <= n; j++) {
      const y = (j / n) * h;
      g.push([trave(V(ax, y, az), V(cx, y, cz), s), 'ferro', 0], [trave(V(bx, y, bz), V(dx, y, dz), s), 'ferro', 0], [trave(V(ax, y, az), V(bx, y, bz), s), 'ferro', 0]);
      g.push([trave(V(ax, y - h / n, az), V(cx, y, cz), s * 0.7), 'ferro', 0]);
    }
    K.pezzo(g, { f, o: k / linea.length, via: 1, off: V(0, -h * 1.15, 0), rot: V(0, 0, 0) });
  }
}

/* ───────── TORRE EIFFEL ───────── */
function eiffel(m, n) {
  const K = new Cantiere(m, ['Basamenti in pietra', 'Quattro piloni', 'Archi e primo piano', 'Secondo piano', 'Fusto', 'Cima'], { apri: 0.3, alza: 0.03, schiaccia: 0.82 });
  const O = [[0, 62], [28, 45.5], [57, 33], [86, 25], [115, 19], [150, 13.6], [190, 9.8], [235, 7], [276, 5]], I = [[0, 37], [28, 27], [57, 18.5], [86, 13.6], [115, 9.4]];
  const gamba = (y0, y1, sx, sz) => {
    const g = [], an = (y) => { const o = fra(O, y), i = fra(I, y); return [V(o * sx, y, o * sz), V(i * sx, y, o * sz), V(i * sx, y, i * sz), V(o * sx, y, i * sz)]; }, n = 3;
    for (let k = 0; k < 4; k++) {
      const j = (k + 1) % 4;
      for (let q = 0; q < n; q++) {
        const a = an(y0 + ((y1 - y0) * q) / n), b = an(y0 + ((y1 - y0) * (q + 1)) / n), dx = a[j].clone().sub(a[k]).normalize().multiplyScalar(1.5), f = (p, u) => p[k].clone().lerp(p[j], u);
        g.push([trave(a[k], b[k], 1.5), 'c'], [trave(a[k].clone().add(dx), b[k].clone().add(dx), 0.55), 'c'], [trave(a[j].clone().sub(dx), b[j].clone().sub(dx), 0.55), 'c']);
        for (let z = 0; z < 4; z++) { const p = a[k].clone().lerp(b[k], z / 4), r = a[k].clone().lerp(b[k], (z + 1) / 4).add(dx), p2 = a[j].clone().lerp(b[j], z / 4), r2 = a[j].clone().lerp(b[j], (z + 1) / 4).sub(dx); g.push([trave(p, r, 0.28), 'c'], [trave(p2, r2, 0.28), 'c']); }
        g.push([trave(f(b, 0), f(b, 1), 0.9), 'c'], [trave(f(b, 0).add(V(0, -1.3, 0)), f(b, 1).add(V(0, -1.3, 0)), 0.4), 'c']);
        g.push([trave(f(a, 0.06), f(b, 0.94), 0.62), 'c'], [trave(f(a, 0.94), f(b, 0.06), 0.62), 'c'], [trave(f(a, 0.5), f(b, 0.94), 0.3), 'c'], [trave(f(a, 0.5), f(b, 0.06), 0.3), 'c'], [trave(f(b, 0.5), f(a, 0.94), 0.3), 'c'], [trave(f(b, 0.5), f(a, 0.06), 0.3), 'c']);
      }
    }
    // vano dell'ascensore dentro il pilone
    for (const u of [0.38, 0.62]) { const A = an(y0), B = an(y1); g.push([trave(A[0].clone().lerp(A[2], u), B[0].clone().lerp(B[2], u), 0.7), 'scuro']); }
    return g;
  };
  const S = [[1, 1], [-1, 1], [-1, -1], [1, -1]], R = K.r;
  S.forEach(([sx, sz], k) => {
    K.pezzo([[cassa(30, 3, 30, 49.5 * sx, 0, 49.5 * sz), 'pietra', 1], [cassa(27, 2, 27, 49.5 * sx, 3, 49.5 * sz), 'pietra', 1], ...[[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => [cassa(5, 3, 5, (49.5 + 12 * a) * sx, 4.5, (49.5 + 12 * b) * sz), 'pietra'])], { f: 0, o: k / 4 });
    const L = [6, 19, 32, 45, 57];
    for (let j = 0; j < 4; j++) K.pezzo(gamba(L[j], L[j + 1], sx, sz), { f: 1, o: (j + k * 0.2) / 4 });
    const U = [63, 76, 89, 102, 115];
    for (let j = 0; j < 4; j++) K.pezzo(gamba(U[j], U[j + 1], sx, sz), { f: 3, o: (j + k * 0.2) / 5 });
  });
  for (let k = 0; k < 4; k++) {
    const g = [], ry = (k * Math.PI) / 2, N = 26, pt = (a, rx, h) => { const y = 6 + h * Math.sin(a); return V(rx * Math.cos(a), y, fra(O, y) - 0.5); };
    for (let j = 0; j < N; j++) {
      const a = Math.PI * (0.06 + 0.88 * (j / N)), b = Math.PI * (0.06 + 0.88 * ((j + 1) / N));
      g.push(trave(pt(a, 35.5, 32), pt(b, 35.5, 32), 1.1), trave(pt(a, 40, 38), pt(b, 40, 38), 1.1), trave(pt(a, 37.6, 35), pt(b, 37.6, 35), 0.5), trave(pt(a, 35.5, 32), pt(b, 40, 38), 0.45), trave(pt(b, 35.5, 32), pt(a, 40, 38), 0.45), trave(pt(b, 35.5, 32), pt(b, 40, 38), 0.6));
    }
    K.pezzo(g.map((x) => [x.rotateY(ry), 'c', 0]), { f: 2, o: k * 0.1 });
    const piano = (y, L, h, f, o) => {
      const e = L / 2, q = [[cassa(L, 0.9, L * 0.2, 0, y + h, L * 0.4), 'c'], [cassa(L + 1.6, 0.8, 1.6, 0, y + h - 0.6, e), 'c'], [cassa(L, 0.8, 1, 0, y, e - 1), 'c'], [cassa(L + 3, 0.35, 0.35, 0, y + h + 2.6, e + 1.2), 'c'], [cassa(L + 3, 0.5, 3, 0, y + h + 0.4, e - 0.2), 'c'], [cassa(L * 0.96, 0.5, 5.4, 0, y + h + 5.6, e - 3.2), 'c'], [cassa(L * 0.9, 4.2, 3.4, 0, y + h + 0.9, e - 4.4), 'vetro']];
      const nn = Math.round(L / 2.3);
      for (let j = 0; j <= nn; j++) { const x = -e + (j * L) / nn; q.push([cassa(0.3, h, 0.7, x, y, e - 1), 'c'], [cassa(0.18, 2, 0.18, x, y + h + 0.8, e + 1.2), 'c'], [cassa(0.35, 4.8, 0.35, x * 0.94, y + h + 0.9, e - 2.6), 'c']); if (j < nn) q.push([trave(V(x, y + 0.4, e - 0.9), V(x + L / nn, y + h - 0.4, e - 0.9), 0.28), 'c'], [trave(V(x + L / nn, y + 0.4, e - 0.9), V(x, y + h - 0.4, e - 0.9), 0.28), 'c']); }
      const na = Math.round(L / 5.8); for (let j = 0; j < na; j++) { const x = -e + ((j + 0.5) * L) / na; q.push([new THREE.TorusGeometry(L / na / 2 - 0.2, 0.22, 5, 10, Math.PI).translate(x, y + h * 0.2, e + 0.5), 'c']); }
      K.pezzo(q.map(([gg, t]) => [gg.rotateY(ry), t]), { f, o });
    };
    piano(55, 69, 6, 2, 0.5 + k * 0.12); piano(113, 41, 4.5, 3, 0.84 + k * 0.04);
  }
  const NY = 26, Y = []; for (let k = 0; k <= NY; k++) Y.push(119 + 157 * (1 - Math.pow(1 - k / NY, 1.2)));
  const qa = (y) => { const o = fra(O, y); return [V(o, y, o), V(-o, y, o), V(-o, y, -o), V(o, y, -o)]; };
  for (let j = 0; j < NY; j++) {
    const g = [], a = qa(Y[j]), b = qa(Y[j + 1]), w = 1.5 - j * 0.025, c = Math.max(0.24, 0.5 - j * 0.01);
    for (let k = 0; k < 4; k++) {
      const q = (k + 1) % 4, A = (u) => a[k].clone().lerp(a[q], u), B = (u) => b[k].clone().lerp(b[q], u);
      g.push([trave(a[k], b[k], w), 'c'], [trave(B(0), B(1), 0.8), 'c']);
      for (const u of [0.14, 0.34, 0.66, 0.86]) g.push([trave(A(u), B(u), c * (u === 0.34 || u === 0.66 ? 1.7 : 1)), 'c']);
      for (const [u, v] of [[0, 0.34], [0.34, 0.66], [0.66, 1]]) g.push([trave(A(u), B(v), c), 'c'], [trave(A(v), B(u), c), 'c']);
    }
    g.push([cassa(2.6, Y[j + 1] - Y[j], 2.6, 0, Y[j], 0), 'scuro']);
    if (j === 11) g.push([cassa(19, 0.8, 19, 0, Y[j]), 'c'], [cassa(20, 0.3, 20, 0, Y[j] + 2), 'c']);
    K.pezzo(g, { f: 4, o: j / NY });
  }
  const cima = [[cassa(16.5, 1, 16.5, 0, 275), 'c'], [cassa(13.5, 4, 13.5, 0, 276), 'c'], [cassa(13.8, 1.6, 13.8, 0, 277.4), 'vetro'], [cassa(16, 0.7, 16, 0, 280), 'c'], [cassa(16.4, 0.25, 16.4, 0, 283.2), 'c'], [cassa(8.5, 6, 8.5, 0, 280.6), 'c'], [cassa(8.8, 2.4, 8.8, 0, 282), 'vetro'], [cassa(11, 0.7, 11, 0, 286.6), 'c']];
  for (let j = 0; j < 40; j++) { const u = (j % 10) / 10 * 16 - 8, s = Math.floor(j / 10); cima.push([cassa(0.2, 2.6, 0.2, s % 2 ? (s - 2) * 8 : u, 280.6, s % 2 ? u : (s - 1) * 8), 'c']); }
  for (let j = 0; j < 12; j++) { const a = (j / 12) * TAU; cima.push([trave(V(Math.cos(a) * 5, 274, Math.sin(a) * 5), V(Math.cos(a) * 8, 275.4, Math.sin(a) * 8), 0.4), 'c']); }
  K.pezzo(cima, { f: 5, o: 0 });
  K.pezzo([[tornio([[4.6, 287.2], [4.7, 289], [4.2, 292], [2.8, 294.6], [1.6, 295.6], [1.5, 297.5], [2.2, 297.7], [2.2, 298.4], [0.9, 299]], 20), 'c'], ...[...Array(8).keys()].map((j) => { const a = (j / 8) * TAU; return [trave(V(Math.cos(a) * 4.8, 287, Math.sin(a) * 4.8), V(Math.cos(a) * 1.6, 296, Math.sin(a) * 1.6), 0.35), 'c']; })], { f: 5, o: 0.35 });
  const ant = [[tubo(0.85, 0.6, 14, 0, 299, 0), 'c'], [tubo(0.5, 0.3, 10, 0, 313, 0), 'pietra'], [tubo(0.22, 0.08, 7, 0, 323, 0), 'c']]; for (let j = 0; j < 9; j++) for (let k = 0; k < 4; k++) ant.push([cassa(0.25, 1.7, 1.1, 1.25, 300 + j * 2.4, 0, 0).rotateY((k * Math.PI) / 2), k % 2 ? 'pietra' : 'c']);
  K.pezzo(ant, { f: 5, o: 0.65 });
  return K.chiudi(n);
}

/* ───────── COLOSSEO ───────── */
function colosseo(m, n) {
  const K = new Cantiere(m, ['Arena e sotterranei', 'Gradinate', 'Anello interno', 'Primo ordine', 'Secondo e terzo ordine', 'Attico'], { apri: 0.15, alza: 0.15, schiaccia: 1 });
  const N = 80;
  // punti a passo costante su un'ellisse
  const ell = (a, b) => { const M = 2000, P = [0]; let l = 0; for (let k = 1; k <= M; k++) { const t0 = ((k - 1) / M) * TAU, t1 = (k / M) * TAU; l += Math.hypot(a * (Math.cos(t1) - Math.cos(t0)), b * (Math.sin(t1) - Math.sin(t0))); P.push(l); } const o = []; let j = 0; for (let k = 0; k < N; k++) { const s = (k / N) * l; while (P[j + 1] < s) j++; o.push(((j + (s - P[j]) / (P[j + 1] - P[j])) / M) * TAU); } return o.map((t) => [a * Math.cos(t), b * Math.sin(t)]); };
  const base = (E, k) => { const A = E[k % N], B = E[(k + 1) % N], x = (A[0] + B[0]) / 2, z = (A[1] + B[1]) / 2, dx = B[0] - A[0], dz = B[1] - A[1]; return { x, z, w: Math.hypot(dx, dz), ry: Math.atan2(dz, -dx) }; };
  const E0 = ell(94, 78), E1 = ell(82, 66), W = 6.8;
  const parti = (h, d, aw, ah) => { const r = aw / 2, sp = ah - r; return [[arcata(W, h, aw, ah, d), 'c'], [tubo(0.72, 0.62, h - 3.6, -W / 2, 1, 0.25, 14), 'chiaro'], [cassa(1.9, 1, 1.5, -W / 2, 0.1, 0.3), 'chiaro'], [cassa(1.7, 0.45, 1.3, -W / 2, h - 2.6, 0.3), 'chiaro'], [cassa(2, 0.4, 1.6, -W / 2, h - 2.15, 0.35), 'chiaro'],
    [cassa(W, 0.7, d + 0.9, 0, h - 1.75, -d / 2 + 0.3), 'chiaro'], [cassa(W, 0.5, d + 1.5, 0, h - 1.05, -d / 2 + 0.5), 'chiaro'], [cassa(W, 0.75, d + 2.3, 0, h - 0.55, -d / 2 + 0.7), 'chiaro'], 
    [new THREE.TorusGeometry(r + 0.3, 0.26, 5, 14, Math.PI).translate(0, sp, 0.06), 'chiaro'], [cassa(0.8, 0.4, d + 0.5, -r - 0.35, sp - 0.4, -d / 2 + 0.1), 'chiaro'], [cassa(0.8, 0.4, d + 0.5, r + 0.35, sp - 0.4, -d / 2 + 0.1), 'chiaro'], [cassa(0.7, 1, 0.6, 0, ah - 0.1, 0.05), 'chiaro']]; };
  const metti = (E, k, L, y) => { const b = base(E, k); return L.map(([g, t, e = 1]) => [posa(g, b.x, y, b.z, b.ry, b.w / W), t, e]); };
  // platea a spicchi
  const spicchio = (E, k0, k1, f0, f1, y0, y1) => { const g = new THREE.BoxGeometry(1, 1, 1, 2, 1, 1), p = g.attributes.position; for (let q = 0; q < p.count; q++) { const u = p.getX(q) + 0.5, h = p.getY(q) + 0.5, r = p.getZ(q) + 0.5, kk = k1 + (k0 - k1) * u, a = E[Math.floor(kk) % N], b = E[(Math.floor(kk) + 1) % N], t = kk - Math.floor(kk), ff = f1 + (f0 - f1) * r; p.setXYZ(q, (a[0] + (b[0] - a[0]) * t) * ff, y0 + (y1 - y0) * h, (a[1] + (b[1] - a[1]) * t) * ff); } g.computeVertexNormals(); return g; };
  for (let k = 0; k < N; k += 4) K.pezzo([[spicchio(E0, k, k + 4, 0.42, 1.06, 0, 1), 'pietra']], { f: 0, o: (k / N) * 0.5, off: V(0, -8, 0), rot: V(0, 0, 0) });
  for (let j = 0; j < 9; j++) { const z = -20 + j * 5, x = 40 * Math.sqrt(1 - (z / 27) ** 2); K.pezzo([[cassa(x * 2, 5, 1.1, 0, 0.6, z), j % 2 ? 'c' : 'chiaro']], { f: 0, o: 0.5 + j * 0.055 }); }
  for (let k = 0; k < N; k += 4) {
    const g = []; for (let s = 0; s < 11; s++) { const f0 = 0.5 + s * 0.0162; g.push([spicchio(E0, k + (s % 5 === 4 ? 0 : 0.07), k + (s % 5 === 4 ? 4 : 3.93), f0, f0 + 0.018, 1, 5 + s * 0.64), s % 5 === 4 ? 'c' : 'chiaro']); }
    K.pezzo(g, { f: 1, o: (k / N) * 0.6 });
    const g2 = []; const rott = 5 + ((k * 37) % 7); for (let s = 0; s < 12; s++) { const f0 = 0.68 + s * 0.0135, alt = 12 + s * 0.95; if (s > rott) { g2.push([spicchio(E0, k + 0.6, k + 1, 0.76, 0.84, 1, 15 + ((k * 13) % 6)), 'c'], [spicchio(E0, k + 2.6, k + 3, 0.76, 0.84, 1, 14 + ((k * 29) % 7)), 'c']); break; } g2.push([spicchio(E0, k + 0.08, k + 3.92, f0, f0 + 0.015, 1, alt), 'chiaro']); }
    K.pezzo(g2, { f: 1, o: 0.35 + (k / N) * 0.6 });
  }
  const i1 = parti(10.8, 3, 4.1, 7.6), i2 = parti(11.4, 3, 4, 7.4), i3 = parti(9.5, 2.4, 3.8, 6.6);
  for (let k = 0; k < N; k += 2) {
    K.pezzo([...metti(E1, k, i1, 1), ...metti(E1, k + 1, i1, 1)], { f: 2, o: (k / N) * 0.6 });
    K.pezzo([...metti(E1, k, i2, 11.8), ...metti(E1, k + 1, i2, 11.8)], { f: 2, o: 0.3 + (k / N) * 0.6 });
    if ((k * 13) % 9 < 4 || (k > 6 && k < 38)) K.pezzo([...metti(E1, k, i3, 23.2), ...((k * 5) % 7 < 5 ? metti(E1, k + 1, i3, 23.2) : [])], { f: 2, o: 0.4 + (k / N) * 0.6 });
  }
  // facciata esterna: ne resta in piedi un tratto, con le due estremità a gradoni
  const da = 4, a = 42, o1 = parti(11.6, 4, 4.3, 8.2), o2 = parti(11.8, 3.8, 4.2, 7.9), o3 = parti(11.6, 3.6, 4.2, 7.8);
  const at = [[cassa(W, 12.4, 3.2, 0, 0, -1.6), 'c'], [cassa(0.9, 11, 0.6, -W / 2, 0, 0.2), 'chiaro', 0], [cassa(W, 0.6, 4, 0, 10.9, -1.1), 'chiaro'], [cassa(W, 0.8, 5, 0, 11.5, -0.9), 'chiaro'], [cassa(W, 0.6, 3.9, 0, 0, -1.4), 'chiaro'], [cassa(1.5, 0.7, 1, -W / 2, 10.2, 0.3), 'chiaro'], [cassa(1.7, 2.2, 0.3, 0, 4.2, 0.05), 'vetro', 0], [cassa(0.7, 0.8, 1, -1.6, 8.4, 0.4), 'chiaro', 0], [cassa(0.7, 0.8, 1, 1.6, 8.4, 0.4), 'chiaro', 0]];
  [[o1, 1, 0, 3, 0], [o2, 12.6, 1, 4, 0], [o3, 24.4, 2, 4, 0.45], [at, 36, 3, 5, 0]].forEach(([g, y, s, f, o]) => {
    for (let k = da + s; k < a - s; k += 2) K.pezzo([...metti(E0, k, g, y), ...(k + 1 < a - s ? metti(E0, k + 1, g, y) : [])], { f, o: o + ((k - da) / (a - da)) * (f === 4 ? 0.5 : 0.95) });
  });
  const sp = []; for (let k = da + 1; k < a; k += 3) { const x = E0[k]; sp.push([x[0] * 1.045, x[1] * 1.055, x[0] * 1.095, x[1] * 1.115]); }
  ponteggio(K, sp, 47, 8, 2.6, 0.45);
  return K.chiudi(n);
}

/* ───────── TOWER BRIDGE ───────── */
function towerbridge(m, n) {
  const K = new Cantiere(m, ['Piloni nel fiume', 'Le due torri', 'Guglie', 'Passerelle', 'Catene e strada', 'Ponte levatoio'], { apri: 0.13, alza: 0.17, schiaccia: 1 });
  for (const s of [-1, 1]) {
    const X = 39 * s, sh = new THREE.Shape(); [[-10.5, -20], [0, -29], [10.5, -20], [10.5, 20], [0, 29], [-10.5, 20]].forEach(([x, y], k) => (k ? sh.lineTo(x, y) : sh.moveTo(x, y)));
    const pil = (h, y, k) => new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2).scale(k, 1, k).translate(X, y, 0), oo = s > 0 ? 0.12 : 0;
    K.pezzo([[pil(4, 0, 1.06), 'pietra']], { f: 0, o: oo }); K.pezzo([[pil(5, 4, 1), 'chiaro']], { f: 0, o: 0.3 + oo });
    // piano terra con il passaggio della strada
    const por = arcata(15, 13, 8.4, 10.4, 2.4, true);
    K.pezzo([[posa(por, X + 8, 9, 0, Math.PI / 2, 1.1), 'pietra'], [posa(por, X - 8, 9, 0, -Math.PI / 2, 1.1), 'pietra'], [cassa(14, 13, 2.6, X, 9, 7.4), 'pietra'], [cassa(14, 13, 2.6, X, 9, -7.4), 'pietra'], [cassa(17.4, 1, 18.4, X, 21.4, 0), 'c'], ...[-1, 1].flatMap((z) => [[cassa(4.4, 6, 0.3, X, 12, 8.75 * z), 'vetro', 0], [cassa(5.4, 0.7, 0.8, X, 18.2, 8.8 * z), 'chiaro', 0]])], { f: 1, o: oo });
    [[22.4, 9], [31.4, 9], [40.4, 8.6]].forEach(([y, h], j) => {
      const g = [[cassa(15.4, h, 16.4, X, y, 0), 'pietra'], [cassa(17, 0.9, 18, X, y + h - 0.5, 0), j === 2 ? 'c' : 'chiaro']];
      for (const z of [-1, 1]) {
        for (const d of [-3.7, 0, 3.7]) for (const L of [0, 1]) { const w = d ? 1.5 : 2.2, fin = [[arcata(w + 0.9, h * 0.66, w, h * 0.58, 0.7, true), 'chiaro'], [cassa(w, h * 0.56, 0.15, 0, 0, -0.5), 'vetro'], [cassa(0.16, h * 0.55, 0.3, 0, 0, -0.35), 'chiaro'], [cassa(w, 0.16, 0.3, 0, h * 0.28, -0.35), 'chiaro']]; for (const [q, t] of fin) g.push([L ? q.translate(d, 0, 8.2 + 0.55).rotateY(z > 0 ? 0 : Math.PI).translate(X, y + h * 0.16, 0) : q.translate(d, 0, 7.7 + 0.55).rotateY((z * Math.PI) / 2).translate(X, y + h * 0.16, 0), t]); }
        if (j === 2) for (let q = -3; q <= 3; q++) g.push([cassa(1.2, 1.2, 0.8, X + q * 2, y + h + 0.3, 8.5 * z), 'chiaro'], [cassa(0.8, 1.2, 1.2, X + 8 * z, y + h + 0.3, q * 2), 'chiaro']);
        g.push([cassa(10, 0.6, 0.9, X, y + h * 0.8, 8.2 * z), 'chiaro', 0], [cassa(0.9, 0.6, 10, X + 7.7 * z, y + h * 0.8, 0), 'chiaro', 0]);
      }
      K.pezzo(g, { f: 1, o: 0.25 + j * 0.24 + oo * 0.6 });
    });
    for (const [a, b] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
      const x = X + 7.8 * a, z = 8.3 * b, q = (a + b + 2) * 0.04;
      K.pezzo([[tubo(2.1, 2.1, 20, x, 9, z), 'chiaro'], [tubo(2.4, 2.4, 0.9, x, 28.4, z), 'c', 0]], { f: 1, o: 0.3 + q + oo });
      K.pezzo([[tubo(2.1, 2.1, 22, x, 29.3, z), 'chiaro'], [tubo(2.6, 2.6, 1, x, 50.6, z), 'c', 0]], { f: 1, o: 0.7 + q + oo });
      K.pezzo([[tubo(2.3, 0.1, 8.5, x, 51.6, z), 'c'], ...[0, 1, 2, 3, 4, 5, 6, 7].map((q) => [cassa(0.5, 1.4, 0.5, x + 2.3 * Math.cos((q * TAU) / 8), 51.4, z + 2.3 * Math.sin((q * TAU) / 8)), 'chiaro']), [tubo(2.45, 2.45, 0.5, x, 38, z), 'chiaro'], [tubo(2.45, 2.45, 0.5, x, 44.5, z), 'chiaro'], [tubo(0.16, 0.1, 2.4, x, 60, z, 5), 'c', 0]], { f: 2, o: 0.45 + q + oo });
    }
    const tet = new THREE.ConeGeometry(1, 1, 4, 1).rotateY(Math.PI / 4).scale(9.6, 13, 10.4).translate(X, 49.4 + 6.5, 0);
    K.pezzo([[tet, 'c'], [tubo(0.3, 0.15, 4, X, 61, 0, 5), 'c', 0], ...[-1, 1].map((z) => [cassa(5, 6, 2.4, X, 49.4, 7.2 * z), 'pietra']), ...[-1, 1].map((z) => [new THREE.ConeGeometry(1, 1, 4, 1).rotateY(Math.PI / 4).scale(3.8, 4.5, 2).translate(X, 57.6, 7.2 * z), 'c'])], { f: 2, o: oo });
    // torrette alle rive
    const Y = 121 * s;
    K.pezzo([[cassa(26, 9, 27, Y + 8 * s, 0, 0), 'pietra']], { f: 0, o: 0.5 + oo });
    K.pezzo([[posa(arcata(18, 14, 9, 10, 8, true), Y + 4, 9, 0, Math.PI / 2), 'pietra'], [cassa(9.4, 1, 19.4, Y, 22.6, 0), 'c'], [new THREE.ConeGeometry(1, 1, 4, 1).rotateY(Math.PI / 4).scale(5.6, 6, 11).translate(Y, 26.6, 0), 'c'], ...[-1, 1].flatMap((z) => [-1, 1].map((x) => [tubo(1.1, 1.1, 19, Y + 4 * x, 9, 9 * z), 'chiaro'])), ...[-1, 1].flatMap((z) => [-1, 1].map((x) => [tubo(1.3, 0.05, 4, Y + 4 * x, 28, 9 * z), 'c', 0]))], { f: 1, o: 0.6 + oo });
    // catene: due correnti curvi con le diagonali, e i tiranti fino alla strada
    const lato = (z) => {
      const N = 14, su = (u) => { const x = 47 + u * 70; return V(x * s, u < 0.72 ? 13 + 28 * (1 - u / 0.72) ** 1.9 : 13 + 11 * ((u - 0.72) / 0.28) ** 1.5, z); }, sp = (u) => 3.4 * Math.sin(Math.min(1, u / 0.72) * Math.PI) + (u > 0.72 ? 1.6 * Math.sin(((u - 0.72) / 0.28) * Math.PI) : 0);
      for (let t = 0; t < 2; t++) {
        const g = [];
        for (let j = t * 7; j < t * 7 + 7; j++) {
          const a = su(j / N), b = su((j + 1) / N), a2 = a.clone().add(V(0, -sp(j / N) * 0.1, 0)), b2 = b.clone(); a2.y = a.y + sp(j / N); b2.y = b.y + sp((j + 1) / N);
          g.push([trave(a, b, 1.1), 'c', 0], [trave(a2, b2, 1.1), 'c', 0], [trave(a, b2, 0.5), 'c', 0], [trave(b, b2.clone().add(V(0, 0.05, 0)), 0.6), 'c', 0], [trave(V(b.x, 11, z), b, 0.4), 'c', 0]);
        }
        K.pezzo(g, { f: 4, o: 0.45 + t * 0.2 + oo });
      }
    };
    lato(8.4); lato(-8.4);
    for (let j = 0; j < 4; j++) { const x = (47 + 17.5 * j + 8.75) * s; K.pezzo([[cassa(17.5, 1.6, 18, x, 9.4, 0), 'chiaro'], ...[-1, 1].map((z) => [cassa(17.5, 2.6, 0.7, x, 9.4, 9 * z), 'c'])], { f: 4, o: j * 0.1 + oo }); }
    K.pezzo([[cassa(17, 1.6, 9.6, X, 9.2, 0), 'chiaro']], { f: 4, o: 0.02 });
    // ponte levatoio: metà per parte, incernierato alla torre
    const L = 30.5, g = [[cassa(L, 1.3, 15, (L / 2) * s, 9.7, 0), 'chiaro']];
    for (const z of [-7.6, 7.6]) {
      g.push([cassa(L, 2, 0.6, (L / 2) * s, 9.7, z), 'c']);
      for (let j = 0; j < 6; j++) { const a = L * (1 - j / 6), b = L * (1 - (j + 1) / 6), ya = 9.7 - 5 * (1 - j / 6) ** 2, yb = 9.7 - 5 * (1 - (j + 1) / 6) ** 2; g.push([trave(V(a * s, ya, z), V(b * s, yb, z), 0.9), 'c', 0], [trave(V(a * s, ya, z), V(b * s, 9.7, z), 0.5), 'c', 0], [trave(V(b * s, yb - 0.02, z), V(b * s, 10, z), 0.5), 'c', 0]); }
    }
    K.pezzo(g, { f: 5, o: 0.1 + oo, leva: -s, perno: V(L * s, 9.7, 0), off: V(-6 * s, 34, 26 * s), rot: V(0.4 * s, 0.5, 0.3 * s) });
  }
  for (const z of [-5.6, 5.6]) for (let t = 0; t < 4; t++) {
    const g = [], x0 = -31 + t * 15.5, N = 4;
    g.push([cassa(15.5, 0.9, 3.4, x0 + 7.75, 41, z), 'c'], [cassa(15.5, 0.8, 3.8, x0 + 7.75, 46, z), 'c']);
    for (const d of [-1.6, 1.6]) for (let j = 0; j < N; j++) { const a = x0 + (j * 15.5) / N, b = x0 + ((j + 1) * 15.5) / N; g.push([trave(V(a, 41.6, z + d), V(b, 46.2, z + d), 0.5), 'c', 0], [trave(V(b, 41.6, z + d), V(a, 46.2, z + d), 0.5), 'c', 0], [cassa(0.6, 4.6, 0.5, b, 41.6, z + d), 'c', 0]); }
    K.pezzo(g, { f: 3, o: t * 0.2 + (z > 0 ? 0.12 : 0) });
  }
  for (const s of [-1, 1]) { const q = []; for (let k = 0; k < 5; k++) q.push([(28 + k * 5.5) * s, 12.5, (28 + k * 5.5) * s, 17]); ponteggio(K, q, 52, 8.6, 0.7, 0.42); }
  return K.chiudi(n);
}

/* ───────── TAJ MAHAL ───────── */
function tajmahal(m, n) {
  const K = new Cantiere(m, ['Basamento', 'Mausoleo', 'Portali', 'Tamburo', 'Grande cupola', 'Minareti'], { apri: 0.2, alza: 0.1, schiaccia: 0.9 });
  for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) K.pezzo([[cassa(31.8, 6, 31.8, (a - 1) * 31.8, 0, (b - 1) * 31.8), 'pietra'], [cassa(32, 0.6, 32, (a - 1) * 31.8, 5.6, (b - 1) * 31.8), 'chiaro', 0]], { f: 0, o: (a * 3 + b) / 10 });
  const cup = (r, y, h) => [[r * 0.86, y], [r * 0.97, y + h * 0.12], [r, y + h * 0.27], [r * 0.95, y + h * 0.43], [r * 0.78, y + h * 0.61], [r * 0.5, y + h * 0.78], [r * 0.22, y + h * 0.9], [r * 0.06, y + h]];
  const liscia = (P) => new THREE.SplineCurve(P.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(20).map((p) => [p.x, p.y]);
  const punta = (y, h, k) => [tornio([[0.01, y + h], [0.18 * k, y + h * 0.7], [0.75 * k, y + h * 0.56], [0.2 * k, y + h * 0.46], [1.05 * k, y + h * 0.3], [0.3 * k, y + h * 0.14], [1.5 * k, y]].reverse(), 20), 'oro', 0];
  const nic = (w, h) => [[cassa(w * 0.78, 0.35, 0.25, 0, h * 0.9, 0.05), 'c'], [cassa(0.35, h * 0.9, 0.25, -w * 0.39, 0, 0.05), 'c'], [cassa(0.35, h * 0.9, 0.25, w * 0.39, 0, 0.05), 'c'], [cassa(w, 0.5, 0.7, 0, h - 0.5, 0.1), 'pietra'], [arcata(w, h, w * 0.64, h * 0.84, 1.6, true), 'chiaro'], [cassa(w * 0.66, h * 0.85, 0.3, 0, 0, -1.7), 'c', 0], [arcata(w * 0.5, h * 0.4, w * 0.24, h * 0.32, 0.3, true).translate(0, 0, -1.3), 'pietra', 0], [cassa(w * 0.24, h * 0.3, 0.2, 0, 0, -1.5), 'vetro', 0]];
  const N1 = nic(9.6, 11), N2 = nic(14.4, 11), giro = (L, x, y, z, ry, ag) => L.map(([g, t, e = 1]) => [posa(g, x, y, z, ag).rotateY(ry), t, e]);
  for (let k = 0; k < 4; k++) {
    const ry = (k * Math.PI) / 2;
    K.pezzo([[cassa(26, 22, 26, 13, 6, 13).rotateY(ry), 'pietra', 0]], { f: 1, o: 0.02 + k * 0.05, off: V(0, 50, 0), rot: V(0, 0, 0) });
    for (let l = 0; l < 2; l++) {
      for (const x of [-14.4, 14.4]) K.pezzo(giro(N1, x, 6 + l * 11, 28.5, ry, 0), { f: 1, o: 0.2 + l * 0.35 + k * 0.05 + (x > 0 ? 0.03 : 0) });
      K.pezzo(giro(N2, 23.9, 6 + l * 11, 23.9, ry, Math.PI / 4), { f: 1, o: 0.3 + l * 0.35 + k * 0.05 });
    }
    for (const x of [-14.4, 14.4]) K.pezzo([[cassa(9.8, 1.8, 2.2, x, 28, 27.6).rotateY(ry), 'c'], [posa(cassa(14.6, 1.8, 2.2), x > 0 ? 23.4 : -23.4, 28, 23.4, (x > 0 ? 1 : -1) * Math.PI / 4).rotateY(ry), 'c']], { f: 2, o: 0.6 + k * 0.08 });
    K.pezzo([...giro([[arcata(19.4, 29, 12.6, 23.4, 3.4, true), 'chiaro'], [cassa(13, 24, 0.4, 0, 0, -5), 'c', 0], [arcata(8, 11.4, 4.4, 9.4, 0.6, true).translate(0, 0, -4), 'pietra'], [cassa(4.4, 9, 0.3, 0, 0, -4.5), 'vetro', 0], [arcata(8, 9, 4.4, 7.4, 0.6, true).translate(0, 12, -4), 'pietra'], [cassa(4.4, 7, 0.3, 0, 12, -4.5), 'vetro', 0], [cassa(20, 1.6, 4, 0, 29, -1.7), 'c'], [cassa(17, 1.3, 0.4, 0, 26, 0.1), 'c', 0], [cassa(1.1, 26, 0.4, -7.9, 0, 0.1), 'c', 0], [cassa(1.1, 26, 0.4, 7.9, 0, 0.1), 'c', 0]], 0, 6, 30.4, ry, 0),
      ...[-10, 10].flatMap((x) => [[tubo(0.8, 0.7, 34, x, 6, 30.2).rotateY(ry), 'chiaro', 0], [tornio(liscia(cup(1.1, 40, 2.6)), 16).translate(x, 0, 30.2).rotateY(ry), 'c', 0]])], { f: 2, o: k * 0.14 });
    // chioschi intorno alla cupola
    const g = [[tubo(4.4, 4.4, 1.6, 0, 28.6, 0), 'chiaro'], [tubo(4.9, 4.4, 0.8, 0, 37, 0), 'c'], [tornio(liscia(cup(4, 37.8, 7)), 32), 'c', 0], punta(44.4, 4, 0.5)];
    for (let j = 0; j < 8; j++) { const a = (j / 8) * TAU; g.push([tubo(0.42, 0.42, 6.8, Math.cos(a) * 3.6, 30.2, Math.sin(a) * 3.6, 6), 'chiaro', 0]); }
    K.pezzo(g.map(([x, t, e = 1]) => [x.translate(14.5, 0, 14.5).rotateY(ry), t, e]), { f: 3, o: 0.55 + k * 0.1 });
    // minareti
    const c = 43.5, mi = (y0, y1, r0, r1, su) => { const q = [[tubo(r0, r1, y1 - y0, 0, y0, 0, 12), 'chiaro', 0], [tubo(r1 + 0.6, r1 + 1.6, 1.1, 0, y1 - 1.1, 0, 12), 'c'], [tubo(r1 + 1.6, r1 + 1.6, 0.7, 0, y1, 0, 12, true), 'c', 0]]; if (su) { for (let j = 0; j < 8; j++) { const a = (j / 8) * TAU; q.push([tubo(0.24, 0.24, 3.4, Math.cos(a) * 1.6, y1, Math.sin(a) * 1.6, 5), 'chiaro', 0]); } q.push([tubo(2.4, 2.1, 0.6, 0, y1 + 3.4, 0, 10), 'c', 0], [tornio(liscia(cup(1.9, y1 + 4, 3)), 24), 'c', 0], punta(y1 + 6.8, 2.2, 0.35)); } return q.map(([x, t, e = 1]) => [x.translate(c, 0, c).rotateY(ry), t, e]); };
    K.pezzo([[tubo(4.2, 4.2, 1.4, 0, 6, 0, 8).translate(c, 0, c).rotateY(ry), 'c'], ...mi(7.4, 18, 2.9, 2.5)], { f: 5, o: k * 0.06 });
    K.pezzo(mi(18.7, 29, 2.45, 2.15), { f: 5, o: 0.3 + k * 0.06 }); K.pezzo(mi(29.7, 39.5, 2.1, 1.8, true), { f: 5, o: 0.6 + k * 0.06 });
  }
  for (let j = 0; j < 8; j++) {
    const a = (j / 8) * TAU, d = TAU / 8, P = cup(12.2, 41, 22), fine = new THREE.SplineCurve(P.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(44).map((p) => [p.x, p.y]);
    K.pezzo([[tornio([[10.4, 29], [10.4, 39.2], [11.3, 39.4], [11.3, 40.6], [10.5, 41]], 10, a, d), 'chiaro', 0]], { f: 3, o: j * 0.05 });
    K.pezzo([[tornio(fine.slice(0, 23), 10, a, d), 'c', 0]], { f: 4, o: j * 0.05 }); K.pezzo([[tornio(fine.slice(22), 10, a, d), 'c', 0]], { f: 4, o: 0.4 + j * 0.04 });
  }
  K.pezzo([punta(62.4, 10.6, 1.3)], { f: 4, o: 0.85, off: V(30, 6, 20) });
  const sp = []; for (let k = 0; k < 6; k++) sp.push([-32 + k * 5.6, 37, -32 + k * 5.6, 41]); ponteggio(K, sp, 32, 8, 0.8, 0.32);
  const s2 = []; for (let k = 0; k < 6; k++) s2.push([37, 4 + k * 5.6, 41, 4 + k * 5.6]); ponteggio(K, s2, 32, 8, 1, 0.32);
  return K.chiudi(n);
}

/* ───────── SYDNEY OPERA HOUSE ───────── */
function sydney(m, n) {
  const K = new Cantiere(m, ['Podio e scalinata', 'Vele di sinistra', 'Vele di destra', 'Ristorante', 'Vetrate'], { apri: 0.2, alza: 0.17, schiaccia: 1 });
  const RS = 62;
  // podio
  const pianta = [[-92, -48], [-60, -56], [40, -56], [86, -40], [92, -18], [92, 22], [84, 44], [40, 58], [-60, 58], [-92, 48]];
  const zolla = (k, y, h, f) => { const s = new THREE.Shape(); pianta.forEach(([x, z], j) => (j ? s.lineTo(x * k, z * k) : s.moveTo(x * k, z * k))); return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(Math.PI / 2).translate(f, y + h, 0); };
  K.pezzo([[zolla(1, 0, 4, 0), 'pietra']], { f: 0, o: 0, off: V(0, -10, 0), rot: V(0, 0, 0) });
  K.pezzo([[zolla(0.9, 4.12, 4.88, 3), 'chiaro'], ...[...Array(26).keys()].map((j) => [cassa(1.4, 2.4, 0.4, -48 + j * 4, 5.2, 52), 'vetro', 0])], { f: 0, o: 0.25, off: V(0, 26, 0), rot: V(0, 0, 0) });
  for (let j = 0; j < 9; j++) K.pezzo([[cassa(3.2, 1 + j * 0.9, 78, -87 + j * 3.1, 4, 0), j % 2 ? 'chiaro' : 'pietra']], { f: 0, o: 0.5 + j * 0.05 });
  const sfera = (P, T, B) => { // centro della sfera di raggio RS che passa per i tre punti, dalla parte interna
    const a = T.clone().sub(P), b = B.clone().sub(P), nn = a.clone().cross(b), l2 = nn.lengthSq(), c = nn.clone().cross(a).multiplyScalar(b.lengthSq()).add(b.clone().cross(nn).multiplyScalar(a.lengthSq())).divideScalar(2 * l2);
    const h = Math.sqrt(Math.max(0, RS * RS - c.lengthSq())); nn.normalize(); const c1 = P.clone().add(c).addScaledVector(nn, h), c2 = P.clone().add(c).addScaledVector(nn, -h); return c1.y < c2.y ? c1 : c2; };
  const slerp = (a, b, t) => { const w = a.angleTo(b), s = Math.sin(w); return a.clone().multiplyScalar(Math.sin((1 - t) * w) / s).add(b.clone().multiplyScalar(Math.sin(t * w) / s)); };
  function vela(q, { f, o }, S) {
    const [bx, by, tx, ty, px, w] = q;
    for (const z of [1, -1]) {
      const P = V(px, 9, w * z), T = V(tx, ty, 0), B = V(bx, by, 0), C = sfera(P, T, B), dP = P.clone().sub(C);
      const C0 = V(C.x, C.y, 0), rb = B.clone().sub(C0), rt = T.clone().sub(C0), cresta = (u) => slerp(rb, rt, u).add(C0).sub(C), NN = 5;
      for (let j = 0; j < NN; j++) {
        const nu = 6, nv = 30, sp = 1.5, pos = [], idx = [], foglio = (d, inv) => { const b0 = pos.length / 3; for (let a = 0; a <= nu; a++) for (let b = 0; b <= nv; b++) { const p = slerp(dP, cresta((j + a / nu) / NN), 0.02 + 0.98 * (b / nv)).multiplyScalar(1 - d / RS).add(C); pos.push(p.x, p.y, p.z); } for (let a = 0; a < nu; a++) for (let b = 0; b < nv; b++) { const i0 = b0 + a * (nv + 1) + b, i1 = i0 + nv + 1; inv ? idx.push(i0, i0 + 1, i1, i1, i0 + 1, i1 + 1) : idx.push(i0, i1, i0 + 1, i1, i1 + 1, i0 + 1); } return b0; };
        const flip = z > 0; const o0 = foglio(0, flip), i0 = foglio(sp, !flip);
        const riga = (list) => { const b0 = pos.length / 3; list.forEach(([a, b]) => { for (const s of [o0, i0]) { const k = (s + a * (nv + 1) + b) * 3; pos.push(pos[k], pos[k + 1], pos[k + 2]); } }); for (let k = 0; k < list.length - 1; k++) { const p = b0 + k * 2; idx.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); } };
        riga([...Array(nv + 1).keys()].map((b) => [0, b])); riga([...Array(nv + 1).keys()].map((b) => [nu, b])); riga([...Array(nu + 1).keys()].map((a) => [a, nv]));
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.applyMatrix4(S); g.computeVertexNormals();
        K.pezzo([[g, j % 2 ? 'c' : 'c', 1]], { f, o: o + j * 0.035 + (z > 0 ? 0 : 0.015) });
      }
      if (z > 0) { // vetrata tra le due costole anteriori
        const vet = [], N = 16, vp = [], vi = [];
        for (let b = 0; b <= N; b++) { const p = slerp(dP, cresta(1), 0.04 + 0.86 * (b / N)).add(C); p.x -= Math.sign(tx - bx) * (1.6 + (b / N) * 1.6); const zz = 0.93 - 0.16 * (b / N); p.z *= zz / 0.9; vp.push(p.x, p.y, p.z * 0.9, p.x, p.y, -p.z * 0.9); if (b < N) { const k = b * 2; vi.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } if (b % 2 === 0 && b < N) vet.push([trave(V(p.x + Math.sign(tx - bx) * 0.4, p.y, p.z * 0.9), V(p.x + Math.sign(tx - bx) * 0.4, p.y, -p.z * 0.9), 0.5).applyMatrix4(S), 'chiaro', 0]); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(vp, 3)); g.setIndex(vi); g.applyMatrix4(S); g.computeVertexNormals();
        K.pezzo([[g, 'vetro', 0], ...vet], { f: 4, o: Math.min(0.9, (f - 1) * 0.3 + o * 0.3) });
      }
    }
  }
  const sala = [[-26, 24, 17, 67, -2, 25], [8, 21, 46, 53, 27, 20], [36, 17, 68, 37, 51, 14.5], [-21, 25, -53, 45, -37, 20]];
  const mtx = (x, z, ry, k) => new THREE.Matrix4().makeRotationY(ry).setPosition(x, 9 - 9 * k, z).multiply(new THREE.Matrix4().makeScale(k, k, k));
  const S1 = mtx(0, 27, 0.07, 1), S2 = mtx(2, -28, -0.08, 0.86), S3 = mtx(-66, 38, 0.1, 0.42);
  sala.forEach((q, k) => vela(q, { f: 1, o: k * 0.2 }, S1)); sala.forEach((q, k) => vela(q, { f: 2, o: k * 0.2 }, S2));
  [[-26, 24, 12, 56, -2, 24], [-21, 25, -53, 47, -37, 20]].forEach((q, k) => vela(q, { f: 3, o: k * 0.4 }, S3));
  const sp = []; for (let k = 0; k < 12; k++) sp.push([-44 + k * 8, 60, -44 + k * 8, 65]); ponteggio(K, sp, 34, 8.5, 0.5, 0.4);
  return K.chiudi(n);
}

export const COSTRUTTORI = { eiffel, colosseo, towerbridge, tajmahal, sydney };
