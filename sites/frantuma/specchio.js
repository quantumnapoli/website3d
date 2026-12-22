// FRANTUMA: lo specchio.
// Copia nel WebGL testi, foto e video che nel DOM restano veri (selezionabili, leggibili dagli screen reader) ma trasparenti,
// così l'olio può rifrangerli davvero. Ogni elemento [data-gl] diventa un quadrato posizionato sul suo rettangolo reale.
import * as THREE from 'three';

const VERT = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const TEXT = /* glsl */`varying vec2 vUv; uniform sampler2D uT; uniform float uO; void main(){ vec4 c = texture2D(uT, vUv); gl_FragColor = c * uO; }`;
const IMG = /* glsl */`varying vec2 vUv; uniform sampler2D uT; uniform vec4 uC; uniform float uO; void main(){ vec3 c = texture2D(uT, uC.xy + vUv * uC.zw).rgb; gl_FragColor = vec4(c, 1.0) * uO; }`;

const premul = { transparent: true, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };

export class Specchio {
  constructor({ dpr = 1 } = {}) {
    this.scene = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(0, 1, 0, -1, -100, 100);
    this.geo = new THREE.PlaneGeometry(1, 1); this.geo.translate(0.5, -0.5, 0);
    this.items = []; this.dpr = dpr; this.W = 1; this.H = 1; this.loader = new THREE.TextureLoader();
  }
  size(w, h) { this.W = w; this.H = h; this.cam.right = w; this.cam.bottom = -h; this.cam.updateProjectionMatrix(); }

  mesh(frag, z, uniforms) {
    const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms, ...premul });
    const q = new THREE.Mesh(this.geo, m); q.renderOrder = z; q.visible = false; q.frustumCulled = false; this.scene.add(q); return q;
  }

  collect(root = document) {
    root.querySelectorAll('[data-gl]').forEach((el) => {
      const kind = el.dataset.gl, z = +el.dataset.z || (kind === 'text' ? 20 : 5);
      const it = { el, kind, z, ready: false, opacity: 1, ar: 1, near: false };
      if (kind === 'text') it.q = this.mesh(TEXT, z, { uT: { value: null }, uO: { value: 1 } });
      else it.q = this.mesh(IMG, z, { uT: { value: null }, uC: { value: new THREE.Vector4(0, 0, 1, 1) }, uO: { value: 1 } });
      el._gl = it; this.items.push(it);
    });
    this.io = new IntersectionObserver((es) => es.forEach((e) => { e.target._gl.near = e.isIntersecting; if (!e.isIntersecting) e.target._gl.q.visible = false; }), { rootMargin: '60% 0px' });
    this.items.forEach((it) => this.io.observe(it.el));
  }

  image(it) {
    if (it.asked) return; it.asked = true;
    const src = it.el.currentSrc || it.el.src;
    this.loader.load(src, (t) => { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; it.q.material.uniforms.uT.value = t; it.ar = t.image.naturalWidth / t.image.naturalHeight; it.ready = true; it.el.classList.add('in-gl'); });
  }

  text(it) {
    const el = it.el, tr = el.style.transform; el.style.transform = 'none'; // si misura a riposo, non a metà animazione
    const box = el.getBoundingClientRect(); if (box.width < 2) { el.style.transform = tr; return; }
    const d = this.dpr, pad = Math.ceil(parseFloat(getComputedStyle(el).fontSize) * 0.28);
    const w = Math.ceil(box.width) + pad * 2, h = Math.ceil(box.height) + pad * 2;
    const c = it.c || (it.c = document.createElement('canvas')); c.width = Math.min(4096, Math.round(w * d)); c.height = Math.min(4096, Math.round(h * d));
    const g = c.getContext('2d'); g.scale(c.width / w, c.height / h);
    if (el.dataset.carta !== undefined) { g.fillStyle = '#f1eee5'; g.fillRect(pad, pad, box.width, box.height); }
    const range = document.createRange(), walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const n = walk.currentNode, st = getComputedStyle(n.parentElement), up = st.textTransform === 'uppercase';
      g.font = `${st.fontStyle} ${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;
      if ('letterSpacing' in g) g.letterSpacing = st.letterSpacing === 'normal' ? '0px' : st.letterSpacing;
      g.fillStyle = st.getPropertyValue('--ink').trim() || '#1f240f'; g.textBaseline = 'alphabetic';
      const re = /\S+/g; let m;
      while ((m = re.exec(n.data))) {
        range.setStart(n, m.index); range.setEnd(n, m.index + m[0].length);
        const r = range.getClientRects()[0]; if (!r) continue;
        const word = up ? m[0].toUpperCase() : m[0], mt = g.measureText(word);
        const asc = mt.fontBoundingBoxAscent, desc = mt.fontBoundingBoxDescent;
        g.fillText(word, r.left - box.left + pad, r.top - box.top + pad + (r.height - asc - desc) / 2 + asc);
      }
    }
    el.style.transform = tr;
    if (it.q.material.uniforms.uT.value) it.q.material.uniforms.uT.value.dispose();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.premultiplyAlpha = true;
    it.q.material.uniforms.uT.value = t; it.pad = pad; it.w = w; it.h = h; it.bw = box.width; it.bh = box.height; it.ready = true;
  }
  rasterize() { this.items.forEach((it) => { if (it.kind === 'text') this.text(it); }); }

  /** Allinea i quadrati ai rettangoli veri. Solo letture di layout. Ritorna true se qualcosa è visibile. */
  sync() {
    let any = false;
    for (const it of this.items) {
      if (!it.near) continue;
      if (it.kind === 'img' && !it.asked) this.image(it);
      if (!it.ready) { it.q.visible = false; continue; }
      const r = it.el.getBoundingClientRect(), q = it.q;
      if (r.bottom < -80 || r.top > this.H + 80 || it.opacity < 0.004 || r.width < 1) { q.visible = false; continue; }
      q.visible = true; any = true; q.material.uniforms.uO.value = it.opacity;
      if (it.kind === 'text') {
        const sx = r.width / it.bw, sy = r.height / it.bh;
        // allineato al pixel: fermo e senza olio il testo resta nitido
        const px = 1 / this.dpr; q.position.set(Math.round((r.left - it.pad * sx) / px) * px, -Math.round((r.top - it.pad * sy) / px) * px, 0); q.scale.set(it.w * sx, it.h * sy, 1);
      } else {
        q.position.set(r.left, -r.top, 0); q.scale.set(r.width, r.height, 1);
        const a = r.width / r.height, C = q.material.uniforms.uC.value, par = it.par ? it.par(r) : 0.5;
        if (a > it.ar) { const k = it.ar / a; C.set(0, (1 - k) * (1 - par), 1, k); } else { const k = a / it.ar; C.set((1 - k) * (it.cx ?? 0.5), 0, k, 1); }
        if (it.zoom) { const z = 1 / it.zoom; C.set(C.x + C.z * (1 - z) / 2, C.y + C.w * (1 - z) / 2, C.z * z, C.w * z); }
      }
    }
    return any;
  }
}
