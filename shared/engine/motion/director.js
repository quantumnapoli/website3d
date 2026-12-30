// Director: una sola tela WebGL a tutto schermo, una scena per <section data-scene>. Lo scroll decide quale scena
// si vede; mentre una sezione entra, le due scene vengono fuse da una transizione (data-wipe). Alcune scene
// passano da una lente che stira e scompone nei tre colori ciò che si avvicina ai bordi.
import * as THREE from 'three';
import { gsap, ScrollTrigger, reducedMotion, isMobile } from '../core.js';

export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const remap = (v, a, b) => clamp01((v - a) / (b - a));
export const smooth = (v) => { v = clamp01(v); return v * v * (3 - 2 * v); };
export const easeInOut = (v) => { v = clamp01(v); return v < 0.5 ? 8 * v * v * v * v : 1 - Math.pow(-2 * v + 2, 4) / 2; };
export const easeOut = (v) => 1 - Math.pow(1 - clamp01(v), 4);
export const lerp = (a, b, m) => a + (b - a) * m;

const QUAD_VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
export const WIPES = { push: 0, blocks: 1, iris: 2, smear: 3, blinds: 4 };

export class Director {
  constructor({ canvas, scenes, dprMax = 1.5 }) {
    this.canvas = canvas;
    this.scenes = scenes;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.autoClear = true;
    this.dprMax = isMobile ? 1.25 : dprMax;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.dprMax);
    this.pointer = { x: 0, y: 0, sx: 0, sy: 0, down: false };
    this.ctx = { t: 0, dt: 0, p: 0, enter: 1, exit: 0, vel: 0, pointer: this.pointer, w: 1, h: 1, aspect: 1, mobile: isMobile, reduced: reducedMotion };
    this.sections = [...document.querySelectorAll('[data-scene]')].map((el) => ({
      el, id: el.id, layer: el.querySelector('.layer'), scene: scenes[el.dataset.scene], wipe: WIPES[el.dataset.wipe] ?? 1, top: 0, height: 1, p: 0, enter: 0, exit: 0, on: false,
    }));
    this.onSection = null;
    this.current = -1;
    this._targets();
    this._quads();
    this._bind();
  }

  _targets() {
    const samples = isMobile ? 2 : 4;
    const mk = (s) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: s, depthBuffer: s > 0 });
    this.rtA = mk(samples); this.rtB = mk(samples); this.rtL = mk(0);
  }

  _quads() {
    this.qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.qScene = new THREE.Scene();
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    this.qScene.add(this.quad);
    const mk = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: QUAD_VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false });
    this.mCopy = mk('uniform sampler2D tA; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(tA, vUv).rgb, 1.0);\n#include <colorspace_fragment>\n}', { tA: { value: null } });
    this.mLens = mk(/* glsl */`
      uniform sampler2D tA; uniform float uAmt, uAspect, uTime; varying vec2 vUv;
      void main() {
        vec2 d = vUv * 2.0 - 1.0;
        // il centro resta fermo: la lente comincia oltre un rettangolo morbido
        vec2 e = abs(d) * vec2(uAspect < 1.0 ? 0.74 : 1.0, 1.0); float r = pow(pow(e.x, 3.0) + pow(e.y, 3.0), 1.0 / 3.0);
        float k = smoothstep(0.52, 1.25, r) * uAmt;
        vec3 acc = vec3(0.0), wsum = vec3(0.0);
        float jitter = fract(sin(dot(gl_FragCoord.xy, vec2(12.98, 78.23))) * 43758.5) - 0.5;
        for (int i = 0; i < ${isMobile ? 8 : 16}; i++) {
          float w = (float(i) + 0.5 + jitter * 0.8 * step(0.001, k)) / ${isMobile ? '8.0' : '16.0'};
          float s = 1.0 - k * (0.38 + 0.44 * w);
          vec2 q = vec2(d.x * s, d.y * mix(s, 1.0, 0.25) + k * k * 0.22 * (d.y / (abs(d.y) + 0.3)) * e.x * w); // segno morbido: niente cucitura a metà altezza
          vec3 c = texture2D(tA, q * 0.5 + 0.5).rgb;
          vec3 sp = clamp(vec3(1.5 - abs(w * 3.2 - 0.3) , 1.5 - abs(w * 3.2 - 1.6), 1.5 - abs(w * 3.2 - 2.9)), 0.0, 1.0);
          sp = mix(vec3(1.0), sp, 0.62 * smoothstep(0.0, 0.3, k)); // i colori restano riconoscibili
          acc += c * sp; wsum += sp;
        }
        vec3 col = acc / wsum;
        col *= 1.0 - 0.45 * smoothstep(0.55, 1.0, k);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`, { tA: { value: null }, uAmt: { value: 1 }, uAspect: { value: 1 }, uTime: { value: 0 } });
    this.mWipe = mk(/* glsl */`
      uniform sampler2D tA, tB; uniform float uM, uAspect; uniform int uType; uniform vec3 uAccent; uniform vec2 uCenter; varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      vec3 A(vec2 u) { return texture2D(tA, u).rgb; } vec3 B(vec2 u) { return texture2D(tB, u).rgb; }
      void main() {
        vec2 u = vUv; vec3 col; float m = uM;
        if (uType == 0) { // il pannello nuovo spinge via il vecchio, da destra
          float x = u.x + m;
          col = x < 1.0 ? A(vec2(x, u.y)) : B(vec2(x - 1.0, u.y));
        } else if (uType == 1) { // blocchi: il cursore mangia l'immagine a riquadri
          vec2 n = uAspect > 1.0 ? vec2(16.0, 9.0) : vec2(6.0, 12.0);
          vec2 c = floor(u * n);
          float ord = (c.x / n.x) * 0.62 + hash(c) * 0.38;
          float k = m * 1.24 - ord;
          col = k > 0.14 ? B(u) : k > 0.0 ? uAccent : A(u);
        } else if (uType == 2) { // iride
          vec2 d = (u - uCenter) * vec2(uAspect, 1.0);
          float R = length(vec2(uAspect, 1.0)) * 1.02;
          float r = m * R, l = length(d);
          vec2 z = uCenter + (u - uCenter) * mix(0.72, 1.0, m);
          col = l < r ? B(z) : A(uCenter + (u - uCenter) * (1.0 - m * 0.16));
        } else if (uType == 3) { // strisciata: l'immagine si stira verso l'alto come sotto una lente
          float edge = m * 1.35 - 0.175;
          float k = smoothstep(edge + 0.18, edge - 0.02, u.y);
          float st = exp(-pow((u.y - edge) * 7.0, 2.0));
          vec3 a = vec3(0.0), b = vec3(0.0);
          for (int i = 0; i < 6; i++) { float w = float(i) / 5.0; float o = st * (0.05 + 0.22 * w);
            a += A(vec2(u.x, clamp(u.y - o, 0.0, 1.0))); b += B(vec2(u.x, clamp(u.y + o * 0.6, 0.0, 1.0))); }
          col = mix(a, b, k) / 6.0;
        } else { // lamelle
          float n = uAspect > 1.0 ? 9.0 : 5.0; float c = floor(u.x * n);
          float k = clamp(m * 1.7 - (c / n) * 0.7, 0.0, 1.0); k = k * k * (3.0 - 2.0 * k);
          bool up = mod(c, 2.0) < 0.5; float y = up ? u.y : 1.0 - u.y; // colonne alterne su e giù
          bool isB = y < k; float yy = isB ? y + 1.0 - k : y - k;
          vec2 q = vec2(u.x, up ? yy : 1.0 - yy);
          col = isB ? B(q) : A(q);
        }
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`, { tA: { value: null }, tB: { value: null }, uM: { value: 0 }, uAspect: { value: 1 }, uType: { value: 0 }, uAccent: { value: new THREE.Color('#3461ff') }, uCenter: { value: new THREE.Vector2(0.5, 0.5) } });
  }

  _bind() {
    window.addEventListener('pointermove', (e) => { this.pointer.x = (e.clientX / innerWidth) * 2 - 1; this.pointer.y = 1 - (e.clientY / innerHeight) * 2; }, { passive: true });
    window.addEventListener('pointerdown', () => { this.pointer.down = true; }, { passive: true });
    ['pointerup', 'pointercancel', 'blur'].forEach((n) => window.addEventListener(n, () => { this.pointer.down = false; }, { passive: true }));
    // ScrollTrigger tiene le misure aggiornate (refresh) e segnala il cambio di sezione
    this.sections.forEach((s) => {
      s.st = ScrollTrigger.create({ trigger: s.el, start: 'top top', end: 'bottom bottom', onRefresh: () => this._measure() });
    });
    let lw = 0, lh = 0;
    window.addEventListener('resize', () => {
      // su mobile la barra dell'indirizzo cambia solo l'altezza: si ignora per non far saltare la scena
      if (isMobile && innerWidth === lw && Math.abs(innerHeight - lh) < 140) return;
      lw = innerWidth; lh = innerHeight; this.resize();
    });
    lw = innerWidth; lh = innerHeight;
    this.resize();
  }

  _measure() {
    const y = window.scrollY;
    this.sections.forEach((s) => { const r = s.el.getBoundingClientRect(); s.top = r.top + y; s.height = r.height; });
  }

  resize() {
    const w = innerWidth, h = this.canvas.clientHeight || innerHeight;
    this.w = w; this.h = h;
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(w, h, false);
    const pw = Math.round(w * this.dpr), ph = Math.round(h * this.dpr);
    [this.rtA, this.rtB, this.rtL].forEach((r) => r.setSize(pw, ph));
    Object.assign(this.ctx, { w, h, aspect: w / h, mobile: w / h < 0.8 }); // mobile = impaginazione verticale, tablet compreso
    this.mLens.uniforms.uAspect.value = this.mWipe.uniforms.uAspect.value = w / h;
    Object.values(this.scenes).forEach((s) => {
      if (s.camera) { s.camera.aspect = w / h; s.camera.updateProjectionMatrix(); }
      s.resize && s.resize(this.ctx);
    });
    this._measure();
  }

  /** Compila gli shader e carica le texture prima di togliere il loader: niente scatti al primo ingresso. */
  warm() {
    Object.values(this.scenes).forEach((s) => { if (s.scene) this.renderer.compile(s.scene, s.camera); });
  }

  start() {
    this.last = performance.now();
    this.y = window.scrollY;
    this.slow = 0; this.fast = 0;
    gsap.ticker.add(() => this.frame());
  }

  frame() {
    if (document.hidden) { this.last = performance.now(); return; }
    const now = performance.now();
    const raw = now - this.last; this.last = now;
    const dt = Math.min(raw / 1000, 0.05);
    const c = this.ctx, P = this.pointer;
    c.dt = dt; c.t += dt * (reducedMotion ? 0 : 1);
    P.sx += (P.x - P.sx) * 0.07; P.sy += (P.y - P.sy) * 0.07;
    const y = window.scrollY, vh = innerHeight;
    // velocità in schermi per fotogramma a 60 Hz, con un tetto: un salto di pagina non deve far girare tutto
    const v = Math.max(-0.14, Math.min(0.14, ((y - this.y) / vh) * (16.7 / Math.max(4, raw)))); this.y = y;
    c.vel += (v - c.vel) * 0.12;
    this._adapt(raw);

    // sezione attuale: l'ultima il cui bordo alto è entrato nello schermo
    const S = this.sections;
    let cur = 0;
    for (let i = 0; i < S.length; i++) {
      const s = S[i];
      s.enter = i === 0 ? 1 : clamp01((y + vh - s.top) / vh);
      s.p = clamp01((y - s.top) / Math.max(1, s.height - vh));
      if (s.enter > 0) cur = i;
    }
    for (let i = 0; i < S.length; i++) S[i].exit = i + 1 < S.length ? S[i + 1].enter : 0;
    const a = S[cur], prev = cur > 0 ? S[cur - 1] : null;
    let m = remap(a.enter, 0.12, 0.88);
    m = reducedMotion ? (m > 0.5 ? 1 : 0) : easeInOut(m);
    const shown = m > 0.62 ? cur : cur - 1;
    if (shown !== this.current) {
      this.current = shown;
      S.forEach((s, i) => { const on = i === shown; if (s.on !== on) { s.on = on; s.el.classList.toggle('is-on', on); s.scene.toggle && s.scene.toggle(on, s, c); } });
      this.onSection && this.onSection(S[shown], shown);
    }

    if (prev && m < 0.999) {
      if (m <= 0.001) { this._draw(prev, null); return; }
      this._draw(prev, this.rtA); this._draw(a, this.rtB);
      const u = this.mWipe.uniforms;
      u.tA.value = this.rtA.texture; u.tB.value = this.rtB.texture; u.uM.value = m; u.uType.value = a.wipe;
      if (a.el.dataset.accent) u.uAccent.value.set(a.el.dataset.accent);
      this._blit(this.mWipe, null);
    } else this._draw(a, null);
  }

  _blit(mat, target) { this.quad.material = mat; this.renderer.setRenderTarget(target); this.renderer.render(this.qScene, this.qCam); }

  _draw(s, out) {
    const c = this.ctx, sc = s.scene;
    c.p = s.p; c.enter = s.enter; c.exit = s.exit; c.section = s.id;
    sc.update && sc.update(c);
    const lens = sc.lens || 0;
    const rt = out || this.rtA;
    const into = (target) => {
      if (sc.render) sc.render(this.renderer, target, c, this);
      else { this.renderer.setRenderTarget(target); this.renderer.render(sc.scene, sc.camera); }
    };
    if (lens > 0.001) {
      into(rt);
      this.mLens.uniforms.tA.value = rt.texture; this.mLens.uniforms.uAmt.value = lens;
      if (!out) { this._blit(this.mLens, null); return; }
      this._blit(this.mLens, this.rtL);
      this.mCopy.uniforms.tA.value = this.rtL.texture; this._blit(this.mCopy, out);
    } else {
      into(rt);
      if (!out) { this.mCopy.uniforms.tA.value = rt.texture; this._blit(this.mCopy, null); }
    }
  }

  /** DPR adattivo: se i fotogrammi si allungano scende di un gradino, se avanza tempo risale. */
  _adapt(ms) {
    if (window.__motionFixedDpr) return;
    if (ms > 24) { this.slow += 1; this.fast = 0; } else if (ms < 18) { this.fast += 1; this.slow = Math.max(0, this.slow - 0.5); }
    if (this.slow > 40 && this.dpr > 0.75) { this.dpr = Math.max(0.75, this.dpr - 0.25); this.slow = 0; this.fast = 0; this.ceiling = this.dpr; this.resize(); }
    else if (this.fast > 900 && this.dpr < Math.min(this.dprMax, devicePixelRatio || 1) && !this.ceiling) { this.dpr = Math.min(this.dprMax, this.dpr + 0.25); this.fast = 0; this.resize(); }
  }
}
