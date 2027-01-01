// "Come arrivare": plastico 3D dei Quartieri Spagnoli. Edifici e percorsi a piedi sono quelli veri (OpenStreetMap, in mappa.json).
// Unità: 1 = 100 metri, origine davanti al civico 69, x verso est, z verso sud.
import { THREE, reducedMotion } from './_shared/engine/core.js';
import { buildTuktuk, bake } from './modello.js';
import { light } from './luci.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (t) => t * t * (3 - 2 * t);

function buildings(list) {
  const pos = [], nor = [], col = [], c = new THREE.Color();
  for (const [kind, floors, ...p] of list) {
    const ring = []; for (let i = 0; i < p.length; i += 2) ring.push(new THREE.Vector2(p[i] / 1000, p[i + 1] / 1000));
    if (!THREE.ShapeUtils.isClockWise(ring)) ring.reverse();
    const seed = Math.abs(Math.sin(p[0] * 12.9 + p[1] * 78.2) * 43758.5) % 1;
    // gli edifici lungo i percorsi restano bassi: la strada si deve vedere
    const h = kind === 2 ? 0.3 : kind === 1 ? 0.035 : (floors || 4 + seed * 3) * 0.032;
    c.set(kind === 2 ? '#e9482b' : '#fff4dc'); if (kind !== 2) c.multiplyScalar(0.9 + seed * 0.1);
    const put = (x, y, z, nx, ny, nz) => { pos.push(x, y, z); nor.push(nx, ny, nz); col.push(c.r, c.g, c.b); };
    THREE.ShapeUtils.triangulateShape(ring, []).forEach((f) => { // tetto, sempre rivolto in su
      const [a, b, d] = f.map((i) => ring[i]), up = (b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x) < 0;
      (up ? [a, b, d] : [a, d, b]).forEach((v) => put(v.x, h, v.y, 0, 1, 0));
    });
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length], l = a.distanceTo(b) || 1, nx = -(b.y - a.y) / l, nz = (b.x - a.x) / l;
      [[a, 0], [b, h], [b, 0], [a, 0], [a, h], [b, h]].forEach(([v, y]) => put(v.x, y, v.y, nx, 0, nz));
    });
  }
  const g = new THREE.BufferGeometry();
  [['position', pos], ['normal', nor], ['color', col]].forEach(([n, a]) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, toneMapped: false }));
  m.castShadow = m.receiveShadow = true;
  return m;
}

// percorso: curva con gli angoli appena smussati
function path(flat) {
  const pts = []; for (let i = 0; i < flat.length; i += 2) pts.push(new THREE.Vector3(flat[i] / 1000, 0.05, flat[i + 1] / 1000));
  const line = new THREE.CurvePath();
  pts.forEach((p, i) => {
    if (!i) return;
    const a = pts[i - 1], n = pts[i + 1], cut = (q) => Math.min(0.07, p.distanceTo(q) / 2);
    const from = i > 1 ? a.clone().lerp(p, Math.min(0.07, a.distanceTo(p) / 2) / a.distanceTo(p)) : a;
    const to = n ? p.clone().lerp(a, cut(a) / p.distanceTo(a)) : p;
    line.add(new THREE.LineCurve3(from, to));
    if (n) line.add(new THREE.QuadraticBezierCurve3(to, p, p.clone().lerp(n, cut(n) / p.distanceTo(n))));
  });
  return line;
}

export async function createMap(canvas, labels) {
  const res = await fetch('mappa.json');
  if (!res.ok) throw new Error(res.status);
  const data = await res.json();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 0.1, 80);
  const { key } = light(renderer, scene);
  key.position.set(-5, 9, 3); key.target.position.set(0.8, 0, -1);
  Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 }); key.shadow.radius = 3; key.shadow.normalBias = 0.01; key.intensity = 2;
  scene.environmentIntensity = 0.75;
  scene.add(buildings(data.case));
  renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;

  const tuk = new THREE.Group(), body = bake(buildTuktuk().root);
  body.scale.setScalar(0.1); tuk.add(body); scene.add(tuk);
  body.traverse((o) => { o.castShadow = o.receiveShadow = false; o.renderOrder = 6; });

  const routes = {};
  for (const [name, { p }] of Object.entries(data.vie)) {
    const curve = path(p), length = curve.getLength(), n = Math.round(length * 40);
    const tube = (r, color, order) => {
      const m = new THREE.Mesh(new THREE.TubeGeometry(curve, n, r, 6), new THREE.MeshBasicMaterial({ color, toneMapped: false, depthTest: false, transparent: true }));
      m.renderOrder = order; m.visible = false; scene.add(m); return m;
    };
    routes[name] = { curve, length, n, base: tube(0.03, '#9fc4b4', 4), done: tube(0.042, '#07604c', 5), pts: curve.getSpacedPoints(40) };
  }

  const [here, start, north] = labels, v = new THREE.Vector3();
  let route = null, t = 0, yaw = 0, spin = 0, raf = 0, last = 0, W = 0, H = 0;
  const cam = { yaw: 0, d: 8, at: new THREE.Vector3() }, goal = { yaw: 0, d: 8, at: new THREE.Vector3() };
  const PITCH = 0.95;
  const aim = (c, turn) => {
    const y = c.yaw + turn;
    camera.position.set(c.at.x + Math.sin(y) * Math.cos(PITCH) * c.d, Math.sin(PITCH) * c.d, c.at.z + Math.cos(y) * Math.cos(PITCH) * c.d);
    camera.lookAt(c.at); camera.updateMatrixWorld();
  };
  // distanza minima da cui il percorso, etichette comprese, sta tutto nel riquadro
  function frame() {
    if (!route || !W) return;
    const box = new THREE.Box3().setFromPoints(route.pts); box.getCenter(goal.at);
    goal.yaw = yaw;
    const mx = 1 - 110 / W, top = 1 - 130 / H, low = 1 - 90 / H;
    let a = 1, b = 40;
    for (let i = 0; i < 18; i++) {
      goal.d = (a + b) / 2; aim(goal, 0);
      const ok = route.pts.every((p) => { v.copy(p).project(camera); return Math.abs(v.x) < mx && v.y < top && v.y > -low; });
      if (ok) b = goal.d; else a = goal.d;
    }
  }
  function size() {
    W = canvas.clientWidth; H = canvas.clientHeight; if (!W || !H) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix(); frame();
  }
  const pin = (el, p, lift) => {
    v.copy(p); v.y = lift; v.project(camera);
    const w = el.offsetWidth / 2 + 6, x = clamp((v.x + 1) * W / 2, w, W - w);
    el.style.transform = `translate(${x}px, ${(1 - v.y) * H / 2}px) translate(-50%, -100%)`;
  };
  function tick(now) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    if (!route) return;
    const k = reducedMotion ? 1 : 1 - Math.exp(-dt * 4);
    cam.yaw += Math.atan2(Math.sin(goal.yaw - cam.yaw), Math.cos(goal.yaw - cam.yaw)) * k; cam.d += (goal.d - cam.d) * k; cam.at.lerp(goal.at, k);
    aim(cam, spin);
    // il tuk-tuk fa la strada, si ferma all'arrivo e riparte
    const time = 2.5 + route.length * 0.55;
    t = reducedMotion ? time : (t + dt) % (time + 2.5);
    const s = ease(clamp(t / time)), at = route.curve.getPointAt(s), dir = route.curve.getTangentAt(Math.min(s, 0.999));
    tuk.position.copy(at); tuk.position.y = 0.06 + Math.abs(Math.sin(t * 16)) * (t < time ? 0.008 : 0);
    const turn = Math.atan2(-dir.z, dir.x) - tuk.rotation.y; tuk.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (reducedMotion || t < 0.1 ? 1 : Math.min(1, dt * 9));
    route.done.geometry.setDrawRange(0, Math.floor(route.n * s) * 36);
    renderer.render(scene, camera);
    pin(here, route.pts[40], 0.36); pin(start, route.pts[0], 0.1);
    north.style.transform = `rotate(${cam.yaw + spin}rad)`;
  }
  new ResizeObserver(size).observe(canvas);

  let from = null;
  canvas.addEventListener('pointerdown', (e) => { from = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (from === null) return; spin -= (e.clientX - from) * 0.007; from = e.clientX; });
  ['pointerup', 'pointercancel'].forEach((n) => canvas.addEventListener(n, () => { from = null; }));

  return {
    meters: (name) => data.vie[name].m,
    show(name) {
      const first = !route;
      if (route) route.base.visible = route.done.visible = false;
      route = routes[name]; route.base.visible = route.done.visible = true; t = 0; spin = 0;
      // si parte in basso, si arriva in alto
      const a = route.pts[0], b = route.pts[40]; yaw = Math.atan2(a.x - b.x, a.z - b.z) - 0.3;
      size(); if (first) { cam.yaw = goal.yaw + 0.7; cam.d = goal.d * 1.7; cam.at.copy(goal.at); }
    },
    play(on) { cancelAnimationFrame(raf); if (on) { last = performance.now(); raf = requestAnimationFrame(tick); } },
  };
}
