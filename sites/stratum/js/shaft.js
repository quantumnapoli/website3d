// STRATUM — il sottosuolo: un pozzo continuo dal fondo della frattura alla volta della camera magmatica.
// Una sola mesh a tubo irregolare (il materiale cambia con la profondità) più oggetti istanziati per zona:
// colonne di basalto, cristalli, pulviscolo, scintille, braci. Modulo tardivo: si importa dopo l'ingresso.
import * as THREE from 'three';
import { quality, track, rng } from '../_shared/engine/vol3/index.js';
import { ZONES, shaftAxis, fbm, ridged, unitIndex, UNIT_HARD, smoothstep, lerp } from './world.js';
import { TUBE_VERT, TUBE_FRAG, COLUMN_VERT, COLUMN_FRAG, CRYSTAL_VERT, CRYSTAL_FRAG, MOTE_VERT, MOTE_FRAG, GLOW_VERT, GLOW_FRAG } from './shaders/shaft.js';

const TAU = Math.PI * 2;
const LAMP_GAIN = 9;

// raggio medio del pozzo in funzione della profondità (−y): svasatura sul fondo del canyon, pozzo stretto nei
// sedimenti, sala delle colonne, cavità della geode, strettoia delle faglie, apertura verso la camera magmatica
const radiusAt = track([
  { p: 17.5, v: 74 }, { p: 19, v: 15 }, { p: 21, v: 7.6 }, { p: 24, v: 5.3 }, { p: 48, v: 4.7 }, { p: 68, v: 5.4 },
  { p: 74, v: 9.6 }, { p: 116, v: 9.6 }, { p: 121, v: 7.4 }, { p: 129, v: 11.5 }, { p: 142, v: 13.5 }, { p: 157, v: 10.5 },
  { p: 167, v: 5.6 }, { p: 190, v: 5 }, { p: 211, v: 5.6 }, { p: 232, v: 6.4 }, { p: 246, v: 8.6 }, { p: 254, v: 15 },
]);

// piani di faglia: un punto sull'asse, la normale del piano, lo scarto degli strati (unità di mondo) e il gradino in parete
const FAULTS = [
  { y: -179, n: [0.42, 0.86, 0.29], slip: 2.7, step: 0.6 },
  { y: -191, n: [-0.5, 0.81, -0.31], slip: -2.1, step: -0.5 },
  { y: -202, n: [0.2, 0.9, -0.39], slip: 3.2, step: 0.55 },
].map((f) => {
  const a = shaftAxis(f.y), l = Math.hypot(...f.n);
  return { ...f, p: [a[0], f.y, a[1]], n: f.n.map((v) => v / l) };
});

/** Raggio della parete in direzione th alla quota y: raggio medio + ondulazione + carattere della zona. */
function wallRadius(th, y) {
  const d = -y;
  let r = radiusAt(d);
  const c = Math.cos(th), s = Math.sin(th);
  const flare = 1 - smoothstep(19, 23, d);
  r *= 1 + (fbm(c * 2.1 + y * 0.19 + 11, s * 2.1 - y * 0.16 + 5, 4) - 0.5) * 0.36 * (1 - flare);
  // il fondo del canyon è lungo quanto la frattura: la svasatura si allunga in z
  r *= 1 + 0.75 * s * s * smoothstep(19.5, 17.5, d);
  const ax = shaftAxis(y);
  const x = ax[0] + c * r, z = ax[1] + s * r;
  if (d > 22 && d < 74) {
    // sedimenti: gli strati duri sporgono, quelli teneri arretrano (cenge)
    const k = smoothstep(22, 27, d) * (1 - smoothstep(69, 73, d));
    r -= (UNIT_HARD[unitIndex(x, y, z)] - 0.5) * 0.8 * k;
  }
  if (d > 118 && d < 170) {
    const k = smoothstep(118, 124, d) * (1 - smoothstep(162, 169, d));
    r += (fbm(c * 6 + y * 0.8, s * 6 - y * 0.7, 3) - 0.5) * 1.5 * k;
  }
  if (d > 164 && d < 214) {
    // faglie: la parete fa un gradino dove passa il piano
    const k = smoothstep(164, 170, d) * (1 - smoothstep(208, 213, d));
    for (const f of FAULTS) {
      const dd = (x - f.p[0]) * f.n[0] + (y - f.p[1]) * f.n[1] + (z - f.p[2]) * f.n[2];
      // rampa stretta, non un salto netto: con anelli distanziati il salto diventerebbe una dentellatura
      r += (smoothstep(-0.9, 0.9, dd) * 2 - 1) * f.step * k;
    }
  }
  if (d > 206) {
    const k = smoothstep(206, 214, d);
    r += (ridged(c * 2.6 + y * 0.31, s * 2.6 - y * 0.27, 4) - 0.4) * 1.3 * k;
  }
  return r;
}

function buildTube() {
  const NT = quality.pick(84, 64, 44);
  const stepY = quality.pick(0.5, 0.62, 0.85);
  const ys = [];
  const top = ZONES.floor + 1.5, bottom = ZONES.magma[1] - 4;
  // la svasatura (fondo del canyon) ha anelli più fitti: lì il raggio cambia in fretta
  for (let y = top; y > -24; y -= 0.34) ys.push(y);
  for (let y = -24; y >= bottom; y -= stepY) ys.push(y);
  const NR = ys.length;
  const pos = new Float32Array(NR * NT * 3);
  let o = 0;
  for (let k = 0; k < NR; k++) {
    const y = ys[k], ax = shaftAxis(y);
    for (let j = 0; j < NT; j++, o += 3) {
      const th = (j / NT) * TAU, r = wallRadius(th, y);
      pos[o] = ax[0] + Math.cos(th) * r; pos[o + 1] = y; pos[o + 2] = ax[1] + Math.sin(th) * r;
    }
  }
  const idx = new Uint32Array((NR - 1) * NT * 6);
  let q = 0;
  for (let k = 0; k < NR - 1; k++) for (let j = 0; j < NT; j++) {
    const j1 = (j + 1) % NT;
    const a = k * NT + j, b = k * NT + j1, c = (k + 1) * NT + j, d = (k + 1) * NT + j1;
    // facce orientate verso l'interno: il pozzo si guarda da dentro
    idx[q++] = a; idx[q++] = c; idx[q++] = b; idx[q++] = b; idx[q++] = c; idx[q++] = d;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeVertexNormals();
  return g;
}

/**
 * Colonne di basalto: prismi esagonali a contatto su una griglia a nido d'ape, come in un colonnato vero
 * (il lato del prisma è il passo della griglia: tra una colonna e l'altra non resta vuoto).
 * La sala è un anfiteatro a gradoni attorno all'asse del pozzo: quattro terrazze di teste, larghe due o tre
 * colonne, separate da pareti di fianchi; sotto la strettoia le colonne restano appese e si accorciano verso
 * il centro. Dentro ogni terrazza le teste stanno a quote diverse (scalini da un quarto di unità, qualche colonna
 * più alta, qualche tamburo mancante): è quel ritmo irregolare a far leggere il selciato.
 */
const BENCHES = [
  // raggio libero al centro e quota delle teste di ogni terrazza
  { r: 7.5, top: -76.2 },
  { r: 5.8, top: -80.8 },
  { r: 4.6, top: -86.4 },
  { r: 3.7, top: -92.6 },
];
// sotto la strettoia l'imbuto si riapre a gradoni rovesci: raggio libero in funzione della quota
const THROAT_Y = -96;
const footFree = (y) => (y > -100.5 ? 3.7 : y > -106 ? 4.6 : y > -111.5 ? 5.8 : y > -117 ? 7.5 : 99);
function buildColumns(material) {
  const a = quality.pick(0.42, 0.5, 0.62);
  const c0 = shaftAxis(-90);
  const rnd = rng(31);
  const list = [];
  const N = Math.ceil(13.5 / a);
  const STEP = [-2, -1, -1, 0, 0, 0, 1, 1, 2];
  for (let r = -N; r <= N; r++) for (let qx = -N; qx <= N; qx++) {
    const x = c0[0] + (qx + (r & 1) * 0.5) * Math.sqrt(3) * a, z = c0[1] + r * 1.5 * a;
    const u1 = rnd(), u2 = rnd(), u3 = rnd(), u4 = rnd(), u5 = rnd();
    // la terrazza è la prima (dall'alto) il cui bordo, misurato dall'asse a quella quota, lascia fuori la colonna.
    // Il bordo ondeggia con l'angolo: le terrazze non sono cerchi
    let bench = null;
    for (const b of BENCHES) {
      const ax = shaftAxis(b.top), dx = x - ax[0], dz = z - ax[1], d = Math.hypot(dx, dz), th = Math.atan2(dz, dx);
      if (d > 10.9) break;
      const wob = 0.3 * Math.sin(th * 3 + b.top) + 0.2 * Math.sin(th * 7 + 1.3) + (u1 - 0.5) * 0.3;
      if (d > b.r + Math.max(wob, -0.25)) { bench = b; break; }
    }
    if (!bench) continue;
    // ritmo delle teste: scalini piccoli, ogni tanto una colonna che svetta o un tamburo che manca
    let top = bench.top + STEP[Math.floor(u2 * STEP.length)] * 0.24;
    if (u3 < 0.13) top += 0.8 + u4 * 0.7; else if (u3 > 0.93) top -= 0.7;
    // piede: sotto la strettoia la colonna scende finché resta fuori dal raggio libero a gradoni, misurato
    // dall'asse a ogni quota (l'asse del pozzo si sposta: così il passaggio della macchina resta sgombro)
    let bot = THROAT_Y;
    for (; bot > -118.5; bot -= 0.25) {
      const ax = shaftAxis(bot);
      if (Math.hypot(x - ax[0], z - ax[1]) < footFree(bot)) break;
    }
    list.push({ x, z, top, bot: bot + u5, rnd: u4 });
  }
  // dall'alto verso il basso: la macchina arriva da sopra, così le colonne più vicine si disegnano per prime e
  // il test di profondità scarta i frammenti coperti prima di calcolarne il colore
  list.sort((c1, c2) => c2.top - c1.top);
  const geo = new THREE.CylinderGeometry(1, 1, 1, 6, 1, false);
  const mesh = new THREE.InstancedMesh(geo, material, list.length);
  const m = new THREE.Matrix4(), p = new THREE.Vector3(), s = new THREE.Vector3(), qn = new THREE.Quaternion();
  const rn = new Float32Array(list.length);
  list.forEach((c, i) => {
    p.set(c.x, (c.top + c.bot) / 2, c.z); s.set(a, c.top - c.bot, a);
    mesh.setMatrixAt(i, m.compose(p, qn, s));
    rn[i] = c.rnd;
  });
  geo.setAttribute('aRnd', new THREE.InstancedBufferAttribute(rn, 1));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  return mesh;
}

/** Cristallo unitario: prisma esagonale (y da 0 a 1) con punta piramidale (fino a 1.55), senza base. */
function crystalGeometry() {
  const v = [];
  for (let i = 0; i < 6; i++) {
    const a0 = (i / 6) * TAU, a1 = ((i + 1) / 6) * TAU;
    const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    v.push(c0, 0, s0, c0, 1, s0, c1, 0, s1, c1, 0, s1, c0, 1, s0, c1, 1, s1);
    v.push(c0, 1, s0, 0, 1.55, 0, c1, 1, s1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3));
  return g;
}

/** Cristalli della geode: grappoli piantati nella parete, orientati verso il centro della cavità. */
function buildCrystals(material, center) {
  const rnd = rng(77);
  const clusters = Math.round(150 * quality.count) + 64;
  const list = [];
  const up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3(), base = new THREE.Vector3(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), p = new THREE.Vector3();
  for (let c = 0; c < clusters; c++) {
    const th = rnd() * TAU, y = lerp(-125, -164, rnd());
    const r = wallRadius(th, y), ax = shaftAxis(y);
    base.set(ax[0] + Math.cos(th) * r, y, ax[1] + Math.sin(th) * r);
    dir.set(center.x - base.x, (center.y - base.y) * 0.6, center.z - base.z).normalize();
    t1.crossVectors(dir, up).normalize(); t2.crossVectors(dir, t1).normalize();
    const copper = rnd() < 0.3 ? 1 : 0;
    const n = 2 + Math.floor(rnd() * 6);
    const big = 2.2 + rnd() * rnd() * 7;
    for (let i = 0; i < n; i++) {
      const len = Math.min(i === 0 ? big : 0.6 + rnd() * big * 0.6, r * 0.5);
      const rad = len * (0.12 + rnd() * 0.08);
      const d = dir.clone().addScaledVector(t1, (rnd() - 0.5) * (i === 0 ? 0.5 : 1.3)).addScaledVector(t2, (rnd() - 0.5) * (i === 0 ? 0.5 : 1.3)).normalize();
      p.copy(base).addScaledVector(t1, (rnd() - 0.5) * 1.3 * (i ? 1 : 0)).addScaledVector(t2, (rnd() - 0.5) * 1.3 * (i ? 1 : 0)).addScaledVector(dir, -0.45);
      list.push({ p: p.clone(), d, len, rad, tint: copper ? 0.75 + rnd() * 0.25 : rnd() * 0.12, rnd: rnd(), roll: rnd() * TAU });
    }
  }
  const geo = crystalGeometry();
  const mesh = new THREE.InstancedMesh(geo, material, list.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), s = new THREE.Vector3();
  const tint = new Float32Array(list.length * 2);
  list.forEach((c, i) => {
    q.setFromUnitVectors(up, c.d); q2.setFromAxisAngle(up, c.roll); q.multiply(q2);
    s.set(c.rad, c.len, c.rad);
    mesh.setMatrixAt(i, m.compose(c.p, q, s));
    tint[i * 2] = c.tint; tint[i * 2 + 1] = c.rnd;
  });
  geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tint, 2));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  return mesh;
}

/** Nuvola di punti lungo un tratto del pozzo: posizioni di partenza attorno all'asse, il moto è nel vertex shader. */
function buildMotes(material, count, yTop, yBot, radius, seed) {
  const rnd = rng(seed);
  const a = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const y = lerp(yBot, yTop, rnd()), ax = shaftAxis(y);
    const th = rnd() * TAU, r = Math.sqrt(rnd()) * radius(y);
    a[i * 4] = ax[0] + Math.cos(th) * r; a[i * 4 + 1] = y; a[i * 4 + 2] = ax[1] + Math.sin(th) * r; a[i * 4 + 3] = rnd();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(a, 4));
  const pts = new THREE.Points(g, material);
  pts.frustumCulled = false; pts.matrixAutoUpdate = false;
  return pts;
}

export async function createShaft(shared, ctx) {
  const { stage, U, post, state } = shared;
  const { renderer, scene, camera } = stage;
  const group = new THREE.Group();
  group.name = 'sottosuolo';
  group.visible = false;

  const col = (r, g, b) => ({ value: new THREE.Color(r, g, b) });
  const v3 = () => ({ value: new THREE.Vector3() });
  // uniform comuni a tutto il sottosuolo: nebbia e faro (interpolati per zona), ambiente, luce dall'alto
  const D = {
    uFogCol: col(0.03, 0.03, 0.035), uFogDen: { value: 0.02 },
    uLampPos: v3(), uLampDir: v3(), uLampCol: col(1, 0.95, 0.85), uLamp: { value: 0 },
    uAmb: col(0.03, 0.03, 0.03), uSkyCol: col(0.07, 0.08, 0.1), uSky: { value: 1 }, uTime: U.surface.uTime,
  };
  const g0 = shaftAxis(-142);
  const geode = new THREE.Vector3(g0[0], -142, g0[1]);
  const h0 = shaftAxis(-191);
  const waves = {
    uHypo: { value: new THREE.Vector3(h0[0] + 5.5, -191, h0[1] - 1) }, uWaveT: { value: 0 }, uWaveOn: { value: 0 },
    uColP: U.waves.uColP, uColS: U.waves.uColS,
  };

  // ------------------------------------------------------------ pozzo
  const tubeMat = new THREE.ShaderMaterial({
    vertexShader: TUBE_VERT, fragmentShader: TUBE_FRAG,
    uniforms: {
      ...D, ...U.strata, ...waves, uGap: U.gap, uShift: { value: 0 }, uGeodeC: { value: geode },
      uFaultP: { value: FAULTS.map((f) => new THREE.Vector3(...f.p)) },
      uFaultN: { value: FAULTS.map((f) => new THREE.Vector4(f.n[0], f.n[1], f.n[2], f.slip)) },
      uZones: { value: new THREE.Vector4(ZONES.sediment[1], ZONES.basalt[1], ZONES.geode[1], ZONES.fault[1]) },
      uFloor: { value: ZONES.floor },
    },
  });
  let tube = null, columns = null, crystals = null, sparks = null, motes = null, embers = null;
  const moteMat = (o) => new THREE.ShaderMaterial({
    vertexShader: MOTE_VERT, fragmentShader: MOTE_FRAG, transparent: true, depthWrite: false, premultipliedAlpha: true,
    blending: o.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: {
      uTime: D.uTime, uLampPos: D.uLampPos, uLampDir: D.uLampDir, uLamp: D.uLamp, uPx: { value: 400 },
      uRise: { value: o.rise }, uSpan: { value: new THREE.Vector2(o.yBot, o.yTop - o.yBot) }, uSize: { value: o.size },
      uTwinkle: { value: o.twinkle }, uLit: { value: o.lit }, uWobble: { value: o.wobble }, uCol: { value: new THREE.Color(...o.color) },
      uSoft: { value: o.soft ?? 0 }, uAlpha: { value: o.alpha ?? 1 }, uFade: { value: new THREE.Vector2(...(o.fade ?? [1.2, 3.2])) },
    },
  });
  const moteMats = [];

  // costruzione a fette: una geometria per volta, cedendo il passo al browser
  tube = new THREE.Mesh(buildTube(), tubeMat);
  tube.matrixAutoUpdate = false;
  group.add(tube);
  await ctx.idle();

  columns = buildColumns(new THREE.ShaderMaterial({ vertexShader: COLUMN_VERT, fragmentShader: COLUMN_FRAG, uniforms: { ...D } }));
  columns.matrixAutoUpdate = false;
  group.add(columns);
  await ctx.idle();

  crystals = buildCrystals(new THREE.ShaderMaterial({ vertexShader: CRYSTAL_VERT, fragmentShader: CRYSTAL_FRAG, uniforms: { ...D }, side: THREE.DoubleSide }), geode);
  crystals.matrixAutoUpdate = false;
  group.add(crystals);

  const mk = (o, count, radius, seed) => { const m = moteMat(o); moteMats.push(m); const pts = buildMotes(m, count, o.yTop, o.yBot, radius, seed); group.add(pts); return pts; };
  // pulviscolo dei sedimenti: caldo, morbido e poco contrastato (granelli larghi, sfocati e molto trasparenti nel
  // fascio del faro; sotto i sei pixel di diametro si attenuano fino a spegnersi, così il fondo del pozzo resta
  // roccia in penombra e non un cielo di puntini)
  motes = mk({ yTop: -20, yBot: -74, rise: 0.25, size: 0.055, twinkle: 0, lit: 1, wobble: 0.5, color: [0.5, 0.4, 0.27], soft: 1, alpha: 0.14, fade: [2.6, 6.5] }, Math.round(900 * quality.count), (y) => radiusAt(-y) * 0.85, 5);
  sparks = mk({ yTop: -124, yBot: -166, rise: 0, size: 0.02, twinkle: 1, lit: 0.6, wobble: 0.05, color: [2.4, 3, 2.9], additive: true }, Math.round(520 * quality.count), (y) => radiusAt(-y) * 0.92, 9);
  // braci: da lontano svaniscono (soft), da vicino restano quelle di prima
  embers = mk({ yTop: -204, yBot: -256, rise: 1.6, size: 0.02, twinkle: 0.35, lit: 0, wobble: 0.6, color: [5, 1.3, 0.2], additive: true, soft: 1 }, Math.round(620 * quality.count), (y) => radiusAt(-y) * 0.8, 13);
  stage.onResize((sz) => { for (const m of moteMats) m.uniforms.uPx.value = sz.ph; });

  // ------------------------------------------------------------ bagliore del fondo
  // un disco chiude la bocca del pozzo finché la camera magmatica non è in scena (vedi GLOW_FRAG)
  const endY = ZONES.magma[1] - 3.6, endAx = shaftAxis(endY);
  // le ultime due strettoie viste dall'alto: il bagliore si spegne prima di toccarne la parete (raggio medio
  // ridotto: la parete è irregolare e non deve mai ritagliare il bagliore)
  const throat = (y) => { const ax = shaftAxis(y); return new THREE.Vector4(ax[0], ax[1], y, radiusAt(-y) * 0.9); };
  const glowMat = new THREE.ShaderMaterial({
    vertexShader: GLOW_VERT, fragmentShader: GLOW_FRAG, transparent: true, depthWrite: false,
    uniforms: {
      uFogCol: D.uFogCol, uFogDen: D.uFogDen, uTime: D.uTime, uAlpha: { value: 1 }, uGlow: { value: 0 },
      uThroat: { value: [throat(-230), throat(-242)] },
    },
  });
  const glow = new THREE.Mesh(new THREE.CircleGeometry(30, 40).rotateX(-Math.PI / 2), glowMat);
  glow.position.set(endAx[0], endY, endAx[1]);
  glow.renderOrder = -1;                  // prima delle braci, che gli passano davanti
  glow.updateMatrix(); glow.matrixAutoUpdate = false;
  group.add(glow);
  const pGlow = [shared.dir.at('magma', 0.3), shared.dir.at('magma', 0.5)];

  scene.add(group);
  // compilazione anticipata dei programmi del sottosuolo (asincrona dove il browser lo consente)
  group.visible = true;
  renderer.setRenderTarget(post.target);
  // (compileAsync solo dove l'estensione di compilazione parallela esiste: altrove Three avvisa in console)
  const parallel = renderer.extensions.has('KHR_parallel_shader_compile');
  const compiling = parallel ? renderer.compileAsync(scene, camera) : (renderer.compile(scene, camera), Promise.resolve());
  renderer.setRenderTarget(null);
  group.visible = false;
  await compiling.catch(() => {});

  const right = new THREE.Vector3(), upv = new THREE.Vector3();
  const reduced = quality.reducedMotion;
  const pShow = shared.dir.at('superficie', 0.05), pHide = shared.dir.at('camera', 0.34);

  function update(F) {
    const on = F.p < pHide && (F.p > pShow || state.open > 0.2);
    group.visible = on;
    if (!on) return;
    const P = F.params, y = F.camY;
    D.uFogCol.value.setRGB(P.fog[0], P.fog[1], P.fog[2]);
    D.uFogDen.value = P.den;
    D.uLampCol.value.setRGB(P.lampCol[0], P.lampCol[1], P.lampCol[2]);
    D.uLamp.value = P.lamp * LAMP_GAIN;
    D.uAmb.value.setRGB(P.amb[0], P.amb[1], P.amb[2]);
    D.uSky.value = P.sky;
    // il faro sta appena sotto e a destra dell'obiettivo
    right.setFromMatrixColumn(camera.matrixWorld, 0); upv.setFromMatrixColumn(camera.matrixWorld, 1);
    D.uLampPos.value.copy(camera.position).addScaledVector(right, 0.55).addScaledVector(upv, -0.35);
    D.uLampDir.value.copy(F.lampDir);
    tubeMat.uniforms.uShift.value = (state.gapE - state.gapW) * 0.5;
    // onde nelle faglie: sempre in viaggio quando la macchina è in zona (più lente con reduced-motion)
    const inFault = smoothstep(-150, -166, y) * (1 - smoothstep(-214, -228, y));
    waves.uWaveOn.value = inFault * (reduced ? 0.45 : 0.9);
    if (inFault > 0.001) waves.uWaveT.value += F.dt * (reduced ? 0.5 : 1);
    columns.visible = y < -36 && y > -138;
    const geo = y < -92 && y > -186;
    crystals.visible = geo;
    // le scintille si accendono quando la macchina è alla bocca della cavità: viste da più in alto, contro il buio
    // della gola di basalto, sarebbero puntini chiari su fondo nero
    sparks.visible = y < -106 && y > -186;
    motes.visible = y < 6 && y > -96;
    embers.visible = y < -176;
    // bagliore del fondo: solo foschia finché si è in alto, rosso lontano dalle faglie in giù; si dissolve quando
    // la camera magmatica entra in scena
    const ga = 1 - smoothstep(pGlow[0], pGlow[1], F.p);
    glow.visible = ga > 0.003;
    glowMat.uniforms.uAlpha.value = ga;
    glowMat.uniforms.uGlow.value = smoothstep(-150, -178, y);
  }

  return { group, update, wallRadius, radiusAt, FAULTS, restore() {} };
}
