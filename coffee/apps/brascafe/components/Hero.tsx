'use client';
import { useEffect, useRef, useState } from 'react';
import { ScrollSequence, type SequenceHandle } from '@lab/kit/react';
import { initMotion, gsap, ScrollTrigger, scrollToTarget, prefersReducedMotion } from '@lab/kit/motion';
import { onReveal } from '@lab/kit/preloader';
import { BEATS, url } from '@/lib/content';

const SEQ = '/seq/hero-magi';
// il fotogramma finale (espresso) viene raggiunto all'88% del pin; poi resta fermo mentre entra il marchio
const SEQ_END = 0.88;

export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const seq = useRef<SequenceHandle>(null);
  const poster = useRef<HTMLPictureElement>(null);
  const lastP = useRef(0);
  // la sequenza si monta dopo il load (il poster resta l'elemento LCP): meno lavoro sul main thread all'avvio
  const [seqOn, setSeqOn] = useState(false);
  useEffect(() => {
    const go = () => {
      const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
      if (ric) ric(() => setSeqOn(true), { timeout: 1200 }); else window.setTimeout(() => setSeqOn(true), 300);
    };
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true });
    return () => window.removeEventListener('load', go);
  }, []);

  useEffect(() => {
    initMotion();
    const el = root.current!;
    const q = gsap.utils.selector(el);
    const mm = gsap.matchMedia();

    // il pin si costruisce in un task separato dopo l'idratazione (meno blocco del main thread all'avvio)
    const build = () => mm.add(
      { motion: '(prefers-reduced-motion: no-preference)', reduce: '(prefers-reduced-motion: reduce)', small: '(max-width: 767px)' },
      (ctx) => {
        const { reduce, small } = ctx.conditions as { reduce: boolean; small: boolean };
        if (reduce) {
          lastP.current = 1;
          seq.current?.setProgress(1);
          return;
        }
        const beats = q<HTMLElement>('.beat');
        const tl = gsap.timeline({ defaults: { ease: 'sine.inOut' } });
        // intro: titolo e sottotitolo si dissolvono come nebbia
        tl.to(q('.hero-intro'), { autoAlpha: 0, y: -60, filter: 'blur(6px)', duration: 0.055, ease: 'power2.in' }, 0.012);
        tl.to(q('.scroll-cue'), { autoAlpha: 0, duration: 0.03 }, 0.02);
        // ogni beat ha bisogno di almeno 0,07 di timeline tra l'ingresso e quello successivo (dentro, tenuta, fuori)
        const ats: number[] = [];
        beats.forEach((_, i) => { ats[i] = Math.max(i === 0 ? 0.075 : BEATS[i].at * SEQ_END, i === 0 ? 0 : ats[i - 1] + 0.07); });
        beats.forEach((b, i) => {
          const at = ats[i];
          const next = i < BEATS.length - 1 ? ats[i + 1] : 0.93;
          tl.fromTo(b, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.03, ease: 'power2.out' }, at);
          tl.fromTo(b.querySelector('.beat-note'), { autoAlpha: 0, x: -18 }, { autoAlpha: 1, x: 0, duration: 0.025 }, at + 0.01);
          if (i < BEATS.length - 1) tl.to(b, { autoAlpha: 0, y: -30, duration: 0.025, ease: 'power2.in' }, next - 0.03);
          else tl.to(b, { autoAlpha: 0, y: -20, duration: 0.03 }, next - 0.02);
        });
        // anello del beat
        tl.fromTo(q('.beat-meter i'), { scaleX: 0 }, { scaleX: 1, ease: 'none', duration: SEQ_END }, 0);
        // calore: la luce passa dall'alba al fuoco della tostatura
        tl.fromTo(q('.hero-grade'), { opacity: 0.0 }, { opacity: 1, duration: 0.12 }, 0.34 * SEQ_END);
        tl.to(q('.hero-grade'), { opacity: 0.0, duration: 0.12 }, 0.52 * SEQ_END);
        // finale: il fotogramma si raccoglie in un seme, entra il marchio
        tl.to(q('.hero-frame'), { clipPath: small ? 'inset(11% 8% 42% 8% round 48% 48% 48% 48% / 40% 40% 40% 40%)' : 'inset(11% 50% 11% 9% round 50% 50% 50% 50% / 46% 46% 46% 46%)', duration: 0.09, ease: 'power2.inOut' }, 0.9);
        tl.fromTo(q('.hero-sign'), { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.06, ease: 'power2.out' }, 0.93);
        tl.set({}, {}, 1);

        const st = ScrollTrigger.create({
          trigger: el,
          start: 'top top',
          end: small ? '+=520%' : '+=620%',
          pin: true,
          scrub: 0.4,
          animation: tl,
          onUpdate: (self) => { lastP.current = Math.min(1, self.progress / SEQ_END); seq.current?.setProgress(lastP.current); },
        });
        return () => st.kill();
      },
    );
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    const run = () => { build(); ScrollTrigger.refresh(); }; // i pochi trigger già creati ricalcolano la posizione col pin
    const id = w.requestIdleCallback ? w.requestIdleCallback(run, { timeout: 300 }) : window.setTimeout(run, 30);
    return () => { if (w.cancelIdleCallback) w.cancelIdleCallback(id); else window.clearTimeout(id); mm.revert(); };
  }, []);

  // ingresso: dopo il loading, la scena si assesta (camera che arretra) e il titolo cresce lettera per lettera
  // come un germoglio; le note botaniche si annotano. Stati iniziali con GSAP: senza JS la hero resta leggibile.
  useEffect(() => {
    if (prefersReducedMotion() || location.hash) return;
    const el = root.current!;
    const h1 = el.querySelector<HTMLElement>('h1')!;
    const original = h1.innerHTML;
    h1.setAttribute('aria-label', 'Dalla natura all’espresso');
    // ogni parola resta un blocco unico; le lettere sono nascoste ai lettori di schermo (c'è l'aria-label sul titolo)
    const chars: HTMLElement[] = [];
    const walk = (node: Node) => {
      Array.from(node.childNodes).forEach((n) => {
        if (n.nodeType === 1) { walk(n); return; }
        const frag = document.createDocumentFragment();
        (n.textContent ?? '').split(/(\s+)/).forEach((w) => {
          if (!w) return;
          if (/^\s+$/.test(w)) { frag.append(document.createTextNode(w)); return; }
          const word = document.createElement('span');
          word.className = 'w';
          word.setAttribute('aria-hidden', 'true');
          [...w].forEach((c) => { const ch = document.createElement('span'); ch.className = 'ch'; ch.textContent = c; chars.push(ch); word.append(ch); });
          frag.append(word);
        });
        n.parentNode!.replaceChild(frag, n);
      });
    };
    h1.querySelectorAll('.l1, .l2').forEach(walk);

    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(el);
      gsap.set(q('.hero-frame'), { scale: 1.12, transformOrigin: '62% 68%' });
      gsap.set(chars, { autoAlpha: 0, yPercent: 55, scaleY: 0.25, rotation: (i: number) => ((i * 7) % 5) - 2, transformOrigin: '50% 100%' });
      gsap.set(q('.hero-intro .kicker'), { clipPath: 'inset(0 100% 0 0)', autoAlpha: 0.01 });
      gsap.set(q('.hero-intro .lede'), { autoAlpha: 0, y: 22 });
      gsap.set(q('.annot-row em'), { clipPath: 'inset(0 0 0 100%)' });
      gsap.set(q('.annot-row i'), { scaleX: 0, transformOrigin: '0% 50%' });
      gsap.set(q('.hero-annot'), { autoAlpha: 0 });
      gsap.set(q('.cgi-tag'), { autoAlpha: 0, y: -10 });
      gsap.set(q('.scroll-cue span'), { autoAlpha: 0 });

      const tl = gsap.timeline({ paused: true, defaults: { ease: 'power2.out' } });
      tl.to(q('.hero-frame'), { scale: 1, duration: 2.4, ease: 'power2.out', clearProps: 'transform,transformOrigin' }, 0)
        .to(q('.hero-intro .kicker'), { clipPath: 'inset(0 0% 0 0)', autoAlpha: 1, duration: 0.9, ease: 'power2.inOut', clearProps: 'clipPath' }, 0.15)
        .to(chars, { autoAlpha: 1, yPercent: 0, scaleY: 1, rotation: 0, duration: 1.05, stagger: 0.034, ease: 'power3.out', clearProps: 'transform' }, 0.3)
        .to(q('.hero-intro .lede'), { autoAlpha: 1, y: 0, duration: 0.9 }, 1.0)
        .set(q('.hero-annot'), { autoAlpha: 1 }, 1.0)
        .to(q('.annot-row i'), { scaleX: 1, duration: 0.7, stagger: 0.18, ease: 'power2.inOut' }, 1.0)
        .to(q('.annot-row em'), { clipPath: 'inset(0 0% 0 0)', duration: 0.8, stagger: 0.18, ease: 'power2.inOut', clearProps: 'clipPath' }, 1.15)
        .to(q('.cgi-tag'), { autoAlpha: 1, y: 0, duration: 0.8 }, 0.6)
        .to(q('.scroll-cue span'), { autoAlpha: 1, duration: 0.8 }, 1.5);
      const off = onReveal(() => { tl.play(); });
      return () => off();
    }, el);
    return () => { ctx.revert(); h1.innerHTML = original; h1.removeAttribute('aria-label'); };
  }, []);

  return (
    <section id="pianta" ref={root} className="hero" aria-label="Pianta — dalla natura all’espresso">
      <div className="hero-frame">
        {seqOn && <ScrollSequence
          ref={seq}
          initial={lastP.current}
          className="hero-seq"
          style={{ position: 'absolute', inset: 0 }}
          base={SEQ}
          fit="cover"
          focus={[0.5, 0.5]}
          label="Sequenza CGI: alba su una piantagione di caffè, una pianta, la ciliegia, il chicco, la tostatura, l’espresso"
          onReady={() => poster.current?.setAttribute('data-hidden', 'true')}
        />}
        <picture ref={poster} className="hero-poster">
          <source media="(max-width: 767px), (max-aspect-ratio: 4/5)" srcSet={`${SEQ}/mobile/poster.webp`} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${SEQ}/desktop/poster.webp`} alt="" width={1280} height={720} fetchPriority="high" decoding="async" data-sequence-poster="" />
        </picture>
        <div className="hero-grade" aria-hidden="true" />
        <div className="hero-vignette" aria-hidden="true" />
      </div>

      <p className="cgi-tag"><span>CGI</span> rappresentazione della filiera del caffè · non sono piantagioni né impianti BrasCafè</p>

      <div className="hero-intro">
        <p className="kicker">BrasCafè · Napoli · dal 1936</p>
        <h1>
          <span className="l1">Dalla natura</span>
          <span className="l2"><em>all’</em>espresso</span>
        </h1>
        <p className="lede">Il viaggio di un chicco, dalla pianta alla tazzina. E il punto preciso in cui una torrefazione familiare di Napoli lo prende in mano.</p>
        <p className="hero-annot">
          <span className="annot-row"><em>Coffea arabica</em><i aria-hidden="true" /></span>
          <span className="annot-row"><em>Coffea canephora · Robusta</em><i aria-hidden="true" /></span>
        </p>
      </div>

      <ol className="beats" aria-label="Le sei tappe della sequenza">
        {BEATS.map((b) => (
          <li key={b.n} className="beat">
            <p className="beat-n">{b.n} <span>/ 06</span></p>
            <h2 className="beat-title">{b.title}</h2>
            <p className="beat-body">{b.body}</p>
            <p className="beat-note">{b.note}</p>
          </li>
        ))}
      </ol>

      <div className="beat-meter" aria-hidden="true"><i /></div>

      <div className="hero-sign">
        <p className="kicker">Fin qui, la natura.</p>
        <p className="sign-line">Da qui, <strong>BrasCafè</strong>: il verde importato, selezionato e tostato a Napoli.</p>
        <div className="sign-ctas">
          <a className="btn btn-solid" href="#ciliegia" onClick={(e) => { e.preventDefault(); scrollToTarget('#ciliegia'); }}>Segui il sentiero</a>
          <a className="btn btn-ghost" href={url('/catalogo/')} target="_blank" rel="noopener">Lo shop ufficiale ↗</a>
        </div>
      </div>

      <p className="scroll-cue" aria-hidden="true"><span>Scorri</span><i /></p>
    </section>
  );
}
