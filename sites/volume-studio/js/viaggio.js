// 2. IL FILM — la foto-soglia della hero diventa il film di 2Buttons (fornito dal committente, 45 s, con l'audio).
// - la sezione si sovrappone all'ultima schermata della hero (margin-top: -100svh) e diventa visibile solo quando la sua
//   cima tocca il bordo alto: in quel momento la hero mostra la foto-soglia a tutto schermo e qui c'è lo stesso
//   fotogramma (poster del film), con il pulsante Play;
// - Play: la pagina si allinea, lo scroll si ferma (Lenis, rotella, tocco, tasti) e il film va intero con l'audio
//   (il clic è il gesto che il browser chiede per l'audio). Clic sul video o Spazio = pausa, Esc = salta;
// - a fine film (o con "Salta il film") lo scroll torna e il sito riparte da solo verso il Manifesto: scendendo,
//   l'ultimo fotogramma si stringe in una carta (clip-path inset arrotondato + scala).
import { sectionProgress } from './util.js';

const FILM = 'media/2buttons-film';

export function init(ctx) {
  const { gsap, ScrollTrigger, lenis, isMobile, reducedMotion } = ctx;
  const sezione = document.getElementById('viaggio');
  if (!sezione) return null;
  const q = (s) => sezione.querySelector(s);
  const sticky = q('.viaggio__sticky');
  const media = q('.viaggio__media');
  const video = q('.viaggio__video');
  const bordo = q('.viaggio__bordo');
  const btnPlay = q('.viaggio__play');
  const titoloPlay = q('.viaggio__play-titolo');
  const btnAudio = q('.viaggio__audio');
  const testoAudio = q('.viaggio__audio-testo');
  const btnSalta = q('.viaggio__salta');
  const barra = q('.viaggio__barra');
  const html = document.documentElement;

  /* ---------- il film: si carica solo quando la hero è pronta (il telefono prende la versione -m) ---------- */
  const carica = (pre = 'metadata') => {
    if (!video.src) video.src = `${FILM}${isMobile ? '-m' : ''}.mp4`;
    if (video.preload !== 'auto') video.preload = pre;
  };
  document.addEventListener('volume:ready', () => setTimeout(() => carica(isMobile ? 'metadata' : 'auto'), 1200), { once: true });

  /* ---------- scroll fermo durante il film ---------- */
  const tasti = new Set([' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End']);
  const bloccaTocco = (e) => { if (e.cancelable) e.preventDefault(); };
  const bloccaRotella = (e) => { if (e.cancelable) e.preventDefault(); };
  const tastiera = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); fine(); return; }
    if (e.key === ' ' || e.key === 'k') { e.preventDefault(); pausa(); return; }
    if (tasti.has(e.key)) e.preventDefault();
  };
  const blocca = () => {
    if (lenis) lenis.stop();
    html.style.overflow = 'hidden';
    window.addEventListener('touchmove', bloccaTocco, { passive: false });
    window.addEventListener('wheel', bloccaRotella, { passive: false });
    window.addEventListener('keydown', tastiera);
    document.body.classList.add('film-in-corso');
  };
  const sblocca = () => {
    html.style.overflow = '';
    window.removeEventListener('touchmove', bloccaTocco);
    window.removeEventListener('wheel', bloccaRotella);
    window.removeEventListener('keydown', tastiera);
    document.body.classList.remove('film-in-corso');
    if (lenis) lenis.start();
  };

  /* ---------- stati ---------- */
  let inFilm = false;
  const aggiornaAudio = () => {
    btnAudio.setAttribute('aria-pressed', String(!video.muted));
    testoAudio.textContent = video.muted ? 'Audio spento' : 'Audio attivo';
  };
  // la sezione in cima allo schermo, prima che la carta cominci a stringersi
  const allinea = () => {
    const y = Math.round(sezione.getBoundingClientRect().top + window.scrollY) + 2;
    if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
    else window.scrollTo(0, y);
  };
  function avvia() {
    carica('auto');
    if (!inFilm) {
      inFilm = true;
      allinea();
      blocca();
      if (video.ended || video.currentTime > video.duration - 0.2) video.currentTime = 0;
    }
    sezione.classList.add('is-film');
    sezione.classList.remove('is-pausa', 'is-visto');
    titoloPlay.textContent = 'Riprendi';
    const pr = video.play();
    if (pr && pr.catch) {
      pr.catch(() => {
        // audio rifiutato (raro: il clic è un gesto valido) → si va muti, il pulsante Audio resta a disposizione
        video.muted = true;
        aggiornaAudio();
        video.play().catch(() => fine(false));
      });
    }
    aggiornaAudio();
    btnSalta.focus({ preventScroll: true });
  }
  function pausa() {
    if (!inFilm) return;
    if (video.paused) { avvia(); return; }
    video.pause();
    sezione.classList.add('is-pausa');
    btnPlay.focus({ preventScroll: true });
  }
  /** Fine del film (o Salta): torna lo scroll e il sito riparte da solo verso la sezione successiva. */
  function fine(prosegui = true) {
    if (!inFilm) return;
    inFilm = false;
    video.pause();
    sezione.classList.remove('is-film', 'is-pausa');
    sezione.classList.add('is-visto');
    titoloPlay.textContent = 'Rivedi il film';
    sblocca();
    if (!prosegui) return;
    const dopo = sezione.nextElementSibling;
    if (!dopo) return;
    if (lenis) lenis.scrollTo(dopo, { duration: 2.2, easing: (t) => 1 - Math.pow(1 - t, 3) });
    else dopo.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  }

  btnPlay.addEventListener('click', () => (inFilm ? pausa() : avvia()));
  video.addEventListener('click', () => { if (inFilm) pausa(); });
  btnSalta.addEventListener('click', () => fine());
  btnAudio.addEventListener('click', () => {
    video.muted = !video.muted;
    aggiornaAudio();
  });
  video.addEventListener('ended', () => fine());
  // barra di avanzamento
  const avanza = () => {
    if (inFilm && video.duration) barra.style.setProperty('--avanza', (video.currentTime / video.duration).toFixed(4));
  };
  gsap.ticker.add(avanza);
  // se la scheda viene nascosta il film si mette in pausa (e lo scroll resta fermo finché non si riprende o si salta)
  document.addEventListener('visibilitychange', () => { if (document.hidden && inFilm && !video.paused) pausa(); });

  /* ---------- movimento ridotto: niente sovrapposizione né carta ---------- */
  if (reducedMotion) {
    sezione.classList.add('viaggio--statico');
    sticky.classList.add('is-on');
    return null;
  }

  /* ---------- visibile solo da quando la cima della sezione tocca il bordo alto ---------- */
  const dentro = (self) => { const y = self.scroll(); return y >= self.start && y <= self.end; };
  const accendi = (self) => sticky.classList.toggle('is-on', dentro(self));
  ScrollTrigger.create({
    trigger: sezione, start: 'top top', end: 'bottom top',
    onToggle: accendi, onRefresh: accendi,
  });
  sectionProgress(sezione); // tiene aggiornati i trigger della sezione come nelle altre

  /* ---------- uscita: il fotogramma si stringe in una carta ---------- */
  const carta = () => {
    const W = sticky.clientWidth, H = sticky.clientHeight;
    const ch = isMobile || W < H ? Math.min(H * 0.5, (W * 0.64) / 0.75) : Math.min(H * 0.58, (W * 0.3) / 0.75);
    const cw = ch * 0.75;
    sticky.style.setProperty('--carta-w', `${cw.toFixed(1)}px`);
    sticky.style.setProperty('--carta-h', `${ch.toFixed(1)}px`);
    return { x: (W - cw) / 2, y: (H - ch) / 2 };
  };
  // il clip-path si scrive a mano (il browser normalizza "inset(0px 0px 0px 0px)" e l'interpolazione di GSAP salterebbe)
  let misure = carta();
  const uscita = { e: 0 };
  const applicaUscita = () => {
    const e = uscita.e;
    if (e <= 0.0001) { media.style.clipPath = ''; return; }
    const y = (misure.y * e).toFixed(1), x = (misure.x * e).toFixed(1);
    media.style.clipPath = `inset(${y}px ${x}px ${y}px ${x}px round ${(22 * e).toFixed(1)}px)`;
  };
  const avvio = q('.viaggio__avvio');
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: sezione, start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true },
  });
  tl.to({}, { duration: 100 }, 0);
  // fino a metà corsa la foto resta piena con il Play; poi il pulsante se ne va e la foto diventa carta
  tl.to(avvio, { autoAlpha: 0, y: -40, duration: 14, ease: 'power2.in' }, 40)
    .fromTo(uscita, { e: 0 }, { e: 1, duration: 46, ease: 'power3.inOut', onUpdate: applicaUscita }, 46)
    .fromTo(media, { scale: 1, rotation: 0 }, { scale: 0.96, rotation: -2.5, duration: 46, ease: 'power3.inOut' }, 46)
    .fromTo(bordo, { opacity: 0, rotation: 0 }, { opacity: 1, rotation: -2.5, duration: 40, ease: 'power2.inOut' }, 54);
  window.addEventListener('resize', () => { misure = carta(); applicaUscita(); });

  return null;
}
