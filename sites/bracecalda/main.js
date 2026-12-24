// BRACECALDA — regia. Un unico percorso: vetro gelato, stanza fredda, sportello, fuoco, stanza calda, poi quattro sportelli di stufe.
import { gsap, ScrollTrigger, smoothScroll, reducedMotion, clamp, lerp, span, ease } from './_shared/engine/flat/index.js';
import { USI, CASE, ALTEZZA, potenza } from './dati.js';
import { creaScena } from './scena.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
const Q = new URLSearchParams(location.search), fermo = reducedMotion || Q.has('fermo'), mobile = matchMedia('(max-width:860px)').matches;
const gioca = (v) => v.play?.()?.catch?.(() => {});
if (fermo) root.classList.add('fermo');
root.classList.remove('is-boot');

const T_CAM = 7.15, T_VAI = { camino: 7.75, legna: 9.55, pellet: 11.55, maiolica: 13.9 };
const vetroB = new Image(); vetroB.src = 'media/brina.webp';
const lenis = (scorriVerso(), fermo ? null : smoothScroll());
viaggio(); scelta(); canna(); cura(); sopralluogo(); testata(); video(); entrate();

/* i collegamenti che portano a uno sportello preciso del percorso */
function scorriVerso() {
  $$('[data-vai]').forEach((a) => a.addEventListener('click', (e) => {
    if (fermo) return; e.preventDefault(); e.stopImmediatePropagation(); const V = $('#viaggio'), y = V.getBoundingClientRect().top + scrollY + T_VAI[a.dataset.vai] * $('#quadro').clientHeight;
    lenis ? lenis.scrollTo(y, { duration: 1.6 }) : scrollTo(0, y);
  }));
}

/* ── la finestra, la stanza, la stufa ── */
async function viaggio() {
  const V = $('#viaggio'), quadro = $('#quadro'), cv = $('#gl'), fx = $('#scintille'), cx = fx.getContext('2d'), fv = $('#fuocoV'), cam = $('#caminoV');
  const porte = { camino: $('.p-camino'), legna: $('.p-legna'), pellet: $('.p-pellet'), maiolica: $('.p-maiolica') };
  fv.src = `media/fuoco-${mobile ? 'p' : 'g'}.mp4`; cam.dataset.src = `media/camino-${innerHeight > innerWidth ? 'p' : 'g'}.mp4`;
  let S = null; try { S = Q.has('nogl') ? null : creaScena(cv, { video: fv, mobile }); } catch (e) { console.warn('Scena non disponibile', e.message); }
  if (!S) cv.style.display = 'none';
  let vert = false, W, H, F, D0, Ey, s0, base, dirty = true, visibile = true, sPrima = -1;
  const nomeC = document.createElement('canvas'), nx = nomeC.getContext('2d'), stC = document.createElement('canvas'), sx = stC.getContext('2d'), trC = document.createElement('canvas'), tx = trC.getContext('2d'); let kn = 1, gocce = [];

  function misura() {
    W = quadro.clientWidth; H = fermo ? innerHeight : quadro.clientHeight; vert = W < 601 || H > W; F = H * 1.15; s0 = vert ? Math.min(H / 282, W / 128) : Math.max(H / 280, W / 560);
    const n = $('#nome'); sx.font = '800 100px "Rounded Mplus"'; if ('letterSpacing' in sx) sx.letterSpacing = '-3px'; const largo = sx.measureText('Bracecalda').width / 100, corpo = Math.min(W * (vert ? 0.915 : 0.905) / largo, H * 0.44); n.style.fontSize = `${corpo}px`; const top = vert ? 62 : 68; n.style.top = `${top}px`; base = top + corpo * 0.86;
    root.style.setProperty('--sotto', `${base + (vert ? corpo * 0.32 : 20)}px`); const cima = vert ? Math.max(H * 0.325, base + 128) : Math.max(H * 0.365, base + 26); Ey = 347 + (H / 2 - cima) / s0; D0 = F / s0;
    if (!S) return; S.misura(W, H); const k = Math.min(devicePixelRatio || 1, 1.5); fx.width = W * k; fx.height = H * k; cx.setTransform(k, 0, 0, k, 0, 0);
    kn = mobile ? 1.5 : 0.8; for (const c of [nomeC, stC, trC]) { c.width = Math.round(W * kn); c.height = Math.round(H * kn); }
    scriviNome(corpo); dirty = true; disegnaFermo();
  }
  function scriviNome(corpo) { // rosso = lettere pulite col dito, blu = zona dove la brina resta
    const c = stC, w = c.width, h = c.height; sx.globalCompositeOperation = 'source-over'; sx.fillStyle = '#000'; sx.fillRect(0, 0, w, h); sx.globalCompositeOperation = 'lighter'; sx.textAlign = 'center'; sx.textBaseline = 'alphabetic'; sx.font = `800 ${corpo * kn}px "Rounded Mplus"`; if ('letterSpacing' in sx) sx.letterSpacing = `${-0.03 * corpo * kn}px`;
    const X = w / 2 - 0.015 * corpo * kn, Y = base * kn, O = 20000; sx.shadowOffsetX = O; sx.fillStyle = '#fff';
    sx.shadowColor = '#f00'; sx.shadowBlur = Math.max(2, corpo * kn * 0.032); if (!Q.has('senzanome')) sx.fillText('Bracecalda', X - O, Y);
    sx.shadowColor = '#00f'; for (const b of [0.3, 0.55]) { sx.shadowBlur = corpo * kn * b; sx.fillText('Bracecalda', X - O, Y); } for (const e of vert ? ['.apre__f', '#comandi'] : ['.apre__f', '#comandi']) { const el = $(e), q = quadro.getBoundingClientRect(), a = el.getBoundingClientRect(), m = vert ? 26 : 34; sx.shadowBlur = (vert ? 64 : 80) * kn; const x0 = vert ? -40 : a.left - q.left - m, x1 = vert ? W + 40 : a.right - q.left + m, y0 = a.top - q.top - (e === '#comandi' ? (vert ? 4 : 26) : m * 0.6), y1 = e === '#comandi' ? H + 60 : a.bottom - q.top + m; for (let k = 0; k < 2; k++) { sx.beginPath(); sx.roundRect(x0 * kn - O, y0 * kn, (x1 - x0) * kn, (y1 - y0) * kn, 30 * kn); sx.fill(); } }
    sx.shadowBlur = 40 * kn; const nv = vert ? 0 : $('#testa nav').getBoundingClientRect().left - 30; for (let k = 0; k < 2; k++) sx.fillRect(nv * kn - O, -80 * kn, (W + 80 - nv) * kn, 142 * kn);
    sx.shadowColor = 'transparent'; sx.shadowOffsetX = 0;
    const d = sx.getImageData(0, 0, w, h).data; gocce = []; const passo = Math.max(8, Math.round(w / 90)); for (let x = Math.round(w * 0.05); x < w * 0.95; x += passo) { for (let y = Math.min(h - 1, Math.round(Y + corpo * kn * 0.1)); y > Y - corpo * kn * 0.2; y--) if (d[(y * w + x) * 4] > 190) { if (y > Y - corpo * kn * 0.06) gocce.push({ x, y, l: corpo * kn * (0.12 + Math.random() * 0.3), r: corpo * kn * (0.0085 + Math.random() * 0.004), t: Math.random() * 5, v: 0.05 + Math.random() * 0.06 }); break; } }
    gocce = gocce.filter((_, i) => i % 9 === 4);
  }
  function vetro(T, caldo) {
    nx.globalCompositeOperation = 'copy'; nx.drawImage(stC, 0, 0); nx.globalCompositeOperation = 'lighter'; nx.strokeStyle = nx.fillStyle = '#f00'; nx.lineCap = 'round';
    for (const g of gocce) { const a = ease(clamp((T - g.t) * g.v * (0.5 + caldo * 2.4))); if (a <= 0) continue; const l = g.l * a * (0.4 + caldo * 0.9), q = nx; q.lineWidth = g.r * 2.3; q.beginPath(); q.moveTo(g.x, g.y - 4); q.lineTo(g.x + Math.sin(g.t * 9) * 1.5, g.y + l); q.stroke(); q.beginPath(); q.ellipse(g.x, g.y + l, g.r * 1.75, g.r * 2.3, 0, 0, 7); q.fill(); }
    nx.drawImage(trC, 0, 0); S.nome(nomeC);
  }

  /* gesto: ceppi e aria */
  const st = { legna: 0.12, aria: 0.55, f: 0.4, h: 0.1, colpo: 0, tocchi: 0, mx: 0, my: 0, px: 0, py: 0 };
  const aria = $('#aria'), gradi = $('#gradi'), stato = $('#stato'), scint = []; const suAria = () => { st.aria = aria.value / 100; aria.style.setProperty('--v', `${aria.value}%`); aria.setAttribute('aria-valuetext', st.aria < 0.3 ? 'poca aria' : st.aria < 0.7 ? 'aria media' : 'tanta aria'); }; aria.addEventListener('input', () => { suAria(); disegnaFermo(); }); suAria();
  const bocca = (s) => { const D = s.D; return { x: W / 2 + (307 - s.x) * F / D, y: H / 2 + (440 - s.y) * F / D, k: F / D }; };
  function scoppio(n, forza = 1) { const b = bocca(vista); for (let i = 0; i < n; i++) scint.push({ x: b.x + (Math.random() - 0.5) * 56 * b.k, y: b.y + (Math.random() * 22 - 4) * b.k, vx: (Math.random() - 0.5) * 210 * forza, vy: -(90 + Math.random() * 330) * forza, v: 1, d: 0.5 + Math.random() * 0.9, r: 0.8 + Math.random() * 2 }); }
  function brucia() { st.legna = Math.min(1, st.legna + 0.36); st.colpo = 1; st.tocchi++; scoppio(46); $('#invito').textContent = st.tocchi === 1 ? 'Apri l’aria e aggiungine un altro' : 'Il vetro si sta sciogliendo'; stato.textContent = 'Ceppo aggiunto: la fiamma cresce, la stanza si scalda e il ghiaccio si scioglie.'; if (fermo) { st.h = Math.min(1, st.h + 0.32); st.f = lerp(0.4, 1, st.legna); gradi.textContent = `${Math.round(7 + 14 * st.h)}°`; disegnaFermo(); } }
  $$('.ceppo').forEach((b, i) => {
    let giu = null, mosso = false; const img = $('img', b); if (!fermo) gsap.to(img, { y: -9, rotation: i ? 3 : -3, duration: 2.6 + i * 0.5, yoyo: true, repeat: -1, ease: 'sine.inOut' });
    const via = (dx, dy) => { if (b.classList.contains('in')) return; b.classList.add('in'); const r = b.getBoundingClientRect(), q = quadro.getBoundingClientRect(), m = bocca(vista), X = m.x + q.left - r.left - r.width / 2 + dx, Y = m.y + q.top - r.top - r.height / 2 + dy; if (fermo) { brucia(); b.classList.remove('in'); return; }
      gsap.timeline({ onComplete: () => { b.classList.remove('in'); gsap.set(b, { x: 0, y: 40, scale: 0.7, opacity: 0, rotation: 0 }); gsap.to(b, { y: 0, scale: 1, opacity: 1, duration: 0.7, ease: 'back.out(1.6)', delay: 0.25 }); } }).to(b, { x: X, duration: 0.55, ease: 'power1.in' }, 0).to(b, { y: Y, duration: 0.55, ease: 'power2.in' }, 0).to(b, { scale: 0.42, rotation: -38, duration: 0.55, ease: 'power1.in' }, 0).add(brucia, 0.5).to(b, { opacity: 0, duration: 0.12 }, 0.5); };
    b.addEventListener('pointerdown', (e) => { if (b.classList.contains('in')) return; giu = [e.clientX, e.clientY]; mosso = false; b.setPointerCapture(e.pointerId); });
    b.addEventListener('pointermove', (e) => { if (!giu) return; const x = e.clientX - giu[0], y = e.clientY - giu[1]; if (Math.hypot(x, y) > 7) mosso = true; if (mosso) gsap.set(b, { x, y, rotation: x * 0.05 }); });
    const su = (e) => { if (!giu) return; const r = b.getBoundingClientRect(), q = quadro.getBoundingClientRect(), m = bocca(vista), d = Math.hypot(r.left + r.width / 2 - q.left - m.x, r.top + r.height / 2 - q.top - m.y); giu = null; if (!mosso) return; if (e.type !== 'pointercancel' && d < Math.max(190, 60 * m.k)) via(+gsap.getProperty(b, 'x'), +gsap.getProperty(b, 'y')); else gsap.to(b, { x: 0, y: 0, rotation: 0, duration: 0.6, ease: 'back.out(1.7)' }); };
    b.addEventListener('pointerup', su); b.addEventListener('pointercancel', su); b.addEventListener('click', () => { if (mosso) { mosso = false; return; } via(0, 0); });
  });
  /* il dito, o il mouse, scioglie la brina */
  let ult = null; quadro.addEventListener('pointermove', (e) => { const q = quadro.getBoundingClientRect(), x = e.clientX - q.left, y = e.clientY - q.top; st.mx = x / W * 2 - 1; st.my = y / H * 2 - 1; if (!S || fermo || s > 0.9) return; const r = (mobile ? 30 : 44) * kn; tx.lineCap = 'round'; tx.strokeStyle = 'rgba(0,255,0,.34)'; tx.shadowColor = '#0f0'; tx.shadowBlur = r * 0.7; tx.lineWidth = r; tx.beginPath(); const p = [x * kn, y * kn]; if (ult && Math.hypot(ult[0] - p[0], ult[1] - p[1]) < 260) tx.moveTo(...ult); else tx.moveTo(...p); tx.lineTo(...p); tx.stroke(); ult = p; }, { passive: true }); quadro.addEventListener('pointerleave', () => { ult = null; });

  /* pellet che cadono e piastrelle che si scaldano */
  const pio = $('#pioggia'), pezzi = Array.from({ length: mobile ? 13 : 24 }, (_, i) => { const e = new Image(); e.src = `media/pezzo${i % 4 + 1}.webp`; e.alt = ''; pio.append(e); const z = 0.45 + ((i * 37) % 24) / 24; e.style.width = `${(mobile ? 62 : 118) * z}px`; if (z > 1.15) e.style.filter = 'blur(2px)'; const u = ((i * 61.8) % 100) / 100; return { e, x: innerHeight > innerWidth ? u : u < 0.6 ? 0.29 + u * 0.27 : 0.88 + (u - 0.6) * 0.34, o: ((i * 38.2) % 100) / 100, z, r: i * 47, g: (i % 2 ? 1 : -1) * (30 + i * 5) }; });
  const pst = $('#piastre'), celle = []; for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) { const i = document.createElement('i'); i.style.cssText = `left:${c * 25}%;top:${r * 20}%;width:25%;height:20%`; pst.append(i); celle.push({ i, d: Math.hypot(c - 1.5, (r - 2.8) * 1.1) }); }
  const legF = $('.legna__q'), tempi = $$('.tempo').map((e) => ({ e, a: +e.dataset.a, b: +e.dataset.b }));

  /* cinepresa */
  const vista = { x: 307, y: 440, D: 300, F: 900, T: 0, heat: 0, fire: 0, theta: 0, melt: 0, vetro: 0, brucia: 0, neve: 1, ombra: 0 }; let s = 0, sm = 0;
  function calcola(T) {
    const Dfine = F * Math.min(80 / W, 94 / H) / 1.05 - 46, a = ease(span(s, 0.35, 3)), b = ease(span(s, 2.9, 4.5)), c = ease(span(s, 4.0, 5.3));
    let L = lerp(Math.log(D0), Math.log(D0 * 0.70), a); L = lerp(L, Math.log(D0 * 0.62), b); L = lerp(L, Math.log(Math.max(6, Dfine)), c); vista.D = Math.exp(L) - ease(span(s, 5.2, 7)) * Math.max(6, Dfine) * 0.25;
    const amp = (1 - c) * (mobile ? 1.5 : 3.4); st.px = lerp(st.px, st.mx, 0.06); st.py = lerp(st.py, st.my, 0.06); vista.x = 307 + lerp(0, W > H ? 9 : 4, a * (1 - b)) + lerp(0, W > H ? 16 : 6, b * (1 - c)) + st.px * amp; vista.y = lerp(lerp(Ey, 424, a), 427, c) + st.py * amp * 0.6; vista.F = F; vista.T = T;
    vista.theta = 2.02 * ease(span(s, 3, 4.35)); vista.vetro = ease(span(s, 0.3, 2)); vista.neve = 1 - span(s, 0.5, 1.7); vista.brucia = ease(span(s, 6.2, 7.2));
    vista.fire = Math.max(st.f, lerp(0.36, 1, span(s, 0.8, 4.2))) + st.colpo * 0.2; vista.heat = Math.max(st.h, lerp(0.1, 0.95, ease(span(s, 1.2, 4.4)))); vista.melt = st.h * 0.92; vista.ombra = Math.max(span(s, 1.8, 2.2) * (1 - (vert ? span(s, 4.1, 4.4) : span(s, 3, 3.3))), span(s, 5, 5.3) * (1 - span(s, 6.1, 6.4)));
  }
  function apri(el, t, sotto) { const a = t * t * (3 - 2 * t) * -104; el.style.transform = t > 0 ? `rotateY(${a.toFixed(2)}deg)` : 'none'; el.style.visibility = t >= 1 ? 'hidden' : 'visible'; el.style.setProperty('--buio', (t * 0.55).toFixed(3)); el.style.setProperty('--costa', t > 0 && t < 1 ? 1 : 0); if (sotto) sotto.style.setProperty('--buio', ((1 - ease(clamp(t * 1.3))) * 0.6).toFixed(3)); }
  function dom(T) {
    const apre = $('#apre'), u = span(s, 0.12, 0.62); apre.style.opacity = 1 - u; apre.style.visibility = u >= 1 ? 'hidden' : 'visible'; $('.apre__f').style.transform = `translate3d(${-u * 90}px,0,0)`; $('#comandi').style.transform = `translate3d(${u * 90}px,0,0)`;
    for (const { e, a, b } of tempi) { const i = span(s, a, a + 0.26), o = span(s, b - 0.22, b), v = i * (1 - o); e.style.opacity = v; e.style.visibility = v > 0 ? 'visible' : 'hidden'; e.style.transform = `translate3d(0,${(1 - ease(i)) * 60 - ease(o) * 60}px,0)`; }
    const c = s < 7.3; cv.style.visibility = c ? 'visible' : 'hidden'; fx.style.visibility = c ? 'visible' : 'hidden'; const ct = ease(span(s, 6.85, 7.45)); $('#camTx').style.transform = `translate3d(0,${(1 - ct) * 105}%,0)`;
    const o1 = span(s, 8.15, 9.2), o2 = span(s, 10.1, 11.15), o3 = span(s, 12.1, 13.15); apri(porte.camino, o1, porte.legna); apri(porte.legna, o2, porte.pellet); apri(porte.pellet, o3, porte.maiolica);
    porte.legna.style.visibility = s > 8.1 && o2 < 1 ? 'visible' : 'hidden'; porte.pellet.style.visibility = s > 10 && o3 < 1 ? 'visible' : 'hidden'; porte.maiolica.style.visibility = s > 12 ? 'visible' : 'hidden'; porte.camino.style.visibility = s > 6 && o1 < 1 ? 'visible' : 'hidden';
    const qui = s < 6.9 ? '' : s < 8.7 ? 'camino' : s < 10.6 ? 'legna' : s < 12.6 ? 'pellet' : 'maiolica'; for (const k in porte) porte[k].inert = k !== qui; apre.inert = s > 0.6;
    if (s > 8 && s < 11.2) { const h = legF.offsetHeight, box = legF.parentNode.offsetHeight; legF.style.transform = `translate3d(0,${-lerp(h * 0.02, h * (vert ? 0.447 : 0.455), ease(span(s, 8.3, 9.45)))}px,0)`; }
    if (s > 10 && s < 13.2) for (const p of pezzi) { const y = ((p.o + T * 0.10 * (0.6 + p.z) + s * 0.55 * p.z) % 1.15) - 0.12; p.e.style.transform = `translate3d(${p.x * W - 40}px,${y * H}px,0) rotate(${p.r + p.g * (T * 0.8 + s * 2)}deg)`; if (vert) p.e.style.opacity = span(y, 0.5, 0.6); }
    if (s > 12) { const k = span(s, 12.7, 13.7); for (const p of celle) p.i.style.opacity = (ease(clamp(k * 3.4 - p.d)) * (0.72 + 0.14 * Math.sin(T * 1.1 - p.d))).toFixed(3); }
    root.style.setProperty('--velo', (span(s, 4.1, 4.6) * (1 - span(s, 6.5, 6.8))).toFixed(2)); { const L = s > 8.9 && s < 10.6; $('.logo').style.color = L && !vert ? '#1b1e25' : ''; $('.logo').classList.toggle('solo', L); } const tono = s < 0.75 ? 'scuro' : s < 6.55 ? 'chiaro' : s < 8.9 ? 'scuro' : s < 10.6 ? (vert ? 'scuro' : 'chiaro') : 'scuro'; if (scrollY < V.offsetTop + V.offsetHeight - H * 0.9) document.body.dataset.tono = tono; root.classList.toggle('oltre', s > 0.6);
  }
  function faville(dt) { cx.clearRect(0, 0, W, H); if (s > 2.2 && s < 6.6 && Math.random() < 0.5) scoppio(s > 4 ? 3 : 1, 0.8); cx.globalCompositeOperation = 'lighter'; for (let i = scint.length; i--;) { const p = scint[i]; p.v -= dt / p.d / 1.6; if (p.v <= 0) { scint.splice(i, 1); continue; } const ox = p.x, oy = p.y; p.vx += (Math.random() - 0.5) * 900 * dt; p.vy *= 1 - 0.9 * dt; p.x += p.vx * dt; p.y += p.vy * dt; cx.strokeStyle = `rgba(255,${Math.round(120 + 110 * p.v)},${Math.round(40 + 70 * p.v)},${p.v})`; cx.lineWidth = p.r; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(ox, oy); cx.lineTo(p.x + 0.1, p.y); cx.stroke(); } cx.globalCompositeOperation = 'source-over'; }
  function disegnaFermo() { if (!fermo || !S || !dirty) return; s = 0; calcola(4); vista.fire = st.f + 0.12; vista.heat = Math.max(0.22, st.h); vista.melt = st.h * 0.92; vetro(4, st.h); S.disegna(vista); }

  if (document.fonts) await document.fonts.load('800 100px "Rounded Mplus"').catch(() => {});
  if (S) await S.pronta.catch(() => { S = null; cv.style.display = 'none'; });
  misura(); addEventListener('resize', () => { if (quadro.clientWidth !== W || Math.abs((fermo ? innerHeight : quadro.clientHeight) - H) > 90) misura(); });
  if (S) V.classList.add('pronto'); if (fermo) { st.f = 0.5; disegnaFermo(); Object.values(porte).forEach((p) => { p.style.cssText = ''; }); legF.style.transform = `translateY(-${vert ? 44.7 : 45.5}%)`; celle.forEach((p) => { p.i.style.opacity = clamp(1.6 - p.d * 0.5); }); pezzi.forEach((p) => { p.e.style.transform = `translate3d(${p.x * W - 40}px,${(vert ? 0.52 + p.o * 0.25 : p.o * 0.6) * H}px,0) rotate(${p.r}deg)`; }); return; }
  gioca(fv); cam.playbackRate = 0.6; cam.addEventListener('ended', () => { gsap.to(cam, { opacity: 0, duration: 0.5, onComplete: () => { cam.currentTime = 0; gioca(cam); gsap.to(cam, { opacity: 1, duration: 0.7 }); } }); });
  new IntersectionObserver((e) => { visibile = e[0].isIntersecting; if (!visibile) { fv.pause(); cam.pause(); } }).observe(quadro);
  const t0 = performance.now(); let prima = t0, lenti = 0, conta = 0; let avvio = 0; gsap.to({ v: 0 }, { v: 1, duration: 1.9, ease: 'power2.out', onUpdate() { avvio = this.targets()[0].v; } });
  gsap.ticker.add(() => {
    if (!visibile) return; const ora = performance.now(), dt = Math.min(0.05, (ora - prima) / 1000), T = (ora - t0) / 1000; prima = ora;
    const r = V.getBoundingClientRect(); s = clamp(-r.top / H, 0, 14);
    st.legna = Math.max(0.1, st.legna - dt * (0.012 + 0.03 * st.aria) * (st.tocchi ? 1 : 0)); st.colpo = Math.max(0, st.colpo - dt * 0.9); const mira = clamp(0.18 + st.legna * 0.85) * (0.5 + 0.62 * st.aria); st.f += (mira - st.f) * dt * 1.3; const cal = clamp((mira - 0.22) * 1.35); st.h += (Math.max(0.06, cal) - st.h) * dt * (cal > st.h ? 0.34 : 0.05);
    calcola(T); dom(T); if (s < 1) gradi.textContent = `${Math.round(7 + 14 * st.h)}°`;
    if (S && s < 7.3) { if (fv.paused) gioca(fv); vista.melt = lerp(-0.75, vista.melt, avvio); vista.fire *= 0.3 + 0.7 * avvio; if (s < 2) { tx.globalCompositeOperation = 'destination-out'; tx.fillStyle = 'rgba(0,0,0,.012)'; tx.shadowBlur = 0; tx.fillRect(0, 0, trC.width, trC.height); tx.globalCompositeOperation = 'source-over'; vetro(T, st.h); } S.disegna(vista); faville(dt);
      if (dt > 0.03) lenti++; if (++conta > 50) { if (lenti > 30 && S.scala > 0.55 && !Q.has('piena')) S.qualita(Math.max(0.55, S.scala - 0.15)); conta = lenti = 0; } } else if (!fv.paused) fv.pause();
    if (s > 5.6 && s < 9.3) { if (!cam.src) { cam.src = cam.dataset.src; cam.playbackRate = 0.6; } if (cam.paused && !cam.ended) { gioca(cam); cam.playbackRate = 0.6; } } else if (!cam.paused) cam.pause();
    sPrima = s;
  });
  if (Q.has('spia')) window.__b = { st, vista, S, get s() { return s; } };
}

/* ── quale per i metri quadri: pianta con il calore ── */
function scelta() {
  const st = { mq: 60, k: 0.035, uso: 'legna', x: 0.16, y: 0.5, v: 0 }, cv = $('#pianta'), cx = cv.getContext('2d'), b = $('#spostaStufa'), box = $('.pianta'); const GW = 104, GH = 80, off = document.createElement('canvas'); off.width = GW; off.height = GH; const ox = off.getContext('2d'), im = ox.createImageData(GW, GH);
  const scala = [[0, 38, 62, 104], [0.22, 92, 142, 180], [0.42, 205, 224, 233], [0.6, 255, 205, 104], [0.8, 238, 112, 38], [1, 199, 45, 22]]; const tinta = (t) => { let i = 0; while (i < 4 && t > scala[i + 1][0]) i++; const a = scala[i], c = scala[i + 1], k = clamp((t - a[0]) / (c[0] - a[0])); return [1, 2, 3].map((j) => lerp(a[j], c[j], k)); };
  $('#casa').innerHTML = CASE.map((c) => `<label><input type="radio" name="casa" value="${c.id}"${c.k === st.k ? ' checked' : ''}><span>${c.voce}</span></label>`).join(''); $('#uso').innerHTML = USI.map((c) => `<label><input type="radio" name="uso" value="${c.id}"${c.id === st.uso ? ' checked' : ''}><span>${c.voce}</span></label>`).join('');
  const muro = (x, y) => (x > 0.555 && x < 0.575 && !(y > 0.34 && y < 0.6)) || (y > 0.625 && y < 0.65 && x > 0.575 && !(x > 0.68 && x < 0.8));
  let campo = null; function calore() { // il caldo passa solo dalle porte: distanza camminata sulla griglia
    const N = GW * GH, d = new Float32Array(N).fill(1e9), sx = Math.round(st.x * (GW - 1)), sy = Math.round(st.y * (GH - 1)), q = [sy * GW + sx]; d[q[0]] = 0; let h = 0; const V = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [-1, 1, 1.414], [1, -1, 1.414], [-1, -1, 1.414]];
    while (h < q.length) { const i = q[h++], x = i % GW, y = (i / GW) | 0; for (const [a, c, l] of V) { const X = x + a, Y = y + c; if (X < 0 || Y < 0 || X >= GW || Y >= GH || muro(X / (GW - 1), Y / (GH - 1))) continue; const j = Y * GW + X, n = d[i] + l; if (n < d[j] - 0.01) { d[j] = n; q.push(j); } } if (h > N * 12) break; } campo = d; }
  function disegna(T = 0) {
    if (!campo) return; const w = cv.width, h = cv.height, m = Math.sqrt(st.mq * 1.3), raggio = 24 + 46 * (1 - span(st.mq, 20, 140)) + (0.045 - st.k) * 700; for (let i = 0; i < campo.length; i++) { const x = (i % GW) / (GW - 1), y = ((i / GW) | 0) / (GH - 1), fin = Math.min(x, 1 - x, y, 1 - y); let t = Math.exp(-Math.pow(campo[i] / (raggio * 1.5), 1.15)) * 0.86 + 0.16 - st.k * 3.6 * Math.exp(-fin * 13) + 0.018 * Math.sin(T * 1.4 + campo[i] * 0.22); t *= st.v; t = Math.round(t * 13) / 13; const c = tinta(clamp(t)); im.data.set([c[0], c[1], c[2], 255], i * 4); }
    ox.putImageData(im, 0, 0); cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high'; cx.drawImage(off, 0, 0, w, h);
    const M = w / m; cx.save(); cx.fillStyle = 'rgba(255,255,255,.30)'; cx.strokeStyle = 'rgba(27,30,37,.75)'; cx.lineWidth = w * 0.0022; const mob = (x, y, a, b, r = 0.1) => { cx.beginPath(); cx.roundRect(x, y, a * M, b * M, r * M); cx.fill(); cx.stroke(); }; // mobili a misura vera: se la casa cresce, rimpiccioliscono
    const dx = 0.47 * w - 0.95 * M, dy = h * 0.47 - 1.1 * M; mob(dx, dy, 0.95, 2.2, 0.16); mob(dx + 0.68 * M, dy + 0.08 * M, 0.27, 2.04, 0.1); mob(dx - 1.2 * M, dy + 0.65 * M, 0.7, 0.9, 0.08); mob(0.79 * w - 0.8 * M, h * 0.055, 1.6, 2, 0.08); mob(0.79 * w - 0.7 * M, h * 0.055 + 0.1 * M, 0.62, 0.42); mob(0.79 * w + 0.08 * M, h * 0.055 + 0.1 * M, 0.62, 0.42); mob(0.965 * w - 0.62 * M, h * 0.72, 0.6, 1.9, 0.05); cx.restore();
    cx.fillStyle = '#12141a'; const s = w * 0.017; cx.fillRect(0, 0, w, s); cx.fillRect(0, h - s, w, s); cx.fillRect(0, 0, s, h); cx.fillRect(w - s, 0, s, h); cx.fillRect(0.556 * w, 0, s, 0.34 * h); cx.fillRect(0.556 * w, 0.6 * h, s, 0.4 * h); cx.fillRect(0.556 * w, 0.628 * h, 0.124 * w, s); cx.fillRect(0.8 * w, 0.628 * h, 0.2 * w, s); cx.fillStyle = '#dcebf3'; for (const [x, y, a, c] of [[0.2, 0, 0.18, 1], [0.7, 0, 0.16, 1], [0.24, 1, 0.16, 1], [1, 0.75, 0.13, 0]]) c ? cx.fillRect(x * w, y ? h - s * 0.72 : s * 0.28, a * w, s * 0.44) : cx.fillRect(w - s * 0.72, y * h, s * 0.44, a * h);
    cx.fillStyle = '#12141a'; cx.font = `800 ${Math.max(15, w * 0.02)}px "Rounded Mplus"`; cx.fillText(`${m.toFixed(1).replace('.', ',')} m`, w * 0.04, h * 0.955);
  }
  function posto() { b.style.left = `${st.x * 100}%`; b.style.top = `${st.y * cv.clientHeight}px`; calore(); disegna(); }
  function aggiorna() { const u = USI.find((x) => x.id === st.uso), kw = potenza(st.mq, st.k); $('#mqO').textContent = `${st.mq} m²`; $('#mq').style.setProperty('--v', `${(st.mq - 20) / 1.2}%`); $('#kw').textContent = `Circa ${String(kw).replace('.', ',')} kW`; $('#tipo').textContent = u.nome; $('#perche').textContent = u.perche; const f = $('#fTipo'); if (f?.options.length) f.value = u.id; const q = $('#fMq'); if (q) q.value = st.mq; disegna(); }
  const misura = () => { const k = Math.min(devicePixelRatio || 1, 1.6); cv.width = cv.clientWidth * k; cv.height = cv.clientHeight * k; posto(); }; $('#mq').addEventListener('input', (e) => { st.mq = +e.target.value; aggiorna(); }); $('#casa').addEventListener('change', (e) => { st.k = CASE.find((c) => c.id === e.target.value).k; aggiorna(); }); $('#uso').addEventListener('change', (e) => { st.uso = e.target.value; aggiorna(); });
  const vai = (x, y) => { x = clamp(x, 0.06, 0.94); y = clamp(y, 0.08, 0.92); if (muro(x, y) || muro(x + 0.02, y) || muro(x - 0.02, y) || muro(x, y + 0.025) || muro(x, y - 0.025)) return; st.x = x; st.y = y; posto(); }; let giu = false;
  b.addEventListener('pointerdown', (e) => { giu = true; b.setPointerCapture(e.pointerId); }); b.addEventListener('pointermove', (e) => { if (!giu) return; const r = cv.getBoundingClientRect(); vai((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); }); for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, () => { giu = false; });
  b.addEventListener('keydown', (e) => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!k) return; e.preventDefault(); vai(st.x + k[0] * 0.04, st.y + k[1] * 0.05); });
  st.v = fermo ? 1 : 0; misura(); addEventListener('resize', misura); aggiorna(); if (fermo) return; let on = false; new IntersectionObserver((e) => { on = e[0].isIntersecting; if (on && !st.v) gsap.to(st, { v: 1, duration: 2.6, ease: 'power2.out' }); }, { threshold: 0.25 }).observe(box); let n = 0; gsap.ticker.add((t) => { if (on && ++n % 3 === 0) disegna(t); });
}

/* ── canna fumaria: il fumo caldo sale mentre si scende ── */
function canna() {
  $('#condotto').insertAdjacentHTML('afterbegin', '<svg class="cappello" viewBox="0 0 170 46" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="gc"><stop offset="0" stop-color="#0d0f14"/><stop offset=".34" stop-color="#565f70"/><stop offset=".6" stop-color="#262b35"/><stop offset="1" stop-color="#11131a"/></linearGradient></defs><path d="M52 28h12v18H52zM106 28h12v18h-12z" fill="#14161c"/><path d="M4 30 72 9h26l68 21v5H4z" fill="url(#gc)"/><path d="M2 29C20 20 52 6 72 3c10-4 20-3 28 0 22 5 50 17 68 26-14 3-22-3-36-1-15 3-26-5-44-2-16 3-26-3-42 0-16 3-28 0-44 3z" fill="#fff"/></svg>');
  if (fermo) return; ScrollTrigger.create({ trigger: '#condotto', start: 'top 80%', end: 'bottom 20%', onUpdate: (t) => $('#fumo').style.setProperty('--y', `${lerp(190, -90, t.progress)}%`) });
  $$('#condotto li').forEach((l, i) => gsap.from(l, { x: mobile ? 40 : i % 2 ? 90 : -90, opacity: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: l, start: 'top 82%' } })); gsap.fromTo('.arrivo img', { yPercent: 5 }, { yPercent: -2, ease: 'none', scrollTrigger: { trigger: '.arrivo', start: 'top bottom', end: 'bottom bottom', scrub: true } });
}

/* ── vetro annerito da pulire ── */
function cura() {
  const box = $('#vetro'), cv = $('#fuliggine'), cx = cv.getContext('2d', { willReadFrequently: true }); let W, H, ult = null, fatto = false;
  const sporca = () => { W = cv.width = Math.round(box.clientWidth * 0.75); H = cv.height = Math.round(box.clientHeight * 0.75); cx.globalCompositeOperation = 'source-over'; const g = cx.createLinearGradient(0, H, 0, 0); g.addColorStop(0, 'rgba(22,15,11,.93)'); g.addColorStop(0.5, 'rgba(15,11,9,.965)'); g.addColorStop(1, 'rgba(8,7,7,.99)'); cx.fillStyle = g; cx.fillRect(0, 0, W, H); cx.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 1500; i++) { const r = Math.random() ** 3 * 9 + 0.6; cx.fillStyle = `rgba(0,0,0,${Math.random() * 0.16})`; cx.beginPath(); cx.arc(Math.random() * W, Math.random() * H, r, 0, 7); cx.fill(); } const q = cx.createRadialGradient(W * 0.5, H * 0.86, 0, W * 0.5, H * 0.86, H * 0.5); q.addColorStop(0, 'rgba(0,0,0,.42)'); q.addColorStop(1, 'rgba(0,0,0,0)'); cx.fillStyle = q; cx.fillRect(0, 0, W, H); fatto = false; };
  const passa = (x, y) => { const r = Math.max(34, W * 0.085); cx.globalCompositeOperation = 'destination-out'; cx.lineCap = 'round'; const a = ult || [x, y]; for (const [k, o] of [[1, 0.35], [0.72, 0.6], [0.45, 0.85]]) { cx.strokeStyle = `rgba(0,0,0,${o})`; cx.lineWidth = r * 2 * k; cx.beginPath(); cx.moveTo(...a); cx.lineTo(x + 0.1, y); cx.stroke(); } ult = [x, y]; };
  cv.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' && !e.buttons && e.pressure === 0) return; const r = cv.getBoundingClientRect(); passa((e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H); }, { passive: true }); for (const n of ['pointerleave', 'pointerup', 'pointercancel']) cv.addEventListener(n, () => { ult = null; }); cv.addEventListener('pointerdown', (e) => { const r = cv.getBoundingClientRect(); ult = null; passa((e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H); });
  const bt = $('#pulisci'), tb = $('span', bt); const tutto = (d) => { const o = { t: 0 }, N = 6; ult = null; gsap.to(o, { t: 1, duration: d, ease: 'none', onUpdate: () => { const v = o.t * N, r = Math.min(N - 1, Math.floor(v)), f = v - r, x = r % 2 ? 1 - f : f; passa(x * W, (r + 0.5) / N * H + Math.sin(f * 9) * H * 0.02); }, onComplete: () => { ult = null; cx.clearRect(0, 0, W, H); fatto = true; tb.textContent = 'Sporcalo di nuovo'; } }); };
  bt.addEventListener('click', () => { if (fatto) { sporca(); tb.textContent = 'Pulisci il vetro'; } else tutto(fermo ? 0.01 : 1.9); }); sporca(); let l = W; addEventListener('resize', () => { if (Math.abs(box.clientWidth * 0.75 - l) > 8) { sporca(); l = W; } });
  if (!fermo) ScrollTrigger.create({ trigger: box, start: 'top 35%', once: true, onEnter: () => { const o = { t: 0 }; gsap.to(o, { t: 1, duration: 1.1, ease: 'power1.inOut', onUpdate: () => passa(W * (0.24 + 0.5 * o.t), H * (0.42 + 0.13 * Math.sin(o.t * 6))), onComplete: () => { ult = null; } }); } }); // una prima passata, per far capire il gesto
}

/* ── sopralluogo ── */
function sopralluogo() {
  $('#fTipo').innerHTML = USI.map((u) => `<option value="${u.id}">${u.nome}</option>`).join(''); const f = $('#modulo'), es = $('#esito');
  f.addEventListener('submit', (e) => { e.preventDefault(); const m = [['#fCom', 'il comune'], ['#fTel', 'un telefono o una email']].filter(([s]) => { const v = !$(s).value.trim(); $(s).setAttribute('aria-invalid', v); return v; }); if (m.length) { es.textContent = `Manca ${m.map((x) => x[1]).join(' e ')}.`; $(m[0][0]).focus(); return; } es.textContent = `Ecco come arriverebbe la richiesta: ${$('#fTipo').selectedOptions[0].text}, ${$('#fMq').value} m², ${$('#fCom').value.trim()}. È una prova, non è stata inviata.`; });
  const cv = $('#ghiaccio'), fai = () => { const w = cv.width = Math.min(1500, cv.clientWidth), h = cv.height = Math.round(w * cv.clientHeight / cv.clientWidth), cx = cv.getContext('2d'), k = Math.max(w / vetroB.width, h / vetroB.height); cx.drawImage(vetroB, 0, 0, vetroB.width * k, vetroB.height * k); const d = cx.getImageData(0, 0, w, h); for (let i = 0; i < d.data.length; i += 4) { const x = ((i / 4) % w) / w - 0.5, y = ((i / 4 / w) | 0) / h - 0.5, r = Math.hypot(x, y * 0.95) * 2, a = d.data[i] / 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = 255; d.data[i + 3] = 255 * clamp(a * 1.1 + (r - 0.9) * 0.5) * clamp(r * 1.25 - 0.2 + d.data[i + 1] / 9e9); } cx.putImageData(d, 0, 0); }; if (vetroB.complete && vetroB.width) fai(); else vetroB.addEventListener('load', fai);
}

function testata() {
  const t = $('#testa'), sez = [['.scelta', 'chiaro', '#scelta'], ['.canna', 'scuro', '#canna'], ['.posa', 'chiaro', ''], ['.cura', 'chiaro', '#cura'], ['.sopralluogo', 'scuro', '#sopralluogo'], ['.piede', 'chiaro', '']], link = (h) => $$('nav a', t).forEach((a) => a.classList.toggle('qui', !!h && a.getAttribute('href') === h));
  const tono = () => { t.style.setProperty('--tono', document.body.dataset.tono === 'chiaro' ? '#fff' : '#1b1e25'); }; new MutationObserver(tono).observe(document.body, { attributes: true, attributeFilter: ['data-tono'] });
  sez.forEach(([s, c, h]) => ScrollTrigger.create({ trigger: s, start: 'top 40px', end: 'bottom 40px', onToggle: (x) => { if (x.isActive) { document.body.dataset.tono = c; link(h); } } })); ScrollTrigger.create({ trigger: '#viaggio', start: 'top top', end: 'bottom 40px', onToggle: (x) => x.isActive && link('') });
  let y0 = 0; addEventListener('scroll', () => { const y = scrollY, fuori = y > $('#viaggio').offsetHeight - innerHeight * 0.98; t.classList.toggle('via', fuori && y > y0 + 1); y0 = y; root.classList.toggle('oltre', y > innerHeight * 0.5); }, { passive: true }); t.addEventListener('focusin', () => t.classList.remove('via'));
}

/* le fiamme piccole partono solo quando si vedono */
function video() { const io = new IntersectionObserver((v) => v.forEach(({ target: e, isIntersecting: i }) => { if (i) { if (!e.src) e.src = mobile && e.dataset.p ? e.dataset.p : e.dataset.src; if (!fermo) gioca(e); } else e.pause(); }), { rootMargin: '100px' }); $$('video.fiamma').forEach((e) => io.observe(e)); if (fermo) $('#caminoV').preload = 'none'; }

function entrate() {
  if (fermo) return; for (const s of ['.scelta h2', '.canna > h2', '.posa h2', '.cura h2', '.sopralluogo h2']) gsap.from(s, { yPercent: 40, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: s, start: 'top 88%' } });
  gsap.from('.fasi li', { x: -50, opacity: 0, stagger: 0.1, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.fasi', start: 'top 82%' } }); gsap.from('.carte', { yPercent: 14, rotation: 2.5, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.carte', start: 'top 88%' } });
  gsap.fromTo('.vetro', { clipPath: 'inset(12% 30% 12% 0 round 0 26px 26px 0)' }, { clipPath: 'inset(0% 0% 0% 0 round 0 26px 26px 0)', ease: 'none', scrollTrigger: { trigger: '.cura', start: 'top 80%', end: 'top 10%', scrub: true } }); gsap.from('.piede__n', { yPercent: 60, ease: 'none', scrollTrigger: { trigger: '.piede', start: 'top bottom', end: 'bottom bottom', scrub: true } });
}
