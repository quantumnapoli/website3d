// Lucciole: luce. Materiale unico per tutta la casa (standard di Three.js, quindi ombre vere di luna e sole)
// a cui si aggiunge la luce delle nove stanze, calcolata nello shader. Poi mare, cielo, aloni e lucciole.
import * as THREE from 'three';
import { patchMaterial, GLSL_NOISE } from './_shared/engine/immersive/index.js';
import { COL, ROW, DEPTH, SEA, LAMP, roomAt } from './casa.js';

export const U = {
  uRoomCol: { value: Array.from({ length: 9 }, () => new THREE.Vector3()) },
  uOn: { value: new Array(9).fill(0) },
  uTime: { value: 0 }, uDay: { value: 0 }, uGlow: { value: 1 }, uLit: { value: 0 },
};
const f = (n) => Number(n).toFixed(4);

export function limeMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .94, metalness: 0, side: THREE.DoubleSide });
  patchMaterial(m, {
    key: 'lucciole-calce', uniforms: U,
    vertexHead: 'attribute float aKind, aRoom; varying float vKind, vRoom;',
    vertexWorld: 'vKind = aKind; vRoom = aRoom;',
    fragmentHead: /* glsl */`
      varying float vKind, vRoom;
      vec3 roomCol(int i){ return mix(uRoomCol[i], vec3(1., .90, .80), .16) * uOn[i]; }
      float cornerAO(vec3 q, vec3 n){ // q: posizione nella stanza
        vec3 d = min(vec3(q.x + ${f(COL / 2)}, q.y, -q.z), vec3(${f(COL / 2)} - q.x, ${f(ROW - .2)} - q.y, q.z + ${f(DEPTH)}));
        vec3 a = mix(vec3(1.), .42 + .58 * smoothstep(vec3(-.03), vec3(.7), d), 1. - abs(n)); return a.x * a.y * a.z; }
      float boxShade(vec2 p, vec2 c, vec2 b, float s){ vec2 d = abs(p - c) - b; float e = length(max(d, 0.)) + min(max(d.x, d.y), 0.); return smoothstep(-.1, s, e); }`,
    fragmentColor: /* glsl */`
      if (vKind < .5) { float g = vnoise3(vWorldPos * 1.7); diffuseColor.rgb *= .91 + .12 * g; }
      if (vKind > 3.5 && vKind < 4.5) { vec3 P0 = vWorldPos; float g = fbm3(P0 * vec3(1.3, 3.0, 1.3)); float st = vnoise3(vec3(P0.x * .35, P0.y * 5.5 + g * 3., P0.z * .35)); diffuseColor.rgb *= (.42 + 1.0 * g) * (.78 + .36 * st); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.20, .17, .16), smoothstep(${f(SEA + 1.0)}, ${f(SEA)}, vWorldPos.y) * .7); }`,
    fragmentEmissive: /* glsl */`
      vec3 P = vWorldPos, Nw = normalize(vWorldNormal) * faceDirection;
      if (vKind < .5 || (vKind > 3.5 && vKind < 4.5)) { // mano di calce / roccia: rilievo fine
        float s = vKind < .5 ? 5.5 : 2.4, k = vKind < .5 ? .16 : .9; vec2 e = vec2(.05, 0.);
        if (vKind > 1.) { P *= vec3(1., 1.8, 1.); } float b = vnoise3(P * s); vec3 gr = vec3(vnoise3((P + e.xyy) * s) - b, vnoise3((P + e.yxy) * s) - b, vnoise3((P + e.yyx) * s) - b);
        Nw = normalize(Nw - gr * k); normal = normalize((viewMatrix * vec4(Nw, 0.)).xyz); P = vWorldPos;
      }
      vec3 add = vec3(0.);
      float cx = floor((P.x + ${f(COL * 1.5)}) / ${f(COL)}), cy = floor((P.y + .02) / ${f(ROW)});
      bool inside = P.z < .06 && P.z > ${f(-DEPTH - .1)} && cx >= 0. && cx < 3. && cy >= 0. && cy < 3.;
      if (inside) {
        int i = int(cx + 3. * cy); vec3 q = vec3(P.x - (cx - 1.) * ${f(COL)}, P.y - cy * ${f(ROW)}, P.z);
        vec3 l = vec3(${LAMP.map(f).join(', ')}) - q; float d = length(l); l /= d;
        float ao = cornerAO(q, Nw);
        if (Nw.y > .7 && q.y < .2) ao *= mix(.32, 1., boxShade(q.xz, vec2(.52, -2.42), vec2(.86, .58), .5)) * mix(.45, 1., boxShade(q.xz, vec2(-1.02, -1.04), vec2(.28, .26), .4));
        float lam = max(dot(Nw, l), 0.) * .9 + .1;
        add += roomCol(i) * ao * (lam * 1.5 / (.22 + d * d) + .20 + .10 * Nw.y);
        // di giorno la luce entra dalla finestra
        totalEmissiveRadiance += diffuseColor.rgb * ao * uDay * mix(vec3(1., .66, .52), vec3(1., .94, .86), smoothstep(.7, 1., uDay)) * (.24 + .52 * exp(-length(q - vec3(0., 1., 0.)) * .55));
        diffuseColor.rgb *= mix(.55, 1., ao);
      }
      if (P.z > -.05 && uLit > .004) {
        for (int i = 0; i < 9; i++) {
          if (uOn[i] < .004) continue;
          vec3 w = vec3((mod(float(i), 3.) - 1.) * ${f(COL)}, floor(float(i) / 3. + .01) * ${f(ROW)} + 1.05, .1) - P; float d = length(w); w /= d;
          float face = max(dot(Nw, w) * .75 + .25, 0.), cone = max(-w.z * .0 + dot(-w, vec3(0., -.12, .99)), 0.);
          add += roomCol(i) * (face * cone * 1.7 / (.7 + d * d * .42) + exp(-d * 1.55) * .42) * uGlow;
        }
      }
      if (vKind > .5 && vKind < 1.5) { int i = int(vRoom + .5); add = add * .35 + roomCol(i) * .62; }
      totalEmissiveRadiance += diffuseColor.rgb * add;
      if (vKind > 1.5 && vKind < 2.5) { int i = int(vRoom + .5); totalEmissiveRadiance += roomCol(i) * 2.6 + min(uOn[i], 1.) * .55; }`,
  });
  return m;
}

const SKY = /* glsl */`
uniform vec3 uTop, uMid, uHor, uSun, uSunDir; uniform float uStars;
vec3 sky(vec3 d){ float y = max(d.y, 0.); vec3 c = mix(uHor, uMid, smoothstep(0., .20, y)); c = mix(c, uTop, smoothstep(.12, .75, y));
  float s = max(dot(d, uSunDir), 0.); c += uSun * (pow(s, 6.) * .18 + pow(s, 60.) * .5); return c; }`;
export const SK = {
  uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSun: { value: new THREE.Color() },
  uSunDir: { value: new THREE.Vector3(.2, .05, 1).normalize() }, uStars: { value: 1 },
};
const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

export function skyDome() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 32), new THREE.ShaderMaterial({
    uniforms: { ...SK, uTime: U.uTime }, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); }',
    fragmentShader: `${SKY}${GLSL_NOISE} uniform float uTime; varying vec3 vD;
      void main(){ vec3 d = normalize(vD), c = sky(d);
        vec3 q = d * 90., i = floor(q); float h = h3(i + 7.); vec3 o = fract(q) - .5; float tw = .6 + .4 * sin(uTime * 1.7 + h * 90.);
        c += step(.972, h) * smoothstep(.16, .02, length(o)) * tw * uStars * smoothstep(.02, .3, d.y) * vec3(1., .88, 1.);
        float cl = fbm3(vec3(d.x * 3.2, d.y * 11., d.z * 3.2) + vec3(uTime * .006, 0., 0.)); c = mix(c, c * 1.18 + uSun * .10, smoothstep(.55, .8, cl) * smoothstep(.02, .12, d.y) * smoothstep(.5, .2, d.y));
        c += uSun * smoothstep(.99955, .9997, dot(d, uSunDir)) * 5.;
        gl_FragColor = vec4(c, 1.); ${OUT} }`,
  }));
  m.frustumCulled = false; m.renderOrder = -10; return m;
}

export function sea() {
  const g = new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { ...SK, ...U, uDeep: { value: new THREE.Color() } },
    vertexShader: 'varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `${SKY}${GLSL_NOISE} uniform float uTime, uDay, uGlow; uniform vec3 uDeep, uRoomCol[9]; uniform float uOn[9]; varying vec3 vP;
      void main(){
        vec3 V = vP - cameraPosition; float dist = length(V); V /= dist; float k = 1. / (1. + dist * .02);
        vec2 q = vP.xz; float t = uTime * .35;
        float a = vnoise3(vec3(q * vec2(.55, 1.3), t)) - .5, b = vnoise3(vec3(q * vec2(1.7, 3.6) + 9., t * 1.7)) - .5, c = vnoise3(vec3(q * vec2(5., 9.) + 3., t * 2.6)) - .5;
        vec3 N = normalize(vec3((a * .10 + b * .10 + c * .07) * k, 1., (a * .16 + b * .16 + c * .11) * k));
        vec3 R = reflect(V, N); R.y = abs(R.y);
        float F = .03 + .97 * pow(1. - max(dot(-V, N), 0.), 5.);
        vec3 col = mix(uDeep * (.75 + .5 * b), sky(R), clamp(F, 0., .92));
        // luci delle stanze: strisce verticali tremolanti
        vec3 r = normalize(vec3(V.x + N.x * 1.1, -V.y, V.z));
        for (int i = 0; i < 9; i++) { if (uOn[i] < .004) continue;
          vec3 w = vec3((mod(float(i), 3.) - 1.) * ${f(COL)}, 2. * ${f(SEA)} - 0. - (floor(float(i) / 3. + .01) * ${f(ROW)} + 1.05), .2);
          vec3 m = w - cameraPosition; vec3 d = V * (m.z / min(V.z, -.001));
          float dx = d.x - m.x + (b * 1.6 + c * 1.8 + a) * (.6 + .02 * dist), dy = d.y - m.y;
          col += uRoomCol[i] * uOn[i] * exp(-dx * dx * 1.9) * exp(-dy * dy * .09) * (.55 + .9 * smoothstep(-.1, .3, c + b)) * .62 * uGlow * step(m.z, 0.);
        }
        // schiuma contro lo scoglio
        float e = length((vP.xz - vec2(0., -1.7)) / vec2(8.35, 6.2)); float foam = smoothstep(1.16, 1.02, e + (a + b) * .12); col += foam * (.05 + .35 * uDay) * vec3(1., .95, 1.) * smoothstep(.0, .3, b + .2);
        col = mix(col, uHor, 1. - exp(-pow(dist * .0062, 2.)));
        gl_FragColor = vec4(col, 1.); ${OUT} }`,
  }));
  m.position.y = SEA; m.frustumCulled = false; return m;
}

export function halos() { // alone attorno a ogni finestra accesa
  const g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)); g.instanceCount = 9;
  g.setAttribute('aI', new THREE.InstancedBufferAttribute(new Float32Array(9).map((_, i) => i), 1));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { ...U, uFade: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float aI; uniform vec3 uRoomCol[9]; uniform float uOn[9]; varying vec3 vC; varying vec2 vU;
      void main(){ int i = int(aI + .5); vC = uRoomCol[i] * uOn[i]; vU = uv * 2. - 1.;
        vec4 c = viewMatrix * vec4((mod(aI, 3.) - 1.) * ${f(COL)}, floor(aI / 3. + .01) * ${f(ROW)} + 1.05, .3, 1.); c.xy += position.xy * vec2(5.2, 5.8); gl_Position = projectionMatrix * c; }`,
    fragmentShader: `uniform float uFade; varying vec3 vC; varying vec2 vU; void main(){ float r = length(vU); float a = pow(max(1. - r, 0.), 2.6); gl_FragColor = vec4(vC * a * .34 * uFade, 1.); ${OUT} }`,
  }));
  m.frustumCulled = false; m.renderOrder = 5; return m;
}

// Lucciole: la posizione è funzione dello stato (parola in cielo, giro nel giardino, volo verso la stanza), quindi lo scroll è reversibile
export function fireflies(n, points, rnd) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), word = new Float32Array(n * 3), seed = new Float32Array(n * 4), room = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const near = rnd() < .55, th = rnd() * Math.PI;
    pos.set(near ? [Math.cos(th) * (5.4 + rnd() * 5), Math.pow(rnd(), 1.7) * 5 - .1, Math.sin(th) * (3 + rnd() * 4.5)] : [(rnd() - .5) * 30, rnd() * 13 - 4.5, 2 + rnd() * 12], i * 3);
    word.set(points[i % points.length], i * 3); seed.set([rnd(), rnd(), rnd(), rnd()], i * 4); room[i] = Math.floor(rnd() * 9);
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aWord', new THREE.BufferAttribute(word, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4)); g.setAttribute('aRoom', new THREE.BufferAttribute(room, 1));
  const own = { uWord: { value: 1 }, uSize: { value: 1 }, uFade: { value: 1 }, uFly: { value: new Array(9).fill(0) }, uLeave: { value: 0 }, uMouse: { value: new THREE.Vector4() }, uWordPos: { value: new THREE.Vector4(0, 0, 0, 1) } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: { ...U, ...own }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      attribute vec3 aWord; attribute vec4 aSeed; attribute float aRoom; varying vec4 vC;
      uniform float uTime, uWord, uSize, uLeave, uFade, uFly[9]; uniform vec3 uRoomCol[9]; uniform vec4 uMouse, uWordPos;
      void main(){
        int i = int(aRoom + .5); vec4 s = aSeed; float t = uTime;
        vec3 wander = position + vec3(sin(t * (.23 + s.x * .3) + s.y * 40.), .7 * sin(t * (.31 + s.z * .3) + s.x * 40.), cos(t * (.19 + s.w * .3) + s.z * 40.)) * (.7 + s.w);
        vec3 w = uWordPos.xyz + aWord * uWordPos.w + vec3(sin(t * 1.3 + s.x * 50.), cos(t * 1.1 + s.y * 50.), sin(t + s.z * 50.)) * .045;
        float kw = smoothstep(0., 1., clamp(uWord * 1.6 - s.x * .6, 0., 1.));
        vec3 P = mix(wander, w, kw); P.y += sin(kw * 3.1416) * (s.y - .3) * 3.;
        // volo verso la lampada, poi giro lento dentro la stanza
        float f = clamp(uFly[i] * 1.7 - s.z * .7, 0., 1.); f = f * f * (3. - 2. * f);
        vec3 base = vec3((mod(aRoom, 3.) - 1.) * ${f(COL)}, floor(aRoom / 3. + .01) * ${f(ROW)}, 0.);
        float a = t * (.35 + s.x * .5) + s.y * 6.28; float inr = .25 + s.w * .95;
        vec3 lamp = base + vec3(${f(LAMP[0])} - .55 * s.x, .95 + s.y * .75, ${f(LAMP[2])} - .5 * s.w) + vec3(cos(a) * inr * .7, sin(a * 1.3) * .26, sin(a) * inr);
        lamp = vec3(clamp(lamp.x, base.x - 1.38, base.x + 1.38), clamp(lamp.y, base.y + .1, base.y + 2.4), clamp(lamp.z, -4., -.25));
        lamp = mix(lamp, base + vec3((s.x - .5) * 1.0, .6 + s.y * 1.2, .5 + s.w * .5), uLeave);
        vec3 gate = base + vec3((s.x - .5) * .8, 1.1 + s.y * .5, .5);
        vec3 path = mix(mix(P, gate, f), mix(gate, lamp, f), f); P = mix(P, path, step(.0001, f));
        P = mix(P, wander + vec3(0., 3. + s.y * 5., 6.), uLeave * uLeave * f);
        vec2 md = P.xy - uMouse.xy; P.xy += normalize(md + 1e-4) * uMouse.w * .9 * exp(-dot(md, md) / 3.) * (1. - f);
        vec4 mv = viewMatrix * vec4(P, 1.); gl_Position = projectionMatrix * mv;
        float blink = mix(pow(.5 + .5 * sin(t * (1. + s.x * 1.6) + s.w * 60.), 2.), .65 + .35 * sin(t * 2. + s.y * 60.), max(kw, f));
        gl_PointSize = min(uSize * (1. + .35 * kw) * (.55 + s.y * .75) * mix(1., .62, f) / max(-mv.z, .8), 26.);
        vec3 yel = mix(vec3(1., .92, .34), vec3(.78, 1., .36), s.x);
        vC = vec4(mix(yel, uRoomCol[i] * 1.15 + .15, f), blink * uFade * mix(1., .8, f));
      }`,
    fragmentShader: `varying vec4 vC; void main(){ float r = length(gl_PointCoord - .5) * 2.; float a = pow(max(1. - r, 0.), 2.2) * .8 + smoothstep(.34, .12, r); gl_FragColor = vec4(vC.rgb * a * vC.a * 1.5, 1.); ${OUT} }`,
  }));
  m.frustumCulled = false; m.renderOrder = 6; m.userData.u = own; return m;
}
export { roomAt };
