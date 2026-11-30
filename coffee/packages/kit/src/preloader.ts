// Preloader del Lab: parte TECNICA condivisa (nessuna grafica). Ogni sito disegna il proprio loading
// e la propria animazione d'ingresso; qui c'è solo ciò che deve funzionare allo stesso modo ovunque:
//
//  · progresso REALE: font, poster della hero, immagini indicate e primi fotogrammi della sequenza
//    (evento 'lab:seq' di FrameSequence), mai più veloce di un tempo minimo (cinema, non lampo) e mai
//    oltre un tempo massimo (se la rete è lenta si entra comunque);
//  · fasi su <html data-intro="loading|reveal|done"> e CSS custom property --pre (0..1) / data-pct sull'overlay;
//  · scroll bloccato finché il loading è visibile (wheel, touch, tasti di scorrimento) e resto della pagina `inert`;
//  · annuncio ai lettori di schermo (elemento [data-pre-status]);
//  · prefers-reduced-motion: tempo minimo ridotto e flag `reduced` perché il sito semplifichi la regia;
//  · deep link (#ancora): `skip` = niente loading lungo;
//  · rete di sicurezza: se la regia del sito non chiama reveal()/release(), lo fa il kit dopo max + 3,5 s.
//
// Uso nel componente Loader del sito ('use client'):
//   useEffect(() => { const pre = getPreloader(); const off = pre.subscribe(p => …); pre.ready.then(playExit); … }, [])
//   … a metà dell'uscita: pre.reveal()  (parte l'ingresso della hero)  · alla fine: pre.release()  poi smonta l'overlay.
// Nella hero:  onReveal(() => timeline.play())
import { prefersReducedMotion } from './motion';

export type PreloaderOptions = {
  /** durata minima in ms dall'inizio della navigazione (default 2200; con reduced-motion 700) */
  min?: number;
  /** oltre questo tempo si procede comunque (default 7000) */
  max?: number;
  /** attende i font (default true) */
  fonts?: boolean;
  /** attende il poster della hero: img[data-sequence-poster] (default true se presente) */
  poster?: boolean;
  /** attende le prime fotogrammi della sequenza: il primo canvas[data-sequence] (default true se presente) */
  sequence?: boolean;
  /** selettore di immagini da attendere (es. '.wall img') */
  images?: string;
};

export type Preload = {
  readonly reduced: boolean;
  /** true se il loading va saltato/abbreviato (deep link con #ancora): il sito fa solo una dissolvenza breve */
  readonly skip: boolean;
  /** progresso mostrato 0..1 (monotono, addolcito) */
  readonly progress: number;
  /** progresso reale 0..1 (senza tempo minimo né smoothing) */
  readonly real: number;
  readonly phase: 'loading' | 'ready' | 'revealed' | 'done';
  /** chiamata a ogni frame con il progresso mostrato */
  subscribe(cb: (progress: number) => void): () => void;
  /** si risolve quando il progresso mostrato ha raggiunto 1 */
  readonly ready: Promise<void>;
  /** il sito inizia ad apparire: data-intro="reveal" + evento 'lab:reveal' (parte l'animazione d'ingresso della hero) */
  reveal(): void;
  /** fine del loading: sblocca lo scroll, data-intro="done" + evento 'lab:intro-done' */
  release(): void;
};

// window.__lab è dichiarato in motion.ts: qui lo si usa in modo lasco per non duplicarne il tipo
type LabWindow = { __lab?: { lenis?: { start: () => void; stop: () => void } | null; preloader?: Preload } & Record<string, unknown> };
const lab = () => window as unknown as LabWindow;

let instance: Preload | null = null;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const SCROLL_KEYS = new Set([' ', 'Spacebar', 'PageDown', 'PageUp', 'End', 'Home', 'ArrowDown', 'ArrowUp']);

function stub(): Preload {
  const done = Promise.resolve();
  return {
    reduced: false, skip: true, progress: 1, real: 1, phase: 'done', ready: done,
    subscribe: () => () => {}, reveal() {}, release() {},
  };
}

/** Avvia (una sola volta) il preloader e restituisce l'istanza condivisa. Solo lato client. */
export function getPreloader(options: PreloaderOptions = {}): Preload {
  if (typeof window === 'undefined') return stub();
  if (instance) return instance;

  const root = document.documentElement;
  const reduced = prefersReducedMotion();
  const skip = !!location.hash;
  const min = skip ? 0 : reduced ? 700 : (options.min ?? 2200);
  const max = Math.max(min, options.max ?? 7000);
  const overlay = () => document.querySelector<HTMLElement>('[data-preloader]');
  const statusEl = () => document.querySelector<HTMLElement>('[data-pre-status]');

  // ---------- progresso reale ----------
  const parts: { w: number; get: () => number }[] = [];
  if (options.fonts !== false && document.fonts) {
    let fontsDone = document.fonts.status === 'loaded';
    document.fonts.ready.then(() => { fontsDone = true; }, () => { fontsDone = true; });
    parts.push({ w: 1, get: () => (fontsDone ? 1 : 0) });
  }
  const poster = options.poster === false ? null : document.querySelector<HTMLImageElement>('img[data-sequence-poster]');
  if (poster) {
    let posterDone = poster.complete && poster.naturalWidth > 0;
    if (!posterDone) {
      poster.addEventListener('load', () => { posterDone = true; }, { once: true });
      poster.addEventListener('error', () => { posterDone = true; }, { once: true });
    }
    parts.push({ w: 1.5, get: () => (posterDone ? 1 : 0) });
  }
  if (options.images) {
    parts.push({
      w: 1.5,
      get: () => {
        const list = [...document.querySelectorAll<HTMLImageElement>(options.images!)];
        if (!list.length) return 1;
        return list.filter((i) => i.complete).length / list.length;
      },
    });
  }
  const canvas = options.sequence === false ? null : document.querySelector<HTMLCanvasElement>('canvas[data-sequence]');
  if (canvas) {
    let frac = canvas.dataset.sequence === 'error' ? 1 : 0;
    const onSeq = (e: Event) => {
      const d = (e as CustomEvent).detail as { canvas: HTMLCanvasElement; state?: string; warmLoaded: number; warmTotal: number };
      if (d.canvas !== canvas) return;
      if (d.state === 'error') frac = 1;
      else if (d.warmTotal) frac = clamp01(d.warmLoaded / d.warmTotal);
    };
    window.addEventListener('lab:seq', onSeq);
    parts.push({ w: 4, get: () => frac });
  }
  const realNow = () => {
    if (!parts.length) return 1;
    const tw = parts.reduce((a, p) => a + p.w, 0);
    return clamp01(parts.reduce((a, p) => a + p.w * p.get(), 0) / tw);
  };

  // ---------- stato ----------
  let progress = 0;
  let real = 0;
  let phase: Preload['phase'] = 'loading';
  let raf = 0;
  let lastT = performance.now();
  let lastPct = -1;
  let announced = -1;
  const subs = new Set<(p: number) => void>();
  let resolveReady!: () => void;
  const ready = new Promise<void>((r) => { resolveReady = r; });
  let revealed = false;
  let released = false;

  // ---------- blocco scroll + inert ----------
  const stopWheel = (e: Event) => { if (e.cancelable) e.preventDefault(); e.stopPropagation(); };
  const stopTouchStart = (e: Event) => { e.stopPropagation(); };
  const stopKey = (e: KeyboardEvent) => { if (SCROLL_KEYS.has(e.key) && !(e.target as HTMLElement | null)?.closest?.('input, textarea, select')) { if (e.cancelable) e.preventDefault(); e.stopPropagation(); } };
  let marked: Element[] = [];
  const lock = () => {
    window.addEventListener('wheel', stopWheel, { passive: false, capture: true });
    window.addEventListener('touchmove', stopWheel, { passive: false, capture: true });
    window.addEventListener('touchstart', stopTouchStart, { passive: true, capture: true });
    window.addEventListener('keydown', stopKey, { capture: true });
    lab().__lab?.lenis?.stop();
    const ov = overlay();
    if (ov) {
      let n: HTMLElement | null = ov;
      while (n && n !== document.body) {
        const p: HTMLElement | null = n.parentElement;
        if (!p) break;
        for (const s of Array.from(p.children)) {
          if (s !== n && !['SCRIPT', 'STYLE', 'LINK', 'NOSCRIPT'].includes(s.tagName) && !s.hasAttribute('inert')) { s.setAttribute('inert', ''); marked.push(s); }
        }
        n = p;
      }
    }
  };
  const unlock = () => {
    window.removeEventListener('wheel', stopWheel, { capture: true });
    window.removeEventListener('touchmove', stopWheel, { capture: true });
    window.removeEventListener('touchstart', stopTouchStart, { capture: true });
    window.removeEventListener('keydown', stopKey, { capture: true });
    marked.forEach((s) => s.removeAttribute('inert'));
    marked = [];
    lab().__lab?.lenis?.start();
  };

  const say = (text: string) => { const el = statusEl(); if (el) el.textContent = text; };

  const instanceObj: Preload = {
    reduced, skip,
    get progress() { return progress; },
    get real() { return real; },
    get phase() { return phase; },
    ready,
    subscribe(cb) { subs.add(cb); cb(progress); return () => { subs.delete(cb); }; },
    reveal() {
      if (revealed) return;
      revealed = true;
      if (phase !== 'done') phase = 'revealed';
      root.dataset.intro = 'reveal';
      window.dispatchEvent(new Event('lab:reveal'));
    },
    release() {
      if (released) return;
      if (!revealed) instanceObj.reveal();
      released = true;
      phase = 'done';
      cancelAnimationFrame(raf);
      root.dataset.intro = 'done';
      const ov = overlay();
      if (ov) { ov.setAttribute('data-state', 'done'); ov.style.setProperty('--pre', '1'); }
      unlock();
      say('Caricamento completato');
      window.dispatchEvent(new Event('lab:intro-done'));
    },
  };
  instance = instanceObj;
  lab().__lab = Object.assign(lab().__lab ?? {}, { preloader: instanceObj });

  if (!skip) {
    try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch { /* noop */ }
    window.scrollTo(0, 0);
  }
  root.dataset.intro = 'loading';
  lock();
  const ov0 = overlay();
  ov0?.setAttribute('data-state', 'loading');

  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(64, now - lastT); lastT = now;
    const elapsed = performance.now(); // dall'inizio della navigazione
    real = realNow();
    // il tempo minimo è una rampa (easeInOut leggero) che limita la velocità del progresso mostrato
    const tRamp = min > 0 ? clamp01(elapsed / min) : 1;
    const eased = tRamp < 0.5 ? 2 * tRamp * tRamp : 1 - Math.pow(-2 * tRamp + 2, 2) / 2;
    // «respiro»: anche con la rete lenta il progresso non resta fermo a zero (sale piano fino a ~18 %)
    const creep = 0.18 * (1 - Math.exp(-elapsed / 1800));
    let target = Math.min(Math.max(real, creep), eased);
    if (elapsed >= max) target = 1; // rete lenta: si entra comunque
    // addolcimento esponenziale, sempre monotono
    const k = 1 - Math.pow(0.001, dt / 1000 / 0.35);
    progress = Math.max(progress, progress + (target - progress) * k);
    if (target >= 1 && progress > 0.995) progress = 1;
    for (const cb of subs) cb(progress);
    const el = overlay();
    if (el) {
      el.style.setProperty('--pre', progress.toFixed(4));
      const pct = Math.round(progress * 100);
      if (pct !== lastPct) { lastPct = pct; el.dataset.pct = String(pct); }
    }
    const q = Math.floor(progress * 4) * 25;
    if (q !== announced && q > 0 && q < 100) { announced = q; say(`Caricamento ${q}%`); }
    if (progress >= 1 && phase === 'loading') { phase = 'ready'; resolveReady(); }
  };
  raf = requestAnimationFrame(tick);

  // rete di sicurezza: se la regia del sito non conclude, chiude il kit
  window.setTimeout(() => {
    if (released) return;
    instanceObj.reveal();
    window.setTimeout(() => {
      if (released) return;
      instanceObj.release();
      const el = overlay();
      if (el) el.style.display = 'none';
    }, 1200);
  }, max + 2300);
  return instanceObj;
}

/** Esegue `fn` quando il sito inizia ad apparire (fine del loading). Subito se è già successo o se non c'è loading. */
export function onReveal(fn: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const st = document.documentElement.dataset.intro;
  if (st !== 'loading') { const t = window.setTimeout(fn, 0); return () => window.clearTimeout(t); }
  const h = () => fn();
  window.addEventListener('lab:reveal', h, { once: true });
  return () => window.removeEventListener('lab:reveal', h);
}

/** Come onReveal, ma come promessa. */
export function whenRevealed(): Promise<void> {
  return new Promise((res) => { onReveal(res); });
}
