// Las Vegas di notte attorno alla Sphere, tutto procedurale.
// Scala: la Sphere reale è larga 157 m e alta 112 m. Qui il raggio è 12 unità (1 unità ≈ 6,5 m), quindi il suolo
// taglia la sfera a y = −5: resta fuori terra il 71% dell'altezza, come l'edificio vero.
// Il guscio esterno è uno schermo a LED: ogni "puck" è un punto luminoso con lo spazio scuro attorno, visibile
// solo da vicino; da lontano i punti si fondono nella loro luminosità media (niente moiré).
// Contenuto del guscio: la scritta ANYMA (il logo ufficiale, ridisegnato dal SVG della pagina) che scorre attorno,
// poi, quando la camera si avvicina, le celle passano una a una a un occhio chiuso che comincia ad aprirsi.
// Attorno: la griglia di strade e lampioni della valle, le torri della Strip alle spalle, il traffico,
// le montagne a ovest, il fascio di luce nel cielo e il bagliore della Sphere sul suolo e sulle facciate.
import * as THREE from 'three';
import { SNOISE, HASH, rng } from './glsl.js';
import { glowTexture } from './nucleus.js';

export const SPHERE_R = 12;
export const GROUND_Y = -5;
// direzione (dal centro della sfera) dell'occhio esterno: verso la camera che arriva da est
export const EYE_DIR = new THREE.Vector3(0, 0.24, 1).normalize();

const HAZE = /* glsl */`
uniform vec3 uCam, uHaze;
vec3 haze(vec3 col, vec3 wp, float k){ float d = length(wp - uCam); return mix(col, uHaze, 1.0 - exp(-d * k)); }
`;

/** Il logo ANYMA della pagina disegnato su una tela: fascia equirettangolare per il guscio. */
function logoTexture() {
  const c = document.createElement('canvas');
  c.width = 2048; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  const svg = document.querySelector('.logo--hero');
  if (svg && window.Path2D) {
    const [vx, vy, vw, vh] = svg.getAttribute('viewBox').split(/\s+/).map(Number);
    const w = 1640, s = w / vw, h = vh * s;
    g.save();
    g.translate((c.width - w) / 2 - vx * s, (c.height - h) / 2 - vy * s);
    g.scale(s, s);
    g.fillStyle = '#fff';
    svg.querySelectorAll('path').forEach((p) => g.fill(new Path2D(p.getAttribute('d'))));
    g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 4;
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

/* ---------------------------------------------------------------- guscio LED ---------------------------------------------------------------- */
function exosphere(u) {
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: /* glsl */`
      varying vec3 vDir, vW, vN;
      void main(){
        vDir = normalize(position);
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */`
      uniform float uTime, uScroll, uEye, uOpen, uBright, uDense, uPulse;
      uniform sampler2D uLogo;
      uniform vec3 uBlue, uSteel, uEyeDir;
      varying vec3 vDir, vW, vN;
      ${SNOISE}
      ${HASH}
      ${HAZE}
      const float PI = 3.14159265;

      // la scritta: due copie attorno alla sfera, centrata poco sopra l'equatore
      float logoAt(vec3 d, vec2 dx, vec2 dy, float lat){
        float lon = atan(d.x, d.z);
        float s = (lon + uScroll) / PI;
        float v = 0.5 + (lat - 0.13) / 0.8;
        float inBand = step(0.0, v) * step(v, 1.0);
        return textureGrad(uLogo, vec2(fract(s), clamp(v, 0.0, 1.0)), dx, dy).r * inBand;
      }

      vec3 anyma(vec3 d, vec2 dx, vec2 dy, float t){
        float lat = asin(clamp(d.y, -1.0, 1.0));
        float lon = atan(d.x, d.z);
        // fondo: metallo liquido blu scuro che scorre piano, bande cromate
        float n = snoise(vec3(d * 1.3 + vec3(0.0, -t * 0.05, t * 0.03)));
        vec3 bg = mix(vec3(0.003, 0.008, 0.026), uBlue * 0.2, smoothstep(-0.35, 0.9, n));
        float band = smoothstep(0.8, 1.0, sin(d.y * 8.0 + n * 2.4 + t * 0.35));
        bg += mix(uBlue, uSteel, 0.45) * band * 0.2;
        bg += uBlue * 0.25 * uPulse * smoothstep(0.2, 1.0, n);
        // lettere cromate: acciaio in basso, bianco in alto, un riflesso che le attraversa
        float L = logoAt(d, dx, dy, lat);
        float sweep = smoothstep(0.9, 1.0, sin((lon + uScroll) * 2.0 - t * 0.8 + lat * 4.0));
        vec3 txt = mix(uSteel * 1.1, vec3(1.7), smoothstep(-0.05, 0.42, lat)) + vec3(0.55, 0.82, 1.0) * sweep * 1.6;
        return mix(bg, txt, L);
      }

      // occhio sul guscio: da chiuso (una linea di luce arcuata) a socchiuso
      vec3 eyeOut(vec3 d, float open, float t){
        vec3 E = uEyeDir;
        vec3 X = normalize(cross(vec3(0.0, 1.0, 0.0), E));
        vec3 Y = cross(E, X);
        float front = step(0.0, dot(d, E));
        vec2 q = vec2(dot(d, X), dot(d, Y)) / 0.64;
        float w = front * smoothstep(1.02, 0.96, abs(q.x));
        float up = 0.5 * open * (1.0 - q.x * q.x), lo = -0.34 * open * (1.0 - q.x * q.x);
        float inEye = w * step(lo, q.y) * step(q.y, up);
        // lo sguardo scende verso chi arriva, l'iride resta in parte sotto la palpebra
        vec2 c = vec2(sin(t * 0.37) * 0.05, -0.04);
        float r = length(q - c);
        float a = atan(q.y - c.y, q.x - c.x);
        float irisR = 0.36, pupilR = 0.12 + 0.015 * sin(t * 1.3);
        vec3 scl = vec3(0.86, 0.84, 0.82) * (1.0 - 0.6 * smoothstep(0.25, 1.0, abs(q.x)));
        float vn = snoise(vec3(q * 9.0, 3.0));
        scl = mix(scl, vec3(0.7, 0.22, 0.2), smoothstep(0.9, 0.98, 1.0 - abs(vn)) * smoothstep(0.35, 0.95, abs(q.x)) * 0.4);
        scl = mix(scl, vec3(0.78, 0.42, 0.42), smoothstep(0.8, 0.98, abs(q.x)) * 0.55);
        float rr = clamp((r - pupilR) / (irisR - pupilR), 0.0, 1.0);
        float fib = 0.5 + 0.5 * (snoise(vec3(a * 14.0, r * 3.0, 1.0)) * 0.6 + snoise(vec3(a * 42.0, r * 9.0, 2.0)) * 0.4);
        vec3 iris = mix(vec3(0.55, 0.86, 1.0) * 1.15, uBlue * 0.85, smoothstep(0.0, 0.9, rr));
        iris = mix(iris, uSteel * 1.15, smoothstep(0.24, 0.31, rr) * smoothstep(0.42, 0.33, rr) * 0.55);
        iris *= (0.5 + 0.7 * fib) * (1.0 - 0.8 * smoothstep(0.8, 1.0, rr));
        vec3 e = mix(scl, iris, step(r, irisR));
        e = mix(e, vec3(0.004), smoothstep(pupilR + 0.008, pupilR - 0.008, r));
        e *= mix(0.3, 1.0, smoothstep(0.0, 0.2, up - q.y));
        e += vec3(1.15) * smoothstep(0.075, 0.035, length((q - c - vec2(-0.12, 0.12)) * vec2(1.0, 1.35)));
        // bordo bagnato delle palpebre
        float edge = w * (0.35 * exp(-abs(q.y - up) * 60.0) + 0.5 * exp(-abs(q.y - lo) * 90.0));
        vec3 bg = vec3(0.004, 0.006, 0.016) + uBlue * 0.05 * (0.5 + 0.5 * snoise(d * 3.0 + vec3(0.0, 0.0, t * 0.05)));
        vec3 col = mix(bg, e * 1.15, inEye);
        col += vec3(0.7, 0.85, 1.0) * edge;
        return col;
      }

      void main(){
        vec3 d = normalize(vDir);
        float lat = asin(clamp(d.y, -1.0, 1.0));
        float lon = atan(d.x, d.z);
        // celle LED per anelli di latitudine
        float cs = PI / uDense;
        float row = floor(lat / cs);
        float latc = (row + 0.5) * cs;
        float gx = lon * cos(latc) / cs;
        vec2 g = vec2(gx, lat / cs);
        vec2 fw = fwidth(g);
        float px = max(fw.x, fw.y);
        float lonc = (floor(gx) + 0.5) * cs / cos(latc);
        vec3 cd = vec3(cos(latc) * sin(lonc), sin(latc), cos(latc) * cos(lonc));
        // da vicino il contenuto è quantizzato sulla cella (si vedono i pixel), da lontano è continuo
        float quant = 1.0 - smoothstep(0.18, 0.4, px);
        vec3 qd = normalize(mix(d, cd, quant));
        // gradienti della texture calcolati sulla coordinata continua (niente cucitura al giro della scritta)
        vec2 su = vec2((lon + uScroll) / PI, 0.5 + (lat - 0.13) / 0.8);
        vec2 dx = dFdx(su) * (1.0 - quant), dy = dFdy(su) * (1.0 - quant);

        vec3 a = anyma(qd, dx, dy, uTime);
        vec3 e = eyeOut(qd, uOpen, uTime);
        // passaggio a blocchi (come un cambio di contenuto sullo schermo vero) con un bordo che si accende
        vec2 blk = floor(vec2(lon * cos(lat), lat) / (PI / 70.0));
        float h = hash21(blk) * 0.9 + 0.05;
        float k = step(h, uEye);
        vec3 col = mix(a, e, k);
        col += vec3(0.7, 0.85, 1.0) * (1.0 - smoothstep(0.0, 0.05, abs(h - uEye))) * step(0.01, uEye) * step(uEye, 0.99) * 0.9;

        // i LED sono direzionali: verso il bordo apparente la sfera si scurisce
        vec3 v = normalize(uCam - vW);
        float ndv = max(dot(normalize(vN), v), 0.0);
        col *= mix(0.28, 1.0, pow(ndv, 0.55));
        // punti LED con lo spazio scuro attorno; da lontano la loro media
        float dotm = smoothstep(0.5, 0.3, length(fract(g) - 0.5));
        float far = smoothstep(0.22, 0.6, px);
        float mask = mix(dotm * 1.45 + 0.025, 0.62, far);
        col *= mask * uBright;
        // la struttura tra i puck riflette appena il cielo
        col += uHaze * 0.08 * pow(1.0 - ndv, 3.0);
        col = haze(col, vW, 0.0018);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(SPHERE_R + 0.04, 160, 112), mat);
  mesh.renderOrder = 1;
  return mesh;
}

/* ---------------------------------------------------------------- suolo della valle ---------------------------------------------------------------- */
function ground(u) {
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: /* glsl */`varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`
      uniform vec3 uGlow; uniform float uGlowAmt, uTime;
      varying vec3 vW;
      ${HASH}
      ${HAZE}
      // linea filtrata: copertura esatta da vicino, media del periodo da lontano
      float lines(float x, float period, float w, float fw){
        float d = abs(fract(x / period + 0.5) - 0.5) * period;
        float c = clamp((w - d) / max(fw, 1e-4) + 0.5, 0.0, 1.0);
        return mix(c, 2.0 * w / period, smoothstep(period * 0.12, period * 0.45, fw));
      }
      void main(){
        vec2 p = vW.xz;
        float r = length(p);
        float fw = length(fwidth(p));
        // fondo: asfalto e deserto, isolati più o meno accesi
        vec2 blk = floor(p / 8.0);
        float hb = hash21(blk);
        vec3 col = vec3(0.008, 0.008, 0.011) + vec3(0.02, 0.014, 0.01) * step(0.78, hb) * (0.5 + hb);
        // strade: arterie ogni 32 unità, vie ogni 8
        float art = max(lines(p.x, 32.0, 0.55, fw), lines(p.y, 32.0, 0.55, fw));
        float str = max(lines(p.x, 8.0, 0.16, fw), lines(p.y, 8.0, 0.16, fw));
        col += vec3(1.0, 0.6, 0.28) * str * 0.018 + vec3(1.0, 0.8, 0.6) * art * 0.05;
        // lampioni al sodio lungo le vie, a LED bianchi sulle arterie; isolati più o meno illuminati
        float lit = 0.35 + 0.9 * hash21(blk + 3.7);
        float lx = lines(p.x, 8.0, 0.2, fw) * lines(p.y, 1.4, 0.09, fw);
        float lz = lines(p.y, 8.0, 0.2, fw) * lines(p.x, 1.4, 0.09, fw);
        col += vec3(1.0, 0.58, 0.26) * (lx + lz) * 1.5 * lit;
        float ax = lines(p.x, 32.0, 0.4, fw) * lines(p.y, 1.6, 0.07, fw);
        float az = lines(p.y, 32.0, 0.4, fw) * lines(p.x, 1.6, 0.07, fw);
        col += vec3(1.0, 0.9, 0.78) * (ax + az) * 1.1 * (0.6 + 0.6 * hash21(floor(p / 32.0)));
        // tappeto di luci minute: case, insegne, parcheggi (un punto ogni tanto in celle da 1,6 unità)
        vec2 sc = floor(p / 1.6);
        float hs = hash21(sc + 11.0);
        vec2 so = (vec2(hash21(sc + 1.3), hash21(sc + 2.9)) * 0.7 + 0.15) * 1.6;
        float sd = length(p - sc * 1.6 - so);
        float sp = clamp((0.07 - sd) / max(fw, 1e-4) + 0.5, 0.0, 1.0);
        sp = mix(sp, 0.012, smoothstep(0.2, 0.7, fw)) * step(0.55, hs);
        col += mix(vec3(1.0, 0.62, 0.3), vec3(0.8, 0.88, 1.0), step(0.85, hs)) * sp * 1.6 * smoothstep(19.0, 24.0, r);
        // la Strip, alle spalle della Sphere: un nastro di luce bianca e oro
        float strip = clamp((1.4 - abs(p.y + 45.0)) / max(fw, 1e-4) + 0.5, 0.0, 1.0);
        col += vec3(1.0, 0.82, 0.58) * strip * 0.32;
        // piazzale attorno alla Sphere: cemento chiaro, illuminato dallo schermo
        float plaza = 1.0 - smoothstep(19.0, 21.0, r);
        col = mix(col, vec3(0.03, 0.03, 0.035), plaza * 0.9);
        float spill = 1.0 / (1.0 + pow(max(r - 10.6, 0.0) * 0.15, 2.0));
        col += uGlow * uGlowAmt * spill * (0.35 + 0.65 * plaza);
        col = haze(col, vW, 0.0062);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = GROUND_Y;
  return m;
}

/* ---------------------------------------------------------------- edifici ---------------------------------------------------------------- */
function buildings(u, R, count) {
  const list = [];
  const add = (x, z, w, d, h, style, rot = 0) => list.push({ x, z, w, d, h, style, rot });
  // alle spalle della Sphere, tra lei e la Strip: le due torri del resort accanto e il loro basamento
  add(-9, -31, 9, 3.2, 26, 2, 0.25);
  add(7, -34, 8, 3, 23, 2, -0.2);
  add(-1, -25, 18, 7, 2.6, 0);
  // la Strip: resort a gruppi di una-quattro torri, separati da basamenti e parcheggi
  for (let cx = -230; cx < 230; cx += 17 + R() * 12) {
    const west = R() < 0.72;
    const center = 1 - Math.min(1, Math.abs(cx) / 200);
    const nT = 1 + Math.floor(R() * (2 + center * 2));
    const z0 = west ? -52 - R() * 22 : -37 - R() * 3;
    const style = R() < 0.2 ? 1 : R() < 0.55 ? 2 : 0;
    for (let k = 0; k < nT; k++) {
      const h = (west ? 6 : 3) + Math.pow(R(), 1.4) * (west ? 22 : 9) * (0.5 + 0.5 * center);
      add(cx + (R() - 0.5) * 10, z0 - R() * 10, 2.4 + R() * 4, 2 + R() * 3, h, style, (R() - 0.5) * 1.2);
    }
    add(cx, z0 + 2, 10 + R() * 6, 6 + R() * 4, 0.8 + R() * 1.4, 0, (R() - 0.5) * 0.2);
  }
  // il resto della valle: blocchi bassi fino all'orizzonte e qualche torre isolata, lontano dal percorso della camera
  let guard = 0;
  while (list.length < count && guard++ < count * 20) {
    const a = R() * Math.PI * 2;
    const r = 24 + Math.pow(R(), 0.8) * 300;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (z > 8 && Math.abs(x) < 60 + (z - 8) * 0.8) continue; // corridoio della camera a est
    if (Math.abs(z + 45) < 3) continue; // il viale
    const tall = R() < 0.012 && z < 10 && r < 160;
    const h = tall ? 7 + R() * 12 : 0.4 + Math.pow(R(), 2.5) * 2.6;
    add(x, z, 2 + R() * 5, 2 + R() * 5, h, tall ? (R() < 0.3 ? 1 : 0) : 0);
  }

  const geo = new THREE.BoxGeometry(1, 1, 1);
  geo.translate(0, 0.5, 0);
  const n = list.length;
  const info = new Float32Array(n * 4);
  const crown = new Float32Array(n * 3);
  const PAL = [[1, 0.86, 0.6], [1, 0.7, 0.35], [1, 0.86, 0.6], [0.45, 0.72, 1], [0.95, 0.5, 0.75], [0.95, 0.95, 1]];
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: /* glsl */`
      attribute vec4 aInfo; attribute vec3 aCrown;
      varying vec3 vW, vN, vCrown; varying vec4 vInfo; varying float vH;
      void main(){
        vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vW = w.xyz;
        vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
        vInfo = aInfo; vCrown = aCrown; vH = length(instanceMatrix[1].xyz);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uGlow; uniform float uGlowAmt, uTime, uGround;
      varying vec3 vW, vN, vCrown; varying vec4 vInfo; varying float vH;
      ${HASH}
      ${HAZE}
      void main(){
        vec3 n = normalize(vN);
        float hgt = vW.y - uGround;
        float rel = hgt / vH;
        float seed = vInfo.x, style = vInfo.y, litBias = vInfo.z;
        vec3 col;
        if (n.y > 0.5) {
          // tetto: scuro, qualche luce di servizio
          col = vec3(0.012, 0.012, 0.016) + vCrown * 0.08;
        } else {
          vec2 tg = normalize(vec2(-n.z, n.x));
          float uu = dot(vW.xz, tg);
          vec2 gc = vec2(uu / 0.3, hgt / 0.48);
          vec2 cell = floor(gc);
          vec2 f = fract(gc);
          float hw = hash21(cell + seed * 37.1);
          float lit = step(0.7 - litBias, hw);
          vec3 wc = mix(vec3(1.0, 0.76, 0.46), vec3(0.72, 0.84, 1.0), step(0.72, hash21(cell + 7.3)));
          float win = step(0.14, f.x) * step(f.x, 0.86) * step(0.22, f.y) * step(f.y, 0.82);
          float px = max(fwidth(gc.x), fwidth(gc.y));
          float far = smoothstep(0.25, 0.8, px);
          float wl = mix(win * lit, (0.24 + litBias) * 0.45, far);
          if (style > 1.5) {
            // torre chiara illuminata dal basso
            col = vec3(0.2, 0.15, 0.1) * (0.12 + 0.8 * pow(1.0 - rel, 1.8)) + wc * wl * 0.55;
          } else if (style > 0.5) {
            // vetro dorato: riflette i fari del piano terra, più caldo in basso
            col = vec3(0.4, 0.25, 0.08) * (0.06 + 0.42 * pow(1.0 - rel, 2.5)) + wc * wl * 0.2;
          } else {
            col = vec3(0.01, 0.011, 0.016) + wc * wl * 0.5;
          }
          // corona luminosa in cima, tipica degli hotel
          col += vCrown * smoothstep(0.955, 0.965, rel) * step(rel, 0.985) * 0.75;
          // piano terra: insegne e vetrine
          col += vec3(1.0, 0.75, 0.45) * step(hgt, 0.3) * 0.22;
        }
        // la luce della Sphere sulle facciate rivolte verso di lei
        vec3 L = normalize(vec3(0.0, 0.0, 0.0) - vW);
        float dd = length(vW);
        col += uGlow * uGlowAmt * max(dot(n, L), 0.0) * 70.0 / (dd * dd + 40.0);
        col = haze(col, vW, 0.0045);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, n);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const tops = [];
  list.forEach((b, i) => {
    q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, b.rot);
    m4.compose(p.set(b.x, GROUND_Y, b.z), q, s.set(b.w, b.h, b.d));
    mesh.setMatrixAt(i, m4);
    info.set([R(), b.style, (R() - 0.5) * 0.3, 0], i * 4);
    const hasCrown = b.h > 9 && R() < 0.55;
    const c = PAL[Math.floor(R() * PAL.length)];
    crown.set(hasCrown ? c : [0, 0, 0], i * 3);
    if (b.h > 12) tops.push([b.x, GROUND_Y + b.h + 0.3, b.z]);
  });
  geo.setAttribute('aInfo', new THREE.InstancedBufferAttribute(info, 4));
  geo.setAttribute('aCrown', new THREE.InstancedBufferAttribute(crown, 3));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.frustumCulled = false;
  return { mesh, tops };
}

/* ---------------------------------------------------------------- luci puntiformi: traffico e segnali aerei ---------------------------------------------------------------- */
function points(u, R, tops, count) {
  // corsie: [x0, z0, dx, dz, lunghezza]
  const lanes = [
    [-200, 22, 1, 0, 400], [200, 22.6, -1, 0, 400], // il viale davanti alla Sphere
    [-200, -43.6, 1, 0, 400], [200, -44.4, -1, 0, 400], [-200, -45.6, 1, 0, 400], [200, -46.4, -1, 0, 400], // la Strip
    [-26, -200, 0, 1, 400], [-26.6, 200, 0, -1, 400], [64, -200, 0, 1, 400], [64.6, 200, 0, -1, 400],
    [-300, 96, 1, 0, 600], [300, 96.6, -1, 0, 600], [-96, -300, 0, 1, 600], [-96.6, 300, 0, -1, 600],
    [-300, 160, 1, 0, 600], [300, 160.6, -1, 0, 600], [128, -300, 0, 1, 600], [128.6, 300, 0, -1, 600],
  ];
  const N = count + tops.length;
  const pos = new Float32Array(N * 3), lane = new Float32Array(N * 4), kind = new Float32Array(N * 2);
  for (let i = 0; i < count; i++) {
    const L = lanes[i % lanes.length];
    pos.set([L[0], GROUND_Y + 0.06, L[1]], i * 3);
    lane.set([L[2], L[3], L[4], R()], i * 4);
    kind.set([L[2] + L[3] > 0 ? 0 : 1, 0.8 + R() * 0.4], i * 2); // 0 fari, 1 luci posteriori
  }
  tops.forEach((t, j) => {
    const i = count + j;
    pos.set(t, i * 3);
    lane.set([0, 0, 0, R()], i * 4);
    kind.set([2, 1], i * 2);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aLane', new THREE.BufferAttribute(lane, 4));
  g.setAttribute('aKind', new THREE.BufferAttribute(kind, 2));
  const mat = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      uniform float uTime, uPix;
      attribute vec4 aLane; attribute vec2 aKind;
      varying vec3 vC; varying vec3 vW;
      void main(){
        vec3 p = position;
        float a = 1.0;
        if (aKind.x < 1.5) {
          // auto: scorrono lungo la corsia a velocità diverse, in gruppi come ai semafori
          float s = fract(aLane.w + uTime * 0.011 * aKind.y);
          float platoon = step(0.35, fract(aLane.w * 7.0 + floor(s * 9.0) * 0.37));
          p.xz += aLane.xy * s * aLane.z;
          a = platoon;
          vC = aKind.x < 0.5 ? vec3(1.0, 0.93, 0.8) * 1.4 : vec3(1.0, 0.12, 0.05) * 1.2;
        } else {
          // luci rosse sui tetti delle torri, lampeggiano
          a = step(0.55, fract(uTime * 0.6 + aLane.w));
          vC = vec3(1.0, 0.08, 0.04) * 2.0;
        }
        vec4 mv = viewMatrix * modelMatrix * vec4(p, 1.0);
        vW = (modelMatrix * vec4(p, 1.0)).xyz;
        gl_Position = projectionMatrix * mv;
        gl_PointSize = a * clamp(uPix * 26.0 / -mv.z, 1.2, 5.0);
        vC *= a;
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vC; varying vec3 vW;
      ${HAZE}
      void main(){
        float d = length(gl_PointCoord - 0.5);
        float k = smoothstep(0.5, 0.0, d);
        float f = exp(-length(vW - uCam) * 0.0045);
        gl_FragColor = vec4(vC * k * f, 1.0);
      }`,
  });
  const pts = new THREE.Points(g, mat);
  pts.frustumCulled = false;
  return pts;
}

/* ---------------------------------------------------------------- montagne, fascio, basamento ---------------------------------------------------------------- */
function mountains(u, R) {
  const SEG = 360, RAD = 420;
  const pos = [];
  const idx = [];
  for (let i = 0; i <= SEG; i++) {
    const a = (i / SEG) * Math.PI * 2;
    const x = Math.cos(a) * RAD, z = Math.sin(a) * RAD;
    // più alte a ovest (−z): la catena dietro la Strip; basse colline a est
    const west = Math.max(0, -Math.sin(a));
    const n = Math.sin(a * 7.0 + 1.3) * 0.5 + Math.sin(a * 17.0 + 0.4) * 0.28 + Math.sin(a * 41.0) * 0.12 + Math.sin(a * 93.0 + 2.0) * 0.05;
    const h = 5 + west * 30 + (n + 0.6) * (6 + west * 12);
    pos.push(x, GROUND_Y - 3, z, x, GROUND_Y + h, z);
    if (i < SEG) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.DoubleSide,
    vertexShader: /* glsl */`varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`
      uniform float uGround;
      varying vec3 vW;
      ${HAZE}
      void main(){
        float h = clamp((vW.y - uGround) / 48.0, 0.0, 1.0);
        vec3 col = mix(vec3(0.02, 0.016, 0.02), vec3(0.008, 0.009, 0.016), h);
        col = mix(col, uHaze, 0.55 * (1.0 - h));
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  return new THREE.Mesh(g, mat);
}

function skyBeam(u) {
  const g = new THREE.CylinderGeometry(0.4, 0.4, 330, 12, 1, true);
  g.translate(0, 165, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: /* glsl */`varying float vY; varying vec3 vN, vW; void main(){ vY = position.y / 330.0; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`
      uniform float uOn;
      varying float vY; varying vec3 vN, vW;
      ${HAZE}
      void main(){
        float core = pow(abs(dot(normalize(vN), normalize(uCam - vW))), 2.0);
        float a = pow(1.0 - vY, 1.6) * core * uOn;
        gl_FragColor = vec4(vec3(0.75, 0.85, 1.0) * a * 0.9, 1.0);
      }`,
  });
  const m = new THREE.Mesh(g, mat);
  m.position.set(150, GROUND_Y, -190);
  return m;
}

function base(u) {
  // basamento attorno al piede della sfera: atri vetrati con luce calda e montanti
  const g = new THREE.CylinderGeometry(11.55, 11.8, 1.5, 160, 1, true);
  g.translate(0, GROUND_Y + 0.75, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: /* glsl */`varying vec3 vW; varying vec2 vUv; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`
      uniform vec3 uGlow; uniform float uGlowAmt;
      varying vec3 vW; varying vec2 vUv;
      ${HAZE}
      void main(){
        float mull = smoothstep(0.8, 0.9, fract(vUv.x * 220.0));
        float band = step(0.18, vUv.y) * step(vUv.y, 0.7);
        vec3 col = vec3(0.015, 0.015, 0.018);
        col += vec3(1.0, 0.78, 0.52) * band * (1.0 - mull) * 0.14;
        col += uGlow * uGlowAmt * 0.5 * smoothstep(0.6, 1.0, vUv.y);
        col = haze(col, vW, 0.0062);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const ring = new THREE.Mesh(g, mat);
  const cap = new THREE.Mesh(new THREE.RingGeometry(10.9, 11.6, 160), new THREE.MeshBasicMaterial({ color: '#06070a' }));
  cap.rotation.x = -Math.PI / 2;
  cap.position.y = GROUND_Y + 1.5;
  const grp = new THREE.Group();
  grp.add(ring, cap);
  return grp;
}

/* ---------------------------------------------------------------- insieme ---------------------------------------------------------------- */
export function createVegas({ tier = 'high' } = {}) {
  const R = rng(1977);
  const u = {
    uTime: { value: 0 }, uScroll: { value: 0 }, uEye: { value: 0 }, uOpen: { value: 0 }, uBright: { value: 1.7 },
    uDense: { value: tier === 'low' ? 520 : 760 }, uPulse: { value: 0 }, uOn: { value: 1 }, uPix: { value: 1 },
    uLogo: { value: logoTexture() },
    uBlue: { value: new THREE.Color('#2bb2fc') }, uSteel: { value: new THREE.Color('#c0ccda') },
    uEyeDir: { value: EYE_DIR.clone() },
    uCam: { value: new THREE.Vector3() }, uHaze: { value: new THREE.Color('#1b1420') },
    uGlow: { value: new THREE.Color('#3f8fd8') }, uGlowAmt: { value: 1 }, uGround: { value: GROUND_Y },
  };
  const group = new THREE.Group();
  const shell = exosphere(u);
  const city = buildings(u, R, tier === 'low' ? 380 : tier === 'mid' ? 560 : 760);
  const traffic = points(u, R, city.tops, tier === 'low' ? 360 : 900);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#5fb6ff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.3 }));
  halo.scale.setScalar(64);
  halo.position.y = 1;
  const beam = skyBeam(u);
  const beamGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#bcd6ff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.5 }));
  beamGlow.position.set(150, GROUND_Y + 2, -190);
  beamGlow.scale.setScalar(14);
  group.add(ground(u), city.mesh, base(u), shell, traffic, mountains(u, R), beam, beamGlow, halo);
  u.uOn.value = 1;

  const cA = new THREE.Color('#2f7fd0'), cB = new THREE.Color('#9fc4ea'), tmp = new THREE.Color();
  return {
    group, shell, u,
    /**
     * @param s { t, cam, pix, scroll, eye (0..1 passaggio all'occhio), open (apertura dell'occhio esterno), pulse }
     */
    update(s) {
      u.uTime.value = s.t;
      u.uCam.value.copy(s.cam);
      u.uPix.value = s.pix;
      u.uScroll.value = s.scroll;
      u.uEye.value = s.eye;
      u.uOpen.value = s.open;
      u.uPulse.value = s.pulse || 0;
      // il colore della luce che la Sphere getta attorno segue il contenuto dello schermo
      tmp.copy(cA).lerp(cB, s.eye);
      u.uGlow.value.copy(tmp);
      u.uGlowAmt.value = (0.75 + 0.35 * (s.pulse || 0)) * (1 - s.eye * 0.35);
      halo.material.color.copy(tmp);
      halo.material.opacity = 0.26 * (1 - s.eye * 0.4);
    },
  };
}
