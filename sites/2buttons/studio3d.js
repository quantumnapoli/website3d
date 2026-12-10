// Two Buttons — "Vivi il nostro studio in 3D": il loft, prima del Portfolio, presentato come il progetto più
// importante (richiesta del committente, 10 dicembre 2026: "il primo sito deve essere il nostro loft. Come se fosse
// proprio il progetto del secolo: non è un portfolio. Prima del portfolio ci deve essere 'Vivi il nostro studio in 3D'").
// Il loft è il sito sites/2buttons-loft, pubblicato su https://2buttons-loft.netlify.app.
// Scena pinnata in scrub, due fermate:
//  1. il titolo grande e, sotto, il loft come un plastico inclinato in prospettiva (segue appena il puntatore);
//  2. il plastico si raddrizza e si apre a tutto schermo, il titolo sale e se ne va; si accendono le aree del loft
//     (le stesse del sito del loft) e il pulsante "Entra nel loft".
// Movimento ridotto: blocco fermo con titolo, immagine e pulsante.
export function setupStudio({ gsap, ScrollTrigger, snapAdd, absTop, isMobile, reducedMotion }) {
  const lo = document.querySelector('.lo');
  if (!lo) return;
  const stage = lo.querySelector('.lo__stage');
  const card = lo.querySelector('.lo__card');
  const img = lo.querySelector('.lo__frame');
  const title = lo.querySelector('.lo__t');
  const pins = [...lo.querySelectorAll('.lo__pin')];
  const foot = lo.querySelectorAll('.lo__sub, .lo__go');
  // il titolo in parole (per l'uscita parola per parola)
  if (title && !title.dataset.split) {
    title.dataset.split = '1';
    const words = title.textContent.trim().split(/\s+/);
    title.textContent = '';
    words.forEach((w, i) => {
      const o = document.createElement('span'); o.className = 'low';
      const n = document.createElement('span'); n.className = 'lowi'; n.textContent = w;
      o.appendChild(n); title.appendChild(o);
      if (i < words.length - 1) title.appendChild(document.createTextNode(' '));
    });
  }
  if (reducedMotion) { lo.classList.add('is-static'); return; }
  lo.classList.add('is-pinned');
  const tw = [...lo.querySelectorAll('.lowi')];
  ScrollTrigger.create({ trigger: lo, start: 'top top', end: 'bottom bottom', pin: stage, pinSpacing: false });
  // ingresso: le parole del titolo salgono, il plastico arriva dal basso ruotando
  gsap.fromTo(tw, { yPercent: 115, rotationX: -70, autoAlpha: 0 }, { yPercent: 0, rotationX: 0, autoAlpha: 1, duration: 1.1, ease: 'expo.out', stagger: 0.06,
    scrollTrigger: { trigger: lo, start: 'top 70%', toggleActions: 'play none none reverse' } });
  gsap.fromTo(card, { '--rx': '62deg', '--y': '40vh', autoAlpha: 0 }, { '--rx': '38deg', '--y': '0vh', autoAlpha: 1, duration: 1.4, ease: 'expo.out',
    scrollTrigger: { trigger: lo, start: 'top 60%', toggleActions: 'play none none reverse' } });
  gsap.set(pins, { autoAlpha: 0, scale: 0.4 });
  gsap.set(foot, { autoAlpha: 0, y: 30 });
  // scrub: il plastico si raddrizza e diventa lo schermo; il titolo esce; si accendono le aree
  const tl = gsap.timeline({ scrollTrigger: { trigger: lo, start: 'top top', end: 'bottom bottom', scrub: 0.8 } });
  tl.to(tw, { yPercent: -120, autoAlpha: 0, ease: 'power2.in', duration: 0.35, stagger: 0.03 }, 0.05)
    .to(lo.querySelector('.lo__eye'), { autoAlpha: 0, duration: 0.2 }, 0.05)
    .to(card, { '--rx': '0deg', '--s': 1, '--r': '0px', '--y': '0vh', ease: 'power2.inOut', duration: 0.8 }, 0.1)
    .fromTo(img, { scale: 1.02 }, { scale: 1.12, ease: 'none', duration: 1.2 }, 0)
    .to(lo.querySelector('.lo__shade'), { autoAlpha: 1, duration: 0.3 }, 0.6)
    .to(pins, { autoAlpha: 1, scale: 1, ease: 'back.out(2.2)', duration: 0.25, stagger: 0.04 }, 0.75)
    .to(foot, { autoAlpha: 1, y: 0, ease: 'power3.out', duration: 0.3, stagger: 0.06 }, 0.85)
    .to({}, { duration: 0.15 }, 1.15);
  // due fermate: il titolo col plastico, poi il loft aperto
  snapAdd(() => { const t = absTop(lo), h = lo.offsetHeight - window.innerHeight; return [t, t + h]; });
  // il plastico segue appena il puntatore (solo mouse)
  if (!isMobile && window.matchMedia('(pointer: fine)').matches) {
    const qx = gsap.quickTo(card, '--ty', { duration: 0.8, ease: 'power3.out' });
    const qz = gsap.quickTo(card, '--tz', { duration: 0.8, ease: 'power3.out' });
    stage.addEventListener('pointermove', (e) => {
      const r = stage.getBoundingClientRect();
      qx(((e.clientX - r.left) / r.width - 0.5) * 8);
      qz(((e.clientY - r.top) / r.height - 0.5) * -4);
    });
    stage.addEventListener('pointerleave', () => { qx(0); qz(0); });
  }
}
