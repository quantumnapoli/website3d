// Cinevoro: muro di locandine su diagramma di Voronoi pesato (power diagram) calcolato sulla GPU
// con il Jump Flooding Algorithm, celle mosse da una simulazione a molle, locandine a due livelli di dettaglio.
//
// Pipeline per fotogramma:
//   1. simulazione (CPU): posizioni e pesi delle celle -> texture float "seeds"
//   2. seed pass: un punto per cella nella texture JFA (mezza risoluzione, con margine fuori schermo)
//   3. JFA: log2(n) passate ping-pong, ogni texel trova la cella più vicina (distanza di potenza)
//   4. composizione a piena risoluzione: per ogni pixel si riconfronta la cella esatta tra i candidati
//      del vicinato, si calcola la distanza dal bordo (linee nette anche con JFA a mezza risoluzione)
//      e si campiona la locandina dall'atlante basso o dalla cache ad alta risoluzione.
import * as THREE from 'three';

const gsap = window.gsap;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const small = matchMedia('(max-width: 760px)').matches;
document.documentElement.classList.toggle('is-touch', coarse);

// ---------------------------------------------------------------------------------------------
// Costanti di layout: ogni cella "a riposo" è un rettangolo 2x3 unità (proporzione locandina)
const CW = 2, CH = 3;
const R0 = 1.5;                 // raggio di potenza di base (con pesi uguali si annulla)
const TILE_LO = [32, 48];       // locandina nell'atlante basso
const TILE_HI = [128, 192];     // locandina nella cache ad alta risoluzione
const HI_THRESHOLD = 58;        // larghezza in px css oltre la quale serve la versione alta

// ---------------------------------------------------------------------------------------------
// Dati
async function loadData() {
  try {
    const res = await fetch('data/films.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(res.status);
    const d = await res.json();
    if (d.placeholder || !d.films) throw new Error('placeholder');
    const films = d.films.map((f, i) => ({
      i, id: f[0], title: f[1], year: f[2] || null, genres: f[3] || [], rating: f[4], poster: f[5] || null, votes: f[6] || 0,
    }));
    return { ...d, films, placeholder: false };
  } catch {
    // Nessun dato ancora generato (tools/build-data.mjs): anteprima tecnica con segnaposto numerati.
    // Nessun titolo, anno o voto inventato: le celle mostrano solo il numero.
    const n = 5000;
    const films = Array.from({ length: n }, (_, i) => ({ i, id: null, title: null, year: null, genres: [], rating: null, poster: null, votes: 0 }));
    return { placeholder: true, count: n, genres: [], films, atlas: null, mid: null, tmdbImage: null };
  }
}

// Atlante basso: un'unica immagine con tutte le locandine in piccolo
function placeholderTile(ctx, i, x, y, w, h) {
  const hue = (i * 137.508) % 360;
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, `hsl(${hue} 42% 30%)`);
  g.addColorStop(1, `hsl(${(hue + 40) % 360} 55% 12%)`);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(242,237,228,.85)';
  ctx.font = `600 ${Math.round(w * 0.24)}px "IBM Plex Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(i + 1), x + w / 2, y + h * 0.56);
  ctx.fillStyle = `hsl(${hue} 80% 62%)`;
  ctx.fillRect(x + w * 0.12, y + h * 0.12, w * 0.3, Math.max(1, h * 0.03));
}

async function loadLowAtlas(data, onProgress) {
  if (data.atlas) {
    const img = new Image();
    img.decoding = 'async';
    img.src = data.atlas.src;
    await img.decode();
    onProgress(1);
    return { image: img, cols: data.atlas.cols, rows: data.atlas.rows };
  }
  const n = data.films.length, cols = 100, rows = Math.ceil(n / cols);
  const c = document.createElement('canvas');
  c.width = cols * TILE_LO[0]; c.height = rows * TILE_LO[1];
  const ctx = c.getContext('2d');
  for (let i = 0; i < n; i++) {
    placeholderTile(ctx, i, (i % cols) * TILE_LO[0], Math.floor(i / cols) * TILE_LO[1], TILE_LO[0], TILE_LO[1]);
    if (i % 500 === 0) { onProgress(i / n); await new Promise(requestAnimationFrame); }
  }
  onProgress(1);
  return { image: c, cols, rows };
}

function loadHiImage(data, i) {
  if (data.mid) {
    return new Promise((ok, ko) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => ok(img);
      img.onerror = ko;
      img.src = `${data.mid.path}${i}${data.mid.ext}`;
    });
  }
  const c = document.createElement('canvas');
  c.width = TILE_HI[0]; c.height = TILE_HI[1];
  const ctx = c.getContext('2d');
  placeholderTile(ctx, i, 0, 0, c.width, c.height);
  ctx.fillStyle = 'rgba(242,237,228,.5)';
  ctx.font = '500 11px "IBM Plex Mono", monospace';
  ctx.fillText('SEGNAPOSTO', c.width / 2, c.height * 0.82);
  return new Promise((ok) => setTimeout(() => ok(c), 40 + Math.random() * 120));
}

// ---------------------------------------------------------------------------------------------
// Layout: posizioni "di casa" delle celle. Si cambia layout spostando le case: la simulazione fa il resto.
function gridSlots(n) {
  // posizioni della griglia ordinate per distanza dal centro (in unità mondo): spirale circolare
  const side = Math.ceil(Math.sqrt(n * 1.9)) + 4;
  const slots = [];
  for (let r = -side; r <= side; r++) for (let c = -side; c <= side; c++) {
    const x = c * CW, y = r * CH;
    slots.push([x, y, x * x + y * y + (Math.atan2(y, x) + Math.PI) * 1e-3]);
  }
  slots.sort((a, b) => a[2] - b[2]);
  return slots.slice(0, n);
}

function layoutFame(films) {
  const slots = gridSlots(films.length);
  return films.map((_, i) => [slots[i][0], slots[i][1]]);
}

function layoutYear(films) {
  // linea del tempo: colonne per anno da sinistra a destra, dentro la colonna i più votati al centro
  const n = films.length;
  const rows = Math.round(Math.sqrt(n / 2.2));
  const order = films.map((f) => f.i).sort((a, b) => (films[a].year ?? 9999) - (films[b].year ?? 9999) || a - b);
  const cols = Math.ceil(n / rows);
  const pos = new Array(n);
  order.forEach((idx, k) => {
    const c = Math.floor(k / rows), rr = k % rows;
    const centered = rr % 2 ? -Math.ceil(rr / 2) : rr / 2;
    pos[idx] = [(c - cols / 2) * CW, centered * CH];
  });
  return pos;
}

function layoutGenre(films, data) {
  // isole per genere principale disposte su un anello, ciascuna a spirale
  const groups = new Map();
  films.forEach((f) => {
    const g = f.genres.length ? f.genres[0] : (data.placeholder ? f.i % 12 : -1);
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(f.i);
  });
  const list = [...groups.entries()].sort((a, b) => b[1].length - a[1].length);
  const pos = new Array(films.length);
  // centri delle isole: la più grande al centro, le altre a spirale di Fermat attorno
  let placed = [];
  list.forEach(([, ids], k) => {
    const slots = gridSlots(ids.length);
    const rad = Math.sqrt(ids.length * CW * CH / Math.PI);
    let cx = 0, cy = 0;
    if (k > 0) {
      for (let a = 0; ; a += 0.35) {
        const d = 6 + a * 2.2;
        cx = Math.cos(a) * d; cy = Math.sin(a) * d;
        if (placed.every((p) => Math.hypot(p[0] - cx, p[1] - cy) > p[2] + rad + 5)) break;
      }
    }
    placed.push([cx, cy, rad]);
    const sx = Math.round(cx / CW) * CW, sy = Math.round(cy / CH) * CH;
    ids.forEach((id, j) => { pos[id] = [sx + slots[j][0], sy + slots[j][1]]; });
  });
  return pos;
}

// ---------------------------------------------------------------------------------------------
// Shader
const COMMON = /* glsl */`
precision highp float;
precision highp int;
uniform sampler2D uSeeds;
uniform int uSeedsW;
uniform vec2 uCenter;
uniform float uZoom;
uniform vec2 uRes;
uniform float uMargin;
uniform vec2 uJfaRes;
vec4 seed(float id){ int i = int(id); return texelFetch(uSeeds, ivec2(i % uSeedsW, i / uSeedsW), 0); }
vec2 toPx(vec2 w){ return (w - uCenter) * uZoom + uRes * 0.5; }
vec2 jfaToPx(vec2 j){ return (j / uJfaRes * (1.0 + 2.0 * uMargin) - uMargin) * uRes; }
vec2 pxToJfa(vec2 p){ return (p / uRes + uMargin) / (1.0 + 2.0 * uMargin) * uJfaRes; }
float pdist(vec2 p, vec4 s){ vec2 d = p - toPx(s.xy); float r = s.z * uZoom; return dot(d, d) - r * r; }
`;

const SEED_VS = /* glsl */`${COMMON}
in float aIndex;
flat out float vId;
void main(){
  vec4 s = seed(aIndex);
  vec2 p = toPx(s.xy);
  vec2 uv = pxToJfa(p) / uJfaRes;
  gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
  gl_PointSize = 1.0;
  vId = aIndex + 1.0;
}`;
const SEED_FS = /* glsl */`
precision highp float;
out vec4 fragColor;
flat in float vId;
void main(){ fragColor = vec4(vId, 0.0, 0.0, 1.0); }`;

const QUAD_VS = /* glsl */`
out vec2 vUv;
void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const JFA_FS = /* glsl */`${COMMON}
out vec4 fragColor;
uniform sampler2D uPrev;
uniform float uStep;
void main(){
  vec2 j = gl_FragCoord.xy;
  vec2 p = jfaToPx(j);
  float best = 0.0, bd = 1e30;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 q = j + vec2(x, y) * uStep;
    if (q.x < 0.0 || q.y < 0.0 || q.x >= uJfaRes.x || q.y >= uJfaRes.y) continue;
    float id = texelFetch(uPrev, ivec2(q), 0).r;
    if (id < 0.5) continue;
    float d = pdist(p, seed(id - 1.0));
    if (d < bd) { bd = d; best = id; }
  }
  fragColor = vec4(best, 0.0, 0.0, 1.0);
}`;

const FINAL_FS = /* glsl */`${COMMON}
out vec4 fragColor;
uniform sampler2D uJfa;
uniform sampler2D uCells;      // x: slot hi (+1), y: alpha hi, z: dim, w: highlight
uniform sampler2D uLow;
uniform vec2 uLowGrid;
uniform sampler2D uHi;
uniform vec2 uHiGrid;
uniform float uDpr;
uniform float uTime;
uniform float uSelected;       // id+1 della cella aperta
uniform vec3 uAccent;
uniform vec3 uBg;
uniform float uIntro;

vec4 cell(float id){ int i = int(id); return texelFetch(uCells, ivec2(i % uSeedsW, i / uSeedsW), 0); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main(){
  vec2 p = gl_FragCoord.xy;
  vec2 j = pxToJfa(p);
  ivec2 jc = ivec2(floor(j));
  // candidati: le celle trovate dal JFA nel vicinato 3x3
  float ids[9]; int n = 0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    ivec2 q = clamp(jc + ivec2(x, y), ivec2(0), ivec2(uJfaRes) - 1);
    float id = texelFetch(uJfa, q, 0).r;
    if (id < 0.5) continue;
    bool dup = false;
    for (int k = 0; k < 9; k++) { if (k >= n) break; if (ids[k] == id) dup = true; }
    if (!dup) { ids[n] = id; n++; }
  }
  vec3 bg = uBg * (0.85 + 0.15 * hash(floor(p / 2.0) + floor(uTime * 12.0)));
  if (n == 0) { fragColor = vec4(bg, 1.0); return; }

  float best = ids[0]; vec4 sb = seed(best - 1.0); float bd = pdist(p, sb);
  for (int k = 1; k < 9; k++) { if (k >= n) break; vec4 s = seed(ids[k] - 1.0); float d = pdist(p, s); if (d < bd) { bd = d; best = ids[k]; sb = s; } }
  // distanza (px) dal bordo più vicino: per il power diagram il bordo tra a e b è una retta
  float edge = 1e5;
  vec2 pa = toPx(sb.xy);
  for (int k = 0; k < 9; k++) {
    if (k >= n) break;
    if (ids[k] == best) continue;
    vec4 s = seed(ids[k] - 1.0);
    vec2 pb = toPx(s.xy);
    float e = (pdist(p, s) - bd) / (2.0 * max(length(pb - pa), 1e-3));
    edge = min(edge, e);
  }

  // locandina centrata sul seme, scalata col peso della cella
  float scale = sb.z / ${R0.toFixed(1)};
  vec2 wp = (p - uRes * 0.5) / uZoom + uCenter;
  vec2 box = vec2(${CW.toFixed(1)}, ${CH.toFixed(1)}) * scale * 1.06;
  vec2 local = (wp - sb.xy) / box + 0.5;
  vec2 over = max(abs(local - 0.5) - 0.5, 0.0);
  float outside = max(over.x * box.x, over.y * box.y);           // unità mondo fuori dal riquadro
  if (sb.w > 0.5 && outside > 0.9 * scale) { fragColor = vec4(bg, 1.0); return; }   // bordo esterno del muro
  vec2 uv = clamp(local, 0.0, 1.0);

  vec4 c = cell(best - 1.0);
  float id0 = best - 1.0;
  vec2 lg = vec2(mod(id0, uLowGrid.x), floor(id0 / uLowGrid.x));
  vec2 inset = vec2(0.5) / vec2(${TILE_LO[0]}.0, ${TILE_LO[1]}.0);
  vec2 luv = clamp(uv, inset, 1.0 - inset);
  vec2 lowUv = vec2((lg.x + luv.x) / uLowGrid.x, 1.0 - (lg.y + 1.0 - luv.y) / uLowGrid.y);
  vec3 col = texture(uLow, lowUv).rgb;
  if (c.x > 0.5) {
    float s = c.x - 1.0;
    vec2 hg = vec2(mod(s, uHiGrid.x), floor(s / uHiGrid.x));
    vec2 hin = vec2(0.5) / vec2(${TILE_HI[0]}.0, ${TILE_HI[1]}.0);
    vec2 huv = clamp(uv, hin, 1.0 - hin);
    vec3 hi = texture(uHi, (hg + huv) / uHiGrid).rgb;
    col = mix(col, hi, c.y);
  }
  // colore: filtro (dim), riempimento oltre il riquadro, evidenziazione
  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(col, vec3(lum) * 0.28, c.z * 0.82);
  col *= 1.0 - smoothstep(0.0, 2.5 * scale, outside) * 0.45;
  col *= 0.86 + 0.14 * c.w;
  float sel = step(abs(best - uSelected), 0.5);

  // bordi: linea di separazione con antialias, più spessa da lontano
  float gap = mix(0.6, 1.6, clamp(uZoom / (uDpr * 30.0), 0.0, 1.0)) * uDpr;
  float aa = smoothstep(gap - 0.8, gap + 0.8, edge);
  vec3 line = mix(uBg, uAccent, sel * 0.9);
  float ring = sel * (1.0 - smoothstep(gap + 1.5 * uDpr, gap + 3.5 * uDpr, edge));
  col = mix(line, col, aa);
  col = mix(col, uAccent, ring * 0.9);

  // vignetta e grana
  vec2 q = p / uRes - 0.5;
  col *= 1.0 - dot(q, q) * 0.55;
  col += (hash(p + uTime) - 0.5) * 0.035;
  col = mix(bg, col, uIntro);
  fragColor = vec4(col, 1.0);
}`;

const BLIT_FS = /* glsl */`
precision highp float;
out vec4 fragColor;
in vec2 vUv;
uniform sampler2D uMap;
void main(){ fragColor = vec4(texture(uMap, vUv).rgb, 1.0); }`;

// ---------------------------------------------------------------------------------------------
function webgl2() {
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
}

function fmtIt(n) { return n.toLocaleString('it-IT'); }

async function main() {
  const loaderNum = $('.js-load-num');
  const bar = $('.loader__bar i');
  const data = await loadData();
  const films = data.films;
  const N = films.length;
  $$('.js-total').forEach((e) => (e.textContent = N));
  $$('.js-total-it').forEach((e) => (e.textContent = fmtIt(N)));
  if (data.placeholder) {
    $('.js-notice').hidden = false;
    $('.js-credit-data').hidden = true;
    $('.search').hidden = true;
    $('.js-genres').hidden = true;
  }

  if (!webgl2()) return fallback(data);

  let lowProgress = 0;
  const setProgress = (v) => {
    lowProgress = v;
    loaderNum.textContent = Math.round(v * N);
    bar.style.transform = `scaleX(${v})`;
  };
  const low = await loadLowAtlas(data, setProgress);

  // --- renderer
  const canvas = $('#gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  const gl = renderer.getContext();
  if (!gl.getExtension('EXT_color_buffer_float')) return fallback(data);
  const DPR = Math.min(devicePixelRatio || 1, small ? 1.6 : 2);
  renderer.setPixelRatio(DPR);
  renderer.autoClear = false;
  const JFA_SCALE = small ? 0.42 : 0.5;
  const MARGIN = 0.12;

  const seedsW = 128, seedsH = Math.ceil(N / seedsW);
  const seedArr = new Float32Array(seedsW * seedsH * 4);
  const cellArr = new Float32Array(seedsW * seedsH * 4);
  const seedTex = new THREE.DataTexture(seedArr, seedsW, seedsH, THREE.RGBAFormat, THREE.FloatType);
  const cellTex = new THREE.DataTexture(cellArr, seedsW, seedsH, THREE.RGBAFormat, THREE.FloatType);
  for (const t of [seedTex, cellTex]) { t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; }

  const lowTex = new THREE.Texture(low.image);
  lowTex.colorSpace = THREE.NoColorSpace;
  lowTex.minFilter = THREE.LinearFilter; lowTex.magFilter = THREE.LinearFilter; lowTex.generateMipmaps = false;
  lowTex.needsUpdate = true;

  // cache ad alta risoluzione: render target in cui si "stampano" le locandine man mano
  const HI_SIZE = Math.min(small ? 2048 : 4096, gl.getParameter(gl.MAX_TEXTURE_SIZE));
  const hiCols = Math.floor(HI_SIZE / TILE_HI[0]), hiRows = Math.floor(HI_SIZE / TILE_HI[1]);
  const hiRT = new THREE.WebGLRenderTarget(hiCols * TILE_HI[0], hiRows * TILE_HI[1], { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
  const HI_SLOTS = hiCols * hiRows;

  const mkRT = (w, h) => new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, generateMipmaps: false });
  let jfaA = mkRT(1, 1), jfaB = mkRT(1, 1);

  const common = {
    uSeeds: { value: seedTex }, uSeedsW: { value: seedsW }, uCenter: { value: new THREE.Vector2() }, uZoom: { value: 10 },
    uRes: { value: new THREE.Vector2(1, 1) }, uMargin: { value: MARGIN }, uJfaRes: { value: new THREE.Vector2(1, 1) },
  };
  const cam2 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // seed pass
  const seedGeo = new THREE.BufferGeometry();
  seedGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  seedGeo.setAttribute('aIndex', new THREE.BufferAttribute(Float32Array.from({ length: N }, (_, i) => i), 1));
  const seedMat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: common, vertexShader: SEED_VS, fragmentShader: SEED_FS, depthTest: false, depthWrite: false });
  const seedPts = new THREE.Points(seedGeo, seedMat);
  seedPts.frustumCulled = false;
  const seedScene = new THREE.Scene(); seedScene.add(seedPts);

  const quad = new THREE.PlaneGeometry(2, 2);
  const jfaMat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { ...common, uPrev: { value: null }, uStep: { value: 1 } }, vertexShader: QUAD_VS, fragmentShader: JFA_FS, depthTest: false, depthWrite: false });
  const jfaScene = new THREE.Scene(); const jfaMesh = new THREE.Mesh(quad, jfaMat); jfaMesh.frustumCulled = false; jfaScene.add(jfaMesh);

  const accent = new THREE.Color('#ff5b2e'), bgc = new THREE.Color('#0b0a09');
  const finalMat = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    uniforms: {
      ...common, uJfa: { value: null }, uCells: { value: cellTex }, uLow: { value: lowTex }, uLowGrid: { value: new THREE.Vector2(low.cols, low.rows) },
      uHi: { value: hiRT.texture }, uHiGrid: { value: new THREE.Vector2(hiCols, hiRows) }, uDpr: { value: DPR }, uTime: { value: 0 },
      uSelected: { value: 0 }, uAccent: { value: new THREE.Vector3(accent.r, accent.g, accent.b) }, uBg: { value: new THREE.Vector3(bgc.r, bgc.g, bgc.b) },
      uIntro: { value: 0 },
    },
    vertexShader: QUAD_VS, fragmentShader: FINAL_FS, depthTest: false, depthWrite: false,
  });
  const finalScene = new THREE.Scene(); const finalMesh = new THREE.Mesh(quad, finalMat); finalMesh.frustumCulled = false; finalScene.add(finalMesh);

  const blitMat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { uMap: { value: null } }, vertexShader: QUAD_VS, fragmentShader: BLIT_FS, depthTest: false, depthWrite: false });
  const blitScene = new THREE.Scene(); const blitMesh = new THREE.Mesh(quad, blitMat); blitMesh.frustumCulled = false; blitScene.add(blitMesh);

  // --- stato delle celle
  const px = new Float32Array(N), py = new Float32Array(N), vx = new Float32Array(N), vy = new Float32Array(N);
  const hx = new Float32Array(N), hy = new Float32Array(N), rr = new Float32Array(N).fill(R0);
  const dim = new Float32Array(N), dimT = new Float32Array(N), hiA = new Float32Array(N), slotOf = new Int32Array(N).fill(-1);
  const layouts = { fame: layoutFame(films), year: null, genre: null };
  let layoutName = 'fame';
  const edge = new Float32Array(N);
  const setHomes = (pos) => {
    const occ = new Set();
    for (let i = 0; i < N; i++) { hx[i] = pos[i][0]; hy[i] = pos[i][1]; occ.add(`${Math.round(hx[i] / CW)},${Math.round(hy[i] / CH)}`); }
    // cella di confine: le manca almeno una vicina (anche in diagonale)
    for (let i = 0; i < N; i++) {
      const c = Math.round(hx[i] / CW), r = Math.round(hy[i] / CH);
      let e = 0;
      for (let y = -1; y <= 1 && !e; y++) for (let x = -1; x <= 1; x++) if (!occ.has(`${c + x},${r + y}`)) { e = 1; break; }
      edge[i] = e;
    }
  };
  setHomes(layouts.fame);
  for (let i = 0; i < N; i++) {
    // partenza: tutte compresse al centro, esplodono verso casa durante l'intro
    const a = i * 2.39996, d = Math.sqrt(i) * 0.08;
    px[i] = reducedMotion ? hx[i] : Math.cos(a) * d; py[i] = reducedMotion ? hy[i] : Math.sin(a) * d;
  }
  let bounds = homeBounds();
  function homeBounds() {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < N; i++) { x0 = Math.min(x0, hx[i]); y0 = Math.min(y0, hy[i]); x1 = Math.max(x1, hx[i]); y1 = Math.max(y1, hy[i]); }
    return { x0: x0 - CW, y0: y0 - CH, x1: x1 + CW, y1: y1 + CH };
  }

  // --- camera (zoom in px css per unità)
  const cam = { x: 0, y: 0, z: 6 };
  let W = 1, H = 1;
  const fitZoom = () => Math.min(W / (bounds.x1 - bounds.x0), H / (bounds.y1 - bounds.y0)) * 0.92;
  const minZoom = () => Math.max(fitZoom() * 0.85, 3.2);
  const maxZoom = () => H / (CH * 1.15);
  const clampCam = () => {
    cam.z = Math.min(Math.max(cam.z, minZoom()), maxZoom());
    const m = 0.5;
    cam.x = Math.min(Math.max(cam.x, bounds.x0 - m * W / cam.z), bounds.x1 + m * W / cam.z);
    cam.y = Math.min(Math.max(cam.y, bounds.y0 - m * H / cam.z), bounds.y1 + m * H / cam.z);
  };

  function resize() {
    W = innerWidth; H = innerHeight;
    renderer.setSize(W, H, false);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    const bw = Math.round(W * DPR), bh = Math.round(H * DPR);
    common.uRes.value.set(bw, bh);
    const jw = Math.max(64, Math.round(bw * (1 + 2 * MARGIN) * JFA_SCALE)), jh = Math.max(64, Math.round(bh * (1 + 2 * MARGIN) * JFA_SCALE));
    jfaA.setSize(jw, jh); jfaB.setSize(jw, jh);
    common.uJfaRes.value.set(jw, jh);
  }
  resize();
  addEventListener('resize', () => { resize(); clampCam(); });

  // --- cache alta risoluzione (LRU)
  const slotOwner = new Int32Array(HI_SLOTS).fill(-1), slotUsed = new Float64Array(HI_SLOTS);
  const pending = new Set(); let inflight = 0; const MAX_INFLIGHT = small ? 4 : 8;
  let frame = 0;
  function freeSlot() {
    let best = -1, t = Infinity;
    for (let s = 0; s < HI_SLOTS; s++) {
      if (slotOwner[s] < 0) return s;
      if (slotUsed[s] < t) { t = slotUsed[s]; best = s; }
    }
    if (slotUsed[best] >= frame - 2) return -1; // tutte in uso adesso: niente sfratti
    const old = slotOwner[best]; slotOf[old] = -1; hiA[old] = 0; slotOwner[best] = -1;
    return best;
  }
  function stamp(slot, img) {
    const t = new THREE.Texture(img); t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true;
    blitMat.uniforms.uMap.value = t;
    const x = (slot % hiCols) * TILE_HI[0], y = Math.floor(slot / hiCols) * TILE_HI[1];
    hiRT.viewport.set(x, y, TILE_HI[0], TILE_HI[1]);
    hiRT.scissor.set(x, y, TILE_HI[0], TILE_HI[1]); hiRT.scissorTest = true;
    renderer.setRenderTarget(hiRT); renderer.render(blitScene, cam2);
    hiRT.scissorTest = false; renderer.setRenderTarget(null);
    t.dispose();
  }
  function requestHi(i) {
    if (slotOf[i] >= 0 || pending.has(i) || inflight >= MAX_INFLIGHT) return;
    pending.add(i); inflight++;
    loadHiImage(data, i).then((img) => {
      const s = freeSlot();
      if (s < 0) return;
      stamp(s, img);
      slotOwner[s] = i; slotOf[i] = s; slotUsed[s] = frame; hiA[i] = 0;
    }).catch(() => {}).finally(() => { pending.delete(i); inflight--; });
  }
  const want = [];
  function updateLod() {
    const thr = HI_THRESHOLD;
    const vx0 = cam.x - W / 2 / cam.z - CW, vx1 = cam.x + W / 2 / cam.z + CW, vy0 = cam.y - H / 2 / cam.z - CH, vy1 = cam.y + H / 2 / cam.z + CH;
    want.length = 0;
    for (let i = 0; i < N; i++) {
      if (px[i] < vx0 || px[i] > vx1 || py[i] < vy0 || py[i] > vy1) continue;
      const size = CW * (rr[i] / R0) * cam.z;
      if (slotOf[i] >= 0) slotUsed[slotOf[i]] = frame;
      if (size > thr) want.push(i, size);
    }
    // i più grandi per primi
    const idx = []; for (let k = 0; k < want.length; k += 2) idx.push(k);
    idx.sort((a, b) => want[b + 1] - want[a + 1]);
    for (const k of idx.slice(0, Math.floor(HI_SLOTS * 0.85))) requestHi(want[k]);
  }

  // --- interazione
  const pointer = { x: -1e5, y: -1e5, inside: false };
  let hovered = -1, focused = -1, selected = -1;
  let focusStrength = 0;
  const screenToWorld = (sx, sy) => [(sx - W / 2) / cam.z + cam.x, (H / 2 - sy) / cam.z + cam.y];

  // griglia spaziale delle posizioni correnti per il picking
  const BUCKET = 4; const buckets = new Map();
  function rebuildBuckets() {
    buckets.clear();
    for (let i = 0; i < N; i++) {
      const k = Math.floor(px[i] / BUCKET) * 73856093 ^ Math.floor(py[i] / BUCKET) * 19349663;
      let b = buckets.get(k); if (!b) buckets.set(k, (b = [])); b.push(i);
    }
  }
  function pick(wx, wy) {
    let best = -1, bd = Infinity;
    const test = (i) => { const dx = wx - px[i], dy = wy - py[i]; const d = dx * dx + dy * dy - rr[i] * rr[i]; if (d < bd) { bd = d; best = i; } };
    const bx = Math.floor(wx / BUCKET), by = Math.floor(wy / BUCKET);
    for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) { const b = buckets.get((bx + x) * 73856093 ^ (by + y) * 19349663); if (b) b.forEach(test); }
    if (focused >= 0) test(focused);
    if (selected >= 0) test(selected);
    if (best < 0) return -1;
    // fuori dal muro?
    const s = rr[best] / R0;
    const ox = Math.abs(wx - px[best]) - CW * s * 0.53, oy = Math.abs(wy - py[best]) - CH * s * 0.53;
    if (Math.max(ox, oy) > 0.9 * s) return -1;
    return best;
  }

  // trascinamento con inerzia, rotella, pizzico
  const pts = new Map();
  let drag = null, vel = { x: 0, y: 0 }, lastTap = { t: 0, i: -1 }, moved = 0;
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) { drag = { x: e.clientX, y: e.clientY, t: performance.now() }; moved = 0; vel.x = vel.y = 0; flyTween?.kill(); }
    if (pts.size === 2) { const [a, b] = [...pts.values()]; drag = null; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: cam.z }; }
  });
  let pinch = null;
  canvas.addEventListener('pointermove', (e) => {
    pointer.x = e.clientX; pointer.y = e.clientY; pointer.inside = true;
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pts.size === 2) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, (pinch.z * d / pinch.d) / cam.z);
      moved = 99;
      return;
    }
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    const now = performance.now(), dt = Math.max(1, now - drag.t);
    moved += Math.abs(dx) + Math.abs(dy);
    cam.x -= dx / cam.z; cam.y += dy / cam.z;
    vel.x = (-dx / cam.z) / dt * 16; vel.y = (dy / cam.z) / dt * 16;
    drag = { x: e.clientX, y: e.clientY, t: now };
    clampCam();
  });
  const endPointer = (e) => {
    pts.delete(e.pointerId);
    if (pts.size < 2) pinch = null;
    if (pts.size === 0) {
      if (drag && performance.now() - drag.t > 80) vel.x = vel.y = 0;
      const wasTap = moved < 8;
      drag = null;
      if (wasTap && e.type === 'pointerup') tapAt(e.clientX, e.clientY, e.pointerType);
    }
    if (e.pointerType !== 'mouse') pointer.inside = false;
  };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('pointerleave', () => { pointer.inside = false; });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const k = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016));
    zoomAt(e.clientX, e.clientY, k);
  }, { passive: false });

  function zoomAt(sx, sy, k) {
    flyTween?.kill();
    const [wx, wy] = screenToWorld(sx, sy);
    cam.z *= k; clampCam();
    const [nx, ny] = screenToWorld(sx, sy);
    cam.x += wx - nx; cam.y += wy - ny; clampCam();
  }

  function tapAt(sx, sy, type) {
    const [wx, wy] = screenToWorld(sx, sy);
    const i = pick(wx, wy);
    if (i < 0) { if (selected >= 0) closeSheet(); return; }
    if (type === 'mouse') { open(i); return; }
    // touch: primo tocco mette a fuoco, secondo tocco sulla stessa cella apre
    const now = performance.now();
    if (focused === i && (now - lastTap.t < 4000)) open(i);
    else { hovered = i; setFocus(i); }
    lastTap = { t: now, i };
  }

  // --- tween di camera
  let flyTween = null;
  function flyTo(x, y, z, dur = 1.1) {
    flyTween?.kill();
    vel.x = vel.y = 0;
    if (reducedMotion) { cam.x = x; cam.y = y; cam.z = z; clampCam(); return; }
    flyTween = gsap.to(cam, { x, y, z, duration: dur, ease: 'power3.inOut', onUpdate: clampCam });
  }

  // --- didascalia del film a fuoco
  const capTitle = $('.js-cap-title'), capYear = $('.js-cap-year'), capRank = $('.js-cap-rank');
  let capFor = -2;
  function setCaption(i) {
    if (i === capFor) return;
    capFor = i;
    const f = films[i];
    if (i < 0) { $('.caption').classList.remove('is-on'); return; }
    $('.caption').classList.add('is-on');
    capRank.textContent = data.placeholder ? `Segnaposto n. ${i + 1}` : `N. ${i + 1}`;
    capYear.textContent = f.year ? ` · ${f.year}` : '';
    capTitle.textContent = f.title ?? `Locandina ${i + 1}`;
    if (!reducedMotion) gsap.fromTo(capTitle, { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.45, ease: 'power3.out' });
  }
  function setFocus(i) { focused = i; setCaption(i); }

  // --- scheda del film
  const sheet = $('.sheet');
  const detailCache = new Map();
  async function details(i) {
    if (!data.detail) return null;
    const chunk = Math.floor(i / data.detail.size);
    if (!detailCache.has(chunk)) detailCache.set(chunk, fetch(`${data.detail.path}${chunk}.json`).then((r) => r.json()).catch(() => ({})));
    const all = await detailCache.get(chunk);
    return all[i] || null;
  }
  async function open(i) {
    selected = i; setFocus(i);
    finalMat.uniforms.uSelected.value = i + 1;
    const f = films[i];
    const target = (small ? 0.3 : 0.5) * H / (CH * 3.4);
    // la scheda copre una parte dello schermo: si centra la cella nello spazio libero
    const offX = small ? 0 : -Math.min(220, W * 0.16) / target;
    const offY = small ? H * 0.17 / target : 0;
    flyTo(hx[i] - offX, hy[i] - offY, target, 0.9);
    $('.js-s-kicker').textContent = data.placeholder ? `Segnaposto n. ${i + 1} di ${fmtIt(N)}` : `N. ${i + 1} di ${fmtIt(N)} per numero di voti`;
    $('#sheet-title').textContent = f.title ?? `Locandina ${i + 1}`;
    $('.js-s-year').textContent = f.year ?? '—';
    $('.js-s-rating').textContent = f.rating != null ? `${f.rating.toFixed(1).replace('.', ',')} / 10` : '—';
    $('.js-s-genres').textContent = f.genres.length ? f.genres.map((g) => data.genres[g]).join(', ') : '—';
    $('.js-s-orig').textContent = '';
    $('.js-s-plot').textContent = data.placeholder ? 'Qui compariranno trama, titolo originale e collegamenti del film, letti da TMDB.' : '';
    const posterBox = $('.sheet__poster');
    posterBox.replaceChildren();
    const img = new Image();
    img.decoding = 'async';
    img.alt = f.title ? `Locandina di ${f.title}` : `Segnaposto numero ${i + 1}`;
    if (data.tmdbImage && f.poster) img.src = data.tmdbImage + f.poster;
    else if (data.mid) img.src = `${data.mid.path}${i}${data.mid.ext}`;
    else { const c = await loadHiImage(data, i); img.src = c.toDataURL(); }
    img.onerror = () => { if (data.mid && !img.dataset.fb) { img.dataset.fb = 1; img.src = `${data.mid.path}${i}${data.mid.ext}`; } };
    posterBox.append(img);
    const links = $('.sheet__links'); links.replaceChildren();
    if (f.id) {
      const q = encodeURIComponent(`${f.title} ${f.year ?? ''} film streaming`);
      links.append(link(`https://www.themoviedb.org/movie/${f.id}?language=it-IT`, 'Scheda su TMDB'), link(`https://www.google.com/search?q=${q}`, 'Dove vederlo'));
    }
    sheet.setAttribute('aria-hidden', 'false');
    sheet.classList.add('is-open');
    document.body.classList.add('has-sheet');
    const d = await details(i);
    if (selected === i && d) {
      $('.js-s-plot').textContent = d.o || 'Trama non disponibile in italiano.';
      if (d.ot && d.ot !== f.title) $('.js-s-orig').textContent = d.ot;
    }
  }
  function link(href, text) { const a = document.createElement('a'); a.href = href; a.target = '_blank'; a.rel = 'noopener'; a.textContent = text + ' ↗'; return a; }
  function closeSheet() {
    selected = -1; finalMat.uniforms.uSelected.value = 0;
    sheet.classList.remove('is-open'); sheet.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('has-sheet');
    canvas.focus({ preventScroll: true });
  }
  $('.js-close').addEventListener('click', closeSheet);

  // tastiera: frecce tra le celle vicine, Invio apre, Esc chiude
  addEventListener('keydown', (e) => {
    if (e.target.matches('input')) return;
    if (e.key === 'Escape') { if (selected >= 0) closeSheet(); return; }
    const dirs = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
    if (dirs[e.key]) {
      e.preventDefault();
      const from = focused >= 0 ? focused : pick(cam.x, cam.y);
      if (from < 0) return;
      const [dx, dy] = dirs[e.key];
      const tx = hx[from] + dx * CW, ty = hy[from] + dy * CH;
      let best = -1, bd = Infinity;
      for (let i = 0; i < N; i++) { const d = (hx[i] - tx) ** 2 + (hy[i] - ty) ** 2; if (d < bd) { bd = d; best = i; } }
      if (best >= 0 && bd < 1) {
        hovered = best; setFocus(best); kbFocus = true;
        if (selected >= 0) open(best); else flyTo(hx[best], hy[best], Math.max(cam.z, H / (CH * 6)), 0.5);
      }
    }
    if (e.key === 'Enter' && focused >= 0 && document.activeElement === canvas) open(focused);
    if (e.key === '+' || e.key === '=') zoomAt(W / 2, H / 2, 1.25);
    if (e.key === '-') zoomAt(W / 2, H / 2, 0.8);
  });
  let kbFocus = false;
  canvas.addEventListener('pointermove', () => { kbFocus = false; });

  // --- comandi
  $('.js-zoom-in').addEventListener('click', () => flyTo(cam.x, cam.y, Math.min(maxZoom(), cam.z * 1.6), 0.5));
  $('.js-zoom-out').addEventListener('click', () => flyTo(cam.x, cam.y, Math.max(minZoom(), cam.z / 1.6), 0.5));
  $('.js-zoom-fit').addEventListener('click', () => flyTo((bounds.x0 + bounds.x1) / 2, (bounds.y0 + bounds.y1) / 2, fitZoom(), 0.9));
  $('.js-random').addEventListener('click', () => {
    let i = Math.floor(Math.random() * N);
    if (activeGenre >= 0) { const pool = films.filter((f) => f.genres.includes(activeGenre)); if (pool.length) i = pool[Math.floor(Math.random() * pool.length)].i; }
    open(i);
  });
  $$('[data-layout]').forEach((b) => b.addEventListener('click', () => setLayout(b.dataset.layout)));
  function setLayout(name) {
    if (name === layoutName) return;
    layoutName = name;
    if (!layouts[name]) layouts[name] = name === 'year' ? layoutYear(films) : layoutGenre(films, data);
    setHomes(layouts[name]); bounds = homeBounds();
    $$('[data-layout]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.layout === name)));
    // piccolo calcio casuale: la ricomposizione sembra uno sciame, non una traslazione rigida
    if (!reducedMotion) for (let i = 0; i < N; i++) { vx[i] += (Math.random() - 0.5) * 0.6; vy[i] += (Math.random() - 0.5) * 0.6; }
    if (selected >= 0) closeSheet();
    flyTo((bounds.x0 + bounds.x1) / 2, (bounds.y0 + bounds.y1) / 2, fitZoom(), 1.4);
  }

  // filtro per genere
  let activeGenre = -1;
  const genresBox = $('#genres');
  if (data.genres.length) {
    const counts = data.genres.map((_, g) => films.filter((f) => f.genres.includes(g)).length);
    const mk = (g, label) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.g = g; b.textContent = label; b.setAttribute('aria-pressed', String(g === -1)); return b; };
    genresBox.append(mk(-1, 'Tutti'));
    data.genres.map((name, g) => [name, g]).filter(([, g]) => counts[g] > 0).sort((a, b) => counts[b[1]] - counts[a[1]])
      .forEach(([name, g]) => { const b = mk(g, name); const s = document.createElement('small'); s.textContent = counts[g]; b.append(s); genresBox.append(b); });
    genresBox.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      activeGenre = Number(b.dataset.g);
      $$('button', genresBox).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      for (let i = 0; i < N; i++) dimT[i] = activeGenre < 0 || films[i].genres.includes(activeGenre) ? 0 : 1;
      $('.js-genres').textContent = activeGenre < 0 ? 'Filtra' : data.genres[activeGenre];
    });
  }
  $('.js-genres').addEventListener('click', (e) => {
    const open = genresBox.hidden;
    genresBox.hidden = !open; e.currentTarget.setAttribute('aria-expanded', String(open));
  });

  // ricerca per titolo
  const q = $('#q'), results = $('.search__results');
  const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const index = films.map((f) => norm(f.title));
  q.addEventListener('input', () => {
    const v = norm(q.value.trim());
    results.replaceChildren();
    if (v.length < 2) { results.hidden = true; return; }
    const hits = [];
    for (let i = 0; i < N && hits.length < 8; i++) if (index[i].startsWith(v)) hits.push(i);
    for (let i = 0; i < N && hits.length < 8; i++) if (!hits.includes(i) && index[i].includes(v)) hits.push(i);
    hits.forEach((i) => {
      const li = document.createElement('li'); li.role = 'option'; li.tabIndex = -1;
      li.innerHTML = `<span></span><small>${films[i].year ?? ''}</small>`; li.firstChild.textContent = films[i].title;
      li.addEventListener('click', () => { open(i); results.hidden = true; q.blur(); });
      results.append(li);
    });
    results.hidden = !hits.length;
  });
  $('.search').addEventListener('submit', (e) => { e.preventDefault(); results.firstElementChild?.click(); });

  // ---------------------------------------------------------------------------------------------
  // simulazione: ogni cella è legata a casa da una molla; la cella a fuoco si gonfia e spinge via le vicine
  let intro = 0;
  function simulate(dt) {
    const k = dt * 60;
    const target = selected >= 0 ? selected : (pointer.inside || coarse || kbFocus ? focused : -1);
    focusStrength += ((target >= 0 ? 1 : 0) - focusStrength) * Math.min(1, 0.12 * k);
    const f = target >= 0 ? target : lastFocus;
    if (target >= 0) lastFocus = target;
    const fx = f >= 0 ? hx[f] : 0, fy = f >= 0 ? hy[f] : 0;
    const big = selected >= 0 ? 3.4 : 2.3;              // ingrandimento della cella a fuoco
    const reach = selected >= 0 ? 9 : 7;               // raggio d'influenza (unità)
    const stiff = reducedMotion ? 1 : 0.075, damp = reducedMotion ? 0 : 0.78;
    for (let i = 0; i < N; i++) {
      let tx = hx[i], ty = hy[i], tr = R0;
      if (f >= 0 && focusStrength > 0.001) {
        const dx = hx[i] - fx, dy = (hy[i] - fy) * (CW / CH), d = Math.hypot(dx, dy);
        if (i === f) tr = R0 * (1 + (big - 1) * focusStrength);
        else if (d < reach * 3) {
          // spinta radiale a campana (effetto lente): massima vicino alla cella a fuoco
          const push = (big - 1) * 0.95 * Math.exp(-d / reach) * focusStrength;
          const nx = dx / (d || 1), ny = (hy[i] - fy) / ((d || 1) * (CW / CH));
          tx += nx * push * CW; ty += ny * push * CW * 0.92;
          tr = R0 * (1 + 0.5 * Math.exp(-d / (reach * 0.6)) * focusStrength);
        }
      }
      if (reducedMotion) { px[i] = tx; py[i] = ty; rr[i] = tr; continue; }
      vx[i] = (vx[i] + (tx - px[i]) * stiff * Math.min(1, k)) * Math.pow(damp, k);
      vy[i] = (vy[i] + (ty - py[i]) * stiff * Math.min(1, k)) * Math.pow(damp, k);
      px[i] += vx[i] * k; py[i] += vy[i] * k;
      rr[i] += (tr - rr[i]) * Math.min(1, 0.16 * k);
      dim[i] += (dimT[i] - dim[i]) * Math.min(1, 0.1 * k);
      if (slotOf[i] >= 0 && hiA[i] < 1) hiA[i] = Math.min(1, hiA[i] + 0.08 * k);
    }
    if (reducedMotion) for (let i = 0; i < N; i++) { dim[i] = dimT[i]; if (slotOf[i] >= 0) hiA[i] = 1; }
  }
  let lastFocus = -1;

  function upload() {
    for (let i = 0; i < N; i++) {
      const o = i * 4;
      seedArr[o] = px[i]; seedArr[o + 1] = py[i]; seedArr[o + 2] = rr[i]; seedArr[o + 3] = edge[i];
      cellArr[o] = slotOf[i] + 1; cellArr[o + 1] = hiA[i]; cellArr[o + 2] = dim[i];
      cellArr[o + 3] = i === focused || i === selected ? 1 : 0;
    }
    seedTex.needsUpdate = true; cellTex.needsUpdate = true;
  }

  function render(t) {
    common.uCenter.value.set(cam.x, cam.y);
    common.uZoom.value = cam.z * DPR;
    finalMat.uniforms.uTime.value = t;
    // seed pass
    renderer.setRenderTarget(jfaA); renderer.setClearColor(0x000000, 0); renderer.clear(true, false, false);
    renderer.render(seedScene, cam2);
    // JFA
    const [jw, jh] = [common.uJfaRes.value.x, common.uJfaRes.value.y];
    let step = 1 << Math.ceil(Math.log2(Math.max(jw, jh)));
    let src = jfaA, dst = jfaB;
    const steps = [];
    for (step >>= 1; step >= 1; step >>= 1) steps.push(step);
    steps.push(1);
    for (const s of steps) {
      jfaMat.uniforms.uPrev.value = src.texture; jfaMat.uniforms.uStep.value = s;
      renderer.setRenderTarget(dst); renderer.render(jfaScene, cam2);
      [src, dst] = [dst, src];
    }
    finalMat.uniforms.uJfa.value = src.texture;
    renderer.setRenderTarget(null);
    renderer.render(finalScene, cam2);
  }

  // --- ciclo
  let last = performance.now();
  let fpsAvg = 60;
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; frame++;
    fpsAvg += (1 / Math.max(dt, 1e-3) - fpsAvg) * 0.05;
    // inerzia
    if (!drag && !pinch && (Math.abs(vel.x) + Math.abs(vel.y) > 1e-4)) {
      cam.x += vel.x * dt * 60; cam.y += vel.y * dt * 60;
      vel.x *= Math.pow(0.92, dt * 60); vel.y *= Math.pow(0.92, dt * 60);
      clampCam();
    }
    rebuildBuckets();
    if (pointer.inside && !drag && selected < 0 && !coarse) {
      const [wx, wy] = screenToWorld(pointer.x, pointer.y);
      const i = pick(wx, wy);
      if (i !== hovered) { hovered = i; if (i >= 0) setFocus(i); else setCaption(-1); }
      canvas.style.cursor = i >= 0 ? 'pointer' : 'grab';
    } else if (drag) canvas.style.cursor = 'grabbing';
    if (!pointer.inside && selected < 0 && !coarse && !kbFocus && focused >= 0 && focusStrength < 0.05) { setCaption(-1); }
    simulate(dt);
    if (frame % 6 === 0) updateLod();
    upload();
    render(now / 1000);
    requestAnimationFrame(tick);
  }

  // --- intro: il muro esplode dal centro e la camera si avvicina al cuore (i film più votati)
  window.__cinevoro = { cam, films, open, closeSheet, setLayout, fpsAvg: () => fpsAvg, N, flyTo, state: () => ({ focused, selected, hovered }) };
  cam.z = fitZoom() * 0.7; clampCam();
  requestAnimationFrame(tick);
  const loader = $('.loader');
  const closeZoom = Math.max(fitZoom() * 1.6, (small ? 34 : 46) / CW);
  if (reducedMotion) {
    finalMat.uniforms.uIntro.value = 1; cam.z = closeZoom; loader.remove(); document.body.classList.add('is-ready');
  } else {
    const tl = gsap.timeline({ delay: 0.15 });
    tl.to(loader, { opacity: 0, duration: 0.5, onComplete: () => loader.remove() })
      .to(finalMat.uniforms.uIntro, { value: 1, duration: 0.9, ease: 'power2.out' }, 0.1)
      .to(cam, { z: fitZoom(), duration: 1.4, ease: 'power2.out', onUpdate: clampCam }, 0.1)
      .to(cam, { z: closeZoom, x: 0, y: 0, duration: 1.8, ease: 'power3.inOut', onUpdate: clampCam }, 1.5)
      .add(() => document.body.classList.add('is-ready'), 1.2);
    flyTween = tl;
  }
}

function fallback(data) {
  $('.loader')?.remove();
  $('#gl').hidden = true;
  document.body.classList.add('no-webgl');
  const box = $('.fallback'); box.hidden = false;
  const ol = $('.fallback__list');
  data.films.slice(0, 300).forEach((f) => { const li = document.createElement('li'); li.textContent = f.title ? `${f.title}${f.year ? ` (${f.year})` : ''}` : `Segnaposto ${f.i + 1}`; ol.append(li); });
}

main().catch((err) => { console.error(err); });
