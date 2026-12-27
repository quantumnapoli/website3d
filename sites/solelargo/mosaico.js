// Le celle del pannello: si aprono sulle riprese vere del tetto e delle serre, legate allo scroll.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), liscio = (t) => t * t * (3 - 2 * t);
export function creaMosaico(c, { mobile }) {
  const x = c.getContext('2d'), INK = '#0b0e1f', PESCA = '#ffb887';
  const seq = (n, dir) => ({ n, dir: `media/${dir}${mobile ? '-m' : ''}/`, img: [], chiesti: new Set() }), T = seq(36, 'tetto'), S = seq(32, 'serre');
  let partito = false, W = 0, H = 0, d = 1, ultimo = '', dati = null;
  async function scarica(s, passi) {
    // prima un fotogramma ogni quattro, poi gli altri: lo scroll ha subito qualcosa da mostrare
    const ord = []; for (const p of passi) for (let i = 0; i < s.n; i += p) if (!s.chiesti.has(i)) { s.chiesti.add(i); ord.push(i); }
    const uno = async () => { while (ord.length) { const i = ord.shift(); try { const r = await fetch(s.dir + String(i + 1).padStart(2, '0') + '.webp'); s.img[i] = await createImageBitmap(await r.blob()); ultimo = ''; if (dati) disegna(dati); } catch { /* resta il fotogramma vicino */ } } };
    await Promise.all([uno(), uno(), uno(), uno()]);
  }
  function carica() { if (partito) return; partito = true; scarica(T, [4]).then(() => scarica(S, [4])).then(() => scarica(T, [2, 1])).then(() => scarica(S, [2, 1])); }
  const vicino = (s, t) => { const i = Math.round(t * (s.n - 1)); for (let k = 0; k < s.n; k++) { if (s.img[i - k]) return s.img[i - k]; if (s.img[i + k]) return s.img[i + k]; } return null; };
  function misura() { d = Math.min(devicePixelRatio || 1, 1.5); W = c.width = Math.round(c.clientWidth * d); H = c.height = Math.round(c.clientHeight * d); ultimo = ''; if (dati) disegna(dati); }
  // riquadro "cover": punto (fx, fy) dell'immagine al centro
  const copri = (im, X, Y, w, h, fx = .5, fy = .5) => { const k = Math.max(w / im.width, h / im.height), sw = w / k, sh = h / k; return [(im.width - sw) * fx, (im.height - sh) * fy, k, X, Y]; };
  function disegna(D) {
    dati = D; const verticale = W / H < .95, col = verticale ? 4 : 10, rig = verticale ? 14 : 13, cW = W / col, cH = H / rig;
    const k = [D.apre, D.a, D.gira, D.b, D.chiude].map((v) => v.toFixed(3)).join(); if (k === ultimo) return; ultimo = k;
    x.clearRect(0, 0, W, H); if (D.apre <= 0 && D.a <= 0) return;
    const a = vicino(T, D.a), b = vicino(S, D.b);
    // zona delle riprese: il tetto riempie tutto, le serre stanno a destra (o in alto sul telefono)
    const hA = verticale ? H * .62 : H, zB = verticale ? [0, 0, W, H * .52] : [W * .5, 0, W * .5, H];
    const rA = a && copri(a, 0, 0, W, hA, verticale ? .42 : .5, .5), rB = b && copri(b, ...zB, .5, verticale ? .5 : .5);
    for (let r = 0; r < rig; r++) for (let i = 0; i < col; i++) {
      const o = (i / col * .50 + r / rig * .20 + ((i * 7 + r * 13) % 5) * .05);
      const ap = liscio(clamp(D.apre * 1.9 - o)), gi = clamp(D.gira * 1.9 - o), ch_ = liscio(clamp(D.chiude * 1.9 - o)); if (ch_ >= 1) continue;
      const X = Math.round(i * cW), Y = Math.round(r * cH), cw = Math.round((i + 1) * cW) - X, ch = Math.round((r + 1) * cH) - Y, gap = (1 - clamp(D.apre * 3.2 - 2.2)) * 1.6 * d;
      // la cella gira su se stessa: a metà giro cambia immagine
      const g = Math.abs(Math.cos(gi * Math.PI)), dopo = gi > .5, vivo = 1 - ch_, h = ch * g * vivo; if (gi > 0 && gi < 1 && ch_ === 0) { x.fillStyle = '#ffd9a8'; x.fillRect(X, Y, cw, ch); } if (h < .4) continue;
      const y0 = Y + (ch - h) / 2, w = cw - gap, hh = h - gap + .6;
      const cy = Y + ch / 2; let fatto = false;
      if (!dopo) { x.fillStyle = INK; x.fillRect(X, y0, w + .6, hh); if (cy < hA + ch * .5 && rA && ap > 0) { const [sx, sy, q] = rA; x.globalAlpha = ap; x.drawImage(a, sx + X / q, sy + Y / q, cw / q, ch / q, X, y0, w + (gap < .1 ? .6 : 0), hh); x.globalAlpha = 1; } else if (cy >= hA && ap > 0) { x.globalAlpha = ap; x.fillStyle = '#dfe1df'; x.fillRect(X, y0, w + .6, hh); x.globalAlpha = 1; } fatto = true; }
      else {
        const dentro = verticale ? cy < zB[3] : X + cw / 2 > zB[0];
        if (dentro && rB) { const [sx, sy, q] = rB; x.drawImage(b, sx + (X - zB[0]) / q, sy + (Y - zB[1]) / q, cw / q, ch / q, X, y0, cw + .6, h + .6); } else { x.fillStyle = PESCA; x.fillRect(X, y0, cw + .6, h + .6); }
        fatto = true;
      }
      if (fatto && g < .999) { x.fillStyle = `rgba(255,236,190,${(1 - g) * .55 * vivo})`; x.fillRect(X, y0, cw, h); }
    }
  }
  return { carica, misura, disegna };
}
