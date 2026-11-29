'use client';
// Loading di Caffen — «La pianta»: una tavola d'architetto si disegna linea per linea (assi, muri, porte,
// piedistalli, quote) mentre i caricamenti reali avanzano; i livelli 00→100 sono letti in mono su un'asta
// altimetrica e su sei solai di cemento, che si «gettano» dal basso verso l'alto (uno per sesto di progresso).
// A caricamento concluso la tavola si stampa su ciascun solaio e i sei solai scorrono in orizzontale, alternati
// e sfalsati, scoprendo la galleria della hero. Tutto il disegno è pilotato da `--pre` (CSS calc) e da `pre.subscribe`.
// Solo transform / opacity / clip-path / proprietà di pittura (stroke-dashoffset, fill): nessun layout shift.
import { useEffect, useRef, useState } from 'react';
import { gsap } from '@lab/kit/motion';
import { getPreloader } from '@lab/kit/preloader';

type V = React.CSSProperties;
const win = (a: number, b: number): V => ({ ['--a' as string]: a, ['--b' as string]: b });

/** tratto che si disegna (stroke-dashoffset via --pre) */
const D = ({ d, a, b, c = '' }: { d: string; a: number; b: number; c?: string }) => (
  <path d={d} pathLength={1} className={`dr ${c}`} style={win(a, b)} />
);
/** campitura a tratteggio (sezione muraria) che compare */
const H = ({ d, a, b }: { d: string; a: number; b: number }) => <path d={d} className="hatch" style={win(a, b)} />;
/** quota/etichetta mono che compare */
const T = ({ x, y, a, children, m = false, r }: { x: number; y: number; a: number; children: React.ReactNode; m?: boolean; r?: number }) => (
  <text x={x} y={y} className={`t fd${m ? ' t--m' : ''}`} style={win(a, a)} transform={r ? `rotate(${r} ${x} ${y})` : undefined}>{children}</text>
);
const bubble = (cx: number, cy: number, r: number) => `M${cx + r} ${cy}a${r} ${r} 0 1 0 ${-2 * r} 0a${r} ${r} 0 1 0 ${2 * r} 0`;
const tick = (x: number, y: number) => `M${x - 5} ${y + 5}L${x + 5} ${y - 5}`;
const LV = [0, 1, 2, 3, 4, 5];

/** asta dei livelli: scala 00→100 con indice che sale */
function Staff({ x, y0, h, lab }: { x: number; y0: number; h: number; lab: number }) {
  const step = h / 5;
  return (
    <g>
      <D d={`M${x} ${y0}V${y0 - h}`} a={0} b={0.25} c="thin" />
      <rect className="stf" x={x - 2.5} y={y0 - h} width={5} height={h} style={{ transformOrigin: `${x}px ${y0}px` }} />
      {LV.map((i) => (
        <g key={i}>
          <D d={`M${x - 6} ${y0 - step * i}H${x + 6}`} a={0.02 * i} b={0.02 * i + 0.1} />
          <T x={x + lab} y={y0 - step * i + 4} a={0.04 * i + 0.04}>{String(i * 20).padStart(2, '0')}</T>
        </g>
      ))}
      <path className="mk" d={`M${x - 10} ${y0}l-12 -7v14z`} style={{ ['--h' as string]: `${-h}px` }} />
    </g>
  );
}

/** Pianta orizzontale (desktop): gallery con sale A-B-C, 9000 × 3600 (quote di regia) */
function PlanLandscape() {
  const X = [150, 450, 750, 1050];
  return (
    <svg className="pre-plan pre-plan--d" viewBox="88 10 1100 516" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
      {/* assi strutturali e bolle */}
      <D d="M124 80H1086M124 440H1086" a={0} b={0.14} c="thin" />
      {X.map((x, i) => <D key={x} d={`M${x} 56V462`} a={0.02 * i} b={0.14 + 0.02 * i} c="thin" />)}
      {X.map((x, i) => (
        <g key={x}><D d={bubble(x, 40, 14)} a={0.06 + 0.02 * i} b={0.16 + 0.02 * i} /><T x={x - 3.5} y={44} a={0.14 + 0.02 * i}>{i + 1}</T></g>
      ))}
      <D d={bubble(110, 80, 14)} a={0.1} b={0.2} /><T x={106.5} y={84} a={0.16}>B</T>
      <D d={bubble(110, 440, 14)} a={0.12} b={0.22} /><T x={106.5} y={444} a={0.18}>A</T>

      {/* muri: perimetro con ingresso, partizioni con porte */}
      <D d="M150 230V80H1050V440H150V300" a={0.1} b={0.3} c="w2" />
      <D d="M162 230V92H1038V428H162V300" a={0.18} b={0.36} />
      <D d="M150 230H162M150 300H162" a={0.3} b={0.34} />
      <D d="M444 92V230M456 92V230M444 300V428M456 300V428M444 230H456M444 300H456" a={0.3} b={0.44} />
      <D d="M744 92V220M756 92V220M744 290V428M756 290V428M744 220H756M744 290H756" a={0.34} b={0.48} />
      <D d="M456 230H526M526 230A70 70 0 0 1 456 300" a={0.42} b={0.54} c="thin" />
      <D d="M744 290H674M674 290A70 70 0 0 1 744 220" a={0.44} b={0.56} c="thin" />
      <D d="M92 265H140M128 254L141 265L128 276" a={0.36} b={0.46} />
      <H d="M150 80H1050V92H150ZM150 428H1050V440H150ZM1038 92H1050V428H1038ZM150 92H162V230H150ZM150 300H162V428H150ZM444 92H456V230H444ZM444 300H456V428H444ZM744 92H756V220H744ZM744 290H756V428H744Z" a={0.5} b={0.64} />

      {/* sale, piedistalli, tazzina e pacchetto */}
      <T x={172} y={114} a={0.56} m>Sala A</T><T x={472} y={114} a={0.58} m>Sala B</T><T x={772} y={114} a={0.6} m>Sala C</T>
      <D d="M262 222H338V298H262ZM262 222L338 298M338 222L262 298" a={0.46} b={0.6} />
      <D d="M562 222H638V298H562Z" a={0.48} b={0.6} />
      <D d="M862 222H938V298H862Z" a={0.5} b={0.62} />
      <D d="M922 260a22 22 0 1 0 -44 0a22 22 0 1 0 44 0M912 260a12 12 0 1 0 -24 0a12 12 0 1 0 24 0M922 254H934V266H922" a={0.52} b={0.66} c="thin" />
      <D d="M583 236H617V284H583ZM583 244H617" a={0.54} b={0.68} c="pack" />

      {/* quote */}
      <D d="M150 478H1050" a={0.62} b={0.76} c="thin" />
      <D d={X.map((x) => tick(x, 478)).join('')} a={0.66} b={0.78} />
      <D d={X.map((x) => `M${x} 446V486`).join('')} a={0.62} b={0.74} c="thin" />
      <D d="M150 508H1050M150 486V514M1050 486V514" a={0.7} b={0.84} c="thin" />
      <D d={`${tick(150, 508)}${tick(1050, 508)}`} a={0.78} b={0.86} />
      <T x={290} y={470} a={0.74}>3000</T><T x={590} y={470} a={0.76}>3000</T><T x={890} y={470} a={0.78}>3000</T>
      <T x={590} y={502} a={0.84}>9000</T>
      <D d="M1090 80V440M1056 80H1100M1056 440H1100" a={0.7} b={0.84} c="thin" />
      <D d="M1085 85L1095 75M1085 445L1095 435" a={0.8} b={0.88} />
      <T x={1080} y={260} a={0.86} r={-90}>3600</T>

      {/* nord e asta dei livelli */}
      <D d={`${bubble(1140, 50, 18)}M1140 66V36M1133 44L1140 34L1147 44`} a={0.72} b={0.86} />
      <T x={1136.5} y={22} a={0.84}>N</T>
      <Staff x={1140} y0={440} h={360} lab={16} />
    </svg>
  );
}

/** Pianta verticale (mobile 9:16): stessa galleria, sale in colonna, progettata per il formato alto */
function PlanPortrait() {
  const Y = [70, 190, 310, 430];
  return (
    <svg className="pre-plan pre-plan--m" viewBox="34 8 330 476" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
      <D d={Y.map((y) => `M64 ${y}H254`).join('')} a={0} b={0.14} c="thin" />
      <D d="M90 48V452M240 48V452" a={0.02} b={0.16} c="thin" />
      {Y.map((y, i) => (
        <g key={y}><D d={bubble(52, y, 12)} a={0.06 + 0.02 * i} b={0.16 + 0.02 * i} /><T x={48.5} y={y + 4} a={0.14 + 0.02 * i}>{i + 1}</T></g>
      ))}
      <D d={bubble(90, 36, 12)} a={0.1} b={0.2} /><T x={86.5} y={40} a={0.16}>A</T>
      <D d={bubble(240, 36, 12)} a={0.12} b={0.22} /><T x={236.5} y={40} a={0.18}>B</T>

      <D d="M140 430H90V70H240V430H190" a={0.1} b={0.3} c="w2" />
      <D d="M140 420H100V80H230V420H190" a={0.18} b={0.36} />
      <D d="M140 420V430M190 420V430" a={0.3} b={0.34} />
      <D d="M100 185H130M100 195H130M170 185H230M170 195H230M130 185V195M170 185V195" a={0.3} b={0.44} />
      <D d="M100 305H160M100 315H160M200 305H230M200 315H230M160 305V315M200 305V315" a={0.34} b={0.48} />
      <D d="M130 195V235M130 235A40 40 0 0 0 170 195" a={0.42} b={0.54} c="thin" />
      <D d="M200 305V265M200 265A40 40 0 0 0 160 305" a={0.44} b={0.56} c="thin" />
      <H d="M90 70H240V80H90ZM90 80H100V420H90ZM90 420H140V430H90ZM230 80H240V420H230ZM190 420H240V430H190ZM100 185H130V195H100ZM170 185H230V195H170ZM100 305H160V315H100ZM200 305H230V315H200Z" a={0.5} b={0.64} />

      <T x={106} y={98} a={0.56} m>Sala A</T><T x={106} y={212} a={0.58} m>Sala B</T><T x={106} y={332} a={0.6} m>Sala C</T>
      <D d="M143 108H187V152H143ZM143 108L187 152M187 108L143 152" a={0.46} b={0.6} />
      <D d="M143 228H187V272H143Z" a={0.48} b={0.6} />
      <D d="M143 348H187V392H143Z" a={0.5} b={0.62} />
      <D d="M178 370a13 13 0 1 0 -26 0a13 13 0 1 0 26 0M172 370a7 7 0 1 0 -14 0a7 7 0 1 0 14 0" a={0.52} b={0.66} c="thin" />
      <D d="M155 236H175V264H155ZM155 243H175" a={0.54} b={0.68} c="pack" />

      <D d="M272 70V430M246 70H282M246 430H282" a={0.64} b={0.8} c="thin" />
      <D d={`${tick(272, 70)}${tick(272, 430)}`} a={0.76} b={0.86} />
      <T x={262} y={250} a={0.84} r={-90}>9000</T>
      <D d="M90 474H240M90 436V484M240 436V484" a={0.7} b={0.84} c="thin" />
      <D d={`${tick(90, 474)}${tick(240, 474)}`} a={0.8} b={0.88} />
      <T x={150} y={466} a={0.86}>3600</T>

      <D d={`${bubble(318, 38, 14)}M318 50V28M313 34L318 26L323 34`} a={0.72} b={0.86} />
      <T x={314.5} y={18} a={0.84}>N</T>
      <Staff x={318} y0={430} h={360} lab={10} />
    </svg>
  );
}

function Sheet() {
  return (
    <>
      <div className="pre-top mono" aria-hidden="true">
        <span>Caffen · The Architecture of Aroma</span>
        <span className="pre-top__r">Tav. A.00 · Pianta della galleria</span>
      </div>
      <div className="pre-box"><PlanLandscape /><PlanPortrait /></div>
      <div className="pre-n" aria-hidden="true"><span data-pre-n>000</span><small className="mono">/100 · livello</small></div>
      <div className="pre-cart mono" aria-hidden="true">
        <b className="pre-cart__a">Caffen</b><span className="pre-cart__b">Tav. A.00</span>
        <span className="pre-cart__c">Aroma di Napoli dal 1955</span><span className="pre-cart__d">Linea Espresso Bar</span>
        <span className="pre-cart__e">Quote di regia, mm</span><span className="pre-cart__f">Livelli 00→100</span>
        <i className="pre-cart__bar" />
      </div>
    </>
  );
}

export default function Loader() {
  const root = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const el = root.current!;
    let dead = false;
    const pre = getPreloader({ min: 1500 });
    let last = -1;
    const off = pre.subscribe((p) => {
      const v = Math.round(p * 100);
      if (v === last) return;
      last = v;
      el.querySelectorAll<HTMLElement>('.pre-layer [data-pre-n]').forEach((n) => { n.textContent = String(v).padStart(3, '0'); });
    });

    const ctx = gsap.context(() => {
      pre.ready.then(() => {
        if (dead) return;
        ctx.add(() => {
          const finish = () => { pre.release(); setGone(true); };
          if (pre.skip || pre.reduced) {
            // deep link o reduced-motion: nessun movimento, solo una dissolvenza breve
            pre.reveal();
            gsap.to(el, { autoAlpha: 0, duration: pre.skip ? 0.2 : 0.4, ease: 'none', onComplete: finish });
            return;
          }
          const slabs = gsap.utils.toArray<HTMLElement>('.pre-slab', el);
          const layer = el.querySelector<HTMLElement>('.pre-layer')!;
          const vw = el.clientWidth;
          const H = el.clientHeight;
          el.classList.add('is-full');

          // la tavola si stampa su ciascun solaio: i sei pezzi viaggiano con le lastre
          const print = () => {
            slabs.forEach((slab, i) => {
              const sheet = layer.cloneNode(true) as HTMLElement;
              sheet.className = 'pre-sheet';
              sheet.style.setProperty('--pre', '1');
              sheet.style.width = `${vw}px`;
              sheet.style.height = `${H}px`;
              sheet.style.top = `${(-i * H) / 6}px`;
              slab.insertBefore(sheet, slab.firstChild);
            });
            layer.style.visibility = 'hidden';
            el.style.backgroundColor = 'transparent';
          };

          const tl = gsap.timeline({ onComplete: finish });
          const T0 = 0.34; // pausa sul «100» (la tavola è completa), poi solai
          tl.add(print, T0)
            // sfalsamento: le lastre si sbloccano a coppie, di pochi punti, in direzioni opposte
            .to(slabs, { x: (i) => (i % 2 ? 1 : -1) * vw * 0.022, duration: 0.24, ease: 'power2.out' }, T0 + 0.02)
            // scorrimento: alternate, a cascata dall'alto
            .to(slabs, { xPercent: (i) => (i % 2 ? 102 : -102), duration: 0.95, ease: 'power4.inOut', stagger: 0.065 }, T0 + 0.3)
            .add(() => pre.reveal(), T0 + 0.3 + 0.5);
        });
      });
    }, el);
    return () => { dead = true; off(); ctx.revert(); };
  }, []);

  if (gone) return null;
  return (
    <div ref={root} className="pre" data-preloader data-state="loading">
      <svg className="pre-defs" width="0" height="0" aria-hidden="true" focusable="false">
        <defs>
          <pattern id="pre-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="5" stroke="#1b1a18" strokeWidth="1" />
          </pattern>
        </defs>
      </svg>
      <div className="pre-slabs" aria-hidden="true">
        {LV.map((i) => (
          <div className="pre-slab" key={i} style={{ ['--i' as string]: i, ...win((5 - i) / 6, (6 - i) / 6) }}>
            <span className="pre-tag mono">Liv. {String(5 - i).padStart(2, '0')}</span>
            <i className="pre-track" />
            <i className="pre-fill" />
          </div>
        ))}
      </div>
      <div className="pre-layer" aria-hidden="true"><Sheet /></div>
      <span className="pre-sr" data-pre-status role="status" aria-live="polite">Caricamento di Caffen — The Architecture of Aroma</span>
    </div>
  );
}
