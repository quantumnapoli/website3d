// FORNO CROSTANERA. Lo scroll porta dalla farina alla fetta. g: 0 apertura e farina, 1 impasto, 2 taglio, 3 forno, 4 pane cotto, 5 si spezza, 6 la fetta.
import { gsap, ScrollTrigger, smoothScroll, createPointer, isMobile, reducedMotion, clamp, span, lerp } from './_shared/engine/flat/index.js';
import { creaPane, TAGLI } from './pane.js';
import { PANI, CASA, GIORNI, TIENE } from './dati.js';

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], root = document.documentElement;
const params = new URLSearchParams(location.search), fermo = reducedMotion || params.has('fermo'), liscia = (t) => t * t * (3 - 2 * t);
const NF = 56, PESI = [1.15, 1.2, 1.5, 2.2, 1.3, 1.35, 1.2], TOT = PESI.reduce((a, b) => a + b, 0), carica = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(u); return r.blob(); };
const icona = (id) => `<svg viewBox="-1 -1 2 2" aria-hidden="true">${TAGLI[id].t.map((s) => `<path d="M${s.map((p) => p.map((v) => (v * 1.25).toFixed(2)).join(' ')).join('L')}"/>`).join('')}</svg>`;
const st = { g: 0, gv: 0, utente: false, taglio: 'croce', entra: 0 };
let P = null, lenis = null, aggiornaScontrino = () => {};

/* ---------- pezzi della pagina ---------- */
// bordo spezzato in cima alle sezioni, diverso per ognuna
$$('.strappo').forEach((el, n) => { const pt = []; let v = 30; const caso = (i) => Math.abs(Math.sin(i * 12.9898 + n * 78.2) * 43758.5453) % 1; for (let i = 0; i <= 120; i++) { v += (caso(i) - .5) * 15; v = Math.max(6, Math.min(56, v * .95 + 1.5)); pt.push(`${((i + (caso(i + 500) - .5) * .7) / 120 * 100).toFixed(2)}% ${(v + (caso(i + 900) - .5) * 9).toFixed(1)}px`); } pt[0] = pt[0].replace(/^\S+/, '0%'); pt[120] = pt[120].replace(/^\S+/, '100%'); el.style.setProperty('--bordo', `polygon(${pt.join(',')},100% 100%,0 100%)`); });

/* pani: sono tondi visti dall'alto, quindi si spostano rotolando */
const banco = $('#banco'), B = { v: 0, t: 0 }, foto = PANI.map((p) => { const i = new Image(p.w, p.h); i.src = `media/${p.img}.webp`; i.alt = p.nome; i.loading = 'lazy'; i.decoding = 'async'; banco.append(i); return i; });
PANI.forEach((p, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = p.nome; b.addEventListener('click', () => scegli(i)); $('#nomi').append(b); });
function posaBanco() {
  const W = banco.clientWidth, H = banco.clientHeight, L = Math.min(H * .98, W * .8), passo = W < 761 ? W * .78 : Math.min(W * .37, H * 1.32);
  foto.forEach((im, i) => { const d = i - B.v, a = Math.min(1, Math.abs(d)), s = lerp(1, .74, liscia(a)), l = L * (PANI[i].w / PANI[i].h > 1.2 ? 1.16 : 1); im.style.width = `${l}px`; im.style.height = `${l * PANI[i].h / PANI[i].w}px`; im.style.transform = `translate(-50%,-50%) translateX(${(d * passo).toFixed(1)}px) rotate(${(d * passo / (L * .5) * 57.3 * .62).toFixed(2)}deg) scale(${s.toFixed(3)})`; im.style.visibility = Math.abs(d * passo) > W / 2 + L ? 'hidden' : 'visible'; });
}
function scegli(i, subito) {
  i = clamp(i, 0, PANI.length - 1); B.t = i; const p = PANI[i]; [...$('#nomi').children].forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  $('#dNome').textContent = p.nome; $('#dDati').innerHTML = [['Farina', p.farina], ['Com’è', p.sapore], ['Con cosa', p.con], ['Pezzatura', p.peso]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  if (subito || fermo) { gsap.killTweensOf(B); B.v = i; posaBanco(); return; }
  gsap.to(B, { v: i, duration: .95, ease: 'power3.out', overwrite: true, onUpdate: posaBanco }); gsap.fromTo('#dNome', { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: .5, ease: 'power3.out' }); gsap.fromTo('#dDati > div', { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: .45, stagger: .05, ease: 'power2.out' });
}
banco.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); scegli(B.t + d); } });
{ let x0 = null, v0 = 0; const passo = () => (banco.clientWidth < 761 ? banco.clientWidth * .78 : banco.clientWidth * .37); banco.addEventListener('pointerdown', (e) => { x0 = e.clientX; v0 = B.v; gsap.killTweensOf(B); banco.setPointerCapture(e.pointerId); }); banco.addEventListener('pointermove', (e) => { if (x0 === null) return; B.v = clamp(v0 - (e.clientX - x0) / passo(), -.35, PANI.length - .65); posaBanco(); });
  const fine = (e) => { if (x0 === null) return; const d = e.clientX - x0; x0 = null; if (Math.abs(d) < 8 && e.type === 'pointerup') { const r = banco.getBoundingClientRect(), k = Math.round((e.clientX - r.left - r.width / 2) / passo()); scegli(B.t + k); } else { let i = Math.round(B.v); if (i === B.t && Math.abs(d) > 40) i -= Math.sign(d); scegli(i); } }; banco.addEventListener('pointerup', fine); banco.addEventListener('pointercancel', fine); }
$('#dPren').addEventListener('click', () => { $('#fPane').value = PANI[B.t].id; moduloCambia(); });

/* calendario: i pani del giorno arrivano sulla pala */
const pala = $('#pala'); let giorno = -1;
const figure = PANI.map((p) => { const f = document.createElement('figure'), i = new Image(p.w, p.h); i.src = `media/${p.img}.webp`; i.alt = ''; i.loading = 'lazy'; f.append(i); pala.append(f); f._x = -1; return f; });
GIORNI.forEach((g, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = g[0].toUpperCase() + g.slice(1); b.addEventListener('click', () => mostraGiorno(i)); $('#giorni').append(b); });
function mostraGiorno(n, subito) {
  giorno = n; [...$('#giorni').children].forEach((b, k) => b.setAttribute('aria-pressed', k === n)); const W = pala.clientWidth, H = pala.clientHeight, ci = PANI.map((p, i) => (p.giorni.includes(n) ? i : -1)).filter((i) => i >= 0), mob = W < 761 && innerHeight > innerWidth;
  const righe = mob ? [ci.slice(0, 2), ci.slice(2)] : [ci], hr = H / righe.length, posto = {}; righe.forEach((r, q) => { const asp = r.map((i) => (PANI[i].w / PANI[i].h > 1.2 ? 1.2 : 1)), tot = asp.reduce((a, b) => a + b, 0), l = Math.min(hr * .94, (W - 14 * (r.length - 1)) / tot, 460); let x = 0; const gap = r.length > 1 ? Math.min((W - l * tot) / (r.length - 1), l * .3) : 0; r.forEach((i, k) => { const w = l * asp[k], h = w * PANI[i].h / PANI[i].w; posto[i] = { x, y: q * hr + (hr - h) / 2, w }; x += w + gap; }); });
  figure.forEach((f, i) => { const d = posto[i]; if (d) { const nuovo = !f._on; f._on = true; f.style.bottom = 'auto'; f.style.top = 0; f.style.left = 0; gsap.set(f, { width: d.w, autoAlpha: 1 }); if (subito || fermo) gsap.set(f, { x: d.x, y: d.y, rotation: 0 }); else if (nuovo) gsap.fromTo(f, { x: W + 80, y: d.y, rotation: 320 }, { x: d.x, y: d.y, rotation: 0, duration: 1, ease: 'power3.out', delay: .05 * i, overwrite: true }); else gsap.to(f, { x: d.x, y: d.y, rotation: 0, duration: .8, ease: 'power3.inOut', overwrite: true }); } else if (f._on || subito) { f._on = false; if (subito || fermo) gsap.set(f, { autoAlpha: 0 }); else gsap.to(f, { x: -520, rotation: -260, duration: .7, ease: 'power2.in', overwrite: true, onComplete: () => gsap.set(f, { autoAlpha: 0 }) }); } });
  const nomi = ci.map((i) => PANI[i].nome); if (CASA.giorni.includes(n)) nomi.unshift('Crostanera'); $('#palaT').textContent = `${GIORNI[n][0].toUpperCase() + GIORNI[n].slice(1)}: ${nomi.join(', ')}.`;
}

/* quanto dura */
const conI = $('#conI'); function conserva() { const [n, t, k] = TIENE[+$('#giornoC').value]; $('#conN').textContent = n; $('#conP').textContent = t; $('#giornoC').setAttribute('aria-valuetext', n); gsap.to(conI, { '--k': k, duration: fermo ? 0 : .5, onUpdate() { const v = +gsap.getProperty(conI, '--k') || 0; conI.style.filter = `sepia(${(v * .5).toFixed(2)}) saturate(${(1 + v * .9).toFixed(2)}) brightness(${(1 - v * .42).toFixed(2)}) contrast(${(1 + v * .25).toFixed(2)})`; } }); if (!fermo) gsap.fromTo(conI, { rotate: -2.5 }, { rotate: 0, duration: .6, ease: 'back.out(2)' }); }
$('#giornoC').addEventListener('input', conserva);

/* prenotazione */
const selP = $('#fPane'); selP.innerHTML = [CASA, ...PANI].map((p) => `<option value="${p.id}">${p.nome}</option>`).join('');
$('#fTaglio').innerHTML = `<label id="lMio" hidden><input type="radio" name="taglio" value="mio"><span>Il tuo</span></label>` + Object.entries(TAGLI).map(([k, t]) => `<label><input type="radio" name="taglio" value="${k}"${k === 'croce' ? ' checked' : ''}><span>${icona(k)}${t.nome}</span></label>`).join('');
$('#fGiorno').innerHTML = GIORNI.map((g, i) => `<label><input type="radio" name="giorno" value="${i}"><span>${g[0].toUpperCase() + g.slice(1)}</span></label>`).join('');
const val = (n) => $(`#modulo input[name=${n}]:checked`)?.value; let segniMiei = null;
function moduloCambia() {
  const p = [CASA, ...PANI].find((x) => x.id === selP.value), casa = p === CASA; $('#cTaglio').hidden = !casa; $$('#fGiorno input').forEach((i) => { i.disabled = !p.giorni.includes(+i.value); if (i.disabled) i.checked = false; }); if (!val('giorno')) $(`#fGiorno input[value="${p.giorni[0]}"]`).checked = true;
  const mezza = p.id !== 'filone'; $('#fPeso input[value=mezza]').disabled = !mezza; if (!mezza) $('#fPeso input[value=intera]').checked = true;
  const t = val('taglio'), dati = [['Quanto', val('peso')], ['Fette', val('fette')], ['Ritiro', GIORNI[+val('giorno')]]]; if (casa) dati.unshift(['Taglio', t === 'mio' ? 'il tuo, disegnato a mano' : TAGLI[t].nome.toLowerCase()]); const n = $('#fNome').value.trim(); if (n) dati.push(['A nome di', n]);
  $('#scNome').textContent = casa ? 'Crostanera' : p.nome; const dl = $('#scDati'); dl.textContent = ''; for (const [a, b] of dati) { const d = document.createElement('div'), x = document.createElement('dt'), y = document.createElement('dd'); x.textContent = a; y.textContent = b; d.append(x, y); dl.append(d); }
  const im = $('#scFoto'); im.hidden = casa; $('#scPane').hidden = !casa; if (!casa) { im.src = `media/${p.img}.webp`; im.alt = p.nome; } else fotoTaglio(t === 'mio' ? segniMiei : TAGLI[t].t);
  $('#scontrino').classList.remove('fatto'); $('#scE').textContent = 'Anteprima'; $('#fNota').textContent = 'Modulo dimostrativo: non viene inviato nulla.';
}
aggiornaScontrino = moduloCambia;
function fotoTaglio(segni) {
  const c = $('#scPane'); if (!segni) return;
  if (P) { const prima = P.segni; P.metti(segni); P.foto(c); if (fermo) return; if (prima.length) P.metti(prima); else { P.rifai0(); st.auto = -1; } return; }
  const x = c.getContext('2d'), i = new Image(); i.onload = () => { x.clearRect(0, 0, 640, 640); x.drawImage(i, 0, 0, 640, 640); x.strokeStyle = '#d9b083'; x.lineWidth = 34; x.lineCap = x.lineJoin = 'round'; for (const s of segni) { x.beginPath(); s.forEach(([a, b], k) => x[k ? 'lineTo' : 'moveTo'](320 + a * 300, 320 + b * 300)); x.stroke(); } }; i.src = 'media/cotta.webp';
}
$('#modulo').addEventListener('input', moduloCambia); $('#modulo').addEventListener('change', moduloCambia);
$('#modulo').addEventListener('submit', (e) => { e.preventDefault(); const g = GIORNI[+val('giorno')]; $('#scontrino').classList.add('fatto'); $('#scE').textContent = `Prova riuscita: ti aspetterebbe ${g}`; $('#fNota').textContent = `È una dimostrazione: nessuna prenotazione è partita. In un sito vero la pagnotta sarebbe pronta ${g}.`;
  if (!fermo) gsap.fromTo('#scC', { y: -26, rotate: -3 }, { y: 0, rotate: 2.2, duration: .9, ease: 'elastic.out(1,.5)' }); if (innerWidth < 761) $('#scontrino').scrollIntoView({ behavior: fermo ? 'auto' : 'smooth', block: 'center' }); });

function avvioPagina() { scegli(0, true); mostraGiorno(1, true); conserva(); moduloCambia(); }
let larg = innerWidth; addEventListener('resize', () => { posaBanco(); if (innerWidth !== larg) { larg = innerWidth; mostraGiorno(giorno, true); } });

/* ---------- briciole dell'apertura: x, y, lato in vw/vh, profondità, sagoma ---------- */
const BRI = isMobile ? [[8, 47, 11, .7, 0], [82, 41, 7, .5, 1], [90, 62, 20, 1.5, 2], [-7, 70, 17, 1.2, 4], [22, 58, 6, .4, 3], [63, 38, 5, .3, 5], [50, 46, 4, .3, 2]]
  : [[35, 47, 3.2, .7, 0], [44, 34, 1.7, .4, 1], [90, 27, 4.4, 1, 2], [96, 52, 3.6, 1.1, 4], [30.5, 66, 1.6, .4, 3], [54, 38, 1.2, .3, 5], [73, 31, 2.4, .6, 0], [27, 52, 3.4, 1.1, 2], [63, 34, 1, .3, 4], [82, 36, 1.4, .4, 3], [33, 38, 1.1, .3, 5], [40, 60, 1.3, .35, 1], [97, 40, 2.2, .7, 5]];
const bric = BRI.map(([x, y, l, z, k]) => { const i = document.createElement('i'); i.style.cssText = `left:${x}%;top:${y}%;width:${l}vw;--k:${k};${z > 1.4 ? 'filter:blur(5px)' : z > 1 ? 'filter:blur(1.5px)' : ''}`; $('#bric').append(i); return i; });

if (fermo) {
  root.classList.remove('is-boot'); root.classList.add('fermo'); $('#serie').hidden = false; $('#vaiTaglio').hidden = true; creaPane($('#gl'), carica).then((p) => { P = p; avvioPagina(); }).catch(avvioPagina); avvioPagina();
} else avvia();

/* ---------- viaggio ---------- */
function pellicola() {
  const dir = `media/${isMobile ? 'p' : 'g'}/`, blob = new Array(NF), bmp = new Map(), corso = new Set(), raggio = isMobile ? 9 : 11; let qui = 0, avviata = null;
  const dec = (k) => { if (!blob[k] || bmp.has(k) || corso.has(k)) return; corso.add(k); createImageBitmap(blob[k]).then((b) => { corso.delete(k); if (Math.abs(k - qui) > raggio + 4) return b.close(); bmp.set(k, b); F.nuovo = true; }, () => corso.delete(k)); };
  const F = { nuovo: false, carica() { if (avviata) return avviata; const ord = []; for (const [a, p] of [[0, 8], [4, 8], [2, 4], [1, 2]]) for (let k = a; k < NF; k += p) ord.push(k); let j = 0; const uno = async () => { while (j < ord.length) { const k = ord[j++]; try { blob[k] = await carica(`${dir}${String(k).padStart(3, '0')}.webp`); if (Math.abs(k - qui) <= raggio) dec(k); } catch { /* resta il vicino */ } } }; return (avviata = Promise.all(Array.from({ length: 6 }, uno))); },
    ha: (k) => bmp.get(k), vicino(f) { let r = null, d = 99; for (const [k, b] of bmp) if (Math.abs(k - f) < d) { d = Math.abs(k - f); r = b; } return r; },
    punta(f) { qui = Math.round(f); for (let e = 0; e <= raggio; e++) { dec(qui + e); if (e) dec(qui - e); } for (const [k, b] of bmp) if (Math.abs(k - qui) > raggio + 4) { b.close(); bmp.delete(k); } } };
  return F;
}

async function avvia() {
  avvioPagina(); lenis = smoothScroll(); const pt = createPointer(), via = $('#viaggio'), FILM = pellicola();
  $$('.nome .r').forEach((r) => { r.innerHTML = [...r.textContent].map((l) => `<span class="l">${l}</span>`).join(''); });
  const daG = (g) => { let s = 0; const i = Math.min(6, Math.floor(g)); for (let k = 0; k < i; k++) s += PESI[k]; return (s + (g - i) * PESI[i]) / TOT; }, aG = (p) => { let s = p * TOT; for (let k = 0; k < 7; k++) { if (s <= PESI[k] || k === 6) return k + clamp(s / PESI[k]); s -= PESI[k]; } };
  const yDi = (g) => via.offsetTop + daG(g) * (via.offsetHeight - innerHeight); ScrollTrigger.create({ trigger: via, start: 'top top', end: 'bottom bottom', onUpdate: (s) => { st.g = aG(s.progress); }, onRefresh: (s) => { st.g = aG(s.progress); } });
  const vai = (g, d = 4) => { if (lenis) lenis.scrollTo(yDi(g), { duration: d, force: true, easing: (x) => (x < .5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2) }); else scrollTo({ top: yDi(g), behavior: 'smooth' }); }; $('#vaiTaglio').addEventListener('click', () => vai(2.3, 4.5));

  /* misure */
  let W, H, mob, pr, G = {}, FT = {}; const cvP = $('#gl'), cvF = $('#film'), cxF = cvF.getContext('2d'), cvN = $('#grani'), cxN = cvN.getContext('2d');
  function misura() {
    const s = $('#scena'); W = s.clientWidth; H = s.clientHeight; mob = W < 761 || H > W; pr = Math.min(devicePixelRatio || 1, isMobile ? 1.75 : 1.5); const d2 = Math.min(devicePixelRatio || 1, 2); cvF.width = Math.round(W * d2); cvF.height = Math.round(H * d2); cvN.width = W; cvN.height = H; P?.misura(Math.round(W * pr), Math.round(H * pr)); st.firma = '';
    G = mob ? { x: W / 2, y: H * .535, r: Math.min(W * .455, H * .235) } : { x: W * .7, y: H * .53, r: Math.min(H * .425, W * .265) };
    // la fetta: k0 riempie lo schermo di mollica, k1 mostra il pane tagliato
    const k0 = Math.max(W / 802, H / 446) * 1.14, k1 = mob ? W * 1.12 / 2481 : Math.min(W * .66 / 2481, H * .92 / 1660); FT = { k0, k1, cx0: 1112, cy0: 1432, cx1: 1575, cy1: 1030, sx1: mob ? W * .5 : W * .665, sy1: mob ? H * .62 : H * .53 };
  }
  misura(); addEventListener('resize', () => { misura(); ScrollTrigger.refresh(); });

  /* farina che cade */
  const NG = isMobile ? 420 : 1100, grani = Array.from({ length: NG }, () => ({ x: Math.random(), y: Math.random(), z: Math.random() ** 1.7, v: 0, f: Math.random() * 7 })), polv = document.createElement('canvas'); polv.width = polv.height = 64; { const c = polv.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.35, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }
  const tondo = document.createElement('canvas'); tondo.width = tondo.height = 12; { const c = tondo.getContext('2d'); c.fillStyle = '#fff'; c.arc(6, 6, 5.2, 0, 7); c.fill(); }
  function neve(t, dt, k) { cxN.clearRect(0, 0, W, H); if (k <= 0) return; cxN.fillStyle = '#fff'; const n = NG * k; for (let i = 0; i < n; i++) { const p = grani[i], s = .9 + p.z * 2.6; p.y += dt * (.16 + p.z * .62); if (p.y > 1.05) { p.y = -.05; p.x = Math.random(); } const x = (p.x + Math.sin(t * .9 + p.f) * .008 * (2 - p.z)) * W + pt.sx * 14 * p.z, y = p.y * H; if (p.z > .93) { const r = s * 3.2; cxN.globalAlpha = .85; cxN.drawImage(polv, x - r, y - r * 1.2, r * 2, r * 2.4); } else { cxN.globalAlpha = Math.min(1, .55 + p.z * .7); if (s > 1.6) cxN.drawImage(tondo, x, y, s, s); else cxN.fillRect(x, y, s, s); } } cxN.globalAlpha = 1; }

  /* pagnotta da incidere */
  try { P = await creaPane(cvP, carica); } catch (e) { console.warn('WebGL non disponibile', e.message); }
  const finto = new Image(); if (!P) { root.classList.add('senza-gl'); cvP.hidden = true; finto.alt = ''; finto.style.cssText = 'inset:auto;left:0;top:0;height:auto'; $('#mollica').after(finto); }
  function segna0() { $('.mouse').textContent = $('.dito').textContent = 'Scegli uno dei tagli pronti: lo ritrovi nella prenotazione.'; }
  const bottoni = Object.entries(TAGLI).map(([k, t]) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = icona(k) + t.nome; b.setAttribute('aria-pressed', 'false'); b.addEventListener('click', () => usa(k)); $('#tagli').append(b); return [k, b]; });
  const segna = () => { bottoni.forEach(([k, b]) => b.setAttribute('aria-pressed', st.utente && st.taglio === k)); $('#togli').disabled = !st.utente; $('#fraseTaglio').textContent = st.taglio === 'mio' ? 'Il pane si è aperto dove l’hai inciso. In negozio te la mettiamo da parte uguale.' : `Il pane si è aperto ${TAGLI[st.taglio].frase}. Se vuoi cambiarlo, torna su e incidine un altro.`; };
  const nelModulo = (v) => { $('#lMio').hidden = !segniMiei; const i = $(`#fTaglio input[value=${v}]`); if (i) i.checked = true; selP.value = 'crostanera'; aggiornaScontrino(); };
  const parte = (segni, p) => { const n = segni.length, out = []; segni.forEach((s, i) => { const q = clamp(p * n - i); if (q > .02) out.push(s.slice(0, Math.max(2, Math.ceil(q * (s.length - 1)) + 1))); }); return out; };
  function usa(k) { st.utente = true; st.taglio = k; if (!P) nelModulo(k); const a = { p: 0 }; gsap.killTweensOf(st, 'lama'); P && gsap.to(a, { p: 1, duration: .32 * TAGLI[k].t.length, ease: 'none', onUpdate: () => { if (st.taglio === k && st.utente) P.parziale(parte(TAGLI[k].t, a.p)); }, onComplete: () => { if (st.taglio === k && st.utente) { P.metti(TAGLI[k].t); nelModulo(k); } } }); segna(); $('#stato').textContent = `Taglio scelto: ${TAGLI[k].nome}`; }
  $('#togli').addEventListener('click', () => { st.utente = false; st.taglio = 'croce'; st.auto = -1; P?.metti([]); segna(); $('#stato').textContent = 'Tagli cancellati'; });
  if (P) P.rifai0 = () => P.metti([]); else segna0();
  { let on = false; const pos = (e) => { const r = cvP.getBoundingClientRect(); return [(e.clientX - r.left - G.x) / G.r, (e.clientY - r.top - G.y) / G.r]; }, dentro = ([x, y]) => x * x + y * y < .86;
    cvP.addEventListener('pointerdown', (e) => { const p = pos(e); if (!P || !dentro(p) || e.button > 0) return; if (!st.utente || st.taglio !== 'mio') P.metti([]); on = true; P.inizia(...p); cvP.setPointerCapture(e.pointerId); });
    cvP.addEventListener('pointermove', (e) => { const p = pos(e); if (!on) { cvP.style.cursor = dentro(p) ? 'crosshair' : 'default'; return; } const l = Math.hypot(...p), m = .88; P.segui(...(l > m ? p.map((v) => v / l * m) : p)); });
    const fine = (e) => { if (!on) return; on = false; const ok = P.posa(); if (ok) { st.utente = true; st.taglio = 'mio'; segniMiei = P.segni.map((s) => s.slice()); segna(); nelModulo('mio'); $('#stato').textContent = `Tagli sull’impasto: ${segniMiei.length}`; } else if (e.type === 'pointercancel' && st.utente && st.taglio !== 'mio') P.metti(TAGLI[st.taglio].t); else if (!st.utente) st.auto = -1; else if (st.taglio === 'mio' && segniMiei) P.metti(segniMiei); }; cvP.addEventListener('pointerup', fine); cvP.addEventListener('pointercancel', fine); }
  segna(); misura(); if (P) { moduloCambia(); st.auto = -1; }

  /* testi del viaggio: le parole salgono e escono verso l'alto */
  const testi = $$('.t').map((el) => { const h = el.querySelector('h2'); h.setAttribute('aria-label', h.textContent); h.innerHTML = h.textContent.split(' ').map((w) => `<span class="w" aria-hidden="true"><span class="c">${w}</span></span>`).join(' '); return { el, da: +el.dataset.da, a: +el.dataset.a, on: false, parole: h.querySelectorAll('.c'), resto: [...el.children].filter((x) => x !== h) }; });
  function mostra(x, on) { if (x.on === on) return; x.on = on; x.el.classList.toggle('su', on); if (on) { gsap.set(x.el, { autoAlpha: 1 }); gsap.fromTo(x.parole, { yPercent: 115 }, { yPercent: 0, duration: .7, stagger: .045, ease: 'power4.out', overwrite: true }); if (x.resto.length) gsap.fromTo(x.resto, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: .55, delay: .18, stagger: .07, ease: 'power3.out', overwrite: true }); } else { gsap.to(x.parole, { yPercent: -115, duration: .4, stagger: .02, ease: 'power3.in', overwrite: true }); if (x.resto.length) gsap.to(x.resto, { y: -16, opacity: 0, duration: .3, overwrite: true }); gsap.to(x.el, { autoAlpha: 0, duration: .1, delay: .5, overwrite: true }); } }

  const el = { scena: $('#scena'), eroe: $('#eroe'), pag: $('#pag'), et: $('#eroeT'), m1: $('.m1'), m2: $('.m2'), forno: $('#forno'), brace: $('#brace'), mol: $('#mollica'), fette: $('#fette'), ma: $('.f-ma') }, vis = (e, v) => { if (e._v !== v) { e._v = v; e.style.visibility = v ? 'visible' : 'hidden'; } }, riga = (y) => .05 * Math.sin(y * 5.3 + 1) + .028 * Math.sin(y * 13 + 2) + .02 * Math.sin(y * 31);
  function film(f, sc) { FILM.punta(f); const a = Math.floor(f), b = f - a, A = FILM.ha(a) || FILM.vicino(f), Z = b > .02 ? FILM.ha(a + 1) : null; if (!A) return; const w0 = cvF.width, h0 = cvF.height, k = Math.max(w0 / A.width, h0 / A.height) * sc, w = A.width * k, h = A.height * k, x = mob ? (w0 - w) * .42 : (w0 - w) * .35, y = (h0 - h) * .6; cxF.globalAlpha = 1; cxF.drawImage(A, x, y, w, h); if (Z && FILM.ha(a)) { cxF.globalAlpha = b; cxF.drawImage(Z, x, y, w, h); } cxF.globalAlpha = 1; }

  function quadro(t, dt) {
    st.gv += (st.g - st.gv) * Math.min(1, dt * (isMobile ? 13 : 10)); if (Math.abs(st.g - st.gv) < .0004) st.gv = st.g; const g = st.gv, q = (n) => clamp(g - n);
    if (window.scrollY > via.offsetTop + via.offsetHeight + 200 && !P?.nuovo && g > 6.99) return;
    if (g > .2) FILM.carica(); for (const x of testi) mostra(x, g >= x.da && g < x.a);
    el.scena.style.background = g < 1 ? '#f5aebe' : g < 3.5 ? '#fff' : g < 5.98 ? '#ec4c24' : '#f5aebe';
    /* 0 apertura, poi la farina copre tutto */
    const u = q(0), su = liscia(span(u, .1, 1)); vis(el.eroe, g < 1);
    if (g < 1) { const e = st.entra; el.pag.style.transform = `translate3d(${(pt.sx * -12).toFixed(1)}px, ${((1 - e) * H * .75 + pt.sy * -7 - su * H * .05).toFixed(1)}px, 0) scale(${(1 + su * .07 + Math.sin(t * .8) * .0035).toFixed(4)}, ${((.86 + .14 * e) * (1 + su * .07) + Math.sin(t * .8) * .0055).toFixed(4)})`;
      bric.forEach((b, i) => { const [x, y, , z] = BRI[i], f = 1 - e, dx = (x - 66) * f * -.012 * W, dy = (75 - y) * f * .012 * H; b.style.transform = `translate3d(${(dx + pt.sx * 34 * z).toFixed(1)}px, ${(dy + pt.sy * 22 * z + Math.sin(t * (.5 + i * .07) + i * 2) * 9 * (.5 + z) - su * z * H * .16).toFixed(1)}px, 0) rotate(${(t * (4 + (i * 37) % 9) * (i % 2 ? 1 : -1) + i * 50).toFixed(1)}deg) scale(${(.2 + .8 * e).toFixed(3)})`; b.style.opacity = e; }); }
    const cop = span(u, .16, .97), k1 = span(g, 1.02, 1.3); vis(el.m1, g > .1 && g < 1.4); vis(el.m2, g > .1 && g < 1); if (g < 1.4) { const y = lerp(H + 20, -330, cop * cop * .25 + cop * .75); el.m1.style.transform = `translate3d(${(pt.sx * 14).toFixed(1)}px, ${y.toFixed(1)}px, 0)`; el.m2.style.transform = `translate3d(${(pt.sx * -8).toFixed(1)}px, ${(y - 74 * Math.sin(Math.PI * cop)).toFixed(1)}px, 0)`; el.m1.style.opacity = 1 - k1; } neve(t, dt, g < 1.02 ? span(u, .03, .3) * .85 + st.entra * .15 : 0);
    /* 1–2 impasto e taglio */
    cvP.classList.toggle('vivo', g > 1.95 && g < 2.92);
    {
      if (P && !st.utente) { const p = span(g, 2.72, 2.96), a = Math.round(p * 60); if (a !== st.auto) { st.auto = a; P.parziale(parte(TAGLI.croce.t, p)); if (p >= 1) P.metti(TAGLI.croce.t); } }
      let o = null;
      if (g > 1.06 && g < 3.3) { const n = span(g, 1.06, 1.98), nasce = liscia(span(g, 1.06, 1.24)), cr = lerp(.5, 1, n), i = span(g, 2.98, 3.3), ii = i * i * (1.6 - .6 * i); o = { x: lerp(G.x, W / 2, liscia(clamp(i * 1.2))), y: G.y + (1 - nasce) * G.r * .22 - ii * (G.y + G.r * 1.5), r: G.r * cr * (1 + Math.sin(t * 1.1) * .003) * (1 - i * .3), ombra: .62 * nasce * (1 - i), luce: 1 - .75 * span(i, .3, .9), a: nasce }; }
      else if (g >= 4 && g < 5.97) { const e = 1 - (1 - span(g, 4.04, 4.4)) ** 3, s = liscia(span(g, 5.0, 5.22)), z = span(g, 5.2, 5.92), zz = z * z * .75 + z * .25; o = { x: lerp(G.x, W / 2, s), y: lerp(-G.r * 1.4, lerp(G.y, H / 2, s), e), r: G.r * lerp(1.04, mob ? 1.12 : 1.1, s), coc: 1, apre: lerp(.25, 1, liscia(span(g, 4.12, 4.62))), ombra: .8 * (1 - span(z, 0, .16)), luce: lerp(.7, 1.04, e), strappo: zz * ((W / 2 + G.r * 1.25) / (G.r * 1.04)) , a: 1 }; }
      if (o) st.pane = o; if (P) { vis(cvP, !!o); if (o) { cvP.style.opacity = o.a; P.disegna({ ...o, x: o.x * pr, y: o.y * pr, r: o.r * pr }); } } else { vis(finto, !!o); if (o) { const u = `media/${o.coc ? 'cotta' : 'cruda'}.webp`; if (finto._u !== u) { finto._u = u; finto.src = u; } finto.style.cssText += `;opacity:${o.a * (1 - Math.min(1, (o.strappo || 0) * 3))};width:${2 * o.r}px;transform:translate(${o.x - o.r}px,${o.y - o.r}px)`; } } }
    /* 3 la bocca del forno scende, il pane entra e cuoce */
    const inF = g > 2.98 && g < 4.32; vis(el.forno, inF); if (inF) { const b = liscia(span(g, 2.98, 3.24)), lat = (1 - b) * W * (mob ? .06 : .17); el.forno.style.clipPath = b < 1 ? `inset(0 ${lat}px ${(1 - b) * 100}% ${lat}px round 0 0 ${(1 - b) * 160 + 2}px ${(1 - b) * 160 + 2}px)` : 'none'; const f = span(g, 3.24, 4.0) * (NF - 1), fi = f.toFixed(2) + W + H; if (fi !== st.firma || FILM.nuovo) { FILM.nuovo = false; st.firma = fi; film(f, 1.0 + .07 * span(g, 3.1, 4.2)); } cvF.style.opacity = span(g, 3.13, 3.3); }
    /* 4 fuori dal forno */
    const br = span(g, 3.98, 4.3); vis(el.brace, br > 0 && g < 5.98); if (br > 0 && g < 4.4) el.brace.style.clipPath = br < 1 ? `ellipse(${lerp(70, 150, br)}% ${(liscia(br) * 150).toFixed(2)}% at 50% 0%)` : 'none';
    /* 5–6 si spezza: dentro c'è la mollica, poi si torna indietro fino alla fetta */
    const mo = g > 5.2; vis(el.mol, mo); if (mo) {
      const z = span(g, 5.2, 5.92), o = st.pane; if (g < 5.93 && o) { const w = (o.strappo || 0) * o.r + .035 * o.r * Math.min(1, z * 12), hh = lerp(o.r * .95, H * 1.15, z ** 5), n = lerp(2.1, 9, z * z), a = []; const bx = (y, l) => o.x + riga(y / o.r) * o.r + l * w * (1 - Math.min(1, Math.abs(y / hh)) ** n) ** (1 / n); for (let i = 0; i <= 26; i++) { const y = -hh + i / 26 * 2 * hh; a.push(`${bx(y, -1).toFixed(1)}px ${(o.y + y).toFixed(1)}px`); } for (let i = 26; i >= 0; i--) { const y = -hh + i / 26 * 2 * hh; a.push(`${bx(y, 1).toFixed(1)}px ${(o.y + y).toFixed(1)}px`); } el.mol.style.clipPath = `polygon(${a.join(',')})`; } else el.mol.style.clipPath = 'none';
      const v = liscia(span(g, 5.98, 6.62)), F = FT, k = Math.exp(lerp(Math.log(F.k0 * lerp(1.12, 1, z)), Math.log(F.k1), v)), m = v ? (F.k0 / k - 1) / (F.k0 / F.k1 - 1) : 0, X = lerp(W / 2, F.sx1, m), Y = lerp(H / 2, F.sy1, m), cx = lerp(F.cx0, F.cx1, m), cy = lerp(F.cy0, F.cy1, m); el.fette.style.transform = `translate3d(${(X - cx * k + pt.sx * 8 * m).toFixed(2)}px, ${(Y - cy * k + pt.sy * 6 * m).toFixed(2)}px, 0) scale(${k.toFixed(5)})`; el.ma.style.opacity = 1 - span(v, .04, .3); }
  }
  gsap.ticker.add((t, d) => quadro(t, Math.min(.06, d / 1000)));

  /* colore della barra */
  const zone = $$('[data-barra]'); const barra = () => { const y = scrollY + 36, inV = y < via.offsetTop + via.offsetHeight; let c = '#1c1210'; if (inV) c = st.gv > 3.15 && st.gv < 4.1 ? '#fff' : c; else for (const z of zone) if (y >= z.offsetTop) c = z.dataset.barra === 'rosa' ? '#f5aebe' : '#1c1210'; if (c !== st.barra) { st.barra = c; root.style.setProperty('--barra', c); root.style.setProperty('--segno', c === '#1c1210' ? '#f5aebe' : '#1c1210'); } const dy = scrollY - (st.yb ?? 0); if (Math.abs(dy) > 6) { st.yb = scrollY; $('#barra').classList.toggle('via', !inV && dy > 0); } $('#barra').classList.toggle('piena', !inV); root.classList.toggle('in-cima', inV && st.gv < .9); }; gsap.ticker.add(barra);

  /* sezioni */
  ScrollTrigger.create({ trigger: '#pani', start: 'top 70%', once: true, onEnter: () => { gsap.fromTo(B, { v: -2.6 }, { v: 0, duration: 1.7, ease: 'power3.out', onUpdate: posaBanco }); } }); B.v = -2.6; posaBanco();
  ScrollTrigger.create({ trigger: '#pala', start: 'top 82%', once: true, onEnter: () => { figure.forEach((f) => { f._on = false; }); mostraGiorno(1); } }); figure.forEach((f) => gsap.set(f, { autoAlpha: 0 }));
  $$('.pani > h2, .sfornate h2, .prenota h2, .conserva h2, .botteghe h2').forEach((h) => { h.setAttribute('aria-label', h.textContent); h.innerHTML = h.textContent.split(' ').map((w) => `<span class="w" aria-hidden="true"><span class="c">${w}</span></span>`).join(' '); gsap.from(h.querySelectorAll('.c'), { yPercent: 110, duration: .9, stagger: .06, ease: 'power4.out', scrollTrigger: { trigger: h, start: 'top 88%' } }); });
  gsap.fromTo('#scC', { yPercent: 30, rotate: 11 }, { yPercent: 0, rotate: 2.2, ease: 'none', scrollTrigger: { trigger: '#scontrino', start: 'top 100%', end: 'top 45%', scrub: .6 } });
  gsap.fromTo('.con__f', { xPercent: 26, rotate: 7 }, { xPercent: 0, rotate: 0, ease: 'none', scrollTrigger: { trigger: '#conserva', start: 'top 85%', end: 'top 10%', scrub: .6 } });
  $$('.bot__f img').forEach((i, n) => gsap.fromTo(i, { xPercent: -60 - n * 30, rotate: -150 + n * 35 }, { xPercent: 0, rotate: [8, -6, 0][n], ease: 'none', scrollTrigger: { trigger: '#botteghe', start: 'top 85%', end: 'top 5%', scrub: .7 } }));

  /* si apre */
  const im = $('#pag img'); await Promise.race([Promise.all([im.decode().catch(() => 0), document.fonts.ready]), new Promise((r) => setTimeout(r, 4000))]); root.classList.remove('is-boot');
  const subito = params.has('subito'); gsap.to(st, { entra: 1, duration: subito ? .01 : 1.7, ease: 'power3.out' }); if (!subito) { gsap.from('.nome .l', { yPercent: 118, duration: 1, stagger: .032, ease: 'power4.out' }); gsap.from('#eroeT > *', { y: 30, opacity: 0, duration: .8, delay: .55, stagger: .12, ease: 'power3.out' }); }
  ScrollTrigger.refresh(); if (location.hostname === '127.0.0.1') window.__M = { st, vai: (g) => { const y = yDi(g); if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo(0, y); st.g = st.gv = g; }, FILM, get P() { return P; }, G: () => G };
}
