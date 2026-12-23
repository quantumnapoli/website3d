// Terme di Fontescura: regia dello scroll, gesto della mano, percorsi e modulo dimostrativo.
import { creaVapore } from './vapore.js';

const { gsap, ScrollTrigger, Lenis } = window;
gsap.registerPlugin(ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const radice = document.documentElement;
const calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
const tel = matchMedia('(max-width: 900px)').matches;
const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const liscio = (a, b, x) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const misto = (a, b, t) => a + (b - a) * t;


// ---------- inquadrature: punto del video [x, y], ingrandimento, dove cade sullo schermo [x, y] ----------
const Q = (d, t) => (tel ? t : d);
const SCENE = {
  inizio: { base: 0, g: Q([.5, .5, 1, .5, .5], [.5, .64, 1, .5, .64]), n: Q([.5, .5, 1, .5, .5], [.5, .64, 1, .5, .64]), dens: Q(.46, .30), neve: 1, mano: 1, cov: [.86, .905, .935] },
  esterna: { base: 0, g: Q([.565, .84, 1.5, .64, .82], [.53, .82, 1.12, .52, .84]), n: Q([.5, .66, 1.25, .62, .66], [.5, .7, 1.05, .5, .74]), dens: Q(.26, .22), neve: .5, mano: 1, cov: [.84, .895, .93] },
  stelle: { base: 1, g: Q([.5, .5, 1.1, .5, .5], [.5, .5, 1, .5, .5]), n: Q([.52, .64, 1.12, .62, .70], [.5, .62, 1.0, .5, .64]), dens: .42, neve: 0, mano: 1, cov: [.10, .235, .285] },
  gradini: { base: 1, g: Q([.5, .5, 1.1, .5, .5], [.5, .5, 1, .5, .5]), n: Q([.56, .84, 1.75, .62, .70], [.66, .84, 1.4, .62, .80]), dens: .5, neve: 0, mano: 1, cov: [.13, .36, .41] },
  fredda: { base: 0, g: Q([.50, .25, 1.55, .60, .42], [.42, .24, 1.3, .55, .66]), n: Q([.5, .5, 1, .5, .5], [.5, .5, 1, .5, .5]), dens: .10, neve: 1, mano: 1, cov: [.80, .87, .925] },
  finlandese: { base: 1, g: [.5, .5, 1, .5, .5], n: [.5, .5, 1, .5, .5], dens: .10, neve: 0, mano: 0, caldo: 1, legno: 1, cov: [.47, .30, .19] },
  biosauna: { base: 1, g: [.5, .5, 1, .5, .5], n: [.5, .5, 1, .5, .5], dens: 1.0, neve: 0, mano: 0, caldo: .8, legno: .8, cov: [.50, .38, .29] },
  vapore: { base: 1, g: Q([.5, .5, 1.1, .5, .5], [.5, .5, 1, .5, .5]), n: Q([.50, .86, 2.3, .66, .60], [.55, .84, 1.7, .5, .72]), dens: 2.5, neve: 0, mano: 0, nebbia: 1.7, cov: [.42, .60, .63] },
  massaggi: { base: 0, g: [.565, .735, 1, .5, .5], n: Q([.5, .7, 1, .5, .5], [.5, .7, 1, .5, .5]), dens: .14, neve: 0, mano: .9, finestra: 1, alt: Q(.56, .42), cov: [.86, .905, .93] },
  bordo: { base: 1, g: [.5, .5, 1, .5, .5], n: Q([.54, .69, 1, .5, .5], [.6, .76, 1, .5, .5]), dens: .16, neve: 0, mano: .6, finestra: 1, alt: Q(.62, .46), cov: [.86, .905, .93] },
  prenota: { base: 1, g: Q([.5, .5, 1, .5, .5], [.5, .5, 1, .5, .5]), n: Q([.5, .5, 1, .5, .5], [.5, .5, 1, .5, .5]), dens: .5, neve: 0, mano: 1, cov: [.10, .235, .285] },
};
const CHIARO = [.868, .906, .930], SERA = [.043, .165, .205];

// ---------- avvio ----------
const tela = $('#gl');
let V = null;
try { V = creaVapore(tela, { mobile: tel }); } catch (e) { V = null; }
if (!V) { radice.classList.add('no-webgl'); tela.style.display = 'none'; }

const lenis = calma || !Lenis ? null : new Lenis({ lerp: .1, smoothWheel: true });
if (lenis) { lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); lenis.stop(); }
const vai = (y) => (lenis ? lenis.scrollTo(y, { duration: 1.6, force: true }) : scrollTo({ top: y, behavior: 'auto' }));

// ---------- video ----------
const film = {};
function preparaFilm(nome, file) {
  const v = document.createElement('video');
  Object.assign(v, { muted: true, playsInline: true, preload: 'auto', loop: false, src: `media/${file}${tel ? '-mobile' : ''}.mp4` });
  v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
  v.playbackRate = .75; v.defaultPlaybackRate = .75;
  const poster = new Image(); poster.src = `media/${file}${tel ? '-mobile' : ''}-poster.jpg`;
  const pronto = new Promise((ok) => { const fine = () => { if (V) V.carica(nome, poster); ok(); }; if (poster.complete && poster.naturalWidth) fine(); else { poster.onload = fine; poster.onerror = ok; } });
  film[nome] = { v, pronto, ultimo: -1, cambio: 0 };
  return pronto;
}
function aggiornaFilm(nome, serve, dt, scrub) {
  const o = film[nome], v = o.v; if (!V) return;
  const F = V.F[nome];
  if (!serve || calma) { if (!v.paused) v.pause(); return; }
  if (F.mix > 0) F.mix = Math.max(0, F.mix - dt / 1.6);
  if (v.readyState < 2) { if (v.paused && !o.chiesto) { o.chiesto = true; v.play().catch(() => {}); } return; }
  if (scrub != null) {                       // lo scroll muove il video
    if (!v.paused) v.pause();
    if (!v.seeking && Math.abs(v.currentTime - scrub) > 1 / 25) v.currentTime = scrub;
  } else if (v.paused && !v.ended) { v.playbackRate = .75; v.play().catch(() => {}); }
  const D = v.duration || 7;
  if (scrub == null && (v.ended || v.currentTime > D - .08) && !v.seeking) {   // giro invisibile: l'ultimo fotogramma sfuma nel primo
    V.carica(nome, v, 1); F.mix = 1; v.currentTime = 0; v.play().catch(() => {}); return;
  }
  if (!v.seeking && Math.abs(v.currentTime - o.ultimo) > .02) { o.ultimo = v.currentTime; V.carica(nome, v, 0); }
}

// ---------- misure ----------
let W = innerWidth, H = innerHeight, tappe = [], banco = [0, 0], finestre = [], fineInizio = 1;
const sezInizio = $('#inizio'), elBanco = $('#banco'), testi = $$('.inizio [data-testo], .palco [data-testo], .prenota [data-testo]');
const alto = (el) => { let y = 0; while (el) { y += el.offsetTop; el = el.offsetParent; } return y; };
function misura() {
  W = innerWidth; const h = tela.clientHeight || innerHeight; H = innerHeight;
  if (V) V.misura(W, h);
  const pis = $('#piscine'), sau = $('#saune');
  const ordine = [['inizio']];
  const passi = (sez, nomi) => { const T = alto(sez), k = (sez.offsetHeight - H) / (nomi.length - 1); nomi.forEach((n, i) => ordine.push([n, i === 0 ? T - H * .5 : T + (i - .5) * k, sez, i, T + i * k])); };
  passi(pis, ['esterna', 'stelle', 'gradini', 'fredda']); passi(sau, ['finlandese', 'biosauna', 'vapore']);
  tappe = ordine; fineInizio = sezInizio.offsetHeight - H;
  const b = alto(elBanco); banco = [b, b + elBanco.offsetHeight];
  finestre = $$('.finestra').map((e) => ({ e, scena: e.dataset.finestra === 'gradini' ? 'bordo' : 'massaggi', y: alto(e), h: e.offsetHeight, x: e.getBoundingClientRect().left, w: e.offsetWidth }));
}

// ---------- la mano ----------
const mano = { x: .5, y: .5, px: .5, py: .5, vx: 0, vy: 0, viva: 0, usata: false, ultima: -99 };
const auto = { x: .2, y: .74, px: .2, py: .74, attiva: true };
let tempo = 0, spazzata = null, capovolto = false, inverti = false;
const tocca = (x, y, salto) => {
  mano.x = x / W; mano.y = y / (tela.clientHeight || H);
  if (salto || tempo - mano.ultima > .4) { mano.px = mano.x; mano.py = mano.y; }
  mano.ultima = tempo;
};
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') tocca(e.clientX, e.clientY); }, { passive: true });
addEventListener('touchstart', (e) => { const t = e.touches[0]; tocca(t.clientX, t.clientY, true); }, { passive: true });
addEventListener('touchmove', (e) => { const t = e.touches[0]; tocca(t.clientX, t.clientY); }, { passive: true });

// fruscio dell'acqua mentre si apre il vapore
let acqua = null, volAcqua = 0;
function suona(forza, dt) {
  const on = $('.w3d-snd.is-on');
  const meta = on ? forza : 0;
  if (!acqua && meta > .1) { acqua = new Audio('media/sfx-acqua.mp3'); acqua.loop = true; acqua.volume = 0; }
  if (!acqua) return;
  volAcqua += (meta * .34 - volAcqua) * (1 - Math.exp(-dt * (meta > volAcqua ? 4 : 1.1)));
  acqua.volume = lim(volAcqua);
  if (volAcqua > .012 && acqua.paused && on) acqua.play().catch(() => {}); else if (volAcqua < .008 && !acqua.paused) acqua.pause();
}

const bottone = $('#cambia');
function scriviStato() {
  bottone.setAttribute('aria-pressed', String(capovolto));
  $('#cambiaTesto').textContent = capovolto ? 'Guarda di giorno' : 'Guarda di notte';
  $('#gestoSotto').textContent = capovolto ? ": sotto c'è il giorno." : ": sotto c'è la notte.";
  radice.classList.toggle('notte', capovolto);
}
bottone.addEventListener('click', () => {
  if (spazzata) return;
  mano.usata = true;
  if (!V || calma) { capovolto = !capovolto; inverti = !!V; scriviStato(); return; }
  spazzata = { t: 0, d: 2.0 };
});

// ---------- gocce ----------
const gocce = $$('.goccia').map((el, i) => ({ el, i, z: [1, .55, .8][i], x: 0, y: 0, r: 0 }));
const VA = tel ? 9 / 16 : 16 / 9;
const vediGoccia = Q([[.40, .655, .30], [.86, .80, .24], [.50, .24, .24]], [[.45, .70, .24], [.22, .56, .17], [.36, .22, .20]]);
const buf = { gocce: new Float32Array(12), gocceR: new Float32Array(12), gocceK: new Float32Array([1, 2, 0]), rg: [0, 0, 1, 1], rn: [0, 0, 1, 1], fin: [0, 0, 1, 1], testo: [0, 0, 0, 0], testo2: [-9e4, -9e4, -8e4, -8e4], cov: [.86, .9, .93], bloCol: CHIARO.slice(), blo: [9e4, 9e4] };
vediGoccia.forEach(([x, y, h], i) => buf.gocceR.set([x, y, h / VA, h], i * 4));

function rettangolo([cx, cy, z, fx, fy], out, zz, dx, dy, Hs) {
  const sa = W / Hs, Z = z * zz * 1.03; const w = sa > VA ? 1 / Z : sa / VA / Z, h = sa > VA ? VA / sa / Z : 1 / Z;
  out[0] = lim(cx - fx * w + dx, 0, 1 - w); out[1] = lim(cy - fy * h + dy, 0, 1 - h); out[2] = w; out[3] = h;
}
function rettFinestra([cx, cy], fin, out, Hs, alt) {   // il soggetto cade al centro della finestra
  const h = alt * Hs / (fin[3] * 2), w = h * (W / Hs) / VA;
  out[0] = cx - (fin[0] / W) * w; out[1] = cy - (fin[1] / Hs) * h; out[2] = w; out[3] = h;
}

// ---------- fotogramma ----------
const par = { x: 0, y: 0 }; let copriAvvio = 1, sera = 0, seraMeta = 0, scenaOra = null, pulisci = 0, soloCalcolo = false, pesanti = 0, leggeri = 0, saltato = false;
const testa = $('#testa'), scelte = $$('.scelta');
let yPrima = 0;
function fotogramma(t, dt) {
  tempo = t; const y = scrollY, Hs = tela.clientHeight || H;
  // quale scena, e quanto vapore la copre
  let i = 0; while (i < tappe.length - 1 && y >= tappe[i + 1][1]) i++;
  let nome = tappe[i][0], copri = 0, cov = SCENE[nome].cov;
  const dist = (b) => Math.abs(y - b) / H;
  const prox = tappe[i + 1], qui = tappe[i];
  const LARGO = .31;
  let vic = null, dv = 9;
  if (prox && dist(prox[1]) < dv) { dv = dist(prox[1]); vic = [qui[0], prox[0], prox[1]]; }
  if (i > 0 && dist(qui[1]) < dv) { dv = dist(qui[1]); vic = [tappe[i - 1][0], qui[0], qui[1]]; }
  if (vic && dv < LARGO) { copri = 1 - liscio(.02, LARGO, dv); const k = lim(.5 + (y - vic[2]) / H / (LARGO * 2)); cov = SCENE[vic[0]].cov.map((c, j) => misto(c, SCENE[vic[1]].cov[j], k)); }
  const fuori = copri;
  // capitoli chiari: la scena sotto cambia quando il banco copre tutto
  let finA = 0;
  if (y > banco[0] + H * .15) {
    const m0 = finestre[0], m1 = finestre[1], meta = (m0.y + m0.h + m1.y) / 2 - H / 2;
    if (y > banco[1] - H * 1.12) nome = 'prenota'; else { nome = y < meta ? 'massaggi' : 'bordo'; }
    const f = nome === 'bordo' ? m1 : m0;
    if (SCENE[nome].finestra && f.y + f.h * 1.3 > y - H * .1 && f.y - f.h * .3 < y + H * 1.1) { finA = 1; buf.fin = [f.x + f.w / 2 - (tel ? 0 : f.w * .04), f.y + f.h * (nome === 'bordo' && !tel ? .56 : .5) - y, f.w * (tel ? .60 : .62), f.h * (nome === 'bordo' ? .55 : .62)]; }
  }
  const S = SCENE[nome];
  if (nome !== scenaOra) { scenaOra = nome; pulisci = .4; } pulisci -= dt;
  const notte = nome === 'inizio' ? (capovolto ? 1 - S.base : S.base) : S.base;
  const pIn = lim(y / Math.max(1, fineInizio));

  // testi dei passi
  for (const el of testi) {
    const sez = el.closest('.palco'); let op = 1, su = 0;
    if (sez) { const j = $$2(sez).indexOf(el), tp = tappe.findIndex((q) => q[2] === sez && q[3] === j), a = tappe[tp][1], z = tappe[tp + 1] ? tappe[tp + 1][1] : 1e9; op = liscio(.16, .30, (y - a) / H) * liscio(.16, .30, (z - y) / H); su = (1 - liscio(.1, .36, (y - a) / H)) * 46 - (1 - liscio(.1, .36, (z - y) / H)) * 46; }
    else if (el.classList.contains('inizio__testo')) { op = 1 - liscio(.42, .95, pIn); su = -pIn * 70; }
    if (el._op !== op) { el._op = op; el.style.opacity = op.toFixed(3); el.style.visibility = op < .01 ? 'hidden' : ''; if (!calma) el.style.transform = `translate3d(0,${su.toFixed(1)}px,0)`; }
  }
  // dove cade il testo: lì, e solo lì, la scena si scurisce
  let att = null; for (const el of testi) if (!el.closest('.palco') ? true : el._op > .02) { const r = el.getBoundingClientRect(); if (r.bottom > -50 && r.top < H + 50 && (!att || (el._op ?? 1) > att[1])) att = [r, el._op ?? 1]; }
  if (att) { const r = att[0], b = buf.testo, m = [r.left, r.top, r.right, r.bottom]; for (let q = 0; q < 4; q++) b[q] = m[q]; } else buf.testo = [-9e4, -9e4, -8e4, -8e4];

  const op2 = 1 - liscio(.5, .95, pIn);
  if (gestoEl._o !== op2) { gestoEl._o = op2; gestoEl.style.opacity = op2; gestoEl.style.visibility = op2 < .02 ? 'hidden' : ''; gocceEl.style.opacity = op2; gocceEl.style.visibility = op2 < .02 ? 'hidden' : ''; }
  scelte.forEach((n) => { const sez = n.closest('.palco'); const att2 = tappe[i][2] === sez ? tappe[i][3] : -1; if (n._a !== att2) { n._a = att2; $$('button', n).forEach((b, j) => b.setAttribute('aria-current', String(j === att2))); } });

  const lista = tappe[i][2] && $('.scelta', tappe[i][2]);
  if (lista) { const q = lista.getBoundingClientRect(); buf.testo2 = [q.left, q.top + 10, q.right, q.bottom - 10]; } else if (op2 > .02) { const q = gestoEl.getBoundingClientRect(); buf.testo2 = [q.left + 20, q.top + 14, q.right, q.bottom]; } else buf.testo2 = [-9e4, -9e4, -8e4, -8e4];

  // testata
  const sulBanco = y + 40 > banco[0] + H * .12 && y + 40 < banco[1] - H * .05, inPrenota = y + 40 >= banco[1] - H * .05;
  if (Math.abs(y - yPrima) > 6) { testa.classList.toggle('via', y > yPrima && y > 120 && !testa.classList.contains('aperto')); yPrima = y; }
  radice.classList.toggle('lettura', tel && (sulBanco || (inPrenota && y < document.body.scrollHeight - H * 1.05)) && testa.classList.contains('via'));
  testa.classList.toggle('scura', sulBanco); testa.classList.toggle('piena', inPrenota); testa.classList.toggle('sera', seraMeta > .5);

  if (!V) { radice.classList.toggle('notte', notte > .5); radice.classList.toggle('legno', !!S.legno); return; }
  sera += (seraMeta - sera) * (1 - Math.exp(-dt * 2.6));
  for (let q = 0; q < 3; q++) buf.bloCol[q] = misto(CHIARO[q], SERA[q], sera);

  // mani
  const mani = []; const R = tel ? .092 : .135; let forza = 0;
  if (mano.ultima > -9) {
    const dx = (mano.x - mano.px) * W / Hs, dy = mano.y - mano.py, vel = Math.hypot(dx, dy) / Math.max(dt, .008);
    mano.vx = misto(mano.vx, lim(dx / dt, -2.2, 2.2), .5); mano.vy = misto(mano.vy, lim(dy / dt, -2.2, 2.2), .5);
    const w = lim(vel / .9); if (vel > .02) { mani.push({ x: mano.x, y: mano.y, vx: mano.vx, vy: mano.vy, raggio: R, apri: w * 11, spingi: .55 * w }); forza = w; if (w > .25 && nome === 'inizio') mano.usata = true; }
    mano.px = mano.x; mano.py = mano.y;
  }
  if (spazzata) {
    spazzata.t += dt; const p = lim(spazzata.t / spazzata.d), e = p * p * (3 - 2 * p);
    const sx = .5 + Math.sin(e * Math.PI * 5 - Math.PI / 2) * .56, sy = 1.02 - e * 1.02;
    if (spazzata.px != null) mani[0] = { x: sx, y: sy, vx: lim((sx - spazzata.px) * W / Hs / dt, -2, 2), vy: lim((sy - spazzata.py) / dt, -1, 1), raggio: .27, apri: 16, spingi: .6 };
    spazzata.px = sx; spazzata.py = sy; forza = 1;
    if (p >= 1) { spazzata = null; capovolto = !capovolto; inverti = true; scriviStato(); }
  } else if (nome === 'inizio' && !calma && pIn < .6 && (!mano.usata || t - mano.ultima > 14)) {
    // finché nessuno prova, l'aria apre da sola uno squarcio sulla piscina notturna
    const c = Q([.20, .80, .20, .07], [.46, .645, .42, .05]); const a = t * 1.25;
    const ax = c[0] + Math.sin(a) * c[2], ay = c[1] + Math.sin(a * 1.9 + .6) * c[3];
    mani.push({ x: ax, y: ay, vx: lim((ax - auto.px) * W / Hs / dt, -.6, .6), vy: lim((ay - auto.py) / dt, -.4, .4), raggio: tel ? .088 : .16, apri: 3.4, spingi: .05 });
    auto.px = ax; auto.py = ay;
  }
  suona(forza * S.mano, dt);

  // passo della simulazione; quando il vapore è un muro fermo si risparmia
  const muro = y > banco[0] + H * .2 && y < banco[1] - H * 1.2 && !finA;
  saltato = muro && !saltato && !mani.length;
  if (saltato) return;
  V.passo(Math.min(dt, .034), t, { mani, densita: S.dens, inverti, chiudi: copri > .5 || pulisci > 0 ? 40 : 1, giri: tel ? 7 : 10 }); inverti = false;

  // camera
  par.x += ((mano.ultima > -9 ? mano.x - .5 : 0) - par.x) * .05; par.y += ((mano.ultima > -9 ? mano.y - .5 : 0) - par.y) * .05;
  const px = calma ? 0 : par.x * .018, py = calma ? 0 : par.y * .014;
  if (S.finestra) { rettFinestra(S.g, buf.fin, buf.rg, Hs, S.alt); rettFinestra(S.n, buf.fin, buf.rn, Hs, S.alt); }
  else {
    let zz = 1; if (nome === 'inizio') zz = 1 + liscio(0, 1.4, pIn * 1.2) * .5; else if (qui[4] != null && nome === qui[0]) zz = 1.05 - lim((y - qui[4]) / H, -.6, .6) * -.07;
    const g = nome === 'inizio' ? [misto(.5, .56, pIn), misto(S.g[1], .72, pIn), 1, misto(.5, .56, pIn), misto(S.g[1], .72, pIn)] : S.g;
    rettangolo(g, buf.rg, calma ? 1 : zz, px, py, Hs); rettangolo(S.n, buf.rn, calma ? 1 : zz, px, py, Hs);
  }
  // gocce: galleggiano a profondità diverse
  for (const G of gocce) {
    const a = nome === 'inizio' ? op2 : 0; const dx = calma ? 0 : Math.sin(t * .5 * G.z + G.i * 2) * 9 - par.x * 74 * G.z, dy = calma ? 0 : Math.sin(t * .72 + G.i * 1.7) * 11 - par.y * 54 * G.z - pIn * 220 * G.z;
    if (a > 0) G.el.style.transform = `translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0)`;
    buf.gocce.set([G.x + dx, G.y + dy, G.r, a], G.i * 4);
  }
  // un video si aggiorna solo se si vede
  const vedeSotto = !S.legno && S.mano > 0 && (nome === 'inizio' ? true : t - mano.ultima < 12);
  const tuttoCoperto = muro;
  let scrub = null;
  if (nome === 'inizio' && pIn > .03) { if (inizioT == null) inizioT = film.giorno.v.currentTime; const D = (film.giorno.v.duration || 7) - .1; const q = (inizioT + pIn * 5) % (2 * D); scrub = q > D ? 2 * D - q : q; } else inizioT = null;
  aggiornaFilm('giorno', !tuttoCoperto && (notte < .5 || vedeSotto), dt, scrub);
  aggiornaFilm('notte', !tuttoCoperto && ((notte > .5 && !S.legno) || vedeSotto), dt, null);

  if (!soloCalcolo) V.disegna({ ...buf, t, notte, copri: Math.max(fuori, copriAvvio), caldo: S.caldo || 0, legno: S.legno || 0, nebbia: S.nebbia || 0, forza2: nome === 'inizio' ? .5 : .66, neve: calma ? 0 : S.neve * (1 - copri), va: VA, finA, mano: S.mano, cov, blo: [banco[0] - y, banco[1] - y] });
}
let inizioT = null;
const gestoEl = $('#gesto'), gocceEl = $('#gocce');
const memo = new Map(); const $$2 = (sez) => { if (!memo.has(sez)) memo.set(sez, $$('.passo', sez)); return memo.get(sez); };

function misuraGocce() { for (const G of gocce) { G.el.style.transform = 'none'; const r = G.el.getBoundingClientRect(), f = G.el.closest('.fermo').getBoundingClientRect(); G.x = r.left + r.width / 2; G.y = r.top - f.top + r.height / 2; G.r = r.width / 2; } }

// ---------- percorsi ----------
const PERCORSI = {
  mezza: [['Doccia calda', 5, 36], ['Piscina esterna', 20, 36], ['Bagno di vapore', 10, 45], ['Vasca fredda', 1, 16], ['Riposo', 20, 24], ['Vasca con i gradini', 20, 33], ['Riposo', 20, 24]],
  intera: [['Doccia calda', 5, 36], ['Vasca con i gradini', 20, 33], ['Biosauna', 15, 60], ['Vasca fredda', 1, 16], ['Pausa pranzo', 60, 24], ['Massaggio', 50, 28], ['Piscina esterna', 20, 36], ['Sauna finlandese', 10, 85], ['Riposo', 30, 24]],
  sera: [['Doccia calda', 5, 36], ['Biosauna', 15, 60], ['Vasca fredda', 1, 16], ['Riposo', 15, 24], ['Piscina sotto le stelle', 20, 37], ['Bagno di vapore', 10, 45], ['Tisana e riposo', 20, 24]],
};
const N = 180, linea = $('#curvaLinea'), area = $('#curvaArea'), punti = $('#punti');
const yDi = (g) => 282 - ((g - 12) / 78) ** .72 * 250;
function campiona(p) {
  const n = p.length, ys = p.map((s) => yDi(s[2])), out = new Float32Array(N);
  for (let k = 0; k < N; k++) { const x = lim(k / (N - 1) * n - .5, 0, n - 1), a = Math.floor(x), b = Math.min(n - 1, a + 1); out[k] = misto(ys[a], ys[b], liscio(.14, .86, x - a)); }
  return out;
}
let entrata = null;
const forma = { v: campiona(PERCORSI.mezza), da: null, a: null, k: 1 };
function tracciaCurva() { let d = ''; for (let k = 0; k < N; k++) d += `${k ? 'L' : 'M'}${(k / (N - 1) * 1000).toFixed(1)} ${forma.v[k].toFixed(1)}`; linea.setAttribute('d', d); area.setAttribute('d', `${d}L1000 300L0 300Z`); }
function percorso(id, subito) {
  const p = PERCORSI[id];
  $$('.tempi button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.p === id)));
  $('#tappe').innerHTML = p.map((s) => `<li><b>${s[0]}</b><span>${s[1]} min</span></li>`).join('');
  while (punti.children.length < p.length) punti.appendChild(document.createElement('span'));
  while (punti.children.length > p.length) punti.lastChild.remove();
  p.forEach((s, i) => { const e = punti.children[i]; e.textContent = `${s[2]}°`; e.style.left = `${(i + .5) / p.length * 100}%`; e.style.top = `${yDi(s[2]) / 3}%`; });
  const min = p.reduce((a, s) => a + s[1], 0), h = Math.floor(min / 60), m = min % 60;
  $('#totale').textContent = `In tutto ${h === 1 ? "un'ora" : `${h} ore`}${m ? ` e ${m} minuti` : ''} di soste, spostamenti esclusi. Il resto è tempo libero. Tempi e temperature di esempio.`;
  elBanco.classList.toggle('sera', id === 'sera'); seraMeta = id === 'sera' ? 1 : 0;
  const da = forma.v.slice(), a = campiona(p);
  gsap.killTweensOf(forma); if (entrata) entrata.kill(); entrata = subito ? null : { kill() {} }; forma.k = 0;
  if (subito || calma) { forma.v = a; tracciaCurva(); return; }
  gsap.to(forma, { k: 1, duration: .95, ease: 'power3.inOut', onUpdate() { for (let k = 0; k < N; k++) forma.v[k] = misto(da[k], a[k], forma.k); tracciaCurva(); } });
  const r = $(`input[name=tempo][value^="${{ mezza: 'Mezza', intera: 'Giornata', sera: 'Sera' }[id]}"]`); if (r) r.checked = true;
}
$$('.tempi button').forEach((b) => b.addEventListener('click', () => { percorso(b.dataset.p); setTimeout(() => { misura(); ScrollTrigger.refresh(); }, 60); }));

// ---------- trattamenti e modulo ----------
const scelti = new Set();
function scriviScelti() { $('#scelti').innerHTML = scelti.size ? `${[...scelti].join(', ')}. <a href="#massaggi">Modifica</a>` : 'Nessuno, per ora. <a href="#massaggi">Guarda l\'elenco</a>'; }
$$('#listino button').forEach((b) => b.addEventListener('click', () => { const t = b.dataset.t, on = !scelti.has(t); if (on) scelti.add(t); else scelti.delete(t); b.setAttribute('aria-pressed', String(on)); scriviScelti(); }));
const modulo = $('#modulo'), riep = $('#riepilogo'); let persone = 2;
const oggi = new Date(); modulo.giorno.min = `${oggi.getFullYear()}-${String(oggi.getMonth() + 1).padStart(2, '0')}-${String(oggi.getDate()).padStart(2, '0')}`;
$$('.conta button').forEach((b) => b.addEventListener('click', () => { persone = lim(persone + +b.dataset.d, 1, 8); $('#persone').textContent = persone; }));
modulo.addEventListener('submit', (e) => {
  e.preventDefault(); const g = modulo.giorno.value, err = $('#errore');
  if (!g || g < modulo.giorno.min) { err.textContent = g ? 'Scegli un giorno da oggi in poi.' : 'Scegli il giorno in cui vuoi venire.'; modulo.giorno.setAttribute('aria-invalid', 'true'); modulo.giorno.focus(); return; }
  err.textContent = ''; modulo.giorno.removeAttribute('aria-invalid');
  const data = new Date(`${g}T12:00`).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const righe = [['Giorno', data], ['Durata', new FormData(modulo).get('tempo')], ['Persone', persone], ['Trattamenti', scelti.size ? [...scelti].join(', ') : 'Nessuno']];
  const dl = $('#riepilogoDati'); dl.textContent = '';
  righe.forEach(([a, b]) => { const d = document.createElement('div'), x = document.createElement('dt'), z = document.createElement('dd'); x.textContent = a; z.textContent = b; d.append(x, z); dl.append(d); });
  modulo.hidden = true; modulo.style.display = 'none'; riep.hidden = false; riep.focus({ preventScroll: true });
});
$('#modifica').addEventListener('click', () => { riep.hidden = true; modulo.hidden = false; modulo.style.display = ''; modulo.giorno.focus({ preventScroll: true }); });

// ---------- menu e ancore ----------
const apri = $('#apriMenu');
const menu = (on) => { testa.classList.toggle('aperto', on); apri.setAttribute('aria-expanded', String(on)); if (lenis) on ? lenis.stop() : lenis.start(); };
apri.addEventListener('click', () => menu(!testa.classList.contains('aperto')));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && testa.classList.contains('aperto')) { menu(false); apri.focus(); } });
function meta(id, passo) {
  const el = document.getElementById(id); if (!el) return 0;
  if (el.classList.contains('palco')) return tappe.find((q) => q[2] === el && q[3] === (passo || 0))[4];
  if (id === 'massaggi') return alto(el) - H * .13;
  if (id === 'percorsi' || id === 'prima') return alto(el) + parseFloat(getComputedStyle(el).paddingTop) - H * .13;
  return alto(el);
}
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (!a) return; e.preventDefault(); if (testa.classList.contains('aperto')) menu(false); const id = a.hash.slice(1); vai(meta(id, +a.dataset.passo || 0)); if (a.classList.contains('salta')) $('.scelta button').focus({ preventScroll: true }); });
$$('.scelta button').forEach((b) => b.addEventListener('click', () => vai(meta(b.closest('.palco').id, +b.dataset.vai))));

// ---------- via ----------
tracciaCurva(); percorso('mezza', true); scriviScelti();
const barra = $('#attesaBarra'); let fatti = 0;
const cose = [document.fonts.ready, preparaFilm('giorno', 'hero'), preparaFilm('notte', 'notte'), ...(V && !calma ? ['giorno', 'notte'].map((n) => new Promise((ok) => { const v = film[n].v; v.addEventListener('loadeddata', ok, { once: true }); v.addEventListener('error', ok, { once: true }); v.load(); })) : [])];
cose.forEach((p) => Promise.resolve(p).then(() => { fatti++; barra.style.transform = `scaleX(${fatti / cose.length})`; }));
Promise.race([Promise.all(cose), new Promise((r) => setTimeout(r, 5000))]).then(() => {
  misura(); misuraGocce(); scriviStato();
  let prima = performance.now(), t = 0;
  const giro = () => {
    const ora = performance.now(), vero = (ora - prima) / 1000, dt = Math.min(Math.max(vero, .001), .05); prima = ora;
    if (document.hidden) return;
    t += dt; fotogramma(t, dt);
    // se il computer fatica si abbassa la risoluzione del vapore, non la fluidità
    if (V && t > 4) { if (vero > .026) pesanti++; else leggeri++; if (pesanti + leggeri > 90) { if (pesanti > 45 && V.scala > .56) V.setScala(V.scala - .15); pesanti = leggeri = 0; } }
  };
  if (V) V.setScala(Math.min(devicePixelRatio || 1, tel ? 1.25 : 1.1));
  giro(); gsap.ticker.add(giro);
  window.fontescura = { avanza(n = 60, muto = false) { for (let k = 0; k < n; k++) { soloCalcolo = muto || k < n - 1; t += .033; fotogramma(t, .033); } soloCalcolo = false; } };
  radice.classList.add('pronto', 'is-ready'); if (lenis) lenis.start();
  const c = { k: 1 }; gsap.to(c, { k: 0, duration: calma ? .01 : 2.6, delay: .25, ease: 'power1.inOut', onUpdate() { copriAvvio = c.k; } });
  if (!calma) {
    gsap.from('h1', { y: 34, opacity: 0, duration: 1.5, delay: .7, ease: 'power3.out' });
    gsap.from('.gesto > *', { y: 20, opacity: 0, duration: 1.1, delay: 1.6, stagger: .12, ease: 'power3.out' });
    gsap.from('.goccia span', { opacity: 0, duration: 1.2, delay: 1.7, stagger: .15 });
    $$('.massaggi__capo, .listino li, .percorsi__capo, .prima__col, .prima__salute, .prima > h2').forEach((el) => gsap.from(el, { y: 44, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' } }));
    const L = linea; ScrollTrigger.create({ trigger: '#curva', start: 'top 82%', once: true, onEnter() { const v = campiona(PERCORSI.mezza), piatto = yDi(24), k = { x: 0 }; if (entrata) return; entrata = gsap.to(k, { x: 1, duration: 1.6, ease: 'power3.inOut', onUpdate() { for (let q = 0; q < N; q++) forma.v[q] = misto(piatto, v[q], liscio(q / N * .7, q / N * .7 + .3, k.x)); tracciaCurva(); } }); } });
  }
  ScrollTrigger.refresh();
  setTimeout(misura, 400);
  if (location.hash && document.getElementById(location.hash.slice(1))) setTimeout(() => (lenis ? lenis.scrollTo(meta(location.hash.slice(1)), { immediate: true, force: true }) : scrollTo(0, meta(location.hash.slice(1)))), 60);
});
let larg = innerWidth;
addEventListener('resize', () => { if (tel && innerWidth === larg) return; larg = innerWidth; misura(); misuraGocce(); });
