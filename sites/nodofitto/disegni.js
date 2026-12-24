// I disegni dei tappeti, un pixel = un nodo. Sono tutti originali, disegnati qui.
export const FILI = {
  latte: '#f3eee2', blu: '#1f4fc4', cielo: '#7fc4ee', rosso: '#e2331f', arancio: '#ff7a1a', giallo: '#ffc914',
  rosa: '#ff8fb8', fucsia: '#e0246f', verde: '#0f9a5f', menta: '#8fdcc0', notte: '#17224a', prugna: '#7a2a6b',
};
const F = FILI;
const RGB = Object.fromEntries(Object.entries(F).map(([n, h]) => [n, [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))]));
const LISTA = Object.values(RGB);

const Z = 5; // si disegna cinque volte più grande e poi ogni nodo prende il filo più votato: bordi netti, nessun colore di passaggio
export function tela(w, h) { const c = document.createElement('canvas'); c.width = w * Z; c.height = h * Z; const x = c.getContext('2d', { willReadFrequently: true }); x.scale(Z, Z); return [c, x]; }
export function aNodi(c) {
  const W = c.width, w = W / Z, h = c.height / Z, p = c.getContext('2d').getImageData(0, 0, W, c.height).data, o = document.createElement('canvas'); o.width = w; o.height = h;
  const x = o.getContext('2d'), d = x.createImageData(w, h), memo = new Map(), voti = new Uint8Array(LISTA.length);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    voti.fill(0); let vm = 0, vb = 0;
    for (let b = 0; b < Z; b++) for (let a = 0; a < Z; a++) {
      const q = ((j * Z + b) * W + i * Z + a) * 4, k = p[q] << 16 | p[q + 1] << 8 | p[q + 2]; let n = memo.get(k);
      if (n === undefined) { let m = 1e9; LISTA.forEach((r, t) => { const e = (p[q] - r[0]) ** 2 + (p[q + 1] - r[1]) ** 2 + (p[q + 2] - r[2]) ** 2; if (e < m) { m = e; n = t; } }); if (m > 60) n = -1; memo.set(k, n); }
      if (n >= 0 && ++voti[n] > vm) { vm = voti[n]; vb = n; }
    }
    const q = (j * w + i) * 4, r = LISTA[vb]; d.data[q] = r[0]; d.data[q + 1] = r[1]; d.data[q + 2] = r[2]; d.data[q + 3] = 255;
  }
  x.putImageData(d, 0, 0); return o;
}
const R = (x, c, a, b, w, h) => { x.fillStyle = F[c]; x.fillRect(a, b, w, h); };
const D = (x, c, a, b, r, da = 0, al = Math.PI * 2) => { x.fillStyle = F[c]; x.beginPath(); x.moveTo(a, b); x.arc(a, b, r, da, al); x.fill(); };
const P = (x, c, ...p) => { x.fillStyle = F[c]; x.beginPath(); for (let i = 0; i < p.length; i += 2) x[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); x.fill(); };

// una tessera decorata bw×bh
function tessera(x, i, a, b, w, h) {
  const m = Math.min(w, h), cx = a + w / 2, cy = b + h / 2; x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip();
  switch (i % 10) {
    case 0: R(x, 'giallo', a, b, w, h); D(x, 'rosso', cx, cy, m * .40); D(x, 'latte', cx, cy, m * .24); D(x, 'blu', cx, cy, m * .11); break;
    case 1: R(x, 'verde', a, b, w, h); for (let k = 0; k < 4; k++) P(x, 'menta', a, b + h * (k * .25), a + w, b + h * (k * .25), a + w / 2, b + h * (k * .25 + .19)); break;
    case 2: R(x, 'rosa', a, b, w, h); for (let k = 0; k < 6; k++) R(x, k % 2 ? 'fucsia' : 'latte', a + w * k / 6, b, w / 12, h); break;
    case 3: R(x, 'blu', a, b, w, h); P(x, 'cielo', a, b + h, a + w, b, a + w, b + h); D(x, 'giallo', a + w * .30, b + h * .30, m * .17); break;
    case 4: R(x, 'arancio', a, b, w, h); D(x, 'latte', a, b + h, m * .92); D(x, 'arancio', a, b + h, m * .68); D(x, 'prugna', a, b + h, m * .44); break;
    case 5: R(x, 'latte', a, b, w, h); for (let j = 0; j < 6; j++) for (let k = 0; k < 4; k++) if ((j + k) % 2) R(x, 'notte', a + w * k / 4, b + h * j / 6, w / 4, h / 6); break;
    case 6: R(x, 'fucsia', a, b, w, h); D(x, 'arancio', cx, b + h, m * .5, Math.PI, 0); D(x, 'giallo', cx, b + h, m * .30, Math.PI, 0); D(x, 'rosa', cx, b, m * .36, 0, Math.PI); break;
    case 7: R(x, 'cielo', a, b, w, h); for (let k = 0; k < 5; k++) { P(x, k % 2 ? 'blu' : 'latte', a, b + h * k / 5, a + w / 2, b + h * (k + .62) / 5, a + w, b + h * k / 5, a + w, b + h * (k + .5) / 5, a + w / 2, b + h * (k + 1.12) / 5, a, b + h * (k + .5) / 5); } break;
    case 8: R(x, 'rosso', a, b, w, h); P(x, 'latte', cx, b + h * .10, a + w * .86, cy, cx, b + h * .90, a + w * .14, cy); P(x, 'verde', cx, b + h * .28, a + w * .68, cy, cx, b + h * .72, a + w * .32, cy); break;
    default: R(x, 'menta', a, b, w, h); D(x, 'verde', a + w * .5, b + h * .5, m * .42, -Math.PI / 2, Math.PI / 2); D(x, 'latte', a + w * .5, b + h * .5, m * .42, Math.PI / 2, Math.PI * 1.5);
  }
  x.restore();
}

// Il tappeto dell'insegna: il nome in alto a sinistra (due file da cinque tessere), poi il disegno continua
export function insegna(w, h, bw, bh, bordo, font) {
  const [c, x] = tela(w, h); R(x, 'latte', 0, 0, w, h);
  const lett = ['nodo', 'fitto'], coppie = [['blu', 'latte'], ['rosa', 'rosso'], ['giallo', 'blu'], ['verde', 'latte'], ['arancio', 'notte'], ['cielo', 'fucsia'], ['fucsia', 'giallo'], ['notte', 'rosa'], ['menta', 'verde'], ['rosso', 'latte']];
  const cols = Math.ceil((w - bordo * 2) / bw), rows = Math.ceil((h - bordo * 2) / bh); let n = 0;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a = bordo + i * bw, b = bordo + j * bh, l = lett[j]?.[i];
    if (l) {
      const [f, t] = coppie[(j * 5 + i) % 10]; R(x, f, a, b, bw, bh); x.fillStyle = F[t];
      // ogni lettera riempie la sua tessera, dalla base comune
      const alto = bh * (/[dft]/.test(l) ? .80 : l === 'i' ? .80 : .56); x.font = `600 200px ${font}`; const q = x.measureText(l), lw = q.actualBoundingBoxLeft + q.actualBoundingBoxRight, lh = q.actualBoundingBoxAscent + q.actualBoundingBoxDescent;
      const sy = alto / lh, sx = Math.min(bw * .80 / lw, sy * 1.25); x.save(); x.translate(a + bw / 2, b + bh * .90); x.scale(sx, sy); x.fillText(l, -lw / 2 + q.actualBoundingBoxLeft, -q.actualBoundingBoxDescent); x.restore();
    } else tessera(x, [8, 3, 0, 5, 6, 1, 7, 4, 2, 9][(n++ * 1 + j) % 10], a, b, bw, bh);
  }
  // cimosa colorata
  x.lineWidth = bordo; for (let i = 0; i < w; i += 12) { R(x, (i / 12) % 2 ? 'latte' : 'notte', i, 0, 12, bordo); R(x, (i / 12) % 2 ? 'notte' : 'latte', i, h - bordo, 12, bordo); }
  for (let i = 0; i < h; i += 12) { R(x, (i / 12) % 2 ? 'latte' : 'notte', 0, i, bordo, 12); R(x, (i / 12) % 2 ? 'notte' : 'latte', w - bordo, i, bordo, 12); }
  return aNodi(c);
}

export const DISEGNI = {
  // archi e soli
  onde(w, h) { const [c, x] = tela(w, h), r = Math.min(w, h) / 3.2; R(x, 'cielo', 0, 0, w, h); const s = [['rosso', 'rosa', 'latte', 'fucsia'], ['blu', 'giallo', 'latte', 'arancio'], ['verde', 'menta', 'latte', 'notte'], ['arancio', 'giallo', 'latte', 'rosso']]; let n = 0; for (let y = h + r; y > -r * 2; y -= r * .5) { const k = Math.round((h + r - y) / (r * .5)); for (let a = (k % 2) * r - r; a < w + r * 2; a += r * 2) { const q = s[(n++ + k) % 4]; [1, .76, .52, .28].forEach((f, i) => D(x, q[i], a, h + r * .5 - (h + r - y) + r * 0, r * f)); } } return aNodi(c); },
  // grandi forme ritagliate
  ritagli(w, h) {
    const [c, x] = tela(w, h), u = Math.min(w, h); R(x, 'latte', 0, 0, w, h);
    const foglia = (col, a, b, l, an, n = 5) => { x.save(); x.translate(a, b); x.rotate(an); x.fillStyle = F[col]; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * l * .20, -l * (i / n - .5), l * .24, l * .078, s * .55 * -1, 0, 7); x.fill(); } x.fillRect(-l * .03, -l * .52, l * .06, l * 1.1); x.restore(); };
    const bl = (col, a, b, r, k) => { x.fillStyle = F[col]; x.beginPath(); for (let i = 0; i <= 60; i++) { const t = i / 60 * 6.283, q = r * (1 + .20 * Math.sin(t * 3 + k) + .10 * Math.sin(t * 2 + k * 2)); x[i ? 'lineTo' : 'moveTo'](a + Math.cos(t) * q, b + Math.sin(t) * q); } x.fill(); };
    let k = 0; const st = u * .62, col = ['blu', 'fucsia', 'giallo', 'verde', 'arancio', 'cielo', 'rosso', 'rosa'];
    for (let b = st * .35; b < h + st * .4; b += st) for (let a = st * .3 + ((k >> 0) % 2) * 0; a < w + st * .4; a += st) { bl(col[k % 8], a, b, st * .44, k * 1.7); foglia(col[(k * 3 + 4) % 8 === k % 8 ? (k + 1) % 8 : (k * 3 + 4) % 8], a + st * .05, b, st * .82, k * .9 + .3); k++; }
    return aNodi(c);
  },
  // tessere da patchwork
  tessere(w, h) { const [c, x] = tela(w, h), n = Math.max(3, Math.round(Math.min(w, h) / 34)), b = Math.min(w, h) / n; let k = 0; for (let j = 0; j * b < h; j++) for (let i = 0; i * b < w; i++) tessera(x, (i * 3 + j * 7 + (k++ % 2)) % 10, Math.round(i * b), Math.round(j * b), Math.ceil(b), Math.ceil(b)); return aNodi(c); },
  // strisce larghe spezzate
  strisce(w, h) { const [c, x] = tela(w, h), s = ['rosso', 'latte', 'blu', 'giallo', 'rosa', 'verde', 'latte', 'arancio', 'cielo', 'fucsia', 'notte']; const nb = Math.max(3, Math.round(w / 34)); for (let i = 0; i < nb; i++) { let y = 0, k = i * 4; while (y < h) { const q = [7, 12, 5, 16, 9][k % 5] * h / 170 + 2; R(x, s[(k * 3 + i) % 11], Math.round(i * w / nb), Math.round(y), Math.ceil(w / nb), Math.ceil(q) + 1); y += q; k++; } } return aNodi(c); },
  // cerchi concentrici che si incastrano
  soli(w, h) { const [c, x] = tela(w, h), u = Math.min(w, h); R(x, 'fucsia', 0, 0, w, h); const q = [[.24, .22, .42, ['giallo', 'arancio', 'latte', 'rosso']], [.86, .40, .40, ['cielo', 'blu', 'latte', 'notte']], [.30, .74, .44, ['menta', 'verde', 'latte', 'giallo']], [.92, .88, .36, ['rosa', 'rosso', 'latte', 'arancio']]]; for (let r = 0; r < Math.ceil(w / u); r++) for (const [a, b, s, f] of q) f.forEach((k, i) => D(x, k, (a + r) * u, b * h, s * u * (1 - i * .24))); return aNodi(c); },
  // montagne di triangoli
  vele(w, h) { const [c, x] = tela(w, h), n = Math.max(3, Math.round(w / 32)), b = w / n, m = Math.ceil(h / b); const s = ['giallo', 'blu', 'rosa', 'rosso', 'latte', 'verde', 'arancio', 'cielo', 'prugna', 'menta']; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = i * b, y = j * b, k = i * 7 + j * 3; R(x, s[k % 10], a, y, b + 1, b + 1); (i + j) % 2 ? P(x, s[(k + 4) % 10], a, y, a + b, y, a, y + b) : P(x, s[(k + 7) % 10], a + b, y, a + b, y + b, a, y + b); } return aNodi(c); },
  // tessuti piatti
  piattoRighe(w, h) { const [c, x] = tela(w, h), s = ['latte', 'blu', 'latte', 'giallo', 'rosso', 'latte', 'verde', 'rosa', 'notte', 'latte', 'arancio']; let y = 0, k = 0; while (y < h) { const q = [10, 3, 6, 14, 4, 8, 3, 12, 5][k % 9]; R(x, s[k % 11], 0, y, w, q); if (k % 4 === 3) for (let a = 0; a < w; a += 8) P(x, 'latte', a, y + q, a + 4, y + 1, a + 8, y + q); y += q; k++; } return aNodi(c); },
  piattoRombi(w, h) { const [c, x] = tela(w, h), b = w / 3, d = b * 1.1; R(x, 'arancio', 0, 0, w, h); const s = [['blu', 'latte', 'giallo'], ['fucsia', 'latte', 'verde'], ['notte', 'rosa', 'latte']]; let k = 0; for (let y = 0; y < h + d; y += d) for (let i = 0; i < 3; i++) s[k++ % 3].forEach((q, n) => { const f = 1 - n * .32, a = (i + .5) * b; P(x, q, a, y + d / 2 - d / 2 * f, a + b / 2 * f, y + d / 2, a, y + d / 2 + d / 2 * f, a - b / 2 * f, y + d / 2); }); return aNodi(c); },
  piattoScale(w, h) { const [c, x] = tela(w, h); const s = ['cielo', 'latte', 'verde', 'giallo', 'latte', 'rosso', 'rosa', 'blu']; for (let y = 0; y < h; y++) for (let a = 0; a < w; a += 2) { const z = Math.abs(((a + 400) % 44) - 22); R(x, s[Math.floor((y + Math.round(z / 4) * 4) / 11) % 8], a, y, 2, 1); } return aNodi(c); },
};
