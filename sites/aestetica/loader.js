// Aestetica — loading d'ingresso.
// 1. il logo ufficiale si forma: è tagliato in strisce verticali che arrivano da direzioni diverse e si incastrano;
// 2. un riflesso attraversa il logo mentre il contatore arriva a 100 (aspetta anche il caricamento vero della pagina);
// 3. una linea di luce taglia lo schermo e le due metà si aprono sul sito.
// Le due metà mostrano lo stesso contenuto, ritagliato a sinistra e a destra: quando si separano, il logo si spacca in due.
// Solo transform, opacity e una variabile CSS per il riflesso. Con ?e=<slug> o prefers-reduced-motion il loading non c'è.
(() => {
  const html = document.documentElement;
  const ld = document.querySelector('.ld');
  const go = window.__aestGo || (() => {});
  const done = () => { if (ld) ld.remove(); html.classList.remove('is-loading'); go(); };
  if (!ld || !html.classList.contains('is-loading') || !window.gsap) { done(); return; }
  const { gsap } = window;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);

  const small = innerWidth <= 760;
  const N = small ? 14 : 26;                      // strisce del logo
  const W = Math.min(820, innerWidth * (small ? 0.86 : 0.7));
  const H = (W * 412) / 1400;                     // proporzioni del logo ufficiale
  ld.style.setProperty('--lw', `${W}px`);
  ld.style.setProperty('--lh', `${H}px`);
  const sw = W / N;
  const strips = (k) => Array.from({ length: N }, (_, i) =>
    `<i class="ld__strip" style="left:${(i * sw).toFixed(2)}px;width:${(sw + 1).toFixed(2)}px;--o:${(-i * sw).toFixed(2)}px"></i>`).join('');
  const halves = [...ld.querySelectorAll('.ld__half')];
  halves.forEach((h, k) => {
    h.innerHTML = `<span class="ld__glow ld__glow--a"></span><span class="ld__glow ld__glow--b"></span><span class="ld__glow ld__glow--c"></span>
      <div class="ld__stage">${strips(k)}</div>`;
  });
  const stA = [...halves[0].querySelectorAll('.ld__strip')], stB = [...halves[1].querySelectorAll('.ld__strip')];
  const glows = halves.map((h) => [...h.querySelectorAll('.ld__glow')]);
  const stages = halves.map((h) => h.querySelector('.ld__stage'));
  const countEl = ld.querySelector('.ld__count span');
  const seam = ld.querySelector('.ld__seam');
  const vh = innerHeight / 100;

  // stessi valori casuali per le due metà, così il logo resta identico ai due lati del taglio
  const R = stA.map((_, i) => ({
    y: (i % 2 ? -1 : 1) * gsap.utils.random(40, 85) * vh,
    x: gsap.utils.random(-30, 30),
    r: gsap.utils.random(-40, 40),
    s: gsap.utils.random(0.15, 1.9),
  }));

  const loaded = new Promise((res) => {
    const t = setTimeout(res, 6000);   // non si resta mai bloccati sul loading
    const ok = () => { clearTimeout(t); res(); };
    if (document.readyState === 'complete') ok(); else addEventListener('load', ok, { once: true });
  });
  const fonts = document.fonts ? document.fonts.ready.catch(() => {}) : Promise.resolve();

  const cnt = { v: 0 };
  const show = () => { countEl.textContent = String(Math.round(cnt.v)).padStart(2, '0'); };
  const form = gsap.timeline();
  form.from(glows.flat(), { scale: 0.3, opacity: 0, duration: 2.2, ease: 'expo.out', stagger: 0.08 }, 0)
    .from(ld.querySelector('.ld__count'), { opacity: 0, y: 14, duration: 0.6, ease: 'power3.out' }, 0.1)
    .to(cnt, { v: 100, duration: 2.5, ease: 'power2.inOut', onUpdate: show }, 0);
  stA.forEach((_, i) => {
    const c = Math.abs(i - (N - 1) / 2) / N;     // dal centro verso i lati
    form.fromTo([stA[i], stB[i]],
      { x: R[i].x, y: R[i].y, rotation: R[i].r, scaleY: R[i].s, opacity: 0 },
      { x: 0, y: 0, rotation: 0, scaleY: 1, opacity: 1, duration: 1.2, ease: 'expo.out' }, 0.1 + c * 0.7);
  });
  // il riflesso attraversa il logo appena formato
  form.fromTo(ld, { '--sh': '0px' }, { '--sh': `${-2 * W}px`, duration: 1.3, ease: 'power2.inOut' }, 1.1)
    .fromTo(stages, { scale: 0.96 }, { scale: 1, duration: 2, ease: 'power2.out' }, 0.3);

  const formed = new Promise((res) => form.eventCallback('onComplete', res));
  Promise.all([formed, loaded, fonts]).then(() => {
    const open = gsap.timeline({ onComplete: done });
    open.to(ld.querySelector('.ld__count'), { opacity: 0, y: -12, duration: 0.4, ease: 'power2.in' }, 0)
      .fromTo(seam, { scaleY: 0, opacity: 1 }, { scaleY: 1, duration: 0.55, ease: 'expo.inOut' }, 0.05)
      .add(() => go(), 0.55)   // l'hero entra mentre le metà si aprono
      .to(halves[0], { x: () => -innerWidth * 0.56, duration: 1.4, ease: 'expo.inOut' }, 0.5)
      .to(halves[1], { x: () => innerWidth * 0.56, duration: 1.4, ease: 'expo.inOut' }, 0.5)
      .to(stages[0], { x: -60, rotation: -4, duration: 1.4, ease: 'expo.inOut' }, 0.5)
      .to(stages[1], { x: 60, rotation: 4, duration: 1.4, ease: 'expo.inOut' }, 0.5)
      .to(seam, { scaleX: 60, opacity: 0, duration: 0.8, ease: 'power3.out' }, 0.6);
  });
})();
