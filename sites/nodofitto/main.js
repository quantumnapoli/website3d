// NODOFITTO — regia. Un solo tappeto: si srotola, riempie lo schermo, si entra nel pelo, i nodi cambiano disegno.
import { Pelo } from './pelo.js';
import { insegna, DISEGNI, FILI } from './disegni.js';
import { rastrello, campioni, pianta, primaDopo, modulo } from './sezioni.js';
import { telaio } from './telaio.js';

const { gsap, ScrollTrigger, Lenis } = window; gsap.registerPlugin(ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement, q = new URLSearchParams(location.search);
const ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches || q.has('fermo');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), span = (p, a, b) => clamp((p - a) / (b - a)), liscia = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t, mixk = (a, b, t) => Math.exp(mix(Math.log(a), Math.log(b), t));
const TESTA = 58, GIALLO = [1, .788, .078], ROSA = [1, .561, .722];

/* ---- navigazione ---- */
const lenis = ridotto ? null : new Lenis({ lerp: .11, anchors: false });
if (lenis) { lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
const apri = $('#apri');
const chiudi = () => { root.classList.remove('aperto'); apri.setAttribute('aria-expanded', 'false'); apri.textContent = 'Menu'; lenis?.start(); };
apri.addEventListener('click', () => { const a = root.classList.toggle('aperto'); apri.setAttribute('aria-expanded', a); apri.textContent = a ? 'Chiudi' : 'Menu'; a ? lenis?.stop() : lenis?.start(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('aperto')) { chiudi(); apri.focus(); } });
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return; const m = $(a.getAttribute('href')); if (!m) return; e.preventDefault(); chiudi();
  if (a.dataset.motivo) $('#modulo').motivo.value = a.dataset.motivo;
  const y = m.id === 'cima' ? 0 : m.getBoundingClientRect().top + scrollY - (m.id === 'misura' ? 0 : TESTA - 1);
  if (lenis) lenis.scrollTo(y, { duration: clamp(Math.abs(y - scrollY) / 3000, .9, 2.4), force: true }); else scrollTo(0, y);
  m.setAttribute('tabindex', '-1'); m.focus({ preventScroll: true });
});
const voci = $$('#menu a'); 
{ const io = new IntersectionObserver((v) => v.forEach((e) => { const id = '#' + e.target.id; voci.forEach((a) => { if (a.getAttribute('href') === id) e.isIntersecting ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); }); }), { rootMargin: '-45% 0px -50% 0px' }); voci.forEach((a) => io.observe($(a.getAttribute('href')))); }

/* ---- il viaggio ---- */
async function viaggio() {
  const tela = $('#gl'), palco = $('#palco'), apre = $('#apre'), palle = $$('.g'), toppe = $$('.toppa');
  const foto = new Image(); foto.src = 'media/pelo.jpg';
  await Promise.all([foto.decode(), document.fonts.load('600 40px Figtree')]);
  let T, vert, W, H, BH, w, h, S0, dpr = Math.min(devicePixelRatio || 1, innerWidth < 900 ? 2 : 1.6); const fisso = q.has('q'); if (fisso) dpr = +q.get('q') || 1;
  const nuovoVerso = () => {
    const v = innerWidth / innerHeight < 1.05; if (T && v === vert) return; vert = v; BH = vert ? 84 : 62; w = vert ? 208 : 328; h = vert ? 8 + BH * 4 : 132; S0 = vert ? 4 + BH * 2 + 5 : 211;
    if (T) { T.w = w; T.h = h; T.asse = vert ? 'y' : 'x'; T.rifaiPettine(); } else T = new Pelo(tela, { w, h, foto, asse: vert ? 'y' : 'x' });
    T.disegno('a', insegna(w, h, 40, BH, 4, 'Figtree')); T.disegno('b', DISEGNI.ritagli(w, h)); T.disegno('c', DISEGNI.soli(w, h));
  };
  const G = {}; // misure che dipendono dalla finestra
  const misura = () => {
    W = innerWidth; H = tela.clientHeight; nuovoVerso(); T.misura(W, H, dpr);
    G.pieno = Math.max(W / (w * .78), H / (h * .76)); G.vicino = clamp(W / 15, vert ? 40 : 58, 104); G.fuori = Math.min(W * (vert ? .84 : .78) / w, (H - TESTA) * .76 / h);
    if (vert) { G.k0 = Math.min(W * .93 / w, (H - TESTA) * .50 / S0); G.x0 = 0; G.y0 = h / 2 - (H / 2 - TESTA - 26) / G.k0 / .96; }
    else { G.k0 = Math.min(W * .625 / S0, (H - TESTA - 44) / 146); G.x0 = -w / 2 + (W * .5 - W * .042) / G.k0; G.y0 = (TESTA * .5 + 4) / G.k0; }
    const ap = st.apri; st.apri = 1; regia(0); const b = bordo(); st.b0 = b; st.apri = ap; regia(st.p);
    if (vert) { apre.style.cssText = `--ax:${W * .05}px;--ay:${b + 14}px;--aw:${W * .9}px;--ah:${clamp(Math.min(W * .078, H * .041), 21, 52)}px`; }
    else { const l = b + W * .028; const aw = W * .965 - l; apre.style.cssText = `--ax:${l}px;--aw:${aw}px;--ay:${H * (H < 700 ? .17 : .215)}px;--ah:${clamp(aw * .115, 24, 68)}px`; }
  };
  const st = { p: 0, pv: 0, apri: 0, b0: 0, sporco: 0, t: 0 };
  const s = () => T.s;
  // dove finisce il rotolo sullo schermo
  const bordo = () => { const R = T.raggio(), a = Math.min(s().steso, vert ? h : w); T.camera(); return vert ? Math.max(T.schermo(-w / 2, h / 2 - a - R, 0)[1], T.schermo(w / 2, h / 2 - a - R, 0)[1]) : Math.max(T.schermo(a - w / 2 + R, h / 2, R)[0], T.schermo(a - w / 2 + R, -h / 2, R)[0]); };
  function regia(p) {
    const o = s(), a = liscia(span(p, .005, .165)), L = vert ? h : w;
    o.steso = p > .165 ? L + 10 : mix(mix(28, S0, st.apri), L + 6, span(p, .0, .165) ** 1.15) + (p < .02 ? Math.sin(st.t * .9) * 1.1 * st.apri : 0);
    const fx = vert ? 0 : -18, fy = vert ? 10 : 0, m1 = [vert ? -20 : -60, vert ? 60 : 2], m2 = [vert ? 26 : 24, vert ? -40 : 6];
    let k = mixk(G.k0, G.pieno, a), x = mix(G.x0, fx, a), y = mix(G.y0, fy, a), ti = mix(.34, .20, a), gi = mix(vert ? 0 : .035, 0, a);
    k *= 1 + .10 * span(p, .165, .30);
    const d1 = liscia(span(p, .285, .385)), e1 = liscia(span(p, .485, .575));
    k = mixk(k, G.vicino, d1); const f1 = liscia(span(p, .285, .345)); x = mix(x, m1[0], f1); y = mix(y, m1[1], f1); ti = mix(ti, .66, d1);
    x += mix(0, 3.5, span(p, .36, .5)) * (1 - e1);
    k = mixk(k, G.pieno * 1.02, e1); x = mix(x, 0, e1); y = mix(y, 0, e1); ti = mix(ti, .24, e1);
    const d2 = liscia(span(p, .725, .80)), e2 = liscia(span(p, .885, .985)), f2 = liscia(span(p, .725, .765));
    k = mixk(k, G.vicino * .9, d2); x = mix(x, m2[0], f2); y = mix(y, m2[1], f2); ti = mix(ti, .60, d2);
    k = mixk(k, G.fuori, e2); x = mix(x, 0, e2); y = mix(y, (TESTA * .4) / G.fuori, e2); ti = mix(ti, .30, e2); gi = mix(gi, vert ? 0 : -.05, e2);
    o.k = k; o.x = x; o.y = y; o.tilt = ti; o.giro = gi;
    const secondo = p > .65; T.coppia = secondo ? ['b', 'c'] : ['a', 'b']; const m = secondo ? m2 : m1; o.cx = m[0]; o.cy = m[1] + 1;
    o.onda = secondo ? mix(0, 24, span(p, .79, .88)) + 520 * span(p, .885, .96) ** 2 : mix(0, 24, span(p, .385, .485)) + 520 * span(p, .485, .56) ** 2;
    o.pav = p > .4 ? ROSA : GIALLO;
  }
  const veste = (p) => {
    const b = bordo() - st.b0, sp = Math.max(0, b), via = p > .15; apre.style.visibility = via ? 'hidden' : 'visible';
    if (!via) apre.style.transform = vert ? `translate3d(0,${sp}px,0)` : `translate3d(${sp}px,0,0)`;
    palle.forEach((g, i) => { g.style.visibility = p > .16 ? 'hidden' : 'visible'; if (p > .16) return; const f = [1.25, 1.1, 1.5, 0][i], t = st.t * (.35 + i * .07) + i * 2, dx = Math.sin(t) * 9, dy = Math.cos(t * .8) * 8, px = (st.mx || 0) * (10 + i * 7), py = (st.my || 0) * (8 + i * 5); const sx = vert ? 0 : sp * f, sy = vert ? (i === 3 ? sp : sp * f) : i === 3 ? p * H * 3.4 : 0; g.style.transform = `translate3d(${sx + dx + px}px,${sy + dy + py}px,0) rotate(${(sx + sy) * .28 + Math.sin(t * .7) * 5}deg)`; });
    palco.style.setProperty('--fondo', span(p, .95, 1));
    toppe.forEach((t) => { const a = +t.dataset.da, z = +t.dataset.a, d = .018, i = liscia(span(p, a, a + d)), f = liscia(span(p, z - d, z)); const vis = i > 0 && f < 1; t.style.visibility = vis ? 'visible' : 'hidden'; if (vis) t.style.transform = `translate3d(0,${(1 - i + f) * (t.offsetHeight + H * .1)}px,0)`; });
  };
  addEventListener('resize', () => { misura(); st.sporco = 2; });
  misura();

  /* il pettine: basta passare sopra */
  let ult = null, raggio = () => Math.max(2.6, (innerWidth < 900 ? 34 : 56) / s().k);
  const passa = (x, y) => { const r = tela.getBoundingClientRect(), p = T.punta(x - r.left, y - r.top); if (ult) { const dx = p[0] - ult[0], dy = p[1] - ult[1], l = Math.hypot(dx, dy); if (l * s().k < 2) return; if (l < 80) { const n = Math.ceil(l / (raggio() * .4)); for (let i = 1; i <= n; i++) T.pettina(ult[0] + dx * i / n, ult[1] + dy * i / n, dx, dy, raggio(), .42); } st.sporco = 2; } ult = p; };
  palco.addEventListener('pointermove', (e) => { st.mx = e.clientX / W - .5; st.my = e.clientY / H - .5; if (e.pointerType === 'mouse') passa(e.clientX, e.clientY); });
  palco.addEventListener('pointerleave', () => { ult = null; });
  tela.addEventListener('touchstart', () => { ult = null; }, { passive: true }); tela.addEventListener('touchmove', (e) => passa(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
  if (matchMedia('(pointer: coarse)').matches) $('#comePettini').textContent = 'Passa il dito sul tappeto: la lana si piega e cambia luce.';
  const spazzola = (dx, dy) => { const o = { t: 0 }, vw = W / s().k / 2, vh = H / s().k / 2, cx = s().x, cy = s().y, r = (dx ? vh : vw) * 1.3; gsap.to(o, { t: 1, duration: 1.1, ease: 'power1.inOut', onUpdate() { T.pettina(cx + dx * vw * 1.2 * (o.t * 2 - 1), cy + dy * vh * 1.2 * (o.t * 2 - 1), dx, dy, r, .34); st.sporco = 2; } }); };
  $$('[data-pettina]').forEach((b) => b.addEventListener('click', () => spazzola(0, +b.dataset.pettina)));
  tela.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (d) { e.preventDefault(); spazzola(...d); } });

  if (ridotto) { st.apri = 1; regia(0); T.disegna(); gsap.ticker.add(() => { if (st.sporco) { st.sporco = 0; T.disegna(); } }); return; }
  gsap.to(st, { apri: 1, duration: q.has('subito') ? .01 : 2.3, ease: 'power3.inOut' });
  gsap.from(apre, { autoAlpha: 0, duration: .8, delay: q.has('subito') ? 0 : 1.5 });

  /* si disegna solo quando serve; se il computer fatica la nitidezza scende un poco */
  let vista = true, prima = 0, media = 16, conta = 0; new IntersectionObserver(([e]) => { vista = e.isIntersecting; }).observe(palco);
  ScrollTrigger.create({ trigger: '#viaggio', start: 'top top', end: 'bottom bottom', onUpdate: (e) => { st.p = e.progress; }, onRefresh: (e) => { st.p = e.progress; } });
  gsap.ticker.add((t, dt) => {
    if (!vista) { prima = 0; return; }
    st.t = t; const d = st.p - st.pv; st.pv += Math.abs(d) < 2e-5 ? d : d * (1 - Math.exp(-dt / 90));
    const vivo = Math.abs(d) > 1e-6 || st.sporco > 0 || st.pv < .16 || st.apri < 1; if (!vivo) { prima = 0; return; }
    st.sporco = Math.max(0, st.sporco - 1); regia(st.pv); veste(st.pv); T.disegna(); root.dataset.p = st.pv.toFixed(4);
    if (prima && !fisso) { media += (dt - media) * .08; if (++conta > 30 && media > 25 && dpr > .62) { dpr = Math.max(.6, dpr * .8); T.misura(W, H, dpr); T.disegna(); conta = 0; media = 16; } } prima = 1;
  });
  window.__T = T; window.__st = st;
}

/* ---- passaggi fra una sezione e l'altra ---- */
function passaggi() {
  const caso = (i) => { const x = Math.sin(i * 91.7) * 4371.3; return x - Math.floor(x); }, stretto = innerWidth < 760, C = ['var(--blu)', 'var(--latte)', 'var(--fucsia)', 'var(--giallo)', 'var(--notte)', 'var(--menta)', 'var(--rosso)'];
  const st = $('#tStrisce'), or = $('#tOrdito');
  for (let i = 0; i < (stretto ? 7 : 14); i++) { const e = document.createElement('i'); e.style.setProperty('--c', C[(i * 3) % 7]); st.append(e); }
  for (let i = 0; i < (stretto ? 26 : 62); i++) or.append(document.createElement('i'));
  const scrub = (el, fn, start = 'top bottom', end = 'bottom 62%') => ScrollTrigger.create({ trigger: el, start, end, onUpdate: (s) => fn(s.progress), onRefresh: (s) => fn(s.progress) });
  scrub(st, (p) => [...st.children].forEach((e, i) => { e.style.transform = `scaleY(${.04 + .96 * liscia(clamp(p * 1.9 - caso(i) * .9))})`; }));
  scrub(or, (p) => [...or.children].forEach((e, i) => { const a = clamp(p * 1.7 - caso(i + 5) * .7); e.style.transform = `scale(${mix(.16, 1.06, clamp(a * 1.6 - .6))},${.05 + .95 * liscia(clamp(a * 1.5))})`; }));
  $$('.t-nodi').forEach((c) => {
    const x = c.getContext('2d'); let cw, ch, n, g; const mis = () => { cw = c.width = c.clientWidth; ch = c.height = c.clientHeight; g = cw < 760 ? 22 : 34; n = Math.ceil(cw / g); };
    const dis = (p) => { x.clearRect(0, 0, cw, ch); x.fillStyle = c.dataset.colore; const m = Math.ceil(ch / g); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const r = clamp((p * 2.1 - (1 - (j + 1) / m) * .75 - caso(i * 17 + j * 131) * .45) * 2.6); if (r <= 0) continue; const q = g * r + (r >= 1 ? 1 : 0), o = (g - q) / 2; x.beginPath(); x.roundRect(i * g + o, ch - (m - j) * g + o, q, q, (1 - r) * g * .5); x.fill(); } };
    mis(); addEventListener('resize', mis); scrub(c, dis);
  });
  $$('.srotola').forEach((e) => { const alto = e.classList.contains('srotola--sfondo'); scrub(e, (p) => e.style.setProperty('--s', p ** 1.7), 'top 78%', () => (alto ? `top+=${Math.max(0, e.offsetHeight - innerHeight)} top` : `top top+=${TESTA}`)); });
  const f = $('#tFilo'), pa = $('path', f), im = $('img', f), L = pa.getTotalLength(); pa.style.strokeDasharray = L;
  scrub(f, (p) => { const l = L * p, a = pa.getPointAtLength(l), W = f.clientWidth, d = im.offsetWidth; pa.style.strokeDashoffset = L - l; im.style.transform = `translate3d(${a.x / 1000 * W - d * .25}px,${a.y - 34}px,0) rotate(${p * W / d * 115}deg)`; }, 'top bottom', 'bottom 30%');

  // entrate legate al contenuto
  gsap.from('#rastrello button span', { clipPath: 'inset(0 0 100% 0)', duration: 1.1, stagger: .09, ease: 'power3.inOut', scrollTrigger: { trigger: '#rastrello', start: 'top 82%' } });
  gsap.utils.toArray('.piatti__r li').forEach((e, i) => gsap.fromTo(e, { y: [60, 160, 100][i] }, { y: [-60, -20, -110][i], ease: 'none', scrollTrigger: { trigger: '.piatti', start: 'top bottom', end: 'bottom top', scrub: true } }));
  if (innerWidth > 900) $$('#passi li').forEach((e, i) => gsap.fromTo(e, { x: 70 * (1 + i % 2) }, { x: 0, ease: 'none', scrollTrigger: { trigger: e, start: 'top bottom', end: 'top 62%', scrub: true } }));
  gsap.fromTo('.prova__f img', { yPercent: -13 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.prova', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from('.campioni button', { y: -40, duration: .7, stagger: .035, ease: 'back.out(2)', clearProps: 'transform', scrollTrigger: { trigger: '#campioni', start: 'top 88%' } });
  gsap.fromTo('.contatti__r img', { xPercent: 9, rotate: -3 }, { xPercent: 0, rotate: 0, ease: 'none', scrollTrigger: { trigger: '.contatti__r', start: 'top bottom', end: 'bottom bottom', scrub: true } });
}

/* ---- avvio ---- */
$$('video').forEach((v) => new IntersectionObserver(([e]) => { if (ridotto) return; e.isIntersecting ? v.play().catch(() => {}) : v.pause(); }, { rootMargin: '200px' }).observe(v));
pianta(); const usa = rastrello((id) => pianta.disegno(id)); campioni(); primaDopo(); modulo(); void usa;
if (ridotto) {
  root.classList.add('fermo'); const d = document.createElement('div'); d.className = 'toppe'; d.append(...$$('.toppa')); $('#palco').append(d);
}
const senza = () => { const i = new Image(); const vert = innerWidth / innerHeight < 1.05; i.src = `media/apertura${vert ? '-m' : ''}.webp`; i.className = 'statica'; i.alt = ''; $('#gl').replaceWith(i); if (!ridotto) { root.classList.add('fermo'); const d = document.createElement('div'); d.className = 'toppe'; d.append(...$$('.toppa')); $('#palco').append(d); } $('#apre').style.cssText = vert ? '--ax:5vw;--aw:90vw;--ay:52svh;--ah:7.4vw' : '--ax:75vw;--aw:21vw;--ah:2.6vw'; $('.telaio').hidden = $('.toppa--gesto').hidden = true; };
try { await viaggio(); telaio({ ridotto, FILI }); } catch (e) { console.warn('Senza WebGL 2 si vede la versione ferma.', e.message); senza(); }
if (!ridotto) passaggi();
root.classList.remove('is-boot'); ScrollTrigger.refresh();
addEventListener('load', () => ScrollTrigger.refresh());
