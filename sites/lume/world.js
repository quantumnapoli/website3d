// LUME — scena WebGL (Three.js): campo di carte con spessore (InstancedMesh) e carta protagonista a strati.
// Tutto piatto: shader senza luci dinamiche, colori sRGB passati tali e quali, buio in lontananza al posto della nebbia.
// La carta protagonista vive nello spazio della camera: ogni scena le chiede una posa in pixel (centro, larghezza,
// rotazione) e le pose si fondono ai confini tra una sezione e l'altra, così è sempre lo stesso oggetto che viaggia.
import * as THREE from 'three';

const V3 = THREE.Vector3, Quat = THREE.Quaternion, M4 = THREE.Matrix4;
const DEG = Math.PI / 180;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const span = (v, a, b) => clamp((v - a) / (b - a));
const ease = (t) => t * t * (3 - 2 * t);
const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return new V3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };

// misure in unità mondo (1 unità = 1 mm di una carta vera, spessore esagerato perché si legga)
const CW = 54, CH = 86, CT = 2.4, CR = 3.4;   // carta in piedi nel campo
const RIM = 1.3;                               // larghezza del bordo chiaro della carta protagonista
const ZF = 120;                                // profondità (spazio camera) a cui vive la carta quando è libera
const NERO = '#0a0a09', BIANCO = '#f3efe6';

function roundRect(w, h, r, path = new THREE.Shape()) {
  const x = -w / 2, y = -h / 2;
  path.moveTo(x + r, y);
  path.lineTo(x + w - r, y); path.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  path.lineTo(x + w, y + h - r); path.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  path.lineTo(x + r, y + h); path.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  path.lineTo(x, y + r); path.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return path;
}
function slab(shape, depth, seg) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: seg });
  g.translate(0, 0, -depth / 2);
  return g;
}
/** Interpolazione a tratti con arrivo morbido su ogni chiave: keys = [[t, [valori]], ...] */
function track(keys, t, out) {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1];
  const u = ease(span(t, a[0], b[0]));
  for (let k = 0; k < a[1].length; k++) out[k] = lerp(a[1][k], b[1][k], u);
  return out;
}

// luce unica, solidale alla camera: una faccia rivolta a chi guarda ha il colore pieno, le altre scuriscono poco
const SHADE = `
  float shade(vec3 n) { float l = clamp(dot(normalize(n), normalize(vec3(.35, .55, .75))), 0., 1.); return mix(.76, 1., smoothstep(0., .74, l)); }
`;

export function createWorld({ canvas, isMobile, reduced, COLORS, chosen }) {
  const gsap = window.gsap;
  const byId = Object.fromEntries(COLORS.map((c) => [c.id, c]));
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;
  const scene = new THREE.Scene();
  const FOV = isMobile ? 42 : 32;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 4, 5000);
  let vw = 1, vh = 1, focal = 1;
  function resize() {
    vw = window.innerWidth; vh = window.innerHeight;
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh;
    camera.updateProjectionMatrix();
    focal = vh / 2 / Math.tan((FOV * DEG) / 2);
  }
  resize();

  /* ---------------------------------------------------------------------------------------
     TEXTURE (maschere disegnate su canvas: il colore lo mette lo shader)
     --------------------------------------------------------------------------------------- */
  const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const tex = (c) => { const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };
  function drawMark(g, x, y, s, color) {     // segno Lume in un riquadro s×s
    const k = s / 32;
    g.strokeStyle = color; g.fillStyle = color; g.lineWidth = 2.4 * k;
    g.beginPath(); g.arc(x + 14 * k, y + 18 * k, 9.5 * k, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(x + 21.5 * k, y + 10.5 * k, 5 * k, 0, Math.PI * 2); g.fill();
  }
  const cMask = mkCanvas(128, 204), cFront = mkCanvas(1024, 643), cBack = mkCanvas(1024, 643), cCount = mkCanvas(320, 510);
  const tMask = tex(cMask), tFront = tex(cFront), tBack = tex(cBack), tCount = tex(cCount);
  function drawTextures(count = 100) {
    let g = cMask.getContext('2d');             // carte del campo: R = chip, G = segno
    g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, 128, 204);
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = '#f00'; g.beginPath(); g.roundRect(51, 35, 26, 35, 5); g.fill();
    drawMark(g, 97, 12, 19, '#0f0');

    g = cFront.getContext('2d');                // fronte della protagonista: R = incisioni
    g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 643);
    drawMark(g, 66, 56, 66, '#f00');
    g.fillStyle = '#f00'; g.textBaseline = 'alphabetic';
    g.font = '400 66px "Instrument Serif", serif'; g.fillText('Lume', 148, 110);
    g.font = '500 31px "Geist Mono", monospace';
    try { g.letterSpacing = '4.4px'; } catch (e) { /* non supportato: resta la spaziatura normale */ }
    g.fillText('NOME COGNOME', 66, 590);
    try { g.letterSpacing = '0px'; } catch (e) { /* idem */ }

    g = cBack.getContext('2d');                 // retro: R = banda nera, G = scritte
    g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 643);
    g.fillStyle = '#f00'; g.fillRect(0, 76, 1024, 115);
    g.fillStyle = '#0f0';
    g.font = '500 50px "Geist Mono", monospace'; g.fillText('0000 0000 0000 0000', 66, 318);
    g.font = '500 28px "Geist Mono", monospace'; g.fillText('SCAD. 00/00', 66, 406); g.fillText('COD. 000', 330, 406);
    g.font = '400 23px "Geist", sans-serif'; g.fillText('Carta dimostrativa, non valida per i pagamenti.', 66, 588);
    drawMark(g, 892, 520, 73, '#0f0');

    g = cCount.getContext('2d');                // contatore inciso sulla carta dell'apertura
    g.fillStyle = '#000'; g.fillRect(0, 0, 320, 510);
    g.fillStyle = '#f00'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '400 132px "Instrument Serif", serif'; g.fillText(String(count), 160, 262);
    g.textAlign = 'left';
    tMask.needsUpdate = tFront.needsUpdate = tBack.needsUpdate = tCount.needsUpdate = true;
  }
  drawTextures();

  /* ---------------------------------------------------------------------------------------
     CAMPO DI CARTE
     --------------------------------------------------------------------------------------- */
  const ROWS = isMobile ? 5 : 7, PER = isMobile ? 44 : 60, N = ROWS * PER;
  const GAP = 17, ROWX = 110;
  const PICK_ROW = isMobile ? 2 : 3, PICK_K = Math.round(PER * 0.36), PICK = PICK_ROW * PER + PICK_K;
  const sx = new Float32Array(N), sz = new Float32Array(N);
  const aCol = new Float32Array(N * 3), aEdge = new Float32Array(N * 3), aInk = new Float32Array(N);
  // sequenza deterministica di colori a gruppi (come dorsi di libri dello stesso editore)
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let r = 0; r < ROWS; r++) {
    let k = 0, last = -1;
    while (k < PER) {
      let c = Math.floor(rnd() * COLORS.length);
      if (c === last) c = (c + 1) % COLORS.length;
      last = c;
      const len = 2 + Math.floor(rnd() * 5);
      for (let j = 0; j < len && k < PER; j++, k++) {
        const n = r * PER + k, col = COLORS[c];
        sx[n] = (r - PICK_ROW) * ROWX;
        sz[n] = (k - (PER - 1) / 2) * GAP + (r % 2 ? GAP * 0.5 : 0);
        rgb(col.hex).toArray(aCol, n * 3); rgb(col.edge).toArray(aEdge, n * 3);
        aInk[n] = col.ink === BIANCO ? 1 : 0;
      }
    }
  }
  const ZP = sz[PICK];

  const fieldGeo = slab(roundRect(CW, CH, CR), CT, 3);
  fieldGeo.setAttribute('aCol', new THREE.InstancedBufferAttribute(aCol, 3));
  fieldGeo.setAttribute('aEdge', new THREE.InstancedBufferAttribute(aEdge, 3));
  fieldGeo.setAttribute('aInk', new THREE.InstancedBufferAttribute(aInk, 1));
  const fieldU = { uMask: { value: tMask }, uDim: { value: 1 }, uFogN: { value: 300 }, uFogF: { value: 1500 }, uInkD: { value: rgb(NERO) }, uInkL: { value: rgb(BIANCO) } };
  const fieldMat = new THREE.ShaderMaterial({
    uniforms: fieldU,
    vertexShader: `
      attribute vec3 aCol; attribute vec3 aEdge; attribute float aInk;
      varying vec3 vCol; varying vec3 vEdge; varying float vInk; varying vec3 vN; varying vec3 vL; varying vec2 vUv; varying float vDepth;
      void main() {
        vec4 mv = viewMatrix * (instanceMatrix * vec4(position, 1.));
        vDepth = -mv.z;
        vN = mat3(viewMatrix) * (mat3(instanceMatrix) * normal);
        vL = normal; vUv = position.xy / vec2(${CW}., ${CH}.) + .5;
        vCol = aCol; vEdge = aEdge; vInk = aInk;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform sampler2D uMask; uniform float uDim, uFogN, uFogF; uniform vec3 uInkD, uInkL;
      varying vec3 vCol; varying vec3 vEdge; varying float vInk; varying vec3 vN; varying vec3 vL; varying vec2 vUv; varying float vDepth;
      ${SHADE}
      void main() {
        vec3 col = mix(vEdge, vCol, step(.5, abs(vL.z)));
        if (vL.z > .5) { vec4 m = texture2D(uMask, vUv); col = mix(col, vEdge, m.r); col = mix(col, mix(uInkD, uInkL, vInk), m.g); }
        col *= shade(vN) * (1. - smoothstep(uFogN, uFogF, vDepth)) * uDim;
        gl_FragColor = vec4(col, 1.);
      }`,
  });
  const field = new THREE.InstancedMesh(fieldGeo, fieldMat, N);
  field.frustumCulled = false;
  field.layers.set(1);
  scene.add(field);
  const fm = field.instanceMatrix.array;

  // stato fisico: angolo di caduta (intorno alla base), velocità, verso della caduta in corso, scala
  const ang = new Float32Array(N), vel = new Float32Array(N), dir = new Int8Array(N);
  const until = new Float32Array(N), cool = new Float32Array(N), sc = new Float32Array(N), scT = new Float32Array(N);
  const out = new Float32Array(N), outV = new Float32Array(N);   // anello: quanto la carta è sfilata
  const MAXA = 1.22, GH = GAP / CH, HOLD = 0.6;
  let now = 0;
  function latch(n, d) {
    if (n < 0 || n >= N || cool[n] > now || sc[n] < 0.5) return;
    dir[n] = d; until[n] = now + HOLD; cool[n] = now + HOLD + 1.1;
  }
  function stepRows(dt) {
    let moving = false;
    for (let n = 0; n < N; n++) {
      let a = ang[n], v = vel[n];
      if (dir[n] && now > until[n]) dir[n] = 0;
      if (dir[n]) v += dir[n] * (7 + 46 * Math.abs(Math.sin(a))) * dt;      // cade: la spinta cresce con l'inclinazione
      else v += (-74 * a - 8.2 * v) * dt;                                   // si rialza: molla smorzata
      v = clamp(v, -9, 9);
      a += v * dt;
      if (a > MAXA) { a = MAXA; v = 0; } else if (a < -MAXA) { a = -MAXA; v = 0; }
      ang[n] = a; vel[n] = v;
      const s = sc[n] + (scT[n] - sc[n]) * Math.min(1, dt * 14);
      if (Math.abs(a) > 0.0008 || Math.abs(v) > 0.004 || Math.abs(s - sc[n]) > 0.0005) moving = true;
      sc[n] = s;
    }
    // contatto: una carta inclinata non può attraversare la successiva, quindi la spinge (e se sta cadendo la fa cadere)
    for (let r = 0; r < ROWS; r++) {
      const o = r * PER;
      for (let k = 0; k < PER - 1; k++) {
        const n = o + k, a = ang[n];
        if (a > 0.02) {
          const need = Math.atan(Math.tan(a) - GH);
          if (ang[n + 1] < need) { ang[n + 1] = need; if (vel[n + 1] < vel[n]) vel[n + 1] = vel[n]; if (dir[n] > 0) latch(n + 1, 1); }
        }
      }
      for (let k = PER - 1; k > 0; k--) {
        const n = o + k, a = ang[n];
        if (a < -0.02) {
          const need = -Math.atan(Math.tan(-a) - GH);
          if (ang[n - 1] > need) { ang[n - 1] = need; if (vel[n - 1] > vel[n]) vel[n - 1] = vel[n]; if (dir[n] < 0) latch(n - 1, -1); }
        }
      }
    }
    return moving;
  }
  function writeRows() {
    for (let n = 0; n < N; n++) {
      const o = n * 16, s = n === PICK ? 0 : sc[n], c = Math.cos(ang[n]) * s, si = Math.sin(ang[n]) * s;
      fm[o] = s; fm[o + 5] = c; fm[o + 6] = si; fm[o + 9] = -si; fm[o + 10] = c;
      fm[o + 12] = sx[n]; fm[o + 13] = c * CH / 2; fm[o + 14] = sz[n] + si * CH / 2; fm[o + 15] = 1;
    }
    field.instanceMatrix.needsUpdate = true;
  }

  // anello finale: le stesse carte disposte a elica intorno al titolo
  const RING = isMobile ? { R: 330, turns: 2, h: 150 } : { R: 400, turns: 2, h: 110 };
  const rp = [], rq = [], rr = [];
  for (let n = 0; n < N; n++) {
    const th = (n / N) * Math.PI * 2 * RING.turns;
    rp.push(new V3(Math.sin(th) * RING.R, (0.5 - n / N) * RING.h, Math.cos(th) * RING.R));
    rr.push(new V3(Math.sin(th), 0, Math.cos(th)));
    rq.push(new Quat().setFromAxisAngle(new V3(0, 1, 0), th + Math.PI / 2));
  }
  const ringBase = isMobile
    ? new Quat().setFromEuler(new THREE.Euler(0, 52 * DEG, 90 * DEG, 'YXZ'))
    : new Quat().setFromEuler(new THREE.Euler(-10 * DEG, 0, 6 * DEG));
  const ringQ = new Quat(), tq = new Quat(), tp = new V3(), ts = new V3(), tm = new M4(), yAxis = new V3(0, 1, 0);
  const proj = new V3();
  function ringMatrix(n, extra, s, m) {
    tp.copy(rp[n]).addScaledVector(rr[n], extra * 46); tp.y += extra * 10;
    tp.applyQuaternion(ringQ);
    tq.copy(ringQ).multiply(rq[n]);
    return m.compose(tp, tq, ts.set(s, s, s));
  }
  function stepRing(dt, S) {
    let moving = false;
    const built = clamp(S.fine * 1.25) * (N + 6);
    const px = S.ptr.x, py = S.ptr.y, hot = S.ptr.on && S.ptrAge < 1.4;
    for (let n = 0; n < N; n++) {
      const on = n < built ? 1 : 0;
      let target = on ? 0 : 1.6;
      if (on && hot && sc[n] > 0.5) {
        proj.copy(rp[n]).applyQuaternion(ringQ).project(camera);
        const dx = (proj.x * 0.5 + 0.5) * vw - px, dy = (-proj.y * 0.5 + 0.5) * vh - py;
        target = Math.exp(-(dx * dx + dy * dy) / (isMobile ? 3600 : 6400)) * (proj.z < 0.985 ? 1 : 0.5);
      }
      if (reduced) { out[n] = target; outV[n] = 0; sc[n] = on; continue; }
      outV[n] += ((target - out[n]) * 90 - outV[n] * 12) * dt;
      out[n] += outV[n] * dt;
      const s = sc[n] + (on - sc[n]) * Math.min(1, dt * 10);
      if (Math.abs(outV[n]) > 0.002 || Math.abs(s - sc[n]) > 0.0005) moving = true;
      sc[n] = s;
    }
    return moving;
  }
  function writeRing() {
    for (let n = 0; n < N; n++) ringMatrix(n, out[n], n === PICK ? 0 : sc[n], tm).toArray(fm, n * 16);
    field.instanceMatrix.needsUpdate = true;
  }

  /* ---------------------------------------------------------------------------------------
     CARTA PROTAGONISTA: quattro strati veri (corpo, bordo, incisione, chip) + retro + ombra piatta
     --------------------------------------------------------------------------------------- */
  const cu = {   // uniform condivise da tutte le parti
    uColA: { value: new V3() }, uColB: { value: new V3() }, uEdgeA: { value: new V3() }, uEdgeB: { value: new V3() },
    uInkA: { value: new V3() }, uInkB: { value: new V3() }, uWipe: { value: 0 }, uDim: { value: 1 },
    uPrint: { value: 0 }, uCount: { value: 0 }, uSheet: { value: 0 }, uNero: { value: rgb(NERO) }, uBianco: { value: rgb(BIANCO) },
  };
  const CARD_V = `
    uniform vec3 uOff; varying vec3 vP; varying vec3 vL; varying vec3 vN;
    void main() { vP = position + uOff; vL = normal; vN = normalMatrix * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
  const CARD_F = `
    uniform vec3 uColA, uColB, uEdgeA, uEdgeB, uInkA, uInkB, uNero, uBianco; uniform float uWipe, uDim, uPrint, uCount, uSheet;
    uniform sampler2D uMap; uniform vec3 uOff;
    varying vec3 vP; varying vec3 vL; varying vec3 vN;
    ${SHADE}
    // il colore nuovo attraversa la carta in diagonale: 0 = colore A, 1 = colore B
    float wipe() { float c = (vP.x / 86. + .5) * .78 + (vP.y / 54. + .5) * .22; return smoothstep(-.015, .015, uWipe * 1.03 - .015 - c); }
    void main() {
      float w = wipe(); float a = 1.;
      vec3 base = mix(uColA, uColB, w), edge = mix(uEdgeA, uEdgeB, w), ink = mix(uInkA, uInkB, w), col;
      #if KIND == 0
        col = base * mix(.9, 1., step(.5, abs(vL.z))) * shade(vN);
      #elif KIND == 1
        col = edge * shade(vN);
      #elif KIND == 2
        col = edge;
        vec2 u = (vP.xy - uOff.xy) / vec2(11.6, 8.6) + .5;
        float lx = min(abs(u.x - .326), abs(u.x - .674)), ly = min(abs(u.y - .353), abs(u.y - .647));
        float side = step(.174, abs(u.x - .5));
        float line = max(1. - smoothstep(.012, .022, lx), side * (1. - smoothstep(.016, .03, ly)));
        col = mix(col, base, line * step(.5, vL.z)) * shade(vN);
      #elif KIND == 3
        float m = texture2D(uMap, vP.xy / vec2(86., 54.) + .5).r;
        col = ink; a = max(m * uPrint, uSheet * .16);
      #elif KIND == 4
        vec4 t = texture2D(uMap, vec2(-vP.x / 86. + .5, vP.y / 54. + .5));
        col = mix(ink, uNero, step(.5, t.r)); a = max(t.r, t.g) * uPrint;
      #else
        col = uBianco; a = texture2D(uMap, vec2(-vP.y / 54. + .5, vP.x / 86. + .5)).r * uCount;
      #endif
      gl_FragColor = vec4(col * uDim, a);
    }`;
  const part = (kind, geo, map, off = [0, 0, 0]) => {
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      uniforms: { ...cu, uOff: { value: new V3(...off) }, uMap: { value: map || tFront } },
      defines: { KIND: kind }, vertexShader: CARD_V, fragmentShader: CARD_F,
      transparent: kind >= 3, depthWrite: kind < 3, polygonOffset: kind >= 3, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    }));
    m.layers.set(2); m.frustumCulled = false;
    return m;
  };
  const card = new THREE.Group();
  card.matrixAutoUpdate = false;
  const rimShape = roundRect(86, 54, CR);
  rimShape.holes.push(roundRect(86 - RIM * 2, 54 - RIM * 2, CR - RIM, new THREE.Path()));
  const sheetGeo = new THREE.ShapeGeometry(roundRect(86 - RIM * 2, 54 - RIM * 2, CR - RIM), 8);
  const CHIP = [-31.6, 2, 0];
  const body = part(0, slab(roundRect(86 - RIM * 2, 54 - RIM * 2, CR - RIM), CT, 8));
  const rim = part(1, slab(rimShape, CT, 8));
  const chip = part(2, slab(roundRect(11.6, 8.6, 1.5), 0.6, 5), null, CHIP);
  const print = part(3, sheetGeo, tFront);
  const back = part(4, sheetGeo.clone().rotateY(Math.PI), tBack);
  const count = part(5, sheetGeo, tCount);
  chip.position.set(CHIP[0], CHIP[1], CT / 2 - 0.16);
  print.position.z = CT / 2 + 0.03; back.position.z = -CT / 2 - 0.03; count.position.z = CT / 2 + 0.05;
  print.renderOrder = 1; count.renderOrder = 2;
  card.add(body, rim, chip, print, back, count);
  scene.add(card);

  // ombra piatta: la sagoma della carta schiacciata su un piano dietro di lei, tinta unita
  const shadowU = { uA: { value: 0 } };
  const shadow = new THREE.Mesh(new THREE.ShapeGeometry(roundRect(86, 54, CR), 8), new THREE.ShaderMaterial({
    uniforms: shadowU, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float uA; void main() { gl_FragColor = vec4(0., 0., 0., uA); }',
  }));
  shadow.matrixAutoUpdate = false; shadow.frustumCulled = false; shadow.layers.set(2); shadow.renderOrder = -1;
  scene.add(shadow);

  // colore sul materiale: il nuovo colore attraversa la carta
  let colNow = byId[chosen] || COLORS[2], wipeTween = null;
  const putCol = (c, s) => { cu['uCol' + s].value.copy(rgb(c.hex)); cu['uEdge' + s].value.copy(rgb(c.edge)); cu['uInk' + s].value.copy(rgb(c.ink)); };
  putCol(colNow, 'A'); putCol(colNow, 'B');
  function setColor(id, instant) {
    const c = byId[id];
    if (!c || c === colNow) return;
    if (wipeTween) { wipeTween.kill(); wipeTween = null; }
    putCol(colNow, 'A'); cu.uWipe.value = 0;
    colNow = c;
    putCol(c, 'B');
    if (instant || reduced) { putCol(c, 'A'); kick(0.2); return; }
    wipeTween = gsap.to(cu.uWipe, { value: 1, duration: 0.65, ease: 'power2.inOut', onComplete: () => { putCol(c, 'A'); cu.uWipe.value = 0; wipeTween = null; } });
  }

  /* ---------------------------------------------------------------------------------------
     CAMERE
     --------------------------------------------------------------------------------------- */
  const orbit = (tx, ty, tz, yaw, pitch, D, fn, ff) => [
    tx + D * Math.sin(yaw * DEG) * Math.cos(pitch * DEG), ty + D * Math.sin(pitch * DEG), tz + D * Math.cos(yaw * DEG) * Math.cos(pitch * DEG),
    tx, ty, tz, fn, ff];
  const LOAD_D = CH / (2 * Math.tan((FOV * DEG) / 2) * 0.34);     // la carta dell'apertura è alta il 34% dello schermo
  const CAM = isMobile ? {
    load: [0, CH / 2, ZP + LOAD_D, 0, CH / 2, ZP, 600, 2400],
    hero: orbit(-10, 265, 70, 36, 29, 620, 430, 1450),
    dive: [55, 230, 640, 30, 20, 300, 220, 1200],
    fly: [55, 165, ZP + 290, 6, 36, ZP, 170, 1000],
    back: [60, 620, ZP + 420, 0, 0, ZP - 60, 900, 3000],
    ring: [0, 60, 1180, 0, 0, 0, 900, 1900],
  } : {
    load: [0, CH / 2, ZP + LOAD_D, 0, CH / 2, ZP, 600, 2400],
    hero: orbit(60, 320, 30, 39, 26, 900, 650, 2100),
    dive: [55, 215, 700, 30, 20, 340, 220, 1250],
    fly: [55, 150, ZP + 270, 4, 36, ZP, 160, 1000],
    back: [190, 560, ZP + 480, -40, 0, ZP - 120, 900, 3000],
    ring: [0, 770, 840, 0, -40, 0, 880, 1800],
  };
  const pathKeys = [[0, CAM.hero], [0.28, CAM.dive], [1, CAM.fly]];
  const cs = new Float32Array(8), cb = new Float32Array(8), look = new V3();
  const I = { on: true, cam: 0, fall: 0, lock: true, wave: -1 };   // apertura

  /* ---------------------------------------------------------------------------------------
     POSE DELLA CARTA PROTAGONISTA
     --------------------------------------------------------------------------------------- */
  const mkPose = () => ({ p: new V3(), q: new Quat(), s: 1, e1: 0, e2: 0, e3: 0, sh: 0, shx: 0, shy: 0, dim: 1 });
  const P = mkPose(), PA = mkPose(), PB = mkPose(), slotPose = mkPose();
  const eu = new THREE.Euler(), q1 = new Quat(), m1 = new M4(), m2 = new M4(), v1 = new V3(), v2 = new V3();
  const RZ90 = new M4().makeRotationZ(Math.PI / 2);
  /** Posa libera: centro in pixel dal centro dello schermo (y verso il basso), larghezza in pixel, rotazione Eulero YXZ in gradi */
  function free(o, x, y, w, ry, rx, rz, fx = 0, fy = 0) {
    o.q.setFromEuler(eu.set(rx * DEG, ry * DEG, rz * DEG, 'YXZ'));
    const k = ZF / focal, s = (w * k) / 86;
    v1.set(fx, fy, 0).applyQuaternion(o.q);          // punto della carta che deve stare al centro (per i primi piani)
    o.p.set(x * k - v1.x * s, -y * k - v1.y * s, -ZF);
    o.s = s; o.e1 = o.e2 = o.e3 = 0; o.sh = 0; o.shx = 0; o.shy = 0; o.dim = 1;
    return o;
  }
  /** Posa nel campo: la matrice del posto in fila (o nell'anello) portata nello spazio della camera */
  function fromWorld(o, m) {
    m1.multiplyMatrices(camera.matrixWorldInverse, m).multiply(RZ90);
    m1.decompose(o.p, o.q, v2);
    o.s = v2.x; o.e1 = o.e2 = o.e3 = 0; o.sh = 0;
    const d = -o.p.z;
    o.dim = (1 - ease(span(d, fieldU.uFogN.value, fieldU.uFogF.value))) * fieldU.uDim.value;
    return o;
  }
  function mixPose(a, b, t) {
    if (t <= 0) return a;
    a.p.lerp(b.p, t); a.q.slerp(b.q, t); a.s = lerp(a.s, b.s, t);
    a.e1 = lerp(a.e1, b.e1, t); a.e2 = lerp(a.e2, b.e2, t); a.e3 = lerp(a.e3, b.e3, t);
    a.sh = lerp(a.sh, b.sh, t); a.shx = lerp(a.shx, b.shx, t); a.shy = lerp(a.shy, b.shy, t); a.dim = lerp(a.dim, b.dim, t);
    return a;
  }
  // scena "scelta": chiavi [ry, rx, rz, ingrandimento, fuocoX, fuocoY] lungo lo scroll della sezione
  const KA = [
    [0.40, [-26, 6, -4, 1, 0, 0]],
    [0.50, [16, 4, -3, 1, 0, 0]],
    [0.58, [26, -8, 0, 2.6, CHIP[0], CHIP[1]]],        // primo piano: chip
    [0.66, [-18, 10, 0, 2.3, -22, -19]],               // primo piano: incisione
    [0.75, [74, 6, 0, 2.2, 43, 0]],                    // primo piano: bordo, quasi di taglio
    [0.80, [100, 4, 0, 2.2, 43, 0]],
    [0.89, [194, 2, 3, 1, 0, 0]],                      // retro
    [1.00, [168, 2, 2, 1, 0, 0]],
  ];
  const ka = new Float32Array(6);

  /* ---------------------------------------------------------------------------------------
     FOTOGRAMMA
     --------------------------------------------------------------------------------------- */
  let awake = 0, lastMode = '', lastFlyK = null, idleAt = 3, lastHitK = -1, lastHitZ = 0, lastT = 0;
  const kick = (sec = 0.5) => { awake = Math.max(awake, now + sec); };
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();

  function hitRows(S) {
    ndc.set((S.ptr.x / vw) * 2 - 1, -(S.ptr.y / vh) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const o = ray.ray.origin, d = ray.ray.direction;
    if (d.y > -0.02) return;
    const t = (56 - o.y) / d.y, x = o.x + d.x * t, z = o.z + d.z * t;
    const r = Math.round(x / ROWX + PICK_ROW);
    if (r < 0 || r >= ROWS || Math.abs(x - (r - PICK_ROW) * ROWX) > 34) return;
    const k = Math.round((z - (r % 2 ? GAP * 0.5 : 0)) / GAP + (PER - 1) / 2);
    if (k < 0 || k >= PER) return;
    const n = r * PER + k;
    if (n === lastHitK) return;
    latch(n, lastHitK >= 0 && z > lastHitZ + 2 ? 1 : -1);     // cade nel verso in cui passa il puntatore
    lastHitK = n; lastHitZ = z;
  }

  function frame(S, dt) {
    now += dt;
    const top = S.top;
    const mode = top.chiaro > 0 ? 'rows' : top.fine < vh ? 'ring' : 'off';
    if (mode !== lastMode) {
      if (mode === 'ring') { for (let n = 0; n < N; n++) { sc[n] = 0; out[n] = 1.6; outV[n] = 0; } }
      if (mode === 'rows' && !I.on) { for (let n = 0; n < N; n++) { sc[n] = scT[n] = 1; ang[n] = vel[n] = 0; dir[n] = 0; } }
      lastMode = mode; kick(1);
    }
    if (S.moved) kick(0.6);

    // ---- stato della scena "scelta"
    const sp = S.sp;
    const rise = mode === 'rows' ? ease(span(sp, 0.30, 0.40)) : 0;
    const q = mode === 'rows' ? ease(span(sp, 0.36, 0.5)) : 1;

    // ---- camera
    if (mode === 'ring') {
      cs.set(CAM.ring);
      ringQ.copy(ringBase).multiply(q1.setFromAxisAngle(yAxis, S.ring));
    } else {
      track(pathKeys, clamp(S.hero * 0.28 + span(sp, 0, 0.3) * 0.72), cs);
      if (q > 0) for (let i = 0; i < 8; i++) cs[i] = lerp(cs[i], CAM.back[i], q);
      if (I.cam < 1) { cb.set(CAM.load); for (let i = 0; i < 8; i++) cs[i] = lerp(cb[i], cs[i], I.cam); }
    }
    const calm = (1 - q * 0.6) * (I.on ? I.cam : 1);
    camera.position.set(cs[0] + S.ptr.sx * 16 * calm, cs[1] - S.ptr.sy * 9 * calm, cs[2]);
    camera.lookAt(look.set(cs[3], cs[4], cs[5]));
    camera.updateMatrixWorld();
    fieldU.uFogN.value = cs[6]; fieldU.uFogF.value = cs[7];
    fieldU.uDim.value = mode === 'rows' ? lerp(1, 0.2, q) : 1;

    // ---- fisica del campo
    let moving = false;
    if (mode === 'rows') {
      if (!I.on && !reduced) {
        if (S.ptr.on && S.moved && S.ptrAge < 0.2 && q < 0.5) { hitRows(S); idleAt = now + 2.6; }
        // al volo tra le file le carte cadono davanti alla camera, come spostate dall'aria
        if (sp > 0.02 && sp < 0.3) {
          const k = Math.round((camera.position.z - 120) / GAP + (PER - 1) / 2);
          if (lastFlyK !== null && k < lastFlyK) for (let j = lastFlyK - 1; j >= k; j--) { latch(PICK_ROW * PER + j, -1); latch((PICK_ROW + 1) * PER + j, -1); }
          lastFlyK = k; idleAt = now + 2.6;
        } else lastFlyK = null;
        // a riposo, un domino parte da solo ogni tanto
        if (now > idleAt && S.hero < 0.6 && sp < 0.02) {
          const r = Math.floor(Math.random() * ROWS);
          latch(r * PER + PER - 2 - Math.floor(Math.random() * 6), -1);
          idleAt = now + 2.2 + Math.random() * 1.6; kick(3);
        }
      }
      if (I.wave >= 0) {       // apertura: l'onda parte dalla carta caduta e mette in piedi le file
        for (let n = 0; n < N; n++) {
          if (scT[n]) continue;
          const dk = (n % PER) - PICK_K, dr = Math.floor(n / PER) - PICK_ROW;
          if (Math.hypot(dk, dr * 7) < I.wave) { scT[n] = 1; ang[n] = dk < 0 || (dk === 0 && dr < 0) ? -1.05 : 1.05; vel[n] = 0; dir[n] = 0; cool[n] = now + 1.2; }
        }
      }
      if (I.lock) { ang[PICK] = I.fall; vel[PICK] = 0; dir[PICK] = 0; }
      moving = stepRows(dt);
      if (I.lock) ang[PICK] = I.fall;
      if (now < awake || moving) writeRows();
    } else if (mode === 'ring') {
      moving = stepRing(dt, S) || !reduced;
      writeRing();
    }
    if (!(now < awake || moving || wipeTween || I.on)) return false;

    // ---- pose: ogni scena dice dove vuole la carta, i confini tra le sezioni le fondono
    const mob = isMobile, ptx = S.ptr.sx, pty = S.ptr.sy, drag = S.drag / DEG;
    if (mode === 'ring') {
      fromWorld(P, ringMatrix(PICK, 0.55 + out[PICK] * 0.4, 1, m2));
    } else {
      // A. in fila, poi fuori, poi tra le dita
      const a = ang[PICK], c = Math.cos(a), s = Math.sin(a), h = CH / 2 + rise * CH * 0.95;
      m2.set(1, 0, 0, sx[PICK], 0, c, -s, c * h, 0, s, c, ZP + s * h, 0, 0, 0, 1);
      fromWorld(P, m2);
      if (q > 0) {
        track(KA, sp, ka);
        const bw = mob ? vw * 0.84 : Math.min(vw * 0.4, vh * 0.66 * 1.586), near = clamp((ka[3] - 1) / 1.2);
        const settle = span(q, 0.7, 1);
        free(PA, lerp(mob ? 0 : vw * 0.2, 0, near), lerp(mob ? vh * 0.17 : vh * 0.02, 0, near) - Math.sin(q * Math.PI) * vh * 0.06, bw * ka[3],
          ka[0] + (drag + ptx * 10) * settle, ka[1] - pty * 7 * settle, ka[2], ka[4], ka[5]);
        mixPose(P, PA, q);
      }
    }
    // B. chiaro: arriva girando, passa dietro al telefono, tocca
    const bB = ease(clamp(1 - top.chiaro / vh));
    if (bB > 0 && top.manifesto > 0) {
      const ph = S.phone, t = ease(span(S.chiaro, 0.12, 0.5)), bump = Math.sin(span(S.chiaro, 0.5, 0.62) * Math.PI);
      const k = 0.06 * bump;
      free(PB, ph.x + lerp(mob ? -1.5 : -1.7, mob ? -0.66 : -0.6, t) * ph.w + k * ph.w, ph.y + lerp(-0.6, mob ? 0.16 : 0.5, t) * ph.w - k * ph.w * 0.5, ph.w * (mob ? 0.86 : 0.92),
        lerp(170, 360, t) + ptx * 8, lerp(28, 0, t) - pty * 5, lerp(24, -14, t) + bump * 4);
      PB.sh = 0.16; PB.shx = 0.07; PB.shy = 0.1;
      mixPose(P, PB, bB);
    }
    // C. manifesto: attraversa la sezione facendo un giro intero su se stessa
    const bC = ease(clamp(1 - top.manifesto / vh));
    if (bC > 0 && top.colori > 0) {
      const p = S.manifesto, w = mob ? 250 : clamp(vw * 0.36, 240, 560);
      free(PB, lerp(-0.05, 0.05, p) * vw, top.manifesto + S.manH / 2 - vh / 2 + lerp(-0.3, 0.3, p) * vh, w,
        lerp(250, 392, p) + ptx * 8 + drag, 14, lerp(-30, 18, p));
      PB.sh = 0.18; PB.shx = 0.06; PB.shy = 0.085;
      mixPose(P, PB, bC);
    }
    // D. colori: in piedi, un giro per colore
    const bD = ease(clamp(1 - top.colori / vh));
    if (bD > 0 && top.strati > 0) {
      const u = S.colU, j = Math.floor(u), spin = 360 * (j + ease(ease(u - j)));
      const hgt = mob ? Math.min(vh * 0.4, vw * 0.74 * 1.586) : vh * 0.52;
      free(PB, 0, mob ? -vh * 0.035 : vh * 0.035, hgt, spin + drag + ptx * 14, -6 - pty * 8, 90);
      PB.q.setFromEuler(eu.set((-6 - pty * 8) * DEG, (spin + drag + ptx * 14 + 8) * DEG, 0, 'YXZ')).multiply(q1.setFromAxisAngle(v1.set(0, 0, 1), Math.PI / 2));
      mixPose(P, PB, bD);
    }
    // E. strati: sdraiata, si apre in quattro
    const bE = ease(clamp(1 - top.strati / vh));
    if (bE > 0 && top.fine > 0) {
      const p = S.strati, st = S.stage, w = mob ? Math.min(st.w * 0.62, 230) : clamp(vw * 0.34, 250, 540);
      const backT = 1 - ease(span(p, 0.88, 1));
      free(PB, st.x, st.y + (mob ? 10 : 30), w, 0, 0, 0);
      PB.q.setFromEuler(eu.set((-57 + pty * 5) * DEG, 0, 0)).multiply(q1.setFromAxisAngle(v1.set(0, 0, 1), (-28 - p * 150 + ptx * 7 + drag) * DEG));
      PB.e1 = ease(span(p, 0.10, 0.36)) * backT; PB.e2 = ease(span(p, 0.26, 0.52)) * backT; PB.e3 = ease(span(p, 0.42, 0.68)) * backT;
      const lift = ease(span(p, 0, 0.16)) * backT;
      PB.sh = 0.13; PB.shx = 0.03 + lift * 0.06; PB.shy = 0.05 + lift * 0.1;
      mixPose(P, PB, bE);
    }
    // F. fine: dalla posa degli strati torna al suo posto nell'anello (un po' sfilata)
    if (mode === 'ring') {
      const bF = ease(clamp(1 - top.fine / vh));
      if (bF > 0 && bF < 1) mixPose(P, fromWorld(slotPose, ringMatrix(PICK, 0.55 + out[PICK] * 0.4, 1, m2)), bF);
    }

    // ---- applica la posa
    m1.compose(P.p, P.q, v1.set(P.s, P.s, P.s));
    card.matrix.multiplyMatrices(camera.matrixWorld, m1);
    const G = 13;
    body.position.z = 0;
    rim.position.z = P.e1 * G;
    print.position.z = CT / 2 + 0.03 + P.e2 * G * 2;
    chip.position.z = CT / 2 - 0.16 + P.e3 * G * 3;
    cu.uSheet.value = clamp(P.e2 * 3);
    cu.uDim.value = P.dim;
    card.updateMatrixWorld(true);
    shadowU.uA.value = P.sh;
    shadow.visible = P.sh > 0.004;
    if (shadow.visible) {
      // sagoma schiacciata su un piano dietro la carta e riportata alla stessa grandezza apparente
      const zc = P.p.z, zb = zc - 70 * P.s, kk = zb / zc, w = 86 * P.s;
      m2.makeScale(1, 1, 0).multiply(m1);
      m2.elements[12] = (m2.elements[12] + P.shx * w) * kk; m2.elements[13] = (m2.elements[13] - P.shy * w) * kk; m2.elements[14] = zb;
      for (const i of [0, 1, 4, 5, 8, 9]) m2.elements[i] *= kk;
      shadow.matrix.multiplyMatrices(camera.matrixWorld, m2);
      shadow.matrixWorld.copy(shadow.matrix);
    }

    // ---- disegna: il campo solo nella parte di schermo dove la pagina è nera, la carta dappertutto
    renderer.setScissorTest(false);
    renderer.clear();
    if (mode !== 'off') {
      const y0 = mode === 'rows' ? 0 : Math.max(0, top.fine), y1 = mode === 'rows' ? Math.min(vh, top.chiaro) : vh;
      if (y1 > y0) {
        renderer.setScissorTest(true);
        renderer.setScissor(0, vh - y1, vw, y1 - y0);
        camera.layers.set(1);
        renderer.render(scene, camera);
        renderer.setScissorTest(false);
      }
    }
    camera.layers.set(2);
    renderer.render(scene, camera);
    lastT = now;
    return true;
  }

  /* ---------------------------------------------------------------------------------------
     APERTURA
     --------------------------------------------------------------------------------------- */
  // prima dell'apertura: in scena c'è solo la carta protagonista, in piedi, vista di fronte
  for (let n = 0; n < N; n++) { sc[n] = scT[n] = 0; }
  sc[PICK] = scT[PICK] = 1;
  function showAll() {
    for (let n = 0; n < N; n++) { sc[n] = scT[n] = 1; ang[n] = vel[n] = 0; dir[n] = 0; }
    I.on = false; I.cam = 1; I.lock = false; I.wave = -1; I.fall = 0;
    cu.uPrint.value = 1; cu.uCount.value = 0;
    kick(1);
  }
  /** Sequenza dopo il 100%: anticipo, caduta, onda che disegna le file, camera che sale. Restituisce la timeline. */
  function intro(n100 = 100) {
    drawTextures(n100);
    cu.uCount.value = 1;
    const tl = gsap.timeline({ onComplete: () => { I.on = false; kick(2); } });
    tl.to(I, { fall: 0.16, duration: 0.42, ease: 'power2.out' }, 0)                 // anticipo: si tira indietro
      .to(I, { fall: -1.2, duration: 0.5, ease: 'power3.in' }, 0.42)                // colpo: cade in avanti
      .to(cu.uCount, { value: 0, duration: 0.35, ease: 'power1.in' }, 0.5)
      .set(I, { wave: 0 }, 0.9)
      .to(I, { wave: isMobile ? 46 : 52, duration: 1.5, ease: 'power1.out' }, 0.9)  // l'onda mette in piedi le file
      .to(I, { cam: 1, duration: 2.5, ease: 'power3.inOut' }, 0.5)                  // la camera sale alla vista delle file
      .call(() => { I.lock = false; vel[PICK] = 0; }, null, 1.25)                   // la carta si rialza con le altre
      .to(cu.uPrint, { value: 1, duration: 0.6 }, 1.6);
    return tl;
  }

  return { frame, resize, setColor, intro, showAll, redraw: () => { drawTextures(); kick(0.3); }, kick, renderer };
}
