// SALIDRITTO: le due pulsantiere del confronto, disegnate di fronte (720 x 1040). La nuova usa l'acciaio fotografato della porta.
const F = '"Atkinson Hyperlegible Next"', TAU = Math.PI * 2;
const caso = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const lin = (g, x0, y0, x1, y1, st) => { const l = g.createLinearGradient(x0, y0, x1, y1); st.forEach(([p, c]) => l.addColorStop(p, c)); return l; };
const rad = (g, x, y, r0, x1, y1, r1, st) => { const l = g.createRadialGradient(x, y, r0, x1, y1, r1); st.forEach(([p, c]) => l.addColorStop(p, c)); return l; };
const cer = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };
const POS = [[250, 730], [470, 730], [250, 560], [470, 560], [250, 390], [470, 390]], NOM = ['T', '1', '2', '3', '4', '5'];

export function disegnaVecchia(cv) {
  const g = cv.getContext('2d'), W = 720, H = 1040, R = caso(41);
  g.fillStyle = lin(g, 0, 0, W, H, [[0, '#8d6a33'], [0.16, '#c49b54'], [0.32, '#a27a3c'], [0.5, '#d2ad66'], [0.68, '#9a7337'], [0.85, '#b88f4a'], [1, '#6e5126']]); g.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${R() > 0.5 ? '255,232,180' : '50,30,8'},${R() * 0.07})`; g.fillRect(R() * W, 0, R() * 1.6, H); }
  for (let i = 0; i < 90; i++) { const x = R() * W, y = R() * H, a = R() * TAU, l = 14 + R() * 80; g.strokeStyle = `rgba(${R() > 0.35 ? '255,240,205' : '40,24,6'},${0.08 + R() * 0.22})`; g.lineWidth = 0.6 + R(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  for (let i = 0; i < 26; i++) { const x = R() * W, y = R() * H, r = 20 + R() * 90; g.fillStyle = rad(g, x, y, 0, x, y, r, [[0, `rgba(48,34,14,${0.05 + R() * 0.12})`], [1, 'rgba(48,34,14,0)']]); g.fillRect(x - r, y - r, r * 2, r * 2); }
  // alone chiaro dove si è appoggiato il dito per anni
  g.fillStyle = rad(g, 250, 730, 60, 250, 730, 150, [[0, 'rgba(255,238,196,.5)'], [1, 'rgba(255,238,196,0)']]); g.fillRect(90, 570, 320, 320);
  g.strokeStyle = 'rgba(30,18,4,.75)'; g.lineWidth = 3; g.beginPath(); g.roundRect(46, 46, W - 92, H - 92, 6); g.stroke(); g.strokeStyle = 'rgba(255,236,190,.4)'; g.lineWidth = 1.5; g.beginPath(); g.roundRect(49, 49, W - 92, H - 92, 6); g.stroke();
  for (const [x, y, a] of [[24, 24, 0.4], [W - 24, 24, 1.2], [24, H - 24, 2.2], [W - 24, H - 24, 0.1]]) { cer(g, x, y, 12); g.fillStyle = rad(g, x - 3, y - 4, 1, x, y, 13, [[0, '#e9cd92'], [1, '#6b4d1f']]); g.fill(); g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#2c1d08'; g.fillRect(-10, -1.5, 20, 3); g.restore(); }
  // finestrella dei piani, a lampadine
  g.fillStyle = '#1c130a'; g.beginPath(); g.roundRect(150, 118, 420, 92, 8); g.fill(); g.strokeStyle = 'rgba(255,230,180,.35)'; g.lineWidth = 2; g.stroke();
  NOM.forEach((n, i) => { const x = 190 + i * 68, y = 164, on = i === 1; if (on) { g.fillStyle = rad(g, x, y, 2, x, y, 44, [[0, 'rgba(255,176,70,.95)'], [0.5, 'rgba(230,120,30,.45)'], [1, 'rgba(200,90,10,0)']]); g.fillRect(x - 44, y - 44, 88, 88); } g.fillStyle = on ? '#fff0c8' : 'rgba(214,176,110,.34)'; g.font = `700 36px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, x, y + 2); });
  POS.forEach(([x, y], i) => { const r = 50, w = i === 0 ? 0.28 : i === 3 ? 0.55 : 0.9;
    cer(g, x, y, r + 11); g.fillStyle = lin(g, x - r, y - r, x + r, y + r, [[0, '#f0d49a'], [0.5, '#8a662d'], [1, '#4b3412']]); g.fill(); cer(g, x, y, r + 3); g.fillStyle = '#160f07'; g.fill();
    cer(g, x, y, r); g.fillStyle = rad(g, x - 14, y - 20, 4, x, y, r, [[0, '#5a5049'], [0.45, '#2b2521'], [1, '#0e0b09']]); g.fill(); cer(g, x, y, r * 0.76); g.fillStyle = rad(g, x + 10, y + 16, 4, x, y, r * 0.8, [[0, '#463d37'], [1, '#17120f']]); g.fill();
    g.globalAlpha = w; g.fillStyle = '#e7d9b8'; g.font = `700 50px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(NOM[i], x, y + 3); g.globalAlpha = 1; g.strokeStyle = 'rgba(255,255,255,.17)'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r - 5, Math.PI * 1.12, Math.PI * 1.6); g.stroke(); });
  const ros = (x, t, c0, c1) => { cer(g, x, 900, 44); g.fillStyle = '#54391a'; g.fill(); cer(g, x, 900, 37); g.fillStyle = rad(g, x - 11, 886, 3, x, 900, 38, [[0, c0], [1, c1]]); g.fill(); g.fillStyle = 'rgba(255,240,220,.72)'; g.font = `700 17px ${F}`; g.fillText(t, x, 902); };
  ros(250, 'ALLARME', '#d2604c', '#5e150c'); ros(470, 'STOP', '#c9553f', '#59130b');
}

export async function disegnaNuova(cv) {
  const g = cv.getContext('2d'), W = 720, H = 1040, im = new Image(); im.src = 'media/acciaio.webp'; await im.decode().catch(() => {});
  g.save(); g.translate(W, 0); g.rotate(Math.PI / 2); g.restore(); g.drawImage(im, 0, 0, im.width, im.height * 0.62, 0, 0, W, H); const R = caso(7);
  for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${R() > 0.5 ? '255,255,255' : '20,28,34'},${R() * 0.05})`; g.fillRect(R() * W, 0, R() * 1.4, H); }
  g.fillStyle = lin(g, 0, 0, W, H, [[0, 'rgba(255,255,255,.5)'], [0.3, 'rgba(255,255,255,.05)'], [0.55, 'rgba(255,255,255,.32)'], [1, 'rgba(40,52,62,.2)']]); g.fillRect(0, 0, W, H);
  g.fillStyle = '#0b0d10'; g.beginPath(); g.roundRect(120, 84, 480, 178, 16); g.fill(); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 138px ${F}`; g.fillText('3', 424, 180); g.fillStyle = '#ffc21c'; g.beginPath(); g.moveTo(290, 128); g.lineTo(338, 200); g.lineTo(242, 200); g.closePath(); g.fill();
  const BR = { 1: [[0, 0]], 2: [[0, 0], [0, 1]], 3: [[0, 0], [1, 0]], 4: [[0, 0], [1, 0], [1, 1]], 5: [[0, 0], [1, 1]], T: [[0, 1], [0, 2], [1, 0], [1, 1]] };
  POS.forEach(([x0, y0], i) => { const x = x0 + (i % 2 ? 24 : -24), y = y0, r = 66, on = i === 3; g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 12; g.shadowOffsetY = 5; cer(g, x, y, r + 9); g.fillStyle = lin(g, x, y - r, x, y + r, [[0, '#fff'], [0.5, '#a9b0b5'], [1, '#6c7378']]); g.fill(); g.restore();
    cer(g, x, y, r + 2); g.fillStyle = on ? '#ffc21c' : '#23282c'; if (on) { g.save(); g.shadowColor = '#ffc21c'; g.shadowBlur = 40; g.fill(); g.restore(); } g.fill(); cer(g, x, y, r - 7); g.fillStyle = lin(g, x - r, y - r, x + r, y + r, [[0, '#f8f9fa'], [0.45, '#cfd4d7'], [0.6, '#e7eaec'], [1, '#a3aaaf']]); g.fill();
    g.fillStyle = '#15181c'; g.font = `700 76px ${F}`; g.fillText(NOM[i], x - 8, y + 5); for (const [a, b] of BR[NOM[i]]) { cer(g, x + 27 + a * 10, y - 9 + b * 10, 3.4); g.fillStyle = rad(g, x + 26 + a * 10, y - 10 + b * 10, 0.5, x + 27 + a * 10, y - 9 + b * 10, 3.6, [[0, '#fff'], [1, '#5c6368']]); g.fill(); } });
  const tond = (x, f, seg) => { g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 10; g.shadowOffsetY = 4; cer(g, x, 916, 56); g.fillStyle = '#c4cace'; g.fill(); g.restore(); cer(g, x, 916, 47); g.fillStyle = f; g.fill(); seg(x); };
  tond(226, '#ffc21c', (x) => { g.save(); g.translate(x - 28, 888); g.scale(1.17, 1.17); g.fillStyle = '#15181c'; g.fill(new Path2D('M24 6a3 3 0 0 1 3 3v1.4A12 12 0 0 1 36 22v9l4 5v2H8v-2l4-5v-9a12 12 0 0 1 9-11.6V9a3 3 0 0 1 3-3zM19 40h10a5 5 0 0 1-10 0z')); g.restore(); });
  tond(494, '#fff', (x) => { g.fillStyle = '#15181c'; g.fillRect(x - 2.5, 890, 5, 52); g.beginPath(); g.moveTo(x - 10, 916); g.lineTo(x - 28, 902); g.lineTo(x - 28, 930); g.closePath(); g.moveTo(x + 10, 916); g.lineTo(x + 28, 902); g.lineTo(x + 28, 930); g.closePath(); g.fill(); });
}
