'use client';
// Effetti «scintille»: il puntatore è un tizzone. Muovendolo sprizza faville che salgono, tremano e si spengono;
// un clic (o un tocco, su mobile) è un colpo di mantice. Il canvas disegna solo finché ci sono faville vive:
// a riposo non consuma nulla. I bottoni «fuoco» hanno una brace che segue il puntatore. Niente con reduced-motion.
import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '@lab/kit/motion';
import { onReveal } from '@lab/kit/preloader';

type Spark = { x: number; y: number; vx: number; vy: number; life: number; max: number; r: number };
const MAX = 140;

export default function Fx() {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const canvas = cv.current!;
    const ctx = canvas.getContext('2d')!;
    const sparks: Spark[] = [];
    let raf = 0; let running = false; let W = 0; let H = 0; let px = 0; let py = 0; let has = false;
    const off: Array<() => void> = [];
    const size = () => { W = canvas.width = window.innerWidth; H = canvas.height = window.innerHeight; };
    const emit = (x: number, y: number, n: number, power: number) => {
      for (let i = 0; i < n && sparks.length < MAX; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * (power > 3 ? 6.28 : 1.9);
        const s = (0.6 + Math.random() * 1.8) * power;
        const max = 28 + Math.random() * 38;
        sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 0.4, life: max, max, r: 0.7 + Math.random() * 1.7 });
      }
      if (!running) { running = true; raf = requestAnimationFrame(tick); }
    };
    const tick = () => {
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life--;
        if (s.life <= 0) { sparks.splice(i, 1); continue; }
        s.vx = s.vx * 0.965 + (Math.random() - 0.5) * 0.22;
        s.vy = s.vy * 0.965 - 0.045;
        s.x += s.vx; s.y += s.vy;
        const k = s.life / s.max;
        // dal bianco-fiamma all'arancio brace mentre si raffredda
        ctx.fillStyle = k > 0.6 ? '#ffe2b0' : k > 0.3 ? '#ff9a3d' : '#ff5a12';
        ctx.globalAlpha = Math.min(1, k * 1.6);
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r * (0.5 + k * 0.7), 0, 6.283); ctx.fill();
        ctx.globalAlpha = k * 0.16;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 5, 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (sparks.length) raf = requestAnimationFrame(tick); else { running = false; ctx.clearRect(0, 0, W, H); }
    };
    const stop = onReveal(() => {
      size();
      const move = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return;
        if (!has) { has = true; px = e.clientX; py = e.clientY; return; }
        const d = Math.hypot(e.clientX - px, e.clientY - py);
        px = e.clientX; py = e.clientY;
        if (d > 5) emit(e.clientX, e.clientY, Math.min(4, 1 + Math.floor(d / 22)), 1 + Math.min(d / 60, 1.2));
      };
      const down = (e: PointerEvent) => emit(e.clientX, e.clientY, e.pointerType === 'mouse' ? 26 : 16, 3.4);
      window.addEventListener('pointermove', move, { passive: true });
      window.addEventListener('pointerdown', down, { passive: true });
      window.addEventListener('resize', size);
      off.push(() => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerdown', down); window.removeEventListener('resize', size); });

      document.querySelectorAll<HTMLElement>('.btn').forEach((btn) => {
        const m = (e: PointerEvent) => { const r = btn.getBoundingClientRect(); btn.style.setProperty('--hx', `${e.clientX - r.left}px`); btn.style.setProperty('--hy', `${e.clientY - r.top}px`); };
        btn.addEventListener('pointermove', m, { passive: true });
        btn.classList.add('fx-hot');
        off.push(() => { btn.removeEventListener('pointermove', m); btn.classList.remove('fx-hot'); });
      });
    });
    return () => { stop(); cancelAnimationFrame(raf); off.forEach((f) => f()); };
  }, []);
  return <canvas ref={cv} className="fx-sparks" aria-hidden="true" />;
}
