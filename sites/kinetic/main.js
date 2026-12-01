// KINETIC — Engineered for movement.
// Regia da campagna sportiva: inquadrature basse da "hero shot", carrelli brevi e decisi, accelerazione nel tunnel,
// una luce di scena che segue ogni stazione. Gli attrezzi si muovono solo come si muovono davvero.
import {
  createExperience, CameraRig, studioEnvironment, typePlane, fontsReady,
  createPicker, roundedBox, seg, env, smooth, clamp01, lerp, zones, idle,
  rubberTexture, brushedTexture, knurlTexture, treadTexture, leatherTexture, concreteTexture, THREE, gsap, isMobile, reducedMotion,
} from './_shared/engine/immersive/index.js';
import { particles } from './_shared/engine/core.js';
import { C, add, shade, barbellStation, cableMachine, bike, rig as makeRig, bench as makeBench, dumbbell } from './js/equipment.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const DISPLAY = '"Big Shoulders Display", Impact, sans-serif';
const MONO = '"Chivo Mono", monospace';

createExperience({
  stage: { fov: 42, near: 0.05, far: 240, clearColor: '#0d0d0e', exposure: 1.05, cameraPosition: [0, 0.9, 12] },
  build: async (ctx) => {
    const { stage, timeline: tl, quality, progress } = ctx;
    const { scene, camera, renderer } = stage;
    await fontsReady([`900 200px ${DISPLAY}`, `italic 900 200px ${DISPLAY}`, `700 60px ${MONO}`]);
    const R = (id, f = 0) => { const [a, b] = tl.range(id); return a + (b - a) * f; };
    const meter = $('[data-meter]');
    let lastM = -1;
    tl.on((p) => { const v = Math.round(p * 100); if (v !== lastM) { lastM = v; meter.textContent = String(v).padStart(3, '0'); } });

    /* ---------------- materiali ---------------- */
    const rub = rubberTexture({ seed: 4 });
    const brushed = brushedTexture({ seed: 6 });
    const knurl = knurlTexture({ cells: 36 }); knurl.map.repeat.set(1, 8); knurl.bumpMap.repeat.set(1, 8);
    const tread = treadTexture({ seed: 2, cells: 8 }); tread.map.repeat.set(3, 3); tread.bumpMap.repeat.set(3, 3); tread.roughnessMap.repeat.set(3, 3);
    const leather = leatherTexture({ seed: 3 }); leather.map.repeat.set(3, 1); leather.bumpMap.repeat.set(3, 1);
    const conc = concreteTexture({ seed: 9, base: '#3a3b3d', dark: '#26272a', pores: 0.05 });
    progress(0.25);
    const M = {
      frame: new THREE.MeshPhysicalMaterial({ color: C.orange, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
      steel: new THREE.MeshStandardMaterial({ color: C.steel, roughness: 0.3, metalness: 1, map: brushed.map }),
      steelDark: new THREE.MeshStandardMaterial({ color: '#4a4c50', roughness: 0.35, metalness: 1 }),
      knurl: new THREE.MeshStandardMaterial({ color: '#c9cdd2', roughness: 0.4, metalness: 1, map: knurl.map, bumpMap: knurl.bumpMap, bumpScale: 2 }),
      rubber: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.92, map: rub.map, bumpMap: rub.bumpMap, bumpScale: 0.6 }),
      rubberGreen: new THREE.MeshStandardMaterial({ color: C.acid, roughness: 0.85, bumpMap: rub.bumpMap, bumpScale: 0.5 }),
      orangeGloss: new THREE.MeshPhysicalMaterial({ color: C.orange, roughness: 0.3, clearcoat: 1 }),
      graphite: new THREE.MeshStandardMaterial({ color: '#232427', roughness: 0.5, metalness: 0.4 }),
      stackPlate: new THREE.MeshStandardMaterial({ color: '#2a2b2e', roughness: 0.45, metalness: 0.7 }),
      cable: new THREE.MeshStandardMaterial({ color: '#111111', roughness: 0.4, metalness: 0.6 }),
      tread: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5, metalness: 0.8, map: tread.map, bumpMap: tread.bumpMap, bumpScale: 3, roughnessMap: tread.roughnessMap }),
      padding: new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.6, map: leather.map, bumpMap: leather.bumpMap, bumpScale: 1.2, sheen: 0.4, sheenColor: new THREE.Color('#888888') }),
      seam: new THREE.MeshStandardMaterial({ color: '#5a5a5a', roughness: 0.8 }),
      black: new THREE.MeshBasicMaterial({ color: '#000000' }),
      glowAcid: new THREE.MeshBasicMaterial({ color: C.acid, transparent: true, opacity: 0, toneMapped: false }),
      glowOrange: new THREE.MeshBasicMaterial({ color: C.orange, transparent: true, opacity: 0, toneMapped: false }),
    };

    /* ---------------- l'arena ---------------- */
    scene.background = new THREE.Color('#0d0d0e');
    scene.fog = new THREE.Fog('#0d0d0e', 8, 70);
    scene.environment = studioEnvironment(renderer, {
      top: '#3a3d44', horizon: '#18191c', bottom: '#0b0b0c',
      panels: [{ pos: [0, 7, 0], size: [10, 1], color: '#ffffff', intensity: 4 }, { pos: [-6, 2, 3], size: [1, 4], color: '#ff7a45', intensity: 2 }, { pos: [6, 2, -3], size: [1, 4], color: '#d6ff9a', intensity: 1.2 }],
    }).texture;
    scene.environmentIntensity = 0.35;
    const hemi = new THREE.HemisphereLight('#5c6270', '#0d0d0e', 0.08);
    scene.add(hemi);
    // luce di scena: un sagomatore con ombre che segue la stazione inquadrata
    const key = new THREE.SpotLight('#fff2e6', 0, 30, 0.42, 0.55, 1.2);
    key.castShadow = quality.shadows;
    key.shadow.mapSize.set(quality.shadowSize, quality.shadowSize);
    key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.camera.near = 1; key.shadow.camera.far = 30;
    renderer.shadowMap.enabled = quality.shadows; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    scene.add(key, key.target);
    const rimO = new THREE.PointLight(C.orange, 0, 12, 1.6); scene.add(rimO);
    // luce di sala: si accende con le file a soffitto (vista d'insieme e finale)
    const hallLight = new THREE.DirectionalLight('#fff4ea', 0); hallLight.position.set(6, 20, 8); hallLight.target.position.set(0, 0, -30); scene.add(hallLight, hallLight.target);
    // intro: l'arena emerge dal buio nei primi secondi, poi decide lo scroll
    const intro = { v: reducedMotion ? 1 : 0 };
    if (!reducedMotion) gsap.to(intro, { v: 1, duration: 2.8, ease: 'power2.inOut', delay: 0.4 });
    const rimG = new THREE.PointLight(C.acid, 0, 10, 1.8); scene.add(rimG);

    const hall = new THREE.Group(); scene.add(hall);
    const floorMap = rub.map.clone(); floorMap.repeat.set(30, 50); floorMap.needsUpdate = true;
    const floorBump = rub.bumpMap.clone(); floorBump.repeat.set(30, 50); floorBump.needsUpdate = true;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(44, 90), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.88, map: floorMap, bumpMap: floorBump, bumpScale: 0.5 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -30); floor.receiveShadow = true; hall.add(floor);
    // fughe delle piastrelle: griglia sottile
    const grid = new THREE.GridHelper(88, 88, '#202124', '#202124'); grid.position.set(0, 0.002, -30); grid.material.transparent = true; grid.material.opacity = 0.6; hall.add(grid);
    const wallM = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, map: conc.map, bumpMap: conc.bumpMap, bumpScale: 0.6 });
    [-22, 22].forEach((x) => { const w = new THREE.Mesh(new THREE.BoxGeometry(0.6, 14, 90), wallM); w.position.set(x, 7, -30); w.receiveShadow = true; hall.add(w); });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(44, 14, 0.6), wallM); backWall.position.set(0, 7, -72); backWall.receiveShadow = true; hall.add(backWall);
    // capriate e file di luci a soffitto (si accendono nel finale)
    const ceilingLights = [];
    const barM = () => new THREE.MeshBasicMaterial({ color: '#2a2b2e', toneMapped: false });
    for (let r = 0; r < 9; r++) {
      const z = 10 - r * 9;
      const beam = new THREE.Mesh(roundedBox(44, 0.5, 0.3, 0.02, 1), M.graphite); beam.position.set(0, 12, z); hall.add(beam);
      const row = [];
      for (let c = -2; c <= 2; c++) { const m = new THREE.Mesh(new THREE.BoxGeometry(5, 0.08, 0.32), barM()); m.position.set(c * 7.5, 11.7, z + 1.4); hall.add(m); row.push(m); }
      ceilingLights.push(row);
    }
    // linee luminose a pavimento: impulsi che corrono verso la struttura
    const lineCv = document.createElement('canvas'); lineCv.width = 16; lineCv.height = 512;
    { const c2 = lineCv.getContext('2d'); const gr = c2.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.75, 'rgba(255,255,255,.35)'); gr.addColorStop(0.97, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c2.fillStyle = gr; c2.fillRect(0, 0, 16, 512); }
    const lineTex = new THREE.CanvasTexture(lineCv); lineTex.wrapT = THREE.RepeatWrapping; lineTex.repeat.set(1, 3);
    const floorLines = [];
    [[-3.2, C.orange], [-1.6, C.white], [1.6, C.white], [3.2, C.acid], [-9, C.orange], [9, C.orange]].forEach(([x, col], i) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 84), new THREE.MeshBasicMaterial({ color: col, map: lineTex.clone(), transparent: true, opacity: 0.95, toneMapped: false, depthWrite: false }));
      m.material.map.repeat.set(1, 3 + i % 3); m.material.map.needsUpdate = true;
      m.rotation.x = -Math.PI / 2; m.position.set(x, 0.004, -30);
      hall.add(m); floorLines.push(m);
    });
    // titolo a pavimento: lettere giganti nella prospettiva radente
    const floorHead = typePlane(['BUILT', 'TO MOVE.'], isMobile ? 6.4 : 9, { font: `italic 900 300px ${DISPLAY}`, color: C.orange, lineHeight: 0.84, letterSpacing: 2 });
    floorHead.rotation.x = -Math.PI / 2; floorHead.position.set(0, 0.006, 1.4);
    // tipografia anamorfica: allungata in profondità, si legge dritta dalla camera radente
    floorHead.scale.y = 3.4;
    hall.add(floorHead);
    progress(0.4);
    await idle();

    /* ---------------- stazioni ---------------- */
    const sA = new THREE.Group(); sA.position.set(0, 0, -6); scene.add(sA);
    const barb = barbellStation(M); sA.add(barb.group);
    const sB = new THREE.Group(); sB.position.set(-8, 0, -16); sB.rotation.y = 0.5; scene.add(sB);
    const cable = cableMachine(M); sB.add(cable.group);
    const precisionTxt = typePlane(['PRECISION', 'UNDER PRESSURE.'], 3.6, { font: `italic 900 220px ${DISPLAY}`, color: C.white, lineHeight: 0.86, align: 'left' });
    precisionTxt.position.set(-1.25, 2.3, -0.9); sB.add(precisionTxt);
    add(sB, roundedBox(4.2, 3.2, 0.06, 0.02, 1), M.graphite, [0.4, 1.9, -1.0]);
    const sC = new THREE.Group(); sC.position.set(7, 0, -22); sC.rotation.y = -0.4; scene.add(sC);
    const bk = bike(M); bk.group.scale.setScalar(1.25); sC.add(bk.group);
    add(sC, roundedBox(2.4, 0.04, 1.6, 0.01, 2), M.rubber, [0.1, 0.02, 0]);
    progress(0.55);
    await idle();

    // tunnel geometrico: telai esagonali, parole sulle pareti, scie
    const sD = new THREE.Group(); scene.add(sD);
    const NT = 26;
    const hexGeo = new THREE.TorusGeometry(3.2, 0.12, 6, 6);
    const hexes = new THREE.InstancedMesh(hexGeo, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4, metalness: 0.6, emissive: '#ff5a1f', emissiveIntensity: 0 }), NT);
    hexes.frustumCulled = false;
    const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1), pv = new THREE.Vector3();
    for (let i = 0; i < NT; i++) { q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), i * 0.12); pv.set(0, 2.6, -28 - i * 0.8); mtx.compose(pv, q, sc); hexes.setMatrixAt(i, mtx); }
    sD.add(hexes);
    const words = ['MOVE', 'PUSH', 'REPEAT', 'FASTER'].map((w, i) => {
      const t = typePlane([w], 3.2, { font: `italic 900 240px ${DISPLAY}`, color: i % 2 ? C.acid : C.white });
      const side = i % 2 ? 1 : -1;
      t.position.set(side * 2.35, 2.4 + (i % 2 ? 0.8 : -0.6), -31 - i * 4.2);
      t.rotation.y = -side * 1.15;
      sD.add(t); return t;
    });
    const streaks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.012, 0.012, 1.6), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.0, toneMapped: false }), 160);
    streaks.frustumCulled = false;
    const streakData = Array.from({ length: 160 }, (_, i) => ({ a: Math.random() * Math.PI * 2, r: 1.6 + Math.random() * 1.4, z: Math.random() }));
    sD.add(streaks);
    progress(0.65);

    // rig funzionale
    const sE = new THREE.Group(); sE.position.set(-6, 0, -54); sE.rotation.y = 0.35; scene.add(sE);
    const fr = makeRig(M); sE.add(fr.group);
    add(sE, roundedBox(4.6, 0.03, 3.6, 0.01, 2), M.tread, [0, 0.015, 0.4]);
    // stazione materiali / configuratore: panca, manubri, pedana
    const sF = new THREE.Group(); sF.position.set(6, 0, -58); sF.rotation.y = -0.3; scene.add(sF);
    const bn = makeBench(M); sF.add(bn.group);
    add(sF, roundedBox(2.6, 0.04, 2.2, 0.01, 2), M.tread, [0, 0.02, 0]);
    const db = [0, 1, 2].map((i) => { const d = dumbbell(M, 0.06 + i * 0.012); d.position.set(-0.5 + i * 0.5, 0.08 + i * 0.012, 0.8); sF.add(d); return d; });
    const plateStack = new THREE.Group();
    [0, 1, 2].forEach((i) => add(plateStack, new THREE.CylinderGeometry(0.225 - i * 0.03, 0.225 - i * 0.03, 0.07, 64), M.rubber, [0, 0.035 + i * 0.075, 0]));
    plateStack.position.set(0.9, 0, -0.6); sF.add(plateStack);
    progress(0.75);

    // parete finale: insegna monumentale
    const sG = new THREE.Group(); scene.add(sG);
    const sign = typePlane(['KINETIC.'], isMobile ? 9 : 26, { font: `italic 900 400px ${DISPLAY}`, color: '#ffffff', letterSpacing: 4 });
    sign.position.set(0, 6.6, -71.6); sign.material.color.setRGB(0.12, 0.12, 0.13); sG.add(sign);
    const sub = typePlane(['MOVEMENT IS EVERYTHING.'], isMobile ? 8 : 16, { font: `700 120px ${MONO}`, color: '#ffffff', letterSpacing: 18 });
    sub.position.set(0, isMobile ? 4.6 : 2.6, -71.6); sub.material.color.setRGB(0.1, 0.1, 0.1); sG.add(sub);
    const dust = particles({ count: Math.round(900 * quality.particles), spread: [30, 10, 70], size: 0.03, color: '#ffd9c2', opacity: 0.35 });
    dust.position.set(0, 5, -30); scene.add(dust);
    progress(0.85);

    /* ---------------- zone ---------------- */
    const zoneFn = zones([
      { group: sA, from: 0, to: R('endurance', 0.4) },
      { group: sB, from: R('strength', 0.4), to: R('performance', 0.3) },
      { group: sC, from: R('precision', 0.3), to: R('performance', 0.4) },
      { group: sD, from: R('endurance', 0.5), to: R('functional', 0.4) },
      { group: sE, from: R('performance', 0.6), to: R('material', 0.2) },
      { group: sF, from: R('functional', 0.5), to: 1.01 },
    ]);
    const allSt = [sA, sB, sC, sE, sF];

    /* ---------------- camera ---------------- */
    const K = (id, f, pos, target, o = {}) => ({ p: R(id, f), pos, target, fov: o.fov ?? 42, hold: o.hold, m: o.m, roll: o.roll });
    const rig = new CameraRig(camera, [
      K('arena', 0, [0, 1.9, 14.5], [0, 0.2, -12], { hold: true, fov: 46, m: { pos: [0, 3.4, 11.5] } }),
      K('arena', 1, [0.4, 0.8, 1.6], [0, 1.2, -6], { fov: 40, m: { pos: [0.4, 1.0, 3.4] } }),
      K('strength', 0.3, [1.7, 1.15, -3.9], [0.6, 1.25, -6], { hold: true, fov: 36, m: { pos: [1.9, 1.3, -2.8] } }),
      K('strength', 0.72, [-1.55, 1.2, -4.3], [-0.6, 1.3, -6], { hold: true, fov: 36, m: { pos: [-1.9, 1.4, -3.0] } }),
      K('strength', 1, [-3.2, 1.6, -9.4], [-7.6, 1.6, -15.6], { fov: 40 }),
      K('precision', 0.35, [-5.3, 1.5, -12.9], [-7.9, 1.6, -15.9], { hold: true, fov: 38, m: { pos: [-4.6, 1.7, -11.6] } }),
      K('precision', 0.9, [-5.9, 2.5, -13.2], [-8.1, 1.7, -16.2], { hold: true, fov: 38, m: { pos: [-5.0, 2.8, -11.8] } }),
      K('endurance', 0.3, [4.6, 0.75, -19.6], [7, 0.75, -22], { hold: true, fov: 36, m: { pos: [4.0, 1.0, -18.4] } }),
      K('endurance', 0.82, [9.2, 1.25, -20.1], [7, 0.8, -22], { hold: true, fov: 36, m: { pos: [9.8, 1.5, -18.8] } }),
      K('performance', 0.05, [1.6, 2.2, -25.4], [0, 2.4, -32], { fov: 52 }),
      K('performance', 0.2, [0, 2.5, -28.5], [0, 2.5, -40], { fov: 60 }),
      K('performance', 0.85, [0, 2.6, -46], [0, 2.4, -56], { fov: 66 }),
      K('performance', 1, [-1.2, 2.2, -48.4], [-6, 1.6, -54], { fov: 44 }),
      K('functional', 0.4, [-2.2, 1.7, -50.4], [-6, 1.5, -54.2], { hold: true, fov: 40, m: { pos: [-1.4, 2.2, -48.8] } }),
      K('functional', 0.9, [-3.2, 2.9, -50.8], [-6, 1.4, -54.4], { hold: true, fov: 40, m: { pos: [-2.4, 3.4, -49] } }),
      K('material', 0.12, [5.6, 0.95, -56.8], [6.05, 0.4, -58.2], { fov: 30, hold: true }),
      K('material', 0.3, [5.4, 1.75, -57.2], [5.9, 1.45, -58.1], { fov: 30, hold: true }),
      K('material', 0.5, [6.3, 0.45, -57.0], [6.45, 0.2, -57.6], { fov: 30, hold: true }),
      K('material', 0.7, [7.4, 0.35, -57.4], [7.0, 0.08, -58.2], { fov: 30, hold: true }),
      K('material', 0.88, [5.6, 0.85, -57.3], [5.9, 0.5, -58.0], { fov: 30, hold: true }),
      K('custom', 0.2, [8.6, 1.5, -55.4], [6, 0.5, -58], { fov: 36, hold: true, m: { pos: [9.6, 2.6, -54], target: [6, 0.2, -58] } }),
      K('custom', 0.85, [8.2, 1.4, -55.0], [6, 0.5, -58], { fov: 36, hold: true, m: { pos: [9.2, 2.6, -53.6], target: [6, 0.2, -58] } }),
      K('space', 0.6, [15, 9.2, 4], [0, 0.5, -30], { fov: 50, m: { pos: [10, 10.5, 10] } }),
      K('space', 1, [-13, 9.4, -8], [0, 0.5, -40], { fov: 50, m: { pos: [-8, 10.5, 2] } }),
      K('final', 0.5, [0, 5, -40], [0, 5.4, -72], { fov: 46, m: { pos: [0, 5, -50] } }),
      K('final', 1, [0, 2.6, -50], [0, 5.6, -72], { fov: 46, m: { pos: [0, 3.4, -57] } }),
    ], { parallax: [0.22, 0.12], parallaxTarget: 0.3, maxFov: 82, mobileShift: 0.1, fitAmount: 0.55 });

    /* ---------------- interazioni ---------------- */
    const FR = { orange: C.orange, acid: C.acid, graphite: '#2a2b2e', white: C.white };
    const PAD = { black: '#151516', grey: '#6d6e70', orange: '#ff6a2c' };
    const METAL = { satin: { c: C.steel, r: 0.3 }, black: { c: '#2b2c2f', r: 0.22 } };
    const tweenColor = (mat, hex) => { const c = new THREE.Color(hex); gsap.to(mat.color, { r: c.r, g: c.g, b: c.b, duration: reducedMotion ? 0.01 : 0.7, ease: 'power2.inOut' }); };
    const press = (attr, v) => $$(`[data-${attr}]`).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset[attr] === v)));
    $$('[data-frame]').forEach((b) => b.addEventListener('click', () => { tweenColor(M.frame, FR[b.dataset.frame]); press('frame', b.dataset.frame); }));
    $$('[data-pad]').forEach((b) => b.addEventListener('click', () => { tweenColor(M.padding, PAD[b.dataset.pad]); press('pad', b.dataset.pad); }));
    $$('[data-metal]').forEach((b) => b.addEventListener('click', () => { const m = METAL[b.dataset.metal]; tweenColor(M.steel, m.c); tweenColor(M.knurl, m.c); gsap.to(M.steel, { roughness: m.r, duration: 0.6 }); press('metal', b.dataset.metal); }));
    tweenColor(M.padding, PAD.black);
    $('[data-replay]').addEventListener('click', () => { tl.seek(0); setTimeout(() => ctx.demo.play(), 60); });
    // evidenziazione dei componenti al passaggio (mouse) e al tocco
    const hl = new THREE.MeshBasicMaterial({ color: C.acid, wireframe: true, transparent: true, opacity: 0.0, toneMapped: false });
    let hlMesh = null;
    const picker = createPicker(stage, {
      enabled: () => ['custom', 'material', 'strength', 'precision', 'endurance'].includes(tl.active.id),
      onHover: (o) => { if (hlMesh) { hlMesh.parent.remove(hlMesh); hlMesh = null; } if (o) { const m = o.isMesh ? o : null; if (m) { hlMesh = new THREE.Mesh(m.geometry, hl); hlMesh.scale.setScalar(1.02); m.add(hlMesh); hl.opacity = 0.6; } } },
      onPick: (o) => { if (o === pickBike) gsap.to(boost, { v: boost.v + Math.PI * 4, duration: 2, ease: 'power3.out' }); if (o === pickCable) gsap.fromTo(boost, { c: 0.5 }, { c: 0, duration: 1.6, ease: 'power2.inOut' }); },
    });
    const boost = { v: 0, c: 0 };
    const pickBike = bk.group, pickCable = cable.handle;
    picker.add(pickBike, pickCable);
    bn.group.traverse((o) => { if (o.isMesh && o.material !== M.seam) picker.add(o); });
    const matLis = $$('[data-list="mat"] li');
    const focus = new THREE.Vector3(), tmp = new THREE.Vector3();
    progress(1);

    return {
      update(p, time, dt, pointer) {
        zoneFn(p);
        if (p > R('custom', 0.9) && p < R('final', 0.15)) sD.visible = true;
        const reveal = seg(p, R('custom', 0.9), R('space', 0.2));
        if (reveal > 0) allSt.forEach((g) => { g.visible = true; });
        rig.update(p, dt, pointer);
        const amb = reducedMotion ? 0 : time;

        /* luce di scena: segue il punto osservato da dietro le spalle della camera */
        focus.copy(rig.target);
        tmp.subVectors(camera.position, focus).setY(0).normalize();
        key.position.copy(focus).addScaledVector(tmp, -2.5).add(new THREE.Vector3(1.2, 6.5, 0)).addScaledVector(tmp, 4.5);
        key.target.position.copy(focus);
        const emerge = Math.max(intro.v * 0.75, seg(p, 0, R('arena', 0.6)));
        key.intensity = lerp(30, 220, emerge) * (1 - seg(p, R('final', 0.6), R('final', 1)) * 0.6);
        rimO.position.copy(focus).add(new THREE.Vector3(-2.5, 1.5, -1.5)); rimO.intensity = 10 + emerge * 25;
        rimG.position.copy(focus).add(new THREE.Vector3(2.5, 1, -2)); rimG.intensity = 6 + emerge * 12;
        floorLines.forEach((l, i) => { l.material.map.offset.y = (p * 14 + amb * 0.15 * (i % 2 ? 1 : 0.7)) % 1; });
        floorHead.material.opacity = 0.35 + emerge * 0.6;

        /* 2 · i dischi: dal piolo salgono in asse col manicotto, poi scorrono fino alla battuta; per ultimi i fermi */
        if (sA.visible) {
          barb.plates.forEach((pl) => {
            const { start, target, k, s } = pl.userData;
            const order = k * 0.22;
            const a = seg(p, R('strength', 0.05 + order * 0.6), R('strength', 0.18 + order * 0.6));
            const b = seg(p, R('strength', 0.18 + order * 0.6), R('strength', 0.34 + order * 0.6));
            const sleeveOut = new THREE.Vector3(s * 1.35, target.y, target.z);
            if (b <= 0) pl.position.lerpVectors(start, sleeveOut, a);
            else pl.position.lerpVectors(sleeveOut, target, b);
            pl.rotation.x = a * Math.PI * 2 * (1 - b);
          });
          barb.collars.forEach((c) => { const t = seg(p, R('strength', 0.7), R('strength', 0.88)); c.position.set(c.userData.s * lerp(1.45, Math.abs(c.userData.target.x), t), 1.33, 0.05); });
        }

        /* 3 · cavi: due ripetizioni complete nella battuta, la maniglia guida tutto il sistema */
        if (sB.visible) {
          const l = tl.local('precision');
          const d = (0.5 - 0.5 * Math.cos(l * Math.PI * 4)) * 0.62 * seg(l, 0.05, 0.2) + boost.c;
          cable.set(d);
          M.glowAcid.opacity = env(p, R('precision', 0.05), R('precision', 0.2), R('endurance', 0.85), R('performance', 0.05)) * 0.9;
          precisionTxt.material.opacity = seg(l, 0.1, 0.35);
        }

        /* 4 · cyclette: l'angolo del pedale è lo scroll, il volano gira 3,2 volte più veloce */
        if (sC.visible) {
          const th = seg(p, R('precision', 0.8), R('endurance', 1), (x) => x) * Math.PI * 2 * 4 + boost.v + amb * 0.0;
          bk.set(th);
          M.glowOrange.opacity = env(p, R('endurance', 0.1), R('endurance', 0.3), R('endurance', 0.9), R('performance', 0.1));
        }

        /* 5 · tunnel: velocità, colore che passa dal nero all'arancio, scie */
        const tun = env(p, R('performance', 0.1), R('performance', 0.3), R('performance', 0.8), R('performance', 0.98));
        const orange = seg(p, R('performance', 0.25), R('performance', 0.7)) * (1 - seg(p, R('performance', 0.85), R('functional', 0.1)));
        scene.background.setRGB(lerp(0.004, 1, orange), lerp(0.004, 0.25, orange), lerp(0.005, 0.07, orange), THREE.SRGBColorSpace);
        scene.fog.color.copy(scene.background);
        scene.fog.near = lerp(8, 2, tun); scene.fog.far = lerp(70, 26, tun);
        document.body.dataset.tunnel = orange > 0.5 ? 'orange' : '';
        if (sD.visible) {
          const camZ = camera.position.z;
          for (let i = 0; i < NT; i++) {
            const z = -28 - i * 0.8;
            const near = Math.exp(-((z - camZ) ** 2) * 0.05);
            q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), i * 0.12 + p * 6 + near * 0.6);
            sc.setScalar(1 - near * 0.08);
            pv.set(0, 2.6, z); mtx.compose(pv, q, sc); hexes.setMatrixAt(i, mtx);
          }
          hexes.instanceMatrix.needsUpdate = true;
          hexes.material.emissiveIntensity = tun * (1 - orange) * 1.5;
          hexes.material.color.setRGB(lerp(1, 0.1, orange), lerp(1, 0.1, orange), lerp(1, 0.1, orange));
          streaks.material.opacity = tun * 0.7;
          streakData.forEach((s, i) => {
            const z = camZ - 2 - ((s.z * 20 + p * 260) % 20);
            pv.set(Math.cos(s.a) * s.r, 2.6 + Math.sin(s.a) * s.r, z);
            q.identity(); sc.set(1, 1, 1 + tun * 3);
            mtx.compose(pv, q, sc); streaks.setMatrixAt(i, mtx);
          });
          streaks.instanceMatrix.needsUpdate = true;
          words.forEach((w, i) => { const d = Math.abs(w.position.z - camZ); w.material.opacity = 1 - smooth((d - 3) / 6); w.scale.setScalar(1 + (1 - smooth(d / 6)) * 0.25); });
        }

        /* 6 · rig: le regolazioni si spostano sui binari */
        if (sE.visible) fr.set(seg(p, R('functional', 0.1), R('functional', 0.9), (x) => x));

        /* 7 · materiali: cinque soste macro */
        if (sF.visible) {
          const l = tl.local('material');
          const idx = l < 0.21 ? 0 : l < 0.4 ? 1 : l < 0.6 ? 2 : l < 0.79 ? 3 : 4;
          if (tl.active.id === 'material') matLis.forEach((li, k) => li.classList.toggle('is-active', k === idx));
          db.forEach((d, i) => { d.rotation.y = i * 0.2; });
        }

        /* 9-10 · tutta la palestra in movimento; le luci si accendono fila per fila */
        if (reveal > 0) {
          cable.set((0.5 - 0.5 * Math.cos(amb * 1.6)) * 0.5 * reveal);
          bk.set(amb * 3 + p * 30);
          fr.set(0.5 + Math.sin(amb * 0.4) * 0.5);
        }
        const lightsOn = Math.max(seg(p, R('space', 0.05), R('space', 0.6)) * 0.8, seg(p, R('final', 0.05), R('final', 0.85), (x) => x));
        ceilingLights.forEach((row, r) => {
          const on = smooth((lightsOn - r * 0.08) / 0.2);
          row.forEach((m) => m.material.color.setRGB(lerp(0.16, 1.4, on), lerp(0.16, 1.32, on), lerp(0.17, 1.2, on)));
        });
        hemi.intensity = lerp(0.08, 1.4, lightsOn);
        hallLight.intensity = lightsOn * 2.6;
        key.angle = lerp(0.42, 0.9, seg(p, R('custom', 0.9), R('space', 0.3)) * (1 - seg(p, R('final', 0), R('final', 0.4))));
        scene.environmentIntensity = lerp(0.35, 1.0, lightsOn);
        const signOn = seg(p, R('final', 0.4), R('final', 0.75));
        sign.material.color.setRGB(lerp(0.12, 1.6, signOn), lerp(0.12, 0.55, signOn), lerp(0.13, 0.2, signOn));
        sub.material.color.setRGB(lerp(0.1, 1.2, signOn), lerp(0.1, 1.2, signOn), lerp(0.1, 1.2, signOn));
        camera.position.y += Math.sin(amb * 13) * 0.004 * tun;
        if (!reducedMotion) dust.rotation.y = time * 0.004;
      },
    };
  },
});
