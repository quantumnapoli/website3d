// MAYPAD32 — regia. Gli strati liquidi vengono dal template Molten Ink (molten.js);
// la console 3D (console3d.js) vive in due posti del DOM: il "gadget" dell'hero e il riquadro della sezione Viste.
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, autoReveal, scrubVideo, mediaReady,
  webglAvailable, noWebGLFallback, customCursor, isMobile, reducedMotion,
} from './_shared/engine/core.js';
import { initMolten, T, span, easeOut3, clamp01 } from './molten.js';
import { buildConsole, W } from './console3d.js';

const lenis = smoothScroll();
customCursor();
autoReveal();

// ---------------- showreel: video scrubbato (o la foto ufficiale della scheda se il video manca) ----------------
const reel = document.querySelector('.mit-reel');
const reelVideo = document.querySelector('.mit-reel-video');
let reelReady = mediaReady(reelVideo);
reelVideo.addEventListener('error', () => reel.classList.add('is-still'), { once: true });
fetch('media/reel.mp4', { method: 'HEAD' }).then((r) => { if (!r.ok) reel.classList.add('is-still'); }).catch(() => reel.classList.add('is-still'));
if (!reducedMotion) scrubVideo(reelVideo, '.mit-reel', { start: 'top bottom', end: 'bottom bottom' });

// ---------------- strati liquidi ----------------
const molten = initMolten();
// l'orologio dell'intro parte quando font e media critici sono pronti (al massimo 4 s)
Promise.race([
  Promise.allSettled([document.fonts ? document.fonts.ready : null, reelReady]),
  new Promise((r) => setTimeout(r, 4000)),
]).then(() => { molten.begin(); document.documentElement.classList.add('is-ready'); ScrollTrigger.refresh(); });

// durante il loader lo scroll resta fermo
if (lenis && !reducedMotion) {
  lenis.stop();
  molten.started.then(() => setTimeout(() => lenis.start(), (T.loaderOut[1] - 0.3) * 1000));
}

// ---------------- sezione Viste: passi, contatore, barra ----------------
const views = document.querySelector('.views');
const steps = Array.from(views.querySelectorAll('.views-steps li'));
const countEl = views.querySelector('.views-count b');
const bar = views.querySelector('.views-bar i');
const vs = { p: 0 };
let step = -1;
const setStep = (i) => {
  if (i === step) return;
  step = i;
  views.dataset.step = String(i);
  steps.forEach((li, j) => li.classList.toggle('is-on', j === i));
  countEl.textContent = String(i + 1).padStart(2, '0');
};
setStep(0);
ScrollTrigger.create({
  trigger: views, start: 'top top', end: 'bottom bottom', scrub: reducedMotion ? true : 0.6,
  onUpdate: (self) => { vs.p = self.progress; },
});
gsap.to(bar, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: views, start: 'top top', end: 'bottom bottom', scrub: true } });

// pose della console nelle cinque viste della tavola: fronte, lato sinistro, retro, alto, dentro (raggi X)
const POSES = [
  { rx: 0, ry: 0, rz: 0, xray: 0, rim: 0xff3df2 },
  { rx: 0, ry: Math.PI / 2, rz: 0, xray: 0, rim: 0x23d3ff },
  { rx: 0, ry: Math.PI, rz: 0, xray: 0, rim: 0x6a00ff },
  { rx: Math.PI / 2, ry: Math.PI * 2, rz: 0, xray: 0, rim: 0xf5b700 },
  { rx: -0.42, ry: Math.PI * 2 - 0.55, rz: 0.06, xray: 1, rim: 0xff3df2 },
];
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const tmpA = new THREE.Color();
const tmpB = new THREE.Color();
function poseAt(p, out) {
  const seg = Math.min(POSES.length - 1 - 1e-6, clamp01(p) * (POSES.length - 1) * 1.12);
  const i = Math.floor(seg);
  const k = smooth(0.3, 0.85, seg - i);
  const a = POSES[i], b = POSES[i + 1];
  out.rx = a.rx + (b.rx - a.rx) * k;
  out.ry = a.ry + (b.ry - a.ry) * k;
  out.rz = a.rz + (b.rz - a.rz) * k;
  out.xray = a.xray + (b.xray - a.xray) * k;
  out.rim = tmpA.set(a.rim).lerp(tmpB.set(b.rim), k);
  out.step = k > 0.5 ? i + 1 : i;
  return out;
}

// ---------------- scena 3D ----------------
function buildScene() {
  const stage = createStage({ fov: 30, cameraPosition: [0, 0, 30], exposure: 1.05 });
  const { scene, camera, renderer } = stage;
  const canvas = renderer.domElement;
  const CAM_Z = 30;

  scene.add(new THREE.HemisphereLight(0xf4f6ff, 0x1a2a6a, 1.15));
  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(-8, 12, 16);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xff3df2, 2.6);
  rim.position.set(10, 6, -12);
  scene.add(rim);
  const fill = new THREE.DirectionalLight(0x8fb2ff, 0.9);
  fill.position.set(12, -6, 10);
  scene.add(fill);
  const glow = new THREE.PointLight(0xb46bff, 6, 18, 2);   // luce dello schermo acceso
  scene.add(glow);

  const holder = new THREE.Group();     // segue il segnaposto nel DOM
  const spin = new THREE.Group();       // rotazioni della console
  holder.add(spin);
  scene.add(holder);
  const cons = buildConsole({ mobile: isMobile });
  spin.add(cons.group);
  holder.add(cons.shadow);
  cons.shadow.rotation.x = -Math.PI / 2 + 0.35;
  cons.shadow.position.set(0, -4.6, -1.5);

  // pixel: particelle quadrate nei colori della scheda (PointsMaterial senza texture disegna quadrati)
  const N = isMobile ? 160 : 460;
  const pos = new Float32Array(N * 3);
  const col = new Float32Array(N * 3);
  const seed = new Float32Array(N);
  const pal = [0xff3df2, 0x23d3ff, 0xf5b700, 0xe8321e, 0x6a00ff, 0xe4e4e4].map((c) => new THREE.Color(c));
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 34;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 18;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 14 - 2;
    const c = pal[i % pal.length];
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    seed[i] = Math.random();
  }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  pg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pm = new THREE.PointsMaterial({ size: 0.16, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: true, toneMapped: false });
  const pixels = new THREE.Points(pg, pm);
  holder.add(pixels);
  const base = pos.slice();

  // conversione px → mondo sul piano z = 0 della camera di riferimento
  const wpp = () => (2 * CAM_Z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / window.innerHeight;
  const gadgetEl = document.querySelector('.mit-gadget');
  const boxEl = document.querySelector('.views-box');
  const hero = document.querySelector('.mit-hero');
  const pose = {};
  let mode = '';
  const orbit = new THREE.Euler();
  const camQ = new THREE.Quaternion();
  const camV = new THREE.Vector3();

  const place = (rect, k) => {
    const f = wpp();
    const cx = rect.left + rect.width / 2 - window.innerWidth / 2;
    const cy = rect.top + rect.height / 2 - window.innerHeight / 2;
    holder.position.set(cx * f, -cy * f, 0);
    const s = (rect.width * f) / W * k;
    holder.scale.setScalar(s);
    return s;
  };

  stage.onFrame((t, dt, ptr) => {
    const vh = window.innerHeight;
    const t2 = molten.clock();
    const hr = hero.getBoundingClientRect();
    const vr = views.getBoundingClientRect();
    const inHero = hr.bottom > 0 && t2 >= T.gadgetIn[0];
    const inViews = vr.top < vh && vr.bottom > 0;
    const next = inHero ? 'hero' : inViews ? 'views' : '';
    if (next !== mode) {
      mode = next;
      canvas.style.visibility = mode ? 'visible' : 'hidden';
      stage.setActive(!!mode);
    }
    if (!mode) return;

    const still = reducedMotion;
    if (mode === 'hero') {
      // ingresso: la console sale e si gira verso di noi; poi fluttua e segue il puntatore
      const k = still ? 1 : easeOut3(span(t2, T.gadgetIn));
      const r = gadgetEl.getBoundingClientRect();
      place(r, 0.86 + 0.14 * k);
      holder.position.y -= (1 - k) * 1.2 + (still ? 0 : Math.sin(t * 1.3) * 0.12);
      spin.rotation.set(
        -0.42 + (1 - k) * 0.6 + ptr.sy * 0.12,
        0.38 - (1 - k) * 0.9 + ptr.sx * 0.22 + (still ? 0 : Math.sin(t * 0.7) * 0.05),
        0.07 + (still ? 0 : Math.sin(t * 0.6) * 0.025),
      );
      cons.setXray(0);
      cons.shadow.material.opacity = 0.9 * k;
      cons.shadow.visible = true;
      pm.opacity = 0;
      rim.color.set(0xff3df2);
      camera.position.set(0, 0, CAM_Z);
      camera.quaternion.identity();
      // la console entra con una scala: niente opacità sui materiali (restano opachi)
      if (k < 0.02) holder.scale.setScalar(0.0001);
    } else {
      poseAt(vs.p, pose);
      setStep(pose.step);
      const r = boxEl.getBoundingClientRect();
      // all'ingresso della sezione la console arriva da sotto girando
      const enter = clamp01((vh - vr.top) / vh);
      const s = place(r, 1);
      spin.rotation.set(pose.rx + (1 - enter) * 0.8 + ptr.sy * 0.06, pose.ry - (1 - enter) * 1.2 + ptr.sx * 0.1, pose.rz);
      cons.setXray(pose.xray);
      cons.shadow.visible = false;
      rim.color.copy(pose.rim);
      rim.intensity = 2.2 + pose.xray * 1.5;
      // camera: un piccolo crane/dolly attorno alla console (ancorata al DOM, quindi spostamenti contenuti)
      // orbita attorno alla console: la camera ruota con lei, così la console resta nel suo riquadro
      orbit.set(-Math.sin(vs.p * Math.PI) * 0.06, (vs.p - 0.5) * 0.24, 0);
      camQ.setFromEuler(orbit);
      camV.set(-holder.position.x, -holder.position.y, CAM_Z * (1 - 0.07 * pose.xray)).applyQuaternion(camQ);
      camera.position.copy(holder.position).add(camV);
      camera.quaternion.copy(camQ);
      // pixel in deriva, più fitti nei raggi X
      pm.opacity = Math.min(1, enter * 1.2) * (0.55 + 0.45 * pose.xray);
      pm.size = (isMobile ? 3.5 : 5) * wpp();   // pixel di dimensione costante a schermo
      const arr = pg.attributes.position.array;
      for (let i = 0; i < N; i++) {
        const sd = seed[i];
        arr[i * 3] = base[i * 3] + Math.sin(t * (0.2 + sd * 0.4) + sd * 10) * 0.6;
        arr[i * 3 + 1] = ((base[i * 3 + 1] + t * (0.25 + sd * 0.5) + 9) % 18) - 9;
      }
      pg.attributes.position.needsUpdate = true;
    }
    glow.position.set(holder.position.x, holder.position.y, 6);
    glow.intensity = mode === 'hero' ? 5 : 3 + 6 * (pose.xray || 0);
  });

  cons.ready.then(() => ScrollTrigger.refresh());
}

if (webglAvailable()) buildScene(); else { noWebGLFallback(); molten.begin(); }

// le ancore della nav: Lenis già gestisce lo scroll morbido
window.addEventListener('load', () => ScrollTrigger.refresh());
