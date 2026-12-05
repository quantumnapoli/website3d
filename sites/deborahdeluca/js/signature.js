// Pressure Signature — il visitatore preme e traccia per pochi secondi; il sistema registra intensità, durata e percorso
// e ne ricava un campo di pressione, disegnato come una carta topografica (isolinee con marching squares).
// Il poster si salva in PNG e si condivide (Web Share API con file, altrimenti download). Nessuna registrazione.

const MAX_MS = 6000;
const BONE = '#e8e6e0', RED = '#ff3028', CARBON = '#080808', STEEL = '#777777';

/** @typedef {{x:number,y:number,t:number,p:number,v:number}} Sample */

function fieldGrid(samples, gx, gy, aspect) {
  const g = new Float32Array(gx * gy);
  if (!samples.length) return g;
  // al massimo ~180 nuclei: si campiona il percorso in modo uniforme
  const stride = Math.max(1, Math.floor(samples.length / 180));
  const ks = [];
  for (let i = 0; i < samples.length; i += stride) {
    const s = samples[i];
    const sig = 0.035 + s.p * 0.085 + Math.min(s.v, 2) * 0.01;
    ks.push([s.x, s.y * aspect, 1 / (sig * sig), 0.35 + s.p * 1.1]);
  }
  for (let j = 0; j < gy; j++) {
    const y = (j / (gy - 1)) * aspect;
    for (let i = 0; i < gx; i++) {
      const x = i / (gx - 1);
      let f = 0;
      for (let k = 0; k < ks.length; k++) {
        const dx = x - ks[k][0], dy = y - ks[k][1];
        const d2 = (dx * dx + dy * dy) * ks[k][2];
        if (d2 < 9) f += ks[k][3] * Math.exp(-d2);
      }
      g[j * gx + i] = f;
    }
  }
  return g;
}

/** Isolinee con marching squares e interpolazione lineare. */
function contours(ctx, g, gx, gy, w, h, levels, styleFor) {
  const cw = w / (gx - 1), ch = h / (gy - 1);
  levels.forEach((lv, li) => {
    ctx.beginPath();
    for (let j = 0; j < gy - 1; j++) {
      for (let i = 0; i < gx - 1; i++) {
        const a = g[j * gx + i], b = g[j * gx + i + 1], c = g[(j + 1) * gx + i + 1], d = g[(j + 1) * gx + i];
        const idx = (a > lv ? 8 : 0) | (b > lv ? 4 : 0) | (c > lv ? 2 : 0) | (d > lv ? 1 : 0);
        if (idx === 0 || idx === 15) continue;
        const x0 = i * cw, y0 = j * ch;
        const top = [x0 + cw * ((lv - a) / (b - a)), y0];
        const right = [x0 + cw, y0 + ch * ((lv - b) / (c - b))];
        const bottom = [x0 + cw * ((lv - d) / (c - d)), y0 + ch];
        const left = [x0, y0 + ch * ((lv - a) / (d - a))];
        const seg = (p, q) => { ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); };
        switch (idx) {
          case 1: case 14: seg(left, bottom); break;
          case 2: case 13: seg(bottom, right); break;
          case 3: case 12: seg(left, right); break;
          case 4: case 11: seg(top, right); break;
          case 5: seg(left, top); seg(bottom, right); break;
          case 6: case 9: seg(top, bottom); break;
          case 7: case 8: seg(left, top); break;
          case 10: seg(top, right); seg(left, bottom); break;
        }
      }
    }
    styleFor(ctx, li, levels.length);
    ctx.stroke();
  });
}

function stats(samples) {
  if (!samples.length) return { dur: 0, peak: 0, len: 0, mean: 0, code: '000000' };
  let len = 0, peak = 0, sum = 0;
  for (let i = 1; i < samples.length; i++) len += Math.hypot(samples[i].x - samples[i - 1].x, samples[i].y - samples[i - 1].y);
  samples.forEach((s) => { peak = Math.max(peak, s.p); sum += s.p; });
  const dur = (samples[samples.length - 1].t - samples[0].t) / 1000;
  // codice univoco: hash FNV dei campioni
  let hsh = 2166136261;
  samples.forEach((s) => { hsh ^= Math.round(s.x * 997 + s.y * 991 + s.p * 983 + s.t); hsh = Math.imul(hsh, 16777619); });
  const code = (hsh >>> 0).toString(16).toUpperCase().padStart(8, '0').slice(0, 6);
  return { dur, peak, len, mean: sum / samples.length, code };
}

/** Disegna il poster finale (1200×1500). */
export function renderPoster(samples, canvas) {
  const W = 1200, H = 1500;
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const st = stats(samples);
  ctx.fillStyle = CARBON; ctx.fillRect(0, 0, W, H);

  const M = 60, FW = W - M * 2, FH = 1080;
  ctx.save(); ctx.translate(M, M);
  ctx.beginPath(); ctx.rect(0, 0, FW, FH); ctx.clip();
  const gx = 150, gy = Math.round(150 * (FH / FW));
  const g = fieldGrid(samples, gx, gy, FH / FW);
  let max = 0; for (let i = 0; i < g.length; i++) max = Math.max(max, g[i]);
  const n = Math.round(16 + st.mean * 18);
  const levels = Array.from({ length: n }, (_, i) => (max * (i + 0.6)) / (n + 0.4));
  contours(ctx, g, gx, gy, FW, FH, levels, (c, li, tot) => {
    const top = li >= tot - 2;
    c.strokeStyle = top ? RED : BONE;
    c.globalAlpha = top ? 1 : 0.25 + (li / tot) * 0.65;
    c.lineWidth = top ? 2.4 : 1.1 + (li / tot) * 0.8;
  });
  ctx.globalAlpha = 1;
  // percorso grezzo: una traccia sottile, come il segno di una puntina
  ctx.strokeStyle = 'rgba(232,230,224,.18)'; ctx.lineWidth = 1; ctx.beginPath();
  samples.forEach((s, i) => { const x = s.x * FW, y = s.y * FH; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
  ctx.stroke();
  ctx.restore();

  // griglia svizzera e testi
  ctx.strokeStyle = 'rgba(232,230,224,.22)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(M, M + FH + 40); ctx.lineTo(W - M, M + FH + 40); ctx.stroke();
  ctx.fillStyle = BONE;
  ctx.font = '400 92px Anton, Impact, sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText('UNDER PRESSURE', M, M + FH + 66);
  ctx.font = '500 22px "JetBrains Mono", monospace';
  ctx.fillStyle = STEEL;
  ctx.fillText('PRESSURE SIGNATURE — DEBORAH DE LUCA', M, M + FH + 178);
  const now = new Date();
  const pad = (v) => String(v).padStart(2, '0');
  const rows = [
    ['N°', 'PS-' + st.code],
    ['DURATA', st.dur.toFixed(2) + ' S'],
    ['PICCO', Math.round(st.peak * 100) + ' %'],
    ['PERCORSO', st.len.toFixed(2)],
    ['DATA', `${pad(now.getDate())}.${pad(now.getMonth() + 1)}.${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}`],
  ];
  ctx.font = '500 20px "JetBrains Mono", monospace';
  rows.forEach(([k, v], i) => {
    const y = M + FH + 72 + i * 30;
    ctx.fillStyle = STEEL; ctx.textAlign = 'left'; ctx.fillText(k, W - M - 380, y);
    ctx.fillStyle = BONE; ctx.textAlign = 'right'; ctx.fillText(v, W - M, y);
  });
  ctx.textAlign = 'left';
  ctx.fillStyle = RED; ctx.fillRect(W - M - 14, M, 14, 14);
  ctx.fillStyle = STEEL; ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText('YOU DON’T SEE THE SOUND. YOU FEEL IT.', M, H - M - 18);
  return st;
}

/** Collega l'interazione alla sezione #signature. */
export function initSignature(root, { onPressure } = {}) {
  const stage = root.querySelector('.sig__stage');
  const live = root.querySelector('.sig__live');
  const poster = root.querySelector('.sig__poster');
  const bar = root.querySelector('.sig__timer i');
  const status = root.querySelector('.sig__status');
  const actions = root.querySelector('.sig__actions');
  const btnSave = root.querySelector('[data-sig="save"]');
  const btnShare = root.querySelector('[data-sig="share"]');
  const btnAgain = root.querySelector('[data-sig="again"]');
  const lctx = live.getContext('2d');

  /** @type {Sample[]} */
  let samples = [];
  let recording = false, done = false, t0 = 0, holdStart = 0, raf = 0;
  let cur = { x: 0.5, y: 0.5, down: false, pe: 0 };
  let kb = null;

  function size() {
    const r = stage.getBoundingClientRect();
    const d = Math.min(window.devicePixelRatio || 1, 2);
    live.width = Math.round(r.width * d); live.height = Math.round(r.height * d);
  }
  size();
  window.addEventListener('resize', size);

  function setStatus(t) { status.textContent = t; }

  function start() {
    samples = []; recording = true; done = false; t0 = performance.now(); holdStart = t0;
    root.classList.add('is-recording'); root.classList.remove('is-done');
    setStatus('Registrazione in corso: premi, trascina, insisti.');
    loop();
  }

  function finish() {
    if (!recording) return;
    recording = false; done = true;
    cancelAnimationFrame(raf);
    root.classList.remove('is-recording');
    if (samples.length < 6) { // gesto troppo breve: si ricomincia senza poster
      setStatus('Gesto troppo breve. Tieni premuto e muoviti per qualche secondo.');
      done = false; bar.style.transform = 'scaleX(0)';
      lctx.clearRect(0, 0, live.width, live.height);
      return;
    }
    const st = renderPoster(samples, poster);
    root.classList.add('is-done');
    actions.hidden = false;
    setStatus(`Firma PS-${st.code} · ${st.dur.toFixed(1)} s · picco ${Math.round(st.peak * 100)}%. Salvala o condividila.`);
    poster.setAttribute('aria-label', `Poster generativo Pressure Signature PS-${st.code}`);
    if (onPressure) onPressure(0);
  }

  function sample(now) {
    const last = samples[samples.length - 1];
    const v = last ? Math.hypot(cur.x - last.x, cur.y - last.y) / Math.max(1, now - last.t) * 1000 : 0;
    // intensità: pressione reale della penna se disponibile, altrimenti tempo di permanenza e lentezza del gesto
    const held = Math.min(1, (now - holdStart) / 2200);
    const slow = 1 - Math.min(1, v / 1.6);
    const p = cur.pe > 0 && cur.pe !== 0.5 ? cur.pe : Math.min(1, held * 0.55 + slow * 0.45);
    samples.push({ x: cur.x, y: cur.y, t: now, p: cur.down ? p : p * 0.25, v });
    if (onPressure) onPressure(cur.down ? p : 0);
  }

  function drawLive() {
    const w = live.width, h = live.height;
    lctx.clearRect(0, 0, w, h);
    const gx = 70, gy = Math.round(70 * (h / w));
    const g = fieldGrid(samples, gx, gy, h / w);
    let max = 0.001; for (let i = 0; i < g.length; i++) max = Math.max(max, g[i]);
    const levels = Array.from({ length: 12 }, (_, i) => (max * (i + 0.6)) / 12.4);
    contours(lctx, g, gx, gy, w, h, levels, (c, li, tot) => {
      c.strokeStyle = li >= tot - 1 ? RED : BONE;
      c.globalAlpha = 0.3 + (li / tot) * 0.7;
      c.lineWidth = (li >= tot - 1 ? 2 : 1) * (window.devicePixelRatio || 1);
    });
    lctx.globalAlpha = 1;
  }

  function loop() {
    const now = performance.now();
    if (kb) { cur.x = Math.min(1, Math.max(0, cur.x + kb.dx * 0.012)); cur.y = Math.min(1, Math.max(0, cur.y + kb.dy * 0.012)); }
    sample(now);
    drawLive();
    const k = (now - t0) / MAX_MS;
    bar.style.transform = `scaleX(${Math.min(1, k)})`;
    if (k >= 1) { finish(); return; }
    raf = requestAnimationFrame(loop);
  }

  function local(e) {
    const r = stage.getBoundingClientRect();
    cur.x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    cur.y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    cur.pe = e.pointerType === 'pen' ? e.pressure : 0;
  }

  stage.addEventListener('pointerdown', (e) => {
    if (done) return;
    stage.setPointerCapture(e.pointerId);
    local(e); cur.down = true; holdStart = performance.now();
    if (!recording) start();
  });
  stage.addEventListener('pointermove', (e) => { if (recording) { const ox = cur.x, oy = cur.y; local(e); if (Math.hypot(cur.x - ox, cur.y - oy) > 0.01) holdStart = performance.now() - 600; } });
  const up = () => { cur.down = false; };
  stage.addEventListener('pointerup', up);
  stage.addEventListener('pointercancel', up);

  // tastiera: Spazio = pressione, frecce = percorso
  stage.addEventListener('keydown', (e) => {
    if (done) return;
    const dirs = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
    if (e.code === 'Space' || e.key === 'Enter') {
      e.preventDefault();
      if (!cur.down) { cur.down = true; holdStart = performance.now(); }
      if (!recording) start();
    } else if (dirs[e.key]) {
      e.preventDefault();
      kb = { dx: dirs[e.key][0], dy: dirs[e.key][1] };
      if (!recording) start();
    }
  });
  stage.addEventListener('keyup', (e) => {
    if (e.code === 'Space' || e.key === 'Enter') cur.down = false;
    if (e.key.startsWith('Arrow')) kb = null;
  });

  function blob() { return new Promise((r) => poster.toBlob(r, 'image/png')); }
  btnSave.addEventListener('click', async () => {
    const b = await blob();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = `pressure-signature-${samples.length ? stats(samples).code : 'ddl'}.png`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  });
  btnShare.addEventListener('click', async () => {
    const b = await blob();
    const file = new File([b], 'pressure-signature.png', { type: 'image/png' });
    const data = { files: [file], title: 'Pressure Signature', text: 'La mia Pressure Signature — Deborah De Luca, Under Pressure.' };
    try {
      if (navigator.canShare && navigator.canShare(data)) await navigator.share(data);
      else { btnSave.click(); setStatus('Condivisione non disponibile su questo browser: il poster è stato salvato.'); }
    } catch (err) { /* condivisione annullata */ }
  });
  btnAgain.addEventListener('click', () => {
    done = false; samples = []; actions.hidden = true;
    root.classList.remove('is-done');
    bar.style.transform = 'scaleX(0)';
    lctx.clearRect(0, 0, live.width, live.height);
    setStatus('Pronto. Premi sulla superficie per iniziare.');
    stage.focus();
  });

  // fine anticipata: rilascio prolungato oltre 1,2 s
  let idle = 0;
  setInterval(() => {
    if (!recording) return;
    idle = cur.down || kb ? 0 : idle + 200;
    if (idle > 1200) finish();
  }, 200);
}
