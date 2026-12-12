// FREQUENZA — finale: una sola onda attraversa lo schermo e lascia dietro di sé il logo.
// Il wordmark viene disegnato su un canvas 2D con il font del titolo e campionato per colonne: ogni tratto
// verticale pieno diventa una barra istanziata (centro e semialtezza). Nel vertex shader ogni barra parte
// come punto sulla cresta dell'onda e, quando il fronte l'ha superata, va al suo posto e prende la sua
// altezza. Le colonne ai lati del logo esistono solo per l'onda: dopo il passaggio si spengono.
// Sugli schermi stretti le colonne sono meno e assegnate lettera per lettera (colsFor), e sotto i 7 pixel di
// passo barre e vuoti si allineano ai pixel del buffer: il marchio resta leggibile anche a 320 px.
// Modulo caricato con import() quando il finale si avvicina.
import * as THREE from 'three';
import { PALETTE } from './shaders/matter.glsl.js';

/** Colonne del wordmark a piena larghezza (desktop). Sugli schermi stretti ne servono meno, più larghe: vedi colsFor(). */
export const FULL_COLS = 132;
const WORD = 'FREQUENZA';
const FS = 200, H = 260;

/**
 * Quante colonne dare al wordmark perché ogni barra resti distinguibile: circa 4,2 px CSS per colonna,
 * mai meno di 71 (sette per lettera più un vuoto tra una lettera e l'altra).
 */
export const colsFor = (widthPx) => Math.max(71, Math.min(FULL_COLS, Math.round(widthPx / 4.2)));

/**
 * Tratti verticali pieni di una colonna larga da xa a xb (pixel del canvas): [colonna, y0, y1].
 * Una riga conta come piena quando lo è almeno metà della larghezza della colonna.
 */
function columnRuns(img, W, xa, xb, col, runs, ext, tidy = 0) {
  const need = (xb - xa) / 2;
  const list = [];
  let on = false, y0 = 0;
  for (let y = 0; y <= H; y++) {
    let n = 0;
    if (y < H) for (let px = xa; px < xb; px++) if (img[(y * W + px) * 4 + 3] > 127) n++;
    const full = n >= need && n > 0;
    if (full && !on) { on = true; y0 = y; }
    else if (!full && on) {
      on = false;
      // sulle colonne larghe il bordo di un tratto obliquo può accendersi e spegnersi di riga in riga:
      // due tratti separati da meno di tidy pixel sono lo stesso tratto
      const last = list[list.length - 1];
      if (last && y0 - last[1] <= tidy) last[1] = y; else list.push([y0, y]);
    }
  }
  for (const [a, b] of list) {
    if (b - a < tidy) continue;
    runs.push([col, a, b]); ext.top = Math.min(ext.top, a); ext.bot = Math.max(ext.bot, b);
  }
}

async function sampleWordmark(cols) {
  if (document.fonts && document.fonts.load) await document.fonts.load(`900 ${FS}px Unbounded`);
  const c = document.createElement('canvas');
  const pen = () => { const x = c.getContext('2d', { willReadFrequently: true }); x.font = `900 ${FS}px Unbounded`; x.fillStyle = '#fff'; x.textBaseline = 'alphabetic'; return x; };
  const runs = [], ext = { top: H, bot: 0 };
  let width, count;

  if (cols >= FULL_COLS) {
    // piena larghezza: la parola intera, campionata a passo costante
    const W = Math.ceil(pen().measureText(WORD).width + 8);
    c.width = W; c.height = H;
    const x = pen();
    x.fillText(WORD, 4, 200);
    const img = x.getImageData(0, 0, W, H).data;
    const pitch = W / FULL_COLS;
    for (let i = 0; i < FULL_COLS; i++) { const cx = Math.floor((i + 0.5) * pitch); columnRuns(img, W, cx, cx + 1, i, runs, ext); }
    width = W; count = FULL_COLS;
  } else {
    // poche colonne: ogni lettera riceve un numero intero di colonne sul proprio inchiostro e tra due lettere
    // resta sempre una colonna vuota, così la parola si legge lettera per lettera anche a 320 px
    const letters = [...WORD];
    const m = pen();
    const ink = letters.map((ch) => { const b = m.measureText(ch); return { l: b.actualBoundingBoxLeft, w: b.actualBoundingBoxLeft + b.actualBoundingBoxRight }; });
    const total = ink.reduce((s, b) => s + b.w, 0);
    const budget = cols - (letters.length - 1);
    const per = ink.map((b) => Math.max(4, Math.round((b.w / total) * budget)));
    const W = Math.ceil(Math.max(...ink.map((b) => b.w)) + 16);
    c.width = W; c.height = H;
    const x = pen();
    let col = 0;
    letters.forEach((ch, k) => {
      x.clearRect(0, 0, W, H);
      x.fillText(ch, 8 + ink[k].l, 200);
      const img = x.getImageData(0, 0, W, H).data;
      const cw = ink[k].w / per[k];
      for (let i = 0; i < per[k]; i++) {
        const xa = Math.min(W - 1, Math.round(8 + i * cw));
        columnRuns(img, W, xa, Math.min(W, Math.max(xa + 1, Math.round(8 + (i + 1) * cw))), col + i, runs, ext, 4);
      }
      col += per[k] + 1;
    });
    count = col - 1;
    width = count * (total / budget);
  }
  const hh = Math.max(1, ext.bot - ext.top);
  return { runs: runs.map(([i, a, b]) => [i, (a - ext.top) / hh, (b - ext.top) / hh]), aspect: width / hh, cols: count };
}

const VERT = /* glsl */ `
uniform float uForm;
uniform float uTime;
uniform float uPitch;
uniform float uSpan;
uniform float uAmp;
uniform float uLine;
uniform float uResX;
attribute vec4 aBar;
varying float vGlow;
varying float vVis;
varying float vEdge;
varying vec2 vGap;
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
  float shown = max(onWave, formed);
  vec3 p = vec3(aBar.x + position.x * uPitch * mix(1.02, .64, shown), yc + position.y * 2. * hh, 0.);
  vVis = vis;
  vGlow = pulse * (1. - formed * .8);
  vec4 clip = projectionMatrix * modelViewMatrix * vec4(p * step(.001, vis), 1.);
  // Colonne strette (telefoni, risoluzione ridotta): sotto i 7 pixel di passo ogni barra occupa per intero la propria
  // colonna, con i bordi su pixel interi, e il vuoto tra due barre lo scurisce il fragment shader sugli ultimi pixel
  // (vEdge = distanza in pixel dal bordo destro). Senza, barre e vuoti più sottili di un pixel si impastano.
  // Il vuoto si attenua man mano che il passo scende verso i 3 pixel: lì le barre si toccano e le lettere restano piene.
  vec4 ca = projectionMatrix * modelViewMatrix * vec4(aBar.x - .5 * uPitch, yc, 0., 1.);
  vec4 cb = projectionMatrix * modelViewMatrix * vec4(aBar.x + .5 * uPitch, yc, 0., 1.);
  float xa = (ca.x / ca.w * .5 + .5) * uResX;
  float xb = (cb.x / cb.w * .5 + .5) * uResX;
  float stepPx = xb - xa;
  vEdge = 1000.;
  vGap = vec2(0.);
  if (vis > .001 && stepPx < 7.) {
    xa = floor(xa + .5);
    xb = max(xa + 1., floor(xb + .5));
    clip.x = ((position.x < 0. ? xa : xb) / uResX * 2. - 1.) * clip.w;
    vEdge = position.x < 0. ? xb - xa : 0.;
    vGap = vec2(floor(max(1., stepPx * .3) * shown + .5), smoothstep(3.2, 4.2, stepPx));
  }
  gl_Position = clip;
}`;
const FRAG = /* glsl */ `
uniform float uFade;
varying float vGlow;
varying float vVis;
varying float vEdge;
varying vec2 vGap;
${PALETTE}
void main(){
  vec3 col = C_SILVER * 1.25 + (vec3(2.2) + C_UV * 3. + C_MAG * .8) * vGlow;
  // vuoto tra le barre sulle colonne strette: gli ultimi vGap.x pixel della colonna, scuriti di vGap.y
  col *= 1. - vGap.y * (1. - step(vGap.x, vEdge));
  gl_FragColor = vec4(col * vVis * uFade, 1.);
}`;

export async function createLogo({ cols = FULL_COLS } = {}) {
  const { runs, aspect, cols: COLS } = await sampleWordmark(cols);
  const pitch = 1 / COLS;
  // colonne ai lati, solo per la linea e per l'onda: un quinto della larghezza del wordmark per parte
  const SIDE = Math.ceil(COLS * 0.2);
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
  const U = { uForm: { value: 0 }, uLine: { value: 0 }, uTime: { value: 0 }, uPitch: { value: pitch }, uSpan: { value: 0.5 + SIDE * pitch }, uAmp: { value: height * 1.5 }, uFade: { value: 1 }, uResX: { value: 1440 } };
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: U, side: THREE.DoubleSide, depthTest: false, depthWrite: false });
  const mesh = new THREE.InstancedMesh(geo, mat, bars.length);
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.renderOrder = 5;
  // larghezza in pixel del buffer in cui il logo viene disegnato (cambia con la risoluzione dinamica)
  mesh.onBeforeRender = (renderer) => { const rt = renderer.getRenderTarget(); U.uResX.value = rt ? rt.width : renderer.domElement.width; };
  return {
    mesh, uniforms: U, bars: bars.length, runs: runs.length, aspect, cols, columns: COLS,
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
