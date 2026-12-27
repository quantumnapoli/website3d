import { gsap, ScrollTrigger, smoothScroll, boot, isMobile, reducedMotion, webglAvailable, mediaReady } from './_shared/engine/core.js';
import { LENTI, creaScena } from './scena.js';
import { MONTATURE, ACETATI, tracciati, disegna, vesti } from './occhiali.js';
import { creaViso, VISI } from './viso.js';

const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), tra = (a, b, v) => lim((v - a) / (b - a)), mor = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
const stretto = window.matchMedia('(max-aspect-ratio: 4/5)').matches;
const TESTI = {
  marrone: 'Più contrasto e toni caldi. Per guidare di giorno e per i sentieri.',
  verde: 'Colori vicini al naturale e meno abbaglio. Per tutti i giorni.',
  grigio: 'Abbassa la luce e lascia i colori com’erano. Per il sole forte.',
  ambra: 'Lente chiara che alza il contrasto. Per il cielo velato, non per il sole pieno.',
  sfumata: 'Scura in alto, chiara in basso. Per leggere all’aperto e guardare lontano.',
  polarizzata: 'Spegne i riflessi su acqua e strada bagnata. Alcuni schermi possono sembrare scuri.',
};
const CATEGORIA = { marrone: 3, verde: 3, grigio: 3, ambra: 1, sfumata: 2, polarizzata: 3 };
const stato = { lente: 'verde', montatura: 'meriggio', acetato: 'arancia' };

/* ---------- suono delle stanghette ---------- */
const suono = new Audio('media/sfx-stanghette.mp3'); suono.preload = 'auto'; suono.volume = 0.5;
let ultimoSuono = 0;
function stanghette() { const n = performance.now(); if (!window.w3dAudio || !window.w3dAudio.on || n - ultimoSuono < 350) return; ultimoSuono = n; suono.currentTime = 0; suono.play().catch(() => {}); }

/* ---------- attesa: le lentiggini si accendono col caricamento ---------- */
const attesa = $('#attesa'), segnoP = $('#attesaPunti');
{
  let s = ''; for (let i = 0; i < 44; i++) { const lato = i % 2, a = (i >> 1) / 22 * Math.PI * 2 - 1.4; const j = Math.sin(i * 12.9) * 3; s += `<circle cx="${((lato ? 222 : 98) + Math.cos(a) * (46 + j)).toFixed(1)}" cy="${(60 + Math.sin(a) * (38 + j)).toFixed(1)}" r="${(2.6 + Math.abs(Math.sin(i * 7.3)) * 2.4).toFixed(1)}"/>`; }
  for (let i = 0; i < 4; i++) s += `<circle cx="${148 + i * 8}" cy="${46 - Math.sin(i / 3 * Math.PI) * 5}" r="3"/>`;
  segnoP.innerHTML = s;
}
let fatti = 0; const passi = [];
const conta = (p) => { passi.push(p); Promise.resolve(p).catch(() => {}).finally(() => { fatti++; const c = segnoP.children; const n = Math.round(c.length * fatti / passi.length); for (let i = 0; i < n; i++) c[i].classList.add('si'); }); return p; };

/* ---------- menu ---------- */
const apri = $('#apri'), menu = $('#menu');
const chiudi = () => { apri.setAttribute('aria-expanded', 'false'); document.body.classList.remove('menu-su'); };
apri.addEventListener('click', () => { const su = apri.getAttribute('aria-expanded') !== 'true'; apri.setAttribute('aria-expanded', su); document.body.classList.toggle('menu-su', su); });
menu.addEventListener('click', (e) => { if (e.target.closest('a')) chiudi(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') chiudi(); });

/* ---------- componenti ---------- */
const tondo = (k) => LENTI[k].hex;
function radio(dove, nome, voci, scelto, html, cambia) {
  dove.innerHTML = Object.keys(voci).map((k) => `<label><input type="radio" name="${nome}" value="${k}"${k === scelto ? ' checked' : ''}>${html(k)}</label>`).join('');
  dove.addEventListener('change', (e) => cambia(e.target.value));
}
let lenis = null;
const vai = (q) => { const el = $(q); if (lenis) lenis.scrollTo(el, { duration: 1.6 }); else el.scrollIntoView(); };
let scena = null;

function mettiLente(k, { suona = true } = {}) {
  if (k !== stato.lente && scena) scena.lente(k, reducedMotion);
  stato.lente = k; const r = $(`#scelte input[value="${k}"]`); if (r) r.checked = true;
  $('#lenteDice').innerHTML = `<b>${LENTI[k].nome}, categoria ${CATEGORIA[k]}.</b> ${TESTI[k]}`;
  document.documentElement.style.setProperty('--lente', LENTI[k].hex);
  if (suona) stanghette();
}
radio($('#scelte'), 'lente', LENTI, stato.lente, (k) => `<span class="vetrino" style="--v:${tondo(k)}" data-k="${k}"></span><em>${LENTI[k].nome}</em>`, (k) => mettiLente(k));

/* ---------- collezione ---------- */
$('#parete').innerHTML = Object.entries(MONTATURE).map(([id, m]) => {
  const d = disegna(id, { acetato: m.acetato, lente: m.lente, titolo: `Occhiali da sole ${m.nome}, forma ${m.forma.toLowerCase()}` });
  return `<li class="pezzo" data-id="${id}"><div class="posa">${d.ombra}${d.occhiale}</div><div class="pezzo__sotto"><div><h3>${m.nome} <span>${m.forma}</span></h3><p>${m.testo}</p></div>
  <div class="pezzo__az"><fieldset class="tinte"><legend class="sr-only">Acetato per ${m.nome}</legend>${Object.entries(ACETATI).map(([a, n]) => `<label title="${n}"><input type="radio" name="ac-${id}" value="${a}"${a === m.acetato ? ' checked' : ''}><span style="background-image:url(media/acetato/${a}.webp)"></span><em class="sr-only">${n}</em></label>`).join('')}</fieldset><button class="riga" type="button">Provala sulla scena</button></div></div></li>`;
}).join('');
$$('.pezzo').forEach((li) => {
  const id = li.dataset.id; let ac = MONTATURE[id].acetato; const posa = $('.posa', li);
  li.addEventListener('change', (e) => { ac = e.target.value; vesti(li, { acetato: ac }); if (!reducedMotion) gsap.fromTo($('.oc', li), { rotate: -3, y: -10 }, { rotate: 0, y: 0, duration: 0.8, ease: 'elastic.out(1,.5)' }); stanghette(); });
  $('button', li).addEventListener('click', () => { indossa(id, ac, MONTATURE[id].lente); });
  if (!isMobile && !reducedMotion) {
    const rx = gsap.quickTo(posa, 'rotationY', { duration: 0.5 }), ry = gsap.quickTo(posa, 'rotationX', { duration: 0.5 }); gsap.set(posa, { transformPerspective: 900 });
    posa.addEventListener('pointermove', (e) => { const b = posa.getBoundingClientRect(); rx(((e.clientX - b.left) / b.width - 0.5) * 16); ry(-((e.clientY - b.top) / b.height - 0.5) * 14); });
    posa.addEventListener('pointerleave', () => { rx(0); ry(0); });
  }
});
function indossa(id, ac, le) {
  stato.montatura = id; stato.acetato = ac; if (scena) scena.montatura(id, ac, tracciati[id]);
  if (le) mettiLente(le); vai('#prova-lenti');
}

/* ---------- vetri: i sei colori ---------- */
$('#vetri').innerHTML = Object.keys(LENTI).map((k) => `<li><button type="button" data-k="${k}"><span class="tondo tondo--${k}" style="--t:${tondo(k)}"></span><span class="vetri__t"><b>${LENTI[k].nome}</b><span>${TESTI[k]}</span><i>Indossala</i></span></button></li>`).join('');
$('#vetri').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { mettiLente(b.dataset.k); vai('#prova-lenti'); } });

/* ---------- forme e viso ---------- */
const viso = creaViso($('#ritratto')); const fv = { viso: 'tondo', intento: 'contrasto', id: 'ginestra' };
const dilloForma = () => { const v = VISI[fv.viso][fv.intento].map((k) => MONTATURE[k].nome); $('#formeDice').innerHTML = `Prova <b>${v[0]}</b> o <b>${v[1]}</b>.`; };
const mettiForma = (id) => { fv.id = id; viso.occhiali(id, { acetato: MONTATURE[id].acetato, lente: MONTATURE[id].lente }); $$('#miniForme button').forEach((b) => { b.setAttribute('aria-pressed', b.dataset.k === id); b.classList.toggle('consiglio', VISI[fv.viso][fv.intento].includes(b.dataset.k)); }); };
radio($('#visi'), 'viso', VISI, fv.viso, (k) => `<span>${VISI[k].nome}</span>`, (k) => { fv.viso = k; viso.viso(k); dilloForma(); mettiForma(VISI[k][fv.intento][0]); });
radio($('#intento'), 'intento', { contrasto: 1, affine: 1 }, 'contrasto', (k) => `<span>${k === 'contrasto' ? 'fa contrasto' : 'riprende le linee'}</span>`, (k) => { fv.intento = k; dilloForma(); mettiForma(VISI[fv.viso][k][0]); });
$('#miniForme').innerHTML = Object.keys(MONTATURE).map((k) => `<button type="button" data-k="${k}"><svg viewBox="20 10 560 226" aria-hidden="true"><path fill-rule="evenodd" d="${tracciati[k].corpo}${tracciati[k].dx}${tracciati[k].sx}"/></svg><span>${MONTATURE[k].nome}</span></button>`).join('');
$('#miniForme').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { mettiForma(b.dataset.k); stanghette(); } });
viso.viso('tondo', true); dilloForma(); mettiForma('ginestra');

/* ---------- negozio dimostrativo ---------- */
const pr = { m: 'meriggio', a: 'arancia', l: 'verde' };
const vista = (tutto) => { if (tutto) { const d = disegna(pr.m, { acetato: pr.a, lente: pr.l, titolo: 'La montatura scelta' }); $('#negVista').innerHTML = d.ombra + d.occhiale; } else vesti($('#negVista'), { acetato: pr.a, lente: pr.l }); $('#negNome').textContent = `${MONTATURE[pr.m].nome}, acetato ${ACETATI[pr.a].toLowerCase()}, lente ${LENTI[pr.l].nome.toLowerCase()}`; $('#modOk').textContent = ''; };
radio($('#fMont'), 'montatura', MONTATURE, pr.m, (k) => `<span>${MONTATURE[k].nome}</span>`, (k) => { pr.m = k; vista(true); });
radio($('#fAce'), 'acetato', ACETATI, pr.a, (k) => `<span title="${ACETATI[k]}" style="background-image:url(media/acetato/${k}.webp)"></span><em class="sr-only">${ACETATI[k]}</em>`, (k) => { pr.a = k; vista(); });
radio($('#fLen'), 'vetro', LENTI, pr.l, (k) => `<span title="${LENTI[k].nome}" class="vetrino" style="--v:${tondo(k)}" data-k="${k}"></span><em class="sr-only">${LENTI[k].nome}</em>`, (k) => { pr.l = k; vista(); });
vista(true);
$('#modulo').addEventListener('submit', (e) => { e.preventDefault(); const q = $('input[name=quando]:checked').value; $('#modOk').textContent = `Ecco la tua prova: ${$('#negNome').textContent}, ${q}. È una dimostrazione: nessuna prenotazione è partita.`; stanghette(); });

/* ---------- lavorazione: dalla lastra all'occhiale ---------- */
{
  const id = 'controra', c = tracciati[id], d = disegna(id, { acetato: 'tartaruga', lente: 'marrone' });
  const asta = 'M0 0H232C262 0 286 8 300 34C308 50 306 70 292 74C280 78 272 66 262 52C250 34 236 30 214 30H0Z';
  $('#banco').innerHTML = `<svg viewBox="0 0 900 620" role="img" aria-label="Dalla lastra di acetato all’occhiale finito, un passaggio alla volta">
<defs><clipPath id="lsC"><path id="lsP" clip-rule="evenodd" d=""/></clipPath><clipPath id="lsA"><path d="${asta}"/></clipPath><clipPath id="grC"><path clip-rule="evenodd" d="${c.corpo}${c.dx}${c.sx}"/></clipPath></defs>
<g class="ls"><g class="ls__om"><path fill="#7a4d10" fill-opacity=".42" fill-rule="evenodd"/></g><path class="ls__sp" fill="#4a240b" fill-rule="evenodd" transform="translate(0 13)"/><g clip-path="url(#lsC)"><image href="media/acetato/tartaruga.webp" x="60" y="70" width="780" height="494" preserveAspectRatio="xMidYMid slice"/></g><path class="ls__lu" fill="none" stroke="#ffe2a6" stroke-opacity=".7" stroke-width="2.5" d="M92 73H808"/></g>
<g class="frO"><g class="fr__om"></g></g>
<g class="as as--s"><g><path d="${asta}" fill="#4a240b" transform="translate(0 6)"/><g clip-path="url(#lsA)"><image href="media/acetato/tartaruga.webp" width="320" height="202" preserveAspectRatio="xMidYMid slice"/></g><path d="M14 15H226C250 15 268 26 280 44" fill="none" stroke="#f4e7c4" stroke-opacity=".75" stroke-width="3" stroke-linecap="round"/></g></g>
<g class="as as--d"><g><path d="${asta}" fill="#4a240b" transform="translate(0 6)"/><g clip-path="url(#lsA)"><image href="media/acetato/tartaruga.webp" width="320" height="202" preserveAspectRatio="xMidYMid slice"/></g><path d="M14 15H226C250 15 268 26 280 44" fill="none" stroke="#f4e7c4" stroke-opacity=".75" stroke-width="3" stroke-linecap="round"/></g></g>
<g class="fr"><g class="fr__oc"></g></g>
<g class="tg" fill="none"><path class="tg__a" stroke="#fff6dd" stroke-width="4" stroke-linecap="round" d="${c.corpo.split('Z')[0]}Z"/><path class="tg__b" stroke="#fff6dd" stroke-width="4" d="${c.dx}"/><path class="tg__c" stroke="#fff6dd" stroke-width="4" d="${c.sx}"/></g><g class="fresa"><circle r="20" fill="#fff6dd" fill-opacity=".35"/><circle r="9" fill="#fff6dd"/><circle r="3.500" fill="#e85d04"/></g>
<g class="cb"></g></svg>`;
  const b = $('#banco'), G = 'translate(120 160) scale(1.1)', X = (x) => +(x * 1.1 + 120).toFixed(1), Y = (y) => +(y * 1.1 + 160).toFixed(1);
  const sposta = (p) => p.replace(/(-?[\d.]+) (-?[\d.]+)/g, (m, x, y) => `${X(+x)} ${Y(+y)}`);
  const piena = 'M84 70H816Q840 70 840 94V526Q840 550 816 550H84Q60 550 60 526V94Q60 70 84 70Z', bucata = piena + sposta(c.corpo.split('Z')[0] + 'Z');
  const lastra = (p) => { $('#lsP').setAttribute('d', p); $('.ls__sp', b).setAttribute('d', p); $('.ls__om path', b).setAttribute('d', p); };
  lastra(piena);
   $('.tg', b).setAttribute('transform', G);
  $('.fr__om', b).innerHTML = d.ombra.replace('<svg', '<svg width="600" height="260"'); $('.fr__oc', b).innerHTML = d.occhiale.replace('<svg class="oc"', '<svg class="oc" width="600" height="260"');
  const fr = $('.fr', b), frO = $('.frO', b), lenti = $('.oc__lenti', fr), luce = $('.oc__luce', fr), aste = $('.oc__aste', fr), viti = $('.oc__viti', fr);
  let cb = ''; for (let i = 0; i < 46; i++) { const s = 7 + (i * 7 % 9); cb += `<rect width="${s}" height="${s}" rx="1.5" fill="${['#e9c98c', '#c99650', '#f4dfb0'][i % 3]}"/>`; } $('.cb', b).innerHTML = cb;
  const cubi = $$('.cb rect', b), tg = ['.tg__a', '.tg__b', '.tg__c'].map((q) => { const p = $(q, b); const L = p.getTotalLength(); p.style.strokeDasharray = L; return [p, L]; }), fresa = $('.fresa', b), LT = tg.reduce((s, t) => s + t[1], 0);
  const li = $$('#passi li'); let eraBucata = false, eraPasso = -1;
  const dis = (p) => {
    const n = Math.min(4, Math.floor(p * 5)); if (n !== eraPasso) { eraPasso = n; li.forEach((l, i) => { l.classList.toggle('ora', i === n); l.classList.toggle('dopo', i > n); }); }
    const taglio = tra(0.16, 0.34, p), via = mor(tra(0.35, 0.44, p)), luc = tra(0.44, 0.60, p), as = tra(0.61, 0.79, p), le = tra(0.80, 0.93, p);
    let r = taglio * LT, punta = null; tg.forEach(([q, L]) => { const k = lim(r, 0, L); q.style.strokeDashoffset = L - k; if (r > 0 && (r <= L || (q === tg[2][0]))) punta = q.getPointAtLength(k); r -= L; });
    fresa.style.opacity = taglio > 0 && taglio < 1 ? 1 : 0; if (punta) fresa.setAttribute('transform', `translate(${X(punta.x)} ${Y(punta.y)})`);
    $('.tg', b).style.opacity = 1 - tra(0.34, 0.37, p);
    const buc = p > 0.342; if (buc !== eraBucata) { eraBucata = buc; lastra(buc ? bucata : piena); }
    fr.style.opacity = frO.style.opacity = buc ? 1 : 0;
    const ls = $('.ls', b); ls.setAttribute('transform', `translate(${-via * 60} ${via * 760}) rotate(${-via * 14} 450 310)`); ls.style.opacity = via > 0.99 ? 0 : 1;
    const giro = Math.sin(luc * Math.PI); const tf = `translate(450 303) rotate(${giro * Math.sin(luc * 22) * 9}) scale(${1.1 + via * 0.32}) translate(-300 -130)`; fr.setAttribute('transform', tf); frO.setAttribute('transform', tf);
    $('.fr__om', b).setAttribute('transform', `translate(${via * 30} ${via * 34})`); $('.fr__om', b).style.opacity = via * 0.6; $('.oc-ombra__v', frO).style.opacity = le;
    luce.style.opacity = mix(0.12, 1, mor(tra(0.1, 0.95, luc)));
    cubi.forEach((q, i) => { const a = i * 2.4 + luc * 9 * (i % 2 ? 1 : 0.7), R = (150 + (i * 37) % 190) * (0.9 + 0.2 * Math.sin(i + luc * 14)); q.setAttribute('transform', `translate(${(450 + Math.cos(a) * R * 1.12).toFixed(1)} ${(303 + Math.sin(a) * R * 0.72).toFixed(1)}) rotate(${(i * 40 + luc * 700).toFixed(0)})`); q.style.opacity = Math.min(1, giro * 1.8); });
    const en = mor(tra(0, 0.5, as)), ch = mor(tra(0.5, 1, as));
    [['.as--s', -1], ['.as--d', 1]].forEach(([q, l]) => { const g = $(q, b); const x0 = 450 + l * mix(620, 306, en); g.setAttribute('transform', `translate(${mix(x0, 450 + l * 318, ch)} ${mix(mix(420, 196, en), 206, ch)}) scale(${-l * mix(1.3, 0.06, ch)} 1.3)`); g.style.opacity = as <= 0 ? 0 : 1 - tra(0.86, 1, as); });
    aste.style.opacity = tra(0.8, 1, as); viti.style.opacity = tra(0.55, 0.8, as);
    lenti.style.opacity = tra(0, 0.25, le); lenti.setAttribute('transform', `translate(0 ${-(1 - mor(le)) * 190}) `);
  };
  dis(reducedMotion ? 0.99 : 0);
  if (reducedMotion) { li.forEach((l) => l.classList.add('ora')); $('#lavorazione').classList.add('fermo'); }
  else ScrollTrigger.create({ trigger: '#lavorazione', start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: (s) => dis(s.progress) });
}

/* ---------- il sole gira: le ombre degli occhiali seguono lo scroll ---------- */
if (!reducedMotion) {
  gsap.fromTo('#parete', { '--ox': 7, '--oy': 13 }, { '--ox': -8, '--oy': 19, ease: 'none', scrollTrigger: { trigger: '#parete', start: 'top bottom', end: 'bottom top', scrub: true } });
  $$('.pezzo .posa').forEach((p) => gsap.from(p, { y: 90, rotate: -4, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: p, start: 'top 92%' } }));
  $$('.testata, .cura__testo li, .vetri li').forEach((p) => gsap.from(p, { y: 34, opacity: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: p, start: 'top 90%' } }));
  gsap.from('.fasce li', { yPercent: 22, opacity: 0, stagger: 0.08, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '#fasce', start: 'top 82%' } });
  gsap.fromTo('.cura img', { scale: 1.16 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.cura', start: 'top bottom', end: 'bottom top', scrub: true } });
}

/* ---------- finale: le lentiggini diventano un paio di occhiali ---------- */
{
  const cv = $('#puntini'), x = cv.getContext('2d'), pt = []; let W = 0, H = 0, vis = false, p = 0; const dp = Math.min(devicePixelRatio || 1, 1.5), mu = { x: -999, y: -999 };
  const prova = document.createElementNS('http://www.w3.org/2000/svg', 'path'); const t = tracciati.meriggio;
  [[t.corpo.split('Z')[0] + 'Z', isMobile ? 90 : 150], [t.dx, isMobile ? 50 : 80], [t.sx, isMobile ? 50 : 80]].forEach(([d, n]) => { prova.setAttribute('d', d); const L = prova.getTotalLength(); for (let i = 0; i < n; i++) { const q = prova.getPointAtLength(L * i / n); pt.push({ tx: q.x, ty: q.y, a: Math.random(), b: Math.random(), r: 1.6 + Math.random() * 3.2, dx: 0, dy: 0 }); } });
  const mis = () => { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dp; cv.height = H * dp; };
  const dis = () => {
    x.setTransform(dp, 0, 0, dp, 0, 0); x.clearRect(0, 0, W, H); x.fillStyle = '#7a2600'; const top = $('.fondo__segno').offsetTop, S = Math.min(W * 0.82 / 600, (top - 40) / 205), k = mor(p);
    for (const o of pt) { const ax = o.a * W, ay = o.b * H, bx = W / 2 + (o.tx - 300) * S, by = top * 0.5 + 12 + (o.ty - 122) * S; const kk = mor(lim(k * 1.5 - o.a * 0.5)); let X = mix(ax, bx, kk), Y = mix(ay, by, kk); const vx = X + o.dx - mu.x, vy = Y + o.dy - mu.y, d = Math.hypot(vx, vy); if (d < 90) { o.dx += vx / d * (90 - d) * 0.12; o.dy += vy / d * (90 - d) * 0.12; } o.dx *= 0.88; o.dy *= 0.88; x.beginPath(); x.arc(X + o.dx, Y + o.dy, o.r * (W < 700 ? 0.7 : 1), 0, 6.3); x.fill(); }
  };
  mis(); addEventListener('resize', () => { mis(); dis(); }); if (reducedMotion) { p = 1; dis(); }
  else {
    new IntersectionObserver((e) => { vis = e[0].isIntersecting; }).observe(cv);
    ScrollTrigger.create({ trigger: '#fondo', start: 'top 85%', end: 'bottom bottom', scrub: true, onUpdate: (s) => { p = s.progress; } });
    $('#fondo').addEventListener('pointermove', (e) => { const b = cv.getBoundingClientRect(); mu.x = e.clientX - b.left; mu.y = e.clientY - b.top; }); $('#fondo').addEventListener('pointerleave', () => { mu.x = mu.y = -999; });
    gsap.ticker.add(() => { if (vis) dis(); });
  }
}

/* ---------- la scena ---------- */
const sez = $('#inizio'), fissa = $('#fissa'), video = $('#video'), apertura = $('#apertura'), quadro = $('#quadro'), presa = $('#presa'), volano = $('#volano');
if (stretto) { video.width = 810; video.height = 1080; }
// luminanza della parete dietro al titolo, un valore ogni 12 fotogrammi: decide se il testo è chiaro o scuro
const LUM = stretto ? [0.16, 0.13, 0.14, 0.16, 0.21, 0.36, 0.52, 0.62, 0.67, 0.63, 0.58, 0.48, 0.24, 0.17, 0.17, 0.32, 0.48] : [0.18, 0.15, 0.15, 0.18, 0.28, 0.43, 0.56, 0.66, 0.71, 0.67, 0.63, 0.54, 0.33, 0.21, 0.22, 0.39, 0.54];
const lum = (t) => { const f = lim(t * 24 / 12, 0, 15.99), i = Math.floor(f); return mix(LUM[i], LUM[i + 1], f - i); };

async function avviaScena() {
  scena = await creaScena({ canvas: $('#gl'), video, poster: stretto ? 'media/hero-mobile-poster.jpg' : 'media/hero-poster.jpg', stretto });
  scena.lente(stato.lente, true); scena.lente(stato.lente, true);
  await scena.montatura(stato.montatura, stato.acetato, tracciati[stato.montatura]);
  const u = scena.u, V = scena.VOLANO; let W = 0, H = 0, vivo = true, prog = 0, T = 0, tv = 0;
  // posizione delle lenti sospese: x, y (0..1), raggio, inclinazione, schiacciamento, profondità
  const POS = stretto ? [[0.85, 0.455, 0.105, 0.5, 0.86, 1.2], [0.14, 0.475, 0.075, -0.5, 0.78, 0.7], [0.80, 0.885, 0.115, 0.3, 0.9, 1.6], [0.17, 0.80, 0.07, -0.7, 0.72, 0.9]]
    : [[0.095, 0.36, 0.115, -0.5, 0.84, 1.3], [0.865, 0.30, 0.092, 0.55, 0.80, 0.9], [0.80, 0.66, 0.066, -0.35, 0.74, 0.6], [0.215, 0.80, 0.082, 0.35, 0.78, 1.0], [0.955, 0.86, 0.125, 0.6, 0.86, 1.7]];
  volano.innerHTML = V.map((k) => `<button type="button" data-k="${k}"><span>Lente ${LENTI[k].nome.toLowerCase()}</span></button>`).join('');
  const bot = $$('button', volano); volano.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { mettiLente(b.dataset.k); vai('#prova-lenti'); } });
  const mis = () => { W = fissa.clientWidth; H = fissa.clientHeight; scena.dimensioni(W, H); }; mis(); addEventListener('resize', mis);
  new IntersectionObserver((e) => { vivo = e[0].isIntersecting; }).observe(fissa);
  ScrollTrigger.create({ trigger: sez, start: 'top top', end: 'bottom bottom', onUpdate: (s) => { prog = s.progress; }, onRefresh: (s) => { prog = s.progress; } });

  // gli occhiali seguono il puntatore, il dito o le frecce; da soli fanno un giro lento
  const oc = { x: 0.5, y: 0.52, tx: 0.5, ty: 0.52, vx: 0 }; let ultimo = -99, giro = 0; const pun = { x: 0, y: 0, sx: 0, sy: 0 };
  const punta = (cx, cy, dito) => { const b = fissa.getBoundingClientRect(); const x = (cx - b.left) / b.width, y = (cy - b.top - (dito ? 50 : 0)) / b.height; pun.x = x * 2 - 1; pun.y = y * 2 - 1; oc.tx = lim(x, 0.06, 0.94); oc.ty = lim(y, 0.16, 0.86); ultimo = T; giro = 0; };
  fissa.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch' && !e.target.closest('.quadro')) punta(e.clientX, e.clientY); });
  ['touchstart', 'touchmove'].forEach((n) => fissa.addEventListener(n, (e) => { if (!e.target.closest('.quadro')) punta(e.touches[0].clientX, e.touches[0].clientY, true); }, { passive: true }));
  presa.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-0.06, 0], ArrowRight: [0.06, 0], ArrowUp: [0, -0.07], ArrowDown: [0, 0.07] }[e.key]; if (!d) return; e.preventDefault(); oc.tx = lim(oc.tx + d[0], 0.06, 0.94); oc.ty = lim(oc.ty + d[1], 0.16, 0.86); ultimo = T; giro = 0; });
  $('#giro').addEventListener('click', () => { giro = 7; stanghette(); });
  let scuro = null, su = null, suonato = false;

  const passo = (dt) => {
    T += dt; const p = prog;
    // il video è sempre legato allo scroll: la luce va dal tramonto al pieno sole e torna
    const t = p < 0.34 ? mix(0, 4.3, p / 0.34) : mix(4.3, 8.4, tra(0.34, 0.86, p)); tv += (t - tv) * (reducedMotion ? 1 : 1 - Math.exp(-dt * 9));
    if (video.readyState >= 2 && !video.seeking && Math.abs(video.currentTime - tv) > 1 / 30) video.currentTime = tv;
    const sc = lum(tv) > 0.2; if (sc !== scuro) { scuro = sc; apertura.classList.toggle('scuro', sc); }
    const L = tra(0, 0.34, p), arr = mor(tra(0.13, 0.32, p)), zoom = Math.pow(tra(0.84, 0.985, p), 2.2), via = 1 - tra(0.04, 0.13, p);
    apertura.style.opacity = via; apertura.style.transform = `translate3d(0,${(1 - via) * -50}px,0)`; apertura.style.visibility = via < 0.01 ? 'hidden' : 'visible';
    const q = p > 0.28 && p < 0.845; if (q !== su) { su = q; quadro.classList.toggle('su', q); quadro.inert = !q; presa.classList.toggle('su', q); presa.tabIndex = q ? 0 : -1; if (q && !suonato) { suonato = true; stanghette(); } if (!q) suonato = p > 0.3; }
    pun.sx += (pun.x - pun.sx) * 0.05; pun.sy += (pun.y - pun.sy) * 0.05;
    u.uT.value = reducedMotion ? 3 : T; u.uAbb.value = mor(tra(0.10, 0.30, p)) * (1 - tra(0.93, 1, p) * 0.4); u.uPieno.value = mor(tra(0.915, 0.99, p));
    u.uSole.value.set(mix(0.62, -0.5, L) + 0.35 * Math.sin(p * 9) * tra(0.34, 0.5, p), 0.62);
    scena.inquadra(W, H, 1 + 0.10 * arr + 0.05 * tra(0.34, 0.86, p), stretto ? 0.18 * arr : 0);
    // lenti sospese
    const via2 = mor(tra(0.10, 0.27, p)); volano.style.visibility = via2 > 0.5 ? 'hidden' : 'visible'; const lato = stretto ? W : Math.min(W, H * 1.7);
    POS.forEach((P, i) => { const o = reducedMotion ? 0 : 1, f = P[5], es = 1 + via2 * 1.5 * f; let x = P[0] + (P[0] - 0.5) * via2 * 1.6 * f, y = P[1] + (P[1] - 0.5) * via2 * 1.2 * f - p * 0.5 * f;
      x = x * W + o * Math.sin(T * 0.42 + i * 1.9) * 10 * f - pun.sx * 16 * f; y = y * H + o * Math.cos(T * 0.52 + i * 2.3) * 13 * f - pun.sy * 11 * f; const R = P[2] * lato * es * (stretto ? 1 : 0.78);
      u.uDisco.value[i].set(x, y, R, 1 - tra(0.7, 1, via2)); u.uDInc.value[i].set(P[3] + o * Math.sin(T * 0.3 + i) * 0.14 + pun.sx * 0.1, P[4] + o * Math.sin(T * 0.47 + i * 1.3) * 0.07, 0);
      bot[i].style.transform = `translate3d(${x - R}px,${y - R}px,0)`; bot[i].style.width = bot[i].style.height = `${2 * R}px`; });
    // occhiali
    if (giro > 0) { giro = Math.max(0, giro - dt); const a = 1 - giro / 7; oc.tx = 0.5 + 0.38 * Math.sin(a * Math.PI * 4); oc.ty = 0.5 + 0.2 * Math.sin(a * Math.PI * 6); if (giro === 0) { oc.tx = 0.5; oc.ty = 0.5; } }
    else if (T - ultimo > 5 && !reducedMotion) { oc.tx = 0.5 + (stretto ? 0.07 : 0.17) * Math.sin(T * 0.45); oc.ty = (stretto ? 0.40 : 0.45) + 0.06 * Math.sin(T * 0.8); }
    const m = 1 - Math.exp(-dt * 8), px = oc.x; oc.x += (oc.tx - oc.x) * m; oc.y += (oc.ty - oc.y) * m; oc.vx += ((oc.x - px) / Math.max(dt, 0.004) - oc.vx) * 0.12;
    const base = stretto ? W * 1.04 : Math.min(W * 0.74, H * 1.46), S = base * mix(0.62, 1, arr) * Math.pow(16, zoom), rot = mix(-0.34, 0, arr) + (oc.vx * 0.09 + (oc.x - 0.5) * 0.08) * (1 - zoom);
    let x = oc.x * W, y = mix(1.5, oc.y, arr) * H; // allo zoom la lente destra va al centro dello schermo
    const lx = (u.uCen.value.x - 300) / 600 * S, ly = (u.uCen.value.y - 130) / 600 * S; x = mix(x, W / 2 - lx, mor(tra(0.84, 0.93, p))); y = mix(y, H * 0.46 - ly, mor(tra(0.84, 0.93, p)));
    u.uOcc.value.set(x, y, S, rot); u.uOccA.value = arr > 0.001 ? 1 : 0;
    if (u.uVia.value < 1.3) u.uVia.value = Math.min(1.3, u.uVia.value + dt * 2.2);
  };
  passo(0.016); scena.disegna();
  video.addEventListener('loadeddata', () => scena.video()); video.addEventListener('seeked', () => scena.video());
  video.src = stretto ? 'media/hero-mobile.mp4' : 'media/hero.mp4';
  // iOS mostra i fotogrammi solo dopo un avvio dentro un gesto
  addEventListener('touchend', () => { const r = video.play(); if (r) r.then(() => video.pause()).catch(() => {}); }, { once: true, passive: true });
  let prima = performance.now();
  gsap.ticker.add(() => { const n = performance.now(), dt = Math.min(0.06, (n - prima) / 1000); prima = n; if (!vivo || document.hidden) return; passo(dt); scena.disegna(); });
  document.documentElement.classList.add('gl-si');
}
function senzaGl() {
  document.documentElement.classList.add('no-webgl'); quadro.classList.add('su');
  const vesti2 = () => { fissa.style.setProperty('--velo', LENTI[stato.lente].hex); }; vesti2(); $('#scelte').addEventListener('change', vesti2); scena = null;
}
if (webglAvailable()) conta(avviaScena().catch((e) => { console.warn('Scena non disponibile', e); senzaGl(); })); else senzaGl();
mettiLente(stato.lente, { suona: false });
conta(document.fonts ? document.fonts.ready : 0); conta(webglAvailable() ? new Promise((r) => setTimeout(r, 250)).then(() => mediaReady(video)) : 0);
$$('#parete image').slice(0, 4).forEach((i) => conta(new Promise((r) => { const m = new Image(); m.onload = m.onerror = r; m.src = i.getAttribute('href'); })));

boot(passi, { onReady() {
  lenis = smoothScroll();
  if (reducedMotion) { attesa.remove(); return; }
  const tl = gsap.timeline({ onComplete: () => attesa.remove() });
  tl.to('#attesaPunti circle', { scale: 0, transformOrigin: '50% 50%', x: () => gsap.utils.random(-200, 200), y: () => gsap.utils.random(-140, 140), duration: 0.7, stagger: 0.006, ease: 'power2.in' }, 0.15)
    .to(attesa, { clipPath: 'circle(0% at 50% 50%)', duration: 0.9, ease: 'power3.inOut' }, 0.45)
    .from('#titolo', { y: 40, opacity: 0, duration: 0.9, ease: 'power3.out' }, 0.75).from('.apertura__az', { y: 26, opacity: 0, duration: 0.8, ease: 'power3.out' }, 0.95);
} });
if (/[?&]debug/.test(location.search)) window.__s = { stato, get scena() { return scena; }, indossa };
