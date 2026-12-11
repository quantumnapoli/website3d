// 10. CHIUSURA — il footer che si scopre sotto la sezione Contatti (162 riscritto come "parallax reveal").
// Il footer è già lì, sotto: i Contatti hanno gli angoli inferiori arrotondati e scorrono via come una carta che si
// alza, mentre il contenuto del footer resta fermo rispetto al fondo dello schermo (traslazione scrub uguale e
// contraria allo scroll). Niente pin e niente scroll in più: su telefono il footer è alto quanto il suo contenuto.
// Il wordmark riempie la larghezza e si compone lettera per lettera mentre si scopre; al passaggio ogni lettera gira
// nella sua versione in corsivo (148), su touch l'onda parte da sola quando il wordmark è composto e a ogni tocco.
import { flipLetters, isMobile } from './util.js';

export function init(ctx) {
  const piede = document.querySelector('#chiusura');
  if (!piede) return null;
  const { gsap, ScrollTrigger, reducedMotion, BRAND } = ctx;
  const inner = piede.querySelector('.chiusura__inner');
  const word = piede.querySelector('.chiusura__wordmark');
  const ombra = document.createElement('div');
  ombra.className = 'chiusura__ombra';
  ombra.setAttribute('aria-hidden', 'true');
  piede.prepend(ombra);

  // link con lettere che girano (148)
  piede.querySelectorAll('.chiusura__nav a, .chiusura__su-testo').forEach(flipLetters);

  // wordmark: lettere con la copia in corsivo per il giro
  const parola = document.createElement('span');
  parola.className = 'chiusura__parola';
  const lettere = [...(BRAND || word.textContent.trim())].map((ch, i) => {
    const l = document.createElement('span');
    l.className = 'chiusura__l';
    l.style.setProperty('--i', i);
    const g = document.createElement('span');
    g.className = 'chiusura__g';
    g.dataset.l = ch;
    g.textContent = ch;
    l.appendChild(g);
    parola.appendChild(l);
    return l;
  });
  word.textContent = '';
  word.appendChild(parola);

  // dimensione calcolata perché il wordmark occupi esattamente la larghezza disponibile
  function adatta() {
    word.style.fontSize = '100px';
    const w = parola.getBoundingClientRect().width;
    const cs = getComputedStyle(inner);
    const spazio = inner.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    if (w > 0) word.style.fontSize = `${Math.floor((100 * spazio / w) * 0.995 * 100) / 100}px`;
  }
  adatta();
  if (document.fonts) {
    // il font del wordmark può arrivare dopo: si ricalcola quando è davvero caricato
    const rifai = () => { adatta(); ScrollTrigger.refresh(); };
    document.fonts.load('800 100px "Bricolage Grotesque"', 'Volume').then(rifai, () => {});
    document.fonts.ready.then(rifai);
    document.fonts.addEventListener('loadingdone', adatta);
  }
  ScrollTrigger.addEventListener('refreshInit', adatta);

  // "Torna su": la freccia sale al passaggio; magnetico col mouse
  const su = piede.querySelector('.chiusura__su');
  if (su && !isMobile && matchMedia('(pointer: fine)').matches && !reducedMotion) {
    const xTo = gsap.quickTo(su, 'x', { duration: 0.6, ease: 'power3' });
    const yTo = gsap.quickTo(su, 'y', { duration: 0.6, ease: 'power3' });
    su.addEventListener('pointermove', (e) => {
      const r = su.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2 - gsap.getProperty(su, 'x'))) * 0.25);
      yTo((e.clientY - (r.top + r.height / 2 - gsap.getProperty(su, 'y'))) * 0.25);
    });
    su.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  }

  // onda di lettere (variante touch e saluto quando il wordmark è composto)
  const onda = () => {
    if (reducedMotion) return;
    word.classList.remove('is-onda');
    void word.offsetWidth;
    word.classList.add('is-onda');
    clearTimeout(onda.t);
    onda.t = setTimeout(() => word.classList.remove('is-onda'), 1400);
  };
  word.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') onda(); });

  if (reducedMotion) return null;

  // apertura: il contenuto resta fermo sul fondo dello schermo mentre i Contatti si alzano
  const corsa = () => {
    const H = piede.offsetHeight, V = innerHeight;
    return H <= V * 0.96 ? H : H * 0.35; // se il footer è più alto dello schermo basta una parallasse leggera
  };
  gsap.fromTo(inner, { y: () => -corsa() }, {
    y: 0, ease: 'none',
    scrollTrigger: { trigger: piede, start: 'top bottom', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true },
  });
  gsap.fromTo(ombra, { opacity: 1 }, {
    opacity: 0, ease: 'none',
    scrollTrigger: { trigger: piede, start: 'top bottom', end: 'bottom bottom', scrub: true },
  });

  // il wordmark si compone lettera per lettera mentre si scopre (è la prima cosa che appare, in basso)
  const righe = piede.querySelectorAll('.chiusura__col, .chiusura__piede p');
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: piede, start: 'top bottom', end: 'bottom bottom', scrub: 0.6,
      onUpdate: (self) => { if (self.progress > 0.985 && !tl.salutato) { tl.salutato = true; if (!matchMedia('(pointer: fine)').matches) onda(); } },
    },
  });
  // le lettere partono quando il riquadro del wordmark è quasi tutto scoperto, le righe in alto per ultime
  tl.fromTo(lettere, { yPercent: 108, rotate: 9 }, { yPercent: 0, rotate: 0, ease: 'power3.out', stagger: 0.06, duration: 0.42 }, 0.18)
    .fromTo(righe, { opacity: 0, y: 30 }, { opacity: 1, y: 0, ease: 'power2.out', stagger: 0.04, duration: 0.3 }, 0.55)
    .set({}, {}, 1);
  return null;
}
