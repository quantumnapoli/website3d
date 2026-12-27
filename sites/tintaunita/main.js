// Tintaunita. Un colore solo per tutta la pagina, e lo decide chi guarda.
import { gsap, ScrollTrigger, ridotto, telefono, dito, clamp, lerp, tratto, dolce, segui, ciclo, scorri, quandoVicino, Sequenza, trascina, righe, avvia, foto } from './_shared/engine/film/index.js';
import { TINTE } from './tinte.js';
import { creaMondo, FASCE, ATL } from './mondo.js';
import { Bagno } from './bagno.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const M = 'media/', html = document.documentElement, stato = { tinta: 0, numero: 39 };
const verticale = () => innerWidth <= 760 || innerWidth / innerHeight <= 1.05;
let ritto = verticale();
scorri();

/* ---------- il mondo ---------- */
const polvere = new Sequenza(M + 'polvere', { subito: false }), vasca = new Sequenza(M + 'vasca', { subito: false, inerzia: 0.07 });
const tela = $('#mondo'), mondo = creaMondo(tela), caricate = {};
/** Mette una foto (o una sequenza) nel mondo; si chiama quando la sezione si avvicina. */
let inArrivo = 0; // foto che stanno arrivando: hanno la precedenza sui fotogrammi dei video
function metti(nome, fonte) {
  if (caricate[nome] || !mondo.ok) return caricate[nome] || Promise.resolve(); const f = typeof fonte === 'string' ? 1 : 0; inArrivo += f;
  return (caricate[nome] = mondo.texture(nome, fonte).then(() => { caricate[nome + '!'] = true; mondo.sporco = true; }).finally(() => { inArrivo -= f; }));
}
const libera = async () => { while (inArrivo) await new Promise((r) => setTimeout(r, 60)); };
/** Come `Sequenza.carica`, ma prima i fotogrammi che servono subito. */
async function carica(seq, primi) {
  if (seq._avviata) return seq.pronta; seq._avviata = true; const d = await fetch(`${seq.base}/dati.json`).then((r) => r.json()), v = telefono ? 'p' : 'g'; seq.n = d.n; [seq.w, seq.h] = d[v];
  const ordine = [...new Set([0, ...Array.from({ length: primi }, (_, i) => i), ...[16, 8, 4, 2, 1].flatMap((k) => Array.from({ length: Math.ceil(d.n / k) }, (_, i) => i * k))])];
  const uno = async (i) => { try { seq.blob[i] = await (await fetch(`${seq.base}/${v}/${String(i).padStart(3, '0')}.webp`)).blob(); } catch { /* resta il vicino */ } };
  await uno(0); await seq._decodifica(0); seq._ok(seq); seq._disegna(true); let k = 1, fatti = 1; let ok; seq.primi = new Promise((r) => { ok = r; }); if (primi < 2) ok();
  Promise.all(Array.from({ length: 6 }, async () => { while (k < ordine.length) { await libera(); const i = ordine[k++]; if (i === undefined) return; await uno(i); seq.avanti = ++fatti / primi; if (fatti >= primi) ok(); } })); return seq.primi;
}

/* misure: W e H della parte che si vede, Hc del canvas (sul telefono arriva sotto la barra del browser) */
let W = 1, H = 1, Hc = 1, F = 56, testata = 84, titolo = 70, basso = false;
function misura() { W = tela.clientWidth || innerWidth; Hc = tela.clientHeight || innerHeight; H = $('.ferma').clientHeight || innerHeight; const c = getComputedStyle(html); F = parseFloat(c.getPropertyValue('--fascia')); testata = parseFloat(c.getPropertyValue('--testata')); ritto = verticale(); titolo = parseFloat(getComputedStyle($('#cima h1')).fontSize); basso = !ritto && H < 500; }
/** Riempie lo schermo tenendo fermo il punto (fx, fy). */
const copri = (rt, fx = 0.5, fy = 0.5, z = 1) => { const a = Math.max(H, W / rt) * z, l = a * rt; return { cx: (-(l - W) * fx + l / 2) / W, cy: (-(a - H) * fy + a / 2) / Hc, alto: a / Hc }; };
/** Mette l'oggetto della foto (riquadro 0..1) dentro un riquadro dello schermo in pixel, centrato o appoggiato (ax, ay). */
const colloca = (rt, [x0, y0, x1, y1], [x, y, w, h], ax = 0.5, ay = 0.5) => { const a = Math.min(w / ((x1 - x0) * rt), h / (y1 - y0)), l = a * rt, ow = (x1 - x0) * l, oh = (y1 - y0) * a; const px = x + (w - ow) * ax - x0 * l, py = y + (h - oh) * ay - y0 * a; return { cx: (px + l / 2) / W, cy: (py + a / 2) / Hc, alto: a / Hc }; };
const R = 16 / 9, posaDi = (p) => [p.cx, p.cy, p.alto];

/* ---------- le scene ---------- */
const immergi = { p: 0, fase: 'bianca', provata: false, attesa: 0 }, esploso = { fatto: false }, gocce = [], hero = { scoppiata: false, scroll: 0 };
const SCENE = [
  { id: 'cima', da: 0.05, daR: 0.12, chi: 0, bordi: [1, 1, 1, 1], sfuma: 0.05, cielo: true, media: () => {},
    posa: () => (ritto ? copri(1235 / 2200, 0.42, 0.5) : colloca(R, [0.21, 0.22, 0.79, 0.73], basso ? [W * 0.46, testata, W * 0.5, H - testata - F - 16] : [W * 0.18, testata, W * 0.64, H - testata - F - 170], 0.5, 0.45)),
    velo: () => (ritto ? [0.80, 0.90, 0.8] : basso ? [0, 1, 0] : [(H - F - 190) / Hc, (H - F - 60) / Hc, 0.8]),
    passo: (p) => { hero.scroll = p; const q = tratto(p, 0.02, 0.8); if (!ritto && !hero.tw?.isActive()) { polvere.vai(hero.scoppiata ? lerp(31 / 119, 1, q) : 0); mondo.set('mescola', !(polvere.avanti >= 1) ? 1 : hero.scoppiata ? 1 - tratto(q, 0, 0.012) : 0); } mondo.set('vivo', hero.scoppiata && !ridotto ? hero.vivo * (1 - tratto(q, 0, 0.012)) : 0); return hero.scoppiata && !ridotto && (ritto || q < 0.012); } },
  { id: 'immergi', da: -0.06, daR: -0.06, chi: 1, bordi: [0, 0, 0, 0], media: () => { carica(vasca, 1); metti('V', vasca); metti('VI', foto(M + 'vasca-inizio')); metti('VF', foto(M + 'vasca-fine')); }, serve: 'V',
    posa: () => (ritto ? colloca(R, [0.225, 0.22, 0.785, 0.735], [W * 0.03, H * 0.4, W * 0.94, H * 0.36], 0.5, 0.4) : (() => { const c = copri(R, 0.5, 0.6), a = c.alto * Hc, su = c.cy * Hc - a / 2, serve = testata + H * 0.022 + titolo * 1.08 - 0.212 * a; c.cy += Math.max(0, serve - su) / Hc; return c; })()) },
  { id: 'pezzi', da: 0.34, daR: 0.48, chi: 2, media: () => metti('PZT', foto(M + 'pezzi')), serve: 'PZT', posa: () => ({ cx: 0.5, cy: 0.5, alto: 1 }), passo: (p) => { pezzi(p); return false; } },
  { id: 'tela', chi: 3, ferma: true, cielo: true, media: () => metti('TE', foto(M + 'tela')), serve: 'TE', posa: (p = 0) => copri(R, ritto ? lerp(0.3, 0.6, p) : 0.5, lerp(0.9, 0.1, p), 1.12),
    velo: () => (ritto ? [(H - F - 250) / Hc, (H - F - 170) / Hc, 0.62] : [(H - F - 230) / Hc, (H - F - 120) / Hc, 0.58]),
    passo: (p) => { mondo.set('fronte', lerp(ritto ? 0.5 : 0.36, 1.5, dolce(tratto(p, 0.12, 0.8)))); mondo.set('posa', posaDi(SCENE[3].posa(p))); return spandi(); } },
  { id: 'lacci', daR: 0.33, chi: 4, ferma: true, cielo: true, bordi: [0, 0, 1, 0], bordiR: [0, 1, 1, 0], sfumaR: 0.13, media: () => metti('LA', foto(M + 'lacci')), serve: 'LA', posa: (p = 0) => { if (ritto) { const a = Math.max(H * 0.64, (W * 1.02) / R) * lerp(1.12, 1, p), l = a * R; return { cx: (0.48 * l) / W, cy: (H - a / 2) / Hc, alto: a / Hc }; } return copri(R, 0, 1, lerp(1.14, 1, p)); }, passo: (p) => { mondo.set('posa', posaDi(SCENE[4].posa(p))); return false; } },
  { id: 'passo', chi: 5, ferma: true, cielo: true, bordi: [1, 0, 1, 1], sfumaR: 0.12, media: () => metti('PA', foto(M + 'passo')), serve: 'PA', posa: (p = 0) => { if (ritto) { const a = H * 0.66, l = a * R; return { cx: (lerp(-0.23 * l, -0.52 * l, dolce(p)) + l / 2) / W, cy: a / 2 / Hc, alto: a / Hc }; } const c = copri(R, 0.5, 0), a = c.alto * Hc; c.cx += lerp(0.035, -0.015, p); c.cy = (Math.min(0, H - F - 6 - 0.95 * a) + a / 2) / Hc; return c; }, passo: (p) => { mondo.set('posa', posaDi(SCENE[5].posa(p))); mondo.set('salita', lerp(0.1, 1.22, tratto(p, 0.16, 0.8))); $('#passo').classList.toggle('salito', p > 0.42); return false; } },
  { id: 'numero', da: 0.3, daR: 0.26, chi: 6, bordi: [1, 1, 1, 1], sfuma: 0.1, media: () => metti('SU', foto(M + 'suola')), serve: 'SU', posa: () => { const k = (suola.v - 35) / 11, w = ritto ? lerp(0.72, 0.94, k) * W : lerp(0.5, 0.7, k) * W; return colloca(R, [0.16, 0.29, 0.845, 0.73], ritto ? [W * 0.03, H * 0.27, w, H * 0.38] : basso ? [W * 0.27, testata, w * 0.72, H - testata - F - 60] : [W * 0.19, testata, w, H - testata - F - 60], 0, ritto ? 0.5 : 0.62); }, passo: () => { mondo.set('posa', posaDi(SCENE[6].posa())); return false; } },
  { id: 'lavaggio', chi: 7, ferma: true, cielo: true, bordi: [0, 0, 1, 1], sfuma: 0.05, media: () => metti('LV', foto(M + 'lavaggio')), serve: 'LV', posa: () => { if (ritto) { const l = Math.min(W * 2.15, (H - F - 250) * R); return { cx: (W / 2 - 0.42 * l + l / 2) / W, cy: l / R / 2 / Hc, alto: l / R / Hc }; } const c = copri(R, 0, 0.5), fine = (c.cx * W - c.alto * Hc * R / 2 + 0.765 * c.alto * Hc * R); c.cx -= Math.max(0, fine - W * 0.68) / W; return c; } },
  { id: 'domande', da: 0.3, daR: 0.06, esceR: [0.63, 0.3], chi: 8, el: () => (ritto ? $('#domande .spazio') : $('#domande')), bordi: [1, 1, 1, 1], media: () => metti('AL', foto(M + 'alto')), serve: 'AL', posa: () => (ritto ? colloca(R, [0.215, 0.31, 0.86, 0.94], [W * 0.03, testata + 10, W * 0.99, H * 0.44], 0.3, 0.5) : colloca(R, [0.215, 0.31, 0.86, 0.94], [W * 0.5, testata, W * 0.5, H - testata - F], 0, 0.5)) },
  { id: 'avviso', da: 0.16, daR: 0.38, chi: 9, el: () => (ritto ? $('#avviso .spazio') : $('#avviso')), ultima: true, bordi: [1, 1, 1, 1], media: () => metti('PI', foto(M + 'paio')), serve: 'PI', posa: () => (ritto ? colloca(R, [0.3, 0.2, 0.87, 0.86], [W * 0.02, H * 0.4, W * 0.96, H * 0.42], 0.5, 0.5) : colloca(R, [0.35, 0.2, 0.87, 0.86], [W * 0.46, testata, W * 0.5, H - testata - F - 30], 0.5, 0.55)) },
];
SCENE.forEach((s) => { s.nodo = () => (s.el ? s.el() : $('#' + s.id)); if (s.chi) quandoVicino($('#' + s.id), s.media, '180% 0px'); });

const ferme = $$('.ferma').map((el, i) => ({ el, padre: el.parentElement, prima: !i, y: null, titolo: ridotto || i < 2 ? null : el.querySelector('h2') })), distese = $$('#scaffale,#domande,#avviso');
let attiva = null, emersa = ridotto ? 1 : 0;
/** Ogni fotogramma: quale scena c'è, quanto è fuori dalla tinta, a che punto è. */
function regia(dt) {
  let s = null, su = 1, p = 0;
  for (const x of SCENE) { const r = x.nodo().getBoundingClientRect(), a = r.top / H, b = r.bottom / H; const [e1, e0] = (ritto && x.esceR) || [1, 0.5]; if (a >= 0.5 || (b <= e0 && !x.ultima)) continue; s = x; const fondo = x.ultima ? Math.max(0, (r.top - (html.scrollHeight - innerHeight - scrollY)) / H) : 0; su = Math.min(x.chi ? tratto(a, 0.5, fondo + 0.02) : 1, x.ultima ? 1 : tratto(b, e0, e1)); p = r.height > H + 2 ? clamp(-r.top / (r.height - H)) : clamp((0.5 - a) / 0.5); break; }
  if (s && !(s.serve ? caricate[s.serve + '!'] : caricate['KV!'])) s = null; if (s?.id === 'cima') su = Math.min(su, emersa); if (s?.id === 'immergi' && immergi.vela) su = Math.min(su, immergi.vela.k);
  if (s !== attiva) { attiva = s; html.dataset.scena = s ? s.id : ''; if (s) { mondo.set('chi', s.chi); mondo.set('bordi', (ritto && s.bordiR) || s.bordi || [1, 1, 1, 1]); mondo.set('sfuma', (ritto && s.sfumaR) || s.sfuma || 0.03); mondo.set('posa', posaDi(s.posa(p))); mondo.set('velo', s.velo ? s.velo() : [0, 1, 0]); mondo.set('cielo', s.cielo ? (testata * 1.25) / Hc : 0); } else mondo.set('chi', 10); }
  // i testi non scorrono sopra le foto: compaiono quando l'oggetto è emerso e svaniscono, da fermi, mentre affonda
  for (const f of ferme) { const r = f.padre.getBoundingClientRect(), giu = clamp(H - r.bottom, 0, H), su = f.prima ? 0 : clamp(r.top, 0, H), y = Math.round(giu - su); if (y === f.y) continue; f.y = y;
    const vede = Math.min(1 - tratto(giu / H, 0.02, 0.2), 1 - tratto(su / H, 0.03, 0.17)); f.el.style.transform = y ? `translateY(${y}px)` : ''; f.el.style.opacity = vede; f.el.style.visibility = vede > 0.01 ? '' : 'hidden';
    if (f.titolo && vede > 0.3) { f.titolo.style.visibility = ''; righe(f.titolo); f.titolo = null; } }
  html.classList.toggle('fascia', distese.some((e) => { const r = e.getBoundingClientRect(); return r.top < testata && r.bottom > 0; }));
  html.classList.toggle('bianco', s?.id === 'tela' && su > 0.12 && p < 0.62); html.classList.toggle('piena', s?.id === 'tela' && p > 0.55);
  const vivo = s?.passo?.(p, dt) || false, linea = ridotto ? (su > 0.5 ? 1.3 : -0.3) : su > 0 ? lerp((ritto ? s?.daR : s?.da) ?? -0.06, 1.16, 1 - (1 - su) ** 1.7) : -0.3; mondo.set('linea', linea); mondo.set('giu', ridotto || s?.ferma ? 0 : (1 - dolce(su)) * 0.13); // le foto che toccano il bordo alto restano ferme: sale solo l'acqua
  mondo.continuo = vivo || (su > 0 && su < 1 && !!s);
}

/* ---------- 1. cima: la polvere scoppia ---------- */
hero.vivo = 0;
function scoppia(ritardo = 0) {
  hero.tw?.kill(); hero.scoppiata = false; hero.vivo = 0; mondo.set('mescola', 0); mondo.set('scoppio', 0); polvere.vai(0); if (!ritto && !(polvere.avanti >= 1)) { hero.scoppiata = true; mondo.set('mescola', 1); mondo.set('scoppio', 1); return; } if (ridotto) { hero.scoppiata = true; mondo.set('scoppio', 1); return; }
  const s = { k: 0, m: 0 }; hero.tw = gsap.timeline({ delay: ritardo, onComplete: () => { hero.scoppiata = true; gsap.to(hero, { vivo: 1, duration: 2.4 }); } })
    .to(s, { k: 1, duration: ritto ? 1.5 : 1.35, ease: 'expo.out', onUpdate: () => { polvere.vai((s.k * 31) / 119); mondo.set('scoppio', s.k); mondo.sporco = true; } }).to(s, { m: 1, duration: 0.45, onUpdate: () => mondo.set('mescola', s.m) }, '-=0.35');
}

/* ---------- 2. il bagno: si trascina giù bianca e torna su tinta ---------- */
const SOTTO = 57 / 119, presa = $('#presa'), titoloBagno = $$('#immergi h2 span'), aiuto = $('#immergi .istruzioni p'), tuffo = $('#tuffo');
/** Il titolo del bagno sta ai due lati del filo: se il nome della tinta è lungo («verde acqua») rimpicciolisce quanto basta. */
function stringi() {
  const h = titoloBagno[0].parentElement; h.style.fontSize = ''; const bordo = parseFloat(getComputedStyle($('#cima h1')).left) || 20, a = titoloBagno[0].offsetLeft, b = titoloBagno[1].offsetLeft, w = titoloBagno[1].offsetWidth;
  const k = Math.min(1, (innerWidth - bordo - b) / w, a < bordo ? (titoloBagno[0].offsetWidth + a - bordo) / titoloBagno[0].offsetWidth : 1); if (k < 1) h.style.fontSize = parseFloat(getComputedStyle(h).fontSize) * k * 0.985 + 'px';
}
function scrivi(fatta) {
  const t = TINTE[stato.tinta]; const [a, b] = fatta ? ['Adesso è', t.agg + '.'] : ['Nasce', 'bianca.']; if (titoloBagno[1].textContent === b) return; const cambia = () => { titoloBagno[0].textContent = a; titoloBagno[1].textContent = b; stringi(); }; if (!mondo.ok) { cambia(); return; }
  if (ridotto || attiva?.id !== 'immergi') cambia(); else gsap.timeline().to(titoloBagno, { yPercent: 60, opacity: 0, duration: 0.22, ease: 'power2.in' }).add(cambia).fromTo(titoloBagno, { yPercent: -60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.6, ease: 'expo.out', clearProps: 'all' });
  aiuto.innerHTML = fatta ? 'Tela, gomma e lacci in una volta&nbsp;sola. Gocciola ancora.' : 'Prendila e portala giù nella&nbsp;tinta.'; tuffo.textContent = fatta ? 'Rifallo da capo' : 'Immergila'; presa.classList.toggle('fatta', fatta);
}
function daCapo(tieni) { if (!mondo.ok) { scrivi(true); return; } if (!tieni) { immergi.tw?.kill(); immergi.vela = null; } immergi.fase = 'bianca'; immergi.p = 0; vasca.vai(0, true); vasca.p = 0; scrivi(false); }
/** Finisce da sola il gesto: giù fino in fondo, una pausa, poi su. */
function finisci(da = immergi.p) {
  immergi.tw?.kill(); if (ridotto) { immergi.p = 1; immergi.fase = 'tinta'; vasca.vai(1, true); scrivi(true); return; }
  const tl = gsap.timeline({ onUpdate: () => vasca.vai(immergi.p), onComplete: () => { immergi.fase = 'tinta'; } }); immergi.tw = tl; immergi.fase = 'sola';
  if (da < SOTTO) tl.to(immergi, { p: SOTTO, duration: 0.35 + 1.5 * (1 - da / SOTTO), ease: 'power1.in' }).to(immergi, { p: 0.52, duration: 0.3, ease: 'none' });
  tl.to(immergi, { p: 1, duration: 2.7 * (1 - Math.max(da, 0.5)) * 2, ease: 'power2.out' }).add(() => scrivi(true), da < SOTTO ? '>-2.1' : '<0.3');
}
{ let y0 = 0, base = 0, mosso = 0; const corsa = () => H * 0.32;
  trascina(presa, { asse: 'y', inizio: () => { immergi.provata = true; mosso = 0; if (immergi.fase === 'tinta') return; immergi.tw?.kill(); base = immergi.p; y0 = 0; immergi.fase = immergi.p >= SOTTO ? 'su' : 'giu'; },
    muovi: (g) => { if (g.tasto) return; mosso = Math.max(mosso, Math.abs(g.ty)); if (immergi.fase === 'tinta') return; const d = (g.ty - y0) / corsa();
      if (immergi.fase === 'giu') { immergi.p = clamp(base + d * SOTTO, 0, SOTTO); if (immergi.p >= SOTTO) { immergi.fase = 'su'; y0 = g.ty; base = SOTTO; } } else if (immergi.fase === 'su') { if (d > 0) y0 = g.ty; immergi.p = clamp(base - d * 0.52, SOTTO, 1); if (immergi.p > 0.7) scrivi(true); } vasca.vai(immergi.p); },
    fine: () => { if (immergi.fase === 'tinta') { if (mosso < 8) rifai(); return; } if (mosso < 8 || immergi.fase === 'su' || immergi.p > SOTTO * 0.32) finisci(); else { immergi.fase = 'bianca'; immergi.tw = gsap.to(immergi, { p: 0, duration: 0.7, ease: 'power2.out', onUpdate: () => vasca.vai(immergi.p) }); } } });
  presa.style.touchAction = 'none'; }
/** Affonda la scena nella tinta e ne tira fuori una bianca, poi la immerge. */
function rifai() { if (ridotto) { daCapo(); return; } immergi.fase = 'sola'; immergi.tw?.kill(); const s = { k: 1 }; immergi.vela = s; immergi.tw = gsap.timeline().to(s, { k: 0, duration: 0.55, ease: 'power2.in' }).add(() => { daCapo(true); immergi.fase = 'sola'; }).to(s, { k: 1, duration: 0.7, ease: 'power2.out', onComplete: () => { immergi.vela = null; immergi.fase = 'bianca'; immergi.provata = false; immergi.attesa = 1.2; } }); }
tuffo.addEventListener('click', () => { immergi.provata = true; if (immergi.fase === 'tinta') rifai(); else if (immergi.fase !== 'sola') finisci(); });
SCENE[1].passo = (p, dt) => {
  mondo.set('ferma', [caricate['VI!'] && vasca.p < 0.004 ? 1 : 0, caricate['VF!'] ? tratto(vasca.p, 0.985, 0.999) : 0]);
  if (!immergi.provata && immergi.fase === 'bianca' && !ridotto && p > 0.02 && p < 0.98 && !bagno.fase) { immergi.attesa -= dt; if (immergi.attesa < 0) finisci(0); }
  return !!immergi.vela; };
immergi.attesa = 2.6; if (!mondo.ok) immergi.fase = 'tinta';

/* ---------- 3. i pezzi ---------- */
const sezPezzi = $('#pezzi'), righePezzi = $$('#pezzi li'), ALTI = FASCE.map((f) => f[1] * ATL[1]); // lacci, linguetta, tomaia, soletta, suola, fronte della suola
let quale = -1; const presenza = [0, 1, 1, 1, 1, 1];
righePezzi.forEach((li, i) => { li.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') quale = i; }); li.addEventListener('pointerleave', () => { quale = -1; }); });
function pezzi(p) {
  const e = (i) => dolce(tratto(p, 0.14 + i * 0.045, 0.44 + i * 0.045)), alto = ALTI.slice(0, 5).reduce((a, b) => a + b, 0) - 5 * 28; let k, y, passo, cx;
  if (ritto) { k = (W * 0.86) / 1480; const testo = Math.max(44, (H - testata - F - 24 - alto * k) / 5); if (alto * k + testo * 5 > H - testata - F - 12) k = (H - testata - F - 12 - testo * 5) / alto; passo = testo; y = testata + 2; cx = 0.5; } else { const spazio = H - testata - F - 34; k = Math.min((W * 0.4) / 1480, (spazio * 0.8) / alto); passo = (spazio - alto * k) / 4; y = testata + 6; cx = 0.5; }
  const centri = []; for (let i = 0; i < 5; i++) { const h = (ALTI[i] - 28) * k; centri.push(y + h / 2); y += h + passo; }
  const intera = H * (ritto ? 0.62 : 0.6), k0 = ritto ? k : k * 1.42, x = e(0), K = lerp(k0, k, dolce(tratto(p, 0.12, 0.42)));
  const insieme = [[0, -430, 0], [-40, -300, 0.192], [0, -218, 0], [0, -30, 0], [0, 0, 0]], PZ = [];
  for (let i = 0; i < 6; i++) { const j = Math.min(i, 4), u = [e(3), e(2), e(1), e(1.5), e(0)][j], m = insieme[j], vero = i === 0 ? tratto(p, 0.24, 0.4) : i === 3 ? tratto(p, 0.2, 0.26) : 1, meta = quale >= 0 && p > 0.5 && quale !== j ? 0.16 : 1; presenza[i] = segui(presenza[i], meta, 9, 1 / 60);
    PZ.push((cx * W + lerp(m[0] * K, 0, u)) / W, lerp(intera + m[1] * K, centri[j], u) / Hc, vero * (meta < 1 || presenza[i] < 0.99 ? presenza[i] : 1), lerp(m[2], 0, u)); }
  mondo.set('PZ', PZ); mondo.set('unita', K); mondo.set('css', [W, Hc]); sezPezzi.classList.toggle('aperto', p > 0.15);
  righePezzi.forEach((li, i) => { const h = (ALTI[i] - 28) * k; li.style.top = (ritto ? centri[i] + h / 2 + 8 : centri[i]) + 'px'; li.classList.toggle('vivo', p > 0.42 + i * 0.05); }); return x;
}

/* ---------- 4. la tela: una goccia dove tocchi ---------- */
{ let ux = 0, uy = 0; const z = $('#tela .ferma'), versa = (e, forte) => { const r = z.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (!forte && Math.hypot(x - ux, y - uy) < 90) return; ux = x; uy = y; if (gocce.length >= 6) gocce.shift(); gocce.push({ x: x / W, y: y / Hc, t: 0, r: forte ? 0.24 : 0.13 }); mondo.sporco = true; };
  z.addEventListener('pointerdown', (e) => versa(e, true)); z.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') versa(e, false); }); }
let ultimo = 0;
function spandi() { const ora = performance.now() / 1000, dt = Math.min(0.05, ora - ultimo); ultimo = ora; if (!gocce.length) return false; const g = new Array(24).fill(0); let vive = false; gocce.forEach((k, i) => { k.t += dt; g[i * 4] = k.x; g[i * 4 + 1] = k.y; g[i * 4 + 2] = k.r * (1 - Math.exp(-k.t * 1.5)); if (k.t < 5) vive = true; }); mondo.set('GO', g); return vive; }

/* ---------- 7. lo scaffale e la barra delle tinte ---------- */
const barra = $('#tinte'), blocchi = TINTE.map((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.style.setProperty('--c', t.base); b.style.setProperty('--i', t.ink); b.innerHTML = `<span>${t.nome}</span>`; b.setAttribute('aria-label', t.nome); b.tabIndex = i ? -1 : 0; barra.append(b); return b; });
const celle = TINTE.map((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.style.setProperty('--i', t.ink); b.innerHTML = `<span>${t.nome}</span>`; b.setAttribute('aria-label', t.nome); $('.celle').append(b); b.addEventListener('click', (e) => scegli(i, e.clientX ? e.clientX / innerWidth : 0.5)); return b; });
function sistemaCelle() {
  const X = [62, 507, 908, 1307, 1708, 2140], Y = [100, 622, 1140]; celle.forEach((b, i) => { const c = i % 5, r = Math.floor(i / 5), q = ritto ? [(i % 2) * 50, Math.floor(i / 2) * 20 + 0.8, 50, 18] : [(X[c] - 50) / 21, (Y[r] + 12 - 60) / 11.35, (X[c + 1] - X[c]) / 21, (Y[r + 1] - Y[r] - 18) / 11.35]; ['left', 'top', 'width', 'height'].forEach((k, j) => { b.style[k] = q[j] + '%'; }); b.style.setProperty('--dentro', ritto ? '5%' : [18, 8, 6, 6, 6][i % 5] + '%'); }); }
{ // sul telefono si può scorrere il dito sulla barra: il nome compare sotto il dito, al rilascio si sceglie
  let id = null; const sotto = (e) => blocchi.findIndex((b) => { const r = b.getBoundingClientRect(); return e.clientX >= r.left && e.clientX < r.right; }), segna = (k) => blocchi.forEach((b, i) => b.classList.toggle('sotto', i === k));
  barra.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') return; id = e.pointerId; barra.setPointerCapture(id); segna(sotto(e)); }); barra.addEventListener('pointermove', (e) => { if (e.pointerId === id) segna(sotto(e)); });
  barra.addEventListener('pointerup', (e) => { if (e.pointerId !== id) return; id = null; const k = sotto(e); segna(-1); if (k >= 0) scegli(k); }); barra.addEventListener('pointercancel', () => { id = null; segna(-1); });
  barra.addEventListener('click', (e) => { const k = blocchi.indexOf(e.target.closest('button')); if (k >= 0 && (e.detail === 0 || e.pointerType === 'mouse')) scegli(k); });
  barra.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const k = (blocchi.indexOf(document.activeElement) + d + TINTE.length) % TINTE.length; blocchi.forEach((b, i) => { b.tabIndex = i === k ? 0 : -1; }); blocchi[k].focus(); }); }

const lum = (h) => [1, 3, 5].reduce((s, i, k) => s + (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2 * [0.2126, 0.7152, 0.0722][k], 0);
/** Scrive la tinta ovunque: variabili del CSS, shader, parole, barra del browser, icona. */
function applica(i) {
  stato.tinta = i; const t = TINTE[i], s = html.style; s.setProperty('--base', t.base); s.setProperty('--ink', t.ink); s.setProperty('--tenue', t.tenue); s.setProperty('--su-bianco', lum(t.ink) > 0.4 ? t.base : t.ink); ['B', 'O', 'U'].forEach((k) => mondo.ok && mondo.set(k, t[k]));
  [blocchi, celle].forEach((l) => l.forEach((b, k) => b.setAttribute('aria-pressed', k === i))); $$('[data-agg]').forEach((e) => { e.textContent = 'maiuscola' in e.dataset ? t.agg[0].toUpperCase() + t.agg.slice(1) : t.agg; });
  $('meta[name=theme-color]').content = t.base; $('link[rel=icon]').href = `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><path fill='${t.base.replace('#', '%23')}' d='M0 0h32v32H0z'/></svg>`;
}
const bagno = ridotto ? { ok: false } : new Bagno($('#bagno'));
/** Il gesto del sito: la tinta scelta sale, copre tutto, e quando scende è cambiata la pagina. */
function scegli(i, x) {
  if (i === stato.tinta && !bagno.fase) return; if (bagno.fase && bagno.verso === i) return; bagno.verso = i; html.classList.remove('aperto'); menu(false);
  const cambia = () => { applica(i); daCapo(); immergi.provata = false; immergi.attesa = 1.9; if (attiva?.id === 'cima' && hero.scroll < 0.25) scoppia(0.62); else { hero.scoppiata = true; } };
  if (!bagno.ok) { cambia(); return; } const r = blocchi[i].getBoundingClientRect();
  bagno.parti({ x: x ?? (r.left + r.width / 2) / innerWidth, tinta: TINTE[i], base: (F * 0.8) / innerHeight, coperta: () => { cambia(); inzuppa(); }, finita: () => { bagno.verso = -1; } });
}
/** Appena uscita dal bagno la scarpa è bagnata: ombre più fonde e luci più accese, che si asciugano in tre secondi. */
const bagnata = { v: 0 };
function inzuppa() { bagnata.v = 1; mondo.set('bagnata', 1); gsap.killTweensOf(bagnata); gsap.to(bagnata, { v: 0, duration: 3, delay: 1.1, ease: 'power1.inOut', onUpdate: () => mondo.set('bagnata', bagnata.v) }); }

/* ---------- 8. il numero ---------- */
const suola = { v: stato.numero }, numeri = $('.numeri');
{ const tasti = Array.from({ length: 12 }, (_, i) => { const n = 35 + i, b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.textContent = n; numeri.append(b); return b; });
  const vai = (n, fuoco) => { stato.numero = n; tasti.forEach((b, i) => { b.setAttribute('aria-checked', 35 + i === n); b.tabIndex = 35 + i === n ? 0 : -1; }); if (fuoco) tasti[n - 35].focus(); $$('[data-numero]').forEach((e) => { e.textContent = n; }); gsap.to(suola, { v: n, duration: ridotto ? 0.01 : 0.9, ease: 'elastic.out(1,.75)', overwrite: true }); };
  tasti.forEach((b, i) => { b.addEventListener('click', () => vai(35 + i)); b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); vai(35 + ((i + d + 12) % 12), true); } }); }); vai(stato.numero); suola.v = stato.numero; }

/* ---------- 11. avviso ---------- */
$('#modulo').addEventListener('submit', (e) => { e.preventDefault(); const m = $('#mail'), ok = m.value.trim() && m.checkValidity(); m.setAttribute('aria-invalid', !ok); $('#esito').textContent = ok ? 'È una prova: non abbiamo inviato né salvato niente.' : 'Controlla l’indirizzo email.'; if (!ok) m.focus(); });

/* ---------- menu e testi ---------- */
const apri = $('.apri'); function menu(si) { html.classList.toggle('aperto', si); apri.setAttribute('aria-expanded', si); apri.textContent = si ? 'Chiudi' : 'Menu'; }
apri.addEventListener('click', () => menu(!html.classList.contains('aperto'))); $('#voci').addEventListener('click', (e) => { if (e.target.closest('a')) menu(false); }); addEventListener('keydown', (e) => { if (e.key === 'Escape') menu(false); });
{ const v = $$('.testa nav a'), o = new IntersectionObserver((x) => x.forEach((e) => { if (e.isIntersecting) v.forEach((a) => a.toggleAttribute('aria-current', a.hash === '#' + e.target.id)); }), { rootMargin: '-45% 0px -45% 0px' }); $$('main > section').forEach((s) => o.observe(s)); }
/** I titoli salgono da dietro una riga quando la loro scena è emersa. */
function titoli() { if (ridotto) return; ferme.forEach((f) => { if (f.titolo) f.titolo.style.visibility = 'hidden'; }); $$('#scaffale h2,#domande h2,#modulo h2').forEach((el) => { el.style.visibility = 'hidden'; const o = new IntersectionObserver((v) => { if (!v[0].isIntersecting) return; o.disconnect(); el.style.visibility = ''; righe(el); }, { rootMargin: '0px 0px -9% 0px' }); o.observe(el); }); }

/* ---------- avvio ---------- */
function sistema() { misura(); stringi(); if (attiva) { const s = attiva; attiva = null; s.velo && mondo.set('velo', s.velo()); } sistemaCelle();
  const v = SCENE[1].posa(), a = v.alto * Hc, l = a * R, x0 = v.cx * W - l / 2, y0 = v.cy * Hc - a / 2; html.style.setProperty('--filo', x0 + 0.4965 * l + 'px'); Object.assign(presa.style, { left: Math.max(0, x0 + 0.22 * l) + 'px', top: y0 + 0.2 * a + 'px', width: Math.min(W, 0.57 * l) + 'px', height: 0.55 * a + 'px' }); }
let largo = innerWidth; addEventListener('resize', () => { if (dito && innerWidth === largo) return; largo = innerWidth; const prima = ritto; sistema(); if (prima !== ritto) { delete caricate.KV; delete caricate['KV!']; metti('KV', foto(M + (ritto ? 'kvp' : 'kv'))); if (!ritto) { carica(polvere, 32); metti('P', polvere); } } });
applica(0); if (!mondo.ok) scrivi(true); sistema(); mondo.set('scoppio', 0); ScrollTrigger.config({ ignoreMobileResize: true });
const attese = [metti('KV', foto(M + (ritto ? 'kvp' : 'kv')))]; if (!ritto && mondo.ok) { attese.push(Promise.race([carica(polvere, 32), attese[0].then(() => new Promise((r) => setTimeout(r, 1800)))])); metti('P', polvere); }
const passoBarra = (k) => blocchi.forEach((b, i) => b.style.setProperty('--su', clamp(k * TINTE.length - i))); let avanti = 0; const via = ciclo((dt) => { avanti = segui(avanti, ritto ? 1 : Math.max(0.15, polvere.avanti || 0), 5, dt); passoBarra(avanti); });
await avvia(attese); via(); passoBarra(1); sistema(); titoli(); ciclo(regia);
const h1 = $('#cima h1'), adesso = $('.adesso');
if (!ridotto) { const s = { k: 0 }; gsap.to(s, { k: 1, duration: 1.25, ease: 'power2.inOut', onUpdate: () => { emersa = s.k; } }); scoppia(0.85); h1.style.visibility = adesso.style.visibility = 'hidden'; gsap.delayedCall(0.95, () => { h1.style.visibility = ''; righe(h1, { durata: 1.2 }); }); gsap.delayedCall(1.35, () => { adesso.style.visibility = ''; gsap.from(adesso, { opacity: 0, y: 14, duration: 0.7, ease: 'power3.out' }); }); } else { scoppia(); hero.vivo = 0; if (!ritto) { polvere.vai(31 / 119); mondo.set('mescola', 1); } }
