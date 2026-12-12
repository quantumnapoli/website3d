// FREQUENZA — finale: una sola onda attraversa lo schermo e lascia dietro di sé il logo.
// Il wordmark viene disegnato su un canvas 2D con il font del titolo e campionato per colonne: ogni tratto
// verticale pieno diventa una barra istanziata (centro e semialtezza). Nel vertex shader ogni barra parte
// come punto sulla cresta dell'onda e, quando il fronte l'ha superata, va al suo posto e prende la sua
// altezza. Le colonne ai lati del logo esistono solo per l'onda: dopo il passaggio si spengono.
// Modulo caricato con import() quando il finale si avvicina.
import * as THREE from 'three';
import { PALETTE } from './shaders/matter.glsl.js';

const COLS = 132;
const SIDE = 26;

async function sampleWordmark() {
  const FS = 200, H = 260;
  if (document.fonts && document.fonts.load) await document.fonts.load(`900 ${FS}px Unbounded`);
  const c = document.createElement('canvas');
  let x = c.getContext('2d', { willReadFrequently: true });
  x.font = `900 ${FS}px Unbounded`;
  const W = Math.ceil(x.measureText('FREQUENZA').width + 8);
  c.width = W; c.height = H;
  x = c.getContext('2d', { willReadFrequently: true });
  x.font = `900 ${FS}px Unbounded`; x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
  x.fillText('FREQUENZA', 4, 200);
  const img = x.getImageData(0, 0, W, H).data;
  const pitch = W / COLS;
  const runs = [];
  let top = H, bot = 0;
  for (let i = 0; i < COLS; i++) {
    const cx = Math.floor((i + 0.5) * pitch);
    let on = false, y0 = 0;
    for (let y = 0; y <= H; y++) {
      const a = y < H ? img[(y * W + cx) * 4 + 3] : 0;
      if (a > 127 && !on) { on = true; y0 = y; }
      else if (a <= 127 && on) { on = false; runs.push([i, y0, y]); top = Math.min(top, y0); bot = Math.max(bot, y); }
    }
  }
  const hh = Math.max(1, bot - top);
  return { runs: runs.map(([i, a, b]) => [i, (a - top) / hh, (b - top) / hh]), aspect: W / hh };
}

const VERT = /* glsl */ `
uniform float uForm;
uniform float uTime;
uniform float uPitch;
uniform float uSpan;
uniform float uAmp;
uniform float uLine;
attribute vec4 aBar;
varying float vGlow;
varying float vVis;
void main(){
  float u = aBar.x / uSpan * .5 + .5;
  float xf = mix(-.18, 1.3, uForm);
  float dx = u - xf;
  // il pacchetto: una sola onda, un ciclo e mezzo dentro un inviluppo gaussiano
  float pulse = exp(-dx * dx * 70.);
  float wave = uAmp * pulse * sin(dx * 30. - .6);
  float formed = smoothstep(0., .16, -dx - .02);
  formed = formed * formed * (3. - 2. * formed);
  // rimbalzo leggero all'arrivo, come una barra di livello che si assesta
  float spring = 1. + .28 * sin(clamp((-dx - .02) / .16, 0., 1.) * 3.14159) * (1. - formed);
  float isLogo = step(.0001, aBar.z);
  float yc = mix(wave, aBar.y, formed * isLogo);
  // la linea piatta del silenzio: si stende dal centro e l'onda la consuma passando
  float line = step(abs(u - .5) * 2., uLine * 1.02) * step(0., dx) * step(.0001, uLine);
  float onWave = smoothstep(.02, .2, pulse);
  float hh = mix(mix(.0011, .004, onWave), aBar.z * spring, formed * isLogo);
  float vis = max(max(onWave, formed * isLogo), line * .55);
  vec3 p = vec3(aBar.x + position.x * uPitch * mix(1.02, .64, max(onWave, formed)), yc + position.y * 2. * hh, 0.);
  vVis = vis;
  vGlow = pulse * (1. - formed * .8);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p * step(.001, vis), 1.);
}`;
const FRAG = /* glsl */ `
uniform float uFade;
varying float vGlow;
varying float vVis;
${PALETTE}
void main(){
  vec3 col = C_SILVER * 1.25 + (vec3(2.2) + C_UV * 3. + C_MAG * .8) * vGlow;
  gl_FragColor = vec4(col * vVis * uFade, 1.);
}`;

export async function createLogo() {
  const { runs, aspect } = await sampleWordmark();
  const pitch = 1 / COLS;
  const height = 1 / aspect;
  const bars = [];
  const filled = new Set();
  for (const [i, a, b] of runs) { filled.add(i); bars.push([(i + 0.5) * pitch - 0.5, (0.5 - (a + b) / 2) * height, ((b - a) / 2) * height, Math.random()]); }
  // colonne vuote tra le lettere: servono solo alla linea e all'onda
  for (let i = 0; i < COLS; i++) if (!filled.has(i)) bars.push([(i + 0.5) * pitch - 0.5, 0, 0, 0]);
  for (let i = 1; i <= SIDE; i++) { bars.push([-0.5 - (i - 0.5) * pitch, 0, 0, 0]); bars.push([0.5 + (i - 0.5) * pitch, 0, 0, 0]); }
  const data = new Float32Array(bars.length * 4);
  bars.forEach((b, i) => data.set(b, i * 4));

  const geo = new THREE.PlaneGeometry(1, 1);
  geo.setAttribute('aBar', new THREE.InstancedBufferAttribute(data, 4));
  const U = { uForm: { value: 0 }, uLine: { value: 0 }, uTime: { value: 0 }, uPitch: { value: pitch }, uSpan: { value: 0.5 + SIDE * pitch }, uAmp: { value: height * 1.5 }, uFade: { value: 1 } };
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: U, side: THREE.DoubleSide, depthTest: false, depthWrite: false });
  const mesh = new THREE.InstancedMesh(geo, mat, bars.length);
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.renderOrder = 5;
  return {
    mesh, uniforms: U, bars: bars.length, runs: runs.length, aspect,
    /** Adatta il logo alla larghezza visibile: frac è la frazione dello schermo occupata dal wordmark. */
    fit(camera, distance, frac) {
      const h = 2 * distance * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
      const w = h * camera.aspect;
      mesh.scale.setScalar(w * frac);
      U.uSpan.value = Math.min(0.5 + SIDE * pitch, 0.5 / frac + pitch * 2);
    },
    dispose() { geo.dispose(); mat.dispose(); },
  };
}
