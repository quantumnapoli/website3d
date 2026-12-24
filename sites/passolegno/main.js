// PASSOLEGNO — regia. Lo scroll posa il parquet dentro una stanza vera; poi lo posa chi guarda.
import { gsap, ScrollTrigger, smoothScroll, createPointer, reducedMotion, clamp, lerp, span } from './_shared/engine/flat/index.js';
import { LEGNI, PARETI, POSA_EU, FONDI } from './dati.js';
import { SCHEMI, posa, disegna, caso } from './schemi.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
const params = new URLSearchParams(location.search), fermo = reducedMotion || params.has('fermo');
let mobile = matchMedia('(max-width:860px)').matches;
const lisc = (t) => t * t * (3 - 2 * t), dprDi = (m = 1.5) => Math.min(devicePixelRatio || 1, mobile ? 1.75 : m);
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
const tavole = new Map(), tavola = (id) => { if (!tavole.has(id)) tavole.set(id, (async () => { const i = new Image(); i.src = `media/legno-${id}.webp`; await i.decode(); return i; })()); return tavole.get(id); };
const visto = (e, f, margine = '300px') => { const o = new IntersectionObserver((v) => { if (v.some((x) => x.isIntersecting)) { o.disconnect(); f(); } }, { rootMargin: margine }); o.observe(e); };
const scelta = { legno: 'naturale', schema: 'italiana', parete: 'celeste' }, ascolta = []; const cambia = (k, v, da) => { scelta[k] = v; ascolta.forEach((f) => f(k, v, da)); };
const legnoDi = (id) => LEGNI.find((l) => l.id === id);
if (fermo) root.classList.add('fermo');

const webgl = !params.has('nogl') && (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
if (!webgl) root.classList.add('no-webgl');

const lenis = smoothScroll();
menu(); viaggio(); legni(); schemi(); cantiere(); finiture(); restauro(); caldo(); campioni(); preventivo(); modulo(); denti();
window.addEventListener('load', () => ScrollTrigger.refresh());
document.fonts?.ready.then(() => ScrollTrigger.refresh());

/* ───────── la stanza ───────── */
async function viaggio() {
  const palco = $('#palco'), cv = $('#gl'), apre = $('#apre'), targhe = $$('.targa').map((e) => ({ e, a: +e.dataset.a, b: +e.dataset.b })), banco = $('#banco'), terra = $('#terra'), mano = $('#mano'), conta = $('#conta'), testa = $('.testa');
  comandi();
  const s = { q: 0, intro: fermo ? 1 : 0, p: 0 }; let W, H, S = null, studio = false, manuale = false, vis = true; const P = createPointer(); const apri = 0.5;
  const misura = () => { mobile = matchMedia('(max-width:860px)').matches; W = palco.clientWidth; H = fermo ? innerHeight : palco.clientHeight; if (S) { S.misura(W, H); if (mobile) S.bordo((W / 2) / (920 * Math.max(W / 1800, H / 2000)) * 1.9 + 0.4); } };
  const inq = () => { // tre inquadrature: apertura, tutta la stanza, banco di posa
    const a = lisc(span(s.q, 0.02, 0.2)), b = lisc(span(s.q, 0.72, 0.8)), bw = mobile ? 0 : banco.offsetWidth - 22, bh = mobile ? banco.offsetHeight : 0, dente = mobile ? 18 : 34;
    const A = mobile ? [0, H * 0.4, W, H * 0.6, 0.41, 0.72, 1] : [0, 0, W * 0.655, H, 0.36, 0.7, 1.06], B = [0, 0, W, H, mobile ? 0.47 : 0.5, mobile ? 0.6 : 0.72, 1], C = mobile ? [0, 0, W, H - bh + 20, 0.5, 0.78, 1] : [0, 0, W - bw, H, 0.42, 0.7, 1];
    const v = A.map((x, i) => lerp(lerp(x, B[i], a), C[i], b)); S.inquadra(...v);
    const via = a; S.via(lerp(mobile ? -0.7 : -0.9, mobile ? -0.6 : 0.2, a), lerp(mobile ? 1.1 : 1.15, mobile ? 1.2 : 1.5, a)); if (mobile) S.taglio(99999, lerp(H * 0.44, -40, via), -999, dente); else S.taglio(lerp(W * 0.64, W + 60, via), -999, -999, dente);
    gsap.set(apre, mobile ? { yPercent: -112 * lisc(span(s.q, 0.01, 0.16)) } : { xPercent: 104 * lisc(span(s.q, 0.02, 0.18)) });
    const bt = $('.bt', apre); if (mobile) gsap.set(bt, { autoAlpha: 1 - span(s.q, 0.005, 0.03) });
    gsap.set($('#muro'), { autoAlpha: a < 1 ? 1 : 0 });
    const c = lisc(span(s.q, 0.72, 0.79)); gsap.set(banco, { autoAlpha: c > 0 ? 1 : 0, [mobile ? 'yPercent' : 'xPercent']: 105 * (1 - c), x: 0, y: 0 });
  };
  const testi = () => targhe.forEach(({ e, a, b }) => { const i = lisc(span(s.q, a, a + 0.035)), o = lisc(span(s.q, b - 0.03, b)); gsap.set(e, { autoAlpha: i > 0 && o < 1 ? 1 : 0, xPercent: -104 * (1 - i) - 104 * o }); });
  const guida = () => (s.intro < 1 ? apri * s.intro : lerp(apri, 1, span(s.q, 0.02, 0.7)));
  const dilloConta = () => { const k = S.conta(), m = Math.round(k * S.area * 10) / 10; conta.textContent = k >= 1 ? `Stanza finita: ${S.n} doghe, ${SCHEMI[S.schema].nome.toLowerCase()}.` : k <= 0 ? (mobile ? 'Passa il dito sul pavimento.' : 'Passa il mouse sul pavimento: le doghe vanno al loro posto.') : `Posati circa ${String(m).replace('.', ',')} m² su ${S.area}.`; };
  misura();
  if (!fermo) ScrollTrigger.create({ trigger: '#viaggio', start: 'top top', end: 'bottom bottom', onUpdate: (t) => { s.q = t.progress; testa.classList.toggle('via', mobile && s.q > 0.775 && s.q < 0.997); }, onRefresh: (t) => { s.q = t.progress; misura(); } });
  if (!webgl) { root.classList.add('pronto'); root.classList.remove('is-boot'); if (!fermo) gsap.ticker.add(() => { gsap.set(apre, mobile ? { yPercent: -112 * span(s.q, 0.01, 0.16) } : { xPercent: 104 * span(s.q, 0.02, 0.18) }); testi(); }); return; }
  const { creaStanza } = await import('./stanza.js');
  try { S = await creaStanza(cv, { mobile }); } catch (e) { root.classList.add('no-webgl', 'pronto'); return; }
  window.__S = S; misura();
  if (fermo) { palco.classList.add('studio'); S.subito('italiana'); const q = () => (mobile ? S.inquadra(0, H * 0.4, W, H * 0.6, 0.41, 0.72) : S.inquadra(0, 0, W * 0.62, H, 0.36, 0.7)); q(); S.taglio(99999, -999, -999, 30); S.disegna(0, true); root.classList.add('pronto'); addEventListener('resize', () => { misura(); q(); S.disegna(0, true); }); }
  else {
    root.classList.add('pronto'); S.scorri(0); S.ora(); gsap.to(s, { intro: 1, duration: params.has('pronto') ? 0.01 : 2.6, ease: 'power2.out', delay: 0.15 });
    gsap.from($$('h1 span'), { yPercent: 40, autoAlpha: 0, duration: 1, stagger: 0.09, ease: 'power3.out' });
    new IntersectionObserver((v) => { vis = v[0].isIntersecting; }).observe(palco); addEventListener('resize', misura);
    let uq = -1, up = -1; gsap.ticker.add((t, d) => { if (!vis) return; const st = s.q > 0.775; if (st !== studio) { studio = st; palco.classList.toggle('studio', st); if (!st && s.q < 0.72) manuale = false; }
      if (s.q < 0.7 && manuale) manuale = false; if (s.q !== uq) { inq(); testi(); uq = s.q; }
      const p = guida(); if (!manuale && p !== up) { S.scorri(p); up = p; } if (manuale) up = -1; S.mouse(P.sx, P.sy); S.disegna(Math.min(d / 1000, 0.05)); });
  }

  /* il banco: schema, legno, parete */
  ascolta.push((k, v) => { if (k === 'schema') { manuale = true; fermo ? (S.subito(v), S.disegna(0, true)) : S.cambiaSchema(v); setTimeout(dilloConta, fermo ? 0 : 1000); } if (k === 'legno') { $('#nLegno').textContent = legnoDi(v).nome; S.cambiaLegno(v, fermo ? 0 : 1.5).then(() => fermo && S.disegna(0, true)); }
    if (k === 'parete') { const p = PARETI.find((x) => x.id === v), o = { k: p.vera ? 1 : 0 }; if (fermo) { S.parete(p.vera ? null : p.hex, p.vera ? 0 : 1); S.disegna(0, true); return; } if (!p.vera && !tinta) S.parete(p.hex, 0); gsap.to(stato, { k: p.vera ? 0 : 1, duration: 0.8, ease: 'power2.inOut', overwrite: true, onUpdate: () => S.parete(colore(p), stato.k) }); if (!p.vera) { da = attuale.clone ? attuale : attuale; } tinta = !p.vera; } });
  const stato = { k: 0 }; let tinta = false, attuale = null, da = null; const colore = (p) => (p.vera ? attuale : (attuale = p.hex));
  attuale = '#6fa3c8';
  const u = { a: 3.2, b: 1.2 }; const segna = (px, py) => gsap.set(mano, { x: px, y: py });
  $('#vuota').addEventListener('click', () => { manuale = true; S.tutte(0, 0.35); if (fermo) { S.ora(); S.disegna(0, true); } terra.focus({ preventScroll: true }); dilloConta(); });
  $('#riempi').addEventListener('click', () => { manuale = true; S.tutte(1, 1); if (fermo) { S.ora(); S.disegna(0, true); } dilloConta(); });
  const passa = (e, r) => { const b = cv.getBoundingClientRect(), g = S.aTerra(e.clientX - b.left, e.clientY - b.top); segna(e.clientX - b.left, e.clientY - b.top); if (!g) return; u.a = g[0]; u.b = g[1]; if (manuale && S.vicino(g[0], g[1], r)) { dilloConta(); if (fermo) { S.ora(); S.disegna(0, true); } } };
  terra.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') mano.classList.add('su'); }); terra.addEventListener('pointerleave', () => mano.classList.remove('su'));
  terra.addEventListener('pointermove', (e) => passa(e, e.pointerType === 'mouse' ? 0.3 : 0.5)); terra.addEventListener('pointerdown', (e) => { mano.classList.add('su'); passa(e, 0.55); });
  terra.addEventListener('keydown', (e) => { const m = { ArrowLeft: [0.3, -0.25], ArrowRight: [-0.3, 0.25], ArrowUp: [-0.25, -0.3], ArrowDown: [0.25, 0.3] }[e.key];
    if (m) { e.preventDefault(); u.a = clamp(u.a + m[0], 0, 4.4); u.b = clamp(u.b + m[1], 0, 4.3); manuale = true; S.vicino(u.a, u.b, 0.42); const [x, y] = S.aSchermo(u.a, u.b); segna(clamp(x, 0, W), clamp(y, 0, H)); mano.classList.add('su'); }
    else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); manuale = true; S.prossime(1); } else return; if (fermo) { S.ora(); S.disegna(0, true); } dilloConta(); });
}

function comandi() {
  const icona = (t) => { const c = document.createElement('canvas'); c.width = 240; c.height = 150; return c; };
  $('#fSchema').append(...Object.entries(SCHEMI).map(([id, x]) => { const o = el('label', 'op', `<input type="radio" name="schema" value="${id}" ${id === scelta.schema ? 'checked' : ''}><i></i>${x.nome}`), c = icona(); c.style.cssText = `display:block;width:100%;height:${mobile ? 34 : 58}px;object-fit:cover`; $('i', o).append(c);
    const g = c.getContext('2d'); g.fillStyle = '#9ed0ee'; g.fillRect(0, 0, 240, 150); const px = 105; posa(id, -0.4, -0.4, 2.7, 1.9).forEach((d, k) => { g.save(); g.translate(d.x * px, d.y * px); const m = new DOMMatrix([d.wx, d.wy, -d.ax, -d.ay, 0, 0]); g.transform(m.a, m.b, m.c, m.d, 0, 0); const L = d.L * px, w = d.W * px, t = -d.shear * w / 2; g.beginPath(); g.moveTo(-w / 2, -L / 2 - t); g.lineTo(w / 2, -L / 2 + t); g.lineTo(w / 2, L / 2 + t); g.lineTo(-w / 2, L / 2 - t); g.closePath(); g.fillStyle = ['#e2bd8c', '#d4a872', '#eccb9e', '#c99a62'][k % 4]; g.fill(); g.strokeStyle = '#14213d'; g.lineWidth = 1.6; g.stroke(); g.restore(); }); return o; }));
  $('#fLegno').append(...LEGNI.map((l) => el('label', 'op', `<input type="radio" name="legno" value="${l.id}" aria-label="${l.nome}" ${l.id === scelta.legno ? 'checked' : ''}><i style="background-color:${l.tinta};background-image:url(media/legno-${l.id}.webp)"></i>`)));
  $('#fMuro').append(...PARETI.map((l) => el('label', 'op', `<input type="radio" name="parete" value="${l.id}" aria-label="${l.nome}" ${l.id === scelta.parete ? 'checked' : ''}><i style="background:${l.hex}"></i>`)));
  $('#banco').addEventListener('change', (e) => { if (scelta[e.target.name] !== e.target.value) cambia(e.target.name, e.target.value, 'banco'); }); $('#banco').addEventListener('submit', (e) => e.preventDefault());
}

/* ───────── legni: cinque assi in piedi ───────── */
function legni() {
  const box = $('#rastrello'), sch = $('#scheda');
  const mostra = (id, fuoco) => { $$('.asse', box).forEach((b) => { const si = b.dataset.id === id; b.setAttribute('aria-selected', si); b.tabIndex = si ? 0 : -1; if (si && fuoco) b.focus(); }); const l = legnoDi(id); sch.innerHTML = `<h3>${l.nome}</h3><p>${l.testo}</p><p><b>Dove</b>${l.dove}</p><p><b>Con la luce</b>${l.luce}</p>`; if (!fermo) gsap.from(sch.children, { y: 18, autoAlpha: 0, duration: 0.5, stagger: 0.05, ease: 'power3.out' }); };
  LEGNI.forEach((l) => { const b = el('button', 'asse', `<canvas width="1024" height="1536" aria-hidden="true"></canvas><span>${l.nome}</span>`); b.type = 'button'; b.dataset.id = l.id; b.setAttribute('role', 'tab'); b.setAttribute('aria-label', l.nome); b.setAttribute('aria-controls', 'scheda'); b.style.background = l.tinta; b.addEventListener('click', () => mostra(l.id)); if (matchMedia('(hover:hover)').matches) b.addEventListener('pointerenter', () => { if (b.getAttribute('aria-selected') !== 'true') mostra(l.id); }); box.append(b); });
  box.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const i = LEGNI.findIndex((l) => l.id === $('[aria-selected=true]', box).dataset.id); mostra(LEGNI[(i + d + 5) % 5].id, true); });
  mostra('naturale');
  visto(box, () => $$('.asse', box).forEach(async (b, n) => { const im = await tavola(b.dataset.id), c = $('canvas', b), g = c.getContext('2d'); if (mobile) { c.width = 512; c.height = 768; g.scale(0.5, 0.5); } g.imageSmoothingQuality = 'high'; [1, 6, 2, 4].forEach((k, i) => { const x = i * 256; g.drawImage(im, ((k + n) % 8) * 256, 0, 256, 1536, x, 0, 256, 1536); g.fillStyle = 'rgba(30,16,6,.5)'; g.fillRect(x - 1.5, 0, 3, 1536); g.fillStyle = 'rgba(255,240,220,.16)'; g.fillRect(x + 1.5, 0, 2, 1536); });
    [[0, 420], [1, 1110], [2, 700], [3, 1290]].forEach(([i, y]) => { g.fillStyle = 'rgba(30,16,6,.5)'; g.fillRect(i * 256, y, 256, 3); }); }), '900px');
  if (!fermo) gsap.from('.asse', { yPercent: 118, rotation: (i) => (i % 2 ? 5 : -4), stagger: 0.12, ease: 'power2.out', duration: 1, scrollTrigger: { trigger: box, start: 'top 100%', end: 'top 30%', scrub: 0.6 } });
}

/* ───────── schemi: le stesse doghe si rimettono in un altro ordine ───────── */
function schemi() {
  const cv = $('#tavolo'), g = cv.getContext('2d'), li = $$('#voci li'), ord = ['correre', 'italiana', 'ungherese']; let W, H, px, F, im, q = 0, u = -1, attiva = -1;
  const misura = () => { const b = cv.getBoundingClientRect(); W = b.width; H = b.height; const d = dprDi(); cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); px = mobile ? 210 : clamp(W * 0.2, 230, 380);
    const x0 = mobile ? -0.1 : W * 0.44 / px, y0 = mobile ? 0.36 : -0.2, x1 = W / px + 0.1, y1 = mobile ? H * 0.45 / px : H / px + 0.2, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const L = ord.map((t) => posa(t, x0, y0, x1, y1).filter((d) => d.x > x0 - (mobile ? 1 : 0.02) && (!mobile || d.y + Math.abs(d.ay) * d.L / 2 < y1 + 0.24) && (!mobile || d.y > y0 - 0.5)).map((d) => ({ ...d, an: Math.atan2(d.ay, d.ax), r: Math.hypot(d.x - cx, d.y - cy) })).sort((a, b) => a.r - b.r)), n = Math.max(...L.map((l) => l.length));
    F = Array.from({ length: n }, (_, i) => L.map((l) => l[i] || null)); u = -1; };
  const fra = (a, b, t, i) => { const z = a || b, k = lisc(t), alto = Math.sin(Math.PI * t); let an = (b || z).an - (a || z).an; while (an > Math.PI / 2) an -= Math.PI; while (an < -Math.PI / 2) an += Math.PI; const A = (a || z).an + an * k, e = (c) => lerp((a || z)[c], (b || z)[c], k), gr = a && b ? 1 : a ? 1 - k : k;
    return { x: e('x') + (a && b ? 0 : (caso(i) - 0.5) * 2 * (1 - gr)), y: e('y') - alto * 0.06 - (a && b ? 0 : (1 - gr) * 3.4), ax: Math.cos(A), ay: Math.sin(A), wx: -Math.sin(A), wy: Math.cos(A), L: e('L'), W: e('W'), shear: e('shear'), alto: alto * 0.5 + (a && b ? 0 : (1 - gr) * 0.7) }; };
  const dis = () => { if (!im || !F) return; g.clearRect(0, 0, W, H); const f = q * 2, s = Math.min(1, Math.floor(f)), t = f - s; const giu = [], su = [];
    F.forEach((l, i) => { const r = clamp((t * 1.5 - 0.1 - (i / F.length) * 0.6) / 0.6); if (!l[s] && !l[s + 1]) return; if ((!l[s] && r <= 0) || (!l[s + 1] && r >= 1)) return; const d = fra(l[s], l[s + 1], r, i); (d.alto > 0.01 ? su : giu).push([d, i]); });
    for (const [d, i] of [...giu, ...su.sort((a, b) => a[0].alto - b[0].alto)]) { g.save(); const z = 1 + d.alto * 0.16; g.translate(d.x * px, d.y * px); g.scale(z, z); disegna(g, im, d, i, px, d.alto); g.restore(); } };
  const testo = (n) => { if (n === attiva) return; const giu = n > attiva; attiva = n; li.forEach((e, i) => gsap.to(e, { autoAlpha: i === n ? 1 : 0, y: i === n ? 0 : giu === i < n ? -26 : 26, duration: 0.45, ease: 'power3.out', overwrite: true })); };
  visto(cv, async () => { im = await tavola('miele'); misura(); if (fermo) q = 0.5; dis(); addEventListener('resize', () => { misura(); dis(); });
    if (!fermo) gsap.ticker.add(() => { if (Math.abs(q - u) > 0.0004) { u = q; dis(); } }); }, '1200px');
  if (!fermo) { testo(0); ScrollTrigger.create({ trigger: '#schemi', start: 'top top', end: 'bottom bottom', onUpdate: (t) => { const p = t.progress; q = p < 0.14 ? 0 : p < 0.42 ? 0.5 * span(p, 0.14, 0.42) : p < 0.58 ? 0.5 : 0.5 + 0.5 * span(p, 0.58, 0.86); testo(q < 0.26 ? 0 : q < 0.76 ? 1 : 2); } }); }
}

/* ───────── cantiere: due riprese vere, la seconda entra con un bordo a denti ───────── */
function cantiere() {
  const B = $('#scenaB'), vid = [$('#vPosa'), $('#vLeviga')], carte = $$('.carta').map((e) => ({ e, a: +e.dataset.a, b: +e.dataset.b })), gr = $$('.grane i');
  visto($('#cantiere'), () => vid.forEach((v) => { v.src = v.dataset.src; v.load(); }), '1400px');
  new IntersectionObserver((v) => vid.forEach((x) => (v[0].isIntersecting && !fermo ? x.play().catch(() => {}) : x.pause()))).observe($('.cantiere__s'));
  if (fermo) { gr.forEach((i) => i.classList.add('on')); return; }
  const taglio = (k) => { const W = innerWidth, H = innerHeight, d = mobile ? 24 : 46, x = lerp(-d, W + d, k), n = Math.ceil(H / (2 * d)) + 1, p = ['0px 0px']; for (let i = 0; i <= n; i++) p.push(`${(x - d).toFixed(1)}px ${i * 2 * d}px`, `${(x + d).toFixed(1)}px ${(i * 2 + 1) * d}px`); p.push(`0px ${H + 4 * d}px`); return k <= 0 ? 'inset(0 100% 0 0)' : k >= 1 ? 'none' : `polygon(${p.join(',')})`; };
  ScrollTrigger.create({ trigger: '#cantiere', start: 'top 60%', end: 'bottom bottom', onUpdate: (t) => { const tot = t.end - t.start, p = clamp((t.scroll() - t.start - innerHeight * 0.6) / (tot - innerHeight * 0.6)); B.style.clipPath = taglio(lisc(span(p, 0.44, 0.64)));
    carte.forEach(({ e, a, b }) => { const i = a === 0 ? 1 : lisc(span(p, a, a + 0.06)), o = lisc(span(p, b - 0.05, b)); gsap.set(e, { autoAlpha: i > 0 && o < 1 ? 1 : 0, xPercent: 104 * (1 - i) + 104 * o }); });
    const n = p < 0.7 ? 1 : p < 0.82 ? 2 : 3; gr.forEach((e, i) => e.classList.toggle('on', i < n)); } });
}

/* ───────── finiture: la stessa stanza, vista sul riflesso ───────── */
function finiture() {
  const F = [{ n: 'Olio', l: 0.14, s: 5, t: 'Il legno resta aperto, caldo sotto i piedi. I graffi si ritoccano a zone, e una volta l’anno si ridà una mano leggera.' }, { n: 'Vernice opaca', l: 0.55, s: 3.2, t: 'Una pellicola sottile che non si nota. Si lava con un panno umido: è la scelta più pratica con bambini e animali.' }, { n: 'Vernice satinata', l: 2.3, s: 0, t: 'Riflette la finestra e fa sembrare la stanza più luminosa. Mostra di più polvere e segni.' }], box = $('#fFin'), cv = $('#lucido'), st = { l: F[1].l, s: F[1].s }; let S;
  const metti = (i) => { $$('button', box).forEach((b, k) => b.setAttribute('aria-pressed', k === i)); $('#finP').textContent = F[i].t; gsap.to(st, { l: F[i].l, s: F[i].s, duration: fermo ? 0 : 0.9, ease: 'power2.inOut', overwrite: true, onUpdate: () => { if (S) { S.finitura(st.l, st.s); S.disegna(0, true); } } }); };
  F.forEach((f, i) => { const b = el('button', '', f.n); b.type = 'button'; b.addEventListener('click', () => metti(i)); box.append(b); }); metti(1); if (!webgl) return;
  visto($('#finiture'), async () => { const { creaStanza } = await import('./stanza.js'); try { S = await creaStanza(cv, { mobile, legno: 'noce', schema: 'ungherese', nitidezza: 1.5 }); } catch { root.classList.add('no-webgl'); return; } let z = 0;
    const mis = () => { const b = cv.parentElement.getBoundingClientRect(); S.misura(b.width, b.height); S.taglio(99999, -999, -999, 30); inq(); }, inq = () => { const b = cv.parentElement; S.inquadra(0, 0, b.clientWidth, b.clientHeight, lerp(0.36, 0.46, z), lerp(0.84, 0.74, z), mobile ? 1.15 : lerp(1.75, 1.45, z)); S.disegna(0, true); };
    S.subito('ungherese'); S.finitura(st.l, st.s); mis(); addEventListener('resize', mis); if (!fermo) ScrollTrigger.create({ trigger: '#finiture', start: 'top bottom', end: 'bottom top', onUpdate: (t) => { z = t.progress; inq(); } }); }, '900px');
}

/* ───────── restauro: si passa sopra e il legno torna fuori ───────── */
function restauro() {
  const cv = $('#vecchio'), g = cv.getContext('2d'), M = document.createElement('canvas'), m = M.getContext('2d'); let A, B, W, H, d, r, q = 0, sporco = true, c = { x: 0.62, y: 0.4 }, tratti = [];
  const carica = (n) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = `media/${n}.webp`; });
  const mis = () => { W = cv.clientWidth; H = cv.clientHeight; d = dprDi(1.35); cv.width = M.width = W * d; cv.height = M.height = H * d; const s = Math.max(cv.width / A.width, cv.height / A.height); r = [(cv.width - A.width * s) / 2, (cv.height - A.height * s) / 2, A.width * s, A.height * s]; m.clearRect(0, 0, M.width, M.height); tratti.forEach(segna); sporco = true; };
  const R = () => Math.min(W, H) * (mobile ? 0.15 : 0.12) * d;
  const segna = ([x0, y0, x1, y1]) => { m.lineCap = 'round'; m.lineJoin = 'round'; m.strokeStyle = '#000'; m.lineWidth = R() * 2; m.shadowColor = '#000'; m.shadowBlur = 14 * d; m.beginPath(); m.moveTo(x0 * M.width, y0 * M.height); m.lineTo(x1 * M.width + 0.1, y1 * M.height); m.stroke(); m.shadowBlur = 0; };
  const T = document.createElement('canvas'), t = T.getContext('2d');
  const dis = () => { sporco = false; g.globalCompositeOperation = 'source-over'; g.drawImage(A, ...r); if (T.width !== cv.width || T.height !== cv.height) { T.width = cv.width; T.height = cv.height; } t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, T.width, T.height); t.drawImage(M, 0, 0);
    // la levigatrice passa da sola con lo scroll, una striscia dopo l'altra in diagonale, nel verso delle doghe
    if (q > 0) { t.save(); t.fillStyle = '#000'; t.translate(cv.width * 0.5, cv.height * 0.5); t.rotate(-0.76); const D = Math.hypot(cv.width, cv.height), n = 7, h = D / n, f = q * n; for (let i = 0; i < n; i++) { const k = clamp(f - i); if (k > 0) t.fillRect(i % 2 ? D / 2 - D * k : -D / 2, -D / 2 + i * h - 1, D * k, h + 2); } t.restore(); }
    t.globalCompositeOperation = 'source-in'; t.drawImage(B, ...r); g.drawImage(T, 0, 0); };
  const passa = (x, y) => { const s = [c.x, c.y, x, y]; tratti.push(s); if (tratti.length > 900) tratti.shift(); segna(s); c = { x, y }; sporco = true; };
  const pos = (e) => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height]; }; let su = false;
  cv.addEventListener('pointerdown', (e) => { su = true; const [x, y] = pos(e); c = { x, y }; passa(x, y); }); addEventListener('pointerup', () => { su = false; }); addEventListener('pointercancel', () => { su = false; });
  cv.addEventListener('pointerenter', (e) => { const [x, y] = pos(e); c = { x, y }; }); cv.addEventListener('pointermove', (e) => { if (su || e.pointerType === 'mouse') passa(...pos(e)); });
  cv.addEventListener('keydown', (e) => { const k = { ArrowLeft: [-0.06, 0], ArrowRight: [0.06, 0], ArrowUp: [0, -0.09], ArrowDown: [0, 0.09] }[e.key]; if (!k) return; e.preventDefault(); passa(clamp(c.x + k[0]), clamp(c.y + k[1])); });
  visto($('#restauro'), async () => { [A, B] = await Promise.all([carica('vecchio'), carica('rinato')]); mis(); if (fermo) q = 0.5; dis(); addEventListener('resize', mis); gsap.ticker.add(() => { if (sporco) dis(); }); }, '1200px');
  if (!fermo) ScrollTrigger.create({ trigger: '#restauro', start: 'top top', end: 'bottom bottom', onUpdate: (s) => { q = span(s.progress, 0.12, 0.92); sporco = !!A; } });
}

/* ───────── riscaldamento: gli strati, a gradini ───────── */
function caldo() {
  const box = $('#strati'), cv = el('canvas'), g = cv.getContext('2d'); box.append(cv); let W, H, im, su = fermo ? 1 : 0, vis = false, t = 0;
  const mis = () => { W = cv.clientWidth; H = cv.clientHeight; const d = dprDi(); cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); };
  const dis = () => { if (!im) return; g.clearRect(0, 0, W, H); const u = H / 100, dx = 34 * u, dy = 24 * u, st = [
      { n: 'Solaio', z: 0, h: 13, x: 1.1, f: '#64748f', s: '#7f8ea6' }, { n: 'Isolante', z: 13, h: 13, x: 0.86, f: '#e9bd2b', s: '#f6cf45' }, { n: 'Massetto', z: 26, h: 19, x: 0.63, f: '#cfd6de', s: '#e4e9ee' }, { n: 'Colla', z: 45, h: 2.6, x: 0.45, f: '#8a5b2c', s: '#a87443' }, { n: 'Parquet', z: 47.6, h: 7, x: mobile ? 0.36 : 0.36, f: '#d3aa78', s: '#d9b585' }], y0 = H - 2 * u;
    st.forEach((s, i) => { const k = lisc(clamp(su * 1.9 - i * 0.2)), alza = (1 - k) * -H * 1.1, X = s.x * W, z = y0 - s.z * u + alza, h = s.h * u; if (k <= 0) return; g.save();
      // faccia sopra
      const sopra = () => { g.beginPath(); g.moveTo(-dx, z - h); g.lineTo(X, z - h); g.lineTo(X + dx, z - h - dy); g.lineTo(-dx, z - h - dy); g.closePath(); };
      sopra(); g.fillStyle = s.s; g.fill();
      if (i === 4) { g.save(); sopra(); g.clip(); g.transform(1, 0, -dx / dy, 1, dx / dy * (z - h), 0); const px = 13 * u / 0.12 * 0.62; g.translate(X, z - h); g.scale(1, 0.5); const d = posa('italiana', -X / px - 1.5, -dy * 2 / px - 0.6, 0.9, 0.6); d.forEach((q, n) => { g.save(); g.translate(q.x * px, q.y * px); disegna(g, im, q, n, px); g.restore(); }); g.restore(); }
      if (i === 1) { g.save(); sopra(); g.clip(); g.lineCap = 'round'; for (const [c, w] of [['#9c1c0c', 4.2], ['#ff5a3a', 2.4]]) { g.strokeStyle = c; g.lineWidth = w * u; g.beginPath(); for (let n = 0; n < 3; n++) { const f = 0.2 + n * 0.3; g.moveTo(0, z - h - dy * f - 0.8 * u); g.lineTo(X + dx * f - 6 * u, z - h - dy * f - 0.8 * u); } g.stroke(); } g.restore(); }
      // fianco destro e faccia davanti
      g.beginPath(); g.moveTo(X, z); g.lineTo(X, z - h); g.lineTo(X + dx, z - h - dy); g.lineTo(X + dx, z - dy); g.closePath(); g.fillStyle = s.f; g.fill(); g.fillStyle = 'rgba(20,33,61,.24)'; g.fill();
      g.fillStyle = s.f; g.fillRect(-2, z - h, X + 2, h + 0.6);
      if (i === 2) { const passo = 17 * u; for (let x = passo * 0.6; x < X - 4 * u; x += passo) { const cy = z - 5.2 * u, o = fermo ? 0.6 : 0.5 + 0.5 * Math.sin(t * 1.6 - x * 0.002); const G = g.createRadialGradient(x, cy, 2 * u, x, cy - 3 * u, 14 * u); G.addColorStop(0, `rgba(255,80,40,${0.75})`); G.addColorStop(0.5, `rgba(255,120,80,${0.16 + 0.24 * o})`); G.addColorStop(1, 'rgba(255,127,102,0)'); g.fillStyle = G; g.fillRect(x - 14 * u, z - h, 28 * u, h); g.fillStyle = '#9c1c0c'; g.beginPath(); g.arc(x, cy, 3.5 * u, 0, 7); g.fill(); g.fillStyle = '#ff7a58'; g.beginPath(); g.arc(x, cy, 2.3 * u, 0, 7); g.fill(); } }
      if (i === 4) { g.fillStyle = '#b98a57'; g.fillRect(-2, z - h * 0.62, X + 2, h * 0.62); g.fillStyle = 'rgba(80,44,12,.32)'; for (let n = 0; n < 2; n++) g.fillRect(-2, z - h * (0.2 + n * 0.22), X + 2, h * 0.07); for (let x = X % (44 * u); x < X; x += 44 * u) g.fillRect(x, z - h, 1.6, h); }
      g.font = `600 ${mobile ? 15 : clamp(W * 0.0135, 16, 22)}px Albert, sans-serif`; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillStyle = i ? '#14213d' : '#fff'; if (i !== 3 && i !== 4 && i !== 2) g.fillText(s.n, X > W ? W - 18 : X - 14, z - h / 2);
      if (i === 2) { const w = g.measureText(s.n).width + 18; g.fillStyle = s.f; g.fillRect(X - w - 12, z - h, w + 12, 8.6 * u); g.fillStyle = '#14213d'; g.fillText(s.n, X - 12, z - h + 4.6 * u); }
      g.restore(); });
    // etichette di parquet e colla, tirate fuori a destra
    if (su >= 0.9) { g.globalAlpha = span(su, 0.9, 1); g.textBaseline = 'middle'; g.font = `600 ${mobile ? 15 : clamp(W * 0.0135, 16, 22)}px Albert, sans-serif`; g.fillStyle = '#14213d'; g.strokeStyle = '#14213d'; g.lineWidth = 1.6; g.textAlign = 'left'; const X = 0.36 * W + dx, yP = y0 - 53 * u - dy, ex = X + (mobile ? 12 : 60); g.beginPath(); g.moveTo(X - 6 * u, yP - 0 * u); g.lineTo(ex, yP - 10 * u); g.stroke(); g.fillText(mobile ? 'Parquet e colla' : 'Parquet prefinito e colla', ex + 8, yP - 10 * u); g.globalAlpha = 1; } };
  visto(box, async () => { im = await tavola('naturale'); mis(); dis(); addEventListener('resize', () => { mis(); dis(); }); if (fermo) return; new IntersectionObserver((v) => { vis = v[0].isIntersecting; }).observe(box); gsap.ticker.add((_, d) => { if (vis) { t += d / 1000; dis(); } }); ScrollTrigger.create({ trigger: box, start: 'top 95%', end: 'bottom 100%', scrub: true, onUpdate: (s) => { su = s.progress; } }); }, '1000px');
}

/* ───────── campioni ───────── */
const presi = [];
function campioni() {
  const box = $('#tavole'), posti = $('#posti'), p = $('#camP'); for (let i = 0; i < 3; i++) posti.append(el('div', 'posto'));
  const sfondo = (id, k) => `background-color:${legnoDi(id).tinta};background-image:url(media/legno-${id}.webp);background-position:${k}% 40%`;
  const dillo = () => { p.textContent = presi.length ? `Nella scatola: ${presi.map((i) => legnoDi(i).nome.toLowerCase()).join(', ')}.${presi.length === 3 ? '' : ` Ne ${presi.length === 2 ? 'manca uno' : 'mancano due'}.`}` : 'La scatola è vuota.'; const t = $('#testo'); if (!t.dataset.mio) t.value = presi.length ? `Vorrei i campioni di ${presi.map((i) => legnoDi(i).nome.toLowerCase()).join(', ')}.` : ''; };
  const rifai = (salta) => $$('.posto', posti).forEach((e, i) => { e.innerHTML = presi[i] && presi[i] !== salta ? `<i style="${sfondo(presi[i], 28.57)}"></i>` : ''; });
  LEGNI.forEach((l) => { const b = el('button', 'tav', `<i style="${sfondo(l.id, 28.57)}"></i>${l.nome}`); b.type = 'button'; b.setAttribute('aria-pressed', 'false'); box.append(b);
    b.addEventListener('click', () => { const i = presi.indexOf(l.id); if (i >= 0) { presi.splice(i, 1); b.setAttribute('aria-pressed', 'false'); rifai(); dillo(); return; } if (presi.length === 3) { p.textContent = 'La scatola tiene tre campioni: togline uno per cambiarlo.'; return; }
      const a = $('i', b).getBoundingClientRect(); presi.push(l.id); b.setAttribute('aria-pressed', 'true'); dillo(); if (fermo) return rifai(); const z = $$('.posto', posti)[presi.length - 1].getBoundingClientRect(), v = el('div', 'vola'); v.style.cssText = sfondo(l.id, 28.57) + `;left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px`; document.body.append(v); rifai(l.id);
      gsap.timeline({ onComplete: () => { v.remove(); rifai(); } }).to(v, { left: z.left, width: z.width, height: z.height, duration: 0.75, ease: 'power2.inOut' }, 0).to(v, { top: Math.min(a.top, z.top) - 60, rotation: 14, duration: 0.32, ease: 'power2.out' }, 0).to(v, { top: z.top, rotation: 0, duration: 0.43, ease: 'power2.in' }, 0.32); }); });
  $('#testo').addEventListener('input', (e) => { e.target.dataset.mio = 1; });
}

/* ───────── preventivo ───────── */
function preventivo() {
  const mq = $('#mq'), L = $('#pLegno'), S = $('#pSchema'), Fo = $('#pFondo'), cv = $('#pianta'), g = cv.getContext('2d'), eu = (n) => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n), num = (n, d = 1) => n.toLocaleString('it-IT', { maximumFractionDigits: d }); let im, W, H, d, rid = 0;
  const op = (v, n) => `<option value="${v}">${n}</option>`; L.innerHTML = LEGNI.map((l) => op(l.id, l.nome)).join(''); S.innerHTML = Object.entries(SCHEMI).map(([k, v]) => op(k, v.nome)).join(''); Fo.innerHTML = Object.entries(FONDI).map(([k, v]) => op(k, v.nome)).join('');
  const dis = () => { rid = 0; if (!im || !W) return; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); const m = +mq.value, b = Math.sqrt(m / 1.35), a = b * 1.35, px = Math.min((W - 40) / a, (H - 40) / b) * lerp(mobile ? 0.82 : 0.62, 1, Math.sqrt((m - 8) / 112)), x = (W - a * px) / 2, y = (H - b * px) / 2;
    g.fillStyle = '#fff'; g.fillRect(x - 11, y - 11, a * px + 22, b * px + 22); g.save(); g.beginPath(); g.rect(x, y, a * px, b * px); g.clip(); posa(S.value, 0, 0, a, b).forEach((q, i) => { g.save(); g.translate(x + q.x * px, y + q.y * px); disegna(g, im, q, i, px); g.restore(); });
    const G = g.createLinearGradient(x, y, x + a * px * 0.7, y + b * px); G.addColorStop(0, 'rgba(255,255,255,.26)'); G.addColorStop(0.5, 'rgba(255,255,255,0)'); G.addColorStop(1, 'rgba(20,33,61,.14)'); g.fillStyle = G; g.fillRect(x, y, a * px, b * px); g.restore();
    g.strokeStyle = '#14213d'; g.lineWidth = 9; g.strokeRect(x - 5, y - 5, a * px + 10, b * px + 10); const po = 0.85 * px; g.strokeStyle = '#fff'; g.lineWidth = 11; g.beginPath(); g.moveTo(x + a * px * 0.72, y + b * px + 5); g.lineTo(x + a * px * 0.72 + po, y + b * px + 5); g.stroke(); g.strokeStyle = '#14213d'; g.lineWidth = 2; g.beginPath(); g.arc(x + a * px * 0.72, y + b * px + 9, po, -Math.PI / 2, 0); g.moveTo(x + a * px * 0.72, y + b * px + 9); g.lineTo(x + a * px * 0.72, y + b * px + 9 - po); g.stroke();
    $('#lati').textContent = `Una stanza di circa ${num(a)} × ${num(b)} metri`; };
  const conta = () => { const m = +mq.value, s = SCHEMI[S.value], l = legnoDi(L.value), tot = m * (1 + s.sfrido), doghe = Math.ceil(tot / (s.L * s.W)), mat = tot * l.eu, pos = m * (POSA_EU[S.value] + FONDI[Fo.value].eu); $('#mqO').textContent = m; mq.style.setProperty('--v', `${((m - 8) / 112) * 100}%`); mq.setAttribute('aria-valuetext', `${m} metri quadri`);
    $('#esito').innerHTML = [['Parquet da ordinare, con lo sfrido', `${num(tot)} m², ${doghe} doghe`], ['Legno', eu(mat)], ['Posa e sottofondo', eu(pos)], ['Totale di esempio', eu(mat + pos)]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(''); if (!rid) rid = requestAnimationFrame(dis); };
  mq.addEventListener('input', conta); S.addEventListener('change', () => { conta(); }); Fo.addEventListener('change', conta); L.addEventListener('change', async () => { im = await tavola(L.value); conta(); });
  ascolta.push(async (k, v) => { if (k === 'legno') { L.value = v; if (W) im = await tavola(v); conta(); } if (k === 'schema') { S.value = v; conta(); } });
  const mis = () => { W = cv.clientWidth; H = cv.clientHeight; d = dprDi(); cv.width = W * d; cv.height = H * d; dis(); }; conta();
  visto(cv, async () => { im = await tavola(L.value); mis(); addEventListener('resize', mis); }, '900px'); $('#conti').addEventListener('submit', (e) => e.preventDefault());
}

function modulo() { $('#modulo').addEventListener('submit', (e) => { e.preventDefault(); $('#fatto').textContent = 'Grazie. È un modulo dimostrativo: non è partito nessun dato.'; }); }
function menu() { const t = $('.testa'), b = $('#apri'); b.addEventListener('click', () => { const si = t.classList.toggle('aperto'); b.setAttribute('aria-expanded', si); b.textContent = si ? 'Chiudi' : 'Menu'; }); const chiudi = () => { t.classList.remove('aperto'); b.setAttribute('aria-expanded', false); b.textContent = 'Menu'; }; $$('nav a', t).forEach((a) => a.addEventListener('click', chiudi)); addEventListener('keydown', (e) => { if (e.key === 'Escape' && t.classList.contains('aperto')) { chiudi(); b.focus(); } }); }
function denti() { if (fermo) return; $$('.denti').forEach((d) => gsap.fromTo(d, { '--sx': '-216px' }, { '--sx': '0px', ease: 'none', scrollTrigger: { trigger: d, start: 'top bottom', end: 'top top', scrub: true } })); }
