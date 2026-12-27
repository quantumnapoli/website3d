// LEGATORIA CARTAFITTA — regia: lo scorrimento e' l'unica fonte di verita' anche quando si trascina l'angolo
import { DOPPIE, TELE, FILI, CARTE, TIPI } from './dati.js';
import { OSSA } from './ossa.js';
import { creaFoglio, dipingi, tinta } from './foglio.js';
import { caricaFilo, liscia, passa, corda, foro } from './filo.js';
import { creaTinto } from './tinto.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], { gsap, ScrollTrigger, Lenis } = window; gsap.registerPlugin(ScrollTrigger);
const fra = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, smo = (x) => { x = fra(x, 0, 1); return x * x * (3 - 2 * x); };
const root = document.documentElement, quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, LIME = '#a5e01e', GIALLO = '#ffc629';
const imm = (s) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = s; });
const scena = $('#scena'), libro = $('#libro'), apre = $('#apre'), nome = $('#nome'), apreT = $('#apreT'), testa = $('#testa'), cvD = $('#dorso'), cvR = $('#ricamo'), xD = cvD.getContext('2d'), xR = cvR.getContext('2d'), xC = $('#cucitura').getContext('2d');
const N = DOPPIE.length, S = DOPPIE.map((_, i) => $(`[data-p="${i + 1}s"]`)), D = DOPPIE.map((_, i) => $(`[data-p="${i + 1}d"]`));
let W = 0, H = 0, vert = false, dpr = 1, G = {}, foglio = null, lenis = null, imL = null, imP = null, sporco = true, ricamo = quieto ? 1 : 0;

/* ---------- rubrica ---------- */
const ling = $('#linguette'), indice = $('#indice');
ling.innerHTML = indice.innerHTML = DOPPIE.map((d, i) => `<a href="#${d.id}" data-doppia="${i + 1}" style="--c:${d.c}"${d.ink ? ' class="chiara"' : ''}>${d.t}</a>`).join('');
indice.insertAdjacentHTML('beforeend', '<a href="#quaderno" style="--c:#ffb08a">Il tuo quaderno</a><a href="#bottega" style="--c:#fff">Bottega</a><a href="#contatti" style="--c:#2338c8" class="chiara">Contatti</a>');
const lA = $$('a', ling), bI = $('#apriIndice'); let lw = [];
const apriIndice = (si) => { indice.hidden = !si; bI.setAttribute('aria-expanded', si); bI.textContent = si ? 'Chiudi' : 'Indice'; testa.classList.toggle('blu', si || G.dopo); if (lenis) si ? lenis.stop() : lenis.start(); };
bI.addEventListener('click', () => { apriIndice(indice.hidden); if (!indice.hidden) $('a', indice).focus(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !indice.hidden) { apriIndice(false); bI.focus(); } });
function metteLinguette(k) {
  const a = $('.logo').offsetWidth + 26 + 26, b = W - 26 - $('.testa__q').offsetWidth - 26; let x = a; lA.forEach((e, i) => { if (i < k) { e.style.transform = `translateX(${x}px)`; x += lw[i] - 3; } });
  let y = b; for (let i = N - 1; i >= k; i--) { y -= lw[i] - 3; lA[i].style.transform = `translateX(${y}px)`; } lA.forEach((e, i) => { e.style.zIndex = i < k ? i : N - i; if (i === k - 1) e.setAttribute('aria-current', 'true'); else e.removeAttribute('aria-current'); });
}

/* ---------- apertura: il libro della foto ---------- */
// unita' della foto (1500 di larghezza): libro.webp copre x 175..1400, y 40..1165; piega.webp x 430..790, y 360..640
const F = [598, 486], AN = 13.4 * Math.PI / 180, CODE = [[[562, 985], [560, 1012]], [[820, 905], [817, 930]], [[1069, 832], [1066, 857]]];
function misuraApertura() {
  if (vert) { const g = Math.min(W / 830, H / 1760); G.g = g; G.ox = W + 6 - 1400 * g; G.oy = 58 - 40 * g; G.fn = Math.min((W - 34) / 3.5, H * .155); G.nx = Math.max(16, W - 24 - G.fn * 3.45); G.ny = Math.max(G.oy + 1010 * g + G.fn * .88, H * .72); G.na = -14; }
  else { const g = Math.min(W / 1960, H / 1100); G.g = g; G.ox = -175 * g; G.oy = -34 - 40 * g; G.fn = 242 * g / .735; G.nx = 510 * g / .735 + Math.max(0, W - 1960 * g) * .4; G.ny = H - 20; G.na = -15.5; }
  nome.style.setProperty('--fn', G.fn + 'px');
  G.gz = H * 1.2 / 25;
}
const na = () => G.na * Math.PI / 180;
function poneNome(z) { // l'origine e' la linea di base della C
  const k = smo(z / .42), dx = vert ? 0 : k * W * .35, dy = k * H * (vert ? .75 : .85), a = na(); G.nT = [G.nx + dx, G.ny + dy, a];
  nome.style.transform = `translate(${G.nx + dx}px,${G.ny + dy}px) rotate(${G.na}deg) translateY(${-G.fn * .8}px)`;
  apreT.style.transform = vert ? `translateY(${k * H * .6}px)` : `translateX(${k * W * .5}px)`;
}
function disegnaDorso(z) {
  const e = Math.pow(z, 1.5), sc = G.g * Math.pow(G.gz / G.g, e), p0 = [G.ox + F[0] * G.g, G.oy + F[1] * G.g], q = smo(z * 1.15), c = [mix(p0[0], W / 2, q), mix(p0[1], H / 2, q)], a = AN * smo(z * 1.2);
  G.dT = { sc, c, a }; xD.setTransform(1, 0, 0, 1, 0, 0); xD.clearRect(0, 0, cvD.width, cvD.height); const d = cvD.width / W; xD.setTransform(d, 0, 0, d, 0, 0);
  xD.save(); xD.translate(c[0], c[1]); xD.rotate(a); xD.scale(sc, sc); xD.translate(-F[0], -F[1]); xD.imageSmoothingQuality = 'high';
  if (imL && z < .8) xD.drawImage(imL, 175, 40, 1225, 1125);
  if (imP && z > .3) { xD.globalAlpha = smo((z - .3) / .15); xD.drawImage(imP, 430, 360, 360, 280); xD.globalAlpha = 1; } xD.restore();
  const y = smo((z - .8) / .17); if (y > 0) { xD.globalAlpha = y; xD.fillStyle = GIALLO; xD.fillRect(0, 0, W, H); xD.globalAlpha = 1; }
}
const suD = (p) => { const { sc, c, a } = G.dT, X = (p[0] - F[0]) * sc, Y = (p[1] - F[1]) * sc; return [c[0] + X * Math.cos(a) - Y * Math.sin(a), c[1] + X * Math.sin(a) + Y * Math.cos(a)]; };
const suN = (p) => { const [x, y, a] = G.nT, X = p[0] * G.fn, Y = (p[1] - .8) * G.fn; return [x + X * Math.cos(a) - Y * Math.sin(a), y + X * Math.sin(a) + Y * Math.cos(a)]; };
function disegnaRicamo(z) {
  const d = cvR.width / W; xR.setTransform(1, 0, 0, 1, 0, 0); xR.clearRect(0, 0, cvR.width, cvR.height); if (z > .5) return; xR.setTransform(d, 0, 0, d, 0, 0);
  const sp = G.fn * .043, t = ricamo;
  // dalle tre code del libro alle lettere
  const cd = 17 * G.dT.sc, capi = vert ? [[.09, .42], [1.4, .27], [2.42, .175]] : [[.09, .42], [.62, .4], [1.4, .27]];
  CODE.forEach((c, i) => { const a = suD(c[0]), b = suD(c[1]), n = suN(capi[i]), l = Math.hypot(n[0] - b[0], n[1] - b[1]), r = liscia([a, b, [mix(b[0], n[0], .3), mix(b[1], n[1], .3) + l * .2], [mix(b[0], n[0], .72), mix(b[1], n[1], .72) + l * .16], n], 3); corda(xR, r, Math.min(cd, 60), LIME, 0, Math.round(r.length * fra(t * 3 - i * .12, 0, 1))); foro(xR, n[0], n[1], sp * .5); });
  // punti nelle lettere
  const tot = OSSA.length; OSSA.forEach((o, i) => { const u = fra((t - .22) * 1.35 * tot - i, 0, 1) ; if (u <= 0) return; const r = passa(o.map(suN), 2.4), L = r.length * 2.4, n = Math.max(1, Math.round(L / (G.fn * .135))); for (let k = 0; k < Math.ceil(n * u); k++) { const g = r.length / n, a = Math.round(g * (k + .13)), b = Math.round(g * (k + .87)); if (b - a < 2) continue; foro(xR, r[a][0], r[a][1], sp * .42); foro(xR, r[b - 1][0], r[b - 1][1], sp * .42); corda(xR, r, sp, LIME, a, b, .5); } });
  // il capo che scende verso il resto della pagina
  const fine = suN([3.52, .78]), r = liscia(vert ? [fine, [fine[0] + 14, fine[1] + 26], [W - 10, fine[1] + H * .12], [W - 14, H * .86], [W - 4, H + 40]] : [fine, [fine[0] + W * .03, fine[1] + 10], [fine[0] + W * .035, fine[1] + H * .12], [fine[0] - W * .02, fine[1] + H * .24], [fine[0] + W * .01, H + 60]], 3); corda(xR, r, sp * 1.15, LIME, 0, Math.round(r.length * fra((t - .8) * 5, 0, 1)));
}

/* ---------- il libro ---------- */
const Z = 1.25, A0 = .85, R = .5, T = .78; // in altezze di schermo: zoom, apertura, sosta, girata
const totale = Z + A0 + N * R + (N - 1) * T + .12;
const inizioDoppia = (k) => Z + A0 + (k - 1) * (R + T); // k da 1
const topLibro = () => libro.offsetTop;
const yDoppia = (k) => topLibro() + (inizioDoppia(k) + R * .5) * H;
function stato(v) { if (v < Z) return { f: 'zoom', z: v / Z, k: 0 }; v -= Z; if (v < A0) return { f: 'apre', t: v / A0, k: 0 }; v -= A0; const k = Math.min(N - 1, Math.floor(v / (R + T))), r = v - k * (R + T); if (k === N - 1 || r <= R) return { f: 'fermo', k: k + 1, r: fra(r / R, 0, 1), t: 0 }; return { f: 'gira', k: k + 1, t: (r - R) / T }; }
const chiave = (p) => `${W}x${H}`;
function tela(p) { if (!p._t || p._k !== chiave(p) || p._vecchia) { dipingi(p, Math.min(dpr, vert ? 2 : 1.6)); p._k = chiave(p); p._vecchia = false; } return p._t; }
let giallo = null, crema = null, su = '', video = null;
function mostra(list) { const id = list.map((p) => p && p.dataset.p).join(); if (id === su) return; su = id; for (const p of [...S, ...D]) p.classList.toggle('su', list.includes(p)); }
function suona(v) { if (video === v) return; if (video) video.pause(); video = v; if (v) { v.play().catch(() => {}); } }
function bordi(p) { // le pagine che restano, viste di taglio
  const q3 = vert ? 2 : 3, c = (a) => a.length ? `linear-gradient(${vert ? 180 : 90}deg,${a.map((d, i) => `${d} ${i * q3}px ${(i + .67) * q3}px,rgba(15,18,45,.45) ${(i + .67) * q3}px ${(i + 1) * q3}px`).join(',')})` : 'none', q = Math.round(p), dx = DOPPIE.slice(q).map((d) => d.c), sx = DOPPIE.slice(0, Math.max(0, q - 1)).map((d) => d.c), s = scena.style;
  s.setProperty('--gr', c(dx)); s.setProperty('--wr', dx.length * q3 + 'px'); s.setProperty('--gl', c(sx)); s.setProperty('--wl', sx.length * q3 + 'px');
}
let ultK = -1, ultB = -1; const av = $('#avanti'), ind = $('#indietro'), inv = $('#invito');
function disegnaCucitura(p) {
  const c = xC.canvas, w = c.clientWidth, h = c.clientHeight, d = Math.min(dpr, 2); if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = w * d; c.height = h * d; }
  xC.setTransform(d, 0, 0, d, 0, 0); xC.clearRect(0, 0, w, h); const L = vert ? w : h, n = N, sp = vert ? 7 : 9, m = 10, g = (L - 2 * m) / n, pt = (s) => vert ? [s, h / 2] : [w / 2, s];
  for (let i = 0; i < n; i++) { const a = m + g * (i + .14), b = m + g * (i + .86), u = fra(p - i, 0, 1), A = pt(a), B = pt(b); foro(xC, A[0], A[1], sp * .42); foro(xC, B[0], B[1], sp * .42); if (u > 0) { const r = passa([A, pt(mix(a, b, u))], 2.5); corda(xC, r, sp, LIME, 0, r.length, .4); } }
}
let anP = 0;
function disegna() {
  const y = scrollY - topLibro(), v = fra(y / H, 0, totale), s = stato(v), dopo = y > totale * H + 4; G.s = s;
  if (dopo !== G.dopo) { G.dopo = dopo; testa.classList.toggle('blu', dopo); }
  const M = 26, lat = vert ? 12 : M, ta = vert ? 52 : 56, fo = vert ? 38 : 34, gB = vert ? { vert, cx: ta + (H - ta - fo) / 2, cy: lat, w: (H - ta - fo) / 2, h: W - 2 * lat } : { vert, cx: W / 2, cy: ta, w: W / 2 - lat, h: H - ta - fo };
  let pos = 1, scuro = dopo;
  if (s.f === 'zoom') { apre.classList.remove('via'); poneNome(s.z); disegnaDorso(s.z); disegnaRicamo(s.z); foglio.pulisci(); mostra([S[0], D[0]]); suona(null); pos = 0; }
  else {
    apre.classList.add('via'); scuro = true;
    if (s.f === 'apre') { const t = s.t; scuro = t > .72; mostra([S[0], D[0]]); if (t < .995) foglio.disegna({ vert, cx: 0, cy: 0, w: vert ? H : W, h: vert ? W : H, t: Math.pow(t, .9), ang: 1, solo: true }, giallo, crema); else foglio.pulisci(); suona(null); pos = 1; }
    else if (s.f === 'gira') { const k = s.k; mostra([S[k - 1], D[k]]); if (s.t > .002 && s.t < .998) foglio.disegna({ ...gB, t: s.t, ang: G.ang ?? 1 }, tela(D[k - 1]), tela(S[k])); else { mostra(s.t < .5 ? [S[k - 1], D[k - 1]] : [S[k], D[k]]); foglio.pulisci(); } suona(null); pos = k + s.t; }
    else { const k = s.k; mostra([S[k - 1], D[k - 1]]); foglio.pulisci(); suona(y > -H * .2 && !dopo ? $('video', S[k - 1]) || $('video', D[k - 1]) : null); pos = k; }
  }
  testa.classList.toggle('scura', scuro);
  const k = Math.round(pos); if (k !== ultK) { ultK = k; metteLinguette(k); bordi(pos); const st = scena.style, c = (i) => DOPPIE[i]?.c || '#fff'; av.style.setProperty('--sotto', c(k)); ind.style.setProperty('--sotto', c(k - 2)); }
  const f = s.f === 'fermo'; av.classList.toggle('no', !f || s.k === N); ind.classList.toggle('no', !f || s.k === 1); inv.classList.toggle('no', !(f && s.k === 1)); av.tabIndex = !f || s.k === N ? -1 : 0; ind.tabIndex = !f || s.k === 1 ? -1 : 0;
  const b = s.f === 'zoom' ? 0 : pos; if (Math.abs(b - ultB) > .004) { ultB = b; disegnaCucitura(b); }
}
function preriscalda() { // le tele delle pagine vicine, nei momenti liberi
  const k = G.s?.k || 0, l = [D[k - 1], S[k], D[k - 2], S[k - 1], D[k], S[k + 1]].filter(Boolean), p = l.find((p) => !p._t || p._k !== chiave(p) || p._vecchia); if (p) { tela(p); attesa(); }
}
const attesa = () => (window.requestIdleCallback || ((f) => setTimeout(f, 60)))(preriscalda);

/* ---------- vai, volta, trascina ---------- */
const vai = (y, o = {}) => lenis ? lenis.scrollTo(y, { duration: 1.1, easing: (t) => 1 - Math.pow(1 - t, 3), ...o }) : scrollTo(0, y);
const vaiDoppia = (k, o) => quieto || !foglio ? $('#' + DOPPIE[k - 1].id).scrollIntoView() : vai(yDoppia(k), { duration: Math.min(2.6, .9 + Math.abs(k - (G.s?.k || 0)) * .28), ...o });
const volta = (d) => { const s = G.s || { k: 0 }, k = s.f === 'gira' ? (d > 0 ? s.k + 1 : s.k) : s.k + d; if (k < 1) return vai(0); if (k > N) return vai($('#quaderno')); vaiDoppia(k, { duration: 1.25, easing: (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) }); };
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return; if (a.dataset.tipo) scegliTipo(a.dataset.tipo, a.id === 'chiedi'); apriIndice(false);
  if (a.classList.contains('salta')) return; e.preventDefault(); if (a.dataset.doppia) { history.replaceState(null, '', a.getAttribute('href')); return vaiDoppia(+a.dataset.doppia); }
  const t = $(a.getAttribute('href')); if (!t) return; t.id === 'cima' ? vai(0) : lenis ? vai(t, { offset: t.id === 'contatti' ? 0 : 0 }) : t.scrollIntoView(); if (t.id !== 'cima') history.replaceState(null, '', '#' + t.id);
});
addEventListener('keydown', (e) => { if (quieto || !foglio || e.altKey || e.ctrlKey || e.metaKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || !indice.hidden) return; const r = libro.getBoundingClientRect(); if (r.top > H * .5 || r.bottom < H * .9) return; if (e.key === 'ArrowRight') { e.preventDefault(); volta(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); volta(-1); } });
function trascina(b, d) {
  let g = null; b.addEventListener('pointerdown', (e) => { if (e.button) return; b.setPointerCapture(e.pointerId); const k = G.s.k; g = { x: e.clientX, y: e.clientY, k, m: 0, v: 0, p: 0, tm: performance.now() }; G.presa = true; });
  b.addEventListener('pointermove', (e) => { if (!g) return; const L = vert ? H * .72 : W * .74, dl = d * (vert ? g.y - e.clientY : g.x - e.clientX); g.m = Math.max(g.m, Math.abs(e.clientX - g.x) + Math.abs(e.clientY - g.y)); if (g.m < 7) return; const p = fra(dl / L, 0, 1), n = performance.now(); g.v = mix(g.v, (p - g.p) / Math.max(1, n - g.tm), .4); g.p = p; g.tm = n;
    // l'angolo tenuto tira la carta anche di traverso
    const q = vert ? 0 : fra((g.y - e.clientY) / H, -.4, 1); G.ang = mix(1, -.4, Math.max(0, q)); const base = inizioDoppia(g.k) + R, giu = d > 0 ? base + p * T : inizioDoppia(g.k) - p * T; vai(topLibro() + giu * H, { immediate: true, force: true }); sporco = true; });
  const fine = () => { if (!g) return; const q = g; g = null; G.presa = false; if (q.m < 7) { q.click = 1; b._tr = 0; return; } b._tr = performance.now(); const si = q.p > .42 || q.v > .0007; setTimeout(() => vaiDoppia(si ? q.k + d : q.k, { duration: .85 }), 30); // dopo il touchend, che altrimenti ferma il movimento
    gsap.to(G, { ang: 1, duration: .6 }); };
  b.addEventListener('pointerup', fine); b.addEventListener('pointercancel', fine); b.addEventListener('click', () => { if (performance.now() - (b._tr || 0) < 350) return; volta(d); });
}
// se lo scorrimento si ferma a meta' foglio, il foglio si posa
let ferma = 0, dirS = 1; function posa() { clearTimeout(ferma); ferma = setTimeout(() => { if (lenis.isScrolling === 'smooth') return posa(); if (G.presa || !G.s || G.tocco || root.dataset.libero) return; const s = G.s; if (s.f === 'gira') vaiDoppia(dirS > 0 ? (s.t > .12 ? s.k + 1 : s.k) : (s.t < .88 ? s.k : s.k + 1), { duration: 1 }); else if (s.f === 'apre') vai(dirS > 0 ? yDoppia(1) : topLibro() + Z * .55 * H, { duration: 1.1 }); }, 260); }

/* ---------- disegni nelle pagine ---------- */
function tavola(c) { const d = Math.min(dpr, 2), w = c.clientWidth, h = c.clientHeight; c.width = Math.max(2, w * d); c.height = Math.max(2, h * d); const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); return [x, w, h]; }
function disegnaPunti() {
  const [x, w, h] = tavola($('#punti')); if (h < 20) return; const y = h * .52, n = 5, m = 18, g = (w - 2 * m) / (n - 1), a = Math.min(h * .4, 58), sp = Math.min(13, h * .13), P = []; x.fillStyle = '#fff'; x.fillRect(0, y - Math.max(5, h * .045), w, Math.max(10, h * .09));
  for (let i = 0; i < n; i++) { const X = m + g * i; if (i < n - 1) { const s = i % 2 ? 1 : -1; P.push([X, y, i], [X + g * .16, y + s * a * .8], [X + g * .5, y + s * a], [X + g * .84, y + s * a * .8]); } else P.push([X, y]); }
  const r = liscia(P, 2.6); corda(x, r, sp, '#d42f38'); for (let i = 0; i < n; i++) foro(x, m + g * i, y, sp * .5);
}
const mis = { Lunghezza: 24, Larghezza: 18, Altezza: 6 }; 
$('#misure').innerHTML = Object.entries(mis).map(([n, v]) => `<div class="passo" role="group" aria-label="${n} in centimetri"><span>${n}, cm</span><button type="button" data-m="${n}" data-d="-1" aria-label="Diminuisci ${n.toLowerCase()}">−</button><output>${v}</output><button type="button" data-m="${n}" data-d="1" aria-label="Aumenta ${n.toLowerCase()}">+</button></div>`).join('');
function disegnaSviluppo() {
  const [x, w, h] = tavola($('#sviluppo')); if (h < 30) return; const { Lunghezza: L, Larghezza: B, Altezza: A } = mis, k = Math.min((w - 8) / (2 * L + 4 * A + 6), (h - 8) / (B + 2 * A)), ox = (w - k * (2 * L + 4 * A + 6)) / 2, oy = (h - k * (B + 2 * A)) / 2;
  const pezzo = (X, l, b, a, c) => { x.fillStyle = c; x.beginPath(); x.roundRect(X + k * a, oy, k * l, k * (b + 2 * a), 2); x.fill(); x.beginPath(); x.roundRect(X, oy + k * a, k * (l + 2 * a), k * b, 2); x.fill(); x.setLineDash([6, 5]); x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 1.6; x.strokeRect(X + k * a, oy + k * a, k * l, k * b); x.setLineDash([]); };
  pezzo(ox, L, B, A, '#2338c8'); pezzo(ox + k * (L + 2 * A + 6), L, B, A, '#c9242f');
  x.fillStyle = '#fff'; const fp = Math.min(20, k * L / 4.7); if (fp < 11.5) return; x.font = `500 ${fp}px "Alegreya Sans"`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('scatola', ox + k * (A + L / 2), oy + k * (A + B / 2)); x.fillText('coperchio', ox + k * (L + 2 * A + 6 + A + L / 2), oy + k * (A + B / 2));
}
$('#misure').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const n = b.dataset.m, lim = { Lunghezza: [12, 48], Larghezza: [8, 40], Altezza: [2, 16] }[n]; mis[n] = fra(mis[n] + b.dataset.d * (n === 'Altezza' ? 1 : 2), ...lim); b.parentElement.querySelector('output').textContent = mis[n]; disegnaSviluppo(); S[5]._vecchia = true; });

/* ---------- il tuo quaderno ---------- */
const sc = [TELE[0], FILI[0], CARTE[0]], gr = [['tela', 'sTela', TELE], ['filo', 'sFilo', FILI], ['carta', 'sCarta', CARTE]]; let tingi = null, scritto = false;
const vari = 'conic-gradient(#d8343c 0 20%,#ffc629 0 40%,#3fa52a 0 60%,#8cc4ea 0 80%,#ff9ec4 0)';
gr.forEach(([n, id, l], g) => { $('#' + id).insertAdjacentHTML('beforeend', `<div class="campi">${l.map((o, i) => `<label class="campione" style="--c:${o.c || (g ? vari : '#1b1d26')}"><input type="radio" name="${n}" value="${i}"${i ? '' : ' checked'}><i></i><span class="sr-only">${o.n}</span></label>`).join('')}</div>`); $('#' + id).addEventListener('change', (e) => { sc[g] = l[e.target.value]; componi(g, true); }); });
const frase = () => `Copertina ${sc[0].n}, filo ${sc[1].n}, carta ${sc[2].n}`;
function componi(g, anima) { if (tingi) tingi(g, sc[g].c, anima && !quieto); $('#quaderno').style.setProperty('--f', sc[0].f); $('#riassunto').textContent = frase() + '.'; if (scritto) scegliTipo('Quaderno', true); }

/* ---------- contatti ---------- */
const mod = $('#modulo'), col = [DOPPIE[0], DOPPIE[1], DOPPIE[3], DOPPIE[4], DOPPIE[5], DOPPIE[6]];
$('#tipi').insertAdjacentHTML('beforeend', `<div class="campi">${TIPI.map((t, i) => `<label class="tipo" style="--c:${col[i].c}${col[i].ink ? ';--t:#fff' : ''}"><input type="radio" name="tipo" value="${t}"${i ? '' : ' checked'}><span>${t}</span></label>`).join('')}</div>`);
function scegliTipo(t, q) { const i = $(`input[name=tipo][value="${t}"]`); if (i) i.checked = true; const x = mod.elements.testo; if (q && (!x.value || scritto)) { x.value = `Vorrei un quaderno così: ${frase().toLowerCase()}.`; scritto = true; } }
mod.elements.testo.addEventListener('input', () => { scritto = false; });
mod.addEventListener('submit', (e) => { e.preventDefault(); let ko = null; for (const c of [mod.elements.nome, mod.elements.email, mod.elements.testo]) { const v = c.value.trim() && c.checkValidity(); c.setAttribute('aria-invalid', !v); if (!v && !ko) ko = c; } const es = $('#esito'); if (ko) { es.textContent = ko.name === 'email' ? 'Controlla l’indirizzo email.' : ko.name === 'nome' ? 'Scrivi il tuo nome.' : 'Scrivi due righe su quello che ti serve.'; ko.focus(); return; } es.textContent = `Grazie ${mod.elements.nome.value.trim()}: qui il messaggio sarebbe partito. Questo sito è dimostrativo e non spedisce nulla.`; });

/* ---------- il filo che lega le sezioni ---------- */
const cvF = $('#filo'), dopo = $('#dopo'); let rF = null, fatto = 0;
function tracciaFilo() {
  const w = dopo.clientWidth, h = dopo.clientHeight, d = vert ? Math.min(1.6, dpr) : Math.min(1.25, dpr), o = dopo.getBoundingClientRect(), r = (e) => { const b = $(e).getBoundingClientRect(); return { l: b.left - o.left, r: b.right - o.left, t: b.top - o.top, b: b.bottom - o.top }; };
  cvF.width = w * d; cvF.height = h * d; cvF.getContext('2d').setTransform(d, 0, 0, d, 0, 0);
  const q = r('.tuo__v'), c = r('.tuo__c'), v = r('#vidB'), f = r('.bottega__f'), t = r('.contatti__t'), m = r('.modulo');
  const P = vert ? [[w * .5, -30], [w * .54, 60], [w * .8, q.t + 40], [w - 7, q.t + 120], [w - 8, mix(q.b, c.b, .4)], [w - 7, c.b - 40], [w * .7, c.b + 24], [w * .3, c.b + 40], [w * .12, v.t + 80], [7, mix(v.t, v.b, .5)], [6, f.t], [6, f.b - 20], [w * .3, f.b + 30], [w * .7, f.b + 32], [w * .9, t.t - 40], [w - 7, mix(t.t, t.b, .4)], [w - 9, t.b], [w * .86, m.t - 8], [w * .7, m.t + 14]]
    : [[w / 2, -40], [w * .5, 70], [w * .55, q.t + 40], [c.l - 34, mix(q.t, q.b, .5)], [c.l - 50, c.b - 40], [w * .64, v.t - 22], [w * .8, v.t - 34], [w * .95, v.t + 90], [w * .9, mix(v.t, v.b, .55)], [w * .8, f.t + 60], [f.r + 110, f.b - 70], [f.r + 30, f.b + 24], [w * .45, t.t - 70], [m.l - 34, t.t + 40], [m.l - 56, t.b + 30], [w * .26, t.b + 110], [w * .08, t.b + 170], [w * .1, t.b + 270], [w * .24, t.b + 300], [w * .34, t.b + 220], [m.l + 16, Math.min(t.b + 240, m.b - 60)]];
  rF = liscia(P, 3); fatto = 0; let ym = -1e9; rF.y = rF.map((p) => (ym = Math.max(ym, p[1]))); avanzaFilo();
}
function avanzaFilo() { if (!rF) return; const lim = quieto ? 1e9 : scrollY - dopo.offsetTop + H * .72; let a = fatto; while (a < rF.length && rF.y[a] < lim) a++; if (a - fatto < 1) return; const x = cvF.getContext('2d'); corda(x, rF, vert ? 9 : 14, LIME, Math.max(0, fatto - 1), a, .3); if (a === rF.length) foro(x, rF[a - 1][0], rF[a - 1][1], 6); fatto = a; }

/* ---------- video della bottega ---------- */
const vB = $('#vidB'); function scegliVideo() { const s = vert ? 'media/bottega-p' : 'media/bottega'; if (vB.dataset.s === s) return; vB.dataset.s = s; vB.poster = s + '.webp'; vB.src = s + '.mp4'; }
if (!quieto) ScrollTrigger.create({ trigger: vB, start: 'top 90%', end: 'bottom 5%', invalidateOnRefresh: true, onToggle: (t) => { t.isActive ? vB.play().catch(() => {}) : vB.pause(); } });

/* ---------- misure ---------- */
function misura() {
  const w = scena.clientWidth, h = apre.clientHeight; W = w; vert = innerWidth <= innerHeight; dpr = Math.min(devicePixelRatio || 1, 2); H = h;
  if (foglio) { libro.style.height = `${(totale + 1) * H}px`; foglio.misura(W, H, Math.min(dpr, vert ? 2 : 1.6)); }
  for (const c of [cvD, cvR]) { const d = Math.min(dpr, 1.75); c.width = W * d; c.height = H * d; }
  lw = lA.map((a) => a.offsetWidth); misuraApertura(); scegliVideo(); disegnaPunti(); disegnaSviluppo(); ultK = ultB = -1; tracciaFilo(); sporco = true;
  if (!foglio) { metteLinguette(0); poneNome(0); disegnaDorso(0); disegnaRicamo(0); } else { bordi(1); attesa(); }
}

async function via() {
  const p = matchMedia('(max-aspect-ratio: 1/1)').matches;
  [imL] = await Promise.all([imm(p ? 'media/libro-p.webp' : 'media/libro.webp'), caricaFilo(), document.fonts.load('500 40px "Alegreya Sans"'), document.fonts.load('400 20px "Alegreya Sans"')]);
  if (!quieto) { try { foglio = creaFoglio($('#gl')); } catch (e) { foglio = null; } }
  if (foglio) { root.classList.add('vivo'); giallo = tinta(GIALLO); crema = tinta('#f3ae12'); lenis = new Lenis({ lerp: .12, syncTouch: false }); lenis.stop(); lenis.start(); }
  $$('video[poster]', libro).forEach((v) => { v._poster = new Image(); v._poster.src = v.getAttribute('poster'); if (foglio) { v.preload = 'metadata'; } });
  misura(); imm('media/piega.webp').then((i) => { imP = i; sporco = true; });
  let ly = scrollY; gsap.ticker.lagSmoothing(0);
  gsap.ticker.add((t) => { if (lenis) lenis.raf(t * 1000); if (scrollY !== ly) { dirS = scrollY > ly ? 1 : -1; ly = scrollY; sporco = true; avanzaFilo(); if (foglio) { posa(); clearTimeout(G.pt); G.pt = setTimeout(attesa, 140); } } if (sporco && foglio) { sporco = false; disegna(); } });
  if (foglio) { trascina(av, 1); trascina(ind, -1); const o = { r: 0 }; gsap.to(o, { r: 1, duration: 2.4, delay: .15, ease: 'power1.inOut', onUpdate: () => { ricamo = o.r; if (G.s?.f === 'zoom') sporco = true; } });
    addEventListener('touchstart', () => { G.tocco = true; }, { passive: true }); addEventListener('touchend', () => { G.tocco = false; posa(); }, { passive: true }); }
  let rw = innerWidth, rh = innerHeight, tt; addEventListener('resize', () => { if (innerWidth === rw && matchMedia('(pointer: coarse)').matches && Math.abs(innerHeight - rh) < 130) return; clearTimeout(tt); tt = setTimeout(() => { rw = innerWidth; rh = innerHeight; const s = G.s, k = s?.k; misura(); if (k && !G.dopo && foglio) vai(yDoppia(k), { immediate: true }); }, 160); });
  new ResizeObserver(() => { if (Math.abs(cvF.clientHeight - (rF?.h || 0)) > 4) { tracciaFilo(); rF.h = cvF.clientHeight; ScrollTrigger.refresh(); } }).observe(dopo);
  creaTinto($('#tinto')).then((f) => { if (!f) throw 0; tingi = f; gr.forEach((_, i) => componi(i)); }).catch(() => root.classList.add('senzagl')); componi(0);
  const h = location.hash, k = DOPPIE.findIndex((d) => '#' + d.id === h) + 1; if (k && foglio) vai(yDoppia(k), { immediate: true }); else if (h.length > 1 && foglio && /^#[\w-]+$/.test(h) && $(h) && h !== '#cima') vai($(h), { immediate: true });
  ScrollTrigger.refresh(); root.dataset.pronto = '1';
}
via();
