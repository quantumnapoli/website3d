// SONNOLENTO — il materasso in tre dimensioni, disegnato in codice.
// Unità: decimetri. Un materasso di 160 x 190 cm, alto 24: fodera in due metà con la cerniera, e dentro gli strati veri
// dei tre tipi. Ogni vertice conosce la propria quota, così la pressione attraversa tutti gli strati e si spegne verso la base.
import * as THREE from 'three';

export const L = 16, P = 19;                              // larghezza e profondità
const RAD = Math.PI / 180, lerp = (a, b, t) => a + (b - a) * t;

/* ───────── rumore periodico e trame ───────── */
function casuale(seme) { let s = seme >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function rumore(N, celle, seme) {
  const r = casuale(seme), g = Float32Array.from({ length: celle * celle }, r), o = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N * celle, v = y / N * celle, i = u | 0, j = v | 0; let a = u - i, b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
    const i1 = (i + 1) % celle, j1 = (j + 1) % celle;
    o[y * N + x] = lerp(lerp(g[j * celle + i], g[j * celle + i1], a), lerp(g[j1 * celle + i], g[j1 * celle + i1], a), b);
  }
  return o;
}
function tela(N) { const c = document.createElement('canvas'); c.width = c.height = N; return [c, c.getContext('2d', { willReadFrequently: true })]; }
// disegna con ripetizione ai bordi
const intorno = (N, x, y, r, f) => { for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) if (x + dx > -r && x + dx < N + r && y + dy > -r && y + dy < N + r) f(x + dx, y + dy); };

// da un campo di altezze 0..1 ricava la mappa delle normali e quella del colore (più scura nelle cavità)
function trama(N, alt, { forza = 2, ombra = 0.35, passo = 1, macchie = 0.05, aniso = 4 } = {}) {
  const [cn, xn] = tela(N), [cc, xc] = tela(N), dn = xn.createImageData(N, N), dc = xc.createImageData(N, N);
  const m = rumore(N, 6, 91);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, k = i * 4, a = alt[i];
    const dx = (alt[y * N + (x + 1) % N] - alt[y * N + (x + N - 1) % N]) * forza, dy = (alt[((y + 1) % N) * N + x] - alt[((y + N - 1) % N) * N + x]) * forza;
    const q = 1 / Math.hypot(dx, dy, 1);
    dn.data[k] = 127.5 - dx * q * 127.5; dn.data[k + 1] = 127.5 + dy * q * 127.5; dn.data[k + 2] = 127.5 + q * 127.5; dn.data[k + 3] = 255;
    const c = 255 * Math.min(1, (1 - ombra) + ombra * a) * (1 - macchie * m[i]);
    dc.data[k] = c; dc.data[k + 1] = c * (1 - (1 - a) * ombra * 0.06); dc.data[k + 2] = c * (1 - (1 - a) * ombra * 0.16); dc.data[k + 3] = 255;
  }
  xn.putImageData(dn, 0, 0); xc.putImageData(dc, 0, 0);
  const fa = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(passo, passo); t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { normalMap: fa(cn), map: fa(cc, true) };
}
function daTela(N, disegna, sfumo = 0) {
  const [c, x] = tela(N); disegna(x, N);
  if (sfumo) { const [c2, x2] = tela(N); x2.filter = `blur(${sfumo}px)`; intorno(N, 0, 0, N, (a, b) => x2.drawImage(c, a, b)); const d = x2.getImageData(0, 0, N, N).data; return Float32Array.from({ length: N * N }, (_, i) => d[i * 4] / 255); }
  const d = x.getImageData(0, 0, N, N).data; return Float32Array.from({ length: N * N }, (_, i) => d[i * 4] / 255);
}

function trame(piccolo) {
  const N = piccolo ? 256 : 512, S = N / 512, T = {};
  const fine = rumore(N, 128, 3), medio = rumore(N, 40, 7);
  // schiuma: pelle chiusa con pori radi (memory) e a celle aperte (schiuma traspirante)
  const pori = (q, rmin, rmax, seme, base) => {
    const h = daTela(N, (x) => {
      x.fillStyle = '#fff'; x.fillRect(0, 0, N, N); const r = casuale(seme);
      for (let i = 0; i < q; i++) { const px = r() * N, py = r() * N, ra = (rmin + r() * r() * (rmax - rmin)) * S, sch = 0.5 + r() * 0.5, v = Math.round(90 + r() * 110); intorno(N, px, py, ra, (a, b) => { x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.ellipse(a, b, ra, ra * sch, r() * 3, 0, 7); x.fill(); }); }
    }, 0.7 * S);
    return h.map((v, i) => v * (1 - base) + base * (0.55 * fine[i] + 0.45 * medio[i]));
  };
  T.memory = trama(N, pori(1500, 0.6, 2.4, 11, 0.3), { forza: 1.5, ombra: 0.2, passo: 0.42 });
  T.schiuma = trama(N, pori(4200, 1, 5, 23, 0.25), { forza: 2.4, ombra: 0.42, passo: 0.42 });
  T.base = trama(N, pori(3000, 1, 4, 41, 0.3), { forza: 2, ombra: 0.4, passo: 0.42 });
  // lattice: sopra i fori passanti, di lato il taglio con i canali
  const fori = (n, raggio) => daTela(N, (x) => {
    x.fillStyle = '#fff'; x.fillRect(0, 0, N, N); const p = N / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = (i + (j % 2 ? 0.75 : 0.25)) * p, b = (j + 0.5) * p; intorno(N, a, b, p, (u, v) => { const g = x.createRadialGradient(u, v, raggio * p * 0.55, u, v, raggio * p); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(u - p, v - p, 2 * p, 2 * p); }); }
  });
  T.latticeSopra = trama(N, fori(6, 0.3), { forza: 2, ombra: 0.72, passo: 1 / 3 });
  T.latticeSottile = trama(N, fori(10, 0.24), { forza: 1.5, ombra: 0.6, passo: 1 / 3 });
  const canali = daTela(N, (x) => {
    x.fillStyle = '#fff'; x.fillRect(0, 0, N, N); const n = 6, p = N / n;
    for (let i = 0; i < n; i++) { const a = (i + 0.5) * p, w = p * (i % 2 ? 0.17 : 0.24); intorno(N, a, 0, p, (u) => { const g = x.createLinearGradient(u - w, 0, u + w, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.2, 'rgba(0,0,0,.72)'); g.addColorStop(0.5, 'rgba(0,0,0,.5)'); g.addColorStop(0.8, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(u - w, 0, w * 2, N); }); }
  }).map((v, i) => v * 0.86 + 0.14 * fine[i]);
  T.latticeTaglio = trama(N, canali, { forza: 1.7, ombra: 0.5, passo: 1 / 3 });
  // tessuto non tessuto delle molle insacchettate: puntinatura a caldo
  T.tnt = trama(N, daTela(N, (x) => {
    x.fillStyle = '#ddd'; x.fillRect(0, 0, N, N); const n = 16, p = N / n; x.fillStyle = '#555';
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { x.save(); x.translate((i + 0.5) * p, (j + 0.5) * p); x.rotate((i + j) % 2 ? 0.8 : -0.8); x.fillRect(-p * 0.22, -p * 0.09, p * 0.44, p * 0.18); x.restore(); }
  }, 1.2 * S).map((v, i) => v * 0.7 + 0.3 * medio[i]), { forza: 1.8, ombra: 0.22, passo: 1 });
  // feltro: fibre
  T.feltro = trama(N, daTela(N, (x) => {
    x.fillStyle = '#777'; x.fillRect(0, 0, N, N); const r = casuale(77); x.lineWidth = 1.3 * S;
    for (let i = 0; i < 5200; i++) { const v = Math.round(r() * 255), a = r() * 6.3, l = (5 + r() * 16) * S, px = r() * N, py = r() * N; intorno(N, px, py, l, (u, w) => { x.strokeStyle = `rgba(${v},${v},${v},.5)`; x.beginPath(); x.moveTo(u, w); x.quadraticCurveTo(u + Math.cos(a) * l * 0.5 + 3 * S, w + Math.sin(a) * l * 0.5, u + Math.cos(a) * l, w + Math.sin(a) * l); x.stroke(); }); }
  }), { forza: 1.6, ombra: 0.55, passo: 0.6 });
  // maglia della fodera: coste fitte, con la trama a spina
  const maglia = new Float32Array(N * N), n = 40;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * n, v = y / N * n * 0.5, c = Math.abs(((u % 1) + 1) % 1 - 0.5) * 2, z = 0.5 + 0.5 * Math.sin((v + c * 0.55) * Math.PI * 2); maglia[y * N + x] = (1 - Math.pow(c, 3)) * (0.62 + 0.38 * z) * 0.9 + 0.1 * fine[y * N + x]; }
  T.maglia = trama(N, maglia, { forza: 1.4, ombra: 0.34, passo: 0.5 });
  T.fascia = trama(N, maglia, { forza: 1.7, ombra: 0.5, passo: 0.5 });
  return T;
}

/* ───────── pressione ───────── */
export const U = {
  uPeso: { value: new THREE.Vector4(0, 6, 0, 0) },        // x, z, affondo, non usato
  uForma: { value: new THREE.Vector4(1.6, 1.4, 2, 2.42) },  // raggio x, raggio z, esponente, altezza totale
  uAperto: { value: 0 },
};
const GLSL = `
uniform vec4 uPeso, uForma; uniform float uQuota;
varying float vAlto; varying float vGiu;
float campana(vec2 p, out vec2 g){
  vec2 d = (p - uPeso.xy) / uForma.xy; float q = dot(d, d), e = uForma.z * .5;
  float f = exp(-pow(q + 1e-5, e)); g = -f * e * pow(q + 1e-5, e - 1.) * 2. * d / uForma.xy; return f;
}`;
function piega(mat, quota, spess, { molla = false, bordo = 0.5, trap = false } = {}) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uPeso = U.uPeso; s.uniforms.uForma = U.uForma; s.uniforms.uQuota = { value: quota }; s.uniforms.uSpess = { value: spess }; s.uniforms.uAperto = U.uAperto; s.uniforms.uBordo = { value: bordo };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + GLSL + 'uniform float uSpess; varying float vCuc;')
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        vec3 pp = position; vec2 gg; vec2 cc = pp.xz;
        #ifdef USE_INSTANCING
          cc = instanceMatrix[3].xz;
        #endif
        float ff = campana(cc, gg) * uPeso.z; gg *= uPeso.z;
        float hh = clamp((uQuota + pp.y) / uForma.w, 0., 1.2); float kk = pow(hh, 1.35);
        ${trap ? 'vCuc = clamp((pp.y - .3) / .2, 0., 1.);' : ''}
        ${molla ? '' : 'float sy = objectNormal.y / max(.35, 1. - ff * 1.35 * pow(hh, .35) / uForma.w); objectNormal = normalize(vec3(objectNormal.x + gg.x * kk * sy, sy, objectNormal.z + gg.y * kk * sy));'}`)
      .replace('#include <begin_vertex>', `vec3 transformed = position; transformed.y -= ff * kk; vAlto = clamp(position.y / uSpess, 0., 1.); vGiu = ff * kk;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAlto; varying float vGiu, vCuc; uniform float uAperto, uBordo;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float orlo = smoothstep(0., .22, min(vAlto, 1. - vAlto));
        diffuseColor.rgb *= mix(1., mix(uBordo, 1., orlo), 1. - uAperto * .75);
        ${trap ? 'diffuseColor.rgb *= mix(.62, 1., smoothstep(0., .5, vCuc));' : ''}
        diffuseColor.rgb *= 1. - .16 * clamp(vGiu, 0., 1.);`);
  };
  mat.customProgramCacheKey = () => 'piega' + molla + trap;
  return mat;
}
// l'ombra deve seguire la stessa deformazione
function ombra(mesh, quota) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = (s) => {
    s.uniforms.uPeso = U.uPeso; s.uniforms.uForma = U.uForma; s.uniforms.uQuota = { value: quota };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + GLSL).replace('#include <begin_vertex>', `vec3 transformed = position; vec2 gg, cc = position.xz;
      #ifdef USE_INSTANCING
        cc = instanceMatrix[3].xz;
      #endif
      transformed.y -= campana(cc, gg) * uPeso.z * pow(clamp((uQuota + position.y) / uForma.w, 0., 1.2), 1.35); vAlto = 0.; vGiu = 0.;`);
  };
  m.customProgramCacheKey = () => 'ombra'; mesh.customDepthMaterial = m; mesh.castShadow = mesh.receiveShadow = true;
}

/* ───────── geometrie ───────── */
// lastra con spigoli arrotondati; la base sta a y = 0. `gonfia(x, z)` alza la faccia superiore
export function lastra(w, h, d, r, nx, ny, nz, gonfia) {
  const g = new THREE.BoxGeometry(2, 2, 2, nx, ny, nz), p = g.attributes.position, nn = g.attributes.normal, uv = g.attributes.uv, V = new THREE.Vector3(), C = new THREE.Vector3();
  r = Math.min(r, h * 0.49);
  // le prime e ultime tre file stanno nella curva dello spigolo
  const spazio = (t, n, meta) => { const i = Math.round((t + 1) / 2 * n), k = Math.min(3, Math.floor(n / 2)), rr = r; if (i <= k) return -meta + rr * (1 - Math.cos(i / k * Math.PI / 2)); if (i >= n - k) return meta - rr * (1 - Math.cos((n - i) / k * Math.PI / 2)); return lerp(-meta + rr, meta - rr, (i - k) / (n - 2 * k)); };
  for (let i = 0; i < p.count; i++) {
    const nX = nn.getX(i), nY = nn.getY(i), nZ = nn.getZ(i);
    V.set(spazio(p.getX(i), nx, w / 2), spazio(p.getY(i), ny, h / 2), spazio(p.getZ(i), nz, d / 2));
    C.set(THREE.MathUtils.clamp(V.x, -w / 2 + r, w / 2 - r), THREE.MathUtils.clamp(V.y, -h / 2 + r, h / 2 - r), THREE.MathUtils.clamp(V.z, -d / 2 + r, d / 2 - r));
    const N = V.clone().sub(C); if (N.lengthSq() < 1e-9) N.set(nX, nY, nZ); N.normalize();
    V.copy(C).addScaledVector(N, r);
    // fuori dalla curva il punto resta sulla faccia
    if (Math.abs(nY) > 0.5) uv.setXY(i, V.x, -V.z); else if (Math.abs(nZ) > 0.5) uv.setXY(i, V.x * Math.sign(nZ), V.y); else uv.setXY(i, -V.z * Math.sign(nX), V.y);
    let y = V.y + h / 2; if (gonfia) y += gonfia(V.x, V.z) * THREE.MathUtils.smoothstep(V.y, -h / 2 + r, h / 2 - r * 0.5);
    p.setXYZ(i, V.x, y, V.z); nn.setXYZ(i, N.x, N.y, N.z);
  }
  if (gonfia) { // normali dalla forma, solo per la faccia superiore
    const e = 0.03; for (let i = 0; i < p.count; i++) { if (nn.getY(i) < 0.4) continue; const x = p.getX(i), z = p.getZ(i), a = (gonfia(x + e, z) - gonfia(x - e, z)) / (2 * e), b = (gonfia(x, z + e) - gonfia(x, z - e)) / (2 * e); V.set(nn.getX(i) - a, nn.getY(i), nn.getZ(i) - b).normalize(); nn.setXYZ(i, V.x, V.y, V.z); }
  }
  g.computeBoundingSphere(); g.boundingSphere.radius += 2; return g;
}
export function elica(raggio, h, giri, filo, seg, lati) {
  class E extends THREE.Curve { getPoint(t, o = new THREE.Vector3()) { const k = t < 0.09 ? 0 : t > 0.91 ? 1 : (t - 0.09) / 0.82, a = t * giri * Math.PI * 2, rr = raggio * (1 - 0.13 * Math.pow(Math.abs(k - 0.5) * 2, 3)); return o.set(Math.cos(a) * rr, filo + k * (h - filo * 2), Math.sin(a) * rr); } }
  return new THREE.TubeGeometry(new E(), seg, filo, lati, false);
}
// trapuntatura a rombi larghi: cuscini morbidi con la cucitura in fondo
const PASSO_T = 1.9, TRAP = (x, z) => { const a = Math.abs(Math.sin((x + z) / PASSO_T * Math.PI / 1.4142)), b = Math.abs(Math.sin((x - z) / PASSO_T * Math.PI / 1.4142)); return 0.25 * Math.pow(Math.min(a, 1), 0.5) * Math.pow(Math.min(b, 1), 0.5); };

/* ───────── strati ───────── */
export const TIPI = {
  molle: [['feltro', 0.14], ['molle', 1.42], ['feltro', 0.1], ['schiuma', 0.46]],
  lattice: [['latticeBase', 1.62], ['latticeSopra', 0.5]],
  memory: [['base', 0.72], ['aria', 0.74], ['memory', 0.66]],
};
export const ALTO = 2.12, TRAPUNTA = 0.3;

export function creaMateriali(piccolo) {
  const T = trame(piccolo);
  const M = (t, color, rough, o = {}, forza = 1) => new THREE.MeshPhysicalMaterial({ ...t, color, roughness: rough, normalScale: new THREE.Vector2(forza, forza), sheen: 0.25, sheenRoughness: 0.8, sheenColor: new THREE.Color('#fff3df'), ...o });
  return { T, M };
}

export function creaMaterasso({ piccolo = false } = {}) {
  const { T, M } = creaMateriali(piccolo), gruppo = new THREE.Group(), tipi = {}; let sacchi = null;
  const nx = piccolo ? 56 : 90, nz = piccolo ? 60 : 96, W = L - 0.3, Z = P - 0.3;
  const aggiungi = (g, geo, mats, quota) => { const m = new THREE.Mesh(geo, mats); ombra(m, quota); g.add(m); return m; };
  for (const [nome, strati] of Object.entries(TIPI)) {
    const gt = new THREE.Group(); let q = 0; const el = [];
    strati.forEach(([che, h]) => {
      const g = new THREE.Group(); g.position.y = q;
      const due = (sopra, taglio, o) => { const a = piega(sopra, q, h, { bordo: 1 }), b = piega(taglio, q, h, o); return [b, b, a, a, b, b]; };
      if (che === 'feltro') aggiungi(g, lastra(W - 0.05, h, Z - 0.05, 0.04, nx, 7, nz), due(M(T.feltro, '#8d857b', 1), M(T.feltro, '#7a7268', 1), { bordo: 0.75 }), q);
      if (che === 'schiuma') aggiungi(g, lastra(W, h, Z, 0.07, nx, 8, nz), due(M(T.schiuma, '#efe4cd', 0.95), M(T.schiuma, '#f0e3c8', 0.95), {}), q);
      if (che === 'memory') aggiungi(g, lastra(W, h, Z, 0.09, nx, 9, nz), due(M(T.memory, '#f3e7c9', 0.86), M(T.memory, '#f2e2ba', 0.9), {}), q);
      if (che === 'base') aggiungi(g, lastra(W, h, Z, 0.06, nx, 9, nz), due(M(T.base, '#a59a8b', 1), M(T.base, '#9b9081', 1), {}), q);
      if (che === 'aria') { // schiuma sagomata a onde: canali d'aria sotto il memory
        const onda = (x) => -0.13 + 0.13 * Math.cos(x * Math.PI * 2 / 0.95);
        aggiungi(g, lastra(W, h, Z, 0.05, piccolo ? 130 : 220, 8, 24, (x) => onda(x)), due(M(T.schiuma, '#e0d2b8', 0.95), M(T.schiuma, '#ddcdb0', 0.95), { bordo: 0.6 }), q);
      }
      if (che === 'latticeBase') aggiungi(g, lastra(W, h, Z, 0.09, nx, 12, nz), due(M(T.latticeSopra, '#f7f1e3', 0.62, { clearcoat: 0.12, clearcoatRoughness: 0.6 }), M(T.latticeTaglio, '#f6eedd', 0.7), { bordo: 0.62 }), q);
      if (che === 'latticeSopra') aggiungi(g, lastra(W, h, Z, 0.09, nx, 8, nz), due(M(T.latticeSottile, '#fbf6ea', 0.6, { clearcoat: 0.12, clearcoatRoughness: 0.6 }), M(T.memory, '#f9f2e2', 0.7), {}), q);
      if (che === 'molle') {
        const passo = piccolo ? 0.88 : 0.72, c = Math.floor((W - 0.1) / passo), f = Math.floor((Z - 0.1) / passo), r = passo * 0.485;
        // il sacchetto: chiuso sopra e sotto, pieno al centro
        const pr = []; const n = piccolo ? 7 : 8; pr.push(new THREE.Vector2(0.001, 0.05));
        for (let i = 0; i <= n; i++) { const t = i / n; pr.push(new THREE.Vector2(r * (0.8 + 0.2 * Math.pow(Math.sin(Math.PI * (0.06 + t * 0.88)), 0.5)), 0.02 + t * (h - 0.04))); }
        pr.push(new THREE.Vector2(r * 0.4, h - 0.015), new THREE.Vector2(0.001, h - 0.05));
        const sac = new THREE.LatheGeometry(pr, piccolo ? 11 : 14), uvs = sac.attributes.uv; for (let i = 0; i < uvs.count; i++) uvs.setXY(i, uvs.getX(i) * 2, sac.attributes.position.getY(i));
        const tnt = piega(M(T.tnt, '#f4efe6', 0.9), q, h, { molla: true, bordo: 0.62 }); tnt.side = THREE.DoubleSide;
        const im = new THREE.InstancedMesh(sac, tnt, c * (f - 1)), mm = new THREE.Matrix4(); let k = 0; const rr = casuale(5);
        const pos = (i, j) => [(i - (c - 1) / 2) * passo, (j - (f - 1) / 2) * passo];
        for (let j = f - 2; j >= 0; j--) for (let i = 0; i < c; i++) { const [x, z] = pos(i, j); mm.makeRotationY(rr() * 6.28); mm.setPosition(x, 0, z); im.setMatrixAt(k++, mm); }
        im.frustumCulled = false; ombra(im, q); g.add(im); sacchi = { im, tutte: c * (f - 1), davanti: c * 6 };  // di fronte bastano le prime file
        // la prima fila è senza sacchetto: si vede la molla d'acciaio
        const acc = piega(new THREE.MeshStandardMaterial({ color: '#cfcac2', metalness: 0.92, roughness: 0.26, envMapIntensity: 1.5 }), q, h, { molla: true, bordo: 0.8 });
        const mo = new THREE.InstancedMesh(elica(r * 0.93, h - 0.06, 5.5, piccolo ? 0.036 : 0.032, piccolo ? 110 : 190, piccolo ? 5 : 7), acc, c);
        for (let i = 0; i < c; i++) { const [x, z] = pos(i, f - 1); mm.makeRotationY(1.1); mm.setPosition(x, 0.03, z); mo.setMatrixAt(i, mm); }
        mo.frustumCulled = false; ombra(mo, q); g.add(mo);
      }
      gt.add(g); el.push({ g, q, h, che }); q += h;
    });
    gt.visible = false; gruppo.add(gt); tipi[nome] = { g: gt, el };
  }
  /* fodera: metà superiore trapuntata e metà inferiore, unite dalla cerniera */
  const su = new THREE.Group(), giu = new THREE.Group(), rs = 0.3;
  const rettangolo = (w, d, r, n) => { const pt = []; for (const [cx, cz, a0] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) for (let i = 0; i <= n; i++) { const a = (a0 + i / n * 90) * RAD; pt.push(new THREE.Vector3(cx * (w / 2 - r) + Math.cos(a) * r, 0, cz * (d / 2 - r) + Math.sin(a) * r)); } return pt; };
  const parete = (w, d, r, h, ny, quota, mat) => { // fascia laterale con gli angoli tondi
    const base = rettangolo(w, d, r, 10), giro = [...base, base[0]], lati = []; let lung = 0;
    giro.forEach((p, i) => { if (i) { const q = giro[i - 1], dd = p.distanceTo(q), n = Math.max(1, Math.round(dd / 0.35)); for (let k = 1; k <= n; k++) { const v = q.clone().lerp(p, k / n); lati.push([v, lung + dd * k / n]); } lung += dd; } else lati.push([p.clone(), 0]); });
    const pos = [], uv = [], idx = [], nor = [], m = lati.length;
    lati.forEach(([v, s], i) => { const a = lati[(i + 1) % m][0], b = lati[(i - 1 + m) % m][0], t = a.clone().sub(b); if (t.lengthSq() < 1e-6) t.copy(lati[1][0]).sub(lati[m - 2][0]); const N = new THREE.Vector3(t.z, 0, -t.x).normalize(); if (N.dot(v) < 0) N.negate(); for (let j = 0; j <= ny; j++) { const t2 = j / ny, pancia = 0.07 * Math.sin(Math.PI * t2); pos.push(v.x + N.x * pancia, t2 * h, v.z + N.z * pancia); nor.push(N.x, 0, N.z); uv.push(-s, t2 * h); } });
    for (let i = 0; i < m - 1; i++) for (let j = 0; j < ny; j++) { const a = i * (ny + 1) + j, b = a + ny + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere(); g.boundingSphere.radius += 2;
    mat.side = THREE.DoubleSide; const me = new THREE.Mesh(g, mat); ombra(me, quota); return me;
  };
  const cordone = (w, d, r, y, filo, col, quota) => { const c = new THREE.CatmullRomCurve3(rettangolo(w, d, r, 8), true, 'centripetal'), m = new THREE.Mesh(new THREE.TubeGeometry(c, piccolo ? 260 : 420, filo, 7, true), piega(new THREE.MeshStandardMaterial({ color: col, roughness: 0.75 }), quota + y, 1, { bordo: 1 })); m.position.y = y; ombra(m, quota + y); return m; };
  const QS = 1.02, quotaTrap = ALTO - 0.02;                               // la cerniera sta poco sotto la metà
  const top = lastra(L, TRAPUNTA, P, 0.13, piccolo ? 110 : 190, 7, piccolo ? 120 : 210, TRAP), mt = piega(M(T.maglia, '#e6ddcf', 0.95, { sheen: 0.35 }, 0.6), quotaTrap, TRAPUNTA, { bordo: 0.95, trap: true }), ms = piega(M(T.maglia, '#e2d8c9', 0.95, { sheen: 0.35 }, 0.6), quotaTrap, TRAPUNTA, { bordo: 0.8 });
  const trap = new THREE.Mesh(top, [ms, ms, mt, mt, ms, ms]); trap.position.y = quotaTrap; ombra(trap, quotaTrap);
  const mf = piega(M(T.fascia, '#6d6864', 0.95, { sheen: 0.4 }, 0.9), QS, ALTO - QS, { bordo: 0.72 });
  const muro = parete(L + 0.02, P + 0.02, rs, ALTO - QS + 0.1, 8, QS, mf); muro.position.y = QS;
  su.add(trap, muro, cordone(L + 0.1, P + 0.1, rs, ALTO + 0.07, 0.075, '#c58a43', 0), cordone(L + 0.05, P + 0.05, rs, QS + 0.03, 0.028, '#3a332d', 0));
  const mf2 = piega(M(T.fascia, '#5a5551', 0.95, { sheen: 0.4 }, 0.9), 0, QS, { bordo: 0.72 });
  const muro2 = parete(L + 0.02, P + 0.02, rs, QS, 8, 0, mf2), fondo = new THREE.Mesh(lastra(L, 0.1, P, 0.04, 8, 7, 8), M(T.fascia, '#4d4844', 1)); fondo.position.y = -0.1; fondo.receiveShadow = true;
  giu.add(muro2, fondo, cordone(L + 0.08, P + 0.08, rs, -0.02, 0.06, '#4a423a', 0));
  // etichetta tessuta sulla fascia frontale
  const [ce, xe] = tela(512); ce.height = 200; xe.fillStyle = '#26211d'; xe.fillRect(0, 0, 512, 200); xe.fillStyle = '#efe6d8'; xe.font = '500 82px "Wix Madefor Display", sans-serif'; xe.textAlign = 'center'; xe.textBaseline = 'middle'; xe.fillText('sonnolento', 256, 96);
  const te = new THREE.CanvasTexture(ce); te.colorSpace = THREE.SRGBColorSpace; te.anisotropy = 8;
  const eti = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.66), new THREE.MeshStandardMaterial({ map: te, roughness: 0.8 })); eti.position.set(-5.6, QS + 0.55, P / 2 + 0.1); su.add(eti);
  gruppo.add(su, giu);
  return { gruppo, tipi, su, giu, quotaTrap, sacchi, T, M };
}

/* ───────── luce ───────── */
export function ambiente(renderer) {
  const s = new THREE.Scene(), p = (x, y, z, w, h, col, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(30, 24, 16), new THREE.MeshBasicMaterial({ color: '#6b6157', side: THREE.BackSide })));
  p(-12, 10, 8, 14, 9, '#fff4e4', 5); p(14, 7, 2, 5, 14, '#ffd59b', 5); p(0, 16, -4, 20, 8, '#ffffff', 2.6); p(3, 2, 16, 10, 3, '#fff1dd', 1.6);
  const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, 0.03).texture; g.dispose(); return t;
}
export function luci(scena, { ombre = 2048 } = {}) {
  const chiave = new THREE.DirectionalLight('#fff0dc', 2.2); chiave.position.set(-15, 22, 15); chiave.castShadow = true;
  Object.assign(chiave.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 5, far: 65 }); chiave.shadow.mapSize.set(ombre, ombre); chiave.shadow.bias = -0.0006; chiave.shadow.normalBias = 0.03; chiave.shadow.radius = 5;
  const calda = new THREE.DirectionalLight('#ffb765', 0.9); calda.position.set(20, 6, -8);
  scena.add(chiave, calda, new THREE.HemisphereLight('#fff6ea', '#8a7a68', 0.55)); const fronte = new THREE.DirectionalLight('#fff3e2', 0); fronte.position.set(-6, 7, 30); scena.add(fronte); return { chiave, calda, fronte };
}
