// Montamondo: le parti da toccare. Trova (le macro), i personaggi da spostare, la scala vera.
import { gsap, ciclo, clamp, lerp, dolce, tratto, segui, foto, immagine, quandoVicino, trascina, telefono, ridotto } from './_shared/engine/film/index.js';
import { stretto, FOTO } from './cantiere.js';
import { tac } from './suono.js';

/* ---------- trova ---------- */
// x, y nella foto (0..1), raggio in frazioni della larghezza, che cosa si dice se lo tocchi. Il primo è quello giusto.
const GIRI = [
  { k: 'eiffel', c: '#b3261e', cerca: 'Trova il cane', trovato: 'Eccolo', punti: [[.479, .882, .026, 'È marrone e sta al guinzaglio.'], [.431, .79, .03, 'Lei ha l’ombrello. Il cane è di un altro.'], [.451, .85, .024, 'Ci sei quasi: lui tiene il guinzaglio.'], [.398, .82, .028, 'Lui guarda la torre e basta.'], [.524, .79, .026, 'Un bambino sul gradino, niente cane.'], [.541, .87, .026, 'Lui scende dal basamento.'], [.31, .68, .05, 'Quello è un albero.']] },
  { k: 'tower', c: '#1d4fb8', cerca: 'Trova chi ha la bici', trovato: 'Eccolo', punti: [[.812, .605, .036, 'Con il berretto, fermo sul marciapiede.'], [.595, .578, .03, 'Impermeabile giallo, a piedi.'], [.632, .56, .02, 'Guarda il fiume.'], [.657, .575, .02, 'Guarda il fiume anche lei.'], [.696, .59, .026, 'Lui si è solo affacciato.'], [.176, .4, .085, 'Quello è un autobus.']] },
  { k: 'colosseo', c: '#8f5200', cerca: 'Trova il bimbo sulle spalle', trovato: 'Eccolo', punti: [[.629, .76, .028, 'Da lì vede meglio di tutti.'], [.663, .835, .022, 'Lui è a piedi e un po’ geloso.'], [.485, .84, .03, 'Un prete, da solo.'], [.368, .885, .024, 'Lei sta fotografando le arcate.'], [.396, .89, .022, 'Lui aspetta che lei finisca la foto.']] },
  { k: 'taj', c: '#a8434a', cerca: 'Trova la signora in azzurro', trovato: 'Eccola', punti: [[.365, .869, .03, 'È appena arrivata sul piazzale.'], [.414, .85, .026, 'Lei è in fucsia.'], [.47, .85, .026, 'Lei è in giallo.'], [.515, .843, .026, 'Lui va dall’altra parte.'], [.579, .87, .022, 'Camicia bianca, niente azzurro.'], [.6, .888, .022, 'Lei è in rosso.']] },
  { k: 'opera', c: '#0b6a5e', cerca: 'Trova chi mangia un panino', trovato: 'Eccolo', punti: [[.54, .872, .036, 'Seduto sul gradino, borsa rossa accanto.'], [.507, .892, .018, 'La borsa è sua. Lui è lì vicino.'], [.23, .648, .028, 'Lui ha fretta.'], [.302, .75, .022, 'Stanno scendendo in due.'], [.318, .757, .02, 'Stanno scendendo in due.'], [.372, .722, .026, 'Lui cammina a mani vuote.']] },
];
export function apriTrova() {
  const sez = document.querySelector('#trova'), lente = sez.querySelector('.lente'), titolo = sez.querySelector('h2'), esito = sez.querySelector('.esito'), altra = sez.querySelector('.salta-foto');
  let lastra = lente.querySelector('.lastra'), n = -1, giro = null, t = null, pronta = false;
  const misura = () => {
    if (!giro) return; const L = lente.clientWidth, A = lente.clientHeight, w = Math.max(L, A * FOTO), h = w / FOTO; giro.w = w; giro.h = h; giro.y = A - h; lastra.style.width = `${w}px`; lastra.style.height = `${h}px`; if (!sez.classList.contains('trovato')) lastra.style.transform = `translate(0px, ${giro.y}px)`; giro.panno = w - L > 40; if (!giro.panno) lente.scrollLeft = 0; else if (stretto() === false) lente.scrollLeft = (w - L) / 2;
    lastra.querySelectorAll('button').forEach((b, i) => { const d = Math.max(46, giro.punti[i][2] * w * 1.7); b.style.width = b.style.height = `${d}px`; });
  };
  async function apri(i) {
    n = (i + GIRI.length) % GIRI.length; const g = GIRI[n], src = foto(`media/${g.k}-macro`); clearTimeout(t); const im = await immagine(src).catch(() => null); if (!im) return; immagine(foto(`media/${GIRI[(n + 1) % GIRI.length].k}-macro`)).catch(() => {});
    giro = { ...g }; sez.classList.remove('trovato'); sez.style.setProperty('--c', g.c); titolo.textContent = g.cerca; const nuova = document.createElement('div'); nuova.className = 'lastra'; nuova.style.transition = 'none'; im.alt = `Particolare della miniatura: ${g.cerca.toLowerCase()}.`; nuova.append(im);
    g.punti.forEach(([x, y, , detto], j) => { const b = document.createElement('button'); b.type = 'button'; b.style.left = `${x * 100}%`; b.style.top = `${y * 100}%`; b.style.zIndex = j ? 1 : 2; b.setAttribute('aria-label', j ? `Guarda qui, punto ${j}` : `Guarda qui, punto ${g.punti.length}`); b.addEventListener('click', (e) => { e.stopPropagation(); tocca(j, detto); }); nuova.append(b); });
    nuova.addEventListener('click', () => { if (sez.classList.contains('trovato')) return; tac('no'); esito.textContent = 'Lì non c’è nessuno.'; });
    lastra.replaceWith(nuova); lastra = nuova; lente.style.overflow = ''; misura(); if (giro.panno && stretto()) lente.scrollLeft = g.k === 'taj' || g.k === 'eiffel' ? giro.w : 0;
    esito.textContent = giro.panno && stretto() ? 'Scorri la foto di lato e toccalo.'.replace('toccalo', g.trovato === 'Eccola' ? 'toccala' : 'toccalo') : `È nella foto. Quando ${g.trovato === 'Eccola' ? 'la' : 'lo'} vedi, tocca${g.trovato === 'Eccola' ? 'la' : 'lo'}.`; lente.offsetWidth; nuova.style.transition = ''; altra.textContent = 'Un’altra foto';
  }
  function tocca(j, detto) {
    if (sez.classList.contains('trovato')) return; esito.textContent = detto; if (j) { tac('no'); return; }
    tac('omino', .3); setTimeout(() => tac('omino', .9), 90); sez.classList.add('trovato'); titolo.textContent = giro.trovato;
    const L = lente.clientWidth, A = lente.clientHeight, sx = lente.scrollLeft, s = telefono ? 1.9 : 2.3, [x, y] = giro.punti[0]; lente.style.overflow = 'hidden';
    const X = clamp(sx + L / 2 - x * giro.w * s, sx + L - giro.w * s, sx), Y = clamp(A * .52 - y * giro.h * s, A - giro.h * s, 0); lastra.style.transform = `translate(${X}px, ${Y}px) scale(${s})`; altra.textContent = n === GIRI.length - 1 ? 'Ricomincia' : 'Cerca ancora';
  }
  altra.addEventListener('click', () => apri(n + 1)); new ResizeObserver(misura).observe(lente);
  quandoVicino(sez, () => { if (!pronta) { pronta = true; apri(0); } });
  return { apri, tocca: () => tocca(0, giro.punti[0][3]) };
}

/* ---------- i personaggi ---------- */
// nome del file, larghezza e altezza del ritaglio, altezza in scena rispetto a una persona in piedi, posizione (desktop, telefono), etichetta per chi non vede
const GENTE = [
  ['zafferano', 76, 202, .86, [.1, .5], [.12, .2], 'Signora con il sari giallo'],
  ['magenta', 82, 232, .9, [.165, .56], [.33, .27], 'Signora con il sari fucsia'],
  ['passo', 72, 224, .92, [.9, .52], [.88, .22], 'Uomo che cammina'],
  ['azzurra', 98, 266, .95, [.79, .62], [.68, .3], 'Signora con il sari azzurro'],
  ['prete', 176, 474, 1.12, [.27, .8], [.13, .58], 'Prete'],
  ['spalle', 194, 561, 1.34, [.405, .93], [.4, .66], 'Papà con il figlio sulle spalle'],
  ['giallo', 204, 362, .98, [.53, .7], [.64, .6], 'Persona con l’impermeabile giallo, appoggiata'],
  ['ombrello', 226, 390, 1.16, [.655, .92], [.87, .68], 'Signora con l’ombrello rosso'],
  ['giacca', 100, 348, 1.03, [.885, .9], [.2, .97], 'Uomo con la giacca'],
  ['cane', 254, 345, 1.03, [.115, .97], [.47, .985], 'Uomo con il cane al guinzaglio'],
  ['panino', 296, 295, .78, [.775, .985], [.8, .985], 'Uomo seduto che mangia un panino'],
];
export function apriOmini() {
  const sez = document.querySelector('#omini'), piano = sez.querySelector('.piano'); const tutti = [];
  GENTE.forEach(([k, w, h, alto, grande, piccolo, detto]) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'omino'; b.setAttribute('aria-label', `${detto}. Trascina, oppure usa le frecce.`); const i = new Image(); i.src = `media/omini/${k}.webp`; i.width = w; i.height = h; i.alt = ''; i.loading = 'lazy'; b.append(i); piano.append(b); const o = { b, w, h, alto, grande, piccolo, mosso: false }; tutti.push(o);
    trascina(b, { asse: 'xy', passoTasti: 26, inizio: () => { sgombra(); tac('omino', .2, true); }, muovi: ({ dx, dy, vx, tasto }) => { o.x = clamp(o.x + dx / o.L, .03, .97); o.y = clamp(o.y + dy / o.A, .3, 1); o.mosso = true; b.style.setProperty('--g', `${clamp(vx * 7, -9, 9)}deg`); metti(o); if (tasto) tac('omino', .5); }, fine: () => { b.style.setProperty('--g', '0deg'); tac('omino', .6); } });
  });
  const invito = { on: true }; const sgombra = () => { invito.on = false; };
  function metti(o) { const L = o.L, A = o.A, s = lerp(.7, 1.04, o.y), H = o.base * o.alto * s, w = H * o.w / o.h; o.b.style.width = `${w}px`; o.b.style.height = `${H}px`; o.b.style.transform = `translate(${o.x * L - w / 2}px, ${o.y * A - H - 6}px)`; o.b.style.zIndex = Math.round(o.y * 1000); }
  const misura = () => { const L = piano.clientWidth, A = piano.clientHeight, st = stretto(); tutti.forEach((o) => { o.L = L; o.A = A; o.base = st ? Math.min(A * .3, L * .38) : Math.min(A * .5, L * .21); if (!o.mosso) [o.x, o.y] = st ? o.piccolo : o.grande; metti(o); }); };
  misura(); new ResizeObserver(misura).observe(piano);
  // una volta, se nessuno tocca: il signore con il cane fa un passo da solo
  const c = tutti.find((o) => o.b.querySelector('img').src.includes('ombrello')); new IntersectionObserver((v, io) => { if (!v[0].isIntersecting || ridotto) return; io.disconnect(); setTimeout(() => { if (!invito.on) return; c.b.classList.add('preso'); const x = c.x; gsap.to(c, { x: x - (stretto() ? .1 : .06), duration: .9, ease: 'power2.inOut', onUpdate: () => metti(c), onComplete: () => { c.b.classList.remove('preso'); tac('omino', .6); } }); }, 900); }, { threshold: .6 }).observe(piano);
}

/* ---------- la scala vera ---------- */
// quanti metri veri sta mostrando la larghezza di ogni foto (ricavati dalle misure dei monumenti) e dove sta il monumento nella foto
const VERO = {
  eiffel: { m: 676, x: [.268, .733], y: [.03, .98] }, colosseo: { m: 280, x: [.1, .93], y: [.06, .975] }, tower: { m: 280, x: [.05, .97], y: [.195, .8] }, taj: { m: 175, x: [.07, .94], y: [.042, .97] }, opera: { m: 239, x: [.04, .97], y: [.075, .95] },
};
const ORDINE = ['colosseo', 'taj', 'eiffel', 'tower', 'opera'];
export function apriScala() {
  const sez = document.querySelector('#scala'), scena = sez.querySelector('.scena'), h = sez.querySelector('h2'), a = h.querySelector('.a'), b = h.querySelector('.b'); const fig = Object.fromEntries([...sez.querySelectorAll('figure')].map((f) => [f.dataset.k, { f, i: f.querySelector('img'), c: f.querySelector('figcaption') }]));
  let L = 1, A = 1, st = false, due = null; const misura = () => { L = scena.clientWidth; A = scena.clientHeight; st = stretto(); due = piazza(); dai(ora, true); };
  // ogni posto: centro x, linea di terra y, larghezza della foto
  function piazza() {
    const uno = {}, vero = {}; const M = st ? 14 : L * .04;
    if (!st) { const posti = { colosseo: [1.1, 1.2], taj: [.95, 1.24], eiffel: [.92, 1.62], tower: [1.36, 1.12], opera: [1.12, 1.16] }, u = (L - 2 * M) / 5.45; let x = M; ORDINE.forEach((k) => { const v = VERO[k], [q, piu] = posti[k], w = Math.min(u * q * piu / (v.x[1] - v.x[0]), A * .6 * FOTO / (v.y[1] - v.y[0])); uno[k] = [x + u * q / 2, A * .9, w]; x += u * q; });
      const T = Math.min(A * .925, A - 64), S = Math.min((T - h.offsetTop - b.offsetHeight - 14) * FOTO / .95 / 676, (L - 2 * M) / 830), sopra = T - 34 - 280 * S / FOTO * .915 - 88; vero.eiffel = [L * .515, T, 676 * S]; const mezza = .2325 * 676 * S; const dx = L * .515 + mezza, sx = L * .515 - mezza;
      vero.colosseo = [Math.max(M + .415 * 280 * S, sx - .36 * 280 * S), T - 34, 280 * S]; vero.taj = [Math.max(M + .435 * 175 * S, sx - .62 * 175 * S), sopra, 175 * S]; vero.opera = [Math.min(L - M - .465 * 239 * S, dx + .43 * 239 * S), T - 34, 239 * S]; vero.tower = [Math.min(L - M - .46 * 280 * S, dx + .47 * 280 * S), sopra, 280 * S];
    } else { const righe = [['eiffel'], ['colosseo', 'taj'], ['tower', 'opera']], cima = 72 + Math.min(100, Math.max(40, L * .128)) * 1.95 + 22, resto = A - cima - 20, r1 = resto * .42; const w1 = L * .47 / .9; uno.eiffel = [L * .5, cima + r1, Math.min(r1 * FOTO / .95, L * .95 / .465)]; ['colosseo', 'taj'].forEach((k, i) => { uno[k] = [L * (.26 + .48 * i), cima + r1 + resto * .29, w1]; }); ['tower', 'opera'].forEach((k, i) => { uno[k] = [L * (.26 + .48 * i), cima + r1 + resto * .56, w1]; });
      const S = Math.min((L - 24) / 442, (resto * .52) * FOTO / .95 / 676), y0 = cima + 676 * S / FOTO * .95; vero.eiffel = [L * .5, y0, 676 * S]; const q = (A - y0 - 8) / 2, y1 = y0 + q - 40, y2 = y0 + 2 * q - 44; vero.colosseo = [12 + .415 * 280 * S, y1, 280 * S]; vero.tower = [L - 12 - .46 * 280 * S, y1, 280 * S]; vero.taj = [L * .24, y2, 175 * S]; vero.opera = [L * .7, y2, 239 * S]; }
    return { uno, vero };
  }
  let ora = 0, meta = 0;
  function dai(t) {
    ORDINE.forEach((k, i) => { const { i: im, c } = fig[k], v = VERO[k], e = dolce(tratto(t, .12 + i * .03, .72 + i * .03)), P = due.uno[k], Q = due.vero[k], x = lerp(P[0], Q[0], e), y = lerp(P[1], Q[1], e), w = Math.exp(lerp(Math.log(P[2]), Math.log(Q[2]), e)); const cx = (v.x[0] + v.x[1]) / 2; im.style.width = '1000px'; im.style.transform = `translate(${x - cx * w}px, ${y - v.y[1] * w / FOTO}px) scale(${w / 1000})`; c.style.transform = st && k === 'eiffel' ? `translate(${x + w / FOTO * (v.y[1] - v.y[0]) * .39}px, ${y - w / FOTO * (v.y[1] - v.y[0]) * .57}px) translateX(-50%)` : `translate(${x}px, ${y + 6}px) translateX(-50%)`; c.style.opacity = tratto(t, .74, .84); });
    const g = t > .4; a.style.opacity = g ? 0 : 1; b.style.opacity = g ? 1 : 0; a.setAttribute('aria-hidden', g); b.setAttribute('aria-hidden', !g);
  }
  misura(); new ResizeObserver(misura).observe(scena); let vista = false; new IntersectionObserver((v) => { vista = v[0].isIntersecting; }).observe(scena);
  if (ridotto) { ora = 1; dai(1); return () => {}; }
  ciclo((dt) => { if (!vista || Math.abs(meta - ora) < 1e-4) return; ora = segui(ora, meta, 10, dt); dai(ora); }); return (p) => { meta = p; };
}

