// Le scene di Moto. Ognuna espone { scene, camera, update(ctx) } e, se serve, lens, render, toggle, resize.
// Il motore degli effetti è in _shared/engine/motion (documentato in docs/MOTION-KIT.md).
import { THREE, isMobile } from './_shared/engine/core.js';
import {
  KineticStrip, SHAPES, CardField, LightWriter, TextPlane, textSDF, SDF_GLSL, LIVE_GLSL, makeCard, lerpCard,
  clamp01, remap, smooth, easeInOut, easeOut, lerp,
} from './_shared/engine/motion/index.js';
import { studioEnvironment } from './_shared/engine/immersive/lighting.js';

export const C = { ink: '#060607', paper: '#f3f2ee', blue: '#3461ff', red: '#ff3b47', yellow: '#ffc531' };
const WIDE = '800 expanded {s}px "Mona Sans"';
const TAU = Math.PI * 2;
const col = (h) => new THREE.Color(h);
const rnd = (seed) => { const x = Math.sin(seed * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const cam = (fov, z) => { const c = new THREE.PerspectiveCamera(fov, 1, 0.1, 120); c.position.z = z; return c; };
const visH = (fov, d) => 2 * d * Math.tan((fov * Math.PI) / 360);
const EUL = new THREE.Euler();
const mod = (a, n) => ((a % n) + n) % n;

/* ---------- 1. Hero e chiusura: due punte di luce scrivono la parola, le card arrivano dal fondo ---------- */
export function heroScene({ textures, tall, wide }) {
  const scene = new THREE.Scene(); scene.background = col(C.ink);
  const camera = cam(35, 10);
  const strokes = [
    'M 0 100 L 0 0', 'M 0 0 L 46 74', 'M 46 74 L 92 0', 'M 92 0 L 92 100', // M
    'M 146 32 A 34 34 0 1 1 145.9 32', // o
    'M 206 8 L 206 80 Q 206 100 226 100 L 234 100', 'M 190 34 L 232 34', // t
    'M 286 32 A 34 34 0 1 1 285.9 32', // o
  ];
  const writer = new LightWriter({ strokes, radius: 9.2, center: [160, 52], scale: 0.0155, colorA: C.blue, colorB: C.red, glow: 6 });
  scene.add(writer.group);
  const N = isMobile ? 16 : 24;
  const field = new CardField({ count: N, textures });
  field.mesh.renderOrder = 2;
  scene.add(field.mesh);
  // posizioni attorno alla parola: angolo aureo, così due card vicine nel tempo non si coprono
  const slots = field.cards.map((c, i) => {
    const a = i * 2.39996 + 0.7, r = 0.42 + 0.58 * rnd(i + 3);
    const land = i % 4 === 1;
    c.layer = i % 5 === 3 ? 100 + (i % 6) : land ? wide[i % wide.length] : tall[(i * 5) % tall.length];
    return { x: Math.cos(a) * r, y: Math.sin(a) * r, z: i / N, ar: c.layer >= 100 ? 0.8 : textures.aspects[c.layer], h: 0.85 + rnd(i + 9) * 0.55 };
  });
  let t0 = null, end = false, travel = 0;
  const S = {
    scene, camera, lens: 1,
    begin(t) { t0 = t; },
    toggle(on, s, ctx) { if (on) { end = s.id === 'fine'; if (S.ready) t0 = ctx.t; } },
    update(ctx) {
      const el = ctx.reduced ? 9 : t0 === null ? 0 : ctx.t - t0;
      const isEnd = ctx.section === 'fine';
      const head = ctx.reduced ? 1 : easeInOut(remap(el, 0.15, 2.5)) ;
      writer.set(head, smooth(remap(el, 2.0, 3.3)));
      const H = visH(35, 10), W = H * ctx.aspect;
      const k = Math.min(1, (W * (ctx.mobile ? 0.76 : 0.5)) / 5.0) * (1 + (isEnd ? 0 : ctx.p * 0.35));
      writer.group.scale.setScalar(k);
      writer.group.position.y = isEnd ? H * 0.12 : H * 0.03;
      travel += ctx.dt * (0.028 + Math.min(0.25, Math.abs(ctx.vel) * 1.6));
      const show = isEnd ? 1 : ctx.reduced ? 1 : remap(el, 0.3, 2.6);
      slots.forEach((s, i) => {
        const c = field.cards[i];
        const f = mod(s.z + travel + (isEnd ? 0 : ctx.p * 0.55), 1);
        const z = lerp(-15, 7.2, f);
        // lo spazio si allarga con la profondità: le card nascono dietro la parola ed escono dai bordi
        const sx = ctx.mobile ? 1.7 : 3.5, sy = ctx.mobile ? 2.7 : 2.05;
        const push = s.y * sy < 0.75 && s.y * sy > -0.75 && Math.abs(s.x) < 0.75 ? 1.5 : 1;
        c.p.set(s.x * sx * push, s.y * sy + (s.y > 0 ? 0.35 : -0.35), z);
        c.h = s.h * (ctx.mobile ? 0.72 : 1) * (s.ar > 1 ? 0.72 : 1); c.w = c.h * s.ar;
        c.q.setFromEuler(EUL.set(ctx.pointer.sy * 0.06, -ctx.pointer.sx * 0.08, 0));
        c.alpha = smooth(remap(f, 0.0, 0.22)) * smooth(remap(show * 1.4 - (1 - f) * 0.4, 0, 0.5)) * (1 - smooth(remap(f, 0.94, 1)));
        c.r = 0.012;
      });
      camera.position.x = ctx.pointer.sx * 0.35; camera.position.y = ctx.pointer.sy * 0.22; camera.lookAt(0, 0, 0);
      field.uniforms.uTime.value = ctx.t;
      field.write(camera);
    },
  };
  return S;
}

/* ---------- 2. Torre di nastro ---------- */
export function towerScene({ textures, tall, sdf }) {
  const scene = new THREE.Scene(); scene.background = col(C.paper);
  const camera = cam(30, 12);
  const order = new Float32Array(16);
  for (let i = 0; i < 16; i++) order[i] = i % 5 === 2 ? 100 + ((i * 3) % 6) : tall[(i * 7 + 2) % tall.length];
  const seg = 520;
  const g = new THREE.PlaneGeometry(1, 1, seg, 1);
  const uniforms = {
    uTime: { value: 0 }, uRoll: { value: 0 }, uTex: { value: textures.texture }, uSdf: { value: sdf.texture }, uSA: { value: sdf.aspect }, uOrder: { value: order },
    uC0: { value: col(C.blue) }, uC1: { value: col(C.red) }, uInk: { value: col(C.ink) }, uPaper: { value: col(C.paper) }, uOpen: { value: 0 },
  };
  const TURNS = 5.5, R = 2.05, PITCH = 1.92, BAND = 1.86, TILES = 48;
  const m = new THREE.ShaderMaterial({
    uniforms, side: THREE.DoubleSide,
    vertexShader: /* glsl */`varying vec2 vUv; varying float vD; uniform float uTime, uRoll, uOpen;
      void main() { vUv = uv; float u = uv.x - 0.5; float a = u * ${(TURNS * TAU).toFixed(4)} + uRoll;
        float r = ${R.toFixed(2)} * (1.0 + 0.10 * sin(u * 21.0 + uTime * 0.6)) + uOpen * abs(u) * 5.0;
        float lean = sin(a + 0.6) * 0.1;
        vec3 p = vec3(sin(a) * r, u * ${(TURNS * PITCH).toFixed(3)} * (1.0 + uOpen * 0.5) + (uv.y - 0.5) * ${BAND.toFixed(3)}, cos(a) * r);
        p.xz *= 1.0 + (uv.y - 0.5) * lean;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */`precision highp float; precision highp sampler2DArray;
      uniform sampler2DArray uTex; uniform sampler2D uSdf; uniform float uTime, uSA; uniform float uOrder[16]; uniform vec3 uC0, uC1, uInk, uPaper; varying vec2 vUv; varying float vD;
      ${SDF_GLSL}
      ${LIVE_GLSL}
      void main() {
        const float E = 0.135; float v = vUv.y;
        float arc = ${(TURNS * TAU * R).toFixed(3)};
        float run = vUv.x * ${TILES.toFixed(1)} + uTime * 0.28;
        int k = int(mod(floor(run), 16.0)); float fx = fract(run);
        float layer = 0.0; for (int i = 0; i < 16; i++) if (i == k) layer = uOrder[i];
        vec3 c;
        if (v < E || v > 1.0 - E) { // bordi neri con il testo che corre
          float ev = v < E ? v / E : (v - 1.0 + E) / E;
          float w = ${(BAND * 0.135).toFixed(4)};
          float s = vUv.x * arc / (w * uSA) + uTime * (v < E ? 0.12 : -0.12);
          c = mix(uInk, uPaper, sdfText(uSdf, vec2(s, ev), 0.0));
          if (!gl_FrontFacing) c = uInk * 1.4;
        } else {
          vec2 q = vec2(fx, (v - E) / (1.0 - 2.0 * E));
          float tileAR = (arc / ${TILES.toFixed(1)}) / ${(BAND * 0.73).toFixed(4)};
          q.x = 0.5 + (q.x - 0.5) * min(1.0, tileAR / 0.8); q.y = 0.5 + (q.y - 0.5) * min(1.0, 0.8 / tileAR);
          c = layer > 99.5 ? live(int(layer - 99.9), q, 1.0) : texture(uTex, vec3(q, layer)).rgb;
          if (!gl_FrontFacing) { // interno: metà ombra, metà campiture dei due colori
            c = mod(float(k), 4.0) < 0.5 ? uC1 * 0.75 : mod(float(k), 4.0) < 1.5 ? uC0 * 0.6 : c * 0.16;
          }
        }
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false;
  const group = new THREE.Group(); group.add(mesh); scene.add(group);
  return {
    scene, camera,
    setText(s) { uniforms.uSdf.value = s.texture; uniforms.uSA.value = s.aspect; },
    update(ctx) {
      const run = ctx.p + ctx.enter * 0.35 - 0.35;
      uniforms.uTime.value = ctx.t;
      uniforms.uRoll.value = ctx.t * 0.16 + run * 3.6;
      uniforms.uOpen.value = smooth(ctx.exit) * 0.9;
      group.rotation.set(0.16 + ctx.pointer.sy * 0.08, ctx.pointer.sx * 0.15, -0.36);
      group.position.set(ctx.mobile ? 0.15 : 1.5, lerp(1.4, -1.6, ctx.p) + (ctx.mobile ? 0.9 : 0), 0);
      camera.position.z = lerp(ctx.mobile ? 15 : 12.4, ctx.mobile ? 12.5 : 9.6, smooth(ctx.p));
    },
  };
}

/* ---------- 3. La tua parola: anelli, bandiera, toro, barra, tunnel ---------- */
export function wordScene({ sdf }) {
  const scene = new THREE.Scene(); scene.background = col(C.red);
  const camera = cam(32, 11);
  const strip = new KineticStrip({ lanes: 6, segments: isMobile ? 180 : 280, across: 6, sdf });
  const group = new THREE.Group(); group.add(strip.mesh); scene.add(group);
  const looks = [
    { id: SHAPES.rings, bg: C.red, front: C.ink, fi: C.paper, back: C.red, bi: C.ink, varied: 0, rot: [0, 0, 0], z: 11, zm: 21, haze: [60, 70], y: 0 },
    { id: SHAPES.flag, bg: C.ink, front: C.paper, fi: C.ink, back: C.blue, bi: C.paper, varied: 0, rot: [0.12, -0.42, -0.16], z: 9.6, zm: 17.5, haze: [60, 70], y: 0.25 },
    { id: SHAPES.torus, bg: C.paper, front: C.red, fi: C.ink, back: C.ink, bi: C.paper, varied: 0, rot: [-0.85, 0.35, 0.25], z: 9.6, zm: 18.5, haze: [60, 70], y: 0.3 },
    { id: SHAPES.bar, bg: C.blue, front: C.paper, fi: C.ink, back: C.ink, bi: C.paper, varied: 1, rot: [0.1, -0.3, 0.72], z: 8.6, zm: 12.5, haze: [60, 70], y: 0 },
    { id: SHAPES.tunnel, bg: C.ink, front: C.ink, fi: C.paper, back: C.ink, bi: C.paper, varied: 0, rot: [0, 0, 0], z: 6.4, zm: 7.4, haze: [5, 13], y: 0 },
  ];
  const u = strip.uniforms;
  [C.yellow, C.paper, C.red, C.yellow, C.paper, C.red, C.paper].forEach((h, i) => u.uLane.value[i].set(h));
  const A = new THREE.Color(), B = new THREE.Color();
  const mixC = (out, a, b, m) => out.copy(A.set(a)).lerp(B.set(b), m);
  const stops = [0.06, 0.2, 0.3, 0.44, 0.54, 0.67, 0.76, 0.88]; // inizio e fine delle quattro trasformazioni
  let spin = 0, vel = 0, scroll = 0;
  return {
    scene, camera, shape: 0,
    setText(s) { strip.setText(s); },
    drag(dx) { vel += dx * 0.006; },
    resize(ctx) { u.uGrid.value.set(ctx.mobile ? 3.0 : 3.7, ctx.mobile ? 3.4 : 3.05); u.uCols.value = ctx.mobile ? 2 : 3; },
    update(ctx) {
      const p = ctx.p;
      let i = 0, m = 0;
      for (let k = 0; k < 4; k++) { if (p >= stops[k * 2 + 1]) { i = k + 1; m = 0; } else if (p > stops[k * 2]) { i = k; m = remap(p, stops[k * 2], stops[k * 2 + 1]); break; } }
      const a = looks[i], b = looks[Math.min(4, i + 1)];
      this.shape = m > 0.5 ? i + 1 : i;
      if (ctx.reduced) m = m > 0.5 ? 1 : 0;
      strip.morph(a.id, b.id, m);
      // i colori staccano di netto: sfumandoli, testo e fondo passerebbero dallo stesso grigio
      const e = smooth(m), ce = m > 0.5 ? 1 : 0;
      mixC(scene.background, a.bg, b.bg, ce);
      mixC(u.uFront.value, a.front, b.front, ce); mixC(u.uFrontInk.value, a.fi, b.fi, ce);
      mixC(u.uBack.value, a.back, b.back, ce); mixC(u.uBackInk.value, a.bi, b.bi, ce);
      u.uHaze.value.copy(scene.background);
      u.uHazeNear.value = lerp(a.haze[0], b.haze[0], e * e); u.uHazeFar.value = lerp(a.haze[1], b.haze[1], e * e);
      u.uVaried.value = lerp(a.varied, b.varied, ce);
      vel *= Math.pow(0.05, ctx.dt); spin += vel * ctx.dt * 6;
      scroll += ctx.dt * 0.1 + ctx.vel * 0.5;
      u.uTime.value = ctx.t; u.uScroll.value = scroll;
      u.uTwist.value = Math.sin(ctx.t * 0.4) * 0.2 + ctx.pointer.sy * 0.2;
      u.uWave.value = 0.1; u.uWeight.value = 0.01;
      const free = i === 4 || (i === 3 && m > 0.6) ? 1 - e : 1;
      const tun = i === 4 ? 1 : i === 3 ? e : 0;
      group.rotation.set(lerp(a.rot[0], b.rot[0], e) - ctx.pointer.sy * 0.12, lerp(a.rot[1], b.rot[1], e) + ctx.pointer.sx * 0.22 * (1 - tun * 0.6) + spin * free, lerp(a.rot[2], b.rot[2], e) + tun * spin);
      const side = ctx.mobile ? 0 : 1;
      group.position.x = side * lerp([0, 0.7, 1.1, 0, 0][i], [0, 0.7, 1.1, 0, 0][Math.min(4, i + 1)], e);
      group.position.y = lerp(a.y, b.y, e) + (ctx.mobile ? visH(32, lerp(a.zm, b.zm, e)) * 0.11 * (1 - tun) : 0); // sopra la targhetta
      // uscita: si entra nel tunnel
      const go = smooth(remap(p, 0.9, 1)) * 2.2 + ctx.exit * 5.2;
      camera.position.z = lerp(ctx.mobile ? a.zm : a.z, ctx.mobile ? b.zm : b.z, e) - go;
    },
  };
}

/* ---------- 4. Scia di foto con profondità di campo ---------- */
export function trailScene({ textures, tall, wide }) {
  const scene = new THREE.Scene(); scene.background = col(C.red);
  const camera = cam(32, 10);
  const N = 22;
  const field = new CardField({ count: N, textures, colors: { tint: '#ff6a70' } });
  scene.add(field.mesh);
  field.cards.forEach((c, i) => { c.layer = i % 4 === 2 ? wide[i % wide.length] : tall[(i * 3) % tall.length]; });
  // percorso: nasce in alto a destra lontano, scende sfocando verso la camera, risale a fuoco dietro il titolo
  const pts = (m) => (m
    ? [[1.1, 3.4, -7], [1.25, 1.6, -5], [1.15, -0.2, -2.4], [0.75, -1.9, 0.6], [0.0, -1.7, 2.0], [-0.45, 0.1, 1.2], [-0.6, 1.7, 0.4], [-0.8, 4.2, -0.6]]
    : [[2.3, 4.4, -8], [3.3, 2.1, -5.5], [3.5, 0.0, -2.6], [2.9, -1.75, 0.8], [1.0, -1.75, 2.0], [-0.95, -0.55, 1.6], [-2.1, 0.95, 0.8], [-3.0, 3.9, -0.6]]);
  let curve;
  return {
    scene, camera,
    resize(ctx) { curve = new THREE.CatmullRomCurve3(pts(ctx.mobile).map((p) => new THREE.Vector3(...p))); },
    update(ctx) {
      field.cards.forEach((c, i) => {
        const f = mod(i / N + ctx.t * 0.022 + ctx.p * 0.62 + ctx.enter * 0.12, 1);
        curve.getPoint(f, c.p);
        const ar = textures.aspects[c.layer];
        c.h = (ctx.mobile ? 1.05 : 1.55) * (ar > 1 ? 0.68 : 1); c.w = c.h * ar;
        c.r = 0;
        c.alpha = smooth(remap(f, 0, 0.1)) * (1 - smooth(remap(f, 0.92, 1)));
        c.blur = clamp01(1 - Math.abs(f - 0.5) / 0.16) * 0.9 + (1 - smooth(remap(f, 0, 0.3))) * 0.1;
        c.tint = 1 - smooth(remap(f, 0.16, 0.42));
        c.bend = 0.12;
        c.q.setFromEuler(EUL.set(0, lerp(-0.35, 0.28, f) + ctx.pointer.sx * 0.1, ctx.vel * 0.8));
      });
      camera.position.set(ctx.pointer.sx * 0.3, ctx.pointer.sy * 0.2, 10); camera.lookAt(0, 0, 0);
      field.write(camera);
    },
  };
}

/* ---------- 5. Galleria: un solo video, dieci lavori, lo scroll sceglie il fotogramma ---------- */
export function reelScene({ video, thumbs, count, frames, ratio = 16 / 9 }) {
  const scene = new THREE.Scene(); scene.background = col(C.ink);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const tex = new THREE.Texture(video);
  tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = tex.magFilter = THREE.LinearFilter;
  const uniforms = { uTex: { value: tex }, uPoster: { value: thumbs[0] }, uHas: { value: 0 }, uAspect: { value: 1.6 }, uRatio: { value: ratio }, uPosterRatio: { value: 16 / 9 }, uZoom: { value: 0 }, uMouse: { value: new THREE.Vector2() } };
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D uTex, uPoster; uniform float uHas, uAspect, uRatio, uPosterRatio, uZoom; uniform vec2 uMouse; varying vec2 vUv;
      void main() { vec2 q = vUv - 0.5; float a = uRatio, z = 0.985 - uZoom * 0.05, sh = 0.0;
        if (uAspect < 1.0) { // schermo verticale: inquadratura quadrata, e i bordi si stirano fino in cima e in fondo
          q.x /= a; q.y = (q.y - 0.07) / uAspect; sh = max(0.0, abs(q.y) - 0.5); q.y = clamp(q.y, -0.499, 0.499);
        } else { if (uAspect > a) q.y *= a / uAspect; else q.x *= uAspect / a; }
        q = q * z + uMouse * 0.006;
        vec2 pq = q; if (uPosterRatio < a) pq.y *= uPosterRatio / a; else pq.x *= a / uPosterRatio;
        vec3 c = uHas > 0.5 ? texture2D(uTex, q + 0.5).rgb : texture2D(uPoster, pq + 0.5).rgb;
        c *= sh > 0.0 ? 0.62 * exp(-sh * 2.6) : 1.0;
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  })));
  let want = 0, active = -1, near = false;
  const fps = 24;
  // three legge width/height dell'elemento per riservare la texture: su un <video> vanno scritti a mano
  video.addEventListener('loadedmetadata', () => { video.width = video.videoWidth; video.height = video.videoHeight; });
  const up = () => { if (video.readyState >= 2 && video.width) { tex.needsUpdate = true; uniforms.uHas.value = 1; S.shown = S.wantItem; } };
  video.addEventListener('seeked', up); video.addEventListener('loadeddata', up);
  const S = {
    scene, camera, active: 0, onItem: null, shown: 0, wantItem: 0,
    load() { if (!near) { near = true; video.preload = 'auto'; video.load(); } },
    resize(ctx) { uniforms.uAspect.value = ctx.aspect; camera.aspect = 1; },
    update(ctx) {
      const f = clamp01(ctx.p) * (count - 0.001);
      const i = Math.floor(f), local = f - i;
      // ogni lavoro ha 36 fotogrammi contigui: lo scroll li percorre e poi stacca sul lavoro dopo
      want = (i * frames + Math.min(frames - 2, 1 + Math.floor(local * (frames - 2)))) / fps + 0.004;
      S.wantItem = i;
      if (near && video.readyState >= 1 && !video.seeking && Math.abs(video.currentTime - want) > 0.03) video.currentTime = want;
      if (i !== active) { active = S.active = i; uniforms.uPoster.value = thumbs[i]; S.onItem && S.onItem(i); }
      uniforms.uZoom.value = local; uniforms.uMouse.value.set(ctx.pointer.sx, ctx.pointer.sy);
    },
  };
  return S;
}

/* ---------- 6. Stelle filanti ---------- */
export function ribbonScene() {
  const scene = new THREE.Scene(); scene.background = col(C.ink);
  const camera = cam(32, 10.4);
  const sdf = textSDF('CONTINUA A SCORRERE', { font: WIDE, fill: 0.62, gap: 0.7 });
  const strip = new KineticStrip({ lanes: 7, segments: isMobile ? 260 : 420, across: 2, gradient: true, sdf });
  const u = strip.uniforms;
  ['#ffc531', '#ff8a2a', '#ff3b47', '#f22f86', '#a82bdc', '#5b3cff', '#3461ff'].forEach((h, i) => u.uLane.value[i].set(h));
  u.uFrontInk.value.set('#08060a'); u.uFlow.value = 0; u.uWave.value = 0.02; u.uWeight.value = 0;
  strip.morph(SHAPES.streamers, SHAPES.streamers, 0);
  const group = new THREE.Group(); group.add(strip.mesh); scene.add(group);
  let s = 0;
  return {
    scene, camera,
    update(ctx) {
      s -= ctx.dt * 0.1 + Math.abs(ctx.vel) * 0.7;
      u.uTime.value = ctx.t + ctx.p * 5; u.uScroll.value = s;
      const sc = ctx.mobile ? 0.82 : 1.12;
      group.scale.set(sc, sc * (ctx.mobile ? 1.28 : 1.02), sc);
      group.position.x = lerp(1.4, -1.4, ctx.p);
      group.rotation.set(ctx.pointer.sy * 0.08, ctx.pointer.sx * 0.12, -0.05);
      camera.position.z = 10.4 - smooth(ctx.p) * 0.8;
    },
  };
}

/* ---------- 7. Testo in orbita attorno ai due bottoni ---------- */
export function buttonScene({ renderer }) {
  const env = studioEnvironment(renderer, {
    top: '#ffffff', horizon: '#b9bcc6', bottom: '#3a3436',
    panels: [
      { pos: [-3, 7, 4], rot: [Math.PI / 2, 0, 0], size: [7, 3], color: '#ffffff', intensity: 7 },
      { pos: [-8, 2, 3], rot: [0, Math.PI / 2, 0], size: [2, 7], color: '#ffffff', intensity: 5 },
      { pos: [8, 1, 1], rot: [0, -Math.PI / 2, 0], size: [1.4, 7], color: '#ffffff', intensity: 3.5 },
    ],
  }).texture;
  const lathe = (p) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), 96);
  const arc = (cx, cy, r, a0, a1, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
  const Q = Math.PI / 2;
  // corpo e calotta torniti, tutti i bordi raccordati
  const bodyGeo = lathe([[0.001, -0.62], ...arc(1.36, -0.5, 0.12, -Q, 0), ...arc(1.36, 0.02, 0.12, 0, Q), ...arc(1.2, 0.04, 0.1, Q, Math.PI), [1.1, -0.3], [0.001, -0.3]]);
  const capGeo = lathe([[0.001, -0.4], [1.05, -0.4], ...arc(0.83, 0.3, 0.22, 0, Q, 18), [0.6, 0.5], [0.4, 0.475], [0.2, 0.46], [0.001, 0.455]].map(([x, y]) => [x, y]));
  capGeo.computeVertexNormals(); bodyGeo.computeVertexNormals();
  const make = (wall, floor, cap, body, text, inkHex) => {
    const scene = new THREE.Scene(); scene.environment = env; scene.environmentIntensity = 0.62;
    const camera = cam(30, 10);
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, uniforms: { uWall: { value: col(wall) }, uFloor: { value: col(floor) }, uAspect: { value: 1.6 }, uSh: { value: new THREE.Vector3(0.12, -0.62, 1) }, uHz: { value: isMobile ? -0.3 : -0.5 } },
      vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = vec4(position.xy, 1.0, 1.0); }',
      fragmentShader: `uniform vec3 uWall, uFloor, uSh; uniform float uAspect, uHz; varying vec2 vP;
        void main() { float h = smoothstep(uHz - 0.005, uHz + 0.005, vP.y); vec2 p = vec2(vP.x * uAspect, vP.y);
          vec3 w = uWall * (0.8 + 0.28 * exp(-dot(p - vec2(-0.2, 0.25), p - vec2(-0.2, 0.25)) * 0.8));
          vec3 f = uFloor * (0.92 + 0.35 * smoothstep(uHz, -1.0, vP.y) * exp(-p.x * p.x * 0.7));
          vec2 s = (p - uSh.xy) / vec2(uAspect < 1.0 ? 0.3 : 0.62, uAspect < 1.0 ? 0.045 : 0.085); f *= 1.0 - 0.62 * exp(-dot(s, s) * 1.1) * uSh.z;
          gl_FragColor = vec4(mix(f, w, h), 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    bg.frustumCulled = false; bg.renderOrder = -10; scene.add(bg);
    const g = new THREE.Group(); scene.add(g);
    const mBody = new THREE.MeshPhysicalMaterial({ color: col(body), roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.12 });
    const mCap = new THREE.MeshPhysicalMaterial({ color: col(cap), roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.05 });
    const b = new THREE.Mesh(bodyGeo, mBody), c = new THREE.Mesh(capGeo, mCap);
    g.add(b, c);
    const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(-3, 5, 5); scene.add(key);
    const strip = new KineticStrip({ lanes: 1, segments: 240, across: 1, cut: true, sdf: textSDF(text, { font: WIDE, fill: 0.7, gap: 0.5 }) });
    strip.morph(SHAPES.orbit, SHAPES.orbit, 0);
    strip.uniforms.uFrontInk.value.set(inkHex); strip.uniforms.uBackInk.value.set(inkHex); strip.uniforms.uFlow.value = 0; strip.uniforms.uWave.value = 0.05;
    const holder = new THREE.Group(); holder.add(strip.mesh); scene.add(holder);
    return { scene, camera, g, c, bg, strip, holder, press: 0, pv: 0, boost: 0, s: 0 };
  };
  const panels = [
    make('#ff3b47', '#ff5a4c', '#1740f0', '#101014', 'PREMI IL BLU *', '#ffffff'),
    make('#2b55f5', '#3d6bff', '#f0101f', '#101014', 'PREMI IL ROSSO *', '#ffffff'),
  ];
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
  let split = 0, hold = -1;
  const hit = (nx, ny) => {
    const i = split > 0.5 ? 1 : 0, P = panels[i];
    ray.setFromCamera(v2.set(nx + (i ? (1 - split) * -2 : split * 2), ny), P.camera);
    return ray.intersectObjects([P.c, P.g.children[0]]).length ? i : -1;
  };
  return {
    scene: panels[0].scene, camera: panels[0].camera, panels, hit,
    down(nx, ny) { hold = hit(nx, ny); if (hold >= 0) panels[hold].boost = 1; return hold >= 0; },
    up() { hold = -1; },
    update(ctx) {
      split = easeInOut(remap(ctx.p, 0.4, 0.68));
      const H = visH(30, 10), W = H * ctx.aspect;
      panels.forEach((P, i) => {
        P.camera.aspect = ctx.aspect; P.camera.updateProjectionMatrix();
        const k = Math.min(1, W / (ctx.mobile ? 4.7 : 5.4));
        const t = ctx.t + i * 1.7;
        // molla: il bottone scende di scatto e torna su con un piccolo rimbalzo
        const target = hold === i ? 1 : 0;
        P.pv += ((target - P.press) * 420 - P.pv * 22) * ctx.dt; P.press += P.pv * ctx.dt;
        P.boost *= Math.pow(0.18, ctx.dt);
        P.c.position.y = -0.27 * clamp01(P.press) - 0.02 * P.press;
        const y = Math.sin(t * 1.1) * 0.08 + (ctx.mobile ? 0.5 : 0.2);
        P.g.scale.setScalar(k * (ctx.mobile ? 1 : 1.08)); P.g.position.set(ctx.mobile ? 0 : 0.35, y, 0);
        P.g.rotation.set(0.72 + Math.sin(t * 0.7) * 0.05 - ctx.pointer.sy * 0.15, 0, -0.34 + Math.sin(t * 0.5) * 0.04 - ctx.pointer.sx * 0.12);
        P.holder.position.copy(P.g.position); P.holder.scale.setScalar(k * (1 + P.boost * 0.1));
        P.holder.rotation.set(ctx.pointer.sy * 0.1, 0, 0);
        P.s -= ctx.dt * (0.16 + P.boost * 1.6) + ctx.vel * 0.4;
        const u = P.strip.uniforms;
        u.uTime.value = ctx.t; u.uScroll.value = P.s; u.uWave.value = 0.05 + P.boost * 0.1;
        u.uHazeNear.value = 9.4; u.uHazeFar.value = 11.2;
        u.uReveal.value = i === 0 ? smooth(remap(ctx.enter, 0.6, 1)) : smooth(remap(ctx.p, 0.6, 0.78));
        P.bg.material.uniforms.uAspect.value = ctx.aspect;
        P.bg.material.uniforms.uSh.value.set(ctx.mobile ? 0.05 : 0.2, ctx.mobile ? -0.44 : -0.68, 1 - (y - 0.2) * 0.6);
      });
    },
    render(renderer, rt) { // due pannelli affiancati che scorrono: stessa tela, due viewport
      const w = rt.width, h = rt.height, x = Math.round(split * w);
      renderer.setRenderTarget(rt); rt.scissorTest = true;
      const draw = (P, vx, sx, sw) => { if (sw <= 0) return; rt.viewport.set(vx, 0, w, h); rt.scissor.set(sx, 0, sw, h); renderer.setRenderTarget(rt); renderer.render(P.scene, P.camera); };
      draw(panels[0], -x, 0, w - x); draw(panels[1], w - x, w - x, x);
      rt.scissorTest = false; rt.viewport.set(0, 0, w, h); rt.scissor.set(0, 0, w, h);
    },
  };
}

/* ---------- 8. Quadrettatura per le pillole ---------- */
export function gridScene() {
  const scene = new THREE.Scene(); const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const uniforms = { uC: { value: col(C.yellow) }, uL: { value: col('#e09f10') }, uRes: { value: new THREE.Vector2(1, 1) }, uM: { value: new THREE.Vector2() }, uKick: { value: 0 }, uTime: { value: 0 }, uPush: { value: 0 } };
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform vec3 uC, uL; uniform vec2 uRes, uM; uniform float uKick, uPush; varying vec2 vUv;
      float line(float x, float w) { float d = abs(fract(x - 0.5) - 0.5) / fwidth(x); return 1.0 - smoothstep(w - 0.5, w + 0.5, d); }
      void main() { vec2 p = (vUv - 0.5) * uRes; vec2 m = p - uM * uRes * 0.5; float d = length(m);
        p -= m / (d + 60.0) * 34.0 * exp(-d * d / 22000.0); // la griglia si gonfia sotto il puntatore
        float dc = length(p); p -= p / (dc + 40.0) * uKick * 16.0 * sin(clamp(dc / 130.0, 0.0, 9.0)) * exp(-dc / 420.0);
        p.y += uPush;
        vec2 g = p / 26.0; float a = max(line(g.x, 0.6), line(g.y, 0.6)) * 0.55;
        vec2 G = p / 130.0; a = max(a, max(line(G.x, 0.9), line(G.y, 0.9)));
        gl_FragColor = vec4(mix(uC, uL, a), 1.0);
        #include <colorspace_fragment>
      }`,
  })));
  return {
    scene, camera, kick() { uniforms.uKick.value = 1; },
    update(ctx) { uniforms.uRes.value.set(ctx.w, ctx.h); uniforms.uM.value.set(ctx.pointer.sx, ctx.pointer.sy); uniforms.uKick.value *= Math.pow(0.02, ctx.dt); uniforms.uPush.value = ctx.p * 160; },
  };
}

/* ---------- 9. Le card: carosello, coriandoli, tamburo, volo ---------- */
export function deckScene({ textures, tall, wide }) {
  const scene = new THREE.Scene(); scene.background = col(C.paper);
  const camera = cam(35, 11);
  const N = isMobile ? 110 : 190;
  const field = new CardField({ count: N, textures });
  field.mesh.renderOrder = 3; scene.add(field.mesh);
  const LINE = '700 {s}px "Mona Sans"';
  const mkText = (s, color, block) => new TextPlane({ sdf: textSDF(s, { font: LINE, size: 176, fill: 0.5, gap: 0.3, radius: 14, tracking: -0.035, align: 'text' }), height: 1.45, color, block });
  const l1 = mkText('Nuovi', C.ink, C.red);
  const l2 = [mkText('nastri', C.ink, C.blue), mkText('caroselli', C.ink, C.blue), mkText('testi in 3D', C.ink, C.blue)];
  const texts = new THREE.Group(); texts.add(l1.mesh, ...l2.map((l) => l.mesh)); scene.add(texts);
  const A = makeCard(), B = makeCard(), D = makeCard(), F = makeCard(), T = makeCard();
  const layers = field.cards.map((_, i) => (i % 4 === 1 ? 100 + ((i >> 2) % 6) : i % 7 === 5 ? wide[i % wide.length] : tall[(i * 5 + 1) % tall.length]));
  const ar = (l) => (l >= 100 ? 0.8 : textures.aspects[l]);
  const bg0 = col(C.paper), bg1 = col(C.ink);
  const RING = 12, STACK = 9;
  let fly = 0, W = 1, H = 1, k = 1, kick = 0;
  const carousel = (c, i, ctx) => {
    c.alpha = 0; c.h = 0.02; c.w = 0.016; c.p.set(0, -0.2, -1); c.q.identity(); c.bend = 0; c.blur = 0; c.tint = 0; c.r = 0;
    if (i >= RING) return;
    const R = ctx.mobile ? 2.7 : 4.5;
    const a = (i / RING) * TAU + ctx.t * 0.16 + ctx.p * 7 + ctx.pointer.sx * 0.1;
    const cos = Math.cos(a), sin = Math.sin(a);
    c.p.set(sin * R, -0.55, cos * R - 1.4);
    // le card sul fondo mostrano sempre il dritto: si girano quando sono di taglio
    const back = cos < -0.12;
    c.q.setFromEuler(EUL.set(0, a + (back ? Math.PI : 0), 0));
    c.bend = (back ? -1 : 1) / R;
    c.h = ctx.mobile ? 1.45 : 2.05; c.w = c.h * 0.8; c.r = 0;
    c.alpha = lerp(0.42, 1, smooth(remap(cos, -0.5, 0.35)));
  };
  const burst = (c, i, ctx, e) => {
    c.bend = 0; c.blur = 0; c.tint = 0; c.r = 0; c.q.identity(); c.alpha = 1;
    if (i < STACK) { // al centro un mazzetto che si rimescola: ogni card a turno passa davanti
      const f = mod(i / STACK + ctx.t * 0.13 + ctx.p * 1.4, 1);
      const a = i * 2.39996, d = Math.sin(f * Math.PI);
      const r = (1 - d) * (ctx.mobile ? 1.0 : 1.7) + 0.25;
      c.p.set(Math.cos(a) * r, Math.sin(a) * r * 0.75, d * 1.4 - 0.5);
      c.h = lerp(0.35, ctx.mobile ? 1.7 : 2.5, d * d); c.alpha = smooth(remap(d, 0.02, 0.25));
    } else { // coriandoli su tutto lo schermo
      const x = (rnd(i) - 0.5) * W * 1.12, y = (rnd(i + 500) - 0.5) * H * 1.16;
      const o = easeOut(e);
      const dr = ctx.t * 0.05 + i;
      c.p.set(x * o + Math.sin(dr) * 0.06, y * o + Math.cos(dr * 1.3) * 0.06 - 0.2 * (1 - o), rnd(i + 90) * 0.5);
      c.p.x += ctx.pointer.sx * 0.25 * (0.4 + rnd(i + 90)); c.p.y += ctx.pointer.sy * 0.2 * (0.4 + rnd(i + 90));
      c.h = lerp(0.13, 0.3, rnd(i + 30) ** 4) * (ctx.mobile ? 0.75 : 1);
      c.q.setFromEuler(EUL.set(0, 0, Math.sin(dr * 2 + i) * 0.35));
    }
  };
  const drum = (c, i, ctx) => {
    c.bend = 0; c.blur = 0; c.tint = 0; c.alpha = 1;
    const cols = ctx.mobile ? 1 : 3, per = ctx.mobile ? 8 : 6;
    if (i >= cols * per) { c.p.set((rnd(i) - 0.5) * W * 1.5, (rnd(i + 500) - 0.5) * H * 1.5, -2); c.h = 0.001; c.q.identity(); c.alpha = 0; return; }
    const cx = i % cols, n = Math.floor(i / cols);
    const step = ctx.mobile ? 1.6 : 2.2, span = per * step;
    const dir = cx === 1 || cols === 1 ? 1 : -1;
    const y = mod(n * step + dir * (ctx.t * 0.32 + ctx.p * 26) + cx * 0.9, span) - span / 2;
    // più la card si allontana dal centro più si ribalta: ai lati si vede di taglio, poi dal retro
    const a = -(y / step) * 1.42;
    c.p.set((cx - (cols - 1) / 2) * 3.45, y * 0.86, Math.cos(Math.min(Math.PI, Math.abs(a))) * 0.7 - 0.6);
    EUL.set(a, 0, -0.07 + cx * 0.05); c.q.setFromEuler(EUL);
    c.h = ctx.mobile ? 2.0 : 2.3; c.r = 0.13;
  };
  const flight = (c, i, ctx) => {
    c.bend = 0; c.tint = 0; c.r = 0; c.q.identity();
    const M = ctx.mobile ? 34 : 54;
    if (i >= M) { c.alpha = 0; c.h = 0.001; c.p.set(0, 0, -20); return; }
    const f = mod(i / M + fly, 1);
    const a = i * 2.39996, r = 0.35 + 0.65 * Math.sqrt(rnd(i + 70));
    c.p.set(Math.cos(a) * r * (ctx.mobile ? 2.3 : 4.6), Math.sin(a) * r * (ctx.mobile ? 3.6 : 2.9), lerp(-34, 10, f));
    c.h = 1.5 + rnd(i + 44) * 0.8; c.alpha = smooth(remap(f, 0.05, 0.5)) * (1 - smooth(remap(f, 0.965, 1)));
    c.blur = smooth(remap(f, 0.86, 1)) * 0.45;
  };
  return {
    scene, camera, stage: 0,
    resize(ctx) { H = visH(35, 11); W = H * ctx.aspect; },
    update(ctx) {
      const p = ctx.p;
      fly += ctx.dt * 0.022 + Math.max(0, ctx.vel) * 0.1;
      const T1 = [0.25, 0.36], T2 = [0.5, 0.6], T3 = [0.74, 0.83];
      this.stage = p < 0.3 ? 0 : p < 0.55 ? 1 : p < 0.79 ? 2 : 3;
      for (let i = 0; i < N; i++) {
        const c = field.cards[i], st = rnd(i + 200) * 0.35;
        const e = (T0) => { const v = remap(p, T0[0], T0[1]); return ctx.reduced ? (v > 0.5 ? 1 : 0) : clamp01(v * 1.35 - st); };
        const e1 = e(T1), e2 = easeInOut(e(T2)), e3 = easeInOut(e(T3));
        let s;
        if (e1 <= 0) { carousel(A, i, ctx); s = A; }
        else if (e2 <= 0) { carousel(A, i, ctx); burst(B, i, ctx, e1); s = lerpCard(T, A, B, i < RING ? easeInOut(e1) : 1); }
        else if (e3 <= 0) { burst(B, i, ctx, 1); drum(D, i, ctx); s = lerpCard(T, B, D, e2); s.p.z += Math.sin(e2 * Math.PI) * 1.2; }
        else { drum(D, i, ctx); flight(F, i, ctx); s = lerpCard(T, D, F, e3); }
        c.p.copy(s.p); c.q.copy(s.q); c.h = s.h; c.bend = s.bend; c.r = s.r; c.alpha = s.alpha; c.blur = s.blur; c.tint = 0;
        c.layer = layers[i];
        // nel carosello e nel tamburo il formato è uguale per tutte, altrove ognuna ha il suo
        const a0 = ar(layers[i]);
        const uni = Math.max(1 - smooth(e1), smooth(e2) * (1 - smooth(e3)));
        const target = e2 > 0 ? 1.22 : 0.8;
        c.w = c.h * lerp(a0, target, uni);
      }
      // parole: "Nuovi" resta, la seconda riga si ribalta, poi il cursore a blocchi cancella tutto
      const vis = p < 0.36;
      texts.visible = vis;
      if (vis) {
        const y0 = 0.62, y1 = -0.28; const s = ctx.mobile ? 0.62 : 1.12;
        texts.scale.setScalar(s); texts.position.set(0, 0.45, -1.4);
        l1.mesh.position.y = y0; l1.uniforms.uErase.value = remap(p, 0.225, 0.262);
        const cuts = [0, 0.075, 0.15];
        l2.forEach((l, i) => {
          const inn = i === 0 ? 1 : easeOut(remap(p, cuts[i], cuts[i] + 0.018));
          const out = i === 2 ? 0 : smooth(remap(p, cuts[i + 1] - 0.014, cuts[i + 1]));
          l.mesh.position.y = y1; l.mesh.visible = inn > 0.001 && out < 0.999;
          l.uniforms.uFlip.value = Math.max(0.02, inn * (1 - out)); l.uniforms.uFrom.value = out > 0 ? -1 : 1;
          if (i === 2) l.uniforms.uErase.value = remap(p, 0.24, 0.285);
        });
      }
      const lift = 1 - smooth(remap(p, 0.26, 0.36));
      camera.position.set(ctx.pointer.sx * 0.4 * (1 - lift), lift * 2.5 + ctx.pointer.sy * 0.25, 11 + lift * (ctx.mobile ? 2.2 : 0));
      camera.lookAt(0, lift * 0.1, 0);
      const dark = smooth(remap(p, 0.815, 0.885));
      scene.background.copy(bg0).lerp(bg1, dark);
      field.uniforms.uTime.value = ctx.t;
      field.write(camera);
    },
  };
}
