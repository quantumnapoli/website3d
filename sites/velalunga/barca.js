// Sloop di 13,4 m visto dal pozzetto. Unita' in metri, y=0 linea di galleggiamento, prua verso -Z, dritta +X.
import * as THREE from 'three';

const { sin, cos, pow, PI, abs, min, max, sqrt } = Math;
const PRUA = -6.7, POPPA = 6.7;
const liscio = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const semi = (z) => { const t = min(1, max(0, (z + 6.7) / 13.4)); return 2.1 * pow(sin(min(t / 0.6, 1) * PI / 2), 0.8) * (1 - 0.07 * liscio(0.6, 1, t)); };
const cavallino = (z) => 1.28 + 0.2 * pow((6.7 - z) / 13.4, 2);            // bordo libero
const ponteY = (x, z) => cavallino(z) - 0.035 + 0.05 * (1 - pow(x / max(0.3, semi(z)), 2));

// superficie da una griglia di punti f(i,j)
function superficie(ni, nj, f, uv, dentro) {
  const pos = [], u = [], idx = [];
  for (let i = 0; i <= ni; i++) for (let j = 0; j <= nj; j++) { const p = f(i / ni, j / nj); pos.push(...p); u.push(...(uv ? uv(p, i / ni, j / nj) : [i / ni, j / nj])); }
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const a = i * (nj + 1) + j, b = a + 1, d = a + nj + 1, e = d + 1; if (dentro) idx.push(a, d, b, b, d, e); else idx.push(a, b, d, b, e, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

function teak() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const x = c.getContext('2d');
  for (let i = 0; i < 8; i++) {
    const L = 28 + ((i * 37) % 7); x.fillStyle = `hsl(${30 + (i * 13) % 5} ${28 + (i * 7) % 6}% ${60 + (i * 29) % 7}%)`; x.fillRect(i * 64, 0, 64, 1024);
    for (let k = 0; k < 90; k++) { x.strokeStyle = `hsla(${26 + k % 8} 35% ${L + 12}% / ${0.05 + (k % 5) * 0.022})`; x.lineWidth = 0.6 + (k % 3) * 0.5; const px = i * 64 + ((k * 53) % 64); x.beginPath(); x.moveTo(px, 0); x.bezierCurveTo(px + 3, 300, px - 3, 700, px, 1024); x.stroke(); }
    x.fillStyle = '#22211f'; x.fillRect(i * 64 - 2.5, 0, 5, 1024); x.fillRect(i * 64, (i * 397) % 1024, 64, 4);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function tela() {   // cuciture dei ferzi: linee sottili, un filo piu' scure
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const x = c.getContext('2d');
  x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, 1024, 1024);
  for (let i = 1; i < 15; i++) { const y = i * 70; x.strokeStyle = 'rgba(120,130,135,.34)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(0, y); x.quadraticCurveTo(512, y - 34, 1024, y + 16); x.stroke(); x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, y + 4); x.quadraticCurveTo(512, y - 30, 1024, y + 20); x.stroke(); }
  for (let i = 0; i < 5000; i++) { x.fillStyle = `rgba(90,105,115,${0.01 + Math.random() * 0.02})`; x.fillRect(Math.random() * 1024, Math.random() * 1024, 10 + Math.random() * 60, 1); }
  const g = x.createLinearGradient(980, 0, 1024, 0); g.addColorStop(0, 'rgba(110,120,128,0)'); g.addColorStop(0.2, 'rgba(110,120,128,.35)'); g.addColorStop(1, 'rgba(180,186,190,.25)'); x.fillStyle = g; x.fillRect(980, 0, 44, 1024);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Vector3(0, 1, 0);
export function tendi(m, ax, ay, az, bx, by, bz) {
  _a.set(ax, ay, az); _b.set(bx, by, bz); m.position.copy(_a).add(_b).multiplyScalar(0.5);
  _b.sub(_a); const l = _b.length(); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(_q, _b.divideScalar(l)); return m;
}

export function creaBarca({ sole, leggero }) {
  const B = new THREE.Group(), std = (o) => new THREE.MeshStandardMaterial(o);
  const M = {
    gel: std({ color: '#f4f6f5', roughness: 0.32, side: THREE.DoubleSide }), anti: std({ color: '#e9edec', roughness: 0.75, side: THREE.DoubleSide }),
    teak: std({ map: teak(), roughness: 0.78, side: THREE.DoubleSide }), acc: std({ color: '#dfe4e6', metalness: 1, roughness: 0.17 }), allu: std({ color: '#cfd5d8', metalness: 0.75, roughness: 0.38 }),
    nero: std({ color: '#11181c', roughness: 0.28 }), vetro: std({ color: '#0b1a20', roughness: 0.06, metalness: 0.3 }), cima: std({ color: '#e8e6dc', roughness: 0.9 }), cimaA: std({ color: '#f2591f', roughness: 0.85 }),
    cuoio: std({ color: '#2a2320', roughness: 0.72 }), filo: std({ color: '#b9c0c4', metalness: 0.9, roughness: 0.35 }), cusc: std({ color: '#e4e7e4', roughness: 0.95 }),
  };
  const cs = document.createElement('canvas'); cs.width = 512; cs.height = 268; const ts = new THREE.CanvasTexture(cs); ts.colorSpace = THREE.SRGBColorSpace; ts.anisotropy = 8;
  const schermo = new THREE.MeshBasicMaterial({ map: ts, color: '#cfd8da' });
  const add = (g, m, o = {}) => { const k = new THREE.Mesh(g, m); k.castShadow = !!o.ombra; k.receiveShadow = o.riceve !== false; (o.a || B).add(k); return k; };
  const unita = {}; const tubo = (m, r, a, b, o) => { const k = add((unita[r] ||= new THREE.CylinderGeometry(r, r, 1, r > 0.03 ? 20 : 8)), m, { riceve: false, ...o }); return tendi(k, ...a, ...b); };
  const curva = (m, r, punti, o = {}) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punti.map((p) => new THREE.Vector3(...p)), !!o.chiusa, 'catmullrom', o.t ?? 0.5), o.n || 60, r, 8, !!o.chiusa), m, o);

  // scafo
  for (const s of [-1, 1]) add(superficie(64, 14, (i, j) => { const z = PRUA + i * 13.4, h = semi(z), y0 = cavallino(z); const y = y0 - j * (y0 + 0.55), k = pow(max(0, 1 - pow(j * 0.93, 3.2)), 0.55); return [s * h * k * (1 - 0.05 * j), y, z]; }, null, s < 0), M.gel, { ombra: true });
  add(superficie(1, 20, (i, j) => { const x = (j * 2 - 1) * semi(POPPA); return i ? [x * 0.8, -0.4, POPPA - 0.1] : [x, cavallino(POPPA) - (abs(x) < 1.25 ? 0.62 : 0), POPPA]; }), M.gel);
  for (const s of [-1, 1]) curva(M.gel, 0.032, Array.from({ length: 26 }, (_, i) => { const z = PRUA + 0.05 + (i / 25) * 13.3; return [s * semi(z) * 0.985, cavallino(z) + 0.02, z]; }), { n: 110 });
  // coperta in teak, con il pozzetto aperto
  const uvT = (p) => [p[0] / 0.56, p[2] / 1.12];
  add(superficie(52, 16, (i, j) => { const z = PRUA + 0.05 + i * 8.36, x = (j * 2 - 1) * semi(z) * 0.965; return [x, ponteY(x, z), z]; }, uvT), M.teak, { ombra: true });
  for (const s of [-1, 1]) add(superficie(30, 4, (i, j) => { const z = 1.7 + i * 4.95, a = 1.58, b = semi(z) * 0.965, x = s * (a + (b - a) * j); return [x, ponteY(x, z), z]; }, uvT, s < 0), M.teak);
  // pozzetto: profilo estruso
  const estr = (pr, z1, z2, m, uv) => { for (const s of [-1, 1]) add(superficie(12, pr.length - 1, (i, j) => { const p = pr[Math.round(j * (pr.length - 1))]; return [s * p[0], p[1], z1 + (z2 - z1) * i]; }, uv, s > 0), m); };
  add(superficie(1, 1, (i, j) => [(j * 2 - 1) * 1.3, 0.72, 1.7 + i * 5.0], uvT), M.teak);
  estr([[0.66, 0.72], [0.66, 1.07], [0.665, 1.115], [0.69, 1.135]], 1.7, 3.75, M.gel);
  estr([[0.69, 1.135], [1.26, 1.13]], 1.7, 3.75, M.teak, uvT);
  add(superficie(1, 1, (i, j) => [-1.28 + 2.56 * j, 0.72 + i * 0.413, 3.75]), M.gel).visible = false;
  for (const s of [-1, 1]) add(superficie(1, 1, (i, j) => [s * (0.66 + 0.6 * j), 0.72 + i * 0.413, 3.75], null, s > 0), M.gel);
  const cr = []; for (let k = 0; k <= 10; k++) { const a = PI - (k / 10) * PI; cr.push([1.47 + 0.085 * cos(a), 1.56 + 0.085 * sin(a)]); }
  estr([[1.26, 0.72], [1.26, 1.13], [1.34, 1.42], ...cr, [1.575, 1.4], [1.6, 1.31]], 1.7, 6.68, M.gel);
  // cuscini sulle panche
  for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(0.5, 0.07, 1.86, 6, 2, 6); const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, 0.035 + 0.03 * (1 - pow(abs(p.getX(i)) / 0.25, 4)) * (1 - pow(abs(p.getZ(i)) / 0.93, 8))); g.computeVertexNormals(); g.translate(s * 0.96, 1.165, 2.74); add(g, M.cusc); }
  // tuga
  const W = (z) => 0.42 + 0.98 * pow(liscio(-4.4, 0.2, z), 0.8), H = (z) => 0.47 * liscio(-4.45, -2.4, z) + 0.05 * liscio(-2, 1.7, z);
  const sez = (z, a, r = 0) => { const n = 0.42, ca = cos(a), sa = max(0, sin(a)); const x = (W(z) + r) * Math.sign(ca) * pow(abs(ca), n); return [x, ponteY(0, z) - 0.06 + (H(z) + 0.06 + r) * pow(sa, n), z]; };
  add(superficie(46, 40, (i, j) => sez(-4.4 + i * 6.1, j * PI), null, true), M.gel, { ombra: true });
  add(superficie(20, 1, (i, j) => { const p = sez(1.7, i * PI); return j ? p : [p[0], 0.72, 1.7]; }), M.gel);
  for (const s of [-1, 1]) add(superficie(30, 5, (i, j) => { const z = -2.7 + i * 3.7, k = sin(PI * i); const m = 0.2 + 0.16 * pow(k, 0.35) * (j - 0.5); const a = m; const p = sez(z, s > 0 ? a * 0.55 : PI - a * 0.55, 0.006); return p; }, null, s < 0), M.vetro);
  // tambuccio e ingresso
  const box = (w, h, d, x, y, z, m, o) => { const k = add(new THREE.BoxGeometry(w, h, d), m, o); k.position.set(x, y, z); return k; };
  box(0.72, 0.9, 0.03, 0, 1.34, 1.72, M.vetro); box(0.84, 0.045, 1.25, 0, 1.9, 1.12, M.vetro, { ombra: true });
  for (const s of [-1, 1]) { box(0.05, 0.075, 2.1, s * 0.46, 1.885, 0.78, M.gel, { ombra: true }); curva(M.acc, 0.013, [[s * 0.95, 1.8, -1.6], [s * 0.97, 1.9, -1.52], [s * 1.06, 1.92, -0.2], [s * 1.08, 1.92, 1.1], [s * 1.08, 1.82, 1.2]], { t: 0.2 }); }
  box(0.62, 0.05, 0.62, 0, 1.72, -2.35, M.vetro);
  // winch
  const pw = [[0, 0], [0.105, 0], [0.105, 0.02], [0.08, 0.035], [0.066, 0.09], [0.07, 0.12], [0.088, 0.135], [0.088, 0.16], [0.05, 0.168], [0, 0.168]].map((p) => new THREE.Vector2(...p));
  const gw = new THREE.LatheGeometry(pw, 28), winch = [];
  for (const s of [-1, 1]) for (const [x, y, z, k] of [[1.47, 1.635, 4.05, 1.15], [1.47, 1.635, 2.75, 1], [0.78, 1.83, 1.25, 0.9]]) { const w = add(gw, M.acc, { ombra: true }); w.position.set(s * x, y, z); w.scale.setScalar(k); winch.push(w); }
  // candelieri, draglie, pulpito
  const cand = [-4.7, -2.7, -0.6, 1.5, 3.6, 5.5];
  for (const s of [-1, 1]) {
    const P = cand.map((z) => [s * semi(z) * 0.965, cavallino(z), z]);
    P.forEach((p) => tubo(M.acc, 0.0125, p, [p[0] * 1.01, p[1] + 0.62, p[2]], { ombra: true }));
    const alto = [[s * 0.52, 2.12, -5.95], ...P.map((p) => [p[0] * 1.01, p[1] + 0.61, p[2]]), [s * 1.95, 2.0, 6.5]];
    for (let i = 0; i < alto.length - 1; i++) { tubo(M.filo, 0.0045, alto[i], alto[i + 1]); const g = (p) => [p[0], p[1] - 0.29, p[2]]; tubo(M.filo, 0.0045, g(alto[i]), g(alto[i + 1])); }
    curva(M.acc, 0.0135, [[s * 1.96, 1.3, 5.7], [s * 1.98, 1.95, 5.72], [s * 1.97, 1.99, 6.2], [s * 1.7, 1.99, 6.62], [s * 1.2, 1.98, 6.66], [s * 1.18, 1.3, 6.66]], { t: 0.25 });
  }
  curva(M.acc, 0.0135, [[-0.62, 1.5, -5.5], [-0.56, 2.12, -5.75], [-0.3, 2.16, -6.5], [0, 2.16, -6.72], [0.3, 2.16, -6.5], [0.56, 2.12, -5.75], [0.62, 1.5, -5.5]], { t: 0.3 });
  // albero, crocette, sartie
  const Z0 = -1.15, TESTA = 18.4, FIOCCO = 16.4, sm = new THREE.CylinderGeometry(0.085, 0.105, TESTA - 1.75, 24); sm.scale(0.72, 1, 1.12);
  add(sm, M.allu, { ombra: true }).position.set(0, (TESTA + 1.75) / 2, Z0);
  const croce = [[6.6, 1.35], [11.6, 1.05]];
  for (const s of [-1, 1]) {
    const c0 = [s * semi(-0.75) * 0.9, cavallino(-0.75), -0.75]; let prev = c0;
    for (const [y, l] of croce) { const pu = [s * l, y + 0.1, Z0 + 0.42]; tubo(M.allu, 0.034, [0, y, Z0], pu, { ombra: true }); tubo(M.filo, 0.0065, prev, pu); tubo(M.filo, 0.0055, prev === c0 ? [c0[0], c0[1], c0[2] + 0.12] : prev, [0, y - 0.05, Z0]); prev = pu; }
    tubo(M.filo, 0.0065, prev, [0, FIOCCO, Z0]); tubo(M.filo, 0.006, [s * 1.75, 1.35, 6.5], [0, TESTA, Z0 + 0.1]);
    box(0.03, 0.2, 0.05, c0[0], c0[1] + 0.12, c0[2], M.acc);
  }
  tubo(M.filo, 0.012, [0, 1.62, -6.45], [0, FIOCCO, Z0]);
  const tamb = add(new THREE.CylinderGeometry(0.085, 0.085, 0.13, 20), M.nero); tamb.position.set(0, 1.62, -6.42);
  // boma
  const boma = new THREE.Group(); boma.position.set(0, 2.98, Z0 + 0.1); B.add(boma); const LB = 4.95;
  { const g = new THREE.CylinderGeometry(0.07, 0.07, LB, 24); g.rotateX(PI / 2); g.scale(0.72, 1.2, 1); g.translate(0, 0, LB / 2 + 0.1); add(g, M.allu, { a: boma, ombra: true }); const t = new THREE.SphereGeometry(0.07, 20, 10); t.scale(0.72, 1.2, 0.35); t.translate(0, 0, LB + 0.1); add(t, M.allu, { a: boma }); }
  const scotta = [0, 1, 2].map(() => tubo(M.cimaA, 0.008, [0, 0, 0], [0, 1, 0])), vang = tubo(M.allu, 0.022, [0, 0, 0], [0, 1, 0]);
  const scF = [tubo(M.cima, 0.0075, [0, 0, 0], [0, 1, 0]), tubo(M.cima, 0.0075, [0, 0, 0], [0, 1, 0]), tubo(M.cima, 0.0075, [0, 0, 0], [0, 1, 0]), tubo(M.cima, 0.0075, [0, 0, 0], [0, 1, 0])];

  // giri di scotta sui winch e cime in mano al pozzetto
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const q = add(new THREE.TorusGeometry(0.083, 0.0085, 8, 40), k % 2 ? M.cima : M.cima); q.rotation.x = PI / 2; q.position.set(s * 1.47, 1.685 + k * 0.0165, 2.75); }
  for (let k = 0; k < 5; k++) { box(0.035, 0.05, 0.16, 0.56 + k * 0.05, 1.93, 0.95, k === 1 ? M.cimaA : M.nero); tubo(k === 1 ? M.cimaA : M.cima, 0.006, [0.56 + k * 0.05, 1.9, 0.9], [0.2 + k * 0.05, 1.86, -1.05]); }
  // colonnina e ruota
  add(new THREE.LatheGeometry([[0.17, 0.72], [0.15, 0.76], [0.105, 0.95], [0.095, 1.3], [0.11, 1.5], [0.13, 1.58]].map((p) => new THREE.Vector2(...p)), 32), M.gel, { ombra: true }).position.set(0, 0, 4.18);
  { const k = box(0.52, 0.3, 0.09, 0, 1.76, 4.12, M.gel, { ombra: true }); k.rotation.x = -0.45; const v = box(0.44, 0.23, 0.02, 0, 1.775, 4.165, [M.vetro, M.vetro, M.vetro, M.vetro, schermo, M.vetro]); v.rotation.x = -0.45; }
  curva(M.acc, 0.017, [[-0.3, 1.3, 4.1], [-0.33, 1.85, 4.05], [-0.25, 2.02, 4.03], [0.25, 2.02, 4.03], [0.33, 1.85, 4.05], [0.3, 1.3, 4.1]], { t: 0.3 });
  const timone = new THREE.Group(); timone.position.set(0, 1.63, 4.46); timone.rotation.x = -0.16; B.add(timone);
  const ruota = new THREE.Group(); timone.add(ruota); const RR = 0.56;
  add(new THREE.TorusGeometry(RR, 0.0165, 16, 120), M.acc, { a: ruota, ombra: true }); add(new THREE.TorusGeometry(RR, 0.0215, 16, 120), M.cuoio, { a: ruota, ombra: true });
  for (let i = 0; i < 5; i++) { const a = PI / 2 + (i * 2 * PI) / 5; tubo(M.acc, 0.0095, [cos(a) * 0.04, sin(a) * 0.04, -0.03], [cos(a) * RR, sin(a) * RR, 0], { a: ruota, ombra: true }); }
  { const g = new THREE.CylinderGeometry(0.052, 0.062, 0.07, 28); g.rotateX(PI / 2); add(g, M.acc, { a: ruota }); }
  // nodo arancio sulla razza di centro: dice quando il timone e' dritto
  const nodo = new THREE.Group(); nodo.position.set(0, RR, 0); ruota.add(nodo);
  for (let k = 0; k < 3; k++) { const pts = []; for (let i = 0; i < 40; i++) { const t = (i / 40) * PI * 2, a = 3 * t + (k * 2 * PI) / 3, r = 0.028; pts.push([0.032 * sin(4 * t + k * 2.1), r * cos(a), r * sin(a)]); } curva(M.cimaA, 0.0085, pts, { chiusa: true, n: 90, a: nodo }); }

  // vele: griglie deformate a ogni fotogramma
  const NU = leggero ? 12 : 16, NV = leggero ? 16 : 22;
  const mt = std({ map: tela(), roughness: 0.85, side: THREE.DoubleSide }); mt.shadowSide = THREE.DoubleSide;
  mt.onBeforeCompile = (s) => {
    s.uniforms.uSoleV = { value: new THREE.Vector3() }; mt.userData.u = s.uniforms;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSoleV;')
      .replace('#include <opaque_fragment>', `float ctr = max(0., -dot(normal, uSoleV)); outgoingLight += diffuseColor.rgb * vec3(1.0, .955, .86) * ctr * .5; outgoingLight += diffuseColor.rgb * vec3(.10,.15,.17);\n#include <opaque_fragment>`);
  };
  const vela = () => { const g = superficie(NU, NV, (i, j) => [i, j, 0]); g.attributes.position.setUsage(THREE.DynamicDrawUsage); g.attributes.normal.setUsage(THREE.DynamicDrawUsage); const m = add(g, mt, { ombra: true, riceve: false }); m.frustumCulled = false; return { g, p: g.attributes.position.array, m }; };
  const randa = vela(), fiocco = vela();
  const PIEDE_Y = 3.1, SCRY = { x: 0, y: 0, z: 0 };
  // lato = da che parte cade la vela (+1 dritta), ang = apertura, pieno 0..1, sb = quanto sbatte 0..1
  function gonfia(V, tipo, ang, lato, pieno, sb, t) {
    let n = 0; const p = V.p;
    for (let i = 0; i <= NU; i++) { const u = i / NU;
      for (let j = 0; j <= NV; j++) { const v = j / NV; let mx, my, mz, c, tw;
        if (tipo) { my = 1.78 + v * 13.9; const s = v * 0.985; mz = -6.4 + s * (Z0 + 6.4 - 0.05); mx = lato * 0.16 * sin(PI * v) * pieno; c = 5.15 * (1 - v) * (1 - 0.05 * sin(PI * v)) + 0.03; tw = 0.22; }
        else { my = PIEDE_Y + v * 14.7; mz = Z0 + 0.13; mx = 0; c = 4.72 * (1 - v) + 0.75 * sin(PI * pow(v, 0.86)) + 0.16; tw = 0.17; }
        const a = lato * (ang + tw * v * (0.4 + 0.6 * pieno)) + sb * (0.16 * sin(t * 5.3 + v * 2.2 + (tipo ? 1 : 0)) + 0.07 * sin(t * 9.1 + v * 5)) * u * (tipo ? 1.35 : v);
        const sa = sin(a), ca = cos(a);
        const forma = sin(PI * pow(u, 0.72)) * (1 - 0.35 * u), piede = tipo ? min(1, 0.55 + v * 2) : min(1, 0.25 + v * 5);
        let f = lato * c * forma * piede * (tipo ? 0.155 : 0.125) * pieno;
        const sbt = sb * c * u * (tipo ? 1 : piede);
        f += sbt * (0.075 * sin(u * 8.5 - t * 15 + v * 4.5) + 0.04 * sin(u * 15 - t * 24 + v * 9) + 0.02 * sin(v * 26 + t * 19 + u * 5));
        f += (1 - sb) * pieno * 0.004 * c * sin(u * 22 - t * 20) * max(0, u - 0.8) * 5;     // la balumina vibra appena
        // corda nel piano (x, z): (sin a, cos a); normale sottovento
        p[n++] = mx + sa * u * c + ca * f; p[n++] = my + (tipo ? 0.28 * u * (1 - v) : 0) - (tipo ? 0 : 0.1 * u * (1 - v)) * 0; p[n++] = mz + ca * u * c - sa * f;
      } }
    V.g.attributes.position.needsUpdate = true; V.g.computeVertexNormals();
    const k = NU * (NV + 1) * 3; SCRY.x = p[k]; SCRY.y = p[k + 1]; SCRY.z = p[k + 2]; return SCRY;
  }
  function vele(s, t) {
    boma.rotation.set(-0.035, s.boma, 0);
    const bx = sin(s.boma), bz = cos(s.boma);
    gonfia(randa, 0, abs(s.boma), s.boma >= 0 ? 1 : -1, s.pienoR, s.sbR, t);
    const e = [bx * 3.0, 3.0, Z0 + 0.1 + bz * 3.0];
    tendi(scotta[0], e[0], e[1], e[2], 0.02, 1.95, 1.55); tendi(scotta[1], e[0] + 0.05 * bz, e[1], e[2], -0.14, 1.95, 1.5); tendi(scotta[2], e[0], e[1], e[2] - 0.08, 0.16, 1.95, 1.5);
    tendi(vang, bx * 1.35, 2.93, Z0 + 0.1 + bz * 1.35, 0, 2.0, Z0 + 0.16);
    const q = gonfia(fiocco, 1, abs(s.fiocco), s.fiocco >= 0 ? 1 : -1, s.pienoF, s.sbF, t), l = s.fiocco >= 0 ? 1 : -1;
    const car = [l * 1.42, 1.5, 1.2];
    tendi(scF[0], q.x, q.y, q.z, ...car); tendi(scF[1], ...car, l * 1.47, 1.72, 2.75);
    tendi(scF[2], q.x, q.y, q.z, -l * 0.6, 1.95 + 0.2, -2.0); tendi(scF[3], -l * 0.6, 2.15, -2.0, -l * 1.47, 1.72, 2.75);
  }
  return { gruppo: B, ruota, timone, vele, schermo: { c: cs, t: ts }, materiali: M, telaMat: mt, RR };
}
