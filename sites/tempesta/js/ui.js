// TEMPESTA — interfaccia: striscia strumenti, striscia sinottica (navigazione), console meteorologica, finale.
// Nessun elemento finto: ogni pulsante fa ciò che dichiara, con mouse, tastiera e tocco.
import { SIX, PRESETS } from './params.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const NAMES = {
  hero: 'Orizzonte', oceano: 'Oceano', temporale: 'Temporale', vortice: 'Vortice',
  sabbia: 'Sabbia', aurora: 'Aurora', console: 'Console', calma: 'Calma',
};

function share() {
  const btn = $('[data-share]');
  if (!btn || !navigator.share) return;
  btn.hidden = false;
  btn.addEventListener('click', () => {
    navigator.share({ title: document.title, text: 'TEMPESTA — un simulatore atmosferico da attraversare.', url: location.href }).catch(() => {});
  });
}

/** Senza WebGL: la pagina è un testo scorrevole; la navigazione porta alle sezioni, "Ricomincia" torna su. */
export function initFallback() {
  $$('[data-goto]').forEach((b) => b.addEventListener('click', () => {
    const el = document.getElementById(b.dataset.goto);
    if (el) el.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
  }));
  const r = $('[data-restart]');
  if (r) r.addEventListener('click', () => window.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' }));
  share();
}

export function createUI({ timeline, lenis, params, gsap, seek }) {
  const root = document.documentElement;
  const body = document.body;

  // ---------- navigazione: sei glifi, uno per fenomeno ----------
  const navBtns = $$('[data-goto]');
  const navName = $('[data-nav-name]');
  const goTo = (p, long = false) => {
    const y = timeline.yFor(p);
    if (lenis) lenis.scrollTo(y, { duration: long ? 2.6 : 1.6, easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), force: true });
    else window.scrollTo({ top: y, behavior: 'auto' });
  };
  navBtns.forEach((b) => {
    b.addEventListener('click', () => {
      const [a, e] = timeline.range(b.dataset.goto);
      goTo(a + (e - a) * (b.dataset.goto === 'calma' ? 0.22 : 0.36), true);
      // dopo il click il puntatore resta fermo sul glifo: finché non esce, l'evidenza "al passaggio" tace,
      // così lungo il racconto resta acceso un glifo solo, quello della battuta corrente
      b.dataset.quiet = '';
    });
    const wake = () => { delete b.dataset.quiet; };
    b.addEventListener('pointerleave', wake);
    b.addEventListener('blur', wake);       // attivato da tastiera: nessun puntatore uscirà mai dal glifo
  });
  const setBeat = (beat) => {
    navBtns.forEach((b) => { if (b.dataset.goto === beat.id) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    if (navName) navName.textContent = NAMES[beat.id] || beat.name;
  };
  setBeat(timeline.active);

  // ---------- striscia strumenti: valori del simulatore, aggiornati solo quando cambiano ----------
  const inst = { alt: $('[data-inst="alt"]'), wind: $('[data-inst="wind"]'), cover: $('[data-inst="cover"]'), mode: $('[data-inst="mode"]') };
  const shown = { alt: '', wind: '', cover: '', mode: '' };
  const put = (k, v) => { if (shown[k] !== v) { shown[k] = v; inst[k].textContent = v; } };

  // ---------- console ----------
  const panel = $('#console-panel');
  const toggle = $('[data-console-toggle]');
  const stateEl = $('[data-console-state]');
  const inputs = Object.fromEntries(SIX.map((k) => [k, $(`[data-param="${k}"]`, panel)]));
  const outs = Object.fromEntries(SIX.map((k) => [k, $(`[data-val="${k}"]`, panel)]));
  const presetBtns = $$('[data-preset]', panel);
  let open = false, tween = null, lastSync = '';

  const paint = (k, v01) => {
    const v = Math.round(v01 * 100);
    const el = inputs[k];
    if (Number(el.value) !== v) el.value = v;
    el.style.setProperty('--fill', `${v}%`);
    const txt = String(v).padStart(2, '0');
    if (outs[k].textContent !== txt) outs[k].textContent = txt;
  };
  const setState = () => {
    const user = params.state.active;
    stateEl.textContent = user ? 'I parametri sono tuoi' : 'Lo scroll guida i parametri';
    stateEl.classList.toggle('is-user', user);
    inst.mode.parentElement.classList.toggle('is-user', user);
    put('mode', user ? 'Console attiva' : 'Simulazione creativa');
  };
  const markPreset = (name) => presetBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.preset === name)));

  function setOpen(v, focus = true) {
    if (open === v) return;
    open = v;
    panel.classList.toggle('is-open', v);
    panel.inert = !v;
    body.classList.toggle('console-open', v);
    toggle.setAttribute('aria-expanded', String(v));
    if (v && focus) requestAnimationFrame(() => inputs.wind.focus({ preventScroll: true }));
    if (!v && panel.contains(document.activeElement)) toggle.focus({ preventScroll: true });
  }
  toggle.addEventListener('click', () => setOpen(!open));
  $$('[data-console-open]').forEach((b) => b.addEventListener('click', () => setOpen(true)));
  $('[data-console-close]', panel).addEventListener('click', () => setOpen(false));
  panel.addEventListener('submit', (e) => e.preventDefault());
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) setOpen(false); });

  SIX.forEach((k) => {
    inputs[k].addEventListener('input', () => {
      if (tween) { tween.kill(); tween = null; }
      params.take();
      params.user[k] = Number(inputs[k].value) / 100;
      paint(k, params.user[k]);
      markPreset('');
      setState();
    });
  });
  presetBtns.forEach((b) => b.addEventListener('click', () => {
    params.take();
    if (tween) tween.kill();
    // transizione morbida: i sei valori scivolano verso il preset, i cursori li seguono
    tween = gsap.to(params.user, { ...PRESETS[b.dataset.preset], duration: still ? 0.01 : 1.8, ease: 'power2.inOut', onUpdate: () => SIX.forEach((k) => paint(k, params.user[k])), onComplete: () => { tween = null; } });
    markPreset(b.dataset.preset);
    setState();
  }));
  const release = () => {
    if (tween) { tween.kill(); tween = null; }
    params.release();
    markPreset('');
    setState();
  };
  $('[data-release]', panel).addEventListener('click', release);

  // uscendo dalla battuta con la console chiusa i comandi tornano allo scroll: il racconto riprende
  timeline.onBeat((beat) => {
    setBeat(beat);
    if (!open && params.state.active) release();
  });

  // ---------- finale ----------
  const restart = $('[data-restart]');
  let wipe = null;
  restart.addEventListener('click', () => {
    if (still || !gsap) { seek(0); return; }
    // si torna all'inizio attraverso il buio, non riavvolgendo tutto il viaggio
    if (!wipe) { wipe = document.createElement('div'); wipe.style.cssText = 'position:fixed;inset:0;z-index:15;background:#05070a;opacity:0;pointer-events:none'; body.appendChild(wipe); }
    gsap.timeline()
      .to(wipe, { opacity: 1, duration: 0.6, ease: 'power2.in' })
      .add(() => { release(); setOpen(false, false); seek(0); })
      .to(wipe, { opacity: 0, duration: 1.1, ease: 'power2.out', delay: 0.25 });
  });
  share();

  setState();
  let acc = 1;
  return {
    get open() { return open; },
    setOpen,
    /** Chiamata a ogni frame: aggiorna gli strumenti (al più dieci volte al secondo) e i cursori quando comanda lo scroll. */
    frame(dt, p, info) {
      root.classList.toggle('is-end', p > 0.985);
      acc += dt;
      if (acc < 0.1) return;
      acc = 0;
      put('alt', String(Math.max(0, Math.round(info.alt))).padStart(4, '0'));
      put('wind', String(Math.round(info.wind * 68)).padStart(2, '0'));
      put('cover', String(Math.round(Math.min(1, info.cover) * 8)));
      if (!params.state.active && !tween) {
        const key = SIX.map((k) => Math.round(params.scroll[k] * 100)).join(',');
        if (key !== lastSync) { lastSync = key; SIX.forEach((k) => paint(k, params.scroll[k])); }
      } else lastSync = '';
    },
  };
}
