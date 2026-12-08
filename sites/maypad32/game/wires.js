// Mondo 2, il boss: un groviglio di cavetti da breadboard con la fisica (corde Verlet) sopra la foto di MAYpad32.
// I fili oscillano, si scansano quando ci passi vicino e si tagliano con un colpo veloce di mouse o dito.
// Le due metà penzolano, poi cadono. Senza fili resta la scheda: è il K.O.
const COLORS = ['#ff3b4e', '#ffd23f', '#29d98c', '#3a86ff', '#ff8c42', '#f1f1f1', '#b06bff', '#22e4ff'];
const G = 1500;            // gravità in px/s² (spazio CSS)
const ITER = 10;

export function createWires(canvas, { count = 12, onCut, onKO, reduced = false } = {}) {
  const g = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1;
  let ropes = [];
  const parts = [];
  const trail = [];
  let total = count, cut = 0, ko = false, raf = 0, visible = false, last = 0, acc = 0;
  const ptr = { x: -999, y: -999, px: -999, py: -999, v: 0, down: false, t: 0 };

  function size() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const nw = Math.max(1, Math.round(r.width)), nh = Math.max(1, Math.round(r.height));
    if (nw === W && nh === H) return;
    const sx = W ? nw / W : 1, sy = H ? nh / H : 1;
    W = nw; H = nh;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    for (const r2 of ropes) for (const p of r2.pts) { p.x *= sx; p.y *= sy; p.ox *= sx; p.oy *= sy; if (p.pin) { p.pin.x *= sx; p.pin.y *= sy; } }
  }

  // un filo: due capi fissati sulla scheda, un po' di lasco perché penda
  function makeRope(i) {
    const rnd = (a, b) => a + Math.random() * (b - a);
    const ax = rnd(0.06, 0.94) * W, ay = rnd(0.08, 0.5) * H;
    let bx = rnd(0.06, 0.94) * W;
    if (Math.abs(bx - ax) < W * 0.22) bx = ax + (ax < W / 2 ? 1 : -1) * W * rnd(0.25, 0.5);
    const by = rnd(0.25, 0.92) * H;
    const n = 18;
    const d = Math.hypot(bx - ax, by - ay);
    const pts = [];
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const x = ax + (bx - ax) * t, y = ay + (by - ay) * t + Math.sin(t * Math.PI) * d * 0.25;
      pts.push({ x, y, ox: x, oy: y, pin: null });
    }
    pts[0].pin = { x: ax, y: ay };
    pts[n].pin = { x: bx, y: by };
    return { pts, rest: (d * 1.22) / n, color: COLORS[i % COLORS.length], w: rnd(4.5, 6.5), cut: false, drop: 0 };
  }

  function reset() {
    size();
    ropes = Array.from({ length: count }, (_, i) => makeRope(i));
    total = count; cut = 0; ko = false;
    parts.length = 0;
  }

  function step(dt) {
    const pv = ptr.v;
    for (const r of ropes) {
      if (r.drop > 0) {
        r.drop -= dt;
        if (r.drop <= 0) r.pts.forEach((p) => { p.pin = null; });
      }
      for (const p of r.pts) {
        if (p.pin) { p.x = p.pin.x; p.y = p.pin.y; continue; }
        const vx = (p.x - p.ox) * 0.992, vy = (p.y - p.oy) * 0.992;
        p.ox = p.x; p.oy = p.y;
        p.x += vx; p.y += vy + G * dt * dt;
        // il cursore li sposta (vento): forte se il movimento è veloce
        const dx = p.x - ptr.x, dy = p.y - ptr.y, d2 = dx * dx + dy * dy;
        if (d2 < 3600 && d2 > 1) {
          const f = (1 - Math.sqrt(d2) / 60) * (reduced ? 0.6 : 1.4 + Math.min(4, pv / 400));
          p.x += (dx / Math.sqrt(d2)) * f; p.y += (dy / Math.sqrt(d2)) * f;
        }
      }
      for (let it = 0; it < ITER; it++) {
        const P = r.pts;
        for (let k = 0; k < P.length - 1; k++) {
          const a = P[k], b = P[k + 1];
          const dx = b.x - a.x, dy = b.y - a.y;
          const d = Math.hypot(dx, dy) || 0.001;
          const diff = (d - r.rest) / d;
          const ia = a.pin ? 0 : 1, ib = b.pin ? 0 : 1;
          const s = ia + ib; if (!s) continue;
          a.x += dx * diff * (ia / s); a.y += dy * diff * (ia / s);
          b.x -= dx * diff * (ib / s); b.y -= dy * diff * (ib / s);
        }
      }
    }
    // via i pezzi caduti fuori dal riquadro
    ropes = ropes.filter((r) => r.pts.some((p) => p.y < H + 60));
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.life -= dt; p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.life <= 0) parts.splice(i, 1);
    }
    for (let i = trail.length - 1; i >= 0; i--) { trail[i].life -= dt; if (trail[i].life <= 0) trail.splice(i, 1); }
  }

  // segmento-segmento: restituisce il parametro t sul primo segmento, o -1
  function hit(ax, ay, bx, by, cx, cy, dx, dy) {
    const r1x = bx - ax, r1y = by - ay, r2x = dx - cx, r2y = dy - cy;
    const den = r1x * r2y - r1y * r2x;
    if (Math.abs(den) < 1e-6) return -1;
    const t = ((cx - ax) * r2y - (cy - ay) * r2x) / den;
    const u = ((cx - ax) * r1y - (cy - ay) * r1x) / den;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : -1;
  }

  function cutRope(r, k, x, y) {
    if (r.cut) return;
    const a = r.pts.slice(0, k + 1), b = r.pts.slice(k + 1);
    r.cut = true;
    const i = ropes.indexOf(r);
    const ra = { ...r, pts: a, drop: 0.9 + Math.random() * 0.5 }, rb = { ...r, pts: b, drop: 0.9 + Math.random() * 0.5 };
    ropes.splice(i, 1, ra, rb);
    // un piccolo strappo verso il basso
    for (const p of [a[a.length - 1], b[0]]) { if (p && !p.pin) p.oy = p.y - 6; }
    for (let s = 0; s < 16; s++) parts.push({ x, y, vx: (Math.random() - 0.5) * 520, vy: (Math.random() - 0.9) * 420, life: 0.5 + Math.random() * 0.3, c: Math.random() < 0.5 ? '#fff6b0' : r.color });
    cut += 1;
    onCut?.(total - cut, total, x, y);
    if (cut >= total && !ko) { ko = true; onKO?.(); }
  }

  function trySlash(x0, y0, x1, y1) {
    for (const r of ropes.slice()) {
      if (r.cut || r.pts.length < 2 || !r.pts[0].pin || !r.pts[r.pts.length - 1].pin) continue;
      const P = r.pts;
      for (let k = 0; k < P.length - 1; k++) {
        const t = hit(x0, y0, x1, y1, P[k].x, P[k].y, P[k + 1].x, P[k + 1].y);
        if (t >= 0) { cutRope(r, k, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t); break; }
      }
    }
  }

  function draw() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const r of ropes) {
      const P = r.pts;
      if (P.length < 2) continue;
      g.beginPath();
      g.moveTo(P[0].x, P[0].y);
      for (let k = 1; k < P.length - 1; k++) g.quadraticCurveTo(P[k].x, P[k].y, (P[k].x + P[k + 1].x) / 2, (P[k].y + P[k + 1].y) / 2);
      g.lineTo(P[P.length - 1].x, P[P.length - 1].y);
      g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = r.w + 3; g.stroke();
      g.strokeStyle = r.color; g.lineWidth = r.w; g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.2; g.stroke();
      // connettori dupont sui capi fissati
      for (const p of [P[0], P[P.length - 1]]) {
        if (!p.pin) continue;
        g.fillStyle = '#111'; g.fillRect(p.x - 5, p.y - 8, 10, 16);
        g.fillStyle = '#c9c9d6'; g.fillRect(p.x - 1.5, p.y - 12, 3, 5);
      }
    }
    if (trail.length > 1) {
      g.beginPath();
      g.moveTo(trail[0].x, trail[0].y);
      for (const p of trail) g.lineTo(p.x, p.y);
      g.strokeStyle = 'rgba(255,246,176,.85)'; g.lineWidth = 3; g.shadowColor = '#22e4ff'; g.shadowBlur = 14; g.stroke();
      g.shadowBlur = 0;
    }
    for (const p of parts) { g.globalAlpha = Math.min(1, p.life * 3); g.fillStyle = p.c; g.fillRect(p.x - 2, p.y - 2, 4, 4); }
    g.globalAlpha = 1;
  }

  function loop(now) {
    raf = 0;
    if (!visible) return;
    acc += Math.min(80, now - (last || now)); last = now;
    while (acc >= 1000 / 60) { step(1 / 60); acc -= 1000 / 60; }
    ptr.v *= 0.85;
    draw();
    raf = requestAnimationFrame(loop);
  }

  const toLocal = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  canvas.addEventListener('pointermove', (e) => {
    const p = toLocal(e);
    const now = performance.now();
    const dt = Math.max(1, now - ptr.t) / 1000;
    if (ptr.t && ptr.x > -900) {
      const d = Math.hypot(p.x - ptr.x, p.y - ptr.y);
      ptr.v = d / dt;
      // un fendente: veloce col mouse, o qualsiasi trascinamento col dito
      const slash = e.pointerType === 'mouse' ? ptr.v > 900 || (ptr.down && ptr.v > 200) : ptr.down && d > 2;
      if (slash) {
        trySlash(ptr.x, ptr.y, p.x, p.y);
        trail.push({ x: p.x, y: p.y, life: 0.16 });
        if (trail.length > 12) trail.shift();
      }
    }
    ptr.x = p.x; ptr.y = p.y; ptr.t = now;
  });
  canvas.addEventListener('pointerdown', (e) => { ptr.down = true; const p = toLocal(e); ptr.x = p.x; ptr.y = p.y; ptr.t = performance.now(); });
  const up = () => { ptr.down = false; };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerleave', () => { up(); ptr.x = -999; ptr.y = -999; ptr.t = 0; });

  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) { size(); if (!ropes.length && !ko) reset(); if (!raf) { last = 0; raf = requestAnimationFrame(loop); } }
  }).observe(canvas);
  window.addEventListener('resize', size);

  return {
    // alternativa da tastiera: taglia un filo a caso, a metà
    cutOne() {
      const live = ropes.filter((r) => !r.cut && r.pts.length > 2 && r.pts[0].pin && r.pts[r.pts.length - 1].pin);
      if (!live.length) return;
      const r = live[Math.floor(Math.random() * live.length)];
      const k = Math.floor(r.pts.length / 2);
      cutRope(r, k, r.pts[k].x, r.pts[k].y);
    },
    reset,
    get left() { return total - cut; },
  };
}
