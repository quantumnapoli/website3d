// Colonna sonora: un brano strumentale in loop (generato con ElevenLabs Music), sullo stesso contesto audio dei motori.
// Nel garage suona pieno; in gara scende sotto i motori; ai risultati risale. Si spegne con il pulsante del suono.
import { EngineSound } from './engine-sound.js';

const LEVEL = { menu: 0.55, grid: 0.4, countdown: 0.3, race: 0.2, done: 0.5 };

export function createMusic(url) {
  let ctx = null, gain = null, filter = null, buffer = null, src = null, loading = null;
  let scene = 'menu', muted = false, started = false, volume = 0.7;

  const load = () => loading || (loading = fetch(url).then((r) => r.arrayBuffer()).then((a) => ctx.decodeAudioData(a)).then((b) => { buffer = b; }));

  function apply(fast) {
    if (!gain) return;
    const t = ctx.currentTime;
    const v = muted ? 0 : (LEVEL[scene] ?? 0.4) * volume / 0.7;
    gain.gain.setTargetAtTime(v, t, fast ? 0.05 : 0.6);
    // in gara il brano si fa più scuro e lascia spazio ai motori
    filter.frequency.setTargetAtTime(scene === 'race' || scene === 'countdown' ? 2400 : 18000, t, 0.5);
  }

  return {
    /** dentro un gesto dell'utente: crea (o riprende) il contesto e fa partire il loop */
    async start() {
      if (started) { if (ctx.state === 'suspended') ctx.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = EngineSound.ctx || (EngineSound.ctx = new AC());
      if (ctx.state === 'suspended') await ctx.resume();
      started = true;
      gain = ctx.createGain(); gain.gain.value = 0;
      filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 18000;
      filter.connect(gain).connect(ctx.destination);
      await load();
      src = ctx.createBufferSource();
      src.buffer = buffer; src.loop = true;
      src.connect(filter);
      src.start();
      apply(false);
    },
    /** stato del gioco: menu, grid, countdown, race, done */
    setScene(s) { if (s === scene) return; scene = s; apply(false); },
    setMuted(m) { muted = m; apply(true); },
    /** volume dalle impostazioni (0..1); 0,7 è il livello di partenza */
    setVolume(v) { volume = v; apply(true); },
  };
}
