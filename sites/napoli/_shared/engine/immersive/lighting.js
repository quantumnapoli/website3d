// Lighting system: ambiente di riflessione procedurale (studio con softbox) via PMREM,
// temperatura colore, ombre e ombre di contatto economiche.
import * as THREE from 'three';
import { isMobile } from '../core.js';

/**
 * Ambiente HDR procedurale: cupola a gradiente + pannelli luminosi (softbox, finestre, strisce LED).
 * Restituisce { texture, update(opts) } da usare come scene.environment.
 */
export function studioEnvironment(renderer, {
  top = '#ffffff', horizon = '#d8d4cc', bottom = '#4a4640',
  panels = [
    { pos: [0, 6, 0], rot: [Math.PI / 2, 0, 0], size: [6, 6], color: '#ffffff', intensity: 3 },
    { pos: [-7, 2, 3], rot: [0, Math.PI / 2, 0], size: [3, 5], color: '#ffffff', intensity: 2 },
    { pos: [7, 2, -2], rot: [0, -Math.PI / 2, 0], size: [2, 6], color: '#ffffff', intensity: 1.5 },
  ],
  sigma = 0.035,
} = {}) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const scene = new THREE.Scene();
  const domeGeo = new THREE.SphereGeometry(20, 48, 24);
  const colors = [];
  const cTop = new THREE.Color(), cHor = new THREE.Color(), cBot = new THREE.Color(), c = new THREE.Color();
  const domeMat = new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true });
  const dome = new THREE.Mesh(domeGeo, domeMat);
  scene.add(dome);
  const panelMeshes = [];
  let rt = null;

  function build(opts) {
    cTop.set(opts.top ?? top); cHor.set(opts.horizon ?? horizon); cBot.set(opts.bottom ?? bottom);
    const pos = domeGeo.attributes.position;
    colors.length = 0;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) / 20;
      if (y >= 0) c.copy(cHor).lerp(cTop, Math.pow(y, 0.6)); else c.copy(cHor).lerp(cBot, Math.pow(-y, 0.5));
      colors.push(c.r, c.g, c.b);
    }
    domeGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    panelMeshes.forEach((m) => { scene.remove(m); m.geometry.dispose(); m.material.dispose(); });
    panelMeshes.length = 0;
    (opts.panels ?? panels).forEach((p) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(p.size[0], p.size[1]),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(p.color).multiplyScalar(p.intensity ?? 1), side: THREE.DoubleSide }),
      );
      m.position.set(...p.pos);
      if (p.rot) m.rotation.set(...p.rot); else m.lookAt(0, 0, 0);
      scene.add(m);
      panelMeshes.push(m);
    });
    if (rt) rt.dispose();
    rt = pmrem.fromScene(scene, opts.sigma ?? sigma);
    return rt.texture;
  }

  const api = {
    texture: build({}),
    /** Ricalcola l'ambiente (costoso: usarlo solo a cambio di stato, non a ogni frame). */
    update(opts = {}) { api.texture = build(opts); return api.texture; },
  };
  return api;
}

/** Colore di una sorgente alla temperatura indicata (Kelvin), approssimazione di Tanner Helland. */
export function kelvin(k, out = new THREE.Color()) {
  const t = k / 100;
  let r, g, b;
  if (t <= 66) { r = 255; g = 99.4708025861 * Math.log(t) - 161.1195681661; }
  else { r = 329.698727446 * Math.pow(t - 60, -0.1332047592); g = 288.1221695283 * Math.pow(t - 60, -0.0755148492); }
  if (t >= 66) b = 255; else if (t <= 19) b = 0; else b = 138.5177312231 * Math.log(t - 10) - 305.0447927307;
  const f = (v) => Math.min(255, Math.max(0, v)) / 255;
  return out.setRGB(f(r), f(g), f(b), THREE.SRGBColorSpace);
}

/** Abilita ombre morbide sul renderer e configura una luce direzionale con frustum su misura. */
export function shadowLight(renderer, light, { size = isMobile ? 1024 : 2048, area = 10, near = 0.5, far = 60, bias = -0.0004, normalBias = 0.02, radius = 4 } = {}) {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  light.castShadow = true;
  light.shadow.mapSize.set(size, size);
  const cam = light.shadow.camera;
  cam.left = -area; cam.right = area; cam.top = area; cam.bottom = -area;
  cam.near = near; cam.far = far;
  light.shadow.bias = bias;
  light.shadow.normalBias = normalBias;
  light.shadow.radius = radius;
  return light;
}

let _blob;
/** Texture radiale per ombre di contatto (piano sotto agli oggetti, costo quasi nullo). */
export function blobTexture() {
  if (_blob) return _blob;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(0,0,0,0.85)');
  g.addColorStop(0.35, 'rgba(0,0,0,0.45)');
  g.addColorStop(0.7, 'rgba(0,0,0,0.12)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
  _blob = new THREE.CanvasTexture(cv);
  return _blob;
}

export function contactShadow(w, d, { opacity = 0.55, color = 0x000000 } = {}) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({ map: blobTexture(), color, transparent: true, opacity, depthWrite: false, toneMapped: false }),
  );
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = -1;
  return m;
}
