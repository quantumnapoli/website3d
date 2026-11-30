'use client';
import { useEffect, useRef, useState } from 'react';
import { initMotion, gsap, ScrollTrigger, scrollToTarget, prefersReducedMotion, isTouch } from '@lab/kit/motion';
import { onReveal } from '@lab/kit/preloader';
import Loader from './Loader';

export type Brand = {
  n: string;
  slug: string;
  name: string;
  concept: string;
  url: string;
  official: string;
  place?: string;
  idea?: string;
  direction?: string;
  tone?: string[];
  cover?: string;
  preview?: string;
  poster?: string;
  thumb?: string;
  logo?: string;
};

const PHASES = [
  ['Research', 'Analisi dei siti ufficiali e dei canali verificati: prodotti, storia, contatti, offerta B2B e B2C.'],
  ['Brand intelligence', 'Logo, packaging, palette e font recuperati dalle fonti originali, con le fonti annotate.'],
  ['Creative direction', 'Dieci direzioni artistiche indipendenti: architettura, fuoco, cinema, museo, velluto, mare…'],
  ['Storyboard', 'Sei beat per ogni film, frame iniziale e finale, prompt immagine e prompt video.'],
  ['Asset production', 'Keyframe con GPT Image 2.6 Flare e sequenze CGI di 10–15 secondi con MAGI-2.'],
  ['Web development', 'Next.js, React e TypeScript in export statico; GSAP e ScrollTrigger per la regia.'],
  ['Integration', 'Sequenze di fotogrammi pilotate dallo scroll, compositing dei packshot ufficiali.'],
  ['Quality assurance', 'Test automatici desktop e mobile, Lighthouse su build di produzione, revisione visiva.'],
  ['Deployment', 'Un progetto Netlify per ogni esperienza, verificato sull’URL pubblico.'],
  ['Portfolio', 'Questa pagina: la galleria che le raccoglie tutte.'],
];

function Arrow() {
  return (
    <svg className="arrow" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <path d="M4 14 14 4M6 4h8v8" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

/** video di anteprima che parte solo quando è visibile (e mai con reduced-motion) */
function Preview({ b, className, eager = false }: { b: Brand; className?: string; eager?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  // il poster (copertina 900 px) si assegna solo quando la card si avvicina allo schermo: non pesa sul primo caricamento
  const [near, setNear] = useState(eager);
  useEffect(() => {
    const v = ref.current;
    if (!v || near) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: '0px 100% 600px 100%' });
    io.observe(v);
    return () => io.disconnect();
  }, [near]);
  useEffect(() => {
    const v = ref.current;
    if (!v || !b.preview || prefersReducedMotion()) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { if (v.preload !== 'auto') v.preload = 'auto'; v.play().catch(() => {}); }
      else v.pause();
    }, { threshold: 0.35 });
    io.observe(v);
    return () => io.disconnect();
  }, [b.preview]);
  if (!b.cover && !b.preview) return <div className={`${className ?? ''} media-empty`} aria-hidden="true" />;
  return b.preview ? (
    <video ref={ref} className={className} src={b.preview} poster={near ? b.cover : undefined} muted loop playsInline preload={eager ? 'metadata' : 'none'} aria-hidden="true" />
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img className={className} src={b.cover} alt="" loading={eager ? 'eager' : 'lazy'} decoding="async" />
  );
}


// Colori delle card ricavati dalle tinte del brand, ma sempre leggibili (WCAG 2.2 AA):
// testo ≥ 7:1 sullo sfondo, accento ≥ 3:1 (testo grande), testo dei pulsanti scelto sul colore del pulsante.
const lum = (hex: string) => {
  const n = parseInt(hex.replace('#', ''), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const best = (bg: string, list: string[], min: number) => list.find((c) => contrast(c, bg) >= min) ?? list.reduce((p, c) => (contrast(c, bg) > contrast(p, bg) ? c : p));
function cardColors(tone?: string[]) {
  const bg = tone?.[2] ?? '#1a1612';
  const fg = best(bg, [tone?.[0] ?? '#efe7da', '#f5efe6', '#120f0c'], 7);
  const ac = best(bg, [tone?.[1] ?? '#c98a4b', fg], 3);
  const onAc = best(ac, ['#120f0c', '#ffffff'], 4.5);
  // se nessun testo raggiunge 4.5:1 sull'accento (es. rosso medio), il pulsante usa la coppia testo/sfondo della card
  const [btnBg, btnFg] = contrast(onAc, ac) >= 4.5 ? [ac, onAc] : [fg, bg];
  return { ['--bg' as string]: bg, ['--fg' as string]: fg, ['--ac' as string]: ac, ['--btn-bg' as string]: btnBg, ['--btn-fg' as string]: btnFg };
}

export default function Lab({ brands }: { brands: Brand[] }) {
  const root = useRef<HTMLDivElement>(null);
  const floatRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<Brand | null>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    initMotion();
    const reduce = prefersReducedMotion();
    const ctx = gsap.context(() => {
      // ingresso della hero: si prepara subito (nascosto dietro il loading) e parte quando il loading si apre
      if (!reduce) {
        gsap.set('.intro-line > span', { yPercent: 110 });
        gsap.set('.kicker, .intro-meta > *', { opacity: 0, y: 16 });
        gsap.set('.wall-tile', { opacity: 0, scale: 0.72 });
        gsap.set('.intro-shade', { opacity: 0 });
        gsap.set('.top', { yPercent: -100, opacity: 0 });
      }
      onReveal(() => {
        if (reduce) return;
        const t = gsap.timeline({ defaults: { ease: 'expo.out' } });
        t.to('.intro-shade', { opacity: 1, duration: 1.4, ease: 'power2.out' }, 0)
          .to('.wall-tile', { opacity: 1, scale: 1, duration: 1.5, stagger: { amount: 0.9, from: 'random' }, ease: 'power3.out' }, 0)
          .to('.kicker', { opacity: 1, y: 0, duration: 1 }, 0.3)
          .to('.intro-line > span', { yPercent: 0, duration: 1.3, stagger: 0.1 }, 0.35)
          .to('.intro-meta > *', { opacity: 1, y: 0, duration: 1, stagger: 0.07 }, 0.9)
          // l'intestazione scende con dissolvenza e arriva mentre le ultime strisce escono, senza comparire di colpo
          .to('.top', { yPercent: 0, opacity: 1, duration: 1.3, ease: 'power3.out' }, 0.55);
      });

      const mm = gsap.matchMedia();
      mm.add({ desk: '(min-width: 900px) and (prefers-reduced-motion: no-preference)', mob: '(max-width: 899px) and (prefers-reduced-motion: no-preference)' }, (c) => {
        const { desk } = c.conditions as { desk: boolean };
        // mosaico: colonne in parallasse opposta e lieve zoom-out dell'intera parete
        gsap.utils.toArray<HTMLElement>('.wall-col').forEach((col, i) => {
          gsap.fromTo(col, { yPercent: i % 2 ? -12 : 6 }, { yPercent: i % 2 ? 8 : -16, ease: 'none', scrollTrigger: { trigger: '#intro', start: 'top top', end: 'bottom top', scrub: true } });
        });
        gsap.to('.wall', { scale: 0.86, opacity: 0.25, ease: 'none', scrollTrigger: { trigger: '#intro', start: 'top top', end: 'bottom top', scrub: true } });
        gsap.to('.intro-title', { yPercent: -30, ease: 'none', scrollTrigger: { trigger: '#intro', start: 'top top', end: 'bottom top', scrub: true } });

        // indice: righe che entrano con una lama
        gsap.utils.toArray<HTMLElement>('.row').forEach((row) => {
          gsap.from(row, { clipPath: 'inset(0 0 100% 0)', y: 30, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: row, start: 'top 92%' } });
        });

        if (desk) {
          // reel orizzontale pinnato
          const track = document.querySelector<HTMLElement>('.reel-track')!;
          const dist = () => track.scrollWidth - window.innerWidth;
          const tween = gsap.to(track, {
            x: () => -dist(), ease: 'none',
            scrollTrigger: {
              trigger: '#reel', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 0.6, invalidateOnRefresh: true,
              onUpdate: (s) => setActive(Math.min(brands.length - 1, Math.round(s.progress * (brands.length - 1)))),
            },
          });
          gsap.utils.toArray<HTMLElement>('.card-media').forEach((m) => {
            gsap.fromTo(m, { xPercent: -10 }, { xPercent: 10, ease: 'none', scrollTrigger: { trigger: m.closest('.card'), containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
          });
        } else {
          gsap.utils.toArray<HTMLElement>('.card').forEach((card) => {
            gsap.from(card.querySelector('.card-frame'), { clipPath: 'inset(12% 8% 12% 8%)', duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: card, start: 'top 85%' } });
          });
        }

        // metodo: barra di avanzamento delle fasi
        gsap.fromTo('.method-progress', { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.method-list', start: 'top 70%', end: 'bottom 60%', scrub: true } });
        gsap.utils.toArray<HTMLElement>('.phase').forEach((p) => {
          ScrollTrigger.create({ trigger: p, start: 'top 65%', end: 'bottom 65%', toggleClass: 'on' });
        });

        // finale: parola che si apre
        gsap.fromTo('.outro-word', { clipPath: 'inset(0 50% 0 50%)' }, { clipPath: 'inset(0 0% 0 0%)', ease: 'none', scrollTrigger: { trigger: '#note', start: 'top 80%', end: 'top 30%', scrub: true } });
      });
      return () => mm.revert();
    }, root);

    // anteprima che segue il cursore (solo desktop con mouse)
    let cleanupMove = () => {};
    if (!isTouch() && floatRef.current) {
      const xTo = gsap.quickTo(floatRef.current, 'x', { duration: 0.6, ease: 'power3' });
      const yTo = gsap.quickTo(floatRef.current, 'y', { duration: 0.6, ease: 'power3' });
      const move = (e: PointerEvent) => { xTo(e.clientX); yTo(e.clientY); };
      window.addEventListener('pointermove', move);
      cleanupMove = () => window.removeEventListener('pointermove', move);
    }
    return () => { ctx.revert(); cleanupMove(); };
  }, [brands.length]);

  // la preview flottante: riparte quando cambia il brand
  useEffect(() => {
    const v = floatRef.current?.querySelector('video');
    if (v && !prefersReducedMotion()) v.play().catch(() => {});
  }, [hover]);

  const cols = [0, 1, 2, 3, 4].map((c) => brands.filter((_, i) => i % 5 === c));

  return (
    <div ref={root} className="lab">
      <Loader brands={brands} />
      <header className="top">
        <a className="mark" href="#intro" onClick={(e) => { e.preventDefault(); scrollToTarget('#intro'); }}>
          <span className="mark-dot" aria-hidden="true" /> Coffee Cinematic <em>Experience Lab</em>
        </a>
        <nav aria-label="Sezioni">
          {[['#index', 'Indice'], ['#reel', 'Progetti'], ['#method', 'Metodo'], ['#note', 'Nota']].map(([h, l]) => (
            <a key={h} href={h} onClick={(e) => { e.preventDefault(); scrollToTarget(h); }}>{l}</a>
          ))}
        </nav>
        <span className="top-tag">10 concept · 2026</span>
      </header>

      <main>
        <section id="intro" className="intro" aria-labelledby="t-intro">
          <div className="wall" aria-hidden="true">
            {cols.map((col, ci) => (
              <div className="wall-col" key={ci}>
                {[...col, ...col, ...col].map((b, i) => (
                  <div className="wall-tile" key={b.slug + i} style={{ background: b.tone?.[0] }}>
                    {b.cover && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={b.thumb ?? b.cover} alt="" loading="eager" decoding="async" width={360} height={450} />
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
          <div className="intro-shade" aria-hidden="true" />
          <div className="intro-title">
            <p className="kicker">Studio di regia digitale · concept indipendenti</p>
            <h1 id="t-intro">
              <span className="intro-line"><span>Dieci torrefazioni.</span></span>
              <span className="intro-line"><span><em>Dieci regie.</em></span></span>
            </h1>
            <div className="intro-meta">
              <p>Coffee Cinematic Experience Lab: dieci esperienze web in cui lo scroll guida un film CGI di 10–15 secondi, ciascuna con un design system proprio, contenuti verificati e un catalogo autentico.</p>
              <a className="btn" href="#index" onClick={(e) => { e.preventDefault(); scrollToTarget('#index'); }}>Entra nell&apos;indice <span aria-hidden="true">↓</span></a>
            </div>
          </div>
        </section>

        <section id="index" className="index" aria-labelledby="t-index">
          <div className="sec-head">
            <span className="sec-n">I</span>
            <h2 id="t-index">Indice dei progetti</h2>
            <p>Ogni riga apre un sito indipendente, pubblicato su un proprio progetto Netlify.</p>
          </div>
          <ol className="rows" onMouseLeave={() => setHover(null)}>
            {brands.map((b) => (
              <li key={b.slug} className="row" style={{ ['--tone' as string]: b.tone?.[1] ?? '#c98a4b' }}>
                <a href={b.url} target="_blank" rel="noopener" onMouseEnter={() => setHover(b)} onFocus={() => setHover(b)} onBlur={() => setHover(null)}>
                  <span className="row-n">{b.n}</span>
                  <span className="row-thumb" aria-hidden="true">
                    {b.cover && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={b.thumb ?? b.cover} alt="" loading="lazy" decoding="async" width={360} height={450} />
                    )}
                  </span>
                  <span className="row-name">{b.name}</span>
                  <span className="row-concept">{b.concept}</span>
                  <span className="row-place">{b.place}</span>
                  <Arrow />
                </a>
              </li>
            ))}
          </ol>
        </section>

        <section id="reel" className="reel" aria-labelledby="t-reel">
          <div className="reel-head">
            <span className="sec-n">II</span>
            <h2 id="t-reel">I progetti</h2>
            <p className="reel-count" aria-hidden="true"><span>{String(active + 1).padStart(2, '0')}</span> / {String(brands.length).padStart(2, '0')}</p>
          </div>
          <div className="reel-track">
            {brands.map((b) => (
              <article className="card" key={b.slug} style={cardColors(b.tone)} aria-labelledby={`c-${b.slug}`}>
                <div className="card-frame">
                  <Preview b={b} className="card-media" />
                  <span className="card-cgi">Anteprima del concept · CGI</span>
                </div>
                <div className="card-body">
                  <div className="card-top">
                    <span className="card-n">{b.n}</span>
                    {b.logo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img className="card-logo" src={b.logo} alt={`Logo ${b.name}`} loading="lazy" decoding="async" />
                    ) : <span className="card-logo-text">{b.name}</span>}
                  </div>
                  <h3 id={`c-${b.slug}`}>{b.concept}</h3>
                  <p className="card-idea">{b.idea}</p>
                  <p className="card-dir">{b.direction}</p>
                  <div className="card-cta">
                    <a className="btn btn-solid" href={b.url} target="_blank" rel="noopener">Apri l&apos;esperienza <Arrow /></a>
                    <a className="link" href={b.official} target="_blank" rel="noopener">Sito ufficiale {b.name}</a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section id="method" className="method" aria-labelledby="t-method">
          <div className="sec-head">
            <span className="sec-n">III</span>
            <h2 id="t-method">Metodo</h2>
            <p>Lo stesso processo in dieci fasi, dieci risultati diversi. Ogni esperienza parte dal brand reale e arriva a un film interattivo.</p>
          </div>
          <div className="method-grid">
            <div className="method-aside">
              <p className="big">Nessun template.<br /><em>Nessun 3D in tempo reale.</em></p>
              <p>La profondità nasce da sequenze CGI fotorealistiche trasformate in fotogrammi e guidate dallo scroll, da parallax e compositing. Le fotografie dei prodotti sono quelle ufficiali dei brand; ogni immagine generata è dichiarata.</p>
              <dl className="stack">
                <div><dt>Regia</dt><dd>GSAP · ScrollTrigger · Lenis</dd></div>
                <div><dt>Codice</dt><dd>Next.js · React · TypeScript</dd></div>
                <div><dt>Immagine</dt><dd>GPT Image 2.6 Flare · MAGI-2</dd></div>
                <div><dt>Pubblicazione</dt><dd>Netlify · un progetto per sito</dd></div>
              </dl>
            </div>
            <div className="method-list">
              <span className="method-rail" aria-hidden="true"><span className="method-progress" /></span>
              <ol>
                {PHASES.map(([t, d], i) => (
                  <li className="phase" key={t}>
                    <span className="phase-n">{String(i + 1).padStart(2, '0')}</span>
                    <div><h3>{t}</h3><p>{d}</p></div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section id="note" className="note" aria-labelledby="t-note">
          <p className="outro-word" aria-hidden="true">Concept</p>
          <div className="note-body">
            <h2 id="t-note">Concept indipendenti, non ufficiali</h2>
            <p>Le dieci esperienze sono proposte dimostrative di redesign realizzate in autonomia. Non sono affiliate né approvate dalle torrefazioni citate e non sostituiscono i loro siti. Marchi, loghi e fotografie di prodotto appartengono ai rispettivi titolari; i video e le immagini CGI sono generati con intelligenza artificiale a scopo dimostrativo. Le informazioni su prodotti e aziende provengono dai siti ufficiali, citati in ogni progetto.</p>
            <ul className="note-links">
              {brands.map((b) => (
                <li key={b.slug}><a href={b.official} target="_blank" rel="noopener">{b.name} — sito ufficiale</a></li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="foot">
        <p>Coffee Cinematic Experience Lab · 2026</p>
        <p>Pagina non indicizzata · Concept dimostrativi</p>
      </footer>

      <div ref={floatRef} className={`float ${hover ? 'show' : ''}`} aria-hidden="true">
        {hover && (hover.preview || hover.cover) && (
          <>
            <Preview key={hover.slug} b={hover} className="float-media" eager />
            <span className="float-label">{hover.direction}</span>
          </>
        )}
      </div>
    </div>
  );
}
