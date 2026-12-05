// 2Buttons — il passaggio in un "altro mondo" dopo i lavori (richiesta del committente: "come se entrassi in un altro
// mondo… fallo diventare nero… una specie di tunnel in 3D con le particelle").
// Un tunnel di particelle in Three.js, su un canvas tutto suo dentro la sezione pinnata .tn: le pareti sono anelli di
// punti che si avvitano (blu e rosso dei due bottoni, bianchi da vicino), in mezzo una polvere che sfreccia. Lo scroll
// porta la camera in avanti; più si corre, più i punti si allungano e si schiariscono. Entrando, il tunnel si apre come
// un portale rotondo che si allarga dalla fine della galleria; in fondo le pareti esplodono verso lo schermo, un lampo
// bianco e si esce sul nero: da lì in giù lo sfondo della pagina resta nero (main.js, uniform uVoid dello sfondo).
import * as THREE from 'three';

const VERT = /* glsl */`
attribute vec4 aP; // x = angolo, y = profondità di partenza, z = raggio relativo, w = caso
uniform float uZ, uL, uTime, uSpeed, uOpen, uSize, uTwist, uMax;
uniform vec3 uC1, uC2;
varying float vA;
varying vec3 vC;
void main() {
  float d = mod(aP.y - uZ, uL);
  float th = aP.x + d * .045 * uTwist + uTime * .05 * (aP.w - .5);
  float R = 3.2 * aP.z + sin(d * .18 - uTime * 1.6 + aP.x * 3.) * .12 * aP.z;
  // uscita: le pareti vicine esplodono verso fuori
  R *= 1. + uOpen * (2.2 + aP.w * 4.) * smoothstep(46., 0., d);
  vec3 p = vec3(cos(th) * R, sin(th) * R, -d);
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  float near = smoothstep(.4, 3.5, d), far = smoothstep(uL, uL * .5, d);
  vA = near * far * (.3 + .7 * aP.w) * (1. - uOpen * .6);
  gl_PointSize = min(uSize * (1. + uSpeed * 1.4) * (.55 + aP.w) / -mv.z, uMax);
  float band = .5 + .5 * sin(th * 2. + d * .06 - uTime * .3);
  vC = mix(uC1, uC2, band);
  vC = mix(vC, vec3(1.), smoothstep(16., 2., d) * .65 + uSpeed * .3);
}`;

const FRAG = /* glsl */`
varying float vA;
varying vec3 vC;
void main() {
  float r = length(gl_PointCoord - .5);
  float a = smoothstep(.5, .08, r) * vA;
  gl_FragColor = vec4(vC * a, a);
}`;

export function createTunnel({ cv, isMobile, getColors }) {
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.75));
  renderer.setClearColor(0x000000, 1);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(isMobile ? 82 : 70, 1, 0.1, 400);

  const L = 220, N = isMobile ? 16000 : 46000;
  const aP = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) {
    const k = Math.random();
    let d = Math.random() * L, r = 1 + (Math.random() - 0.5) * 0.05;
    if (k < 0.5) d = Math.round(d / 11) * 11 + (Math.random() - 0.5) * 0.3; // anelli: i telai del tunnel
    else if (k > 0.86) r = 0.08 + Math.random() * 0.8; // polvere in mezzo
    aP.set([Math.random() * Math.PI * 2, d, r, Math.random()], i * 4);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  geo.setAttribute('aP', new THREE.BufferAttribute(aP, 4));
  const u = {
    uZ: { value: 0 }, uL: { value: L }, uTime: { value: 0 }, uSpeed: { value: 0 }, uOpen: { value: 0 }, uTwist: { value: 1 },
    uSize: { value: 0 }, uMax: { value: 8 }, uC1: { value: new THREE.Color() }, uC2: { value: new THREE.Color() },
  };
  const pts = new THREE.Points(geo, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u,
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }));
  pts.frustumCulled = false;
  scene.add(pts);

  const size = () => {
    const w = cv.clientWidth || window.innerWidth, h = cv.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    u.uSize.value = (isMobile ? 26 : 34) * renderer.getPixelRatio() * Math.sqrt(h / 900);
    u.uMax.value = 7 * renderer.getPixelRatio();
  };
  size();
  window.addEventListener('resize', size);

  const st = { p: 0, ps: 0, vel: 0, on: false, t0: performance.now(), last: performance.now(), mx: 0, my: 0, cx: 0, cy: 0 };
  if (window.matchMedia('(pointer: fine)').matches) {
    window.addEventListener('pointermove', (e) => { st.mx = e.clientX / window.innerWidth - 0.5; st.my = e.clientY / window.innerHeight - 0.5; });
  }
  const frame = () => {
    if (!st.on) return;
    const now = performance.now(), dt = Math.min(0.05, (now - st.last) / 1000); st.last = now;
    const t = (now - st.t0) / 1000;
    st.ps += (st.p - st.ps) * (1 - Math.exp(-dt * 5));
    const c = getColors();
    u.uC1.value.set(c[0]); u.uC2.value.set(c[1]);
    u.uTime.value = t;
    u.uZ.value = st.ps * L * 1.15 + t * 1.2;
    u.uSpeed.value += (Math.min(1, st.vel / 40) - u.uSpeed.value) * (1 - Math.exp(-dt * 6));
    st.vel *= Math.exp(-dt * 4);
    u.uTwist.value = 1 + st.ps * 2.4;
    const o = Math.min(1, Math.max(0, (st.ps - 0.8) / 0.2));
    u.uOpen.value = o * o * (3 - 2 * o);
    // la camera ondeggia appena e segue il puntatore
    st.cx += (st.mx - st.cx) * (1 - Math.exp(-dt * 3)); st.cy += (st.my - st.cy) * (1 - Math.exp(-dt * 3));
    camera.position.set(Math.sin(t * 0.4) * 0.25 + st.cx * 0.9, Math.cos(t * 0.33) * 0.2 - st.cy * 0.7, 0);
    camera.rotation.set(-st.cy * 0.12, -st.cx * 0.18, Math.sin(t * 0.2) * 0.05 + st.ps * 0.6);
    renderer.render(scene, camera);
  };
  return {
    frame,
    set(p, vel) { st.p = p; st.vel = Math.max(st.vel, Math.abs(vel || 0)); },
    active(on) { if (on && !st.on) { st.last = performance.now(); size(); } st.on = on; },
  };
}
