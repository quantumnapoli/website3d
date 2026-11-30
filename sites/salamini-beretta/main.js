// Salamini Beretta — Grande in piccolo
// Regia: vaschetta 3D con l'etichetta originale che si apre → il salamino passa al video e vola fino allo spiedino →
// salamino 3D (1812) → il taglio in fette → video macro della sezione →
// tre gusti → formati sul video dell'aperitivo → fuori dal frigo → finale.
import {
  THREE, gsap, ScrollTrigger, reducedMotion, isMobile, webglAvailable, smoothScroll, createStage,
  boot, loadTexture, mediaReady, customCursor, noWebGLFallback, splitText,
} from './_shared/engine/core.js';
import { PRODUCTS } from './products.js';
import { setupGamma, setupSpiedino, setupLuoghi, setupFatti } from './blocks.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const finePointer = window.matchMedia('(pointer: fine)').matches;

/* ------------------------------------------------------------------ video */
// Un solo video decodificato alla volta: il seek avviene solo se la sezione è attiva,
// al massimo uno per frame e mai mentre il video sta già cercando (docs/BRIEF.md §12.1).
const videos = $$('video[data-scrub]');
videos.forEach((v) => {
  if (reducedMotion) { v.removeAttribute('preload'); return; } // solo poster
  v.src = (isMobile && v.dataset.srcMobile) ? v.dataset.srcMobile : v.dataset.src;
});

function scrubIn(video, trigger, { start = 'top top', end = 'bottom bottom', from = 0, to = 1 } = {}) {
  if (reducedMotion) return;
  const st = { target: 0, cur: 0, active: false };
  ScrollTrigger.create({
    trigger, start, end,
    onUpdate: (self) => { st.target = clamp01((self.progress - from) / (to - from)); },
    onToggle: (self) => { st.active = self.isActive; },
  });
  // carica per tempo quando la sezione si avvicina
  ScrollTrigger.create({
    trigger, start: 'top 200%', end: 'bottom -100%',
    onToggle: (self) => { if (self.isActive && video.preload !== 'auto') { video.preload = 'auto'; video.load(); } },
  });
  video.pause();
  gsap.ticker.add(() => {
    video.dataset.busy = st.active ? '1' : '0';
    if (st.active) video.dataset.used = '1';
    if (!st.active || !video.duration || video.seeking || video.readyState < 2) return;
    st.cur += (st.target - st.cur) * 0.35;
    const t = st.cur * (video.duration - 0.06);
    if (Math.abs(video.currentTime - t) > 1 / 40) video.currentTime = t;
  });
}

/* ------------------------------------------------------------- texture procedurali */
// Il salamino senza budello: superficie opaca rosso rubino con puntini di grasso;
// al taglio carne marmorizzata, grasso bianco-rosato e grani di pepe.
function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

function skinCanvas(w) {
  const h = w / 2, c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'), r = rnd(7);
  x.fillStyle = '#6a1b1d'; x.fillRect(0, 0, w, h);
  const blob = (px, py, rad, col) => {
    for (const ox of [-w, 0, w]) {
      const g = x.createRadialGradient(px + ox, py, 0, px + ox, py, rad);
      g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(px + ox - rad, py - rad, rad * 2, rad * 2);
    }
  };
  const s = w / 1024;
  for (let i = 0; i < 520; i++) blob(r() * w, r() * h, (14 + r() * 46) * s, r() > 0.5 ? 'rgba(140,40,40,.35)' : 'rgba(60,12,14,.35)');
  for (let i = 0; i < 2600; i++) { // grasso
    const px = r() * w, py = r() * h, a = (0.8 + r() * 3.6) * s, b = a * (0.6 + r() * 0.7);
    x.fillStyle = r() > 0.35 ? `rgba(240,218,204,${0.55 + r() * 0.4})` : `rgba(226,170,158,${0.5 + r() * 0.4})`;
    x.beginPath(); x.ellipse(px, py, a, b, r() * Math.PI, 0, Math.PI * 2); x.fill();
  }
  for (let i = 0; i < 260; i++) { // pepe
    x.fillStyle = 'rgba(22,10,10,.9)'; x.beginPath(); x.arc(r() * w, r() * h, (0.8 + r() * 1.6) * s, 0, Math.PI * 2); x.fill();
  }
  x.globalCompositeOperation = 'multiply'; // superficie asciutta, leggermente più scura
  x.fillStyle = 'rgba(120,70,70,.35)'; x.fillRect(0, 0, w, h);
  return c;
}

function sectionCanvas(w) {
  const c = document.createElement('canvas'); c.width = c.height = w;
  const x = c.getContext('2d'), r = rnd(31), s = w / 1024, R = w / 2;
  x.fillStyle = '#a2292c'; x.fillRect(0, 0, w, w);
  for (let i = 0; i < 420; i++) {
    const px = r() * w, py = r() * w, rad = (18 + r() * 60) * s;
    const g = x.createRadialGradient(px, py, 0, px, py, rad);
    g.addColorStop(0, r() > 0.5 ? 'rgba(190,56,58,.45)' : 'rgba(110,20,24,.4)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(px - rad, py - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < 1500; i++) { // grasso: chicchi irregolari
    const px = r() * w, py = r() * w, rad = (2 + Math.pow(r(), 2.2) * 13) * s, n = 7;
    x.fillStyle = r() > 0.3 ? `rgba(246,229,218,${0.82 + r() * 0.18})` : `rgba(236,196,184,.9)`;
    x.beginPath();
    for (let k = 0; k <= n; k++) {
      const a = (k / n) * Math.PI * 2, rr = rad * (0.65 + r() * 0.5);
      k ? x.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr) : x.moveTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr);
    }
    x.fill();
  }
  for (let i = 0; i < 140; i++) {
    x.fillStyle = 'rgba(20,10,8,.95)'; x.beginPath(); x.arc(r() * w, r() * w, (1.5 + r() * 2.6) * s, 0, Math.PI * 2); x.fill();
  }
  // bordo esterno più scuro e asciutto (niente budello: solo la carne che asciuga)
  const g = x.createRadialGradient(R, R, R * 0.78, R, R, R);
  g.addColorStop(0, 'rgba(70,14,16,0)'); g.addColorStop(1, 'rgba(70,14,16,.85)');
  x.fillStyle = g; x.fillRect(0, 0, w, w);
  return c;
}

/* ------------------------------------------------------------------ boot */
gsap.registerPlugin(ScrollTrigger);
const lenis = smoothScroll();
const hasGL = webglAvailable();
if (!hasGL) noWebGLFallback();

const firstClip = $('#viaggio video');
const S = { mode: 'apertura', pack: 0, hand: 0, storia: 0, taglio: 0, gusti: 0, finale: 0 };
// dove sta il salamino nel primo fotogramma del video (su 1920×1080): il salamino 3D si aggancia qui
// avanzamento della sezione viaggio: vaschetta 3D, ingresso del video, tre clip, foto ufficiale
const VG = { gl: 0.26, fade: 0.29, clips: [[0.29, 0.47], [0.47, 0.66], [0.66, 0.82]], foto: 0.82, hand: 0.88 };
// misurato sul fotogramma viaggio-start: centro esatto, 736 px da punta a punta, estremità destra più alta di 9°
const HANDOFF = { cx: 961, cy: 540, len: 736, ang: -9 };
// il salamino in cima al mucchio sul piatto della foto ufficiale (fotogramma 1920×1080 dell'ultima clip):
// da lì si stacca per entrare nella scena 1812. ang: gradi, estremità destra più bassa
const PLATE_SAL = { cx: 958, cy: 316, len: 271, ang: 10 };
// canvas acceso solo se almeno una scena 3D è a schermo
const glVisible = new Set();
let applyGL = () => {};
const setGL = (key, on) => { const had = glVisible.has(key); on ? glVisible.add(key) : glVisible.delete(key); if (had !== on) applyGL(); };
let stage = null;
let world = null;


if (hasGL) {
  try { world = buildWorld(); } catch (e) { console.warn('WebGL non disponibile', e); noWebGLFallback(); }
}

boot([mediaReady(reducedMotion ? null : firstClip), world ? world.ready : null], { onReady: () => { intro(); setTimeout(warmVideos, 600); } });
setupViaggio();
setupStoria();
setupTaglio();
setupDentro();
setupGusti();
const blockCtx = { gsap, ScrollTrigger, PRODUCTS, scrubIn, isMobile, finePointer, reducedMotion };
setupGamma(blockCtx);
setupSpiedino(blockCtx);
setupLuoghi(blockCtx);
setupFatti(blockCtx);
setupFrigo();
setupFinale();
setupScene3DTriggers();
setupMicro();

/* ------------------------------------------------------------------ mondo 3D */
function buildWorld() {
  stage = createStage({ fov: 32, cameraPosition: [0, 0.8, 9], clearColor: 0x071a44, clearAlpha: 0, exposure: 1.22 });
  const { scene, camera, renderer } = stage;
  // fallback per dispositivi deboli: con un renderer software (GPU in blocklist, macchine virtuali)
  // il canvas rende a risoluzione ridotta; su una GPU vera non cambia nulla
  let softGL = false;
  try {
    const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '';
    softGL = /swiftshader|llvmpipe|software/i.test(name);
  } catch (e) { /* nessuna informazione: si resta alla qualità piena */ }
  if (softGL) { renderer.setPixelRatio(0.6); stage.resize(); }
  scene.add(camera);
  const N = isMobile ? 10 : 14;
  const SEG = isMobile ? 28 : 40;
  const TEX = isMobile ? 512 : 1024;

  // materiali (texture procedurali; se esistono le texture fotografiche generate le sostituiscono)
  const skinTex = new THREE.CanvasTexture(skinCanvas(TEX));
  skinTex.colorSpace = THREE.SRGBColorSpace; skinTex.wrapT = THREE.MirroredRepeatWrapping; skinTex.repeat.set(1, 2); skinTex.anisotropy = 4;
  const secTex = new THREE.CanvasTexture(sectionCanvas(TEX));
  secTex.colorSpace = THREE.SRGBColorSpace; secTex.anisotropy = 4;
  const skinMat = new THREE.MeshStandardMaterial({ map: skinTex, roughness: 0.78, metalness: 0 });
  const secMat = new THREE.MeshStandardMaterial({ map: secTex, roughness: 0.42, metalness: 0 });

  // profilo del salamino: cilindro con estremità arrotondate e lievi irregolarità
  const L = 4.2, R = 0.6;
  const radiusAt = (y) => {
    const u = Math.min(1, Math.abs(y) / (L / 2));
    const base = R * Math.pow(Math.max(0, 1 - Math.pow(u, 5)), 0.3); // clamp: niente NaN
    return base * (1 + 0.018 * Math.sin(y * 6.3) + 0.012 * Math.sin(y * 13.1 + 1.7));
  };
  const profile = (y0, y1, center, k = 4) => { // pochi anelli: la sagoma resta liscia, il costo per vertice scende
    const pts = [];
    for (let i = 0; i <= k; i++) { const y = lerp(y0, y1, i / k); pts.push(new THREE.Vector2(Math.max(0.0001, radiusAt(y)), y - center)); }
    return pts;
  };
  const fixUV = (geo, center) => { // u globale lungo il salamino (lato lungo della foto), v attorno
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getY(i) + center + L / 2) / L, uv.getX(i));
    uv.needsUpdate = true;
    // normali dal profilo globale: le fette accostate non mostrano giunture
    const n = geo.attributes.normal, h = 0.004;
    for (let i = 0; i < p.count; i++) {
      const x0 = p.getX(i), z0 = p.getZ(i), y = p.getY(i) + center, len = Math.hypot(x0, z0) || 1;
      const dr = (radiusAt(y + h) - radiusAt(y - h)) / (2 * h);
      const nx = x0 / len, nz = z0 / len, ny = -dr, nl = Math.hypot(1, ny);
      n.setXYZ(i, nx / nl, ny / nl, nz / nl);
    }
    n.needsUpdate = true;
  };
  const cap = (r, y, up) => {
    const g = new THREE.CircleGeometry(r, SEG);
    const uv = g.attributes.uv, k = (r / R) * 0.94; // la foto della fetta ha un filo di nero ai bordi
    for (let i = 0; i < uv.count; i++) { uv.setXY(i, 0.5 + (uv.getX(i) - 0.5) * k, 0.5 + (uv.getY(i) - 0.5) * k); }
    g.rotateX(up ? -Math.PI / 2 : Math.PI / 2); g.translate(0, y, 0);
    return g;
  };

  // salamino a fette: ogni fetta ha il suo tratto di superficie e le due facce di taglio
  const root = new THREE.Group(); scene.add(root);
  const MS = isMobile ? 0.62 : 1; // su mobile (schermo verticale) il salamino si rimpicciolisce
  root.scale.setScalar(MS);
  const slices = [];
  const edges = Array.from({ length: N + 1 }, (_, i) => -L / 2 + (i * L) / N);
  for (let i = 0; i < N; i++) {
    const y0 = edges[i], y1 = edges[i + 1], c = (y0 + y1) / 2;
    const g = new THREE.Group();
    // un filo di sovrapposizione tra fette vicine: niente microfessure quando il salamino è intero
    const side = new THREE.LatheGeometry(profile(i ? y0 - 0.004 : y0, i < N - 1 ? y1 + 0.004 : y1, c, (i && i < N - 1) ? 4 : 12), SEG);
    fixUV(side, c);
    g.add(new THREE.Mesh(side, skinMat));
    if (i > 0) g.add(new THREE.Mesh(cap(radiusAt(y0) * 0.985, y0 - c, false), secMat));
    if (i < N - 1) g.add(new THREE.Mesh(cap(radiusAt(y1) * 0.985, y1 - c, true), secMat));
    g.userData = { c, i, seed: Math.random() };
    root.add(g); slices.push(g);
  }

  // tre salamini interi per i gusti (stessa geometria, tinta diversa)
  const fullGeo = new THREE.LatheGeometry(profile(-L / 2, L / 2, 0, 44), SEG);
  fixUV(fullGeo, 0);
  const tints = [new THREE.Color(1, 1, 1), new THREE.Color(1.12, 0.78, 0.72), new THREE.Color(0.62, 0.5, 0.42)];
  const trio = new THREE.Group(); scene.add(trio); trio.scale.setScalar(MS);
  const trioX = isMobile ? [-5.5, 0, 5.5] : [-6, 0, 6]; // coordinate locali del gruppo
  tints.forEach((t, k) => {
    const m = skinMat.clone(); m.color = t;
    const mesh = new THREE.Mesh(fullGeo, m);
    mesh.rotation.z = Math.PI / 2; mesh.position.x = trioX[k];
    const holder = new THREE.Group(); holder.add(mesh); holder.position.x = 0; trio.add(holder);
    holder.userData.mesh = mesh;
  });
  trio.visible = false;

  // ---------------------------------------------------------------- vaschetta 3D con l'etichetta originale
  // La confezione vera è doppia ("due vaschette da non vendersi separatamente"): l'etichetta raddrizzata dalla foto
  // ufficiale si divide lungo la perforazione (48% della larghezza) e ogni vaschetta riceve la sua metà.
  const pack = new THREE.Group(); scene.add(pack); pack.visible = false;
  const PS = isMobile ? 0.78 : 1;
  pack.scale.setScalar(PS);
  const PW = 3.0, PH = PW * 956 / 1024, SPLIT = 0.48, DEPTH = 0.42, FS = isMobile ? 32 : 48;
  const cupMat = new THREE.MeshStandardMaterial({ color: 0x14204a, roughness: 0.62, metalness: 0.05, side: THREE.DoubleSide });
  const hidden = new THREE.MeshBasicMaterial({ visible: false });
  const filmBack = new THREE.MeshStandardMaterial({ color: 0xc9d0da, roughness: 0.35, metalness: 0.4, side: THREE.BackSide, transparent: true });
  const packSalMat = skinMat.clone();
  const trays = [[0, SPLIT], [SPLIT, 1]].map(([u0, u1]) => {
    const w = PW * (u1 - u0);
    const g = new THREE.Group();
    g.userData.home = PW * ((u0 + u1) / 2 - 0.5);
    g.position.x = g.userData.home; pack.add(g);
    // la vaschetta: scatola aperta sul lato della pellicola (la faccia +z non si disegna)
    const cupGeo = new THREE.BoxGeometry(w - 0.12, PH - 0.12, DEPTH);
    cupGeo.translate(0, 0, -DEPTH / 2 - 0.004);
    g.add(new THREE.Mesh(cupGeo, [cupMat, cupMat, cupMat, cupMat, hidden, cupMat]));
    // i salamini dentro, di traverso, uno sopra l'altro
    const sal = [];
    for (let j = 0; j < 4; j++) {
      const m = new THREE.Mesh(fullGeo, packSalMat);
      m.scale.setScalar(0.27); m.rotation.z = Math.PI / 2 + (j % 2 ? 0.06 : -0.05);
      m.position.set((j % 2 ? 0.04 : -0.04), -PH / 2 + 0.42 + j * 0.62, -DEPTH / 2 - 0.02);
      g.add(m); sal.push(m);
    }
    // la pellicola con l'etichetta: piano suddiviso in altezza per potersi arrotolare
    const film = new THREE.PlaneGeometry(w, PH, 1, FS);
    const base = film.attributes.position.array.slice();
    // etichetta: un filo di emissione con la sua stessa immagine, così i colori restano quelli della foto
    const front = new THREE.MeshStandardMaterial({ roughness: 0.32, metalness: 0.04, emissive: 0xffffff, emissiveIntensity: 0.42, transparent: true });
    const back = filmBack.clone();
    const fg = new THREE.Group(); g.add(fg);
    fg.add(new THREE.Mesh(film, front)); fg.add(new THREE.Mesh(film, back));
    g.userData = { ...g.userData, film, base, front, back, fg, u0, u1, sal, peel: -1 };
    return g;
  });
  const labelReady = loadTexture('media/brand/pack-label.jpg').then((tex) => {
    if (!tex) return;
    tex.anisotropy = 8;
    trays.forEach((g) => {
      const t = tex.clone(); t.repeat.set(g.userData.u1 - g.userData.u0, 1); t.offset.set(g.userData.u0, 0); t.needsUpdate = true;
      g.userData.front.map = t; g.userData.front.emissiveMap = t; g.userData.front.needsUpdate = true;
    });
  });
  // la pellicola si arrotola dall'alto: oltre la cerniera i vertici girano su un cilindro di raggio R
  const curl = (g, prog) => {
    if (Math.abs(g.userData.peel - prog) < 1e-4) return;
    g.userData.peel = prog;
    const { film, base } = g.userData, a = film.attributes.position.array, R = 0.2;
    const yh = -PH / 2 + prog * PH * 0.92; // la cerniera sale dal bordo basso
    for (let i = 0; i < a.length; i += 3) {
      const y0 = base[i + 1];
      if (y0 >= yh) { a[i + 1] = y0; a[i + 2] = 0; continue; }
      const d = yh - y0, th = d / R;
      if (th <= Math.PI) { a[i + 1] = yh - R * Math.sin(th); a[i + 2] = R * (1 - Math.cos(th)); } else { a[i + 1] = yh + (d - Math.PI * R); a[i + 2] = 2 * R; }
    }
    film.attributes.position.needsUpdate = true; film.computeVertexNormals();
  };
  // il salamino che esce dalla vaschetta destra e si aggancia al primo fotogramma del video
  // materiale proprio: man mano che si avvicina all'aggancio prende la luce chiara del video
  skinMat.emissive = new THREE.Color(0xffe2da); skinMat.emissiveIntensity = 0; // si accende solo nel passaggio dalla foto
  const heroMat = packSalMat.clone(); heroMat.color = new THREE.Color(0.95, 0.83, 0.82); heroMat.emissive = new THREE.Color(0xffe2da);
  const heroSal = new THREE.Mesh(fullGeo, heroMat); heroSal.visible = false; scene.add(heroSal);
  const slot = trays[1].userData.sal[1];
  const plateReady = loadTexture('media/viaggio-plate.jpg').then((t) => {
    if (!t) { backMat.uniforms.uPlateMix.value = 0; return; }
    backMat.uniforms.uPlate.value = t; backMat.uniforms.uPlateAspect.value = t.image.width / t.image.height;
  });

  // fondale: gradiente radiale agganciato alla camera (profondità, colore pieno per gusto)
  const backMat = new THREE.ShaderMaterial({
    uniforms: {
      uCenter: { value: new THREE.Color('#163a86') }, uEdge: { value: new THREE.Color('#040d26') }, uAspect: { value: innerWidth / innerHeight },
      uPlate: { value: null }, uPlateMix: { value: 1 }, uPlateAspect: { value: 16 / 9 },
      uIris: { value: new THREE.Vector3(0.5, 0.5, 10) }, // centro (uv) e raggio (in altezze di schermo) dell'iride notturna; 10 = tutto pieno
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform vec3 uCenter; uniform vec3 uEdge; uniform float uAspect; uniform sampler2D uPlate; uniform float uPlateMix; uniform float uPlateAspect; uniform vec3 uIris; varying vec2 vUv;
      void main(){ vec2 p = (vUv - .5) * vec2(uAspect, 1.); float d = length(p - vec2(.08,.02));
        vec3 c = mix(uCenter, uEdge, smoothstep(.05, .95, d));
        if (uPlateMix > .001) {
          // stesso ritaglio "cover" del video, così il fondale coincide con il primo fotogramma
          vec2 sc = uAspect > uPlateAspect ? vec2(1., uPlateAspect / uAspect) : vec2(uAspect / uPlateAspect, 1.);
          vec3 pl = texture2D(uPlate, (vUv - .5) * sc + .5).rgb;
          c = mix(c, pl, uPlateMix);
        }
        float a = 1.;
        if (uIris.z < 5.) {
          float dd = length((vUv - uIris.xy) * vec2(uAspect, 1.));
          a = 1. - smoothstep(uIris.z - .09, uIris.z, dd);
          float rim = smoothstep(uIris.z - .05, uIris.z - .02, dd) * (1. - smoothstep(uIris.z - .02, uIris.z, dd));
          c = mix(c, vec3(.94, .81, .53), rim * .9);
        }
        gl_FragColor = vec4(c, a); }`,
    transparent: true, depthWrite: false, toneMapped: false,
  });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), backMat);
  back.position.z = -40; back.renderOrder = -1;
  camera.add(back);
  const fitBack = () => {
    const h = 2 * Math.tan((camera.fov * Math.PI) / 360) * 40;
    back.scale.set(h * camera.aspect * 1.05, h * 1.05, 1); backMat.uniforms.uAspect.value = camera.aspect;
  };
  fitBack(); stage.onResize(fitBack);

  // luci: chiave calda che gira con lo scroll, controluce blu, riempimento freddo, glint oro
  const hemi = new THREE.HemisphereLight(0x3a5fb0, 0x1a0e0c, 0.8); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffb068, 3.8); key.position.set(-4, 3, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0x5c8fff, 1.7); rim.position.set(4, 2, -5); scene.add(rim);
  const glint = new THREE.DirectionalLight(0xffd79a, 0.9); glint.position.set(1.5, 1.2, 2.5); scene.add(glint);

  // particelle: spezie e polvere d'oro; si dispongono su "1812", diventano peperoncino o fumo
  const P = isMobile || softGL ? 700 : 2200;
  const pg = new THREE.BufferGeometry();
  const pos = new Float32Array(P * 3), tgt = new Float32Array(P * 3), seed = new Float32Array(P);
  for (let i = 0; i < P; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 18; pos[i * 3 + 1] = (Math.random() - 0.5) * 12; pos[i * 3 + 2] = (Math.random() - 0.5) * 10 - 1;
    seed[i] = Math.random();
  }
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  pg.setAttribute('aTarget', new THREE.BufferAttribute(tgt, 3));
  pg.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const pMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 }, uMorph: { value: 0 }, uSize: { value: 26 }, uRise: { value: 0.05 }, uPix: { value: renderer.getPixelRatio() },
      uColA: { value: new THREE.Color('#f0cf86') }, uColB: { value: new THREE.Color('#2a1712') }, uAlpha: { value: 0.9 }, uSoft: { value: 0.0 },
    },
    vertexShader: `attribute vec3 aTarget; attribute float aSeed;
      uniform float uTime, uMorph, uSize, uRise, uPix; varying float vSeed;
      void main(){
        vec3 p = position;
        p.y = mod(position.y + uTime * uRise * (.4 + aSeed) + 6., 12.) - 6.;
        p.x += sin(uTime * .25 + aSeed * 40.) * .35; p.z += cos(uTime * .2 + aSeed * 23.) * .3;
        vec3 t = aTarget + vec3(sin(uTime * 1.3 + aSeed * 50.), cos(uTime * 1.1 + aSeed * 31.), 0.) * .015;
        float m = smoothstep(0., 1., clamp(uMorph * 1.35 - aSeed * .35, 0., 1.));
        vec4 mv = modelViewMatrix * vec4(mix(p, t, m), 1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * (.35 + aSeed * .9) * uPix / -mv.z;
        vSeed = aSeed;
      }`,
    fragmentShader: `uniform vec3 uColA, uColB; uniform float uAlpha, uSoft; varying float vSeed;
      void main(){
        float d = length(gl_PointCoord - .5);
        float a = mix(smoothstep(.5, .32, d), smoothstep(.5, 0., d) * .55, uSoft);
        vec3 c = vSeed > .72 ? uColB : uColA;
        gl_FragColor = vec4(c * (.75 + vSeed * .5), a * uAlpha);
        if (gl_FragColor.a < .01) discard;
      }`,
    transparent: true, depthWrite: false,
  });
  const points = new THREE.Points(pg, pMat); scene.add(points);

  const ready = (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
    // bersagli del morph: le cifre "1812" in Marcellus campionate da un canvas
    const cw = 1024, ch = 320, c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `400 300px Marcellus, Georgia, serif`; x.fillText('1812', cw / 2, ch / 2 + 10);
    const data = x.getImageData(0, 0, cw, ch).data, hits = [];
    for (let yy = 0; yy < ch; yy += 2) for (let xx = 0; xx < cw; xx += 2) if (data[(yy * cw + xx) * 4 + 3] > 140) hits.push([xx, yy]);
    const W = isMobile ? 2.7 : 9.5;
    for (let i = 0; i < P; i++) {
      const [hx, hy] = hits[(Math.random() * hits.length) | 0] || [cw / 2, ch / 2];
      // "1812" sopra il salamino, non dietro al testo
      tgt[i * 3] = (hx / cw - 0.5) * W + (isMobile ? 0 : 0.9); tgt[i * 3 + 1] = -(hy / ch - 0.5) * W * (ch / cw) + (isMobile ? 1.5 : 1.85); tgt[i * 3 + 2] = -2.2 + (Math.random() - 0.5) * 0.2;
    }
    pg.attributes.aTarget.needsUpdate = true;
    // texture fotografiche generate (se presenti): sostituiscono quelle procedurali
    return Promise.all([
      loadTexture('media/tex-skin.jpg').then((t) => { if (t) { t.wrapT = THREE.MirroredRepeatWrapping; t.repeat.set(1, 2); /* speculare: nessuna cucitura */ skinMat.map = t; skinMat.emissiveMap = t; skinMat.needsUpdate = true; packSalMat.map = t; packSalMat.needsUpdate = true; heroMat.map = t; heroMat.emissiveMap = t; heroMat.needsUpdate = true; trio.children.forEach((h) => { h.userData.mesh.material.map = t; h.userData.mesh.material.needsUpdate = true; }); } }),
      loadTexture('media/tex-section.jpg').then((t) => { if (t) { secMat.map = t; secMat.needsUpdate = true; } }),
      labelReady, plateReady,
    ]);
  });

  // ---------------------------------------------------------------- regia per frame
  const tmpQ = new THREE.Quaternion(), qA = new THREE.Quaternion(), qB = new THREE.Quaternion();
  // -90° su z: il +y locale delle fette va su +x, nello stesso verso delle loro posizioni
  const axisQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -Math.PI / 2);
  const faceQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
  const spinQ = new THREE.Quaternion();
  const zAxis = new THREE.Vector3(0, 0, 1);
  const cols = {};
  const col = (h) => cols[h] || (cols[h] = new THREE.Color(h));
  const vA = new THREE.Vector3(), vB = new THREE.Vector3();
  const camPos = new THREE.Vector3(0, 0.8, 9), camLook = new THREE.Vector3(), vC = new THREE.Vector3();
  const look = new THREE.Vector3();
  const colC = new THREE.Color(), colE = new THREE.Color();
  const pal = {
    night: [new THREE.Color('#163a86'), new THREE.Color('#040d26')],
    deep: [new THREE.Color('#0f2a66'), new THREE.Color('#030a1f')],
    classico: [new THREE.Color('#1b4596'), new THREE.Color('#05123a')],
    piccante: [new THREE.Color('#8a1c19'), new THREE.Color('#1c0406')],
    affumicato: [new THREE.Color('#6a4f37'), new THREE.Color('#120c08')],
    finale: [new THREE.Color('#2a4a8e'), new THREE.Color('#040d26')],
  };
  const mixPal = (a, b, t) => { colC.copy(a[0]).lerp(b[0], t); colE.copy(a[1]).lerp(b[1], t); };
  const keyWarm = new THREE.Color(0xffb068), keyChili = new THREE.Color(0xff6a3d), keySmoke = new THREE.Color(0xd89a5a);

  stage.onFrame((t, dt, ptr) => {
    pMat.uniforms.uTime.value = t;
    const mode = S.mode;
    const k = 1 - Math.exp(-dt * 5.5);
    let explode = 0, fan = 0, spinA = t * 0.12, rootX = 0, rootY = 0, tilt = 0;
    let camT = [0, 0.6, 9], lookT = [0, 0, 0];
    let morph = 0, pSize = 26, pRise = 0.05, pSoft = 0, colA = '#f0cf86', colB = '#3a1d14', alpha = 0.85;
    let keyAng = 0;
    root.visible = mode !== 'gusti' && mode !== 'apertura'; trio.visible = mode === 'gusti';
    pack.visible = mode === 'apertura'; heroSal.visible = false;
    let plate = 0;

    if (mode === 'apertura') {
      // 0–0.3 la vaschetta respira · 0.12–0.32 le due vaschette si separano · 0.34–0.66 la pellicola si apre ·
      // 0.6–1 un salamino esce e va a sovrapporsi a quello del primo fotogramma del video
      const pp = S.pack;
      const split = smooth(0.12, 0.32, pp), peelR = smooth(0.3, 0.5, pp), peelL = smooth(0.36, 0.56, pp);
      const rise = smooth(0.6, 0.97, pp), away = smooth(0.66, 0.95, pp), calm = 1 - smooth(0.55, 0.9, pp);
      plate = 1; alpha = 0.35 * calm; pSize = 18;
      mixPal(pal.night, pal.night, 0); // fondale di riserva se il plate del video non c'è
      const fly = smooth(0.5, 0.64, pp);
      trays.forEach((g, i) => {
        const f = i ? fly : smooth(0.56, 0.7, pp);
        g.userData.fg.position.set(0, f * PH * 1.6, f * 1.2); g.userData.fg.rotation.x = -f * 0.9;
        g.userData.front.opacity = g.userData.back.opacity = 1 - smooth(0.6, 1, f);
      });
      const shiftX = isMobile ? 0 : 0.95 * (1 - smooth(0.06, 0.3, pp));
      pack.position.set(shiftX, -away * 4.6, -away * 1.2);
      pack.rotation.set(-0.1 - 0.18 * smooth(0.3, 0.6, pp) + ptr.sy * 0.08 * calm, ptr.sx * 0.16 * calm + Math.sin(t * 0.6) * 0.04 * calm, Math.sin(t * 0.4) * 0.015 * calm);
      trays[0].position.x = trays[0].userData.home - split * 0.42; trays[0].rotation.y = split * 0.34; trays[0].rotation.z = split * 0.03;
      trays[1].position.x = trays[1].userData.home + split * 0.42; trays[1].rotation.y = -split * 0.34; trays[1].rotation.z = -split * 0.03;
      curl(trays[0], peelL); curl(trays[1], peelR);
      // camera ferma e frontale: alla fine la posa del salamino deve coincidere con il video
      const camZ = isMobile ? 12 : 8.5;
      camPos.set(ptr.sx * 0.35 * calm, ptr.sy * 0.22 * calm, camZ); camLook.set(0, 0, 0);
      camera.position.copy(camPos); camera.lookAt(camLook);
      slot.visible = rise < 0.002;
      if (rise >= 0.002) {
        heroSal.visible = true;
        pack.updateMatrixWorld(true);
        slot.getWorldPosition(vA); slot.getWorldQuaternion(qA);
        const s0 = 0.27 * PS;
        // posa finale: dal centro e dalla lunghezza del salamino nel fotogramma 1920×1080 con ritaglio "cover"
        const vw = innerWidth, vh = innerHeight, sc = Math.max(vw / 1920, vh / 1080);
        const px = vw / 2 + (HANDOFF.cx - 960) * sc, py = vh / 2 + (HANDOFF.cy - 540) * sc, lpx = HANDOFF.len * sc;
        const tanH = Math.tan((camera.fov * Math.PI) / 360), D = 5;
        const s1 = (lpx / vh) * 2 * D * tanH / L;
        vB.set((px / vw * 2 - 1) * D * tanH * camera.aspect, (1 - py / vh * 2) * D * tanH, camZ - D);
        // un arco: il salamino sale, si gira verso la camera e plana nella posa del video
        const e = rise * rise * (3 - 2 * rise);
        heroSal.position.lerpVectors(vA, vB, e); heroSal.position.y += Math.sin(e * Math.PI) * 0.9;
        qB.setFromEuler(new THREE.Euler(0, 0, Math.PI / 2 - (HANDOFF.ang * Math.PI) / 180));
        tmpQ.setFromAxisAngle(look.set(1, 0, 0), Math.sin(e * Math.PI) * 1.2); qB.premultiply(tmpQ);
        heroSal.quaternion.slerpQuaternions(qA, qB, e);
        heroSal.scale.setScalar(lerp(s0, s1, e));
        heroMat.emissiveIntensity = 0.12 + 0.62 * e;
      }
      keyAng = 2.2;
    } else if (mode === 'handoff') {
      // dal piatto della foto ufficiale: il salamino si stacca, cresce e va nella posa della scena 1812; l'iride notturna si apre
      // attorno a lui e la camera passa da frontale (come nell'apertura) alla camera della scena 1812
      const hp = S.hand;
      const move = smooth(0.12, 0.95, hp), cam = smooth(0.18, 1, hp), pop = smooth(0, 0.07, hp);
      const camZ = isMobile ? 12 : 8.5, sRad = isMobile ? 13 : 9, sAng = -0.75;
      // punto di partenza: il piano z=0 visto dalla camera frontale, nel pixel del piatto
      const sc = Math.max(innerWidth / 1920, innerHeight / 1080);
      const px = innerWidth / 2 + (PLATE_SAL.cx - 960) * sc, py = innerHeight / 2 + (PLATE_SAL.cy - 540) * sc;
      camera.position.set(0, 0, camZ); camera.lookAt(0, 0, 0); camera.updateMatrixWorld(true);
      vA.set(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2, 0.5).unproject(camera);
      vB.copy(vA).sub(camera.position).normalize();
      vA.copy(camera.position).addScaledVector(vB, -camera.position.z / vB.z);
      const tanH = Math.tan((camera.fov * Math.PI) / 360);
      const s0 = ((PLATE_SAL.len * sc) / innerHeight) * 2 * camZ * tanH / L;
      const P1x = isMobile ? 0 : 1.6, P1y = isMobile ? 0.9 : 0.2;
      root.position.set(lerp(vA.x, P1x, move), lerp(vA.y, P1y, move) + Math.sin(move * Math.PI) * (isMobile ? 0.6 : 0.9), 0);
      root.scale.setScalar(lerp(s0 * lerp(0.9, 1, pop), MS, move));
      root.rotation.z = lerp(-(PLATE_SAL.ang * Math.PI) / 180, 0, move);
      spinA = move * t * 0.08;
      camPos.set(lerp(0, Math.sin(sAng) * sRad, cam), lerp(0, 1.8, cam), lerp(camZ, Math.cos(sAng) * sRad, cam)); camLook.set(0, 0, 0);
      camera.position.copy(camPos); camera.lookAt(camLook); camera.updateMatrixWorld(true);
      vC.copy(root.position).project(camera);
      backMat.uniforms.uIris.value.set(vC.x * 0.5 + 0.5, vC.y * 0.5 + 0.5, lerp(0.0, 1.75, smooth(0.1, 0.92, hp)));
      skinMat.emissiveIntensity = lerp(0.7, 0, smooth(0.15, 0.85, hp));
      alpha = 0.85 * smooth(0.3, 0.9, hp);
      keyAng = lerp(2.2, 0, move);
      mixPal(pal.night, pal.night, 0);
    } else if (mode === 'storia') {
      const p = S.storia;
      const ang = lerp(-0.75, 0.55, p);
      const rad = isMobile ? 13 : 9;
      camT = [Math.sin(ang) * rad, lerp(1.8, 0.4, p), Math.cos(ang) * rad];
      rootX = isMobile ? 0 : lerp(1.6, 1.1, p); rootY = isMobile ? 0.9 : 0.2;
      spinA = p * Math.PI * 1.4 + t * 0.08;
      morph = smooth(0.3, 0.52, p) * (1 - smooth(0.74, 0.92, p));
      pSize = lerp(26, 40, morph); alpha = lerp(0.85, 1, morph);
      keyAng = p * 2.2;
      mixPal(pal.night, pal.night, 0);
    } else if (mode === 'taglio') {
      const p = S.taglio;
      explode = smooth(0.05, 0.28, p); fan = smooth(0.28, 0.66, p);
      camT = [0, lerp(0.5, 0.1, p), lerp(isMobile ? 12.5 : 8.6, isMobile ? 13.5 : 9.6, p)];
      rootY = isMobile ? -0.4 : -0.25; spinA = t * 0.1 + p * 1.2;
      keyAng = 2.2 + p * 1.4; pSize = 20;
      mixPal(pal.night, pal.deep, smooth(0.6, 1, p));
    } else if (mode === 'gusti') {
      const p = S.gusti; // già con le soste per gusto
      const f = p * 2; // 0..2 tra i tre gusti
      camT = [lerp(trioX[0], trioX[2], p) * MS, 0.5, isMobile ? 12 : 7.4]; lookT = [camT[0], 0, 0];
      const a = Math.min(1, f), b = Math.max(0, f - 1);
      if (f <= 1) mixPal(pal.classico, pal.piccante, smooth(0.35, 0.65, a)); else mixPal(pal.piccante, pal.affumicato, smooth(0.35, 0.65, b));
      const chili = smooth(0.35, 0.65, a) * (1 - smooth(0.35, 0.65, b)), smoke = smooth(0.35, 0.65, b);
      colA = chili > 0.5 ? '#ff5a2a' : smoke > 0.5 ? '#b9ada0' : '#f0cf86';
      colB = chili > 0.5 ? '#ffb347' : smoke > 0.5 ? '#6f655c' : '#3a1d14';
      pSize = lerp(lerp(26, 34, chili), 150, smoke); pRise = lerp(0.05, 0.45, smoke); pSoft = smoke; alpha = lerp(0.85, 0.22, smoke);
      key.color.copy(keyWarm).lerp(keyChili, chili).lerp(keySmoke, smoke);
      trio.children.forEach((h, i) => { const m = h.userData.mesh; m.rotation.x = t * 0.25 + i; h.position.y = (isMobile ? 0.9 : 0.42) + Math.sin(t * 0.8 + i) * 0.06; });
      keyAng = 1 + p * 2;
    } else if (mode === 'finale') {
      const p = S.finale;
      camT = [0, 0.3, isMobile ? 13 : 9.4]; rootY = isMobile ? 2.1 : 1.35; tilt = 0.35; spinA = t * 0.35;
      keyAng = 2.3 + Math.sin(t * 0.3) * 0.5; mixPal(pal.finale, pal.finale, 0);
      morph = 0; alpha = 0.7 * p + 0.2;
    }
    if (mode !== 'gusti') key.color.copy(keyWarm);
    backMat.uniforms.uCenter.value.lerp(colC, k); backMat.uniforms.uEdge.value.lerp(colE, k);
    if (backMat.uniforms.uPlate.value) backMat.uniforms.uPlateMix.value = plate; // netto: niente sfumature lente sul fondale
    pMat.uniforms.uMorph.value += (morph - pMat.uniforms.uMorph.value) * k;
    pMat.uniforms.uSize.value += (pSize - pMat.uniforms.uSize.value) * k;
    pMat.uniforms.uRise.value += (pRise - pMat.uniforms.uRise.value) * k;
    pMat.uniforms.uSoft.value += (pSoft - pMat.uniforms.uSoft.value) * k;
    pMat.uniforms.uAlpha.value += (alpha - pMat.uniforms.uAlpha.value) * k;
    pMat.uniforms.uColA.value.lerp(col(colA), k);
    pMat.uniforms.uColB.value.lerp(col(colB), k);

    // fette: intero → aperto lungo l'asse → spirale rivolta alla camera
    if (mode !== 'handoff') {
      root.position.x += (rootX - root.position.x) * k; root.position.y += (rootY - root.position.y) * k;
      root.position.z += (0 - root.position.z) * k; root.rotation.z += (0 - root.rotation.z) * k;
      root.scale.setScalar(MS); skinMat.emissiveIntensity = 0;
      backMat.uniforms.uIris.value.z = 10;
    }
    root.rotation.x = tilt * Math.sin(t * 0.4);
    spinQ.setFromAxisAngle(vA.set(0, 1, 0), spinA);
    slices.forEach((g) => {
      const { c, i, seed: sd } = g.userData;
      const fi = clamp01(fan * 1.45 - (i / N) * 0.45);
      const e = fi * fi * (3 - 2 * fi);
      // posizione A: lungo l'asse orizzontale, con le fette che si distanziano
      vA.set(c * (1 + explode * 0.75), Math.sin(i * 1.7) * explode * 0.12, Math.cos(i * 2.3) * explode * 0.1);
      qA.copy(axisQ).multiply(spinQ);
      // posizione B: spirale di fette affacciate alla camera
      const th = i * 0.64 + t * 0.15 + fan * 1.2, rr = (isMobile ? 0.45 : 0.6) + i * (isMobile ? 0.12 : 0.17);
      vB.set(Math.cos(th) * rr, Math.sin(th) * rr * 0.82, -i * 0.06);
      qB.copy(faceQ); tmpQ.setFromAxisAngle(zAxis, th * 0.3 + sd); qB.premultiply(tmpQ);
      tmpQ.setFromAxisAngle(look.set(1, 0, 0), Math.sin(t * 0.7 + sd * 6) * 0.18 * e); qB.premultiply(tmpQ);
      g.position.lerpVectors(vA, vB, e);
      g.quaternion.slerpQuaternions(qA, qB, e);
    });

    // luce chiave che orbita, glint che segue il puntatore
    key.position.set(Math.cos(keyAng) * 6, 3 + Math.sin(keyAng * 0.7), Math.sin(keyAng) * 6 + 2);
    glint.position.set(1.4 + ptr.sx * 2.2, 1 + ptr.sy * 1.6, 2.6);

    // camera con inerzia + parallax del puntatore
    if (mode !== 'apertura' && mode !== 'handoff') {
      camPos.lerp(vA.set(camT[0] + ptr.sx * 0.45, camT[1] + ptr.sy * 0.3, camT[2]), k);
      camLook.lerp(vB.set(...lookT), k);
      camera.position.copy(camPos); camera.lookAt(camLook);
    }
  });

  return { ready, renderer };
}

/* ------------------------------------------------------------------ attivazione canvas */
function setupScene3DTriggers() {
  if (!stage) return;
  const canvas = $('#gl');
  const visible = glVisible;
  const apply = applyGL = () => {
    const on = visible.size > 0;
    stage.setActive(on);
    canvas.style.visibility = on ? 'visible' : 'hidden';
  };
  $$('.scene3d').forEach((sec) => {
    // le sezioni pinnate stanno dentro un .pin-spacer: è lui che occupa tutto lo scroll del pin
    const trg = sec.parentElement.classList.contains('pin-spacer') ? sec.parentElement : sec;
    // il canvas si renderizza solo se una scena 3D è a schermo
    ScrollTrigger.create({ trigger: trg, start: 'top bottom', end: 'bottom top', onToggle: (s) => { s.isActive ? visible.add(sec.id) : visible.delete(sec.id); apply(); } });
    // la scena "corrente" (al centro dello schermo) decide la regia
    ScrollTrigger.create({ trigger: trg, start: 'top 60%', end: 'bottom 40%', onToggle: (s) => { if (s.isActive) S.mode = sec.id; } });
  });
  apply();
}

/* ------------------------------------------------------------------ 1. il viaggio */
// Una sola sezione lunga con uno stage fisso. Avanzamento p (0–1):
// 0–0.26 vaschetta 3D · 0.26–0.29 il video entra sopra il salamino 3D · 0.29–0.82 tre clip in fila (piano sequenza)
// · 0.82–0.88 la foto ufficiale prende il posto dell'ultimo fotogramma · 0.88–1 il salamino si stacca dal piatto,
// diventa 3D e il mondo si fa notte con un'iride (passaggio verso il capitolo 1812).
function setupViaggio() {
  const sec = $('#viaggio');
  const vids = $('.viaggio__videos', sec), shade = $('.viaggio__shade', sec);
  const clips = $$('video', vids);
  const foto = $('.viaggio__foto', sec);
  const caps = $$('.viaggio__cap', sec).map((el) => ({ el, r: el.dataset.r.split(',').map(Number) }));
  const intro = $('.viaggio__intro', sec);
  // la foto ufficiale si appoggia sull'ultimo fotogramma: stesso riquadro 1920×1080 del video in "cover",
  // poi la trasformazione misurata (errore medio ~1,5 px) che la porta sopra la scena generata
  const fotoBox = $('.viaggio__fotobox', sec);
  const fitFoto = () => {
    const vw = innerWidth, vh = innerHeight, sc = Math.max(vw / 1920, vh / 1080);
    fotoBox.style.transform = `translate(${(vw - 1920 * sc) / 2}px, ${(vh - 1080 * sc) / 2}px) scale(${sc})`;
  };
  fitFoto(); addEventListener('resize', fitFoto);
  const st = { p: 0, vis: true, cur: 0, target: 0, idx: 0 };
  clips.forEach((v) => { if (!reducedMotion) v.src = (isMobile && v.dataset.srcMobile) ? v.dataset.srcMobile : v.dataset.src; v.pause(); });

  const update = () => {
    const p = st.p;
    S.pack = clamp01(p / VG.gl);
    S.hand = clamp01((p - VG.hand) / (1 - VG.hand));
    const packOn = p < VG.fade + 0.004, handOn = p >= VG.hand - 0.02;
    setGL('viaggio', st.vis && (packOn || handOn));
    if (st.vis) { if (packOn) S.mode = 'apertura'; else if (handOn) S.mode = 'handoff'; }
    const done = S.hand >= 0.999;
    // durante l'iride il canvas 3D sta sopra la foto; a iride completa i livelli del viaggio si spengono
    document.documentElement.classList.toggle('gl-over', st.vis && handOn && S.hand > 0 && !done);
    vids.classList.toggle('is-gone', done); shade.classList.toggle('is-gone', done);
    // quale clip è attiva e a che punto
    let idx = 0, local = 0;
    for (let i = VG.clips.length - 1; i >= 0; i--) {
      if (p >= VG.clips[i][0]) { idx = i; local = (p - VG.clips[i][0]) / (VG.clips[i][1] - VG.clips[i][0]); break; }
    }
    st.idx = idx; st.target = clamp01(local);
    // le clip stanno impilate: una che non ha ancora un fotogramma lascia vedere la precedente, mai il blu del fondo
    const inV = smooth(VG.gl, VG.fade, p);
    clips.forEach((v, i) => { v.style.opacity = i === 0 ? inV : (i <= idx ? 1 : 0); });
    foto.style.opacity = smooth(VG.foto, VG.foto + 0.04, p);
    intro.style.opacity = 1 - smooth(0.02, 0.08, p);
    intro.style.transform = `translateY(${-smooth(0.02, 0.08, p) * 30}px)`;
    caps.forEach(({ el, r: [a, b] }) => {
      const o = smooth(a, a + 0.02, p) * (1 - smooth(b - 0.02, b, p));
      el.style.opacity = o; el.style.transform = `translateY(${(1 - o) * 24}px)`;
    });
  };
  ScrollTrigger.create({ trigger: sec, start: 'top top', end: 'bottom bottom', onUpdate: (s) => { st.p = s.progress; update(); } });
  ScrollTrigger.create({ trigger: sec, start: 'top bottom', end: 'bottom top', onToggle: (s) => { st.vis = s.isActive; update(); } });
  update();

  if (reducedMotion) return;
  // un solo video in seek alla volta, al massimo un seek per frame e mai mentre sta già cercando
  let lastIdx = 0;
  gsap.ticker.add(() => {
    clips.forEach((v, i) => {
      const on = st.vis && i === st.idx && st.p >= VG.clips[i][0] - 0.03;
      v.dataset.busy = on ? '1' : '0';
      if (st.vis && st.p >= VG.clips[i][0] - 0.03) v.dataset.used = '1';
    });
    if (st.idx !== lastIdx) {
      // al cambio di clip la precedente resta sull'ultimo fotogramma e la successiva sul primo: la catena è continua
      st.cur = st.target;
      clips.forEach((v, j) => {
        if (j === st.idx || !v.duration || v.seeking || v.readyState < 2) return;
        const t = j < st.idx ? v.duration - 0.06 : 0;
        if (Math.abs(v.currentTime - t) > 0.05) v.currentTime = t;
      });
      lastIdx = st.idx;
    }
    if (!st.vis || st.p < VG.gl) return;
    const v = clips[st.idx];
    if (!v || !v.duration || v.seeking || v.readyState < 2) return;
    st.cur += (st.target - st.cur) * 0.4;
    if (Math.abs(st.cur - st.target) < 0.002) st.cur = st.target;
    const t = st.cur * (v.duration - 0.06);
    if (Math.abs(v.currentTime - t) > 1 / 40) v.currentTime = t;
  });
}

// Scarica in background i video di scrub e li passa da memoria (blob): uno scrub da rete avrebbe seek lenti o fotogrammi
// mancanti su una connessione normale. Si sostituisce la sorgente solo prima che il video venga usato.
async function warmVideos() {
  if (reducedMotion || (navigator.connection && navigator.connection.saveData)) return;
  const list = [...$$('#viaggio video').slice(1), ...$$('video[data-scrub]')];
  for (const v of list) {
    try {
      if (v.dataset.used === '1') continue;
      const url = v.currentSrc || v.src;
      if (!url || url.startsWith('blob:')) continue;
      const r = await fetch(url);
      if (!r.ok) continue;
      const obj = URL.createObjectURL(await r.blob());
      await new Promise((res) => {
        let tries = 0;
        const swap = () => {
          if (v.dataset.used === '1' || v.dataset.busy === '1' || v.seeking) { if (++tries < 20 && v.dataset.used !== '1') return setTimeout(swap, 400); return res(); }
          v.addEventListener('loadeddata', () => res(), { once: true });
          v.src = obj; v.load();
        };
        swap();
      });
    } catch (e) { /* resta lo streaming normale */ }
  }
}

function intro() {
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.from('.viaggio__intro .kicker__line', { scaleX: 0, duration: 1.2 }, 0.1)
    .from('.viaggio__intro .kicker', { opacity: 0, y: 20, duration: 1 }, 0.2)
    .from('.viaggio__title', { opacity: 0, yPercent: 30, duration: 1.3 }, 0.3)
    .from('.viaggio__hint', { opacity: 0, y: 16, duration: 1 }, 0.8);
  if (firstClip && !reducedMotion) firstClip.currentTime = 0.001;
}

/* ------------------------------------------------------------------ 2. storia */
function setupStoria() {
  const sec = $('#storia');
  const words = splitText($('#storia-t'), 'words');
  const digits = $$('.year span', sec);
  gsap.set(words, { yPercent: 110 });
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: sec, pin: true, start: 'top top', end: '+=260%', scrub: true, onUpdate: (s) => { S.storia = s.progress; } },
  });
  // le cifre "1812" (contorno) entrano a velocità diverse, poi si sciolgono nelle spezie che le ricompongono
  tl.fromTo(digits, { yPercent: (i) => 60 + i * 25, opacity: 0 }, { yPercent: 0, opacity: 1, stagger: 0.03, duration: 0.25 }, 0)
    .to(digits, { x: (i) => (i - 1.5) * innerWidth * 0.12, yPercent: (i) => (i % 2 ? -30 : 30), opacity: 0, duration: 0.18, stagger: 0.02 }, 0.3)
    .to(words, { yPercent: 0, stagger: 0.012, duration: 0.18, ease: 'power2.out' }, 0.12)
    .from('.storia__copy .body', { opacity: 0, y: 30, duration: 0.15 }, 0.25)
    .from('.storia__tag span', { opacity: 0, x: 30, stagger: 0.1, duration: 0.15 }, 0.45)
    .from('.storia__tag b', { scaleY: 0, duration: 0.2 }, 0.5)
    .to('.storia__copy', { opacity: 0, y: -40, duration: 0.12 }, 0.88);
}

/* ------------------------------------------------------------------ 3. taglio */
function setupTaglio() {
  const sec = $('#taglio');
  const steps = $$('.steps li', sec);
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: sec, pin: true, start: 'top top', end: '+=240%', scrub: true,
      onUpdate: (s) => {
        S.taglio = s.progress;
        const idx = s.progress < 0.25 ? 0 : s.progress < 0.5 ? 1 : 2;
        steps.forEach((li, i) => li.classList.toggle('is-on', i === idx));
      },
    },
  });
  // il video della fetta scivola sopra questa scena negli ultimi 70 vh (vedi .cover--video): qui non serve nessuna tendina
  tl.from('.taglio .kin', { yPercent: 70, opacity: 0, rotate: 4, stagger: 0.05, duration: 0.15, ease: 'power3.out' }, 0)
    .from('.taglio__copy .body', { opacity: 0, y: 24, duration: 0.12 }, 0.08)
    .from(steps, { opacity: 0, x: 30, stagger: 0.04, duration: 0.1 }, 0.08)
    .to('.taglio__copy', { y: -30, opacity: 0.0, duration: 0.1 }, 0.62);
}

/* ------------------------------------------------------------------ 4. dentro la fetta */
// Il video entra come un'iride che si apre sopra la scena 3D del taglio (mentre scivola in vista) e si richiude alla fine
// sulla scena dei gusti, che sta già sotto (.cover--under): in nessun momento resta una schermata piatta.
function setupDentro() {
  const sec = $('#dentro');
  const media = $('.dentro__media', sec);
  scrubIn($('video', sec), sec, { from: 0.0, to: 0.92 });
  const nums = $$('.nutri b', sec);
  const vals = nums.map((n) => ({ el: n, to: parseFloat(n.dataset.count), dec: +(n.dataset.dec || 0), v: 0 }));
  gsap.fromTo(media, { clipPath: 'ellipse(0% 0% at 50% 50%)' }, {
    clipPath: 'ellipse(75% 75% at 50% 50%)', ease: 'power2.out',
    scrollTrigger: { trigger: sec, start: 'top 95%', end: 'top 15%', scrub: true },
  });
  gsap.from($$('.dentro__copy .eyebrow, .dentro__copy .h2, .ingr li, .fine', sec), {
    opacity: 0, y: 30, stagger: 0.05, duration: 0.9, ease: 'power3.out',
    scrollTrigger: { trigger: sec, start: 'top 60%', toggleActions: 'play none none reverse' },
  });
  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: sec, start: 'top top', end: 'bottom bottom', scrub: true } });
  tl.from('.nutri', { opacity: 0, y: 40, duration: 0.08 }, 0.12)
    .to(vals, {
      v: (i) => vals[i].to, duration: 0.2, ease: 'power2.out',
      onUpdate: () => vals.forEach((o) => { o.el.textContent = o.v.toFixed(o.dec).replace('.', ','); }),
    }, 0.16)
    .to('.dentro__copy, .nutri', { opacity: 0, duration: 0.06 }, 0.8)
    .fromTo(media, { clipPath: 'ellipse(75% 75% at 50% 50%)' }, { clipPath: 'ellipse(0% 0% at 50% 50%)', duration: 0.16, ease: 'power2.in', immediateRender: false }, 0.84);
}

/* ------------------------------------------------------------------ 5. gusti */
function setupGusti() {
  const sec = $('#gusti');
  // ogni gusto si ferma centrato per un tratto di scroll, poi scorre al successivo
  const stops = [[0, 0.1, 0], [0.34, 0.5, 0.5], [0.72, 1, 1]];
  const railP = (p) => {
    for (let k = 0; k < stops.length; k++) {
      const [a, b, v] = stops[k];
      if (p <= b) {
        if (p >= a || k === 0) return v;
        const [, pb, pv] = stops[k - 1];
        const t = (p - pb) / (a - pb);
        return pv + (v - pv) * (t * t * (3 - 2 * t));
      }
    }
    return 1;
  };
  const rail = $('.gusti__rail', sec);
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: sec, pin: true, start: 'top top', end: '+=380%', scrub: true,
      onUpdate: (s) => { S.gusti = railP(s.progress); gsap.set(rail, { xPercent: -66.6667 * S.gusti }); },
    },
  });
  tl.to('.marquee__track', { xPercent: -50, duration: 1 }, 0);
  $$('.gusto__t', sec).forEach((t, i) => tl.from(t, { yPercent: 40, opacity: 0, duration: 0.1, ease: 'power2.out' }, [0, 0.28, 0.66][i]));
}

/* ------------------------------------------------------------------ frigo */
function setupFrigo() {
  const sec = $('#frigo');
  const num = $('.frigo__num', sec);
  const o = { v: 0 };
  gsap.fromTo($('.pin', sec), { clipPath: 'inset(100% 0% 0% 0%)' }, {
    clipPath: 'inset(0% 0% 0% 0%)', ease: 'none',
    scrollTrigger: { trigger: sec, start: 'top bottom', end: 'top top', scrub: true },
  });
  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: sec, pin: true, start: 'top top', end: '+=140%', scrub: true } });
  tl.to(o, { v: 22, duration: 0.6, ease: 'power1.out', onUpdate: () => { num.textContent = Math.round(o.v); } }, 0)
    .to('.frigo__bar i', { scaleX: 1, duration: 0.6, ease: 'power1.out' }, 0)
    ;
  // il testo compare mentre la tendina dorata sale, non dopo: nessun tratto con il solo numero
  gsap.from('.frigo__copy > *', { opacity: 0, y: 40, stagger: 0.08, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: sec, start: 'top 60%', toggleActions: 'play none none reverse' } });
}

/* ------------------------------------------------------------------ finale */
function setupFinale() {
  const sec = $('#finale');
  ScrollTrigger.create({ trigger: sec, start: 'top bottom', end: 'bottom bottom', onUpdate: (s) => { S.finale = s.progress; } });
  const tl = gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top 70%' } });
  tl.from('.finale__logo', { opacity: 0, y: 30, scale: 0.9, duration: 1, ease: 'expo.out' })
    .from('.finale__title > *', { yPercent: 80, opacity: 0, stagger: 0.1, duration: 1.1, ease: 'expo.out' }, 0.1)
    .from('.finale__body, .finale__ctas, .finale__addr', { opacity: 0, y: 24, stagger: 0.1, duration: 0.9, ease: 'power3.out' }, 0.4);
}

/* ------------------------------------------------------------------ microinterazioni */
function setupMicro() {
  customCursor();
  if (!finePointer || reducedMotion) return;
  // pulsanti magnetici
  $$('[data-magnetic]').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * 0.3); yTo((e.clientY - r.top - r.height / 2) * 0.4);
    });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
  // card con tilt 3D (su touch restano statiche)
  $$('[data-tilt]').forEach((el) => {
    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.6, ease: 'power3' });
    const ry = gsap.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 16); rx(-((e.clientY - r.top) / r.height - 0.5) * 16);
    });
    el.addEventListener('pointerleave', () => { rx(0); ry(0); });
  });
  // parallax del puntatore sui piani della hero (video, polvere d'oro, titolo)
  const layers = $$('[data-depth]');
  const tos = layers.map((el) => ({ d: +el.dataset.depth, x: gsap.quickTo(el, 'x', { duration: 1.2, ease: 'power3' }), y: gsap.quickTo(el, 'y', { duration: 1.2, ease: 'power3' }) }));
  window.addEventListener('pointermove', (e) => {
    const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
    tos.forEach((o) => { o.x(nx * (o.d + 0.5) * -22); o.y(ny * (o.d + 0.5) * -14); });
  }, { passive: true });
}

if (lenis) window.__lenis = lenis;
