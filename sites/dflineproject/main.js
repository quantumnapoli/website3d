// D.F. LineProject — "La Linea"
// Una linea d'inox che la torcia TIG salda, piega e colora di calore fino a diventare lo scarico.
import {
  THREE, gsap, ScrollTrigger, reducedMotion, isMobile, webglAvailable, smoothScroll,
  createStage, autoReveal, splitText, boot, customCursor, noWebGLFallback, mediaReady,
} from './_shared/engine/core.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const finePointer = window.matchMedia('(pointer: fine)').matches;

const hasGL = webglAvailable();
if (!hasGL) noWebGLFallback();

const lenis = smoothScroll();

/* =========================================================================
   VIDEO IN SCRUB — un solo video decodificato alla volta
   ========================================================================= */
const scrubs = [];
function setupVideos() {
  $$('.scrub-video').forEach((video) => {
    const src = (isMobile && video.dataset.srcMobile) || video.dataset.src;
    video.src = src;
    if (isMobile && video.dataset.srcMobile) {
      // se manca la variante mobile si torna alla versione desktop
      video.addEventListener('error', () => { if (!video.dataset.fallback) { video.dataset.fallback = 1; video.src = video.dataset.src; } }, { once: true });
    }
    video.muted = true;
    video.pause();
  });
}

function scrubVideo(video, trigger, { start = 'top top', end = 'bottom bottom', preloadAt = 'top bottom+=60%' } = {}) {
  const s = { video, p: 0, t: 0, active: false };
  ScrollTrigger.create({
    trigger, start, end,
    onUpdate: (self) => { s.p = self.progress; },
    onToggle: (self) => { s.active = self.isActive; },
  });
  // il video lontano resta in preload=metadata; quando la sezione si avvicina passa ad auto
  ScrollTrigger.create({
    trigger, start: preloadAt, once: true,
    onEnter: () => { if (video.preload !== 'auto') { video.preload = 'auto'; video.load(); } },
  });
  scrubs.push(s);
  return s;
}

gsap.ticker.add(() => {
  for (const s of scrubs) {
    if (!s.active) continue;
    const v = s.video;
    const d = v.duration;
    if (!d || v.readyState < 2) continue;
    const target = s.p * (d - 0.06);
    s.t += (target - s.t) * 0.35;
    if (v.seeking) continue;
    if (Math.abs(v.currentTime - s.t) > 1 / 48) v.currentTime = s.t;
  }
});

/* =========================================================================
   SCENA 3D — il tubo d'inox
   ========================================================================= */
const scene3d = { ready: false };
const S = {           // stato pilotato dallo scroll
  draw: 0,            // quanta linea è stata saldata (0-1)
  heat: 0,            // intensità dei colori di ricottura
  morph: 0,           // 0 dritto · 1 downpipe · 2 chiocciola
  arc: 0,             // luminosità dell'arco TIG sulla punta
  orbit: 0,           // giro della camera
  sound: 0,           // onde del sound in uscita
  finale: 0,          // 0 sezione "La linea" · 1 finale
};

function buildScene() {
  const stage = createStage({ fov: 32, cameraPosition: [0, 0.6, 15], exposure: 1.05, clearAlpha: 0 });
  const { scene, camera, renderer } = stage;
  const N = isMobile ? 120 : 180;          // punti di controllo della curva
  const SEG = isMobile ? 160 : 300;         // segmenti del tubo
  const RAD = isMobile ? 12 : 18;
  const R = 0.3;

  // ---------- ambiente: un laboratorio buio con softbox (riflessi dell'inox) ----------
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'varying vec3 vP; void main(){ float h = vP.y*.5+.5; vec3 c = mix(vec3(.004,.006,.03), vec3(.03,.05,.2), smoothstep(.0,.9,h)); gl_FragColor = vec4(c,1.); }',
  })));
  const box = (w, h, color, pos, rot) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
    m.position.set(...pos); m.rotation.set(...rot); env.add(m);
  };
  box(18, 2.2, 0xffffff, [0, 12, -4], [Math.PI / 2, 0, 0]);
  box(2.5, 14, 0x9cc4ff, [-14, 2, 2], [0, Math.PI / 2, 0]);
  box(2.5, 14, 0x3a5cff, [14, 0, -3], [0, -Math.PI / 2, 0]);
  box(10, 1.2, 0xffd2a8, [0, -6, 10], [-Math.PI / 3, 0, 0]);
  scene.environment = pmrem.fromScene(env, 0.035).texture;

  // ---------- luci ----------
  const key = new THREE.DirectionalLight(0x5b6fe0, 1.2); key.position.set(-5, 6, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9cc4ff, 2.2); rim.position.set(6, 2, -6); scene.add(rim);
  const arcLight = new THREE.PointLight(0xbcd6ff, 0, 9, 1.6); scene.add(arcLight);

  // ---------- le tre forme della linea ----------
  const L = 13;
  const straight = (t) => new THREE.Vector3((t - 0.5) * L, 0, 0);
  const dpCurve = new THREE.CatmullRomCurve3([
    [-6.6, 2.1, -0.4], [-5.4, 2.0, 0], [-4.3, 1.3, 0.5], [-3.4, 0.1, 0.5], [-2.2, -0.8, 0.1],
    [-0.4, -1.0, -0.4], [1.6, -0.8, -0.2], [3.3, -0.2, 0.3], [4.8, 0.5, 0.7], [6.4, 0.7, 0.9],
  ].map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  const downpipe = (t) => dpCurve.getPointAt(t);
  // chiocciola: ingresso dritto, poi spirale oraria con raggio che si chiude, uscita verso la camera
  const snail = (t) => {
    const cx = 1.4, cy = -0.5, R0 = 2.35, R1 = 0.85, turns = 1.6;
    const yIn = cy + R0;
    if (t < 0.28) return new THREE.Vector3(lerp(-6.6, cx, t / 0.28), yIn, 0);
    if (t < 0.93) {
      const u = (t - 0.28) / 0.65;
      const th = Math.PI / 2 - u * turns * Math.PI * 2;
      const r = lerp(R0, R1, u);
      return new THREE.Vector3(cx + r * Math.cos(th), cy + r * Math.sin(th), u * 0.9);
    }
    const thE = Math.PI / 2 - turns * Math.PI * 2;
    const e = new THREE.Vector3(cx + R1 * Math.cos(thE), cy + R1 * Math.sin(thE), 0.9);
    return e.add(new THREE.Vector3(0, 0, (t - 0.93) / 0.07 * 1.6));
  };
  const shapes = [straight, downpipe, snail].map((f) => Array.from({ length: N }, (_, i) => f(i / (N - 1))));
  const pts = shapes[0].map((p) => p.clone());
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');

  // ---------- materiale: inox lucido + colori di ricottura vicino alle saldature ----------
  const uniforms = { uDraw: { value: 0 }, uHeat: { value: 0 }, uArc: { value: 0 }, uTime: { value: 0 } };
  const mat = new THREE.MeshStandardMaterial({ color: 0xdfe3ea, metalness: 1, roughness: 0.2, envMapIntensity: 1.25 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vL;\nvarying float vA;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvL = uv.x; vA = uv.y;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying float vL; varying float vA;
        uniform float uDraw, uHeat, uArc, uTime;
        // distanza dalla saldatura più vicina già eseguita
        float seamDist(float x){
          float d = 1.0;
          for (int i = 0; i < 6; i++) {
            float s = 0.1 + float(i) * 0.165;
            if (s < uDraw) d = min(d, abs(x - s));
          }
          return d;
        }
        vec3 temper(float k){ // k: 0 vicino al cordone → 1 inox naturale
          vec3 c = vec3(0.16, 0.24, 0.72);
          c = mix(c, vec3(0.42, 0.24, 0.58), smoothstep(0.0, 0.25, k));
          c = mix(c, vec3(0.72, 0.42, 0.24), smoothstep(0.25, 0.5, k));
          c = mix(c, vec3(0.86, 0.72, 0.42), smoothstep(0.5, 0.72, k));
          return mix(c, vec3(1.0), smoothstep(0.72, 1.0, k));
        }`)
      .replace('#include <clipping_planes_fragment>', 'if (vL > uDraw) discard;\n#include <clipping_planes_fragment>')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float sd = seamDist(vL);
        float k = clamp(sd / 0.06, 0.0, 1.0);
        diffuseColor.rgb *= mix(vec3(1.0), temper(k), uHeat);
        float bead = 1.0 - smoothstep(0.0025, 0.006, sd);
        // cordone: piccole squame regolari tipiche della TIG
        float ripple = 0.75 + 0.25 * sin(vA * 6.2831 * 18.0 + vL * 900.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55, 0.5, 0.62) * ripple, bead * uHeat);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float tip = exp(-pow((uDraw - vL) * 70.0, 2.0));
        totalEmissiveRadiance += vec3(0.55, 0.75, 1.0) * tip * uArc * 3.0;
        float glow = exp(-pow((uDraw - vL) * 9.0, 2.0)) * step(vL, uDraw);
        totalEmissiveRadiance += vec3(1.0, 0.38, 0.08) * glow * uArc * 0.9;`);
  };
  let geo = new THREE.TubeGeometry(curve, SEG, R, RAD, false);
  const tube = new THREE.Mesh(geo, mat);
  const rig = new THREE.Group();
  rig.add(tube);
  scene.add(rig);

  let lastMorph = -1;
  function applyMorph(m) {
    if (Math.abs(m - lastMorph) < 0.004 && !(m === 0 || m === 2) || m === lastMorph) return;
    lastMorph = m;
    const a = m < 1 ? shapes[0] : shapes[1];
    const b = m < 1 ? shapes[1] : shapes[2];
    const t = m < 1 ? m : m - 1;
    for (let i = 0; i < N; i++) pts[i].lerpVectors(a[i], b[i], t);
    curve.updateArcLengths();
    const g = new THREE.TubeGeometry(curve, SEG, R, RAD, false);
    tube.geometry.dispose();
    tube.geometry = g;
  }

  // ---------- scintille TIG ----------
  const SPK = isMobile ? 110 : 340;
  const sPos = new Float32Array(SPK * 3);
  const sLife = new Float32Array(SPK).fill(1);
  const sVel = new Float32Array(SPK * 3);
  const sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  sGeo.setAttribute('life', new THREE.BufferAttribute(sLife, 1));
  const sMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uScale: { value: renderer.getPixelRatio() * window.innerHeight * 0.5 } },
    vertexShader: `attribute float life; varying float vLife; uniform float uScale;
      void main(){ vLife = life; vec4 mv = modelViewMatrix * vec4(position,1.);
      gl_PointSize = (1.0 - life) * 0.07 * uScale / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying float vLife;
      void main(){ vec2 c = gl_PointCoord - .5; float a = smoothstep(.5, .0, length(c));
      vec3 col = mix(vec3(1.,.97,.9), vec3(1.,.45,.1), smoothstep(.05,.5,vLife));
      gl_FragColor = vec4(col, a * (1. - vLife)); if (vLife >= 1.) discard; }`,
  });
  const sparks = new THREE.Points(sGeo, sMat);
  sparks.frustumCulled = false;
  rig.add(sparks);
  let spawnIdx = 0;
  const spawn = (p, n) => {
    for (let k = 0; k < n; k++) {
      const i = spawnIdx = (spawnIdx + 1) % SPK;
      sPos[i * 3] = p.x; sPos[i * 3 + 1] = p.y; sPos[i * 3 + 2] = p.z;
      const th = Math.random() * Math.PI * 2, sp = 2 + Math.random() * 5;
      sVel[i * 3] = Math.cos(th) * sp * 0.6;
      sVel[i * 3 + 1] = 1.5 + Math.random() * 4;
      sVel[i * 3 + 2] = Math.sin(th) * sp * 0.6;
      sLife[i] = 0;
    }
  };
  let sparksAlive = false;
  function updateSparks(dt) {
    let alive = false;
    for (let i = 0; i < SPK; i++) {
      if (sLife[i] >= 1) continue;
      alive = true;
      sLife[i] = Math.min(1, sLife[i] + dt * (1.4 + (i % 7) * 0.12));
      sVel[i * 3 + 1] -= 9.8 * dt;
      sPos[i * 3] += sVel[i * 3] * dt;
      sPos[i * 3 + 1] += sVel[i * 3 + 1] * dt;
      sPos[i * 3 + 2] += sVel[i * 3 + 2] * dt;
    }
    if (alive || sparksAlive) {
      sGeo.attributes.position.needsUpdate = true;
      sGeo.attributes.life.needsUpdate = true;
    }
    sparksAlive = alive;
  }

  // ---------- polvere luminosa del laboratorio (3 piani di profondità) ----------
  const dustTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
  })();
  const dustLayers = [0.04, 0.07, 0.12].map((size, i) => {
    const n = Math.round((isMobile ? 90 : 260) / (i + 1));
    const g = new THREE.BufferGeometry();
    const p = new Float32Array(n * 3);
    for (let j = 0; j < n; j++) { p[j * 3] = (Math.random() - 0.5) * 34; p[j * 3 + 1] = (Math.random() - 0.5) * 18; p[j * 3 + 2] = -8 + i * 6 + (Math.random() - 0.5) * 4; }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const m = new THREE.Points(g, new THREE.PointsMaterial({ size: size * 2, map: dustTex, color: i === 2 ? 0xffb27a : 0x8fb6ff, transparent: true, opacity: 0.55 - i * 0.12, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.userData.speed = 0.25 + i * 0.35;
    scene.add(m);
    return m;
  });

  // ---------- onde del sound all'uscita ----------
  const rings = Array.from({ length: 4 }, () => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.012, 8, 64), new THREE.MeshBasicMaterial({ color: 0x9cc4ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    rig.add(m); return m;
  });

  // ---------- render loop ----------
  const tipPos = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const camTarget = new THREE.Vector3();
  let prevDraw = 0;
  stage.onFrame((t, dt, ptr) => {
    uniforms.uTime.value = t;
    const fin = S.finale;
    const morph = lerp(S.morph, 0, fin);
    applyMorph(morph);
    const draw = lerp(S.draw, 1, fin);
    uniforms.uDraw.value = draw + 0.0001;
    uniforms.uHeat.value = lerp(S.heat, 1, fin);
    const flick = 0.82 + 0.18 * Math.sin(t * 61) * Math.sin(t * 23.7);
    uniforms.uArc.value = S.arc * flick * (1 - fin) + fin * 0.25;

    // punta dell'arco
    curve.getPointAt(clamp01(draw), tipPos);
    arcLight.position.copy(tipPos).applyMatrix4(rig.matrixWorld).add(new THREE.Vector3(0, 0.5, 0.6));
    arcLight.intensity = S.arc * 14 * flick * (1 - fin);
    const speed = Math.abs(draw - prevDraw) / Math.max(dt, 0.001);
    prevDraw = draw;
    if (S.arc > 0.1 && fin < 0.5) spawn(tipPos, Math.min(10, Math.round(1 + speed * 40)));
    updateSparks(dt);

    // sound: anelli che escono dal terminale
    curve.getPointAt(1, tipPos); curve.getTangentAt(1, tan);
    rings.forEach((r, i) => {
      const ph = (t * 0.55 + i / rings.length) % 1;
      r.position.copy(tipPos).addScaledVector(tan, ph * 3.2);
      r.lookAt(tipPos.clone().add(tan.clone().multiplyScalar(10)));
      r.scale.setScalar(1 + ph * 3.5);
      r.material.opacity = S.sound * (1 - ph) * 0.8 * (1 - fin);
    });

    // camera: segue la punta, poi orbita
    const orbit = lerp(S.orbit, 0, fin);
    const orb = orbit * Math.PI * 0.62 + ptr.sx * 0.18;
    const dist = lerp(lerp(14, 17, orbit), 19, fin);
    // a destra del titolo su desktop; nel finale scende sotto il titolo
    const shiftX = isMobile ? 0 : smooth(0.4, 1.4, S.morph) * 2.6 * (1 - fin);
    // su mobile i testi stanno in alto sotto al titolo: il tubo scende nella metà bassa dello schermo
    const shiftY = isMobile ? lerp(1.5, -1.6, fin) : lerp(-0.4 * smooth(0.4, 1.4, S.morph), -2.0, fin);
    // su mobile la camera insegue meno la punta: si vede il tubo intero mentre si disegna
    const follow = lerp(lerp(-3.2, 3.2, clamp01(S.draw)) * (1 - smooth(0.0, 1.0, S.morph)), 0, fin) * (isMobile ? 0.45 : 1);
    camera.position.set(Math.sin(orb) * dist + follow * 0.5, 1.2 + ptr.sy * 0.6 + orbit * 1.8, Math.cos(orb) * dist);
    camTarget.set(follow * 0.7 - shiftX * 0.6, lerp(0, -0.3, orbit) + shiftY, 0);
    camera.lookAt(camTarget);
    // su schermi stretti il tubo si rimpicciolisce per restare in quadro
    const fit = isMobile ? lerp(0.36, 0.64, smooth(0.3, 1.3, morph)) * (1 - fin * 0.2) : Math.min(1, Math.max(0.42, camera.aspect / 1.6));
    rig.scale.setScalar(fit);
    rig.rotation.y = lerp(0, -0.35, smooth(1, 2, morph));
    rig.rotation.x = lerp(0, 0.18, smooth(1, 2, morph)) + Math.sin(t * 0.4) * 0.04 * fin;

    // luce: dal blu della notte al caldo della ricottura, poi di nuovo blu
    rim.color.setHSL(lerp(0.6, 0.07, smooth(0.3, 1.2, morph)) + fin * 0.55, 0.75, 0.65);
    rim.intensity = 1.6 + S.heat * 1.2;
    key.intensity = 0.8 + S.orbit * 0.8;
    dustLayers.forEach((d) => { d.position.x = Math.sin(t * 0.05 * d.userData.speed) * 1.5 - ptr.sx * d.userData.speed; d.position.y = (t * 0.06 * d.userData.speed) % 4 - ptr.sy * d.userData.speed * 0.4; });
  });

  stage.onResize(() => { sMat.uniforms.uScale.value = renderer.getPixelRatio() * window.innerHeight * 0.5; });
  stage.setActive(false);
  scene3d.stage = stage;
  scene3d.ready = true;
}

/* =========================================================================
   TIMELINE DI SCROLL
   ========================================================================= */
/* =========================================================================
   INTRO — l'arco TIG salda una linea attraverso lo schermo (avanzamento = caricamento reale),
   lampo d'arco, lo schermo si apre lungo il cordone e la hero entra
   ========================================================================= */
function imgReady(src) {
  return new Promise((r) => { const i = new Image(); i.onload = i.onerror = () => r(); i.src = src; });
}

function intro() {
  const root = $('.intro');
  const html = document.documentElement;
  if (!root) return { ready: () => heroIntro() };
  html.classList.add('is-intro');
  if (lenis) lenis.stop();
  window.scrollTo(0, 0);

  const logo = $('.intro__logo', root), bead = $('.intro__bead', root), arc = $('.intro__arc', root);
  const pctEl = $('.intro__pct b', root), label = $('.intro__label', root);
  const cv = $('.intro__sparks', root), ctx = cv.getContext('2d');
  const labels = [[0, 'Accensione arco'], [0.34, 'Saldatura'], [0.7, 'Ricottura'], [0.97, 'Pronto']];
  const MIN = reducedMotion ? 0.6 : 2.1; // durata minima: l'arco deve avere il tempo di attraversare lo schermo
  const t0 = performance.now();
  let loaded = false, shown = 0, finished = false, W = 0, H = 0, dpr = 1;
  const sparks = [];

  const size = () => {
    dpr = Math.min(1.5, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
  };
  size();
  window.addEventListener('resize', size);

  // il cordone corre dall'8% al 92% della larghezza
  const x0 = () => W * 0.08, x1 = () => W * 0.92;

  const frame = (now) => {
    if (finished) return;
    const time = (now - t0) / 1000;
    // l'avanzamento segue il caricamento vero, ma non supera il tempo minimo e rallenta prima della fine finché manca qualcosa
    const target = Math.min(clamp01(time / MIN), loaded ? 1 : 0.86 + 0.1 * (1 - Math.exp(-time / 3)));
    shown += (target - shown) * (reducedMotion ? 1 : 0.085);
    if (target >= 1 && shown > 0.995) shown = 1;
    const x = lerp(x0(), x1(), shown);

    bead.style.left = `${x0()}px`;
    bead.style.width = `${Math.max(0, x - x0())}px`;
    arc.style.transform = `translateX(${x}px) scale(${(0.75 + Math.random() * 0.5).toFixed(2)})`;
    arc.style.opacity = (0.75 + Math.random() * 0.25).toFixed(2);
    const r = logo.getBoundingClientRect();
    logo.style.clipPath = `inset(0 ${Math.max(0, Math.min(r.width, r.right - x)).toFixed(1)}px 0 0)`;
    pctEl.textContent = String(Math.round(shown * 100)).padStart(3, '0');
    for (const [k, txt] of labels) if (shown >= k) label.textContent = txt;

    // scintille: brevi strisce che partono dall'arco, con gravità
    if (!reducedMotion) {
      const n = isMobile ? 2 : 4;
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6;
        const v = 3 + Math.random() * 7;
        sparks.push({ x, y: H / 2, vx: Math.cos(a) * v - 1.2, vy: Math.sin(a) * v, life: 1, decay: 0.018 + Math.random() * 0.03 });
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx; s.y += s.vy; s.vy += 0.32; s.vx *= 0.985; s.life -= s.decay;
        if (s.life <= 0 || s.y > H) { sparks.splice(i, 1); continue; }
        const hot = s.life > 0.6;
        ctx.strokeStyle = hot ? `rgba(255,255,255,${s.life})` : `rgba(255,${Math.round(140 + 100 * s.life)},${Math.round(60 * s.life)},${s.life})`;
        ctx.lineWidth = 1.4 * s.life + 0.4;
        ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 1.8, s.y - s.vy * 1.8); ctx.stroke();
      }
    }

    if (shown >= 1) return open();
    requestAnimationFrame(frame);
  };

  const open = () => {
    finished = true;
    window.removeEventListener('resize', size);
    const done = () => {
      root.remove();
      html.classList.remove('is-intro');
      if (lenis) lenis.start();
      ScrollTrigger.refresh();
    };
    if (reducedMotion) {
      gsap.to(root, { autoAlpha: 0, duration: 0.4, onComplete: done });
      return;
    }
    // il cordone si allunga a tutto schermo, lampo d'arco, poi le due metà si separano lungo la linea
    const tl = gsap.timeline({ onComplete: done });
    tl.to(arc, { scale: 3.2, opacity: 1, duration: 0.18, ease: 'power2.out' }, 0)
      .to($('.intro__flash', root), { opacity: 0.5, duration: 0.08, ease: 'none' }, 0.1)
      .to($('.intro__flash', root), { opacity: 0, duration: 0.5, ease: 'power2.out' }, 0.18)
      .to(arc, { opacity: 0, duration: 0.3 }, 0.2)
      .to(bead, { left: 0, width: W, duration: 0.45, ease: 'expo.out' }, 0.12)
      .to([logo, $('.intro__meta', root)], { opacity: 0, y: -10, duration: 0.35, ease: 'power2.in' }, 0.12)
      .to(cv, { opacity: 0, duration: 0.6 }, 0.2)
      .to($('.intro__half--top', root), { yPercent: -101, duration: 1.25, ease: 'expo.inOut' }, 0.42)
      .to($('.intro__half--bot', root), { yPercent: 101, duration: 1.25, ease: 'expo.inOut' }, 0.42)
      .to(bead, { scaleY: 0, opacity: 0, duration: 0.5, ease: 'power2.in' }, 0.8)
      .add(() => heroIntro(), 0.4);
  };

  requestAnimationFrame(frame);
  return { ready: () => { loaded = true; } };
}

function heroIntro() {
  if (reducedMotion) return;
  // si anima .hero__w (dentro .hero__line > span, che resta allo scroll): niente conflitti fra intro e scrub
  gsap.timeline()
    .fromTo('.hero__frame', { scale: 1.28 }, { scale: 1, duration: 2.6, ease: 'expo.out' }, 0)
    .fromTo('.hero__w', { yPercent: 112, rotate: 3 }, { yPercent: 0, rotate: 0, duration: 1.5, ease: 'expo.out', stagger: 0.11 }, 0.35)
    .fromTo('.hero__rule', { scaleX: 0 }, { scaleX: 1, duration: 1.4, ease: 'expo.inOut' }, 0.6)
    .fromTo('.hero__foot > :not(.hero__rule)', { y: 26, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1, ease: 'power3.out', stagger: 0.1, clearProps: 'transform,visibility' }, 0.95)
    .fromTo('.nav', { yPercent: -100, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1.1, ease: 'power3.out', clearProps: 'transform,visibility' }, 0.85);
}

function heroScroll() {
  const video = $('.hero video');
  scrubVideo(video, '.hero', { start: 'top top', end: 'bottom bottom', preloadAt: 'top bottom' });
  const tl = gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom bottom', scrub: true } });
  tl.to('.hero__line > span', { yPercent: -112, stagger: 0.04, ease: 'power2.in', duration: 0.25 }, 0.3)
    .to(['.hero__lead', '.hero__kicker', '.hero__scroll'], { opacity: 0, y: -30, duration: 0.15 }, 0.28)
    .to('.hero__frame', { clipPath: 'inset(49.6% 0% 49.6% 0%)', ease: 'power3.inOut', duration: 0.28 }, 0.7)
    .to('.hero__seam', { opacity: 1, scaleX: 1, duration: 0.12, ease: 'power2.out' }, 0.86)
    .to({}, { duration: 0.02 });
  ScrollTrigger.create({ trigger: '.hero', start: '8% top', onEnter: () => $('.nav').classList.add('is-solid'), onLeaveBack: () => $('.nav').classList.remove('is-solid') });
}

function lineaScroll() {
  const steps = $$('.step');
  const n = steps.length;
  const meter = $('.linea__meter-bar i');
  const canvas = $('#gl');

  // passaggio di testimone: la linea luminosa dell'hero diventa il tubo 3D
  gsap.timeline({ scrollTrigger: { trigger: '.linea', start: 'top bottom', end: 'top top', scrub: true } })
    .to('.hero__seam', { opacity: 0, scaleX: 0.15, ease: 'power2.in' }, 0.2)
    .fromTo('.linea__head', { y: 60, opacity: 0 }, { y: 0, opacity: 1, ease: 'power2.out' }, 0.4);

  // testi a capitoli
  steps.forEach((el, i) => {
    const a = i / n, b = (i + 1) / n;
    gsap.timeline({ scrollTrigger: { trigger: '.linea', start: `top+=${a * 100}% top`, end: `top+=${b * 100}% top`, scrub: true } })
      .fromTo(el, { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: 0.25, ease: 'power2.out' })
      .to(el, { autoAlpha: i === n - 1 ? 1 : 0, y: i === n - 1 ? 0 : -40, duration: 0.25, ease: 'power2.in' }, 0.75);
  });

  if (!scene3d.ready) return;
  const stage = scene3d.stage;
  const show = (on) => {
    canvas.style.visibility = on ? 'visible' : 'hidden';
    stage.setActive(on);
  };
  ScrollTrigger.create({ trigger: '.linea', start: 'top 70%', end: 'bottom top', onToggle: (s) => show(s.isActive || S.finaleOn) });
  gsap.fromTo(canvas, { opacity: 0 }, { opacity: 1, ease: 'none', scrollTrigger: { trigger: '.linea', start: 'top 70%', end: 'top 10%', scrub: true } });
  // a fine capitolo il tubo si spegne prima che salga la sezione successiva (nessun taglio netto)
  gsap.fromTo(canvas, { opacity: 1 }, { opacity: 0, ease: 'none', immediateRender: false, scrollTrigger: { trigger: '.linea', start: 'bottom 95%', end: 'bottom 45%', scrub: true } });

  // regia 3D: un'unica variabile di avanzamento divisa in capitoli
  ScrollTrigger.create({
    trigger: '.linea', start: 'top 40%', end: 'bottom bottom', scrub: true,
    onUpdate: (self) => {
      const p = self.progress;
      S.draw = smooth(0.0, 0.34, p);
      S.heat = smooth(0.05, 0.4, p);
      S.arc = p < 0.38 ? smooth(0, 0.03, p) : 1 - smooth(0.38, 0.44, p);
      S.morph = smooth(0.42, 0.6, p) + smooth(0.62, 0.8, p);
      S.orbit = smooth(0.44, 1, p);
      S.sound = smooth(0.82, 0.92, p);
      meter.style.transform = `scaleX(${S.draw.toFixed(4)})`;
    },
  });
}

function filosofiaScroll() {
  // la linea si apre e rivela il laboratorio (transizione a maschera)
  gsap.fromTo('.filosofia', { clipPath: 'inset(48% 0% 48% 0%)' }, {
    clipPath: 'inset(0% 0% 0% 0%)', ease: 'power2.inOut',
    scrollTrigger: { trigger: '.filosofia', start: 'top bottom', end: 'top 15%', scrub: true },
  });

  // paragrafo che si accende parola per parola (006 paragraph_highlight)
  const hl = $('[data-highlight]');
  const words = hl.textContent.trim().split(/\s+/);
  hl.setAttribute('aria-label', hl.textContent.trim());
  hl.innerHTML = words.map((w) => `<span class="hw" aria-hidden="true">${w}</span>`).join(' ');
  const spans = $$('.hw', hl);
  ScrollTrigger.create({
    trigger: hl, start: 'top 80%', end: 'bottom 35%', scrub: true,
    onUpdate: (s) => { const k = Math.round(s.progress * spans.length); spans.forEach((el, i) => el.classList.toggle('on', i < k)); },
  });

  // la torcia: riflettore che segue il puntatore (044 spotlight); su touch segue lo scroll
  const sec = $('.filosofia');
  const mask = $('.filosofia__torch-mask');
  const torch = { x: 70, y: 40 };
  const apply = () => { mask.style.setProperty('--mx', `${torch.x}%`); mask.style.setProperty('--my', `${torch.y}%`); };
  if (finePointer) {
    sec.addEventListener('pointermove', (e) => {
      const r = sec.getBoundingClientRect();
      gsap.to(torch, { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100, duration: 0.6, ease: 'power3', onUpdate: apply, overwrite: true });
    });
  }
  gsap.fromTo(torch, { x: 85, y: 12 }, { x: 20, y: 80, ease: 'none', onUpdate: apply, scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true } });

  // parallax multilivello: lastre fotografiche e attestati a profondità diverse
  $$('.plate').forEach((el) => {
    const k = parseFloat(el.dataset.layer);
    gsap.fromTo(el, { y: 160 * k }, { y: -160 * k, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  $$('.cert').forEach((el) => {
    const k = parseFloat(el.dataset.depth);
    gsap.fromTo(el, { y: 40 * k, opacity: 0 }, { y: -20 * k, opacity: 1, ease: 'none', scrollTrigger: { trigger: '.certs', start: 'top 95%', end: 'bottom 30%', scrub: true } });
  });
  if (finePointer) {
    const layers = $$('.plate, .cert');
    sec.addEventListener('pointermove', (e) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      layers.forEach((el) => { const k = parseFloat(el.dataset.layer || el.dataset.depth || 1); gsap.to(el, { x: -nx * 30 * k, duration: 0.8, ease: 'power3', overwrite: 'auto' }); });
    });
  }
}

function worldScroll(sel, reveal) {
  const sec = $(sel);
  const stage = $('.world__stage', sec);
  scrubVideo($('video', sec), stage, { start: 'top top', end: 'bottom bottom' });
  const media = $('.world__media', sec);
  // transizione d'ingresso: auto si apre come un iride, moto con un taglio diagonale
  const from = reveal === 'iris' ? 'circle(0% at 50% 55%)' : 'polygon(0% 0%, 0% 0%, 0% 100%, 0% 100%)';
  const to = reveal === 'iris' ? 'circle(78% at 50% 55%)' : 'polygon(0% 0%, 130% 0%, 100% 100%, 0% 100%)';
  gsap.fromTo(media, { clipPath: from }, { clipPath: to, ease: 'power2.inOut', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'top top', scrub: true } });
  gsap.timeline({ scrollTrigger: { trigger: stage, start: 'top top', end: 'bottom bottom', scrub: true } })
    .fromTo($('.world__title span', sec), { scale: 0.72, yPercent: 8 }, { scale: 1.12, yPercent: -6, ease: 'none', duration: 1 }, 0)
    .to($('.world__title', sec), { opacity: 0, duration: 0.25 }, 0.6)
    .fromTo($('.world__intro', sec), { y: 60, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.25 }, 0.45);
}

function services() {
  $$('[data-services]').forEach((wrap) => {
    const items = $$('.svc', wrap);
    const fig = $('.services__preview', wrap);
    const img = $('img', fig);
    let current = '';
    const setActive = (el) => {
      items.forEach((i) => i.classList.toggle('is-active', i === el));
      const src = el.dataset.img;
      if (src === current) return;
      current = src;
      gsap.timeline()
        .to(img, { opacity: 0, scale: 1.12, duration: 0.18, ease: 'power2.in' })
        .add(() => { img.src = src; })
        .to(img, { opacity: 1, scale: 1.04, duration: 0.6, ease: 'power3.out' });
    };
    items.forEach((el) => {
      // miniatura per mobile (dove l'anteprima laterale non c'è)
      const th = document.createElement('img');
      th.className = 'svc-thumb'; th.loading = 'lazy'; th.decoding = 'async'; th.alt = ''; th.src = el.dataset.img;
      el.appendChild(th);
      if (finePointer) el.addEventListener('mouseenter', () => setActive(el));
      ScrollTrigger.create({ trigger: el, start: 'top 55%', end: 'bottom 55%', onToggle: (s) => { if (s.isActive) setActive(el); } });
      gsap.from(el, { y: 40, opacity: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%' } });
    });
    setActive(items[0]);
    // tilt 3D dell'anteprima (039)
    if (finePointer) {
      wrap.addEventListener('pointermove', (e) => {
        const r = fig.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
        gsap.to(fig, { rotateY: nx * 8, rotateX: -ny * 8, transformPerspective: 900, duration: 0.6, ease: 'power3' });
      });
      wrap.addEventListener('pointerleave', () => gsap.to(fig, { rotateX: 0, rotateY: 0, duration: 0.8, ease: 'power3' }));
    }
  });
}

function mondi() {
  const track = $('.mondi__track');
  // su mobile niente scorrimento orizzontale: i pannelli diventano schede in colonna
  if (isMobile) {
    $$('.panel', track).forEach((el) => gsap.from(el, { y: 50, opacity: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } }));
    gsap.from('.fin__n', { textContent: 1, snap: { textContent: 1 }, ease: 'power1.out', scrollTrigger: { trigger: '.panel--fin', start: 'top 85%', end: 'top 40%', scrub: true } });
    return;
  }
  const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
  const tween = gsap.to(track, {
    x: () => -dist(), ease: 'none',
    scrollTrigger: { trigger: '.mondi', start: 'top top', end: () => `+=${dist()}`, pin: '.mondi__pin', scrub: true, invalidateOnRefresh: true, anticipatePin: 1 },
  });
  $$('.panel__img, .panel__media--art img').forEach((el, i) => {
    gsap.fromTo(el, { xPercent: 10 + (i % 2) * 8 }, { xPercent: -10 - (i % 2) * 8, ease: 'none', scrollTrigger: { trigger: el.closest('.panel'), containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
  });
  gsap.from('.fin__n', { textContent: 1, snap: { textContent: 1 }, ease: 'power1.out', scrollTrigger: { trigger: '.panel--fin', containerAnimation: tween, start: 'left 85%', end: 'left 35%', scrub: true } });
}

function marquees() {
  $$('.marquee').forEach((m) => {
    const row = $('.marquee__row', m);
    m.appendChild(row.cloneNode(true)).setAttribute('aria-hidden', 'true');
    const rows = $$('.marquee__row', m);
    const dir = parseFloat(m.dataset.dir);
    const tw = gsap.fromTo(rows, { xPercent: dir > 0 ? 0 : -100 }, { xPercent: dir > 0 ? -100 : 0, duration: isMobile ? 40 : 60, ease: 'none', repeat: -1 });
    // la velocità di scroll accelera il nastro (024 opposing_marquee)
    ScrollTrigger.create({ trigger: m, start: 'top bottom', end: 'bottom top', onUpdate: (s) => {
      const v = Math.min(4, 1 + Math.abs(s.getVelocity()) / 400);
      gsap.to(tw, { timeScale: v, duration: 0.2, overwrite: true, onComplete: () => gsap.to(tw, { timeScale: 1, duration: 1 }) });
    } });
    if (finePointer) { m.addEventListener('mouseenter', () => gsap.to(tw, { timeScale: 0.2, duration: 0.5 })); m.addEventListener('mouseleave', () => gsap.to(tw, { timeScale: 1, duration: 0.5 })); }
  });
}

function finale() {
  gsap.fromTo('.finale__word', { xPercent: -42 }, { xPercent: -58, ease: 'none', scrollTrigger: { trigger: '.finale', start: 'top bottom', end: 'bottom bottom', scrub: true } });
  gsap.from('.info', { y: 40, opacity: 0, stagger: 0.08, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '.finale__grid', start: 'top 90%' } });
  // su mobile il tubo finale passerebbe sopra il titolo e i contatti: il finale resta solo tipografico
  if (!scene3d.ready || isMobile) return;
  // la linea torna: dritta, saldata e calda, sotto al titolo
  const canvas = $('#gl');
  ScrollTrigger.create({
    trigger: '.finale', start: 'top 60%', end: 'bottom top',
    onToggle: (s) => { S.finaleOn = s.isActive; canvas.style.visibility = s.isActive ? 'visible' : 'hidden'; scene3d.stage.setActive(s.isActive); },
  });
  gsap.fromTo(S, { finale: 0 }, { finale: 1, ease: 'none', immediateRender: false, scrollTrigger: { trigger: '.finale', start: 'top 60%', end: 'top 10%', scrub: true } });
  gsap.fromTo(canvas, { opacity: 0 }, { opacity: 1, ease: 'none', immediateRender: false, scrollTrigger: { trigger: '.finale', start: 'top 60%', end: 'top 20%', scrub: true } });
}

function shuffleTitle() {
  // 046 letter_shuffle_reveal: le lettere si mescolano prima di comporre la parola
  $$('[data-shuffle]').forEach((el) => {
    const text = el.textContent;
    const chars = 'ABCDEFGHILMNOPRSTUVZ0123456789';
    el.setAttribute('aria-label', text);
    const o = { p: 0 };
    ScrollTrigger.create({ trigger: el, start: 'top 85%', once: true, onEnter: () => {
      gsap.to(o, { p: 1, duration: 1.2, ease: 'power2.out', onUpdate: () => {
        const k = Math.floor(o.p * text.length);
        el.textContent = text.split('').map((c, i) => (i < k || c === ' ' ? c : chars[(Math.random() * chars.length) | 0])).join('');
      }, onComplete: () => { el.textContent = text; } });
    } });
  });
}

function magnetic() {
  if (!finePointer) return;
  $$('.magnetic').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * 0.3); yTo((e.clientY - r.top - r.height / 2) * 0.4); });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
}

function lavori() {
  // colonne a velocità diverse (parallax a 3 piani) e apertura a schermo intero
  const sec = $('.lavori');
  if (!sec) return;
  if (!reducedMotion && !isMobile) {
    $$('.lavori__col', sec).forEach((col) => {
      const k = parseFloat(col.dataset.speed);
      gsap.fromTo(col, { y: 120 * k }, { y: -120 * k, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  }
  $$('.work', sec).forEach((el) => gsap.from(el, { y: 60, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%' } }));
  const box = $('.lightbox', sec);
  const big = $('img', box);
  $$('.work', sec).forEach((el) => el.addEventListener('click', () => {
    big.src = el.dataset.full;
    big.alt = $('img', el).alt;
    box.showModal();
    gsap.fromTo(big, { scale: 0.92, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: 'power3.out' });
    if (lenis) lenis.stop();
  }));
  const close = () => box.close();
  $('.lightbox__close', box).addEventListener('click', close);
  box.addEventListener('click', (e) => { if (e.target === box) close(); });
  box.addEventListener('close', () => { if (lenis) lenis.start(); });
}

/* =========================================================================
   INTERLUDI — tre respiri tra Filosofia, Auto, Moto e Lavori (scrub allo scroll)
   ========================================================================= */
function interludes() {
  // 1 · la linea si apre a fessura, appare AUTO, si attraversa la O
  const o = $('.inter--o');
  if (o) {
    const word = $('.inter__word', o);
    const letter = $('.inter__o', o);
    const [sa, sb] = $$('.inter__seam', o);
    const half = () => word.offsetHeight * 0.62;
    const origin = () => {
      word.style.transformOrigin = `${letter.offsetLeft + letter.offsetWidth / 2}px ${word.offsetHeight * 0.5}px`;
    };
    const zoom = 9;
    origin();
    ScrollTrigger.addEventListener('refreshInit', origin);
    gsap.timeline({ scrollTrigger: { trigger: o, start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true } })
      // tutto fromTo: con invalidateOnRefresh un .from()/.to() ri-registrerebbe lo stato corrente come estremo
      .fromTo([sa, sb], { scaleX: 0 }, { scaleX: 1, ease: 'power2.out', duration: 0.18 }, 0.02)
      .fromTo(sa, { y: 0 }, { y: () => -half(), ease: 'power2.inOut', duration: 0.22 }, 0.2)
      .fromTo(sb, { y: 0 }, { y: () => half(), ease: 'power2.inOut', duration: 0.22 }, 0.2)
      .fromTo($('.inter__slit', o), { clipPath: 'inset(50% 0% 50% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power2.inOut', duration: 0.22 }, 0.2)
      .fromTo($$('.inter__word span', o), { yPercent: 70 }, { yPercent: 0, ease: 'power3.out', duration: 0.2, stagger: 0.025 }, 0.22)
      .fromTo($('.inter__kicker', o), { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.12 }, 0.3)
      .fromTo([sa, sb, $('.inter__kicker', o)], { opacity: 1 }, { opacity: 0, duration: 0.1, immediateRender: false }, 0.56)
      // la fessura smette di ritagliare: la O ingrandita deve poter uscire dallo schermo
      .fromTo($('.inter__slit', o), { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(-400% -400% -400% -400%)', duration: 0.01, immediateRender: false }, 0.57)
      // zoom contenuto e dissolvenza insieme: la O si avvicina e svanisce (niente bordi giganti a metà corsa)
      .fromTo(word, { scale: 1 }, { scale: zoom, ease: 'power2.in', duration: 0.3 }, 0.58)
      .fromTo(word, { opacity: 1 }, { opacity: 0, ease: 'power1.in', duration: 0.22, immediateRender: false }, 0.64);
  }

  // 2 · lo scambio: una lama di luce inclinata (come l'apertura del video moto) attraversa lo schermo
  //     e dove passa AUTO in outline diventa MOTO piena; poi esce di scena
  const sw = $('.inter--swap');
  if (sw) {
    const layOut = $('.inter__layer--out', sw), layIn = $('.inter__layer--in', sw), cut = $('.inter__cut', sw);
    const out = $('.inter__row--out', sw), inn = $('.inter__row--in', sw), kick = $('.inter__kicker--swap', sw), bar = $('.inter__bar i', sw);
    const draw = (p) => {
      const W = window.innerWidth, H = window.innerHeight;
      const lean = H * 0.32; // inclinazione: in alto la lama è più avanti che in basso
      const q = smooth(0.2, 0.74, p);
      const s = lerp(-lean, W + lean, q); // posizione della lama a metà altezza
      const top = s + lean / 2, bot = s - lean / 2;
      layIn.style.clipPath = `polygon(0px 0px, ${top.toFixed(1)}px 0px, ${bot.toFixed(1)}px ${H}px, 0px ${H}px)`;
      layOut.style.clipPath = `polygon(${top.toFixed(1)}px 0px, ${W}px 0px, ${W}px ${H}px, ${bot.toFixed(1)}px ${H}px)`;
      cut.style.transform = `translate3d(${s.toFixed(1)}px, 0, 0) rotate(${(Math.atan2(lean, H) * 180 / Math.PI).toFixed(2)}deg)`;
      cut.style.opacity = (smooth(0.16, 0.22, p) * (1 - smooth(0.72, 0.78, p))).toFixed(3);
      out.style.opacity = smooth(0, 0.12, p).toFixed(3);
      out.style.transform = `translate(-50%, -50%) scale(${lerp(0.88, 1, smooth(0, 0.14, p)).toFixed(3)})`;
      const fin = smooth(0.84, 1, p);
      inn.style.opacity = (1 - fin).toFixed(3);
      inn.style.transform = `translate(-50%, -50%) scale(${(1 + fin * 0.12).toFixed(3)})`;
      kick.style.opacity = (smooth(0.7, 0.78, p) * (1 - smooth(0.86, 0.94, p))).toFixed(3);
      bar.style.transform = `scaleX(${q.toFixed(3)})`;
    };
    draw(0);
    ScrollTrigger.create({ trigger: sw, start: 'top top', end: 'bottom bottom', onUpdate: (st) => draw(st.progress), onRefresh: (st) => draw(st.progress) });
  }

  // 3 · il tunnel: le foto arrivano dal fondo e passano oltre la camera, in spirale
  const tu = $('.inter--tunnel');
  if (tu) {
    const cards = $$('.tcard', tu);
    const label = $('.tunnel__label', tu);
    const n = cards.length;
    const clamp01 = (v) => Math.min(1, Math.max(0, v));
    const draw = (p) => {
      const rx = window.innerWidth * (isMobile ? 0.3 : 0.36), ry = window.innerHeight * 0.34;
      cards.forEach((el, i) => {
        const t = p * 1.55 - i * 0.07;
        const a = i * (Math.PI * 2 / n) + 0.4 + p * 0.9;
        const z = -2600 + t * 3300;
        const op = clamp01(t / 0.12) * clamp01((1 - t) / 0.12);
        el.style.transform = `translate(-50%, -50%) translate3d(${(Math.cos(a) * rx).toFixed(1)}px, ${(Math.sin(a) * ry).toFixed(1)}px, ${z.toFixed(1)}px)`;
        el.style.opacity = op.toFixed(3);
      });
      label.style.opacity = (clamp01((p - 0.08) / 0.2) * clamp01((1 - p) / 0.15)).toFixed(3);
      label.style.transform = `scale(${(0.9 + p * 0.18).toFixed(3)})`;
    };
    draw(0);
    ScrollTrigger.create({ trigger: tu, start: 'top top', end: 'bottom bottom', onUpdate: (st) => draw(st.progress), onRefresh: (st) => draw(st.progress) });
  }
}

/* =========================================================================
   AVVIO
   ========================================================================= */
setupVideos();
if (hasGL && !reducedMotion) {
  try { buildScene(); } catch (e) { console.warn('3D non disponibile', e); noWebGLFallback(); }
}

const heroVideo = $('.hero video');
const introCtl = intro();
boot([mediaReady(heroVideo), imgReady('media/hero-poster.jpg'), imgReady('media/brand/logo-lettering.webp')], {
  onReady: () => introCtl.ready(),
});

autoReveal();
customCursor();
magnetic();
services();
marquees();
lavori();
if (!reducedMotion) {
  heroScroll();
  lineaScroll();
  filosofiaScroll();
  interludes();
  worldScroll('#auto', 'iris');
  worldScroll('#moto', 'diagonal');
  mondi();
  finale();
  shuffleTitle();
} else {
  $$('.step').forEach((el) => { el.style.opacity = 1; el.style.visibility = 'visible'; });
}

window.addEventListener('load', () => ScrollTrigger.refresh());

/* =========================================================================
   STICKY DI RISERVA — alcuni browser mobili (Safari iOS con overflow sul body, webview delle app)
   non tengono position: sticky e i palcoscenici scorrono via. Se succede, li teniamo fermi a mano.
   ========================================================================= */
{
  const pins = $$('.hero__pin, .linea__pin, .world__pin, .inter__pin');
  let fallback = false;
  const hold = () => {
    for (const el of pins) {
      const box = el.parentElement.getBoundingClientRect();
      const y = Math.min(Math.max(-box.top, 0), Math.max(box.height - el.offsetHeight, 0));
      el.style.transform = y ? `translate3d(0, ${y}px, 0)` : '';
    }
  };
  const check = () => {
    if (fallback) return;
    for (const el of pins) {
      const box = el.parentElement.getBoundingClientRect();
      // il contenitore copre lo schermo ma il palcoscenico non è in cima: lo sticky non funziona
      if (box.top < -40 && box.bottom > innerHeight + 40 && el.getBoundingClientRect().top < -20) {
        fallback = true;
        document.documentElement.classList.add('no-sticky');
        gsap.ticker.add(hold);
        hold();
        return;
      }
    }
  };
  addEventListener('scroll', check, { passive: true });
}

/* =========================================================================
   MENU MOBILE — hamburger al neon, menu a schermo intero, voci in uscita una dopo l'altra
   ========================================================================= */
{
  const btn = $('.burger');
  const menu = $('#menu');
  const items = $$('.menu__nav a span, .menu__nav a small', menu);
  const cta = $('.menu__cta', menu);
  let open = false, tl = null;
  const centre = () => {
    const r = btn.getBoundingClientRect();
    return `${Math.round(r.left + r.width / 2)}px ${Math.round(r.top + r.height / 2)}px`;
  };
  const setOpen = (on) => {
    if (on === open) return;
    open = on;
    btn.setAttribute('aria-expanded', String(on));
    btn.setAttribute('aria-label', on ? 'Chiudi il menu' : 'Apri il menu');
    document.documentElement.classList.toggle('is-menu', on);
    if (tl) tl.kill();
    const at = centre();
    if (on) {
      if (lenis) lenis.stop();
      menu.hidden = false;
      tl = gsap.timeline()
        .fromTo(menu, { clipPath: `circle(0% at ${at})` }, { clipPath: `circle(150% at ${at})`, duration: reducedMotion ? 0.01 : 0.7, ease: 'power3.inOut' })
        .fromTo(items, { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.6, stagger: 0.05, ease: 'power3.out' }, 0.25)
        .fromTo(cta, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'power3.out' }, '-=0.25');
      $('a', menu).focus({ preventScroll: true });
    } else {
      if (lenis) lenis.start();
      tl = gsap.timeline({ onComplete: () => { menu.hidden = true; } })
        .to([...items, cta], { opacity: 0, duration: 0.2 })
        .to(menu, { clipPath: `circle(0% at ${at})`, duration: reducedMotion ? 0.01 : 0.5, ease: 'power3.inOut' }, 0.05);
    }
  };
  btn.addEventListener('click', () => setOpen(!open));
  // link interni: il motore condiviso porta la sezione a filo dello schermo e il titolo finisce sotto la barra.
  // Li intercettiamo in cattura (prima del motore): chiudiamo il menu e scorriamo lasciando spazio alla barra.
  // Le sezioni con palcoscenico a schermo intero (linea, auto, moto, rent & art su desktop) restano a filo.
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute('href').length < 2) return;
    const target = document.querySelector(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    e.stopPropagation();
    if (open) setOpen(false);
    const stage = target.matches('.linea, .world') || (target.matches('.mondi') && !isMobile) || target.id === 'top';
    const offset = stage ? 0 : -($('.nav').offsetHeight + 24);
    if (lenis) lenis.scrollTo(target, { offset });
    else window.scrollTo({ top: target.getBoundingClientRect().top + scrollY + offset, behavior: reducedMotion ? 'auto' : 'smooth' });
  }, true);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) { setOpen(false); btn.focus(); } });
  matchMedia('(min-width: 901px)').addEventListener('change', (e) => { if (e.matches) setOpen(false); });
}

// rete di sicurezza: se l'altezza della pagina cambia dopo il calcolo dei trigger (immagini lazy, font, resize del
// contenuto) le posizioni di pin e scrub vanno ricalcolate, altrimenti le sezioni pinnate si fermano nel punto sbagliato
{
  let lastH = document.documentElement.scrollHeight, timer = 0;
  new ResizeObserver(() => {
    const h = document.documentElement.scrollHeight;
    if (Math.abs(h - lastH) < 2) return;
    lastH = h;
    clearTimeout(timer);
    timer = setTimeout(() => ScrollTrigger.refresh(), 180);
  }).observe($('main'));
}
