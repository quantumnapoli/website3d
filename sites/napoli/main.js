// Regia della pagina: carica la scena, misura il dispositivo, sceglie la risoluzione e fa partire la ripresa.
// Se il tempo reale non regge (o manca WebGL2) si vede la stessa ripresa resa fuori linea, in video.
const $ = (i) => document.getElementById(i), body = document.body, DUR = 16, PESO = 52.8e6;
const par = new URLSearchParams(location.search), touch = matchMedia('(pointer: coarse)').matches, calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FILM = matchMedia('(pointer: coarse) and (max-width: 940px)').matches ? 'media/ripresa-mobile.mp4' : 'media/ripresa.mp4';
let partita = null, inizio = 0, R = null, modo = 'video', t = 0, ultimo = 0, gira = false, fermo = 0, scala = 1, raf = 0, media = 16, letti = 0;
const film = $('film'), gl = $('gl'), nota = (s) => { $('nota').textContent = s; };

const segna = () => { $('tempo').value = t; $('tempo').style.setProperty('--q', (t / DUR * 100).toFixed(2) + '%'); $('ora').textContent = t.toFixed(1).replace('.', ',') + ' s'; };
function stato(g) { gira = g; const fine = modo !== 'guida' && t >= DUR - .02; body.classList.toggle('is-paused', !g && !fine); body.classList.toggle('is-ended', !g && fine); $('play').setAttribute('aria-label', g ? 'Pausa' : fine ? 'Rivedi dall’inizio' : 'Riproduci'); if (!g) mostra(); }
function vai(g = true) { if (g && modo !== 'guida' && t >= DUR - .02) { t = 0; if (R) R.reset = true; film.currentTime = 0; } if (modo === 'video') { g ? film.play().catch(() => stato(false)) : film.pause(); } ultimo = performance.now(); fermo = 0; stato(g); if (modo !== 'video') { cancelAnimationFrame(raf); raf = requestAnimationFrame(ciclo); } }

function ciclo(ora) {
  if (modo === 'video') return; const ms = Math.max(0, ora - ultimo), dt = Math.min(.1, ms / 1000); ultimo = ora;
  // se durante la discesa la scheda grafica rallenta davvero, si scende di risoluzione invece di andare a scatti
  if (gira && ms < 400) { media += (ms - media) * .06; if (++letti > 45 && media > (modo === 'guida' ? 22 : 27) && scala > .5) { scala = Math.max(.5, scala * .84); letti = 0; media = 16; misura(); R.reset = true; } }
  if (modo === 'guida') { if (gira) partita.passo(dt || 1 / 60); else if (fermo++ < 40) partita.fermo(); else return; }
  else if (gira) { t = Math.min(DUR, t + dt); segna(); R.frame(t, dt || 1 / 60); if (t >= DUR) stato(false); } else if (fermo++ < 40) R.frame(t, 0); else return; // da fermo l'immagine si affina, poi si smette di disegnare
  raf = requestAnimationFrame(ciclo);
}
const misura = () => { const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 2), k = Math.min(d, Math.sqrt(2.1e6 / (w * h))) * scala; R.resize(w * k, h * k); };

function video(motivo = '') {
  modo = 'video'; gl.hidden = true; film.hidden = false; if (!film.src) film.src = FILM; $('modo').textContent = 'Torna al tempo reale'; $('modo').hidden = !R && !!motivo && motivo !== 'touch'; if (!R) $('modo').textContent = 'Avvia in tempo reale'; if (motivo && motivo !== 'touch') nota(motivo);
  film.currentTime = t; body.classList.remove('is-loading'); vai(!calmo);
}
// schermi diversi dal 16:9: il ritaglio del video segue il rider (posizione orizzontale nel fotogramma, in millesimi, ogni 0,25 s)
const RIDER = [514,517,520,520,518,515,513,511,510,510,511,511,513,524,539,554,559,553,535,509,477,459,448,445,448,459,476,498,519,540,558,572,581,582,572,559,536,510,487,457,439,426,423,429,442,464,488,514,538,560,574,583,583,577,564,546,528,506,483,467,456,453,457,469,488];
function ritaglia() {
  const vis = innerWidth / innerHeight / (16 / 9); if (vis >= 1) { film.style.objectPosition = '50% 28%'; return; }   // schermi piu' larghi: si taglia l'asfalto, non la cima del Vesuvio
  const q = Math.min(RIDER.length - 1.001, film.currentTime * 4), i = q | 0, f = q - i, [a, b, c, d] = [-1, 0, 1, 2].map(k => RIDER[Math.max(0, Math.min(RIDER.length - 1, i + k))]), x = (b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))) / 1000 - .018;
  film.style.objectPosition = (Math.max(0, Math.min(1, (x - vis / 2) / (1 - vis))) * 100).toFixed(2) + '% 50%';
}
(function segui() { if (modo === 'video' && !film.hidden && film.readyState) ritaglia(); requestAnimationFrame(segui); })();
film.addEventListener('timeupdate', () => { if (modo === 'video') { t = film.currentTime; segna(); } }); film.addEventListener('ended', () => { t = DUR; segna(); stato(false); }); film.addEventListener('error', () => nota('Il video non si carica. Ricarica la pagina per riprovare.'));

/** Carica la scena e controlla che il dispositivo la regga; se non va, passa al video e lo dice */
async function carica(forza, perche) {
  body.classList.add('is-loading'); film.pause(); $('fase').textContent = 'Carico la strada';
  try {
    if (!R) {
      const { Ripresa } = await import('./js/ripresa.js'), mem = navigator.deviceMemory || 8, n = new Ripresa(gl, { qualita: par.get('q') || (touch || mem < 4 ? 'leggera' : mem < 8 ? 'media' : 'alta') });
      if (!inizio++) gl.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (modo === 'guida') lasciaGuida(); R = partita = null; video('Il tempo reale si è interrotto: ecco la ripresa in video.'); });
      await n.load((b) => { const k = Math.min(1, b / PESO); $('perc').textContent = Math.round(k * 100) + '%'; $('barra').style.transform = `scaleX(${k})`; }); R = n;
      // riscaldamento: compila gli shader e misura il costo reale di un fotogramma, poi adatta la risoluzione
      $('fase').textContent = 'Misuro il dispositivo'; await new Promise(r => setTimeout(r, 30)); misura(); const g = R.r.getContext(), px = new Uint8Array(4), giro = (k) => { const a = performance.now(); for (let i = 0; i < k; i++) R.frame(i / 60, 1 / 60); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); return (performance.now() - a) / k; };
      giro(1); const ms = giro(3); R.costo = ms; scala = Math.max(.5, Math.min(1, Math.sqrt(12.5 / ms))); if (ms * scala * scala > 50 && !forza && !par.has('reale')) { R.r.dispose(); R = null; video(perche); return false; }
    }
    return true;
  } catch (e) { console.warn('tempo reale non disponibile:', e); R = partita = null; video('Il tempo reale non è disponibile su questo browser: ecco la stessa ripresa in video.'); return false; }
}
async function reale(forza = false) {
  if (!await carica(forza, 'Questo dispositivo non regge il tempo reale: ecco la stessa ripresa in video.')) return;
  modo = 'reale'; film.hidden = true; gl.hidden = false; misura(); R.reset = true; $('modo').textContent = 'Guarda il video'; nota(''); R.frame(t, 1 / 60, { reset: true }); body.classList.remove('is-loading'); vai(!calmo);
}
// Guida tu: stessa scena, ma lo skater lo porta chi guarda
async function guida() {
  if (modo === 'guida' || body.classList.contains('is-loading') && R) return; vai(false); const da = modo;
  if (!await carica(false, 'Per guidare serve il tempo reale, e questo dispositivo non lo regge: ecco la ripresa in video.')) return;
  try { const { Partita } = await import('./js/partita.js'); partita ||= new Partita(R, { $, gl, calmo, nota, fine: () => vai(false), rifai }); } catch (e) { console.warn('guida non disponibile:', e); body.classList.remove('is-loading'); nota('La guida non si è caricata. Ricarica la pagina per riprovare.'); return da === 'video' ? video() : vai(false); }
  modo = 'guida'; film.hidden = true; gl.hidden = false; body.classList.add('in-guida'); misura(); partita.entra(); partita.passo(1 / 60); body.classList.remove('is-loading'); gl.focus({ preventScroll: true }); vai(true);
}
function rifai() { partita.daCapo(); gl.focus({ preventScroll: true }); vai(true); }
function lasciaGuida() { vai(false); partita?.esci(); body.classList.remove('in-guida'); modo = 'reale'; }
function esci() { lasciaGuida(); t = 0; segna(); $('guida').focus({ preventScroll: true }); if (touch && !par.has('reale')) video('touch'); else { R.reset = true; $('modo').textContent = 'Guarda il video'; $('modo').hidden = false; vai(!calmo); } }
// comandi
let zitto; function mostra() { body.classList.remove('is-quiet'); clearTimeout(zitto); zitto = setTimeout(() => { if (gira) body.classList.add('is-quiet'); }, 2600); }
for (const e of ['pointermove', 'pointerdown', 'keydown', 'focusin']) addEventListener(e, mostra, { passive: true });
$('play').onclick = () => modo === 'guida' && !$('esito').hidden ? rifai() : vai(!gira); gl.onclick = film.onclick = () => { if (!touch && modo !== 'guida') vai(!gira); };
$('guida').onclick = guida; $('ricomincia').onclick = $('rifai').onclick = rifai; $('esci').onclick = $('basta').onclick = esci;
$('tempo').oninput = (e) => { t = +e.target.value; segna(); if (modo === 'video') { film.pause(); film.currentTime = t; stato(false); } else { R.reset = true; vai(false); } };
$('modo').onclick = () => modo === 'reale' ? (vai(false), video()) : reale(true);
$('pieno').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {}); if (!document.fullscreenEnabled) $('pieno').hidden = true;
addEventListener('keydown', (e) => { if (e.code === 'Escape' && modo === 'guida' && !document.fullscreenElement) esci(); if (e.code === 'Space' && !/BUTTON|INPUT/.test(document.activeElement.tagName)) { e.preventDefault(); vai(!gira); } });
addEventListener('resize', () => { if (R && modo !== 'video') { misura(); fermo = 0; if (!gira) vai(false); } }); document.addEventListener('visibilitychange', () => { if (document.hidden && gira) vai(false); });

// telefoni e tablet: si parte dal video (quasi 53 MB di scena in meno), il tempo reale resta a un tocco
segna(); if (par.has('guida')) guida(); else if (par.has('video') || (touch && !par.has('reale'))) video('touch'); else reale();
window.__napoli = { get r() { return R; }, get modo() { return modo; }, get t() { return t; }, get partita() { return partita; }, get scala() { return scala; } };
