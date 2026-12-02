// Napoli Basket — "Il basket è Napoli"
// Regia: il pallone nasce da uno sciame di particelle, si dissolve e ridisegna il profilo del Vesuvio
// sopra la foto del Golfo; le stesse particelle diventano l'anello di luce su cui ruota la rosa.
import {
  THREE, gsap, ScrollTrigger, reducedMotion, isMobile, webglAvailable, smoothScroll,
  createStage, boot, customCursor, noWebGLFallback,
} from './_shared/engine/core.js';
import { PLAYERS } from './players.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const finePointer = window.matchMedia('(pointer: fine)').matches;

const lenis = smoothScroll();
customCursor();
buildRosterList();

// ------------------------------------------------------------------
// Profilo del Vesuvio misurato sulle due foto del Golfo (coordinate UV dell'immagine)
// ------------------------------------------------------------------
const RIDGE = {
  wide: { aspect: 2400 / 1357, crater: 0.815, base: 0.47, pts: [
    [0.44, 0.47], [0.50, 0.44], [0.55, 0.415], [0.594, 0.397], [0.623, 0.379], [0.652, 0.357], [0.681, 0.334],
    [0.695, 0.33], [0.71, 0.34], [0.739, 0.352], [0.768, 0.343], [0.797, 0.321], [0.815, 0.312], [0.826, 0.316],
    [0.855, 0.334], [0.884, 0.36], [0.913, 0.378], [0.942, 0.393], [0.97, 0.40], [1.0, 0.41]] },
  tall: { aspect: 679 / 1200, crater: 0.59, base: 0.645, pts: [
    [0.0, 0.64], [0.08, 0.625], [0.18, 0.60], [0.28, 0.585], [0.354, 0.58], [0.40, 0.584], [0.45, 0.588],
    [0.52, 0.575], [0.59, 0.568], [0.64, 0.575], [0.72, 0.592], [0.82, 0.61], [0.92, 0.625], [1.0, 0.635]] },
};

if (!webglAvailable()) {
  noWebGLFallback();
  boot([], { onReady: introDom });
} else {
  runExperience();
}

// ==================================================================
function runExperience() {
  const stage = createStage({ fov: 35, cameraPosition: [0, 0, 10], exposure: 1.05, dprMax: 1.5 });
  const { scene, camera, renderer } = stage;
  renderer.toneMapping = THREE.NoToneMapping;

  // Stato condiviso, animato dalle timeline di scroll
  const rig = {
    intro: 0, dissolve: 1, m2: 0, m3: 0, swarmAlpha: 1,
    ballX: isMobile ? 0.35 : 2.35, ballY: isMobile ? -2.0 : -0.1, ballZ: 0, ballScale: isMobile ? 0.62 : 1,
    spinBoost: 0, camX: 0, camZ: 10, light: 0,
    cardsRise: 0, rot: 0, pointerW: 1,
  };

  // ---------------- pallone (shader: cuoio, cuciture, rim ciano, dissolvenza a bordo luminoso) -------------
  const R = 1.35;
  const ballUniforms = {
    uDissolve: { value: 1 }, uTime: { value: 0 }, uLight: { value: 0 },
    uRim: { value: new THREE.Color('#22d3f5') },
  };
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(R, isMobile ? 64 : 112, isMobile ? 48 : 84),
    new THREE.ShaderMaterial({
      uniforms: ballUniforms, transparent: true,
      vertexShader: /* glsl */`
        varying vec3 vObj; varying vec3 vN; varying vec3 vV;
        void main(){
          vObj = normalize(position);
          vec4 wp = modelMatrix * vec4(position,1.0);
          vN = normalize(mat3(modelMatrix) * normal);
          vV = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
      fragmentShader: /* glsl */`
        uniform float uDissolve; uniform float uTime; uniform float uLight; uniform vec3 uRim;
        varying vec3 vObj; varying vec3 vN; varying vec3 vV;
        float h(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7))) * 43758.5453); }
        float vn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
          return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
                     mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
        void main(){
          vec3 n = vObj;
          // cuciture: due cerchi massimi + due curve a "C" attorno ai poli
          float c = abs(abs(n.z) - (0.42 + 0.42 * n.x * n.x));
          float sd = min(min(abs(n.x), abs(n.y)), c);
          float seam = 1.0 - smoothstep(0.010, 0.020, sd);
          float groove = 1.0 - smoothstep(0.018, 0.05, sd);
          // dissolvenza: soglia di rumore, bordo che brucia in ciano
          float dn = vn(n * 3.2 + 4.0) * 0.7 + vn(n * 9.0) * 0.3;
          float th = uDissolve * 1.15 - 0.075;
          if (dn < th) discard;
          float edge = 1.0 - smoothstep(0.0, 0.07, dn - th);
          // cuoio granulato
          float peb = vn(n * 140.0);
          vec3 base = mix(vec3(0.55,0.20,0.06), vec3(0.86,0.38,0.12), 0.55 + 0.45 * peb);
          base *= 1.0 - 0.55 * groove;
          base = mix(base, vec3(0.05,0.03,0.03), seam);
          // luce chiave che ruota con lo scroll + riempimento freddo + rim ciano
          float a = uLight * 3.14159;
          vec3 L = normalize(vec3(-0.7 + sin(a) * 1.4, 0.8, 0.6 + cos(a) * 0.3));
          float dif = max(dot(vN, L), 0.0);
          float spec = pow(max(dot(reflect(-L, vN), vV), 0.0), 18.0) * 0.18 * (1.0 - seam);
          float fres = pow(1.0 - max(dot(vN, vV), 0.0), 2.4);
          vec3 col = base * (0.18 + 1.05 * dif) + spec + uRim * fres * 1.35;
          col += vec3(0.05,0.35,0.6) * max(-vN.y, 0.0) * 0.25;
          col = mix(col, uRim * 2.2 + 0.2, edge);
          gl_FragColor = vec4(col, 1.0);
        }`,
    }),
  );
  ball.rotation.set(0.35, 0, 0.5);
  scene.add(ball);

  // ---------------- carosello della rosa ----------------
  const carousel = new THREE.Group();
  scene.add(carousel);
  const RC = isMobile ? 2.7 : 4.0;        // raggio dell'anello di card
  const FLOOR = -1.2;
  const cards = [];

  // ---------------- sciame di particelle (pallone → Vesuvio → anello) ----------------
  const N = isMobile ? 3600 : 9000;
  const g = new THREE.BufferGeometry();
  const aChaos = new Float32Array(N * 3), aBall = new Float32Array(N * 3), aVes = new Float32Array(N * 3), aRing = new Float32Array(N * 3);
  const aRnd = new Float32Array(N * 3), aInfo = new Float32Array(N * 4); // seed, tipo pallone(0 aura/1 cucitura), tipo vesuvio, u
  const seamDir = () => {
    // punto casuale su una cucitura del pallone (stesse curve dello shader)
    const k = Math.random();
    const t = Math.random() * Math.PI * 2;
    if (k < 0.25) return [0, Math.cos(t), Math.sin(t)];
    if (k < 0.5) return [Math.cos(t), 0, Math.sin(t)];
    // curva a C: |z| = 0.42 + 0.42 x²  → campiono x e ricavo y
    for (let i = 0; i < 20; i++) {
      const x = (Math.random() * 2 - 1) * 0.8;
      const z = 0.42 + 0.42 * x * x;
      const y2 = 1 - x * x - z * z;
      if (y2 > 0) return [x, (Math.random() < 0.5 ? -1 : 1) * Math.sqrt(y2), (Math.random() < 0.5 ? -1 : 1) * z];
    }
    return [0, 1, 0];
  };
  for (let i = 0; i < N; i++) {
    const seed = Math.random();
    const seamPt = Math.random() < 0.42;
    let d;
    if (seamPt) d = seamDir();
    else { const u = Math.random() * 2 - 1, t = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u); d = [s * Math.cos(t), u, s * Math.sin(t)]; }
    const r = seamPt ? R * 1.012 : R * (1.05 + Math.pow(Math.random(), 2.2) * 0.55);
    aBall.set([d[0] * r, d[1] * r, d[2] * r], i * 3);
    aChaos.set([(Math.random() - 0.5) * 30, (Math.random() - 0.5) * 18, -14 + Math.random() * 20], i * 3);
    aRnd.set([Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5], i * 3);
    // anello sotto le card: 70% sul bordo, il resto polvere sul pavimento e scintille
    const a = Math.random() * Math.PI * 2;
    const ringKind = Math.random();
    const rr = ringKind < 0.7 ? RC + 0.35 + (Math.random() - 0.5) * 0.06 : (RC + 0.35) * Math.sqrt(Math.random()) * 1.25;
    aRing.set([Math.cos(a) * rr, FLOOR + (ringKind < 0.7 ? 0 : -0.02), Math.sin(a) * rr], i * 3);
    aInfo.set([seed, seamPt ? 1 : 0, 0, 0], i * 4);
  }
  g.setAttribute('position', new THREE.BufferAttribute(aBall, 3));
  g.setAttribute('aChaos', new THREE.BufferAttribute(aChaos, 3));
  g.setAttribute('aBall', new THREE.BufferAttribute(aBall, 3));
  const vesAttr = new THREE.BufferAttribute(aVes, 3);
  g.setAttribute('aVes', vesAttr);
  g.setAttribute('aRing', new THREE.BufferAttribute(aRing, 3));
  g.setAttribute('aRnd', new THREE.BufferAttribute(aRnd, 3));
  const infoAttr = new THREE.BufferAttribute(aInfo, 4);
  g.setAttribute('aInfo', infoAttr);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 60);

  const swarmUniforms = {
    uTime: { value: 0 }, uIntro: { value: 0 }, uM2: { value: 0 }, uM3: { value: 0 }, uAlpha: { value: 1 },
    uBallM: { value: new THREE.Matrix4() }, uRingM: { value: new THREE.Matrix4() },
    uPR: { value: renderer.getPixelRatio() }, uSize: { value: isMobile ? 34 : 38 },
    uCrater: { value: new THREE.Vector3() },
  };
  const swarm = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: swarmUniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      attribute vec3 aChaos; attribute vec3 aBall; attribute vec3 aVes; attribute vec3 aRing; attribute vec3 aRnd; attribute vec4 aInfo;
      uniform float uTime, uIntro, uM2, uM3, uPR, uSize; uniform mat4 uBallM, uRingM; uniform vec3 uCrater;
      varying vec3 vCol; varying float vA;
      float ease(float x){ return x < 0.5 ? 4.0*x*x*x : 1.0 - pow(-2.0*x + 2.0, 3.0) / 2.0; }
      void main(){
        float s = aInfo.x; float seam = aInfo.y; float vk = aInfo.z; float vu = aInfo.w;
        float k1 = ease(clamp(uIntro * 1.7 - s * 0.7, 0.0, 1.0));
        float k2 = ease(clamp(uM2 * 1.6 - s * 0.6, 0.0, 1.0));
        float k3 = ease(clamp(uM3 * 1.6 - s * 0.6, 0.0, 1.0));
        vec3 bw = (uBallM * vec4(aBall, 1.0)).xyz;
        // aura che respira attorno al pallone
        bw += normalize(bw - (uBallM * vec4(0.0,0.0,0.0,1.0)).xyz) * (1.0 - seam) * sin(uTime * 1.3 + s * 30.0) * 0.06;
        vec3 vw = aVes;
        // scintille dal cratere: risalgono in loop
        if (vk > 1.5) { float t = fract(uTime * 0.12 + s * 7.0); vw = uCrater + vec3(aRnd.x * 1.6 * t, t * 2.6, aRnd.z * 0.4); }
        vec3 rw = (uRingM * vec4(aRing, 1.0)).xyz;
        vec3 p = mix(aChaos, bw, k1);
        p = mix(p, vw, k2);
        p = mix(p, rw, k3);
        float tr = sin(k1 * 3.14159) + sin(k2 * 3.14159) * 1.4 + sin(k3 * 3.14159) * 1.6;
        p += aRnd * tr * 1.6 + vec3(sin(uTime * 0.9 + s * 50.0), cos(uTime * 0.7 + s * 40.0), 0.0) * tr * 0.25;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float big = mix(mix(0.55 + seam * 0.6, vk > 0.5 && vk < 1.5 ? 0.45 : 1.0, k2), 0.9, k3);
        gl_PointSize = uSize * uPR * big * (0.55 + 0.9 * fract(s * 13.7)) / -mv.z;
        // colore: bianco-ciano; sul Vesuvio un'onda di luce corre lungo la cresta
        float wave = 0.5 + 0.5 * sin(vu * 34.0 - uTime * 2.4);
        vec3 cyan = vec3(0.13, 0.83, 0.96);
        vec3 col = mix(vec3(1.0), cyan, 0.35 + 0.5 * fract(s * 7.3));
        col = mix(col, mix(cyan, vec3(1.0), wave * (vk < 0.5 ? 0.9 : 0.3)), k2 * (1.0 - k3));
        vCol = col;
        float a = mix(0.25 + seam * 0.75, vk > 0.5 && vk < 1.5 ? 0.22 : 0.95, k2);
        a *= mix(1.0, 0.75 + 0.25 * wave, k2 * (1.0 - k3));
        if (vk > 1.5) a *= (1.0 - fract(uTime * 0.12 + s * 7.0)) * k2 * (1.0 - k3) + k3;
        vA = a * (0.35 + 0.65 * k1);
      }`,
    fragmentShader: /* glsl */`
      uniform float uAlpha; varying vec3 vCol; varying float vA;
      void main(){
        vec2 c = gl_PointCoord - 0.5; float d = dot(c, c);
        if (d > 0.25) discard;
        float f = exp(-d * 14.0);
        gl_FragColor = vec4(vCol * f, f * vA * uAlpha);
      }`,
  }));
  swarm.frustumCulled = false;
  scene.add(swarm);

  // ---------------- profilo del Vesuvio in coordinate mondo (allineato alla foto in "cover") ----------------
  const tmpV = new THREE.Vector3();
  function layoutVesuvius() {
    const vw = window.innerWidth, vh = window.innerHeight;
    const prof = vw <= 760 ? RIDGE.tall : RIDGE.wide;
    const iw = prof.aspect, ih = 1;
    const sc = Math.max(vw / iw, vh / ih);
    const ox = (vw - iw * sc) / 2, oy = (vh - ih * sc) / 2;
    const H = 2 * 10 * Math.tan(THREE.MathUtils.degToRad(35 / 2));
    const W = H * (vw / vh);
    const toWorld = (u, v) => [((ox + u * iw * sc) / vw - 0.5) * W, -((oy + v * ih * sc) / vh - 0.5) * H];
    const pts = prof.pts;
    const ridgeAt = (u) => {
      for (let i = 1; i < pts.length; i++) if (u <= pts[i][0]) {
        const [u0, v0] = pts[i - 1], [u1, v1] = pts[i];
        return v0 + (v1 - v0) * ((u - u0) / (u1 - u0));
      }
      return pts[pts.length - 1][1];
    };
    const u0 = pts[0][0], u1 = pts[pts.length - 1][0];
    const [cx, cy] = toWorld(prof.crater, ridgeAt(prof.crater));
    swarmUniforms.uCrater.value.set(cx, cy, 0.1);
    for (let i = 0; i < N; i++) {
      const k = Math.random();
      const u = u0 + Math.random() * (u1 - u0);
      const rv = ridgeAt(u);
      let v, kind;
      if (k < 0.58) { v = rv + (Math.random() - 0.5) * 0.004; kind = 0; }            // cresta
      else if (k < 0.93) { v = rv + Math.pow(Math.random(), 2.4) * (prof.base - rv); kind = 1; } // versanti
      else { v = rv; kind = 2; }                                                    // scintille
      const [x, y] = toWorld(u, v);
      aVes.set([x, y, (Math.random() - 0.5) * (kind === 0 ? 0.12 : 0.5)], i * 3);
      aInfo[i * 4 + 2] = kind;
      aInfo[i * 4 + 3] = u;
    }
    vesAttr.needsUpdate = true;
    infoAttr.needsUpdate = true;
  }
  layoutVesuvius();
  stage.onResize(() => { layoutVesuvius(); swarmUniforms.uPR.value = renderer.getPixelRatio(); });

  // ---------------- card dei giocatori (texture disegnate su canvas, duotono del brand) ----------------
  const cardsReady = buildCards();
  async function buildCards() {
    try { await document.fonts.load('900 italic 120px "Barlow Condensed"'); } catch (e) { /* font di sistema */ }
    const sil = await loadImg('media/silhouette.webp');
    const imgs = await Promise.all(PLAYERS.map((p) => (p.photo ? loadImg(p.photo) : Promise.resolve(null))));
    const geo = new THREE.PlaneGeometry(1.5, 2.1);
    const fade = gradientTex();
    PLAYERS.forEach((p, i) => {
      const tex = new THREE.CanvasTexture(drawCard(p, imgs[i] || sil, !imgs[i]));
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      const back = new THREE.CanvasTexture(drawBack(p));
      back.colorSpace = THREE.SRGBColorSpace;
      const pivot = new THREE.Group();
      const th = (i / PLAYERS.length) * Math.PI * 2;
      pivot.rotation.y = th;
      const front = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
      front.position.z = RC;
      const rear = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: back, transparent: true, toneMapped: false }));
      rear.position.z = RC - 0.002; rear.rotation.y = Math.PI;
      const refl = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, alphaMap: fade, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
      refl.position.set(0, 2 * FLOOR - 0.02, RC); refl.scale.y = -1;
      pivot.add(front, rear, refl);
      carousel.add(pivot);
      cards.push({ pivot, front, rear, refl, th });
    });
    carousel.visible = false;
  }

  // ---------------- regia: intro a tempo, poi tutto guidato dallo scroll ----------------
  const heroLayers = { gulf: $('.layer--gulf'), arena: $('.layer--arena'), crowd: $('.layer--crowd') };
  const gulfPic = $('.layer--gulf picture');
  gsap.set(heroLayers.gulf, { scale: 1.18 });
  gsap.set(gulfPic, { scale: 1.12, transformOrigin: '50% 40%' });
  const chars = prepChars();
  const count = { v: 0 };
  const countEl = $('.loader__count');
  const countTw = gsap.to(count, { v: 92, duration: 2.2, ease: 'power2.out', onUpdate: () => { countEl.textContent = Math.round(count.v); } });

  boot([cardsReady, imgReady($('.layer--gulf img'))], {
    onReady: () => {
      countTw.kill(); countEl.textContent = '100';
      if (reducedMotion) {
        Object.assign(rig, { intro: 1, dissolve: 0 });
        gsap.set(gulfPic, { scale: 1 });
        gsap.set('[data-intro]', { autoAlpha: 1 });
        return;
      }
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      tl.to(rig, { intro: 1, duration: 2.6, ease: 'power2.inOut' }, 0)
        .to(rig, { dissolve: 0, duration: 1.5, ease: 'power2.out' }, 1.1)
        .to(gulfPic, { scale: 1, duration: 3.2, ease: 'power2.out' }, 0)
        .from(chars.hero, { yPercent: 115, rotate: 8, duration: 1.1, stagger: 0.035, ease: 'expo.out' }, 0.5)
        .from('[data-intro]', { y: 30, autoAlpha: 0, duration: 1, stagger: 0.12 }, 1.0)
        .from('.nav', { y: -30, autoAlpha: 0, duration: 0.9 }, 0.9)
        .from('.hero__scroll', { autoAlpha: 0, duration: 0.8 }, 1.8);
    },
  });

  // HERO: pallone → dissolvenza → Vesuvio
  const heroTl = gsap.timeline({ scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom bottom', scrub: 0.8 } });
  heroTl
    .to(rig, { ballX: 0, ballY: isMobile ? -0.2 : 0, ballScale: isMobile ? 1.05 : 1.5, camZ: 8.2, spinBoost: 4, light: 1, duration: 0.3, ease: 'power2.inOut' }, 0)
    .to('.hero__copy', { autoAlpha: 0, y: -80, duration: 0.14, ease: 'power2.in' }, 0.06)
    .to('.hero__scroll', { autoAlpha: 0, duration: 0.05 }, 0.02)
    .to(heroLayers.gulf, { scale: 1, duration: 0.42, ease: 'power2.inOut' }, 0)
    .to(rig, { dissolve: 1, duration: 0.2, ease: 'power1.in' }, 0.3)
    .to(rig, { m2: 1, camZ: 10, ballScale: isMobile ? 1.3 : 1.9, duration: 0.22, ease: 'power1.inOut' }, 0.3)
    .fromTo('.hero__chapter--city', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.02 }, 0.52)
    .from('.hero__chapter--city .kicker', { autoAlpha: 0, x: -30, duration: 0.08 }, 0.52)
    .from(chars.city, { yPercent: 115, duration: 0.12, stagger: 0.004, ease: 'power3.out' }, 0.52)
    .to('.hero__chapter--city', { autoAlpha: 0, y: -60, duration: 0.1, ease: 'power2.in' }, 0.88)
    .to({}, { duration: 0.02 }, 0.98);

  // PARTITA: il parquet entra con un taglio diagonale, lo sciame si disperde in polvere
  const wipe = { p: 0 };
  gsap.to(wipe, {
    p: 1, ease: 'none',
    scrollTrigger: { trigger: '#partita', start: 'top bottom', end: 'top 15%', scrub: true },
    onUpdate: () => {
      const a = 100 - wipe.p * 140; // bordo diagonale che scorre da destra a sinistra
      heroLayers.arena.style.clipPath = `polygon(${a + 20}% 0, 100% 0, 100% 100%, ${a}% 100%)`;
      heroLayers.gulf.style.visibility = wipe.p >= 1 ? 'hidden' : 'visible';
    },
  });
  gsap.fromTo(heroLayers.arena, { yPercent: 6, scale: 1.15 }, { yPercent: -4, scale: 1.02, ease: 'none', scrollTrigger: { trigger: '#partita', start: 'top bottom', end: 'bottom top', scrub: true } });
  // partita e rosa: un solo calcolo da due progressi (niente tween in conflitto sulle stesse proprietà)
  const flow = { a: 0, b: 0 };
  ScrollTrigger.create({ trigger: '#partita', start: 'top 70%', end: 'bottom top', onUpdate: (s) => { flow.a = s.progress; } });
  ScrollTrigger.create({ trigger: '#rosa', start: 'top 60%', end: 'top top', onUpdate: (s) => { flow.b = s.progress; } });
  gsap.from(chars.match, { yPercent: 115, duration: 1, stagger: 0.03, ease: 'expo.out', scrollTrigger: { trigger: '.match__title', start: 'top 82%' } });
  gsap.from('.match__vs', { scale: 0, rotate: -30, duration: 0.9, ease: 'back.out(2)', scrollTrigger: { trigger: '.match__title', start: 'top 82%' } });
  $$('[data-reveal]').forEach((el) => gsap.from(el, { y: 50, autoAlpha: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } }));
  gsap.from('.tile', { y: 70, autoAlpha: 0, rotateX: -25, duration: 1, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: '.tiles', start: 'top 90%' } });

  // ROSA: maschera circolare sulla curva, card che salgono dall'anello, rotazione allo scroll
  const iris = { p: 0 };
  gsap.to(iris, {
    p: 1, ease: 'power2.in',
    scrollTrigger: { trigger: '#rosa', start: 'top 85%', end: 'top top', scrub: true },
    onUpdate: () => {
      heroLayers.crowd.style.clipPath = `circle(${iris.p * 80}% at 50% 58%)`;
      heroLayers.arena.style.visibility = iris.p >= 1 ? 'hidden' : 'visible';
    },
  });
  gsap.from(chars.roster, { yPercent: 115, duration: 1, stagger: 0.04, ease: 'expo.out', scrollTrigger: { trigger: '#rosa', start: 'top 40%' } });

  const NP = PLAYERS.length;
  const ROT0 = 0.08, ROT1 = 0.94;
  const rosterST = ScrollTrigger.create({
    trigger: '#rosa', start: 'top top', end: 'bottom bottom', scrub: true,
    onUpdate: (self) => {
      const p = self.progress;
      rig.cardsRise = clamp01(p / ROT0);
      rig.rot = clamp01((p - ROT0) / (ROT1 - ROT0)) * (NP - 1);
    },
  });
  // il canvas si spegne quando la rosa è finita (niente render inutile sotto la chiusura)
  ScrollTrigger.create({
    trigger: '.season', start: 'top 40%', end: 'top top',
    onUpdate: (self) => { renderer.domElement.style.opacity = String(1 - self.progress); },
  });

  // Aggancio morbido alla card più vicina quando lo scroll si ferma dentro la rosa
  if (lenis) {
    let snapT;
    lenis.on('scroll', () => {
      clearTimeout(snapT);
      snapT = setTimeout(() => {
        const p = rosterST.progress;
        if (!rosterST.isActive || p < ROT0 || p > ROT1) return;
        goToPlayer(Math.round(rig.rot), 0.7);
      }, 180);
    });
  }
  function scrollForPlayer(i) {
    const p = ROT0 + (i / (NP - 1)) * (ROT1 - ROT0);
    return rosterST.start + p * (rosterST.end - rosterST.start);
  }
  function goToPlayer(i, duration = 1.1) {
    i = Math.max(0, Math.min(NP - 1, i));
    const y = scrollForPlayer(i);
    if (Math.abs(window.scrollY - y) < 2) return;
    if (lenis) lenis.scrollTo(y, { duration, easing: (t) => 1 - Math.pow(1 - t, 3) });
    else window.scrollTo({ top: y, behavior: reducedMotion ? 'auto' : 'smooth' });
  }
  $('[data-prev]').addEventListener('click', () => goToPlayer(Math.round(rig.rot) - 1));
  $('[data-next]').addEventListener('click', () => goToPlayer(Math.round(rig.rot) + 1));
  const dotsWrap = $('[data-dots]');
  PLAYERS.forEach((p, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `${p.first} ${p.last}, numero ${p.n}`);
    b.addEventListener('click', () => goToPlayer(i));
    dotsWrap.appendChild(b);
  });
  // trascinamento (mouse) e swipe orizzontale (touch) sull'anello
  dragToRotate($('.roster__pin'), (dx) => {
    const per = (scrollForPlayer(1) - scrollForPlayer(0));
    const y = window.scrollY - dx * per / (isMobile ? 160 : 260);
    if (lenis) lenis.scrollTo(y, { immediate: true }); else window.scrollTo(0, y);
  }, (dir) => goToPlayer(Math.round(rig.rot) + dir));

  // pannello del giocatore attivo
  let current = -1;
  const nameEl = $('[data-name]'), roleEl = $('[data-role]'), metaEl = $('[data-meta]'), numEl = $('[data-num]'), creditEl = $('[data-credit]');
  function setActive(i) {
    if (i === current) return;
    current = i;
    const p = PLAYERS[i];
    shuffleText(nameEl, p.last.toUpperCase());
    roleEl.textContent = p.role;
    metaEl.textContent = `${p.first} · #${p.n} · ${p.nat}`;
    creditEl.textContent = p.photo ? `Foto: ${p.credit}` : 'Immagine segnaposto, foto ufficiale in arrivo';
    numEl.textContent = p.n;
    gsap.fromTo(numEl, { scale: 0.86, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.6, ease: 'power3.out' });
    $$('button', dotsWrap).forEach((b, k) => b.setAttribute('aria-current', k === i ? 'true' : 'false'));
  }
  setActive(0);

  // ---------------- loop per frame ----------------
  let spin = 0;
  const look = new THREE.Vector3();
  let lastScroll = window.scrollY, vel = 0;
  stage.onFrame((t, dt, ptr) => {
    const sy = window.scrollY;
    vel += ((sy - lastScroll) - vel) * 0.1;
    lastScroll = sy;

    // partita → rosa
    const fa = flow.a, fb = flow.b;
    const m3t = 0.5 * fa + 0.5 * fb;
    rig.m3 += (m3t - rig.m3) * 0.12;
    rig.swarmAlpha = fb > 0 ? 0.45 + 0.55 * fb : 1 - 0.55 * fa;
    const camY = 0.9 * fa, camZ = rig.camZ + ((isMobile ? 12.6 : 11.6) - 10) * fa, lookY = (isMobile ? -0.75 : -0.15) * fa;

    // pallone
    spin += dt * (0.35 + rig.spinBoost * 0.12) + Math.abs(vel) * 0.0009;
    ball.rotation.y = spin;
    ball.rotation.x = 0.35 + Math.sin(t * 0.4) * 0.08;
    const pw = 1 - rig.m2;
    ball.position.set(rig.ballX + ptr.sx * 0.25 * pw, rig.ballY + Math.sin(t * 1.1) * 0.06 * pw + ptr.sy * 0.15 * pw, rig.ballZ);
    ball.scale.setScalar(rig.ballScale);
    ball.visible = rig.dissolve < 0.999;
    ballUniforms.uDissolve.value = rig.dissolve;
    ballUniforms.uLight.value = rig.light;
    ball.updateMatrixWorld();

    // carosello
    const showCards = rig.m3 > 0.55 && cards.length;
    carousel.visible = !!showCards;
    carousel.rotation.y = -(rig.rot / NP) * Math.PI * 2;
    carousel.position.y = (1 - easeOut(rig.cardsRise)) * -0.6;
    carousel.position.x = isMobile ? 0 : Math.min(1.9, camera.aspect * 0.95);
    carousel.updateMatrixWorld();
    if (showCards) {
      const act = rig.rot;
      cards.forEach((c, i) => {
        let d = Math.abs(i - act); d = Math.min(d, NP - d);
        const k = clamp01(1 - d);
        const rise = clamp01(rig.cardsRise * 1.6 - (Math.min(d, 6) / 6) * 0.6);
        const e = easeOut(rise);
        c.pivot.position.y = (1 - e) * -2.6 + k * 0.14 + Math.sin(t * 1.2 + i) * 0.025;
        c.front.scale.setScalar(1 + k * 0.14);
        c.rear.scale.copy(c.front.scale);
        c.refl.scale.set(c.front.scale.x, -c.front.scale.y, 1);
        const b = (0.38 + 0.62 * k) * e;
        c.front.material.color.setScalar(b);
        c.front.material.opacity = e;
        c.rear.material.opacity = e * 0.9;
        c.refl.material.opacity = 0.2 * e * (0.5 + 0.5 * k);
      });
      setActive(Math.round(act));
    }

    // camera: dolly e crane dallo scroll, parallasse dal puntatore
    const pwc = finePointer ? 1 : 0;
    camera.position.set(rig.camX + ptr.sx * 0.35 * pwc * (1 - rig.m2 + rig.m3), camY + ptr.sy * 0.2 * pwc * (1 - rig.m2 + rig.m3), camZ);
    look.set(0, lookY, 0);
    camera.lookAt(look);

    // sciame
    swarmUniforms.uTime.value = t;
    swarmUniforms.uIntro.value = rig.intro;
    swarmUniforms.uM2.value = rig.m2;
    swarmUniforms.uM3.value = rig.m3;
    swarmUniforms.uAlpha.value = rig.swarmAlpha;
    swarmUniforms.uBallM.value.copy(ball.matrixWorld);
    swarmUniforms.uRingM.value.copy(carousel.matrixWorld);
  });

  // ---------------- microinterazioni DOM ----------------
  introDom(true);
}

// ==================================================================
// Parti DOM comuni (anche senza WebGL)
// ==================================================================
function introDom(webgl) {
  if (webgl !== true) {
    // fallback: reveal semplici
    $$('[data-reveal], .tile').forEach((el) => gsap.from(el, { y: 40, autoAlpha: 0, duration: 1, scrollTrigger: { trigger: el, start: 'top 90%' } }));
  }
  magnetic();
  tilt();
  navSpy();
}

function prepChars() {
  const split = (el) => {
    const out = [];
    const walk = (node, wrapEm) => {
      [...node.childNodes].forEach((ch) => {
        if (ch.nodeType === 3) {
          const frag = document.createDocumentFragment();
          ch.textContent.split(/(\s+)/).forEach((w) => {
            if (!w) return;
            if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(' ')); return; }
            const ws = document.createElement('span'); ws.className = 'w'; ws.setAttribute('aria-hidden', 'true');
            [...w].forEach((c) => { const s = document.createElement('span'); s.className = 'c'; s.textContent = c; ws.appendChild(s); out.push(s); });
            frag.appendChild(ws);
          });
          ch.replaceWith(frag);
        } else if (ch.nodeType === 1) walk(ch, true);
      });
    };
    el.setAttribute('aria-label', el.textContent.trim());
    walk(el);
    return out;
  };
  const hero = $$('.hero__title [data-chars]').flatMap(split);
  const city = $$('.chapter__big span').flatMap(split);
  const match = $$('.match__title [data-chars]').flatMap(split);
  const roster = split($('.roster__title'));
  return { hero, city, match, roster };
}

function buildRosterList() {
  const ol = $('[data-list]');
  PLAYERS.forEach((p) => {
    const li = document.createElement('li');
    li.innerHTML = `<img src="${p.photo || 'media/silhouette.webp'}" alt="${p.photo ? `${p.first} ${p.last}` : 'Sagoma segnaposto'}" loading="lazy" decoding="async">
      <p><strong>#${p.n} ${p.first} ${p.last}</strong><br>${p.role} · ${p.nat}</p>`;
    ol.appendChild(li);
  });
}

function magnetic() {
  if (!finePointer || reducedMotion) return;
  $$('.magnetic').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * 0.25);
      yTo((e.clientY - r.top - r.height / 2) * 0.35);
    });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
}

function tilt() {
  if (!finePointer || reducedMotion) return;
  $$('[data-tilt]').forEach((el) => {
    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.5, ease: 'power3' });
    const ry = gsap.quickTo(el, 'rotationY', { duration: 0.5, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 14);
      rx(-((e.clientY - r.top) / r.height - 0.5) * 14);
    });
    el.addEventListener('pointerleave', () => { rx(0); ry(0); });
  });
}

function navSpy() {
  const links = $$('.nav__links a[href^="#"]');
  const map = { top: '#hero', partita: '#partita', rosa: '#rosa' };
  Object.entries(map).forEach(([id, sel]) => {
    ScrollTrigger.create({
      trigger: sel, start: 'top 50%', end: 'bottom 50%',
      onToggle: (s) => { if (s.isActive) links.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === `#${id}`)); },
    });
  });
}

// Testo che si "mescola" e si ricompone (effetto 046 del catalogo, riscritto)
function shuffleText(el, text) {
  if (reducedMotion) { el.textContent = text; return; }
  const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const st = { p: 0 };
  gsap.killTweensOf(st);
  el.setAttribute('aria-label', text);
  gsap.to(st, {
    p: 1, duration: 0.55, ease: 'power2.out',
    onUpdate: () => {
      const n = Math.floor(st.p * text.length);
      let s = text.slice(0, n);
      for (let i = n; i < text.length; i++) s += text[i] === ' ' || text[i] === '.' ? text[i] : glyphs[(Math.random() * glyphs.length) | 0];
      el.textContent = s;
    },
    onComplete: () => { el.textContent = text; },
  });
}

function dragToRotate(el, onDrag, onSwipe) {
  let down = false, lx = 0, sx = 0, sy = 0, type = '';
  el.addEventListener('pointerdown', (e) => {
    if (e.target.closest('a, button')) return;
    down = true; lx = sx = e.clientX; sy = e.clientY; type = e.pointerType;
  });
  window.addEventListener('pointermove', (e) => {
    if (!down || type !== 'mouse') return;
    onDrag(e.clientX - lx); lx = e.clientX;
  });
  window.addEventListener('pointerup', (e) => {
    if (!down) return;
    down = false;
    if (type !== 'mouse') {
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) onSwipe(dx < 0 ? 1 : -1);
    }
  });
  el.addEventListener('touchend', () => {}, { passive: true });
}

// ------------------------------------------------------------------
// Disegno delle card (canvas 2D)
// ------------------------------------------------------------------
const RAMP = [[0, [5, 14, 36]], [0.42, [20, 72, 160]], [0.72, [70, 205, 240]], [1, [255, 255, 255]]];
function duotone(ctx, w, h) {
  const d = ctx.getImageData(0, 0, w, h);
  const a = d.data;
  const lut = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i++) {
    const v = i / 255;
    let k = 1;
    while (k < RAMP.length - 1 && v > RAMP[k][0]) k++;
    const [p0, c0] = RAMP[k - 1], [p1, c1] = RAMP[k];
    const f = (v - p0) / (p1 - p0);
    for (let j = 0; j < 3; j++) lut[i * 3 + j] = c0[j] + (c1[j] - c0[j]) * f;
  }
  for (let i = 0; i < a.length; i += 4) {
    const l = Math.min(255, (a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11) * 1.08) | 0;
    a[i] = lut[l * 3]; a[i + 1] = lut[l * 3 + 1]; a[i + 2] = lut[l * 3 + 2];
  }
  ctx.putImageData(d, 0, 0);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function drawCard(p, img, placeholder) {
  const W = 600, H = 840, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  // foto inquadrata col punto focale, poi duotono navy→ciano→bianco
  const cr = placeholder ? { x: 0.5, y: 0.32, z: 1.05 } : p.crop;
  const s = Math.max(W / img.width, H / img.height) * cr.z;
  const dw = img.width * s, dh = img.height * s;
  const dx = Math.min(0, Math.max(W - dw, W / 2 - cr.x * dw));
  const dy = Math.min(0, Math.max(H - dh, H * 0.38 - cr.y * dh));
  ctx.drawImage(img, dx, dy, dw, dh);
  duotone(ctx, W, H);
  // velatura e testi
  let gr = ctx.createLinearGradient(0, H * 0.45, 0, H);
  gr.addColorStop(0, 'rgba(4,11,28,0)'); gr.addColorStop(0.75, 'rgba(4,11,28,.92)'); gr.addColorStop(1, 'rgba(4,11,28,1)');
  ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  gr = ctx.createLinearGradient(0, 0, 0, H * 0.3);
  gr.addColorStop(0, 'rgba(4,11,28,.55)'); gr.addColorStop(1, 'rgba(4,11,28,0)');
  ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H * 0.3);

  ctx.fillStyle = '#fff';
  ctx.font = '900 italic 190px "Barlow Condensed", "Arial Narrow", sans-serif';
  ctx.textBaseline = 'top';
  ctx.shadowColor = 'rgba(34,211,245,.6)'; ctx.shadowBlur = 24;
  ctx.fillText(String(p.n), 34, 18);
  ctx.shadowBlur = 0;
  // marchio tipografico in alto a destra
  ctx.strokeStyle = '#22d3f5'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(W - 66, 66, 32, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(W - 98, 66); ctx.lineTo(W - 34, 66); ctx.moveTo(W - 66, 34); ctx.lineTo(W - 66, 98); ctx.stroke();

  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#cfe9ff';
  ctx.font = '700 italic 40px "Barlow Condensed", "Arial Narrow", sans-serif';
  ctx.fillText(p.first.toUpperCase(), 36, H - 156);
  ctx.fillStyle = '#fff';
  let size = 112;
  const last = p.last.toUpperCase();
  do { ctx.font = `900 italic ${size}px "Barlow Condensed", "Arial Narrow", sans-serif`; size -= 4; } while (ctx.measureText(last).width > W - 72 && size > 40);
  ctx.fillText(last, 34, H - 62);
  ctx.fillStyle = '#22d3f5';
  ctx.font = '600 26px "Barlow", system-ui, sans-serif';
  ctx.fillText(`${p.role.toUpperCase()}  |  #${p.n}`, 36, H - 22);
  // maschera arrotondata + bordo luminoso
  ctx.globalCompositeOperation = 'destination-in';
  roundRect(ctx, 0, 0, W, H, 34); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  roundRect(ctx, 3, 3, W - 6, H - 6, 32);
  ctx.lineWidth = 5;
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, 'rgba(160,240,255,.95)'); bg.addColorStop(0.5, 'rgba(34,211,245,.35)'); bg.addColorStop(1, 'rgba(160,240,255,.9)');
  ctx.strokeStyle = bg; ctx.stroke();
  return c;
}

function drawBack(p) {
  const W = 600, H = 840, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  roundRect(ctx, 0, 0, W, H, 34);
  const gr = ctx.createLinearGradient(0, 0, W, H);
  gr.addColorStop(0, '#0f2552'); gr.addColorStop(1, '#050f26');
  ctx.fillStyle = gr; ctx.fill();
  ctx.strokeStyle = 'rgba(34,211,245,.5)'; ctx.lineWidth = 4; ctx.stroke();
  ctx.font = '900 italic 420px "Barlow Condensed", "Arial Narrow", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.strokeStyle = 'rgba(34,211,245,.35)'; ctx.lineWidth = 3;
  ctx.strokeText(String(p.n), W / 2, H / 2);
  ctx.fillStyle = 'rgba(244,248,255,.8)';
  ctx.font = '800 italic 44px "Barlow Condensed", "Arial Narrow", sans-serif';
  ctx.fillText('NAPOLI BASKET', W / 2, H - 70);
  return c;
}

function gradientTex() {
  const c = document.createElement('canvas');
  c.width = 4; c.height = 128;
  const ctx = c.getContext('2d');
  const gr = ctx.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0, '#000'); gr.addColorStop(0.55, '#000'); gr.addColorStop(1, '#fff');
  ctx.fillStyle = gr; ctx.fillRect(0, 0, 4, 128);
  return new THREE.CanvasTexture(c);
}

function loadImg(src) {
  return new Promise((r) => { const i = new Image(); i.decoding = 'async'; i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
}
function imgReady(img) {
  return new Promise((r) => { if (!img || img.complete) r(); else { img.addEventListener('load', r, { once: true }); img.addEventListener('error', r, { once: true }); } });
}
function easeOut(x) { return 1 - Math.pow(1 - x, 3); }
