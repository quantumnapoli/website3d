// Tavolo da biliardo clay: telaio nero con angolari argento, panno rosso, sponde, sei buche, palle numerate
// (texture disegnate), triangolo di palle, stecca. Il metodo dello studio si gioca qui: quattro palle,
// una per passo (Attract, Engage, Remember, Act), finiscono in buca una alla volta.
import * as THREE from 'three';
import { rbox, lathe, rcyl, rrect, extrude, sph, cyl, torus, mk, group, canvasTex } from '../clay.js';

export const BALL_R = 0.038;
export const TABLE = { w: 2.54, d: 1.37, h: 0.8 }; // piano di gioco (interno alle sponde)

const BALL_COLORS = ['#f4f1e8', '#f2c230', '#2a4fd6', '#e0262f', '#5b2a8a', '#f07a1e', '#1f8a3e', '#7a1f24', '#18181c'];
export function ballTexture(n) {
  const solid = n <= 8;
  const color = n === 0 ? BALL_COLORS[0] : BALL_COLORS[((n - 1) % 8) + 1];
  return canvasTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = solid ? color : '#f4f1e8'; ctx.fillRect(0, 0, w, h);
    if (!solid) { ctx.fillStyle = color; ctx.fillRect(0, h * 0.26, w, h * 0.48); }
    if (n > 0) {
      for (const cx of [w * 0.25, w * 0.75]) {
        ctx.fillStyle = '#f7f5ee'; ctx.beginPath(); ctx.ellipse(cx, h / 2, 22, 30, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#121215'; ctx.font = '700 30px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(n), cx, h / 2 + 1);
      }
    } else {
      ctx.fillStyle = '#e0262f'; ctx.beginPath(); ctx.arc(w * 0.25, h / 2, 6, 0, Math.PI * 2); ctx.fill();
    }
  });
}

export function ballMaterial(n) {
  return new THREE.MeshPhysicalMaterial({ map: ballTexture(n), roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 });
}

export function poolTable(M) {
  const g = new THREE.Group();
  const { w, d, h } = TABLE;
  const rail = 0.16; // larghezza del bordo
  const W = w + rail * 2, D = d + rail * 2;
  // gambe tozze arrotondate e corpo
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    mk(rbox(0.26, h - 0.2, 0.26, 0.06, 6), M.black, { parent: g, pos: [x * (W / 2 - 0.42), (h - 0.2) / 2, z * (D / 2 - 0.3)] });
    mk(rbox(0.3, 0.05, 0.3, 0.02, 4), M.black, { parent: g, pos: [x * (W / 2 - 0.42), 0.025, z * (D / 2 - 0.3)] });
  }
  mk(rbox(W - 0.14, 0.2, D - 0.14, 0.05, 6), M.black, { parent: g, pos: [0, h - 0.17, 0] });
  // piano in panno
  mk(rbox(w + 0.04, 0.04, d + 0.04, 0.01, 3), M.felt, { parent: g, pos: [0, h - 0.02, 0] });
  // telaio superiore con il buco del piano
  const frame = rrect(W, D, 0.12, new THREE.Shape());
  frame.holes.push(rrect(w + 0.06, d + 0.06, 0.02, new THREE.Path()));
  const fg = extrude(frame, 0.08, { bevel: 0.025, bevelSeg: 6, curveSeg: 16 });
  fg.rotateX(-Math.PI / 2);
  mk(fg, M.black, { parent: g, pos: [0, h + 0.02, 0] });
  // sponde in panno (più scure) fra le buche
  const segLen = w / 2 - 0.15;
  for (const sz of [-1, 1]) for (const sx of [-1, 1]) mk(rbox(segLen, 0.05, 0.06, 0.02, 4), M.cushion, { parent: g, pos: [sx * (w / 4), h + 0.035, sz * (d / 2 + 0.0)] });
  for (const sx of [-1, 1]) mk(rbox(0.06, 0.05, d - 0.2, 0.02, 4), M.cushion, { parent: g, pos: [sx * (w / 2), h + 0.035, 0] });
  // buche con angolari argento
  const pockets = [];
  for (const [x, z] of [[-1, -1], [0, -1], [1, -1], [-1, 1], [0, 1], [1, 1]]) {
    const px = x * (w / 2 + (x ? 0.01 : 0)), pz = z * (d / 2 + 0.02);
    mk(cyl(0.065, 0.06, 0.06, 28), M.pocket, { parent: g, pos: [px, h + 0.0, pz], receive: false });
    const capW = x ? 0.24 : 0.2;
    mk(rbox(capW, 0.03, 0.12, 0.03, 5), M.silver, { parent: g, pos: [px + x * 0.04, h + 0.065, pz + z * 0.06] });
    if (x) mk(rbox(0.12, 0.03, capW, 0.03, 5), M.silver, { parent: g, pos: [px + x * 0.06, h + 0.065, pz + z * 0.04] });
    pockets.push(new THREE.Vector3(px, h + 0.02, pz));
  }
  // diamanti sul telaio
  for (let i = 1; i < 8; i++) if (i !== 4) for (const sz of [-1, 1]) mk(sph(0.008, 10, 8), M.silver, { parent: g, pos: [-w / 2 + (i / 8) * w, h + 0.085, sz * (D / 2 - 0.07)], scale: [1, 0.4, 1], cast: false });
  g.userData = { pockets, surfaceY: h + 0.02 + BALL_R };
  return g;
}

// triangolo di palle decorativo
export function rack(materials) {
  const g = new THREE.Group();
  const r = BALL_R;
  let n = 5;
  const order = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
  let k = 0;
  for (let row = 0; row < 4 && k < order.length; row++) {
    for (let i = 0; i <= row && k < order.length; i++) {
      mk(sph(r, 32, 24), materials(order[k++]), { parent: g, pos: [row * r * 1.74, 0, (i - row / 2) * r * 2.01], rot: [Math.random() * 6, Math.random() * 6, 0] });
      n++;
    }
  }
  return g;
}

// stecca
export function cue(M) {
  const g = new THREE.Group();
  const L = 1.45;
  mk(lathe([[0, 0], [0.007, 0.002], [0.007, 0.012], [0.0075, 0.03], [0.009, 0.5], [0.012, 0.9], [0.0125, 0.92], [0.014, 1.0], [0.016, L - 0.02], [0.012, L], [0, L]], 24), M.cueWood, { parent: g, rot: [0, 0, -Math.PI / 2] });
  mk(cyl(0.0072, 0.0072, 0.014, 16), M.white, { parent: g, pos: [0.019, 0, 0], rot: [0, 0, Math.PI / 2] });
  mk(cyl(0.0145, 0.0161, 0.4, 20), M.black, { parent: g, pos: [L - 0.22, 0, 0], rot: [0, 0, Math.PI / 2] });
  g.userData.dynamic = true;
  return g;
}
