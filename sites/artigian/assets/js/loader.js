// Artigian — loader della homepage.
// Progresso reale (font, immagine della hero, primi fotogrammi della sequenza), titolo che si costruisce
// lettera per lettera in ordine casuale (effetto 046 della libreria docs/gsap), contatore monumentale,
// uscita a "iride": il disco rosso del marchio riempie lo schermo e si apre sulla hero.
import { gsap, reduced, lenis } from './common.js';

const el = document.querySelector('[data-loader]');
const KEY = 'artigian-visto';
const conn = navigator.connection || {};
// connessione lenta o risparmio dati: il loader non aspetta i fotogrammi della hero
export const slowNetwork = !!conn.saveData || /(^|-)2g|3g/.test(conn.effectiveType || '');

export function createLoader() {
  let resolveDone;
  const done = new Promise((r) => { resolveDone = r; });
  const noop = { track: (p) => p, done: Promise.resolve(), start() {} };
  if (!el) return noop;
  const html = document.documentElement;
  // movimento ridotto, oppure lo script è arrivato così tardi che la dissolvenza di sicurezza CSS
  // (8 s, in site.css) ha già nascosto il loader: niente loader
  if (reduced || performance.now() > 7500) { el.remove(); html.classList.remove('is-loading'); return noop; }
  el.style.animation = 'none'; // lo script è partito: la dissolvenza di sicurezza non serve
  window.__loaderRunning = true;
  html.style.animation = 'none'; // e nemmeno lo sblocco CSS dello scroll
  html.classList.add('is-loading'); // il blocco dello scroll lo mette lo script, mai l'HTML

  let seen = false;
  try { seen = sessionStorage.getItem(KEY) === '1'; sessionStorage.setItem(KEY, '1'); } catch { /* storage non disponibile */ }
  if (seen) el.classList.add('is-quick');
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);
  lenis?.stop();

  const num = el.querySelector('[data-loader-num]');
  const ring = el.querySelector('[data-loader-ring]');
  const bar = el.querySelector('[data-loader-bar]');
  const words = [...el.querySelectorAll('[data-loader-word]')];
  const mark = el.querySelector('.loader__mark');
  const title = el.querySelector('[data-loader-title]');

  // titolo: lettere in maschera, salgono in ordine casuale col progresso
  const text = title.textContent.trim();
  title.setAttribute('aria-hidden', 'true');
  title.innerHTML = text.split(' ').map((w) => `<span class="lw">${[...w].map((c) => `<span class="ll"><span>${c}</span></span>`).join('')}</span>`).join(' ');
  const letters = [...title.querySelectorAll('.ll > span')];
  gsap.set(letters, { yPercent: 110 });
  title.classList.add('is-split');
  for (let i = letters.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [letters[i], letters[j]] = [letters[j], letters[i]]; }
  letters.forEach((l, i) => { l.dataset.at = String((i + 1) / (letters.length + 1)); });

  // progresso: media dei compiti registrati + tempo minimo (così l'animazione respira)
  const tasks = [];
  let loaded = 0;
  const track = (p) => { tasks.push(p); Promise.resolve(p).finally(() => { loaded++; }); return p; };
  track(document.fonts ? document.fonts.ready : Promise.resolve());
  const minTime = seen ? 0.6 : 2.4;
  const t0 = performance.now();
  const state = { shown: 0 };

  // ingresso del marchio e delle parole
  gsap.fromTo(mark, { scale: 0.4, rotate: -30, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, duration: 1.1, ease: 'expo.out' });
  let w = 0;
  const cycle = setInterval(() => {
    words.forEach((x, i) => x.classList.toggle('on', i === w % words.length));
    w++;
  }, seen ? 180 : 320);

  const tick = () => {
    const time = Math.min(1, (performance.now() - t0) / 1000 / minTime);
    const real = tasks.length ? loaded / tasks.length : 1;
    const target = Math.min(time, real);
    state.shown += (target - state.shown) * 0.12;
    if (target >= 1 && state.shown > 0.995) state.shown = 1;
    const p = state.shown;
    num.textContent = String(Math.round(p * 100)).padStart(3, '0');
    ring.style.strokeDashoffset = String(100 - p * 100);
    bar.style.transform = `scaleX(${p})`;
    letters.forEach((l) => { if (!l.classList.contains('up') && p >= Number(l.dataset.at)) { l.classList.add('up'); gsap.to(l, { yPercent: 0, duration: 0.8, ease: 'power4.inOut' }); } });
    if (p >= 1) { gsap.ticker.remove(tick); finish(); }
  };

  // rete di sicurezza: dopo 6 s si entra comunque
  const safety = setTimeout(() => { loaded = tasks.length; }, 6000);

  const close = () => {
    el.remove();
    html.classList.remove('is-loading');
    lenis?.start();
    resolveDone();
  };

  function finish() {
    clearTimeout(safety);
    clearInterval(cycle);
    if (seen) {
      // visite successive: uscita rapida, niente iride
      gsap.timeline({ onComplete: close })
        .to(letters, { yPercent: -110, duration: 0.4, ease: 'power4.in', stagger: { each: 0.008, from: 'random' } }, 0)
        .to(el, { opacity: 0, duration: 0.45, ease: 'power2.inOut' }, 0.2)
        .add(() => resolveDone(), 0.3);
      return;
    }
    const r = mark.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const cover = Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy)) * 2.2 / r.width;
    const tl = gsap.timeline({ onComplete: close });
    tl.to([el.querySelector('.loader__count'), el.querySelector('.loader__meta'), el.querySelector('.loader__words'), bar.parentElement], { yPercent: 40, opacity: 0, duration: 0.5, ease: 'power3.in', stagger: 0.04 }, 0.15)
      .to(letters, { yPercent: -110, duration: 0.55, ease: 'power4.in', stagger: { each: 0.012, from: 'random' } }, 0.1)
      .to(el.querySelector('.loader__ring'), { opacity: 0, duration: 0.3 }, 0.2)
      .to(mark.querySelector('img'), { opacity: 0, duration: 0.25 }, 0.45)
      .to(mark, { scale: cover, duration: 0.75, ease: 'power4.in' }, 0.35)
      .set(el.querySelector('.loader__iris'), { visibility: 'visible' })
      .set(el, { backgroundColor: 'transparent' })
      .set(mark, { opacity: 0 })
      .fromTo(el.querySelector('.loader__iris'), { clipPath: `circle(150% at ${cx}px ${cy}px)` }, { clipPath: `circle(0% at ${cx}px ${cy}px)`, duration: 0.95, ease: 'expo.inOut' })
      .add(() => resolveDone(), '-=0.7');
  }

  return {
    track,
    done,
    start() { gsap.ticker.add(tick); },
  };
}
