'use client';
import { useRef } from 'react';
import { useAfterLoad } from '@/lib/useAfterLoad';
import { useGsap, gsap, ScrollTrigger } from '@/lib/useGsap';
import { BLENDS, cat } from '@/lib/data';

// Varco nell'immagine CGI del corridoio (2688×1520): rettangolo della porta in px
const IMG = { w: 2688, h: 1520 };
const DOOR = { x0: 1066, x1: 1623, y0: 344, y1: 990 };

function doorRect(w: number, h: number) {
  const s = Math.max(w / IMG.w, h / IMG.h);
  const ox = (w - IMG.w * s) / 2;
  const oy = (h - IMG.h * s) / 2;
  return { l: ox + DOOR.x0 * s, r: ox + DOOR.x1 * s, t: oy + DOOR.y0 * s, b: oy + DOOR.y1 * s };
}

function IntroCopy({ hidden }: { hidden?: boolean }) {
  return (
    <div className="room-intro" aria-hidden={hidden || undefined}>
      <div className="cone" />
      <span className="room-n">Sala III</span>
      {hidden ? <p className="display h">I Maestri</p> : <h2 id="h-maestri" className="display">I Maestri</h2>}
      <p>
        Leonardo, Raffaello, Michelangelo, Donatello: le quattro miscele di Caffè OPERA portano nomi da capolavoro.
        Accanto a loro, la Monorigine India. Cinque opere, cinque piedistalli, una luce alla volta.
      </p>
    </div>
  );
}

export default function Maestri() {
  const varco = useRef<HTMLElement>(null);
  const sala = useRef<HTMLElement>(null);
  const ready = useAfterLoad();

  // ATTRAVERSAMENTO: dolly-in verso la porta, il varco si apre a tutto schermo (clip-path inset)
  useGsap(varco, ({ reduce }, el) => {
    if (reduce) return;
    const q = gsap.utils.selector(el);
    const corr = q('.corr')[0] as HTMLElement;
    const beyond = q('.beyond')[0] as HTMLElement;
    const state = { k: 1 };
    let d = doorRect(el.clientWidth, el.clientHeight);
    let kMax = 1;
    const measure = () => {
      const w = el.clientWidth, h = el.clientHeight;
      d = doorRect(w, h);
      kMax = Math.max(w / (d.r - d.l), h / (d.b - d.t)) * 1.08;
      corr.style.transformOrigin = `${((d.l + d.r) / 2 / w) * 100}% ${((d.t + d.b) / 2 / h) * 100}%`;
    };
    const apply = () => {
      const w = el.clientWidth, h = el.clientHeight;
      const cx = (d.l + d.r) / 2, cy = (d.t + d.b) / 2;
      const k = state.k;
      const l = Math.max(0, cx + (d.l - cx) * k), r = Math.min(w, cx + (d.r - cx) * k);
      const t = Math.max(0, cy + (d.t - cy) * k), b = Math.min(h, cy + (d.b - cy) * k);
      corr.style.transform = `scale(${k})`;
      beyond.style.clipPath = `inset(${t}px ${w - r}px ${h - b}px ${l}px)`;
    };
    measure();
    apply();
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: el, start: 'top top', end: '+=160%', pin: true, scrub: 0.45,
        onRefresh: () => { measure(); apply(); },
      },
    });
    tl.to(q('.note'), { opacity: 0, y: -30, duration: 0.25 }, 0)
      .to(q('.cgi'), { opacity: 0, duration: 0.2 }, 0)
      .to(state, { k: () => kMax, duration: 1, ease: 'power2.in', onUpdate: apply }, 0.05)
      .fromTo(q('.beyond .room-intro'), { scale: 0.55, opacity: 0.4 }, { scale: 1, opacity: 1, duration: 0.6, ease: 'power1.out' }, 0.5)
      .to({}, { duration: 0.15 });
  });

  // SALA ORIZZONTALE: allestimento su piedistalli, la luce si accende sull'opera al centro
  useGsap(sala, ({ reduce }, el) => {
    if (reduce) return;
    const q = gsap.utils.selector(el);
    const track = q('.track')[0] as HTMLElement;
    const dist = () => track.scrollWidth - el.clientWidth;
    // luce e parallax di ogni piedistallo calcolati dalla posizione della traccia (nessun trigger per opera)
    const peds = q('.ped') as HTMLElement[];
    let geo: { l: number; w: number }[] = [];
    const last: string[] = [];
    const light = () => {
      const x = -(gsap.getProperty(track, 'x') as number);
      const vw = el.clientWidth;
      geo.forEach((g, i) => {
        const left = g.l - x;
        const t = (vw * 0.78 - left) / (vw * 0.78 - (vw * 0.52 - g.w / 2));
        const k = 1 - Math.min(1, Math.max(0, t));
        const u = Math.min(1, Math.max(0, (vw - left) / (vw + g.w)));
        const v = `${k.toFixed(3)}|${(10 - 20 * u).toFixed(2)}`;
        if (v === last[i]) return;
        last[i] = v;
        peds[i].style.setProperty('--k', k.toFixed(3));
        peds[i].style.setProperty('--px', (10 - 20 * u).toFixed(2));
      });
    };
    const measure = () => { geo = peds.map((p) => ({ l: p.offsetLeft, w: p.offsetWidth })); light(); };
    gsap.to(track, {
      x: () => -dist(),
      ease: 'none',
      onUpdate: light,
      scrollTrigger: {
        trigger: el, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 0.5, invalidateOnRefresh: true, anticipatePin: 1,
        onRefresh: measure,
        onUpdate: (st) => { (q('.progress i')[0] as HTMLElement).style.transform = `scaleX(${st.progress.toFixed(4)})`; },
      },
    });
    measure();
    return () => peds.forEach((p) => { p.style.removeProperty('--k'); p.style.removeProperty('--px'); });
  });

  return (
    <div className="room-intro" aria-hidden={hidden || undefined}>
      <div className="cone" />
      <span className="room-n">Sala III</span>
      {hidden ? <p className="display h">I Maestri</p> : <h2 id="h-maestri" className="display">I Maestri</h2>}
      <p>
        Leonardo, Raffaello, Michelangelo, Donatello: le quattro miscele di Caffè OPERA portano nomi da capolavoro.
        Accanto a loro, la Monorigine India. Cinque opere, cinque piedistalli, una luce alla volta.
      </p>
    </div>
  );
}

export default function Maestri() {
  const varco = useRef<HTMLElement>(null);
  const sala = useRef<HTMLElement>(null);
  const ready = useAfterLoad();

  // ATTRAVERSAMENTO: dolly-in verso la porta, il varco si apre a tutto schermo (clip-path inset)
  useGsap(varco, ({ reduce }, el) => {
    if (reduce) return;
    const q = gsap.utils.selector(el);
    const corr = q('.corr')[0] as HTMLElement;
    const beyond = q('.beyond')[0] as HTMLElement;
    const state = { k: 1 };
    let d = doorRect(el.clientWidth, el.clientHeight);
    let kMax = 1;
    const measure = () => {
      const w = el.clientWidth, h = el.clientHeight;
      d = doorRect(w, h);
      kMax = Math.max(w / (d.r - d.l), h / (d.b - d.t)) * 1.08;
      corr.style.transformOrigin = `${((d.l + d.r) / 2 / w) * 100}% ${((d.t + d.b) / 2 / h) * 100}%`;
    };
    const apply = () => {
      const w = el.clientWidth, h = el.clientHeight;
      const cx = (d.l + d.r) / 2, cy = (d.t + d.b) / 2;
      const k = state.k;
      const l = Math.max(0, cx + (d.l - cx) * k), r = Math.min(w, cx + (d.r - cx) * k);
      const t = Math.max(0, cy + (d.t - cy) * k), b = Math.min(h, cy + (d.b - cy) * k);
      corr.style.transform = `scale(${k})`;
      beyond.style.clipPath = `inset(${t}px ${w - r}px ${h - b}px ${l}px)`;
    };
    measure();
    apply();
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: el, start: 'top top', end: '+=160%', pin: true, scrub: 0.45,
        onRefresh: () => { measure(); apply(); },
      },
    });
    tl.to(q('.note'), { opacity: 0, y: -30, duration: 0.25 }, 0)
      .to(q('.cgi'), { opacity: 0, duration: 0.2 }, 0)
      .to(state, { k: () => kMax, duration: 1, ease: 'power2.in', onUpdate: apply }, 0.05)
      .fromTo(q('.beyond .room-intro'), { scale: 0.55, opacity: 0.4 }, { scale: 1, opacity: 1, duration: 0.6, ease: 'power1.out' }, 0.5)
      .to({}, { duration: 0.15 });
  });

  // SALA ORIZZONTALE: allestimento su piedistalli, la luce si accende sull'opera al centro
  useGsap(sala, ({ reduce }, el) => {
    if (reduce) return;
    const q = gsap.utils.selector(el);
    const track = q('.track')[0] as HTMLElement;
    const dist = () => track.scrollWidth - el.clientWidth;
    const h = gsap.to(track, {
      x: () => -dist(),
      ease: 'none',
      scrollTrigger: {
        trigger: el, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 0.5, invalidateOnRefresh: true, anticipatePin: 1,
      },
    });
    gsap.to(q('.progress i'), { scaleX: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top top', end: () => '+=' + dist(), scrub: true, invalidateOnRefresh: true } });

    q('.ped').forEach((ped) => {
      // la luce si accende sull'opera al centro: una sola variabile CSS (--k 1 → 0) guida luce, prodotto, ombra, didascalia
      gsap.fromTo(ped, { '--k': 1 }, { '--k': 0, ease: 'none', scrollTrigger: { trigger: ped, containerAnimation: h, start: 'left 78%', end: 'center 52%', scrub: 0.6 } });
      // parallax lento tra piedistallo, prodotto e ombra
      gsap.fromTo(ped, { '--px': 10 }, { '--px': -10, ease: 'none', scrollTrigger: { trigger: ped, containerAnimation: h, start: 'left right', end: 'right left', scrub: true } });
    });
  });

  return (
    <>
      <section id="varco" data-room="maestri" className="varco" ref={varco} aria-label="Varco verso la Sala III">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="corr"
          src={ready ? '/media/corridor.webp' : undefined}
          srcSet={ready ? '/media/corridor-1100.webp 1100w, /media/corridor.webp 1920w' : undefined}
          sizes="100vw"
          alt="Corridoio di una galleria bianca con un varco che si apre su una sala buia illuminata da un faro"
          width={1920}
          height={1086}
          loading="lazy"
          decoding="async"
        />
        <div className="beyond" style={{ clipPath: 'inset(22.6% 39.6% 34.9% 39.7%)' }}>
          <IntroCopy hidden />
        </div>
        <div className="note">
          <p className="eyebrow">Varco · verso la Sala III</p>
          <p className="display">Oltre la soglia, la sala buia.</p>
          <p>Si entra in silenzio: le opere si illuminano una alla volta.</p>
        </div>
        <p className="cgi">Architettura CGI · rappresentazione</p>
      </section>

      <section id="maestri" data-room="maestri" className="maestri dark" ref={sala} aria-labelledby="h-maestri">
        <div className="track">
          <div className="intro-panel"><IntroCopy /></div>
          {BLENDS.map((b, i) => (
            <article className="ped" key={b.key} aria-labelledby={`b-${b.key}`}>
              <div className="stagebox">
                <div className="light" />
                <div className="floor-shadow" />
                <div className="plinth"><div className="top" /><div className="front" /><div className="glow" /></div>
                <div className="pack">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={ready ? b.img : undefined} alt={b.imgAlt} width={b.w} height={b.h} loading="lazy" decoding="async" />
                  <span className="sh" />
                </div>
              </div>
              <div className="info">
                <span className="inv"><i className="sw" style={{ background: b.color }} />Opera {String(i + 1).padStart(2, '0')} di 05</span>
                <h3 id={`b-${b.key}`} className="display">{b.name}</h3>
                <span className="sub">{b.subtitle}</span>
                <dl>
                  <dt>Materia</dt><dd>{b.composition}</dd>
                  <dt>Formato</dt><dd>{b.key === 'india' ? 'Cialda ESE 44 mm e capsule compatibili' : 'Cialde ESE 44 mm, capsule compatibili'}{b.key === 'leonardo' || b.key === 'raffaello' ? ', grani 1 kg' : ''}</dd>
                  <dt>Nota</dt><dd>{b.note}</dd>
                </dl>
                <p>{b.text}</p>
                <a className="link" href={b.href} target="_blank" rel="noopener">Vedi l’opera nello shop ↗</a>
              </div>
            </article>
          ))}
          <div className="outro">
            <div>
              <p className="eyebrow">Fine della Sala III</p>
              <p className="display">Ogni miscela, ogni sistema.</p>
              <p>Le stesse miscele sono disponibili in cialda di carta ESE 44 mm e in capsule compatibili con i principali sistemi.</p>
              <a className="btn" href={cat('le-nostre-miscele')} target="_blank" rel="noopener">Le miscele sul sito ufficiale <span className="arrow" aria-hidden="true">↗</span></a>
            </div>
          </div>
        </div>
        <div className="progress" aria-hidden="true"><i /></div>
      </section>
    </>
  );
}
