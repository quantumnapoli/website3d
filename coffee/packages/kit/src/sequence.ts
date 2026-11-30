// FrameSequence — disegna su <canvas> una sequenza di fotogrammi (WebP) estratti da un video CGI,
// pilotata da un valore di progresso 0..1 (tipicamente lo scroll via GSAP ScrollTrigger).
//
// Struttura attesa (creata da coffee/scripts/make-seq.sh):
//   public/seq/<nome>/desktop/manifest.json  { count, fps, width, height, ext, pad, poster }
//   public/seq/<nome>/desktop/0001.webp ...
//   public/seq/<nome>/mobile/...              (opzionale: crop/video verticale)
//
// Caricamento progressivo: prima il fotogramma 0 (ready), poi passate a passo decrescente
// (ogni 16°, 8°, 4°, 2°, 1°) così la sequenza è scrubbabile quasi subito e si raffina.
// Se il fotogramma richiesto non è ancora arrivato si disegna il più vicino già caricato.

export type SequenceManifest = {
  count: number;
  fps: number;
  width: number;
  height: number;
  ext: string;
  pad: number;
  poster?: string;
};

export type SequenceOptions = {
  /** cartella base, es. "/seq/hero" (senza variante) */
  base: string;
  /** 'cover' riempie il canvas ritagliando, 'contain' mostra tutto il fotogramma */
  fit?: 'cover' | 'contain';
  /** punto focale per il crop cover, 0..1 (default centro) */
  focus?: [number, number];
  /** forza una variante; altrimenti 'mobile' se esiste e il viewport è verticale/stretto */
  variant?: 'desktop' | 'mobile';
  /** limite densità pixel del canvas */
  maxDpr?: number;
  /** richieste di immagini in parallelo */
  concurrency?: number;
  onReady?: (m: SequenceManifest) => void;
  onProgressLoad?: (loaded: number, total: number) => void;
};

const isPortraitSmall = () =>
  typeof window !== 'undefined' && (window.matchMedia('(max-width: 767px)').matches || window.matchMedia('(max-aspect-ratio: 4/5)').matches);

export class FrameSequence {
  readonly canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private opts: Required<Omit<SequenceOptions, 'variant' | 'onReady' | 'onProgressLoad'>> & SequenceOptions;
  manifest: SequenceManifest | null = null;
  variant: 'desktop' | 'mobile' = 'desktop';
  private frames: (HTMLImageElement | null)[] = [];
  private loaded = 0;
  private target = 0;
  private drawn = -1;
  private raf = 0;
  private dirty = true;
  private destroyed = false;
  private ro?: ResizeObserver;
  private queue: number[] = [];
  private inflight = 0;
  /** primo passaggio (fotogramma 0 + ogni 16°): quando è completo la sequenza è già scrubbabile */
  private warm = new Set<number>();
  private warmLoaded = 0;

  constructor(canvas: HTMLCanvasElement, options: SequenceOptions) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Canvas 2D non disponibile');
    this.ctx = ctx;
    this.opts = { fit: 'cover', focus: [0.5, 0.5], maxDpr: 1.5, concurrency: 6, ...options };
    canvas.dataset.sequence = 'loading';
    canvas.dataset.frame = '-1';
  }

  async load(): Promise<void> {
    const { base } = this.opts;
    let variant: 'desktop' | 'mobile' = this.opts.variant ?? (isPortraitSmall() ? 'mobile' : 'desktop');
    let manifest = await this.fetchManifest(`${base}/${variant}/manifest.json`);
    if (!manifest && variant === 'mobile') {
      variant = 'desktop';
      manifest = await this.fetchManifest(`${base}/${variant}/manifest.json`);
    }
    if (!manifest) {
      this.canvas.dataset.sequence = 'error';
      this.emit();
      throw new Error(`manifest mancante: ${base}`);
    }
    if (this.destroyed) return;
    this.variant = variant;
    this.manifest = manifest;
    this.canvas.dataset.variant = variant;
    this.frames = new Array(manifest.count).fill(null);
    for (let i = 0; i < manifest.count; i += 16) this.warm.add(i);
    this.warm.add(manifest.count - 1);
    this.emit();
    this.resize();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(this.canvas);

    await this.loadFrame(0);
    if (this.destroyed) return;
    this.canvas.dataset.sequence = 'ready';
    this.opts.onReady?.(manifest);
    this.dirty = true;
    this.schedule();

    // ordine progressivo a passo decrescente
    const seen = new Set<number>([0]);
    for (const step of [16, 8, 4, 2, 1]) {
      for (let i = 0; i < manifest.count; i += step) if (!seen.has(i)) { seen.add(i); this.queue.push(i); }
    }
    if (!seen.has(manifest.count - 1)) this.queue.unshift(manifest.count - 1);
    this.pump();
  }

  /** notifica il caricamento (usata dal preloader del Lab): window 'lab:seq' */
  private emit() {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(new CustomEvent('lab:seq', {
      detail: { canvas: this.canvas, state: this.canvas.dataset.sequence, loaded: this.loaded, total: this.manifest?.count ?? 0, warmLoaded: this.warmLoaded, warmTotal: this.warm.size },
    }));
  }

  private async fetchManifest(url: string): Promise<SequenceManifest | null> {
    try {
      const r = await fetch(url);
      if (!r.ok) return null;
      return (await r.json()) as SequenceManifest;
    } catch {
      return null;
    }
  }

  private src(i: number) {
    const m = this.manifest!;
    return `${this.opts.base}/${this.variant}/${String(i + 1).padStart(m.pad, '0')}.${m.ext}`;
  }

  private loadFrame(i: number): Promise<void> {
    return new Promise((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (this.destroyed) return resolve();
        this.frames[i] = img;
        this.loaded++;
        if (this.warm.has(i)) this.warmLoaded++;
        this.opts.onProgressLoad?.(this.loaded, this.manifest!.count);
        this.emit();
        if (this.loaded === this.manifest!.count) this.canvas.dataset.sequence = 'complete';
        // un fotogramma nuovo vicino al target può migliorare il disegno attuale
        if (Math.abs(i - this.target) < Math.abs(this.drawn - this.target) || i === this.target) { this.dirty = true; this.schedule(); }
        resolve();
      };
      img.onerror = () => resolve();
      img.src = this.src(i);
    });
  }

  private pump() {
    while (!this.destroyed && this.inflight < this.opts.concurrency && this.queue.length) {
      const i = this.queue.shift()!;
      this.inflight++;
      this.loadFrame(i).then(() => { this.inflight--; this.pump(); });
    }
  }

  /** progresso 0..1 */
  setProgress(p: number) {
    if (!this.manifest) return;
    const t = Math.round(Math.min(1, Math.max(0, p)) * (this.manifest.count - 1));
    if (t !== this.target) { this.target = t; this.dirty = true; this.schedule(); }
  }

  /** indice di fotogramma diretto */
  setFrame(i: number) {
    if (!this.manifest) return;
    this.setProgress(i / (this.manifest.count - 1));
  }

  get frameCount() { return this.manifest?.count ?? 0; }

  private nearestLoaded(t: number): number {
    if (this.frames[t]) return t;
    for (let d = 1; d < this.frames.length; d++) {
      if (this.frames[t - d]) return t - d;
      if (this.frames[t + d]) return t + d;
    }
    return -1;
  }

  private schedule() {
    if (this.raf || this.destroyed) return;
    this.raf = requestAnimationFrame(() => { this.raf = 0; this.draw(); });
  }

  private resize() {
    const r = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, this.opts.maxDpr);
    const m = this.manifest;
    // inutile superare la risoluzione dei fotogrammi
    let w = Math.max(1, Math.round(r.width * dpr));
    let h = Math.max(1, Math.round(r.height * dpr));
    if (m) {
      const scale = Math.min(1, Math.max(m.width / w, m.height / h) * 1.15);
      if (scale < 1) { w = Math.round(w * scale); h = Math.round(h * scale); }
    }
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
      this.dirty = true;
      this.drawn = -1;
      this.schedule();
    }
  }

  private draw() {
    if (!this.dirty || !this.manifest) return;
    const i = this.nearestLoaded(this.target);
    if (i < 0) return;
    if (i === this.drawn) return; // già a schermo (resize azzera drawn)
    const img = this.frames[i]!;
    const { width: cw, height: ch } = this.canvas;
    const iw = img.naturalWidth, ih = img.naturalHeight;
    const s = this.opts.fit === 'cover' ? Math.max(cw / iw, ch / ih) : Math.min(cw / iw, ch / ih);
    const dw = iw * s, dh = ih * s;
    const [fx, fy] = this.opts.focus;
    const dx = (cw - dw) * fx, dy = (ch - dh) * fy;
    if (this.opts.fit === 'contain') { this.ctx.fillStyle = '#000'; this.ctx.fillRect(0, 0, cw, ch); }
    this.ctx.drawImage(img, dx, dy, dw, dh);
    this.drawn = i;
    this.dirty = i !== this.target; // se abbiamo disegnato un vicino, ridisegneremo all'arrivo del giusto
    this.canvas.dataset.frame = String(i);
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    this.ro?.disconnect();
    this.queue = [];
    this.frames = [];
  }
}
