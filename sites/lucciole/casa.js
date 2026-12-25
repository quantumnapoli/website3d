// Lucciole: l'albergo. Tutto procedurale: muri di calce, archi, nove stanze arredate, scoglio, scala, cipressi.
// Ogni pezzo porta colore (color), tipo (aKind) e stanza (aRoom): lo shader in luce.js li usa per la luce delle camere.
import * as THREE from 'three';
import { roundedBox, archShape, tube } from './_shared/engine/immersive/index.js';

export const COL = 3.1, ROW = 2.75, DEPTH = 4.2, SEA = -6.2;
export const LAMP = [1.12, .86, -1.02];
export const roomAt = (i) => ({ ix: i % 3, iy: Math.floor(i / 3), x: (i % 3 - 1) * COL, y: Math.floor(i / 3) * ROW });

function rng(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

class Bag { // raccoglie pezzi e li fonde in una sola geometria
  constructor() { this.parts = []; }
  add(geo, color, { pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], kind = 0, room = -1 } = {}) {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone());
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...scale)));
    this.parts.push({ g, c: new THREE.Color(color), kind, room });
    return this;
  }
  build() {
    const n = this.parts.reduce((s, p) => s + p.g.attributes.position.count, 0);
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), kind = new Float32Array(n), room = new Float32Array(n);
    let o = 0;
    for (const { g, c, kind: k, room: r } of this.parts) {
      const m = g.attributes.position.count;
      pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
      for (let i = 0; i < m; i++) { const a = g.attributes.color; col.set(a ? [a.getX(i), a.getY(i), a.getZ(i)] : [c.r, c.g, c.b], (o + i) * 3); kind[o + i] = k; room[o + i] = r; }
      o += m;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    out.setAttribute('aKind', new THREE.BufferAttribute(kind, 1)); out.setAttribute('aRoom', new THREE.BufferAttribute(room, 1));
    return out;
  }
}

const LIME = '#f4eee8', IRON = '#3a2146', WOOD = '#a9704a';
const box = (w, h, d, r = .03) => roundedBox(w, h, d, r, 2);

export function buildHotel(rooms) {
  const W = COL * 3, H = ROW * 3, R = rng(77);
  const body = new Bag(), door = new Bag(), land = new Bag();

  // --- facciata con nove portefinestre (gruppo a sé: si apre come una casa di bambola) ---
  const s = new THREE.Shape(); s.moveTo(-W / 2 - .2, -.1); s.lineTo(W / 2 + .2, -.1); s.lineTo(W / 2 + .2, H + .55); s.quadraticCurveTo(W / 2 + .2, H + .75, W / 2, H + .75); s.lineTo(-W / 2, H + .75); s.quadraticCurveTo(-W / 2 - .2, H + .75, -W / 2 - .2, H + .55); s.lineTo(-W / 2 - .2, -.1);
  const aw = 1.3, ah = 2.08, ar = aw / 2;
  for (let i = 0; i < 9; i++) {
    const { x, y } = roomAt(i), p = new THREE.Path();
    p.moveTo(x - ar, y + .02); p.lineTo(x - ar, y + ah - ar); p.absarc(x, y + ah - ar, ar, Math.PI, 0, true); p.lineTo(x + ar, y + .02); p.lineTo(x - ar, y + .02); s.holes.push(p);
  }
  door.add(new THREE.ExtrudeGeometry(s, { depth: .26, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2, curveSegments: 18 }), LIME, { pos: [0, 0, -.10] });
  const curtain = new THREE.PlaneGeometry(.46, 2.02, 26, 6);
  { const P = curtain.attributes.position; for (let i = 0; i < P.count; i++) { const v = (P.getY(i) + 1.01) / 2.02; P.setZ(i, Math.sin(P.getX(i) * 46) * .035 * (1.1 - v * .4)); P.setX(i, P.getX(i) * (.72 + .28 * (1 - v))); } curtain.computeVertexNormals(); }
  const bar = new THREE.CylinderGeometry(.013, .013, .86, 5);
  for (let i = 0; i < 9; i++) {
    const { x, y } = roomAt(i);
    for (const k of [-1, 1]) {
      door.add(curtain, '#fff6ee', { pos: [x + k * .56, y + 1.02, -.26], kind: 1, room: i });
      const sh = archShape(.64, 2.02); // scuri a mezzo arco
      const half = new THREE.Shape(); half.moveTo(0, 0); half.lineTo(.62, 0); half.lineTo(.62, 1.40); half.absarc(0, 1.40, .62, 0, Math.PI / 2, false); half.lineTo(0, 0);
      const g = new THREE.ExtrudeGeometry(half, { depth: .045, bevelEnabled: true, bevelSize: .01, bevelThickness: .01, bevelSegments: 1, curveSegments: 10 });
      door.add(g, '#6fa992', { pos: [x + k * 1.29, y + .03, .235], rot: [0, k > 0 ? Math.PI : 0, 0], kind: 5 });
    }
    door.add(box(1.95, .13, .82, .05), LIME, { pos: [x, y - .055, .56] });
    door.add(tube([[x - .92, y + .9, .2], [x - .92, y + .9, .86], [x - .82, y + .9, .94], [x + .82, y + .9, .94], [x + .92, y + .9, .86], [x + .92, y + .9, .2]], .022, { segments: 40, radial: 6 }), IRON, { kind: 3 });
    for (let b = 0; b <= 10; b++) door.add(bar, IRON, { pos: [x - .86 + b * .172, y + .44, .94], kind: 3 });
    for (const k of [-1, 1]) for (let b = 0; b < 3; b++) door.add(bar, IRON, { pos: [x + k * .92, y + .44, .38 + b * .2], kind: 3 });
  }
  // cornice in alto
  door.add(box(W + .7, .14, .42, .05), LIME, { pos: [0, H + .30, .12] });

  // --- corpo: muri, solai, tetto ---
  const back = -DEPTH - .1;
  for (let c = 0; c <= 3; c++) { const out = c === 0 || c === 3; body.add(box(out ? .28 : .12, H + (out ? .75 : 0), DEPTH + .1, .02), LIME, { pos: [(c - 1.5) * COL + (c === 0 ? -.12 : c === 3 ? .12 : 0), H / 2 + (out ? .32 : 0), back / 2 - .06] }); }
  body.add(box(W + .5, H + .75, .22, .03), LIME, { pos: [0, H / 2 + .32, back - .1] });
  for (let r = 0; r <= 3; r++) body.add(box(W + .1, .2, DEPTH + .08, .01), r === 3 ? LIME : '#e6d3c2', { pos: [0, r * ROW - .1, back / 2 - .05] });
  // tetto: cupola, comignolo, pergolato
  body.add(new THREE.SphereGeometry(1.25, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), LIME, { pos: [-2.9, H + .02, -2.4], scale: [1, .82, 1] });
  body.add(new THREE.CylinderGeometry(1.3, 1.34, .42, 40), LIME, { pos: [-2.9, H + .12, -2.4] });
  body.add(new THREE.SphereGeometry(.09, 12, 8), IRON, { pos: [-2.9, H + 1.12, -2.4], kind: 3 });
  for (const x of [.2, 4.1]) for (const z of [-.7, -3.4]) body.add(box(.13, 2.0, .13, .03), WOOD, { pos: [x, H + 1.0, z], kind: 3 });
  for (const z of [-.7, -3.4]) body.add(box(4.4, .1, .1, .02), WOOD, { pos: [2.15, H + 2.02, z], kind: 3 });
  for (let i = 0; i < 9; i++) body.add(box(.07, .07, 3.3, .015), WOOD, { pos: [.25 + i * .475, H + 2.1, -2.05], kind: 3 });
  body.add(box(1.5, .07, .8, .03), WOOD, { pos: [2.2, H + .74, -2], kind: 3 });
  for (const x of [1.55, 2.85]) body.add(box(.07, .74, .6, .02), WOOD, { pos: [x, H + .37, -2], kind: 3 });

  // --- arredo: stesse mura, colori diversi ---
  const headboard = new THREE.ExtrudeGeometry(archShape(1.2, 1.15), { depth: .07, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2, curveSegments: 14 });
  const innerDoor = new THREE.ExtrudeGeometry(archShape(.86, 1.95), { depth: .05, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 1, curveSegments: 14 });
  for (let i = 0; i < 9; i++) {
    const { x, y } = roomAt(i), at = (a, b, c) => [x + a, y + b, c], tint = new THREE.Color(rooms[i].cloth), o = { kind: 3 };
    body.add(headboard, tint.clone().multiplyScalar(.8), { ...o, pos: at(1.43, .06, -2.42), rot: [0, -Math.PI / 2, 0] });
    body.add(box(1.72, .26, 1.18, .06), WOOD, { ...o, pos: at(.52, .2, -2.42) });
    body.add(box(1.7, .24, 1.16, .1), '#fbf6f0', { ...o, pos: at(.52, .42, -2.42) });
    body.add(box(1.04, .15, 1.24, .07), tint, { ...o, pos: at(.18, .50, -2.42) });
    body.add(box(.05, .34, 1.2, .024), tint, { ...o, pos: at(-.35, .36, -2.42) });
    body.add(box(.2, .06, 1.25, .03), '#fffaf4', { ...o, pos: at(.72, .56, -2.42) });
    for (const k of [-1, 1]) body.add(box(.34, .16, .48, .075), '#fffdf9', { ...o, pos: at(1.14, .60, -2.42 + k * .27), rot: [0, k * .06, .18] });
    // comodino e lampada
    body.add(new THREE.CylinderGeometry(.23, .23, .05, 28), WOOD, { ...o, pos: at(1.12, .52, -1.02) });
    body.add(new THREE.CylinderGeometry(.05, .14, .5, 16), WOOD, { ...o, pos: at(1.12, .25, -1.02) });
    body.add(new THREE.CylinderGeometry(.035, .06, .16, 14), IRON, { ...o, pos: at(1.12, .62, -1.02) });
    body.add(new THREE.SphereGeometry(.165, 24, 16), '#ffffff', { pos: at(...LAMP), kind: 2, room: i });
    body.add(box(.2, .035, .14, .01), tint, { ...o, pos: at(1.02, .562, -.88), rot: [0, .5, 0] });
    // poltroncina verso la finestra
    body.add(box(.66, .2, .62, .09), tint.clone().lerp(new THREE.Color('#fff'), .35), { ...o, pos: at(-1.0, .36, -1.0), rot: [0, .55, 0] });
    body.add(box(.64, .56, .16, .075), tint.clone().lerp(new THREE.Color('#fff'), .35), { ...o, pos: at(-1.15, .62, -1.25), rot: [-.16, .55, 0] });
    for (const [a, c] of [[-.78, -.86], [-1.08, -.72], [-.92, -1.28], [-1.24, -1.12]]) body.add(new THREE.CylinderGeometry(.02, .014, .28, 8), WOOD, { ...o, pos: at(a, .14, c) });
    // tappeto, quadro, porta
    body.add(new THREE.CylinderGeometry(.86, .86, .022, 48), tint.clone().lerp(new THREE.Color('#fff2e6'), .55), { ...o, pos: at(-.5, .012, -2.0), scale: [.95, 1, 1.15] });
    body.add(box(.62, .8, .04, .012), WOOD, { ...o, pos: at(-.92, 1.45, -4.08) });
    body.add(box(.52, .70, .03, .008), tint, { ...o, pos: at(-.92, 1.45, -4.055) });
    body.add(new THREE.CircleGeometry(.15, 28), '#fff6e8', { ...o, pos: at(-.92, 1.53, -4.036) });
    body.add(innerDoor, '#8e5d49', { ...o, pos: at(.55, 0, -4.12) });
  }

  // --- scoglio: colonna di roccia con cengia, terrazza e gradini fino al mare ---
  const A = 190, T = 46, P = [], I = [];
  for (let t = 0; t <= T; t++) for (let a = 0; a <= A; a++) {
    const th = a / A * Math.PI * 2, v = t / T, y = -.12 - v * 9.4;
    const cx = Math.cos(th), sz = Math.sin(th), ridge = Math.sin(th * 7 + Math.sin(v * 5) * .9) * .30 + Math.sin(th * 17 + v * 11) * .14 + Math.sin(th * 31 - v * 23) * .07;
    const ledge = Math.sin(v * 21 + Math.sin(th * 5) * 1.4) * .16;
    const grow = 1 + .20 * v + (v < .04 ? -.05 * (1 - v / .04) : 0), rr = (ridge + ledge) * Math.min(1, v * 9);
    P.push(cx * (7.4 * grow + rr), y + Math.sin(th * 23) * .02, -1.7 + sz * (5.3 * grow + rr));
  }
  for (let t = 0; t < T; t++) for (let a = 0; a < A; a++) { const i = t * (A + 1) + a; I.push(i, i + 1, i + A + 1, i + 1, i + A + 2, i + A + 1); }
  const rock = new THREE.BufferGeometry(); rock.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); rock.setIndex(I); rock.computeVertexNormals();
  land.add(rock, '#b98d86', { kind: 4 });
  land.add(new THREE.CircleGeometry(1, 80).rotateX(-Math.PI / 2), '#eadbcf', { pos: [0, -.12, -1.7], scale: [7.1, 1, 5.05], kind: 0 });
  // parapetto della terrazza, con un varco sulla destra
  for (let k = 0; k < 40; k++) {
    const th = .10 * Math.PI + k / 39 * .80 * Math.PI; if (th < .2 * Math.PI) continue;
    land.add(box(.56, .52, .24, .07), LIME, { pos: [Math.cos(th) * 7.0, .12, -1.7 + Math.sin(th) * 4.95], rot: [0, -Math.atan2(4.95 * Math.cos(th), -7.0 * Math.sin(th)), 0] });
  }
  for (let k = 0; k < 22; k++) { const u = k / 21, th = .17 * Math.PI + u * .16 * Math.PI, g = 1.02 + u * .20; land.add(box(1.3, .5, .62, .05), LIME, { pos: [Math.cos(th - .33) * 7.35 * g, -.42 - u * 5.5, -1.7 + Math.sin(th) * 5.7 * g], rot: [0, -.5 + u * .4, 0] }); }
  land.add(box(2.6, .3, 1.5, .08), WOOD, { pos: [8.0, SEA + .18, 5.4], rot: [0, .25, 0], kind: 3 });

  // cipressi, cespugli, buganvillea
  const cone = (h, r) => { const g = new THREE.SphereGeometry(1, 22, 26); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), v = (y + 1) / 2, a = Math.atan2(p.getZ(i), p.getX(i)); const w = r * Math.sin(Math.PI * Math.pow(v, .62)) * (1 + .13 * Math.sin(a * 9 + y * 16)) + .001; p.setXYZ(i, Math.cos(a) * w, v * h, Math.sin(a) * w); } g.computeVertexNormals(); return g; };
  [[-6.0, 5.6, .62, .9], [-6.55, 4.1, .52, -1.4], [5.9, 6.3, .62, -2.6], [6.35, 4.6, .5, .4], [-5.5, 7.0, .66, -4.2]].forEach(([x, h, r, z]) => land.add(cone(h, r), '#3f6b4c', { pos: [x, -.15, z], kind: 5 }));
  const leaf = new THREE.IcosahedronGeometry(1, 1);
  for (let k = 0; k < 60; k++) { const th = R() * Math.PI, g = .80 + R() * .16; const r = .16 + R() * .3; if (Math.abs(Math.cos(th) * 7) < 4.8 && Math.sin(th) * 4.9 * g - 1.7 < 1.2) continue; land.add(leaf, R() > .5 ? '#5d8a55' : '#7aa05a', { pos: [Math.cos(th) * 7 * g, r * .4 - .1, -1.7 + Math.sin(th) * 4.9 * g], scale: [r, r * .8, r], kind: 5 }); }
  for (let k = 0; k < 300; k++) {
    const u = R(), edge = Math.pow(R(), 1.6), y = u * 7.6 + .3, r = .07 + R() * .13;
    const onSide = k % 3 !== 0;
    const p = onSide ? [4.98 + R() * .16, y, -.4 - edge * (1.2 + 2.2 * u)] : [4.9 - Math.pow(R(), 2) * 2.2, H + .75 + (R() - .4) * .3, -.05 - R() * .5];
    body.add(leaf, R() > .22 ? (R() > .5 ? '#e0368f' : '#f25aa8') : '#4d7f4f', { pos: p, scale: [r, r, r], kind: 5 });
  }
  // barchetta
  const hull = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  land.add(hull, '#f4eee8', { pos: [11.2, SEA + .42, 7.6], scale: [1.25, .48, .5], rot: [0, .5, 0], kind: 3 });
  land.add(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), WOOD, { pos: [11.2, SEA + .36, 7.6], scale: [1.16, 1, .43], rot: [0, .5, 0], kind: 3 });
  return { body: body.build(), door: door.build(), land: land.build(), hinge: [-W / 2 - .2, 0, .16] };
}
