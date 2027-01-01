// Il tuk-tuk 3D della schermata Regalo: lo scorrimento lo fa girare, avvicinare e scomporre.
import { THREE, gsap, reducedMotion } from './_shared/engine/core.js';

const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// interpolazione morbida fra tappe [scorrimento, valore]
function keys(p, list) {
  for (let i = 1; i < list.length; i++) {
    const [a, va] = list[i - 1], [b, vb] = list[i];
    if (p <= b) return va + (vb - va) * smooth(a, b, p);
  }
  return list.at(-1)[1];
}

export function roundedBox(w, h, d, r = 0.1) {
  const s = new THREE.Shape(), x = -w / 2 + r, y = -h / 2 + r, iw = w - 2 * r, ih = h - 2 * r;
  s.absarc(x, y, r, Math.PI, Math.PI * 1.5);
  s.absarc(x + iw, y, r, Math.PI * 1.5, Math.PI * 2);
  s.absarc(x + iw, y + ih, r, 0, Math.PI / 2);
  s.absarc(x, y + ih, r, Math.PI / 2, Math.PI);
  const bevel = Math.min(r * 0.6, d / 4);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * bevel, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelOffset: -bevel * 0.8, bevelSegments: 3, curveSegments: 8 });
  g.translate(0, 0, -(d - 2 * bevel) / 2);
  return g;
}

// luci e riflessi, uguali per il gioco e per la schermata regalo
export function studio(renderer, scene) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // ambiente per i riflessi: pannelli di luce calda e fredda
  const room = new THREE.Scene();
  room.background = new THREE.Color(0x2a1b3d);
  [[0xffffff, 0, 6, 0, 8], [0xff9d3d, -6, 2, -3, 5], [0x6fb6ff, 6, 2, 3, 4], [0xffe6a3, 0, 1, 7, 3]].forEach(([c, x, y, z, s]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m);
  });
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(room, 0.04).texture;

  const key = new THREE.DirectionalLight(0xfff1dd, 1.6); key.position.set(3, 6, 5);
  // luce di contorno, da dietro
  const rim = new THREE.DirectionalLight(0xff7a2d, 4); rim.position.set(-5, 3, -6);
  const rim2 = new THREE.DirectionalLight(0x62b0ff, 2.5); rim2.position.set(6, 2, -5);
  scene.add(key, rim, rim2);

}

export function buildTuktuk({ luggage = true } = {}) {
  const phys = (color, extra = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.4, ...extra });
  const paint = phys(0xd8221c, { roughness: 0.25, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 });
  const chrome = phys(0xdfe4ea, { metalness: 1, roughness: 0.14 });
  const rubber = phys(0x151417, { roughness: 0.85 });
  const leather = phys(0x5a3222, { roughness: 0.55, sheen: 0.5 });
  const cream = phys(0xffe6a3, { roughness: 0.5, clearcoat: 0.4 });

  const tuk = new THREE.Group();
  const parts = [];
  // ogni pezzo sa dove andare quando il mezzo si scompone
  const part = (out) => { const g = new THREE.Group(); g.userData.out = new THREE.Vector3(...out); tuk.add(g); parts.push(g); return g; };
  const add = (group, geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); group.add(m); return m; };
  const rod = (group, from, to, r = 0.035, mat = chrome) => {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), dir = b.clone().sub(a);
    const m = add(group, new THREE.CylinderGeometry(r, r, dir.length(), 10), mat, 0, 0, 0);
    m.position.copy(a).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  };

  const body = part([0, 0, 0]);
  add(body, roundedBox(2.5, 0.24, 1.3, 0.1), chrome, -0.25, 0.62, 0);
  add(body, roundedBox(1.55, 0.62, 1.46, 0.22), paint, -0.8, 1.02, 0);
  add(body, roundedBox(0.34, 0.9, 1.3, 0.12), leather, -1.3, 1.65, 0);
  add(body, roundedBox(0.85, 0.22, 1.28, 0.08), leather, -0.82, 1.42, 0);
  add(body, roundedBox(0.4, 0.14, 0.5, 0.06), leather, 0.35, 1.18, 0);
  [-0.74, 0.74].forEach((z) => rod(body, [-1.5, 1.05, z], [-0.1, 1.05, z], 0.025));

  const front = part([1.1, 0.1, 0]);
  add(front, roundedBox(0.52, 0.86, 0.78, 0.22), paint, 1.12, 1.15, 0);
  add(front, new THREE.SphereGeometry(0.17, 32, 20), phys(0xfff6cf, { emissive: 0xffd86b, emissiveIntensity: 1.4 }), 1.4, 1.34, 0);
  add(front, new THREE.TorusGeometry(0.19, 0.035, 12, 40), chrome, 1.43, 1.34, 0).rotation.y = Math.PI / 2;
  [-0.13, 0, 0.13].forEach((z) => add(front, new THREE.BoxGeometry(0.03, 0.22, 0.045), chrome, 1.39, 0.94, z));
  add(front, new THREE.TorusGeometry(0.54, 0.075, 10, 32, Math.PI), paint, 1.5, 0.45, 0);
  rod(front, [1.5, 0.45, 0.2], [1.1, 1.5, 0.2]); rod(front, [1.5, 0.45, -0.2], [1.1, 1.5, -0.2]);
  rod(front, [0.95, 1.72, -0.5], [0.95, 1.72, 0.5], 0.04);
  rod(front, [1.1, 1.5, 0], [0.95, 1.72, 0]);

  const roof = part([0, 0.9, 0]);
  [[0.75, 0.66], [0.75, -0.66], [-1.35, 0.66], [-1.35, -0.66]].forEach(([x, z]) => rod(roof, [x, 0.72, z], [x, 2.42, z]));
  add(roof, roundedBox(2.55, 0.16, 1.62, 0.07), paint, -0.3, 2.49, 0);
  add(roof, new THREE.BoxGeometry(2.5, 0.05, 1.66), cream, -0.3, 2.38, 0);

  const wheel = (out, x, z) => {
    const g = part(out);
    add(g, new THREE.TorusGeometry(0.31, 0.14, 18, 40), rubber, x, 0.45, z);
    add(g, new THREE.CylinderGeometry(0.22, 0.22, 0.16, 32), chrome, x, 0.45, z).rotation.x = Math.PI / 2;
    add(g, new THREE.SphereGeometry(0.07, 16, 12), paint, x, 0.45, z + Math.sign(z || 1) * 0.1);
    return g;
  };
  wheel([0.9, -0.1, 0], 1.5, 0);
  wheel([-0.2, -0.1, 0.9], -0.95, 0.8);
  wheel([-0.2, -0.1, -0.9], -0.95, -0.8);

  const spots = [];
  const yellow = phys(0xffd23f, { roughness: 0.3, clearcoat: 1 });
  if (luggage) {
  // i bagagli di famiglia sul tetto
  const bag = (out, color, w, h, d, x, y, z) => {
    const g = part(out);
    const mat = phys(color, { roughness: 0.45, clearcoat: 0.5 });
    add(g, roundedBox(w, h, d, 0.08), mat, x, y, z);
    [-w / 4, w / 4].forEach((dx) => add(g, new THREE.BoxGeometry(0.06, h + 0.02, d + 0.02), leather, x + dx, y, z));
    add(g, new THREE.TorusGeometry(0.1, 0.025, 8, 20, Math.PI), chrome, x, y + h / 2, z);
    g.userData.spot = new THREE.Vector3(x, y, z);
    return g;
  };
  spots.push(
    [bag([-1, 1.5, 0.3], 0x1f7a6d, 0.85, 0.46, 1.1, -1.05, 2.81, 0), 'Valigia di Massimo'],
    [bag([0.2, 2.15, 0], 0x2d5bbd, 0.7, 0.4, 0.9, -0.2, 2.78, 0), 'Zaino di Alessia'],
    [bag([1.2, 1.45, -0.3], 0xff9d2e, 0.62, 0.36, 0.8, 0.52, 2.76, 0), 'Zaino di Andrea'],
  );
  const duck = part([0, 2.9, 0.5]);
  add(duck, new THREE.SphereGeometry(0.22, 24, 18), yellow, -0.2, 3.18, 0).scale.set(1.2, 0.85, 1);
  add(duck, new THREE.SphereGeometry(0.14, 24, 18), yellow, -0.02, 3.4, 0);
  add(duck, new THREE.ConeGeometry(0.06, 0.16, 16), phys(0xff7a2d), 0.16, 3.39, 0).rotation.z = -Math.PI / 2;
  duck.userData.spot = new THREE.Vector3(-0.2, 3.25, 0);
  spots.push([duck, 'La papera']);

  }
  return { tuk, parts, spots, paint, phys, add, mats: { chrome, leather, yellow } };
}

export function createShowroom({ canvas, track, stage, onBounce }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 80);

  studio(renderer, scene);
  const { tuk, parts, spots, paint } = buildTuktuk();
  scene.add(tuk);

  // onde sotto le ruote
  const waves = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 v; void main(){ v = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform float t; varying vec2 v;
      void main(){ float d = length(v) * 2.;
        float ring = smoothstep(.86, 1., sin(d * 24. - t * 3.));
        float a = (ring * .8 + .18 * (1. - d)) * smoothstep(1., .25, d);
        gl_FragColor = vec4(1., .58, .2, a); }`,
  }));
  waves.rotation.x = -Math.PI / 2;
  scene.add(waves);

  const labels = spots.map(([g, text]) => {
    const el = document.createElement('span');
    el.className = 'spot';
    el.textContent = text;
    stage.append(el);
    return { g, el };
  });

  // trascinando col dito si gira a mano
  let drag = 0, lastX = null, moved = 0;
  canvas.addEventListener('pointerdown', (e) => { lastX = e.clientX; moved = 0; });
  addEventListener('pointerup', () => { lastX = null; });
  addEventListener('pointercancel', () => { lastX = null; });
  canvas.addEventListener('pointermove', (e) => {
    if (lastX === null) return;
    drag += (e.clientX - lastX) * 0.01;
    moved += Math.abs(e.clientX - lastX);
    lastX = e.clientX;
  });

  const spring = { s: 1, y: 0 };
  function bounce() {
    onBounce?.();
    if (reducedMotion) return;
    gsap.fromTo(spring, { s: 0.86, y: 0.35 }, { s: 1, y: 0, duration: 1.1, ease: 'elastic.out(1, 0.35)', overwrite: true });
  }
  canvas.addEventListener('click', () => { if (moved < 8) bounce(); });

  const look = new THREE.Vector3(), lamp = new THREE.Vector3(), point = new THREE.Vector3();
  let width = 0, height = 0, shown = 0;

  return {
    setColor(hex) {
      const c = new THREE.Color(hex);
      gsap.to(paint.color, { r: c.r, g: c.g, b: c.b, duration: 0.4 });
      bounce();
    },
    frame(time) {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return 0;
      if (w !== width || h !== height) {
        width = w; height = h;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
      const span = track.offsetHeight - stage.offsetHeight;
      const target = clamp(-track.getBoundingClientRect().top / Math.max(1, span));
      shown += (target - shown) * (reducedMotion ? 1 : 0.12);
      const p = shown;
      const zoom = keys(p, [[0.18, 0], [0.34, 1], [0.42, 1], [0.56, 0]]);
      const apart = keys(p, [[0.54, 0], [0.7, 1], [0.84, 1], [0.97, 0]]);
      tuk.rotation.y = keys(p, [[0, -0.75], [0.3, -1.25], [0.44, -1.2], [0.62, 0.35], [0.82, 0.75], [1, Math.PI * 2 - 0.75]]) + drag;
      tuk.scale.setScalar(spring.s);
      tuk.position.y = spring.y;
      parts.forEach((g) => g.position.copy(g.userData.out).multiplyScalar(apart * 0.75));

      // distanza in base alla larghezza: sul telefono in verticale la camera arretra
      const dist = Math.max(8.5, 2.35 / (Math.tan(THREE.MathUtils.degToRad(17.5)) * camera.aspect)) * (1 + apart * 0.38);
      tuk.updateMatrixWorld();
      lamp.set(1.4, 1.3, 0).applyMatrix4(tuk.matrixWorld);
      look.set(0, 1.75 + apart * 0.55, 0).lerp(lamp, zoom);
      const far = dist * (1 - zoom * 0.72);
      camera.position.set(look.x, look.y + far * 0.2, look.z + far);
      camera.lookAt(look);

      waves.material.uniforms.t.value = reducedMotion ? 0 : time;
      labels.forEach(({ g, el }) => {
        point.copy(g.userData.spot).add(g.position).applyMatrix4(tuk.matrixWorld).project(camera);
        const x = (point.x * 0.5 + 0.5) * w, y = (-point.y * 0.5 + 0.5) * h;
        el.style.opacity = smooth(0.6, 1, apart);
        el.style.transform = `translate(-50%, -190%) translate(${Math.max(70, Math.min(w - 70, x))}px, ${y}px)`;
      });
      // scomposto: la scritta si fa da parte per lasciare vedere i bagagli
      stage.style.setProperty('--type', 1 - apart * 0.85);
      renderer.render(scene, camera);
      return p;
    },
  };
}
