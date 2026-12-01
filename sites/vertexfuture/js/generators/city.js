// Capitoli 06-07: città procedurale. Isolati su una maglia di 52 m attorno alla piazza di VERTEX.
// Tipologie diverse (torri a gradoni, torri tonde, stecche residenziali, piastre commerciali, padiglioni nelle piazze,
// passerelle tra le torri) con altezze che decrescono dal centro. Nascono a onde radiali dal grattacielo.
// Linee energetiche lungo gli spigoli e le strade per il capitolo 07.
import * as THREE from 'three';
import { unitGeos } from './geo.js';
import { buildInstanced } from '../shaders/build.js';
import { rng, clamp } from '../util.js';
import { CITY } from '../world.js';

// tipi (aMeta.x): 10 uffici · 11 residenziale · 12 commerciale · 13 torre tonda · 14 tecnico/padiglione · 15 passerella vetrata
export function buildCity(mats, profile) {
  const G = unitGeos();
  const r = rng(1906);
  const R = profile.cityRadius;
  const P = CITY.pitch;
  const T0 = 0.666, TSPAN = 0.08;
  const stone = [], glass = [], round = [], bridges = [];
  const boxes = []; // [cx, y0, cz, sx, sy, sz] per il campionamento delle particelle
  const towers = []; // spigoli per le linee energetiche
  const blocks = new Map();

  const push = (list, rec) => {
    list.push(rec);
    const [x, y, z] = rec.pos, [sx, sy, sz] = rec.size;
    boxes.push([x, y, z, sx, sy, sz, rec.group === 13 ? 1 : 0]);
  };

  const N = Math.ceil(R / P);
  for (let i = -N; i <= N; i++) {
    for (let j = -N; j <= N; j++) {
      if (i === 0 && j === 0) continue; // piazza di VERTEX
      const bx = i * P, bz = j * P;
      const d = Math.hypot(bx, bz);
      if (d > R) continue;
      if (r() > profile.cityDensity + (d < 140 ? 0.2 : 0)) continue;
      const k = d / R;
      const t = T0 + k * TSPAN * 0.82 + r() * 0.006;
      const half = 17.2; // metà del lotto edificabile
      const roll = r();
      const seed = r();
      let kind;
      if (Math.abs(i) <= 1 && Math.abs(j) <= 1) kind = roll < 0.75 ? 'tower' : 'round';
      else if (roll < 0.1) kind = 'plaza';
      else if (k < 0.45) kind = roll < 0.62 ? 'tower' : roll < 0.78 ? 'round' : 'slabs';
      else if (k < 0.75) kind = roll < 0.3 ? 'tower' : roll < 0.68 ? 'slabs' : 'mall';
      else kind = roll < 0.5 ? 'slabs' : roll < 0.85 ? 'mall' : 'tower';
      const hMax = 112 * (1 - k * 0.72) * (0.55 + r() * 0.5);
      blocks.set(`${i},${j}`, { kind, bx, bz, h: hMax });

      if (kind === 'tower') {
        // torre a gradoni su piastra commerciale
        const pw = 24 + r() * 9, pd = 24 + r() * 9, ph = 7 + r() * 6;
        push(stone, { pos: [bx, 0, bz], size: [pw, ph, pd], t0: t, t1: t + 0.01, mode: 1, group: 12, seed: r() });
        const ox = (r() - 0.5) * 6, oz = (r() - 0.5) * 6;
        let w = 13 + r() * 7, dd = 13 + r() * 7, y = ph;
        const tiers = 2 + Math.floor(r() * 2);
        const list = r() < 0.55 ? glass : stone;
        for (let q = 0; q < tiers; q++) {
          const th = (hMax - ph) * (q === 0 ? 0.55 : q === 1 ? 0.3 : 0.15);
          push(list, { pos: [bx + ox, y, bz + oz], size: [w, th, dd], t0: t + 0.006 + q * 0.007, t1: t + 0.016 + q * 0.007, mode: 1, group: 10, seed: r() });
          if (q === 0) towers.push({ x: bx + ox, z: bz + oz, w, d: dd, y0: y, y1: y + th });
          y += th; w *= 0.8; dd *= 0.8;
        }
        push(stone, { pos: [bx + ox, y, bz + oz], size: [w * 0.55, 3 + r() * 3, dd * 0.55], t0: t + 0.03, t1: t + 0.036, mode: 1, group: 14, seed: r() });
      } else if (kind === 'round') {
        const rad = 8 + r() * 5;
        push(stone, { pos: [bx, 0, bz], size: [30, 6 + r() * 4, 30], t0: t, t1: t + 0.01, mode: 1, group: 12, seed: r() });
        push(round, { pos: [bx, 6, bz], size: [rad * 2, hMax * 0.9, rad * 2], t0: t + 0.007, t1: t + 0.024, mode: 1, group: 13, seed: r() });
        push(round, { pos: [bx, 6 + hMax * 0.9, bz], size: [rad * 1.3, 4, rad * 1.3], t0: t + 0.026, t1: t + 0.03, mode: 1, group: 14, seed: r() });
        towers.push({ x: bx, z: bz, w: rad * 1.4, d: rad * 1.4, y0: 6, y1: 6 + hMax * 0.9 });
      } else if (kind === 'slabs') {
        // stecche residenziali parallele o a L, orientate secondo il seme
        const alongX = seed < 0.5;
        const h = 14 + r() * Math.min(34, hMax * 0.6);
        const count = 2;
        for (let q = 0; q < count; q++) {
          const off = (q === 0 ? -1 : 1) * (half - 5);
          const len = half * 2 - (q === 1 && seed > 0.75 ? 12 : 0);
          const pos = alongX ? [bx, 0, bz + off] : [bx + off, 0, bz];
          const size = alongX ? [len, h * (q ? 0.82 : 1), 9] : [9, h * (q ? 0.82 : 1), len];
          push(stone, { pos, size, t0: t + q * 0.005, t1: t + 0.014 + q * 0.005, mode: 1, group: 11, seed: r() });
        }
        if (seed > 0.3) {
          const pos = alongX ? [bx - half + 5, 0, bz] : [bx, 0, bz - half + 5];
          const size = alongX ? [9, h * 0.7, 18] : [18, h * 0.7, 9];
          push(stone, { pos, size, t0: t + 0.008, t1: t + 0.018, mode: 1, group: 11, seed: r() });
        }
      } else if (kind === 'mall') {
        const h = 9 + r() * 6;
        push(stone, { pos: [bx, 0, bz], size: [half * 2 - 2, h, half * 2 - 2], t0: t, t1: t + 0.01, mode: 1, group: 12, seed: r() });
        for (let q = 0; q < 4; q++) {
          push(stone, { pos: [bx + (r() - 0.5) * 20, h, bz + (r() - 0.5) * 20], size: [3 + r() * 4, 2 + r() * 2, 3 + r() * 4], t0: t + 0.012, t1: t + 0.016, mode: 1, group: 14, seed: r() });
        }
        if (r() < 0.5) push(glass, { pos: [bx + 6, h, bz - 6], size: [14, 10 + r() * 14, 14], t0: t + 0.012, t1: t + 0.02, mode: 1, group: 10, seed: r() });
      } else {
        // piazza con padiglione: copertura sottile su pilastri e fioriere geometriche
        push(stone, { pos: [bx, 6.5, bz], size: [22, 0.6, 14], t0: t + 0.006, t1: t + 0.012, mode: 3, group: 14, seed: r() });
        for (const [cx, cz] of [[-9, -5], [9, -5], [-9, 5], [9, 5]]) push(stone, { pos: [bx + cx, 0, bz + cz], size: [0.6, 6.5, 0.6], t0: t, t1: t + 0.008, mode: 1, group: 14, seed: r() });
        for (let q = 0; q < 6; q++) push(stone, { pos: [bx - 15 + q * 6, 0, bz + 13], size: [3, 0.9, 3], t0: t + 0.01, t1: t + 0.014, mode: 1, group: 14, seed: r() });
      }
    }
  }

  // passerelle vetrate tra torri vicine, sopra le strade
  for (const [key, b] of blocks) {
    if (b.kind !== 'tower' && b.kind !== 'round') continue;
    const [i, j] = key.split(',').map(Number);
    for (const [di, dj] of [[1, 0], [0, 1]]) {
      const o = blocks.get(`${i + di},${j + dj}`);
      if (!o || (o.kind !== 'tower' && o.kind !== 'round') || r() > 0.55) continue;
      const y = 18 + r() * Math.min(b.h, o.h) * 0.35;
      const mid = [b.bx + di * P * 0.5, y, b.bz + dj * P * 0.5];
      const d = Math.hypot(mid[0], mid[2]);
      const t = T0 + (d / R) * TSPAN * 0.82 + 0.03;
      const len = P - 16;
      bridges.push({ pos: [mid[0] - di * len / 2, y, mid[2] - dj * len / 2], ry: dj ? -Math.PI / 2 : 0, size: [len, 2.6, 4], t0: t, t1: t + 0.012, mode: 2, group: 15, seed: r() });
    }
  }

  const group = new THREE.Group();
  group.name = 'città';
  const meshes = [];
  const add = (geo, mat, recs, opt) => { if (!recs.length) return; const m = buildInstanced(geo, mat, recs, opt); meshes.push(m); group.add(m); };
  // colori per istanza: leggere variazioni di pietra e titanio, nessun edificio identico
  stone.forEach((s) => { const v = 0.52 + s.seed * 0.36; const warm = s.seed > 0.6 ? 1.04 : 0.98; s.color = new THREE.Color(v * warm, v * 0.97, v * (2 - warm) * 0.95).getHex(); });
  glass.forEach((s) => { const v = 0.6 + s.seed * 0.5; s.color = new THREE.Color(0.42 * v, 0.5 * v, 0.6 * v).getHex(); });
  round.forEach((s) => { const v = 0.62 + s.seed * 0.3; s.color = new THREE.Color(v * 0.9, v * 0.93, v * 0.97).getHex(); });
  add(G.boxBase, mats.city, stone, { name: 'città-pietra', shadow: profile.shadows, receive: true });
  add(G.boxBase, mats.cityGlass, glass, { name: 'città-vetro', shadow: profile.shadows, receive: true });
  add(G.round, mats.city, round, { name: 'città-tonde', shadow: profile.shadows, receive: true });
  add(G.boxX, mats.cityGlass, bridges, { name: 'passerelle', receive: true });
  bridges.forEach((b) => boxes.push([b.pos[0] + (b.ry ? 0 : b.size[0] / 2), b.pos[1], b.pos[2] + (b.ry ? b.size[0] / 2 : 0), b.ry ? 4 : b.size[0], 2.6, b.ry ? b.size[0] : 4, 0]));

  const energy = buildEnergyLines(towers, R, r);
  group.add(energy.lines);
  return { group, meshes, boxes, energy, count: stone.length + glass.length + round.length + bridges.length };
}

/** Linee energetiche: salgono lungo gli spigoli delle torri e corrono lungo le strade principali (rivelate dal progress). */
function buildEnergyLines(towers, R, r) {
  const pos = [], dist = [], reveal = [];
  const seg = (a, b, d0, rv) => { pos.push(...a, ...b); const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); dist.push(d0, d0 + l); reveal.push(rv, rv); return d0 + l; };
  // strade principali a croce e anelli
  for (const k of [-1, 1]) {
    for (let x = 34; x < R; x += 26) {
      seg([k * x, 0.15, -26], [k * (x + 26), 0.15, -26], x, clamp(x / R));
      seg([k * x, 0.15, 26], [k * (x + 26), 0.15, 26], x, clamp(x / R));
      seg([-26, 0.15, k * x], [-26, 0.15, k * (x + 26)], x, clamp(x / R));
      seg([26, 0.15, k * x], [26, 0.15, k * (x + 26)], x, clamp(x / R));
    }
  }
  const sel = towers.filter(() => r() < 0.6);
  sel.forEach((t) => {
    const rv = clamp(Math.hypot(t.x, t.z) / R) * 0.7 + 0.2;
    const hw = t.w / 2 + 0.15, hd = t.d / 2 + 0.15;
    for (const [sx, sz] of [[-1, -1], [1, 1]]) {
      seg([t.x + sx * hw, t.y0, t.z + sz * hd], [t.x + sx * hw, t.y1, t.z + sz * hd], r() * 40, rv);
    }
    const y = t.y1 + 0.1;
    const c = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]];
    for (let q = 0; q < 4; q++) seg([t.x + c[q][0], y, t.z + c[q][1]], [t.x + c[(q + 1) % 4][0], y, t.z + c[(q + 1) % 4][1]], q * 10, rv + 0.1);
  });
  // la torre VERTEX: le linee salgono fino al coronamento
  for (const [x, z] of [[-11, -11], [11, -11], [11, 11], [-11, 11]]) seg([x, -9, z], [x * 0.7, 118, z * 0.7], 0, 0);

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aDist', new THREE.Float32BufferAttribute(dist, 1));
  g.setAttribute('aReveal', new THREE.Float32BufferAttribute(reveal, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending,
    uniforms: { uReveal: { value: 0 }, uTime: { value: 0 }, uOpacity: { value: 0 }, uDissolve: { value: 0 }, uColor: { value: new THREE.Color('#FF5A1F') } },
    vertexShader: /* glsl */ `attribute float aDist; attribute float aReveal; varying float vD; varying float vR; varying float vY;
      void main(){ vD = aDist; vR = aReveal; vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `uniform float uReveal; uniform float uTime; uniform float uOpacity; uniform float uDissolve; uniform vec3 uColor;
      varying float vD; varying float vR; varying float vY;
      void main(){
        float on = smoothstep(vR, vR + 0.08, uReveal);
        float pulse = pow(fract(vD * 0.018 - uTime * 0.35), 6.0);
        float base = 0.28 + pulse * 1.4;
        vec3 c = mix(uColor, vec3(1.0, 0.86, 0.7), pulse * 0.6);
        float a = on * uOpacity * base * (1.0 - uDissolve);
        if (a < 0.004) discard;
        gl_FragColor = vec4(c * a, a);
      }`,
  });
  const lines = new THREE.LineSegments(g, mat);
  lines.frustumCulled = false;
  lines.renderOrder = 3;
  lines.name = 'linee-energetiche';
  return { lines, mat };
}
