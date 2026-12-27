// Audio dei siti: musica di sottofondo in loop + effetti sonori sintetizzati (Web Audio, nessun file).
// Si attiva da solo se la pagina ha <meta name="w3d-music" content="media/music.mp3" data-loop="20">
// e carica <script type="module" src="_shared/engine/audio.js"></script>. data-loop = durata esatta del loop in secondi,
// data-sfx="off" spegne gli effetti automatici, data-volume = volume della musica (0..1, default 0.4).
// I browser bloccano l'audio finché l'utente non tocca la pagina: la musica parte al primo click/tap/tasto,
// con dissolvenza in entrata. Il pulsante in basso a sinistra la spegne e la riaccende (scelta ricordata).
// API per i siti: window.w3dAudio.set(true | false) dentro un gesto, window.w3dAudio.sfx('whoosh' | 'tick' | 'boom' | 'rise' | 'sizzle' | 'knock' | 'pop' | 'zap', ...parametri)

const KEY = 'w3d-audio';
const readPref = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const writePref = (v) => { try { localStorage.setItem(KEY, v); } catch { /* storage non disponibile */ } };

const CSS = `
.w3d-snd{position:fixed;left:max(16px,env(safe-area-inset-left));bottom:max(16px,env(safe-area-inset-bottom));z-index:9000;
  width:48px;height:48px;border-radius:50%;border:1px solid rgba(255,255,255,.28);background:rgba(10,10,14,.55);
  -webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);color:#fff;display:grid;place-items:center;cursor:pointer;
  padding:0;transition:transform .3s cubic-bezier(.2,.8,.2,1),background .3s}
.w3d-snd:hover{transform:scale(1.08);background:rgba(10,10,14,.75)}
.w3d-snd:focus-visible{outline:2px solid #fff;outline-offset:3px}
.w3d-snd__bars{display:flex;align-items:flex-end;gap:3px;height:16px}
.w3d-snd__bars i{display:block;width:3px;height:4px;border-radius:2px;background:currentColor;transition:height .3s}
.w3d-snd.is-on .w3d-snd__bars i{animation:w3d-eq 1s ease-in-out infinite}
.w3d-snd.is-on .w3d-snd__bars i:nth-child(2){animation-delay:-.35s}
.w3d-snd.is-on .w3d-snd__bars i:nth-child(3){animation-delay:-.7s}
.w3d-snd.is-on .w3d-snd__bars i:nth-child(4){animation-delay:-.15s}
.w3d-snd.is-waiting::after{content:"";position:absolute;inset:-1px;border-radius:50%;border:1px solid rgba(255,255,255,.6);
  animation:w3d-ping 2.2s ease-out infinite}
.w3d-snd__tip{position:absolute;left:58px;white-space:nowrap;font:600 13px/1 system-ui,sans-serif;letter-spacing:.02em;
  padding:8px 12px;border-radius:999px;background:rgba(10,10,14,.7);color:#fff;opacity:0;transform:translateX(-6px);
  transition:opacity .3s,transform .3s;pointer-events:none}
.w3d-snd.is-waiting .w3d-snd__tip,.w3d-snd:hover .w3d-snd__tip{opacity:1;transform:none}
@keyframes w3d-eq{0%,100%{height:4px}50%{height:16px}}
@keyframes w3d-ping{0%{transform:scale(1);opacity:.8}100%{transform:scale(1.6);opacity:0}}
@media (prefers-reduced-motion:reduce){.w3d-snd.is-on .w3d-snd__bars i{animation:none;height:10px}.w3d-snd.is-waiting::after{animation:none}}
`;

export function siteAudio({ src, volume = 0.4, sfx = true, loopSeconds = 0 } = {}) {
  if (window.w3dAudio) return window.w3dAudio;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;

  let ctx = null, master = null, musicGain = null, sfxGain = null, noise = null, crackle = null;
  let buffer = null, source = null, loading = null;
  let wanted = readPref() !== 'off'; // di default l'audio è voluto, ma parte solo al primo gesto
  let started = false;

  // ---------- pulsante ----------
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'w3d-snd';
  btn.innerHTML = '<span class="w3d-snd__bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="w3d-snd__tip"></span>';
  const tip = btn.querySelector('.w3d-snd__tip');
  document.body.appendChild(btn);
  const paint = () => {
    const playing = wanted && started;
    btn.classList.toggle('is-on', playing);
    btn.classList.toggle('is-waiting', wanted && !started);
    btn.setAttribute('aria-pressed', String(playing));
    btn.setAttribute('aria-label', playing ? 'Disattiva audio' : 'Attiva audio');
    tip.textContent = wanted && !started ? 'Attiva l’audio' : playing ? 'Audio on' : 'Audio off';
  };
  paint();

  // ---------- motore ----------
  function ensureCtx() {
    if (ctx) return ctx;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 1; master.connect(ctx.destination);
    musicGain = ctx.createGain(); musicGain.gain.value = 0; musicGain.connect(master);
    sfxGain = ctx.createGain(); sfxGain.gain.value = 0.9; sfxGain.connect(master);
    const len = ctx.sampleRate;
    noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }
  function load() {
    if (!src) return Promise.resolve(null);
    if (!loading) {
      loading = fetch(src).then((r) => r.arrayBuffer())
        .then((ab) => new Promise((res, rej) => ctx.decodeAudioData(ab, res, rej)))
        .then((b) => (buffer = b))
        .catch(() => null);
    }
    return loading;
  }
  async function startMusic() {
    ensureCtx();
    if (ctx.state === 'suspended') await ctx.resume().catch(() => {});
    started = true; paint();
    const b = await load();
    if (!b || !wanted) return;
    if (!source) {
      source = ctx.createBufferSource();
      source.buffer = b; source.loop = true;
      // loop senza buchi: se il decoder non ha tolto il ritardo dell'encoder MP3 (silenzio in testa e coda),
      // il loop va dal primo campione utile per esattamente loopSeconds
      let offset = 0;
      if (loopSeconds && b.duration > loopSeconds + 0.005) {
        const d = b.getChannelData(0);
        const max = Math.min(d.length, Math.round(b.sampleRate * 0.1));
        let i = 0;
        while (i < max && Math.abs(d[i]) < 1e-4) i++;
        offset = i / b.sampleRate;
        source.loopStart = offset;
        source.loopEnd = Math.min(b.duration, offset + loopSeconds);
      }
      source.connect(musicGain);
      source.start(0, offset);
    }
    const t = ctx.currentTime;
    musicGain.gain.cancelScheduledValues(t);
    musicGain.gain.setValueAtTime(musicGain.gain.value, t);
    musicGain.gain.linearRampToValueAtTime(volume, t + 2.5);
  }
  function stopMusic() {
    if (!ctx) return;
    const t = ctx.currentTime;
    musicGain.gain.cancelScheduledValues(t);
    musicGain.gain.setValueAtTime(musicGain.gain.value, t);
    musicGain.gain.linearRampToValueAtTime(0, t + 0.6);
  }

  // primo gesto utile: i browser sbloccano l'audio solo qui
  const gestures = ['pointerdown', 'keydown', 'touchend'];
  const onGesture = (e) => {
    if (e.target && e.target.closest && e.target.closest('.w3d-snd, [data-w3d-mute]')) return; // ci pensa il pulsante (o la scelta "senza audio")
    gestures.forEach((g) => window.removeEventListener(g, onGesture, true));
    if (wanted) startMusic(); else { ensureCtx(); ctx.resume().catch(() => {}); }
  };
  gestures.forEach((g) => window.addEventListener(g, onGesture, true));

  btn.addEventListener('click', () => {
    gestures.forEach((g) => window.removeEventListener(g, onGesture, true));
    if (wanted && started) { wanted = false; writePref('off'); stopMusic(); }
    else { wanted = true; writePref('on'); startMusic(); }
    paint();
  });

  // scheda nascosta: silenzio; al ritorno riprende
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend().catch(() => {});
    else if (wanted && started) ctx.resume().catch(() => {});
  });

  // ---------- effetti sintetizzati ----------
  const live = () => ctx && wanted && started && ctx.state === 'running';
  const out = (g) => { const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null; if (p) { g.connect(p); p.connect(sfxGain); return p; } g.connect(sfxGain); return null; };
  const FX = {
    // soffio filtrato che attraversa lo stereo: cambio di sezione
    whoosh(dur = 0.9, level = 0.16) {
      const t = ctx.currentTime;
      const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.9;
      f.frequency.setValueAtTime(320, t);
      f.frequency.exponentialRampToValueAtTime(2400, t + dur * 0.55);
      f.frequency.exponentialRampToValueAtTime(700, t + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(level, t + dur * 0.45);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g);
      const p = out(g);
      if (p) { p.pan.setValueAtTime(-0.7, t); p.pan.linearRampToValueAtTime(0.7, t + dur); }
      s.start(t); s.stop(t + dur + 0.05);
    },
    // clic breve e morbido: hover e pulsanti
    tick(level = 0.035) {
      const t = ctx.currentTime;
      const o = ctx.createOscillator(); o.type = 'triangle';
      o.frequency.setValueAtTime(1900, t); o.frequency.exponentialRampToValueAtTime(1100, t + 0.05);
      const g = ctx.createGain();
      g.gain.setValueAtTime(level, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
      o.connect(g); out(g); o.start(t); o.stop(t + 0.08);
    },
    // colpo basso con coda di rumore: impatti, esplosioni
    boom(level = 0.5) {
      const t = ctx.currentTime;
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(32, t + 1.1);
      const g = ctx.createGain();
      g.gain.setValueAtTime(level, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
      o.connect(g); out(g); o.start(t); o.stop(t + 1.35);
      const s = ctx.createBufferSource(); s.buffer = noise;
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(1800, t); f.frequency.exponentialRampToValueAtTime(120, t + 0.8);
      const gn = ctx.createGain(); gn.gain.setValueAtTime(level * 0.5, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      s.connect(f); f.connect(gn); out(gn); s.start(t); s.stop(t + 0.95);
    },
    // salita di tensione: prima di un'apertura
    rise(dur = 1.6, level = 0.12) {
      const t = ctx.currentTime;
      const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.Q.value = 4;
      f.frequency.setValueAtTime(200, t); f.frequency.exponentialRampToValueAtTime(5000, t + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(level, t + dur * 0.95); g.gain.linearRampToValueAtTime(0, t + dur + 0.05);
      s.connect(f); f.connect(g); out(g); s.start(t); s.stop(t + dur + 0.1);
    },
    // sfrigolio di piastra: fruscio acuto con scoppiettii, sfuma da solo
    sizzle(dur = 2.2, level = 0.1) {
      const t = ctx.currentTime;
      if (!crackle) {
        const n = Math.round(ctx.sampleRate * 2), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * 0.22;
        for (let i = 0; i < n; i++) {
          if (Math.random() > 0.0016) continue;
          const len = 20 + Math.random() * 180, a = 0.4 + Math.random() * 0.6;
          for (let k = 0; k < len && i + k < n; k++) d[i + k] += (Math.random() * 2 - 1) * a * (1 - k / len);
        }
        crackle = b;
      }
      const s = ctx.createBufferSource(); s.buffer = crackle; s.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1700;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(level, t + 0.06);
      g.gain.setValueAtTime(level, t + dur * 0.35);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); out(g); s.start(t, Math.random()); s.stop(t + dur + 0.05);
    },
    // colpo sordo e corto: conto alla rovescia, poster che sbattono, timbri
    knock(level = 0.3, freq = 95) {
      const t = ctx.currentTime;
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * 0.5, t + 0.18);
      const g = ctx.createGain(); g.gain.setValueAtTime(level, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      o.connect(g); out(g); o.start(t); o.stop(t + 0.26);
      const s = ctx.createBufferSource(); s.buffer = noise;
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
      const gn = ctx.createGain(); gn.gain.setValueAtTime(level * 0.6, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      s.connect(f); f.connect(gn); out(gn); s.start(t, Math.random()); s.stop(t + 0.06);
    },
    // "pop" da cartone: qualcosa che salta fuori con un rimbalzo
    pop(level = 0.14, freq = 420) {
      const t = ctx.currentTime;
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(freq * 0.6, t); o.frequency.exponentialRampToValueAtTime(freq * 2.2, t + 0.07);
      o.frequency.exponentialRampToValueAtTime(freq * 1.6, t + 0.16);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(level, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      o.connect(g); out(g); o.start(t); o.stop(t + 0.2);
    },
    // scarica elettrica: fulmini e lampi
    zap(level = 0.12) {
      const t = ctx.currentTime;
      const s = ctx.createBufferSource(); s.buffer = noise;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 7;
      f.frequency.setValueAtTime(5200, t); f.frequency.exponentialRampToValueAtTime(500, t + 0.45);
      const g = ctx.createGain(); g.gain.setValueAtTime(level * 1.6, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      s.connect(f); f.connect(g); out(g); s.start(t, Math.random() * 0.4); s.stop(t + 0.52);
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.35);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
      const go = ctx.createGain(); go.gain.setValueAtTime(level * 0.5, t); go.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      o.connect(lp); lp.connect(go); out(go); o.start(t); o.stop(t + 0.37);
    },
  };
  const api = {
    // accende o spegne l'audio dal sito (es. una schermata d'ingresso); va chiamato dentro un gesto dell'utente
    set(on) {
      gestures.forEach((g) => window.removeEventListener(g, onGesture, true));
      wanted = !!on; writePref(wanted ? 'on' : 'off');
      if (wanted) startMusic(); else stopMusic();
      paint();
    },
    sfx(name, ...args) { if (!sfx || !live() || !FX[name]) return; try { FX[name](...args); } catch { /* audio non critico */ } },
    get on() { return wanted && started; },
    get loaded() { return !!buffer; },
    get loop() { return source ? [source.loopStart, source.loopEnd, buffer.duration] : null; },
  };
  window.w3dAudio = api;

  // ---------- effetti automatici, uguali per tutti i siti ----------
  if (sfx) {
    // un soffio quando una nuova sezione entra in scena (al massimo uno ogni 0,8 s)
    let last = 0;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const now = performance.now();
        if (now - last < 800) continue;
        last = now;
        api.sfx('whoosh');
      }
    }, { threshold: 0, rootMargin: '-45% 0px -45% 0px' });
    document.querySelectorAll('main > section, body > section').forEach((s) => io.observe(s));
    // tic su link e pulsanti (solo con mouse; su touch basta il tap)
    if (window.matchMedia('(pointer: fine)').matches) {
      let lastTick = 0;
      document.addEventListener('pointerover', (e) => {
        const el = e.target.closest && e.target.closest('a, button, [data-hover]');
        if (!el || el.classList.contains('w3d-snd') || el.contains(e.relatedTarget)) return;
        const now = performance.now();
        if (now - lastTick < 90) return;
        lastTick = now;
        api.sfx('tick');
      });
    }
  }
  return api;
}

// ---------- avvio automatico dal meta della pagina ----------
const musicMeta = document.querySelector('meta[name="w3d-music"]');
if (musicMeta) {
  const go = () => siteAudio({ src: musicMeta.content, sfx: musicMeta.dataset.sfx !== 'off', loopSeconds: +musicMeta.dataset.loop || 0, volume: +musicMeta.dataset.volume || 0.4 });
  if (document.body) go(); else document.addEventListener('DOMContentLoaded', go, { once: true });
}
