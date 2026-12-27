// SONDA — cornice con angoli a scalini: un poligono ad angoli retti con tutti gli spigoli arrotondati.
// La cornice ha una tacca in alto a destra (il pulsante della nav) e una tacca a scalini in basso,
// a sinistra o a destra secondo la scena: un gradino alto per il titolo e uno basso per il pulsante.

/**
 * @param {number} W, H  dimensioni della scena
 * @param {object} o  { m, r, bw, bh, side: 'left'|'right', w1, h1, w2, h2 }
 *   w1,h1 = tacca del titolo; w2,h2 = gradino del pulsante (misurati dal bordo della cornice)
 */
export function framePath(W, H, o) {
  const { m, r, bw, bh } = o;
  const L = m, R = W - m, T = m, B = H - m;
  let { w1, h1, w2, h2 } = o;
  if (w2 <= w1 || h2 <= 0) { h1 = Math.max(h1, h2); w2 = w1; h2 = h1; } // gradino dentro la tacca
  h1 = Math.max(h1, h2);
  const pts = [[L, T], [R - bw, T], [R - bw, T + bh], [R, T + bh]];
  if (o.side === 'right') {
    pts.push([R, B - h1], [R - w1, B - h1], [R - w1, B - h2], [R - w2, B - h2], [R - w2, B], [L, B]);
  } else {
    pts.push([R, B], [L + w2, B], [L + w2, B - h2], [L + w1, B - h2], [L + w1, B - h1], [L, B - h1]);
  }
  // via doppioni e punti allineati
  const clean = [];
  for (const p of pts) { const q = clean[clean.length - 1]; if (!q || Math.abs(q[0] - p[0]) > 0.5 || Math.abs(q[1] - p[1]) > 0.5) clean.push(p); }
  while (clean.length > 1 && Math.abs(clean[0][0] - clean[clean.length - 1][0]) < 0.5 && Math.abs(clean[0][1] - clean[clean.length - 1][1]) < 0.5) clean.pop();
  let changed = true;
  while (changed && clean.length > 4) {
    changed = false;
    for (let i = 0; i < clean.length; i++) {
      const a = clean[(i - 1 + clean.length) % clean.length], b = clean[i], c = clean[(i + 1) % clean.length];
      if ((Math.abs(a[0] - b[0]) < 0.5 && Math.abs(b[0] - c[0]) < 0.5) || (Math.abs(a[1] - b[1]) < 0.5 && Math.abs(b[1] - c[1]) < 0.5)) { clean.splice(i, 1); changed = true; break; }
    }
  }
  const n = clean.length;
  const f = (v) => v.toFixed(1);
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = clean[(i - 1 + n) % n], b = clean[i], c = clean[(i + 1) % n];
    const la = Math.hypot(b[0] - a[0], b[1] - a[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const rr = Math.min(r, la / 2, lc / 2);
    const p1 = [b[0] + (a[0] - b[0]) / la * rr, b[1] + (a[1] - b[1]) / la * rr];
    const p2 = [b[0] + (c[0] - b[0]) / lc * rr, b[1] + (c[1] - b[1]) / lc * rr];
    d += `${i ? 'L' : 'M'}${f(p1[0])} ${f(p1[1])}Q${f(b[0])} ${f(b[1])} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + 'Z';
}
