// Presasicura. Lo scroll in giù fa salire: i pannelli arrivano dall'alto e la ripresa avanza con il climber.
import { avviaVia } from './via.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const { gsap } = window, html = document.documentElement, calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), liscio = (x) => x * x * (3 - 2 * x), tra = (x, a, b) => lim((x - a) / (b - a));
const piani = $$('.piano'), mondo = $('#mondo'), parete = $('#parete');

/* ------------------------------------------------ fotogrammi della ripresa: finestra di ImageBitmap */
class Film {
  constructor() { this.p = matchMedia('(max-width: 760px)').matches; this.n = this.p ? 60 : 80; this.dir = `media/${this.p ? 'p' : 'g'}/`; this.b = []; this.bm = new Map(); this.viste = new Set(); }
  async carica() {
    const ordine = [...Array(this.n).keys()].sort((a, b) => (a % 8 ? 1 : 0) - (b % 8 ? 1 : 0) || a - b), coda = [...ordine];
    await Promise.all([0, 1, 2, 3, 4, 5].map(async () => { while (coda.length) { const i = coda.shift(); try { this.b[i] = await (await fetch(`${this.dir}${String(i).padStart(2, '0')}.webp`)).blob(); if (Math.abs(i - (this.qui || 0)) < 6) this.apri(i); } catch { /* resta il fotogramma vicino */ } } }));
  }
  apri(i) { if (this.bm.has(i) || !this.b[i]) return; this.bm.set(i, null); createImageBitmap(this.b[i]).then((m) => { this.bm.set(i, m); this.viste.forEach((v) => (v.ult = -1)); }, () => this.bm.delete(i)); }
  vicino(i) { this.qui = i; for (let d = 0; d < 7; d++) { this.apri(i + d); this.apri(i - d); } for (const [k, m] of this.bm) if (Math.abs(k - i) > 14 && m) { m.close(); this.bm.delete(k); } for (let d = 0; d < 14; d++) for (const j of [i - d, i + d]) if (this.bm.get(j)) return [j, this.bm.get(j)]; return null; }
}
// disegna a riempimento; fx = punto dell'immagine da tenere al centro
function dipingi(cv, film, q, fx) {
  const i = Math.round(lim(q) * (film.n - 1)), r = film.vicino(i); film.viste.add(cv); if (!r || cv.ult === r[0]) return; cv.ult = r[0];
  const m = r[1], W = cv.width, H = cv.height, k = Math.max(W / m.width, H / m.height), w = m.width * k, h = m.height * k, x = lim(W / 2 - fx * w, W - w, 0);
  cv.getContext('2d').drawImage(m, x, (H - h) * .2, w, h); cv.classList.add('ok');
}

/* ------------------------------------------------ polvere di magnesite */
const polvere = $('#polvere'), pc = polvere.getContext('2d'); let grani = [], pD = 1;
function sbuffo(x, y, n = 26, forza = 1) { if (calmo) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = Math.random() ** 2 * 5 * forza; grani.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.2 * forza, r: 1 + Math.random() ** 3 * 22 * forza, a: .15 + Math.random() * .4, v: 1 }); } }
function cade(x, y, giu) { grani.push({ x: x + (Math.random() - .5) * 16, y, vx: (Math.random() - .5) * .5, vy: 2 + Math.random() * 2, r: .7 + Math.random() * 1.5, a: .95, v: 1, fine: giu }); }
function soffia() {
  if (!grani.length) { if (polvere.pieno) { pc.clearRect(0, 0, polvere.width, polvere.height); polvere.pieno = false; } return; }
  polvere.pieno = true; pc.setTransform(pD, 0, 0, pD, 0, 0); pc.clearRect(0, 0, innerWidth, innerHeight);
  for (const g of grani) { g.x += g.vx; g.y += g.vy; if (g.fine) { g.vy += .16; if (g.y > g.fine) g.v = 0; } else { g.vx *= .93; g.vy = g.vy * .93 + .015; g.r *= 1.012; g.v -= .02; } pc.globalAlpha = Math.max(0, g.a * g.v); if (g.r > 4) { const s = pc.createRadialGradient(g.x, g.y, 0, g.x, g.y, g.r); s.addColorStop(0, '#fff'); s.addColorStop(1, '#fff0'); pc.fillStyle = s; } else pc.fillStyle = '#fff'; pc.beginPath(); pc.arc(g.x, g.y, g.r, 0, 6.3); pc.fill(); }
  pc.globalAlpha = 1; grani = grani.filter((g) => g.v > 0).slice(-420);
}

/* ------------------------------------------------ prese in primo piano: [img, quota, x%, larghezza vw, velocità, giro, solo desktop] */
const DAVANTI = [
  ['s-giallo', -.3, 3, 20, 1.5, -12], ['arancio', .22, 81.4, 4, 1.25, 14], ['f-blu', .36, 86, 5.2, 1.15, 0],
  ['s-arco-blu', 1.5, 90, 24, 2, 20], ['f-giallo', 1.46, 30, 7, 1.6, -10], ['s-verde', 2.62, 8, 22, 2.1, 30], ['blu3', 2.6, 60, 9, 1.7, 0],
  ['s-giallo', 3.62, 88, 27, 2, -12], ['verde', 3.58, 40, 11, 1.7, -8], ['s-f-rosso2', 4.6, 90, 19, 2.1, 16], ['blu2', 4.56, 24, 10, 1.7, 24],
  ['s-verde', 5.62, 6, 24, 2, 24], ['f-rosso', 5.58, 62, 8, 1.7, -30], ['s-arco-blu', 6.6, 82, 26, 2, -40], ['f-verde', 6.55, 22, 9, 1.7, 6],
];
const davanti = $('#davanti'); let front = [];
function creaDavanti() { davanti.innerHTML = ''; const stretto = innerWidth < innerHeight; front = DAVANTI.map(([n, u, x, w, k, r], i) => { const im = new Image(); im.src = `media/prese/${n}.webp`; im.alt = ''; const L = w * (stretto ? 1.75 : 1) * innerWidth / 100; im.style.width = L + 'px'; davanti.append(im); if (stretto && i < 3) { x = [100, 12, 90][i]; u += [.28, .06, .84][i]; } return { im, u, x: x / 100, L, k, r, i }; }); }

/* ------------------------------------------------ geometria della salita */
const SOSTA = [3, .6, 1, .7, .8, .6, .25]; let H = 1, inizi = [], film, s = 0, meta = 0, px = 0, py = 0, mx = 0, my = 0, salita = false, ferma = -1;
function misura() {
  const vero = $('.materasso').getBoundingClientRect(); H = parete.clientHeight; let y = 0; inizi = SOSTA.map((h) => { const a = y; y += h + 1; return a; });
  document.body.style.height = (y - 1) * H + (window.innerHeight) + 'px'; pD = Math.min(2, devicePixelRatio || 1); polvere.width = innerWidth * pD; polvere.height = innerHeight * pD;
  const D = Math.min(film.p ? 2 : 1.5, devicePixelRatio || 1); for (const cv of [$('#film'), $('#specchio')]) { const b = [cv.clientWidth, cv.clientHeight]; if (b[0]) { cv.width = b[0] * D; cv.height = b[1] * D; cv.ult = -1; } }
  creaDavanti(); cordaVia(); segna(); ferma = -1; void vero;
}
/* la voce del menu segue il pannello in vista, sia in salita sia nella versione ferma */
const { ScrollTrigger } = window; let soglie = [];
function segna() {
  if (!ScrollTrigger) return; gsap.registerPlugin(ScrollTrigger); soglie.forEach((x) => x.kill());
  const qui = (k) => $$('#voci a').forEach((a) => (a.hash.slice(1) === piani[k].id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  soglie = piani.map((p, k) => ScrollTrigger.create({ ...(salita ? { start: k ? (inizi[k] - .5) * H : 0, end: k < piani.length - 1 ? (inizi[k + 1] - .5) * H : (inizi[k] + 2) * H } : { trigger: p, start: 'top center', end: 'bottom center' }), onToggle: (x) => x.isActive && qui(k) }));
}
const posto = (i) => (inizi[i] + (i ? Math.min(.25, SOSTA[i] / 3) : 0)) * H;
function stato(v) { let i = 0; while (i < SOSTA.length - 1 && v >= inizi[i + 1]) i++; const d = v - inizi[i], sosta = lim(d / SOSTA[i]), t = i < SOSTA.length - 1 ? lim(d - SOSTA[i]) : 0; return { i, sosta, cam: i + (t < 1 ? t * .35 + liscio(t) * .65 : 1), avanti: i + (i ? .14 * sosta : 1.05 * sosta) + t }; }
const dida = $$('.dida li'), pann = $('.pannello');

let specchioQ = 0, specchioV = 0, viste = new Set();
function disegna() {
  const { i, sosta, cam } = stato(s / H), avanti = stato(s / H).avanti + (i ? 1.05 : 0), stretto = innerWidth < innerHeight;
  mondo.style.transform = `translate3d(0,${(cam * (H + innerHeight * .15)).toFixed(1)}px,0)`;
  piani.forEach((p, k) => { const on = cam > k - 1.02 && cam < k + 1.2; if (on !== p.on) { p.on = on; p.classList.toggle('vicino', on); } if (on) { const f = lim((cam - k) * (H + innerHeight * .15), 0, innerHeight * .15); if (f !== p.fermo) { p.fermo = f; p.style.transform = f ? `translate3d(0,${-f.toFixed(1)}px,0)` : ''; } } if (cam > k - .55 && !viste.has(k)) { viste.add(k); entra(k); } });
  if (cam < 1.1) {
    const q = lim(sosta), sipario = liscio(tra(q, .03, .3));
    dipingi($('#film'), film, i ? 1 : q, film.p ? .33 : stretto ? .3 : .5);
    if (stretto) { pann.style.setProperty('--via', sipario); $('h1').style.opacity = $('.frase').style.opacity = 1 - tra(q, .04, .16); $('.frase').style.visibility = q > .16 ? 'hidden' : ''; $('h1').style.transform = $('.frase').style.transform = `translateY(${tra(q, .02, .2) * 90}px)`; }
    else { pann.style.transform = `translate3d(0,${sipario * H * 1.04}px,0)`; pann.style.visibility = sipario > .99 ? 'hidden' : ''; }
    dida.forEach((l, k) => { const a = (stretto ? [.17, .45, .73] : [.3, .55, .79])[k], b = (stretto ? [.4, .68, 2] : [.5, .75, 2])[k], e = tra(q, a, a + .05), u = tra(q, b, b + .05); l.style.opacity = e * (1 - u); l.style.transform = `translate3d(0,${(1 - e) * -90 + u * 110}px,0)`; });
  }
  for (const f of front) { const y = (avanti - f.u) * f.k * H, on = Math.abs(y) < H * .5 + f.L; if (on !== f.on) { f.on = on; f.im.style.visibility = on ? 'visible' : 'hidden'; } if (on) { const t = performance.now() / 1000, o = calmo ? 0 : Math.sin(t * .7 + f.i * 1.9); f.im.style.transform = `translate3d(${(f.x * innerWidth - f.L / 2 + mx * f.k * -16).toFixed(1)}px,${(y - f.L / 2 + o * 7 * f.k + my * f.k * -12).toFixed(1)}px,0) rotate(${(f.r + o * 2.2 + y / H * 9).toFixed(2)}deg)`; } }
  if (cam > 1.2 && cam < 2.9) dipingi($('#specchio'), film, .03 + specchioV * .94, .15 + specchioV * .05);
  if (cam > 3.2 && cam < 4.9) { const L = cordaL; const f = 1 - tra(cam + (i === 4 ? sosta * .5 : 0), 3.75, 4.45); for (const p of $$('.corda-via .om,.corda-via .c1')) p.style.strokeDashoffset = L * f; $('#maschera-corda path')?.setAttribute('stroke-dashoffset', L * f); }
  $('.quota').style.transform = `scaleX(${(s / ((inizi.at(-1) + SOSTA.at(-1)) * H)).toFixed(4)})`;
  if (cam > .5 && cam < 1.6) $('.fune').style.rotate = `${(Math.sin(performance.now() / 1100) * 1.1 + mx * 2.5 + (meta - s) / H * 9).toFixed(2)}deg`;
  if (Math.abs(cam - 5) < .3 && !calmo && $('.noleggio').dataset.per === 'corda') { const im = $('.magnesite img'), r = im.getBoundingClientRect(), P = innerWidth <= 760, nw = im.naturalWidth || 1, nh = im.naturalHeight || 1, k = Math.max(r.width / nw, r.height / nh), oy = P ? .42 : .8, a = P ? [.375, .43, .76] : [.563, .435, .755]; if (Math.random() < .8) cade(r.left + (r.width - nw * k) / 2 + a[0] * nw * k, r.top + (r.height - nh * k) * oy + a[1] * nh * k, r.top + (r.height - nh * k) * oy + a[2] * nh * k); }
}
let tPrec = 0;
function giro(t) {
  const dt = Math.min(50, t - tPrec); tPrec = t; meta = scrollY; const k = 1 - Math.exp(-dt / (matchMedia('(pointer: coarse)').matches ? 45 : 95)); s += (meta - s) * k; if (Math.abs(meta - s) < .3) s = meta;
  mx += (px - mx) * .07; my += (py - my) * .07; specchioV += (specchioQ - specchioV) * .07; disegna(); soffia(); requestAnimationFrame(giro);
}

/* ------------------------------------------------ ingressi: le prese si avvitano, i testi salgono */
function entra(k) {
  if (!gsap || calmo) return; const p = piani[k]; if (k === 0) { gsap.from('.frase > *', { y: 60, duration: .9, stagger: .1, ease: 'power3.out', delay: .25 }); gsap.from('.pannello h1 span', { [innerWidth < innerHeight ? 'xPercent' : 'yPercent']: innerWidth < innerHeight ? -30 : -40, duration: 1.3, ease: 'expo.out' }); gsap.fromTo('.ripresa', { scale: 1.09 }, { scale: 1, duration: 1.8, ease: 'power3.out', transformOrigin: '30% 40%' }); return; }
  const t = $$('h2, .meta > *, .regola, .scelta button, .testo > *, .ore > .nota, #giorni li, #modulo, .capo p', p); gsap.from(t, { y: -46, duration: .9, stagger: .035, ease: 'back.out(1.5)', clearProps: 'transform,translate' });
  const pr = $$('.presa img, .passi img', p); if (pr.length) gsap.from(pr, { scale: 0, rotation: -200, duration: .9, stagger: { each: .03, from: 'end' }, ease: 'back.out(1.6)', clearProps: 'transform,scale,rotate' });
  const mg = $('.mega', p); if (mg) gsap.from(mg, { rotation: -38, y: -H * .55, duration: 1.5, ease: 'power3.out' }); const ba = $$('#giorni i b', p); if (ba.length) gsap.from(ba, { scaleX: 0, duration: 1, stagger: .06, ease: 'power3.out', delay: .2 });
}

/* corda che collega le prese della prima volta */
let cordaL = 1;
function cordaVia() {
  const v = $('.corda-via'), li = $$('.passi li'); if (!salita) return; const R = v.getBoundingClientRect(); if (!R.width) return;
  const q = li.map((l) => { const m = $('img', l), r = l.getBoundingClientRect(); return [r.left - R.left + m.offsetLeft + m.offsetWidth / 2, r.top - R.top + m.offsetTop + m.offsetHeight / 2]; });
  const st = innerWidth < innerHeight, pt = [[q[0][0] - (st ? 60 : 90), R.height + 90], ...q, st ? [q[4][0] + 130, -60 + q[4][1] - 90] : [R.width * .93, -120]]; let d = `M${pt[0]}`;
  for (let i = 1; i < pt.length; i++) { const [a, b] = pt[i - 1], [x, y] = pt[i]; d += st ? `C${a} ${(b + y) / 2 + 26},${x} ${(b + y) / 2 + 26},${x} ${y}` : `C${a + (x - a) * .6} ${b + (i > 1 ? 16 : -40)},${x - (x - a) * .16} ${b - (b - y) * .1},${x} ${y}`; }
  v.setAttribute('viewBox', `0 0 ${R.width} ${R.height}`); $$('path', v).forEach((p) => p.setAttribute('d', d)); cordaL = $('.c1', v).getTotalLength(); for (const p of $$('.om,.c1', v)) p.style.strokeDasharray = cordaL;
  $('#maschera-corda')?.remove(); v.insertAdjacentHTML('afterbegin', `<mask id="maschera-corda" maskUnits="userSpaceOnUse" x="-200" y="-300" width="${R.width + 400}" height="${R.height + 600}"><path d="${d}" stroke="#fff" fill="none" stroke-dasharray="${cordaL}" stroke-dashoffset="${cordaL}" style="stroke:#fff;stroke-width:16"/></mask>`); $('.c2', v).setAttribute('mask', 'url(#maschera-corda)');
}

/* ------------------------------------------------ spostamenti */
let volo; const fermaVolo = () => volo?.kill(); addEventListener('wheel', fermaVolo, { passive: true }); addEventListener('touchstart', fermaVolo, { passive: true });
function vaiA(id, sub) {
  const i = piani.findIndex((p) => p.id === id); if (i < 0) return; chiudi(); if (!salita) { piani[i].scrollIntoView({ behavior: calmo ? 'auto' : 'smooth' }); return; }
  const o = { y: scrollY }, y = posto(i); fermaVolo(); volo = gsap.to(o, { y, duration: sub ? .01 : lim(Math.abs(y - scrollY) / H * .32, .7, 2.4), ease: 'power2.inOut', onUpdate: () => scrollTo(0, o.y) }); history.replaceState(null, '', i ? `#${id}` : location.pathname);
}
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (a) { e.preventDefault(); vaiA(a.hash.slice(1)); if (e.detail === 0) { const h = $(a.hash)?.querySelector('h1,h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } } } });
let daTasti = false; addEventListener('keydown', (e) => { daTasti = e.key === 'Tab'; if (e.key === 'Escape') chiudi(true); }); addEventListener('pointerdown', () => { daTasti = false; });
document.addEventListener('focusin', (e) => { if (!salita || !daTasti) return; const p = e.target.closest('.piano'); if (p && Math.abs(stato(s / H).cam - piani.indexOf(p)) > .15) vaiA(p.id); });
const barra = $('.materasso'), apri = $('.apri'); function chiudi(f) { if (!barra.classList.contains('aperto')) return; barra.classList.remove('aperto'); apri.setAttribute('aria-expanded', 'false'); apri.textContent = 'Menu'; if (f) apri.focus(); }
apri.addEventListener('click', () => { const a = barra.classList.toggle('aperto'); apri.setAttribute('aria-expanded', a); apri.textContent = a ? 'Chiudi' : 'Menu'; });
$('#giu').addEventListener('click', () => vaiA('terra'));
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { px = e.clientX / innerWidth * 2 - 1; py = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
addEventListener('pointerdown', (e) => { if (salita && !e.target.closest('button,a,input,select,.materasso')) sbuffo(e.clientX, e.clientY, 16, .8); }, { passive: true });

/* ------------------------------------------------ sezioni */
const scegli = (bs, b) => bs.forEach((x) => x.setAttribute('aria-pressed', x === b));
const pareti = $('.pareti'), sp = { v: 0 }; const lato = (v) => gsap ? gsap.to(sp, { v, duration: calmo ? 0 : .8, ease: 'power3.out', overwrite: true, onUpdate: () => pareti.style.setProperty('--s', sp.v) }) : 0;
$$('[data-lato]').forEach((b, k, bs) => { b.addEventListener('click', () => { const gia = b.getAttribute('aria-pressed') === 'true'; scegli(bs, gia ? null : b); lato(gia ? 0 : k ? 1 : -1); }); });
if (matchMedia('(hover: hover)').matches) { pareti.addEventListener('pointermove', (e) => { if (!$('[data-lato][aria-pressed=true]')) lato(e.clientX > innerWidth * .56 ? .8 : -.8); }); pareti.addEventListener('pointerleave', () => { if (!$('[data-lato][aria-pressed=true]')) lato(0); }); }
$$('.corsi .chi button').forEach((b, _, bs) => b.addEventListener('click', () => { scegli(bs, b); $('.corsi').dataset.chi = b.dataset.chi; $$('.corso').forEach((c) => { c.hidden = c.dataset.di !== b.dataset.chi; if (!c.hidden && gsap && !calmo) gsap.from(c.querySelectorAll('p,li'), { y: -26, opacity: 0, stagger: .05, duration: .5, ease: 'power3.out' }); }); }));
const borsa = (per) => $$('.borsa li').forEach((l) => l.classList.toggle('no', !l.dataset.per.includes(per))); borsa('corda');
$$('.noleggio .chi button').forEach((b, _, bs) => b.addEventListener('click', () => { scegli(bs, b); borsa(b.dataset.per); $('.noleggio').dataset.per = b.dataset.per; }));
const ORE = [['Lun', 10, 23], ['Mar', 10, 23], ['Mer', 10, 23], ['Gio', 10, 23], ['Ven', 10, 23], ['Sab', 10, 20], ['Dom', 10, 20]], TINTE = ['#e0263a', '#1f7fb3', '#23a052', '#ffd21f', '#ef6a2c', '#7a5fa8', '#1743c6'], oggi = (new Date().getDay() + 6) % 7;
$('#giorni').innerHTML = ORE.map(([g, a, b], i) => `<li class="${i === oggi ? 'oggi' : ''}"><span>${g}</span><i><b style="--a:${(a - 8) / 16 * 100}%;--b:${(24 - b) / 16 * 100}%;--c:${TINTE[i]}"></b></i><span>${a}–${b}${i === oggi ? ', oggi' : ''}</span></li>`).join('');
$('#modulo').addEventListener('submit', (e) => { e.preventDefault(); const f = e.target, male = [f.nome, f.email].filter((c) => { const no = !c.checkValidity(); c.setAttribute('aria-invalid', no); return no; }); $('#esito').textContent = male.length ? (male[0] === f.nome ? 'Scrivi il tuo nome.' : 'Controlla l\'indirizzo email.') : `Tutto a posto, ${f.nome.value.trim()}. È una prova: non abbiamo inviato nulla.`; if (male.length) male[0].focus(); else { const r = f.querySelector('.cart').getBoundingClientRect(); sbuffo(r.left + 60, r.top + 20, 40, 1.4); } });

avviaVia({ sbuffo, calmo, gsap, sale: (q) => { specchioQ = q; }, attiva: () => !salita || Math.abs(stato(s / H).cam - 2) < .4 });

/* ------------------------------------------------ si sale solo se ogni pannello sta nello schermo */
function modo() {
  html.classList.add('sale'); salita = true; const troppo = innerHeight < 560 || $('.cima .dentro').scrollHeight > H0() + 30;
  if (calmo || troppo) { html.classList.remove('sale'); document.body.style.height = ''; salita = false; mondo.style.transform = ''; segna(); }
}
const H0 = () => parete.clientHeight;
film = new Film(); let largo = innerWidth, alto = innerHeight;
const avvia = () => { modo(); if (salita) { misura(); const i = piani.findIndex((p) => `#${p.id}` === location.hash); if (i > 0) scrollTo(0, posto(i)); s = scrollY; } };
history.scrollRestoration = 'manual'; avvia(); if (salita) { film.carica(); requestAnimationFrame(giro); } document.fonts?.ready.then(() => salita && cordaVia());
let att; addEventListener('resize', () => { if (innerWidth === largo && Math.abs(innerHeight - alto) < 140 && matchMedia('(pointer: coarse)').matches) return; clearTimeout(att); att = setTimeout(() => { const v = salita ? s / H : 0, era = salita; largo = innerWidth; alto = innerHeight; modo(); if (salita) { misura(); scrollTo(0, v * H); s = scrollY; if (!era && !tPrec) { film.carica(); requestAnimationFrame(giro); } } }, 180); });
