// «Fai la valigia». Una tela sola: la foto della valigia, le ventiquattro cose, il nastro, e poi il video che la chiude.
// q (0..1) arriva dallo scorrimento: si apre, le cose saltano sul nastro, si gioca, si riempie da sola, si riordina come nella foto piena, si chiude.
import { COSE, CAPIENZA } from './oggetti.js';
import { clamp, lerp, tratto, dolce, segui, dito, trascina } from './_shared/engine/film/index.js';

const $ = (s) => document.querySelector(s), RAP = 2200 / 1235, GR = Math.PI / 180, CALCE = '#f7f0e1', G = '#fec107', LATI = [[15, 47.4], [53, 85.3]], ALTO = [10.5, 90];
// Le nove cose che nella foto «piena» non si vedono: finiscono sotto i vestiti, a sinistra.
const SOTTO = { cappello: [33, 46], sandali: [36, 63], pigiama: [31, 33], spazzolino: [28, 52], crema: [37, 50], cuffie: [30, 62], caricatore: [40, 38], ombrello: [30, 72], taccuino: [36, 70] };
const SOPRA = ['camicia', 'sciarpa', 'jeans', 'costume', 'maglione', 'maglietta']; // ordine nella foto «piena»
const T = { apre: [0.03, 0.15], fuori: [0.165, 0.29], riempie: [0.5, 0.665], riordina: [0.69, 0.765], cinghie: [0.76, 0.785], passa: [0.788, 0.803], chiude: [0.803, 0.93], ferma: [0.93, 0.945] };
const LEMBO = [[0, 0.875], [12, 0.872], [18, 0.855], [24, 0.8], [30, 0.69], [36, 0.57], [42, 0.556], [48, 0.54], [54, 0.512], [71, 0.5]]; // bordo destro del coperchio, fotogramma per fotogramma

export function creaValigia({ suono, ridotto, telefono, foto, immagine, Sequenza, M, vaiA, gioco }) {
  const pannello = $('.p-valigia'), tela = $('#banco'), x = tela.getContext('2d'), lista = $('#cose'), U = { titolo: $('.v-titolo'), guida: $('.v-guida'), conti: $('.v-conti'), fine: $('.v-fine'), presa: $('#presa'), spazio: $('#spazio'), peso: $('#peso'), falla: $('#falla'), svuota: $('#svuota'), voce: $('#voce') };
  const video = new Sequenza(M + 'v-chiude', { subito: false }), F = {}; let W = 1, H = 1, vert = false, k = 1, avviata = false, pronta = false, q = 0, eraVisibile = false, sfuma, corsa = 0, velN = 0, mano = null, libere = 0, tempo = 0, finito = false, R, RG, attive = false;
  const API = { chiusa: false };

  const cose = COSE.map((c, i) => {
    const b = document.createElement('button'), li = document.createElement('li'); b.type = 'button'; b.tabIndex = i ? -1 : 0; b.setAttribute('aria-label', c.nome); b.setAttribute('aria-pressed', 'false'); li.append(b); lista.append(li);
    return { ...c, i, b, dove: 'nastro', libero: null, d: { x: -300, y: 0, w: 60, r: 0, vx: 0, vy: 0, vr: 0, a: 0 }, s: 0 };
  });
  const nastro = [...cose];

  /* ---------- media ---------- */
  API.carica = async () => {
    if (avviata) return; avviata = true; video.carica();
    const una = async (n, f) => { F[n] = await immagine(f).catch(() => null); };
    await Promise.all([una('aperta', foto(M + 'aperta')), una('chiusa', foto(M + 'chiusa')), una('cinghie', M + 'cinghie.webp'), ...cose.map(async (c) => { const i = await immagine(`${M}ogg-${c.id}${telefono ? '-p' : ''}.webp`).catch(() => null); if (i) { c.img = i; c.o1 = ombra(i, 0.035); c.o2 = ombra(i, 0.12); } })]);
    pronta = true;
  };
  /** Ombra sfocata di uno scontorno, preparata una volta sola (niente filtri mentre si muove). */
  function ombra(i, sfoca) { const s = 160 / Math.max(i.width, i.height), w = i.width * s, h = i.height * s, m = 34, c = document.createElement('canvas'); c.width = w + m * 2; c.height = h + m * 2; const g = c.getContext('2d'); g.shadowColor = '#2b1500'; g.shadowBlur = 160 * sfoca; g.shadowOffsetX = 2000; g.drawImage(i, m - 2000, m, w, h); return { c, m: m / w, w: c.width / w, h: c.height / w }; }

  /* ---------- misure ---------- */
  API.misura = (w, h, v) => {
    W = w; H = h; vert = v; k = Math.min(devicePixelRatio || 1, telefono ? 2 : 1.5); tela.width = Math.round(W * k); tela.height = Math.round(H * k); const bordo = parseFloat(getComputedStyle(U.guida).left) || 20;
    if (vert) { const su = 112, giu = 0.83 * H - 34, a = giu - su, Wp = Math.min(a / 0.735, (W - 14) / 0.4717); RG = { x: W / 2, y: su + a / 2 - 0.004 * Wp, w: Wp, r: 90 }; }
    else { const Wp = Math.min(0.86 * H * RAP, (W - 2 * Math.max(150, W * 0.115)) / 0.735); RG = { x: W / 2 + 0.004 * Wp, y: 0.447 * H, w: Wp, r: 0 }; pannello.style.setProperty('--fianco', `${Math.max(110, (W - 0.735 * Wp) / 2 - bordo - 18)}px`); }
    if (vert) { const Wp = Math.min(1.95 * W, 0.5 * H / 0.82 * RAP); API.fin = { x: W / 2 + 0.17 * Wp, y: 0.585 * H - 0.02 * Wp / RAP, w: Wp, r: 0 }; } else API.fin = RG;
    const L = 0.12 * H; for (const c of cose) { const w0 = c.l / 100 * RG.w, h0 = w0 * c.r, [a, b] = c.gira ? [h0, w0] : [w0, h0], s = Math.min(1, 1.95 * L / a, 1.2 * L / b); c.wn = w0 * s; c.ingombro = a * s; }
    sfuma = document.createElement('canvas'); sfuma.width = 320; sfuma.height = 180; const g = sfuma.getContext('2d'); [[0, 0, 1, 0, 26], [320, 0, -1, 0, 26], [0, 0, 0, 1, 11], [0, 180, 0, -1, 11]].forEach(([a, b, dx, dy, l]) => { const gr = g.createLinearGradient(a, b, a + dx * l, b + dy * l); gr.addColorStop(0, G); gr.addColorStop(0.15, G); gr.addColorStop(1, 'rgba(254,193,7,0)'); g.fillStyle = gr; g.fillRect(0, 0, 320, 180); });
    eraVisibile = false;
  };
  const rett = (p) => { const f = API.fin, t = vert ? (p < 0.4 ? 1 - dolce(tratto(p, ...T.apre)) : dolce(tratto(p, ...T.chiude))) : 0; return { x: lerp(RG.x, f.x, t), y: lerp(RG.y, f.y, t), w: lerp(RG.w, f.w, t), r: lerp(RG.r, f.r, t) }; };
  /** Punto della foto (in centesimi) → schermo, e ritorno. */
  const suSchermo = (a, b) => { const dx = (a / 100 - 0.5) * R.w, dy = (b / 100 - 0.5) * R.w / RAP, c = Math.cos(R.r * GR), s = Math.sin(R.r * GR); return [R.x + dx * c - dy * s, R.y + dx * s + dy * c]; };
  const suFoto = (a, b) => { const dx = a - R.x, dy = b - R.y, c = Math.cos(-R.r * GR), s = Math.sin(-R.r * GR); return [((dx * c - dy * s) / R.w + 0.5) * 100, ((dx * s + dy * c) / R.w * RAP + 0.5) * 100]; };

  /* ---------- dove deve stare ogni cosa ---------- */
  function diBase(c) {
    if (c.dove === 'mano') { const dentro = sopraValigia(mano.x, mano.y); return { x: mano.x + mano.ox, y: mano.y + mano.oy, w: c.l / 100 * R.w * 1.05, r: dentro ? c.posto[2] + R.r : (c.gira || 0) * 0.4 }; }
    if (c.dove === 'nastro') return { x: c.xn, y: 0.9 * H, w: c.wn, r: c.gira || 0 };
    const [a, b, r] = c.libero || c.posto; let [px, py] = suSchermo(a, b);
    if (mano?.modo === 'mano' && mano.c !== c) { const m = mano.c.d, dx = px - m.x, dy = py - m.y, D = Math.hypot(dx, dy) || 1, lim = (c.d.w + m.w) * 0.42; if (D < lim && sopraValigia(mano.x, mano.y)) { const f = (lim - D) * 0.16; px += dx / D * f; py += dy / D * f; } }
    return { x: px, y: py, w: c.l / 100 * R.w, r: r + R.r };
  }
  const nelPosto = (c) => { const [a, b] = suSchermo(c.posto[0], c.posto[1]); return { x: a, y: b, w: c.l / 100 * R.w, r: c.posto[2] + R.r }; };
  function nellaPiena(c) { const p = c.piena || [...SOTTO[c.id], c.l * 0.86, c.id === 'spazzolino' ? 30 : 0], [a, b] = suSchermo(p[0], p[1]); return { x: a, y: b, w: p[2] / 100 * R.w, r: p[3] + R.r }; }
  const mix = (a, b, t, arco = 0) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) - Math.sin(t * Math.PI) * arco * H, w: lerp(a.w, b.w, t), r: lerp(a.r, b.r, t) });
  const sopraValigia = (a, b) => { const [u, v] = suFoto(a, b); return u > 12 && u < 88 && v > 4 && v < 97; };

  /* ---------- il nastro ---------- */
  function muoviNastro(dt) {
    const aria = 0.036 * H; let s = 0, piu = 0; for (const c of nastro) { const m = s + c.ingombro / 2; c.s = c.s === null ? m : segui(c.s, m, 7, dt); s += c.ingombro + aria; piu = Math.max(piu, c.ingombro); }
    const lungo = Math.max(s, W + piu * 1.4), fermo = ridotto || lista.contains(document.activeElement) && document.activeElement.matches(':focus-visible') || mano?.modo === 'mano';
    if (mano?.modo !== 'scorri' && !tira) velN = segui(velN, fermo ? 0 : 0.045 * H, 2.4, dt); corsa += velN * dt;
    const cerca = API.cerca; if (cerca && cerca.dove === 'nastro') { const xx = ((cerca.s + corsa) % lungo + lungo) % lungo - piu * 0.7; if (xx < cerca.ingombro || xx > W - cerca.ingombro) corsa += clamp(W * 0.4 - xx, -1, 1) * 2600 * dt; else API.cerca = null; }
    for (const c of nastro) { const xx = ((c.s + corsa) % lungo + lungo) % lungo - piu * 0.7; c.salta = c.xn !== undefined && Math.abs(xx - c.xn) > lungo / 2; c.xn = xx; }
    API.lungo = lungo; API.piu = piu;
  }

  /* ---------- mettere, togliere, incastrare ---------- */
  function via(c) { const i = nastro.indexOf(c); if (i >= 0) nastro.splice(i, 1); }
  function metti(c, libero = null) { via(c); c.dove = 'dentro'; c.libero = libero; c.vola = 1; c.b.setAttribute('aria-pressed', 'true'); c.b.classList.add('dentro'); for (const o of cose) if (o !== c && o.dove === 'dentro' && o.libero) incastra(o); if (libero) { c.ordine = ++libere; incastra(c); } conta(c, true); }
  function togli(c, xx) {
    c.dove = 'nastro'; c.libero = null; c.b.setAttribute('aria-pressed', 'false'); c.b.classList.remove('dentro');
    if (!nastro.includes(c)) { const u = xx ?? W * 0.4; let m = nastro.length, D = 1e9; nastro.forEach((o, i) => { const d = Math.abs(o.xn - u); if (d < D) { D = d; m = o.xn > u ? i : i + 1; } }); const pr = nastro[m - 1] ?? nastro[m]; c.s = pr ? pr.s : 0; nastro.splice(m, 0, c); }
    conta(c, false);
  }
  /** Una cosa lasciata fuori posto scivola nel buco più vicino, senza uscire dal suo guscio. */
  function incastra(c) {
    const p = c.libero, L = LATI[p[0] < 50 ? 0 : 1], mw = c.l / 2, mh = c.l * c.r * RAP / 2; const dentro = () => { p[0] = clamp(p[0], L[0] + mw * 0.96, Math.max(L[0] + mw * 0.96, L[1] - mw * 0.96)); p[1] = clamp(p[1], ALTO[0] + mh * 0.96, Math.max(ALTO[0] + mh * 0.96, ALTO[1] - mh * 0.96)); }; dentro();
    for (let n = 0; n < 50; n++) { let sx = 0, sy = 0; for (const o of cose) { if (o === c || o.dove !== 'dentro') continue; const [a, b] = o.libero || o.posto, dx = p[0] - a, dy = p[1] - b, ox = (mw + o.l / 2) * 0.86 - Math.abs(dx), oy = (mh + o.l * o.r * RAP / 2) * 0.86 - Math.abs(dy); if (ox > 0 && oy > 0) { if (ox * RAP < oy) sx += Math.sign(dx || 1) * ox; else sy += Math.sign(dy || 1) * oy; } } if (!sx && !sy) break; p[0] += clamp(sx, -2, 2) * 0.5; p[1] += clamp(sy, -3, 3) * 0.5; dentro(); }
  }
  function lascia(c) {
    const [a, b] = suFoto(c.d.x, c.d.y); if (!sopraValigia(c.d.x, c.d.y) && !sopraValigia(mano.x, mano.y)) { togli(c, c.d.x); return; }
    const D = Math.hypot(a - c.posto[0], (b - c.posto[1]) / RAP), libero = cose.every((o) => o === c || !o.libero || Math.hypot(o.libero[0] - c.posto[0], (o.libero[1] - c.posto[1]) / RAP) > 5); metti(c, D < 9 && libero ? null : [a, b, clamp(c.d.vx * 0.012, -9, 9)]);
  }
  /** Quando una cosa si posa, quelle vicine si spostano e tornano. */
  function posa(c) { c.vola = 0; suono.tonfo(c.g); if (dito && !ridotto) navigator.vibrate?.(9); for (const o of cose) { if (o === c || o.dove !== 'dentro') continue; const dx = o.d.x - c.d.x, dy = o.d.y - c.d.y, D = Math.hypot(dx, dy) || 1, f = Math.max(0, 1 - D / ((c.d.w + o.d.w) * 0.75)) * (0.25 + c.g / 700); if (f > 0) { o.d.vx += dx / D * f * 0.34 * H; o.d.vy += dy / D * f * 0.34 * H; o.d.vr += (dx > 0 ? 1 : -1) * f * 46; } } }
  function conta(c, si) {
    const n = cose.filter((o) => o.dove === 'dentro').length; U.voce.textContent = `${c.nome} ${si ? 'dentro' : 'sul nastro'}. ${n === 1 ? 'Una cosa' : `${n} cose`} su 24.`; U.falla.textContent = n === 24 ? 'Chiudi' : n ? 'Finisci tu' : 'Fai tu'; U.svuota.hidden = !n;
    if (n === 24 && !finito) { finito = true; clearTimeout(API.t); API.t = setTimeout(chiudi, 1250); } if (n < 24) { finito = false; clearTimeout(API.t); }
  }
  function chiudi() { clearTimeout(API.t); if (mano) return; if (ridotto) { API.chiusa = true; return; } if (attive) vaiA(0.975, 5.2); }
  U.falla.addEventListener('click', () => { suono.sveglia(); if (!pronta) return; const r = nastro.slice().sort((a, b) => a.z - b.z); if (!r.length) return chiudi(); r.forEach((c, i) => setTimeout(() => { if (c.dove === 'nastro' && !API.basta) metti(c); }, ridotto ? 0 : i * 105)); API.basta = false; });
  const svuota = () => { API.basta = true; clearTimeout(API.t); finito = false; API.chiusa = false; cose.filter((c) => c.dove === 'dentro').forEach((c, i) => setTimeout(() => togli(c, W * ((i * 0.37) % 1)), ridotto ? 0 : i * 28)); setTimeout(() => { API.basta = false; }, 900); };
  U.svuota.addEventListener('click', () => { svuota(); lista.querySelector('[tabindex="0"]')?.focus({ preventScroll: true }); });
  $('#rifai').addEventListener('click', () => { svuota(); if (!ridotto) vaiA(gioco, 2.6); });

  /* ---------- mani ---------- */
  // Il nastro si trascina anche dove non c'è niente sopra.
  let tira = false; trascina($('.v-nastro'), { inizio: () => { tira = true; velN = 0; }, muovi: (g) => { corsa += g.dx; }, fine: (g) => { tira = false; velN = clamp(g.vx * 1000, -2600, 2600); } });
  const punto = (e) => { const r = pannello.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  for (const c of cose) {
    const b = c.b;
    b.addEventListener('pointerdown', (e) => { if (e.button || mano || !attive) return; suono.sveglia(); const [a, d] = punto(e); mano = { c, id: e.pointerId, x: a, y: d, x0: a, y0: d, ox: c.d.x - a, oy: c.d.y - d, modo: 'attesa', t: e.timeStamp }; b.setPointerCapture(e.pointerId); });
    b.addEventListener('pointermove', (e) => {
      if (mano?.id !== e.pointerId || mano.c !== c) return; const [a, d] = punto(e), dx = a - mano.x0, dy = d - mano.y0, px = mano.x; mano.x = a; mano.y = d;
      if (mano.modo === 'attesa' && c.dove === 'dentro' && e.pointerType === 'touch' && Math.abs(dy) >= Math.abs(dx)) { mano.t = e.timeStamp; return; } // un dito che scorre in verticale sulle cose già dentro muove la pagina
      if (mano.modo === 'attesa' && Math.hypot(dx, dy) > 7) mano.modo = c.dove === 'nastro' && Math.abs(dx) > Math.abs(dy) * 1.5 ? 'scorri' : 'mano';
      if (mano.modo === 'scorri') { corsa += a - px; const dt = Math.max(1, e.timeStamp - mano.t) / 1000; velN = lerp(velN, clamp((a - px) / dt, -2600, 2600), 0.4); if (d < 0.8 * H) mano.modo = 'mano'; }
      if (mano.modo === 'mano' && c.dove !== 'mano') { via(c); c.dove = 'mano'; c.vola = 0; c.libero = null; document.documentElement.classList.add('in-mano'); conta(c, false); if (dito) { mano.oy -= 0.03 * H; } } mano.t = e.timeStamp;
    });
    const su = (e) => {
      if (mano?.id !== e.pointerId || mano.c !== c) return; const m = mano; document.documentElement.classList.remove('in-mano');
      if (m.modo === 'mano') { if (e.type === 'pointercancel') togli(c, c.d.x); else lascia(c); } else if (m.modo === 'attesa' && e.type === 'pointerup') { if (c.dove === 'nastro') metti(c); else togli(c, c.d.x); } mano = null;
    };
    b.addEventListener('pointerup', su); b.addEventListener('pointercancel', su); b.addEventListener('dragstart', (e) => e.preventDefault()); b.addEventListener('contextmenu', (e) => e.preventDefault());
    b.addEventListener('click', (e) => { if (e.detail || !attive) return; c.dove === 'dentro' ? togli(c, W * 0.4) : metti(c); if (c.dove === 'nastro') API.cerca = c; }); // solo tastiera e lettori di schermo
    b.addEventListener('focus', () => { cose.forEach((o) => { o.b.tabIndex = o === c ? 0 : -1; }); if (b.matches(':focus-visible')) { API.fuoco = c; if (c.dove === 'nastro') API.cerca = c; } }); b.addEventListener('blur', () => { API.fuoco = null; });
    b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); cose[(c.i + d + 24) % 24].b.focus({ preventScroll: true }); });
  }

  /* ---------- disegno ---------- */
  function lastra(i, a = 1) { if (!i || a <= 0) return; x.save(); x.globalAlpha = a; x.translate(R.x, R.y); x.rotate(R.r * GR); const h = R.w / RAP; x.drawImage(i, -R.w / 2, -h / 2, R.w, h); x.restore(); }
  /** Sul telefono la foto chiusa è più larga dello schermo: ai lati sfuma nel giallo, così non si vede il taglio. */
  function fianchi(a) { if (!vert || a <= 0) return; x.save(); x.globalAlpha = a; for (const [da, l] of [[0, 0.16 * W], [W, -0.16 * W]]) { const g = x.createLinearGradient(da, 0, da + l, 0); g.addColorStop(0, G); g.addColorStop(1, 'rgba(254,193,7,0)'); x.fillStyle = g; x.fillRect(Math.min(da, da + l), 0, Math.abs(l), 0.84 * H); } x.restore(); }
  function bordi() { x.save(); x.translate(R.x, R.y); x.rotate(R.r * GR); const w = R.w + 3, h = R.w / RAP + 3; x.drawImage(sfuma, -w / 2, -h / 2, w, h); x.restore(); }
  function cosa(c, al) {
    const d = c.d, w = d.w * (1 + 0.06 * d.a), h = w * c.r; if (!c.img || al <= 0 || d.x < -w - 80 || d.x > W + w + 80) return; const u = (0.0035 + 0.03 * d.a) * H, an = R.r * GR, dx = (0.55 * Math.cos(an) - 0.83 * Math.sin(an)) * u, dy = (0.55 * Math.sin(an) + 0.83 * Math.cos(an)) * u, r = d.r * GR;
    for (const [o, f] of [[c.o1, 0.46 * (1 - d.a)], [c.o2, 0.4]]) { if (!o || f <= 0) continue; x.save(); x.globalAlpha = al * f; x.translate(d.x + (c.dove === 'nastro' ? 0.4 * u : dx), d.y + (c.dove === 'nastro' ? u : dy)); x.rotate(r); if (c.specchio) x.scale(-1, 1); x.drawImage(o.c, -w / 2 - o.m * w, -h / 2 - o.m * w, o.w * w, o.h * w); x.restore(); }
    x.save(); x.globalAlpha = al; x.translate(d.x, d.y); x.rotate(r); if (c.specchio) x.scale(-1, 1); x.drawImage(c.img, -w / 2, -h / 2, w, h); x.restore();
  }
  const lembo = (f) => { let i = 0; while (i < LEMBO.length - 2 && f > LEMBO[i + 1][0]) i++; const [a, b] = [LEMBO[i], LEMBO[i + 1]]; return lerp(a[1], b[1], clamp((f - a[0]) / (b[0] - a[0]))); };
  function vesti(el, o, sposta = 0, taglio = null) { const v = o > 0.004; if (el.v !== v) { el.v = v; el.style.visibility = v ? '' : 'hidden'; } if (!v) return; const s = `${o.toFixed(3)}|${sposta.toFixed(1)}|${taglio}`; if (el.s === s) return; el.s = s; el.style.opacity = o; el.style.transform = sposta ? `translateX(${sposta}px)` : ''; el.style.clipPath = taglio === null ? '' : `inset(-10% -10% -10% ${taglio}px)`; }

  let vSpazio = 0, vPeso = 0;
  API.passo = (dt, nuovo) => {
    const prima = q; q = nuovo; R = rett(q); tempo += dt; attive = pronta && q > 0.27 && q < 0.505; lista.inert = !attive; lista.style.pointerEvents = attive ? '' : 'none'; muoviNastro(dt);
    /* interfaccia */
    const fApre = 71 * (1 - dolce(tratto(q, ...T.apre))), chiude = tratto(q, ...T.chiude), fCh = 71 * (chiude * 0.35 + dolce(chiude) * 0.65), f = q < 0.4 ? fApre : fCh;
    if (!vert) { const e = R.x + (lembo(f) - 0.5) * R.w; vesti(U.titolo, q < 0.17 ? 1 : 0, 0, Math.max(0, e - W * 0.56 + 6)); vesti(U.fine, q > 0.8 ? 1 : 0, 0, Math.max(0, e - W * 0.56 + 6)); }
    else { const a = dolce(tratto(q, 0.03, 0.09)), b = dolce(tratto(q, 0.915, 0.96)); vesti(U.titolo, a < 1 ? 1 : 0, -a * W * 1.05); vesti(U.fine, b, (1 - b) * -60); }
    const gi = dolce(tratto(q, 0.2, 0.265)) * (1 - dolce(tratto(q, 0.795, 0.83))); vesti(U.guida, gi, (1 - gi) * -40); vesti(U.conti, gi, (1 - gi) * 40);
    /* cose */
    let litri = 0, gr = 0; const N = nastro.length, snap = !eraVisibile; eraVisibile = true;
    for (const c of cose) {
      let b = diBase(c), z = c.dove === 'mano' ? 99 : c.dove === 'nastro' ? 60 : c.libero ? 30 + c.ordine * 0.01 : c.z, al = 1, forte = false, dentro = c.dove === 'dentro' ? 1 : 0;
      const j = c.i / 24, e = tratto(q, T.fuori[0] + j * 0.06, T.fuori[0] + j * 0.06 + 0.065); if (e < 1) { const t = dolce(e); b = mix(nellaPiena(c), b, t, 0.1); if (t > 0.02) z = 70; else { z = zPiena(c); al = c.piena ? 1 : 0; } forte = true; if (!c.piena) al = tratto(e, 0, 0.25); }
      if (c.dove === 'nastro' && q > T.riempie[0]) { const p = nastro.indexOf(c) / Math.max(1, N), t0 = T.riempie[0] + p * (T.riempie[1] - T.riempie[0] - 0.04), t = tratto(q, t0, t0 + 0.04); if (t > 0) { b = mix(b, nelPosto(c), dolce(t), 0.09); z = t < 0.97 ? 70 : c.z; dentro = t > 0.8 ? 1 : 0; forte = true; if (dentro && !c.gia) { c.gia = true; if (prima < q) suono.tonfo(c.g); } } if (t < 0.7) c.gia = false; }
      const r = dolce(tratto(q, T.riordina[0] + c.z * 0.0006, T.riordina[1] - 0.012 + c.z * 0.0005)); if (r > 0) { b = mix(b, nellaPiena(c), r, 0); forte = true; if (r > 0.08) z = zPiena(c); if (!c.piena) al = 1 - tratto(r, 0.72, 1); }
      litri += dentro * c.litri; gr += dentro * c.g; const d = c.d; c.zz = z; c.al = al;
      if (snap || (c.salta && c.dove === 'nastro' && !forte)) { Object.assign(d, { x: b.x, y: b.y, w: b.w, r: b.r, vx: 0, vy: 0, vr: 0 }); }
      else { const [K, S] = c.dove === 'mano' ? [900, 52] : c.vola ? [105, 15.5] : forte ? [620, 46] : c.dove === 'nastro' ? [170, 24] : [210, 15]; const n = 3, h = dt / n; for (let s = 0; s < n; s++) { d.vx += ((b.x - d.x) * K - d.vx * S) * h; d.vy += ((b.y - d.y) * K - d.vy * S) * h; d.vr += ((b.r - d.r) * K * 0.6 - d.vr * S * 0.8) * h; d.x += d.vx * h; d.y += d.vy * h; d.r += d.vr * h; } d.w = segui(d.w, b.w, forte ? 26 : 13, dt); if (ridotto && c.dove !== 'mano') Object.assign(d, { x: b.x, y: b.y, w: b.w, r: b.r, vx: 0, vy: 0, vr: 0 }); }
      const lon = Math.hypot(b.x - d.x, b.y - d.y); d.a = segui(d.a, c.dove === 'mano' ? 1 : c.vola ? clamp(lon / (0.16 * H)) : forte && z === 70 ? 0.8 : 0, 11, dt); if (c.vola && lon < 0.02 * H) posa(c);
      if (attive) { const [w, h] = c.gira && c.dove === 'nastro' ? [d.w * c.r, d.w] : R.r === 90 && c.dove !== 'nastro' ? [d.w * c.r, d.w] : [d.w, d.w * c.r], bw = Math.max(44, Math.round(w * 0.96)), bh = Math.max(44, Math.round(h * 0.96)); if (Math.abs((c.bw || 0) - bw) > 1 || Math.abs((c.bh || 0) - bh) > 1) { c.bw = bw; c.bh = bh; c.b.style.cssText = `width:${bw}px;height:${bh}px;margin:${-bh / 2}px 0 0 ${-bw / 2}px`; } c.b.style.transform = `translate(${d.x.toFixed(1)}px,${d.y.toFixed(1)}px)`; const zi = Math.round(z); if (c.zi !== zi) { c.zi = zi; c.b.parentNode.style.zIndex = zi; } }
    }
    /* contatori: sono stime da gioco */
    vSpazio = segui(vSpazio, litri / CAPIENZA * 100, 9, dt); vPeso = segui(vPeso, gr / 1000, 9, dt); const a = `${Math.round(vSpazio)}%`, p = vPeso.toFixed(1).replace('.', ','); if (U.spazio.textContent !== a) U.spazio.textContent = a; if (U.peso.textContent !== p) U.peso.textContent = p;
    const chi = mano?.modo === 'mano' ? mano.c : API.fuoco, tx = chi ? chi.nome + (chi === API.fuoco) + chi.dove : pronta ? '' : 'attesa'; if (U.presa.chi !== tx) { U.presa.chi = tx; U.presa.innerHTML = chi ? `${chi.nome}<small>${chi.g} grammi, ${chi.g > 500 ? 'pesa' : chi.g < 100 ? 'non pesa niente' : 'va bene'}${chi === API.fuoco && mano?.modo !== 'mano' ? `. Frecce per cambiare, Invio per ${chi.dove === 'nastro' ? 'metterla dentro' : 'toglierla'}` : ''}</small>` : pronta ? 'Trascina le cose dal nastro. O&nbsp;toccale.' : 'Un attimo, le cose stanno arrivando.'; U.falla.disabled = !pronta; }

    /* la tela */
    x.setTransform(k, 0, 0, k, 0, 0); x.globalAlpha = 1; x.fillStyle = G; x.fillRect(0, 0, W, H); x.imageSmoothingQuality = 'high';
    if (video.n) video.vai(f / 71); const quadro = video.attuale, primo = tratto(q, 0.15, 0.165), ult = tratto(q, ...T.passa);
    if (q < 0.165 || ult >= 1) { const fermo = q < 0.4 ? 1 - tratto(q, 0.03, 0.04) : tratto(q, ...T.ferma); if (fermo < 1 || !F.chiusa) lastra(quadro || F.chiusa); if (F.chiusa) lastra(F.chiusa, fermo); }
    const banco = q > 0.15 && ult < 1; if (banco && F.aperta) lastra(F.aperta, primo);
    bordi(); if (!banco || q < 0.165) fianchi(q < 0.4 ? 1 - tratto(q, 0.03, 0.09) : tratto(q, 0.88, 0.94));
    const ord = banco ? cose.slice().sort((m, n) => m.zz - n.zz) : cose.filter((c) => c.zz >= 60); const cin = q < 0.4 ? 1 - tratto(q, 0.168, 0.185) : tratto(q, ...T.cinghie);
    if (banco) { // l'ombra del posto giusto, mentre la cosa è in mano
      if (mano?.modo === 'mano' && mano.c.o1) { const c = mano.c, s = nelPosto(c), w = s.w, h = w * c.r; x.save(); x.globalAlpha = 0.3 + 0.08 * Math.sin(tempo * 5); x.translate(s.x, s.y); x.rotate(s.r * GR); if (c.specchio) x.scale(-1, 1); x.drawImage(c.o1.c, -w / 2 - c.o1.m * w, -h / 2 - c.o1.m * w, c.o1.w * w, c.o1.h * w); x.restore(); }
      for (const c of ord) if (c.zz < 60) cosa(c, c.al * primo);
      if (cin > 0 && F.cinghie) { x.save(); x.globalAlpha = q < 0.4 ? cin * primo : 1; x.translate(R.x, R.y); x.rotate(R.r * GR); const h = R.w / RAP, X0 = -0.36 * R.w, Y0 = -0.40526 * h, w = 0.345 * R.w, a = 0.81458 * h; if (q > 0.4) { x.beginPath(); x.rect(X0, Y0, w, a * cin); x.rect(X0, Y0, w * 0.36, a); x.clip(); if (cin < 0.5) x.globalAlpha = cin * 2; } x.drawImage(F.cinghie, X0, Y0, w, a); x.restore(); }
      if (ult > 0 && quadro) { lastra(quadro, ult); x.globalAlpha = 1; bordi(); }
      if (cin >= 1 && !API.clic && q > 0.7) { API.clic = true; suono.scatto(); } if (q < 0.75) API.clic = false;
    }
    if (chiude > 0.45 && chiude < 1) suono.zip(clamp(Math.abs(q - prima) * 260));
    // il nastro entra da sinistra e resta fino in fondo alla pagina
    const ln = dolce(tratto(q, 0.04, 0.15)); if (ln > 0) { x.fillStyle = CALCE; x.fillRect(0, 0.84 * H, W * ln, 0.12 * H + 0.5); x.fillStyle = 'rgba(60,35,0,.07)'; const ps = 0.2 * H; for (let i = ((corsa % ps) + ps) % ps - ps; i < W * ln; i += ps) x.fillRect(i, 0.84 * H, 2, 0.12 * H); }
    if (banco) for (const c of ord) if (c.zz >= 60) cosa(c, c.al * primo);
  };
  const zPiena = (c) => (c.piena ? 20 + (SOPRA.indexOf(c.id) + 1 || 10 + c.z * 0.1) : c.z * 0.1);
  API.stato = () => ({ q, cose: cose.map((c) => ({ id: c.id, dove: c.dove, libero: c.libero, x: c.d.x, y: c.d.y })), attive });
  return API;
}
