// GRAVITY — Zero-G Showroom · effetti speciali interattivi
// Pass di post-processing scritto a mano (lente gravitazionale, onda d'urto, aberrazione cromatica),
// sintetizzatore Web Audio, pavimento di luce, buco nero, scie dei lanci e fisica delle scarpe.
import * as THREE from 'three';

const V3 = THREE.Vector3;

/* ================================================================== colorway concept (in ispezione) */
// hue: rotazione di tinta delle parti sature · tint: rgb + quantità per le parti neutre (bianchi, neri, grigi)
export const COLORWAYS = [
  [
    { name: 'Originale', hue: 0, tint: [1, 1, 1, 0] },
    { name: 'Infrarosso', hue: 2.55, tint: [1, 0.86, 0.8, 0.25] },
    { name: 'Acido', hue: -1.9, tint: [0.86, 1, 0.62, 0.45] },
    { name: 'Notte', hue: 0.35, tint: [0.06, 0.08, 0.2, 0.9] },
  ],
  [
    { name: 'Originale', hue: 0, tint: [1, 1, 1, 0] },
    { name: 'Cobalto', hue: -2.6, tint: [0.75, 0.8, 1, 0.2] },
    { name: 'Volt', hue: 1.15, tint: [1, 1, 1, 0] },
    { name: 'Ghiaccio', hue: -2.9, tint: [2.4, 2.6, 3, 0.85] },
  ],
  [
    { name: 'Originale', hue: 0, tint: [1, 1, 1, 0] },
    { name: 'Salvia', hue: 1.6, tint: [0.72, 0.86, 0.7, 0.75] },
    { name: 'Lavanda', hue: -2.3, tint: [0.8, 0.74, 1, 0.75] },
    { name: 'Carbone', hue: 0, tint: [0.07, 0.07, 0.08, 0.9] },
  ],
  [
    { name: 'Originale', hue: 0, tint: [1, 1, 1, 0] },
    { name: 'Deserto', hue: -0.9, tint: [1, 0.82, 0.6, 0.5] },
    { name: 'Artico', hue: 2.9, tint: [1.4, 1.5, 1.7, 0.7] },
    { name: 'Magma', hue: -1.6, tint: [0.45, 0.1, 0.06, 0.7] },
  ],
  [
    { name: 'Originale', hue: 0, tint: [1, 1, 1, 0] },
    { name: 'Cobalto', hue: 0, tint: [0.12, 0.2, 1.0, 0.8] },
    { name: 'Infrarosso', hue: 0, tint: [1.1, 0.25, 0.08, 0.75] },
    { name: 'Volt', hue: 0, tint: [0.75, 1.0, 0.12, 0.75] },
  ],
];

/* ================================================================== post-processing */
const POST_VS = /* glsl */`
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const POST_FS = /* glsl */`
  uniform sampler2D tScene;
  uniform float uAspect;
  uniform float uAberr;
  uniform vec4 uHole;   // xy centro (uv), z raggio (uv, asse y), w intensità
  uniform vec4 uShock;  // xy centro, z raggio del fronte, w intensità
  varying vec2 vUv;
  void main() {
    vec2 uv = vUv;
    vec2 asp = vec2(uAspect, 1.0);
    float horizon = 1.0;
    // lente gravitazionale: si campiona più lontano dal centro → anello di Einstein e immagine stirata
    if (uHole.w > 0.001) {
      vec2 d = (uv - uHole.xy) * asp;
      float r = max(length(d), 1e-4);
      float R = uHole.z;
      float defl = uHole.w * R * R / max(r, R * 0.55);
      uv -= (d / r) * defl / asp;
      horizon = smoothstep(R * 0.42, R * 0.62, r);
    }
    // onda d'urto: un fronte circolare che spinge l'immagine
    if (uShock.w > 0.001) {
      vec2 d = (uv - uShock.xy) * asp;
      float r = max(length(d), 1e-4);
      float x = (r - uShock.z) * 18.0;
      uv += (d / r) / asp * exp(-x * x) * uShock.w * 0.035;
    }
    vec4 col;
    if (uAberr > 0.0001) {
      vec2 o = (uv - 0.5) * uAberr;
      vec4 cr = texture2D(tScene, uv + o);
      vec4 cg = texture2D(tScene, uv);
      vec4 cb = texture2D(tScene, uv - o);
      col = vec4(cr.r, cg.g, cb.b, max(cg.a, max(cr.a, cb.a)));
    } else {
      col = texture2D(tScene, uv);
    }
    // orizzonte degli eventi: nero pieno (opaco anche sopra il fondale CSS)
    col = mix(vec4(0.0, 0.0, 0.0, 1.0), col, horizon);
    gl_FragColor = col;
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export function createPost(renderer) {
  const gl = renderer.getContext();
  const ok = renderer.capabilities.isWebGL2 && !!(renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'));
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: ok ? 4 : 0, depthBuffer: true });
  const mat = new THREE.ShaderMaterial({
    vertexShader: POST_VS,
    fragmentShader: POST_FS,
    uniforms: {
      tScene: { value: rt.texture }, uAspect: { value: 1 }, uAberr: { value: 0 },
      uHole: { value: new THREE.Vector4() }, uShock: { value: new THREE.Vector4() },
    },
    depthTest: false, depthWrite: false, blending: THREE.NoBlending,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  const pScene = new THREE.Scene();
  pScene.add(quad);
  const pCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const size = new THREE.Vector2();
  return {
    ok,
    uniforms: mat.uniforms,
    resize() {
      renderer.getDrawingBufferSize(size);
      rt.setSize(size.x, size.y);
    },
    render(scene, camera, use) {
      if (!ok || !use) {
        renderer.setRenderTarget(null);
        renderer.render(scene, camera);
        return;
      }
      renderer.getDrawingBufferSize(size);
      if (rt.width !== size.x || rt.height !== size.y) rt.setSize(size.x, size.y);
      mat.uniforms.uAspect.value = size.x / size.y;
      renderer.setRenderTarget(rt);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(pScene, pCam);
      void gl;
    },
  };
}

/* ================================================================== micro sound design (Web Audio, nessun file) */
export function createAudio() {
  let ctx = null, master = null, noiseBuf = null, hum = null, beatTimer = 0;
  const api = { on: false };
  const ensure = () => {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.32;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp).connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  };
  const env = (g, t, a, peak, rel) => {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + rel);
  };
  const tone = (type, f0, f1, dur, peak = 0.4, at = 0) => {
    if (!api.on || !ensure()) return;
    const t = ctx.currentTime + at;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    env(g, t, 0.008, peak, dur);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + dur + 0.05);
  };
  const noise = (dur, f0, f1, peak = 0.3, q = 1.2, at = 0) => {
    if (!api.on || !ensure()) return;
    const t = ctx.currentTime + at;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; s.loop = true;
    f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, dur * 0.25, peak, dur * 0.75);
    s.connect(f).connect(g).connect(master);
    s.start(t); s.stop(t + dur + 0.05);
  };
  api.toggle = (v = !api.on) => {
    api.on = v;
    if (v) { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume(); api.blip(); }
    else { api.hum(false); api.beat(false); }
    return api.on;
  };
  api.blip = () => tone('sine', 880, 1320, 0.09, 0.18);
  api.whoosh = (v = 1) => noise(0.55 + v * 0.4, 300, 3200, 0.22 + v * 0.18, 0.9);
  api.thud = (v = 1) => { tone('sine', 140, 38, 0.32, Math.min(0.6, 0.15 + v * 0.12)); noise(0.12, 900, 200, 0.06 * v); };
  api.tick = (v = 1) => tone('triangle', 1600, 700, 0.06, Math.min(0.3, 0.06 * v));
  api.ping = () => { tone('sine', 1250, 1180, 0.7, 0.16); tone('sine', 1875, 1800, 0.5, 0.05, 0.02); };
  api.boom = (v = 1) => { tone('sine', 90, 28, 1.1, 0.5 * v); noise(0.9, 1800, 120, 0.35 * v, 0.7); };
  api.hum = (on, k = 0) => {
    if (!on) {
      if (hum && ctx) { hum.g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08); const h = hum; setTimeout(() => { try { h.o.stop(); h.l.stop(); } catch (e) { /* già fermo */ } }, 400); }
      hum = null;
      return;
    }
    if (!api.on || !ensure()) return;
    if (!hum) {
      const o = ctx.createOscillator(), l = ctx.createOscillator(), lg = ctx.createGain(), g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.value = 46;
      l.frequency.value = 3; lg.gain.value = 8;
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 220;
      l.connect(lg).connect(o.frequency);
      g.gain.value = 0.0001;
      o.connect(f).connect(g).connect(master);
      o.start(); l.start();
      hum = { o, l, g, f };
    }
    hum.g.gain.setTargetAtTime(0.05 + k * 0.2, ctx.currentTime, 0.1);
    hum.f.frequency.setTargetAtTime(160 + k * 500, ctx.currentTime, 0.1);
  };
  api.beat = (on) => {
    clearInterval(beatTimer);
    if (!on || !api.on) return;
    let n = 0;
    beatTimer = setInterval(() => {
      tone('sine', 120, 42, 0.22, 0.42);
      if (n % 2) noise(0.06, 7000, 9000, 0.05, 2);
      if (n % 4 === 2) tone('square', 330, 330, 0.12, 0.05);
      n++;
    }, 500);
  };
  return api;
}

// fusione "luce pura": somma il colore e lascia invariata l'alfa del canvas trasparente
const LIGHT_BLEND = {
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
  blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
};

/* ================================================================== pavimento di luce (gravità) */
const FLOOR_VS = /* glsl */`
  varying vec3 vW;
  void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FLOOR_FS = /* glsl */`
  uniform float uOpacity;
  uniform float uTime;
  uniform float uY;
  uniform vec3 uCol;
  uniform vec4 uRip[6];
  uniform vec3 uShoes[5];
  varying vec3 vW;
  void main() {
    vec2 p = vW.xz;
    float r = length(p);
    float fade = smoothstep(9.0, 1.0, r);
    vec2 q = p * 1.6;
    vec2 g = abs(fract(q - 0.5) - 0.5) / fwidth(q);
    float line = 1.0 - min(min(g.x, g.y), 1.0);
    float glow = 0.035 + line * 0.16;
    float rip = 0.0;
    for (int i = 0; i < 6; i++) {
      vec4 R = uRip[i];
      if (R.w <= 0.0) continue;
      float age = uTime - R.z;
      float d = length(p - R.xy);
      float x = (d - age * 2.4) * 5.0;
      rip += R.w * exp(-x * x) * exp(-age * 1.4);
    }
    // pozze di luce sotto le scarpe: finto riflesso, più forte quando la scarpa è vicina
    float pool = 0.0;
    for (int i = 0; i < 5; i++) {
      vec3 s = uShoes[i];
      vec2 dd = p - s.xz;
      pool += exp(-dot(dd, dd) * 3.5) * exp(-max(s.y - uY, 0.0) * 1.6);
    }
    vec3 c = uCol * (glow + pool * 0.35) * fade + uCol * rip * 1.3 * smoothstep(12.0, 0.0, r);
    gl_FragColor = vec4(c * uOpacity, 1.0);
  }`;

export function createFloor(scene) {
  const rips = Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, -99, 0));
  const shoes = Array.from({ length: 5 }, () => new V3(0, 99, 0));
  const mat = new THREE.ShaderMaterial({
    vertexShader: FLOOR_VS, fragmentShader: FLOOR_FS,
    uniforms: {
      uOpacity: { value: 0 }, uTime: { value: 0 }, uY: { value: -1.5 },
      uCol: { value: new THREE.Color('#5d78ff') }, uRip: { value: rips }, uShoes: { value: shoes },
    },
    // luce pura: si somma al colore senza toccare l'alfa del canvas (trasparente sopra il fondale CSS)
    transparent: true, depthWrite: false, fog: false,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = -2;
  mesh.visible = false;
  scene.add(mesh);
  let ri = 0;
  return {
    mesh, uniforms: mat.uniforms,
    ripple(x, z, t, amp) { rips[ri].set(x, z, t, amp); ri = (ri + 1) % rips.length; },
    update(t, y, opacity, positions, color) {
      mesh.visible = opacity > 0.005;
      if (!mesh.visible) return;
      mesh.position.y = y;
      mat.uniforms.uY.value = y;
      mat.uniforms.uTime.value = t;
      mat.uniforms.uOpacity.value = opacity;
      positions.forEach((p, i) => shoes[i].copy(p));
      if (color) mat.uniforms.uCol.value.copy(color);
    },
  };
}

/* ================================================================== buco nero */
const HOLE_FS = /* glsl */`
  uniform float uS;
  uniform float uTime;
  uniform vec3 uA;
  uniform vec3 uB;
  varying vec2 vUv;
  void main() {
    vec2 c = vUv - 0.5;
    float r = length(c) * 2.0;
    float ang = atan(c.y, c.x);
    float core = smoothstep(0.3, 0.26, r);
    float ring = exp(-pow((r - 0.34) * 16.0, 2.0));
    float swirl = 0.55 + 0.45 * sin(ang * 3.0 - uTime * 5.0 + r * 14.0);
    float disk = exp(-pow((r - 0.56) * 4.5, 2.0)) * swirl;
    vec3 col = uA * ring * 2.4 + mix(uA, uB, smoothstep(0.35, 0.9, r)) * disk * 1.3;
    float edge = smoothstep(1.0, 0.8, r);
    float a = max(core, clamp(ring + disk * 0.8, 0.0, 1.0)) * uS * edge;
    gl_FragColor = vec4(col * (1.0 - core), a);
  }`;

export function createHole(scene) {
  const mat = new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: HOLE_FS,
    uniforms: { uS: { value: 0 }, uTime: { value: 0 }, uA: { value: new THREE.Color('#ffb27a') }, uB: { value: new THREE.Color('#3b5bff') } },
    transparent: true, depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  mesh.visible = false;
  mesh.renderOrder = 5;
  scene.add(mesh);
  return {
    mesh,
    update(camera, pos, s, t) {
      mesh.visible = s > 0.01;
      if (!mesh.visible) return;
      mesh.position.copy(pos);
      mesh.quaternion.copy(camera.quaternion);
      mesh.scale.setScalar(0.35 + s * 1.35);
      mat.uniforms.uS.value = Math.min(1, s * 1.4);
      mat.uniforms.uTime.value = t;
    },
  };
}

/* ================================================================== scie luminose dei lanci */
export function createTrails(scene, colors, n = 26) {
  const trails = colors.map((col) => {
    const pts = Array.from({ length: n }, () => new V3());
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 2 * 3);
    const cl = new Float32Array(n * 2 * 3);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(cl, 3).setUsage(THREE.DynamicDrawUsage));
    const idx = [];
    for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false, ...LIGHT_BLEND }));
    m.frustumCulled = false;
    m.visible = false;
    scene.add(m);
    return { pts, g, m, col: new THREE.Color(col), life: 0, primed: false };
  });
  const side = new V3(), dir = new V3(), view = new V3();
  return {
    update(camera, i, p, speed, dt) {
      const tr = trails[i];
      const want = speed > 3 ? 1 : 0;
      tr.life += (want - tr.life) * Math.min(1, dt * (want ? 8 : 1.6));
      if (tr.life < 0.01) { tr.m.visible = false; tr.primed = false; return; }
      if (!tr.primed) { tr.pts.forEach((q) => q.copy(p)); tr.primed = true; }
      for (let k = tr.pts.length - 1; k > 0; k--) tr.pts[k].copy(tr.pts[k - 1]);
      tr.pts[0].copy(p);
      const pos = tr.g.attributes.position.array, cl = tr.g.attributes.color.array;
      for (let k = 0; k < tr.pts.length; k++) {
        const a = tr.pts[k];
        dir.subVectors(tr.pts[Math.max(k - 1, 0)], tr.pts[Math.min(k + 1, tr.pts.length - 1)]);
        if (dir.lengthSq() < 1e-8) dir.set(0, 1, 0);
        view.subVectors(camera.position, a);
        side.crossVectors(dir, view).normalize();
        const f = 1 - k / (tr.pts.length - 1);
        const w = 0.1 * f;
        pos[k * 6] = a.x + side.x * w; pos[k * 6 + 1] = a.y + side.y * w; pos[k * 6 + 2] = a.z + side.z * w;
        pos[k * 6 + 3] = a.x - side.x * w; pos[k * 6 + 4] = a.y - side.y * w; pos[k * 6 + 5] = a.z - side.z * w;
        const c = f * f * tr.life;
        for (let j = 0; j < 2; j++) { cl[k * 6 + j * 3] = tr.col.r * c; cl[k * 6 + j * 3 + 1] = tr.col.g * c; cl[k * 6 + j * 3 + 2] = tr.col.b * c; }
      }
      tr.g.attributes.position.needsUpdate = true;
      tr.g.attributes.color.needsUpdate = true;
      tr.m.visible = true;
    },
  };
}

/* ================================================================== fisica delle scarpe (hero) */
// Ogni scarpa ha uno scarto dalla sua posizione in orbita: lanci, gravità, buco nero e onde lo muovono,
// una molla lo riporta a zero quando la gravità è spenta. Collisioni sfera-sfera semplici.
export function createPhysics(count) {
  const P = Array.from({ length: count }, () => ({
    off: new V3(), vel: new V3(), ang: new V3(), rot: new THREE.Quaternion(),
    grabbed: false, squash: 0, speed: 0, kicks: [],
  }));
  const ID = new THREE.Quaternion();
  const q = new THREE.Quaternion();
  const ax = new V3(), d = new V3(), tng = new V3(), wi = new V3(), wj = new V3(), n = new V3();
  const R = 0.42;
  return {
    P,
    // ctx: { t, gravity, floorY, hole:{ pos, s }, camDir, bases[], onBounce(i, pos, v), onHit(v) }
    step(dt, ctx) {
      P.forEach((s, i) => {
        // impulsi programmati (onda sonar)
        for (let k = s.kicks.length - 1; k >= 0; k--) {
          const kk = s.kicks[k];
          if (ctx.t >= kk.at) { s.vel.add(kk.v); s.ang.add(kk.w); s.kicks.splice(k, 1); }
        }
        if (s.grabbed) return;
        const base = ctx.bases[i];
        wi.copy(base).add(s.off);
        // molla verso l'orbita o gravità verso il pavimento
        if (ctx.gravity) s.vel.y -= 7.2 * dt;
        else s.vel.addScaledVector(s.off, -1.5 * dt).multiplyScalar(Math.exp(-dt * 1.05));
        // buco nero: attrazione + componente tangenziale (orbita)
        if (ctx.hole.s > 0.01) {
          d.subVectors(ctx.hole.pos, wi);
          const r = d.length() + 1e-4;
          d.divideScalar(r);
          s.vel.addScaledVector(d, (9 * ctx.hole.s * dt) / (r * r + 0.5));
          tng.crossVectors(ctx.camDir, d);
          s.vel.addScaledVector(tng, (4.2 * ctx.hole.s * dt) / (r + 0.4));
          s.vel.multiplyScalar(Math.exp(-dt * 0.6 * ctx.hole.s));
          s.ang.y += ctx.hole.s * dt * 3;
        }
        s.vel.multiplyScalar(Math.exp(-dt * 0.3));
        if (s.vel.lengthSq() > 196) s.vel.setLength(14);
        s.off.addScaledVector(s.vel, dt);
        if (s.off.lengthSq() > 100) { s.off.setLength(10); s.vel.multiplyScalar(-0.4); }
        // pavimento
        if (ctx.gravity) {
          const bottom = base.y + s.off.y - 0.27;
          if (bottom < ctx.floorY) {
            s.off.y += ctx.floorY - bottom;
            if (s.vel.y < -0.6) {
              const v = -s.vel.y;
              s.vel.y = v * 0.52;
              s.squash = Math.min(1, v * 0.22);
              ctx.onBounce(i, wi.copy(base).add(s.off), v);
            } else s.vel.y = Math.max(0, s.vel.y);
            s.vel.x *= Math.exp(-dt * 2.4); s.vel.z *= Math.exp(-dt * 2.4);
            s.ang.multiplyScalar(Math.exp(-dt * 3));
            s.rot.slerp(ID, 1 - Math.exp(-dt * 2.5));
          }
        }
        // rotazione libera, poi ritorno all'assetto di orbita
        const w = s.ang.length();
        if (w > 1e-4) { q.setFromAxisAngle(ax.copy(s.ang).divideScalar(w), w * dt); s.rot.premultiply(q); }
        s.ang.multiplyScalar(Math.exp(-dt * 0.9));
        if (!ctx.gravity && w < 0.6) s.rot.slerp(ID, 1 - Math.exp(-dt * 0.9));
        s.squash *= Math.exp(-dt * 7);
        s.speed = s.vel.length();
      });
      // collisioni sfera-sfera (urto elastico smorzato)
      for (let i = 0; i < P.length; i++) {
        for (let j = i + 1; j < P.length; j++) {
          const a = P[i], b = P[j];
          wi.copy(ctx.bases[i]).add(a.off);
          wj.copy(ctx.bases[j]).add(b.off);
          n.subVectors(wi, wj);
          const dist = n.length();
          if (dist > 2 * R || dist < 1e-4) continue;
          n.divideScalar(dist);
          const over = 2 * R - dist;
          if (a.grabbed) b.off.addScaledVector(n, -over);
          else if (b.grabbed) a.off.addScaledVector(n, over);
          else { a.off.addScaledVector(n, over / 2); b.off.addScaledVector(n, -over / 2); }
          const vr = d.subVectors(a.vel, b.vel).dot(n);
          if (vr < 0) {
            const jimp = (-(1 + 0.82) * vr) / 2;
            if (!a.grabbed) a.vel.addScaledVector(n, jimp);
            if (!b.grabbed) b.vel.addScaledVector(n, -jimp);
            a.ang.add(tng.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(-vr * 2));
            b.ang.add(tng.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(-vr * 2));
            if (-vr > 0.8) ctx.onHit(-vr, i, j);
          }
        }
      }
    },
    // spinta radiale da un punto (esplosione)
    blast(center, bases, k) {
      P.forEach((s, i) => {
        if (s.grabbed) return;
        d.copy(bases[i]).add(s.off).sub(center);
        const r = d.length() + 1e-3;
        s.vel.addScaledVector(d.divideScalar(r), (k * 5) / (r + 0.6));
        s.vel.y += k * 1.2;
        s.ang.add(tng.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(k * 9));
      });
    },
    // onda sonar: ogni scarpa salta quando il fronte la raggiunge
    ping(center, bases, t, k = 1) {
      P.forEach((s, i) => {
        d.copy(bases[i]).add(s.off).sub(center);
        const r = d.length() + 1e-3;
        const v = d.clone().divideScalar(r).multiplyScalar(0.9 * k);
        v.y += 1.5 * k;
        s.kicks.push({ at: t + r / 3.2, v, w: new V3(Math.random() - 0.5, (Math.random() - 0.5) * 2, Math.random() - 0.5).multiplyScalar(5 * k) });
      });
    },
  };
}
