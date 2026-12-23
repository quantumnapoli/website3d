// NOTTE EXPRESS — il treno, costruito in codice: locomotiva aerodinamica (superficie a sezioni), quattro carrozze ammobiliate
// con la fiancata che si solleva. Tutto ciò che ha lo stesso materiale viene unito in una
// sola geometria per carrozza; le ruote sono istanze. Unità: metri. Il treno corre verso -x.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2;
export const PASSO = 14.4;                       // distanza tra i centri di due carrozze
export const WX = [-4.65, -1.55, 1.55, 4.65];    // centri dei finestrini
export const WIN = { w: 2.0, h: 0.931, r: 0.19, y: 2.45 };
export const ZP = 1.42;                          // piano della fiancata vicina
const FLOOR = 1.2, CEIL = 3.32, ZB = -1.38, CH = 2.08;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * (3 - 2 * t);
const rng = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

/* ───────── utilità ───────── */
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
class Sacco {
  constructor() { this.m = new Map(); }
  add(mat, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    g.morphAttributes = {};
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
    g.applyMatrix4(_m);
    if (mat.userData.box) uvBox(g, mat.userData.box);
    if (!this.m.has(mat)) this.m.set(mat, []);
    this.m.get(mat).push(g);
    return this;
  }
  posa(gruppo) {
    for (const [mat, list] of this.m) {
      const g = mergeGeometries(list, false);
      const me = new THREE.Mesh(g, mat);
      me.castShadow = !mat.userData.noCast; me.receiveShadow = !mat.userData.noRecv;
      if (mat.transparent) { me.castShadow = false; me.renderOrder = 3; }
      gruppo.add(me); list.length = 0;
    }
    return gruppo;
  }
}
function uvBox(g, k) {                            // proiezione a scatola in metri: la venatura ha sempre la stessa scala
  const p = g.attributes.position, n = g.attributes.normal, u = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const [a, b] = az >= ax && az >= ay ? [p.getX(i), p.getY(i)] : ax >= ay ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getZ(i)];
    u[i * 2] = a * k[0]; u[i * 2 + 1] = b * k[1];
  }
  g.setAttribute('uv', new THREE.BufferAttribute(u, 2));
}
const RB = (w, h, d, r = 0.02, s = 2) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
const CY = (r1, r2, h, n = 18) => new THREE.CylinderGeometry(r1, r2, h, n);
const LA = (pts, n = 24) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), n);
function rr(P, x, y, w, h, r) {
  P.moveTo(x - w / 2 + r, y - h / 2); P.lineTo(x + w / 2 - r, y - h / 2); P.absarc(x + w / 2 - r, y - h / 2 + r, r, -Math.PI / 2, 0, false);
  P.lineTo(x + w / 2, y + h / 2 - r); P.absarc(x + w / 2 - r, y + h / 2 - r, r, 0, Math.PI / 2, false);
  P.lineTo(x - w / 2 + r, y + h / 2); P.absarc(x - w / 2 + r, y + h / 2 - r, r, Math.PI / 2, Math.PI, false);
  P.lineTo(x - w / 2, y - h / 2 + r); P.absarc(x - w / 2 + r, y - h / 2 + r, r, Math.PI, Math.PI * 1.5, false);
  return P;
}
const EX = (sh, d, b = 0, seg = 8, bs = 2) => new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: bs, curveSegments: seg });
function cornice(w, h, r, t, d) { const s = rr(new THREE.Shape(), 0, 0, w + t * 2, h + t * 2, r + t); s.holes.push(rr(new THREE.Path(), 0, 0, w, h, r)); return EX(s, d, Math.min(t, d) * 0.4, 7, 3); }
/** Rende curva una lastra piana solo per la luce: normale inclinata in funzione dell'altezza (i riflessi scorrono come sulla lamiera vera). */
function bomba(g, y0, k) {
  const p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) if (Math.abs(n.getZ(i)) > 0.9) { v.set(0, (p.getY(i) - y0) * k, Math.sign(n.getZ(i))).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
  return g;
}

/* ───────── texture disegnate ───────── */
function tela(w, h, fn, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
function scritta(testo, { px = 128, sp = 0.3, font = '"Stint Ultra Expanded"' } = {}) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  g.font = `${px}px ${font}, serif`;
  let w = 0; const adv = [...testo].map((ch) => { const a = g.measureText(ch).width + px * sp; w += a; return a; }); w -= px * sp;
  c.width = Math.ceil(w + px * 0.3); c.height = Math.ceil(px * 1.25);
  const k = c.getContext('2d'); k.font = `${px}px ${font}, serif`; k.fillStyle = '#fff'; k.textBaseline = 'middle';
  k.strokeStyle = '#fff'; k.lineWidth = px * 0.02;
  let x = px * 0.15; [...testo].forEach((ch, i) => { k.fillText(ch, x, c.height * 0.52); k.strokeText(ch, x, c.height * 0.52); x += adv[i]; });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.generateMipmaps = true;
  return { t, a: c.width / c.height };
}
const sfuma = (w, h, fn) => tela(w, h, fn, false);

export function creaTreno({ tex, lite = false }) {
  const root = new THREE.Group();
  const K = lite ? 0.6 : 1, seg = (n) => Math.max(8, Math.round(n * K));

  /* ── materiali ── */
  const std = (o, u = {}) => { const m = new THREE.MeshStandardMaterial(o); Object.assign(m.userData, u); return m; };
  tex.legno.wrapS = tex.legno.wrapT = tex.velluto.wrapS = tex.velluto.wrapT = tex.marmo.wrapS = tex.marmo.wrapT = THREE.RepeatWrapping;
  const lampo = { value: 0 }, lampX = { value: 0 };
  const lacca = new THREE.MeshPhysicalMaterial({ color: 0x5e0a16, roughness: 0.42, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.035, envMapIntensity: 1.25 });
  // riflessi che scorrono lungo la lacca mentre il treno corre (pali e varchi di luce)
  lacca.onBeforeCompile = (s) => {
    s.uniforms.uSX = lampX; s.uniforms.uSV = lampo;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>', '#include <project_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform float uSX, uSV;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float sx = (vWp.x + vWp.y * 0.35 - uSX) * 0.085; float f1 = fract(sx), f2 = fract(sx * 2.37 + 0.4);
        float st = smoothstep(0.0, 0.10, f1) * smoothstep(0.30, 0.12, f1) * 0.55 + smoothstep(0.0, 0.03, f2) * smoothstep(0.09, 0.03, f2) * 0.35;
        totalEmissiveRadiance += vec3(0.34, 0.15, 0.09) * st * uSV * smoothstep(1.0, 2.2, vWp.y) * (1.0 - smoothstep(3.0, 4.2, vWp.y) * 0.6);`);
  };
  const M = {
    lacca,
    tetto: std({ color: 0x15171c, roughness: 0.34, metalness: 0.6, envMapIntensity: 1.1 }),
    ottone: std({ color: 0xe3b468, roughness: 0.24, metalness: 1, envMapIntensity: 1.7, emissive: 0x6b4212, emissiveIntensity: 0.32 }),
    acciaio: std({ color: 0x9a9c9f, roughness: 0.3, metalness: 1 }),
    carrello: std({ color: 0x17181b, roughness: 0.55, metalness: 0.65 }),
    legno: std({ map: tex.legno, color: new THREE.Color(0.98, 1.3, 1.42), roughness: 0.3, metalness: 0, emissive: new THREE.Color(0.9, 0.95, 0.75), emissiveMap: tex.legno, emissiveIntensity: 0.3, envMapIntensity: 0.55 }, { box: [0.62, 0.95] }),
    legnoS: std({ map: tex.legno, color: new THREE.Color(0.5, 0.6, 0.66), roughness: 0.34, metalness: 0, emissive: 0xff9050, emissiveMap: tex.legno, emissiveIntensity: 0.07, envMapIntensity: 0.5 }, { box: [0.62, 0.95] }),
    velluto: std({ map: tex.velluto, color: new THREE.Color(1.9, 1.9, 1.9), roughness: 0.85, emissive: new THREE.Color(1, 0.8, 0.7), emissiveMap: tex.velluto, emissiveIntensity: 0.62, envMapIntensity: 0.3 }, { box: [1.6, 1.6] }),
    lino: std({ color: 0xdccdb0, roughness: 0.92, emissive: 0xffb070, emissiveIntensity: 0.07, envMapIntensity: 0.35 }),
    coperta: std({ color: 0x5b1420, roughness: 0.95, emissive: 0xff6040, emissiveIntensity: 0.02, envMapIntensity: 0.3 }),
    marmo: std({ map: tex.marmo, color: 0xd8f0dc, roughness: 0.12, emissive: 0xffe0b0, emissiveMap: tex.marmo, emissiveIntensity: 0.2, envMapIntensity: 0.8 }, { box: [1.3, 1.3] }),
    soffitto: std({ color: 0xc9a878, roughness: 0.6, emissive: 0xffa550, emissiveIntensity: 0.10, envMapIntensity: 0.4, side: THREE.DoubleSide }),
    nero: std({ color: 0x0b0a0b, roughness: 0.28, metalness: 0.1 }),
    cuoio: std({ color: 0x6b3516, roughness: 0.55, emissive: 0xff8040, emissiveIntensity: 0.03 }),
    porcellana: std({ color: 0xf4efe4, roughness: 0.25, emissive: 0xffc890, emissiveIntensity: 0.12 }),
    foglia: std({ color: 0x27451f, roughness: 0.8, emissive: 0x406020, emissiveIntensity: 0.12 }),
    fiore: std({ color: 0xf6eedd, roughness: 0.9, emissive: 0xffd9a8, emissiveIntensity: 0.22 }),
    paralume: new THREE.MeshStandardMaterial({ color: 0x40240c, roughness: 0.9, emissive: 0xffa64a, emissiveIntensity: 1.9, side: THREE.DoubleSide }),
    luce: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.1, 1.05) }),
    satinato: new THREE.MeshStandardMaterial({ color: 0x2a1a0c, roughness: 0.4, emissive: 0xffa852, emissiveIntensity: 0.62 }),
    cristallo: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.24, envMapIntensity: 2.4, depthWrite: false }),
    liquore: new THREE.MeshStandardMaterial({ color: 0x9a4208, roughness: 0.06, emissive: 0xc05008, emissiveIntensity: 0.42, envMapIntensity: 1.6 }),
    bottiglia: new THREE.MeshStandardMaterial({ color: 0x07130c, roughness: 0.05, metalness: 0.1, envMapIntensity: 2 }),
  };
  // locomotiva: fughe tra i pannelli, chiodi, vetri scuri che specchiano il tramonto, lamelle
  M.fuga = std({ color: 0x160205, roughness: 0.9 });
  M.chiodo = std({ color: 0xa8683c, roughness: 0.34, metalness: 0.55, envMapIntensity: 1.6, emissive: 0x3a0a0c });
  M.vetroL = std({ color: 0x1a222c, roughness: 0.05, metalness: 0.92, envMapIntensity: 1.35, emissive: 0x5a2c0c, emissiveIntensity: 0.32 });
  M.lamella = std({ color: 0x5c5a5c, roughness: 0.34, metalness: 0.9, envMapIntensity: 1.2 });
  M.fanale = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.16, 0.08) }); M.fanale.userData.noCast = true;
  ['luce', 'paralume', 'satinato'].forEach((k) => { M[k].userData.noCast = true; });
  M.passatoia = std({
    map: tela(256, 256, (g, w, h) => {
      g.fillStyle = '#4a0e18'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a7783a'; g.lineWidth = 3;
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.save(); g.translate(32 + i * 64, 32 + j * 64); g.rotate(Math.PI / 4); g.strokeRect(-14, -14, 28, 28); g.fillStyle = '#7c2430'; g.fillRect(-7, -7, 14, 14); g.restore(); }
    }), roughness: 0.96, emissive: 0xff8050, emissiveIntensity: 0.03, envMapIntensity: 0.2,
  }, { box: [1.4, 1.4] });
  M.passatoia.map.wrapS = M.passatoia.map.wrapT = THREE.RepeatWrapping;
  // vetri esterni: specchiano il tramonto, da vicino lasciano vedere dentro
  const vetroMat = new THREE.MeshStandardMaterial({ color: 0xb9c4d0, roughness: 0.04, metalness: 1, transparent: true, opacity: 0.34, envMapIntensity: 1.5, depthWrite: false });

  const aoT = sfuma(64, 64, (g, w, h) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(0,0,0,.95)'); q.addColorStop(0.5, 'rgba(0,0,0,.5)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); });
  M.ombra = new THREE.MeshBasicMaterial({ map: aoT, transparent: true, depthWrite: false, opacity: 0.8, polygonOffset: true, polygonOffsetFactor: -2 });
  const gradT = sfuma(8, 64, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(0,0,0,.85)'); q.addColorStop(0.5, 'rgba(0,0,0,.25)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); });
  M.velo = new THREE.MeshBasicMaterial({ map: gradT, transparent: true, depthWrite: false, opacity: 0.75, polygonOffset: true, polygonOffsetFactor: -2 });
  const alT = sfuma(64, 64, (g, w, h) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,190,110,.85)'); q.addColorStop(0.25, 'rgba(255,160,70,.32)'); q.addColorStop(1, 'rgba(255,130,40,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); });
  M.alone = new THREE.MeshBasicMaterial({ map: alT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55, color: 0xffc080 });
  const PL = new THREE.PlaneGeometry(1, 1);

  /* ── pezzi di carrozzeria condivisi ── */
  function lastra(x0, x1, y0, y1, fori, d, b) {
    const s = rr(new THREE.Shape(), (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, 0.03);
    fori.forEach((f) => s.holes.push(rr(new THREE.Path(), f[0], f[1], f[2], f[3], f[4])));
    return EX(s, d, b, 7, 1);
  }
  const FORI = WX.map((x) => [x, WIN.y, WIN.w, WIN.h, WIN.r]);
  const parete = lastra(-6, 6, FLOOR, CEIL, FORI, 0.05, 0);
  const pannello = bomba(lastra(-6.02, 6.02, 1.22, 3.3, FORI, 0.045, 0.012), 2.0, 0.24);
  const fodera = lastra(-5.96, 5.96, 1.26, 3.28, WX.map((x) => [x, WIN.y, WIN.w + 0.02, WIN.h + 0.02, WIN.r]), 0.02, 0);
  const testata = bomba(lastra(-0.46, 0.46, 1.22, 3.3, [[0.0, 2.5, 0.36, 0.86, 0.17]], 0.05, 0.012), 2.0, 0.24);
  const gonna = bomba(EX(rr(new THREE.Shape(), 0, 1.06, 13.8, 0.3, 0.04), 0.05, 0.012), 1.2, 1.1);
  const corEst = cornice(WIN.w - 0.01, WIN.h - 0.01, WIN.r, 0.045, 0.03), corInt = cornice(WIN.w - 0.03, WIN.h - 0.03, WIN.r, 0.05, 0.045);
  const corTest = cornice(0.35, 0.85, 0.17, 0.03, 0.025);
  const vetroG = new THREE.ShapeGeometry(rr(new THREE.Shape(), 0, 0, WIN.w, WIN.h, WIN.r), 6);
  function arco(L, h, t, z = 1.47, n = seg(28)) {       // volta estrusa lungo x
    const s = new THREE.Shape(); const f = (a, k) => [Math.cos(a) * (z - k), Math.pow(Math.sin(a), 0.82) * (h - k)];
    for (let i = 0; i <= n; i++) { const p = f((i / n) * Math.PI, 0); i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]); }
    for (let i = n; i >= 0; i--) { const p = f((i / n) * Math.PI, t); s.lineTo(p[0], Math.max(0, p[1])); }
    const g = EX(s, L, 0); g.translate(0, 0, -L / 2); g.rotateY(Math.PI / 2);
    // normali lisce sulla volta
    const p = g.attributes.position, nn = g.attributes.normal;
    for (let i = 0; i < p.count; i++) if (Math.abs(nn.getX(i)) < 0.5) { const y = p.getY(i) / h, zz = p.getZ(i) / z, v = _p.set(0, Math.max(0.02, y) / h, zz / z).normalize(); const out = nn.getY(i) * v.y + nn.getZ(i) * v.z > 0 ? 1 : -1; nn.setXYZ(i, 0, v.y * out, v.z * out); }
    return g;
  }
  const tetto = arco(13.8, 0.66, 0.05), costola = arco(0.035, 0.675, 0.03, 1.485), volta = arco(12, 0.44, 0.03, 1.38, 18), nervo = arco(0.05, 0.43, 0.03, 1.36, 18);
  const tubo = (pts, r, n = 40, s = 7) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, s);

  function carrello(B, x) {
    B.add(M.carrello, RB(3.1, 0.16, 0.09, 0.03), x, 0.62, 1.13).add(M.carrello, RB(0.7, 0.4, 0.13, 0.05), x, 0.56, 1.13);
    for (const s of [-1, 1]) {
      B.add(M.carrello, RB(0.42, 0.34, 0.16, 0.05), x + s * 1.12, 0.47, 1.15).add(M.acciaio, CY(0.105, 0.105, 0.05, 20), x + s * 1.12, 0.46, 1.25, Math.PI / 2).add(M.ottone, CY(0.045, 0.045, 0.03, 14), x + s * 1.12, 0.46, 1.285, Math.PI / 2);
      for (const q of [-1, 1]) for (let i = 0; i < 5; i++) B.add(M.acciaio, new THREE.TorusGeometry(0.06, 0.014, 5, 12), x + s * 1.12 + q * 0.3, 0.6 + i * 0.045, 1.15, Math.PI / 2);
      for (let i = 0; i < 4; i++) B.add(M.acciaio, new THREE.TorusGeometry(0.095, 0.022, 6, 16), x + s * 0.2, 0.44 + i * 0.06, 1.19, Math.PI / 2);
      B.add(M.carrello, RB(0.2, 0.3, 0.1, 0.03), x + s * 0.6, 0.45, 1.1).add(M.carrello, CY(0.03, 0.03, 1.0, 8), x + s * 0.62, 0.8, 1.16, 0, 0, s * 1.1);
    }
    B.add(M.carrello, RB(2.9, 0.12, 0.1, 0.02), x, 0.62, -1.1);
  }
  function telaio(B) {
    B.add(M.nero, RB(13.7, 0.17, 2.7, 0.03), 0, 1.11, -0.02);
    B.add(M.carrello, RB(1.9, 0.44, 0.5, 0.05), -1.3, 0.74, 0.95).add(M.carrello, RB(1.3, 0.38, 0.5, 0.05), 0.65, 0.77, 0.95).add(M.carrello, RB(0.7, 0.5, 0.45, 0.05), 1.95, 0.71, 0.95);
    for (let i = 0; i < 9; i++) B.add(M.acciaio, RB(0.02, 0.34, 0.02, 0.005), -2.05 + i * 0.19, 0.74, 1.21);
    B.add(M.carrello, CY(0.17, 0.17, 1.5, 18), -0.2, 0.62, 0.55, 0, 0, Math.PI / 2).add(M.ottone, CY(0.03, 0.03, 0.04, 10), 0.5, 0.86, 1.22, Math.PI / 2);
    B.add(M.carrello, CY(0.025, 0.025, 6.2, 8), 0, 0.95, 1.18, 0, 0, Math.PI / 2);
    carrello(B, -4.7); carrello(B, 4.7);
  }
  function esterno(B) {
    B.add(M.lacca, gonna, 0, 0, ZP - 0.045);
    for (const s of [-1, 1]) {
      B.add(M.lacca, testata, s * 6.47, 0, ZP - 0.045).add(M.ottone, corTest, s * 6.47, 2.5, ZP + 0.002);
      // porta: filo, maniglia, mancorrenti
      const f = cornice(0.7, 1.86, 0.06, 0.012, 0.012); B.add(M.ottone, f, s * 6.47, 2.2, ZP + 0.01);
      B.add(M.ottone, CY(0.014, 0.014, 0.95, 10), s * 6.02, 1.95, ZP + 0.055).add(M.ottone, RB(0.1, 0.025, 0.05, 0.01), s * 6.25, 1.95, ZP + 0.04);
      B.add(M.carrello, RB(0.72, 0.05, 0.22, 0.015), s * 6.47, 0.72, ZP - 0.02).add(M.ottone, RB(0.72, 0.012, 0.012, 0.004), s * 6.47, 0.75, ZP + 0.09);
      B.add(M.nero, RB(0.62, 2.35, 2.3, 0.05), s * 7.02, 2.2, -0.05);
      for (let i = 0; i < 4; i++) B.add(M.carrello, RB(0.05, 2.45, 2.42, 0.03), s * (6.92 + i * 0.09), 2.2, -0.05);
    }
    // fili d'ottone
    B.add(M.ottone, RB(13.76, 0.022, 0.02, 0.008), 0, 1.205, ZP + 0.012).add(M.ottone, RB(13.76, 0.014, 0.016, 0.006), 0, 0.93, ZP + 0.012);
    B.add(M.tetto, tetto, 0, CEIL - 0.03, 0).add(M.ottone, RB(13.8, 0.03, 0.03, 0.01), 0, CEIL - 0.015, 1.48);
    for (let i = 0; i < 12; i++) B.add(M.tetto, costola, -6.33 + i * 1.151, CEIL - 0.03, 0);
    for (let i = 0; i < 5; i++) B.add(M.tetto, RB(0.52, 0.16, 0.42, 0.06, 3), -5 + i * 2.5, CEIL + 0.65, 0.12).add(M.acciaio, RB(0.4, 0.02, 0.3, 0.01), -5 + i * 2.5, CEIL + 0.735, 0.12);
  }

  /* ── fiancata apribile: cardine sotto la gronda ── */
  const insegna = scritta('NOTTE EXPRESS', { sp: 0.42 });
  const insMat = new THREE.MeshStandardMaterial({ color: 0xf0c27a, metalness: 1, roughness: 0.28, emissive: 0x8a5a20, emissiveIntensity: 0.42, alphaMap: null, map: null, transparent: true, envMapIntensity: 1.7, polygonOffset: true, polygonOffsetFactor: -3 });
  insMat.alphaMap = insegna.t; insMat.alphaTest = 0.02;
  function fiancata(nome) {
    const g = new THREE.Group(), B = new Sacco(), py = 3.3, pz = ZP;
    B.add(M.lacca, pannello, 0, -py, -0.045);
    B.add(M.legno, fodera, 0, -py, -0.075);
    B.add(M.ottone, RB(12.0, 0.012, 0.014, 0.004), 0, 2.965 - py, 0.014).add(M.ottone, RB(12.0, 0.012, 0.014, 0.004), 0, 1.93 - py, 0.014).add(M.ottone, RB(12.0, 0.008, 0.012, 0.003), 0, 1.36 - py, 0.014);
    WX.forEach((x) => { B.add(M.ottone, corEst, x, WIN.y - py, 0.002).add(M.ottone, corInt, x, WIN.y - py, -0.115); });
    [-3.1, 0, 3.1].forEach((x) => { B.add(M.ottone, cornice(0.62, 0.8, 0.05, 0.008, 0.008), x, WIN.y - py, 0.008).add(M.ottone, cornice(0.7, 0.72, 0.03, 0.01, 0.01), x, WIN.y - py, -0.09); });
    WX.forEach((x) => B.add(M.ottone, cornice(1.9, 0.42, 0.04, 0.01, 0.01), x, 1.6 - py, -0.09));
    B.posa(g);
    const sc = (tt, h, x, y) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(h * 1.25 * tt.a, h * 1.25), tt === insegna ? insMat : Object.assign(insMat.clone(), { alphaMap: tt.t })); m.position.set(x, y - py, 0.014); m.renderOrder = 2; g.add(m); return m; };
    [-3.1, 3.1].forEach((x) => sc(insegna, 0.19, x, 3.13));
    if (nome) { const n = scritta(nome, { sp: 0.34 }); [-3.1, 3.1].forEach((x) => sc(n, 0.13, x, 1.645)); }
    const vetri = new THREE.Mesh(mergeGeometries(WX.map((x) => vetroG.clone().translate(x, WIN.y - py, -0.02))), vetroMat);
    vetri.renderOrder = 4; g.add(vetri);
    g.position.set(0, py, pz);
    g.userData.vetri = vetri;
    return g;
  }

  /* ── interni ── */
  function lampada(B, x, y, z, s = 1) {
    B.add(M.ottone, LA([[0, 0], [0.075, 0], [0.078, 0.012], [0.05, 0.022], [0.02, 0.04], [0.016, 0.07], [0.026, 0.085], [0.014, 0.1], [0.012, 0.2], [0, 0.2]], seg(20)), x, y, z, 0, 0, 0, s);
    B.add(M.paralume, LA([[0.055, 0.36], [0.075, 0.33], [0.128, 0.19]], seg(26)), x, y, z, 0, 0, 0, s).add(M.ottone, new THREE.TorusGeometry(0.128, 0.0045, 6, seg(26)), x, y + 0.19 * s, z, Math.PI / 2, 0, 0, s);
    B.add(M.alone, PL, x, y + 0.27 * s, z + 0.05, 0, 0, 0, 0.95 * s);
  }
  function applique(B, x, y, z) {
    B.add(M.ottone, RB(0.09, 0.42, 0.03, 0.012), x, y, z).add(M.satinato, CY(0.052, 0.052, 0.26, 16), x, y, z + 0.075).add(M.luce, CY(0.02, 0.02, 0.22, 8), x, y, z + 0.115);
    for (const s of [-1, 1]) B.add(M.ottone, CY(0.06, 0.06, 0.03, 16), x, y + s * 0.145, z + 0.075).add(M.ottone, CY(0.03, 0.045, 0.03, 16), x, y + s * 0.175, z + 0.075);
    B.add(M.alone, PL, x, y, z + 0.14, 0, 0, 0, 1.0);
  }
  function poltrona(B, x, z, dir, s = 1, w = 0.62) {      // profilo della poltrona estruso e smussato; dir = verso in cui guarda
    const p = new THREE.Shape(); p.moveTo(-0.3, 0.12); p.lineTo(0.28, 0.12); p.quadraticCurveTo(0.34, 0.13, 0.34, 0.2); p.lineTo(0.34, 0.36); p.quadraticCurveTo(0.33, 0.42, 0.26, 0.42); p.lineTo(-0.1, 0.4);
    p.quadraticCurveTo(-0.14, 0.42, -0.16, 0.5); p.lineTo(-0.24, 0.9); p.quadraticCurveTo(-0.27, 0.98, -0.35, 0.96); p.quadraticCurveTo(-0.42, 0.93, -0.4, 0.84); p.lineTo(-0.36, 0.3); p.quadraticCurveTo(-0.36, 0.14, -0.3, 0.12);
    const g = EX(p, w - 0.09, 0.045, 8, 3); g.translate(0, 0, -(w - 0.09) / 2);
    B.add(M.velluto, g, x, FLOOR, z, 0, dir > 0 ? 0 : Math.PI, 0, s);
    const b = new THREE.Shape(); b.moveTo(-0.3, 0.3); b.lineTo(0.24, 0.3); b.lineTo(0.27, 0.56); b.quadraticCurveTo(0.27, 0.63, 0.2, 0.62); b.quadraticCurveTo(-0.05, 0.6, -0.2, 0.68); b.lineTo(-0.3, 0.76); b.closePath();
    const bg = EX(b, 0.05, 0.03, 6, 3); bg.translate(0, 0, -0.025);
    for (const q of [-1, 1]) B.add(M.velluto, bg, x, FLOOR, z + q * (w / 2 - 0.02) * s, 0, dir > 0 ? 0 : Math.PI, 0, s);
    for (const a of [-0.28, 0.26]) for (const q of [-1, 1]) B.add(M.ottone, CY(0.02, 0.012, 0.13, 8), x + a * dir * s, FLOOR + 0.06, z + q * 0.24);
    B.add(M.ombra, PL, x, FLOOR + 0.012, z, -Math.PI / 2, 0, 0, 1.15 * s, 0.95, 1);
  }
  function tovaglia(w, d, h) {                                  // telo con il piano liscio e le pieghe che crescono verso il basso
    const n = seg(120), r = 7, pos = [], uv = [], idx = [];
    const per = (t, e) => { const a = t * TAU, c = Math.cos(a), s = Math.sin(a), k = 1 / Math.pow(Math.pow(Math.abs(c), 7) + Math.pow(Math.abs(s), 7), 1 / 7); return [c * k * (w / 2 + e), s * k * (d / 2 + e)]; };
    pos.push(0, h, 0); uv.push(0, 0);
    for (let j = 0; j <= r; j++) for (let i = 0; i < n; i++) {
      const t = i / n, v = Math.max(0, (j - 1) / (r - 1)), cor = Math.pow(Math.abs(Math.sin(t * TAU * 2)), 3);
      const e = j === 0 ? -0.03 : v * 0.05 + Math.sin(t * TAU * 15) * 0.02 * v + cor * v * 0.05;
      const [x, z] = per(t, e); pos.push(x, j === 0 ? h : h - 0.012 - v * (h - 0.24), z); uv.push(t, v);
    }
    for (let i = 0; i < n; i++) idx.push(0, 1 + ((i + 1) % n), 1 + i);
    for (let j = 0; j < r; j++) for (let i = 0; i < n; i++) { const a = 1 + j * n + i, b = 1 + j * n + ((i + 1) % n); idx.push(a, b, a + n, b, b + n, a + n); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const calice = LA([[0, 0], [0.034, 0], [0.034, 0.004], [0.005, 0.01], [0.004, 0.08], [0.02, 0.095], [0.037, 0.13], [0.034, 0.18], [0.031, 0.18]], seg(16));
  const piatto = LA([[0, 0], [0.07, 0], [0.115, 0.012], [0.118, 0.016], [0.07, 0.006], [0, 0.006]], seg(24));
  const bott = [
    LA([[0, 0], [0.038, 0], [0.04, 0.02], [0.04, 0.19], [0.03, 0.225], [0.014, 0.25], [0.013, 0.32], [0.017, 0.325], [0.017, 0.345], [0, 0.345]], seg(14)),
    LA([[0, 0], [0.05, 0], [0.062, 0.05], [0.055, 0.12], [0.02, 0.16], [0.018, 0.21], [0.026, 0.215], [0.026, 0.25], [0, 0.25]], seg(14)),
    LA([[0, 0], [0.045, 0], [0.045, 0.16], [0.02, 0.19], [0.018, 0.24], [0.024, 0.245], [0.024, 0.275], [0, 0.275]], seg(14)),
  ];
  const cuscino = (() => { const g = RB(0.42, 0.26, 0.6, 0.12, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 0.21, z = p.getZ(i) / 0.3, k = 1 - 0.55 * Math.pow(Math.max(Math.abs(x), Math.abs(z)), 3); p.setY(i, p.getY(i) * Math.max(0.25, k)); } g.computeVertexNormals(); return g; })();
  function tenda(B, x, w = 0.26) {
    const g = new THREE.PlaneGeometry(w, 1.22, seg(30), 6), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const v = 0.61 - p.getY(i), k = 1 - 0.35 * Math.exp(-Math.pow((v - 0.72) * 5, 2)); const X = p.getX(i); p.setX(i, X * k); p.setZ(i, Math.sin(X * 95) * 0.022); }
    g.computeVertexNormals(); B.add(M.velluto, g, x, 2.42, ZB + 0.13);
    B.add(M.ottone, RB(w * 0.72, 0.03, 0.06, 0.012), x, 2.31, ZB + 0.14);
  }
  function guscio(B, conFinestre = true) {
    B.add(M.passatoia, RB(12, 0.02, 2.7, 0.005), 0, FLOOR + 0.0, -0.02).add(M.ottone, RB(12, 0.05, 0.02, 0.006), 0, FLOOR - 0.01, 1.35);
    B.add(M.soffitto, volta, 0, CEIL - 0.12, 0);
    for (let i = 0; i < 5; i++) B.add(M.ottone, nervo, -6 + i * 3 + (i === 0 ? 0.06 : i === 4 ? -0.06 : 0), CEIL - 0.13, 0);
    B.add(M.ottone, RB(12, 0.03, 0.05, 0.01), 0, CEIL - 0.13, ZB + 0.08);
    B.add(M.velo, PL, 0, 3.05, ZB + 0.062, 0, 0, 0, 12, 0.35, 1);
    if (conFinestre) {
      B.add(M.legno, parete, 0, 0, ZB);
      WX.forEach((x) => {
        B.add(M.ottone, corInt, x, WIN.y, ZB + 0.045);
        B.add(M.ottone, cornice(2.3, 0.42, 0.03, 0.011, 0.012), x, 1.55, ZB + 0.05);
      });
      [-3.1, 0, 3.1].forEach((x) => B.add(M.ottone, cornice(0.66, 1.0, 0.03, 0.01, 0.012), x, 2.43, ZB + 0.05));
      B.add(M.legnoS, RB(12, 0.07, 0.05, 0.015), 0, 1.84, ZB + 0.075).add(M.ottone, RB(12, 0.014, 0.02, 0.005), 0, 1.885, ZB + 0.09);
      B.add(M.legnoS, RB(12, 0.13, 0.04, 0.01), 0, 1.27, ZB + 0.07);
    }
    for (const s of [-1, 1]) {     // testate con porta
      B.add(M.legno, RB(0.07, 2.1, 2.66, 0.01), s * 5.98, 2.26, -0.02).add(M.legnoS, RB(0.05, 1.85, 0.78, 0.02), s * 5.94, 2.14, 0.1);
      B.add(M.satinato, RB(0.03, 0.7, 0.46, 0.05), s * 5.925, 2.5, 0.1).add(M.ottone, RB(0.03, 0.03, 0.16, 0.01), s * 5.9, 2.05, 0.38);
      B.add(M.ottone, RB(0.02, 2.05, 0.03, 0.006), s * 5.93, 2.25, 1.29);
    }
    // luce radente: alone morbido lungo la gronda interna
    B.add(M.luce, RB(11.8, 0.012, 0.018, 0.004), 0, CEIL - 0.155, ZB + 0.12);
  }
  function plafoniera(B, x, z = 0.05) { B.add(M.ottone, CY(0.17, 0.12, 0.03, 22), x, CEIL + 0.2, z).add(M.satinato, new THREE.SphereGeometry(0.13, 18, 10, 0, TAU, Math.PI / 2, Math.PI / 2), x, CEIL + 0.19, z, 0, 0, 0, 1, 0.7, 1).add(M.alone, PL, x, CEIL + 0.1, z + 0.14, 0, 0, 0, 1.2); }

  const INT = {
    corridoio(B) {
      guscio(B, false);
      B.add(M.legno, RB(12, 2.1, 0.06, 0.01), 0, 2.26, -0.42);
      const xs = [-4.8, -2.4, 0, 2.4, 4.8];
      xs.forEach((x, i) => {
        B.add(M.legnoS, RB(0.98, 1.92, 0.07, 0.02), x, 2.17, -0.38).add(M.ottone, cornice(0.98, 1.92, 0.03, 0.022, 0.03), x, 2.17, -0.37);
        B.add(M.satinato, RB(0.56, 0.86, 0.03, 0.09, 4), x, 2.52, -0.335).add(M.ottone, cornice(0.54, 0.84, 0.09, 0.022, 0.025), x, 2.52, -0.33);
        B.add(M.ottone, cornice(0.6, 0.5, 0.03, 0.01, 0.012), x, 1.64, -0.34).add(M.ottone, RB(0.035, 0.24, 0.05, 0.015), x + 0.38, 2.12, -0.32);
        const n = scritta(String(11 + i), { px: 64, sp: 0.05 }); const me = new THREE.Mesh(new THREE.PlaneGeometry(0.13 * n.a, 0.13), Object.assign(insMat.clone(), { alphaMap: n.t })); me.position.set(x, 3.2, -0.38); me.renderOrder = 2; B.extra = B.extra || []; B.extra.push(me);
        plafoniera(B, x, 0.35);
        B.add(M.velo, PL, x, 3.02, -0.336, 0, 0, 0, 1, 0.2, 1);
      });
      [-3.6, -1.2, 1.2, 3.6].forEach((x) => { applique(B, x, 2.55, -0.38); B.add(M.ottone, cornice(0.95, 0.46, 0.03, 0.01, 0.012), x, 1.55, -0.385); });
      [-3.6, -1.2, 1.2, 3.6].forEach((x) => B.add(M.ottone, CY(0.016, 0.016, 1.1, 10), x, 2.0, -0.3, 0, 0, Math.PI / 2).add(M.ottone, RB(0.03, 0.03, 0.08, 0.01), x - 0.5, 2.0, -0.34).add(M.ottone, RB(0.03, 0.03, 0.08, 0.01), x + 0.5, 2.0, -0.34));
      // valigie e strapuntini
      const val = (x, z, w, h, d, m = M.cuoio) => { B.add(m, RB(w, h, d, 0.035, 3), x, FLOOR + 0.02 + h / 2, z).add(M.ottone, RB(0.05, 0.035, 0.012, 0.004), x - w * 0.28, FLOOR + h * 0.72, z + d / 2).add(M.ottone, RB(0.05, 0.035, 0.012, 0.004), x + w * 0.28, FLOOR + h * 0.72, z + d / 2).add(M.nero, RB(w + 0.004, 0.012, d + 0.004, 0.004), x, FLOOR + h * 0.68, z).add(M.nero, new THREE.TorusGeometry(0.055, 0.011, 6, 12, Math.PI), x, FLOOR + 0.02 + h, z).add(M.ombra, PL, x, FLOOR + 0.013, z, -Math.PI / 2, 0, 0, w * 1.5, d * 2.2, 1); };
      val(-3.75, 0.0, 0.62, 0.46, 0.2); val(-3.35, 0.12, 0.44, 0.34, 0.18, M.nero); val(1.1, 0.0, 0.7, 0.5, 0.22); val(1.18, 0.02, 0.5, 0.5, 0.2, M.cuoio);
      B.add(M.passatoia, RB(12, 0.03, 0.9, 0.01), 0, FLOOR + 0.004, 0.45).add(M.velo, PL, 0, FLOOR + 0.03, -0.1, -Math.PI / 2, 0, 0, 12, 0.6, 1);
      poltrona(B, 3.55, 0.05, 1, 0.82, 0.5);
    },
    cabine(B) {
      guscio(B);
      [-3.05, 0.0, 3.05].forEach((x) => { B.add(M.legno, RB(0.07, 2.14, 2.5, 0.012), x, 2.27, -0.1).add(M.ottone, RB(0.09, 2.1, 0.03, 0.008), x, 2.26, 1.16).add(M.ottone, RB(0.02, 0.03, 2.4, 0.005), x + 0.04, 1.86, -0.1).add(M.ottone, RB(0.02, 0.03, 2.4, 0.005), x - 0.04, 1.86, -0.1); });
      [-4.5, -1.52, 1.52, 4.5].forEach((x, i) => {
        const d = i % 2 ? -1 : 1, hx = x - d * 1.38;      // testiera sul divisorio
        // letto
        B.add(M.legnoS, RB(2.02, 0.26, 1.02, 0.04), hx + d * 1.06, FLOOR + 0.2, -0.78).add(M.ottone, RB(1.9, 0.014, 0.012, 0.004), hx + d * 1.06, FLOOR + 0.27, -0.265);
        B.add(M.lino, RB(1.98, 0.24, 0.98, 0.09, 4), hx + d * 1.05, FLOOR + 0.42, -0.78);
        B.add(M.lino, RB(1.42, 0.11, 1.08, 0.05, 4), hx + d * 1.34, FLOOR + 0.53, -0.76).add(M.lino, RB(1.42, 0.26, 0.06, 0.03, 3), hx + d * 1.34, FLOOR + 0.42, -0.235);
        B.add(M.coperta, RB(0.62, 0.125, 1.1, 0.055, 4), hx + d * 1.7, FLOOR + 0.535, -0.755).add(M.coperta, RB(0.62, 0.32, 0.07, 0.03, 3), hx + d * 1.7, FLOOR + 0.4, -0.22);
        B.add(M.velluto, RB(0.12, 0.72, 1.06, 0.05, 4), hx + d * 0.0 + d * 0.06, FLOOR + 0.66, -0.78).add(M.ottone, RB(0.02, 0.75, 1.1, 0.006), hx + d * 0.0, FLOOR + 0.67, -0.78);
        B.add(M.lino, cuscino, hx + d * 0.3, FLOOR + 0.68, -0.98, 0, 0, d * 0.62).add(M.lino, cuscino, hx + d * 0.34, FLOOR + 0.67, -0.56, 0, 0, d * 0.55).add(M.velluto, cuscino, hx + d * 0.48, FLOOR + 0.65, -0.72, 0, 0.2, d * 0.8, 0.66);
        applique(B, hx + d * 0.32, 2.58, ZB + 0.05);
        B.add(M.ombra, PL, hx + d * 1.06, FLOOR + 0.014, -0.35, -Math.PI / 2, 0, 0, 2.7, 1.0, 1);
        tenda(B, x - 1.13); tenda(B, x + 1.13);
        B.add(M.ottone, CY(0.013, 0.013, 2.5, 8), x, 3.02, ZB + 0.13, 0, 0, Math.PI / 2);
        // tavolino e poltrona
        const tx = x + d * 0.82;
        if (i !== 2) {
          poltrona(B, x + d * 1.0, 0.28, -d, 0.86, 0.56);
          B.add(M.ottone, CY(0.018, 0.018, 0.5, 10), x + d * 0.28, FLOOR + 0.27, 0.42).add(M.legnoS, CY(0.21, 0.21, 0.025, 26), x + d * 0.28, FLOOR + 0.52, 0.42).add(M.ottone, new THREE.TorusGeometry(0.21, 0.009, 6, 28), x + d * 0.28, FLOOR + 0.52, 0.42, Math.PI / 2).add(M.ottone, CY(0.13, 0.15, 0.02, 20), x + d * 0.28, FLOOR + 0.02, 0.42);
          lampada(B, x + d * 0.28, FLOOR + 0.53, 0.42, 0.82);
        } else {
          B.add(M.cuoio, RB(0.62, 0.42, 0.24, 0.035, 3), tx, FLOOR + 0.23, 0.3).add(M.nero, new THREE.TorusGeometry(0.06, 0.011, 6, 12, Math.PI), tx, FLOOR + 0.44, 0.3).add(M.cuoio, RB(0.42, 0.28, 0.2, 0.03, 3), tx - 0.02, FLOOR + 0.6, 0.3).add(M.ombra, PL, tx, FLOOR + 0.014, 0.3, -Math.PI / 2, 0, 0, 1, 0.6, 1);
          lampada(B, hx + d * 2.3, FLOOR + 0.6, -0.9, 0.9);
        }
        plafoniera(B, x);
        // retino portabagagli
        B.add(M.ottone, CY(0.012, 0.012, 1.3, 8), hx + d * 0.08, 3.05, -0.55, Math.PI / 2);
      });
    },
    bar(B) {
      guscio(B);
      // banco
      const L = 6.6, bx = 0.2;
      B.add(M.legnoS, RB(L, 0.95, 0.5, 0.05), bx, FLOOR + 0.48, -0.36);
      for (let i = 0; i < 8; i++) { const x = bx - L / 2 + 0.42 + i * ((L - 0.84) / 7); if (i < 7) B.add(M.marmo, RB(0.72, 0.64, 0.03, 0.01), x + (L - 0.84) / 14, FLOOR + 0.52, -0.1).add(M.ottone, cornice(0.7, 0.62, 0.01, 0.014, 0.016), x + (L - 0.84) / 14, FLOOR + 0.52, -0.095); B.add(M.ottone, RB(0.055, 0.86, 0.05, 0.015), x, FLOOR + 0.5, -0.095); }
      B.add(M.ottone, RB(L + 0.1, 0.06, 0.62, 0.02), bx, FLOOR + 0.965, -0.35).add(M.marmo, RB(L + 0.22, 0.055, 0.74, 0.025, 3), bx, FLOOR + 1.02, -0.33);
      B.add(M.ottone, CY(0.022, 0.022, L - 0.2, 12), bx, FLOOR + 0.17, 0.08, 0, 0, Math.PI / 2); for (let i = 0; i < 6; i++) B.add(M.ottone, RB(0.03, 0.03, 0.18, 0.01), bx - 2.9 + i * 1.16, FLOOR + 0.17, 0.0);
      B.add(M.ombra, PL, bx, FLOOR + 0.014, 0.05, -Math.PI / 2, 0, 0, L * 1.2, 1.1, 1);
      for (let i = 0; i < 5; i++) { const x = bx - 2.5 + i * 1.25; B.add(M.velluto, LA([[0, 0.12], [0.16, 0.12], [0.2, 0.09], [0.205, 0.04], [0.19, 0], [0, 0]], seg(28)), x, FLOOR + 0.7, 0.42).add(M.ottone, CY(0.2, 0.2, 0.025, 28), x, FLOOR + 0.69, 0.42).add(M.ottone, CY(0.024, 0.024, 0.68, 12), x, FLOOR + 0.35, 0.42).add(M.ottone, LA([[0, 0.05], [0.03, 0.05], [0.06, 0.03], [0.19, 0.014], [0.2, 0], [0, 0]], 26), x, FLOOR + 0.01, 0.42).add(M.ottone, new THREE.TorusGeometry(0.13, 0.01, 6, 24), x, FLOOR + 0.26, 0.42, Math.PI / 2).add(M.ombra, PL, x, FLOOR + 0.016, 0.42, -Math.PI / 2, 0, 0, 0.8); }
      // mensole con bottiglie tra i finestrini
      const mens = (x, y, w = 0.8) => { B.add(M.ottone, RB(w, 0.022, 0.2, 0.008), x, y, ZB + 0.16).add(M.ottone, CY(0.006, 0.006, w, 6), x, y + 0.07, ZB + 0.25, 0, 0, Math.PI / 2); const n = Math.floor(w / 0.115); for (let i = 0; i < n; i++) { const b = bott[Math.floor(rng() * 3)], m = [M.liquore, M.bottiglia, M.liquore, M.cristallo][Math.floor(rng() * 4)]; B.add(m, b, x - w / 2 + 0.06 + i * 0.115, y + 0.012, ZB + 0.15, 0, rng() * 6, 0, 0.95 + rng() * 0.12); } };
      [-3.1, 0, 3.1].forEach((x) => { mens(x, 2.06); mens(x, 2.42); mens(x, 2.78, 0.7); });
      B.add(M.alone, PL, 0, 2.5, ZB + 0.3, 0, 0, 0, 1.6, 1.8, 1).add(M.alone, PL, 3.1, 2.5, ZB + 0.3, 0, 0, 0, 1.6, 1.8, 1).add(M.alone, PL, -3.1, 2.5, ZB + 0.3, 0, 0, 0, 1.6, 1.8, 1);
      // sospensioni sul banco, bicchieri, shaker
      for (let i = 0; i < 4; i++) { const x = bx - 2.4 + i * 1.6; B.add(M.ottone, CY(0.007, 0.007, 0.5, 6), x, 3.12, -0.3).add(M.ottone, LA([[0, 0.12], [0.03, 0.12], [0.05, 0.08], [0.15, 0], [0.145, 0], [0.04, 0.075]], 24), x, 2.78, -0.3).add(M.luce, new THREE.SphereGeometry(0.05, 14, 10), x, 2.79, -0.3).add(M.alone, PL, x, 2.77, -0.14, 0, 0, 0, 1.3); }
      for (let i = 0; i < 9; i++) B.add(M.cristallo, calice, bx - 2.9 + i * 0.7 + rng() * 0.2, FLOOR + 1.048, -0.2 + rng() * 0.12);
      for (let i = 0; i < 3; i++) B.add(M.acciaio, LA([[0, 0], [0.035, 0], [0.045, 0.14], [0.03, 0.17], [0.018, 0.2], [0.018, 0.23], [0, 0.235]], 16), bx - 1.7 + i * 1.9, FLOOR + 1.048, -0.45);
      // pianoforte verticale
      const px = -4.75;
      B.add(M.nero, RB(1.5, 0.62, 0.34, 0.03, 3), px, FLOOR + 0.98, -0.72).add(M.nero, RB(1.5, 0.72, 0.3, 0.02), px, FLOOR + 0.36, -0.74).add(M.nero, RB(1.52, 0.1, 0.62, 0.025, 3), px, FLOOR + 0.7, -0.52).add(M.porcellana, RB(1.32, 0.03, 0.17, 0.006), px, FLOOR + 0.76, -0.33);
      for (let i = 0; i < 25; i++) if (![2, 6].includes(i % 7)) B.add(M.nero, RB(0.024, 0.026, 0.1, 0.004), px - 0.61 + i * 0.05, FLOOR + 0.785, -0.36);
      B.add(M.nero, RB(0.07, 0.68, 0.07, 0.015), px - 0.68, FLOOR + 0.36, -0.27).add(M.nero, RB(0.07, 0.68, 0.07, 0.015), px + 0.68, FLOOR + 0.36, -0.27).add(M.ottone, RB(1.3, 0.012, 0.01, 0.003), px, FLOOR + 1.02, -0.545).add(M.porcellana, RB(0.34, 0.24, 0.008, 0.003), px, FLOOR + 1.0, -0.53, -0.2);
      lampada(B, px + 0.5, FLOOR + 1.29, -0.72, 0.8);
      B.add(M.velluto, RB(0.62, 0.1, 0.34, 0.04, 3), px, FLOOR + 0.46, 0.15); for (const a of [-0.25, 0.25]) for (const c of [-0.12, 0.12]) B.add(M.nero, CY(0.02, 0.014, 0.42, 8), px + a, FLOOR + 0.21, 0.15 + c);
      B.add(M.ombra, PL, px, FLOOR + 0.014, -0.35, -Math.PI / 2, 0, 0, 2.2, 1.5, 1);
      // salottino
      poltrona(B, 4.35, -0.1, 1, 0.92); poltrona(B, 5.45, -0.35, -1, 0.92);
      B.add(M.ottone, CY(0.02, 0.02, 0.5, 10), 4.95, FLOOR + 0.27, 0.22).add(M.marmo, CY(0.2, 0.2, 0.03, 26), 4.95, FLOOR + 0.53, 0.22); lampada(B, 4.95, FLOOR + 0.545, 0.22, 0.85);
      [-4.65, -1.55, 1.55, 4.65].forEach((x) => plafoniera(B, x));
    },
    ristorante(B) {
      guscio(B);
      const tov = tovaglia(0.98, 0.86, 0.75);
      WX.forEach((x) => {
        B.add(M.lino, tov, x, FLOOR, -0.74); lampada(B, x, FLOOR + 0.75, -0.98, 1.12);
        for (const s of [-1, 1]) {
          poltrona(B, x + s * 0.86, -0.72, -s, 1.0, 0.66);
          B.add(M.porcellana, piatto, x + s * 0.27, FLOOR + 0.755, -0.66).add(M.porcellana, piatto, x + s * 0.27, FLOOR + 0.763, -0.66, 0, 0, 0, 0.66).add(M.lino, new THREE.ConeGeometry(0.055, 0.12, 10), x + s * 0.27, FLOOR + 0.83, -0.66);
          B.add(M.cristallo, calice, x + s * 0.15, FLOOR + 0.752, -0.5).add(M.cristallo, calice, x + s * 0.22, FLOOR + 0.752, -0.86, 0, 0, 0, 1.1);
          for (const q of [-1, 1]) B.add(M.acciaio, RB(0.16, 0.005, 0.012, 0.002), x + s * 0.27, FLOOR + 0.756, -0.66 + q * 0.15);
          tenda(B, x + s * 1.14);
        }
        B.add(M.cristallo, LA([[0, 0], [0.035, 0], [0.045, 0.06], [0.03, 0.1], [0.04, 0.12]], 14), x + 0.0, FLOOR + 0.752, -0.62);
        for (let i = 0; i < 9; i++) { const a = rng() * TAU, r = rng() * 0.055; B.add(M.fiore, new THREE.IcosahedronGeometry(0.03, 1), x + Math.cos(a) * r, FLOOR + 0.9 + rng() * 0.04, -0.62 + Math.sin(a) * r).add(M.foglia, new THREE.IcosahedronGeometry(0.024, 0), x + Math.cos(a) * 0.05, FLOOR + 0.875, -0.62 + Math.sin(a) * 0.05); }
        B.add(M.ombra, PL, x, FLOOR + 0.013, -0.6, -Math.PI / 2, 0, 0, 1.8, 1.5, 1).add(M.ottone, CY(0.013, 0.013, 2.55, 8), x, 3.02, ZB + 0.13, 0, 0, Math.PI / 2);
        plafoniera(B, x);
      });
      [-3.1, 0, 3.1].forEach((x) => applique(B, x, 2.5, ZB + 0.05));
    },
  };

  /* ── assemblaggio ── */
  const NOMI = ['corridoio', 'cabine', 'bar', 'ristorante'];
  const carrozze = [];
  function carrozza(i, nome) {
    const g = new THREE.Group(); g.position.x = i * PASSO;
    const B = new Sacco(); telaio(B); esterno(B); B.posa(g);
    if (nome) { const C = new Sacco(), inn = new THREE.Group(); INT[nome](C); C.posa(inn); (C.extra || []).forEach((e) => inn.add(e)); g.add(inn); g.userData.interno = inn; } else {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(12, 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.26, 0.09) })); m.position.set(0, 2.3, 0.6); g.add(m);
    }
    const f = fiancata(nome ? nome.toUpperCase() : ''); g.add(f); g.userData.fianco = f; g.userData.nome = nome;
    root.add(g); return g;
  }
  NOMI.forEach((n, i) => carrozze.push(carrozza(i, n)));
  { // coda del treno: fanali rossi sull'ultima carrozza
    const B = new Sacco(), x = 7.33;
    B.add(M.lacca, RB(0.06, 2.5, 2.6, 0.03), x, 2.2, -0.05).add(M.carrello, RB(0.12, 0.2, 2.5, 0.03), x, 0.95, 0);
    for (const z of [-0.95, 0.95]) B.add(M.ottone, new THREE.TorusGeometry(0.11, 0.02, 8, 20), x + 0.05, 1.35, z, 0, Math.PI / 2).add(M.fanale, new THREE.SphereGeometry(0.09, 14, 10), x + 0.04, 1.35, z);
    B.posa(carrozze[3]);
  }

  /* ── locomotiva: superficie a sezioni ── */
  const loco = new THREE.Group(); loco.position.x = -14.9; root.add(loco);
  const LX0 = -7.4, LX1 = 7.1;
  const S = (x, a, o = 0) => {                     // punto della carrozzeria: a = 0 (gonna vicina) … PI (gonna lontana)
    const t = clamp((x - LX0) / 5.4), k = Math.pow(Math.max(0, 1 - Math.pow(1 - t, 2.05)), 1 / 2.05);
    const w = 1.45 * Math.pow(k, 0.8), h = 0.62 + 2.67 * Math.pow(k, 0.7), yb = 0.62 - 0.0 * k, n = 3.3;
    const c = Math.cos(a), s = Math.sin(a), sup = (v) => Math.sign(v) * Math.pow(Math.abs(v), 2 / n);
    return [x, yb + (h + o) * Math.max(0, sup(s)), (w + o) * sup(c)];
  };
  function pelle(x0, x1, a0, a1, nx, na, o = 0, inv = false, fx = null) {
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= na; j++) { let u = i / nx; if (fx) u = fx(u); const p = S(x0 + (x1 - x0) * u, a0 + (a1 - a0) * (j / na), o); pos.push(...p); uv.push(i / nx, j / na); }
    for (let i = 0; i < nx; i++) for (let j = 0; j < na; j++) { const a = i * (na + 1) + j, b = a + na + 1; inv ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  {
    const B = new Sacco(), cor = (u) => u * u * (1.0 - 0.35 * (1 - u));
    lacca.side = THREE.DoubleSide;
    B.add(M.lacca, pelle(LX0, LX1, 0.0, Math.PI, seg(96), seg(72), 0, false, cor));
    B.add(M.nero, RB(13.6, 0.3, 2.5, 0.05), 0.4, 0.72, 0).add(M.nero, RB(0.05, 2.9, 2.7, 0.02), LX1, 2.1, 0);
    // tre fili d'ottone che partono dal muso e corrono sul fianco
    [0.33, 0.40, 0.47].forEach((a, i) => { for (const m of [a, Math.PI - a]) { const pts = []; for (let k = 0; k <= 46; k++) { const u = cor(k / 46); pts.push(S(LX0 + 0.02 + (LX1 - LX0 - 0.04) * u, m, 0.008)); } B.add(M.ottone, tubo(pts, i === 1 ? 0.022 : 0.012, seg(150), 6)); } });
    { const pts = []; for (let k = 0; k <= 40; k++) pts.push(S(LX0 + 0.05 + (LX1 - LX0) * cor(k / 40), 0.12, 0.006)); B.add(M.ottone, tubo(pts, 0.012, seg(120), 6)); }
    // telaio d'ottone attorno a un vetro o a una griglia
    const telaioP = (m, x0, x1, a0, a1, t, o) => { const ta = t / 2.2; const nx = 10, na = 12; B.add(m, pelle(x0 - t, x1 + t, a0 - ta, a0, nx, 2, o)).add(m, pelle(x0 - t, x1 + t, a1, a1 + ta, nx, 2, o)).add(m, pelle(x0 - t, x0, a0, a1, 2, na, o)).add(m, pelle(x1, x1 + t, a0, a1, 2, na, o)); };
    // parabrezza in due vetri con montante e tergicristalli
    for (const [p, q] of [[0.93, Math.PI / 2 - 0.022], [Math.PI / 2 + 0.022, Math.PI - 0.93]]) { B.add(M.vetroL, pelle(-5.55, -4.55, p, q, 12, 24, 0.012)); telaioP(M.ottone, -5.55, -4.55, p, q, 0.035, 0.022); }
    for (const m of [1, -1]) { const pts = []; for (let k = 0; k <= 8; k++) pts.push(S(-5.62 + 0.78 * (k / 8), Math.PI / 2 - m * (0.09 + 0.26 * (k / 8)), 0.05)); B.add(M.nero, tubo(pts, 0.014, 16, 6)); }
    // vetri della cabina di guida e porta con mancorrente
    for (const [p, q] of [[-4.22, -3.42], [-3.04, -2.36]]) { B.add(M.vetroL, pelle(p, q, 0.69, 0.95, 10, 8, 0.012)); telaioP(M.ottone, p, q, 0.69, 0.95, 0.035, 0.022); }
    telaioP(M.fuga, -3.16, -2.24, 0.03, 1.0, 0.014, 0.004);
    for (const x of [-3.3, -2.1]) { const pts = [0.13, 0.16, 0.24, 0.32, 0.42, 0.45].map((v, i) => S(x, v, i === 0 || i === 5 ? 0 : 0.07)); B.add(M.ottone, tubo(pts, 0.011, 26, 8)); }
    B.add(M.ottone, RB(0.16, 0.03, 0.05, 0.012), -2.42, 1.86, S(-2.42, 0.2)[2] + 0.05);
    for (const y of [0.32, 0.55]) B.add(M.carrello, RB(0.7, 0.04, 0.2, 0.012), -2.7, y, 1.44).add(M.ottone, RB(0.7, 0.012, 0.012, 0.004), -2.7, y + 0.024, 1.54);
    // fughe tra i pannelli e file di chiodi
    const chiodo = new THREE.SphereGeometry(0.0145, 6, 4), metti = (x, v) => { const q = S(x, v, 0.001); B.add(M.chiodo, chiodo, q[0], q[1], q[2]); };
    const lungo = (x, v0, v1, passo) => { let u = S(x, v0), acc = passo; for (let v = v0; v < v1; v += 0.004) { const q = S(x, v); acc += Math.hypot(q[1] - u[1], q[2] - u[2]); u = q; if (acc >= passo) { acc = 0; metti(x, v); } } };
    for (const x of [-4.42, -1.75, 0.72, 3.3, 5.95]) { const tutto = x < -1 || x > 5; for (const [p, q] of tutto ? [[0.015, Math.PI - 0.015]] : [[0.015, 0.105], [0.275, Math.PI - 0.3]]) B.add(M.fuga, pelle(x, x + 0.016, p, q, 1, tutto ? 70 : 34, 0.003)); for (const d of [-0.07, 0.086]) { lungo(x + d, 0.02, tutto ? 1.25 : 0.1, lite ? 0.2 : 0.115); if (!tutto) lungo(x + d, 0.29, 1.25, lite ? 0.2 : 0.115); } }
    B.add(M.fuga, pelle(-1.75, 5.95, 0.548, 0.553, 40, 1, 0.003)).add(M.fuga, pelle(-1.75, 5.95, 0.925, 0.93, 40, 1, 0.003));
    for (let x = -1.6; x < 5.9; x += lite ? 0.24 : 0.14) { metti(x, 0.575); metti(x, 0.905); } for (let x = -5.6; x < 6.9; x += lite ? 0.3 : 0.17) metti(x, 0.03);
    // prese d'aria: vano scuro, sei lamelle inclinate, cornice
    for (let i = 0; i < 8; i++) { const x0 = -1.42 + i * 0.905, x1 = x0 + 0.68; B.add(M.nero, pelle(x0, x1, 0.62, 0.865, 3, 8, 0.004)); for (let k = 0; k < 6; k++) { const v = 0.628 + k * 0.04; const g = pelle(x0, x1, v, v + 0.026, 3, 1, 0.022), q = g.attributes.position, l = pelle(x0, x1, v, v + 0.026, 3, 1, 0.006).attributes.position; for (let c = 0; c < q.count; c++) if (c % 2 === 1) q.setXYZ(c, l.getX(c), l.getY(c), l.getZ(c)); g.computeVertexNormals(); B.add(M.lamella, g); } telaioP(M.ottone, x0, x1, 0.62, 0.865, 0.016, 0.026); }
    // tetto: griglie e pantografo
    for (let i = 0; i < 4; i++) B.add(M.tetto, RB(1.3, 0.14, 1.1, 0.05, 3), -0.6 + i * 2.1, 3.96, 0);
    const pt = (x, s) => { for (const z of [-0.45, 0.45]) B.add(M.acciaio, CY(0.022, 0.022, 1.15, 8), x + s * 0.42, 4.45, z, 0, 0, s * 0.9).add(M.acciaio, CY(0.017, 0.017, 1.25, 8), x + s * 0.4, 5.2, z * 0.6, 0, 0, -s * 0.78); B.add(M.acciaio, RB(0.12, 0.03, 1.5, 0.01), x + s * -0.05, 5.62, 0).add(M.acciaio, RB(0.12, 0.05, 1.1, 0.01), x + s * 0.85, 4.8, 0); };
    pt(2.6, 1);
    // cacciapietre, faro centrale e fanali
        // punto del muso a una data altezza (asse) o a una data larghezza
    const cerca = (f) => { let a = LX0, b = LX1; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; f(m) ? b = m : a = m; } return b; };
    const yF = 2.0, xF = cerca((x) => S(x, Math.PI / 2)[1] > yF), xf = cerca((x) => S(x, 0.12)[2] > 0.66), P = [xF, yF + 0.42];
    B.add(M.ottone, CY(0.235, 0.25, 0.34, 32), P[0] + 0.1, yF, 0, 0, 0, Math.PI / 2).add(M.ottone, new THREE.TorusGeometry(0.225, 0.028, 10, 36), P[0] - 0.07, yF, 0, 0, Math.PI / 2).add(M.luce, new THREE.SphereGeometry(0.2, 22, 14), P[0] + 0.02, yF, 0);
    for (const z of [-0.62, 0.62]) B.add(M.luce, new THREE.SphereGeometry(0.075, 14, 10), xf - 0.02, 1.0, z).add(M.ottone, new THREE.TorusGeometry(0.095, 0.018, 8, 22), xf - 0.05, 1.0, z, 0, Math.PI / 2);
    // muso: griglia, targa, respingenti e gancio. xM = ascissa della carrozzeria a una data altezza e larghezza
    const xM = (y, z) => cerca((x) => { const q = S(x, Math.PI / 2), w = S(x, 0)[2]; return w > 0.001 && Math.pow((y - 0.62) / (q[1] - 0.62), 3.3) + Math.pow(Math.abs(z) / w, 3.3) < 1; });
    const fronte = (y0, y1, zz, o, n = 22) => { const pos = [], uv = [], idx = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= 2; j++) { const z = -zz + (2 * zz * i) / n, y = y0 + ((y1 - y0) * j) / 2; pos.push(xM(y, z) - o, y, z); uv.push(i / n, j / 2); } for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j, b = a + 3; idx.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
    B.add(M.nero, fronte(0.8, 1.36, 0.44, 0.012));
    for (let i = 0; i < 6; i++) { const y = 0.84 + i * 0.095, pts = []; for (let k = 0; k <= 14; k++) { const z = -0.45 + (0.9 * k) / 14; pts.push([xM(y, z) - 0.03, y, z]); } B.add(i % 2 ? M.lamella : M.ottone, tubo(pts, 0.017, 26, 6)); }
    { const c = tela(512, 128, (g, w, h) => { g.fillStyle = '#23060b'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e0ad5c'; g.lineWidth = 7; g.strokeRect(10, 10, w - 20, h - 20); g.fillStyle = '#f0c67c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '78px "Stint Ultra Expanded", serif'; g.fillText('NE 712', w / 2, h / 2 + 6); }); const g = fronte(1.44, 1.66, 0.42, 0.05); { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i)); } const me = new THREE.Mesh(g, std({ map: c, roughness: 0.35, metalness: 0.3, emissive: 0xffffff, emissiveMap: c, emissiveIntensity: 0.25 })); me.material.side = THREE.DoubleSide; loco.add(me); for (const z of [-0.38, 0.38]) B.add(M.ottone, new THREE.SphereGeometry(0.018, 8, 6), xM(1.55, z) - 0.055, 1.55, z); }
    B.add(M.carrello, RB(0.7, 0.2, 2.4, 0.05), -6.6, 0.5, 0);
    for (const z of [-0.88, 0.88]) B.add(M.carrello, CY(0.085, 0.1, 0.34, 18), -7.08, 0.52, z, 0, 0, Math.PI / 2).add(M.ottone, new THREE.TorusGeometry(0.1, 0.018, 8, 20), -6.98, 0.52, z, 0, Math.PI / 2).add(M.acciaio, LA([[0, 0.05], [0.12, 0.04], [0.19, 0.012], [0.19, -0.012], [0, -0.012]], 28), -7.27, 0.52, z, 0, 0, Math.PI / 2);
    B.add(M.acciaio, new THREE.TorusGeometry(0.075, 0.026, 8, 18, Math.PI * 1.45), -7.12, 0.5, 0, 0, 0, 2.2).add(M.carrello, RB(0.28, 0.1, 0.1, 0.02), -6.98, 0.55, 0);
    for (const z of [-0.36, 0.36]) B.add(M.nero, tubo([[-6.95, 0.52, z], [-7.12, 0.44, z], [-7.14, 0.3, z * 0.9], [-7.0, 0.2, z * 0.7]], 0.026, 18, 7));
    carrello(B, -3.6); carrello(B, 4.3); B.add(M.carrello, RB(3.6, 0.46, 0.4, 0.05), 0.4, 0.6, 1.05).add(M.carrello, RB(4.6, 0.4, 2.2, 0.1), 0.4, 0.55, 0);
    B.posa(loco);
    const t = scritta('NOTTE EXPRESS', { sp: 0.42, px: lite ? 180 : 330 }); const gg = pelle(-1.3, 5.6, 0.118, 0.262, 24, 6, 0.014); const me = new THREE.Mesh(gg, Object.assign(insMat.clone(), { alphaMap: t.t })); me.renderOrder = 2; loco.add(me);
    // alone e fascio del faro
    const al = new THREE.Sprite(new THREE.SpriteMaterial({ map: alT, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.95, color: 0xffd9a0 })); al.scale.set(3.4, 3.4, 1); al.position.set(P[0] - 0.12, P[1] - 0.42, 0); loco.add(al); loco.userData.alone = al;
  }

  /* ── ruote: istanze ── */
  const ruota = (() => {
    const R = 0.46, L = [];
    L.push(LA([[R - 0.075, -0.05], [R, -0.05], [R, 0.03], [R + 0.03, 0.035], [R + 0.03, 0.06], [R - 0.075, 0.06], [R - 0.075, -0.05]], seg(40)));
    L.push(LA([[0, -0.07], [0.09, -0.07], [0.1, -0.03], [0.1, 0.03], [0, 0.03]], 22));
    for (let i = 0; i < 10; i++) { const b = RB(0.3, 0.05, 0.035, 0.014); b.translate(0.235, 0, 0); b.rotateZ((i / 10) * TAU); b.rotateX(Math.PI / 2); L.push(b); }
    const g = mergeGeometries(L.map((x) => { const q = x.index ? x.toNonIndexed() : x; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); return q; }));
    g.rotateX(Math.PI / 2); return g;      // asse lungo z, bordino verso l'interno
  })();
  const centri = [];
  carrozze.forEach((c) => [-4.7, 4.7].forEach((b) => [-1.12, 1.12].forEach((a) => centri.push(c.position.x + b + a))));
  [-3.6, 4.3].forEach((b) => [-1.12, 1.12].forEach((a) => centri.push(loco.position.x + b + a)));
  const ruote = new THREE.InstancedMesh(ruota, std({ color: 0x6d6f73, roughness: 0.32, metalness: 0.9 }), centri.length * 2);
  ruote.castShadow = false; ruote.frustumCulled = false; root.add(ruote);
  let ang = 0; const qa = new THREE.Quaternion(), qb = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI), zA = new THREE.Vector3(0, 0, 1), uno = new THREE.Vector3(1, 1, 1);
  function gira(da) {
    ang = (ang + da) % TAU;
    centri.forEach((x, i) => { qa.setFromAxisAngle(zA, ang + i * 0.7); _m.compose(_p.set(x, 0.46, 0.8), qa, uno); ruote.setMatrixAt(i * 2, _m); _q.copy(qa).multiply(qb); _m.compose(_p.set(x, 0.46, -0.8), _q, uno); ruote.setMatrixAt(i * 2 + 1, _m); });
    ruote.instanceMatrix.needsUpdate = true;
  }
  gira(0.3);

  /* ── lampade vere: poche luci che seguono la camera, sempre alle finestre più vicine ── */
  const NL = lite ? 4 : 6, luci = [];
  for (let i = 0; i < NL; i++) { const l = new THREE.PointLight(0xffc48a, 0, 7.5, 1.6); luci.push(l); root.add(l); }
  const posti = []; for (let c = 0; c < 4; c++) WX.forEach((x) => posti.push(c * PASSO + x));
  function illumina(cx, aperto) {
    const ord = posti.map((x, i) => [Math.abs(x - cx), i]).sort((a, b) => a[0] - b[0]).slice(0, NL).map((o) => o[1]);
    luci.forEach((l) => { l.userData.ok = false; });
    const liberi = [];
    ord.forEach((i) => { const l = luci.find((q) => q.userData.i === i && !q.userData.ok); if (l) l.userData.ok = true; else liberi.push(i); });
    luci.forEach((l) => { if (!l.userData.ok) { l.userData.i = liberi.pop(); } });
    luci.forEach((l) => { const i = l.userData.i; if (i === undefined) { l.intensity = 0; return; } const x = posti[i], d = Math.abs(x - cx), o = aperto[Math.floor(i / 4)] || 0; l.position.set(x + 0.1, 2.85, 0.15 + o * 0.25); l.intensity = 12.5 * clamp((NL * 1.75 - d) / 2.4) * (0.62 + 0.38 * o); });
  }

  /** Apertura 0..1: la fiancata si stacca, sale e resta sospesa come una tettoia. */
  function apri(i, v) {
    const f = carrozze[i].userData.fianco; if (f.userData.v === v) return false; f.userData.v = v;
    const a = smooth(clamp(v / 0.18)) * 0.06 + smooth(clamp((v - 0.08) / 0.92)) * 1.66;
    f.rotation.x = -a; f.position.z = ZP + smooth(clamp(v / 0.25)) * 0.05; f.position.y = 3.3 + smooth(clamp((v - 0.2) / 0.8)) * 0.04;
    return true;
  }
  return { root, carrozze, loco, apri, gira, illumina, vetroMat, M, lampo, lampX, NOMI };
}

/* ───────── binario e terreno ───────── */
export function creaTerreno(lite) {
  const g = new THREE.Group(), W = lite ? 1024 : 2048, H = 512, ZR = [-11, 13];
  const zy = (z) => ((z - ZR[0]) / (ZR[1] - ZR[0])) * H;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const k = c.getContext('2d');
  k.fillStyle = '#2b2620'; k.fillRect(0, 0, W, H);
  const rnd = (() => { let s = 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const riga = (y, h, l, col, a) => { k.globalAlpha = a; k.fillStyle = col; const x = rnd() * W; for (const o of [0, -W]) { const gr = k.createLinearGradient(x + o, 0, x + o + l, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); k.fillStyle = gr; k.fillRect(x + o, y, l, h); } };
  const erba = ['rgb(58,58,26)', 'rgb(92,82,36)', 'rgb(36,40,20)', 'rgb(120,96,48)', 'rgb(70,52,30)'], sassi = ['rgb(112,100,90)', 'rgb(70,62,56)', 'rgb(140,124,108)', 'rgb(44,40,38)', 'rgb(96,78,64)'];
  for (let i = 0; i < 5200; i++) { const y = rnd() * H, z = ZR[0] + (y / H) * (ZR[1] - ZR[0]), bal = Math.abs(z) < 2.7 + rnd() * 0.5; const p = bal ? sassi : erba; riga(y, bal ? 0.8 + rnd() * 1.6 : 1 + rnd() * 3.5, (bal ? 60 : 160) + rnd() * 340, p[Math.floor(rnd() * p.length)], 0.32 + rnd() * 0.4); }
  // traversine: a questa velocità sono solo un battito scuro
  k.globalAlpha = 1; const n = 14; for (let i = 0; i < n; i++) { const x = (i + 0.5) * (W / n), w = W / n; const gr = k.createLinearGradient(x - w / 2, 0, x + w / 2, 0); gr.addColorStop(0, 'rgba(18,13,10,0)'); gr.addColorStop(0.5, 'rgba(18,13,10,.5)'); gr.addColorStop(1, 'rgba(18,13,10,0)'); k.fillStyle = gr; k.fillRect(x - w / 2, zy(-1.35), w, zy(1.35) - zy(-1.35)); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8;
  const L = 260, tile = 10; t.repeat.set(L / tile, 1);
  const alpha = (() => { const q = document.createElement('canvas'); q.width = 4; q.height = 128; const z = q.getContext('2d'), gr = z.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#000'); gr.addColorStop(0.14, '#fff'); gr.addColorStop(1, '#fff'); z.fillStyle = gr; z.fillRect(0, 0, 4, 128); return new THREE.CanvasTexture(q); })();
  const mat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, metalness: 0, alphaMap: alpha, transparent: true, envMapIntensity: 0.7 });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(L, ZR[1] - ZR[0]), mat); m.rotation.x = -Math.PI / 2; m.position.set(20, -0.17, (ZR[0] + ZR[1]) / 2); m.receiveShadow = true; m.renderOrder = -10; g.add(m);
  { // prato davanti ai binari, per le viste dall'alto: riusa la fascia d'erba della stessa immagine
    const p = new THREE.PlaneGeometry(L, 48, 1, 8), u = p.attributes.uv; for (let i = 0; i < u.count; i++) { const r = Math.round((1 - u.getY(i)) * 8); u.setY(i, r % 2 ? 0.24 : 0.004); }
    const m2 = new THREE.Mesh(p, new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, envMapIntensity: 0.7 })); m2.rotation.x = -Math.PI / 2; m2.position.set(20, -0.172, ZR[1] + 24); m2.renderOrder = -11; g.add(m2);
  }
  const rot = new THREE.MeshStandardMaterial({ color: 0x8c8784, roughness: 0.16, metalness: 1, envMapIntensity: 1.4 }), fia = new THREE.MeshStandardMaterial({ color: 0x3c261c, roughness: 0.7, metalness: 0.4 });
  for (const z of [-0.8, 0.8]) { const a = new THREE.Mesh(new THREE.BoxGeometry(L, 0.035, 0.07), rot); a.position.set(20, -0.018, z); const b = new THREE.Mesh(new THREE.BoxGeometry(L, 0.12, 0.05), fia); b.position.set(20, -0.09, z); a.receiveShadow = b.receiveShadow = true; g.add(a, b); }
  // ombra di contatto sotto il treno
  const ao = document.createElement('canvas'); ao.width = 8; ao.height = 64; const q = ao.getContext('2d'), gr = q.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.28, 'rgba(0,0,0,.9)'); gr.addColorStop(0.66, 'rgba(0,0,0,.9)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = gr; q.fillRect(0, 0, 8, 64);
  const om = new THREE.Mesh(new THREE.PlaneGeometry(74, 5.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(ao), transparent: true, depthWrite: false, opacity: 0.85 })); om.rotation.x = -Math.PI / 2; om.position.set(14.2, -0.155, 0.1); om.renderOrder = -9; g.add(om);
  // luce dei finestrini a terra: macchie calde, più lunghe quando la fiancata è alzata
  const lt = document.createElement('canvas'); lt.width = 128; lt.height = 128; const lk = lt.getContext('2d'); const id = lk.createImageData(128, 128);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const v = y / 127, sp = 0.3 + v * 0.16, d = Math.abs(x / 127 - 0.5), e = clamp((sp - d) / (0.05 + v * 0.16)); const a = smooth(e) * smooth(clamp(v / 0.12)) * Math.pow(1 - v, 1.3) * 255; const i = (y * 128 + x) * 4; id.data[i] = id.data[i + 1] = id.data[i + 2] = a; id.data[i + 3] = 255; }
  lk.putImageData(id, 0, 0); const ltx = new THREE.CanvasTexture(lt);
  const macchie = [];
  for (let car = 0; car < 4; car++) { const mm = new THREE.MeshBasicMaterial({ map: ltx, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, color: 0xff9a45, opacity: 0.3 }); const gs = WX.map((x) => { const p = new THREE.PlaneGeometry(3.6, 4.6); p.rotateX(-Math.PI / 2); p.translate(x, 0, 2.3); return p; }); const me = new THREE.Mesh(mergeGeometries(gs), mm); me.position.set(car * PASSO, -0.15, 1.5); me.renderOrder = -8; g.add(me); macchie.push(me); }
  g.userData = { t, mat, macchie, tile };
  return g;
}
