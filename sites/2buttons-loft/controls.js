// Controlli della camera liberi, sul modello di CameraControls (drei) usato nell'esempio pmndrs del committente:
// trascinare ruota attorno al punto guardato, rotella e pinch avvicinano verso il cursore, tasto destro / due dita
// spostano, doppio clic porta in quel punto, WASD cammina. In modalità "walk" la camera sta ad altezza d'occhi
// dentro il loft e trascinare guarda attorno. Tutto è smorzato: gli obiettivi cambiano subito, la camera li insegue.
import * as THREE from 'three';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

export function createRig({ bounds, minR = 0.04, maxR = 40, eye = 1.6 }) {
  const goal = { target: new THREE.Vector3(), r: 10, theta: 0, phi: 1, fov: 35 };
  const cur = { target: new THREE.Vector3(), r: 10, theta: 0, phi: 1, fov: 35 };
  const st = { walk: false, eye, k: 9, maxR };
  const sph = new THREE.Spherical();
  const v = new THREE.Vector3(), fwd = new THREE.Vector3(), right = new THREE.Vector3();

  const phiMax = () => (st.walk ? Math.PI * 0.86 : Math.PI / 2.02); // dall'alto non si va sotto il pavimento
  const phiMin = () => (st.walk ? Math.PI * 0.14 : 0.08);
  function clampGoal() {
    goal.phi = clamp(goal.phi, phiMin(), phiMax());
    goal.r = clamp(goal.r, st.walk ? 0.02 : minR * 10, st.maxR);
    const b = bounds, m = st.walk ? 0.4 : 0; // camminando si resta a distanza dai muri
    goal.target.x = clamp(goal.target.x, b.minX + m, b.maxX - m);
    goal.target.z = clamp(goal.target.z, b.minZ + m, b.maxZ - m);
    goal.target.y = st.walk ? st.eye : clamp(goal.target.y, 0, b.maxY);
    // da fuori il loft si guarda solo dal lato aperto: dietro le pareti si vedrebbe solo il loro retro.
    // Da vicino (dentro la stanza) il giro è completo: le pareti fanno da collider
    if (!st.walk) {
      const s = clamp((goal.r - 5) / 5, 0, 1), lim = Math.PI - (Math.PI - b.thetaMax) * s * s * (3 - 2 * s);
      const base = Math.round(goal.theta / TAU) * TAU;
      goal.theta = base + clamp(goal.theta - base, -lim, lim);
    }
  }

  // posa da (posizione, punto guardato)
  function setPose(pos, look, fov, instant = false) {
    v.subVectors(pos, look);
    sph.setFromVector3(v);
    goal.target.copy(look);
    goal.r = sph.radius;
    // l'azimut più vicino a quello attuale, per non fare il giro lungo
    let th = sph.theta;
    while (th - cur.theta > Math.PI) th -= TAU;
    while (th - cur.theta < -Math.PI) th += TAU;
    goal.theta = th; goal.phi = sph.phi;
    if (fov) goal.fov = fov;
    if (instant) sync();
  }
  function sync() { cur.target.copy(goal.target); cur.r = goal.r; cur.theta = goal.theta; cur.phi = goal.phi; cur.fov = goal.fov; rEff = null; }

  function orbit(dx, dy) { // dx, dy in radianti
    goal.theta -= dx; goal.phi -= dy; clampGoal();
  }
  // avvicina (f < 1) o allontana; se c'è un punto sotto il cursore il centro si sposta verso di lui
  function dolly(f, toward) {
    if (st.walk) { walk((1 - f) * 6, 0); return; }
    const r0 = goal.r;
    goal.r = clamp(goal.r * f, minR * 10, st.maxR);
    if (toward && f < 1) {
      const k = 1 - goal.r / r0;
      goal.target.lerp(toward, clamp(k, 0, 1));
    }
    clampGoal();
  }
  // sposta il centro sul piano del pavimento, in unità di schermo
  function pan(dx, dy) {
    const s = st.walk ? 1 : goal.r * 0.0016;
    fwd.set(-Math.sin(goal.theta), 0, -Math.cos(goal.theta));
    right.set(Math.cos(goal.theta), 0, -Math.sin(goal.theta));
    goal.target.addScaledVector(right, -dx * s).addScaledVector(fwd, dy * s * (st.walk ? 1 : 1.2));
    clampGoal();
  }
  // cammina: avanti / di lato, in metri
  function walk(f, s) {
    fwd.set(-Math.sin(goal.theta), 0, -Math.cos(goal.theta));
    right.set(Math.cos(goal.theta), 0, -Math.sin(goal.theta));
    goal.target.addScaledVector(fwd, f).addScaledVector(right, s);
    clampGoal();
  }
  // vai in un punto (doppio clic): da fuori ci si avvicina, in walk ci si sposta lì
  function goTo(p) {
    if (st.walk) { goal.target.set(p.x, st.eye, p.z); clampGoal(); return; }
    goal.target.copy(p);
    goal.r = clamp(goal.r * 0.45, 1.6, 4.5);
    goal.phi = Math.min(goal.phi, 1.2);
    clampGoal();
  }
  function setWalk(on, { from } = {}) {
    st.walk = on;
    if (on) {
      const t = from || cur.target;
      goal.target.set(t.x, st.eye, t.z);
      goal.r = 0.02; goal.phi = Math.PI / 2 - 0.08; goal.fov = 62;
    }
    clampGoal();
  }

  function update(dt) {
    const k = st.k;
    cur.target.x = damp(cur.target.x, goal.target.x, k, dt);
    cur.target.y = damp(cur.target.y, goal.target.y, k, dt);
    cur.target.z = damp(cur.target.z, goal.target.z, k, dt);
    cur.r = Math.exp(damp(Math.log(cur.r), Math.log(goal.r), k, dt));
    cur.theta = damp(cur.theta, goal.theta, k * 1.2, dt);
    cur.phi = damp(cur.phi, goal.phi, k * 1.2, dt);
    cur.fov = damp(cur.fov, goal.fov, k * 0.6, dt);
  }
  // posizione della camera. Come i colliders di CameraControls: se tra il punto guardato e la camera c'è
  // una parete (sotto il suo bordo alto), la camera si avvicina lungo la stessa linea invece di attraversarla
  let rEff = null;
  const dir = new THREE.Vector3();
  function wallHit(t0, d) { // frazione del segmento target→camera prima della prima parete, 1 se libero
    const b = bounds;
    let best = 1;
    const test = (axis, plane, side) => {
      const dv = d[axis];
      if (dv === 0 || (side < 0 ? dv > 0 : dv < 0)) return;
      const k = (plane - t0[axis]) / dv;
      if (k <= 0 || k >= best) return;
      const y = t0.y + d.y * k, x = t0.x + d.x * k, z = t0.z + d.z * k;
      if (y > b.wallTop) return;
      if (axis === 'x' && z > b.sideEndZ) return; // davanti la stanza è aperta
      if (axis === 'z' && (x < b.wallXL - 0.3 || x > b.wallXR + 0.3)) return;
      best = k;
    };
    test('x', b.wallXL, -1); test('x', b.wallXR, 1); test('z', -b.wallZ, -1);
    return best;
  }
  function apply(outPos, outLook, dt = 1 / 60) {
    sph.set(cur.r, cur.phi, cur.theta);
    dir.setFromSpherical(sph);
    const k = wallHit(cur.target, dir);
    const allowed = Math.max(0.02, cur.r * k * (k < 1 ? 0.96 : 1));
    if (rEff === null) rEff = allowed;
    rEff = allowed < rEff ? damp(rEff, allowed, 30, dt) : damp(rEff, allowed, 7, dt);
    rEff = Math.min(rEff, cur.r);
    outPos.copy(cur.target).addScaledVector(dir.normalize(), rEff);
    outPos.y = Math.max(outPos.y, 0.25);
    outLook.copy(cur.target);
  }
  const resetEff = () => { rEff = null; };
  const moving = () => Math.abs(cur.r - goal.r) / goal.r > 0.01 || cur.target.distanceTo(goal.target) > 0.01 || Math.abs(cur.theta - goal.theta) > 0.003 || Math.abs(cur.phi - goal.phi) > 0.003;

  return { goal, cur, st, setPose, sync, orbit, dolly, pan, walk, goTo, setWalk, update, apply, moving, resetEff };
}
