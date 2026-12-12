// Installazione 05 — The Human Trace. Il gesto del visitatore diventa una curva nello spazio.
// Una "penna" insegue il puntatore sul piano che passa per il centro della sala; la sua posizione viene
// campionata 30 volte al secondo in un buffer circolare. Ogni barra legge quel buffer con un ritardo proprio
// (interpolazione di Catmull-Rom tra i campioni): la fila di barre è quindi la traccia degli ultimi secondi,
// e svanisce da sola. La traccia è ripetuta attorno all'asse con simmetria radiale e si allontana in profondità
// con l'età. Se nessuno disegna, la penna segue una curva generata.
import * as THREE from 'three';
import { quality } from '../../_shared/engine/vol3/index.js';
import { C } from '../config.js';

export const TRACE_COUNT = quality.pick(480, 360, 220);
export const TRACE_SYM = 6;

const LIFE = 5.5;           // secondi di traccia
const RATE = 30;            // campioni al secondo
const M = Math.ceil(LIFE * RATE) + 6;
const CENTER = new THREE.Vector3(0, 5.6, 0);
const R_MAX = 4.5;

const _ray = new THREE.Ray(), _ndc = new THREE.Vector3(), _pl = new THREE.Plane(), _hit = new THREE.Vector3(), _n = new THREE.Vector3(), _o = new THREE.Vector3();

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

export function createTrace(ctx, room) {
  const { stage } = ctx;
  const N = TRACE_COUNT, S = TRACE_SYM, PER = Math.floor(N / S);
  const group = new THREE.Group();

  const geo = new THREE.BoxGeometry(1, 1, 1);
  const mat = new THREE.MeshStandardMaterial({ color: C.steel.clone(), metalness: 1, roughness: 0.14 });
  const mesh = new THREE.InstancedMesh(geo, mat, PER * S);
  mesh.frustumCulled = false;
  mesh.layers.enable(1);
  mesh.position.copy(CENTER);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(mesh);

  // buffer circolare dei campioni della penna (x, y sul piano)
  const bx = new Float32Array(M), by = new Float32Array(M);
  let head = 0, filled = 0, acc = 0, autoT = 0, userUntil = 0, wasUser = null;
  const pen = { x: 0.6, y: 0 }, target = { x: 0.6, y: 0 };
  const srcEl = document.querySelector('[data-trace-src]');
  const debug = { count: PER * S, sym: S, source: 'auto', samples: 0, length: 0 };

  const autoTarget = (t) => {
    const r = 1.1 + 2.5 * (0.5 + 0.5 * Math.sin(t * 0.53 + 1.2));
    const a = t * 0.85 + 0.7 * Math.sin(t * 0.31);
    target.x = Math.cos(a) * r; target.y = Math.sin(a) * r * 0.82;
  };
  const push = () => { head = (head + 1) % M; bx[head] = pen.x; by[head] = pen.y; if (filled < M) filled++; };
  const at = (k) => { const i = ((head - k) % M + M) % M; return i; };

  // riempie il buffer con qualche secondo di traccia generata: la sala non è mai vuota
  for (let i = 0; i < M; i++) { autoT += 1 / RATE; autoTarget(autoT); pen.x += (target.x - pen.x) * 0.1; pen.y += (target.y - pen.y) * 0.1; push(); }

  const A = mesh.instanceMatrix.array;
  const cosA = [], sinA = [];
  for (let a = 0; a < S; a++) { cosA.push(Math.cos(a * Math.PI * 2 / S)); sinA.push(Math.sin(a * Math.PI * 2 / S)); }

  function write(frac) {
    let len = 0, px = 0, py = 0;
    for (let j = 0; j < PER; j++) {
      const lag = (j + 0.5) / PER * LIFE;
      const f = lag * RATE + frac;
      const k = Math.floor(f), u = 1 - (f - k); // u cresce verso il campione più recente
      const i0 = at(k + 2), i1 = at(k + 1), i2 = at(k), i3 = at(Math.max(0, k - 1));
      const x = catmull(bx[i0], bx[i1], bx[i2], bx[i3], u), y = catmull(by[i0], by[i1], by[i2], by[i3], u);
      // tangente e velocità dalla differenza dei due campioni vicini
      let tx = bx[i2] - bx[i1], ty = by[i2] - by[i1];
      const sp = Math.hypot(tx, ty) * RATE;
      const age = lag / LIFE;
      const z = 1.9 * Math.sin(age * Math.PI * 1.5) - 0.5 - 1.6 * age;
      const dz = (1.9 * Math.cos(age * Math.PI * 1.5) * Math.PI * 1.5 - 1.6) / LIFE; // dz/dt lungo la traccia
      let tz = -dz / RATE;
      let tl = Math.hypot(tx, ty, tz);
      if (tl < 1e-5) { tx = 1; ty = 0; tz = 0; tl = 1; }
      tx /= tl; ty /= tl; tz /= tl;
      // inviluppo: nasce sottile, cresce, svanisce; dove la penna è ferma le barre si ritirano
      const env = Math.pow(Math.sin(Math.PI * Math.min(1, age * 1.02)), 0.7) * Math.min(1, 0.25 + sp * 0.5);
      const L = 0.62 * env, W = 0.12 * env, T = 0.035;
      // base attorno alla tangente, con una rotazione che avanza con l'età
      let ux = -ty, uy = tx;
      const uz = 0, ul = Math.hypot(ux, uy);
      if (ul < 1e-6) { ux = 1; uy = 0; } else { ux /= ul; uy /= ul; }
      const vx = ty * uz - tz * uy, vy = tz * ux - tx * uz, vz = tx * uy - ty * ux;
      const ang = age * 7 + j * 0.05, ca = Math.cos(ang), sa = Math.sin(ang);
      const bx2 = ux * ca + vx * sa, by2 = uy * ca + vy * sa, bz2 = uz * ca + vz * sa;
      const nx = ty * bz2 - tz * by2, ny = tz * bx2 - tx * bz2, nz = tx * by2 - ty * bx2;
      if (j) len += Math.hypot(x - px, y - py);
      px = x; py = y;
      for (let a = 0; a < S; a++) {
        const c = cosA[a], s = sinA[a], o = (a * PER + j) * 16;
        // rotazione dell'intera terna attorno all'asse z
        A[o] = (tx * c - ty * s) * L; A[o + 1] = (tx * s + ty * c) * L; A[o + 2] = tz * L; A[o + 3] = 0;
        A[o + 4] = (bx2 * c - by2 * s) * W; A[o + 5] = (bx2 * s + by2 * c) * W; A[o + 6] = bz2 * W; A[o + 7] = 0;
        A[o + 8] = (nx * c - ny * s) * T; A[o + 9] = (nx * s + ny * c) * T; A[o + 10] = nz * T; A[o + 11] = 0;
        A[o + 12] = x * c - y * s; A[o + 13] = x * s + y * c; A[o + 14] = z; A[o + 15] = 1;
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    debug.length = len;
  }
  write(0);

  return {
    group, debug,
    shadow: { center: [0, 0], size: 15, strength: 0.36 },
    update(local, t, dt, pointer, isCurrent) {
      const now = performance.now();
      // il puntatore guida la penna: mouse in movimento, oppure dito appoggiato
      const drawing = isCurrent && pointer.inside && (pointer.type === 'mouse' ? now - pointer.moved < 1600 : pointer.down)
        && local > 0.05 && local < 0.95;
      if (drawing) {
        _ndc.set(pointer.x, pointer.y, 0.5).unproject(stage.camera);
        _ray.origin.copy(stage.camera.position);
        _ray.direction.copy(_ndc).sub(stage.camera.position).normalize();
        mesh.getWorldPosition(_o);
        _n.set(0, 0, 1).transformDirection(mesh.matrixWorld);
        _pl.setFromNormalAndCoplanarPoint(_n, _o);
        if (_ray.intersectPlane(_pl, _hit)) {
          mesh.worldToLocal(_hit);
          const r = Math.hypot(_hit.x, _hit.y);
          const k = r > R_MAX ? R_MAX / r : 1;
          target.x = _hit.x * k; target.y = _hit.y * k;
          userUntil = now + 900;
        }
      }
      const user = now < userUntil;
      if (!user) { autoT += dt * stage.motion; autoTarget(autoT); }
      if (user !== wasUser) {
        wasUser = user;
        debug.source = user ? 'user' : 'auto';
        if (srcEl) srcEl.textContent = user ? 'Il tuo gesto' : 'Traccia generata';
      }
      const k = 1 - Math.exp(-dt * (user ? 9 : 3));
      pen.x += (target.x - pen.x) * k; pen.y += (target.y - pen.y) * k;

      acc += dt * (user ? 1 : Math.max(stage.motion, 0.5));
      while (acc >= 1 / RATE) { acc -= 1 / RATE; push(); }
      debug.samples = filled;
      write(acc * RATE);
    },
    dispose() { geo.dispose(); mat.dispose(); mesh.dispose(); },
  };
}
