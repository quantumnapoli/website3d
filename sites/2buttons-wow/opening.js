// Two Buttons WOW — l'apertura: il video psichedelico (cromo liquido blu, rosso e bianco) che parte da solo per due
// secondi e poi segue lo scroll, con gli effetti WebGL sopra; poi il video si allontana e si entra in una rete 3D di
// linee e nodi, la si attraversa in volo e, dietro, nascono i due busti (main.js).
// Richiesta del committente (9 dicembre 2026, notte): "All'inizio, come prima cosa, ci deve essere qualcosa come la
// terza foto: creiamo un video di 10 secondi… Facciamo apparire un video con effetti psichedelici, così scrollando si
// crea qualcosa di stratosferico… si muove prima di arrivare, in modo che i primi 2 secondi escano fighissimi.
// Dopodiché si scrolla e si continua. Magari si entra in una specie di griglia, di rete".
// Un canvas suo (dentro .hero__pin, sopra i busti), una sola scena:
//  - un piano che riempie lo schermo con il video (o, finché il video non c'è, un cromo liquido procedurale dello
//    stesso carattere): onde liquide, caleidoscopio, colori che si separano con la velocità dello scroll;
//  - la rete: un reticolo di nodi e linee in profondità; impulsi di luce corrono lungo le linee, in volo le linee si
//    allungano in scie.
// Lo stato arriva da main.js con set({ vid, kal, dive, fly }), ognuno fra 0 e 1, calcolato dalla timeline in scrub.
import * as THREE from 'three';

const QV = /* glsl */`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;

const QF = /* glsl */`
uniform sampler2D uTex;
uniform float uHas, uTime, uVel, uKal, uWarp, uFade, uAsp, uVAsp, uProg, uRot;
varying vec2 vUv;
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float nz(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * nz(p); p = p * 2.03 + 17.1; a *= .5; } return s; }
// cromo liquido procedurale (stesso carattere del riferimento): bande lucide blu, rosse e bianche che si avvitano
vec3 chrome(vec2 uv) {
  vec2 p = (uv - .5) * vec2(uAsp, 1.) * 2.4;
  float t = uTime * .07 + uProg * 2.2;
  float a = length(p) * .9 - t * 1.4;
  p = mat2(cos(a), -sin(a), sin(a), cos(a)) * p; // il vortice
  vec2 q = vec2(fbm(p + t), fbm(p + vec2(5.2, 1.3) - t));
  vec2 r = vec2(fbm(p + 2.6 * q + vec2(1.7, 9.2) + t * .5), fbm(p + 2.6 * q + vec2(8.3, 2.8) - t * .4));
  float h = fbm(p + 3. * r);
  vec3 B = vec3(.07, .16, .95), R = vec3(1., .12, .26), W = vec3(.97, .97, 1.);
  vec3 c = mix(B, R, smoothstep(.38, .62, r.x + .15 * sin(h * 9.)));
  float st = sin(h * 26. + r.y * 7.);
  c = mix(c, W, smoothstep(.52, .86, h + .25 * st));
  c *= .5 + .5 * smoothstep(-1., .6, st);
  c += pow(max(st, 0.), 30.) * .95;          // il riflesso del cromo
  c = mix(c, vec3(.01, .015, .05), smoothstep(.36, .12, h) * .75);
  return c;
}
vec3 src(vec2 uv) {
  if (uHas < .5) return chrome(uv);
  vec2 s = uAsp > uVAsp ? vec2(1., uVAsp / uAsp) : vec2(uAsp / uVAsp, 1.);
  vec2 v = (uv - .5) * s + .5;
  v = abs(mod(v + 1., 2.) - 1.); // specchio ai bordi (il caleidoscopio e le onde possono uscire dal fotogramma)
  return texture2D(uTex, v).rgb;
}
void main() {
  vec2 uv = vUv;
  float v = clamp(abs(uVel), 0., 2.);
  // caleidoscopio: sei spicchi specchiati attorno al centro, che girano piano
  vec2 p = (uv - .5) * vec2(uAsp, 1.);
  float r = length(p), an = atan(p.y, p.x) + uRot;
  float seg = 6.2831853 / 6.;
  an = mod(an, seg); an = abs(an - seg * .5);
  vec2 k = vec2(cos(an), sin(an)) * r * (1. - .25 * uKal) / vec2(uAsp, 1.) + .5;
  uv = mix(uv, k, uKal);
  // onde liquide: sempre un poco, molto quando si corre
  float w = uWarp * (.006 + v * .02);
  uv += vec2(sin(uv.y * 11. + uTime * 1.3 + uProg * 9.), cos(uv.x * 9. - uTime * 1.1 - uProg * 7.)) * w;
  // separazione dei colori nel verso dello scroll
  vec2 d = vec2(.0025 + v * .018, v * .006);
  vec3 c = vec3(src(uv + d).r, src(uv).g, src(uv - d).b);
  // vignetta e grana
  c *= 1. - smoothstep(.55, 1.15, length((vUv - .5) * vec2(uAsp * .8, 1.)) * 1.25) * .55;
  c += (h21(vUv * 913. + fract(uTime) * 37.) - .5) * .035;
  gl_FragColor = vec4(c * uFade, 1.);
}`;

// rete: linee e nodi, con impulsi di luce che scorrono e scie in volo
const LV = /* glsl */`
attribute vec3 color;
uniform float uTime, uVel, uPr, uSize;
varying vec3 vC;
varying float vD, vP;
void main() {
  vec3 p = position;
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  // scia: i punti più vicini si allungano verso la camera in volo
  mv.z += uVel * .9 * smoothstep(-30., 0., mv.z) * step(.5, uSize);
  vD = -mv.z;
  vP = pow(.5 + .5 * sin(p.z * .45 + p.x * .35 - p.y * .2 + uTime * 2.6), 10.);
  vC = color;
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * uPr * (6. / max(vD, .5)) * (1. + vP * .8);
}`;
const LF = /* glsl */`
uniform float uGrid, uPoint;
varying vec3 vC;
varying float vD, vP;
void main() {
  float a = uGrid * smoothstep(42., 8., vD) * smoothstep(.15, 1.2, vD);
  if (uPoint > .5) { vec2 q = gl_PointCoord - .5; a *= smoothstep(.5, .15, length(q)); }
  vec3 c = vC * (.35 + 1.4 * vP);
  gl_FragColor = vec4(c * a, a);
}`;

export function createOpening({ cv, video, isMobile }) {
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5));
  renderer.setClearColor(0x05060c, 1);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(45, 1, 0.05, 120);
  const DIST = 1 / Math.tan(THREE.MathUtils.degToRad(22.5)); // a questa distanza un piano alto 2 riempie lo schermo

  // il piano del video
  const qu = {
    uTex: { value: null }, uHas: { value: 0 }, uTime: { value: 0 }, uVel: { value: 0 }, uKal: { value: 0 }, uWarp: { value: 1 },
    uFade: { value: 1 }, uAsp: { value: 1 }, uVAsp: { value: 16 / 9 }, uProg: { value: 0 }, uRot: { value: 0 },
  };
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: qu, vertexShader: QV, fragmentShader: QF }));
  scene.add(plane);

  // la rete: un reticolo di nodi (passo 2) in un tunnel lungo z; ogni nodo è legato ai vicini sui tre assi, non a
  // tutti (una rete viva, non una gabbia)
  const NX = isMobile ? 4 : 6, NY = isMobile ? 6 : 4, NZ = isMobile ? 22 : 26, STEP = 2;
  const nodes = [], ncol = [];
  const blue = new THREE.Color('#3d55ff'), red = new THREE.Color('#ff304f'), white = new THREE.Color('#e8ecff');
  const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  const at = (i, j, k) => [(i - (NX - 1) / 2) * STEP + (rnd() - 0.5) * 0.5, (j - (NY - 1) / 2) * STEP + (rnd() - 0.5) * 0.5, -1.5 - k * STEP + (rnd() - 0.5) * 0.6];
  const P = [];
  for (let k = 0; k < NZ; k++) for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    // il centro del tunnel resta libero: lì vola la camera
    const cx = Math.abs(i - (NX - 1) / 2) < 0.6 && Math.abs(j - (NY - 1) / 2) < 0.6;
    const p = at(i, j, k);
    P.push(cx ? null : p);
    if (cx) continue;
    nodes.push(...p);
    const r = rnd();
    ncol.push(...(r < 0.18 ? blue : r < 0.34 ? red : white).toArray());
  }
  const idx = (i, j, k) => P[k * NX * NY + j * NX + i];
  const seg = [], scol = [];
  const link = (a, b, c) => { if (!a || !b) return; seg.push(...a, ...b); scol.push(...c.toArray(), ...c.toArray()); };
  for (let k = 0; k < NZ; k++) for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const a = idx(i, j, k);
    if (!a) continue;
    const c = rnd() < 0.15 ? blue : rnd() < 0.15 ? red : white;
    if (i + 1 < NX && rnd() < 0.8) link(a, idx(i + 1, j, k), c);
    if (j + 1 < NY && rnd() < 0.8) link(a, idx(i, j + 1, k), c);
    if (k + 1 < NZ && rnd() < 0.9) link(a, idx(i, j, k + 1), c);
    if (rnd() < 0.12 && i + 1 < NX && k + 1 < NZ) link(a, idx(i + 1, j, k + 1), c); // qualche diagonale
  }
  const lu = { uTime: qu.uTime, uVel: { value: 0 }, uPr: { value: renderer.getPixelRatio() }, uSize: { value: 0 }, uGrid: { value: 0 }, uPoint: { value: 0 } };
  const mk = (pos, col, size, point) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const u = { ...lu, uSize: { value: size }, uPoint: { value: point ? 1 : 0 } };
    return new THREE.ShaderMaterial({ uniforms: u, vertexShader: LV, fragmentShader: LF, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  };
  const lines = new THREE.LineSegments(new THREE.BufferGeometry(), null);
  lines.geometry.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3));
  lines.geometry.setAttribute('color', new THREE.Float32BufferAttribute(scol, 3));
  lines.material = mk(seg, scol, 0, false);
  const pts = new THREE.Points(new THREE.BufferGeometry(), null);
  pts.geometry.setAttribute('position', new THREE.Float32BufferAttribute(nodes, 3));
  pts.geometry.setAttribute('color', new THREE.Float32BufferAttribute(ncol, 3));
  pts.material = mk(nodes, ncol, isMobile ? 7 : 9, true);
  scene.add(lines, pts);
  const grids = [lines.material, pts.material];

  // video: VideoTexture quando ha dati; tempo guidato da main.js
  let vtex = null, vdur = 0;
  const hookVideo = () => {
    if (!video || vtex) return;
    vtex = new THREE.VideoTexture(video);
    vtex.minFilter = THREE.LinearFilter; vtex.magFilter = THREE.LinearFilter; vtex.generateMipmaps = false; vtex.colorSpace = THREE.NoColorSpace;
    qu.uTex.value = vtex; qu.uHas.value = 1;
    vdur = video.duration || 10;
    if (video.videoWidth) qu.uVAsp.value = video.videoWidth / video.videoHeight;
  };
  if (video) {
    if (video.readyState >= 2) hookVideo();
    else video.addEventListener('loadeddata', hookVideo, { once: true });
    video.addEventListener('error', () => { qu.uHas.value = 0; }, { once: true });
  }

  const st = { vid: 0, kal: 0, dive: 0, fly: 0 };
  let auto = 0;           // >0: il video gira da solo (i primi due secondi)
  let vt = 0, camZ = DIST, lastZ = DIST, vel = 0, svel = 0, last = performance.now(), lastSet = 0, sp = 0;
  const AUTO = 2;         // secondi di partenza automatica
  function resize() {
    const w = cv.clientWidth || window.innerWidth, h = cv.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
    qu.uAsp.value = w / h;
    lu.uPr.value = renderer.getPixelRatio();
    grids.forEach((m) => { m.uniforms.uPr.value = renderer.getPixelRatio(); });
  }
  resize();

  // la partenza: il video gira da solo per AUTO secondi (dopo il caricamento); poi aspetta lo scroll
  function play() {
    auto = performance.now();
    if (video) { try { video.currentTime = 0; const pr = video.play(); if (pr && pr.catch) pr.catch(() => {}); } catch { /* niente */ } }
  }
  function set(s) {
    // il primo scroll ferma la partenza automatica: da lì comanda lo scroll
    if (auto && (Math.abs(s.vid - st.vid) > 1e-4 || s.dive > 0)) stopAuto();
    Object.assign(st, s);
    lastSet = performance.now();
  }
  function stopAuto() {
    if (!auto) return;
    auto = 0;
    if (video) { vt = video.currentTime || 0; video.pause(); }
  }

  function frame(t) {
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    qu.uTime.value = t;
    // tempo del video: AUTO secondi da soli, poi da AUTO alla fine con lo scroll (avvicinamento morbido)
    const dur = vdur || 10;
    if (auto) {
      const e = (now - auto) / 1000;
      sp = Math.min(e, AUTO);
      if (e >= AUTO) { stopAuto(); vt = AUTO; }
    } else {
      const goal = AUTO + (dur - AUTO - 0.05) * st.vid;
      vt += (goal - vt) * Math.min(1, dt * 7);
      sp = vt;
      if (video && vtex && video.paused && Math.abs(video.currentTime - vt) > 1 / 40 && !video.seeking) video.currentTime = vt;
    }
    qu.uProg.value = sp / dur;
    // la camera: ferma davanti al video, poi indietreggia di poco mentre il video si allontana (dive), poi vola nella
    // rete fino al video, che torna a riempire lo schermo (fly)
    const d = st.dive, f = st.fly;
    const ez = (x) => x * x * (3 - 2 * x);
    plane.position.z = -30 * ez(d);
    // allontanandosi il video cresce: in fondo alla rete resta un portale grande, non una cartolina
    const ps = 1 + 2.6 * ez(d);
    plane.scale.set(cam.aspect * ps, ps, 1);
    plane.rotation.y = 0.3 * Math.sin(d * Math.PI) * (isMobile ? 0.5 : 1);
    plane.rotation.z = -0.12 * Math.sin(d * Math.PI);
    camZ = DIST + 1.5 * ez(d) - (DIST + 1.5 + 30 - DIST * 0.9) * (f * f * (1.6 - 0.6 * f));
    cam.position.set(Math.sin(t * 0.35) * 0.25 * d * (1 - f), Math.cos(t * 0.28) * 0.18 * d * (1 - f), camZ);
    cam.lookAt(0, 0, camZ - 10);
    cam.rotation.z += f * f * 0.6;
    // velocità della camera (unità al secondo), per scie e colori separati
    const v = dt > 0 ? (lastZ - camZ) / dt : 0; lastZ = camZ;
    vel += (v - vel) * Math.min(1, dt * 8);
    // velocità dello scroll dentro la fase del video
    const sv = (now - lastSet < 120) ? 1 : 0;
    svel += ((sv * (st.vid > 0 && st.vid < 1 ? 1 : 0)) - svel) * Math.min(1, dt * 4);
    qu.uVel.value = Math.min(2, Math.abs(vel) * 0.04 + svel * 0.5);
    qu.uKal.value = st.kal;
    qu.uRot.value = t * 0.06 + st.vid * 1.2;
    qu.uWarp.value = 1 + d * 1.5;
    qu.uFade.value = 1 - 0.35 * Math.sin(d * Math.PI);
    lu.uVel.value = Math.min(6, Math.abs(vel) * 0.25);
    const g = Math.min(1, d * 1.6) * (1 - Math.max(0, f - 0.85) / 0.15);
    grids.forEach((m) => { m.uniforms.uGrid.value = g; m.uniforms.uVel.value = lu.uVel.value; });
    lines.visible = pts.visible = g > 0.001;
    renderer.render(scene, cam);
  }

  return { frame, set, play, stopAuto, resize, get auto() { return !!auto; } };
}
