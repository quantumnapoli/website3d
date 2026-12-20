// Controlli camera dell'esploratore.
// - modalità "orbit": vista d'insieme, trascina per ruotare attorno al campo, rotella/pizzico per avvicinarsi;
// - modalità "seat": prima persona dal posto, trascina per guardarsi intorno, rotella/pizzico per lo zoom ottico (fov).
// Gli eventi arrivano da un livello HTML (#hit) sopra il canvas, così lo scroll della pagina resta separato.
import * as THREE from 'three';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function createControls(camera, el, { onTap, onHover } = {}) {
  const state = {
    mode: 'orbit',
    enabled: false,
    // orbit
    target: new THREE.Vector3(0, 0, 0),
    theta: 0.7, phi: 0.95, radius: 300,
    goal: { theta: 0.7, phi: 0.95, radius: 300 },
    // seat
    eye: new THREE.Vector3(),
    yaw: 0, pitch: 0, goalYaw: 0, goalPitch: 0,
    fov: 60, goalFov: 60,
    yawLimit: Math.PI * 0.75,
  };

  const pointers = new Map();
  let downAt = null, moved = 0, pinch0 = 0, lastTap = 0;

  function onDown(e) {
    if (!state.enabled) return;
    try { el.setPointerCapture?.(e.pointerId); } catch { /* puntatore già rilasciato */ }
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) { downAt = { x: e.clientX, y: e.clientY, t: performance.now() }; moved = 0; }
    if (pointers.size === 2) pinch0 = pinchDist();
  }
  function pinchDist() {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  function onMove(e) {
    if (!state.enabled) return;
    const p = pointers.get(e.pointerId);
    if (!p) { onHover && e.pointerType === 'mouse' && onHover(e.clientX, e.clientY); return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    moved += Math.abs(dx) + Math.abs(dy);
    if (pointers.size === 2) {
      const d = pinchDist();
      if (pinch0 > 0) zoomBy(pinch0 / d);
      pinch0 = d;
      return;
    }
    const h = el.clientHeight || window.innerHeight;
    if (state.mode === 'orbit') {
      state.goal.theta -= dx / h * 3.2;
      state.goal.phi = clamp(state.goal.phi - dy / h * 2.4, 0.12, 1.42);
    } else {
      // sensibilità proporzionale al fov: con lo zoom il movimento resta "sotto il dito"
      const k = (state.fov / 60) * 2.2;
      state.goalYaw = clamp(state.goalYaw + dx / h * k, -state.yawLimit, state.yawLimit);
      state.goalPitch = clamp(state.goalPitch + dy / h * k, -0.9, 0.6);
    }
  }
  function onUp(e) {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    if (pointers.size === 0 && downAt && moved < 8 && performance.now() - downAt.t < 450) {
      const now = performance.now();
      onTap && onTap(e.clientX, e.clientY, now - lastTap < 320);
      lastTap = now;
    }
    if (pointers.size < 2) pinch0 = 0;
    if (pointers.size === 0) downAt = null;
  }
  function zoomBy(f) {
    if (state.mode === 'orbit') state.goal.radius = clamp(state.goal.radius * f, 70, 1000);
    else state.goalFov = clamp(state.goalFov * f, 14, 90);
  }
  function onWheel(e) {
    if (!state.enabled) return;
    e.preventDefault();
    zoomBy(Math.exp(e.deltaY * 0.0012));
  }
  function onKey(e) {
    if (!state.enabled || e.target.closest('select, input, textarea')) return;
    const step = 0.08;
    const map = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (map[e.key]) {
      const [a, b] = map[e.key];
      if (state.mode === 'orbit') { state.goal.theta -= a * 2; state.goal.phi = clamp(state.goal.phi + b, 0.12, 1.42); }
      else { state.goalYaw = clamp(state.goalYaw + a, -state.yawLimit, state.yawLimit); state.goalPitch = clamp(state.goalPitch + b, -0.9, 0.6); }
    } else if (e.key === '+' || e.key === '=') zoomBy(0.85);
    else if (e.key === '-') zoomBy(1.18);
    else return;
    e.preventDefault();
  }

  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onUp);
  el.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('keydown', onKey);

  const tmp = new THREE.Vector3();
  const baseDir = new THREE.Vector3();

  /** Posizione orbit corrente (senza applicarla), utile per le transizioni. */
  function orbitPosition(o = state, out = new THREE.Vector3()) {
    const sp = Math.sin(o.phi);
    return out.set(
      state.target.x + o.radius * sp * Math.cos(o.theta),
      state.target.y + o.radius * Math.cos(o.phi),
      state.target.z + o.radius * sp * Math.sin(o.theta),
    );
  }

  /** Direzione di sguardo dal posto (yaw/pitch relativi alla direzione verso il campo). */
  function seatDir(yaw, pitch, out = new THREE.Vector3()) {
    const base = Math.atan2(baseDir.z, baseDir.x);
    const basePitch = Math.asin(clamp(baseDir.y, -1, 1));
    const a = base + yaw, p = basePitch - pitch;
    return out.set(Math.cos(a) * Math.cos(p), Math.sin(p), Math.sin(a) * Math.cos(p));
  }

  function setSeat(eye, lookAt, fov = 60) {
    state.mode = 'seat';
    state.eye.copy(eye);
    baseDir.copy(lookAt).sub(eye).normalize();
    state.yaw = state.goalYaw = 0;
    state.pitch = state.goalPitch = 0;
    state.goalFov = fov;
    state.fov = camera.fov; // si parte dal fov reale: niente salto dopo rigori, volo o presentazione
  }

  function setOrbit() {
    state.mode = 'orbit';
    state.goalFov = 45;
    state.fov = camera.fov;
  }

  function update(dt) {
    const k = 1 - Math.exp(-dt * 9);
    state.fov += (state.goalFov - state.fov) * k;
    if (Math.abs(camera.fov - state.fov) > 0.01) { camera.fov = state.fov; camera.updateProjectionMatrix(); }
    if (state.mode === 'orbit') {
      state.theta += (state.goal.theta - state.theta) * k;
      state.phi += (state.goal.phi - state.phi) * k;
      state.radius += (state.goal.radius - state.radius) * k;
      orbitPosition(state, camera.position);
      camera.lookAt(state.target);
    } else {
      state.yaw += (state.goalYaw - state.yaw) * k;
      state.pitch += (state.goalPitch - state.pitch) * k;
      camera.position.copy(state.eye);
      camera.lookAt(tmp.copy(state.eye).add(seatDir(state.yaw, state.pitch)));
    }
  }

  return { state, update, setSeat, setOrbit, orbitPosition, seatDir, zoomBy };
}
