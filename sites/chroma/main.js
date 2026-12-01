// CHROMA — Color changes everything.
// Regia: una passeggiata in galleria a fov ampio, a passo costante, dentro nove sale senza soffitto.
// Il colore non sfuma mai: avanza come una vernice, dal pavimento alle pareti, seguendo la geometria.
import {
  createExperience, CameraRig, studioEnvironment, shadowLight, kelvin, typePlane, fontsReady, gradientSky,
  createPicker, roundedBox, seg, env, smooth, clamp01, lerp, zones, idle,
  concreteTexture, woodTexture, fabricTexture, THREE, gsap, isMobile, reducedMotion,
} from './_shared/engine/immersive/index.js';
import { particles } from './_shared/engine/core.js';
import { PAL, ORDER, front, paintMaterial, setPaint, repaint } from './js/paint.js';
import { wallZ, wallX, floor, stair, column, curvedWall, block, mesh, stencilTexture } from './js/architecture.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const SERIF = '"Instrument Serif", Georgia, serif';
const SANS = '"Manrope", system-ui, sans-serif';

// ruota cromatica del logo: sei archi
$$('.wheel__arcs').forEach((g) => {
  const cols = ['#c8553d', '#d9a21b', '#9caf88', '#1f3fa8', '#f08a7e', '#f4eee4'];
  g.innerHTML = cols.map((c, i) => {
    const a0 = (i / 6) * Math.PI * 2 + 0.06, a1 = ((i + 1) / 6) * Math.PI * 2 - 0.06;
    const p = (a) => `${(Math.cos(a) * 9).toFixed(2)} ${(Math.sin(a) * 9).toFixed(2)}`;
    return `<path d="M${p(a0)} A9 9 0 0 1 ${p(a1)}" stroke="${c}"${c === '#f4eee4' ? ' stroke-opacity=".5"' : ''}/>`;
  }).join('');
});

createExperience({
  stage: { fov: 50, near: 0.1, far: 420, clearColor: '#f4eee4', exposure: 1.0, cameraPosition: [0.6, 1.9, -1] },
  build: async (ctx) => {
    const { stage, timeline: tl, quality, progress } = ctx;
    const { scene, camera, renderer } = stage;
    await fontsReady([`400 200px ${SERIF}`, `italic 400 200px ${SERIF}`, `700 80px ${SANS}`]);
    const R = (id, f = 0) => { const [a, b] = tl.range(id); return a + (b - a) * f; };
    const spec = $('[data-spectrum]');
    tl.on((p) => { spec.style.transform = `scaleY(${p.toFixed(3)})`; });

    /* ---------------- cielo, luce, ambiente ---------------- */
    const sky = gradientSky({ top: '#b9cde0', middle: '#f6efe4', bottom: '#efe6d8', radius: 380 });
    scene.add(sky.mesh);
    scene.fog = new THREE.Fog('#f2ebe0', 28, 120);
    const envMap = studioEnvironment(renderer, {
      top: '#dfe8f2', horizon: '#f4eee4', bottom: '#cbbfae',
      panels: [{ pos: [-8, 9, 2], size: [8, 5], color: '#fff3e0', intensity: 3 }, { pos: [6, 4, -6], size: [4, 6], color: '#eef3ff', intensity: 1.2 }],
    });
    scene.environment = envMap.texture;
    const hemi = new THREE.HemisphereLight('#f4f6ff', '#c9b9a4', 0.45);
    scene.environmentIntensity = 0.7;
    scene.add(hemi);
    const sun = new THREE.DirectionalLight('#fff1dc', 3.6);
    shadowLight(renderer, sun, { size: quality.shadowSize, area: 13, far: 70, radius: 4, bias: -0.0005, normalBias: 0.03 });
    scene.add(sun, sun.target);
    if (!quality.shadows) renderer.shadowMap.enabled = false;
    const SUN_DIR = new THREE.Vector3(-1, 1.35, 0.28).normalize();
    progress(0.15);

    const H = 7;
    const conc = concreteTexture({ seed: 3, base: '#d4cfc6', dark: '#a9a39a' });
    const stucco = concreteTexture({ seed: 21, base: '#cfcac2', dark: '#9b958c', pores: 0.1 });

    /* ---------------- sala 1 · il mondo bianco → terracotta ---------------- */
    const A = new THREE.Group(); scene.add(A);
    const frA = front([1.2, 0, -10.5], 0);
    const mA = {
      floor: paintMaterial({ color: '#ebe4d8', roughness: 0.78, fr: frA, climb: 0.7 }),
      wall: paintMaterial({ color: PAL.bianco.wall, roughness: 0.88, fr: frA, climb: 0.7, bumpMap: stucco.bumpMap, bumpScale: 0.4 }),
      stone: paintMaterial({ color: '#f1ebe1', roughness: 0.7, fr: frA, climb: 0.7 }),
    };
    const colM = new THREE.MeshStandardMaterial({ color: '#f6f1e9', roughness: 0.6 });
    floor(A, { z: -10, w: 16, d: 20.4, mat: mA.floor });
    wallX(A, { x: -8, z: -10, len: 20.4, h: H, t: 0.6, mat: mA.wall, holes: [-4, -10, -16].map((zw) => ({ type: 'arch', x: -10 - zw, w: 2.4, h: 5 })) });
    wallX(A, { x: 8, z: -10, len: 20.4, h: H, t: 0.6, mat: mA.wall, holes: [{ type: 'rect', x: 4, y: 4.6, w: 3, h: 1.6 }] });
    wallZ(A, { x: 0, z: -20, len: 16.6, h: 9, t: 0.6, mat: mA.wall, holes: [{ type: 'arch', x: 1.5, w: 4.6, h: 7.2 }, { type: 'circle', x: 5.4, y: 7.3, r: 0.95 }] });
    stair(A, { x: 5.6, z: -6.2, steps: 12, w: 3, rise: 0.36, run: 0.55, mat: mA.stone, dir: -1 });
    block(A, { x: 5.6, y: 4.32 / 2, z: -13.4, w: 3, h: 4.32, d: 1.4, mat: mA.stone });
    curvedWall(A, { x: -3.6, z: -13.2, r: 2.3, h: 4.6, t: 0.32, a0: 0, a1: Math.PI, mat: mA.wall });
    column(A, { x: 2.3, z: -4.2, h: 6.2, r: 0.38, mat: colM });
    column(A, { x: 2.3, z: -10.4, h: 6.2, r: 0.38, mat: colM });
    block(A, { x: -3.6, z: -13.2, w: 1.2, h: 0.9, d: 1.2, r: 0.06, mat: mA.stone });
    const sphereA = mesh(new THREE.SphereGeometry(0.55, 48, 32), colM, { pos: [-3.6, 1.45, -13.2] });
    A.add(sphereA);
    const headA = typePlane(['Everything starts', 'with color.'], 5.6, { font: `400 210px ${SERIF}`, color: '#2b2520', align: 'left', lineHeight: 0.98, lit: true });
    headA.position.set(-4.2, 6.15, -19.68);
    A.add(headA);
    const groupA = [{ mat: mA.floor, role: 'floor' }, { mat: mA.wall, role: 'wall' }, { mat: mA.stone, role: 'floor' }];
    progress(0.25);
    await idle();

    /* ---------------- sala 2 · blu cobalto, il testo è architettura ---------------- */
    const B = new THREE.Group(); scene.add(B);
    const frB = front([0, 0, -28], 99);
    const mB = {
      floor: paintMaterial({ color: PAL.cobalto.floor, roughness: 0.12, physical: true, clearcoat: 1, clearcoatRoughness: 0.06, fr: frB, envMapIntensity: 1.4 }),
      wall: paintMaterial({ color: PAL.cobalto.wall, roughness: 0.92, fr: frB }),
      gloss: paintMaterial({ color: '#2347b8', roughness: 0.08, physical: true, clearcoat: 1, fr: frB, envMapIntensity: 1.6 }),
    };
    floor(B, { z: -28, w: 12.4, d: 16, mat: mB.floor });
    wallX(B, { x: -6, z: -28, len: 16, h: H + 0.5, t: 0.5, mat: mB.wall, holes: [{ type: 'rect', x: 0, y: 1.2, w: 13, h: 5.4 }] });
    wallX(B, { x: 6, z: -28, len: 16, h: H + 0.5, t: 0.5, mat: mB.wall });
    // schermo traforato: le lettere sono aperture, il sole le proietta sul pavimento lucido
    const stencil = stencilTexture(['COLOR', 'IS SPACE.'], { font: `400 470px ${SERIF}`, w: 4096, h: 1700, lineHeight: 0.92 });
    const screenMat = paintMaterial({ color: PAL.cobalto.wall, roughness: 0.9, fr: frB, alphaMap: stencil, alphaTest: 0.5, side: THREE.DoubleSide });
    const screen = mesh(new THREE.PlaneGeometry(13, 5.4), screenMat, { pos: [-5.95, 3.9, -28], rot: [0, Math.PI / 2, 0] });
    screen.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaMap: stencil, alphaTest: 0.5, side: THREE.DoubleSide });
    B.add(screen);
    B.add(mesh(new THREE.SphereGeometry(1.15, 64, 40), mB.gloss, { pos: [3.4, 0.25, -27.5] }));
    [[0, 0.5], [1, 1.1], [2, 1.7]].forEach(([i, h]) => block(B, { x: 4.1, z: -31.6 - i * 1.15, w: 1.1, h, d: 1.1, r: 0.04, mat: i % 2 ? mB.gloss : mB.wall }));
    block(B, { x: -3.6, z: -33.6, w: 1.6, h: 3.2, d: 0.5, r: 0.04, mat: mB.gloss, rot: 0.3 });
    progress(0.35);
    await idle();

    /* ---------------- sala 3 · laboratorio delle finiture ---------------- */
    const C3 = new THREE.Group(); scene.add(C3);
    const sage = '#8fa37b';
    const labWall = new THREE.MeshStandardMaterial({ color: '#ece6dc', roughness: 0.9 });
    floor(C3, { z: -41, w: 12.4, d: 10, mat: new THREE.MeshStandardMaterial({ color: '#d9d2c6', roughness: 0.85, map: conc.map, bumpMap: conc.bumpMap, bumpScale: 0.3 }) });
    wallX(C3, { x: -6, z: -41, len: 10, h: H + 0.5, t: 0.5, mat: labWall });
    wallX(C3, { x: 6, z: -41, len: 10, h: H + 0.5, t: 0.5, mat: labWall });
    const finishMats = [
      new THREE.MeshStandardMaterial({ color: sage, roughness: 0.97 }),
      new THREE.MeshStandardMaterial({ color: sage, roughness: 0.42, envMapIntensity: 1.3 }),
      new THREE.MeshPhysicalMaterial({ color: sage, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.8 }),
      new THREE.MeshStandardMaterial({ color: sage, roughness: 0.86, bumpMap: stucco.bumpMap, bumpScale: 3.5 }),
      new THREE.MeshStandardMaterial({ color: '#a3b092', roughness: 0.82, map: conc.map, bumpMap: conc.bumpMap, bumpScale: 1.6 }),
    ];
    const panelFront = new THREE.MeshStandardMaterial({ color: '#f2ede4', roughness: 0.85 });
    const panels = [];
    for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) {
      const g = new THREE.Group();
      g.position.set(-4.6 + i * 2.3, 1.58 + r * 3.18, -46);
      const m = mesh(roundedBox(2.22, 3.1, 0.22, 0.03, 2), [panelFront, panelFront, panelFront, panelFront, panelFront, finishMats[i]]);
      g.add(m);
      g.userData = { i, r, user: { v: 0 } };
      C3.add(g);
      panels.push(g);
    }
    // frame della parete
    block(C3, { x: 0, y: 6.45 + 0.4, z: -46, w: 12.4, h: 0.8, d: 0.5, r: 0.03, mat: labWall });
    const rake = new THREE.SpotLight('#fff4e4', 0, 26, 0.5, 0.6, 1.2);
    rake.position.set(-7, 5.5, -44.2);
    rake.target.position.set(6, 2.2, -46.3);
    C3.add(rake, rake.target);
    progress(0.45);
    await idle();

    /* ---------------- sala 4 · il soggiorno caldo ---------------- */
    const D = new THREE.Group(); scene.add(D);
    const wood = woodTexture({ seed: 4, light: '#e2d2bd', dark: '#bfa588', rings: 30 });
    wood.map.repeat.set(0.25, 0.25); wood.bumpMap.repeat.set(0.25, 0.25);
    const fab = fabricTexture({ seed: 5, base: '#f2f2f2' });
    fab.map.repeat.set(3, 3); fab.bumpMap.repeat.set(3, 3);
    const items = [];
    const warmPiece = (key, base, warm, opts = {}) => {
      const fr = front([0, 0, -53], 0);
      const m = paintMaterial({ color: base, fr, ...opts });
      items.push({ key, mat: m, fr, base, warm, order: items.length });
      return m;
    };
    const dWall = warmPiece('wall', '#efe9df', '#e9b48a', { roughness: 0.9, climb: 0.9 });
    const dFloor = warmPiece('floor', '#ffffff', '#dfae7e', { roughness: 0.55, map: wood.map, bumpMap: wood.bumpMap, bumpScale: 0.3 });
    const dRug = warmPiece('rug', '#e8e3dc', '#f08a7e', { roughness: 1, map: fab.map, bumpMap: fab.bumpMap, bumpScale: 0.6 });
    const dSofa = warmPiece('sofa', '#e6e1da', '#d9a21b', { roughness: 0.95, map: fab.map, bumpMap: fab.bumpMap, bumpScale: 0.5 });
    const dChair = warmPiece('chair', '#e9e4dd', '#c8553d', { roughness: 0.9, map: fab.map, bumpMap: fab.bumpMap, bumpScale: 0.5 });
    const dTable = warmPiece('table', '#dcd6ce', '#8a4630', { roughness: 0.35, physical: true, clearcoat: 0.5 });
    const dLamp = warmPiece('lamp', '#f1ede6', '#f2c27a', { roughness: 0.7, side: THREE.DoubleSide });
    floor(D, { z: -53, w: 12.4, d: 14, mat: dFloor });
    wallX(D, { x: -6, z: -53, len: 14, h: H, t: 0.5, mat: dWall });
    wallX(D, { x: 6, z: -53, len: 14, h: H, t: 0.5, mat: dWall, holes: [{ type: 'rect', x: 1, y: 0.7, w: 7, h: 3.8 }] });
    wallZ(D, { x: 0, z: -60, len: 12.4, h: H, t: 0.5, mat: dWall, holes: [{ type: 'arch', x: 0, w: 3.2, h: 4.8 }] });
    // finestra: telaio sottile e montanti
    const frameM = new THREE.MeshStandardMaterial({ color: '#2b2520', roughness: 0.4, metalness: 0.6 });
    [[-0.95, 0], [1, 0], [2.95, 0]].forEach(([dz]) => D.add(mesh(roundedBox(0.08, 3.8, 0.06, 0.02, 1), frameM, { pos: [5.85, 2.6, -53 - dz] })));
    D.add(mesh(roundedBox(0.08, 0.06, 7, 0.02, 1), frameM, { pos: [5.85, 3.3, -54] }));
    // tappeto, divano, poltrona, tavolino, lampada, mensole, quadro
    D.add(mesh(roundedBox(4.2, 0.03, 3.0, 0.015, 2), dRug, { pos: [-0.3, 0.015, -53.6], cast: false }));
    const sofa = new THREE.Group();
    sofa.add(mesh(roundedBox(3.4, 0.42, 1.05, 0.12, 3), dSofa, { pos: [0, 0.29, 0] }));
    sofa.add(mesh(roundedBox(3.4, 0.7, 0.3, 0.13, 3), dSofa, { pos: [0, 0.75, -0.42] }));
    [-1.62, 1.62].forEach((x) => sofa.add(mesh(roundedBox(0.28, 0.62, 1.05, 0.12, 3), dSofa, { pos: [x, 0.42, 0] })));
    [-0.78, 0.78].forEach((x) => sofa.add(mesh(roundedBox(1.5, 0.2, 0.86, 0.09, 3), dSofa, { pos: [x, 0.6, 0.06] })));
    [-1.38, 1.38].forEach((x) => sofa.add(mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.12, 12), frameM, { pos: [x, 0.04, 0.4] })));
    sofa.position.set(-3.6, 0, -53.6); sofa.rotation.y = Math.PI / 2;
    D.add(sofa);
    const chair = new THREE.Group();
    chair.add(mesh(roundedBox(1.0, 0.42, 0.95, 0.14, 3), dChair, { pos: [0, 0.32, 0] }));
    chair.add(mesh(roundedBox(1.0, 0.62, 0.26, 0.12, 3), dChair, { pos: [0, 0.72, -0.36], rot: [-0.12, 0, 0] }));
    chair.position.set(2.4, 0, -55.6); chair.rotation.y = -Math.PI / 2 - 0.5;
    D.add(chair);
    D.add(mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.06, 64), dTable, { pos: [-0.6, 0.44, -53.6] }));
    D.add(mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.42, 40), dTable, { pos: [-0.6, 0.21, -53.6] }));
    const vase = mesh(new THREE.LatheGeometry([0, 0.09, 0.13, 0.12, 0.07, 0.08].map((r, i) => new THREE.Vector2(r || 0.001, i * 0.07)), 40), colM, { pos: [-0.45, 0.47, -53.7] });
    D.add(vase);
    const lamp = new THREE.Group();
    lamp.add(mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.03, 32), frameM, { pos: [0, 0.015, 0] }));
    lamp.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.55, 8), frameM, { pos: [0, 0.8, 0] }));
    lamp.add(mesh(new THREE.CylinderGeometry(0.2, 0.36, 0.42, 48, 1, true), dLamp, { pos: [0, 1.66, 0] }));
    lamp.position.set(-3.8, 0, -56.4);
    D.add(lamp);
    const lampLight = new THREE.PointLight('#ffb468', 0, 8, 1.6);
    lampLight.position.set(-3.8, 1.55, -56.4);
    D.add(lampLight);
    [2.0, 2.7].forEach((y) => D.add(mesh(roundedBox(2.4, 0.06, 0.32, 0.02, 1), dTable, { pos: [3.4, y, -59.6] })));
    // quadro: composizione a campiture di colore (disegnata su canvas)
    const art = document.createElement('canvas'); art.width = 512; art.height = 640;
    { const c = art.getContext('2d'); c.fillStyle = '#f4eee4'; c.fillRect(0, 0, 512, 640); [['#c8553d', 40, 60, 260, 300], ['#d9a21b', 220, 300, 250, 300], ['#1f3fa8', 60, 400, 120, 180], ['#9caf88', 330, 70, 120, 170]].forEach(([col, x, y, w, h]) => { c.fillStyle = col; c.fillRect(x, y, w, h); }); }
    const artTex = new THREE.CanvasTexture(art); artTex.colorSpace = THREE.SRGBColorSpace;
    D.add(mesh(roundedBox(1.6, 2.0, 0.05, 0.01, 1), [frameM, frameM, frameM, frameM, new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.8 }), frameM], { pos: [-3.3, 2.5, -59.7] }));
    progress(0.55);
    await idle();

    /* ---------------- sala 5 · i portali ---------------- */
    const E = new THREE.Group(); scene.add(E);
    const frE = front([0, 0, -65], 0);
    const mE = {
      floor: paintMaterial({ color: PAL.bianco.floor, roughness: 0.55, fr: frE, climb: 0.25, noise: 1.6 }),
      wall: paintMaterial({ color: PAL.bianco.wall, roughness: 0.85, fr: frE, climb: 0.25, noise: 1.6 }),
      accent: paintMaterial({ color: PAL.bianco.accent, roughness: 0.3, fr: frE, climb: 0.25, noise: 1.6, physical: true, clearcoat: 0.8 }),
    };
    const portalZ = [-65, -70.5, -76, -81.5];
    floor(E, { z: -73, w: 9.4, d: 26.4, mat: mE.floor });
    wallX(E, { x: -4.6, z: -73, len: 26.4, h: H, t: 0.4, mat: mE.wall });
    wallX(E, { x: 4.6, z: -73, len: 26.4, h: H, t: 0.4, mat: mE.wall });
    portalZ.forEach((z) => wallZ(E, { x: 0, z, len: 9.6, h: H + 1, t: 0.7, mat: mE.accent, holes: [{ type: 'arch', x: 0, w: 4.2, h: 5.8 }] }));
    [[2.9, -67.7, 'sphere'], [-2.9, -73.2, 'cone'], [2.9, -78.7, 'stack'], [-2.9, -84.2, 'sphere']].forEach(([x, z, k]) => {
      block(E, { x, z, w: 1.1, h: 0.9, d: 1.1, r: 0.05, mat: mE.wall });
      if (k === 'sphere') E.add(mesh(new THREE.SphereGeometry(0.5, 48, 32), mE.accent, { pos: [x, 1.4, z] }));
      if (k === 'cone') E.add(mesh(new THREE.ConeGeometry(0.5, 1.4, 48), mE.accent, { pos: [x, 1.6, z] }));
      if (k === 'stack') [0, 1, 2].forEach((i) => E.add(mesh(new THREE.CylinderGeometry(0.42 - i * 0.1, 0.42 - i * 0.1, 0.34, 48), mE.accent, { pos: [x, 1.07 + i * 0.36, z] })));
    });
    const pigments = particles({ count: Math.round(700 * quality.particles), spread: [8, 6, 26], size: 0.03, color: '#ffffff', opacity: 0.6 });
    pigments.position.set(0, 3, -73);
    E.add(pigments);
    progress(0.65);
    await idle();

    /* ---------------- sala 6 · i campioni ---------------- */
    const F = new THREE.Group(); scene.add(F);
    const frF = front([0, 0, -92], 0);
    const mF = {
      floor: paintMaterial({ color: PAL.bianco.floor, roughness: 0.6, fr: frF }),
      wall: paintMaterial({ color: PAL.bianco.wall, roughness: 0.88, fr: frF }),
      accent: paintMaterial({ color: PAL.bianco.accent, roughness: 0.25, fr: frF, physical: true, clearcoat: 1 }),
    };
    floor(F, { z: -92, w: 12.4, d: 12.4, mat: mF.floor });
    wallX(F, { x: -6, z: -92, len: 12.4, h: H, t: 0.5, mat: mF.wall });
    wallX(F, { x: 6, z: -92, len: 12.4, h: H, t: 0.5, mat: mF.wall });
    wallZ(F, { x: 0, z: -98.2, len: 12.4, h: H, t: 0.5, mat: mF.wall, holes: [{ type: 'rect', x: 0, w: 3.4, h: 4.6 }] });
    curvedWall(F, { x: 0, z: -94.2, r: 3.6, h: 5.2, t: 0.3, a0: 0.2, a1: 1.22, mat: mF.accent });
    curvedWall(F, { x: 0, z: -94.2, r: 3.6, h: 5.2, t: 0.3, a0: Math.PI - 1.22, a1: Math.PI - 0.2, mat: mF.accent });
    const chipKeys = ['terracotta', 'cobalto', 'senape', 'salvia', 'corallo', 'bianco'];
    const slotM = new THREE.MeshStandardMaterial({ color: '#1f1b18', roughness: 0.6 });
    const chips = chipKeys.map((k, i) => {
      const x = -3.75 + i * 1.5, z = -92.4 - Math.cos((i - 2.5) * 0.35) * 0.6;
      F.add(mesh(roundedBox(0.86, 0.02, 0.62, 0.01, 1), slotM, { pos: [x, 0.012, z], cast: false }));
      const g = new THREE.Group();
      const c = mesh(roundedBox(0.7, 2.3, 0.46, 0.2, 4), new THREE.MeshPhysicalMaterial({ color: PAL[k].wall, roughness: 0.35, clearcoat: 0.6 }), {});
      g.add(c);
      g.position.set(x, -1.2, z);
      g.userData = { key: k, i };
      F.add(g);
      return g;
    });
    const groupF = [{ mat: mF.floor, role: 'floor' }, { mat: mF.wall, role: 'wall' }, { mat: mF.accent, role: 'accent' }];
    const fState = { user: null };
    progress(0.72);
    await idle();

    /* ---------------- sala 7 · pareti scorrevoli ---------------- */
    const G = new THREE.Group(); scene.add(G);
    floor(G, { z: -105, w: 14.4, d: 14, mat: new THREE.MeshStandardMaterial({ color: '#e6dfd3', roughness: 0.7 }) });
    const railM = new THREE.MeshStandardMaterial({ color: '#8d867c', roughness: 0.3, metalness: 1 });
    [-102.5, -105.5, -108.5, -111].forEach((z) => G.add(mesh(roundedBox(14, 0.02, 0.08, 0.01, 1), railM, { pos: [0, 0.01, z], cast: false })));
    const slideCols = ['#c8553d', '#1f3fa8', '#d9a21b', '#9caf88', '#f08a7e', '#f4eee4'];
    // tre configurazioni: [x, z, rotY] per pannello. I movimenti seguono i binari (prima x, poi z)
    const CFG = [
      [[-3, -102.5, 0], [3, -102.5, 0], [-3.4, -105.5, 0], [3.4, -105.5, 0], [-3, -108.5, 0], [3, -108.5, 0]],
      [[-1.6, -102.5, 0], [4.4, -102.5, 0], [-4.4, -105.5, 0], [1.6, -105.5, 0], [-1.6, -108.5, 0], [4.4, -108.5, 0]],
      [[-5, -102.5, 0], [5, -102.5, 0], [-2.6, -105.5, 0], [2.6, -105.5, 0], [-5.2, -108.5, 0], [5.2, -108.5, 0]],
    ];
    const sliders = slideCols.map((c, i) => {
      const m = mesh(roundedBox(2.6, 4.6, 0.24, 0.04, 2), new THREE.MeshStandardMaterial({ color: c, roughness: i % 2 ? 0.25 : 0.85 }), {});
      m.position.y = 2.32;
      G.add(m);
      return m;
    });
    progress(0.8);
    await idle();

    /* ---------------- sala 8 · la terrazza, il tuo colore ---------------- */
    const T = new THREE.Group(); scene.add(T);
    const frT = front([0, 0, -127], 0);
    const mT = {
      floor: paintMaterial({ color: '#e6ddcf', roughness: 0.7, fr: frT, climb: 0.5 }),
      wall: paintMaterial({ color: PAL.bianco.wall, roughness: 0.88, fr: frT, climb: 0.5 }),
      accent: paintMaterial({ color: PAL.bianco.accent, roughness: 0.5, fr: frT, climb: 0.5 }),
    };
    floor(T, { z: -122, w: 20.4, d: 20, mat: mT.floor });
    [[-10, -122, 20], [10, -122, 20]].forEach(([x, z, len]) => wallX(T, { x, z, len, h: 1.0, t: 0.4, mat: mT.wall }));
    wallZ(T, { x: 0, z: -132, len: 20.4, h: 1.0, t: 0.4, mat: mT.wall });
    wallZ(T, { x: 0, z: -127.5, len: 7, h: 8.4, t: 0.9, mat: mT.wall, holes: [{ type: 'arch', x: 0, w: 4, h: 6.4 }] });
    stair(T, { x: -6.4, z: -117, steps: 10, w: 2.4, rise: 0.34, run: 0.5, mat: mT.accent, dir: -1 });
    block(T, { x: 6, z: -118.5, w: 4.4, h: 0.5, d: 3.2, r: 0.06, mat: mT.wall });
    T.add(mesh(new THREE.PlaneGeometry(4, 2.8), new THREE.MeshPhysicalMaterial({ color: '#7fa7c9', roughness: 0.04, clearcoat: 1, envMapIntensity: 1.6 }), { pos: [6, 0.46, -118.5], rot: [-Math.PI / 2, 0, 0], cast: false }));
    T.add(mesh(new THREE.SphereGeometry(0.8, 48, 32), mT.accent, { pos: [4.8, 0.8, -125.6] }));
    block(T, { x: -4.2, z: -126, w: 1.2, h: 2.6, d: 1.2, r: 0.4, mat: mT.accent });
    const groupT = [{ mat: mT.floor, role: 'floor' }, { mat: mT.wall, role: 'wall' }, { mat: mT.accent, role: 'accent' }];
    const tState = { pal: 'bianco', finish: 'opaca', light: 0.35 };
    progress(0.88);

    /* ---------------- zone ---------------- */
    const zoneFn = zones([
      { group: A, from: 0, to: R('lab', 0.3) },
      { group: B, from: R('touch', 0.5), to: R('warm', 0.2) },
      { group: C3, from: R('blue', 0.4), to: R('warm', 0.9) },
      { group: D, from: R('lab', 0.5), to: R('motion', 0.5) },
      { group: E, from: R('warm', 0.5), to: R('palette', 0.6) },
      { group: F, from: R('motion', 0.6), to: R('play', 0.9) },
      { group: G, from: R('palette', 0.5), to: R('yours', 0.6) },
      { group: T, from: R('play', 0.3), to: 1.01 },
    ]);
    const finalShow = [A, B, C3, D, E, F, G];

    /* ---------------- camera: passeggiata in galleria ---------------- */
    const K = (id, f, pos, target, o = {}) => ({ p: R(id, f), pos, target, fov: o.fov ?? 50, hold: o.hold, m: o.m });
    const rig = new CameraRig(camera, [
      K('white', 0, [0.6, 1.85, -0.6], [0.4, 2.7, -14], { hold: true, m: { pos: [0.4, 1.8, 1.4] } }),
      K('white', 1, [0.4, 1.8, -3.6], [0.1, 2.5, -15]),
      K('touch', 0.45, [-1.6, 2.6, -5.2], [1.0, 0.9, -12.5], { m: { pos: [-1.4, 3, -3.6] } }),
      K('touch', 1, [0.9, 1.8, -12.6], [1.5, 2.6, -22]),
      K('blue', 0.18, [1.5, 1.8, -19.6], [1.2, 2.4, -27]),
      K('blue', 0.58, [1.6, 1.8, -25.2], [-4.2, 2.6, -30.5], { m: { pos: [3.8, 2.0, -21.2], target: [-5.6, 3.6, -30.4] } }),
      K('blue', 1, [-0.4, 1.8, -32.6], [-1.15, 2.1, -42]),
      K('lab', 0.22, [-0.9, 1.9, -37.6], [-0.6, 2.9, -46], { hold: true, m: { pos: [-0.8, 2, -35.4] } }),
      K('lab', 0.68, [-0.5, 2.1, -39.8], [-0.4, 3.0, -46], { m: { pos: [-0.5, 2.2, -37.4] } }),
      K('lab', 1, [-1.15, 1.75, -45.3], [-1.1, 1.75, -52]),
      K('warm', 0.3, [-1.0, 1.7, -48.2], [1.6, 1.2, -55.2], { m: { pos: [-0.6, 1.9, -47.2] } }),
      K('warm', 0.72, [1.6, 1.7, -50.6], [-2.6, 1.0, -55.4], { m: { pos: [2.2, 1.9, -49.6] } }),
      K('warm', 1, [0, 1.7, -57.8], [0, 2.0, -66]),
      K('motion', 0.06, [0, 1.75, -61.2], [0, 2.1, -70]),
      K('motion', 1, [0, 1.75, -84.6], [0, 1.9, -93]),
      K('palette', 0.3, [0, 2.6, -87.4], [0, 0.7, -93.6], { hold: true, m: { pos: [0, 3.2, -85.6] } }),
      K('palette', 0.86, [0.5, 2.4, -88.6], [0, 0.9, -94], { m: { pos: [0.4, 3.0, -86.6] } }),
      K('palette', 1, [0, 1.8, -95.4], [0, 1.9, -103]),
      K('play', 0.12, [0, 3.8, -96.8], [0, 1.0, -106], { m: { pos: [0, 4.6, -94.6] } }),
      K('play', 0.62, [1.4, 3.3, -100.6], [-0.4, 1.1, -108], { m: { pos: [1.2, 4.2, -98.4] } }),
      K('play', 1, [0, 2.3, -110.8], [0, 1.4, -124]),
      K('yours', 0.2, [2.2, 3.4, -112.6], [0, 1.6, -125], { hold: true, m: { pos: [1.2, 4.4, -109.6] } }),
      K('yours', 0.85, [-2.0, 3.2, -113.4], [0, 1.6, -125], { hold: true, m: { pos: [-1.2, 4.2, -110.4] } }),
      K('final', 0.4, [9, 16, -118], [0, 1, -104], { fov: 46, m: { pos: [8, 22, -110] } }),
      K('final', 1, [84, 50, -14], [0, 10, -66], { fov: 40, m: { pos: [44, 130, -20], target: [0, 0, -72] } }),
    ], { parallax: [0.3, 0.18], parallaxTarget: 0.5, maxFov: 74, mobileShift: 0.12, fitAmount: 0.55 });

    /* ---------------- interazioni ---------------- */
    const beatIs = (...ids) => () => ids.includes(tl.active.id);
    const picker = createPicker(stage, {
      enabled: beatIs('lab', 'palette'),
      onPick: (o) => {
        if (o.userData.key) { pickChip(o.userData.key); return; }
        const u = o.userData.user;
        if (u) gsap.to(u, { v: u.v > 0.5 ? 0 : 1, duration: reducedMotion ? 0.01 : 1.2, ease: 'power3.inOut' });
      },
    });
    panels.forEach((g) => picker.add(g));
    chips.forEach((g) => picker.add(g));
    function pickChip(k) {
      fState.user = k;
      const c = chips.find((g) => g.userData.key === k);
      repaint(gsap, groupF, frF, PAL[k], c.position.clone().setY(0), { reduced: reducedMotion, maxR: 30 });
      $$('[data-chip]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.chip === k)));
    }
    $$('[data-chip]').forEach((b) => b.addEventListener('click', () => pickChip(b.dataset.chip)));

    const FIN = { opaca: 0.9, satinata: 0.45, lucida: 0.1 };
    $$('[data-pal]').forEach((b) => b.addEventListener('click', () => {
      tState.pal = b.dataset.pal; tState.user = true;
      repaint(gsap, groupT, frT, PAL[tState.pal], new THREE.Vector3(0, 0, -127), { reduced: reducedMotion, maxR: 34, duration: 2.8 });
      $$('[data-pal]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    }));
    $$('[data-finish]').forEach((b) => b.addEventListener('click', () => {
      tState.finish = b.dataset.finish;
      [mT.wall, mT.accent].forEach((m) => gsap.to(m, { roughness: FIN[tState.finish], duration: 0.8 }));
      $$('[data-finish]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    }));
    const lightIn = $('[data-light]'), lightOut = $('[data-light-out]');
    const lightName = (v) => (v < 0.25 ? 'Alba' : v < 0.55 ? 'Mattino' : v < 0.8 ? 'Pomeriggio' : 'Sera');
    lightIn.addEventListener('input', () => { tState.light = lightIn.value / 100; lightOut.textContent = lightName(tState.light); });
    $('[data-replay]').addEventListener('click', () => { tl.seek(0); setTimeout(() => ctx.demo.play(), 60); });
    const finishLis = $$('[data-list="finish"] li');
    const portalName = $('[data-portal-name]');

    const sunCol = new THREE.Color(), tmp = new THREE.Vector3(), sunDir = new THREE.Vector3();
    const portalPal = ['bianco', 'terracotta', 'cobalto', 'senape', 'salvia'];
    let lastPortal = -1;
    progress(1);

    return {
      update(p, time, dt, pointer) {
        zoneFn(p);
        const fin = seg(p, R('final', 0), R('final', 0.5));
        if (fin > 0) finalShow.forEach((g) => { g.visible = true; });
        rig.update(p, dt, pointer);
        sky.mesh.position.copy(camera.position);

        /* luce: il sole segue lo sguardo; temperatura e altezza cambiano nel soggiorno e sulla terrazza */
        const warmK = seg(p, R('warm', 0.15), R('warm', 0.9));
        const onT = seg(p, R('play', 0.6), R('yours', 0.1));
        const tl0 = tState.light;
        const elev = lerp(1.35, lerp(2.2, 0.42, tl0), onT);
        sunDir.set(-1, elev, 0.28 + onT * 0.4).normalize();
        tmp.copy(rig.target);
        sun.target.position.copy(tmp);
        sun.position.copy(tmp).addScaledVector(sunDir, 30);
        const kel = lerp(lerp(6000, 3300, warmK * (1 - seg(p, R('warm', 0.95), R('motion', 0.2)))), lerp(6500, 2600, tl0), onT);
        kelvin(kel, sunCol);
        sun.color.copy(sunCol);
        sun.intensity = lerp(3.6, lerp(3.6, 2.4, tl0), onT) * (1 - warmK * 0.25);
        hemi.intensity = 0.45 - warmK * 0.15;
        lampLight.intensity = warmK * 6;
        const area = lerp(13, 70, fin);
        if (Math.abs(sun.shadow.camera.right - area) > 0.05) {
          const c = sun.shadow.camera; c.left = -area; c.right = area; c.top = area; c.bottom = -area; c.far = lerp(70, 200, fin); c.updateProjectionMatrix();
        }
        scene.fog.far = lerp(120, 600, fin);
        scene.fog.near = lerp(28, 200, fin);

        /* 1-2 · il primo tocco di terracotta */
        if (A.visible) {
          const r = seg(p, R('touch', 0.0), R('touch', 0.95), (x) => x * x * (3 - 2 * x)) * 30;
          frA.uRadius.value = r;
          groupA.forEach(({ mat, role }) => setPaint(mat, role === 'floor' ? '#ebe4d8' : PAL.bianco.wall, role === 'floor' ? PAL.terracotta.floor : PAL.terracotta.wall));
          headA.material.opacity = 1 - seg(p, R('touch', 0.5), R('touch', 0.85)) * 0.15;
        }

        /* 3 · laboratorio: i pannelli ruotano in ordine, poi si aprono come lamelle */
        if (C3.visible) {
          const l = tl.local('lab');
          let best = 0;
          panels.forEach((g) => {
            const { i, r, user } = g.userData;
            const k = i * 0.07 + r * 0.03;
            const show = smooth(seg(l, 0.06 + k, 0.36 + k, (x) => x));
            const open = smooth(seg(l, 0.78 + i * 0.015, 0.97, (x) => x));
            g.rotation.y = Math.PI * show + Math.PI * user.v + open * Math.PI / 2;
            if (show > 0.5) best = Math.max(best, i);
          });
          finishLis.forEach((li, k) => li.classList.toggle('is-active', k <= best && l > 0.1));
          const lab = env(p, R('blue', 0.8), R('lab', 0.1), R('lab', 0.85), R('warm', 0.05));
          rake.intensity = lab * 260;
          rake.target.position.x = lerp(-6, 7, seg(l, 0.2, 0.8, (x) => x));
        }

        /* 4 · il soggiorno si accorda sulla palette calda, un elemento alla volta */
        if (D.visible) {
          const l = tl.local('warm');
          items.forEach((it, i) => {
            const s = seg(l, 0.08 + i * 0.075, 0.3 + i * 0.075, (x) => x);
            it.fr.uRadius.value = s * (it.key === 'wall' || it.key === 'floor' ? 26 : 5);
            setPaint(it.mat, it.base, it.warm);
          });
          items[0].fr.uOrigin.value.set(-5.5, 0, -57);
          items[1].fr.uOrigin.value.set(-2, 0, -53.6);
          items[2].fr.uOrigin.value.set(-0.3, 0, -53.6);
          items[3].fr.uOrigin.value.set(-3.6, 0, -53.6);
          items[4].fr.uOrigin.value.set(2.4, 0, -55.6);
          items[5].fr.uOrigin.value.set(-0.6, 0, -53.6);
          items[6].fr.uOrigin.value.set(-3.8, 0, -56.4);
        }

        /* 5 · i portali: attraversarli ridipinge tutta la sala a partire dalla soglia */
        if (E.visible) {
          const cz = camera.position.z;
          let k = -1;
          portalZ.forEach((z, i) => { if (cz < z + 1.2) k = i; });
          if (k < 0) {
            frE.uRadius.value = 0;
            [['floor', mE.floor], ['wall', mE.wall], ['accent', mE.accent]].forEach(([role, m]) => setPaint(m, PAL.bianco[role], PAL.bianco[role]));
          } else {
            const s = clamp01((portalZ[k] + 1.2 - cz) / 4.2);
            frE.uOrigin.value.set(0, 0, portalZ[k]);
            frE.uRadius.value = smooth(s) * 26;
            const from = PAL[portalPal[k]], to = PAL[portalPal[k + 1]];
            [['floor', mE.floor], ['wall', mE.wall], ['accent', mE.accent]].forEach(([role, m]) => setPaint(m, from[role], to[role]));
          }
          if (k !== lastPortal) { lastPortal = k; portalName.textContent = k < 0 ? 'Bianco caldo' : PAL[portalPal[k + 1]].name; }
          if (!reducedMotion) { pigments.rotation.y = time * 0.01; pigments.position.y = 3 + Math.sin(time * 0.2) * 0.2; }
          pigments.material.color.copy(mE.accent.userData.paint.paint);
        }

        /* 6 · i campioni emergono dal pavimento; se non si sceglie, la sala prova il corallo */
        if (F.visible) {
          const l = tl.local('palette');
          chips.forEach((g, i) => {
            const s = seg(l, 0.04 + i * 0.05, 0.3 + i * 0.05);
            const hov = picker.hovered === g ? 0.12 : 0;
            g.position.y = lerp(-1.25, 1.16, s) + hov;
            g.rotation.y = (1 - s) * 0.6;
          });
          if (!fState.user) {
            const s = seg(l, 0.5, 0.85);
            frF.uOrigin.value.copy(chips[4].position).setY(0);
            frF.uRadius.value = s * 26;
            groupF.forEach(({ mat, role }) => setPaint(mat, PAL.bianco[role], PAL.corallo[role]));
          }
        }

        /* 7 · le pareti scorrono sui binari: prima in x, poi in z, senza fermare la camera */
        if (G.visible) {
          const l = tl.local('play');
          const ab = seg(l, 0.05, 0.45), bc = seg(l, 0.5, 0.9);
          sliders.forEach((m, i) => {
            const a = CFG[0][i], b = CFG[1][i], c = CFG[2][i];
            const s1x = smooth(ab / 0.6), s1z = smooth((ab - 0.4) / 0.6);
            const s2x = smooth(bc / 0.6), s2z = smooth((bc - 0.4) / 0.6);
            const x = lerp(lerp(a[0], b[0], s1x), c[0], s2x);
            const z = lerp(lerp(a[1], b[1], s1z), c[1], s2z);
            m.position.x = x; m.position.z = z;
          });
        }

        /* 8-9 · terrazza e mondo finale */
        if (T.visible) {
          // senza una scelta dell'utente la terrazza prova la salvia: la demo mostra la trasformazione
          if (!tState.user) {
            const s = seg(tl.local('yours'), 0.3, 0.75);
            frT.uOrigin.value.set(0, 0, -127);
            frT.uRadius.value = s * 34;
            groupT.forEach(({ mat, role }) => setPaint(mat, PAL.bianco[role], PAL.salvia[role]));
          }
        }
      },
    };
  },
});
