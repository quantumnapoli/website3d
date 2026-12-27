// SOFFIOLENTO — regia della pagina: la «O» cresce e si raffredda, i bicchieri entrano a strisce, la sera scende, si soffia un vaso.
import { gsap, ScrollTrigger, reducedMotion, clamp, lerp, span, ease, smoothScroll, createPointer, splitText, preload } from './_shared/engine/flat/index.js';
import { Bolla } from './bolla.js';
import { Vaso, TINTE } from './vaso.js';
import { VASI, BICCHIERI, TAGLI, VETRI, COLORI } from './dati.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], html = document.documentElement;
const mai = new URLSearchParams(location.search).has('fermo'), mqP = matchMedia('(max-width: 900px), (max-aspect-ratio: 1/1)');
let fermo = reducedMotion || mai, piedi = mqP.matches;
const crea = (t, c, h = '') => { const e = document.createElement(t); if (c) e.className = c; e.innerHTML = h; return e; };

/* ——— pezzi ripetuti ——— */
const GIRI = [0, 62, 128, 196, 262, 318];
VASI.forEach((v, i) => {
  const b = crea('button', 'vz', `<img class="ombra" src="media/vaso-${v.id}.webp" alt=""><img class="v" src="media/vaso-${v.id}.webp" alt="${v.a}"><span><b>${v.n}</b><small>${v.d}</small></span>`); b.type = 'button'; b.style.cssText = `--w:${v.w};--h:${v.h}`; let g = 0;
  b.addEventListener('click', () => { g++; b.style.setProperty('--giro', GIRI[(g * 5 + i) % 6 === 0 ? 1 : g % 6] + 'deg'); if (!fermo) gsap.fromTo($('.v', b), { scaleX: 1.07, scaleY: .955 }, { scaleX: 1, scaleY: 1, duration: 1.1, ease: 'elastic.out(1,.35)' }); });
  $('#fila').append(b);
  for (const box of ['#apreV', '#luci']) { const m = crea('img'); m.alt = ''; m.src = `media/vaso-${v.id}.webp`; m.dataset.v = v.id; $(box).append(m); }
});
/* bicchieri: ogni striscia porta con sé la propria ombra */
const tav = $('#tavola'), conto = BICCHIERI.map(() => 0);
const strisce = BICCHIERI.map(() => { const f = crea('div', 'f'); tav.append(f); return f; }), tutto = crea('div', 'tutto'); tav.append(tutto);
const bottoni = BICCHIERI.map((g, i) => { const b = crea('button', 'bz', `<span>${g.n}</span><em aria-hidden="true">0</em>`); b.type = 'button'; b.setAttribute('aria-label', `Aggiungi un bicchiere ${g.n.toLowerCase()}`); b.addEventListener('click', () => { conto[i] = Math.min(12, conto[i] + 1); servizio(); if (!fermo) gsap.fromTo($('em', b), { scale: .3, rotate: -14 }, { scale: 1, rotate: 0, duration: .8, ease: 'elastic.out(1.2,.35)' }); }); tav.append(b); return b; });
function tagli() {
  const P = (x, y) => (piedi ? `${y}% ${100 - x}%` : `${x}% ${y}%`);
  strisce.forEach((f, i) => { const a = TAGLI[i], b = TAGLI[i + 1]; f.style.clipPath = `polygon(${[[a[0], 0], [b[0], 0], [b[0], 50], [b[1], 100], [a[1], 100], [a[0], 50]].map((q) => P(...q)).join(',')})`; });
  bottoni.forEach((b, i) => { const g = BICCHIERI[i]; b.style.left = (piedi ? g.y : g.x) + '%'; b.style.top = (piedi ? 100 - g.x : g.y) + '%'; });
}
const elenco = () => BICCHIERI.map((g, i) => (conto[i] ? `${conto[i]} ${conto[i] > 1 ? g.p : g.n.toLowerCase()}` : '')).filter(Boolean).join(', ');
function servizio() { const n = conto.reduce((a, b) => a + b, 0); bottoni.forEach((b, i) => { b.classList.toggle('on', conto[i] > 0); if (conto[i]) $('em', b).textContent = conto[i]; }); $('#servT').textContent = n ? `Nel servizio: ${elenco()}.` : 'Il servizio è vuoto.'; $('#servX').hidden = $('#servC').hidden = !n; }
$('#servX').addEventListener('click', () => { conto.fill(0); servizio(); gsap.set('.bz em', { clearProps: 'transform' }); });
$('#servC').addEventListener('click', () => richiesta('bicchieri', `Vorrei un servizio con ${elenco()} (bicchieri).`));
tagli();
/* vetri della lampada */
const vetri = [...VETRI].sort((a, b) => a[2] - b[2]).map(([n, x, y, w, h, c]) => {
  const L = (v) => (v * 100).toFixed(2) + '%', ac = crea('div', 'acceso'), al = crea('div', 'alone'), b = crea('button'); const m = `radial-gradient(${L(w * .66)} ${L(h * .66)} at ${L(x)} ${L(y)}, #000 84%, transparent)`; ac.style.maskImage = ac.style.webkitMaskImage = m;
  al.style.cssText = `left:${L(x)};top:${L(y)};width:${L(w * 1.1 + .62)};aspect-ratio:1;background:radial-gradient(closest-side, #fff6e2 0, ${c}d0 6%, ${c}70 20%, ${c}26 48%, transparent)`; b.style.cssText = `left:${L(x)};top:${L(y)};width:${L(w * 1.1)};height:${L(h * 1.1)}`; b.type = 'button'; b.setAttribute('aria-label', n + ': accendi o spegni');
  $('#lam').append(ac, al); const o = { auto: false, giro: false, ac, al, b }; b.addEventListener('click', () => { o.giro = !o.giro; luce(); if (!fermo) gsap.fromTo('#lam', { rotate: (x - .5) * 3 }, { rotate: 0, duration: 3, ease: 'elastic.out(1,.18)', overwrite: 'auto' }); }); return o;
}); vetri.forEach((v) => $('#lam').append(v.b));
function luce() { let n = 0; for (const v of vetri) { const on = v.auto !== v.giro; n += on; v.ac.style.opacity = on ? 1 : 0; v.al.style.opacity = on ? 1 : 0; v.b.setAttribute('aria-pressed', on); } $('#lamG').style.opacity = n / vetri.length; }

/* ——— richiesta dimostrativa ——— */
const mod = $('#modulo');
function richiesta(tema, testo) { const r = mod.querySelector(`[value="${tema}"]`); if (r) r.checked = true; if (testo) mod.testo.value = testo; }
$$('[data-tema]').forEach((a) => a.addEventListener('click', () => richiesta(a.dataset.tema)));
mod.addEventListener('submit', (e) => {
  e.preventDefault(); const m = $('#esitoM'), no = !mod.nome.value.trim() ? [mod.nome, 'Manca il nome.'] : !mod.email.checkValidity() || !mod.email.value ? [mod.email, 'Controlla l’indirizzo email.'] : null;
  $$('[aria-invalid]', mod).forEach((x) => x.removeAttribute('aria-invalid')); if (no) { no[0].setAttribute('aria-invalid', 'true'); no[0].focus(); m.textContent = no[1]; return; }
  m.textContent = 'La richiesta è pronta. Questo è un sito dimostrativo, quindi non è stata spedita.';
});

/* ——— menu ——— */
const apri = $('#apri'), menu = (s) => { html.classList.toggle('aperto', s); apri.setAttribute('aria-expanded', s); apri.textContent = s ? 'Chiudi' : 'Menu'; };
apri.addEventListener('click', () => menu(!html.classList.contains('aperto'))); $$('#menu a').forEach((a) => a.addEventListener('click', () => menu(false))); addEventListener('keydown', (e) => { if (e.key === 'Escape' && html.classList.contains('aperto')) { menu(false); apri.focus(); } });
html.classList.add('is-cima');
let uy = scrollY; addEventListener('scroll', () => { const y = scrollY, d = y - uy; if (Math.abs(d) < 6) return; uy = y; const t = $('#testa').classList; t.toggle('via', d > 0 && y > innerHeight * .9 && !html.classList.contains('aperto')); t.toggle('vetro', y > innerHeight * 5.4); }, { passive: true });

/* ——— posizione dei vasi nell'apertura: misure vere, in scala fra loro ——— */
function apertura() {
  const H = $('#palco').clientHeight, L = innerWidth, u = piedi ? Math.min(H * (L > 600 ? .00036 : .00027), L * .00068) : Math.min(H * .00061, L * .00036), pos = piedi ? { rosa: .02, ambra: .23, lilla: .56, lime: .81 } : { rosa: .035, ambra: .155, lilla: .715, lime: .875 }, giu = piedi ? -.035 : .045;
  for (const m of $$('.apre__v img, .luci img')) { const v = VASI.find((x) => x.id === m.dataset.v), h = v.h * u, luc = m.parentNode.id === 'luci', k = luc ? 1.75 : 1; m.style.height = h * k + 'px'; m.style.width = v.w * u * k + 'px'; m.style.left = pos[v.id] * L + (luc ? v.w * u * .1 : 0) + 'px'; m.style.bottom = giu * H + (luc ? h * .06 : 0) + 'px'; }
}
apertura();

const gestoVivo = { v: null };
if (!fermo) { try { avvia(); } catch (e) { console.warn('Soffiolento, versione ferma:', e.message); fermo = true; } }
if (fermo) { html.classList.add('fermo'); vetri.forEach((v) => { v.auto = true; }); luce(); tutto.style.opacity = 1; strisce.forEach((f) => { f.style.display = 'none'; }); html.classList.remove('is-cima'); $('.prova__f').style.clipPath = 'none'; ombre(12, .5); if (reducedMotion && !mai) { try { gesto(); html.classList.add('gesto'); } catch { /* resta la foto */ } } if (!html.classList.contains('gesto')) $('#sofA').textContent = 'In laboratorio scegli il colore, soffi nella canna e decidi la forma: alta, larga o tonda.'; }
html.classList.remove('is-boot');

/* il sole gira: le ombre colorate si allungano e cambiano lato */
function ombre(a, l) { for (const o of $$('.vz .ombra')) gsap.set(o, { skewX: a, scaleY: -l }); }

function avvia() {
  const palco = $('#palco'), bol = new Bolla($('#bolla'), piedi ? 2 : 1.5); html.classList.add('con-gl');
  const lenis = window.__lenis = smoothScroll(), punta = createPointer({ smooth: .06 });
  /* ripresa: una sola, in ciclo; finché non parte resta il fotogramma fermo */
  const film = (el) => { const v = document.createElement('video'); v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; const n = piedi && innerWidth < 700 ? 'bolla-p' : 'bolla'; for (const [e, t] of (n === 'bolla' ? [['webm', 'video/webm'], ['mp4', 'video/mp4']] : [['mp4', 'video/mp4']])) { const s = document.createElement('source'); s.src = `media/${n}.${e}`; s.type = t; v.append(s); } if (el) el.append(v); return v; };
  const vid = film(); let nuovo = false; const conta = () => { nuovo = true; vid.requestVideoFrameCallback(conta); }; if (vid.requestVideoFrameCallback) vid.requestVideoFrameCallback(conta); const parti = () => vid.play().catch(() => {}); parti(); addEventListener('pointerdown', parti, { once: true });
  preload('media/bolla.jpg').then((i) => i && vid.readyState < 2 && bol.tex(0, i));

  const g = { r: 0, x: 0, y: 0, rc: 0, W: 0, H: 0 }, st = { p: 0, intro: 0, tocco: 0 }, h1a = $('h1 .a'), h1b = $('h1 .b'), posto = $('#posto'), av = $('#apreV'), lu = $('#luci'), ap = $('.apre__p'), apre = $('#apre'), dida = $$('#dida p'), vasiP = $('#vasiP'), scritte = $$('.vasi__t, .vz span');
  const ANG = (p) => lerp(-34, 30, span(p, .70, 1)), LUN = (p) => lerp(.62, .34, span(p, .70, 1));
  function misura() {
    piedi = mqP.matches; apertura(); tagli(); const P = palco.getBoundingClientRect(), o = posto.getBoundingClientRect(); g.W = P.width; g.H = P.height; g.r = o.width / 2; g.x = o.left - P.left + g.r; g.y = o.top - P.top + g.r; g.rc = Math.hypot(g.W, g.H) / 2 * 1.03; bol.misura(); stampa();
  }
  /* la sezione dopo, disegnata com'è nella pagina: è quello che si vede attraverso il vetro */
  function stampa() {
    const k = Math.min(1.5, devicePixelRatio || 1) * (g.W > 1500 ? .8 : 1), c = document.createElement('canvas'); c.width = Math.round(g.W * k); c.height = Math.round(g.H * k); const x = c.getContext('2d'); x.scale(k, k);
    const f = x.createLinearGradient(0, 0, 0, g.H); f.addColorStop(0, '#e8eeef'); f.addColorStop(.69, '#f3f5f5'); f.addColorStop(.70, '#fafbfa'); f.addColorStop(1, '#eef1f1'); x.fillStyle = f; x.fillRect(0, 0, g.W, g.H);
    const P = palco.getBoundingClientRect(), an = ANG(.78), ll = LUN(.78);
    for (const b of $$('.vz')) { const r = b.getBoundingClientRect(), im = $('.v', b), l = r.left - P.left, t = r.top - P.top; if (!im.naturalWidth) continue; x.save(); x.globalAlpha = .42; if ('filter' in x) x.filter = `blur(${4 * k}px) saturate(1.7)`; x.translate(l + r.width / 2, t + r.height); x.transform(1, 0, Math.tan(an * Math.PI / 180), 1, 0, 0); x.scale(1, -ll); x.drawImage(im, -r.width / 2, -r.height, r.width, r.height); x.restore(); x.drawImage(im, l, t, r.width, r.height); }
    bol.tex(1, c);
  }
  let vista = true, coperta = null; const mostra = (e, s) => { if (e._s !== s) { e._s = s; e.style.visibility = s ? 'visible' : 'hidden'; } };
  function scena(t) {
    const p = st.p, e = ease(span(p, .015, .40)), r0 = g.r * st.intro * (1 + .018 * Math.sin(t * 1.5) + .07 * st.tocco), r = p > 0 ? r0 * Math.pow(g.rc / g.r, Math.pow(e, .82)) : r0, c = ease(span(p, .01, .20)), gal = (1 - c) * g.r * .035;
    const x = lerp(g.x, g.W / 2, c) + punta.sx * gal * 1.4, y = lerp(g.y, g.H / 2, c) + Math.sin(t * .9) * gal + punta.sy * gal, sp = Math.max(0, r - g.r), fr = span(p, .455, .735), fo = span(p, .77, .90);
    const chiusa = p > .405; if (chiusa !== coperta) { coperta = chiusa; mostra(apre, !chiusa); mostra(vasiP, chiusa); }
    if (!chiusa) {
      const k = piedi ? .75 : 1.06, yy = piedi ? .8 : 0; h1a.style.transform = `translate(${-sp * k + punta.sx * -7}px,${-sp * yy}px)`; h1b.style.transform = `translate(${sp * k + punta.sx * -7}px,${sp * yy}px)`; ap.style.transform = `translate(${piedi ? '0' : '-50%'},${sp * .95}px)`;
      for (const m of av.children) { const s = m.dataset.v === 'rosa' || m.dataset.v === 'ambra' ? -1 : 1, pr = m.dataset.v === 'ambra' || m.dataset.v === 'lilla' ? 17 : 8; m.style.transform = `translate(${s * sp * .8 + punta.sx * -pr}px,${sp * .5 + (1 - st.intro) * 60}px)`; }
      let i = 0; for (const m of lu.children) { m.style.transform = `translate(${punta.sx * 22}px,0) skewX(${-16 + Math.sin(t * .22 + i++) * 3 + punta.sx * 4 + p * 90}deg)`; }
    } else { ombre(ANG(p), LUN(p)); const q = span(p, .83, .90); if (scritte._q !== q) { scritte._q = q; for (const e of scritte) { e.style.opacity = q; } } }
    dida.forEach((d, i) => { const [a, b] = [[.285, .375], [.38, .47], [.475, .565]][i], q = span(p, a, a + .008) * (1 - span(p, b - .008, b)); if (d._q !== q) { d._q = q; d.style.opacity = q; d.style.visibility = q > 0 ? 'visible' : 'hidden'; d.style.transform = `scale(${lerp(.9, 1, span(p, a, b))})`; } });
    const via = fo >= 1; mostra(bol.cv, !via); if (via) return;
    if (vid.readyState >= 2 && (nuovo || !vid.requestVideoFrameCallback)) { bol.tex(0, vid); nuovo = false; }
    bol.disegna({ x, y, r, freddo: fr, foro: fo > 0 ? Math.pow(fo, 1.6) * 1.04 : 0, voce: ease(span(p, .24, .285)), vocer: (g.W < 700 ? 150 : Math.max(170, g.W * .135)) / r, K: [2.5, .42, .55] });
  }
  gsap.ticker.add((t) => { if (vista) scena(t); });
  ScrollTrigger.create({ trigger: '#scena', start: 'top top', end: 'bottom bottom', onUpdate: (s) => { st.p = s.progress; html.classList.toggle('is-cima', s.progress < .2); } });
  ScrollTrigger.create({ trigger: '#scena', start: 'top bottom', end: 'bottom top', onToggle: (s) => { vista = s.isActive; if (vista) parti(); else vid.pause(); } });
  posto.style.cursor = 'pointer'; posto.addEventListener('pointerenter', () => gsap.to(st, { tocco: 1, duration: .5, ease: 'back.out(2)' })); posto.addEventListener('pointerleave', () => gsap.to(st, { tocco: 0, duration: 1.4, ease: 'elastic.out(1,.3)' }));

  /* bicchieri */
  const tb = gsap.timeline({ scrollTrigger: { trigger: '#sBic', start: 'top 70%', end: () => 'top -' + innerHeight * .55, scrub: .5, invalidateOnRefresh: true } });
  strisce.forEach((f, i) => tb.fromTo(f, { xPercent: () => (piedi ? 105 : 38), yPercent: () => (piedi ? -30 : 104) }, { xPercent: 0, yPercent: 0, duration: 1, ease: 'power3.out' }, i * .22));
  tb.fromTo(bottoni.map((b) => $('span', b)), { opacity: 0 }, { opacity: 1, duration: .3, stagger: .08 }, 1.5).set(tutto, { opacity: 1 }, 2.2).set(strisce, { visibility: 'hidden' }, 2.2);

  /* lampade: prima la sera, poi un vetro alla volta, infine la luce prende tutto */
  const sof = $('#sSof'), lamP = $('#lamP'), lam = $('#lam'), goc = vetri[vetri.length - 1];
  ScrollTrigger.create({ trigger: '#sLam', start: 'top top', end: 'bottom bottom', onUpdate: (s) => {
    const p = s.progress, d = ease(span(p, 0, .24)); lamP.style.clipPath = d >= 1 ? 'none' : `ellipse(${70 + 60 * d}% ${150 * d}% at 50% 0)`; const giu = Math.max(0, lam.offsetHeight - innerHeight * (piedi ? .70 : .93)); gsap.set(lam, { y: -giu * ease(span(p, .22, .74)) });
    let cam = false; vetri.forEach((v, i) => { const a = p > .27 + i * .085; if (a !== v.auto) { v.auto = a; cam = true; } }); if (cam) luce();
    // la luce dell'ultimo vetro si allarga e apre la sezione dopo, tenuta ferma lì sotto finché non è tutta scoperta
    const f = span(p, .80, .94), resto = (1 - p) * (s.end - s.start); sof.style.transform = p < 1 && resto < innerHeight * 1.6 ? `translateY(${-resto}px)` : ''; lamP.style.visibility = f >= 1 ? 'hidden' : ''; lamP.style.pointerEvents = f > .3 ? 'none' : '';
    let m = 'none'; if (f > 0) { const r = goc.b.getBoundingClientRect(), P = lamP.getBoundingClientRect(), x = r.left + r.width / 2 - P.left, y = r.top + r.height / 2 - P.top, R = Math.pow(f, 1.9) * Math.hypot(Math.max(x, P.width - x), Math.max(y, P.height - y)) * 1.25; m = `radial-gradient(circle ${R.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px, transparent 80%, #000 100%)`; } lamP.style.maskImage = lamP.style.webkitMaskImage = m;
    $('#testa').classList.toggle('chiara', p > .035 && p < .90);
  } });
  ScrollTrigger.create({ trigger: '#sLam', start: 'top top', end: 'bottom bottom', onLeaveBack: () => { lamP.style.clipPath = 'ellipse(70% 0% at 50% 0)'; $('#testa').classList.remove('chiara'); }, onLeave: () => $('#testa').classList.remove('chiara') });
  punta.onFrame((q, t) => { if (!gsap.isTweening(lam)) gsap.set(lam, { rotate: q.sx * .7 + Math.sin(t * .7) * .25 }); });

  gesto(lenis);

  /* su misura */
  const gg = $$('#misV g'), li = $$('#misL li'), acc = (i) => { $('#misV').classList.toggle('uno', i !== null); gg.forEach((x) => x.classList.toggle('on', x.dataset.m === String(i))); };
  li.forEach((l) => { l.addEventListener('pointerenter', () => acc(l.dataset.m)); l.addEventListener('pointerleave', () => acc(null)); });
  gg.forEach((x) => { const pa = $('path', x), n = pa.getTotalLength(); gsap.set(pa, { strokeDasharray: n, strokeDashoffset: n }); });
  const tm = gsap.timeline({ scrollTrigger: { trigger: '#misV', start: 'top 72%', end: 'bottom 88%', scrub: .6 } }); gg.forEach((x, i) => tm.to($('path', x), { strokeDashoffset: 0, duration: 1 }, i * .55).fromTo($('text', x), { opacity: 0 }, { opacity: 1, duration: .5 }, i * .55 + .4)); tm.fromTo(li, { opacity: .3 }, { opacity: 1, duration: .6, stagger: .55 }, 0);
  gsap.fromTo('#misV img', { rotate: -3, y: 40 }, { rotate: 0, y: 0, ease: 'none', scrollTrigger: { trigger: '#misura', start: 'top bottom', end: 'center center', scrub: true } });

  /* prova: il forno si apre */
  gsap.fromTo('#proF', { clipPath: 'ellipse(56% 100% at 50% 100%)' }, { clipPath: 'ellipse(420% 100% at 50% 100%)', ease: 'power2.in', scrollTrigger: { trigger: '#prova', start: 'top 100%', end: 'top 8%', scrub: true } });
  gsap.fromTo('#proO', { scale: .55, rotate: -40 }, { scale: 1, rotate: 0, ease: 'none', scrollTrigger: { trigger: '#prova', start: 'top 95%', end: 'top 0%', scrub: true } });
  let v2 = null; ScrollTrigger.create({ trigger: '#prova', start: 'top 120%', end: 'bottom -10%', onToggle: (s) => { if (s.isActive) { v2 = v2 || film(); v2.play().catch(() => {}); } else if (v2) v2.pause(); obl = s.isActive; } });
  // l'oblò è un disco disegnato: così il bordo tondo della bolla resta pulito in ogni browser
  const occ = document.createElement('canvas'), oc = occ.getContext('2d'); let obl = false, ut = -1; occ.width = occ.height = piedi ? 720 : 1000; $('#proO').append(occ);
  gsap.ticker.add(() => { if (!obl || !v2 || v2.readyState < 2 || v2.currentTime === ut) return; ut = v2.currentTime; const n = occ.width, m = n / 2; oc.save(); oc.clearRect(0, 0, n, n); oc.beginPath(); oc.arc(m, m, m - 1, 0, 7); oc.clip(); const d = n / .974; oc.drawImage(v2, m - d / 2, m - d / 2, d, d); oc.globalCompositeOperation = 'screen'; oc.globalAlpha = .45; oc.drawImage(v2, m - d / 2, m - d / 2, d, d); oc.restore(); });

  /* titoli: ogni lettera si gonfia da sotto, una volta sola */
  for (const id of ['bicT', 'misT', 'proT', 'conT']) { const h = $('#' + id), testo = h.textContent; splitText(h, 'chars'); if (!h.getAttribute('aria-label')) h.setAttribute('aria-label', testo); gsap.from($$('.c', h), { scale: .2, opacity: 0, transformOrigin: '50% 90%', duration: .9, ease: 'back.out(1.8)', stagger: .022, scrollTrigger: { trigger: h, start: 'top 86%', once: true } }); }
  gsap.from('.piede__n span, .piede__n img', { yPercent: 60, scale: .7, stagger: .08, ease: 'none', scrollTrigger: { trigger: '.piede', start: 'top 100%', end: 'bottom 100%', scrub: true } });
  const voci = $$('#menu a'); [['#scena', 0, 'top -450%'], ['#sBic', 1], ['#sLam', 2, 'top -60%'], ['#misura', 3], ['#prova', 4], ['#contatti', 5]].forEach(([t, i, s]) => ScrollTrigger.create({ trigger: t, start: s || 'top 50%', end: i === 1 ? 'bottom 160%' : 'bottom 50%', onToggle: (x) => voci[i].classList.toggle('qui', x.isActive) }));

  let tr; const rif = () => { clearTimeout(tr); tr = setTimeout(() => { misura(); ScrollTrigger.refresh(); }, 160); }; let lw = innerWidth, lh = innerHeight; addEventListener('resize', () => { if (innerWidth !== lw || Math.abs(innerHeight - lh) > 130) { lw = innerWidth; lh = innerHeight; rif(); } });
  misura(); mostra(vasiP, false); addEventListener('load', rif);
  Promise.all([document.fonts.load('300 40px Quicksand'), document.fonts.load('500 20px Quicksand'), ...$$('.vz .v').map((i) => i.decode().catch(() => {}))]).then(() => { misura(); ScrollTrigger.refresh(); gsap.to(st, { intro: 1, duration: 1.7, ease: 'elastic.out(1,.55)' }); gsap.from([h1a, h1b], { opacity: 0, duration: .8, stagger: .15 }); gsap.from('.apre__p', { opacity: 0, duration: .8, delay: .5 }); });
}

/* ——— soffia il tuo vaso ——— */
function gesto() {
  const cv = $('#vaso'), sez = $('#sSof'), man = $('#mantice'), sta = $('#stacca'), rif = $('#rifai'), guida = $('#sofA'), esito = $('#esito'); let v; try { v = gestoVivo.v = new Vaso(cv); } catch (e) { html.classList.add('no-vaso'); $('#sofA').textContent = 'In laboratorio scegli il colore, soffi nella canna e decidi la forma: alta, larga o tonda.'; return; }
  const BASE = guida.textContent, s = { caldo: 1, canna: 1, su: 1, ombra: 0, gira: 0, posa: 0, K: [...TINTE.acqua] }; let giu = false, quota = .4, tinta = 'acqua', fatto = false, vista = false, W = 0, H = 0, dpr = .8, sosta = 0, media = 20, fine = false, zoom = 200, anc = 2.3, cx = .5, cy = 0, ult = 0;
  COLORI.forEach(([k, n, c], i) => { const l = crea('label', '', `<input type="radio" name="tinta" value="${k}" ${i ? '' : 'checked'}><i style="--c:${c}"></i><span>${n}</span>`); $('#tinte').append(l); $('input', l).addEventListener('change', () => { tinta = k; gsap.to(s.K, { 0: TINTE[k][0], 1: TINTE[k][1], 2: TINTE[k][2], duration: .8, onUpdate: sveglia, onComplete: () => { if (fatto) racconta(); } }); }); });
  const sveglia = () => { sosta = 0; fine = false; };
  const mis = () => { W = cv.clientWidth; H = cv.clientHeight; zoom = piedi ? Math.min(H * .25, W / 2.12) : Math.min(H * .315, W * .2); anc = piedi ? 1.78 : 2.28; cy = piedi ? .17 : 0; cx = piedi ? .5 : .53; sveglia(); };
  const sy = (y) => { const a = y - 2.55; return H / 2 - zoom * (6.2 * (a * .9649 + 1.5631) / (a * -.2627 + 5.7413) + cy); };
  const aQuota = (y) => { const b = sy(s.su), t = sy(s.su + v.alto); return clamp((b - y) / (b - t), .06, .86); };
  v.soffia(.42, .35);
  const inizia = (y) => { if (fatto) return; if (y != null) quota = y; giu = true; cv.classList.add('soffio'); man.classList.add('soffio'); sveglia(); }, ferma = () => { if (!giu) return; giu = false; cv.classList.remove('soffio'); man.classList.remove('soffio'); if (v.vol > .7) { sta.disabled = false; guida.textContent = 'Soffia ancora per ingrandirlo, oppure staccalo dalla canna.'; } };
  const loc = (e) => aQuota(e.clientY - cv.getBoundingClientRect().top);
  cv.addEventListener('pointerdown', (e) => { if (e.button) return; if (e.pointerType === 'mouse') { e.preventDefault(); man.focus({ preventScroll: true }); } inizia(loc(e)); }); cv.addEventListener('pointermove', (e) => { if (giu) quota = loc(e); });
  for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, ferma); cv.addEventListener('contextmenu', (e) => e.preventDefault()); man.addEventListener('contextmenu', (e) => e.preventDefault());
  man.addEventListener('pointerdown', (e) => { if (!e.button) inizia(); });
  man.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) inizia(); } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); quota = clamp(quota + (e.key === 'ArrowUp' ? .09 : -.09), .06, .86); guida.textContent = quota > .6 ? 'Soffi in alto: si allarga la spalla.' : quota < .3 ? 'Soffi in basso: si allarga il fondo.' : 'Soffi al centro: si allarga la pancia.'; } });
  man.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); ferma(); } }); man.addEventListener('blur', ferma);
  function parole() { let m = 0, j = 0; v.r.forEach((r, i) => { if (r > m) { m = r; j = i; } }); const k = v.alto / (2 * m), f = k > 1.55 ? 'alto e snello' : k < .95 ? 'basso e largo' : 'tondo', q = j / (v.r.length - 1), z = q < .28 ? 'con la pancia in basso' : q > .55 ? 'con la pancia in alto' : 'con la pancia al centro'; return { f, z, h: Math.round(v.alto * 15), d: Math.round(m * 30), c: COLORI.find((x) => x[0] === tinta)[1].toLowerCase() }; }
  function racconta() {
    const p = parole(); esito.innerHTML = `<b>Un vaso ${p.f}, ${p.z}</b><a class="riga" href="#contatti">Chiedilo così</a>`; const a = $('a', esito); a.addEventListener('click', (e) => { e.preventDefault(); richiesta('vaso', `Vorrei un vaso ${p.f}, ${p.z}, color ${p.c}: circa ${p.h} cm di altezza e ${p.d} di larghezza.`); const t = $('#contatti'); window.__lenis ? window.__lenis.scrollTo(t) : t.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' }); });
    // foto del pezzo, da ritrovare accanto al modulo
    const d = Math.min(1.5, 900 / H * 1.2); v.disegna(par(d, 1)); const c = document.createElement('canvas'), y0 = Math.max(0, sy(v.alto) - 40), y1 = Math.min(H, sy(0) + (v.max * .42 + .22) * zoom), l = Math.min(W, (v.max * 2.2 + .9) * zoom); c.width = Math.round(l * d); c.height = Math.round((y1 - y0) * d); c.getContext('2d').drawImage(cv, Math.max(0, (W * cx - l / 2)) * d, y0 * d, l * d, (y1 - y0) * d, 0, 0, c.width, c.height);
    const im = $('#mio'); im.src = c.toDataURL('image/jpeg', .9); im.width = c.width; im.height = c.height; im.alt = `Il tuo vaso: ${p.f}, ${p.z}, color ${p.c}`; im.parentNode.classList.add('tuo'); $('#mioD').textContent = `Il tuo vaso: ${p.f}, color ${p.c}.`; sveglia();
  }
  sta.addEventListener('click', () => {
    if (fatto) return; fatto = true; ferma(); sta.hidden = true; man.style.visibility = 'hidden'; guida.textContent = 'Un colpo secco e il vaso si stacca. In laboratorio ora passerebbe la notte nel forno di tempera.'; const da = { piatto: 0, bocca: v.bocca, svaso: 0 };
    gsap.timeline({ onUpdate: sveglia, onComplete: () => { racconta(); rif.hidden = false; rif.focus({ preventScroll: true }); } }).to(s, { caldo: 0, duration: 1 }).to(s, { canna: 0, duration: 1.1, ease: 'power2.in' }, .55).to(da, { piatto: 1, bocca: .17, svaso: .10, duration: 1.1, ease: 'power2.inOut', onUpdate: () => { Object.assign(v, da); v.sporco = true; } }, .7).to(s, { posa: 1, duration: 1.25, ease: 'power2.inOut' }, .95).to(s, { ombra: 1, duration: .9 }, 1.5);
  });
  rif.addEventListener('click', () => { fatto = false; v.nuovo(); v.soffia(.42, .35); Object.assign(s, { caldo: 1, canna: 1, posa: 0, ombra: 0 }); man.style.visibility = ''; rif.hidden = true; sta.disabled = true; sta.hidden = false; esito.innerHTML = ''; guida.textContent = BASE; man.focus({ preventScroll: true }); sveglia(); });
  const par = (d, aa) => ({ W, H, dpr: d, K: s.K, zoom, caldo: s.caldo, su: s.su, canna: s.canna, gira: s.gira, aa, cx, cy, ombra: s.ombra });
  new IntersectionObserver((x) => { vista = x[0].isIntersecting; if (vista) mis(); }, { rootMargin: '10%' }).observe(sez); addEventListener('resize', () => vista && setTimeout(mis, 200)); mis();
  gsap.ticker.add((t, ms) => {
    if (!vista) { ult = 0; return; } const dt = Math.min(.05, ms / 1000);
    if (giu && v.vol < 4.4) { v.soffia(quota, dt); s.caldo = Math.min(1, s.caldo + dt * 2.2); s.gira += dt * .9; sosta = 0; if (v.vol >= 4.4) guida.textContent = 'Basta aria: il vetro ormai è sottile. Staccalo dalla canna.'; }
    else if (!fatto && v.vol > .5 && s.caldo > 0) { s.caldo = Math.max(0, s.caldo - dt * (.10 + s.caldo * .20)); s.gira += dt * .9 * s.caldo; sosta = 0; }
    s.su = lerp(anc - v.alto, 0, s.posa);
    if (sosta === 0) { v.disegna(par(dpr, 0)); if (ult) { media += (Math.min(120, ms) - media) * .12; if (media > 26 && dpr > .56) { dpr -= .06; media = 20; } else if (media < 17.5 && dpr < Math.min(1.2, devicePixelRatio)) { dpr += .02; } } ult = t; sosta = 1; fine = false; }
    else if (++sosta > 9 && !fine) { fine = true; v.disegna(par(Math.min(devicePixelRatio || 1, 1.5), dpr > .7 ? 1 : 0)); ult = 0; }
  });
}
