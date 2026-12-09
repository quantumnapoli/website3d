// Un solo renderer WebGL per tutto il sito.
// Le scene si registrano come "layer": ognuna ha update() e render(); il renderer disegna solo i layer attivi,
// in ordine, e salta il frame quando nessuno è attivo. DPR adattivo: scende se i frame superano ~22 ms.
import * as THREE from 'three';

const gsap = window.gsap;
export const isMobile = window.matchMedia('(max-width: 760px)').matches;
export const isTouch = window.matchMedia('(pointer: coarse)').matches;
export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function webglOK() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch (e) { return false; }
}

export function createGL(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, alpha: true, powerPreference: 'high-performance' });
  const dprMax = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.75);
  let dpr = Math.min(dprMax, isMobile ? 1.25 : 1.5);
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.autoClear = false;

  const layers = [];
  const pointer = { x: 0, y: 0, sx: 0, sy: 0, vx: 0, vy: 0, px: 0, py: 0, cx: window.innerWidth / 2, cy: window.innerHeight / 2 };
  window.addEventListener('pointermove', (e) => {
    pointer.cx = e.clientX; pointer.cy = e.clientY;
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  }, { passive: true });

  const size = { w: window.innerWidth, h: window.innerHeight };
  function resize() {
    size.w = window.innerWidth; size.h = window.innerHeight;
    renderer.setSize(size.w, size.h, false);
    layers.forEach((l) => l.resize && l.resize(size.w, size.h));
  }
  window.addEventListener('resize', resize);

  let visible = !document.hidden;
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; });

  // misura frame per il DPR adattivo
  let acc = 0, n = 0, cooldown = 0;
  const clock = new THREE.Clock();

  gsap.ticker.add(() => {
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    pointer.vx = pointer.x - pointer.px; pointer.vy = pointer.y - pointer.py;
    pointer.px = pointer.x; pointer.py = pointer.y;
    pointer.sx += (pointer.x - pointer.sx) * 0.07;
    pointer.sy += (pointer.y - pointer.sy) * 0.07;
    if (!visible) return;
    const live = layers.filter((l) => l.active);
    canvas.style.visibility = live.length ? 'visible' : 'hidden';
    if (!live.length) return;
    live.forEach((l) => l.update && l.update(t, dt, pointer));
    renderer.setRenderTarget(null);
    renderer.clear();
    live.sort((a, b) => a.order - b.order).forEach((l) => l.render(renderer, t));

    // adattivo: media su 40 frame
    acc += dt; n++;
    if (n >= 40) {
      const avg = acc / n; acc = 0; n = 0;
      if (cooldown > 0) { cooldown--; return; }
      if (avg > 0.024 && dpr > 0.75) { dpr = Math.max(0.75, dpr - 0.2); renderer.setPixelRatio(dpr); resize(); cooldown = 2; }
      else if (avg < 0.0135 && dpr < dprMax) { dpr = Math.min(dprMax, dpr + 0.1); renderer.setPixelRatio(dpr); resize(); cooldown = 4; }
    }
  });

  return {
    renderer, pointer, size,
    add(layer) { layer.active = !!layer.active; layer.order = layer.order || 0; layers.push(layer); if (layer.resize) layer.resize(size.w, size.h); return layer; },
    remove(layer) { const i = layers.indexOf(layer); if (i >= 0) layers.splice(i, 1); },
    get dpr() { return dpr; },
  };
}

/** Libera geometrie, materiali e texture di un oggetto (GPU resource disposal). */
export function disposeTree(obj) {
  obj.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    mats.forEach((m) => {
      Object.values(m).forEach((v) => { if (v && v.isTexture) v.dispose(); });
      m.dispose();
    });
  });
}

/** Ambiente di riflessione procedurale (studio buio con softbox blu e arancio), per i materiali PBR. */
const envCache = new Map();
export function studioEnv(renderer, { top = 0x223355, bottom = 0x020306, key = 0x9fc8ff, rim = 0xF36B10, fill = 0x35D9FF, strength = 1 } = {}) {
  const id = [top, bottom, key, rim, fill, strength].join('-');
  if (envCache.has(id)) return envCache.get(id);
  const scene = new THREE.Scene();
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(10, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: { top: { value: new THREE.Color(top) }, bottom: { value: new THREE.Color(bottom) } },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = normalize(vP).y*.5+.5; gl_FragColor = vec4(mix(bottom, top, smoothstep(.2,1.,h)),1.); }',
    })
  );
  scene.add(sky);
  const box = (c, w, h, pos, intensity) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(intensity * strength), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); scene.add(m);
  };
  box(key, 6, 3, [-3, 6, 4], 3.2);
  box(rim, 1.2, 7, [7, 1, -3], 3.4);
  box(fill, 4, 1.5, [-6, -1, -5], 1.4);
  box(0xffffff, 3, 3, [2, 3, 8], 1.1);
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(scene, 0.03);
  pm.dispose();
  sky.geometry.dispose(); sky.material.dispose();
  envCache.set(id, rt.texture);
  return rt.texture;
}

/** Quad a tutto schermo con ShaderMaterial (per video, transizioni, maschere). */
export function fullscreenQuad(material) {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  scene.add(mesh);
  return { scene, camera, mesh };
}

/** Texture video aggiornata anche durante i seek a video fermo (scrub). */
export function videoTexture(video) {
  const tex = new THREE.VideoTexture(video);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  // dopo un seek il fotogramma può arrivare al compositor un istante dopo l'evento: doppio aggiornamento
  const bump = () => { tex.needsUpdate = true; requestAnimationFrame(() => { tex.needsUpdate = true; }); };
  video.addEventListener('seeked', bump);
  video.addEventListener('loadeddata', bump);
  if (video.readyState >= 2) bump();
  return tex;
}

/** Proietta punti 3D sullo schermo e posiziona i bottoni hotspot HTML. */
/** Etichette degli hotspot senza accavallamenti: chi coprirebbe un'etichetta già mostrata resta solo punto
 *  (l'etichetta torna al passaggio, al focus o aperta). items in ordine di priorità: { el, x, y, w, flip, off } */
export function declutterHotspots(items) {
  const taken = [];
  items.forEach((it) => {
    if (it.off) { it.el.classList.remove('is-dot'); return; }
    const a = it.flip ? it.x - it.w + 11 : it.x - 11, b = a + it.w;
    const hit = taken.some((t) => Math.abs(t.y - it.y) < 38 && a < t.b && b > t.a);
    it.el.classList.toggle('is-dot', hit);
    taken.push(hit ? { y: it.y, a: it.x - 14, b: it.x + 14 } : { y: it.y, a, b });
  });
}

export function projectTo(v3, camera, out = { x: 0, y: 0, z: 0 }) {
  const p = v3.clone().project(camera);
  out.x = (p.x * 0.5 + 0.5) * window.innerWidth;
  out.y = (-p.y * 0.5 + 0.5) * window.innerHeight;
  out.z = p.z;
  return out;
}
