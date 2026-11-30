// AUREA — mondo WebGL: pulviscolo dorato, metamorfosi roccia→villa, mare al tramonto.
// Un solo renderer (createStage del motore) e render manuale: si disegna solo la scena della sezione attiva.
import { THREE } from './_shared/engine/core.js';

const FULL_VERT = /* glsl */`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const NOISE = /* glsl */`
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 3; i++) { v += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return v;
}
`;

// ---------- metamorfosi: la roccia (key-start) fluisce nella villa (key-end) dentro un ciottolo che respira ----------
const META_FRAG = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D tA;
uniform sampler2D tB;
uniform vec2 uRes;
uniform vec2 uCenter;
uniform vec2 uAxes;
uniform vec2 uPointer;
uniform float uTime;
uniform float uP;
uniform float uEnter;
uniform float uImgAspect;
uniform vec3 uLime;
uniform vec3 uHoney;
${NOISE}
vec2 cover(vec2 uv) {
  float sa = uRes.x / uRes.y;
  vec2 s = sa > uImgAspect ? vec2(1.0, uImgAspect / sa) : vec2(sa / uImgAspect, 1.0);
  return (uv - 0.5) * s + 0.5;
}
void main() {
  vec2 uv = vUv;
  float t = uTime;
  float grow = smoothstep(0.0, 0.3, uP);
  float m = smoothstep(0.26, 0.74, uP);
  float z = smoothstep(0.8, 1.0, uP);

  // ciottolo: ellisse deformata da armoniche lente
  vec2 q = (uv - uCenter) * uRes / uAxes;
  float d = length(q);
  float th = atan(q.y, q.x);
  float wob = 1.0 + 0.05 * sin(3.0 * th + t * 0.35) + 0.035 * sin(5.0 * th - t * 0.27 + 1.7) + 0.02 * sin(7.0 * th + t * 0.5 + m * 3.0);
  float size = mix(0.3 * uEnter, 1.0, grow) + z * z * 3.2;
  float edge = size * wob;
  float aa = 1.6 / min(uAxes.x, uAxes.y);
  float inside = 1.0 - smoothstep(edge - aa, edge + aa, d);
  float rim = (1.0 - smoothstep(0.0, aa * 1.4, abs(d - edge - aa * 2.5))) * (1.0 - z);

  vec2 c = cover(uv);
  float n = fbm(c * 2.6 + vec2(0.0, t * 0.02));
  float n2 = fbm(c * 3.4 - vec2(t * 0.015, 0.0) + 5.3);
  float radial = 1.0 - length((uv - uCenter) * vec2(uRes.x / uRes.y, 1.0));
  float v = n * 0.55 + radial * 0.5;
  float f = mix(0.98, 0.1, m);
  float s = smoothstep(f - 0.075, f + 0.075, v);
  float band = 4.0 * s * (1.0 - s);
  vec2 flow = (vec2(n, n2) - 0.5) * (0.07 * band + 0.014 * sin(3.14159 * m));

  vec2 fA = vec2(0.55, 0.56);
  vec2 uvA = (c - fA) / (1.0 + 0.16 * grow + 0.08 * m) + fA + flow;
  vec2 fB = vec2(0.765, 0.585);
  vec2 uvB = (c - fB) / (1.14 - 0.14 * m + z * z * 5.0) + fB - flow * 0.7;
  vec3 a = texture2D(tA, uvA).rgb;
  vec3 b = texture2D(tB, uvB).rgb;
  vec3 col = mix(a, b, s);
  col += uHoney * band * 0.6;
  col *= 1.0 + band * 0.18;

  // luce che segue il puntatore e profondità verso il bordo
  float pl = exp(-dot(uv - uPointer, uv - uPointer) * 9.0);
  col += vec3(1.0, 0.82, 0.55) * pl * 0.07;
  col *= mix(1.0, 0.82, smoothstep(0.55, 1.0, d / max(edge, 0.001)) * (1.0 - z));

  // attraversare il sole: zoom-through fino al calcare chiaro della sezione successiva
  col = mix(col, vec3(1.0, 0.93, 0.8), smoothstep(0.35, 0.8, z));
  col = mix(col, uLime, smoothstep(0.78, 1.0, z));

  vec3 paper = uLime * (0.985 + 0.03 * noise(uv * uRes * 0.5));
  vec3 outCol = mix(paper, col, inside);
  outCol = mix(outCol, uHoney, rim * 0.9);
  gl_FragColor = vec4(outCol, 1.0);
}
`;

// ---------- l'orizzonte: cielo, sole, isolotto e mare in un solo shader ----------
const SEA_FRAG = (hq) => /* glsl */`
precision highp float;
varying vec2 vUv;
uniform vec2 uRes;
uniform float uTime;
uniform float uHour;
uniform float uSunX;
uniform float uReveal;
uniform float uCam;
uniform vec3 uInk;
uniform vec3 uHoney;
uniform float uIsle;
${NOISE}
const float FOCAL = 1.6;
const float PITCH = -0.04;

vec3 skyCol(vec3 rd, vec3 sd, float hour) {
  float y = max(rd.y, 0.0);
  vec3 zenG = vec3(0.23, 0.29, 0.48), horG = vec3(1.0, 0.62, 0.33);
  vec3 zenB = vec3(0.04, 0.1, 0.21), horB = vec3(0.72, 0.6, 0.76);
  vec3 zen = mix(zenG, zenB, hour), hor = mix(horG, horB, hour);
  vec3 mid = mix(vec3(0.84, 0.5, 0.5), vec3(0.42, 0.36, 0.56), hour);
  float k = pow(min(y * 2.6, 1.0), 0.55);
  vec3 col = k < 0.5 ? mix(hor, mid, k * 2.0) : mix(mid, zen, k * 2.0 - 1.0);
  float sdot = max(dot(rd, sd), 0.0);
  vec3 sunC = mix(vec3(1.0, 0.55, 0.24), vec3(0.95, 0.42, 0.4), hour);
  float vis = smoothstep(-0.06, 0.02, sd.y);
  col += sunC * pow(sdot, 8.0) * 0.22 * (1.0 - hour * 0.5);
  col += sunC * pow(sdot, 90.0) * 0.3 * vis;
  col = min(col, vec3(1.0, 0.86, 0.7));
  col = mix(col, vec3(1.0, 0.97, 0.9), smoothstep(0.99955, 0.99972, sdot) * vis * step(0.0, rd.y));
  // velature di nuvole sottili
  float cl = fbm(vec2(rd.x / max(rd.y + 0.12, 0.05) * 1.2 + uTime * 0.01, rd.y * 22.0));
  col = mix(col, mix(vec3(1.0, 0.72, 0.5), vec3(0.55, 0.45, 0.62), hour), smoothstep(0.55, 0.85, cl) * smoothstep(0.32, 0.03, y) * smoothstep(0.0, 0.02, y) * 0.35);
  return col;
}

float waves(vec2 p, float t) {
  float h = sin(p.x * 0.32 + t * 0.55 + sin(p.y * 0.21)) * 0.32;
  h += sin(p.x * 0.78 - p.y * 0.6 + t * 1.05) * 0.16;
  h += sin(-p.x * 1.4 + p.y * 1.15 + t * 1.6) * 0.08;
  h += (noise(p * 1.5 + vec2(t * 0.25, 0.0)) - 0.5) * 0.16;
  ${hq ? 'h += (noise(p * 3.9 - vec2(0.0, t * 0.45)) - 0.5) * 0.06;' : ''}
  return h;
}

void main() {
  vec2 frag = vUv * uRes;
  vec2 uvc = (frag - 0.5 * uRes) / uRes.y;
  float hour = uHour;
  vec3 ro = vec3(0.0, uCam, 0.0);
  vec3 rd = normalize(vec3(uvc.x, uvc.y + PITCH, FOCAL));
  float sunY = mix(0.065, -0.045, smoothstep(0.0, 0.92, hour));
  vec3 sd = normalize(vec3(uSunX, sunY, FOCAL));

  vec3 col;
  if (rd.y >= 0.0) {
    col = skyCol(rd, sd, hour);
    // l'isolotto all'orizzonte, con le luci della casa che si accendono all'ora blu
    float ax = rd.x / rd.z;
    float ix = ax - uIsle;
    float prof = 0.03 * exp(-pow(ix / 0.1, 2.0)) + 0.012 * exp(-pow((ix - 0.16) / 0.045, 2.0));
    prof += (noise(vec2(ax * 45.0, 1.0)) - 0.5) * 0.003 * smoothstep(0.001, 0.01, prof);
    float lim = prof * FOCAL * 0.62;
    float isl = 1.0 - smoothstep(lim - 0.0012, lim + 0.0012, rd.y);
    if (isl > 0.0) {
      vec3 rock = mix(vec3(0.42, 0.27, 0.2), vec3(0.08, 0.08, 0.13), hour);
      col = mix(col, rock, 0.92 * isl);
      float lights = 0.0;
      lights += exp(-pow((ix + 0.03) * 260.0, 2.0) - pow((rd.y - 0.006) * 900.0, 2.0));
      lights += exp(-pow((ix - 0.02) * 260.0, 2.0) - pow((rd.y - 0.011) * 900.0, 2.0));
      lights += exp(-pow((ix + 0.005) * 300.0, 2.0) - pow((rd.y - 0.003) * 900.0, 2.0)) * 0.8;
      col += vec3(1.0, 0.72, 0.38) * lights * isl * smoothstep(0.35, 0.9, hour) * 1.4;
    }
  } else {
    float t = -ro.y / rd.y;
    vec3 pos = ro + rd * t;
    float e = 0.04 + t * 0.002;
    float h0 = waves(pos.xz, uTime);
    vec3 n = normalize(vec3(h0 - waves(pos.xz + vec2(e, 0.0), uTime), e * 3.2, h0 - waves(pos.xz + vec2(0.0, e), uTime)));
    n = normalize(mix(n, vec3(0.0, 1.0, 0.0), smoothstep(20.0, 120.0, t)));
    vec3 rf = reflect(rd, n);
    rf.y = abs(rf.y);
    float fres = 0.03 + 0.97 * pow(1.0 - max(dot(-rd, n), 0.0), 5.0);
    vec3 deep = mix(vec3(0.05, 0.15, 0.24), vec3(0.015, 0.05, 0.11), hour);
    col = mix(deep, skyCol(rf, sd, hour), fres);
    float vis = smoothstep(-0.06, 0.03, sd.y);
    float sp = max(dot(rf, sd), 0.0);
    vec3 sunC = mix(vec3(1.0, 0.74, 0.4), vec3(0.9, 0.45, 0.4), hour);
    col += sunC * (pow(sp, 320.0) * 3.2 + pow(sp, 36.0) * 0.32) * vis;
    vec3 hor = mix(vec3(1.0, 0.66, 0.4), vec3(0.62, 0.52, 0.68), hour);
    col = mix(col, hor, 1.0 - exp(-t * 0.014));
  }

  // il cerchio di luce che si apre dal sole (transizione dagli interni)
  vec2 sunUv = vec2(sd.x / sd.z * FOCAL, sd.y / sd.z * FOCAL - PITCH);
  float dist = length(uvc - sunUv);
  float R = uReveal * uReveal * 1.9;
  float px = 1.5 / uRes.y;
  float inside = 1.0 - smoothstep(R - px, R + px, dist);
  float ring = (1.0 - smoothstep(0.0, px * 2.0, abs(dist - R - px * 3.0))) * step(0.001, uReveal) * (1.0 - smoothstep(0.85, 1.0, uReveal));
  col = mix(uInk, col, inside);
  col = mix(col, uHoney, ring);

  // vignettatura morbida e grana sottile
  col *= 1.0 - 0.28 * pow(length(vUv - 0.5) * 1.25, 2.4);
  col += (hash(frag + fract(uTime) * 61.0) - 0.5) * 0.018;
  gl_FragColor = vec4(col, 1.0);
}
`;

const BLIT_FRAG = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D tMap;
void main() { gl_FragColor = vec4(texture2D(tMap, vUv).rgb, 1.0); }
`;

// ---------- pulviscolo dorato nella luce radente ----------
const DUST_VERT = /* glsl */`
attribute float aSeed;
uniform float uTime;
uniform float uSize;
uniform float uPixel;
varying float vA;
void main() {
  vec3 p = position;
  p.y += mod(p.y + 6.0 + uTime * (0.05 + aSeed * 0.08), 12.0) - 6.0 - p.y;
  p.x += sin(uTime * 0.17 + aSeed * 31.0) * 0.35;
  p.z += cos(uTime * 0.13 + aSeed * 17.0) * 0.25;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = min(uSize * uPixel * (0.35 + aSeed) / max(-mv.z, 0.1), 40.0 * uPixel);
  vA = (0.45 + 0.55 * sin(uTime * (0.6 + aSeed) + aSeed * 40.0)) * smoothstep(0.2, 2.0, -mv.z);
  gl_Position = projectionMatrix * mv;
}
`;
const DUST_FRAG = /* glsl */`
precision highp float;
uniform vec3 uColor;
uniform float uOpacity;
varying float vA;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  a *= a * vA * uOpacity;
  gl_FragColor = vec4(uColor * a, a);
}
`;

export function createWorld(stage, { mobile, texA, texB, imgAspect }) {
  const { renderer, camera } = stage;
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.PlaneGeometry(2, 2);
  // colori in spazio sRGB, senza conversioni (gli shader scrivono direttamente valori sRGB)
  const v3 = (hex) => new THREE.Vector3(((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255);
  const lime = 0xEFE6D8, honey = 0xC9A24A, ink = 0x1B1712;

  const size = new THREE.Vector2();
  renderer.getDrawingBufferSize(size);

  // metamorfosi
  const metaMat = new THREE.ShaderMaterial({
    vertexShader: FULL_VERT, fragmentShader: META_FRAG, depthTest: false, depthWrite: false,
    uniforms: {
      tA: { value: texA }, tB: { value: texB }, uRes: { value: size.clone() },
      uCenter: { value: new THREE.Vector2(0.64, 0.5) }, uAxes: { value: new THREE.Vector2(400, 300) },
      uPointer: { value: new THREE.Vector2(0.5, 0.5) }, uTime: { value: 0 }, uP: { value: 0 }, uEnter: { value: 0 },
      uImgAspect: { value: imgAspect }, uLime: { value: v3(lime) }, uHoney: { value: v3(honey) },
    },
  });
  const metaScene = new THREE.Scene();
  metaScene.add(new THREE.Mesh(quad, metaMat));
  // anche la metamorfosi gira a risoluzione ridotta (le foto restano morbide, il costo scende di circa la metà)
  const metaScale = mobile ? 0.6 : 0.72;
  const rtMeta = new THREE.WebGLRenderTarget(Math.max(2, size.x * metaScale), Math.max(2, size.y * metaScale), { depthBuffer: false });

  // mare: risoluzione interna ridotta, poi ingrandito (shader a tutto schermo)
  const seaScale = mobile ? 0.42 : 0.55;
  const rt = new THREE.WebGLRenderTarget(Math.max(2, size.x * seaScale), Math.max(2, size.y * seaScale), { depthBuffer: false });
  const seaMat = new THREE.ShaderMaterial({
    vertexShader: FULL_VERT, fragmentShader: SEA_FRAG(!mobile), depthTest: false, depthWrite: false,
    uniforms: {
      uRes: { value: new THREE.Vector2(rt.width, rt.height) }, uTime: { value: 0 }, uHour: { value: 0 },
      uSunX: { value: 0 }, uReveal: { value: 0 }, uCam: { value: 2.2 }, uIsle: { value: 0.24 }, uInk: { value: v3(ink) }, uHoney: { value: v3(honey) },
    },
  });
  const seaScene = new THREE.Scene();
  seaScene.add(new THREE.Mesh(quad, seaMat));
  const blitMat = new THREE.ShaderMaterial({ vertexShader: FULL_VERT, fragmentShader: BLIT_FRAG, uniforms: { tMap: { value: rt.texture } }, depthTest: false, depthWrite: false });
  const blitScene = new THREE.Scene();
  blitScene.add(new THREE.Mesh(quad, blitMat));

  // pulviscolo
  const count = mobile ? 260 : 820;
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 16;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 12;
    pos[i * 3 + 2] = -Math.random() * 16 + 4;
    seed[i] = Math.random();
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const dustMat = new THREE.ShaderMaterial({
    vertexShader: DUST_VERT, fragmentShader: DUST_FRAG, transparent: true, depthWrite: false, depthTest: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 }, uSize: { value: mobile ? 60 : 72 }, uPixel: { value: renderer.getPixelRatio() },
      uColor: { value: new THREE.Vector3(1.0, 0.8, 0.45) }, uOpacity: { value: 0.8 },
    },
  });
  const dust = new THREE.Points(g, dustMat);
  dust.frustumCulled = false;
  const dustScene = new THREE.Scene();
  dustScene.add(dust);

  function setLayout(w, h) {
    renderer.getDrawingBufferSize(size);
    rtMeta.setSize(Math.max(2, Math.round(size.x * metaScale)), Math.max(2, Math.round(size.y * metaScale)));
    metaMat.uniforms.uRes.value.set(rtMeta.width, rtMeta.height);
    const portrait = w / h < 1;
    const dpr = rtMeta.width / w;
    if (portrait) {
      metaMat.uniforms.uCenter.value.set(0.5, 0.49);
      metaMat.uniforms.uAxes.value.set(w * 0.43 * dpr, h * 0.235 * dpr);
    } else {
      metaMat.uniforms.uCenter.value.set(0.64, 0.5);
      metaMat.uniforms.uAxes.value.set(w * 0.3 * dpr, h * 0.39 * dpr);
    }
    seaMat.uniforms.uIsle.value = portrait ? 0.075 : 0.26;
    rt.setSize(Math.max(2, Math.round(size.x * seaScale)), Math.max(2, Math.round(size.y * seaScale)));
    seaMat.uniforms.uRes.value.set(rt.width, rt.height);
    dustMat.uniforms.uPixel.value = renderer.getPixelRatio();
  }
  setLayout(window.innerWidth, window.innerHeight);
  stage.onResize(setLayout);

  function render(mode, t) {
    renderer.autoClear = false;
    renderer.setRenderTarget(null);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    if (mode === 'meta') {
      metaMat.uniforms.uTime.value = t;
      renderer.setRenderTarget(rtMeta);
      renderer.render(metaScene, ortho);
      renderer.setRenderTarget(null);
      blitMat.uniforms.tMap.value = rtMeta.texture;
      renderer.render(blitScene, ortho);
    } else if (mode === 'sea') {
      seaMat.uniforms.uTime.value = t;
      renderer.setRenderTarget(rt);
      renderer.render(seaScene, ortho);
      renderer.setRenderTarget(null);
      blitMat.uniforms.tMap.value = rt.texture;
      renderer.render(blitScene, ortho);
    }
    dustMat.uniforms.uTime.value = t;
    renderer.render(dustScene, camera);
  }

  return { metaMat, seaMat, dustMat, dust, render };
}
