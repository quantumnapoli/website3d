// Audio di DROID: musica ed effetti presi da Envato Elements (licenza "DROID concept", vedi README).
// Web Audio: la musica gira in loop su un suo bus a volume basso, gli effetti su un bus più alto, così i colpi
// si sentono sopra la base. I browser bloccano l'audio fino al primo gesto: parte dal pulsante del caricamento.

const FILES = {
  music: 'media/music.mp3',
  step: 'media/sfx/step.mp3', land: 'media/sfx/land.mp3', slam: 'media/sfx/slam.mp3', jump: 'media/sfx/jump.mp3',
  boot: 'media/sfx/boot.mp3', slash: 'media/sfx/slash.mp3', joy: 'media/sfx/joy.mp3',
};
const KEY = 'droid-audio';
const MUSIC_VOL = 0.16;   // base bassa: sta sotto gli effetti
const touch = matchMedia('(hover: none) and (pointer: coarse)').matches;

let ctx = null, master = null, musicBus = null, fxBus = null, src = null;
const raw = {}, buf = {};
let on = (() => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } })();
const last = {};

/** scarica i file (senza decodificarli: serve un AudioContext, che nasce al primo gesto); onProgress(0..1) */
export function preload(onProgress) {
  const names = Object.keys(FILES);
  const got = {}, tot = {};
  const tick = () => {
    const a = names.reduce((s, n) => s + (got[n] || 0), 0), b = names.reduce((s, n) => s + (tot[n] || 1), 0);
    onProgress && onProgress(Math.min(1, a / b));
  };
  return Promise.all(names.map(async (n) => {
    try {
      const r = await fetch(FILES[n]);
      tot[n] = +r.headers.get('content-length') || 1;
      const rd = r.body.getReader(), parts = [];
      for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got[n] = (got[n] || 0) + value.length; tick(); }
      raw[n] = await new Blob(parts).arrayBuffer();
      got[n] = tot[n]; tick();
    } catch { got[n] = tot[n] = 1; tick(); }
  }));
}

/** da chiamare dentro un gesto dell'utente: crea il contesto, decodifica, avvia la musica se l'audio è acceso */
export async function unlock() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC || ctx) return;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = touch ? 0.55 : 1; master.connect(ctx.destination);
  musicBus = ctx.createGain(); musicBus.gain.value = 0; musicBus.connect(master);
  fxBus = ctx.createGain(); fxBus.gain.value = 0.9; fxBus.connect(master);
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  await Promise.all(Object.keys(raw).map((n) => new Promise((res) => {
    ctx.decodeAudioData(raw[n].slice(0), (b) => { buf[n] = b; res(); }, () => res());
  })));
  if (on) startMusic();
  paint();
}

function startMusic() {
  if (!ctx || !buf.music) return;
  if (!src) {
    src = ctx.createBufferSource(); src.buffer = buf.music; src.loop = true;
    src.connect(musicBus); src.start();
  }
  const t = ctx.currentTime;
  musicBus.gain.cancelScheduledValues(t); musicBus.gain.setValueAtTime(musicBus.gain.value, t);
  musicBus.gain.linearRampToValueAtTime(MUSIC_VOL, t + 2.2);
  fxBus.gain.setTargetAtTime(0.9, t, 0.05);
}
function stopMusic() {
  if (!ctx) return;
  const t = ctx.currentTime;
  musicBus.gain.cancelScheduledValues(t); musicBus.gain.setValueAtTime(musicBus.gain.value, t);
  musicBus.gain.linearRampToValueAtTime(0, t + 0.6);
  fxBus.gain.setTargetAtTime(0, t, 0.05);
}

/** effetto: vol 0..1, rate (velocità/tono), offset in s, gap minimo tra due ripetizioni dello stesso suono, pan -1..1 */
export function sfx(name, { vol = 0.7, rate = 1, offset = 0, gap = 0.06, pan = 0 } = {}) {
  if (!ctx || !on || !buf[name]) return;
  const t = ctx.currentTime;
  if (last[name] && t - last[name] < gap) return;
  last[name] = t;
  const s = ctx.createBufferSource(); s.buffer = buf[name]; s.playbackRate.value = rate;
  const g = ctx.createGain(); g.gain.value = vol;
  let node = g;
  if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p); node = p; }
  s.connect(g); node.connect(fxBus);
  s.start(t, Math.min(offset, Math.max(0, buf[name].duration - 0.05)));
}

/* pulsante in basso a sinistra: accende e spegne tutto l'audio, la scelta resta nel browser */
let btn = null;
function paint() { if (btn) { btn.classList.toggle('is-on', on && !!ctx); btn.setAttribute('aria-pressed', String(on)); btn.setAttribute('aria-label', on ? 'Spegni l\'audio' : 'Accendi l\'audio'); } }
export function mountButton() {
  btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'snd';
  btn.innerHTML = '<span class="snd__bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
  btn.addEventListener('click', async () => {
    on = !on; try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* storage non disponibile */ }
    if (!ctx) await unlock();
    if (on) startMusic(); else stopMusic();
    paint();
  });
  document.body.appendChild(btn);
  paint();
}
export const audioOn = () => on;
/** scelta dal caricamento ("Entra senza audio" la spegne), ricordata nel browser */
export function setOn(v) { on = !!v; try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* storage non disponibile */ } paint(); }
