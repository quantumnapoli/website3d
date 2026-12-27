// TERRAMOSSA, regia. Un solo ciclo di disegno: ogni scena riceve quante schermate sono passate dal suo inizio.
import { smoothScroll, createPointer, isMobile, reducedMotion } from './_shared/engine/flat/index.js';
import { Vaso } from './vaso.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement, { PI } = Math, G = PI * 2;
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), tra = (t, a, b) => cl((t - a) / (b - a)), li = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), fonde = (a, b, t) => { a = rgb(a); b = rgb(b); return `rgb(${a.map((v, i) => Math.round(mix(v, b[i], t))).join(' ')})`; };
const fermo = reducedMotion || new URLSearchParams(location.search).has('fermo'); if (fermo) { root.classList.add('fermo'); $('#mensola').classList.add('piena', 'scura'); }
const lenis = fermo ? null : smoothScroll(), P = fermo ? null : createPointer();
const crea = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };

/* i sette smalti delle tazze: a = verso del manico nella foto, r = raggio del corpo */
const TAZZE = [
  { f: 'cobalto', n: 'Cobalto', a: -25, r: .627, p: 'Blu profondo, più scuro dove lo smalto si raccoglie sul fondo.' },
  { f: 'lampone', n: 'Lampone', a: -167, r: .634, p: 'Rosa acceso con piccole macchie chiare: si formano da sole mentre il forno si raffredda.' },
  { f: 'celadon', n: 'Celadon', a: -125, r: .616, p: 'Verde acqua trasparente. Lascia vedere la terra e i suoi puntini.' },
  { f: 'senape', n: 'Senape', a: -64, r: .629, p: 'Giallo caldo, marrone sul bordo dove lo smalto è più sottile.' },
  { f: 'nuvola', n: 'Nuvola', a: 101, r: .61, p: 'Azzurro chiaro e lattiginoso, liscio come una pietra di fiume.' },
  { f: 'muschio', n: 'Muschio', a: 132, r: .625, p: 'Verde scuro a chiazze. Non ne escono mai due uguali.' },
  { f: 'sabbia', n: 'Sabbia', a: 35, r: .614, p: 'La più chiara, con i puntini di ferro bene in vista.' },
];
const SMALTI = [['cobalto', 'Cobalto', '#f7cf4a'], ['nuvola', 'Nuvola', '#ff9b85'], ['celadon', 'Celadon', '#ffb3c4'], ['senape', 'Senape', '#93d3ee'], ['rosso', 'Pomodoro', '#a9dcb4'], ['lampone', 'Lampone', '#bfe6f2'], ['sabbia', 'Sabbia', '#7fb6f5'], ['muschio', 'Muschio', '#ffbf47']];
const FORME = [['goccia', 'Goccia'], ['bottiglia', 'Bottiglia'], ['torre', 'Torre']];

/* misure: si leggono solo al ridimensionamento */
let W = 0, H = 0, vh = 0, dpr = 1; const zone = new Map(), alCambio = [];
function misura() {
  const w = root.clientWidth, h = $('#scena').offsetHeight; if (fermo) vh = innerHeight; else vh = h; if (w === W && vh === H) { zoneLeggi(); return; }
  W = w; H = vh; dpr = Math.min(devicePixelRatio || 1, isMobile ? 1.6 : 1.5); zoneLeggi(); alCambio.forEach((f) => f());
}
function zoneLeggi() { for (const s of $$('main > section, .coppia > section')) { const r = s.getBoundingClientRect(); zone.set(s.id, { a: r.top + scrollY, h: r.height }); } }
const stretto = () => W <= 860;
const tela = (c, w, h) => { const x = Math.round(w * dpr), y = Math.round(h * dpr); if (c.width !== x || c.height !== y) { c.width = x; c.height = y; } };

/* ---------- apertura: tornio dall'alto ---------- */
const ruota = $('#ruota'), orbita = $('#orbita'), nome = $('#nome'), invito = $('#invito'), film = $('#film'), cf = film.getContext('2d'), tornio = $('#tornio');
nome.innerHTML = [...'terramossa'].map((c) => `<b aria-hidden="true">${c}</b>`).join(''); nome.setAttribute('aria-label', 'Terramossa Ceramiche');
const lettere = $$('b', nome);
const inOrbita = TAZZE.map((t, i) => { const d = crea('div', '', `<i></i><img src="media/${t.f}.webp" alt="" width="560" height="560">`); orbita.append(d); return { ...t, d, i: d.firstChild, k: [1, .9, 1.06, .94, 1.03, .92, .98][i], z: [1, .5, .8, .35, .9, .6, .45][i] }; });
let giro = -.55, spinta = 0;

/* fotogrammi del vaso che cresce: compressi in memoria, decodificati solo vicino a quello in mostra */
const NF = 108, blob = new Array(NF), bmp = new Map(), corso = new Set(); let quiF = 0, filmNuovo = true, filmAvviato = false, ultimoF = -1;
const RAG = isMobile ? 8 : 11;
function decodifica(k) { if (k < 0 || k >= NF || !blob[k] || bmp.has(k) || corso.has(k)) return; corso.add(k); createImageBitmap(blob[k]).then((b) => { corso.delete(k); if (Math.abs(k - quiF) > RAG + 5) return b.close(); bmp.set(k, b); filmNuovo = true; }, () => corso.delete(k)); }
function caricaFilm() {
  if (filmAvviato) return; filmAvviato = true; const dir = `media/${isMobile ? 'cresce-p' : 'cresce'}/`, ord = [];
  for (const [a, p] of [[0, 8], [4, 8], [2, 4], [1, 2]]) for (let k = a; k < NF; k += p) ord.push(k);
  let j = 0; const uno = async () => { while (j < ord.length) { const k = ord[j++]; try { const r = await fetch(`${dir}${String(k).padStart(3, '0')}.webp`); if (r.ok) { blob[k] = await r.blob(); if (Math.abs(k - quiF) <= RAG) decodifica(k); } } catch { /* resta il fotogramma vicino */ } } };
  for (let i = 0; i < 6; i++) uno();
}
function puntaFilm(f) { quiF = Math.round(f); for (let e = 0; e <= RAG; e++) { decodifica(quiF + e); if (e) decodifica(quiF - e); } for (const [k, b] of bmp) if (Math.abs(k - quiF) > RAG + 5) { b.close(); bmp.delete(k); } }
function disegnaFilm(f, zoom = 1) {
  const k = Math.round(f); if (k === ultimoF && !filmNuovo) return; let best, d = 99, bk = 0; for (const [q, b] of bmp) if (Math.abs(q - k) < d) { d = Math.abs(q - k); best = b; bk = q; } if (!best) return; filmNuovo = false; ultimoF = bk === k ? k : -1;
  const w = film.width, h = film.height, s = Math.max(w / best.width, h / best.height) * zoom, fx = isMobile ? .5 : .46; let x = w * .5 - best.width * s * fx; x = cl(x, w - best.width * s, 0);
  cf.imageSmoothingQuality = 'high'; cf.drawImage(best, x, (h - best.height * s) * .55, best.width * s, best.height * s);
}

/* smalto che cola: serve a passare da un colore all'altro */
class Colata {
  constructor(c, colore, chiaro, seme = 1) { this.c = c; this.x = c.getContext('2d'); this.col = colore; this.chi = chiaro; let r = seme; const cs = () => (r = (r * 16807) % 2147483647) / 2147483647; this.g = Array.from({ length: 40 }, () => ({ l: .55 + cs() * .7, q: .45 + cs() * .55, v: .7 + cs() * .8, f: cs() })); this.p = -1; }
  disegna(p, w, h) { // p 0..1: da nulla a tutto pieno
    if (p === this.p && this.w === w) return; this.p = p; this.w = w; const { x, c } = this; tela(c, w, h); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h); if (p <= 0) return; x.fillStyle = this.col; if (p >= 1) { x.fillRect(0, 0, w, h); return; }
    const u = Math.max(34, Math.min(w / 13, 96)), testa = h * 1.25 * Math.pow(p, 1.55) - 30, cime = []; let q = -u * .4, i = 0;
    const pa = new Path2D(); pa.moveTo(-60, -60); pa.lineTo(-60, testa);
    while (q < w + u) { const g = this.g[i++ % 40], l = u * g.l, s = u * .55 * (.5 + g.f), giu = testa + s * .5 + h * .62 * g.q * Math.min(1, p * 2.2 * g.v) * (1 - p * .3), v = Math.min(s / 2, 26); 
      pa.lineTo(q, testa); pa.bezierCurveTo(q + v, testa, q + v, testa + v, q + v, testa + v * 1.6); const a = q + v, b = a + l; pa.lineTo(a + l * .10, giu - l * .9); pa.bezierCurveTo(a - l * .04, giu - l * .2, a + l * .08, giu + l * .24, a + l / 2, giu + l * .24); pa.bezierCurveTo(b - l * .08, giu + l * .24, b + l * .04, giu - l * .2, b - l * .10, giu - l * .9); pa.lineTo(b, testa + v * 1.6); pa.bezierCurveTo(b, testa + v, b, testa, b + v, testa); cime.push([a, giu, l]); q = b + v; }
    pa.lineTo(w + 80, testa); pa.lineTo(w + 80, -60); pa.closePath(); x.save(); x.shadowColor = 'rgb(10 14 40 / .42)'; x.shadowBlur = 26 * dpr; x.shadowOffsetX = 8 * dpr; x.shadowOffsetY = 14 * dpr; x.fill(pa); x.restore();
    x.save(); x.clip(pa); for (const [a, g, l] of cime) { const gr = x.createLinearGradient(a, 0, a + l, 0); gr.addColorStop(0, 'rgb(0 0 0 / .02)'); gr.addColorStop(.3, 'rgb(255 255 255 / .30)'); gr.addColorStop(.52, 'rgb(255 255 255 / 0)'); gr.addColorStop(1, 'rgb(0 0 0 / .16)'); x.globalAlpha = 1; x.fillStyle = gr; const t0 = Math.round(testa + l * .4), n = 30, z = Math.max(1, Math.round(l * .03)); for (let k = 0; k < n; k++) { x.globalAlpha = (k + 1) / n; x.fillRect(a, t0 + k * z, l, k === n - 1 ? h * 2 : z); } x.globalAlpha = 1;
      const r = x.createRadialGradient(a + l * .36, g - l * .1, 0, a + l * .36, g - l * .1, l * .2); r.addColorStop(0, this.chi); r.addColorStop(.35, this.chi); r.addColorStop(1, 'rgb(255 255 255 / 0)'); x.fillStyle = r; x.save(); x.translate(a + l * .36, g - l * .1); x.scale(.62, 1.35); x.translate(-(a + l * .36), -(g - l * .1)); x.fillRect(a, g - l, l, l * 2); x.restore(); }
    x.restore();
  }
}
const colata = new Colata($('#colata'), '#a9dcb4', 'rgb(255 255 255 / .85)', 77);
const passoA = $('#passoTerra'), passoB = $('#passoTornio');
const entra = (e, t, a, b, su = 40) => { const v = tra(t, a, a + .22) * (1 - tra(t, b - .2, b)), vis = v > .002; if (e._v !== vis) { e._v = vis; e.style.visibility = vis ? 'visible' : 'hidden'; } if (!vis) return; const q = t < (a + b) / 2 ? 1 - li(tra(t, a, a + .3)) : -li(tra(t, b - .3, b)); e.style.opacity = v; e.style.transform = `translateY(calc(var(--c, 0%) + ${(q * su).toFixed(1)}px))`; };

function apertura(s, dt, T) {
  const m = stretto(), z = li(tra(s, .55, 1.75)), D = m ? Math.min(W * 1.5, H * .82) : Math.min(H * 1.2, W * .72), cx0 = m ? W * .5 : W * .235, cy0 = m ? H * .5 + W * .52 : H * .52, fx = W * .5, fy = H * .47, cx = mix(cx0, fx, li(tra(s, .4, 1.4))), cy = mix(cy0, fy, li(tra(s, .4, 1.4))), sc = Math.pow(4.4, z);
  giro += dt * (.16 + spinta); const px = P ? P.x : 0, py = P ? P.y : 0, ga = giro + s * 2.1, R = D / 2, rr = R * (m ? .74 : .765);
  if (s < 2) {
    ruota.style.visibility = 'visible'; ruota.style.transform = `translate(${cx - 50 * sc * D / 100}px, ${cy - 50 * sc * D / 100}px) scale(${sc * D / 100})`; ruota.style.transformOrigin = '0 0';
    inOrbita.forEach((t, i) => { const a = ga + i * G / 7, L = D * (m ? .40 : .405) * t.k * (1 + z * 1.1), fuori = rr * (1 + z * 3.4 * (.7 + t.z * .5)), x = cx + Math.cos(a) * fuori + px * 22 * t.z, y = cy + Math.sin(a) * fuori + py * 22 * t.z, off = 7 + 16 * t.z + z * 90; t.d.style.width = t.d.style.height = L + 'px'; t.d.style.transform = `translate(${x - L / 2}px, ${y - L / 2}px)`; t.d.lastChild.style.transform = `rotate(${(a * 180 / PI - t.a + 90).toFixed(2)}deg)`; const b = L * t.r * 1.2; t.i.style.cssText = `width:${b}px;height:${b}px;left:${(L - b) / 2 + off}px;top:${(L - b) / 2 + off * 1.15}px;opacity:${(1 - z * .7).toFixed(2)}`; });
    tornio.playbackRate = cl(.7 + s * .9 + spinta, .5, 2.2);
  } else ruota.style.visibility = 'hidden';
  orbita.style.visibility = s < 1.8 ? 'visible' : 'hidden';
  const e = li(tra(s, .25, .95)); if (m) { nome.style.opacity = 1 - tra(s, .3, .62); nome.style.transform = `translateY(${(-tra(s, .3, .62) * 70).toFixed(1)}px)`; } else lettere.forEach((b, i) => { b.style.transform = `translate(${(e * e * (i - 3) * W * .05).toFixed(1)}px, ${(li(tra(s, .2 + i * .035, .8 + i * .035)) * H * .55).toFixed(1)}px) rotate(${(e * (i % 2 ? 14 : -10)).toFixed(1)}deg)`; }); nome.style.visibility = s < 1.25 ? 'visible' : 'hidden';
  const v = 1 - tra(s, .25, .6); invito.style.opacity = v; invito.style.transform = `translateY(${-(1 - v) * 70}px)`; invito.style.visibility = v > 0 ? 'visible' : 'hidden';
  if (s > .1) caricaFilm(); const f = tra(s, 1.1, 5.55) * (NF - 1);
  if (s > .6 && s < 7.7) { puntaFilm(f); const ap = li(tra(s, 1.05, 1.95)); film.style.visibility = ap > 0 ? 'visible' : 'hidden'; film.style.clipPath = ap < 1 ? `circle(${(ap * Math.hypot(W, H) * .62).toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)` : 'none'; if (ap > 0) disegnaFilm(f, 1.03); } else if (s <= .6) film.style.visibility = 'hidden';
  if (fermo) return; entra(passoA, s, 1.95, 3.35); entra(passoB, s, 3.6, 5.5); colata.disegna(tra(s, 5.2, 6.3), W, H);
}

/* ---------- forno: biscotto, smalto, seconda cottura ---------- */
const glF = $('#gl'), scF = $('#scenaF'), gradi = $('#gradi'), gN = $('b', gradi), tappe = $$('#tappe > div'); let VF = null, coloreF = 'scura';
const anello = crea('div'); anello.style.cssText = 'position:absolute;border-radius:50%;left:0;top:0;width:1200px;height:1200px;margin:-600px;will-change:transform;background:#f7cf4a;transform:scale(0)'; scF.prepend(anello);
tappe.forEach((e) => e.style.setProperty('--c', stretto() ? '0%' : '-50%'));
function statoF(s, T) {
  const m = stretto(), S = VF.s, c1 = li(tra(s, .25, .8)) * (1 - li(tra(s, .95, 1.5))), c2 = li(tra(s, 3.35, 3.9)) * (1 - li(tra(s, 4.05, 4.75))), cal = Math.max(c1, c2), w = W * dpr, h = H * dpr;
  const giu = li(tra(s, 1.95, 2.6)) * (1 - li(tra(s, 2.7, 3.3))), pozza = li(tra(s, 1.6, 2.05)) * (1 - li(tra(s, 2.85, 3.35)));
  const HV = h * (m ? .56 : .82), base = h * (m ? .93 : .93), cx = w * (m ? .5 : .66), alt = giu * HV * .44; VF.posa(cx, base - h * .05 * pozza + alt - HV * .13 * pozza * (1 - giu), HV);
  S.pool = mix(h * 1.5, base - HV * .30, pozza); S.poolB = pozza > 0 ? h * .16 : 0; const li0 = (S.pool - VF.b[1]) / HV; if (s < 1.9) S.dip = 1; else if (s > 2.62) S.dip = .245; else S.dip = 1; 
  S.dip = Math.max(.245, S.dip); if (s > 1.9 && s <= 2.62) S.dip = cl(li0 + .09 * (1 - tra(s, 2.4, 2.6)), .245, 1); if (S.dip >= .99) S.dip = 1;
  S.bis = li(tra(s, .7, 1.05)); S.wet = 1 - tra(s, 0, .4); S.heat = cal; S.fired = li(tra(s, 3.8, 4.05)); S.dipI = S.poolI = 4; S.rot = T * .5 + s * 1.6; S.ombra = 1 - pozza;
  return { cal, c1, c2 };
}
function forno(s, dt, T) {
  if (!VF) return; VF.misura(Math.round(W * dpr), Math.round(H * dpr)); const { cal, c1, c2 } = statoF(s, T); VF.disegna(T);
  glF.style.transform = s < 0 ? `translateY(${(li(1 - tra(s, -.55, 0)) * H * 1.02).toFixed(1)}px)` : ''; scF.style.visibility = s < -.56 ? 'hidden' : ''; scF.style.background = fonde('#a9dcb4', '#4a0b12', cal); const chiaro = cal > .45; scF.style.color = chiaro ? '#fff' : ''; coloreF = chiaro ? '' : 'scura';
  gradi.style.opacity = tra(cal, .04, .2); gN.textContent = Math.round(20 + (c1 > c2 ? c1 * 980 : c2 * 1220));
  entra(tappe[0], s, -.2, 1.5, 60); entra(tappe[1], s, 1.65, 3.25, 60); entra(tappe[2], s, 3.4, 5.6, 60);
  const a = li(tra(s, 4.55, 5.2)); anello.style.transform = `translate(${stretto() ? W * .5 : W * .66}px, ${H * .9}px) scale(${a * Math.hypot(W, H) / 560})`;
}

/* ---------- smalta tu ---------- */
const glS = $('#glS'), banco = $('#banco'), esito = $('#esito'); let VS = null, tinta = 0, forma = 'goccia', premuto = null, mira = { th: 0, v: .1 }, fuoco = false, cotto = false, versati = 0, sporcoS = true, inviti = 0, incottura = false;
const mirino = crea('span'); mirino.style.cssText = 'position:absolute;left:0;top:0;width:34px;height:34px;margin:-17px;border:4px solid #11163a;border-radius:50%;background:rgb(255 255 255 / .5);pointer-events:none;opacity:0'; banco.append(mirino);
const radio = (box, voci, fa) => { const bb = voci.map((v, i) => { const b = crea('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', !i); b.tabIndex = i ? -1 : 0; b.append(...v); box.append(b); return b; }); const scegli = (i, foc) => { bb.forEach((b, j) => { b.setAttribute('aria-checked', j === i); b.tabIndex = j === i ? 0 : -1; }); if (foc) bb[i].focus(); fa(i); }; bb.forEach((b, i) => { b.addEventListener('click', () => scegli(i)); b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); scegli((i + d + bb.length) % bb.length, true); } }); }); return scegli; };
radio($('#tinte'), SMALTI.map(([f, n]) => { const i = new Image(88, 88); i.src = `media/${f}.webp`; i.alt = ''; return [i, crea('span', '', n)]; }), (i) => { tinta = i; banco.style.setProperty('--fondo', SMALTI[i][2]); });
const teleForme = FORME.map(() => crea('canvas'));
radio($('#forme'), FORME.map(([, n], i) => [teleForme[i], crea('span', '', n)]), (i) => { forma = FORME[i][0]; if (VS) { VS.forma(forma); ricomincia(); inviti = 0; } });
function ricomincia() { if (!VS || incottura) return; VS.pulisci(); VS.s.fired = 0; VS.s.heat = 0; cotto = false; versati = 0; esito.textContent = ''; $('#cuoci').textContent = 'Metti in forno'; sporcoS = true; }
$('#nuovo').addEventListener('click', ricomincia);
$('#cuoci').addEventListener('click', () => {
  if (!VS || incottura) return; if (!versati) { esito.textContent = 'Prima cola un po’ di smalto sul vaso.'; return; } if (cotto) { ricomincia(); return; }
  incottura = true; VS.gocce.forEach((g) => { g.s = 0; }); esito.textContent = 'In forno, a circa 1240 gradi.'; const o = VS.s, fine = () => { incottura = false; cotto = true; o.heat = 0; o.fired = 1; sporcoS = true; esito.textContent = `Fatto: ${FORME.find((f) => f[0] === forma)[1].toLowerCase()} smaltata a mano.`; $('#cuoci').textContent = 'Fanne un altro'; };
  if (fermo) { fine(); return; } gsap.timeline({ onComplete: fine }).to(o, { heat: .95, duration: 1.1, ease: 'power2.in' }).set(o, { fired: 1 }).to(o, { heat: 0, duration: 1.7, ease: 'power2.inOut' }, '+=.25');
});
const misuraS = () => { const h = banco.offsetHeight; VS.misura(Math.round(W * dpr), Math.round(h * dpr)); const m = stretto(); VS.posa(W * dpr * (m ? .57 : .5), h * dpr * (m ? .765 : .89), h * dpr * (m ? .47 : .77)); sporcoS = true; };
const dove = (e) => { const r = glS.getBoundingClientRect(), b = VS.b, qx = ((e.clientX - r.left) * dpr - b[0]) / b[2], qy = ((e.clientY - r.top) * dpr - b[1]) / b[3], v = cl(qy, .035, .97), pr = Math.max(.1, VS.i.p[Math.min(127, v * 128 | 0)]); return { u: cl((qx - .5) * 2 / pr, -.97, .97), v, fuori: Math.abs((qx - .5) * 2) > pr + .5 || qy < -.12 || qy > 1.05 }; };
function versa(th, v, f = 1) { if (incottura) return; if (cotto) { cotto = false; VS.s.fired = 0; esito.textContent = 'Nuovo strato: va rimesso in forno.'; $('#cuoci').textContent = 'Metti in forno'; } VS.versa(th, v, tinta, f * (forma === 'torre' ? .8 : 1)); if (!versati++) esito.textContent = ''; sporcoS = true; if (fermo) { for (let i = 0; i < 80; i++) VS.passo(.05); } }
glS.addEventListener('pointerdown', (e) => { if (!VS || (e.pointerType === 'mouse' && e.button)) return; const d = dove(e); if (d.fuori) return; premuto = { ...d, t: 0, tocco: e.pointerType !== 'mouse' }; if (e.pointerType === 'mouse') glS.setPointerCapture(e.pointerId); versa(Math.asin(d.u) + VS.s.rot, d.v, 1.15); });
glS.addEventListener('pointermove', (e) => { if (!premuto) return; const d = dove(e), da = premuto, n = Math.min(8, Math.ceil(Math.hypot(d.u - da.u, d.v - da.v) / .09)); for (let i = 1; i <= n; i++) if (Math.random() < .75) versa(Math.asin(mix(da.u, d.u, i / n)) + VS.s.rot, mix(da.v, d.v, i / n), .95); if (n) premuto = { ...da, ...d, t: 0 }; });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) glS.addEventListener(t, () => { premuto = null; });
glS.addEventListener('focus', () => { fuoco = glS.matches(':focus-visible'); sporcoS = true; }); glS.addEventListener('blur', () => { fuoco = false; mirino.style.opacity = 0; });
glS.addEventListener('keydown', (e) => { const k = e.key; if (k === ' ' || k === 'Enter') { e.preventDefault(); if (VS) versa(Math.asin(cl(mira.th, -.95, .95)) + VS.s.rot, mira.v, 1.1); } else if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); mira.th += k === 'ArrowLeft' ? -.16 : .16; if (Math.abs(mira.th) > .9) { VS.s.rot += Math.sign(mira.th) * .4; mira.th = Math.sign(mira.th) * .9; } sporcoS = true; } else if (k === 'ArrowUp' || k === 'ArrowDown') { e.preventDefault(); mira.v = cl(mira.v + (k === 'ArrowUp' ? -.05 : .05), .035, .95); sporcoS = true; } });
function smalta(s, dt, T) {
  if (!VS) return; const S = VS.s; if (!inviti && s > -.35) { inviti = 1; const k = tinta; for (let i = 0; i < 9; i++) setTimeout(() => { if (!incottura && !cotto) { VS.versa(S.rot - 1.25 + i * .31, .035, k, 1.1 * (forma === 'torre' ? .8 : 1)); versati++; } }, 120 + i * 90); }
  if (premuto) { premuto.t += dt; if (premuto.t > .09) { premuto.t = 0; versa(Math.asin(premuto.u) + S.rot + (Math.random() - .5) * .12, premuto.v, 1); } } else if (!fuoco) S.rot += dt * (cotto || incottura ? .55 : .22);
  VS.passo(dt); VS.disegna(T);
  if (fuoco) { const b = VS.b, pr = VS.i.p[Math.min(127, mira.v * 128 | 0)]; mirino.style.opacity = 1; mirino.style.transform = `translate(${(b[0] + b[2] * (.5 + mira.th * pr / 2)) / dpr}px, ${(b[1] + b[3] * mira.v) / dpr}px)`; }
}

/* ---------- piatti che rotolano ---------- */
const binario = $('#binario'), fondoP = $('#fondoP'), passaggio = $('#passaggio'), dischi = $$('.disco'), cerchi = $$('#cerchi i'); let lungo = 0, fineX = 0, cC = [0, 0]; dischi.forEach((d) => { d._r = +d.dataset.r; });
alCambio.push(() => { if (fermo) return; binario.style.transform = 'none'; const u = dischi[3]; lungo = u.offsetLeft + u.offsetWidth / 2 - W * (stretto() ? .5 : .62); dischi.forEach((d) => { d._l = d.offsetWidth * d._r / 2; }); cC = [W * (stretto() ? .5 : .62), binario.offsetTop + u.offsetTop + u.offsetHeight / 2]; });
function piatti(s) {
  const DP = 1.62 * H, w = tra(s, 0, .66), x = mix(W + DP * .52, -DP * .56, w); passaggio.style.visibility = w > 0 && w < 1 ? 'visible' : 'hidden'; passaggio.style.transform = `translateX(${x - DP / 2}px) rotate(${((x - W) / (DP * .48) * 180 / PI).toFixed(2)}deg)`;
  fondoP.style.clipPath = w >= 1 ? 'none' : `inset(0 0 0 ${cl(x, 0, W)}px)`; 
  const X = -tra(s, .28, 3.75) * lungo; binario.style.transform = `translateX(${X.toFixed(1)}px)`; for (const d of dischi) d.style.transform = `rotate(${((X + 400) / d._l * 180 / PI).toFixed(2)}deg)`;
  const R = Math.hypot(W, H) / 5 * 1.1; cerchi.forEach((c, i) => { const a = tra(s, 3.72 + i * .13, 4.36 + i * .08); c.style.transform = `translate(${cC[0]}px, ${cC[1]}px) scale(${(a * a * R / 60).toFixed(4)})`; });
}

/* ---------- tazze ---------- */
const giostra = $('#giostra'), tzN = $('#tzN'), tzP = $('#tzP'); let cur = 0, mirT = 0, gw = 0, gh = 0; const inGiostra = TAZZE.map((t, i) => { const d = crea('div', '', `<i></i><img src="media/${t.f}.webp" alt="" width="560" height="560" draggable="false">`); giostra.append(d); return { ...t, d, i: d.firstChild }; });
const scriviT = () => { const i = ((Math.round(mirT) % 7) + 7) % 7, t = TAZZE[i]; tzN.textContent = t.n; tzP.textContent = t.p; giostra.setAttribute('aria-valuenow', i + 1); giostra.setAttribute('aria-valuetext', t.n); };
const vaiT = (d) => { mirT = Math.round(mirT) + d; scriviT(); if (fermo) { cur = mirT; posaT(); } };
$('#tzI').addEventListener('click', () => vaiT(-1)); $('#tzA').addEventListener('click', () => vaiT(1)); giostra.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); vaiT(d); } });
{ let g = null; const an = (e) => { const r = giostra.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width * cxT()); }; giostra.addEventListener('pointerdown', (e) => { g = { a: an(e), m: mirT, mosso: 0, x: e.clientX }; }); addEventListener('pointermove', (e) => { if (!g) return; let d = an(e) - g.a; d = ((d + PI) % G + G) % G - PI; g.a = an(e); g.m -= d / G * 7; g.mosso += Math.abs(d); mirT = g.m; if (g.mosso > .06) scriviT(); }); const su = (e) => { if (!g) return; const era = g; g = null; if (era.mosso < .06 && e.type === 'pointerup') { const a = an(e); let k = Math.round(cur + (a - vT()) / G * 7); mirT = k; } mirT = Math.round(mirT); scriviT(); if (fermo) { cur = mirT; posaT(); } }; addEventListener('pointerup', su); addEventListener('pointercancel', su); }
const cxT = () => stretto() ? .5 : .47, vT = () => stretto() ? PI / 2 : 0;
function posaT() { const m = stretto(), q = Math.min(gw, gh), R = q * (m ? .30 : .325), cx = gw * cxT(), cy = gh * (m ? .46 : .5); inGiostra.forEach((t, i) => { let d = i - cur; d = ((d + 3.5) % 7 + 7) % 7 - 3.5; const v = Math.max(0, 1 - Math.abs(d)), k = li(v), a = vT() + d * G / 7, L = q * (.345 + .185 * k), rr = R * (1 + .16 * k), x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr, o = q * (.012 + .022 * k), b = L * t.r * 1.2; t.d.style.cssText = `width:${L}px;height:${L}px;z-index:${k > .5 ? 2 : 1};transform:translate(${x - L / 2}px,${y - L / 2}px)`; t.d.lastChild.style.transform = `rotate(${a * 180 / PI - t.a + 90 + 40 * k}deg)`; t.i.style.cssText = `width:${b}px;height:${b}px;left:${(L - b) / 2 + o}px;top:${(L - b) / 2 + o * 1.2}px`; }); }
alCambio.push(() => { gw = giostra.offsetWidth; gh = giostra.offsetHeight; posaT(); });

/* ---------- parete di piastrelle ---------- */
const cP = $('#piastrelle'), xP = cP.getContext('2d'), ripiano = $('#ripiano'), smaltiImg = new Image(); let col = 0, rig = 0, lato = 0, pose = 0, tess = [], sporcoP = true; smaltiImg.src = 'media/smalti.webp'; smaltiImg.onload = () => { sporcoP = true; };
const rnd = (i, j, k = 0) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
const DISEGNI = [(i, j) => { const f = Math.sin(i * .55 + Math.sin(j * .7) * 1.1) + j * .32 - 1.4; return f < -.6 ? 1 : f < .3 ? (rnd(i, j, 3) < .4 ? 1 : 2) : f < .9 ? (rnd(i, j, 4) < .35 ? 0 : 2) : 0; }, (i, j) => (i + j) % 2 ? 1 : 5, (i, j) => [3, 0, 3, 2, 3, 5][((i + j) % 6 + 6) % 6], (i, j) => Math.floor(rnd(i, j, 5) * 6)];
function posaMuro(da) { for (const t of tess) { t.da = t.k; t.k = DISEGNI[pose](t.i, t.j); t.t0 = da ? performance.now() + Math.hypot(t.i - da[0], t.j - da[1]) * 62 : 0; t.v = da ? 0 : 1; } sporcoP = true; }
alCambio.push(() => { const b = $('#muro'), w = b.offsetWidth, h = b.offsetHeight; tela(cP, w, h); lato = stretto() ? W / 4.5 : Math.max(118, W / 11.5); col = Math.ceil(w / lato) + 1; rig = Math.ceil(h / lato) + 1; tess = []; for (let j = 0; j < rig; j++) for (let i = 0; i < col; i++) tess.push({ i, j, k: 0, da: 0, v: 1, t0: 0, g: Math.floor(rnd(i, j, 1) * 4), l: .93 + rnd(i, j, 2) * .1 }); posaMuro(); });
function muro(s) { // s: -1 quando la parete entra dal basso, 0 quando tocca il bordo alto
  const ora = performance.now(), apre = fermo ? 9 : tra(s, -.72, .02) * 1.35; let vivo = sporcoP; if (muro.a !== apre) { muro.a = apre; vivo = true; } if (!vivo && !tess.some((t) => t.v < 1)) return; sporcoP = false; if (!smaltiImg.complete || !lato) return;
  xP.setTransform(dpr, 0, 0, dpr, 0, 0); xP.clearRect(0, 0, W, cP.height / dpr); const g = Math.max(1.5, lato * .018);
  for (const t of tess) { const r = cl((apre - (t.i / col * .45 + (1 - t.j / rig) * .0 + rnd(t.i, t.j, 7) * .22 + t.j / rig * .28)) / .3); if (r <= 0) continue; if (t.v < 1 && ora > t.t0) t.v = Math.min(1, (ora - t.t0) / 420); const f = Math.cos(li(t.v) * PI), k = f > 0 ? t.da : t.k, sx = Math.abs(f) * 1 * (r < 1 ? Math.sin(r * PI / 2) : 1), x = t.i * lato, y = t.j * lato, q = lato - g * 2;
    if (r >= 1) { xP.fillStyle = '#eef1f2'; xP.fillRect(x - .5, y - .5, lato + 1, lato + 1); } xP.save(); xP.translate(x + lato / 2, y + lato / 2); xP.scale(sx, 1); xP.save(); xP.rotate(t.g * PI / 2); xP.drawImage(smaltiImg, k * 260 + 34, 34, 192, 192, -q / 2, -q / 2, q, q); xP.restore();
    const l = t.l - (1 - Math.abs(f)) * .4; xP.fillStyle = l < 1 ? `rgb(0 0 20 / ${1 - l})` : `rgb(255 255 255 / ${l - 1})`; xP.fillRect(-q / 2, -q / 2, q, q); const lu = xP.createLinearGradient(-q / 2, -q / 2, q / 2, q / 2); lu.addColorStop(0, 'rgb(255 255 255 / .30)'); lu.addColorStop(.32, 'rgb(255 255 255 / .06)'); lu.addColorStop(.7, 'rgb(0 0 0 / 0)'); lu.addColorStop(1, 'rgb(0 0 30 / .15)'); xP.fillStyle = lu; xP.fillRect(-q / 2, -q / 2, q, q); xP.fillStyle = 'rgb(255 255 255 / .38)'; xP.fillRect(-q / 2, -q / 2, q, 1.5); xP.fillStyle = 'rgb(0 0 30 / .22)'; xP.fillRect(-q / 2, q / 2 - 1.5, q, 1.5); xP.restore(); }
}
cP.addEventListener('click', (e) => { const r = cP.getBoundingClientRect(); cambiaPosa((pose + 1) % 4, [Math.floor((e.clientX - r.left) / lato), Math.floor((e.clientY - r.top) / lato)]); });
const bPose = $$('#pose button'); function cambiaPosa(p, da = [0, 0], foc) { pose = p; bPose.forEach((b, i) => { b.setAttribute('aria-checked', i === p); b.tabIndex = i === p ? 0 : -1; }); if (foc) bPose[p].focus(); posaMuro(fermo ? null : da); ritrattiMuro(); if (fermo) muro(1); }
bPose.forEach((b, i) => { b.tabIndex = i ? -1 : 0; b.addEventListener('click', () => cambiaPosa(i)); b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); cambiaPosa((i + d + 4) % 4, [0, 0], true); } }); });

/* ritratti: vasi già cotti disegnati una volta sola su tele normali */
let VR = null; const teleMuro = FORME.map(() => { const c = crea('canvas'); ripiano.append(c); return c; });
function ritratto(c, f, h, { fondo = 4, sopra = null, bis = false, rot = 0 }) { VR.forma(f); VR.pulisci(); const w = h * VR.i.w / VR.i.h, W2 = Math.round(w * 1.5 * dpr), H2 = Math.round(h * 1.05 * dpr); VR.misura(W2, H2); VR.posa(W2 / 2, H2 * .985, h * dpr * .99); Object.assign(VR.s, { rot, dip: bis ? 1 : -.1, dipI: fondo, fired: 1, pool: 0, poolB: 0, heat: 0, ombra: bis ? 0 : 1 });
  if (sopra != null) { for (let i = 0; i < 30; i++) VR.versa(i * G / 30, .03, sopra, f === 'torre' ? .7 : 1.05); for (let i = 0; i < 90; i++) VR.passo(.04); }
  VR.disegna(3); c.width = W2; c.height = H2; c.style.width = W2 / dpr + 'px'; c.style.height = H2 / dpr + 'px'; c.getContext('2d').drawImage(VR.c, 0, 0); }
const COPPIE = [[[4, null], [3, 4], [5, null]], [[2, 0], [0, null], [3, null]], [[1, 0], [4, null], [2, null]], [[0, 1], [1, 3], [4, null]]];
function ritrattiMuro() { if (!VR) return; const h = ripiano.clientHeight, m = stretto(); [['bottiglia', .66], ['goccia', .97], ['torre', .84]].forEach(([f, k], i) => { const [a, b] = COPPIE[pose][i]; ritratto(teleMuro[i], f, h * k * (m ? .78 : 1), { fondo: a, sopra: b, rot: i }); teleMuro[i].style.marginLeft = teleMuro[i].style.marginRight = (m ? -W * .075 : -h * .06) + 'px'; }); }

/* ---------- coperti ---------- */
const coperti = $('#coperti'), pila = $('#pila'), xl = pila.getContext('2d'), fotoP = ['spirale', 'ambra', 'nero', 'rosso', 'cobalto', 'senape', 'celadon'].map((f) => { const i = new Image(); i.src = `media/${f}.webp`; i.onload = () => conta(); return i; });
function conta() { const n = +coperti.value, s = Math.ceil(n * .1), w = pila.clientWidth, h = 150; $('#copN').textContent = n; $('#copT').textContent = `Prevedi ${n + s} piatti, ${n + s} ciotole e ${n + s} tazze: ${s} di scorta per tipo. È un conto di partenza, poi lo facciamo insieme.`; if (!w) return; tela(pila, w, h); xl.setTransform(dpr, 0, 0, dpr, 0, 0); xl.clearRect(0, 0, w, h); const k = Math.round(n / 5) * 2, d = 78, pr = Math.ceil(k / 2), dx = Math.min(d * .9, (w - d) / 23.5); for (let i = 0; i < k; i++) { const r = i % 2, c = Math.floor(i / 2), im = fotoP[(c * 3 + r * 2) % 4]; if (!im.complete || !im.naturalWidth) continue; const z = d * (im === fotoP[3] ? 1.12 : 1); xl.save(); xl.shadowColor = 'rgb(60 0 0 / .5)'; xl.shadowBlur = 9 * dpr; xl.shadowOffsetX = 4 * dpr; xl.shadowOffsetY = 5 * dpr; xl.translate(d / 2 + c * dx, 42 + r * 66); xl.rotate(rnd(c, r) * G); xl.drawImage(im, -z / 2, -z / 2, z, z); xl.restore(); } }
coperti.addEventListener('input', conta); alCambio.push(conta);

/* ---------- resto della pagina ---------- */
const tavola = $('#tavola'), tavolaI = $('img', tavola), maniV = $('#mani'), mani = $('.mani'), curaI = $$('#cura img'), finale = $('#finale'), botte = $('#contatti');
const colR = crea('canvas'); colR.style.cssText = 'position:absolute;left:0;top:-1px;width:100%;pointer-events:none;z-index:3'; colR.setAttribute('aria-hidden', 'true'); $('#corsi').prepend(colR); const colata2 = new Colata(colR, '#d9230f', 'rgb(255 235 225 / .9)', 4242);
const inFinale = [0, 3, 2, 1, 4, 6, 5].map((k, i) => { const t = TAZZE[k], d = crea('div', '', `<i></i><img src="media/${t.f}.webp" alt="" width="560" height="560" loading="lazy">`); finale.append(d); return { ...t, d, i: d.firstChild, q: i }; });
function posaFinale(s, T) { const m = stretto(), n = m ? 5 : 7, h = finale.clientHeight, L = m ? W * .48 : Math.min(W / n * 1.62, 500), sale = li(tra(s, -.9, .15)); inFinale.forEach((t, i) => { if (i >= n) { t.d.style.display = 'none'; return; } t.d.style.display = ''; const r = i % 2, x = m ? W * [.16, .5, .85, .33, .69][i] : W * (i + .5) / n, y = h - (m ? (i > 2 ? .13 : .48) * W : L * (.30 + r * .24)) + (1 - sale) * (180 + i * 50); const b = L * t.r * 1.2; t.d.style.width = t.d.style.height = L + 'px'; t.d.style.transform = `translate(${x - L / 2}px, ${y - L / 2}px)`; t.d.lastChild.style.transform = `rotate(${(i * 71 + (1 - sale) * 260 + Math.sin(T * .5 + i) * 7).toFixed(2)}deg)`; t.i.style.cssText = `width:${b}px;height:${b}px;left:${(L - b) / 2 + 14}px;top:${(L - b) / 2 + 20}px`; }); }

$('#modulo').addEventListener('submit', (e) => { e.preventDefault(); const f = e.target, r = $('#risposta'), n = f.nome, m = f.email; for (const c of [n, m]) c.removeAttribute('aria-invalid'); if (!n.value.trim()) { r.textContent = 'Scrivi il tuo nome.'; n.setAttribute('aria-invalid', 'true'); n.focus(); return; } if (!m.checkValidity()) { r.textContent = 'Controlla l’indirizzo email.'; m.setAttribute('aria-invalid', 'true'); m.focus(); return; } r.textContent = `Grazie ${n.value.trim()}. È una prova: non è partito nulla.`; });
$('#tzC').addEventListener('click', () => { const t = $('textarea', $('#modulo')); if (!t.value) t.value = `Vorrei la tazza ${tzN.textContent}.`; });

/* menu */
const mensola = $('#mensola'), voci = $('#voci'), apri = $('#apri'), link = $$('a', voci); const chiudi = () => { voci.classList.remove('on'); apri.setAttribute('aria-expanded', 'false'); apri.textContent = 'Menu'; };
apri.addEventListener('click', () => { const on = voci.classList.toggle('on'); apri.setAttribute('aria-expanded', on); apri.textContent = on ? 'Chiudi' : 'Menu'; }); addEventListener('keydown', (e) => { if (e.key === 'Escape' && voci.classList.contains('on')) { chiudi(); apri.focus(); } });
const ARRIVO = { fatto: .02, piatti: 1.02, smalta: 0 };
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const id = a.getAttribute('href').slice(1), el = document.getElementById(id); if (!el) return; e.preventDefault(); chiudi(); zoneLeggi(); const z = zone.get(id), y = id === 'cima' ? 0 : z ? z.a + (fermo ? 0 : (ARRIVO[id] || 0) * H) : el.getBoundingClientRect().top + scrollY; if (lenis) lenis.scrollTo(y, { duration: Math.min(2.6, 1 + Math.abs(y - scrollY) / 9000), force: true }); else scrollTo(0, y); if (!el.hasAttribute('tabindex')) el.tabIndex = -1; el.style.outline = 'none'; el.focus({ preventScroll: true }); });
let yP = 0; function testa(y) {
  const c = y + 40, dentro = (id) => { const z = zone.get(id); return z && c >= z.a && c < z.a + z.h; }; let scura = false; if (dentro('forno') || dentro('fatto')) scura = coloreF === 'scura'; else if (dentro('piatti')) { const s = (y - zone.get('piatti').a) / H; scura = s < .4 || s > 4.2; } else scura = ['smalta', 'tazze', 'corsi', 'cura'].some(dentro) || (dentro('vasi') && y > zone.get('vasi').a + H * .8); if (dentro('giro') && y > H * 6.1) scura = true;
  const piena = ['vasi', 'ristoranti', 'corsi'].some(dentro); mensola.classList.toggle('piena', piena); mensola.classList.toggle('scura', scura || piena); mensola.classList.toggle('cima', y < H * .6); if (Math.abs(y - yP) > 6) { mensola.classList.toggle('su', y > yP && y > H * .5 && !voci.classList.contains('on')); yP = y; }
  const qui = ['fatto', 'smalta', 'piatti', 'tazze', 'vasi', 'ristoranti', 'corsi', 'cura', 'contatti'].filter((i) => zone.get(i) && c + H * .4 >= zone.get(i).a).pop(); link.forEach((a) => { if (a.hash === '#' + qui) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
}

/* ---------- ciclo ---------- */
const attiva = (v, on) => { if (on === v._on) return; v._on = on; if (on) v.play().catch(() => {}); else v.pause(); };
let prima = 0; function ciclo(t) {
  const T = t / 1000, dt = Math.min(.1, T - prima || .016); prima = T; const y = scrollY, S = (id) => (y - zone.get(id).a) / H, vede = (id, k = .05) => { const z = zone.get(id); return z.a < y + H * (1 + k) && z.a + z.h > y - H * k; };
  spinta += (cl(Math.abs(lenis?.velocity || 0) / 30, 0, 1.6) - spinta) * .08;
  if (vede('giro')) apertura(S('giro'), dt, T); attiva(tornio, vede('giro') && S('giro') < 2);
  if (vede('fatto')) forno(S('fatto'), dt, T);
  if (vede('smalta') && S('piatti') < .66) smalta(S('smalta'), dt, T);
  if (vede('piatti')) piatti(S('piatti'));
  if (vede('tazze')) { const e = S('tazze'), m2 = mirT + (1 - li(tra(e, -1, 0))) * -2.2; if (Math.abs(m2 - cur) > .0004) { cur += (m2 - cur) * (1 - Math.exp(-dt * 7)); posaT(); } }
  if (vede('vasi')) { muro(S('vasi')); const e = li(tra(S('vasi'), -.75, -.05)); teleMuro.forEach((c, i) => { c.style.transform = `translateY(${((1 - li(tra(e, i * .16, .68 + i * .16))) * H * .8).toFixed(1)}px)`; }); }
  if (vede('ristoranti')) { const e = S('ristoranti'); tavola.style.clipPath = `circle(${(li(tra(e, -.85, -.05)) * 145).toFixed(1)}% at ${stretto() ? 50 : 20}% 60%)`; tavolaI.style.transform = `translateY(${(e * 7).toFixed(2)}%) rotate(${(e * 5).toFixed(2)}deg)`; }
  if (vede('corsi', .1)) { const e = S('corsi'); colata2.disegna(tra(e, -1.05, -.1) * .36, W, H * .42); mani.style.transform = `translateY(${(cl(e, -1, 0) * -8).toFixed(2)}%)`; } attiva(maniV, vede('corsi', 0));
  if (vede('cura')) { const e = S('cura'); curaI.forEach((c, i) => { c.style.transform = `rotate(${(e * 210 + i * 60).toFixed(1)}deg)`; }); }
  if (vede('contatti')) { const e = li(tra(S('contatti'), -1, -.15)); botte.style.clipPath = e < 1 ? `ellipse(${(38 + e * 90).toFixed(1)}% 100% at 50% 100%)` : 'none'; } if (vede('contatti')) posaFinale(S('contatti') - .15, T);
  testa(y); requestAnimationFrame(ciclo);
}

async function via() {
  misura(); scriviT(); let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(misura, 120); }); new ResizeObserver(() => zoneLeggi()).observe(document.body);
  if (!fermo) requestAnimationFrame(ciclo); else { apertura(0, 0, 0); film.style.clipPath = 'none'; colata2.disegna(0, W, 10); }
  document.fonts?.ready.then(() => { zoneLeggi(); alCambio.forEach((f) => f()); }); root.classList.remove('is-boot');
  try {
    VF = await Vaso.nuovo(glF, 'goccia'); VS = await Vaso.nuovo(glS, 'goccia'); VR = await Vaso.nuovo(crea('canvas'), 'goccia'); if (!VF || !VS || !VR) throw new Error('senza WebGL2');
    const r = () => { misuraS(); FORME.forEach(([f], i) => { ritratto(teleForme[i], f, stretto() ? 48 : 86, { bis: true }); }); ritrattiMuro(); }; r(); alCambio.push(r); VF.s.rot = 1;
  } catch { VF = VS = VR = null; root.classList.add('senza-gl'); esito.textContent = 'Questo dispositivo non riesce a mostrare lo smalto dal vivo.'; }
  if (fermo) quieto();
}

/* movimento ridotto: immagini ferme, il gesto resta */
async function quieto() {
  const foto = async () => { const k = NF - 6, b = await (await fetch(`media/${isMobile ? 'cresce-p' : 'cresce'}/${String(k).padStart(3, '0')}.webp`)).blob(); bmp.set(k, await createImageBitmap(b)); tela(film, film.clientWidth, film.clientHeight); filmNuovo = true; disegnaFilm(k); }; const dis = () => { tela(film, film.clientWidth, film.clientHeight); if (VF) { const h = scF.offsetHeight; VF.misura(Math.round(W * dpr), Math.round(h * dpr)); const m = stretto(); VF.posa(W * dpr * (m ? .5 : .7), h * dpr * .96, (m ? H * .52 : H * .8) * dpr); Object.assign(VF.s, { bis: 1, dip: .245, dipI: 4, fired: 1, heat: 0, rot: 1 }); VF.disegna(0); } cur = mirT; posaT(); muro(1); posaFinale(1, 0); filmNuovo = true; if (bmp.size) disegnaFilm(NF - 6); };
  await foto().catch(() => {}); dis(); alCambio.push(() => { apertura(0, 0, 0); film.style.visibility = 'visible'; film.style.clipPath = 'none'; dis(); }); film.style.visibility = 'visible'; if (VS) for (let i = 0; i < 9; i++) { VS.versa(-1.25 + i * .31, .035, 0, 1.1); versati++; } if (VS) for (let i = 0; i < 80; i++) VS.passo(.05); smaltiImg.addEventListener('load', () => muro(1));
  (function gira(t) { if (VS && sporcoS) { sporcoS = false; VS.disegna(1); } if (tess.some((x) => x.v < 1)) muro(1); requestAnimationFrame(gira); })();
}
alCambio.push(() => { if (!fermo) { tela(film, W, H); filmNuovo = true; } tappe.forEach((e) => e.style.setProperty('--c', stretto() ? '0%' : '-50%')); });
/* entrate delle sezioni ferme: ogni blocco sale una volta sola */
if (!fermo && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger); lenis?.on?.('scroll', ScrollTrigger.update);
  const sali = (sel, da, passo = .08) => { const e = $$(sel); if (e.length) gsap.from(e, { ...da, opacity: 0, duration: .9, ease: 'power3.out', stagger: passo, clearProps: 'all', scrollTrigger: { trigger: e[0].parentElement, start: 'top 84%', once: true } }); };
  sali('.parete__t > div', { y: 50 }); sali('.ris__t > *', { y: 44 }); sali('#corsiL li', { x: 60 }, .12);
  sali('.cura li', { y: 40 }); sali('.bottega__t > *', { y: 44 });
  addEventListener('load', () => ScrollTrigger.refresh());
}
via();
