// PADEL QUATTROPARETI: regia. Un solo palco fino al colpo (apertura → cantiere → sera → dentro il campo → palla), poi le sezioni del club.
import { gsap, ScrollTrigger, smoothScroll, createPointer, isMobile, reducedMotion, clamp, lerp, span } from './_shared/engine/flat/index.js';
import { PASSI, QUOTE } from './dati.js';
import { CAMERE } from './camere.js';
import { R, DT, passo, lancio } from './palla.js';
import { sezioni } from './sezioni.js';

const $ = (s) => document.querySelector(s), root = document.documentElement, liscia = (t) => t * t * (3 - 2 * t);
const params = new URLSearchParams(location.search), fermo = reducedMotion || params.has('fermo'), V = isMobile ? 'p' : 'g', NF = 48, C = 47 / 63 /* tempi della regia → fotogrammi */, CAM = CAMERE[V];
const RAPF = isMobile ? 600 / 1120 : 1320 / 848, NR = 13, RR = 860 / 1340;
const carica = (src) => { const i = new Image(); i.decoding = 'async'; i.src = src; return i; };
const racc = Array.from({ length: NR }, (_, i) => carica(`media/r/${i}.webp`));
const lenis = fermo ? null : smoothScroll();

/* menu del telefono e testata */
const apri = $('#apri'), menu = $('#menu'), chiudi = (v) => { menu.classList.toggle('on', v); apri.setAttribute('aria-expanded', v); apri.setAttribute('aria-label', v ? 'Chiudi il menu' : 'Apri il menu'); };
apri.addEventListener('click', () => chiudi(!menu.classList.contains('on'))); menu.addEventListener('click', (e) => { if (e.target.closest('a')) chiudi(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('on')) { chiudi(false); apri.focus(); } });

/* testi del cantiere */
const passi = PASSI.map(([, n, f]) => { const d = document.createElement('div'); d.className = 'passo'; d.innerHTML = `<h3><span class="r"><span>${n}</span></span></h3><p>${f}</p>`; $('#passiV').append(d); return d; });
const quote = QUOTE.map((q) => { const s = document.createElement('span'); s.textContent = q[4]; $('#quote').append(s); return s; });

sezioni({ gsap, ScrollTrigger, lenis, fermo });
if (fermo) ferma(); else avvia();

/* ------------------------------------------------ senza movimento: le stesse cose, ferme */
function ferma() {
  root.classList.remove('is-boot'); root.classList.add('fermo');
  const f = document.createElement('section'); f.className = 'fisso'; f.id = 'campo';
  f.innerHTML = `<h2>Il campo, dal fondo ai fari</h2><img src="media/g/030.webp" width="1200" height="771" alt="Modello di un campo da padel con tappeto azzurro, pareti di vetro, rete e quattro pali con i fari"><dl>${PASSI.map(([, n, t]) => `<div><dt>${n}</dt><dd>${t}</dd></div>`).join('')}</dl><h2>Prima il tappeto, poi il vetro</h2><p>Un colpo è buono se la palla tocca prima il tappeto dall’altra parte della rete. Dopo può rimbalzare sul vetro e si continua a giocare.</p>`;
  $('#viaggio').after(f); const p = $('#palle'); [['palla', 0.2]].forEach(() => { const i = carica('media/palla.webp'); i.alt = ''; p.append(i); });
  const posa = () => { const W = innerWidth, H = $('#palco').clientHeight, h = racchettaApertura(W, H, 0), b = palleApertura(W, H)[0]; const c = $('#racchetta'); c.style.width = `${h.w}px`; c.style.transform = `translate(${h.x - h.w / 2}px, ${h.y - h.w / RR * 0.262}px) rotate(${h.r}deg)`; const i = p.firstChild; i.style.width = `${b.d}px`; i.style.transform = `translate(${b.x - b.d / 2}px, ${b.y - b.d / 2}px)`; };
  racc[8].decode().then(() => { $('#racchetta').getContext('2d').drawImage(racc[8], 0, 0); }); posa(); addEventListener('resize', posa);
}

/* pose dell'apertura */
function racchettaApertura(W, H) { const mob = W < 861; const testa = mob ? Math.min(W * 0.9, H * 0.44) : Math.min(H * 0.76, W * 0.44); const w = (testa / 2.58) * 6.1 * RR; return mob ? { x: W * 0.62, y: H * (W > 600 ? 0.225 : 0.262), r: 38, w } : { x: W * 0.585, y: H * 0.375, r: 74, w }; }
function palleApertura(W, H) {
  return W < 861
    ? [{ x: W * 0.8, y: H * 0.52, d: W * 0.4, z: 1.3, bl: 0 }, { x: W * 0.12, y: H * 0.13, d: W * 0.12, z: 0.4, bl: 1.2 }, { x: W * 0.98, y: H * 0.68, d: W * 0.2, z: 1.9, bl: 4 }]
    : [{ x: W * 0.855, y: H * 0.5, d: Math.min(H * 0.42, W * 0.25), z: 1.3, bl: 0 }, { x: W * 0.415, y: H * 0.17, d: H * 0.075, z: 0.45, bl: 1.2 }, { x: W * -0.005, y: H * 0.555, d: H * 0.19, z: 2.1, bl: 8 }, { x: W * 0.955, y: H * 0.2, d: H * 0.11, z: 0.7, bl: 0 }];
}

/* ------------------------------------------------ pellicola: compressa in memoria, decodificata solo intorno a dove siamo */
function pellicola() {
  const blob = new Array(NF), bmp = new Map(), corso = new Set(), raggio = isMobile ? 7 : 9; let qui = 0, avviata = false;
  const dec = (k) => { if (!blob[k] || bmp.has(k) || corso.has(k)) return; corso.add(k); createImageBitmap(blob[k]).then((b) => { corso.delete(k); if (Math.abs(k - qui) > raggio + 4) { b.close(); return; } bmp.set(k, b); F.nuovo = true; }, () => corso.delete(k)); };
  const F = {
    nuovo: false,
    carica() { if (avviata) return; avviata = true; const ord = [0]; for (const [a, p] of [[4, 4], [2, 4], [1, 2]]) for (let k = a; k < NF; k += p) ord.push(k); let j = 0; const uno = async () => { while (j < ord.length) { const k = ord[j++]; try { const r = await fetch(`media/${V}/${String(k).padStart(3, '0')}.webp`); if (r.ok) { blob[k] = await r.blob(); if (Math.abs(k - qui) <= raggio) dec(k); } } catch { /* resta il vicino */ } } }; for (let i = 0; i < 6; i++) uno(); },
    vicino(f) { let best = null, d = 99; for (const [k, b] of bmp) { const e = Math.abs(k - f); if (e < d) { d = e; best = b; } } return best; },
    punta(f) { qui = Math.round(f); for (let e = 0; e <= raggio; e++) { dec(qui + e); if (e) dec(qui - e); } for (const [k, b] of bmp) if (Math.abs(k - qui) > raggio + 4) { b.close(); bmp.delete(k); } },
    ha: (k) => bmp.get(k),
  };
  return F;
}

function avvia() {
  const P = createPointer(), viaggio = $('#viaggio'), palco = $('#palco'), film = $('#film'), cx = film.getContext('2d'), gio = $('#gioca'), gx = gio.getContext('2d'), rc = $('#racchetta'), rx = rc.getContext('2d'), F = pellicola();
  const rete = carica(`media/rete-${V}.webp`), giri = Array.from({ length: 12 }, (_, i) => carica(`media/b/${String(i).padStart(2, '0')}.webp`)), grande = carica('media/palla.webp');
  // tappe dello scroll: apertura, costruzione, fari, discesa, colpo
  const T = { apre: 0.95, fatto: 5.6, sera: 6.5, dentro: 8.1, fine: 9.7 }, st = { s: 0, v: 0, tit: 0, ent: 0, palla: 0, swing: 0, passo: -2, giallo: 0 };
  let W, H, dpr, mob, ra, pa;
  const palle = palleApertura(innerWidth, innerHeight).map((b) => { const i = new Image(); i.src = 'media/palla.webp'; i.alt = ''; $('#palle').append(i); return i; });
  function misura() {
    W = palco.clientWidth; H = palco.clientHeight; mob = W < 861; dpr = Math.min(devicePixelRatio || 1, mob ? 2 : 1.75); for (const c of [film, gio]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); } st.firma = '';
    ra = racchettaApertura(W, H); pa = palleApertura(W, H); palle.forEach((i, k) => { const b = pa[k]; i.style.display = b ? '' : 'none'; if (b) { i.style.width = `${b.d}px`; i.style.height = `${b.d}px`; i.style.filter = b.bl ? `blur(${b.bl}px)` : ''; i.style.zIndex = b.z > 1 ? 2 : 1; } }); st.rw = 0;
  }
  misura(); addEventListener('resize', () => { misura(); ScrollTrigger.refresh(); });

  /* dal fotogramma allo schermo: modello intero durante il cantiere, a tutto schermo quando si entra */
  function riquadro(k) {
    const t = liscia(span(k, 40, 50)), c = Math.min(W / RAPF, H), g = Math.max(W / RAPF, H); let a, b;
    if (mob) { const h1 = W / RAPF; a = { h: h1, x: 0, y: h1 < H * 0.6 ? (H * 0.62 - h1) * 0.6 : Math.min(40, H - h1 + 190) - Math.max(0, h1 - H + 190) * 0.35 }; } else a = { h: c, x: W - c * RAPF, y: H - c };
    b = { h: g, x: (W - g * RAPF) / 2, y: (H - g) / 2 }; const h = lerp(a.h, b.h, t); return { h, w: h * RAPF, x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) };
  }
  function proietta(p, tempo, q) { const k = Math.min(tempo * C, NF - 1), a = CAM[Math.floor(k)], b = CAM[Math.min(NF - 1, Math.floor(k) + 1)], t = k % 1, m = (i) => lerp(a[i], b[i], t), r = (o) => m(o) * p[0] + m(o + 1) * p[1] + m(o + 2) * p[2] + m(o + 3), w = r(8); return [q.x + (0.5 + (r(0) / w) * 0.5) * q.w, q.y + (0.5 - (r(4) / w) * 0.5) * q.h, w]; }
  const mm = CAM[NF - 1], qF = () => riquadro(63);
  // raggio dallo schermo al mondo, per la mira
  const OCC = [0, -9.05, 0.92];
  function raggio(x, y) { const q = qF(), u = ((x - q.x) / q.w) * 2 - 1, v = 1 - ((y - q.y) / q.h) * 2, a = [0, 1, 2].map((i) => mm[i] - u * mm[8 + i]), b = [0, 1, 2].map((i) => mm[4 + i] - v * mm[8 + i]); let d = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; if (d[1] < 0) d = d.map((n) => -n); const l = Math.hypot(...d); return d.map((n) => n / l); }
  function bersaglio(x, y) { const d = raggio(x, y), c = []; if (d[2] < 0) c.push(((0.03 - OCC[2]) / d[2])); if (d[0]) c.push(((Math.sign(d[0]) * 4.96 - OCC[0]) / d[0])); if (d[1] > 0) c.push((9.96 - OCC[1]) / d[1]); const t = Math.min(...c.filter((n) => n > 0)); return OCC.map((o, i) => o + d[i] * t); }

  /* racchetta: tredici viste vere, si passa dall'una all'altra */
  function disegnaR(v, ora) { const m = clamp(Math.round(v), 0, NR - 1); st.rr ??= m; if (ora) st.rr = v; else if (Math.abs(v - m) < 0.4 || Math.abs(v - st.rr) > 1) st.rm = m; st.rr += clamp((st.rm ?? m) - st.rr, -0.16, 0.16); v = clamp(st.rr, 0, NR - 1); // si ferma sempre su una vista intera: niente immagini doppie
    const a = Math.floor(v), t = v - a; const f = v.toFixed(2); if (st.rv === f || !racc[a].naturalWidth) return; st.rv = f; rx.globalCompositeOperation = 'source-over'; rx.clearRect(0, 0, 860, 1340); rx.globalAlpha = 1 - t; rx.drawImage(racc[a], 0, 0); if (t > 0.01 && racc[a + 1]?.naturalWidth) { rx.globalCompositeOperation = 'lighter'; rx.globalAlpha = t; rx.drawImage(racc[a + 1], 0, 0); } rx.globalAlpha = 1; }
  function posaR(w, x, y, r, o = 1) { if (st.rw !== w) { st.rw = w; rc.style.width = `${w}px`; rc.style.height = `${w / RR}px`; } rc.style.transform = `translate3d(${(x - w / 2).toFixed(1)}px, ${(y - (w / RR) * 0.262).toFixed(1)}px, 0) rotate(${r.toFixed(2)}deg)`; rc.style.opacity = o; rc.style.visibility = o < 0.01 ? 'hidden' : 'visible'; }
  const opa = (el, v) => { const o = v.toFixed(3); if (el._o !== o) { el._o = o; el.style.opacity = o; el.style.visibility = v < 0.004 ? 'hidden' : 'visible'; } };
  const col = (a, b, t) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`, GIO = [169, 218, 250], NOT = [12, 42, 112];

  /* ------------------------------------------------ il colpo */
  const PALLA = [-0.17, -8.3, 0.7], g = { stato: 'attesa', p: [...PALLA], v: [0, 0, 0], giro: 0, ev: [], fx: [], t: 0, mira: null, scia: [], tasti: [0.12, 0.62], voto: null, acc: 0 };
  const TXT = { base: ['Tocca a te: scegli dove mandarla', isMobile ? 'Tocca un punto oltre la rete. Prima il tappeto, poi il vetro.' : 'Punta oltre la rete e fai clic. Prima il tappeto, poi il vetro.'] };
  const scrivi = (a, b) => { if (st.txt === a + b) return; st.txt = a + b; $('#colpoT').textContent = a; $('#colpoP').textContent = b; if (a !== TXT.base[0]) $('#stato').textContent = `${a}. ${b}`; }; scrivi(...TXT.base);
  function rimetti() { Object.assign(g, { stato: 'attesa', p: [...PALLA], v: [0, 0, 0], ev: [], t: 0, scia: [], voto: null, acc: 0, mira: null }); st.giallo = 0; st.vola = 0; }
  const inGioco = () => st.v > T.dentro - 0.12 && st.v < T.fine - 0.55;
  function velocita(b) { const d = Math.hypot(b[0] - PALLA[0], b[1] - PALLA[1]), t = clamp(d / (b[2] > 0.2 ? 17 : 14.5), 0.35, 1.25); return lancio(g.stato === 'attesa' ? g.p : PALLA, b, t); }
  function colpisci(b) {
    if (g.stato !== 'attesa' || !inGioco()) return; g.stato = 'carica'; scrivi(...TXT.base);
    gsap.fromTo(st, { swing: 0 }, { swing: 1, duration: 0.17, ease: 'power2.in', onComplete() { g.v = velocita(b); g.stato = 'volo'; g.t = 0; g.fx.push({ tipo: 'botto', p: [...g.p], t: 0 }); gsap.to(st, { swing: 0, duration: 0.75, ease: 'power3.out' }); } });
  }
  const REGOLE = { rete: ['In rete', 'Al centro è alta 88 centimetri: mira un po’ più lontano.'], vetro: ['Fuori: ha toccato prima il vetro', 'La palla deve rimbalzare sul tappeto e solo dopo sulla parete. Riprova.'], griglia: ['Fuori: ha toccato prima la griglia', 'Cerca il tappeto dall’altra parte, poi le pareti ti aiutano. Riprova.'], oltre: ['Fuori dal campo', 'Troppo alta: ha scavalcato la parete. Riprova.'], corta: ['È rimasta di qua', 'Deve passare la rete prima di rimbalzare. Riprova.'] };
  function giudica(e) {
    const [tipo, p] = e; g.fx.push({ tipo, p, asse: e[3], t: 0, f: e[2] }); if (tipo === 'vetro') g.vetri = (g.vetri || 0) + 1;
    if (g.voto) { if (g.voto === 'buona') { if (tipo === 'vetro') scrivi('Buona, ed è uscita dal vetro', 'Tappeto, parete e la palla è ancora in gioco. Arriva la risposta!'); if (tipo === 'terra' && !g.tR) g.tR = g.t + 0.18; } return; }
    if (tipo === 'terra' && p[1] > 0) { g.voto = 'buona'; g.vetri = 0; g.tR = 0; g.max = g.t + 1.7; scrivi('Buona', 'Primo rimbalzo sul tappeto: adesso le pareti sono in gioco.'); return; }
    g.voto = 'fallo'; scrivi(...REGOLE[tipo === 'terra' ? 'corta' : tipo]); setTimeout(() => { if (g.voto === 'fallo') rimetti(); }, 1900);
  }
  // la risposta: la palla torna verso chi guarda, riempie lo schermo di giallo e apre la prenotazione
  function risposta() { g.stato = 'risposta'; g.voto = 'chiusa'; g.v = lancio(g.p, [0.02, -8.86, 0.93], clamp(Math.hypot(g.p[0], g.p[1] + 9) / 15, 0.55, 1.15)); g.t = 0; g.lunga = clamp(Math.hypot(g.p[0], g.p[1] + 9) / 15, 0.55, 1.15); }
  function muovi(dt) {
    g.t += dt; g.giro += dt * (g.stato === 'attesa' ? 5 : 16);
    if (g.stato === 'attesa') { const u = (g.t % 0.62) / 0.62; g.p[0] = PALLA[0]; g.p[1] = PALLA[1]; g.p[2] = PALLA[2] - 0.08 + 0.94 * u * (1 - u); return; } // palleggio: su e giù con la gravità vera
    if (g.stato === 'carica') { g.p[2] = lerp(g.p[2], PALLA[2], Math.min(1, dt * 16)); return; }
    if (g.stato === 'finita') return;
    g.acc += dt; while (g.acc > DT) { g.acc -= DT; const ev = []; if (g.stato === 'risposta') { const s = Math.hypot(...g.v); for (let i = 0; i < 3; i++) { g.v[i] -= 0.0204 * s * g.v[i] * DT; } g.v[2] -= 9.81 * DT; for (let i = 0; i < 3; i++) g.p[i] += g.v[i] * DT; if (g.p[1] < -8.8) { g.stato = 'finita'; arriva(); break; } } else { passo(g.p, g.v, ev); ev.forEach(giudica); } }
    g.scia.push([...g.p]); if (g.scia.length > 7) g.scia.shift();
    if (g.voto === 'buona' && ((g.tR && g.t > g.tR) || g.t > g.max)) risposta();
  }
  function arriva() { gsap.to(st, { giallo: 1, duration: 0.24, ease: 'power2.in', onComplete() { const y = $('#prenota').offsetTop; if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo(0, y); gsap.from('#prenota .prenota__t > *, #prenota .pr > *', { y: 46, opacity: 0, duration: 0.75, stagger: 0.06, ease: 'power3.out', clearProps: 'all' }); setTimeout(() => { rimetti(); scrivi(...TXT.base); }, 500); } }); }
  const sopra = (e) => !e.target.closest('a, button, .testa');
  palco.addEventListener('pointermove', (e) => { if (inGioco() && e.pointerType === 'mouse') { const r = palco.getBoundingClientRect(); g.mira = [e.clientX - r.left, e.clientY - r.top]; } });
  palco.addEventListener('pointerleave', () => { g.mira = null; });
  palco.addEventListener('click', (e) => { if (!inGioco() || !sopra(e)) return; const r = palco.getBoundingClientRect(); const b = bersaglio(e.clientX - r.left, e.clientY - r.top); if (e.pointerType !== 'mouse' && b[1] > 9.9 && b[2] < 1.6) { b[0] *= 0.85; b[1] = 7.6; b[2] = 0.03; } // col dito il tappeto lontano è una striscia sottile: si aiuta la mira
    colpisci(b); });
  // tastiera: frecce per mirare, Invio o spazio per colpire
  const bt = $('#mira'), dot = () => { const q = qF(); const [x, y] = proietta([g.tasti[0] * 5, g.tasti[1] * 10, 0.03], 63, q); g.mira = [x, y]; };
  bt.addEventListener('focus', () => { if (bt.matches(':focus-visible')) { dot(); scrivi(TXT.base[0], 'Con le frecce sposti la mira, con Invio colpisci. Prima il tappeto, poi il vetro.'); } });
  bt.addEventListener('blur', () => { g.mira = null; if (g.stato === 'attesa') scrivi(...TXT.base); });
  bt.addEventListener('keydown', (e) => { const m = { ArrowLeft: [-0.08, 0], ArrowRight: [0.08, 0], ArrowUp: [0, 0.06], ArrowDown: [0, -0.06] }[e.key]; if (m) { e.preventDefault(); g.tasti = [clamp(g.tasti[0] + m[0], -0.94, 0.94), clamp(g.tasti[1] + m[1], 0.05, 0.96)]; dot(); } });
  bt.addEventListener('click', (e) => { e.stopPropagation(); if (st.v < T.dentro) return; colpisci([g.tasti[0] * 5, g.tasti[1] * 10, 0.03]); });

  function disegnaPalla(q, p, a, k = 1) { const [x, y, w] = proietta(p, 63, q), [x2] = proietta([p[0] + 0.033 * 1.22, p[1], p[2]], 63, q), r = Math.abs(x2 - x) * 1.05 * k * (1 + clamp(w - 1, 0, 20) * 0.085); if (w < 0.05) return; // lontano si ingrandisce un po', o sarebbe un puntino
    const i = giri[((Math.floor(g.giro * 1.9) % 12) + 12) % 12], im = r > 260 && grande.naturalWidth ? grande : i; if (!im.naturalWidth) return; gx.globalAlpha = a; gx.drawImage(im, x - r * 1.09, y - r * 1.09, r * 2.18, r * 2.18); gx.globalAlpha = 1; }
  function ombra(q, p, a) { const [x, y, w] = proietta([p[0], p[1], 0.004], 63, q); if (w < 0.1 || Math.abs(p[0]) > 5 || Math.abs(p[1]) > 10) return; const [x2] = proietta([p[0] + 0.05 + p[2] * 0.05, p[1], 0.004], 63, q), r = Math.abs(x2 - x), al = a * 0.55 / (1 + p[2] * 1.6); const gr = gx.createRadialGradient(0, 0, 0, 0, 0, r * 1.5); gr.addColorStop(0, `rgba(4,18,66,${al})`); gr.addColorStop(0.5, `rgba(4,18,66,${al * 0.6})`); gr.addColorStop(1, 'rgba(4,18,66,0)'); gx.save(); gx.translate(x, y); gx.scale(1, 0.34); gx.fillStyle = gr; gx.beginPath(); gx.arc(0, 0, r * 1.5, 0, 7); gx.fill(); gx.restore(); }
  function giocoQuadro(dt, vis) {
    gx.setTransform(dpr, 0, 0, dpr, 0, 0); gx.clearRect(0, 0, W, H); if (vis <= 0) return; const q = qF();
    muovi(dt); const alza = (1 - vis) * -H * 0.55;
    // mira: traiettoria prevista fino al secondo rimbalzo
    if (g.mira && g.stato === 'attesa' && inGioco()) {
      const b = bersaglio(...g.mira), v = lancio(PALLA, b, clamp(Math.hypot(b[0] - PALLA[0], b[1] - PALLA[1]) / (b[2] > 0.2 ? 17 : 14.5), 0.35, 1.25)), p = [...PALLA], ev = []; gx.fillStyle = '#fff'; let n = 0, primo = null;
      for (let i = 0; i < 520 && n < 2; i++) { ev.length = 0; passo(p, v, ev); if (ev.length) { n++; primo ??= ev[0]; } if (i % 9 === 4) { const [x, y, w] = proietta(p, 63, q); gx.globalAlpha = 0.95 - i / 640; gx.beginPath(); gx.arc(x, y, clamp(17 / w, 1.5, 5), 0, 7); gx.fill(); } } gx.globalAlpha = 1;
      const buona = primo && primo[0] === 'terra' && primo[1][1] > 0, c = buona ? '#dfec2f' : '#ff7a6b', e = primo ? primo[1] : b, as = primo?.[3]; gx.strokeStyle = c; gx.lineWidth = 3; anello(q, e, as, 0.34);
    }
    for (const f of g.fx) { f.t += dt; const u = f.t / (f.tipo === 'vetro' ? 0.7 : 0.45); if (u >= 1) continue; gx.globalAlpha = (1 - u) ** 1.5; gx.strokeStyle = '#fff'; if (f.tipo === 'botto') { const [x, y] = proietta(f.p, 63, q); gx.lineWidth = 5 * (1 - u); gx.beginPath(); gx.arc(x, y, 40 + u * 130, 0, 7); gx.stroke(); } else if (f.tipo === 'vetro' || f.tipo === 'griglia') { gx.lineWidth = 3; anello(q, f.p, f.asse, 0.12 + u * 0.8); if (f.tipo === 'vetro') { anello(q, f.p, f.asse, 0.05 + u * 0.5); gx.globalAlpha *= 0.28; gx.fillStyle = '#dff3ff'; lastra(q, f.p, f.asse); } } else { gx.fillStyle = '#d9cfae'; for (let j = 0; j < 14; j++) { const a = j * 2.4, d = (0.1 + (j % 5) * 0.07) * u * 1.6, [x, y, w] = proietta([f.p[0] + Math.cos(a) * d, f.p[1] + Math.sin(a) * d, Math.max(0, (0.1 + (j % 4) * 0.07) * 4 * u * (1 - u))], 63, q); if (w > 0.1) { gx.beginPath(); gx.arc(x, y, clamp(9 / w, 0.8, 5), 0, 7); gx.fill(); } } } gx.globalAlpha = 1; } g.fx = g.fx.filter((f) => f.t < 0.8);
    gx.save(); gx.translate(0, alza); const oltre = g.p[1] > 0.02 || (g.stato === 'volo' && Math.abs(g.p[1]) > 10); if (alza > -2) ombra(q, g.p, 1);
    const ds = () => { if (g.stato !== 'attesa' && g.scia.length > 2) { const A = proietta(g.scia[0], 63, q), B = proietta(g.p, 63, q); if (A[2] > 0.3 && B[2] > 0.3) { const l = gx.createLinearGradient(A[0], A[1], B[0], B[1]); l.addColorStop(0, 'rgba(223,236,47,0)'); l.addColorStop(1, 'rgba(223,236,47,.6)'); gx.strokeStyle = l; gx.lineCap = 'round'; gx.lineWidth = clamp(60 / B[2], 3, 46); gx.beginPath(); g.scia.forEach((p, i) => { const [x, y] = proietta(p, 63, q); if (i) gx.lineTo(x, y); else gx.moveTo(x, y); }); gx.stroke(); } } g.scia.forEach((p, i) => { if (g.stato !== 'attesa' && i < g.scia.length - 1) disegnaPalla(q, p, 0.05 + i * 0.035, 0.94); }); disegnaPalla(q, g.p, 1); };
    if (oltre) { ds(); if (rete.naturalWidth) gx.drawImage(rete, q.x, q.y - alza, q.w, q.h); } else { if (rete.naturalWidth) gx.drawImage(rete, q.x, q.y - alza, q.w, q.h); ds(); } gx.restore();
  }
  function anello(q, p, asse, r) { gx.beginPath(); for (let i = 0; i <= 36; i++) { const a = (i / 36) * 6.2832, c = Math.cos(a) * r, s = Math.sin(a) * r, [x, y] = proietta(asse === 'y' ? [p[0] + c, p[1], p[2] + s] : asse === 'x' ? [p[0], p[1] + c, p[2] + s] : [p[0] + c, p[1] + s, 0.01], 63, q); if (i) gx.lineTo(x, y); else gx.moveTo(x, y); } gx.stroke(); }
  function lastra(q, p, asse) { let c; if (asse === 'y') { const x = clamp(Math.floor((p[0] + 5) / 2), 0, 4) * 2 - 5; c = [[x, p[1], 0], [x + 2, p[1], 0], [x + 2, p[1], 3], [x, p[1], 3]]; } else { const y = Math.abs(p[1]) > 8 ? 8 : 6, s = Math.sign(p[1]), h = y === 8 ? 3 : 2; c = [[p[0], s * y, 0], [p[0], s * (y + 2), 0], [p[0], s * (y + 2), h], [p[0], s * y, h]]; } gx.beginPath(); c.forEach((k, i) => { const [x, y] = proietta(k, 63, q); if (i) gx.lineTo(x, y); else gx.moveTo(x, y); }); gx.closePath(); gx.fill(); }

  /* ------------------------------------------------ un quadro */
  const apre = $('#apre'), h1 = apre.querySelectorAll('.r > span'), pp = apre.querySelector('p'), ba = apre.querySelector('.bott'), boxP = $('#passi'), colpo = $('#colpo'), gia = $('#giallo'), testa = $('#testa');
  const LAMPADE = []; for (const s of [-1, 1]) for (const y of [-4.5, -3.5, 3.5, 4.5]) LAMPADE.push([5.12 * s, y, 6.02]);
  function quadro(t, dt) {
    st.v += (st.s - st.v) * Math.min(1, dt * (isMobile ? 13 : 9)); if (Math.abs(st.s - st.v) < 0.0004) st.v = st.s; const s = st.v;
    const u = span(s, 0.08, T.apre), c = span(s, T.apre - 0.08, T.fatto - 0.15), sera = span(s, T.fatto, T.sera), giu = span(s, T.sera, T.dentro), f = s < T.fatto ? c * 39 : s < T.sera ? 39 + sera * 7 : 46 + giu * 17, notte = liscia(span(f, 40, 46));
    /* apertura: la racchetta colpisce e tutto parte verso l'alto, il modello sale da sotto */
    if (s < T.apre + 0.05) {
      const via = liscia(u), e = st.ent, on = Math.sin(t * 0.7), m = mob ? 0.4 : 1; opa(apre, 1);
      const x = ra.x + P.sx * 26 * m + via * W * 0.32 + (1 - e) * W * 0.5, y = ra.y + P.sy * 16 * m + on * 9 - via * H * 1.2 - (1 - e) * H * 0.28; posaR(ra.w, x, y, ra.r + on * 1.2 + P.sx * 3 - (1 - e) * 46 + via * 46 + st.swing * -8, 1); disegnaR(7 + P.sx * 5 * m + Math.sin(t * 0.45) * 1.3 - (1 - e) * 5 + via * 4);
      palle.forEach((i, k) => { const b = pa[k]; if (!b) return; const n = clamp(st.palla * 1.25 - k * 0.08), a = Math.sin(t * (0.62 + k * 0.13) + k * 2), salto = Math.sin(Math.min(1, n) * Math.PI) * H * 0.22 * (k ? 0.4 : 1); i.style.transform = `translate3d(${(b.x - b.d / 2 + P.sx * -34 * b.z * m + (1 - n) * (k ? W * 0.3 : -W * 0.42)).toFixed(1)}px, ${(b.y - b.d / 2 + P.sy * -22 * b.z * m + a * 12 * b.z - salto - via * H * (1.1 + b.z * 0.5)).toFixed(1)}px, 0) rotate(${(a * (k % 2 ? -9 : 7) + via * 220 + (1 - n) * -260 + P.sx * 6).toFixed(1)}deg)`; i.style.opacity = Math.min(1, n * 5); });
      h1.forEach((el, k) => { el.style.transform = `translateY(${(-118 * liscia(span(u, k * 0.1, 0.72 + k * 0.12)) + (1 - clamp(st.tit * 1.25 - k * 0.25)) * 118).toFixed(2)}%)`; }); h1[0].parentNode.parentNode.style.opacity = 1 - span(u, 0.62, 0.74); const o = clamp(st.tit * 2 - 1) * (1 - span(u, 0, 0.32)); opa(pp, o); opa(ba, o);
    } else { opa(apre, 0); palle.forEach((i) => { i.style.opacity = 0; }); posaR(st.rw || ra.w, 0, 0, 0, 0); }

    /* pellicola */
    const ff = Math.min(f * C, NF - 1); F.punta(ff); const entra = liscia(span(u, 0, 0.86)), vicino = s > T.fine - 0.5 ? span(s, T.fine - 0.5, T.fine) : 0, firma = [f.toFixed(3), entra.toFixed(3), W, H].join();
    if (firma !== st.firma || F.nuovo) {
      st.firma = firma; F.nuovo = false; palco.style.backgroundColor = col(GIO, NOT, notte); cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
      if (entra > 0) {
        const q = riquadro(f), a = Math.floor(ff), A = F.ha(a) || F.vicino(ff), B = F.ha(a + 1), m0 = ff > 32 ? 0.44 : 0.22, tt = span(ff - a, m0, 1 - m0) /* in discesa la camera corre: dissolvenza cortissima, niente immagini doppie */, dy = (1 - entra) * H * 1.02; cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
        if (A) { const due = B && F.ha(a) && tt > 0.01; cx.globalAlpha = due ? 1 - tt : 1; cx.drawImage(A, q.x, q.y + dy, q.w, q.h); if (due) { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = tt; cx.drawImage(B, q.x, q.y + dy, q.w, q.h); } }
        cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
        // alone dei fari
        if (f > 39.5) LAMPADE.forEach((p, i) => { const on = span(f, 40.2 + (i % 4 > 1 ? 1.2 : 0) + (i > 3 ? 2 : 0), 41.8 + (i % 4 > 1 ? 1.2 : 0) + (i > 3 ? 2 : 0)); if (!on) return; const [x, y, w] = proietta(p, f, q); if (w < 0.5) return; const r = clamp((q.h * 1.5) / w, 14, Math.min(H * 0.2, W * 0.2)); cx.globalCompositeOperation = 'lighter'; const gr = cx.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(255,250,232,${0.75 * on})`); gr.addColorStop(0.12, `rgba(210,228,255,${0.3 * on})`); gr.addColorStop(1, 'rgba(90,140,255,0)'); cx.fillStyle = gr; cx.fillRect(x - r, y - r, r * 2, r * 2); cx.globalCompositeOperation = 'source-over'; });
        // quote in metri
        QUOTE.forEach(([a0, b0, pA, pB, tx], i) => { const v = s < T.fatto + 0.12 ? span(c, a0, a0 + 0.05) * (1 - span(c, b0 - 0.02, b0)) * (a0 > 0.95 ? 1 - span(s, T.fatto, T.fatto + 0.12) : 1) * entra : 0, el = quote[i]; if (v <= 0) { opa(el, 0); return; } const f0 = Math.min(f, 39.9), A1 = proietta(pA, f0, q), B1 = proietta(pB, f0, q), mx = (A1[0] + B1[0]) / 2, my = (A1[1] + B1[1]) / 2 + dy, g1 = liscia(v), L = (P1) => [mx + (P1[0] - mx) * g1, my + (P1[1] + dy - my) * g1], a2 = L(A1), b2 = L(B1), an = Math.atan2(b2[1] - a2[1], b2[0] - a2[0]) + Math.PI / 2; cx.strokeStyle = '#0a1b3d'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(...a2); cx.lineTo(...b2); for (const e of [a2, b2]) { cx.moveTo(e[0] - Math.cos(an) * 8, e[1] - Math.sin(an) * 8); cx.lineTo(e[0] + Math.cos(an) * 8, e[1] + Math.sin(an) * 8); } cx.stroke(); opa(el, v); const lato = pA[2] !== pB[2]; el.style.transform = `translate(${Math.min(mx + (lato ? 12 : 0), W - (lato ? 66 : 40))}px, ${my + (lato && mx + 78 > W ? 44 : 0)}px) translate(${lato ? 0 : -50}%, -50%)`; });
      }
    }
    if (s < T.apre * 0.3 || s > T.fatto + 0.2) quote.forEach((e) => opa(e, 0));
    /* testi del cantiere */
    const vp = span(s, T.apre - 0.12, T.apre + 0.05) * (1 - span(s, T.sera - 0.25, T.sera)); opa(boxP, vp); boxP.style.color = notte > 0.45 ? '#fff' : ''; $('#campo-t').style.color = notte > 0.45 ? '#cfe2ff' : '';
    let n = -1; if (vp > 0) PASSI.forEach(([a], i) => { if (c >= a) n = i; }); if (n !== st.passo) { const giro = n > st.passo ? 1 : -1, v = passi[st.passo], w = passi[n]; st.passo = n; if (v) { gsap.killTweensOf(v.querySelectorAll('.r > span, p')); gsap.to(v.querySelector('.r > span'), { yPercent: -112 * giro, duration: 0.35, ease: 'power2.in' }); gsap.to(v.querySelector('p'), { opacity: 0, duration: 0.2, onComplete: () => { v.style.visibility = 'hidden'; } }); } if (w) { w.style.visibility = 'visible'; gsap.killTweensOf(w.querySelectorAll('.r > span, p')); gsap.fromTo(w.querySelector('.r > span'), { yPercent: 112 * giro }, { yPercent: 0, duration: 0.7, delay: v ? 0.18 : 0, ease: 'power4.out' }); gsap.fromTo(w.querySelector('p'), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.55, delay: v ? 0.3 : 0.1, ease: 'power3.out' }); } }
    /* colpo */
    const vg = span(s, T.dentro - 0.3, T.dentro - 0.02), usc = span(s, T.fine - 0.6, T.fine - 0.05); opa(colpo, vg * (1 - span(usc, 0, 0.4))); palco.classList.toggle('gioco', inGioco());
    if (vg > 0) {
      if (st.vola !== 1 && vg < 0.02) rimetti(); giocoQuadro(s > T.fine - 0.02 ? 0 : dt, liscia(vg));
      const mx = g.mira ? g.mira[0] / W : 0.6 + P.sx * 0.12, e = liscia(vg) * (1 - span(usc, 0, 0.4)), sw = st.swing, wR = mob ? W * 0.72 : Math.min(H * 0.7, W * 0.42), bx = W * (mob ? 0.77 : 0.755) + (mx - 0.5) * W * 0.18, by = H * (mob ? 0.84 : 0.88), [px, py] = proietta(PALLA, 63, qF());
      posaR(wR, lerp(bx, px + wR * 0.06, sw), lerp(by, py + H * 0.05, sw) + (1 - e) * H * 1.1 + Math.sin(t * 1.4) * 5, lerp(24 + (mx - 0.5) * 16, -14, sw), 1); disegnaR(lerp(9.5 - (mx - 0.5) * 6, 1, sw));
      // scorrendo oltre: la palla viene incontro da sola
      if (usc > 0 && g.stato !== 'risposta' && g.stato !== 'finita') { const k = usc ** 2.2, d = lerp(W * 0.05, Math.hypot(W, H) * 1.35, k); gx.globalAlpha = span(usc, 0, 0.15); if (grande.naturalWidth) gx.drawImage(grande, W * lerp(0.53, 0.5, usc) - d / 2, H * lerp(0.62, 0.5, usc) - d / 2, d, d); gx.globalAlpha = 1; }
    } else if (st.gv) gx.clearRect(0, 0, W, H); st.gv = vg > 0;
    opa(gia, Math.max(st.giallo, span(usc, 0.78, 0.98)));
    const scura = notte > 0.5 && usc < 0.8 && st.giallo < 0.5; if (st.sc !== scura) { st.sc = scura; testa.classList.toggle('scura', scura); }
  }

  ScrollTrigger.create({ trigger: viaggio, start: 'top top', end: 'bottom bottom', onUpdate: (e) => { st.s = e.progress * T.fine; }, onRefresh: (e) => { st.s = e.progress * T.fine; } });
  /* testata: dentro il palco resta, dopo compare solo risalendo */
  let y0 = 0; const te = () => { const y = scrollY, fuori = y > viaggio.offsetHeight - innerHeight * 0.7; if (Math.abs(y - y0) > 4) { testa.classList.toggle('via', fuori && y > y0 && !menu.classList.contains('on')); testa.classList.toggle('solida', fuori); y0 = y; } }; addEventListener('scroll', te, { passive: true }); te();
  let vista = true; new IntersectionObserver(([e]) => { vista = e.isIntersecting; }).observe(viaggio);

  Promise.all([document.fonts.ready, racc[7].decode().catch(() => {}), racc[4].decode().catch(() => {}), palle[0].decode().catch(() => {})]).then(() => {
    st.v = st.s; root.classList.remove('is-boot'); F.carica(); let t0 = performance.now(); quadro(0, 0.016);
    gsap.ticker.add(() => { const n = performance.now(), dt = Math.min(0.05, (n - t0) / 1000); t0 = n; if (vista && !document.hidden) quadro(n / 1000, dt); });
    // entrata: la racchetta arriva di slancio, colpisce e la palla salta al suo posto
    const tl = gsap.timeline(); tl.to(st, { ent: 1, duration: 1.05, ease: 'power3.out' }, 0).to(st, { swing: 1, duration: 0.12, yoyo: true, repeat: 1 }, 0.42).to(st, { palla: 1, duration: 1.25, ease: 'power2.out' }, 0.45).to(st, { tit: 1, duration: 1.1, ease: 'power3.out' }, 0.25);
    if (st.s > 0.1 || params.has('subito')) tl.progress(1);
  });
  if (location.hostname === '127.0.0.1') window.__Q = { st, T, g, colpisci, vai: (s) => { const y = (s / T.fine) * (viaggio.offsetHeight - innerHeight); lenis.scrollTo(y, { immediate: true, force: true }); st.s = st.v = s; } };
}
