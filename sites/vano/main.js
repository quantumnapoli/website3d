// VANO — un corridoio disegnato a fil di ferro, otto opere su pareti, soffitto e pavimento.
// Lo scroll è il passo: la camera avanza lungo un corridoio che curva, perde il pavimento e si avvita.
// Le opere si staccano dal muro al passaggio; aperte, volano al centro e la camera gira loro attorno.
// In fondo la parete si frantuma in pannelli e la camera la attraversa.
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, loadTexture, splitText,
  webglAvailable, noWebGLFallback, reducedMotion, isMobile,
} from './_shared/engine/core.js';

const WORKS = [
  { id: 'marea', title: 'Marea ferma', kind: 'Pittura generativa', wall: 'R', ar: 0.8, depth: 0.06, tech: 'Immagine calcolata, ciclo continuo', size: 'Verticale, 4:5',
    text: 'Un orizzonte ridotto a fasce di colore. Il sole resta sospeso un attimo prima di toccare l\'acqua, e non scende mai.' },
  { id: 'alveare', title: 'Alveare', kind: 'Scultura di luce', wall: 'L', ar: 1, depth: 0.5, tech: 'Celle estruse, luce dall\'interno', size: 'Quadrato, 1:1',
    text: 'Centinaia di celle uguali, accese una per una. Da lontano è un disegno, da vicino è una città vista dall\'alto.' },
  { id: 'semina', title: 'Semina', kind: 'Sistema di particelle', wall: 'C', ar: 1.787, depth: 0.06, tech: 'Punti in movimento, regole semplici', size: 'Orizzontale, 16:9',
    text: 'Migliaia di punti lasciati liberi su un campo verde. Nessuno li guida, eppure finiscono tutti nello stesso vortice.' },
  { id: 'controluce', title: 'Controluce', kind: 'Studio sul movimento', wall: 'L', ar: 0.8, depth: 0.06, tech: 'Lunga esposizione', size: 'Verticale, 4:5',
    text: 'Un passo di danza tenuto aperto finché il corpo diventa scia. Resta il gesto, la persona è già altrove.' },
  { id: 'erbario', title: 'Erbario', kind: 'Botanica sintetica', wall: 'R', ar: 0.8, depth: 0.32, tech: 'Fiori modellati, luce da scanner', size: 'Verticale, 4:5',
    text: 'Tre fiori che non sono mai cresciuti, schiacciati sul vetro come campioni. Una classificazione di cose inventate.' },
  { id: 'moire', title: 'Moiré n. 4', kind: 'Arte ottica', wall: 'F', ar: 1, depth: 0.06, tech: 'Scacchiera deformata, solo bianco e nero', size: 'Quadrato, 1:1',
    text: 'Una scacchiera tirata verso il centro finché il pavimento sembra cedere. Sta sotto i piedi: conviene guardare dove si cammina.' },
  { id: 'corrente', title: 'Corrente', kind: 'Disegno al tratto', wall: 'R', ar: 1.787, depth: 0.06, tech: 'Linee parallele, un solo spessore', size: 'Orizzontale, 16:9',
    text: 'Linee tutte uguali che non si toccano mai. Basta spostarle di poco perché sembrino acqua.' },
  { id: 'neon', title: 'Vetro acceso', kind: 'Installazione', wall: 'L', ar: 0.8, depth: 0.55, tech: 'Tubi luminosi, stanza vuota', size: 'Verticale, 4:5',
    text: 'Quattro tubi di luce scendono dal soffitto e si piegano sul pavimento. Il resto della stanza serve a lasciarli parlare.' },
];
const WALL_NAME = { R: 'parete destra', L: 'parete sinistra', C: 'soffitto', F: 'pavimento' };

// ---------- geometria del corridoio ----------
const W = 8, H = 5;                       // larghezza e altezza della sezione
const hw = W / 2, hh = H / 2;
const Z_START = 34, Z_WALL = -136;        // inizio della griglia (vestibolo dietro l'ingresso) e parete di fondo
const WZ = [-24, -34, -47, -62, -79, -98, -108, -118]; // profondità delle otto opere
const CAM_START = 5, CAM_INTRO = 30;      // camera all'ingresso; camera durante il caricamento
const AHEAD = 6;                          // l'opera "corrente" è quella a circa 6 unità davanti alla camera
const PIT0 = -40, PIT1 = -56;             // tratto senza pavimento (resta una passerella)
const TW0 = -66, TW1 = -92;               // tratto in cui il corridoio si avvita di mezzo giro
const SIGNAL = '#ff4a1c';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
// dritto nel vestibolo e davanti alla parete di fondo, curve decise in mezzo
const env = (z) => smooth(-6, -20, z) * smooth(Z_WALL + 2, Z_WALL + 20, z);
const pathX = (z) => 4.6 * Math.sin(z * 0.066) * env(z);
const pathY = (z) => 1.8 * Math.sin(z * 0.05 + 0.6) * env(z);
const roll = (z) => Math.PI * smooth(TW0, TW1, z);
const inPit = (z) => z <= PIT0 && z > PIT1;

const THEME = {
  dark: { bg: new THREE.Color('#0a0a0b'), line: new THREE.Color('#efece4') },
  light: { bg: new THREE.Color('#f2efe8'), line: new THREE.Color('#131313') },
};

const $ = (s) => document.querySelector(s);
const pad = (n) => String(n).padStart(2, '0');
const html = document.documentElement;

// ---------- elenchi in HTML (indice, uscita, fallback) ----------
function buildLists() {
  $('#ticks').innerHTML = WORKS.map((w) => `<li><span>${w.title}</span><i></i></li>`).join('');
  $('#indexList').innerHTML = WORKS.map((w, i) => `<li><button type="button" data-go="${i}"><span class="index__n">${pad(i + 1)}</span><span class="index__t">${w.title}</span><span class="index__k">${w.kind}</span></button></li>`).join('');
  $('#exitList').innerHTML = WORKS.map((w, i) => `<li><span>${pad(i + 1)}</span>${w.title}</li>`).join('');
  $('#fallback').innerHTML = WORKS.map((w) => `<figure><img src="media/${w.id}.webp" alt="${w.title}, ${w.kind.toLowerCase()}" loading="lazy" decoding="async"><figcaption><strong>${w.title}</strong><span>${w.kind}</span><p>${w.text}</p></figcaption></figure>`).join('');
}
buildLists();

// reveal del titolo d'uscita (vale anche senza WebGL)
function exitReveal() {
  document.querySelectorAll('[data-split="words"]').forEach((el) => {
    const pieces = splitText(el, 'words');
    if (!reducedMotion) gsap.from(pieces, { yPercent: 110, duration: 0.9, ease: 'power4.out', stagger: 0.05, scrollTrigger: { trigger: el, start: 'top 85%' } });
  });
}

// pulsanti magnetici: solo con puntatore fine
function magnetic() {
  if (reducedMotion || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  document.querySelectorAll('.tool, .hud__open, .exit__btn, .sheet__next').forEach((el) => {
    const x = gsap.quickTo(el, 'x', { duration: 0.35, ease: 'power3' }), y = gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      x((e.clientX - r.left - r.width / 2) * 0.32); y((e.clientY - r.top - r.height / 2) * 0.32);
    });
    el.addEventListener('pointerleave', () => gsap.to(el, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1, 0.45)', overwrite: 'auto' }));
  });
}

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

if (!webglAvailable()) {
  noWebGLFallback();
  html.classList.remove('is-intro');
  html.classList.add('is-ready');
  exitReveal();
  ScrollTrigger.refresh();
} else {
  start();
}

async function start() {
  window.scrollTo(0, 0);
  const portrait = () => window.innerWidth / window.innerHeight < 0.8;
  const baseFov = () => (portrait() ? 74 : 56);
  const stage = createStage({ fov: baseFov(), near: 0.1, far: 170, cameraPosition: [0, 0, CAM_INTRO], clearColor: 0x0a0a0b, clearAlpha: 1, toneMapping: THREE.NoToneMapping });
  const { scene, camera, renderer } = stage;
  scene.fog = new THREE.Fog(THEME.dark.bg.clone(), 10, 52);
  const V = () => new THREE.Vector3();

  // ----- sistema di riferimento della sezione a profondità z: centro, destra, alto (ruotati nel tratto avvitato) -----
  const F = { c: V(), r: V(), u: V() };
  const frame = (z) => {
    const a = roll(z);
    F.c.set(pathX(z), pathY(z), z); F.r.set(Math.cos(a), Math.sin(a), 0); F.u.set(-Math.sin(a), Math.cos(a), 0);
    return F;
  };
  const P = (z, lx, ly, out) => { frame(z); return out.copy(F.c).addScaledVector(F.r, lx).addScaledVector(F.u, ly); };
  const tangent = (z, out) => out.set((pathX(z + 0.05) - pathX(z - 0.05)) / 0.1, (pathY(z + 0.05) - pathY(z - 0.05)) / 0.1, 1).normalize();

  // ----- linee del corridoio -----
  const pts = [], tints = [];
  const a3 = V(), b3 = V();
  const tintAt = (z) => smooth(PIT0 + 3, PIT0 - 1, z) * smooth(PIT1 - 3, PIT1 + 1, z); // nel vuoto le linee prendono il colore di segnale
  const seg = (za, ax, ay, zb, bx, by) => {
    P(za, ax, ay, a3); P(zb, bx, by, b3);
    pts.push(a3.x, a3.y, a3.z, b3.x, b3.y, b3.z); tints.push(tintAt(za), tintAt(zb));
  };
  const DEEP = [1, 2, 3.5, 5.5, 8, 11, 15]; // livelli del pozzo sotto il pavimento
  for (let z = Z_START; z > Z_WALL; z--) {
    const pit = inPit(z), pitRing = z < PIT0 && z > PIT1;
    // anello: soffitto e pareti sempre; il pavimento manca sul vuoto (resta il piolo della passerella)
    seg(z, hw, -hh, z, hw, hh); seg(z, hw, hh, z, -hw, hh); seg(z, -hw, hh, z, -hw, -hh);
    if (pitRing) seg(z, -1, -hh, z, 1, -hh); else seg(z, -hw, -hh, z, hw, -hh);
    // linee lungo il corridoio: pavimento e soffitto, poi le due pareti
    for (let i = 0; i <= W; i++) {
      const lx = -hw + i;
      seg(z, lx, hh, z - 1, lx, hh);
      if (!pit || i === 0 || i === W || i === 3 || i === 5) seg(z, lx, -hh, z - 1, lx, -hh);
    }
    for (let j = 1; j < H; j++) { seg(z, -hw, -hh + j, z - 1, -hw, -hh + j); seg(z, hw, -hh + j, z - 1, hw, -hh + j); }
    // il pozzo: le pareti scendono sotto il pavimento
    if (pit) for (const d of DEEP) { seg(z, -hw, -hh - d, z - 1, -hw, -hh - d); seg(z, hw, -hh - d, z - 1, hw, -hh - d); }
    if (pit || z === PIT1) { seg(z, -hw, -hh, z, -hw, -hh - 15); seg(z, hw, -hh, z, hw, -hh - 15); }
    if (z === PIT0 || z === PIT1) {
      for (const d of DEEP) seg(z, -hw, -hh - d, z, hw, -hh - d);
      for (let i = 1; i < W; i++) seg(z, -hw + i, -hh, z, -hw + i, -hh - 15);
    }
  }
  const lineVert = /* glsl */`
    attribute float aTint; attribute vec3 aDir;
    uniform float uLen;
    varying float vTint; varying float vDepth; varying float vZ;
    void main() {
      vec3 p = position + aDir * uLen;
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      vDepth = -mv.z; vZ = position.z; vTint = aTint;
      gl_Position = projectionMatrix * mv;
    }`;
  const lineFrag = /* glsl */`
    uniform vec3 uLine; uniform vec3 uSignal; uniform vec3 uBg;
    uniform float uNear; uniform float uFar; uniform float uOpacity; uniform float uDrawZ;
    varying float vTint; varying float vDepth; varying float vZ;
    void main() {
      if (vZ > uDrawZ) discard;
      vec3 c = mix(uLine, uSignal, vTint);
      float f = smoothstep(uNear, uFar, vDepth);
      c = mix(c, uBg, clamp(f + 1.0 - uOpacity, 0.0, 1.0));
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }`;
  const uLine = { value: THEME.dark.line.clone() }, uBg = { value: THEME.dark.bg.clone() }, uSignal = { value: new THREE.Color(SIGNAL) };
  const uDrawZ = { value: CAM_INTRO - 52 }, uLineOp = { value: 1 };
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  lineGeo.setAttribute('aTint', new THREE.Float32BufferAttribute(tints, 1));
  lineGeo.setAttribute('aDir', new THREE.Float32BufferAttribute(new Float32Array(pts.length), 3));
  const lineMat = new THREE.ShaderMaterial({
    vertexShader: lineVert, fragmentShader: lineFrag,
    uniforms: { uLine, uSignal, uBg, uNear: { value: 10 }, uFar: { value: 52 }, uOpacity: uLineOp, uDrawZ, uLen: { value: 0 } },
  });
  const lines = new THREE.LineSegments(lineGeo, lineMat);
  lines.frustumCulled = false;
  scene.add(lines);

  // ----- scie di velocità: segmenti nulli da fermi, che si stirano all'indietro quando si corre -----
  const streakLen = { value: 0 };
  {
    const sp = [], sd = [], st = [];
    let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const tv = V();
    for (let z = Z_START - 2; z > Z_WALL + 4; z -= 0.55) {
      const side = Math.floor(rnd() * 4), k = rnd() * 2 - 1;
      const lx = side === 0 ? hw - 0.25 : side === 1 ? -hw + 0.25 : k * (hw - 0.4);
      const ly = side === 2 ? hh - 0.25 : side === 3 ? -hh + 0.25 : k * (hh - 0.4);
      if (side === 3 && inPit(Math.round(z))) continue;
      P(z, lx, ly, a3); tangent(z, tv);
      sp.push(a3.x, a3.y, a3.z, a3.x, a3.y, a3.z); sd.push(0, 0, 0, tv.x, tv.y, tv.z); st.push(1, 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    g.setAttribute('aDir', new THREE.Float32BufferAttribute(sd, 3));
    g.setAttribute('aTint', new THREE.Float32BufferAttribute(st, 1));
    const m = new THREE.ShaderMaterial({
      vertexShader: lineVert, fragmentShader: lineFrag,
      uniforms: { uLine, uSignal, uBg, uNear: { value: 10 }, uFar: { value: 46 }, uOpacity: uLineOp, uDrawZ, uLen: streakLen },
    });
    const s = new THREE.LineSegments(g, m);
    s.frustumCulled = false;
    scene.add(s);
  }

  // ----- avanzamento vero del caricamento: font + otto immagini -----
  const load = { done: 0, total: 1 + WORKS.length };
  const tick = (p) => Promise.resolve(p).catch(() => null).then((v) => { load.done++; return v; });
  const fontP = tick(document.fonts ? document.fonts.load('800 200px "Bricolage Grotesque"') : null);
  const texArr = WORKS.map(() => null);
  const texP = WORKS.map((w, i) => tick(loadTexture(`media/${w.id}.webp`)).then((tex) => { texArr[i] = tex; return tex; }));

  // ----- stato -----
  const state = { p: 0, camZ: CAM_INTRO, current: -1, theme: 0, flipped: false, open: null, camEnd: Z_WALL + 10, shatter: 0, speed: 0 };
  const intro = { on: true, shown: 0, camZ: CAM_INTRO, lit: [{ v: 0 }, { v: 0 }, { v: 0 }, { v: 0 }], t0: performance.now(), min: reducedMotion ? 400 : 1600, entering: false, tl: null };

  // ----- lettere all'ingresso: quattro sagome piatte a profondità diverse -----
  const letterMat = [], letters = [];
  let lettersReady = false;
  Promise.race([fontP, new Promise((r) => setTimeout(r, 2500))]).then(() => [...'VANO'].forEach((ch, i) => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '800 430px "Bricolage Grotesque", system-ui, sans-serif';
    g.fillText(ch, 256, 280);
    const tex = new THREE.CanvasTexture(c); tex.anisotropy = 4;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, color: THEME.dark.line.clone(), fog: false, depthWrite: false, side: THREE.DoubleSide });
    letterMat.push(mat);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.7), mat);
    const kx = portrait() ? 0.5 : 1;
    m.position.set([-2.3, -0.88, 1.0, 3.3][i] * kx, [0.7, 0.95, 0.75, 1.0][i] + (portrait() ? 0.5 : 0), [-5, -6.5, -8, -9.5][i]);
    m.scale.setScalar(portrait() ? 0.62 : 1);
    scene.add(m);
    letters.push(m);
    lettersReady = letters.length === 4;
  }));

  // ----- opere: scatole (alcune sottili come fogli, alcune a spessore) con ombra piena sul muro -----
  const vert = /* glsl */`
    uniform float uBend; uniform float uDepth;
    varying vec2 vUv; varying float vDepth; varying float vFace;
    void main() {
      vUv = uv; vFace = normal.z;
      vec3 p = position;
      float c = cos(p.x * 3.14159);
      p.z += uBend * (c * 0.42 - 0.16 + sin((p.y + 0.5) * 3.14159 + (p.x + 0.5) * 2.4) * 0.1) / uDepth;
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      vDepth = -mv.z;
      gl_Position = projectionMatrix * mv;
    }`;
  const frag = /* glsl */`
    uniform sampler2D map; uniform vec3 uBg; uniform vec3 uSide; uniform vec3 uBack;
    uniform float uFog; uniform float uDim; uniform float uNear; uniform float uFar; uniform float uHasMap;
    varying vec2 vUv; varying float vDepth; varying float vFace;
    void main() {
      vec3 c = vFace > 0.5 ? mix(uSide, texture2D(map, vUv).rgb, uHasMap) : (vFace < -0.5 ? uBack : uSide);
      float f = smoothstep(uNear, uFar, vDepth) * uFog;
      c = mix(c, uBg, clamp(f + uDim, 0.0, 1.0));
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }`;
  const dimAll = { value: 0 };
  const boxGeo = new THREE.BoxGeometry(1, 1, 1, 24, 24, 1);
  const shadowGeo = new THREE.PlaneGeometry(1, 1);
  const shadowMat = new THREE.MeshBasicMaterial({ color: SIGNAL, fog: true });
  const sigCol = new THREE.Color(SIGNAL);
  function makeWork(i, depth) {
    const mat = new THREE.ShaderMaterial({
      vertexShader: vert, fragmentShader: frag,
      uniforms: {
        map: { value: texArr[i] }, uHasMap: { value: texArr[i] ? 1 : 0 }, uBg, uSide: uLine, uBack: uSignal,
        uFog: { value: 1 }, uDim: { value: 0 }, uBend: { value: 0 }, uDepth: { value: depth }, uNear: { value: 18 }, uFar: { value: 56 },
      },
    });
    texP[i].then((tex) => { if (tex) { mat.uniforms.map.value = tex; mat.uniforms.uHasMap.value = 1; } });
    const m = new THREE.Mesh(boxGeo, mat);
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.visible = false;
    m.userData = { i, lift: 0, detached: false, flying: false, depth, shadow, home: V(), homeQ: new THREE.Quaternion(), homeS: V(), normal: V(), ax: V(), ay: V() };
    scene.add(m, shadow);
    return m;
  }
  const X = V(), Y = V(), N = V(), T = V(), B = new THREE.Matrix4();
  const setHome = (m, wd, ht) => {
    const u = m.userData;
    B.makeBasis(X, Y, N);
    u.homeQ.setFromRotationMatrix(B);
    u.homeS.set(wd, ht, u.depth);
    u.normal.copy(N); u.ax.copy(X); u.ay.copy(Y);
    u.home.addScaledVector(N, u.depth / 2 + 0.02);
    m.position.copy(u.home); m.quaternion.copy(u.homeQ); m.scale.copy(u.homeS);
    u.shadow.quaternion.copy(u.homeQ); u.shadow.scale.set(wd, ht, 1);
  };
  const works = WORKS.map((w, i) => {
    const m = makeWork(i, w.depth);
    const z = WZ[i];
    m.userData.wz = z;
    tangent(z, T); frame(z);
    let wd, ht;
    if (w.wall === 'R' || w.wall === 'L') {
      ht = w.ar > 1.2 ? 3 : 3.9; wd = ht * w.ar;
      if (w.wall === 'R') { N.crossVectors(T, F.u).normalize(); X.copy(T); } else { N.crossVectors(F.u, T).normalize(); X.copy(T).negate(); }
      Y.crossVectors(N, X).normalize();
      P(z, w.wall === 'R' ? hw : -hw, 0, m.userData.home);
    } else {
      wd = w.ar > 1.2 ? 5.6 : 4.2; ht = wd / w.ar;
      frame(z);
      if (w.wall === 'F') { N.copy(F.u); Y.copy(T).negate(); } else { N.copy(F.u).negate(); Y.copy(T); }
      X.crossVectors(Y, N).normalize(); Y.crossVectors(N, X).normalize();
      P(z, 0, w.wall === 'F' ? -hh : hh, m.userData.home);
    }
    setHome(m, wd, ht);
    return m;
  });
  // miniature sulla parete di fondo
  frame(Z_WALL);
  const wallR = F.r.clone(), wallU = F.u.clone(), wallC = F.c.clone(), wallN = new THREE.Vector3(0, 0, 1);
  const wallQ = new THREE.Quaternion().setFromRotationMatrix(B.makeBasis(wallR, wallU, wallN));
  const thumbs = WORKS.map((w, i) => {
    const m = makeWork(i, 0.06);
    const u = m.userData;
    u.thumb = true;
    const col = i % 4, row = Math.floor(i / 4);
    const boxW = 1.62, boxH = 1.95;
    let wd = boxW, ht = wd / w.ar; if (ht > boxH) { ht = boxH; wd = ht * w.ar; }
    u.lx = -3 + col * 2; u.ly = row === 0 ? 1.2 : -1.2;
    u.home.copy(wallC).addScaledVector(wallR, u.lx).addScaledVector(wallU, u.ly);
    X.copy(wallR); Y.copy(wallU); N.copy(wallN);
    setHome(m, wd, ht);
    m.material.uniforms.uNear.value = 16; m.material.uniforms.uFar.value = 46;
    u.seed = [Math.sin(i * 12.9898) * 0.5, Math.cos(i * 78.233) * 0.5, 0.35 + 0.65 * Math.abs(Math.sin(i * 3.7 + 1))];
    u.axis = new THREE.Vector3(Math.sin(i * 2.1), Math.cos(i * 1.3), 0.4).normalize();
    return m;
  });
  const pickable = [...works, ...thumbs];

  // ----- parete di fondo: 40 pannelli che al termine si staccano e volano incontro alla camera -----
  const panelLineMat = new THREE.LineBasicMaterial({ color: THEME.dark.line.clone(), fog: true });
  const fillLine = new THREE.MeshBasicMaterial({ color: THEME.dark.line.clone(), fog: true, side: THREE.DoubleSide });
  const fillInk = new THREE.MeshBasicMaterial({ color: '#0a0a0b', fog: true, side: THREE.DoubleSide });
  const sqGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.5, -0.5, 0), new THREE.Vector3(0.5, -0.5, 0), new THREE.Vector3(0.5, 0.5, 0), new THREE.Vector3(-0.5, 0.5, 0)]);
  const fillGeo = new THREE.PlaneGeometry(0.94, 0.94);
  const panels = [];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const n = j * W + i;
    const g = new THREE.Group();
    g.add(new THREE.LineLoop(sqGeo, panelLineMat));
    const h = Math.abs(Math.sin(n * 12.9898 + 4.1) * 43758.5453) % 1;
    let fill = null;
    if (h < 0.5) { fill = new THREE.Mesh(fillGeo, h < 0.3 ? fillLine : fillInk); fill.visible = false; g.add(fill); }
    g.userData = {
      lx: -hw + 0.5 + i, ly: -hh + 0.5 + j, fill,
      seed: [Math.sin(n * 7.13) * 0.5, Math.cos(n * 3.71) * 0.5, 0.2 + 0.8 * (Math.abs(Math.sin(n * 5.3 + 2)))],
      axis: new THREE.Vector3(Math.sin(n * 1.7), Math.cos(n * 2.3), Math.sin(n * 0.9) * 0.6).normalize(),
    };
    g.position.copy(wallC).addScaledVector(wallR, g.userData.lx).addScaledVector(wallU, g.userData.ly);
    g.quaternion.copy(wallQ);
    scene.add(g);
    panels.push(g);
  }
  const qA = new THREE.Quaternion();
  // posa di un pannello (o di una miniatura) a un certo punto della frantumazione
  function burst(obj, u, e, zBase) {
    const len = Math.hypot(u.lx, u.ly) || 1;
    const rx = u.lx * (1 + e * 0.7) + (u.lx / len) * e * 2.2 + u.seed[0] * e * 2.4;
    const ry = u.ly * (1 + e * 0.7) + (u.ly / len) * e * 2.2 + u.seed[1] * e * 2.4;
    obj.position.copy(wallC).addScaledVector(wallR, rx).addScaledVector(wallU, ry);
    obj.position.z = zBase + e * (9 - u.seed[2] * 26); // alcuni vengono incontro, altri fuggono nel vuoto oltre la parete
    obj.quaternion.copy(wallQ).multiply(qA.setFromAxisAngle(u.axis, e * (0.5 + u.seed[2] * 2.2)));
  }
  function updateWall(s) {
    const e = Math.pow(clamp((s - 0.08) / 0.92), 0.85);
    const fs = smooth(0, 0.11, s);
    for (const g of panels) {
      const u = g.userData;
      burst(g, u, e, Z_WALL);
      if (u.fill) { u.fill.visible = fs > 0.01; u.fill.scale.setScalar(fs); }
    }
    for (const m of thumbs) {
      const u = m.userData;
      u.flying = s > 0.005;
      if (u.flying) { burst(m, u, e, Z_WALL + u.depth / 2 + 0.02 + fs * 0.25); u.shadow.visible = false; }
    }
  }

  // ----- percorso: lo scroll porta la camera fino alla parete, la tiene ferma un momento, poi la fa passare oltre -----
  const P_A = 0.81, P_B = 0.86, Z_END = Z_WALL - 7;
  const fitCamera = () => {
    // davanti alla parete di fondo la camera si ferma dove la parete entra tutta nello schermo
    const need = (hw + 1.7) / (Math.tan(THREE.MathUtils.degToRad(baseFov() / 2)) * camera.aspect);
    state.camEnd = Z_WALL + Math.max(9, need);
  };
  fitCamera();
  stage.onResize(fitCamera);
  const zOf = (p) => (p <= P_A ? CAM_START + (state.camEnd - CAM_START) * (p / P_A)
    : p <= P_B ? state.camEnd : state.camEnd + (Z_END - state.camEnd) * ((p - P_B) / (1 - P_B)));

  const lenis = smoothScroll();
  if (lenis) lenis.stop();
  const travel = gsap.to(state, {
    p: 1, ease: 'none',
    scrollTrigger: { trigger: '#top', start: 'top top', endTrigger: '#indice', end: 'bottom bottom', scrub: reducedMotion ? true : 0.9 },
  });
  const scrollForZ = (z) => {
    const st = travel.scrollTrigger;
    const p = clamp((z - CAM_START) / (state.camEnd - CAM_START)) * P_A;
    return st.start + (st.end - st.start) * p;
  };
  const goTo = (y) => { if (lenis) lenis.scrollTo(y, { duration: 1.6 }); else window.scrollTo({ top: y, behavior: 'auto' }); };
  const goToWork = (i) => goTo(scrollForZ(WZ[i] + AHEAD + 0.5));

  // ----- tema -----
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const bg = new THREE.Color(), ln = new THREE.Color(), ink = new THREE.Color('#0a0a0b');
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

  // ----- HUD: il titolo dell'opera entra lettera per lettera da dietro una maschera -----
  const hudWork = $('#hudWork'), hudTitle = $('#hudTitle'), hudNum = $('#hudNum'), hudMeta = $('#hudMeta');
  const tickEls = [...document.querySelectorAll('#ticks li')];
  const introEl = $('.intro'), wall = $('.wall');
  const skewTitle = gsap.quickSetter(hudTitle, 'skewX', 'deg');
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
      return splitText(hudTitle, 'chars');
    };
    gsap.killTweensOf(hudMeta);
    if (reducedMotion) { swap(); return; }
    const old = hudTitle.querySelectorAll('.c');
    gsap.timeline({ overwrite: 'auto' })
      .to(old.length ? old : hudTitle, { yPercent: -110, duration: 0.2, ease: 'power2.in', stagger: 0.008 })
      .to(hudMeta, { autoAlpha: 0, duration: 0.15 }, 0)
      .add(() => {
        const chars = swap();
        gsap.fromTo(chars, { yPercent: 115, rotate: 8 }, { yPercent: 0, rotate: 0, duration: 0.6, ease: 'power4.out', stagger: 0.022 });
        gsap.fromTo(hudMeta, { autoAlpha: 0, x: -14 }, { autoAlpha: 1, x: 0, duration: 0.5, ease: 'power3.out', delay: 0.12 });
      });
  }

  // ----- puntatore: sguardo, trascinamento per girare la testa, opera sotto il cursore -----
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2(0, 0);
  const tag = $('#tag'), tagText = $('#tagText'), ping = $('#ping');
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  let hovered = null, mouseIn = false;
  const head = { yaw: 0, pitch: 0, drag: false, moved: 0, lx: 0, ly: 0 };
  const tagX = gsap.quickTo(tag, 'x', { duration: 0.25, ease: 'power3' }), tagY = gsap.quickTo(tag, 'y', { duration: 0.25, ease: 'power3' });
  const uiTarget = (e) => !!(e.target.closest && e.target.closest('a, button, .sheet, .index, .s-uscita'));
  function pick(clientX, clientY) {
    if (intro.on) return null;
    ndc.set((clientX / window.innerWidth) * 2 - 1, -(clientY / window.innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickable, false)[0];
    return hit && hit.distance < 34 && !hit.object.userData.flying ? hit.object : null;
  }
  function setHover(m) {
    if (m === hovered) return;
    if (hovered) gsap.to(hovered.userData, { lift: 0, duration: 0.5, ease: 'power3.out', overwrite: 'auto' });
    hovered = m;
    if (m) gsap.to(m.userData, { lift: m.userData.thumb ? 0.6 : 0.7, duration: 0.5, ease: 'back.out(2)', overwrite: 'auto' });
    if (m) tagText.textContent = 'Apri';
    tag.classList.toggle('is-on', !!m);
    document.body.classList.toggle('is-pointing', !!m);
  }
  const headBack = () => gsap.to(head, { yaw: 0, pitch: 0, duration: 1.4, ease: 'power3.inOut', delay: 0.35, overwrite: 'auto' });
  const turnHead = (dx, dy) => {
    head.yaw = clamp(head.yaw + dx * 0.0052, -1.35, 1.35);
    head.pitch = clamp(head.pitch + dy * 0.004, -0.6, 0.6);
  };
  if (fine) {
    window.addEventListener('pointermove', (e) => {
      mouseIn = true;
      tagX(e.clientX); tagY(e.clientY);
      if (head.drag) {
        const dx = e.clientX - head.lx, dy = e.clientY - head.ly;
        head.lx = e.clientX; head.ly = e.clientY; head.moved += Math.abs(dx) + Math.abs(dy);
        if (head.moved > 6) {
          turnHead(dx, dy);
          setHover(null); tagText.textContent = 'Gira'; tag.classList.add('is-on'); document.body.classList.add('is-grabbing');
        }
        return;
      }
      if (state.open || uiTarget(e)) { setHover(null); return; }
      setHover(pick(e.clientX, e.clientY));
    }, { passive: true });
    window.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || state.open || intro.on || uiTarget(e) || reducedMotion) return;
      gsap.killTweensOf(head);
      head.drag = true; head.moved = 0; head.lx = e.clientX; head.ly = e.clientY;
    });
    const up = () => {
      if (!head.drag) return;
      head.drag = false;
      document.body.classList.remove('is-grabbing');
      if (head.moved > 6) { tag.classList.remove('is-on'); headBack(); }
    };
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  } else if (!reducedMotion) {
    // touch: il trascinamento orizzontale gira la testa, quello verticale resta lo scroll
    window.addEventListener('touchstart', (e) => {
      if (state.open || intro.on || uiTarget(e)) return;
      gsap.killTweensOf(head);
      head.drag = true; head.moved = 0; head.lx = e.touches[0].clientX;
    }, { passive: true });
    window.addEventListener('touchmove', (e) => {
      if (!head.drag) return;
      const dx = e.touches[0].clientX - head.lx;
      head.lx = e.touches[0].clientX; head.moved += Math.abs(dx);
      if (head.moved > 8) turnHead(dx * 1.6, 0);
    }, { passive: true });
    const end = () => { if (head.drag) { head.drag = false; headBack(); } };
    window.addEventListener('touchend', end, { passive: true });
    window.addEventListener('touchcancel', end, { passive: true });
  }
  window.addEventListener('click', (e) => {
    if (state.open || intro.on || uiTarget(e) || head.moved > 6) return;
    const m = pick(e.clientX, e.clientY);
    if (!m) return;
    if (!reducedMotion) gsap.fromTo(ping, { x: e.clientX, y: e.clientY, scale: 0.2, autoAlpha: 1 }, { scale: 1.7, autoAlpha: 0, duration: 0.6, ease: 'power3.out' });
    openWork(m);
  });

  // ----- posa "viva" di un'opera: si stacca dal muro, si gira verso chi passa, proietta l'ombra -----
  const lp = V(), lq = new THREE.Quaternion(), toCam = V(), fx = V(), fy = V();
  function livePose(m, camZ) {
    const u = m.userData;
    const k = u.thumb ? 0 : smooth(17, 8, camZ - u.wz) * (reducedMotion ? 0.6 : 1);
    const lift = u.lift + k * 0.95;
    lp.copy(u.home).addScaledVector(u.normal, lift);
    lq.copy(u.homeQ);
    const turn = u.thumb ? u.lift * 0.5 : k * 0.55 + u.lift * 0.25;
    if (turn > 0.001) {
      toCam.copy(camera.position).sub(lp).normalize();
      fx.crossVectors(u.ay, toCam).normalize(); fy.crossVectors(toCam, fx).normalize();
      qA.setFromRotationMatrix(B.makeBasis(fx, fy, toCam));
      lq.slerp(qA, Math.min(0.8, turn));
    }
    u.k = k; u.liftNow = lift;
  }

  // ----- apertura di un'opera: vola al centro, la camera le gira attorno, poi si accosta alla scheda -----
  const sheet = $('#sheet');
  const fwd = V(), right = V(), upv = V();
  let lastFocus = null;
  function targetFor(m, pos0, outP, outS) {
    const w = WORKS[m.userData.i];
    const d = 6.2;
    const vh = 2 * d * Math.tan(THREE.MathUtils.degToRad(baseFov() / 2)), vw = vh * camera.aspect;
    let ht, wd, ox = 0, oy = 0;
    if (portrait()) { wd = vw * 0.8; ht = wd / w.ar; if (ht > vh * 0.4) { ht = vh * 0.4; wd = ht * w.ar; } oy = vh * 0.21; }
    else { ht = vh * 0.68; wd = ht * w.ar; if (wd > vw * 0.44) { wd = vw * 0.44; ht = wd / w.ar; } ox = -vw * 0.21; }
    outP.copy(pos0).addScaledVector(fwd, d).addScaledVector(right, ox).addScaledVector(upv, oy);
    outS.set(wd, ht, m.userData.depth);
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
    if (state.open || intro.on || m.userData.flying) return;
    setHover(null);
    gsap.killTweensOf(head);
    const u = m.userData;
    u.detached = true; u.lift = 0;
    camera.updateMatrixWorld();
    const pos0 = camera.position.clone(), quat0 = camera.quaternion.clone();
    camera.getWorldDirection(fwd); right.setFromMatrixColumn(camera.matrixWorld, 0); upv.setFromMatrixColumn(camera.matrixWorld, 1);
    const up0 = upv.clone();
    const center = pos0.clone().addScaledVector(fwd, 6.2), rel = pos0.clone().sub(center);
    const fromP = m.position.clone(), fromQ = m.quaternion.clone(), fromS = m.scale.clone();
    const toP = V(), toS = V();
    targetFor(m, pos0, toP, toS);
    const midS = toS.clone().multiplyScalar(0.78); midS.z = toS.z;
    const o = state.open = { m, fly: 0, orb: 0, side: 0, pos0, quat0 };
    u.shadow.visible = true;
    u.shadow.position.copy(u.home).addScaledVector(u.normal, -u.depth / 2).addScaledVector(u.ax, 0.4).addScaledVector(u.ay, -0.4);
    const apply = () => {
      m.position.lerpVectors(fromP, center, o.fly).lerp(toP, o.side);
      m.quaternion.slerpQuaternions(fromQ, quat0, o.fly);
      m.scale.lerpVectors(fromS, midS, o.fly).lerp(toS, o.side);
      m.material.uniforms.uBend.value = Math.sin(Math.PI * o.fly) * 1.5;
      m.material.uniforms.uDepth.value = m.scale.z;
      m.material.uniforms.uFog.value = 1 - o.fly;
      if (o.orb > 0 && o.orb < 1) {
        camera.position.copy(rel).applyAxisAngle(up0, o.orb * Math.PI * 2).add(center);
        camera.up.copy(up0); camera.lookAt(center);
      } else { camera.position.copy(pos0); camera.quaternion.copy(quat0); }
    };
    if (lenis) lenis.stop();
    html.classList.add('is-open');
    fillSheet(u.i);
    sheet.hidden = false;
    lastFocus = document.activeElement;
    const k = reducedMotion ? 0 : 1;
    gsap.set(sheet, { autoAlpha: 0 });
    o.tl = gsap.timeline({ onUpdate: apply })
      .to(o, { fly: 1, duration: 1.0 * k, ease: 'power3.inOut' }, 0)
      .to(o, { orb: 1, duration: 2.0 * k, ease: 'power2.inOut' }, 0.1 * k)
      .to(o, { side: 1, duration: 0.8 * k, ease: 'power3.inOut' }, 1.7 * k)
      .to(dimAll, { value: 0.82, duration: 0.9 * k, ease: 'power2.out' }, 0)
      .to(uLineOp, { value: 0.24, duration: 0.9 * k }, 0)
      .to(sheet, { autoAlpha: 1, duration: 0.4 * k }, 1.9 * k)
      .fromTo('.sheet__body > *', { y: 28, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.6 * k, ease: 'power3.out', stagger: 0.06 * k, onStart: () => $('#sheetClose').focus({ preventScroll: true }) }, 2.0 * k);
  }
  function closeWork(after) {
    const o = state.open;
    if (!o || o.closing) return;
    o.closing = true;
    o.tl.kill(); gsap.killTweensOf('.sheet__body > *');
    camera.position.copy(o.pos0); camera.quaternion.copy(o.quat0);
    const { m } = o, u = m.userData;
    const curP = m.position.clone(), curQ = m.quaternion.clone(), curS = m.scale.clone();
    const dur = reducedMotion ? 0 : 0.95;
    gsap.to(sheet, { autoAlpha: 0, duration: reducedMotion ? 0 : 0.25, onComplete: () => { sheet.hidden = true; } });
    const k = { t: 0 };
    gsap.to(k, {
      t: 1, duration: dur, ease: 'power3.inOut',
      onUpdate() {
        livePose(m, state.camZ);
        m.position.lerpVectors(curP, lp, k.t); m.quaternion.slerpQuaternions(curQ, lq, k.t); m.scale.lerpVectors(curS, u.homeS, k.t);
        m.material.uniforms.uBend.value = Math.sin(Math.PI * k.t) * 1.2;
        m.material.uniforms.uDepth.value = m.scale.z;
        m.material.uniforms.uFog.value = k.t;
      },
      onComplete() {
        u.detached = false; state.open = null;
        m.material.uniforms.uDepth.value = u.depth;
        html.classList.remove('is-open');
        if (lenis) lenis.start();
        if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
        if (after) after();
      },
    });
    gsap.to(dimAll, { value: 0, duration: dur, overwrite: true });
    gsap.to(uLineOp, { value: 1, duration: dur, overwrite: true });
  }
  $('#sheetClose').addEventListener('click', () => closeWork());
  $('#sheetNext').addEventListener('click', () => {
    const i = state.open ? state.open.m.userData.i : 0;
    closeWork(() => (i < WORKS.length - 1 ? goToWork(i + 1) : goTo(scrollForZ(state.camEnd))));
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

  // ----- apertura: il contatore traccia il corridoio, le lettere si accendono, la camera scatta dentro -----
  const countEl = $('#count'), numEl = $('#countNum');
  const titleLines = document.querySelectorAll('.intro__title [data-line]');
  const lateEls = document.querySelectorAll('.intro [data-in]');
  function finishIntro() {
    intro.on = false; intro.camZ = CAM_START;
    uDrawZ.value = 1e6;
    html.classList.remove('is-intro');
    html.classList.add('is-ready');
    countEl.remove();
    if (lenis) lenis.start();
    ScrollTrigger.refresh();
  }
  function enter() {
    intro.entering = true;
    if (reducedMotion) {
      intro.lit.forEach((l) => { l.v = 1; }); intro.camZ = CAM_START;
      finishIntro();
      return;
    }
    const tl = intro.tl = gsap.timeline({ onComplete: finishIntro });
    // anticipo: le lettere si accendono una alla volta, la camera arretra
    intro.lit.forEach((l, i) => tl.to(l, { keyframes: [{ v: 1, duration: 0.05 }, { v: 0.15, duration: 0.07 }, { v: 1, duration: 0.1 }], ease: 'none' }, 0.05 + i * 0.14));
    tl.to(intro, { camZ: CAM_INTRO + 3.5, duration: 0.8, ease: 'power2.out' }, 0);
    tl.to(numEl, { yPercent: -115, duration: 0.5, ease: 'power3.in' }, 0.45);
    tl.to('.intro__load', { autoAlpha: 0, duration: 0.25 }, 0.4);
    // colpo: lo scatto dentro il corridoio, un poco oltre il punto d'arrivo
    tl.to(intro, { camZ: CAM_START - 1.1, duration: 1.05, ease: 'power4.inOut' }, 0.8);
    // assestamento
    tl.to(intro, { camZ: CAM_START, duration: 0.85, ease: 'power2.inOut' }, 1.85);
    tl.fromTo(titleLines, { yPercent: 112, opacity: 1 }, { yPercent: 0, duration: 0.9, ease: 'power4.out', stagger: 0.1 }, 1.45);
    tl.fromTo(lateEls, { y: 26, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.7, ease: 'power3.out', stagger: 0.09 }, 1.8);
    tl.fromTo('.nav', { y: -30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.7, ease: 'power3.out' }, 1.75);
    if (intro.skip) tl.timeScale(4);
  }
  // l'apertura si può saltare: un clic, un tasto o la rotella la portano subito all'ingresso
  const skip = () => { if (!intro.on) return; intro.skip = true; intro.min = 0; if (intro.tl) intro.tl.timeScale(4); };
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((ev) => window.addEventListener(ev, skip, { passive: true }));

  // ----- ciclo di disegno -----
  const look = V(), camP = V();
  const sway = { yaw: 0, pitch: 0, x: 0 };
  const mobileK = isMobile ? 1.5 : 1;
  let prevZ = CAM_INTRO, vel = 0, fovNow = 0, lastShatter = -1;
  stage.onFrame((t, dt, pointer) => {
    // apertura: il contatore segue il caricamento vero (con una durata minima) e traccia le linee dal fondo verso chi guarda
    if (intro.on && !intro.entering) {
      const el = performance.now() - intro.t0;
      const target = el > 6000 ? 1 : Math.min(load.done / load.total, intro.min ? el / intro.min : 1);
      intro.shown = Math.min(target, intro.shown + (target - intro.shown) * Math.min(1, dt * 7) + dt * 0.08);
      numEl.textContent = String(Math.round(intro.shown * 100)).padStart(3, '0');
      if (intro.shown >= 0.999 && lettersReady) { intro.shown = 1; numEl.textContent = '100'; enter(); }
    }
    const camZ = intro.on ? intro.camZ : zOf(state.p);
    state.camZ = camZ;
    if (intro.on) uDrawZ.value = camZ - 52 + Math.pow(intro.shown, 0.62) * 58;

    // velocità: allarga il campo, stira le scie, piega le opere e inclina il titolo
    const raw = (camZ - prevZ) / Math.max(dt, 0.008); prevZ = camZ;
    vel += (raw - vel) * Math.min(1, dt * 9);
    const speedK = reducedMotion ? 0 : clamp((Math.abs(vel) - 5) / 32);
    state.speed = speedK;
    streakLen.value = speedK * 11 * (vel < 0 ? 1 : -1);
    const fov = baseFov() + speedK * 19;
    if (Math.abs(fov - fovNow) > 0.02 && !state.open) { fovNow = fov; camera.fov = fov; camera.updateProjectionMatrix(); }
    skewTitle(reducedMotion ? 0 : clamp(vel * 0.3, -11, 11));

    // opera corrente e sguardo che le si rivolge
    const zf = camZ - AHEAD;
    let idx = 0;
    for (let i = 1; i < WZ.length; i++) if (Math.abs(WZ[i] - zf) < Math.abs(WZ[idx] - zf)) idx = i;
    const inGallery = !intro.on && camZ < WZ[0] + AHEAD + 7 && camZ > WZ[WZ.length - 1] - 1.5;
    if (!state.open) setCurrent(inGallery ? idx : -1);
    const near = inGallery ? Math.max(0, 1 - Math.pow(Math.abs(zf - WZ[idx]) / 4.6, 2)) : 0;
    const wl = WORKS[idx].wall;
    const side = wl === 'R' ? 1 : wl === 'L' ? -1 : 0;
    const tyaw = near * -0.4 * side * mobileK;
    // sul bordo del vuoto lo sguardo scende, poi sale al soffitto
    const pitLook = smooth(PIT0 + 14, PIT0 + 5, camZ) * (1 - smooth(PIT0 + 2, PIT0 - 3, camZ)) * -0.22;
    const tpitch = near * (wl === 'C' ? 0.26 : wl === 'F' ? -0.26 : 0) * mobileK + pitLook;
    const kk = state.open ? 0 : 1 - Math.pow(0.002, dt);
    sway.yaw += (tyaw - sway.yaw) * kk; sway.pitch += (tpitch - sway.pitch) * kk;
    sway.x += (-side * near * 1.7 - sway.x) * kk; // si scosta verso la parete opposta per guardare l'opera più di fronte

    // frantumazione della parete
    const s = clamp((state.p - P_B) / (1 - P_B));
    state.shatter = s;
    if (s !== lastShatter) { lastShatter = s; updateWall(s); }

    const pWallK = clamp((state.camEnd + 8 - camZ) / 6);
    if (!state.open) {
      const still = reducedMotion ? 0 : 1;
      const px = pointer.sx * still, py = pointer.sy * still;
      const idle = fine && mouseIn ? 0 : still;
      const idleX = Math.sin(t * 0.5) * 0.25 * idle, idleY = Math.cos(t * 0.37) * 0.2 * idle;
      const calm = (1 - 0.7 * pWallK) * (intro.on ? 0.35 : 1);
      P(camZ, sway.x + (px + idleX) * 0.6 * calm, -0.15 + (py + idleY) * 0.32 * calm, camP);
      camera.position.copy(camP);
      P(camZ - 8, 0, -0.1, look);
      frame(camZ - 2.5); camera.up.copy(F.u);
      camera.lookAt(look);
      // guardarsi intorno: il puntatore sposta lo sguardo, il trascinamento gira la testa
      camera.rotateY(sway.yaw - (px + idleX) * 0.42 * calm + head.yaw);
      camera.rotateX(sway.pitch + (py + idleY) * 0.24 * calm + head.pitch);
    }

    // colori: scuro nella prima metà, chiaro dal tratto avvitato in poi; oltre la parete tutto diventa segnale
    const autoLight = zf < WZ[3] - 3;
    const out = smooth(0.5, 0.92, s);
    setTheme(out > 0.5 ? true : autoLight !== state.flipped);
    bg.copy(THEME.dark.bg).lerp(THEME.light.bg, state.theme).lerp(sigCol, out);
    ln.copy(THEME.dark.line).lerp(THEME.light.line, state.theme).lerp(ink, out);
    renderer.setClearColor(bg, 1);
    scene.fog.color.copy(bg); uBg.value.copy(bg); uLine.value.copy(ln);
    panelLineMat.color.copy(ln); fillLine.color.copy(ln);
    shadowMat.color.copy(sigCol).lerp(bg, Math.min(1, dimAll.value * 1.2));

    // lettere: accese dall'apertura, svaniscono quando la camera le attraversa
    letters.forEach((m, i) => {
      const d = camera.position.z - m.position.z;
      letterMat[i].color.copy(ln);
      letterMat[i].opacity = intro.lit[i].v * clamp((d - 0.6) / 2.2) * (1 - dimAll.value) * (1 - smooth(40, 60, d) * (intro.on ? 0 : 1));
      m.visible = d > 0.5 && letterMat[i].opacity > 0.004;
    });

    // opere
    for (const m of pickable) {
      const u = m.userData;
      m.material.uniforms.uDim.value = state.open && state.open.m === m ? 0 : dimAll.value;
      if (u.detached || u.flying) continue;
      livePose(m, camZ);
      m.position.copy(lp); m.quaternion.copy(lq);
      m.material.uniforms.uBend.value = u.k * (0.22 + 0.14 * Math.sin(t * 1.5 + u.i)) + (u.thumb ? 0 : speedK * 0.5) + u.lift * 0.25;
      // ombra piena sul muro: scivola in basso a destra man mano che l'opera si stacca
      const sh = u.shadow;
      sh.visible = u.liftNow > 0.03;
      if (sh.visible) sh.position.copy(u.home).addScaledVector(u.normal, -u.depth / 2).addScaledVector(u.ax, u.liftNow * 0.42).addScaledVector(u.ay, -u.liftNow * 0.42);
    }

    // testi fissi
    const pIntro = clamp((CAM_START - camZ) / 5);
    introEl.style.opacity = (1 - pIntro).toFixed(3);
    introEl.style.transform = `translate3d(0, ${(-pIntro * 40).toFixed(1)}px, 0)`;
    introEl.style.visibility = pIntro >= 1 ? 'hidden' : 'visible';
    hudWork.classList.toggle('is-on', inGallery && !state.open);
    const pWall = clamp((state.camEnd + 5 - camZ) / 4) * (1 - smooth(0, 0.12, s));
    wall.style.opacity = (state.open ? 0 : pWall).toFixed(3);
    wall.style.visibility = pWall <= 0 ? 'hidden' : 'visible';
  });

  // spegne il render quando l'uscita copre tutto lo schermo
  ScrollTrigger.create({ trigger: '#uscita', start: 'top top', onToggle: (self) => stage.setActive(!self.isActive) });

  window.__vano = { state, works, thumbs, panels, intro, head, openWork, closeWork, goToWork, goTo, scrollForZ, camera };

  exitReveal();
  magnetic();
}
