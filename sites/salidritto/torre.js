// SALIDRITTO: la torre. Un canvas 2D con foto e riprese vere: pianerottoli, porte che si aprono, mondi dietro, corsa fra i piani.
import { clamp, lerp, span, ease } from './_shared/engine/flat/index.js';
import { PIANI } from './dati.js';

const FILM = { condominio: ['cond', 36], hotel: ['hotel', 60], terrazza: ['tetto', 44] };
const FISSI = { casa: 'casa', ospedale: 'ospedale' };
const PALLE = ['rosso', 'blu', 'arancio', 'verde', 'rosa'];
const pad = (n) => String(n).padStart(2, '0');
const carica = (src) => new Promise((ok) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

/** Legge oraria di una corsa: rampa dolce, velocità costante, rampa dolce. t e risultato 0..1; r = quota di rampa. */
export function corsa(t, r) {
  const S = (u) => u * u * u - u * u * u * u / 2; // integrale di smoothstep
  const A = 0.5 * r, tot = 1 - r; t = clamp(t);
  let s; if (t < r) s = r * S(t / r); else if (t < 1 - r) s = A + (t - r); else s = A + (1 - 2 * r) + (A - r * S((1 - t) / r));
  return s / tot;
}

export async function creaTorre(cv, { alto, dpr }) {
  const cx2 = cv.getContext('2d', { alpha: false }), g = cx2;
  const M = 'media/', [aS, aD, par, casa, osp] = await Promise.all([carica(M + 'anta-s.webp'), carica(M + 'anta-d.webp'), carica(M + 'parete.webp'), carica(M + (alto ? 'casa-t.webp' : 'casa.webp')), carica(M + (alto ? 'ospedale-t.webp' : 'ospedale.webp'))]);
  const pal = await Promise.all(PALLE.map((p) => carica(`${M}palla-${p}.webp`)));
  const film = {}; for (const k in FILM) film[k] = Array(FILM[k][1]).fill(null);
  const src = (k, i) => `${M}${FILM[k][0]}/${alto ? 'p' : 'g'}/${pad(i + 1)}.webp`;
  const mondi = { casa, ospedale: osp };
  film.hotel[0] = await carica(src('hotel', 0));

  let W = 1, H = 1, U = 1, vista = {}, muri = [];
  /* un pianerottolo: porte larghe 410 e alte 1000 unità */
  const PW = 414, PH = 1000;
  function misura(w, h) {
    W = w; H = h; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const st = w / h < 0.85; U = st ? Math.min(h * 0.475, w * 1.02) / PH : h * 0.585 / PH;
    const terra = st ? h * 0.725 : h * 0.735;
    vista = { st, terra, cx: w / 2, ph: PH * U, pw: PW * U, passo: st ? Math.max(PW * U * 1.62, w * 0.62) : clamp(w * 0.335, PW * U * 1.75, PW * U * 2.75), eye: terra - PH * U * 0.52, solaio: h * 0.13 };
    muri = PIANI.map((_, i) => dipingi(i));
  }
  const porte = (k) => { const v = vista; return (k === 0 ? [-1, 0, 1] : [0]).map((j) => ({ j, x: v.cx + j * v.passo - v.pw / 2, y: v.terra - v.ph, w: v.pw, h: v.ph })); };

  /* muro e pavimento di un piano, una volta sola; le porte sono buchi trasparenti */
  function dipingi(k) {
    const c = document.createElement('canvas'), q = Math.min(dpr, 1.5); c.width = W * q; c.height = H * q; const m = c.getContext('2d'); m.scale(q, q); const v = vista, P = PIANI[k], t = v.terra;
    m.fillStyle = P.muro; m.fillRect(0, 0, W, H);
    if (k > 0) { // numero dipinto sul muro
      m.fillStyle = P.inchiostro; m.textBaseline = 'alphabetic'; m.font = `700 ${v.st ? H * 0.2 : v.ph * 1.12}px "Atkinson Hyperlegible Next"`;
      m.textAlign = v.st ? 'center' : 'right'; m.fillText(P.t, v.st ? v.cx : v.cx - v.pw * 1.05, v.st ? t - v.ph - H * 0.075 : t - v.ph * 0.1);
      if (!v.st) { m.textAlign = 'left'; m.font = `500 ${H * 0.052}px "Atkinson Hyperlegible Next"`; m.fillText(P.nome, v.cx + v.pw * 1.02, t - v.ph * 0.46); }
    }
    // grana, macchie e ombre della parete fotografata
    m.globalCompositeOperation = 'multiply'; const s = Math.max(W / par.width, t * 1.25 / par.height) * 1.02; m.drawImage(par, (W - par.width * s) / 2, t - par.height * s * 0.98, par.width * s, par.height * s); m.globalCompositeOperation = 'source-over';
    let gr = m.createRadialGradient(W * 0.5, t * 0.1, 0, W * 0.5, t * 0.35, W * 0.75); gr.addColorStop(0, `rgba(255,255,255,${k ? 0.2 : 0.05})`); gr.addColorStop(0.55, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,.2)'); m.fillStyle = gr; m.fillRect(0, 0, W, t);
    gr = m.createLinearGradient(0, t - v.ph * 0.35, 0, t); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.14)'); m.fillStyle = gr; m.fillRect(0, t - v.ph * 0.35, W, v.ph * 0.35);
    // pavimento in resina, stesso colore, più scuro
    m.fillStyle = P.muro; m.fillRect(0, t, W, H - t); gr = m.createLinearGradient(0, t, 0, H); gr.addColorStop(0, 'rgba(0,0,0,.34)'); gr.addColorStop(0.35, 'rgba(0,0,0,.2)'); gr.addColorStop(1, 'rgba(0,0,0,.12)'); m.fillStyle = gr; m.fillRect(0, t, W, H - t);
    m.fillStyle = 'rgba(0,0,0,.32)'; m.fillRect(0, t - 11 * U, W, 11 * U); m.fillStyle = 'rgba(255,255,255,.22)'; m.fillRect(0, t - 12.5 * U, W, 1.6 * U); m.fillStyle = 'rgba(0,0,0,.35)'; m.fillRect(0, t - 1, W, 2);
    for (const p of porte(k)) {
      const b = 24 * U; // imbotte d'acciaio
      m.save(); m.shadowColor = 'rgba(0,0,0,.38)'; m.shadowBlur = 26 * U; m.shadowOffsetY = 8 * U; m.fillStyle = '#9aa0a4'; m.fillRect(p.x - b, p.y - b, p.w + b * 2, p.h + b); m.restore();
      const st = (x0, x1, y0, y1, dx) => { const l = dx ? m.createLinearGradient(x0, 0, x1, 0) : m.createLinearGradient(0, y0, 0, y1); l.addColorStop(0, '#f2f4f5'); l.addColorStop(0.18, '#c3c8cb'); l.addColorStop(0.7, '#aeb4b8'); l.addColorStop(0.9, '#7b8185'); l.addColorStop(1, '#4b5054'); return l; };
      m.fillStyle = st(p.x - b, p.x, 0, 0, 1); m.fillRect(p.x - b, p.y - b, b, p.h + b); m.fillStyle = st(p.x + p.w + b, p.x + p.w, 0, 0, 1); m.fillRect(p.x + p.w, p.y - b, b, p.h + b);
      m.beginPath(); m.moveTo(p.x - b, p.y - b); m.lineTo(p.x + p.w + b, p.y - b); m.lineTo(p.x + p.w, p.y); m.lineTo(p.x, p.y); m.closePath(); m.fillStyle = st(0, 0, p.y - b, p.y, 0); m.fill();
      // soglia
      const so = m.createLinearGradient(0, t - 3 * U, 0, t + 20 * U); so.addColorStop(0, '#5d6266'); so.addColorStop(0.25, '#e3e6e7'); so.addColorStop(0.55, '#9da2a5'); so.addColorStop(0.62, '#565b5f'); so.addColorStop(0.75, '#c4c8ca'); so.addColorStop(1, '#6d7276'); m.fillStyle = so; m.fillRect(p.x - b, t - 2 * U, p.w + b * 2, 22 * U);
      // segnapiano
      const dw = 150 * U, dh = 62 * U, dx = p.x + p.w / 2 - dw / 2, dy = p.y - b - 98 * U; m.save(); m.shadowColor = 'rgba(0,0,0,.35)'; m.shadowBlur = 12 * U; m.shadowOffsetY = 4 * U; m.fillStyle = '#c9cdd0'; rr(m, dx - 5 * U, dy - 5 * U, dw + 10 * U, dh + 10 * U, 9 * U); m.fill(); m.restore(); m.fillStyle = '#0c0e10'; rr(m, dx, dy, dw, dh, 5 * U); m.fill();
      m.clearRect(p.x, p.y, p.w, p.h - 2 * U);
    }
    return c;
  }
  const rr = (m, x, y, w, h, r) => { m.beginPath(); m.roundRect(x, y, w, h, r); };

  /* caricamento dei filmati: finestra attorno al piano corrente, poi il resto */
  const chiesti = new Set(); let inVolo = 0; const coda = [];
  const spingi = () => { while (inVolo < 6 && coda.length) { const [k, i] = coda.shift(); inVolo++; carica(src(k, i)).then((im) => { film[k][i] = im; inVolo--; spingi(); }); } };
  const chiedi = (k, passo = 1) => { const id = k + passo; if (!FILM[k] || chiesti.has(id)) return; chiesti.add(id); for (let i = 0; i < FILM[k][1]; i += passo) if (!film[k][i] && !chiesti.has(`${k}#${i}`)) { chiesti.add(`${k}#${i}`); coda.push([k, i]); } spingi(); };
  setTimeout(() => { for (const k of ['condominio', 'hotel', 'terrazza']) chiedi(k, 6); }, 600);

  const foto = (k, q) => { const id = PIANI[k].id; if (FISSI[id]) return { im: mondi[id] }; const L = film[id], n = L.length, x = clamp(q) * (n - 1), i = Math.floor(x); if (L[i]) return { im: L[i], fr: x - i, id }; for (let d = 1; d < n; d++) { if (L[i - d]) return { im: L[i - d], id }; if (L[i + d]) return { im: L[i + d], id }; } return { im: null, id }; };
  /* disegna il mondo k a tutta finestra (o attorno a una porta) */
  function mondo(k, q, x, y, scala, dx = 0, sotto = -1e9) {
    const f = foto(k, q); if (!f.im) { g.fillStyle = PIANI[k].muro; g.fillRect(x, y, W, H); return; }
    const im = f.im, id = PIANI[k].id, c = Math.max(W / im.naturalWidth, H / im.naturalHeight) * scala; let extra = 1.02;
    if (id === 'hotel') extra = 1.02 + (f.fr || 0) * 0.018;
    const w = im.naturalWidth * c * extra, h = im.naturalHeight * c * extra;
    const fx = id === 'casa' ? 0.497 : id === 'ospedale' ? (alto ? 0.5 : 0.5) : 0.5, fy = id === 'casa' ? 0.485 : 0.5;
    let oy = 0; if (id === 'condominio') oy = (f.fr || 0) * h * 0.0095;
    g.drawImage(im, x + W / 2 - w * fx + dx, Math.max(y + H * 0.5 - h * fy, sotto - h) + oy, w, h);
  }

  const picc = document.createElement('canvas'), pg = picc.getContext('2d'); picc.width = 60; picc.height = 120;

  /* un piano: st = {ap:[s,c,d], push, q, testo} , y = spostamento verticale */
  function piano(k, y, st, luce, tempo) {
    const v = vista, push = st.push || 0;
    if (push >= 1) { mondo(k, st.q, 0, y, 1); return; }
    const z = push <= 0 ? 1 : 1 / (1 - push * 0.9), ex = v.cx, ey = v.eye;
    const T = (x, yy) => [ex + (x - ex) * z, ey + (yy - ey) * z + y];
    let sc = lerp(v.st ? 0.62 : 0.66, 1, ease(push));
    const P = porte(k);
    for (const p of P) {
      const o = st.ap[p.j + 1] ?? 0, [x0, y0] = T(p.x, p.y), w = p.w * z, h = p.h * z; if (x0 > W || x0 + w < 0 || y0 > H || y0 + h < 0) continue;
      const wk = k === 0 ? [2, 0, 3][p.j + 1] : k;
      g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip();
      g.fillStyle = '#0d0f11'; g.fillRect(x0, y0, w, h);
      if (o > 0.002) {
        const giu = Math.min(H + Math.max(y, 0), y0 + h); sc = Math.max(sc, (giu - Math.max(Math.min(y, 0), y0)) / H);
        mondo(wk, wk === k ? st.q : 0.02, 0, y + (v.eye - H / 2) * (1 - push) , sc, (p.x + p.w / 2 - v.cx) * z, giu + 1);
        const e = 46 * U * z, gg = (a, b, c0, c1) => { const l = g.createLinearGradient(a, 0, b, 0); l.addColorStop(0, c0); l.addColorStop(1, c1); return l; };
        const a = 0.55 * (1 - push * 0.8); const mez = w / 2, xs = x0 + mez - o * mez, xd = x0 + mez + o * mez;
        g.fillStyle = gg(xs, xs + e, `rgba(0,0,0,${a})`, 'rgba(0,0,0,0)'); g.fillRect(xs, y0, e, h); g.fillStyle = gg(xd, xd - e, `rgba(0,0,0,${a})`, 'rgba(0,0,0,0)'); g.fillRect(xd - e, y0, e, h);
        const l = g.createLinearGradient(0, y0, 0, y0 + e * 1.5); l.addColorStop(0, `rgba(0,0,0,${a})`); l.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = l; g.fillRect(x0, y0, w, e * 1.5);
      }
      if (o < 0.995) {
        const mez = w / 2, sp = o * mez; g.drawImage(aS, x0 - sp, y0, mez + 0.6, h); g.drawImage(aD, x0 + mez + sp, y0, mez + 0.6, h);
        g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(x0 + mez - sp - 2 * U * z, y0, 2 * U * z, h); g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(x0 + mez + sp, y0, 2.4 * U * z, h);
        // colore del muro riflesso sull'acciaio e lama di luce che segue puntatore e corsa
        g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.42; g.fillStyle = PIANI[k].muro; g.fillRect(x0, y0, mez - sp, h); g.fillRect(x0 + mez + sp, y0, mez - sp, h); g.globalAlpha = 1;
        const ly = y0 + h * (0.3 + luce.sy * 0.16 + p.j * 0.05) + ((luce.f * 900) % 1) * 0, lg = g.createLinearGradient(0, ly - h * 0.24, 0, ly + h * 0.24); lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.5, 'rgba(255,255,255,.62)'); lg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = lg; g.fillRect(x0, y0, mez - sp, h); g.fillRect(x0 + mez + sp, y0, mez - sp, h);
        g.globalCompositeOperation = 'source-over';
      }
      const om = g.createLinearGradient(0, y0, 0, y0 + 30 * U * z); om.addColorStop(0, 'rgba(0,0,0,.6)'); om.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = om; g.fillRect(x0, y0, w, 30 * U * z);
      g.restore();
    }
    const [mx, my] = T(0, 0); g.drawImage(muri[k], mx, my, W * z, H * z);
    // riflessi sul pavimento lucido e numero nel segnapiano
    if (push < 0.6) for (const p of P) {
      const [x0, y0] = T(p.x, v.terra + 19 * U), w = p.w * z, h = p.h * 0.62 * z, [, top] = T(0, p.y); if (x0 > W || x0 + w < 0 || y0 > H) continue;
      if (y0 > 0 && top + p.h * z > 4 && !(W * dpr > 3400)) { pg.globalCompositeOperation = 'source-over'; const sy = clamp(top + p.h * z * 0.38, 0, H), sh = clamp(top + p.h * z, 0, H) - sy; if (sh > 4 && x0 >= -w) { pg.clearRect(0, 0, 60, 120); pg.drawImage(cv, Math.max(0, x0) * dpr, sy * dpr, w * dpr, sh * dpr, 0, 0, 60, 120); pg.globalCompositeOperation = 'destination-in'; const f = pg.createLinearGradient(0, 0, 0, 120); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, 'rgba(0,0,0,.62)'); pg.fillStyle = f; pg.fillRect(0, 0, 60, 120); g.save(); g.globalAlpha = 1 - push / 0.6; g.imageSmoothingQuality = 'high'; g.translate(0, y0 + h); g.scale(1, -1); g.drawImage(picc, x0 - w * 0.03, 0, w * 1.06, h); g.restore(); } }
      const [tx, ty] = T(p.x + p.w / 2, p.y - (24 + 98 - 31) * U); g.fillStyle = '#ffb52b'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${46 * U * z}px "Atkinson Hyperlegible Next"`; const n = k === 0 ? ['2', 'T', '3'][p.j + 1] : PIANI[k].t; g.fillText(n + (k === 0 && p.j ? ' ▲' : ''), tx, ty + 2 * U);
    }
  }

  /* solaio che passa fra un piano e l'altro */
  function solaio(k, y) {
    const h = vista.solaio, t = y - h; if (t > H || y < 0) return; const l = g.createLinearGradient(0, t, 0, y); l.addColorStop(0, '#0f1113'); l.addColorStop(0.08, '#3a3f43'); l.addColorStop(0.5, '#2a2e31'); l.addColorStop(0.92, '#1a1d1f'); l.addColorStop(1, '#0b0c0d'); g.fillStyle = l; g.fillRect(0, t, W, h + 1);
    g.fillStyle = PIANI[k].muro; g.fillRect(0, y - h * 0.07, W, h * 0.07); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, t + h * 0.08, W, 1);
    g.fillStyle = 'rgba(255,255,255,.72)'; g.font = `500 ${h * 0.24}px "Atkinson Hyperlegible Next"`; g.textAlign = 'left'; g.textBaseline = 'middle'; const s = `Piano ${PIANI[k].t === 'T' ? 'terra' : PIANI[k].t}`; for (let x = W * 0.04; x < W; x += Math.max(W * 0.24, 260)) g.fillText(s, x, t + h * 0.48);
  }

  /* palloncini: escono dalla porta di casa e salgono */
  const B = [[-0.21, 0.075, 0.07, 0, 1.3, 0], [0.252, 0.085, 0.09, 1, 1.8, 1.4], [-0.112, 0.125, 0.06, 2, 1.15, 2.2], [0.108, 0.11, 0.066, 3, 1.1, 3.1], [-0.458, 0.2, 0.17, 4, 2.4, 4], [-0.166, 0.5, 0.055, 3, 1.3, 5.2]];
  const Bst = [[-0.37, 0.25, 0.062, 0, 1.5, 0], [0.3, 0.175, 0.052, 1, 1.6, 1.4], [-0.45, 0.4, 0.075, 2, 1.9, 2.2], [-0.12, 0.19, 0.038, 3, 1.1, 3.1], [-0.33, 0.56, 0.045, 4, 1.3, 4]];
  function palloni(nasc, push, y, tempo, luce) {
    if (push > 0.98) return; const L = vista.st ? Bst : B;
    L.forEach(([bx, by, r, c, z, fase], i) => { const n = ease(clamp(nasc * 1.7 - i * 0.12)); if (n <= 0) return;
      const im = pal[c], w = r * H * 0.92 * lerp(0.35, 1, n), h = w * im.height / im.width, dep = 1 / (1 - push * 0.9 * Math.min(1.08, 0.55 + z * 0.25));
      let x = vista.cx + lerp(0, bx, n) * W + Math.sin(tempo * 0.5 + fase) * 7 * z + luce.sx * -11 * z, yy = lerp(vista.terra - vista.ph * 0.45, by * H, n) + Math.sin(tempo * 0.8 + fase * 2) * 7;
      x = vista.cx + (x - vista.cx) * dep; yy = vista.eye + (yy - vista.eye) * dep + y; uno(im, x, yy, w * dep, h * dep, tempo, fase, luce.sx); });
  }
  function uno(im, x, y, w, h, tempo, fase, vento) {
    if (y > H || y + h * 2.4 < 0 || x + w < 0 || x - w > W) return; const rot = Math.sin(tempo * 0.6 + fase) * 0.06 + vento * 0.05;
    g.save(); g.translate(x, y); g.rotate(rot); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = Math.max(1, w * 0.012); g.beginPath(); for (let i = 0; i <= 60; i++) { const u = i / 60, a = Math.sin(u * 38) * w * 0.022 * (0.4 + u) + Math.sin(tempo * 0.9 + fase + u * 2.4) * w * 0.12 * u; i ? g.lineTo(a, h * 0.97 + u * h * 1.15) : g.moveTo(a, h * 0.97); } g.stroke(); g.drawImage(im, -w / 2, 0, w, h); g.restore();
  }
  /* i palloncini ritrovano il cielo sopra la terrazza */
  function liberi(q, y, tempo) { if (q <= 0) return; [[0.2, 0.09, 0, 0], [0.34, 0.06, 1, 0.12], [0.62, 0.075, 2, 0.05], [0.78, 0.1, 3, 0.2], [0.49, 0.05, 4, 0.28], [0.9, 0.055, 0, 0.32]].forEach(([bx, r, c, rit], i) => { const u = clamp((q - rit * 0.6) / 0.95), im = pal[c], w = r * H * lerp(1.15, 0.6, u); uno(im, bx * W + Math.sin(tempo * 0.6 + i) * 9, lerp(H * 1.05, H * (0.02 + i * 0.035), u) + y, w, w * im.height / im.width, tempo, i * 1.3, 0.3); }); }

  /* stato: f (piano, anche frazionario), k piano attivo, ap aperture, push, q film, nasc palloncini */
  function disegna(s, luce, tempo) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1; const P = H + vista.solaio, chiuso = { ap: [0, 0, 0], push: 0, q: 0 };
    for (let k = 0; k < PIANI.length; k++) {
      const y = (s.f - k) * P; if (y > P || y < -P) continue; const att = k === s.k; const st = att ? s : chiuso;
      piano(k, y, st, { ...luce, f: s.f }, tempo); if (y > 0) solaio(k, y);
      if (k === 0 && att && s.nasc > 0) palloni(s.nasc, s.push, y, tempo, luce);
      if (k === 4 && att && s.push > 0.6) liberi(s.sole ?? 0, y, tempo);
      if (k + 1 < PIANI.length && y > 0) { /* il solaio sopra appartiene al piano k+1 */ }
    }
    for (let k = 1; k < PIANI.length; k++) { const y = (s.f - k) * P + H; }
    const vic = PIANI[Math.round(clamp(s.f, 0, 4))].id; chiedi(vic); const dopo = PIANI[Math.min(4, Math.floor(s.f) + 1)].id; chiedi(dopo);
  }
  return { misura, disegna, porte: () => porte(0), get vista() { return vista; }, film, tutti: () => ['condominio', 'hotel', 'terrazza'].forEach((k) => chiedi(k)) };
}
