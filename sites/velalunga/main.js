import { gsap, ScrollTrigger, reducedMotion, isMobile, webglAvailable, smoothScroll, boot, mediaReady } from './_shared/engine/core.js';
import { avviaHero } from './hero.js';
import { avviaTimone, ANDATURE } from './timone.js';
import { MAPPE } from './mappe.js';
import { ROTTE, CABINE } from './dati.js';
import { pianta, mini } from './pianta.js';
import { svg as bandiera } from './bandiere.js';

const $ = (s, a = document) => a.querySelector(s), $$ = (s, a = document) => [...a.querySelectorAll(s)];
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), virg = (n, d = 1) => n.toFixed(d).replace('.', ',');
const gl = webglAvailable(); if (!gl) document.documentElement.classList.add('no-webgl');
const lenis = smoothScroll();
const vai = (y) => (lenis ? lenis.scrollTo(y, { duration: 1.1 }) : window.scrollTo(0, y));
const scelta = { rotta: 'eolie', cabina: 'prua' };

/* ---------- testata e menu ---------- */
const testa = $('.testa'), cassetto = $('#cassetto'), menu = $('.menu');
const apri = (v) => { cassetto.hidden = !v; menu.setAttribute('aria-expanded', v); menu.textContent = v ? 'Chiudi' : 'Menu'; testa.classList.toggle('is-piena', v || scrollY > soglia); lenis && (v ? lenis.stop() : lenis.start()); };
let soglia = 0, ultimoY = 0;
menu.addEventListener('click', () => apri(cassetto.hidden));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !cassetto.hidden) { apri(false); menu.focus(); } });
$$('a', cassetto).forEach((a) => a.addEventListener('click', () => apri(false)));

/* ---------- 1. inizio: video in scrub, elementi che fluttuano, vela che chiude ---------- */
const sez = $('#inizio'), video = $('.inizio__video'), fermoH = $('.inizio__fermo');
video.src = isMobile ? 'media/hero-mobile.mp4' : 'media/hero.mp4';
let volo = null;
if (gl) { try { volo = avviaHero({ canvas: $('.inizio__volo'), video, poster: isMobile ? 'media/hero-mobile-poster.jpg' : 'media/hero-poster.jpg', stretto: isMobile, fermo: reducedMotion }); } catch (e) { $('.inizio__volo').remove(); } }
let pIn = 0, inVista = true, tIdle = 0;
video.addEventListener('loadeddata', () => { if (!reducedMotion) video.classList.add('is-su'); });
new IntersectionObserver(([e]) => { inVista = e.isIntersecting; volo?.visibile(inVista); }).observe(fermoH);
if (!reducedMotion) {
  const testo = $('.inizio__testo'), vela = $('.inizio__vela');
  ScrollTrigger.create({ trigger: sez, start: 'top top', end: 'bottom bottom', onUpdate: (s) => { pIn = s.progress; } });
  let ps = 0;
  gsap.ticker.add((t, ms) => {
    if (!inVista) return; ps += (pIn - ps) * Math.min(1, ms * 0.009);
    tIdle += Math.min(ms, 50) / 1000 * (1 - cl(ps * 12));
    volo?.progresso(ps);
    if (video.readyState >= 2 && !video.seeking) { const d = video.duration - 0.08, fermo = 0.55 * (1 - Math.cos(tIdle * 0.5)), v = fermo + (d - fermo) * cl(ps / 0.8); if (Math.abs(v - video.currentTime) > 1 / 26) video.currentTime = v; }
    const u = cl((ps - 0.16) / 0.2); testo.style.opacity = 1 - u; testo.style.transform = `translate3d(0,${-u * 60}px,0)`; testo.style.visibility = u > 0.98 ? 'hidden' : 'visible';
    const w = cl((ps - 0.56) / 0.27), e = w * w * (3 - 2 * w); vela.style.transform = `translate3d(${55.500 - e * 105.500}%,0,0)`;
  });
} else ScrollTrigger.create({ trigger: sez, start: 'top top', end: 'bottom top' });

/* ---------- 3. timone ---------- */
const sezT = $('#timone'), quadro = $('.quadro');
const SETT = [['contro', -40, 40, ''], ['bolina', 40, 75, 'bolina'], ['traverso', 75, 105, 'traverso'], ['lasco', 105, 160, 'lasco'], ['poppa', 160, 200, 'poppa'], ['lasco', 200, 255, 'lasco'], ['traverso', 255, 285, 'traverso'], ['bolina', 285, 320, 'bolina']];
const pol = (a, r) => [Math.sin((a * Math.PI) / 180) * r, -Math.cos((a * Math.PI) / 180) * r].map((v) => v.toFixed(1)).join(' ');
$('.rosa').setAttribute('viewBox', isMobile ? '-86 -112 172 192' : '-138 -112 276 208');
$('.rosa').innerHTML = SETT.map(([k, a, b, n]) => { const m = (a + b) / 2, R = 78, r = 54, x = +pol(m, 88).split(' ')[0], y = +pol(m, 88).split(' ')[1];
  return `<path class="sett${k === 'contro' ? ' no' : ''}" data-k="${k}" d="M${pol(a, R)}A${R} ${R} 0 0 1 ${pol(b, R)}L${pol(b, r)}A${r} ${r} 0 0 0 ${pol(a, r)}Z"/>${n && !isMobile ? `<text x="${x}" y="${y + (k === 'poppa' ? 8 : 4)}" style="text-anchor:${k === 'poppa' ? 'middle' : x > 0 ? 'start' : 'end'}">${n}</text>` : ''}`; }).join('')
  + `<text x="0" y="-100">vento</text><path d="M0 -95V-83M-5 -89L0 -82L5 -89" fill="none" stroke="#06303d" stroke-width="1.8"/><g id="isoM"><circle cx="0" cy="-66" r="6" fill="#06303d" stroke="#f8fafa" stroke-width="2"/></g><g id="barM"><path d="M0 -46C10 -28 14 -6 11 30H-11C-14 -6 -10 -28 0 -46Z" fill="#fff" stroke="#06303d" stroke-width="2"/><path id="velM" d="M0 -14Q-7 4 0 26" fill="none" stroke="#ff5b1f" stroke-width="3" stroke-linecap="round"/></g>`;
const el = { and: $('#and'), t: $('#andT'), n: $('#nodi'), d: $('#dist'), bar: $('#barM'), iso: $('#isoM'), vel: $('#velM'), inv: $('#invito'), sk: $('#skipper') };
let chiave = '', tim = null, onda = null, preso = false, ultimaV = -1;
function stato(s) {
  if (s.chiave !== chiave) { chiave = s.chiave; el.and.textContent = ANDATURE[chiave][0]; el.t.textContent = ANDATURE[chiave][1]; $$('.sett').forEach((p) => p.classList.toggle('on', p.dataset.k === chiave)); }
  const v = virg(s.nodi); if (v !== ultimaV) { el.n.textContent = v; ultimaV = v; }
  const verso = Math.abs(s.rilev) < 9 ? 'di prua' : Math.abs(s.rilev) > 135 ? 'alle spalle' : s.rilev > 0 ? 'a dritta' : 'a sinistra', dd = `${virg(Math.max(0, s.dist - 560) / 1852 * 3, 1)} miglia, ${verso}`; if (el.d.textContent !== dd) el.d.textContent = dd;
  el.bar.setAttribute('transform', `rotate(${s.prua.toFixed(1)})`); el.iso.setAttribute('transform', `rotate(${(s.prua + s.rilev).toFixed(1)})`);
  if (tim) { const b = tim.S.boma, x = -Math.sin(b) * -40, y = -14 + Math.cos(b) * 40, q = Math.sign(b) * 7 * tim.S.pienoR; el.vel.setAttribute('d', `M0 -14Q${(x / 2 + Math.cos(b) * q).toFixed(1)} ${(-14 + (y + 14) / 2 - Math.abs(Math.sin(b)) * Math.abs(q)).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`); }
  if (onda) { const A = window.w3dAudio, m = A?.on && preso && inT ? 0.10 + 0.32 * cl(s.nodi / 8.5) : 0; onda.volume += (m - onda.volume) * 0.12; if (m && onda.paused) onda.play().catch(() => {}); if (!m && onda.volume < 0.01 && !onda.paused) onda.pause(); }
}
let inT = false;
if (gl) {
  let fatto = false;
  const crea = () => { if (fatto) return; fatto = true;
    try {
      tim = avviaTimone({ sezione: sezT, canvas: $('#gl'), zona: $('#zona'), leggero: isMobile, fermo: reducedMotion, carta: MAPPE.eolie.coste, onStato: stato,
        onPresa: () => { if (tim && reducedMotion) tim.sveglia(); if (!preso) { preso = true; onda = new Audio('media/sfx-vela.mp3'); onda.loop = true; onda.volume = 0; } el.inv.textContent = 'Il timone è tuo. Tieni la barca fuori dallo spicchio arancione e punta l’isola, il punto scuro sul quadrante.'; el.sk.hidden = false; },
        onArrivo: (mio) => { quadro.classList.add('is-fine'); $('#fine').hidden = false; $('#fineT').textContent = mio ? 'L’hai portata tu fin qui. Adesso scegli un’isola con un nome.' : 'Ti ha portato lo skipper, come in vacanza. Vuoi provare tu?'; $('#riparti').textContent = mio ? 'Riparti' : 'Provo io'; } });
      window.__timone = tim; ent();
    } catch (e) { console.warn('Scena 3D non disponibile', e.message); document.documentElement.classList.add('no-webgl'); }
  };
  const ent = () => { if (!tim) return; const r = sezT.getBoundingClientRect(); tim.entrata(reducedMotion ? 1 : cl(1 - r.top / innerHeight * 0.92)); };
  new IntersectionObserver(([e]) => { inT = e.isIntersecting; if (!inT && onda) { onda.volume = 0; onda.pause(); } }).observe(sezT);
  // la scena si prepara appena la pagina e' tranquilla, comunque prima di arrivarci
  addEventListener('load', () => setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(crea, { timeout: 2500 }) : crea()), 1600));
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { crea(); o.disconnect(); } }, { rootMargin: '120% 0px' }).observe(sezT);
  addEventListener('scroll', ent, { passive: true });
  $('#riparti').addEventListener('click', () => { quadro.classList.remove('is-fine'); $('#fine').hidden = true; tim.riparti(); tim.sveglia(); });
  el.sk.addEventListener('click', () => { tim.skipper(); el.inv.textContent = 'Lo skipper è al timone e punta l’isola. Riprendilo quando vuoi: trascina la ruota.'; });
  $$('.barra').forEach((b) => { const d = +b.dataset.dir, su = () => { b.classList.remove('is-giu'); tim?.tasto(d, false); }, gi = () => { b.classList.add('is-giu'); tim?.tasto(d, true); };
    b.addEventListener('pointerdown', gi); ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach((n) => b.addEventListener(n, su));
    b.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); gi(); } }); b.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') su(); }); b.addEventListener('contextmenu', (e) => e.preventDefault()); });
}

/* ---------- 4. rotte: carta nautica e diario ---------- */
const carta = $('#carta'), sezR = $('#itinerari'), giorni = $('#giorni'), schede = $('.schede');
let rot = null, attivo = -1;
const NS = (s) => s;
function disegnaCarta(k) {
  const M = MAPPE[k], R = ROTTE[k], [x0, y0, x1, y1] = M.bb, W = carta.clientWidth, H = carta.clientHeight;
  const pan = $('.diario').getBoundingClientRect(), box = carta.getBoundingClientRect();
  const lib = isMobile ? [16, 74, W - 62, pan.top - box.top - 12] : [30, 96, pan.left - box.left - 26, H - 40], v = R.vista;
  const s = Math.min((lib[2] - lib[0]) / v[2], (lib[3] - lib[1]) / v[3]), tx = (lib[0] + lib[2]) / 2 - (v[0] + v[2] / 2) * s, ty = (lib[1] + lib[3]) / 2 - (v[1] + v[3] / 2) * s, f = (n) => (n / s).toFixed(2);
  const px = (lon) => ((lon - x0) / (x1 - x0)) * M.w, py = (lat) => ((y1 - lat) / (y1 - y0)) * M.h, gr = [], et = [];
  const gradi = (g, l) => { const d = Math.floor(g + 1e-6), m = Math.round((g - d) * 60); return `${d}°${String(m).padStart(2, '0')}′ ${l}`; };
  for (let g = Math.ceil((x0 - 1) * 6) / 6; g < x1 + 1; g += 1 / 6) { gr.push(`M${px(g).toFixed(1)} -900V1900`); const X = px(g) * s + tx; if (!isMobile && X > 90 && X < lib[2] - 30) et.push(`<text class="nl" x="${f(X + 5 - tx)}" y="${f(H - 12 - ty)}" font-size="${f(14)}">${gradi(g, 'E')}</text>`); }
  for (let g = Math.ceil((y0 - 1) * 6) / 6; g < y1 + 1; g += 1 / 6) { gr.push(`M-1300 ${py(g).toFixed(1)}H2500`); const Y = py(g) * s + ty; if (!isMobile && Y > 100 && Y < H - 60) et.push(`<text class="nl" x="${f(10 - tx)}" y="${f(Y - 5 - ty)}" font-size="${f(14)}">${gradi(g, 'N')}</text>`); }
  const nomi = Object.entries(M.porti).map(([n, [x, y]]) => { const sx = ['Vulcano', 'Marettimo', 'Capraia'].includes(n) ? 1 : ['Salina', 'Marciana Marina', 'Lipari'].includes(n) ? -1 : 1, su = n === 'Salina' ? -38 : ['Portoferraio', 'Levanzo', 'Marciana Marina'].includes(n) ? -12 : n === 'Cala Azzurra' || n === 'Marina di Campo' ? 22 : 6; return `<circle class="porto" data-n="${n}" cx="${x}" cy="${y}" r="${f(5.5)}" vector-effect="non-scaling-stroke"/><text class="np" x="${(x + (sx * 12) / s).toFixed(1)}" y="${(y + su / s).toFixed(1)}" font-size="${f(isMobile ? 16 : 20)}" text-anchor="${sx > 0 ? 'start' : 'end'}">${n}</text>`; }).join('');
  const mig = 5 * M.mg, bx = (isMobile ? W - 24 - mig * s : 232), by = isMobile ? lib[3] + 2 : H - 52;
  carta.innerHTML = `<g transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)}) scale(${s.toFixed(4)})"><path class="f1" d="${M.coste}"/><path class="f2" d="${M.coste}"/><path class="f3" d="${M.coste}"/><path class="grata" d="${gr.join('')}"/><path class="terra" d="${M.coste}"/>
    ${R.cime.map(([q, n, x, y]) => `<g class="cima" transform="translate(${x} ${y}) scale(${f(1)})"><path d="M0 -6L6 5H-6Z"/>${isMobile ? '' : `<text x="0" y="19" font-size="13" text-anchor="middle" style="fill:#5d5031">${q}</text>`}</g>`).join('')}
    ${R.luoghi.map(([n, x, y]) => `<text class="nl" x="${x}" y="${y}" font-size="${f(isMobile ? 14 : 16)}" text-anchor="middle" ${n === n.toUpperCase() ? 'letter-spacing=".12em"' : ''}>${n}</text>`).join('')}
    <path class="via0" d="${M.tratte.map((t) => t.d).join('')}"/>${M.tratte.map((t) => `<path class="via" d="${t.d}"/>`).join('')}${nomi}
    ${isMobile ? '' : et.join('')}<g class="nave"><g transform="scale(${f(1)})"><circle r="17" fill="#ff5b1f" fill-opacity=".22"/><path d="M0 -14C5 -6 6 3 4.500 12H-4.500C-6 3 -5 -6 0 -14Z" fill="#ff5b1f" stroke="#06303d" stroke-width="1.6"/></g></g></g>
    <g transform="translate(${bx.toFixed(1)} ${by.toFixed(1)})" fill="none" stroke="#06303d" stroke-width="1.5"><path d="M0 -6V0H${(mig * s).toFixed(1)}V-6"/><text x="${((mig * s) / 2).toFixed(1)}" y="-6" font-size="15" text-anchor="middle" stroke="none">5 miglia</text></g>
    ${isMobile ? '' : `<g transform="translate(${lib[0] + 44} 152)" stroke="#06303d" stroke-width="1.2" fill="none"><circle r="26"/><path d="M0 -34L6 0L0 34L-6 0Z" fill="#f8fafa"/><path d="M0 -34L6 0H-6Z" fill="#06303d"/><path d="M-34 0H-26M26 0H34"/><text y="-39" font-size="16" text-anchor="middle" stroke="none" font-weight="500">N</text></g>`}`;
  const vie = $$('.via', carta), L = vie.map((p) => p.getTotalLength()); vie.forEach((p, i) => { p.style.strokeDasharray = `${L[i]} ${L[i] + 9}`; });
  // vector-effect tiene lo spessore, ma anche il tratteggio va in pixel di schermo
  vie.forEach((p, i) => { p.style.strokeDasharray = `${L[i] * s} ${L[i] * s + 9}`; });
  rot = { k, vie, L, s, nave: $('.nave', carta), dir: 0 };
}
function scegliRotta(k, disegna = true) {
  scelta.rotta = k; const R = ROTTE[k], M = MAPPE[k]; $$('button', schede).forEach((b) => { const o = b.dataset.k === k; b.setAttribute('aria-selected', o); b.tabIndex = o ? 0 : -1; });
  $('#rIntro').textContent = R.intro; attivo = -1;
  giorni.innerHTML = R.giorni.map(([g, n, t, l], i) => `<li><button type="button" data-i="${i}" aria-label="${g}, ${n}"><span>${isMobile ? g.slice(0, 3) : g}</span><b>${n}</b><small>${l == null ? '' : `${M.tratte[l].nm} miglia`}</small></button><div class="corpo"><p data-t="${n}${l == null ? '' : `, ${M.tratte[l].nm} miglia`}">${t}</p></div></li>`).join('');
  $$('button', giorni).forEach((b) => b.addEventListener('click', () => { const i = +b.dataset.i; if (reducedMotion) return giorno(i); const T = sezR.offsetTop, h = sezR.offsetHeight - innerHeight; vai(T + h * cl((i + 0.04) / 7.1, 0.001, 0.999)); }));
  if (disegna) { disegnaCarta(k); giorno(pR * 7.1, true); } if ($('#modulo').rotta) { $('#modulo').rotta.value = k; }
}
let pR = 0;
function giorno(f, subito) {
  if (!rot) return; const i = Math.min(7, Math.floor(f + 0.42)); f = Math.min(f, 6.999);
  if (i !== attivo) { attivo = i; $$('li', giorni).forEach((l, j) => { l.classList.toggle('on', j === i); $('button', l).setAttribute('aria-expanded', j === i); }); const n = ROTTE[rot.k].giorni[i][1]; $$('.porto', carta).forEach((c) => c.classList.toggle('on', c.dataset.n === n)); }
  const g = Math.floor(f), u = cl((f - g) / 0.9), leg = Math.min(g, 5), t = g > 5 ? 1 : u * u * (3 - 2 * u);
  rot.vie.forEach((p, j) => { const q = j < leg ? 1 : j === leg ? t : 0; p.style.strokeDashoffset = rot.L[j] * rot.s * (1 - q); p.style.visibility = q > 0.002 ? 'visible' : 'hidden'; });
  const p = rot.vie[leg], l = rot.L[leg] * t, a = p.getPointAtLength(l), b0 = p.getPointAtLength(Math.max(0, l - 4)), b1 = p.getPointAtLength(Math.min(rot.L[leg], l + 4)); let d = (Math.atan2(b1.x - b0.x, -(b1.y - b0.y)) * 180) / Math.PI; let e = d - rot.dir; e = ((e + 540) % 360) - 180; rot.dir += subito ? e : e * 0.35;
  rot.nave.setAttribute('transform', `translate(${a.x.toFixed(1)} ${a.y.toFixed(1)}) rotate(${rot.dir.toFixed(1)})`);
}
schede.innerHTML = Object.entries(ROTTE).map(([k, r]) => `<button type="button" role="tab" data-k="${k}">${isMobile ? r.nome.replace('Isole ', '').replace('Arcipelago Toscano', 'Toscana') : r.nome}</button>`).join('');
$$('button', schede).forEach((b, i, A) => { b.addEventListener('click', () => scegliRotta(b.dataset.k)); b.addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { const n = A[(i + d + A.length) % A.length]; n.focus(); scegliRotta(n.dataset.k); } }); });

/* ---------- 5. barca ---------- */
const svgP = $('#pianta'), cab = $('.cabine'); pianta(svgP, isMobile, CABINE);
cab.innerHTML = Object.entries(CABINE).map(([k, c]) => `<button type="button" role="radio" data-k="${k}">${c[0]}<span>${c[2]}</span></button>`).join('');
function scegliCabina(k) { scelta.cabina = k; $$('.cab', svgP).forEach((g) => { g.classList.toggle('on', g.dataset.k === k); g.setAttribute('aria-pressed', g.dataset.k === k); }); $$('button', cab).forEach((b) => { const o = b.dataset.k === k; b.setAttribute('aria-checked', o); b.tabIndex = o ? 0 : -1; }); $('#cNome').textContent = CABINE[k][0]; $('#cTesto').textContent = CABINE[k][1]; const m = $('#modulo'); if (m.cabina) m.cabina.value = k; }
$$('.cab', svgP).forEach((g) => { g.addEventListener('click', () => scegliCabina(g.dataset.k)); g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); scegliCabina(g.dataset.k); } }); });
$$('button', cab).forEach((b, i, A) => { b.addEventListener('click', () => scegliCabina(b.dataset.k)); b.addEventListener('keydown', (e) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); const n = A[(i + d + A.length) % A.length]; n.focus(); scegliCabina(n.dataset.k); } }); });
$$('.chi article').forEach((a) => a.insertAdjacentHTML('beforeend', mini(a.dataset.cab.split(' '))));

/* ---------- 8. borsa ---------- */
const COSE = ['Costume, meglio due', 'Crema solare', 'Cappello', 'Occhiali con laccetto', 'Scarpe con suola chiara', 'Giacca antivento', 'Una felpa per la sera', 'Asciugamano da mare', 'Medicine personali', 'Documento', 'Torcia frontale', 'Un libro'];
const lista = $('#lista'), conto = $('#conto'); lista.innerHTML = COSE.map((c) => `<li><button type="button" aria-pressed="false">${c}</button></li>`).join('');
const conta = () => { const n = $$('[aria-pressed=true]', lista).length; conto.textContent = n === 0 ? `Dodici cose, e la borsa è fatta.` : n === COSE.length ? 'Borsa pronta. Manca solo la data.' : n === 1 ? 'Una pronta, ne mancano undici.' : `${n} pronte, ${COSE.length - n === 1 ? 'ne manca una' : `ne mancano ${COSE.length - n}`}.`; };
$$('button', lista).forEach((b) => b.addEventListener('click', () => { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); conta(); })); conta();

/* ---------- 10. richiesta dimostrativa ---------- */
const mod = $('#modulo'), fmt = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
{ const oggi = Date.now(); let anno = new Date().getUTCFullYear(); if (Date.UTC(anno, 7, 28) < oggi) anno++; const o = []; for (let d = new Date(Date.UTC(anno, 4, 1)); d < Date.UTC(anno, 9, 1); d = new Date(+d + 864e5)) if (d.getUTCDay() === 6 && +d > oggi) o.push(d); mod.settimana.innerHTML = o.map((d, i) => `<option value="${d.toISOString().slice(0, 10)}"${i === Math.min(6, o.length - 1) ? ' selected' : ''}>sabato ${fmt.format(d)}</option>`).join(''); }
mod.rotta.innerHTML = Object.entries(ROTTE).map(([k, r]) => `<option value="${k}">${k === 'toscana' ? 'nell’Arcipelago Toscano' : k === 'eolie' ? 'alle Isole Eolie' : 'alle Isole Egadi'}</option>`).join('');
mod.persone.innerHTML = ['una persona', 'due persone', 'tre persone', 'quattro persone', 'cinque persone', 'sei persone', 'sette persone', 'otto persone'].map((t, i) => `<option value="${i + 1}"${i === 1 ? ' selected' : ''}>${t}</option>`).join('');
mod.cabina.innerHTML = Object.entries(CABINE).map(([k, c]) => `<option value="${k}">la ${c[0].toLowerCase()}</option>`).join('') + '<option value="tutta">tutta la barca</option>';
mod.cabina.addEventListener('change', () => { if (mod.cabina.value !== 'tutta') scegliCabina(mod.cabina.value); });
mod.persone.addEventListener('change', () => { if (+mod.persone.value > 2) mod.cabina.value = 'tutta'; });
mod.addEventListener('submit', (e) => { e.preventDefault(); const d = new Date(`${mod.settimana.value}T00:00:00Z`), f = new Date(+d + 7 * 864e5), R = ROTTE[mod.rotta.value], b = $('#biglietto'), tutta = mod.cabina.value === 'tutta', n = +mod.persone.value;
  const nota = !tutta && n > 2 ? ' In una cabina si dorme in due: per il vostro numero serve più di una cabina.' : '';
  b.innerHTML = `<div><strong>${R.nome}, dal ${fmt.format(d)} al ${fmt.format(f)}</strong><p>Imbarco e sbarco a ${R.da}. ${mod.persone.selectedOptions[0].text[0].toUpperCase()}${mod.persone.selectedOptions[0].text.slice(1)}, ${tutta ? 'tutta la barca' : CABINE[mod.cabina.value][0].toLowerCase()}.${nota}</p><p class="modulo__nota">Questa è una dimostrazione: la richiesta non è partita e nessun posto è stato bloccato.</p></div>${mini(tutta ? Object.keys(CABINE) : [mod.cabina.value])}`; b.hidden = false; b.focus({ preventScroll: true }); vai(b.getBoundingClientRect().top + scrollY - innerHeight * 0.45); ScrollTrigger.refresh(); });

/* ---------- piede ---------- */
$('#pavese').innerHTML = [...'VELALUNGA'].map((l) => `<span>${bandiera(l)}</span>`).join('');

/* ---------- movimento ---------- */
scegliRotta('eolie', false); scegliCabina('prua');
if (reducedMotion) { document.fonts.ready.then(() => { disegnaCarta('eolie'); giorno(6.9, true); }); pR = 6.9 / 7.1; }
else {
  ScrollTrigger.create({ trigger: sezR, start: 'top top', end: 'bottom bottom', onUpdate: (s) => { pR = s.progress; }, onRefresh: () => { disegnaCarta(scelta.rotta); attivo = -1; giorno(pR * 7.1, true); } });
  let gS = 0, ug = -1; gsap.ticker.add((_, ms) => { gS += (pR * 7.1 - gS) * Math.min(1, ms * 0.008); if (Math.abs(gS - ug) > 0.0008) { ug = gS; giorno(gS); } });
  $$('.foto img').forEach((i) => gsap.fromTo(i, { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: i.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
  $$('.ab--2, .ab--3').forEach((a) => gsap.fromTo(a, { y: 70 }, { y: -30, ease: 'none', scrollTrigger: { trigger: a, start: 'top bottom', end: 'bottom top', scrub: true } }));
  // scafo che si traccia, vele che entrano di lato: ogni sezione ha un solo gesto
  { const s = $('.scafo', svgP), l = s.getTotalLength(); gsap.fromTo(s, { strokeDasharray: l, strokeDashoffset: l }, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: svgP, start: 'top 92%', end: 'top 38%', scrub: 0.6 } }); gsap.from($$('.cab', svgP), { opacity: 0, duration: 0.6, stagger: 0.1, scrollTrigger: { trigger: svgP, start: 'top 62%' } }); }
  $$('.chi article').forEach((a) => gsap.from($('h3', a), { x: -40, opacity: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: a, start: 'top 86%' } }));
  gsap.from($$('li', lista), { y: 26, opacity: 0, duration: 0.6, stagger: 0.035, ease: 'power2.out', scrollTrigger: { trigger: lista, start: 'top 84%' } });
  $$('#pavese span').forEach((s, i) => gsap.fromTo(s, { rotation: -4, skewY: 3 }, { rotation: 4, skewY: -3, duration: 1.7 + (i % 3) * 0.2, delay: -i * 0.35, repeat: -1, yoyo: true, ease: 'sine.inOut' }));
  // la frase della settimana si accende parola per parola
  const fr = $('.settimana__frase'); fr.innerHTML = fr.textContent.split(' ').map((w) => `<span>${w}</span>`).join(' '); gsap.fromTo($$('span', fr), { opacity: 0.22 }, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: fr, start: 'top 82%', end: 'top 34%', scrub: 0.4 } });
}
const misT = () => { soglia = reducedMotion ? innerHeight * 0.6 : sez.offsetHeight - innerHeight * 1.12; }; misT(); addEventListener('resize', misT);
addEventListener('scroll', () => { const y = scrollY; if (cassetto.hidden) { testa.classList.toggle('is-piena', y > soglia); document.body.classList.toggle('is-oltre', y > 60); const imm = [sezT, sezR].some((s) => { const r = s.getBoundingClientRect(); return r.top < 40 && r.bottom > innerHeight * 0.6; }); testa.classList.toggle('is-via', !isMobile && y > ultimoY + 2 && y > soglia + 200 && !imm); } ultimoY = y; }, { passive: true });

/* ---------- avvio: la vela del loader si riempie con il caricamento vero ---------- */
const liv = $('.loader__liv'), att = [document.fonts.ready, mediaReady(video), new Promise((r) => { const i = $('.inizio__poster img'); i.complete ? r() : i.addEventListener('load', r, { once: true }); setTimeout(r, 4000); })]; let ok = 0;
att.forEach((p) => p.then(() => { liv.style.transform = `translateY(${112 - (++ok / att.length) * 112}px)`; }));
boot(att, { onReady: () => { if (!reducedMotion) gsap.from('.inizio__testo > *', { y: 34, opacity: 0, duration: 1.1, stagger: 0.1, ease: 'power3.out', delay: 0.15 }); } });
