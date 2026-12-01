// FOLD — confezioni costruite come oggetti reali: pannelli con spessore collegati da cerniere.
// Ogni piega è una rotazione attorno al bordo corretto (nessun morphing): la stessa gerarchia
// passa dal foglio piano alla scatola chiusa e torna indietro in modo esatto.
import * as THREE from 'three';
import { roundedBox, patchMaterial, smooth, seg, lerp } from '../_shared/engine/immersive/index.js';
import { C, dielineTexture, atlasLayout, printAtlas, fluteTexture } from './prints.js';

const HALF = Math.PI / 2;

/** Fustella della scatola a coperchio incernierato (tipo "mailer" con linguetta). */
export function makeLayout({ W = 2, D = 1.4, H = 1.1, t = 0.03, tf = 0.42, cf = 0.36, lf = 0.42, simple = false } = {}) {
  const P = [];
  const add = (id, rect, parent, hinge, extra = {}) => P.push({ id, rect, parent, hinge, ...extra });
  const zl = -D / 2 - H; // cerniera tra retro e coperchio
  add('base', { x0: -W / 2, x1: W / 2, z0: -D / 2, z1: D / 2 }, null, null, { role: 'base', label: 'BASE' });
  add('front', { x0: -W / 2, x1: W / 2, z0: D / 2, z1: D / 2 + H }, 'base', { axis: 'x', at: D / 2, sign: -1, phase: 'walls' }, { role: 'front', label: 'FRONT' });
  add('back', { x0: -W / 2, x1: W / 2, z0: zl, z1: -D / 2 }, 'base', { axis: 'x', at: -D / 2, sign: 1, phase: 'walls' }, { role: 'back', label: 'BACK' });
  add('left', { x0: -W / 2 - H, x1: -W / 2, z0: -D / 2, z1: D / 2 }, 'base', { axis: 'z', at: -W / 2, sign: -1, phase: 'sides' }, { role: 'left', label: 'SIDE' });
  add('right', { x0: W / 2, x1: W / 2 + H, z0: -D / 2, z1: D / 2 }, 'base', { axis: 'z', at: W / 2, sign: 1, phase: 'sides' }, { role: 'right', label: 'SIDE' });
  add('lid', { x0: -W / 2, x1: W / 2, z0: zl - D, z1: zl }, 'back', { axis: 'x', at: zl, sign: 1, phase: 'lid' }, { role: 'lid', label: 'LID' });
  add('tuck', { x0: -W / 2 + 0.05, x1: W / 2 - 0.05, z0: zl - D - tf, z1: zl - D }, 'lid', { axis: 'x', at: zl - D, sign: 1, phase: 'tuck', inset: 1 }, { role: 'tuck', glue: true });
  if (!simple) {
    const i0 = -W / 2 - H + 0.06, i1 = -W / 2 - 0.04;
    add('cfLF', { x0: i0, x1: i1, z0: D / 2, z1: D / 2 + cf }, 'left', { axis: 'x', at: D / 2, sign: -1, phase: 'corners', inset: 1 }, { role: 'flap', glue: true });
    add('cfLB', { x0: i0, x1: i1, z0: -D / 2 - cf, z1: -D / 2 }, 'left', { axis: 'x', at: -D / 2, sign: 1, phase: 'corners', inset: 1 }, { role: 'flap', glue: true });
    add('cfRF', { x0: -i1, x1: -i0, z0: D / 2, z1: D / 2 + cf }, 'right', { axis: 'x', at: D / 2, sign: -1, phase: 'corners', inset: 1 }, { role: 'flap', glue: true });
    add('cfRB', { x0: -i1, x1: -i0, z0: -D / 2 - cf, z1: -D / 2 }, 'right', { axis: 'x', at: -D / 2, sign: 1, phase: 'corners', inset: 1 }, { role: 'flap', glue: true });
    add('lfL', { x0: -W / 2 - lf, x1: -W / 2, z0: zl - D + 0.08, z1: zl - 0.08 }, 'lid', { axis: 'z', at: -W / 2, sign: -1, phase: 'lidflaps', inset: 1 }, { role: 'flap' });
    add('lfR', { x0: W / 2, x1: W / 2 + lf, z0: zl - D + 0.08, z1: zl - 0.08 }, 'lid', { axis: 'z', at: W / 2, sign: 1, phase: 'lidflaps', inset: 1 }, { role: 'flap' });
  }
  const bounds = P.reduce((b, p) => ({
    x0: Math.min(b.x0, p.rect.x0), x1: Math.max(b.x1, p.rect.x1), z0: Math.min(b.z0, p.rect.z0), z1: Math.max(b.z1, p.rect.z1),
  }), { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity });
  return { W, D, H, t, tf, cf, lf, panels: P, bounds };
}

/** Sequenza di piegatura: ogni fase ha la sua finestra nel progresso 0..1 (prima i fianchi, poi le alette…). */
export const PHASES = {
  sides: [0.0, 0.28], corners: [0.2, 0.4], walls: [0.34, 0.6], lidflaps: [0.54, 0.7], lid: [0.62, 0.88], tuck: [0.82, 1.0],
};

/** Orientamento della stampa esterna per ruolo (coordinate locali del pannello → u,v dritti). */
const OUT_UV = {
  front: (x, z, w, d) => [x / w + 0.5, z / d + 0.5],
  back: (x, z, w, d) => [-x / w + 0.5, -z / d + 0.5],
  left: (x, z, w, d) => [z / d + 0.5, -x / w + 0.5],
  right: (x, z, w, d) => [-z / d + 0.5, x / w + 0.5],
  lid: (x, z, w, d) => [x / w + 0.5, z / d + 0.5],
  tuck: (x, z, w, d) => [x / w + 0.5, z / d + 0.5],
  base: (x, z, w, d) => [x / w + 0.5, -z / d + 0.5],
  flap: () => [0.5, 0.5],
};

/** Geometria del pannello: box smussato con UV dedicate (interno = fustella, esterno = atlante, bordi = onda). */
function panelGeometry(p, L, atlas) {
  const r = p.rect;
  const w = r.x1 - r.x0, d = r.z1 - r.z0;
  const g = roundedBox(w, L.t, d, Math.min(0.012, L.t * 0.45), 2).clone();
  const pos = g.attributes.position, uv = g.attributes.uv;
  const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
  const b = L.bounds;
  const slot = atlas.slots[p.role === 'flap' ? 'flap' : p.role];
  const outF = OUT_UV[p.role] || OUT_UV.flap;
  const idx = g.index.array;
  const groups = g.groups;
  const done = new Uint8Array(pos.count);
  groups.forEach((gr) => {
    for (let i = gr.start; i < gr.start + gr.count; i++) {
      const v = idx[i];
      if (done[v]) continue;
      done[v] = 1;
      const x = pos.getX(v), y = pos.getY(v), z = pos.getZ(v);
      if (gr.materialIndex === 2) {
        uv.setXY(v, (cx + x - b.x0) / (b.x1 - b.x0), 1 - (cz + z - b.z0) / (b.z1 - b.z0));
      } else if (gr.materialIndex === 3) {
        const [u, vv] = outF(x, z, w, d);
        uv.setXY(v, slot.u0 + THREE.MathUtils.clamp(u, 0, 1) * slot.uw, slot.v0 + THREE.MathUtils.clamp(vv, 0, 1) * slot.vh);
      } else {
        const along = gr.materialIndex < 2 ? z : x;
        uv.setXY(v, along / 0.09, y / L.t + 0.5);
      }
    }
  });
  // riordino dei gruppi: bordi (4 facce) in un'unica chiamata, poi interno ed esterno
  const order = [[0, 1, 4, 5], [2], [3]];
  const newIdx = [];
  const newGroups = [];
  order.forEach((faces, mi) => {
    const start = newIdx.length;
    faces.forEach((f) => { const gr = groups.find((x) => x.materialIndex === f); for (let i = gr.start; i < gr.start + gr.count; i++) newIdx.push(idx[i]); });
    newGroups.push({ start, count: newIdx.length - start, materialIndex: mi });
  });
  g.setIndex(newIdx);
  g.clearGroups();
  newGroups.forEach((x) => g.addGroup(x.start, x.count, x.materialIndex));
  return g;
}

/* ---------------- materiali condivisi ---------------- */
let _edgeMat;
export function edgeMaterial() {
  if (!_edgeMat) _edgeMat = new THREE.MeshStandardMaterial({ map: fluteTexture(), roughness: 0.92 });
  return _edgeMat;
}

/** Interno: kraft con fibre (shader) + linee tecniche che si disegnano secondo uDraw. */
export function insideMaterial(lines, { draw = { value: 1 }, kraft = C.kraft } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 });
  patchMaterial(m, {
    key: 'fold-inside',
    uniforms: {
      uLines: { value: lines }, uDraw: draw,
      uKraft: { value: new THREE.Color(kraft) }, uKraftDark: { value: new THREE.Color(C.kraftDark) },
      uInk: { value: new THREE.Color(C.ink) }, uFluo: { value: new THREE.Color(C.fluo) }, uBlue: { value: new THREE.Color(C.blue) },
    },
    vertexHead: 'varying vec2 vUv2;',
    vertexWorld: 'vUv2 = uv;',
    fragmentHead: 'varying vec2 vUv2;',
    fragmentColor: /* glsl */`
      float fib = fbm3(vec3(vUv2 * vec2(70.0, 900.0), 1.7));
      float blot = fbm3(vec3(vUv2 * 9.0, 4.2));
      vec3 kr = mix(uKraft, uKraftDark, clamp(blot * 0.55 + pow(max(fib - 0.45, 0.0) * 1.8, 2.0) * 0.6 - 0.18, 0.0, 1.0));
      vec4 L = texture2D(uLines, vUv2);
      float vis = 1.0 - smoothstep(uDraw - 0.004, uDraw, L.g);
      float tip = smoothstep(uDraw - 0.05, uDraw, L.g) * vis;
      vec3 col = kr;
      col = mix(col, uInk, L.r * vis);
      col = mix(col, uFluo, L.b * vis);
      col = mix(col, uBlue, tip * max(L.r, L.b) * 0.8);
      diffuseColor.rgb = col;
    `,
  });
  return m;
}

/** Esterno: carta patinata con stampa; uPrint rivela la grafica con un retino di mezzetinte. */
export function outsideMaterial(texture, { print = { value: 1 }, origin = new THREE.Vector3(), span = 3 } = {}) {
  const m = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.46, metalness: 0 });
  patchMaterial(m, {
    key: 'fold-outside',
    uniforms: { uPrint: print, uOrigin: { value: origin }, uSpan: { value: span }, uBoard: { value: new THREE.Color(C.board) } },
    vertexHead: 'varying vec2 vUv2;',
    vertexWorld: 'vUv2 = uv;',
    fragmentHead: 'varying vec2 vUv2;',
    fragmentColor: /* glsl */`
      float k = 0.5 + (vWorldPos.x - uOrigin.x + (vWorldPos.y - uOrigin.y) * 0.8 - (vWorldPos.z - uOrigin.z) * 0.3) / uSpan;
      float front = uPrint * 1.5 - 0.25 - k;
      vec2 cell = fract(vUv2 * 260.0) - 0.5;
      float dotR = clamp(front / 0.22, 0.0, 1.0) * 0.75;
      float m = uPrint > 0.999 ? 1.0 : step(length(cell), dotR);
      diffuseColor.rgb = mix(uBoard, diffuseColor.rgb, m);
    `,
  });
  return m;
}

/* ---------------- scatola a cerniere ---------------- */
export function buildFoldBox({ layout, design = { color: 'paper', pattern: 'stripes', graphic: 'wordmark' }, shared = null, drawU = null, printU = null } = {}) {
  const L = layout;
  const atlas = shared?.atlas || atlasLayout(L);
  const root = new THREE.Group();
  const holder = new THREE.Group();
  holder.position.y = L.t / 2;
  root.add(holder);
  const draw = drawU || { value: 1 };
  const print = printU || { value: 1 };
  let atlasCanvas = null, atlasTex = null, inside, outside;
  if (shared) {
    ({ inside, outside, atlasTex } = shared);
  } else {
    const dl = dielineTexture(L);
    atlasCanvas = printAtlas(L, atlas, design);
    atlasTex = new THREE.CanvasTexture(atlasCanvas);
    atlasTex.colorSpace = THREE.SRGBColorSpace;
    atlasTex.anisotropy = 8;
    inside = insideMaterial(dl.texture, { draw });
    outside = outsideMaterial(atlasTex, { print, span: (L.W + L.D + L.H) * 0.9 });
  }
  const mats = [edgeMaterial(), inside, outside];
  const pivots = {};
  const meshes = [];
  const meshOf = {};
  const flat = {}; // punto di cerniera di ogni pannello nel foglio piano
  L.panels.forEach((p) => {
    const r = p.rect;
    const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
    let hp;
    if (!p.hinge) hp = [cx, cz];
    else if (p.hinge.axis === 'x') hp = [cx, p.hinge.at];
    else hp = [p.hinge.at, cz];
    flat[p.id] = hp;
    const pivot = new THREE.Group();
    const parentHp = p.parent ? flat[p.parent] : [0, 0];
    pivot.position.set(hp[0] - parentHp[0], 0, hp[1] - parentHp[1]);
    (p.parent ? pivots[p.parent] : holder).add(pivot);
    const mesh = new THREE.Mesh(panelGeometry(p, L, atlas), mats);
    mesh.position.set(cx - hp[0], 0, cz - hp[1]);
    mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.userData.panel = p.id;
    pivot.add(mesh);
    pivots[p.id] = pivot;
    meshes.push(mesh);
    meshOf[p.id] = mesh;
  });

  const state = { fold: 0, lidOpen: 0, tuckOpen: 0 };
  /** f: piegatura 0 (foglio) → 1 (chiusa). open: apertura del coperchio 0..1 (oltre la verticale). */
  function setFold(f, open = 0) {
    state.fold = f; state.lidOpen = open;
    L.panels.forEach((p) => {
      if (!p.hinge) return;
      const [a, b] = PHASES[p.hinge.phase];
      let s = smooth((f - a) / (b - a));
      let ang = s * HALF;
      if (p.hinge.phase === 'lid') ang -= open * HALF * 1.22;
      if (p.hinge.phase === 'tuck') ang -= open * HALF * 0.55;
      const pv = pivots[p.id];
      if (p.hinge.axis === 'x') pv.rotation.x = p.hinge.sign * ang; else pv.rotation.z = p.hinge.sign * ang;
      // le alette rientrano di uno spessore quando sono piegate: niente compenetrazioni con le pareti
      if (p.hinge.inset) meshOf[p.id].position.y = L.t * 1.15 * s;
    });
  }
  setFold(0);

  function setDesign(d) {
    if (!atlasCanvas) return;
    printAtlas(L, atlas, d, atlasCanvas);
    atlasTex.needsUpdate = true;
  }

  return {
    group: root, holder, pivots, meshes, layout: L, setFold, setDesign, state, draw, print,
    shared: { atlas, inside, outside, atlasTex },
    outside, inside,
  };
}

/* ---------------- altre strutture: scatola magnetica, esagonale, cassetto, tubo ---------------- */
function mat(color, roughness = 0.6, extra = {}) { return new THREE.MeshStandardMaterial({ color, roughness, ...extra }); }
function physical(color, extra = {}) { return new THREE.MeshPhysicalMaterial({ color, ...extra }); }
function shade(m) { m.castShadow = true; m.receiveShadow = true; return m; }

/** Scatola rigida con coperchio a libro e patta magnetica frontale. */
export function magneticBox() {
  const g = new THREE.Group();
  const W = 1.5, D = 1.1, H = 0.42, t = 0.045;
  const soft = physical('#171717', { roughness: 0.82, sheen: 1, sheenColor: new THREE.Color('#5a5a5a'), sheenRoughness: 0.6 });
  const inner = mat(C.fluo, 0.7);
  const tray = new THREE.Group();
  const parts = [
    [W, t, D, 0, t / 2, 0], [W, H, t, 0, H / 2, D / 2 - t / 2], [W, H, t, 0, H / 2, -D / 2 + t / 2],
    [t, H, D - 2 * t, -W / 2 + t / 2, H / 2, 0], [t, H, D - 2 * t, W / 2 - t / 2, H / 2, 0],
  ];
  parts.forEach(([w, h, d, x, y, z], i) => {
    const m = shade(new THREE.Mesh(roundedBox(w, h, d, 0.012, 2), i === 0 ? inner : [soft, soft, soft, soft, soft, soft]));
    m.position.set(x, y, z);
    tray.add(m);
  });
  // rivestimento interno arancione (carta di rivestimento visibile all'apertura)
  const liner = new THREE.Mesh(roundedBox(W - 2 * t - 0.004, H - t - 0.01, D - 2 * t - 0.004, 0.006, 1), new THREE.MeshStandardMaterial({ color: C.fluo, roughness: 0.75, side: THREE.BackSide }));
  liner.position.y = t + (H - t) / 2;
  tray.add(liner);
  // piccolo oggetto custodito: una carta con il marchio
  const card = shade(new THREE.Mesh(roundedBox(W * 0.6, 0.012, D * 0.55, 0.004, 1), mat(C.paper, 0.6)));
  card.position.set(0, t + 0.02, 0); card.rotation.y = 0.08;
  tray.add(card);
  g.add(tray);
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, H + t / 2, -D / 2 - 0.005);
  const lidTop = shade(new THREE.Mesh(roundedBox(W + 0.03, t, D + 0.03, 0.015, 2), soft));
  lidTop.position.set(0, 0, D / 2 + 0.01);
  const flap = shade(new THREE.Mesh(roundedBox(W + 0.03, H * 0.55, t, 0.015, 2), soft));
  flap.position.set(0, -H * 0.27, D + 0.035);
  const magnet = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.01, 24), mat('#c8c8c8', 0.3, { metalness: 1 }));
  magnet.rotation.x = HALF; magnet.position.set(0, -H * 0.4, D + 0.012);
  lidPivot.add(lidTop, flap, magnet);
  g.add(lidPivot);
  return { group: g, set: (o) => { lidPivot.rotation.x = -o * 1.7; }, height: H };
}

/** Confezione esagonale: sei pareti incernierate sui lati della base, coperchio esagonale. */
export function hexBox() {
  const g = new THREE.Group();
  const R = 0.62, H = 0.62, t = 0.028;
  const outside = mat(C.blue, 0.5);
  const inside = mat(C.fluo, 0.7);
  const edge = edgeMaterial();
  const base = shade(new THREE.Mesh(new THREE.CylinderGeometry(R, R, t, 6), [mat(C.blue, 0.5), inside, mat(C.blue, 0.5)]));
  base.rotation.y = Math.PI / 6;
  base.position.y = t / 2;
  g.add(base);
  const side = R; // lato dell'esagono regolare = raggio
  const apo = R * Math.cos(Math.PI / 6);
  const walls = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const pv = new THREE.Group();
    pv.position.set(Math.sin(a) * apo, t / 2, Math.cos(a) * apo);
    pv.rotation.y = a;
    const hingeG = new THREE.Group();
    pv.add(hingeG);
    const geo = roundedBox(side * 0.985, t, H, 0.008, 1);
    const m = shade(new THREE.Mesh(geo, [edge, edge, inside, outside, edge, edge]));
    m.position.set(0, 0, H / 2);
    hingeG.add(m);
    g.add(pv);
    walls.push(hingeG);
  }
  const lid = new THREE.Group();
  const lidM = shade(new THREE.Mesh(new THREE.CylinderGeometry(R * 1.04, R * 1.04, 0.05, 6), [mat(C.ink, 0.35), mat(C.fluo, 0.5), mat(C.ink, 0.35)]));
  lidM.rotation.y = Math.PI / 6;
  const lidRim = shade(new THREE.Mesh(new THREE.CylinderGeometry(R * 1.04, R * 1.04, 0.12, 6, 1, true), mat(C.ink, 0.35, { side: THREE.DoubleSide })));
  lidRim.rotation.y = Math.PI / 6; lidRim.position.y = -0.05;
  lid.add(lidM, lidRim);
  g.add(lid);
  // o: 0 chiusa → 0.35 coperchio sollevato → 1 pareti distese (il meccanismo si vede piatto)
  // il coperchio si solleva, si sposta di lato e si posa sul tavolo
  const set = (o) => {
    const up = smooth(o / 0.25) * 0.35;
    const side = smooth((o - 0.15) / 0.35);
    const unfold = smooth((o - 0.4) / 0.6);
    lid.position.set(side * 1.45, lerp(H + 0.05 + up, 0.115, side), -side * 0.3);
    lid.rotation.z = 0;
    walls.forEach((w, i) => { w.rotation.x = -HALF * (1 - unfold * (0.92 + (i % 2) * 0.04)); });
  };
  set(0);
  return { group: g, set, height: H };
}

/** Confezione a cassetto: fodero in kraft e cassetto che scorre fuori con la linguetta. */
export function drawerBox() {
  const g = new THREE.Group();
  const Lx = 1.6, Wz = 1.0, H = 0.46, t = 0.03;
  const kraft = mat(C.kraft, 0.85);
  const kraftIn = mat(C.kraftDark, 0.9);
  const orange = mat(C.fluo, 0.55);
  const white = mat('#f4f2ec', 0.7);
  const sleeve = new THREE.Group();
  [[Lx, t, Wz, 0, t / 2, 0], [Lx, t, Wz, 0, H - t / 2, 0], [Lx, H, t, 0, H / 2, Wz / 2 - t / 2], [Lx, H, t, 0, H / 2, -Wz / 2 + t / 2]].forEach(([w, h, d, x, y, z]) => {
    const m = shade(new THREE.Mesh(roundedBox(w, h, d, 0.01, 2), [kraft, kraft, kraft, kraftIn, kraft, kraft]));
    m.position.set(x, y, z); sleeve.add(m);
  });
  // fascia stampata sul fodero
  const band = new THREE.Mesh(roundedBox(0.22, H + 0.004, Wz + 0.004, 0.012, 2), mat(C.ink, 0.5));
  band.position.set(-Lx * 0.28, H / 2, 0);
  sleeve.add(band);
  g.add(sleeve);
  const tray = new THREE.Group();
  const tw = Lx - 0.02, tz = Wz - 2 * t - 0.01, th = H - 2 * t - 0.01;
  [[tw, t, tz, 0, t / 2, 0], [tw, th, t, 0, th / 2, tz / 2 - t / 2], [tw, th, t, 0, th / 2, -tz / 2 + t / 2], [t, th, tz, -tw / 2 + t / 2, th / 2, 0], [t, th, tz, tw / 2 - t / 2, th / 2, 0]].forEach(([w, h, d, x, y, z], i) => {
    const m = shade(new THREE.Mesh(roundedBox(w, h, d, 0.008, 1), i === 0 ? white : orange));
    m.position.set(x, y, z); tray.add(m);
  });
  const tab = shade(new THREE.Mesh(roundedBox(0.012, 0.12, 0.26, 0.004, 1), mat(C.ink, 0.6)));
  tab.position.set(tw / 2 + 0.04, th * 0.55, 0);
  tray.add(tab);
  // contenuto: tre elementi geometrici ordinati
  [-0.4, 0, 0.4].forEach((x, i) => {
    const m = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.12, 40), [mat(i === 1 ? C.blue : C.ink, 0.35), mat(C.paper, 0.6), mat(C.paper, 0.6)]));
    m.position.set(x, t + 0.06, 0); tray.add(m);
  });
  tray.position.set(0, t + 0.005, 0);
  g.add(tray);
  return { group: g, set: (o) => { tray.position.x = smooth(o) * Lx * 0.62; }, height: H };
}

/** Tubo cilindrico: fondo, collare interno e coperchio che scorre in verticale. */
export function tubeBox() {
  const g = new THREE.Group();
  const R = 0.4, Hb = 0.95, Hl = 0.42, t = 0.025;
  const white = mat('#f6f4ee', 0.45);
  const inner = mat(C.kraft, 0.9, { side: THREE.BackSide });
  const orange = mat(C.fluo, 0.5);
  const ink = mat(C.ink, 0.35);
  const body = new THREE.Group();
  const outer = shade(new THREE.Mesh(new THREE.CylinderGeometry(R, R, Hb, 64, 1, true), white));
  outer.position.y = Hb / 2;
  const innerS = new THREE.Mesh(new THREE.CylinderGeometry(R - t, R - t, Hb, 64, 1, true), inner);
  innerS.position.y = Hb / 2;
  const bottom = shade(new THREE.Mesh(new THREE.CircleGeometry(R, 64), white));
  bottom.rotation.x = -HALF; bottom.position.y = 0.002;
  const bandM = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.003, R + 0.003, 0.12, 64, 1, true), orange);
  bandM.position.y = Hb * 0.3;
  const collar = shade(new THREE.Mesh(new THREE.CylinderGeometry(R - t, R - t, 0.32, 64, 1, true), mat(C.blue, 0.5, { side: THREE.DoubleSide })));
  collar.position.y = Hb + 0.12;
  const rimTop = new THREE.Mesh(new THREE.RingGeometry(R - t, R, 64), white);
  rimTop.rotation.x = -HALF; rimTop.position.y = Hb;
  body.add(outer, innerS, bottom, bandM, collar, rimTop);
  g.add(body);
  const lid = new THREE.Group();
  const lo = shade(new THREE.Mesh(new THREE.CylinderGeometry(R + 0.012, R + 0.012, Hl, 64, 1, true), ink));
  lo.position.y = Hl / 2;
  const top = shade(new THREE.Mesh(new THREE.CircleGeometry(R + 0.012, 64), ink));
  top.rotation.x = -HALF; top.position.y = Hl;
  const li = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.004, R + 0.004, Hl, 64, 1, true), mat(C.blue, 0.6, { side: THREE.BackSide }));
  li.position.y = Hl / 2;
  lid.add(lo, top, li);
  g.add(lid);
  // il coperchio si sfila in verticale lungo il collare, poi si sposta di lato e si appoggia inclinato
  const set = (o) => {
    const up = smooth(o / 0.55) * 0.62;
    const side = smooth((o - 0.45) / 0.55);
    lid.position.set(side * 0.95, Hb + up - side * 0.5, side * 0.1);
    lid.rotation.z = -side * 0.32;
  };
  set(0);
  return { group: g, set, height: Hb + Hl };
}

/** Parete a soffietto: pannelli in catena con pieghe alternate a monte e a valle. */
export function accordion({ n = 12, pw = 0.6, h = 3, t = 0.022, front, back, edge = edgeMaterial(), textTex = null }) {
  const g = new THREE.Group();
  const links = [];
  let parent = g;
  for (let i = 0; i < n; i++) {
    const pv = new THREE.Group();
    if (i > 0) pv.position.x = pw;
    parent.add(pv);
    let geo = roundedBox(pw - 0.004, h, t, 0.006, 1);
    let mf = Array.isArray(front) ? front[i % front.length] : front;
    if (textTex) {
      geo = geo.clone();
      const uv = geo.attributes.uv, pos = geo.attributes.position;
      for (let k = 0; k < pos.count; k++) uv.setXY(k, (i + pos.getX(k) / pw + 0.5) / n, pos.getY(k) / h + 0.5);
      mf = textTex;
    }
    const m = shade(new THREE.Mesh(geo, [edge, edge, edge, edge, mf, back]));
    m.position.set(pw / 2, h / 2, 0);
    pv.add(m);
    links.push(pv);
    parent = pv;
  }
  /** a: angolo di piega (0 = parete piatta). */
  const set = (a) => { links.forEach((l, i) => { l.rotation.y = i === 0 ? a : (i % 2 ? -2 * a : 2 * a); }); };
  set(0);
  return { group: g, set, links, length: n * pw };
}

export { seg };
