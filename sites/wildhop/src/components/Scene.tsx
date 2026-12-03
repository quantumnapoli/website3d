'use client';

import { useCallback, useEffect, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useThree } from '@react-three/fiber';
import { shot, type Quality } from '@/lib/fx';
import { SHOT_ASPECT } from '@/lib/camera';
import { COUNT } from '@/lib/flavours';
import { CameraRig } from './CameraRig';
import { Cans } from './Cans';
import { Floor } from './Floor';
import { Lighting } from './Lighting';
import { FrameRateWatch } from './Studio';

// Precompila gli shader di tutta la scena prima di mostrare l'esperienza: niente scatti al primo passaggio.
function Precompile({ armed, onDone }: { armed: boolean; onDone: () => void }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    if (!armed) return;
    let alive = true;
    gl.compileAsync(scene, camera)
      .catch(() => undefined)
      .then(() => {
        if (alive) onDone();
      });
    return () => {
      alive = false;
    };
  }, [armed, gl, scene, camera, onDone]);
  return null;
}

/**
 * Scatti di prodotto: le immagini delle schede del catalogo escono dallo stesso modello 3D.
 * Per ogni lattina si fa avanzare la scena di un frame in posa da catalogo e si copia il canvas
 * (fondo trasparente, ombra compresa) in un'immagine. Tutto avviene in un solo passaggio sincrono,
 * seguito da un frame normale: sullo schermo non si vede nulla.
 */
function Packshots({ armed, onShots }: { armed: boolean; onShots: (urls: string[]) => void }) {
  const gl = useThree((s) => s.gl);
  const advance = useThree((s) => s.advance);
  useEffect(() => {
    if (!armed) return;
    let alive = true;
    const urls: string[] = [];
    const blobs: Promise<Blob | null>[] = [];
    const src = gl.domElement;
    for (let i = 0; i < COUNT; i++) {
      shot.index = i;
      advance(performance.now(), false);
      const sh = Math.round(src.height * shot.crop);
      const sw = Math.round(sh * SHOT_ASPECT);
      const out = document.createElement('canvas');
      out.height = Math.min(1100, sh);
      out.width = Math.round(out.height * SHOT_ASPECT);
      const ctx = out.getContext('2d');
      if (!ctx) continue;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, 0, 0, out.width, out.height);
      blobs.push(new Promise((resolve) => out.toBlob(resolve, 'image/webp', 0.92)));
    }
    shot.index = -1;
    advance(performance.now(), false);
    Promise.all(blobs).then((list) => {
      if (!alive || list.some((b) => !b)) return;
      list.forEach((b) => urls.push(URL.createObjectURL(b as Blob)));
      onShots(urls);
    });
    return () => {
      alive = false;
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [armed, gl, advance, onShots]);
  return null;
}

type Props = {
  quality: Quality;
  /** falso quando il palco è fuori dallo schermo: il rendering si ferma */
  active: boolean;
  /** avanzamento del caricamento: 2 canvas creato, 3 etichette pronte (il 4 è onReady) */
  onProgress: (step: number) => void;
  onReady: () => void;
  onShots: (urls: string[]) => void;
};

export default function Scene({ quality, active, onProgress, onReady, onShots }: Props) {
  const [dpr, setDpr] = useState(quality.dpr[1]);
  const [cansReady, setCansReady] = useState(false);
  const [calm, setCalm] = useState(false);
  // riferimento stabile: un cambio di DPR non deve far ridisegnare le etichette
  const onCansReady = useCallback(() => {
    setCansReady(true);
    onProgress(3);
  }, [onProgress]);
  const onCompiled = useCallback(() => {
    onReady();
    // gli scatti di prodotto servono più in basso: si fanno dopo l'apertura, quando la pagina è tranquilla
    const idle = (cb: () => void) => {
      if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(cb, { timeout: 2500 });
      else cb();
    };
    window.setTimeout(() => idle(() => setCalm(true)), 2200);
  }, [onReady]);

  return (
    <Canvas
      className="stage__scene !absolute inset-0"
      style={{ pointerEvents: 'none' }}
      frameloop={active ? 'always' : 'never'}
      dpr={Math.min(dpr, typeof window === 'undefined' ? 1 : window.devicePixelRatio)}
      // curva neutra: i colori del brand restano fedeli
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance', stencil: false, toneMapping: THREE.NeutralToneMapping }}
      camera={{ fov: 10, near: 0.5, far: 500, position: [0, 28, 0] }}
      onCreated={({ gl }) => {
        // sfondo trasparente: il colore piatto è nella pagina, il canvas porta solo lattine e ombre
        gl.setClearColor(0x000000, 0);
        // piani di taglio per materiale: il pavimento e la linea che scambia PINE con DUSK
        gl.localClippingEnabled = true;
        onProgress(2);
      }}
    >
      {/* rendering adattivo: se il frame rate scende si riduce la densità di pixel */}
      <FrameRateWatch
        onDecline={() => setDpr((d) => Math.max(quality.dpr[0], d - 0.25))}
        onIncline={() => setDpr((d) => Math.min(quality.dpr[1], d + 0.25))}
      />
      <CameraRig quality={quality} />
      <Lighting quality={quality} />
      <Floor />
      <Cans quality={quality} onReady={onCansReady} />
      <Precompile armed={cansReady} onDone={onCompiled} />
      <Packshots armed={calm} onShots={onShots} />
    </Canvas>
  );
}
