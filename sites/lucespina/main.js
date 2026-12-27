// SERRAMENTI LUCESPINA: regia della pagina.
// Il palco è una tela sola: dietro il paesaggio (foto), davanti la stanza (fotogrammi renderizzati con i vetri trasparenti).
// g: 0-1 apertura e volo nella finestra · 1-2 montaggio · 2-3 stagioni · 3-4 il gesto · 4-5 si esce dalla finestra
import { gsap, ScrollTrigger, smoothScroll, createPointer, reducedMotion, clamp, lerp, span, ease } from './_shared/engine/flat/index.js';
import { PARTI, STAGIONI, FINITURE, APERTURE } from './dati.js';
import { QUADRI } from './quadri.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
const vert = () => innerWidth / innerHeight < 0.95, fermo = reducedMotion || new URLSearchParams(location.search).has('fermo');
const V = vert() ? 'p' : 'g', Q = QUADRI[V], NM = Q.m.length, NA = Q.a.length, NR = Q.nr, RAP = Q.w / Q.h;
let lenis = null, vaiG = () => {};

/* ---------- finestre disegnate (aperture e preventivo) ---------- */
const disegna = (tipo) => `<span class="fuori"></span>${{ battente: '<span class="anta a1"></span>', ribalta: '<span class="anta a1"></span>', scorrevole: '<span class="anta a2"></span><span class="anta a1"></span>', vasistas: '<span class="anta a1"></span>', porta: '<span class="anta a2"></span><span class="anta a1"></span>' }[tipo]}`;
function prepara(f, tipo) {
  f.innerHTML = disegna(tipo); const a = $('.a1', f), b = $('.a2', f), s = 'calc(var(--s) * -.35)', m = 'calc(50% - var(--s) * .55)';
  if (tipo === 'scorrevole') { a.style.cssText = `left:${m};right:${s}`; b.style.cssText = `right:${m};left:${s}`; }
  if (tipo === 'porta') { a.style.cssText = `left:50%;right:${s};--o:100% 50%`; b.style.cssText = `right:50%;left:${s};--o:0 50%`; }
  if (tipo === 'ribalta' || tipo === 'vasistas') a.style.setProperty('--o', '50% 100%');
  f._t = tipo; muovi(f, 0);
}
function muovi(f, k) {
  const a = $('.a1', f), b = $('.a2', f); f._k = k; if (!a) return;
  if (f._t === 'battente') a.style.transform = `rotateY(${-64 * k}deg)`;
  if (f._t === 'ribalta') a.style.transform = `rotateX(${-11 * k}deg)`;
  if (f._t === 'vasistas') a.style.transform = `rotateX(${-26 * k}deg)`;
  if (f._t === 'scorrevole') a.style.transform = `translateX(${-94 * k}%)`;
  if (f._t === 'porta') { a.style.transform = `rotateY(${66 * k}deg)`; b.style.transform = `rotateY(${-66 * k}deg)`; }
}
const porta = (f, k, d = 1.1) => { const o = { k: f._k || 0 }; f._tw?.kill(); f._tw = gsap.to(o, { k, duration: fermo ? 0 : d, ease: 'power3.inOut', onUpdate: () => muovi(f, o.k) }); };

/* ---------- materiali ---------- */
const st = { fin: 0, ap: 0, l: 120, h: 150 };
{
  const F = $('#matF'), L = $('#matL'); let z = 1;
  const strati = FINITURE.map((f, i) => { const m = new Image(1400, 1000); m.decoding = 'async'; m.loading = i ? 'lazy' : 'eager'; m.src = `media/finitura-${f.id}.webp`; m.alt = i ? '' : 'Particolare della finestra: montante centrale, maniglia e vetro'; m.style.zIndex = i ? 0 : 1; if (i) m.style.visibility = 'hidden'; F.append(m); return m; });
  const bt = FINITURE.map((f, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.style.setProperty('--f', f.c); b.innerHTML = `<i aria-hidden="true"></i><span>${f.t}</span><small>${f.m}</small>`; b.addEventListener('click', () => scegli(i)); L.append(b); return b; });
  const segna = (i) => { bt.forEach((b, j) => { b.setAttribute('aria-checked', j === i); b.tabIndex = j === i ? 0 : -1; }); $('#matP').textContent = FINITURE[i].p; };
  function scegli(i, daForm) {
    if (i === st.fin) return; const m = strati[i], su = i > st.fin; st.fin = i; segna(i); m.style.zIndex = ++z; m.style.visibility = 'visible';
    const prima = su ? 'inset(100% 0% 0% 0%)' : 'inset(0% 0% 100% 0%)';
    if (!fermo && !daForm) { const via = () => gsap.fromTo(m, { clipPath: prima, scale: 1.09 }, { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 1.05, ease: 'power3.inOut', overwrite: true }); m.decode ? m.decode().then(via, via) : via(); }
    $('#fF').value = FINITURE[i].id; aggiorna();
  }
  L.addEventListener('keydown', (e) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const i = (st.fin + d + FINITURE.length) % FINITURE.length; scegli(i); bt[i].focus({ preventScroll: true }); });
  segna(0); st.scegli = scegli; st.strati = strati;
}

/* ---------- aperture ---------- */
const ALTE = { battente: 66, ribalta: 66, scorrevole: 66, vasistas: 27, porta: 100 }, FX = { battente: '34%', ribalta: '58%', scorrevole: '50%', vasistas: '45%', porta: '62%' }, FZ = { battente: '270%', ribalta: '270%', scorrevole: '165%', vasistas: '230%', porta: '330%' };
const FIN = APERTURE.map((a) => {
  const c = document.createElement('div'); c.className = `fin-c ${a.id}`; c.innerHTML = `<button type="button" aria-pressed="false" aria-label="${a.t}: apri o chiudi"><span class="fin"></span></button><h3>${a.t}</h3><p>${a.p}</p>`; $('#apeR').append(c);
  const f = $('.fin', c), b = $('button', c); f.style.setProperty('--h', `${ALTE[a.id]}%`); f.style.setProperty('--fx', FX[a.id]); f.style.setProperty('--fz', FZ[a.id]); prepara(f, a.id);
  const metti = (v) => { b.setAttribute('aria-pressed', v); porta(f, v ? 1 : 0); };
  b.addEventListener('click', () => { c._mano = true; metti(b.getAttribute('aria-pressed') !== 'true'); });
  c._auto = (v) => { if (!c._mano && c._v !== v) { c._v = v; metti(v); } }; return c;
});

/* ---------- preventivo ---------- */
const nomeA = (i) => APERTURE[i].t.toLowerCase();
function aggiorna() {
  const w = $('#metroW'), box = $('#metro').getBoundingClientRect(), k = st.presa || Math.min(box.width / Math.max(170, st.l), box.height / Math.max(180, st.h));
  w.style.width = `${st.l * k}px`; w.style.height = `${st.h * k}px`; st.kcm = k; $('#qL').textContent = `${st.l} cm`; $('#qH').textContent = `${st.h} cm`;
  const f = $('#metroF'); f.style.setProperty('--tel', FINITURE[st.fin].c); if (f._t !== APERTURE[st.ap].id) prepara(f, APERTURE[st.ap].id); f.style.setProperty('--fz', `${Math.max(150, 25000 / st.l)}%`);
  const F = FINITURE[st.fin]; $('#riga').textContent = `Finestra ${st.ap === 4 ? '' : ''}${st.ap === 4 ? 'a tutta altezza' : nomeA(st.ap) === 'anta a ribalta' ? 'con anta a ribalta' : nomeA(st.ap)}, ${st.l} × ${st.h} cm, in ${F.m === 'PVC' ? 'PVC' : F.m.toLowerCase()} ${F.t.toLowerCase()}.`;
}
{
  $('#fA').innerHTML = APERTURE.map((a, i) => `<option value="${i}">${a.t}</option>`).join(''); $('#fF').innerHTML = FINITURE.map((f) => `<option value="${f.id}">${f.t} (${f.m})</option>`).join('');
  $('#fA').addEventListener('change', (e) => { st.ap = +e.target.value; if (st.ap === 4) st.h = 220; if (st.ap === 3) { st.h = 60; } if (st.ap < 3 && (st.h > 200 || st.h < 80)) st.h = 150; if (st.ap === 2) st.l = Math.max(180, st.l); aggiorna(); porta($('#metroF'), 1); clearTimeout(st.ch); st.ch = setTimeout(() => porta($('#metroF'), 0), 1500); });
  $('#fF').addEventListener('change', (e) => { st.mano = true; st.scegli(FINITURE.findIndex((f) => f.id === e.target.value), true); });
  const K = $('#metroK'), giro = (v, a, b) => clamp(Math.round(v / 5) * 5, a, b), misura = (l, h) => { st.l = giro(l, 50, 250); st.h = giro(h, 40, 240); aggiorna(); }; let da = null;
  K.addEventListener('pointerdown', (e) => { K.setPointerCapture(e.pointerId); da = [e.clientX, e.clientY, st.l, st.h]; st.presa = st.kcm; });
  K.addEventListener('pointermove', (e) => { if (da) misura(da[2] + (e.clientX - da[0]) / st.kcm, da[3] - (e.clientY - da[1]) / st.kcm); });
  for (const e of ['pointerup', 'pointercancel']) K.addEventListener(e, () => { da = null; st.presa = 0; aggiorna(); });
  K.addEventListener('keydown', (e) => { const d = { ArrowRight: [5, 0], ArrowLeft: [-5, 0], ArrowUp: [0, 5], ArrowDown: [0, -5] }[e.key]; if (d) { e.preventDefault(); misura(st.l + d[0], st.h + d[1]); } });
  $('#modulo').addEventListener('submit', (e) => { e.preventDefault(); const v = [$('#fN'), $('#fC')].filter((i) => { const no = !i.value.trim(); i.setAttribute('aria-invalid', no); return no; }); $('#esito').textContent = v.length ? 'Scrivi il nome e un contatto per continuare.' : 'La richiesta è pronta. Questo è un sito dimostrativo: nessun dato è stato inviato.'; v[0]?.focus(); });
  aggiorna(); addEventListener('resize', aggiorna);
}

const foto = (u) => new Promise((ok) => { const i = new Image(); i.decoding = 'async'; i.onload = () => { i.decode ? i.decode().then(() => ok(i), () => ok(i)) : ok(i); }; i.onerror = () => ok(null); i.src = u; });
if (fermo) pagineFerme(); else avvia();

function pagineFerme() {
  root.classList.remove('is-boot'); root.classList.add('fermo'); const d = document.createElement('div'); d.className = 'ferme'; d.id = 'comefatta';
  const f = [['spaccato', 'Come è fatta', 'Telaio, camere d’aria, rinforzo in acciaio, ferramenta, guarnizioni, tre vetri e fermavetro.'], ...STAGIONI.slice(1).map((s) => [`ferma-${s.id}`, s.t, s.p])];
  d.innerHTML = f.map(([i, t, p]) => `<figure><img src="media/${i}.webp" alt="${t}" width="1400" height="860" loading="lazy"><figcaption><b>${t}</b>${p}</figcaption></figure>`).join(''); $('#viaggio').after(d);
  $$('[data-g]').forEach((a) => a.setAttribute('href', '#comefatta')); FIN.forEach((c) => c._auto(true)); $$('#posaL > div').forEach((e) => e.classList.add('on'));
}

/* ---------- pellicole: i fotogrammi restano compressi, se ne decodifica solo una finestra ---------- */
function pellicola(dir, n, raggio) {
  const blob = new Array(n), bmp = new Map(), corso = new Set(); let avviata = null, qui = 0;
  const dec = (k) => { if (!blob[k] || bmp.has(k) || corso.has(k)) return; corso.add(k); createImageBitmap(blob[k]).then((b) => { corso.delete(k); if (Math.abs(k - qui) > raggio + 4) { b.close(); return; } bmp.set(k, b); F.nuovo = true; }, () => corso.delete(k)); };
  const F = {
    nuovo: false,
    carica(prima = []) {
      if (avviata) return avviata; const ord = [...prima]; for (const [a, p] of [[0, 8], [4, 8], [2, 4], [1, 2]]) for (let k = a; k < n; k += p) if (!ord.includes(k)) ord.push(k);
      let j = 0; const uno = async () => { while (j < ord.length) { const k = ord[j++]; try { const r = await fetch(`media/${V}/${dir}${String(k).padStart(3, '0')}.webp`); if (r.ok) { blob[k] = await r.blob(); if (Math.abs(k - qui) <= raggio) dec(k); } } catch { /* resta il fotogramma vicino */ } } };
      return (avviata = Promise.all(Array.from({ length: 5 }, uno)));
    },
    punta(f) { qui = Math.round(f); for (let e = 0; e <= raggio; e++) { dec(qui + e); if (e) dec(qui - e); } for (const [k, b] of bmp) if (Math.abs(k - qui) > raggio + 4) { b.close(); bmp.delete(k); } },
    ha: (k) => bmp.get(k), vicino(f) { let best = null, d = 99; for (const [k, b] of bmp) { const e = Math.abs(k - f); if (e < d) { d = e; best = b; } } return best; },
    libera() { for (const b of bmp.values()) b.close(); bmp.clear(); },
  };
  return F;
}

async function avvia() {
  lenis = smoothScroll(); const P = createPointer(), via = $('#viaggio'), cv = $('#film'), cx = cv.getContext('2d'), M = pellicola('m', NM, V === 'p' ? 8 : 10), A = pellicola('a', NA, V === 'p' ? 8 : 11);
  const lato = document.createElement('canvas'), lx = lato.getContext('2d'); // tela d'appoggio per il passaggio di stagione
  const PESI = [1.15, 4.7, 3.3, 1.5, 1.2], TOT = PESI.reduce((a, b) => a + b, 0); via.style.height = `${(TOT + 1) * 100}vh`;
  const s = { g: 0, gv: 0, apri: 0, av: 0, mano: false, zona: -1, parte: -1, stag: -1 };
  const aG = (p) => { let v = p * TOT; for (let k = 0; k < 5; k++) { if (v <= PESI[k] || k === 4) return k + clamp(v / PESI[k]); v -= PESI[k]; } return 5; }, daG = (g) => { const i = Math.min(4, Math.floor(g)); let v = 0; for (let k = 0; k < i; k++) v += PESI[k]; return (v + (g - i) * PESI[i]) / TOT; };
  const yDi = (g) => via.offsetTop + daG(g) * (via.offsetHeight - innerHeight);
  vaiG = (g) => { const d = Math.abs(g - s.g); if (lenis) lenis.scrollTo(yDi(g), { duration: clamp(d * 1.5, 1, 3.4), easing: (x) => (x < 0.5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2), force: true }); else scrollTo({ top: yDi(g), behavior: 'smooth' }); };
  $$('[data-g]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); vaiG(+a.dataset.g); }));

  /* paesaggi e luci */
  const T = STAGIONI.map(() => ({})), carica = async (i) => { const n = STAGIONI[i].id; T[i].b = await foto(`media/${n}-sfocata.webp`); T[i].f = await foto(`media/${V}/${n}.webp`); s.nuovo = true; }, LUCE = [null]; 
  const primo = carica(0); A.punta(NA - 1); const film = A.carica([NA - 1, 0]);
  primo.then(async () => { await Promise.all([M.carica(), film]); for (const i of [1, 2, 3]) { await carica(i); LUCE[i] = await foto(`media/${V}/s${i}.webp`); s.nuovo = true; } });

  /* misure: la stanza copre lo schermo, la finestra resta dove serve */
  let W, H, dpr, S, ox, oy; const pw = Q.w, ph = Q.h;
  function misura() { const r = $('#palco').getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, V === 'p' ? 2 : 1.6); cv.width = lato.width = Math.round(W * dpr); cv.height = lato.height = Math.round(H * dpr); S = Math.max(W / pw, H / ph); ox = (W - pw * S) / 2; const f = Q.a[0].f, c = (f[0][1] + f[1][1]) / 2; oy = V === 'p' ? clamp(H * (W / H > 0.6 ? 0.73 : 0.635) - c * ph * S, H - ph * S, 0) : (H - ph * S) * 0.5; s.firma = ''; }
  misura(); addEventListener('resize', () => { misura(); ScrollTrigger.refresh(); });
  const quadro = (L, f) => { const a = L[Math.floor(f)], b = L[Math.min(L.length - 1, Math.floor(f) + 1)], t = f % 1, m = (p, q) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)]; return { f: [m(a.f[0], b.f[0]), m(a.f[1], b.f[1])], m: m(a.m, b.m), a }; };
  const px = (p) => [ox + p[0] * pw * S, oy + p[1] * ph * S];

  /* particelle: petali, soffioni, foglie, neve */
  const forme = STAGIONI.map((_, k) => [0, 1, 2].map((v) => { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'); x.translate(48, 48);
    if (k === 0) { const g = x.createLinearGradient(-18, -30, 14, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.7, v === 1 ? '#fdeef0' : '#fbfaf5'); g.addColorStop(1, '#e7e3c6'); x.fillStyle = g; x.beginPath(); x.moveTo(0, 34); x.bezierCurveTo(-30 + v * 4, 14, -26, -28, -5, -30); x.bezierCurveTo(0, -24, 2, -24, 6, -31); x.bezierCurveTo(28, -26, 26 - v * 5, 14, 0, 34); x.fill(); x.strokeStyle = 'rgba(150,140,90,.22)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(0, 30); x.quadraticCurveTo(-2, 0, 0, -20); x.stroke(); }
    if (k === 1) { x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 1.5; for (let a = -1.25; a <= 1.26; a += 0.21) { x.beginPath(); x.moveTo(0, 2); x.quadraticCurveTo(Math.sin(a) * 14, -12, Math.sin(a) * 30, -4 - Math.cos(a) * 26); x.stroke(); } x.beginPath(); x.moveTo(0, 2); x.lineTo(1, 30); x.stroke(); x.fillStyle = '#6b5330'; x.beginPath(); x.ellipse(1, 33, 2.4, 6, 0, 0, 7); x.fill(); }
    if (k === 2) { const g = x.createLinearGradient(-20, -30, 20, 30); g.addColorStop(0, ['#e7a02c', '#c9622a', '#d98a1f'][v]); g.addColorStop(1, ['#b55d1c', '#7d3518', '#a4551b'][v]); x.fillStyle = g; x.beginPath(); x.moveTo(0, 36); x.bezierCurveTo(-26, 16, -22, -18, 0, -38); x.bezierCurveTo(22, -18, 26, 16, 0, 36); x.fill(); x.strokeStyle = 'rgba(70,28,8,.5)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(0, 44); x.lineTo(0, -30); for (let j = -16; j < 26; j += 10) { x.moveTo(0, j + 6); x.lineTo(-14, j - 5); x.moveTo(0, j + 6); x.lineTo(14, j - 5); } x.stroke(); }
    if (k === 3) { const g = x.createRadialGradient(0, 0, 2, 0, 0, 30); g.addColorStop(0, '#fff'); g.addColorStop(0.45, 'rgba(255,255,255,.92)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 30, 0, 7); x.fill(); }
    return c; }));
  let sem = 7; const caso = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
  const POLV = Array.from({ length: V === 'p' ? 34 : 60 }, (_, i) => ({ x: caso(), y: caso(), z: caso(), v: 0.5 + caso(), r: caso() * 6.3, w: (caso() - 0.5) * 1.6, k: i % 3, f: caso() * 6.3 }));
  /* dentro = 0: fuori dal vetro; dentro = 1: entrano nella stanza e passano davanti */
  function polvere(t, stag, forza, dentro, R) {
    if (forza < 0.02) return; const neve = stag === 3, [x0, y0, x1, y1] = R, w = x1 - x0, h = y1 - y0;
    for (let i = dentro ? 1 : 0; i < POLV.length; i += dentro ? 2 : 1) {
      const p = POLV[i], u = (p.x + t * (neve ? 0.018 : 0.03) * p.v) % 1, q = (p.y + t * (neve ? 0.07 : 0.035) * p.v + Math.sin(t * 0.7 * p.v + p.f) * 0.025 + 1) % 1; let x, y, d, o;
      if (dentro) { const c = ease(clamp(u * 1.15)); x = lerp(x0 + w * (0.15 + 0.7 * p.y), W * (p.z * 1.25 - 0.18), c); y = lerp(y0 + h * (0.1 + 0.6 * p.z), H * (0.12 + p.y * 1.0), c * c) + Math.sin(t * p.v + p.f) * 16; d = lerp(7, 15 + p.z * p.z * (V === 'p' ? 26 : 64), c); o = Math.min(1, u * 9) * (1 - span(u, 0.86, 1)) * (d > 40 ? 0.8 : 1); }
      else { x = x0 + w * ((1 - u) * 1.1 - 0.05); y = y0 + h * q; d = (neve ? 3 : 4) + p.z * p.z * (neve ? 9 : 11); o = 0.95; }
      d *= W > 1000 ? W / 1300 : 1; cx.globalAlpha = o * forza; const a = neve ? 0 : p.r + t * p.w, sq = neve ? 1 : 0.45 + 0.55 * Math.abs(Math.cos(t * p.v * 1.1 + p.f)); cx.setTransform(dpr * Math.cos(a), dpr * Math.sin(a), -dpr * Math.sin(a) * sq, dpr * Math.cos(a) * sq, x * dpr, y * dpr); cx.drawImage(forme[stag][p.k], -d / 2, -d / 2, d, d);
    }
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = 1;
  }

  const paese = (c, i, r, sf) => { const t = T[i]; if (!t.b) return; const im = t.f || t.b, d = (k, a) => { c.globalAlpha = a; c.drawImage(k, r[0] * dpr, r[1] * dpr, r[2] * dpr, r[3] * dpr); }; if (sf < 0.99) d(im, 1); if (sf > 0.01) d(t.b, sf); c.globalAlpha = 1; };
  const stanza = (im, op, z, cxx, cyy, dx = 0) => { if (!im || op <= 0) return; cx.globalAlpha = op; const x = cxx + (ox - cxx) * z + dx, y = cyy + (oy - cyy) * z; cx.drawImage(im, x * dpr, y * dpr, pw * S * z * dpr, ph * S * z * dpr); cx.globalAlpha = 1; };

  /* testi */
  const opa = (el, v) => { const o = v.toFixed(3); if (el._o !== o) { el._o = o; el.style.opacity = o; el.style.visibility = v < 0.004 ? 'hidden' : 'visible'; } };
  const E = Object.fromEntries(['apre', 'parte', 'montata', 'stag', 'apri', 'maniglia', 'filo', 'velo'].map((k) => [k, $(`#${k}`)])), righe = $$('.r > span'), h1p = [$('.apre__p'), $('.apre__b')];
  $('#tacche').innerHTML = PARTI.map(() => '<li></li>').join(''); const tac = $$('#tacche li');
  const cambia = (h, p, t, x) => { h.innerHTML = `<span class="r"><span>${t}</span></span>`; p.textContent = x; gsap.fromTo(h.querySelector('.r > span'), { yPercent: 108 }, { yPercent: 0, duration: 0.6, ease: 'power3.out' }); gsap.fromTo(p, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out', delay: 0.08 }); };
  const ST = [0.06, 0.35, 0.62, 0.9], sb = STAGIONI.map((x, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = x.t; b.addEventListener('click', () => vaiG(2 + ST[i])); $('#stagB').append(b); return b; });

  /* il gesto: la maniglia si trascina o si tocca */
  { const B = E.maniglia; let da = null, mosso = 0;
    const fine = (v) => { s.mano = v > 0.5; B.setAttribute('aria-pressed', s.mano); B.setAttribute('aria-label', s.mano ? 'Chiudi la finestra' : 'Apri la finestra'); $('#apriP').textContent = s.mano ? 'Aria, luce e petali: la stanza cambia. Tocca ancora per chiudere.' : 'Trascina l’anta verso destra, oppure tocca la maniglia.'; gsap.to(s, { apri: v, duration: 0.5 + Math.abs(v - s.apri) * 1.5, ease: 'power2.inOut', overwrite: 'auto' }); };
    B.addEventListener('pointerdown', (e) => { B.setPointerCapture(e.pointerId); da = [e.clientX, s.apri]; mosso = 0; gsap.killTweensOf(s, 'apri'); });
    B.addEventListener('pointermove', (e) => { if (!da) return; const d = e.clientX - da[0]; mosso = Math.max(mosso, Math.abs(d)); if (mosso > 6) s.apri = clamp(da[1] + d / (s.lar * 0.62)); });
    const su = () => { if (!da) return; const p = da[1]; da = null; if (mosso > 6) fine(s.apri > (p > 0.5 ? 0.72 : 0.28) ? 1 : 0); else gsap.to(s, { apri: s.mano ? 1 : 0, duration: 0.3 }); };
    B.addEventListener('pointerup', su); B.addEventListener('pointercancel', su); B.addEventListener('click', () => { if (mosso <= 6) fine(s.mano ? 0 : 1); mosso = 0; });
    B.addEventListener('keydown', (e) => { const d = { ArrowRight: 0.12, ArrowLeft: -0.12 }[e.key]; if (d) { e.preventDefault(); mosso = 0; const v = clamp(s.apri + d); if (v === 0 || v === 1) fine(v); else gsap.to(s, { apri: v, duration: 0.25, overwrite: 'auto' }); } });
  }

  function disegno(t, dt) {
    s.gv += (s.g - s.gv) * Math.min(1, dt * (V === 'p' ? 14 : 11)); if (Math.abs(s.g - s.gv) < 0.0004) s.gv = s.g;
    const g = clamp(s.gv, 0, 4.999), z = Math.floor(g), q = g - z;
    /* cosa si vede */
    let L = Q.a, F = A, f = NA - 1, zoom = 1, zp = 1, sf = 0, mac = 0, stA = 0, stB = 0, k = 0, entra = 1, bianco = 0, dentro = 0, fuori = 0.0;
    if (z === 0) { const u = ease(span(q, 0.1, 0.92)); zoom = Math.exp(1.75 * u); zp = 1 + 0.55 * u; sf = span(u, 0.42, 0.9); mac = ease(span(u, 0.5, 1)); dentro = 1 - span(q, 0.3, 0.7); fuori = 0.8 * (1 - span(q, 0.2, 0.5)); if (q > 0.76) entra = ease(span(q, 0.76, 1)); }
    if (z === 1) { L = Q.m; F = M; f = q < 0.72 ? span(q, 0.035, 0.72) * NR : NR + ease(span(q, 0.735, 0.955)) * (NM - 1 - NR); const v = span(f, NR + (NM - 1 - NR) * 0.12, NR + (NM - 1 - NR) * 0.62); sf = 1 - ease(v); mac = 1 - ease(v); fuori = span(q, 0.93, 1) * 0.8; }
    if (z === 2) { f = 0; const n = q < 0.16 ? 0 : q < 0.29 ? span(q, 0.16, 0.29) : q < 0.43 ? 1 : q < 0.56 ? 1 + span(q, 0.43, 0.56) : q < 0.7 ? 2 : q < 0.83 ? 2 + span(q, 0.7, 0.83) : 3; stA = Math.min(3, Math.floor(n)); k = n - stA; stB = Math.min(3, stA + 1); fuori = 1; }
    if (z === 3) { stA = 3; stB = 0; k = span(q, 0, 0.2); if (k >= 1) { stA = 0; k = 0; } const v = Math.max(s.apri, ease(span(q, 0.6, 0.94))); s.av = v; f = v * (NA - 1); dentro = span(v, 0.45, 1); fuori = 1; }
    if (z === 4) { const u = ease(span(q, 0, 0.9)); zoom = Math.exp(1.75 * u); zp = 1 + 0.7 * u; dentro = 1 - span(q, 0.4, 0.8); fuori = 0.8; bianco = ease(span(q, 0.42, 0.88)); }
    if (z !== 0 && s.tornato !== z) s.tornato = z;
    /* rettangolo della finestra e del paesaggio */
    const qd = quadro(L, f), a = px(qd.f[0]), b = px(qd.f[1]), w = b[0] - a[0], h = b[1] - a[1], mx = a[0] + w / 2, my = a[1] + h * 0.52; s.lar = w;
    const lw = Math.max(1.2 * w, 1.12 * h), lh = lw * Q.rp, pzx = -P.sx * lw * 0.012, pzy = -P.sy * lw * 0.006; let R = [a[0] + w * 0.56 - lw / 2 + pzx, a[1] + h * 0.7 - lh * 0.69 + pzy, lw, lh];
    if (mac > 0) { const mw = Math.max(W * 1.5, H * (V === 'p' ? 1.7 : 1.35)), mh = mw * Q.rp, R2 = [(W - mw) / 2, V === 'p' ? H * 0.52 - mh * 0.69 : H - mh, mw, mh]; R = R.map((v, i) => lerp(v, R2[i], mac)); }
    zp = lerp(zp, 1, mac); if (zp !== 1) R = [mx + (R[0] - mx) * zp, my + (R[1] - my) * zp, R[2] * zp, R[3] * zp];
    const wz = (v, c) => c + (v - c) * zoom, FR = [wz(a[0], mx), wz(a[1], my), wz(b[0], mx), wz(b[1], my)];
    { const x0 = Math.max(0, FR[0]), y0 = Math.max(0, FR[1]), x1 = Math.min(W, FR[2]), y1 = Math.min(H, FR[3]), n = Math.max(1, (x1 - x0 + 4) / R[2], (y1 - y0 + 4) / R[3]); if (n > 1) R = [mx + (R[0] - mx) * n, my + (R[1] - my) * n, R[2] * n, R[3] * n]; if (mac < 0.99 && zoom > 1) { R[0] = clamp(R[0], x1 - R[2] + 1, x0 - 1); R[1] = clamp(R[1], y1 - R[3] + 1, y0 - 1); } }
    F.punta(f); const i0 = Math.floor(f), fr = f - i0, macro = z === 1 && f < NR, I = macro ? (F.ha(i0) || F.vicino(f)) : (F.ha(Math.round(f)) || F.vicino(f)), J = macro && fr > 0.03 && F.ha(i0) ? F.ha(i0 + 1) : null;
    const PX = V === 'p' ? [W * 0.5, H * 0.55] : [W * 0.66, H * 0.5], spinta = z === 1 ? 1 + 0.075 * (1 - ease(span(f, 0, NR * 1.15))) : 1.075; // lento avvicinamento durante lo spaccato
    const vivo = fuori > 0.02 || dentro > 0.02, firma = [z, f.toFixed(2), zoom.toFixed(3), k.toFixed(3), stA, sf.toFixed(2), entra.toFixed(3), P.sx.toFixed(3), P.sy.toFixed(3)].join();
    if (vivo || firma !== s.firma || F.nuovo || s.nuovo) {
      s.firma = firma; F.nuovo = s.nuovo = false; cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1; cx.fillStyle = '#b9d3e6'; cx.fillRect(0, 0, cv.width, cv.height);
      paese(cx, stA, R, sf);
      const e = ease(k);
      if (k > 0) { lx.globalCompositeOperation = 'source-over'; lx.clearRect(0, 0, lato.width, lato.height); paese(lx, stB, R, 0); lx.globalCompositeOperation = 'destination-in'; const c = lerp(FR[0] - w * 0.55, FR[2] + w * 0.55, e) * dpr, m = w * 0.5 * dpr, gr = lx.createLinearGradient(c - m, 0, c + m, h * 0.25 * dpr); gr.addColorStop(0, '#000'); gr.addColorStop(1, 'transparent'); lx.fillStyle = gr; lx.fillRect(0, 0, lato.width, lato.height); cx.drawImage(lato, 0, 0); }
      polvere(t, stA, fuori * (1 - e), 0, FR); if (k > 0) polvere(t, stB, fuori * e, 0, FR);
      if (z === 0 || z === 4) { stanza(I, z === 0 ? 1 - span(q, 0.7, 0.86) : 1 - span(q, 0.7, 0.9), zoom, mx, my, P.sx * 3); if (z === 0 && q > 0.76) { M.punta(0); const Z = 1 + (1 - entra) * 0.7; stanza(M.ha(0) || M.vicino(0), span(q, 0.76, 0.9), Z * spinta, PX[0], PX[1]); } }
      else { const l = (i) => (i ? LUCE[i] : I); if (z === 3 && stA === 0) stanza(I, 1, 1, 0, 0); else if (z === 2 || z === 3) { stanza(l(stA) || I, 1, 1, 0, 0); if (k > 0) stanza(l(stB) || I, e, 1, 0, 0); } else { stanza(I, 1, spinta, PX[0], PX[1]); if (J) stanza(J, fr, spinta, PX[0], PX[1]); } }
      if (V === 'p' && (z === 1 || (z === 0 && q > 0.76))) { const o = z === 0 ? entra : 1 - span(f, NR, NR + (NM - 1 - NR) * 0.5); if (o > 0) { const gr = cx.createLinearGradient(0, 0, 0, H * 0.46 * dpr); gr.addColorStop(0, 'rgba(243,209,130,1)'); gr.addColorStop(0.68, 'rgba(243,209,130,1)'); gr.addColorStop(1, 'rgba(243,209,130,0)'); cx.globalAlpha = o; cx.fillStyle = gr; cx.fillRect(0, 0, cv.width, H * 0.46 * dpr); cx.globalAlpha = 1; } }
      polvere(t, stA, dentro, 1, FR);
    }
    opa(E.velo, bianco); if (s.logo !== g > 0.36) { s.logo = g > 0.36; root.classList.toggle('in-cima', !s.logo); }
    /* scritte */
    const u0 = g < 1 ? q : 1; opa(E.apre, g < 1 ? 1 - span(q, 0.34, 0.42) : 0); if (g < 1) { righe.forEach((r, i) => { r.style.transform = `translateY(${((s.tit ?? 1) * 115 - 115 * ease(span(u0, 0.03 + i * 0.05, 0.3 + i * 0.05))).toFixed(2)}%)`; }); h1p.forEach((p, i) => { p.style.opacity = (1 - (s.par ?? 1)) * (1 - span(u0, 0.02, 0.2)); p.style.transform = `translateY(${((s.par ?? 1) * 20).toFixed(1)}px)`; }); }
    const tm = f / NR, vp = z === 1 ? Math.min(span(q, 0.015, 0.05), 1 - span(q, 0.725, 0.75)) : 0; opa(E.parte, vp);
    if (z === 1) { let n = 0; PARTI.forEach((p, i) => { if (tm >= p.a - 0.004) n = i; tac[i].style.setProperty('--p', span(tm, p.a, PARTI[i + 1]?.a ?? 1).toFixed(3)); });
      if (s.parte !== n) { s.parte = n; cambia($('#parteT'), $('#parteP'), PARTI[n].t, PARTI[n].p); }
      const an = px(Q.m[Math.min(NR, Math.round(f))].a[PARTI[n].id]).map((v, i) => PX[i] + (v - PX[i]) * spinta), rt = $('#parteT').getBoundingClientRect(), rp = E.parte.getBoundingClientRect(), pr = $('#palco').getBoundingClientRect(); let d;
      if (V === 'p') d = `M${an[0]} ${rp.bottom - pr.top + 14}V${an[1]}`; else { const y = rt.top - pr.top + rt.height * 0.52, larg = $('#parteT .r > span'), x = rt.left + (s.wt?.[n] ?? ((s.wt ??= [])[n] = misuraT(larg))) + 22; d = `M${x} ${y}H${Math.max(x + 20, an[0] - Math.abs(an[1] - y) * 0.6)}L${an[0]} ${an[1]}`; }
      $('path', E.filo).setAttribute('d', d); const c = $('circle', E.filo); c.setAttribute('cx', an[0]); c.setAttribute('cy', an[1]); }
    opa(E.filo, vp * span(tm, 0.035, 0.07)); opa(E.montata, z === 1 ? span(q, 0.93, 0.965) : z === 2 ? 1 - span(q, 0.0, 0.03) : 0);
    opa(E.stag, z === 2 ? span(q, 0.035, 0.065) : z === 3 ? 1 - span(q, 0, 0.05) : 0); if (z === 2) { const n = k > 0.45 ? stB : stA; if (s.stag !== n) { s.stag = n; cambia($('#stagT'), $('#stagP'), STAGIONI[n].t, STAGIONI[n].p); sb.forEach((x, i) => x.setAttribute('aria-pressed', i === n)); } }
    const va = z === 3 ? Math.min(span(q, 0.08, 0.15), 1 - span(q, 0.9, 0.99)) : 0; opa(E.apri, va); opa(E.maniglia, z === 3 ? Math.min(span(q, 0.1, 0.18), 1 - span(q, 0.62, 0.7)) : 0);
    if (z === 3) { const m = px(qd.m); E.maniglia.style.transform = `translate(${clamp(m[0], 46, W - 46).toFixed(1)}px, ${clamp(m[1], 90, H - 80).toFixed(1)}px)`; }
    if (z === 1 && q > 0.5) A.punta(0); if (z >= 2 && q > 0.6) M.libera();
  }
  const misuraT = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().width; };

  ScrollTrigger.create({ trigger: via, start: 'top top', end: 'bottom bottom', onUpdate: (x) => { s.g = aG(x.progress); }, onRefresh: (x) => { s.g = aG(x.progress); } });
  const testa = $('#testa'); let yp = 0; ScrollTrigger.create({ start: 0, end: 'max', onUpdate: () => { const y = scrollY, dopo = y > via.offsetTop + via.offsetHeight - innerHeight * 0.4; if (Math.abs(y - yp) > 6) { testa.classList.toggle('via', dopo && y > yp); yp = y; } testa.classList.toggle('piena', dopo); } });
  let vista = true; new IntersectionObserver(([e]) => { vista = e.isIntersecting; }).observe(via);
  s.tit = 1; s.par = 1; gsap.ticker.add((t, d) => { if (vista && s.via) disegno(t, Math.min(0.05, d / 1000)); });

  /* ---------- sezioni ---------- */
  const alto = vert();
  gsap.fromTo('#matF', { clipPath: 'inset(12% 12% 12% 12%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: '#materiali', start: 'top 85%', end: 'top top', scrub: 0.4 } });
  gsap.fromTo('#matL button', { x: 60, opacity: 0 }, { x: 0, opacity: 1, stagger: 0.07, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '#materiali', start: 'top 45%' } });
  let ultima = 0; if (!alto) { // scorrendo si sfoglia la mazzetta, finché non sceglie chi visita
    let mano = false; $('#matL').addEventListener('pointerdown', () => { mano = true; }); $('#matL').addEventListener('keydown', () => { mano = true; });
    ScrollTrigger.create({ trigger: '#materiali', start: 'top top', end: () => `+=${innerHeight * 1.25}`, onUpdate: (x) => { if (mano || st.mano) return; const n = clamp(Math.floor(x.progress * 3.2), 0, 3), i = [0, 2, 4, 1][n]; if (i !== ultima) { ultima = i; st.scegli(i); } } });
    const S1 = $('#apeS'), M1 = $('#apeM'); ScrollTrigger.create({ trigger: '#aperture', start: 'top top', end: () => `+=${innerHeight}`, scrub: true, onUpdate: (x) => { const p = 1 - ease(x.progress), X = p * innerWidth; S1.style.clipPath = `inset(0 0 0 ${X}px)`; M1.style.transform = `translateX(${X - (1 - p) * 40}px)`; } });
    ScrollTrigger.create({ trigger: '#aperture', start: () => `top+=${innerHeight * 0.95} top`, end: 'bottom bottom', onUpdate: (x) => { FIN.forEach((c, i) => c._auto(x.progress > 0.06 + i * 0.155)); } });
    gsap.fromTo('.fin-c', { x: 220 }, { x: 0, ease: 'none', stagger: 0.05, scrollTrigger: { trigger: '#aperture', start: 'top top', end: () => `+=${innerHeight * 1.05}`, scrub: 0.3 } });
  } else { const io = new IntersectionObserver((v) => v.forEach((e) => e.target._auto(e.isIntersecting)), { threshold: 0.75 }); FIN.forEach((c) => io.observe(c)); }
  /* le due ante bianche si aprono sulle fotografie della posa */
  const tl = gsap.timeline({ scrollTrigger: { trigger: '#posa', start: alto ? 'top 75%' : 'top 60%', end: alto ? 'top 5%' : 'top -25%', scrub: 0.4 } }); tl.to('.scuro.sx', { rotationY: -108, ease: 'power1.inOut' }, 0).to('.scuro.dx', { rotationY: 108, ease: 'power1.inOut' }, 0).fromTo('#posaF img', { scale: 1.2 }, { scale: 1, ease: 'none' }, 0);
  const voci = $$('#posaL > div'); let ff = 0; voci.forEach((d) => ScrollTrigger.create({ trigger: d, start: 'top 64%', end: 'bottom 46%', onToggle: (x) => { d.classList.toggle('on', x.isActive); if (x.isActive && +d.dataset.f !== ff) { ff = +d.dataset.f; gsap.to('#posaF img:nth-child(2)', { clipPath: ff ? 'inset(0% 0 0 0)' : 'inset(100% 0 0 0)', duration: 1, ease: 'power3.inOut' }); } } }));
  ScrollTrigger.create({ trigger: '#preventivo', start: 'top 45%', once: true, onEnter: () => { const o = { l: 60, h: 60 }, a = [st.l, st.h]; gsap.to(o, { l: a[0], h: a[1], duration: 1.5, ease: 'power3.inOut', onUpdate: () => { st.l = Math.round(o.l); st.h = Math.round(o.h); aggiorna(); } }); } });

  /* si parte quando la prima immagine è pronta */
  await Promise.race([Promise.all([primo, (async () => { for (let i = 0; i < 160 && !A.ha(NA - 1); i++) await new Promise((r) => setTimeout(r, 50)); })()]), new Promise((r) => setTimeout(r, 9000))]);
  s.via = true; root.classList.remove('is-boot'); requestAnimationFrame(() => root.classList.add('pronto'));
  gsap.to(s, { tit: 0, duration: 1.1, ease: 'power4.out', delay: 0.1 }); gsap.to(s, { par: 0, duration: 0.9, ease: 'power2.out', delay: 0.55 }); ScrollTrigger.refresh();
  if (location.hash) { const e = location.hash === '#comefatta' ? 1.02 : location.hash === '#stagioni' ? 2.06 : 0; if (e) scrollTo(0, yDi(e)); }
  window.lucespina = { yDi, s };
}
