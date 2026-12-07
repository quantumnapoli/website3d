// Cabinato arcade e flipper in clay, ad alto dettaglio.
// Il cabinato guarda verso +z locale: fianchi estrusi dalla sagoma classica, CRT con vetro curvo,
// plancia inclinata con joystick e pulsanti concavi, gettoniera con le fessure illuminate, marquee
// retroilluminato con i due bottoni del brand. Il flipper ha il lato giocatore verso +z.
import * as THREE from 'three';
import { rbox, lathe, rcyl, rrect, extrude, tube, sph, cyl, torus, mk, group, canvasTex } from '../clay.js';

/* ---------------- grafica su canvas ---------------- */
function pixelText(ctx, text, x, y, px, color) {
  // carattere a punti 5×7, disegnato a mano: niente font esterni
  const F = {
    A: '01110100011000111111100011000110001', B: '11110100011000111110100011000111110', C: '01110100011000010000100001000101110',
    D: '11110100011000110001100011000111110', E: '11111100001000011110100001000011111', G: '01110100011000010111100011000101111',
    I: '01110001000010000100001000010001110', M: '10001110111010110101100011000110001', N: '10001110011010110011100011000110001',
    O: '01110100011000110001100011000101110', P: '11110100011000111110100001000010000', R: '11110100011000111110101001001010001',
    S: '01111100001000001110000010000111110', T: '11111001000010000100001000010000100', U: '10001100011000110001100011000101110',
    X: '10001100010101000100010101000110001', Y: '10001100010101000100001000010000100', L: '10000100001000010000100001000011111',
    H: '10001100011000111111100011000110001', '2': '01110100010000100010001000100011111', '1': '00100011000010000100001000010001110',
    '0': '01110100011001110101110011000101110', '3': '11110000010000101110000010000111110', '4': '00010001100101010010111110001000010',
    '5': '11111100001111000001000011000101110', '6': '00110010001000011110100011000101110', '7': '11111000010001000100010000100001000',
    '8': '01110100011000101110100011000101110', '9': '01110100011000101111000010001001100', ' ': '00000000000000000000000000000000000',
    '/': '00001000100010001000100010000000000', '·': '00000000000000000100000000000000000', '-': '00000000000000011111000000000000000', '!': '00100001000010000100001000000000100',
  };
  ctx.fillStyle = color;
  let cx = x;
  for (const ch of text.toUpperCase()) {
    const f = F[ch] || F[' '];
    for (let i = 0; i < 35; i++) if (f[i] === '1') ctx.fillRect(cx + (i % 5) * px, y + Math.floor(i / 5) * px, px * 0.86, px * 0.86);
    cx += px * 6;
  }
  return cx - x;
}
export { pixelText };
export const pixelWidth = (text, px) => text.length * px * 6 - px;

function marqueeTex() {
  return canvasTex(1024, 360, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#1b1b22'); g.addColorStop(1, '#0c0c10');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // raggi di luce
    ctx.globalAlpha = 0.18;
    for (let i = 0; i < 14; i++) { ctx.fillStyle = i % 2 ? '#ff3b47' : '#3461ff'; ctx.beginPath(); ctx.moveTo(w / 2, h * 1.2); ctx.lineTo(i * (w / 13) - 40, -20); ctx.lineTo(i * (w / 13) + 30, -20); ctx.fill(); }
    ctx.globalAlpha = 1;
    // i due bottoni del brand, lucidi
    for (const [x, c1, c2] of [[w / 2 - 105, '#ff7a83', '#e3122a'], [w / 2 + 105, '#7d9bff', '#1f45e6']]) {
      const r = 92;
      const rg = ctx.createRadialGradient(x - 30, h * 0.42 - 34, 8, x, h * 0.42, r);
      rg.addColorStop(0, '#ffffff'); rg.addColorStop(0.18, c1); rg.addColorStop(1, c2);
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, h * 0.42, r, 0, Math.PI * 2); ctx.fill();
    }
    const label = 'EXPERIMENTS';
    const px = 7;
    pixelText(ctx, label, (w - pixelWidth(label, px)) / 2, h - 62, px, '#f3f2ee');
  });
}

function panelTex() {
  return canvasTex(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#141418'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ff3b47'; ctx.lineWidth = 10; ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.moveTo(-10, h * 0.85); ctx.bezierCurveTo(w * 0.3, h * 0.55, w * 0.6, h * 1.1, w + 10, h * 0.7); ctx.stroke();
    ctx.strokeStyle = '#3461ff';
    ctx.beginPath(); ctx.moveTo(-10, h * 0.95); ctx.bezierCurveTo(w * 0.35, h * 0.68, w * 0.62, h * 1.2, w + 10, h * 0.82); ctx.stroke();
    ctx.globalAlpha = 1;
    pixelText(ctx, 'PREV', 236, 30, 4, '#ff7a83');
    pixelText(ctx, 'NEXT', 356, 30, 4, '#8fa8ff');
  });
}

function grilleTex() {
  return canvasTex(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#18181d'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#050507';
    for (let y = 8; y < h; y += 10) for (let x = 8 + ((y / 10) % 2) * 5; x < w; x += 10) { ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill(); }
  });
}

function playfieldTex() {
  return canvasTex(512, 1024, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#1b2a8f'); g.addColorStop(0.5, '#3a1d7a'); g.addColorStop(1, '#a3122c');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // stella esplosa al centro
    ctx.save(); ctx.translate(w / 2, h * 0.45);
    for (let i = 0; i < 24; i++) { ctx.rotate(Math.PI / 12); ctx.fillStyle = i % 2 ? '#ffcf3a' : '#ff5a1f'; ctx.globalAlpha = 0.55; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(18, -260); ctx.lineTo(-18, -260); ctx.fill(); }
    ctx.restore(); ctx.globalAlpha = 1;
    // fulmine
    ctx.fillStyle = '#fff6c2';
    ctx.beginPath(); ctx.moveTo(300, 330); ctx.lineTo(205, 520); ctx.lineTo(262, 520); ctx.lineTo(200, 700); ctx.lineTo(330, 470); ctx.lineTo(268, 470); ctx.lineTo(330, 330); ctx.closePath(); ctx.fill();
    // corsie e frecce
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6; ctx.globalAlpha = 0.9;
    for (const x of [130, 200, 312, 382]) { ctx.beginPath(); ctx.moveTo(x, 40); ctx.lineTo(x, 170); ctx.stroke(); }
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = ['#ff3b47', '#ffcf3a', '#3be0ff', '#ff3b47', '#ffcf3a'][i];
      const y = 760 + i * 34; ctx.beginPath(); ctx.moveTo(w / 2, y - 18); ctx.lineTo(w / 2 + 34, y + 12); ctx.lineTo(w / 2 - 34, y + 12); ctx.fill();
    }
    for (const [x, y, c] of [[90, 600, '#ff3b47'], [420, 600, '#3461ff'], [110, 260, '#3be0ff'], [400, 260, '#ffcf3a']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, 22, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.stroke(); }
    ctx.globalAlpha = 1;
    pixelText(ctx, '2B', w / 2 - 38, h * 0.9 - 10, 7, '#ffffff');
  });
}

function backboxTex() {
  return canvasTex(1024, 820, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, h, 0, 0);
    g.addColorStop(0, '#ff2a12'); g.addColorStop(0.45, '#ff8a1a'); g.addColorStop(0.75, '#7a0f1a'); g.addColorStop(1, '#1a0a12');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // fiamme
    for (let i = 0; i < 26; i++) {
      const x = (i / 25) * w, hh = 260 + Math.sin(i * 1.7) * 120 + (i % 3) * 60;
      const fg = ctx.createLinearGradient(0, h, 0, h - hh);
      fg.addColorStop(0, '#fff3a0'); fg.addColorStop(0.4, '#ffb21a'); fg.addColorStop(1, 'rgba(255,60,20,0)');
      ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(x - 60, h); ctx.quadraticCurveTo(x - 10, h - hh * 0.6, x + Math.sin(i) * 30, h - hh); ctx.quadraticCurveTo(x + 20, h - hh * 0.5, x + 60, h); ctx.fill();
    }
    // fulmine
    ctx.fillStyle = '#ffffff'; ctx.shadowColor = '#ffe680'; ctx.shadowBlur = 30;
    ctx.beginPath(); ctx.moveTo(600, 120); ctx.lineTo(430, 420); ctx.lineTo(530, 420); ctx.lineTo(420, 700); ctx.lineTo(650, 340); ctx.lineTo(545, 340); ctx.lineTo(640, 120); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    // punteggio
    ctx.fillStyle = '#0b0b0e'; ctx.fillRect(250, 30, 524, 70);
    pixelText(ctx, '002 450', 300, 42, 7.5, '#ff9a2e');
  });
}

/* ---------------- cabinato ---------------- */
export function arcadeCabinet(M) {
  const g = new THREE.Group();
  const W = 0.62; // larghezza interna fra i fianchi
  // sagoma del fianco (z, y)
  const P = [[-0.4, 0], [0.3, 0], [0.3, 0.84], [0.43, 0.93], [0.43, 1.0], [0.2, 1.12], [0.1, 1.56], [0.24, 1.62], [0.24, 1.85], [0.17, 1.89], [-0.4, 1.89]];
  const s = new THREE.Shape(); P.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y))); s.closePath();
  const side = extrude(s, 0.035, { bevel: 0.012, bevelSeg: 4, curveSeg: 4 });
  side.rotateY(-Math.PI / 2);
  for (const sx of [-1, 1]) {
    mk(side, M.red, { parent: g, pos: [sx * (W / 2 + 0.0175), 0, 0] });
    // profilo in gomma (T-molding) lungo il bordo frontale
    mk(tube(P.slice(1, 10).map(([z, y]) => [sx * (W / 2 + 0.0175), y, z + 0.004]), 0.011, { seg: 120, radial: 8, tension: 0 }), M.black, { parent: g });
    // decalcomania laterale: fulmine bianco
    const b = new THREE.Shape();
    [[0.05, 1.5], [-0.12, 1.12], [-0.02, 1.12], [-0.16, 0.7], [0.08, 1.2], [-0.02, 1.2], [0.1, 1.5]].forEach(([z, y], i) => (i ? b.lineTo(z, y) : b.moveTo(z, y)));
    const bolt = extrude(b, 0.006, { bevel: 0.002, bevelSeg: 2, curveSeg: 2 });
    bolt.rotateY(-Math.PI / 2);
    mk(bolt, M.white, { parent: g, pos: [sx * (W / 2 + 0.037), 0, -0.05], cast: false });
  }
  // corpo frontale e posteriore
  mk(rbox(W, 0.84, 0.03, 0.01, 3), M.black, { parent: g, pos: [0, 0.42, 0.285] });
  mk(rbox(W, 1.89, 0.03, 0.01, 3), M.black, { parent: g, pos: [0, 0.945, -0.385] });
  mk(rbox(W, 0.03, 0.6, 0.01, 3), M.black, { parent: g, pos: [0, 1.875, -0.11] });
  mk(rbox(W + 0.02, 0.1, 0.04, 0.012, 3), M.steel, { parent: g, pos: [0, 0.05, 0.3] }); // zoccolo
  // gettoniera con fessure illuminate
  const door = group(g, [0, 0.5, 0.303]);
  mk(rbox(0.28, 0.34, 0.02, 0.012, 4), M.steel, { parent: door });
  for (const x of [-0.065, 0.065]) {
    mk(rbox(0.06, 0.09, 0.012, 0.008, 3), M.black, { parent: door, pos: [x, 0.07, 0.012] });
    mk(rbox(0.012, 0.05, 0.006, 0.003, 2), M.coinLit, { parent: door, pos: [x, 0.07, 0.02], cast: false });
    mk(rbox(0.05, 0.03, 0.01, 0.006, 2), M.blackMatte, { parent: door, pos: [x, -0.07, 0.012] });
  }
  mk(cyl(0.012, 0.012, 0.02, 12), M.chrome, { parent: door, pos: [0, -0.13, 0.012], rot: [Math.PI / 2, 0, 0] });

  // plancia inclinata
  const a = Math.atan2(0.12, 0.23);
  const panel = group(g, [0, 1.065, 0.315], [a, 0, 0]);
  mk(rbox(W + 0.1, 0.035, 0.27, 0.014, 4), M.black, { parent: panel });
  mk(new THREE.PlaneGeometry(W + 0.06, 0.24), M.panelArt, { parent: panel, pos: [0, 0.0182, 0], rot: [-Math.PI / 2, 0, 0], cast: false });
  // joystick
  const joy = group(panel, [-0.2, 0.018, 0.0]);
  mk(cyl(0.035, 0.04, 0.012, 24), M.blackMatte, { parent: joy });
  const stick = group(joy, [0, 0.006, 0]);
  stick.userData.dynamic = true;
  mk(cyl(0.007, 0.007, 0.09, 12), M.chrome, { parent: stick, pos: [0, 0.045, 0] });
  mk(sph(0.029, 28, 20), M.red, { parent: stick, pos: [0, 0.1, 0] });
  // pulsanti concavi
  const btn = (mat, r = 0.026) => {
    const b = new THREE.Group();
    mk(lathe([[0, 0], [r + 0.008, 0], [r + 0.009, 0.006], [r + 0.004, 0.009], [0, 0.009]], 28), M.blackMatte, { parent: b });
    const cap = mk(lathe([[0, 0.012], [r * 0.6, 0.014], [r, 0.02], [r, 0.006], [0, 0.006]], 28), mat, { parent: b, dynamic: true });
    return { b, cap };
  };
  const buttons = [];
  [[-0.05, 0.04, M.red], [0.02, 0.06, M.blueBtn], [0.09, 0.05, M.red], [-0.04, -0.04, M.blueBtn], [0.03, -0.02, M.red], [0.1, -0.03, M.blueBtn]].forEach(([x, z, m]) => {
    const { b } = btn(m, 0.022); b.position.set(x, 0.017, z); panel.add(b);
  });
  // i due pulsanti grandi: precedente (rosso) e successivo (blu)
  const prev = btn(M.red, 0.034); prev.b.position.set(0.18, 0.017, 0.035); panel.add(prev.b);
  const next = btn(M.blueBtn, 0.034); next.b.position.set(0.26, 0.017, 0.035); panel.add(next.b);
  prev.b.userData.dynamic = next.b.userData.dynamic = true;
  // start 1P / 2P illuminati
  for (const x of [-0.08, 0.0]) { const st = btn(M.startLit, 0.012); st.b.position.set(x, 0.017, -0.1); panel.add(st.b); }

  // cornice dello schermo inclinata e CRT curvo
  const tilt = -Math.atan2(0.1, 0.44);
  const bez = group(g, [0, 1.34, 0.15], [tilt, 0, 0]);
  const frame = new THREE.Shape(); rrect(W, 0.451, 0.01, frame);
  frame.holes.push(rrect(0.5, 0.38, 0.04, new THREE.Path()));
  mk(extrude(frame, 0.025, { bevel: 0.008, bevelSeg: 3, curveSeg: 10 }), M.bezel, { parent: bez });
  mk(rbox(0.56, 0.42, 0.02, 0.01, 2), M.black, { parent: bez, pos: [0, 0, -0.03] });
  const crtGeo = new THREE.PlaneGeometry(0.5, 0.38, 32, 24);
  const cp = crtGeo.attributes.position;
  for (let i = 0; i < cp.count; i++) { const x = cp.getX(i) / 0.25, y = cp.getY(i) / 0.19; cp.setZ(i, 0.022 * (1 - x * x * 0.55) * (1 - y * y * 0.55) - 0.012); }
  crtGeo.computeVertexNormals();
  const crt = mk(crtGeo, M.screenOff, { parent: bez, pos: [0, 0, -0.004], cast: false, dynamic: true });
  const glass = mk(crtGeo.clone().translate(0, 0, 0.0025), M.crtGlass, { parent: bez, pos: [0, 0, -0.004], cast: false, dynamic: true });
  glass.userData.noAO = true;
  // area altoparlanti sotto il marquee
  const sp = group(g, [0, 1.59, 0.17], [Math.atan2(0.14, 0.06) - Math.PI / 2, 0, 0]);
  mk(new THREE.PlaneGeometry(W - 0.02, 0.145), M.grille, { parent: sp, cast: false });
  // marquee retroilluminato
  const mq = mk(rbox(W, 0.23, 0.02, 0.006, 2), M.marquee, { parent: g, pos: [0, 1.735, 0.235], cast: false, dynamic: true });
  mk(rbox(W + 0.01, 0.02, 0.05, 0.008, 2), M.chrome, { parent: g, pos: [0, 1.62, 0.235] });
  mk(rbox(W + 0.01, 0.02, 0.05, 0.008, 2), M.chrome, { parent: g, pos: [0, 1.85, 0.235] });

  g.userData = { crt, glass, prev: prev.b, next: next.b, prevCap: prev.cap, nextCap: next.cap, stick, marquee: mq, bezel: bez };
  return g;
}

/* ---------------- flipper ---------------- */
export function pinball(M) {
  const g = new THREE.Group();
  const L = 1.3, Wd = 0.66;
  const yF = 0.8, yB = 0.92; // altezza del piano davanti e dietro
  const slope = Math.atan2(yB - yF, L);
  // gambe cromate con piedini
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const h = z < 0 ? yB - 0.32 : yF - 0.32;
    const leg = group(g, [x * (Wd / 2 - 0.05), 0, z * (L / 2 - 0.07)]);
    mk(lathe([[0, 0], [0.03, 0], [0.032, 0.01], [0.018, 0.02], [0.024, 0.04], [0.026, h], [0, h]], 24), M.chrome, { parent: leg });
    mk(rbox(0.07, 0.1, 0.07, 0.01, 3), M.chrome, { parent: leg, pos: [0, h - 0.02, 0] });
  }
  // cassa inclinata
  const body = group(g, [0, (yF + yB) / 2 - 0.16, 0], [slope, 0, 0]);
  mk(rbox(Wd, 0.32, L, 0.03, 5), M.red, { parent: body });
  mk(rbox(Wd + 0.02, 0.03, L + 0.02, 0.012, 3), M.black, { parent: body, pos: [0, 0.155, 0] });
  // fulmine sui fianchi
  for (const sx of [-1, 1]) {
    const b = new THREE.Shape();
    [[0.1, 0.12], [-0.12, -0.02], [-0.03, -0.02], [-0.16, -0.13], [0.1, 0.03], [0.0, 0.03], [0.14, 0.12]].forEach(([z, y], i) => (i ? b.lineTo(z * 2.2, y) : b.moveTo(z * 2.2, y)));
    const bolt = extrude(b, 0.006, { bevel: 0.002, bevelSeg: 2, curveSeg: 2 });
    bolt.rotateY(sx * Math.PI / 2);
    mk(bolt, M.white, { parent: body, pos: [sx * (Wd / 2 + 0.003), 0, 0.05], cast: false });
  }
  // campo di gioco sotto il vetro
  const pf = group(body, [0, 0.16, 0]);
  mk(new THREE.PlaneGeometry(Wd - 0.08, L - 0.08), M.playfield, { parent: pf, rot: [-Math.PI / 2, 0, 0], pos: [0, 0.002, 0], cast: false });
  for (const sx of [-1, 1]) mk(rbox(0.03, 0.05, L - 0.04, 0.012, 3), M.chrome, { parent: pf, pos: [sx * (Wd / 2 - 0.025), 0.02, 0] });
  // bumper
  const bumpers = [];
  for (const [x, z] of [[-0.1, -0.28], [0.1, -0.28], [0, -0.14]]) {
    const b = group(pf, [x, 0, z]);
    mk(rcyl(0.05, 0.03, 0.008, 28), M.white, { parent: b });
    mk(cyl(0.035, 0.035, 0.03, 24), M.bumperLit, { parent: b, pos: [0, 0.04, 0], cast: false, dynamic: true });
    mk(rcyl(0.055, 0.016, 0.008, 28), M.red, { parent: b, pos: [0, 0.055, 0] });
    bumpers.push(b);
  }
  // alette (flipper) e fionde
  const flippers = [];
  for (const sx of [-1, 1]) {
    const s = new THREE.Shape();
    s.absarc(0, 0, 0.02, Math.PI / 2, Math.PI * 1.5, false); s.lineTo(0.11, -0.008); s.absarc(0.11, 0, 0.008, -Math.PI / 2, Math.PI / 2, false); s.closePath();
    const fg = extrude(s, 0.022, { bevel: 0.004, bevelSeg: 2, curveSeg: 12 }); fg.rotateX(-Math.PI / 2);
    const piv = group(pf, [sx * 0.11, 0.02, L / 2 - 0.2]);
    const f = mk(fg, M.white, { parent: piv, rot: [0, sx > 0 ? Math.PI : 0, 0] });
    mk(cyl(0.006, 0.006, 0.024, 10), M.red, { parent: piv, pos: [0, 0.004, 0] });
    piv.rotation.y = sx * 0.45;
    piv.userData = { side: sx, rest: sx * 0.45, dynamic: true };
    flippers.push(piv);
    void f;
    const sl = new THREE.Shape(); sl.moveTo(0, 0); sl.lineTo(0, 0.14); sl.lineTo(sx * 0.07, 0.02); sl.closePath();
    const sg = extrude(sl, 0.03, { bevel: 0.006, bevelSeg: 2, curveSeg: 2 }); sg.rotateX(-Math.PI / 2);
    mk(sg, M.white, { parent: pf, pos: [sx * 0.2, 0.02, L / 2 - 0.3] });
  }
  const ball = mk(sph(0.0135, 24, 18), M.chrome, { parent: pf, pos: [0.245, 0.016, L / 2 - 0.2], dynamic: true });
  // lanciapalla e barra di chiusura
  const plunger = group(body, [Wd / 2 - 0.06, 0.06, L / 2 + 0.01]);
  mk(cyl(0.006, 0.006, 0.08, 10), M.chrome, { parent: plunger, pos: [0, 0, 0.04], rot: [Math.PI / 2, 0, 0] });
  mk(rcyl(0.018, 0.04, 0.012, 20), M.red, { parent: plunger, pos: [0, 0, 0.08], rot: [Math.PI / 2, 0, 0] });
  plunger.userData.dynamic = true;
  mk(rbox(Wd + 0.02, 0.035, 0.06, 0.014, 4), M.chrome, { parent: body, pos: [0, 0.165, L / 2 - 0.02] });
  // gettoniera frontale
  const front = group(body, [0, -0.02, L / 2 + 0.003]);
  mk(rbox(0.24, 0.2, 0.012, 0.01, 3), M.steel, { parent: front });
  for (const x of [-0.05, 0.05]) mk(rbox(0.01, 0.04, 0.006, 0.003, 2), M.coinLit, { parent: front, pos: [x, 0.03, 0.008], cast: false });
  mk(rcyl(0.016, 0.01, 0.005, 16), M.startLit, { parent: body, pos: [-Wd / 2 + 0.08, 0.06, L / 2 + 0.006], rot: [Math.PI / 2, 0, 0] });
  // vetro
  const glass = mk(new THREE.PlaneGeometry(Wd - 0.03, L - 0.03), M.pinGlass, { parent: pf, rot: [-Math.PI / 2, 0, 0], pos: [0, 0.06, 0], cast: false, dynamic: true });
  glass.userData.noAO = true;
  // alzata luminosa
  const bb = group(g, [0, yB + 0.02, -L / 2 + 0.06]);
  mk(rbox(Wd, 0.1, 0.16, 0.02, 4), M.black, { parent: bb, pos: [0, 0.05, 0] });
  mk(rbox(Wd, 0.62, 0.2, 0.025, 5), M.red, { parent: bb, pos: [0, 0.41, -0.01] });
  mk(rbox(Wd - 0.06, 0.52, 0.02, 0.01, 2), M.black, { parent: bb, pos: [0, 0.41, 0.092] });
  const art = mk(new THREE.PlaneGeometry(Wd - 0.1, 0.48), M.backbox, { parent: bb, pos: [0, 0.41, 0.103], cast: false, dynamic: true });
  mk(rbox(Wd + 0.02, 0.03, 0.22, 0.012, 3), M.chrome, { parent: bb, pos: [0, 0.73, -0.01] });

  g.userData = { flippers, ball, bumpers, backbox: art, plunger, L, Wd, pf };
  return g;
}

/* ---------------- materiali propri di cabinato e flipper ---------------- */
export function arcadeMaterials() {
  const marquee = marqueeTex();
  const backbox = backboxTex();
  return {
    marquee: new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffffff, emissiveMap: marquee, emissiveIntensity: 1.25, roughness: 0.35 }),
    panelArt: new THREE.MeshStandardMaterial({ map: panelTex(), roughness: 0.4 }),
    grille: new THREE.MeshStandardMaterial({ map: grilleTex(), roughness: 0.7 }),
    playfield: (() => { const t = playfieldTex(); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.3, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.35 }); })(),
    backbox: new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffffff, emissiveMap: backbox, emissiveIntensity: 1.3, roughness: 0.3 }),
    pinGlass: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.12, envMapIntensity: 1.4, depthWrite: false }),
    crtGlass: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.1, envMapIntensity: 1.6, clearcoat: 1, depthWrite: false }),
    bezel: new THREE.MeshPhysicalMaterial({ color: 0x0d0d10, roughness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.2 }),
    bumperLit: new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xffd34a, emissiveIntensity: 2.2 }),
  };
}
