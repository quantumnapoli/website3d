// Camera rig: percorso a chiavi (posizione, bersaglio, fov, roll) interpolato con spline di Hermite
// non uniformi (Catmull-Rom sui valori di p). Una chiave con hold: true ferma la camera (tangente nulla).
// Ogni chiave può avere una variante mobile (m: { pos, target, fov }) per una regia verticale dedicata.
import * as THREE from 'three';
import { isMobile } from '../core.js';

const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();
const right = new THREE.Vector3();
const up = new THREE.Vector3();
const fwd = new THREE.Vector3();

function hermite(p0, m0, p1, m1, h, s) {
  const s2 = s * s, s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * h * m0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * h * m1;
}

/** Spline scalare/vettoriale su chiavi { t, v: number[] , hold }. */
export function makeSpline(keys) {
  const n = keys.length;
  const dim = keys[0].v.length;
  const tang = keys.map((k, i) => {
    if (k.hold) return new Array(dim).fill(0);
    const a = keys[Math.max(0, i - 1)], b = keys[Math.min(n - 1, i + 1)];
    const dt = b.t - a.t || 1;
    return k.v.map((_, d) => (b.v[d] - a.v[d]) / dt * (k.tension ?? 1));
  });
  return function at(t, out = new Array(dim)) {
    if (t <= keys[0].t) { for (let d = 0; d < dim; d++) out[d] = keys[0].v[d]; return out; }
    if (t >= keys[n - 1].t) { for (let d = 0; d < dim; d++) out[d] = keys[n - 1].v[d]; return out; }
    let i = 0;
    while (i < n - 2 && t > keys[i + 1].t) i++;
    const k0 = keys[i], k1 = keys[i + 1];
    const h = k1.t - k0.t;
    const s = (t - k0.t) / h;
    for (let d = 0; d < dim; d++) out[d] = hermite(k0.v[d], tang[i][d], k1.v[d], tang[i + 1][d], h, s);
    return out;
  };
}

export class CameraRig {
  /**
   * @param camera PerspectiveCamera
   * @param keys [{ p, pos:[x,y,z], target:[x,y,z], fov?, roll?, hold?, m?: { pos, target, fov } }]
   */
  constructor(camera, keys, { parallax = [0.25, 0.15], parallaxTarget = 0.3, damping = 0, baseAspect = 16 / 9, maxFov = 78, fitPortrait = true, mobileShift = 0, fitAmount = 0.62 } = {}) {
    this.mobileShift = mobileShift;
    this.fitAmount = fitAmount;
    this.lastShift = null;
    this.camera = camera;
    this.parallax = parallax;
    this.parallaxTarget = parallaxTarget;
    this.damping = damping;
    this.baseAspect = baseAspect;
    this.maxFov = maxFov;
    this.fitPortrait = fitPortrait;
    this.offset = new THREE.Vector3();
    this.targetOffset = new THREE.Vector3();
    this.extraRoll = 0;
    this.shake = 0;
    this.pos = new THREE.Vector3();
    this.target = new THREE.Vector3();
    this.setKeys(keys);
  }

  setKeys(keys) {
    const pick = (k, f) => (isMobile && k.m && k.m[f] !== undefined ? k.m[f] : k[f]);
    const ks = keys.map((k) => ({
      t: k.p, hold: k.hold, tension: k.tension,
      pos: pick(k, 'pos'), target: pick(k, 'target'), fov: pick(k, 'fov') ?? 35, roll: k.roll ?? 0,
      shift: isMobile ? (k.m && k.m.shift !== undefined ? k.m.shift : this.mobileShift) : (k.shift ?? 0),
    }));
    this.posAt = makeSpline(ks.map((k) => ({ t: k.t, v: k.pos, hold: k.hold, tension: k.tension })));
    this.targetAt = makeSpline(ks.map((k) => ({ t: k.t, v: k.target, hold: k.hold, tension: k.tension })));
    this.fovAt = makeSpline(ks.map((k) => ({ t: k.t, v: [k.fov, k.roll, k.shift], hold: true })));
  }

  /** fov verticale che mantiene il campo orizzontale pensato per il 16:9 anche in verticale. */
  fit(fov) {
    const aspect = this.camera.aspect;
    if (!this.fitPortrait || aspect >= this.baseAspect) return fov;
    const hf = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(fov) / 2) * this.baseAspect);
    const vf = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(hf / 2) / aspect));
    // non si arriva mai al fov pieno in verticale: si cerca un compromesso con la distorsione
    return Math.min(this.maxFov, fov + (vf - fov) * this.fitAmount);
  }

  update(p, dt = 0.016, pointer = { sx: 0, sy: 0 }) {
    const P = this.posAt(p), T = this.targetAt(p), F = this.fovAt(p);
    const c = this.camera;
    this.pos.set(P[0], P[1], P[2]).add(this.offset);
    this.target.set(T[0], T[1], T[2]).add(this.targetOffset);
    fwd.subVectors(this.target, this.pos).normalize();
    right.crossVectors(fwd, THREE.Object3D.DEFAULT_UP).normalize();
    up.crossVectors(right, fwd).normalize();
    const px = pointer.sx * this.parallax[0], py = pointer.sy * this.parallax[1];
    tmpA.copy(this.pos).addScaledVector(right, px).addScaledVector(up, py);
    tmpB.copy(this.target).addScaledVector(right, px * this.parallaxTarget).addScaledVector(up, py * this.parallaxTarget);
    if (this.shake > 0) {
      const t = performance.now() * 0.001;
      tmpA.addScaledVector(up, Math.sin(t * 13.1) * this.shake * 0.02).addScaledVector(right, Math.sin(t * 9.7) * this.shake * 0.02);
    }
    c.position.copy(tmpA);
    // viste zenitali: l'alto dello schermo punta verso −z (niente rollio da lookAt degenere)
    const vert = THREE.MathUtils.smoothstep(Math.abs(fwd.y), 0.86, 0.985);
    c.up.set(0, 1 - vert, -vert).normalize();
    c.lookAt(tmpB);
    const roll = F[1] + this.extraRoll;
    if (roll) c.rotateZ(roll);
    // spostamento verticale dell'inquadratura (view offset): su mobile il soggetto sale sopra i testi
    const sh = Math.round(F[2] * 1000) / 1000;
    const W = window.innerWidth, H = window.innerHeight;
    const key = `${sh}:${W}:${H}`;
    if (key !== this.lastShift) {
      this.lastShift = key;
      if (sh) c.setViewOffset(W, H, 0, sh * H, W, H); else c.clearViewOffset();
    }
    const f = this.fit(F[0]);
    if (Math.abs(c.fov - f) > 0.01) { c.fov = f; c.updateProjectionMatrix(); }
  }
}
