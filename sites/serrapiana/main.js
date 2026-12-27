// PASTIFICIO SERRAPIANA, regia.
//  1. apertura: video della trafila in scrub, formati che fluttuano su tre piani; alla fine il film si chiude in un foro
//  2. trafila:  il visitatore trafila e taglia la pasta (trafila.js)
//  3. formati, processo a scena fissa, lente sul bronzo, ricette con dosi, forniture, contatto dimostrativo
import { gsap, ScrollTrigger, smoothScroll, webglAvailable, noWebGLFallback, reducedMotion } from './_shared/engine/core.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, root = document.documentElement;
const par = new URLSearchParams(location.search), gl = !par.has('nowebgl') && webglAvailable(), stretto = matchMedia('(max-width: 760px), (max-aspect-ratio: 9/10)').matches;
if (!gl) noWebGLFallback(); if (reducedMotion) root.classList.add('ferma');

/* ───────── suono del taglio: pasta secca che cade, solo se l'audio è acceso ───────── */
let actx, cade; const datiSuono = fetch('media/sfx-pasta.mp3').then((r) => r.arrayBuffer()).catch(() => null);
async function suonoCaduta(forza = 1) {
  if (!window.w3dAudio?.on || document.hidden) return; actx ||= new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume();
  if (!cade) { const b = await datiSuono; if (!b) return; cade = await actx.decodeAudioData(b.slice(0)).catch(() => null); if (!cade) return; }
  const s = actx.createBufferSource(), g = actx.createGain(), t = actx.currentTime, d = 0.7 + forza * 0.5; s.buffer = cade; s.playbackRate.value = 0.9 + Math.random() * 0.2;
  g.gain.setValueAtTime(0.5 * forza, t); g.gain.setTargetAtTime(0.0001, t + d * 0.6, d * 0.18); s.connect(g).connect(actx.destination); s.start(t, 0.4 + Math.random() * 2.4, d + 0.6);
}

/* ───────── testata e spostamenti ───────── */
const lenis = smoothScroll(), menu = $('#menu'), apri = $('#apriMenu'), testa = $('#testa');
const aperto = (v) => { menu.classList.toggle('is-aperto', v); apri.setAttribute('aria-expanded', String(v)); lenis && (v ? lenis.stop() : lenis.start()); };
apri.addEventListener('click', () => aperto(!menu.classList.contains('is-aperto'))); addEventListener('keydown', (e) => { if (e.key === 'Escape') aperto(false); });
document.addEventListener('click', (e) => {
  const a = e.target.closest?.('a[href^="#"]'), t = a && $(a.getAttribute('href')); if (!t) return; e.preventDefault(); e.stopPropagation(); aperto(false);
  const y = t.id === 'inizio' ? 0 : t.id === 'trafila' && !reducedMotion ? innerHeight * 1.34 : t.getBoundingClientRect().top + scrollY; lenis ? lenis.scrollTo(y, { duration: 1.6, lock: true }) : scrollTo(0, y); t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true });
}, true);
let yPrima = 0; addEventListener('scroll', () => { const y = scrollY, h = innerHeight; if (Math.abs(y - yPrima) > 6) { testa.classList.toggle('is-via', y > yPrima && y > h * 1.2 && !menu.classList.contains('is-aperto')); yPrima = y; } testa.classList.toggle('is-piena', y > h * 1.45); root.classList.toggle('oltre', y > h * 0.5); }, { passive: true });

/* ───────── caricamento ───────── */
const video = $('#video'), filo = $('#caricaFilo'); let fatti = 0; const attese = [];
const conta = (p) => { attese.push(p); Promise.resolve(p).finally(() => { fatti++; filo.style.transform = `scaleX(${fatti / attese.length})`; }); return p; };
const suff = stretto ? '-mobile' : ''; video.poster = `media/hero${suff}-poster.jpg`;
conta(document.fonts.ready); conta(document.fonts.load('400 40px "Ysabeau Office"').catch(() => {}));
$$('.vola').forEach((i) => conta(i.decode().catch(() => {})));
if (!reducedMotion) conta(fetch(`media/hero${suff}.mp4`).then((r) => { if (!r.ok) throw 0; return r.blob(); }).then((b) => new Promise((ok) => { video.src = URL.createObjectURL(b); video.addEventListener('loadeddata', ok, { once: true }); video.addEventListener('error', ok, { once: true }); setTimeout(ok, 4000); })).catch(() => {}));

/* ───────── 1. apertura ───────── */
const hero = { p: 0 }, volo = $$('.vola').map((el, i) => ({ el, z: +el.dataset.z, f: i * 1.7, a: 4 + (i % 3) * 3 })), pt = { x: 0, y: 0, sx: 0, sy: 0 };
addEventListener('pointermove', (e) => { pt.x = e.clientX / innerWidth - 0.5; pt.y = e.clientY / innerHeight - 0.5; }, { passive: true });
function apertura() {
  const film = $('#film'), testo = $('#heroTesto'); let t0 = 0, tv = 0;
  if (reducedMotion) return;
  gsap.from(volo.map((v) => v.el), { opacity: 0, duration: 1.1, stagger: 0.07, ease: 'power2.out' });
  const st = ScrollTrigger.create({ trigger: '#inizio', start: 'top top', end: 'bottom top', onUpdate: (s) => { hero.p = s.progress; } });
  const grani = semola();
  gsap.ticker.add((t, dms) => {
    const h = innerHeight, y = scrollY; if (y > h * 2.35) { film.style.visibility = 'hidden'; return; } film.style.visibility = '';
    const dt = Math.min(dms / 1000, 0.05), q = clamp(y / (h * 0.95)), chiude = clamp((y - h * 0.78) / (h * 0.55)); pt.sx += (pt.x - pt.sx) * 0.05; pt.sy += (pt.y - pt.sy) * 0.05; t0 += dt;
    if (video.readyState >= 2 && !video.seeking) { const d = video.duration - 0.06, lento = (0.5 - 0.5 * Math.cos(t0 * 0.42)) * 0.95, vuoi = lerp(lento, d, q); tv += (vuoi - tv) * 0.25; if (Math.abs(video.currentTime - tv) > 1 / 40) video.currentTime = tv; }
    // il film si stringe in un foro rotondo, là dove sta il disco di bronzo
    if (chiude > 0) { const cx = stretto ? 50 : 68.5, cy = stretto ? 47 : 30, R = Math.hypot(innerWidth, h), e = 1 - Math.pow(1 - chiude, 2.2); film.style.clipPath = `circle(${(R * (1 - e)).toFixed(1)}px at ${cx}% ${cy}%)`; film.style.opacity = '0.996'; } else { film.style.clipPath = ''; film.style.opacity = ''; } // sotto 1: altrimenti il browser considera opaco il rettangolo del video e non dipinge la scena dietro
    if (stretto) $('.hero__fisso').style.setProperty('--velo', clamp(1 - q * 2.4)); testo.style.transform = `translate3d(0,${(-q * h * 0.5).toFixed(1)}px,0)`; testo.style.opacity = clamp(1 - q * 2.7); testo.style.visibility = q > 0.38 ? 'hidden' : '';
    for (const v of volo) { const k = v.z; v.el.style.transform = `translate3d(${(-pt.sx * k * 26 + Math.sin(t0 * 0.5 + v.f) * k * 4).toFixed(1)}px,${(-pt.sy * k * 18 + Math.sin(t0 * 0.7 + v.f) * k * 7 - y * (0.28 + k * 0.34)).toFixed(1)}px,0) rotate(${(Math.sin(t0 * 0.36 + v.f) * v.a + y * 0.02 * (k - 1.5)).toFixed(2)}deg)`; }
    grani(dt, q);
  });
}
function semola() {                                             // granelli di semola in controluce, tre distanze
  const c = $('#semola'), x = c.getContext('2d'), n = stretto ? 46 : 120, g = Array.from({ length: n }, () => ({ x: Math.random(), y: Math.random(), z: Math.random() ** 2, f: Math.random() * 6 })); let w, h, t = 0;
  const mis = () => { w = c.width = c.clientWidth; h = c.height = c.clientHeight; }; mis(); addEventListener('resize', mis);
  return (dt, q) => { if (q >= 1) { if (c.style.display !== 'none') c.style.display = 'none'; return; } c.style.display = ''; t += dt; x.clearRect(0, 0, w, h); for (const p of g) { p.y -= dt * (0.008 + p.z * 0.035); p.x += Math.sin(t * 0.6 + p.f) * dt * 0.012; if (p.y < -0.02) { p.y = 1.02; p.x = Math.random(); } const r = 0.8 + p.z * 3.2; x.globalAlpha = (0.35 + 0.4 * Math.sin(t * 1.2 + p.f) ** 2) * (1 - q); x.fillStyle = p.z > 0.4 ? '#ffe7a6' : '#fff6db'; x.beginPath(); x.arc(p.x * w, (p.y * h - q * h * p.z * 0.6), r, 0, 7); x.fill(); } };
}

/* ───────── 2. trafila la tua pasta ───────── */
const INFO = {
  rigatone: { disco: 'Rigatoni', nomi: [[2.6, 'Mezze maniche', '11-13', 'Carbonara o zucca e salsiccia: corte, si prendono con il cucchiaio.'], [6, 'Rigatoni', '12-14', 'Ragù di carne o amatriciana: entra nel buco e resta sulle righe.'], [99, 'Rigatoni lunghi', '13-15', 'Al forno, in piedi nella teglia, con ragù e besciamella.']] },
  spaghetto: { disco: 'Spaghetti', nomi: [[9, 'Spaghetti spezzati', '7-9', 'In brodo o nella minestra di verdure.'], [99, 'Spaghetti', '9-11', 'Pomodoro fresco, aglio e olio oppure vongole.']] },
  fusillo: { disco: 'Fusilli', nomi: [[2.4, 'Fusilli corti', '8-10', 'Insalata di pasta o minestra di legumi.'], [5.2, 'Fusilli', '10-12', 'Pesto: resta fermo tra un giro e l’altro.'], [99, 'Fusilli lunghi', '11-13', 'Verdure saltate e ricotta, da arrotolare.']] },
  pacchero: { disco: 'Paccheri', nomi: [[2.6, 'Calamarata', '12-15', 'Calamari e pomodorini, tagliati della stessa misura.'], [6, 'Paccheri', '13-16', 'Sugo di pesce o ragù a pezzi grandi.'], [99, 'Paccheri lunghi', '14-16', 'Da riempire di ricotta e passare in forno.']] },
  linguina: { disco: 'Linguine', nomi: [[9, 'Linguine spezzate', '7-9', 'In zuppa, con legumi o pesce.'], [99, 'Linguine', '9-11', 'Pesto, scampi oppure limone e burro.']] },
  conchiglia: { disco: 'Conchiglie', nomi: [[2.2, 'Conchigliette', '8-10', 'Minestrone: ogni cucchiaio porta il suo brodo.'], [4.4, 'Conchiglie', '11-13', 'Piselli e pancetta: il condimento resta dentro.'], [99, 'Conchiglioni', '14-16', 'Da farcire con ricotta e spinaci, poi in forno.']] },
};
const virgola = (v) => v.toFixed(1).replace('.', ','), istr = $('#istruzioni'), istrBase = istr.textContent;
let T = null, formato = 'rigatone', mano = false;
function mostraEsito(cm) { const l = INFO[formato].nomi, r = cm == null ? l[Math.min(1, l.length - 1)] : l.find((x) => cm < x[0]); $('#eNome').textContent = cm == null ? r[1] : `${r[1]}, ${virgola(cm)} cm`; $('#eMin').textContent = `${r[2]} minuti`; $('#eSugo').textContent = r[3]; }
function scegli(k, fuoco) { formato = k; $$('#dischi button').forEach((b) => { const on = b.dataset.f === k; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; if (on && fuoco) b.focus(); }); mostraEsito(null); T?.scegli(k, INFO[k].disco); if (root.classList.contains('no-webgl')) { const i = $('.trafila__ferma img'); i.src = `media/c-${INFO[k].disco.toLowerCase()}.webp`; i.alt = `${INFO[k].disco} trafilati al bronzo`.replace(/(Linguine|Conchiglie) trafilati/, '$1 trafilate'); } }
{
  const b = $$('#dischi button'); b.forEach((x, i) => { x.addEventListener('click', () => { mano = true; scegli(x.dataset.f); }); x.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); mano = true; scegli(b[(i + d + b.length) % b.length].dataset.f, true); } }); });
}
// senza WebGL: niente gesto, ma la scelta del disco mostra il formato, i minuti e il sugo
function fermo() { istr.textContent = 'Scegli un disco di bronzo e guarda il formato che esce, con i minuti di cottura e il sugo giusto.'; }
async function trafila() {
  if (!gl) return fermo(); const { creaTrafila } = await import('./trafila.js'); await document.fonts.load('600 40px "Ysabeau Office"').catch(() => {});
  const cv = $('#gl'), cmEl = $('#cm'), riempi = $('#riempi'), bT = $('#bTrafila'), bC = $('#bTaglia'); let ultimo = 0, dirNota = '';
  const nota = (t) => { if (t !== dirNota) { dirNota = t; istr.textContent = t || istrBase; } };
  T = window.__trafila = creaTrafila(cv, {
    mobile: stretto, ridotto: reducedMotion,
    onStato: (s) => {
      const c = virgola(s.tagliato ? 0 : s.cm); if (cmEl.textContent !== c) cmEl.textContent = c; riempi.style.transform = `scaleX(${s.tagliato ? 0 : clamp(s.cm / (s.L ? (s.cm / s.L) * MAXL[s.nome] : 1))})`;
      if (s.tagliato) { mostraEsito(s.cm); nota(''); ultimo = performance.now(); } else if (s.pieno) nota('È arrivata alla lunghezza massima: tocca per tagliarla.');
    },
    onCaduta: () => { const n = performance.now(); if (n - ultimo < 5000 && n - (T.colpo || 0) > 420) { T.colpo = n; suonoCaduta(0.9); } },
    onTelaio: (via) => nota(via ? 'Telaio pieno: va in essiccazione. Ne arriva uno vuoto.' : ''),
  });
  const { FORMATI } = await import('./pasta.js'); for (const k in FORMATI) MAXL[k] = FORMATI[k].Lmax;
  T.scegli(formato, INFO[formato].disco, true);
  gsap.ticker.add((t, d) => T.fotogramma(d / 1000));
  let on = null, dem = false; const vede = () => { const r = cv.getBoundingClientRect(), v = r.bottom > 0 && r.top < innerHeight && (reducedMotion || scrollY > innerHeight * 0.72); if (v !== on) { on = v; T.attiva(v); } if (v && !dem && (reducedMotion ? false : scrollY > innerHeight * 1.24)) { dem = true; demo(); } }; addEventListener('scroll', vede, { passive: true }); addEventListener('resize', vede);
  // da sola, una volta: chi scorre e basta vede uscire e cadere la pasta
  function demo() { if (mano) return; setTimeout(() => { if (mano) return; T.spingi(true); setTimeout(() => { if (mano) { if (!g && !premuto) T.spingi(false); return; } T.spingi(false); setTimeout(() => mano || T.taglia(), 380); }, 1500); }, 350); } vede();

  const taglia = () => { mano = true; if (!T.taglia() && !T.stato.telaio && !T.stato.cambio) nota('Ancora troppo corta: tieni premuto un po’ di più.'); };
  /* sulla scena: tenere premuto trafila, un tocco breve taglia; scorrere in verticale resta libero */
  let g = null; const lascia = (e, valido) => { if (!g || e.pointerId !== g.id) return; clearTimeout(g.t); const breve = valido && !g.preme && g.m < 9; g = null; T.spingi(false); cv.classList.remove('is-giu'); if (breve) taglia(); };
  cv.addEventListener('pointerdown', (e) => { if (e.button) return; mano = true; g = { id: e.pointerId, x: e.clientX, y: e.clientY, m: 0, preme: false }; g.t = setTimeout(() => { if (g) { g.preme = true; nota(''); T.spingi(true); cv.classList.add('is-giu'); } }, 170); });
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && e.target === cv) T.tocca(e.movementX * 0.35); if (!g || e.pointerId !== g.id) return; g.m = Math.max(g.m, Math.hypot(e.clientX - g.x, e.clientY - g.y)); if (g.m > 14 && !g.preme) clearTimeout(g.t); });
  addEventListener('pointerup', (e) => lascia(e, true)); addEventListener('pointercancel', (e) => lascia(e, false)); cv.addEventListener('contextmenu', (e) => e.preventDefault());
  /* pulsanti veri: tenere premuto, oppure un clic da tastiera o lettore di schermo */
  let premuto = 0, clicLungo = false; const giu = () => { if (premuto) return; mano = true; premuto = performance.now(); nota(''); T.spingi(true); }, su = () => { if (!premuto) return; clicLungo = performance.now() - premuto > 220; premuto = 0; T.spingi(false); };
  bT.addEventListener('pointerdown', (e) => { if (!e.button) giu(); }); addEventListener('pointerup', su); addEventListener('pointercancel', su); addEventListener('blur', su); bT.addEventListener('contextmenu', (e) => e.preventDefault());
  bT.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) giu(); } }); bT.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); su(); clicLungo = false; } }); bT.addEventListener('blur', su);
  bT.addEventListener('click', () => { if (clicLungo) { clicLungo = false; return; } mano = true; T.spingi(true); setTimeout(() => premuto || T.spingi(false), 900); });
  bC.addEventListener('click', taglia);
}
const MAXL = {};

/* ───────── 3. formati ───────── */
{
  const v = $$('.fm'), b = $$('#filtri button');
  b.forEach((x) => x.addEventListener('click', () => {
    b.forEach((y) => y.setAttribute('aria-pressed', String(y === x))); const f = x.dataset.filtro, prima = new Map(v.filter((e) => !e.hidden).map((e) => [e, e.getBoundingClientRect()]));
    v.forEach((e) => { e.hidden = !!f && !e.dataset.t.split(' ').includes(f); }); const ora = v.filter((e) => !e.hidden); $('#conta').textContent = `${ora.length} formati`;
    if (!reducedMotion) ora.forEach((e, i) => { const p = prima.get(e), r = e.getBoundingClientRect(); gsap.killTweensOf(e); p ? gsap.fromTo(e, { x: p.left - r.left, y: p.top - r.top }, { x: 0, y: 0, duration: 0.75, ease: 'power3.inOut', clearProps: 'transform' }) : gsap.fromTo(e, { opacity: 0, scale: 0.92 }, { opacity: 1, scale: 1, duration: 0.5, delay: 0.25 + i * 0.03, clearProps: 'all' }); });
    ScrollTrigger.refresh();
  }));
}

/* ───────── 4. come la facciamo ───────── */
function processo() {
  const fasi = $$('.fase'), q = $$('.quadro'), filo = $('#filo'); let ora = -1;
  if (reducedMotion) return;
  const passa = (i) => { if (i === ora) return; ora = i; fasi.forEach((f, k) => { f.classList.toggle('is-on', k === i); gsap.to($('p', f), { height: k === i ? 'auto' : 0, opacity: k === i ? 1 : 0, duration: 0.55, ease: 'power3.inOut', overwrite: true }); }); };
  gsap.set($$('.fase p'), { height: 0, opacity: 0 }); passa(0);
  const n = q.length, vert = !stretto;
  ScrollTrigger.create({ trigger: '.processo__fisso', pin: true, start: 'top top', end: () => '+=' + innerHeight * 3.4, refreshPriority: 1, onUpdate: (s) => {
    const p = s.progress * (n - 0.4); passa(clamp(Math.floor(p + 0.12), 0, n - 1)); filo.style.transform = vert ? `scaleY(${s.progress})` : `scaleX(${s.progress})`;
    q.forEach((f, i) => { const e = i ? clamp((p - i + 0.35) / 0.55) : 1, k = e * e * (3 - 2 * e); f.style.clipPath = k >= 1 ? '' : vert ? `inset(${(100 - k * 100).toFixed(2)}% 0 0 0)` : `inset(0 0 0 ${(100 - k * 100).toFixed(2)}%)`; f.style.visibility = k <= 0 ? 'hidden' : ''; f.firstElementChild.style.transform = `scale(${(1.14 - clamp((p - i + 0.35) / 1.6) * 0.14).toFixed(4)})`; });
  } });
  q.forEach((f, i) => { if (i) f.style.visibility = 'hidden'; });
}

/* ───────── 5. lente ───────── */
{
  const banco = $('#banco'), lente = $('#lente'), r = $('#lenteX'), l = { x: 0.72, y: 0.47, sx: 0.4, sy: 0.47 }; let vivo = false, ruv = null, toccata = false;
  const foto = $('.banco__largo'), dis = () => { const w = foto.clientWidth, h = foto.clientHeight; l.sx += (l.x - l.sx) * (reducedMotion ? 1 : 0.14); l.sy += (l.y - l.sy) * (reducedMotion ? 1 : 0.14); lente.style.transform = `translate3d(${(l.sx * w).toFixed(1)}px,${(l.sy * h).toFixed(1)}px,0)`; const v = l.sx > 0.5; for (const i of lente.children) i.style.transform = `translate3d(${((0.5 - (l.sx % 0.5) * 2) * 9).toFixed(2)}%,${((0.5 - l.sy) * 9).toFixed(2)}%,0)`; if (v !== ruv) { ruv = v; lente.classList.toggle('is-ruvida', v); r.setAttribute('aria-valuetext', v ? 'Superficie ruvida, da bronzo' : 'Superficie liscia, da teflon'); } };
  const va = (e) => { const b = foto.getBoundingClientRect(); toccata = true; l.x = clamp((e.clientX - b.left) / b.width, 0.08, 0.92); l.y = clamp((e.clientY - b.top) / b.height, 0.15, 0.85); r.value = Math.round(l.x * 100); };
  banco.addEventListener('pointermove', va); banco.addEventListener('pointerdown', va); r.addEventListener('input', () => { toccata = true; l.x = lerp(0.1, 0.9, r.value / 100); l.y = 0.47; });
  new IntersectionObserver((e) => { vivo = e[0].isIntersecting; }).observe(banco);
  gsap.ticker.add((t) => { if (!vivo) return; if (!toccata && !reducedMotion) l.x = 0.5 + Math.sin(t * 0.55) * 0.24; dis(); });
}

/* ───────── 6. ricette: le dosi seguono le persone ───────── */
{
  let n = 4; const b = $$('.ricetta li b').map((e) => ({ e, g: +e.dataset.g, u: e.dataset.u?.split('|') }));
  const scrivi = () => { $('#nPers').textContent = n; $('#tPers').textContent = n === 1 ? 'persona' : 'persone'; for (const { e, g, u } of b) { const v = (g * n) / 4; if (u) { const m = Math.max(0.5, Math.round(v * 2) / 2); e.textContent = m === 0.5 ? `½ ${u[0]}` : `${Math.floor(m)}${m % 1 ? '½' : ''} ${m === 1 ? u[0] : u[1]}`; } else e.textContent = `${v < 60 ? Math.round(v) : Math.round(v / 5) * 5} g`; } };
  $('#meno').addEventListener('click', () => { n = Math.max(1, n - 1); scrivi(); }); $('#piu').addEventListener('click', () => { n = Math.min(12, n + 1); scrivi(); }); scrivi();
}

/* ───────── 7. modulo dimostrativo ───────── */
$('#modulo').addEventListener('submit', (e) => {
  e.preventDefault(); const f = e.target, no = [f.nome, f.mail].filter((c) => { const k = !c.checkValidity(); c.setAttribute('aria-invalid', String(k)); return k; });
  $('#mEsito').textContent = no.length ? 'Scrivi il nome e un indirizzo email completo.' : `Grazie ${f.nome.value.trim()}. Questa è una dimostrazione: la richiesta non è stata inviata.`; if (no[0]) no[0].focus();
});

/* ───────── avvio ───────── */
processo(); ScrollTrigger.sort(); const pronta = trafila().catch((e) => { console.warn('Trafila non disponibile', e); noWebGLFallback(); fermo(); });
if (!reducedMotion) $$('.ricetta img, .forniture__foto').forEach((i) => gsap.fromTo(i, { clipPath: 'inset(12% 6% 12% 6% round 20px)' }, { clipPath: `inset(0% 0% 0% 0% round ${stretto || i.matches('.forniture__foto') ? 0 : 20}px)`, ease: 'none', scrollTrigger: { trigger: i, start: 'top 95%', end: 'top 45%', scrub: true } }));
Promise.race([Promise.allSettled([...attese, pronta]), new Promise((r) => setTimeout(r, 9000))]).then(() => { root.classList.add('is-ready'); apertura(); ScrollTrigger.refresh(); gsap.to('#carica', { yPercent: -101, duration: reducedMotion ? 0 : 0.9, delay: 0.15, ease: 'power3.inOut', onComplete: () => $('#carica')?.remove() }); });
addEventListener('load', () => ScrollTrigger.refresh());
