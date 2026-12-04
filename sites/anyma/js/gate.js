// Ingresso: caricamento (logo che si riempie di luce, anello di LED che si accende) e pulsante Enter.
// Il clic su Enter è il gesto che i browser chiedono per l'audio: parte la colonna sonora con il suo colpo d'ingresso,
// poi il velo si apre sulla scena. Nei test automatici (navigator.webdriver) si entra da soli, senza suono.

const STATUS = [
  [0, 'Receiving the signal'],
  [0.3, 'Building the Sphere'],
  [0.55, 'Growing ÆDEN'],
  [0.8, 'Mapping the world tour'],
  [1, 'Ready'],
];
const TICKS = 120;

export function createGate({ score, gsap, reducedMotion }) {
  const el = document.querySelector('[data-gate]');
  const html = document.documentElement;
  let resolveEnter;
  const entered = new Promise((r) => { resolveEnter = r; });
  if (!el) { html.classList.add('is-entered'); resolveEnter(); return { entered, set() {}, ready() {} }; }

  html.classList.add('gate-on');
  el.classList.add('is-live');
  const fill = el.querySelector('[data-gate-fill]');
  const pctEl = el.querySelector('[data-gate-pct]');
  const statusEl = el.querySelector('[data-gate-status]');
  const enterBox = el.querySelector('[data-gate-enter]');
  const alt = el.querySelector('[data-gate-alt]');
  const meta = el.querySelector('.gate__meta');
  const ring = el.querySelector('[data-gate-ticks]');
  const H = parseFloat(fill.getAttribute('height'));
  const Y0 = parseFloat(fill.getAttribute('y'));

  // anello: 120 tacche, si accendono con l'avanzamento
  const NS = 'http://www.w3.org/2000/svg';
  const ticks = [];
  for (let i = 0; i < TICKS; i++) {
    const a = (i / TICKS) * Math.PI * 2 - Math.PI / 2;
    const long = i % 10 === 0;
    const r1 = long ? 86 : 89, r2 = 95;
    const l = document.createElementNS(NS, 'line');
    l.setAttribute('x1', (Math.cos(a) * r1).toFixed(2)); l.setAttribute('y1', (Math.sin(a) * r1).toFixed(2));
    l.setAttribute('x2', (Math.cos(a) * r2).toFixed(2)); l.setAttribute('y2', (Math.sin(a) * r2).toFixed(2));
    l.style.setProperty('--k', (i / TICKS).toFixed(3));
    ring.appendChild(l);
    ticks.push(l);
  }

  // l'avanzamento mostrato insegue quello reale, con una durata minima per dare respiro all'apertura
  const shown = { v: 0 };
  let target = 0.04, isReady = false, lit = 0, lastStatus = '';
  const t0 = performance.now();
  const MIN = reducedMotion ? 300 : 2200;
  const paint = () => {
    const elapsed = performance.now() - t0;
    const cap = isReady ? 1 : Math.min(0.97, elapsed / MIN + 0.05);
    const goal = Math.min(target, cap);
    shown.v += (goal - shown.v) * 0.08;
    if (isReady && elapsed > MIN && shown.v > 0.995) shown.v = 1;
    const v = shown.v;
    fill.setAttribute('y', (Y0 + H * (1 - v)).toFixed(1));
    fill.setAttribute('height', (H * v).toFixed(1));
    pctEl.textContent = String(Math.round(v * 100)).padStart(3, '0');
    const n = Math.round(v * TICKS);
    while (lit < n) ticks[lit++].classList.add('on');
    const st = STATUS.filter(([k]) => v >= k).pop()[1];
    if (st !== lastStatus) { lastStatus = st; statusEl.textContent = st; }
    if (v >= 1) { showEnter(); return; }
    requestAnimationFrame(paint);
  };
  requestAnimationFrame(paint);

  let shownEnter = false;
  function showEnter() {
    if (shownEnter) return;
    shownEnter = true;
    el.classList.add('is-loaded');
    if (navigator.webdriver) { go(false, true); return; }
    enterBox.hidden = false; alt.hidden = false;
    gsap.fromTo([enterBox, alt], { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: reducedMotion ? 0.01 : 0.9, delay: reducedMotion ? 0 : 0.25, ease: 'expo.out', stagger: 0.12 });
    gsap.to(meta, { autoAlpha: 0, duration: 0.4 });
    el.querySelector('[data-enter]').focus({ preventScroll: true });
  }

  let gone = false;
  // withSound: true (musica + effetti, o solo effetti se era la scelta salvata), 'fx' (solo effetti), false (silenzio)
  function go(withSound, instant = false) {
    if (gone) return;
    gone = true;
    if (score) {
      let saved = null;
      try { saved = localStorage.getItem('anyma-sound'); } catch (_) { /* niente */ }
      const m = withSound === 'fx' ? 'fx' : withSound ? (saved === 'fx' ? 'fx' : 'all') : 'off';
      score.setMode(m);
      try { localStorage.setItem('anyma-sound', m === 'all' ? 'on' : m); } catch (_) { /* niente */ }
      if (m !== 'off') { score.start(); score.sfx('enter'); }
    }
    const done = () => {
      html.classList.remove('gate-on');
      html.classList.add('is-entered');
      el.remove();
      resolveEnter();
    };
    if (instant || reducedMotion) { done(); return; }
    // salita di un secondo (allineata al colpo dell'effetto 'enter'), poi lampo e apertura
    const tl = gsap.timeline({ onComplete: done });
    tl.to(el.querySelector('.gate__ring'), { rotate: '+=200', scale: 1.08, duration: 1, ease: 'power2.in' }, 0)
      .to(el.querySelector('.gate__logo'), { scale: 1.04, duration: 1, ease: 'power2.in' }, 0)
      .to([enterBox, alt], { autoAlpha: 0, y: 10, duration: 0.4 }, 0)
      .to(el.querySelector('.gate__flash'), { opacity: 1, duration: 0.18, ease: 'power2.in' }, 0.86)
      .set([el.querySelector('.gate__ring'), el.querySelector('.gate__logo')], { autoAlpha: 0 }, 1.04)
      .to(el, { backgroundColor: 'rgba(3,5,10,0)', duration: 0.01 }, 1.04)
      .to(el.querySelector('.gate__flash'), { opacity: 0, duration: 1.1, ease: 'power2.out' }, 1.06);
  }
  el.querySelector('[data-enter]').addEventListener('click', () => go(true));
  el.querySelector('[data-enter-silent]').addEventListener('click', () => go(false));
  // passaggio su Enter: l'anello di LED si accende a onda e il tasto pulsa più veloce (sempre); il suono parte
  // quando il browser lo concede (dopo un primo gesto sulla pagina)
  const enterBtn = el.querySelector('[data-enter]');
  const arm = (on) => el.classList.toggle('is-armed', on);
  enterBtn.addEventListener('pointerenter', (e) => {
    arm(true);
    if (e.pointerType === 'mouse' && score) score.tryEarly('arm');
  });
  enterBtn.addEventListener('pointerleave', () => arm(false));
  enterBtn.addEventListener('focus', () => { if (enterBtn.matches(':focus-visible')) arm(true); });
  enterBtn.addEventListener('blur', () => arm(false));
  el.querySelectorAll('[data-enter-silent], [data-enter-fx]').forEach((b) => b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && score) score.tryEarly('hover'); }));
  el.querySelector('[data-enter-fx]').addEventListener('click', () => go('fx'));

  return {
    entered,
    /** avanzamento reale della costruzione della scena 0..1 */
    set(v) { target = Math.max(target, v); },
    ready() { isReady = true; target = 1; },
  };
}
