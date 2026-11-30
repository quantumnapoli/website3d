// NOIR 27 — scena Three.js narrativa.
// Una goccia d'essenza (guscio di vetro con fresnel, vertici mossi da noise) che con un morph target
// diventa il flacone sfaccettato; il tappo d'ottone a pietra spaccata si assembla da frammenti; il flacone
// si posa su uno specchio nero con onde concentriche. Particelle d'oro (le "note") orbitano e cambiano colore.
import { THREE, isMobile } from './_shared/engine/core.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

export const H = 0.84; // mezza altezza del corpo del flacone
const FOV_HALF = (35 / 2) * Math.PI / 180;

/* ---------- ambiente: softbox e strisce d'oro per riflessi e rifrazioni ---------- */
function makeEnvironment(renderer) {
  const env = new THREE.Scene();
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(20, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec3 vP; void main(){ float h = vP.y * 0.5 + 0.5; vec3 c = mix(vec3(0.004, 0.003, 0.002), vec3(0.07, 0.04, 0.016), smoothstep(0.4, 1.0, h)); gl_FragColor = vec4(c, 1.0); }',
    }),
  );
  env.add(sky);
  const panel = (w, h, color, k, pos) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); env.add(m);
  };
  panel(10, 3, 0xfff0d8, 2.4, [0, 9, 1.5]); // softbox alto
  panel(1.1, 13, 0xd9b26f, 4.0, [-8, 0, -2.5]); // striscia oro (rim sinistro)
  panel(0.8, 13, 0xd9b26f, 3.2, [8, 1, -3.5]); // striscia oro (rim destro)
  panel(5, 6, 0xb8752a, 1.2, [0, 1, -9]); // fondo ambra
  panel(7, 1.6, 0xffe5c2, 0.9, [3, 2, 8]); // fill frontale
  // strisce verticali tutt'intorno: ogni faccia del vetro, ruotando, incontra un filo di luce
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.3;
    panel(0.35, 9, i % 2 ? 0xd9b26f : 0xfff1dc, i % 2 ? 2.6 : 1.8, [Math.cos(a) * 9, 0.5, Math.sin(a) * 9]);
  }
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(env, 0.035).texture;
  pm.dispose();
  return tex;
}

/* ---------- geometria: sfera (goccia) + morph target (flacone sfaccettato) ---------- */
const CORNERS = [0.73, 0.59, 0.7, 0.57, 0.75, 0.6, 0.69, 0.56, 0.72]; // 9 lati irregolari × 3 fasce = 27 facce
const DEPTH = 0.8;
// rotazione a gradini per fascia, allineata alle colonne della mesh: spigoli puliti, gemma ritorta
const SEG = isMobile ? 63 : 81;
const COL = (Math.PI * 2) / SEG;
const TW_B = [-(isMobile ? 3 : 4) * COL, 0, (isMobile ? 3 : 4) * COL];
function polyRadius(a) {
  const n = CORNERS.length, step = (Math.PI * 2) / n;
  const aa = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const k = Math.min(n - 1, Math.floor(aa / step));
  const a0 = k * step, a1 = (k + 1) * step;
  const r0 = CORNERS[k], r1 = CORNERS[(k + 1) % n];
  const p0x = Math.cos(a0) * r0, p0y = Math.sin(a0) * r0;
  const ex = Math.cos(a1) * r1 - p0x, ey = Math.sin(a1) * r1 - p0y;
  const dx = Math.cos(aa), dy = Math.sin(aa);
  return (p0x * ey - p0y * ex) / (dx * ey - dy * ex);
}
// v: 0 = polo alto, 1 = polo basso → [y, fattore radiale, zona]
// zone: 0 tappo piatto, 1 spalla, 2 parete, 3 smusso basso, 4 fondo
function profile(v) {
  if (v < 0.07) return [H, 0.74 * (v / 0.07), 0];
  if (v < 0.15) { const t = (v - 0.07) / 0.08; return [H - 0.14 * t, 0.74 + 0.26 * t, 1]; }
  if (v < 0.87) { const t = (v - 0.15) / 0.72; return [H - 0.14 - t * (2 * H - 0.22), 1, 2]; }
  if (v < 0.93) { const t = (v - 0.87) / 0.06; return [-H + 0.08 - 0.08 * t, 1 - 0.1 * t, 3]; }
  const t = (v - 0.93) / 0.07; return [-H, 0.9 * (1 - t), 4];
}
const BAND_TILT = [-0.2, 0.02, 0.26];
const bandOf = (h01) => (h01 < 0.36 ? 0 : h01 < 0.68 ? 1 : 2);
/** Normale della faccia (lato k, fascia b): spigoli netti anche dove la geometria è curva. */
function facetNormal(theta, zone, h01, out) {
  if (zone === 0) return out.set(0, 1, 0);
  if (zone === 4) return out.set(0, -1, 0);
  const b = zone === 1 ? 2 : zone === 3 ? 0 : bandOf(h01);
  const tw = TW_B[b];
  const n = CORNERS.length, step = (Math.PI * 2) / n;
  const a = (((theta - tw) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const k = Math.min(n - 1, Math.floor(a / step));
  const pt = (ang, r) => [-Math.cos(ang + tw) * r, Math.sin(ang + tw) * r * DEPTH];
  const [x0, z0] = pt(k * step, CORNERS[k]);
  const [x1, z1] = pt((k + 1) * step, CORNERS[(k + 1) % n]);
  let nx = z1 - z0, nz = -(x1 - x0);
  if (nx * (x0 + x1) + nz * (z0 + z1) < 0) { nx = -nx; nz = -nz; }
  const tilt = zone === 1 ? 1.1 : zone === 3 ? -1.1 : BAND_TILT[b];
  const l = Math.hypot(nx, nz);
  return out.set(nx / l, tilt, nz / l).normalize();
}
function buildMorphGeometry() {
  const R = 0.72;
  const geo = new THREE.SphereGeometry(R, SEG, isMobile ? 36 : 48).toNonIndexed();
  const p = geo.attributes.position.array;
  const tgt = new Float32Array(p.length);
  const meta = new Float32Array((p.length / 3) * 3); // theta, zona, h01 per vertice
  for (let i = 0, j = 0; i < p.length; i += 3, j += 3) {
    const x = p[i], y = p[i + 1], z = p[i + 2];
    const v = Math.acos(clamp(y / R, -1, 1)) / Math.PI;
    const th = Math.atan2(z, -x);
    const [ty, rf, zone] = profile(v);
    const h01 = (ty + H) / (2 * H);
    const band = zone <= 1 ? 2 : zone >= 3 ? 0 : bandOf(h01);
    const rad = polyRadius(th - TW_B[band]) * (0.93 + 0.09 * Math.sin(h01 * Math.PI)) * rf;
    tgt[i] = -Math.cos(th) * rad;
    tgt[i + 1] = ty;
    tgt[i + 2] = Math.sin(th) * rad * DEPTH;
    meta[j] = th; meta[j + 1] = zone; meta[j + 2] = h01;
  }
  // normali per faccia dal baricentro del triangolo
  const tn = new Float32Array(p.length);
  const nrm = new THREE.Vector3();
  for (let i = 0; i < tgt.length; i += 9) {
    const cx = (tgt[i] + tgt[i + 3] + tgt[i + 6]) / 3;
    const cz = (tgt[i + 2] + tgt[i + 5] + tgt[i + 8]) / 3;
    const zone = Math.round((meta[i + 1] + meta[i + 4] + meta[i + 7]) / 3);
    const h01 = (meta[i + 2] + meta[i + 5] + meta[i + 8]) / 3;
    const th = Math.atan2(cz / DEPTH, -cx);
    facetNormal(th, zone, h01, nrm);
    for (let k = 0; k < 3; k++) { tn[i + k * 3] = nrm.x; tn[i + k * 3 + 1] = nrm.y; tn[i + k * 3 + 2] = nrm.z; }
  }
  geo.morphAttributes.position = [new THREE.BufferAttribute(tgt, 3)];
  geo.morphAttributes.normal = [new THREE.BufferAttribute(tn, 3)];
  geo.computeBoundingSphere();
  geo.boundingSphere.radius = 2.2;
  return geo;
}

/* vertici della goccia mossi da noise (solo finché è goccia) */
function addWobble(mat, U) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = U.uTime;
    sh.uniforms.uWobble = U.uWobble;
    sh.vertexShader = 'uniform float uTime;\nuniform float uWobble;\n' + sh.vertexShader.replace(
      '#include <morphtarget_vertex>',
      `#include <morphtarget_vertex>
      vec3 nd = normalize(position);
      float nz = sin(nd.x * 3.1 + uTime * 1.1) * sin(nd.y * 2.7 - uTime * 0.9) * sin(nd.z * 3.4 + uTime * 0.7)
               + 0.5 * sin(nd.x * 6.3 - uTime * 1.7 + nd.y * 5.1) * sin(nd.z * 4.2 + uTime * 1.3);
      transformed += nd * nz * uWobble;`,
    );
  };
  mat.customProgramCacheKey = () => 'noir27-wobble';
}
function addGlow(mat, U) {
  addWobble(mat, U);
  const base = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh) => {
    base(sh);
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      float facing = abs(dot(normalize(-vViewPosition), normal));
      totalEmissiveRadiance *= 0.12 + 1.15 * pow(facing, 2.2);`,
    );
  };
  mat.customProgramCacheKey = () => 'noir27-glow';
}

function rockGeometry(seed) {
  const g = new THREE.IcosahedronGeometry(0.27, 1);
  const pos = g.attributes.position;
  const v = new THREE.Vector3();
  const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + seed * 19.3) * 43758.5453; return s - Math.floor(s); };
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const k = 0.8 + 0.34 * hash(Math.round(v.x * 1e3), Math.round(v.y * 1e3), Math.round(v.z * 1e3));
    v.multiplyScalar(k);
    if (v.x * (seed > 0 ? -1 : 1) > 0.05) v.x *= 0.55; // faccia di frattura piatta verso l'altro frammento
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

/* ---------- un "rig" flacone: corpo, essenza interna, tappo (e ingredienti per la goccia) ---------- */
function makeRig(geo, mats, withBits, liquidGeo = geo) {
  const group = new THREE.Group();
  const outer = new THREE.Mesh(geo, mats.glass);
  const inner = new THREE.Mesh(liquidGeo, mats.essence);
  outer.renderOrder = 2;
  group.add(inner, outer);
  outer.updateMorphTargets(); inner.updateMorphTargets();

  const cap = new THREE.Group();
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.16, 40), mats.gold);
  const rockA = new THREE.Mesh(rockGeometry(1), mats.goldRock);
  const rockB = new THREE.Mesh(rockGeometry(-1), mats.goldRock);
  cap.add(collar, rockA, rockB);
  group.add(cap);
  const capParts = [
    { m: collar, end: { p: [0, H + 0.08, 0], r: [0, 0, 0], s: [1, 1, 1] }, from: { p: [0, H + 1.9, 0.4], r: [0.6, 1.2, 0.2] } },
    { m: rockA, end: { p: [-0.13, H + 0.4, 0.0], r: [0.12, 0.35, 0.3], s: [0.95, 1.08, 0.8] }, from: { p: [-1.7, H + 1.3, 0.7], r: [2.2, -1.4, 1.1] } },
    { m: rockB, end: { p: [0.16, H + 0.43, 0.02], r: [-0.1, -0.42, -0.28], s: [0.86, 1.16, 0.76] }, from: { p: [1.8, H + 1.1, -0.6], r: [-1.6, 2.1, -1.3] } },
  ];
  capParts.forEach((c) => c.m.scale.set(...c.end.s));

  let bits = null;
  if (withBits) {
    bits = new THREE.Group();
    const pepper = new THREE.MeshStandardMaterial({ color: 0xc2465e, roughness: 0.45, emissive: 0x3a0a14 });
    const petal = new THREE.MeshStandardMaterial({ color: 0x6a1a2c, roughness: 0.6, emissive: 0x24060e, side: THREE.DoubleSide });
    const saffron = new THREE.MeshStandardMaterial({ color: 0xd6431b, roughness: 0.5, emissive: 0x7a1a06 });
    const oud = new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.85 });
    const rnd = (s) => { const x = Math.sin(s * 91.7) * 1e4; return x - Math.floor(x); };
    const place = (m, i) => {
      const r = 0.12 + rnd(i) * 0.3, a = rnd(i + 7) * Math.PI * 2, e = (rnd(i + 3) - 0.5) * 1.6;
      m.position.set(Math.cos(a) * r, Math.sin(e) * r, Math.sin(a) * r);
      m.rotation.set(rnd(i + 1) * 6, rnd(i + 2) * 6, rnd(i + 4) * 6);
      m.userData.spin = 0.2 + rnd(i + 5) * 0.6;
      bits.add(m);
    };
    for (let i = 0; i < 7; i++) place(new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 8), pepper), i);
    const pg = new THREE.PlaneGeometry(0.34, 0.26, 8, 6);
    const pp = pg.attributes.position;
    for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i); pp.setZ(i, -1.6 * x * x - 0.8 * y * y + 0.4 * x * y); }
    pg.computeVertexNormals();
    for (let i = 0; i < 2; i++) place(new THREE.Mesh(pg, petal), 20 + i);
    const sg = new THREE.CylinderGeometry(0.006, 0.006, 0.3, 4);
    for (let i = 0; i < 6; i++) place(new THREE.Mesh(sg, saffron), 40 + i);
    place(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.055, 0.06), oud), 60);
    group.add(bits);
  }
  return { group, outer, inner, cap, capParts, bits };
}

/* ---------- particelle d'oro: orbite calcolate nello shader ---------- */
function makeNotes(count) {
  const g = new THREE.BufferGeometry();
  const orbit = new Float32Array(count * 4);
  const seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    orbit[i * 4] = 1.3 + Math.pow(Math.random(), 0.8) * 2.3;
    orbit[i * 4 + 1] = Math.random() * Math.PI * 2;
    orbit[i * 4 + 2] = (0.04 + Math.random() * 0.16) * (Math.random() < 0.5 ? -1 : 1);
    orbit[i * 4 + 3] = (Math.random() - 0.5) * 2.6;
    seed[i] = Math.random();
  }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  g.setAttribute('aOrbit', new THREE.BufferAttribute(orbit, 4));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const U = {
    uTime: { value: 0 }, uSpread: { value: 3 }, uSize: { value: 0.034 }, uPix: { value: 800 },
    uOpacity: { value: 0 }, uColA: { value: new THREE.Color(0xf0cf8a) }, uColB: { value: new THREE.Color(0xb8752a) },
    uCenter: { value: new THREE.Vector3() }, uFlat: { value: 0.3 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec4 aOrbit; attribute float aSeed;
      uniform float uTime, uSpread, uSize, uPix, uFlat; uniform vec3 uCenter;
      varying float vSeed; varying float vTw;
      void main(){
        float r = aOrbit.x * uSpread;
        float a = aOrbit.y + uTime * aOrbit.z;
        vec3 p = vec3(cos(a) * r, aOrbit.w * uSpread * uFlat + sin(uTime * 0.5 + aSeed * 30.0) * 0.12 * uSpread, sin(a) * r);
        float tl = (aSeed - 0.5) * 0.9;
        p.yz = mat2(cos(tl), -sin(tl), sin(tl), cos(tl)) * p.yz;
        vec4 mv = modelViewMatrix * vec4(p + uCenter, 1.0);
        float z = -mv.z;
        gl_PointSize = z < 0.25 ? 0.0 : min(uSize * (0.45 + aSeed * 1.1) * uPix / z, 34.0);
        gl_Position = projectionMatrix * mv;
        vSeed = aSeed;
        vTw = 0.55 + 0.45 * sin(uTime * (1.2 + aSeed * 2.0) + aSeed * 40.0);
      }`,
    fragmentShader: `
      uniform vec3 uColA, uColB; uniform float uOpacity;
      varying float vSeed; varying float vTw;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d); a *= a;
        vec3 col = mix(uColA, uColB, vSeed);
        gl_FragColor = vec4(col * vTw, a * uOpacity);
      }`,
  });
  const pts = new THREE.Points(g, mat);
  pts.frustumCulled = false;
  pts.renderOrder = 5;
  return { pts, U };
}

/* ---------- specchio nero con onde concentriche ---------- */
function makeFloor() {
  const U = { uTime: { value: 0 }, uOpacity: { value: 0 }, uColor: { value: new THREE.Color(0xd9b26f) } };
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(7, 7),
    new THREE.ShaderMaterial({
      uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        uniform float uTime, uOpacity; uniform vec3 uColor; varying vec2 vUv;
        void main(){
          vec2 p = (vUv - 0.5) * 7.0;
          float d = length(p * vec2(1.0, 1.25));
          float ring = pow(0.5 + 0.5 * sin(d * 15.0 - uTime * 1.5), 10.0);
          ring *= smoothstep(3.0, 0.9, d) * smoothstep(0.5, 0.85, d);
          float glow = smoothstep(1.5, 0.0, d) * 0.28;
          float line = smoothstep(0.03, 0.0, abs(p.y)) * smoothstep(3.2, 0.0, abs(p.x)) * 0.0;
          float i = ring * 0.55 + glow + line;
          gl_FragColor = vec4(uColor * i, i * uOpacity);
        }`,
    }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = -H - 0.005;
  m.renderOrder = 1;
  return { mesh: m, U };
}

export function buildScene(stage) {
  const { scene, camera, renderer } = stage;
  scene.environment = makeEnvironment(renderer);

  const WU = { uTime: { value: 0 }, uWobble: { value: 0.05 } };

  // vetro: un solo guscio con fresnel (trasparente al centro, denso e luminoso sui bordi).
  // Niente trasmissione fisica: costerebbe un secondo render della scena a ogni frame.
  const GU = { uAlphaC: { value: 0.12 }, uAlphaE: { value: 0.92 }, uRim: { value: new THREE.Color(0xf0b060) } };
  const glass = new THREE.MeshStandardMaterial({
    color: 0x9a5a1c, metalness: 0.1, roughness: 0.04, envMapIntensity: 3.6, transparent: true, depthWrite: false,
  });
  addWobble(glass, WU);
  {
    const base = glass.onBeforeCompile;
    glass.onBeforeCompile = (sh) => {
      base(sh);
      sh.uniforms.uAlphaC = GU.uAlphaC; sh.uniforms.uAlphaE = GU.uAlphaE; sh.uniforms.uRim = GU.uRim;
      sh.fragmentShader = 'uniform float uAlphaC;\nuniform float uAlphaE;\nuniform vec3 uRim;\n' + sh.fragmentShader.replace(
        '#include <opaque_fragment>',
        `float fr = 1.0 - abs(dot(normalize(-vViewPosition), normal));
        diffuseColor.a = mix(uAlphaC, uAlphaE, pow(fr, 2.2));
        outgoingLight += uRim * pow(fr, 3.0);
        #include <opaque_fragment>`,
      );
    };
    glass.customProgramCacheKey = () => 'noir27-glass';
  }
  // essenza autoilluminata: Lambert basta (il bagliore dipende dall'angolo della faccia)
  const essence = new THREE.MeshLambertMaterial({ color: 0x5a2a0a, emissive: 0xc8601a, emissiveIntensity: 0.9 });
  addGlow(essence, WU);
  const gold = new THREE.MeshStandardMaterial({ color: 0xcaa35c, metalness: 1, roughness: 0.28, envMapIntensity: 1.6 });
  const goldRock = new THREE.MeshStandardMaterial({ color: 0xc9a35a, metalness: 1, roughness: 0.36, flatShading: true, envMapIntensity: 1.7 });

  const geo = buildMorphGeometry();
  // l'essenza ha normali morbide: brilla come un fluido dentro il vetro sfaccettato
  const liquidGeo = geo.clone();
  delete liquidGeo.morphAttributes.normal;
  liquidGeo.morphAttributes = { position: geo.morphAttributes.position };
  // flacone finito "cotto" in una geometria statica: a morph concluso niente morph target da calcolare
  const baked = new THREE.BufferGeometry();
  baked.setAttribute('position', geo.morphAttributes.position[0]);
  baked.setAttribute('normal', geo.morphAttributes.normal[0]);
  baked.computeBoundingSphere();
  const bakedLiquid = new THREE.BufferGeometry();
  bakedLiquid.setAttribute('position', geo.morphAttributes.position[0]);
  bakedLiquid.setAttribute('normal', geo.attributes.normal);
  bakedLiquid.computeBoundingSphere();
  const rig = makeRig(geo, { glass, essence, gold, goldRock }, true, liquidGeo);
  rig.geos = { m: geo, ml: liquidGeo, b: baked, bl: bakedLiquid };

  // riflesso nello specchio: stesso rig, materiali economici
  const reflMats = {
    glass: new THREE.MeshStandardMaterial({ color: 0x1a140f, metalness: 0.3, roughness: 0.15, transparent: true, opacity: 0.42, depthWrite: false, envMapIntensity: 1.2 }),
    essence: new THREE.MeshBasicMaterial({ color: 0x6a3a12, transparent: true, opacity: 0.45, depthWrite: false }),
    gold: new THREE.MeshStandardMaterial({ color: 0xcaa35c, metalness: 1, roughness: 0.4, transparent: true, opacity: 0.38, depthWrite: false }),
    goldRock: new THREE.MeshStandardMaterial({ color: 0xc9a35a, metalness: 1, roughness: 0.45, flatShading: true, transparent: true, opacity: 0.38, depthWrite: false }),
  };
  const refl = makeRig(baked, reflMats, false, bakedLiquid);
  refl.group.scale.y = -1;
  refl.group.position.y = -2 * H;

  const floor = makeFloor();
  const root = new THREE.Group();
  root.add(refl.group, floor.mesh, rig.group);
  scene.add(root);

  const notes = makeNotes(isMobile ? 260 : 820);
  scene.add(notes.pts);

  // luci: chiave calda, rim d'oro, luce che segue il puntatore
  const hemi = new THREE.HemisphereLight(0x3a2a1a, 0x050505, 0.7);
  const key = new THREE.DirectionalLight(0xffe2b8, 2.2); key.position.set(-3, 4, 3);
  const rim = new THREE.DirectionalLight(0xd9b26f, 3.2); rim.position.set(3, 1.5, -3);
  const ptr = new THREE.PointLight(0xffc879, 16, 0, 2);
  const core = new THREE.PointLight(0xffa040, 0, 2.2, 2); // luce dentro la goccia: accende petali e spezie
  scene.add(hemi, key, rim, ptr, core);

  const resizePix = () => {
    const hPx = renderer.domElement.height;
    notes.U.uPix.value = hPx / (2 * Math.tan(FOV_HALF));
  };
  resizePix();
  stage.onResize(resizePix);

  const tmpA = new THREE.Color(), tmpB = new THREE.Color();
  const amberGlass = new THREE.Color(0x9a5a1c), smokeGlass = new THREE.Color(0x0b0907);
  const amberRim = new THREE.Color(0xf0b060), smokeRim = new THREE.Color(0x8a6a3a);
  const NOTE_COLS = [
    [0xf0cf8a, 0xb8752a], // oro (buio, goccia)
    [0xf6e3a0, 0xe7889a], // testa: bergamotto, pepe rosa
    [0xe48a9c, 0x8a1d38], // cuore: rosa scura, zafferano
    [0xe39a4e, 0x7a4116], // fondo: oud, ambra
  ];
  const look = new THREE.Vector3();
  const anchorV = new THREE.Vector3();
  const centerV = new THREE.Vector3();

  /** Applica lo stato del rig (morph, tappo, specchio) a corpo e riflesso. */
  function applyRig(r, st, t) {
    if (r.geos) {
      const done = st.morph > 0.999;
      r.outer.geometry = done ? r.geos.b : r.geos.m;
      r.inner.geometry = done ? r.geos.bl : r.geos.ml;
    }
    if (r.outer.morphTargetInfluences) {
      r.outer.morphTargetInfluences[0] = st.morph;
      r.inner.morphTargetInfluences[0] = st.morph;
    }
    r.inner.scale.set(mix(0.26, 0.8, st.morph), mix(0.26, 0.66, st.morph), mix(0.26, 0.78, st.morph));
    r.inner.position.y = mix(0, -0.24, st.morph);
    const c = easeOut(st.cap);
    r.cap.visible = st.cap > 0.001;
    r.capParts.forEach((p) => {
      p.m.position.set(mix(p.from.p[0], p.end.p[0], c), mix(p.from.p[1], p.end.p[1], c), mix(p.from.p[2], p.end.p[2], c));
      p.m.rotation.set(mix(p.from.r[0], p.end.r[0], c), mix(p.from.r[1], p.end.r[1], c), mix(p.from.r[2], p.end.r[2], c));
    });
    if (r.bits) {
      const bs = 1 - sstep(0.05, 0.6, st.morph);
      r.bits.visible = bs > 0.01;
      r.bits.scale.setScalar(bs);
      r.bits.children.forEach((m, i) => { m.rotation.y = t * m.userData.spin + i; m.rotation.x = t * m.userData.spin * 0.6; });
      r.bits.rotation.y = t * 0.25;
    }
  }

  /**
   * s: { mode, t, pointer, g (0-1 goccia), lb, lg, ln, k (note→flacone), noteMix [0..3],
   *      slot: {x,y,w,h} in px, rotY, reduced, mobile }
   */
  function update(s) {
    const t = s.t;
    WU.uTime.value = t;
    notes.U.uTime.value = t;
    floor.U.uTime.value = t;

    // --- valori di default
    let morph = 1, cap = 1, floorO = 0, drop = 1, rootVisible = true;
    let camPos = [0, 0, 10], camLook = [0, 0, 0];
    let spread = 3, pOpacity = 0.9, flat = 0.3;
    let center = [0, 0, 0];
    let rotY = s.rotY || 0;
    let rootScale = 1, rootPos = [0, 0, 0];
    let ptrPos = [s.pointer.sx * 3.2, s.pointer.sy * 2.2 + 0.4, 2.6];
    let ptrI = 16;
    let attMix = 1;

    const mobileDist = s.mobile ? 1.38 : 1;

    if (s.mode === 'slot') {
      // flacone posato in un riquadro della pagina (sezione prodotto, o tutto il sito con movimento ridotto)
      const d = 6.5;
      camPos = [0, 0, d]; camLook = [0, 0, 0];
      const hh = Math.tan(FOV_HALF) * d, hw = hh * camera.aspect;
      const vw = window.innerWidth, vh = window.innerHeight;
      const cx = s.slot.x + s.slot.w / 2, cy = s.slot.y + s.slot.h / 2;
      const upp = (2 * hh) / vh;
      rootScale = Math.min(s.slot.h * upp / 2.35, s.slot.w * upp / (s.mobile ? 2.1 : 1.5)) * 0.9;
      rootPos = [((cx / vw) * 2 - 1) * hw, -((cy / vh) * 2 - 1) * hh - 0.3 * rootScale, 0];
      floorO = 0.9;
      // particelle: dalla configurazione "note" (camera vicina) a quella del flacone
      const k = s.k;
      camPos = [0, 0, mix(3.2, d, k)];
      spread = mix(1.0, 0.5 * rootScale, k);
      center = [mix(0, rootPos[0], k), mix(0, rootPos[1] + 0.3 * rootScale, k), 0];
      pOpacity = mix(1, 0.55, k);
      flat = mix(0.55, 0.25, k);
      // fuori schermo il flacone (e il suo riflesso) non si disegna
      rootVisible = (k > 0.02 || s.reduced) && s.slot.y < vh * 1.05 && s.slot.y + s.slot.h > -vh * 0.05;
      ptrPos = [rootPos[0] + s.pointer.sx * 2.6, rootPos[1] + 1.2 * rootScale + s.pointer.sy * 1.6, 2.4];
      if (s.mobile && !s.reduced) ptrPos = [rootPos[0] + Math.sin(t * 0.6) * 2.2, rootPos[1] + 1.2, Math.cos(t * 0.6) * 1.8 + 1.2];
      ptrI = 14;
    } else if (s.mode === 'note') {
      rootVisible = false;
      camPos = [s.pointer.sx * 0.4, s.pointer.sy * 0.3, 3.2];
      spread = 1.0; pOpacity = 1; flat = 0.55;
    } else {
      // buio + goccia
      const lg = s.lg, g = s.g;
      drop = easeOut(sstep(-0.95, 0.05, lg));
      morph = sstep(0.12, 0.68, g);
      cap = sstep(0.58, 0.84, g);
      floorO = sstep(0.62, 0.82, g) * (1 - sstep(0.9, 0.97, g));
      attMix = sstep(0.18, 0.62, g);
      rootVisible = drop > 0.002;
      rootScale = Math.max(drop, 0.001);
      const ang = mix(-0.42, 0.32, g) + s.pointer.sx * 0.06;
      let dist = mix(7.6, 9.8, sstep(0.35, 0.8, g)) * mobileDist;
      const zoom = sstep(0.84, 1.0, g);
      dist = mix(dist, 0.05, zoom * zoom * (3 - 2 * zoom));
      const lookY = mix(0, 0.42, morph) * (1 - zoom) + mix(0, -0.2, zoom);
      const camY = mix(0.55, 0.2, g) * (1 - zoom) + lookY * zoom + s.pointer.sy * 0.08;
      camPos = [Math.sin(ang) * dist, camY, Math.cos(ang) * dist];
      camLook = [0, lookY, 0];
      // buio: camera lontana, particelle sparse che lentamente convergono
      const bz = sstep(-1.6, 2.4, s.lb);
      const toGoccia = sstep(-1, 0.1, lg);
      spread = mix(mix(3.0, 2.2, bz), 0.62, toGoccia);
      flat = mix(0.4, 0.22, toGoccia);
      if (lg < -0.9) {
        camPos = [s.pointer.sx * 0.6, s.pointer.sy * 0.4, mix(12, 10, bz)];
        camLook = [0, 0, 0];
      } else {
        const w = sstep(-0.9, -0.2, lg); // passaggio dolce dalla camera del buio a quella della goccia
        camPos = [mix(s.pointer.sx * 0.6, camPos[0], w), mix(s.pointer.sy * 0.4, camPos[1], w), mix(10, camPos[2], w)];
      }
      pOpacity = mix(0.85, 1, toGoccia) * (1 - zoom * 0.6);
      rotY = g * Math.PI * 2 + Math.sin(t * 0.4) * 0.12 * (1 - sstep(0.7, 0.9, g)); // un giro completo: finisce di fronte
      ptrI = mix(10, 20, morph);
      if (s.mobile) ptrPos = [Math.sin(t * 0.5) * 2.6, 1.2 + Math.sin(t * 0.3) * 0.6, Math.cos(t * 0.5) * 2.2 + 1];
    }

    if (s.reduced) { cap = 1; morph = 1; }

    // --- rig e riflesso
    root.visible = rootVisible;
    root.position.set(...rootPos);
    root.scale.setScalar(rootScale);
    rig.group.rotation.y = rotY;
    rig.group.rotation.x = s.mode === 'slot' ? s.pointer.sy * 0.05 : 0;
    refl.group.rotation.y = rotY;
    refl.group.rotation.x = -rig.group.rotation.x;
    const st = { morph, cap };
    applyRig(rig, st, t);
    applyRig(refl, st, t);
    WU.uWobble.value = 0.032 * (1 - morph);
    floor.U.uOpacity.value = floorO;
    refl.group.visible = floorO > 0.01;
    floor.mesh.visible = floorO > 0.01;
    reflMats.glass.opacity = 0.42 * floorO;
    reflMats.essence.opacity = 0.45 * floorO;
    reflMats.gold.opacity = reflMats.goldRock.opacity = 0.38 * floorO;

    // vetro: da essenza ambra a vetro fumé
    glass.color.copy(amberGlass).lerp(smokeGlass, attMix);
    GU.uRim.value.copy(amberRim).lerp(smokeRim, attMix);
    GU.uAlphaC.value = mix(0.1, 0.42, attMix);
    GU.uAlphaE.value = mix(0.9, 0.97, attMix);
    essence.emissiveIntensity = mix(1.6, 1.7, attMix);
    core.intensity = 3.5 * (1 - morph) * drop;
    core.position.copy(root.position);

    // --- camera
    camera.position.set(...camPos);
    look.set(...camLook);
    camera.lookAt(look);

    // --- particelle (note): colore per nota
    const nm = s.noteMix || 0; // 0 oro, 1 testa, 2 cuore, 3 fondo
    const i0 = Math.min(3, Math.floor(nm)), i1 = Math.min(3, i0 + 1), f = nm - i0;
    tmpA.setHex(NOTE_COLS[i0][0]).lerp(tmpB.setHex(NOTE_COLS[i1][0]), f);
    notes.U.uColA.value.copy(tmpA);
    tmpA.setHex(NOTE_COLS[i0][1]).lerp(tmpB.setHex(NOTE_COLS[i1][1]), f);
    notes.U.uColB.value.copy(tmpA);
    notes.U.uSpread.value = spread;
    notes.U.uFlat.value = flat;
    notes.U.uOpacity.value = pOpacity;
    notes.U.uCenter.value.set(...center);
    notes.pts.rotation.y = s.pointer.sx * 0.12;
    notes.pts.rotation.x = -s.pointer.sy * 0.06;

    // --- luci dinamiche
    ptr.position.set(...ptrPos);
    ptr.intensity = ptrI;
    rim.color.copy(notes.U.uColA.value);
    rim.intensity = mix(2.4, 3.6, morph);
    key.intensity = mix(1.4, 2.4, morph);
  }

  /** Proietta i punti dei hotspot (spazio del flacone) in pixel di viewport. */
  const ANCHORS = [new THREE.Vector3(0, H + 0.62, 0.12), new THREE.Vector3(0.3, 0.35, 0.4), new THREE.Vector3(-0.12, -0.42, 0.36)];
  function projectAnchors(out) {
    rig.group.updateMatrixWorld(true);
    centerV.set(0, 0, 0).applyMatrix4(rig.group.matrixWorld);
    const cz = centerV.clone().project(camera);
    void cz;
    const vw = window.innerWidth, vh = window.innerHeight;
    ANCHORS.forEach((a, i) => {
      anchorV.copy(a).applyMatrix4(rig.group.matrixWorld);
      const front = i === 0 ? 1 : (anchorV.z - centerV.z) / (0.4 * root.scale.x);
      anchorV.project(camera);
      out[i] = { x: (anchorV.x * 0.5 + 0.5) * vw, y: (-anchorV.y * 0.5 + 0.5) * vh, front };
    });
    return out;
  }

  // precompila entrambe le varianti (morph e statica): nessun intoppo al primo cambio durante lo scroll
  try {
    rig.outer.geometry = baked; rig.inner.geometry = bakedLiquid;
    renderer.compile(scene, camera);
    rig.outer.geometry = geo; rig.inner.geometry = liquidGeo;
    renderer.compile(scene, camera);
  } catch (e) { /* la compilazione avverrà al primo render */ }

  return { update, projectAnchors, root, rig };
}
