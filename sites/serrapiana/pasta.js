// PASTIFICIO SERRAPIANA. Geometria parametrica della pasta e del bronzo.
// Ogni formato è un profilo (il foro della trafila) che scorre lungo un asse: lo shader gli dà lunghezza, avvitamento e curva.
import * as THREE from 'three';
const TAU = Math.PI * 2;

/* ───────── profili: contorno esterno, contorno interno, chiuso o aperto ───────── */
const cerchio = (r, n, amp = 0, k = 0) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * TAU, rr = r + (k ? amp * Math.abs(Math.sin((a * k) / 2)) ** 0.8 : 0); return [rr * Math.cos(a), rr * Math.sin(a)];
});
function stella() {                                             // fusillo: tre alette sottili attorno a un'anima
  const n = 108, R = 0.5, w = 0.085; let r = [];
  for (let i = 0; i < n; i++) { const t = ((((i * 3) / n + 0.5) % 1) - 0.5) * (TAU / 3); r.push(Math.max(0.14, Math.min(R, w / Math.max(Math.abs(Math.sin(t)), 1e-4)))); }
  const k = [1, 4, 6, 4, 1].map((v) => v / 16); r = r.map((_, i) => k.reduce((s, v, j) => s + v * r[(i + j - 2 + n) % n], 0));
  return r.map((v, i) => [v * Math.cos((i / n) * TAU), v * Math.sin((i / n) * TAU)]);
}
function conca() {                                              // conchiglia: una C rigata fuori, con i labbri che rientrano
  const n = 150, est = [], int = [], span = (152 * Math.PI) / 180;
  for (let i = 0; i < n; i++) {
    const a = (i / (n - 1)) * 2 - 1, q = Math.max(0, Math.abs(a) - 0.45) / 0.55, r = 0.74 * (1 - 0.32 * q ** 1.3), rib = 0.034 * Math.abs(Math.sin(a * 26)) ** 0.8;
    const s = Math.sin(a * span), c = -Math.cos(a * span);
    est.push([(r + rib) * s, (r + rib) * c]); int.push([(r - 0.085) * s, (r - 0.085) * c]);
  }
  return [est, int];
}
const esagono = (anelli, passo) => { const o = [[0, 0]]; for (let k = 1; k <= anelli; k++) for (let i = 0; i < 6 * k; i++) { const a = (i / (6 * k)) * TAU + k * 0.13; o.push([Math.cos(a) * passo * k, Math.sin(a) * passo * k]); } return o; };
const corona = (n, r, centro, g = 0) => [...(centro ? [[0, 0]] : []), ...Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TAU + g) * r, Math.sin((i / n) * TAU + g) * r])];

// r: raggio di collisione · Lmax: quanto può pendere · min: taglio minimo · cm: centimetri per unità · piega: raggio di curva all'uscita
export const FORMATI = {
  rigatone:   { r: 0.62, ins: 0.86, fori: corona(6, 2.08, true, 0.26), Lmax: 6.2, min: 0.9, cm: 1.3, piega: 5.5, giro: 0, passo: 1.9, prof: () => [cerchio(0.585, 180, 0.05, 20), cerchio(0.44, 180), true], anelli: 22, tetto: 64 },
  spaghetto:  { r: 0.1, ins: 0.2, fori: esagono(3, 0.8), Lmax: 7.6, min: 1.6, cm: 3.3, piega: 1.5, giro: 0, passo: 3.2, prof: () => [cerchio(0.082, 12), null, true], anelli: 34, tetto: 260 },
  fusillo:    { r: 0.42, ins: 0.72, fori: corona(6, 2.08, true, 0.26), Lmax: 6.6, min: 0.9, cm: 1.35, piega: 4.5, giro: 2.9, passo: 1.9, prof: () => [stella(), null, true], anelli: 96, tetto: 72 },
  pacchero:   { r: 0.94, ins: 1.22, fori: corona(4, 1.78, false, Math.PI / 4), Lmax: 5.6, min: 0.9, cm: 1.35, piega: 7, giro: 0, passo: 1.9, prof: () => [cerchio(0.96, 96), cerchio(0.83, 96), true], anelli: 22, tetto: 30 },
  linguina:   { r: 0.13, ins: 0.32, fori: esagono(2, 1.12), Lmax: 7.6, min: 1.6, cm: 3.3, piega: 1.7, giro: 0, passo: 3.2, prof: () => [cerchio(1, 20).map(([x, y]) => [x * 0.2, y * 0.066]), null, true], anelli: 34, tetto: 160 },
  conchiglia: { r: 0.6, ins: 0.98, fori: corona(6, 2.1, true, 0.26), Lmax: 5.6, min: 1, cm: 1.35, piega: 6, giro: 0, passo: 1.9, chiudi: 1, prof: () => [...conca(), false], anelli: 40, tetto: 60 },
};

/* ───────── geometria: posizione = (x, y del profilo, s 0..1), il resto lo fa lo shader ───────── */
export function geometria(nome, semplice = 1) {
  const f = FORMATI[nome]; let [est, int, chiuso] = f.prof();
  if (semplice > 1) { const s = (l) => l && l.filter((_, i) => i % semplice === 0); est = s(est); int = s(int); }
  const n = est.length, R = Math.max(2, Math.round(f.anelli / (semplice > 1 ? 1.5 : 1)));
  const pos = [], nor = [], uv = [], cap = [], idx = [];
  const normali = (l, verso) => l.map((_, i) => {
    const a = l[chiuso ? (i - 1 + n) % n : Math.max(0, i - 1)], b = l[chiuso ? (i + 1) % n : Math.min(n - 1, i + 1)];
    let x = b[1] - a[1], y = -(b[0] - a[0]); const d = Math.hypot(x, y) || 1; return [(x / d) * verso, (y / d) * verso];
  });
  const perim = (l) => { let s = 0; return l.map((p, i) => { if (i) s += Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]); return s; }); };
  const lato = (l, N, U, interno, gira) => {
    const b = pos.length / 3, m = chiuso ? n + 1 : n;
    for (let k = 0; k <= R; k++) for (let j = 0; j < m; j++) { const i = j % n; pos.push(l[i][0], l[i][1], k / R); nor.push(N[i][0], N[i][1], 0); uv.push(j === n ? U[n - 1] + 0.02 : U[i], interno); cap.push(0); }
    for (let k = 0; k < R; k++) for (let j = 0; j < m - 1; j++) { const a = b + k * m + j, c = a + 1, d = a + m, e = d + 1; gira ? idx.push(a, d, c, c, d, e) : idx.push(a, c, d, c, e, d); }
  };
  lato(est, normali(est, 1), perim(est), 0, false);
  if (int) lato(int, normali(int, -1), perim(int), 1, true);
  for (const s of [0, 1]) {                                     // le due facce del taglio
    const b = pos.length / 3, v = s ? 1 : -1, dentro = int || est.map((p) => [p[0] * 0.02, p[1] * 0.02]);
    for (const l of [est, dentro]) for (let i = 0; i < n; i++) { pos.push(l[i][0], l[i][1], s); nor.push(0, 0, v); uv.push(l[i][0], 0); cap.push(v); }
    for (let i = 0; i < (chiuso ? n : n - 1); i++) { const a = b + i, c = b + ((i + 1) % n), d = a + n, e = c + n; s ? idx.push(a, c, d, c, e, d) : idx.push(a, d, c, c, d, e); }
  }
  if (!chiuso) for (const i of [0, n - 1]) {                    // i labbri della conchiglia
    const b = pos.length / 3, dx = est[i][0] - int[i][0], dy = est[i][1] - int[i][1], d = Math.hypot(dx, dy), v = i ? 1 : -1;
    for (let k = 0; k <= R; k++) for (const l of [est, int]) { pos.push(l[i][0], l[i][1], k / R); nor.push((-dy / d) * v, (dx / d) * v, 0); uv.push(0, 0); cap.push(0); }
    for (let k = 0; k < R; k++) { const a = b + k * 2; i ? idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) : idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('cap', new THREE.Float32BufferAttribute(cap, 1)); g.setIndex(idx);
  return g;
}

/* ───────── superficie da bronzo: striature lungo l'uscita, grana di semola ───────── */
export function texturePasta() {
  const S = 512, h = new Float32Array(S * S);
  let seme = 7; const rnd = () => ((seme = (seme * 16807) % 2147483647) / 2147483647);
  const strato = (cx, cy, amp) => {                             // rumore periodico, celle allungate lungo la trafilatura
    const g = Array.from({ length: cx * cy }, rnd), sm = (t) => t * t * (3 - 2 * t);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const u = (x / S) * cx, v = (y / S) * cy, i = u | 0, j = v | 0, a = sm(u - i), b = sm(v - j), i1 = (i + 1) % cx, j1 = (j + 1) % cy;
      h[y * S + x] += amp * ((g[j * cx + i] * (1 - a) + g[j * cx + i1] * a) * (1 - b) + (g[j1 * cx + i] * (1 - a) + g[j1 * cx + i1] * a) * b);
    }
  };
  strato(60, 6, 0.3); strato(128, 14, 0.26); strato(170, 90, 0.26); strato(256, 256, 0.22);
  const fa = (fn, srgb) => {
    const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), d = x.createImageData(S, S);
    for (let i = 0; i < S * S; i++) { const v = fn(h[i], i); d.data[i * 4] = v[0]; d.data[i * 4 + 1] = v[1]; d.data[i * 4 + 2] = v[2]; d.data[i * 4 + 3] = 255; }
    x.putImageData(d, 0, 0);
    if (srgb) for (let i = 0; i < 150; i++) { x.fillStyle = rnd() < 0.62 ? 'rgba(150,92,40,.28)' : 'rgba(255,246,214,.5)'; x.beginPath(); x.ellipse(rnd() * S, rnd() * S, 0.6 + rnd() * 1.3, 0.9 + rnd() * 2.2, 0, 0, TAU); x.fill(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  return { rilievo: fa((v) => [v * 255, v * 255, v * 255]), colore: fa((v) => { const k = 0.8 + v * 0.36; return [Math.min(255, 255 * (0.9 + k * 0.1)), Math.min(255, 250 * k), Math.min(255, 238 * k * k)]; }, true) };
}

/* ───────── materiale: opaco, ruvido, con luce calda che passa nello spessore ───────── */
const TESTA = `attribute float cap; attribute vec4 iA; attribute vec4 iB; uniform float uGiro, uMezzo, uChiudi; varying float vDentro, vFondo, vCap, vAlto;
  // iA: lunghezza, fase, curvatura, angolo massimo di curva · iB: oscillazione x, y, chiusura, schiacciamento
  void pasta(out vec3 P, out vec3 N){
    float u = position.z, L = iA.x, s = u * L, q = u * 2.0 - 1.0, a = uGiro * s + iA.y;
    float ch = uChiudi * iB.z, base = max(1.0 - pow(abs(q), 2.6) * 0.93, 0.02), k = mix(1.0, pow(base, 0.62), ch);
    float dk = ch * 0.62 * pow(base, -0.38) * -0.93 * 2.6 * pow(abs(q), 1.6) * sign(q) * 2.0 / max(L, 0.1);
    float ca = cos(a), sa = sin(a); vec2 p = mat2(ca, sa, -sa, ca) * position.xy, n = mat2(ca, sa, -sa, ca) * normal.xy;
    float c = -uGiro * dot(n, vec2(-p.y, p.x)) - dk * dot(n, p);
    p *= k; p.y = p.y * iB.w + ch * 0.2 * q * q; n.y /= iB.w;
    vec3 nn = abs(cap) > 0.5 ? vec3(0.0, 0.0, cap) : normalize(vec3(n, c));
    float t = s - uMezzo * 0.5 * L, kk = iA.z, fi = kk * t; vec3 C;
    float lim = iA.w; if (uMezzo < 0.5) fi = min(fi, lim);
    if (kk > 1e-4) { float r = 1.0 / kk; C = vec3(0.0, -r * (1.0 - cos(fi)), r * sin(fi)); if (uMezzo < 0.5) C += max(t - lim * r, 0.0) * vec3(0.0, -sin(fi), cos(fi)); } else C = vec3(0.0, 0.0, t);
    vec3 T = vec3(0.0, -sin(fi), cos(fi)), Y = vec3(0.0, cos(fi), sin(fi));
    P = C + vec3(p.x, 0.0, 0.0) + Y * p.y; N = normalize(vec3(nn.x, 0.0, 0.0) + Y * nn.y + T * nn.z);
    if (uMezzo < 0.5) { float w = pow(s * 0.14, 1.7); P.x += iB.x * w; P += Y * iB.y * w; }
    vDentro = uv.y; vFondo = min(s, L - s); if (uMezzo < 0.5) vFondo = L - s; vCap = abs(cap);
  }\n`;
export function materialePasta(nome, tex, { mezzo, leggero = false } = {}) {
  const f = FORMATI[nome], U = { uGiro: { value: f.giro }, uMezzo: { value: mezzo ? 1 : 0 }, uChiudi: { value: f.chiudi || 0 }, uLuce: { value: new THREE.Vector3(0.5, 0.6, -0.6).normalize() }, uSpesso: { value: f.r < 0.2 ? 0.7 : 1 } };
  const m = new THREE.MeshStandardMaterial({ color: 0xf3c878, roughness: 0.86, metalness: 0, map: tex.colore, bumpMap: tex.rilievo, bumpScale: leggero ? 0.9 : 1.3, envMapIntensity: 0.9 });
  const patch = (sh, fr) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + TESTA);
    if (fr) {
      sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vec2 pu = vec2(uv.x * 0.42 + iA.y * 0.37, (iA.x - position.z * iA.x) * 0.42 + iA.y); vMapUv = pu; vBumpMapUv = pu;')
        .replace('#include <beginnormal_vertex>', 'vec3 pP, pN; pasta(pP, pN); vec3 objectNormal = pN;').replace('#include <begin_vertex>', 'vec3 transformed = pP; vAlto = (instanceMatrix * vec4(pP, 1.0)).y;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n uniform vec3 uLuce; uniform float uSpesso; varying float vDentro, vFondo, vCap, vAlto;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.03, 1.0, 1.0) + vec3(0.02, 0.03, 0.03), vCap);
          float buio = vDentro * smoothstep(-0.25, 0.8, vFondo); diffuseColor.rgb *= mix(vec3(1.0), vec3(0.50, 0.30, 0.14), buio);
          diffuseColor.rgb *= mix(vec3(0.60, 0.50, 0.38), vec3(1.0), smoothstep(-4.1, -2.5, vAlto));`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          { vec3 lv = normalize((viewMatrix * vec4(uLuce, 0.0)).xyz); float ndl = dot(normal, lv);
            float avvolge = smoothstep(-0.75, 0.35, ndl) * (1.0 - smoothstep(0.0, 0.6, ndl));
            float bordo = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.2);
            float contro = pow(saturate(dot(-normalize(vViewPosition), lv) * 0.5 + 0.5), 1.5);
            reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1.0, 0.72, 0.36) * (avvolge * 0.16 + bordo * contro * 0.6 + vDentro * (1.0 - smoothstep(0.0, 1.6, vFondo)) * 0.16) * uSpesso; }`);
    } else sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', 'vec3 pP, pN; pasta(pP, pN); vec3 transformed = pP;');
  };
  m.onBeforeCompile = (s) => patch(s, true); m.customProgramCacheKey = () => 'pasta';
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); d.onBeforeCompile = (s) => patch(s, false); d.customProgramCacheKey = () => 'pasta-ombra';
  return { m, d };
}
export function fascio(nome, geo, tex, tetto, op) {
  const g = geo.clone();
  const { m, d } = materialePasta(nome, tex, op), im = new THREE.InstancedMesh(g, m, tetto);
  const A = new THREE.InstancedBufferAttribute(new Float32Array(tetto * 4), 4), B = new THREE.InstancedBufferAttribute(new Float32Array(tetto * 4), 4);
  A.setUsage(THREE.DynamicDrawUsage); B.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', A); g.setAttribute('iB', B);
  im.count = 0; im.customDepthMaterial = d; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.userData = { A, B }; return im;
}

/* ───────── il disco di bronzo ───────── */
function luceTornita(tinta) {                                  // il metallo tornito riflette a ventaglio: raggi chiari e scuri attorno al centro
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), g = x.createConicGradient(0.5, S / 2, S / 2);
  [[0, 0.62], [0.07, 1], [0.13, 0.7], [0.25, 0.5], [0.33, 0.66], [0.41, 0.52], [0.52, 0.72], [0.585, 1], [0.65, 0.68], [0.76, 0.46], [0.87, 0.6], [1, 0.62]].forEach(([a, v]) => g.addColorStop(a, `rgb(${255 * v},${250 * v},${242 * v})`));
  x.fillStyle = g; x.fillRect(0, 0, S, S); x.translate(S / 2, S / 2);
  for (let r = 3; r < S / 2; r += 2) { x.strokeStyle = `rgba(${Math.random() < 0.5 ? '40,18,4' : '255,236,200'},${Math.random() * 0.1})`; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); }
  const v = x.createRadialGradient(0, 0, S * 0.3, 0, 0, S * 0.5); v.addColorStop(0, 'rgba(60,28,6,0)'); v.addColorStop(1, 'rgba(60,28,6,.35)'); x.fillStyle = v; x.fillRect(-S / 2, -S / 2, S, S);
  if (tinta) { x.font = '600 40px "Ysabeau Office", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = 'rgba(44,20,4,.78)'; const giro = (t, a0) => [...t].forEach((ch, i) => { x.save(); x.rotate(a0 + (i - (t.length - 1) / 2) * 0.062); x.translate(0, -S * 0.437); x.fillText(ch, 0, 0); x.restore(); }); giro('PASTIFICIO SERRAPIANA', 0); giro(tinta.toUpperCase(), Math.PI); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function facciaBronzo(scritta) {                                // tornitura, usura e incisione: usate come rilievo e ruvidità
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  x.fillStyle = '#8c8c8c'; x.fillRect(0, 0, S, S); x.translate(S / 2, S / 2);
  for (let r = 4; r < S / 2; r += 1.5) { const v = 128 + (Math.random() - 0.5) * 46; x.strokeStyle = `rgb(${v},${v},${v})`; x.lineWidth = 1.6; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); }
  for (let i = 0; i < 90; i++) { x.strokeStyle = `rgba(${Math.random() < 0.5 ? 40 : 225},${Math.random() < 0.5 ? 40 : 225},120,.12)`; x.lineWidth = 0.8; x.beginPath(); const a = Math.random() * TAU, r = Math.random() * S * 0.48; x.arc(0, 0, r, a, a + Math.random() * 0.5); x.stroke(); }
  x.font = '600 40px "Ysabeau Office", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#161616';
  const giro = (t, a0) => { const p = 0.062; [...t].forEach((ch, i) => { const a = a0 + (i - (t.length - 1) / 2) * p; x.save(); x.rotate(a); x.translate(0, -S * 0.437); x.fillText(ch, 0, 0); x.restore(); }); };
  giro('PASTIFICIO SERRAPIANA', 0); giro(scritta.toUpperCase(), Math.PI);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
}
const piatta = (g, r) => { const P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, 0.5 + P.getX(i) / r / 2, 0.5 + P.getY(i) / r / 2); return g; };
export function creaDisco(nome, scritta) {
  const f = FORMATI[nome], g = new THREE.Group(), R = 3.35;
  const tex = facciaBronzo(scritta);
  const bronzo = new THREE.MeshStandardMaterial({ color: 0xd9a060, map: luceTornita(scritta), metalness: 1, roughness: 0.8, roughnessMap: tex, bumpMap: tex, bumpScale: 0.5 });
  const liscio = new THREE.MeshStandardMaterial({ color: 0x9c6a3a, metalness: 1, roughness: 0.34 }), inserto = new THREE.MeshStandardMaterial({ color: 0xf0b765, map: luceTornita(), metalness: 1, roughness: 0.34 });
  const buio = new THREE.MeshStandardMaterial({ color: 0x1c0f06, roughness: 0.9, metalness: 0 });
  const faccia = new THREE.Mesh(new THREE.CircleGeometry(R - 0.09, 96), bronzo); faccia.receiveShadow = true;
  const pr = [[R - 0.09, 0], [R - 0.03, -0.02], [R, -0.08], [R, -0.62], [R - 0.06, -0.68], [R + 0.26, -0.7], [R + 0.32, -0.76], [R + 0.32, -1.25], [R + 0.26, -1.31], [0, -1.31]].map(([a, b]) => new THREE.Vector2(a, b));
  const corpo = new THREE.Mesh(new THREE.LatheGeometry(pr, 96), liscio); corpo.rotation.x = Math.PI / 2; corpo.castShadow = corpo.receiveShadow = true;
  g.add(faccia, corpo);
  const [est, int] = f.prof(), forma = new THREE.Shape(est.map(([a, b]) => new THREE.Vector2(a, b)));
  if (int && f.chiudi) { const s = [...est, ...[...int].reverse()]; forma.setFromPoints(s.map(([a, b]) => new THREE.Vector2(a, b))); } else if (int) forma.holes.push(new THREE.Path(int.map(([a, b]) => new THREE.Vector2(a, b))));
  const i = f.ins, pi = [[0, 0.03], [i * 0.9, 0.03], [i * 0.97, 0.05], [i, 0.035], [i * 1.03, 0]].map(([a, b]) => new THREE.Vector2(a, b));
  const n = f.fori.length, M = new THREE.Matrix4(), mi = new THREE.InstancedMesh(piatta(new THREE.LatheGeometry(pi, n > 10 ? 24 : 48).rotateX(Math.PI / 2), i * 1.05), inserto, n), mf = new THREE.InstancedMesh(new THREE.ShapeGeometry(forma), buio, n);
  f.fori.forEach(([x, y], k) => { mi.setMatrixAt(k, M.makeTranslation(x, y, 0)); mf.setMatrixAt(k, M.makeTranslation(x, y, 0.036)); });
  mi.receiveShadow = true; g.add(mi, mf);
  const vite = new THREE.CylinderGeometry(0.13, 0.13, 0.12, 6).rotateX(Math.PI / 2), vm = new THREE.InstancedMesh(vite, liscio, 8);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU + 0.2; vm.setMatrixAt(k, M.makeTranslation(Math.cos(a) * (R + 0.17), Math.sin(a) * (R + 0.17), -0.66)); } g.add(vm);
  return g;
}
