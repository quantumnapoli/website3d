'use client';
// Effetti «scia e rotta»: il puntatore naviga. Dietro di sé lascia cerchi d'acqua che si allargano e svaniscono,
// e una piccola bussola lo accompagna: l'ago indica la direzione di marcia e la targhetta legge la rotta in gradi.
// Un clic (o un tocco) è un sasso nell'acqua. Il canvas disegna solo finché c'è acqua mossa. Niente con reduced-motion.
import { useEffect, useRef } from 'react';
import { gsap, prefersReducedMotion } from '@lab/kit/motion';
import { onReveal } from '@lab/kit/preloader';

type Ring = { x: number; y: number; r: number; max: number; a: number; w: number };

export default function Fx() {
  const cv = useRef<HTMLCanvasElement>(null);
  const comp = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const canvas = cv.current!;
    const ctx = canvas.getContext('2d')!;
    const rings: Ring[] = [];
    let raf = 0; let running = false; let W = 0; let H = 0;
    const off: Array<() => void> = [];
    const size = () => { W = canvas.width = window.innerWidth; H = canvas.height = window.innerHeight; };
    const drop = (x: number, y: number, max: number, w: number) => {
      if (rings.length > 46) rings.shift();
      rings.push({ x, y, r: 2, max, a: 0.55, w });
      if (!running) { running = true; raf = requestAnimationFrame(tick); }
    };
    const tick = () => {
      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = '#e39a48';
      for (let i = rings.length - 1; i >= 0; i--) {
        const g = rings[i];
        g.r += (g.max - g.r) * 0.045 + 0.25;
        const k = 1 - g.r / g.max;
        if (k <= 0.02) { rings.splice(i, 1); continue; }
        ctx.globalAlpha = g.a * k;
        ctx.lineWidth = g.w * (0.4 + k);
        // ellisse schiacciata: acqua vista di sbieco
        ctx.beginPath(); ctx.ellipse(g.x, g.y, g.r, g.r * 0.62, 0, 0, 6.283); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      if (rings.length) raf = requestAnimationFrame(tick); else { running = false; ctx.clearRect(0, 0, W, H); }
    };
    const stop = onReveal(() => {
      size();
      window.addEventListener('resize', size);
      const down = (e: PointerEvent) => { drop(e.clientX, e.clientY, 150, 2.2); setTimeout(() => drop(e.clientX, e.clientY, 100, 1.4), 140); };
      window.addEventListener('pointerdown', down, { passive: true });
      off.push(() => { window.removeEventListener('resize', size); window.removeEventListener('pointerdown', down); });
      if (!fine) return;
      const c = comp.current!;
      const needle = c.querySelector<HTMLElement>('.comp-needle')!;
      const read = c.querySelector<HTMLElement>('.comp-read')!;
      const cx = gsap.quickTo(c, 'x', { duration: 0.45, ease: 'power3.out' });
      const cy = gsap.quickTo(c, 'y', { duration: 0.45, ease: 'power3.out' });
      let px = 0; let py = 0; let acc = 0; let head = 0; let shown = false; let lastT = 0;
      let idle = 0;
      const move = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return;
        if (!shown) { shown = true; px = e.clientX; py = e.clientY; gsap.to(c, { autoAlpha: 1, duration: 0.5 }); }
        cx(e.clientX + 30); cy(e.clientY + 30);
        const dx = e.clientX - px; const dy = e.clientY - py; const d = Math.hypot(dx, dy);
        if (d < 3) return;
        px = e.clientX; py = e.clientY; acc += d;
        if (acc > 46) { acc = 0; drop(e.clientX, e.clientY, 44 + Math.min(d * 2.2, 50), 1.3); }
        // rotta: 0° = nord (su), in senso orario; l'ago prende la via più breve
        const deg = (Math.atan2(dx, -dy) * 180) / Math.PI;
        head += ((((deg - head) % 360) + 540) % 360) - 180;
        gsap.to(needle, { rotation: head, duration: 0.5, ease: 'power3.out', overwrite: 'auto' });
        // la targhetta si legge solo in navigazione: da fermi resta la bussola
        read.classList.add('on'); window.clearTimeout(idle); idle = window.setTimeout(() => read.classList.remove('on'), 800);
        if (e.timeStamp - lastT > 90) { lastT = e.timeStamp; read.textContent = `ROTTA ${String(Math.round(((deg % 360) + 360) % 360)).padStart(3, '0')}°`; }
      };
      const leave = () => { shown = false; gsap.to(c, { autoAlpha: 0, duration: 0.3 }); };
      window.addEventListener('pointermove', move, { passive: true });
      document.documentElement.addEventListener('pointerleave', leave);
      off.push(() => { window.removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', leave); });
    });
    return () => { stop(); cancelAnimationFrame(raf); off.forEach((f) => f()); };
  }, []);
  return (
    <div className="fx" aria-hidden="true">
      <canvas ref={cv} className="fx-wake" />
      <div ref={comp} className="comp">
        <svg viewBox="0 0 44 44" width="36" height="36">
          <circle cx="22" cy="22" r="20.5" fill="rgba(15,26,33,.82)" stroke="#e39a48" strokeWidth="1" />
          <path d="M22 3v4M22 37v4M3 22h4M37 22h4" stroke="#a9b8c0" strokeWidth="1" />
          <g className="comp-needle"><path d="M22 7l4.2 15h-8.4z" fill="#e39a48" /><path d="M22 37l4.2-15h-8.4z" fill="#dde3e3" opacity=".7" /></g>
          <circle cx="22" cy="22" r="1.6" fill="#0f1a21" />
        </svg>
        <span className="comp-read">ROTTA 000°</span>
      </div>
    </div>
  );
}
