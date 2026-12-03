// Lotteria dei rigori contro gli ospiti, sotto la Curva B.
// Si alterna: prima tiri tu (dalla visuale dietro al pallone), poi sei tu il portiere (in prima persona dalla porta).
// - Al tiro: trascina il dito/il mouse verso la porta e lascia. Direzione = mira, lunghezza = altezza,
//   velocità del gesto = potenza (troppa potenza = pallone che si alza), curva del gesto = effetto
//   (il pallone parte in una direzione e piega: il portiere legge la partenza e si fa ingannare).
//   Un tocco sulla porta tira lì con potenza media e un po' d'imprecisione.
// - In porta: tocca il punto dove tuffarti. Chi si muove prima del calcio viene letto dal rigorista.
// Cinque rigori a testa, poi a oltranza. Fisica semplice ma coerente: gravità, effetto, pali e traversa, rete che si gonfia.
import * as THREE from 'three';

const G = 9.81, BALL_R = 0.11, POST_Z = 3.66, BAR_Y = 2.44, POST_R = 0.06;
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const rnd = (a, b) => a + Math.random() * (b - a);
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

/* ---------------------------------------------------------------- figure */
// Omino stilizzato ma leggibile: bacino, busto, testa, braccia (con guanti per il portiere), gambe con scarpini.
// Davanti = +x locale. Gruppi separati per animare: root (posizione e tuffo) > face (direzione) > parti.
function makeFigure({ shirt, shorts, socks, skin = '#c99b78', hair = '#2a1d14', gloves = null }) {
  const M = (c, r = 0.75) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  const mShirt = M(shirt), mShorts = M(shorts), mSocks = M(socks), mSkin = M(skin, 0.8), mHair = M(hair, 0.9), mBoot = M('#15171c', 0.5);
  const root = new THREE.Group(), face = new THREE.Group(); root.add(face);
  const hips = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.4), mShorts); hips.position.y = 0.95;
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.4, 4, 12), mShirt); torso.position.y = 1.3; torso.scale.set(0.85, 1, 1.25);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.1, 8), mSkin); neck.position.y = 1.6;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), mSkin); head.position.y = 1.73;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), mHair); cap.position.y = 1.745; cap.rotation.z = 0.25;
  face.add(hips, torso, neck, head, cap);
  const legs = [], arms = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(0, 0.92, s * 0.11);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.36, 4, 8), mShorts); thigh.position.y = -0.2;
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.36, 4, 8), mSocks); shin.position.y = -0.58;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.1), mBoot); boot.position.set(0.05, -0.86, 0);
    leg.add(thigh, shin, boot); face.add(leg); legs.push(leg);
    const arm = new THREE.Group(); arm.position.set(0, 1.5, s * 0.25);
    const up = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.24, 4, 8), mShirt); up.position.y = -0.16;
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.22, 4, 8), gloves ? mShirt : mSkin); fore.position.y = -0.44;
    arm.add(up, fore);
    if (gloves) {
      const gl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.17, 0.14), M(gloves, 0.6)); gl.position.y = -0.64; arm.add(gl);
    } else {
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), mSkin); hand.position.y = -0.6; arm.add(hand);
    }
    face.add(arm); arms.push(arm);
  }
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  /** braccia: angolo di apertura laterale (0 = lungo i fianchi, PI = sopra la testa) */
  const setArms = (a0, a1 = a0) => { arms[0].rotation.x = a0; arms[1].rotation.x = -a1; };
  return { root, face, legs, arms, setArms };
}

/* ---------------------------------------------------------------- rete */
// Rete con maglie disegnate nello shader; la parete di fondo si gonfia dove entra il pallone.
function makeNet(goalX) {
  const uniforms = { uHit: { value: new THREE.Vector2(0, 1) }, uT: { value: 99 }, uAmp: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `
      uniform vec2 uHit; uniform float uT; uniform float uAmp; uniform float uRipple;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float d = distance(p.xy, uHit);
        float w = uAmp * uRipple * exp(-d * d * 1.6) * exp(-uT * 2.2) * cos(uT * 13.0 - d * 4.0);
        p.z += max(w, -0.1 * uAmp);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `
      varying vec2 vUv; uniform vec2 uCells;
      void main() {
        vec2 g = abs(fract(vUv * uCells) - 0.5);
        float l = 1.0 - smoothstep(0.38, 0.47, max(g.x, g.y));
        if (l < 0.02) discard;
        gl_FragColor = vec4(vec3(0.95), l * 0.55);
      }`,
  });
  const grp = new THREE.Group();
  const part = (w, h, cells, ripple) => {
    const m = mat.clone();
    m.uniforms = { ...uniforms, uCells: { value: new THREE.Vector2(w / 0.12, h / 0.12) }, uRipple: { value: ripple ? 1 : 0 } };
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h, ripple ? 60 : 1, ripple ? 22 : 1), m);
  };
  const back = part(7.32, BAR_Y, 0, true); back.rotation.y = Math.PI / 2; back.position.set(goalX + 2, BAR_Y / 2, 0);
  const top = part(2, 7.32, 0, false); top.rotation.x = -Math.PI / 2; top.position.set(goalX + 1, BAR_Y, 0);
  const sides = [-1, 1].map((s) => { const m = part(2, BAR_Y, 0, false); m.position.set(goalX + 1, BAR_Y / 2, s * POST_Z); return m; });
  grp.add(back, top, ...sides);
  // il piano di fondo è ruotato di 90°: z locale = -z mondo, x locale = y del punto colpito… conversione nel colpo
  function hit(z, y) { uniforms.uHit.value.set(-z, y - BAR_Y / 2); uniforms.uT.value = 0; uniforms.uAmp.value = 0.55; }
  function update(dt) { uniforms.uT.value += dt; }
  return { group: grp, hit, update };
}

/* ---------------------------------------------------------------- pallone */
function makeBall() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#f6f6f2'; g.fillRect(0, 0, 512, 256);
  g.fillStyle = '#0d2a4a';
  for (let i = 0; i < 14; i++) {
    const x = (i % 7) * 76 + (Math.floor(i / 7) ? 38 : 0) + 18, y = Math.floor(i / 7) * 128 + 64;
    g.beginPath(); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 - Math.PI / 2; g.lineTo(x + Math.cos(a) * 22, y + Math.sin(a) * 22); } g.fill();
  }
  g.strokeStyle = '#37b6ea'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 128); g.lineTo(512, 128); g.stroke();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 28, 18), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 }));
  ball.castShadow = true;
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.16, 24), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.4, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  return { ball, shadow };
}

/* ---------------------------------------------------------------- gioco */
export function createPenalty({ goalX = 52.5, camera, hitEl, roster = [], onEvent = () => {} }) {
  const group = new THREE.Group(); group.visible = false;
  const spot = new THREE.Vector3(goalX - 11, BALL_R, 0);
  const { ball, shadow } = makeBall();
  const net = makeNet(goalX);
  // portiere ospite (maglia verde lime) e rigorista ospite (maglia bianca)
  const keeper = makeFigure({ shirt: '#b8f03a', shorts: '#1b2a12', socks: '#b8f03a', gloves: '#f5f5f5', hair: '#3a2a1a' });
  keeper.face.rotation.y = Math.PI; // guarda verso il dischetto
  const kicker = makeFigure({ shirt: '#f2f2f2', shorts: '#1c2440', socks: '#f2f2f2', skin: '#8d5a3c', hair: '#120c08' });
  // guanti del giocatore quando è in porta (agganciati alla camera)
  const gloveMat = new THREE.MeshStandardMaterial({ color: '#f4f6f8', roughness: 0.55 });
  const palmMat = new THREE.MeshStandardMaterial({ color: '#37b6ea', roughness: 0.5 });
  const cuffMat = new THREE.MeshStandardMaterial({ color: '#0d1b2e', roughness: 0.6 });
  const gloves = new THREE.Group();
  for (const s of [-1, 1]) {
    // guanto: dorso arrotondato, palmo azzurro, quattro dita e pollice, polsino scuro
    const gl = new THREE.Group();
    const back = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.05, 4, 10), gloveMat); back.scale.set(1.35, 1, 0.55);
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.07, 0.006), palmMat); palm.position.z = -0.02;
    gl.add(back, palm);
    for (let f = 0; f < 4; f++) {
      const fi = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.045, 3, 6), gloveMat);
      fi.position.set((f - 1.5) * 0.022, 0.07 + (f === 1 || f === 2 ? 0.006 : 0), 0); gl.add(fi);
    }
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.035, 3, 6), gloveMat); thumb.position.set(-s * 0.05, 0.0, -0.005); thumb.rotation.z = s * 0.8; gl.add(thumb);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.042, 0.04, 12), cuffMat); cuff.position.y = -0.06; gl.add(cuff);
    gl.userData.s = s; gloves.add(gl);
  }
  gloves.visible = false;
  camera.add(gloves);
  group.add(ball, shadow, net.group, keeper.root, kicker.root);

  // tiratori del Napoli nell'ordine del gioco (non è l'ordine ufficiale della squadra) e portiere
  const byNum = Object.fromEntries(roster.map((p) => [p.numero, p]));
  const order = [11, 8, 19, 21, 7, 70, 99, 68, 22, 20, 26, 27, 6, 4, 17].map((n) => byNum[n]).filter(Boolean);
  const shooters = order.length ? order : [{ numero: 10, cognome: 'Napoli' }];
  const napoliGK = roster.find((p) => p.ruolo === 'POR') || { numero: 1, cognome: 'Napoli' };

  const st = {
    phase: 'idle', round: 0, home: [], away: [],
    goals: 0, saves: 0, misses: 0, parate: 0, // per i test: esiti dei tuoi tiri e le tue parate
    t: 0, v: new THREE.Vector3(), curve: 0, result: null, crossed: false, slow: 1, shake: 0,
    gk: { dive: 0, side: 0, start: 0, tz: 0, ty: 1, feet: 0, stay: false },
    me: { dive: -1, tz: 0, ty: 1.2, early: false },
    run: 0, kickAt: 1.15, aimAI: null,
  };
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), blend = { k: 1, from: new THREE.Vector3(), fromQ: new THREE.Quaternion() };
  const tmpQ = new THREE.Quaternion(), tmpM = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0);
  // vettori di lavoro riusati a ogni fotogramma (niente allocazioni nel ciclo)
  const runFrom = new THREE.Vector3(), runTo = new THREE.Vector3(), rollQ = new THREE.Quaternion(), zAxis = new THREE.Vector3(0, 0, 1);
  let fovBase = 42;
  // i tasti si suggeriscono solo dove c'è una tastiera (puntatore fine)
  const KEYS = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- HUD (tabellone, suggerimento, scia del gesto) ---------- */
  const host = hitEl.parentElement;
  const hud = document.createElement('div'); hud.className = 'pk'; hud.hidden = true;
  hud.innerHTML = `
    <div class="pk__board" aria-live="polite">
      <div class="pk__row"><b>Napoli</b><span class="pk__dots" data-side="home"></span><em data-score="home">0</em></div>
      <div class="pk__row"><b>Ospiti</b><span class="pk__dots" data-side="away"></span><em data-score="away">0</em></div>
    </div>
    <div class="pk__foot"><p class="pk__who" id="pk-who"></p><p class="pk__hint" id="pk-hint"></p></div>
    <div class="pk__end" hidden><p class="pk__final"></p><button type="button" class="mini mini--on" data-act="again">Rigioca</button></div>`;
  host.appendChild(hud);
  const trail = document.createElement('canvas'); trail.className = 'pk__trail'; host.appendChild(trail);
  const tctx = trail.getContext('2d');
  const $h = (s) => hud.querySelector(s);
  hud.querySelector('[data-act="again"]').addEventListener('click', () => start());

  function renderBoard() {
    for (const side of ['home', 'away']) {
      const arr = st[side], n = Math.max(5, arr.length + (arr.length >= 5 ? 0 : 0));
      const cells = [];
      for (let i = 0; i < Math.max(n, st.home.length, st.away.length); i++) {
        const r = arr[i];
        cells.push(`<i class="${r === 'g' ? 'is-g' : r ? 'is-x' : ''}"></i>`);
      }
      $h(`[data-side="${side}"]`).innerHTML = cells.join('');
      $h(`[data-score="${side}"]`).textContent = arr.filter((r) => r === 'g').length;
    }
  }
  const hint = (who, text) => { $h('#pk-who').textContent = who; $h('#pk-hint').textContent = text; };

  /* ---------- camera ---------- */
  function setCam(pos, look, fov, dur = 0.9) {
    blend.from.copy(camera.position); blend.fromQ.copy(camera.quaternion); blend.k = dur > 0 ? 0 : 1; blend.dur = dur;
    camPos.copy(pos); camLook.copy(look); fovBase = fov;
  }
  const portrait = () => camera.aspect < 1;
  function shooterCam(dur) {
    setCam(new THREE.Vector3(spot.x - 3.4, 1.45, 0), new THREE.Vector3(goalX, 1.05, 0), portrait() ? 62 : 40, dur);
  }
  function keeperCam(dur) {
    setCam(new THREE.Vector3(goalX - 0.35, 1.62, 0), new THREE.Vector3(spot.x, 0.7, 0), portrait() ? 82 : 66, dur);
  }

  /* ---------- fasi ---------- */
  function placeBall() {
    ball.position.copy(spot); ball.rotation.set(0, 0, 0); st.v.set(0, 0, 0); st.curve = 0; st.crossed = false; st.result = null; st.t = 0; st.slow = 1;
  }
  function resetKeeper() {
    const g = st.gk; g.dive = 0; g.side = 0; g.stay = false; g.feet = 0;
    keeper.root.position.set(goalX - 0.2, 0, 0); keeper.root.rotation.set(0, 0, 0);
  }
  function start() {
    clearTimeout(st.timer);
    st.round = 0; st.home = []; st.away = []; st.goals = st.saves = st.misses = st.parate = 0;
    hud.hidden = false; group.visible = true; $h('.pk__end').hidden = true;
    renderBoard();
    beginShot(1.4);
    onEvent('start');
  }
  function beginShot(dur = 1.1) {
    st.phase = 'aim'; placeBall(); resetKeeper(); st.wood = false; st.res0 = null;
    kicker.root.visible = false; keeper.root.visible = true; gloves.visible = false;
    const p = shooters[st.home.length % shooters.length];
    hint(`Al tiro: ${p.numero} · ${p.cognome}`, `Trascina verso la porta e lascia: direzione = mira, lunghezza = altezza, velocità = potenza, curva = effetto. Oppure tocca la porta${KEYS ? ', o usa i tasti 1-9' : ''}.`);
    shooterCam(dur);
  }
  function beginSave(dur = 1.1) {
    st.phase = 'gk-wait'; placeBall(); st.run = 0;
    keeper.root.visible = false; kicker.root.visible = true; gloves.visible = true;
    st.me.dive = -1; st.me.early = false; st.gkChecked = false; st.wood = false;
    kicker.root.position.set(spot.x - 2.6, 0, -1.6); kicker.root.rotation.set(0, 0, 0);
    // l'ospite sceglie dove tirare: più spesso angoli, a volte centrale, ogni tanto lo sbaglia
    const r = Math.random(), side = Math.random() < 0.5 ? -1 : 1;
    let z, y;
    if (r < 0.58) { z = side * rnd(2.3, 3.35); y = rnd(0.2, 2.1); }
    else if (r < 0.86) { z = side * rnd(0.9, 2.3); y = rnd(0.2, 1.8); }
    else { z = rnd(-0.6, 0.6); y = rnd(0.3, 1.9); }
    if (Math.random() < 0.1) { if (Math.random() < 0.5) z = side * rnd(3.8, 4.6); else y = rnd(2.6, 3.2); } // fuori
    st.aimAI = { z, y, speed: rnd(19, 27) };
    hint(`In porta: ${napoliGK.numero} · ${napoliGK.cognome}`, `Tocca dove tuffarti${KEYS ? ' (o frecce e tasti 1-9)' : ''}: sinistra, destra, alto o basso. Se ti butti prima del calcio, il rigorista ti legge.`);
    keeperCam(dur);
  }
  function stop() {
    clearTimeout(st.timer);
    st.phase = 'idle'; group.visible = false; hud.hidden = true; gloves.visible = false;
    tctx.clearRect(0, 0, trail.width, trail.height);
  }

  /* ---------- il tuo tiro ---------- */
  /** z, y: punto mirato sulla linea di porta; p: potenza 0..1,3; c: effetto -1..1 */
  function shoot({ z, y, p = 0.75, c = 0, err = 0.25 } = {}) {
    if (st.phase !== 'aim') return false;
    // imprecisione: cresce con la potenza oltre il limite e con l'effetto
    const e = err + Math.max(0, p - 0.95) * 1.6 + Math.abs(c) * 0.25;
    z += gauss() * e; y += gauss() * e * 0.7 + Math.max(0, p - 1.0) * 1.3;
    launch(z, Math.max(0.05, y), 17 + clamp(p, 0, 1.3) * 13, c * 7);
    st.phase = 'shot';
    // il portiere ospite si butta al momento del calcio leggendo la partenza (non l'effetto)
    const T = 11 / st.v.x, zLin = st.v.z * T, g = st.gk;
    g.start = rnd(0.04, 0.13);
    g.stay = Math.random() < (Math.abs(zLin) < 0.8 ? 0.35 : 0.14);
    const right = Math.random() < (Math.abs(zLin) < 0.8 ? 0.5 : 0.56);
    const sideTrue = Math.sign(zLin) || (Math.random() < 0.5 ? -1 : 1);
    g.side = g.stay ? 0 : right ? sideTrue : -sideTrue;
    g.tz = g.stay ? 0 : right ? zLin + gauss() * 0.6 : g.side * rnd(1.4, 2.8);
    g.ty = clamp(y + gauss() * 0.45, 0.2, 2.3);
    onEvent('kick', { by: 'home' });
    return true;
  }
  function launch(z, y, speed, curveAcc) {
    const T = (goalX - spot.x) / speed;
    // la curva sposta il punto d'arrivo: la partenza compensa, così il pallone arriva dove miri ma parte "storto"
    st.curve = curveAcc;
    st.v.set(speed, (y - spot.y + 0.5 * G * T * T) / T, (z - 0.5 * curveAcc * T * T) / T);
    st.t = 0;
  }

  /* ---------- la tua parata ---------- */
  function dive(z, y) {
    if (st.phase !== 'gk-wait' && st.phase !== 'gk-shot') return false;
    if (st.me.dive >= 0) return false;
    st.me.dive = 0; st.me.tz = clamp(z, -3.4, 3.4); st.me.ty = clamp(y, 0.15, 2.45);
    if (st.phase === 'gk-wait' && st.run < st.kickAt - 0.12) {
      st.me.early = true;
      // il rigorista ti ha visto partire: spesso cambia lato
      if (Math.random() < 0.7 && Math.sign(st.me.tz) === Math.sign(st.aimAI.z)) st.aimAI.z = -st.aimAI.z * rnd(0.8, 1);
    }
    return true;
  }

  /* ---------- input: gesto ---------- */
  let path = null, pid = -1;
  const ndc = new THREE.Vector2(), ray = new THREE.Raycaster();
  function goalPoint(x, y) {
    ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const d = ray.ray.direction, o = ray.ray.origin;
    if (Math.abs(d.x) < 1e-3) return null;
    const t = (goalX - o.x) / d.x;
    if (t <= 0) return null;
    return { z: o.z + d.z * t, y: o.y + d.y * t };
  }
  function down(e) {
    if (st.phase === 'idle' || (path && e.pointerId !== pid)) return;
    pid = e.pointerId;
    hitEl.setPointerCapture?.(e.pointerId);
    path = [{ x: e.clientX, y: e.clientY, t: performance.now() }];
    e.preventDefault();
  }
  function move(e) {
    if (!path || e.pointerId !== pid) return;
    path.push({ x: e.clientX, y: e.clientY, t: performance.now() });
    if (path.length > 80) path.splice(1, 1);
  }
  function upEv(e) {
    if (!path || e.pointerId !== pid) return;
    const p0 = path[0], p1 = { x: e.clientX, y: e.clientY, t: performance.now() };
    path.push(p1);
    const pts = path; path = null;
    const dx = p1.x - p0.x, dy = p0.y - p1.y, len = Math.hypot(dx, dy), H = innerHeight;
    if (st.phase === 'aim') {
      if (len < 14) {
        const gp = goalPoint(p1.x, p1.y);
        if (gp) shoot({ z: gp.z, y: gp.y, p: 0.78, c: 0, err: 0.35 });
        return;
      }
      if (dy < 20) return; // gesto verso il basso: niente tiro
      const dtS = Math.max(0.05, (p1.t - p0.t) / 1000);
      const speedH = (len / H) / dtS; // schermi al secondo
      const ang = Math.atan2(dx, dy);
      // effetto: di quanto il gesto si allontana dalla corda, con il segno del lato
      let dev = 0;
      for (const q of pts) {
        const cr = ((q.x - p0.x) * dy - (p0.y - q.y) * dx) / (len || 1); // distanza firmata dalla corda
        if (Math.abs(cr) > Math.abs(dev)) dev = cr;
      }
      const c = clamp(-dev / len * 3.2, -1, 1);
      drawTrail(pts, true);
      shoot({ z: Math.tan(ang) * 8.5, y: 0.08 + Math.max(0, dy / H - 0.1) * 5.4, p: clamp(speedH / 3.2, 0.25, 1.3), c, err: 0.12 });
    } else if (st.phase === 'gk-wait' || st.phase === 'gk-shot') {
      // dalla porta lo schermo è la porta stessa: destra dello schermo = -z, alto = più in alto
      const nx = (p1.x / innerWidth) * 2 - 1, ny = -(p1.y / innerHeight) * 2 + 1;
      dive(-nx * 3.5, 1.2 + ny * 1.5);
    }
  }
  hitEl.addEventListener('pointerdown', down);
  hitEl.addEventListener('pointermove', move);
  hitEl.addEventListener('pointerup', upEv);
  hitEl.addEventListener('pointercancel', () => { path = null; });
  // tastiera: i tasti 1-9 sono la porta vista come il tastierino (7 = incrocio in alto a sinistra, 3 = palo basso a destra);
  // le frecce valgono per il tuffo. Funziona sia al tiro sia in porta.
  const PAD = { 7: [-1, 1], 8: [0, 1], 9: [1, 1], 4: [-1, 0], 5: [0, 0], 6: [1, 0], 1: [-1, -1], 2: [0, -1], 3: [1, -1] };
  addEventListener('keydown', (e) => {
    if (st.phase === 'idle' || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
    const k = PAD[e.key];
    if (st.phase === 'aim' && k) {
      // dal dischetto la sinistra dello schermo è -z
      e.preventDefault();
      shoot({ z: k[0] * 2.7, y: 1.2 + k[1] * 0.9, p: 0.8, c: 0, err: 0.3 });
      return;
    }
    if (st.phase !== 'gk-wait' && st.phase !== 'gk-shot') return;
    const m = k ? [k[0] * 2.6, 1.2 + k[1] * 0.95] : { ArrowLeft: [-2.6, 1], ArrowRight: [2.6, 1], ArrowUp: [0, 2.2], ArrowDown: [0, 0.3] }[e.key];
    // dal portiere la sinistra dello schermo è +z
    if (m) { e.preventDefault(); dive(-m[0], m[1]); }
  });

  let trailFade = 0;
  function drawTrail(pts) {
    trail.width = innerWidth * Math.min(devicePixelRatio, 2); trail.height = innerHeight * Math.min(devicePixelRatio, 2);
    const k = trail.width / innerWidth;
    tctx.setTransform(k, 0, 0, k, 0, 0);
    tctx.clearRect(0, 0, innerWidth, innerHeight);
    tctx.lineCap = 'round'; tctx.lineJoin = 'round';
    tctx.strokeStyle = 'rgba(55,182,234,.9)'; tctx.lineWidth = 6; tctx.shadowColor = '#37b6ea'; tctx.shadowBlur = 18;
    tctx.beginPath(); pts.forEach((q, i) => (i ? tctx.lineTo(q.x, q.y) : tctx.moveTo(q.x, q.y))); tctx.stroke();
    trailFade = 1; trail.style.opacity = '1';
  }

  /* ---------- esito e turni ---------- */
  function decided() {
    const h = st.home.filter((r) => r === 'g').length, a = st.away.filter((r) => r === 'g').length;
    const hl = Math.max(0, 5 - st.home.length), al = Math.max(0, 5 - st.away.length);
    if (st.home.length <= 5 && st.away.length <= 5 && (st.home.length < 5 || st.away.length < 5)) {
      if (h > a + al) return 'home';
      if (a > h + hl) return 'away';
      return null;
    }
    if (st.home.length === st.away.length && h !== a) return h > a ? 'home' : 'away';
    return null;
  }
  function finish(res) {
    st.phase = 'result'; st.result = res;
    const mine = st.phase0 === 'home';
    if (mine) {
      st.home.push(res === 'gol' ? 'g' : 'x');
      if (res === 'gol') st.goals++; else if (res === 'parata') st.saves++; else st.misses++;
    } else {
      st.away.push(res === 'gol' ? 'g' : 'x');
      if (res === 'parata') st.parate++;
    }
    renderBoard();
    onEvent('result', { by: mine ? 'home' : 'away', res, early: !mine && st.me.early });
    const win = decided();
    clearTimeout(st.timer);
    st.timer = setTimeout(() => {
      if (st.phase === 'idle') return;
      if (win) {
        st.phase = 'end';
        const h = st.home.filter((r) => r === 'g').length, a = st.away.filter((r) => r === 'g').length;
        $h('.pk__final').textContent = win === 'home' ? `Napoli vince ${h} a ${a}` : `Vincono gli ospiti ${a} a ${h}`;
        $h('.pk__end').hidden = false;
        hint('', '');
        onEvent('end', { win, h, a });
        return;
      }
      if (st.home.length > st.away.length) beginSave(); else beginShot();
    }, res === 'gol' ? 2600 : 2100);
  }

  /* ---------- aggiornamento ---------- */
  const tmp = new THREE.Vector3(), segA = new THREE.Vector3(), segB = new THREE.Vector3(), seg = new THREE.Line3();
  function keeperPose(t) {
    const g = st.gk, kr = keeper.root;
    if (st.phase === 'aim' || (st.phase === 'shot' && st.t < g.start) || g.stay) {
      // attesa: si sposta sulla linea, braccia larghe, piccoli saltelli
      const now = performance.now() / 1000;
      kr.position.z = g.stay ? 0 : Math.sin(now * 2.1) * 0.35;
      kr.position.y = Math.abs(Math.sin(now * 4.2)) * 0.04;
      kr.rotation.x = 0;
      const a = g.stay && st.phase === 'shot' ? lerp(0.9, 2.6, easeOut((st.t - g.start) / 0.3)) : 0.85;
      keeper.setArms(a); keeper.legs[0].rotation.x = 0.12; keeper.legs[1].rotation.x = -0.12;
      if (g.stay && st.phase === 'shot') kr.position.y = Math.sin(easeOut((st.t - g.start) / 0.35) * Math.PI) * 0.35;
      return;
    }
    // tuffo: spinta laterale dei piedi, corpo che si inclina verso il pallone, braccia distese oltre la testa
    g.dive = clamp((st.t - g.start) / 0.5, 0, 1);
    const e = easeOut(g.dive), s = g.side;
    const feet = s * Math.min(1.25, Math.abs(g.tz) * 0.42);
    const lift = Math.sin(e * Math.PI) * (0.25 + g.ty * 0.18);
    const R = Math.abs(g.tz - feet);
    const th = clamp(Math.atan2(R, Math.max(0.35, g.ty - lift)), 0, 1.5);
    kr.position.z = lerp(kr.position.z, feet, Math.min(1, e * 1.2));
    kr.position.y = lift;
    kr.rotation.x = s * th * e;
    const arm = lerp(0.85, 2.95, e);
    keeper.setArms(arm, arm);
    keeper.legs[0].rotation.x = 0.12 + e * 0.3 * s; keeper.legs[1].rotation.x = -0.12 + e * 0.3 * s;
  }
  /** contatto pallone-portiere: un segmento dai piedi alle mani, più spesso al busto */
  function keeperHit() {
    const kr = keeper.root;
    kr.updateMatrixWorld(true);
    segA.set(0, 0.35, 0).applyMatrix4(kr.matrixWorld);
    segB.set(0, 2.2, 0).applyMatrix4(kr.matrixWorld);
    seg.set(segA, segB);
    seg.closestPointToPoint(ball.position, true, tmp);
    const d = tmp.distanceTo(ball.position);
    const u = seg.closestPointToPointParameter(ball.position, true);
    const r = (u > 0.72 ? 0.2 : 0.24) + BALL_R; // mani o corpo
    return d < r ? u : -1;
  }
  function meHit() {
    // mani del giocatore: dal centro verso il punto scelto, raggio limitato
    const m = st.me;
    const e = m.dive >= 0 ? easeOut(m.dive) : 0;
    const reachZ = clamp(m.tz, -3.0, 3.0), reachY = clamp(m.ty, 0.2, 2.45);
    const hz = lerp(0, reachZ, e), hy = lerp(1.25, reachY, e);
    const dz = ball.position.z - hz, dy = ball.position.y - hy;
    if (Math.hypot(dz, dy) < 0.5) return true;
    // corpo in piedi (se non ti sei mosso o all'inizio del tuffo)
    if (e < 0.25 && Math.abs(ball.position.z - hz) < 0.32 && ball.position.y < 1.85) return true;
    return false;
  }
  function physics(dt) {
    st.t += dt;
    st.v.y -= G * dt;
    if (!st.crossed) st.v.z += st.curve * dt;
    st.v.multiplyScalar(1 - 0.02 * dt);
    ball.position.addScaledVector(st.v, dt);
    ball.rotation.z -= st.v.x * dt / BALL_R * 0.5; ball.rotation.x += st.v.z * dt / BALL_R * 0.5; ball.rotation.y += st.curve * dt * 2;
    if (ball.position.y < BALL_R) { ball.position.y = BALL_R; st.v.y = Math.abs(st.v.y) * 0.45; st.v.x *= 0.85; st.v.z *= 0.85; }
  }
  function crossCheck(byHome) {
    // pali e traversa
    const z = ball.position.z, y = ball.position.y;
    const nearPost = Math.abs(Math.abs(z) - POST_Z) < POST_R + BALL_R && y < BAR_Y + POST_R;
    const nearBar = Math.abs(y - BAR_Y) < POST_R + BALL_R && Math.abs(z) < POST_Z + POST_R;
    if (nearPost || nearBar) {
      st.crossed = true;
      st.v.x = -Math.abs(st.v.x) * 0.45; st.v.z *= nearPost ? -0.6 : 0.6; if (nearBar) st.v.y = -Math.abs(st.v.y) * 0.5 - 1;
      onEvent('post', { bar: nearBar && !nearPost });
      st.wood = true;
      return false;
    }
    st.crossed = true;
    const inGoal = Math.abs(z) < POST_Z - BALL_R && y < BAR_Y - BALL_R;
    if (inGoal) { st.v.multiplyScalar(0.55); return 'gol'; }
    return 'fuori';
  }
  function update(dt) {
    if (st.phase === 'idle' || !group.visible) return;
    const dtR = Math.min(dt, 0.05);
    dt = dtR * st.slow;
    net.update(dtR);
    // scia del gesto che sfuma
    if (trailFade > 0) { trailFade = Math.max(0, trailFade - dtR * 1.8); trail.style.opacity = String(trailFade); }

    if (st.phase === 'aim' || st.phase === 'shot' || (st.phase === 'result' && st.phase0 === 'home')) keeperPose();
    if (st.phase === 'shot') {
      st.phase0 = 'home';
      physics(dt);
      // ralenti quando il pallone arriva al portiere
      const toGoal = goalX - ball.position.x;
      st.slow = toGoal < 4.5 && toGoal > -0.5 && !st.res0 ? lerp(st.slow, 0.38, 0.25) : lerp(st.slow, 1, 0.2);
      if (!st.res0) {
        if (ball.position.x > goalX - 0.9 && ball.position.x < goalX + 0.2) {
          const u = keeperHit();
          if (u >= 0) {
            st.res0 = 'parata';
            st.v.x = -Math.abs(st.v.x) * 0.3; st.v.y = Math.abs(st.v.y) * 0.3 + 2.5; st.v.z = (ball.position.z - keeper.root.position.z) * 3 + gauss() * 3;
            st.crossed = true;
          }
        }
        if (!st.res0 && !st.crossed && ball.position.x >= goalX) {
          const r = crossCheck(true);
          if (r) st.res0 = r;
        }
        if (!st.res0 && st.wood && st.t > 0.25 && Math.abs(goalX - ball.position.x) > 1) st.res0 = 'fuori';
        if (!st.res0 && st.t > 2.5) st.res0 = 'fuori';
        if (st.res0) { const r = st.res0; st.res0 = null; st.wood = false; finish(r); }
      }
    } else if (st.phase === 'result' || st.phase === 'end') {
      physics(dt);
      st.slow = lerp(st.slow, 1, 0.1);
    }
    if (st.phase === 'gk-wait') {
      st.phase0 = 'away';
      st.run += dtR;
      // rincorsa: corsa verso il pallone, poi il calcio
      const k = clamp(st.run / st.kickAt, 0, 1);
      const from = runFrom.set(spot.x - 2.6, 0, -1.6), to = runTo.set(spot.x - 0.55, 0, -0.32);
      kicker.root.position.lerpVectors(from, to, k);
      kicker.face.rotation.y = -Math.atan2(to.z - from.z, to.x - from.x);
      const ph = st.run * 11;
      kicker.legs[0].rotation.z = Math.sin(ph) * 0.7 * (1 - k * 0.3); kicker.legs[1].rotation.z = -Math.sin(ph) * 0.7 * (1 - k * 0.3);
      kicker.setArms(0.25 + Math.abs(Math.sin(ph)) * 0.2);
      kicker.root.position.y = Math.abs(Math.sin(ph)) * 0.05;
      if (st.run >= st.kickAt) {
        const a = st.aimAI;
        launch(a.z, a.y, a.speed, gauss() * 2.5);
        st.phase = 'gk-shot'; st.t = 0;
        kicker.legs[1].rotation.z = 1.2;
        onEvent('kick', { by: 'away' });
      }
    } else if (st.phase === 'gk-shot') {
      physics(dt);
      kicker.legs[1].rotation.z = lerp(kicker.legs[1].rotation.z, 0, 0.05);
      const toGoal = goalX - ball.position.x;
      st.slow = toGoal < 4 && toGoal > -0.3 ? lerp(st.slow, 0.42, 0.25) : lerp(st.slow, 1, 0.2);
      let r = null;
      if (ball.position.x > goalX - 0.6 && !st.crossed && !st.gkChecked) {
        st.gkChecked = true;
        if (meHit()) { r = 'parata'; st.v.x = -Math.abs(st.v.x) * 0.3; st.v.y = Math.abs(st.v.y) * 0.3 + 2.2; st.v.z = gauss() * 4; st.crossed = true; }
      }
      if (!r && !st.crossed && ball.position.x >= goalX) r = crossCheck(false) || null;
      if (!r && st.wood && st.t > 0.25 && Math.abs(goalX - ball.position.x) > 1) r = 'fuori';
      if (!r && st.t > 2.5) r = 'fuori';
      if (r) { st.wood = false; st.gkChecked = false; finish(r); }
    }
    if (st.phase === 'result' && st.phase0 === 'away') kicker.legs[1].rotation.z = lerp(kicker.legs[1].rotation.z, 0, 0.05);
    // il tuo tuffo (camera e guanti)
    if (st.me.dive >= 0 && (st.phase === 'gk-wait' || st.phase === 'gk-shot' || (st.phase === 'result' && st.phase0 === 'away'))) st.me.dive = Math.min(1.6, st.me.dive + dt / 0.42);

    // gol: la rete si gonfia quando il pallone arriva in fondo
    if (st.result === 'gol' && ball.position.x > goalX + 2 - BALL_R) {
      net.hit(ball.position.z, ball.position.y);
      ball.position.x = goalX + 2 - BALL_R; st.v.x = -0.6; st.v.z *= 0.4; st.v.y = Math.min(st.v.y, 0);
      st.shake = 0.6; st.result = 'gol-net';
    }
    shadow.position.set(ball.position.x, 0.015, ball.position.z);
    shadow.material.opacity = 0.42 * clamp(1 - ball.position.y / 3, 0.15, 1);

    // camera: fusione verso la posa del turno, tuffo del giocatore in porta, scossone sul gol
    blend.k = Math.min(1, blend.k + dtR / (blend.dur || 1));
    const e = easeOut(blend.k);
    tmp.copy(camPos);
    let roll = 0;
    if (gloves.visible) {
      const m = st.me, d = m.dive >= 0 ? easeOut(Math.min(1, m.dive)) : 0;
      const fall = m.dive > 1 ? easeOut((m.dive - 1) / 0.6) : 0;
      const rz = clamp(m.tz, -2.6, 2.6), ry = clamp(m.ty, 0.3, 2.3);
      tmp.z += rz * 0.78 * d;
      tmp.y += (ry - 1.25) * 0.75 * d - fall * (0.35 + ry * 0.2);
      roll = -Math.sign(rz) * Math.min(0.42, Math.abs(rz) * 0.15) * d;
      // guanti: larghi in attesa, poi si allungano verso il punto del tuffo
      gloves.children.forEach((gl) => {
        const s = gl.userData.s;
        gl.position.set(lerp(s * 0.3, s * 0.1, d), lerp(-0.26, 0.05, d), lerp(-0.62, -0.7, d));
        gl.rotation.set(lerp(0.25, -0.15, d), 0, s * lerp(0.5, 0.1, d));
      });
    }
    if (st.shake > 0) { st.shake = Math.max(0, st.shake - dtR); const a = st.shake * 0.06; tmp.x += gauss() * a; tmp.y += gauss() * a; }
    tmpM.lookAt(tmp, camLook, up); tmpQ.setFromRotationMatrix(tmpM);
    if (roll) tmpQ.multiply(rollQ.setFromAxisAngle(zAxis, roll));
    camera.position.lerpVectors(blend.from, tmp, e);
    camera.quaternion.slerpQuaternions(blend.fromQ, tmpQ, e);
    const fov = fovBase * (st.slow < 0.9 ? lerp(0.9, 1, (st.slow - 0.38) / 0.62) : 1);
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = lerp(camera.fov, fov, 0.15); camera.updateProjectionMatrix(); }
  }
  return {
    group, start, stop, update, shoot, dive, state: st, goalX,
    /** tocco sullo schermo (come un gesto senza trascinamento) */
    tap(x, y) {
      if (st.phase === 'aim') { const gp = goalPoint(x, y); return !!gp && shoot({ z: gp.z, y: gp.y, p: 0.78, err: 0.35 }); }
      if (st.phase === 'gk-wait' || st.phase === 'gk-shot') return dive(-((x / innerWidth) * 2 - 1) * 3.5, 1.2 - ((y / innerHeight) * 2 - 1) * 1.5);
      return false;
    },
    get active() { return st.phase !== 'idle'; },
    get phase() { return st.phase; },
  };
}
