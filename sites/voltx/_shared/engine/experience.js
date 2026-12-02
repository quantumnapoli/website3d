/**
 * experience.js — loading, ingresso con musica e media HD, comune a tutti i siti.
 *
 * - preload(): scarica gli asset critici con avanzamento reale in byte (fetch + stream) e restituisce
 *   URL blob: il video scrubbato è tutto in memoria, quindi lo scroll avanti e indietro non attende la rete.
 * - soundtrack(): musica di sottofondo in loop, con dissolvenze (Web Audio), pausa quando la scheda è nascosta.
 * - soundButton(): pulsante musica con barre animate, accessibile (aria-pressed).
 * - enterGate(): a caricamento finito il loader propone "Entra con musica" / "Entra in silenzio"
 *   (il browser permette l'audio solo dopo un gesto). Con i test automatici (navigator.webdriver) entra da solo.
 * - upgradeVideo(): dopo l'ingresso scarica in background la versione HD e la sostituisce senza salti.
 */
import { gsap, ScrollTrigger } from './core.js';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const automated = !!navigator.webdriver;
const saveData = !!(navigator.connection && navigator.connection.saveData);

/** Scarica un file con avanzamento; onBytes(caricati, totale). Restituisce un URL blob (o l'URL originale se fallisce). */
export async function fetchBlob(url, onBytes = () => {}) {
  try {
    const res = await fetch(url);
    if (!res.ok || !res.body) throw new Error(res.status);
    const total = Number(res.headers.get('content-length')) || 0;
    const reader = res.body.getReader();
    const chunks = [];
    let got = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      got += value.length;
      onBytes(got, total);
    }
    onBytes(got, got);
    const type = res.headers.get('content-type') || '';
    return URL.createObjectURL(new Blob(chunks, { type }));
  } catch (e) {
    onBytes(1, 1);
    return url;
  }
}

/**
 * Precarica gli asset critici. assets: [{ url, weight? }]. onProgress(0..1) è monotono e "morbido".
 * Restituisce { urls: Map(url → blobUrl) }.
 */
export async function preload(assets = [], { onProgress = () => {}, fonts = true } = {}) {
  const parts = assets.map((a) => ({ ...a, w: a.weight || 1, p: 0 }));
  const totalW = parts.reduce((s, a) => s + a.w, 0) + (fonts ? 0.2 : 0);
  let fontP = fonts ? 0 : 1;
  let last = 0;
  const emit = () => {
    const sum = parts.reduce((s, a) => s + a.p * a.w, 0) + (fonts ? fontP * 0.2 : 0);
    const v = Math.max(last, totalW ? sum / totalW : 1);
    last = v;
    onProgress(v);
  };
  const urls = new Map();
  const jobs = parts.map((a) => fetchBlob(a.url, (g, t) => { a.p = t ? Math.min(g / t, 1) : 0.5; emit(); })
    .then((u) => { urls.set(a.url, u); a.p = 1; emit(); }));
  if (fonts && document.fonts) jobs.push(document.fonts.ready.then(() => { fontP = 1; emit(); }));
  await Promise.all(jobs);
  onProgress(1);
  return { urls };
}

/** Musica di sottofondo in loop con dissolvenze. */
export function soundtrack(src, { volume = 0.5, key = 'sound' } = {}) {
  const audio = new Audio();
  audio.src = src;
  audio.loop = true;
  audio.preload = 'auto';
  audio.crossOrigin = 'anonymous';
  let ctx = null, gain = null;
  const level = { v: 0 };
  const listeners = new Set();
  let on = false;
  let hiddenPause = false;

  const ensureGraph = () => {
    if (ctx) return;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const node = ctx.createMediaElementSource(audio);
      gain = ctx.createGain();
      gain.gain.value = 0;
      node.connect(gain).connect(ctx.destination);
    } catch (e) { ctx = null; }
  };
  const apply = () => {
    if (gain) gain.gain.value = level.v; else audio.volume = Math.min(1, level.v);
  };
  const fadeTo = (v, d) => gsap.to(level, { v, duration: d, ease: 'sine.inOut', onUpdate: apply, overwrite: true });

  const api = {
    audio,
    get on() { return on; },
    async play() {
      ensureGraph();
      if (ctx && ctx.state === 'suspended') await ctx.resume().catch(() => {});
      try { await audio.play(); } catch (e) { return false; }
      on = true;
      fadeTo(volume, 1.6);
      try { localStorage.setItem(key, 'on'); } catch (e) {}
      listeners.forEach((f) => f(on));
      return true;
    },
    pause({ remember = true } = {}) {
      on = false;
      fadeTo(0, 0.7).eventCallback('onComplete', () => { if (!on) audio.pause(); });
      if (remember) { try { localStorage.setItem(key, 'off'); } catch (e) {} }
      listeners.forEach((f) => f(on));
    },
    toggle() { return on ? api.pause() : api.play(); },
    /** abbassa il volume per un momento (es. durante un effetto o un video in primo piano) */
    duck(amount = 0.4, d = 0.5) { if (on) fadeTo(volume * amount, d); },
    unduck(d = 0.8) { if (on) fadeTo(volume, d); },
    onChange(f) { listeners.add(f); return () => listeners.delete(f); },
    get preferred() { try { return localStorage.getItem(key); } catch (e) { return null; } },
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && on) { hiddenPause = true; audio.pause(); }
    else if (!document.hidden && hiddenPause) { hiddenPause = false; audio.play().catch(() => {}); }
  });
  return api;
}

/** Pulsante musica con barre animate. mount: elemento in cui inserirlo (di default <body>, fisso in basso a sinistra). */
export function soundButton(track, { mount = null, label = 'Musica' } = {}) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'sound-toggle' + (mount ? '' : ' sound-toggle--fixed');
  b.setAttribute('aria-pressed', 'false');
  b.setAttribute('aria-label', `${label}: attiva o disattiva`);
  b.innerHTML = '<span class="sound-toggle__bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span>'
    + `<span class="sound-toggle__txt">${label}</span><span class="sound-toggle__state" aria-hidden="true">off</span>`;
  const state = b.querySelector('.sound-toggle__state');
  const sync = (on) => {
    b.classList.toggle('is-on', on);
    b.setAttribute('aria-pressed', String(on));
    state.textContent = on ? 'on' : 'off';
  };
  track.onChange(sync);
  sync(track.on);
  b.addEventListener('click', () => track.toggle());
  (mount || document.body).appendChild(b);
  return b;
}

/**
 * Porta d'ingresso a fine caricamento. Mostra due pulsanti dentro il loader (crea il markup se manca
 * un elemento .loader__enter). Risolve con { sound: boolean }.
 */
export function enterGate({ loader = document.querySelector('.loader'), track = null, labels = {} } = {}) {
  const L = { sound: 'Entra con musica', silent: 'Entra in silenzio', hint: 'Consigliato con le cuffie', ...labels };
  return new Promise((resolve) => {
    if (!loader || automated) { resolve({ sound: false }); return; }
    let box = loader.querySelector('.loader__enter');
    if (!box) {
      box = document.createElement('div');
      box.className = 'loader__enter';
      box.innerHTML = `<button type="button" class="loader__btn loader__btn--sound" data-enter="sound"><span class="loader__btn-bars" aria-hidden="true"><i></i><i></i><i></i></span>${L.sound}</button>`
        + `<button type="button" class="loader__btn loader__btn--silent" data-enter="silent">${L.silent}</button>`
        + `<p class="loader__hint">${L.hint}</p>`;
      loader.appendChild(box);
    }
    loader.classList.add('is-loaded');
    const btns = [...box.querySelectorAll('[data-enter]')];
    gsap.fromTo(box.children, { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: reduced ? 0 : 0.7, stagger: 0.08, ease: 'power3.out' });
    const first = btns[0];
    if (first) setTimeout(() => first.focus({ preventScroll: true }), 50);
    const go = async (withSound) => {
      btns.forEach((x) => { x.disabled = true; });
      window.removeEventListener('wheel', onWheel);
      if (withSound && track) await track.play();
      resolve({ sound: withSound });
    };
    btns.forEach((x) => x.addEventListener('click', () => go(x.dataset.enter === 'sound')));
    // chi prova subito a scorrere entra in silenzio, senza restare bloccato
    const onWheel = () => go(false);
    window.addEventListener('wheel', onWheel, { once: true, passive: true });
  });
}

/** Rimuove il loader con un'uscita animata (le pagine possono passare la propria timeline). */
export function exitLoader(loader = document.querySelector('.loader'), { timeline = null } = {}) {
  document.documentElement.classList.add('is-ready');
  if (!loader) { ScrollTrigger.refresh(); return Promise.resolve(); }
  return new Promise((r) => {
    const done = () => { loader.remove(); ScrollTrigger.refresh(); r(); };
    if (timeline) { timeline.eventCallback('onComplete', done); timeline.play(0); return; }
    gsap.to(loader, { autoAlpha: 0, duration: reduced ? 0.2 : 0.9, ease: 'power2.inOut', onComplete: done });
  });
}

/**
 * Sostituisce il video con la versione HD scaricata in background, senza salti:
 * conserva tempo e stato di riproduzione. Restituisce una promessa risolta a sostituzione avvenuta.
 */
export function upgradeVideo(video, hdUrl, { delay = 400 } = {}) {
  if (!video || !hdUrl || saveData) return Promise.resolve(false);
  return new Promise((resolve) => {
    setTimeout(async () => {
      const blob = await fetchBlob(hdUrl);
      if (blob === hdUrl) { resolve(false); return; }
      const t = video.currentTime;
      const playing = !video.paused;
      const poster = video.getAttribute('poster');
      const swap = () => {
        video.currentTime = t;
        if (playing) video.play().catch(() => {});
        video.dataset.hd = '1';
        video.dispatchEvent(new CustomEvent('hd-ready'));
        resolve(true);
      };
      video.addEventListener('loadeddata', swap, { once: true });
      if (poster) video.setAttribute('poster', poster);
      video.src = blob;
      video.load();
    }, delay);
  });
}

export const env = { reduced, automated, saveData };
