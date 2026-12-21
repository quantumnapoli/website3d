// Pezzi di scenografia costruiti con cura: edifici con finestre e imposte, abeti con rami, lanterne, barche, terreni a rilievo.
// Tutto procedurale (nessun file), con UV in metri così le texture PBR hanno la scala giusta.
import * as THREE from 'three';
import { mergeGeometries } from './vendor/three-addons/utils/BufferGeometryUtils.js';
import { rng } from './world.js';

/** Scatola con UV proporzionate alle dimensioni: `tile` = metri che coprono una ripetizione della texture. */
export function boxUV(w, h, d, tile = 2.5) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  // l'ordine delle facce di BoxGeometry: +x, -x, +y, -y, +z, -z (4 vertici ciascuna)
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) {
    const k = f * 4 + i;
    uv.setXY(k, uv.getX(k) * dims[f][0] / tile, uv.getY(k) * dims[f][1] / tile);
  }
  return g;
}
const at = (g, x, y, z) => { g.translate(x, y, z); return g; };

/** Copia di un set PBR con ripetizione propria (la sorgente dell'immagine resta condivisa). */
export function rep(set, rx, ry = rx) {
  const out = {};
  for (const k of ['map', 'normalMap', 'roughnessMap']) { if (!set[k]) continue; const t = set[k].clone(); t.repeat.set(rx, ry); t.needsUpdate = true; out[k] = t; }
  return out;
}

/** Fonde le geometrie di ogni materiale e poi i materiali in un'unica geometria con i gruppi (per InstancedMesh a più materiali). */
function mergeByMaterial(lists) {
  const parts = lists.map((l) => (l.length ? mergeGeometries(l.map((g) => (g.index ? g.toNonIndexed() : g))) : null));
  const present = parts.filter(Boolean);
  const ids = parts.map((p, i) => (p ? i : -1)).filter((i) => i >= 0);
  const merged = mergeGeometries(present, true);
  // rimappa gli indici dei gruppi sui materiali reali
  merged.groups.forEach((gr, k) => { gr.materialIndex = ids[k]; });
  return merged;
}

/**
 * Casa mediterranea. Materiali: 0 intonaco, 1 vetro/vano scuro, 2 legno (imposte, porta), 3 tegole.
 * variant: 0 cubo a tetto piatto con parapetto, 1 due volumi con terrazza, 2 tetto a padiglione di tegole.
 */
export function houseGeometry(variant, w, h, d, rand) {
  const plaster = [], glass = [], wood = [], tile = [];
  plaster.push(at(boxUV(w, h, d), 0, h / 2, 0));
  const win = (x, y, z, ry, sw = 0.5, sh = 0.75) => {
    const mk = (g) => { g.rotateY(ry); g.translate(x, y, z); return g; };
    // vano scuro incassato, cornice di pietra sopra e sotto, imposte aperte ai lati
    const nx = Math.sin(ry) * 0.0, nz = Math.cos(ry);
    glass.push(mk(at(new THREE.BoxGeometry(sw, sh, 0.06), 0, 0, 0.0)));
    plaster.push(mk(at(boxUV(sw + 0.22, 0.09, 0.16, 1), 0, sh / 2 + 0.07, 0.04)));
    plaster.push(mk(at(boxUV(sw + 0.3, 0.07, 0.22, 1), 0, -sh / 2 - 0.06, 0.06)));
    for (const s of [-1, 1]) wood.push(mk(at(boxUV(0.05, sh, sw * 0.5, 0.6), s * (sw / 2 + 0.07), 0, 0.09)));
  };
  // finestre sulla facciata (+z) e sui fianchi
  const cols = Math.max(1, Math.floor(w / 1.5)), rows = Math.max(1, Math.floor(h / 1.6));
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (r === 0 && c === Math.floor(cols / 2) && rand() < 0.8) continue; // al piano terra uno spazio è per la porta
    if (rand() < 0.18) continue;
    const x = -w / 2 + (c + 0.5) * (w / cols), y = 0.9 + r * 1.5;
    win(x, y, d / 2 + 0.01, 0, 0.42 + rand() * 0.16, 0.7 + rand() * 0.15);
  }
  if (rand() < 0.7) win(w / 2 + 0.01, 1.7, 0.0, Math.PI / 2, 0.42, 0.72);
  if (rand() < 0.7) win(-w / 2 - 0.01, 1.7, 0.0, -Math.PI / 2, 0.42, 0.72);
  // porta di legno ad arco, con soglia
  const doorX = -w / 2 + (Math.floor(cols / 2) + 0.5) * (w / cols);
  wood.push(at(boxUV(0.78, 1.7, 0.1, 0.8), doorX, 0.85, d / 2 + 0.03));
  plaster.push(at(boxUV(1.0, 0.1, 0.4, 1), doorX, 0.05, d / 2 + 0.12));
  // copertura
  if (variant === 2) {
    const roofH = Math.min(w, d) * 0.28 + 0.4;
    const roof = new THREE.ConeGeometry(Math.hypot(w, d) * 0.5 + 0.35, roofH, 4, 1, false);
    roof.rotateY(Math.PI / 4);
    roof.scale(w / Math.hypot(w, d) * 1.0 + 0.0, 1, d / Math.hypot(w, d) * 1.0);
    roof.scale(1.0, 1, 1);
    roof.translate(0, h + roofH / 2, 0);
    const uv = roof.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 3);
    tile.push(roof);
  } else {
    plaster.push(at(boxUV(w + 0.16, 0.14, d + 0.16, 1.5), 0, h + 0.07, 0));
    // parapetto
    const t = 0.1, ph = 0.38;
    plaster.push(at(boxUV(w + 0.16, ph, t), 0, h + 0.14 + ph / 2, d / 2 + 0.03));
    plaster.push(at(boxUV(w + 0.16, ph, t), 0, h + 0.14 + ph / 2, -d / 2 - 0.03));
    plaster.push(at(boxUV(t, ph, d + 0.16), w / 2 + 0.03, h + 0.14 + ph / 2, 0));
    plaster.push(at(boxUV(t, ph, d + 0.16), -w / 2 - 0.03, h + 0.14 + ph / 2, 0));
    if (variant === 1) {
      // secondo volume più piccolo e un camino
      const w2 = w * 0.55, d2 = d * 0.55, h2 = 1.3 + rand() * 0.6;
      plaster.push(at(boxUV(w2, h2, d2), (rand() - 0.5) * (w - w2) * 0.8, h + 0.14 + h2 / 2, (rand() - 0.5) * (d - d2) * 0.8));
    }
    plaster.push(at(boxUV(0.34, 0.9, 0.34, 1), w * 0.3, h + 0.5, -d * 0.2));
  }
  return mergeByMaterial([plaster, glass, wood, tile]);
}

/** Cupola con tamburo e lanterna, per la basilica e le chiese minori. */
export function domeGeometry(r) {
  const parts = [];
  const lathe = new THREE.LatheGeometry([
    new THREE.Vector2(r, 0), new THREE.Vector2(r * 1.02, r * 0.1), new THREE.Vector2(r * 0.97, r * 0.3), new THREE.Vector2(r * 0.8, r * 0.62),
    new THREE.Vector2(r * 0.5, r * 0.88), new THREE.Vector2(r * 0.18, r * 1.04), new THREE.Vector2(r * 0.05, r * 1.12),
  ], 40);
  parts.push(lathe);
  const lantern = new THREE.CylinderGeometry(r * 0.12, r * 0.14, r * 0.3, 10); lantern.translate(0, r * 1.2, 0); parts.push(lantern);
  return mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
}

/** Abete con tiers di rami cadenti, tronco e vertici sfalsati. Gruppi: 0 corteccia, 1 aghi. */
export function pineGeometry(seed = 5, tiers = 8) {
  const r = rng(seed);
  const trunk = new THREE.CylinderGeometry(0.16, 0.3, 2.4, 8); trunk.translate(0, 1.2, 0);
  const needles = [];
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const rad = 2.0 * (1 - t * 0.82) + 0.15, hgt = 1.9 - t * 0.7;
    const c = new THREE.ConeGeometry(rad, hgt, 14, 3, true);
    const p = c.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k), y = p.getY(k), z = p.getZ(k);
      const a = Math.atan2(z, x), ring = Math.hypot(x, z);
      const lobe = 1 + Math.sin(a * 9 + i * 2.1) * 0.13 + (r() - 0.5) * 0.12;
      const droop = ring / rad * 0.35;           // le punte dei rami scendono
      p.setXYZ(k, x * lobe, y - droop * (1 - (y / hgt + 0.5)) * 0.0 - (ring / rad) * 0.18, z * lobe);
    }
    c.translate(0, 1.6 + i * 1.02 * (1 - t * 0.28), 0);
    needles.push(c);
  }
  const top = new THREE.ConeGeometry(0.22, 1.1, 8); top.translate(0, 1.6 + tiers * 0.8 + 0.5, 0); needles.push(top);
  const nm = mergeGeometries(needles.map((g) => (g.index ? g.toNonIndexed() : g)));
  const tr = trunk.toNonIndexed();
  const merged = mergeGeometries([tr, nm], true);
  merged.computeVertexNormals();
  return merged;
}

/** Lanterna da strada: palo di ferro, gabbia e vetro emissivo. Restituisce il gruppo e il materiale del vetro (per farlo respirare). */
export function lanternPost(height = 2.6) {
  const g = new THREE.Group();
  const iron = new THREE.MeshStandardMaterial({ color: 0x1b1b1e, roughness: 0.45, metalness: 0.85 });
  const glass = new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffa24a, emissiveIntensity: 5, roughness: 0.3, transparent: true, opacity: 0.95 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.5, 10), iron); base.position.y = 0.25; g.add(base);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, height, 10), iron); post.position.y = height / 2; g.add(post);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 8, 16), iron); collar.rotation.x = Math.PI / 2; collar.position.y = height * 0.72; g.add(collar);
  const lamp = new THREE.Group(); lamp.position.y = height + 0.18; g.add(lamp);
  lamp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.12, 0.34, 6, 1, true), glass));
  const capTop = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.2, 6), iron); capTop.position.y = 0.27; lamp.add(capTop);
  const capBot = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.05, 6), iron); capBot.position.y = -0.19; lamp.add(capBot);
  for (let i = 0; i < 6; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.36, 0.018), iron);
    const a = (i / 6) * Math.PI * 2; bar.position.set(Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15); bar.rotation.z = Math.cos(a) * -0.18; bar.rotation.x = Math.sin(a) * 0.18;
    lamp.add(bar);
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 12), iron); ring.position.y = 0.4; lamp.add(ring);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  return { group: g, glass, lampY: height + 0.18 };
}

/** Barca da pesca: scafo a chiglia, due fiancate, albero e vela raccolta. */
export function boatGeometry() {
  const hull = [];
  const shape = new THREE.Shape();
  shape.moveTo(-2.6, 0.55); shape.quadraticCurveTo(-2.0, -0.15, 0, -0.28); shape.quadraticCurveTo(2.0, -0.15, 2.9, 0.75);
  shape.lineTo(2.9, 0.62); shape.quadraticCurveTo(2.0, -0.02, 0, -0.17); shape.quadraticCurveTo(-2.0, -0.02, -2.6, 0.43); shape.closePath();
  const side = new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: false, curveSegments: 12 });
  const s1 = side.clone(); s1.translate(0, 0, 0.62); hull.push(s1);
  const s2 = side.clone(); s2.translate(0, 0, -0.66); hull.push(s2);
  const bottom = new THREE.PlaneGeometry(5.2, 1.28, 8, 1); bottom.rotateX(-Math.PI / 2); bottom.translate(0.2, -0.2, 0);
  const bp = bottom.attributes.position; for (let i = 0; i < bp.count; i++) { const x = bp.getX(i); bp.setY(i, bp.getY(i) + Math.abs(x) * 0.06); } hull.push(bottom);
  const deck = new THREE.BoxGeometry(5, 0.05, 1.3); deck.translate(0.2, 0.35, 0); hull.push(deck);
  const mast = new THREE.CylinderGeometry(0.05, 0.07, 3.6, 8); mast.translate(0.3, 2.1, 0); hull.push(mast);
  const boom = new THREE.CylinderGeometry(0.035, 0.035, 2.4, 6); boom.rotateZ(Math.PI / 2); boom.translate(-0.8, 1.2, 0); hull.push(boom);
  return mergeGeometries(hull.map((g) => (g.index ? g.toNonIndexed() : g)));
}

/** Rumore di valore 2D semplice e continuo, per i rilievi del terreno. */
export function heightNoise(seed = 1) {
  const h = (ix, iy) => { let n = (ix * 374761393 + iy * 668265263 + seed * 2147483647) | 0; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
  const v = (x, y) => { const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); return (h(x0, y0) * (1 - sx) + h(x0 + 1, y0) * sx) * (1 - sy) + (h(x0, y0 + 1) * (1 - sx) + h(x0 + 1, y0 + 1) * sx) * sy; };
  return (x, y, oct = 4) => { let a = 0.5, s = 0, f = 1; for (let i = 0; i < oct; i++) { s += a * v(x * f, y * f); a *= 0.5; f *= 2; } return s; };
}
