import { immagine, esa, lim, tra, dolce, polso } from './cera.js';
import { creaEroe } from './eroe.js';
import { creaStanza, CANDELE } from './stanza.js';
import { creaPiccole } from './piccole.js';
import { VASI, DURATE, COLORI, OCCASIONI } from './dati.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const { gsap, ScrollTrigger, Lenis } = window; gsap.registerPlugin(ScrollTrigger);
const fermo = matchMedia('(prefers-reduced-motion: reduce)').matches, H = document.documentElement;
const stretto = () => innerWidth <= 760 || innerWidth / innerHeight < .8;
if (fermo) H.classList.add('fermo');
const lenis = fermo ? null : new Lenis({ lerp: .11, smoothWheel: true });
if (lenis) { lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
const fiam = () => { const b = document.createElement('b'); b.className = 'fiammella'; return b; };
const avanti = (el) => { const r = el.getBoundingClientRect(); return lim(-r.top / Math.max(1, r.height - innerHeight)); };
const vicino = (el, m = 120) => { const r = el.getBoundingClientRect(); return r.bottom > -m && r.top < innerHeight + m; };

/* ---------- navigazione ---------- */
const eroeEl = $('#eroe'), stanzaEl = $('#stanza');
function meta(id) {
  const y = e => e.getBoundingClientRect().top + scrollY;
  if (id === '#cima') return 0;
  if (id === '#stanza') return fermo ? y(stanzaEl) : y(stanzaEl) + stanzaEl.offsetHeight * .1;
  if (id === '#profumate') return fermo ? y($('#profumate')) : y(stanzaEl) + (stanzaEl.offsetHeight - innerHeight) * .80;
  if (id === '#durata') return y($('#durata')) + 60;
  if (id === '#nascono') return y($('#nascono')) + (fermo ? 0 : innerHeight * .2);
  if (id === '#misura') return y($('#misura')) + (fermo ? 0 : innerHeight * 1.05);
  if (id === '#bottega') return y($('#bottega')) + 40;
  const e = $(id); return e ? y(e) : 0;
}
const vai = (id, subito) => { const y = meta(id); if (lenis) lenis.scrollTo(y, { duration: subito ? 0 : lim(Math.abs(y - scrollY) / 4200, .8, 2.4), force: true, immediate: !!subito }); else scrollTo(0, y); };
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; e.preventDefault(); const id = a.getAttribute('href'); cassetto(false); vai(id); const m = $(id); if (m) { m.setAttribute('tabindex', '-1'); m.focus({ preventScroll: true }); m.style.outline = 'none'; } });
const apri = $('#apri'), cas = $('#cassetto');
function cassetto(si) { cas.classList.toggle('si', si); cas.inert = !si; apri.setAttribute('aria-expanded', si); $('span', apri).textContent = si ? 'Chiudi' : 'Menu'; if (si) setTimeout(() => $('a', cas).focus({ preventScroll: true }), 60); }
apri.onclick = () => cassetto(apri.getAttribute('aria-expanded') !== 'true');
addEventListener('keydown', e => { if (e.key === 'Escape' && cas.classList.contains('si')) { cassetto(false); apri.focus(); } });
document.addEventListener('pointerdown', e => { if (cas.classList.contains('si') && !e.target.closest('#cassetto,#apri')) cassetto(false); });
$$('a', cas).forEach(a => a.append(fiam()));

/* ---------- candele appese a coppie ---------- */
const appese = $('#appese'), coppie = [];
[[11.5, .50, 58, 'avorio', 'lilla', 1], [86.5, .57, 60, 'pistacchio', 'burro', 1]].forEach(([x, giu, w, a, b, pr], i) => {
  const d = document.createElement('div'); d.className = 'coppia'; appese.append(d);
  const h = w * 5.02, passo = w * 1.42, y = `calc(${giu * 100}svh - ${h}px)`;
  d.innerHTML = `<div style="position:absolute;left:0;top:${y};width:${w}px;transform:rotate(1.2deg);transform-origin:40% 0"><img src="media/filo-${a}.webp" alt=""></div><div style="position:absolute;left:${passo}px;top:calc(${giu * 100}svh - ${h}px);width:${w}px;transform:rotate(-1.4deg);transform-origin:40% 0"><img src="media/filo-${b}.webp" alt=""></div><i class="filo" style="left:${w * .41}px;top:-40px;width:${passo + 2}px;height:calc(${giu * 100}svh - ${h * .955 - 40}px);border-width:1.6px"></i>`;
  d.style.cssText = `left:${x}vw;width:${passo + w}px;margin-left:${-(passo + w) / 2}px;height:${giu * 100}svh;filter:drop-shadow(${10 + 18 * pr}px ${8 + 14 * pr}px ${8 + 5 * pr}px rgba(90,14,20,.34))`;
  if (stretto()) { d.style.scale = .62; d.style.left = [4, 97][i] + 'vw'; } else if (innerWidth / innerHeight < 1.7) { d.style.scale = .78; d.style.left = [9.5, 89][i] + 'vw'; }
  coppie.push({ d, pr, a: 0, v: 0, x, f: i * 1.7 });
});
const mouse = { x: 0, y: 0, vx: 0 };
addEventListener('pointermove', e => { const x = e.clientX / innerWidth * 2 - 1; mouse.vx = lim(mouse.vx + (x - mouse.x) * 6, -4, 4); mouse.x = x; mouse.y = e.clientY / innerHeight * 2 - 1; }, { passive: true });
function dondola(t, dt, p) {
  coppie.forEach(c => { // pendoli veri: molla, attrito, aria mossa dal puntatore
    const vento = Math.sin(t / 1900 + c.f) * 1.1 + mouse.x * 1.5 * c.pr + mouse.vx * 2.2 * c.pr;
    c.v += ((vento - c.a) * 9 - c.v * 1.5) * dt; c.a += c.v * dt;
    c.d.style.transform = `translate3d(${mouse.x * -14 * c.pr}px,${-tra(.03, .3, p) * 115}%,0) rotate(${c.a.toFixed(3)}deg)`;
  }); mouse.vx *= Math.pow(.05, dt);
}

/* ---------- vasetti profumati ---------- */
let scelto = 2, accesoVaso = [0, 0, 0, 0, 0].map(() => false); const vasiEl = $('#vasi');
VASI.forEach((v, i) => {
  const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', v.nome); const [cx, cy, r] = v.w;
  b.innerHTML = `<img src="media/vaso-${v.id}.webp" alt="" loading="lazy"><i class="acqua" style="left:${cx - r}%;top:${cy - r}%;width:${r * 2}%;height:${r * 2}%"></i><i class="luce" style="left:${cx - 17}%;top:${cy - 17}%"></i>`;
  b.onclick = () => { if (scelto === i) accendiVaso(); else { scelto = i; disponi(); } }; vasiEl.append(b); v.el = b;
});
function disponi(subito) {
  const W = innerWidth, h = innerHeight, st = stretto();
  const g = st ? Math.min(W * .66, h * .34) : Math.min(h * .64, W * .37), cx = st ? W * .5 : W * .345, cy = st ? h * .315 : h * .52;
  const giro = i => (i - scelto + VASI.length) % VASI.length - 1;
  VASI.forEach((v, i) => {
    let s = g, x = cx, y = cy, rot = 0;
    if (i !== scelto) { const k = giro(i); if (st) { s = g * .37; x = W * (.155 + .23 * k); y = h * .118 + (k % 2 ? 6 : 0); if (k === 0 || k === 3) y += h * .065; y = Math.max(y, 80 + s * .5); x += 10; } else { const a = [-2.55, 2.62, -1.02, .98][k]; s = g * [.40, .46, .42, .38][k]; x = cx + Math.cos(a) * (g * .5 + s * .62) * 1.02; y = cy + Math.sin(a) * (g * .5 + s * .30); y = lim(y, s * .52 + 12, h - s * .5 - 8); x = Math.max(x, s * .5 + 46); } rot = k * 14 - 20; }
    gsap.to(v.el, { x: x - 50, y: y - 50, scale: s / 100, rotation: rot, duration: subito || fermo ? 0 : 1, ease: 'power3.inOut', overwrite: 'auto' });
    v.el.setAttribute('aria-pressed', i === scelto); v.el.style.zIndex = i === scelto ? 2 : 1;
  });
  const v = VASI[scelto], scrivi = () => { $('#pNome').textContent = v.nome; $('#pDove').textContent = v.dove; $('#pNote').textContent = v.note; $('#pVaso').textContent = v.vaso; statoVaso(); };
  if (subito || fermo) scrivi(); else gsap.timeline().to('#pNome,#pTesto', { opacity: 0, x: -26, duration: .28, stagger: .05, ease: 'power2.in' }).add(scrivi).fromTo('#pNome,#pTesto', { x: 40, opacity: 0 }, { x: 0, opacity: 1, duration: .55, stagger: .07, ease: 'power3.out' });
}
function statoVaso() { const s = accesoVaso[scelto]; $('#pAccendi span').textContent = s ? 'Spegnila' : 'Accendila'; $('#pStato').textContent = s ? 'La prima volta lasciala accesa finché la cera si scioglie fino al bordo: poi brucerà sempre in piano.' : ''; }
function accendiVaso() {
  const v = VASI[scelto], s = accesoVaso[scelto] = !accesoVaso[scelto], a = $('.acqua', v.el), l = $('.luce', v.el);
  gsap.killTweensOf([a, l]); gsap.to(l, { opacity: s ? 1 : 0, duration: .3 });
  if (s) gsap.fromTo(a, { opacity: .9, scale: .14 }, { scale: 1, opacity: .78, duration: fermo ? 0 : 4.2, ease: 'power1.inOut' }); else gsap.to(a, { opacity: 0, duration: 1.6 }); statoVaso();
}
$('#pAccendi').onclick = accendiVaso;

/* ---------- bordi che colano ---------- */
const cole = $$('.cola').map((el, n) => {
  const g = []; let s = 11 + n * 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const N = Math.max(5, Math.round(innerWidth / 105)); for (let i = 0; i < N; i++) { const k = r(); g.push({ x: (i + .5 + (r() - .5) * .55) / N, w: 11 + 15 * r(), l: 14 + 165 * k * k * k + 26 * r() }); }
  const id = 'gc' + n, c = el.dataset.cola;
  el.innerHTML = `<svg preserveAspectRatio="none" aria-hidden="true"><defs><filter id="${id}" x="-2%" y="-20%" width="104%" height="150%"><feGaussianBlur in="SourceAlpha" stdDeviation="4" result="b"/><feSpecularLighting in="b" surfaceScale="5" specularConstant=".8" specularExponent="46" lighting-color="#fff" result="s"><feDistantLight azimuth="225" elevation="48"/></feSpecularLighting><feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/><feDropShadow in="SourceGraphic" dx="7" dy="9" stdDeviation="6" flood-color="#1b0b2c" flood-opacity=".3" result="o"/><feMerge><feMergeNode in="o"/><feMergeNode in="s2"/></feMerge></filter></defs><path fill="${c}" filter="url(#${id})"/></svg>`;
  return { el, g, path: $('path', el), ult: -1 };
});
function cola(o, p) {
  p = Math.round(p * 200) / 200; if (p === o.ult) return; o.ult = p; const W = innerWidth, y0 = 16; let d = `M-20 -30V${y0}`; let px = -20;
  o.g.forEach(g => { const x = g.x * W, w = g.w * (innerWidth < 760 ? .8 : 1), l = y0 + g.l * dolce(p) * (o.el.classList.contains('su') && stretto() ? .32 : 1), a = Math.max(px + 1, x - w * 1.9), b = x + w * 1.9;
    d += `Q${(px + a) / 2} ${y0 - 7} ${a} ${y0}C${x - w * .9} ${y0 + 2} ${x - w * .62} ${y0 + 10} ${x - w * .6} ${Math.max(y0 + 8, l - w)}C${x - w * .95} ${l + w * .55} ${x - w * .55} ${l + w * .95} ${x} ${l + w * .95}S${x + w * .95} ${l + w * .55} ${x + w * .6} ${Math.max(y0 + 8, l - w)}C${x + w * .62} ${y0 + 10} ${x + w * .9} ${y0 + 2} ${b} ${y0}`; px = b; });
  o.path.setAttribute('d', d + `Q${(px + W + 20) / 2} ${y0 - 7} ${W + 20} ${y0}V-30Z`);
}

/* ---------- colata: fotogrammi della ripresa ---------- */
const NF = 48, fot = [], colEl = $('#nascono'), colC = $('#colata'), cx2 = colC.getContext('2d'); let colChiesto = false, ultF = -1;
function chiediColata() { if (colChiesto) return; colChiesto = true; const d = stretto() ? 'p' : 'g'; const ordine = [...Array(NF).keys()].sort((a, b) => (a % 8 ? 1 : 0) - (b % 8 ? 1 : 0) || a - b); let n = 0; const altro = () => { const i = ordine[n++]; if (i === undefined) return; immagine(`media/colata/${d}/${String(i).padStart(2, '0')}.webp`).then(im => { fot[i] = im; ultF = -1; }).finally(altro); }; for (let k = 0; k < 5; k++) altro(); }
const passi = $$('#passi article');
// la colata si apre dal centro del vasetto scelto, come la cera che si scioglie verso il bordo
const colP = $('.palco', colEl); let aperta = null;
function apriColata() {
  const top = colEl.getBoundingClientRect().top; if (top <= 0) { if (aperta !== 1) { aperta = 1; ultF = -1; colP.style.transform = ''; colEl.classList.remove('apre'); $('#passi').style.opacity = 1; } return; } if (top > innerHeight) return; aperta = 0;
  const q = dolce(tra(0, .92, 1 - top / innerHeight)), st = stretto(), W = innerWidth, h = innerHeight, x = st ? W * .5 : W * .345, y = st ? h * .315 : h * .52, r = q * Math.hypot(Math.max(x, W - x), Math.max(y, h - y)) * 1.06;
  colP.style.transform = `translateY(${-top}px)`; colEl.classList.add('apre'); ultF = -1; disegnaColata(0, [x, y, r]); $('#passi').style.opacity = tra(.86, 1, q);
}
function disegnaColata(p, foro) {
  const f = lim(tra(.12, .80, p)) * (NF - 1), st = stretto(); let i = Math.round(f), im = fot[i]; for (let k = 1; !im && k < NF; k++) im = fot[i - k] || fot[i + k];
  const w = colC.clientWidth, h = colC.clientHeight, d = Math.min(devicePixelRatio || 1, 1.5); if (colC.width !== Math.round(w * d)) { colC.width = Math.round(w * d); colC.height = Math.round(h * d); ultF = -1; }
  if (im && ultF !== i) { ultF = i; const iw = im.naturalWidth, ih = im.naturalHeight, W = colC.width, Hh = colC.height; cx2.save(); if (foro) { const [x, y, r] = foro.map(v => v * d); cx2.clearRect(0, 0, W, Hh); cx2.fillStyle = '#ffe9bd'; cx2.beginPath(); cx2.arc(x, y, r, 0, 7); cx2.fill(); cx2.beginPath(); cx2.arc(x, y, Math.max(0, r - Math.min(34 * d, r * .2)), 0, 7); cx2.clip(); } cx2.fillStyle = '#eceaee'; cx2.fillRect(0, 0, W, Hh);
    if (st && !fermo) { const s = Math.max(W / iw, Hh * .69 / ih); const y = Hh - ih * s + 4; cx2.drawImage(im, (W - iw * s) * .5, y, iw * s, ih * s); const giu = Math.max(y + Hh * .16, Hh * .34), g = cx2.createLinearGradient(0, giu - Hh * .17, 0, giu); g.addColorStop(0, '#e9e7ec'); g.addColorStop(1, 'rgba(233,231,236,0)'); cx2.fillStyle = '#e9e7ec'; cx2.fillRect(0, 0, W, y + 1); cx2.fillStyle = g; cx2.fillRect(0, y - 1, W, giu - y + 2); }
    else { const s = Math.max(W / iw, Hh / ih); cx2.drawImage(im, W - iw * s, (Hh - ih * s) * .7, iw * s, ih * s); } cx2.restore(); }
  if (!fermo) { const t = [0, .24, .46, .76, 1.2]; passi.forEach((a, k) => { const e = k ? tra(t[k], t[k] + .045, p) : 1, u = tra(t[k + 1] - .045, t[k + 1], p); a.style.opacity = e * (1 - u); a.style.transform = `translateY(calc(${st ? '0px' : '-50%'} + ${(1 - dolce(e)) * 70 - dolce(u) * 70}px))`; a.style.visibility = e * (1 - u) > .01 ? 'visible' : 'hidden'; }); }
}

/* ---------- durata ---------- */
const etich = $('#etichette'); DURATE.forEach(d => { const p = document.createElement('p'); p.innerHTML = `<strong>${d.nome}</strong>${d.mis}<em></em>`; etich.append(p); d.el = $('em', p); d.lit = 1; d.rgb = esa(d.col); });
const quante = $('#quante'); let ore = 0, oreV = 0, toccate = false;
const scriviOre = () => { $('#quanteOre').textContent = ore === 1 ? '1 ora' : ore + ' ore'; quante.setAttribute('aria-valuetext', ore + ' ore'); DURATE.forEach(d => { const r = d.ore - ore; d.el.textContent = r > 0 ? (ore ? `restano ${r} ${r === 1 ? 'ora' : 'ore'}` : `dura ${d.ore} ore`) : 'finita'; }); };
quante.addEventListener('input', () => { toccate = true; ore = +quante.value; scriviOre(); }); scriviOre();
function listaOre(w, h) {
  const a = w / h, st = stretto(), marg = (st ? 14 : Math.max(20, Math.min(128, innerWidth * .075))) / h, passo = (a - marg * 2) / 4, cm = Math.min(.70 / 21.5, passo * .40 / 3.5);
  return DURATE.map((d, i) => { const q = lim(1 - oreV / d.ore), alta = d.h * cm, vivo = oreV < d.ore - .01; d.lit += ((vivo ? 1 : 0) - d.lit) * .12;
    const r = Math.max(d.r * cm, .012), base = .10; return { x: marg + passo * (i + .5), base, top: base + Math.max(alta * q, r * .16), r, e: .2, lit: d.lit < .02 ? 0 : d.lit, seed: 3 + i * 4, melt: .1 + .12 * (1 - q), fl: Math.min(.17, .11 + r * .9), col: d.rgb }; });
}

/* ---------- su misura ---------- */
const mod = { occ: 'matrimonio', c: 0, h: 30, q: 120, forma: 'tavola' }; const vista = { h: 30, r: 1.2, col: esa(COLORI[0][1]), n: 7 };
COLORI.forEach(([n, c], i) => { const l = document.createElement('label'); l.innerHTML = `<input type="radio" name="colore" value="${i}" aria-label="${n}"><span style="--t:${c}"></span>`; $('#tinte').append(l); });
const aSel = $('#aSel'), qSel = $('#qSel');
function applica(occ) { const o = OCCASIONI[occ]; Object.assign(mod, { occ, c: o.c, h: o.h, q: o.q, forma: o.forma }); aSel.value = o.h; qSel.value = o.q; $$('[name=colore]')[o.c].checked = true; $('#oNota').textContent = o.nota; riepiloga(); }
function riepiloga() { const c = COLORI[mod.c][0]; $('#cNome').textContent = c.toLowerCase(); $('#aVal').textContent = mod.h + ' cm'; $('#qVal').textContent = mod.q; aSel.setAttribute('aria-valuetext', mod.h + ' centimetri');
  $('#riepilogo').textContent = `${mod.q} ${mod.forma === 'cero' ? 'ceri bassi' : 'candele da tavola'} alte ${mod.h} cm, color ${c.toLowerCase()}.`.replace('ceri bassi alte', 'ceri alti'); }
$('#scelte').addEventListener('input', e => { const t = e.target; if (t.name === 'occasione') return applica(t.value); if (t.name === 'colore') mod.c = +t.value; if (t === aSel) mod.h = +t.value; if (t === qSel) mod.q = +t.value; riepiloga(); });
$('#scelte').addEventListener('submit', e => e.preventDefault());
$('#porta').addEventListener('click', () => { $('#fCosa').selectedIndex = 0; $('#fTesto').value = `${{ matrimonio: 'Per un matrimonio', ristorante: 'Per un ristorante', festa: 'Per una festa' }[mod.occ]}: ${$('#riepilogo').textContent}`; });
applica('matrimonio');
function listaMisura(w, h) {
  const a = w / h, cm = .80 / 44, col = esa(COLORI[mod.c][1]), k = fermo ? 1 : .1; vista.h += (mod.h - vista.h) * k; vista.r += ((mod.forma === 'cero' ? 3.4 : 1.2) - vista.r) * k; vista.col = vista.col.map((v, i) => v + (col[i] - v) * k);
  const max = mod.forma === 'cero' ? 5 : 9, n = Math.max(2, Math.round(2 + (max - 2) * Math.sqrt((mod.q - 12) / 288))); const r = vista.r * cm, l = [];
  const largo = Math.min(a * .82, r * 2 * n + (n - 1) * r * (mod.forma === 'cero' ? 1.1 : 3.1)), p = (largo - r * 2) / Math.max(1, n - 1);
  for (let i = 0; i < n; i++) { const dietro = i % 2; l.push({ x: a / 2 - largo / 2 + r + p * i, base: .07 + (dietro ? .04 : 0), top: .07 + (dietro ? .035 : 0) + vista.h * cm, r, e: .2, lit: 1, seed: 5 + i * 3.3, melt: .55, fl: Math.min(.15, .1 + r * .5), col: vista.col }); }
  return l.sort((x, y) => y.base - x.base);
}

/* ---------- tavola di nozze: sette candele che salgono e diventano la fotografia ---------- */
const NC = 7, svgNS = 'http://www.w3.org/2000/svg'; const sv = document.createElementNS(svgNS, 'svg'); sv.setAttribute('width', 0); sv.setAttribute('height', 0); sv.style.position = 'absolute'; sv.setAttribute('aria-hidden', 'true'); sv.innerHTML = '<defs><clipPath id="ceri" clipPathUnits="userSpaceOnUse"></clipPath></defs>'; document.body.append(sv);
const ceri = [...Array(NC)].map((_, i) => { const r = document.createElementNS(svgNS, 'rect'); $('#ceri', sv).append(r); const f = fiam(); $('#fiammelle').append(f); f.style.animationDelay = -i * .37 + 's'; return { r, f, rit: [.16, .04, .24, 0, .2, .08, .28][i] }; });
function sali() {
  const r = $('#colonne').getBoundingClientRect(), W = innerWidth, h = innerHeight; const p = lim((h * .55 - r.top) / (r.height - h * .45)), n = stretto() ? 5 : 7, w = W / n;
  ceri.forEach((c, i) => { if (i >= n) { c.f.style.display = 'none'; c.r.setAttribute('width', 0); return; } const q = dolce(tra(c.rit, c.rit + .52, p)), stringi = (1 - dolce(tra(.62, .86, p))) * w * .16, y = h * (1.04 - 1.32 * q);
    c.r.setAttribute('x', i * w + stringi - .6); c.r.setAttribute('width', w - stringi * 2 + 1.2); c.r.setAttribute('y', y); c.r.setAttribute('height', h * 1.6); c.r.setAttribute('rx', Math.min(w * .2, 40)); c.f.style.transform = `translate(${(i + .5) * w}px,${y}px)`; });
  const t = tra(.74, .92, p); gsap.set('.colonne h2', { opacity: t, y: (1 - dolce(t)) * 60 });
}

/* ---------- ricariche ---------- */
const vas = $('#vasetto'), li = $$('#tappe li');
function ricarica(p) {
  const pulito = tra(.26, .46, p), cade = dolce(tra(.52, .74, p)), luce = tra(.82, .95, p), st = stretto();
  gsap.set(vas, { rotation: -60 + 60 * dolce(tra(-.1, .24, p)) + pulito * 34, x: (1 - dolce(tra(-.12, .2, p))) * -innerWidth * .3 });
  gsap.set('.residuo', { opacity: 1 - pulito, scale: 1 - pulito * .5 }); gsap.set('.disco', { opacity: p > .52 ? 1 : 0, scale: 1.45 - .45 * cade, x: (1 - cade) * -innerHeight * .56, y: (1 - cade) * -innerHeight * .72, rotation: (1 - cade) * 70 - 34, boxShadow: `${-10 - 60 * (1 - cade)}px ${10 + 90 * (1 - cade)}px ${6 + 60 * (1 - cade)}px rgba(60,24,90,${.12 + .22 * (1 - cade)})` });
  gsap.set('.chiaro', { opacity: luce, scale: .4 + .6 * luce }); li.forEach((l, i) => l.classList.toggle('si', p > [.04, .28, .56][i]));
}

/* ---------- fila finale, modulo, congedo ---------- */
const fila = $('#fila'); ['indaco', 'corallo', 'burro', 'lilla', 'avorio', 'pistacchio', 'indaco', 'corallo', 'burro', 'lilla', 'avorio'].forEach((n, i) => { const d = document.createElement('div'); d.style.setProperty('--h', [50, 64, 43, 56, 70, 48, 60, 42, 66, 53, 46][i] + '%'); d.innerHTML = `<img src="media/filo-${n}.webp" alt="" loading="lazy">`; const f = fiam(); f.style.animationDelay = -i * .31 + 's'; d.append(f); if (i > 5) d.classList.add('oltre'); fila.append(d); d.addEventListener('pointerenter', () => d.classList.add('si')); d.addEventListener('pointerdown', () => d.classList.add('si')); });
if (stretto()) $$('.oltre', fila).forEach((d, i) => { if (i > 0) d.remove(); });
$('#modulo').addEventListener('submit', e => { e.preventDefault(); const n = $('#fNome'), r = $('#risposta'); if (!n.value.trim()) { r.textContent = 'Scrivici il tuo nome, così sappiamo a chi rispondere.'; n.focus(); return; } r.textContent = `Grazie ${n.value.trim()}. Questo è un sito dimostrativo: la richiesta non è stata inviata.`; $$('div', fila).forEach((d, i) => setTimeout(() => d.classList.add('si'), i * 90)); });
const tempo = $('#segnatempo');
$('#spegni').onclick = () => { tempo.classList.add('spenta'); $$('.si', fila).forEach(d => d.classList.remove('si')); const v = $('#velo');
  gsap.timeline().to(v, { opacity: .96, duration: fermo ? 0 : 1.1, ease: 'power2.inOut' }).add(() => { vai('#cima', true); scrollTo(0, 0); accG = 0; }).to(v, { opacity: 0, duration: fermo ? 0 : 1, delay: fermo ? 0 : .35 }).add(() => { accG = 1; tempo.classList.remove('spenta'); $('#marchio').focus({ preventScroll: true }); }); };

/* ---------- la stanza e il fiammifero ---------- */
const come = $('#come'), stato = $('#stato'), stecco = $('#stecco'), scena = $('#scena'); let S = null, preso = false, brucia = 0, testa = [0, 0], bersaglio = null, presoTocco = false;
const accese = CANDELE.map(() => false);
const bott = CANDELE.map((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', `${c.n}: accendi`); b.onclick = () => commuta(i); $('#stoppini').append(b); return b; });
function commuta(i, si = !accese[i], zitto) {
  if (accese[i] === si) return; accese[i] = si; S && S.accendi(i, si); const c = CANDELE[i], n = accese.filter(Boolean).length; bott[i].setAttribute('aria-pressed', si); bott[i].setAttribute('aria-label', `${c.n}: ${si ? 'spegni' : 'accendi'}`);
  if (!zitto) stato.textContent = si ? `${c.n}, ${c.f}: dura ${c.ore} ore.${n === 6 ? ' Le hai accese tutte.' : ''}` : `${c.n}: spenta.`;
  $('#tutte span').textContent = n === 6 ? 'Spegnile tutte' : 'Accendile tutte';
}
$('#tutte').onclick = () => { const si = accese.some(a => !a); CANDELE.map((c, i) => i).sort((a, b) => CANDELE[a].x - CANDELE[b].x).forEach((i, k) => setTimeout(() => commuta(i, si, true), fermo ? 0 : k * 190)); stato.textContent = si ? 'Sei fiamme accese. Tocca una candela per spegnerla.' : 'Tutte spente.'; };
function prendi(si, x, y) { preso = si; stanzaEl.classList.toggle('accende', si); $('#fiammifero span').textContent = si ? 'Soffia sul fiammifero' : 'Prendi un fiammifero'; $('#fiammifero').setAttribute('aria-pressed', si); if (si) { brucia = 16; if (x !== undefined) testa = [x, y]; come.textContent = 'Porta la fiamma vicino a uno stoppino.'; } else { come.textContent = 'Prendi un fiammifero e avvicinalo agli stoppini, oppure tocca una candela.'; bersaglio = null; } }
$('#fiammifero').onclick = e => { const r = scena.getBoundingClientRect(); if (preso) return prendi(false); const b = e.currentTarget.getBoundingClientRect(); prendi(true, b.right + 60 - r.left, b.top - 50 - r.top);
  if (e.detail === 0 || matchMedia('(pointer:coarse)').matches) giroAutomatico(); };
// da tastiera e con il dito il fiammifero va da solo alla prima candela spenta
function giroAutomatico() { const i = CANDELE.map((c, k) => k).filter(k => !accese[k] && S && visibile(k)).sort((a, b) => CANDELE[a].x - CANDELE[b].x)[0]; if (i === undefined || !preso) return prendi(false); bersaglio = i; }
const visibile = i => { const [x, y] = S.schermo(i); return x > 10 && x < innerWidth - 10 && y > 0; };
scena.addEventListener('pointermove', e => { const r = scena.getBoundingClientRect(); if (preso) { bersaglio = null; testa = [e.clientX - r.left, e.clientY - r.top]; } });
$('#foto').addEventListener('click', e => { if (!S) return; const r = scena.getBoundingClientRect(), [px, py] = S.punto(e.clientX - r.left, e.clientY - r.top); if (preso && e.pointerType === 'mouse' && S.acc[6] > .3) return;
  const ord = [2, 4, 1, 0, 5, 3]; const i = ord.find(k => { const c = CANDELE[k]; return px > c.xa - 26 && px < c.xb + 26 && py > c.y - c.alta - 20 && py < c.yb + 40; }); if (i !== undefined) commuta(i); });
let giorno = 1, prossimo = 0;
function animaStanza(t, dt, p) {
  const n = accese.filter(Boolean).length, sole = 1 - dolce(tra(.06, .30, p)); const vuoleG = fermo ? (n ? .12 : 1) : Math.min(sole, 1 - n * .13); giorno += (vuoleG - giorno) * (1 - Math.exp(-dt * 3)); $('.dida').classList.toggle('sera', giorno < .5);
  if (preso) { brucia -= dt; if (bersaglio !== null) { const m = S.schermo(bersaglio), d = [m[0] - testa[0], m[1] - 6 - testa[1]], k = 1 - Math.exp(-dt * 6); testa = [testa[0] + d[0] * k, testa[1] + d[1] * k]; }
    const [px, py] = S.punto(...testa); S.fiammifero(px, py, brucia > 0);
    CANDELE.forEach((c, i) => { if (!accese[i] && Math.hypot(px - c.x, py - c.y + 8) < 34 + 14 * S.v.k && brucia > 0 && t > prossimo) { commuta(i); prossimo = t + 160; if (bersaglio === i) { bersaglio = null; setTimeout(giroAutomatico, 420); } } });
    if (brucia < -.4 || p > .58 || p <= 0 && !fermo) { prendi(false); if (brucia < 0) come.textContent = 'Il fiammifero si è consumato. Prendine un altro.'; } }
  else { S.fiammifero(...S.punto(...testa), false); }
  stecco.style.opacity = preso ? 1 : 0; stecco.style.transform = `translate(${testa[0]}px,${testa[1]}px) rotate(${-32 + (testa[0] / innerWidth - .5) * 24}deg)`;
  bott.forEach((b, i) => { const [x, y] = S.schermo(i); b.style.left = x + 'px'; b.style.top = y + 'px'; b.style.visibility = p < .58 && visibile(i) ? 'visible' : 'hidden'; b.style.color = giorno < .5 ? '#ffe7bb' : '#27408f'; });
  S.anima(t); S.disegna(t, giorno);
}

/* ---------- ritagli della prima schermata: la cera nasconde e svela ---------- */
const sul = $('#sulcero'), fam = $('#famiglie');
function ritaglia(g) {
  const W = innerWidth, h = g.H, n = 18, giu = [], su = [];
  for (let i = 0; i <= n; i++) { const a = -1 + 2 * i / n, s = Math.sqrt(1 - a * a), x = (g.x + a * g.r * .97) * h; giu.push(`${x.toFixed(1)}px ${((1 - (g.top - g.e * g.r * s * .93)) * h + 7).toFixed(1)}px`); su.push(`${x.toFixed(1)}px ${((1 - (g.top + g.e * g.r * s * .93)) * h - 6).toFixed(1)}px`); }
  sul.style.clipPath = `polygon(${giu.join(',')},${W}px ${h}px,0 ${h}px)`; fam.style.clipPath = `polygon(0 0,${W}px 0,${su.slice().reverse().join(',')})`;
  const righe = $$('a', fam), piede = righe.map(a => a.offsetTop + a.offsetHeight);
  righe.forEach((a, i) => { const y = Math.max(piede[i], piede[i ^ 1]); const o = lim(((1 - g.top - g.e * g.r) * h - y) / 40); a.style.opacity = o; a.style.visibility = o > .02 ? 'visible' : 'hidden'; });
  // i due pulsanti se ne vanno insieme, prima che l'orlo li tocchi
  const fr = $('h1', sul); if (!fermo) $('.frase', fr).style.opacity = lim((fr.offsetTop + 4 - (1 - g.top + g.e * g.r) * h) / 34);
  const ges = $('.gesti', sul), o = fermo ? 1 : lim((ges.offsetTop - 26 - (1 - g.top + g.e * g.r) * h) / 44); ges.style.opacity = o; ges.style.visibility = o > .02 ? 'visible' : 'hidden';
}

/* ---------- avvio ---------- */
let E, O, M, accG = fermo ? 1 : 0, accV = 0, primo = true;
const im = {}; const prove = f => { try { return f(); } catch (e) { console.warn('WebGL:', e.message); return null; } };
addEventListener('pointerdown', () => 0);
async function parti() {
  const verticale = innerWidth / innerHeight < 1.2;
  const font = document.fonts.load('400 80px Overlock').catch(() => 0);
  const [fiamma, cera, muro, foto, stanza] = await Promise.all(['fiamma', 'cera', 'muro', verticale ? 'gigante-p' : 'gigante', verticale ? 'stanza-p' : 'stanza'].map(n => immagine(`media/${n}.webp`)).concat(font)); Object.assign(im, { fiamma, cera, muro, foto, stanza, verticale });
  E = prove(() => creaEroe($('#gl'), im)); if (!E) H.classList.add('nogl');
  if (E) S = prove(() => creaStanza($('#foto'), im));
  if (fermo && S) { [2, 5].forEach(i => { commuta(i, true, true); S.acc[i] = 1; }); }
  disponi(true); H.classList.remove('is-boot'); accG = 1; if (fermo) accV = 1; gsap.from('.sulcero h1, .sulcero .scatola', { y: 40, opacity: 0, duration: fermo ? 0 : .9, stagger: .12, delay: fermo ? 0 : .25, ease: 'power3.out' });
  if (!fermo) coppie.forEach((c, i) => { c.a = 9 * (i % 2 ? -1 : 1); gsap.from(c.d, { top: '-70svh', duration: 1.5, delay: .1 * i, ease: 'elastic.out(.6,.5)' }); });
  requestAnimationFrame(giro);
}
let t0 = 0; const cass = $('.vassoio'), marchio = $('#marchio');
function giro(t) {
  requestAnimationFrame(giro); if (document.hidden) return; const dt = Math.min(.05, (t - t0) / 1000 || .016); t0 = t; polso(t);
  const h = innerHeight, tot = H.scrollHeight - h, y = scrollY, pt = lim(y / tot);
  accV += (accG - accV) * (1 - Math.exp(-dt * 3.4));
  const pe = fermo ? 0 : avanti(eroeEl);
  if (E && vicino(eroeEl, 0)) { E.disegna(t, pe, accV); ritaglia(E.g); if (!fermo) dondola(t, dt, pe); }
  const ps = fermo ? 0 : avanti(stanzaEl);
  if (vicino(stanzaEl, 0)) { if (S && ps < .75) animaStanza(t, dt, ps); if (!fermo) { const c = tra(.58, .74, ps); cass.style.transform = `translateX(${(1 - dolce(c)) * 103}%)`; cass.style.visibility = c > 0 ? 'visible' : 'hidden'; const d = $('.dida'); d.style.opacity = 1 - tra(.55, .63, ps); d.style.visibility = c >= .5 ? 'hidden' : 'visible'; } }
  if (!fermo) apriColata();
  if (vicino(colEl, 2400)) chiediColata(); if (vicino(colEl, 0) && (fermo || aperta)) disegnaColata(fermo ? .8 : avanti(colEl));
  cole.forEach(o => { if (vicino(o.el, 200)) { const r = o.el.getBoundingClientRect(); cola(o, fermo ? 1 : tra(h * 1.0, h * .12, r.top)); } });
  const dur = $('.mensola'); if (im.cera && vicino(dur, 100)) { O = O || prove(() => creaPiccole($('#ore'), im)) || {}; if (O.T) { if (!toccate && !fermo) { const r = dur.getBoundingClientRect(); const o = Math.round(3 * dolce(tra(h * .55, -h * .1, r.top))); if (o !== ore) { ore = o; quante.value = o; scriviOre(); } } oreV += (ore - oreV) * (1 - Math.exp(-dt * 7)); O.disegna(t, listaOre(dur.clientWidth, dur.clientHeight)); } }
  const ban = $('.banco'); if (im.cera && vicino(ban, 100)) { M = M || prove(() => creaPiccole($('#suMisura'), im, [.5, .16, .08])) || {}; if (M.T) M.disegna(t, listaMisura(ban.clientWidth, ban.clientHeight)); }
  if (!fermo && vicino($('#colonne'), 200)) sali();
  const rc = $('#ricariche'); if (!fermo && vicino(rc, 100)) { const r = h * .2 * lim(rc.getBoundingClientRect().top / h); $('.palco', rc).style.borderRadius = `50% 50% 0 0 / ${r}px ${r}px 0 0`; }
  if (vicino(rc, 100)) ricarica(fermo ? 1 : avanti(rc));
  // candela segnatempo e marchio
  const mostra = pe > .2 || y > h * 2; tempo.classList.toggle('si', stretto() ? y > eroeEl.offsetHeight - h * .5 : mostra); $('.corpo', tempo).style.height = (100 - 88 * pt) + '%'; 
  const sotto = [...$$('#eroe,#stanza,#nascono,#durata,#misura,#ricariche,#bottega')].reverse().find(s => s.getBoundingClientRect().top < 46); const chiaroSu = sotto && (sotto.id === 'eroe' || sotto.id === 'durata' || (sotto.id === 'stanza' && giorno < .5 && ps < .66) || (sotto.id === 'misura' && $('#colonne').getBoundingClientRect().bottom > 60)); const piena = !!sotto && !['durata', 'bottega'].includes(sotto.id) && !(sotto.id === 'misura' && !chiaroSu); marchio.classList.toggle('si', piena && !fermo && pe > .28 && sotto.getBoundingClientRect().bottom > h * .95 && !(sotto.id === 'misura' && $('#colonne').getBoundingClientRect().bottom < h * .95)); apri.classList.toggle('chiara', !!sotto && sotto.id === 'durata'); marchio.style.color = chiaroSu ? '#fff6e6' : '#4a1236';
}
if (!fermo) { $$('.testo h2, .testo p, .misure h2, .scelte > *, .invito > *, .modulo > *').forEach(e => gsap.from(e, { y: 46, opacity: 0, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: e, start: 'top 92%' } }));
  $$('.misure li').forEach(l => { gsap.from($('i', l), { scaleX: 0, ease: 'none', scrollTrigger: { trigger: l, start: 'top 90%', end: 'top 48%', scrub: .5 } }); });
  $$('#fila div').forEach((d, i) => { gsap.from(d, { yPercent: 115, ease: 'power2.out', scrollTrigger: { trigger: fila, start: 'top 98%', end: 'top 55%', scrub: .6 + i * .05 } }); });
  ScrollTrigger.create({ trigger: fila, start: 'top 62%', once: true, onEnter: () => [1, 4, 8].forEach((i, k) => setTimeout(() => fila.children[i] && fila.children[i].classList.add('si'), 500 + k * 260)) }); }
let ww = innerWidth, tr; addEventListener('resize', () => { clearTimeout(tr); tr = setTimeout(() => { disponi(true); cole.forEach(o => o.ult = -1); ultF = -1; if (E && innerWidth !== ww) E.rifai(); ww = innerWidth; ScrollTrigger.refresh(); }, 160); });
if (location.hash && $(location.hash)) addEventListener('load', () => setTimeout(() => vai(location.hash, true), 400));
parti();
window.__lume = { vai, meta, get S() { return S; }, accese };
