// Rendering: renderer, scena, camera, cielo procedurale, luci e nebbia.
import * as THREE from 'three';
import { createStage } from '../_shared/engine/core.js';

export function createRenderer(profile) {
  const stage = createStage({
    canvas: document.getElementById('gl'),
    fov: 30, near: 0.1, far: 3200,
    cameraPosition: [0, 14, 44],
    clearColor: 0x080a0d, clearAlpha: 1,
    exposure: 1.0,
    dprMax: profile.dprMax,
  });
  const { renderer, scene, camera } = stage;
  renderer.shadowMap.enabled = profile.shadows;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.info.autoReset = true;

  scene.fog = new THREE.FogExp2(0x080a0d, 0.006);
  scene.background = null;

  // cielo: cupola che segue la camera, gradiente verticale + bagliore all'orizzonte nella direzione del sole
  const skyU = {
    uTop: { value: new THREE.Color('#080A0D') },
    uHorizon: { value: new THREE.Color('#0B0D11') },
    uGlowColor: { value: new THREE.Color('#ff9a66') },
    uGlow: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.6, 0.15, -0.8).normalize() },
  };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(1500, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uGlowColor; uniform float uGlow; uniform vec3 uSunDir; varying vec3 vD;
        void main(){
          float h = vD.y;
          vec3 c = mix(uHorizon, uTop, smoothstep(-0.05, 0.55, h));
          float s = max(dot(normalize(vec3(vD.x, 0.0, vD.z)), normalize(vec3(uSunDir.x, 0.0, uSunDir.z))), 0.0);
          c += uGlowColor * uGlow * pow(s, 6.0) * smoothstep(0.35, 0.0, abs(h - 0.02));
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  );
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  sky.name = 'cielo';
  scene.add(sky);

  // luci
  const hemi = new THREE.HemisphereLight(0xb9c4d2, 0x16181b, 0);
  const sun = new THREE.DirectionalLight(0xfff1e0, 0);
  sun.castShadow = profile.shadows;
  sun.shadow.mapSize.set(profile.shadowSize, profile.shadowSize);
  const sc = sun.shadow.camera;
  sc.left = -320; sc.right = 320; sc.top = 320; sc.bottom = -320; sc.near = 20; sc.far = 1600;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.6;
  scene.add(sun, sun.target);
  const rim = new THREE.DirectionalLight(0x9fb4d0, 0);
  rim.position.set(-200, 120, -260);
  const work = new THREE.PointLight(0xff8a4c, 0, 90, 1.8); // luci di cantiere nello scavo
  work.position.set(0, 14, 0);
  const work2 = new THREE.PointLight(0xffe2c4, 0, 120, 1.6);
  work2.position.set(-30, 20, 30);
  scene.add(hemi, rim, work, work2);

  return { stage, renderer, scene, camera, sky, skyU, lights: { hemi, sun, rim, work, work2 } };
}
