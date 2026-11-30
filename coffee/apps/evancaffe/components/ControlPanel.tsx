'use client';
// Pannello di controllo fisso: targhetta col logo, spie di sezione, lettura % e codice, azioni.
// Su mobile: barra superiore ridotta + dock inferiore a pulsanti larghi.
import { useEffect, useRef } from 'react';
import { initMotion, ScrollTrigger, scrollToTarget } from '@lab/kit/motion';
import { defer } from '@/lib/schedule';

export const SECTIONS = [
  { id: 'macchina', code: '01', label: 'Macchina' },
  { id: 'azienda', code: '02', label: 'Azienda' },
  { id: 'anatomia', code: '03', label: 'Anatomia' },
  { id: 'formati', code: '04', label: 'Formati' },
  { id: 'catalogo', code: '05', label: 'Catalogo' },
  { id: 'processo', code: '06', label: 'Processo' },
  { id: 'aziende', code: '07', label: 'Aziende' },
  { id: 'negozi', code: '08', label: 'Negozi' },
  { id: 'finale', code: '09', label: 'Shop' },
];
const LAB = 'https://coffee-cinematic-lab.netlify.app';
const SHOP = 'https://www.evancaffe.it/shop.asp';

export default function ControlPanel() {
  const pct = useRef<HTMLSpanElement>(null);
  const sec = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    initMotion();
    let current = -1;
    const setActive = (i: number) => {
      if (i === current) return;
      current = i;
      document.querySelectorAll<HTMLElement>('[data-led]').forEach((a) => {
        const k = Number(a.dataset.led);
        a.dataset.state = k === i ? 'on' : k < i ? 'past' : 'off';
        if (k === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
      const s = SECTIONS[i];
      if (sec.current && s) sec.current.innerHTML = `S${s.code}<span class="n"> · ${s.label}</span>`;
    };
    let triggers: ScrollTrigger[] = [];
    let whole: ScrollTrigger | null = null;
    const cancel = defer(10, () => {
    triggers = SECTIONS.map((s, i) =>
      ScrollTrigger.create({
        trigger: `#${s.id}`,
        start: 'top 45%',
        end: 'bottom 45%',
        refreshPriority: -1,
        onToggle: (self) => { if (self.isActive) setActive(i); },
      }),
    );
    let last = -1;
    whole = ScrollTrigger.create({
      start: 0,
      end: 'max',
      refreshPriority: -2,
      onUpdate: (self) => {
        const v = Math.round(self.progress * 100);
        if (v !== last && pct.current) { last = v; pct.current.textContent = `${String(v).padStart(3, '0')}%`; }
      },
    });
    });
    setActive(0);
    return () => { cancel(); triggers.forEach((t) => t.kill()); whole?.kill(); };
  }, []);

  const go = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    scrollToTarget(`#${id}`);
  };

  return (
    <>
      <a className="skip" href="#catalogo">Vai al catalogo</a>
      <header className="panel" role="banner">
        <a className="plate" href="#macchina" onClick={(e) => go(e, 'macchina')}>
          <span className="screw" aria-hidden="true" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/logo-evan.png" alt="Evan Caffè" width={252} height={142} />
          <span className="mono" aria-hidden="true">Torrefazione<br />artigianale · RA</span>
          <span className="screw" aria-hidden="true" />
        </a>
        <nav aria-label="Sezioni">
          <ul className="leds">
            {SECTIONS.map((s, i) => (
              <li key={s.id}>
                <a href={`#${s.id}`} data-led={i} data-state={i === 0 ? 'on' : 'off'} onClick={(e) => go(e, s.id)}>
                  <span className="lamp" aria-hidden="true" />
                  <span><span aria-hidden="true">{s.code}</span><span className="t"> {s.label}</span><span className="sr-only">{s.label}</span></span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="readout" aria-label="Stato di avanzamento">
          <span className="rec" aria-hidden="true" />
          <span className="sec" ref={sec}>S01<span className="n"> · Macchina</span></span>
          <span className="pct" ref={pct}>000%</span>
        </div>
        <div className="panel-actions">
          <a className="btn" href={SHOP} target="_blank" rel="noopener">Shop ufficiale <span className="arr" aria-hidden="true">↗</span></a>
          <a className="lab-link" href={LAB} target="_blank" rel="noopener">← Lab</a>
        </div>
      </header>
      <nav className="dock" aria-label="Navigazione rapida">
        <a href="#macchina" data-led={0} onClick={(e) => go(e, 'macchina')}><span className="lamp" aria-hidden="true" />Macchina</a>
        <a href="#catalogo" data-led={4} onClick={(e) => go(e, 'catalogo')}><span className="lamp" aria-hidden="true" />Catalogo</a>
        <a href="#negozi" data-led={7} onClick={(e) => go(e, 'negozi')}><span className="lamp" aria-hidden="true" />Negozi</a>
        <a className="dock-shop" href={SHOP} target="_blank" rel="noopener"><span className="lamp" aria-hidden="true" />Shop ↗</a>
      </nav>
    </>
  );
}
