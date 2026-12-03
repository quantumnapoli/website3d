import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

// Effetti delle sezioni sotto l'esperienza 3D, presi dal catalogo docs/gsap e riscritti per il marchio.
// Tutti legati allo scroll (quindi funzionano con il dito) e fatti solo di transform e opacity.
// Vanno chiamati dentro un gsap.matchMedia: tween e ScrollTrigger si annullano da soli al revert;
// chi registra altro (ticker, observer, listener) restituisce la propria pulizia.

type Cleanup = () => void;

/**
 * 013 infinite_marquee + 024 opposing_marquee: due righe che scorrono sempre, in direzioni opposte.
 * Lo scroll le spinge (in giù accelerano, in su invertono) e le inclina in proporzione alla velocità.
 * L'esempio 013 ascolta la rotellina: qui si legge lo spostamento della pagina, che esiste anche al tocco.
 */
export function liveMarquee(rows: HTMLElement[]): Cleanup {
  const band = rows[0]?.parentElement;
  if (!band) return () => {};
  const state = rows.map((row, i) => ({
    row,
    /** larghezza di una ripetizione (le due frasi) */
    period: 1,
    pos: 0,
    dir: i % 2 ? 1 : -1,
    setX: gsap.quickSetter(row, 'x', 'px') as (v: number) => void,
    setSkew: gsap.quickSetter(row, 'skewX', 'deg') as (v: number) => void,
  }));
  const measure = () => {
    for (const s of state) {
      const k = s.row.children;
      s.period =
        k.length > 2 ? (k[2] as HTMLElement).offsetLeft - (k[0] as HTMLElement).offsetLeft : s.row.scrollWidth;
    }
  };
  measure();
  const ro = new ResizeObserver(measure);
  ro.observe(rows[0]);

  let visible = false;
  let lastY = window.scrollY;
  let lean = 0;
  // fuori schermo la fascia non consuma nulla
  const io = new IntersectionObserver(
    ([e]) => {
      visible = e.isIntersecting;
      lastY = window.scrollY;
    },
    { rootMargin: '15% 0px' },
  );
  io.observe(band);

  const tick = (_time: number, deltaMs: number) => {
    if (!visible) return;
    const dt = Math.min(deltaMs, 50);
    const y = window.scrollY;
    const dy = y - lastY;
    lastY = y;
    // inclinazione smorzata: segue la velocità di scroll e torna a zero da ferma
    const want = Math.max(-9, Math.min(9, (dy / dt) * 2.6));
    lean += (want - lean) * (1 - Math.exp(-dt / 140));
    for (const s of state) {
      s.pos += s.dir * ((dt * s.period) / 24000 + dy * 0.85);
      s.setX(gsap.utils.wrap(-s.period, 0, s.pos));
      s.setSkew(-lean * s.dir);
    }
  };
  gsap.ticker.add(tick);

  return () => {
    gsap.ticker.remove(tick);
    ro.disconnect();
    io.disconnect();
    gsap.set(rows, { clearProps: 'transform' });
  };
}

/**
 * 018 stacked_cards_parallax (solo schermi stretti): le quattro schede della gamma si impilano come un mazzo.
 * L'aggancio è CSS (position: sticky, quindi lo fa il compositor e non trema sotto il dito); GSAP aggiunge
 * la scheda coperta che arretra e si scurisce, e l'ingresso di ogni scheda:
 *  - la lattina entra da destra raddrizzandosi
 *  - 027 random_letter_drop: le lettere del nome cadono in ordine casuale
 * Le schede agganciate non possono fare da trigger (la loro posizione dipende dallo scroll): le soglie sono
 * posizioni di pagina calcolate dalle altezze.
 */
export function cardStack(deck: HTMLElement): Cleanup {
  const cards = Array.from(deck.querySelectorAll<HTMLElement>('.panel'));
  if (!cards.length) return () => {};

  // ogni scheda dichiara la propria altezza: quelle più alte dello schermo si agganciano dal fondo
  const size = () => cards.forEach((c) => c.style.setProperty('--h', `${c.offsetHeight}px`));
  size();
  const ro = new ResizeObserver(size);
  cards.forEach((c) => ro.observe(c));

  const header = () => (document.querySelector<HTMLElement>('.site-header__bar')?.offsetHeight ?? 68) - 2;
  /** posizione di pagina del bordo superiore della scheda `i`, come se nessuna fosse agganciata */
  const top = (i: number) => {
    let y = deck.getBoundingClientRect().top + window.scrollY + deck.clientTop;
    for (let k = 0; k < i; k++) y += cards[k].offsetHeight;
    return y;
  };
  /** scroll a cui la scheda `i` si aggancia */
  const stuckAt = (i: number) => top(i) - Math.min(header(), window.innerHeight - cards[i].offsetHeight);

  cards.forEach((card, i) => {
    const shot = card.querySelector('.panel__shot');
    const letters = card.querySelectorAll('.panel__name [data-letter]');
    gsap
      .timeline({
        scrollTrigger: {
          start: () => top(i) - window.innerHeight * 0.96,
          end: () => top(i) - window.innerHeight * 0.4,
          scrub: 0.6,
        },
      })
      .fromTo(shot, { xPercent: 42, rotation: 18 }, { xPercent: 0, rotation: 0, duration: 1, ease: 'power2.out' }, 0)
      .fromTo(
        letters,
        { yPercent: -108 },
        { yPercent: 0, duration: 0.6, ease: 'power1.inOut', stagger: { each: 0.1, from: 'random' } },
        0.15,
      );

    if (i === cards.length - 1) return;
    // la scheda successiva le sale sopra: questa arretra e si scurisce
    gsap
      .timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          start: () => top(i + 1) - window.innerHeight,
          end: () => top(i + 1) - header(),
          scrub: true,
        },
      })
      .to(card, { scale: 0.92, transformOrigin: '50% 0%' }, 0)
      .to(card.querySelector('.panel__veil'), { opacity: 0.34 }, 0);
  });

  // tastiera: il fuoco su un pulsante di una scheda coperta la riporta in vista
  const onFocus = (e: FocusEvent) => {
    const el = e.target as HTMLElement;
    if (!el.matches?.(':focus-visible')) return;
    const i = cards.findIndex((c) => c.contains(el));
    if (i < 0) return;
    const y = window.scrollY;
    const max = stuckAt(i);
    const inCard = el.getBoundingClientRect().bottom - cards[i].getBoundingClientRect().top;
    const min = Math.min(top(i) + inCard - window.innerHeight + 16, max);
    if (y > max) window.scrollTo(0, max);
    else if (y < min) window.scrollTo(0, min);
  };
  deck.addEventListener('focusin', onFocus);

  return () => {
    ro.disconnect();
    deck.removeEventListener('focusin', onFocus);
    cards.forEach((c) => c.style.removeProperty('--h'));
  };
}

/** I numeri della storia contano fino al proprio valore quando entrano in vista. */
export function counters(els: HTMLElement[]) {
  els.forEach((el) => {
    const to = Number(el.dataset.count);
    const pad = Number(el.dataset.pad ?? 0);
    const o = { v: Number(el.dataset.from ?? 0) };
    const write = () => {
      el.textContent = String(Math.round(o.v)).padStart(pad, '0');
    };
    write();
    gsap.to(o, {
      v: to,
      duration: 1.6,
      ease: 'power3.out',
      onUpdate: write,
      scrollTrigger: { trigger: el, start: 'top 90%', once: true },
    });
  });
}

/**
 * Processo: ogni passo si allaga del colore di una delle quattro birre mentre lo si attraversa
 * (bordo inclinato, come il taglio dell'esperienza), e il suo nome si compone con
 * 046 letter_shuffle_reveal: le lettere salgono in ordine mescolato. L'esempio 046 blocca la sezione;
 * qui la pagina continua a scorrere e ogni passo parte quando entra.
 */
export function steps(els: HTMLElement[]) {
  els.forEach((step) => {
    const flood = step.querySelector('.step__flood');
    gsap.set(flood, { visibility: 'visible' });
    gsap.fromTo(
      flood,
      { xPercent: -102, skewX: -12 },
      {
        xPercent: 0,
        skewX: -12,
        ease: 'none',
        scrollTrigger: { trigger: step, start: 'top 84%', end: 'top 46%', scrub: 0.5 },
      },
    );
    gsap.from(gsap.utils.shuffle(Array.from(step.querySelectorAll('[data-letter]'))), {
      yPercent: 110,
      duration: 0.8,
      ease: 'power4.inOut',
      stagger: 0.06,
      scrollTrigger: { trigger: step, start: 'top 84%', toggleActions: 'play none none reverse' },
    });
  });
}

/** Cuciture: il bordo superiore di una sezione entra inclinato e si raddrizza mentre sale. */
export function seams(els: HTMLElement[]) {
  els.forEach((el) => {
    gsap.set(el, { visibility: 'visible' });
    gsap.fromTo(
      el,
      { scaleY: 1 },
      {
        scaleY: 0,
        ease: 'none',
        scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'top 28%', scrub: true },
      },
    );
  });
}

/** Ricalcola le soglie quando i font hanno finito di caricarsi (le altezze dipendono dal testo). */
export function refreshOnFonts(): Cleanup {
  let alive = true;
  document.fonts?.ready.then(() => {
    if (alive) ScrollTrigger.refresh();
  });
  return () => {
    alive = false;
  };
}
