// ROSSACAMPAGNA — regia. u = schermate scorse nel percorso:
// 0 apertura · 0.12–1.3 i pomodori cadono e il rosso sale · 1.2–4.5 il tuffo (ripresa) · 4.5–5.6 il rosso si stringe nella bottiglia
// 5.4–6.7 livello, tappo, etichetta · 6.6–10.4 le conserve, un campo di colore dopo l'altro
import { gsap, ScrollTrigger, smoothScroll, createPointer, isMobile, reducedMotion, clamp, span, lerp, ease } from './_shared/engine/flat/index.js';
import { BOTTIGLIA, VASO, versa, quota, raggio, carica, sequenza } from './vetro.js';
import { CONSERVE, PIATTI } from './dati.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
const fermo = reducedMotion || new URLSearchParams(location.search).has('fermo'), piedi = () => innerWidth <= 760 || innerWidth / innerHeight < 0.95, P = 'media/pom/';
const lenis = fermo ? null : smoothScroll(), punta = createPointer();
if (fermo) root.classList.add('fermo');
const NF = 62, mob = piedi(), seq = sequenza(`media/${mob ? 'p' : 'g'}/`, NF, mob ? 7 : 9), ROSSO = '#d42a16';
const misuraTela = (cv, g, max = 1.5) => { const d = Math.min(devicePixelRatio || 1, max), r = cv.getBoundingClientRect(); cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); g.setTransform(d, 0, 0, d, 0, 0); g.imageSmoothingQuality = 'high'; return [r.width, r.height]; };

/* ---------- menu ---------- */
const testa = $('#testa'), apri = $('.apri');
const chiudi = () => { testa.classList.remove('aperta'); apri.setAttribute('aria-expanded', 'false'); lenis?.start(); };
apri.addEventListener('click', () => { const a = testa.classList.toggle('aperta'); apri.setAttribute('aria-expanded', a); a ? lenis?.stop() : lenis?.start(); });
$$('#menu a').forEach((a) => a.addEventListener('click', chiudi)); addEventListener('keydown', (e) => { if (e.key === 'Escape' && testa.classList.contains('aperta')) { chiudi(); apri.focus(); } });
const tinta = (su, pom, fog) => { root.style.setProperty('--su', su); pom ? root.style.setProperty('--pom', pom) : root.style.removeProperty('--pom'); fog ? root.style.setProperty('--fog', fog) : root.style.removeProperty('--fog'); };
let colore = ''; const CHIARO = ['#fffdf8', '#fffdf8', '#0b3a26'], SCURO = ['#0b3a26'];

/* ---------- gocce vere, fotografate ---------- */
class Gocce {
  constructor(img) { this.img = img; this.l = []; }
  lancia(x, y, n, forza, dim = 16, verso = null) { for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, v = forza * (0.4 + Math.random() * 0.8); this.l.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: dim * (0.25 + Math.random() ** 2), k: i % 2, verso, t: 0, a0: Math.random() * 6 }); } }
  passo(g, dt, W, H, arrivo) { this.l = this.l.filter((o) => { o.t += dt; if (o.verso) { const k = clamp(o.t / o.verso.d); const e = k * k * (3 - 2 * k); const x = (1 - e) ** 2 * o.x + 2 * (1 - e) * e * o.verso.mx + e * e * o.verso.x, y = (1 - e) ** 2 * o.y + 2 * (1 - e) * e * o.verso.my + e * e * o.verso.y; const ang = Math.atan2(y - (o.py ?? y), x - (o.px ?? x)); const st = clamp(Math.hypot(y - (o.py ?? y), x - (o.px ?? x)) / 22, 0, 1.1); o.px = x; o.py = y; this.d(g, o, x, y, ang, 1 + st); if (k >= 1) { arrivo?.(o); return false; } return true; } o.vy += 2300 * dt; o.x += o.vx * dt; o.y += o.vy * dt; this.d(g, o, o.x, o.y, Math.atan2(o.vy, o.vx), 1 + clamp(Math.hypot(o.vx, o.vy) / 1600, 0, 0.8)); return o.y < H + 40; }); }
  d(g, o, x, y, a, s) { const im = this.img[o.k]; if (!im.width) return; g.save(); g.translate(x, y); g.rotate(a); g.scale(s, 1 / Math.sqrt(s)); g.drawImage(im, -o.r, -o.r, o.r * 2, o.r * 2); g.restore(); }
}

/* ---------- percorso ---------- */
const ANG = 18;
async function percorso() {
  const cv = $('#tela'), g = cv.getContext('2d'), sez = $('#inizio'), palco = $('.palco');
  const nomi = ['a', 'b', 'c', 'd', 'mezzo', 'dat1', 'dat2', 'dat3', 'basilico1', 'basilico2', 'basilico3', 'b-vicino', 'a-vicino', 'basilico-vicino', 'dat-vicino', 'goccia1', 'goccia2'], S = {};
  const [b0, vuota, piena] = await Promise.all([carica('media/b/00.webp'), carica('media/vuota.webp'), carica('media/piena.webp'), document.fonts.ready, seq.pronta, ...nomi.map((n) => carica(`${P}${n}.webp`).then((i) => { S[n] = i; }))]);
  const giri = [b0]; const altri = () => { for (let i = 1; i < ANG; i++) if (!giri[i]) carica(`media/b/${String(i).padStart(2, '0')}.webp`).then((im) => { if (im.naturalWidth) giri[i] = im; }); };
  const gocce = new Gocce([S.goccia1, S.goccia2]);
  /* figura, x, y (frazioni), larghezza in vh, rotazione, profondità, ritardo della caduta */
  const LARGO = [['basilico3', .155, .19, 11, -16, .7, .10], ['dat3', .705, .16, 14, 28, .8, .14], ['basilico2', .30, .20, 9, 30, .6, .2], ['c', .05, .275, 21, -14, 1, .06], ['mezzo', .865, .26, 27, 16, 1.1, 0], ['a', .165, .79, 35, 10, 1.25, .1], ['dat1', .292, .90, 12, -38, 1.1, .22], ['basilico1', .585, .13, 13, 12, .9, .3], ['d', .985, .67, 20, -12, 1.2, .16], ['b-vicino', -.012, .97, 52, -20, 2.1, .02], ['dat-vicino', .998, .20, 15, 60, 1.7, .05], ['a-vicino', .955, 1.05, 30, 24, 1.9, .12]];
  const RITTO = [['basilico3', .12, .30, 10, -16, .7, .10], ['dat3', .88, .27, 11, 28, .8, .14], ['c', .10, .47, 15, -14, 1, .06], ['mezzo', .93, .435, 17, 16, 1.1, 0], ['a', .17, .665, 20, 10, 1.25, .1], ['basilico1', .72, .285, 8, 12, .9, .3], ['d', .885, .655, 16, -12, 1.2, .16], ['dat-vicino', .93, .955, 12, 40, 1.8, .02]];
  const apre = $('#apre'), pezzi = $$('.r b', apre), nas = $('#nastro'), pan = $$('.pan'), fr = $$('#frasi > div'), og = pan.map((p) => $('.pan__o img', p)), righe = pan.map((p) => [$('h2', p), $('.pan__t', p)]), gira = $('#gira');
  let W, H, VERT, u = 0, t = 0, fv = 0, ang = 0, vel = 0, trascina = null, entra = { v: 0 }, hb, bx, by, posa;
  const misura = () => { [W, H] = misuraTela(cv, g, mob ? 2 : 1.5); VERT = piedi(); posa = (VERT ? RITTO : LARGO).map((p, i) => ({ p, i, tuffo: false }));
    hb = VERT ? H * .60 : H * 1.13; bx = VERT ? .5 : .43; by = VERT ? H * .485 : H * .615; root.style.setProperty('--bx', bx * 100 + 'vw'); root.style.setProperty('--bw', hb * .158 + (VERT ? 0 : W * .008) + 'px');
    palco.dataset.v = VERT; };
  misura(); addEventListener('resize', () => { misura(); disegna(0); });
  const livello = (x, y) => y + Math.sin(x * .006 + t * 1.9) * 9 + Math.sin(x * .013 - t * 2.6) * 5 + Math.sin(x * .0027 + t * .9) * 14;
  const film = (i) => { const f = seq.da(i); if (!f) { g.fillStyle = ROSSO; g.fillRect(0, 0, W, H); return; } const s = Math.max(W / f.width, H / f.height) * 1.002, w = f.width * s, h = f.height * s; g.drawImage(f, (W - w) / 2, (H - h) / 2, w, h); };
  const bott = (im, cx, cy, h, a = 0) => { const w = h * .4; if (a) { g.save(); g.translate(cx, cy + h * .4); g.rotate(a); g.drawImage(im, -w / 2, -h * .9, w, h); g.restore(); } else g.drawImage(im, cx - w / 2, cy - h / 2, w, h); };
  const ombra = (cx, y, r, a) => { g.save(); g.globalAlpha = a; g.translate(cx, y); g.scale(1, .13); const s = g.createRadialGradient(0, 0, 0, 0, 0, r); s.addColorStop(0, 'rgb(5 50 28 / .5)'); s.addColorStop(.6, 'rgb(5 50 28 / .22)'); s.addColorStop(1, 'rgb(5 50 28 / 0)'); g.fillStyle = s; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.restore(); };

  function disegna(dt) {
    g.clearRect(0, 0, W, H); if (!W) return;
    const sale = span(u, .3, 1.28), y0 = lerp(H + 60, -70, sale ** 1.25);
    /* apertura: la bottiglia e i pomodori */
    if (u < 1.32) {
      const e = entra.v, su = ease(clamp(e * 1.3)), px = punta.x, py = punta.y, giro = fermo ? 0 : ((Math.round(px * 2.2) % ANG) + ANG) % ANG;
      bott(giri[giro] || b0, bx * W + px * 5, by + (1 - su) * H * .9 + Math.sin(t * .9) * 4 , hb, (1 - su) * .12 + Math.sin(t * .6) * .006);
      for (const o of posa) {
        const [n, x, y, l, r, z, rit] = o.p, im = S[n], w = l / 100 * H, h = w * im.height / im.width, a = ease(clamp(e * 1.7 - .1 * (o.i % 6))), c = Math.max(0, u - rit * .55), cad = c * c * H * (1.1 + z * .85), fx = Math.sin(t * (.5 + z * .16) + o.i * 1.7) * 5 * z, fy = Math.cos(t * (.62 + z * .1) + o.i * 2.3) * 8 * z;
        const X = x * W + fx + px * 13 * z, Y = y * H + fy + py * 10 * z + cad - (1 - a) * H * (.7 + z * .3); if (Y - h / 2 > H + 200) continue;
        if (!fermo && !o.tuffo && u > .2 && Y > livello(X, y0) - h * .1 && Y < H * 1.05) { o.tuffo = true; gocce.lancia(X, livello(X, y0), 12, H * 1.05, 9 + w * .05); }
        if (u < .1) o.tuffo = false;
        g.save(); g.translate(X, Y); g.rotate((r + Math.sin(t * .5 + o.i) * 3 * z + c * c * 120 * (o.i % 2 ? 1 : -1) * z) * Math.PI / 180); g.drawImage(im, -w / 2, -h / 2, w, h); g.restore();
      }
    }
    const indice = u < 1.3 ? 0 : Math.min(NF - 1, Math.round(fv));
    /* il rosso sale e copre tutto */
    if (u > .25 && u < 1.32) { g.save(); g.beginPath(); g.moveTo(0, H + 5); for (let x = 0; x <= W + 16; x += 16) g.lineTo(x, livello(x, y0)); g.lineTo(W + 16, H + 5); g.closePath(); g.clip(); film(0); const s = g.createLinearGradient(0, y0 - 20, 0, y0 + 90); s.addColorStop(0, 'rgb(255 120 90 / .55)'); s.addColorStop(.25, 'rgb(255 80 50 / .22)'); s.addColorStop(1, 'rgb(255 80 50 / 0)'); g.fillStyle = s; g.fillRect(0, y0 - 40, W, 140); g.restore();
      g.beginPath(); for (let x = 0; x <= W + 16; x += 16) g[x ? 'lineTo' : 'moveTo'](x, livello(x, y0) + 1.5); g.strokeStyle = 'rgb(255 190 165 / .75)'; g.lineWidth = 2.5; g.stroke(); }
    if (gocce.l.length) gocce.passo(g, dt, W, H);
    /* il tuffo */
    if (u >= 1.32 && u < 4.55) film(indice);
    /* il rosso si stringe nella bottiglia */
    if (u >= 4.55) {
      const k = ease(span(u, 4.55, 5.65)), h1 = VERT ? H * .52 : H * .96, cx1 = .5 * W, cy1 = VERT ? H * .30 : H * .515, Zm = Math.max(W / (.29 * h1), H / (.46 * h1)) * 1.08, z = Math.exp(lerp(Math.log(Zm), 0, k)), h = h1 * z;
      const pos = nastroX(), giu = VERT ? lerp(H * .60 - cy1, 0, ease(span(u, 6.25, 6.75))) : 0;
      /* all'inizio lo schermo sta tutto dentro la parte bassa della bottiglia */
      const cx = cx1 - pos * W, cy = lerp(H * .5 - h * .165, cy1 + giu, ease(span(u, 4.55, 5.6))), w = h * .4;
      if (pos < 1) {
        if (z < 1.6) ombra(cx, cy + h * .468, h * .22, (1.6 - z) / .6);
        const zl = lerp(12.6, BOTTIGLIA.max - .1, ease(span(u, 5.3, 6.1))), inc = Math.sin(t * 2.2) * .035 * (1 - span(u, 6, 6.2)) + Math.sin(u * 9) * .03 * (1 - span(u, 5.9, 6.2)), et = ease(span(u, 6.28, 6.72)), ta = span(u, 6.05, 6.33);
        if (et < 1) { if (zl > BOTTIGLIA.max - .2) g.drawImage(piena, cx - w / 2, cy - h / 2, w, h); else versa(g, BOTTIGLIA, vuota, piena, cx - w / 2, cy - h / 2, h, zl, inc); }
        if (z > 1.35) { g.save(); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = clamp((Math.log(z) / Math.log(Zm) - .3) / .5); const q = cy - h / 2 + quota(BOTTIGLIA, zl, h), rr = raggio(BOTTIGLIA, zl, h), pz = rr * .147, dq = Math.tan(inc) * rr; g.beginPath(); g.moveTo(cx - w, q - dq); g.lineTo(cx - rr, q - dq); g.bezierCurveTo(cx - rr, q + pz - dq, cx + rr, q + pz + dq, cx + rr, q + dq); g.lineTo(cx + w, q + dq); g.lineTo(cx + w, q + H * 4); g.lineTo(cx - w, q + H * 4); g.closePath(); g.clip(); film(NF - 1); g.restore(); }
        if (ta > 0 && et < 1) { const c = h * .127, im = b0, q = im.height * .127; g.globalAlpha = clamp(ta * 3); g.drawImage(im, 0, 0, im.width, q, cx - w / 2, cy - h / 2 - (1 - ta * ta) * H * .4, w, c); g.globalAlpha = 1; }
        if (et > 0) { const fin = u > 6.72, a = fin ? ((Math.round((ang + 180 * ease(span(u, 6.75, 7.2))) / 10) % ANG) + ANG) % ANG : 0, im = giri[a] || b0; if (et < 1) { g.save(); g.beginPath(); g.rect(cx - w / 2, cy - h / 2, w * lerp(.1, .9, et), h); g.clip(); g.drawImage(im, cx - w / 2, cy - h / 2, w, h); g.restore(); } else g.drawImage(im, cx - w / 2, cy - h / 2, w, h); }
      }
    }
  }
  const nastroX = () => ease(span(u, 7.25, 8.15)) + ease(span(u, 8.45, 9.25)) + ease(span(u, 9.5, 10.25));
  function scena() {
    /* testi */
    const s = span(u, .15, .75); pezzi.forEach((b, i) => { b.parentNode.style.transform = `translateX(${(i ? 1 : -1) * s * (VERT ? 0 : 5)}vw)`; b.style.transform = `translate3d(0, ${(1 - ease(clamp(entra.v * 1.6 - .15 - i * .12))) * 118}%, 0)`; });
    $('.apre__t').style.opacity = ease(clamp(entra.v * 2 - 1)) * (1 - span(u, .1, .35)); apre.style.visibility = u > 1.35 ? 'hidden' : ''; apre.inert = u > .5;
    [[1.55, 2.75], [3.0, 4.35], [5.15, 6.35]].forEach(([a, b], i) => { const e = span(u, a, a + .3), v = span(u, b - .25, b), d = fr[i]; d.style.visibility = e > 0 && v < 1 ? 'visible' : 'hidden'; d.style.opacity = e * (1 - v); d.style.transform = `translateY(${(1 - ease(e)) * 60 - ease(v) * 60}px)`; });
    const pos = nastroX(); nas.style.transform = `translate3d(${-pos * 100}%,0,0)`; pan.forEach((p, i) => p.style.setProperty('--g', i === Math.ceil(pos) ? Math.sin(Math.PI * (pos % 1)).toFixed(3) : 0)); nas.style.visibility = u > 6.2 ? 'visible' : 'hidden';
    righe.forEach(([h, p], i) => { const e = i ? ease(clamp(1.25 - Math.abs(pos - i) * 1.25)) : ease(span(u, 6.5, 6.95)); h.style.opacity = p.style.opacity = i ? 1 : e; if (!VERT) h.style.transform = `translate(${(1 - e) * (i ? 9 : -5)}vw, -58%)`; else h.style.transform = `translateX(${(1 - e) * 16}vw)`; p.style.translate = `${(1 - e) * 5}vw 0`; pan[i].inert = Math.abs(pos - i) > .5; });
    og.forEach((im, i) => { if (!im) return; const d = clamp(i - pos, -1, 1); im.style.transform = `rotate(${d * 26}deg) translateX(${d * 12}%)`; });
    const c = testa.classList.contains('aperta') ? CHIARO : (u > 1.12 && u < 4.95) || pos > 2.55 ? CHIARO : SCURO; const fuori = scrollY > sez.offsetTop + sez.offsetHeight - 40; if (!fuori && c.join() !== colore) { colore = c.join(); tinta(...c); }
    testa.classList.toggle('dentro', u > .6);
  }
  if (fermo) { entra.v = 1; root.classList.remove('is-boot'); $('.frasi').style.setProperty('--foto', `url(media/${mob ? 'p' : 'g'}/30.webp)`); disegna(0); testa.classList.add('dentro'); const p = pan[0]; const d = document.createElement('div'); d.className = 'pan__o'; d.innerHTML = '<img src="media/b/00.webp" width="540" height="1350" alt="Bottiglia di passata Rossacampagna da 700 grammi">'; d.style.height = VERT ? '' : '88vh'; p.prepend(d); gira.remove(); return; }
  /* girare la bottiglia: trascinando, con le frecce e un po' con lo scorrimento */
  const segna = () => gira.setAttribute('aria-valuenow', ((Math.round(ang) % 360) + 360) % 360);
  gira.addEventListener('pointerdown', (e) => { trascina = e.clientX; gira.setPointerCapture(e.pointerId); altri(); });
  gira.addEventListener('pointermove', (e) => { if (trascina === null) return; vel = (e.clientX - trascina) * .55; ang -= vel; trascina = e.clientX; }); ['pointerup', 'pointercancel'].forEach((k) => gira.addEventListener(k, () => { trascina = null; segna(); }));
  gira.addEventListener('keydown', (e) => { const d = { ArrowLeft: -20, ArrowRight: 20 }[e.key]; if (d) { e.preventDefault(); altri(); gsap.to({ a: ang }, { a: ang + d, duration: .35, onUpdate() { ang = this.targets()[0].a; }, onComplete: segna }); } });
  let vis = true, prima = 0; new IntersectionObserver(([e]) => { vis = e.isIntersecting; }).observe(palco);
  const leggi = () => { const n = clamp((scrollY - sez.offsetTop) / innerHeight, 0, 12); u = n; };
  ScrollTrigger.create({ trigger: sez, start: 'top top', end: 'bottom bottom', onUpdate: leggi, onRefresh: leggi });
  gsap.ticker.add((tt, d) => { if (!vis) return; const dt = Math.min(.05, d / 1000); t = tt; const m = span(u, 1.22, 4.5) * (NF - 1); fv += (m - fv) * Math.min(1, dt * 12); if (u >= 1.25) altri(); if (trascina === null) { ang -= vel; vel *= .93; } scena(); disegna(dt); });
  leggi(); fv = span(u, 1.22, 4.5) * (NF - 1); root.classList.remove('is-boot'); if (u > .3) entra.v = 1; else gsap.to(entra, { v: 1, duration: 1.7, ease: 'power2.out', delay: .1 }); setTimeout(altri, 2500);
  $('#conserve').style.top = 0; const vaiConserve = (e) => { e.preventDefault(); chiudi(); const y = sez.offsetTop + innerHeight * 7.22; lenis ? lenis.scrollTo(y, { duration: 2.4 }) : scrollTo(0, y); };
  document.addEventListener('click', (e) => { const a = e.target.closest('a[href="#conserve"]'); if (a) { e.stopImmediatePropagation(); vaiConserve(e); } }, true);
}

/* ---------- schiaccia ---------- */
async function schiaccia() {
  const sez = $('#schiaccia'), cv = $('#gesto'), g = cv.getContext('2d'), tav = $('#tavolo'), conta = $('#conta'), rifai = $('#rifai'), N = 9;
  const [vuoto, pieno, tuo, g1, g2] = await Promise.all(['media/vaso-vuoto.webp', 'media/vaso-pieno.webp', 'media/vaso-tuo.webp', P + 'goccia1.webp', P + 'goccia2.webp'].map(carica)); carica(P + 'scoppio.webp'); carica(P + 'calotta.webp');
  const gocce = new Gocce([g1, g2]), figure = ['a', 'b', 'c', 'd'], st = { z: 0, mira: 0, tappo: 0, et: 0, onda: 0, salto: 0 };
  const LARGO = [[.45, .40, 17], [.565, .24, 13], [.93, .33, 15], [.475, .66, 20], [.40, .87, 15], [.965, .60, 19], [.905, .87, 17], [.54, .90, 18], [.355, .725, 12]], RITTO = [[.16, .445, 12], [.42, .42, 9.5], [.86, .43, 11.5], [.10, .60, 12.5], [.91, .585, 12], [.64, .455, 9], [.12, .755, 13], [.90, .75, 13], [.30, .85, 10.5]];
  let W, H, V, jh, jx, jy, fatti = 0, vis = false, t = 0;
  const pomi = LARGO.map((_, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pomo'; b.setAttribute('aria-label', `Schiaccia il pomodoro ${i + 1}`); b.innerHTML = `<img src="${P}${figure[i % 4]}.webp" alt="" draggable="false">`; tav.append(b); b.addEventListener('pointerdown', () => { if (!b.fatto && !fermo) gsap.to(b.firstChild, { scaleY: .78, scaleX: 1.14, duration: .1 }); }); ['pointerleave', 'pointercancel'].forEach((k) => b.addEventListener(k, () => { if (!b.fatto) gsap.to(b.firstChild, { scaleY: 1, scaleX: 1, duration: .6, ease: 'elastic.out(1,.4)' }); })); b.addEventListener('click', () => rompi(b, i)); return b; });
  const misura = () => { [W, H] = misuraTela(cv, g, 1.6); V = piedi(); jh = V ? Math.min(H * .37, W * .84) : Math.min(H * .66, W * .42); jx = W * (V ? .5 : .725); jy = V ? H * .70 : H * .60; pomi.forEach((b, i) => { const [x, y, l] = (V ? RITTO : LARGO)[i], d = Math.max(56, l / 100 * H * (V ? .92 : 1)); Object.assign(b.style, { width: d + 'px', height: d + 'px', left: x * W - d / 2 + 'px', top: y * H - d / 2 + 'px' }); b.d = d; b.x = x * W; b.y = y * H; }); if (fermo) disegna(0); };
  function disegna(dt) {
    g.clearRect(0, 0, W, H); const x = jx - jh / 2, y = jy - jh / 2 - st.salto * jh * .05, giro = 0;
    g.save(); g.translate(jx, jy + jh * .462); g.scale(1, .13); const s = g.createRadialGradient(0, 0, 0, 0, 0, jh * .48); s.addColorStop(0, 'rgb(90 15 0 / .42)'); s.addColorStop(.65, 'rgb(90 15 0 / .2)'); s.addColorStop(1, 'rgb(90 15 0 / 0)'); g.fillStyle = s; g.beginPath(); g.arc(0, 0, jh * .48, 0, 7); g.fill(); g.restore();
    const z = lerp(VASO.min, VASO.max - .02, st.z);
    if (st.z > .997) g.drawImage(pieno, x, y, jh, jh); else versa(g, VASO, vuoto, pieno, x, y, jh, z, Math.sin(t * 7) * st.onda);
    if (st.et > 0) { const k = st.et; g.save(); g.beginPath(); g.rect(x, y + jh * .19, jh * k, jh); g.clip(); g.drawImage(tuo, x, y, jh, jh); g.restore(); }
    if (st.tappo > 0) { const c = .19; g.globalAlpha = clamp(st.tappo * 4); g.drawImage(tuo, 0, 0, tuo.width, tuo.height * c, x, y - (1 - st.tappo) * jh * .6, jh, jh * c); g.globalAlpha = 1; }
    gocce.passo(g, dt, W, H * 2, () => { st.onda = Math.min(.075, st.onda + .012); });
  }
  function rompi(b, i) {
    if (b.fatto) return; b.fatto = true; b.classList.add('fatto'); fatti++; const im = b.firstChild, d = b.d, ultimo = fatti === N; b.setAttribute('aria-disabled', 'true'); b.tabIndex = -1; const poi = pomi.slice(i + 1).concat(pomi).find((x) => !x.fatto); if (document.activeElement === b && poi) poi.focus({ preventScroll: true });
    conta.textContent = ultimo ? 'Barattolo pieno: la passata l’hai fatta tu.' : fatti === N - 1 ? 'Ne manca uno.' : `Ne mancano ${N - fatti}.`; $('#invito').style.opacity = '';
    if (fermo) { b.style.visibility = 'hidden'; st.z = fatti / N; if (ultimo) { st.tappo = st.et = 1; rifai.hidden = false; } disegna(0); return; }
    const x = b.x, y = b.y + d * .1, sc = document.createElement('img'), ca = document.createElement('img'); sc.src = P + 'scoppio.webp'; ca.src = P + 'calotta.webp'; sc.alt = ca.alt = ''; b.append(sc, ca); gsap.set(sc, { width: d * 1.36, marginLeft: -d * .68, scale: .5, opacity: 0, bottom: -d * .02 }); gsap.set(ca, { width: d * .92, marginLeft: -d * .46, opacity: 0, bottom: d * .42 });
    const lato = x > jx ? -1 : 1, bocca = jy - jh * .40;
    gsap.timeline().to(im, { scaleY: .42, scaleX: 1.42, duration: .09, ease: 'power3.in' }).set(im, { opacity: 0 }).set([sc, ca], { opacity: 1 })
      .add(() => { gocce.lancia(x, y, 9, 620, d * .075); const n = V ? 16 : 22; for (let k = 0; k < n; k++) gocce.lancia(x + (Math.random() - .5) * d * .6, y - d * .1, 1, 1, d * .13, { x: jx + (Math.random() - .5) * jh * .34, y: bocca + jh * .12, mx: lerp(x, jx, .45) + (Math.random() - .5) * d, my: Math.min(y, bocca) - H * (.16 + Math.random() * .22), d: .55 + Math.random() * .45 }); })
      .to(sc, { scale: 1, duration: .16, ease: 'back.out(2)' }, '<').to(ca, { y: -d * 1.2, x: lato * -d * .7, rotation: lato * -150, duration: .95, ease: 'power2.out' }, '<').to(ca, { opacity: 0, scale: .6, duration: .3 }, '-=.35').to(sc, { scaleY: 0, scaleX: .8, opacity: .4, duration: .55, ease: 'power2.in' }, .3).set([sc, ca], { display: 'none' });
    st.mira = fatti / N; gsap.to(st, { z: st.mira, duration: .9, delay: .6, ease: 'power2.out', overwrite: false });
    if (ultimo) gsap.timeline({ delay: 1.7 }).set(st, { z: 1 }).to(st, { tappo: 1, duration: .55, ease: 'bounce.out' }).to(st, { et: 1, duration: .85, ease: 'power2.inOut' }, '-=.1').to(st, { salto: 1, duration: .22, ease: 'power2.out', yoyo: true, repeat: 1 }).add(() => { rifai.hidden = false; if (document.activeElement === b) rifai.focus({ preventScroll: true }); });
  }
  rifai.addEventListener('click', () => { rifai.hidden = true; fatti = 0; gsap.to(st, { z: 0, tappo: 0, et: 0, duration: fermo ? 0 : .7, onComplete: () => disegna(0) }); conta.textContent = 'Ne servono nove.'; pomi.forEach((b, i) => { b.fatto = false; b.classList.remove('fatto'); b.tabIndex = 0; b.removeAttribute('aria-disabled'); b.style.visibility = ''; while (b.children.length > 1) b.lastChild.remove(); if (fermo) return; gsap.fromTo(b.firstChild, { opacity: 1, y: -H, scale: 1, rotation: -40 }, { y: 0, rotation: 0, scale: 1, duration: .8, delay: i * .06, ease: 'bounce.out' }); }); pomi[0].focus({ preventScroll: true }); });
  misura(); addEventListener('resize', misura); if (fermo) return;
  gsap.set(pomi.map((b) => b.firstChild), { y: () => -H * 1.1, rotation: () => gsap.utils.random(-70, 70) });
  ScrollTrigger.create({ trigger: sez, start: 'top 45%', once: true, onEnter: () => pomi.forEach((b, i) => gsap.to(b.firstChild, { y: 0, rotation: 0, duration: 1, delay: .06 * i, ease: 'bounce.out', onStart: () => b.classList.add('giu') })) });
  gsap.fromTo('.cola', { scaleY: .12 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: sez, start: 'top bottom', end: 'top top', scrub: .4 } });
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; }).observe(sez);
  gsap.ticker.add((tt, d) => { if (!vis) return; t = tt; const dt = Math.min(.04, d / 1000); st.onda *= .97; disegna(dt); });
}

/* ---------- stagione ---------- */
function stagione() {
  if (fermo) return; const sez = $('#stagione'), li = $$('#mesi li'), fru = $('.frutto'); li.forEach((l) => { const h = $('h2', l), tx = h.textContent; h.setAttribute('aria-label', tx); h.innerHTML = [...tx].map((c) => `<span aria-hidden="true">${c}</span>`).join(''); l.let = $$('span', h); l.p = $('p', l); });
  const col = gsap.utils.interpolate(['#d8efbd', '#e6f0a8', '#ffe08a', '#ffc928']), E = [[-.2, .2], [.2, .45], [.45, .7], [.7, 1.2]];
  ScrollTrigger.create({ trigger: sez, start: 'top top', end: 'bottom bottom', onUpdate: (s) => passo(s.progress), onRefresh: (s) => passo(s.progress) });
  function passo(p) { sez.style.background = col(p); fru.style.setProperty('--v', span(p, .32, .66)); fru.style.setProperty('--m', span(p, .56, .88)); fru.style.transform = `translateX(-50%) scale(${lerp(.62, 1.04, ease(span(p, 0, .9)))}) rotate(${lerp(-7, 5, p)}deg)`;
    li.forEach((l, i) => { const [a, b] = E[i], e = span(p, a, a + .07), v = span(p, b - .055, b), on = e > 0 && v < 1; l.style.visibility = on ? 'visible' : 'hidden'; if (!on) return; l.let.forEach((s, k) => { const d = k * .06; s.style.transform = `translateY(${(1 - ease(clamp(e * 1.4 - d))) * 118 - ease(clamp(v * 1.4 - d)) * 118}%)`; }); l.p.style.opacity = clamp(e * 2 - 1) * (1 - v * 2); l.p.style.translate = `0 ${(1 - e) * 40}px`; }); }
  passo(0);
}

/* ---------- in cucina ---------- */
function cucina() {
  const ul = $('#piatti'), dis = $('#dispensa'), img = {}; CONSERVE.forEach((c) => { const i = new Image(); i.src = c.img; i.alt = ''; dis.append(i); img[c.id] = i; });
  ul.innerHTML = PIATTI.map((p, i) => `<li><button type="button" aria-expanded="false" aria-controls="cosa${i}">${p.nome}</button><div class="cosa" id="cosa${i}"><div><p>${p.testo}</p></div></div></li>`).join(''); const li = $$('li', ul), bs = $$('button', ul); let ora = -1;
  const mostra = (i) => { if (i === ora) return; ora = i; li.forEach((l, k) => { l.classList.toggle('on', k === i); bs[k].setAttribute('aria-expanded', k === i); $('.cosa', l).inert = k !== i; }); const usa = PIATTI[i].usa, s = piedi() ? .92 : 1; CONSERVE.forEach((c) => { const k = usa.indexOf(c.id), el = img[c.id], due = usa.length > 1; gsap.to(el, { xPercent: -50, x: due && k >= 0 ? dis.offsetWidth * (k ? .22 : -.22) : 0, y: k < 0 ? innerHeight * 1.1 : 0, rotation: k < 0 ? 24 : due ? (k ? 5 : -4) : -3, scale: (due ? (piedi() ? .82 : .7) : 1) * (c.id === 'pelati' ? .74 : c.id === 'datterini' ? .78 : 1) * s, opacity: k < 0 ? 0 : 1, transformOrigin: '50% 100%', duration: fermo ? 0 : k < 0 ? .45 : .85, ease: k < 0 ? 'power2.in' : 'back.out(1.3)', delay: k < 0 || fermo ? 0 : .12 + k * .1, overwrite: true }); }); };
  gsap.set(Object.values(img), { xPercent: -50, y: innerHeight, opacity: 0 }); mostra(0);
  bs.forEach((b, i) => { b.addEventListener('click', () => { mostra(i); if (!piedi() || fermo) return; setTimeout(() => { const m = b.getBoundingClientRect().top - dis.getBoundingClientRect().bottom - 4; if (m < 0) lenis ? lenis.scrollTo(scrollY + m, { duration: .8 }) : scrollBy({ top: m, behavior: 'smooth' }); }, 520); }); b.addEventListener('focus', () => { if (b.matches(':focus-visible')) mostra(i); }); if (matchMedia('(hover:hover) and (pointer:fine)').matches) b.addEventListener('pointerenter', () => mostra(i)); });
  if (fermo) return; gsap.fromTo('.cucina', { '--arco': '34vh' }, { '--arco': '0vh', ease: 'none', scrollTrigger: { trigger: '.cucina', start: 'top 110%', end: 'top 10%', scrub: true } });
  gsap.from('.cucina > h2', { yPercent: 60, opacity: 0, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: '.cucina > h2', start: 'top 85%' } }); gsap.from(li, { x: -60, opacity: 0, stagger: .07, duration: .8, ease: 'power3.out', scrollTrigger: { trigger: ul, start: 'top 80%' } });
}

/* ---------- negozi ---------- */
function negozi() {
  $('#scelte').innerHTML = CONSERVE.map((c, i) => `<label style="--c:${c.c}"><input type="checkbox" name="cosa" value="${c.nome}" ${i ? '' : 'checked'}><span><img src="${c.img}" alt="" loading="lazy"></span>${c.nome}</label>`).join('');
  const f = $('#modulo'), es = $('#esito'), segna = () => { const v = $$('input:checked', f).map((x) => x.value); $$('.listino tbody tr').forEach((r) => r.classList.toggle('vale', v.includes($('th', r).textContent))); return v; }; f.addEventListener('change', segna); segna();
  f.addEventListener('submit', (e) => { e.preventDefault(); const v = segna(), ch = $('#chi'), po = $('#posta'), ok1 = ch.value.trim().length > 1, ok2 = /^\S+@\S+\.\S+$/.test(po.value); ch.setAttribute('aria-invalid', !ok1); po.setAttribute('aria-invalid', !ok2); if (!v.length) { es.textContent = 'Scegli almeno una conserva da assaggiare.'; return; } if (!ok1 || !ok2) { es.textContent = !ok1 ? 'Scrivi il nome del locale o del negozio.' : 'Controlla l’indirizzo email.'; (ok1 ? po : ch).focus(); return; } es.textContent = `Campionatura pronta per ${ch.value.trim()}: ${v.join(', ').toLowerCase()}. È una prova: il messaggio non è partito.`; });
  if (!fermo) gsap.from('.listino tbody tr', { opacity: 0, y: 26, stagger: .06, duration: .7, ease: 'power3.out', scrollTrigger: { trigger: '.listino', start: 'top 82%' } });
}

/* ---------- finale: il rosso sale con i pomodori a galla ---------- */
async function finale() {
  const cv = $('#onda'), g = cv.getContext('2d'), im = await Promise.all(['a', 'dat3', 'c', 'basilico1', 'd', 'dat1', 'b'].map((n) => carica(`${P}${n}.webp`))); let W, H, t = 0, p = fermo ? 1 : 0, vis = fermo;
  const mis = () => { [W, H] = misuraTela(cv, g); if (fermo) dis(); }; const PO = [[.06, 1], [.2, .5], [.35, .74], [.47, .5], [.62, 1.1], [.78, .46], [.92, .8]];
  const liv = (x) => H * lerp(1.02, .62, p) + Math.sin(x * .005 + t * 1.3) * 12 + Math.sin(x * .011 - t * 1.9) * 6;
  function dis() { g.clearRect(0, 0, W, H); const b = Math.min(H * .62, W * .24); PO.forEach(([x, s], i) => { const X = x * W, w = b * s, h = w * im[i].height / im[i].width, y = liv(X) - h * .16; g.save(); g.translate(X, y); g.rotate(Math.sin(t * .9 + i * 2) * .13 + (i % 2 ? 1.1 : -.1)); g.drawImage(im[i], -w / 2, -h / 2, w, h); g.restore(); }); g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 14; x += 14) g.lineTo(x, liv(x)); g.lineTo(W + 14, H); g.fillStyle = '#dc2c16'; g.fill(); g.beginPath(); for (let x = 0; x <= W + 14; x += 14) g[x ? 'lineTo' : 'moveTo'](x, liv(x) + 1.5); g.strokeStyle = 'rgb(255 180 155 / .8)'; g.lineWidth = 2.5; g.stroke(); }
  mis(); addEventListener('resize', mis); if (fermo) return; new IntersectionObserver(([e]) => { vis = e.isIntersecting; }).observe(cv); ScrollTrigger.create({ trigger: cv, start: 'top bottom', end: 'bottom 55%', onUpdate: (s) => { p = s.progress; }, onRefresh: (s) => { p = s.progress; } }); gsap.ticker.add((tt) => { if (vis) { t = tt; dis(); } });
}

negozi(); cucina(); stagione();
await percorso(); schiaccia(); finale();
if (!fermo) {
  const zone = [['#schiaccia', SCURO], ['#stagione', SCURO], ['#cucina', SCURO], ['#negozi', CHIARO], ['#contatti', CHIARO]];
  zone.forEach(([s, c]) => ScrollTrigger.create({ trigger: s, start: 'top 40', end: 'bottom 40', onToggle: (x) => { if (x.isActive && !testa.classList.contains('aperta')) { colore = ''; tinta(...c); } } }));
  let y0 = 0; addEventListener('scroll', () => { const y = scrollY; if (Math.abs(y - y0) < 6) return; testa.classList.toggle('via', y > y0 && y > innerHeight * .25 && !testa.classList.contains('aperta')); y0 = y; }, { passive: true });
}
document.fonts.ready.then(() => ScrollTrigger.refresh()); root.dataset.pronto = '1';
