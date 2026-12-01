'use client';
// Effetti «polline e rugiada»: granelli di polline sospesi nella luce che si scostano dal puntatore (anche su touch,
// in numero ridotto) e una goccia di rugiada che segue il cursore e si allunga con la velocità.
// Canvas a densità 1, ~30 fps, fermo quando la scheda è nascosta. Niente con reduced-motion.
import { useEffect, useRef } from 'react';
import { gsap, prefersReducedMotion } from '@lab/kit/motion';
import { onReveal } from '@lab/kit/preloader';

type Mote = { x: number; y: number; r: number; vx: number; vy: number; ph: number; a: number };

export default function Fx() {
  const cv = useRef<HTMLCanvasElement>(null);
  const drop = useRef<HTMLElement>(null);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const canvas = cv.current!;
    const ctx = canvas.getContext('2d')!;
    let raf = 0; let W = 0; let H = 0; let mx = -999; let my = -999; let frame = 0;
    const motes: Mote[] = [];
    const off: Array<() => void> = [];
    const size = () => { W = canvas.width = window.innerWidth; H = canvas.height = window.innerHeight; };
    const stop = onReveal(() => {
      size();
      const n = fine ? 30 : 13;
      for (let i = 0; i < n; i++) motes.push({ x: Math.random() * W, y: Math.random() * H, r: 0.8 + Math.random() * 2.2, vx: 0, vy: 0, ph: Math.random() * 6.28, a: 0.25 + Math.random() * 0.5 });
      gsap.to(canvas, { opacity: 1, duration: 1.6 });
      const tick = () => {
        raf = requestAnimationFrame(tick);
        if (++frame % 2 || document.hidden) return;
        ctx.clearRect(0, 0, W, H);
        const t = frame * 0.012;
        for (const m of motes) {
          // corrente lenta verso l'alto con oscillazione, più la spinta del puntatore
          const dx = m.x - mx; const dy = m.y - my; const d2 = dx * dx + dy * dy;
          if (d2 < 19600) { const f = (1 - d2 / 19600) * 1.4; const d = Math.sqrt(d2) || 1; m.vx += (dx / d) * f; m.vy += (dy / d) * f; }
          m.vx *= 0.93; m.vy *= 0.93;
          m.x += m.vx + Math.sin(t + m.ph) * 0.35;
          m.y += m.vy - 0.22 - m.r * 0.06;
          if (m.y < -10) { m.y = H + 10; m.x = Math.random() * W; }
          if (m.x < -10) m.x = W + 10; else if (m.x > W + 10) m.x = -10;
          const tw = 0.6 + 0.4 * Math.sin(t * 1.7 + m.ph * 3);
          ctx.globalAlpha = m.a * tw;
          ctx.fillStyle = '#f1d9a5';
          ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, 6.283); ctx.fill();
          ctx.globalAlpha = m.a * tw * 0.18;
          ctx.beginPath(); ctx.arc(m.x, m.y, m.r * 3.4, 0, 6.283); ctx.fill();
        }
      };
      raf = requestAnimationFrame(tick);
      window.addEventListener('resize', size);
      off.push(() => window.removeEventListener('resize', size));

      if (fine) {
        const d = drop.current!;
        const qx = gsap.quickTo(d, 'x', { duration: 0.55, ease: 'power3.out' });
        const qy = gsap.quickTo(d, 'y', { duration: 0.55, ease: 'power3.out' });
        let px = 0; let py = 0; let shown = false;
        const move = (e: PointerEvent) => {
          if (e.pointerType !== 'mouse') return;
          mx = e.clientX; my = e.clientY;
          if (!shown) { shown = true; gsap.to(d, { autoAlpha: 1, duration: 0.5 }); }
          qx(e.clientX); qy(e.clientY);
          const sp = Math.min(Math.hypot(e.clientX - px, e.clientY - py), 60);
          const ang = (Math.atan2(e.clientY - py, e.clientX - px) * 180) / Math.PI;
          px = e.clientX; py = e.clientY;
          gsap.to(d, { rotation: ang, scaleX: 1 + sp / 55, scaleY: 1 - sp / 150, duration: 0.25, overwrite: 'auto' });
          gsap.to(d, { scaleX: 1, scaleY: 1, duration: 0.7, delay: 0.12, ease: 'elastic.out(1, 0.5)', overwrite: false });
          d.classList.toggle('is-hot', !!(e.target as Element | null)?.closest?.('a, button, [role="button"], input, label'));
        };
        const leave = () => { shown = false; mx = my = -999; gsap.to(d, { autoAlpha: 0, duration: 0.3 }); };
        window.addEventListener('pointermove', move, { passive: true });
        document.documentElement.addEventListener('pointerleave', leave);
        off.push(() => { window.removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', leave); });
      }
    });
    return () => { stop(); cancelAnimationFrame(raf); off.forEach((f) => f()); };
  }, []);
  return (
    <div className="fx" aria-hidden="true">
      <canvas ref={cv} className="fx-pollen" />
      <i ref={drop} className="fx-dew" />
    </div>
  );
}
