// Il personaggio, in due varianti da confrontare (prova del personaggio):
//  - "figure": scultura stilizzata in 3D (velluto rosso, pelliccia, cuoio), costruita pezzo per pezzo;
//  - "light": la stessa forma fatta di migliaia di punti di luce calda.
// Entrambe nascono dalla stessa geometria procedurale, così la scelta non cambia la regia.
import * as THREE from 'three';
import { samplePoints, rng, clamp01 } from './world.js';

const C = { red: 0x9e1b24, redDeep: 0x5e0d14, fur: 0xf3eee6, leather: 0x1b1412, gold: 0xd9a54a, skin: 0xe2ab8c, cheek: 0xd98472 };

function lathe(points, segs = 40) {
  return new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), segs);
}

function noisy(geo, amp = 0.02, seed = 3) {
  const r = rng(seed);
  const p = geo.attributes.position;
  const n = new THREE.Vector3();
  geo.computeVertexNormals();
  const nr = geo.attributes.normal;
  const cache = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    let d = cache.get(k);
    if (d === undefined) { d = (r() - 0.5) * amp; cache.set(k, d); }
    n.fromBufferAttribute(nr, i);
    p.setXYZ(i, p.getX(i) + n.x * d, p.getY(i) + n.y * d, p.getZ(i) + n.z * d);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Costruisce il personaggio. Restituisce il gruppo, le parti (per l'assemblaggio) e il cappello. */
export function buildSanta() {
  const mats = {
    red: new THREE.MeshPhysicalMaterial({ color: C.red, roughness: 0.62, sheen: 1, sheenColor: new THREE.Color(0xff6a5a), sheenRoughness: 0.45 }),
    fur: new THREE.MeshStandardMaterial({ color: C.fur, roughness: 0.95 }),
    leather: new THREE.MeshPhysicalMaterial({ color: C.leather, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.25 }),
    gold: new THREE.MeshStandardMaterial({ color: C.gold, roughness: 0.28, metalness: 1 }),
    skin: new THREE.MeshPhysicalMaterial({ color: C.skin, roughness: 0.55, sheen: 0.4, sheenColor: new THREE.Color(0xffc0a0) }),
    cheek: new THREE.MeshStandardMaterial({ color: C.cheek, roughness: 0.6 }),
    eye: new THREE.MeshPhysicalMaterial({ color: 0x120d0b, roughness: 0.1, clearcoat: 1 }),
    mitt: new THREE.MeshStandardMaterial({ color: 0x2a1b16, roughness: 0.8 }),
  };
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const parts = [];
  // tag: 0 vestito, 1 pelliccia/barba, 2 volto, 3 oro, 4 cuoio
  const add = (geo, mat, pos, opt = {}) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    if (opt.rot) m.rotation.set(...opt.rot);
    if (opt.scale) m.scale.set(...opt.scale);
    m.userData.tag = opt.tag ?? 0;
    m.userData.group = opt.group || 'coat';
    m.castShadow = true;
    (opt.parent || body).add(m);
    parts.push(m);
    return m;
  };

  // stivali
  for (const s of [-1, 1]) {
    add(new THREE.CapsuleGeometry(0.1, 0.16, 6, 14), mats.leather, [s * 0.16, 0.09, 0.05], { rot: [Math.PI / 2, 0, 0], tag: 4, group: 'boots' });
    add(new THREE.CylinderGeometry(0.11, 0.1, 0.26, 18), mats.leather, [s * 0.16, 0.24, 0], { tag: 4, group: 'boots' });
    add(new THREE.TorusGeometry(0.115, 0.03, 8, 24), mats.fur, [s * 0.16, 0.37, 0], { rot: [Math.PI / 2, 0, 0], tag: 1, group: 'boots' });
  }
  // cappotto: profilo tornito, con la pancia
  add(lathe([[0.001, 0.46], [0.44, 0.47], [0.46, 0.62], [0.47, 0.82], [0.46, 0.98], [0.41, 1.18], [0.33, 1.34], [0.2, 1.42], [0.12, 1.46], [0.001, 1.47]], 48), mats.red, [0, 0, 0], { tag: 0, group: 'coat' });
  add(new THREE.TorusGeometry(0.45, 0.065, 10, 48), mats.fur, [0, 0.5, 0], { rot: [Math.PI / 2, 0, 0], tag: 1, group: 'coat' });
  // abbottonatura di pelliccia sul davanti
  // cintura e fibbia
  add(new THREE.TorusGeometry(0.47, 0.055, 10, 48), mats.leather, [0, 0.8, 0], { rot: [Math.PI / 2, 0, 0], tag: 4, group: 'belt' });
  add(new THREE.BoxGeometry(0.2, 0.15, 0.05), mats.gold, [0, 0.8, 0.51], { tag: 3, group: 'belt' });
  add(new THREE.BoxGeometry(0.12, 0.07, 0.06), mats.leather, [0, 0.8, 0.52], { tag: 4, group: 'belt' });
  // braccia
  for (const s of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(s * 0.36, 1.3, 0);
    arm.rotation.z = s * 0.32;
    body.add(arm);
    add(new THREE.CapsuleGeometry(0.1, 0.42, 6, 14), mats.red, [0, -0.28, 0.02], { tag: 0, group: 'arms', parent: arm });
    add(new THREE.TorusGeometry(0.1, 0.04, 8, 20), mats.fur, [0, -0.55, 0.02], { rot: [Math.PI / 2, 0, 0], tag: 1, group: 'arms', parent: arm });
    add(new THREE.SphereGeometry(0.1, 16, 12), mats.mitt, [0, -0.66, 0.04], { scale: [1, 1.15, 0.9], tag: 4, group: 'arms', parent: arm });
  }
  // testa
  const head = new THREE.Group();
  head.position.set(0, 1.62, 0.02);
  body.add(head);
  add(new THREE.SphereGeometry(0.17, 32, 24), mats.skin, [0, 0, 0], { tag: 2, group: 'head', parent: head });
  add(new THREE.SphereGeometry(0.04, 16, 12), mats.cheek, [0, -0.01, 0.17], { tag: 2, group: 'head', parent: head });
  for (const s of [-1, 1]) {
    add(new THREE.SphereGeometry(0.045, 14, 10), mats.cheek, [s * 0.085, -0.03, 0.13], { tag: 2, group: 'head', parent: head });
    add(new THREE.SphereGeometry(0.022, 12, 10), mats.eye, [s * 0.06, 0.035, 0.15], { tag: 2, group: 'head', parent: head });
    add(new THREE.CapsuleGeometry(0.018, 0.05, 4, 8), mats.fur, [s * 0.065, 0.085, 0.145], { rot: [0, 0, Math.PI / 2 - s * 0.28], tag: 1, group: 'head', parent: head });
  }
  // barba e baffi
  add(noisy(new THREE.SphereGeometry(0.2, 28, 20), 0.03, 5), mats.fur, [0, -0.15, 0.06], { scale: [1.05, 1.35, 0.78], tag: 1, group: 'beard', parent: head });
  for (const s of [-1, 1]) {
    add(noisy(new THREE.CapsuleGeometry(0.035, 0.1, 6, 10), 0.01, 9), mats.fur, [s * 0.065, -0.055, 0.165], { rot: [0, 0, s * 1.15], tag: 1, group: 'beard', parent: head });
  }
  // cappello (gruppo a sé: nel finale vola verso la camera)
  const hat = new THREE.Group();
  hat.position.set(0, 0.11, -0.01);
  hat.rotation.z = -0.12;
  head.add(hat);
  const cone = new THREE.ConeGeometry(0.17, 0.42, 32, 6, true);
  cone.translate(0, 0.21, 0);
  const cp = cone.attributes.position;
  for (let i = 0; i < cp.count; i++) { const y = cp.getY(i); const k = y / 0.42; cp.setX(i, cp.getX(i) + k * k * 0.16); cp.setY(i, y - k * k * 0.08); }
  cone.computeVertexNormals();
  mats.redHat = mats.red.clone(); mats.redHat.side = THREE.DoubleSide;
  add(cone, mats.redHat, [0, 0.02, 0], { tag: 0, group: 'hat', parent: hat });
  add(new THREE.TorusGeometry(0.175, 0.05, 10, 36), mats.fur, [0, 0.02, 0], { rot: [Math.PI / 2, 0, 0], tag: 1, group: 'hat', parent: hat });
  add(new THREE.SphereGeometry(0.06, 16, 12), mats.fur, [0.16, 0.33, 0], { tag: 1, group: 'hat', parent: hat });

  root.userData = { head, hat, body, mats };
  return { root, parts, head, hat, body };
}

// Ordine di assemblaggio dell'Atto III: barba, vestito, cintura, stivali… come nel racconto
const ORDER = ['head', 'beard', 'coat', 'arms', 'belt', 'boots', 'hat'];

/** Prepara l'assemblaggio: ogni parte parte lontana e ruotata, e si posa al suo posto con assemble(t). */
export function makeAssembler(parts) {
  const r = rng(11);
  const items = parts.map((m) => {
    const home = m.position.clone();
    const homeR = m.rotation.clone();
    const dir = new THREE.Vector3(r() - 0.5, r() * 0.8 - 0.1, r() - 0.2).normalize();
    const idx = ORDER.indexOf(m.userData.group);
    return { m, home, homeR, from: home.clone().addScaledVector(dir, 2.4 + r() * 2), spin: (r() - 0.5) * 6, idx, jitter: r() * 0.06 };
  });
  return (t) => {
    for (const it of items) {
      const start = (it.idx / ORDER.length) * 0.78 + it.jitter;
      const k = clamp01((t - start) / 0.2);
      const e = 1 - Math.pow(1 - k, 3);
      it.m.position.lerpVectors(it.from, it.home, e);
      it.m.rotation.set(it.homeR.x + it.spin * (1 - e), it.homeR.y + it.spin * 0.7 * (1 - e), it.homeR.z);
      it.m.visible = k > 0;
      const s = 0.3 + 0.7 * e;
      if (!it.m.userData.baseScale) it.m.userData.baseScale = it.m.scale.clone();
      it.m.scale.copy(it.m.userData.baseScale).multiplyScalar(s);
    }
  };
}

/** Variante di luce: la stessa forma in punti caldi che respirano. */
export function buildLightSanta(parts, count = 9000) {
  const pts = samplePoints(parts, count, rng(21));
  const n = pts.length;
  const pos = new Float32Array(n * 3), scatter = new Float32Array(n * 3), tag = new Float32Array(n), seed = new Float32Array(n);
  const r = rng(31);
  pts.forEach((q, i) => {
    pos.set([q.p.x, q.p.y, q.p.z], i * 3);
    scatter.set([q.p.x + (r() - 0.5) * 6, q.p.y + (r() - 0.3) * 5, q.p.z + (r() - 0.5) * 6], i * 3);
    tag[i] = q.tag; seed[i] = r();
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('scatter', new THREE.BufferAttribute(scatter, 3));
  g.setAttribute('tag', new THREE.BufferAttribute(tag, 1));
  g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const uniforms = { uTime: { value: 0 }, uForm: { value: 1 }, uGlow: { value: 1 }, uSize: { value: 26 }, uPix: { value: Math.min(window.devicePixelRatio || 1, 1.5) } };
  const mat = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec3 scatter; attribute float tag, seed; uniform float uTime, uForm, uSize, uPix, uGlow; varying vec3 vC; varying float vA;
      void main(){
        float k = clamp((uForm * 1.35 - seed * .35), 0., 1.); k = k*k*(3.-2.*k);
        vec3 p = mix(scatter, position, k);
        p += vec3(sin(uTime*1.3+seed*40.), cos(uTime*1.1+seed*30.), sin(uTime*.9+seed*20.)) * .006 * (1. + (1.-k)*20.);
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * mv;
        vec3 gold = vec3(1., .72, .36), white = vec3(1., .93, .82), ember = vec3(1., .42, .2), face = vec3(1., .82, .62);
        vC = tag < .5 ? ember : tag < 1.5 ? white : tag < 2.5 ? face : gold;
        float tw = .55 + .45 * sin(uTime * 3. + seed * 60.);
        vA = (tag > 1.5 && tag < 2.5 ? 1.2 : .75) * tw * uGlow;
        gl_PointSize = uSize * uPix * (.5 + seed * .8) / -mv.z;
      }`,
    fragmentShader: `varying vec3 vC; varying float vA; void main(){ vec2 c = gl_PointCoord-.5; float d = length(c); float a = smoothstep(.5,.0,d); a = a*a*vA; if(a<.01) discard; gl_FragColor = vec4(vC * a, a); }`,
  });
  const points = new THREE.Points(g, mat);
  points.frustumCulled = false;
  return { points, uniforms };
}
