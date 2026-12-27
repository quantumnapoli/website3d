// Pila · le schede: geometria, shader e materiali.
// Tutto lavora in sRGB (nessuna conversione): le schermate escono sullo schermo con i colori dei siti veri.
import * as THREE from 'three';

export const CARD_W = 1.6, CARD_H = 1, RADIUS = 0.055, THICK = 0.045;
export const PHONE_W = 0.46, PHONE_H = 0.96;

const BEND = /* glsl */`
  uniform float uBend;
  vec3 bend(vec3 p){ p.z += uBend * p.x * p.x; return p; }
  vec3 bendN(vec3 n, float x){ return normalize(vec3(n.x - 2.0 * uBend * x * n.z, n.y, n.z)); }
`;
const SD = /* glsl */`
  float sdRound(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
`;

const faceVert = /* glsl */`
  ${BEND}
  varying vec2 vP; varying vec3 vN; varying vec3 vV;
  void main(){
    vP = position.xy;
    vec3 p = bend(position);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vV = -mv.xyz;
    vN = normalMatrix * bendN(vec3(0.0, 0.0, 1.0), position.x);
    gl_Position = projectionMatrix * mv;
  }`;

const faceFrag = /* glsl */`
  precision highp float;
  uniform sampler2D tMap; uniform vec2 uHalf; uniform float uRadius, uBlur, uAlpha, uTime, uDim;
  uniform vec3 uFog; uniform float uFogK; uniform float uGloss;
  #ifdef LIVE
    uniform sampler2D tVid; uniform float uVid;
  #endif
  #ifdef STEPS
    uniform sampler2D tNote, tSketch, tWire; uniform float uStep;
  #endif
  varying vec2 vP; varying vec3 vN; varying vec3 vV;
  ${SD}
  vec3 soft(sampler2D t, vec2 uv, float b){
    if (b < 0.02) return texture2D(t, uv).rgb;
    float l = b * 5.5; float r = b * 0.035;
    vec3 c = textureLod(t, uv, l).rgb * 2.0;
    c += textureLod(t, uv + vec2(r, r*.6), l).rgb + textureLod(t, uv + vec2(-r, r*.7), l).rgb;
    c += textureLod(t, uv + vec2(r*.7, -r), l).rgb + textureLod(t, uv + vec2(-r*.8, -r*.9), l).rgb;
    return c / 6.0;
  }
  void main(){
    float sd = sdRound(vP, uHalf, uRadius);
    float s = max(fwidth(sd), uBlur * 0.055);
    float a = (1.0 - smoothstep(-s, s, sd)) * uAlpha;
    if (a < 0.004) discard;
    vec2 uv = clamp(vP / (uHalf * 2.0) + 0.5, 0.002, 0.998);
    vec3 c;
    #ifdef PHONE
      vec2 inner = uHalf - 0.022;
      uv = clamp(vP / (inner * 2.0) + 0.5, 0.002, 0.998);
      float si = sdRound(vP, inner, uRadius - 0.02);
      c = mix(soft(tMap, uv, uBlur), vec3(0.055, 0.045, 0.06), smoothstep(-0.003, 0.003, si));
    #else
      c = soft(tMap, uv, uBlur);
    #endif
    #ifdef LIVE
      if (uVid > 0.001) c = mix(c, texture2D(tVid, uv).rgb, uVid);
    #endif
    #ifdef STEPS
      // quattro stati della stessa pagina: appunti, bozza, struttura, sito finito. Il passaggio è una passata di
      // pennello diagonale, con un bordo luminoso, non una dissolvenza.
      float w = uv.x * 0.82 + (1.0 - uv.y) * 0.18 + 0.018 * sin(uv.y * 26.0) + 0.012 * sin(uv.y * 61.0 + 1.7);
      float k0 = smoothstep(0.0, 0.012, uStep * 1.08 - w);
      float k1 = smoothstep(0.0, 0.012, (uStep - 1.0) * 1.08 - w);
      float k2 = smoothstep(0.0, 0.012, (uStep - 2.0) * 1.08 - w);
      vec3 fin = c;
      if (uStep < 2.999) {
        c = mix(texture2D(tNote, uv).rgb, texture2D(tSketch, uv).rgb, k0);
        c = mix(c, texture2D(tWire, uv).rgb, k1);
        c = mix(c, fin, k2);
        float f = fract(uStep);
        float e = exp(-abs((f * 1.08 - w)) * 90.0) * step(0.004, f) * step(f, 0.996);
        c = mix(c, vec3(1.0, 0.36, 0.16), e * 0.95);
      }
    #endif
    vec3 N = normalize(vN); vec3 V = normalize(vV);
    float nv = max(dot(N, V), 0.0);
    vec3 R = reflect(-V, N);
    // due luci a pannello dello studio riflesse sulla superficie lucida
    float b1 = smoothstep(0.10, 0.16, R.x + R.y * 0.55) * (1.0 - smoothstep(0.34, 0.40, R.x + R.y * 0.55));
    float b2 = smoothstep(0.44, 0.47, R.x + R.y * 0.55) * (1.0 - smoothstep(0.50, 0.53, R.x + R.y * 0.55));
    float fres = pow(1.0 - nv, 3.0);
    c *= 0.93 + 0.12 * dot(N, normalize(vec3(-0.35, 0.6, 0.72)));
    c += vec3(1.0, 0.97, 0.92) * ((b1 * 0.085 + b2 * 0.06) * uGloss + fres * 0.30);
    // filo di luce sul bordo alto
    c += vec3(1.0) * (1.0 - smoothstep(0.0, 0.010, abs(sd + 0.004))) * 0.22 * step(uBlur, 0.3) * smoothstep(-0.2, 0.9, vP.y / uHalf.y);
    c = mix(c, uFog, uFogK);
    c = mix(c, uFog, uDim);
    gl_FragColor = vec4(c, a);
  }`;

const sideVert = /* glsl */`
  ${BEND}
  varying vec3 vN; varying vec3 vV;
  void main(){ vec4 mv = modelViewMatrix * vec4(bend(position), 1.0); vV = -mv.xyz; vN = normalMatrix * bendN(normal, position.x); gl_Position = projectionMatrix * mv; }`;
const sideFrag = /* glsl */`
  precision highp float;
  uniform vec3 uEdge, uFog; uniform float uFogK, uAlpha, uDim; varying vec3 vN; varying vec3 vV;
  void main(){
    vec3 N = normalize(vN); vec3 V = normalize(vV);
    float l = 0.62 + 0.42 * max(dot(N, normalize(vec3(-0.3, 0.85, 0.45))), 0.0) - 0.16 * max(-N.y, 0.0);
    vec3 c = uEdge * l + pow(max(dot(reflect(-V, N), normalize(vec3(-0.2, 0.7, 0.6))), 0.0), 24.0) * 0.5;
    c = mix(mix(c, uFog, uFogK), uFog, uDim);
    gl_FragColor = vec4(c, uAlpha);
  }`;

const shadowFrag = /* glsl */`
  precision highp float; uniform vec2 uHalf; uniform float uRadius, uSoft, uAlpha; uniform vec3 uInk; varying vec2 vP; ${SD}
  void main(){
    float sd = sdRound(vP, uHalf, uRadius);
    float a = 1.0 - smoothstep(-uSoft, uSoft, sd);
    gl_FragColor = vec4(uInk, a * a * uAlpha);
  }`;

/** Bordo della scheda: un profilo tondo che corre lungo il rettangolo smussato. */
function rimGeometry(w, h, r, t) {
  const pts = [];
  const seg = 7;
  const corners = [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, 1], [-w / 2 + r, -h / 2 + r, 2], [w / 2 - r, -h / 2 + r, 3]];
  corners.forEach(([cx, cy, q], i) => {
    for (let k = 0; k <= seg; k++) {
      const a = (q + k / seg) * Math.PI / 2;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, Math.cos(a), Math.sin(a)]);
    }
    if (i % 2 === 0) { // lati lunghi suddivisi: servono quando la scheda si flette
      const n = 14, x0 = cx, x1 = corners[(i + 1) % 4][0], y = cy + (i === 0 ? r : -r), ny = i === 0 ? 1 : -1;
      for (let k = 1; k < n; k++) pts.push([x0 + (x1 - x0) * k / n, y, 0, ny]);
    }
  });
  const rows = 6, pos = [], nor = [], idx = [], n = pts.length;
  for (let j = 0; j <= rows; j++) {
    const a = -Math.PI / 2 + (j / rows) * Math.PI;
    const inset = (1 - Math.cos(a)) * t * 0.32, z = Math.sin(a) * t / 2;
    for (const [x, y, nx, ny] of pts) {
      pos.push(x - nx * inset, y - ny * inset, z);
      const c = Math.cos(a), s = Math.sin(a) * 0.8, l = Math.hypot(c, s) || 1;
      nor.push(nx * c / l, ny * c / l, s / l);
    }
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
    const a = j * n + i, b = j * n + (i + 1) % n, c = a + n, d = b + n;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

const M = 0.12; // margine del piano attorno alla scheda: serve ai bordi sfocati
const geos = {};
function geometries(kind) {
  if (geos[kind]) return geos[kind];
  const ph = kind === 'phone';
  const w = ph ? PHONE_W : CARD_W, h = ph ? PHONE_H : CARD_H, r = ph ? 0.066 : RADIUS, t = ph ? 0.05 : THICK;
  return (geos[kind] = {
    w, h, r, t,
    face: new THREE.PlaneGeometry(w + M * 2, h + M * 2, ph ? 1 : 18, 1),
    rim: rimGeometry(w, h, r, t),
    shadow: new THREE.PlaneGeometry(w + 1.1, h + 1.1, 1, 1),
  });
}

const blank = new THREE.DataTexture(new Uint8Array([240, 225, 205, 255]), 1, 1); blank.needsUpdate = true;

/** Una scheda (o un telefono): faccia, retro, bordo, ombra. `root` va mosso, `set()` aggiorna sfocatura e nebbia. */
export function makeCard({ kind = 'card', edge = '#fff4e4', live = false, steps = false, shared }) {
  const g = geometries(kind);
  const half = new THREE.Vector2(g.w / 2, g.h / 2);
  const root = new THREE.Group();
  const common = { uBend: { value: 0 }, uBlur: { value: 0 }, uAlpha: { value: 1 }, uDim: { value: 0 }, uFogK: { value: 0 }, uFog: shared.fog };
  const defines = {};
  if (kind === 'phone') defines.PHONE = 1;
  if (live) defines.LIVE = 1;
  if (steps) defines.STEPS = 1;
  const uniforms = { ...common, tMap: { value: blank }, uHalf: { value: half }, uRadius: { value: g.r }, uTime: shared.time, uGloss: { value: 1 } };
  if (live) { uniforms.tVid = { value: blank }; uniforms.uVid = { value: 0 }; }
  if (steps) { uniforms.tNote = { value: blank }; uniforms.tSketch = { value: blank }; uniforms.tWire = { value: blank }; uniforms.uStep = { value: 3 }; }
  const front = new THREE.Mesh(g.face, new THREE.ShaderMaterial({ vertexShader: faceVert, fragmentShader: faceFrag, uniforms, defines, transparent: true }));
  front.position.z = g.t / 2 + 0.001;
  const backU = { ...common, uBend: { value: 0 }, tMap: { value: blank }, uHalf: { value: half }, uRadius: { value: g.r }, uTime: shared.time, uGloss: { value: 1 } };
  const back = new THREE.Mesh(g.face, new THREE.ShaderMaterial({ vertexShader: faceVert, fragmentShader: faceFrag, uniforms: backU, transparent: true }));
  back.position.z = -g.t / 2 - 0.001; back.rotation.y = Math.PI;
  const rimU = { uEdge: { value: new THREE.Color().setStyle(edge, THREE.LinearSRGBColorSpace) }, uBend: common.uBend, uFog: common.uFog, uFogK: common.uFogK, uDim: common.uDim, uAlpha: { value: 1 } };
  const rim = new THREE.Mesh(g.rim, new THREE.ShaderMaterial({ vertexShader: sideVert, fragmentShader: sideFrag, uniforms: rimU, transparent: true, side: THREE.DoubleSide }));
  const shU = { uHalf: { value: half }, uRadius: { value: g.r }, uSoft: { value: 0.2 }, uAlpha: { value: 0.3 }, uInk: shared.shadowInk, uBend: { value: 0 } };
  const shadow = new THREE.Mesh(g.shadow, new THREE.ShaderMaterial({ vertexShader: faceVert, fragmentShader: shadowFrag, uniforms: shU, transparent: true, depthWrite: false }));
  root.add(rim, front, back);
  return {
    root, shadow, front, back, rim, kind, w: g.w, h: g.h, u: uniforms, uBack: backU,
    set(blur, fogK, dim, alpha, bend) {
      common.uBlur.value = blur; common.uFogK.value = fogK; common.uDim.value = dim; common.uAlpha.value = alpha;
      common.uBend.value = bend; backU.uBend.value = -bend;
      const ra = alpha * (1 - THREE.MathUtils.smoothstep(blur, 0.12, 0.4));
      rim.visible = ra > 0.01; rimU.uAlpha.value = ra;
      rim.material.depthWrite = ra > 0.9;
      front.material.depthWrite = back.material.depthWrite = blur < 0.35 && alpha > 0.95;
    },
    setShadow(off, soft, a) {
      shadow.visible = a > 0.01 && root.visible;
      if (!shadow.visible) return;
      shadow.position.copy(root.position); shadow.position.x += off * 0.32; shadow.position.y -= off * 0.62; shadow.position.z -= off * 0.9;
      shadow.rotation.copy(root.rotation); shadow.scale.copy(root.scale);
      shU.uSoft.value = soft; shU.uAlpha.value = a;
    },
  };
}

/** Fondale a tutto schermo: due colori, una luce morbida che segue il puntatore, un velo di grana contro le bande. */
export function makeBackdrop(shared) {
  const m = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uL: { value: new THREE.Vector2(0.3, 0.2) }, uAsp: { value: 1 }, uGlow: { value: 0.5 } },
    vertexShader: 'varying vec2 v; void main(){ v = position.xy; gl_Position = vec4(position.xy, 1.0, 1.0); }',
    fragmentShader: /* glsl */`
      precision highp float; varying vec2 v; uniform vec3 uA, uB; uniform vec2 uL; uniform float uAsp, uGlow;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        float t = smoothstep(-1.1, 1.1, v.y * 0.8 + v.x * 0.35);
        vec3 c = mix(uB, uA, t);
        vec2 d = (v - uL) * vec2(uAsp, 1.0);
        float g = exp(-dot(d, d) * 0.9);
        c = mix(c, vec3(1.0, 0.96, 0.84), g * uGlow);
        c += (h(gl_FragCoord.xy) - 0.5) * 0.014;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
  mesh.frustumCulled = false; mesh.renderOrder = -100;
  return { mesh, u: m.uniforms };
}

/** Ritagli di cartoncino in volo: partono insieme alle schede e restano sospesi nell'aria. */
export function makeChips(n, colors, shared) {
  const geo = new THREE.PlaneGeometry(0.06, 0.042);
  const inst = new THREE.InstancedBufferGeometry().copy(geo);
  const a = new Float32Array(n * 4), c = new Float32Array(n * 3), col = new THREE.Color();
  for (let i = 0; i < n; i++) {
    a.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
    col.setStyle(colors[i % colors.length], THREE.LinearSRGBColorSpace); c.set([col.r, col.g, col.b], i * 3);
  }
  inst.instanceCount = n;
  inst.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4));
  inst.setAttribute('aC', new THREE.InstancedBufferAttribute(c, 3));
  const u = { uTime: shared.time, uTravel: { value: 0 }, uBurst: { value: 0 }, uAsp: { value: 1.7 }, uFog: shared.fog, uOp: { value: 1 } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    vertexShader: /* glsl */`
      attribute vec4 aS; attribute vec3 aC; uniform float uTime, uTravel, uBurst, uAsp; varying vec3 vC; varying float vL, vF;
      mat2 r(float a){ float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }
      void main(){
        float d = 2.4 + mod(aS.z * 10.0 - uTravel, 10.0);
        vec3 o = vec3((aS.x * 2.0 - 1.0) * uAsp, aS.y * 2.0 - 1.0, 0.0) * d * 0.42;
        o.y += sin(uTime * 0.3 + aS.w * 20.0) * 0.08;
        vec3 from = vec3(0.0, -d * 0.55, 0.0);
        float b = clamp(uBurst * 1.5 - aS.w * 0.5, 0.0, 1.0); b = 1.0 - pow(1.0 - b, 3.0);
        o = mix(from, o, b); o.y += sin(b * 3.1416) * 0.5;
        vec3 p = position * (0.55 + aS.w * 0.8); vec3 n = vec3(0.0, 0.0, 1.0);
        float t = uTime * (0.25 + aS.x * 0.5) + aS.y * 30.0 + (1.0 - b) * 9.0;
        p.xz = r(t) * p.xz; n.xz = r(t) * n.xz; p.xy = r(t * 0.7) * p.xy; n.xy = r(t * 0.7) * n.xy;
        vL = 0.72 + 0.34 * abs(n.z) + 0.2 * n.y; vC = aC; vF = smoothstep(6.0, 12.6, d);
        gl_Position = projectionMatrix * viewMatrix * vec4(o + p + vec3(0.0, 0.0, -d), 1.0);
      }`,
    fragmentShader: 'precision highp float; varying vec3 vC; varying float vL, vF; uniform vec3 uFog; uniform float uOp; void main(){ gl_FragColor = vec4(mix(vC * vL, uFog, vF), uOp * (1.0 - vF)); }',
  });
  const mesh = new THREE.Mesh(inst, m); mesh.frustumCulled = false;
  return { mesh, u };
}
