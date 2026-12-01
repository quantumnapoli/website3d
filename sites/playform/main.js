// PLAYFORM — The world is your playground.
// Regia: prima persona su un'unica curva 3D continua (portale → scivolo → tunnel → ponte → parco → stanze).
// La camera guarda avanti lungo il percorso (nessun rollio). Solo le viste dall'alto si staccano dal binario,
// con una fusione morbida tra camera su binario e camera libera.
import {
  createExperience, CameraRig, makeSpline, studioEnvironment, shadowLight, typePlane, fontsReady, gradientSky,
  createPicker, roundedBox, seg, env, smooth, clamp01, lerp, zones, idle, THREE, gsap, isMobile, reducedMotion,
} from './_shared/engine/immersive/index.js';
import { particles } from './_shared/engine/core.js';
import { COL, plastic, add, shade, frameAt, slideGeometry, portalGeometry, tower, blockWord, moduleMesh, tube } from './js/world.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const DISPLAY = '"Fredoka", system-ui, sans-serif';
const TEXT = '"Lexend", system-ui, sans-serif';
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// tappe della mappa
const BEAT_COLORS = [COL.sun, COL.coral, COL.violet, COL.mint, COL.orange, COL.sky, COL.sun, COL.coral, COL.sky, COL.violet];

createExperience({
  stage: { fov: 62, near: 0.1, far: 400, clearColor: COL.sky, exposure: 1.02, cameraPosition: [0, 7.4, 22] },
  build: async (ctx) => {
    const { stage, timeline: tl, quality, progress } = ctx;
    const { scene, camera, renderer } = stage;
    await fontsReady([`700 200px ${DISPLAY}`, `400 200px ${DISPLAY}`, `200 200px ${TEXT}`, `600 200px ${TEXT}`]);
    const R = (id, f = 0) => { const [a, b] = tl.range(id); return a + (b - a) * f; };
    const dots = $('.map__dots');
    tl.beats.forEach((b, i) => { const li = document.createElement('li'); li.style.setProperty('--c', BEAT_COLORS[i]); dots.appendChild(li); });
    const dotEls = [...dots.children];
    tl.onBeat((b, i) => dotEls.forEach((d, k) => { d.classList.toggle('is-done', k <= i); d.classList.toggle('is-now', k === i); }));
    dotEls[0].classList.add('is-done', 'is-now');

    /* ---------------- cielo e luce ---------------- */
    const sky = gradientSky({ top: '#2f9ee6', middle: '#bfe7ff', bottom: '#e9f7ff', radius: 300, power: 0.7 });
    scene.add(sky.mesh);
    const skyCol = new THREE.Color('#bfe7ff');
    scene.fog = new THREE.Fog(skyCol.clone(), 40, 160);
    scene.environment = studioEnvironment(renderer, {
      top: '#9ad8ff', horizon: '#eaf7ff', bottom: '#8fd9b4',
      panels: [{ pos: [-6, 8, 6], size: [8, 4], color: '#fff4dc', intensity: 2.6 }, { pos: [8, 3, -4], size: [3, 5], color: '#ffffff', intensity: 1.2 }],
    }).texture;
    const hemi = new THREE.HemisphereLight('#bfe7ff', '#9fe0bf', 0.7);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight('#fff0d6', 3.0);
    shadowLight(renderer, sun, { size: quality.shadowSize, area: 16, far: 90, radius: 5, bias: -0.0005, normalBias: 0.03 });
    scene.add(sun, sun.target);
    if (!quality.shadows) renderer.shadowMap.enabled = false;
    const SUN = V(-0.55, 1, 0.42).normalize();
    progress(0.15);

    /* ---------------- terreno, alberi, nuvole ---------------- */
    const world = new THREE.Group(); scene.add(world);
    const ground = add(world, new THREE.CylinderGeometry(78, 80, 2, 96), new THREE.MeshStandardMaterial({ color: '#b6edcf', roughness: 0.9 }), [20, -1, -10]);
    ground.castShadow = false;
    const treeTrunk = plastic('#c98a5a', { rough: 0.6, coat: 0.1 });
    const treeCols = [COL.mint, '#3fc492', '#7be0b7', COL.sun];
    const trees = [[-8, 6], [-10, -4], [-6, -14], [16, 14], [24, 12], [-4, 24], [52, -2], [56, -24], [30, -46], [12, -46], [-2, -36], [48, 10], [60, -12], [20, -24], [26, -18]];
    trees.forEach(([x, z], i) => {
      const s = 0.8 + (i % 3) * 0.25;
      add(world, new THREE.CylinderGeometry(0.16 * s, 0.22 * s, 1.6 * s, 12), treeTrunk, [x, 0.8 * s, z]);
      add(world, new THREE.SphereGeometry(1.15 * s, 32, 20), plastic(treeCols[i % 4], { rough: 0.55, coat: 0.2 }), [x, 2.3 * s, z]);
    });
    const cloudM = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#ffffff', emissiveIntensity: 0.25 });
    const clouds = [];
    [[-20, 26, -30], [10, 30, -60], [50, 24, -40], [70, 28, 0], [-10, 22, 20], [30, 34, 30]].forEach(([x, y, z], i) => {
      const c = new THREE.Group();
      [[0, 0, 0, 3], [2.8, -0.6, 0.4, 2.2], [-2.6, -0.8, -0.3, 2], [1, 1.2, -0.6, 2]].forEach(([a, b, d, r]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), cloudM); m.position.set(a, b, d); c.add(m); });
      c.position.set(x, y, z); c.userData.s = 0.2 + i * 0.07;
      world.add(c); clouds.push(c);
    });
    progress(0.22);

    /* ---------------- il percorso: una sola curva ---------------- */
    const P = [
      [0, 7.4, 23], [0, 7.4, 12], [0, 7.35, 4], [0, 7.0, 0.4], [0.3, 6.2, -4], [3.6, 5.2, -8.2], [8.2, 4.2, -9.2], [11.8, 3.2, -6],
      [11.4, 2.3, -1.4], [7.6, 1.6, 0.6], [4.2, 1.3, -2.2], [3.2, 1.25, -7.5], [3.0, 1.4, -14], [3.6, 1.5, -20], [5.5, 1.6, -25.5],
      [8.8, 1.8, -29], [12, 3.2, -32.3], [15, 6.4, -34], [22, 6.4, -34], [29, 6.4, -34], [32.6, 4.6, -32], [35.2, 2.6, -27.6],
      [39.4, 2.4, -24], [41, 2.4, -17], [40.6, 2.5, -9], [38, 2.4, -1], [33, 2.3, 2], [25, 2.3, 2], [19, 2.3, 2], [13, 2.4, 3.6], [8, 2.8, 8],
    ].map(([x, y, z]) => V(x, y, z));
    const path = new THREE.CatmullRomCurve3(P, false, 'centripetal');
    const SAMPLES = 2000;
    const ptsU = [];
    for (let i = 0; i <= SAMPLES; i++) ptsU.push(path.getPointAt(i / SAMPLES));
    const uOf = (i) => { let best = 0, bd = Infinity; ptsU.forEach((q, k) => { const d = q.distanceToSquared(P[i]); if (d < bd) { bd = d; best = k; } }); return best / SAMPLES; };
    const sub = (i0, i1, dy = 0) => new THREE.CatmullRomCurve3(P.slice(i0, i1 + 1).map((v) => v.clone().setY(v.y + dy)), false, 'centripetal');

    /* ---------------- 1 · portale e piattaforma ---------------- */
    const z1 = new THREE.Group(); scene.add(z1);
    const deckTop = 5.9;
    add(z1, roundedBox(7.4, 0.5, 22.6, 0.2, 3), plastic(COL.cream, { rough: 0.6, coat: 0.2 }), [0, deckTop - 0.25, 12.2]);
    [[-3.2, 21.5], [3.2, 21.5], [-3.2, 12], [3.2, 12], [-3.2, 2.6], [3.2, 2.6]].forEach(([x, z]) => add(z1, new THREE.CylinderGeometry(0.4, 0.5, deckTop - 0.5, 24), plastic(COL.violet), [x, (deckTop - 0.5) / 2, z]));
    [-3.5, 3.5].forEach((x) => {
      for (let z = 22; z >= 2; z -= 2.5) add(z1, new THREE.CylinderGeometry(0.09, 0.09, 1.0, 12), plastic(COL.cream), [x, deckTop + 0.5, z]);
      add(z1, tube([[x, deckTop + 1.0, 22.6], [x, deckTop + 1.0, 1.6]], 0.13, { segments: 8 }), plastic(COL.coral), [0, 0, 0]);
    });
    const portal = add(z1, portalGeometry(), plastic(COL.sun, { rough: 0.35, coat: 0.7 }), [0, deckTop, 6]);
    const headline = typePlane(isMobile ? ['PLAY HAS', 'NO LIMITS.'] : ['PLAY HAS NO LIMITS.'], isMobile ? 7.6 : 11.2, { font: `700 220px ${DISPLAY}`, color: COL.deep, lit: true, letterSpacing: 2 });
    headline.position.set(0, deckTop + (isMobile ? 9.9 : 9.75), 6.75);
    z1.add(headline);
    // bolle colorate dietro il portale: il mondo si intravede
    const balls = [];
    [[COL.coral, -2.2, 3.5, -3], [COL.mint, 2.6, 2.4, -5], [COL.violet, 0.4, 4.6, -9]].forEach(([c, x, y, z]) => balls.push(add(z1, new THREE.SphereGeometry(0.7, 40, 24), plastic(c), [x, deckTop + y, z])));

    /* ---------------- 2 · scivolo ---------------- */
    const slideCurve = sub(3, 11, -0.25);
    const slide = add(z1, slideGeometry(slideCurve), new THREE.MeshPhysicalMaterial({ color: COL.coral, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide }), [0, 0, 0]);
    slide.castShadow = true;
    for (let i = 1; i < 12; i++) {
      const q = slideCurve.getPointAt(i / 12);
      const h = q.y - 1.35;
      if (h > 0.4) add(z1, new THREE.CylinderGeometry(0.22, 0.3, h, 16), plastic(COL.sky), [q.x, h / 2, q.z]);
    }
    progress(0.35);
    await idle();

    /* ---------------- 3 · tunnel di anelli ---------------- */
    const z3 = new THREE.Group(); scene.add(z3);
    const tunCurve = sub(11, 15, 0);
    const shell = new THREE.Mesh(new THREE.TubeGeometry(tunCurve, 120, 3.1, 40, false), new THREE.MeshStandardMaterial({ color: COL.deep, roughness: 0.85, side: THREE.BackSide }));
    shell.receiveShadow = true;
    z3.add(shell);
    const NR = 30;
    const ringGeo = new THREE.TorusGeometry(2.45, 0.26, 18, 72, Math.PI * 1.55);
    const rings = new THREE.InstancedMesh(ringGeo, new THREE.MeshPhysicalMaterial({ roughness: 0.45, clearcoat: 0.4, envMapIntensity: 0.6 }), NR);
    rings.castShadow = true;
    rings.frustumCulled = false;
    z3.add(rings);
    const ringData = [];
    for (let i = 0; i < NR; i++) {
      const u = (i + 0.5) / NR;
      const p0 = tunCurve.getPointAt(u), t0 = tunCurve.getTangentAt(u);
      ringData.push({ p: p0, t: t0, base: (i * 0.618) % 1 });
    }
    const ringCols = [COL.sun, COL.coral, COL.mint, COL.sky, COL.orange, COL.violet].map((c) => new THREE.Color(c));
    const tunnelLight = new THREE.PointLight('#fff0dd', 0, 16, 1.4);
    scene.add(tunnelLight);
    progress(0.45);
    await idle();

    /* ---------------- 4 · camminamento, ponte sospeso, valle ---------------- */
    const z4 = new THREE.Group(); scene.add(z4);
    // camminamento continuo sotto alla camera (si vedrà tutto dall'alto)
    const bandGeo = (curve, w = 2.6, th = 0.35, segs = 160) => {
      const pos = [], idx = [];
      const prof = [[-w / 2, 0], [w / 2, 0], [w / 2, -th], [-w / 2, -th]];
      for (let s = 0; s <= segs; s++) {
        const u = s / segs; const q = curve.getPointAt(u); const { S, N } = frameAt(curve, u);
        N.set(0, 1, 0);
        prof.forEach(([x, y]) => pos.push(q.x + S.x * x, q.y + y, q.z + S.z * x));
      }
      for (let s = 0; s < segs; s++) for (let k = 0; k < 4; k++) {
        const a = s * 4 + k, b = s * 4 + ((k + 1) % 4), c = a + 4, d = b + 4;
        idx.push(a, b, c, b, d, c);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      return g;
    };
    const walkM = new THREE.MeshPhysicalMaterial({ color: COL.cream, roughness: 0.55, clearcoat: 0.3, side: THREE.DoubleSide });
    const walk1 = sub(15, 17, -1.5), walk2 = sub(19, 30, -1.5);
    add(z4, bandGeo(walk1, 2.6, 0.35, 60), walkM);
    add(scene, bandGeo(walk2, 2.6, 0.35, 260), walkM);
    // pilastri del camminamento
    const pilM = plastic(COL.violet);
    [[walk1, 6], [walk2, 34]].forEach(([c, n]) => { for (let i = 1; i < n; i++) { const q = c.getPointAt(i / n); if (q.y > 0.9) add(scene, new THREE.CylinderGeometry(0.16, 0.22, q.y - 0.35, 12), pilM, [q.x, (q.y - 0.35) / 2, q.z]); } });
    // ponte: assi in InstancedMesh, funi, piloni
    const NP = 46;
    const plankGeo = roundedBox(0.34, 0.12, 2.4, 0.04, 2);
    const planks = new THREE.InstancedMesh(plankGeo, plastic(COL.orange, { rough: 0.5, coat: 0.3 }), NP);
    planks.castShadow = true; planks.receiveShadow = true;
    planks.frustumCulled = false;
    z4.add(planks);
    const bx0 = 15, bx1 = 29, by = 6.4 - 1.5, bz = -34;
    [[bx0 - 0.4, -1.5], [bx0 - 0.4, 1.5], [bx1 + 0.4, -1.5], [bx1 + 0.4, 1.5]].forEach(([x, dz]) => {
      add(z4, new THREE.CylinderGeometry(0.32, 0.4, by + 3.2, 24), plastic(COL.coral), [x, (by + 3.2) / 2, bz + dz]);
      add(z4, new THREE.SphereGeometry(0.48, 24, 16), plastic(COL.sun), [x, by + 3.35, bz + dz]);
    });
    const ropeM = plastic(COL.deep, { rough: 0.7, coat: 0 });
    [-1.3, 1.3].forEach((dz) => {
      const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push([lerp(bx0 - 0.4, bx1 + 0.4, t), by + 3.1 - Math.sin(t * Math.PI) * 2.0, bz + dz]); }
      add(z4, tube(pts, 0.06, { segments: 80 }), ropeM);
      for (let i = 1; i < 16; i++) { const t = i / 16; const x = lerp(bx0 - 0.4, bx1 + 0.4, t); const top = by + 3.1 - Math.sin(t * Math.PI) * 2.0; add(z4, new THREE.CylinderGeometry(0.025, 0.025, top - by, 6), ropeM, [x, by + (top - by) / 2, bz + dz]); }
    });
    // valle sotto al ponte: piastrelle e moduli colorati
    const tileCols = [COL.sun, COL.coral, COL.mint, COL.sky, COL.violet, COL.orange, COL.cream];
    for (let ix = 0; ix < 8; ix++) for (let iz = 0; iz < 5; iz++) {
      add(z4, roundedBox(1.9, 0.12, 1.9, 0.08, 2), plastic(tileCols[(ix * 3 + iz * 2) % tileCols.length], { rough: 0.6, coat: 0.2 }), [14 + ix * 2.05, 0.06, -38.2 + iz * 2.05]);
    }
    [['cyl', COL.sky, 16, -37], ['dome', COL.coral, 20.2, -31], ['arch', COL.violet, 23.6, -38], ['ramp', COL.sun, 26.4, -31.2], ['box', COL.mint, 28.4, -37.6], ['cyl', COL.orange, 18.2, -39]].forEach(([k, c, x, z], i) => {
      const m = moduleMesh(k, c); m.position.set(x, 0.12, z); m.rotation.y = i * 0.7; m.traverse((o) => { if (o.isMesh) shade(o); }); z4.add(m);
    });
    progress(0.55);
    await idle();

    /* ---------------- 5 · parco giochi ---------------- */
    const z5 = new THREE.Group(); scene.add(z5);
    const t1 = tower(z5, { x: 33.5, z: -21, h: 6.2, color: COL.coral, roof: COL.sun });
    const t2 = tower(z5, { x: 45, z: -27, h: 7.4, r: 1.6, color: COL.sky, roof: COL.coral });
    const t3 = tower(z5, { x: 45.5, z: -14, h: 5.4, color: COL.violet, roof: COL.mint });
    add(z5, tube([[34.6, 4.2, -20.2], [39, 5.8, -19], [44.4, 4.4, -15]], 0.85, { segments: 60, radial: 32 }), new THREE.MeshPhysicalMaterial({ color: COL.mint, roughness: 0.35, clearcoat: 0.6, side: THREE.DoubleSide }));
    // spirale intorno alla torre azzurra
    const helix = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 3.2; helix.push(V(45 + Math.cos(a) * 2.9, 6.6 - i / 40 * 6.0 + 0.6, -27 + Math.sin(a) * 2.9)); }
    add(z5, slideGeometry(new THREE.CatmullRomCurve3(helix), { r: 0.62, lip: 0.1, segs: 180, prof: 18 }), new THREE.MeshPhysicalMaterial({ color: COL.sun, roughness: 0.25, clearcoat: 1, side: THREE.DoubleSide }));
    // giostra, altalena a bilico, rampa, palle
    const spinner = new THREE.Group();
    add(spinner, new THREE.CylinderGeometry(2.1, 2.1, 0.22, 64), plastic(COL.orange), [0, 0.35, 0]);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(spinner, new THREE.CylinderGeometry(0.06, 0.06, 1.2, 10), plastic(COL.cream), [Math.cos(a) * 1.7, 1.05, Math.sin(a) * 1.7]); }
    add(spinner, new THREE.TorusGeometry(1.7, 0.07, 10, 64), plastic(COL.coral), [0, 1.65, 0], [Math.PI / 2, 0, 0]);
    spinner.position.set(38, 0, -30.5); z5.add(spinner);
    const seesaw = new THREE.Group();
    add(seesaw, roundedBox(5, 0.18, 0.6, 0.08, 2), plastic(COL.coral), [0, 0, 0]);
    [-2.2, 2.2].forEach((x) => add(seesaw, roundedBox(0.5, 0.4, 0.62, 0.15, 2), plastic(COL.sun), [x, 0.2, 0]));
    seesaw.position.set(40.4, 0.85, -12.6); seesaw.rotation.y = 0.5; z5.add(seesaw);
    add(z5, new THREE.CylinderGeometry(0.35, 0.55, 0.8, 24), plastic(COL.violet), [40.4, 0.4, -12.6]);
    const bouncers = [[COL.sun, 37, -16.5], [COL.mint, 35.8, -15], [COL.coral, 38.3, -14.6]].map(([c, x, z]) => add(z5, new THREE.SphereGeometry(0.55, 40, 24), plastic(c), [x, 0.55, z]));
    const sign = typePlane(['IMAGINATION', 'BUILDS WORLDS.'], 9, { font: `700 200px ${DISPLAY}`, color: COL.deep, lineHeight: 0.95, lit: true });
    const signBoard = new THREE.Group();
    add(signBoard, roundedBox(10, 4.0, 0.4, 0.5, 3), plastic(COL.cream, { rough: 0.5 }), [0, 0, -0.22]);
    signBoard.add(sign);
    [-4.2, 4.2].forEach((x) => add(signBoard, new THREE.CylinderGeometry(0.2, 0.2, 4, 16), plastic(COL.violet), [x, -3.6, -0.22]));
    signBoard.position.set(51, 6.2, -21.5); signBoard.rotation.y = -1.75; signBoard.scale.setScalar(0.85);
    z5.add(signBoard);
    progress(0.63);
    await idle();

    /* ---------------- 6 · moduli su piste (vista dall'alto) ---------------- */
    const z6 = new THREE.Group(); z6.position.set(54, 0, -10); z6.scale.setScalar(1.3); scene.add(z6);
    add(z6, roundedBox(12, 0.16, 10, 0.3, 3), plastic(COL.cream, { rough: 0.7, coat: 0.1 }), [0, 0.08, 0]);
    const lineM = new THREE.MeshBasicMaterial({ color: '#d8cdb9' });
    for (let i = -2; i <= 2; i++) { add(z6, new THREE.PlaneGeometry(11, 0.08), lineM, [0, 0.17, i * 2], [-Math.PI / 2, 0, 0]); add(z6, new THREE.PlaneGeometry(0.08, 9), lineM, [i * 2.4, 0.17, 0], [-Math.PI / 2, 0, 0]); }
    const kinds = ['box', 'ramp', 'cyl', 'arch', 'dome', 'box', 'cyl', 'ramp', 'arch', 'box'];
    const mcols = [COL.coral, COL.sun, COL.sky, COL.violet, COL.mint, COL.orange, COL.coral, COL.violet, COL.sun, COL.sky];
    const cellA = [[-2, -2], [-1, -2], [0, -2], [1, -2], [2, -2], [-2, 2], [-1, 2], [0, 2], [1, 2], [2, 2]];
    const cellB = [[-2, -2], [-2, -1], [-2, 0], [-2, 1], [-1, 0], [0, 0], [1, 0], [2, 1], [2, 0], [2, -1]];
    const mods = kinds.map((k, i) => { const m = moduleMesh(k, mcols[i]); m.traverse((o) => { if (o.isMesh) shade(o); }); m.position.y = 0.16; z6.add(m); return m; });
    progress(0.7);
    await idle();

    /* ---------------- 7 · tre stanze monocromatiche ---------------- */
    const z7 = new THREE.Group(); scene.add(z7);
    const rooms = [
      { x: 31, c: COL.sun, dark: '#d99a12', word: 'JUMP', font: `700 300px ${DISPLAY}`, name: 'Giallo sole', kind: 'cube' },
      { x: 25, c: COL.coral, dark: '#d9473a', word: 'SPIN', font: `200 300px ${TEXT}`, name: 'Rosa corallo', kind: 'round' },
      { x: 19, c: COL.violet, dark: '#5c3fd6', word: 'DREAM', font: `600 240px ${TEXT}`, name: 'Viola', kind: 'tent' },
    ];
    rooms.forEach((r) => {
      // ogni stanza è un passaggio aperto alle estremità: sezione quadrata, tonda, triangolare
      const g = new THREE.Group(); g.position.set(r.x, 0.8, 2);
      const wm = new THREE.MeshStandardMaterial({ color: r.c, roughness: 0.7, side: THREE.BackSide });
      const om = plastic(r.c, { rough: 0.5 });
      const L = 5.4;
      const along = [0, 0, Math.PI / 2];
      if (r.kind === 'cube') { add(g, new THREE.CylinderGeometry(3.6, 3.6, L, 4, 1, true), wm, [0, 2.4, 0], [Math.PI / 4, 0, Math.PI / 2]); add(g, new THREE.CylinderGeometry(3.85, 3.85, L - 0.02, 4, 1, true), om, [0, 2.4, 0], [Math.PI / 4, 0, Math.PI / 2]); }
      if (r.kind === 'round') { add(g, new THREE.CylinderGeometry(2.9, 2.9, L, 64, 1, true), wm, [0, 2.3, 0], along); add(g, new THREE.CylinderGeometry(3.1, 3.1, L - 0.02, 64, 1, true), om, [0, 2.3, 0], along); }
      if (r.kind === 'tent') { add(g, new THREE.CylinderGeometry(3.7, 3.7, L, 3, 1, true), wm, [0, 1.75, 0], [-Math.PI / 2, 0, Math.PI / 2]); add(g, new THREE.CylinderGeometry(3.95, 3.95, L - 0.02, 3, 1, true), om, [0, 1.75, 0], [-Math.PI / 2, 0, Math.PI / 2]); }
      // cornici alle due bocche
      [-L / 2, L / 2].forEach((dx) => {
        const fr = r.kind === 'round' ? new THREE.TorusGeometry(3.0, 0.16, 12, 64) : new THREE.TorusGeometry(r.kind === 'cube' ? 3.72 : 3.82, 0.16, 12, r.kind === 'cube' ? 4 : 3);
        const m = add(g, fr, plastic(COL.cream), [dx, r.kind === 'tent' ? 1.75 : r.kind === 'cube' ? 2.4 : 2.3, 0], [0, Math.PI / 2, r.kind === 'cube' ? Math.PI / 4 : r.kind === 'tent' ? Math.PI / 2 : 0]);
        m.castShadow = false;
      });
      const inner = plastic(r.dark, { rough: 0.45 });
      if (r.kind === 'cube') [[-1.6, 0.5, -1.6, 0.5], [1.4, 0.45, 1.7, 0.45], [0.6, 3.6, -1.4, 0.35]].forEach(([x, y, z, sz]) => add(g, new THREE.SphereGeometry(sz, 32, 20), inner, [x, y, z]));
      if (r.kind === 'round') [[-1.4, -1.5], [1.5, 1.5]].forEach(([x, z]) => { const a = moduleMesh('arch', r.dark); a.position.set(x, 0, z); a.rotation.y = Math.PI / 2; a.scale.setScalar(0.8); g.add(a); });
      if (r.kind === 'tent') [[-1.5, 1.1, 1.0], [1.6, -1.1, 0.8]].forEach(([x, z, sz]) => add(g, new THREE.ConeGeometry(0.5 * sz, 1.4 * sz, 32), inner, [x, 0.7 * sz, z]));
      const word = typePlane([r.word], 3.4, { font: r.font, color: r.dark, lit: true, letterSpacing: r.kind === 'round' ? 30 : 0 });
      word.material.side = THREE.DoubleSide;
      // sulla parete sinistra, leggibile guardando avanti (verso −x)
      if (r.kind === 'cube') { word.position.set(0, 2.5, 2.52); word.rotation.y = Math.PI; }
      if (r.kind === 'round') { word.position.set(0, 3.4, 2.1); word.rotation.set(-0.75, Math.PI, 0); }
      if (r.kind === 'tent') { word.position.set(0, 2.0, 1.2); word.rotation.set(-0.5, Math.PI, 0); }
      g.add(word);
      r.group = g;
      z7.add(g);
    });
    progress(0.78);
    await idle();

    /* ---------------- 8 · costruisci il tuo mondo ---------------- */
    const z8 = new THREE.Group(); z8.position.set(4, 0, 12); scene.add(z8);
    add(z8, new THREE.CylinderGeometry(6.2, 6.4, 0.3, 96), plastic(COL.cream, { rough: 0.6, coat: 0.2 }), [0, 0.15, 0]);
    add(z8, new THREE.TorusGeometry(6.2, 0.14, 12, 96), plastic(COL.sun), [0, 0.3, 0], [Math.PI / 2, 0, 0]);
    const THEMES = {
      rainbow: [COL.sun, COL.coral, COL.mint, COL.violet, COL.sky, COL.orange],
      pastel: ['#ffe29a', '#ffb3ab', '#b8f0d6', '#cdbdff', '#b6e3fb', '#ffd09a'],
      sunset: ['#ff6f61', '#ff9f1c', '#ffc93c', '#8e6cff', '#ff8a7a', '#5a3fd6'],
    };
    const LAYOUTS = {
      circle: [0, 1, 2, 3, 4, 5].map((i) => [Math.cos(i / 6 * Math.PI * 2) * 3.4, Math.sin(i / 6 * Math.PI * 2) * 3.4, -i / 6 * Math.PI * 2]),
      line: [0, 1, 2, 3, 4, 5].map((i) => [-5 + i * 2, 0, 0]),
      square: [0, 1, 2, 3, 4, 5].map((i) => [(i % 3 - 1) * 2.8, (Math.floor(i / 3) - 0.5) * 3, 0]),
    };
    const bKinds = ['ramp', 'arch', 'cyl', 'dome', 'box', 'arch'];
    const builds = bKinds.map((k, i) => {
      const g = new THREE.Group();
      const m = moduleMesh(k, '#ffffff');
      const mat = new THREE.MeshPhysicalMaterial({ color: THEMES.rainbow[i], roughness: 0.4, clearcoat: 0.6 });
      m.traverse((o) => { if (o.isMesh) { o.material = mat; shade(o); } });
      g.add(m);
      g.position.set(LAYOUTS.circle[i][0], 0.3, LAYOUTS.circle[i][1]);
      g.rotation.y = LAYOUTS.circle[i][2];
      g.userData = { i, mat, spin: 0 };
      z8.add(g);
      return g;
    });
    const bState = { layout: 'circle', theme: 'rainbow' };
    progress(0.84);

    /* ---------------- 10 · tipografia monumentale a blocchi ---------------- */
    const z10 = new THREE.Group(); z10.position.set(22, 11, -12); scene.add(z10);
    const word = isMobile ? (() => {
      // su mobile la parola si spezza in due righe: PLAY sopra, FORM sotto
      const a = blockWord('PLAY', 0.62), b = blockWord('FORM', 0.62);
      a.cells.forEach((c) => { c.y += 8 * 0.62; });
      b.cells.forEach((c) => { c.li += 4; });
      return { cells: [...a.cells, ...b.cells], width: Math.max(a.width, b.width) };
    })() : blockWord('PLAYFORM', 0.62);
    const cube = roundedBox(0.58, 0.58, 0.58, 0.14, 3);
    const letterCols = [COL.sun, COL.coral, COL.mint, COL.violet, COL.sky, COL.orange, COL.coral, COL.sun].map((c) => new THREE.Color(c));
    const blocks = new THREE.InstancedMesh(cube, new THREE.MeshPhysicalMaterial({ roughness: 0.35, clearcoat: 0.8 }), word.cells.length);
    blocks.castShadow = true; blocks.receiveShadow = true;
    blocks.frustumCulled = false;
    word.cells.forEach((c, i) => blocks.setColorAt(i, letterCols[c.li]));
    z10.add(blocks);
    add(z10, roundedBox(word.width + 2.4, 1.3, 2.6, 0.3, 3), plastic(COL.cream, { rough: 0.55, coat: 0.2 }), [0, -0.25, 0]);
    const tagline = typePlane(['BUILT FOR IMAGINATION.'], isMobile ? 8 : 12, { font: `600 160px ${TEXT}`, color: COL.deep, lit: true, letterSpacing: 18 });
    tagline.position.set(0, -0.25, 1.32);
    z10.add(tagline);
    const confetti = particles({ count: Math.round(500 * quality.particles), spread: [40, 18, 30], size: 0.14, color: '#ffffff', opacity: 0.85 });
    confetti.position.set(22, 14, -12);
    scene.add(confetti);
    const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1), pv = new THREE.Vector3();
    progress(0.92);

    /* ---------------- zone ---------------- */
    const zoneFn = zones([
      { group: z1, from: 0, to: R('bridge', 0.3) },
      { group: z3, from: R('slide', 0.4), to: R('bridge', 0.5) },
      { group: z4, from: R('tunnel', 0.5), to: R('playground', 0.6) },
      { group: z5, from: R('bridge', 0.4), to: R('colorplay', 0.3) },
      { group: z6, from: R('playground', 0.6), to: R('colorplay', 0.2) },
      { group: z7, from: R('modules', 0.5), to: R('build', 0.4) },
      { group: z8, from: R('colorplay', 0.5), to: 1.01 },
      { group: z10, from: R('reveal', 0.3), to: 1.01 },
    ]);
    const all = [z1, z3, z4, z5, z6, z7, z8, z10];

    /* ---------------- camera: binario + camera libera ---------------- */
    const uKeys = [
      [R('enter', 0), 0], [R('enter', 0.55), uOf(1) * 0.85], [R('enter', 1), uOf(2) + 0.004], [R('slide', 1), uOf(11)], [R('tunnel', 1), uOf(15)], [R('bridge', 1), uOf(20)],
      [R('playground', 1), uOf(23)], [R('modules', 1), uOf(25)], [R('colorplay', 1), uOf(29)], [R('build', 0.5), 1],
    ].map(([t, v]) => ({ t, v: [v] }));
    const uAt = makeSpline(uKeys);
    const K = (id, f, pos, target, o = {}) => ({ p: R(id, f), pos, target, fov: o.fov ?? 52, hold: o.hold, m: o.m });
    const rig = new CameraRig(camera, [
      K('modules', 0.2, [53, 15.5, 0.5], [54.6, 0, -10.5], { hold: true, m: { pos: [54, 26, 3] } }),
      K('modules', 0.82, [56.4, 15, -1], [54.6, 0, -10.5], { hold: true, m: { pos: [55.5, 26, 2] } }),
      K('build', 0.16, [4, 9.5, 24.5], [4, 0.6, 12.4], { hold: true, m: { pos: [4, 14, 26], target: [4, 0.6, 11.4] } }),
      K('build', 0.86, [5.4, 9.2, 24], [4, 0.6, 12.4], { hold: true, m: { pos: [5.2, 14, 25.5], target: [4, 0.6, 11.4] } }),
      K('reveal', 0.55, [14, 52, 48], [20, 0, -12], { fov: 50, m: { pos: [18, 90, 40] } }),
      K('reveal', 1, [36, 30, 30], [22, 8, -12], { fov: 46, m: { pos: [30, 50, 40] } }),
      K('final', 0.45, [40, 16, 13], [22, 12.6, -12], { fov: 46, m: { pos: [30, 18, 22], target: [22, 13, -12] } }),
      K('final', 1, [6, 15, 14], [22, 12.8, -12], { fov: 46, m: { pos: [16, 17, 25], target: [22, 13, -12] } }),
    ], { parallax: [0.5, 0.3], parallaxTarget: 0.4, maxFov: 80, mobileShift: 0.1, fitAmount: 0.55 });
    const pathCam = new THREE.PerspectiveCamera();
    const pp = V(0, 0, 0), look = V(0, 0, 0), la = V(0, 0, 0), side = V(0, 0, 0);
    const freePos = V(0, 0, 0), freeQ = new THREE.Quaternion();

    /* ---------------- interazioni ---------------- */
    const beatIs = (...ids) => () => ids.includes(tl.active.id);
    const toys = { spin: 0, tip: 0, bounce: 0 };
    const picker = createPicker(stage, {
      enabled: beatIs('build', 'playground'),
      onPick: (o) => {
        if (o.userData.mat) { gsap.to(o.userData, { spin: o.userData.spin + Math.PI / 2, duration: reducedMotion ? 0.01 : 0.7, ease: 'back.out(2)' }); return; }
        if (o === spinner) gsap.to(toys, { spin: toys.spin + Math.PI * 2, duration: 2.2, ease: 'power3.out' });
        if (o === seesaw) gsap.to(toys, { tip: toys.tip > 0.5 ? 0 : 1, duration: 0.8, ease: 'back.out(2)' });
        if (bouncers.includes(o)) gsap.fromTo(toys, { bounce: 1 }, { bounce: 0, duration: 1.2, ease: 'power2.out' });
      },
    });
    builds.forEach((b) => picker.add(b));
    picker.add(spinner, seesaw, ...bouncers);
    const setLayout = (name) => {
      bState.layout = name;
      builds.forEach((b, i) => {
        const [x, z, r] = LAYOUTS[name][i];
        // prima si sollevano, poi scorrono e si posano: niente traiettorie casuali
        gsap.timeline().to(b.position, { y: 1.1, duration: 0.25, ease: 'power2.out', delay: i * 0.05 })
          .to(b.position, { x, z, duration: 0.7, ease: 'power3.inOut' })
          .to(b.rotation, { y: r, duration: 0.7, ease: 'power3.inOut' }, '<')
          .to(b.position, { y: 0.3, duration: 0.35, ease: 'bounce.out' });
      });
      $$('[data-layout]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.layout === name)));
    };
    const setTheme = (name) => {
      bState.theme = name;
      builds.forEach((b, i) => { const c = new THREE.Color(THEMES[name][i]); gsap.to(b.userData.mat.color, { r: c.r, g: c.g, b: c.b, duration: 0.6, delay: i * 0.06 }); });
      $$('[data-theme]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.theme === name)));
    };
    $$('[data-layout]').forEach((b) => b.addEventListener('click', () => setLayout(b.dataset.layout)));
    $$('[data-theme]').forEach((b) => b.addEventListener('click', () => setTheme(b.dataset.theme)));
    $('[data-replay]').addEventListener('click', () => { tl.seek(0); setTimeout(() => ctx.demo.play(), 60); });
    const roomLabel = $('[data-room]');
    let lastRoom = -1;
    const fogCol = new THREE.Color(), tmpC = new THREE.Color(), deep = new THREE.Color(COL.deep);
    progress(1);

    return {
      update(p, time, dt, pointer) {
        zoneFn(p);
        const rev = seg(p, R('build', 0.9), R('reveal', 0.3));
        if (rev > 0) all.forEach((g) => { g.visible = true; });

        /* camera su binario */
        const u = clamp01(uAt(p)[0]);
        path.getPointAt(u, pp);
        look.set(0, 0, 0);
        [0.006, 0.013, 0.022].forEach((k) => look.add(path.getPointAt(Math.min(1, u + k), la)));
        look.multiplyScalar(1 / 3);
        // sullo scivolo lo sguardo scende un poco: si vede la pista
        const onSlide = env(p, R('enter', 0.85), R('slide', 0.1), R('slide', 0.85), R('tunnel', 0.05));
        look.y -= onSlide * 0.6;
        look.y += (1 - seg(p, R('enter', 0.1), R('enter', 0.7))) * 1.5;
        side.subVectors(look, pp).cross(THREE.Object3D.DEFAULT_UP).normalize();
        look.addScaledVector(side, pointer.sx * 0.9).y += pointer.sy * 0.5;
        pathCam.position.copy(pp);
        pathCam.lookAt(look);
        /* camera libera e fusione */
        const w = Math.max(env(p, R('playground', 0.85), R('modules', 0.18), R('modules', 0.84), R('colorplay', 0.08)), seg(p, R('colorplay', 0.86), R('build', 0.14)));
        rig.update(p, dt, pointer);
        freePos.copy(camera.position); freeQ.copy(camera.quaternion);
        const freeFov = camera.fov;
        const pathFov = rig.fit(62);
        if (w < 0.999) {
          camera.position.lerpVectors(pp, freePos, smooth(w));
          camera.quaternion.slerpQuaternions(pathCam.quaternion, freeQ, smooth(w));
          const f = lerp(pathFov, freeFov, w);
          if (Math.abs(camera.fov - f) > 0.01) { camera.fov = f; camera.updateProjectionMatrix(); }
        }
        sky.mesh.position.copy(camera.position);

        /* sole che segue lo sguardo */
        const tgt = la.copy(camera.position).add(V(0, 0, -1).applyQuaternion(camera.quaternion).multiplyScalar(8));
        sun.target.position.copy(tgt);
        sun.position.copy(tgt).addScaledVector(SUN, 40);
        const area = lerp(16, 60, rev);
        if (Math.abs(sun.shadow.camera.right - area) > 0.05) { const c = sun.shadow.camera; c.left = -area; c.right = area; c.top = area; c.bottom = -area; c.updateProjectionMatrix(); }

        /* nebbia: nel tunnel diventa viola profondo, nelle stanze prende il loro colore */
        const inTun = env(p, R('slide', 0.86), R('tunnel', 0.08), R('tunnel', 0.9), R('bridge', 0.05));
        fogCol.copy(skyCol).lerp(deep, inTun);
        let roomMix = 0, roomIdx = -1;
        rooms.forEach((r, i) => { const d = Math.abs(camera.position.x - r.x); if (Math.abs(camera.position.z - 2) < 3 && d < 3.2) { const k = 1 - smooth((d - 1.6) / 1.6); if (k > roomMix) { roomMix = k; roomIdx = i; } } });
        if (roomIdx >= 0) fogCol.lerp(tmpC.set(rooms[roomIdx].c), roomMix);
        scene.fog.color.copy(fogCol);
        scene.fog.near = lerp(lerp(40, 3, inTun), 6, roomMix);
        scene.fog.far = lerp(lerp(lerp(160, 34, inTun), 40, roomMix), 320, rev);
        tunnelLight.intensity = inTun * 14;
        tunnelLight.position.copy(camera.position).add(V(0, 0.6, 0));
        hemi.intensity = 0.7 - inTun * 0.45;
        if (roomIdx !== lastRoom && roomIdx >= 0) { lastRoom = roomIdx; roomLabel.textContent = rooms[roomIdx].name; }

        /* ambiente: nuvole e palle in lieve movimento (microanimazioni, si fermano con reduced-motion) */
        const amb = reducedMotion ? 0 : time;
        clouds.forEach((c, i) => { c.position.x += Math.sin(amb * 0.05 + i) * 0.002; });
        balls.forEach((b, i) => { b.position.y = deckTop + [3.5, 2.4, 4.6][i] + Math.sin(amb * 0.8 + i * 2) * 0.25; });

        /* tunnel: gli anelli ruotano e cambiano colore quando la camera li attraversa */
        if (z3.visible) {
          ringData.forEach((r, i) => {
            const d = r.p.distanceTo(camera.position);
            const near = 1 - smooth((d - 1) / 9);
            q.setFromUnitVectors(V(0, 0, 1), r.t);
            const spin = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), r.base * 6.28 + near * 2.2 + p * 6);
            q.multiply(spin);
            sc.setScalar(1 + near * 0.12);
            mtx.compose(r.p, q, sc);
            rings.setMatrixAt(i, mtx);
            const ci = (i + Math.floor(near * 3)) % ringCols.length;
            tmpC.copy(ringCols[ci]).lerp(ringCols[(ci + 1) % ringCols.length], near);
            rings.setColorAt(i, tmpC);
          });
          rings.instanceMatrix.needsUpdate = true; rings.instanceColor.needsUpdate = true;
        }

        /* ponte: le assi si abbassano sotto la camera */
        if (z4.visible) {
          for (let i = 0; i < NP; i++) {
            const x = lerp(bx0, bx1, i / (NP - 1));
            const dip = Math.exp(-((x - camera.position.x) ** 2) * 0.35) * (Math.abs(camera.position.z - bz) < 2 ? 0.16 : 0);
            const sag = Math.sin((i / (NP - 1)) * Math.PI) * 0.25;
            pv.set(x, by - sag - dip, bz);
            q.identity(); sc.setScalar(1);
            mtx.compose(pv, q, sc);
            planks.setMatrixAt(i, mtx);
          }
          planks.instanceMatrix.needsUpdate = true;
        }

        /* parco: giostra, bilico e palle */
        if (z5.visible) {
          spinner.rotation.y = amb * 0.25 + p * 4 + toys.spin;
          seesaw.rotation.z = Math.sin(amb * 0.7) * 0.12 * (1 - toys.tip) + toys.tip * 0.22;
          bouncers.forEach((b, i) => { b.position.y = 0.55 + Math.abs(Math.sin(amb * 2 + i * 1.3)) * (0.25 + toys.bounce * 1.6); });
        }

        /* moduli: scorrono lungo le piste (prima x, poi z) verso la nuova configurazione */
        if (z6.visible) {
          const l = seg(p, R('modules', 0.25), R('modules', 0.8), (x) => x);
          mods.forEach((m, i) => {
            const s = clamp01((l - i * 0.04) / 0.6);
            const sx = smooth(s / 0.5), sz = smooth((s - 0.5) / 0.5);
            m.position.x = lerp(cellA[i][0], cellB[i][0], sx) * 2.4;
            m.position.z = lerp(cellA[i][1], cellB[i][1], sz) * 2;
            m.rotation.y = sx * Math.PI / 2 * (i % 2 ? 1 : -1);
          });
        }

        /* costruttore: rotazioni al tocco */
        if (z8.visible) builds.forEach((b) => { b.children[0].rotation.y = b.userData.spin; b.children[0].position.y = picker.hovered === b ? 0.18 : 0; });

        /* lettere: salgono dal terreno colonna per colonna e si posano */
        if (z10.visible) {
          const l = seg(p, R('reveal', 0.6), R('final', 0.55), (x) => x);
          word.cells.forEach((c, i) => {
            const order = (c.li * 5 + c.col) / 40;
            const s = smooth((l - order * 0.6) / 0.4);
            pv.set(c.x, 0.4 + c.y + 0.31 + (1 - s) * -4.6 + Math.sin(s * Math.PI) * 0.6, 0);
            sc.setScalar(Math.max(0.001, s));
            q.identity();
            mtx.compose(pv, q, sc);
            blocks.setMatrixAt(i, mtx);
          });
          blocks.instanceMatrix.needsUpdate = true;
          tagline.material.opacity = seg(p, R('final', 0.4), R('final', 0.7));
          confetti.visible = p > R('final', 0.3);
          if (!reducedMotion) confetti.rotation.y = time * 0.03;
        }
      },
    };
  },
});
