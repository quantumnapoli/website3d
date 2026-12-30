// Pillole: nascono una alla volta al centro e spingono fuori le altre. Piccola simulazione 2D:
// repulsione tra rettangoli, richiamo verso il proprio posto, attrito. Si trascinano e si lanciano.
import { gsap } from './_shared/engine/core.js';

const WORDS = [
  ['nastri', '#ffffff', '#060607'], ['anelli', '#3461ff', '#ffffff'], ['scie di foto', '#060607', '#ffffff'], ['tunnel', '#ff3b47', '#060607'],
  ['stelle filanti', '#ffffff', '#060607'], ['caroselli', '#ff3b47', '#060607'], ['pixel', '#3461ff', '#ffffff'], ['bandiere', '#060607', '#ffffff'],
  ['coriandoli', '#ffffff', '#060607'], ['mezzitoni', '#3461ff', '#ffffff'], ['tamburi', '#ff3b47', '#060607'], ['lenti', '#ffffff', '#060607'],
  ['parole che si ribaltano', '#060607', '#ffffff'], ['voli', '#3461ff', '#ffffff'], ['bottoni', '#ff3b47', '#060607'],
];

export class Pills {
  constructor(box, { onPop } = {}) {
    this.box = box; this.onPop = onPop; this.n = 0; this.active = false;
    this.items = WORDS.map(([t, bg, fg], i) => {
      const el = document.createElement('span');
      el.className = 'pill'; el.textContent = t; el.style.background = bg; el.style.color = fg;
      box.append(el);
      const o = { el, x: 0, y: 0, vx: 0, vy: 0, r: (((i * 37) % 11) / 10 - 0.5) * 0.62, s: 0, on: false, w: 0, h: 0, drag: false };
      el.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'touch') { o.vy -= 900; o.vx += (i % 2 ? 1 : -1) * 260; return; }
        o.drag = true; o.px = e.clientX; o.py = e.clientY; el.setPointerCapture(e.pointerId); e.preventDefault();
      });
      el.addEventListener('pointermove', (e) => { if (!o.drag) return; const dx = e.clientX - o.px, dy = e.clientY - o.py; o.x += dx; o.y += dy; o.vx = dx * 40; o.vy = dy * 40; o.px = e.clientX; o.py = e.clientY; });
      ['pointerup', 'pointercancel'].forEach((n) => el.addEventListener(n, () => { o.drag = false; }));
      return o;
    });
    window.addEventListener('resize', () => this.measure());
    this.measure();
  }

  measure() { this.items.forEach((o) => { o.w = o.el.offsetWidth; o.h = o.el.offsetHeight; }); }

  update(k, ctx) {
    const want = Math.round(k * this.items.length);
    while (this.n < want) { const o = this.items[this.n++]; const a = this.n * 2.4; Object.assign(o, { on: true, x: Math.cos(a) * 14, y: Math.sin(a) * 14, vx: 0, vy: 0 }); o.el.classList.add('is-in'); gsap.killTweensOf(o); gsap.to(o, { s: 1, duration: 0.5, ease: 'back.out(2.2)' }); this.onPop && this.onPop(); }
    while (this.n > want) { const o = this.items[--this.n]; o.on = false; o.el.classList.remove('is-in'); gsap.killTweensOf(o); gsap.to(o, { s: 0, duration: 0.22, ease: 'power2.in' }); }
    const dt = Math.min(ctx.dt, 0.033), I = this.items, W = innerWidth / 2 - 10, H = innerHeight / 2 - 10;
    const top = -H + 60, wide = W > H ? 1 : 0.7;
    for (let i = 0; i < I.length; i++) {
      const a = I[i]; if (!a.on) continue;
      for (let j = i + 1; j < I.length; j++) {
        const b = I[j]; if (!b.on) continue;
        // ingombro del rettangolo ruotato, un po' stretto perché le pillole si accavallino appena
        const ew = (a.w * 0.9 + b.w * 0.9) / 2, eh = (a.h * (1 + Math.abs(a.r) * 1.1) + b.h * (1 + Math.abs(b.r) * 1.1)) / 2 * 0.98;
        const dx = b.x - a.x, dy = b.y - a.y, ox = ew - Math.abs(dx), oy = eh - Math.abs(dy);
        if (ox > 0 && oy > 0) {
          const m = Math.min(a.s, b.s);
          if (ox / ew < (oy / eh) * wide) { const f = Math.sign(dx || 1) * ox * 46 * m; a.vx -= f * dt * 60 * 0.12; b.vx += f * dt * 60 * 0.12; }
          else { const f = Math.sign(dy || (i % 2 ? 1 : -1)) * oy * 46 * m; a.vy -= f * dt * 60 * 0.12; b.vy += f * dt * 60 * 0.12; }
        }
      }
    }
    let alive = 0;
    I.forEach((o, i) => {
      if (o.s > 0.001) alive++;
      if (o.on && !o.drag) {
        // l'ultima nata sta al centro, le altre scivolano verso l'esterno lungo l'angolo aureo
        const r = Math.sqrt((this.n - 1 - i + 0.25) / I.length), a = i * 2.39996 + 0.5;
        const tx = Math.cos(a) * r * Math.max(0, W - o.w * 0.5) * 0.92, ty = Math.sin(a) * r * H * 0.8;
        o.vx += (tx - o.x) * 26 * dt; o.vy += (ty - o.y) * 26 * dt;
        const f = Math.pow(0.003, dt); o.vx *= f; o.vy *= f;
        o.x += o.vx * dt; o.y += o.vy * dt;
        const lx = Math.max(0, W - o.w / 2), ly = H - o.h * 0.7;
        if (o.x > lx) { o.x = lx; o.vx *= -0.4; } if (o.x < -lx) { o.x = -lx; o.vx *= -0.4; }
        if (o.y > ly) { o.y = ly; o.vy *= -0.4; } if (o.y < top + o.h) { o.y = top + o.h; o.vy *= -0.4; }
      }
      o.el.style.opacity = o.s > 0.02 ? 1 : 0;
      o.el.style.transform = `translate(-50%, -50%) translate3d(${o.x.toFixed(1)}px, ${o.y.toFixed(1)}px, 0) rotate(${(o.r + o.vx * 0.00012).toFixed(3)}rad) scale(${o.s.toFixed(3)})`;
    });
    this.active = alive > 0;
  }
}
