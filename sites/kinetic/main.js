// KINETIC — landing di prodotto. Un kettlebell 3D realistico sta in mezzo a una scritta gigante pseudo-3D:
// la scritta estrusa (CSS) sta dietro, il contorno davanti, l'attrezzo in WebGL nel mezzo.
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, autoReveal, boot, webglAvailable, noWebGLFallback,
  customCursor, particles, isMobile, reducedMotion,
} from './_shared/engine/core.js';
import { studioEnvironment } from './_shared/engine/immersive/lighting.js';
import { brushedTexture, rubberTexture } from './_shared/engine/immersive/materials.js';

smoothScroll();
customCursor();
autoReveal();

/* ---------- scritta pseudo-3D: estrusione a strati che segue il puntatore ---------- */
const word = document.querySelector('[data-extrude]');
const ext = { x: -0.5, y: 0.7 };
const tgt = { x: -0.5, y: 0.7 };
const LAYERS = isMobile ? 14 : 34;
function paintExtrusion() {
  const s = [];
  for (let i = 1; i <= LAYERS; i++) {
    const t = i / LAYERS;
    const c = `rgb(${Math.round(255 - 150 * t)}, ${Math.round(90 - 62 * t)}, ${Math.round(31 - 20 * t)})`;
    s.push(`${(ext.x * i * 1.6).toFixed(1)}px ${(ext.y * i * 1.6).toFixed(1)}px 0 ${c}`);
  }
  s.push(`${(ext.x * LAYERS * 2.4).toFixed(1)}px ${(ext.y * LAYERS * 2.4 + 18).toFixed(1)}px 60px rgba(0,0,0,.55)`);
  word.style.textShadow = s.join(',');
}
paintExtrusion();
if (!reducedMotion) {
  window.addEventListener('pointermove', (e) => {
    tgt.x = -(e.clientX / innerWidth - 0.5) * 1.6;
    tgt.y = 0.35 + (0.5 - e.clientY / innerHeight) * -1.0 + 0.5;
  }, { passive: true });
  gsap.ticker.add(() => {
    const dx = tgt.x - ext.x, dy = tgt.y - ext.y;
    if (Math.abs(dx) + Math.abs(dy) < 0.002) return;
    ext.x += dx * 0.08; ext.y += dy * 0.08;
    paintExtrusion();
  });
  // le due scritte scorrono a velocità diverse con lo scroll: profondità vera tra i livelli
  gsap.to('.hero__stage', { yPercent: 14, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero__front', { yPercent: 26, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
}

/* ---------- ingresso della hero ---------- */
const intro = () => {
  gsap.from('.hero__word--back', { yPercent: 18, opacity: 0, duration: 1.4, ease: 'expo.out' });
  gsap.from('.hero__word--front', { yPercent: 30, opacity: 0, duration: 1.6, ease: 'expo.out', delay: 0.1 });
  gsap.from('.hero__copy > *', { y: 36, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.09, delay: 0.35 });
  gsap.from('.hero__facts > div', { y: 24, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08, delay: 0.8 });
};

/* ---------- kettlebell 3D ---------- */
function buildKettlebell() {
  const stage = createStage({ fov: 28, cameraPosition: [0, 0.2, 10], exposure: 1.05, dprMax: 1.75 });
  const { scene, camera, renderer } = stage;
  scene.environment = studioEnvironment(renderer, {
    top: '#cfd3da', horizon: '#2a2b2e', bottom: '#0a0a0b',
    panels: [
      { pos: [-5, 5, 5], size: [5, 3], color: '#fff2e4', intensity: 5 },
      { pos: [6, 2, -2], size: [1.2, 6], color: '#ff7a45', intensity: 4 },
      { pos: [0, 7, -3], size: [8, 1], color: '#ffffff', intensity: 3 },
      { pos: [-6, 0, -3], size: [1, 5], color: '#d6ff9a', intensity: 1.2 },
    ],
  }).texture;
  scene.environmentIntensity = 1.15;
  const key = new THREE.DirectionalLight('#fff0e0', 2.2); key.position.set(-4, 6, 6); scene.add(key);
  const rim = new THREE.DirectionalLight('#ff6a2c', 3.0); rim.position.set(6, 2, -4); scene.add(rim);

    const brushed = brushedTexture({ seed: 7 });
  const rub = rubberTexture({ seed: 3 });

  // etichetta incisa sul corpo: disco scuro con logo e peso
  const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 1024;
  const c = cv.getContext('2d');
  c.fillStyle = '#ff5a1f'; c.fillRect(0, 0, 2048, 1024);
  c.fillStyle = '#16171a'; c.beginPath(); c.arc(1024, 560, 300, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#f2f2f0'; c.lineWidth = 8; c.beginPath(); c.arc(1024, 560, 272, 0, Math.PI * 2); c.stroke();
  c.fillStyle = '#f2f2f0'; c.textAlign = 'center';
  c.font = 'italic 900 116px "Big Shoulders Display", Impact, sans-serif'; c.fillText('KINETIC', 1024, 540);
  c.font = '900 120px "Big Shoulders Display", Impact, sans-serif'; c.fillText('24 KG', 1024, 690);
  c.font = '700 38px "Chivo Mono", monospace'; c.fillText('CAST IRON', 1024, 760);
  const label = new THREE.CanvasTexture(cv); label.colorSpace = THREE.SRGBColorSpace; label.anisotropy = 8;
  label.wrapS = THREE.RepeatWrapping; label.offset.x = 0.5;

  const body = new THREE.Group();
  // corpo: profilo a rivoluzione con base piatta e collo
  const prof = [];
  const P = [[0.0, 0.0], [0.36, 0.0], [0.44, 0.02], [0.56, 0.12], [0.66, 0.32], [0.7, 0.55], [0.66, 0.78], [0.54, 0.96], [0.4, 1.06], [0.3, 1.1], [0.0, 1.1]];
  const curve = new THREE.SplineCurve(P.map(([x, y]) => new THREE.Vector2(x, y)));
  curve.getPoints(80).forEach((p) => prof.push(new THREE.Vector2(Math.max(0.0001, p.x), p.y)));
  const bodyMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: label, roughness: 0.4, metalness: 0.15, clearcoat: 0.7, clearcoatRoughness: 0.28, envMapIntensity: 1.2 });
  const bodyMesh = new THREE.Mesh(new THREE.LatheGeometry(prof, 128), bodyMat);
  body.add(bodyMesh);
  // anello di base in gomma
  const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.045, 20, 96), new THREE.MeshStandardMaterial({ color: '#111', roughness: 0.9, map: rub.map, bumpMap: rub.bumpMap, bumpScale: 0.4 }));
  baseRing.rotation.x = Math.PI / 2; baseRing.position.y = 0.035; body.add(baseRing);
  // manico: tubo lungo un anello arrotondato, con tratto zigrinato in acciaio satinato
  const hp = [[-0.34, 1.0], [-0.36, 1.28], [-0.26, 1.52], [0, 1.62], [0.26, 1.52], [0.36, 1.28], [0.34, 1.0]].map(([x, y]) => new THREE.Vector3(x, y, 0));
  const hc = new THREE.CatmullRomCurve3(hp, false, 'centripetal');
  const handle = new THREE.Mesh(new THREE.TubeGeometry(hc, 120, 0.1, 36), new THREE.MeshPhysicalMaterial({ color: '#ff5a1f', roughness: 0.38, metalness: 0.15, clearcoat: 0.7, clearcoatRoughness: 0.3 }));
  body.add(handle);
  const grip = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([-0.18, -0.06, 0, 0.06, 0.18].map((t) => hc.getPointAt(0.5 + t))), 40, 0.104, 36), new THREE.MeshStandardMaterial({ color: '#d4d8dd', roughness: 0.3, metalness: 1, map: brushed.map, bumpMap: brushed.bumpMap, bumpScale: 0.8 }));
  body.add(grip);
  // giunzioni manico/corpo
  [-0.34, 0.34].forEach((x) => { const j = new THREE.Mesh(new THREE.SphereGeometry(0.115, 32, 20), handle.material); j.position.set(x, 1.0, 0); body.add(j); });
  body.position.y = -0.85;
  const pivot = new THREE.Group(); pivot.add(body); scene.add(pivot);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.1, 48), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.0 }));
  shadow.visible = false; scene.add(shadow);

  const dust = particles({ count: isMobile ? 120 : 320, spread: [10, 6, 6], size: 0.02, color: 0xffd3b8, opacity: 0.5 });
  dust.position.z = -1; scene.add(dust);

  /* posizioni della scena in base alla sezione */
  const place = (o) => {
    pivot.position.set(isMobile ? 0 : 2.5, isMobile ? -1.6 : 0.1, 0);
    pivot.scale.setScalar(isMobile ? 1.25 : 1.85);
    return o;
  };
  place();
  const state = { rx: 0.12, ry: -0.5, rz: 0, x: pivot.position.x, y: pivot.position.y, s: pivot.scale.x, o: 1 };
  gsap.timeline({ scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: 0.8 } })
    .to(state, { ry: -0.5 + Math.PI * 1.15, rz: 0.12, x: isMobile ? 0 : -2.4, y: isMobile ? -1.5 : -0.3, s: isMobile ? 1.1 : 1.5, ease: 'none' }, 0);
  gsap.to(state, { o: 0, ease: 'none', scrollTrigger: { trigger: '#club', start: 'top 70%', end: 'top 15%', scrub: true } });
  // ritorno nella sezione finale non serve: la pagina prosegue su fondi pieni
  const spinOnce = { v: 0 };
  document.querySelector('.hero').addEventListener('click', (e) => {
    if (e.target.closest('a,button')) return;
    gsap.fromTo(spinOnce, { v: 0 }, { v: Math.PI * 2, duration: 1.6, ease: 'power3.inOut' });
  });
  const cvs = document.getElementById('gl');
  stage.onFrame((t, dt, ptr) => {
    cvs.style.opacity = String(state.o);
    pivot.position.x = state.x; pivot.position.y = state.y + Math.sin(t * 0.8) * 0.02; pivot.scale.setScalar(state.s);
    pivot.rotation.set(state.rx + ptr.sy * 0.12, state.ry + spinOnce.v + ptr.sx * 0.3 + (reducedMotion ? 0 : Math.sin(t * 0.4) * 0.05), state.rz);
    dust.rotation.y = t * 0.02;
  });
}

if (webglAvailable()) buildKettlebell(); else noWebGLFallback();

/* modulo dimostrativo: non invia nulla */
const form = document.querySelector('[data-demo-form]');
form.addEventListener('submit', (e) => { e.preventDefault(); form.querySelector('.form__ok').hidden = false; });

boot([], { onReady: intro });
