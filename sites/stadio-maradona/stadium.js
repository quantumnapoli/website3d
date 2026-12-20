// Geometria procedurale dello stadio, in metri.
// Assi: x = asse lungo (porta-porta, curve a ±x), z = asse corto (tribune a ±z), y = alto. Origine al centro del campo.
// La pianta delle gradinate è una curva chiusa convessa (superellisse) campionata ad ascissa curvilinea costante;
// ogni fila è la curva base traslata lungo la normale esterna (offset vero), quindi i posti restano equidistanti.
import * as THREE from 'three';
import { STADIUM } from './data.js';

const TAU = Math.PI * 2;

/* ---------------- curva base ---------------- */

export function makeCurve({ a, b, n, samples = 2048 }) {
  // campionamento fitto in angolo, poi ricampionamento ad arco costante
  const raw = [];
  const N = samples * 4;
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * TAU;
    const c = Math.cos(t), s = Math.sin(t);
    raw.push([a * Math.sign(c) * Math.abs(c) ** (2 / n), b * Math.sign(s) * Math.abs(s) ** (2 / n)]);
  }
  const cum = [0];
  for (let i = 1; i < raw.length; i++) cum.push(cum[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  const L = cum[cum.length - 1];
  const px = new Float64Array(samples), pz = new Float64Array(samples);
  let j = 0;
  for (let i = 0; i < samples; i++) {
    const target = (i / samples) * L;
    while (cum[j + 1] < target) j++;
    const f = (target - cum[j]) / (cum[j + 1] - cum[j] || 1);
    px[i] = raw[j][0] + (raw[j + 1][0] - raw[j][0]) * f;
    pz[i] = raw[j][1] + (raw[j + 1][1] - raw[j][1]) * f;
  }
  const nx = new Float64Array(samples), nz = new Float64Array(samples);
  for (let i = 0; i < samples; i++) {
    const i0 = (i - 1 + samples) % samples, i1 = (i + 1) % samples;
    let tx = px[i1] - px[i0], tz = pz[i1] - pz[i0];
    const l = Math.hypot(tx, tz) || 1;
    tx /= l; tz /= l;
    // normale esterna: (tz, -tx) per verso antiorario visto dall'alto (x destra, z verso chi guarda)
    let ox = tz, oz = -tx;
    if (ox * px[i] + oz * pz[i] < 0) { ox = -ox; oz = -oz; }
    nx[i] = ox; nz[i] = oz;
  }
  /** punto sulla curva traslata di d (u in [0,1), anche fuori intervallo: è periodica) */
  function at(u, d = 0, out = new THREE.Vector3(), y = 0) {
    const f = (((u % 1) + 1) % 1) * samples;
    const i = Math.floor(f) % samples, k = (i + 1) % samples, w = f - Math.floor(f);
    let ox = nx[i] + (nx[k] - nx[i]) * w, oz = nz[i] + (nz[k] - nz[i]) * w;
    const l = Math.hypot(ox, oz) || 1; ox /= l; oz /= l;
    return out.set(px[i] + (px[k] - px[i]) * w + ox * d, y, pz[i] + (pz[k] - pz[i]) * w + oz * d);
  }
  function normal(u, out = new THREE.Vector3()) {
    const f = (((u % 1) + 1) % 1) * samples;
    const i = Math.floor(f) % samples, k = (i + 1) % samples, w = f - Math.floor(f);
    return out.set(nx[i] + (nx[k] - nx[i]) * w, 0, nz[i] + (nz[k] - nz[i]) * w).normalize();
  }
  /** u corrispondente all'angolo polare (radianti, da +x verso +z) */
  function uAtAngle(ang) {
    let best = 0, bd = Infinity;
    for (let i = 0; i < samples; i++) {
      let d = Math.atan2(pz[i], px[i]) - ang;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      if (Math.abs(d) < bd) { bd = Math.abs(d); best = i; }
    }
    return best / samples;
  }
  return { at, normal, uAtAngle, length: L, samples };
}

/* ---------------- modello dei posti ---------------- */

/** Archi dei settori per ogni anello, proporzionali alle capienze ufficiali (vedi data.js). */
export function layoutSectors(curve) {
  const S = STADIUM;
  const out = [];
  const N = 4096;
  const v = new THREE.Vector3(), p = new THREE.Vector3();
  for (const [tierId, order] of Object.entries(S.ring)) {
    const tier = S.tiers[tierId];
    const dMid = tier.d0 + tier.rows * tier.tread * 0.5;
    const cum = new Float64Array(N + 1);
    curve.at(0, dMid, p);
    for (let i = 1; i <= N; i++) { curve.at(i / N, dMid, v); cum[i] = cum[i - 1] + v.distanceTo(p); p.copy(v); }
    const L = cum[N];
    const uAt = (len) => {
      len = ((len % L) + L) % L;
      let lo = 0, hi = N;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] < len) lo = m; else hi = m; }
      return (lo + (len - cum[lo]) / (cum[hi] - cum[lo] || 1)) / N;
    };
    const caps = order.map((id) => S.sectors[id].official[tierId]);
    const total = caps.reduce((a, b) => a + b, 0);
    let s = -L * caps[0] / total / 2; // Curva B centrata su u = 0
    order.forEach((id, i) => {
      const len = L * caps[i] / total;
      let u0 = uAt(s), u1 = uAt(s + len);
      if (u1 <= u0) u1 += 1;
      out.push({ id, tierId, u0, u1 });
      s += len;
    });
  }
  return out;
}

// Per ogni (settore, anello) calcola file e posti: posizione, normale verso il campo, numerazione.
export function buildSeatModel(curve) {
  const S = STADIUM;
  const blocks = [];
  const seatPos = []; // x,y,z di ogni posto (piano della pedata)
  const seatYaw = []; // rotazione del posto (guarda verso il campo)
  const seatMeta = []; // [blocco, fila, posto]
  const tmp = new THREE.Vector3();
  const nrm = new THREE.Vector3();

  for (const { id, tierId, u0, u1 } of layoutSectors(curve)) {
    {
      const sector = { id, ...S.sectors[id] };
      const tier = S.tiers[tierId];
      // 1) posti teorici di ogni fila
      const rowsData = [];
      for (let r = 0; r < tier.rows; r++) {
        const d = tier.d0 + r * tier.tread + tier.tread * 0.55;
        const y = tier.y0 + r * tier.rise;
        const steps = Math.max(8, Math.ceil((u1 - u0) * 1600));
        const pts = [];
        let L = 0;
        const prev = new THREE.Vector3();
        for (let i = 0; i <= steps; i++) {
          const u = u0 + (u1 - u0) * (i / steps);
          curve.at(u, d, tmp, y);
          if (i) L += tmp.distanceTo(prev);
          prev.copy(tmp);
          pts.push({ u, L });
        }
        const usable = L - S.sectorGap * 2;
        const nAisles = Math.max(0, Math.round(usable / S.aisleEvery) - 1);
        const seatsLen = usable - nAisles * S.aisleWidth;
        const perBay = Math.max(0, Math.floor(seatsLen / (nAisles + 1) / S.seatWidth));
        const bayLen = perBay * S.seatWidth;
        const slack = (seatsLen - bayLen * (nAisles + 1)) / 2;
        const us = [];
        let k = 0;
        for (let bay = 0; bay <= nAisles; bay++) {
          const start = S.sectorGap + slack + bay * (bayLen + S.aisleWidth);
          for (let s = 0; s < perBay; s++) {
            const at = start + (s + 0.5) * S.seatWidth;
            while (k < pts.length - 2 && pts[k + 1].L < at) k++;
            const a = pts[k], b = pts[k + 1];
            const f = (at - a.L) / (b.L - a.L || 1);
            us.push(a.u + (b.u - a.u) * f);
          }
        }
        // numerazione da sinistra a destra guardando il campo (u decrescente)
        us.reverse();
        rowsData.push({ r, d, y, us, L, aisles: nAisles });
      }
      const firstRow = 0;
      const block = {
        index: blocks.length, sector, tier, tierId, u0, u1,
        rows: [], firstSeat: seatPos.length / 3, firstRow,
        official: sector.official[tierId],
      };
      for (let i = firstRow; i < rowsData.length; i++) {
        const rd = rowsData[i];
        const row = { n: i - firstRow + 1, d: rd.d, y: rd.y, first: seatPos.length / 3, count: rd.us.length, aisles: rd.aisles };
        rd.us.forEach((u, j) => {
          curve.at(u, rd.d, tmp, rd.y);
          curve.normal(u, nrm);
          seatPos.push(tmp.x, tmp.y, tmp.z);
          seatYaw.push(Math.atan2(nrm.x, nrm.z));
          seatMeta.push(block.index, row.n, j + 1);
        });
        block.rows.push(row);
      }
      block.count = seatPos.length / 3 - block.firstSeat;
      blocks.push(block);
    }
  }
  return {
    blocks,
    pos: new Float32Array(seatPos),
    yaw: new Float32Array(seatYaw),
    meta: new Int32Array(seatMeta),
    total: seatPos.length / 3,
  };
}

/* ---------------- geometrie ---------------- */

/** Profilo trasversale (d, y) di un anello: muro frontale, gradoni, muro posteriore, intradosso chiuso. */
export function tierProfile(tier) {
  const prof = [];
  const base = tier.base ?? 0;
  prof.push([tier.d0, base]);
  prof.push([tier.d0, tier.y0]);
  for (let r = 0; r < tier.rows; r++) {
    const d = tier.d0 + r * tier.tread;
    const y = tier.y0 + r * tier.rise;
    if (r) prof.push([d, y]);
    prof.push([d + tier.tread, y]);
    if (r < tier.rows - 1) prof.push([d + tier.tread, y + tier.rise]);
  }
  const dEnd = tier.d0 + tier.rows * tier.tread;
  const yTop = tier.y0 + (tier.rows - 1) * tier.rise;
  prof.push([dEnd, yTop + (tier.backWall ?? 1.2)]);
  prof.push([dEnd + 0.35, yTop + (tier.backWall ?? 1.2)]);
  prof.push([dEnd + 0.35, tier.backBase ?? base]);
  prof.push([tier.d0, base]);
  return prof;
}

/** Superficie a gradoni di un tratto d'anello (spigoli netti tra pedata e alzata). */
export function standGeometry(curve, tier, u0, u1, { segLen = 1.6 } = {}) {
  const prof = tierProfile(tier);
  const dEnd = tier.d0 + tier.rows * tier.tread;
  const len = (u1 - u0) * curve.length * (1 + dEnd / 140);
  const segs = Math.max(4, Math.ceil(len / segLen));
  const g = ribbon(curve, prof, { u0, u1, segs, closed: false });
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

/** Nastro tra due profili (d,y) lungo tutta la curva o un intervallo: muri, solette, facciate, copertura. */
export function ribbon(curve, profile, { u0 = 0, u1 = 1, segs = 256, closed = true } = {}) {
  const nP = profile.length;
  const pos = [], idx = [];
  const v = new THREE.Vector3();
  const count = closed ? segs : segs + 1;
  for (let i = 0; i < count; i++) {
    const u = u0 + (u1 - u0) * (i / segs);
    for (let j = 0; j < nP; j++) {
      curve.at(u, profile[j][0], v, profile[j][1]);
      pos.push(v.x, v.y, v.z);
    }
  }
  for (let i = 0; i < segs; i++) {
    const i1 = closed ? (i + 1) % count : i + 1;
    for (let j = 0; j < nP - 1; j++) {
      const a = i * nP + j, b = i1 * nP + j, c = i1 * nP + j + 1, d = i * nP + j + 1;
      idx.push(a, d, b, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Seggiolino: seduta + schienale in un'unica geometria (24 triangoli). Origine al centro della seduta, a terra. */
export function seatGeometry(simple = false) {
  const parts = [];
  const seat = new THREE.BoxGeometry(0.44, 0.06, 0.38); seat.translate(0, 0.42, 0.02);
  parts.push(seat);
  if (!simple) {
    const back = new THREE.BoxGeometry(0.44, 0.36, 0.05); back.translate(0, 0.62, 0.2); back.rotateX(0); parts.push(back);
  }
  return mergeGeometries(parts);
}

export function mergeGeometries(list) {
  const pos = [], nor = [];
  for (const g0 of list) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    pos.push(...g.attributes.position.array);
    nor.push(...g.attributes.normal.array);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}
