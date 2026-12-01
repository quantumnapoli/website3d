// Capitolo 02: fondazioni. Pali che emergono, diaframmi calati nello scavo, puntoni d'acciaio che attraversano lo spazio,
// plinti portati da traiettorie a parabola (gru), cordoli che collegano i plinti, platea che si assembla.
// Ogni componente ha posizione/rotazione iniziale e finale e una finestra nel progress globale.
import * as THREE from 'three';
import { unitGeos } from './geo.js';
import { buildInstanced, patchBuild } from '../shaders/build.js';
import { rng } from '../util.js';
import { PIT } from '../world.js';

export function buildFoundation(mats) {
  const G = unitGeos();
  const r = rng(202);
  const piles = [], caps = [], beams = [], struts = [], tiles = [], walls = [];
  const grid = [-15, -9, -3, 3, 9, 15];

  // ordine a spirale dal centro: la fondazione cresce come un organismo, non come una griglia che scatta
  const cells = [];
  grid.forEach((x) => grid.forEach((z) => cells.push({ x, z, d: Math.hypot(x, z) + Math.atan2(z, x) * 0.6 })));
  cells.sort((a, b) => a.d - b.d);

  cells.forEach((c, i) => {
    const k = i / cells.length;
    // pali trivellati: risalgono dal terreno
    const t0 = 0.166 + k * 0.016;
    piles.push({ pos: [c.x, -20.4, c.z], size: [1.15, 10, 1.15], t0, t1: t0 + 0.011, mode: 0, from: [0, -14, 0] });
    // plinti: sollevati e deposti su un arco, con una rotazione che si annulla all'appoggio
    const tc = 0.186 + k * 0.02;
    const sx = c.x >= 0 ? 1 : -1;
    caps.push({
      pos: [c.x, -11.4, c.z], size: [2.9, 1.6, 2.9], t0: tc, t1: tc + 0.012, mode: 0,
      from: [sx * 26 - c.x * 0.6, 34, -c.z * 0.4 + 10], arc: 7, rot: [0, 1, 0, 1.1 * sx],
    });
    // platea: conci che scendono dall'alto e si incastrano
    const tt = 0.207 + k * 0.024;
    tiles.push({
      pos: [c.x, -9.8, c.z], size: [5.92, 0.4, 5.92], t0: tt, t1: tt + 0.01, mode: 0,
      from: [0, 16 + r() * 6, 0], arc: 0, rot: [r() - 0.5, 1, r() - 0.5, (r() - 0.5) * 1.4], seed: r(),
    });
  });

  // cordoli in acciaio tra i plinti (crescono da un plinto al successivo)
  let bi = 0;
  for (let a = 0; a < grid.length; a++) {
    for (let b = 0; b < grid.length - 1; b++) {
      const t0 = 0.198 + (bi++ / 60) * 0.022;
      beams.push({ pos: [grid[b], -10.6, grid[a]], size: [6, 1.2, 0.8], t0, t1: t0 + 0.008, mode: 2 });
      beams.push({ pos: [grid[a], -10.6, grid[b]], size: [6, 1.2, 0.8], ry: -Math.PI / 2, t0: t0 + 0.002, t1: t0 + 0.01, mode: 2 });
    }
  }

  // puntoni dello scavo: travi lunghe che attraversano lo spazio da parte a parte
  const inner = PIT.terraces[1];
  [-12, -4, 4, 12].forEach((z, i) => {
    const t0 = 0.174 + i * 0.006;
    struts.push({ pos: [-inner, -5.6, z], size: [inner * 2, 1.1, 0.9], t0, t1: t0 + 0.016, mode: 0, from: [-70 - i * 8, 6, 0], rot: [0, 0, 1, 0.12] });
  });
  [-8, 8].forEach((x, i) => {
    const t0 = 0.186 + i * 0.006;
    struts.push({ pos: [x, -6.8, -inner], size: [inner * 2, 1.0, 0.8], ry: -Math.PI / 2, t0, t1: t0 + 0.016, mode: 0, from: [0, 8, 80 + i * 10], rot: [1, 0, 0, -0.1] });
  });

  // diaframmi: pannelli in calcestruzzo calati lungo le pareti del fondo scavo
  const d = PIT.terraces[2] + 0.2;
  for (let side = 0; side < 4; side++) {
    for (let j = 0; j < 6; j++) {
      const u = -15 + j * 6;
      const t0 = 0.17 + (side * 6 + j) / 24 * 0.018;
      const vertical = side % 2 === 1;
      const pos = vertical ? [side === 1 ? d : -d, -12.1, u] : [u, -12.1, side === 0 ? d : -d];
      walls.push({ pos, size: vertical ? [0.6, 4.4, 5.9] : [5.9, 4.4, 0.6], t0, t1: t0 + 0.01, mode: 0, from: [0, 18, 0] });
    }
  }

  // i puntoni sono provvisori: quando la torre parte si ritirano ripercorrendo la loro traiettoria (uP proprio)
  const strutP = { value: 0 };
  const strutMat = patchBuild(mats.accent.clone(), { dissolve: true, uniforms: { uP: strutP } });
  const strutSteel = patchBuild(mats.steel.clone(), { dissolve: true, uniforms: { uP: strutP } });
  const meshes = [
    buildInstanced(G.pile, mats.concrete, piles, { name: 'pali', shadow: true, receive: true }),
    buildInstanced(G.boxBase, mats.concreteLight, caps, { name: 'plinti', shadow: true, receive: true }),
    buildInstanced(G.ibeam, mats.steel, beams, { name: 'cordoli', receive: true }),
    buildInstanced(G.ibeam, strutMat, struts.filter((s) => s.ry), { name: 'puntoni' }),
    buildInstanced(G.ibeam, strutSteel, struts.filter((s) => !s.ry), { name: 'puntoni-acciaio' }),
    buildInstanced(G.boxBase, mats.concrete, tiles, { name: 'platea', receive: true }),
    buildInstanced(G.boxBase, mats.concrete, walls, { name: 'diaframmi', receive: true }),
  ];
  const group = new THREE.Group();
  group.name = 'fondazioni';
  meshes.forEach((m) => group.add(m));
  const update = (p) => { strutP.value = p < 0.25 ? p : Math.max(0.16, 0.25 - (p - 0.25) * 6.5); };
  return { group, meshes, update };
}
