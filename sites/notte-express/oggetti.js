// NOTTE EXPRESS — gli oggetti di bordo che fluttuano nella prima schermata, costruiti in codice:
// biglietto, chiave della cabina con targhetta, lampada da tavolo, valigia, campanello del cameriere, tazza.
// Vivono in una scena propria, disegnata sopra il video e poi sopra il treno 3D: qui stanno forma, materiali e moto a riposo;
// il percorso (vento della locomotiva, discesa nelle carrozze) lo decide main.js con `posa`.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function tela(w, h, fn, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
const EXP = '"Stint Ultra Expanded", serif', CON = '"Stint Ultra Condensed", serif', TXT = '"Schibsted Grotesk", sans-serif';

/** Marchio disegnato su canvas: luna e binario, lo stesso disegno del logo SVG. */
export function marchio(g, x, y, r, col) {
  g.save(); g.translate(x - r, y - r); g.scale(r / 32, r / 32); g.strokeStyle = g.fillStyle = col; g.lineCap = 'round';
  g.lineWidth = 2.6; g.beginPath(); g.arc(32, 32, 29.5, 0, TAU); g.stroke();
  g.fill(new Path2D('M37.5 8.5a11.5 11.5 0 1 0 8.3 17.2A9.2 9.2 0 0 1 37.5 8.5z'));
  g.lineWidth = 2.2; g.stroke(new Path2D('M7 34.5h50')); g.lineWidth = 3.2; g.stroke(new Path2D('M28.5 35L18 57.5M35.5 35L46 57.5')); g.lineWidth = 2.6; g.stroke(new Path2D('M26 41.5h12M22.5 48h19M18 55.5h28'));
  g.restore();
}

function ambienteStudio(renderer) {          // riflessi per ottone e pelle: tramonto basso a destra, cielo viola in alto, finestrini accesi a sinistra
  const s = new THREE.Scene(), box = (w, h, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.background = new THREE.Color(0x1c1016);
  box(16, 5, 7, 1.5, -9, 0xff8a3c, 2.6); box(16, 7, 2, 8, -6, 0x8f6a9c, 1.1); box(3, 9, 9, 3, 4, 0xffc890, 3.2); box(1.2, 8, -8, 2, 5, 0xffb060, 4.5); box(1.2, 8, -9, 2, 1.5, 0xffb060, 3); box(9, 2.2, -1, 9, 6, 0xfff0dc, 3.4); box(18, 10, 0, -9, 0, 0x2a1210, 1);
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, 0.02).texture; p.dispose(); return t;
}

/** Unisce le parti con lo stesso materiale: ogni oggetto costa pochi disegni. */
function fondi(g) {
  g.children.filter((c) => c.isGroup).forEach(fondi); const per = new Map();
  g.children.filter((c) => c.isMesh).forEach((m) => { const k = m.material.uuid + !!m.geometry.attributes.color; if (!per.has(k)) per.set(k, []); per.get(k).push(m); });
  per.forEach((l) => { if (l.length < 2) return; const geo = mergeGeometries(l.map((m) => { m.updateMatrix(); const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) q.deleteAttribute(k); q.applyMatrix4(m.matrix); return q; })); l.forEach((m) => g.remove(m)); g.add(new THREE.Mesh(geo, l[0].material)); });
  return g;
}

export function creaOggetti({ renderer, lite = false }) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60); camera.position.set(0, 0, 10);
  scene.environment = ambienteStudio(renderer);
  const key = new THREE.DirectionalLight(0xffd2a4, 2.1); key.position.set(5, 3, 2); const luna = new THREE.DirectionalLight(0xc9b4e0, 0.9); luna.position.set(-3, 6, 6); scene.add(key, luna);
  const n = (q) => Math.max(10, Math.round(q * (lite ? 0.65 : 1)));

  /* ── materiali ── */
  const grana = tela(256, 256, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 2600; i++) { const x = r() * w, y = r() * h, q = 2 + r() * 5; g.strokeStyle = r() > 0.5 ? 'rgba(30,30,30,.34)' : 'rgba(225,225,225,.26)'; g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, q, q * 0.7, r() * 3, 0, TAU); g.stroke(); } }, false);
  grana.wrapS = grana.wrapT = THREE.RepeatWrapping; grana.repeat.set(3, 2);
  const std = (o) => new THREE.MeshStandardMaterial(o), phy = (o) => new THREE.MeshPhysicalMaterial(o);
  const M = {
    ottone: std({ color: 0xe6b866, metalness: 1, roughness: 0.2, envMapIntensity: 1.35 }),
    ottoneS: std({ color: 0x9c6a2c, metalness: 1, roughness: 0.36, envMapIntensity: 1.1 }),
    pelle: phy({ color: 0x6b3d1e, roughness: 0.5, bumpMap: grana, bumpScale: 1.6, clearcoat: 0.35, clearcoatRoughness: 0.35, envMapIntensity: 0.9 }),
    pelleS: phy({ color: 0x2e120b, roughness: 0.5, bumpMap: grana, bumpScale: 1.2, clearcoat: 0.3, clearcoatRoughness: 0.4 }),
    bordo: phy({ color: 0x6b0d1c, roughness: 0.4, bumpMap: grana, bumpScale: 0.8, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
    filo: std({ color: 0xe9cfa0, roughness: 0.8 }),
    porcellana: phy({ color: 0xf6efe2, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 0.85 }),
    smalto: phy({ color: 0x5e0a16, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 }),
    caffe: std({ color: 0x1d0b05, roughness: 0.08, envMapIntensity: 1.3 }),
  };
  const add = (g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s); g.add(o); return o; };
  const lathe = (p, k = 48) => new THREE.LatheGeometry(p.map((q) => new THREE.Vector2(q[0], q[1])), n(k));
  const cil = (a, b, h, k = 28) => new THREE.CylinderGeometry(a, b, h, n(k));
  const rbox = (w, h, d, r, s = 4) => new RoundedBoxGeometry(w, h, d, s, r);
  const tubo = (pts, r, k = 40, chiuso = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p)), chiuso), n(k), r, 10, chiuso);
  const piastra = (forma, d, b = 0.008) => new THREE.ExtrudeGeometry(forma, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 14 });
  const alone = tela(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,196,120,.75)'); q.addColorStop(0.3, 'rgba(255,160,70,.24)'); q.addColorStop(1, 'rgba(255,130,40,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
  const luceS = (s, o) => { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: alone, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: o })); p.scale.setScalar(s); return p; };

  /* ── valigia ── */
  function valigia() {
    const g = new THREE.Group(), W = 2.1, H = 1.36, D = 0.62;
    add(g, rbox(W, H, D, 0.13, 6), M.pelle);
    add(g, rbox(W + 0.016, H + 0.016, 0.05, 0.02, 3), M.pelleS); add(g, rbox(W + 0.03, H + 0.03, 0.018, 0.008, 2), M.ottone);
    for (const x of [-0.6, 0.6]) {
      add(g, rbox(0.15, H + 0.05, D + 0.05, 0.03, 4), M.pelleS, x);
      for (const q of [-0.062, 0.062]) for (let i = 0; i < 17; i++) add(g, new THREE.CapsuleGeometry(0.005, 0.03, 2, 5), M.filo, x + q, -0.6 + i * 0.075, D / 2 + 0.027);
      const f = new THREE.Shape(); f.moveTo(-0.115, -0.095); f.lineTo(0.115, -0.095); f.lineTo(0.115, 0.095); f.lineTo(-0.115, 0.095); f.closePath(); const h = new THREE.Path(); h.moveTo(-0.08, -0.06); h.lineTo(-0.08, 0.06); h.lineTo(0.08, 0.06); h.lineTo(0.08, -0.06); h.closePath(); f.holes.push(h);
      add(g, piastra(f, 0.018), M.ottone, x, 0.3, D / 2 + 0.03); add(g, cil(0.011, 0.011, 0.2, 10), M.ottone, x, 0.29, D / 2 + 0.058, 0, 0, 0.05); add(g, rbox(0.17, 0.045, 0.02, 0.008, 2), M.pelleS, x, 0.14, D / 2 + 0.032);
    }
    // angoli in pelle scura con borchie, serrature, manico
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { add(g, rbox(0.3, 0.3, 0.24, 0.115, 5), M.pelleS, x * (W / 2 - 0.13), y * (H / 2 - 0.13), z * (D / 2 - 0.1)); if (z > 0) for (const [a, b] of [[0.21, 0.06], [0.06, 0.21], [0.1, 0.1]]) add(g, new THREE.SphereGeometry(0.016, 10, 8), M.ottone, x * (W / 2 - a - 0.02), y * (H / 2 - b - 0.02), D / 2 + 0.018); }
    for (const x of [-0.29, 0.29]) { add(g, rbox(0.17, 0.12, 0.05, 0.014, 3), M.ottone, x, H / 2 - 0.02, D / 2 - 0.02); add(g, cil(0.022, 0.022, 0.03, 16), M.ottoneS, x, H / 2 - 0.03, D / 2 + 0.01, Math.PI / 2); }
    add(g, tubo([[-0.27, H / 2, 0], [-0.26, H / 2 + 0.13, 0], [-0.14, H / 2 + 0.2, 0], [0.14, H / 2 + 0.2, 0], [0.26, H / 2 + 0.13, 0], [0.27, H / 2, 0]], 0.04, 44), M.pelleS);
    for (const x of [-0.27, 0.27]) { add(g, new THREE.TorusGeometry(0.052, 0.014, 10, 22), M.ottone, x, H / 2 + 0.05, 0, 0, Math.PI / 2); add(g, rbox(0.14, 0.035, 0.14, 0.012, 3), M.ottone, x, H / 2 + 0.012, 0); }
    // etichette di viaggio
    const e1 = tela(512, 512, (c) => { c.fillStyle = '#efe2c6'; c.beginPath(); c.arc(256, 256, 250, 0, TAU); c.fill(); c.strokeStyle = '#6b0d1c'; c.lineWidth = 12; c.beginPath(); c.arc(256, 256, 226, 0, TAU); c.stroke(); marchio(c, 256, 200, 96, '#6b0d1c'); c.fillStyle = '#6b0d1c'; c.textAlign = 'center'; c.font = `52px ${EXP}`; c.fillText('NOTTE', 256, 362); c.font = `38px ${EXP}`; c.fillText('EXPRESS', 256, 410); });
    add(g, new THREE.CircleGeometry(0.235, 48), new THREE.MeshStandardMaterial({ map: e1, transparent: true, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -2 }), 0.02, -0.02, D / 2 + 0.004, 0, 0, 0.14);
    const e2 = tela(512, 300, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#26355f'); q.addColorStop(0.6, '#c97b6a'); q.addColorStop(1, '#efb27a'); c.fillStyle = q; c.fillRect(0, 0, w, h); c.fillStyle = '#f3e8d2'; c.beginPath(); c.moveTo(0, 230); c.lineTo(120, 110); c.lineTo(190, 180); c.lineTo(300, 60); c.lineTo(400, 170); c.lineTo(512, 120); c.lineTo(512, 300); c.lineTo(0, 300); c.fill(); c.fillStyle = '#23060b'; c.fillRect(0, 214, w, 86); c.fillStyle = '#f0c67c'; c.font = `66px ${CON}`; c.textAlign = 'center'; c.fillText('ALTABRINA', w / 2, 280); c.strokeStyle = '#f3e8d2'; c.lineWidth = 14; c.strokeRect(7, 7, w - 14, h - 14); });
    add(g, new THREE.PlaneGeometry(0.34, 0.2), new THREE.MeshStandardMaterial({ map: e2, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 }), 0.86, -0.36, D / 2 + 0.004, 0, 0, -0.1);
    return g;
  }

  /* ── lampada ── */
  function lampada() {
    const g = new THREE.Group();
    add(g, lathe([[0, 0], [0.36, 0], [0.37, 0.03], [0.34, 0.055], [0.3, 0.06], [0.27, 0.085], [0.16, 0.11], [0.075, 0.16], [0.055, 0.22], [0.09, 0.26], [0.1, 0.3], [0.07, 0.34], [0.045, 0.38], [0.05, 0.5], [0.085, 0.58], [0.05, 0.66], [0.034, 0.7], [0.034, 0.92], [0.06, 0.94], [0.06, 0.98], [0, 0.98]], 60), M.ottone, 0, -0.9);
    // paralume plissettato: il tessuto è più chiaro vicino alla lampadina
    const pr = [[0.27, 0.72], [0.3, 0.62], [0.36, 0.45], [0.44, 0.27], [0.53, 0.1], [0.56, 0.05]], geo = new THREE.LatheGeometry(pr.map((p) => new THREE.Vector2(...p)), lite ? 144 : 240), p = geo.attributes.position, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), pl = Math.cos(a * 36), k = 1 + pl * 0.016; p.setX(i, x * k); p.setZ(i, z * k); const v = (p.getY(i) - 0.05) / 0.67, l = Math.exp(-Math.pow((v - 0.36) * 2.1, 2)) * (0.86 + 0.14 * pl); col[i * 3] = l * 1.0; col[i * 3 + 1] = l * 0.62 + 0.02; col[i * 3 + 2] = l * 0.26 + 0.005; }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
    const tess = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, color: new THREE.Color(1.75, 1.45, 1.2) }); add(g, geo, tess);
    for (const [r, y, q] of [[0.565, 0.05, 0.013], [0.27, 0.72, 0.012]]) add(g, new THREE.TorusGeometry(r, q, 10, n(70)), M.ottone, 0, y, 0, Math.PI / 2);
    for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU; add(g, new THREE.SphereGeometry(0.0135, 8, 6), M.ottone, Math.cos(a) * 0.563, 0.018, Math.sin(a) * 0.563); }
    add(g, new THREE.SphereGeometry(0.13, 20, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 2.8, 1.5) }), 0, 0.26);
    add(g, lathe([[0, 0], [0.045, 0], [0.03, 0.03], [0.045, 0.06], [0.02, 0.1], [0, 0.11]], 24), M.ottone, 0, 0.72); add(g, cil(0.26, 0.26, 0.012, 40), M.ottone, 0, 0.715);
    for (let i = 0; i < 13; i++) add(g, new THREE.SphereGeometry(0.0105, 8, 6), M.ottone, 0.2, 0.0 - i * 0.027, 0.16); add(g, lathe([[0, 0], [0.02, 0.01], [0.024, 0.04], [0.01, 0.07], [0, 0.07]], 16), M.ottone, 0.2, -0.42, 0.16);
    const s = luceS(3.1, 0.62); s.position.set(0, 0.3, 0); s.renderOrder = -1; g.add(s); const l = new THREE.PointLight(0xffa850, 9, 5, 1.6); l.position.set(0, -0.05, 0.35); g.add(l);
    return g;
  }

  /* ── chiave della cabina con targhetta ── */
  function chiave() {
    const g = new THREE.Group(), k = new THREE.Group(); g.add(k);
    for (const [x, y] of [[-0.15, 0], [0.15, 0], [0, 0.17]]) add(k, new THREE.TorusGeometry(0.13, 0.038, 14, n(36)), M.ottone, x, 0.62 + y, 0);
    add(k, new THREE.SphereGeometry(0.06, 16, 12), M.ottone, 0, 0.66, 0, 0, 0, 0, [1, 1, 0.7]);
    add(k, lathe([[0, 0], [0.05, 0], [0.085, 0.02], [0.085, 0.05], [0.05, 0.07], [0.05, 0.09], [0.07, 0.105], [0.05, 0.125], [0, 0.125]], 26), M.ottone, 0, 0.36);
    add(k, cil(0.042, 0.042, 1.15, 24), M.ottone, 0, -0.2); add(k, new THREE.SphereGeometry(0.044, 16, 10), M.ottone, 0, -0.78);
    const b = new THREE.Shape(); b.moveTo(0, 0); b.lineTo(0.26, 0); b.lineTo(0.26, 0.09); b.lineTo(0.17, 0.09); b.lineTo(0.17, 0.14); b.lineTo(0.26, 0.14); b.lineTo(0.26, 0.3); b.lineTo(0.1, 0.3); b.lineTo(0.1, 0.24); b.lineTo(0, 0.24); b.closePath(); add(k, piastra(b, 0.05, 0.007), M.ottone, 0.02, -0.76, -0.025);
    for (const y of [-0.44, 0.2]) add(k, new THREE.TorusGeometry(0.044, 0.013, 8, 22), M.ottone, 0, y, 0, Math.PI / 2);
    // anello e targhetta di pelle con piastrina numerata
    add(g, new THREE.TorusGeometry(0.17, 0.014, 10, 40), M.ottone, 0.02, 0.95, 0, 0.2, 0.9, 0);
    const t = new THREE.Group(), f = new THREE.Shape(), w = 0.36, h = 0.62, r = 0.12; f.moveTo(-w + r, -h); f.lineTo(w - r, -h); f.quadraticCurveTo(w, -h, w, -h + r); f.lineTo(w, h - 0.2); f.lineTo(0.13, h + 0.06); f.lineTo(-0.13, h + 0.06); f.lineTo(-w, h - 0.2); f.lineTo(-w, -h + r); f.quadraticCurveTo(-w, -h, -w + r, -h);
    const c = new THREE.Path(); c.absarc(0, h - 0.1, 0.055, 0, TAU, true); f.holes.push(c);
    add(t, piastra(f, 0.05, 0.014), M.bordo, 0, 0, -0.025); add(t, new THREE.TorusGeometry(0.062, 0.016, 10, 28), M.ottone, 0, h - 0.1, 0.04); add(t, new THREE.TorusGeometry(0.062, 0.016, 10, 28), M.ottone, 0, h - 0.1, -0.045);
    const tx = tela(512, 640, (q, W, H) => { const l = q.createLinearGradient(0, 0, W, H); l.addColorStop(0, '#f5d596'); l.addColorStop(0.45, '#cf9c4c'); l.addColorStop(0.6, '#e9c27a'); l.addColorStop(1, '#b67f34'); q.fillStyle = l; q.fillRect(0, 0, W, H); q.strokeStyle = '#4a1a0c'; q.lineWidth = 6; q.strokeRect(24, 24, W - 48, H - 48); q.fillStyle = '#3a0a10'; q.textAlign = 'center'; q.font = `64px ${CON}`; q.fillText('CABINA', W / 2, 130); q.font = `330px ${CON}`; q.fillText('21', W / 2, 430); q.font = `38px ${EXP}`; q.fillText('NOTTE', W / 2, 514); q.fillText('EXPRESS', W / 2, 564); });
    const pl = new THREE.Shape(); pl.moveTo(-0.27, -0.34); pl.lineTo(0.27, -0.34); pl.lineTo(0.27, 0.34); pl.lineTo(-0.27, 0.34); pl.closePath(); add(t, piastra(pl, 0.012, 0.006), M.ottone, 0, -0.14, 0.038);
    add(t, new THREE.PlaneGeometry(0.535, 0.67), std({ map: tx, metalness: 0.55, roughness: 0.34, envMapIntensity: 1.1, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.12 }), 0, -0.14, 0.0585);
    for (const x of [-0.24, 0.24]) for (const y of [-0.45, 0.17]) add(t, new THREE.SphereGeometry(0.014, 10, 8), M.ottoneS, x, y, 0.06);
    for (let i = 0; i < 18; i++) for (const s of [-1, 1]) add(t, new THREE.CapsuleGeometry(0.004, 0.026, 2, 5), M.filo, s * 0.325, -0.5 + i * 0.054, 0.042);
    t.position.set(0.62, 0.42, 0.1); t.rotation.set(0.08, -0.2, 0.5); g.add(t); g.userData.tag = t; k.rotation.z = -0.16; k.position.set(-0.08, 0.06, 0);
    return g;
  }

  /* ── biglietto ── */
  function biglietto() {
    const g = new THREE.Group(), W = 2.3, H = 1.08;
    const fronte = tela(1380, 648, (c, w, h) => {
      const foro = () => { c.globalCompositeOperation = 'destination-out'; for (const x of [0, w]) { c.beginPath(); c.arc(x, h / 2, 40, 0, TAU); c.fill(); } for (let i = 0; i < 15; i++) { c.beginPath(); c.arc(w * 0.735, 26 + i * 43, 7, 0, TAU); c.fill(); } c.globalCompositeOperation = 'source-over'; };
      c.fillStyle = '#f0e2c4'; c.fillRect(0, 0, w, h); c.lineWidth = 2; for (let i = 0; i < 26; i++) { c.strokeStyle = 'rgba(150,40,50,.10)'; c.beginPath(); for (let x = 0; x <= w; x += 12) { const y = h * 0.5 + Math.sin(x * 0.012 + i * 0.35) * (60 + i * 9); x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
      c.fillStyle = '#5e0a16'; c.fillRect(0, 0, w, 132); marchio(c, 92, 66, 46, '#f0c67c'); c.fillStyle = '#f6e3bf'; c.textBaseline = 'middle'; c.font = `58px ${EXP}`; c.fillText('NOTTE EXPRESS', 160, 72); c.font = `46px ${CON}`; c.textAlign = 'right'; c.fillText('TRENO NOTTE', w - 60, 72); c.textAlign = 'left';
      c.fillStyle = '#6b3a30'; c.font = `500 30px ${TXT}`; c.fillText('Da', 80, 190); c.fillText('A', 560, 190); c.fillText('Cabina', 1070, 190); c.fillText('Partenza', 80, 420); c.fillText('Arrivo', 560, 420); c.fillText('Carrozza', 1070, 420);
      c.fillStyle = '#26110f'; c.font = `112px ${CON}`; c.fillText('Portomiglio', 78, 268); c.fillText('Altabrina', 558, 268); c.fillText('21', 1068, 268); c.fillStyle = '#7a1a28'; c.font = `124px ${CON}`; c.fillText('19:40', 78, 510); c.fillText('07:12', 558, 510); c.fillText('2', 1068, 510);
      c.strokeStyle = '#7a1a28'; c.lineWidth = 6; c.beginPath(); c.moveTo(440, 268); c.lineTo(520, 268); c.moveTo(500, 252); c.lineTo(522, 268); c.lineTo(500, 284); c.stroke(); c.fillStyle = '#6b3a30'; c.font = `500 24px ${TXT}`; c.fillText('Biglietto dimostrativo', 80, 606); foro();
    });
    const geo = new THREE.PlaneGeometry(W, H, 40, 12), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / W, y = p.getY(i) / H; p.setZ(i, Math.sin(x * 3.1 + 0.4) * 0.11 + x * x * 0.24 + y * x * 0.1); } geo.computeVertexNormals();
    add(g, geo, std({ map: fronte, alphaTest: 0.5, roughness: 0.78, side: THREE.DoubleSide, envMapIntensity: 0.75, emissive: 0xffffff, emissiveMap: fronte, emissiveIntensity: 0.1 }));
    return g;
  }

  /* ── campanello e tazza ── */
  function campanello() {
    const g = new THREE.Group();
    add(g, lathe([[0, 0], [0.5, 0], [0.52, 0.02], [0.52, 0.06], [0.48, 0.09], [0.4, 0.1], [0, 0.1]], 64), M.pelleS, 0, -0.34); add(g, lathe([[0.4, 0.1], [0.42, 0.105], [0.42, 0.13], [0.36, 0.14], [0, 0.14]], 64), M.ottone, 0, -0.34);
    const d = []; for (let i = 0; i <= 22; i++) { const a = (i / 22) * Math.PI / 2; d.push([Math.cos(a) * 0.41 + (i < 3 ? (3 - i) * 0.012 : 0), Math.sin(a) * 0.36]); } add(g, lathe(d, 72), M.ottone, 0, -0.14);
    add(g, lathe([[0.445, 0], [0.45, 0.012], [0.445, 0.024]], 64), M.ottone, 0, -0.145);
    add(g, lathe([[0, 0], [0.05, 0], [0.05, 0.03], [0.026, 0.045], [0.026, 0.1], [0.075, 0.115], [0.085, 0.14], [0.06, 0.165], [0, 0.175]], 36), M.ottone, 0, 0.215);
    return g;
  }
  function tazza() {
    const g = new THREE.Group(), est = [[0, 0], [0.17, 0], [0.18, 0.02], [0.17, 0.045], [0.24, 0.1], [0.33, 0.22], [0.37, 0.36], [0.385, 0.46]], int = [[0.37, 0.46], [0.35, 0.36], [0.3, 0.22], [0.2, 0.1], [0, 0.07]];
    add(g, lathe([[0, 0], [0.3, 0], [0.33, 0.01], [0.5, 0.05], [0.64, 0.09], [0.65, 0.1], [0.63, 0.105], [0.48, 0.07], [0.28, 0.035], [0, 0.03]], 72), M.porcellana, 0, -0.32); add(g, new THREE.TorusGeometry(0.645, 0.009, 8, n(80)), M.ottone, 0, -0.22, 0, Math.PI / 2); add(g, lathe([[0.52, 0.0565], [0.6, 0.0815], [0.6, 0.0935], [0.52, 0.0835]], 72), M.smalto, 0, -0.3195);
    add(g, lathe([...est, ...int], 64), M.porcellana, 0, -0.28); add(g, new THREE.TorusGeometry(0.379, 0.011, 8, n(70)), M.ottone, 0, 0.18, 0, Math.PI / 2);
    add(g, lathe([[0.3615, 0.3], [0.3745, 0.36], [0.3835, 0.42]], 64), M.smalto, 0, -0.28); add(g, new THREE.CircleGeometry(0.345, 48), M.caffe, 0, 0.09, 0, -Math.PI / 2);
    add(g, tubo([[0.36, 0.1, 0], [0.5, 0.14, 0], [0.58, 0.05, 0], [0.52, -0.06, 0], [0.32, -0.09, 0]], 0.028, 36), M.porcellana);
    add(g, cil(0.011, 0.011, 0.5, 10), M.ottone, -0.1, -0.2, 0.5, 0, 0, Math.PI / 2 - 0.08); add(g, new THREE.SphereGeometry(0.07, 16, 10), M.ottone, -0.38, -0.215, 0.5, 0, 0, 0, [1.3, 0.35, 0.8]);
    return g;
  }

  /* ── posizioni a riposo: [x, y, z] in frazioni di mezzo schermo, scala, rotazione ── */
  const DEF = [
    { id: 'valigia', crea: valigia, d: [0.55, -0.43, 0.0, 0.98], m: [0.56, 0.10, -1.4, 0.66], r: [0.12, -0.46, 0.09], car: 0, ph: 0.2 },
    { id: 'chiave', crea: chiave, d: [0.735, 0.29, 1.2, 0.78], m: [0.56, 0.60, 0.2, 0.5], r: [0.05, -0.18, -0.14], car: 1, ph: 1.7 },
    { id: 'campanello', crea: campanello, d: [0.165, -0.72, 1.6, 0.74], m: [-0.68, 0.09, 0.8, 0.44], r: [0.5, 0.0, 0.2], car: 2, ph: 3.1 },
    { id: 'lampada', crea: lampada, d: [0.165, 0.17, 0.2, 0.92], m: [-0.16, 0.37, 0.0, 0.64], r: [0.12, 0.2, -0.1], car: 3, ph: 4.4 },
    { id: 'biglietto', crea: biglietto, d: [0.475, 0.50, -1.0, 0.94], m: [-0.36, 0.66, -0.8, 0.62], r: [-0.12, -0.2, 0.13], car: -1, ph: 5.3 },
    { id: 'tazza', crea: tazza, d: [0.865, -0.60, 1.4, 0.7], m: [0.84, 0.335, 0.6, 0.4], r: [0.46, -0.3, -0.16], car: 3, ph: 2.4 },
  ];
  const lista = DEF.map((o) => { const ext = new THREE.Group(), g = fondi(o.crea()); ext.add(g); scene.add(ext); return { ...o, ext, g, off: V(0, 0, 0), vel: V(0, 0, 0), giro: 0, vg: 0, inc: [0, 0] }; });
  let A = 1; const HH = Math.tan(15 * Math.PI / 180);
  const misura = (w, h) => { A = w / h; camera.aspect = A; camera.updateProjectionMatrix(); }; misura(innerWidth, innerHeight);
  const verticale = () => A < 0.82;
  /** punto dello schermo (-1..1) a profondità z → mondo degli oggetti */
  const punto = (nx, ny, z, out) => out.set(nx * HH * (10 - z) * A, ny * HH * (10 - z), z);
  const P = V(0, 0, 0), Q = V(0, 0, 0);
  const cur = { x: 9, y: 9 };

  /**
   * Aggiorna tutto. h = scorrimento della prima schermata 0..1; vento = 0..1 (la locomotiva li trascina via);
   * discesa(i) = null oppure { p: 0..1, x, y } con il punto dello schermo in cui l'oggetto entra nella carrozza.
   */
  function muovi(t, dt, { h, entra, vento, discesa, pointer, touch }) {
    const v = verticale(), wide = clamp((A - 0.82) / 0.9), kS = v ? 1 : clamp(A / 1.6, 0.62, 1.12);
    cur.x = touch ? 9 : pointer.x; cur.y = touch ? 9 : pointer.y; let visti = 0;
    lista.forEach((o, i) => {
      const b = v ? o.m : o.d, z = b[2], d = discesa?.(i, o), e = clamp((entra - i * 0.09) / 0.5), ee = 1 - Math.pow(1 - e, 3);
      const prof = 1 + z * 0.35;                                 // chi è più vicino si muove di più
      let x = b[0], y = b[1] + h * 0.30 * prof - (1 - ee) * 1.6, s = b[3] * kS, rx = o.r[0], ry = o.r[1], rz = o.r[2];
      x += Math.sin(t * 0.5 + o.ph) * 0.010 - pointer.sx * 0.018 * prof; y += Math.sin(t * 0.72 + o.ph * 1.3) * 0.022 - pointer.sy * 0.022 * prof;
      rx += Math.sin(t * 0.6 + o.ph) * 0.07 + pointer.sy * -0.10 + (1 - ee) * 1.2; ry += Math.sin(t * 0.43 + o.ph * 2) * 0.13 + pointer.sx * 0.20 + h * (i % 2 ? 0.5 : -0.4); rz += Math.sin(t * 0.52 + o.ph) * 0.035;
      if (vento > 0) { const w = clamp((vento - (0.5 - b[0] * 0.5) * 0.35 * (v ? 0 : 1) - i * 0.03) / 0.6), q = w * w; x -= q * 3.1; y += Math.sin(w * 5 + o.ph) * 0.16 * w; rz += q * 4 * (i % 2 ? 1 : -1); ry += q * 3; }
      let vis = vento < 1;
      if (d) { vis = d.p > 0 && d.p < 1; const q = d.p, cala = q < 0.72 ? 1 - Math.pow(1 - q / 0.72, 3) : 1, dentro = clamp((q - 0.7) / 0.3); x = d.x + (1 - cala) * 0.10; y = d.y + (1 - cala) * 1.5 + (1 - dentro) * d.alto; s = d.s * (1 - dentro * dentro); rx = o.r[0] + (1 - cala) * 1.4; ry = o.r[1] + (1 - q) * 3.4; rz = o.r[2] * (1 - cala); }
      // la mano li sposta: molla attorno al punto di riposo
      punto(x, y, z, P); Q.copy(P).add(o.off).project(camera); const dx = (Q.x - cur.x) * A, dy = Q.y - cur.y, r = Math.hypot(dx, dy), R = 0.42;
      if (!d && r < R && r > 0.001) { const f = (1 - r / R) * 9 * dt; o.vel.x += (dx / r) * f; o.vel.y += (dy / r) * f; o.vg += f * 0.5; }
      o.vel.addScaledVector(o.off, -26 * dt).multiplyScalar(Math.exp(-3.4 * dt)); o.off.addScaledVector(o.vel, dt); o.vg *= Math.exp(-1.7 * dt); o.giro += o.vg * dt; o.giro *= Math.exp(-0.35 * dt);
      o.ext.visible = vis && s > 0.004; if (!o.ext.visible) return; visti++;
      o.ext.position.copy(P); if (!d) o.ext.position.add(o.off); o.ext.scale.setScalar(s); o.g.rotation.set(rx + o.off.y * 0.35, ry + o.giro * TAU * 0.5 - o.off.x * 0.4, rz - o.off.x * 0.2);
      if (o.g.userData.tag) o.g.userData.tag.rotation.z = 0.5 + Math.sin(t * 1.1) * 0.06 - o.vel.x * 0.12;
    });
    return visti;
  }
  /** Tocco: spinge e fa girare l'oggetto sotto il dito. Coordinate -1..1. */
  function tocca(nx, ny) {
    let m = null, md = 0.3; lista.forEach((o) => { if (!o.ext.visible) return; Q.copy(o.ext.position).project(camera); const r = Math.hypot((Q.x - nx) * A, Q.y - ny); if (r < md) { md = r; m = o; } });
    if (!m) return null; m.vg += 2.3; m.vel.y += 1.6; m.vel.x += (Q.x - nx) * 3; return m.id;
  }
  return { scene, camera, lista, muovi, tocca, misura };
}
