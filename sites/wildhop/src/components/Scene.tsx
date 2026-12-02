'use client';

import { useCallback, useEffect, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import type { Quality } from '@/lib/fx';
import { CameraRig } from './CameraRig';
import { Cans } from './Cans';
import { Floor } from './Floor';
import { Lighting } from './Lighting';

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

type Props = { quality: Quality; onReady: () => void };

export default function Scene({ quality, onReady }: Props) {
  const [dpr, setDpr] = useState(quality.dpr[1]);
  const [cansReady, setCansReady] = useState(false);
  // riferimento stabile: un cambio di DPR non deve far ridisegnare le etichette
  const onCansReady = useCallback(() => setCansReady(true), []);

  return (
    <Canvas
      className="!absolute inset-0"
      style={{ pointerEvents: 'none' }}
      dpr={Math.min(dpr, typeof window === 'undefined' ? 1 : window.devicePixelRatio)}
      // curva neutra: i colori del brand restano fedeli
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance', stencil: false, toneMapping: THREE.NeutralToneMapping }}
      camera={{ fov: 10, near: 0.5, far: 500, position: [0, 28, 0] }}
      onCreated={({ gl }) => {
        // sfondo trasparente: il colore piatto è nella pagina, il canvas porta solo lattine e ombre
        gl.setClearColor(0x000000, 0);
      }}
    >
      {/* rendering adattivo: se il frame rate scende si riduce la densità di pixel */}
      <PerformanceMonitor
        onDecline={() => setDpr((d) => Math.max(quality.dpr[0], d - 0.25))}
        onIncline={() => setDpr((d) => Math.min(quality.dpr[1], d + 0.25))}
      />
      <CameraRig quality={quality} />
      <Lighting quality={quality} />
      <Floor />
      <Cans quality={quality} onReady={onCansReady} />
      <Precompile armed={cansReady} onDone={onReady} />
    </Canvas>
  );
}
