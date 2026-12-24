// PISCINE LUNAZZURRA: regia. Vista dall'alto → il giardino si alza → cantiere fotogramma per fotogramma → scelta e notte → tuffo.
import { gsap, ScrollTrigger, smoothScroll, createPointer, isMobile, reducedMotion, clamp, span } from './_shared/engine/flat/index.js';
import { NF, FASI, RIV, CAMERA } from './dati.js';
import { creaAcqua } from './acqua.js';
import { misure } from './misure.js';

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], root = document.documentElement, liscia = (t) => t * t * (3 - 2 * t);
const params = new URLSearchParams(location.search), fermo = reducedMotion || params.has('fermo'), stretto = () => innerWidth / innerHeight < 0.95;
const vista = stretto() ? 'p' : 'g', scelta = { riv: 'azzurro' };
// durata dei tratti, in altezze di schermo: entrata del giardino, cantiere, scelta, tuffo
const TRATTI = [0.95, 6, 1.9, 0.95], TOT = TRATTI.reduce((a, b) => a + b, 0), INIZI = TRATTI.map((_, i) => TRATTI.slice(0, i).reduce((a, b) => a + b, 0));
const foto = (r, n) => `media/${vista}/fine-${r}${n ? '-n' : ''}.webp`;
const carica = (src) => new Promise((ok) => { const e = new Image(); e.decoding = 'async'; e.onload = () => (e.decode ? e.decode().then(() => ok(e), () => ok(e)) : ok(e)); e.onerror = () => ok(null); e.src = src; });

/* rivestimenti: campioni disegnati con le stesse tinte del render */
RIV.forEach((r, i) => {
  const l = document.createElement('label'), n = r.id === 'pietra' ? 2 : 5; let q = '';
  if (r.c.length > 1) for (let y = 0; y < n * (n === 2 ? 2 : 1); y++) for (let x = -1; x < n; x++) { const w = 46 / n, h = n === 2 ? 11.5 : w, o = n === 2 && y % 2 ? w / 2 : 0; q += `<rect x="${x * w + o + 0.5}" y="${y * h + 0.5}" width="${w - 1}" height="${h - 1}" fill="${r.c[(x * 7 + y * 5 + x * y * 3 + 28) % r.c.length]}"/>`; }
  l.innerHTML = `<input type="radio" name="riv" value="${r.id}"${i ? '' : ' checked'}><i style="overflow:hidden;background:${r.c.length > 1 ? '#e6f1f0' : r.c[0]}"><svg viewBox="0 0 46 46" aria-hidden="true">${q}</svg></i><span>${r.n}</span>`; $('#riv').append(l);
});

/* sezioni sotto il viaggio */
const M = misure($('#misure'), fermo, () => riepiloga());
function riepiloga() { const r = RIV.find((x) => x.id === scelta.riv); $('#riepilogo').textContent = `La tua scelta: ${M.testo()}, ${r.n.toLowerCase()}. Puoi cambiarla quando vuoi, ne parliamo al sopralluogo.`; }
const posti = $$('.posto');
posti.forEach((p) => { const apri = () => { posti.forEach((x) => { x.classList.toggle('on', x === p); x.querySelector('button').setAttribute('aria-expanded', x === p); }); }; p.querySelector('button').addEventListener('click', apri); if (matchMedia('(hover: hover)').matches) p.addEventListener('pointerenter', apri); });
$('#modulo').addEventListener('submit', (e) => {
  e.preventDefault(); const f = e.currentTarget; let primo = null;
  f.querySelectorAll('[required]').forEach((i) => { const v = i.value.trim().length < 2; i.setAttribute('aria-invalid', v); if (v && !primo) primo = i; });
  if (primo) { $('#esito').textContent = 'Scrivi il nome e un telefono o un’email, così possiamo richiamarti.'; primo.focus(); return; }
  $('#esito').textContent = 'Grazie. In un sito vero la richiesta partirebbe adesso: questo è dimostrativo e non invia nulla.';
});
riepiloga();

if (fermo) statico(); else avvia();

function statico() {
  root.classList.remove('is-boot'); root.classList.add('fermo', 'is-ready');
  $('.alto source').srcset = 'media/ferma-p.webp'; $('.alto__f').src = 'media/ferma-g.webp';
  const d = document.createElement('div'); d.className = 'fermi';
  const f = (t, p, s, a) => `<figure><figcaption><h2>${t}</h2><p>${p}</p></figcaption><img src="${s}" alt="${a}" loading="lazy"></figure>`;
  const g = [10, 24, 36].map((k, j) => { const x = [FASI[1], FASI[4], FASI[5]][j]; return f(x.t, x.p, `media/${vista}/${String(k).padStart(3, '0')}.webp`, `Il giardino in sezione: ${x.t.toLowerCase()}`); }).join('');
  d.innerHTML = g + `<figure><figcaption><h2 id="fT">Scegli il rivestimento</h2><p id="fP">${RIV[0].p}</p></figcaption><img id="fI" src="${foto('azzurro', 0)}" alt="La piscina finita, piena d’acqua"></figure>`;
  const s = $('#scelta'); s.style.cssText = 'position:relative;opacity:1;visibility:visible;inset:auto;margin:20px var(--pad)'; d.insertBefore(s, d.lastElementChild); $('#palco').append(d); let n = false;
  const agg = () => { const r = RIV.find((x) => x.id === scelta.riv); $('#fI').src = foto(r.id, n); $('#fI').style.background = n ? '#12304d' : ''; $('#fT').textContent = r.n; $('#fP').textContent = r.p; riepiloga(); };
  $('#riv').addEventListener('change', (e) => { scelta.riv = e.target.value; agg(); }); $('#ora').addEventListener('click', () => { n = !n; $('#ora').setAttribute('aria-checked', n); $('#oraT').textContent = n ? 'Torna al giorno' : 'Accendi la notte'; agg(); });
}

/* pellicola: fotogrammi compressi in memoria, decodificati solo intorno a quello in mostra */
function pellicola(dir) {
  const blob = new Array(NF), bmp = new Map(), corso = new Set(), raggio = isMobile ? 7 : 9; let qui = 0;
  const dec = (k) => { if (!blob[k] || bmp.has(k) || corso.has(k)) return; corso.add(k); createImageBitmap(blob[k]).then((b) => { corso.delete(k); if (Math.abs(k - qui) > raggio + 3) { b.close(); return; } bmp.set(k, b); F.nuovo = true; }, () => corso.delete(k)); };
  const F = {
    nuovo: false,
    carica() { const o = []; for (const [a, p] of [[0, 8], [4, 8], [2, 4], [1, 2]]) for (let k = a; k < NF; k += p) o.push(k); o.splice(1, 0, NF - 1); let j = 0; const uno = async () => { while (j < o.length) { const k = o[j++]; try { const r = await fetch(`${dir}${String(k).padStart(3, '0')}.webp`); if (r.ok) { blob[k] = await r.blob(); if (Math.abs(k - qui) <= raggio) dec(k); } } catch { /* resta il fotogramma vicino */ } } }; return Promise.all(Array.from({ length: 6 }, uno)); },
    punta(f) { qui = Math.round(f); for (let e = 0; e <= raggio; e++) { dec(qui + e); if (e) dec(qui - e); } for (const [k, b] of bmp) if (Math.abs(k - qui) > raggio + 3) { b.close(); bmp.delete(k); } },
    ha: (k) => bmp.get(k), vicino(f) { let b = null, d = 99; for (const [k, x] of bmp) { const e = Math.abs(k - f); if (e < d) { d = e; b = x; } } return b; },
  };
  return F;
}

async function avvia() {
  const lenis = smoothScroll(), P = createPointer(), viaggio = $('#cantiere'), palco = $('#palco'), cv = $('#film'), cx = cv.getContext('2d'), F = pellicola(`media/${vista}/`), HD = {};
  const st = { s: 0, sv: 0, notte: 0, tocco: false, riv: 'azzurro', da: null, onda: 1, fase: -1, via: 1 };
  viaggio.style.height = `${(TOT * (isMobile ? 0.85 : 1) + 1) * 100}vh`;
  const yDi = (s) => viaggio.offsetTop + (s / TOT) * (viaggio.offsetHeight - innerHeight);
  const vaiS = (s) => { const d = Math.abs(s - st.s); if (lenis) lenis.scrollTo(yDi(s), { duration: clamp(d * 1.5, 1.2, 9), easing: (x) => (x < 0.5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2), force: true }); else scrollTo({ top: yDi(s), behavior: 'smooth' }); };
  $$('[data-vai]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); e.stopImmediatePropagation(); vaiS(a.dataset.vai === 'scelta' ? INIZI[2] + 0.45 : INIZI[1] + (a.closest('.apre') ? 1.6 : 0.1)); }, true));

  /* ── apertura: acqua e galleggianti */
  const alto = $('#alto'), VA = { g: { m: 12, v: [-1.15, 9, -2.72, 1.2] }, p: { m: 5.4, v: [-2.05, 2.05, -9, 0.75] } }[vista], gimg = $$('#galle img');
  // galleggianti: posizione in metri, raggio d'urto, misura dell'immagine, forma dell'ombra
  const G = [{ m: 2.35, r: 0.62, a: 0.43, b: 1.04, p: { g: [4.35, 0.05], p: [0.8, -1.35] }, k: 0.35, w: 1.05 }, { m: 1.62, r: 0.75, a: 0.75, b: -1, p: { g: [1.85, -1.35], p: [-0.85, -2.95] }, k: 0.8, w: 0 }, { m: 0.74, r: 0.33, a: 0.3, b: 0.3, p: { g: [2.7, 0.35], p: [0.85, -3.55] }, k: 1.4, w: 0.4 }].map((g) => ({ ...g, x: g.p[vista][0], y: g.p[vista][1], vx: 0, vy: 0, rot: g.w, vr: 0 }));
  let A = null, pxm = 1, ult = [9e9, 0], tG = 0;
  const [aBase, aMap] = await Promise.all([carica(`media/vasca-${vista}.webp`), carica(`media/mappa-${vista}.png`)]);
  if (aBase && aMap) A = creaAcqua($('#acqua'), { img: aBase, mappa: aMap, metri: VA.m, vasca: VA.v, alto: vista === 'p', dprMax: isMobile ? 1.35 : 1.5 });
  const oy = () => A?.oy || 0;
  const misuraAlto = () => { if (A) pxm = A.misura(); else { const h = VA.m * (vista === 'g' ? 940 / 1672 : 1800 / 860); pxm = Math.max(innerWidth / VA.m, innerHeight / h); } gimg.forEach((e, i) => { e.style.width = `${G[i].m * pxm}px`; }); };
  const limiti = () => { const hx = innerWidth / 2 / pxm, hy = innerHeight / 2 / pxm, v = VA.v; return [Math.max(v[0], -hx), Math.min(v[1], hx), Math.max(v[2], oy() - hy), Math.min(v[3], oy() + hy)]; };
  let prec = null;
  alto.addEventListener('pointermove', (e) => { const x = (e.clientX - innerWidth / 2) / pxm, y = (innerHeight / 2 - e.clientY) / pxm + oy(), t = performance.now() / 1000; if (A && Math.hypot(x - ult[0], y - ult[1]) > 0.26 && t - tG > 0.07) { A.goccia(x, y, t, 0.5); ult = [x, y]; tG = t; } if (prec) for (const g of G) { const dx = g.x - x, dy = g.y - y, d = Math.hypot(dx, dy); if (d < g.r + 0.12) { const mx = clamp((x - prec[0]) * 3, -0.7, 0.7), my = clamp((y - prec[1]) * 3, -0.7, 0.7); g.vx += mx * 0.6 + (dx / (d + 0.01)) * 0.04; g.vy += my * 0.6 + (dy / (d + 0.01)) * 0.04; g.vr += (dx * my - dy * mx) * 0.9; } } prec = [x, y]; }, { passive: true });
  alto.addEventListener('pointerdown', (e) => { const x = (e.clientX - innerWidth / 2) / pxm, y = (innerHeight / 2 - e.clientY) / pxm + oy(); if (A) A.goccia(x, y, performance.now() / 1000, 1.3); for (const g of G) { const dx = g.x - x, dy = g.y - y, d = Math.hypot(dx, dy); if (d < 2.2) { const k = 0.8 / (0.5 + d); g.vx += (dx / d) * k; g.vy += (dy / d) * k; g.vr += (Math.random() - 0.5) * k; } } });
  function galleggia(t, dt, via) {
    const [x0, x1, y0, y1] = limiti();
    G.forEach((g, i) => {
      g.vx += (Math.sin(t * 0.23 + i * 2.1) * 0.035 + (g.p[vista][0] - g.x) * 0.018) * dt; g.vy += (Math.cos(t * 0.19 + i * 1.7) * 0.03 + (g.p[vista][1] - g.y) * 0.022) * dt; g.vr += Math.sin(t * 0.17 + i) * 0.02 * dt;
      const fr = Math.exp(-dt * 0.75); g.vx *= fr; g.vy *= fr; g.vr *= fr; g.x += g.vx * dt; g.y += g.vy * dt; g.rot += g.vr * dt;
      const lx = i ? g.r : 0.95, dx = vista === 'p' ? lx : g.r * 0.4; // in verticale nessuno sale sul bordo; sul largo la vasca continua fuori schermo
      if (g.x < x0 + lx) { g.x = x0 + lx; g.vx = Math.abs(g.vx) * 0.5; } if (g.x > x1 - dx) { g.x = x1 - dx; g.vx = -Math.abs(g.vx) * 0.5; } if (g.y < y0 + g.r) { g.y = y0 + g.r; g.vy = Math.abs(g.vy) * 0.5; } if (g.y > y1 - g.r) { g.y = y1 - g.r; g.vy = -Math.abs(g.vy) * 0.5; }
      for (let j = 0; j < i; j++) { const o = G[j], dx = g.x - o.x, dy = g.y - o.y, d = Math.hypot(dx, dy) || 1, s = g.r + o.r - d; if (s > 0) { const nx = dx / d, ny = dy / d; g.x += nx * s * 0.5; g.y += ny * s * 0.5; o.x -= nx * s * 0.5; o.y -= ny * s * 0.5; g.vx += nx * 0.05; g.vy += ny * 0.05; o.vx -= nx * 0.05; o.vy -= ny * 0.05; } }
      if (A) { A.ombra(i, g.x, g.y, g.a, g.b, g.rot); if (Math.hypot(g.vx, g.vy) > 0.16 && t - (g.t || 0) > 0.4) { g.t = t; A.goccia(g.x, g.y, t, 0.5); } else if (t - (g.t || 0) > 3.4 + i) { g.t = t; A.goccia(g.x, g.y, t, 0.14); } }
      const on = Math.sin(t * (0.9 + i * 0.17) + i), e = st['e' + i] ?? 0, X = innerWidth / 2 + g.x * pxm + P.sx * 7 * g.k, Y = innerHeight / 2 - (g.y - oy()) * pxm + P.sy * 6 * g.k + on * 2.2 + (1 - e) * innerHeight * 0.75, mw = (g.m * pxm) / 2;
      gimg[i].style.transform = `translate3d(${(X - mw).toFixed(1)}px,${(Y - mw - via * innerHeight * 0.1 * g.k).toFixed(1)}px,0) rotate(${(-g.rot + on * 0.012).toFixed(4)}rad) scale(${(1 + on * 0.008).toFixed(4)})`;
    });
  }

  /* ── misure della tela: la vasca resta sempre sopra il bordo basso, il cielo prende il resto */
  let W, H, dpr, R = {};
  function misura() {
    W = palco.clientWidth; H = palco.clientHeight; dpr = Math.min(devicePixelRatio || 1, isMobile ? 2 : 1.75); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); st.firma = '';
    const c = CAMERA[vista](1), rap = c.w / c.h; let w = vista === 'p' ? W * (H / W > 2 ? 1.16 : 1.03) : W, h = w / rap, y = H - h;
    if (vista === 'g') y = Math.min(y + Math.max(0, H * 0.06), H - 0.925 * h + (H < 700 ? -14 : -30)); // sul largo si scende finché la vasca non tocca il fondo
    if (y + h < H) y = H - h;
    if (vista === 'p') y = Math.max(y, Math.min(206 - h * 0.03, H - (H < 720 ? 160 : 180) - 0.7 * h)); // in verticale la casa resta sotto il testo e la vasca sopra i comandi
    R = { x: (W - w) / 2, y, w, h }; misuraAlto();
  }
  misura(); let wPrec = innerWidth; addEventListener('resize', () => { if (isMobile && innerWidth === wPrec) return; wPrec = innerWidth; misura(); ScrollTrigger.refresh(); });

  const proietta = (t, p) => { const c = CAMERA[vista](t), s = (a, b) => a.map((v, i) => v - b[i]), n = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], D = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; const f = n(s(c.T, c.P)), r = n(X(f, [0, 0, 1])), u = X(r, f), v = s(p, c.P), z = D(v, f), k = c.f / 36; return [R.x + R.w * (0.5 + (k * D(v, r)) / z), R.y + R.h / 2 - R.w * ((k * D(v, u)) / z - c.sh)]; };

  /* ── testi delle fasi */
  const fase = $('#fase'), fT = $('#faseT'), fP = $('#faseP'), quote = $('#quote');
  const scrivi = (t, p) => { if (fT.dataset.t === t && fP.textContent === p) return; const nuovo = fT.dataset.t !== t; fT.dataset.t = t; fP.textContent = p; if (nuovo) { fT.innerHTML = t.split(' ').map((w) => `<span class="riga"><span>${w}</span></span>`).join(' '); gsap.fromTo(fT.querySelectorAll('.riga > span'), { yPercent: 115 }, { yPercent: 0, duration: 0.8, ease: 'power4.out', stagger: 0.045 }); } gsap.fromTo(fP, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.6, delay: nuovo ? 0.16 : 0, ease: 'power2.out', overwrite: true }); };
  const Q = FASI.map((f) => { if (!f.q) return null; const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = `<path pathLength="1" stroke-dasharray="1"/><circle r="5"/><rect height="36" rx="18"/><text>${f.q[0]}</text>`; quote.append(g); return { g, l: g.children[0], c: g.children[1], r: g.children[2], t: g.children[3] }; });
  const quota = (t, op) => FASI.forEach((f, i) => { const q = Q[i]; if (!q) return; const da = f.q[2], v = op * span(t, da - 0.012, da + 0.012) * (1 - span(t, f.a - 0.014, f.a - 0.002)); q.g.style.opacity = v.toFixed(3); if (v <= 0) return; const [x, y] = proietta(t, f.q[1]), w = q.w || (q.w = q.t.getComputedTextLength() + 32), giu = H - y > 74 ? 1 : 0, bx = clamp(x + (giu ? 24 : 60), 12, W - w - 12), by = giu ? Math.min(y + 34, H - 46) : y - 18; q.l.setAttribute('d', `M${x} ${y}L${bx + 18} ${by + 18}`); q.l.style.strokeDashoffset = 1 - v; q.c.setAttribute('cx', x); q.c.setAttribute('cy', y); q.r.setAttribute('x', bx); q.r.setAttribute('y', by); q.r.setAttribute('width', w); q.t.setAttribute('x', bx + 16); q.t.setAttribute('y', by + 23.5); });

  /* ── scelta: rivestimento e notte */
  const ora = $('#ora'), prendi = (r, n) => { const k = r + (n ? '-n' : ''); if (!HD[k]) { HD[k] = { img: null }; HD[k].p = carica(foto(r, n)).then((i) => { HD[k].img = i; st.firma = ''; return i; }); } return HD[k]; };
  const notte = (v) => { ora.setAttribute('aria-checked', v); $('#oraT').textContent = v ? 'Torna al giorno' : 'Accendi la notte'; if (v) prendi(st.riv, 1); gsap.to(st, { notte: v ? 1 : 0, duration: v ? 2.4 : 1.5, ease: 'power1.inOut', overwrite: 'auto' }); };
  ora.addEventListener('click', () => { st.tocco = true; notte(ora.getAttribute('aria-checked') !== 'true'); });
  $('#riv').addEventListener('change', async (e) => { const r = e.target.value; scelta.riv = r; riepiloga(); const n = ora.getAttribute('aria-checked') === 'true'; await Promise.all([prendi(r, 0).p, n ? prendi(r, 1).p : 0]); if (scelta.riv !== r) return; st.da = st.riv; st.riv = r; gsap.fromTo(st, { onda: 0 }, { onda: 1, duration: 1.5, ease: 'power2.inOut', overwrite: 'auto', onComplete: () => { st.da = null; } }); });

  const buio = document.createElement('canvas'), bx = buio.getContext('2d');
  function finale(r, n, dst) { // giorno → si fa buio → si accendono le luci
    const d = HD[r]?.img, k = HD[r + '-n']?.img; if (!d) return false; const [x, y, w, h] = [R.x * dpr, R.y * dpr, R.w * dpr, R.h * dpr];
    if (n < 1 || !k) dst.drawImage(d, x, y, w, h);
    if (n > 0) { const s = liscia(span(n, 0, 0.6)); if (n < 1 || !k) { dst.save(); dst.globalCompositeOperation = 'source-atop'; dst.globalAlpha = 0.86 * s; dst.fillStyle = '#0a1c36'; dst.fillRect(0, 0, cv.width, cv.height); dst.restore(); } if (k) { dst.save(); dst.globalAlpha = liscia(span(n, 0.42, 1)); dst.drawImage(k, x, y, w, h); dst.restore(); } }
    return true;
  }
  function dipingi(f, n, t) {
    F.punta(f); const u = f > NF - 1.03, x = R.x * dpr, y = R.y * dpr, w = R.w * dpr, h = R.h * dpr; cx.globalAlpha = 1; cx.clearRect(0, 0, cv.width, cv.height);
    if (u && HD[st.riv]?.img) {
      if (st.da && st.onda < 1) {
        finale(st.da, n, cx); if (buio.width !== cv.width || buio.height !== cv.height) { buio.width = cv.width; buio.height = cv.height; }
        bx.setTransform(1, 0, 0, 1, 0, 0); bx.clearRect(0, 0, buio.width, buio.height); bx.save(); bx.beginPath(); const X = (st.onda * 1.3 - 0.15) * cv.width; bx.moveTo(0, 0); for (let j = 0; j <= 40; j++) { const yy = (j / 40) * cv.height; bx.lineTo(X + Math.sin(j * 0.55 + t * 5) * 26 * dpr + Math.sin(j * 0.21 - t * 3) * 34 * dpr, yy); } bx.lineTo(0, cv.height); bx.closePath(); bx.clip(); finale(st.riv, n, bx); bx.restore();
        // l'onda cancella il vecchio e porta il nuovo
        cx.save(); cx.globalCompositeOperation = 'source-over'; cx.drawImage(buio, 0, 0); cx.restore();
      } else finale(st.riv, n, cx);
      return;
    }
    const a = Math.floor(f), q = liscia(span(f - a, 0.12, 0.88)), B0 = F.ha(a) || F.vicino(f), B1 = q > 0.02 ? F.ha(a + 1) : null; if (!B0) return;
    cx.drawImage(B0, x, y, w, h); if (B1 && F.ha(a)) { cx.globalAlpha = q; cx.drawImage(B1, x, y, w, h); cx.globalAlpha = 1; }
  }

  const opa = (el, v) => { const o = v.toFixed(3); if (el._o !== o) { el._o = o; el.style.opacity = o; el.style.visibility = v < 0.004 ? 'hidden' : 'visible'; } };
  const apre = $('#apre'), cielo = $('#cielo'), nt = $('.notte'), luna = $('.cielo .luna'), sce = $('#scelta'), tuffo = $('#tuffo'), testa = $('#testa'), righe = $$('.apre h1 .r > span'), par = [$('.apre p'), $('.apre__t')];
  let lenti = 0;
  function quadro(t, dt) {
    st.sv += (st.s - st.sv) * Math.min(1, dt * (isMobile ? 14 : 9)); if (Math.abs(st.s - st.sv) < 0.0004) st.sv = st.s; const s = st.sv;
    const e = clamp(s / TRATTI[0]), c = clamp((s - INIZI[1]) / TRATTI[1]), sc = clamp((s - INIZI[2]) / TRATTI[2]), d = clamp((s - INIZI[3]) / TRATTI[3]);
    /* apertura */
    if (e < 1) { galleggia(t, dt, e); if (A) A.disegna(t); const k = liscia(e); alto.style.transform = `translate3d(0,${(-k * H * 0.14).toFixed(1)}px,0) scale(${(1 + k * 0.1).toFixed(4)})`; opa(apre, 1 - span(e, 0.05, 0.4)); righe.forEach((r, i) => { if (st.tit) r.style.transform = `translateY(${(-60 * liscia(span(e, i * 0.05, 0.45))).toFixed(1)}%)`; }); }
    opa(alto, e < 1 ? 1 : 0); opa(cielo, liscia(span(e, 0.42, 0.96)));
    /* cantiere */
    const f0 = clamp((c - 0.015) / 0.965) * (NF - 1), via = st.s - (st.sp ?? st.s); st.sp = st.s; if (via) { st.dir = Math.sign(via); st.tm = t; }
    // da fermi si finisce sempre su un fotogramma intero, nel verso in cui si stava scorrendo: niente doppie immagini
    let T = f0; if (t - (st.tm || 0) > 0.12) T = st.dir < 0 ? Math.floor(f0 + 0.02) : Math.ceil(f0 - 0.02); else if (st.fv !== undefined && Math.abs(st.fv - f0) < 1) T = st.dir < 0 ? Math.min(f0, st.fv) : Math.max(f0, st.fv);
    st.fv = st.fv === undefined || Math.abs(T - st.fv) > 3 ? T : st.fv + (T - st.fv) * Math.min(1, dt * 11); if (Math.abs(T - st.fv) < 0.004) st.fv = T;
    const f = st.fv, tc = f / (NF - 1), n = st.notte * liscia(span(sc, 0.0, 0.1)), zoom = liscia(d);
    if (!st.tocco) { const vuole = sc > 0.6 && s === st.s || sc > 0.68; if (vuole !== (ora.getAttribute('aria-checked') === 'true')) notte(vuole); }
    const firma = [f.toFixed(2), n.toFixed(3), st.riv, st.onda.toFixed(3), W, H].join(); if (e > 0 && (firma !== st.firma || F.nuovo)) { st.firma = firma; F.nuovo = false; dipingi(f, n, t); }
    const su = (1 - liscia(e)) * (H - Math.max(0, R.y)) * 1.02; const [zx, zy] = zoom > 0 ? proietta(1, [1.2, 0.4, -0.9]) : [0, 0]; if (zoom > 0) cv.style.transformOrigin = `${zx}px ${zy}px`;
    cv.style.transform = zoom > 0 ? `scale(${(1 + zoom * zoom * 6).toFixed(4)})` : `translate3d(${(P.sx * -5 * (1 - sc)).toFixed(2)}px,${su.toFixed(1)}px,0) scale(1.008)`; opa(cv, e > 0 ? 1 : 0);
    opa(nt, n); luna.style.opacity = span(n, 0.3, 0.9).toFixed(3); luna.style.transform = `translate3d(${(P.sx * 9).toFixed(1)}px,${((1 - liscia(n)) * H * 0.34 + P.sy * 6).toFixed(1)}px,0)`; opa(tuffo, liscia(span(d, 0.35, 0.92)));
    /* testi */
    let i = FASI.findIndex((x) => tc < x.a); const inScelta = sc > 0.04; if (inScelta) { const r = RIV.find((x) => x.id === scelta.riv); scrivi(n > 0.5 && !st.da ? 'Di notte si accende' : 'Scegli il rivestimento', n > 0.5 && !st.da ? 'Fari a luce bianca nelle pareti e nei gradini. Il colore dell’acqua lo decide il rivestimento.' : `${r.n}. ${r.p}`); } else if (e > 0.7) scrivi(FASI[i].t, FASI[i].p);
    opa(fase, span(e, 0.8, 1) * (1 - span(d, 0, 0.2))); quota(tc, e >= 1 && sc < 0.03 ? 1 : 0); const vs = span(sc, 0.05, 0.16) * (1 - span(d, 0, 0.18)); opa(sce, vs); if (sc > 0 || c > 0.8) { if (!st.pre) { st.pre = 1; prendi('azzurro', 0); prendi('azzurro', 1); } } if (sc > 0.02 && !st.pre2) { st.pre2 = 1; prendi('azzurro', 0).p.then(() => { RIV.forEach((r) => prendi(r.id, 0)); }); }
    const ch = n > 0.45 || d > 0.45; if (st.ch !== ch) { st.ch = ch; palco.classList.toggle('buio', ch); tinta(); }
    const solo = e > 0.55 && zona === 'viaggio'; if (st.solo !== solo) { st.solo = solo; testa.classList.toggle('solo', solo); }
    if (e < 0.9 && A) { lenti = dt > 0.034 ? lenti + 1 : Math.max(0, lenti - 0.5); if (lenti > 40) { lenti = 0; A.alleggerisci(); } }
  }
  /* testata: chiara sulle zone scure, si ritira scendendo */
  let zona = 'viaggio', yP = 0; const tinta = () => testa.classList.toggle('chiaro', zona === 'viaggio' ? !!st.ch : zona === 'scura');
  for (const [q, z] of [['#cantiere', 'viaggio'], ['#misure', 'scura'], ['#dove', 'chiara'], ['#metodo', 'chiara'], ['.domande', 'chiara'], ['#contatti', 'scura']]) ScrollTrigger.create({ trigger: q, start: 'top 40px', end: 'bottom 40px', onToggle: (x) => { if (x.isActive) { zona = z; tinta(); if (z !== 'viaggio') { st.solo = false; testa.classList.remove('solo'); } } } });
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (x) => { const y = x.scroll(); if (Math.abs(y - yP) > 12) { testa.classList.toggle('via', y > yP && zona !== 'viaggio'); yP = y; } } });
  ScrollTrigger.create({ trigger: viaggio, start: 'top top', end: 'bottom bottom', onUpdate: (x) => { st.s = x.progress * TOT; }, onRefresh: (x) => { st.s = x.progress * TOT; } });

  /* ── sezioni sotto */
  $$('.posto img').forEach((im) => gsap.fromTo(im, { yPercent: -9 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: im.parentNode, start: 'top bottom', end: 'bottom top', scrub: true } }));
  $$('.metodo__l li').forEach((li) => gsap.fromTo(li, { '--pieno': 0 }, { '--pieno': 1, ease: 'none', scrollTrigger: { trigger: li, start: 'top 72%', end: 'bottom 52%', scrub: 0.6 } }));
  $$('.dove h2, .metodo h2, .domande h2, .contatti h2').forEach((h) => { h.innerHTML = h.textContent.split(' ').map((w) => `<span class="w"><span class="c">${w}</span></span>`).join(' '); gsap.from(h.querySelectorAll('.c'), { yPercent: 115, duration: 0.95, ease: 'power4.out', stagger: 0.05, scrollTrigger: { trigger: h, start: 'top 86%' } }); });
  gsap.fromTo('.contatti .luna', { y: 260 }, { y: 0, ease: 'none', scrollTrigger: { trigger: '#contatti', start: 'top 80%', end: 'bottom bottom', scrub: 0.8 } });
  let vistaOk = true; new IntersectionObserver(([x]) => { vistaOk = x.isIntersecting; }).observe(viaggio);
  let t0 = performance.now(); st.sv = st.s; const presto = params.has('subito') || st.s > 0.1;
  await Promise.race([Promise.all([document.fonts.ready, ...gimg.map((g) => g.decode().catch(() => {}))]), new Promise((r) => setTimeout(r, 2500))]);
  if (A) { quadro(t0 / 1000, 0.016); $('#acqua').classList.add('on'); }
  F.carica(); root.classList.remove('is-boot'); root.classList.add('is-ready');
  gsap.ticker.add(() => { const n = performance.now(), dt = Math.min(0.05, (n - t0) / 1000); t0 = n; if (vistaOk && !document.hidden) quadro(n / 1000, dt); });
  const tl = gsap.timeline({ onComplete: () => { st.tit = true; } });
  tl.from(righe, { yPercent: 112, duration: 1.15, ease: 'power4.out', stagger: 0.1 }, 0.05).from(par, { y: 22, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.1 }, 0.55);
  [0, 1, 2].forEach((k) => tl.to(st, { ['e' + k]: 1, duration: 1.9, ease: 'expo.out' }, 0.15 + k * 0.16)); if (presto) tl.progress(1);
  ScrollTrigger.refresh(); if (location.hostname === '127.0.0.1') window.__L = { st, TRATTI, INIZI, TOT, yDi, lenis, vai: (s) => { if (lenis) lenis.scrollTo(yDi(s), { immediate: true, force: true }); else scrollTo(0, yDi(s)); st.s = st.sv = s; }, F, A };
}
