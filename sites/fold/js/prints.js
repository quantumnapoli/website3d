// FOLD — grafiche procedurali su canvas: fustella tecnica animabile, atlante di stampa delle confezioni,
// sezione del cartone ondulato, goffratura, piano del tavolo. Nessuna immagine esterna.
import * as THREE from 'three';
import { isMobile } from '../_shared/engine/core.js';

export const C = {
  paper: '#f3f0e8', ink: '#121212', fluo: '#ff5b14', blue: '#1e3dff', kraft: '#be9566', kraftDark: '#8f6b45', board: '#f6f4ee',
};
export const FONT = { display: '"Schibsted Grotesk", "Helvetica Neue", Arial, sans-serif', mono: '"IBM Plex Mono", ui-monospace, monospace' };

export const DESIGNS = {
  paper: { base: C.paper, ink: C.ink, accent: C.fluo },
  fluo: { base: C.fluo, ink: C.ink, accent: C.paper },
  blue: { base: C.blue, ink: C.paper, accent: C.fluo },
  ink: { base: '#161616', ink: C.paper, accent: C.fluo },
  kraft: { base: C.kraft, ink: C.ink, accent: C.blue },
};

/** Marchio FOLD: foglio quadrato con l'angolo piegato (disegnato in un riquadro s×s). */
export function drawMark(ctx, x, y, s, fill, flap) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(s * 0.62, 0); ctx.lineTo(s, s * 0.38); ctx.lineTo(s, s); ctx.lineTo(0, s); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = flap;
  ctx.beginPath();
  ctx.moveTo(s * 0.62, 0); ctx.lineTo(s * 0.62, s * 0.38); ctx.lineTo(s, s * 0.38); ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/* ---------------- fustella: R = inchiostro, B = linee di piega, G = tempo di disegno ---------------- */
export function dielineTexture(layout) {
  const { bounds: b } = layout;
  const W = b.x1 - b.x0, D = b.z1 - b.z0;
  const S = isMobile ? 1400 : 2400;
  const ppu = S / Math.max(W, D);
  const cw = Math.ceil(W * ppu), ch = Math.ceil(D * ppu);
  const cv = document.createElement('canvas');
  cv.width = cw; cv.height = ch;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = 'rgb(0,255,0)';
  ctx.fillRect(0, 0, cw, ch);
  const X = (x) => (x - b.x0) * ppu;
  const Z = (z) => (z - b.z0) * ppu; // z verso il basso dell'immagine (davanti alla scatola)
  ctx.lineCap = 'butt';

  // tratto con tempo crescente: tanti piccoli segmenti, ognuno con il suo verde
  function pen(points, t0, t1, { ch: channel = 'r', width = 3, dash = 0, gap = 0, intensity = 1 } = {}) {
    let len = 0;
    for (let i = 1; i < points.length; i++) len += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    let acc = 0;
    ctx.lineWidth = width;
    for (let i = 1; i < points.length; i++) {
      const [ax, ay] = points[i - 1], [bx, by] = points[i];
      const l = Math.hypot(bx - ax, by - ay);
      const n = Math.max(1, Math.ceil(l / 6));
      for (let k = 0; k < n; k++) {
        const s0 = k / n, s1 = (k + 1) / n;
        const d0 = acc + l * s0;
        if (dash) { const m = d0 % (dash + gap); if (m > dash) continue; }
        const t = t0 + (t1 - t0) * (d0 / len);
        const g = Math.round(t * 255);
        const v = Math.round(intensity * 255);
        ctx.strokeStyle = channel === 'r' ? `rgb(${v},${g},0)` : channel === 'b' ? `rgb(0,${g},${v})` : `rgb(0,255,0)`;
        ctx.beginPath();
        ctx.moveTo(X(ax + (bx - ax) * s0), Z(ay + (by - ay) * s0));
        ctx.lineTo(X(ax + (bx - ax) * s1), Z(ay + (by - ay) * s1));
        ctx.stroke();
      }
      acc += l;
    }
  }
  const wpx = Math.max(2, ppu * 0.012);
  const panels = layout.panels;
  // 1. linee di taglio: il contorno di ogni pannello, un pannello dopo l'altro
  panels.forEach((p, i) => {
    const r = p.rect;
    const t0 = 0.02 + (i / panels.length) * 0.5, t1 = t0 + 0.5 / panels.length + 0.02;
    pen([[r.x0, r.z0], [r.x1, r.z0], [r.x1, r.z1], [r.x0, r.z1], [r.x0, r.z0]], t0, t1, { width: wpx });
  });
  // 2. linee di piega: si cancella il taglio e si traccia il tratteggio arancione
  panels.filter((p) => p.hinge).forEach((p, i, arr) => {
    const h = p.hinge, r = p.rect;
    const seg = h.axis === 'x' ? [[r.x0, h.at], [r.x1, h.at]] : [[h.at, r.z0], [h.at, r.z1]];
    ctx.lineWidth = wpx * 2.2;
    ctx.strokeStyle = 'rgb(0,255,0)';
    ctx.beginPath(); ctx.moveTo(X(seg[0][0]), Z(seg[0][1])); ctx.lineTo(X(seg[1][0]), Z(seg[1][1])); ctx.stroke();
    const t0 = 0.5 + (i / arr.length) * 0.3;
    pen(seg, t0, t0 + 0.3 / arr.length + 0.03, { ch: 'b', width: wpx * 1.1, dash: ppu * 0.07, gap: ppu * 0.045 });
  });
  // 3. annotazioni: nomi dei pannelli, mirini, angoli di piega, aree di incollaggio tratteggiate
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  panels.forEach((p, i) => {
    const r = p.rect, cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
    const t = 0.8 + (i / panels.length) * 0.18;
    const g = Math.round(t * 255);
    const small = Math.min(r.x1 - r.x0, r.z1 - r.z0) < 0.5;
    if (p.label && !small) {
      ctx.fillStyle = `rgb(200,${g},0)`;
      ctx.font = `500 ${Math.round(ppu * 0.085)}px ${FONT.mono}`;
      if ('letterSpacing' in ctx) ctx.letterSpacing = `${Math.round(ppu * 0.012)}px`;
      ctx.fillText(p.label, X(cx), Z(cz) + ppu * 0.16);
      if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
      // mirino centrale
      const k = ppu * 0.07;
      ctx.strokeStyle = `rgb(200,${g},0)`; ctx.lineWidth = Math.max(1.5, wpx * 0.6);
      ctx.beginPath();
      ctx.moveTo(X(cx) - k, Z(cz) - ppu * 0.04); ctx.lineTo(X(cx) + k, Z(cz) - ppu * 0.04);
      ctx.moveTo(X(cx), Z(cz) - ppu * 0.04 - k); ctx.lineTo(X(cx), Z(cz) - ppu * 0.04 + k);
      ctx.stroke();
      ctx.beginPath(); ctx.arc(X(cx), Z(cz) - ppu * 0.04, k * 0.55, 0, Math.PI * 2); ctx.stroke();
    }
    if (p.glue) {
      // area di incollaggio: tratteggio a 45°
      ctx.save();
      ctx.beginPath(); ctx.rect(X(r.x0) + 4, Z(r.z0) + 4, (r.x1 - r.x0) * ppu - 8, (r.z1 - r.z0) * ppu - 8); ctx.clip();
      ctx.strokeStyle = `rgb(110,${g},0)`; ctx.lineWidth = Math.max(1, wpx * 0.45);
      const step = ppu * 0.05;
      for (let s = -((r.z1 - r.z0) * ppu); s < (r.x1 - r.x0) * ppu; s += step) {
        ctx.beginPath(); ctx.moveTo(X(r.x0) + s, Z(r.z1)); ctx.lineTo(X(r.x0) + s + (r.z1 - r.z0) * ppu, Z(r.z0)); ctx.stroke();
      }
      ctx.restore();
    }
    if (p.hinge && !small) {
      // indicatore dell'angolo di piega accanto alla cerniera
      const h = p.hinge;
      const ix = h.axis === 'x' ? cx + (r.x1 - r.x0) * 0.32 : h.at + (h.at < cx ? 0.14 : -0.14);
      const iz = h.axis === 'x' ? h.at + (h.at < cz ? 0.14 : -0.14) : cz + (r.z1 - r.z0) * 0.3;
      ctx.fillStyle = `rgb(0,${g},255)`;
      ctx.font = `500 ${Math.round(ppu * 0.06)}px ${FONT.mono}`;
      ctx.fillText('90°', X(ix), Z(iz));
    }
  });
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 8;
  return { texture: tex, canvas: cv };
}

/* ---------------- atlante di stampa: ogni ruolo ha il suo riquadro, orientato dritto ---------------- */
export function atlasLayout(L) {
  const { W, D, H, tf } = L;
  const pad = 0.08;
  const rows = [
    [['front', W, H], ['back', W, H]],
    [['left', D, H], ['right', D, H], ['flap', 0.5, H]],
    [['tuck', W, tf], ['flap2', 0.5, tf]],
    [['lid', W, D], ['base', W, D]],
  ];
  const totW = Math.max(...rows.map((r) => r.reduce((s, c) => s + c[1] + pad, pad)));
  const totH = rows.reduce((s, r) => s + Math.max(...r.map((c) => c[2])) + pad, pad);
  const S = isMobile ? 1024 : 2048;
  const ppu = S / Math.max(totW, totH);
  const slots = {};
  let y = pad;
  rows.forEach((r) => {
    let x = pad;
    const rh = Math.max(...r.map((c) => c[2]));
    r.forEach(([id, w, h]) => {
      slots[id] = { px: x * ppu, py: y * ppu, pw: w * ppu, ph: h * ppu, w, h };
      x += w + pad;
    });
    y += rh + pad;
  });
  Object.values(slots).forEach((s) => {
    s.u0 = s.px / S; s.uw = s.pw / S;
    s.v0 = 1 - (s.py + s.ph) / S; s.vh = s.ph / S;
  });
  return { S, ppu, slots };
}

export function printAtlas(L, atlas, design, canvas = null) {
  const { S, ppu, slots } = atlas;
  const cv = canvas || document.createElement('canvas');
  cv.width = cv.height = S;
  const ctx = cv.getContext('2d');
  const col = DESIGNS[design.color] || DESIGNS.paper;
  ctx.fillStyle = col.base;
  ctx.fillRect(0, 0, S, S);
  const { W, D, H } = L;
  // fascia continua attorno alle pareti: fronte → destra → retro → sinistra
  const band = { front: 0, right: W, back: W + D, left: 2 * W + D };

  function pattern(slot, offset, kind) {
    ctx.save();
    ctx.beginPath(); ctx.rect(slot.px, slot.py, slot.pw, slot.ph); ctx.clip();
    ctx.translate(slot.px - offset * ppu, slot.py);
    const w = (slot.w + offset) * ppu, h = slot.ph;
    ctx.fillStyle = col.ink; ctx.strokeStyle = col.ink;
    if (kind === 'stripes') {
      const step = 0.16 * ppu;
      ctx.lineWidth = step * 0.42;
      for (let s = -h; s < w + h; s += step) { ctx.beginPath(); ctx.moveTo(s, h); ctx.lineTo(s + h, 0); ctx.stroke(); }
    } else if (kind === 'grid') {
      const step = 0.1 * ppu;
      ctx.lineWidth = Math.max(1.5, ppu * 0.006);
      for (let x = 0; x < w; x += step) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 0; y < h; y += step) { ctx.beginPath(); ctx.moveTo(offset * ppu, y); ctx.lineTo(w, y); ctx.stroke(); }
    } else if (kind === 'dots') {
      const step = 0.09 * ppu;
      for (let y = step / 2, r = 0; y < h; y += step, r++) {
        for (let x = (r % 2) * step / 2; x < w; x += step) { ctx.beginPath(); ctx.arc(x, y, step * 0.22, 0, Math.PI * 2); ctx.fill(); }
      }
    }
    ctx.restore();
  }

  const walls = ['front', 'right', 'back', 'left'];
  walls.forEach((id) => pattern(slots[id], band[id], design.pattern));
  ['lid', 'base', 'tuck'].forEach((id) => pattern(slots[id], 0, design.pattern));

  const panelFill = (slot) => {
    // il pattern resta in una fascia, così la grafica ha sempre un campo pulito su cui leggersi
    ctx.fillStyle = col.base;
    ctx.fillRect(slot.px, slot.py, slot.pw, slot.ph * 0.66);
  };

  if (design.pattern !== 'solid') { panelFill(slots.front); panelFill(slots.back); panelFill(slots.left); panelFill(slots.right); }

  // fascia d'accento orizzontale continua alla base delle pareti
  walls.forEach((id) => {
    const s = slots[id];
    ctx.fillStyle = col.accent;
    ctx.fillRect(s.px, s.py + s.ph * 0.66, s.pw, s.ph * 0.045);
  });

  ctx.textBaseline = 'alphabetic';
  const fr = slots.front, bk = slots.back, lid = slots.lid, lf = slots.left, rt = slots.right;
  const m = 0.09 * ppu;
  if (design.graphic === 'wordmark') {
    ctx.fillStyle = col.ink;
    ctx.font = `800 ${fr.ph * 0.56}px ${FONT.display}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${-fr.ph * 0.02}px`;
    ctx.textAlign = 'left';
    ctx.fillText('FOLD', fr.px + m * 0.8, fr.py + fr.ph * 0.6);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    // retro: blocco tipografico svizzero
    ctx.font = `600 ${bk.ph * 0.1}px ${FONT.display}`;
    ctx.fillText('From flat', bk.px + m, bk.py + bk.ph * 0.22);
    ctx.fillText('to extraordinary.', bk.px + m, bk.py + bk.ph * 0.33);
    ctx.fillRect(bk.px + m, bk.py + bk.ph * 0.42, bk.pw - m * 2, Math.max(2, ppu * 0.006));
    ctx.font = `500 ${bk.ph * 0.055}px ${FONT.mono}`;
    ctx.fillText('FOLD / PACKAGING SYSTEM', bk.px + m, bk.py + bk.ph * 0.52);
    drawMark(ctx, bk.px + bk.pw - m - bk.ph * 0.18, bk.py + m * 0.8, bk.ph * 0.18, col.ink, col.accent);
    // fianchi: numero di serie del progetto e marchio
    [lf, rt].forEach((s, i) => {
      drawMark(ctx, s.px + m, s.py + m, s.ph * 0.22, col.ink, col.accent);
      ctx.font = `500 ${s.ph * 0.06}px ${FONT.mono}`;
      ctx.fillText(i ? 'OPEN THIS SIDE ↑' : 'FOLD — 01', s.px + m, s.py + s.ph * 0.5);
    });
    // coperchio
    drawMark(ctx, lid.px + m, lid.py + m, lid.ph * 0.2, col.ink, col.accent);
    ctx.font = `800 ${lid.ph * 0.2}px ${FONT.display}`;
    ctx.fillText('FOLD', lid.px + m, lid.py + lid.ph * 0.88);
    ctx.font = `500 ${lid.ph * 0.045}px ${FONT.mono}`;
    ctx.textAlign = 'right';
    ctx.fillText('THINK OUTSIDE THE BOX', lid.px + lid.pw - m, lid.py + lid.ph * 0.88);
    ctx.textAlign = 'left';
  } else if (design.graphic === 'mark') {
    [fr, bk].forEach((s) => drawMark(ctx, s.px + s.pw / 2 - s.ph * 0.26, s.py + s.ph * 0.07, s.ph * 0.52, col.ink, col.accent));
    [lf, rt].forEach((s) => drawMark(ctx, s.px + s.pw / 2 - s.ph * 0.2, s.py + s.ph * 0.13, s.ph * 0.4, col.ink, col.accent));
    drawMark(ctx, lid.px + lid.pw / 2 - lid.ph * 0.3, lid.py + lid.ph * 0.2, lid.ph * 0.6, col.ink, col.accent);
  } else {
    ctx.fillStyle = col.ink;
    ctx.font = `500 ${fr.ph * 0.06}px ${FONT.mono}`;
    ctx.fillText('FOLD', fr.px + m, fr.py + m * 1.4);
    ctx.fillText('FOLD', lid.px + m, lid.py + m * 1.4);
  }
  return cv;
}

/* ---------------- sezione del cartone: copertine e onda ---------------- */
let _flute;
export function fluteTexture() {
  if (_flute) return _flute;
  const cv = document.createElement('canvas');
  cv.width = 128; cv.height = 64;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#a9835a'; ctx.fillRect(0, 0, 128, 64);
  ctx.fillStyle = '#efe9dd'; ctx.fillRect(0, 0, 128, 9);
  ctx.fillStyle = '#c49c70'; ctx.fillRect(0, 55, 128, 9);
  ctx.strokeStyle = '#d6b48a'; ctx.lineWidth = 5;
  ctx.beginPath();
  for (let x = 0; x <= 128; x += 2) { const y = 32 + Math.sin((x / 128) * Math.PI * 4) * 19; if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
  ctx.stroke();
  ctx.fillStyle = 'rgba(60,40,20,.35)';
  for (let x = 0; x < 128; x += 32) { ctx.beginPath(); ctx.ellipse(x + 16, 22, 7, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.ellipse(x, 42, 7, 8, 0, 0, Math.PI * 2); ctx.fill(); }
  _flute = new THREE.CanvasTexture(cv);
  _flute.colorSpace = THREE.SRGBColorSpace;
  _flute.wrapS = THREE.RepeatWrapping; _flute.wrapT = THREE.ClampToEdgeWrapping;
  return _flute;
}

/** Rilievo per la carta goffrata: griglia di marchi FOLD in bassorilievo. */
export function embossBump() {
  const s = isMobile ? 512 : 1024;
  const cv = document.createElement('canvas');
  cv.width = cv.height = s;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#7a7a7a'; ctx.fillRect(0, 0, s, s);
  ctx.filter = 'blur(3px)';
  const n = 5, cell = s / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const off = (y % 2) * cell / 2;
    drawMark(ctx, ((x * cell + off) % s) + cell * 0.25, y * cell + cell * 0.25, cell * 0.5, '#e8e8e8', '#5a5a5a');
  }
  ctx.filter = 'none';
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Piano del tavolo: carta con griglia millimetrata leggerissima (Swiss, tecnica). */
export function tableTexture() {
  const s = isMobile ? 512 : 1024;
  const cv = document.createElement('canvas');
  cv.width = cv.height = s;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = C.paper; ctx.fillRect(0, 0, s, s);
  // grana
  const img = ctx.getImageData(0, 0, s, s);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 7;
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
  ctx.strokeStyle = 'rgba(30,61,255,0.07)'; ctx.lineWidth = 1;
  const step = s / 10;
  for (let i = 0; i <= 10; i++) {
    ctx.beginPath(); ctx.moveTo(i * step + 0.5, 0); ctx.lineTo(i * step + 0.5, s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i * step + 0.5); ctx.lineTo(s, i * step + 0.5); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(30,61,255,0.14)'; ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, s - 2, s - 2);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** Segni di registro (crocini) attorno a un'area del tavolo, su canvas trasparente. */
export function cropMarks(w, h, { color = C.ink } = {}) {
  const ppu = 120;
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(w * ppu); cv.height = Math.ceil(h * ppu);
  const ctx = cv.getContext('2d');
  ctx.strokeStyle = color; ctx.lineWidth = 2.5;
  const k = 0.35 * ppu, g = 0.12 * ppu;
  const corners = [[0, 0, 1, 1], [cv.width, 0, -1, 1], [0, cv.height, 1, -1], [cv.width, cv.height, -1, -1]];
  corners.forEach(([x, y, sx, sy]) => {
    ctx.beginPath();
    ctx.moveTo(x + sx * g, y + sy * (g + k * 0.0)); ctx.lineTo(x + sx * (g + k), y + sy * g);
    ctx.moveTo(x + sx * g, y + sy * g); ctx.lineTo(x + sx * g, y + sy * (g + k));
    ctx.stroke();
  });
  // registro centrale sui lati
  [[cv.width / 2, g * 0.6], [cv.width / 2, cv.height - g * 0.6], [g * 0.6, cv.height / 2], [cv.width - g * 0.6, cv.height / 2]].forEach(([x, y]) => {
    ctx.beginPath(); ctx.arc(x, y, g * 0.35, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - g * 0.6, y); ctx.lineTo(x + g * 0.6, y); ctx.moveTo(x, y - g * 0.6); ctx.lineTo(x, y + g * 0.6); ctx.stroke();
  });
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
