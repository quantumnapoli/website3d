'use client';
import { useEffect, useRef } from 'react';
import { enqueue } from './queue';
import { gsap, initMotion } from '@lab/kit/motion';
import { LINES, FAMILIES } from './data';

// Pianta "architettonica" delle linee reali: ogni famiglia è una sala, ogni linea un piedistallo.
const W = 1200;
const H = 800;
const ROOMS = [
  { f: 'grani', code: 'A', x: 0, y: 0, w: 640, h: 500, label: 'Sala A · Caffè in grani' },
  { f: 'macinato', code: 'B', x: 660, y: 0, w: 540, h: 400, label: 'Sala B · Caffè macinato' },
  { f: 'monodose', code: 'C', x: 660, y: 420, w: 540, h: 380, label: 'Sala C · Cialde e capsule' },
  { f: 'monorigine', code: 'D', x: 0, y: 520, w: 640, h: 280, label: 'Sala D · Monorigine' },
];
// posizione dei piedistalli in pianta (coordinate di progetto, non dati aziendali)
const SPOTS: Record<string, [number, number]> = {
  eic: [110, 130], golden: [290, 110], white: [470, 130], small: [560, 330],
  bluedek: [380, 330], vending: [200, 330], green: [90, 410], assia: [300, 440],
  oggi: [760, 110], eventi: [930, 110], dek: [1100, 150], lattina: [870, 300],
  cialde: [790, 560], capsule: [1040, 620],
  mono: [320, 680],
};
const ITEMS = LINES.filter((l) => SPOTS[l.id]);

export default function Pianta() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    initMotion();
    const el = root.current!;
    const stage = el.querySelector<HTMLElement>('.plan__stage')!;
    const plan = el.querySelector<HTMLElement>('.plan')!;
    const items = gsap.utils.toArray<HTMLElement>('.pi', el);
    const legend = gsap.utils.toArray<HTMLElement>('.plan__legend li', el);
    const state = { t: 0, lift: 0, pan: 0, draw: 0 };

    const render = () => {
      const sw = stage.clientWidth, sh = stage.clientHeight;
      const mobile = sw < 760;
      const th = (state.t * Math.PI) / 4;
      const s = 1 - 0.42 * state.t;
      const cos = Math.cos(th), sin = Math.sin(th);
      const proj = (x: number, y: number): [number, number] => {
        const dx = x - W / 2, dy = y - H / 2;
        return [dx * cos - dy * sin, (dx * sin + dy * cos) * s];
      };
      // inquadratura: su desktop tutta la pianta, su mobile la camera scorre dalla sala A alle sale B/C
      const fit = mobile ? Math.min(sw / 640, sh / 600) : Math.min(sw / 1500, sh / 980);
      const k = fit * (1 + state.pan * (mobile ? 0.15 : 0.12));
      const fx = mobile ? 300 + (930 - 300) * state.pan : 600;
      const fy = mobile ? 260 + (430 - 260) * state.pan : 400;
      const [px, py] = proj(fx, fy);
      const panX = -px * k * (mobile ? state.t : 1);
      const panY = -py * k * (mobile ? state.t : 1) + (mobile ? 0 : sh * 0.04);
      plan.style.transform = `translate(${panX.toFixed(1)}px, ${panY.toFixed(1)}px) scale(${k}) scaleY(${s}) rotate(${th}rad)`;
      plan.style.setProperty('--draw', state.draw.toFixed(3));
      let nearest = 0, best = Infinity;
      items.forEach((it, i) => {
        const [x, y] = SPOTS[ITEMS[i].id];
        const [rx, ry] = proj(x, y);
        const depth = 1.08; // livello più vicino alla camera: parallax
        const lift = state.lift * (70 + (i % 3) * 18) * k;
        const X = panX * depth + rx * k;
        const Y = panY * depth + ry * k - lift;
        it.style.transform = `translate(${X.toFixed(1)}px, ${Y.toFixed(1)}px)`;
        it.style.setProperty('--lift', `${lift.toFixed(1)}px`);
        it.style.setProperty('--k', (k * (mobile ? 1.25 : 0.86)).toFixed(3));
        it.style.zIndex = String(2 + Math.round(ry + 1000));
        it.style.opacity = String(Math.min(1, state.lift * 1.6));
        it.style.visibility = state.lift > 0.02 ? 'visible' : 'hidden';
        const d = Math.abs(X) + Math.abs(Y) * 0.6;
        if (d < best) { best = d; nearest = i; }
      });
      const fam = ITEMS[nearest]?.family;
      legend.forEach((l) => l.classList.toggle('is-on', state.lift > 0.5 && l.dataset.f === fam));
    };

    let ctx: gsap.Context | null = null;
    const cancel = enqueue(() => { ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          onUpdate: render,
          scrollTrigger: {
            trigger: el.querySelector('.plan__pin'), start: 'top top', end: () => `+=${window.innerHeight * 2.6}`,
            pin: true, scrub: 0.35, invalidateOnRefresh: true,
          },
        });
        tl.to(state, { draw: 1, duration: 0.25 })
          .to(state, { t: 1, duration: 0.3 }, 0.22)
          .to(state, { lift: 1, duration: 0.25 }, 0.36)
          .to(state, { pan: 1, duration: 0.42 }, 0.56)
          .fromTo('.plan__note', { opacity: 0 }, { opacity: 1, duration: 0.08 }, 0.5)
          .fromTo('.plan__cta', { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.1 }, 0.86);
        render();
      });
      mm.add('(prefers-reduced-motion: reduce)', () => {
        Object.assign(state, { t: 1, lift: 1, pan: 0.3, draw: 1 });
        render();
      });
    }, el); });
    const ro = new ResizeObserver(render);
    ro.observe(stage);
    return () => { ro.disconnect(); (cancel(), ctx?.revert()); };
  }, []);

  return (
    <section id="pianta" ref={root} className="pianta" data-section aria-labelledby="pianta-h">
      <div className="plan__pin">
        <div className="plan__side">
          <header className="shead">
            <span className="shead__n" aria-hidden="true">04</span>
            <p className="shead__k mono">Collezione · assonometria esplosa</p>
          </header>
          <h2 id="pianta-h" className="h2 h2--s">Pianta delle linee</h2>
          <p className="small">
            Quattro sale, quindici linee realmente in catalogo. La pianta si solleva in assonometria e ogni confezione ufficiale sale
            sul suo piedistallo.
          </p>
          <ul className="plan__legend">
            {FAMILIES.map((f, i) => (
              <li key={f.id} data-f={f.id}>
                <span className="mono">{String.fromCharCode(65 + i)}</span> {f.label}
                <em className="mono">{LINES.filter((l) => l.family === f.id).length.toString().padStart(2, '0')}</em>
              </li>
            ))}
          </ul>
          <a className="plan__cta btn btn--solid" href="#catalogo">Apri il catalogo ↓</a>
        </div>

        <div className="plan__stage" aria-hidden="true">
          <div className="plan" style={{ width: W, height: H, marginLeft: -W / 2, marginTop: -H / 2 }}>
            <span className="plan__floor" />
            {ROOMS.map((r) => (
              <span key={r.code} className="room" style={{ left: r.x, top: r.y, width: r.w, height: r.h }}>
                <span className="room__label mono">{r.label}</span>
                <span className="room__dim room__dim--w mono">{(r.w / 100).toFixed(2).replace('.', ',')}</span>
                <span className="room__dim room__dim--h mono">{(r.h / 100).toFixed(2).replace('.', ',')}</span>
              </span>
            ))}
            {ITEMS.map((l) => (
              <span key={l.id} className="plinth" style={{ left: SPOTS[l.id][0] - 34, top: SPOTS[l.id][1] - 34 }}>
                <span className="mono">{l.code}</span>
              </span>
            ))}
            <span className="plan__north mono">N ↑</span>
          </div>
          {ITEMS.map((l) => (
            <span key={l.id} className="pi">
              <span className="pi__leader" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={l.img} alt="" width={l.w} height={l.h} loading="lazy" decoding="async" />
              <span className="pi__cap mono">{l.code} · {l.name}</span>
            </span>
          ))}
          <p className="plan__note mono">Packshot: foto ufficiali Caffen scontornate · piedistalli e pianta: elaborazione grafica</p>
        </div>
      </div>
    </section>
  );
}
