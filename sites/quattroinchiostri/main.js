// QUATTROINCHIOSTRI — regia: i rulli stampano l'ara, il punto di ciano diventa manifesto, il visitatore mette a registro.
import { gsap, ScrollTrigger, smoothScroll, createPointer, isMobile, reducedMotion, clamp, lerp, span, ease } from './_shared/engine/flat/index.js';
import { Stampa, ANGOLI } from './stampa.js';
import { DIDA, CARTE, VOCI, FILE_OK, PEZZI } from './dati.js';

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], root = document.documentElement;
const el = (c, h = '', t = 'div') => { const e = document.createElement(t); if (c) e.className = c; e.innerHTML = h; return e; };
const q = new URLSearchParams(location.search), NIENTE = -1e5, POI = 1e5, INCH = ['#00a5e3', '#e6007c', '#ffec00', '#171717'], fuoriIn = (t) => 1 - (1 - t) ** 3;
let fermo = reducedMotion || q.has('fermo'), st1 = null;
if (!fermo) { try { st1 = new Stampa($('#gl'), { dpr: isMobile ? 2 : 1.5 }); } catch { fermo = true; } }
const V = (W, H) => W < 761 || W <= H; // impaginazione verticale: telefono e tablet in piedi
const vedi = (e, fn, m = '0px') => new IntersectionObserver((v) => v.forEach((x) => fn(x.isIntersecting)), { rootMargin: m }).observe(e);
const lenis = fermo ? null : smoothScroll(), P = createPointer();

/* oggetti stampati */
costruisci(); file(); preventivo(); macchina();
if (fermo) { root.classList.add('fermo'); root.classList.remove('is-boot'); fissa(); } else { palco(); registro(); carte(); prodotti(); rulli(); }

/* ——— palco: apertura e scena dal punto al manifesto ——— */
async function palco() {
  const S = st1, L = 120, dida = $('#dida'), apre = $('#apre'), vol = $$('.vol'), D = { i: -1 }, I = [0, 0, 0, 0], st = { p: 0, v: 0 }; let vis = true, firma = '', pronto = false;
  // un centro di punto del ciano vicino all'occhio
  const a = ANGOLI[0], c = Math.cos(a), s = Math.sin(a), ox = .443, oy = .648, ux = Math.round((c * ox + s * oy) * L), uy = Math.round((-s * ox + c * oy) * L), OCCHIO = [(c * ux - s * uy) / L, (s * ux + c * uy) / L];
  const cap = (W, H) => {
    if (V(W, H)) { const T = $('.apre h1'), y0 = T.offsetTop + T.offsetHeight + 4, l = Math.min(W * 1.46, (H - 190 - y0) / .7), x0 = W < 761 ? -.205 * l : (W - l) / 2 - l * .06; return { s: l, cam: [(W / 2 - x0) / l, (H / 2 - y0) / l], rx: [.257, .353, .449, .545].map((x) => x0 + x * l), R: l * .0247, est: [y0 + 8, Math.min(H - 190, y0 + l * .70)], perno: 16, linee: W < 761 ? 170 : 240 }; }
    const l = Math.min(W * .975, H * 1.74); return { s: l, cam: [(W / 2 + W * .125) / l, (H / 2 - 10) / l], rx: [.174, .281, .388, .494].map((x) => x * l - W * .125), R: Math.min(W * .0245, 56), est: [77, 99999], perno: 99999, linee: W > 1700 ? 400 : 335 };
  };
  const strada = (W, H) => { const f = Math.max(W / 2400, H / 1600) * (W < 761 ? 1.1 : 1.24), s1 = 501.8 * f, tx = clamp(1213 * f - W * (W < 761 ? .5 : .6), 0, 2400 * f - W), ty = clamp(856 * f - H * (W < 761 ? .44 : .52), 0, 1600 * f - H); return { s: s1, cam: [(W / 2 - (956.6 * f - tx)) / s1, (H / 2 - (499.5 * f - ty)) / s1] }; };
  function quadro(t) {
    const W = S.W, H = S.H, p = st.v;
    if (p < .128) {
      const A = cap(W, H), via = span(p, .008, .078), cop = span(p, .072, .128), rx = A.rx.map((x, i) => { const e = fuoriIn(I[i]), dondola = (Math.sin(t * .55 + i * .7) * .006 + P.sx * .012) * W * e; return lerp(W + A.R * 3 + i * 40, x, e) + dondola - ease(span(via, i * .1, .62 + i * .12)) * (x + A.R * 3); });
      const u = 1 + ease(via) * .1, copR = Math.max(46, W * .075);
      S.disegna({ img: 'ara', cam: A.cam, s: A.s * u, linee: A.linee, rx, R: A.R, est: cop > 0 && V(W, H) ? [-999, 99999] : A.est, perno: A.perno, copR: cop > 0 ? copR : 0, cop: lerp(W + copR * 2, -copR * 1.6, cop) });
      const f = 1 - span(via, .1, .75); apre.style.opacity = f; apre.style.visibility = f < .01 ? 'hidden' : 'visible'; apre.style.transform = `translate3d(0,${(-(1 - f) * 60).toFixed(1)}px,0)`;
      vol.forEach((e, i) => { const k = [1.5, .7, 2.3][i], n = fuoriIn(span(D.vol || 0, i * .14, .7 + i * .14)); e.style.transform = `translate3d(${(-P.sx * 12 * k).toFixed(1)}px,${(Math.sin(t * .8 + i * 2) * 5 * k - P.sy * 9 * k + (1 - n) * H * .7).toFixed(1)}px,0) rotate(${(Math.sin(t * .5 + i) * 1.2).toFixed(2)}deg)`; });
    } else {
      if (apre.style.visibility !== 'hidden') { apre.style.opacity = 0; apre.style.visibility = 'hidden'; }
      const F = strada(W, H), z = span(p, .135, .89), s0 = Math.hypot(W, H) * .5 / .36 * L, sc = Math.exp(lerp(Math.log(s0), Math.log(F.s), z < .9 ? z : z)), w = (1 / sc - 1 / s0) / (1 / F.s - 1 / s0), R = Math.max(46, W * .068);
      const passa = (a, b) => { const k = span(p, a, b); return k <= 0 ? POI : k >= 1 ? NIENTE : lerp(W + R * 1.8, -R * 1.8, k); };
      const f = [p.toFixed(5), W, H].join(); if (f === firma) return; firma = f;
      S.disegna({ img: 'manifesto', muro: 1, cam: [lerp(OCCHIO[0], F.cam[0], w), lerp(OCCHIO[1], F.cam[1], w)], s: sc, linee: L, rx: [NIENTE, passa(.295, .40), passa(.435, .54), passa(.575, .68)], R });
    }
    const i = DIDA.findIndex((d) => p > d[2] && p < d[3]);
    if (i !== D.i) { D.i = i; gsap.killTweensOf(dida); if (i < 0) gsap.to(dida, { autoAlpha: 0, y: -16, duration: .25 }); else gsap.to(dida, { autoAlpha: 0, duration: D.on ? .14 : 0, onComplete: () => { dida.firstElementChild.style.background = DIDA[i][0]; dida.lastElementChild.textContent = DIDA[i][1]; gsap.fromTo(dida, { autoAlpha: 0, y: 26 }, { autoAlpha: .999, y: 0, duration: .5, ease: 'power3.out' }); } }); D.on = i >= 0; }
  }
  ScrollTrigger.create({ trigger: '#palco', start: 'top top', end: 'bottom bottom', onUpdate: (e) => { st.p = e.progress; }, onRefresh: (e) => { st.p = e.progress; } });
  vedi($('#palco'), (v) => { vis = v; }); addEventListener('resize', () => { S.misura(); firma = ''; });
  await Promise.race([Promise.all([S.lastre('ara'), document.fonts.ready]), new Promise((r) => setTimeout(r, 9000))]);
  st.v = st.p; root.classList.remove('is-boot'); root.classList.add('is-ready'); pronto = true;
  const tl = gsap.timeline(); [0, 1, 2, 3].forEach((i) => tl.to(I, { [i]: 1, duration: 1.75, ease: 'none' }, .15 + i * .26));
  tl.from('.apre h1 small, .apre h1 span', { yPercent: 40, autoAlpha: 0, duration: .8, stagger: .09, ease: 'power3.out' }, .15).from('.apre__s', { y: 26, autoAlpha: 0, duration: .8, ease: 'power3.out' }, .5).to(D, { vol: 1, duration: 1.5, ease: 'none' }, 1);
  if (st.p > .02 || q.has('subito')) tl.progress(1);
  Promise.all([S.lastre('manifesto'), S.parete('media/muro.webp')]).then(() => { firma = ''; });
  gsap.ticker.add((t, dt) => { if (!vis || document.hidden) return; st.v += (st.p - st.v) * Math.min(1, dt / 1000 * 11); if (Math.abs(st.p - st.v) < 1e-5) st.v = st.p; quadro(t); });
  if (location.hostname === '127.0.0.1') window.__P = { st, S, I, disegna: () => quadro(0) };
}

/* ——— gesto: quattro lastre da mettere a registro ——— */
function registro() {
  const cv = $('#reg'), S = new Stampa(cv, { dpr: isMobile ? 2 : 1.5 }), box = $('#croci'), sta = $('#regS'), rip = $('#regR'), meta = $('#meta'), NOMI = ['ciano', 'magenta', 'giallo', 'nero'];
  const via = () => (V(S.W, S.H) ? [[-.32, .02], [.24, -.09], [-.17, .24], [.3, .16]] : [[-.115, .03], [.035, -.045], [-.05, .15], [.1, .035]]).map(([x, y]) => [x * S.W, y * (V(S.W, S.H) ? S.W : Math.min(S.W, S.H * 1.6))]);
  const off = [[0, 0], [0, 0], [0, 0], [0, 0]], ok = [true, true, true, true], g = { l: 300, partito: false, finito: false }; let vis = false, sporco = true, presa = -1, ini = null;
  const geo = () => { const W = S.W, H = S.H; if (V(W, innerHeight)) { const s = W * 1.3; return { s, cam: [(W / 2 + W * .16) / s, (H / 2 - 112) / s], m: [W * .56, 158] }; } const s = Math.min(W * .8, (H - 57) * 1.36); return { s, cam: [(W / 2 - W * .035) / s, (H / 2 - 62) / s], m: [W * .70, 57 + (H - 57) * .21] }; };
  const croci = NOMI.map((n, i) => { const b = el('croce', '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="15"/><path d="M32 2v60M2 32h60"/></svg>', 'button'); b.type = 'button'; b.style.setProperty('--i', INCH[i]); b.setAttribute('aria-label', `Lastra del ${n}: spostala con le frecce`); b.setAttribute('aria-describedby', 'regS'); box.append(b); return b; });
  const posa = () => { const G = geo(); meta.style.transform = `translate(${G.m[0]}px,${G.m[1]}px)`; croci.forEach((b, i) => { b.style.transform = `translate(${G.m[0] + off[i][0]}px,${G.m[1] + off[i][1]}px)`; }); S.disegna({ img: 'ara', cam: G.cam, s: G.s, linee: g.l, off: off.map(([x, y]) => [x / G.s, y / G.s]) }); };
  const conta = () => { const n = ok.filter((v) => !v).length; sta.textContent = n === 0 ? 'A registro. La foto è nitida: si può stampare.' : n === 4 ? 'Quattro lastre fuori posto' : n === 1 ? 'Ne manca una' : `${n === 3 ? 'Tre' : 'Due'} lastre fuori posto`; if (n === 0 && g.partito && !g.finito) { g.finito = true; rip.hidden = false; const G = geo(); gsap.fromTo(g, { l: 90 }, { l: 420, duration: 1.1, ease: 'power2.out', onUpdate: () => { sporco = true; } }); gsap.fromTo(meta, { scale: 1 }, { scale: 1.7, duration: .22, yoyo: true, repeat: 1 }); $('#registro').classList.add('fatto'); } };
  const aggancia = (i, soglia) => { if (Math.hypot(...off[i]) < soglia) { ok[i] = true; croci[i].classList.add('ok'); gsap.to(off[i], { 0: 0, 1: 0, duration: .18, onUpdate: () => { sporco = true; } }); navigator.vibrate?.(12); conta(); return true; } return false; };
  const sposta = () => { g.partito = true; g.finito = false; rip.hidden = true; $('#registro').classList.remove('fatto'); g.l = 220; via().forEach((v, i) => { ok[i] = false; croci[i].classList.remove('ok'); gsap.to(off[i], { 0: v[0], 1: v[1], duration: 1.3, delay: i * .08, ease: 'expo.out', overwrite: true, onUpdate: () => { sporco = true; } }); }); conta(); };
  const giu = (i, e, t) => { if (ok[i]) return; presa = i; gsap.killTweensOf(off[i]); ini = [e.clientX - off[i][0], e.clientY - off[i][1]]; t.setPointerCapture(e.pointerId); cv.classList.add('presa'); };
  const muovi = (e) => { if (presa < 0) return; off[presa][0] = e.clientX - ini[0]; off[presa][1] = e.clientY - ini[1]; sporco = true; };
  const su = () => { if (presa < 0) return; const i = presa; presa = -1; cv.classList.remove('presa'); aggancia(i, isMobile ? 16 : 13); };
  croci.forEach((b, i) => { b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.focus({ preventScroll: true }); giu(i, e, b); }); b.addEventListener('pointermove', muovi); b.addEventListener('pointerup', su); b.addEventListener('pointercancel', su);
    b.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d || ok[i]) return; e.preventDefault(); gsap.killTweensOf(off[i]); const k = e.shiftKey ? 2 : 10; off[i][0] += d[0] * k; off[i][1] += d[1] * k; sporco = true; if (aggancia(i, 11)) croci.find((_, j) => !ok[j])?.focus({ preventScroll: true }); }); });
  cv.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') return; const r = cv.getBoundingClientRect(), G = geo(); let b = -1, m = 1e9; off.forEach(([x, y], i) => { if (ok[i]) return; const d = Math.hypot(e.clientX - r.left - G.m[0] - x, e.clientY - r.top - G.m[1] - y); if (d < m) { m = d; b = i; } }); if (b >= 0) giu(b, e, cv); });
  cv.addEventListener('pointermove', muovi); cv.addEventListener('pointerup', su); cv.addEventListener('pointercancel', su); rip.addEventListener('click', sposta);
  vedi(cv, (v) => { vis = v; sporco = true; }); addEventListener('resize', () => { S.misura(); if (g.partito) via().forEach((v, i) => { if (!ok[i]) { off[i][0] = v[0]; off[i][1] = v[1]; } }); sporco = true; });
  S.lastre('ara').then(() => { sporco = true; ScrollTrigger.create({ trigger: '#registro', start: 'top 45%', once: true, onEnter: sposta }); });
  gsap.ticker.add(() => { if (vis && sporco) { sporco = false; posa(); } }); if (location.hostname === '127.0.0.1') window.__R = { off, ok, geo };
}

/* ——— carte: lente contafili ——— */
function carte() {
  const cv = $('#car'), fogli = $('#fogli'), testo = $('#carD'); let S = null, vis = false, mio = false, sporco = true, i = 0; const o = { c0: .95, c1: .95, c2: .94, grana: .006, gu: 0, x: 0, y: 0 };
  const geo = () => { const W = S.W, H = S.H; if (V(W, innerHeight)) { const s = W * 1.75; return { s, cam: [(W / 2 + W * .52) / s, (H / 2 + W * .06) / s], r: 74, a: [W * .36, H * .5], linee: 130 }; } const s = Math.max(W * 1.08, H * 1.4); return { s, cam: [(W / 2 + W * .09) / s, (H / 2 - H * .02) / s], r: Math.min(170, W * .096), a: [W * .30, H * .70], linee: 250 }; };
  const scegli = (k, fuoco) => { i = (k + 4) % 4; [...fogli.children].forEach((b, j) => { b.setAttribute('aria-checked', j === i); b.tabIndex = j === i ? 0 : -1; if (j === i && fuoco) b.focus({ preventScroll: true }); }); const c = CARTE[i]; testo.textContent = c.d; gsap.to(o, { c0: c.carta[0], c1: c.carta[1], c2: c.carta[2], grana: c.grana, gu: c.guadagno, duration: .7, ease: 'power2.inOut', onUpdate: () => { sporco = true; } }); };
  CARTE.forEach((c, k) => { const b = el('', c.nome, 'button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.style.setProperty('--f', c.f); b.addEventListener('click', () => scegli(k)); b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); scegli(i + d, true); } }); fogli.append(b); }); scegli(0);
  const punta = (e) => { const r = cv.getBoundingClientRect(); mio = true; o.tx = e.clientX - r.left; o.ty = e.clientY - r.top; sporco = true; }; cv.addEventListener('pointermove', punta); cv.addEventListener('pointerdown', punta); cv.addEventListener('pointerleave', () => { mio = false; });
  vedi(cv, async (v) => { vis = v; if (v && !S) { S = new Stampa(cv, { dpr: isMobile ? 2 : 1.5 }); const G = geo(); o.x = G.a[0]; o.y = G.a[1]; await S.lastre('testa'); o.ok = true; } sporco = true; }, '60% 0px'); addEventListener('resize', () => { if (S) { S.misura(); sporco = true; } });
  gsap.ticker.add((t, dt) => { if (!vis || !o.ok) return; const G = geo(); if (!mio) { o.tx = G.a[0] + Math.sin(t * .45) * S.W * .07; o.ty = G.a[1] + Math.cos(t * .6) * S.H * .06; } const k = Math.min(1, dt / 1000 * (mio ? 14 : 2.2)); o.x += (o.tx - o.x) * k; o.y += (o.ty - o.y) * k;
    S.disegna({ img: 'testa', cam: G.cam, s: G.s, linee: G.linee, carta: [o.c0, o.c1, o.c2], grana: o.grana, guadagno: o.gu, lente: [o.x, o.y, G.r, 6] }); });
}

/* ——— prodotti ——— */
function costruisci() {
  const V = $('.ventaglio'); [ // dal fondo alla cima
    ['#171717', '<b style="left:8%;top:12%;color:#fff">Officina<br>Bassi</b><small style="left:8%;bottom:11%;color:#fff">Biciclette, riparazioni e noleggio</small>', '#ffec00'],
    ['#e6007c', '<b style="left:8%;bottom:12%">Pasticceria<br>Marzapane</b>', '#00a5e3'],
    ['#fff', '<img src="media/camaleonte.webp" alt="" style="width:100%;top:-46%">', '#171717'],
    ['#00a5e3', '<b style="left:8%;top:12%">Studio Arrighi</b><small style="left:8%;bottom:11%">Architettura e interni<br>Elena Arrighi</small>', '#e6007c'],
    ['#fff', '<img src="media/ara.webp" alt="" style="width:76%;right:-13%;top:-20%"><b style="left:8%;bottom:32%;font-size:calc(1.8 * var(--u))">Marta Olivieri</b><small style="left:8%;bottom:10%">Veterinaria<br>Animali esotici e uccelli</small>', '#e6007c'],
  ].forEach(([f, h, b]) => { const e = el('big', `<div class="fc" style="background:${f}">${h}</div><i class="sp" style="--b:${b}"></i>`); V.append(e); });
  const B = $('.libro'), L = el('lib', '<div class="fondo"><b style="left:9%;bottom:9%;font-size:calc(2.6 * var(--u))">Indice<br>delle specie</b><p style="right:9%;top:8%;width:46%">Camaleonte pantera, ara rossa, geco diurno, rana freccia, serpente re.</p></div>'); B.append(L);
  [['<b style="left:9%;top:6%;font-size:calc(5.4 * var(--u))">Specie<br>rare</b><img src="media/testa.webp" alt="" style="height:62%;left:-34%;bottom:0">', '<b style="left:9%;top:7%;font-size:calc(3 * var(--u))">Ara rossa</b><p style="left:9%;top:18%;width:84%">Rosso sul corpo, blu e verde sulle ali. È la stessa foto che apre questo sito, stampata in quattro colori.</p><img src="media/ara.webp" alt="" style="width:128%;left:-10%;bottom:1%">'],
    ['<img src="media/camaleonte.webp" alt="" style="height:100%;left:-24%">', '<img src="media/testa.webp" alt="" style="height:100%;left:-70%">'],
    ['<b style="left:9%;top:7%;font-size:calc(3 * var(--u))">Camaleonte<br>pantera</b><p style="left:9%;top:26%;width:66%">Vive in Madagascar. Cambia colore allargando e stringendo i cristalli che ha sotto la pelle.</p><img src="media/camaleonte.webp" alt="" style="width:82%;left:9%;bottom:7%;height:46%;object-fit:cover">', '<img src="media/camaleonte.webp" alt="" style="height:150%;left:-95%;top:-22%">'],
  ].forEach(([a, b], i) => L.append(el('pag', `<div class="fc fr" style="${i ? '' : 'background:#ffec00'}">${a}</div><div class="fc re">${b}</div>`)));
  const M = $('.muraglia'); [['#ffec00', '<img src="media/ara.webp" alt="" style="height:auto;width:150%;max-width:none;position:absolute;left:-34%;bottom:-2%;mix-blend-mode:multiply"><b style="position:absolute;left:7%;top:5%;color:#171717;font-weight:600;letter-spacing:-.045em;line-height:.9;font-size:1.5em">Domenica<br>al parco<br>degli uccelli</b>'], ['#fff', '<img src="media/manifesto.webp" alt="">'], ['#e6007c', '<img src="media/ara.webp" alt="" style="height:auto;width:215%;max-width:none;position:absolute;left:-92%;bottom:-14%;mix-blend-mode:multiply"><b style="position:absolute;left:8%;top:6%;color:#171717;font-weight:600;letter-spacing:-.045em;line-height:.9;font-size:1.5em">Lezioni<br>di canto</b>']].forEach(([f, h]) => { const e = el('man', h); e.style.background = f; M.append(e); });
  const F = (bg, h = '') => `<div class="fc" style="background:${bg}">${h}</div><div class="int"></div>`;
  $('.scatola').append(el('sca', `<div class="ff" style="left:calc(var(--w) / -2);top:calc(var(--h) / -2);width:var(--w);height:var(--h)">${F('#ffec00', '<img src="media/testa.webp" alt="" style="height:58%;left:-13%;top:0"><b style="left:8%;bottom:14%;font-size:calc(4.1 * var(--u))">Dodici<br>pastelli</b><b style="left:8.5%;bottom:6%;font-size:calc(1.05 * var(--u));letter-spacing:0">da disegno, morbidi</b>')}
    <div class="lt" style="left:calc(var(--d) * -1);top:0;width:var(--d);height:100%;transform-origin:100% 50%">${F('#171717')}</div>
    <div class="rt" style="left:100%;top:0;width:var(--d);height:100%;transform-origin:0 50%">${F('#00a5e3', '<b style="left:50%;top:50%;transform:translate(-50%,-50%) rotate(-90deg);white-space:nowrap;font-size:calc(3 * var(--u))">Dodici pastelli</b>')}
      <div class="bk" style="left:100%;top:0;width:var(--w);height:100%;transform-origin:0 50%">${F('#ffec00', '<img src="media/ara.webp" alt="" style="width:120%;left:-10%;top:26%;mix-blend-mode:multiply">')}</div></div>
    <div class="tp" style="left:0;top:calc(var(--d) * -1);width:100%;height:var(--d);transform-origin:50% 100%">${F('#fff', '<b style="left:8%;bottom:16%;font-size:calc(2.2 * var(--u))">Pastelli</b>')}</div>
    <div class="bt" style="left:0;top:100%;width:100%;height:var(--d);transform-origin:50% 0">${F('#fff')}</div></div>`));
}
function posaProdotti(k, t) { // k = capitolo, t = 0..1
  const W = innerWidth, H = innerHeight, mob = V(W, H);
  if (k === 0) $$('.big').forEach((e, i) => { const f = fuoriIn(span(t, .0 + i * .03, .62 + i * .03)), u = mob ? Math.min(W * .0205, H * .0112) : Math.min(W * .01, H * .0172), [x, y, r] = (mob ? [[-7, 10.5, -11], [8, 10, 7], [-7.5, -9.5, 6], [8, -9, -6], [0, .5, -3]] : [[-15, 11.5, -11], [14.5, 12.5, 7], [-14.5, -9.5, 6], [14, -10, -7], [0, .8, -3]])[i]; e.style.transform = `translate3d(${f * x * u}px,${lerp(-i * 2, y * u, f)}px,${i * lerp(8, 3, f)}px) rotateX(${lerp(52, 8, f)}deg) rotateZ(${lerp(-24, r + (t - .5) * 5 * (i % 2 ? 1 : -1), f)}deg)`; });
  if (k === 1) { const L = $('.lib'), ap = ease(span(t, .02, .4)); L.style.transform = `translate3d(${lerp(-50, 0, ap)}%,0,0) rotateX(${lerp(28, 16, ap)}deg) rotateZ(${lerp(-10, -3, t)}deg)`; $$('.pag').forEach((e, i) => { const v = ease(span(t, .05 + i * .27, .37 + i * .27)); e.style.transform = `translateZ(${lerp(6 - i * 2, 1 + i * 2, v)}px) rotateY(${-174 * v}deg)`; }); }
  if (k === 2) { const u = mob ? Math.min(W * 1.0 / 128, H * .44 / 100) : Math.min(W * .60 / 140, H * .74 / 100), X = mob ? [4, 36, 92] : [W * .985 / u - 148, W * .985 / u - 98 - 8, W * .985 / u - 33], mis = [[50, 70], [70, 100], [33, 48]]; if (mob) { X[0] = (W / u - 128) / 2; X[1] = X[0] + 33; X[2] = X[0] + 95; } $$('.man').forEach((e, i) => { const v = fuoriIn(span(t, .0 + i * .1, .5 + i * .1)); e.style.width = `${mis[i][0] * u}px`; e.style.height = `${mis[i][1] * u}px`; e.style.left = `${X[i] * u}px`; e.style.fontSize = `${mis[i][0] * u * .085}px`; e.style.zIndex = [1, 2, 3][i]; e.style.clipPath = `inset(0 0 ${((1 - v) * 100).toFixed(1)}% 0)`; e.style.transform = `translate3d(0,${((1 - v) * -40 + (t - .5) * -20 * i).toFixed(1)}px,0)`; }); }
  if (k === 3) { const S = $('.sca'), gira = ease(span(t, .02, .72)), f = (a, b) => ease(span(t, a, b)) * 90, sc = lerp(mob ? .82 : .86, 1, gira); S.style.transform = `translate3d(${lerp(mob ? -24 : -9, 0, gira)}%,0,0) scale(${sc}) rotateX(${lerp(8, -16, gira)}deg) rotateY(${lerp(4, -36, gira) - span(t, .72, 1) * 8}deg) rotateZ(${lerp(-7, 0, gira)}deg)`; const s = f(.08, .5), r = f(.14, .56), a = f(.44, .74); $('.lt').style.transform = `rotateY(${-s}deg)`; $('.rt').style.transform = `rotateY(${s}deg)`; $('.bk').style.transform = `rotateY(${r}deg)`; $('.tp').style.transform = `rotateX(${a}deg)`; $('.bt').style.transform = `rotateX(${-a}deg)`; $('.rt > .fc').style.setProperty('--om', s / 90 * .22); $('.ff > .fc').style.setProperty('--om', s / 90 * .02); }
}
function prodotti() {
  const cap = $$('.cap'), R = $('#rulloV'), TR = .085, st = { p: 0, v: 0, k: -1 }; let vis = false;
  const quadro = () => { const g = clamp(st.v) * 4, W = innerWidth, r = R.offsetWidth / 2 + 24; let rx = NIENTE;
    cap.forEach((c, i) => { const v = i ? span(g, i - TR, i + TR * 1.6) : 1, x = lerp(W + r, -r, v); c.style.visibility = v <= 0 || (i < 3 && span(g, i + 1 - TR, i + 1 + TR * 1.6) >= 1) ? 'hidden' : 'visible'; if (i) c.style.clipPath = v >= 1 ? 'none' : `inset(0 0 0 ${Math.max(0, x).toFixed(1)}px)`; if (v > 0 && v < 1) { rx = x; R.style.setProperty('--t', [null, 'var(--c)', 'var(--k)', '#f0288f'][i]); } if (c.style.visibility === 'visible') posaProdotti(i, clamp((g - i + (i ? 0 : .0) - (i ? .06 : 0)) / (i === 3 ? .9 : .88))); });
    R.style.transform = `translate3d(${rx}px,0,0)`; };
  ScrollTrigger.create({ trigger: '#stampiamo', start: 'top top', end: 'bottom bottom', onUpdate: (e) => { st.p = e.progress; }, onRefresh: (e) => { st.p = e.progress; st.f = true; } }); vedi($('#stampiamo'), (v) => { vis = v; st.f = true; });
  gsap.ticker.add((t, dt) => { if (!vis) return; const d = st.p - st.v; if (Math.abs(d) < 2e-5 && !st.f) return; st.f = false; st.v = Math.abs(d) < 2e-5 ? st.p : st.v + d * Math.min(1, dt / 1000 * 11); quadro(); });
}
function rulli() { $$('.rullo').forEach((r) => ScrollTrigger.create({ trigger: r, start: 'top bottom', end: 'bottom top', onUpdate: (e) => r.style.setProperty('--giro', `${(-e.progress * innerHeight).toFixed(0)}px`) })); }
function macchina() { const v = $('#vid'); if (fermo) { v.removeAttribute('loop'); return; } let c = false; vedi(v, (on) => { if (on && !c) { c = true; v.src = isMobile ? 'media/macchina-p.mp4' : 'media/macchina.mp4'; } if (on) v.play().catch(() => {}); else if (c) v.pause(); }, '40% 0px'); }

/* ——— file ——— */
function file() {
  const T = $('#tavola'), E = $('#filE'), V = $('#voci'), cv = el('', '', 'canvas'); cv.id = 'sgrana'; $('.ab').insertBefore(cv, $('.grana')); E.textContent = FILE_OK;
  const im = $('.ab img'), sg = () => { cv.width = 46; cv.height = 33; const L = 46 * 1.18, h = L * im.naturalHeight / im.naturalWidth, x = cv.getContext('2d'); x.fillStyle = '#9adbf4'; x.fillRect(0, 0, 46, 33); x.globalCompositeOperation = 'multiply'; x.drawImage(im, -4.6, -1.3, L, h); }; if (im.complete && im.naturalWidth) sg(); else im.addEventListener('load', sg);
  VOCI.forEach(([n, d, k]) => { const b = el('', `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M5 15l6 6L23 7"/></svg><span>${n}</span>`, 'button'); b.type = 'button'; b.setAttribute('aria-pressed', 'false'); V.append(b);
    b.addEventListener('click', () => { const on = b.getAttribute('aria-pressed') !== 'true'; [...V.children].forEach((x) => { const s = on && x === b; x.setAttribute('aria-pressed', s); x.querySelector('path').setAttribute('d', s ? 'M6 6l16 16M22 6L6 22' : 'M5 15l6 6L23 7'); }); T.dataset.v = on ? k : 0; E.textContent = on ? d : FILE_OK; }); });
}

/* ——— preventivo: la resa del foglio macchina è un calcolo vero ——— */
function preventivo() {
  const F = $('#modulo'), svg = $('#fogliom'), conto = $('#conto'), cop = $('#copie'), nf = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 1 }), QT = [50, 100, 250, 500, 750, 1000, 1500, 2000, 2500, 3000, 5000, 7500, 10000, 15000, 20000]; cop.max = QT.length - 1; cop.value = 3; let p = PEZZI[0], g = 350;
  const radio = (box, n, v, cb) => { box.innerHTML = ''; v.forEach(([val, t], i) => { const l = el('', `<input type="radio" name="${n}" value="${val}" ${i ? '' : 'checked'}><span>${t}</span>`, 'label'); l.firstChild.addEventListener('change', () => cb(val)); box.append(l); }); };
  const arte = (k, x, y, w, h, gira) => { const id = `t${x | 0}_${y | 0}`, sfondo = ['#fff', '#00a5e3', '#fff', '#fff', '#ffec00'][k], im = ['ara', 'testa', 'camaleonte', 'manifesto', 'testa'][k], L = gira ? h : w, A = gira ? w : h; const tr = gira ? `translate(${x + w} ${y}) rotate(90)` : `translate(${x} ${y})`; return `<g transform="${tr}"><clipPath id="${id}"><rect width="${L}" height="${A}"/></clipPath><g clip-path="url(#${id})"><rect width="${L}" height="${A}" fill="${sfondo}"/>${k === 0 ? `<rect width="${L * .1}" height="${A}" fill="#e6007c"/>` : ''}<image href="media/${im}.webp" ${k === 0 ? `x="${L * .12}" y="${-A * .16}" width="${L * 1.12}"` : k === 1 ? `x="${-L * .7}" y="${A * .3}" height="${A * .7}"` : k === 4 ? `x="${-L * .15}" y="0" height="${A * .6}"` : `width="${L}" height="${A}" preserveAspectRatio="xMidYMid slice"`} ${k === 1 || k === 4 ? 'style="mix-blend-mode:multiply"' : ''}/></g></g>`; };
  function calcola(anim) {
    const n = QT[+cop.value], ab = p.ab ?? 3, MW = 1000, MH = 700, m = p.ab === 0 ? 0 : 12, a = p.w + 2 * ab, b = p.h + 2 * ab, res = (x, y) => [Math.floor((MW - 2 * m) / x), Math.floor((MH - 2 * m) / y)], r1 = res(a, b), r2 = res(b, a), gira = r2[0] * r2[1] > r1[0] * r1[1], [cx, cy] = gira ? r2 : r1, resa = cx * cy, pw = gira ? b : a, ph = gira ? a : b, x0 = 30 + (MW - cx * pw) / 2, y0 = 30 + (MH - cy * ph) / 2; $('#copieO').textContent = nf.format(n);
    let s = '<rect x="30" y="30" width="1000" height="700" fill="#fff"/>'; for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) { const x = x0 + i * pw + ab, y = y0 + j * ph + ab; s += arte(p.img, x, y, pw - 2 * ab, ph - 2 * ab, gira) + `<path d="M${x} ${y - ab}v-0M${x} ${y}h${pw - 2 * ab}v${ph - 2 * ab}h${-(pw - 2 * ab)}z" fill="none" stroke="#171717" stroke-width="${Math.max(.8, pw / 260)}" stroke-dasharray="${pw / 30}"/>`; }
    ['#00a5e3', '#e6007c', '#ffec00', '#171717'].forEach((c, i) => { s += `<rect x="${30 + 420 + i * 40}" y="735" width="36" height="14" fill="${c}"/>`; }); svg.innerHTML = s;
    if (anim && !fermo) gsap.fromTo(svg.querySelectorAll(':scope > g'), { opacity: 0 }, { opacity: 1, duration: .25, stagger: { amount: .5 } });
    const fogli = Math.ceil(n * p.pezzi / resa), kg = p.w * p.h / 1e6 * g / 1000 * n * p.pezzi, pila = g * 1.15 / 1e4 * n * p.pezzi * (p.id === 'cat' ? 2 : 1); // cm
    conto.innerHTML = `${resa === 1 ? 'Uno per foglio' : `${resa} per foglio`} 70 × 100. Per ${nf.format(n)} ${p.plur} ${fogli === 1 ? 'basta un foglio' : `servono circa ${nf.format(fogli)} fogli`}.<small>${kg < 1 ? `Pesano circa ${Math.round(kg * 1000)} grammi` : `Pesano circa ${nf.format(kg)} kg`}${p.id === 'sca' ? '' : ` e, impilati, sono alti ${pila >= 200 ? `${nf.format(pila / 100)} metri` : `${nf.format(Math.max(.1, pila))} cm`}`}. Calcolo dimostrativo, senza gli scarti di avviamento. Il prezzo lo aggiunge la tipografia.</small>`;
  }
  const car = () => radio($('#grammi'), 'grammi', p.g.map((v) => [v, `${v} g`]), (v) => { g = +v; calcola(); });
  radio($('#cosa'), 'cosa', PEZZI.map((x) => [x.id, x.nome]), (v) => { p = PEZZI.find((x) => x.id === v); g = p.g[0]; car(); calcola(true); }); car(); cop.addEventListener('input', () => calcola()); calcola();
  F.addEventListener('submit', (e) => { e.preventDefault(); const k = [...F.querySelectorAll('[required]')].find((x) => !x.checkValidity()), E = $('#esito'); if (k) { E.textContent = k.name === 'email' ? 'Scrivi un’email valida, per esempio nome@azienda.it.' : 'Scrivi il tuo nome.'; k.focus(); return; } E.textContent = 'Modulo dimostrativo: la richiesta è completa, ma non abbiamo inviato nulla.'; });
}
function fissa() { const d = $('#dida'); d.firstElementChild.style.background = INCH[1]; d.lastElementChild.textContent = 'Ciano, magenta, giallo e nero passano uno dopo l’altro: insieme fanno tutti gli altri colori.'; const u = el('', '<img class="fermo-img" src="media/fermo-strada.webp" alt="Il manifesto finito, affisso in strada" loading="lazy" width="1440" height="810">'); $('.scena').append(u.firstChild); $('#regT').textContent = 'Quattro lastre a registro'; $('.registro__t p').textContent = 'Ogni colore ha la sua lastra. Quando combaciano al decimo di millimetro, la foto è nitida.'; $('#regS').hidden = true; [0, 1, 2, 3].forEach((k) => posaProdotti(k, k === 1 ? .345 : 1)); const F = $('#fogli'); CARTE.forEach((c) => { const b = el('', c.nome); b.style.cssText = `flex:1;min-height:90px;padding:12px;background:${c.f}`; F.append(b); }); $('#carD').textContent = 'Patinata, uso mano, riciclata o avana: ognuna cambia la resa dell’inchiostro.'; $('.carte__t > p').textContent = 'Lo stesso inchiostro si allarga in modo diverso su ogni carta.'; addEventListener('resize', () => [2].forEach((k) => posaProdotti(k, 1))); }
