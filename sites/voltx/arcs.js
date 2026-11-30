// VOLT X — archi elettrici su canvas 2D (hero e sezione Impulso).
// Risoluzione interna ridotta (0.5×): il bagliore non ha bisogno di dettaglio e il costo resta basso.
// Il bagliore si ottiene sovrapponendo tre passate di spessore diverso in 'lighter', senza shadowBlur.

export class ArcCanvas {
  constructor(canvas, { scale = 0.5 } = {}) {
    this.c = canvas;
    this.ctx = canvas.getContext('2d');
    this.scale = scale;
    this.bolts = [];
    this.next = 0;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const r = this.c.getBoundingClientRect();
    this.w = Math.max(2, Math.round((r.width || innerWidth) * this.scale));
    this.h = Math.max(2, Math.round((r.height || innerHeight) * this.scale));
    this.c.width = this.w;
    this.c.height = this.h;
  }

  /** Spostamento del punto medio: una spezzata che sembra un fulmine. */
  static bolt(x1, y1, x2, y2, disp, depth = 6) {
    let pts = [[x1, y1], [x2, y2]];
    let d = disp;
    for (let k = 0; k < depth; k++) {
      const out = [pts[0]];
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
        const mx = (ax + bx) / 2, my = (ay + by) / 2;
        const nx = -(by - ay), ny = bx - ax;
        const len = Math.hypot(nx, ny) || 1;
        const off = (Math.random() - 0.5) * d;
        out.push([mx + (nx / len) * off, my + (ny / len) * off], pts[i + 1]);
      }
      pts = out;
      d *= 0.55;
    }
    return pts;
  }

  /**
   * Genera un nuovo set di fulmini. mode 'span' = da bordo a bordo (impulso orizzontale),
   * 'burst' = dal centro verso fuori.
   */
  regenerate(intensity, mode, cy) {
    const { w, h } = this;
    this.bolts = [];
    const n = Math.round(1 + intensity * 3);
    for (let i = 0; i < n; i++) {
      let pts;
      if (mode === 'span') {
        const y = h * cy + (Math.random() - 0.5) * h * 0.18;
        pts = ArcCanvas.bolt(-w * 0.02, y + (Math.random() - 0.5) * h * 0.2, w * 1.02, y + (Math.random() - 0.5) * h * 0.2, h * (0.25 + intensity * 0.25), 7);
      } else {
        const cx = w * (0.45 + Math.random() * 0.15), y0 = h * cy;
        const a = Math.random() * Math.PI * 2, r = Math.min(w, h) * (0.25 + Math.random() * 0.45);
        pts = ArcCanvas.bolt(cx, y0, cx + Math.cos(a) * r * 1.6, y0 + Math.sin(a) * r * 0.7, r * 0.5, 6);
      }
      this.bolts.push({ pts, life: 1, main: i === 0 });
      // rami secondari
      const branches = Math.round(intensity * 3);
      for (let b = 0; b < branches; b++) {
        const s = pts[Math.floor(Math.random() * (pts.length - 2)) + 1];
        const a = (Math.random() - 0.5) * 1.8 + (Math.random() < 0.5 ? Math.PI / 2 : -Math.PI / 2);
        const r = h * (0.08 + Math.random() * 0.18);
        this.bolts.push({ pts: ArcCanvas.bolt(s[0], s[1], s[0] + Math.cos(a) * r, s[1] + Math.sin(a) * r, r * 0.6, 4), life: 0.8, main: false });
      }
    }
  }

  draw(time, intensity, { mode = 'span', cy = 0.5, rate = 80 } = {}) {
    const { ctx, w, h } = this;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, h);
    if (intensity <= 0.01) { this.bolts = []; return; }
    if (time * 1000 > this.next) {
      this.regenerate(intensity, mode, cy);
      this.next = time * 1000 + rate * (0.6 + Math.random() * 0.9);
    }
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const s = Math.max(0.6, h / 450);
    const flick = 0.65 + Math.random() * 0.35;
    for (const b of this.bolts) {
      b.life *= 0.9;
      const a = b.life * intensity * flick;
      const passes = b.main
        ? [[14 * s, `rgba(139,44,255,${0.10 * a})`], [5 * s, `rgba(201,166,255,${0.35 * a})`], [1.6 * s, `rgba(244,244,246,${0.95 * a})`]]
        : [[6 * s, `rgba(139,44,255,${0.12 * a})`], [1.2 * s, `rgba(201,166,255,${0.7 * a})`]];
      for (const [lw, col] of passes) {
        ctx.beginPath();
        ctx.moveTo(b.pts[0][0], b.pts[0][1]);
        for (let i = 1; i < b.pts.length; i++) ctx.lineTo(b.pts[i][0], b.pts[i][1]);
        ctx.lineWidth = lw;
        ctx.strokeStyle = col;
        ctx.stroke();
      }
    }
  }

  clear() { this.ctx.clearRect(0, 0, this.w, this.h); this.bolts = []; }
}

/** Oscilloscopio del HUD: una traccia che vibra con la velocità di scroll. */
export class Scope {
  constructor(canvas) {
    this.c = canvas;
    this.ctx = canvas.getContext('2d');
  }

  draw(time, amp, spike) {
    const { ctx } = this;
    const w = this.c.width, h = this.c.height;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(201,166,255,.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= w; x += w / 8) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
    ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2);
    ctx.stroke();
    ctx.beginPath();
    for (let x = 0; x <= w; x += 2) {
      const u = x / w;
      let y = Math.sin(u * 18 + time * 7) * amp * 0.6 + Math.sin(u * 47 - time * 11) * amp * 0.25;
      if (spike > 0 && Math.random() < spike * 0.08) y += (Math.random() - 0.5) * h * 0.9 * spike;
      y = Math.max(-h / 2 + 2, Math.min(h / 2 - 2, y * (h / 2)));
      if (x === 0) ctx.moveTo(x, h / 2 + y); else ctx.lineTo(x, h / 2 + y);
    }
    ctx.strokeStyle = '#C9A6FF';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}
