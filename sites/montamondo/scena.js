// MONTAMONDO — la scena: pezzi che volano al loro posto, puntini che aspettano, nome in 3D, gru, pavimento a puntini.
import * as THREE from 'three';
import { MONUMENTI } from './dati.js';
import { COSTRUTTORI } from './monumenti.js';

const v1 = new THREE.Vector3();
const FOV = 24, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), liscia = (t) => t * t * (3 - 2 * t);
const SFONDO = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

// Lettura dei dati del pezzo e moto: e = 0 smontato, 1 al suo posto.
const MOTO = /* glsl */`
attribute float aId; uniform sampler2D uD; uniform float uB, uEntra, uEsce, uApre, uTempo, uLeva, uLargo;
vec3 gira(vec3 v, vec3 r){ float a = length(r); if (a < 1e-4) return v; vec3 k = r / a; float c = cos(a), s = sin(a); return v * c + cross(k, v) * s + k * dot(k, v) * (1. - c); }
float molla(float t){ t = clamp(t, 0., 1.); float u = 1. - t; return 1. - u * u * u * (1. + 2.2 * t * (1. - t) * 0.); }
vec3 mRot; float mSc; vec3 mPiv; vec3 mPos;
void moto(){
  int id = int(aId + .5); vec4 a = texelFetch(uD, ivec2(0, id), 0), b = texelFetch(uD, ivec2(1, id), 0), c = texelFetch(uD, ivec2(2, id), 0), d = texelFetch(uD, ivec2(3, id), 0);
  float w = .16, s = clamp((uB * (1. + w) - a.w) / w, 0., 1.), e = s * s * (3. - 2. * s); e = mix(e, molla(s), .5);
  float ap = smoothstep(b.w * .35, b.w * .35 + .65, uApre); e *= 1. - ap * .92;
  float en = smoothstep(b.w * .6, b.w * .6 + .4, uEntra), us = 1. - smoothstep(b.w * .55, b.w * .55 + .45, uEsce);
  mSc = en * us; if (c.w > .5) mSc *= step(.001, s) * (1. - smoothstep(.93 + b.w * .02, .97 + b.w * .02, uB));
  mPiv = a.xyz; mRot = c.xyz * (1. - e);
  vec3 of = b.xyz * vec3(uLargo, 1., uLargo) * (1. - e); of.y += sin(e * 3.14159) * length(b.xyz) * .12;
  if (c.w < .5) { of += (1. - e) * vec3(sin(uTempo * .5 + b.w * 40.), sin(uTempo * .7 + b.w * 70.), cos(uTempo * .45 + b.w * 55.)) * length(b.xyz) * .035; mRot += (1. - e) * vec3(sin(uTempo * .3 + b.w * 30.), cos(uTempo * .25 + b.w * 20.), 0.) * .09; }
  of.y += (1. - us) * length(b.xyz) * .3;
  if (abs(d.x) > .5) mRot.z += d.x * uLeva * 1.32 * e;
  mPos = a.xyz + of;
}`;
const aggancia = (mat, U, { normali = true } = {}) => {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + MOTO)
      .replace('void main() {', 'void main() {\n moto();')
      .replace('#include <begin_vertex>', 'vec3 transformed = mPos + gira(position - mPiv, mRot) * mSc;');
    if (normali) sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = gira(normal, mRot);');
  };
  mat.customProgramCacheKey = () => 'moto' + normali;
  return mat;
};

export async function creaScena(canvas, { mobile = false, passo = async () => {} } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.6 : 1.6));
  renderer.setClearColor(0xffffff, 0); renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; renderer.localClippingEnabled = true;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 120);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9d2cc, 2.05));
  const sole = new THREE.DirectionalLight(0xffffff, 2.3); sole.position.set(-5.5, 8.5, 6.5); sole.castShadow = true;
  sole.shadow.mapSize.setScalar(mobile ? 1024 : 2048); sole.shadow.bias = -0.0006; sole.shadow.normalBias = 0.012; sole.shadow.radius = 5;
  const sc = sole.shadow.camera; sc.near = 1; sc.far = 30; scene.add(sole, sole.target);
  const ombra = (r) => { if (sc.right !== r) { sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r * 0.8; sc.updateProjectionMatrix(); } };

  // pavimento: ombra + foglio puntinato che sfuma nel bianco
  const omb = new THREE.ShadowMaterial({ color: 0x20242c, opacity: 0.2, depthWrite: false }), suolo = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), omb);
  suolo.receiveShadow = true; suolo.renderOrder = -3; scene.add(suolo);
  const pav = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uC: { value: new THREE.Color() }, uR: { value: 6 } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 uC; uniform float uR; varying vec2 vP;
      void main(){ vec2 g = vP / .2, f = fract(g) - .5; float d = length(f), w = max(fwidth(g.x), fwidth(g.y)); float r = .085, a = smoothstep(r + w * .7, r - w * .7, d) ;
        a = mix(a, .03, smoothstep(.25, .7, w)); vec2 k = mod(floor(g), 5.); if (k.x < .5 && k.y < .5) a = max(a, smoothstep(.17 + w, .17 - w * .3, d) * step(w, .6));
        gl_FragColor = vec4(uC, a * .5 * (1. - smoothstep(uR * .35, uR, length(vP)))); }` });
  const foglio = new THREE.Mesh(new THREE.PlaneGeometry(44, 44).rotateX(-Math.PI / 2), pav); foglio.position.y = -0.002; foglio.renderOrder = -4; scene.add(foglio);

  // monumenti
  const NP = mobile ? 9000 : 20000, dati = {}, opere = [];
  let pezzi = 0;
  for (const m of MONUMENTI) {
    const d = COSTRUTTORI[m.id](m, NP); dati[m.id] = d; pezzi += d.pezzi;
    const U = { uD: { value: d.tex }, uB: { value: 0 }, uEntra: { value: 0 }, uEsce: { value: 0 }, uApre: { value: 0 }, uTempo: { value: 0 }, uLeva: { value: 0 }, uLargo: { value: 1 } };
    const mat = aggancia(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }), U);
    const prof = aggancia(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), U, { normali: false });
    const mesh = new THREE.Mesh(d.geo, mat); mesh.castShadow = mesh.receiveShadow = true; mesh.customDepthMaterial = prof; mesh.frustumCulled = false;
    const lm = aggancia(new THREE.LineBasicMaterial({ color: m.scuro, transparent: true, opacity: 0.55 }), U, { normali: false }), righe = new THREE.LineSegments(d.lin, lm); righe.frustumCulled = false;
    const g = new THREE.Group(); g.add(mesh, righe); g.scale.setScalar(m.scala); g.visible = false; scene.add(g);
    opere.push({ m, d, g, U, lm }); await passo(opere.length / MONUMENTI.length, pezzi);
  }

  // puntini
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NP * 3), 3));
  const PU = { uMix: { value: 0 }, uB: { value: 0 }, uTutti: { value: 0 }, uAlfa: { value: 1 }, uRag: { value: 0 }, uPx: { value: 1 }, uCa: { value: new THREE.Color() }, uCb: { value: new THREE.Color() }, uTempo: { value: 0 }, uRot: { value: new THREE.Vector2() } };
  const pm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: PU,
    vertexShader: `attribute vec4 aA, aB; uniform float uMix, uB, uTutti, uPx, uTempo, uRag; uniform vec2 uRot; varying float vA; varying float vM;
      float h(float n){ return fract(sin(n * 91.7) * 4373.5); } vec3 ry(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z); }
      void main(){ float i = float(gl_VertexID), r = h(i), r2 = h(i + .37), t = smoothstep(r * .45, r * .45 + .55, uMix); vM = t;
        vec3 a = ry(aA.xyz, uRot.x), b = ry(aB.xyz, uRot.y), p = mix(a, b, t); float k = sin(t * 3.14159); float an = t * 2.4 * (r2 - .3);
        p = mix(p, ry(p, an), 1.) ; if (t > .5) p = mix(ry(b, an * (1. - t) * 2.), p, 0.) * smoothstep(.5, 1., t) + p * (1. - smoothstep(.5, 1., t)); p += vec3(sin(r * 60. + p.y * 1.5), abs(sin(r2 * 40.)) * 1.1, cos(r * 50. + p.x)) * k * .42;
        p = mix(vec3((r - .5) * 11., r2 * .02 + .002, (h(i + .71) - .5) * 7.), p, uRag);
        float s = clamp((uB * 1.16 - aA.w) / .16, 0., 1.); vA = max(1. - smoothstep(.3, .9, s), uTutti);
        vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = uPx * (.75 + r * .6); }`,
    fragmentShader: `uniform vec3 uCa, uCb; uniform float uAlfa; varying float vA; varying float vM; void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, .3, d) * vA * uAlfa; if (a < .01) discard; gl_FragColor = vec4(mix(uCa, uCb, vM), a); 
      #include <colorspace_fragment>
      }` });
  const punti = new THREE.Points(pg, pm); punti.frustumCulled = false; scene.add(punti);

  // nome in 3D
  const FONT = await (await fetch('fonts/glifi.json')).json(), nomi = MONUMENTI.map((m) => {
    const F = FONT[m.id], u = 1 / F.cap, gr = new THREE.Group(), L = [], cache = {}; let x = 0;
    const faccia = new THREE.MeshStandardMaterial({ color: m.chiaro, roughness: 0.9, clippingPlanes: [SFONDO] }), fianco = new THREE.MeshStandardMaterial({ color: m.c, roughness: 0.8, clippingPlanes: [SFONDO] }), filo = new THREE.LineBasicMaterial({ color: m.testo, clippingPlanes: [SFONDO] });
    for (const ch of F.t) {
      const gl = F.g[ch]; if (ch === ' ') { x += gl.a * u * 1.1; continue; }
      if (!cache[ch]) { const p = new THREE.ShapePath(); for (const c of gl.p) { if (c[0] === 'm') p.moveTo(c[1], c[2]); else if (c[0] === 'l') p.lineTo(c[1], c[2]); else if (c[0] === 'q') p.quadraticCurveTo(c[1], c[2], c[3], c[4]); else p.bezierCurveTo(c[1], c[2], c[3], c[4], c[5], c[6]); }
        const g = new THREE.ExtrudeGeometry(p.toShapes(false), { depth: 0.2 / u, curveSegments: 8, bevelEnabled: false }); g.scale(u, u, u).translate((-gl.a * u) / 2, 0, -0.2); cache[ch] = [g, new THREE.EdgesGeometry(g, 30)]; }
      const h = new THREE.Group(), me = new THREE.Mesh(cache[ch][0], [faccia, fianco]); me.receiveShadow = true; h.add(me, new THREE.LineSegments(cache[ch][1], filo)); h.position.x = x + (gl.a * u) / 2; x += gl.a * u + 0.02; gr.add(h); L.push(h);
    }
    L.forEach((h) => { h.position.x -= x / 2; }); gr.visible = false; scene.add(gr); return { gr, L, w: x };
  });

  // gru del cantiere
  const gmat = new THREE.MeshStandardMaterial({ color: '#2b2f36', roughness: 0.7 }), gru = new THREE.Group(), braccio = new THREE.Group();
  {
    const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), tr = (L, a, b, s) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length(); L.push(new THREE.BoxGeometry(s, l, s).applyMatrix4(new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), q.setFromUnitVectors(up, d.normalize()), new THREE.Vector3(1, 1, 1)))); };
    const T = [], J = [], c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [a * 0.035, b * 0.035]);
    for (let k = 0; k < 16; k++) for (let j = 0; j < 4; j++) { const [x, z] = c[j], [x2, z2] = c[(j + 1) % 4], y = k / 16, y2 = (k + 1) / 16; tr(T, [x, y, z], [x, y2, z], 0.011); tr(T, k % 2 ? [x, y, z] : [x2, y, z2], k % 2 ? [x2, y2, z2] : [x, y2, z], 0.006); }
    for (let k = 0; k < 16; k++) { const a = -0.36 + (k * 1.5) / 16, b = a + 1.5 / 16; for (const z of [-0.028, 0.028]) { tr(J, [a, 0, z], [b, 0, z], 0.009); tr(J, [a, 0, z], [(a + b) / 2, 0.055, 0], 0.005); tr(J, [(a + b) / 2, 0.055, 0], [b, 0, z], 0.005); } tr(J, [a, 0.055, 0], [b, 0.055, 0], 0.009); }
    tr(J, [0, 0, 0], [0, 0.2, 0], 0.02); tr(J, [0, 0.2, 0], [0.8, 0.055, 0], 0.004); tr(J, [0, 0.2, 0], [-0.34, 0.055, 0], 0.004); J.push(new THREE.BoxGeometry(0.1, 0.1, 0.07).translate(-0.31, -0.03, 0), new THREE.BoxGeometry(0.06, 0.08, 0.06).translate(0.04, -0.045, 0.05));
    const uni = (L) => { let n = 0; L.forEach((g) => { n += g.index.count; }); const p = new Float32Array(n * 3), r = new Float32Array(n * 3); let o = 0; for (const g0 of L) { const g = g0.toNonIndexed(); p.set(g.attributes.position.array, o); r.set(g.attributes.normal.array, o); o += g.attributes.position.array.length; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(r, 3)); return g; };
    const torre = new THREE.Mesh(uni(T), gmat), jib = new THREE.Mesh(uni(J), gmat); torre.castShadow = jib.castShadow = true; braccio.add(jib);
    const cavo = new THREE.Mesh(new THREE.BoxGeometry(0.004, 1, 0.004).translate(0, -0.5, 0), gmat), carico = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.035, 0.05), new THREE.MeshStandardMaterial({ color: '#c5391d' })); carico.castShadow = true;
    braccio.add(cavo, carico); gru.add(torre, braccio); gru.userData = { torre, cavo, carico }; gru.visible = false; scene.add(gru);
  }

  const S = { renderer, scene, camera, opere, nomi, W: 1, H: 1, pezzi };
  S.misura = () => { const r = canvas.getBoundingClientRect(); S.W = Math.max(1, Math.round(r.width)); S.H = Math.max(1, Math.round(r.height)); renderer.setSize(S.W, S.H, false); PU.uPx.value = (mobile ? 1.9 : 2.1) * renderer.getPixelRatio(); };
  /** Inquadratura: u = pixel per unità, (cx, cy) = dove cade sullo schermo il centro del monumento, ad altezza ty. */
  S.guarda = ({ u, cx, cy, ty, el, x = 0 }) => { const d = S.H / (2 * Math.tan((FOV * Math.PI) / 360) * u); camera.position.set(x, ty + Math.sin(el) * d, Math.cos(el) * d); camera.lookAt(x, ty, 0); camera.aspect = S.W / S.H; camera.setViewOffset(S.W, S.H, S.W / 2 - cx, S.H / 2 - cy, S.W, S.H); camera.updateMatrixWorld(); S.d = d; S.u = u; };
  S.nome = (i, larghPx, altPx, z, entra, esce, baseY) => {
    const n = nomi[i], k = (S.d - z) / S.d, cap = Math.min(((larghPx / S.u) * k) / n.w, (altPx / S.u) * k); n.gr.visible = entra > 0.001 && esce < 0.999; if (!n.gr.visible) return;
    n.gr.scale.set(cap, Math.min(cap * 1.5, (altPx / S.u) * k), cap); n.gr.position.z = z;
    // la base delle lettere sta alla quota che sullo schermo cade a baseY: sopra i testi, dietro il monumento
    { const a = v1.set(0, 0, z).project(camera).y, b = v1.set(0, 1, z).project(camera).y; const y = (1 - (2 * baseY) / S.H - a) / (b - a); n.gr.position.y = y; SFONDO.constant = -y; } const N = n.L.length;
    n.L.forEach((l, j) => { const a = j / N, e = clamp((entra - a * 0.45) / 0.55), o = clamp((esce - a * 0.4) / 0.6), t = 1 - Math.pow(1 - e, 3); l.position.y = -(1 - t) * 1.12 - o * o * 1.12; l.rotation.x = (1 - t) * -0.5; });
  };
  S.colori = (m) => { pav.uniforms.uC.value.set(m.testo); omb.color.set(m.scuro); gru.userData.carico.material.color.set(m.c); };
  S.gru = (m, vis, b, t) => {
    gru.visible = vis > 0.001; if (!gru.visible) return; const { torre, cavo, carico } = gru.userData, h = m.gru.h * 1.0, k = 1.35 * (h / 2.5);
    gru.position.set(m.gru.x, 0, m.gru.z); torre.scale.set(k, h * vis, k); braccio.position.y = h * vis; braccio.scale.setScalar(k * liscia(clamp(vis * 1.6 - 0.6))+ 1e-4); braccio.rotation.y = (m.gru.x > 0 ? Math.PI : 0) - 0.5 + Math.sin(b * 15) * 0.75 + t * 0;
    const tx = 0.55 + Math.sin(b * 23) * 0.38, l = 0.35 + 0.3 * Math.sin(b * 31 + 1); cavo.position.x = carico.position.x = tx; cavo.scale.y = l; carico.position.y = -l; carico.rotation.y = b * 9;
  };
  S.punti = ({ a, b, mix, build, tutti, alfa, raggruppa, ra, rb, t }) => {
    punti.visible = alfa > 0.003; if (!punti.visible) return; if (S._a !== a) { pg.setAttribute('aA', dati[a].punti); S._a = a; } if (S._b !== b) { pg.setAttribute('aB', dati[b].punti); S._b = b; }
    PU.uMix.value = mix; PU.uB.value = build; PU.uTutti.value = tutti; PU.uAlfa.value = alfa; PU.uRag.value = raggruppa; PU.uRot.value.set(ra, rb); PU.uTempo.value = t; PU.uCa.value.set(dati[a].m.c); PU.uCb.value.set(dati[b].m.c);
  };
  S.ombra = ombra; S.raggioPav = (r) => { pav.uniforms.uR.value = r; };
  S.PU = PU;
  S.disegna = (ombre = true) => { if (ombre) renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera); };
  return S;
}
