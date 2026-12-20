// MINIMA — microcar in 3D vero, modellate in codice (nessun GLB, nessuna foto sulla vernice).
// Scocca: un loft di sezioni trasversali lungo l'asse dell'auto. Per ogni auto sono disegnate a mano, in percentuali
// del profilo laterale (media/<auto>-lato.webp), la sagoma chiusa del fianco (cofano, parabrezza, tetto, lunotto, coda,
// fondo), la linea di cintura e i passaruota; la pianta è una superellisse con muso e coda propri. Ogni sezione è fatta
// di tratti fissi (fondo, fianco, spalla, padiglione, tetto), così la superficie resta liscia anche con poche suddivisioni.
// Di lato la sagoma combacia con l'immagine dello slider. La scocca è divisa in due gusci puliti in mezzeria.
// Vetri, cromature, guarnizioni, linee delle portiere e seconde tinte vengono da una maschera vista di fianco
// (media/<auto>-maschere.png) e, per parabrezza, lunotto, tetto in tela e abitacolo aperto, da campi di distanza
// calcolati sulla sezione: i vetri sono una superficie a parte, incassata di qualche millimetro.
// Ruote, fari, paraurti, maniglie, portapacchi, valigia, parabrezza e capote della Knop sono geometrie vere.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function webglOK() {
  if (/[?&]nowebgl\b/.test(location.search)) return false;
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { return false; }
}

const MOB = window.matchMedia('(max-width: 760px)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/* ------------------------------------------------------------------ sagome (percentuali del profilo: x da sinistra, y dall'alto) */
const SHAPES = {
  nocciola: {
    paint: '#8fa187', roof: '#ece4d3', low: null, inner: '#d9cfbb',
    outline: [[2.7, 64], [2.9, 58], [3.6, 52.5], [5, 48.8], [7.5, 46], [10.5, 43.6], [15, 41], [19.5, 38.8], [23, 37], [25, 33.5], [27.5, 28], [30, 22], [32.5, 15], [34.5, 9.5], [36, 6], [38, 3.6], [42, 1.8], [47, 0.6], [52, 0.3], [57, 0.8], [62, 2.3], [66, 4.8], [69, 7.6], [72, 11.4], [75, 16.6], [78, 22.4], [80.5, 27.4], [82.5, 31], [85, 35.3], [88, 39.6], [91, 44.6], [93.5, 49.8], [95.6, 55.5], [97.2, 61], [98.1, 66.5], [98.3, 71], [98, 75], [97.2, 78.6],
      [95.5, 80.8], [92, 81.6], [88, 82.6], [72, 85.4], [50, 85.7], [28, 85.4], [12, 83], [7, 81.8], [4.5, 80.6], [3.2, 78.5], [2.7, 74], [2.6, 69]],
    belt: 38.9, ws: [23.4, 35.8], rw: [70.4, 81], sunroof: [39.5, 65.5],
    pF: 3.0, pR: 3.2, tumble: 0.05, cabBase: 0.93, cabRoof: 0.75, hcr: 0.12, nr: 2.3, crown: 0.035, rs: 0.045, side: 0.42, nb: 2.6,
    arch: 1.25, raise: 0.08, track: 0.8, pillar: 0.075,
    lamp: [5.3, 56.4, 0.074, 0.64], tail: [97.7, 59, 0.042, 0.66], bumper: [74.6, 74.4], handles: [[61.2, 45.2]],
    seats: [[57, 2, 0.44]],
  },
  pfiff: {
    paint: '#efcb6b', roof: null, low: '#ece4d1', inner: '#d6c6a2',
    outline: [[3.6, 60], [3.7, 53], [4.3, 48.3], [5.8, 45.2], [8.5, 42.8], [12, 41.4], [15.5, 40.2], [17.3, 39], [18.6, 35.5], [20.5, 30], [22.5, 24], [24.6, 17.5], [26.3, 11.8], [27.6, 7.8], [29.5, 4.8], [32.5, 2.8], [38, 1.2], [45, 0.4], [55, 0.2], [65, 0.6], [72, 1.6], [77, 3.4], [80.2, 6.2], [82, 9.4], [83.5, 14], [85.5, 21], [87.5, 29], [89.3, 36.6], [90.8, 40.4], [92.8, 45], [94.6, 50.8], [95.9, 57], [96.8, 64], [97.2, 71], [97, 77], [96.2, 80.4],
      [93, 81.6], [88, 82.4], [72, 85.2], [50, 85.4], [28, 85.2], [12, 82.4], [7, 81.6], [4.4, 80.4], [3.7, 76], [3.6, 68]],
    belt: 38.9, ws: [17.3, 28.2], rw: [81.6, 89.6], sunroof: null,
    pF: 3.8, pR: 4.2, tumble: 0.04, cabBase: 0.95, cabRoof: 0.85, hcr: 0.085, nr: 3.2, crown: 0.03, rs: 0.04, side: 0.4, nb: 3,
    arch: 1.24, raise: 0.07, track: 0.84, pillar: 0.07,
    lamp: [3.4, 53.8, 0.071, 0.62], tail: [96.9, 59.2, 0.045, 0.64], bumper: [75.4, 75.6], handles: [[26.6, 45.4], [81, 45.4]],
    seats: [[44, 2, 0.44], [68, 3, 0.38]],
  },
  knop: {
    paint: '#87bdb8', roof: null, low: null, inner: '#3b302a',
    outline: [[3.4, 68], [3.6, 62], [4.4, 56.5], [6, 51.5], [8.5, 47], [11.5, 43], [14.5, 39.6], [18, 35.8], [22, 32.4], [26, 30.2], [30, 28.8], [34, 28], [37, 27.6], [39, 27.9], [40.6, 30.2], [42.2, 33.4], [44.6, 36.3], [47.5, 37.9], [52, 38.5], [60, 38.6], [64, 38], [66.2, 36], [68, 33.6], [71, 32.2], [76, 31.4], [82, 31.4], [86, 32.4], [89, 34.6], [91.6, 38.4], [93.8, 43.2], [95.6, 49], [96.8, 55.5], [97.5, 62], [97.4, 68.5], [96.6, 73.5], [95.2, 76.4],
      [93, 77.6], [88, 78.2], [70, 78.4], [50, 78.6], [30, 78.4], [12, 77], [7, 76.2], [4.5, 74.6], [3.6, 71]],
    belt: 0, ws: null, rw: null, sunroof: null, cockpit: [40.4, 66.6],
    pF: 2.4, pR: 2.6, tumble: 0.05, cabBase: 1, cabRoof: 1, hcr: 0.05, nr: 2.4, crown: 0.04, rs: 0.05, side: 0.45, nb: 2.6,
    arch: 1.27, raise: 0.08, track: 0.86, pillar: 0.07, front: [0.8, 36, 46], steer: [44.5, 25],
    pods: { x: [3.5, 35.5], top: [[3.5, 66], [4.3, 58], [6.2, 51], [8.8, 46.6], [12, 43.8], [16, 42.4], [20, 42.3], [24, 43.6], [28, 47], [31.5, 52.5], [33.8, 60], [35.3, 70]], zc: 0.73, w: 0.27 },
    lamp: [7.6, 41.2, 0.078, 0.73], tail: [97.3, 55, 0.045, 0.66], bumper: [68.4, 69], handles: [],
    seats: [[60.5, 1, 0.33]],
  },
  bolha: {
    paint: '#e9776f', roof: '#ece4d3', low: null, inner: '#d9cfbb',
    outline: [[1.9, 66], [2.1, 59.5], [2.9, 54], [4.5, 49.5], [7, 45.6], [10.5, 42], [14.5, 38.8], [18.5, 35.6], [21.5, 33.2], [23.5, 29.6], [26, 23.4], [28.6, 16.6], [30.8, 11.4], [32.6, 7.8], [35, 5], [38.5, 3], [43, 1.6], [48, 0.9], [53, 1], [57.5, 1.8], [61, 3.4], [63.6, 5.6], [65.8, 9], [68.5, 13.8], [72, 19.6], [75.6, 25.6], [78.4, 30.6], [80, 33.6], [82.5, 37], [86, 41.4], [89.6, 46.4], [92.8, 51.4], [95.4, 56.6], [97.2, 62], [98.2, 67.2], [98.4, 72], [98, 76.2], [96.8, 79.4],
      [94, 80.8], [89, 81.8], [72, 83.8], [50, 84.3], [28, 84], [12, 82], [7, 81.2], [4.2, 79.6], [2.4, 76], [1.9, 71]],
    belt: 35.7, ws: [21.6, 32.4], rw: [65, 79.6], sunroof: null,
    pF: 2.9, pR: 2.4, tumble: 0.05, cabBase: 0.91, cabRoof: 0.7, hcr: 0.13, nr: 2.2, crown: 0.04, rs: 0.045, side: 0.44, nb: 2.5,
    arch: 1.2, raise: 0.07, track: 0.8, pillar: 0.07, tailTaper: 0.18,
    lamp: [2.9, 58.6, 0.073, 0.62], tail: [97.9, 61.6, 0.04, 0.6], bumper: [72.6, 72.6], handles: [[56.3, 43.2]],
    seats: [[47, 2, 0.42], [62.5, 3, 0.26]],
  },
};

/* ------------------------------------------------------------------ materiali condivisi */
const MAT = {};
function mats() {
  if (MAT.chrome) return MAT;
  MAT.chrome = new THREE.MeshPhysicalMaterial({ color: '#dfe1df', metalness: 1, roughness: 0.14, clearcoat: 0.3 });
  MAT.rubber = new THREE.MeshStandardMaterial({ color: '#1c1b1a', roughness: 0.9, metalness: 0 });
  MAT.white = new THREE.MeshStandardMaterial({ color: '#ece3cf', roughness: 0.6 });
  MAT.rim = new THREE.MeshPhysicalMaterial({ color: '#e8dec6', roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.2 });
  MAT.slot = new THREE.MeshStandardMaterial({ color: '#2b2621', roughness: 0.85 });
  MAT.dark = new THREE.MeshStandardMaterial({ color: '#1e1c1a', roughness: 0.95 });
  MAT.lens = new THREE.MeshPhysicalMaterial({ color: '#f7f3e8', emissive: '#fff1d2', emissiveIntensity: 0.3, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03 });
  MAT.reflector = new THREE.MeshStandardMaterial({ color: '#cfd2d0', metalness: 1, roughness: 0.22 });
  MAT.tail = new THREE.MeshPhysicalMaterial({ color: '#a3201f', emissive: '#4a0606', emissiveIntensity: 0.6, roughness: 0.1, clearcoat: 1 });
  MAT.leather = new THREE.MeshPhysicalMaterial({ color: '#9a5a2e', roughness: 0.55, sheen: 0.6, sheenRoughness: 0.5, sheenColor: new THREE.Color('#d8a070'), clearcoat: 0.25, clearcoatRoughness: 0.5 });
  MAT.strap = new THREE.MeshStandardMaterial({ color: '#5e3519', roughness: 0.7 });
  MAT.canvas = new THREE.MeshPhysicalMaterial({ color: '#d9c7a2', roughness: 0.92, sheen: 1, sheenRoughness: 0.7, sheenColor: new THREE.Color('#fff5df') });
  MAT.screen = new THREE.MeshPhysicalMaterial({ color: '#cfe0df', roughness: 0.03, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.6 });
  return MAT;
}
const std = (color, roughness = 0.7, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

/* vernice e vetri: un solo shader che legge la maschera di fianco e i campi di distanza della sezione */
function paintMaterial(sp, mask, L, H, glass) {
  const m = glass
    ? new THREE.MeshPhysicalMaterial({ color: '#33403f', roughness: 0.04, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.46, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.5 })
    : new THREE.MeshPhysicalMaterial({ color: sp.paint, roughness: 0.36, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.07, side: THREE.DoubleSide });
  const U = {
    uMask: { value: mask }, uL: { value: L }, uH: { value: H }, uInset: { value: glass ? 0.009 : 0 }, uGlass: { value: glass ? 1 : 0 },
    uRoof: { value: new THREE.Color(sp.roof || sp.paint) }, uLow: { value: new THREE.Color(sp.low || sp.paint) }, uIn: { value: new THREE.Color(sp.inner) },
    uOpen: { value: sp.cockpit ? 1 : sp.sunroof ? 2 : 0 },
  };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aTop;\nuniform float uInset;\nvarying vec2 vTop;\nvarying vec3 vOP;\nvarying vec3 vON;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed -= objectNormal * uInset;\nvOP = transformed; vON = objectNormal; vTop = aTop;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uMask; uniform float uL; uniform float uH; uniform float uGlass; uniform float uOpen;
        uniform vec3 uRoof; uniform vec3 uLow; uniform vec3 uIn;
        varying vec2 vTop; varying vec3 vOP; varying vec3 vON;
        float band( float d, float a, float b ) { return smoothstep( a - 0.0015, a + 0.0015, d ) * ( 1.0 - smoothstep( b - 0.0015, b + 0.0015, d ) ); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 nO = normalize( vON );
        float sideW = smoothstep( 0.45, 0.75, abs( nO.z ) );
        vec2 uvS = vec2( vOP.x / uL + 0.5, clamp( vOP.y / uH, 0.002, 0.998 ) );
        vec3 mA = texture2D( uMask, vec2( uvS.x, 0.5 + 0.5 * uvS.y ) ).rgb;
        vec3 mB = texture2D( uMask, vec2( uvS.x, 0.5 * uvS.y ) ).rgb;
        float g = max( smoothstep( 0.42, 0.58, mA.r ) * sideW, smoothstep( -0.0012, 0.0012, vTop.x ) );
        float mRough = roughness, mMetal = 0.0, mCC = 1.0;
        if ( uGlass > 0.5 ) {
          if ( g < 0.3 ) discard;
        } else {
          if ( g > 0.5 ) discard;
          if ( uOpen > 0.5 && uOpen < 1.5 && vTop.y > 0.0 ) discard; // abitacolo aperto (Knop)
          vec3 col = diffuseColor.rgb;
          col = mix( col, uRoof, mA.b );
          col = mix( col, uLow, mB.g );
          float ch = max( mA.g * sideW, band( vTop.x, -0.019, -0.0065 ) );
          float gk = max( mB.b * sideW, band( vTop.x, -0.0065, 0.0 ) );
          float gap = mB.r * smoothstep( 0.25, 0.6, abs( nO.z ) );
          if ( uOpen > 1.5 ) { // tetto apribile in tela, con nervature e telaio
            float fab = smoothstep( -0.0015, 0.0015, vTop.y );
            float rib = smoothstep( 0.82, 0.98, abs( sin( vOP.x * 30.0 ) ) );
            col = mix( col, uRoof * ( 0.9 - 0.12 * rib ), fab );
            mRough = mix( mRough, 0.88, fab ); mCC = mix( mCC, 0.0, fab );
            gk = max( gk, band( vTop.y, -0.012, 0.0 ) );
          }
          if ( uOpen > 0.5 && uOpen < 1.5 ) { // bordo imbottito dell'abitacolo
            float rim = band( vTop.y, -0.03, 0.0 );
            col = mix( col, vec3( 0.42, 0.13, 0.11 ), rim ); mRough = mix( mRough, 0.6, rim ); mCC = mix( mCC, 0.2, rim );
          }
          col = mix( col, vec3( 0.88, 0.89, 0.88 ), ch ); mRough = mix( mRough, 0.12, ch ); mMetal = mix( mMetal, 1.0, ch );
          col = mix( col, vec3( 0.05, 0.05, 0.05 ), gk ); mRough = mix( mRough, 0.55, gk ); mCC = mix( mCC, 0.25, gk );
          col *= 1.0 - 0.72 * gap; mRough = mix( mRough, 0.8, gap ); mCC = mix( mCC, 0.0, gap );
          float ub = 1.0 - smoothstep( -0.93, -0.72, nO.y );
          col = mix( col, vec3( 0.07, 0.066, 0.062 ), ub * 0.9 ); mRough = mix( mRough, 0.9, ub ); mCC = mix( mCC, 0.0, ub );
          if ( ! gl_FrontFacing ) { // interno del guscio: rivestimento in alto, lamiera scura in basso (si vede dai passaruota)
            col = mix( vec3( 0.075, 0.07, 0.066 ), uIn * 0.72, smoothstep( 0.36, 0.46, vOP.y / uH ) ); mRough = 0.92; mMetal = 0.0; mCC = 0.0; }
          diffuseColor.rgb = col;
        }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mRough;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mMetal;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat *= mCC;');
  };
  m.customProgramCacheKey = () => 'minima-skin-' + (glass ? 'g' : 'p');
  return m;
}

/* ------------------------------------------------------------------ geometria della scocca */
function sdBox(dxi, dai, r) { const qx = r - dxi, qy = r - dai; return qx > 0 && qy > 0 ? r - Math.hypot(qx, qy) : Math.min(dxi, dai); }

function outlineOf(pts, X, Y) {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(X(x), Y(y), 0)), true, 'centripetal');
  const P = curve.getPoints(1400);
  let x0 = Infinity, x1 = -Infinity;
  for (const p of P) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); }
  const span = (x) => {
    let top = -Infinity, bot = Infinity;
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i], b = P[i + 1];
      if ((a.x - x) * (b.x - x) > 0 || a.x === b.x) continue;
      const y = a.y + (b.y - a.y) * (x - a.x) / (b.x - a.x);
      top = Math.max(top, y); bot = Math.min(bot, y);
    }
    if (top === -Infinity) { // sulla punta: il punto più vicino
      let best = P[0]; for (const p of P) if (Math.abs(p.x - x) < Math.abs(best.x - x)) best = p;
      top = bot = best.y;
    }
    return { top, bot };
  };
  return { x0, x1, span };
}

/** Costruisce i due mezzi gusci (z ≥ 0 e z ≤ 0) del loft. Restituisce geometrie e funzioni di misura. */
function loftBody(sp, car, L, H) {
  const X = (fx) => (fx / 100 - 0.5) * L, Y = (fy) => (1 - fy / 100) * H;
  const halfW = car.wid / 2000;
  const ol = outlineOf(sp.outline, X, Y);
  const rt = car.rt * L;
  const arches = car.wheels.map((w) => { const cx = (w.x - 0.5) * L, cy = (1 - w.y) * H; return { cx, cy: cy + sp.raise * rt, r: sp.arch * rt }; });
  const archY = (x) => { let y = -Infinity; for (const a of arches) { const d = x - a.cx; if (Math.abs(d) < a.r) y = Math.max(y, a.cy + Math.sqrt(a.r * a.r - d * d)); } return y; };
  const xm = (ol.x0 + ol.x1) / 2, hl = (ol.x1 - ol.x0) / 2;
  const plan = (x) => {
    const t = clamp((x - xm) / hl, -1, 1), p = t < 0 ? sp.pF : sp.pR;
    let w = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), p)), 1 / p);
    if (sp.tailTaper && t > 0.2) w *= 1 - sp.tailTaper * Math.pow((t - 0.2) / 0.8, 1.5);
    if (sp.front) { const f = smooth(X(sp.front[1]), X(sp.front[2]), x); w *= lerp(sp.front[0], 1, f); }
    return w * halfW;
  };
  const beltY = sp.belt ? Y(sp.belt) : Infinity;
  // stazioni: fitte sulle punte (coseno) e sui bordi dei passaruota
  const N = MOB ? 96 : 150;
  let xs = [];
  for (let i = 0; i < N; i++) xs.push(ol.x0 + (ol.x1 - ol.x0) * (1 - Math.cos(Math.PI * i / (N - 1))) / 2);
  for (const a of arches) {
    for (const dir of [-1, 1]) {
      // dove il cerchio del passaruota incontra il fondo
      let lo = a.cx, hi = a.cx + dir * a.r * 0.9999;
      for (let k = 0; k < 40; k++) { const mid = (lo + hi) / 2; if (archY(mid) > ol.span(mid).bot) lo = mid; else hi = mid; }
      const xe = (lo + hi) / 2; xs.push(xe - dir * 0.004, xe, xe + dir * 0.003);
      (a.e = a.e || [])[dir < 0 ? 0 : 1] = xe;
      for (let k = 1; k < 10; k++) xs.push(a.cx + dir * a.r * (k / 10));
    }
  }
  xs.sort((a, b) => a - b);
  xs = xs.filter((x, i) => i === 0 || x - xs[i - 1] > 0.0025);
  const nR = MOB ? 9 : 14, nC = MOB ? 6 : 9, nLd = 2, nS = MOB ? 4 : 6, nU = MOB ? 4 : 7, nL = MOB ? 7 : 11;
  const M = 1 + nR + nC + nLd + nS + nU + nL;
  const prof = []; // per stazione: [[z,y]...], archi, aC
  const sec = (x) => {
    const s = ol.span(x), ybP = s.bot, yt = s.top, yb = Math.max(ybP, Math.min(archY(x), yt - 0.004));
    const Ht = Math.max(1e-5, yt - yb), hw = Math.max(1e-5, plan(x));
    const crown = Math.min(sp.crown, 0.22 * Ht);
    const ybelt = clamp(Math.min(beltY, yt - crown), yb + 0.45 * Ht, yt - crown);
    const hc = yt - ybelt;
    const cab = sp.belt ? smooth(crown * 1.3, crown + 0.12, hc) : 0;
    const rs = Math.min(sp.rs, 0.22 * Ht, 0.3 * hw);
    let ySide = Math.max(lerp(ybP, ybelt, sp.side), yb + Math.min(0.045, 0.3 * Ht));
    ySide = Math.max(yb, Math.min(ySide, ybelt - rs));
    const hwS = hw * (1 - sp.tumble);
    const hwc = (hwS - rs) * lerp(0.985, sp.cabBase, cab);
    const hwr2 = Math.min(hwc * 0.985, lerp(hwc * 0.96, hw * sp.cabRoof, cab));
    const hcr = lerp(hc, Math.min(sp.hcr, hc), cab);
    const P = [];
    for (let i = 0; i <= nR; i++) {
      const u = i / nR, t = (1 - u) * Math.PI / 2, c = Math.cos(t), s2 = Math.sin(t);
      const zS = hwr2 * Math.pow(c, 2 / sp.nr), yS = yt - hcr + hcr * Math.pow(s2, 2 / sp.nr);
      P.push([lerp(hwr2 * u, zS, cab), lerp(yt - hcr * u * u, yS, cab)]);
    }
    for (let i = 1; i <= nC; i++) { const f = i / nC; P.push([hwr2 + (hwc - hwr2) * f + 0.012 * Math.sin(Math.PI * f) * cab, yt - hcr - f * (yt - hcr - ybelt)]); }
    for (let i = 1; i <= nLd; i++) { const f = i / nLd; P.push([hwc + (hwS - rs - hwc) * f, ybelt]); }
    for (let i = 1; i <= nS; i++) { const t = Math.PI / 2 * (1 - i / nS); P.push([hwS - rs + rs * Math.cos(t), ybelt - rs + rs * Math.sin(t)]); }
    for (let i = 1; i <= nU; i++) { const f = i / nU; P.push([hwS + (hw - hwS) * (1 - (1 - f) * (1 - f)), ybelt - rs + f * (ySide - ybelt + rs)]); }
    for (let i = 1; i <= nL; i++) { const t = (i / nL) * Math.PI / 2; P.push([hw * Math.pow(Math.cos(t), 2 / sp.nb), ySide - (ySide - yb) * Math.pow(Math.sin(t), 2 / sp.nb)]); }
    const A = [0];
    for (let i = 1; i < P.length; i++) A.push(A[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    return { P, A, aC: A[nR], hw, yt, yb, ybelt, cab };
  };
  for (const x of xs) prof.push(sec(x));
  // campi di distanza in sezione: parabrezza e lunotto (vetro), tetto in tela o abitacolo aperto
  const field = (x, a, pr) => {
    let gG = -1, gO = -1;
    const wsW = (pr.hw * sp.cabRoof) - sp.pillar;
    if (sp.ws) gG = Math.max(gG, sdBox(Math.min(x - X(sp.ws[0]) - 0.035, X(sp.ws[1]) - 0.02 - x), wsW - a, 0.05));
    if (sp.rw) gG = Math.max(gG, sdBox(Math.min(x - X(sp.rw[0]) - 0.02, X(sp.rw[1]) - 0.035 - x), wsW - 0.01 - a, 0.06));
    if (sp.sunroof) gO = sdBox(Math.min(x - X(sp.sunroof[0]), X(sp.sunroof[1]) - x), pr.hw * sp.cabRoof - 0.14 - a, 0.05);
    if (sp.cockpit) gO = sdBox(Math.min(x - X(sp.cockpit[0]), X(sp.cockpit[1]) - x), pr.aC - 0.07 - a, 0.1);
    return [gG, gO];
  };
  const make = (side) => {
    const n = xs.length, pos = new Float32Array(n * M * 3), top = new Float32Array(n * M * 2);
    for (let i = 0; i < n; i++) {
      const pr = prof[i];
      for (let j = 0; j < M; j++) {
        const k = i * M + j, [z, y] = pr.P[j];
        pos[k * 3] = xs[i]; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z * side;
        const f = field(xs[i], pr.A[j], pr); top[k * 2] = f[0]; top[k * 2 + 1] = f[1];
      }
    }
    const idx = [];
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < M - 1; j++) {
      const a = i * M + j, b = (i + 1) * M + j, c = b + 1, d = a + 1;
      if (side > 0) idx.push(a, d, b, b, d, c); else idx.push(a, b, d, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aTop', new THREE.BufferAttribute(top, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const nor = g.attributes.normal;
    // mezzeria: normali senza componente laterale, così i due gusci chiusi non mostrano la giunzione
    for (let i = 0; i < n; i++) for (const j of [0, M - 1]) { const k = i * M + j; const v = new THREE.Vector3(nor.getX(k), nor.getY(k), 0).normalize(); nor.setXYZ(k, v.x, v.y, 0); }
    // punte: una sola normale per tutta la stazione
    for (const i of [0, n - 1]) {
      const v = new THREE.Vector3(); for (let j = 0; j < M; j++) { const k = i * M + j; v.x += nor.getX(k); v.y += nor.getY(k); v.z += nor.getZ(k); }
      v.z = 0; v.normalize(); for (let j = 0; j < M; j++) nor.setXYZ(i * M + j, v.x, v.y, v.z);
    }
    g.computeBoundingSphere();
    return g;
  };
  const widthAt = (x, y) => { // mezza larghezza della scocca all'altezza y (per paraurti e accessori)
    let i = 0; while (i < xs.length - 2 && xs[i + 1] < x) i++;
    const pr = prof[i]; let z = 0;
    for (let j = 0; j < pr.P.length - 1; j++) { const [z0, y0] = pr.P[j], [z1, y1] = pr.P[j + 1]; if ((y0 - y) * (y1 - y) <= 0 && y0 !== y1) z = Math.max(z, z0 + (z1 - z0) * (y - y0) / (y1 - y0)); }
    return z;
  };
  const topAt = (x) => { let i = 0; while (i < xs.length - 2 && xs[i + 1] < x) i++; return prof[i]; };
  return { L: make(1), R: make(-1), X, Y, halfW, plan, arches, ol, widthAt, topAt, rt };
}

/* pinne dei parafanghi (Knop): un loft chiuso a sezione superellittica sopra la ruota anteriore */
function loftPod(sp, body, side) {
  const { X, Y, arches } = body;
  const pd = sp.pods;
  const topC = new THREE.CatmullRomCurve3(pd.top.map(([x, y]) => new THREE.Vector3(X(x), Y(y), 0)), false, 'centripetal').getPoints(400);
  const topAt = (x) => { for (let i = 0; i < topC.length - 1; i++) { const a = topC[i], b = topC[i + 1]; if ((a.x - x) * (b.x - x) <= 0 && a.x !== b.x) return a.y + (b.y - a.y) * (x - a.x) / (b.x - a.x); } return topC[0].y; };
  const x0 = topC[0].x, x1 = topC[topC.length - 1].x;
  const a = arches[0];
  const halfW = body.halfW, zc = pd.zc * halfW, w0 = pd.w * halfW;
  const NS = MOB ? 46 : 70, NA = MOB ? 26 : 40;
  const pos = [], idx = [], top = [];
  for (let i = 0; i < NS; i++) {
    const u = i / (NS - 1), x = x0 + (x1 - x0) * (1 - Math.cos(Math.PI * u)) / 2;
    const end = Math.pow(Math.sin(Math.PI * u), 0.55);
    const s = body.ol.span(x);
    const d = x - a.cx, aY = Math.abs(d) < a.r ? a.cy + Math.sqrt(a.r * a.r - d * d) : -Infinity;
    const yb = Math.max(s.bot, aY);
    const yt = Math.max(yb + 0.01, topAt(x));
    const yc = (yt + yb) / 2, hh = (yt - yb) / 2 * Math.max(0.05, end), ww = w0 * Math.max(0.05, end);
    for (let j = 0; j < NA; j++) {
      const t = (j / NA) * Math.PI * 2, c = Math.cos(t), sn = Math.sin(t);
      const zz = ww * Math.sign(c) * Math.pow(Math.abs(c), 2 / 2.6), yy = yc + hh * Math.sign(sn) * Math.pow(Math.abs(sn), 2 / 2.4);
      pos.push(x, yy, (zc + zz) * side); top.push(-1, -1);
    }
  }
  for (let i = 0; i < NS - 1; i++) for (let j = 0; j < NA; j++) {
    const a0 = i * NA + j, a1 = i * NA + (j + 1) % NA, b0 = a0 + NA, b1 = a1 + NA;
    if (side > 0) idx.push(a0, b0, a1, a1, b0, b1); else idx.push(a0, a1, b0, a1, b1, b0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aTop', new THREE.Float32BufferAttribute(top, 2));
  g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
  return g;
}

/* ------------------------------------------------------------------ parti */
// le geometrie che usano la vernice senza venire dal loft hanno i campi di distanza "fuori" (nessun vetro, nessuna apertura)
function withTop(g) { const n = g.attributes.position.count; g.setAttribute('aTop', new THREE.BufferAttribute(new Float32Array(n * 2).fill(-1), 2)); return g; }
function wheel(R, tw, side) {
  const M = mats(), seg = MOB ? 36 : 56, g = new THREE.Group();
  const h = tw / 2;
  const tyreP = [[R * 0.6, -h * 0.82], [R * 0.78, -h * 1.0], [R * 0.93, -h * 0.98], [R * 0.985, -h * 0.82], [R, -h * 0.5], [R, h * 0.5], [R * 0.985, h * 0.82], [R * 0.93, h * 0.98], [R * 0.78, h * 1.0], [R * 0.6, h * 0.82]];
  const lathe = (pts, mat, n = seg) => { const geo = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n); geo.rotateX(Math.PI / 2); return new THREE.Mesh(geo, mat); };
  const spin = new THREE.Group();
  spin.add(lathe(tyreP, M.rubber));
  // fascia bianca sul fianco esterno
  spin.add(lathe([[R * 0.87, h * 1.0], [R * 0.8, h * 1.035], [R * 0.7, h * 1.03], [R * 0.625, h * 0.97]], M.white));
  // cerchio in lamiera color crema, a piatto, con le asole ovali e il coprimozzo cromato
  spin.add(lathe([[R * 0.625, h * 0.96], [R * 0.6, h * 0.98], [R * 0.55, h * 0.9], [R * 0.36, h * 0.72], [R * 0.25, h * 0.66], [R * 0.2, h * 0.6]], M.rim));
  spin.add(lathe([[R * 0.615, h * 0.985], [R * 0.605, h * 0.995], [R * 0.595, h * 0.985]], M.slot));
  spin.add(lathe([[R * 0.235, h * 0.64], [R * 0.23, h * 0.78], [R * 0.19, h * 0.96], [R * 0.11, h * 1.08], [0.0001, h * 1.12]], M.chrome));
  const slotG = new THREE.CircleGeometry(1, 20);
  for (let k = 0; k < 8; k++) {
    const t = (k / 8) * Math.PI * 2, r = R * 0.43;
    const s = new THREE.Mesh(slotG, M.slot);
    s.scale.set(R * 0.072, R * 0.03, 1);
    s.position.set(Math.cos(t) * r, Math.sin(t) * r, h * 0.8 + 0.0015);
    s.rotation.z = t + Math.PI / 2;
    spin.add(s);
  }
  g.add(spin);
  if (side < 0) g.scale.z = -1;
  g.userData.spin = spin;
  return g;
}

function lamp(r, mat, deep = 0.035, fairing = null) {
  const M = mats(), g = new THREE.Group();
  if (fairing) g.add(new THREE.Mesh(withTop(new THREE.LatheGeometry([[r * 1.02, 0.004], [r * 1.12, -0.02], [r * 1.24, -0.06], [r * 1.3, -0.11]].map(([a, b]) => new THREE.Vector2(a, b)), MOB ? 28 : 40)), fairing));
  const bezel = new THREE.LatheGeometry([[r * 0.8, -deep], [r * 0.98, 0.0], [r * 1.06, 0.012], [r * 1.04, 0.022], [r * 0.95, 0.028], [r * 0.9, 0.024]].map(([a, b]) => new THREE.Vector2(a, b)), MOB ? 28 : 40);
  g.add(new THREE.Mesh(bezel, M.chrome));
  const refl = new THREE.LatheGeometry([[0.001, -deep * 0.8], [r * 0.5, -deep * 0.55], [r * 0.9, 0.012]].map(([a, b]) => new THREE.Vector2(a, b)), MOB ? 24 : 36);
  g.add(new THREE.Mesh(refl, M.reflector));
  const lens = new THREE.Mesh(new THREE.SphereGeometry(r * 0.92, MOB ? 24 : 36, 12, 0, Math.PI * 2, 0, 0.62), mat);
  lens.scale.y = 0.55; lens.position.y = 0.004;
  g.add(lens);
  return g;
}

/* ------------------------------------------------------------------ costruzione */
const tl = new THREE.TextureLoader();
const loadTex = (url) => new Promise((res, rej) => tl.load(url, res, undefined, rej));
let shadowTex = null;
const cache = new Map();

/** Costruisce (una volta sola) il modello di un'auto. car: voce di CARS in main.js. */
export function buildCar(car) {
  if (!cache.has(car.key)) cache.set(car.key, make(car));
  return cache.get(car.key);
}

async function make(car) {
  const sp = SHAPES[car.key];
  const mask = await loadTex(`media/${car.key}-maschere.png`);
  mask.colorSpace = THREE.NoColorSpace; mask.anisotropy = 4; mask.wrapS = mask.wrapT = THREE.ClampToEdgeWrapping;
  const M = mats();
  const L = car.len / 1000, H = L * car.h / car.w;
  const body = loftBody(sp, car, L, H);
  const { X, Y, halfW } = body;
  const paint = paintMaterial(sp, mask, L, H, false), glass = paintMaterial(sp, mask, L, H, true);
  const paintC = new THREE.Color(sp.paint);
  const gL = new THREE.Group(), gR = new THREE.Group(), inner = new THREE.Group();
  const shellL = new THREE.Mesh(body.L, paint), shellR = new THREE.Mesh(body.R, paint);
  gL.add(shellL); gR.add(shellR);
  if (sp.belt) { const gl1 = new THREE.Mesh(body.L, glass), gl2 = new THREE.Mesh(body.R, glass); gl1.renderOrder = gl2.renderOrder = 3; gL.add(gl1); gR.add(gl2); }
  const probe = [shellL];
  if (sp.pods) {
    const pL = new THREE.Mesh(loftPod(sp, body, 1), paint), pR = new THREE.Mesh(loftPod(sp, body, -1), paint);
    gL.add(pL); gR.add(pR); probe.push(pL);
  }
  for (const m of probe) m.updateMatrixWorld(true);
  const ray = new THREE.Raycaster();
  const hit = (o, d) => { ray.set(o, d.clone().normalize()); const h = ray.intersectObjects(probe, false)[0]; return h ? { p: h.point, n: h.face.normal.clone() } : null; };
  // parti messe su un fianco e ripetute a specchio sull'altro
  const both = (fn) => { for (const [g, s] of [[gL, 1], [gR, -1]]) fn(g, s); };
  const mirrorZ = (obj, s) => { if (s < 0) { obj.position.z *= -1; obj.scale.z *= -1; obj.rotation.x *= -1; obj.rotation.y *= -1; } return obj; };

  // fari: sul muso, orientati come la superficie che li porta
  let lampPoint = new THREE.Vector3(X(sp.lamp[0]), Y(sp.lamp[1]), 0);
  {
    const [fx, fy, r, zf] = sp.lamp, y = Y(fy), z = (sp.pods ? sp.pods.zc : zf) * halfW;
    const h = hit(new THREE.Vector3(-L, y, z), new THREE.Vector3(1, 0, 0));
    if (h) {
      const dir = h.n.clone().multiplyScalar(0.55).add(new THREE.Vector3(-1, 0, 0.12).multiplyScalar(0.45)).normalize();
      if (sp.pods) { // la Knop ha i fari in cima alle pinne, dentro una piccola calotta
        const pod = new THREE.Mesh(withTop(new THREE.SphereGeometry(r * 1.25, 32, 20)), paint);
        pod.scale.set(1.5, 1, 1);
        pod.position.set(h.p.x + r * 1.2, y - r * 0.15, z);
        const lp = lamp(r, M.lens); lp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0));
        lp.position.set(h.p.x - r * 0.35, y, z);
        both((g, s) => { const a = pod.clone(); a.position.z *= s; g.add(a); const b = lp.clone(); b.position.z *= s; g.add(b); });
        lampPoint = new THREE.Vector3(h.p.x - r * 0.2, y, z * 0.6);
      } else {
        const lp = lamp(r, M.lens, 0.035, paint);
        lp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        lp.position.copy(h.p).addScaledVector(dir, 0.002);
        both((g, s) => { const a = lp.clone(); if (s < 0) { a.position.z *= -1; const d2 = dir.clone(); d2.z *= -1; a.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d2); } g.add(a); });
        lampPoint = new THREE.Vector3(h.p.x, y, h.p.z * 0.6);
      }
    }
  }
  // fanalini posteriori
  {
    const [fx, fy, r, zf] = sp.tail, y = Y(fy), z = zf * halfW;
    const h = hit(new THREE.Vector3(L, y, z), new THREE.Vector3(-1, 0, 0));
    if (h) {
      const dir = h.n.clone().multiplyScalar(0.6).add(new THREE.Vector3(1, 0, 0.2).multiplyScalar(0.4)).normalize();
      const tp = lamp(r, M.tail, 0.02, paint); tp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); tp.position.copy(h.p).addScaledVector(dir, 0.008);
      tp.scale.set(1, 1, 1.25);
      both((g, s) => { const a = tp.clone(); if (s < 0) { a.position.z *= -1; const d2 = dir.clone(); d2.z *= -1; a.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d2); } g.add(a); });
    }
    void fx;
  }
  // paraurti: lama cromata che segue la pianta del muso e della coda, divisa in mezzeria
  const bumper = (front) => {
    const y = Y(front ? sp.bumper[0] : sp.bumper[1]);
    const cx = front ? body.ol.x0 + 0.32 : body.ol.x1 - 0.32, C = new THREE.Vector3(cx, y, 0);
    const pts = [];
    const n = 12, amax = 1.25;
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * amax, d = new THREE.Vector3(front ? -Math.cos(t) : Math.cos(t), 0, Math.sin(t));
      const h = hit(C.clone().addScaledVector(d, 2), d.clone().negate());
      if (!h) continue;
      pts.push(h.p.clone().addScaledVector(d, i === n ? 0.012 : 0.036));
    }
    if (pts.length < 4) return;
    pts[0].z = 0;
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), MOB ? 28 : 48, 0.019, MOB ? 10 : 14, false);
    geo.translate(0, -y, 0); geo.scale(1, 1.55, 1); geo.translate(0, y, 0);
    const capG = new THREE.SphereGeometry(0.019, 14, 10);
    both((g, s) => {
      const m = new THREE.Mesh(geo, M.chrome); mirrorZ(m, s); g.add(m);
      const cap = new THREE.Mesh(capG, M.chrome); cap.position.copy(pts[pts.length - 1]); cap.position.z *= s; cap.scale.y = 1.55; g.add(cap);
      // due supporti verso la scocca
      const k = pts[Math.round(pts.length * 0.35)];
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.06, 10), M.chrome);
      st.rotation.z = Math.PI / 2; st.position.set(k.x + (front ? 0.03 : -0.03), y, k.z * s); g.add(st);
    });
  };
  bumper(true); bumper(false);
  // maniglie delle portiere
  for (const [fx, fy] of sp.handles) {
    const h = hit(new THREE.Vector3(X(fx), Y(fy), 2), new THREE.Vector3(0, 0, -1));
    if (!h) continue;
    const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.085, 6, 12), M.chrome);
    grip.rotation.z = Math.PI / 2; grip.position.copy(h.p).addScaledVector(h.n, 0.014);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.016, 12), M.chrome);
    base.rotation.x = Math.PI / 2; base.position.copy(h.p).addScaledVector(h.n, 0.006); base.position.x += 0.04;
    both((g, s) => { for (const o of [grip, base]) { const a = o.clone(); a.position.z *= s; g.add(a); } });
  }

  // ruote
  const rt = body.rt, tw = 0.13, wheels = [];
  car.wheels.forEach((wh) => {
    for (const s of [1, -1]) {
      const g = wheel(rt, tw, s);
      g.userData.z0 = (halfW * sp.track - tw / 2) * s; g.userData.side = s;
      g.position.set((wh.x - 0.5) * L, (1 - wh.y) * H, g.userData.z0);
      wheels.push(g);
    }
  });
  // passaruota: pareti interne scure (dietro la ruota non si vede la stanza)
  const wellM = new THREE.MeshStandardMaterial({ color: '#191715', roughness: 1, side: THREE.DoubleSide });
  for (const a of body.arches) {
    const [xl, xr] = a.e, sh = new THREE.Shape();
    sh.moveTo(xl, body.ol.span(xl).bot + 0.01);
    for (let k = 0; k <= 24; k++) { const x = lerp(xl, xr, k / 24), d = x - a.cx; sh.lineTo(x, a.cy + Math.sqrt(Math.max(0, a.r * a.r - d * d)) + 0.02); }
    sh.lineTo(xr, body.ol.span(xr).bot + 0.01);
    const pg = new THREE.ShapeGeometry(sh, 24);
    for (const [g, s] of [[gL, 1], [gR, -1]]) { const p = new THREE.Mesh(pg, wellM); p.position.z = (halfW * sp.track - tw - 0.02) * s; g.add(p); }
  }

  // interni: si vedono dai vetri e quando i gusci si aprono
  const x0 = (car.wheels[0].x - 0.5) * L, x1 = (car.wheels[1].x - 0.5) * L, wy = (1 - car.wheels[0].y) * H;
  const box = (w, hh, d, mat, x, y, z = 0, r = 0.28) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, hh, d, 3, Math.min(w, hh, d) * r), mat); m.position.set(x, y, z); inner.add(m); return m; };
  const floorY = wy + 0.02;
  box(x1 - x0 + rt * 0.6, 0.05, halfW * 1.3, M.dark, (x0 + x1) / 2, floorY);
  const axG = new THREE.CylinderGeometry(0.026, 0.026, 1, 10); axG.rotateX(Math.PI / 2);
  const axles = [x0, x1].map((x) => { const a = new THREE.Mesh(axG, M.reflector); a.position.set(x, wy, 0); a.scale.z = halfW * 1.6; inner.add(a); return a; });
  const seatM = new THREE.MeshPhysicalMaterial({ color: car.seat, roughness: 0.62, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color('#ffffff'), clearcoat: car.key === 'knop' ? 0.35 : 0.1, clearcoatRoughness: 0.45 });
  for (const [fx, n, bh] of sp.seats) {
    const sx = X(fx), sw = n === 1 ? halfW * 1.05 : n === 3 ? halfW * 1.3 : halfW * 0.52;
    const zs = n === 2 ? [halfW * 0.36, -halfW * 0.36] : [0];
    for (const z of zs) {
      box(0.4, 0.11, sw, seatM, sx, floorY + 0.2, z, 0.35);
      const back = box(0.1, bh, sw, seatM, sx + 0.23, floorY + 0.22 + bh / 2, z, 0.35); back.rotation.z = -0.17;
    }
  }
  // volante dietro il parabrezza, piantone che scende sotto il cruscotto
  const steerZ = car.key === 'knop' ? halfW * 0.3 : halfW * 0.36;
  const beltY = sp.belt ? Y(sp.belt) : Y(39);
  const stP = sp.steer ? new THREE.Vector3(X(sp.steer[0]), Y(sp.steer[1]), steerZ) : new THREE.Vector3(X(sp.ws[1]) + 0.02, beltY + 0.02, steerZ);
  const stG = new THREE.Group(); stG.position.copy(stP); stG.rotation.z = 0.5; inner.add(stG);
  const st = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.013, 10, 36), std('#1d1b19', 0.45)); st.rotation.y = Math.PI / 2; stG.add(st);
  for (let k = 0; k < 3; k++) { const sk = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.15, 6), M.chrome); sk.rotation.x = (k / 3) * Math.PI * 2; sk.position.set(0, 0, 0); sk.translateY(0.075); stG.add(sk); }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 16), M.chrome); hub.rotation.z = Math.PI / 2; stG.add(hub);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.3, 8), std('#1d1b19', 0.5)); col.rotation.z = Math.PI / 2; col.position.x = -0.15; stG.add(col);
  // cruscotto sotto il parabrezza, del colore della vernice con il bordo scuro
  const dashX = sp.ws ? X(sp.ws[0]) + 0.16 : X(40) - 0.02;
  box(0.16, 0.12, halfW * 1.45, new THREE.MeshPhysicalMaterial({ color: paintC, roughness: 0.4, clearcoat: 0.6 }), dashX, beltY - 0.07);
  box(0.12, 0.03, halfW * 1.4, M.dark, dashX + 0.02, beltY - 0.005);
  // motore dietro i sedili
  const eng = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, halfW * 0.85, 24), std('#b4bab4', 0.32, 0.9)); eng.rotation.x = Math.PI / 2; eng.position.set(x1 - 0.02, wy + 0.18, 0); inner.add(eng);
  box(0.28, 0.18, halfW * 0.5, std('#a6aba5', 0.35, 0.8), x1 - 0.02, wy + 0.34, 0);

  // accessori di ogni modello
  if (car.key === 'nocciola') {
    // portapacchi cromato sulla coda e la valigia di cuoio
    const xa = X(82.4), xb = X(95.4), ya = Y(37.6), yb2 = Y(39.6), zr = halfW * 0.42, tube = 0.0085;
    const railG = new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(xa, ya, 0), new THREE.Vector3(xb, yb2, 0)), 8, tube, 8);
    both((g, s) => {
      const r1 = new THREE.Mesh(railG, M.chrome); r1.position.z = zr * s; inner.add(r1);
      for (const fx of [83.8, 92.2]) {
        const x = X(fx), yr = lerp(ya, yb2, (x - xa) / (xb - xa)), h = hit(new THREE.Vector3(x, 3, zr * 0.8), new THREE.Vector3(0, -1, 0));
        if (!h) continue;
        const len = yr - h.p.y, leg = new THREE.Mesh(new THREE.CylinderGeometry(tube, tube * 1.3, len, 8), M.chrome);
        leg.position.set(x, h.p.y + len / 2, zr * 0.92 * s); inner.add(leg);
        const foot = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 8), M.chrome); foot.scale.y = 0.5; foot.position.set(x, h.p.y, zr * 0.92 * s); inner.add(foot);
      }
      void g;
    });
    for (const [x, y] of [[xa, ya], [xb, yb2]]) { const cb = new THREE.Mesh(new THREE.CylinderGeometry(tube, tube, zr * 2, 8), M.chrome); cb.rotation.x = Math.PI / 2; cb.position.set(x, y, 0); inner.add(cb); }
    const bag = new THREE.Group();
    bag.add(new THREE.Mesh(new RoundedBoxGeometry(0.33, 0.19, 0.52, 4, 0.035), M.leather));
    for (const z of [-0.15, 0.15]) { const s = new THREE.Mesh(new RoundedBoxGeometry(0.345, 0.205, 0.035, 2, 0.012), M.strap); s.position.z = z; bag.add(s); }
    const hd = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.009, 8, 18, Math.PI), M.strap); hd.position.y = 0.095; bag.add(hd);
    for (const z of [-0.15, 0.15]) { const bk = new THREE.Mesh(new RoundedBoxGeometry(0.03, 0.025, 0.04, 2, 0.006), M.chrome); bk.position.set(0.02, 0.06, z); bag.add(bk); }
    bag.position.set(X(88.6), Y(31.6), 0); bag.rotation.z = -0.2; inner.add(bag);
  }
  if (car.key === 'knop') {
    // parabrezza basso con telaio cromato
    const b0 = new THREE.Vector3(X(38.4), Y(28.4), 0), t0 = new THREE.Vector3(X(42.3), Y(1.2), 0), hwS = halfW * 0.6;
    const up = t0.clone().sub(b0), hgt = up.length(); up.normalize();
    const frame = new THREE.Shape(); const r = 0.035, w2 = hwS, h2 = hgt;
    frame.moveTo(-w2 + r, 0); frame.lineTo(w2 - r, 0); frame.quadraticCurveTo(w2, 0, w2, r); frame.lineTo(w2, h2 - r); frame.quadraticCurveTo(w2, h2, w2 - r, h2); frame.lineTo(-w2 + r, h2); frame.quadraticCurveTo(-w2, h2, -w2, h2 - r); frame.lineTo(-w2, r); frame.quadraticCurveTo(-w2, 0, -w2 + r, 0);
    const path = new THREE.CatmullRomCurve3(frame.getSpacedPoints(80).map((p) => new THREE.Vector3(p.x, p.y, 0)), true);
    const ws = new THREE.Group();
    ws.add(new THREE.Mesh(new THREE.TubeGeometry(path, 120, 0.011, 10, true), M.chrome));
    const pane = new THREE.Mesh(new THREE.ShapeGeometry(frame, 12), M.screen); ws.add(pane);
    for (const s of [-1, 1]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.07, 10), M.chrome); post.position.set(s * (w2 - 0.02), -0.03, 0); ws.add(post); }
    ws.rotation.y = Math.PI / 2; // il piano del telaio è trasversale all'auto
    const tiltG = new THREE.Group(); tiltG.add(ws); tiltG.rotation.z = -Math.atan2(up.x, up.y); tiltG.position.copy(b0); inner.add(tiltG);
    // capote ripiegata dietro il sedile
    const top = new THREE.Group();
    const b1 = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.12, halfW * 1.66, 6, 0.058), M.canvas); top.add(b1);
    const b2 = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.1, halfW * 1.6, 6, 0.048), M.canvas); b2.position.set(0.02, 0.085, 0); b2.rotation.z = 0.05; top.add(b2);
    const roll = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, halfW * 1.5, 6, 18), M.canvas); roll.rotation.x = Math.PI / 2; roll.position.set(-0.2, 0.03, 0); top.add(roll);
    for (const s of [-1, 1]) { const br = new THREE.Mesh(new RoundedBoxGeometry(0.03, 0.12, 0.012, 2, 0.005), M.chrome); br.position.set(-0.17, -0.06, s * halfW * 0.83); top.add(br); }
    top.position.set(X(79), Y(21.5), 0); top.rotation.z = -0.1; inner.add(top);
  }

  // ombra di contatto: sfumatura morbida sotto la scocca e quattro impronte più scure sotto le ruote
  if (!shadowTex) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 2, 64, 64, 64);
    gr.addColorStop(0, 'rgba(20,16,12,.66)'); gr.addColorStop(0.5, 'rgba(20,16,12,.32)'); gr.addColorStop(1, 'rgba(20,16,12,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); shadowTex = new THREE.CanvasTexture(c);
  }
  const shadowM = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  const ground = new THREE.Group();
  const gm = new THREE.Mesh(new THREE.PlaneGeometry(L * 1.18, halfW * 3.1), shadowM); gm.rotation.x = -Math.PI / 2; ground.add(gm);
  for (const w of wheels) { const p = new THREE.Mesh(new THREE.PlaneGeometry(rt * 1.5, tw * 2.6), shadowM); p.rotation.x = -Math.PI / 2; p.position.set(w.position.x, 0.001, w.position.z); ground.add(p); }
  ground.position.y = 0.003; ground.renderOrder = -1;
  const root = new THREE.Group();
  root.add(ground, gL, gR, inner, ...wheels);
  const api = {
    root, L, H, halfW, wheels, shadowM, inner,
    wheelPoint: new THREE.Vector3(x0, wy, halfW * sp.track), lampPoint, centre: new THREE.Vector3(0, H * 0.5, 0),
    explode(e) {
      gL.position.z = e * halfW * 1.05; gR.position.z = -e * halfW * 1.05;
      gL.position.y = gR.position.y = e * 0.05;
      for (const w of wheels) w.position.z = w.userData.z0 + w.userData.side * e * halfW * 2.1;
      for (const a of axles) a.scale.z = halfW * (1.6 + e * 4.2);
    },
    spin(a) { for (const w of wheels) w.userData.spin.rotation.z = a; },
  };
  return api;
}

/**
 * Visore: un solo renderer con canvas trasparente, che si sposta tra gli "host" (palco, giro, scheda).
 * Camera ortografica in pixel: 1 unità = 1 px del canvas, così l'auto 3D combacia con l'immagine di profilo.
 * Stato in `v.s`: yaw, elev (rad), ppm (px per metro), gx/gy (punto dello schermo in cui cade `focus`), pitch, explode, spin.
 */
export function createViewer() {
  const canvas = document.createElement('canvas');
  canvas.className = 'gl3d'; canvas.setAttribute('aria-hidden', 'true');
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MOB ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -6000, 6000);
  // luce d'ambiente vera (stanza con pannelli luminosi, prefiltrata) + luce chiave e controluce; tone mapping neutro per i pastelli
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; pmrem.dispose();
  scene.environmentIntensity = 0.85;
  const sun = new THREE.DirectionalLight(0xfff4e2, 1.0); sun.position.set(-0.6, 1.3, 1.5); scene.add(sun);
  const rim = new THREE.DirectionalLight(0xe8f0ff, 0.35); rim.position.set(1, 0.6, -1.2); scene.add(rim);
  const rig = new THREE.Group(), yawG = new THREE.Group(), pitchG = new THREE.Group();
  rig.add(yawG); yawG.add(pitchG); scene.add(rig);
  const v = {
    canvas, model: null, host: null, w: 1, h: 1, dirty: true, lost: false,
    s: { yaw: 0, elev: 0, ppm: 200, gx: 0, gy: 0, pitch: 0, explode: 0, spin: 0, shadow: 0, focus: new THREE.Vector3() },
  };
  const tmp = new THREE.Vector3();
  v.attach = (host) => { if (v.host !== host) { host.appendChild(canvas); v.host = host; } v.size(); };
  v.detach = () => { if (canvas.parentNode) canvas.parentNode.removeChild(canvas); v.host = null; };
  v.size = () => {
    if (!v.host) return;
    const w = Math.max(2, v.host.clientWidth), h = Math.max(2, v.host.clientHeight);
    if (w === v.w && h === v.h) return;
    v.w = w; v.h = h; renderer.setSize(w, h, false);
    camera.left = -w / 2; camera.right = w / 2; camera.top = h / 2; camera.bottom = -h / 2; camera.updateProjectionMatrix();
    v.dirty = true;
  };
  v.setModel = (m) => { if (v.model === m) return; if (v.model) pitchG.remove(v.model.root); v.model = m; if (m) pitchG.add(m.root); v.dirty = true; };
  // mette il modello corrente nella posa `s`: `focus` (coordinate del modello) cade nel punto gx, gy del canvas
  const pose = (s) => {
    rig.rotation.x = s.elev; yawG.rotation.y = s.yaw; pitchG.rotation.z = s.pitch;
    rig.scale.setScalar(s.ppm);
    v.model.shadowM.opacity = s.shadow * (1 - 0.6 * s.explode);
    v.model.explode(s.explode); v.model.spin(s.spin);
    rig.position.set(0, 0, 0); rig.updateMatrixWorld(true);
    tmp.set(s.focus.x, s.focus.y, s.focus.z); pitchG.localToWorld(tmp);
    rig.position.set(s.gx - v.w / 2 - tmp.x, v.h / 2 - s.gy - tmp.y, 0);
  };
  v.render = () => {
    if (!v.model || !v.host || v.lost) return;
    pose(v.s);
    renderer.render(scene, camera);
    v.last = null; v.dirty = false;
  };
  /* più auto nello stesso canvas (lo slider): una sola pulizia, poi ogni modello nella sua posa.
     items: [{ model, s }] con s come v.s. Le auto non si sovrappongono: la profondità si azzera tra l'una e l'altra. */
  v.renderMany = (items) => {
    if (!v.host || v.lost) return;
    renderer.autoClear = false; renderer.clear();
    for (const it of items) { v.setModel(it.model); pose(it.s); renderer.clearDepth(); renderer.render(scene, camera); }
    renderer.autoClear = true;
    v.last = items; v.dirty = false;
  };
  /* ritaglio dell'ultimo fotogramma (in px CSS del canvas) su un canvas 2D: serve alla scheda per far volare
     esattamente l'auto che si vede, senza passare per un'immagine diversa */
  v.snap = (x, y, w, h) => {
    if (v.last) v.renderMany(v.last); else v.render();
    const r = renderer.getPixelRatio(), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * r)); c.height = Math.max(1, Math.round(h * r));
    c.getContext('2d').drawImage(canvas, x * r, y * r, w * r, h * r, 0, 0, c.width, c.height);
    return c;
  };
  v.warm = () => { try { renderer.compile(scene, camera); renderer.render(scene, camera); } catch (e) { /* si compilerà al primo uso */ } };
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); v.lost = true; });
  canvas.addEventListener('webglcontextrestored', () => { v.lost = false; v.dirty = true; });
  return v;
}
