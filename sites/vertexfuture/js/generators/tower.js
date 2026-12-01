// Capitolo 03-04: generatore procedurale della torre VERTEX.
// Base monumentale a pilotis, tre corpi sfalsati e ruotati, esoscheletro con mega-colonne ottagonali e controventi,
// facciate modulari in vetro e metallo, giardini pensili con terrazze sospese a tiranti, coronamento reticolare e antenna.
// Ogni elemento riceve: posizione finale, offset/rotazione iniziale, finestra temporale, vettore dell'esploso (cap. 04).
import * as THREE from 'three';
import { unitGeos } from './geo.js';
import { buildInstanced } from '../shaders/build.js';
import { rng } from '../util.js';
import { BLOCKS, blockToWorld, EXPLODE_REF, ENTRY_FLOOR, ENTRY_U, TOWER_TOP, MAST_TOP } from '../world.js';

// gruppi interattivi del capitolo 04
export const GROUPS = { STRUCTURE: 1, ENGINEERING: 2, MATERIALS: 3, DESIGN: 4 };

const T_START = 0.252;
const T_FLOOR = 0.0036;
const EXP_Y = 2.35;

export function buildTower(mats, profile) {
  const G = unitGeos();
  const r = rng(77);
  const L = {
    slab: [], column: [], core: [], beam: [], mega: [], brace: [], panel: [], spandrel: [], fin: [],
    duct: [], riser: [], node: [], stoneFin: [], terrace: [], balustrade: [], rod: [], planter: [], stone: [], mast: [], ring: [],
  };
  const anchors = { 1: [], 2: [], 3: [], 4: [] };
  const tmp = [0, 0, 0];
  const W = (b, x, y, z) => blockToWorld(b, x, y, z, [0, 0, 0]);
  const dirW = (b, x, z) => { const c = Math.cos(b.rot), s = Math.sin(b.rot); return [x * c + z * s, 0, -x * s + z * c]; };

  for (const b of BLOCKS) {
    const hw = b.w / 2, hd = b.d / 2;
    const isB = b.id === 'B';
    const isSG2 = b.id === 'SG2';
    for (let fl = 0; fl < b.floors; fl++) {
      const f = b.f0 + fl;
      const y = b.y0 + fl * b.fh;
      const t = T_START + f * T_FLOOR;
      const ey = (f - EXPLODE_REF) * EXP_Y; // separazione verticale dell'esploso
      const top = y + b.fh;
      const gStruct = isB ? GROUPS.STRUCTURE : 0;
      const gEng = isB ? GROUPS.ENGINEERING : 0;
      const gMat = isB ? GROUPS.MATERIALS : 0;
      const gDes = isSG2 || b.id === 'crown' ? GROUPS.DESIGN : 0;

      // ---------- solaio ----------
      if (b.kind !== 'crown' || fl === b.floors - 1) {
        const sw = b.kind === 'podium' ? b.w + 0.8 : b.w + 0.5;
        L.slab.push({ pos: W(b, 0, y, 0), ry: b.rot, size: [sw, 0.45, b.kind === 'podium' ? b.d + 0.8 : b.d + 0.5], t0: t + 0.006, t1: t + 0.0115, mode: 3, exp: [0, ey, 0], group: gDes && b.kind === 'garden' ? gDes : 0 });
      }
      // ---------- nucleo ----------
      if (b.kind !== 'crown') {
        const cs = b.kind === 'podium' ? 8.4 : b.w > 18 ? 7 : b.w > 15 ? 6.4 : 5.6;
        L.core.push({ pos: W(b, 0, y, 0), ry: b.rot, size: [cs, b.fh, cs], t0: t - 0.003, t1: t + 0.005, mode: 1, exp: [0, ey, 0], group: gStruct });
      }

      if (b.kind === 'podium') {
        // pilotis monumentali sul perimetro + facciata a lame in pietra ai piani alti, vetro arretrato
        const seen = new Set();
        for (let i = 0; i <= 6; i++) {
          const u = -15 + i * 5;
          for (const [x, z] of [[u, -15], [u, 15], [-15, u], [15, u]]) {
            const key = `${x},${z}`;
            if (seen.has(key)) continue;
            seen.add(key);
            L.stone.push({ pos: W(b, x, y, z), ry: b.rot, size: [1.6, b.fh, 1.6], t0: t, t1: t + 0.006, mode: 1, exp: [x * 0.06, ey, z * 0.06], geo: 'octo' });
          }
        }
        const glassD = 12.4;
        const n = 8;
        for (let side = 0; side < 4; side++) {
          for (let i = 0; i < n; i++) {
            const u = -glassD + (i + 0.5) * (glassD * 2 / n);
            const { pos, ry, nrm } = facePlace(b, side, u, y + 0.45, glassD, W, dirW);
            L.panel.push({ pos, ry, size: [glassD * 2 / n - 0.06, b.fh - 0.5, 0.26], t0: t + 0.012 + i * 0.0006, t1: t + 0.02 + i * 0.0006, mode: 0, from: [nrm[0] * 8, 4, nrm[2] * 8], rot: [1, 0, 0, 0.8], exp: [nrm[0] * 4, ey, nrm[2] * 4], seed: r() });
          }
          if (fl >= 2) {
            for (let i = 0; i < 24; i++) {
              const u = -14.4 + i * 1.252;
              const { pos, ry, nrm } = facePlace(b, side, u, y, 15.55, W, dirW);
              L.stoneFin.push({ pos, ry, size: [0.34, b.fh, 1.3], t0: t + 0.01 + i * 0.0003, t1: t + 0.016 + i * 0.0003, mode: 1, exp: [nrm[0] * 3, ey, nrm[2] * 3] });
            }
          }
        }
        if (fl === b.floors - 1) {
          // pensilina di copertura a sbalzo
          L.slab.push({ pos: W(b, 0, top - 0.7, 0), ry: b.rot, size: [35, 0.7, 35], t0: t + 0.01, t1: t + 0.016, mode: 3, exp: [0, ey + 1, 0] });
        }
        continue;
      }

      // ---------- mega-colonne d'angolo (esoscheletro) ----------
      const mo = b.kind === 'crown' ? 0.2 : 0.95;
      for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const out = dirW(b, sx, sz);
        L.mega.push({ pos: W(b, sx * (hw + mo), y, sz * (hd + mo)), ry: b.rot, size: [1.7, b.fh, 1.7], t0: t, t1: t + 0.006, mode: 1, exp: [out[0] * 2.4, ey, out[2] * 2.4], group: gStruct, geo: 'octo' });
        if (b.kind !== 'crown') {
          L.node.push({ pos: W(b, sx * (hw + mo), top - 0.75, sz * (hd + mo)), ry: b.rot, size: [2.3, 0.75, 2.3], t0: t + 0.008, t1: t + 0.013, mode: 1, exp: [out[0] * 3.2, ey, out[2] * 3.2], group: gEng });
        }
        if (isB && fl === 4 && sx === 1 && sz === 1) anchors[1].push(W(b, sx * (hw + mo), y + b.fh * 0.5, sz * (hd + mo)).map((v, i) => v + [out[0] * 2.4, ey, out[2] * 2.4][i]));
      }

      // ---------- pilastri perimetrali ----------
      const cols = [];
      const ci = 1.1;
      for (let i = 0; i < 5; i++) {
        const u = -hw + ci + (i / 4) * (b.w - ci * 2);
        cols.push([u, -hd + ci], [u, hd - ci]);
      }
      for (let i = 1; i < 4; i++) {
        const v = -hd + ci + (i / 4) * (b.d - ci * 2);
        cols.push([-hw + ci, v], [hw - ci, v]);
      }
      const colW = b.kind === 'garden' ? 0.85 : 0.62;
      cols.forEach(([x, z]) => {
        L.column.push({ pos: W(b, x, y, z), ry: b.rot, size: [colW, b.fh - 0.45, colW], t0: t + 0.001, t1: t + 0.0065, mode: 1, exp: [0, ey, 0], geo: b.kind === 'garden' ? 'octo' : 'box' });
      });

      // ---------- travi perimetrali che si collegano ----------
      const by = top - 0.45 - 0.3;
      const ring = [];
      for (let i = 0; i < 5; i++) ring.push([-hw + ci + (i / 4) * (b.w - ci * 2), -hd + ci]);
      for (let i = 1; i < 5; i++) ring.push([hw - ci, -hd + ci + (i / 4) * (b.d - ci * 2)]);
      for (let i = 3; i >= 0; i--) ring.push([-hw + ci + (i / 4) * (b.w - ci * 2), hd - ci]);
      for (let i = 3; i >= 1; i--) ring.push([-hw + ci, -hd + ci + (i / 4) * (b.d - ci * 2)]);
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i], c = ring[(i + 1) % ring.length];
        const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
        const yaw = Math.atan2(-(c[1] - a[1]), c[0] - a[0]) + b.rot;
        L.beam.push({ pos: W(b, a[0], by, a[1]), ry: yaw, size: [len, 0.6, 0.36], t0: t + 0.0035 + (i / ring.length) * 0.004, t1: t + 0.0075 + (i / ring.length) * 0.004, mode: 2, exp: [0, ey, 0] });
      }
      if (b.kind === 'crown') {
        // anello di travi in cima a ogni livello del coronamento
        continue;
      }

      // ---------- impianti: condotti sotto solaio e colonna montante ----------
      for (const sz of [-1, 1]) {
        const x0 = -hw + 2.2;
        L.duct.push({ pos: W(b, x0, top - 1.25, sz * hd * 0.42), ry: b.rot, size: [b.w - 4.4, 0.72, 0.72], t0: t + 0.009, t1: t + 0.014, mode: 2, exp: [0, ey - 1.1, 0], group: gEng });
      }
      L.riser.push({ pos: W(b, hw * 0.42, y, -hd * 0.1), ry: b.rot, size: [0.5, b.fh, 0.5], t0: t + 0.008, t1: t + 0.013, mode: 1, exp: [0, ey, 0], group: gEng });
      if (isB && fl === ENTRY_FLOOR - 2) anchors[2].push(W(b, hw * 0.3, top - 1.25 + ey - 1.1, hd * 0.42));

      // ---------- giardino pensile: terrazza sospesa a tiranti, parapetti in vetro, fioriere ----------
      if (b.kind === 'garden') {
        const [tx] = b.terrace;
        const tw = 7.5, tdp = b.d * 0.78;
        const cx = tx * (hw + tw / 2);
        const tY = y + 0.2;
        const tt = t + 0.012;
        L.terrace.push({ pos: W(b, cx, tY, 0), ry: b.rot, size: [tw, 0.5, tdp], t0: tt, t1: tt + 0.007, mode: 3, exp: [dirW(b, tx, 0)[0] * 5, ey, 0], group: gDes });
        for (let i = 0; i < 6; i++) {
          const z = -tdp / 2 + 0.6 + i * ((tdp - 1.2) / 5);
          L.planter.push({ pos: W(b, cx + tx * 1.2, tY + 0.5, z), ry: b.rot, size: [1.6, 0.75, 1.5], t0: tt + 0.005, t1: tt + 0.009, mode: 1, exp: [dirW(b, tx, 0)[0] * 5, ey, 0], group: gDes });
        }
        // parapetti sui tre lati liberi
        const edge = [[cx + tx * tw / 2, -tdp / 2, cx + tx * tw / 2, tdp / 2], [cx - tw / 2, -tdp / 2, cx + tw / 2, -tdp / 2], [cx - tw / 2, tdp / 2, cx + tw / 2, tdp / 2]];
        edge.forEach(([x0, z0, x1, z1]) => {
          const len = Math.hypot(x1 - x0, z1 - z0);
          const yaw = Math.atan2(-(z1 - z0), x1 - x0) + b.rot;
          const p0 = W(b, x0, tY + 0.5, z0);
          L.balustrade.push({ pos: p0, ry: yaw, size: [len, 1.15, 0.08], t0: tt + 0.006, t1: tt + 0.01, mode: 2, exp: [dirW(b, tx, 0)[0] * 5, ey, 0], group: gDes, seed: 2 });
        });
        // tiranti che sospendono la terrazza al solaio superiore
        for (const z of [-tdp / 2 + 0.3, tdp / 2 - 0.3]) {
          const from = W(b, cx + tx * (tw / 2 - 0.3), tY + 0.5, z);
          const to = W(b, tx * (hw - 0.4), top - 0.2, z * 0.6);
          const dx = to[0] - from[0], dy = to[1] - from[1], dz = to[2] - from[2];
          const len = Math.hypot(dx, dy, dz);
          const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / len, dy / len, dz / len));
          L.rod.push({ pos: from, quat: q, size: [0.14, len, 0.14], t0: tt + 0.008, t1: tt + 0.012, mode: 1, exp: [dirW(b, tx, 0)[0] * 2.5, ey, 0], group: gDes });
        }
        if (isSG2) anchors[4].push(W(b, cx, tY + 2, 0).map((v, i) => v + [dirW(b, tx, 0)[0] * 5, ey, 0][i]));
        // parapetto perimetrale sugli altri lati del giardino
        for (const [x0, z0, x1, z1] of [[-hw, -hd, hw, -hd], [-hw, hd, hw, hd], [-tx * hw, -hd, -tx * hw, hd]]) {
          const len = Math.hypot(x1 - x0, z1 - z0);
          const yaw = Math.atan2(-(z1 - z0), x1 - x0) + b.rot;
          L.balustrade.push({ pos: W(b, x0, y + 0.45, z0), ry: yaw, size: [len, 1.1, 0.08], t0: tt, t1: tt + 0.006, mode: 2, exp: [0, ey, 0], group: gDes, seed: 2 });
        }
        continue;
      }

      // ---------- facciate modulari: pannelli che si agganciano, marcapiani, lame verticali ----------
      for (let side = 0; side < 4; side++) {
        const len = side % 2 === 0 ? b.w : b.d;
        const depth = side % 2 === 0 ? hd : hw;
        const n = Math.max(2, Math.round(len / (2.15 * profile.facadeEvery)));
        const pw = len / n;
        for (let i = 0; i < n; i++) {
          const u = -len / 2 + (i + 0.5) * pw;
          const { pos, ry, nrm, tan } = facePlace(b, side, u, y + 0.45, depth + 0.42, W, dirW);
          const lag = 0.013 + (i / n) * 0.006 + (side * 0.0012);
          // varco del capitolo 04: i pannelli davanti alla camera si separano e scorrono di lato
          let aux = [0, 0, 0];
          if (isB && side === 1 && Math.abs(fl - ENTRY_FLOOR) <= 1 && Math.abs(u - ENTRY_U) < 3.4) {
            const sgn = u < ENTRY_U ? -1 : 1;
            const s = 3.4 + Math.abs(u - ENTRY_U) * 0.4;
            aux = [nrm[0] * 4.2 + tan[0] * sgn * s, (fl - ENTRY_FLOOR) * 1.6, nrm[2] * 4.2 + tan[2] * sgn * s];
          }
          L.panel.push({
            pos, ry, size: [pw - 0.07, b.fh - 0.52, 0.24], t0: t + lag, t1: t + lag + 0.0075, mode: 0,
            from: [nrm[0] * 9, 3.5, nrm[2] * 9], rot: [1, 0, 0, 0.95],
            exp: [nrm[0] * 6, ey, nrm[2] * 6], aux, group: gMat, seed: r(),
          });
          if (isB && fl === ENTRY_FLOOR + 2 && side === 2 && i === Math.floor(n / 2)) anchors[3].push([pos[0] + nrm[0] * 6, pos[1] + ey + 1.5, pos[2] + nrm[2] * 6]);
          if (i % 2 === 0 || i === n - 1) {
            const fu = i % 2 === 0 ? -len / 2 + i * pw : len / 2;
            const fp = facePlace(b, side, fu, y, depth + 0.75, W, dirW);
            L.fin.push({ pos: fp.pos, ry: fp.ry, size: [0.16, b.fh, 0.75], t0: t + lag + 0.002, t1: t + lag + 0.008, mode: 1, exp: [nrm[0] * 4, ey, nrm[2] * 4], aux: Math.abs(fu - ENTRY_U) < 3.4 && aux[0] + aux[2] !== 0 ? aux : [0, 0, 0], group: gMat });
          }
        }
        const sp = facePlace(b, side, 0, y - 0.1, depth + 0.5, W, dirW);
        L.spandrel.push({ pos: sp.pos, ry: sp.ry, size: [len + 0.9, 0.62, 0.3], t0: t + 0.011, t1: t + 0.016, mode: 0, from: [sp.nrm[0] * 6, 0, sp.nrm[2] * 6], exp: [sp.nrm[0] * 4.6, ey, sp.nrm[2] * 4.6], group: gMat });
      }

      // ---------- controventi a X su moduli di tre piani ----------
      if (b.brace && fl % 3 === 0 && fl + 3 <= b.floors) {
        const faces = b.brace === 'z' ? [0, 1] : [2, 3];
        faces.forEach((side) => {
          const len = side % 2 === 0 ? b.w : b.d;
          const depth = (side % 2 === 0 ? hd : hw) + 0.95;
          const hgt = b.fh * 3;
          for (const dir of [-1, 1]) {
            const p0 = facePlace(b, side, -dir * (len / 2 + 0.95), y, depth, W, dirW);
            const p1 = facePlace(b, side, dir * (len / 2 + 0.95), y + hgt, depth, W, dirW);
            const dx = p1.pos[0] - p0.pos[0], dy = p1.pos[1] - p0.pos[1], dz = p1.pos[2] - p0.pos[2];
            const l = Math.hypot(dx, dy, dz);
            const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / l, dy / l, dz / l));
            const tb = T_START + (f + 2) * T_FLOOR + 0.009;
            L.brace.push({ pos: p0.pos, quat: q, size: [0.62, l, 0.62], t0: tb, t1: tb + 0.009, mode: 1, exp: [p0.nrm[0] * 3.4, ey + EXP_Y, p0.nrm[2] * 3.4], group: gStruct });
          }
        });
      }
    }
  }

  // ---------- coronamento: controventi su tutte le facce, anello sommitale, antenna ----------
  const C = BLOCKS.find((b) => b.id === 'crown');
  {
    const tb = T_START + (C.f0 + 1) * T_FLOOR + 0.01;
    for (let side = 0; side < 4; side++) {
      const len = C.w;
      const depth = C.w / 2 + 0.2;
      for (const dir of [-1, 1]) {
        const p0 = facePlace(C, side, -dir * len / 2, C.y0, depth, W, dirW);
        const p1 = facePlace(C, side, dir * len / 2, C.y1, depth, W, dirW);
        const dx = p1.pos[0] - p0.pos[0], dy = p1.pos[1] - p0.pos[1], dz = p1.pos[2] - p0.pos[2];
        const l = Math.hypot(dx, dy, dz);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / l, dy / l, dz / l));
        L.brace.push({ pos: p0.pos, quat: q, size: [0.5, l, 0.5], t0: tb + side * 0.001, t1: tb + 0.008 + side * 0.001, mode: 1, exp: [p0.nrm[0] * 3, (C.f0 + 1 - EXPLODE_REF) * EXP_Y, p0.nrm[2] * 3], group: GROUPS.DESIGN });
      }
    }
    const ty = 0.388;
    const ex = (C.f0 + 3 - EXPLODE_REF) * EXP_Y;
    L.mast.push({ pos: W(C, 0, TOWER_TOP, 0), size: [1.1, MAST_TOP - TOWER_TOP, 1.1], t0: ty, t1: ty + 0.009, mode: 1, exp: [0, ex, 0] });
    for (let i = 0; i < 3; i++) L.ring.push({ pos: W(C, 0, TOWER_TOP + 3 + i * 4, 0), ry: C.rot + i * 0.4, size: [3.4 - i * 0.8, 0.3, 3.4 - i * 0.8], t0: ty + 0.004 + i * 0.001, t1: ty + 0.008 + i * 0.001, mode: 3, exp: [0, ex, 0] });
    anchors[4].length || anchors[4].push(W(C, 0, C.y0 + 4, 0));
  }

  // ---------- mesh istanziate: una per tipo di componente, materiali condivisi ----------
  const groupObj = new THREE.Group();
  groupObj.name = 'torre';
  const meshes = [];
  const add = (geo, mat, recs, opt) => {
    if (!recs.length) return;
    const m = buildInstanced(geo, mat, recs, opt);
    meshes.push(m);
    groupObj.add(m);
  };
  const split = (list, key) => [list.filter((x) => x.geo === key), list.filter((x) => x.geo !== key)];
  const [stoneOcto] = split(L.stone, 'octo');
  const [megaOcto] = split(L.mega, 'octo');
  const [colOcto, colBox] = split(L.column, 'octo');
  add(G.boxBase, mats.concrete, L.slab, { name: 'solai', shadow: true, receive: true });
  add(G.boxBase, mats.concrete, L.core, { name: 'nucleo', shadow: true, receive: true });
  add(G.boxBase, mats.concrete, colBox, { name: 'pilastri', receive: true });
  add(G.octo, mats.steel, colOcto, { name: 'pilastri-giardino', shadow: true });
  add(G.octo, mats.concreteLight, stoneOcto, { name: 'pilotis', shadow: true, receive: true });
  add(G.octo, mats.steelDark, megaOcto, { name: 'mega-colonne', shadow: true, receive: true });
  add(G.ibeam, mats.steel, L.beam, { name: 'travi' });
  add(G.boxBase, mats.steelDark, L.brace, { name: 'controventi', shadow: true });
  add(G.panel, mats.glass, L.panel, { name: 'pannelli', shadow: true, receive: true });
  add(G.boxBase, mats.steelDark, L.spandrel, { name: 'marcapiani', receive: true });
  add(G.boxBase, mats.steel, L.fin, { name: 'lame', receive: true });
  add(G.duct, mats.steel, L.duct, { name: 'condotti' });
  add(G.pile, mats.accent, L.riser, { name: 'montanti' });
  add(G.boxBase, mats.steelDark, L.node, { name: 'nodi' });
  add(G.boxBase, mats.concreteLight, L.terrace, { name: 'terrazze', shadow: true, receive: true });
  add(G.boxBase, mats.concrete, L.planter, { name: 'fioriere' });
  add(G.boxX, mats.glass, L.balustrade, { name: 'parapetti' });
  add(G.boxBase, mats.concreteLight, L.stoneFin, { name: 'lame-pietra', receive: true });
  add(G.boxBase, mats.steel, L.rod, { name: 'tiranti' });
  add(G.pile, mats.steelDark, L.mast, { name: 'antenna', shadow: true });
  add(G.boxBase, mats.steel, L.ring, { name: 'anelli' });

  const count = Object.values(L).reduce((a, l) => a + l.length, 0);
  return { group: groupObj, meshes, anchors, count, techLines: buildTechLines() };
}

/** Colloca un elemento sulla faccia `side` (0:-z, 1:+z, 2:+x, 3:-x … in coordinate di blocco) e restituisce normale e tangente mondo. */
function facePlace(b, side, u, y, depth, W, dirW) {
  let lx, lz, n, t;
  if (side === 0) { lx = u; lz = -depth; n = [0, -1]; t = [-1, 0]; }
  else if (side === 1) { lx = u; lz = depth; n = [0, 1]; t = [1, 0]; }
  else if (side === 2) { lx = depth; lz = u; n = [1, 0]; t = [0, -1]; }
  else { lx = -depth; lz = u; n = [-1, 0]; t = [0, 1]; }
  const pos = W(b, lx, y, lz);
  const nrm = dirW(b, n[0], n[1]);
  const tan = dirW(b, t[0], t[1]);
  // rotazione Y che porta il +z locale del pannello sulla normale della faccia
  const ry = Math.atan2(nrm[0], nrm[2]);
  return { pos, ry, nrm, tan };
}

/** Linee tecniche dell'esploso: verticali tratteggiate agli spigoli del corpo B e tacche a ogni piano. */
function buildTechLines() {
  const B = BLOCKS.find((b) => b.id === 'B');
  const pos = [], exp = [], dist = [];
  const hw = B.w / 2 + 2.8, hd = B.d / 2 + 2.8;
  const corners = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]];
  const fA = B.f0 - 1, fB = B.f0 + B.floors + 1;
  for (const [x, z] of corners) {
    for (let f = fA; f < fB; f++) {
      const y0 = B.y0 + (f - B.f0) * B.fh, y1 = y0 + B.fh;
      const a = blockToWorld(B, x, y0, z), c = blockToWorld(B, x, y1, z);
      pos.push(...a, ...c);
      exp.push(0, (f - EXPLODE_REF) * EXP_Y, 0, 0, (f + 1 - EXPLODE_REF) * EXP_Y, 0);
      dist.push(0, 1);
      // tacca orizzontale verso l'esterno
      const out = blockToWorld(B, x * 1.12, y0, z * 1.12);
      pos.push(...a, ...out);
      exp.push(0, (f - EXPLODE_REF) * EXP_Y, 0, 0, (f - EXPLODE_REF) * EXP_Y, 0);
      dist.push(0, 0.3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aExp', new THREE.Float32BufferAttribute(exp, 3));
  g.setAttribute('aDist', new THREE.Float32BufferAttribute(dist, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false,
    uniforms: { uExplode: { value: 0 }, uOpacity: { value: 0 }, uColor: { value: new THREE.Color('#FF5A1F') } },
    vertexShader: /* glsl */ `attribute vec3 aExp; attribute float aDist; uniform float uExplode; varying float vD;
      void main(){ vD = aDist; vec3 p = position + aExp * uExplode; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: /* glsl */ `uniform float uOpacity; uniform vec3 uColor; varying float vD;
      void main(){ float dash = step(0.5, fract(vD * 9.0)); gl_FragColor = vec4(uColor, uOpacity * (0.35 + 0.65 * dash)); }`,
  });
  const lines = new THREE.LineSegments(g, mat);
  lines.frustumCulled = false;
  lines.name = 'linee-tecniche';
  return lines;
}
