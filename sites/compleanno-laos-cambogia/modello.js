// Il tuk-tuk e i bagagli, scolpiti in codice. x = avanti, y = su, ruote a terra a y = 0.
import { THREE } from './_shared/engine/core.js';

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
const sstep = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// normali morbide sotto l'angolo dato, spigolo vivo sopra: le carrozzerie smettono di sembrare sfaccettate
export function smoothNormals(geo, angle = 0.75) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const pos = g.attributes.position, n = pos.count, limit = Math.cos(angle);
  const faces = [], map = new Map(), keys = [];
  const a = V(0, 0), b = V(0, 0), c = V(0, 0);
  for (let i = 0; i < n; i += 3) {
    a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2);
    const f = b.clone().sub(a).cross(c.clone().sub(a));
    f.unit = f.clone().normalize();
    faces.push(f);
    [a, b, c].forEach((p, k) => {
      const key = `${Math.round(p.x * 2e3)},${Math.round(p.y * 2e3)},${Math.round(p.z * 2e3)}`;
      keys[i + k] = key;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(f);
    });
  }
  const out = new Float32Array(n * 3), sum = V(0, 0);
  for (let i = 0; i < n; i++) {
    const own = faces[(i / 3) | 0];
    sum.set(0, 0, 0);
    map.get(keys[i]).forEach((f) => { if (f.unit.dot(own.unit) > limit) sum.add(f); });
    sum.normalize().toArray(out, i * 3);
  }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3));
  return g;
}

// profilo laterale estruso in larghezza, con spigoli stondati ed eventuale rastremazione
function slab(shape, width, bevel = 0.06, warp, seg = 14) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: width - bevel * 2, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: seg < 8 ? 2 : 4, curveSegments: seg, steps: warp ? 8 : 1 });
  g.translate(0, 0, -(width - bevel * 2) / 2);
  if (warp) {
    const p = g.attributes.position, v = V(0, 0);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); warp(v); p.setXYZ(i, v.x, v.y, v.z); }
  }
  return smoothNormals(g);
}
export function rounded(w, h, d, r = 0.08, bevel = Math.min(r, d / 3)) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2;
  r = Math.min(r, x - 0.001, y - 0.001);
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r);
  s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y);
  s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  return slab(s, d, bevel, null, Math.max(w, h, d) > 0.7 ? 7 : 3);
}
const lathe = (pts, seg = 56) => smoothNormals(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg), 0.6);
const tube = (pts, r = 0.03, closed = false, tension = 0.5) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed, 'catmullrom', tension), Math.max(12, pts.length * 9), r, 12, closed);

function grain(size, draw, repeat = 1) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat);
  return t;
}
// grana della pelle e trama del tessuto: servono nello zoom ravvicinato
const hide = grain(256, (x, s) => {
  x.fillStyle = '#808080'; x.fillRect(0, 0, s, s);
  for (let i = 0; i < 2600; i++) { const v = 90 + Math.random() * 80; x.strokeStyle = `rgba(${v},${v},${v},.5)`; x.beginPath(); x.arc(Math.random() * s, Math.random() * s, 1 + Math.random() * 4, 0, TAU); x.stroke(); }
}, 3);
const weave = grain(64, (x, s) => {
  x.fillStyle = '#777'; x.fillRect(0, 0, s, s);
  for (let i = 0; i < s; i += 8) { x.fillStyle = '#aaa'; x.fillRect(i, 0, 4, s); x.fillStyle = 'rgba(60,60,60,.5)'; x.fillRect(0, i, s, 4); }
}, 9);

const phys = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.4, ...o });
export const M = {
  paint: phys(0x07604c, { roughness: 0.32, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.04 }),
  cream: phys(0xf6e8c8, { roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.08 }),
  red: phys(0xd9341f, { roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.06 }),
  chrome: phys(0xffffff, { metalness: 1, roughness: 0.06, side: THREE.DoubleSide }),
  brass: phys(0xe2a63c, { metalness: 1, roughness: 0.2 }),
  steel: phys(0x6d7274, { metalness: 0.9, roughness: 0.42 }),
  rubber: phys(0x141416, { roughness: 0.82 }),
  black: phys(0x0c0d0e, { roughness: 0.5 }),
  leather: phys(0xa63a1c, { roughness: 0.52, bumpMap: hide, bumpScale: 1.2, sheen: 0.4, sheenColor: new THREE.Color(0xff9a66) }),
  canvas: phys(0xf3e3bd, { roughness: 0.95, bumpMap: weave, bumpScale: 0.8 }),
  glass: phys(0xffffff, { roughness: 0.02, transparent: true, opacity: 0.16, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide }),
  lamp: phys(0xfff3cf, { emissive: 0xffd787, emissiveIntensity: 1.1, roughness: 0.15, clearcoat: 1 }),
  bulb: phys(0xffe3a0, { emissive: 0xffb733, emissiveIntensity: 2.2 }),
  amber: phys(0xff8a1c, { emissive: 0xff5a00, emissiveIntensity: 0.5, roughness: 0.2, clearcoat: 1 }),
  tail: phys(0xd4150c, { emissive: 0xaa0500, emissiveIntensity: 0.7, roughness: 0.2, clearcoat: 1 }),
};

const mesh = (parent, geo, mat, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
};

// unisce le mesh per materiale: da centinaia di draw call a poche decine
export function bake(group) {
  group.updateMatrixWorld(true);
  const inv = group.matrixWorld.clone().invert(), sets = new Map();
  group.traverse((o) => {
    if (!o.isMesh) return;
    const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(inv.clone().multiply(o.matrixWorld));
    const k = o.material.uuid + o.castShadow;
    if (!sets.has(k)) sets.set(k, { mat: o.material, cast: o.castShadow, list: [] });
    sets.get(k).list.push(g);
  });
  group.clear();
  sets.forEach(({ mat, cast, list }) => {
    const out = new THREE.BufferGeometry(), total = list.reduce((n, g) => n + g.attributes.position.count, 0);
    [['position', 3], ['normal', 3], ['uv', 2]].forEach(([name, size]) => {
      const arr = new Float32Array(total * size); let at = 0;
      list.forEach((g) => { if (g.attributes[name]) arr.set(g.attributes[name].array, at); at += g.attributes.position.count * size; });
      out.setAttribute(name, new THREE.BufferAttribute(arr, size));
    });
    const m = new THREE.Mesh(out, mat); m.castShadow = cast; m.receiveShadow = true; group.add(m);
  });
  return group;
}

// altezza e larghezza del portapacchi: il gioco impila da qui
export const RACK = { x: -0.28, y: 2.86, w: 2.3 };

export function buildTuktuk() {
  const root = new THREE.Group(), parts = {};
  const part = (name, out) => { const g = new THREE.Group(); g.userData.out = V(...out); parts[name] = g; root.add(g); return g; };

  // ── telaio ──
  const chassis = part('telaio', [0, -0.12, 0]);
  mesh(chassis, rounded(2.9, 0.1, 1.02, 0.04), M.black, -0.2, 0.5, 0);
  [-0.5, 0.5].forEach((z) => mesh(chassis, tube([V(-1.75, 0.5, z), V(-0.4, 0.44, z), V(0.9, 0.5, z * 0.7), V(1.2, 0.72, z * 0.3)], 0.045), M.steel));
  for (let i = 0; i < 9; i++) mesh(chassis, rounded(0.045, 0.03, 0.96, 0.012), M.rubber, -0.3 + i * 0.1, 0.57, 0);
  mesh(chassis, rounded(0.6, 0.3, 0.55, 0.08), M.steel, -1.2, 0.42, 0);
  for (let i = 0; i < 6; i++) mesh(chassis, rounded(0.03, 0.34, 0.6, 0.01), M.steel, -1.42 + i * 0.09, 0.42, 0);
  mesh(chassis, tube([V(-1.1, 0.36, 0.34), V(-1.6, 0.33, 0.4), V(-2.02, 0.36, 0.4)], 0.05), M.chrome);

  // ── carrozzeria posteriore ──
  const body = part('carrozzeria', [-0.75, 0.15, 0]);
  const tub = new THREE.Shape();
  tub.moveTo(-1.72, 0.52); tub.bezierCurveTo(-1.98, 0.62, -2.02, 1.0, -1.93, 1.24); tub.bezierCurveTo(-1.9, 1.36, -1.8, 1.38, -1.68, 1.36);
  tub.lineTo(-0.78, 1.24); tub.bezierCurveTo(-0.55, 1.21, -0.52, 1.05, -0.5, 0.9); tub.bezierCurveTo(-0.48, 0.68, -0.4, 0.62, -0.2, 0.61);
  tub.lineTo(0.5, 0.61); tub.bezierCurveTo(0.6, 0.6, 0.6, 0.5, 0.5, 0.48); tub.lineTo(-1.5, 0.47); tub.closePath();
  mesh(body, slab(tub, 1.36, 0.075), M.paint);
  // fascia crema e filetto d'ottone
  [-1, 1].forEach((s) => {
    mesh(body, tube([V(-1.95, 1.0, 0.69 * s), V(-1.3, 0.97, 0.695 * s), V(-0.7, 0.94, 0.695 * s), V(-0.53, 0.9, 0.69 * s)], 0.018), M.brass);
    // parafanghi
    const arch = new THREE.Shape();
    arch.absarc(0, 0, 0.56, Math.PI * 0.03, Math.PI * 0.97, false); arch.absarc(0, 0, 0.47, Math.PI * 0.97, Math.PI * 0.03, true);
    mesh(body, slab(arch, 0.36, 0.035), M.cream, -1.18, 0.46, 0.83 * s);
    // corrimano
    mesh(body, tube([V(-1.84, 1.34, 0.63 * s), V(-1.8, 1.62, 0.66 * s), V(-1.3, 1.66, 0.67 * s), V(-0.85, 1.58, 0.67 * s), V(-0.72, 1.24, 0.65 * s)], 0.026), M.chrome);
    mesh(body, new THREE.SphereGeometry(0.075, 24, 16), M.tail, -1.99, 1.08, 0.5 * s).scale.x = 0.55;
    mesh(body, new THREE.TorusGeometry(0.078, 0.014, 10, 32), M.chrome, -1.99, 1.08, 0.5 * s).rotation.y = Math.PI / 2;
  });
  mesh(body, tube([V(-2.0, 0.55, -0.72), V(-2.1, 0.55, -0.4), V(-2.12, 0.55, 0.4), V(-2.0, 0.55, 0.72)], 0.04), M.chrome);

  // ── sedili in pelle a cannelloni ──
  const seats = part('sedili', [-0.35, 0.72, 0]);
  const ribs = (x0, y0, x1, y1, r, width, n) => {
    for (let i = 0; i < n; i++) {
      const w = width / n;
      const m = mesh(seats, new THREE.CapsuleGeometry(r, Math.hypot(x1 - x0, y1 - y0) - r, 6, 18), M.leather, (x0 + x1) / 2, (y0 + y1) / 2, -width / 2 + w * (i + 0.5));
      m.rotation.z = Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2;
      m.scale.z = (w * 0.53) / r;
    }
  };
  ribs(-1.66, 1.4, -0.8, 1.35, 0.13, 1.16, 8);
  ribs(-1.66, 1.48, -1.82, 2.02, 0.11, 1.16, 8);
  mesh(seats, tube([V(-1.86, 2.1, -0.56), V(-1.88, 2.15, 0), V(-1.86, 2.1, 0.56)], 0.03), M.chrome);
  ribs(-0.02, 1.16, 0.38, 1.17, 0.1, 0.5, 4);
  mesh(seats, rounded(0.34, 0.46, 0.4, 0.06), M.paint, 0.18, 0.85, 0);

  // ── muso ──
  const nose = part('muso', [0.85, 0.1, 0]);
  const cowl = new THREE.Shape();
  cowl.moveTo(0.66, 0.56); cowl.bezierCurveTo(0.72, 0.9, 0.7, 1.2, 0.74, 1.5); cowl.bezierCurveTo(0.76, 1.6, 0.9, 1.62, 1.0, 1.58);
  cowl.bezierCurveTo(1.28, 1.48, 1.44, 1.28, 1.44, 1.02); cowl.bezierCurveTo(1.44, 0.86, 1.34, 0.8, 1.2, 0.78); cowl.bezierCurveTo(1.0, 0.75, 0.9, 0.56, 0.8, 0.53); cowl.closePath();
  const taper = (v) => { v.z *= 1.08 - 0.42 * sstep(0.7, 1.46, v.x) - 0.1 * sstep(1.2, 0.5, v.y); };
  mesh(nose, slab(cowl, 1.06, 0.1, taper), M.paint);
  mesh(nose, tube([V(1.02, 1.6, 0), V(1.3, 1.49, 0), V(1.465, 1.27, 0), V(1.48, 1.0, 0), V(1.38, 0.82, 0)], 0.022), M.brass);
  // faro
  const lamp = new THREE.Group(); lamp.position.set(1.47, 1.24, 0); lamp.rotation.z = -Math.PI / 2; nose.add(lamp);
  mesh(lamp, lathe([[0, -0.2], [0.1, -0.19], [0.18, -0.1], [0.215, 0.03], [0.23, 0.07], [0.222, 0.1], [0.195, 0.105], [0.185, 0.07]]), M.chrome);
  mesh(lamp, lathe([[0, 0.012], [0.08, 0.018], [0.15, 0.045], [0.188, 0.085]]), M.chrome);
  mesh(lamp, new THREE.SphereGeometry(0.05, 20, 14), M.lamp, 0, 0.06, 0);
  mesh(lamp, lathe([[0.19, 0.088], [0.16, 0.115], [0.1, 0.138], [0, 0.15]]), phys(0xfff6df, { roughness: 0.03, transparent: true, opacity: 0.42, clearcoat: 1, emissive: 0xffc95c, emissiveIntensity: 0.28 }));
  for (let i = -4; i <= 4; i++) { const l = 2 * Math.sqrt(Math.max(0.001, 0.17 ** 2 - (i * 0.036) ** 2)); mesh(lamp, rounded(l, 0.008, 0.008, 0.003), M.cream, 0, 0.13 - Math.abs(i) * 0.007, i * 0.036).material = M.glass; }
  [-1, 1].forEach((s) => {
    mesh(nose, new THREE.SphereGeometry(0.062, 24, 16), M.amber, 1.28, 1.3, 0.37 * s);
    mesh(nose, new THREE.TorusGeometry(0.064, 0.012, 10, 28), M.chrome, 1.26, 1.3, 0.365 * s).rotation.y = Math.PI / 2 - 0.5 * s;
  });
  for (let i = 0; i < 4; i++) mesh(nose, rounded(0.03, 0.022, 0.34 - i * 0.03, 0.01), M.chrome, 1.455 - i * i * 0.008, 0.98 - i * 0.045, 0);
  // parabrezza
  const wind = [V(0.92, 1.56, -0.52), V(0.74, 2.5, -0.56), V(0.74, 2.5, 0.56), V(0.92, 1.56, 0.52)];
  mesh(nose, tube([wind[0], V(0.84, 2.0, -0.55), V(0.755, 2.42, -0.56), V(0.74, 2.5, -0.48), V(0.735, 2.52, 0), V(0.74, 2.5, 0.48), V(0.755, 2.42, 0.56), V(0.84, 2.0, 0.55), wind[3]], 0.028), M.chrome);
  const pane = new THREE.BufferGeometry().setFromPoints([wind[0], wind[1], wind[2], wind[0], wind[2], wind[3]]); pane.computeVertexNormals();
  mesh(nose, pane, M.glass).castShadow = false;
  // manubrio e specchietti
  mesh(nose, tube([V(0.52, 1.66, -0.44), V(0.6, 1.74, -0.26), V(0.76, 1.7, -0.08), V(0.76, 1.7, 0.08), V(0.6, 1.74, 0.26), V(0.52, 1.66, 0.44)], 0.022), M.chrome);
  [-1, 1].forEach((s) => {
    const grip = mesh(nose, new THREE.CapsuleGeometry(0.036, 0.13, 6, 14), M.rubber, 0.5, 1.645, 0.47 * s); grip.rotation.set(Math.PI / 2, 0, 0.5 * s);
    mesh(nose, tube([V(0.86, 1.9, 0.55 * s), V(0.95, 1.98, 0.7 * s), V(0.95, 2.05, 0.78 * s)], 0.012), M.chrome);
    const mir = mesh(nose, lathe([[0, -0.03], [0.08, -0.02], [0.105, 0.01], [0.1, 0.022], [0, 0.022]], 32), M.chrome, 0.95, 2.08, 0.8 * s); mir.rotation.z = Math.PI / 2;
  });
  // targa: le iniziali e gli anni
  const pc = document.createElement('canvas'); pc.width = 512; pc.height = 176;
  const px = pc.getContext('2d'); px.fillStyle = '#f6e8c8'; px.fillRect(0, 0, 512, 176); px.strokeStyle = '#10211c'; px.lineWidth = 10; px.strokeRect(14, 14, 484, 148);
  px.fillStyle = '#10211c'; px.font = "900 128px 'Anybody', sans-serif"; px.textAlign = 'center'; px.textBaseline = 'middle'; px.fillText('MM 49', 256, 96);
  const pt = new THREE.CanvasTexture(pc); pt.colorSpace = THREE.SRGBColorSpace; pt.anisotropy = 8;

  // ── tetto ──
  const roof = part('tetto', [0, 1.05, 0]);
  const crown = (z) => 2.62 + 0.13 * (1 - (z / 0.82) ** 2);
  const sheet = new THREE.Shape();
  sheet.moveTo(-0.82, crown(0.82) - 0.05);
  for (let i = 0; i <= 24; i++) { const z = -0.82 + (1.64 * i) / 24; sheet.lineTo(z, crown(z)); }
  sheet.lineTo(0.82, crown(0.82) - 0.05);
  for (let i = 24; i >= 0; i--) { const z = -0.8 + (1.6 * i) / 24; sheet.lineTo(z, crown(z) - 0.05); }
  const top = slab(sheet, 2.95, 0.02); top.rotateY(Math.PI / 2);
  mesh(roof, top, M.paint, -0.42, 0, 0);
  // mantovana a smerli, alternata
  [-1, 1].forEach((s) => {
    for (let i = 0; i < 13; i++) {
      const w = 2.9 / 13, sc = new THREE.Shape();
      sc.moveTo(-w / 2, 0.02); sc.lineTo(w / 2, 0.02); sc.lineTo(w / 2, -0.06); sc.absarc(0, -0.06, w / 2, 0, Math.PI, true); sc.closePath();
      mesh(roof, slab(sc, 0.022, 0.006, null, 6), i % 2 ? M.red : M.canvas, -1.87 + w * (i + 0.5), 2.58, 0.83 * s);
    }
    mesh(roof, tube([V(-1.9, 2.605, 0.84 * s), V(-0.42, 2.605, 0.845 * s), V(1.06, 2.605, 0.84 * s)], 0.02), M.brass);
    // montanti
    [[-1.8, 1.3, -1.78], [-0.6, 1.1, -0.62]].forEach(([x0, y0, x1]) => mesh(roof, tube([V(x0, y0, 0.62 * s), V(x1, 2.0, 0.66 * s), V(x1, 2.62, 0.7 * s)], 0.024), M.chrome));
    // lucine
    for (let i = 0; i < 9; i++) mesh(roof, new THREE.SphereGeometry(0.026, 12, 10), M.bulb, -1.75 + i * 0.335, 2.44 - 0.012 * (i % 2), 0.855 * s).castShadow = false;
  });
  for (let i = 0; i < 7; i++) {
    const w = 1.6 / 7, sc = new THREE.Shape();
    sc.moveTo(-w / 2, 0.02); sc.lineTo(w / 2, 0.02); sc.lineTo(w / 2, -0.04); sc.absarc(0, -0.04, w / 2, 0, Math.PI, true); sc.closePath();
    const g = slab(sc, 0.022, 0.006, null, 6); g.rotateY(Math.PI / 2);
    mesh(roof, g, i % 2 ? M.red : M.canvas, 1.06, 2.58, -0.8 + w * (i + 0.5));
  }
  const plate = mesh(roof, new THREE.PlaneGeometry(0.56, 0.19), phys(0xffffff, { map: pt, roughness: 0.4, clearcoat: 0.6 }), 1.085, 2.73, 0); plate.rotation.y = Math.PI / 2;
  mesh(roof, rounded(0.02, 0.22, 0.6, 0.008), M.brass, 1.07, 2.73, 0);
  // portapacchi
  const ry = RACK.y - 0.03;
  [-1, 1].forEach((s) => mesh(roof, tube([V(-1.5, ry, 0.5 * s), V(0.94, ry, 0.5 * s)], 0.026), M.chrome));
  for (let i = 0; i < 7; i++) mesh(roof, tube([V(-1.43 + i * 0.383, ry, -0.5), V(-1.43 + i * 0.383, ry, 0.5)], 0.02), M.chrome);
  [-1.43, -0.28, 0.87].forEach((x) => [-0.5, 0.5].forEach((z) => mesh(roof, new THREE.CylinderGeometry(0.02, 0.03, 0.18, 12), M.chrome, x, ry - 0.08, z)));

  // ── ruote ──
  const wheel = (name, out, x, z) => {
    const g = part(name, out), spin = new THREE.Group();
    spin.position.set(x, 0.45, z); g.add(spin); g.userData.spin = spin;
    const axis = new THREE.Group(); axis.rotation.x = Math.PI / 2; spin.add(axis);
    mesh(axis, lathe([[0.28, -0.1], [0.36, -0.115], [0.42, -0.1], [0.445, -0.06], [0.45, 0], [0.445, 0.06], [0.42, 0.1], [0.36, 0.115], [0.28, 0.1]], 72), M.rubber);
    for (let i = 0; i < 36; i++) { const a = (i / 36) * TAU, t = mesh(axis, rounded(0.03, 0.16, 0.03, 0.01), M.rubber, Math.cos(a) * 0.447, 0, Math.sin(a) * 0.447); t.rotation.y = -a; t.castShadow = false; }
    [-1, 1].forEach((s) => {
      mesh(axis, lathe([[0.295, 0.104 * s], [0.33, 0.119 * s], [0.375, 0.118 * s], [0.39, 0.105 * s]].sort((p, q) => s * (p[0] - q[0])), 72), M.cream).material.side = THREE.DoubleSide;
      const cap = mesh(axis, lathe([[0.3, 0.098], [0.285, 0.1], [0.25, 0.075], [0.19, 0.06], [0.1, 0.075], [0.085, 0.1], [0.06, 0.125], [0, 0.13]], 56), M.chrome);
      if (s < 0) cap.rotation.x = Math.PI;
      for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; const h = mesh(axis, new THREE.CylinderGeometry(0.026, 0.026, 0.012, 16), M.black, Math.cos(a) * 0.205, 0.066 * s, Math.sin(a) * 0.205); h.castShadow = false; }
      mesh(axis, new THREE.SphereGeometry(0.05, 20, 12), M.red, 0, 0.118 * s, 0).scale.y = 0.5;
    });
    return g;
  };
  wheel('vietnam', [1.55, -0.02, 0], 1.42, 0);
  wheel('laos', [-0.5, -0.02, 1.25], -1.18, 0.83);
  wheel('cambogia', [-0.95, -0.02, -1.35], -1.18, -0.83);

  // forcella e parafango davanti
  const fork = part('forcella', [1.05, -0.02, 0]);
  [-1, 1].forEach((s) => mesh(fork, tube([V(1.42, 0.45, 0.17 * s), V(1.32, 0.72, 0.17 * s), V(1.18, 0.95, 0.1 * s)], 0.035), M.chrome));
  const fa = new THREE.Shape(); fa.absarc(0, 0, 0.55, Math.PI * 0.08, Math.PI * 0.9, false); fa.absarc(0, 0, 0.485, Math.PI * 0.9, Math.PI * 0.08, true);
  mesh(fork, slab(fa, 0.3, 0.03), M.cream, 1.42, 0.45, 0);
  Object.values(parts).forEach((g) => { if (g.userData.spin) bake(g.userData.spin); else bake(g); });
  return { root, parts };
}

// ── bagagli: [nome, larghezza, altezza, costruttore] ──
const tagTexture = (text) => {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const x = c.getContext('2d'); x.fillStyle = '#f6e8c8'; x.fillRect(0, 0, 512, 128);
  x.fillStyle = '#10211c'; x.font = "800 84px 'Anybody', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text.toUpperCase(), 256, 68, 470);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};
const suitcase = (who, color) => (g, w, h) => {
  const d = 1, shell = phys(color, { roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.2 });
  mesh(g, rounded(w, h, d, 0.15, 0.09), shell);
  for (let i = 0; i < 7; i++) { const x = -w / 2 + 0.24 + (i * (w - 0.48)) / 6; mesh(g, rounded(0.07, h + 0.03, d + 0.03, 0.03, 0.025), shell, x, 0, 0); }
  mesh(g, rounded(w + 0.02, 0.035, d + 0.045, 0.015), M.chrome);
  mesh(g, tube([V(-0.17, 0.06, d / 2), V(-0.13, 0.06, d / 2 + 0.1), V(0.13, 0.06, d / 2 + 0.1), V(0.17, 0.06, d / 2)], 0.025), M.black);
  const tag = mesh(g, new THREE.PlaneGeometry(0.72, 0.18), phys(0xffffff, { map: tagTexture(who), roughness: 0.5 }), 0, -0.15, d / 2 + 0.034); tag.castShadow = false;
};
export const CARGO = [
  ['La valigia di Massimo', 2.0, 0.64, suitcase('Massimo', 0xd9341f)],
  ['La valigia di Alessia', 1.75, 0.62, suitcase('Alessia', 0xf0a3b5)],
  ['La valigia di Andrea', 1.6, 0.6, suitcase('Andrea', 0x2b62c9)],
  ['La papera', 1.15, 0.66, (g) => {
    const y = phys(0xffc400, { roughness: 0.4, emissive: 0x6b3c00, clearcoat: 0.6, clearcoatRoughness: 0.1 });
    mesh(g, new THREE.SphereGeometry(0.5, 40, 28), y, -0.04, -0.07, 0).scale.set(1.12, 0.52, 0.86);
    const tail = mesh(g, new THREE.SphereGeometry(0.16, 20, 14), y, -0.5, 0.06, 0); tail.scale.set(1.1, 0.7, 0.9); tail.rotation.z = -0.5;
    mesh(g, new THREE.SphereGeometry(0.25, 32, 24), y, 0.26, 0.19, 0);
    const beak = mesh(g, new THREE.SphereGeometry(0.11, 20, 14), M.amber, 0.5, 0.15, 0); beak.scale.set(1.1, 0.4, 1);
    [-1, 1].forEach((s) => { mesh(g, new THREE.SphereGeometry(0.035, 14, 10), M.black, 0.42, 0.25, 0.14 * s); const k = mesh(g, new THREE.SphereGeometry(0.24, 20, 14), y, -0.12, -0.02, 0.37 * s); k.scale.set(1.15, 0.6, 0.35); });
  }],
  ['Cestelli di ravioli', 1.25, 0.68, (g, w, h) => {
    const wood = phys(0xd9a55c, { roughness: 0.7, bumpMap: weave, bumpScale: 2 }), band = phys(0x9c6a2e, { roughness: 0.6 });
    [-0.21, 0.03].forEach((y) => { mesh(g, new THREE.CylinderGeometry(w / 2, w / 2, 0.22, 48), wood, 0, y, 0); [-0.08, 0.08].forEach((k) => mesh(g, new THREE.TorusGeometry(w / 2, 0.022, 10, 56), band, 0, y + k, 0).rotation.x = Math.PI / 2); });
    mesh(g, lathe([[w / 2, 0.14], [w / 2 - 0.02, 0.22], [w / 4, 0.29], [0, h / 2 - 0.03]]), wood);
    mesh(g, new THREE.TorusGeometry(0.1, 0.025, 10, 24), band, 0, h / 2 - 0.04, 0).rotation.x = Math.PI / 2;
  }],
  ["L'amaca", 2.1, 0.5, (g, w, h) => {
    const cols = [0xd9341f, 0xf3e3bd, 0x07604c, 0xffb000, 0xf3e3bd, 0xd9341f, 0xf3e3bd, 0x07604c, 0xffb000, 0xf3e3bd, 0xd9341f];
    cols.forEach((c, i) => { const m = mesh(g, new THREE.CylinderGeometry(h / 2, h / 2, (w - 0.1) / cols.length, 36), phys(c, { roughness: 0.95, bumpMap: weave, bumpScale: 1 }), -w / 2 + 0.05 + ((i + 0.5) * (w - 0.1)) / cols.length, 0, 0); m.rotation.z = Math.PI / 2; });
    [-0.55, 0.55].forEach((x) => mesh(g, new THREE.TorusGeometry(h / 2 + 0.005, 0.03, 10, 40), M.leather, x, 0, 0).rotation.y = Math.PI / 2);
  }],
  ['La radio', 1.45, 0.72, (g, w, h) => {
    mesh(g, rounded(w, h, 0.62, 0.12, 0.06), M.cream);
    [-1, 1].forEach((s) => { const c = new THREE.Group(); c.position.set(s * 0.43, -0.04, 0.31); c.rotation.x = Math.PI / 2; g.add(c); mesh(c, lathe([[0.24, 0], [0.245, 0.03], [0.21, 0.035], [0.19, 0.01], [0.08, -0.03], [0.05, 0.02], [0, 0.03]]), M.black); mesh(c, new THREE.TorusGeometry(0.235, 0.018, 10, 44), M.chrome, 0, 0.03, 0).rotation.x = Math.PI / 2; });
    mesh(g, rounded(0.28, 0.12, 0.03, 0.02), M.lamp, 0, 0.12, 0.32); [-0.08, 0, 0.08].forEach((x) => mesh(g, new THREE.CylinderGeometry(0.03, 0.03, 0.06, 20), M.red, x, -0.1, 0.32).rotation.x = Math.PI / 2);
  }],
  ['La lanterna', 1.1, 0.7, (g, w, h) => {
    const silk = phys(0xe8401c, { roughness: 0.6, emissive: 0xff3c08, emissiveIntensity: 0.55 });
    mesh(g, new THREE.SphereGeometry(0.5, 40, 26), silk).scale.set(w, h * 0.92, w);
    for (let i = 0; i < 14; i++) { const r = mesh(g, new THREE.TorusGeometry(0.502, 0.008, 6, 60), M.brass); r.rotation.y = (i / 14) * Math.PI; r.scale.set(w, h * 0.92, 1); }
    [-1, 1].forEach((s) => mesh(g, new THREE.CylinderGeometry(0.2, 0.2, 0.07, 32), M.brass, 0, (h / 2 - 0.035) * s, 0));
  }],
  ['La torta', 1.3, 0.62, (g, w, h) => {
    const sponge = phys(0xf0a3b5, { roughness: 0.55, clearcoat: 0.3 }), ice = phys(0xfff6e6, { roughness: 0.35, clearcoat: 0.6 });
    mesh(g, new THREE.CylinderGeometry(w / 2, w / 2, 0.05, 56), M.chrome, 0, -h / 2 + 0.025, 0);
    mesh(g, new THREE.CylinderGeometry(0.56, 0.56, 0.4, 56), sponge, 0, -0.06, 0);
    mesh(g, lathe([[0.56, 0.08], [0.59, 0.12], [0.57, 0.2], [0.5, 0.225], [0, 0.225]]), ice);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; mesh(g, new THREE.CapsuleGeometry(0.05, 0.05 + (i % 3) * 0.06, 6, 12), ice, Math.cos(a) * 0.555, 0.07 - (i % 3) * 0.03, Math.sin(a) * 0.555); }
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; mesh(g, new THREE.SphereGeometry(0.07, 20, 14), M.red, Math.cos(a) * 0.42, 0.25, Math.sin(a) * 0.42); }
  }],
  ['Cassa di manghi', 1.5, 0.62, (g, w, h) => {
    const wood = phys(0xc98d4b, { roughness: 0.8 }), fruit = phys(0xffa012, { roughness: 0.4, clearcoat: 0.4 });
    [-0.2, -0.03, 0.14].forEach((y) => { [-1, 1].forEach((s) => { mesh(g, rounded(w, 0.13, 0.05, 0.015), wood, 0, y, 0.43 * s); const e = mesh(g, rounded(0.86, 0.13, 0.05, 0.015), wood, (w / 2 - 0.03) * s, y, 0); e.rotation.y = Math.PI / 2; }); });
    [-1, 1].forEach((a) => [-1, 1].forEach((b) => mesh(g, rounded(0.08, h - 0.04, 0.08, 0.015), wood, (w / 2 - 0.09) * a, 0, 0.38 * b)));
    for (let i = 0; i < 8; i++) { const m = mesh(g, new THREE.SphereGeometry(0.19, 24, 18), fruit, -0.5 + (i % 4) * 0.33, 0.11, i < 4 ? 0.17 : -0.17); m.scale.set(1.1, 0.85, 0.9); m.rotation.y = i; }
  }],
];
