// Il tagliere: la fotografia della verdura viene divisa lungo la linea tracciata dal visitatore.
// Ogni pezzo è un poligono ritagliato dalla stessa foto; sulla faccia tagliata si appoggia la foto vera della sezione.
const VERDURE = {
  cetriolo: { src: 'media/cetriolo.webp', sez: 'media/f-cetriolo.webp', pelle: '#2c5a1c', lato: .74, fette: 26, nome: 'cetriolo' },
  carota: { src: 'media/carota.webp', sez: 'media/f-carota.webp', pelle: '#d9600f', lato: .72, fette: 26, nome: 'carota' },
  peperone: { src: 'media/peperone.webp', sez: 'media/f-peperone.webp', pelle: '#a80f1c', lato: .42, fette: 34, nome: 'peperone' },
  cipolla: { src: 'media/cipolla.webp', sez: 'media/f-cipolla.webp', pelle: '#6b1030', lato: .33, fette: 30, nome: 'cipolla' },
};
const carica = s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; });
const taglio = (poly, p, n, segno) => { // semipiano (x-p)·n * segno >= 0
  const out = [], d = q => ((q[0] - p[0]) * n[0] + (q[1] - p[1]) * n[1]) * segno;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], da = d(a), db = d(b);
    if (da >= 0) out.push(a);
    if (da * db < 0) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
};
const dentro = (poly, x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };

export function creaTagliere(cv, { fermo = false, conta = () => {} } = {}) {
  const g = cv.getContext('2d'); let W = 0, H = 0, dpr = 1, ritto = false;
  const foto = {}, alfa = {}; let V = null, chi = 'cetriolo', pezzi = [], fette = [], tagli = 0, attivo = false, acceso = false, ult = 0, base = 0, w = 0, h = 0, C = [0, 0], entra = 1, coda = null;
  let col = null; const lama = { x: 0, y: 0, tx: 0, ty: 0, r: -Math.PI / 2, tr: -Math.PI / 2, f: 1, a: 0, ta: 0 };
  let tratto = null, tasti = { u: 0, inc: 0, on: false }, anim = null;

  async function prendi(k) {
    if (foto[k]) return foto[k];
    const v = VERDURE[k], [a, b] = await Promise.all([carica(v.src), carica(v.sez)]);
    const c = document.createElement('canvas'); c.width = 240; c.height = Math.round(240 * a.height / a.width);
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(a, 0, 0, c.width, c.height);
    alfa[k] = { w: c.width, h: c.height, d: x.getImageData(0, 0, c.width, c.height).data };
    // ombra: stessa sagoma, un colore solo
    const o = document.createElement('canvas'); o.width = 300; o.height = Math.round(300 * a.height / a.width); const y = o.getContext('2d');
    y.filter = 'blur(3px)'; y.drawImage(a, 8, 6, 284, o.height - 12); y.filter = 'none'; y.globalCompositeOperation = 'source-in'; y.fillStyle = '#4d6b1a'; y.fillRect(0, 0, 300, o.height);
    return foto[k] = { v: a, s: b, o };
  }
  const pieno = (x, y) => { const A = alfa[chi]; const i = Math.floor((x / w + .5) * A.w), j = Math.floor((y / h + .5) * A.h); return i >= 0 && j >= 0 && i < A.w && j < A.h && A.d[(j * A.w + i) * 4 + 3] > 120; };
  function misura() {
    const r = cv.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr;
    ritto = W < H * 1.02; base = ritto ? Math.PI / 2 : 0;
  }
  function dimensiona() {
    const f = foto[chi].v, rap = f.height / f.width; let L = (ritto ? H * .56 : W) * VERDURE[chi].lato / (ritto ? .74 : 1);
    L = ritto ? Math.min(L, H * .6, W * .82 / rap) : Math.min(L, H * .52 / rap);
    w = L; h = L * rap; C = ritto ? [W * .5, H * .52] : [W * .5, H * .6];
  }
  async function metti(k, salta) {
    await prendi(k); if (k !== chi) fette.forEach(f => { if (!f.pezzo) { f.fermo = 0; f.terra = H * 2; f.vy = 0; } }); chi = k; V = VERDURE[k]; dimensiona();
    pezzi.forEach(p => via(p)); 
    const m = 46; pezzi = [{ poly: [[-w / 2 - m, -h / 2 - m], [w / 2 + m, -h / 2 - m], [w / 2 + m, h / 2 + m], [-w / 2 - m, h / 2 + m]], ox: 0, oy: 0, tx: 0, r: 0, tr: 0, facce: [] }];
    entra = salta || fermo ? 0 : 1; tasti.u = 0; accendi();
  }
  const centro = p => { let x = 0, y = 0; p.poly.forEach(q => { x += q[0]; y += q[1]; }); return [x / p.poly.length, y / p.poly.length]; };
  function via(p) { p.cade = { vx: (Math.random() - .5) * 120, vy: -60, vr: (Math.random() - .5) * 2, x: 0, y: 0 }; fette.push({ pezzo: p, chi, w, h, foto: foto[chi] }); }
  // dallo schermo allo spazio della verdura
  const inV = (x, y) => { const c = Math.cos(-base), s = Math.sin(-base), a = x - C[0], b = y - C[1]; return [a * c - b * s, a * s + b * c]; };
  const inS = (x, y) => { const c = Math.cos(base), s = Math.sin(base); return [C[0] + x * c - y * s, C[1] + x * s + y * c]; };
  const inP = (p, q) => { const c = centro(p), a = q[0] - p.ox - c[0], b = q[1] - p.oy - c[1], k = Math.cos(-p.r), s = Math.sin(-p.r); return [a * k - b * s + c[0], a * s + b * k + c[1]]; };
  function corda(p, a, u) { // estremi pieni della foto lungo la retta
    let t0 = null, t1 = null; const R = Math.hypot(w, h);
    for (let t = -R; t <= R; t += 1.5) { const x = a[0] + u[0] * t, y = a[1] + u[1] * t; if (dentro(p.poly, x, y) && pieno(x, y)) { if (t0 === null) t0 = t; t1 = t; } }
    return t0 === null || t1 - t0 < 14 ? null : [t0, t1];
  }
  function taglia(s0, s1, forza) { // coordinate schermo
    let fatto = 0; const nuovi = []; const A = inV(...s0), B = inV(...s1);
    for (const p of pezzi) {
      const a = inP(p, A), b = inP(p, B), L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 8) { nuovi.push(p); continue; }
      const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], c = corda(p, a, u);
      const cop = c ? (Math.min(L, c[1]) - Math.max(0, c[0])) / (c[1] - c[0]) : 0;
      if (!c || (!forza && cop < .55)) { nuovi.push(p); continue; }
      let n = [-u[1], u[0]]; if (n[0] < 0 || (Math.abs(n[0]) < .05 && n[1] < 0)) n = [-n[0], -n[1]];
      const m = [a[0] + u[0] * (c[0] + c[1]) / 2, a[1] + u[1] * (c[0] + c[1]) / 2], lun = c[1] - c[0], sp = Math.max(6, lun * .07);
      const m2 = [m[0] + n[0] * sp, m[1] + n[1] * sp];
      const P1 = taglio(p.poly, m, n, -1), P2 = taglio(p.poly, m2, n, 1); if (P1.length < 3 || P2.length < 3) { nuovi.push(p); continue; }
      const ang = Math.atan2(u[1], u[0]), apri = lun * .15 * (h > w * .5 ? .8 : 1);
      const F = { x: m[0], y: m[1], a: ang, l: lun }, F2 = { x: m2[0], y: m2[1], a: ang, l: lun };
      // una faccia già tagliata, se il nuovo taglio la attraversa, si accorcia con il suo pezzo
      const lato = q => p.facce.map(f => {
        const v = [Math.cos(f.a), Math.sin(f.a)], d = t => ((f.x + v[0] * t - m[0]) * n[0] + (f.y + v[1] * t - m[1]) * n[1]) * q; let a = -f.l / 2, b = f.l / 2; const da = d(a), db = d(b);
        if (da <= 0 && db <= 0) return null; if (da * db < 0) { const t = a + (b - a) * da / (da - db); if (da > 0) b = t; else a = t; }
        return b - a < 12 ? null : { ...f, x: f.x + v[0] * (a + b) / 2, y: f.y + v[1] * (a + b) / 2, l: b - a };
      }).filter(Boolean);
      const sx = { poly: P1, ox: p.ox, oy: p.oy, tx: p.tx, ty: p.ty || 0, r: p.r, tr: p.tr - .012, facce: [...lato(-1), { ...F, n: [n[0], n[1]], o: 0 }] };
      const dx = { poly: P2, ox: p.ox, oy: p.oy, tx: p.tx, ty: p.ty || 0, r: p.r, tr: p.tr + .012, facce: [...lato(1), { ...F2, n: [-n[0], -n[1]], o: 0 }] };
      nuovi.push(sx, dx); fatto++;
      // tutto quello che sta da una parte del taglio si allontana
      const mg = [m[0] + p.ox, m[1] + p.oy];
      for (const q of [...pezzi, ...nuovi]) { if (q === p || q.spinto) continue; q.spinto = 1; const cq = centro(q), d = (cq[0] + q.ox - mg[0]) * n[0] + (cq[1] + q.oy - mg[1]) * n[1], e = q === sx ? -1 : q === dx ? 1 : Math.sign(d); q.tx += n[0] * apri * e; q.ty = (q.ty || 0) + n[1] * apri * e; }
      [...pezzi, ...nuovi].forEach(q => delete q.spinto);
      // la fetta che si stacca
      const S = inS(m[0] + n[0] * sp / 2 + p.ox, m[1] + n[1] * sp / 2 + p.oy);
      fette.push({ x: S[0], y: S[1], d: lun, a: ang + base, apre: .1, vx: (Math.random() - .5) * 170, vy: -170 - Math.random() * 90, vr: (Math.random() - .5) * 2.4, s: foto[chi].s, pelle: V.pelle, terra: suolo(lun) });
    }
    pezzi = nuovi;
    if (fatto) { tagli += fatto; conta(tagli, V.nome); }
    // chi finisce fuori dal bordo o è troppo corto cade
    pezzi = pezzi.filter(p => { const c = centro(p), s = inS(c[0] + p.tx, c[1] + (p.ty || 0)); const xs = p.poly.map(q => q[0]), corto = Math.max(...xs) - Math.min(...xs) < h * .16; const fuori = ritto ? (s[1] < H * .2 || s[1] > H * .84) : (s[0] < W * .06 || s[0] > W * .94); if ((corto || fuori) && pezzi.length > 1) { via(p); return false; } return true; });
    if (pezzi.length > 8 || (pezzi.length === 1 && tagli > 6)) setTimeout(() => { if (pezzi.length > 8 || pezzi.length === 1) metti(chi); }, 900);
    while (fette.length > V.fette) fette.shift();
    accendi(); return fatto;
  }
  const suolo = d => ritto ? H * .80 - Math.random() * H * .1 : H - d * .28 - 14 - Math.random() * H * .07;

  function disegnaPezzo(p, F, ww, hh, cade) {
    const c = centro(p); g.save();
    if (cade) { g.translate(cade.x, cade.y); }
    g.translate(C[0], C[1]); g.rotate(base); g.translate(p.ox + c[0], p.oy + c[1]); g.rotate(p.r + (cade ? cade.r || 0 : 0)); g.translate(-c[0], -c[1]);
    g.save(); g.beginPath(); p.poly.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0], q[1])); g.closePath();
    if (!cade) { g.save(); const k = ritto ? [12, -8] : [8, 14]; g.translate(k[0], k[1]); g.clip(); g.globalAlpha = .34; g.drawImage(F.o, -ww / 2 - ww * .028, -hh / 2 - hh * .05, ww * 1.056, hh * 1.1); g.restore(); g.beginPath(); p.poly.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0], q[1])); g.closePath(); }
    g.clip(); g.drawImage(F.v, -ww / 2, -hh / 2, ww, hh); g.restore();
    for (const f of p.facce) if (f.o > .012) { g.save(); g.translate(f.x, f.y); g.rotate(f.a); const l = f.l * 1.015; g.drawImage(F.s, -l / 2, -l * f.o / 2, l, l * f.o); g.restore(); }
    g.restore();
  }
  function passo(t) {
    if (!acceso) return; const dt = Math.min(.033, (t - ult) / 1000 || .016); ult = t; let moto = false;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    if (entra > .001) { entra *= Math.pow(.002, dt); moto = true; }
    // fette posate sotto, pezzi, fette in volo sopra
    const vola = [];
    for (const f of fette) {
      if (f.pezzo) { const c = f.pezzo.cade; c.vy += 1500 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.r = (c.r || 0) + c.vr * dt; if (c.y > H) f.via = 1; vola.push(f); moto = true; continue; }
      if (!f.fermo) {
        moto = true; f.vy += 1250 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.a += f.vr * dt; f.apre = Math.min(.96, f.apre + dt * 1.7);
        f.x = Math.max(f.d * .3, Math.min(W - f.d * .3, f.x));
        if (f.y > f.terra && f.vy > 0) { f.y = f.terra; if (f.vy > 260) { f.vy *= -.24; f.vx *= .55; f.vr *= .5; } else { f.fermo = 1; } }
        if (f.y > H + f.d) f.via = 1; vola.push(f);
      } else fetta(f);
    }
    fette = fette.filter(f => !f.via);
    if (foto[chi]) {
      g.save(); if (entra > .001) g.translate(ritto ? 0 : -entra * W * 1.1, ritto ? -entra * H : 0);
      for (const p of pezzi) {
        const k = 1 - Math.pow(.0009, dt), dx = p.tx - p.ox, dy = (p.ty || 0) - p.oy; p.ox += dx * k; p.oy += dy * k; p.r += (p.tr - p.r) * k; if (Math.abs(dx) + Math.abs(dy) > .3) moto = true;
        const c = centro(p), q = (c[0] + p.ox) / (ritto ? H : W) * 2; // posizione rispetto a chi guarda: si vede la faccia rivolta al centro
        for (const f of p.facce) { const nx = Math.abs(f.n[0]) > .35 ? f.n[0] : 0, vis = nx ? (nx > 0 ? -q : q) : (f.n[1] < 0 ? .4 : -.1); const o = vis <= -.04 ? 0 : Math.min(.3, .13 + Math.max(0, vis) * .34); if (Math.abs(o - f.o) > .002) moto = true; f.o += (o - f.o) * k; }
        disegnaPezzo(p, foto[chi], w, h);
      }
      g.restore();
    }
    for (const f of vola) f.pezzo ? disegnaPezzo(f.pezzo, f.foto, f.w, f.h, f.pezzo.cade) : fetta(f);
    if (anim) { anim.t += dt / anim.d; const e = Math.min(1, anim.t), q = e * e * (3 - 2 * e); lama.x = anim.a[0] + (anim.b[0] - anim.a[0]) * q; lama.y = anim.a[1] + (anim.b[1] - anim.a[1]) * q; lama.r = lama.tr = anim.r; lama.ta = 1; if (e > .62 && !anim.ok) { anim.ok = 1; taglia(anim.c0, anim.c1, true); } if (e >= 1) { anim = null; lama.tx = lama.x; lama.ty = lama.y; if (!tasti.on) lama.ta = 0; else posaTasti(); } moto = true; }
    else { const k = tratto ? 1 : 1 - Math.pow(.00001, dt); lama.x += (lama.tx - lama.x) * k; lama.y += (lama.ty - lama.y) * k; let d = lama.tr - lama.r; d = Math.atan2(Math.sin(d), Math.cos(d)); lama.r += d * (1 - Math.pow(.0005, dt)); if (Math.abs(d) > .01 || Math.abs(lama.tx - lama.x) > .3) moto = true; }
    lama.a += (lama.ta - lama.a) * (1 - Math.pow(.0005, dt)); if (Math.abs(lama.ta - lama.a) > .02) moto = true;
    if (tratto && tratto.p.length > 1) { g.strokeStyle = 'rgba(16,56,31,.55)'; g.lineWidth = 2.5; g.lineCap = 'round'; g.beginPath(); tratto.p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0], q[1])); g.stroke(); moto = true; }
    if (tasti.on && !anim) guida();
    if (col && lama.a > .02) {
      const L = ritto ? Math.min(W * .8, 420) : Math.min(W * .4, 600), lh = L * col.height / col.width; g.save(); g.globalAlpha = lama.a; g.translate(lama.x, lama.y); g.rotate(lama.r); if (Math.cos(lama.r) < -.02) g.scale(1, -1);
      g.shadowColor = 'rgba(40,60,10,.4)'; g.shadowBlur = 16 * dpr; g.shadowOffsetX = 9 * dpr; g.shadowOffsetY = 14 * dpr; g.drawImage(col, -L * .93, -lh * .5, L, lh); g.restore();
    }
    if (moto || tratto) requestAnimationFrame(passo); else acceso = false;
  }
  function fetta(f) {
    g.save(); g.globalAlpha = .3; g.fillStyle = '#4d6b1a'; const k = f.fermo ? 7 : 7 + Math.max(0, (f.terra - f.y) * .12); g.beginPath(); g.ellipse(f.x + k, f.y + k * 1.2, f.d * .5 * Math.max(.3, f.apre), f.d * .5, f.a + Math.PI / 2, 0, 7); g.fill(); g.restore();
    g.save(); g.translate(f.x, f.y); g.rotate(f.a); const sp = f.d * .06 * (1.25 - f.apre); g.fillStyle = f.pelle; g.beginPath(); g.ellipse(0, sp + 1.5, f.d * .49, f.d * .49 * f.apre, 0, 0, 7); g.fill();
    g.drawImage(f.s, -f.d / 2, -f.d * f.apre / 2, f.d, f.d * f.apre); g.restore();
  }
  function accendi() { if (!acceso) { acceso = true; ult = performance.now(); requestAnimationFrame(passo); } }

  // tastiera: la lama sta perpendicolare alla verdura, le frecce la spostano
  const estremi = (u, inc) => { const x = u * w * .5, y = (ritto ? -1 : 1) * h * .95, i = Math.tan(inc) * y; return [inS(x - i, -y), inS(x + i, y)]; };
  function guida() { const [a, b] = estremi(tasti.u, tasti.inc); g.save(); g.setLineDash([9, 9]); g.strokeStyle = '#10381f'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); g.restore(); }
  function posaTasti() { const [a, b] = estremi(tasti.u, tasti.inc); lama.tx = a[0]; lama.ty = a[1]; lama.tr = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI; lama.ta = 1; accendi(); }
  function colpo(u, inc = 0) {
    if (anim) return; const [a, b] = estremi(u, inc), k = [(b[0] - a[0]) * .5, (b[1] - a[1]) * .5];
    if (fermo) { taglia(a, b, true); return; }
    anim = { t: 0, d: .5, a: [a[0] - k[0], a[1] - k[1]], b: [b[0] + k[0], b[1] + k[1]], c0: a, c1: b, r: Math.atan2(k[1], k[0]) + Math.PI }; lama.x = anim.a[0]; lama.y = anim.a[1]; accendi();
  }
  cv.addEventListener('keydown', e => {
    const k = e.key; if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Enter'].includes(k)) return; e.preventDefault(); tasti.on = true;
    if (k === ' ' || k === 'Enter') return colpo(tasti.u, tasti.inc);
    const lungo = ritto ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight'], i = lungo.indexOf(k);
    if (i >= 0) tasti.u = Math.max(-.92, Math.min(.92, tasti.u + (i ? .05 : -.05))); else tasti.inc = Math.max(-.7, Math.min(.7, tasti.inc + (k === 'ArrowUp' || k === 'ArrowRight' ? .08 : -.08)));
    posaTasti();
  });
  cv.addEventListener('focus', () => { if (cv.matches(':focus-visible')) { tasti.on = true; posaTasti(); } });
  cv.addEventListener('blur', () => { tasti.on = false; lama.ta = 0; accendi(); });
  const qui = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', e => { if (!attivo || e.button > 0) return; const p = qui(e); tasti.on = false; tratto = { p: [p], id: e.pointerId }; lama.tx = p[0]; lama.ty = p[1]; if (e.pointerType !== 'mouse') { lama.x = p[0]; lama.y = p[1]; lama.r = lama.tr = Math.PI; } lama.ta = 1; try { cv.setPointerCapture(e.pointerId); } catch {} accendi(); });
  cv.addEventListener('pointermove', e => {
    if (!attivo) return; const p = qui(e);
    if (e.pointerType === 'mouse' || tratto) { lama.tx = p[0]; lama.ty = p[1]; lama.ta = 1; }
    if (tratto) {
      const P = tratto.p, z = P[Math.max(0, P.length - 6)], dx = p[0] - z[0], dy = p[1] - z[1]; if (Math.hypot(dx, dy) > 14) lama.tr = Math.atan2(dy, dx) + Math.PI; P.push(p);
      if (prova()) tratto = { p: [p], id: e.pointerId };
    }
    accendi();
  });
  // appena la lama esce dall'altra parte della verdura, il taglio avviene lì dove è passata
  const tocca = q => { const v = inV(...q); return pezzi.some(p => { const c = inP(p, v); return dentro(p.poly, c[0], c[1]) && pieno(c[0], c[1]); }); };
  function prova(fine) {
    const P = tratto.p; let i0 = -1, i1 = -1; const passi = [];
    for (let i = 1; i < P.length; i++) { const n = Math.max(1, Math.ceil(Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) / 6)); for (let j = 0; j < n; j++) passi.push([P[i - 1][0] + (P[i][0] - P[i - 1][0]) * j / n, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * j / n]); }
    passi.push(P[P.length - 1]);
    passi.forEach((q, i) => { if (tocca(q)) { if (i0 < 0) i0 = i; i1 = i; } });
    if (i0 < 0 || i1 - i0 < 3) return false; if (!fine && i1 > passi.length - 2) return false;
    return taglia(passi[Math.max(0, i0 - 1)], passi[Math.min(passi.length - 1, i1 + 1)], false) > 0;
  }
  const su = () => { if (tratto) { prova(true); tratto = null; } accendi(); };
  cv.addEventListener('pointerup', e => { su(); if (e.pointerType !== 'mouse') lama.ta = 0; });
  cv.addEventListener('pointercancel', () => { tratto = null; lama.ta = 0; accendi(); });
  cv.addEventListener('pointerleave', () => { if (!tratto) { lama.ta = 0; accendi(); } });

  misura(); carica('media/cuoco.webp').then(i => { col = i; accendi(); });
  addEventListener('resize', () => { const vw = W, vh = H; misura(); if (foto[chi] && (Math.abs(vw - W) > 2 || Math.abs(vh - H) > 90)) { fette = []; pezzi = []; metti(chi, true); } accendi(); });
  return {
    metti, colpo, set attivo(v) { attivo = v; }, get attivo() { return attivo; },
    fettina() { // la barra più lunga, in un punto a caso
      let m = null; pezzi.forEach(p => { const x = p.poly.map(q => q[0]), a = Math.min(...x), b = Math.max(...x); if (!m || b - a > m.b - m.a) m = { a, b, o: p.ox }; }); if (!m) return;
      const x = m.a + (m.b - m.a) * (.3 + Math.random() * .4) + m.o; colpo(x / (w * .5), (Math.random() - .5) * .3);
    }, stato: () => ({ pezzi: pezzi.length, fette: fette.length, tagli, w, h, C, ritto }),
  };
}
