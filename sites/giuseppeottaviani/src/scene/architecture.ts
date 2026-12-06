import * as THREE from 'three';
import { clamp, euclid, mulberry32, TAU } from './math';
import { ROUT } from './segment';

export const COMPONENTS = [
  { id: 'pulse', n: '01', name: 'Pulse', rule: 'Concentric rings on the ground, beating in time.' },
  { id: 'bass', n: '02', name: 'Bass', rule: 'Mass: a stepped plinth that lifts and widens the structure.' },
  { id: 'rhythm', n: '03', name: 'Rhythm', rule: 'Radial fins placed by a Euclidean rhythm.' },
  { id: 'texture', n: '04', name: 'Texture', rule: 'Micro-components spread across every surface.' },
  { id: 'harmony', n: '05', name: 'Harmony', rule: 'Symmetry order 8 → 16 → 24, rotated octagrams.' },
  { id: 'melody', n: '06', name: 'Melody', rule: 'An ascending spiral of steps around the axis.' },
  { id: 'atmosphere', n: '07', name: 'Atmosphere', rule: 'Haze and volumes of light.' },
  { id: 'elevation', n: '08', name: 'Elevation', rule: 'Towers on the eight vertices.' },
] as const;

export type ArchParams = { on: boolean[]; level: number[]; seed: number };

export const DEFAULT_PARAMS: ArchParams = {
  on: [true, true, false, false, true, false, true, false],
  level: [0.6, 0.5, 0.5, 0.4, 0.6, 0.5, 0.45, 0.5],
  seed: 8,
};

export function weight(p: ArchParams, i: number) {
  return p.on[i] ? clamp(p.level[i]) : 0;
}

/** URL encoding: 8 hex digits (0 = off, 1..f = level) + seed. */
export function encodeParams(p: ArchParams) {
  const a = p.on.map((on, i) => (on ? Math.max(1, Math.round(clamp(p.level[i]) * 15)) : 0).toString(16)).join('');
  return { a, s: String(p.seed) };
}
export function decodeParams(a?: string | null, s?: string | null): ArchParams | null {
  if (!a || !/^[0-9a-f]{8}$/i.test(a)) return null;
  const vals = a.split('').map((c) => parseInt(c, 16));
  const seed = Math.max(1, Math.min(99999, parseInt(s || '8', 10) || 8));
  return { on: vals.map((v) => v > 0), level: vals.map((v) => (v > 0 ? v / 15 : 0.5)), seed };
}

const mats = {
  stone: () => new THREE.MeshStandardMaterial({ color: 0x141518, metalness: 0.5, roughness: 0.55 }),
  alu: () => new THREE.MeshStandardMaterial({ color: 0x6a6d72, metalness: 1, roughness: 0.32 }),
  porcelain: () => new THREE.MeshStandardMaterial({ color: 0xe9e7e1, metalness: 0, roughness: 0.55 }),
  line: () => new THREE.LineBasicMaterial({ color: 0xa4a6aa, transparent: true, opacity: 0.5 }),
  led: () => new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
  blue: () => new THREE.MeshBasicMaterial({ color: 0x426cff, toneMapped: false }),
  haze: (tex: THREE.Texture) => new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }),
};

function octRing(inner: number, outer: number, order = 8, phase = 0) {
  const g = new THREE.RingGeometry(inner, outer, order, 1, Math.PI / order + phase);
  g.rotateX(-Math.PI / 2);
  return g;
}

function hazeTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 256;
  const g = c.getContext('2d')!;
  const grd = g.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, 'rgba(255,255,255,0)');
  grd.addColorStop(0.6, 'rgba(255,255,255,0.25)');
  grd.addColorStop(1, 'rgba(255,255,255,0.7)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 256);
  const img = g.getImageData(0, 0, 64, 256);
  for (let x = 0; x < 64; x++) {
    const e = Math.sin((x / 63) * Math.PI);
    for (let y = 0; y < 256; y++) img.data[(y * 64 + x) * 4 + 3] *= e;
  }
  g.putImageData(img, 0, 0);
  return new THREE.CanvasTexture(c);
}

export type Architecture = {
  group: THREE.Group;
  /** animated parts read every frame */
  tick: (time: number, beat: number, level: number[]) => void;
  /** fog density requested by Atmosphere */
  fog: number;
  dispose: () => void;
};

/**
 * Parametric architecture around the instrument. Same params + seed → same building.
 * Every component changes geometry, not only colour.
 */
export function buildArchitecture(p: ArchParams): Architecture {
  const rnd = mulberry32(p.seed * 7919 + 17);
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(x: T) => (disposables.push(x), x);
  const w = (i: number) => weight(p, i);
  const harmony = w(4);
  const order = harmony > 0.66 ? 24 : harmony > 0.3 ? 16 : 8;
  const o = new THREE.Object3D();
  const ticks: ((t: number, beat: number, lv: number[]) => void)[] = [];

  // 02 BASS — stepped plinth: steps 1..4, wider and heavier with level
  const bass = w(1);
  let base = 0;
  if (bass > 0) {
    const steps = 1 + Math.round(bass * 3);
    const mat = keep(mats.stone());
    for (let s = 0; s < steps; s++) {
      const r = (ROUT + 1.2 + (steps - s) * (0.55 + bass * 0.6)) / Math.cos(Math.PI / 8);
      const h = 0.16 + bass * 0.12;
      const geo = keep(new THREE.CylinderGeometry(r, r, h, 8, 1, false, Math.PI / 8));
      const m = new THREE.Mesh(geo, mat);
      m.position.y = -h / 2 - (steps - 1 - s) * h - 0.02;
      m.receiveShadow = true;
      m.castShadow = s === steps - 1;
      group.add(m);
      base = Math.max(base, (steps) * h);
    }
  }

  // 01 PULSE — rings on the ground, count & spacing from level; scale pulses on the beat
  const pulse = w(0);
  if (pulse > 0) {
    const n = 2 + Math.round(pulse * 6);
    const mat = keep(mats.led());
    const rings: THREE.Mesh[] = [];
    for (let i = 0; i < n; i++) {
      const r = (ROUT + 1.6 + i * (0.55 + 0.35 * (1 - pulse))) / Math.cos(Math.PI / 8);
      const ring = new THREE.Mesh(keep(octRing(r, r + 0.025, 8)), mat);
      ring.position.y = 0.006;
      group.add(ring);
      rings.push(ring);
    }
    ticks.push((t, beat) => {
      rings.forEach((r, i) => {
        const ph = clamp(1 - ((beat * 1 - i * 0.12) % 1 + 1) % 1 * 2.2);
        r.scale.setScalar(1 + ph * 0.025 * pulse);
      });
      mat.color.setScalar(0.35 + 0.65 * clamp(1 - (beat % 1) * 3) * pulse + 0.2);
    });
  }

  // 03 RHYTHM — radial fins placed by a Euclidean pattern
  const rhythm = w(2);
  if (rhythm > 0) {
    const steps = order * 2;
    const hits = Math.max(3, Math.round(steps * (0.25 + rhythm * 0.6)));
    const pattern = euclid(hits, steps, Math.floor(rnd() * steps));
    const count = pattern.filter(Boolean).length;
    const geo = keep(new THREE.BoxGeometry(0.035, 1, 0.55 + rhythm * 0.6));
    const mesh = new THREE.InstancedMesh(geo, keep(mats.alu()), count);
    let j = 0;
    const radius = ROUT + 2.2 + rhythm * 0.8;
    for (let i = 0; i < steps; i++) {
      if (!pattern[i]) continue;
      const a = (i / steps) * TAU;
      const h = 0.25 + (rnd() * 0.5 + (i % 2 ? 0.2 : 0.8)) * (0.4 + rhythm * 1.5);
      o.position.set(Math.sin(a) * radius, h / 2, Math.cos(a) * radius);
      o.rotation.set(0, a, 0);
      o.scale.set(1, h, 1);
      o.updateMatrix();
      mesh.setMatrixAt(j++, o.matrix);
    }
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // 05 HARMONY — symmetry order 8/16/24: star polygons inlaid in the ground + one halo above
  if (harmony > 0) {
    const mat = keep(mats.line());
    mat.opacity = 0.22 + harmony * 0.35;
    const layers = 1 + Math.round(harmony * 2);
    const stars: THREE.LineSegments[] = [];
    const step = order === 8 ? 3 : order === 16 ? 5 : 7; // star polygon {n/step}
    for (let l = 0; l < layers; l++) {
      const r = ROUT + 0.7 + l * 0.75;
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i < order; i++) {
        const a1 = (i / order) * TAU, a2 = (((i + step) % order) / order) * TAU;
        pts.push(new THREE.Vector3(Math.sin(a1) * r, 0, Math.cos(a1) * r), new THREE.Vector3(Math.sin(a2) * r, 0, Math.cos(a2) * r));
      }
      const ls = new THREE.LineSegments(keep(new THREE.BufferGeometry().setFromPoints(pts)), mat);
      ls.position.y = 0.008 + l * 0.002;
      ls.rotation.y = (l * Math.PI) / order;
      group.add(ls);
      stars.push(ls);
    }
    const halo = new THREE.Mesh(keep(octRing(ROUT * 0.82, ROUT * 0.82 + 0.03, order)), keep(mats.led()));
    halo.position.y = 3.2 + harmony * 1.6;
    group.add(halo);
    ticks.push((t) => { halo.rotation.y = Math.sin(t * 0.05) * 0.06; stars.forEach((s, i) => (s.rotation.y = (i * Math.PI) / order + Math.sin(t * 0.04 + i) * 0.02)); });
  }

  // 06 MELODY — ascending spiral of steps; the blue point walks it
  const melody = w(5);
  if (melody > 0) {
    const n = 16 + Math.round(melody * 40);
    const turns = 0.75 + melody * 1.25;
    const geo = keep(new THREE.BoxGeometry(0.5, 0.05, 0.22));
    const mesh = new THREE.InstancedMesh(geo, keep(mats.porcelain()), n);
    const radius = ROUT + 0.9;
    const pts: THREE.Vector3[] = [];
    // pitch pattern from the seed: the spiral is a melody written in space
    const scale = [0, 2, 3, 5, 7, 8, 10];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU * turns;
      const note = scale[Math.floor(rnd() * scale.length)];
      const y = 0.4 + (i / n) * (2.5 + melody * 3) + note * 0.035;
      o.position.set(Math.sin(a) * radius, y, Math.cos(a) * radius);
      o.rotation.set(0, a, 0);
      o.scale.set(1, 1, 1);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      pts.push(o.position.clone());
    }
    mesh.castShadow = true;
    group.add(mesh);
    const point = new THREE.Mesh(keep(new THREE.OctahedronGeometry(0.07)), keep(mats.blue()));
    group.add(point);
    ticks.push((t) => {
      const f = ((t * 0.06) % 1) * (pts.length - 1);
      const i = Math.floor(f), fr = f - i;
      point.position.lerpVectors(pts[i], pts[Math.min(i + 1, pts.length - 1)], fr).add(new THREE.Vector3(0, 0.12, 0));
    });
  }

  // 08 ELEVATION — towers on the eight vertices (order follows harmony)
  const elev = w(7);
  if (elev > 0) {
    const n = 8;
    const geo = keep(new THREE.BoxGeometry(0.34, 1, 0.34));
    const mesh = new THREE.InstancedMesh(geo, keep(mats.alu()), n * 2);
    const capMat = keep(mats.led());
    const caps = new THREE.InstancedMesh(keep(new THREE.BoxGeometry(0.36, 0.03, 0.36)), capMat, n);
    const r = (ROUT + 1.25) / Math.cos(Math.PI / 8);
    for (let i = 0; i < n; i++) {
      const a = Math.PI / 8 + (i / n) * TAU;
      const h = 1.2 + elev * 7 * (0.6 + 0.4 * (i % 2 ? rnd() : 1));
      o.rotation.set(0, a, 0);
      o.position.set(Math.sin(a) * r, h / 2, Math.cos(a) * r);
      o.scale.set(1, h, 1);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      // a thin companion blade
      o.position.set(Math.sin(a) * (r + 0.42), (h * 0.7) / 2, Math.cos(a) * (r + 0.42));
      o.scale.set(0.3, h * 0.7, 1);
      o.updateMatrix();
      mesh.setMatrixAt(n + i, o.matrix);
      o.position.set(Math.sin(a) * r, h + 0.02, Math.cos(a) * r);
      o.scale.set(1, 1, 1);
      o.updateMatrix();
      caps.setMatrixAt(i, o.matrix);
    }
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh, caps);
  }

  // 04 TEXTURE — micro components on every horizontal surface
  const texture = w(3);
  if (texture > 0) {
    const n = Math.round(80 + texture * 620);
    const mesh = new THREE.InstancedMesh(keep(new THREE.BoxGeometry(1, 1, 1)), keep(mats.alu()), n);
    for (let i = 0; i < n; i++) {
      const a = rnd() * TAU;
      const r = ROUT + 0.4 + rnd() * (2.2 + w(2) * 1.5 + bass * 1.5);
      const s = 0.03 + rnd() * 0.09;
      const h = 0.02 + rnd() ** 3 * 0.35 * (0.5 + texture);
      // snap to the octagon grid: 8-fold angular quantisation
      const aq = Math.round(a / (TAU / (order * 4))) * (TAU / (order * 4));
      o.position.set(Math.sin(aq) * r, h / 2 + 0.005, Math.cos(aq) * r);
      o.rotation.set(0, aq, 0);
      o.scale.set(s, h, s * (1 + rnd() * 3));
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    }
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // 07 ATMOSPHERE — volumes of light around the structure
  const atmo = w(6);
  if (atmo > 0) {
    const tex = keep(hazeTexture());
    const mat = keep(mats.haze(tex));
    mat.opacity = 0.06 + atmo * 0.16;
    const n = 8;
    const shafts: THREE.Mesh[] = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + Math.PI / 8;
      const plane = new THREE.Mesh(keep(new THREE.PlaneGeometry(1.4 + atmo, 7 + atmo * 4)), mat);
      const r = ROUT + 0.4;
      plane.position.set(Math.sin(a) * r, (7 + atmo * 4) / 2, Math.cos(a) * r);
      plane.rotation.y = a;
      shafts.push(plane);
      group.add(plane);
    }
    ticks.push((t) => shafts.forEach((s, i) => ((s.material as THREE.MeshBasicMaterial).opacity = 0.05 + atmo * 0.14 * (0.8 + 0.2 * Math.sin(t * 0.4 + i)))));
  }

  group.position.y = 0;
  return {
    group,
    fog: atmo * 0.045,
    tick: (t, beat, lv) => ticks.forEach((f) => f(t, beat, lv)),
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
