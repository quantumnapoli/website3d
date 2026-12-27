// Cartafitta: regia. Un quaderno di undici fogli: si apre, si sceglie la carta, si cuce, si marmorizza la copertina, si chiede.
import { gsap, ScrollTrigger, ridotto, telefono, dito, clamp, lerp, tratto, dolce, segui, ciclo, scorri, vaiA, quandoVicino, mentreVisibile, Sequenza, Quadro, trascina, immagine, foto } from './_shared/engine/film/index.js';
import { Quaderno } from './sfoglia.js';
import { Vasca } from './vasca.js';
import { stampa, componi, scarica, verso, inversa, ANGOLI, TOPPA } from './stampa.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], html = document.documentElement, M = 'media/';
const stretto = matchMedia('(max-width:760px),(max-aspect-ratio:21/20)'), tel = () => stretto.matches;
const luce = !!document.createElement('canvas').getContext('webgl2'); if (!luce) html.classList.add('no-webgl');
const libero = luce && !ridotto && innerHeight >= 520; // con movimento ridotto, senza WebGL o su schermi bassissimi i fogli stanno uno sotto l'altro

const CARTE = [ // nome, plurale, colore del foglio: stesso ordine delle maschere in media/carte-maschere.webp
  ['gialla', 'gialle', '#ffc61f'], ['rossa', 'rosse', '#dd3a1f'], ['verde', 'verdi', '#3aa27e'], ['celeste', 'celesti', '#86c3e4'], ['lilla', 'lilla', '#c4abd0'],
  ['arancio', 'arancio', '#ff7d12'], ['bianca', 'bianche', '#f3efe2'], ['blu', 'blu', '#3c48b4'], ['lime', 'lime', '#b3cf2c']];
const TELE = { blu: ['#2e3f94', '#fff'], rossa: ['#cf2f22', '#fff'], lime: ['#86b93a', '#151833'], ocra: ['#cf9a3c', '#151833'], acqua: ['#1f735c', '#fff', 'verde acqua'], pesca: ['#fba56e', '#151833'], bianca: ['#eeece9', '#151833'] };
const INCHIOSTRI = [['Blu, pesca, lime e inchiostro', '#f2eee6', '#2338c8', '#ff9a6e', '#a5d62a', '#151833'], ['Rosso, rosa, vino e giallo', '#fbeee8', '#d8281e', '#ff97ab', '#5a0f2b', '#ffc02e'], ['Verdi e giallo', '#eaf1e6', '#0e6e63', '#7cc9b4', '#f2c230', '#12323b'], ['Blu notte, azzurro e ocra', '#ebe8f2', '#0f1440', '#3f59e0', '#e9b44c', '#b3c0f2'], ['Arancio, celeste, giallo e blu', '#fff5e4', '#ff5b1f', '#63b5e5', '#ffd23f', '#283593']];
const scelte = { carta: 0, tela: 'blu', inchiostri: 0, corso: '' };
const esa = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

if (!luce) $$('.riserva').forEach((i) => { i.hidden = false; });
scorri({ lerp: 0.12 });

/* ---------- gruppi di scelta: frecce, uno solo attivo ---------- */
function scelta(gruppo, prendi) {
  const b = $$('[role=radio]', gruppo); b.forEach((x, i) => { x.addEventListener('click', () => prendi(i)); x.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const k = (i + d + b.length) % b.length; b[k].focus(); prendi(k); }); });
  return (i) => b.forEach((x, k) => { x.setAttribute('aria-checked', k === i); x.tabIndex = k === i ? 0 : -1; });
}

/* ---------- dorso e fogli ---------- */
const fogli = $$('.foglio'); fogli.forEach((f, i) => { f.style.zIndex = 20 - i; });
const NOMI = { carta: 'Carta', cucitura: 'Cucitura', tela: 'Tela', vasca: 'La tua copertina', quaderno: 'Il tuo quaderno', restauro: 'Restauro', scatole: 'Scatole', corsi: 'Corsi', domande: 'Domande', chiedi: 'Chiedi' };
$('.punti').innerHTML = fogli.slice(1).map((f) => `<a href="#${f.id}"><span>${NOMI[f.id]}</span></a>`).join('');
const dorso = $('#dorso');
async function vesti(t) { const u = [`${M}dorso-liscio-${t}.webp`, `${M}dorso-cucito-${t}.webp`]; await Promise.all(u.map(immagine)); if (scelte.tela !== t) return; dorso.style.setProperty('--liscio', `url(${u[0]})`); dorso.style.setProperty('--cucito', `url(${u[1]})`); dorso.style.setProperty('--tela', TELE[t][0]); }
const vestito = vesti('blu');

const scene = {}; // id → { entra(), passo(p, dt, entra), esce() }
let Q = null; const testa = $('.testa'); let tono = '';
const suTono = (t) => { if (t && t !== tono) { tono = t; testa.dataset.tono = t; } };
if (libero) {
  Q = new Quaderno({ canvas: $('#piega'), fogli, dorso: (i, t) => { const h = (1 + (i + t) * 0.9) / 10; if (h !== dorso._h) { dorso._h = h; dorso.style.setProperty('--punti', h.toFixed(4)); } },
    segue: { cambia(f, n) { html.style.background = getComputedStyle(f.el).getPropertyValue('--fondo'); html.classList.toggle('fine', !n); $$('#voci a').forEach((a) => { const s = a.hash.slice(1) === f.id; if (s) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); for (const k in scene) if (scene[k].dentro && k !== f.id && k !== n?.id) { scene[k].dentro = false; scene[k].esce?.(); } },
      passo(f, i, dt) { const n = Q.fogli[i + 1]; for (const [x, vivo] of [[f, 1], [n, f.giro > 0.001]]) { const s = x && scene[x.id]; if (!s || !vivo) continue; if (!s.dentro) { s.dentro = true; s.entra?.(); } s.passo?.(x === f ? x.tieni : 0, dt, x === f ? 1 : f.giro); } suTono(n && f.giro > 0.62 ? n.el.dataset.tono : f.el.dataset.tono); } } });
  if (telefono) Q.q.set('largo', innerWidth);
  const ang = $('#angolo'); ang.addEventListener('click', (e) => { Q.prossima(); if (!e.detail) { const n = fogli[Math.min(fogli.length - 1, Q.ora + 1)]; n.tabIndex = -1; setTimeout(() => n.focus({ preventScroll: true }), 1600); } }); ['pointerenter', 'focus'].forEach((k) => ang.addEventListener(k, () => { Q.sopra = true; })); ['pointerleave', 'blur'].forEach((k) => ang.addEventListener(k, () => { Q.sopra = false; }));
  // i link portano al foglio già voltato
  addEventListener('click', (e) => { const a = e.target.closest?.('[data-chiedi]'); if (a) chiediDi(a.dataset.chiedi); }, true);
  document.addEventListener('click', (e) => { const a = e.target.closest?.('a[href^="#"]'), id = a?.hash.slice(1); if (!a || !scenaDi(id)) return; e.preventDefault(); e.stopPropagation(); apri(false); Q.vai(id); const s = document.getElementById(id); s.tabIndex = -1; s.focus({ preventScroll: true }); }, true);
  document.addEventListener('focusin', (e) => { const f = e.target.closest?.('.foglio'); if (!f || e.target === f || !tasti) return; const k = Q.fogli.find((x) => x.el === f); if (k && k.i !== Q.ora) Q.vai(f.id, 0.9); });
} else { mentreTono(); }
let tasti = false; addEventListener('keydown', (e) => { if (e.key === 'Tab') tasti = true; }); addEventListener('pointerdown', () => { tasti = false; });
function scenaDi(id) { return Q?.fogli.some((x) => x.id === id); }
function mentreTono() { // senza sfoglio: le scene partono quando si vedono
  fogli.forEach((f) => mentreVisibile(f, { margine: '-45% 0px -45% 0px', entra: () => suTono(f.dataset.tono) }));
  setTimeout(() => fogli.forEach((f) => mentreVisibile(f, { entra: () => { const s = scene[f.id]; if (s) { s.dentro = true; s.entra?.(); } }, esce: () => { const s = scene[f.id]; if (s) { s.dentro = false; s.esce?.(); } } })), 0);
  ciclo((dt) => { for (const k in scene) if (scene[k].dentro) scene[k].passo?.(FERMI[k] ?? 0.5, dt, 1); });
}
const FERMI = { cima: 0, carta: 0, cucitura: 1, scatole: 0 };

/* ---------- testata e menu ---------- */
let prima = scrollY, somma = 0; addEventListener('scroll', () => { const d = scrollY - prima; prima = scrollY; somma = Math.sign(d) === Math.sign(somma) ? somma + d : d; if (scrollY < 80 || somma < -30) html.classList.remove('via'); else if (somma > 24) html.classList.add('via'); }, { passive: true });
const bottone = $('.apri'); function apri(si) { html.classList.toggle('aperto', si); bottone.setAttribute('aria-expanded', si); bottone.textContent = si ? 'Chiudi' : 'Menu'; }
bottone.addEventListener('click', () => apri(!html.classList.contains('aperto'))); addEventListener('keydown', (e) => { if (e.key === 'Escape' && html.classList.contains('aperto')) { apri(false); bottone.focus(); } }); $('#voci').addEventListener('click', (e) => { if (e.target.closest('a')) apri(false); });

/* ---------- 1. cima: il quaderno si apre ---------- */
const pagCima = $('#cima .pagina'), tela1 = $('#ventaglio'), x1 = tela1.getContext('2d', { alpha: false }), seq = new Sequenza(`${M}ventaglio`), strisciola = document.createElement('canvas'); strisciola.width = 48; strisciola.height = 1; const xs = strisciola.getContext('2d', { willReadFrequently: false });
let kv = null, segno = '', introdotta = !libero || scrollY > 40 || !!location.hash, vCima = 0; const kvPronta = immagine(foto(`${M}kv`)).then((i) => { kv = i; });
const STRADA = [[0, 0], [0.03, 0], [0.29, 0.385], [0.37, 0.4], [0.66, 0.69], [0.78, 0.82], [0.93, 1], [1, 1]], lungo = (S, p) => { let i = 1; while (i < S.length - 1 && S[i][0] < p) i++; const [a, b] = [S[i - 1], S[i]]; return lerp(a[1], b[1], tratto(p, a[0], b[0])); };
const detti = $$('.detti p');
function disegnaCima() {
  const r = tela1.clientWidth, a = tela1.clientHeight, d = Math.min(devicePixelRatio || 1, tel() ? 2 : 1.5), W = Math.round(r * d), H = Math.round(a * d); if (!W) return; const b = vCima < 0.004 && kv ? kv : seq.attuale; if (!b) return;
  const s = `${seq.versione}|${b === kv}|${W}|${H}|${tel() ? vCima.toFixed(4) + detto : ''}`; if (s === segno) return; segno = s; if (tela1.width !== W || tela1.height !== H) { tela1.width = W; tela1.height = H; }
  let w, x, y, k = 0; if (tel()) { k = dolce(tratto(vCima, 0.004, 0.1)); w = W * lerp(1.78, 1.5, k); x = -w * lerp(0.318, 0.135, k); y = lerp(innerHeight * d * 0.1, 0, k); } else { w = Math.max(W, H * 1.7778); x = -(w - W) * 0.25; y = -(w / 1.7778 - H) * 0.5; }
  const h = w / 1.7778, X = x1, bh = b.height || b.naturalHeight; X.imageSmoothingQuality = 'high'; X.fillStyle = '#ffb98a'; X.fillRect(0, 0, W, H);
  if (tel()) { // sopra e sotto continua il piano pesca; aprendosi, da sotto sale un foglio del colore delle pagine in vista
    const riga = (sy, dy, dh, su) => { xs.drawImage(b, 0, sy, b.width || b.naturalWidth, 3, 0, 0, 48, 1); X.drawImage(strisciola, 0, 0, 48, 1, x, dy, w, dh); const g = X.createLinearGradient(0, su ? dy + dh : dy, 0, su ? dy : dy + dh); g.addColorStop(0, 'rgba(255,185,138,0)'); g.addColorStop(Math.min(1, 150 * d / dh), '#ffb98a'); X.fillStyle = g; X.fillRect(0, dy, W, dh); };
    if (y > 1) riga(0, 0, y + 1, true); if (k < 1) riga(bh - 4, y + h - 1, H - y - h + 1, false); X.drawImage(b, x, y, w, h);
    if (k > 0) { X.fillStyle = FOGLI[Math.max(0, detto)]; X.fillRect(0, lerp(H, y + h, k) - 1, W, H); }
  } else X.drawImage(b, x, y, w, h);
}
const FOGLI = ['#cbb0d6', '#ff9550', '#f6f2ea']; let detto = -1;
seq.cambia = () => { segno = ''; };
scene.cima = { passo(p, dt) { if (introdotta) { const m = lungo(STRADA, p); vCima = Math.abs(vCima - m) > 0.0008 ? segui(vCima, m, 13, dt) : m; seq.vai(vCima); pagCima.classList.toggle('aperta', p > 0.028); const n = p < (tel() ? 0.09 : 0.2) ? -1 : p < 0.43 ? 0 : p < 0.7 ? 1 : 2; if (n !== detto) { detto = n; detti.forEach((x, i) => x.classList.toggle('su', i === n)); } } disegnaCima(); } };
async function apertura() { // all'arrivo le pagine tornano giù a ventaglio e la copertina si chiude
  if (introdotta) return; const o = { v: 1 }; seq.vai(1, true); vCima = 1; await gsap.to(o, { v: 0, duration: 2.1, ease: 'power2.inOut', onUpdate() { vCima = o.v; seq.vai(o.v, true); if (o.v < 0.2) html.classList.remove('apre'); } }); introdotta = true;
}

/* ---------- 2. carta: la pila ---------- */
const nomeCarta = $('#nome-carta'); $('.fogli-scelta').innerHTML = CARTE.map((c, i) => `<button type="button" role="radio" aria-checked="${!i}" aria-label="Carta ${c[0]}" style="--c:${c[2]}" tabindex="${i ? -1 : 0}"></button>`).join('');
const segnaCarta = scelta($('.fogli-scelta'), (i) => { pilaToccata = true; prendiCarta(i); }); let pilaToccata = false, pila = null, campione = null;
function prendiCarta(i) { if (scelte.carta === i && pila?.iniziata) return; if (pila) { pila.iniziata = true; pila.q.set('da', pila.q.valori.a); pila.q.set('a', i); pila.k = 0; } scelte.carta = i; nomeCarta.textContent = CARTE[i][0]; segnaCarta(i); if (Q) Q.fogli[1].verso = CARTE[i][2]; aggiorna(); }
if (luce) quandoVicino($('#carta'), async () => {
  const c = $('#pila'), q = new Quadro(c, { texture: { F: foto(`${M}carte`), B: foto(`${M}carte-bianca`), S: `${M}carte-maschere.webp` }, valori: { posa: [0.5, 0.5, 1], a: 0, da: -1, k: 0, sola: 0, lume: [0.5, 0.5, 0] }, dpr: 1.5, frag: `
    float fascia(vec2 u, float n){ float t=floor(n/3.), c=n-t*3.; vec3 m=textureLod(S,vec2(u.x,(t+clamp(u.y,.003,.997))/3.),0.).rgb; return c<.5?m.r:c<1.5?m.g:m.b; }
    void main(){ vec2 u=colloca(v,Fd,posa.xy,posa.z); vec3 c=stesa(F,u); if(sola>0.&&u.x>=0.&&u.x<=1.&&u.y>.1&&u.y<.98){ vec3 b=texture(B,u).rgb; float t=smoothstep(0.,.12,k*1.3-abs(u.x-.39)), s=mix(da<0.?1.:fascia(u,da),fascia(u,a),t);
      vec2 d=(u-lume.xy)*vec2(1.,2.1); s=max(s,lume.z*smoothstep(.115,.045,length(d))); c=mix(c,mix(b,c,s),sola); } o=vec4(c,1.); }` });
  pila = { q, k: 1, iniziata: false, dito: [0.5, 0.5], acceso: 0 }; const im = await immagine(`${M}carte-maschere.webp`); campione = document.createElement('canvas'); campione.width = 550; campione.height = 927; const cx = campione.getContext('2d', { willReadFrequently: true }); cx.drawImage(im, 0, 0, 550, 927); campione.d = cx.getImageData(0, 0, 550, 927).data; await q.pronta; nasconti(c, q);
  const punta = (e) => { const r = c.getBoundingClientRect(), [u, y] = suPila((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height), i = leggi(u, y); pila.dito = [u, y]; pila.acceso = e.pointerType === 'mouse' && i >= 0 ? 1 : 0; if (i >= 0) { pilaToccata = true; prendiCarta(i); } };
  c.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || e.pressure > 0) punta(e); }); c.addEventListener('pointerdown', punta); c.addEventListener('pointerleave', () => { pila.acceso = 0; }); c.style.touchAction = 'pan-y';
});
function suPila(vx, vy) { const q = pila.q, p = q.valori.posa; return [(vx - p[0]) * (q.canvas.width / q.canvas.height / (2200 / 1235)) / p[2] + 0.5, (vy - p[1]) / p[2] + 0.5]; }
function leggi(u, y) { // che carta c'è sotto il dito: si legge nelle stesse maschere dello shader
  if (!campione?.d || u < 0 || u > 1 || y < 0 || y > 1) return -1; let m = 90, chi = -1; for (let t = 0; t < 3; t++) { const k = ((Math.round(y * 308) + t * 309) * 550 + Math.round(u * 549)) * 4; for (let c = 0; c < 3; c++) if (campione.d[k + c] > m) { m = campione.d[k + c]; chi = t * 3 + c; } } return chi;
}
const SCESA = [1, 2, 3, 4, 5, 6, 7, 8, 0]; // ordine in cui la pila si legge scorrendo: finisce sulla gialla
scene.carta = { passo(p, dt) { if (!pila) return; const q = pila.q, R = q.canvas; if (R.clientWidth) q.set('posa', tel() ? [0.42 + 0.12 * 1.7814 * R.clientHeight / R.clientWidth, 0.545, 1.09] : [Math.max(0.5, 0.5), 0.5, Math.max(1, R.clientWidth / R.clientHeight / 1.7814)]);
  pila.k = Math.min(1, pila.k + dt * 1.7); q.set('k', pila.k); q.set('lume', [segui(q.valori.lume[0], pila.dito[0], 14, dt), segui(q.valori.lume[1], pila.dito[1], 14, dt), segui(q.valori.lume[2], pila.acceso, 10, dt)]); q.set('sola', segui(q.valori.sola, p > 0.02 || pilaToccata ? 1 : 0, 9, dt)); if (!pilaToccata && p > 0.02) prendiCarta(SCESA[Math.min(8, Math.floor(p * 1.06 * 9))]); }, esce() { } };
function nasconti(c, q) { c.style.visibility = q.spento ? 'hidden' : ''; }

/* ---------- 3. cucitura ---------- */
let ago = null; const passi = $$('.passi li'); quandoVicino($('#cucitura'), () => { ago = new Sequenza(`${M}cucitura`, { canvas: $('#ago'), inerzia: 0.14, fuoco: [tel() ? 0.5 : 0.31, 0.5] }); });
scene.cucitura = { passo(p) { if (ago) { // fra il fotogramma 64 e l'87 un capo di filo entra da sotto: lì non ci si ferma mai
  const f = p < 0.3 ? lerp(0, 42, p / 0.3) : p < 0.52 ? lerp(42, 63, (p - 0.3) / 0.22) : lerp(88, 119, tratto(p, 0.55, 0.92)); ago.vai(f / 119); } const k = p < 0.3 ? 0 : p < 0.53 ? 1 : 2; passi.forEach((x, i) => x.classList.toggle('ora', i === k)); } };

/* ---------- 4. tela: lo scaffale ---------- */
const RIPIANI = [[379, [[62, 167, 8, 'blu'], [179, 253, 60, 'bianca'], [267, 352, 41, 'rossa'], [366, 450, 41, 'lime'], [463, 565, 8, 'blu'], [583, 668, 43, 'ocra'], [673, 752, 42, 'acqua'], [762, 846, 39, 'pesca'], [865, 935, 60, 'bianca'], [938, 1043, 10, 'blu'], [1051, 1134, 42, 'rossa'], [1140, 1200, 39, 'lime'], [1206, 1280, 42, 'acqua'], [1283, 1372, 43, 'ocra'], [1376, 1450, 41, 'pesca'], [1453, 1523, 61, 'bianca'], [1525, 1600, 42, 'acqua'], [1605, 1677, 12, 'blu'], [1681, 1752, 12, 'rossa'], [1905, 1998, 41, 'acqua'], [2001, 2073, 39, 'lime'], [2075, 2153, 12, 'blu']]],
  [788, [[415, 470, 454, 'pesca'], [471, 528, 452, 'acqua'], [533, 584, 453, 'rossa'], [587, 644, 453, 'blu'], [645, 697, 453, 'bianca'], [700, 752, 454, 'lime'], [757, 804, 453, 'ocra'], [918, 974, 452, 'blu'], [977, 1025, 453, 'pesca'], [1027, 1073, 453, 'bianca'], [1077, 1138, 452, 'acqua'], [1141, 1195, 453, 'lime'], [1197, 1249, 453, 'ocra'], [1254, 1300, 452, 'bianca']]],
  [1198, [[73, 180, 850, 'blu'], [184, 251, 867, 'bianca'], [255, 322, 869, 'lime'], [324, 396, 869, 'acqua'], [400, 474, 867, 'ocra'], [476, 540, 870, 'pesca'], [541, 608, 867, 'rossa'], [610, 677, 867, 'blu'], [681, 742, 867, 'bianca'], [744, 813, 867, 'acqua'], [910, 977, 867, 'ocra'], [978, 1024, 870, 'pesca'], [1026, 1094, 867, 'rossa'], [1097, 1161, 867, 'blu'], [1165, 1220, 867, 'bianca'], [1223, 1279, 867, 'acqua']]]];
const ripiani = $('.ripiani'), nomeTela = $('#nome-tela'), pagTela = $('#tela .pagina'), dice = (t) => TELE[t][2] || t; let nTasto = 0; const primi = new Set();
RIPIANI.forEach(([b, L]) => L.forEach(([x0, x1, y, t]) => { const e = document.createElement('button'), w = x1 - x0, h = b - y; e.type = 'button'; e.className = 'libro'; e.dataset.tela = t; e.setAttribute('aria-label', `Tela ${dice(t)}`); e.setAttribute('aria-pressed', 'false'); if (primi.has(t)) { e.tabIndex = -1; e.setAttribute('aria-hidden', 'true'); } primi.add(t);
  e.style.cssText = `left:${x0 / 22}%;top:${y / 12.35}%;width:${w / 22}%;height:${h / 12.35}%;background-size:${220000 / w}% ${123500 / h}%;background-position:${100 * x0 / (2200 - w)}% ${100 * y / (1235 - h)}%`; ripiani.append(e); }));
function mostraTela(t) { nomeTela.textContent = dice(t); pagTela.style.setProperty('--c', TELE[t][0]); $('#tela').style.setProperty('--su', TELE[t][1]); const s = TELE[t][1] === '#fff' ? 'bianco' : 'nero'; $('#tela').dataset.tono = s; }
function prendiTela(t, libro) { scelte.tela = t; mostraTela(t); $$('.libro').forEach((x) => x.setAttribute('aria-pressed', libro ? x === libro : false)); vesti(t); segnaTele(Object.keys(TELE).indexOf(t)); if (qQuad) { qQuad.texture('D', `${M}tela-${t}.webp`); } aggiorna(); }
ripiani.addEventListener('click', (e) => { const l = e.target.closest('.libro'); if (l) prendiTela(l.dataset.tela, l); });
ripiani.addEventListener('pointerover', (e) => { const l = e.target.closest('.libro'); if (l && e.pointerType === 'mouse') mostraTela(l.dataset.tela); }); ripiani.addEventListener('pointerleave', () => mostraTela(scelte.tela));

/* ---------- 5. la vasca ---------- */
let vasca = null, attrezzo = 'pettine', toccata = false, attesaMano = 0, prove = 0, posato = false; const acqua = $('#acqua'), denti = $('.denti');
$('.inchiostri').innerHTML = INCHIOSTRI.map((c, i) => `<button type="button" role="radio" aria-checked="${!i}" tabindex="${i ? -1 : 0}" aria-label="${c[0]}">${c.slice(2).map((x) => `<i style="--c:${x}"></i>`).join('')}</button>`).join('');
const segnaInchiostri = scelta($('.inchiostri'), (i) => { scelte.inchiostri = i; segnaInchiostri(i); vasca?.inchiostri(INCHIOSTRI[i].slice(1)); alza(); }), segnaAttrezzo = scelta($('.attrezzo'), (i) => { attrezzo = i ? 'stilo' : 'pettine'; segnaAttrezzo(i); });
const PETTINE = { largo: 0.2, passo: 0.074, punta: 0.0135 }, STILO = { largo: 0, passo: 0, punta: 0.021 };
denti.innerHTML = '<b></b>'.repeat(7);
function mostraDenti(x, y, dx, dy, opz, si = true) { const h = acqua.clientHeight, l = Math.hypot(dx, dy) || 1, tx = -dy / l, ty = dx / l, n = opz.passo ? Math.min(3, Math.round(opz.largo / opz.passo)) : 0; denti.classList.toggle('si', si); denti.style.transform = `translate(${(x + vasca.asp / 2) * h}px,${(y + 0.5) * h}px)`; [...denti.children].forEach((b, i) => { const k = i - 3; b.style.display = Math.abs(k) > n ? 'none' : ''; b.style.transform = `translate(${tx * k * opz.passo * h}px,${ty * k * opz.passo * h}px)`; }); }
function alza() { if (posato) { posato = false; gsap.to(vasca, { foglio: 0, duration: 0.55, ease: 'power2.in', onUpdate() { vasca.sporco = true; } }); } }
if (luce) quandoVicino($('#vasca'), () => {
  vasca = new Vasca(acqua, { palette: INCHIOSTRI[scelte.inchiostri].slice(1), densita: tel() ? 2 : 1.5 }); if (!vasca.ok) { html.classList.add('no-webgl'); return; } if (location.search.includes('prova')) window.vasca = vasca;
  vasca.mostra = (P) => { if (!P) return denti.classList.remove('si'); if (P.dir) mostraDenti(P.p[0], P.p[1], P.dir[0], P.dir[1], P.opz); };
  const q = (e) => { const r = acqua.getBoundingClientRect(); return [(e.clientX - r.left - r.width / 2) / r.height, (e.clientY - r.top) / r.height - 0.5]; };
  let id = null, p = null, m = [1, 0], mosso = false, tieni = 0, anelli = 0; const mia = () => { toccata = true; vasca.ferma(); attesaMano = 0; alza(); };
  const lascia = () => { anelli++; const r = anelli === 1 ? 0.07 + Math.random() * 0.022 : 0.05 + Math.min(anelli, 7) * 0.003; vasca.goccia(p[0], p[1], r); };
  acqua.addEventListener('pointerdown', (e) => { if (id !== null || e.button) return; id = e.pointerId; try { acqua.setPointerCapture(id); } catch { /* */ } mia(); p = q(e); mosso = false; anelli = 0; vasca.segna(); clearInterval(tieni); tieni = setTimeout(() => { lascia(); tieni = setInterval(lascia, 270); }, 240); });
  acqua.addEventListener('pointermove', (e) => { const L = e.getCoalescedEvents?.() || [e]; for (const v of (L.length ? L : [e])) { const n = q(v), opz = attrezzo === 'stilo' ? STILO : PETTINE; if (id === null) { if (e.pointerType === 'mouse') { if (!p) p = n; const dx = n[0] - p[0], dy = n[1] - p[1], l = Math.hypot(dx, dy); if (l > 0.006) { m = [lerp(m[0], dx / l, 0.25), lerp(m[1], dy / l, 0.25)]; p = n; } if (!vasca.occupata) mostraDenti(n[0], n[1], m[0], m[1], opz); } continue; } if (e.pointerId !== id) return;
      let dx = n[0] - p[0], dy = n[1] - p[1], l = Math.hypot(dx, dy); if (!mosso) { if (l < (anelli ? 0.034 : 0.014)) continue; mosso = true; clearInterval(tieni); m = [dx / l, dy / l]; vasca._onda(p[0], p[1], 0.6); }
      while (l > 0.005) { const s = Math.min(l, 0.017), ux = dx / l, uy = dy / l; m = [lerp(m[0], ux, 0.3), lerp(m[1], uy, 0.3)]; const k = Math.hypot(...m) || 1; m = [m[0] / k, m[1] / k]; const c = [p[0] + ux * s, p[1] + uy * s]; vasca.dente((p[0] + c[0]) / 2, (p[1] + c[1]) / 2, m[0] * s, m[1] * s, opz); p = c; dx = n[0] - p[0]; dy = n[1] - p[1]; l = Math.hypot(dx, dy); if (s < 0.017) break; }
      mostraDenti(p[0], p[1], m[0], m[1], opz); } });
  const su = (e) => { if (e.pointerId !== id) return; id = null; clearInterval(tieni); if (!mosso && !anelli && e.type === 'pointerup') lascia(); if (e.pointerType !== 'mouse') denti.classList.remove('si'); }; acqua.addEventListener('pointerup', su); acqua.addEventListener('pointercancel', su); acqua.addEventListener('pointerleave', () => { if (id === null) denti.classList.remove('si'); }); acqua.addEventListener('contextmenu', (e) => e.preventDefault());
  // da tastiera: frecce per spostarsi, spazio per la goccia, maiuscole e frecce per pettinare
  let k = [0, 0]; acqua.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], opz = attrezzo === 'stilo' ? STILO : PETTINE; if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); mia(); vasca.segna(); vasca.goccia(k[0], k[1], 0.08); return; } if (!d) return; e.preventDefault(); if (e.shiftKey) { mia(); if (!e.repeat) vasca.segna(); for (let i = 0; i < 3; i++) { vasca.dente(k[0] + d[0] * 0.008, k[1] + d[1] * 0.008, d[0] * 0.016, d[1] * 0.016, opz); k = [k[0] + d[0] * 0.016, k[1] + d[1] * 0.016]; } } else k = [k[0] + d[0] * 0.04, k[1] + d[1] * 0.04]; k = [clamp(k[0], -vasca.asp / 2, vasca.asp / 2), clamp(k[1], -0.5, 0.5)]; mostraDenti(k[0], k[1], d[0], d[1], opz); });
  $$('.disegni button').forEach((b) => b.addEventListener('click', () => { alza(); toccata = true; vasca.disegno(b.dataset.disegno); })); $('#annulla').addEventListener('click', () => { alza(); vasca.annulla(); }); $('#svuota').addEventListener('click', () => { alza(); toccata = true; vasca.svuota(); });
  $('#appoggia').addEventListener('click', () => { if (posato) return Q ? Q.vai('quaderno', 1.9) : vaiA($('#quaderno')); toccata = true; vasca.compi(); denti.classList.remove('si'); posa(() => (Q ? Q.vai('quaderno', 2.1) : vaiA($('#quaderno')))); });
  if (scene.vasca.dentro) scene.vasca.entra();
});
function ritira() { if (!vasca?.ok || (!toccata && vasca.ops.length < 40)) return; stampa.sua = true; stampa.tua = toccata; stampa.fatta = true; stampa.grezza = vasca.copia.giri < 4 || vasca.copia.fino < vasca.ops.length; if (vasca.istantanea(stampa.tela)) { stampa.versione++; stampa.punto = [0.5, 0.5]; Q?.rovescio(stampa.tela); qQuad?.texture('S', stampa.tela); aggiorna(); } }
function posa(poi, durata = 1) { if (posato) return; posato = true; ritira(); gsap.to(vasca, { foglio: 1, duration: durata, ease: 'power2.inOut', onComplete: () => poi?.() }); }
ciclo((dt) => { if (!vasca?.ok || !posato || !stampa.grezza || gsap.isTweening(vasca)) return; if (!scene.vasca.dentro) vasca.passo(dt); if (vasca.copia.giri >= 4 && vasca.copia.fino === vasca.ops.length && !vasca.lavoro) { stampa.grezza = false; const p = [...stampa.punto]; ritira(); stampa.punto = p; stampa.grezza = false; } });
scene.vasca = {
  entra() { if (!vasca?.ok) return; vasca.attiva = true; if (!vasca.iniziata) { vasca.iniziata = true; vasca.calma = ridotto; vasca.pioggia(74, ridotto ? 0.02 : 2.1, 0.12); if (!ridotto) vasca.dopo(2.9, () => { if (!toccata) dimostra(); }); } },
  passo(p, dt) { if (!vasca?.ok) return; vasca.passo(dt); if (!ridotto && !toccata && vasca.iniziata && !vasca.occupata) { attesaMano += dt; if (attesaMano > 5 && prove < 3) { attesaMano = 0; dimostra(); } }
    const f = Q?.fogli[4]; if (f && Q.ora === 4) { if (f.giro > 0.012 && !posato) { vasca.compi(); posa(null, 0.3); } else if (f.giro === 0 && posato && !gsap.isTweening(vasca) && performance.now() > (Q.viaggio || 0)) alza(); } },
  esce() { if (vasca) vasca.attiva = false; denti.classList.remove('si'); } };
function dimostra() { // finché nessuno tocca, il pettine passa da solo e poi cade qualche goccia
  const a = vasca.asp / 2, o = { ...PETTINE, largo: 0.24 }; prove++; if (prove === 1) { vasca.passata((u) => [a * 0.98 - u * a * 1.12, -0.22 + 0.07 * Math.sin(u * 7)], o, a * 1.2, 0.85); vasca.passata((u) => [-a * 0.14 + u * a * 1.14, 0.2 + 0.07 * Math.sin(u * 7)], o, a * 1.2, 0.95); } else if (prove === 2) { for (let i = 0; i < 7; i++) vasca.dopo(i * 0.28, () => vasca.goccia(-a * 0.55, 0.12, 0.06)); } else vasca.passata((u) => [-a * 0.55 + 0.16 * Math.sin(u * 12.5) * (1 - u * 0.4), -0.42 + u * 0.84], STILO, 1.3, 0.8);
}
if (Q) Q.fogli[4].stampa = () => { if (!stampa.fatta || !posato) return null; const r = acqua.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };

/* ---------- 6. il quaderno con la tua carta ---------- */
let qQuad = null; const cop = $('#copertina'), volo = { k: 0, fatto: -1 }; $('.tele').innerHTML = Object.keys(TELE).map((t, i) => `<button type="button" role="radio" aria-checked="${!i}" tabindex="${i ? -1 : 0}" aria-label="Tela ${dice(t)}" style="--c:${TELE[t][0]}"></button>`).join(''); const segnaTele = scelta($('.tele'), (i) => prendiTela(Object.keys(TELE)[i]));
const base = stampa.base();
quandoVicino($('#quaderno'), async () => {
  await base; if (!luce) { const w = cop.clientWidth || innerWidth, h = cop.clientHeight || innerHeight, vh = tel() ? 2300 : 1235, vw = vh * w / h; await componi(cop, w, h, [1100 - vw / 2, 617 - vh * (tel() ? 0.42 : 0.5), vw, vh], scelte.tela); return; } if (vasca?.iniziata && !stampa.sua) ritira(); const q = new Quadro(cop, { texture: { F: `${M}bianco.webp`, D: `${M}tela-${scelte.tela}.webp`, S: stampa.tela }, valori: { posa: [0.47, 0.5, 1], inv: new Array(12).fill(0), pezzo: [0, 0, 1, 1], giu: 0, carta: 0 }, dpr: 1.5, frag: `
    vec2 su(vec2 p){ vec3 h=vec3(dot(inv[0].xyz,vec3(p,1.)),dot(inv[1].xyz,vec3(p,1.)),dot(inv[2].xyz,vec3(p,1.))); return h.z>0.?h.xy/h.z:vec2(-9.); }
    void main(){ vec2 u=colloca(v,Fd,posa.xy,posa.z), p=u*vec2(2200.,1235.); vec3 c=stesa(F,u); vec2 d=(p-vec2(${TOPPA[0]}.,${TOPPA[1]}.))/vec2(${TOPPA[2]}.,${TOPPA[3]}.); vec2 dd=(p-vec2(${TOPPA[0]}.,${TOPPA[1]}.))/vec2(${TOPPA[2]}.,${TOPPA[3]}.); if(d.x>0.&&d.y>0.&&d.x<1.&&d.y<1.) c=textureLod(D,d,0.).rgb;
      if(carta>0.){ float alto=1.-giu; vec2 so=su(p-vec2(60.,74.)*alto); float eo=max(abs(so.x-.5),abs(so.y-.5))-.5; c*=1.-.42*min(1.,alto*5.)*smoothstep(.02+.10*alto,-.02-.06*alto,eo);
        vec2 s=su(p); float e=max(abs(s.x-.5),abs(s.y-.5))-.5, a=smoothstep(.75,-.75,e/max(fwidth(e),1e-5)); if(a>0.){ vec2 t=pezzo.xy+clamp(s,0.,1.)*pezzo.zw; vec3 k=texture(S,t).rgb; k*=1.+(rumore(p*.9)-.5)*.035+(nuvola(p*.02)-.5)*.03; vec3 posata=k*clamp(c/vec3(.962,.955,.958),0.,1.08)*(1.-.10*exp(-s.x*40.)); vec3 volante=k*(1.-.13*sin(s.x*3.14159*1.1)+.05*s.y); c=mix(c, mix(volante,posata,smoothstep(.75,1.,giu)), a); } }
      o=vec4(c,1.); }` });
  await q.pronta; qQuad = q; if (tel()) q.dpr = 2; q._misura(); nasconti(cop, q); volo.fatto = -1; posaQuaderno(true);
  trascina(cop, { asse: 'x', muovi: ({ dx, dy }) => { const k = 0.835 * cop.clientHeight * q.valori.posa[2]; stampa.sposta(dx / (k * 0.674), dy / k); } }); cop.setAttribute('tabindex', '0'); cop.setAttribute('role', 'img'); cop.setAttribute('aria-label', 'Il quaderno con la tua carta. Con le frecce scegli il pezzo di carta.');
});
function posaQuaderno() { if (!qQuad) return; const W = cop.clientWidth, H = cop.clientHeight; if (!W) return; if (tel()) { const a = $('#quaderno h2').getBoundingClientRect(), b = $('#quaderno .colonna').getBoundingClientRect(), c = cop.getBoundingClientRect(), y0 = a.bottom - c.top + 14, y1 = b.top - c.top - 26, alto = Math.min((y1 - y0) / 0.852, W * 0.94 / 0.705), cx = W * 0.5 - (0.512 - 0.5) * alto * 1.7814; qQuad.set('posa', [cx / W, ((y0 + y1) / 2 - 0.004 * alto) / H, alto / H]); } else { const c = cop.getBoundingClientRect(), sx = $('#quaderno h2').getBoundingClientRect().right - c.left, dx = $('#quaderno .colonna').getBoundingClientRect().left - c.left, alto = Math.min(1, (dx - sx - 66) / (0.667 * H)), mezzo = (sx + dx - 22) / 2; qQuad.set('posa', [clamp(mezzo, 0, Math.max(mezzo, W * 0.488)) / W, 0.5, alto]); } }
function angoliInVolo(k) { // il foglio arriva da sinistra, da dove se n'è andata la pagina, ruota e si posa
  const e = 1 - Math.pow(1 - k, 3), cx = lerp(-520, 1163.6, e), cy = lerp(420, 621.8, e) - Math.sin(e * Math.PI) * 90, an = lerp(-0.62, 0, e), g = lerp(1.32, 1, e), storto = (1 - e) * 90; return ANGOLI.map(([x, y], i) => { const dx = (x - 1163.6) * g, dy = (y - 621.8) * g + [storto, -storto, storto, -storto][i] * 0.5; return [cx + dx * Math.cos(an) - dy * Math.sin(an), cy + dx * Math.sin(an) + dy * Math.cos(an)]; });
}
scene.quaderno = { passo(p, dt, entra) { if (!qQuad) return; posaQuaderno(); const vuole = volo.disegno !== stampa.tela.width + '|' + (stampa.foglio || 0); if ((entra > 0.5 || !Q) && volo.fatto < 0) { volo.fatto = 0; volo.k = ridotto ? 1 : 0; } if (volo.fatto === 0) { volo.k = Math.min(1, volo.k + dt / 1.25); if (volo.k >= 1) volo.fatto = 1; }
  if (entra < 0.4 && volo.fatto === 1 && Q && Q.ora === 4) { volo.fatto = -1; volo.k = 0; } const m = inversa(verso(volo.k >= 1 ? ANGOLI : angoliInVolo(volo.k))), z = Math.sign(m[6] * 1163 + m[7] * 621 + m[8]) || 1; qQuad.set('inv', [m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0].map((x) => x * z)); qQuad.set('giu', dolce(volo.k)); $('#quaderno').classList.toggle('posata', volo.k > 0.7); qQuad.set('carta', volo.k > 0 ? 1 : 0); qQuad.set('pezzo', stampa.pezzo); } };
const VISTA = [570, 24, 1180, 1190];
$('#salva-quaderno').addEventListener('click', async (e) => { const b = e.currentTarget; b.disabled = true; try { const f = await grande(); scarica(await componi(document.createElement('canvas'), 1800, Math.round(1800 * VISTA[3] / VISTA[2]), VISTA, scelte.tela, f), 'il-mio-quaderno.jpg'); } finally { b.disabled = false; } });
$('#salva-carta').addEventListener('click', async (e) => { const b = e.currentTarget; b.disabled = true; try { scarica(await grande(), 'la-mia-carta-marmorizzata.jpg'); } finally { b.disabled = false; } });
async function grande() { // la carta ricalcolata più grande dello schermo; se ci mette troppo si usa quella a schermo
  if (!vasca?.ok || !vasca.ops.length) return stampa.tela; const h = tel() ? 1500 : 1700, w = Math.round(h * vasca.asp), k = Math.min(1, 2400 / w); vasca.forza = false; const v = { via: false }, gira = ciclo((dt) => { if (!v.via && !scene.vasca.dentro) vasca.passo(dt); }); const r = await Promise.race([vasca.stampa(Math.round(w * k), Math.round(h * k)), new Promise((s) => setTimeout(() => s(stampa.tela), 7000))]); v.via = true; gira(); return r; }

/* ---------- 7. restauro ---------- */
const riparo = { q: null, p: 0, meta: 0, mano: false }, tend = $('#tendina'), cv = $('#libro-vecchio');
if (luce) quandoVicino($('#restauro'), async () => {
  cv.style.visibility = tend.style.visibility = 'hidden'; // finché le due foto non sono arrivate si vede il verde del foglio, non un rettangolo nero
  const q = new Quadro(cv, { texture: { A: foto(`${M}restauro`), B: foto(`${M}restauro-dopo`) }, valori: { posa: [0.6, 0.5, 0.9], taglio: 0 }, dpr: 1.5, frag: `void main(){ vec2 u=colloca(v,Ad,posa.xy,posa.z), p=u*vec2(2200.,1235.); float x=p.x-(p.y-617.)*.657-taglio, k=2200./(ris.x*(ris.x/ris.y>0.?1.:1.)); float g=fwidth(x); vec2 dx=dFdx(u),dy=dFdy(u); vec3 a=stesa(A,u,dx,dy), b=stesa(B,u,dx,dy); vec3 c=mix(b,a,smoothstep(-.5,.5,x/g)); c=mix(c,vec3(1.),smoothstep(2.4,1.4,abs(x)/g)*step(-900.,taglio)); o=vec4(c,1.); }` });
  await q.pronta; if (tel()) { q.dpr = 2; q._misura(); } riparo.q = q; nasconti(cv, q); tend.style.visibility = ''; const largo = () => cv.clientHeight * q.valori.posa[2] * 1.7814; const t = { asse: 'x', inizio: ({ x, e }) => { riparo.mano = true; if (e.currentTarget === cv) { const r = cv.getBoundingClientRect(); const y = (e.clientY - r.top) / r.height; riparo.meta = taglioDa((x - r.left) / r.width, y); } }, muovi: ({ dx, tasto }) => { riparo.mano = true; riparo.meta = clamp(riparo.meta + dx / largo() * 2200 / 1220 * (tasto ? 1 : 1)); }, passoTasti: 30 }; trascina(cv, t); trascina(tend, t);
});
const taglioDa = (vx, vy) => { const q = riparo.q, p = q.valori.posa, r = q.canvas.width / q.canvas.height / 1.7814, x = ((vx - p[0]) * r / p[2] + 0.5) * 2200, y = ((vy - p[1]) / p[2] + 0.5) * 1235; return clamp((x - (y - 617) * 0.657 - 530) / 1220); };
scene.restauro = { passo(p, dt, entra) { const q = riparo.q; if (!q) return; const W = cv.clientWidth, H = cv.clientHeight; if (tel()) { const a = $('#restauro h2').getBoundingClientRect(), b = $('#restauro .nota').getBoundingClientRect(), c = cv.getBoundingClientRect(), y0 = a.bottom - c.top + 6, y1 = b.top - c.top - 6, alto = Math.min((y1 - y0) / 0.9, W * 1.1 / (0.69 * 1.7814)); q.set('posa', [0.5 + 0.012 * alto * 1.7814 / W, (y0 + y1) / 2 / H, alto / H]); } else { const alto = Math.min(0.94, W * 0.7 / (0.68 * 1.7814 * H)); q.set('posa', [1 - 0.028 - 0.352 * alto * 1.7814 * H / W, 0.5, alto]); }
  if (!riparo.mano && entra >= 1) riparo.meta = 0.56; riparo.p = segui(riparo.p, riparo.meta, riparo.mano ? 22 : 2.6, dt); const T = 530 + riparo.p * 1220; q.set('taglio', T); const s = q.valori.posa, x = ((T / 2200 - 0.5) * s[2] * 1.7814 * H / W + s[0]) * W, y = s[1] * H; tend.style.transform = `translate(${x}px,${y}px)`; tend.setAttribute('aria-valuenow', Math.round(riparo.p * 100)); } };

/* ---------- 8. scatole ---------- */
const FORME = ['832 215,1243 80,1325 60,1740 148,1722 700,1660 683,1612 725,1465 637,942 765,938 835,848 832', '940 768,1465 636,1613 726,1570 765,1567 905,1420 890,1340 868,1235 935,1103 974,945 850', '1568 768,1665 682,1845 720,1908 661,2107 867,2060 978,2010 1016,1885 905,1810 985,1700 955,1567 918', '1228 960,1338 868,1700 950,1988 1025,1985 1105,1880 1198,1230 1030'];
const accese = $('.accese'), luci = $('.luci'), bScat = $$('.misure button'); accese.innerHTML = FORME.map((f) => `<i style="clip-path:polygon(${f.split(',').map((p) => { const [x, y] = p.split(' '); return `${(x / 22).toFixed(2)}% ${(y / 12.35).toFixed(2)}%`; }).join(',')})"></i>`).join('');
let scat = -1, scatMano = false; function accendi(i) { if (i === scat) return; scat = i; $('#scatole').classList.toggle('scelta-una', i >= 0); [...accese.children].forEach((x, k) => x.classList.toggle('si', k === i)); bScat.forEach((x, k) => x.classList.toggle('ora', k === i)); }
bScat.forEach((b, i) => { ['pointerenter', 'focus', 'click'].forEach((k) => b.addEventListener(k, () => { scatMano = true; accendi(i); })); }); const poligoni = FORME.map((f) => f.split(',').map((p) => p.split(' ').map(Number))), dentroA = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
luci.addEventListener('pointermove', (e) => guarda(e)); luci.addEventListener('pointerdown', (e) => guarda(e)); function guarda(e) { const r = $('.foto-scatole').getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2200, y = (e.clientY - r.top) / r.height * 1235; let k = -1; poligoni.forEach((P, i) => { if (dentroA(P, x, y)) k = i; }); if (k >= 0) { scatMano = true; accendi(k); } else if (e.pointerType === 'mouse' && scatMano) accendi(-1); }
scene.scatole = { passo(p) { if (!scatMano) accendi(p < 0.06 ? -1 : Math.min(3, Math.floor((p - 0.06) / 0.94 * 4.2))); } };

/* ---------- 11. chiedi ---------- */
const tuo = $('#tuo'); let daRifare = true, inCorso = false;
function aggiorna() { daRifare = true; const c = CARTE[scelte.carta][1]; $('#riepilogo').textContent = `${stampa.tua ? 'Copertina marmorizzata da te' : 'Copertina marmorizzata'}, dorso di tela ${dice(scelte.tela)}, pagine ${c}.`; }
async function ritrai() { const w = tuo.clientWidth, h = tuo.clientHeight; if (!w || inCorso) return; inCorso = true; daRifare = false; await base; const d = Math.min(devicePixelRatio || 1, 2), r = w / h, vw = r > 1.05 ? 1170 * r : Math.max(940, 1235 * r), vh = vw / r, vista = [1112 - vw / 2, 621 - vh / 2, vw, vh]; await componi(tuo, Math.round(w * d), Math.round(h * d), vista, scelte.tela); inCorso = false; tuo.versione = stampa.versione; }
scene.chiedi = { passo() { if (daRifare || tuo.versione !== stampa.versione) ritrai(); } }; addEventListener('resize', () => { daRifare = true; });
function chiediDi(che) { $('input[value=corso]').checked = true; $('#testo').value = `Mi interessa il ${che}.`; } if (!Q) $$('[data-chiedi]').forEach((a) => a.addEventListener('click', () => chiediDi(a.dataset.chiedi)));
$('#modulo').addEventListener('submit', (e) => { e.preventDefault(); const m = $('#mail'), o = $('#esito'), ok = m.value.trim() && m.checkValidity(); m.setAttribute('aria-invalid', !ok); o.classList.toggle('no', !ok); o.textContent = ok ? 'Grazie. È una prova: non è partito niente.' : 'Manca un indirizzo email valido.'; if (!ok) m.focus(); });
aggiorna(); segnaTele(0);

/* ---------- via ---------- */
if (!introdotta) html.classList.add('apre');
const barra = $('#attesa i'); const primiFotogrammi = new Promise((ok) => { const t0 = performance.now(), v = () => { const k = Math.max(seq.avanzamento || 0, 0); barra.style.setProperty('--p', Math.min(1, k / 0.27)); if (k >= 0.27 || performance.now() - t0 > (introdotta ? 1200 : 4200)) ok(k >= 0.2); else setTimeout(v, 60); }; v(); });
Promise.all([Promise.race([Promise.all([kvPronta, vestito, document.fonts?.ready]), new Promise((r) => setTimeout(r, 6000))]), primiFotogrammi]).then(([, pieni]) => {
  html.classList.remove('attesa'); html.classList.add('pronta'); ScrollTrigger.refresh(); Q?.misura(); if (location.hash && Q && scenaDi(location.hash.slice(1))) Q.vai(location.hash.slice(1), 0.01); if (!pieni) { introdotta = true; html.classList.remove('apre'); } else apertura();
});
