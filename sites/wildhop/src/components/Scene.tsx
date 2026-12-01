'use client';

import { useCallback, useEffect, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { Bloom, EffectComposer, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import type { Quality } from '@/lib/fx';
import { BeerCan } from './BeerCan';
import { CameraRig } from './CameraRig';
import { Ingredients } from './Ingredients';
import { Lighting } from './Lighting';
import { LiquidWave } from './LiquidWave';
import { ParticleSystem } from './ParticleSystem';

// Precompila gli shader di tutta la scena prima di mostrare l'esperienza: niente scatti al primo passaggio.
function Precompile({ armed, onDone }: { armed: boolean; onDone: () => void }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    if (!armed) return;
    let alive = true;
    const hidden: { visible: boolean; o: { visible: boolean } }[] = [];
    scene.traverse((o) => {
      hidden.push({ visible: o.visible, o });
      o.visible = true;
    });
    const restore = () => hidden.forEach((h) => (h.o.visible = h.visible));
    gl.compileAsync(scene, camera)
      .catch(() => undefined)
      .then(() => {
        restore();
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
  const [canReady, setCanReady] = useState(false);
  // riferimento stabile: un cambio di DPR non deve far rigenerare texture e geometrie della lattina
  const onCanReady = useCallback(() => setCanReady(true), []);

  return (
    <Canvas
      className="!absolute inset-0"
      style={{ pointerEvents: 'none' }}
      dpr={Math.min(dpr, typeof window === 'undefined' ? 1 : window.devicePixelRatio)}
      gl={{ antialias: !quality.bloom, alpha: true, powerPreference: 'high-performance', stencil: false }}
      camera={{ fov: 38, near: 0.05, far: 80, position: [0, 0, 9] }}
      onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
    >
      {/* rendering adattivo: se il frame rate scende si riduce la densità di pixel */}
      <PerformanceMonitor
        onDecline={() => setDpr((d) => Math.max(quality.dpr[0], d - 0.25))}
        onIncline={() => setDpr((d) => Math.min(quality.dpr[1], d + 0.25))}
      />
      <CameraRig quality={quality} />
      <Lighting quality={quality} />
      <LiquidWave quality={quality} />
      <Ingredients quality={quality} />
      <ParticleSystem quality={quality} />
      <BeerCan quality={quality} onReady={onCanReady} />
      <Precompile armed={canReady} onDone={onReady} />
      {quality.bloom && (
        <EffectComposer multisampling={4} enableNormalPass={false}>
          <Bloom mipmapBlur intensity={0.75} luminanceThreshold={1.0} luminanceSmoothing={0.25} radius={0.72} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
