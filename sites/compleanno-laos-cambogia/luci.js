// Studio fotografico: riflessi, luce principale, controluce e ombra a terra.
import { THREE } from './_shared/engine/core.js';

export function light(renderer, scene) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const room = new THREE.Scene();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 p; void main(){
      vec3 c = mix(vec3(.05,.045,.04), vec3(.3,.25,.2), smoothstep(-.25, .0, p.y));
      c = mix(c, vec3(.62,.6,.56), smoothstep(.02, .9, p.y)); gl_FragColor = vec4(c, 1.); }`,
  }));
  room.add(dome);
  [[9, 0, 11, 2, 9, 3.2], [7, -10, 5, 6, 1.6, 9, 5], [6, 10, 4, 5, 1.2, 8, 4.5], [5, 9, 3, -8, 5, 5, 2.2], [4, -9, 2, -7, 3, 6, 2]].forEach((a) => {
    const [, x, y, z, w, h, k = h] = a;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k * 0.97), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0.5, 0); room.add(m);
  });
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(room, 0.015).texture;
  scene.environmentIntensity = 0.85;

  const key = new THREE.DirectionalLight(0xfff0d8, 2.6);
  key.position.set(4, 9, 5); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 7; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.025;
  Object.assign(key.shadow.camera, { left: -4.5, right: 4.5, top: 7, bottom: -4, near: 1, far: 26 });
  // controluce: due lame dietro, che disegnano i contorni
  const rimA = new THREE.DirectionalLight(0xffb36b, 1.5); rimA.position.set(-6, 4, -7);
  const rimB = new THREE.DirectionalLight(0x9fd8ff, 1.2); rimB.position.set(7, 3, -6);
  scene.add(key, key.target, rimA, rimB);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.3 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  return { key, rimA, rimB, floor };
}
