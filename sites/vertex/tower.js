// VERTEX — scena Three.js: il cantiere procedurale.
// Terreno all'alba → scavo → fondazioni → diagrid in acciaio (prima blueprint arancio, poi solido) → lastre di vetro
// → città e luci al crepuscolo. Tutto è guidato da uno stato numerico (0..1) impostato dallo scroll o dal configuratore.
import { THREE, isMobile, dotTexture } from './_shared/engine/core.js';

export const FLOORS = 64;
export const FH = 0.11;
export const H = FLOORS * FH;
const LEVELS = 16; // moduli diagrid (4 piani l'uno)
const NODES = 12; // nodi per anello
const PANELS = 24; // lastre per piano
const TWIST = Math.PI; // 180° di torsione dalla base alla cima
const PIT = 2.1; // metà lato dello scavo

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (t) => t * t * (3 - 2 * t);
export const radiusAt = (y) => {
  const t = clamp01(y / H);
  return 0.7 + 0.62 * Math.pow(1 - t, 5) + 0.1 * Math.sin(t * Math.PI);
};
export const twistAt = (y) => (y / H) * TWIST;
function surf(y, idx, n, out = new THREE.Vector3(), dr = 0) {
  const a = (idx / n) * Math.PI * 2 + twistAt(y);
  const r = radiusAt(y) + dr;
  return out.set(Math.cos(a) * r, y, Math.sin(a) * r);
}
function rng(seed) { // mulberry32: città sempre uguale
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Palette del giorno: alba → mattino → pomeriggio → tramonto → crepuscolo blu
const TOD = [
  { t: 0.0, top: '#25314d', hor: '#e9a98a', sun: '#ffc29a', el: 0.04, si: 1.3, hi: 0.55, ground: '#3b342c' },
  { t: 0.3, top: '#3f6aa6', hor: '#f1dcc0', sun: '#fff1da', el: 0.62, si: 2.8, hi: 1.1, ground: '#4a4034' },
  { t: 0.55, top: '#5a77a8', hor: '#ffbd85', sun: '#ffc07a', el: 0.42, si: 2.5, hi: 0.95, ground: '#4a3d30' },
  { t: 0.78, top: '#34345e', hor: '#ff7d48', sun: '#ff6c30', el: 0.07, si: 1.7, hi: 0.65, ground: '#3a2c26' },
  { t: 1.0, top: '#0b1430', hor: '#4e3a5a', sun: '#33406e', el: -0.12, si: 0.25, hi: 0.32, ground: '#15161c' },
].map((k) => ({ ...k, top: new THREE.Color(k.top), hor: new THREE.Color(k.hor), sun: new THREE.Color(k.sun), ground: new THREE.Color(k.ground) }));

export function createWorld(stage) {
  const { scene } = stage;
  const root = new THREE.Group();
  scene.add(root);
  const tmpM = new THREE.Matrix4();
  const tmpQ = new THREE.Quaternion();
  const tmpS = new THREE.Vector3();
  const tmpP = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);

  // ---------- cielo ----------
  const skyU = {
    uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() },
    uSun: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(1, 0.2, 0) },
  };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(150, 32, 16),
    new THREE.ShaderMaterial({
      uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uSun; uniform vec3 uSunDir; varying vec3 vD;
        void main(){
          float h = vD.y;
          vec3 c = mix(uHor, uTop, smoothstep(-0.02, 0.55, h));
          c = mix(c, uHor * 0.55, smoothstep(0.0, -0.2, h));
          float s = max(dot(normalize(vD), normalize(uSunDir)), 0.0);
          c += uSun * (pow(s, 900.0) * 3.0 + pow(s, 12.0) * 0.35 + pow(s, 3.0) * 0.08);
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    })
  );
  sky.renderOrder = -10;
  root.add(sky);

  scene.fog = new THREE.Fog(0x888888, 30, 170);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x3b342c, 0.8);
  const sun = new THREE.DirectionalLight(0xffffff, 2);
  root.add(hemi, sun, sun.target);

  // ---------- matcap dalla palette del giorno ----------
  // Niente mappe d'ambiente PMREM (troppo costose per frammento): riflessi di cielo e sole dipinti in un matcap
  // che si ridisegna quando cambia l'ora. Una sola lettura di texture per pixello.
  const mcCache = new Map();
  const hex = (c, k = 1) => '#' + c.clone().multiplyScalar(k).getHexString();
  function matcap(kind, k) {
    const S = 128, c = document.createElement('canvas');
    c.width = c.height = S;
    const ctx = c.getContext('2d');
    const glassy = kind === 'glass';
    const g = ctx.createLinearGradient(0, 0, 0, S);
    g.addColorStop(0, hex(k.top, glassy ? 1.05 : 0.5));
    g.addColorStop(0.47, hex(k.hor, glassy ? 1 : 0.55));
    g.addColorStop(0.53, hex(k.ground, glassy ? 0.7 : 0.35));
    g.addColorStop(1, glassy ? '#0d0f13' : '#07080a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    const rim = ctx.createRadialGradient(S / 2, S / 2, S * 0.3, S / 2, S / 2, S * 0.5);
    rim.addColorStop(0, 'rgba(255,255,255,0)');
    rim.addColorStop(1, glassy ? 'rgba(235,240,250,.38)' : 'rgba(220,225,235,.22)');
    ctx.fillStyle = rim; ctx.fillRect(0, 0, S, S);
    const sx = S * (0.28 + 0.44 * k.az), sy = S * (0.42 - k.el * 0.5);
    const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, S * (glassy ? 0.22 : 0.14));
    sg.addColorStop(0, hex(k.sun, 1)); sg.addColorStop(0.35, hex(k.sun, 0.5)); sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.max(0.15, Math.min(1, k.si / 2.4));
    ctx.fillStyle = sg; ctx.fillRect(0, 0, S, S);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  function matcapsFor(step, k) {
    if (!mcCache.has(step)) mcCache.set(step, { glass: matcap('glass', k), steel: matcap('steel', k) });
    return mcCache.get(step);
  }

  // ---------- terreno con scavo ----------
  const groundMat = new THREE.MeshLambertMaterial({ color: 0x3a362f });
  const gShape = new THREE.Shape();
  gShape.absarc(0, 0, 80, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.moveTo(-PIT, -PIT); hole.lineTo(PIT, -PIT); hole.lineTo(PIT, PIT); hole.lineTo(-PIT, PIT); hole.lineTo(-PIT, -PIT);
  gShape.holes.push(hole);
  const groundGeo = new THREE.ShapeGeometry(gShape, 64);
  groundGeo.rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(groundGeo, groundMat);
  root.add(ground);

  const grid = new THREE.GridHelper(40, 80, 0xff5a1f, 0x8c949c);
  grid.position.y = 0.004;
  grid.material.transparent = true; grid.material.opacity = 0.22; grid.material.depthWrite = false;
  root.add(grid);

  const pitMat = new THREE.MeshLambertMaterial({ color: 0x2a2520, side: THREE.BackSide });
  const pit = new THREE.Mesh(new THREE.BoxGeometry(PIT * 2, 3, PIT * 2), pitMat);
  pit.position.y = -1.5;
  root.add(pit);

  const TILE = 7, ts = (PIT * 2) / TILE;
  const tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(ts * 0.97, 0.3, ts * 0.97), groundMat, TILE * TILE);
  const tileData = [];
  for (let i = 0; i < TILE; i++) for (let j = 0; j < TILE; j++) {
    const x = -PIT + ts * (i + 0.5), z = -PIT + ts * (j + 0.5);
    tileData.push({ x, z, d: Math.hypot(x, z) / (PIT * 1.42) });
  }
  root.add(tiles);

  // fondazioni: pali + platea
  const concrete = new THREE.MeshLambertMaterial({ color: 0x9d9a92 });
  const piles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.1, 2.6, 10), new THREE.MeshMatcapMaterial({ color: 0xffffff }), 16);
  const pileXZ = [];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) pileXZ.push([-1.35 + i * 0.9, -1.35 + j * 0.9, (i * 4 + j) / 16]);
  root.add(piles);
  const raft = new THREE.Mesh(new THREE.BoxGeometry(PIT * 2 - 0.12, 0.6, PIT * 2 - 0.12), concrete);
  root.add(raft);

  // ---------- torre ----------
  const tower = new THREE.Group();
  root.add(tower);
  const steelMat = new THREE.MeshMatcapMaterial({ color: 0xffffff });
  piles.material = steelMat;

  // travi: diagonali del diagrid + anelli ai nodi
  const beams = [];
  for (let l = 0; l < LEVELS; l++) {
    const y0 = l * 4 * FH, y1 = (l + 1) * 4 * FH, off = (l % 2) * 0.5;
    for (let k = 0; k < NODES; k++) {
      const s = surf(y0, k + off, NODES);
      beams.push({ s, e: surf(y1, k + off + 0.5, NODES), f0: l * 4, f1: l * 4 + 4 });
      beams.push({ s: s.clone(), e: surf(y1, k + off - 0.5, NODES), f0: l * 4, f1: l * 4 + 4 });
    }
  }
  for (let l = 0; l <= LEVELS; l++) {
    const y = l * 4 * FH, off = (l % 2) * 0.5;
    for (let k = 0; k < NODES; k++) beams.push({ s: surf(y, k + off, NODES), e: surf(y, k + off + 1, NODES), f0: l * 4 - 0.6, f1: l * 4, ring: true });
  }
  beams.forEach((b) => {
    const d = new THREE.Vector3().subVectors(b.e, b.s);
    b.len = d.length();
    b.q = new THREE.Quaternion().setFromUnitVectors(UP, d.normalize());
  });
  const beamGeo = new THREE.CylinderGeometry(0.024, 0.024, 1, 6);
  beamGeo.translate(0, 0.5, 0);
  const beamMesh = new THREE.InstancedMesh(beamGeo, steelMat, beams.length);
  tower.add(beamMesh);

  // solai
  const slabs = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 0.022, 24), concrete, FLOORS);
  tower.add(slabs);
  // nucleo in calcestruzzo
  const coreGeo = new THREE.CylinderGeometry(0.3, 0.3, 1, 16);
  coreGeo.translate(0, 0.5, 0);
  const core = new THREE.Mesh(coreGeo, concrete);
  tower.add(core);

  // lastre di vetro
  const glassMat = new THREE.MeshMatcapMaterial({ color: 0xd6e2ee, transparent: true, opacity: 0.74, side: THREE.DoubleSide, depthWrite: false });
  const panels = [];
  for (let i = 0; i < FLOORS; i++) {
    const y = (i + 0.5) * FH;
    const r = radiusAt(y) - 0.016;
    for (let j = 0; j < PANELS; j++) {
      const a = ((j + 0.5) / PANELS) * Math.PI * 2 + twistAt(y);
      panels.push({ i, j, a, r, y, w: ((Math.PI * 2 * r) / PANELS) * 1.01, jit: Math.random() });
    }
  }
  const glass = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), glassMat, panels.length);
  glass.renderOrder = 2;
  tower.add(glass);

  // interni illuminati (uno per piano, colore per istanza: spento → ambra)
  const interiorMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const interior = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, FH * 0.86, 24, 1, true), interiorMat, FLOORS);
  const interiorRnd = Array.from({ length: FLOORS }, () => Math.random());
  const colOff = new THREE.Color(0.035, 0.045, 0.06);
  const colOn = new THREE.Color(1.0, 0.6, 0.26);
  const colTmp = new THREE.Color();
  for (let i = 0; i < FLOORS; i++) interior.setColorAt(i, colOff);
  tower.add(interior);

  // coronamento: linea arancio segnale
  const crownMat = new THREE.MeshBasicMaterial({ color: 0xff5a1f, toneMapped: false, transparent: true, opacity: 0 });
  const crown = new THREE.Mesh(new THREE.TorusGeometry(radiusAt(H) + 0.02, 0.03, 8, 72), crownMat);
  crown.rotation.x = Math.PI / 2; crown.position.y = H + 0.02;
  const crown2 = new THREE.Mesh(new THREE.TorusGeometry(radiusAt(H) * 0.6, 0.02, 6, 48), crownMat);
  crown2.rotation.x = Math.PI / 2; crown2.position.y = H + 0.22;
  tower.add(crown, crown2);

  // blueprint: segmenti ordinati per quota → drawRange cresce dal basso
  const segs = [];
  beams.forEach((b) => segs.push([b.s, b.e]));
  for (let i = 0; i <= FLOORS; i++) {
    const y = i * FH;
    for (let j = 0; j < PANELS; j++) segs.push([surf(y, j, PANELS, new THREE.Vector3(), 0.01), surf(y, j + 1, PANELS, new THREE.Vector3(), 0.01)]);
  }
  segs.sort((a, b) => Math.min(a[0].y, a[1].y) - Math.min(b[0].y, b[1].y));
  const segY = segs.map((s) => Math.max(s[0].y, s[1].y));
  const lp = new Float32Array(segs.length * 6);
  segs.forEach((s, i) => { s[0].toArray(lp, i * 6); s[1].toArray(lp, i * 6 + 3); });
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(lp, 3));
  const lineMat = new THREE.LineBasicMaterial({ color: 0xff5a1f, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, fog: false });
  const blueprint = new THREE.LineSegments(lineGeo, lineMat);
  blueprint.renderOrder = 3;
  lineGeo.setDrawRange(0, 0);
  tower.add(blueprint);

  // anello di scansione sul fronte del disegno
  const scanMat = new THREE.MeshBasicMaterial({ color: 0xff5a1f, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, fog: false });
  const scan = new THREE.Mesh(new THREE.RingGeometry(0.96, 1.0, 72), scanMat);
  scan.rotation.x = -Math.PI / 2;
  tower.add(scan);

  // ---------- città ----------
  const winC = document.createElement('canvas');
  winC.width = 64; winC.height = 128;
  {
    const c = winC.getContext('2d');
    c.fillStyle = '#000'; c.fillRect(0, 0, 64, 128);
    const r = rng(7);
    for (let y = 2; y < 128; y += 8) for (let x = 2; x < 64; x += 8) {
      if (r() < 0.55) { c.fillStyle = r() < 0.8 ? '#ffb468' : '#fff1d6'; c.fillRect(x, y, 5, 4); }
    }
  }
  const winTex = new THREE.CanvasTexture(winC);
  winTex.colorSpace = THREE.SRGBColorSpace;
  const cityMat = new THREE.MeshLambertMaterial({ color: 0x6d747d, emissive: 0xffffff, emissiveMap: winTex, emissiveIntensity: 0 });
  const cityGeo = new THREE.BoxGeometry(1, 1, 1);
  cityGeo.translate(0, 0.5, 0);
  const CITY = isMobile ? 130 : 260;
  const city = new THREE.InstancedMesh(cityGeo, cityMat, CITY);
  const cityData = [];
  {
    const r = rng(42);
    let n = 0, guard = 0;
    while (n < CITY && guard++ < 5000) {
      const a = r() * Math.PI * 2, d = 3.4 + Math.pow(r(), 0.8) * 13;
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      const w = 0.35 + r() * 0.7, dp = 0.35 + r() * 0.7;
      const h = (0.25 + Math.pow(r(), 2.2) * 2.6) * (d < 7 ? 1 : 0.7);
      cityData.push({ x, z, w, dp, h, d: (d - 3.4) / 13, rot: Math.round(r() * 3) * (Math.PI / 8) });
      n++;
    }
  }
  root.add(city);
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(3.15, 3.3, 0.1, 64), concrete);
  plaza.position.y = 0.05;
  root.add(plaza);

  // ---------- montagne ----------
  {
    const S = 220, pos = [], col = [], idx = [];
    const rock = new THREE.Color('#3f444f'), snow = new THREE.Color('#d9dde3');
    for (let i = 0; i <= S; i++) {
      const a = (i / S) * Math.PI * 2;
      let h = 5.5 + 3.2 * Math.sin(a * 3 + 1.3) + 2.2 * Math.sin(a * 7 + 0.4) + 1.4 * Math.sin(a * 13 + 2.1) + 0.7 * Math.sin(a * 31);
      h = Math.max(1.5, h) * (Math.abs(Math.sin(a * 0.5 + 0.9)) * 0.5 + 0.7);
      const rs = [[78, -2], [90, h * 1.9], [104, -2]];
      rs.forEach(([rad, y]) => {
        pos.push(Math.cos(a) * rad, y, Math.sin(a) * rad);
        const c = y > 13 ? snow : rock;
        col.push(c.r, c.g, c.b);
      });
    }
    for (let i = 0; i < S; i++) {
      const a = i * 3, b = (i + 1) * 3;
      idx.push(a, b, a + 1, b, b + 1, a + 1, a + 1, b + 1, a + 2, b + 1, b + 2, a + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    const ng = g.toNonIndexed(); ng.computeVertexNormals();
    root.add(new THREE.Mesh(ng, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })));
  }

  // ---------- particelle: polvere di cantiere + scintille di saldatura ----------
  const DUST = isMobile ? 170 : 520;
  const dustPos = new Float32Array(DUST * 3);
  const dustSeed = new Float32Array(DUST);
  for (let i = 0; i < DUST; i++) {
    const a = Math.random() * Math.PI * 2, d = Math.random() * 6;
    dustPos[i * 3] = Math.cos(a) * d; dustPos[i * 3 + 1] = Math.random() * 3; dustPos[i * 3 + 2] = Math.sin(a) * d;
    dustSeed[i] = Math.random();
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({ size: 0.09, color: 0xd9cdb8, map: dotTexture(), transparent: true, opacity: 0, depthWrite: false, alphaTest: 0.01 });
  const dust = new THREE.Points(dustGeo, dustMat);
  root.add(dust);

  const SPARKS = isMobile ? 90 : 260;
  const spPos = new Float32Array(SPARKS * 3);
  const spCol = new Float32Array(SPARKS * 3);
  const spVel = new Float32Array(SPARKS * 3);
  const spLife = new Float32Array(SPARKS);
  const spMax = new Float32Array(SPARKS);
  const spGeo = new THREE.BufferGeometry();
  spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
  spGeo.setAttribute('color', new THREE.BufferAttribute(spCol, 3));
  const sparks = new THREE.Points(spGeo, new THREE.PointsMaterial({ size: 0.07, vertexColors: true, map: dotTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  sparks.frustumCulled = false;
  root.add(sparks);

  // ---------- stato ----------
  const S = { exc: -1, found: -1, blue: -1, steel: -1, glass: -1, city: -1, lights: -1, crown: -1, tod: -1, blueAlpha: -1 };
  const target = { exc: 0, found: 0, blue: 0, steel: 0, glass: 0, city: 0, lights: 0, crown: 0, tod: 0, blueAlpha: 1 };
  const changed = (k, eps = 0.0004) => Math.abs(S[k] - target[k]) > eps;
  let sparkRate = 0, sparkY = 0;

  function applyExc(v) {
    tileData.forEach((t, i) => {
      const q = smooth(clamp01(v * 1.9 - t.d * 0.9));
      tmpP.set(t.x, -0.15 - q * 2.6, t.z);
      const sc = 1 - q * 0.9;
      tmpS.set(sc, 1, sc);
      tmpM.compose(tmpP, tmpQ.identity(), tmpS);
      tiles.setMatrixAt(i, tmpM);
    });
    tiles.instanceMatrix.needsUpdate = true;
    pit.visible = v > 0.01;
  }
  function applyFound(v) {
    pileXZ.forEach(([x, z, o], i) => {
      const q = smooth(clamp01(v * 2.2 - o * 0.6));
      tmpP.set(x, -4.4 + q * 2.75, z);
      tmpS.set(1, 1, 1);
      tmpM.compose(tmpP, tmpQ.identity(), tmpS);
      piles.setMatrixAt(i, tmpM);
    });
    piles.instanceMatrix.needsUpdate = true;
    const r = smooth(clamp01((v - 0.45) / 0.55));
    raft.position.y = -3.6 + r * 3.3;
    raft.visible = v > 0.4;
  }
  function applySteel(v) {
    const f = v * FLOORS; // piani montati (continuo)
    beams.forEach((b, i) => {
      const g = smooth(clamp01((f - b.f0) / (b.f1 - b.f0)));
      tmpS.set(g > 0 ? 1 : 0, Math.max(0.0001, b.len * g), g > 0 ? 1 : 0);
      tmpM.compose(b.s, b.q, tmpS);
      beamMesh.setMatrixAt(i, tmpM);
    });
    beamMesh.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < FLOORS; i++) {
      const g = clamp01((f - i - 1) * 2);
      const r = radiusAt((i + 1) * FH) * 0.97 * (0.6 + 0.4 * g);
      tmpP.set(0, (i + 1) * FH, 0);
      tmpS.set(g > 0 ? r : 0, g > 0 ? 1 : 0, g > 0 ? r : 0);
      tmpQ.setFromAxisAngle(UP, -twistAt((i + 1) * FH));
      tmpM.compose(tmpP, tmpQ, tmpS);
      slabs.setMatrixAt(i, tmpM);
    }
    slabs.instanceMatrix.needsUpdate = true;
    const coreH = Math.min(H, (f + 5) * FH) * (v > 0 ? 1 : 0);
    core.scale.set(1, Math.max(0.0001, coreH), 1);
    core.visible = coreH > 0.001;
    sparkY = f * FH;
    sparkRate = v > 0.002 && v < 0.995 ? 1 : 0;
  }
  function applyGlass(v) {
    const f = v * (FLOORS + 4);
    panels.forEach((p, k) => {
      const q = clamp01((f - p.i - p.jit * 2.5) / 2.2);
      if (q <= 0) { tmpS.set(0, 0, 0); tmpM.compose(tmpP.set(0, -50, 0), tmpQ.identity(), tmpS); glass.setMatrixAt(k, tmpM); return; }
      const e = 1 - smooth(q);
      const a = p.a + e * 0.9;
      const r = p.r + e * e * 2.4;
      tmpP.set(Math.cos(a) * r, p.y + e * 0.9, Math.sin(a) * r);
      tmpQ.setFromAxisAngle(UP, Math.PI / 2 - a + e * 1.4);
      tmpS.set(p.w, FH * 0.95, 1);
      tmpM.compose(tmpP, tmpQ, tmpS);
      glass.setMatrixAt(k, tmpM);
    });
    glass.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < FLOORS; i++) {
      const on = f - i > 3.2;
      const y = (i + 0.5) * FH, r = radiusAt(y) - 0.07;
      tmpP.set(0, y, 0); tmpS.set(on ? r : 0, on ? 1 : 0, on ? r : 0);
      tmpM.compose(tmpP, tmpQ.identity(), tmpS);
      interior.setMatrixAt(i, tmpM);
    }
    interior.instanceMatrix.needsUpdate = true;
  }
  function applyLights(v) {
    for (let i = 0; i < FLOORS; i++) {
      const th = (i / FLOORS) * 0.75 + interiorRnd[i] * 0.25;
      const k = clamp01((v * 1.2 - th) * 6);
      colTmp.copy(colOff).lerp(colOn, k * (0.75 + interiorRnd[i] * 0.25));
      interior.setColorAt(i, colTmp);
    }
    interior.instanceColor.needsUpdate = true;
    cityMat.emissiveIntensity = v * 1.6;
    glassMat.opacity = 0.74 - v * 0.3;
  }
  function applyCity(v) {
    cityData.forEach((b, i) => {
      const q = smooth(clamp01(v * 1.8 - b.d * 0.8));
      tmpP.set(b.x, 0, b.z);
      tmpS.set(q > 0 ? b.w : 0, Math.max(0.0001, b.h * q), q > 0 ? b.dp : 0);
      tmpQ.setFromAxisAngle(UP, b.rot);
      tmpM.compose(tmpP, tmpQ, tmpS);
      city.setMatrixAt(i, tmpM);
    });
    city.instanceMatrix.needsUpdate = true;
    plaza.scale.set(1, Math.max(0.001, smooth(clamp01(v * 3))), 1);
    plaza.visible = v > 0.01;
    grid.material.opacity = 0.22 * (1 - smooth(clamp01(v * 2)));
  }
  function applyBlue(v, alpha) {
    const yMax = v * (H + 0.05);
    let lo = 0, hi = segY.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (segY[m] <= yMax) lo = m + 1; else hi = m; }
    lineGeo.setDrawRange(0, lo * 2);
    lineMat.opacity = 0.95 * alpha;
    blueprint.visible = lo > 0 && alpha > 0.01;
    scan.position.y = yMax;
    const r = radiusAt(yMax) + 0.22;
    scan.scale.set(r, r, 1);
    scanMat.opacity = v > 0.01 && v < 0.995 ? 0.8 * alpha : 0;
  }
  function paletteAt(v, out) {
    let a = TOD[0], b = TOD[TOD.length - 1];
    for (let i = 0; i < TOD.length - 1; i++) if (v >= TOD[i].t && v <= TOD[i + 1].t) { a = TOD[i]; b = TOD[i + 1]; break; }
    const k = smooth(clamp01((v - a.t) / Math.max(1e-4, b.t - a.t)));
    out.top.copy(a.top).lerp(b.top, k); out.hor.copy(a.hor).lerp(b.hor, k);
    out.sun.copy(a.sun).lerp(b.sun, k); out.ground.copy(a.ground).lerp(b.ground, k);
    out.el = a.el + (b.el - a.el) * k; out.si = a.si + (b.si - a.si) * k; out.hi = a.hi + (b.hi - a.hi) * k;
    return out;
  }
  const mkPal = () => ({ top: new THREE.Color(), hor: new THREE.Color(), sun: new THREE.Color(), ground: new THREE.Color(), el: 0, si: 0, hi: 0 });
  const kTmp = mkPal(), kEnv = mkPal();
  const dir = new THREE.Vector3();
  function applyTod(v) {
    paletteAt(v, kTmp);
    skyU.uTop.value.copy(kTmp.top); skyU.uHor.value.copy(kTmp.hor); skyU.uSun.value.copy(kTmp.sun);
    const az = 0.35 + v * 2.3;
    dir.set(Math.cos(az) * Math.cos(kTmp.el), Math.sin(kTmp.el), Math.sin(az) * Math.cos(kTmp.el));
    skyU.uSunDir.value.copy(dir);
    sun.position.copy(dir).multiplyScalar(30);
    sun.color.copy(kTmp.sun); sun.intensity = kTmp.si;
    hemi.color.copy(kTmp.top).lerp(kTmp.hor, 0.5); hemi.groundColor.copy(kTmp.ground); hemi.intensity = kTmp.hi;
    scene.fog.color.copy(kTmp.hor).lerp(kTmp.top, 0.25);
    groundMat.color.copy(kTmp.ground).multiplyScalar(1.15);
    const step = Math.round(v * 12);
    paletteAt(step / 12, kEnv); kEnv.az = step / 12;
    const mc = matcapsFor(step, kEnv);
    steelMat.matcap = mc.steel; glassMat.matcap = mc.glass;
  }

  function sync() {
    if (changed('exc')) { S.exc = target.exc; applyExc(S.exc); }
    if (changed('found')) { S.found = target.found; applyFound(S.found); }
    if (changed('steel')) { S.steel = target.steel; applySteel(S.steel); }
    if (changed('glass')) { S.glass = target.glass; applyGlass(S.glass); }
    if (changed('lights')) { S.lights = target.lights; applyLights(S.lights); }
    if (changed('city')) { S.city = target.city; applyCity(S.city); }
    if (changed('blue') || changed('blueAlpha', 0.002)) { S.blue = target.blue; S.blueAlpha = target.blueAlpha; applyBlue(S.blue, S.blueAlpha); }
    if (changed('tod', 0.002)) { S.tod = target.tod; applyTod(S.tod); }
    if (changed('crown', 0.002)) S.crown = target.crown;
  }

  let spawnAcc = 0, spawnI = 0;
  function tick(t, dt) {
    sync();
    // coronamento che pulsa piano
    crownMat.opacity = S.crown * (0.85 + 0.15 * Math.sin(t * 2.4));
    crown.visible = crown2.visible = S.crown > 0.01;
    // polvere: alta durante scavo e fondazioni
    const dAmt = clamp01(S.exc * 1.6) * (1 - clamp01((S.steel - 0.1) * 3)) + (S.glass > 0 && S.glass < 1 ? 0.15 : 0);
    dustMat.opacity = 0.55 * dAmt;
    dust.visible = dAmt > 0.01;
    if (dust.visible) {
      for (let i = 0; i < DUST; i++) {
        let y = dustPos[i * 3 + 1] + dt * (0.12 + dustSeed[i] * 0.35);
        if (y > 3.6) y = 0;
        dustPos[i * 3 + 1] = y;
        dustPos[i * 3] += Math.sin(t * 0.5 + dustSeed[i] * 30) * dt * 0.08;
      }
      dustGeo.attributes.position.needsUpdate = true;
    }
    // scintille di saldatura sul fronte della struttura
    spawnAcc += dt * sparkRate * (isMobile ? 60 : 160);
    while (spawnAcc > 1) {
      spawnAcc -= 1;
      const i = spawnI++ % SPARKS;
      const a = Math.random() * Math.PI * 2, r = radiusAt(sparkY);
      spPos[i * 3] = Math.cos(a) * r; spPos[i * 3 + 1] = sparkY; spPos[i * 3 + 2] = Math.sin(a) * r;
      const out = 0.4 + Math.random() * 0.9;
      spVel[i * 3] = Math.cos(a) * out; spVel[i * 3 + 1] = 0.6 + Math.random() * 1.6; spVel[i * 3 + 2] = Math.sin(a) * out;
      spMax[i] = spLife[i] = 0.5 + Math.random() * 0.9;
    }
    let alive = false;
    for (let i = 0; i < SPARKS; i++) {
      if (spLife[i] <= 0) { spCol[i * 3] = spCol[i * 3 + 1] = spCol[i * 3 + 2] = 0; continue; }
      alive = true;
      spLife[i] -= dt;
      spVel[i * 3 + 1] -= dt * 2.6;
      spPos[i * 3] += spVel[i * 3] * dt; spPos[i * 3 + 1] += spVel[i * 3 + 1] * dt; spPos[i * 3 + 2] += spVel[i * 3 + 2] * dt;
      const k = Math.max(0, spLife[i] / spMax[i]);
      spCol[i * 3] = 1.0 * k; spCol[i * 3 + 1] = 0.42 * k * k; spCol[i * 3 + 2] = 0.12 * k * k;
    }
    sparks.visible = alive;
    if (alive) { spGeo.attributes.position.needsUpdate = true; spGeo.attributes.color.needsUpdate = true; }
  }

  // punti notevoli per gli hotspot del configuratore
  const hotspots = [
    { id: 'crown', pos: new THREE.Vector3(0, H + 0.1, 0), normal: null },
    { id: 'diagrid', pos: surf(H * 0.52, 2.2, NODES), normal: null },
    { id: 'base', pos: surf(0.35, 8.4, NODES), normal: null },
  ];
  hotspots.forEach((h) => { h.normal = h.id === 'crown' ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(h.pos.x, 0, h.pos.z).normalize(); });

  return {
    root, target, tick, sync, hotspots, sky,
    set(o) { Object.assign(target, o); },
    warm() { // precalcola gli ambienti riflessi durante il loader (niente scatti allo scroll)
      for (let s = 0; s <= 12; s++) { target.tod = s / 12; sync(); }
      target.tod = 0; sync();
    },
  };
}

/** Campo di polvere del manifesto (vista ravvicinata, camera fissa). */
export function createDustField() {
  const N = isMobile ? 380 : 1150;
  const pos = new Float32Array(N * 3);
  const seed = new Float32Array(N);
  const col = new Float32Array(N * 3);
  const bone = new THREE.Color('#e9e6df'), orange = new THREE.Color('#ff5a1f');
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 18; pos[i * 3 + 1] = (Math.random() - 0.5) * 11; pos[i * 3 + 2] = (Math.random() - 0.5) * 9;
    seed[i] = Math.random();
    const c = seed[i] > 0.9 ? orange : bone;
    const k = seed[i] > 0.9 ? 1 : 0.35 + Math.random() * 0.4;
    col[i * 3] = c.r * k; col[i * 3 + 1] = c.g * k; col[i * 3 + 2] = c.b * k;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.06, vertexColors: true, map: dotTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  pts.frustumCulled = false;
  return {
    points: pts,
    tick(t, dt, speed = 1) {
      for (let i = 0; i < N; i++) {
        let y = pos[i * 3 + 1] + dt * (0.08 + seed[i] * 0.3) * speed;
        if (y > 5.5) y = -5.5;
        pos[i * 3 + 1] = y;
        pos[i * 3] += Math.sin(t * 0.4 + seed[i] * 40) * dt * 0.05;
      }
      g.attributes.position.needsUpdate = true;
    },
  };
}
