// Le figure della pagina: disegni botanici fatti in canvas 2D e poi tradotti in migliaia di goccioline.
// Ogni pittore lavora su un foglio di 600 px con l'origine al centro. L'opacità decide quante gocce cadono lì, il colore resta.
const L = 600, TAU = Math.PI * 2;
let seme = 7;
const caso = () => { seme = (seme + 0x6D2B79F5) | 0; let t = Math.imul(seme ^ (seme >>> 15), 1 | seme); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const tra = (a, b) => a + (b - a) * caso();

export const PITTORI = {
  // spicchi, vescicole e buccia di un limone tagliato
  fetta(c) {
    const R = 262, N = 10;
    let g = c.createRadialGradient(0, 0, R - 26, 0, 0, R);
    g.addColorStop(0, 'rgba(224,160,20,.10)'); g.addColorStop(.55, 'rgba(214,150,10,.30)'); g.addColorStop(.7, 'rgba(206,140,0,1)'); g.addColorStop(1, 'rgba(186,124,0,1)');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.arc(0, 0, R - 26, 0, TAU, true); c.fill();
    for (let i = 0; i < 260; i++) { const a = caso() * TAU, r = R - tra(1, 9); c.fillStyle = 'rgba(150,150,20,.9)'; c.beginPath(); c.arc(Math.cos(a) * r, Math.sin(a) * r, 1.6, 0, TAU); c.fill(); }
    for (let k = 0; k < N; k++) {
      const a0 = (k / N) * TAU + .05, a1 = ((k + 1) / N) * TAU - .05, am = (a0 + a1) / 2, r0 = 22, r1 = R - 34;
      c.save(); c.beginPath();
      c.moveTo(Math.cos(am) * r0, Math.sin(am) * r0);
      c.quadraticCurveTo(Math.cos(a0) * r1 * .5, Math.sin(a0) * r1 * .5, Math.cos(a0 + .03) * (r1 - 14), Math.sin(a0 + .03) * (r1 - 14));
      c.quadraticCurveTo(Math.cos(a0 + .04) * r1, Math.sin(a0 + .04) * r1, Math.cos(a0 + .11) * r1, Math.sin(a0 + .11) * r1);
      c.arc(0, 0, r1, a0 + .11, a1 - .11);
      c.quadraticCurveTo(Math.cos(a1 - .04) * r1, Math.sin(a1 - .04) * r1, Math.cos(a1 - .03) * (r1 - 14), Math.sin(a1 - .03) * (r1 - 14));
      c.quadraticCurveTo(Math.cos(a1) * r1 * .5, Math.sin(a1) * r1 * .5, Math.cos(am) * r0, Math.sin(am) * r0);
      c.closePath();
      g = c.createRadialGradient(0, 0, 10, 0, 0, r1); g.addColorStop(0, 'rgba(238,178,20,.25)'); g.addColorStop(1, 'rgba(230,160,0,.5)');
      c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(204,132,0,.95)'; c.lineWidth = 3; c.stroke(); c.clip();
      for (let i = 0; i < 120; i++) {
        const a = tra(a0, a1), r = 30 + Math.pow(caso(), .7) * (r1 - 40), l = tra(18, 40), s = caso();
        c.save(); c.rotate(a + tra(-.07, .07)); c.translate(r, 0);
        c.strokeStyle = s < .5 ? 'rgba(214,140,0,.75)' : s < .8 ? 'rgba(236,176,24,.8)' : 'rgba(178,170,30,.6)'; c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(-l / 2, 0); c.quadraticCurveTo(l * .2, -5, l / 2, 0); c.quadraticCurveTo(l * .2, 5, -l / 2, 0); c.stroke(); c.restore();
      }
      c.restore();
    }
  },
  // un'onda che si arriccia: le linee vanno dalla schiena alla pancia
  onda(c) {
    const cub = (p, t) => { const u = 1 - t; return [0, 1].map((k) => u * u * u * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t * t * t * p[3][k]); };
    const su = (t) => t < .62 ? cub([[-285, 150], [-170, 150], [-110, -175], [60, -190]], t / .62) : cub([[60, -190], [170, -196], [262, -110], [204, -14]], (t - .62) / .38);
    const giu = (t) => t < .62 ? cub([[-285, 196], [-60, 210], [-70, -60], [70, -96]], t / .62) : cub([[70, -96], [130, -112], [196, -92], [176, 2]], (t - .62) / .38);
    for (let i = 0; i < 15; i++) {
      const f = i / 14; c.beginPath();
      for (let k = 0; k <= 90; k++) { const t = k / 90, a = su(t), b = giu(t), st = Math.min(1, t * 5) * Math.min(1, (1 - t) * 3.4), w = .72 + (f - .72) * (.06 + .94 * st) + Math.sin(t * 9 + i) * .015; const x = a[0] + (b[0] - a[0]) * w, y = a[1] + (b[1] - a[1]) * w; k ? c.lineTo(x, y) : c.moveTo(x, y); }
      const v = Math.round(60 + f * 70); c.strokeStyle = `rgba(${8 + f * 40},${84 + v * .5},${112 + v * .42},${.95 - f * .25})`; c.lineWidth = i ? 5 - f * 1.5 : 8; c.stroke();
    }
    // la parete interna, più chiara, e il mare sotto
    for (let i = 0; i < 9; i++) { const f = i / 8; c.beginPath(); for (let k = 0; k <= 60; k++) { const t = k / 60, a = giu(.18 + t * .6), x = a[0] + f * (150 + 60 * (1 - t)) * (1 - t * .75), y = a[1] + f * 34 * (1 - t); k ? c.lineTo(x, y) : c.moveTo(x, y); } c.strokeStyle = `rgba(64,160,172,${.55 - f * .4})`; c.lineWidth = 3; c.stroke(); }
    for (let i = 0; i < 7; i++) { c.beginPath(); for (let x = -290 + i * 14; x <= 292 - i * 10; x += 6) { const y = 168 + i * 17 + Math.sin(x * .021 + i * 1.3) * (13 - i); x > -290 + i * 14 ? c.lineTo(x, y) : c.moveTo(x, y); } c.strokeStyle = `rgba(20,${112 + i * 9},${132 + i * 7},${.85 - i * .09})`; c.lineWidth = 4 - i * .3; c.stroke(); }
    // schiuma: dita e spruzzi lungo il labbro
    for (let i = 0; i < 520; i++) { const t = tra(.5, 1), a = su(t), d = Math.pow(caso(), 2) * 46, an = tra(-2.6, .6), r = tra(1.5, 5.5) * (1 - d / 70); c.fillStyle = caso() < .5 ? 'rgba(20,120,138,.8)' : 'rgba(90,178,184,.85)'; c.beginPath(); c.arc(a[0] + Math.cos(an) * d, a[1] + Math.sin(an) * d, r, 0, TAU); c.fill(); }
    for (let i = 0; i < 90; i++) { c.fillStyle = 'rgba(24,120,140,.7)'; c.beginPath(); c.arc(tra(120, 280), tra(-20, 130) , tra(1.5, 3.5), 0, TAU); c.fill(); }
  },
  // tronco tagliato: gli anelli
  anelli(c) {
    const forma = (a, r) => r * (1 + .035 * Math.sin(a * 2 + .6) + .022 * Math.sin(a * 5 + r * .012) + .012 * Math.sin(a * 11 + r * .05));
    const giro = (r, jit) => { c.beginPath(); for (let i = 0; i <= 200; i++) { const a = (i / 200) * TAU, q = forma(a, r) + (jit ? tra(-jit, jit) : 0); const x = -18 * (1 - r / 262) + Math.cos(a) * q, y = 14 * (1 - r / 262) + Math.sin(a) * q; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.closePath(); };
    giro(236); const g = c.createRadialGradient(-18, 14, 8, 0, 0, 240); g.addColorStop(0, 'rgba(120,58,22,.6)'); g.addColorStop(.45, 'rgba(178,102,46,.30)'); g.addColorStop(1, 'rgba(196,122,60,.18)'); c.fillStyle = g; c.fill();
    let r = 7; while (r < 236) { giro(r); const s = caso(); c.strokeStyle = s < .35 ? 'rgba(104,50,18,.95)' : s < .75 ? 'rgba(150,80,32,.85)' : 'rgba(190,116,54,.8)'; c.lineWidth = tra(1.6, 4.2); c.stroke(); r += tra(7, 13); }
    for (let i = 0; i < 6; i++) { giro(242 + i * 3.6, 4); c.strokeStyle = i % 2 ? 'rgba(74,38,18,.95)' : 'rgba(112,62,30,.9)'; c.lineWidth = 4; c.stroke(); }
    c.globalCompositeOperation = 'destination-out';
    for (const [a, r0, r1, w] of [[-.7, 10, 246, 9], [2.1, 60, 236, 5], [.9, 120, 238, 4], [3.6, 90, 200, 3]]) { c.beginPath(); c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); for (let k = 1; k <= 12; k++) { const q = r0 + (r1 - r0) * k / 12, b = a + tra(-.02, .02); c.lineTo(Math.cos(b) * q, Math.sin(b) * q); } c.lineWidth = w; c.stroke(); }
    c.globalCompositeOperation = 'source-over';
  },
  // limone intero con foglie e, davanti, mezzo limone
  limone(c) {
    c.save(); c.translate(-92, -66); c.rotate(-.42); limoneIntero(c, 190, 136); c.restore();
    foglia(c, -10, -178, 188, .3, ['rgba(84,112,24,', 'rgba(126,146,40,']); foglia(c, -26, -186, 138, -.42, ['rgba(70,98,20,', 'rgba(110,134,34,']);
    c.save(); c.translate(98, 92); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(0, 0, 184, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over'; c.rotate(.2); c.scale(.67, .67); PITTORI.fetta(c); c.restore();
  },
  // conchiglia a ventaglio
  conchiglia(c) {
    c.translate(0, -4); c.scale(.72, .72); const cy = 232, N = 13, A = 1.18, raggio = (a) => 452 - 62 * Math.pow(Math.abs(a) / A, 2.4);
    // orecchie
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, cy + 6); c.lineTo(s * 92, cy + 2); c.quadraticCurveTo(s * 84, cy - 40, s * 104, cy - 66); c.lineTo(s * 30, cy - 80); c.closePath(); c.fillStyle = 'rgba(30,118,130,.4)'; c.fill(); c.strokeStyle = 'rgba(10,82,98,.95)'; c.lineWidth = 3; c.stroke(); for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(s * i * 16, cy + 3); c.lineTo(s * (22 + i * 14), cy - 74); c.lineWidth = 2; c.stroke(); } }
    c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.moveTo(0, cy); for (let i = 0; i <= 40; i++) { const a = -A + (2 * A * i) / 40; c.lineTo(Math.sin(a) * raggio(a), cy - Math.cos(a) * raggio(a)); } c.fill(); c.globalCompositeOperation = 'source-over';
    for (let k = 0; k < N; k++) {
      const a0 = -A + (2 * A * k) / N, a1 = -A + (2 * A * (k + 1)) / N, P = 26;
      for (let j = 0; j < P; j++) {
        const u = j / P, u1 = (j + 1) / P, b0 = a0 + (a1 - a0) * u, b1 = a0 + (a1 - a0) * u1, bombo = Math.sin(Math.PI * (u + .5 / P)), R = raggio((b0 + b1) / 2) + bombo * 17, om = Math.pow(1 - bombo, 1.3) * .8 + (u > .62 ? .22 : .04);
        const g = c.createRadialGradient(0, cy, 20, 0, cy, R); const o = (x) => Math.min(1, x).toFixed(3);
        g.addColorStop(0, `rgba(8,74,92,${o(om + .5)})`); g.addColorStop(.35, `rgba(16,108,124,${o(om + .12)})`); g.addColorStop(.7, `rgba(210,112,84,${o(om + .1)})`); g.addColorStop(.86, `rgba(222,140,104,${o(om * .9 + .1)})`); g.addColorStop(1, `rgba(14,100,118,${o(om + .4)})`);
        c.fillStyle = g; c.beginPath(); c.moveTo(Math.sin(b0) * 34, cy - Math.cos(b0) * 34); c.lineTo(Math.sin(b0) * R, cy - Math.cos(b0) * R); c.lineTo(Math.sin(b1 + .002) * R, cy - Math.cos(b1 + .002) * R); c.lineTo(Math.sin(b1) * 34, cy - Math.cos(b1) * 34); c.fill();
      }
    }
    for (const f of [.3, .44, .55, .655, .74, .83, .9, .955]) { c.beginPath(); for (let i = 0; i <= 260; i++) { const a = -A + (2 * A * i) / 260, u = ((i / 260) * N) % 1, R = (raggio(a) + Math.sin(Math.PI * u) * 17) * f; const x = Math.sin(a) * R, y = cy - Math.cos(a) * R; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.strokeStyle = f > .6 && f < .9 ? 'rgba(178,78,54,.75)' : 'rgba(8,82,100,.8)'; c.lineWidth = 3; c.stroke(); }
  },
  // tre rami di rosmarino mossi dal vento, con i fiori azzurri
  rosmarino(c) {
    for (const [x0, h, piega, sc] of [[-132, 380, 40, .8], [34, 430, 220, .88], [-52, 540, 150, 1]]) {
      const P = (t) => [x0 + piega * t * t, 276 - h * t];
      const n = Math.round(26 * sc); c.lineCap = 'round';
      for (let i = 2; i < n; i++) for (const s of [-1, 1]) for (let q = 0; q < 2; q++) {
        const t = .06 + .94 * (i + tra(0, .8)) / n, p = P(t), pend = Math.atan2(2 * piega * t, h), l = (66 - 34 * t) * sc * tra(.75, 1.1), an = pend + s * (.78 - .42 * t + q * .26) + .08, dx = Math.sin(an) * l, dy = -Math.cos(an) * l, scu = q ? 'rgba(62,102,62,' : 'rgba(34,76,48,';
        c.strokeStyle = scu + '.95)'; c.lineWidth = 7.5 * sc; c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(p[0] + dx * .6 + s * 5, p[1] + dy * .45, p[0] + dx, p[1] + dy); c.stroke();
        c.strokeStyle = 'rgba(142,172,118,1)'; c.lineWidth = 2; c.stroke();
      }
      c.strokeStyle = 'rgba(104,78,48,1)'; c.lineWidth = 6 * sc; c.beginPath(); for (let i = 0; i <= 30; i++) { const p = P(i / 30 * .97); i ? c.lineTo(...p) : c.moveTo(...p); } c.stroke();
      for (let i = 0; i < 9 * sc; i++) { const t = tra(.42, .86), p = P(t), s = caso() < .5 ? -1 : 1, x = p[0] + s * tra(12, 26), y = p[1] - tra(4, 16); for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + i; c.fillStyle = k % 2 ? 'rgba(92,110,196,1)' : 'rgba(124,142,220,1)'; c.beginPath(); c.ellipse(x + Math.cos(a) * 6.5, y + Math.sin(a) * 6.5, 6.5, 3.8, a, 0, TAU); c.fill(); } c.fillStyle = 'rgba(240,236,255,.9)'; c.beginPath(); c.arc(x, y, 2.4, 0, TAU); c.fill(); }
    }
  },
  // fico intero e fico aperto
  fico(c) {
    const sagoma = (s) => { c.beginPath(); c.moveTo(-13 * s, -212 * s); c.bezierCurveTo(-22 * s, -150 * s, -44 * s, -112 * s, -92 * s, -50 * s); c.bezierCurveTo(-168 * s, 44 * s, -120 * s, 178 * s, 0, 180 * s); c.bezierCurveTo(120 * s, 178 * s, 168 * s, 44 * s, 92 * s, -50 * s); c.bezierCurveTo(44 * s, -112 * s, 22 * s, -150 * s, 13 * s, -212 * s); c.closePath(); };
    foglia(c, -170, -120, 230, -.35, ['rgba(78,100,54,', 'rgba(120,138,78,'], true);
    c.save(); c.translate(-104, -20); c.rotate(-.2); sagoma(1.06); c.globalCompositeOperation = 'destination-out'; c.fill(); c.globalCompositeOperation = 'source-over'; c.save(); c.clip();
    let g = c.createRadialGradient(-50, 20, 10, 0, 40, 210); g.addColorStop(0, 'rgba(132,74,118,.35)'); g.addColorStop(.6, 'rgba(92,38,80,.75)'); g.addColorStop(1, 'rgba(56,18,54,1)'); c.fillStyle = g; c.fillRect(-220, -240, 440, 460);
    for (let i = -9; i <= 9; i++) { c.beginPath(); c.moveTo(i * 1.6, -224); c.bezierCurveTo(i * 5, -120, i * 24, 0, i * 9, 196); c.strokeStyle = i % 2 ? 'rgba(52,16,50,.9)' : 'rgba(176,120,150,.75)'; c.lineWidth = i % 2 ? 4 : 2.4; c.stroke(); } c.restore(); c.strokeStyle = 'rgba(52,16,50,1)'; c.lineWidth = 4; sagoma(1.06); c.stroke(); c.restore();
    c.save(); c.translate(100, 66); c.rotate(.14); sagoma(1.1); c.globalCompositeOperation = 'destination-out'; c.lineWidth = 16; c.stroke(); c.fill(); c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgba(214,150,140,.10)'; c.fill(); c.strokeStyle = 'rgba(86,30,72,1)'; c.lineWidth = 9; c.stroke();
    c.save(); c.scale(.88, .88); sagoma(1.06); c.restore(); c.strokeStyle = 'rgba(206,150,120,.55)'; c.lineWidth = 3; c.stroke();
    c.save(); c.translate(0, 36); c.beginPath(); c.moveTo(0, -128); c.bezierCurveTo(60, -80, 124, -10, 104, 64); c.bezierCurveTo(84, 128, -84, 128, -104, 64); c.bezierCurveTo(-124, -10, -60, -80, 0, -128); c.closePath(); c.save(); c.clip();
    g = c.createRadialGradient(0, 20, 6, 0, 20, 132); g.addColorStop(0, 'rgba(226,120,104,.25)'); g.addColorStop(.5, 'rgba(206,62,74,.6)'); g.addColorStop(1, 'rgba(162,28,58,1)'); c.fillStyle = g; c.fillRect(-140, -140, 280, 280);
    for (let i = 0; i < 300; i++) { const a = caso() * TAU, r = Math.pow(caso(), .6) * 118; c.strokeStyle = caso() < .5 ? 'rgba(150,24,54,.8)' : 'rgba(236,140,116,.8)'; c.lineWidth = 2; c.beginPath(); c.moveTo(Math.cos(a) * r, 20 + Math.sin(a) * r); c.lineTo(Math.cos(a) * (r + 18), 20 + Math.sin(a) * (r + 18)); c.stroke(); }
    c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.ellipse(0, 26, 12, 44, 0, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 150; i++) { const a = caso() * TAU, r = 26 + Math.pow(caso(), .7) * 86; c.fillStyle = 'rgba(244,206,140,1)'; c.beginPath(); c.ellipse(Math.cos(a) * r, 20 + Math.sin(a) * r, 4.6, 3, a, 0, TAU); c.fill(); c.strokeStyle = 'rgba(140,50,40,.9)'; c.lineWidth = 1; c.stroke(); }
    c.restore(); c.restore(); c.restore();
  },
  // pigna con un ramo di pino: è su fondo scuro, quindi qui le gocce sono la luce
  pigna(c) {
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(190,120,66,.8)'; c.lineWidth = 11; c.beginPath(); c.moveTo(-6, -170); c.quadraticCurveTo(-20, -240, 60, -286); c.stroke();
    for (const [x, y, n, dir, ap, lu] of [[-14, -214, 84, -2.9, 1.0, 215], [10, -236, 70, -.35, .95, 235], [0, -205, 40, -1.6, 1.5, 90]]) for (let i = 0; i < n; i++) {
      const u = tra(-1, 1), an = dir + u * ap * .62, l = lu * tra(.62, 1) * (1 - .25 * u * u), giu = 26 * Math.abs(Math.cos(an)); c.strokeStyle = caso() < .5 ? 'rgba(138,170,92,.7)' : 'rgba(208,218,146,.8)'; c.lineWidth = 2.6;
      const p = [Math.min(285, Math.max(-285, x + Math.cos(an) * l)), Math.max(-288, y + Math.sin(an) * l * .8 + giu)]; c.beginPath(); c.moveTo(x + tra(-9, 9), y + tra(-7, 7)); c.quadraticCurveTo(x + Math.cos(an) * l * .5, y + Math.sin(an) * l * .42 - 8, p[0], p[1]); c.stroke();
    }
    const H = 388, y0 = -152, file = 8, prof = (t) => 178 * Math.pow(Math.sin(Math.PI * (.17 + Math.min(1, t) * .78)), .8) * (1 - .16 * t);
    for (let k = file; k >= 0; k--) {
      const t = k / file, w = prof(t), y = y0 + t * H, passo = k === file ? 1.2 : .56, sh = 50 - 14 * t, scaglie = [];
      for (let i = -4; i <= 4; i++) { const a = (i + (k % 2) * .5) * passo; if (Math.abs(a) < 1.5) scaglie.push(a); }
      scaglie.sort((q, z) => Math.abs(z) - Math.abs(q));
      for (const a of scaglie) {
        const f = Math.cos(a), sw = Math.max(12, w * .36 * (.3 + .7 * f)), luce = Math.max(.08, .62 - .5 * Math.sin(a)) * (.6 + .4 * f), o = (v) => Math.min(1, v).toFixed(2);
        c.save(); c.translate(Math.sin(a) * w, y + (1 - f) * -12); c.rotate(-a * .42);
        const via = () => { c.beginPath(); c.moveTo(-sw * .7, -sh); c.lineTo(sw * .7, -sh); c.quadraticCurveTo(sw * 1.12, -sh * .1, sw * .86, sh * .3); c.quadraticCurveTo(sw * .42, sh * .62, 0, sh * .86); c.quadraticCurveTo(-sw * .42, sh * .62, -sw * .86, sh * .3); c.quadraticCurveTo(-sw * 1.12, -sh * .1, -sw * .7, -sh); c.closePath(); };
        via(); c.globalCompositeOperation = 'destination-out'; c.lineWidth = 11; c.stroke(); c.fill(); c.globalCompositeOperation = 'source-over';
        const g = c.createLinearGradient(0, -sh, 0, sh * .86); g.addColorStop(0, 'rgba(150,80,40,.03)'); g.addColorStop(.6, `rgba(206,126,64,${o(luce * .45)})`); g.addColorStop(1, `rgba(246,184,112,${o(luce * .95)})`); c.save(); via(); c.fillStyle = g; c.fill(); c.clip();
        for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * sw * .22, -sh); c.lineTo(i * sw * .1, sh * .5); c.strokeStyle = `rgba(226,150,88,${o(luce * .55)})`; c.lineWidth = 1.6; c.stroke(); } c.restore();
        c.strokeStyle = `rgba(255,214,150,${o(luce * 1.3)})`; c.lineWidth = 4; c.beginPath(); c.moveTo(-sw * .98, 0); c.quadraticCurveTo(-sw * .95, sh * .22, -sw * .86, sh * .3); c.quadraticCurveTo(-sw * .42, sh * .62, 0, sh * .86); c.quadraticCurveTo(sw * .42, sh * .62, sw * .86, sh * .3); c.quadraticCurveTo(sw * .95, sh * .22, sw * .98, 0); c.stroke();
        c.fillStyle = `rgba(255,236,200,${o(luce * 1.4)})`; c.beginPath(); c.ellipse(0, sh * .5, sw * .2, 5, 0, 0, TAU); c.fill();
        c.restore();
      }
    }
  },
};
function limoneIntero(c, w, h) {
  const via = () => { c.beginPath(); c.moveTo(-w - 22, 0); c.bezierCurveTo(-w + 4, -14, -w * .8, -h, 0, -h); c.bezierCurveTo(w * .8, -h, w - 2, -16, w + 30, -4); c.quadraticCurveTo(w + 36, 6, w + 24, 12); c.bezierCurveTo(w - 4, 22, w * .8, h, 0, h); c.bezierCurveTo(-w * .8, h, -w + 4, 14, -w - 22, 0); c.closePath(); };
  via(); c.save(); c.clip(); const g = c.createRadialGradient(-w * .3, -h * .45, 6, 0, 0, w * 1.15); g.addColorStop(0, 'rgba(250,206,60,.16)'); g.addColorStop(.45, 'rgba(236,174,16,.45)'); g.addColorStop(.8, 'rgba(206,140,0,.8)'); g.addColorStop(1, 'rgba(160,112,4,1)'); c.fillStyle = g; c.fillRect(-w - 40, -h, w * 2 + 90, h * 2);
  for (let i = 0; i < 620; i++) { const x = tra(-w, w), y = tra(-h, h); c.fillStyle = 'rgba(170,112,0,.75)'; c.beginPath(); c.arc(x, y, tra(1.2, 2.6), 0, TAU); c.fill(); }
  c.restore(); c.strokeStyle = 'rgba(176,120,0,1)'; c.lineWidth = 4; via(); c.stroke();
}
function foglia(c, x, y, l, rot, col, lobi) {
  c.save(); c.translate(x, y); c.rotate(rot); const w = l * (lobi ? .42 : .27);
  const via = () => { c.beginPath(); c.moveTo(0, 0); if (lobi) { c.bezierCurveTo(l * .05, -w * 1.5, l * .35, -w * 1.3, l * .42, -w * .55); c.bezierCurveTo(l * .6, -w * 1.2, l * .8, -w * .8, l, 0); c.bezierCurveTo(l * .8, w * .8, l * .6, w * 1.2, l * .42, w * .55); c.bezierCurveTo(l * .35, w * 1.3, l * .05, w * 1.5, 0, 0); } else { c.bezierCurveTo(l * .25, -w, l * .7, -w, l, 0); c.bezierCurveTo(l * .7, w, l * .25, w, 0, 0); } c.closePath(); };
  c.globalCompositeOperation = 'destination-out'; via(); c.lineWidth = 8; c.stroke(); c.fill(); c.globalCompositeOperation = 'source-over';
  c.save(); via(); c.clip(); c.fillStyle = col[1] + '.4)'; c.fillRect(0, -w * 2, l, w * 4); c.fillStyle = col[0] + '.55)'; c.fillRect(0, 0, l, w * 2);
  for (let i = 1; i < 13; i++) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(l * i / 14, 0); c.quadraticCurveTo(l * (i / 14 + .08), s * w * .5, l * (i / 14 + .2), s * w * 1.3); c.strokeStyle = col[0] + '.9)'; c.lineWidth = 2.2; c.stroke(); }
  c.restore(); c.strokeStyle = col[0] + '1)'; c.lineWidth = 3.2; via(); c.stroke(); c.beginPath(); c.moveTo(-16, 0); c.lineTo(l, 0); c.lineWidth = 4; c.stroke(); c.restore();
}

function foglio(w = L, h = L) { const t = document.createElement('canvas'); t.width = w; t.height = h; const c = t.getContext('2d', { willReadFrequently: true }); return [t, c]; }

/** Sceglie n punti dal disegno, più fitti dove il segno è più forte. Restituisce posizioni (-1..1) e colori (0..1). */
function semina(c, w, h, n, scala) {
  const d = c.getImageData(0, 0, w, h).data, cum = new Float32Array(w * h); let tot = 0;
  for (let i = 0; i < w * h; i++) { const a = d[i * 4 + 3] / 255; tot += a * a * .75 + a * .25; cum[i] = tot; }
  const pos = new Float32Array(n * 2), col = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) {
    const v = caso() * tot; let a = 0, b = cum.length - 1; while (a < b) { const m = (a + b) >> 1; if (cum[m] < v) a = m + 1; else b = m; }
    pos[k * 2] = ((a % w) + caso() - w / 2) / scala; pos[k * 2 + 1] = -((Math.floor(a / w) + caso()) - h / 2) / scala;
    const s = 1 + tra(-.09, .09); for (let q = 0; q < 3; q++) col[k * 3 + q] = Math.min(1, (d[a * 4 + q] / 255) * s);
  }
  return { pos, col };
}
export function gocce(nome, n) { seme = 7 + nome.length * 1013; const [, c] = foglio(); c.translate(L / 2, L / 2); PITTORI[nome](c); return semina(c, L, L, n, L / 2); }
export function gocceParola(testo, n, famiglia, colore) {
  const W = 1500, H = 330, [, c] = foglio(W, H); c.font = `300 270px ${famiglia}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = colore;
  const l = c.measureText(testo).width; if (l > W - 40) c.font = `300 ${Math.floor(270 * (W - 40) / l)}px ${famiglia}`;
  c.fillText(testo, W / 2, H / 2); return semina(c, W, H, n, W / 2);
}
/** La stessa figura, ferma, per chi non ha WebGL o preferisce meno movimento. */
export function stampa(canvas, nome, n = 16000) {
  const k = 640; canvas.width = canvas.height = k; const c = canvas.getContext('2d'), g = gocce(nome, n);
  for (let i = 0; i < n; i++) { c.fillStyle = `rgb(${g.col[i * 3] * 255 | 0},${g.col[i * 3 + 1] * 255 | 0},${g.col[i * 3 + 2] * 255 | 0})`; c.fillRect((g.pos[i * 2] * .5 + .5) * k, (.5 - g.pos[i * 2 + 1] * .5) * k, 1.5, 1.5); }
}
