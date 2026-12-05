// 2Buttons — i due mondi paralleli che si aprono cliccando un volto della hero.
// Massimo è la mente, il codice, tutto il resto: il suo mondo è il codice vero di questo sito che scorre e lampeggia,
// e il suo volto scritto con i caratteri del codice. Guglielmo è la strategia: schemi, percorsi, bersagli e parole
// del sito che si alternano velocissimi, e il suo volto scritto con segni da schema.
// Il mondo si apre come un portale dal punto del click (bordo vivo, non un cerchio perfetto) e si richiude allo stesso modo.
// Canvas 2D, nessuna libreria oltre GSAP. Niente lampi a tutto schermo: le "immagini" sono riquadri scuri con testo chiaro.

const MONO = 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace';
const CODE_FILES = ['main.js', 'world.js', 'sound.js', 'style.css', '_shared/engine/core.js'];
const STRAT_GLYPHS = '+·:-=/\\|<>^v○◇□×→';

const WORLDS = [
  { key: 'mind', k: '01', name: 'Massimo', line: 'The mind. The code. Everything else.' },
  { key: 'strategy', k: '02', name: 'Guglielmo', line: 'The strategy.' },
];

export function createWorlds({ gsap, sfx, images, getTheme, isMobile, reducedMotion, onOpen, onClose }) {
  const $ = (s, r = document) => r.querySelector(s);
  const root = $('.world'), cv = $('.world__cv'), ctx = cv.getContext('2d');
  const ui = $('.world__ui'), btnX = $('.js-world-x');
  let W = 0, H = 0, dpr = 1;
  let open = -1, raf = 0, last = 0, T = 0, lastFocus = null;
  const st = { r: 0, ox: 0, oy: 0, mx: 0.5, my: 0.5, pmx: 0.5, pmy: 0.5 };

  /* ---------- sorgenti: il codice del sito e le parole della strategia ---------- */
  let code = null; // { lines: [{ f, n, s }], chars }
  async function loadCode() {
    if (code) return code;
    const lines = [];
    const texts = await Promise.all(CODE_FILES.map((f) => fetch(f).then((r) => (r.ok ? r.text() : '')).catch(() => '')));
    texts.forEach((txt, fi) => txt.split('\n').forEach((s, n) => {
      const t = s.replace(/\t/g, '  ').replace(/\s+$/, '');
      if (t.trim().length > 6) lines.push({ f: CODE_FILES[fi].split('/').pop(), n: n + 1, s: t.slice(0, 110) });
    }));
    if (!lines.length) lines.push({ f: 'main.js', n: 1, s: 'const world = open();' });
    code = { lines, chars: lines.map((l) => l.s.replace(/\s+/g, '')).join('') };
    return code;
  }
  let words = null;
  function loadWords() {
    if (words) return words;
    const set = new Set();
    document.querySelectorAll('main h2, main h3, main p, main li').forEach((el) => {
      const t = el.textContent.replace(/\s+/g, ' ').trim().replace(/^\d+\s*/, '');
      if (t.length >= 4 && t.length <= 64 && !/[@{}]/.test(t)) set.add(t);
    });
    words = [...set];
    if (!words.length) words = ['Attract', 'Engage', 'Remember', 'Act'];
    return words;
  }
  const verbs = () => {
    const w = loadWords();
    const v = ['Attract', 'Engage', 'Remember', 'Act'].filter((x) => w.some((t) => t.includes(x)));
    return v.length >= 3 ? v : w.slice(0, 4);
  };

  /* ---------- volto in caratteri ---------- */
  const face = { cv: document.createElement('canvas'), grid: null, cols: 0, rows: 0, at: 0, off: 0 };
  function sampleFace(img) {
    const rows = isMobile ? 62 : 92;
    const aspect = img.naturalWidth / img.naturalHeight;
    const cols = Math.round(rows * aspect / 0.58);
    const c = document.createElement('canvas'); c.width = cols; c.height = rows;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, 0, 0, cols, rows);
    const d = x.getImageData(0, 0, cols, rows).data;
    const g = new Float32Array(cols * rows);
    let lo = 1, hi = 0;
    for (let k = 0; k < g.length; k++) {
      g[k] = ((0.2126 * d[k * 4] + 0.7152 * d[k * 4 + 1] + 0.0722 * d[k * 4 + 2]) / 255) * (d[k * 4 + 3] / 255);
      if (g[k] > 0.04) { lo = Math.min(lo, g[k]); hi = Math.max(hi, g[k]); }
    }
    // contrasto: il grigio del volto si stende su tutta la scala, poi una curva che scava le ombre
    for (let k = 0; k < g.length; k++) {
      const n = Math.min(1, Math.max(0, (g[k] - lo) / Math.max(0.05, hi - lo)));
      g[k] = g[k] > 0.04 ? Math.pow(n, 1.35) : 0;
    }
    face.grid = g; face.cols = cols; face.rows = rows;
  }
  function renderFace(src, glow) {
    const fh = Math.min(H * 0.86, W * (isMobile ? 1.15 : 0.62));
    const ch = fh / face.rows, cw = ch * 0.58;
    const fw = cw * face.cols;
    face.cv.width = Math.ceil(fw * dpr); face.cv.height = Math.ceil(fh * dpr);
    const x = face.cv.getContext('2d');
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.font = `${(ch * 1.02).toFixed(1)}px ${MONO}`;
    x.textBaseline = 'top';
    face.off += 7 + ((Math.random() * 40) | 0);
    // il puntatore accende i caratteri vicini (raggio stretto)
    const lx = (st.mx * W - (W - fw) / 2) / cw, ly = (st.my * H - (H - fh) / 2) / ch;
    for (let r = 0; r < face.rows; r++) {
      const shift = Math.random() < 0.03 ? ((Math.random() - 0.5) * 6) | 0 : 0; // riga che scatta di lato
      for (let c = 0; c < face.cols; c++) {
        const b = face.grid[r * face.cols + c];
        if (b < 0.06) continue;
        const near = Math.hypot(c - lx, (r - ly) / 0.58) < 4;
        x.globalAlpha = Math.min(1, 0.08 + b * 1.05 + (near ? 0.35 : 0));
        x.fillStyle = near || Math.random() < 0.006 ? glow : '#f3f2ee';
        x.fillText(src[(face.off + r * 131 + c * 7) % src.length], (c + shift) * cw, r * ch);
      }
    }
    x.globalAlpha = 1;
    face.w = fw; face.h = fh;
  }

  /* ---------- Massimo: pioggia di codice e "fotogrammi" di codice ---------- */
  let cols = [], shots = [], nextShot = 0;
  function initRain() {
    const n = isMobile ? 7 : 15;
    cols = Array.from({ length: n }, (_, i) => {
      const d = Math.random();
      return { i, d, fs: 9 + d * 4, sp: (reducedMotion ? 12 : 240 + Math.random() * 900) * (0.5 + d), y: Math.random() * 5000, start: (Math.random() * code.lines.length) | 0 };
    }).sort((a, b) => a.d - b.d);
  }
  function drawRain(dt) {
    const cw = W / cols.length;
    cols.forEach((c) => {
      c.y += c.sp * dt;
      const lh = c.fs * 1.4, max = Math.floor(cw / (c.fs * 0.6)) - 1;
      ctx.font = `${c.fs}px ${MONO}`;
      ctx.fillStyle = `rgba(243,242,238,${(0.05 + c.d * 0.2).toFixed(3)})`;
      const px = c.i * cw + 6 + (st.pmx - 0.5) * -30 * c.d;
      const first = Math.floor(c.y / lh);
      for (let k = -1; k < H / lh + 1; k++) {
        const ln = code.lines[(c.start + first + k) % code.lines.length];
        ctx.fillText(ln.s.slice(0, max), px, k * lh - (c.y % lh) + (st.pmy - 0.5) * -20 * c.d);
      }
    });
  }
  function spawnCodeShot() {
    const w = W * (0.2 + Math.random() * 0.26), h = H * (0.14 + Math.random() * 0.22);
    const i0 = (Math.random() * code.lines.length) | 0;
    shots.push({ kind: 'code', x: Math.random() * (W - w), y: Math.random() * (H - h), w, h, i0, hl: (Math.random() * 8) | 0,
      fs: 10 + Math.random() * 3, life: 0.14 + Math.random() * 0.22, t: 0, d: Math.random() });
  }
  function drawCodeShot(s, glow) {
    const lh = s.fs * 1.45, n = Math.floor((s.h - 26) / lh), max = Math.floor((s.w - 20) / (s.fs * 0.6));
    ctx.fillStyle = 'rgba(5,6,10,.88)'; ctx.fillRect(s.x, s.y, s.w, s.h);
    ctx.strokeStyle = glow; ctx.globalAlpha *= 0.7; ctx.lineWidth = 1; ctx.strokeRect(s.x + 0.5, s.y + 0.5, s.w - 1, s.h - 1); ctx.globalAlpha /= 0.7;
    const first = code.lines[s.i0];
    ctx.font = `10px ${MONO}`; ctx.fillStyle = 'rgba(243,242,238,.5)';
    ctx.fillText(`${first.f} — ${first.n}`, s.x + 10, s.y + 15);
    ctx.font = `${s.fs.toFixed(1)}px ${MONO}`;
    for (let k = 0; k < n; k++) {
      const ln = code.lines[(s.i0 + k) % code.lines.length];
      const y = s.y + 28 + k * lh;
      if (k === s.hl) { ctx.fillStyle = glow; ctx.globalAlpha *= 0.22; ctx.fillRect(s.x + 1, y - 2, s.w - 2, lh); ctx.globalAlpha /= 0.22; }
      ctx.fillStyle = k === s.hl ? '#fff' : 'rgba(243,242,238,.86)';
      ctx.fillText(ln.s.slice(0, max), s.x + 10, y);
    }
  }

  /* ---------- Guglielmo: griglia e schemi ---------- */
  function drawGrid() {
    const g = 64, o = (T * 14) % g;
    ctx.strokeStyle = 'rgba(243,242,238,.05)'; ctx.lineWidth = 1; ctx.beginPath();
    for (let x = -o; x < W; x += g) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, H); }
    for (let y = -o; y < H; y += g) { ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); }
    ctx.stroke();
    ctx.fillStyle = 'rgba(243,242,238,.18)';
    for (let x = -o; x < W; x += g * 2) for (let y = -o; y < H; y += g * 2) { ctx.fillRect(x - 3, y, 7, 1); ctx.fillRect(x, y - 3, 1, 7); }
  }
  const KINDS = ['graph', 'path', 'target', 'matrix', 'word', 'bars'];
  function spawnStratShot() {
    const kind = KINDS[(Math.random() * KINDS.length) | 0];
    const big = kind === 'word';
    const w = W * (big ? 0.34 + Math.random() * 0.3 : 0.2 + Math.random() * 0.22), h = H * (big ? 0.16 : 0.18 + Math.random() * 0.2);
    const wd = loadWords();
    const pts = Array.from({ length: 6 + ((Math.random() * 4) | 0) }, () => [Math.random(), Math.random()]);
    shots.push({ kind, x: Math.random() * (W - w), y: Math.random() * (H - h), w, h, pts, p: Math.random(),
      word: wd[(Math.random() * wd.length) | 0], labels: Array.from({ length: 4 }, () => wd[(Math.random() * wd.length) | 0]),
      life: 0.16 + Math.random() * 0.24, t: 0, d: Math.random() });
  }
  function label(t, x, y, a = 0.7, size = 10) { ctx.font = `${size}px ${MONO}`; ctx.fillStyle = `rgba(243,242,238,${a})`; ctx.fillText(t.length > 30 ? t.slice(0, 29) + '…' : t, x, y); }
  function drawStratShot(s, glow) {
    const { x, y, w, h } = s, pad = 14;
    ctx.fillStyle = 'rgba(5,6,10,.86)'; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(243,242,238,.5)'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    const ix = x + pad, iy = y + pad + 8, iw = w - pad * 2, ih = h - pad * 2 - 8;
    ctx.lineWidth = 1;
    if (s.kind === 'graph') {
      const P = s.pts.map(([a, b]) => [ix + a * iw, iy + b * ih]);
      ctx.strokeStyle = 'rgba(243,242,238,.45)'; ctx.beginPath();
      P.forEach((p, i) => { const q = P[(i + 1) % P.length], r = P[(i + 3) % P.length]; ctx.moveTo(...p); ctx.lineTo(...q); ctx.moveTo(...p); ctx.lineTo(...r); });
      ctx.stroke();
      P.forEach((p, i) => { ctx.beginPath(); ctx.arc(p[0], p[1], i ? 3 : 6, 0, 7); ctx.fillStyle = i ? '#f3f2ee' : glow; ctx.fill(); });
      ctx.beginPath(); ctx.arc(P[0][0], P[0][1], 14, 0, 7); ctx.strokeStyle = glow; ctx.stroke();
      label(s.labels[0], P[0][0] + 18, P[0][1] + 4, 0.85);
    } else if (s.kind === 'path') {
      const v = verbs(), cy = iy + ih * 0.55;
      ctx.strokeStyle = 'rgba(243,242,238,.3)'; ctx.beginPath(); ctx.moveTo(ix, cy); ctx.lineTo(ix + iw, cy); ctx.stroke();
      ctx.strokeStyle = glow; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ix, cy); ctx.lineTo(ix + iw * s.p, cy); ctx.stroke(); ctx.lineWidth = 1;
      v.forEach((t, i) => { const px = ix + iw * (i / (v.length - 1)); ctx.beginPath(); ctx.arc(px, cy, 4, 0, 7); ctx.fillStyle = px <= ix + iw * s.p ? glow : '#f3f2ee'; ctx.fill(); label(t, Math.min(px - 12, ix + iw - 60), cy - 14, 0.8); });
    } else if (s.kind === 'target') {
      const cx = ix + iw / 2, cy = iy + ih / 2, R = Math.min(iw, ih) / 2;
      ctx.strokeStyle = 'rgba(243,242,238,.5)';
      for (let k = 1; k <= 4; k++) { ctx.beginPath(); ctx.arc(cx, cy, R * k / 4, 0, 7); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(cx - R - 8, cy); ctx.lineTo(cx + R + 8, cy); ctx.moveTo(cx, cy - R - 8); ctx.lineTo(cx, cy + R + 8); ctx.stroke();
      const a = s.p * 6.28; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * R * 0.45, cy + Math.sin(a) * R * 0.45, 4, 0, 7); ctx.fillStyle = glow; ctx.fill();
      label(s.labels[1], ix, iy, 0.6);
    } else if (s.kind === 'matrix') {
      const cx = ix + iw / 2, cy = iy + ih / 2;
      ctx.strokeStyle = 'rgba(243,242,238,.45)'; ctx.beginPath(); ctx.moveTo(ix, cy); ctx.lineTo(ix + iw, cy); ctx.moveTo(cx, iy); ctx.lineTo(cx, iy + ih); ctx.stroke();
      ctx.fillStyle = glow; ctx.globalAlpha *= 0.18; ctx.fillRect(cx, iy, iw / 2, ih / 2); ctx.globalAlpha /= 0.18;
      ctx.beginPath(); ctx.arc(cx + iw * 0.18 + s.p * iw * 0.25, iy + ih * 0.22, 5, 0, 7); ctx.fillStyle = glow; ctx.fill();
      label(s.labels[2], ix, iy + ih + 2, 0.6); label(s.labels[3], cx + 6, iy + 8, 0.6);
    } else if (s.kind === 'word') {
      const size = Math.min(ih * 0.62, (iw / Math.max(6, s.word.length)) * 1.7);
      ctx.font = `300 ${size.toFixed(0)}px Gatega, sans-serif`; ctx.fillStyle = '#f3f2ee';
      ctx.fillText(s.word.length > 34 ? s.word.slice(0, 33) + '…' : s.word, ix, iy + ih * 0.5 + size * 0.35);
    } else {
      const n = 12, bw = iw / n;
      for (let k = 0; k < n; k++) {
        const v = 0.15 + 0.85 * Math.abs(Math.sin(k * 1.7 + s.p * 9));
        ctx.fillStyle = k === ((s.p * n) | 0) ? glow : 'rgba(243,242,238,.55)';
        ctx.fillRect(ix + k * bw + 2, iy + ih * (1 - v), bw - 4, ih * v);
      }
    }
  }

  /* ---------- cornice: vignetta e righe di scansione ---------- */
  let scanPat = null;
  function frame() {
    if (!scanPat) {
      const p = document.createElement('canvas'); p.width = 4; p.height = 3;
      const x = p.getContext('2d'); x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(0, 2, 4, 1);
      scanPat = ctx.createPattern(p, 'repeat');
    }
    ctx.fillStyle = scanPat; ctx.fillRect(0, 0, W, H);
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.max(W, H) * 0.75);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.75)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  /* ---------- portale: il bordo vivo che si apre dal punto del click ---------- */
  function portalPath(R) {
    ctx.beginPath();
    for (let k = 0; k <= 96; k++) {
      const a = (k / 96) * Math.PI * 2;
      const rr = R * (1 + 0.035 * Math.sin(a * 7 + T * 3) + 0.02 * Math.sin(a * 13 - T * 5) + 0.012 * Math.sin(a * 29 + T * 9));
      const px = st.ox + Math.cos(a) * rr, py = st.oy + Math.sin(a) * rr;
      if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath();
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    face.at = 0;
  }

  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; T += dt;
    st.pmx += (st.mx - st.pmx) * (1 - Math.exp(-dt * 4)); st.pmy += (st.my - st.pmy) * (1 - Math.exp(-dt * 4));
    const th = getTheme(), glow = th.glow, mind = open === 0;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.fillStyle = mind ? '#05060a' : '#04050c'; ctx.fillRect(0, 0, W, H);
    // tinta del tema, appena accennata
    const tg = ctx.createRadialGradient(W * st.pmx, H * st.pmy, 0, W * st.pmx, H * st.pmy, Math.max(W, H) * 0.7);
    tg.addColorStop(0, th.c2 + '55'); tg.addColorStop(1, th.c2 + '00'); ctx.fillStyle = tg; ctx.fillRect(0, 0, W, H);

    if (mind) drawRain(dt); else drawGrid();
    // il volto, scritto con i caratteri del suo mondo (ridisegnato a scatti: 11 volte al secondo)
    if (T - face.at > (reducedMotion ? 0.6 : 0.09) || !face.w) { face.at = T; renderFace(mind ? code.chars : STRAT_GLYPHS, glow); }
    const fx = (W - face.w) / 2 + (st.pmx - 0.5) * 24, fy = (H - face.h) / 2 + (st.pmy - 0.5) * 16;
    ctx.globalAlpha = 0.92; ctx.drawImage(face.cv, fx, fy, face.w, face.h); ctx.globalAlpha = 1;
    // fotogrammi velocissimi
    const every = reducedMotion ? 0.9 : 0.06 + Math.random() * 0.08;
    if (T >= nextShot) {
      nextShot = T + every;
      if (mind) spawnCodeShot(); else spawnStratShot();
      if (Math.random() < 0.35) sfx.worldShot?.(mind);
    }
    shots = shots.filter((s) => (s.t += dt) < s.life * (reducedMotion ? 6 : 1));
    shots.forEach((s) => {
      ctx.save();
      ctx.translate((st.pmx - 0.5) * -40 * s.d, (st.pmy - 0.5) * -30 * s.d);
      ctx.globalAlpha = s.t < 0.03 ? s.t / 0.03 : 1;
      ctx.beginPath(); ctx.rect(s.x, s.y, s.w, s.h); ctx.clip();
      if (mind) drawCodeShot(s, glow); else drawStratShot(s, glow);
      ctx.restore();
    });
    frame();

    // portale
    if (st.r < 1) {
      const far = Math.max(Math.hypot(st.ox, st.oy), Math.hypot(W - st.ox, st.oy), Math.hypot(st.ox, H - st.oy), Math.hypot(W - st.ox, H - st.oy));
      const R = Math.max(0.001, st.r * far * 1.08);
      ctx.globalCompositeOperation = 'destination-in';
      portalPath(R); ctx.fillStyle = '#000'; ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      portalPath(R); ctx.strokeStyle = glow; ctx.lineWidth = 1.5; ctx.globalAlpha = 0.9; ctx.stroke();
      portalPath(R * 1.012); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.75; ctx.globalAlpha = 0.5; ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  const onMove = (e) => { st.mx = e.clientX / W; st.my = e.clientY / H; };
  const onKey = (e) => { if (e.key === 'Escape') close(); };

  async function openWorld(i, x = window.innerWidth / 2, y = window.innerHeight / 2) {
    if (open >= 0) return;
    open = i;
    lastFocus = document.activeElement;
    await loadCode(); loadWords();
    resize();
    sampleFace(images[i]);
    face.w = 0; shots = []; nextShot = 0; T = 0;
    if (i === 0) initRain();
    st.ox = x; st.oy = y; st.r = 0; st.mx = st.pmx = x / W; st.my = st.pmy = y / H;
    const w = WORLDS[i];
    $('.js-world-k', root).textContent = w.k;
    $('.js-world-t', root).textContent = w.name;
    $('.js-world-s', root).textContent = w.line;
    root.setAttribute('aria-label', `${w.name}: ${w.line}`);
    root.hidden = false;
    document.body.classList.add('world-open');
    onOpen?.(i);
    sfx.worldOpen?.(getTheme().key);
    last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', resize);
    gsap.killTweensOf(st);
    gsap.to(st, { r: 1, duration: reducedMotion ? 0.01 : 1.25, ease: 'expo.inOut' });
    gsap.fromTo(ui.children, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.08, delay: reducedMotion ? 0 : 0.75 });
    gsap.set(btnX, { visibility: 'visible', opacity: 0 });
    btnX.focus({ preventScroll: true }); // il focus va subito su "Back": Esc o Invio per tornare
    gsap.to(btnX, { opacity: 1, duration: 0.6, delay: reducedMotion ? 0 : 0.9 });
  }

  function close() {
    if (open < 0 || root.dataset.closing) return;
    root.dataset.closing = '1';
    sfx.worldClose?.();
    gsap.to([...ui.children, btnX], { autoAlpha: 0, duration: 0.3 });
    gsap.killTweensOf(st);
    gsap.to(st, { r: 0, duration: reducedMotion ? 0.01 : 0.9, ease: 'expo.inOut', onComplete: () => {
      cancelAnimationFrame(raf);
      root.hidden = true; delete root.dataset.closing;
      document.body.classList.remove('world-open');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', resize);
      const was = open; open = -1;
      onClose?.(was);
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    } });
  }

  btnX.addEventListener('click', close);
  return { open: openWorld, close, isOpen: () => open >= 0 };
}
