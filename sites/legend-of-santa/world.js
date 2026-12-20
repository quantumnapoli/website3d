// Strumenti comuni del mondo: cielo, neve, la luce guida, materiali con la neve che si posa.
import * as THREE from 'three';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Generatore pseudo-casuale con seme, così il mondo è sempre lo stesso. */
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

let _glow;
/** Texture di un bagliore morbido (per la luce guida, le finestre, le stelle). */
export function glowTexture() {
  if (_glow) return _glow;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.12, 'rgba(255,255,255,.85)');
  gr.addColorStop(0.35, 'rgba(255,255,255,.22)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  _glow = new THREE.CanvasTexture(c);
  _glow.colorSpace = THREE.SRGBColorSpace;
  return _glow;
}

export function glowSprite(color = 0xf2c879, scale = 1, opacity = 1) {
  const m = new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const s = new THREE.Sprite(m);
  s.scale.setScalar(scale);
  return s;
}

/** Cupola del cielo: gradiente con tre colori + stelle procedurali. */
export function createSky() {
  const uniforms = {
    uTop: { value: new THREE.Color(0x02040b) },
    uMid: { value: new THREE.Color(0x0a1430) },
    uBot: { value: new THREE.Color(0x1a2240) },
    uStars: { value: 1 },
    uTime: { value: 0 },
    uSun: { value: new THREE.Vector3(0, 0.1, -1).normalize() },
    uSunCol: { value: new THREE.Color(0x000000) },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w; }`,
    fragmentShader: `
      varying vec3 vDir; uniform vec3 uTop,uMid,uBot,uSunCol; uniform float uStars,uTime; uniform vec3 uSun;
      float h(vec3 p){ p = fract(p*0.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      void main(){
        float y = vDir.y;
        vec3 c = mix(uBot, uMid, smoothstep(-0.15, 0.18, y));
        c = mix(c, uTop, smoothstep(0.18, 0.75, y));
        float sd = max(dot(normalize(vDir), uSun), 0.);
        c += uSunCol * (pow(sd, 6.) * .55 + pow(sd, 120.) * 1.2);
        vec3 q = floor(vDir * 340.);
        float s = h(q);
        float tw = .6 + .4 * sin(uTime * 2. + s * 40.);
        float star = step(.9965, s) * smoothstep(0.02, .35, y) * tw;
        c += vec3(1., .96, .88) * star * uStars;
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return { mesh, uniforms };
}

/** Neve: punti che cadono in un volume che segue la camera. */
export function createSnow(count = 2600) {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  const r = rng(7);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (r() - 0.5) * 40; pos[i * 3 + 1] = (r() - 0.5) * 24; pos[i * 3 + 2] = (r() - 0.5) * 40;
    seed[i] = r();
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const uniforms = {
    uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uAmount: { value: 1 },
    uWind: { value: new THREE.Vector2(0.4, 0) }, uSize: { value: 60 }, uColor: { value: new THREE.Color(0xeef1f6) },
    uRush: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, fog: false,
    vertexShader: `
      attribute float seed; uniform float uTime, uSize, uAmount, uRush; uniform vec3 uCam; uniform vec2 uWind; varying float vA;
      void main(){
        vec3 p = position;
        float fall = uTime * (0.6 + seed * 0.9);
        p.y -= fall; p.x += sin(uTime * .7 + seed * 30.) * .6 + uWind.x * uTime; p.z += cos(uTime * .5 + seed * 20.) * .5 + uWind.y * uTime + uRush * uTime * 14.;
        vec3 box = vec3(40., 24., 40.);
        p = mod(p - uCam + box * .5, box) - box * .5 + uCam;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * mv;
        float d = -mv.z;
        vA = step(seed, uAmount) * smoothstep(0.3, 2.5, d) * (1. - smoothstep(14., 20., d));
        gl_PointSize = uSize * (.35 + seed * .65) / d;
      }`,
    fragmentShader: `
      uniform vec3 uColor; varying float vA;
      void main(){ vec2 c = gl_PointCoord - .5; float a = smoothstep(.5, .1, length(c)) * vA; if (a < .01) discard; gl_FragColor = vec4(uColor, a * .85); }`,
  });
  const points = new THREE.Points(g, mat);
  points.frustumCulled = false;
  return { points, uniforms };
}

/** Uniform condivise dai materiali: quanta neve si posa e quanto sono accese le finestre. */
export const shared = { uSnow: { value: 0 }, uTime: { value: 0 }, uSnowEdge: { value: 1e4 } };

/** Patch di un MeshStandardMaterial: la neve si posa sulle superfici rivolte verso l'alto. */
export function snowy(mat, { amount = 1 } = {}) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uSnow = shared.uSnow; sh.uniforms.uSnowEdge = shared.uSnowEdge;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWN; varying vec3 vWP;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWN = normalize(mat3(modelMatrix) * objectNormal);\n#ifdef USE_INSTANCING\nvWN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal);\n#endif\nvWP = (modelMatrix * vec4(transformed,1.)).xyz;\n#ifdef USE_INSTANCING\nvWP = (modelMatrix * instanceMatrix * vec4(transformed,1.)).xyz;\n#endif');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uSnow, uSnowEdge; varying vec3 vWN; varying vec3 vWP;\nfloat hs(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }\nfloat vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hs(i), hs(i+vec2(1.,0.)), f.x), mix(hs(i+vec2(0.,1.)), hs(i+vec2(1.,1.)), f.x), f.y); }')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float n = (vn(vWP.xz * 1.3) - .5) * .3 * max(vWN.y, 0.);
        float cover = smoothstep(.45, .85, vWN.y + n) * uSnow * ${amount.toFixed(2)} * (1. - smoothstep(uSnowEdge - 8., uSnowEdge + 8., vWP.z));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.92, .95, 1.), cover);`);
  };
  mat.customProgramCacheKey = () => 'snowy' + amount;
  return mat;
}

/** Imposta una InstancedMesh da un elenco di trasformazioni. */
export function instanced(geo, mat, items) {
  const m = new THREE.InstancedMesh(geo, mat, items.length);
  const d = new THREE.Object3D();
  items.forEach((it, i) => {
    d.position.set(it.x || 0, it.y || 0, it.z || 0);
    d.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0);
    if (it.s !== undefined) d.scale.setScalar(it.s); else d.scale.set(it.sx || 1, it.sy || 1, it.sz || 1);
    d.updateMatrix();
    m.setMatrixAt(i, d.matrix);
    if (it.color !== undefined) m.setColorAt(i, new THREE.Color(it.color));
  });
  m.instanceMatrix.needsUpdate = true;
  return m;
}

/** Campionamento di punti sulla superficie di una mesh (pesato sull'area dei triangoli). */
export function samplePoints(meshes, count, rand = Math.random) {
  const tris = [];
  let total = 0;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (const mesh of meshes) {
    mesh.updateWorldMatrix(true, false);
    const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i += 3) {
      a.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld);
      b.fromBufferAttribute(p, i + 1).applyMatrix4(mesh.matrixWorld);
      c.fromBufferAttribute(p, i + 2).applyMatrix4(mesh.matrixWorld);
      const area = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).length() * 0.5;
      total += area;
      tris.push({ a: a.clone(), b: b.clone(), c: c.clone(), cum: total, tag: mesh.userData.tag || 0, col: mesh.userData.pointColor });
    }
  }
  const out = [];
  for (let i = 0; i < count; i++) {
    const r = rand() * total;
    let lo = 0, hi = tris.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (tris[mid].cum < r) lo = mid + 1; else hi = mid; }
    const t = tris[lo];
    let u = rand(), v = rand();
    if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const p = t.a.clone().addScaledVector(new THREE.Vector3().subVectors(t.b, t.a), u).addScaledVector(new THREE.Vector3().subVectors(t.c, t.a), v);
    out.push({ p, tag: t.tag, col: t.col });
  }
  return out;
}
