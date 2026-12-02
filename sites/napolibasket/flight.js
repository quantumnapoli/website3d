// Dal Golfo al parquet: un'unica ripresa da drone (video Higgsfield in piano sequenza) guidata dallo scroll.
// Sopra il video: bande cinema che si chiudono, mirino con timecode reale della ripresa, tre scritte,
// e alla fine lo stemma che "atterra" sul cerchio di centrocampo con un'onda d'urto.
import { gsap, ScrollTrigger, reducedMotion, isMobile } from './_shared/engine/core.js';
import { whoosh, open as sfxOpen } from './sound.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const FPS = 24;

export function initFlight() {
  const root = $('#golfo');
  if (!root) return;
  const video = $('.flight__video', root);
  const tc = $('.flight__tc', root);
  const lines = $$('.flight__line', root);

  // variante leggera su mobile, con ripiego sul file desktop
  // il video si carica solo quando la sezione è a tre schermate di distanza (non pesa sul caricamento iniziale)
  const load = () => { if (!video.src) { video.preload = 'auto'; video.src = isMobile ? 'media/golfo-mobile.mp4' : 'media/golfo.mp4'; video.load(); } };
  ScrollTrigger.create({ trigger: root, start: 'top 300%', once: true, onEnter: load });
  if (isMobile) video.addEventListener('error', () => { if (!video.src.endsWith('/media/golfo.mp4')) video.src = 'media/golfo.mp4'; }, { once: true });

  const stamp = (t) => {
    const f = Math.floor(t * FPS);
    const pad = (n) => String(n).padStart(2, '0');
    tc.textContent = `00:00:${pad(Math.floor(f / FPS))}:${pad(f % FPS)}`;
  };

  if (reducedMotion) {
    // niente scrub: si mostra l'ultimo fotogramma (il centrocampo) con lo stemma già posato
    video.addEventListener('loadedmetadata', () => { video.currentTime = Math.max(0, video.duration - 0.05); }, { once: true });
    load();
    gsap.set('.flight__land', { autoAlpha: 1 });
    return;
  }

  // scrub: un seek alla volta, al massimo uno per frame, solo mentre la sezione è attiva
  const st = { t: 0 };
  let dur = 0;
  const onMeta = () => { dur = video.duration || 0; ScrollTrigger.refresh(); };
  video.addEventListener('loadedmetadata', onMeta, { once: true });
  gsap.ticker.add(() => {
    dur = dur || video.duration || 0;
    if (!tl.scrollTrigger || !tl.scrollTrigger.isActive || !dur || video.seeking || video.readyState < 2) return;
    const t = Math.min(dur - 0.05, st.t * dur);
    if (Math.abs(video.currentTime - t) > 1 / 40) { video.currentTime = t; stamp(t); }
  });

  let landed = false;
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: root, start: 'top top', end: 'bottom bottom', scrub: 0.6,
      onUpdate: (self) => {
        // il colpo sonoro dell'atterraggio, una volta per passaggio
        if (self.progress > 0.86 && !landed) { landed = true; whoosh(1, 1.4); sfxOpen(); }
        if (self.progress < 0.8) landed = false;
      },
    },
  });

  // il video occupa 0 → 0.86 dello scroll; l'ultimo tratto è l'atterraggio sul fotogramma finale
  tl.to(st, { t: 1, duration: 0.86 }, 0)
    // apertura: bande cinema, mirino, kicker
    .fromTo('.flight__bar--t', { yPercent: -100 }, { yPercent: 0, duration: 0.05, ease: 'power2.out' }, 0)
    .fromTo('.flight__bar--b', { yPercent: 100 }, { yPercent: 0, duration: 0.05, ease: 'power2.out' }, 0)
    .to('.flight__hud', { autoAlpha: 1, duration: 0.04 }, 0.02)
    .fromTo('.flight__kicker', { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.04, ease: 'power2.out' }, 0.03)
    .to('.flight__track i', { scaleX: 1, duration: 0.86 }, 0)
    // leggera spinta della camera: il video "respira" verso lo spettatore
    .fromTo(video, { scale: 1.08 }, { scale: 1, duration: 0.86 }, 0);

  // le tre scritte: entrano sfocate e storte, scivolano piano, escono verso l'alto
  // tempi allineati alla ripresa (0.86 dello scroll = 19.9 s): mare 0-6 s, tetti e arena 6-12 s
  // (esce nel corridoio buio a ~12 s), spalti e discesa sul parquet 14-19 s
  const beats = [[0.04, 0.25], [0.28, 0.51], [0.62, 0.8]];
  lines.forEach((l, i) => {
    const [a, b] = beats[i];
    const dir = i === 1 ? 1 : -1;
    tl.fromTo(l, { autoAlpha: 0, x: 80 * dir * -1, skewX: -14 * dir, filter: 'blur(14px)' },
      { autoAlpha: 1, x: 0, skewX: 0, filter: 'blur(0px)', duration: 0.05, ease: 'power3.out' }, a)
      .to(l, { x: 40 * dir, duration: b - a - 0.09 }, a + 0.05)
      .to(l, { autoAlpha: 0, y: -60, filter: 'blur(10px)', duration: 0.04, ease: 'power2.in' }, b - 0.04);
  });
  tl.to('.flight__kicker', { autoAlpha: 0, duration: 0.03 }, 0.57);

  // atterraggio: lo stemma cade sul centrocampo, lampo, tre onde d'urto, le bande si riaprono
  tl.fromTo('.flight__land', { autoAlpha: 0, z: 700, rotateZ: -30 }, { autoAlpha: 1, z: 0, rotateZ: 0, duration: 0.04, ease: 'power4.in' }, 0.84)
    .fromTo('.flight__flash', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.008 }, 0.88)
    .to('.flight__flash', { autoAlpha: 0, duration: 0.05, ease: 'power2.out' }, 0.888)
    .fromTo(video, { filter: 'brightness(1)' }, { filter: 'brightness(1.35)', duration: 0.01 }, 0.88)
    .to(video, { filter: 'brightness(.8)', duration: 0.06 }, 0.89)
    .fromTo('.flight__pin', { x: 0 }, { keyframes: { x: [0, -10, 8, -5, 3, 0] }, duration: 0.03 }, 0.88);
  $$('.flight__wave', root).forEach((w, i) => {
    tl.fromTo(w, { scale: 0.6, autoAlpha: 0.95 }, { scale: 3.4 + i * 0.9, autoAlpha: 0, duration: 0.08, ease: 'power2.out' }, 0.88 + i * 0.015);
  });
  tl.to('.flight__hud', { autoAlpha: 0, duration: 0.04 }, 0.92)
    .to('.flight__bar--t', { yPercent: -100, duration: 0.05, ease: 'power2.in' }, 0.94)
    .to('.flight__bar--b', { yPercent: 100, duration: 0.05, ease: 'power2.in' }, 0.94)
    .to({}, { duration: 0.01 }, 0.99);

  // finché non arriva il video, il poster resta visibile; da mobile il canvas 3D sotto è già spento
}
