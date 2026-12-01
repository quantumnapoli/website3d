'use client';

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { fx, pointer, type Quality } from '@/lib/fx';
import { FINAL_TIME, cameraDirection } from '@/lib/camera';
import { OUTPUT } from '@/lib/glsl';

// Illuminazione dinamica: ambiente da studio generato da codice (softbox e strip, nessuna HDRI),
// luce chiave solidale alla camera, controluce nei colori del brand che orbitano con lo scroll,
// una luce che segue il puntatore e il fascio che attraversa il metallo nel finale.

const BEAM_FRAG = /* glsl */ `
uniform float uPower;
varying vec2 vUv2;
void main(){
  float across = pow(max(0.0, 1.0 - abs(vUv2.x - 0.5) * 2.0), 2.4);
  float along = smoothstep(0.0, 0.25, vUv2.y) * smoothstep(1.0, 0.75, vUv2.y);
  vec3 col = mix(vec3(1.0, 0.72, 0.1), vec3(1.0, 0.96, 0.84), across);
  gl_FragColor = vec4(col * 1.6, across * along * uPower);
  ${OUTPUT}
}
`;

export function Lighting({ quality }: { quality: Quality }) {
  const scene = useThree((s) => s.scene);
  const key = useRef<THREE.DirectionalLight>(null!);
  const rimA = useRef<THREE.PointLight>(null!);
  const rimB = useRef<THREE.PointLight>(null!);
  const follow = useRef<THREE.PointLight>(null!);
  const sweep = useRef<THREE.PointLight>(null!);
  const core = useRef<THREE.PointLight>(null!);

  const beam = useMemo(() => {
    const D = cameraDirection(FINAL_TIME).clone();
    const X = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), D).normalize();
    const mat = new THREE.ShaderMaterial({
      vertexShader: 'varying vec2 vUv2; void main(){ vUv2 = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: BEAM_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: { uPower: { value: 0 } },
    });
    const geo = new THREE.PlaneGeometry(0.85, 16);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 1;
    // il piano guarda la camera finale ed è inclinato in diagonale
    mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, new THREE.Vector3(0, 1, 0), D));
    mesh.rotateZ(-0.55);
    return { mesh, mat, geo, D, X };
  }, []);

  useEffect(
    () => () => {
      beam.geo.dispose();
      beam.mat.dispose();
    },
    [beam],
  );

  const v = useMemo(() => ({ right: new THREE.Vector3(), up: new THREE.Vector3(), fwd: new THREE.Vector3() }), []);

  useFrame(({ camera }) => {
    camera.matrixWorld.extractBasis(v.right, v.up, v.fwd); // fwd = verso lo spettatore

    // l'ambiente ruota con lo scroll e con il puntatore: i riflessi sul metallo cambiano di continuo
    scene.environmentRotation.y = fx.t * 0.16 + pointer.sx * 0.55;
    scene.environmentRotation.x = pointer.sy * 0.18;
    scene.environmentIntensity = 0.35 + 0.75 * THREE.MathUtils.smoothstep(fx.t, 1.2, 4.6);

    // luce chiave: alta a sinistra dell'obiettivo
    key.current.position.copy(camera.position).addScaledVector(v.right, -3.2).addScaledVector(v.up, 4.2).addScaledVector(v.fwd, 1.5);
    key.current.intensity = 1.0 + 1.7 * THREE.MathUtils.smoothstep(fx.t, 1.5, 4.5);

    // controluce arancione e giallo in orbita
    const a = fx.t * 0.55 + 2.4;
    rimA.current.position.set(Math.sin(a) * 3.4, 1.4, Math.cos(a) * 3.4);
    rimB.current.position.set(Math.sin(a + Math.PI) * 3.6, -0.9, Math.cos(a + Math.PI) * 3.6);
    const warm = 0.6 + 0.4 * Math.sin(fx.t * 1.3);
    rimA.current.intensity = 34 * warm;
    rimB.current.intensity = 26 * (1.2 - warm * 0.5);

    // luce che segue il puntatore
    follow.current.position
      .copy(camera.position)
      .addScaledVector(v.right, pointer.sx * 3.2)
      .addScaledVector(v.up, pointer.sy * 2.4)
      .addScaledVector(v.fwd, -1.2);
    follow.current.intensity = pointer.active ? 10 : 4;

    // nucleo caldo dell'esplosione: illumina i frammenti dall'interno
    core.current.intensity = 42 * fx.explode * (1 - fx.waveOut) + 18 * fx.crack * (1 - fx.explode);

    // fascio finale: attraversa il prodotto da sinistra a destra
    const power = Math.sin(Math.PI * fx.beam);
    const travel = -3.6 + 7.2 * fx.beam;
    sweep.current.position.set(0, 0.25, 0).addScaledVector(beam.X, travel).addScaledVector(beam.D, 2.3);
    sweep.current.intensity = 70 * power;
    beam.mesh.position.set(0, 0, 0).addScaledVector(beam.X, travel * 1.15).addScaledVector(beam.D, -1.6);
    beam.mat.uniforms.uPower.value = power * 0.4;
    beam.mesh.visible = power > 0.002;
  });

  return (
    <>
      <Environment resolution={quality.mobile ? 128 : 256} frames={1} background={false}>
        <color attach="background" args={['#040404']} />
        <Lightformer form="rect" intensity={3.2} color="#fff5e4" position={[0, 7, 1.5]} scale={[9, 5, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={6} color="#ffffff" position={[-6.5, 1, 3]} scale={[1.1, 9, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={3} color="#fff0d2" position={[6.5, 0.5, 2.5]} scale={[2.4, 8, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={7} color="#FF6A00" position={[3.8, 0, -6]} scale={[1.6, 8, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={5} color="#FFD600" position={[-4.6, 1, -5.2]} scale={[1.2, 7, 1]} target={[0, 0, 0]} />
        <Lightformer form="ring" intensity={2.4} color="#fff1cf" position={[0, -6, 3]} scale={3.2} target={[0, 0, 0]} />
        <Lightformer form="circle" intensity={9} color="#ffffff" position={[2.5, 4.5, 6]} scale={0.9} target={[0, 0, 0]} />
      </Environment>
      <directionalLight ref={key} color="#fff1dc" intensity={2.4} />
      <pointLight ref={rimA} color="#FF6A00" intensity={30} distance={14} decay={2} />
      <pointLight ref={rimB} color="#FFD600" intensity={24} distance={14} decay={2} />
      <pointLight ref={follow} color="#fff4e0" intensity={6} distance={12} decay={2} />
      <pointLight ref={sweep} color="#fffaf0" intensity={0} distance={10} decay={2} />
      <pointLight ref={core} color="#FFB01A" intensity={0} distance={9} decay={2} />
      <primitive object={beam.mesh} />
    </>
  );
}
