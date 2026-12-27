// Geometry system: primitive lavorate (smussi, raccordi, archi) e utility di fusione.
// Niente primitive "nude": ogni volume ha bordi arrotondati che catturano la luce.
import * as THREE from 'three';

const cache = new Map();
/** Riutilizzo delle geometrie: stessa chiave → stessa istanza. */
export function cached(key, make) {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
}

/**
 * Box con spigoli raccordati (raggio r) a partire da un BoxGeometry suddiviso:
 * ogni vertice viene riportato sulla superficie arrotondata e la normale segue il raccordo.
 */
export function roundedBox(w = 1, h = 1, d = 1, r = 0.05, s = 3) {
  return cached(`rb:${w}:${h}:${d}:${r}:${s}`, () => {
    r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4);
    const seg = s * 2 + 1;
    const g = new THREE.BoxGeometry(w, h, d, seg, seg, seg);
    const pos = g.attributes.position, nor = g.attributes.normal;
    const hw = w / 2 - r, hh = h / 2 - r, hd = d / 2 - r;
    const v = new THREE.Vector3(), inner = new THREE.Vector3(), n = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      // i vertici interni della suddivisione vengono spinti verso gli spigoli: il raccordo usa tutti i segmenti
      const remap = (x, half, full) => {
        const a = Math.abs(x) / full; // 0..1 dal centro alla faccia
        const k = s / seg; // quota dei segmenti dedicata al raccordo
        let y;
        if (a <= 1 - 2 * k) y = (a / (1 - 2 * k)) * half; else y = half + ((a - (1 - 2 * k)) / (2 * k)) * (full - half);
        return Math.sign(x) * y;
      };
      v.x = remap(v.x, hw, w / 2); v.y = remap(v.y, hh, h / 2); v.z = remap(v.z, hd, d / 2);
      inner.set(THREE.MathUtils.clamp(v.x, -hw, hw), THREE.MathUtils.clamp(v.y, -hh, hh), THREE.MathUtils.clamp(v.z, -hd, hd));
      n.subVectors(v, inner);
      if (n.lengthSq() < 1e-12) n.fromBufferAttribute(nor, i); else n.normalize();
      v.copy(inner).addScaledVector(n, r);
      pos.setXYZ(i, v.x, v.y, v.z);
      nor.setXYZ(i, n.x, n.y, n.z);
    }
    g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  });
}

/** Forma rettangolare con angoli raccordati (per ExtrudeGeometry/ShapeGeometry). */
export function roundedRectShape(w, h, r, shape = new THREE.Shape(), cx = 0, cy = 0) {
  const x = cx - w / 2, y = cy - h / 2;
  r = Math.min(r, w / 2, h / 2);
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y); shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r); shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h); shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r); shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

/** Lastra estrusa con smusso: pannelli, piani, ante. Profondità lungo z, centrata. */
export function slab(w, h, d, { r = 0.02, bevel = 0.01, bevelSegments = 3, curveSegments = 6 } = {}) {
  return cached(`slab:${w}:${h}:${d}:${r}:${bevel}`, () => {
    const b = Math.min(bevel, d / 2 - 1e-4);
    const g = new THREE.ExtrudeGeometry(roundedRectShape(w - b * 2, h - b * 2, Math.max(0.0001, r - b)), {
      depth: d - b * 2, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments, curveSegments,
    });
    g.translate(0, 0, -(d - b * 2) / 2);
    remapUV(g, w, h);
    g.computeVertexNormals();
    return g;
  });
}

/** UV planari in metri (x,y) per le facce frontali delle estrusioni: le texture non si deformano. */
export function remapUV(g, w = 1, h = 1) {
  const pos = g.attributes.position, nor = g.attributes.normal;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const nx = Math.abs(nor ? nor.getX(i) : 0), ny = Math.abs(nor ? nor.getY(i) : 0);
    if (nx > 0.7) { uv[i * 2] = z / w + 0.5; uv[i * 2 + 1] = y / h + 0.5; }
    else if (ny > 0.7) { uv[i * 2] = x / w + 0.5; uv[i * 2 + 1] = z / h + 0.5; }
    else { uv[i * 2] = x / w + 0.5; uv[i * 2 + 1] = y / h + 0.5; }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

/** Profilo d'arco (porta, finestra, portale): rettangolo con lunetta, eventualmente forato. */
export function archShape(w, h, { hole = null } = {}) {
  const s = new THREE.Shape();
  const r = w / 2;
  s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r);
  s.absarc(0, h - r, r, 0, Math.PI, false);
  s.lineTo(-r, 0);
  if (hole) {
    const hr = hole.w / 2;
    const p = new THREE.Path();
    p.moveTo(-hr, hole.y ?? 0); p.lineTo(-hr, hole.h - hr);
    p.absarc(0, hole.h - hr, hr, Math.PI, 0, true);
    p.lineTo(hr, hole.y ?? 0); p.lineTo(-hr, hole.y ?? 0);
    s.holes.push(p);
  }
  return s;
}

/** Parete con varco ad arco: larghezza W, altezza H, spessore D; varco w×h centrato in x0. */
export function archWall(W, H, D, w, h, { x0 = 0, bevel = 0.02 } = {}) {
  return cached(`aw:${W}:${H}:${D}:${w}:${h}:${x0}`, () => {
    const s = new THREE.Shape();
    s.moveTo(-W / 2, 0); s.lineTo(W / 2, 0); s.lineTo(W / 2, H); s.lineTo(-W / 2, H); s.lineTo(-W / 2, 0);
    const r = w / 2;
    const p = new THREE.Path();
    p.moveTo(x0 - r, 0.0001); p.lineTo(x0 - r, h - r);
    p.absarc(x0, h - r, r, Math.PI, 0, true);
    p.lineTo(x0 + r, 0.0001); p.lineTo(x0 - r, 0.0001);
    s.holes.push(p);
    const g = new THREE.ExtrudeGeometry(s, { depth: D - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 32 });
    g.translate(0, 0, -(D - bevel * 2) / 2);
    remapUV(g, 4, 4);
    g.computeVertexNormals();
    return g;
  });
}

/** Fusione di geometrie non indicizzate o indicizzate con gli stessi attributi (position, normal, uv). */
export function merge(geos) {
  const attrs = ['position', 'normal', 'uv'];
  const parts = geos.map((g) => (g.index ? g.toNonIndexed() : g));
  const out = new THREE.BufferGeometry();
  attrs.forEach((name) => {
    if (!parts.every((g) => g.attributes[name])) return;
    const size = parts[0].attributes[name].itemSize;
    const total = parts.reduce((s, g) => s + g.attributes[name].count * size, 0);
    const arr = new Float32Array(total);
    let o = 0;
    parts.forEach((g) => { arr.set(g.attributes[name].array, o); o += g.attributes[name].array.length; });
    out.setAttribute(name, new THREE.BufferAttribute(arr, size));
  });
  out.computeBoundingBox(); out.computeBoundingSphere();
  return out;
}

/** Applica una trasformazione a una copia della geometria (per comporre pezzi prima del merge). */
export function placed(geo, { pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1] } = {}) {
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...scale),
  );
  return geo.clone().applyMatrix4(m);
}

/** Tubo morbido lungo una curva (cavi, corrimano, scivoli) con raggio costante. */
export function tube(points, radius = 0.03, { segments = 64, radial = 10, closed = false } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => (p.isVector3 ? p : new THREE.Vector3(...p))), closed, 'centripetal');
  return new THREE.TubeGeometry(curve, segments, radius, radial, closed);
}

/** Pivot: un gruppo posizionato sulla cerniera, così la rotazione avviene attorno al punto corretto. */
export function hinge(parent, [x, y, z] = [0, 0, 0]) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
