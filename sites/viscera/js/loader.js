// VISCERA — caricamento: una cellula che si divide. Lo stadio (1 → 2 → 4 → 8) è il progresso reale delle
// tappe di ctx.load: nessuna attesa aggiunta, il valore mostrato insegue quello vero in pochi fotogrammi.
// Otto cerchi SVG fusi da un filtro a soglia: a ogni divisione ogni cellula si sdoppia lungo un asse diverso.
const HALF = 13;                                        // semidistanza delle prime due divisioni
const COS = Math.cos(-0.2), SIN = Math.sin(-0.2);       // la coltura è appena ruotata: non una griglia
const ease = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

export function createLoader() {
  const root = document.querySelector('[data-loader]');
  const host = root.querySelector('[data-loader-cells]');
  const stageEl = root.querySelector('[data-loader-stage]');
  const pctEl = root.querySelector('[data-loader-pct]');
  const NS = 'http://www.w3.org/2000/svg';
  const dots = [];
  for (let i = 0; i < 8; i++) {
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('r', '1');
    host.appendChild(c);
    dots.push(c);
  }

  let target = 0, shown = 0, raf = 0, finished = null, lastStage = -1, lastPct = -1;
  const doneCbs = [];

  function draw(v) {
    const s = v * 3;                                    // 0..3 divisioni
    const a = [ease(s), ease(s - 1), ease(s - 2)];
    const r = 17 * Math.pow(2, -(a[0] + a[1] + a[2]) / 2.1);
    for (let i = 0; i < 8; i++) {
      // le prime due divisioni aprono un quadrato; la terza sdoppia ogni cellula lungo la propria tangente
      // e la spinge in fuori: le otto cellule finiscono su una corona regolare (una morula vista dall'alto)
      const sx = i & 1 ? 1 : -1, sy = i & 2 ? 1 : -1, st = i & 4 ? 1 : -1;
      let x = sx * HALF * a[0], y = sy * HALF * a[1];
      const len = Math.hypot(x, y) || 1;
      const rx = x / len, ry = y / len;
      x += (rx * 2.2 - ry * st * 8.6) * a[2];
      y += (ry * 2.2 + rx * st * 8.6) * a[2];
      const X = x * COS - y * SIN, Y = x * SIN + y * COS;
      dots[i].setAttribute('transform', `translate(${X.toFixed(2)} ${Y.toFixed(2)}) scale(${r.toFixed(2)})`);
    }
    // l'etichetta cambia quando la divisione si vede (le cellule sono già staccate), non a divisione conclusa
    const n = v >= 0.999 ? 8 : 1 << Math.min(3, Math.floor(s + 0.2));
    if (n !== lastStage) { lastStage = n; stageEl.textContent = n === 1 ? '1 cellula' : `${n} cellule`; }
    const pct = Math.round(v * 100);
    if (pct !== lastPct) { lastPct = pct; pctEl.textContent = String(pct).padStart(3, '0'); }
  }

  let last = 0;
  function tick(now) {
    // inseguimento a tempo (costante di 90 ms), non a fotogrammi: su una macchina lenta non allunga l'attesa
    const dt = last ? Math.min(400, now - last) : 16;
    last = now;
    shown += (target - shown) * (1 - Math.exp(-dt / 90));
    if (target - shown < 0.004) shown = target;
    draw(shown);
    if (shown < 1) raf = requestAnimationFrame(tick);
    else { raf = 0; if (finished) finished(); }
  }
  draw(0);

  return {
    progress(v) {
      target = Math.max(target, v);
      if (!raf && shown < 1) raf = requestAnimationFrame(tick);
    },
    /** Esce quando il valore mostrato ha raggiunto quello vero (pochi fotogrammi), poi dissolve. */
    done() {
      return new Promise((resolve) => {
        const out = () => {
          root.classList.add('is-out');
          root.setAttribute('aria-hidden', 'true');
          doneCbs.forEach((fn) => fn());
          resolve();
        };
        target = 1;
        if (shown >= 1) out();
        else { finished = out; if (!raf) raf = requestAnimationFrame(tick); }
      });
    },
    onDone(fn) { doneCbs.push(fn); },
  };
}
