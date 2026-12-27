// ALTAQUIETA — regia. Lo scroll è la quota: prato, nebbia, sole, discesa, prato. Il bruciatore aggiunge quota e luce.
import { gsap, ScrollTrigger, smoothScroll, createPointer, reducedMotion, clamp, lerp, span } from './_shared/engine/flat/index.js';
import { VOLI, MESI, FASI, alba, ora } from './dati.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
const params = new URLSearchParams(location.search), fermo = reducedMotion || params.has('fermo'), mobile = matchMedia('(max-width:860px)').matches;
const liscia = (t) => t * t * (3 - 2 * t), NF = 64, NG = 16;
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };

/* percorsi: valori per punti, raccordati senza strappi */
function via(punti) {
  const x = punti.map((p) => p[0]), n = x.length, k = punti[0].length - 1;
  const m = Array.from({ length: k }, (_, j) => { const y = punti.map((p) => p[j + 1]), d = y.slice(1).map((v, i) => (v - y[i]) / (x[i + 1] - x[i])); return y.map((_, i) => (i === 0 || i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]))); });
  return (t) => { let i = 0; while (i < n - 2 && t > x[i + 1]) i++; const h = x[i + 1] - x[i], s = clamp((t - x[i]) / h), a = s * s; return m.map((mj, j) => { const y0 = punti[i][j + 1], y1 = punti[i + 1][j + 1]; return y0 * (1 + 2 * s) * (1 - s) ** 2 + h * mj[i] * s * (1 - s) ** 2 + y1 * a * (3 - 2 * s) + h * mj[i + 1] * a * (s - 1); }); };
}
// quota della cinepresa: 0 prato, 1 dentro la nebbia, da 1,5 in su il sole
const QUOTA = via([[0, 0], [0.065, 0], [0.14, 0.24], [0.2, 0.55], [0.25, 0.98], [0.355, 1.14], [0.4, 1.7], [0.47, 2.25], [0.555, 2.4], [0.64, 1.95], [0.705, 1.5], [0.745, 1.02], [0.775, 0.8], [0.81, 0.36], [0.85, 0], [1, 0]]);
const ROTTA = via(mobile
  ? [[0, 0.5, 0.87, 1], [0.065, 0.5, 0.87, 1], [0.13, 0.5, 0.9, 0.94], [0.22, 0.52, 0.95, 0.92], [0.35, 0.52, 0.95, 0.9], [0.44, 0.54, 0.95, 0.86], [0.55, 0.44, 0.93, 0.84], [0.63, 0.42, 0.95, 0.86], [0.72, 0.5, 0.96, 0.9], [0.85, 0.5, 0.87, 0.9], [1, 0.5, 0.87, 0.9]]
  : [[0, 0.268, 0.905, 1], [0.065, 0.268, 0.905, 1], [0.13, 0.27, 0.86, 0.96], [0.22, 0.28, 0.9, 0.93], [0.345, 0.3, 0.93, 0.9], [0.43, 0.68, 0.91, 0.82], [0.47, 0.7, 0.9, 0.8], [0.55, 0.62, 0.86, 0.72], [0.63, 0.3, 0.87, 0.74], [0.71, 0.29, 0.92, 0.84], [0.79, 0.52, 0.88, 0.94], [0.85, 0.68, 0.905, 1], [1, 0.68, 0.905, 1]]);
const metriDa = (c) => 1200 * (c / 2.4) ** 1.15;

/* ── testi e strutture ── */
$('.n1').innerHTML = [...'Alta'].map((l) => `<i class="l" style="font-style:normal">${l}</i>`).join(''); $('.n2').innerHTML = [...'quieta'].map((l) => `<i class="l" style="font-style:normal">${l}</i>`).join('');
$$('.tappa h2').forEach((h) => { h.innerHTML = h.textContent.split(' ').map((w) => `<span class="w"><i>${w}</i></span>`).join(' '); });
voli(); mattina(); prenota(); gradini();
if (fermo) { root.classList.add('fermo'); root.classList.remove('is-boot'); }
volo();

/* ── il volo ── */
function pellicola() {
  const dir = `media/${mobile ? 'p' : 'g'}/`, blob = new Array(NF), bmp = new Map(), corso = new Set(), R = mobile ? 6 : 8; let qui = 0, avviata = null;
  const F = { nuovo: false };
  const decodifica = (k) => { if (!blob[k] || bmp.has(k) || corso.has(k)) return; corso.add(k); createImageBitmap(blob[k]).then((b) => { corso.delete(k); if (Math.abs(k - qui) > R + 3) { b.close(); return; } bmp.set(k, b); F.nuovo = true; }, () => corso.delete(k)); };
  F.carica = () => avviata || (avviata = (async () => {
    const ord = []; for (const [a, p] of [[0, 8], [4, 8], [2, 4], [1, 2]]) for (let k = a; k < NF; k += p) ord.push(k); let j = 0;
    const uno = async () => { while (j < ord.length) { const k = ord[j++]; try { const r = await fetch(`${dir}${String(k).padStart(2, '0')}.webp`); if (r.ok) { blob[k] = await r.blob(); if (Math.abs(k - qui) <= R) decodifica(k); } } catch { /* il vicino lo sostituisce */ } } };
    await Promise.all(Array.from({ length: 5 }, uno));
  })());
  F.prendi = (f) => { qui = Math.round(f); for (let e = 0; e <= R; e++) { decodifica(qui + e); if (e) decodifica(qui - e); } for (const [k, b] of bmp) if (Math.abs(k - qui) > R + 3) { b.close(); bmp.delete(k); } const a = Math.floor(f), t = f - a; let A = bmp.get(a); if (!A) { let d = 99; for (const [k, b] of bmp) if (Math.abs(k - f) < d) { d = Math.abs(k - f); A = b; } return [A, null, 0]; } return [A, bmp.get(a + 1), t]; };
  return F;
}

async function volo() {
  const lenis = smoothScroll(), P = createPointer(), S = $('#volo'), cv = $('#ripresa'), cx = cv.getContext('2d', { alpha: false }), F = pellicola();
  const E = Object.fromEntries(['colline', 'colline2', 'campo', 'campo2', 'davanti', 'davanti2', 'mattino', 'velo', 'velo2', 'arancio', 'pallone', 'corpo', 'ombra', 'giorno', 'controluce', 'acceso', 'fiamma', 'altri', 'altimetro', 'nastro', 'metri', 'fuoco', 'fuocoT', 'giro', 'testa', 'apre', 'nome', 'stato', 'gonfia'].map((i) => [i, $('#' + i)]));
  const st = { p: 0, pv: 0, b: 0, vb: 0, f: 0, giu: false, gonfio: 0, su: 0, c0: 0, salito: false }; let W, H, hb, wb, dpr, fw, cw, ground;
  $('#corpo').insertAdjacentHTML('afterbegin', '<i class="alone" id="alone"></i>'); const alone = $('#alone');
  const ombraT = el('div', 'ombraT'); E.velo.before(ombraT);

  /* nebbia: banchi a quote diverse; quelli davanti corrono di più */
  const banco = (box, src, q, x, k, v, op, dr) => { const i = new Image(); i.src = `media/nebbia${src}.webp`; i.alt = ''; $(box).append(i); return { i, q, x, k, v, op, dr, r: src === 1 ? 0.5 : 0.4222 }; };
  const banchi = [banco('#dietro', 2, 0.02, -0.1, 1.3, 0.5, 0.75, 1), banco('#dietro', 1, 0.34, -0.3, 1.7, 0.9, 0.9, 1.4), banco('#dietro', 2, 0.6, 0, 1.6, 1, 1, 1.2), banco('#avanti', 1, 0.42, 0.1, 1.9, 1.7, 0.85, 2), banco('#avanti', 2, 0.72, -0.4, 2.3, 2, 0.95, 2.4), banco('#avanti', 1, 1.42, -0.2, 2, 1.7, 0.9, 2), banco('#avanti', 2, 1.62, 0.05, 1.8, 1.5, 0.7, 2.2)];
  E.campo.before(banchi[0].i);
  const altri = $$('img', E.altri).map((i, k) => ({ i, k }));

  /* altimetro */
  const km = 1.15; for (let m = 0; m <= 1500; m += 20) { const i = el('i', m % 100 ? '' : 'g'); i.style.top = `${-m * km}px`; E.nastro.append(i); if (m % 100 === 0) { const s = el('span', '', m >= 1000 ? `1.${String(m % 1000).padStart(3, '0')}` : m); s.style.top = `${-m * km}px`; E.nastro.append(s); } }

  function misura() {
    W = $('#cielo').clientWidth; H = fermo ? innerHeight : $('#cielo').clientHeight; dpr = Math.min(devicePixelRatio || 1, mobile ? 1.6 : 1.5);
    hb = mobile ? Math.min(H * (H < 700 ? 0.545 : 0.585), W * 1.28) : Math.min(H * 0.86, W * 0.56); wb = hb * 1000 / 1400; Object.assign(E.pallone.style, { width: `${wb}px`, height: `${hb}px`, transformOrigin: '50% 99%' });
    fw = Math.max(W * 1.16, H * 1.25); cw = Math.max(W * 1.12, H * 1.5); ground = ROTTA(0)[1] * H;
    for (const i of [E.campo, E.campo2, E.davanti, E.davanti2]) { i.style.width = `${fw}px`; i.style.height = 'auto'; } for (const i of [E.colline, E.colline2]) { i.style.width = `${cw}px`; i.style.height = 'auto'; }
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); st.firma = ''; }
    for (const b of banchi) { b.w = b.k * Math.max(W, H * 0.9); b.h = b.w * b.r; b.i.style.width = `${b.w}px`; }
    altri.forEach((a) => { a.w = [0.05, 0.075, 0.034][a.k] * Math.max(W, 800) * (mobile ? 0.9 : 1); a.i.style.width = `${a.w}px`; });
    /* il nome sta accanto al pallone, dove prima era stesa la tela; sul telefono sta sopra */
    const n1 = $('.n1'), n2 = $('.n2'), nome = E.nome.style;
    if (mobile) { const bo = clamp(W * 0.036, 20, 60), fs = (W - 2 * bo) / 4.55; nome.fontSize = `${fs}px`; n1.style.cssText = `left:${bo - fs * 0.02}px;top:${H < 700 ? 58 : 70}px`; n2.style.cssText = `left:${bo - fs * 0.02 + n1.offsetWidth - fs * 0.1}px;top:${H < 700 ? 58 : 70}px`; $('.apre p').style.cssText = `position:absolute;left:0;top:${(H < 700 ? 64 : 78) + fs * 1.02}px;right:52px`; Object.assign(E.apre.style, { top: 0, bottom: '30px' }); const a = $('.apre .manica'); a.style.cssText = 'position:absolute;bottom:8px;left:0'; }
    else { const x = W * 0.268 + wb * 0.5 + W * 0.035, fs = Math.min((Math.min(W * 0.925, W - 134) - x) / 4.5, H * 0.27), y = H * 0.27; nome.fontSize = `${fs}px`; n1.style.cssText = `left:${x - fs * 0.02}px;top:${y}px`; n2.style.cssText = `left:${x - fs * 0.02 + n1.offsetWidth - fs * 0.1}px;top:${y}px`; Object.assign(E.apre.style, { left: `${x}px`, width: `${Math.min(W * 0.32, 480)}px`, top: `${y + fs * 1.42}px` }); }
    const k = hb / 25.6; Object.assign(E.gonfia.style, { width: `${hb * 1.6}px`, height: `${hb}px`, left: `${wb / 2 + 8 * k - hb * 0.8}px` }); E.gonfia.width = Math.min(1120, Math.round(hb * 1.6 * dpr)); E.gonfia.height = Math.round(E.gonfia.width / 1.6);
  }
  misura(); let wPrima = innerWidth, hPrima = innerHeight; addEventListener('resize', () => { if (innerWidth === wPrima && Math.abs(innerHeight - hPrima) < 130 && mobile) return; wPrima = innerWidth; hPrima = innerHeight; misura(); ScrollTrigger.refresh(); quadro(performance.now() / 1000, 0.016); });

  /* bruciatore: si tiene premuto (mouse, dito, spazio o invio) */
  const premi = (v) => { if (st.giu === v) return; st.giu = v; E.fuoco.classList.toggle('giu', v); E.stato.textContent = v ? 'Bruciatore acceso: si sale' : 'Bruciatore spento: si scende piano'; };
  E.fuoco.addEventListener('pointerdown', (e) => { if (e.button) return; try { E.fuoco.setPointerCapture(e.pointerId); } catch { /* puntatore già chiuso */ } premi(true); });
  for (const e of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) E.fuoco.addEventListener(e, () => premi(false));
  E.fuoco.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); premi(true); } }); E.fuoco.addEventListener('keyup', () => premi(false)); E.fuoco.addEventListener('contextmenu', (e) => e.preventDefault());
  E.pallone.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && !e.button) premi(true); }); addEventListener('pointerup', () => premi(false)); addEventListener('blur', () => premi(false));

  const opa = (e, v) => { const o = v < 0.003 ? '0' : v.toFixed(3); if (e._o !== o) { e._o = o; e.style.opacity = o; e.style.visibility = o === '0' ? 'hidden' : 'visible'; } };
  const tf = (e, x, y, s = 1, extra = '') => { e.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${s.toFixed(4)})${extra}`; };
  const tappe = $$('.tappa').map((t) => ({ t, a: +t.dataset.a, b: +t.dataset.b, w: $$('.w i', t), p: $('p', t), d: t.classList.contains('d') }));

  function ripresa(t) { // p .3–.75: la ripresa scorre sempre in avanti
    const f = clamp((t - 0.3) / 0.45) * (NF - 1), [A, B, m] = F.prendi(f), firma = `${f.toFixed(2)}`; if (!A || (firma === st.firma && !F.nuovo)) return; st.firma = firma; F.nuovo = false;
    const k = Math.max(cv.width / A.width, cv.height / A.height), w = A.width * k, h = A.height * k, x = (cv.width - w) / 2, y = (cv.height - h) / 2; cx.globalAlpha = 1; cx.drawImage(A, x, y, w, h); if (B && m > 0.02) { cx.globalAlpha = m; cx.drawImage(B, x, y, w, h); }
  }

  function quadro(t, dt) {
    st.pv += (st.p - st.pv) * Math.min(1, dt * 9); if (Math.abs(st.p - st.pv) < 0.00004) st.pv = st.p;
    const p = st.pv, [cp] = QUOTA(p), sale = clamp((cp - st.c0) / Math.max(dt, 0.001) * 2.2) * (p < 0.5 ? 1 : 0); st.c0 = cp;
    /* fisica semplice: la fiamma spinge in su, senza fiamma si ricade piano */
    st.vb += ((st.giu ? 0.62 : -0.24) - st.vb) * Math.min(1, dt * 2.4); st.b = clamp(st.b + st.vb * dt); if (st.b <= 0 || st.b >= 1) st.vb = st.b >= 1 && st.giu ? 0 : Math.min(0, st.vb) * (st.b > 0 ? 1 : 0) + Math.max(0, st.vb) * (st.b < 1 ? 1 : 0);
    const vuole = st.giu ? 1 : sale * 0.85; st.f += (vuole - st.f) * Math.min(1, dt * (vuole > st.f ? 14 : 4.5)); if (st.f < 0.002) st.f = 0;
    const b = liscia(st.b), terra = 1 - span(cp, 0, 0.5), c = cp + b * (cp < 0.5 || cp > 1.4 ? 0.2 : 0.05), giorno = p > 0.6, cc = c;
    /* fondali */
    const alto = c > 1.03; opa(cv, alto ? 1 : 0); if (alto) { ripresa(p); cv.style.transform = `translate3d(${(-P.sx * 8).toFixed(1)}px,${((c - 2.1) * H * 0.07 * (mobile ? 0.4 : 1) + b * H * 0.015 + (mobile ? H * 0.17 : 0)).toFixed(1)}px,0) scale(${mobile ? 1.41 : 1.12})`; }
    if (p > 0.02 || st.salito) F.carica();
    opa(E.mattino, giorno ? 1 : 0);
    const h = giorno ? E.colline2 : E.colline; opa(E.colline, giorno || alto ? 0 : 1); opa(E.colline2, giorno && !alto ? 1 : 0); if (!alto) tf(h, (W - cw) / 2 - P.sx * 7 + (mobile ? (giorno ? -W * 0.1 : W * 0.12) : 0), H * (mobile ? 0.63 : 0.655) - cw * 0.59 * 0.5 + c * H * 0.42 - P.sy * 4);
    const yf = ground - H * 0.105 - fw * 0.347 * 0.26 + c * H * 1.35, yd = ground - fw * 0.347 * 0.262 + H * 0.004 + c * H * 1.9, giuC = c > 0.75;
    opa(E.campo, giorno || giuC ? 0 : 1); opa(E.campo2, giorno && !giuC ? 1 : 0); opa(E.davanti, giorno || giuC ? 0 : 1); opa(E.davanti2, giorno && !giuC ? 1 : 0);
    if (!giuC) { tf(giorno ? E.campo2 : E.campo, (W - fw) / 2 - P.sx * 12, yf - P.sy * 5); const v = giorno ? E.davanti2 : E.davanti; v.style.transform = `translate3d(${((W + fw) / 2 - P.sx * 20).toFixed(1)}px,${(yd - P.sy * 7 + liscia(span(p, 0.925, 0.965)) * H * 0.4).toFixed(1)}px,0) scale(-1,1)`; }
    /* nebbia */
    const ve = span(c, 0.42, 0.94) * (1 - span(c, 1.13, 1.62)); opa(E.velo, liscia(ve)); opa(E.velo2, liscia(ve) * 0.6);
    for (const n of banchi) { const y = H * 0.5 + (cc - n.q) * H * n.v - n.h / 2 + (n.q < 0.1 ? H * 0.16 : 0), vis = y > -n.h && y < H; let o = vis ? n.op * (n.q > 1.2 ? 1 - span(c, 1.7, 2.1) : 1) : 0; if (n.q > 0.1 && n.q < 1.2) o *= span(c, 0.16, 0.34); opa(n.i, o); if (vis) tf(n.i, -(n.w - W) * (0.5 + 0.44 * Math.sin(t * 0.03 * n.dr + n.q * 9 + p * 2.4)) - P.sx * 4 * n.dr, y); }
    /* altri palloni, lontani */
    const PA = mobile ? [[0.13, 0.40], [0.86, 0.33], [0.93, 0.50]] : [[0.055, 0.3], [0.8, 0.64], [0.5, 0.14]], PG = mobile ? [[0.14, 0.42], [0.87, 0.36], [0.9, 0.52]] : [[0.45, 0.2], [0.885, 0.5], [0.5, 0.56]], PB = mobile ? [[0.2, 0.52], [0.86, 0.45], [0.7, 0.38]] : [[0.43, 0.24], [0.5, 0.8], [0.88, 0.27]];
    altri.forEach(({ i, k, w }) => { const [x, y] = alto ? PB[k] : giorno ? PG[k] : PA[k], o = alto ? span(c, 1.35, 1.8) : (1 - span(c, 0.2, 0.5)) * [0.82, 0.8, 0.62][k] * (giorno ? 1 : st.su); opa(i, o * (1 - st.zoom0)); tf(i, x * W - w / 2 + (p - (alto ? 0.5 : giorno ? 0.9 : 0)) * W * [0.3, -0.25, 0.18][k] - P.sx * 5 + Math.sin(t * 0.13 + k * 2) * 6, y * H + (alto ? (c - 2.2) * H * 0.4 : c * H * 0.3) + Math.sin(t * 0.35 + k * 1.9) * 5 + (1 - st.su) * 60, alto ? 1.5 : 1); });
    /* pallone */
    const [rx, ry, rs] = ROTTA(p), vola = clamp(1 - terra + b * 3), z = liscia(span(p, 0.925, 0.965)), onda = Math.sin(t * 0.8) * 5 * vola;
    const bx = rx * W + Math.sin(t * 0.31) * 9 * vola + P.sx * 10 * vola, by = ry * H - b * H * (mobile ? 0.05 : 0.07) + onda, s0 = rs * (1 + b * 0.0);
    const sz = 1 + z * z * Math.max(W / (wb * 0.12), H / (hb * 0.09)) * 0.55; let ox = bx - wb / 2, oy = by - hb * 0.99;
    // nel finale si entra nella stoffa arancione: il punto dello spicchio resta fermo e va al centro
    const fxp = (0.42 - 0.5) * wb * s0, fyp = (0.27 - 0.99) * hb * s0, px = bx + fxp, py = by + fyp, qx = lerp(px, W / 2, z), qy = lerp(py, H / 2, z);
    E.pallone.style.transform = `translate3d(${(qx - fxp * sz - wb / 2).toFixed(1)}px,${(qy - fyp * sz - hb * 0.99).toFixed(1)}px,0) scale(${(s0 * sz).toFixed(4)}) rotate(${((Math.sin(t * 0.47) * 0.5 + P.sx * 0.8) * vola + Math.sin(t * 0.7) * 0.3 * (1 - vola)).toFixed(3)}deg)`;
    st.zoom0 = z; opa(E.arancio, span(p, 0.951, 0.963));
    opa(E.ombra, clamp(1 - (c * 6 + b * 2.4)) * (p > 0.81 || p < 0.2 ? 1 : 0) * (st.gonfio >= 1 ? 1 : 0.6)); E.ombra.style.transform = `translate3d(0,${(b * H * 0.13 / s0).toFixed(1)}px,0)`;
    opa(E.controluce, alto ? span(c, 1.25, 1.75) * (1 - span(p, 0.68, 0.74)) : 0);
    const tr = (st.gonfio < 1 ? 0 : st.f) * (0.86 + Math.sin(t * 31) * 0.05 + Math.sin(t * 47 + 1) * 0.05 + Math.sin(t * 13) * 0.04); opa(E.acceso, tr * 0.9); opa(alone, tr * 0.8); opa(E.fiamma, st.gonfio < 1 ? 0 : clamp(st.f * 1.7)); E.fiamma.style.transform = `scale(${(0.82 + Math.sin(t * 29) * 0.07) * (Math.sin(t * 17) > 0 ? 1 : -1)},${(st.f * (0.92 + Math.sin(t * 37) * 0.1 + Math.sin(t * 21) * 0.06)).toFixed(3)})`;
    /* parole */
    const ap = span(p, 0.012, 0.07); opa(E.apre, (1 - ap) * st.su); if (ap < 1) { E.apre.style.transform = `translate3d(0,${(-ap * 60).toFixed(1)}px,0)`; E.nome.style.transform = `translate3d(0,${(ap * H * 0.16 + cp * H * 0.5).toFixed(1)}px,0)`; } opa(E.nome, 1 - span(p, 0.03, 0.075)); E.apre.style.pointerEvents = ap > 0.6 ? 'none' : 'auto';
    let ot = 0; for (const T of fermo ? [] : tappe) { const u = span(p, T.a, T.a + 0.04), e = span(p, T.b - 0.028, T.b), v = u > 0 && e < 1; T.t.style.visibility = v ? 'visible' : 'hidden'; T.t.style.opacity = v ? 1 : 0; if (!v) continue; const n = T.w.length; T.w.forEach((w, i) => { const a = liscia(span(u, (i / n) * 0.55, (i / n) * 0.55 + 0.45)), g = liscia(span(e, (i / n) * 0.4, (i / n) * 0.4 + 0.6)); w.style.transform = `translateY(${(118 * (1 - a) - 118 * g).toFixed(1)}%)`; }); const k = span(u, 0.5, 1) * (1 - span(e, 0, 0.6)); T.p.style.opacity = k.toFixed(3); T.p.style.transform = `translateY(${((1 - span(u, 0.5, 1)) * 18).toFixed(1)}px)`; if (!mobile && T.t.classList.contains('chiaro')) { ot = Math.max(ot, Math.min(u * 1.6, 1) * (1 - e)); if (ot) ombraT.classList.toggle('d', T.d); } }
    opa(ombraT, ot);
    /* strumenti */
    const m = Math.round(metriDa(cp) + b * 150); if (st.m !== m) { st.m = m; E.metri.textContent = m >= 1000 ? `${Math.floor(m / 1000)}.${String(m % 1000).padStart(3, '0')}` : m; E.nastro.style.transform = `translate3d(0,${(m * km).toFixed(1)}px,0)`; }
    const fuori = span(p, 0.918, 0.936); opa(E.altimetro, st.su * (1 - fuori)); opa(E.fuoco, st.su * (1 - fuori)); E.giro.style.strokeDasharray = `${b.toFixed(3)} 1`;
    const chiaro = c > 1.42; if (st.chiaro !== chiaro) { st.chiaro = chiaro; $('#cielo').style.setProperty('--c', chiaro ? '#fff4e2' : '#12283c'); } if (vista) tono('#12283c');
  }

  /* colore della testata secondo la sezione che ha sotto */
  let toni = '', vista = true; const tono = (c) => { if (toni !== c) { toni = c; E.testa.style.setProperty('--c', c); } };
  const SEZ = [['#voli', '#12283c', '#f86035'], ['#mattina', '#fff4e2', '#12283c'], ['#sapere', '#12283c', '#e8eef3'], ['#prenota', '#12283c', '#ffc22e'], ['.piede', '#12283c', '#a8cce6']].map(([s, c, f]) => [$(s), c, f]); let yy = 0;
  const testata = () => { const y = scrollY; if (!vista) { let qui = null; for (const [e, c, f] of SEZ) { const r = e.getBoundingClientRect(); if (r.top <= 40 && r.bottom > 40) { tono(c); if (r.top < -60) qui = f; } } E.testa.style.backgroundColor = qui || 'transparent'; if (Math.abs(y - yy) > 6) E.testa.classList.toggle('via', y > yy); } else { E.testa.classList.remove('via'); E.testa.style.backgroundColor = 'transparent'; } yy = y; };
  addEventListener('scroll', testata, { passive: true }); E.testa.addEventListener('focusin', () => E.testa.classList.remove('via'));

  if (fermo) { st.su = 1; st.gonfio = 1; E.gonfia.remove(); st.zoom0 = 0; quadro(0, 1); document.fonts.ready.then(() => { misura(); quadro(0, 1); }); vista = false; testata(); return; }
  ScrollTrigger.create({ trigger: S, start: 'top top', end: 'bottom bottom', onUpdate: (s) => { st.p = s.progress; }, onRefresh: (s) => { st.p = s.progress; } });
  new IntersectionObserver(([e]) => { vista = e.isIntersecting; testata(); }).observe(S);
  $('#su').addEventListener('click', () => { if (lenis) lenis.scrollTo(0, { duration: 1.6 }); else scrollTo(0, 0); });

  /* apertura: la tela si riempie, si alza, poi compare il resto */
  const pronte = (i) => (i.complete ? Promise.resolve() : new Promise((r) => { i.onload = i.onerror = r; }));
  const pose = Array.from({ length: NG }, (_, k) => { const i = new Image(); i.src = `media/gonfia/${String(k).padStart(2, '0')}.webp`; return i; }), salta = params.has('subito') || scrollY > innerHeight * 0.4;
  const max = (q, ms) => Promise.race([q, new Promise((r) => setTimeout(r, ms))]);
  await max(Promise.all([document.fonts.ready, pronte(E.campo), pronte(E.colline), pronte(E.davanti), pronte(E.giorno)]), 6000); misura(); st.pv = st.p; st.zoom0 = 0;
  const gx = E.gonfia.getContext('2d'), G = { t: 0 }, posa = (f) => { const a = Math.floor(f), b = Math.min(NG - 1, a + 1), m = liscia(span(f - a, 0.2, 0.8)), w = E.gonfia.width, h = E.gonfia.height; if (!pose[a].naturalWidth) return; gx.globalAlpha = 1; gx.clearRect(0, 0, w, h); gx.drawImage(pose[a], 0, 0, w, h); if (m > 0.02 && pose[b].naturalWidth) { gx.globalAlpha = m; gx.drawImage(pose[b], 0, 0, w, h); } };
  gsap.set('.nome .l', { yPercent: 118 }); let t0 = performance.now(); quadro(0, 0.016); root.classList.remove('is-boot'); root.classList.add('is-ready');
  gsap.ticker.add(() => { const n = performance.now(), dt = Math.min(0.05, (n - t0) / 1000); t0 = n; if (vista && !document.hidden) quadro(n / 1000, dt); });
  const finito = () => { st.gonfio = 1; st.salito = true; E.gonfia.remove(); gsap.set(E.giorno, { opacity: 1 }); };
  const tl = gsap.timeline();
  if (salta) finito(); else {
    gsap.set(E.giorno, { opacity: 0 }); await max(Promise.all(pose.map(pronte)), 5000); posa(0);
    tl.to(G, { t: NG - 1, duration: 2.7, ease: 'power1.inOut', onUpdate: () => posa(G.t) }, 0.15).to(st, { gonfio: 1, duration: 0.01 }, 2.84).to(E.giorno, { opacity: 1, duration: 0.16, ease: 'none' }, 2.84).to(E.gonfia, { opacity: 0, duration: 0.3, ease: 'none', onComplete: finito }, 2.98)
      .to(st, { f: 1, duration: 0.5, repeat: 1, yoyo: true, ease: 'power2.out' }, 2.95);
  }
  const q = salta ? 0 : 2.05; tl.to('.nome .l', { yPercent: 0, duration: 1.25, ease: 'expo.out', stagger: 0.05 }, q).to(st, { su: 1, duration: 1, ease: 'power2.out' }, q + 0.45);
  if (params.has('subito')) tl.progress(1);
  if (location.hostname === '127.0.0.1') window.__A = { st, F, quadro };
}

/* ── i voli: la cesta vista dall'alto si riempie ── */
function voli() {
  const box = $('#scelta'), ps = $('#pianta'), NS = 'http://www.w3.org/2000/svg', sv = (t, a) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
  const D = { gruppo: { w: 400, h: 226, posti: [[-150, -66], [-150, 0], [-150, 66], [-88, 0], [88, 0], [150, -66], [150, 0], [150, 66]], muri: 1 }, privato: { w: 300, h: 210, posti: [[-102, -52], [-102, 52], [102, -52], [102, 52]], muri: 0 }, coppia: { w: 236, h: 178, posti: [[-62, -36], [-62, 36]], muri: 0 } }, X = 210, Y = 125;
  const bordo = sv('rect', { rx: 34, fill: '#8a4f22', stroke: '#2b1a12', 'stroke-width': 13 }), trama = sv('rect', { rx: 28, fill: 'url(#vim)' }), muri = [sv('path', { stroke: '#2b1a12', 'stroke-width': 8 }), sv('path', { stroke: '#2b1a12', 'stroke-width': 8 })];
  ps.innerHTML = '<defs><pattern id="vim" width="18" height="12" patternUnits="userSpaceOnUse"><rect width="18" height="12" fill="#c98d4c"/><path d="M0 3h9M9 9h9" stroke="#8a4f22" stroke-width="4.500"/><path d="M9 3h9M0 9h9" stroke="#e0ae6c" stroke-width="3.500"/></pattern></defs>'; ps.append(bordo, trama, ...muri);
  const gente = sv('g', {}), COL = ['#fff4e2', '#ffc22e', '#1c6f7c', '#d8341c', '#fff4e2', '#ffc22e', '#1c6f7c', '#d8341c'], CAP = ['#3a2417', '#241812', '#b98a4a', '#6b4a33']; ps.append(gente);
  const uno = (c, k) => { const g = sv('g', {}); g.append(sv('ellipse', { rx: 15, ry: 27, fill: c }), sv('circle', { r: 13, fill: k })); gente.append(g); return g; };
  const P = COL.map((c, i) => uno(c, CAP[i % 4])), pilota = uno('#12283c', '#f86035'), bru = sv('g', {}); for (const x of [-13, 13]) for (const r of [11, 6]) bru.append(sv('circle', { cx: x, r, fill: 'none', stroke: '#cfd6db', 'stroke-width': 3 })); ps.append(bru);
  const s = { w: 400, h: 226 }; let ora = -1; const disegna = () => { const { w, h } = s; for (const [e, m] of [[bordo, 0], [trama, 6]]) { e.setAttribute('x', X - w / 2 + m); e.setAttribute('y', Y - h / 2 + m); e.setAttribute('width', w - 2 * m); e.setAttribute('height', h - 2 * m); } muri.forEach((p, i) => p.setAttribute('d', `M${X + (i ? 56 : -56)} ${Y - h / 2 + 8}V${Y + h / 2 - 8}`)); };
  const bt = VOLI.map((v, i) => { const b = el('button', '', `<span>${v.nome}</span><span>${v.breve}</span>`); b.type = 'button'; b.setAttribute('role', 'radio'); b.addEventListener('click', () => scegli(i)); b.addEventListener('keydown', (e) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); const n = (i + d + 3) % 3; scegli(n); bt[n].focus(); } }); box.append(b); return b; });
  function scegli(i, subito) {
    if (i === ora) return; ora = i; const v = VOLI[i], d = D[v.id], T = subito || fermo ? 0 : 0.8; bt.forEach((b, k) => { b.setAttribute('aria-checked', k === i); b.tabIndex = k === i ? 0 : -1; });
    $('#voloP').textContent = v.testo; $('#voloD').innerHTML = v.dati.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(''); $('#voloB').textContent = v.bottone; ps.setAttribute('aria-label', `La cesta vista dall’alto: ${v.id === 'gruppo' ? 'otto' : v.id === 'privato' ? 'quattro' : 'due'} passeggeri e il pilota`);
    gsap.to(s, { w: d.w, h: d.h, duration: T, ease: 'expo.out', onUpdate: disegna, onComplete: disegna }); gsap.to(muri, { opacity: d.muri, duration: T / 2 });
    P.forEach((g, k) => { const q = d.posti[k], c = { x: X, y: Y }; gsap.to(g, { x: q ? X + q[0] : X + (k % 2 ? 300 : -300), y: q ? Y + q[1] : Y - 40, rotation: q ? (q[0] < 0 ? 0 : 180) : 60, scale: q ? 1 : 0.4, opacity: q ? 1 : 0, duration: T, delay: T ? k * 0.03 : 0, ease: 'back.out(1.3)', transformOrigin: '50% 50%', overwrite: true }); });
    const pp = { gruppo: [0, 62], privato: [0, 60], coppia: [72, 0] }[v.id]; gsap.to(pilota, { x: X + pp[0], y: Y + pp[1], rotation: v.id === 'coppia' ? 180 : -90, duration: T, ease: 'expo.out', transformOrigin: '50% 50%' }); gsap.to(bru, { x: X, y: Y - (v.id === 'coppia' ? 0 : 22), duration: T });
    if (!subito) { const f = $('#fVolo'); if (f) { f.value = v.id; f.dispatchEvent(new Event('change')); } }
  }
  scegli(2, true); disegna(); window.addEventListener('altaquieta:volo', (e) => scegli(VOLI.findIndex((v) => v.id === e.detail)));
  if (!fermo) { gsap.fromTo('.voli__f img', { yPercent: 5 }, { yPercent: -5, ease: 'none', scrollTrigger: { trigger: '.voli__f', start: 'top bottom', end: 'bottom top', scrub: true } }); gsap.from('#voliT, .scelta button', { y: 60, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.09, scrollTrigger: { trigger: '.voli__c', start: 'top 62%' } }); }
}

/* ── la mattina: scegli il mese, cambiano alba e orari ── */
function mattina() {
  const C = $('#curva'), inp = $('#mese'), segna = $('#segna'), lab = el('b', 'oraS'); $('.anno').append(lab); $('#mesi').innerHTML = MESI.map((m) => `<li>${mobile ? m[0].toUpperCase() : m.slice(0, 3)}</li>`).join('');
  const T = MESI.map((_, i) => alba(i)), lo = Math.min(...T), hi = Math.max(...T), X = (i) => (i + 0.5) * 60, Y = (t) => 26 + (t - lo) / (hi - lo) * 178, s = { i: 5, t: T[5] };
  const pt = T.map((t, i) => [X(i), Y(t)]); let d = `M0 ${Y((T[0] + T[11]) / 2)}`; const ext = [[0, Y((T[0] + T[11]) / 2)], ...pt, [720, Y((T[0] + T[11]) / 2)]]; for (let i = 0; i < ext.length - 1; i++) { const [x0, y0] = ext[i], [x1, y1] = ext[i + 1], m = (x0 + x1) / 2; d += `C${m} ${y0} ${m} ${y1} ${x1} ${y1}`; }
  C.innerHTML = `<path d="${d}V230H0Z" fill="#f86035"/><path d="${d}" fill="none" stroke="#ffc22e" stroke-width="3" vector-effect="non-scaling-stroke"/>`;
  const riga = C.lastChild, L = riga.getTotalLength(); const yIn = (x) => { let a = 0, b = L; for (let k = 0; k < 18; k++) { const m = (a + b) / 2; if (riga.getPointAtLength(m).x < x) a = m; else b = m; } return riga.getPointAtLength(a).y; };
  const muovi = () => { const w = C.clientWidth, h = C.clientHeight, x = X(s.i), px = x / 720 * w, py = yIn(x) / 230 * h, sw = segna.clientWidth, sh = sw * 1.4; segna.style.transform = `translate3d(${(px - sw / 2).toFixed(1)}px,${(py - sh * 0.985).toFixed(1)}px,0)`; const lx = Math.min(px + sw * 0.55, w - 78); lab.style.transform = `translate3d(${lx.toFixed(1)}px,${(py - sh * 0.86).toFixed(1)}px,0)`; lab.textContent = ora(s.t); };
  const scrivi = (i, subito) => {
    const t = T[i]; $('#matP').innerHTML = `A ${MESI[i]} il sole sorge verso le <b>${ora(t)}</b>: ci vediamo al campo alle <b>${ora(t - 50)}</b>. Trascina il pallone sul mese che preferisci.`; $('#ore').innerHTML = FASI.map(([k, a, b]) => `<li class="${k === 5 ? 'sole' : ''}"><b>${ora(t + k)}</b><div><strong>${a}</strong><br><span>${b}</span></div></li>`).join('');
    $$('#mesi li').forEach((l, k) => l.classList.toggle('on', k === i)); inp.setAttribute('aria-valuetext', `${MESI[i]}, alba alle ${ora(t)}`); gsap.to(s, { i, t, duration: subito || fermo ? 0 : 0.7, ease: 'power3.out', overwrite: true, onUpdate: muovi, onComplete: muovi }); if (!subito) { const f = $('#fMese'); if (f) { f.value = i; f.dispatchEvent(new Event('change')); } }
  };
  inp.addEventListener('input', () => scrivi(+inp.value)); scrivi(5, true); muovi(); addEventListener('resize', muovi); addEventListener('load', muovi); new ResizeObserver(muovi).observe(C);
  if (!fermo) { gsap.fromTo('.mattina__f img', { yPercent: 6 }, { yPercent: -7, ease: 'none', scrollTrigger: { trigger: '.mattina__f', start: 'top bottom', end: 'bottom top', scrub: true } }); gsap.from('.righe > div', { y: 70, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: '.righe', start: 'top 78%' } }); }
}

/* ── gradini: i pannelli del pallone fanno da bordo fra un colore e l'altro ── */
function gradini() {
  const n = mobile ? 7 : 14; $$('.gradini').forEach((g, w) => {
    const { c, p, s } = g.dataset, alt = Array.from({ length: n }, (_, j) => 1 + ((w % 2 ? n - 1 - j : j) * (mobile ? 2 : 3) / n | 0) + (j % 3 === 1 ? 1 : 0)).map((k) => (fermo ? Math.min(k, 2) : k)); g.style.setProperty('--l', `${100 / n}vw`);
    alt.forEach((k, j) => { const i = el('i'); i.style.height = `${k * 100 / n}vw`; i.style.background = `linear-gradient(${s} 0 ${100 / n}vw, ${p} ${100 / n}vw ${200 / n}vw, ${c} ${200 / n}vw)`; if (k === 1) i.style.background = p; g.append(i); });
    if (!fermo) gsap.fromTo(g.children, { scaleY: 0 }, { scaleY: 1, ease: 'power2.out', stagger: { each: 0.09, from: w % 2 ? 'end' : 'start' }, scrollTrigger: { trigger: g, start: 'top 88%', end: 'top 22%', scrub: 0.4 } });
  });
}

/* ── prenotazione: una frase da completare; alla fine il pallone parte ── */
function prenota() {
  const V = $('#fVolo'), M = $('#fMese'), Q = $('#fQuanti'), m = $('#modulo'), es = $('#esito'), NUM = ['', 'uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto'];
  V.innerHTML = VOLI.map((v) => `<option value="${v.id}">${v.form}</option>`).join(''); M.innerHTML = MESI.map((x, i) => `<option value="${i}">${x}</option>`).join(''); V.value = 'coppia'; M.value = 5;
  const misura = el('span'); misura.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;left:0;top:0'; $('.frase').append(misura);
  const largo = (s) => { const c = getComputedStyle(s); misura.style.font = c.font; misura.style.letterSpacing = c.letterSpacing; misura.textContent = s.selectedOptions[0]?.textContent || ''; s.style.width = `calc(${misura.offsetWidth + 4}px + 1.05em)`; };
  const quanti = () => { const v = VOLI.find((x) => x.id === V.value), min = v.id === 'gruppo' ? 1 : 2, q = clamp(+Q.value || v.persone, min, v.max); Q.innerHTML = Array.from({ length: v.max - min + 1 }, (_, i) => `<option value="${i + min}">${NUM[i + min]}</option>`).join(''); Q.value = v.id === 'coppia' ? 2 : q; [V, M, Q].forEach(largo); };
  V.addEventListener('change', (e) => { quanti(); if (e.isTrusted) dispatchEvent(new CustomEvent('altaquieta:volo', { detail: V.value })); }); M.addEventListener('change', () => largo(M)); Q.addEventListener('change', () => largo(Q)); quanti(); document.fonts.ready.then(() => [V, M, Q].forEach(largo)); addEventListener('resize', () => [V, M, Q].forEach(largo));
  const pm = $('#prenotaM'), box = el('div', 'prenota__m'); pm.className = ''; pm.removeAttribute('id'); pm.replaceWith(box); const luce = pm.cloneNode(); luce.src = 'media/fuoco.webp'; luce.className = 'luce'; box.append(pm, luce);
  m.addEventListener('submit', (e) => {
    e.preventDefault(); const N = $('#fNome'), R = $('#fPosta'); let ko = null; for (const x of [R, N]) { const v = !x.value.trim(); x.setAttribute('aria-invalid', v); if (v) ko = x; }
    if (ko) { es.textContent = ko === N ? 'Manca il tuo nome.' : 'Manca un’email o un numero di telefono.'; ko.focus(); return; }
    es.textContent = `Fatto, ${N.value.trim()}: volo ${VOLI.find((x) => x.id === V.value).form.replace('con un volo ', '')} a ${MESI[M.value]}. È una prova: nessun dato è partito.`;
    if (!fermo) gsap.timeline().to(luce, { opacity: 0.9, duration: 0.35 }).to(box, { y: -innerHeight * 1.25, x: -innerWidth * 0.06, duration: 5, ease: 'power2.in' }, 0.35).to(luce, { opacity: 0, duration: 0.6 }, 2).set(box, { y: innerHeight * 0.5, x: 0, opacity: 0 }).to(box, { y: 0, opacity: 1, duration: 1.6, ease: 'expo.out' }, '+=.6');
  });
  if (!fermo) { gsap.fromTo([pm, luce], { yPercent: 22 }, { yPercent: -4, ease: 'none', scrollTrigger: { trigger: '#prenota', start: 'top bottom', end: 'bottom bottom', scrub: 0.6 } }); gsap.fromTo('.piede__a', { yPercent: 70 }, { yPercent: -40, ease: 'none', stagger: 0.05, scrollTrigger: { trigger: '.piede', start: 'top bottom', end: 'bottom bottom', scrub: 0.8 } }); gsap.from('.piede__n', { yPercent: 40, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.piede', start: 'top 60%', end: 'top 15%', scrub: 0.6 } }); }
}
