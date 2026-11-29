'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { scrollToTarget } from '@lab/kit/motion';
import { ROOMS, SHOP, LAB } from '@/lib/data';

// Pianta della galleria: rettangoli delle sale (viewBox 0 0 120 80)
const PLAN: Record<string, [number, number, number, number]> = {
  ingresso: [0, 42, 40, 38],
  manifesto: [0, 0, 40, 40],
  maestri: [42, 0, 78, 22],
  materia: [42, 24, 36, 26],
  collezione: [80, 24, 40, 26],
  family: [42, 52, 36, 28],
  visita: [80, 52, 22, 28],
  uscita: [104, 52, 16, 28],
};

function go(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const spacer = el.parentElement?.classList.contains('pin-spacer') ? el.parentElement : el;
  scrollToTarget(spacer as HTMLElement);
}

function PlanSvg({ active, onPick, title }: { active: string; onPick: (id: string) => void; title: string }) {
  return (
    <svg viewBox="-1 -1 122 82" role="group" aria-label={title}>
      {ROOMS.map((r) => {
        const [x, y, w, h] = PLAN[r.id];
        return (
          <g
            key={r.id}
            className={`room${active === r.id ? ' on' : ''}`}
            role="link"
            tabIndex={0}
            aria-label={`Sala ${r.n}: ${r.name}`}
            aria-current={active === r.id ? 'location' : undefined}
            onClick={() => onPick(r.id)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(r.id); } }}
          >
            <rect x={x} y={y} width={w} height={h} />
            <text x={x + 3} y={y + 8}>{r.n}</text>
          </g>
        );
      })}
    </svg>
  );
}

export default function Chrome() {
  const [active, setActive] = useState('ingresso');
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const openRef = useRef<HTMLButtonElement>(null);

  // sala corrente: l'ultima sezione il cui bordo superiore ha superato il 45% della finestra
  useEffect(() => {
    let raf = 0;
    const sections = () => Array.from(document.querySelectorAll<HTMLElement>('main [data-room]'));
    const update = () => {
      raf = 0;
      const mid = window.innerHeight * 0.45;
      let cur = 'ingresso';
      for (const s of sections()) if (s.getBoundingClientRect().top <= mid) cur = s.dataset.room!;
      setActive((a) => (a === cur ? a : cur));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(raf); };
  }, []);

  const pick = useCallback((id: string) => { setOpen(false); go(id); }, []);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; openRef.current?.focus(); };
  }, [open]);

  const room = ROOMS.find((r) => r.id === active)!;

  return (
    <>
      <header className="header">
        <a className="brand" href="#ingresso" onClick={(e) => { e.preventDefault(); go('ingresso'); }} aria-label="Caffè OPERA Concept, torna all’ingresso">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/logo-opera.png" alt="Caffè OPERA" width={330} height={126} />
          <span>Concept</span>
        </a>
        <p className="title">The Art of Coffee</p>
        <div className="actions">
          <a className="lab" href={LAB}>← Lab</a>
          <a className="btn solid shop-top" href={SHOP} target="_blank" rel="noopener">Shop <span className="arrow" aria-hidden="true">↗</span></a>
        </div>
      </header>

      <nav className="plan" aria-label="Pianta della galleria">
        <PlanSvg active={active} onPick={pick} title="Pianta della galleria: scegli una sala" />
        <div className="now"><span>Sala {room.n}</span><strong>{room.short}</strong></div>
      </nav>

      <div className="plan-bar">
        <button ref={openRef} type="button" onClick={() => setOpen(true)} aria-expanded={open} aria-controls="pianta">
          <span className="mini" aria-hidden="true">{[0, 1, 2, 3].map((i) => <i key={i} className={i === ROOMS.indexOf(room) % 4 ? 'on' : ''} />)}</span>
          Pianta
        </button>
        <span className="where" aria-live="polite">Sala {room.n} · {room.short}</span>
        <a className="btn solid" href={SHOP} target="_blank" rel="noopener">Shop</a>
      </div>

      <div id="pianta" className="plan-sheet" data-open={open} role="dialog" aria-modal="true" aria-label="Pianta della galleria" hidden={!open}>
        <div className="top">
          <p className="eyebrow">Pianta della galleria</p>
          <button ref={closeRef} type="button" className="close" onClick={() => setOpen(false)}>Chiudi</button>
        </div>
        <PlanSvg active={active} onPick={pick} title="Pianta: scegli una sala" />
        <ol>
          {ROOMS.map((r) => (
            <li key={r.id}>
              <button type="button" onClick={() => pick(r.id)} aria-current={active === r.id ? 'true' : undefined}>
                <span className="n">{r.n}</span><span className="t">{r.name}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </>
  );
}
