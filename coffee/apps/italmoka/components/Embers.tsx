'use client';
// Particelle di brace su canvas 2D: poche, leggere, spente fuori schermo, ferme con reduced-motion.
import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '@lab/kit/motion';
import { deferSetup } from '@/lib/defer';

type P = { x: number; y: number; vx: number; vy: number; r: number; life: number; max: number; tw: number };

export default function Embers({ density = 1, className = '', rush = false }: { density?: number; className?: string; rush?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => deferSetup(() => {
    const c = ref.current!;
    const ctx = c.getContext('2d');
    if (!ctx) return undefined;
    const reduced = prefersReducedMotion();
    const small = window.matchMedia('(max-width: 767px)').matches;
    const dpr = Math.min(window.devicePixelRatio || 1, small ? 1.25 : 1.5);
    let w = 0, h = 0, raf = 0, running = false, last = 0;
    const N = Math.round((small ? 22 : 60) * density);
    const ps: P[] = [];
    // ingresso: all'inizio della rivelazione le braci salgono di slancio, poi tornano al ritmo normale
    let boost = 0;
    const onRush = () => { boost = 1; };
    if (rush && !reduced) window.addEventListener('lab:reveal', onRush);

    const spawn = (p?: P, anywhere = false): P => {
      const q = p ?? ({} as P);
      q.x = Math.random() * w;
      q.y = anywhere ? Math.random() * h : h + Math.random() * 40;
      q.vx = (Math.random() - 0.5) * 0.25;
      q.vy = -(0.25 + Math.random() * 0.7);
      q.r = (0.6 + Math.random() * 1.8) * dpr;
      q.max = 260 + Math.random() * 420;
      q.life = anywhere ? Math.random() * q.max : 0;
      q.tw = Math.random() * Math.PI * 2;
      return q;
    };

    const resize = () => {
      const b = c.getBoundingClientRect();
      w = c.width = Math.max(1, Math.round(b.width * dpr));
      h = c.height = Math.max(1, Math.round(b.height * dpr));
    };
    resize();
    for (let i = 0; i < N; i++) ps.push(spawn(undefined, true));

    const draw = (dt: number) => {
      const sp = 1 + boost * 3.2;
      boost = Math.max(0, boost - 0.007 * dt);
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      for (const p of ps) {
        p.life += dt;
        p.tw += 0.05 * dt;
        p.x += (p.vx + Math.sin(p.tw) * 0.18) * dt * dpr;
        p.y += p.vy * dt * dpr * sp;
        const k = p.life / p.max;
        if (k >= 1 || p.y < -10) { spawn(p); continue; }
        const a = Math.sin(Math.PI * k) * (0.55 + 0.45 * Math.sin(p.tw * 3));
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
        g.addColorStop(0, `rgba(255,214,150,${0.95 * a})`);
        g.addColorStop(0.25, `rgba(255,122,36,${0.6 * a})`);
        g.addColorStop(1, 'rgba(255,80,10,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    };

    const loop = (t: number) => {
      const dt = last ? Math.min(3, (t - last) / 16.67) : 1;
      last = t;
      draw(dt);
      if (running) raf = requestAnimationFrame(loop);
    };

    if (reduced) { draw(0); }
    const io = new IntersectionObserver(([e]) => {
      if (reduced) return;
      if (e.isIntersecting && !running) { running = true; last = 0; raf = requestAnimationFrame(loop); }
      else if (!e.isIntersecting && running) { running = false; cancelAnimationFrame(raf); }
    });
    io.observe(c);
    const ro = new ResizeObserver(() => { resize(); if (reduced) draw(0); });
    ro.observe(c);
    return () => { running = false; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); window.removeEventListener('lab:reveal', onRush); };
  }), [density, rush]);

  return <canvas ref={ref} className={`embers ${className}`} aria-hidden="true" />;
}
