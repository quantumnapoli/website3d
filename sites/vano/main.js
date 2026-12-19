// VANO — un corridoio disegnato a fil di ferro, otto opere su pareti, soffitto e pavimento.
// Lo scroll è il passo: la camera avanza lungo il corridoio. Un'opera toccata si stacca dal muro,
// si piega come un foglio e viene in primo piano accanto alla sua scheda.
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, boot, loadTexture,
  webglAvailable, noWebGLFallback, reducedMotion, isMobile,
} from './_shared/engine/core.js';

const WORKS = [
  { id: 'marea', title: 'Marea ferma', kind: 'Pittura generativa', wall: 'R', ar: 0.8, tech: 'Immagine calcolata, ciclo continuo', size: 'Verticale, 4:5',
    text: 'Un orizzonte ridotto a fasce di colore. Il sole resta sospeso un attimo prima di toccare l\'acqua, e non scende mai.' },
  { id: 'alveare', title: 'Alveare', kind: 'Scultura di luce', wall: 'L', ar: 1, tech: 'Celle estruse, luce dall\'interno', size: 'Quadrato, 1:1',
    text: 'Centinaia di celle uguali, accese una per una. Da lontano è un disegno, da vicino è una città vista dall\'alto.' },
  { id: 'semina', title: 'Semina', kind: 'Sistema di particelle', wall: 'C', ar: 1.787, tech: 'Punti in movimento, regole semplici', size: 'Orizzontale, 16:9',
    text: 'Migliaia di punti lasciati liberi su un campo verde. Nessuno li guida, eppure finiscono tutti nello stesso vortice.' },
  { id: 'controluce', title: 'Controluce', kind: 'Studio sul movimento', wall: 'L', ar: 0.8, tech: 'Lunga esposizione', size: 'Verticale, 4:5',
    text: 'Un passo di danza tenuto aperto finché il corpo diventa scia. Resta il gesto, la persona è già altrove.' },
  { id: 'erbario', title: 'Erbario', kind: 'Botanica sintetica', wall: 'R', ar: 0.8, tech: 'Fiori modellati, luce da scanner', size: 'Verticale, 4:5',
    text: 'Tre fiori che non sono mai cresciuti, schiacciati sul vetro come campioni. Una classificazione di cose inventate.' },
  { id: 'moire', title: 'Moiré n. 4', kind: 'Arte ottica', wall: 'F', ar: 1, tech: 'Scacchiera deformata, solo bianco e nero', size: 'Quadrato, 1:1',
    text: 'Una scacchiera tirata verso il centro finché il pavimento sembra cedere. Sta sotto i piedi: conviene guardare dove si cammina.' },
  { id: 'corrente', title: 'Corrente', kind: 'Disegno al tratto', wall: 'R', ar: 1.787, tech: 'Linee parallele, un solo spessore', size: 'Orizzontale, 16:9',
    text: 'Linee tutte uguali che non si toccano mai. Basta spostarle di poco perché sembrino acqua.' },
  { id: 'neon', title: 'Vetro acceso', kind: 'Installazione', wall: 'L', ar: 0.8, tech: 'Tubi luminosi, stanza vuota', size: 'Verticale, 4:5',
    text: 'Quattro tubi di luce scendono dal soffitto e si piegano sul pavimento. Il resto della stanza serve a lasciarli parlare.' },
];
const WALL_NAME = { R: 'parete destra', L: 'parete sinistra', C: 'soffitto', F: 'pavimento' };

// ---------- geometria del corridoio ----------
const W = 8, H = 5;                  // larghezza e altezza della sezione
const Z_START = 8, Z_WALL = -108;    // dove inizia la griglia (dietro la camera) e la parete di fondo
const Z_FIRST = -24, STEP = 9.5;     // prima opera e passo tra le opere
const CAM_START = 5;
const AHEAD = 6;                     // l'opera "corrente" è quella a circa 6 unità davanti alla camera
const workZ = (i) => Z_FIRST - STEP * i;

const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// il corridoio serpeggia appena: dritto all'ingresso e davanti alla parete di fondo
const env = (z) => smooth(-4, -18, z) * smooth(Z_WALL + 2, Z_WALL + 18, z);
const pathX = (z) => 1.5 * Math.sin(z * 0.052) * env(z);
const pathY = (z) => 0.5 * Math.sin(z * 0.034 + 0.6) * env(z);
const tangent = (z, out = new THREE.Vector3()) => out.set((pathX(z + 0.05) - pathX(z - 0.05)) / 0.1, (pathY(z + 0.05) - pathY(z - 0.05)) / 0.1, 1).normalize();

const THEME = {
  dark: { bg: new THREE.Color('#0a0a0b'), line: new THREE.Color('#efece4') },
  light: { bg: new THREE.Color('#f2efe8'), line: new THREE.Color('#131313') },
};

const $ = (s) => document.querySelector(s);
const pad = (n) => String(n).padStart(2, '0');

// ---------- elenchi in HTML (indice, uscita, fallback) ----------
function buildLists() {
  $('#ticks').innerHTML = WORKS.map((w) => `<li><span>${w.title}</span><i></i></li>`).join('');
  $('#indexList').innerHTML = WORKS.map((w, i) => `<li><button type="button" data-go="${i}"><span class="index__n">${pad(i + 1)}</span><span class="index__t">${w.title}</span><span class="index__k">${w.kind}</span></button></li>`).join('');
  $('#exitList').innerHTML = WORKS.map((w, i) => `<li><span>${pad(i + 1)}</span>${w.title}</li>`).join('');
  $('#fallback').innerHTML = WORKS.map((w) => `<figure><img src="media/${w.id}.webp" alt="${w.title}, ${w.kind.toLowerCase()}" loading="lazy" decoding="async"><figcaption><strong>${w.title}</strong><span>${w.kind}</span><p>${w.text}</p></figcaption></figure>`).join('');
}
buildLists();

if (!webglAvailable()) {
  noWebGLFallback();
  boot([]);
} else {
  start();
}

async function start() {
  const portrait = () => window.innerWidth / window.innerHeight < 0.8;
  const stage = createStage({ fov: portrait() ? 74 : 56, near: 0.1, far: 160, cameraPosition: [0, 0, CAM_START], clearColor: 0x0a0a0b, clearAlpha: 1, toneMapping: THREE.NoToneMapping });
  const { scene, camera, renderer } = stage;
  scene.fog = new THREE.Fog(THEME.dark.bg.clone(), 12, 62);

  // ----- linee del corridoio -----
  const pts = [];
  const seg = (ax, ay, az, bx, by, bz) => pts.push(ax, ay, az, bx, by, bz);
  const hw = W / 2, hh = H / 2;
  for (let z = Z_START; z > Z_WALL; z--) {
    const x0 = pathX(z), y0 = pathY(z), x1 = pathX(z - 1), y1 = pathY(z - 1);
    // anello
    seg(x0 - hw, y0 - hh, z, x0 + hw, y0 - hh, z); seg(x0 + hw, y0 - hh, z, x0 + hw, y0 + hh, z);
    seg(x0 + hw, y0 + hh, z, x0 - hw, y0 + hh, z); seg(x0 - hw, y0 + hh, z, x0 - hw, y0 - hh, z);
    // linee lungo il corridoio: pavimento e soffitto, poi le due pareti
    for (let i = 0; i <= W; i++) { seg(x0 - hw + i, y0 - hh, z, x1 - hw + i, y1 - hh, z - 1); seg(x0 - hw + i, y0 + hh, z, x1 - hw + i, y1 + hh, z - 1); }
    for (let j = 1; j < H; j++) { seg(x0 - hw, y0 - hh + j, z, x1 - hw, y1 - hh + j, z - 1); seg(x0 + hw, y0 - hh + j, z, x1 + hw, y1 - hh + j, z - 1); }
  }
  // parete di fondo
  {
    const x = pathX(Z_WALL), y = pathY(Z_WALL), z = Z_WALL;
    for (let i = 0; i <= W; i++) seg(x - hw + i, y - hh, z, x - hw + i, y + hh, z);
    for (let j = 0; j <= H; j++) seg(x - hw, y - hh + j, z, x + hw, y - hh + j, z);
  }
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const lineMat = new THREE.LineBasicMaterial({ color: THEME.dark.line.clone(), transparent: true, opacity: 1, fog: true });
  const lines = new THREE.LineSegments(lineGeo, lineMat);
  lines.frustumCulled = false;
  scene.add(lines);

  // ----- lettere all'ingresso: quattro sagome piatte a profondità diverse -----
  await (document.fonts ? document.fonts.load('800 200px "Bricolage Grotesque"').catch(() => {}) : Promise.resolve());
  const letterMat = [];
  const letters = [...'VANO'].map((ch, i) => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '800 430px "Bricolage Grotesque", system-ui, sans-serif';
    g.fillText(ch, 256, 280);
    const tex = new THREE.CanvasTexture(c); tex.anisotropy = 4;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, color: THEME.dark.line.clone(), fog: true, depthWrite: false, side: THREE.DoubleSide });
    letterMat.push(mat);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.7), mat);
    const kx = portrait() ? 0.5 : 1;
    m.userData.home = new THREE.Vector3([-2.3, -0.88, 1.0, 3.3][i] * kx, [0.7, 0.95, 0.75, 1.0][i] + (portrait() ? 0.5 : 0), [-5, -6.5, -8, -9.5][i]);
    m.scale.setScalar(portrait() ? 0.62 : 1);
    m.position.copy(m.userData.home);
    scene.add(m);
    return m;
  });

  // ----- opere -----
  const texs = await Promise.all(WORKS.map((w) => loadTexture(`media/${w.id}.webp`)));
  const vert = /* glsl */`
    uniform float uBend;
    varying vec2 vUv; varying float vDepth;
    void main() {
      vUv = uv;
      vec3 p = position;
      float c = sin(uv.x * 3.14159);
      p.z += uBend * (c * 0.42 - 0.16 + sin(uv.y * 3.14159 + uv.x * 2.4) * 0.1);
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      vDepth = -mv.z;
      gl_Position = projectionMatrix * mv;
    }`;
  const frag = /* glsl */`
    uniform sampler2D map; uniform vec3 uBg; uniform float uFog; uniform float uDim; uniform float uNear; uniform float uFar;
    varying vec2 vUv; varying float vDepth;
    void main() {
      vec3 c = texture2D(map, vUv).rgb;
      float f = smoothstep(uNear, uFar, vDepth) * uFog;
      c = mix(c, uBg, clamp(f + uDim, 0.0, 1.0));
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }`;
  const bgUniform = { value: THEME.dark.bg.clone() };
  const dimAll = { value: 0 };
  const planeGeo = new THREE.PlaneGeometry(1, 1, 28, 28);
  function makeWork(i) {
    const mat = new THREE.ShaderMaterial({
      vertexShader: vert, fragmentShader: frag, side: THREE.DoubleSide,
      uniforms: { map: { value: texs[i] }, uBg: bgUniform, uFog: { value: 1 }, uDim: { value: 0 }, uBend: { value: 0 }, uNear: { value: 20 }, uFar: { value: 64 } },
    });
    const m = new THREE.Mesh(planeGeo, mat);
    m.userData = { i, lift: 0, detached: false, home: new THREE.Vector3(), homeQ: new THREE.Quaternion(), homeS: new THREE.Vector3(), normal: new THREE.Vector3() };
    scene.add(m);
    return m;
  }
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), N = new THREE.Vector3(), T = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), B = new THREE.Matrix4();
  const works = WORKS.map((w, i) => {
    const m = makeWork(i);
    const z = workZ(i), cx = pathX(z), cy = pathY(z);
    tangent(z, T);
    let wd, ht;
    if (w.wall === 'R' || w.wall === 'L') {
      ht = w.ar > 1.2 ? 3 : 3.9; wd = ht * w.ar;
      if (w.wall === 'R') { N.crossVectors(T, UP).normalize(); X.copy(T); } else { N.crossVectors(UP, T).normalize(); X.copy(T).negate(); }
      Y.crossVectors(N, X).normalize();
      m.userData.home.set(cx + (w.wall === 'R' ? hw : -hw), cy, z).addScaledVector(N, 0.05);
    } else {
      wd = w.ar > 1.2 ? 5.6 : 4.2; ht = wd / w.ar;
      if (w.wall === 'F') { N.set(0, 1, 0); Y.copy(T).negate(); } else { N.set(0, -1, 0); Y.copy(T); }
      X.crossVectors(Y, N).normalize(); Y.crossVectors(N, X).normalize();
      m.userData.home.set(cx, cy + (w.wall === 'F' ? -hh : hh), z).addScaledVector(N, 0.05);
    }
    B.makeBasis(X, Y, N);
    m.userData.homeQ.setFromRotationMatrix(B);
    m.userData.homeS.set(wd, ht, 1);
    m.userData.normal.copy(N);
    m.position.copy(m.userData.home); m.quaternion.copy(m.userData.homeQ); m.scale.copy(m.userData.homeS);
    return m;
  });
  // miniature sulla parete di fondo
  const thumbs = WORKS.map((w, i) => {
    const m = makeWork(i);
    m.userData.thumb = true;
    const col = i % 4, row = Math.floor(i / 4);
    const boxW = 1.62, boxH = 1.95;
    let wd = boxW, ht = wd / w.ar; if (ht > boxH) { ht = boxH; wd = ht * w.ar; }
    m.userData.home.set(pathX(Z_WALL) - 3 + col * 2, pathY(Z_WALL) + (row === 0 ? 1.2 : -1.2), Z_WALL + 0.06);
    m.userData.homeS.set(wd, ht, 1);
    m.userData.normal.set(0, 0, 1);
    m.material.uniforms.uNear.value = 16; m.material.uniforms.uFar.value = 46;
    m.position.copy(m.userData.home); m.scale.copy(m.userData.homeS);
    return m;
  });
  const pickable = [...works, ...thumbs];

  // ----- stato -----
  const state = { p: 0, camZ: CAM_START, current: -1, theme: 0, flipped: false, open: null, camEnd: Z_WALL + 10 };
  const fitCamera = () => {
    camera.fov = portrait() ? 74 : 56;
    camera.updateProjectionMatrix();
    // davanti alla parete di fondo la camera si ferma dove la parete entra tutta nello schermo
    const need = (hw + 1.7) / (Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect);
    state.camEnd = Z_WALL + Math.max(9, need);
  };
  fitCamera();
  stage.onResize(fitCamera);

  const lenis = smoothScroll();
  const travel = gsap.to(state, {
    p: 1, ease: 'none',
    scrollTrigger: { trigger: '#top', start: 'top top', endTrigger: '#indice', end: 'bottom bottom', scrub: reducedMotion ? true : 0.9 },
  });
  const zOf = (p) => CAM_START + (state.camEnd - CAM_START) * p;
  const scrollForZ = (z) => {
    const st = travel.scrollTrigger;
    const p = (z - CAM_START) / (state.camEnd - CAM_START);
    return st.start + (st.end - st.start) * Math.min(1, Math.max(0, p));
  };
  const goTo = (y) => { if (lenis) lenis.scrollTo(y, { duration: 1.6 }); else window.scrollTo({ top: y, behavior: reducedMotion ? 'auto' : 'smooth' }); };
  const goToWork = (i) => goTo(scrollForZ(workZ(i) + AHEAD + 0.5));

  // ----- tema -----
  const html = document.documentElement;
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const bg = new THREE.Color(), ln = new THREE.Color();
  let themeTarget = 0;
  function setTheme(light) {
    const t = light ? 1 : 0;
    if (t === themeTarget) return;
    themeTarget = t;
    html.dataset.theme = light ? 'light' : 'dark';
    themeColor.setAttribute('content', light ? '#f2efe8' : '#0a0a0b');
    $('#themeBtn').setAttribute('aria-pressed', String(light));
    gsap.to(state, { theme: t, duration: reducedMotion ? 0 : 0.9, ease: 'power2.inOut', overwrite: 'auto' });
  }
  html.dataset.theme = 'dark';
  $('#themeBtn').addEventListener('click', () => { state.flipped = !state.flipped; });

  // ----- HUD -----
  const hudWork = $('#hudWork'), hudTitle = $('#hudTitle'), hudNum = $('#hudNum'), hudMeta = $('#hudMeta');
  const tickEls = [...document.querySelectorAll('#ticks li')];
  const intro = $('.intro'), wall = $('.wall');
  function setCurrent(i) {
    if (i === state.current) return;
    state.current = i;
    tickEls.forEach((el, k) => el.classList.toggle('is-on', k === i));
    if (i < 0) return;
    const w = WORKS[i];
    const swap = () => {
      hudNum.textContent = pad(i + 1);
      hudTitle.textContent = w.title;
      hudMeta.textContent = `${w.kind} · ${WALL_NAME[w.wall]}`;
    };
    if (reducedMotion) { swap(); return; }
    gsap.timeline({ overwrite: 'auto' })
      .to([hudTitle, hudMeta], { yPercent: -40, autoAlpha: 0, duration: 0.22, ease: 'power2.in' })
      .add(swap)
      .fromTo([hudTitle, hudMeta], { yPercent: 60, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.5, ease: 'power3.out', stagger: 0.05 });
  }

  // ----- puntatore: sguardo, opera sotto il cursore, etichetta "Apri" -----
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2(0, 0);
  const tag = $('#tag');
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  let hovered = null, mouseIn = false;
  const tagX = gsap.quickTo(tag, 'x', { duration: 0.25, ease: 'power3' }), tagY = gsap.quickTo(tag, 'y', { duration: 0.25, ease: 'power3' });
  const uiTarget = (e) => !!(e.target.closest && e.target.closest('a, button, .sheet, .index, .s-uscita'));
  function pick(clientX, clientY) {
    ndc.set((clientX / window.innerWidth) * 2 - 1, -(clientY / window.innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickable, false)[0];
    return hit && hit.distance < 34 ? hit.object : null;
  }
  function setHover(m) {
    if (m === hovered) return;
    if (hovered) gsap.to(hovered.userData, { lift: 0, duration: 0.5, ease: 'power3.out', overwrite: 'auto' });
    hovered = m;
    if (m) gsap.to(m.userData, { lift: m.userData.thumb ? 0.5 : 0.7, duration: 0.5, ease: 'power3.out', overwrite: 'auto' });
    tag.classList.toggle('is-on', !!m);
    document.body.classList.toggle('is-pointing', !!m);
  }
  if (fine) {
    window.addEventListener('pointermove', (e) => {
      mouseIn = true;
      tagX(e.clientX); tagY(e.clientY);
      if (state.open || uiTarget(e)) { setHover(null); return; }
      setHover(pick(e.clientX, e.clientY));
    }, { passive: true });
  }
  window.addEventListener('click', (e) => {
    if (state.open || uiTarget(e)) return;
    const m = pick(e.clientX, e.clientY);
    if (m) openWork(m);
  });

  // ----- apertura di un'opera -----
  const sheet = $('#sheet');
  const tmpV = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3();
  const fwd = new THREE.Vector3(), right = new THREE.Vector3(), upv = new THREE.Vector3();
  let lastFocus = null;
  function targetFor(m, outP, outS) {
    const w = WORKS[m.userData.i];
    const d = 6.2;
    const vh = 2 * d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), vw = vh * camera.aspect;
    let ht, wd, ox = 0, oy = 0;
    if (portrait()) { wd = vw * 0.8; ht = wd / w.ar; if (ht > vh * 0.4) { ht = vh * 0.4; wd = ht * w.ar; } oy = vh * 0.21; }
    else { ht = vh * 0.68; wd = ht * w.ar; if (wd > vw * 0.44) { wd = vw * 0.44; ht = wd / w.ar; } ox = -vw * 0.21; }
    camera.getWorldDirection(fwd); right.setFromMatrixColumn(camera.matrixWorld, 0); upv.setFromMatrixColumn(camera.matrixWorld, 1);
    outP.copy(camera.position).addScaledVector(fwd, d).addScaledVector(right, ox).addScaledVector(upv, oy);
    outS.set(wd, ht, 1);
  }
  function fillSheet(i) {
    const w = WORKS[i];
    $('#sheetKind').textContent = `${pad(i + 1)} / 08 · ${w.kind}`;
    $('#sheetTitle').textContent = w.title;
    $('#sheetText').textContent = w.text;
    $('#sheetTech').textContent = w.tech;
    $('#sheetSize').textContent = w.size;
    $('#sheetPlace').textContent = WALL_NAME[w.wall].replace(/^./, (c) => c.toUpperCase());
    $('#sheetNext').firstChild.textContent = i < WORKS.length - 1 ? 'Opera successiva ' : 'Vai alla parete di fondo ';
  }
  function openWork(m) {
    if (state.open) return;
    setHover(null);
    const u = m.userData;
    state.open = { m, t: 0 };
    u.detached = true; u.lift = 0;
    const fromP = m.position.clone(), fromQ = m.quaternion.clone(), fromS = m.scale.clone();
    const toP = new THREE.Vector3(), toS = new THREE.Vector3();
    camera.updateMatrixWorld();
    targetFor(m, toP, toS);
    const toQ = camera.quaternion.clone();
    state.open.from = { fromP, fromQ, fromS }; state.open.to = { toP, toQ, toS };
    if (lenis) lenis.stop();
    html.classList.add('is-open');
    fillSheet(u.i);
    sheet.hidden = false;
    lastFocus = document.activeElement;
    const dur = reducedMotion ? 0 : 1.15;
    gsap.to(state.open, {
      t: 1, duration: dur, ease: 'power3.inOut',
      onUpdate() {
        const t = state.open.t;
        m.position.lerpVectors(fromP, toP, t); m.quaternion.slerpQuaternions(fromQ, toQ, t); m.scale.lerpVectors(fromS, toS, t);
        m.material.uniforms.uBend.value = Math.sin(Math.PI * t) * 1.5;
        m.material.uniforms.uFog.value = 1 - t;
      },
    });
    gsap.to(dimAll, { value: 0.82, duration: dur * 0.8, ease: 'power2.out' });
    gsap.to(lineMat, { opacity: 0.22, duration: dur * 0.8 });
    gsap.fromTo(sheet, { autoAlpha: 0 }, { autoAlpha: 1, duration: reducedMotion ? 0 : 0.4, delay: dur * 0.45 });
    gsap.fromTo('.sheet__body > *', { y: 28, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: reducedMotion ? 0 : 0.6, ease: 'power3.out', stagger: 0.06, delay: dur * 0.55, onStart: () => $('#sheetClose').focus({ preventScroll: true }) });
  }
  function closeWork(after) {
    const o = state.open;
    if (!o || o.closing) return;
    o.closing = true;
    const { m } = o, u = m.userData;
    const { fromP, fromQ, fromS } = o.from;
    const curP = m.position.clone(), curQ = m.quaternion.clone(), curS = m.scale.clone();
    const dur = reducedMotion ? 0 : 0.95;
    gsap.to(sheet, { autoAlpha: 0, duration: reducedMotion ? 0 : 0.25, onComplete: () => { sheet.hidden = true; } });
    const k = { t: 0 };
    gsap.to(k, {
      t: 1, duration: dur, ease: 'power3.inOut',
      onUpdate() {
        m.position.lerpVectors(curP, fromP, k.t); m.quaternion.slerpQuaternions(curQ, fromQ, k.t); m.scale.lerpVectors(curS, fromS, k.t);
        m.material.uniforms.uBend.value = Math.sin(Math.PI * k.t) * 1.2;
        m.material.uniforms.uFog.value = k.t;
      },
      onComplete() {
        u.detached = false; state.open = null;
        html.classList.remove('is-open');
        if (lenis) lenis.start();
        if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
        if (after) after();
      },
    });
    gsap.to(dimAll, { value: 0, duration: dur });
    gsap.to(lineMat, { opacity: 1, duration: dur });
  }
  $('#sheetClose').addEventListener('click', () => closeWork());
  $('#sheetNext').addEventListener('click', () => {
    const i = state.open ? state.open.m.userData.i : 0;
    closeWork(() => (i < WORKS.length - 1 ? goToWork(i + 1) : goTo(travel.scrollTrigger.end)));
  });
  $('#hudOpen').addEventListener('click', () => { if (state.current >= 0) openWork(works[state.current]); });

  // ----- indice -----
  const indexPanel = $('#indexPanel');
  function toggleIndex(show) {
    if (show) {
      indexPanel.hidden = false; html.classList.add('is-index'); if (lenis) lenis.stop();
      gsap.fromTo(indexPanel, { autoAlpha: 0 }, { autoAlpha: 1, duration: reducedMotion ? 0 : 0.3 });
      gsap.fromTo('#indexList li', { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: reducedMotion ? 0 : 0.55, ease: 'power3.out', stagger: 0.04 });
      $('#indexClose').focus({ preventScroll: true });
    } else {
      html.classList.remove('is-index'); if (lenis && !state.open) lenis.start();
      gsap.to(indexPanel, { autoAlpha: 0, duration: reducedMotion ? 0 : 0.25, onComplete: () => { indexPanel.hidden = true; } });
      $('#indexBtn').focus({ preventScroll: true });
    }
  }
  $('#indexBtn').addEventListener('click', () => toggleIndex(true));
  $('#indexClose').addEventListener('click', () => toggleIndex(false));
  $('#indexList').addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]');
    if (!b) return;
    toggleIndex(false);
    goToWork(+b.dataset.go);
  });
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (state.open) closeWork(); else if (!indexPanel.hidden) toggleIndex(false);
  });

  // ----- ciclo di disegno -----
  const look = new THREE.Vector3();
  const sway = { yaw: 0, pitch: 0, x: 0 };
  const mobileK = isMobile ? 1.5 : 1;
  stage.onFrame((t, dt, pointer) => {
    const camZ = zOf(state.p);
    state.camZ = camZ;
    // opera corrente e sguardo che le si rivolge
    const zf = camZ - AHEAD;
    const fi = (Z_FIRST - zf) / STEP;
    const idx = Math.min(WORKS.length - 1, Math.max(0, Math.round(fi)));
    const inGallery = camZ < Z_FIRST + AHEAD + 7 && camZ > workZ(WORKS.length - 1) - 1.5;
    if (!state.open) setCurrent(inGallery ? idx : -1);
    const near = inGallery ? Math.max(0, 1 - Math.pow(Math.abs(fi - idx) / 0.5, 2)) : 0;
    const wl = WORKS[idx].wall;
    const side = wl === 'R' ? 1 : wl === 'L' ? -1 : 0;
    const tyaw = near * -0.4 * side * mobileK;
    const tpitch = near * (wl === 'C' ? 0.24 : wl === 'F' ? -0.26 : 0) * mobileK;
    const kk = state.open ? 0 : 1 - Math.pow(0.002, dt);
    sway.yaw += (tyaw - sway.yaw) * kk; sway.pitch += (tpitch - sway.pitch) * kk;
    sway.x += (-side * near * 1.7 - sway.x) * kk; // si scosta verso la parete opposta per guardare l'opera più di fronte

    const pWallK = Math.min(1, Math.max(0, (state.camEnd + 8 - camZ) / 6));
    if (!state.open) {
      const px = reducedMotion ? 0 : pointer.sx, py = reducedMotion ? 0 : pointer.sy;
      const idleX = fine && mouseIn ? 0 : (reducedMotion ? 0 : Math.sin(t * 0.5) * 0.25), idleY = fine && mouseIn ? 0 : (reducedMotion ? 0 : Math.cos(t * 0.37) * 0.2);
      const calm = 1 - 0.75 * pWallK;
      camera.position.set(pathX(camZ) + sway.x + (px + idleX) * 0.55 * calm, pathY(camZ) - 0.15 + (py + idleY) * 0.3 * calm, camZ);
      look.set(pathX(camZ - 8), pathY(camZ - 8) - 0.1, camZ - 8);
      camera.lookAt(look);
      camera.rotateY(sway.yaw - (px + idleX) * 0.1 * calm);
      camera.rotateX(sway.pitch + (py + idleY) * 0.07 * calm);
    }

    // tema: scuro nella prima metà, chiaro dalla quinta opera in poi; il pulsante inverte
    const autoLight = zf < workZ(3) - STEP * 0.5;
    setTheme(autoLight !== state.flipped);
    bg.copy(THEME.dark.bg).lerp(THEME.light.bg, state.theme);
    ln.copy(THEME.dark.line).lerp(THEME.light.line, state.theme);
    renderer.setClearColor(bg, 1);
    scene.fog.color.copy(bg); bgUniform.value.copy(bg);
    lineMat.color.copy(ln);

    // lettere: svaniscono quando la camera le attraversa
    letters.forEach((m, i) => {
      const d = camera.position.z - m.position.z;
      letterMat[i].color.copy(ln);
      letterMat[i].opacity = Math.min(1, Math.max(0, (d - 0.6) / 2.2)) * (1 - dimAll.value);
      m.visible = d > 0.5;
    });

    // opere: staccate dal muro quando il cursore le tocca
    for (const m of pickable) {
      const u = m.userData;
      if (!u.detached) m.position.copy(u.home).addScaledVector(u.normal, u.lift);
      m.material.uniforms.uDim.value = state.open && state.open.m === m ? 0 : dimAll.value;
    }

    // testi fissi
    const pIntro = Math.min(1, Math.max(0, (CAM_START - camZ) / 5));
    intro.style.opacity = (1 - pIntro).toFixed(3);
    intro.style.transform = `translate3d(0, ${(-pIntro * 40).toFixed(1)}px, 0)`;
    intro.style.visibility = pIntro >= 1 ? 'hidden' : 'visible';
    const showWork = inGallery && !state.open;
    hudWork.classList.toggle('is-on', showWork);
    const pWall = Math.min(1, Math.max(0, (state.camEnd + 5 - camZ) / 4));
    wall.style.opacity = (state.open ? 0 : pWall).toFixed(3);
    wall.style.visibility = pWall <= 0 ? 'hidden' : 'visible';
  });

  // spegne il render quando l'uscita copre tutto lo schermo
  ScrollTrigger.create({ trigger: '#uscita', start: 'top top', onToggle: (self) => stage.setActive(!self.isActive) });

  window.__vano = { state, works, thumbs, openWork, closeWork, goToWork, camera };

  await boot([], {
    onReady() {
      if (reducedMotion) return;
      gsap.from('[data-in]', { yPercent: 60, autoAlpha: 0, duration: 0.9, ease: 'power4.out', stagger: 0.08, delay: 0.25 });
      letters.forEach((m, i) => gsap.from(m.position, { z: m.userData.home.z - 26, duration: 1.5, ease: 'power4.out', delay: 0.15 + i * 0.11 }));
      gsap.from(lineMat, { opacity: 0, duration: 1.2, ease: 'power2.out' });
    },
  });

  // reveal del titolo d'uscita
  document.querySelectorAll('[data-split="words"]').forEach((el) => {
    const words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', el.textContent.trim());
    el.innerHTML = words.map((w) => `<span class="w" aria-hidden="true"><span class="c">${w}</span></span>`).join(' ');
    if (!reducedMotion) gsap.from(el.querySelectorAll('.c'), { yPercent: 110, duration: 0.9, ease: 'power4.out', stagger: 0.05, scrollTrigger: { trigger: el, start: 'top 85%' } });
  });
}
