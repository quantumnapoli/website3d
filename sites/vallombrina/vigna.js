// La collina di Vallombrina: filari veri (tralci, pali, foglie, grappoli) su un pendio nella foschia.
// Un solo valore 0..1 porta dall'inverno all'autunno: le gemme si aprono, le foglie crescono, diventano rosse e cadono.
import * as THREE from 'three';

const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mor = (a, b, x) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t); };
let seme = 7; const rnd = () => { seme = (seme * 16807) % 2147483647; return (seme - 1) / 2147483646; };

// il terreno: valle davanti, pendio che sale fino al colmo, gobbe leggere
const piega = (z) => Math.sin((z + 20) * .030) * 9 + Math.sin(z * .011) * 5;
const suolo = (x, z) => 17 * mor(4, -84, z) * (1 - .45 * mor(10, 95, Math.abs(x + 12))) - 9 * mor(-84, -150, z) + Math.sin(x * .052 + z * .035) * 1.5 + Math.sin(x * .021 - 1) * 2.2 * mor(0, -60, z);

const CH = [0.04, .16, .30, .42, .54, .72, .80, .90, 1]; // istanti
const K = {
  foglia: [0, 0, .27, .46, 1, 1, 1, .92, .62],
  uva: [0, 0, 0, 0, .55, 1, 1, .5, 0],
  c1: ['#3c4a26', '#445428', '#4b5f2b', '#40552a', '#26391d', '#22331c', '#43381b', '#3d0c13', '#2f090f'],
  c2: ['#93a35c', '#98aa5c', '#a3b562', '#90a553', '#6c8644', '#65803f', '#a5833a', '#8e2a24', '#6d2022'],
  erba: ['#75827f', '#6b7a70', '#6c8052', '#617746', '#5d713f', '#687445', '#6f6f48', '#615f42', '#565642'],
  terra: ['#5e625f', '#58594f', '#544f42', '#4e493b', '#4c4536', '#524935', '#4d4132', '#443830', '#3f3631'],
  neb: ['#d3dedf', '#d3dedd', '#d2dfd8', '#d3e0d8', '#d6e0d6', '#d9dfd3', '#d8dad0', '#d2d4cd', '#c9cfcb'],
  cielo: ['#aebfc3', '#aec0c2', '#a9c0bf', '#a6c0c0', '#a3bfc4', '#aac0c2', '#b0bdbd', '#a9b5b6', '#9dadb0'],
  sole: [.55, .5, .6, .7, .85, .9, .95, .9, .7],
  fitta: [.0175, .0165, .0135, .0118, .0098, .0098, .0112, .0125, .0145],
};
const COL = {}; for (const k in K) if (typeof K[k][0] === 'string') COL[k] = K[k].map((c) => { const n = parseInt(c.slice(1), 16); return new THREE.Vector3((n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); });

function tela(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return t; }
// foglia di vite: cinque lobi, seghettata, con le nervature
function foglia(g, x, y, r, rot, lum) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(r, r * .96); const pt = [];
  const N = 90; for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2; const l = Math.abs(Math.cos(a * 2.5)); let q = .60 + .40 * Math.pow(l, .8); q *= 1 - .62 * Math.exp(-Math.pow((((a + Math.PI) % (Math.PI * 2)) - Math.PI) / .22, 2)); q *= 1 + .05 * (i % 2 ? 1 : -1); pt.push([Math.sin(a) * q, Math.cos(a) * q]); }
  g.beginPath(); pt.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath();
  const gr = g.createLinearGradient(-1, -1, 1, 1); const L = (k) => { const v = Math.round(255 * lim(lum * k)); return `rgb(${v},${v},${v})`; }; gr.addColorStop(0, L(1.18)); gr.addColorStop(.5, L(.95)); gr.addColorStop(1, L(.66)); g.fillStyle = gr; g.fill();
  g.strokeStyle = `rgba(255,255,255,.30)`; g.lineWidth = .035; for (let k = 0; k < 5; k++) { const a = Math.PI + (k - 2) * .66 * 1.0; g.beginPath(); g.moveTo(0, .22); g.quadraticCurveTo(Math.sin(a) * -.3, Math.cos(a) * .3 + .1, Math.sin(a) * -.85, Math.cos(a) * .85); g.stroke(); }
  g.restore();
}
const texFoglie = () => tela(512, 512, (g) => { const n = 84; for (let i = 0; i < n; i++) { const a = rnd() * 6.28, d = Math.pow(rnd(), .6) * 206, k = i / n; const y = Math.sin(a) * d * .96; foglia(g, 256 + Math.cos(a) * d, 256 + y, 24 + rnd() * 22, rnd() * 6.28, .12 + .62 * k + .26 * rnd() * k - y / 206 * .16); } });
// ceppo e tralci nudi, legati al filo
const texTralci = () => tela(512, 512, (g, w, h) => {
  g.lineCap = 'round'; const tr = (x0, y0, x1, y1, a, b, c, n = 14) => { let px = x0, py = y0; for (let i = 1; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t + Math.sin(t * 9 + x0) * c * t, y = y0 + (y1 - y0) * t; g.lineWidth = a + (b - a) * t; const v = 70 + 60 * rnd() | 0; g.strokeStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke(); px = x; py = y; } };
  tr(256, 512, 250, 270, 30, 20, 8); tr(250, 275, 20, 250, 15, 9, 8); tr(250, 275, 492, 252, 15, 9, 8);
  for (let i = 0; i < 13; i++) { const x = 30 + i * 37; tr(x, 254, x + (rnd() - .5) * 60, 20 + rnd() * 90, 7, 2.5, 9); }
});
const texUva = () => tela(192, 256, (g) => { const a = []; for (let r = 0; r < 9; r++) { const n = Math.max(1, Math.round(5.4 * (1 - r / 9.5) + .4)); for (let i = 0; i < n; i++) a.push([96 + (i - (n - 1) / 2) * 27 + (rnd() - .5) * 9, 34 + r * 24 + (rnd() - .5) * 8]); } a.sort(() => rnd() - .5); a.forEach(([x, y]) => { const q = g.createRadialGradient(x - 6, y - 7, 1, x, y, 18); q.addColorStop(0, '#fff'); q.addColorStop(.25, '#b4b4b4'); q.addColorStop(.75, '#6a6a6a'); q.addColorStop(1, '#2c2c2c'); g.fillStyle = q; g.beginPath(); g.arc(x, y, 17, 0, 7); g.fill(); }); });

const NEBBIA = `uniform vec3 uNeb; uniform float uFitta; vec3 neb(vec3 c, float d, float y){ float f = 1. - exp(-max(0., d - 13.) * uFitta * (1.25 - .5 * smoothstep(2., 18., y))); return mix(c, uNeb, clamp(f, 0., 1.)); }`;

export function creaVigna(canvas, { mobile, fermo }) {
  const rend = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  rend.outputColorSpace = THREE.LinearSRGBColorSpace; rend.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.25 : 1.5));
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, .3, 600);
  const v3 = () => ({ value: new THREE.Vector3() }), f1 = (v = 0) => ({ value: v });
  const U = { uNeb: v3(), uCielo: v3(), uC1: v3(), uC2: v3(), uErba: v3(), uTerra: v3(), uFitta: f1(.01), uFoglia: f1(), uUva: f1(), uSole: f1(1), uT: f1(), uGelo: f1(), uAut: f1(), uRis: { value: new THREE.Vector2(1, 1) } };

  // cielo e profili lontani
  const cielo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: `varying vec2 q; uniform vec3 uCielo, uNeb; uniform float uSole, uT; uniform vec2 uRis;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      void main(){ vec3 c = mix(uNeb, uCielo, smoothstep(.55, 1.05, q.y)); vec2 p = vec2(q.x * uRis.x / uRis.y * 1.6 + uT * .006, q.y * 5.); float w = n(p) * .6 + n(p * 2.3) * .3 + n(p * 5.) * .1; c = mix(c, vec3(.95, .97, .965), smoothstep(.42, .8, w) * .55 * smoothstep(.55, .9, q.y));
        vec2 s = (q - vec2(.30, .80)) * vec2(uRis.x / uRis.y, 1.); c += vec3(1., .97, .9) * uSole * (.17 * exp(-dot(s, s) * 7.) + .16 * exp(-dot(s, s) * 60.)); gl_FragColor = vec4(c, 1.); }` }));
  cielo.renderOrder = -10; cielo.frustumCulled = false; sc.add(cielo);
  for (let i = 0; i < 3; i++) {
    const g = new THREE.PlaneGeometry(700, 1, 160, 1), p = g.attributes.position; const z = -330 + i * 70;
    for (let k = 0; k < p.count; k++) { const x = p.getX(k); const y = 24 - i * 6 + Math.sin(x * .011 + i * 2.1) * (14 - i * 2) + Math.sin(x * .027 + i) * 5 + Math.sin(x * .09 + i * 3) * 1.2; p.setY(k, p.getY(k) > 0 ? y : -30); }
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U, uA: f1(.12 + i * .13) }, vertexShader: 'varying float y; void main(){ y = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying float y; uniform vec3 uNeb, uErba, uCielo; uniform float uA; void main(){ vec3 c = mix(uErba * .62, uCielo * .7, .5); gl_FragColor = vec4(mix(uNeb, c, uA * smoothstep(-6., 26., y) * 1.6), 1.); }' }));
    m.position.z = z; sc.add(m);
  }
  // terreno
  { const g = new THREE.PlaneGeometry(230, 190, mobile ? 90 : 150, mobile ? 90 : 140); g.rotateX(-Math.PI / 2); g.translate(0, 0, -72); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, suolo(p.getX(i), p.getZ(i))); g.computeVertexNormals();
    sc.add(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 w, n; varying float d; void main(){ w = position; n = normal; vec4 v = modelViewMatrix * vec4(position, 1.); d = length(v.xyz); gl_Position = projectionMatrix * v; }',
      fragmentShader: `varying vec3 w, n; varying float d; uniform vec3 uErba, uTerra; uniform float uFoglia, uSole, uGelo, uAut, uT; ${NEBBIA} float nub(vec2 p, float t){ p = p * .055 + vec2(t * .035, 0.); return .5 + .5 * sin(p.x + sin(p.y * 1.3 + p.x * .4) * 1.4) * cos(p.y * .8 + 1.); }
        float h(vec2 p){ p = fract(p * vec2(234.3, 435.3)); p += dot(p, p + 34.2); return fract(p.x * p.y); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
        void main(){ float u = (w.x - (sin((w.z + 20.) * .030) * 9. + sin(w.z * .011) * 5.)) / 2.6; float k = abs(fract(u + .5) - .5); // 0 sotto il filare
          float gr = vn(w.xz * 2.2) * .5 + vn(w.xz * 7.) * .3 + vn(w.xz * 19.) * .2; vec3 c = mix(uTerra, uErba, smoothstep(.10, .24, k + (gr - .5) * .16)); c *= .55 + .85 * gr;
          float om = fract(u + .5) - .5; float sh = smoothstep(.40, .0, abs(om - .16)) * (.22 + .50 * uFoglia); c *= 1. - sh;
          vec3 L = normalize(vec3(-.55, .62, -.4)); c *= .70 + .55 * max(0., dot(normalize(n), L)) * uSole + .12; c *= .66 + .56 * nub(w.xz, uT);
          c = mix(c, vec3(.90, .945, .95), uGelo * smoothstep(.46, .92, gr + k * .75) * .80);
          c = mix(c, vec3(.55, .12, .13), uAut * smoothstep(.70, .82, vn(w.xz * 5.) * .6 + vn(w.xz * 13.) * .5 - k * .35) * .75);
          gl_FragColor = vec4(neb(c, d, w.y), 1.); }` }))); }

  // dove stanno i filari
  const PASSO = 2.6, righe = mobile ? 15 : 25, zone = []; const zMin = -92, zMax = 6;
  for (let r = -righe; r <= righe; r++) { const vis = (z) => Math.abs(r * PASSO + piega(z)) < 13 + (zMax + 14 - z) * .62; zone.push([r, vis]); }
  const quad = new THREE.PlaneGeometry(1, 1);
  const istanze = (dati, frag, tex, extra, vert) => {
    const g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.attributes.position = quad.attributes.position; g.attributes.uv = quad.attributes.uv; const n = dati.length / 8; const b = new THREE.InstancedInterleavedBuffer(new Float32Array(dati), 8, 1);
    g.setAttribute('aP', new THREE.InterleavedBufferAttribute(b, 4, 0)); g.setAttribute('aS', new THREE.InterleavedBufferAttribute(b, 4, 4)); g.instanceCount = n;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U, uTex: { value: tex } }, side: THREE.DoubleSide, vertexShader: vert, fragmentShader: `uniform sampler2D uTex; varying vec2 q; varying vec4 s; varying float d, y, a, om; uniform vec3 uC1, uC2, uTerra; uniform float uSole, uGelo, uUva, uAut; ${NEBBIA} void main(){ ${frag} }`, ...extra })); m.frustumCulled = false; sc.add(m); return m;
  };
  const F = [], T = [], G = [];
  for (const [r, vis] of zone) {
    for (let z = zMax; z > zMin;) {
      const lon = (zMax - z) / (zMax - zMin); const st = (mobile ? .72 : .5) + lon * (mobile ? .9 : .62); z -= st * (.8 + rnd() * .4); if (!vis(z)) continue;
      const strati = lon < .3 ? 3 : 2; for (let k = 0; k < strati; k++) { const x = r * PASSO + piega(z) + (rnd() - .5) * .42; const zz = z + (rnd() - .5) * st; const alt = .95 + (k / Math.max(1, strati - 1)) * .72 + (rnd() - .5) * .22; F.push(x, suolo(x, zz) + alt, zz, (.98 + rnd() * .42) * (1 + lon * .38), rnd(), rnd() * 6.28, alt, rnd()); }
      if (lon < .30 && rnd() < .8) { const x = r * PASSO + piega(z) + (rnd() - .5) * .5; G.push(x, suolo(x, z) + .72 + rnd() * .28, z, .30 + rnd() * .12, rnd(), (rnd() - .5) * .3, .7, rnd()); }
    }
    for (let z = zMax; z > zMin; z -= 1.25 + (zMax - z) * .008) { if (!vis(z)) continue; const x = r * PASSO + piega(z); T.push(x, suolo(x, z) + .82, z, 1.75, rnd(), rnd() < .5 ? 0 : Math.PI, 1, rnd()); }
  }
  const NUB = 'float nub(vec2 p, float t){ p = p * .055 + vec2(t * .035, 0.); return .5 + .5 * sin(p.x + sin(p.y * 1.3 + p.x * .4) * 1.4) * cos(p.y * .8 + 1.); }';
  const BASE = NUB + 'attribute vec4 aP, aS; varying vec2 q; varying vec4 s; varying float d, y, a, om; uniform float uT, uFoglia, uUva; mat2 R(float t){ float c = cos(t), n = sin(t); return mat2(c, n, -n, c); }';
  istanze(T, 'vec4 t = texture2D(uTex, q); if (t.a < .38) discard; vec3 c = mix(vec3(.10,.075,.06), vec3(.40,.33,.28), t.r); c = mix(c, vec3(.84,.90,.92), uGelo * smoothstep(.36,.5,t.r) * .5); gl_FragColor = vec4(neb(c, d, y), 1.);', texTralci(), {}, `${BASE} void main(){ q = uv; if (aS.y > 1.) q.x = 1. - q.x; s = aS; y = aP.y; a = 1.; vec4 v = modelViewMatrix * vec4(aP.xyz, 1.); v.xy += position.xy * vec2(aP.w, 1.72); d = length(v.xyz); gl_Position = projectionMatrix * v; }`);
  istanze(G, 'if (a < .02) discard; vec4 t = texture2D(uTex, q); if (t.a < .5) discard; vec3 g1 = vec3(.62,.74,.40), g2 = vec3(.26,.10,.22); vec3 c = mix(g1, g2, smoothstep(.35, .95, uUva * .8 + s.x * .3)); c = c * (.35 + t.r * 1.25) + vec3(.75,.85,.95) * pow(t.r, 5.) * .5; gl_FragColor = vec4(neb(c, d, y), 1.);', texUva(), {}, `${BASE} void main(){ q = uv; s = aS; y = aP.y; a = smoothstep(.0, .6, uUva - s.w * .3); vec4 v = modelViewMatrix * vec4(aP.xyz, 1.); v.xy += R(aS.y) * position.xy * vec2(.75, 1.) * aP.w * 1.25 * a; v.z += .5; d = length(v.xyz); gl_Position = projectionMatrix * v; }`);
  istanze(F, `if (a < .02) discard; vec4 t = texture2D(uTex, q); if (t.a < .45) discard; float l = t.r; float su = smoothstep(.7, 1.9, s.z); vec3 c = mix(uC1, uC2, clamp(l * .75 + (s.x - .5) * .7 + su * .22, 0., 1.)); c = mix(c, vec3(.62,.40,.13), uAut * step(.86, s.w) * .5); c *= .20 + l * .85 + su * .22 * uSole; c *= mix(.42, 1., smoothstep(.55, 1.55, s.z)); c += uC2 * pow(l, 3.) * su * .55 * uSole; c *= .62 + .62 * om; gl_FragColor = vec4(neb(c, d, y), 1.);`, texFoglie(), {},
    `${BASE} void main(){ q = uv; s = aS; y = aP.y; om = nub(aP.xz, uT); a = smoothstep(0., .55, uFoglia * 1.55 - s.w * .55); float k = aP.w * (.34 + .66 * a) * a; vec3 p = aP.xyz; p.y += (1. - a) * .12; vec4 v = modelViewMatrix * vec4(p, 1.); float o = sin(uT * 1.1 + p.x * .5 + p.z * .3 + s.x * 5.) * .05; v.xy += R(aS.y + o) * position.xy * k; v.x += o * .5; v.z += (s.x - .5) * .3; d = length(v.xyz); gl_Position = projectionMatrix * v; }`);

  // nell'aria: brina, polline, foglie che cadono
  const N = mobile ? 90 : 220, P = []; for (let i = 0; i < N; i++) P.push(rnd() * 44 - 22, rnd() * 15, rnd() * -34 + 4, .5 + rnd(), rnd(), rnd() * 6.28, rnd(), rnd());
  const uno = tela(128, 128, (g) => foglia(g, 64, 64, 54, 0, .9));
  istanze(P, 'if (a < .01) discard; vec4 t = texture2D(uTex, q); vec2 c0 = q - .5; float tondo = smoothstep(.5, .0, length(c0)); vec3 c; float al; if (uAut > .02) { if (t.a < .4) discard; c = mix(vec3(.62,.10,.15), vec3(.80,.45,.18), step(.6, s.w)) * (.5 + t.r * .7); al = a; } else { c = mix(vec3(.96,.97,.84), vec3(1.), uGelo); al = tondo * tondo * a; } gl_FragColor = vec4(neb(c, d * .6, y), al);', uno, { transparent: true, depthWrite: false }, `${BASE} uniform float uAut, uGelo; void main(){ q = uv; s = aS; vec3 p = aP.xyz; float vel = mix(.35, .95, uAut) * (.6 + s.x); p.y = mod(p.y - uT * vel, 15.); p.x += sin(uT * (.5 + s.x) + s.y) * 1.2; p.y += 2.; y = p.y; a = max(uAut, max(uGelo, .35 * (1. - uAut))) * smoothstep(2., 4., p.y); vec4 v = modelViewMatrix * vec4(p, 1.); float g = uT * (1. + s.w * 2.) + s.y; vec2 o = R(g) * (position.xy * vec2(mix(1., .35 + .65 * abs(sin(g * 1.3)), uAut), 1.)); v.xy += o * mix(.055 * aP.w, .26 * aP.w, uAut); d = length(v.xyz); gl_Position = projectionMatrix * v; }`);

  function misura() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; rend.setSize(w, h, false); U.uRis.value.set(w, h); cam.aspect = w / h; cam.fov = w < h ? 50 : 38; cam.updateProjectionMatrix(); }
  misura(); let lw = innerWidth; addEventListener('resize', () => { if (mobile && innerWidth === lw) return; lw = innerWidth; misura(); });
  const A = new THREE.Vector3(), B = new THREE.Vector3(); let t = 0;
  function disegna(s, dt) {
    if (!fermo) t += dt; let i = 0; while (i < CH.length - 2 && s > CH[i + 1]) i++; const k = mor(CH[i], CH[i + 1], s); const n = (a) => a[i] + (a[i + 1] - a[i]) * k, c = (u, a) => u.value.copy(a[i]).lerp(a[i + 1], k);
    c(U.uC1, COL.c1); c(U.uC2, COL.c2); c(U.uErba, COL.erba); c(U.uTerra, COL.terra); c(U.uNeb, COL.neb); c(U.uCielo, COL.cielo);
    U.uFoglia.value = n(K.foglia); U.uUva.value = n(K.uva); U.uSole.value = n(K.sole); U.uFitta.value = n(K.fitta); U.uGelo.value = 1 - mor(.14, .28, s); U.uAut.value = mor(.76, .90, s); U.uT.value = t;
    // la macchina da presa risale il filare e gira piano sulla collina
    const st = cam.aspect < 1; const z = 15 - s * 17, x = -7 + s * 13; A.set(x, suolo(x, z) + 4.1 + Math.sin(s * 3.14) * 2.4 + s * 1.2, z); B.set(-5 + s * 7, (st ? 1.2 : 10.2) + s * 1.6, -62); cam.position.copy(A); cam.lookAt(B); rend.render(sc, cam);
  }
  return { disegna, misura };
}
