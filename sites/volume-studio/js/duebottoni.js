// 9-10. IL VALORE e BRAND E AGENZIE (brief 2Buttons 06 e 07).
// Il valore: il percorso Attract → Engage → Remember → Act si disegna con lo scroll e accende una tappa alla volta.
// Brand e agenzie: due pulsanti 3D che entrano da lati opposti, si inclinano verso il puntatore e si "premono" al clic.
export function init(ctx) {
  const { gsap, ScrollTrigger, reducedMotion, isMobile } = ctx;
  const valore = document.querySelector('.valore');
  const collab = document.querySelector('.collaborazioni');
  if (!valore || !collab) return null;

  const tappe = [...valore.querySelectorAll('.tappa')];
  const lista = valore.querySelector('.valore__tappe');
  if (reducedMotion) { tappe.forEach((t) => t.classList.add('is-on')); return null; }

  // titoli e testi: salgono da una maschera
  [valore, collab].forEach((sec) => {
    gsap.from(sec.querySelectorAll('.eyebrow, h2, .valore__intro'), {
      yPercent: 40, autoAlpha: 0, duration: 1.1, ease: 'expo.out', stagger: 0.08,
      scrollTrigger: { trigger: sec, start: 'top 72%', toggleActions: 'play none none reverse' },
    });
  });

  // percorso: la linea si disegna e le tappe si accendono in sequenza
  ScrollTrigger.create({
    trigger: lista, start: 'top 80%', end: 'bottom 45%', scrub: true,
    onUpdate: (s) => {
      lista.style.setProperty('--p', s.progress.toFixed(4));
      tappe.forEach((t, i) => t.classList.toggle('is-on', s.progress >= (isMobile ? i / 4 : i / 3.2) + 0.02));
    },
  });
  tappe.forEach((t, i) => {
    gsap.from(t.querySelectorAll('.tappa__t, p'), {
      y: 30, autoAlpha: 0, duration: 0.9, ease: 'power3.out', stagger: 0.06, delay: isMobile ? 0 : i * 0.08,
      scrollTrigger: { trigger: isMobile ? t : lista, start: 'top 82%', toggleActions: 'play none none reverse' },
    });
  });
  gsap.from(valore.querySelectorAll('.valore__azioni, .valore__promessa'), {
    y: 30, autoAlpha: 0, duration: 1, ease: 'power3.out', stagger: 0.1,
    scrollTrigger: { trigger: valore.querySelector('.valore__azioni'), start: 'top 85%', toggleActions: 'play none none reverse' },
  });

  // le due porte entrano da lati opposti, ruotando come due tasti che si girano verso di te
  const porte = [...collab.querySelectorAll('.porta')];
  porte.forEach((p, i) => {
    gsap.from(p, {
      xPercent: i ? 18 : -18, rotationY: i ? -24 : 24, autoAlpha: 0, duration: 1.3, ease: 'expo.out',
      scrollTrigger: { trigger: collab.querySelector('.collaborazioni__porte'), start: 'top 80%', toggleActions: 'play none none reverse' },
    });
    gsap.from(p.querySelector('.porta__tasto'), {
      scale: 0, rotation: i ? 90 : -90, duration: 1, ease: 'back.out(1.8)', delay: 0.35,
      scrollTrigger: { trigger: collab.querySelector('.collaborazioni__porte'), start: 'top 80%', toggleActions: 'play none none reverse' },
    });
    // inclinazione verso il puntatore + luce che lo segue
    if (!isMobile && matchMedia('(pointer: fine)').matches) {
      const rx = gsap.quickTo(p, 'rotationX', { duration: 0.6, ease: 'power3' });
      const ry = gsap.quickTo(p, 'rotationY', { duration: 0.6, ease: 'power3' });
      p.addEventListener('pointermove', (e) => {
        const r = p.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        ry((x - 0.5) * 10); rx(-(y - 0.5) * 8);
        p.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
        p.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      });
      p.addEventListener('pointerleave', () => { rx(0); ry(0); });
    }
    // al clic il tasto si preme prima di portare ai contatti
    p.addEventListener('click', () => { p.classList.add('is-premuto'); setTimeout(() => p.classList.remove('is-premuto'), 380); });
  });
  return null;
}
