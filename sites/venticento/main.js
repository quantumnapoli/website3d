// Venticento — La linea di luce
// Il logo "20100" ha due zeri neri tagliati da una linea bianca: l'istante prima di ogni evento.
// Lo scroll apre quella linea (3D), la linea diventa la sala (video in scrub), la sala diventa metodo (particelle),
// poi lavori, show, ARTlab, sostenibilità; nel finale gli zeri tornano e si richiudono sulla linea.
import {
  THREE, gsap, ScrollTrigger, reducedMotion, isMobile, webglAvailable, smoothScroll,
  createStage, boot, mediaReady, customCursor, noWebGLFallback, dotTexture, autoReveal,
} from './_shared/engine/core.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const finePointer = window.matchMedia('(pointer: fine)').matches;

ScrollTrigger.config({ ignoreMobileResize: true });
smoothScroll();

/* ------------------------------------------------------------------ video */
// Sorgente desktop o mobile; se la variante mobile manca si ripiega sulla desktop.
function setSrc(v) {
  if (!v || v.dataset.loaded) return;
  v.dataset.loaded = '1';
  const mobile = isMobile && v.dataset.srcMobile;
  v.src = mobile ? v.dataset.srcMobile : v.dataset.src;
  if (mobile) v.addEventListener('error', () => { v.src = v.dataset.src; v.load(); }, { once: true });
  v.load();
}
// Scrub: un solo seek alla volta, al massimo uno per frame, solo quando la scena è attiva.
function scrubber(video) {
  const s = { p: 0, on: false };
  gsap.ticker.add(() => {
    if (!s.on || reducedMotion || video.seeking || video.readyState < 2) return;
    const d = video.duration;
    if (!d) return;
    const t = clamp(s.p) * (d - 0.06);
    if (Math.abs(video.currentTime - t) > 1 / 40) video.currentTime = t;
  });
  video.pause();
  return s;
}

const venue = $('.act1__media video');
const showVideo = $('.show__media video');
setSrc(venue);
const V = scrubber(venue);
const S = scrubber(showVideo);

/* ------------------------------------------------------------------ testo */
// "Encode": le lettere passano per glifi di codice prima di comporre la parola.
const GLYPHS = '01/<>[]{}=+#*_ABCDEFGHKMNPRSTVXZ';
function encode(el, { duration = 1.1, delay = 0 } = {}) {
  const final = el.dataset.text || (el.dataset.text = el.textContent);
  if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', final);
  if (reducedMotion) { el.textContent = final; return null; }
  const o = { p: 0 };
  return gsap.to(o, {
    p: 1, duration, delay, ease: 'power2.inOut',
    onUpdate() {
      const n = final.length, k = Math.floor(o.p * n);
      let out = '';
      for (let i = 0; i < n; i++) {
        const ch = final[i];
        out += (i < k || ch === ' ' || ch === ',' || ch === '.') ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      el.textContent = out;
    },
    onComplete: () => { el.textContent = final; },
  });
}
// Parole che si accendono una dopo l'altra (paragraph highlight).
function splitWords(el) {
  const words = el.textContent.trim().split(/\s+/);
  el.setAttribute('aria-label', el.textContent.trim());
  el.innerHTML = words.map((w) => `<span class="hw" aria-hidden="true">${w}</span>`).join(' ');
  return $$('.hw', el);
}
function countUp(el, to, { suffix = '', prefix = '' } = {}) {
  const o = { v: 0 };
  if (reducedMotion) { el.textContent = prefix + to + suffix; return; }
  gsap.to(o, { v: to, duration: 1.8, ease: 'power3.out', onUpdate: () => { el.textContent = prefix + Math.round(o.v) + suffix; } });
}

/* ------------------------------------------------------------------ 3D */
const hasGL = webglAvailable();
const H = { intro: 0, open: 0, fly: 0, dolly: 0, center: 0 }; // stato hero
const M = { show: 0, mix: 0, orbit: 0, sweep: 0 };             // stato metodo
const C = { op: 1 };                                             // opacità del canvas
const vis = { hero: true, metodo: false, finale: false };
let heroP = 0;
let gl = null;

if (hasGL) {
  try { gl = initGL(); } catch (e) { console.warn('WebGL non disponibile', e); noWebGLFallback(); }
} else {
  noWebGLFallback();
}

function buildEnvScene() {
  // studio procedurale per i riflessi delle sfere nere: soffitto, striscia bianca, striscia rossa, la linea sul fondo
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.BoxGeometry(24, 24, 24), new THREE.MeshBasicMaterial({ color: 0x030303, side: THREE.BackSide })));
  const panel = (w, h, color, k, pos, rot = [0, 0, 0]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos); m.rotation.set(...rot); s.add(m);
  };
  panel(14, 2.4, 0xffffff, 3.2, [0, 11, -1], [Math.PI / 2, 0, 0]);
  panel(1.4, 12, 0xffffff, 2.4, [-11, 1, 3], [0, Math.PI / 2, 0]);
  panel(1.6, 12, 0xba272d, 5, [11, 0, -1], [0, -Math.PI / 2, 0]);
  panel(20, 0.35, 0xffffff, 5, [0, 0, -11]);
  panel(6, 3, 0xffffff, 0.35, [0, -2, 11], [0, Math.PI, 0]);
  return s;
}

function initGL() {
  const stage = createStage({ fov: 35, cameraPosition: [0, 0, 9], exposure: 1.05 });
  const { scene, camera, renderer } = stage;
  const canvas = renderer.domElement;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(buildEnvScene(), 0.03).texture;
  pmrem.dispose();

  /* --- i due zeri del logo --- */
  const R = 1, GAP0 = 0.022, SEP = 1.075;
  const discMat = new THREE.MeshPhysicalMaterial({ color: 0x050505, roughness: 0.17, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.5 });
  const capMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const seg = isMobile ? [64, 32] : [96, 48];
  const geoTop = new THREE.SphereGeometry(R, seg[0], seg[1], 0, Math.PI * 2, 0, Math.PI / 2);
  const geoBot = new THREE.SphereGeometry(R, seg[0], seg[1], 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  const geoCap = new THREE.CircleGeometry(R * 0.999, seg[0]);
  const pair = new THREE.Group();
  const halves = [];
  [-SEP, SEP].forEach((x, i) => {
    const top = new THREE.Group(), bot = new THREE.Group();
    const capT = new THREE.Mesh(geoCap, capMat); capT.rotation.x = Math.PI / 2;
    const capB = new THREE.Mesh(geoCap, capMat); capB.rotation.x = -Math.PI / 2;
    top.add(new THREE.Mesh(geoTop, discMat), capT);
    bot.add(new THREE.Mesh(geoBot, discMat), capB);
    top.position.x = bot.position.x = x;
    pair.add(top, bot);
    halves.push({ top, bot, side: i ? 1 : -1 });
  });
  // la linea che attraversa i due zeri (nel logo esce un poco a sinistra e a destra)
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, depthWrite: false }));
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: dotTexture(), color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  glow.position.z = R + 0.15;
  pair.add(beam, glow);
  scene.add(pair);

  const key = new THREE.PointLight(0xffffff, 0, 40, 2); key.position.set(3, 3, 5);
  const rim = new THREE.PointLight(0xd8323a, 0, 40, 2); rim.position.set(0, 1.5, -4);
  const slitLight = new THREE.PointLight(0xffffff, 0, 8, 2); slitLight.position.set(0, 0, 1.6);
  scene.add(key, rim, slitLight, new THREE.AmbientLight(0xffffff, 0.04));

  /* --- pulviscolo di scena --- */
  const DUST = isMobile ? 450 : 1300;
  const dg = new THREE.BufferGeometry();
  const dp = new Float32Array(DUST * 3), dr = new Float32Array(DUST);
  for (let i = 0; i < DUST; i++) {
    dp[i * 3] = (Math.random() - 0.5) * 22; dp[i * 3 + 1] = (Math.random() - 0.5) * 13; dp[i * 3 + 2] = -9 + Math.random() * 13;
    dr[i] = Math.random();
  }
  dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  dg.setAttribute('aRnd', new THREE.BufferAttribute(dr, 1));
  const dustMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uSize: { value: 3.2 }, uPR: { value: renderer.getPixelRatio() }, uOpacity: { value: 0.55 }, uSlit: { value: 0 } },
    vertexShader: `
      attribute float aRnd; uniform float uTime, uSize, uPR, uSlit; varying float vA;
      void main(){
        vec3 p = position;
        p.x += sin(uTime*.11 + aRnd*40.)*.5; p.y += cos(uTime*.09 + aRnd*23.)*.45 + uTime*.03*(aRnd-.5);
        vec4 mv = modelViewMatrix*vec4(p,1.);
        gl_Position = projectionMatrix*mv;
        float tw = .35 + .65*pow(abs(sin(uTime*(.4+aRnd) + aRnd*60.)), 2.);
        float nearSlit = exp(-abs(p.y)*1.8) * uSlit;
        vA = tw*(.55 + nearSlit*1.6);
        gl_PointSize = uSize*uPR*(.4+aRnd*1.1)*(9./-mv.z);
      }`,
    fragmentShader: `
      uniform float uOpacity; varying float vA;
      void main(){ float d = length(gl_PointCoord-.5); float a = smoothstep(.5,.0,d); gl_FragColor = vec4(vec3(1.,.97,.94), a*vA*uOpacity); }`,
  });
  const dust = new THREE.Points(dg, dustMat);
  scene.add(dust);

  /* --- metodo: idea → progetto → produzione --- */
  const morph = buildMorph(renderer);
  scene.add(morph.points);

  /* --- frame loop --- */
  const tmp = new THREE.Vector3();
  let viewOffset = false;
  const finaleEl = $('#contatti');
  stage.onFrame((t, dt, ptr) => {
    canvas.style.opacity = C.op;
    stage.setActive((vis.hero && (heroP < 0.42 || heroP > 0.86) && C.op > 0.01) || vis.metodo || vis.finale);
    dustMat.uniforms.uTime.value = t;
    morph.mat.uniforms.uTime.value = t;

    const W = window.innerWidth, Hh = window.innerHeight;
    const visH = 2 * 9 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const upp = visH / Hh; // unità mondo per pixel a z = 0 con la camera a 9
    const fit = Math.min(1, (W < 760 ? 0.86 : 0.46) * visH * camera.aspect / 4.3, 0.5 * visH / 2);

    // ---- sfere: hero o finale ----
    let gap, spread, beamW, beamH, glowA, baseY, lightK, finOY = 0;
    const fr = finaleEl.getBoundingClientRect();
    const inFinale = vis.finale && fr.top < Hh;
    if (inFinale) {
      const c = clamp(fr.top / (Hh * 0.9));
      const e = c * c * (3 - 2 * c);
      gap = GAP0 + e * 2.4; spread = e * 0.6; beamW = 6.4 + e * 6; beamH = 0.02; glowA = 0.35 + e * 0.5;
      const screenY = fr.top + Hh * (W < 760 ? 0.21 : 0.25);
      finOY = Hh / 2 - screenY; baseY = 0; lightK = 1;
      pair.scale.setScalar(fit * (W < 760 ? 0.8 : 0.9));
      pair.position.y = baseY;
      pair.visible = true;
    } else {
      const o = H.open, f = H.fly;
      gap = GAP0 + o * 0.75 + f * f * 9;
      spread = f * 1.4;
      beamW = 6.4 * H.intro + f * 60;
      beamH = lerp(0.02 + o * 0.03, 0.006, f);
      glowA = H.intro * 0.2 + o * 0.8 - f * 0.6;
      baseY = -(1 - H.intro) * 0.5; // la posizione in alto la dà il view offset della camera
      lightK = H.intro;
      pair.scale.setScalar(fit * lerp(1, 1.08, o));
      pair.position.y = baseY;
      pair.visible = M.show < 0.98 && f < 0.999;
    }
    halves.forEach(({ top, bot, side }) => {
      top.position.y = gap / 2; bot.position.y = -gap / 2;
      top.position.x = bot.position.x = side * (SEP + spread);
      top.rotation.x = -spread * 0.35 - (inFinale ? 0 : H.open * 0.18);
      bot.rotation.x = spread * 0.35 + (inFinale ? 0 : H.open * 0.18);
    });
    beam.scale.set(Math.max(beamW, 0.0001), beamH, 1);
    glow.scale.set(Math.max(beamW, 0.001) * 1.1, 0.5 + gap * 1.6, 1);
    glow.material.opacity = clamp(glowA);
    capMat.color.setScalar(1 + H.open * 2.5);
    slitLight.intensity = (inFinale ? 4 : 2 + H.open * 26) * lightK;
    key.intensity = 34 * lightK;
    rim.intensity = (14 + H.open * 30) * lightK;
    key.position.set(ptr.sx * 6, 2 + ptr.sy * 3.5, 5);
    pair.rotation.z = ptr.sx * 0.05;
    pair.rotation.x = -ptr.sy * 0.12;
    dustMat.uniforms.uSlit.value = inFinale ? 0.3 : 0.25 + H.open * 0.8;

    // ---- particelle del metodo ----
    morph.points.visible = M.show > 0.001 && !inFinale;
    morph.mat.uniforms.uMix.value = M.mix;
    morph.mat.uniforms.uOpacity.value = M.show;
    morph.mat.uniforms.uSweep.value = Math.sin(t * 0.7) * 4.5;
    morph.mat.uniforms.uSweepK.value = clamp(M.mix - 1);
    const ms = (W < 760 ? 0.62 : 1) * lerp(0.35, 1, M.show);
    morph.points.scale.setScalar(ms);
    morph.points.position.y = W < 760 ? 0.9 : 0;
    morph.points.rotation.y = (1 - clamp(M.mix)) * t * 0.08;

    // ---- camera ----
    if (M.show > 0.001 && !inFinale) {
      const o = M.orbit;
      const th = -0.6 + o * 1.25 + ptr.sx * 0.08;
      const el = 0.16 + 0.26 * Math.sin(o * Math.PI) + ptr.sy * 0.05;
      const rad = lerp(10.5, 8.6, Math.sin(o * Math.PI)) + (1 - M.show) * 3;
      camera.position.set(Math.sin(th) * Math.cos(el) * rad, Math.sin(el) * rad, Math.cos(th) * Math.cos(el) * rad);
      camera.lookAt(tmp.set(0, W < 760 ? 0.6 : -0.1, 0));
      if (W >= 760) { camera.setViewOffset(W, Hh, -W * 0.16, 0, W, Hh); viewOffset = true; }
    } else {
      if (inFinale) {
        camera.setViewOffset(W, Hh, 0, finOY, W, Hh); viewOffset = true;
      } else {
        // camera all'altezza delle sfere (la linea resta dritta come nel logo), inquadratura spostata in alto
        const oy = lerp(W < 760 ? 0.2 : 0.16, 0, H.center) * Hh;
        camera.setViewOffset(W, Hh, 0, oy, W, Hh); viewOffset = true;
      }
      const z = inFinale ? 9 : lerp(9, 4.2, H.dolly);
      camera.position.set(ptr.sx * 0.35 * (1 - H.dolly), ptr.sy * 0.12 * (1 - H.dolly), z);
      camera.lookAt(tmp.set(0, 0, 0));
    }
  });

  return { stage };
}

// Tre forme per le stesse particelle: nuvola (idea), blueprint (progetto), sala viva (produzione).
function buildMorph(renderer) {
  const N = isMobile ? 4200 : 9000;
  const A = new Float32Array(N * 3), B = new Float32Array(N * 3), Cc = new Float32Array(N * 3);
  const cA = new Float32Array(N * 3), cB = new Float32Array(N * 3), cC = new Float32Array(N * 3);
  const rnd = new Float32Array(N);
  const set = (arr, i, x, y, z) => { arr[i * 3] = x; arr[i * 3 + 1] = y; arr[i * 3 + 2] = z; };
  const RED = [0.73, 0.15, 0.18], WHITE = [1, 0.97, 0.93], COOL = [0.62, 0.68, 0.78];

  // A — l'idea: nucleo luminoso, alone e un'orbita sottile
  for (let i = 0; i < N; i++) {
    rnd[i] = Math.random();
    if (Math.random() < 0.16) {
      const a = Math.random() * Math.PI * 2, r = 2.5 + (Math.random() - 0.5) * 0.12;
      const x = Math.cos(a) * r, z = Math.sin(a) * r, y = (Math.random() - 0.5) * 0.05;
      const tilt = 0.42;
      set(A, i, x, y * Math.cos(tilt) - z * Math.sin(tilt), y * Math.sin(tilt) + z * Math.cos(tilt));
      const c = Math.random() < 0.3 ? RED : WHITE; set(cA, i, c[0] * 0.9, c[1] * 0.9, c[2] * 0.9);
    } else {
      const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      const r = 0.15 + 1.75 * Math.pow(Math.random(), 1.9);
      set(A, i, s * Math.cos(th) * r, u * r, s * Math.sin(th) * r);
      const k = 1.15 - r / 2.2;
      set(cA, i, WHITE[0] * k, WHITE[1] * k * 0.96, WHITE[2] * k * 0.9);
    }
  }

  // B — il progetto: griglia a pavimento, palco, americana, schermo, quote rosse
  const segs = [];
  const L = (a, b, col) => segs.push({ a, b, col, len: Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) });
  const FY = -1.45;
  for (let x = -4.5; x <= 4.51; x += 0.75) L([x, FY, -3], [x, FY, 3], COOL);
  for (let z = -3; z <= 3.01; z += 0.75) L([-4.5, FY, z], [4.5, FY, z], COOL);
  const box = (x0, x1, y0, y1, z0, z1, col) => {
    const P = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
    [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(([p, q]) => L(P[p], P[q], col));
  };
  box(-2.8, 2.8, FY, -0.95, -2.9, -1.1, WHITE);
  [-3.3, 3.3].forEach((x) => { L([x - 0.1, FY, -2], [x - 0.1, 2.3, -2], WHITE); L([x + 0.1, FY, -2], [x + 0.1, 2.3, -2], WHITE); });
  L([-3.4, 2.2, -2], [3.4, 2.2, -2], WHITE); L([-3.4, 2.4, -2], [3.4, 2.4, -2], WHITE);
  for (let x = -3.4; x < 3.39; x += 0.4) L([x, 2.2, -2], [x + 0.2, 2.4, -2], WHITE), L([x + 0.2, 2.4, -2], [x + 0.4, 2.2, -2], WHITE);
  const sc = [[-2.1, -0.8], [2.1, -0.8], [2.1, 1.7], [-2.1, 1.7]];
  sc.forEach((p, i) => { const q = sc[(i + 1) % 4]; L([p[0], p[1], -2.75], [q[0], q[1], -2.75], WHITE); });
  L([-2.1, 0.45, -2.75], [2.1, 0.45, -2.75], RED);
  L([-4.5, FY, 3.35], [4.5, FY, 3.35], RED);
  for (let x = -4.5; x <= 4.51; x += 1.5) L([x, FY, 3.2], [x, FY, 3.5], RED);
  L([4.85, FY, -3], [4.85, FY, 3], RED);
  const total = segs.reduce((s, g) => s + g.len, 0);
  const cum = []; let acc = 0; segs.forEach((g) => { acc += g.len / total; cum.push(acc); });
  for (let i = 0; i < N; i++) {
    const r = Math.random(); let k = 0; while (cum[k] < r) k++;
    const g = segs[k], t = Math.random(), j = 0.006;
    set(B, i, lerp(g.a[0], g.b[0], t) + (Math.random() - 0.5) * j, lerp(g.a[1], g.b[1], t) + (Math.random() - 0.5) * j, lerp(g.a[2], g.b[2], t) + (Math.random() - 0.5) * j);
    const dim = g.col === COOL ? 0.55 : 1;
    set(cB, i, g.col[0] * dim, g.col[1] * dim, g.col[2] * dim);
  }

  // C — la produzione: LED wall con la linea del logo, platea di luci, fasci dall'americana
  for (let i = 0; i < N; i++) {
    const r = Math.random();
    if (r < 0.32) {
      const x = -2.1 + Math.random() * 4.2, y = -0.8 + Math.random() * 2.5;
      set(Cc, i, x, y, -2.75 + (Math.random() - 0.5) * 0.04);
      const onLine = Math.abs(y - 0.45) < 0.045;
      const wave = 0.35 + 0.65 * Math.pow(Math.abs(Math.sin(x * 1.3 + y * 0.6)), 3);
      const c = onLine ? [1.4, 1.38, 1.35] : [RED[0] * wave * 1.3, RED[1] * wave, RED[2] * wave];
      set(cC, i, ...c);
    } else if (r < 0.74) {
      const row = Math.floor(Math.random() * 11);
      const rad = 3.3 + row * 0.42, a = (Math.random() - 0.5) * 2.1;
      set(Cc, i, Math.sin(a) * rad, FY + 0.08 + row * 0.11 + Math.random() * 0.05, -2 + Math.cos(a) * rad);
      const k = 0.35 + Math.random() * 0.65;
      const c = Math.random() < 0.08 ? [1.2, 1.2, 1.2] : [WHITE[0] * k, WHITE[1] * k, WHITE[2] * k * 0.92];
      set(cC, i, ...c);
    } else {
      const src = Math.floor(Math.random() * 6), sx = -3 + src * 1.2;
      const tx = sx * 0.6 + (src % 2 ? 1.6 : -1.6), t = Math.pow(Math.random(), 0.8);
      const spread = t * 0.35;
      set(Cc, i, lerp(sx, tx, t) + (Math.random() - 0.5) * spread, lerp(2.2, FY, t) + (Math.random() - 0.5) * spread * 0.4, lerp(-2, 2.2, t) + (Math.random() - 0.5) * spread);
      const k = (1 - t) * 0.9 + 0.12;
      set(cC, i, k, k, k * 0.98);
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(A, 3));
  g.setAttribute('pB', new THREE.BufferAttribute(B, 3));
  g.setAttribute('pC', new THREE.BufferAttribute(Cc, 3));
  g.setAttribute('cA', new THREE.BufferAttribute(cA, 3));
  g.setAttribute('cB', new THREE.BufferAttribute(cB, 3));
  g.setAttribute('cC', new THREE.BufferAttribute(cC, 3));
  g.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 8);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: {
      uMix: { value: 0 }, uTime: { value: 0 }, uOpacity: { value: 0 }, uSize: { value: isMobile ? 4.6 : 4.2 },
      uPR: { value: renderer.getPixelRatio() }, uSweep: { value: 0 }, uSweepK: { value: 0 },
    },
    vertexShader: `
      attribute vec3 pB; attribute vec3 pC; attribute vec3 cA; attribute vec3 cB; attribute vec3 cC; attribute float aRnd;
      uniform float uMix, uTime, uSize, uPR, uSweep, uSweepK;
      varying vec3 vCol;
      void main(){
        float a = smoothstep(aRnd*.35, aRnd*.35+.65, clamp(uMix,0.,1.));
        float b = smoothstep(aRnd*.35, aRnd*.35+.65, clamp(uMix-1.,0.,1.));
        vec3 p = mix(mix(position, pB, a), pC, b);
        float turb = sin(a*3.14159) + sin(b*3.14159);
        p += vec3(sin(aRnd*61.+uTime*.7), cos(aRnd*37.+uTime*.6), sin(aRnd*91.+uTime*.5)) * (.015 + turb*.55);
        p *= 1. + (1.-a)*.035*sin(uTime*1.3 + aRnd*6.2831);
        vec3 col = mix(mix(cA, cB, a), cC, b);
        col += vec3(.9,.2,.22) * exp(-abs(p.x - uSweep)*2.2) * uSweepK * .9;
        vCol = col;
        vec4 mv = modelViewMatrix*vec4(p,1.);
        gl_Position = projectionMatrix*mv;
        float tw = .75 + .25*sin(uTime*(1.+aRnd*3.)+aRnd*50.);
        gl_PointSize = uSize*uPR*(.6+aRnd*.8)*tw*(8./-mv.z);
      }`,
    fragmentShader: `
      uniform float uOpacity; varying vec3 vCol;
      void main(){ float d = length(gl_PointCoord-.5); float a = smoothstep(.5,.05,d); gl_FragColor = vec4(vCol*a*uOpacity, a*uOpacity); }`,
  });
  const points = new THREE.Points(g, mat);
  points.visible = false;
  points.frustumCulled = false;
  return { points, mat };
}

/* ------------------------------------------------------------------ scroll */
const nav = $('.nav');
const prog = $('.progress');
const progLabel = $('.progress__label');

// ATTO 1 — apertura, linea, sala
(function act1() {
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: '#hero', pin: true, start: 'top top', end: () => '+=' + Math.round(window.innerHeight * (isMobile ? 4.6 : 5.2)), scrub: 0.8,
      onUpdate: (s) => {
        V.on = s.progress > 0.36 && s.progress < 0.96;
        heroP = s.progress;
      },
      onToggle: (s) => { if (!s.isActive && s.progress >= 1) V.on = false; },
    },
  });
  const media = $('.act1__media');
  tl.to('.act1__hint', { autoAlpha: 0, duration: 0.04 }, 0.02)
    .to(H, { open: 1, duration: 0.2, ease: 'power1.inOut' }, 0.06)
    .to('.act1__title .line:first-child', { yPercent: -60, xPercent: -6, autoAlpha: 0, duration: 0.14, ease: 'power2.in' }, 0.08)
    .to('.act1__title .line--r', { yPercent: 60, xPercent: 6, autoAlpha: 0, duration: 0.14, ease: 'power2.in' }, 0.08)
    .to(['.act1__sub', '.act1__kicker'], { autoAlpha: 0, y: -20, duration: 0.08 }, 0.08)
    .to(H, { fly: 1, center: 1, duration: 0.14, ease: 'power2.in' }, 0.22)
    .to(H, { dolly: 1, duration: 0.2, ease: 'power1.inOut' }, 0.16)
    .fromTo('.slit', { autoAlpha: 0, scaleX: 0.25 }, { autoAlpha: 1, scaleX: 1, duration: 0.04 }, 0.33)
    .to(C, { op: 0, duration: 0.04 }, 0.36)
    .fromTo(media, { clipPath: 'inset(50% 0% 50% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.1, ease: 'power2.inOut' }, 0.39)
    .to('.slit', { autoAlpha: 0, duration: 0.05 }, 0.44)
    .to(V, { p: 1, duration: 0.54 }, 0.4);
  // frasi cinetiche sopra la sala
  $$('.kin').forEach((el, i) => {
    const at = 0.47 + i * 0.1;
    tl.fromTo(el, { autoAlpha: 0, y: 40, letterSpacing: '.04em' }, { autoAlpha: 1, y: 0, letterSpacing: '-.02em', duration: 0.04, ease: 'power2.out' }, at)
      .to(el, { autoAlpha: 0, y: -40, duration: 0.03, ease: 'power2.in' }, at + 0.065);
  });
  const st = $('.act1__statement');
  const words = splitWords(st);
  tl.to(st, { autoAlpha: 1, duration: 0.02 }, 0.76)
    .to(words, { opacity: 1, stagger: 0.006, duration: 0.02 }, 0.77)
    .to(st, { autoAlpha: 0, y: -30, duration: 0.03 }, 0.885)
    // zoom-through: la sala si chiude in un cerchio, al centro nasce l'idea
    .fromTo(media, { clipPath: 'circle(75% at 50% 50%)' }, { clipPath: 'circle(0% at 50% 50%)', duration: 0.1, ease: 'power2.in', immediateRender: false }, 0.9)
    .to(C, { op: 1, duration: 0.02 }, 0.88)
    .to(M, { show: 1, duration: 0.1, ease: 'power2.out' }, 0.9);
})();

// ATTO 2 — metodo
(function metodo() {
  const steps = $$('.step');
  const axis = $$('.metodo__axis i');
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: '#metodo', pin: true, start: 'top top', end: () => '+=' + Math.round(window.innerHeight * 3.2), scrub: 0.8 },
  });
  tl.to(M, { orbit: 1, duration: 1 }, 0)
    .to(M, { mix: 1, duration: 0.2, ease: 'power2.inOut' }, 0.24)
    .to(M, { mix: 2, duration: 0.2, ease: 'power2.inOut' }, 0.58);
  steps.forEach((el, i) => {
    const a = i * 0.33;
    const title = $('.step__t', el);
    if (i > 0) {
      tl.fromTo(el, { autoAlpha: 0, y: 50 }, {
        autoAlpha: 1, y: 0, duration: 0.06, ease: 'power2.out',
        onStart: () => encode(title, { duration: 0.8 }),
      }, a);
    }
    if (i < 2) tl.to(el, { autoAlpha: 0, y: -50, duration: 0.05, ease: 'power2.in' }, a + 0.27);
    tl.fromTo(axis[i], { '--f': 0 }, { '--f': 1, duration: 0.3 }, a);
  });
  gsap.set(steps[0], { autoAlpha: 1 });
  ScrollTrigger.create({ trigger: '#metodo', start: 'top 70%', once: true, onEnter: () => encode($('.step__t', steps[0]), { duration: 0.9 }) });
})();

// ATTO 3 — lavori, scorrimento orizzontale
let hTween;
(function lavori() {
  const track = $('.lavori__track');
  const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
  hTween = gsap.to(track, {
    x: () => -dist(), ease: 'none',
    scrollTrigger: {
      trigger: '#lavori', pin: true, start: 'top top', end: () => '+=' + dist(), scrub: 0.6, invalidateOnRefresh: true,
      onEnter: () => setSrc(showVideo),
    },
  });
  $$('.work').forEach((w) => {
    const frame = $('.work__img', w), img = $('img', w), meta = $('.work__meta', w);
    gsap.fromTo(frame, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power2.out', scrollTrigger: { trigger: w, containerAnimation: hTween, start: 'left 92%', end: 'left 45%', scrub: true } });
    gsap.fromTo(img, { scale: 1.3, xPercent: 8 }, { scale: 1.06, xPercent: -4, ease: 'none', scrollTrigger: { trigger: w, containerAnimation: hTween, start: 'left right', end: 'right left', scrub: true } });
    gsap.from(meta, { y: 40, autoAlpha: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: w, containerAnimation: hTween, start: 'left 70%' } });
  });
  $$('.work__kpi b').forEach((b) => {
    ScrollTrigger.create({ trigger: b.closest('.work'), containerAnimation: hTween, start: 'left 60%', once: true, onEnter: () => countUp(b, +b.dataset.count, { prefix: '+', suffix: '%' }) });
  });
  ScrollTrigger.create({ trigger: '#lavori', start: 'top 65%', once: true, onEnter: () => $$('.lavori__title [data-encode]').forEach((el, i) => encode(el, { delay: i * 0.25 })) });
})();

// ATTO 4 — show: video in scrub, muro di foto su tre piani, iride bianca
(function show() {
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: '#show', pin: true, start: 'top top', end: () => '+=' + Math.round(window.innerHeight * 2.6), scrub: 0.8,
      onToggle: (s) => { S.on = s.isActive; },
      onEnter: () => setSrc(showVideo),
    },
  });
  tl.to(S, { p: 1, duration: 0.86 }, 0)
    .fromTo('.wall__layer--far', { yPercent: 10 }, { yPercent: -70, duration: 0.9 }, 0)
    .fromTo('.wall__layer--mid', { yPercent: 20 }, { yPercent: -140, duration: 0.9 }, 0)
    .fromTo('.wall__layer--near', { yPercent: 30 }, { yPercent: -230, duration: 0.9 }, 0)
    .fromTo('.show__copy', { scale: 0.92 }, { scale: 1.06, duration: 0.86 }, 0)
    .to('.marquee', { autoAlpha: 0, duration: 0.04 }, 0.82)
    .fromTo('.iris', { clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)', duration: 0.14, ease: 'power2.in' }, 0.86);
  ScrollTrigger.create({ trigger: '#show', start: 'top 45%', once: true, onEnter: () => $$('.show__title [data-encode]').forEach((el, i) => encode(el, { delay: i * 0.2 })) });
  // parallax col puntatore sui tre piani
  if (finePointer && !reducedMotion) {
    const layers = $$('.wall__layer').map((el, i) => ({ x: gsap.quickTo(el, 'x', { duration: 0.9, ease: 'power3' }), k: [10, 22, 40][i] }));
    $('#show').addEventListener('pointermove', (e) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      layers.forEach((l) => l.x(-nx * l.k));
    });
  }
})();

// ATTO 5 — ARTlab
(function artlab() {
  $$('.artlab__row').forEach((row) => {
    const dir = +row.dataset.dir;
    gsap.fromTo(row, { xPercent: dir > 0 ? -28 : 0 }, { xPercent: dir > 0 ? 0 : -28, ease: 'none', scrollTrigger: { trigger: '#artlab', start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  const q = $('.artlab__quote p');
  const words = splitWords(q);
  gsap.to(words, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: q, start: 'top 80%', end: 'bottom 45%', scrub: true } });
  ScrollTrigger.create({ trigger: '#artlab', start: 'top 40px', end: 'bottom 40px', toggleClass: { targets: nav, className: 'is-light' } });
})();

// ATTO 6 — sostenibilità: wipe rosso, poi nero; contatore
(function eco() {
  gsap.timeline({ scrollTrigger: { trigger: '#sostenibilita', start: 'top bottom', end: 'top 25%', scrub: 0.6 } })
    .fromTo('.eco__wipe i', { scaleX: 0 }, { scaleX: 1, ease: 'power2.inOut', duration: 0.6 }, 0)
    .fromTo('.eco__wipe b', { scaleX: 0 }, { scaleX: 1, ease: 'power2.inOut', duration: 0.6 }, 0.35)
    .from('.eco__inner', { autoAlpha: 0, y: 60, duration: 0.3 }, 0.7);
  ScrollTrigger.create({ trigger: '.eco__big', start: 'top 80%', once: true, onEnter: () => countUp($('.eco__count'), 100) });
  ScrollTrigger.create({ trigger: '#sostenibilita', start: 'top 55%', once: true, onEnter: () => $$('.eco__title [data-encode]').forEach((el, i) => encode(el, { delay: 0.2 + i * 0.25 })) });
  gsap.from('.eco__pillars li', { y: 30, autoAlpha: 0, stagger: 0.08, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.eco__pillars', start: 'top 85%' } });
})();

// FINALE
(function finale() {
  ScrollTrigger.create({ trigger: '#contatti', start: 'top 70%', once: true, onEnter: () => $$('.finale__title [data-encode]').forEach((el, i) => encode(el, { delay: i * 0.25 })) });
  gsap.from(['.finale__cta', '.finale__grid > div', '.finale__foot'], { y: 40, autoAlpha: 0, stagger: 0.08, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '.finale__cta', start: 'top 90%' } });
})();

// Visibilità del canvas: si renderizza solo quando una scena 3D è a schermo
function watch(sel, key) {
  const el = $(sel);
  const host = el.parentElement.classList.contains('pin-spacer') ? el.parentElement : el;
  ScrollTrigger.create({ trigger: host, start: 'top bottom', end: 'bottom top', onToggle: (s) => { vis[key] = s.isActive; } });
}
watch('#hero', 'hero');
watch('#metodo', 'metodo');
watch('#contatti', 'finale');

// avanzamento (barra rossa del logo), etichetta della scena, link attivo
ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (s) => prog.style.setProperty('--p', s.progress.toFixed(4)) });
$$('main > section, main > .pin-spacer > section').forEach((sec) => {
  const host = sec.parentElement.classList.contains('pin-spacer') ? sec.parentElement : sec;
  ScrollTrigger.create({
    trigger: host, start: 'top 50%', end: 'bottom 50%',
    onToggle: (s) => {
      if (!s.isActive) return;
      progLabel.textContent = sec.dataset.label || '';
      $$('.nav__links a').forEach((a) => a.classList.toggle('is-on', a.getAttribute('href') === '#' + sec.id));
    },
  });
});

autoReveal();

/* ------------------------------------------------------------------ microinterazioni */
customCursor();
if (finePointer && !reducedMotion) {
  $$('.btn-mag').forEach((b) => {
    const xTo = gsap.quickTo(b, 'x', { duration: 0.5, ease: 'power3' });
    const yTo = gsap.quickTo(b, 'y', { duration: 0.5, ease: 'power3' });
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * 0.3);
      yTo((e.clientY - r.top - r.height / 2) * 0.4);
    });
    b.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
  $$('[data-tilt]').forEach((el) => {
    gsap.set(el, { transformPerspective: 1000 });
    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.6, ease: 'power3' });
    const ry = gsap.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 7);
      rx(-((e.clientY - r.top) / r.height - 0.5) * 5);
    });
    el.addEventListener('pointerleave', () => { rx(0); ry(0); });
  });
}

/* ------------------------------------------------------------------ boot */
const pct = $('.loader__pct span');
let loaded = 0;
const tasks = [mediaReady(venue), new Promise((r) => { const i = new Image(); i.onload = i.onerror = r; i.src = 'media/brand/logo-white.png'; })];
const totalTasks = tasks.length + 1;
const tick = () => { loaded++; const v = Math.round((loaded / totalTasks) * 100); gsap.to({ v: +pct.textContent }, { v, duration: 0.5, onUpdate() { pct.textContent = String(Math.round(this.targets()[0].v)).padStart(3, '0'); } }); };
tasks.forEach((p) => p.finally(tick));
(document.fonts ? document.fonts.ready : Promise.resolve()).finally(tick);

// stato iniziale della hero prima dell'intro
gsap.set(['.act1__kicker', '.act1__sub', '.act1__hint'], { autoAlpha: 0 });
$$('.act1__title [data-encode]').forEach((el) => { el.dataset.text = el.textContent; });

boot(tasks, {
  onReady: () => {
    const tl = gsap.timeline({ delay: 0.35 });
    tl.to(H, { intro: 1, duration: 1.8, ease: 'expo.out' }, 0)
      .set('.act1__title', { opacity: 1 }, 0.15);
    $$('.act1__title [data-encode]').forEach((el, i) => {
      if (reducedMotion) return;
      tl.add(() => encode(el, { duration: 1.2 }), 0.15 + i * 0.22);
    });
    tl.to(['.act1__kicker', '.act1__sub'], { autoAlpha: 1, y: 0, duration: 1, stagger: 0.1, ease: 'power3.out' }, 0.6)
      .to('.act1__hint', { autoAlpha: 1, duration: 0.8 }, 1.2);
    if (!gl) H.intro = 1;
  },
});
