'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { FLAVOURS } from '@/lib/flavours';
import { openSheet } from '@/lib/sheet';
import { cardStack, counters, liveMarquee, refreshOnFonts, seams, steps } from '@/lib/sectionFx';
import { anchor, goTo, NAV } from './SiteHeader';
import { Spin } from './Spin';

// Le sezioni del sito del marchio, dopo l'esperienza 3D.
// Effetti presi dal catalogo docs/gsap e riscritti qui:
//  006 paragraph_highlight   il manifesto si "accende" parola per parola con lo scroll
//  035 accordion_media_reveal  la gamma: quattro pannelli di colore, quello attivo si apre (hover, focus o tocco)
//  013 + 024 marquee         due righe che scorrono sempre in direzioni opposte; lo scroll le spinge e le inclina
//  018 stacked_cards_parallax  su mobile le schede della gamma si impilano come un mazzo
//  027 random_letter_drop    i nomi delle birre cadono lettera per lettera, in ordine casuale
//  046 letter_shuffle_reveal i nomi dei passi del processo si compongono a lettere mescolate
// più: numeri che contano, passi che si allagano di colore, cuciture inclinate tra le sezioni (lib/sectionFx.ts).
// WILD HOP è un marchio immaginario: testi, numeri, indirizzo e orari sono inventati (vedi README).

const MANIFESTO =
  'We brew four beers. Not forty. Each one loud enough to have an opinion and clean enough to order twice.';

// `from`: da dove parte il conteggio quando il numero entra in vista
const FACTS = [
  { value: '04', from: 0, label: 'Beers in the core range. That is the whole list.' },
  { value: '440', from: 0, unit: 'ml', label: 'One can size. Tall enough to share, small enough not to.' },
  { value: '24', from: 0, unit: 'h', label: 'From tank to can. Fresh is a deadline, not a word on a label.' },
  { value: '0', from: 12, label: 'Filters, pasteurisers or shortcuts between the tank and you.' },
];

const STEPS = [
  {
    name: 'Mash',
    spec: '66 °C / 60 min',
    text: 'Malted barley, oats and wheat meet hot water. An hour later we have wort, and the brewhouse smells like breakfast.',
  },
  {
    name: 'Boil',
    spec: '100 °C / 75 min',
    text: 'Hops go in early for bitterness and late for aroma. Blaze takes a detour first: it sours in the kettle overnight.',
  },
  {
    name: 'Ferment',
    spec: '10 to 21 days',
    text: 'Yeast does the real work while we check gravity and stay out of the way. Haze and Pine get their dry hop here.',
  },
  {
    name: 'Can',
    spec: '440 ml / kept cold',
    text: 'No filter, no pasteuriser. Filled cold, seamed and out of the door while the hops are still shouting.',
  },
];

const HOURS: [string, string][] = [
  ['Mon – Tue', 'Closed. We are brewing.'],
  ['Wed – Thu', '16:00 – 23:00'],
  ['Friday', '16:00 – 01:00'],
  ['Saturday', '12:00 – 01:00'],
  ['Sunday', '12:00 – 22:00'],
];

const MARQUEE = ['Break the ordinary', 'Crafted for the bold'];

/** Titolo spezzato in righe: ogni riga sale da sotto il proprio bordo. */
function Lines({ lines }: { lines: string[] }) {
  return (
    <>
      {lines.map((l) => (
        <span key={l} className="line">
          <span data-line>{l}</span>
        </span>
      ))}
    </>
  );
}

/** Parola spezzata in lettere animabili; chi legge lo schermo riceve la parola intera. */
function Letters({ text }: { text: string }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span className="letters" aria-hidden="true">
        {[...text].map((c, i) => (
          <span key={i} className="letter">
            <span data-letter>{c}</span>
          </span>
        ))}
      </span>
    </>
  );
}

/** Cucitura inclinata in cima a una sezione, nel colore di quella che la precede. */
function Seam({ from, flip }: { from: string; flip?: boolean }) {
  return <i className="seam" data-seam data-flip={flip} style={{ background: from }} aria-hidden="true" />;
}

function Arrow() {
  return (
    <span className="cta__arrow" aria-hidden="true">
      →
    </span>
  );
}

function Range({ shots }: { shots: string[] }) {
  const [open, setOpen] = useState(0);
  // l'accordion vale solo sugli schermi larghi: su mobile le quattro schede sono tutte aperte, in colonna
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 900px)');
    const sync = () => setWide(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // schermi larghi: quando un pannello si apre il suo nome cade lettera per lettera (027, variante a evento)
  const panels = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!wide || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const letters = panels.current?.querySelectorAll(`#panel-${FLAVOURS[open].id} .panel__name [data-letter]`);
    if (!letters?.length) return;
    const tween = gsap.fromTo(
      letters,
      { yPercent: -108 },
      { yPercent: 0, duration: 0.7, delay: 0.18, ease: 'power3.out', stagger: { each: 0.06, from: 'random' } },
    );
    return () => {
      tween.kill();
      gsap.set(letters, { clearProps: 'transform' });
    };
  }, [open, wide]);

  return (
    <section id="range" className="range" aria-labelledby="range-title">
      <div className="range__head">
        <h2 id="range-title" className="display" data-reveal-lines>
          <Lines lines={['The Core Four']} />
        </h2>
        <p data-reveal>Brewed all year, canned every week. Pick a colour.</p>
      </div>

      <div className="range__panels" ref={panels}>
        {FLAVOURS.map((f, i) => {
          const isOpen = !wide || open === i;
          return (
            <article
              key={f.id}
              className="panel"
              data-open={isOpen}
              style={{ ['--c' as string]: f.color }}
              onPointerEnter={(e) => {
                if (wide && e.pointerType === 'mouse') setOpen(i);
              }}
            >
              {/* pannello chiuso: il nome in verticale è il pulsante che lo apre (click, tocco o tastiera) */}
              <button
                type="button"
                className="panel__tab"
                aria-expanded={isOpen}
                aria-controls={`panel-${f.id}`}
                tabIndex={wide && !isOpen ? 0 : -1}
                onClick={() => setOpen(i)}
                onFocus={() => wide && setOpen(i)}
              >
                <span className="panel__tab-num">{f.num}</span>
                <span className="panel__tab-name">{f.name}</span>
              </button>

              <div id={`panel-${f.id}`} className="panel__body" inert={!isOpen}>
                <p className="panel__num">
                  {f.num}
                  <span> / 04</span>
                </p>
                <h3 className="panel__name">
                  <Letters text={f.name} />
                </h3>
                <p className="panel__style">
                  {f.style} · {f.abv}% ABV
                </p>
                <p className="panel__blurb">{f.blurb}</p>
                <dl className="panel__specs">
                  <div>
                    <dt>Tastes of</dt>
                    <dd>{f.notes.join(', ')}</dd>
                  </div>
                  <div>
                    <dt>Hops</dt>
                    <dd>{f.hops}</dd>
                  </div>
                  <div>
                    <dt>Bitterness</dt>
                    <dd>{f.ibu} IBU</dd>
                  </div>
                  <div>
                    <dt>Serve at</dt>
                    <dd>{f.serve}</dd>
                  </div>
                  <div>
                    <dt>Goes with</dt>
                    <dd>{f.pairing}</dd>
                  </div>
                </dl>
                <button type="button" className="more" onClick={(e) => openSheet(i, e.currentTarget)}>
                  <span className="sr-only">{f.name} </span>
                  Spec sheet
                  <span className="more__plus" aria-hidden="true">
                    +
                  </span>
                </button>
              </div>

              {/* scatto di prodotto generato dal modello 3D; senza WebGL resta il numero */}
              <div className="panel__shot" aria-hidden={!shots[i]}>
                {shots[i] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={shots[i]} alt={`A can of Wild Hop ${f.name}, ${f.style}`} width={880} height={1100} />
                ) : (
                  <span className="panel__ghost">{f.num}</span>
                )}
              </div>
              {/* mobile: velo che scurisce la scheda quando la successiva le sale sopra */}
              <span className="panel__veil" aria-hidden="true" />
            </article>
          );
        })}
      </div>

      <div className="range__foot">
        <p data-reveal>Four-packs and single cans at the taproom, and at the bottle shops and bars that pour us.</p>
        <a href="#taproom" className="cta cta--ink" onClick={anchor('taproom')} data-reveal>
          Find the four
          <Arrow />
        </a>
      </div>
    </section>
  );
}

type Props = {
  shots: string[];
  /** stato del palco 3D (per preparare la giostra) e scheda prodotto aperta sopra la pagina */
  ready: boolean;
  webgl: boolean;
  covered: boolean;
};

export function Sections({ shots, ready, webgl, covered }: Props) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!root.current) return;
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia(root);
    // con "riduci movimento" non si anima nulla: i testi sono già al loro posto
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const q = gsap.utils.selector(root);

      // titoli: le righe salgono da sotto il proprio bordo
      q('[data-reveal-lines]').forEach((el) => {
        gsap.from(el.querySelectorAll('[data-line]'), {
          yPercent: 108,
          duration: 0.9,
          ease: 'power3.out',
          stagger: 0.09,
          scrollTrigger: { trigger: el, start: 'top 86%', once: true },
        });
      });
      // testi e blocchi: entrano a gruppi quando arrivano in vista
      ScrollTrigger.batch(q('[data-reveal]'), {
        start: 'top 90%',
        once: true,
        onEnter: (els) =>
          gsap.fromTo(
            els,
            { autoAlpha: 0, y: 26 },
            { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.07, overwrite: true },
          ),
      });
      gsap.set(q('[data-reveal]'), { autoAlpha: 0 });
      // filetti: si tracciano da sinistra
      q('[data-rule]').forEach((el) => {
        gsap.from(el, {
          scaleX: 0,
          duration: 1,
          ease: 'power3.inOut',
          scrollTrigger: { trigger: el, start: 'top 92%', once: true },
        });
      });

      // 006: il manifesto si accende parola per parola mentre lo si attraversa
      const words = q('[data-word]');
      gsap.fromTo(
        words,
        { opacity: 0.14 },
        {
          opacity: 1,
          ease: 'none',
          stagger: 0.1,
          scrollTrigger: { trigger: words[0]?.parentElement, start: 'top 80%', end: 'bottom 48%', scrub: 0.4 },
        },
      );

      // 013 + 024: due righe sempre in movimento, in direzioni opposte, spinte e inclinate dallo scroll
      const stopMarquee = liveMarquee(q('[data-marquee]'));
      // i numeri contano, i passi del processo si allagano di colore, le sezioni entrano con il bordo inclinato
      counters(q('[data-count]'));
      steps(q('.step'));
      seams(q('[data-seam]'));
      // orari della taproom: una riga dopo l'altra
      gsap.from(q('.hours tr'), {
        autoAlpha: 0,
        duration: 0.5,
        ease: 'power2.out',
        stagger: 0.08,
        delay: 0.15,
        scrollTrigger: { trigger: q('.hours')[0], start: 'top 88%', once: true },
      });
      const stopFonts = refreshOnFonts();

      // la scritta gigante in fondo sale lettera per lettera
      const mark = q('[data-wordmark]')[0];
      if (mark) {
        gsap.from(mark.querySelectorAll('span'), {
          yPercent: 100,
          duration: 1,
          ease: 'power4.out',
          stagger: 0.045,
          scrollTrigger: { trigger: mark, start: 'top 96%', once: true },
        });
      }
      return () => {
        stopMarquee();
        stopFonts();
      };
    });
    // 018 + 027, schermi stretti: la gamma è un mazzo di schede che si impilano
    mm.add('(prefers-reduced-motion: no-preference) and (max-width: 899px)', () => {
      const deck = root.current?.querySelector<HTMLElement>('.range__panels');
      return deck ? cardStack(deck) : undefined;
    });
    // schermi larghi: le lattine della gamma scorrono un po' più piano della pagina
    mm.add('(prefers-reduced-motion: no-preference) and (min-width: 900px)', () => {
      gsap.fromTo(
        root.current!.querySelectorAll('.panel__shot'),
        { yPercent: 5 },
        {
          yPercent: -2,
          ease: 'none',
          scrollTrigger: { trigger: '.range__panels', start: 'top bottom', end: 'bottom top', scrub: 0.6 },
        },
      );
    });
    return () => mm.revert();
  }, []);

  return (
    <div ref={root} className="site">
      {/* ---------- storia ---------- */}
      <section id="story" className="story" aria-labelledby="story-title">
        <Seam from="var(--color-carbon)" />
        <p className="eyebrow" data-reveal>
          Wild Hop Brewing Co. / Est. 2026
        </p>
        <h2 id="story-title" className="story__manifesto display">
          {MANIFESTO.split(' ').map((w, i) => (
            <span key={i} data-word>
              {w}{' '}
            </span>
          ))}
        </h2>
        <div className="story__cols">
          <p data-reveal>
            Wild Hop started with one rule: keep the range small enough to brew every beer properly. No seasonal of the
            week, no twenty taps of almost the same thing.
          </p>
          <p data-reveal>
            So there are four. A hazy one, a sour one, a bitter one and a dark one. Each gets its own colour, its own
            can and our full attention, batch after batch.
          </p>
        </div>
        <div className="rule" data-rule />
        <ul className="facts">
          {FACTS.map((f) => (
            <li key={f.label} data-reveal>
              <p className="facts__value">
                <span className="sr-only">{f.value}</span>
                <b aria-hidden="true" data-count={Number(f.value)} data-from={f.from} data-pad={f.value.length}>
                  {f.value}
                </b>
                {f.unit && <span>{f.unit}</span>}
              </p>
              <p className="facts__label">{f.label}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------- gamma ---------- */}
      <Range shots={shots} />

      {/* ---------- fascia in movimento ---------- */}
      <div className="marquee" aria-hidden="true">
        {[0, 1].map((r) => (
          <div key={r} className="marquee__row" data-marquee>
            {Array.from({ length: 6 }, (_, k) => (
              <span key={k}>
                {MARQUEE[(k + r) % 2]}
                <i />
              </span>
            ))}
          </div>
        ))}
      </div>

      {/* ---------- giostra: le quattro lattine insieme, da far girare ---------- */}
      <Spin ready={ready} webgl={webgl} paused={covered} />

      {/* ---------- processo ---------- */}
      <section id="process" className="process" aria-labelledby="process-title">
        <div className="process__intro">
          <p className="eyebrow" data-reveal>
            How the four get made
          </p>
          <h2 id="process-title" className="display" data-reveal-lines>
            <Lines lines={['Water, malt,', 'hops, yeast.', 'Then patience.']} />
          </h2>
          <p data-reveal>
            Four ingredients, four steps and one brewhouse. Nothing here is secret, it just takes longer than most
            people are willing to wait.
          </p>
        </div>
        <ol className="steps">
          {STEPS.map((s, i) => (
            <li key={s.name} className="step">
              <span className="step__flood" style={{ background: FLAVOURS[i].color }} aria-hidden="true" />
              <div className="rule" data-rule />
              <div className="step__row">
                <span className="step__num" data-reveal>
                  0{i + 1}
                </span>
                <div className="step__main">
                  <h3 className="display">
                    <Letters text={s.name} />
                  </h3>
                  <p data-reveal>{s.text}</p>
                </div>
                <p className="step__spec" data-reveal>
                  {s.spec}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------- taproom ---------- */}
      <section id="taproom" className="taproom" aria-labelledby="taproom-title" tabIndex={-1}>
        <Seam from="var(--color-ice)" flip />
        <div className="taproom__head">
          <p className="eyebrow" data-reveal>
            The taproom
          </p>
          <h2 id="taproom-title" className="display" data-reveal-lines>
            <Lines lines={['Drink it', 'at the source.']} />
          </h2>
        </div>
        <div className="taproom__grid">
          <div data-reveal>
            <h3 className="label">Where</h3>
            <address>
              Wild Hop Brewing Co.
              <br />
              Unit 4, Kiln Yard
              <br />
              Harbour District
            </address>
            <p className="taproom__note">
              Twelve taps, the four on all of them. Dogs welcome, kids until seven, cards only.
            </p>
          </div>
          <div data-reveal>
            <h3 className="label">When</h3>
            <table className="hours">
              <tbody>
                {HOURS.map(([day, time]) => (
                  <tr key={day}>
                    <th scope="row">{day}</th>
                    <td>{time}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div data-reveal>
            <h3 className="label">Trade</h3>
            <p className="taproom__trade">
              Running a bar or a bottle shop? We deliver cold, every Thursday. Ask for the four at the taproom counter.
            </p>
            <a href="#range" className="cta cta--ink" onClick={anchor('range')}>
              See the range
              <Arrow />
            </a>
          </div>
        </div>
      </section>

      {/* ---------- chiusura ---------- */}
      <footer className="footer">
        <Seam from="var(--color-volt)" />
        <div className="footer__cta">
          <h2 className="display" data-reveal-lines>
            <Lines lines={['Break', 'the ordinary.']} />
          </h2>
          <div className="footer__actions" data-reveal>
            <a
              href="#top"
              className="cta"
              onClick={(e) => {
                e.preventDefault();
                goTo('top');
              }}
            >
              Back to the four
              <span className="cta__arrow" aria-hidden="true">
                ↑
              </span>
            </a>
            <a href="#range" className="link" onClick={anchor('range')}>
              The range
            </a>
            <a href="#taproom" className="link" onClick={anchor('taproom')}>
              The taproom
            </a>
          </div>
        </div>

        <div className="rule rule--ice" data-rule />
        <div className="footer__cols">
          <div>
            <h3 className="label">Explore</h3>
            <ul>
              {NAV.map((n) => (
                <li key={n.id}>
                  <a href={`#${n.id}`} className="link" onClick={anchor(n.id)}>
                    {n.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="label">The four</h3>
            <ul>
              {FLAVOURS.map((f, i) => (
                <li key={f.id}>
                  <button type="button" className="link footer__beer" onClick={(e) => openSheet(i, e.currentTarget)}>
                    {f.name} <span>{f.style}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="label">Visit</h3>
            <p>
              Unit 4, Kiln Yard
              <br />
              Harbour District
              <br />
              Wed to Sun
            </p>
          </div>
          <div>
            <h3 className="label">The small print</h3>
            <p>Brewed for adults. Drink it cold, drink it slowly, and get home safe.</p>
          </div>
        </div>

        <p className="footer__mark display" data-wordmark aria-hidden="true">
          {[...'WILD HOP'].map((c, i) => (
            <span key={i}>{c === ' ' ? ' ' : c}</span>
          ))}
        </p>

        <div className="footer__legal">
          <p>© 2026 Wild Hop Brewing Co.</p>
          {/* nota della repo: il marchio è una demo, lo si dichiara in chiaro */}
          <p className="concept-note" lang="it">
            Concept dimostrativo indipendente: WILD HOP è un marchio immaginario. Birre, indirizzo, orari e numeri sono
            inventati per la demo e nessun prodotto è in vendita.
          </p>
        </div>
      </footer>
    </div>
  );
}
