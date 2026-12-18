// 2. IL VETRO — la foto-soglia della hero si ferma al 90% dello schermo; scrollando, Massimo e Guglielmo (studio nero,
// video generato con Higgsfield partendo dalla foto-soglia, guidato dallo scroll) danno un pugno al vetro, il vetro
// resta bucato e loro saltano dentro: il riquadro si apre a tutto schermo e si entra nel video. Poi "Welcome to our world".
// - la sezione si sovrappone all'ultima schermata della hero (margin-top: -100svh) e il video sta nello stesso
//   riquadro della foto (cornice() di apertura.js): il primo fotogramma è la foto-soglia, il passaggio non si vede;
// - all'inizio la foto resta ferma (FERMO), poi lo scrub; sul pugno un lampo e un tremolio del riquadro;
// - "Guarda il film" apre il film intero sopra la scena, con l'audio e lo scroll fermo finché non finisce o si chiude;
// - uscita: il titolo cresce e svanisce, la scena si spegne sul Manifesto.
import { sectionProgress, damp } from './util.js';
import { cornice, FOTO_ASP } from './apertura.js';

const VETRO = 'media/vetro';
const FILM = 'media/2buttons-film';
const FPS = 24;
const PUGNO = 2.95; // secondo del video in cui il pugno rompe il vetro
const SCOPPIO = 4.29; // l'esplosione di luce alle loro spalle: il lampo copre il cambio d'inquadratura del video
const SUONO = 2.75; // il suono (media/vetro-pugno.mp3: colpo, vetro e scoppio, dall'audio del video) parte qui
// tappe dello scroll della sezione (0..1)
const FERMO = 0.05;   // fin qui la foto è ferma
const FINE_VIDEO = 0.5; // qui il video è all'ultimo fotogramma
const SALTO = 1.4; // secondi dopo il pugno in cui il riquadro comincia ad aprirsi (si entra nel video)

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const liscio = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

export function init(ctx) {
  const { gsap, ScrollTrigger, lenis, isMobile, reducedMotion } = ctx;
  const sezione = document.getElementById('viaggio');
  if (!sezione) return null;
  const q = (s) => sezione.querySelector(s);
  const sticky = q('.viaggio__sticky');
  const media = q('.viaggio__media');
  const video = q('.viaggio__video');
  const lampo = q('.viaggio__lampo');
  const velo = q('.viaggio__velo');
  const titolo = q('.viaggio__titolo');
  const btnApri = q('.viaggio__apri');
  const meta = q('.viaggio__meta');
  const fronte = q('.viaggio__fronte');
  const html = document.documentElement;

  /* ---------- suono del pugno: il browser lo concede dopo il primo tocco, clic o tasto sulla pagina ---------- */
  const suono = new Audio('media/vetro-pugno.mp3');
  suono.preload = 'auto';
  suono.volume = 0.85;
  let sbloccato = false;
  const sblocca = () => {
    if (sbloccato) return;
    sbloccato = true;
    suono.muted = true;
    const pr = suono.play();
    const fine = () => { suono.pause(); suono.currentTime = 0; suono.muted = false; };
    if (pr && pr.then) pr.then(fine).catch(() => { sbloccato = false; suono.muted = false; }); else fine();
  };
  ['pointerdown', 'touchstart', 'keydown'].forEach((ev) => window.addEventListener(ev, sblocca, { passive: true }));
  const suona = () => {
    if (document.hidden || document.body.classList.contains('film-in-corso')) return;
    try { suono.currentTime = 0; } catch (e) { /* non ancora caricato */ }
    const pr = suono.play();
    if (pr && pr.catch) pr.catch(() => {});
  };

  /* ---------- video del vetro ---------- */
  let durata = 8;
  let pronto = false;
  const caricaVetro = () => {
    if (video.dataset.caricato) return;
    video.dataset.caricato = '1';
    video.preload = 'auto';
    video.addEventListener('loadedmetadata', () => {
      if (isFinite(video.duration) && video.duration > 0) durata = video.duration;
      pronto = true;
      // iOS mostra i fotogrammi cercati solo dopo un play(): lo avviamo e fermiamo subito (video muto)
      const ferma = () => { video.pause(); if (reducedMotion) video.currentTime = durata - 0.05; };
      const pr = video.play();
      if (pr && pr.then) pr.then(ferma).catch(() => {}); else ferma();
    }, { once: true });
    video.src = `${VETRO}${isMobile ? '-m' : ''}.mp4`;
    video.load();
  };
  document.addEventListener('volume:ready', () => setTimeout(caricaVetro, 250), { once: true });
  setTimeout(caricaVetro, 7000);

  film();

  /* ---------- movimento ridotto: ultimo fotogramma, titolo e pulsante visibili ---------- */
  if (reducedMotion) {
    sezione.classList.add('viaggio--statico');
    sticky.classList.add('is-on');
    caricaVetro();
    return null;
  }

  const parti = spezza(titolo);
  const prog = sectionProgress(sezione);

  /* ---------- visibile solo da quando la cima della sezione tocca il bordo alto ---------- */
  const dentro = (self) => { const y = self.scroll(); return y >= self.start && y <= self.end; };
  const accendi = (self) => sticky.classList.toggle('is-on', dentro(self));
  ScrollTrigger.create({ trigger: sezione, start: 'top top', end: 'bottom top', onToggle: accendi, onRefresh: accendi });
  let vicino = false;
  const avvicina = (self) => { vicino = dentro(self); };
  ScrollTrigger.create({ trigger: sezione, start: 'top bottom', end: 'bottom top', onToggle: avvicina, onRefresh: avvicina });

  /* ---------- riquadro: parte dal 90% (come la foto della hero) e si apre a tutto schermo nel salto ---------- */
  let apertura = -1;
  const riquadro = (k) => {
    const W = sticky.clientWidth, H = sticky.clientHeight;
    const stretto = isMobile || W / H < 0.8;
    const f = cornice(W, H, stretto);
    // sul telefono il video orizzontale a tutto schermo taglierebbe i volti: si apre a tutta larghezza, alto quanto basta
    const H2 = stretto ? Math.min(H, (W / FOTO_ASP) * 1.6) : H;
    const e = k * k * (3 - 2 * k);
    media.style.width = `${(f.w + (W - f.w) * e).toFixed(1)}px`;
    media.style.height = `${(f.h + (H2 - f.h) * e).toFixed(1)}px`;
    media.style.borderRadius = `${(14 * (1 - e)).toFixed(2)}px`;
    fronte.style.width = media.style.width;
    fronte.style.height = media.style.height;
    apertura = k;
  };
  riquadro(0);
  window.addEventListener('resize', () => riquadro(Math.max(0, apertura)));

  /* ---------- scrub, lampo e tremolio ---------- */
  let vp = 0;
  let tPrima = 0;
  gsap.ticker.add(() => {
    if (!vicino) return;
    const dt = gsap.ticker.deltaRatio() / 60;
    const meta = clamp((prog.p - FERMO) / (FINE_VIDEO - FERMO));
    vp = Math.abs(meta - vp) > 0.25 ? meta : damp(vp, meta, 10, dt);
    const t = Math.min(vp * durata, durata - 1 / FPS);
    // il suono del pugno: solo andando avanti e senza salti (un salto di scroll lungo non lo fa partire)
    if (tPrima < SUONO && t >= SUONO && t - tPrima < 1.2) suona();
    tPrima = t;
    if (pronto && video.readyState >= 1 && !video.seeking && Math.abs(video.currentTime - t) > 0.5 / FPS) video.currentTime = t;
    // lampo e tremolio subito dopo il pugno (seguono lo scrub, anche all'indietro)
    const colpo = (a, dur) => (t > a - 0.04 ? Math.max(0, 1 - (t - a + 0.04) / dur) : 0);
    const urto = colpo(PUGNO, 0.55);
    // scoppio: lampo pieno in avvicinamento (da 0,12 s prima) e coda lunga, nasconde il salto d'inquadratura
    const scoppio = t > SCOPPIO - 0.12 ? (t < SCOPPIO ? (t - SCOPPIO + 0.12) / 0.12 : Math.max(0, 1 - (t - SCOPPIO) / 0.7)) : 0;
    lampo.style.opacity = Math.min(1, Math.max(urto * 0.75, scoppio * 0.95)).toFixed(3);
    if (urto > 0.01) {
      const a = urto * (isMobile ? 6 : 12);
      gsap.set(media, { x: (Math.random() - 0.5) * a, y: (Math.random() - 0.5) * a });
    } else if (media._scosso !== false) {
      gsap.set(media, { x: 0, y: 0 });
    }
    media._scosso = urto > 0.01;
    // il salto: dal pugno in poi il riquadro si apre fino a tutto schermo, legato al tempo del video
    const k = clamp((t - PUGNO - SALTO) / Math.max(0.5, durata - 1 / FPS - PUGNO - SALTO));
    if (Math.abs(k - apertura) > 0.0005) riquadro(k);
  });

  /* ---------- regia del titolo e dell'uscita (timeline 0..100 sullo scroll) ---------- */
  gsap.set([titolo, btnApri, meta, fronte], { autoAlpha: 0 });
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: sezione, start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true },
  });
  tl.to({}, { duration: 100 }, 0);
  // i fondatori ritagliati coprono il video all'ultimo fotogramma: sono identici, il cambio non si vede
  tl.set(fronte, { autoAlpha: 1 }, 48)
    .fromTo(velo, { opacity: 0 }, { opacity: 1, duration: 8 }, 46)
    .set(titolo, { autoAlpha: 1 }, 50)
    .fromTo(parti, { yPercent: 118 }, { yPercent: 0, duration: 8, stagger: 0.32, ease: 'power3.out' }, 50)
    .fromTo(titolo, { scale: 0.92 }, { scale: 1, duration: 14, ease: 'power2.out' }, 50)
    .fromTo([btnApri, meta], { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 4, stagger: 0.8, ease: 'power2.out' }, 61)
    // uscita
    .to([btnApri, meta], { autoAlpha: 0, y: -10, duration: 3 }, 86)
    .to(titolo, { scale: 1.25, autoAlpha: 0, duration: 11, ease: 'power2.in' }, 87)
    .to([media, fronte], { scale: 1.08, opacity: 0, duration: 12, ease: 'power2.in' }, 87)
    .to(velo, { opacity: 0, duration: 8 }, 90);

  return null;

  /* ---------- il film intero, sopra la scena ---------- */
  function film() {
    const box = q('.viaggio__film');
    const fv = q('.viaggio__film-video');
    const btnAudio = q('.viaggio__audio');
    const testoAudio = q('.viaggio__audio-testo');
    const btnChiudi = q('.viaggio__chiudi');
    const barra = q('.viaggio__barra');
    let aperto = false;
    const tasti = new Set([' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End']);
    const ferma = (e) => { if (e.cancelable) e.preventDefault(); };
    const tastiera = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); chiudi(); return; }
      if (e.key === ' ' || e.key === 'k') { e.preventDefault(); if (fv.paused) fv.play().catch(() => {}); else fv.pause(); return; }
      if (tasti.has(e.key)) e.preventDefault();
    };
    const aggiornaAudio = () => {
      btnAudio.setAttribute('aria-pressed', String(!fv.muted));
      testoAudio.textContent = fv.muted ? 'Audio spento' : 'Audio attivo';
      box.classList.toggle('is-suona', !fv.paused && !fv.muted);
    };
    function apri() {
      if (aperto) return;
      aperto = true;
      if (!fv.src) fv.src = `${FILM}${isMobile ? '-m' : ''}.mp4`;
      fv.currentTime = 0;
      box.hidden = false;
      if (lenis) lenis.stop();
      html.style.overflow = 'hidden';
      window.addEventListener('touchmove', ferma, { passive: false });
      window.addEventListener('wheel', ferma, { passive: false });
      window.addEventListener('keydown', tastiera);
      document.body.classList.add('film-in-corso');
      fv.muted = false;
      const pr = fv.play();
      if (pr && pr.catch) pr.catch(() => { fv.muted = true; fv.play().catch(() => {}); aggiornaAudio(); });
      aggiornaAudio();
      btnChiudi.focus({ preventScroll: true });
    }
    function chiudi() {
      if (!aperto) return;
      aperto = false;
      fv.pause();
      box.hidden = true;
      html.style.overflow = '';
      window.removeEventListener('touchmove', ferma);
      window.removeEventListener('wheel', ferma);
      window.removeEventListener('keydown', tastiera);
      document.body.classList.remove('film-in-corso');
      if (lenis) lenis.start();
      btnApri.focus({ preventScroll: true });
    }
    btnApri.addEventListener('click', apri);
    btnChiudi.addEventListener('click', chiudi);
    fv.addEventListener('click', () => { if (fv.paused) fv.play().catch(() => {}); else fv.pause(); });
    fv.addEventListener('ended', chiudi);
    ['play', 'pause', 'volumechange'].forEach((ev) => fv.addEventListener(ev, aggiornaAudio));
    btnAudio.addEventListener('click', () => { fv.muted = !fv.muted; aggiornaAudio(); });
    gsap.ticker.add(() => {
      if (aperto && fv.duration) barra.style.setProperty('--avanza', (fv.currentTime / fv.duration).toFixed(4));
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden && aperto) fv.pause(); });
  }
}

/** Divide il titolo in lettere che salgono dal loro taglio (testo leggibile per i lettori di schermo in una copia nascosta). */
function spezza(el) {
  const testo = el.textContent.replace(/\s+/g, ' ').trim();
  const nodi = [...el.childNodes];
  el.textContent = '';
  const sr = document.createElement('span');
  sr.className = 'sr-only';
  sr.textContent = testo;
  const vis = document.createElement('span');
  vis.setAttribute('aria-hidden', 'true');
  const chars = [];
  const parola = (str, corsivo) => {
    const w = document.createElement('span');
    w.className = 'vf-w';
    const dentro = corsivo ? document.createElement('em') : w;
    if (corsivo) w.appendChild(dentro);
    [...str].forEach((ch) => {
      const c = document.createElement('span');
      c.className = 'vf-c';
      c.textContent = ch;
      dentro.appendChild(c);
      chars.push(c);
    });
    vis.appendChild(w);
  };
  nodi.forEach((n) => {
    if (n.nodeType === 3) {
      n.textContent.split(/(\s+)/).forEach((tok) => {
        if (!tok) return;
        if (/^\s+$/.test(tok)) vis.appendChild(document.createTextNode(' '));
        else parola(tok, false);
      });
    } else if (n.nodeType === 1) {
      // "our world": due parole in corsivo; su desktop sulla stessa riga, sul telefono a capo (CSS)
      const ac = document.createElement('br');
      ac.className = 'vf-a-capo';
      vis.appendChild(ac);
      n.textContent.split(/\s+/).forEach((w, i, arr) => {
        parola(w, true);
        if (i < arr.length - 1) vis.appendChild(document.createTextNode(' '));
      });
    }
  });
  el.append(sr, vis);
  return chars;
}
