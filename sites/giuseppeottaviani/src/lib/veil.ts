import { gsap } from 'gsap';

/**
 * The curtain between pages: a truncated-square tiling (octagons + the small squares between them,
 * the same geometry as the plan of the instrument) that fills the screen tile by tile from the point
 * that was clicked, and opens again from the centre. Drawn on one canvas, driven by GSAP.
 */
type Tile = { x: number; y: number; r: number; sq: boolean; d: number; j: number };

const OBSIDIAN = [8, 9, 11], CARBON = [44, 46, 51];
const SQ2 = Math.SQRT2;

export class Veil {
  private ctx: CanvasRenderingContext2D;
  private tiles: Tile[] = [];
  private w = 0; private h = 0; private dpr = 1; private cell = 140;
  private state = { p: 0, rings: 0, spin: 0 };
  private origin = { x: 0.5, y: 0.5 };
  private dir: 1 | -1 = 1;
  private tween?: gsap.core.Timeline;
  active = false;

  constructor(private canvas: HTMLCanvasElement, private reduced: boolean) {
    this.ctx = canvas.getContext('2d')!;
    this.resize = this.resize.bind(this);
    window.addEventListener('resize', this.resize);
    this.resize();
  }

  private resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = window.innerWidth; this.h = window.innerHeight;
    this.canvas.width = Math.round(this.w * this.dpr); this.canvas.height = Math.round(this.h * this.dpr);
    this.cell = Math.max(84, Math.min(190, Math.max(this.w, this.h) / 9));
    this.build();
    if (this.active) this.draw();
  }

  private build() {
    const s = this.cell, cols = Math.ceil(this.w / s) + 2, rows = Math.ceil(this.h / s) + 2;
    const ox = (this.w - (cols - 1) * s) / 2, oy = (this.h - (rows - 1) * s) / 2;
    const px = this.origin.x * this.w, py = this.origin.y * this.h;
    const far = Math.hypot(Math.max(px, this.w - px), Math.max(py, this.h - py)) || 1;
    this.tiles = [];
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const x = ox + i * s, y = oy + j * s;
      this.tiles.push({ x, y, r: s / 2 / Math.cos(Math.PI / 8), sq: false, d: Math.hypot(x - px, y - py) / far, j: rnd() });
      const sx = x + s / 2, sy = y + s / 2;
      this.tiles.push({ x: sx, y: sy, r: s * (1 - 1 / SQ2), sq: true, d: Math.hypot(sx - px, sy - py) / far, j: rnd() });
    }
  }

  private poly(x: number, y: number, r: number, n: number, rot: number) {
    const c = this.ctx;
    c.beginPath();
    for (let k = 0; k < n; k++) {
      const a = rot + (k * Math.PI * 2) / n;
      const vx = x + Math.sin(a) * r, vy = y - Math.cos(a) * r;
      if (k) c.lineTo(vx, vy); else c.moveTo(vx, vy);
    }
    c.closePath();
  }

  private draw() {
    const c = this.ctx, { p, rings, spin } = this.state;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.clearRect(0, 0, this.w, this.h);
    if (p <= 0.0005) return;
    const spread = 0.62;
    for (const t of this.tiles) {
      // each tile starts when the wave reaches it; squares follow their octagons, a little jitter breaks the ring
      const delay = (t.d * spread + (t.sq ? 0.07 : 0) + t.j * 0.05) / (1 + 0.12);
      let k = (p * (1 + spread) - delay * (1 + spread)) / 0.42;
      k = k > 1 ? 1 : k;
      // the outline runs ahead of the fill: first the drawing of the plan, then the matter
      let ko = k + 0.55; ko = ko < 0 ? 0 : ko > 1 ? 1 : ko;
      if (ko <= 0) continue;
      const base = t.sq ? 0 : Math.PI / 8;
      if (k < 1) {
        const eo = 1 - Math.pow(1 - ko, 3);
        this.poly(t.x, t.y, t.r * eo, t.sq ? 4 : 8, base + (1 - eo) * (Math.PI / 4) * this.dir);
        c.lineWidth = 1;
        c.strokeStyle = `rgba(241,240,236,${(0.5 * (1 - Math.max(0, k)) * Math.min(1, ko * 3)).toFixed(3)})`;
        c.stroke();
      }
      if (k <= 0) continue;
      const e = 1 - Math.pow(1 - k, 3);
      const scale = e * 1.012; // a hair of overdraw: no seams when the plane is closed
      const m = Math.min(1, k * 1.25);
      const col = OBSIDIAN.map((v, i) => Math.round(CARBON[i] + (v - CARBON[i]) * m * m));
      this.poly(t.x, t.y, t.r * scale, t.sq ? 4 : 8, base + (1 - e) * (Math.PI / 4) * this.dir);
      c.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`;
      c.fill();
      if (k < 1) {
        c.strokeStyle = `rgba(241,240,236,${(0.85 * (1 - k)).toFixed(3)})`;
        c.stroke();
      }
    }
    // when the plane is closed: three concentric octagons draw themselves and turn one side (45°)
    if (rings > 0.001) {
      const cx = this.w / 2, cy = this.h / 2, base = Math.min(this.w, this.h) * 0.3;
      for (let i = 0; i < 3; i++) {
        const k = Math.max(0, Math.min(1, rings * 1.4 - i * 0.2));
        if (k <= 0) continue;
        const r = base * (1 + i * 0.26), rot = Math.PI / 8 + (i % 2 ? -1 : 1) * spin * (Math.PI / 4);
        const len = 2 * r * Math.sin(Math.PI / 8) * 8;
        this.poly(cx, cy, r, 8, rot);
        c.setLineDash([len * k, len]);
        c.lineWidth = 1;
        c.strokeStyle = i === 0 ? `rgba(66,108,255,${0.9 * k})` : `rgba(164,166,170,${(0.42 - i * 0.1) * k})`;
        c.stroke();
        c.setLineDash([]);
      }
    }
  }

  private run(to: number, duration: number, ease: string, dir: 1 | -1) {
    this.tween?.kill();
    this.dir = dir;
    this.active = true;
    this.canvas.style.display = 'block';
    return new Promise<void>((resolve) => {
      this.tween = gsap.timeline({ onUpdate: () => this.draw(), onComplete: () => {
        if (to === 0) { this.active = false; this.canvas.style.display = 'none'; }
        resolve();
      } });
      const d = this.reduced ? 0.01 : duration;
      this.tween.to(this.state, { p: to, duration: d, ease }, 0);
      if (to === 1) this.tween.to(this.state, { rings: 1, spin: 1, duration: this.reduced ? 0.01 : 0.9, ease: 'expo.out' }, d * 0.55);
      else this.tween.to(this.state, { rings: 0, duration: d * 0.35, ease: 'power2.in' }, 0);
    });
  }

  /** closes the plane starting from a point of the screen (0..1) */
  cover(x = 0.5, y = 0.5) {
    this.origin = { x, y };
    this.build();
    this.state.spin = 0;
    return this.run(1, 0.85, 'power2.inOut', 1);
  }

  /** the plane is already closed (loader): no animation */
  set() {
    this.origin = { x: 0.5, y: 0.5 };
    this.build();
    this.state.p = 1; this.state.rings = 0; this.state.spin = 0;
    this.active = true;
    this.canvas.style.display = 'block';
    this.draw();
  }

  /** opens from the centre outwards */
  uncover() {
    // reversing p with the origin in the centre opens the centre last; flip the distances so it opens first
    this.origin = { x: 0.5, y: 0.5 };
    this.build();
    for (const t of this.tiles) t.d = 1 - Math.min(1, t.d * 1.15);
    return this.run(0, 1.05, 'power2.inOut', -1);
  }

  dispose() { this.tween?.kill(); window.removeEventListener('resize', this.resize); }
}
