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
    uniforms: {
      uTime: { value: 0 }, uSize: { value: 3.2 }, uPR: { value: renderer.getPixelRatio() }, uOpacity: { value: 0.55 }, uSlit: { value: 0 },
      // interazione: raggio del puntatore (spazio mondo) e onda d'urto del click
      uRayO: { value: new THREE.Vector3(0, 0, 99) }, uRayD: { value: new THREE.Vector3(0, 0, -1) }, uPtrK: { value: 0 },
      uPulseO: { value: new THREE.Vector3() }, uPulseT: { value: 9 }, uHdr: { value: 0 },
    },
    vertexShader: `
      attribute float aRnd; uniform float uTime, uSize, uPR, uSlit, uPtrK, uPulseT; uniform vec3 uRayO, uRayD, uPulseO; varying float vA;
      void main(){
        vec3 p = position;
        p.x += sin(uTime*.11 + aRnd*40.)*.5; p.y += cos(uTime*.09 + aRnd*23.)*.45 + uTime*.03*(aRnd-.5);
        // il puntatore attraversa la nebbia: il pulviscolo si scosta, vortica e si accende
        vec3 v = p - uRayO; vec3 d = v - uRayD*dot(v, uRayD);
        float f = exp(-dot(d, d)*1.1) * uPtrK;
        p += (normalize(d + 1e-4)*.3 + cross(uRayD, d)*.8) * f;
        // onda d'urto
        vec3 q = p - uPulseO; float r = length(q);
        float sh = exp(-pow((r - uPulseT*6.5)/.8, 2.)) * max(0., 1. - uPulseT/1.6);
        p += normalize(q + 1e-4) * sh * .7;
        vec4 mv = modelViewMatrix*vec4(p,1.);
        gl_Position = projectionMatrix*mv;
        float tw = .35 + .65*pow(abs(sin(uTime*(.4+aRnd) + aRnd*60.)), 2.);
        float nearSlit = exp(-abs(p.y)*1.8) * uSlit;
        vA = tw*(.55 + nearSlit*1.6) + f*1.5 + sh*2.4;
        gl_PointSize = uSize*uPR*(.4+aRnd*1.1)*(9./-mv.z)*(1. + f*.7 + sh*.8);
      }`,
    fragmentShader: `
      uniform float uOpacity, uHdr; varying float vA;
      void main(){
        float d = length(gl_PointCoord-.5); float a = smoothstep(.5,.0,d);
        float al = a*vA*uOpacity;
        al = mix(al, al*al*1.6, uHdr); // con il bloom si lavora in lineare
        gl_FragColor = vec4(vec3(1.,.97,.94), al);
      }`,
  });
  const dust = new THREE.Points(dg, dustMat);
  scene.add(dust);

  /* --- metodo: idea → progetto → produzione --- */
  const morph = buildMorph(renderer);
  scene.add(morph.points);

  // nucleo luminoso dell'idea: pulsa come un battito e si infiamma al click
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture(), color: 0xfff1e6, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  morph.points.add(core);

  /* --- glow: bloom in HDR (se il dispositivo non lo regge si resta sul render diretto) --- */
  let bloom = null;
  try { bloom = buildBloom(renderer, scene, camera); } catch (e) { console.warn('Bloom non disponibile', e); }
  if (bloom) {
    stage.setActive(false); // il render lo fa il bloom
    stage.onResize(() => bloom.resize());
    dustMat.uniforms.uHdr.value = 1;
    morph.mat.uniforms.uHdr.value = 1;
    beam.material.color.setScalar(1.7);
  }

  /* --- interazione: puntatore, click, pressione prolungata, trascinamento --- */
  const P = { x: 0, y: 0, sx: 0, sy: 0, k: 0, kT: 0, down: false, onScene: false, moved: 0, t0: 0, lx: 0, ly: 0 };
  const K = { hover: 0, hold: 0, kick: 0, flash: 0, core: 0 };  // sfere e nucleo
  const D = { ry: 0, rx: 0, vy: 0 };                              // rotazione trascinata delle particelle
  const ray = new THREE.Ray(), rayL = new THREE.Ray(), caster = new THREE.Raycaster();
  const v2 = new THREE.Vector2(), inv = new THREE.Matrix4(), c3 = new THREE.Vector3(), o3 = new THREE.Vector3();
  let mode = null, pulseSlot = 0, hot = false;
  const q = { n: 0, k: 0, sum: 0, level: 0 };
  const setXY = (e) => { P.x = (e.clientX / window.innerWidth) * 2 - 1; P.y = -(e.clientY / window.innerHeight) * 2 + 1; };

  function spherePulse(s) {
    gsap.fromTo(K, { kick: s }, { kick: 0, duration: 1.7, ease: 'elastic.out(1, 0.28)', overwrite: 'auto' });
    gsap.fromTo(K, { flash: s }, { flash: 0, duration: 1, ease: 'power2.out' });
    pair.getWorldPosition(dustMat.uniforms.uPulseO.value);
    gsap.fromTo(dustMat.uniforms.uPulseT, { value: 0 }, { value: 1.6, duration: 1.6, ease: 'none', overwrite: true });
  }
  function morphPulse() {
    // origine: il punto del raggio più vicino al centro della forma
    const u = morph.mat.uniforms, i = (pulseSlot = 1 - pulseSlot);
    const tt = -rayL.origin.dot(rayL.direction);
    u.uPulseO.value[i].copy(rayL.direction).multiplyScalar(tt).add(rayL.origin);
    const st = { v: 0 };
    gsap.to(st, { v: 1.8, duration: 1.5, ease: 'power1.out', onUpdate: () => { u.uPulseT.value[i] = st.v; } });
    gsap.fromTo(K, { core: 1 }, { core: 0, duration: 1.2, ease: 'power2.out' });
  }

  window.addEventListener('pointermove', (e) => {
    setXY(e);
    if (e.pointerType !== 'touch') P.kT = 1;
    if (P.down) {
      const dx = e.clientX - P.lx, dy = e.clientY - P.ly;
      P.lx = e.clientX; P.ly = e.clientY; P.moved += Math.abs(dx) + Math.abs(dy);
      if (mode === 'morph' && P.onScene) {
        D.vy = dx * 0.006; D.ry += D.vy;
        D.rx = clamp(D.rx + dy * 0.003, -0.45, 0.45);
        if (P.moved > 8) document.body.classList.add('is-drag');
      }
    }
  }, { passive: true });
  window.addEventListener('pointerdown', (e) => {
    P.onScene = !!mode && !e.target.closest('a, button, input, .nav');
    if (!P.onScene) return;
    setXY(e);
    if (e.pointerType === 'touch') { P.sx = P.x; P.sy = P.y; }
    P.down = true; P.kT = 1; P.moved = 0; P.t0 = performance.now(); P.lx = e.clientX; P.ly = e.clientY;
  }, { passive: true });
  const release = (e) => {
    if (!P.down) return;
    P.down = false;
    document.body.classList.remove('is-drag');
    if (e.pointerType === 'touch') P.kT = 0;
    const tap = e.type === 'pointerup' && P.moved < 10 && performance.now() - P.t0 < 400;
    if (mode === 'spheres') {
      if (K.hold > 0.18) spherePulse(0.7 + K.hold * 1.3);
      else if (tap) spherePulse(0.6);
    } else if (mode === 'morph' && tap) {
      morphPulse();
    }
  };
  window.addEventListener('pointerup', release, { passive: true });
  window.addEventListener('pointercancel', release, { passive: true });

  /* --- frame loop --- */
  const tmp = new THREE.Vector3();
  let viewOffset = false;
  const finaleEl = $('#contatti');
  stage.onFrame((t, dt, ptr) => {
    canvas.style.opacity = C.op;
    const drawing = (vis.hero && (heroP < 0.42 || heroP > 0.86) && C.op > 0.01) || vis.metodo || vis.finale;
    if (!bloom) stage.setActive(drawing);
    dustMat.uniforms.uTime.value = t;
    morph.mat.uniforms.uTime.value = t;
    P.sx += (P.x - P.sx) * 0.16; P.sy += (P.y - P.sy) * 0.16; P.k += (P.kT - P.k) * 0.08;

    const W = window.innerWidth, Hh = window.innerHeight;
    const visH = 2 * 9 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const fit = Math.min(1, (W < 760 ? 0.86 : 0.46) * visH * camera.aspect / 4.3, 0.5 * visH / 2);

    // ---- sfere: hero o finale ----
    let gap, spread, beamW, beamH, glowA, lightK, finOY = 0, idle;
    const fr = finaleEl.getBoundingClientRect();
    const inFinale = vis.finale && fr.top < Hh;
    if (inFinale) {
      const c = clamp(fr.top / (Hh * 0.9));
      const e = c * c * (3 - 2 * c);
      gap = GAP0 + e * 2.4; spread = e * 0.6; beamW = 6.4 + e * 6; beamH = 0.02; glowA = 0.35 + e * 0.5;
      const screenY = fr.top + Hh * (W < 760 ? 0.21 : 0.25);
      finOY = Hh / 2 - screenY; lightK = 1; idle = 1 - e;
      pair.scale.setScalar(fit * (W < 760 ? 0.8 : 0.9));
      pair.position.y = 0;
      pair.visible = true;
    } else {
      const o = H.open, f = H.fly;
      gap = GAP0 + o * 0.75 + f * f * 9;
      spread = f * 1.4;
      beamW = 6.4 * H.intro + f * 60;
      beamH = lerp(0.02 + o * 0.03, 0.006, f);
      glowA = H.intro * 0.2 + o * 0.8 - f * 0.6;
      lightK = H.intro; idle = H.intro * (1 - clamp(o * 2.5));
      pair.scale.setScalar(fit * lerp(1, 1.08, o));
      pair.position.y = -(1 - H.intro) * 0.5; // la posizione in alto la dà il view offset della camera
      pair.visible = M.show < 0.98 && f < 0.999;
    }
    mode = inFinale ? 'spheres' : M.show > 0.5 ? (vis.metodo || vis.hero ? 'morph' : null)
      : (vis.hero && C.op > 0.5 && H.fly < 0.2 && H.intro > 0.5) ? 'spheres' : null;

    // la luce risponde: avvicinandosi la fessura si schiude, tenendo premuto si carica, al rilascio esplode
    K.hold = clamp(K.hold + (P.down && mode === 'spheres' && K.hover > 0.15 ? dt / 1.1 : -dt * 3));
    const live = (K.hover * 0.06 + K.hold * 0.55) * idle + K.kick * 0.22 * (idle * 0.7 + 0.3);
    gap = Math.max(GAP0 * 0.5, gap + live);
    const shine = K.hold * 3 * idle + K.flash * 3.5;
    halves.forEach(({ top, bot, side }) => {
      top.position.y = gap / 2; bot.position.y = -gap / 2;
      top.position.x = bot.position.x = side * (SEP + spread);
      const tilt = spread * 0.35 + (inFinale ? 0 : H.open * 0.18) + K.hold * 0.1 * idle;
      top.rotation.x = -tilt; bot.rotation.x = tilt;
    });
    beam.scale.set(Math.max(beamW * (1 + K.flash * 0.5), 0.0001), beamH * (1 + shine * 0.6), 1);
    glow.scale.set(Math.max(beamW, 0.001) * 1.1, 0.5 + gap * 1.6, 1);
    glow.material.opacity = clamp(glowA + shine * 0.25 + K.hover * 0.1 * idle) * (bloom ? 0.3 : 1);
    capMat.color.setScalar(1 + H.open * 2.5 + shine);
    slitLight.intensity = ((inFinale ? 4 : 2 + H.open * 26) + shine * 14) * lightK;
    key.intensity = 34 * lightK;
    rim.intensity = (14 + H.open * 30 + K.flash * 40) * lightK;
    key.position.set(ptr.sx * 6, 2 + ptr.sy * 3.5, 5);
    pair.rotation.z = ptr.sx * 0.05;
    pair.rotation.x = -ptr.sy * 0.12;
    dustMat.uniforms.uSlit.value = (inFinale ? 0.3 : 0.25 + H.open * 0.8) + shine * 0.5;

    // ---- particelle del metodo ----
    const mu = morph.mat.uniforms;
    morph.points.visible = M.show > 0.001 && !inFinale;
    mu.uMix.value = M.mix;
    mu.uOpacity.value = M.show;
    mu.uSweepK.value = clamp(M.mix - 1);
    const ms = (W < 760 ? 0.62 : 1) * lerp(0.35, 1, M.show);
    morph.points.scale.setScalar(ms);
    morph.points.position.y = W < 760 ? 0.9 : 0;
    if (!P.down) { D.ry += D.vy; D.vy *= 0.94; D.ry *= 0.988; D.rx *= 0.95; }
    morph.points.rotation.set(D.rx, (1 - clamp(M.mix)) * t * 0.08 + D.ry, 0);
    const beat = 0.5 + 0.5 * Math.pow(Math.abs(Math.sin(t * 1.4)), 6);
    const coreK = M.show * (1 - clamp(M.mix * 1.4));
    core.material.opacity = clamp(coreK * (0.1 + beat * 0.12 + K.core * 0.22));
    core.scale.setScalar(0.9 + beat * 0.25 + K.core * 1.1);

    // ---- camera ----
    if (M.show > 0.001 && !inFinale) {
      const o = M.orbit;
      const th = -0.6 + o * 1.25 + ptr.sx * 0.08;
      const el = 0.16 + 0.26 * Math.sin(o * Math.PI) + ptr.sy * 0.05;
      const rad = lerp(10.5, 8.6, Math.sin(o * Math.PI)) + (1 - M.show) * 3;
      camera.position.set(Math.sin(th) * Math.cos(el) * rad, Math.sin(el) * rad, Math.cos(th) * Math.cos(el) * rad);
      camera.lookAt(tmp.set(0, W < 760 ? 0.6 : -0.1, 0));
      if (W >= 760) { camera.setViewOffset(W, Hh, -W * 0.16, 0, W, Hh); viewOffset = true; }
      else if (viewOffset) { camera.clearViewOffset(); viewOffset = false; }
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

    // ---- raggio del puntatore: campo di forza su pulviscolo e particelle, prossimità alle sfere ----
    camera.updateMatrixWorld();
    morph.points.updateMatrixWorld();
    pair.updateMatrixWorld();
    caster.setFromCamera(v2.set(P.sx, P.sy), camera);
    ray.copy(caster.ray);
    const du = dustMat.uniforms;
    du.uRayO.value.copy(ray.origin); du.uRayD.value.copy(ray.direction);
    du.uPtrK.value = P.k * (mode ? 1 : 0);
    rayL.copy(ray).applyMatrix4(inv.copy(morph.points.matrixWorld).invert());
    mu.uRayO.value.copy(rayL.origin); mu.uRayD.value.copy(rayL.direction);
    mu.uPtrK.value = P.k * (mode === 'morph' ? 1 : 0) * (P.down && P.moved > 8 ? 0.35 : 1);
    // i fasci rossi della sala seguono il puntatore (da soli quando non c'è)
    let sweepX = Math.sin(t * 0.7) * 4.5;
    if (Math.abs(rayL.direction.z) > 0.05) {
      const tz = -rayL.origin.z / rayL.direction.z;
      sweepX = lerp(sweepX, clamp(rayL.origin.x + rayL.direction.x * tz, -5, 5), P.k);
    }
    mu.uSweep.value += (sweepX - mu.uSweep.value) * 0.12;
    let hov = 0;
    if (mode === 'spheres') {
      const sc = pair.scale.x;
      halves.forEach(({ side }) => {
        c3.set(side * (SEP + spread), 0, 0).applyMatrix4(pair.matrixWorld);
        hov = Math.max(hov, 1 - clamp((ray.distanceToPoint(c3) - R * sc * 0.6) / (R * sc * 1.1)));
      });
      hov *= P.k;
    }
    K.hover += (hov - K.hover) * 0.1;
    const nowHot = (mode === 'spheres' && K.hover > 0.3) || mode === 'morph';
    if (nowHot !== hot) { hot = nowHot; document.body.classList.toggle('gl-hot', hot); }

    if (bloom && drawing) {
      bloom.render();
      // guardia di fluidità: se il dispositivo non tiene ~30 fps si toglie prima l'antialias del bloom, poi il bloom
      if (++q.n > 40) { q.sum += dt; q.k++; }
      if (q.k >= 50) {
        if (q.sum / q.k > 0.034) {
          if (q.level++ === 0 && bloom.lighten()) { /* un gradino più leggero */ } else {
            bloom.dispose(); bloom = null;
            dustMat.uniforms.uHdr.value = 0; morph.mat.uniforms.uHdr.value = 0; beam.material.color.setScalar(1);
          }
        }
        q.sum = 0; q.k = 0; q.n = 0;
      }
    }
  });

  return { stage };
}

// Bloom leggero senza dipendenze: scena in HDR → soglia → sfocature a risoluzioni dimezzate → composizione con
// tone mapping. È il "glow" di linea, tagli delle sfere e particelle.
function buildBloom(renderer, scene, camera) {
  const ext = renderer.extensions;
  const hdr = renderer.capabilities.isWebGL2 && (ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float'));
  const type = hdr ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const main = new THREE.WebGLRenderTarget(2, 2, { type, depthBuffer: true, samples: isMobile ? 0 : 4 });
  const LV = isMobile ? 2 : 3;
  const levels = [];
  for (let i = 0; i < LV; i++) {
    levels.push({ a: new THREE.WebGLRenderTarget(2, 2, { type, depthBuffer: false }), b: new THREE.WebGLRenderTarget(2, 2, { type, depthBuffer: false }) });
  }
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  const qs = new THREE.Scene(); qs.add(quad);
  const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const pass = (uniforms, fragmentShader, toneMapped = false) => new THREE.ShaderMaterial({ uniforms, vertexShader: vs, fragmentShader, depthTest: false, depthWrite: false, toneMapped });
  const down = pass({ tMap: { value: null }, uTexel: { value: new THREE.Vector2() }, uThr: { value: 0 } }, `
    uniform sampler2D tMap; uniform vec2 uTexel; uniform float uThr; varying vec2 vUv;
    void main(){
      vec3 c = texture2D(tMap, vUv + uTexel*vec2(-.5,-.5)).rgb + texture2D(tMap, vUv + uTexel*vec2(.5,-.5)).rgb
             + texture2D(tMap, vUv + uTexel*vec2(-.5,.5)).rgb + texture2D(tMap, vUv + uTexel*vec2(.5,.5)).rgb;
      c *= .25;
      if (uThr > 0.) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(uThr, uThr + .7, l); }
      gl_FragColor = vec4(min(c, vec3(24.)), 1.);
    }`);
  const blur = pass({ tMap: { value: null }, uDir: { value: new THREE.Vector2() } }, `
    uniform sampler2D tMap; uniform vec2 uDir; varying vec2 vUv;
    void main(){
      vec3 c = texture2D(tMap, vUv).rgb * .227027;
      c += (texture2D(tMap, vUv + uDir*1.3846).rgb + texture2D(tMap, vUv - uDir*1.3846).rgb) * .316216;
      c += (texture2D(tMap, vUv + uDir*3.2308).rgb + texture2D(tMap, vUv - uDir*3.2308).rgb) * .070270;
      gl_FragColor = vec4(c, 1.);
    }`);
  const comp = pass({ tBase: { value: null }, tB0: { value: null }, tB1: { value: null }, tB2: { value: null }, uStrength: { value: isMobile ? 0.6 : 1 } }, `
    uniform sampler2D tBase, tB0, tB1, tB2; uniform float uStrength; varying vec2 vUv;
    void main(){
      vec3 col = texture2D(tBase, vUv).rgb;
      vec3 b = texture2D(tB0, vUv).rgb*.55 + texture2D(tB1, vUv).rgb*.6 + texture2D(tB2, vUv).rgb*.7;
      col += b*uStrength;
      gl_FragColor = vec4(col, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      // retino leggero: le sfumature del glow sul nero non fanno gradini
      gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)))*43758.5453) - .5)/160.;
    }`, true);
  const size = new THREE.Vector2();
  function resize() {
    renderer.getDrawingBufferSize(size);
    main.setSize(size.x, size.y);
    levels.forEach((L, i) => {
      const w = Math.max(2, size.x >> (i + 1)), h = Math.max(2, size.y >> (i + 1));
      L.a.setSize(w, h); L.b.setSize(w, h);
    });
  }
  resize();
  function render() {
    renderer.setRenderTarget(main);
    renderer.render(scene, camera);
    let src = main;
    levels.forEach((L, i) => {
      quad.material = down;
      down.uniforms.tMap.value = src.texture; down.uniforms.uTexel.value.set(1 / src.width, 1 / src.height); down.uniforms.uThr.value = i === 0 ? 0.8 : 0;
      renderer.setRenderTarget(L.a); renderer.render(qs, cam);
      quad.material = blur;
      blur.uniforms.tMap.value = L.a.texture; blur.uniforms.uDir.value.set(1 / L.a.width, 0);
      renderer.setRenderTarget(L.b); renderer.render(qs, cam);
      blur.uniforms.tMap.value = L.b.texture; blur.uniforms.uDir.value.set(0, 1 / L.a.height);
      renderer.setRenderTarget(L.a); renderer.render(qs, cam);
      src = L.a;
    });
    quad.material = comp;
    comp.uniforms.tBase.value = main.texture;
    comp.uniforms.tB0.value = levels[0].a.texture;
    comp.uniforms.tB1.value = levels[1].a.texture;
    comp.uniforms.tB2.value = levels[Math.min(2, LV - 1)].a.texture;
    renderer.setRenderTarget(null);
    renderer.render(qs, cam);
  }
  // prova a vuoto: se il framebuffer non è completo meglio saperlo subito
  render();
  return {
    render, resize,
    lighten() { if (!main.samples) return false; main.samples = 0; main.dispose(); return true; },
    dispose() { main.dispose(); levels.forEach((L) => { L.a.dispose(); L.b.dispose(); }); [down, blur, comp].forEach((m) => m.dispose()); },
  };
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
      // interazione (spazio locale delle particelle): raggio del puntatore e due onde d'urto
      uRayO: { value: new THREE.Vector3(0, 0, 99) }, uRayD: { value: new THREE.Vector3(0, 0, -1) }, uPtrK: { value: 0 },
      uPulseO: { value: [new THREE.Vector3(), new THREE.Vector3()] }, uPulseT: { value: [9, 9] }, uHdr: { value: 0 },
    },
    vertexShader: `
      attribute vec3 pB; attribute vec3 pC; attribute vec3 cA; attribute vec3 cB; attribute vec3 cC; attribute float aRnd;
      uniform float uMix, uTime, uSize, uPR, uSweep, uSweepK, uPtrK, uHdr;
      uniform vec3 uRayO, uRayD; uniform vec3 uPulseO[2]; uniform float uPulseT[2];
      varying vec3 vCol;
      void main(){
        float a = smoothstep(aRnd*.35, aRnd*.35+.65, clamp(uMix,0.,1.));
        float b = smoothstep(aRnd*.35, aRnd*.35+.65, clamp(uMix-1.,0.,1.));
        vec3 p = mix(mix(position, pB, a), pC, b);
        float turb = sin(a*3.14159) + sin(b*3.14159);
        p += vec3(sin(aRnd*61.+uTime*.7), cos(aRnd*37.+uTime*.6), sin(aRnd*91.+uTime*.5)) * (.015 + turb*.55);
        p *= 1. + (1.-a)*.035*sin(uTime*1.3 + aRnd*6.2831);
        vec3 col = mix(mix(cA, cB, a), cC, b);
        col = mix(col, pow(col, vec3(2.)), uHdr);
        // il puntatore è un campo di forza: le particelle vicine al raggio si scostano, vorticano e si accendono
        vec3 v = p - uRayO; vec3 d = v - uRayD*dot(v, uRayD);
        float f = exp(-dot(d, d)*2.4) * uPtrK;
        p += (normalize(d + 1e-4)*.26 + cross(uRayD, d)*1.15) * f;
        float glowK = f*1.8;
        // click: un'onda d'urto sferica attraversa la forma
        for (int i = 0; i < 2; i++) {
          vec3 q = p - uPulseO[i]; float r = length(q);
          float sh = exp(-pow((r - uPulseT[i]*5.2)/.5, 2.)) * max(0., 1. - uPulseT[i]/1.8);
          p += normalize(q + 1e-4) * sh * .5;
          glowK += sh*2.6;
        }
        col += vec3(.9,.2,.22) * exp(-abs(p.x - uSweep)*2.2) * uSweepK * .9;
        col += (col*.7 + vec3(.34,.07,.07)) * min(glowK, 2.5);
        vCol = col * mix(1., mix(mix(.5, .8, a), 1.5, b), uHdr);
        vec4 mv = modelViewMatrix*vec4(p,1.);
        gl_Position = projectionMatrix*mv;
        float tw = .75 + .25*sin(uTime*(1.+aRnd*3.)+aRnd*50.);
        gl_PointSize = uSize*uPR*(.6+aRnd*.8)*tw*(8./-mv.z)*(1. + min(glowK, 2.)*.3);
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
  tl.to(['.act1__hint', '.gl-hint--hero'], { autoAlpha: 0, duration: 0.04 }, 0.02)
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

/* ------------------------------------------------------------------ musica */
// Sottofondo in loop. Il browser non fa partire l'audio senza un gesto dell'utente:
// parte al primo tocco, click o tasto (se l'utente non l'ha spenta), sfuma in volume,
// si ferma quando la scheda non è visibile. La scelta dell'utente resta in localStorage.
const bgm = $('#bgm');
const sndBtn = $('.nav__sound');
if (bgm && sndBtn) {
  const KEY = 'venticento-musica';
  const VOL = 0.32;
  let fadeRaf = 0;
  const isOn = () => sndBtn.getAttribute('aria-pressed') === 'true';
  const setOn = (on) => {
    sndBtn.setAttribute('aria-pressed', String(on));
    sndBtn.setAttribute('aria-label', on ? 'Metti in pausa la musica di sottofondo' : 'Attiva la musica di sottofondo');
    sndBtn.classList.toggle('is-on', on);
  };
  const fadeTo = (target, ms, done) => {
    cancelAnimationFrame(fadeRaf);
    const from = bgm.volume;
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, Math.max(0, (now - t0) / ms));
      bgm.volume = Math.min(1, Math.max(0, from + (target - from) * k));
      if (k < 1) fadeRaf = requestAnimationFrame(step);
      else if (done) done();
    };
    fadeRaf = requestAnimationFrame(step);
  };
  const play = async () => {
    try {
      bgm.volume = 0;
      await bgm.play();
      setOn(true);
      fadeTo(VOL, 2200);
    } catch {
      setOn(false);
    }
  };
  const pause = () => {
    setOn(false);
    fadeTo(0, 600, () => bgm.pause());
  };

  sndBtn.addEventListener('click', () => {
    if (isOn()) { localStorage.setItem(KEY, 'off'); pause(); }
    else { localStorage.setItem(KEY, 'on'); play(); }
  });

  // primo gesto dell'utente: avvio automatico, se non l'ha spenta in precedenza
  const firstGesture = () => {
    ['pointerdown', 'keydown'].forEach((e) => window.removeEventListener(e, firstGesture, true));
    if (localStorage.getItem(KEY) !== 'off' && !isOn()) play();
  };
  ['pointerdown', 'keydown'].forEach((e) => window.addEventListener(e, firstGesture, { capture: true, passive: true }));

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) bgm.pause();
    else if (isOn()) bgm.play().catch(() => setOn(false));
  });
  // se il file non si carica, il pulsante non serve
  bgm.addEventListener('error', () => { sndBtn.hidden = true; });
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
gsap.set(['.act1__kicker', '.act1__sub', '.act1__hint', '.gl-hint--hero'], { autoAlpha: 0 });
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
    if (gl) tl.to('.gl-hint--hero', { autoAlpha: 1, duration: 0.8 }, 1.6);
    if (!gl) H.intro = 1;
  },
});
