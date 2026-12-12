// TEMPESTA — fulmini procedurali.
// A ogni scarica la CPU genera un canale nuovo (spostamento del punto medio, con rami che si staccano verso il
// basso) e lo carica in una geometria di nastri emissivi HDR che vive un quarto di secondo. La stessa scarica
// accende una luce puntiforme dentro la nube (uniform uFlashA/uFlashB della passata del cielo) e un bagliore
// d'ambiente su mare e pioggia. La frequenza segue l'attività elettrica.
//
// Sicurezza visiva: tra due scariche passano almeno 0,45 s (mai più di tre lampi al secondo) e ogni scarica ha
// un solo picco, senza sfarfallio. Con prefers-reduced-motion non si disegna il canale: restano bagliori lenti.
import * as THREE from 'three';
import { rng } from '../_shared/engine/vol3/index.js';
import { boltVert, boltFrag } from './shaders/composite.glsl.js';
import { WORLD } from './params.js';

const MAXSEG = 288;
const MIN_GAP = 0.45;
const LIFE = 0.25;

export function createLightning({ scene, shared, stage }) {
  const rnd = rng(7341);
  const soft = stage.motion < 1;
  const slots = [0, 1].map((i) => {
    const geo = new THREE.BufferGeometry();
    const aA = new Float32Array(MAXSEG * 12), aB = new Float32Array(MAXSEG * 12), aP = new Float32Array(MAXSEG * 12);
    const idx = new Uint16Array(MAXSEG * 6);
    for (let s = 0; s < MAXSEG; s++) {
      const v = s * 4;
      idx.set([v, v + 1, v + 2, v + 2, v + 1, v + 3], s * 6);
      // quattro vertici: (lungo, lato) = (0,−1) (0,1) (1,−1) (1,1)
      aP.set([0, -1, 1, 0, 1, 1, 1, -1, 1, 1, 1, 1], s * 12);
    }
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAXSEG * 12), 3));
    geo.setAttribute('aA', new THREE.BufferAttribute(aA, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aB', new THREE.BufferAttribute(aB, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aP', new THREE.BufferAttribute(aP, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.setDrawRange(0, 0);
    const mat = new THREE.ShaderMaterial({
      vertexShader: boltVert, fragmentShader: boltFrag,
      uniforms: {
        uRes: shared.uRes, uFogK: shared.uFogK, uBase: { value: 600 },
        uWidth: { value: 7 }, uColor: { value: new THREE.Color(0.72, 0.84, 1) }, uI: { value: 0 },
      },
      blending: THREE.AdditiveBlending, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
      side: THREE.DoubleSide,   // i nastri sono costruiti nello spazio schermo: il verso dei triangoli non è garantito
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.visible = false;
    mesh.renderOrder = 2;
    scene.add(mesh);
    return { i, geo, mat, mesh, born: -10, peak: 0, pos: new THREE.Vector3(0, -1e5, 0), dist: 1e5, hasBolt: false, n: 0 };
  });

  // frozen: ferma l'orologio delle scariche al picco (solo per i fermi immagine di verifica e per i media)
  const api = { count: 0, last: -10, lastDist: 0, rumble: 0, frozen: false, onStrike: null, strike, update, force };
  let clock = 0, next = 2, turn = 0, forced = -1;
  const fwd = new THREE.Vector3(), O = new THREE.Vector3(), G = new THREE.Vector3();

  function push(slot, ax, ay, az, bx, by, bz, bright) {
    if (slot.n >= MAXSEG) return;
    const o = slot.n * 12;
    const A = slot.geo.attributes.aA.array, B = slot.geo.attributes.aB.array, P = slot.geo.attributes.aP.array;
    for (let v = 0; v < 4; v++) {
      A[o + v * 3] = ax; A[o + v * 3 + 1] = ay; A[o + v * 3 + 2] = az;
      B[o + v * 3] = bx; B[o + v * 3 + 1] = by; B[o + v * 3 + 2] = bz;
      P[o + v * 3 + 2] = bright;
    }
    slot.n++;
  }

  /** Canale da a verso b: suddivisione ricorsiva col punto medio spostato di lato; ai nodi possono partire rami. */
  function channel(slot, a, b, gens, bright, branchProb) {
    let pts = [a[0], a[1], a[2], b[0], b[1], b[2]];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    let disp = len * 0.13;
    for (let g = 0; g < gens; g++) {
      const out = [pts[0], pts[1], pts[2]];
      for (let i = 0; i + 5 < pts.length; i += 3) {
        const mx = (pts[i] + pts[i + 3]) / 2 + (rnd() - 0.5) * 2 * disp;
        const my = (pts[i + 1] + pts[i + 4]) / 2 + (rnd() - 0.5) * disp * 0.5;
        const mz = (pts[i + 2] + pts[i + 5]) / 2 + (rnd() - 0.5) * 2 * disp;
        out.push(mx, my, mz, pts[i + 3], pts[i + 4], pts[i + 5]);
      }
      pts = out; disp *= 0.52;
    }
    const nSeg = pts.length / 3 - 1;
    for (let i = 0; i < nSeg; i++) {
      const o = i * 3;
      push(slot, pts[o], pts[o + 1], pts[o + 2], pts[o + 3], pts[o + 4], pts[o + 5], bright);
      // ramo: parte da un nodo, prosegue nella direzione del canale deviata di lato e verso il basso
      if (branchProb > 0 && i > 2 && i < nSeg - 4 && rnd() < branchProb) {
        const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
        const l = len * (0.14 + 0.24 * rnd()) * (1 - i / nSeg * 0.5);
        const ang = (rnd() - 0.5) * 1.9;
        const hx = dx / len + Math.cos(ang) * 0.75 * (rnd() < 0.5 ? -1 : 1), hz = dz / len + Math.sin(ang) * 0.75;
        const hy = dy / len;
        const hl = Math.hypot(hx, hy, hz);
        const end = [pts[o] + hx / hl * l, Math.max(0, pts[o + 1] + hy / hl * l), pts[o + 2] + hz / hl * l];
        channel(slot, [pts[o], pts[o + 1], pts[o + 2]], end, Math.max(2, gens - 2), bright * 0.42, branchProb * 0.35);
      }
    }
  }

  /**
   * Scarica. Dove: nella cella temporalesca se è davanti e attiva, attorno al muro dell'occhio se c'è il vortice,
   * altrimenti davanti alla camera. Sopra le nubi si vede solo il bagliore dentro la nube.
   */
  function strike(W, camera, { near = false } = {}) {
    const slot = slots[turn++ % 2];
    camera.getWorldDirection(fwd);
    const fl = Math.hypot(fwd.x, fwd.z) || 1;
    const fx = fwd.x / fl, fz = fwd.z / fl;
    const cam = camera.position;
    const above = cam.y > W.top - 200;
    let x, z;
    const st = WORLD.storm, vx = WORLD.vortex;
    const toStorm = Math.hypot(st.x - cam.x, st.z - cam.z);
    if (W.vort > 0.5) {
      const a = rnd() * Math.PI * 2, r = W.eye * (1.5 + 2.2 * rnd());
      x = vx.x + Math.cos(a) * r; z = vx.z + Math.sin(a) * r;
    } else if (W.storm > 0.3 && toStorm > st.r * 0.45 && (st.x - cam.x) * fx + (st.z - cam.z) * fz > 0) {
      // sul bordo della cella rivolto alla camera
      const a = Math.atan2(cam.z - st.z, cam.x - st.x) + (rnd() - 0.5) * 1.5;
      const r = st.r * (0.18 + 0.3 * rnd());
      x = st.x + Math.cos(a) * r; z = st.z + Math.sin(a) * r;
    } else {
      const d = near ? 900 + 900 * rnd() : 1400 + 5200 * rnd() * rnd();
      const a = (rnd() - 0.5) * 0.95;
      const ca = Math.cos(a), sa = Math.sin(a);
      x = cam.x + (fx * ca - fz * sa) * d; z = cam.z + (fz * ca + fx * sa) * d;
    }
    const baseY = W.base + 150 + 500 * rnd();
    O.set(x, above ? W.base + (W.top - W.base) * (0.35 + 0.3 * rnd()) : baseY, z);
    G.set(x + (rnd() - 0.5) * 700, 0, z + (rnd() - 0.5) * 700);
    slot.pos.copy(O);
    slot.dist = O.distanceTo(cam);
    slot.born = api.frozen ? clock - 0.03 : clock;
    slot.peak = 0.75 + 0.25 * rnd();
    slot.hasBolt = !above && !soft;
    slot.n = 0;
    if (slot.hasBolt) {
      channel(slot, [O.x, O.y, O.z], [G.x, G.y, G.z], 6, 1, 0.09);
      const g = slot.geo;
      g.attributes.aA.needsUpdate = true; g.attributes.aB.needsUpdate = true; g.attributes.aP.needsUpdate = true;
      g.setDrawRange(0, slot.n * 6);
      slot.mat.uniforms.uBase.value = W.base;
      slot.mat.uniforms.uWidth.value = 5 + slot.dist * 0.0016;   // lontano il canale resta leggibile
    }
    api.count++; api.last = clock; api.lastDist = slot.dist;
    if (api.onStrike) api.onStrike({ dist: slot.dist, x: O.x - cam.x, z: O.z - cam.z, fx, fz });
    return slot;
  }

  /** Inviluppo a un solo picco. Normale: attacco di 30 ms e coda breve. Reduced-motion: bagliore lento. */
  function envelope(age) {
    if (age < 0) return 0;
    if (soft) return age < 0.6 ? age / 0.6 * 0.3 : 0.3 * Math.exp(-(age - 0.6) / 0.9);
    return age < 0.03 ? age / 0.03 : Math.exp(-(age - 0.03) / 0.085);
  }

  function force(delay) { forced = clock + delay; }

  function update(dt, W, camera) {
    if (api.frozen) dt = 0;
    clock += dt;
    const gap = soft ? 3.2 : MIN_GAP;
    if (forced >= 0 && clock >= forced && clock - api.last >= gap) { forced = -1; strike(W, camera); next = clock + 2.5; }
    const rate = W.elec * W.elec * (soft ? 0.25 : 1.55);        // scariche al secondo
    if (rate > 0.004) {
      if (next - clock > 3 / rate + gap) next = clock + gap + rnd() / rate;   // l'attività è salita: non aspettare la vecchia scadenza
      if (clock >= next && clock - api.last >= gap) {
        strike(W, camera);
        next = clock + Math.max(gap, -Math.log(1 - rnd() * 0.98) / rate);
      }
    } else next = Math.max(next, clock + 1);
    let amb = 0;
    for (const s of slots) {
      const age = clock - s.born;
      const e = envelope(age) * s.peak;
      const u = s.i === 0 ? shared.uFlashA.value : shared.uFlashB.value;
      u.set(s.pos.x, s.pos.y, s.pos.z, e * 10);
      amb += e / (1 + (s.dist / 4500) * (s.dist / 4500));
      const on = s.hasBolt && age < LIFE;
      s.mesh.visible = on;
      if (on) s.mat.uniforms.uI.value = e * 52;
    }
    shared.uFlashAmb.value = amb * 4;
    api.rumble = Math.max(0, api.rumble - dt * 2.2);
    return amb;
  }

  return api;
}
