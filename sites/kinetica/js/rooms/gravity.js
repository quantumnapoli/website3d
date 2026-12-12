// Installazione 02 — Gravity. Centinaia di corpi sospesi in un campo gravitazionale simulato.
// Fisica scritta a mano, sulla CPU: tre attrattori in orbita più il puntatore, gravità ammorbidita
// (niente singolarità quando un corpo sfiora un attrattore), smorzamento, contenimento elastico.
// Integrazione a passo fisso (1/60 s) con accumulatore: il risultato non dipende dal frame rate.
// Un clic, un tocco o il pulsante "Inverti il campo" cambiano segno alla gravità: gli attrattori respingono.
import * as THREE from 'three';
import { quality, rng } from '../../_shared/engine/vol3/index.js';
import { C } from '../config.js';
import { barGeometry, steelMaterial } from '../sculpture.js';

export const GRAVITY_COUNT = quality.pick(420, 300, 170);

const H = 1 / 60;          // passo della simulazione
const SOFT = 0.55;         // raggio di ammorbidimento
const R_SOFT = 4.7;        // oltre questo raggio una molla riporta i corpi verso il centro
const CENTER = new THREE.Vector3(0, 6, 0);

const _ray = new THREE.Ray(), _ndc = new THREE.Vector3(), _pl = new THREE.Plane(), _hit = new THREE.Vector3(), _n = new THREE.Vector3(), _w = new THREE.Vector3();

export function createGravity(ctx, room) {
  const { stage, gsap } = ctx;
  const N = GRAVITY_COUNT;
  const group = new THREE.Group();
  const rand = rng(20260212);

  // ——— stato ———
  const pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), size = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    // guscio sferico con una velocità tangenziale: all'inizio la nuvola ruota, poi il campo la scompone
    const y = rand() * 2 - 1, a = rand() * Math.PI * 2, r = Math.sqrt(1 - y * y), rad = 2.2 + rand() * 2.2;
    pos[i * 3] = Math.cos(a) * r * rad; pos[i * 3 + 1] = y * rad; pos[i * 3 + 2] = Math.sin(a) * r * rad;
    vel[i * 3] = -Math.sin(a) * 1.1; vel[i * 3 + 1] = (rand() - 0.5) * 0.5; vel[i * 3 + 2] = Math.cos(a) * 1.1;
    size[i] = 0.7 + rand() * 0.75;
  }
  // attrattori: [massa, raggio dell'orbita, velocità angolare, fase, inclinazione]
  const ATT = [
    { m: 30, r: 2.5, w: 0.42, ph: 0, tilt: 0.3 },
    { m: 20, r: 3.3, w: -0.3, ph: 2.1, tilt: -0.9 },
    { m: 14, r: 1.6, w: 0.75, ph: 4.2, tilt: 1.4 },
    { m: 0, r: 0, w: 0, ph: 0, tilt: 0 }, // il puntatore
  ];
  const att = new Float32Array(ATT.length * 3);
  const field = { v: 1, target: 1 };
  let simTime = 0, acc = 0, pointerMass = 0;
  const debug = { count: N, field: 1, target: 1, inversions: 0, pointer: 0, energy: 0, radius: 0, steps: 0 };

  // ——— corpi ———
  const geo = barGeometry();
  const mat = steelMaterial({ key: 'kinetica-gravity', roughness: 0.08 });
  const mesh = new THREE.InstancedMesh(geo, mat, N);
  mesh.frustumCulled = false;
  mesh.layers.enable(1);
  mesh.position.copy(CENTER);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(mesh);

  // ——— attrattori visibili: sfere di grafite, il puntatore è un anello sottile ———
  const sGeo = new THREE.SphereGeometry(1, 32, 20);
  const sMat = new THREE.MeshStandardMaterial({ color: new THREE.Color().setRGB(0.02, 0.021, 0.024), metalness: 0.2, roughness: 0.32 });
  const spheres = ATT.slice(0, 3).map((a) => {
    const s = new THREE.Mesh(sGeo, sMat);
    s.scale.setScalar(0.16 + Math.cbrt(a.m) * 0.085);
    s.layers.enable(1);
    group.add(s);
    return s;
  });
  const ringGeo = new THREE.TorusGeometry(0.42, 0.012, 8, 64);
  const ringMat = new THREE.MeshBasicMaterial({ color: C.graphite.clone(), transparent: true, opacity: 0 });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  group.add(ring);

  function attractors(t, spread) {
    for (let k = 0; k < 3; k++) {
      const a = ATT[k], ang = a.ph + t * a.w, r = a.r * spread;
      const x = Math.cos(ang) * r, z = Math.sin(ang) * r;
      att[k * 3] = x; att[k * 3 + 1] = z * Math.sin(a.tilt); att[k * 3 + 2] = z * Math.cos(a.tilt);
    }
  }

  function step(sign) {
    let e = 0, rsum = 0;
    for (let i = 0; i < N; i++) {
      const i3 = i * 3;
      const x = pos[i3], y = pos[i3 + 1], z = pos[i3 + 2];
      let ax = 0, ay = 0, az = 0;
      for (let k = 0; k < 4; k++) {
        const m = ATT[k].m;
        if (m === 0) continue;
        const dx = att[k * 3] - x, dy = att[k * 3 + 1] - y, dz = att[k * 3 + 2] - z;
        const d2 = dx * dx + dy * dy + dz * dz + SOFT * SOFT;
        const f = sign * m / (d2 * Math.sqrt(d2));
        ax += dx * f; ay += dy * f; az += dz * f;
      }
      // contenimento: una molla morbida oltre R_SOFT (con il campo repulsivo i corpi formano un guscio)
      const r = Math.sqrt(x * x + y * y + z * z);
      if (r > R_SOFT) { const k = -7 * (r - R_SOFT) / r; ax += x * k; ay += y * k; az += z * k; }
      let vx = vel[i3] + ax * H, vy = vel[i3 + 1] + ay * H, vz = vel[i3 + 2] + az * H;
      const damp = 1 - 0.28 * H;
      vx *= damp; vy *= damp; vz *= damp;
      const v2 = vx * vx + vy * vy + vz * vz;
      if (v2 > 64) { const s = 8 / Math.sqrt(v2); vx *= s; vy *= s; vz *= s; }
      vel[i3] = vx; vel[i3 + 1] = vy; vel[i3 + 2] = vz;
      pos[i3] = x + vx * H; pos[i3 + 1] = y + vy * H; pos[i3 + 2] = z + vz * H;
      e += v2; rsum += r;
    }
    debug.energy = e / N; debug.radius = rsum / N;
  }

  // matrici delle istanze: la barra si allinea alla velocità e si allunga con essa
  const M = mesh.instanceMatrix.array;
  function write() {
    for (let i = 0; i < N; i++) {
      const i3 = i * 3, o = i * 16;
      let dx = vel[i3], dy = vel[i3 + 1], dz = vel[i3 + 2];
      const sp = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-5;
      dx /= sp; dy /= sp; dz /= sp;
      // base ortonormale attorno alla direzione del moto
      let ux = 0, uy = 1, uz = 0;
      if (Math.abs(dy) > 0.95) { ux = 1; uy = 0; }
      let bx = dy * uz - dz * uy, by = dz * ux - dx * uz, bz = dx * uy - dy * ux;
      const bl = Math.sqrt(bx * bx + by * by + bz * bz) || 1;
      bx /= bl; by /= bl; bz /= bl;
      const nx = dy * bz - dz * by, ny = dz * bx - dx * bz, nz = dx * by - dy * bx;
      const s = size[i], len = (0.2 + Math.min(sp, 6) * 0.075) * s, wd = 0.085 * s, th = 0.03 * s;
      M[o] = dx * len; M[o + 1] = dy * len; M[o + 2] = dz * len; M[o + 3] = 0;
      M[o + 4] = bx * wd; M[o + 5] = by * wd; M[o + 6] = bz * wd; M[o + 7] = 0;
      M[o + 8] = nx * th; M[o + 9] = ny * th; M[o + 10] = nz * th; M[o + 11] = 0;
      M[o + 12] = pos[i3]; M[o + 13] = pos[i3 + 1]; M[o + 14] = pos[i3 + 2]; M[o + 15] = 1;
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  // ——— inversione del campo ———
  const stateEl = document.querySelector('[data-field-state]');
  const btn = document.querySelector('[data-invert]');
  let current = false;
  function invert() {
    field.target = -field.target;
    debug.target = field.target; debug.inversions++;
    gsap.to(field, { v: field.target, duration: 0.9, ease: 'power2.inOut', overwrite: true });
    if (stateEl) stateEl.textContent = field.target > 0 ? 'Attrattivo' : 'Repulsivo';
    if (btn) { btn.setAttribute('aria-pressed', String(field.target < 0)); btn.textContent = field.target > 0 ? 'Inverti il campo' : 'Ripristina il campo'; }
  }
  // la sala può essere ricreata dopo un rilascio: l'interfaccia riparte dal campo attrattivo
  if (stateEl) stateEl.textContent = 'Attrattivo';
  if (btn) { btn.setAttribute('aria-pressed', 'false'); btn.textContent = 'Inverti il campo'; }
  const onBtn = () => invert();
  // clic o tocco sulla scena (non sull'interfaccia, non alla fine di un trascinamento)
  let downX = 0, downY = 0;
  const onDown = (e) => { downX = e.clientX; downY = e.clientY; };
  const onClick = (e) => {
    if (!current) return;
    if (e.target.closest && e.target.closest('button, a, input, label, select, .plan, .panel, .mast')) return;
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 10) return;
    invert();
  };
  if (btn) btn.addEventListener('click', onBtn);
  window.addEventListener('pointerdown', onDown, { passive: true });
  window.addEventListener('click', onClick);

  attractors(0, 1);
  write();

  return {
    group, debug,
    shadow: { center: [0, 0], size: 17, strength: 0.36 },
    invert,
    update(local, t, dt, pointer, isCurrent) {
      current = isCurrent && local > 0.06 && local < 0.92;
      const m = stage.motion;
      // il puntatore è il quarto attrattore: il suo punto sul piano che passa per il centro e guarda la camera
      const active = current && pointer.inside && (pointer.type === 'mouse' || pointer.down) && performance.now() - pointer.moved < 5000;
      if (active) {
        _ndc.set(pointer.sx, pointer.sy, 0.5).unproject(stage.camera);
        _ray.origin.copy(stage.camera.position);
        _ray.direction.copy(_ndc).sub(stage.camera.position).normalize();
        mesh.getWorldPosition(_w);
        stage.camera.getWorldDirection(_n);
        _pl.setFromNormalAndCoplanarPoint(_n, _w);
        if (_ray.intersectPlane(_pl, _hit)) {
          mesh.worldToLocal(_hit);
          if (_hit.length() > 5.5) _hit.setLength(5.5);
          att[9] += (_hit.x - att[9]) * Math.min(1, dt * 8);
          att[10] += (_hit.y - att[10]) * Math.min(1, dt * 8);
          att[11] += (_hit.z - att[11]) * Math.min(1, dt * 8);
        }
      }
      pointerMass += ((active ? 26 : 0) - pointerMass) * Math.min(1, dt * 3);
      ATT[3].m = pointerMass < 0.05 ? 0 : pointerMass;
      debug.pointer = ATT[3].m; debug.field = field.v;

      // passo fisso: al massimo quattro passi per fotogramma (dopo una pausa non si recupera il tempo perso)
      acc = Math.min(acc + dt * m, H * 4);
      const spread = 0.55 + 0.45 * Math.min(1, local * 2.2);
      let steps = 0;
      while (acc >= H) {
        simTime += H;
        attractors(simTime, spread);
        step(field.v);
        acc -= H; steps++;
      }
      debug.steps = steps;
      if (steps) write();

      for (let k = 0; k < 3; k++) spheres[k].position.set(CENTER.x + att[k * 3], CENTER.y + att[k * 3 + 1], CENTER.z + att[k * 3 + 2]);
      ring.position.set(CENTER.x + att[9], CENTER.y + att[10], CENTER.z + att[11]);
      ring.quaternion.copy(stage.camera.quaternion);
      // l'anello è figlio di una sala ruotata: riporta l'orientamento della camera nel riferimento della sala
      ring.quaternion.premultiply(_q.copy(room.quat).invert());
      ringMat.opacity = Math.min(1, pointerMass / 26) * 0.9;
      ring.scale.setScalar(1 + 0.25 * Math.sin(t * 2.2) * (field.v < 0 ? 1 : 0.4));
      ring.visible = ringMat.opacity > 0.01;
    },
    dispose() {
      if (btn) btn.removeEventListener('click', onBtn);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('click', onClick);
      gsap.killTweensOf(field);
      geo.dispose(); mat.dispose(); sGeo.dispose(); sMat.dispose(); ringGeo.dispose(); ringMat.dispose(); mesh.dispose();
    },
  };
}

const _q = new THREE.Quaternion();
