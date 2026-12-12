// STRATUM — il paesaggio di superficie: campo di quota, i due blocchi separati dalla frattura, il tappo del
// piano di taglio, cielo, mare di nebbia, polvere. Costruito a tappe (una per strato del loader).
import * as THREE from 'three';
import { quality } from '../_shared/engine/vol3/index.js';
import { WORLD, SUN_DIR, fracture, fractureD, heightRaw, smoothstep, clamp } from './world.js';
import { BLOCK_VERT, BLOCK_FRAG, SKY_VERT, SKY_FRAG, MIST_VERT, MIST_FRAG, DUST_VERT, DUST_FRAG } from './shaders/terrain.js';

/**
 * Campo di quota: la funzione heightRaw campionata su una griglia regolare, poi letta con interpolazione bilineare.
 * Costruito a fette per non bloccare il thread principale (yieldFn cede il passo tra una fetta e l'altra).
 */
export async function buildField(yieldFn) {
  const step = quality.pick(0.26, 0.32, 0.42);
  const x0 = -WORLD.X - 2, z0 = WORLD.Z0 - 2;
  const nx = Math.ceil((2 * WORLD.X + 4) / step) + 1, nz = Math.ceil((WORLD.Z1 - WORLD.Z0 + 4) / step) + 1;
  const data = new Float32Array(nx * nz);
  let t0 = performance.now();
  for (let j = 0; j < nz; j++) {
    const z = z0 + j * step;
    for (let i = 0; i < nx; i++) data[j * nx + i] = heightRaw(x0 + i * step, z);
    if (performance.now() - t0 > 24) { await yieldFn(); t0 = performance.now(); }
  }
  const H = (x, z) => {
    let fx = (x - x0) / step, fz = (z - z0) / step;
    fx = fx < 0 ? 0 : fx > nx - 1.001 ? nx - 1.001 : fx;
    fz = fz < 0 ? 0 : fz > nz - 1.001 ? nz - 1.001 : fz;
    const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, o = j * nx + i;
    const a = data[o], b = data[o + 1], c = data[o + nx], d = data[o + nx + 1];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  return { H, step, x0, z0, nx, nz, data };
}

// ombra d'orizzonte: si marcia verso il sole e si cerca la pendenza massima del profilo
const sunH = Math.hypot(SUN_DIR[0], SUN_DIR[2]);
const sunTan = SUN_DIR[1] / sunH, sunDx = SUN_DIR[0] / sunH, sunDz = SUN_DIR[2] / sunH;
function sunVisibility(H, x, y, z) {
  let worst = -1e9, t = 0.7;
  for (let k = 0; k < 26; k++) {
    const s = (H(x + sunDx * t, z + sunDz * t) - y) / t;
    if (s > worst) worst = s;
    t *= 1.23;
  }
  return smoothstep(-0.03, 0.1, sunTan - worst);
}
const AO_DIRS = Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4 + 0.3), Math.sin(i * Math.PI / 4 + 0.3)]);
function occlusion(H, x, y, z) {
  let occ = 0;
  for (const [dx, dz] of AO_DIRS) {
    occ += Math.max(0, (H(x + dx * 1.3, z + dz * 1.3) - y) / 1.3 - 0.15);
    occ += Math.max(0, (H(x + dx * 4, z + dz * 4) - y) / 4 - 0.1) * 0.8;
  }
  return 1 / (1 + occ * 0.42);
}

/**
 * Superficie di un blocco: griglia deformata in modo che la colonna i = 0 segua la curva di frattura x = f(z)
 * e le colonne si diradino verso l'esterno (più dettaglio dove si guarda).
 */
function buildTop(field, side, NX, NZ) {
  const { H } = field;
  const n = (NX + 1) * (NZ + 1);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), shade = new Float32Array(n * 2), edge = new Float32Array(n);
  const e = 0.34;
  let o = 0;
  for (let j = 0; j <= NZ; j++) {
    const z = WORLD.Z0 + (WORLD.Z1 - WORLD.Z0) * (j / NZ);
    const f = fracture(z);
    const span = WORLD.X - side * f;
    for (let i = 0; i <= NX; i++, o++) {
      const d = Math.pow(i / NX, 1.65) * span;
      const x = f + side * d;
      const y = H(x, z);
      pos[o * 3] = x; pos[o * 3 + 1] = y; pos[o * 3 + 2] = z;
      const gx = H(x - e, z) - H(x + e, z), gz = H(x, z - e) - H(x, z + e), gy = 2 * e;
      const l = Math.hypot(gx, gy, gz);
      nor[o * 3] = gx / l; nor[o * 3 + 1] = gy / l; nor[o * 3 + 2] = gz / l;
      shade[o * 2] = sunVisibility(H, x, y, z);
      shade[o * 2 + 1] = occlusion(H, x, y, z);
      edge[o] = d;
    }
  }
  const idx = new Uint32Array(NX * NZ * 6);
  let q = 0;
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1;
    if (side > 0) { idx[q++] = a; idx[q++] = c; idx[q++] = b; idx[q++] = b; idx[q++] = c; idx[q++] = d; }
    else { idx[q++] = a; idx[q++] = b; idx[q++] = c; idx[q++] = b; idx[q++] = d; idx[q++] = c; }
  }
  return makeGeometry(pos, nor, shade, edge, idx);
}

/** Parete di frattura: superficie rigata verticale dal bordo del terreno fino alla base del blocco. */
function buildWall(field, side, NZ, NY) {
  const { H } = field;
  const n = (NZ + 1) * (NY + 1);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), shade = new Float32Array(n * 2), edge = new Float32Array(n);
  let o = 0;
  for (let j = 0; j <= NZ; j++) {
    const z = WORLD.Z0 + (WORLD.Z1 - WORLD.Z0) * (j / NZ);
    const f = fracture(z), top = H(f, z), df = fractureD(z);
    const l = Math.hypot(1, df);
    for (let k = 0; k <= NY; k++, o++) {
      pos[o * 3] = f; pos[o * 3 + 1] = WORLD.BASE + (top - WORLD.BASE) * (k / NY); pos[o * 3 + 2] = z;
      // la parete del blocco ovest (side −1) guarda verso +x, quella del blocco est verso −x
      nor[o * 3] = -side / l; nor[o * 3 + 1] = 0; nor[o * 3 + 2] = side * df / l;
      shade[o * 2] = top; shade[o * 2 + 1] = 1;
      edge[o] = 0;
    }
  }
  const idx = new Uint32Array(NZ * NY * 6);
  let q = 0;
  for (let j = 0; j < NZ; j++) for (let k = 0; k < NY; k++) {
    const a = j * (NY + 1) + k, c = a + 1, b = a + NY + 1, d = b + 1;
    if (side < 0) { idx[q++] = a; idx[q++] = c; idx[q++] = b; idx[q++] = b; idx[q++] = c; idx[q++] = d; }
    else { idx[q++] = a; idx[q++] = b; idx[q++] = c; idx[q++] = b; idx[q++] = d; idx[q++] = c; }
  }
  return makeGeometry(pos, nor, shade, edge, idx);
}

function makeGeometry(pos, nor, shade, edge, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('aShade', new THREE.BufferAttribute(shade, 2));
  g.setAttribute('aEdge', new THREE.BufferAttribute(edge, 1));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}

export function createTerrain(stage, shared) {
  const group = new THREE.Group();
  group.name = 'superficie';
  stage.scene.add(group);

  const NX = quality.pick(150, 116, 84), NZ = quality.pick(330, 250, 176), NY = quality.pick(44, 36, 26);
  const U = shared;                       // uniform comuni (sole, nebbia, strati, onde): un solo oggetto per tutti i materiali
  const blocks = { '-1': null, 1: null };
  let field = null;
  const cut = { value: WORLD.TOP };
  const zRange = { value: new THREE.Vector2(WORLD.Z0, WORLD.Z1) };

  function material(define, side, open) {
    return new THREE.ShaderMaterial({
      vertexShader: BLOCK_VERT, fragmentShader: BLOCK_FRAG, defines: { [define]: 1 },
      // tappo e parete scrivono nell'alfa la copertura lungo il bordo del taglio: con il multicampionamento
      // diventa una maschera di campioni e il bordo esce liscio (senza multicampionamento non cambia nulla)
      alphaToCoverage: define !== 'TOP',
      uniforms: {
        ...U.surface, ...U.strata, ...U.waves,
        uSide: { value: side }, uOpen: open, uCut: cut, uGap: U.gap, uCrack: U.crack, uXray: U.xray, uFill: U.fill, uZRange: zRange,
      },
    });
  }

  function buildBlock(f, side) {
    field = f;
    const open = { value: 0 };
    const top = buildTop(field, side, NX, NZ);
    const wall = buildWall(field, side, NZ, NY);
    const mTop = new THREE.Mesh(top, material('TOP', side, open));
    const mCap = new THREE.Mesh(top, material('CAP', side, open));
    const mWall = new THREE.Mesh(wall, material('WALL', side, open));
    // gli spostamenti avvengono nel vertex shader: il culling sul volume originale sarebbe sbagliato
    for (const m of [mTop, mCap, mWall]) { m.frustumCulled = false; m.matrixAutoUpdate = false; group.add(m); }
    mCap.visible = false;
    blocks[side] = { open, top: mTop, cap: mCap, wall: mWall };
  }

  // ------------------------------------------------------------ cielo
  let sky = null;
  function buildSky() {
    const mat = new THREE.ShaderMaterial({
      vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false,
      uniforms: { uSunDir: U.surface.uSunDir, uSunCol: U.surface.uSunCol, uFogCol: U.surface.uFogCol, uFogSun: U.surface.uFogSun, uTime: U.surface.uTime, uDim: { value: 1 } },
    });
    sky = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), mat);
    sky.frustumCulled = false; sky.renderOrder = 5; sky.matrixAutoUpdate = false;
    group.add(sky);
  }

  // ------------------------------------------------------------ mare di nebbia
  const mists = [];
  const gapR = { value: new THREE.Vector2() };
  function buildMist() {
    const levels = quality.pick([-1.2, 0.6, 2.6], [-0.8, 1.8], [0.4]);
    const seg = quality.pick(96, 72, 48);
    const w = 2 * WORLD.X, d = WORLD.Z1 - WORLD.Z0;
    levels.forEach((y, li) => {
      const n = (seg + 1) * (seg + 1);
      const pos = new Float32Array(n * 3), terr = new Float32Array(n);
      let o = 0;
      for (let j = 0; j <= seg; j++) for (let i = 0; i <= seg; i++, o++) {
        const x = -WORLD.X + w * (i / seg), z = WORLD.Z0 + d * (j / seg);
        pos[o * 3] = x; pos[o * 3 + 1] = y; pos[o * 3 + 2] = z;
        terr[o] = field.H(x, z);
      }
      const idx = new Uint32Array(seg * seg * 6);
      let q = 0;
      for (let j = 0; j < seg; j++) for (let i = 0; i < seg; i++) {
        const a = j * (seg + 1) + i, b = a + 1, c = a + seg + 1, dd = c + 1;
        idx[q++] = a; idx[q++] = c; idx[q++] = b; idx[q++] = b; idx[q++] = c; idx[q++] = dd;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('aTerr', new THREE.BufferAttribute(terr, 1));
      g.setIndex(new THREE.BufferAttribute(idx, 1));
      const mat = new THREE.ShaderMaterial({
        vertexShader: MIST_VERT, fragmentShader: MIST_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        uniforms: { uFogCol: U.surface.uFogCol, uFogSun: U.surface.uFogSun, uSunDir: U.surface.uSunDir, uTime: U.surface.uTime, uMist: U.mist, uSeed: { value: li + 1 }, uGapR: gapR },
      });
      const m = new THREE.Mesh(g, mat);
      m.renderOrder = 20 + li; m.frustumCulled = false; m.matrixAutoUpdate = false;
      group.add(m); mists.push(m);
    });
  }

  // ------------------------------------------------------------ polvere
  let dust = null;
  function buildDust() {
    const n = Math.round(4200 * quality.count);
    const seed = new Float32Array(n * 4), rim = new Float32Array(n), pos = new Float32Array(n * 3);
    let s = 1234567;
    const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
    for (let i = 0; i < n; i++) {
      // più polvere vicino alla camera e sul massiccio che in lontananza
      const a = Math.pow(rnd(), 0.6);
      seed[i * 4] = a; seed[i * 4 + 1] = rnd(); seed[i * 4 + 2] = rnd(); seed[i * 4 + 3] = rnd();
      const z = WORLD.Z0 + (WORLD.Z1 - WORLD.Z0) * a;
      rim[i] = field.H(fracture(z), z);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
    g.setAttribute('aRim', new THREE.BufferAttribute(rim, 1));
    const mat = new THREE.ShaderMaterial({
      vertexShader: DUST_VERT, fragmentShader: DUST_FRAG, transparent: true, depthWrite: false, premultipliedAlpha: true,
      uniforms: {
        uTime: U.surface.uTime, uDust: U.dust, uGap: U.gap, uShift: { value: 0 }, uZRange: zRange, uCrack: U.crack,
        uPx: { value: 300 }, uCol: { value: new THREE.Color(0.5, 0.42, 0.3) },
      },
    });
    dust = new THREE.Points(g, mat);
    dust.frustumCulled = false; dust.renderOrder = 30; dust.matrixAutoUpdate = false;
    group.add(dust);
    stage.onResize((sz) => { mat.uniforms.uPx.value = sz.ph * 0.17; });
  }

  /**
   * Stato del paesaggio per il fotogramma.
   * @param gapW,gapE  spostamento dei due blocchi (unità di mondo)
   * @param cutY       quota del piano di taglio (WORLD.TOP = nessun taglio)
   */
  function update({ gapW, gapE, cutY, cam }) {
    blocks[-1].open.value = gapW;
    blocks[1].open.value = gapE;
    U.gap.value = gapW + gapE;
    gapR.value.set(gapW, gapE);
    cut.value = cutY;
    const capOn = cutY < WORLD.TOP - 0.05;
    blocks[-1].cap.visible = capOn; blocks[1].cap.visible = capOn;
    if (dust) { dust.material.uniforms.uShift.value = (gapE - gapW) * 0.5; dust.visible = U.dust.value > 0.004; }
    for (const m of mists) m.visible = U.mist.value > 0.004;
    if (sky) { sky.scale.setScalar(stage.camera.far * 0.9); sky.updateMatrix(); }
  }

  /**
   * Raycast sul solido tagliato (per scegliere l'ipocentro). Il solido è definito in modo analitico:
   * dentro il blocco se x è dal lato giusto della frattura e y sta sotto min(terreno, taglio).
   * Si marcia lungo il raggio e si raffina per bisezione: niente BVH, niente triangoli.
   * Restituisce il punto in coordinate di roccia (a frattura chiusa) oppure null.
   */
  function inside(x, y, z, gapW, gapE, cutY) {
    if (z < WORLD.Z0 || z > WORLD.Z1 || y < WORLD.BASE) return 0;
    const f = fracture(z);
    const xw = x + gapW, xe = x - gapE;
    if (xw < f && xw > -WORLD.X && y < Math.min(field.H(xw, z), cutY)) return -1;
    if (xe > f && xe < WORLD.X && y < Math.min(field.H(xe, z), cutY)) return 1;
    return 0;
  }
  function pick(origin, dir, gapW, gapE, cutY, far = 260) {
    let t = 0, prev = 0;
    const step = 0.35;
    while (t < far) {
      const s = inside(origin.x + dir.x * t, origin.y + dir.y * t, origin.z + dir.z * t, gapW, gapE, cutY);
      if (s) {
        let a = prev, b = t;
        for (let i = 0; i < 12; i++) {
          const m = (a + b) / 2;
          if (inside(origin.x + dir.x * m, origin.y + dir.y * m, origin.z + dir.z * m, gapW, gapE, cutY)) b = m; else a = m;
        }
        const x = origin.x + dir.x * b, y = origin.y + dir.y * b, z = origin.z + dir.z * b;
        return { side: s, t: b, rock: new THREE.Vector3(x + (s < 0 ? gapW : -gapE), y, z) };
      }
      prev = t; t += step;
    }
    return null;
  }
  /** Posizione di mondo di un punto di roccia (segue il blocco a cui appartiene). */
  function rockToWorld(rock, gapW, gapE, out) {
    const west = rock.x < fracture(rock.z);
    return out.set(rock.x + (west ? -gapW : gapE), rock.y, rock.z);
  }

  return { group, buildBlock, buildSky, buildMist, buildDust, update, pick, rockToWorld, cut, get field() { return field; }, get ready() { return !!(blocks[-1] && blocks[1]); } };
}

/** Uniform condivisi tra tutti i materiali del sito (un solo oggetto per valore: si aggiornano una volta per frame). */
export function createSharedUniforms(palette, units) {
  const v3 = (x, y, z) => ({ value: new THREE.Vector3(x, y, z) });
  const col = (r, g, b) => ({ value: new THREE.Color(r, g, b) });
  return {
    surface: {
      uSunDir: v3(...SUN_DIR), uSunCol: col(2.7, 2.1, 1.5), uSkyCol: col(0.05, 0.058, 0.072),
      uFogCol: col(0.04, 0.045, 0.055), uFogSun: col(0.7, 0.48, 0.3), uFogDen: { value: 0.012 }, uFogH: { value: 6 }, uFogY: { value: -1 },
      uTime: { value: 0 },
    },
    strata: { uPal: { value: palette }, uUnit: { value: units } },
    waves: { uHypo: v3(-3, -4, -10), uWaveT: { value: 0 }, uWaveOn: { value: 0 }, uColP: col(0.25, 0.95, 0.82), uColS: col(1, 0.3, 0.07) },
    gap: { value: 0 }, crack: { value: 0 }, xray: { value: 0 }, fill: { value: 0 }, mist: { value: 1 }, dust: { value: 0 },
  };
}

export { clamp };
