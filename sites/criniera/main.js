import { gsap, ScrollTrigger, reducedMotion, clamp, lerp, span, ease, smoothScroll, createPointer } from './_shared/engine/flat/index.js';
import { AND, FR, carica, pronta, tela, Falcata, disegna, ombra, fotogramma } from './cavallo.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const radice = document.documentElement, calma = reducedMotion; radice.classList.remove('is-boot'); if (calma) radice.classList.add('calma');
const lenis = smoothScroll(), punt = createPointer({ smooth: 0.06 });
const mob = () => window.innerWidth <= 860;
const FERRO = '<svg viewBox="0 0 40 44"><path d="M7 41V20a13 13 0 0 1 26 0v21"/></svg>';
const visto = (el, m = '0px') => { const o = { si: false }; new IntersectionObserver((e) => { o.si = e[e.length - 1].isIntersecting; }, { rootMargin: m }).observe(el); return o; };

/* ---------- La corsa ---------- */
const COL = [ // cielo, colline, campo lontano, sabbia, ombra
  ['#f2602e', '#ea5423', '#f57646', '#fb9365', '#a53208'],
  ['#35b4c4', '#28a5b6', '#57c4d1', '#86d8e0', '#0f6675'],
  ['#f9bf2c', '#f3b118', '#fbcb52', '#fdda80', '#a86c02'],
];
const T = tela($('#pista')), fal = new Falcata(), corsa = $('#corsa'), nastro = $('#nastro'), lettere = $$('.nome b', nastro), corsaV = visto(corsa, '80px');
$$('.tempi').forEach((t) => { t.innerHTML = `<i>${FERRO}</i><i>${FERRO}</i><i>${FERRO}</i><i>${FERRO}</i>`; });
const tempi = $$('.and').map((p) => $$('.tempi i', p));
let pCorsa = 0, pos = 0, zona = 1, mano = 0, vScroll = 0, entrata = { x: calma ? 0 : -1 }, inerzia = 0;

const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const zolle = Array.from({ length: 90 }, () => ({ x: rnd(), z: Math.pow(rnd(), 0.8), r: 0.5 + rnd(), t: rnd() < 0.3 }));
const polvere = [];
const sbuffi = [...COL.map((c) => c[3]), '#ffffff'].map((c) => { const k = document.createElement('canvas'); k.width = k.height = 64; const y = k.getContext('2d'), g = y.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, c); g.addColorStop(0.45, c + 'a0'); g.addColorStop(1, c + '00'); y.fillStyle = g; y.fillRect(0, 0, 64, 64); return k; });
// fieno sospeso su più piani: davanti veloce e grande, dietro piccolo
const fieno = Array.from({ length: 16 }, (_, i) => ({ x: rnd(), y: 0.12 + rnd() * 0.62, z: i % 4 === 0 ? 1.9 : 0.5 + rnd() * 0.7, a: rnd() * 6, w: rnd() }));

function mondo(x, W, H, c, gy, h, str) {
  const oriz = gy - h * 0.235;
  x.fillStyle = c[0]; x.fillRect(0, 0, W, H);
  for (const [am, al, v, pas, k] of [[0.2, 0.3, 0.05, 1.9, 1], [0.13, 0.12, 0.11, 1.25, 2]]) {
    x.fillStyle = k === 1 ? mista(c[0], c[1], 0.55) : c[1]; x.beginPath(); x.moveTo(0, oriz + 2);
    for (let i = 0; i <= 40; i++) { const px = (i / 40) * W, u = (px / h + str * v) / pas; x.lineTo(px, oriz - h * (al + am * 0.5 * (Math.sin(u * 2.1 + k) + Math.sin(u * 0.93 + k * 2)))); }
    x.lineTo(W, oriz + 2); x.fill();
  }
  const g = x.createLinearGradient(0, oriz, 0, gy + h * 0.1); g.addColorStop(0, c[2]); g.addColorStop(1, c[3]); x.fillStyle = g; x.fillRect(0, oriz, W, H - oriz);
  // staccionata bianca, dietro al cavallo
  const passo = h * 0.62, off = (str * h * 0.42) % passo, fy = oriz + h * 0.03, fh = h * 0.27;
  x.fillStyle = c[4]; x.globalAlpha = 0.16; x.fillRect(0, fy, W, h * 0.02); x.globalAlpha = 1;
  x.fillStyle = '#ffffff'; x.globalAlpha = 0.86; for (const q of [0.12, 0.43, 0.74]) x.fillRect(0, fy - fh * (1 - q), W, h * 0.016);
  for (let px = -off; px < W + passo; px += passo) { x.fillRect(px, fy - fh, h * 0.024, fh + h * 0.008); }
  x.globalAlpha = 1;
  // zolle: ogni riga del terreno scorre secondo la sua distanza
  const scia = clamp((fal.via || 0) / 3.3) * 0.05;
  for (const z of zolle) {
    const y = lerp(fy + h * 0.03, gy + h * 0.17, z.z), s = lerp(0.46, 1.28, z.z), L = W + h * 0.4; let px = (z.x * L * 3 - str * h * s) % L; if (px < 0) px += L; px -= h * 0.2;
    x.fillStyle = z.t ? '#fff' : c[4]; x.globalAlpha = z.t ? 0.3 : 0.17; x.beginPath(); x.ellipse(px, y, h * (0.012 * z.r + scia) * s, h * 0.0042 * z.r * s, 0, 0, 7); x.fill();
  }
  x.globalAlpha = 1;
}
function mista(a, b, t) { const p = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join()})`; }

function misure() {
  const { W, H } = T, m = mob(), tav = calma ? $('.nome').offsetHeight : $('#tavole').offsetHeight, basso = m && !calma ? (innerWidth < 600 ? 108 : 150) : tav;
  const alza = m && !calma ? ease(span(pos, 0.15, 0.95)) * (tav - basso + 6) : 0, gy = m ? H - basso - 122 - alza : H - tav - H * 0.045, su = m ? 206 - alza * 1.6 : 34;
  let h = Math.min((gy - su) / 0.93, m ? W * 0.9 : (W * 0.7) / 1.13); h = Math.max(h, 240);
  return { W, H, gy, h, alza, cx: m ? W * 0.355 : W * 0.495, tav };
}
function polvera(M) {
  if (fal.a < 2) return; const { h, gy, cx } = M;
  for (const i of fal.nuovi) for (let k = 0; k < (fal.a === 3 ? 12 : 5); k++) {
    const px = cx + (i < 2 ? 0.2 : -0.28) * h + (Math.random() - 0.5) * h * 0.12;
    polvere.push({ x: px, y: gy + (Math.random() - 0.5) * h * 0.02, vx: -(fal.via * (0.45 + Math.random() * 0.4)) * h, vy: -(0.05 + Math.random() * 0.2) * h, r: h * (0.02 + Math.random() * 0.05), b: Math.random() < 0.55, t: 0, d: 0.5 + Math.random() * 0.5 });
  }
}
function scena(dt) {
  const { x } = T, M = misure(), { W, H, gy, h } = M; if (!W) return; if (mob()) cmd.style.transform = `translate3d(0,${-M.alza}px,0)`;
  const c0 = Math.min(2, Math.floor(pos <= 1 ? 0 : pos - 1)), tc = pos <= 1 ? 0 : clamp(pos - 1 - c0);
  mondo(x, W, H, COL[c0], gy, h, fal.strada);
  if (tc > 0.001 && c0 < 2) { // il colore della nuova andatura entra da destra, inclinato
    const inc = h * 0.3, e = lerp(W + inc, -inc, tc); x.save(); x.beginPath(); x.moveTo(e + inc, 0); x.lineTo(W + 2, 0); x.lineTo(W + 2, H); x.lineTo(e - inc, H); x.closePath(); x.clip(); mondo(x, W, H, COL[c0 + 1], gy, h, fal.strada); x.restore();
  }
  const col = COL[tc > 0.5 ? c0 + 1 : c0], esce = ease(span(pCorsa, 0.9, 0.995));
  const cx = M.cx + entrata.x * (M.cx + h * 0.8) + esce * (W - M.cx + h * 0.75) + punt.sx * -7;
  for (const f of fieno) if (f.z < 1.5) stelo(x, f, W, H, h);
  polvera({ ...M, cx });
  const salto = fal.a === 3 ? Math.sin(fal.fase * 6.283) * h * 0.004 : 0;
  fal.disegna(x, cx, gy + salto, h, col[4], 0.4);
  for (let i = polvere.length - 1; i >= 0; i--) {
    const p = polvere[i]; p.t += dt; const u = p.t / p.d; if (u >= 1) { polvere.splice(i, 1); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt * (1 - u); const r = p.r * (1 + u * 2.4); x.globalAlpha = 0.62 * (1 - u) * Math.min(1, u * 7); x.drawImage(p.b ? sbuffi[3] : sbuffi[COL.indexOf(col)], p.x - r, p.y - r * 0.8, r * 2, r * 1.6);
  }
  x.globalAlpha = 1; for (const f of fieno) if (f.z >= 1.5) stelo(x, f, W, H, h);
}
function stelo(x, f, W, H, h) {
  const L = W + h * 0.5; let px = (f.x * L - fal.strada * h * 0.34 * f.z + punt.sx * -22 * f.z) % L; if (px < 0) px += L; px -= h * 0.25;
  const y = f.y * H + Math.sin(fal.fase * 1.7 + f.a) * h * 0.018 * f.z + punt.sy * -14 * f.z, l = h * 0.05 * f.z; x.save(); x.translate(px, y); x.rotate(f.a + fal.fase * 0.5 * (f.w - 0.5)); x.strokeStyle = '#fff3c9'; x.globalAlpha = f.z > 1.5 ? 0.85 : 0.7; x.lineWidth = Math.max(1.2, h * 0.0042 * f.z); x.lineCap = 'round';
  x.beginPath(); x.moveTo(-l, 0); x.quadraticCurveTo(0, -l * (0.25 + f.w * 0.4), l, l * 0.1); x.stroke(); x.restore();
}

/* Lo scorrimento porta le tavole; la velocità dello scorrimento fa accelerare il cavallo */
const PIANI = [[0.05, 0.15], [0.3, 0.42], [0.57, 0.69]];
const stato = $('#stato'), testa = $('#testa');
if (!calma) {
  ScrollTrigger.create({ trigger: corsa, start: 'top top', end: 'bottom bottom', onUpdate: (s) => { pCorsa = s.progress; }, onRefresh: (s) => { pCorsa = s.progress; } });
  gsap.to('#invito', { yPercent: -40, autoAlpha: 0, ease: 'power1.in', scrollTrigger: { trigger: corsa, start: 'top top', end: () => '+=' + innerHeight * 0.42, scrub: true } });
}
let yy = scrollY, tt = performance.now();
function velocita(dt) { const y = scrollY, v = Math.abs(y - yy) / Math.max(dt, 0.004); yy = y; vScroll += (Math.min(v, 6000) - vScroll) * Math.min(1, dt * (v > vScroll ? 7 : 1.7)); }

/* Il comando: ferro di cavallo che scorre sulla traversa */
const cmd = $('#comando'), nodo = $('#nodo'), trav = $('#traversa'), nomi = $$('.comando__n span'), cmdX = gsap.quickTo(nodo, 'x', { duration: calma ? 0.01 : 0.45, ease: 'power3' });
let tiro = null, quota = 1, detta = 0;
function mostra(v) { quota = v; if (tiro === null) cmdX(((v - 1) / 2) * (trav.clientWidth - 56)); const a = Math.round(v); if (a !== detta) { detta = a; nodo.setAttribute('aria-valuenow', a); nodo.setAttribute('aria-valuetext', AND[a].nome); nomi.forEach((n, i) => n.classList.toggle('on', i === a - 1)); } }
function comanda(a, voce) { mano = clamp(a, 1, 3); mostra(mano); if (voce) stato.textContent = AND[Math.round(mano)].nome; if (calma) fermo(); }
const daX = (e) => { const r = trav.getBoundingClientRect(); return clamp((e.clientX - r.left - 28) / (r.width - 56)); };
trav.addEventListener('pointerdown', (e) => { e.preventDefault(); nodo.focus({ preventScroll: true }); trav.setPointerCapture(e.pointerId); tiro = daX(e); muovi(); });
trav.addEventListener('pointermove', (e) => { if (tiro !== null) { tiro = daX(e); muovi(); } });
const molla = () => { if (tiro === null) return; const a = Math.round(1 + tiro * 2); tiro = null; comanda(a, true); };
trav.addEventListener('pointerup', molla); trav.addEventListener('pointercancel', molla);
function muovi() { cmdX(tiro * (trav.clientWidth - 56)); mano = 1 + tiro * 2; mostra(mano); }
nodo.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key], a = Math.round(quota); if (d) { e.preventDefault(); comanda(a + d, true); } else if (e.key === 'Home') { e.preventDefault(); comanda(1, true); } else if (e.key === 'End') { e.preventDefault(); comanda(3, true); } });

function tavole(dt) {
  let p = 0; PIANI.forEach(([a, b]) => { p += ease(span(pCorsa, a, b)); }); pos = p; nastro.style.transform = `translate3d(${(-p * 25).toFixed(3)}%,0,0)`;
  const z = p < 1.5 ? 1 : p < 2.5 ? 2 : 3; if (z !== zona) { zona = z; mano = 0; }
  if (p < 0.98) lettere.forEach((b, i) => { const amp = [0, 10, 17, 25][fal.a], v = 100 + (fal.v - 1) * 4 + Math.sin(fal.fase * 6.283 - i * 0.8) * amp * (mob() ? 0.45 : 1) - (mob() ? 14 : 0), g = 1 + Math.sin(fal.fase * 6.283 - i * 0.8) * amp * 0.007; b.style.fontStretch = v.toFixed(1) + '%'; b.style.flexGrow = g.toFixed(3); });
  const n = tempi[zona - 1]; if (n) n.forEach((i, k) => i.style.setProperty('--on', (AND[zona].k === AND[fal.a].k ? fal.colpo[k] : 0).toFixed(2)));
}
function fermo() { // movimento ridotto: un solo fotogramma, che cambia se si sceglie un'altra andatura
  const a = Math.round(mano || 1); carica(a).then(() => { fal.a = a; fal.v = a; fal.mix = 1; fal.fase = [0, 0.1, 0.12, 0.62][a]; pos = a; scena(0); });
}
let ultimo = performance.now();
gsap.ticker.add(() => {
  const ora = performance.now(), dt = Math.min(0.05, (ora - ultimo) / 1000); ultimo = ora; if (calma) return;
  velocita(Math.max(dt, 0.001)); if (!corsaV.si) return;
  const sv = vScroll < 260 ? 1 : vScroll < 1500 ? lerp(1, 2.1, span(vScroll, 260, 900)) : lerp(2.1, 3, span(vScroll, 1500, 2600));
  const base = tiro !== null || mano ? mano : zona, fuori = span(pCorsa, 0.88, 0.92) * 3, v = Math.max(base, sv, fuori);
  fal.passo(dt, v, clamp(vScroll / 9000, 0, 0.28)); if (tiro === null) mostra(clamp(fal.v, 1, 3)); cmd.style.opacity = 1 - span(pCorsa, 0.88, 0.93); cmd.style.visibility = pCorsa > 0.93 ? 'hidden' : 'visible'; tavole(dt); scena(dt);
});

/* ---------- Scuola ---------- */
const LIV = [
  { n: 'Primi passi', e: '4–7 anni', k: 'bimba', p: 'Sul pony, con l’istruttore a terra che lo tiene. Prima lo si spazzola, poi si sale: si impara a stare seduti dritti e a fermarlo.', d: [['Durata', '30 minuti'], ['Gruppo', '1 o 2 bambini'], ['Andatura', 'Passo']] },
  { n: 'Ragazzi', e: '8–14 anni', k: 'bimba', p: 'Dalla prima volta ai piccoli salti. Ognuno sella il proprio cavallo e lo rimette nel box a fine lezione.', d: [['Durata', '50 minuti'], ['Gruppo', 'Fino a 5'], ['Andatura', 'Passo e trotto']] },
  { n: 'Adulti che iniziano', e: 'Da zero', k: 'adulto', p: 'Le prime lezioni sono individuali, alla longia: del cavallo si occupa l’istruttore, tu pensi all’equilibrio.', d: [['Durata', '50 minuti'], ['Gruppo', 'Da soli, poi in 4'], ['Andatura', 'Passo e trotto']] },
  { n: 'Chi torna in sella', e: 'Dopo anni', k: 'torna', p: 'Un’ora per ritrovare la posizione su un cavallo tranquillo. Poi decidiamo insieme se rientrare in un gruppo.', d: [['Durata', '50 minuti'], ['Gruppo', 'Individuale'], ['Andatura', 'Fino al galoppo']] },
];
const barre = $('#barre'), cav = Object.fromEntries($$('#cavalieri img').map((i) => [i.dataset.k, i])), colB = ['var(--turchese)', 'var(--arancio)', 'var(--giallo)', 'var(--arancio)'];
// la più alta sta in cima, come in un ostacolo vero
[3, 2, 1, 0].forEach((i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'barra'; b.dataset.i = i; b.setAttribute('role', 'radio'); b.style.setProperty('--c', colB[i]); b.innerHTML = `<span>${LIV[i].n}</span><span>${LIV[i].e}</span>`; b.addEventListener('click', () => livello(i, true)); barre.append(b); });
gsap.set(Object.values(cav), { xPercent: -50, x: 0 });
let liv = -1, chi = 'bimba';
function livello(i, anima) {
  if (i === liv) return; liv = i; const L = LIV[i];
  $$('.barra', barre).forEach((b) => { const s = +b.dataset.i === i; b.setAttribute('aria-checked', s); b.tabIndex = s ? 0 : -1; });
  $('#livP').textContent = L.p; $('#livD').innerHTML = L.d.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(''); $('#cavalieri').style.setProperty('--c', colB[i]);
  if (anima && !calma) gsap.from('#livP, #livD > div', { y: 16, opacity: 0, duration: 0.4, stagger: 0.05, ease: 'power3.out' });
  const w = innerWidth * (mob() ? 1.1 : 0.62), via = cav[chi], ent = cav[L.k];
  if (L.k !== chi) { chi = L.k; gsap.killTweensOf([via, ent]);
    if (anima && !calma) { ent.classList.add('on'); gsap.to(via, { x: w, duration: 0.55, ease: 'power2.in', onComplete: () => via.classList.remove('on') }); gsap.fromTo(ent, { x: -w * (mob() ? 1 : 1.5), rotation: -2 }, { x: 0, rotation: 0, duration: 0.85, delay: 0.25, ease: 'power3.out' }); }
    else { via.classList.remove('on'); ent.classList.add('on'); gsap.set(ent, { x: 0 }); } }
  else if (anima && !calma) gsap.fromTo(ent, { y: 0 }, { keyframes: [{ y: -46, duration: 0.26, ease: 'power2.out' }, { y: 0, duration: 0.3, ease: 'power2.in' }] });
}
barre.addEventListener('keydown', (e) => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const n = (liv + d + 4) % 4; livello(n, true); $(`[data-i="${n}"]`, barre).focus(); });
livello(0, false);
if (!calma) {
  gsap.from('.barra', { x: (i) => (i % 2 ? 1 : -1) * innerWidth * 0.7, rotation: (i) => (i % 2 ? 5 : -5), duration: 1, stagger: { each: 0.12, from: 'end' }, ease: 'back.out(1.1)', clearProps: 'transform', scrollTrigger: { trigger: '#ostacolo', start: 'top 82%' } });
  gsap.from(cav.bimba, { x: -innerWidth * 0.9, ease: 'power2.out', scrollTrigger: { trigger: '#cavalieri', start: 'top 92%', end: mob() ? 'top 35%' : 'top 12%', scrub: 0.4 } });
}

/* ---------- Passeggiate ---------- */
const GIRI = [
  { n: 'I campi', p: 'Strade bianche fra il grano, quasi in piano. Adatto anche a chi non è mai montato.', d: [['Durata', '1 ora'], ['Andatura', 'Passo'], ['Per chi', 'Tutti, dai 10 anni']], h: [.2, .24, .22, .3, .27, .33, .28, .3, .22, .26, .2] },
  { n: 'Il bosco', p: 'Si entra fra gli alberi, si passa il ruscello e si rientra dal prato, dove c’è spazio per un trotto.', d: [['Durata', '2 ore'], ['Andatura', 'Passo e trotto'], ['Per chi', 'Chi ha già fatto lezione']], h: [.2, .32, .5, .46, .3, .16, .26, .44, .52, .34, .2] },
  { n: 'La collina', p: 'Si sale piano nel tardo pomeriggio, sosta in cima e ritorno con la luce bassa.', d: [['Durata', '3 ore'], ['Andatura', 'Tutte e tre'], ['Per chi', 'Chi galoppa sicuro']], h: [.14, .22, .36, .5, .62, .8, .93, .86, .62, .36, .16] },
];
const giriS = $('#giriS'), prof = { h: [...GIRI[0].h], u: calma ? 0.5 : 0 }; let giro = -1;
GIRI.forEach((g, i) => { const b = document.createElement('button'); b.type = 'button'; b.id = 'g' + i; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'giriC'); b.textContent = g.n; b.addEventListener('click', () => vaiGiro(i, true)); giriS.append(b); });
const alt = (u) => { const f = clamp(u) * 10, i = Math.min(9, Math.floor(f)), t = f - i, g = (k) => prof.h[clamp(k, 0, 10)], a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); return 150 - 150 * 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); };
function profila() {
  let l = ''; for (let i = 0; i <= 80; i++) l += `${i ? 'L' : 'M'}${(i / 80) * 1000} ${alt(i / 80).toFixed(1)}`; const li = $('#linea'); li.setAttribute('d', l); li.style.strokeDasharray = '1'; li.style.strokeDashoffset = calma ? 0 : 1 - prof.u; $('#terra').setAttribute('d', l + 'L1000 150L0 150Z');
  const s = $('#profilo'), w = s.clientWidth, h = s.clientHeight, y = alt(prof.u), inc = Math.atan2(((alt(prof.u + 0.02) - y) * h) / 150, w * 0.02); $('#ferro').style.transform = `translate(${prof.u * w}px,${(y / 150) * h}px) rotate(${inc}rad)`;
}
let corre;
function vaiGiro(i, anima) {
  if (i === giro && anima) i = giro; giro = i; const G = GIRI[i]; $$('button', giriS).forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; }); $('#giriC').setAttribute('aria-labelledby', 'g' + i);
  $('#giroP').textContent = G.p; $('#giroD').innerHTML = G.d.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  if (calma) { prof.h = [...G.h]; profila(); return; }
  gsap.to(prof.h, { endArray: G.h, duration: 0.7, ease: 'power3.inOut', onUpdate: profila }); if (corre) corre.kill(); prof.u = 0; corre = gsap.to(prof, { u: 1, duration: 3.4 + i, delay: 0.35, ease: 'sine.inOut', onUpdate: profila });
}
giriS.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const n = (giro + d + 3) % 3; vaiGiro(n, true); $('#g' + n).focus(); });
vaiGiro(0, false); new ResizeObserver(profila).observe($('#profilo'));
if (!calma) {
  const s = mob() ? { trigger: '.fuori__s', start: 'top 85%', end: 'top 5%', scrub: 0.3 } : { trigger: '.fuori', start: 'top 45%', end: 'top -45%', scrub: 0.3 };
  gsap.to('#listelli i', { xPercent: (i) => (i % 2 ? 101 : -101), ease: 'power2.inOut', stagger: 0.12, scrollTrigger: s });
  gsap.fromTo('.fuori__f img', { scale: 1.16, transformOrigin: '62% 60%' }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.fuori', start: 'top 60%', end: 'bottom bottom', scrub: true } });
  gsap.from('.giri', { y: 80, opacity: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '.fuori', start: mob() ? 'top 10%' : 'top -25%', onEnter: () => vaiGiro(giro, true) } });
}

/* ---------- Pensione: la giornata ---------- */
const FATTI = [[7, 'Fieno, acqua pulita e un controllo a gambe e zoccoli'], [9, 'Fuori nel paddock, con i cavalli con cui va d’accordo'], [13, 'Box pulito e lettiera asciutta'], [17, 'Lo monti tu, oppure lo muoviamo noi'], [20, 'Fieno per la notte e ultimo giro delle scuderie']];
const CIELO = [[7, '#ffd9c2'], [9, '#cdeaf0'], [13, '#9fdce6'], [15, '#eef0dc'], [17, '#ffd666'], [20, '#fb8a4f']], SABB = [[7, '#ffeadd'], [9, '#e6f4f6'], [13, '#cbeef3'], [15, '#fbfaf0'], [17, '#ffe7a3'], [20, '#ffb083']];
$('#fatti').innerHTML = FATTI.map(([h, t]) => `<li><span>${h}:00</span>${t}</li>`).join('');
$('#compreso').innerHTML = ['Box con lettiera cambiata ogni giorno', 'Fieno e mangime secondo il suo peso', 'Uscita quotidiana nel paddock', 'Campo e selleria a tua disposizione', 'Qualcuno in scuderia anche di notte'].map((t) => `<li>${t}</li>`).join('');
$('#serve').innerHTML = ['Maniscalco, ogni 6–8 settimane', 'Veterinario e vaccini', 'Lavoro del cavallo quando non ci sei', 'Trasporto'].map((t) => `<li>${t}</li>`).join('');
const P = tela($('#passeggio')), fp = new Falcata(), giorno = $('#giorno'), gioV = visto(giorno, '40px'), lis = $$('#fatti li'); let pg = calma ? 0.45 : 0, pgS = pg, fatto = -1;
const tra = (tab, h) => { let i = 0; while (i < tab.length - 2 && h > tab[i + 1][0]) i++; return mista(tab[i][1], tab[i + 1][1], ease(span(h, tab[i][0], tab[i + 1][0]))); };
function giornata(dt) {
  const { x, W, H } = P; if (!W) return; pgS = lerp(pgS, pg, calma ? 1 : Math.min(1, dt * 7)); const ore = 7 + pgS * 13, m = mob(), sab = tra(SABB, ore), h = m ? Math.min(W * 0.72, H * 0.4) : Math.min(H * 0.54, W * 0.38), gy = H - h * (m ? 0.16 : 0.15);
  giorno.style.backgroundColor = tra(CIELO, ore); x.clearRect(0, 0, W, H);
  const s = $('#sole'), sx = lerp(0.04, 0.97, pgS) * W, sy = (m ? lerp(0.84, 0.65, Math.sin(pgS * Math.PI)) : lerp(0.72, 0.3, Math.sin(pgS * Math.PI))) * H; s.style.transform = `translate(${sx}px,${sy}px)`; s.style.opacity = 0.75;
  const oriz = gy - h * 0.2; x.fillStyle = sab; x.globalAlpha = 0.55; x.beginPath(); x.moveTo(0, oriz); for (let i = 0; i <= 30; i++) x.lineTo((i / 30) * W, oriz - h * (0.16 + 0.1 * Math.sin(i * 0.33 + 1) + 0.05 * Math.sin(i * 0.8))); x.lineTo(W, oriz); x.fill(); x.globalAlpha = 1; x.fillStyle = sab; x.fillRect(0, oriz - 1, W, H - oriz + 1);
  const passo = h * 0.6, fh = h * 0.3, fy = oriz + h * 0.03; x.fillStyle = '#fff'; for (const q of [0.12, 0.43, 0.74]) x.fillRect(0, fy - fh * (1 - q), W, h * 0.018); for (let px = passo * 0.3; px < W; px += passo) x.fillRect(px, fy - fh, h * 0.026, fh);
  const cx = lerp(m ? 0.24 : 0.16, m ? 0.72 : 0.8, pgS) * W; if (dt) fp.passo(dt, 1, 0); const im = fotogramma(1, fp.fase); if (im) { // l'ombra gira con il sole: lunga a sera, corta a mezzogiorno
    x.save(); const l = (sx - cx) / W, q = h / FR.h; ombraSole(x, im, cx, gy, h, l, pgS); disegna(x, im, cx, gy, h); x.restore(); void q; }
  $('#ora').textContent = `${Math.floor(ore + 0.02)}:${String(Math.floor(((ore + 0.02) % 1) * 4) * 15).padStart(2, '0')}`; $('#binario').style.transform = `scaleX(${pgS})`;
  let f = 0; FATTI.forEach(([o], i) => { if (ore >= o - 0.35) f = i; }); if (f !== fatto) { fatto = f; lis.forEach((l, i) => l.classList.toggle('on', i === f)); }
}
const oc = document.createElement('canvas'); oc.width = 296; oc.height = 160; const oq = oc.getContext('2d');
function ombraSole(x, im, cx, gy, h, l, p) {
  oq.globalCompositeOperation = 'source-over'; oq.clearRect(0, 0, 296, 160); oq.drawImage(im, 0, 0, 296, 160); oq.globalCompositeOperation = 'source-in'; oq.fillStyle = '#0d2b33'; oq.fillRect(0, 0, 296, 160);
  const q = h / FR.h; x.save(); x.beginPath(); x.rect(0, gy - h * 0.2, P.W, P.H); x.clip(); x.globalAlpha = 0.2; x.translate(cx, gy); x.transform(1, 0, l * 2.2, -0.15, 0, 0); x.drawImage(oc, -FR.busto * q, -FR.terra * q, FR.w * q, h); x.restore();
}
if (!calma) {
  ScrollTrigger.create({ trigger: '.pensione', start: 'top 35%', endTrigger: '.giorno-spazio', end: 'bottom bottom', onUpdate: (s) => { pg = s.progress; }, onRefresh: (s) => { pg = s.progress; } });
  gsap.from('.compreso li', { y: 26, opacity: 0, duration: 0.6, stagger: 0.05, ease: 'power3.out', scrollTrigger: { trigger: '.compreso', start: 'top 72%' } });
}

/* ---------- Prova ---------- */
const SC = ['Lezione per bambini', 'Lezione per adulti', 'Passeggiata', 'Visita alla pensione'];
$('#scelte').innerHTML = SC.map((s, i) => `<label><input type="radio" name="cosa" value="${s}"${i ? '' : ' checked'}><span>${s}</span></label>`).join('');
$('.livello .asse').addEventListener('click', () => { $$('#scelte input')[liv < 2 ? 0 : 1].checked = true; });
$('#modulo').addEventListener('submit', (e) => {
  e.preventDefault(); const n = $('#fNome'), c = $('#fCont'), es = $('#esito'); let male = null; [c, n].forEach((f) => { const no = !f.value.trim(); f.setAttribute('aria-invalid', no); if (no) male = f; });
  if (male) { es.textContent = male === n ? 'Scrivi il tuo nome, così sappiamo chi aspettiamo.' : 'Lascia un telefono o un’email per risponderti.'; male.focus(); return; }
  es.textContent = `${n.value.trim()}, abbiamo segnato: ${$('#scelte input:checked').value.toLowerCase()}, ${$('#fQuando').value.toLowerCase()}. Il modulo è dimostrativo: nessun dato è stato inviato.`;
});
if (!calma) {
  gsap.fromTo('.barriera i', { xPercent: -22 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: '.prova', start: 'top bottom', end: 'bottom top', scrub: true } });
  // la sella cade al suo posto e rimbalza una volta, come quando la si appoggia sul cavalletto
  gsap.timeline({ scrollTrigger: { trigger: '.prova__c', start: 'top 68%' } }).from('#sella img', { autoAlpha: 0, duration: 0.12 }, 0).from('#sella img', { y: () => -innerHeight * 0.75, rotation: -7, duration: 0.6, ease: 'power2.in' }, 0).to('#sella img', { y: -26, rotation: 1.4, duration: 0.17, ease: 'power2.out' }).to('#sella img', { y: 0, rotation: 0, duration: 0.2, ease: 'power2.in' }).from('.porti li, .diamo li', { opacity: 0, y: 18, duration: 0.45, stagger: 0.06, ease: 'power3.out' }, 0.45);
['#scuT', '#proT', '#penT'].forEach((q) => gsap.fromTo(q, { fontStretch: '78%' }, { fontStretch: '112%', duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: q, start: 'top 85%' } }));
}

/* ---------- Ultimo passaggio, nel piede ---------- */
const U = tela($('#ultimo')), fu = new Falcata(), pieV = visto($('#piede')); fu.v = 3; let giroU = 0;
function saluto(dt) {
  const { x, W, H } = U; if (!W) return; const m = mob(), h = Math.min(H * 0.74, W * 0.62), gy = H - h * 0.05; x.clearRect(0, 0, W, H); const c = COL[2], or = gy - h * 0.2;
  const g = x.createLinearGradient(0, or, 0, H); g.addColorStop(0, c[2]); g.addColorStop(1, c[3]); x.fillStyle = g; x.fillRect(0, or, W, H); const ps = h * 0.62, fh = h * 0.27, fy = or + h * 0.03; x.fillStyle = '#fff'; for (const q of [0.12, 0.43, 0.74]) x.fillRect(0, fy - fh * (1 - q), W, h * 0.016); for (let px = ps * 0.4; px < W; px += ps) x.fillRect(px, fy - fh, h * 0.024, fh);
  if (dt) { fu.passo(dt, 3, 0); giroU = (giroU + dt * (m ? 0.3 : 0.24)) % 1.06; } const cx = calma ? W * 0.55 : lerp(-h * 0.7, W + h * 0.7, giroU); fu.disegna(x, cx, gy, h, c[4], 0.4);
}
$('#su').addEventListener('click', () => { if (lenis) lenis.scrollTo(0, { duration: 2.4 }); else scrollTo(0, 0); $('.logo').focus({ preventScroll: true }); });

gsap.ticker.add(() => { if (calma) return; if (gioV.si) giornata(Math.min(0.05, gsap.ticker.deltaRatio(60) / 60)); if (pieV.si) saluto(Math.min(0.05, gsap.ticker.deltaRatio(60) / 60)); });

/* ---------- Testata ---------- */
let sopra = scrollY;
addEventListener('scroll', () => { const y = scrollY, fine = corsa.offsetTop + corsa.offsetHeight - 70; testa.classList.toggle('via', y > sopra + 1 && y > 500); if (Math.abs(y - sopra) > 1) sopra = y; testa.classList.toggle('piena', y > fine); }, { passive: true });
testa.addEventListener('focusin', () => testa.classList.remove('via'));

/* ---------- Partenza ---------- */
(async () => {
  await carica(1, true);
  if (calma) { fermo(); await carica(1); giornata(0); await carica(3); fu.a = 3; fu.fase = 0.62; saluto(0); return; }
  gsap.from(lettere, { yPercent: 115, duration: 0.8, stagger: 0.055, ease: 'back.out(1.25)', clearProps: 'transform' }); gsap.from('.invito > *, .comando > *', { y: 22, opacity: 0, duration: 0.7, stagger: 0.1, delay: 0.25, ease: 'power3.out' });
  await Promise.race([carica(1), new Promise((r) => setTimeout(r, 5000))]); gsap.to(entrata, { x: 0, duration: 2.1, ease: 'power2.out' });
  await carica(1); await carica(2); await carica(3);
  document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
addEventListener('load', () => ScrollTrigger.refresh()); if (location.search.includes('prova')) window.__c = { fal, get v() { return vScroll; }, get pos() { return pos; } };
