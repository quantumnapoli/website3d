// Aestetica — loading d'ingresso.
// 1. "Beauty", "Wellness", "Exhibition" entrano lettera per lettera dal fuori fuoco, mentre una linea di luce si riempie
//    e il contatore arriva a 100 (aspetta anche il caricamento vero della pagina);
// 2. una linea verticale taglia lo schermo e le due metà si aprono sul sito: l'ultima parola si spacca in due;
// 3. il logo esce solo dopo, nell'hero (il viola si chiude attorno alle lettere).
// Le due metà mostrano lo stesso contenuto, ritagliato a sinistra e a destra. Solo transform, opacity e filter in ingresso. Con ?e=<slug> o prefers-reduced-motion il loading non c'è.
(() => {
  const html = document.documentElement;
  const ld = document.querySelector('.ld');
  const go = window.__aestGo || (() => {});
  const done = () => { if (ld) ld.remove(); html.classList.remove('is-loading'); go(); };
  if (!ld || !html.classList.contains('is-loading') || !window.gsap) { done(); return; }
  const { gsap } = window;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);

  // tre parole del nome ufficiale ("Beauty & Wellness Exhibition") entrano una dopo l'altra mentre
  // una linea di luce si riempie col caricamento; il logo NON compare qui: esce dopo, nell'hero.
  const WORDS = ['Beauty', 'Wellness', 'Exhibition'];
  const wordsHTML = `<div class="ld__words">${WORDS.map((w) => `<b class="ld__w">${[...w].map((c) => `<span>${c}</span>`).join('')}</b>`).join('')}</div>
    <span class="ld__line"><i></i></span>`;
  const halves = [...ld.querySelectorAll('.ld__half')];
  halves.forEach((h) => {
    h.innerHTML = `<span class="ld__glow ld__glow--a"></span><span class="ld__glow ld__glow--b"></span><span class="ld__glow ld__glow--c"></span>
      <div class="ld__stage">${wordsHTML}</div>`;
  });
  const glows = halves.map((h) => [...h.querySelectorAll('.ld__glow')]);
  const stages = halves.map((h) => h.querySelector('.ld__stage'));
  const wordsAB = WORDS.map((_, i) => halves.map((h) => h.querySelectorAll('.ld__w')[i]));
  const fills = halves.map((h) => h.querySelector('.ld__line i'));
  const countEl = ld.querySelector('.ld__count span');
  const seam = ld.querySelector('.ld__seam');

  const loaded = new Promise((res) => {
    const t = setTimeout(res, 6000);   // non si resta mai bloccati sul loading
    const ok = () => { clearTimeout(t); res(); };
    if (document.readyState === 'complete') ok(); else addEventListener('load', ok, { once: true });
  });
  const fonts = document.fonts ? document.fonts.ready.catch(() => {}) : Promise.resolve();

  const cnt = { v: 0 };
  const show = () => { countEl.textContent = String(Math.round(cnt.v)).padStart(2, '0'); };
  const D = 2.7;
  const form = gsap.timeline();
  form.from(glows.flat(), { scale: 0.3, opacity: 0, duration: 2.2, ease: 'expo.out', stagger: 0.08 }, 0)
    .from(ld.querySelector('.ld__count'), { opacity: 0, y: 14, duration: 0.6, ease: 'power3.out' }, 0.1)
    .to(cnt, { v: 100, duration: D, ease: 'power2.inOut', onUpdate: show }, 0)
    .fromTo(fills, { scaleX: 0 }, { scaleX: 1, duration: D, ease: 'power2.inOut' }, 0)
    .fromTo(stages, { scale: 0.94 }, { scale: 1, duration: D + 0.3, ease: 'power1.out' }, 0);
  wordsAB.forEach((pair, i) => {
    const at = 0.1 + i * 0.85;
    const chars = pair.flatMap((w) => [...w.children]);
    // stessa animazione nelle due metà: la parola resta identica ai due lati del taglio
    const n = pair[0].children.length;
    form.set(pair, { opacity: 1 }, at)
      .fromTo(chars, { yPercent: 80, opacity: 0, filter: 'blur(12px)' },
        { yPercent: 0, opacity: 1, filter: 'blur(0px)', duration: 0.6, ease: 'power3.out', stagger: (k) => (k % n) * 0.035 }, at);
    if (i < WORDS.length - 1) form.to(chars, { yPercent: -70, opacity: 0, filter: 'blur(10px)', duration: 0.32, ease: 'power2.in', stagger: (k) => (k % n) * 0.015 }, at + 0.62);
  });

  const formed = new Promise((res) => form.eventCallback('onComplete', res));
  Promise.all([formed, loaded, fonts]).then(() => {
    const open = gsap.timeline({ onComplete: done });
    open.to(ld.querySelector('.ld__count'), { opacity: 0, y: -12, duration: 0.4, ease: 'power2.in' }, 0)
      .fromTo(seam, { scaleY: 0, opacity: 1 }, { scaleY: 1, duration: 0.55, ease: 'expo.inOut' }, 0.05)
      .add(() => go(), 0.55)   // l'hero entra mentre le metà si aprono: lì si forma il logo
      .to(halves[0], { x: () => -innerWidth * 0.56, duration: 1.4, ease: 'expo.inOut' }, 0.5)
      .to(halves[1], { x: () => innerWidth * 0.56, duration: 1.4, ease: 'expo.inOut' }, 0.5)
      .to(stages[0], { x: -60, rotation: -4, duration: 1.4, ease: 'expo.inOut' }, 0.5)
      .to(stages[1], { x: 60, rotation: 4, duration: 1.4, ease: 'expo.inOut' }, 0.5)
      .to(seam, { scaleX: 60, opacity: 0, duration: 0.8, ease: 'power3.out' }, 0.6);
  });
})();
