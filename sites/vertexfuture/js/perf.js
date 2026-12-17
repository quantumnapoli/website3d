// Qualità adattiva: misura il tempo dei fotogrammi e riduce (o rialza) densità di pixel, ombre e particelle.
// Con ?q=high|mid|low la qualità è fissa (screenshot e test comparabili).

export function createPerf({ renderer, profile, particles, director, onChange }) {
  const base = Math.min(window.devicePixelRatio || 1, profile.dprMax);
  const LEVELS = [
    { dpr: base, shadows: true, particles: 1 },
    { dpr: Math.min(base, 1), shadows: true, particles: 1 },
    { dpr: Math.min(base, 0.85), shadows: false, particles: 0.75 },
    { dpr: Math.min(base, 0.7), shadows: false, particles: 0.5 },
    { dpr: Math.min(base, 0.55), shadows: false, particles: 0.4 },
  ];
  const forced = { high: 0, mid: 1, low: 4 }[profile.forcedQuality];
  let level = forced ?? (profile.mobile ? 1 : 0);
  let acc = 0, frames = 0, good = 0, warm = 0;
  const total = particles.points.geometry.attributes.position.count;

  function apply() {
    const L = LEVELS[level];
    renderer.setPixelRatio(L.dpr);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    director.setShadows(L.shadows);
    particles.points.geometry.setDrawRange(0, Math.floor(total * L.particles));
    if (onChange) onChange(level, L);
  }
  apply();

  function tick(dt) {
    if (forced !== undefined || document.hidden) return;
    warm += dt;
    if (warm < 2.5) return; // ignora il riscaldamento (compilazione shader, caricamento font)
    acc += dt; frames++;
    // finestra di misura: 1,2 s oppure 90 fotogrammi (reazione rapida anche su dispositivi lenti)
    if (frames < 90 && acc < 1.2) return;
    const avg = acc / frames;
    acc = 0; frames = 0;
    if (avg > 0.026 && level < LEVELS.length - 1) { level++; good = 0; apply(); }
    else if (avg < 0.0145) { if (++good >= 4 && level > (profile.mobile ? 1 : 0)) { level--; good = 0; apply(); } }
    else good = 0;
  }

  return { tick, get level() { return level; }, apply };
}
