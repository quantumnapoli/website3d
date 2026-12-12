// KINETICA — regia della camera.
// Le chiavi sono scritte nelle coordinate locali della sala in cui si trova la camera: posizione, punto guardato
// e, quando serve, il verticale. Il rig le porta nel mondo con la matrice della sala e interpola posizione,
// bersaglio e verticale con spline di Hermite sul progresso p. Il verticale interpolato è ciò che permette di
// attraversare sale ruotate di 90°: nei passaggi la camera ruota insieme all'architettura.
// Due regie: orizzontale e verticale (chiavi m; ox = decentramento orizzontale del quadro, solo in orizzontale). Si sceglie in base al formato corrente, quindi ruotare il
// telefono cambia inquadratura senza ricaricare.
import * as THREE from 'three';
import { makeSpline } from '../_shared/engine/vol3/index.js';

const A = new THREE.Vector3(), B = new THREE.Vector3(), U = new THREE.Vector3();
const fwd = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3();

export class GalleryRig {
  constructor(camera, layout, timeline, keys, { baseAspect = 16 / 9, fitAmount = 0.55, maxFov = 82 } = {}) {
    this.camera = camera;
    this.baseAspect = baseAspect; this.fitAmount = fitAmount; this.maxFov = maxFov;
    this.px = 0; this.py = 0;
    this.lastShift = '';
    this.sets = { wide: this.build(layout, timeline, keys, false), tall: this.build(layout, timeline, keys, true) };
    this.pos = new THREE.Vector3(); this.target = new THREE.Vector3(); this.up = new THREE.Vector3(0, 1, 0);
  }

  build(layout, timeline, keys, tall) {
    const ks = keys.map((k) => {
      const [beat, t] = k.at;
      const [s, e] = timeline.range(beat);
      const v = tall && k.m ? { ...k, ...k.m } : k;
      const room = layout.byId[v.room];
      const pos = new THREE.Vector3(...v.pos).applyMatrix4(room.matrix);
      const target = new THREE.Vector3(...v.target).applyMatrix4(room.matrix);
      let u;
      if (Array.isArray(v.up)) u = new THREE.Vector3(...v.up).applyQuaternion(room.quat);
      else if (typeof v.up === 'string') u = v.up.split('+').reduce((acc, id) => acc.add(layout.byId[id].up), new THREE.Vector3());
      else u = room.up.clone();
      u.normalize();
      return {
        t: s + (e - s) * t, hold: v.hold, tension: v.tension,
        pos: pos.toArray(), target: target.toArray(), up: u.toArray(),
        misc: [v.fov ?? 38, tall ? (v.shift ?? 0) : 0, v.par ?? 1, v.near ?? 0.1, tall ? 0 : (v.ox ?? 0)],
      };
    }).sort((a, b) => a.t - b.t);
    return {
      pos: makeSpline(ks.map((k) => ({ t: k.t, v: k.pos, hold: k.hold, tension: k.tension }))),
      target: makeSpline(ks.map((k) => ({ t: k.t, v: k.target, hold: k.hold, tension: k.tension }))),
      up: makeSpline(ks.map((k) => ({ t: k.t, v: k.up, hold: true }))),
      misc: makeSpline(ks.map((k) => ({ t: k.t, v: k.misc, hold: true }))),
    };
  }

  fit(fov) {
    const aspect = this.camera.aspect;
    if (aspect >= this.baseAspect) return fov;
    const hf = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(fov) / 2) * this.baseAspect);
    const vf = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(hf / 2) / aspect));
    return Math.min(this.maxFov, fov + (vf - fov) * this.fitAmount);
  }

  /** @param par  moltiplicatore della parallasse del puntatore (0 la spegne) */
  update(p, dt, pointer, par = 1) {
    const c = this.camera;
    const set = c.aspect < 0.9 ? this.sets.tall : this.sets.wide;
    const P = set.pos(p), T = set.target(p), Uv = set.up(p), M = set.misc(p);
    this.pos.set(P[0], P[1], P[2]); this.target.set(T[0], T[1], T[2]); this.up.set(Uv[0], Uv[1], Uv[2]).normalize();
    fwd.subVectors(this.target, this.pos).normalize();
    right.crossVectors(fwd, this.up).normalize();
    up.crossVectors(right, fwd).normalize();
    // parallasse: su schermi a tocco torna a zero quando il dito si alza (non resta un'inquadratura storta)
    const touch = pointer.type === 'touch' || pointer.type === 'pen';
    const tx = touch && !pointer.down ? 0 : pointer.sx, ty = touch && !pointer.down ? 0 : pointer.sy;
    const k = Math.min(1, dt * 4);
    this.px += (tx - this.px) * k; this.py += (ty - this.py) * k;
    const amt = M[2] * par;
    A.copy(this.pos).addScaledVector(right, this.px * 0.5 * amt).addScaledVector(up, this.py * 0.3 * amt);
    B.copy(this.target).addScaledVector(right, this.px * 0.12 * amt).addScaledVector(up, this.py * 0.08 * amt);
    c.position.copy(A);
    c.up.copy(up);
    c.lookAt(B);
    // decentramento dell'ottica, come in fotografia d'architettura: il soggetto si sposta nel quadro senza
    // ruotare la camera (le verticali restano verticali). ox orizzontale (solo formato largo), shift verticale.
    const sh = Math.round(M[1] * 1000) / 1000, ox = Math.round(M[4] * 1000) / 1000;
    const W = window.innerWidth, H = window.innerHeight;
    const key = `${sh}:${ox}:${W}:${H}`;
    if (key !== this.lastShift) {
      this.lastShift = key;
      if (sh || ox) c.setViewOffset(W, H, -ox * W, sh * H, W, H); else c.clearViewOffset();
    }
    const f = this.fit(M[0]);
    const near = M[3];
    if (Math.abs(c.fov - f) > 0.01 || Math.abs(c.near - near) > 0.001) { c.fov = f; c.near = near; c.updateProjectionMatrix(); }
    c.updateMatrixWorld();
  }
}

const _n = new THREE.Vector3(), _q = new THREE.Vector3(), _d = new THREE.Vector3(), _t = new THREE.Vector3(), _u = new THREE.Vector3();
/**
 * Camera specchiata rispetto a un piano (riflesso planare): si riflettono posizione, punto guardato e alto.
 * La camera virtuale resta destrorsa, quindi la sua immagine risulta ribaltata in orizzontale rispetto a quella
 * della camera vera: chi la campiona usa (1 − u, v) alle stesse coordinate di schermo.
 */
export function reflectCamera(camera, plane, out) {
  _n.copy(plane.normal);
  _q.setFromMatrixPosition(camera.matrixWorld);
  _d.set(0, 0, -1).transformDirection(camera.matrixWorld);
  _u.set(0, 1, 0).transformDirection(camera.matrixWorld);
  _t.copy(_q).add(_d);
  const refl = (v) => v.addScaledVector(_n, -2 * plane.distanceToPoint(v));
  refl(_q); refl(_t);
  _u.addScaledVector(_n, -2 * _u.dot(_n));
  out.position.copy(_q); out.up.copy(_u); out.lookAt(_t);
  // stessa proiezione della camera vera, ma l'immagine è ribaltata in orizzontale: anche il decentramento
  // orizzontale dell'ottica (ox) cambia segno, altrimenti il riflesso scivola di lato rispetto alla scena
  out.projectionMatrix.copy(camera.projectionMatrix);
  out.projectionMatrix.elements[8] *= -1;
  out.projectionMatrixInverse.copy(out.projectionMatrix).invert();
  out.updateMatrixWorld(true);
  return out;
}
