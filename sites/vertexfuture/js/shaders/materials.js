// Materiali procedurali condivisi (riusati da tutte le istanze) e mappa d'ambiente generata in codice.
import * as THREE from 'three';
import { patchBuild } from './build.js';

/** Ambiente per i riflessi: un "cielo" a gradiente con strisce luminose da studio, convertito in PMREM. */
export function createEnvironment(renderer) {
  const scene = new THREE.Scene();
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(50, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {},
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `varying vec3 vP; void main(){
        float h = normalize(vP).y;
        vec3 c = mix(vec3(0.08,0.085,0.095), vec3(0.55,0.58,0.62), smoothstep(-0.15, 0.45, h));
        c = mix(c, vec3(1.0,1.0,1.0), smoothstep(0.7, 1.0, h));
        c += vec3(0.75,0.6,0.5) * smoothstep(0.12, 0.0, abs(h - 0.03)) * 0.6;
        gl_FragColor = vec4(c, 1.0); }`,
    }),
  );
  scene.add(sky);
  const stripMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (let i = 0; i < 12; i++) {
    const tall = i % 3 === 0;
    const s = new THREE.Mesh(new THREE.PlaneGeometry(tall ? 3 : 26, tall ? 26 : 1.8), stripMat);
    const a = (i / 12) * Math.PI * 2;
    s.position.set(Math.cos(a) * 30, 6 + (i % 4) * 7, Math.sin(a) * 30);
    s.lookAt(0, 0, 0);
    scene.add(s);
  }
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(scene, 0.02);
  pm.dispose();
  scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  return rt.texture;
}

export function createMaterials(env) {
  const std = (o) => new THREE.MeshStandardMaterial({ envMap: env, ...o });
  const m = {
    concrete: patchBuild(std({ color: 0x9c9d99, roughness: 0.86, metalness: 0.0, envMapIntensity: 0.4 }), { dissolve: true }),
    concreteLight: patchBuild(std({ color: 0xcfcdc6, roughness: 0.78, metalness: 0.0, envMapIntensity: 0.5 }), { dissolve: true }),
    steel: patchBuild(std({ color: 0x8a929c, roughness: 0.34, metalness: 0.88, envMapIntensity: 1.1 }), { dissolve: true }),
    steelDark: patchBuild(std({ color: 0x2b3037, roughness: 0.42, metalness: 0.82, envMapIntensity: 1.0 }), { dissolve: true }),
    glass: patchBuild(std({ color: 0x1a222c, roughness: 0.06, metalness: 0.92, envMapIntensity: 1.35 }), { windows: 'facade', dissolve: true, glow: false }),
    accent: patchBuild(std({ color: 0xe8541f, roughness: 0.55, metalness: 0.35, emissive: 0xff5a1f, emissiveIntensity: 0.06, envMapIntensity: 0.6 }), { dissolve: true }),
    city: patchBuild(std({ color: 0xb4b6b4, roughness: 0.72, metalness: 0.08, envMapIntensity: 0.55 }), { windows: 'city', dissolve: true }),
    cityGlass: patchBuild(std({ color: 0x27303a, roughness: 0.12, metalness: 0.85, envMapIntensity: 1.2 }), { windows: 'city', dissolve: true }),
  };
  return m;
}
