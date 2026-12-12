// TEMPESTA — loader: un vortice che si forma. Bracci, lunghezza e velocità di rotazione seguono il progresso
// reale delle tappe di caricamento (ctx.load): nessuna attesa artificiale, quando l'ultima tappa è finita si esce.
export function createLoader() {
  const root = document.querySelector('[data-loader]');
  const canvas = root.querySelector('canvas');
  const label = root.querySelector('[data-loader-label]');
  const pct = root.querySelector('[data-loader-pct]');
  const g = canvas.getContext('2d');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let target = 0, shown = 0, angle = 0, last = 0, raf = 0, alive = true;

  function draw(now) {
    if (!alive) return;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    shown += (target - shown) * Math.min(1, dt * 7);
    if (!still) angle += dt * (0.35 + 2.6 * shown);
    const W = canvas.width, c = W / 2;
    g.clearRect(0, 0, W, W);
    g.lineCap = 'round';
    // da due a sei bracci: isobare a spirale spezzate che si allungano dal centro verso l'esterno
    const arms = 2 + Math.floor(shown * 4.001);
    const reach = 0.9 + 5.6 * shown;                 // quanto è lungo ogni braccio (rad)
    for (let a = 0; a < arms; a++) {
      const off = (a / arms) * Math.PI * 2 - angle;
      const fade = a < arms - 1 ? 1 : Math.min(1, (shown * 4.001) % 1 * 3 + (arms === 6 ? 1 : 0));
      for (let th = 0.5; th < reach; th += 0.62) {
        const th1 = Math.min(reach, th + 0.46);
        const far = th / 6.5;
        g.beginPath();
        for (let s = 0; s <= 8; s++) {
          const t = th + (th1 - th) * (s / 8);
          const r = (0.05 + 0.066 * t) * W;
          const x = c + Math.cos(t + off) * r, y = c + Math.sin(t + off) * r;
          if (s === 0) g.moveTo(x, y); else g.lineTo(x, y);
        }
        g.strokeStyle = `rgba(242,247,255,${(0.92 - 0.6 * far) * fade})`;
        g.lineWidth = W * (0.0085 - 0.0035 * far);
        g.stroke();
      }
    }
    // l'occhio si chiude quando il vortice è formato
    if (shown > 0.6) {
      g.beginPath();
      g.arc(c, c, W * 0.022, 0, Math.PI * 2);
      g.strokeStyle = `rgba(255,122,46,${Math.min(1, (shown - 0.6) / 0.3)})`;
      g.lineWidth = W * 0.006;
      g.stroke();
    }
    raf = requestAnimationFrame(draw);
  }
  raf = requestAnimationFrame(draw);

  return {
    progress(v, text) {
      target = v;
      pct.textContent = String(Math.round(v * 100)).padStart(2, '0');
      if (text && text !== 'ready') label.textContent = text;
      if (v >= 1) label.textContent = 'Atmosfera pronta';
    },
    done() {
      root.classList.add('is-done');
      setTimeout(() => { alive = false; cancelAnimationFrame(raf); root.remove(); }, 1000);
    },
  };
}
