'use client';
// Componenti React tecnici (senza stile): <ScrollSequence> e <ScrubVideo>.
// Lo stile e la regia (pin, durata, timeline) restano al singolo sito.
import { forwardRef, useEffect, useImperativeHandle, useRef, type CSSProperties } from 'react';
import { FrameSequence, type SequenceOptions } from './sequence';

export type SequenceHandle = {
  setProgress: (p: number) => void;
  setFrame: (i: number) => void;
  get: () => FrameSequence | null;
};

type ScrollSequenceProps = Omit<SequenceOptions, 'onReady' | 'onProgressLoad'> & {
  className?: string;
  style?: CSSProperties;
  /** etichetta accessibile della sequenza (il canvas è decorativo se assente) */
  label?: string;
  /** poster (fotogramma 0) mostrato subito sotto il canvas: è anche l'elemento LCP */
  poster?: string;
  posterAlt?: string;
  /** progresso iniziale (es. 0 hero, 1 per reduced-motion su fotogramma finale) */
  initial?: number;
  onReady?: () => void;
};

/**
 * Canvas a tutto contenitore con sequenza di fotogrammi. Il genitore deve avere dimensioni
 * (es. position:absolute; inset:0). Pilotalo con ref.current.setProgress(p) dentro un ScrollTrigger.
 */
export const ScrollSequence = forwardRef<SequenceHandle, ScrollSequenceProps>(function ScrollSequence(
  { className, style, label, poster, posterAlt = '', initial = 0, onReady, ...opts },
  ref,
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const seqRef = useRef<FrameSequence | null>(null);
  const posterRef = useRef<HTMLImageElement>(null);
  const pending = useRef<number>(initial);

  useImperativeHandle(ref, () => ({
    setProgress: (p) => { pending.current = p; seqRef.current?.setProgress(p); },
    setFrame: (i) => seqRef.current?.setFrame(i),
    get: () => seqRef.current,
  }));

  useEffect(() => {
    const canvas = canvasRef.current!;
    const seq = new FrameSequence(canvas, {
      ...opts,
      onReady: () => {
        seq.setProgress(pending.current);
        // il poster resta sotto finché il primo disegno è avvenuto
        requestAnimationFrame(() => posterRef.current?.setAttribute('data-hidden', 'true'));
        onReady?.();
      },
    });
    seqRef.current = seq;
    (window.__lab ??= { sequences: [] } as never).sequences?.push(seq);
    seq.load().catch((e) => console.warn(e));
    return () => seq.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opts.base, opts.variant]);

  const fill: CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%' };
  return (
    <div className={className} style={{ position: 'relative', overflow: 'hidden', ...style }}>
      {poster && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={posterRef}
          src={poster}
          alt={posterAlt}
          fetchPriority="high"
          decoding="async"
          style={{ ...fill, objectFit: opts.fit === 'contain' ? 'contain' : 'cover', objectPosition: `${(opts.focus?.[0] ?? 0.5) * 100}% ${(opts.focus?.[1] ?? 0.5) * 100}%` }}
          data-sequence-poster=""
        />
      )}
      <canvas ref={canvasRef} style={fill} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} />
    </div>
  );
});

type ScrubVideoProps = {
  src: string;
  poster?: string;
  className?: string;
  style?: CSSProperties;
  label?: string;
};

export type ScrubVideoHandle = { setProgress: (p: number) => void; el: () => HTMLVideoElement | null };

/**
 * Video (codificato all-intra con make-scrub.sh) pilotato dallo scroll: un solo seek per frame,
 * mai durante un seek in corso.
 */
export const ScrubVideo = forwardRef<ScrubVideoHandle, ScrubVideoProps>(function ScrubVideo({ src, poster, className, style, label }, ref) {
  const v = useRef<HTMLVideoElement>(null);
  const want = useRef(0);
  const raf = useRef(0);
  useImperativeHandle(ref, () => ({
    el: () => v.current,
    setProgress: (p) => {
      want.current = Math.min(1, Math.max(0, p));
      if (raf.current) return;
      raf.current = requestAnimationFrame(function step() {
        raf.current = 0;
        const el = v.current;
        if (!el || !el.duration || el.seeking) { if (el && el.seeking) raf.current = requestAnimationFrame(step); return; }
        const t = want.current * (el.duration - 0.05);
        if (Math.abs(el.currentTime - t) > 0.02) el.currentTime = t;
      });
    },
  }));
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  return (
    <video
      ref={v}
      className={className}
      style={style}
      src={src}
      poster={poster}
      muted
      playsInline
      preload="auto"
      aria-label={label}
      aria-hidden={label ? undefined : true}
      disablePictureInPicture
    />
  );
});
