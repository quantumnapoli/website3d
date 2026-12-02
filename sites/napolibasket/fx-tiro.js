// Tiro da tre: un pallone olografico a puntini parte da dietro l'arco e lo scroll ne guida la parabola
// (fisica vera, con backspin) fino a un canestro 3D al neon. Quando entra la retina fa "ciuff":
// si allarga attorno al pallone, si allunga e rimbalza a molla; lampo, scintille e suono.
// Canvas WebGL proprio, renderizzato solo mentre la sezione è a schermo.
import { THREE, gsap, ScrollTrigger, reducedMotion, isMobile } from './_shared/engine/core.js';
import { whoosh, audioContext, isRunning, soundOn } from './sound.js';

const CYAN = new THREE.Color(0x2bbcf0);

export function initTiro() {
  const root = document.getElementById('tiro');
  if (!root) return;

  // ---------------- DOM ----------------
  root.innerHTML = `
    <div class="fx-tiro__pin">
      <canvas class="fx-tiro__gl" aria-hidden="true"></canvas>
      <div class="fx-tiro__copy">
        <p class="kicker kicker--spaced">Da tre punti</p>
        <h2 class="fx-tiro__title">Tutto in<br>un <em>tiro</em></h2>
      </div>
      <p class="fx-tiro__ciuff" aria-hidden="true">Ciuff<em>.</em></p>
      <span class="fx-tiro__flash" aria-hidden="true"></span>
    </div>`;
  const pin = root.querySelector('.fx-tiro__pin');
  const canvas = root.querySelector('.fx-tiro__gl');
  const flashEl = root.querySelector('.fx-tiro__flash');
  const ciuff = root.querySelector('.fx-tiro__ciuff');

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { root.classList.add('is-static'); return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5));
  renderer.setClearColor(0x000000, 0);
  const PR = renderer.getPixelRatio();

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(isMobile ? 42 : 35, 1, 0.1, 100);

  // ---------------- inquadratura (desktop: tiro da sinistra a destra; mobile: dal basso verso l'alto) ----------------
  const L = isMobile
    ? { cam: [0, 0.6, 15], look: [0, 0.2, 0], start: [-1.25, -4.1, 0], hoop: [0.75, 2.35, 0], peak: 2.6, rotY: -0.95, floor: -5.4, arcR: 6.2 }
    : { cam: [0, 1.3, 11.2], look: [0, -0.1, 0], start: [-4.7, -2.6, 0], hoop: [3.7, 1.25, 0], peak: 2.5, rotY: -0.62, floor: -3.9, arcR: 8.2 };
  camera.position.set(...L.cam);
  camera.lookAt(...L.look);

  const RIM = 0.62, BALL = 0.47;
  const S = new THREE.Vector3(...L.start), H = new THREE.Vector3(...L.hoop);

  // parabola: y lineare + "gobba" simmetrica (equivale a un moto uniformemente accelerato in t)
  // t = 0 → mani del tiratore, t = 1 → centro del ferro, t > 1 → il pallone attraversa la retina
  const posAt = (t, out = new THREE.Vector3()) => {
    if (t <= 1) {
      out.set(S.x + (H.x - S.x) * t, S.y + (H.y - S.y) * t + 4 * L.peak * t * (1 - t), 0);
    } else {
      // dopo il ferro: cade quasi in verticale (l'arco lo ha fatto scendere ripido) e rallenta nella retina
      const u = t - 1;
      out.set(H.x + (H.x - S.x) * 0.06 * u, H.y - u * 9.0, 0);
    }
    return out;
  };

  // ---------------- texture morbida per i puntini ----------------
  const dot = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();

  // ---------------- pallone: sfera di puntini + cuciture al neon ----------------
  const ball = new THREE.Group();
  scene.add(ball);
  const NP = isMobile ? 900 : 1600;
  const bp = new Float32Array(NP * 3), bs = new Float32Array(NP);
  for (let i = 0; i < NP; i++) {
    // distribuzione di Fibonacci: puntini equidistanti
    const y = 1 - (i + 0.5) / NP * 2, r = Math.sqrt(1 - y * y), th = i * 2.39996323;
    bp.set([Math.cos(th) * r * BALL, y * BALL, Math.sin(th) * r * BALL], i * 3);
    bs[i] = Math.random();
  }
  const ballGeo = new THREE.BufferGeometry();
  ballGeo.setAttribute('position', new THREE.BufferAttribute(bp, 3));
  ballGeo.setAttribute('aSeed', new THREE.BufferAttribute(bs, 1));
  const ballU = { uTime: { value: 0 }, uPR: { value: PR }, uAlpha: { value: 1 }, uGlow: { value: 0 }, uTex: { value: dot } };
  const ballPts = new THREE.Points(ballGeo, new THREE.ShaderMaterial({
    uniforms: ballU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      attribute float aSeed; uniform float uTime, uPR, uAlpha, uGlow; varying float vA; varying vec3 vC;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        // i puntini sul bordo (visti di taglio) brillano di più: effetto fresnel olografico
        vec3 n = normalize(normalMatrix * normalize(position));
        float rim = 1.0 - abs(n.z);
        float tw = 0.65 + 0.35 * sin(uTime * 3.0 + aSeed * 40.0);
        vA = uAlpha * (0.35 + rim * 0.9) * tw * (1.0 + uGlow);
        vC = mix(vec3(0.17, 0.74, 0.94), vec3(0.85, 0.97, 1.0), rim * 0.6 + aSeed * 0.25);
        gl_PointSize = (70.0 + aSeed * 50.0) * uPR / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uTex; varying float vA; varying vec3 vC;
      void main(){ float a = texture2D(uTex, gl_PointCoord).a; gl_FragColor = vec4(vC * a * vA, a * vA); }`,
  }));
  ball.add(ballPts);

  // cuciture del pallone: due cerchi massimi (piani x=0 e y=0) + due cerchi minori (piani x=±0.62)
  const seamPts = [];
  const circle = (fn, n = 72) => { for (let i = 0; i < n; i++) { seamPts.push(fn(i / n * Math.PI * 2), fn((i + 1) / n * Math.PI * 2)); } };
  const R1 = BALL * 1.01;
  circle((a) => new THREE.Vector3(0, Math.cos(a) * R1, Math.sin(a) * R1));
  circle((a) => new THREE.Vector3(Math.cos(a) * R1, 0, Math.sin(a) * R1));
  for (const sx of [-0.62, 0.62]) {
    const rr = Math.sqrt(1 - sx * sx) * R1;
    circle((a) => new THREE.Vector3(sx * R1, Math.cos(a) * rr, Math.sin(a) * rr));
  }
  const seams = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(seamPts),
    new THREE.LineBasicMaterial({ color: 0xbff0ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
  ball.add(seams);

  // alone del pallone
  const haloMat = new THREE.SpriteMaterial({ map: dot, color: CYAN, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
  const halo = new THREE.Sprite(haloMat);
  halo.scale.setScalar(BALL * 5);
  ball.add(halo);

  // ---------------- scia: puntini lungo tutta la traiettoria, accesi fin dove è arrivato il pallone ----------------
  const NT = isMobile ? 70 : 110;
  const tp = new Float32Array(NT * 3), tt = new Float32Array(NT);
  const tmp = new THREE.Vector3();
  for (let i = 0; i < NT; i++) {
    const t = i / (NT - 1);
    posAt(t, tmp); tp.set([tmp.x, tmp.y, tmp.z], i * 3); tt[i] = t;
  }
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(tp, 3));
  trailGeo.setAttribute('aT', new THREE.BufferAttribute(tt, 1));
  const trailU = { uT: { value: 0 }, uPR: { value: PR }, uTex: { value: dot }, uFade: { value: 1 } };
  const trail = new THREE.Points(trailGeo, new THREE.ShaderMaterial({
    uniforms: trailU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      attribute float aT; uniform float uT, uPR, uFade; varying float vA;
      void main(){
        float d = uT - aT;
        // dietro al pallone: scia brillante che si spegne in un tratteggio tenue che resta sulla traiettoria
        vA = d < 0.0 ? 0.0 : (0.5 + 0.9 * exp(-d * 9.0)) * uFade;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = (90.0 + 160.0 * exp(-d * 14.0)) * uPR / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uTex; varying float vA;
      void main(){ float a = texture2D(uTex, gl_PointCoord).a; gl_FragColor = vec4(vec3(0.55, 0.9, 1.0) * a * vA, a * vA); }`,
  }));
  trail.frustumCulled = false;
  scene.add(trail);

  // ---------------- canestro olografico ----------------
  const hoop = new THREE.Group();
  hoop.position.copy(H);
  hoop.rotation.y = L.rotY;
  scene.add(hoop);
  const neon = (pts, opacity = 0.9, color = 0x8fe6ff) => new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  // tabellone sul piano YZ, dietro al ferro (x positivo = lontano dal tiratore)
  const BX = RIM + 0.22, BW = 1.45, BT = 1.05, BB = -0.32;
  const rect = (x, y0, y1, z0, z1) => [V(x, y0, z0), V(x, y0, z1), V(x, y0, z1), V(x, y1, z1), V(x, y1, z1), V(x, y1, z0), V(x, y1, z0), V(x, y0, z0)];
  const boardLines = [
    ...rect(BX, BB, BT, -BW, BW), ...rect(BX + 0.02, BB + 0.03, BT - 0.03, -BW + 0.03, BW - 0.03),
    ...rect(BX - 0.01, 0.02, 0.5, -0.4, 0.4),
  ];
  const board = neon(boardLines, 0.95, 0xbff4ff);
  hoop.add(board);
  // vetro del tabellone: velo ciano appena percepibile con griglia
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(BW * 2, BT - BB),
    new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  glass.rotation.y = Math.PI / 2; glass.position.set(BX + 0.01, (BT + BB) / 2, 0);
  hoop.add(glass);
  // supporto: braccio e palo che scende fino al pavimento
  const floorY = L.floor - H.y;
  hoop.add(neon([V(BX, 0.2, 0), V(BX + 0.6, 0.2, 0), V(BX + 0.6, 0.2, 0), V(BX + 0.6, floorY, 0), V(BX + 0.6, -0.2, 0.0), V(BX, -0.1, 0)], 0.5));
  // ferro: tre anelli sovrapposti per dare spessore e un tubo pieno
  const rimMat = new THREE.MeshBasicMaterial({ color: 0x9ff0ff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
  const rimMesh = new THREE.Mesh(new THREE.TorusGeometry(RIM, 0.028, 8, 64), rimMat);
  rimMesh.rotation.x = Math.PI / 2;
  hoop.add(rimMesh);
  const rimGlow = new THREE.Mesh(new THREE.TorusGeometry(RIM, 0.09, 8, 64),
    new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false }));
  rimGlow.rotation.x = Math.PI / 2;
  hoop.add(rimGlow);
  hoop.add(neon([V(RIM, 0, 0), V(BX, 0, 0)], 0.8));

  // retina: anelli che si stringono verso il basso, collegati a rombi; i vertici si ricalcolano a ogni frame
  const RINGS = 7, PER = 16, NET_H = 0.95;
  const netGeo = new THREE.BufferGeometry();
  const netSegs = RINGS * PER * 2 + (RINGS - 1) * PER * 2; // diagonali + anello in fondo
  const netPos = new Float32Array(netSegs * 2 * 3);
  netGeo.setAttribute('position', new THREE.BufferAttribute(netPos, 3));
  const net = new THREE.LineSegments(netGeo, new THREE.LineBasicMaterial({ color: 0xdff8ff, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
  net.frustumCulled = false;
  hoop.add(net);
  const ringV = Array.from({ length: RINGS }, () => Array.from({ length: PER }, () => new THREE.Vector3()));

  // pavimento: arco dei tre punti tratteggiato + linea di fondo, nel piano del pavimento sotto il canestro
  const floorPts = [];
  const fy = L.floor;
  const base = new THREE.Vector3(H.x + Math.cos(L.rotY) * 0.0, fy, 0);
  for (let i = 0; i < 90; i += 2) {
    const a0 = Math.PI / 2 + (i / 90) * Math.PI, a1 = Math.PI / 2 + ((i + 1) / 90) * Math.PI;
    // arco centrato sotto il ferro, aperto verso il tiratore (ruotato come il canestro)
    const p0 = V(Math.cos(a0) * L.arcR, 0, Math.sin(a0) * L.arcR).applyAxisAngle(V(0, 1, 0), L.rotY).add(base);
    const p1 = V(Math.cos(a1) * L.arcR, 0, Math.sin(a1) * L.arcR).applyAxisAngle(V(0, 1, 0), L.rotY).add(base);
    floorPts.push(p0, p1);
  }
  const floor = neon(floorPts, 0.35);
  scene.add(floor);
  // griglia di puntini sul pavimento (il parquet olografico)
  const fg = [];
  for (let x = -14; x <= 14; x += 0.9) for (let z = -10; z <= 4; z += 0.9) fg.push(x, fy, z);
  const floorDots = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(fg, 3)),
    new THREE.PointsMaterial({ color: CYAN, size: 0.09, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, map: dot }));
  scene.add(floorDots);

  // ---------------- scintille del canestro ----------------
  const NS = isMobile ? 260 : 520;
  const sp = new Float32Array(NS * 3), ss = new Float32Array(NS);
  for (let i = 0; i < NS; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.random();
    sp.set([Math.cos(a) * r, -0.2 - Math.random(), Math.sin(a) * r], i * 3); ss[i] = Math.random();
  }
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  sparkGeo.setAttribute('aSeed', new THREE.BufferAttribute(ss, 1));
  const sparkU = { uB: { value: 0 }, uPR: { value: PR }, uTex: { value: dot }, uC: { value: H.clone() } };
  const sparks = new THREE.Points(sparkGeo, new THREE.ShaderMaterial({
    uniforms: sparkU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      attribute float aSeed; uniform float uB, uPR; uniform vec3 uC; varying float vA;
      void main(){
        float b = uB;
        // fontana: si aprono a raggiera dal ferro, salgono un attimo e ricadono
        vec3 dir = vec3(position.x, 0.0, position.z);
        vec3 p = uC + dir * (0.6 + b * (2.2 + aSeed * 2.8));
        p.y += (1.2 + aSeed * 1.6) * b - 3.2 * b * b + position.y * 0.15;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vA = b > 0.001 && b < 0.999 ? pow(1.0 - b, 1.1) * 1.6 : 0.0;
        gl_PointSize = (110.0 + aSeed * 150.0) * uPR * (1.0 - b * 0.6) / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uTex; varying float vA;
      void main(){ float a = texture2D(uTex, gl_PointCoord).a; gl_FragColor = vec4(mix(vec3(0.17,0.74,0.94), vec3(1.0), a) * a * vA, a * vA); }`,
  }));
  sparks.frustumCulled = false;
  scene.add(sparks);

  // ---------------- stato ----------------
  const st = { t: 0, intro: 0, out: 0 };
  let swishAt = -10;       // istante del "ciuff" (secondi)
  let scored = false;
  const clock = new THREE.Clock();
  const ballPos = new THREE.Vector3(), ballLocal = new THREE.Vector3();
  let spin = 0;

  function buildNet(now) {
    // posizione del pallone nel riferimento del canestro
    ballLocal.copy(ballPos); hoop.worldToLocal(ballLocal);
    const since = now - swishAt;
    const wob = since > 0 && since < 3 ? Math.exp(-since * 2.6) : 0;
    for (let k = 0; k < RINGS; k++) {
      const f = k / (RINGS - 1);
      let r = RIM * (1 - 0.42 * f);
      let y = -f * NET_H;
      // il pallone dentro la retina la allarga (non la attraversa) e la trascina giù
      const dy = ballLocal.y - y;
      const near = Math.exp(-dy * dy * 9) * Math.exp(-(ballLocal.x * ballLocal.x + ballLocal.z * ballLocal.z) * 2);
      r = Math.max(r, r + (BALL * 1.08 - r) * near);
      y -= near * 0.22 * f;
      // "ciuff": molla smorzata che fa respirare e allungare la retina dopo il canestro
      r *= 1 + 0.16 * wob * Math.sin(since * 16 - f * 3.2);
      y -= 0.28 * wob * f * (0.6 + 0.4 * Math.sin(since * 11 - f * 2));
      for (let j = 0; j < PER; j++) {
        // gli anelli dispari sono sfalsati di mezzo passo: così le diagonali formano i rombi
        const a = ((j + (k % 2) * 0.5) / PER) * Math.PI * 2 + wob * 0.25 * Math.sin(since * 9 + j) * f;
        ringV[k][j].set(Math.cos(a) * r, y, Math.sin(a) * r);
      }
    }
    let o = 0;
    const put = (a, b) => { netPos[o++] = a.x; netPos[o++] = a.y; netPos[o++] = a.z; netPos[o++] = b.x; netPos[o++] = b.y; netPos[o++] = b.z; };
    for (let k = 0; k < RINGS - 1; k++) {
      for (let j = 0; j < PER; j++) {
        const a = ringV[k][j];
        const b1 = ringV[k + 1][(k % 2) ? (j + 1) % PER : j];
        const b2 = ringV[k + 1][(k % 2) ? j : (j - 1 + PER) % PER];
        put(a, b1); put(a, b2);
      }
    }
    // anello di fondo (e i segmenti avanzati restano a zero, sovrapposti: invisibili)
    for (let j = 0; j < PER; j++) put(ringV[RINGS - 1][j], ringV[RINGS - 1][(j + 1) % PER]);
    while (o < netPos.length) netPos[o++] = 0;
    netGeo.attributes.position.needsUpdate = true;
    net.material.opacity = 0.75 + wob * 0.25;
  }

  // suono del "ciuff": rumore filtrato che scorre verso l'alto (retina) + un tonfo morbido
  function swishSound() {
    whoosh(1, 0.7);
    if (!soundOn() || !isRunning()) return;
    const ctx = audioContext();
    const t = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.5);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const hp = ctx.createBiquadFilter(); hp.type = 'bandpass'; hp.Q.value = 0.8;
    hp.frequency.setValueAtTime(1800, t); hp.frequency.exponentialRampToValueAtTime(6500, t + 0.25);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    src.connect(hp).connect(g).connect(ctx.destination);
    src.start(t); src.stop(t + 0.5);
  }

  function score(now) {
    swishAt = now;
    gsap.fromTo(sparkU.uB, { value: 0 }, { value: 1, duration: 1.6, ease: 'power2.out' });
    gsap.fromTo(flashEl, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.08, ease: 'power2.out', overwrite: true });
    gsap.to(flashEl, { autoAlpha: 0, duration: 0.7, delay: 0.08, ease: 'power2.in' });
    gsap.fromTo(rimMat, { opacity: 1 }, { opacity: 0.95, duration: 0.6 });
    gsap.fromTo(rimGlow.material, { opacity: 0.9 }, { opacity: 0.18, duration: 1.2, ease: 'power2.out' });
    gsap.fromTo(board.material, { opacity: 1 }, { opacity: 0.95, duration: 0.5 });
    gsap.fromTo(glass.material, { opacity: 0.4 }, { opacity: 0.07, duration: 1, ease: 'power2.out' });
    gsap.fromTo(pin, { x: 0 }, { keyframes: { x: [0, -8, 6, -3, 0] }, duration: 0.3 });
    swishSound();
  }

  // posizione del lampo DOM sul ferro (in percentuale dello schermo)
  const projFlash = () => {
    const p = H.clone().project(camera);
    flashEl.style.setProperty('--fx', `${(p.x * 0.5 + 0.5) * 100}%`);
    flashEl.style.setProperty('--fy', `${(-p.y * 0.5 + 0.5) * 100}%`);
  };

  function resize() {
    const w = pin.clientWidth, h = pin.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    projFlash();
  }
  resize();
  window.addEventListener('resize', resize);

  function frame() {
    const now = clock.getElapsedTime();
    const t = st.t;
    posAt(t, ballPos);
    ball.position.copy(ballPos);
    // backspin: rotazione all'indietro proporzionale alla strada fatta
    spin = t * 9.5;
    ball.rotation.set(0.35, 0.4, spin);
    // il pallone si accende all'inizio e si spegne mentre esce dalla retina
    const vis = st.intro * (t > 1.08 ? Math.max(0, 1 - (t - 1.08) / 0.1) : 1);
    ballU.uAlpha.value = vis;
    ballU.uTime.value = now;
    ballU.uGlow.value = Math.max(0, 1 - (now - swishAt) * 1.5) * 1.5;
    seams.material.opacity = 0.85 * vis;
    haloMat.opacity = 0.55 * vis;
    ball.visible = vis > 0.001;
    trailU.uT.value = Math.min(t, 1);
    trailU.uFade.value = st.intro * (1 - st.out * 0.6);
    buildNet(now);
    // il canestro "respira" piano
    rimGlow.scale.setScalar(1 + Math.sin(now * 2) * 0.02);
    // il "ciuff" scatta quando il pallone supera il ferro scendendo; si riarma se si torna indietro
    if (!scored && t >= 1.0) { scored = true; if (!reducedMotion) score(now); }
    if (scored && t < 0.95) scored = false;
    renderer.render(scene, camera);
  }

  // ---------------- render solo a schermo ----------------
  let running = false, raf = 0;
  const loop = () => { frame(); raf = requestAnimationFrame(loop); };
  const setRun = (on) => {
    if (on === running) return;
    running = on;
    if (on) { clock.getDelta(); loop(); } else cancelAnimationFrame(raf);
  };

  if (reducedMotion) {
    // stato finale statico: traiettoria disegnata, pallone nel canestro, scritta visibile
    st.t = 1; st.intro = 1;
    gsap.set(ciuff, { autoAlpha: 1 });
    frame();
    return;
  }

  new IntersectionObserver((es) => es.forEach((e) => setRun(e.isIntersecting)), { rootMargin: '10% 0px' }).observe(root);

  // ---------------- timeline guidata dallo scroll ----------------
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: root, start: 'top top', end: 'bottom bottom', scrub: 0.7, invalidateOnRefresh: true, onRefresh: resize },
  });
  tl.fromTo(st, { intro: 0 }, { intro: 1, duration: 0.06 }, 0)
    .fromTo('.fx-tiro__copy > *', { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.02, duration: 0.06, ease: 'power3.out' }, 0)
    // il volo: un po' più lento in cima alla parabola (power1.inOut sul tempo = sospensione all'apice)
    .fromTo(st, { t: 0 }, { t: 1, duration: 0.62, ease: 'power1.inOut' }, 0.08)
    .fromTo('.fx-tiro__copy', { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -30, duration: 0.06 }, 0.6)
    // attraversa la retina e rallenta
    .fromTo(st, { t: 1 }, { t: 1.2, duration: 0.12, ease: 'power2.out', immediateRender: false }, 0.7)
    .fromTo(ciuff, { autoAlpha: 0, scale: 0.6, skewX: -18, filter: 'blur(12px)' },
      { autoAlpha: 1, scale: 1, skewX: 0, filter: 'blur(0px)', duration: 0.07, ease: 'back.out(2)' }, 0.71)
    .fromTo(st, { out: 0 }, { out: 1, duration: 0.12, immediateRender: false }, 0.86)
    .to({}, { duration: 0.02 }, 0.98);
}
