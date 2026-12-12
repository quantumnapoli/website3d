// FREQUENZA — anello dei sedici passi: il giro della partitura attorno alla materia.
// Sedici tacche istanziate su una circonferenza; ogni tacca si alza e si accende secondo il livello che la
// regia le assegna (colpi della partitura in Rhythm, eventi registrati nel ciclo nel sintetizzatore).
import * as THREE from 'three';
import { PALETTE } from './shaders/matter.glsl.js';

const VERT = /* glsl */ `
uniform float uLv[16];
uniform float uOn;
attribute float aStep;
varying float vLv;
varying float vY;
void main(){
  float lv = uLv[int(aStep + .5)];
  vLv = lv;
  vec3 p = position;
  vY = p.y;
  // la tacca cresce in altezza (lungo l'asse dell'anello) e un poco in spessore col suo livello
  p.y *= 1. + lv * 9.;
  p.z *= 1. + lv * 1.5;
  vec4 w = modelMatrix * instanceMatrix * vec4(p * mix(.2, 1., uOn), 1.);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FRAG = /* glsl */ `
uniform float uOn;
uniform float uFade;
varying float vLv;
${PALETTE}
void main(){
  vec3 col = C_SILVER * .34 + (C_MAG * 2.6 + C_UV * 1.6 + vec3(1.2)) * smoothstep(.12, 1., vLv);
  gl_FragColor = vec4(col * uOn * uFade, 1.);
}`;

export function createRing({ radius = 1.72, fade }) {
  const arc = (Math.PI * 2 * radius) / 16;
  const geo = new THREE.BoxGeometry(arc * 0.8, 0.014, 0.05);
  const steps = new Float32Array(16);
  for (let i = 0; i < 16; i++) steps[i] = i;
  geo.setAttribute('aStep', new THREE.InstancedBufferAttribute(steps, 1));
  const U = { uLv: { value: new Float32Array(16) }, uOn: { value: 0 }, uFade: fade };
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: U });
  const mesh = new THREE.InstancedMesh(geo, mat, 16);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  for (let i = 0; i < 16; i++) {
    // il passo 0 è davanti alla camera, il giro procede in senso orario visto dall'alto
    const a = Math.PI / 2 - (i / 16) * Math.PI * 2;
    p.set(Math.cos(a) * radius, 0, Math.sin(a) * radius);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a + Math.PI / 2);
    m.compose(p, q, s);
    mesh.setMatrixAt(i, m);
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.frustumCulled = false;

  // linea continua sottile: il "binario" su cui stanno i passi
  const rail = new THREE.Mesh(
    new THREE.TorusGeometry(radius - 0.07, 0.0035, 5, 160),
    new THREE.ShaderMaterial({
      uniforms: U,
      vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'uniform float uOn; uniform float uFade; void main(){ gl_FragColor = vec4(vec3(.584, .604, .672) * .5 * uOn * uFade, 1.); }',
    }),
  );
  rail.rotation.x = Math.PI / 2;
  rail.frustumCulled = false;

  const group = new THREE.Group();
  group.add(mesh, rail);
  group.rotation.set(0.3, 0, -0.16);
  group.visible = false;
  return {
    group, uniforms: U, levels: U.uLv.value,
    dispose() { geo.dispose(); mat.dispose(); rail.geometry.dispose(); rail.material.dispose(); },
  };
}
