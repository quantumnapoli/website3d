// Sistemi interattivi: puntatore con inerzia (particelle magnetiche, parallasse, materiali),
// architettura interattiva del capitolo 04 (hover, tap, tastiera) e CTA tridimensionale.
// Ogni effetto solo-mouse ha una variante touch: il dito sposta il campo e la prospettiva, il tap seleziona.
import * as THREE from 'three';
import { BU } from './shaders/build.js';
import { PU } from './particles.js';
import { clamp, bell } from './util.js';

export const HOTSPOT_WINDOW = [0.494, 0.54];

export function createInteraction({ camera, profile, tower }) {
  const P = { x: 0, y: 0, fx: 0, fy: 0, sx: 0, sy: 0, force: 0, speed: 0, strength: 0, last: -10, touch: false, inside: false };
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const ray = new THREE.Ray();
  const sphere = new THREE.Sphere();
  const hitV = new THREE.Vector3();
  let hover = 0, picked = 0, focused = 0, ctaHover = 0, ctaAmt = 0, hlAmt = 0, hlGroup = 0;
  let prevX = 0, prevY = 0, now = 0;
  const listeners = [];
  const on = (el, ev, fn, opt) => { el.addEventListener(ev, fn, opt); listeners.push(() => el.removeEventListener(ev, fn, opt)); };

  const setFromClient = (cx, cy, touch) => {
    P.x = (cx / window.innerWidth) * 2 - 1;
    P.y = -(cy / window.innerHeight) * 2 + 1;
    P.last = now;
    P.touch = touch;
    P.inside = true;
  };
  on(window, 'pointermove', (e) => setFromClient(e.clientX, e.clientY, e.pointerType === 'touch'), { passive: true });
  on(window, 'pointerdown', (e) => setFromClient(e.clientX, e.clientY, e.pointerType === 'touch'), { passive: true });
  // variante touch: il dito che scorre la pagina sposta comunque il campo di particelle
  on(window, 'touchmove', (e) => { const t = e.touches[0]; if (t) setFromClient(t.clientX, t.clientY, true); }, { passive: true });
  on(document.documentElement, 'pointerleave', () => { P.inside = false; });

  // ---------- architettura interattiva (cap. 04) ----------
  const buttons = [...document.querySelectorAll('.hotspot')];
  const setPressed = () => buttons.forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.group) === picked)));
  buttons.forEach((b) => {
    const g = Number(b.dataset.group);
    on(b, 'mouseenter', () => { hover = g; });
    on(b, 'mouseleave', () => { if (hover === g) hover = 0; });
    on(b, 'focus', () => { focused = g; });
    on(b, 'blur', () => { if (focused === g) focused = 0; });
    on(b, 'click', () => { picked = picked === g ? 0 : g; setPressed(); });
  });
  // tap nel vuoto: deseleziona
  on(window, 'pointerup', (e) => {
    if (e.pointerType !== 'touch' || !picked) return;
    if (!e.target.closest || !e.target.closest('.hotspot')) { picked = hover3d(e.clientX, e.clientY) || 0; setPressed(); }
  });

  function hover3d(cx, cy) {
    ndc.set((cx / window.innerWidth) * 2 - 1, -(cy / window.innerHeight) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    let best = 0, bestD = Infinity;
    for (const g of [1, 2, 3, 4]) {
      const a = tower.anchors[g] && tower.anchors[g][0];
      if (!a) continue;
      sphere.center.set(a[0], a[1], a[2]);
      sphere.radius = g === 3 ? 5 : 4.2;
      const hit = raycaster.ray.intersectSphere(sphere, hitV);
      if (hit) { const d = hit.distanceTo(camera.position); if (d < bestD) { bestD = d; best = g; } }
    }
    return best;
  }

  // ---------- CTA 3D ----------
  const cta = document.querySelector('.cta');
  const face = cta && cta.querySelector('.cta__face');
  const plate = cta && cta.querySelector('.cta__plate');
  let tilt = { rx: 0, ry: 0, z: 0 }, tiltT = { rx: 0, ry: 0, z: 0 };
  if (cta) {
    const move = (e) => {
      const r = cta.getBoundingClientRect();
      const u = clamp((e.clientX - r.left) / r.width) - 0.5, v = clamp((e.clientY - r.top) / r.height) - 0.5;
      tiltT = { rx: -v * 26, ry: u * 30, z: 22 };
      ctaHover = 1;
    };
    on(cta, 'pointermove', move);
    on(cta, 'pointerenter', move);
    on(cta, 'pointerdown', (e) => { move(e); tiltT.z = -6; });
    on(cta, 'pointerleave', () => { tiltT = { rx: 0, ry: 0, z: 0 }; ctaHover = 0; });
    on(cta, 'focus', () => { tiltT = { rx: -6, ry: 10, z: 16 }; ctaHover = 1; });
    on(cta, 'blur', () => { tiltT = { rx: 0, ry: 0, z: 0 }; ctaHover = 0; });
  }

  let hoverMesh = 0;
  function update(dt, p, t) {
    now = t;
    // inerzia del puntatore: parallasse (lenta) e campo di particelle (più reattivo)
    const idle = t - P.last;
    if (P.touch && idle > 1.6) { P.x *= Math.exp(-dt * 1.5); P.y *= Math.exp(-dt * 1.5); }
    const kS = 1 - Math.exp(-dt * 3.2), kF = 1 - Math.exp(-dt * 7);
    P.sx += (P.x - P.sx) * kS; P.sy += (P.y - P.sy) * kS;
    const nfx = P.fx + (P.x - P.fx) * kF, nfy = P.fy + (P.y - P.fy) * kF;
    const sp = Math.hypot(nfx - prevX, nfy - prevY) / Math.max(dt, 1e-3);
    prevX = nfx; prevY = nfy; P.fx = nfx; P.fy = nfy;
    P.speed += (sp - P.speed) * (1 - Math.exp(-dt * 6));
    const target = P.inside && idle < 2.5 ? clamp(0.28 + P.speed * 0.55, 0, 1.2) : 0;
    // attacco rapido, ritorno graduale: le particelle tornano lentamente al loro posto
    P.force += (target - P.force) * (1 - Math.exp(-dt * (target > P.force ? 8 : 1.6)));
    P.strength = clamp(P.force);

    PU.uPointer.value.set(P.fx, P.fy);
    PU.uAspect.value = window.innerWidth / window.innerHeight;
    const chap = p < 0.12 ? 1.3 : p > 0.55 && p < 0.66 ? 1.1 : p > 0.9 ? 1.25 : 0.8;
    PU.uForce.value = P.force * chap * (profile.reduced ? 0 : 1);

    ndc.set(P.fx, P.fy);
    raycaster.setFromCamera(ndc, camera);
    ray.copy(raycaster.ray);

    // hotspot: hover 3D (desktop), tap (touch), tastiera
    const live = p > HOTSPOT_WINDOW[0] && p < HOTSPOT_WINDOW[1];
    hoverMesh = live && !P.touch && P.inside ? hover3d(((P.x + 1) / 2) * window.innerWidth, ((1 - P.y) / 2) * window.innerHeight) : 0;
    const active = live ? (hover || focused || hoverMesh || picked) : 0;
    if (active) hlGroup = active;
    hlAmt += ((active ? 1 : 0) - hlAmt) * (1 - Math.exp(-dt * 7));
    BU.uHL.value = hlGroup;
    BU.uHLAmt.value = hlAmt * bell(p, HOTSPOT_WINDOW[0] - 0.01, HOTSPOT_WINDOW[1] + 0.01, 0.008);
    document.documentElement.classList.toggle('is-hotspot', !!hoverMesh);

    // CTA: deformazione controllata (inclinazione + strati sfalsati in profondità) e particelle del simbolo
    if (cta) {
      const k = 1 - Math.exp(-dt * 9);
      tilt.rx += (tiltT.rx - tilt.rx) * k; tilt.ry += (tiltT.ry - tilt.ry) * k; tilt.z += (tiltT.z - tilt.z) * k;
      if (Math.abs(tilt.rx) + Math.abs(tilt.ry) + Math.abs(tilt.z) > 0.01 || ctaAmt > 0.001) {
        cta.style.transform = `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`;
        face.style.transform = `translateZ(${tilt.z.toFixed(2)}px) skewX(${(-tilt.ry * 0.12).toFixed(2)}deg)`;
        plate.style.transform = `translateZ(${(-14 - tilt.z * 0.6).toFixed(2)}px) translate(${(-tilt.ry * 0.35).toFixed(2)}px, ${(tilt.rx * 0.35).toFixed(2)}px)`;
      }
      ctaAmt += (ctaHover - ctaAmt) * (1 - Math.exp(-dt * 4));
      PU.uCTA.value = ctaAmt;
    }
  }

  return {
    pointer: P,
    get ray() { return ray; },
    get activeGroup() { return BU.uHLAmt.value > 0.05 ? hlGroup : 0; },
    labPointer: { get ray() { return ray; }, get strength() { return P.strength; } },
    update,
    dispose: () => listeners.forEach((f) => f()),
  };
}
