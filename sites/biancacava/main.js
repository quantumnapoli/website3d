import { Lastra } from './taglio.js';
import { Scena, LX, LY } from './pietra.js';
import { Stanze, omografia, PIANO, CAPSULA } from './stanze.js';
import { Isola } from './cucina.js';
import { immagine } from './gl.js';
import { pietre, pezzi, PESO } from './dati.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, mixV = (a, b, t) => a.map((x, i) => mix(x, b[i], t));
const tra = (x, a, b) => lim((x - a) / (b - a)), dol = (t) => t * t * (3 - 2 * t), es = (t) => 1 - (1 - t) ** 3;
const fermo = matchMedia('(prefers-reduced-motion:reduce)').matches || /[?&]fermo/.test(location.search);
const piccolo = Math.min(innerWidth, screen.width) < 900, suf = piccolo ? '-p' : '';
const BLU = [.0119, .0243, .694], ARANCIO = [1, .101, .0097], ANTA = [.86, .105, .012];
const foto = (k) => `media/${k}${suf}.webp`;
const { gsap, ScrollTrigger, Lenis } = window; gsap.registerPlugin(ScrollTrigger);
let lenis = null;
if (!fermo) { lenis = new Lenis({ lerp: .11 }); lenis.on('scroll', ScrollTrigger.update); }
$$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => { const t = $(a.getAttribute('href')); if (!t) return; e.preventDefault(); lenis ? lenis.scrollTo(t, { duration: 1.6 }) : t.scrollIntoView(); t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }));

const stato = { pietra: 'bianca', pezzo: 'tavolo', taglio: { x: .1, y: .02, a: 0 }, finitura: 'lucida' };
const cambi = []; const pietra = (k) => { if (k === stato.pietra) return; stato.pietra = k; cambi.forEach((f) => f(k)); };
const ritmo = [];              // funzioni chiamate a ogni fotogramma
const punta = { x: 0, y: 0, tx: 0, ty: 0, vivo: 0 };
addEventListener('pointermove', (e) => { punta.tx = e.clientX / innerWidth * 2 - 1; punta.ty = 1 - e.clientY / innerHeight * 2; punta.px = e.clientX; punta.py = e.clientY; punta.vivo = 1; }, { passive: true });
const inVista = (el, m = .1) => { const r = el.getBoundingClientRect(), h = innerHeight; return r.bottom > -h * m && r.top < h * (1 + m); };
const pigro = (el, f) => { const o = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); f(); } }, { rootMargin: '90% 0px' }); o.observe(el); };
let gl = true; try { gl = !!document.createElement('canvas').getContext('webgl2'); } catch { gl = false; }
if (!gl) document.documentElement.classList.add('webgl-no');

// ---------- maschera dei fori: nome e fessure misurati nella pagina
function maschera(lastra, palco, righe, fori) {
  const R = palco.getBoundingClientRect(), W = R.width, H = R.height, k = Math.min(piccolo ? 2 : 1.5, Math.min(2, devicePixelRatio || 1) * 1.25, 2048 / Math.max(W, H));
  const c = document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(H * k); const x = c.getContext('2d', { willReadFrequently: true }); x.scale(k, k);
  for (const r of righe) {
    const cs = getComputedStyle(r), fs = parseFloat(cs.fontSize); x.font = `${fs}px Alata`;
    const p = document.createElement('i'); p.style.cssText = 'display:inline-block;width:0;height:0'; r.append(p); const base = p.getBoundingClientRect().bottom - R.top; p.remove();
    const nodo = r.firstChild, g = document.createRange(); for (let i = 0; i < nodo.length; i++) { g.setStart(nodo, i); g.setEnd(nodo, i + 1); x.fillText(nodo.data[i], g.getBoundingClientRect().left - R.left, base); }
  }
  for (const f of fori) { const b = f.getBoundingClientRect(); x.beginPath(); x.roundRect(b.left - R.left, b.top - R.top, b.width, b.height, 9); x.fill(); }
  const U = H; lastra.vista(W / U, 1); lastra.fori(c, [-W / U / 2, -.5, W / U, 1], 1 / k / U);
  return (el) => { const b = el.getBoundingClientRect(); return { x: (b.left - R.left + b.width / 2 - W / 2) / U, y: (H / 2 - (b.top - R.top) - b.height / 2) / U, w: b.width / 2 / U, h: b.height / 2 / U }; };
}

// ---------- viaggio: lastra tagliata, cava, blocco, libro; poi la lastra diventa il tavolo della foto, e da li' bagno e scala
const via = $('#viaggio'), palco = $('#palco'), T_MAX = 11.9;
const cava = { c: $('#cava'), n: 60, b: [], im: new Map(), dir: `media/cava${piccolo && innerHeight > innerWidth ? '-p' : ''}/` };
cava.p = cava.dir.includes('-p'); cava.x = cava.c.getContext('2d');
const RET = [570, 408.75, 264, 176.25], FW = 1440, FH = 810, FX = cava.p ? 370 : 0, FL = cava.p ? 648 : 1440;
async function fotogramma(i) {
  if (cava.im.has(i)) return cava.im.get(i); cava.im.set(i, null);
  const bl = cava.b[i] || (cava.b[i] = await (await fetch(`${cava.dir}${String(i).padStart(2, '0')}.webp`)).blob()), im = await createImageBitmap(bl); cava.im.set(i, im); cava.sporco = true; return im;
}
function finestra(i) { for (const [k, v] of cava.im) if (v && Math.abs(k - i) > 7 && k !== 59) { v.close(); cava.im.delete(k); } for (let d = 0; d <= 5; d++) for (const k of [i + d, i - d]) if (k >= 0 && k < cava.n) fotogramma(k).catch(() => cava.im.delete(k)); }
function copri(W, H) { const s = Math.max(W / FL, H / FH) * 1.0; return { s, x: (W - FL * s) / 2 - FX * s, y: (H - FH * s) / 2 }; }
function disegnaCava(T) {
  const c = cava.c, d = Math.min(devicePixelRatio || 1, 1.5), W = c.clientWidth, H = c.clientHeight; if (c.width !== Math.round(W * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d); }
  const f = dol(tra(T, .75, 3.45)) * .55 * (cava.n - 1) + tra(T, .75, 3.45) * .45 * (cava.n - 1), i = Math.floor(f), x = cava.x; finestra(i);
  let k = i; while (k > 0 && !cava.im.get(k)) k--; let a = cava.im.get(k); if (!a) for (const v of cava.im.values()) if (v) { a = v; break; } if (!a) return;
  x.setTransform(d, 0, 0, d, 0, 0); const m = copri(W, H), px = m.x + FX * m.s; x.globalAlpha = 1; x.drawImage(a, px, m.y, FL * m.s, FH * m.s);
  const b = cava.im.get(i + 1); if (b && k === i && f > i) { x.globalAlpha = f - i; x.drawImage(b, px, m.y, FL * m.s, FH * m.s); x.globalAlpha = 1; }
  const r = [m.x + RET[0] * m.s, m.y + RET[1] * m.s, RET[2] * m.s, RET[3] * m.s];
  if (T > 3.8) {                                    // il vuoto lasciato dal blocco
    const [X, Y, w, h] = r, n = .2, A = [X + w * n, Y + h * n * 1.1, w * (1 - 2 * n), h * (1 - 2 * n)];
    const q = (p, c) => { x.fillStyle = c; x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.fill(); };
    x.fillStyle = '#55524f'; x.fillRect(X, Y, w, h); const [a0, b0, a1, b1] = [A[0], A[1], A[0] + A[2], A[1] + A[3]];
    q([[X, Y], [X + w, Y], [a1, b0], [a0, b0]], '#1b1a1c'); q([[X, Y], [a0, b0], [a0, b1], [X, Y + h]], '#3c3a3b'); q([[X + w, Y], [a1, b0], [a1, b1], [X + w, Y + h]], '#8d8984'); q([[X, Y + h], [a0, b1], [a1, b1], [X + w, Y + h]], '#b3aca4'); q([[a0, b0], [a1, b0], [a1, b1], [a0, b1]], '#4a4746');
  }
  const t = tra(T, 3.4, 3.8); if (t > 0 && T < 4.2) {
    const [X, Y, w, h] = r, P = 2 * (w + h); x.lineWidth = 3.5; x.strokeStyle = '#ff5a1f'; x.shadowColor = '#ff5a1f'; x.shadowBlur = 14; x.setLineDash([P * es(t), P]); x.strokeRect(X, Y, w, h); x.setLineDash([]); x.shadowBlur = 0;
    if (t < 1) { let s = P * es(t), a = X, b = Y; for (const [l, dx, dy] of [[w, 1, 0], [h, 0, 1], [w, -1, 0], [h, 0, -1]]) { const k = Math.min(s, l); a += dx * k; b += dy * k; s -= k; if (s <= 0) break; } x.fillStyle = '#fff'; x.beginPath(); x.arc(a, b, 5, 0, 7); x.fill(); }
  }
  return r;
}

const qY = (a) => [0, Math.sin(a / 2), 0, Math.cos(a / 2)], qX = (a) => [Math.sin(a / 2), 0, 0, Math.cos(a / 2)];
const qm = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const XT = 1.4, SP = .18, W2 = LX / 2, BOOK = .861;
function quadro(T, r, W, H) {
  const asp = W / H, f = 2.2, ps = asp > 1 ? lim(1.4 / asp, .8, 1.05) : lim(.82 / asp, 1, 1.8), lato = asp > 1 ? [-.36 * Math.min(asp, 1.9), 0] : [0, -.25], L = [];
  const lista = [];
  // --- solidi
  const sl = dol(tra(T, 4.6, 5.3)), via1 = tra(T, 5.35, 5.95), ap = dol(tra(T, 5.65, 6.35));
  const sp = mix(SP, .03, sl), passo = SP + .10 * sl;
  for (let i = 0; i < 10; i++) {
    const coppia = i === 4 || i === 5; if (!coppia && T > 6.6) continue;
    const z0 = (4.5 - i) * SP; let z = mix(z0, (4.5 - i) * passo, sl); if (coppia) z = mix(z, (4.5 - i) * sp, ap > 0 ? dol(tra(T, 5.5, 5.65)) : 0);
    const kz = .16 * mix(1, SP / 2 / Math.max(sp / 2, .001), sl > 0 ? 1 : 0) / LX;
    const b = { c: [0, LY / 2, z], h: [W2, LY / 2, sp / 2], r: [0, 0, 0, 1], u: [1 / LX, 0, kz], v: [0, 1 / LY, kz * .4], o: [.5 + z0 * .16 / LX, .5 + z0 * .064 / LX], m: 0 };
    if (i < 4) { const e = tra(via1, i * .1, .7 + i * .1); b.c[0] -= e * e * 11; } else if (i > 5) { const e = tra(via1, .1 + (9 - i) * .08, .8 + (9 - i) * .06); b.c[0] += e * e * 11; }
    if (i === 4) { const a = Math.PI * ap; b.c[0] = W2 - Math.cos(a) * W2; b.c[2] = z + Math.sin(a) * W2; b.r = qY(-a); }
    lista.push(b);
  }
  // --- camera: chiavi [T, occhio, sguardo, spostamento]
  const hr = r[3] / H, Dz = f * LY / (2 * hr), sx = (r[0] + r[2] / 2 - W / 2) / (H / 2), sy = (H / 2 - r[1] - r[3] / 2) / (H / 2), ex = -sx * Dz / f, ey = LY / 2 - sy * Dz / f, zf = 4.5 * SP + SP / 2;
  const vista = (da, a, k = ps) => a.map((x, i) => x + (da[i] - x) * k), piena = f * LY * .975 / 2, bk = asp > 1 ? 1 : .55 / asp;
  const K = [
    [3.8, [ex, ey, zf + Dz], [ex, ey, 0], [0, 0]], [4.35, [0, 1.35, 7.6 * bk + (bk > 1 ? 1 : 0)], [0, .95, 0], [0, 0]],
    [4.95, vista([-3.7, 3.0, 5.3], [0, .7, 0], ps * .98), [0, .7, 0], mixV([0, 0], lato, .8)], [5.4, vista([-3.4, 2.7, 5.6], [0, .72, 0], ps * .98), [0, .72, 0], mixV([0, 0], lato, .8)],
    [6.0, [1.0, 1.25, 5.7 * bk], [1.15, .92, 0], [0, 0]], [6.5, [XT, LY / 2, piena + .03], [XT, LY / 2, 0], [0, 0]], [7.15, [XT, LY / 2, piena * .93 + .03], [XT, LY / 2, 0], [0, 0]]];
  let i = 0; while (i < K.length - 2 && T > K[i + 1][0]) i++; const t = dol(tra(T, K[i][0], K[i + 1][0]));
  return { lista, da: mixV(K[i][1], K[i + 1][1], t), a: mixV(K[i][2], K[i + 1][2], t), sposta: mixV(K[i][3], K[i + 1][3], t), grezzo: 1 - dol(tra(T, 4.55, 5.1)), sale: tra(T, 3.95, 4.5) };
}

// che cosa sta al centro di ogni foto, e quanto si stringe: [x, y, stretta d'arrivo, stretta d'uscita], schermo largo e schermo alto
const CENTRO = { tavolo: { l: [1040, 740, 1.14, 1.0], a: [1010, 740, 1.0, 1.07] }, lavabo: { l: [1080, 690, 1.12, 1.0], a: [1107, 700, 1.0, 1.06] }, scala: { l: [1180, 860, 1.0, 1.12], a: [1290, 820, 1.0, 1.08] } };
function stanzeVia(F, T, px, py) {
  F.d.misura(); const W = F.d.w, H = F.d.h, alto = W / H < 1, banda = alto ? .64 : 1, Hb = H * banda, u = F.u; u.uBanda = banda;
  const vis = (k, a, b) => { const c = CENTRO[k][alto ? 'a' : 'l']; return F.vista(W, Hb, c[0], c[1], mix(c[2], c[3], dol(tra(T, a, b))), px * 16, -py * 10); };
  const su = { tavolo: { nuova: 'bianca', vis: vis('tavolo', 7.6, 9.5), taglio: { libro: 1 }, passa: 0 }, lavabo: { nuova: 'verde', vis: vis('lavabo', 9.0, 10.9), taglio: { x: .1, y: .1, a: 0 }, passa: tra(T, 9.5, 10.0) }, scala: { nuova: 'nera', vis: vis('scala', 10.35, 11.9), taglio: { x: -.1, y: 0, a: 0 }, passa: tra(T, 10.85, 11.45) } };
  const ok = (k) => F.pronte.has(k) && F.pietre.has(su[k].nuova), lav = ok('lavabo'), sca = ok('scala'), vola = T < 8.32;
  if (!vola) su.tavolo.passa = 1;
  const c1 = lav ? tra(T, 9.0, 9.6) : 0, c2 = sca ? tra(T, 10.35, 10.95) : 0, dopo = c2 > 0 ? c2 : c1, d = Math.max(1, W / 900);
  const [a, b] = c2 >= 1 ? ['scala'] : c2 > 0 ? [lav ? 'lavabo' : 'tavolo', 'scala'] : c1 >= 1 ? ['lavabo'] : c1 > 0 ? ['tavolo', 'lavabo'] : ['tavolo'];
  F.metti('A', a, su[a]); if (b) F.metti('B', b, su[b]); else F.metti('B', a, su[a]); u.uCut = b ? [tra(dopo, 0, .4), tra(dopo, .3, 1) ** 2 * (3 - 2 * tra(dopo, .3, 1)), d, 0] : [0, 0, d, 0];
  if (vola) {                                         // il piano si stacca dal libro e va a combaciare con quello della foto
    const v = su.tavolo.vis, k = BOOK * 2 / H * (alto ? mix(1, 2.5 / (BOOK * 2 * W / H), dol(tra(T, 7.15, 7.5))) : 1), yc = alto ? mix(H / 2, Hb / 2, dol(tra(T, 7.15, 7.5))) : H / 2, e = dol(tra(T, 7.62, 8.25)), P0 = CAPSULA.map(([x, y]) => [W / 2 + x / k, yc - y / k]), P1 = PIANO.map(([x, y]) => [(x - v.x) / v.s, (y - v.y) / v.s]), arco = Math.sin(Math.PI * e);
    u.uHV = { m: omografia(P0.map((p, i) => [mix(p[0], P1[i][0], e), mix(p[1], P1[i][1], e) - arco * H * .05]), CAPSULA) };
    const g = tra(T, 7.55, 7.98), giu = g * g * 2.15; u.uHS = { m: [k, 0, 0, 0, -k, 0, -W / 2 * k, yc * k + giu, 1] };
    u.uVolo = [1, mix(0, 15.5 / v.s, e) + arco * H * .008, dol(tra(T, 7.95, 8.25)), Math.min(1, tra(T, 7.6, 7.8)) * (1 - dol(tra(T, 7.75, 8.25)))]; u.uGiu = [tra(T, 7.2, 7.55), g, .98, 1 - tra(T, 8.0, 8.2)];
  } else u.uVolo = [0, 0, 0, 0];
}

async function viaggio() {
  finestra(0); const ultimo = fotogramma(59).then(() => {});
  const L = gl ? new Lastra($('#gl'), { base: BLU, max: 2 }) : null; await document.fonts.load('80px Alata'); await document.fonts.ready;
  if (L) {
    await L.pietra(foto('bianca')); Object.assign(L.u, { uTx: [.60, .90, .04, .53], uLibro: 1, uT: piccolo ? .032 : .058, uTaglio: 1, uFronte: -1.6 });
    const mis = () => {
      const el = $$('[data-pezzo]'), g = maschera(L, palco, $$('[data-riga]', palco), [$('.foro', palco), $('#fessura')]);
      const o = [{ dx: .022, dy: .02, z: .075, a: .16 }, { dx: -.012, dy: .03, z: .10, a: -.09 }, { dx: .02, dy: .012, z: .05, a: .05 }, { dx: -.016, dy: -.008, z: .085, a: -.07 }];
      L.pezzi = el.map((e, i) => ({ ...g(e), k: +e.dataset.pezzo, o: o[i], dx: 0, dy: 0, z: 0, a: 0 })); L.pezzi.forEach((p) => { if (p.k === 0) p.w = p.h = Math.min(p.w, p.h); }); };
    mis(); let tr; const W0 = { w: innerWidth, h: innerHeight }; addEventListener('resize', () => { if (innerWidth === W0.w && Math.abs(innerHeight - W0.h) < 130) return; W0.w = innerWidth; W0.h = innerHeight; clearTimeout(tr); tr = setTimeout(mis, 200); });
  }
  const apre = { v: fermo ? 1 : 0, alza: fermo ? 1 : 0 };
  document.documentElement.classList.remove('is-boot'); document.documentElement.classList.add('pronto');
  if (!fermo) { gsap.to(apre, { v: 1, duration: 2.1, ease: 'power2.inOut', delay: .15 }); gsap.to(apre, { alza: 1, duration: 1.7, ease: 'back.out(1.3)', delay: 1.35 }); gsap.from('.apertura .foro>*,.fessura a', { autoAlpha: 0, y: 10, duration: .6, stagger: .06, delay: 1.0, clearProps: 'all' }); }
  // --- scena dei solidi
  let S = null; if (gl && !fermo) pigro($('#viaggio'), async () => {
    S = new Scena($('#scena'), BLU, piccolo ? 1.2 : 1.2); S.u.uAnta = ANTA; await S.pietra(foto('bianca')); await ultimo;
    const c = document.createElement('canvas'); c.width = 768; c.height = 512; c.getContext('2d').drawImage(cava.im.get(59), RET[0] - FX, RET[1], RET[2], RET[3], 0, 0, 768, 512); S.d.trama('uCava', c, { specchio: false }); });
  // --- stanze fotografate
  let F = null; if (gl && !fermo) pigro($('#viaggio'), async () => { await ultimo; const f = new Stanze($('#stanze'), BLU, 1.5); await f.pietra('bianca', foto('bianca')); await f.carica('tavolo'); F = f; await f.carica('lavabo'); await f.pietra('verde', foto('verde')); await f.carica('scala'); await f.pietra('nera', foto('nera')); });
  const voci = $$('.voce').map((e) => ({ e, v: e.dataset.v.split(',').map(Number) })); voci[voci.length - 1].v[1] = 99;
  let Tp = -1, cam = [0, 0], prima = -9;
  ritmo.push((ora) => {
    const b = via.getBoundingClientRect(); if (b.bottom < -20) { if (S) $('#scena').style.visibility = 'hidden'; return; }
    const T = fermo ? 0 : lim(-b.top / (b.height - innerHeight)) * T_MAX, mosso = Math.abs(T - Tp) > .0004; Tp = T;
    const W = palco.clientWidth, H = palco.clientHeight;
    // lastra
    const c1 = $('#gl'); if (L) {
      if (T < 1.75) {
        c1.style.visibility = ''; if (mosso || Math.abs(punta.x - (L.mx || 0)) + Math.abs(punta.y - (L.my || 0)) > .004 || apre.v < 1 || apre.alza < 1) { L.tm = ora; L.mx = punta.x; L.my = punta.y; } const posa = !fermo && (L.d.alto || L.d.lento) && ora - L.tm > 500; if (L.d.alto) L.d.sc = posa ? Math.min(devicePixelRatio || 1, 2) : L.d.alto; if (!posa) L.fr = ora / 1000; const f = fermo ? 2 : L.fr, k = piccolo ? 0 : 1, ax = punta.vivo && k && !fermo ? punta.x : Math.sin(f * .32) * .7, ay = punta.vivo && k && !fermo ? punta.y : Math.cos(f * .27) * .5;
        cam = [ax * .16, ay * .10]; const z = dol(tra(T, .05, 1.2)), op = tra(T, .5, 1.7);
        Object.assign(L.u, { uCam: cam, uLuce: [ax * .8 - .25, ay * .45 + .42, 1.15, .07], uFronte: mix(-1.25, 1.75, apre.v), uTaglio: apre.v < 1 ? 1 : 0, uApri: op * op * 1.25 * Math.max(1, W / H / 1.4), uA: 1 - dol(tra(T, .3, .85)), uZoom: 1 + z * .18 });
        L.pezzi.forEach((p, i) => { const o = p.o, a = apre.alza, r = 1 + .28 * Math.sin(f * .8 + i * 1.7), v = z * z; const l = Math.hypot(p.x, p.y) || 1;
          p.z = a * o.z * r + v * 1.5; p.dx = a * o.dx * r + v * p.x / l * 1.1; p.dy = a * o.dy * r + v * p.y / l * .7; p.a = a * o.a + .02 * Math.sin(f * .6 + i) + v * o.a * 5; });
        L.fai(fermo || posa ? false :  mosso || apre.v < 1 || apre.alza < 1 || ora - (L.ora || 0) > 60 ? true : 'poco'); L.ora = ora; L.posa = posa;
      } else c1.style.visibility = 'hidden';
    }
    $('#apertura').style.opacity = 1 - tra(T, .06, .3); $('#apertura').style.visibility = T > .32 ? 'hidden' : '';
    // cava
    if (T < 4.7 && (mosso || cava.sporco) && !fermo) { cava.sporco = false; cava.r = disegnaCava(T) || cava.r; }
    cava.c.style.visibility = T > 4.55 && S ? 'hidden' : '';
    // solidi
    const c2 = $('#scena'); if (S && S.d.tex.uPietra && cava.r) {
      if (T >= 3.8 && (T < 7.25 || !F)) { c2.style.visibility = ''; const q = quadro(T, cava.r, W, H); S.solidi(q.lista); S.occhio(q.da, q.a); const lf = dol(tra(T, 4.3, 5)); Object.assign(S.u, { uLuce: mixV([-.62, 1, .55], [-.42, .72, 1.25], lf), uSposta: q.sposta, uGrezzo: q.grezzo, uSfondo: [1, q.sale * 1.02, 0, q.sale > 0 ? .0001 : 0] }); S.fai(mosso); prima = ora; }
      else c2.style.visibility = 'hidden';
    }
    const c3 = $('#stanze'); if (F) {
      if (T > 7.09) { c3.style.visibility = 'visible'; c3.style.opacity = tra(T, 7.1, 7.15); const px = piccolo ? 0 : punta.x, py = piccolo ? 0 : punta.y, mo = mosso || Math.abs(px - F.px) + Math.abs(py - F.py) > .002; F.px = px; F.py = py; stanzeVia(F, T, px, py); F.fai(mosso ? true : mo ? 'poco' : false); }
      else c3.style.visibility = 'hidden';
    }
    for (const { e, v } of voci) { const a = Math.min(tra(T, v[0], v[0] + .22), 1 - tra(T, v[1] - .2, v[1])); e.style.opacity = a * .996; e.style.visibility = a > .01 ? 'visible' : 'hidden'; const s = T < v[0] + .3 ? 1 : -1; e.style.transform = `translateY(${(1 - es(a)) * 46 * s}px)`; }
  });
  $('#ferme').innerHTML = [['blocco', 'Un blocco, tante lastre', 'Il telaio lo affetta tutto insieme e le lastre restano in ordine.'], ['libro', 'A macchia aperta', 'Due lastre vicine si aprono come un libro e la vena continua allo specchio.'], ['tavolo', 'Tavoli', 'Piano a macchia aperta, gambe in legno, in ferro o in pietra.'], ['lavabo', 'Bagni', 'Top, alzate, piatti doccia e pareti con la vena che continua.'], ['scala', 'Scale', 'Pedate, alzate e zoccolini numerati in laboratorio.']].map(([k, t, p]) => `<figure><img src="media/ferma-${k}.webp" width="1100" height="720" loading="lazy" alt="${t}"><figcaption><h2>${t}</h2><p>${p}</p></figcaption></figure>`).join('');
}

// ---------- gruppi di scelta con frecce
function scelte(box, voci, ora, su) {
  box.innerHTML = voci.map(([k, t, st]) => `<button type="button" role="radio" data-k="${k}" ${st ? `style="${st}"` : ''}><span>${t}</span></button>`).join('');
  const B = $$('button', box), metti = (k, f) => B.forEach((b) => { const s = b.dataset.k === k; b.setAttribute('aria-checked', s); b.tabIndex = s ? 0 : -1; if (s && f) b.focus(); });
  B.forEach((b, i) => { b.addEventListener('click', () => { metti(b.dataset.k); su(b.dataset.k); }); b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const n = B[(i + d + B.length) % B.length]; metti(n.dataset.k, 1); su(n.dataset.k); }); });
  metti(ora); return metti;
}

// ---------- pietre: l'isola cambia marmo
function sezionePietre() {
  const box = $('#rastrelliera'); const metti = scelte(box, Object.entries(pietre).map(([k, p]) => [k, p.nome, `background-image:url(media/${k}-p.webp);--trave:${p.trave}`]), stato.pietra, pietra); $$('button', box).forEach((b) => b.classList.add('stecca'));
  const testo = () => { $('#pieD').textContent = `${pietre[stato.pietra].nome}. ${pietre[stato.pietra].dove}`; }; testo();
  cambi.push((k) => { metti(k); testo(); });
  if (!gl) return;
  pigro($('#pietre'), async () => {
    const I = new Isola($('#isola')); await I.pronta(); await I.pietra(foto(stato.pietra)); I.u.uPassa = 1; I.taglio({ x: .25, y: .15, a: 0 });
    cambi.push(async (k) => { await I.pietra(foto(k)); if (fermo) { I.u.uPassa = 1; I.sporco = true; } else gsap.fromTo(I.u, { uPassa: 0 }, { uPassa: 1, duration: 1.25, ease: 'power2.inOut', onUpdate: () => { I.sporco = true; } }); });
    ritmo.push(() => { if (inVista($('#stanza'))) I.fai(false); });
  });
  if (!fermo) { gsap.fromTo('.pietre__testo', { yPercent: -100 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '#pietre', start: 'top 85%', end: 'top 12%', scrub: true } }); if (!piccolo) gsap.fromTo('.stanza .foto', { scale: 1.16 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '#pietre', start: 'top bottom', end: 'top top', scrub: true } }); }
}

// ---------- taglia: il gesto
function sezioneTaglia() {
  const tav = $('#tavola'), VW = 3.06, t = stato.taglio; let P = null, F = null, preso = null, tLevo = 0; const al = { z: 1, riga: .5 };
  const misura = () => pezzi[stato.pezzo];
  const chiudi = () => { const p = misura(), c = Math.abs(Math.cos(t.a)), s = Math.abs(Math.sin(t.a)), x = p.w / 2 * c + p.h / 2 * s, y = p.w / 2 * s + p.h / 2 * c, mx = Math.max(0, 1.38 - x), my = Math.max(0, .915 - y); t.x = lim(t.x, -mx, mx); t.y = lim(t.y, -my, my); };
  const ci = () => { const p = misura(); return Math.abs(Math.cos(t.a)) * p.h + Math.abs(Math.sin(t.a)) * p.w <= 1.84 && Math.abs(Math.sin(t.a)) * p.h + Math.abs(Math.cos(t.a)) * p.w <= 2.78; };
  const CEN = { tavolo: [1010, 740, 1.0, .72], cucina: [1330, 1010, 2.0, 2.0], lavabo: [1107, 700, 1.0, 1.0], scala: [1330, 860, 1.05, 1.0] }, SPO = { cucina: .205 }; let ora0 = null, cut = { v: 0 }, passa = { v: 1 }, vecchia = null, lx = 0, ly = 0;
  const giusto = (k) => { const c = Math.cos(t.a), s = Math.sin(t.a), d = SPO[k] || 0; return { x: t.x - s * d, y: t.y + c * d, a: t.a }; };
  const inquadra = () => {
    if (!F || !ora0) return; F.d.misura(); const W = F.d.w, H = F.d.h, op = (k) => { const c = CEN[k]; return { nuova: stato.pietra, vecchia: passa.v < 1 ? vecchia : null, passa: passa.v, taglio: giusto(k), vis: F.vista(W, H, c[0], c[1], c[2], lx * 14, -ly * 9) }; }; const v = cut.v, k = ora0;
    F.metti('A', k, op(k)); F.metti('B', F.dopo || k, op(F.dopo || k)); F.u.uCut = v > 0 ? [tra(v, 0, .4), dol(tra(v, .3, 1)), Math.max(1, W / 420), 0] : [0, 0, 1, 0]; F.sporco = true;
  };
  const finito = () => {
    const p = misura(), k = stato.pezzo; $('#mPezzo').textContent = p.nome; $('#mMis').textContent = `${Math.round(p.w * 100)} × ${Math.round(p.h * 100)} × ${p.s} cm`; $('#mPeso').textContent = `${Math.round((p.area || p.w * p.h) * p.s / 100 * PESO)} kg`;
    if (!F) return; if (k !== ora0 && k !== F.dopo) F.carica(k).then(() => { if (stato.pezzo !== k) return; if (!ora0 || fermo) { ora0 = k; F.dopo = null; cut.v = 0; inquadra(); return; } if (F.dopo) { ora0 = F.dopo; } F.dopo = k; cut.v = 0; gsap.killTweensOf(cut); if (ora0 === k) { F.dopo = null; inquadra(); return; } gsap.to(cut, { v: 1, duration: 1.05, ease: 'none', onUpdate: inquadra, onComplete: () => { ora0 = k; F.dopo = null; cut.v = 0; inquadra(); } }); });
    inquadra();
  };
  const pezzo = () => { if (!P) return; const p = misura(), k = p.k; P.pezzi = [{ x: t.x, y: t.y, w: p.w / 2, h: p.h / 2, k, ra: t.a, z: al.z * .085 + .0008, dx: al.z * .03, dy: al.z * .035, a: al.z * .035 }]; P.u.uRiga = al.riga; P.sporco = true; };
  const agg = () => { chiudi(); pezzo(); finito(); presa.style.cssText = pos(); };
  const presa = document.createElement('div'); presa.className = 'presa'; tav.append(presa);
  const pos = () => { const p = misura(), c = Math.abs(Math.cos(t.a)), s = Math.abs(Math.sin(t.a)), w = p.w * c + p.h * s, h = p.w * s + p.h * c, VH = VW / 1.44; return `position:absolute;touch-action:none;left:${(t.x - w / 2) / VW * 100 + 50}%;top:${50 - (t.y + h / 2) / VH * 100}%;width:${w / VW * 100}%;height:${h / VH * 100}%`; };
  const giu = () => { clearTimeout(tLevo); gsap.to(al, { z: 0, riga: 1, duration: .22, overwrite: true, onUpdate: pezzo }); };
  const dici = () => { $('#stato').textContent = `${misura().nome}, ${pietre[stato.pietra].nome}. Taglio spostato: centro a ${Math.round((t.x + 1.4) * 100)} centimetri da sinistra e ${Math.round((.935 - t.y) * 100)} dall’alto.`; };
  const su = (d = 420) => { clearTimeout(tLevo); tLevo = setTimeout(() => { gsap.to(al, { z: 1, riga: .5, duration: fermo ? 0 : .7, ease: 'back.out(1.6)', overwrite: true, onUpdate: pezzo, onComplete: pezzo }); dici(); }, d); };
  const metri = (e) => { const r = tav.getBoundingClientRect(); return [((e.clientX - r.left) / r.width - .5) * VW, (.5 - (e.clientY - r.top) / r.height) * VW / 1.44]; };
  tav.addEventListener('pointerdown', (e) => { const [x, y] = metri(e), sulPezzo = e.target === presa; if (!sulPezzo && e.pointerType !== 'mouse') { preso = null; tav.tocco = [e.clientX, e.clientY]; return; } if (!sulPezzo) { t.x = x; t.y = y; } preso = [x - t.x, y - t.y]; tav.setPointerCapture(e.pointerId); giu(); agg(); });
  tav.addEventListener('pointermove', (e) => { if (!preso) return; const [x, y] = metri(e); t.x = x - preso[0]; t.y = y - preso[1]; agg(); });
  const fine = () => { if (preso) { preso = null; su(140); } }; tav.addEventListener('pointerup', (e) => { if (!preso && tav.tocco && Math.hypot(e.clientX - tav.tocco[0], e.clientY - tav.tocco[1]) < 8) { [t.x, t.y] = metri(e); giu(); agg(); su(); } tav.tocco = null; fine(); }); tav.addEventListener('pointercancel', fine);
  const ruota = () => { const a0 = t.a, prova = [15, 30, 45, 60, 75, 90, 105, 120, 135, 150, 165, 180]; for (const g of prova) { t.a = a0 + g * Math.PI / 180; if (ci()) break; } t.a = Math.atan2(Math.sin(t.a), Math.cos(t.a)); giu(); agg(); su(); };
  $('#ruota').addEventListener('click', ruota);
  tav.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (d) { e.preventDefault(); const p = e.shiftKey ? .2 : .06; t.x += d[0] * p; t.y += d[1] * p; giu(); agg(); su(); } else if (e.key.toLowerCase() === 'r' && !e.metaKey && !e.ctrlKey) { e.preventDefault(); ruota(); } });
  const metti = scelte($('#pezzi'), Object.entries(pezzi).map(([k, p]) => [k, p.nome]), stato.pezzo, (k) => { stato.pezzo = k; t.a = 0; al.z = 0; al.riga = 1; agg(); su(260); compila(k); });
  agg();
  if (!gl) return;
  pigro($('#taglia'), async () => {
    P = new Lastra($('#piano'), { base: ARANCIO, filo: [.02, .035, .9], max: 1.5 }); P.vista(VW, VW / 1.44); Object.assign(P.u, { uLastra: [1.4, .935], uTx: [1 / LX, 1 / LY, .5, .5], uT: .05, uLuce: [-.8, .9, 2.5, .27], uLucido: .3 }); await P.pietra(foto(stato.pietra));
F = new Stanze($('#finito'), ARANCIO, 1.5); await F.pietra(stato.pietra, foto(stato.pietra)); agg();
    let usata = stato.pietra; cambi.push(async (k) => { await P.pietra(foto(k)); if (!F.pietre.has(k)) await F.pietra(k, foto(k)); if (k !== stato.pietra) return; vecchia = usata; usata = k; passa.v = fermo ? 1 : 0; if (fermo) inquadra(); else gsap.to(passa, { v: 1, duration: 1.1, ease: 'power2.inOut', overwrite: true, onUpdate: inquadra }); });
    ritmo.push(() => {
      if (!inVista($('#taglia'), .05)) return;
      const nx = punta.vivo && !piccolo ? punta.x : 0, ny = punta.vivo && !piccolo ? punta.y : 0; const mo = Math.abs(nx - lx) + Math.abs(ny - ly) > .002; lx = nx; ly = ny; const mis = F.d.w !== Math.round($('#finito').clientWidth * F.d.sc);
      if (mo) { P.u.uCam = [nx * .22, ny * .14]; P.u.uLuce = [-.55 + nx * .8, .75 + ny * .4, 2.5, .27]; } P.fai(mo);
      if (mo || mis) inquadra(); const sp = F.sporco; F.sporco = false; if (ora0) F.fai(sp ? (mo && cut.v === 0 && !preso ? 'poco' : true) : false);
    });
  });
}

// ---------- lavorazioni
function sezioneLavorazioni() {
  const v = $('#fresa'); new IntersectionObserver((e) => e.forEach((x) => { if (x.isIntersecting && !fermo) v.play().catch(() => {}); else v.pause(); }), { threshold: .15 }).observe(v);
  if (fermo) return;
  gsap.fromTo('.fresa', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', ease: 'none', scrollTrigger: { trigger: '#lavorazioni', start: 'top 80%', end: 'top 15%', scrub: true } });
  $$('.passi div').forEach((d) => gsap.fromTo(d, { '--k': 0 }, { '--k': 1, duration: 1.1, ease: 'power2.out', scrollTrigger: { trigger: d, start: 'top 88%' } }));
}

// ---------- cura: acidi, macchie, finiture
const casi = {
  niente: ['Niente, è asciutto', '', 'Ogni giorno', 'Panno morbido, acqua e sapone neutro. Asciuga: il calcare dell’acqua lascia aloni. Aceto, anticalcare e creme abrasive restano nell’armadio.', '#e6e9ee'],
  limone: ['Limone', '', 'Non è una macchia, è un segno', 'Gli acidi (limone, aceto, vino, pomodoro, anticalcare) sciolgono un velo di pietra e tolgono il lucido. Il segno è opaco e nessun detersivo lo toglie: si rilucida. Tampona subito, sciacqua, asciuga.', '#ffe14a'],
  vino: ['Vino rosso', '', 'Colora e in più corrode', 'Il colore entra nei pori, l’acido opacizza. Tampona senza strofinare, sciacqua e asciuga. Se resta l’alone si prova un impacco assorbente per marmo, su un angolo nascosto prima.', '#e58aa0'],
  olio: ['Olio', '', 'Entra piano e scurisce', 'L’unto non rovina il lucido, ma penetra e lascia un’ombra. Coprila con fecola o talco per qualche ora e ripeti. Un trattamento antimacchia rallenta l’assorbimento e va rinnovato: non ferma gli acidi.', '#cdbb6a'],
};
const finit = { lucida: ['Lucida', 1], levigata: ['Levigata', .22], spazzolata: ['Spazzolata', .05] };
function sezioneCura() {
  let caso = fermo ? 'limone' : 'niente', S = null; const m = { r: 0 };
  const testo = () => { const c = casi[caso]; $('#curD').innerHTML = `<h3>${c[2]}</h3><p>${c[3]}</p>`; };
  const cade = () => { if (!S) return; const n = { niente: 0, limone: 1, vino: 2, olio: 3 }[caso]; S.u.uMac[3] = n || S.u.uMac[3]; gsap.to(m, { r: n ? S.rm : 0, duration: fermo ? 0 : 1.1, ease: n ? 'power3.out' : 'power2.in', overwrite: true, onUpdate: () => { S.u.uMac[2] = m.r; if (m.r < .002) S.u.uMac[3] = 0; S.sporco = true; } }); };
  scelte($('#gocce'), Object.entries(casi).map(([k, c]) => [k, c[0], `--c:${c[4]}`]), caso, (k) => { caso = k; m.r = 0; testo(); cade(); });
  scelte($('#finiture'), Object.entries(finit).map(([k, f]) => [k, f[0]]), stato.finitura, (k) => { stato.finitura = k; if (S) gsap.to(S.u, { uLucido: finit[k][1], duration: fermo ? 0 : .8, onUpdate: () => { S.sporco = true; } }); }); testo();
  if (!gl) return;
  pigro($('#cura'), async () => {
    const c = $('#superficie'); S = new Lastra(c, { base: BLU, max: 1.4 }); await S.pietra(foto('bianca'));
    const mis = () => { const W = c.clientWidth, H = c.clientHeight, a = W / H; S.vista(a, 1); S.rm = a > 1 ? .22 : .2; S.u.uMac = [a > 1 ? -a / 2 + (a / 2 * 1.16) * .5 : -.02, .0, m.r, S.u.uMac[3]]; S.u.uTx = [.36, .54, .56, .5]; S.sporco = true; }; mis(); addEventListener('resize', () => setTimeout(mis, 150)); cade();
    if (!fermo) new IntersectionObserver((e, o) => { if (e[0].isIntersecting && caso === 'niente') { o.disconnect(); setTimeout(() => caso === 'niente' && $('#gocce [data-k=limone]').click(), 700); } }, { threshold: .55 }).observe($('#cura'));
    let x = -.3, y = .25; ritmo.push((ora) => {
      if (!inVista(c, 0)) return; const r = c.getBoundingClientRect(), a = r.width / r.height, f = ora / 1000; let tx = -a * .16 + Math.sin(f * .5) * .34, ty = .05 + Math.cos(f * .37) * .2; if (fermo) { tx = -a * .2; ty = .1; }
      if (punta.vivo && !piccolo && punta.px !== undefined && punta.py > r.top && punta.py < r.bottom) { tx = ((punta.px - r.left) / r.width - .5) * a; ty = .5 - (punta.py - r.top) / r.height; }
      const dx = (tx - x) * .08, dy = (ty - y) * .08; x += dx; y += dy; S.u.uCam = [x * .3, y * .3]; S.u.uLuce = [x * .75, y * .75, 1.1, .07]; S.fai(Math.abs(dx) + Math.abs(dy) > .0004);
    });
  });
  if (!fermo && !piccolo) gsap.fromTo('.cura__p', { yPercent: 100 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '#cura', start: 'top 70%', end: 'top 2%', scrub: true } });
}

// ---------- preventivo dimostrativo
let compila = () => {};
function sezionePreventivo() {
  const f = $('#scheda'); $('#fPezzo').innerHTML = Object.entries(pezzi).map(([k, p]) => `<option value="${k}">${p.nome}</option>`).join('') + '<option value="altro">Altro pezzo</option>'; $('#fPietra').innerHTML = Object.entries(pietre).map(([k, p]) => `<option value="${k}">${p.nome}</option>`).join('');
  const conto = () => { const l = +f.l.value, p = +f.p.value, s = +f.s.value, ok = l > 0 && p > 0; const mq = l * p / 1e4; $('#conto').textContent = ok ? `Circa ${mq.toLocaleString('it-IT', { maximumFractionDigits: 2 })} m² di ${pietre[f.pietra.value].nome.toLowerCase()}, ${Math.round(mq * s / 100 * PESO).toLocaleString('it-IT')} kg${mq * s / 100 * PESO > 80 ? ': lo portiamo e lo posiamo noi.' : '.'}` : 'Scrivi le misure: calcoliamo superficie e peso.'; };
  compila = (k) => { const p = pezzi[k]; if (!p) return; f.pezzo.value = k; f.l.value = Math.round(p.w * 100); f.p.value = Math.round(p.h * 100); f.s.value = String(p.s); conto(); };
  f.pezzo.addEventListener('change', () => compila(f.pezzo.value)); f.pietra.addEventListener('change', () => { pietra(f.pietra.value); conto(); }); f.addEventListener('input', conto); cambi.push((k) => { f.pietra.value = k; conto(); }); compila('tavolo');
  f.addEventListener('submit', (e) => { e.preventDefault(); const vuoti = [f.nome, f.contatto].filter((i) => { const v = !i.value.trim(); i.classList.toggle('no', v); i.setAttribute('aria-invalid', v); return v; }); if (vuoti.length) { $('#esito').textContent = 'Mancano nome e un recapito.'; vuoti[0].focus(); return; } $('#esito').textContent = `Grazie ${f.nome.value.trim()}. È una prova: la richiesta non è stata inviata a nessuno.`; });
  if (!fermo) gsap.fromTo('.scheda', { y: 120, rotate: 1.6 }, { y: 0, rotate: 0, ease: 'none', scrollTrigger: { trigger: '#preventivo', start: 'top 85%', end: 'top 15%', scrub: true } });
}

// ---------- chiusura
function chiusura() {
  if (!gl) return; const el = $('#fine');
  pigro(el, async () => {
    const L = new Lastra($('#ultima'), { base: ARANCIO, max: 2 }), quale = () => (stato.pietra === 'bianca' ? 'nera' : stato.pietra); await document.fonts.ready; await L.pietra(foto(quale())); Object.assign(L.u, { uTx: [.5, .75, .02, .5], uLucido: .25, uLibro: 1, uT: .06, uTaglio: 1, uFronte: -2 }); if (innerWidth < 600) Object.assign(L.u, { uTx: [.4, .6, .655, .2], uLibro: 0, uT: .032 });   // su telefono il nome cade nella parte di lastra senza vene

    const mis = () => maschera(L, el, $$('[data-riga]', el), [$('.foro', el)]); mis(); let t, w0 = innerWidth; addEventListener('resize', () => { if (innerWidth === w0) return; w0 = innerWidth; clearTimeout(t); t = setTimeout(mis, 200); }); cambi.push(() => L.pietra(foto(quale())));
    ritmo.push((ora) => { const r = el.getBoundingClientRect(); if (r.top > innerHeight) return; const p = fermo ? 1 : lim((innerHeight - r.top) / r.height), a = r.width / r.height, f = fermo ? 2 : ora / 1000, ax = punta.vivo && !piccolo && !fermo ? punta.x : Math.sin(f * .3) * .6; L.u.uFronte = mix(-a * .55 - .2, a * .55 + .3, tra(p, .25, .97)); L.u.uTaglio = p < .97 ? 1 : 0; L.u.uCam = [ax * .16, .05]; L.u.uLuce = [ax * .8 - .2, .4, 1.15, 0]; L.fai(!fermo && (Math.abs(p - (L.pas || 0)) > .0005 || ora - (L.ora || 0) > 60 ? true : 'poco')); L.pas = p; L.ora = ora; });
  });
}

// ---------- menu
function menu() {
  let y0 = 0, via_ = false; const m = $('#fessura'), A = $$('a', m), S = A.map((a) => $(a.getAttribute('href')));
  ritmo.push(() => { const Y = scrollY; if (Math.abs(Y - y0) > 6) { via_ = Y > y0 && Y > innerHeight * .5; y0 = Y; } m.classList.toggle('via', via_ && !m.contains(document.activeElement)); m.classList.toggle('piena', fermo ? scrollY > 40 : scrollY > innerHeight * .3); const y = innerHeight * .4; let q = -1; S.forEach((s, i) => { const r = s.getBoundingClientRect(); if (r.top < y && r.bottom > y) q = i; }); A.forEach((a, i) => { a.classList.toggle('qui', i === q); if (i === q) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); });
}

menu(); sezionePietre(); sezionePreventivo(); sezioneTaglia(); sezioneLavorazioni(); sezioneCura(); chiusura();
viaggio().catch((e) => { console.error(e); document.documentElement.classList.remove('is-boot'); document.documentElement.classList.add('webgl-no'); });
// un solo orologio per tutta la pagina
gsap.ticker.lagSmoothing(0);
gsap.ticker.add((t) => { if (lenis) lenis.raf(t * 1000); punta.x += (punta.tx - punta.x) * .07; punta.y += (punta.ty - punta.y) * .07; for (const f of ritmo) f(t * 1000); });
addEventListener('load', () => ScrollTrigger.refresh());
