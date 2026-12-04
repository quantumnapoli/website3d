// Lettere che si sgretolano: passando con il mouse (o il dito) su una lettera dei loghi ANYMA e ÆDEN, la lettera
// si scompone nei punti che la formano, i punti fuggono dal puntatore e poi tornano al loro posto. Nessuno stacco:
// all'inizio i punti coprono la lettera e il tracciato vettoriale sfuma sotto di loro; al ritorno i punti si
// avvicinano, crescono fino a fondersi in una lettera piena e il tracciato riaffiora in dissolvenza mentre loro svaniscono.
// Ogni lettera è un <path> del SVG; i punti si campionano dal tracciato stesso (Path2D sulla tela), solo alla prima
// interazione. Una tela 2D sopra al logo, animata solo quando serve.

const M = 90; // margine della tela attorno al logo (px CSS): i punti possono volare fuori

export function particleLetters(svg, { onBurst, reducedMotion = false } = {}) {
  if (!svg || reducedMotion || !window.Path2D) return;
  const host = svg.parentElement;
  const copy = svg.closest('[data-copy]');
  host.style.position = 'relative';
  const cv = document.createElement('canvas');
  cv.className = 'letters-fx';
  cv.setAttribute('aria-hidden', 'true');
  // fuori dal flusso fin da subito: la tela non deve spostare il logo
  cv.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;pointer-events:none;';
  host.appendChild(cv);
  const ctx = cv.getContext('2d');
  const paths = [...svg.querySelectorAll('path')];
  // solid: 1 = lettera vettoriale, 0 = solo punti
  const L = paths.map((el) => ({ el, d: new Path2D(el.getAttribute('d')), pts: null, on: false, solid: 1, step: 3 }));
  const ease = (x) => x * x * (3 - 2 * x);
  const setVector = (l, v) => {
    if (v >= 1) { l.el.style.opacity = ''; l.el.style.transitionProperty = ''; return; }
    l.el.style.transitionProperty = 'transform';
    l.el.style.opacity = v.toFixed(3);
  };
  let dpr = 1, W = 0, H = 0, box = null, raf = 0, last = 0;
  const ptr = { x: -1e4, y: -1e4, vx: 0, vy: 0, t: 0 };

  const visible = () => document.documentElement.classList.contains('is-entered') && (!copy || copy.classList.contains('is-on'));

  // dimensioni e campionamento: posizioni in px CSS relative al riquadro del logo
  function measure() {
    const r = svg.getBoundingClientRect();
    if (!box || Math.abs(r.width - box.w) > 0.5) {
      box = { w: r.width, h: r.height };
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = r.width + M * 2; H = r.height + M * 2;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      // posizione del logo dentro al contenitore (gli elementi SVG non hanno offsetLeft)
      const hr = host.getBoundingClientRect();
      cv.style.cssText = `position:absolute;left:${(r.left - hr.left - M).toFixed(1)}px;top:${(r.top - hr.top - M).toFixed(1)}px;width:${W}px;height:${H}px;pointer-events:none;`;
      L.forEach((l) => { l.pts = null; });
    }
    return r;
  }
  function sample(l) {
    const vb = svg.viewBox.baseVal;
    const s = box.w / vb.width;
    const off = document.createElement('canvas');
    off.width = Math.ceil(box.w); off.height = Math.ceil(box.h);
    const o = off.getContext('2d', { willReadFrequently: true });
    o.setTransform(s, 0, 0, s, -vb.x * s, -vb.y * s);
    o.fill(l.d);
    const img = o.getImageData(0, 0, off.width, off.height).data;
    const step = box.w > 600 ? 3 : 2;
    l.step = step;
    const pts = [];
    for (let y = 0; y < off.height; y += step) {
      for (let x = (y / step) % 2 ? step / 2 : 0; x < off.width; x += step) {
        if (img[(Math.floor(y) * off.width + Math.floor(x)) * 4 + 3] > 128) pts.push(x, y);
      }
    }
    const n = pts.length / 2;
    l.pts = { n, hx: new Float32Array(n), hy: new Float32Array(n), x: new Float32Array(n), y: new Float32Array(n), vx: new Float32Array(n), vy: new Float32Array(n) };
    for (let i = 0; i < n; i++) { l.pts.hx[i] = l.pts.x[i] = pts[i * 2]; l.pts.hy[i] = l.pts.y[i] = pts[i * 2 + 1]; }
    // riquadro della lettera nel logo
    const bb = l.el.getBBox();
    l.bb = { x: (bb.x - vb.x) * s, y: (bb.y - vb.y) * s, w: bb.width * s, h: bb.height * s };
  }

  function activate(l, lx, ly) {
    if (!l.pts) sample(l);
    const p = l.pts;
    if (!l.on) {
      // la lettera si apre: spinta iniziale verso l'esterno dal punto toccato
      for (let i = 0; i < p.n; i++) {
        const dx = p.x[i] - lx, dy = p.y[i] - ly;
        const d = Math.hypot(dx, dy) + 1;
        const k = Math.max(0, 1 - d / 160) * 9;
        p.vx[i] = (dx / d) * k * (0.6 + Math.random() * 0.8) + (Math.random() - 0.5) * 0.6;
        p.vy[i] = (dy / d) * k * (0.6 + Math.random() * 0.8) + (Math.random() - 0.5) * 0.6;
      }
      l.on = true;
      if (onBurst) onBurst();
    }
    l.hold = true;
    if (!raf) raf = requestAnimationFrame(tick);
  }

  function tick(now = performance.now()) {
    raf = 0;
    const dt = last ? Math.min(0.07, (now - last) / 1000) : 1 / 60;
    const steps = Math.max(1, Math.min(4, Math.round(dt * 60)));
    last = now;
    if (!visible()) {
      L.forEach((l) => { if (l.on) { l.on = false; l.solid = 1; setVector(l, 1); } });
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      return;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const color = getComputedStyle(svg).color;
    let any = false;
    const R = 78, R2 = R * R;
    for (const l of L) {
      if (!l.on) continue;
      any = true;
      const p = l.pts;
      let maxD = 0, sumD = 0;
      for (let i = 0; i < p.n; i++) {
        let vx = p.vx[i], vy = p.vy[i];
        for (let k = 0; k < steps; k++) {
          // il puntatore respinge, la molla riporta a casa
          const dx = p.x[i] - ptr.x, dy = p.y[i] - ptr.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < R2) {
            const d = Math.sqrt(d2) + 0.01;
            const f = (1 - d / R) * 2.2;
            vx += (dx / d) * f + ptr.vx * 0.04 * (1 - d / R);
            vy += (dy / d) * f + ptr.vy * 0.04 * (1 - d / R);
          }
          vx += (p.hx[i] - p.x[i]) * 0.035;
          vy += (p.hy[i] - p.y[i]) * 0.035;
          vx *= 0.86; vy *= 0.86;
          p.x[i] += vx; p.y[i] += vy;
        }
        p.vx[i] = vx; p.vy[i] = vy;
        const off = Math.abs(p.x[i] - p.hx[i]) + Math.abs(p.y[i] - p.hy[i]);
        sumD += off;
        if (off > maxD) maxD = off;
      }
      const meanD = p.n ? sumD / p.n : 0;
      // puntatore sopra la lettera: resta in polvere; lontano e punti quasi a casa: la lettera torna piena
      const near = ptr.x > l.bb.x - 30 && ptr.x < l.bb.x + l.bb.w + 30 && ptr.y > l.bb.y - 30 && ptr.y < l.bb.y + l.bb.h + 30;
      if (l.hold && !near) l.hold = false;
      const home = !l.hold && !near && meanD < 1.2 && maxD < 10;
      l.solid = home ? Math.min(1, l.solid + dt / 0.55) : Math.max(0, l.solid - dt / 0.14);
      // quanto i punti sono raccolti: crescono fino a toccarsi e formare la lettera piena
      const gather = ease(Math.max(0, Math.min(1, 1 - meanD / 7)));
      const size = 1.8 + (l.step + 0.7 - 1.8) * gather;
      const half = size / 2;
      // la lettera vettoriale riaffiora sotto ai punti, poi i punti svaniscono sopra di lei
      setVector(l, ease(Math.min(1, l.solid / 0.6)));
      const dustA = 1 - ease(Math.max(0, (l.solid - 0.45) / 0.55));
      ctx.globalAlpha = dustA;
      ctx.fillStyle = color;
      ctx.beginPath();
      const hot = [];
      for (let i = 0; i < p.n; i++) {
        const sp = p.vx[i] * p.vx[i] + p.vy[i] * p.vy[i];
        if (sp > 2.5) hot.push(i); else ctx.rect(p.x[i] + M - half, p.y[i] + M - half, size, size);
      }
      ctx.fill();
      // i punti più veloci si accendono di blu
      if (hot.length) {
        ctx.fillStyle = '#7fd0ff';
        ctx.beginPath();
        for (const i of hot) ctx.rect(p.x[i] + M - 1.1, p.y[i] + M - 1.1, 2.2, 2.2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (l.solid >= 1) {
        // ricomposta: i punti tornano esattamente a casa e la tela si libera
        l.on = false;
        setVector(l, 1);
        for (let i = 0; i < p.n; i++) { p.x[i] = p.hx[i]; p.y[i] = p.hy[i]; p.vx[i] = p.vy[i] = 0; }
      }
    }
    ptr.vx *= 0.8; ptr.vy *= 0.8;
    if (any) raf = requestAnimationFrame(tick);
    else { ctx.clearRect(0, 0, W, H); last = 0; }
  }

  function move(cx, cy) {
    if (!visible()) return;
    const r = measure();
    const x = cx - r.left, y = cy - r.top;
    const now = performance.now();
    if (now - ptr.t < 100) { ptr.vx = x - ptr.x; ptr.vy = y - ptr.y; }
    ptr.x = x; ptr.y = y; ptr.t = now;
    if (x < -40 || y < -40 || x > r.width + 40 || y > r.height + 40) return;
    for (const l of L) {
      if (!l.pts) sample(l);
      const b = l.bb;
      if (x > b.x - 6 && x < b.x + b.w + 6 && y > b.y - 6 && y < b.y + b.h + 6) activate(l, x, y);
    }
  }
  window.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') move(e.clientX, e.clientY); }, { passive: true });
  // tocco: le dita sgretolano la lettera passando sopra, senza bloccare lo scroll
  const touch = (e) => { const t = e.touches[0]; if (t) move(t.clientX, t.clientY); };
  window.addEventListener('touchstart', touch, { passive: true });
  window.addEventListener('touchmove', touch, { passive: true });
  window.addEventListener('touchend', () => { ptr.x = ptr.y = -1e4; }, { passive: true });
  window.addEventListener('resize', () => { box = null; });
}
