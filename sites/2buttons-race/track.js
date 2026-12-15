// Pista in Three.js, tutta generata dal codice a partire dal tracciato (track-data.js):
// asfalto con cordoli, traguardo e griglia (shader), prato, muri con i pannelli LED del logo, portale
// con i cinque semafori di partenza, tribuna con il pubblico, cartelloni e box degli sponsor (track-ads.js),
// torri dei fari, alberi e cielo notturno.
// Le pozze di luce delle torri e i fasci dei fari delle auto sono calcolati negli shader di asfalto e prato.
import * as THREE from 'three';
import { ROAD_W, WALL_LAT, pointAt, RAMPS, PIT } from './track-data.js';
import { PIT_GARAGES, buildPitLane } from './track-ads.js';
import { buildAds, adKeepOut } from './track-ads.js';

const KERB = 1.3;          // larghezza dei cordoli, fuori dall'asfalto
const WALL_H = 1.15;
const FOG = new THREE.Color('#111727');

// pezzo di shader comune: luce delle torri, fari delle auto, nebbia
const LIGHT_GLSL = /* glsl */`
  #define NL 14
  uniform vec3 uLamps[NL];       // x, z, intensità
  uniform vec4 uCars[4];         // x, z, direzione x, direzione z (fino a quattro auto)
  uniform vec4 uBrake;           // fanali posteriori (0..1) di ogni auto
  uniform vec3 uFogC; uniform float uFogD; uniform vec3 uCam;
  vec3 lightAt(vec3 w) {
    vec3 L = vec3(0.10, 0.12, 0.17); // cielo
    for (int i = 0; i < NL; i++) {
      vec2 d = w.xz - uLamps[i].xy;
      float q = dot(d, d) / 4200.0;
      L += vec3(1.0, 0.93, 0.8) * uLamps[i].z / (1.0 + q * q * 0.6 + q * 0.9);
    }
    for (int i = 0; i < 4; i++) {
      vec2 d = w.xz - uCars[i].xy;
      vec2 f = uCars[i].zw;
      float ahead = dot(d, f);
      float side = abs(dot(d, vec2(f.y, -f.x)));
      // fascio: cono davanti, da 2 a 50 m, più largo con la distanza
      float beam = smoothstep(1.5, 6.0, ahead) * (1.0 - smoothstep(18.0, 55.0, ahead));
      beam *= 1.0 - smoothstep(0.9 + ahead * 0.16, 2.2 + ahead * 0.3, side);
      L += vec3(1.0, 0.92, 0.78) * beam * 1.1;
      // riflesso rosso dietro
      float back = smoothstep(-0.5, -2.5, ahead) * (1.0 - smoothstep(2.5, 9.0, -ahead)) * (1.0 - smoothstep(0.8, 2.6, side));
      L += vec3(1.0, 0.05, 0.1) * back * (0.25 + uBrake[i] * 0.7);
    }
    return L;
  }
  vec3 fogMix(vec3 c, vec3 w) {
    float d = length(w - uCam) * uFogD;
    return mix(c, uFogC, 1.0 - exp(-d * d));
  }
`;

const NOISE_GLSL = /* glsl */`
  float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
  }
`;

export function buildTrack(scene, T, { mobile = false, logoImg = null } = {}) {
  const group = new THREE.Group();
  scene.add(group);
  const lamps = placeTowers(T);
  const uniforms = {
    uLamps: { value: lamps.map((l) => new THREE.Vector3(l.x, l.z, l.k)) },
    uCars: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(1e5, 1e5, 1, 0)) },
    uBrake: { value: new THREE.Vector4() },
    uFogC: { value: FOG.clone() }, uFogD: { value: 0.0024 }, uCam: { value: new THREE.Vector3() },
  };
  // le uniform di luce sono condivise da tutti i materiali della pista
  const shared = (extra = {}) => ({ ...uniforms, ...extra });

  group.add(buildGround(T, shared));
  group.add(buildRoad(T, shared));
  const walls = buildWalls(T, logoImg);
  group.add(walls);
  RAMPS.forEach((r) => group.add(buildRamp(T, r, logoImg)));
  group.add(buildPitLane(T));
  const gantry = buildGantry(T, logoImg);
  group.add(gantry.group);
  group.add(buildGrandstand(T, mobile));
  const ads = buildAds(T, logoImg);
  group.add(ads);
  const towers = buildTowers(lamps);
  group.add(towers);
  group.add(buildTrees(T, lamps, mobile));
  const sky = buildSky();
  scene.add(sky);
  scene.fog = new THREE.FogExp2(FOG, 0.0024);

  return {
    group, lamps, sky, uniforms,
    setStartLights: gantry.set,
    /** cars: [{x, z, h, brake}] */
    update(camera, cars) {
      ads.userData.update(performance.now() / 1000);
      uniforms.uCam.value.copy(camera.position);
      sky.position.copy(camera.position);
      // le auto che non corrono finiscono lontanissime: niente fasci di luce
      for (let i = 0; i < 4; i++) if (!cars[i]) uniforms.uCars.value[i].set(1e5, 1e5, 1, 0);
      cars.forEach((c, i) => {
        if (!c || i > 3) return;
        uniforms.uCars.value[i].set(c.x, c.z, Math.cos(c.h), -Math.sin(c.h));
        uniforms.uBrake.value.setComponent(i, c.brakeLight || 0);
      });
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Torri dei fari: fuori dai muri, sul lato che resta lontano dagli altri tratti di pista
// ---------------------------------------------------------------------------------------------
function clearance(T, x, z) {
  let d = Infinity;
  for (let i = 0; i < T.N; i += 2) d = Math.min(d, Math.hypot(T.x[i] - x, T.z[i] - z));
  return d;
}

function placeTowers(T) {
  const out = [];
  const n = 14;
  const p = {};
  for (let k = 0; k < n; k++) {
    const s = (k + 0.5) * T.length / n;
    for (const side of [1, -1]) {
      pointAt(T, s, side * (WALL_LAT + 9), p);
      if (clearance(T, p.x, p.z) > WALL_LAT + 7) { out.push({ x: p.x, z: p.z, k: 1.15, s, side }); break; }
    }
  }
  while (out.length < n) out.push({ x: 0, z: 9999, k: 0 });
  return out.slice(0, n);
}

function buildTowers(lamps) {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: '#2a2d36', roughness: 0.7, metalness: 0.4 });
  const headMat = new THREE.MeshStandardMaterial({ color: '#fff7e8', emissive: '#fff4dc', emissiveIntensity: 3.2 });
  const glowTex = radialTexture();
  const pole = new THREE.CylinderGeometry(0.35, 0.6, 30, 8);
  pole.translate(0, 15, 0);
  const head = new THREE.BoxGeometry(6.5, 2.6, 0.6);
  for (const l of lamps) {
    if (!l.k) continue;
    const t = new THREE.Group();
    t.position.set(l.x, 0, l.z);
    t.add(new THREE.Mesh(pole, poleMat));
    const h = new THREE.Mesh(head, headMat);
    h.position.y = 31;
    h.rotation.x = -0.35;
    t.add(h);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ffe9c4', transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    glow.position.y = 31; glow.scale.setScalar(26);
    t.add(glow);
    t.lookAt(0, 0, 0); // fari rivolti verso il centro dell'impianto
    t.rotation.x = 0; t.rotation.z = 0;
    g.add(t);
  }
  return g;
}

// ---------------------------------------------------------------------------------------------
// Prato
// ---------------------------------------------------------------------------------------------
function buildGround(T, shared) {
  const geo = new THREE.PlaneGeometry(1600, 1100, 1, 1);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({
    uniforms: shared(),
    vertexShader: /* glsl */`
      varying vec3 vW;
      void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`
      varying vec3 vW;
      ${LIGHT_GLSL}
      ${NOISE_GLSL}
      void main() {
        vec2 p = vW.xz;
        // strisce del taglio dell'erba e macchie
        float stripe = step(0.5, fract(p.x / 9.0 + 0.02 * sin(p.y * 0.05)));
        float n = vnoise(p * 0.08) * 0.6 + vnoise(p * 0.7) * 0.4;
        vec3 g = mix(vec3(0.035, 0.075, 0.035), vec3(0.05, 0.10, 0.045), stripe * 0.7 + n * 0.5);
        vec3 col = g * lightAt(vW) * 1.2;
        gl_FragColor = vec4(fogMix(col, vW), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(geo, mat);
  m.position.y = -0.02;
  return m;
}

// ---------------------------------------------------------------------------------------------
// Asfalto: nastro lungo il tracciato con attributi s (distanza), lat (scostamento) e cordolo
// ---------------------------------------------------------------------------------------------
function buildRoad(T, shared) {
  const { N } = T;
  const half = ROAD_W / 2 + KERB;
  const pos = new Float32Array((N + 1) * 2 * 3);
  const aS = new Float32Array((N + 1) * 2), aLat = new Float32Array((N + 1) * 2), aKerb = new Float32Array((N + 1) * 2);
  for (let r = 0; r <= N; r++) {
    const i = r % N;
    const lx = T.tz[i], lz = -T.tx[i];
    // cordoli nelle curve (curvatura smussata); un po' prima e dopo per non farli comparire di colpo
    const k = Math.abs(T.curv[i]);
    const kerb = Math.min(1, Math.max(0, (k - 1 / 150) / (1 / 90 - 1 / 150)));
    for (let side = 0; side < 2; side++) {
      const lat = side === 0 ? half : -half;
      const v = r * 2 + side;
      pos[v * 3] = T.x[i] + lx * lat; pos[v * 3 + 1] = 0; pos[v * 3 + 2] = T.z[i] + lz * lat;
      aS[v] = r * T.ds; aLat[v] = lat; aKerb[v] = kerb;
    }
  }
  const idx = [];
  for (let r = 0; r < N; r++) {
    const a = r * 2, b = a + 1, c = a + 2, d = a + 3;
    idx.push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aS', new THREE.BufferAttribute(aS, 1));
  geo.setAttribute('aLat', new THREE.BufferAttribute(aLat, 1));
  geo.setAttribute('aKerb', new THREE.BufferAttribute(aKerb, 1));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  const mat = new THREE.ShaderMaterial({
    uniforms: shared({ uLen: { value: T.length }, uHalf: { value: ROAD_W / 2 } }),
    side: THREE.DoubleSide,
    vertexShader: /* glsl */`
      attribute float aS; attribute float aLat; attribute float aKerb;
      varying vec3 vW; varying float vS; varying float vLat; varying float vKerb;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
        vS = aS; vLat = aLat; vKerb = aKerb;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vW; varying float vS; varying float vLat; varying float vKerb;
      uniform float uLen, uHalf;
      ${LIGHT_GLSL}
      ${NOISE_GLSL}
      void main() {
        float a = abs(vLat);
        // asfalto: grana fine, macchie, traiettoria più scura e lucida in mezzo
        float n = vnoise(vW.xz * 1.7) * 0.5 + vnoise(vW.xz * 0.15) * 0.5;
        vec3 col = vec3(0.05, 0.052, 0.058) * (0.75 + n * 0.5);
        float line = 1.0 - smoothstep(0.0, 4.5, abs(vLat - sign(vLat) * 1.2));
        col *= 1.0 - 0.18 * (1.0 - smoothstep(0.0, 3.5, a));
        // linee bianche ai bordi
        float edge = smoothstep(uHalf - 0.45, uHalf - 0.35, a) * (1.0 - smoothstep(uHalf - 0.05, uHalf + 0.05, a));
        col = mix(col, vec3(0.75), edge);
        // cordoli: rosso e bianco a strisce di 2 m (i colori del logo), dove la curva lo chiede
        if (a > uHalf) {
          float st = step(0.5, fract(vS / 4.0));
          vec3 kc = mix(vec3(0.85, 0.07, 0.16), vec3(0.85), st);
          vec3 shoulder = vec3(0.045, 0.05, 0.05) * (0.8 + n * 0.4);
          col = mix(shoulder, kc, smoothstep(0.35, 0.55, vKerb));
        }
        // traguardo: scacchi bianchi e neri su 2,4 m
        float s = mod(vS, uLen);
        if (s < 2.4 && a < uHalf) {
          float ch = mod(floor(s / 0.8) + floor((vLat + 20.0) / 0.8), 2.0);
          col = mix(vec3(0.02), vec3(0.85), ch);
        }
        // griglia di partenza: due caselle sfalsate dietro il traguardo
        for (int k = 0; k < 2; k++) {
          float gs = uLen - 9.0 - float(k) * 9.0;
          float gl = k == 0 ? 3.2 : -3.2;
          float dl = abs(vLat - gl);
          float front = (1.0 - smoothstep(0.08, 0.16, abs(s - gs))) * step(dl, 1.6);
          float sides = (1.0 - smoothstep(0.08, 0.16, abs(dl - 1.6))) * step(gs - 2.2, s) * step(s, gs);
          col = mix(col, vec3(0.8), max(front, sides));
        }
        vec3 L = lightAt(vW);
        // riflessi delle luci sull'asfalto (finto speculare legato alla distanza dalla camera)
        vec3 lit = col * L * 1.25;
        gl_FragColor = vec4(fogMix(lit, vW), 1.0);
        #include <colorspace_fragment>
      }`,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  });
  const m = new THREE.Mesh(geo, mat);
  m.position.y = 0.01;
  return m;
}

// ---------------------------------------------------------------------------------------------
// Muri: faccia verso la pista con i pannelli LED del logo, sopra e dietro cemento
// ---------------------------------------------------------------------------------------------
function adTexture(logoImg) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128;
  const g = c.getContext('2d');
  const draw = () => {
    g.fillStyle = '#07080c'; g.fillRect(0, 0, 1024, 128);
    g.fillStyle = '#ff304f'; g.fillRect(0, 0, 1024, 8);
    g.fillStyle = '#2438d9'; g.fillRect(0, 120, 1024, 8);
    if (logoImg && logoImg.naturalWidth) {
      const h = 78, w = h * logoImg.naturalWidth / logoImg.naturalHeight;
      g.drawImage(logoImg, 512 - w / 2, 64 - h / 2, w, h);
    }
    // due pallini, come le due "o" del logo, ai lati del pannello
    [[150, '#ff304f'], [874, '#2438d9']].forEach(([x, col]) => { g.fillStyle = col; g.beginPath(); g.arc(x, 64, 20, 0, Math.PI * 2); g.fill(); });
    tex.needsUpdate = true;
  };
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping; tex.anisotropy = 8;
  draw();
  if (logoImg && !logoImg.naturalWidth) logoImg.addEventListener('load', draw, { once: true });
  return tex;
}

function buildWalls(T, logoImg) {
  const g = new THREE.Group();
  const tex = adTexture(logoImg);
  const adMat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 0.85, roughness: 0.5, side: THREE.DoubleSide });
  const concrete = new THREE.MeshStandardMaterial({ color: '#3a3d44', roughness: 0.9, side: THREE.DoubleSide });
  const L = T.length;
  const sw = (r) => { const sv = r * T.ds; return sv > L / 2 ? sv - L : sv; };   // s con segno attorno al traguardo
  const pitGap = (r) => sw(r) > PIT.s0 && sw(r) < PIT.s1;
  // muri esterni: quello di destra si apre sulla corsia dei box
  wallStrip(T, g, 1, WALL_LAT, WALL_H, () => true, adMat, concrete);
  wallStrip(T, g, -1, WALL_LAT, WALL_H, (r) => !pitGap(r), adMat, concrete);
  // muretto fra pista e corsia, più basso; bordo esterno della corsia dove non ci sono i garage
  wallStrip(T, g, -1, WALL_LAT, 1.1, (r) => sw(r) > PIT.b0 && sw(r) < PIT.b1, adMat, concrete);
  wallStrip(T, g, -1, PIT.out + 0.2, WALL_H, (r) => pitGap(r) && Math.abs(sw(r)) > PIT_GARAGES / 2, adMat, concrete);
  return g;
}

/** Striscia di muro a distanza lat dal centro, solo dove include(riga) vale per entrambe le righe del tratto. */
function wallStrip(T, g, side, latAbs, H, include, adMat, concrete) {
  const PANEL = 9.6; // un pannello ogni 9,6 m
  const { N } = T;
  const lat = side * latAbs, lat2 = side * (latAbs + 0.45);
  const face = [], faceUv = [], top = [];
  for (let r = 0; r <= N; r++) {
    const i = r % N;
    const lx = T.tz[i], lz = -T.tx[i];
    const ax = T.x[i] + lx * lat, az = T.z[i] + lz * lat;
    const bx = T.x[i] + lx * lat2, bz = T.z[i] + lz * lat2;
    face.push(ax, 0, az, ax, H, az);
    top.push(ax, H, az, bx, H, bz, bx, 0, bz);
    faceUv.push(0, 0, 0, 1);
  }
  // u: distanza lungo il muro, in pannelli (lunghezza reale: nelle curve è diversa dal centro pista)
  let acc = 0;
  for (let r = 0; r <= N; r++) {
    if (r > 0) acc += Math.hypot(face[r * 6] - face[(r - 1) * 6], face[r * 6 + 2] - face[(r - 1) * 6 + 2]);
    // sul muro di destra la faccia si vede dall'altro verso: u al contrario, così il logo non è specchiato
    faceUv[r * 4] = faceUv[r * 4 + 2] = (side > 0 ? 1 : -1) * acc / PANEL;
  }
  const fIdx = [], tIdx = [];
  for (let r = 0; r < N; r++) {
    if (!include(r) || !include(r + 1)) continue;
    const a = r * 2; fIdx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    const b = r * 3; tIdx.push(b, b + 3, b + 1, b + 1, b + 3, b + 4, b + 1, b + 4, b + 2, b + 2, b + 4, b + 5);
  }
  const fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.Float32BufferAttribute(face, 3));
  fg.setAttribute('uv', new THREE.Float32BufferAttribute(faceUv, 2));
  fg.setIndex(fIdx); fg.computeVertexNormals();
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.Float32BufferAttribute(top, 3));
  tg.setIndex(tIdx); tg.computeVertexNormals();
  g.add(new THREE.Mesh(fg, adMat), new THREE.Mesh(tg, concrete));
}

// ---------------------------------------------------------------------------------------------
// Rampa di salto: cuneo largo quanto la carreggiata, frecce rosse e blu e il logo; dietro, il vuoto
// ---------------------------------------------------------------------------------------------
function buildRamp(T, r, logoImg) {
  const g = new THREE.Group();
  const p = pointAt(T, r.s, 0, {});
  g.position.set(p.x, 0, p.z);
  g.rotation.y = Math.atan2(-p.tz, p.tx);   // x locale = senso di marcia
  const W = ROAD_W + 0.6, L = r.len, H = r.h;
  // cuneo: rampa inclinata (con UV per la grafica), fianchi e muro posteriore
  const geo = new THREE.BufferGeometry();
  const v = [
    0, 0, -W / 2, L, H, -W / 2, L, H, W / 2, 0, 0, W / 2,   // piano inclinato
  ];
  geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  geo.setIndex([0, 2, 1, 0, 3, 2]);
  geo.computeVertexNormals();
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const draw = () => {
    const x = c.getContext('2d');
    x.fillStyle = '#16181f'; x.fillRect(0, 0, 1024, 512);
    // frecce (chevron) che puntano avanti: u = lungo la rampa, v = traverso
    for (let k = 0; k < 6; k++) {
      x.fillStyle = k % 2 ? '#2438d9' : '#ff304f';
      const u = 60 + k * 150;
      x.beginPath(); x.moveTo(u, 30); x.lineTo(u + 90, 256); x.lineTo(u, 482); x.lineTo(u + 50, 482); x.lineTo(u + 140, 256); x.lineTo(u + 50, 30); x.closePath(); x.fill();
    }
    x.fillStyle = '#f3f2ee'; x.fillRect(1000, 0, 24, 512);
    tex.needsUpdate = true;
  };
  draw();
  const top = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 0.25 }));
  g.add(top);
  const dark = new THREE.MeshStandardMaterial({ color: '#1b1d24', roughness: 0.6, metalness: 0.4 });
  const side = new THREE.Shape(); side.moveTo(0, 0); side.lineTo(L, 0); side.lineTo(L, H); side.closePath();
  const sideGeo = new THREE.ShapeGeometry(side);
  for (const z of [-W / 2, W / 2]) {
    const m = new THREE.Mesh(sideGeo, dark); m.position.z = z; if (z < 0) m.rotation.y = Math.PI; m.material.side = THREE.DoubleSide;
    if (z < 0) m.position.x = L;
    g.add(m);
  }
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.3, H, W), dark);
  back.position.set(L - 0.15, H / 2, 0); g.add(back);
  // logo sul muro posteriore (si vede nello specchietto… e da chi atterra)
  if (logoImg) {
    const lc = document.createElement('canvas'); lc.width = 512; lc.height = 128;
    const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace;
    const ld = () => { const x = lc.getContext('2d'); x.fillStyle = '#07080c'; x.fillRect(0, 0, 512, 128); if (logoImg.naturalWidth) { const h = 90, w = h * logoImg.naturalWidth / logoImg.naturalHeight; x.drawImage(logoImg, 256 - w / 2, 19, w, h); } lt.needsUpdate = true; };
    ld(); if (!logoImg.naturalWidth) logoImg.addEventListener('load', ld, { once: true });
    const lm = new THREE.Mesh(new THREE.PlaneGeometry(H * 4 * 0.9, H * 0.9), new THREE.MeshBasicMaterial({ map: lt }));
    lm.position.set(L + 0.01, H / 2, 0); lm.rotation.y = Math.PI / 2; g.add(lm);
  }
  return g;
}

// ---------------------------------------------------------------------------------------------
// Portale del traguardo con cinque semafori (si accendono uno al secondo, si spengono tutti insieme)
// ---------------------------------------------------------------------------------------------
function buildGantry(T, logoImg) {
  const g = new THREE.Group();
  const p = pointAt(T, 0, 0, {});
  g.position.set(p.x, 0, p.z);
  g.rotation.y = Math.atan2(-p.tz, p.tx); // asse x locale = direzione di marcia
  const steel = new THREE.MeshStandardMaterial({ color: '#1b1d24', roughness: 0.5, metalness: 0.6 });
  const span = WALL_LAT + 0.8;
  for (const s of [1, -1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.6, 8.4, 0.6), steel);
    leg.position.set(0, 4.2, -s * span);
    g.add(leg);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.6, span * 2 + 0.6), steel);
  beam.position.set(0, 7.6, 0);
  g.add(beam);
  // pannello del logo sul lato da cui arrivano le auto (-x) e dietro
  const c = document.createElement('canvas'); c.width = 1024; c.height = 160;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const draw = () => {
    const x = c.getContext('2d');
    x.fillStyle = '#07080c'; x.fillRect(0, 0, 1024, 160);
    if (logoImg && logoImg.naturalWidth) { const h = 100, w = h * logoImg.naturalWidth / logoImg.naturalHeight; x.drawImage(logoImg, 512 - w / 2, 30, w, h); }
    tex.needsUpdate = true;
  };
  draw();
  if (logoImg && !logoImg.naturalWidth) logoImg.addEventListener('load', draw, { once: true });
  const panelMat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 1 });
  for (const s of [-1, 1]) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(span * 1.1, span * 1.1 * 160 / 1024), panelMat);
    panel.position.set(s * 0.62, 7.6, 0);
    panel.rotation.y = s < 0 ? -Math.PI / 2 : Math.PI / 2;
    g.add(panel);
  }
  // cinque semafori rivolti verso la griglia
  const glowTex = radialTexture();
  const lights = [];
  for (let k = 0; k < 5; k++) {
    const z = (k - 2) * 1.35;
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.3, 0.9), steel);
    box.position.set(-0.75, 5.9, z);
    g.add(box);
    const mat = new THREE.MeshStandardMaterial({ color: '#200204', emissive: '#ff1a2e', emissiveIntensity: 0 });
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.3, 18), mat);
    lens.position.set(-1.01, 5.9, z); lens.rotation.y = -Math.PI / 2;
    g.add(lens);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ff2236', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    glow.position.set(-1.2, 5.9, z); glow.scale.setScalar(2.6);
    g.add(glow);
    lights.push({ mat, glow });
  }
  return {
    group: g,
    /** n: quanti semafori accesi (0..5) */
    set(n) {
      lights.forEach((l, k) => {
        const on = k < n;
        l.mat.emissiveIntensity = on ? 6 : 0;
        l.glow.material.opacity = on ? 0.95 : 0;
      });
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Tribuna lungo il rettilineo del traguardo, con il pubblico (punti colorati)
// ---------------------------------------------------------------------------------------------
function buildGrandstand(T, mobile) {
  const g = new THREE.Group();
  const concrete = new THREE.MeshStandardMaterial({ color: '#23262e', roughness: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#15171d', roughness: 0.6, metalness: 0.5 });
  const TIERS = 9, DEPTH = 1.6, RISE = 0.9, BASE = 2.2;
  const crowd = [], colors = [];
  const palette = ['#ff304f', '#2438d9', '#f3f2ee', '#f3f2ee', '#3a3d4a', '#8a8f9e', '#ffcf5a'].map((c) => new THREE.Color(c));
  const p = {};
  // la tribuna va dal lato esterno del rettilineo (a sinistra nel senso di marcia), da -150 a +170 m
  const from = -150, to = 170, step = 10;
  const side = 1;
  for (let s = from; s < to; s += step) {
    const sc = ((s % T.length) + T.length) % T.length;
    pointAt(T, sc + step / 2, 0, p);
    const ang = Math.atan2(-p.tz, p.tx);
    const sec = new THREE.Group();
    const base = WALL_LAT + 5;
    sec.position.set(p.x + p.tz * side * base, 0, p.z - p.tx * side * base);
    sec.rotation.y = ang;
    for (let k = 0; k < TIERS; k++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(step - 0.2, BASE + k * RISE, DEPTH), concrete);
      b.position.set(0, (BASE + k * RISE) / 2, -(k + 0.5) * DEPTH * side);
      sec.add(b);
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(step, 0.4, TIERS * DEPTH + 2), roofMat);
    roof.position.set(0, BASE + TIERS * RISE + 4.5, -(TIERS * DEPTH / 2) * side);
    roof.rotation.x = 0.06 * side;
    sec.add(roof);
    g.add(sec);
    sec.updateMatrixWorld(true);
    // pubblico: un punto per persona, seduto su ogni gradone
    const per = mobile ? 6 : 12;
    for (let k = 0; k < TIERS; k++) {
      for (let q = 0; q < per; q++) {
        const v = new THREE.Vector3((q / per - 0.5) * (step - 0.8) + Math.random() * 0.3, BASE + k * RISE + 0.45, -(k + 0.45) * DEPTH * side);
        v.applyMatrix4(sec.matrixWorld);
        crowd.push(v.x, v.y, v.z);
        const c = palette[(Math.random() * palette.length) | 0];
        colors.push(c.r, c.g, c.b);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(crowd, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.6, vertexColors: true, sizeAttenuation: true, map: radialTexture(), alphaTest: 0.3, transparent: false }));
  g.add(pts);
  return g;
}

// ---------------------------------------------------------------------------------------------
// Alberi fuori dalla pista (istanze), cielo notturno con stelle e bagliore all'orizzonte
// ---------------------------------------------------------------------------------------------
function buildTrees(T, lamps, mobile) {
  const n = mobile ? 160 : 340;
  const crown = new THREE.ConeGeometry(2.2, 7, 7); crown.translate(0, 6.5, 0);
  const trunk = new THREE.CylinderGeometry(0.25, 0.35, 3, 5); trunk.translate(0, 1.5, 0);
  const crownMesh = new THREE.InstancedMesh(crown, new THREE.MeshStandardMaterial({ color: '#0f2416', roughness: 1 }), n);
  const trunkMesh = new THREE.InstancedMesh(trunk, new THREE.MeshStandardMaterial({ color: '#1e1710', roughness: 1 }), n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3();
  let placed = 0, tries = 0;
  // niente alberi davanti alla tribuna (rettilineo principale, lato esterno)
  const standBox = (x, z) => x > -190 && x < 210 && z < -125 && z > -175;
  const keep = adKeepOut(T);   // né davanti ai cartelloni né sui box
  while (placed < n && tries < n * 30) {
    tries++;
    const x = (Math.random() - 0.5) * 900, z = (Math.random() - 0.5) * 560;
    if (standBox(x, z)) continue;
    if (clearance(T, x, z) < WALL_LAT + 6) continue;
    if (lamps.some((l) => Math.hypot(l.x - x, l.z - z) < 6)) continue;
    if (keep.some((k) => Math.hypot(k.x - x, k.z - z) < k.r)) continue;
    const s = 0.7 + Math.random() * 0.8;
    pos.set(x, 0, z); sc.set(s, s * (0.8 + Math.random() * 0.5), s);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * 6.28);
    m.compose(pos, q, sc);
    crownMesh.setMatrixAt(placed, m); trunkMesh.setMatrixAt(placed, m);
    placed++;
  }
  crownMesh.count = trunkMesh.count = placed;
  const g = new THREE.Group();
  g.add(crownMesh, trunkMesh);
  return g;
}

function buildSky() {
  const geo = new THREE.SphereGeometry(1500, 32, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uHor: { value: FOG.clone() } },
    vertexShader: /* glsl */`varying vec3 vD; void main() { vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      varying vec3 vD; uniform vec3 uHor;
      ${NOISE_GLSL}
      void main() {
        float y = vD.y;
        // colori lineari: l'orizzonte coincide con la nebbia, lo zenit è quasi nero
        vec3 top = vec3(0.0015, 0.002, 0.005), hor = uHor;
        vec3 col = mix(hor, top, smoothstep(0.0, 0.45, y));
        // bagliore della città all'orizzonte
        col += vec3(0.03, 0.012, 0.022) * exp(-max(y, 0.0) * 14.0);
        // stelle: punti piccoli dentro una griglia fine, solo in alto
        vec2 uv = vec2(atan(vD.z, vD.x) * 260.0, y * 420.0);
        vec2 cell = floor(uv), f = fract(uv) - 0.5;
        float on = step(0.993, h21(cell));
        float st = on * (1.0 - smoothstep(0.05, 0.22, length(f))) * smoothstep(0.1, 0.35, y);
        col += st * (0.25 + 0.5 * h21(cell + 7.0));
        if (y < 0.0) col = hor;
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(geo, mat);
  m.renderOrder = -1;
  m.frustumCulled = false;
  return m;
}

let _radial;
export function radialTexture() {
  if (_radial) return _radial;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  _radial = new THREE.CanvasTexture(c);
  return _radial;
}

/** Ambiente per i riflessi sulla carrozzeria: cielo scuro, file di fari alti, LED rossi e blu bassi. */
export function buildEnvironment(renderer) {
  const env = new THREE.Scene();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 12), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'varying vec3 vD; void main(){ float y = vD.y; vec3 c = mix(vec3(0.09,0.1,0.15), vec3(0.015,0.02,0.04), smoothstep(0.0,0.6,y)); if (y < 0.0) c = vec3(0.03,0.032,0.036); gl_FragColor = vec4(c,1.0); }',
  }));
  env.add(sky);
  const white = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.95, 0.85).multiplyScalar(9) });
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const p = new THREE.Mesh(new THREE.PlaneGeometry(7, 3), white);
    p.position.set(Math.cos(a) * 40, 22, Math.sin(a) * 40);
    p.lookAt(0, 0, 0);
    env.add(p);
  }
  for (const [col, y] of [['#ff304f', 2], ['#2438d9', 1.2]]) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(42, 42, 0.8, 48, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(2.5), side: THREE.BackSide }));
    ring.position.y = y;
    env.add(ring);
  }
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(env, 0.03);
  pm.dispose();
  return rt.texture;
}
