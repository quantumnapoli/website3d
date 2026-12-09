// Two Buttons — "Showreel": il volo 3D fra i lavori, dopo la presentazione di Massimo e Guglielmo.
// Richiesta del committente (9 dicembre 2026): "l'effetto wow: il famoso effetto con delle immagini che si cambiano con
// lo scroll… se si riesce a fare qualcosa in 3D che scorre, fighissimo, di design… senza generare video".
// Nessun video generato: le immagini sono le copertine vere dei lavori (le stesse della galleria) e, sul lavoro a
// fuoco, gira la registrazione dello scroll del sito vero.
// Su un canvas suo, dentro la sezione pinnata .rl: i lavori sono piani sospesi lungo un corridoio in profondità,
// alternati a sinistra e a destra; lo scroll porta la camera in avanti e a ogni fermata un lavoro è a fuoco (colori
// pieni, video), gli altri restano spenti nella nebbia. In volo i piani si piegano come fogli nel verso della corsa, i
// colori si separano in blu e rosso e la polvere si allunga in scie; il lavoro superato scivola di lato e dietro la
// camera. Il puntatore inclina appena la camera (solo con il mouse).
import * as THREE from 'three';

const VERT = /* glsl */`
uniform float uVel, uTime, uAct;
varying vec2 vUv;
varying float vBend;
void main() {
  vUv = uv;
  vec3 p = position;
  // il foglio si inarca nel verso della corsa: i bordi restano indietro, più si corre più si curva
  float cx = uv.x - .5, cy = uv.y - .5;
  float b = clamp(uVel * (1. + abs(uVel) * .6), -1.3, 1.3);
  p.z -= b * (cx * cx * 2.4 + cy * cy * .6);
  // un respiro leggero sul lavoro a fuoco
  p.z += sin(uv.x * 6.283 + uTime * .9) * .025 * uAct;
  vBend = b;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`;

const FRAG = /* glsl */`
uniform sampler2D uTex;
uniform float uVel, uAct, uFade, uHas;
uniform vec3 uC1, uC2;
varying vec2 vUv;
varying float vBend;
void main() {
  // separazione dei colori con la velocità: blu da una parte, rosso dall'altra (i due bottoni)
  float s = clamp(abs(uVel), 0., 1.5) * .018;
  vec2 dir = vec2(s, 0.);
  vec3 c;
  c.r = texture2D(uTex, vUv + dir).r;
  c.g = texture2D(uTex, vUv).g;
  c.b = texture2D(uTex, vUv - dir).b;
  if (uHas < .5) c = vec3(.1);
  // fuori fuoco: spento e quasi in bianco e nero; a fuoco: pieno
  float l = dot(c, vec3(.299, .587, .114));
  vec3 off = mix(vec3(l), c, .25) * .38;
  vec3 col = mix(off, c, uAct);
  col += (uC1 * smoothstep(.0, .5, -vBend) + uC2 * smoothstep(.0, .5, vBend)) * .18;
  // bordo sottilissimo, appena visibile sui piani spenti
  vec2 e = min(vUv, 1. - vUv);
  float edge = 1. - smoothstep(0., .004, min(e.x, e.y * 1.6));
  col = mix(col, vec3(.95), edge * (1. - uAct) * .25);
  gl_FragColor = vec4(col, uFade);
}`;

const DUST_V = /* glsl */`
attribute vec3 aR; // x, y, z di partenza
uniform float uZ, uL, uVel, uSize, uMax;
varying float vA;
void main() {
  float z = mod(aR.z - uZ, uL);
  vec3 p = vec3(aR.x, aR.y, uZ - z + 2.);
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  vA = smoothstep(uL, uL * .6, z) * smoothstep(0., 3., z) * (.25 + abs(uVel) * 1.2);
  gl_PointSize = min(uSize * (1. + abs(uVel) * 2.) / -mv.z, uMax);
}`;
const DUST_F = /* glsl */`
varying float vA;
void main() {
  vec2 q = gl_PointCoord - .5;
  float a = smoothstep(.5, .1, length(q)) * vA;
  gl_FragColor = vec4(vec3(.95), a);
}`;

export function createReel({ cv, items, isMobile, getColors, onChange }) {
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.75));
  renderer.setClearColor(0x060607, 1);
  const scene = new THREE.Scene();
  scene.fog = null;
  const camera = new THREE.PerspectiveCamera(isMobile ? 62 : 46, 1, 0.1, 200);

  const n = items.length, D = 7.5;
  const W = 4, H = W / 1.6;
  const loader = new THREE.TextureLoader();
  const geo = new THREE.PlaneGeometry(W, H, 40, 20);
  const C1 = new THREE.Color(), C2 = new THREE.Color();
  const planes = items.map((it, i) => {
    const u = {
      uTex: { value: null }, uVel: { value: 0 }, uTime: { value: 0 }, uAct: { value: 0 }, uFade: { value: 0 }, uHas: { value: 0 },
      uC1: { value: C1 }, uC2: { value: C2 },
    };
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, transparent: true, depthWrite: false }));
    const side = i % 2 ? 1 : -1;
    m.userData = { side, i };
    scene.add(m);
    const p = { m, u, side, img: null, vtex: null, video: null, vsrc: it.video || null };
    loader.load(it.src, (tex) => {
      tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; tex.colorSpace = THREE.NoColorSpace;
      p.img = tex; if (!p.vtex) { u.uTex.value = tex; u.uHas.value = 1; }
    });
    return p;
  });

  // polvere: dà la velocità al volo
  const ND = isMobile ? 900 : 2200, L = 60;
  const aR = new Float32Array(ND * 3);
  for (let i = 0; i < ND; i++) aR.set([(Math.random() - 0.5) * 22, (Math.random() - 0.5) * 13, Math.random() * L], i * 3);
  const dgeo = new THREE.BufferGeometry();
  dgeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ND * 3), 3));
  dgeo.setAttribute('aR', new THREE.BufferAttribute(aR, 3));
  const du = { uZ: { value: 0 }, uL: { value: L }, uVel: { value: 0 }, uSize: { value: 30 }, uMax: { value: 6 } };
  const dust = new THREE.Points(dgeo, new THREE.ShaderMaterial({ vertexShader: DUST_V, fragmentShader: DUST_F, uniforms: du,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  dust.frustumCulled = false;
  scene.add(dust);

  // disposizione: alternati a sinistra e a destra (sul telefono tutti al centro, il testo sta sotto)
  let X = 1.5, dist = 5.6, yOff = 0;
  const place = () => {
    planes.forEach((p, i) => {
      p.m.position.set(p.side * X, yOff + Math.sin(i * 1.7) * 0.18, -i * D);
      p.m.rotation.set(0, -p.side * (X ? 0.2 : 0), p.side * 0.012);
    });
  };
  const size = () => {
    const w = cv.clientWidth || window.innerWidth, h = cv.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const narrow = w / h < 0.9;
    X = narrow ? 0 : 1.9;
    yOff = narrow ? 0.55 : 0;
    // distanza: il lavoro a fuoco occupa circa metà larghezza (desktop) o quasi tutta (telefono)
    const fovH = 2 * Math.atan(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect);
    dist = (W / (narrow ? 0.88 : 0.46)) / (2 * Math.tan(fovH / 2));
    du.uSize.value = (isMobile ? 34 : 42) * renderer.getPixelRatio() * Math.sqrt(h / 900);
    du.uMax.value = 5 * renderer.getPixelRatio();
    place();
  };
  size();
  window.addEventListener('resize', size);

  const st = { target: 0, f: 0, vel: 0, on: false, last: performance.now(), t0: performance.now(), mx: 0, my: 0, cx: 0, cy: 0, cur: -1 };
  if (window.matchMedia('(pointer: fine)').matches) {
    window.addEventListener('pointermove', (e) => { st.mx = e.clientX / window.innerWidth - 0.5; st.my = e.clientY / window.innerHeight - 0.5; });
  }

  // video del lavoro a fuoco: si scarica quando ci si arriva, gira solo finché resta a fuoco
  const syncVideo = (k) => planes.forEach((p, i) => {
    if (!p.vsrc) return;
    if (i === k && st.on) {
      if (!p.video) {
        const v = document.createElement('video');
        v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
        v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
        v.addEventListener('loadeddata', () => {
          const vt = new THREE.VideoTexture(v);
          vt.minFilter = THREE.LinearFilter; vt.magFilter = THREE.LinearFilter; vt.generateMipmaps = false; vt.colorSpace = THREE.NoColorSpace;
          p.vtex = vt; p.u.uTex.value = vt; p.u.uHas.value = 1;
        }, { once: true });
        v.src = p.vsrc;
        p.video = v;
      }
      if (p.video.paused) p.video.play().catch(() => {});
    } else if (p.video && !p.video.paused) p.video.pause();
  });

  const smooth = (x) => x * x * (3 - 2 * x);
  function frame() {
    if (!st.on) return;
    const now = performance.now(), dt = Math.min(0.05, (now - st.last) / 1000);
    st.last = now;
    const prev = st.f;
    st.f += (st.target - st.f) * (1 - Math.pow(0.0009, dt));
    const v = (st.f - prev) / Math.max(dt, 1e-3);
    st.vel += (clampV(v) - st.vel) * 0.18;
    const t = (now - st.t0) / 1000;
    [C1, C2].forEach((c, k) => c.set(getColors()[k]));

    // camera: avanza lungo il corridoio e si sposta verso il lavoro più vicino (il testo resta dall'altra parte)
    const i0 = Math.floor(st.f), fr = st.f - i0, e = smooth(fr);
    const a = planes[Math.max(0, Math.min(n - 1, i0))], b = planes[Math.max(0, Math.min(n - 1, i0 + 1))];
    const tx = (a.m.position.x * (1 - e) + b.m.position.x * e) * 0.42;
    st.cx += (st.mx - st.cx) * 0.05; st.cy += (st.my - st.cy) * 0.05;
    camera.position.set(tx + st.cx * 0.35, yOff * 0.6 - st.cy * 0.22, -st.f * D + dist);
    camera.lookAt(tx * 0.7 - st.cx * 0.4, yOff * 0.6 + st.cy * 0.15, -st.f * D - 8);
    camera.rotation.z += st.vel * 0.012;

    planes.forEach((p, i) => {
      const d = st.f - i; // > 0: già superato
      const act = Math.max(0, 1 - Math.abs(d) * 1.6);
      p.u.uAct.value = smooth(act);
      p.u.uVel.value = st.vel;
      p.u.uTime.value = t;
      // nebbia in fondo, dissolvenza quando passa accanto alla camera
      const far = Math.max(0, Math.min(1, 1 - (-d - 0.35) / 1.9));
      const near = Math.max(0, Math.min(1, 1 - (d - 0.25) / 0.45));
      p.u.uFade.value = far * near;
      p.m.visible = p.u.uFade.value > 0.002;
    });
    du.uZ.value = -st.f * D; du.uVel.value = st.vel;

    const k = Math.round(st.f);
    if (k !== st.cur && Math.abs(st.f - k) < 0.35) { st.cur = k; syncVideo(k); onChange && onChange(k); }
    renderer.render(scene, camera);
  }
  const clampV = (v) => Math.max(-2.2, Math.min(2.2, v));

  return {
    frame,
    n,
    // p da 0 a 1 lungo tutta la sezione
    set(p) { st.target = Math.max(0, Math.min(n - 1, p * (n - 1))); },
    active(on) {
      st.on = on; st.last = performance.now();
      if (on) { st.f = st.target; st.cur = -1; } else syncVideo(-1);
    },
    resize: size,
    vel: () => st.vel,
    pos: () => st.f,
  };
}
