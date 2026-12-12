// Installazione 05 — The Human Trace. Il gesto del visitatore diventa una curva nello spazio.
// Una "penna" insegue il puntatore sul piano che passa per il centro della sala; la sua posizione e la sua
// velocità vengono campionate 30 volte al secondo in un buffer circolare. La traccia degli ultimi secondi è un
// nastro d'acciaio: più file di barre affiancate (le corsie), sfalsate come mattoni e orientate lungo la curva.
// La velocità del gesto decide il corpo del nastro: un gesto rapido lo allarga, lo ispessisce e allunga le barre,
// un gesto lento lo assottiglia. Il nastro si avvita su se stesso con l'età, arretra in profondità e si
// ripete attorno all'asse con simmetria radiale. Se nessuno disegna, la penna segue una curva generata.
import * as THREE from 'three';
import { quality } from '../../_shared/engine/vol3/index.js';
import { barGeometry, steelMaterial } from '../sculpture.js';

export const TRACE_SYM = 6;
const LANES = quality.pick(6, 6, 4);     // file di barre affiancate nel nastro
const ROWS = quality.pick(40, 26, 18);   // barre in ogni fila, lungo la traccia
export const TRACE_COUNT = TRACE_SYM * LANES * ROWS;

const LIFE = 6;             // secondi di traccia
const RATE = 30;            // campioni al secondo
const M = Math.ceil(LIFE * RATE) + 8;
const CENTER = new THREE.Vector3(0, 5.6, 0);
const R_MAX = 4.2;
const V_FULL = 4.2;         // velocità (m/s) a cui il nastro raggiunge il corpo pieno

const _ray = new THREE.Ray(), _ndc = new THREE.Vector3(), _pl = new THREE.Plane(), _hit = new THREE.Vector3(), _n = new THREE.Vector3(), _o = new THREE.Vector3();

// Catmull-Rom uniforme e la sua derivata rispetto al parametro
function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}
function catmullD(p0, p1, p2, p3, t) {
  return 0.5 * ((-p0 + p2) + 2 * (2 * p0 - 5 * p1 + 4 * p2 - p3) * t + 3 * (-p0 + 3 * p1 - 3 * p2 + p3) * t * t);
}
const sat = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export function createTrace(ctx, room) {
  const { stage } = ctx;
  const S = TRACE_SYM, PER = LANES * ROWS;
  const group = new THREE.Group();

  const geo = barGeometry({ bevel: 0.16, crownY: 0.24 });
  const mat = steelMaterial({ key: 'kinetica-trace', roughness: 0.09 });
  const mesh = new THREE.InstancedMesh(geo, mat, PER * S);
  mesh.frustumCulled = false;
  mesh.layers.enable(1);
  mesh.position.copy(CENTER);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(mesh);

  // buffer circolare dei campioni della penna: posizione sul piano e velocità (smorzata: il corpo non trema)
  const bx = new Float32Array(M), by = new Float32Array(M), bs = new Float32Array(M);
  let head = 0, filled = 0, acc = 0, autoT = 0, userUntil = 0, wasUser = null, speed = 0;
  const pen = { x: 2.4, y: 0 }, target = { x: 2.4, y: 0 }, last = { x: 2.4, y: 0 };
  const srcEl = document.querySelector('[data-trace-src]');
  const debug = { count: PER * S, sym: S, lanes: LANES, source: 'auto', samples: 0, length: 0, width: 0 };

  // curva generata: una rosa lenta che respira tra il centro e il bordo, con velocità sempre viva
  const autoTarget = (t) => {
    const r = 2.25 + 0.9 * Math.sin(t * 0.67 + 1.2);
    const a = t * 0.8 + 0.55 * Math.sin(t * 0.41);
    target.x = Math.cos(a) * r; target.y = Math.sin(a) * r * 0.92;
  };
  const push = () => {
    const v = Math.hypot(pen.x - last.x, pen.y - last.y) * RATE;
    speed += (v - speed) * 0.3;
    last.x = pen.x; last.y = pen.y;
    head = (head + 1) % M; bx[head] = pen.x; by[head] = pen.y; bs[head] = speed;
    if (filled < M) filled++;
  };
  const at = (k) => ((head - k) % M + M) % M;

  // riempie il buffer con qualche secondo di traccia generata: la sala non è mai vuota
  autoTarget(0); pen.x = last.x = target.x; pen.y = last.y = target.y;
  for (let i = 0; i < M + 20; i++) { autoT += 1 / RATE; autoTarget(autoT); pen.x += (target.x - pen.x) * 0.1; pen.y += (target.y - pen.y) * 0.1; push(); }

  const A = mesh.instanceMatrix.array;
  const cosA = [], sinA = [];
  for (let a = 0; a < S; a++) { cosA.push(Math.cos(a * Math.PI * 2 / S)); sinA.push(Math.sin(a * Math.PI * 2 / S)); }
  const TILT = 0.36, cT = Math.cos(TILT), sT = Math.sin(TILT); // ogni barra è inclinata come la stecca di una persiana

  /** frac: frazione di campione trascorsa dall'ultimo campionamento (la traccia scorre tra un campione e l'altro). */
  function write(frac) {
    let len = 0, wsum = 0, px = 0, py = 0;
    for (let r = 0; r < ROWS; r++) {
      for (let l = 0; l < LANES; l++) {
        // le corsie sono sfalsate: la barra di una fila copre la giunzione della fila accanto
        const lag = (r + (l + 0.5) / LANES) / ROWS * LIFE;
        const f = Math.max(0, lag * RATE - frac);
        const k = Math.floor(f), u = 1 - (f - k); // u cresce verso il campione più recente
        const i0 = at(k + 2), i1 = at(k + 1), i2 = at(k), i3 = at(Math.max(0, k - 1));
        const x = catmull(bx[i0], bx[i1], bx[i2], bx[i3], u), y = catmull(by[i0], by[i1], by[i2], by[i3], u);
        // velocità sul piano (m/s) dalla derivata della curva; la profondità arretra con l'età
        const vx = catmullD(bx[i0], bx[i1], bx[i2], bx[i3], u) * RATE, vy = catmullD(by[i0], by[i1], by[i2], by[i3], u) * RATE;
        const age = lag / LIFE;
        const z = 1.7 * Math.sin(age * Math.PI * 1.5) - 0.3 - 1.5 * age;
        const vz = -(1.7 * Math.cos(age * Math.PI * 1.5) * Math.PI * 1.5 - 1.5) / LIFE;
        let tx = vx, ty = vy, tz = vz;
        const v3 = Math.hypot(tx, ty, tz);
        if (v3 < 1e-4) { tx = 1; ty = 0; tz = 0; } else { tx /= v3; ty /= v3; tz /= v3; }

        // corpo del nastro: velocità smorzata del gesto → larghezza, spessore, lunghezza delle barre
        const sp = bs[i1] + (bs[i2] - bs[i1]) * u;
        const body = sat(sp / V_FULL);
        // inviluppo: nasce dalla punta della penna, resta pieno, si rastrema in coda; a penna ferma si ritira
        const env = smooth(0, 0.07, age) * (1 - smooth(0.7, 1, age)) * sat(sp * 1.2 - 0.04);
        const lane = (0.62 + 0.98 * body) * env / LANES;
        // in testa e in coda il nastro si rastrema in un filo continuo: le barre restano lunghe, perdono larghezza
        // e spessore; dove il gesto si è fermato (gate → 0) spariscono del tutto, senza lasciare mozziconi
        const gate = Math.min(1, env * 6);
        const W = lane * 0.86, T = (0.05 + 0.085 * body) * (0.12 + 0.88 * env) * gate;
        const L = Math.min(1.7, Math.max(0.16, v3 * (LIFE / ROWS) * 1.12)) * (0.8 + 0.2 * Math.min(1, env * 3)) * gate;

        // terna del nastro: u nel piano, perpendicolare alla tangente; b ruota attorno alla tangente con l'età
        let ux = -ty, uy = tx;
        const ul = Math.hypot(ux, uy);
        if (ul < 1e-5) { ux = 1; uy = 0; } else { ux /= ul; uy /= ul; }
        const wx = ty * 0 - tz * uy, wy = tz * ux - tx * 0, wz = tx * uy - ty * ux; // t × u
        const roll = 0.55 + age * 2.5, cr = Math.cos(roll), sr = Math.sin(roll);
        const rbx = ux * cr + wx * sr, rby = uy * cr + wy * sr, rbz = wz * sr;
        const rnx = ty * rbz - tz * rby, rny = tz * rbx - tx * rbz, rnz = tx * rby - ty * rbx; // t × b
        // la barra: spostata sulla propria corsia, inclinata rispetto al piano del nastro
        const off = (l - (LANES - 1) / 2) * lane;
        const cx = x + rbx * off, cy = y + rby * off, cz = z + rbz * off;
        const bx2 = rbx * cT + rnx * sT, by2 = rby * cT + rny * sT, bz2 = rbz * cT + rnz * sT;
        const nx = ty * bz2 - tz * by2, ny = tz * bx2 - tx * bz2, nz = tx * by2 - ty * bx2;

        if (l === 0) { if (r) len += Math.hypot(x - px, y - py); px = x; py = y; wsum += lane * LANES; }
        const j = r * LANES + l;
        for (let a = 0; a < S; a++) {
          const c = cosA[a], s = sinA[a], o = (a * PER + j) * 16;
          // rotazione dell'intera terna attorno all'asse z
          A[o] = (tx * c - ty * s) * L; A[o + 1] = (tx * s + ty * c) * L; A[o + 2] = tz * L; A[o + 3] = 0;
          A[o + 4] = (bx2 * c - by2 * s) * W; A[o + 5] = (bx2 * s + by2 * c) * W; A[o + 6] = bz2 * W; A[o + 7] = 0;
          A[o + 8] = (nx * c - ny * s) * T; A[o + 9] = (nx * s + ny * c) * T; A[o + 10] = nz * T; A[o + 11] = 0;
          A[o + 12] = cx * c - cy * s; A[o + 13] = cx * s + cy * c; A[o + 14] = cz; A[o + 15] = 1;
        }
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    debug.length = len; debug.width = wsum / ROWS;
  }
  write(0);

  return {
    group, debug,
    shadow: { center: [0, 0], size: 15, strength: 0.42 },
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
