// NUVOLA — il latte: fluido 2D a tinta piena su canvas.
// Una superficie a colonne con molle (onde che si propagano), gocce con gravità che si allungano in caduta,
// schizzi quando cadono nel latte, risposta al puntatore. Niente sfumature: una sola tinta piatta.

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export class Milk {
  constructor(canvas, color = '#fff7e6') {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.color = color;
    this.level = 0;          // obiettivo: frazione dello schermo coperta dal basso (può superare 1)
    this.by = 0;             // quota attuale della superficie in px dall'alto
    this.agit = 0;           // agitazione: cresce quando il livello si muove in fretta
    this.drops = [];
    this.sink = null;        // { x0, x1, y }: le gocce che ci entrano spariscono (la tazza)
    this.ptr = { x: -999, y: -999, vx: 0, vy: 0 };
    this.on = false;
    this.t = 0;
    this.resize();
    this.by = this.H;
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.W = window.innerWidth; this.H = window.innerHeight; this.dpr = dpr;
    this.canvas.width = Math.round(this.W * dpr); this.canvas.height = Math.round(this.H * dpr);
    this.N = clamp(Math.round(this.W / 16), 36, 96);
    this.h = new Float32Array(this.N + 1); this.v = new Float32Array(this.N + 1);
    this.g = 2500 * (this.H / 900);
  }

  enable(on) {
    if (on === this.on) return;
    this.on = on;
    this.canvas.style.display = on ? 'block' : 'none';
    if (!on) { this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height); this.drops.length = 0; }
  }

  /** Porta subito la superficie al livello dato, senza onde. */
  snap(level) { this.level = level; this.by = this.H * (1 - level); this.h.fill(0); this.v.fill(0); }

  /** Quota della superficie (px dall'alto) alla x data, onde comprese. */
  surfaceAt(x) {
    const f = clamp(x / this.W, 0, 1) * this.N, i = Math.min(this.N - 1, Math.floor(f)), k = f - i;
    return this.by + this.h[i] * (1 - k) + this.h[i + 1] * k + this.wave(x);
  }
  wave(x) {
    const a = 4 + this.agit * 12;
    return Math.sin(x * 0.011 + this.t * 1.7) * a + Math.sin(x * 0.027 - this.t * 2.6) * a * 0.45;
  }

  /** Dà un colpo alla superficie intorno a x (forza in px/frame, positiva verso il basso). */
  poke(x, force, radius = 60) {
    const c = (x / this.W) * this.N, r = Math.max(1, (radius / this.W) * this.N);
    for (let i = Math.max(0, Math.floor(c - r)); i <= Math.min(this.N, Math.ceil(c + r)); i++) {
      const d = Math.abs(i - c) / r;
      if (d < 1) this.v[i] += force * (1 - d * d);
    }
  }

  /** age: secondi già trascorsi dall'uscita (serve a riempire il getto anche quando i fotogrammi sono lenti). */
  emit(x, y, vx, vy, r, quiet = false, age = 0) {
    if (this.drops.length > 520) return;
    if (age > 0) { x += vx * age; y += vy * age + 0.5 * this.g * age * age; vy += this.g * age; }
    this.drops.push({ x, y, vx, vy, r, quiet });
  }

  step(dt) {
    if (!this.on) return;
    this.t += dt;
    const f = Math.min(2, dt * 60), { N, h, v, H, W } = this;
    // livello: segue l'obiettivo con un piccolo ritardo; il movimento agita la superficie
    const target = H * (1 - this.level), before = this.by;
    this.by += (target - this.by) * Math.min(1, dt * 11);
    const speed = Math.abs(this.by - before) / Math.max(dt, 0.001);
    this.agit += (clamp(speed / 900, 0, 1) - this.agit) * Math.min(1, dt * 5);
    // puntatore: se sfiora il latte lo sposta
    const p = this.ptr;
    if (p.x > -500 && p.y > this.surfaceAt(p.x) - 60) this.poke(p.x, clamp(p.vy * 0.012, -6, 6) - Math.min(4, Math.abs(p.vx) * 0.006), 90);
    // molle + propagazione ai vicini
    for (let i = 0; i <= N; i++) { v[i] += (-0.022 * h[i] - 0.035 * v[i]) * f; h[i] += v[i] * f; }
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i <= N; i++) {
        if (i > 0) { const d = 0.16 * (h[i] - h[i - 1]); v[i - 1] += d; h[i - 1] += d; }
        if (i < N) { const d = 0.16 * (h[i] - h[i + 1]); v[i + 1] += d; h[i + 1] += d; }
      }
    }
    // gocce
    const ds = this.drops, s = this.sink;
    for (let k = ds.length - 1; k >= 0; k--) {
      const d = ds[k];
      d.vy += this.g * dt;
      const dx = d.x - p.x, dy = d.y - p.y, dist = Math.hypot(dx, dy);
      if (dist < 110 && dist > 0.01) { const push = (1 - dist / 110) * 5200 * dt; d.vx += (dx / dist) * push; d.vy += (dy / dist) * push; }
      d.x += d.vx * dt; d.y += d.vy * dt;
      let dead = d.y > H + 60 || d.x < -80 || d.x > W + 80;
      if (!dead && s && d.y > s.y && d.x > s.x0 && d.x < s.x1) dead = true;
      if (!dead && this.by < H + 20 && d.vy > 0 && d.y > this.surfaceAt(d.x)) {
        dead = true;
        this.poke(d.x, clamp(d.vy * 0.0035 * (d.r / 8), 0, 5), 30 + d.r * 2);
        if (!d.quiet && d.vy > 500 && ds.length < 300 && Math.random() < 0.1) {
          this.emit(d.x, d.y - 4, (Math.random() - 0.5) * 420, -d.vy * (0.25 + Math.random() * 0.25), d.r * (0.35 + Math.random() * 0.3), true);
        }
      }
      if (dead) { ds[k] = ds[ds.length - 1]; ds.pop(); }
    }
  }

  draw() {
    if (!this.on) return;
    const { ctx, W, H, N, dpr } = this;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = this.color;
    if (this.by < -40 - this.agit * 20) { ctx.fillRect(0, 0, W, H); return; }
    ctx.beginPath();
    if (this.by < H + 30) {
      const step = W / N;
      let px = -step, py = this.by + this.h[0] + this.wave(-step);
      ctx.moveTo(-step, H + 10); ctx.lineTo(px, py);
      for (let i = 0; i <= N + 1; i++) {
        const x = i * step, y = this.by + this.h[Math.min(N, i)] + this.wave(x);
        ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
        px = x; py = y;
      }
      ctx.lineTo(W + step, py); ctx.lineTo(W + step, H + 10); ctx.closePath();
    }
    for (const d of this.drops) {
      const sp = Math.hypot(d.vx, d.vy), st = 1 + Math.min(1.1, sp / 1700);   // in caduta si allunga
      const rx = d.r / Math.sqrt(st), ry = d.r * st, a = Math.atan2(d.vy, d.vx) - Math.PI / 2;
      ctx.moveTo(d.x + rx, d.y);
      ctx.ellipse(d.x, d.y, rx, ry, sp > 40 ? a : 0, 0, Math.PI * 2);
    }
    ctx.fill();
  }
}
