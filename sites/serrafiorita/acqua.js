// L'annaffiatoio: gocce con peso e velocità, terra che si bagna, girasoli che si aprono con i fotogrammi della ripresa vera.
export function annaffia({ gsap, ScrollTrigger, clamp, lerp, span, fermo, mobile }) {
  const $ = (s) => document.querySelector(s), box = $('#aiuola'), sez = $('#annaffia'), cv = $('#orticello'), cx = cv.getContext('2d'), can = $('#can'), out = $('#fioriti'), NF = 16;
  const foto = [], img = (s) => { const i = new Image(); i.src = s; return i; }, terra = img('media/terra.webp');
  const POSTI = mobile ? [[0.14, 0.62, 1], [0.86, 0.66, -1], [0.33, 0.74, -1], [0.68, 0.8, 1], [0.5, 0.58, 1]] : [[0.09, 0.78, 1], [0.3, 0.92, -1], [0.51, 0.74, 1], [0.72, 0.98, -1], [0.92, 0.8, 1]];
  const piante = POSTI.map(([x, k, v], i) => ({ x, k, v, g: 0, a: 0, vel: 0, i, bagno: 0 }));
  let gerani, campanule, W, H, dpr, suolo, cw, ch, carico = false, vis = false;
  const c = { x: 0, y: 0, tx: 0, ty: 0, r: 0, tr: 0, giu: false, usato: false, tasti: {} }, gocce = [], schizzi = [], bagnato = new Float32Array(160);
  function misura() { W = box.clientWidth; H = box.clientHeight; dpr = Math.min(devicePixelRatio || 1, 1.5); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); suolo = H - (mobile ? 100 + W * 0.08 : 100 + W * 0.03); cw = can.offsetWidth; ch = cw * 362 / 583; if (!c.usato) { c.x = c.tx = W * (mobile ? 0.6 : 0.66); c.y = c.ty = H * (mobile ? 0.4 : 0.5); } }
  misura(); addEventListener('resize', () => { const w = W; misura(); if (w !== W || fermo) disegna(0); });
  async function carica() { if (carico) return; carico = true; gerani = img(`media/piante/gerani${mobile ? '-p' : ''}.webp`); campanule = img(`media/piante/campanule${mobile ? '-p' : ''}.webp`);
    await Promise.all(Array.from({ length: NF }, async (_, k) => { try { const r = await fetch(`media/solep/${String(k * 2).padStart(2, '0')}.webp`); foto[k] = await createImageBitmap(await r.blob()); } catch { /* al suo posto si usa il primo */ } })); await gerani.decode().catch(() => {}); if (fermo) { piante.forEach((p) => { p.g = 1; }); disegna(0); } }

  /* comando: mouse, dito, tastiera */
  const verso = (e) => { const r = box.getBoundingClientRect(); const px = e.clientX - r.left; c.tx = clamp(px + cw * ((e.pointerType === 'touch' ? 0.5 : 0.36) + 0.55 * px / W), cw * 0.4, W + cw * 0.6); c.ty = clamp(e.clientY - r.top - (e.pointerType === 'touch' ? ch * 0.55 : 0), ch * 0.55 + H * 0.06, suolo - ch * 0.95); c.usato = true; };
  const versa = (v) => { c.giu = v; box.style.cursor = v ? 'grabbing' : ''; };
  box.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || c.giu) verso(e); });
  box.addEventListener('pointerdown', (e) => { if (e.button) return; verso(e); versa(true); if (e.pointerType === 'mouse') try { box.setPointerCapture(e.pointerId); } catch { /* già chiuso */ } });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) box.addEventListener(n, () => versa(false)); addEventListener('pointerup', () => versa(false)); box.addEventListener('contextmenu', (e) => e.preventDefault()); addEventListener('blur', () => { versa(false); c.tasti = {}; });
  box.addEventListener('keydown', (e) => { if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) { e.preventDefault(); c.usato = true; if (e.key === ' ') versa(true); else c.tasti[e.key] = true; } }); box.addEventListener('keyup', (e) => { if (e.key === ' ') versa(false); delete c.tasti[e.key]; }); box.addEventListener('blur', () => { versa(false); c.tasti = {}; });
  $('#daccapo').addEventListener('click', () => { if (fermo) return; piante.forEach((p) => gsap.to(p, { g: 0, duration: 0.9, ease: 'power2.in', delay: p.i * 0.05 })); bagnato.fill(0); detto = -1; });

  const alto = (p) => (mobile ? Math.min(W * 0.98, H * 0.5) : Math.min(H * 0.66, W * 0.44)) * p.k;
  let detto = 0, resto = 0;
  function passo(dt, t) {
    const v = 560 * dt; if (c.tasti.ArrowLeft) c.tx -= v; if (c.tasti.ArrowRight) c.tx += v; if (c.tasti.ArrowUp) c.ty -= v; if (c.tasti.ArrowDown) c.ty += v; c.tx = clamp(c.tx, cw * 0.4, W + cw * 0.6); c.ty = clamp(c.ty, ch * 0.55 + H * 0.06, suolo - ch * 0.95);
    c.x += (c.tx - c.x) * Math.min(1, dt * 11); c.y += (c.ty - c.y) * Math.min(1, dt * 11); c.r += ((c.giu ? -34 : 5 + Math.sin(t * 1.3) * 2) - c.r) * Math.min(1, dt * 8);
    can.style.transform = `translate3d(${(c.x - cw * 0.62).toFixed(1)}px,${(c.y - ch * 0.62 + (c.giu ? 0 : Math.sin(t * 1.6) * 5)).toFixed(1)}px,0) rotate(${c.r.toFixed(2)}deg)`;
    /* l'acqua esce dai fori del soffione solo quando il becco è abbastanza in giù */
    const a = c.r * Math.PI / 180, rx = (0.035 - 0.62) * cw, ry = (0.235 - 0.62) * ch, X = c.x + rx * Math.cos(a) - ry * Math.sin(a), Y = c.y + rx * Math.sin(a) + ry * Math.cos(a), quanto = span(-c.r, 12, 30);
    if (c.giu && quanto > 0) { resto += dt * (mobile ? 330 : 520) * quanto; while (resto > 1) { resto--; const s = Math.random() * 2 - 1, u = Math.random(), dir = a + Math.PI * 0.98 - 0.12 + s * 0.2, vv = (250 + u * 90) * (mobile ? 0.42 : 1), px = -Math.sin(a - 0.28) * s * cw * 0.062, py = Math.cos(a - 0.28) * s * cw * 0.062; gocce.push({ x: X + px, y: Y + py, vx: Math.cos(dir) * vv, vy: Math.sin(dir) * vv * -0.4 + 40, r: 0.8 + Math.random() * 1.5, z: Math.random(), n: -Math.random() * dt }); } }
    const G = 1500;
    for (let i = gocce.length - 1; i >= 0; i--) { const g = gocce[i]; g.vy += G * dt; g.vx *= 1 - 0.35 * dt; g.x += g.vx * dt; g.y += g.vy * dt; let via = g.y > suolo + g.z * 30;
      if (!via) for (const p of piante) { if (p.g < 0.05) continue; const h = alto(p) * lerp(0.42, 1, p.g), px = p.x * W, dx = g.x - px, cy = suolo - h * 0.6, dy = g.y - cy, R = h * 0.24; if (dx * dx + dy * dy < R * R && Math.random() < 0.1) { p.vel += dx * 0.0006; via = true; g.f = p; break; } }
      if (via) { const n = g.f ? 2 : 3; for (let k = 0; k < n; k++) schizzi.push({ x: g.x, y: g.y, vx: (Math.random() - 0.5) * 190 + g.vx * 0.12, vy: -50 - Math.random() * 170, v: 0.36 + Math.random() * 0.22, r: 0.7 + Math.random() * 1.1 });
        const b = Math.floor(clamp(g.x / W, 0, 0.999) * 160); for (let k = -2; k <= 2; k++) if (bagnato[b + k] !== undefined) bagnato[b + k] = Math.min(1, bagnato[b + k] + 0.05); for (const p of piante) { const d = Math.abs(g.x - p.x * W) / W; const l = mobile ? 0.15 : 0.1; if (d < l) p.bagno = Math.min(1.6, p.bagno + 0.013 * (mobile ? 1.5 : 1)); } gocce.splice(i, 1); } }
    for (let i = schizzi.length - 1; i >= 0; i--) { const s = schizzi[i]; s.vy += G * 0.7 * dt; s.x += s.vx * dt; s.y += s.vy * dt; if ((s.v -= dt) <= 0 || s.y > suolo + 44) schizzi.splice(i, 1); }
    for (let i = 0; i < 160; i++) bagnato[i] = Math.max(0, bagnato[i] - dt * 0.022);
    let ok = 0; for (const p of piante) { if (p.bagno > 0 && p.g < 1) { const q = Math.min(p.bagno, dt * 0.55); p.bagno -= q; p.g = Math.min(1, p.g + q * 0.62); } p.vel += (-p.a * 40 - p.vel * 3.2) * dt; p.a += p.vel * dt; if (p.g > 0.93) ok++; }
    if (ok !== detto) { detto = ok; out.textContent = ok === 5 ? 'Fioriti tutti e cinque' : `Fioriti: ${ok} su 5`; }
    return X + Y;
  }
  function disegna(t) {
    if (!foto.length || !foto[0]) return; cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H); cx.imageSmoothingQuality = 'high';
    const tot = piante.reduce((a, p) => a + p.g, 0) / 5, vento = (i) => Math.sin(t * 0.9 + i * 1.3) * 0.008;
    [...piante].sort((a, b) => b.k - a.k).forEach((p) => { const e = p.g, f = clamp((e - 0.18) / 0.82) * (NF - 1), k = Math.round(f), A = foto[k] || foto[0], h = alto(p) * lerp(0.4, 1, 1 - (1 - e) ** 1.6), w = h * 728 / 600; cx.save(); cx.translate(p.x * W, suolo + 20 + h * lerp(0.2, 0, e)); cx.rotate(vento(p.i) + p.a); cx.scale(p.v, 1); cx.drawImage(A, -w * 0.485, -h, w, h); cx.restore(); });
    /* fiori bassi davanti: salgono insieme al resto */
    const fila = (im, x, w, g, i) => { if (!im || !im.naturalWidth) return; const h = w * im.naturalHeight / im.naturalWidth; cx.save(); cx.translate(x + w / 2, suolo + 46 + h * lerp(0.64, 0.2, g)); cx.rotate(vento(i) * 0.4); cx.drawImage(im, -w / 2, -h, w, h); cx.restore(); };
    const w = mobile ? W * 1.15 : W * 0.6; fila(gerani, -W * 0.06, w, clamp((piante[0].g + piante[1].g) / 2 + (mobile ? tot * 0.2 : 0)), 7); fila(campanule, W * (mobile ? 0.12 : 0.46), w, clamp((piante[3].g + piante[4].g) / 2), 9);
    /* terra: si scurisce dove arriva l'acqua */
    if (terra.complete && terra.naturalWidth) { const k = mobile ? 0.62 : 0.86, tw = 2000 * k, th = 255 * k, y = suolo - 34 * k; for (let x = 0; x < W; x += tw - 1) cx.drawImage(terra, x, y, tw, th); if (y + th < H) { cx.fillStyle = '#17120e'; cx.fillRect(0, y + th - 2, W, H); }
      const g = cx.createLinearGradient(0, 0, W, 0); for (let i = 0; i <= 40; i++) g.addColorStop(i / 40, `rgba(4,7,12,${((bagnato[Math.min(159, i * 4)] || 0) * 0.3).toFixed(3)})`); cx.fillStyle = g; cx.fillRect(0, suolo + 4, W, H); cx.fillRect(0, suolo + 12, W, H);
      for (let i = 0; i < 160; i++) if (bagnato[i] > 0.1) { const x = i / 160 * W; cx.fillStyle = `rgba(190,225,255,${(bagnato[i] * 0.26).toFixed(3)})`; const n = (i * 7919) % 13; cx.fillRect(x + n * 0.4, suolo + 13 + n * 3.1, 2 + (n % 4) * 2, 1.3); cx.fillRect(x + 4 - n * 0.2, suolo + 34 + n * 2, 2 + (n % 3) * 2, 1.2); } }
    /* gocce: allungate dalla velocità, bordo scuro e luce dentro, come l'acqua in controluce */
    cx.lineCap = 'round'; for (const strato of [0, 1]) { for (let j = 0; j < 3; j++) { cx.beginPath(); for (const g of gocce) { if (Math.floor(g.z * 3) !== j) continue; const l = 0.012 + g.z * 0.012; cx.moveTo(g.x, g.y); cx.lineTo(g.x - g.vx * l, g.y - g.vy * l); } cx.lineWidth = (1.2 + j * 0.8) * (strato ? 0.5 : 1.25); cx.strokeStyle = strato ? 'rgba(255,255,255,.92)' : 'rgba(12,84,120,.42)'; cx.stroke(); } }
    cx.fillStyle = 'rgba(255,255,255,.88)'; cx.beginPath(); for (const s of schizzi) { cx.moveTo(s.x + s.r, s.y); cx.arc(s.x, s.y, s.r, 0, 7); } cx.fill();
  }
  if (fermo) { carica(); can.style.transform = `translate3d(${W * 0.52}px,${H * (mobile ? 0.3 : 0.27)}px,0)`; $('#aiuto').textContent = 'Un’aiuola annaffiata con regolarità, in estate.'; $('#annaffiaT').textContent = 'Basta un annaffiatoio'; $('#tasti').hidden = true; box.removeAttribute('tabindex'); box.setAttribute('role', 'img'); out.textContent = 'Fioriti tutti e cinque'; $('#daccapo').hidden = true; terra.onload = () => disegna(0); return; }
  ScrollTrigger.create({ trigger: sez, start: 'top 220%', once: true, onEnter: carica }); new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (!vis) versa(false); }).observe(sez);
  // all'arrivo un po' di pioggia fa spuntare le piante
  ScrollTrigger.create({ trigger: sez, start: 'top 45%', once: true, onEnter: () => piante.forEach((p) => gsap.to(p, { g: 0.12 + (p.i % 3) * 0.04, duration: 1.4, delay: p.i * 0.1, ease: 'back.out(1.6)' })) });
  gsap.ticker.add((t, d) => { if (!vis) return; const dt = Math.min(d / 1000, 0.04); passo(dt, t); disegna(t); });
  window.__acqua = { piante, c, gocce };
}
