'use client';
import { useEffect, useRef, useState } from 'react';
import { ScrubVideo, type ScrubVideoHandle } from '@lab/kit/react';
import { initMotion, gsap, ScrollTrigger } from '@lab/kit/motion';

type Page = {
  n: string;
  kicker: string;
  title: [string, string];
  body: string[];
  quote?: string;
  media: { kind: 'img'; src: string; alt: string } | { kind: 'video' };
  cgi: boolean;
};

// Testi: sezione «Chi siamo» e «Coffee Experience» del sito ufficiale (riorganizzati, citazioni fedeli).
const PAGES: Page[] = [
  {
    n: 'II',
    kicker: 'In cosa crediamo',
    title: ['La tradizione', 'incontra l’innovazione'],
    body: [
      'Ogni tradizione di successo, scrive Moka Extra, altro non è che una serie di piccole innovazioni ben riuscite che si consolidano nel tempo.',
      'Fin dall’avvio della produzione la torrefazione punta sulla qualità, scegliendo la varietà Arabica per la prima miscela messa in produzione.',
    ],
    quote: '«aroma e gusto intenso, delicato ma deciso»',
    media: { kind: 'img', src: '/media/look-l1.webp', alt: 'Chicchi di caffè tostati adagiati in una piega di velluto bordeaux' },
    cgi: true,
  },
  {
    n: 'III',
    kicker: 'Il laboratorio',
    title: ['Su una collina', 'di Arezzo'],
    body: [
      'La torrefazione ha luogo, più che in uno stabilimento, in un laboratorio artigianale su una delle colline più panoramiche della città, a poco più di due chilometri dalla Casa del Vasari.',
      'Al mattino l’aroma del caffè tostato si diffonde attorno al laboratorio e gli sbuffi bianchi di vapore salgono dal camino.',
    ],
    quote: '«come da una grande “moka” domestica»',
    media: { kind: 'img', src: '/media/look-l2.webp', alt: 'Espresso con crema nocciola in una tazza bianca su pieghe di velluto' },
    cgi: true,
  },
  {
    n: 'IV',
    kicker: 'Il dosaggio',
    title: ['Numerose varietà,', 'una sola mano'],
    body: [
      'Nel dosaggio di numerose varietà di caffè provenienti da tutto il mondo, principalmente dal Brasile, si concretizza secondo la torrefazione la sua perizia trentennale.',
      'Moka Extra dichiara di selezionare le forniture e di utilizzare solo grani tracciati all’interno di una filiera sostenibile.',
    ],
    media: { kind: 'video' },
    cgi: true,
  },
  {
    n: 'V',
    kicker: 'Il gesto',
    title: ['Macinare', 'sul momento'],
    body: ['Macinare i chicchi sul momento regala al caffè un aroma più intenso e corposo, proprio come quello che si prende al bar.'],
    quote: '«al bar come a casa»',
    media: { kind: 'img', src: '/media/look-l3.webp', alt: 'Caffè macinato versato lungo la piega di un velluto color zafferano' },
    cgi: true,
  },
];

export function Lookbook() {
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const vid = useRef<ScrubVideoHandle>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setNear(true); io.disconnect(); } }, { rootMargin: '150% 0px' });
    io.observe(root.current!);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    initMotion();
    const el = root.current!;
    const mm = gsap.matchMedia();
    mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
      const t = track.current!;
      const dist = () => t.scrollWidth - window.innerWidth;
      const move = gsap.to(t, {
        x: () => -dist(),
        ease: 'none',
        scrollTrigger: { trigger: el, start: 'top top', end: () => `+=${dist()}`, pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1, refreshPriority: 3 },
      });
      gsap.utils.toArray<HTMLElement>('.lb-img', el).forEach((img) => {
        gsap.fromTo(img, { xPercent: -8, scale: 1.12 }, { xPercent: 8, scale: 1, ease: 'none', scrollTrigger: { trigger: img.parentElement!, containerAnimation: move, start: 'left right', end: 'right left', scrub: true } });
      });
      gsap.utils.toArray<HTMLElement>('.lb-copy', el).forEach((c) => {
        gsap.from(c.children, { y: 50, autoAlpha: 0, stagger: 0.08, ease: 'expo.out', duration: 1.6, scrollTrigger: { trigger: c, containerAnimation: move, start: 'left 75%', toggleActions: 'play none none reverse' } });
      });
      ScrollTrigger.create({
        trigger: '.lb-video', containerAnimation: move, start: 'left right', end: 'right left',
        onUpdate: (s) => vid.current?.setProgress(s.progress),
      });
      gsap.fromTo('.lb-rule', { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top top', end: () => `+=${dist()}`, scrub: true } });
    });
    mm.add('(max-width: 899px), (prefers-reduced-motion: reduce)', () => {
      gsap.utils.toArray<HTMLElement>('.lb-img', el).forEach((img) => {
        gsap.fromTo(img, { yPercent: -6, scale: 1.12 }, { yPercent: 6, scale: 1.02, ease: 'none', scrollTrigger: { trigger: img.parentElement!, start: 'top bottom', end: 'bottom top', scrub: true } });
      });
      ScrollTrigger.create({ trigger: '.lb-video', start: 'top bottom', end: 'bottom top', onUpdate: (s) => vid.current?.setProgress(s.progress) });
    });
    return () => mm.revert();
  }, []);

  return (
    <section id="lookbook" ref={root} className="lookbook" data-section aria-labelledby="lb-title">
      <div className="lb-track" ref={track}>
        <header className="lb-cover">
          <p className="kicker">Capitolo III · Lookbook</p>
          <h2 id="lb-title" className="display-xl">
            La <em>trama</em><br />del caffè
          </h2>
          <p className="lb-lede">Quattro tavole, impaginate come una rivista: le parole sono della torrefazione, le immagini sono studi CGI sul velluto.</p>
          <div className="lb-rule" aria-hidden="true" />
          <p className="lb-hint" aria-hidden="true">Scorri · la rivista si sfoglia</p>
        </header>
        {PAGES.map((p, i) => (
          <article key={p.n} className={`lb-page lb-page-${i % 2 ? 'b' : 'a'}`}>
            <figure className={p.media.kind === 'video' ? 'lb-fig lb-video' : 'lb-fig'}>
              {p.media.kind === 'img' ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="lb-img" src={p.media.src} alt={p.media.alt} width={1120} height={1400} loading="lazy" decoding="async" />
              ) : near ? (
                <ScrubVideo ref={vid} src="/media/lookbook.mp4" poster="/media/lookbook-poster.webp" className="lb-img" label="Un nastro di espresso scorre lungo una piega di raso crema dentro un velluto color cacao" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="lb-img" src="/media/lookbook-poster.webp" alt="" width={720} height={960} loading="lazy" decoding="async" />
              )}
              {p.cgi && <figcaption className="cgi-tag">CGI · rappresentazione</figcaption>}
            </figure>
            <div className="lb-copy">
              <p className="lb-n" aria-hidden="true">{p.n}</p>
              <p className="kicker">{p.kicker}</p>
              <h3 className="display-m">{p.title[0]} <em>{p.title[1]}</em></h3>
              {p.body.map((b, j) => (<p key={j} className={j === 0 ? 'lb-body dropcap' : 'lb-body'}>{b}</p>))}
              {p.quote && <blockquote className="lb-quote">{p.quote}<cite>— Moka Extra</cite></blockquote>}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
