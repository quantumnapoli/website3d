'use client';
import { useEffect, useRef } from 'react';
import { gsap, ScrollTrigger, prefersReducedMotion } from '@lab/kit/motion';
import { defer } from './sched';

type Leg = {
  n: string;
  when: string;
  where: string;
  title: string;
  text: string;
  img?: { src: string; w: number; h: number; alt: string; credit: string; cgi?: boolean };
  stamp?: [string, string];
};

// Tutte le tappe citano o riassumono il post ufficiale "La nostra storia" (caffeaco.it/post/la-nostra-storia).
const LEGS: Leg[] = [
  {
    n: '01',
    when: 'Anni ’30 del Novecento',
    where: 'Ovada → Genova',
    title: 'Ogni estate, verso il mare',
    text: 'Il sogno di un bambino, Stefano Carosio — per gli amici Nino — che ogni estate partiva da Ovada, nel basso Piemonte, alla volta di Genova dai cugini, a scoprire il mestiere della torrefazione.',
    stamp: ['GENOVA', 'ANNI ’30'],
  },
  {
    n: '02',
    when: 'Il porto',
    where: '44°24′N 08°55′E',
    title: 'Navi da mondi lontani',
    text: '“Il mare, la città e il suo porto, l’arrivo delle navi da mondi lontani, che portavano, impilati per bene, i sacchi di iuta con dentro il caffè a chicchi, accendevano la fantasia del piccolo piemontese.”',
    img: { src: '/media/cgi-quay.webp', w: 1600, h: 905, alt: 'Rappresentazione CGI: sacchi di iuta su una banchina nella nebbia, una nave sullo sfondo.', credit: 'CGI · rappresentazione del ricordo', cgi: true },
  },
  {
    n: '03',
    when: 'Dai cugini',
    where: 'L’arte della torrefazione',
    title: 'Sembrava una magia',
    text: 'Imparava dai gesti esperti dei cugini come i chicchi duri e verdi, tramite il calore e il costante movimento, diventassero più grandi, marroni, leggeri, friabili. Riconosceva già dal profumo ogni fase della trasformazione.',
    img: { src: '/media/beans-green-roasted.webp', w: 1800, h: 510, alt: 'Chicchi di caffè crudi, verdi, accanto a chicchi tostati.', credit: 'Foto ufficiale · caffeaco.it' },
  },
  {
    n: '04',
    when: 'Gli anni dell’attesa',
    where: 'Il sogno nel cassetto',
    title: 'Un amore che cresce',
    text: 'Nino ha dovuto lasciare il suo sogno per un po’ nel cassetto, ma non il suo amore per il caffè, che, anzi, è cresciuto e si è perfezionato.',
    img: { src: '/media/jute-sack.webp', w: 1600, h: 900, alt: 'Chicchi tostati su un sacco di iuta.', credit: 'Foto ufficiale · caffeaco.it' },
  },
  {
    n: '05',
    when: '1983',
    where: 'Ovada (AL)',
    title: 'La decisione più bella',
    text: 'Nel 1983 Nino ha preso la decisione più bella della sua vita e ha avviato una piccola torrefazione artigianale.',
    img: { src: '/media/roaster-bw.webp', w: 1080, h: 1080, alt: 'Fotografia in bianco e nero di una tostatrice in torrefazione.', credit: 'Foto ufficiale · caffeaco.it' },
    stamp: ['OVADA', '1983'],
  },
  {
    n: '06',
    when: 'Oggi',
    where: 'Via Rebba 59',
    title: 'Ancorata al sogno di Nino',
    text: 'Oggi il figlio Alberto porta avanti la torrefazione con la stessa passione, con ricerca e amore, e ha evoluto i servizi per i professionisti. ACO guarda avanti, pur restando saldamente ancorata alla tradizione e al sogno di Nino.',
    img: { src: '/media/warehouse.webp', w: 1400, h: 933, alt: 'Magazzino con sacchi di caffè crudo e confezioni ACO.', credit: 'Foto ufficiale · caffeaco.it' },
  },
];

function Stamp({ a, b }: { a: string; b: string }) {
  return (
    <svg className="stamp" viewBox="0 0 120 120" aria-hidden="true">
      <defs>
        <path id={`c-${a}`} d="M60 60 m-44 0 a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0" />
      </defs>
      <circle cx="60" cy="60" r="56" />
      <circle cx="60" cy="60" r="36" />
      <text className="stamp__ring">
        <textPath href={`#c-${a}`}>{`${a} · ${a} · ${a} ·`}</textPath>
      </text>
      <text x="60" y="66" textAnchor="middle" className="stamp__mid">{b}</text>
    </svg>
  );
}

export default function Logbook() {
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const el = root.current!;
    const tr = track.current!;
    const s = svg.current!;
    const route = s.querySelector<SVGPathElement>('.route-path')!;
    const draw = s.querySelector<SVGPathElement>('.route-draw')!;
    const ship = s.querySelector<SVGGElement>('.route-ship')!;

    // la rotta (decorativa) passa per il centro di ogni tappa, ondeggiando come una scia
    const build = () => {
      const W = tr.scrollWidth, H = tr.clientHeight;
      s.setAttribute('viewBox', `0 0 ${W} ${H}`);
      s.style.width = `${W}px`;
      const legs = [...tr.querySelectorAll<HTMLElement>('.leg')];
      const y0 = H * (innerWidth < 768 ? 0.29 : 0.285);
      const pts = [{ x: 0, y: y0 }, ...legs.map((l, i) => ({ x: l.offsetLeft + 36, y: y0 + (i % 2 ? H * 0.025 : -H * 0.02) })), { x: W, y: y0 }];
      let d = `M${pts[0].x},${pts[0].y}`;
      for (let i = 1; i < pts.length; i++) {
        const p = pts[i - 1], q = pts[i], mx = (p.x + q.x) / 2;
        d += ` C${mx},${p.y} ${mx},${q.y} ${q.x},${q.y}`;
      }
      route.setAttribute('d', d);
      draw.setAttribute('d', d);
      draw.style.strokeDasharray = `${draw.getTotalLength()}`;
      const marks = s.querySelector('.route-marks')!;
      marks.innerHTML = pts.slice(1, -1).map((p) => `<circle cx="${p.x}" cy="${p.y}" r="5"/><circle cx="${p.x}" cy="${p.y}" r="11" class="ring"/>`).join('');
    };
    build();

    if (prefersReducedMotion()) {
      el.classList.add('is-static');
      draw.style.strokeDashoffset = '0';
      return defer(2, () => {});
    }

    const len = () => draw.getTotalLength();
    let ctx: gsap.Context | null = null;
    const cancel = defer(2, () => { ctx = gsap.context(() => {
      const dist = () => tr.scrollWidth - innerWidth;
      const st = {
        trigger: el,
        start: 'top top',
        end: () => `+=${dist()}`,
        pin: true,
        scrub: 0.5,
        invalidateOnRefresh: true,
        anticipatePin: 1,
        onRefreshInit: build,
      };
      const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: st });
      tl.to(tr, { x: () => -dist(), duration: 1 }, 0);
      tl.to(s, { x: () => -dist(), duration: 1 }, 0);
      tl.fromTo(draw, { strokeDashoffset: () => len() }, { strokeDashoffset: 0, duration: 1 }, 0);
      const pos = { t: 0 };
      tl.to(pos, {
        t: 1,
        duration: 1,
        onUpdate: () => {
          const L = len();
          const p = draw.getPointAtLength(pos.t * L);
          const p2 = draw.getPointAtLength(Math.min(L, pos.t * L + 2));
          const a = (Math.atan2(p2.y - p.y, p2.x - p.x) * 180) / Math.PI;
          ship.setAttribute('transform', `translate(${p.x},${p.y}) rotate(${a})`);
        },
      }, 0);
      tl.fromTo('.log__bathy', { xPercent: 0 }, { xPercent: -18, duration: 1 }, 0);
      // ogni tappa si "accende" quando entra nel quadro: tween nella timeline stessa (niente trigger annidati)
      const D = Math.max(1, dist());
      const W = innerWidth;
      const clamp = (v: number) => Math.min(1, Math.max(0, v));
      gsap.utils.toArray<HTMLElement>('.leg').forEach((leg) => {
        const L = leg.offsetLeft;
        const at = clamp((L - W * 0.8) / D);
        const len2 = Math.max(0.02, (W * 0.35) / D);
        const fx = leg.querySelectorAll('.leg__fx');
        if (L < W * 0.8) gsap.set(fx, { autoAlpha: 1 });
        else tl.fromTo(fx, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, stagger: len2 / 8, duration: len2, ease: 'power2.out' }, at);
        const img = leg.querySelector('.leg__img img');
        if (img) {
          const a0 = clamp((L - W) / D), a1 = clamp((L + leg.offsetWidth) / D);
          tl.fromTo(img, { xPercent: -8, scale: 1.12 }, { xPercent: 8, scale: 1.12, duration: Math.max(0.01, a1 - a0) }, a0);
        }
      });
    }, el); });
    return () => { cancel(); ctx?.revert(); };
  }, []);

  return (
    <section id="diario" data-section className="log" ref={root} aria-labelledby="log-title">
      <svg className="log__bathy" viewBox="0 0 2400 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {Array.from({ length: 14 }).map((_, i) => (
          <path key={i} d={`M-50 ${160 + i * 52} C 400 ${90 + i * 58}, 700 ${260 + i * 44}, 1100 ${180 + i * 50} S 1800 ${120 + i * 56}, 2450 ${210 + i * 46}`} />
        ))}
      </svg>
      <div className="log__head">
        <p className="kicker">Tappa 01 · Diario di bordo</p>
        <h2 id="log-title">Storia di un bambino, di un amore per il caffè.</h2>
      </div>
      <svg className="log__route" ref={svg} aria-hidden="true">
        <path className="route-path" />
        <path className="route-draw" />
        <g className="route-marks" />
        <g className="route-ship">
          <path d="M-12,-6 L10,0 L-12,6 L-7,0 Z" />
        </g>
      </svg>
      <div className="log__track" ref={track}>
        <div className="leg leg--intro">
          <p className="leg__fx mono">Le cose lente hanno sapore per chi le sa aspettare…</p>
          <p className="leg__fx log__intro">
            Sei tappe, una sola rotta: quella raccontata da Caffè ACO. La linea tratteggiata è un disegno, non una tratta commerciale: unisce i
            luoghi della storia, da Ovada al porto di Genova e ritorno.
          </p>
          <p className="leg__fx mono log__coords">Ovada 44°38′N 08°39′E &nbsp;·&nbsp; Genova 44°24′N 08°55′E</p>
        </div>
        {LEGS.map((l) => (
          <article className={`leg ${l.img ? '' : 'leg--text'}`} key={l.n} aria-labelledby={`leg-${l.n}`}>
            <p className="leg__fx leg__meta">
              <span className="leg__n">Tappa {l.n}</span>
              <span>{l.when}</span>
              <span>{l.where}</span>
            </p>
            <h3 className="leg__fx" id={`leg-${l.n}`}>{l.title}</h3>
            <p className="leg__fx leg__text">{l.text}</p>
            {l.img && (
              <figure className="leg__fx leg__img">
                <div className="leg__frame">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={l.img.src} width={l.img.w} height={l.img.h} alt={l.img.alt} loading="lazy" decoding="async" />
                </div>
                <figcaption className={l.img.cgi ? 'tag tag--cgi' : 'tag'}>{l.img.credit}</figcaption>
              </figure>
            )}
            {l.stamp && <Stamp a={l.stamp[0]} b={l.stamp[1]} />}
          </article>
        ))}
        <div className="leg leg--end">
          <p className="leg__fx mono">Fine del diario · si entra in torrefazione</p>
          <p className="leg__fx log__end">“Oggi ACO guarda avanti, pur restando saldamente ancorata alla tradizione e al sogno di Nino.”</p>
          <p className="leg__fx tag">Fonte: caffeaco.it — La nostra storia</p>
        </div>
      </div>
    </section>
  );
}
