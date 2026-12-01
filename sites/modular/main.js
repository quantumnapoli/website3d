// MODULAR — Space that adapts to you.
// Regia da fotografia d'architettura: teleobiettivo, verticali sempre dritte (decentramento con view offset),
// carrelli lenti e simmetrici. I moduli si muovono solo su traiettorie ortogonali, come su un cantiere ordinato.
import {
  createExperience, CameraRig, studioEnvironment, shadowLight, kelvin, typePlane, fontsReady, gradientSky,
  createPicker, roundedBox, seg, env, smooth, clamp01, lerp, zones, idle,
  woodTexture, travertineTexture, darkStoneTexture, brushedTexture, concreteTexture, THREE, gsap, isMobile, reducedMotion,
} from './_shared/engine/immersive/index.js';
import { DIM, finishMaterial, topMaterial, baseModule, tallModule } from './js/kitchen.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const SERIF = '"Cormorant", Garamond, serif';
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

createExperience({
  stage: { fov: 32, near: 0.05, far: 200, clearColor: '#efe8da', exposure: 1.0, cameraPosition: [0, 1.5, 6] },
  build: async (ctx) => {
    const { stage, timeline: tl, quality, progress } = ctx;
    const { scene, camera, renderer } = stage;
    await fontsReady([`300 200px ${SERIF}`, `italic 300 200px ${SERIF}`]);
    const R = (id, f = 0) => { const [a, b] = tl.range(id); return a + (b - a) * f; };
    const toc = $('.toc ol');
    tl.beats.forEach((b, i) => { const li = document.createElement('li'); li.textContent = ROMAN[i]; toc.appendChild(li); });
    const tocEls = [...toc.children];
    const setToc = (i) => tocEls.forEach((li, k) => li.classList.toggle('is-now', k === i));
    setToc(0); tl.onBeat((b, i) => setToc(i));

    /* ---------------- materiali ---------------- */
    const oak = woodTexture({ seed: 2, light: '#cdb08a', dark: '#b49470', rings: 14 });
    const trav = travertineTexture({ seed: 8 });
    const dark = darkStoneTexture({ seed: 5 });
    const brushed = brushedTexture({ seed: 3 });
    const plaster = concreteTexture({ seed: 12, base: '#efe8da', dark: '#d9d0bf', pores: 0.02 });
    progress(0.25);
    const FIN = {
      oak: { color: '#e6d7c2', wood: 1, rough: 0.55 },
      black: { color: '#1c1c1c', wood: 0, rough: 0.86 },
      olive: { color: '#596040', wood: 0, rough: 0.72 },
      ivory: { color: '#e6dece', wood: 0, rough: 0.6 },
      anthracite: { color: '#393836', wood: 0, rough: 0.76 },
    };
    const TOPS = {
      trav: { map: trav.map, tint: '#ffffff', rough: 0.42, metal: 0 },
      dark: { map: dark.map, tint: '#ffffff', rough: 0.28, metal: 0 },
      steel: { map: brushed.map, tint: '#ffffff', rough: 0.32, metal: 1 },
    };
    const front = finishMaterial(oak.map, { a: FIN.oak, b: FIN.black });
    const top = topMaterial(TOPS.trav.map, TOPS.dark.map, { a: TOPS.trav, b: TOPS.dark });
    const M = {
      front, top,
      carcass: new THREE.MeshStandardMaterial({ color: '#e7e1d4', roughness: 0.8 }),
      innerWhite: new THREE.MeshStandardMaterial({ color: '#f2efe8', roughness: 0.7 }),
      plinth: new THREE.MeshStandardMaterial({ color: '#262523', roughness: 0.6 }),
      steel: new THREE.MeshStandardMaterial({ color: '#c3c6c9', roughness: 0.34, metalness: 1, map: brushed.map }),
      oak: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55, map: oak.map }),
      glass: new THREE.MeshStandardMaterial({ color: '#cfd9d6', roughness: 0.08, transparent: true, opacity: 0.55 }),
      ceramic: new THREE.MeshStandardMaterial({ color: '#e7dfd0', roughness: 0.35 }),
      glassBlack: new THREE.MeshStandardMaterial({ color: '#0d0d0e', roughness: 0.06, metalness: 0.3 }),
      sinkDark: new THREE.MeshStandardMaterial({ color: '#1a1a1a', roughness: 0.3 }),
      hobLine: new THREE.MeshBasicMaterial({ color: '#4a4a4a' }),
    };

    /* ---------------- cielo, luce ---------------- */
    const sky = gradientSky({ top: '#a9c4dc', middle: '#f1e9da', bottom: '#d9cfbd', radius: 150 });
    scene.add(sky.mesh);
    const SKY = { day: ['#a9c4dc', '#f1e9da'], night: ['#121a30', '#c87449'] };
    scene.fog = new THREE.Fog('#efe8da', 40, 140);
    scene.environment = studioEnvironment(renderer, {
      top: '#f4efe6', horizon: '#e8dfcf', bottom: '#b5aa98',
      panels: [{ pos: [-8, 3, 0], size: [2, 6], color: '#fff6e8', intensity: 3.2 }, { pos: [4, 6, 6], size: [6, 3], color: '#ffffff', intensity: 1.2 }],
    }).texture;
    const hemi = new THREE.HemisphereLight('#f3f1ea', '#b9ad98', 0.55);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight('#fff1dd', 4.2);
    shadowLight(renderer, sun, { size: quality.shadowSize, area: 7.5, far: 60, radius: 3, bias: -0.0004, normalBias: 0.02 });
    sun.position.set(-14, 9, 4.5); sun.target.position.set(0, 0, -0.5);
    scene.add(sun, sun.target);
    if (!quality.shadows) renderer.shadowMap.enabled = false;
    progress(0.35);

    /* ---------------- architettura: la stanza ---------------- */
    const room = new THREE.Group(); scene.add(room);
    const wallM = new THREE.MeshStandardMaterial({ color: '#efe8da', roughness: 0.95, bumpMap: plaster.bumpMap, bumpScale: 0.25 });
    const frameM = new THREE.MeshStandardMaterial({ color: '#1f1e1c', roughness: 0.45, metalness: 0.6 });
    const H = 3.3;
    const holeWall = (len, h, t, holes) => {
      const s = new THREE.Shape();
      s.moveTo(-len / 2, 0); s.lineTo(len / 2, 0); s.lineTo(len / 2, h); s.lineTo(-len / 2, h); s.lineTo(-len / 2, 0);
      holes.forEach((o) => { const p = new THREE.Path(); p.moveTo(o.x - o.w / 2, o.y); p.lineTo(o.x - o.w / 2, o.y + o.h); p.lineTo(o.x + o.w / 2, o.y + o.h); p.lineTo(o.x + o.w / 2, o.y); p.lineTo(o.x - o.w / 2, o.y); s.holes.push(p); });
      const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false });
      g.translate(0, 0, -t / 2);
      return g;
    };
    const mesh = (g, m, pos, rot = [0, 0, 0], cast = true) => { const o = new THREE.Mesh(g, m); o.position.set(...pos); o.rotation.set(...rot); o.castShadow = cast; o.receiveShadow = true; room.add(o); return o; };
    // pavimento in travertino a lastre (fughe nella texture)
    {
      const cv = trav.canvas;
      const c2 = cv.getContext('2d');
      c2.strokeStyle = 'rgba(120,100,70,.35)'; c2.lineWidth = 2;
      c2.beginPath(); c2.moveTo(0, cv.height / 2); c2.lineTo(cv.width, cv.height / 2); c2.moveTo(cv.width / 2, 0); c2.lineTo(cv.width / 2, cv.height); c2.stroke();
      c2.strokeRect(1, 1, cv.width - 2, cv.height - 2);
      trav.map.needsUpdate = true;
    }
    const floorMap = trav.map.clone(); floorMap.repeat.set(9.6 / 2.4, 11 / 2.4); floorMap.needsUpdate = true;
    const floorRough = trav.roughnessMap.clone(); floorRough.repeat.copy(floorMap.repeat); floorRough.needsUpdate = true;
    mesh(new THREE.BoxGeometry(9.6, 0.2, 11), new THREE.MeshStandardMaterial({ map: floorMap, roughnessMap: floorRough, roughness: 0.9 }), [0, -0.1, 0.7], [0, 0, 0], false);
    const ceiling = mesh(new THREE.BoxGeometry(9.6, 0.3, 11), wallM, [0, H + 0.15, 0.7]); // soffitto
    mesh(holeWall(9.6, H, 0.3, []), wallM, [0, 0, -4.65]); // fondo
    const winZ = [[-3.6, -1.6], [-1.2, 0.8], [1.2, 3.2], [3.6, 5.6]];
    mesh(holeWall(11, H, 0.3, winZ.map(([a, b]) => ({ x: 0.7 - (a + b) / 2, y: 0.0001, w: b - a, h: 2.85 }))), wallM, [-4.65, 0, 0.7], [0, Math.PI / 2, 0]);
    mesh(holeWall(11, H, 0.3, [{ x: -1.7, y: 0.0001, w: 1.2, h: 2.4 }]), wallM, [4.65, 0, 0.7], [0, -Math.PI / 2, 0]);
    // serramenti sottili: montanti e traversi
    winZ.forEach(([a, b]) => {
      [a + 0.02, b - 0.02, (a + b) / 2].forEach((z) => mesh(new THREE.BoxGeometry(0.06, 2.85, 0.04), frameM, [-4.52, 1.425, z]));
      mesh(new THREE.BoxGeometry(0.06, 0.04, b - a), frameM, [-4.52, 2.36, (a + b) / 2]);
      mesh(new THREE.BoxGeometry(0.06, 0.04, b - a), frameM, [-4.52, 2.84, (a + b) / 2]);
    });
    // faretti a incasso (si accendono la sera)
    const downM = new THREE.MeshStandardMaterial({ color: '#d8d2c6', emissive: '#ffcf96', emissiveIntensity: 0 });
    [[-2, -2.5], [1, -2.5], [-2, 1], [1, 1], [3, -2.5]].forEach(([x, z]) => mesh(new THREE.CircleGeometry(0.07, 24), downM, [x, H - 0.001, z], [Math.PI / 2, 0, 0], false));
    // esterno: ghiaia, muretto, cipressi
    const out = new THREE.Group(); scene.add(out);
    const ext = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ color: '#cdc3af', roughness: 1 }));
    ext.rotation.x = -Math.PI / 2; ext.position.y = -0.02; ext.receiveShadow = true; out.add(ext);
    const cyp = new THREE.MeshStandardMaterial({ color: '#2f3a26', roughness: 0.9 });
    [[-9, -3], [-10.5, 0.5], [-9.5, 3.8], [-13, -1.5], [-15, 2.5], [-12, 6.5]].forEach(([x, z], i) => {
      const h = 5 + (i % 3) * 1.2;
      const pts = []; for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push(new THREE.Vector2(Math.max(0.001, Math.sin(Math.PI * Math.pow(t, 0.75)) * 0.62 * (1 - t * 0.35)), t * h)); }
      const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), cyp); m.position.set(x, 0, z); m.castShadow = true; out.add(m);
    });
    const lowWall = new THREE.Mesh(roundedBox(0.4, 0.7, 14, 0.04, 2), wallM); lowWall.position.set(-7.4, 0.35, 0.7); lowWall.castShadow = lowWall.receiveShadow = true; out.add(lowWall);
    // titolo sulla parete di fondo: i moduli lo copriranno entrando
    const head = typePlane(['Every space', 'has potential.'], 4.6, { font: `300 210px ${SERIF}`, color: '#3a3833', lineHeight: 1.0, lit: true });
    head.position.set(0.2, 1.3, -4.49);
    room.add(head);
    progress(0.45);
    await idle();

    /* ---------------- la cucina ---------------- */
    const kitchen = new THREE.Group(); scene.add(kitchen);
    const zBack = -4.5 + DIM.depth / 2;
    const spec = [
      ['T', 0.6, 'pantry', -3.3], ['T', 0.6, 'oven', -2.7], ['B', 1.2, 'drawers3', -1.8], ['B', 0.9, 'sink', -0.75],
      ['B', 1.2, 'drawers2', 0.3], ['B', 0.9, 'hob', 1.35], ['B', 1.2, 'drawers3', 2.4], ['B', 0.6, 'door', 3.3],
    ];
    const mods = spec.map(([t, w, kind, x], i) => {
      const m = t === 'T' ? tallModule(w, kind, M) : baseModule(w, kind, M);
      m.home = new THREE.Vector3(x, 0, zBack);
      m.index = i;
      m.group.position.copy(m.home);
      m.group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      kitchen.add(m.group);
      m.group.userData.mod = m;
      return m;
    });
    // posizioni della pianta a L: i due moduli di destra diventano la penisola
    const L_POS = { 6: new THREE.Vector3(2.1, 0, -3.9), 7: new THREE.Vector3(2.1, 0, -3.0) };
    // schienale in pietra e mensola in rovere con LED
    const splash = new THREE.Mesh(roundedBox(6.0, 0.6, 0.02, 0.004, 1), top);
    splash.position.set(0.6, 1.2, -4.49); splash.receiveShadow = true; kitchen.add(splash);
    const shelf = new THREE.Group();
    const sh = new THREE.Mesh(roundedBox(6.0, 0.04, 0.28, 0.006, 1), M.oak); sh.castShadow = sh.receiveShadow = true; shelf.add(sh);
    const led = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.006, 0.02), new THREE.MeshBasicMaterial({ color: '#ffd9a8' }));
    led.position.set(0, -0.023, 0.1); shelf.add(led);
    [[-1.6, 0.11], [-1.2, 0.09], [0.8, 0.12], [2.2, 0.1]].forEach(([x, r], i) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.8, r, 0.16 + i * 0.04, 28), i % 2 ? M.ceramic : M.glassBlack); o.position.set(x, 0.1 + i * 0.02, 0); o.castShadow = true; shelf.add(o); });
    shelf.position.set(0.6, 1.86, -4.36);
    kitchen.add(shelf);
    const ledLight = new THREE.PointLight('#ffcf96', 0, 5, 1.6); ledLight.position.set(0.6, 1.7, -4.0); kitchen.add(ledLight);

    // isola: due moduli verso la cucina, piano a cascata, sgabelli, piano estraibile
    const island = new THREE.Group();
    const iMods = [-0.6, 0.6].map((x) => { const m = baseModule(1.2, 'drawers2', M); m.group.position.set(x, 0, 0); m.group.rotation.y = Math.PI; m.group.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); island.add(m.group); m.group.userData.mod = m; return m; });
    iMods.forEach((m) => m.group.children.forEach((c) => { if (c.userData.isTop) c.visible = false; }));
    const wt = new THREE.Mesh(roundedBox(2.56, 0.06, 1.12, 0.004, 1), top); wt.position.set(0, 0.87, 0.18); wt.castShadow = wt.receiveShadow = true; island.add(wt);
    [-1.25, 1.25].forEach((x) => { const s = new THREE.Mesh(roundedBox(0.06, 0.84, 1.12, 0.004, 1), top); s.position.set(x, 0.42, 0.18); s.castShadow = s.receiveShadow = true; island.add(s); });
    const backPanel = new THREE.Mesh(roundedBox(2.44, 0.8, 0.02, 0.004, 1), front); backPanel.position.set(0, 0.44, 0.31); island.add(backPanel);
    const ext2 = new THREE.Mesh(roundedBox(0.9, 0.03, 0.9, 0.004, 1), top); ext2.position.set(0.8, 0.81, 0.1); ext2.castShadow = true; island.add(ext2);
    const stools = [-0.75, 0, 0.75].map((x) => {
      const s = new THREE.Group();
      const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.05, 40), M.oak); seat.position.y = 0.66; seat.castShadow = true; s.add(seat);
      for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + 0.78; const l = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.66, 8), frameM); l.position.set(Math.cos(a) * 0.14, 0.33, Math.sin(a) * 0.14); l.rotation.set(Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12); l.castShadow = true; s.add(l); }
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.008, 6, 32), frameM); ring.rotation.x = Math.PI / 2; ring.position.y = 0.25; s.add(ring);
      s.position.set(x, 0, 1.05); island.add(s); return s;
    });
    island.userData.home = new THREE.Vector3(-0.4, 0, -1.25);
    kitchen.add(island);
    // lampade a sospensione sopra l'isola
    const pend = new THREE.Group();
    const pendLights = [-0.8, 0, 0.8].map((x) => {
      const g = new THREE.Group();
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 1.2, 6), frameM); cable.position.y = 0.6; g.add(cable);
      const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.14, 0.22, 40, 1, true), new THREE.MeshStandardMaterial({ color: '#2a2a28', roughness: 0.4, metalness: 0.5, side: THREE.DoubleSide })); shade.castShadow = true; g.add(shade);
      const bulb = new THREE.Mesh(new THREE.CircleGeometry(0.13, 32), new THREE.MeshBasicMaterial({ color: '#fff3dc' })); bulb.rotation.x = Math.PI / 2; bulb.position.y = -0.1; g.add(bulb);
      const pl = new THREE.PointLight('#ffc98a', 0, 4, 1.5); pl.position.y = -0.2; g.add(pl);
      g.position.set(x, H - 1.2 + 0.0, 0); pend.add(g);
      return { g, pl, bulb };
    });
    pend.position.set(-0.4, 0, -1.15);
    kitchen.add(pend);
    progress(0.75);

    /* ---------------- camera ---------------- */
    const K = (id, f, pos, target, o = {}) => ({ p: R(id, f), pos, target, fov: o.fov ?? 32, hold: o.hold, shift: o.shift ?? 0, m: o.m });
    const rig = new CameraRig(camera, [
      K('empty', 0, [0.2, 1.45, 7.6], [0.2, 1.45, -4.5], { hold: true, shift: -0.06, m: { pos: [0.2, 1.5, 6.0], shift: 0.1 } }),
      K('empty', 1, [0.2, 1.45, 6.2], [0.2, 1.45, -4.5], { shift: -0.06, m: { pos: [0.2, 1.5, 5.6], shift: 0.1 } }),
      K('foundation', 0.5, [1.6, 1.5, 5.6], [0.6, 1.5, -4.5], { shift: -0.08, m: { pos: [1.2, 1.5, 5.8], shift: 0.12 } }),
      K('foundation', 1, [0.6, 1.5, 5.2], [0.3, 1.5, -4.5], { shift: -0.1, m: { pos: [0.6, 1.5, 5.8], shift: 0.12 } }),
      K('island', 0.2, [3.6, 1.55, 2.6], [-0.4, 0.95, -1.4], { fov: 30, m: { pos: [4.6, 2.2, 4.6] } }),
      K('island', 0.6, [3.9, 1.6, -0.6], [-0.4, 0.9, -1.4], { fov: 30, m: { pos: [4.4, 2.2, 0.8] } }),
      K('island', 1, [1.9, 1.75, -3.3], [-1.0, 0.85, -1.2], { fov: 32, m: { pos: [2.6, 2.4, -3.2] } }),
      K('details', 0.3, [-0.7, 1.5, -1.7], [-1.8, 0.5, -4.0], { fov: 38, m: { pos: [-0.6, 1.8, -1.1] } }),
      K('details', 0.75, [-1.6, 1.55, -1.8], [-3.1, 1.15, -4.25], { fov: 38, m: { pos: [-1.4, 1.7, -0.9] } }),
      K('material', 0.15, [0.3, 1.4, 4.8], [0.3, 1.4, -4.5], { shift: -0.12, m: { pos: [0.3, 1.6, 5.9], shift: 0.14 } }),
      K('material', 0.9, [-0.2, 1.4, 4.4], [-0.2, 1.4, -4.5], { shift: -0.12, m: { pos: [-0.2, 1.6, 5.9], shift: 0.14 } }),
      K('layout', 0.25, [4.6, 5.4, 4.4], [0.2, 0.2, -2.2], { fov: 34, m: { pos: [5, 8.4, 6.4] } }),
      K('layout', 0.9, [-3.0, 5.6, 4.6], [0.4, 0.2, -2.4], { fov: 34, m: { pos: [-3.2, 8.6, 6.6] } }),
      K('hidden', 0.25, [-1.4, 1.55, 0.2], [-3.0, 1.15, -4.2], { fov: 36, m: { pos: [-0.4, 2.4, 2.6] } }),
      K('hidden', 0.75, [3.4, 2.1, 2.2], [0.2, 0.8, -1.6], { fov: 36, m: { pos: [3.9, 2.8, 3.6] } }),
      K('daynight', 0.5, [2.9, 1.5, 4.6], [-0.4, 1.25, -2.8], { hold: true, shift: -0.05, m: { pos: [3.2, 1.8, 5.9], shift: 0.06 } }),
      K('yours', 0.2, [3.4, 1.65, 3.6], [-1.0, 1.0, -2.6], { hold: true, m: { pos: [3.6, 2.6, 6.8], shift: 0.2 } }),
      K('yours', 0.85, [3.0, 1.65, 3.9], [-1.0, 1.0, -2.6], { hold: true, m: { pos: [3.2, 2.6, 7.0], shift: 0.2 } }),
      K('perfect', 1, [5.4, 2.3, 14.5], [-0.2, 1.6, -2.6], { fov: 30, shift: -0.24, m: { pos: [2.6, 2.2, 15.5], shift: 0.04 } }),
    ], { parallax: [0.16, 0.08], parallaxTarget: 0.6, maxFov: 60, mobileShift: 0.1, fitAmount: 0.5 });

    /* ---------------- stato e interazioni ---------------- */
    const state = { fin: 'olive', top: 'dark', cfg: 2, night: 1, user: false, opened: new Map() };
    const beatIs = (...ids) => () => ids.includes(tl.active.id);
    const picker = createPicker(stage, {
      enabled: beatIs('yours', 'details'),
      onPick: (o) => {
        const m = o.userData.mod;
        if (!m) return;
        const cur = state.opened.get(m) || { v: 0 };
        state.opened.set(m, cur);
        gsap.to(cur, { v: cur.v > 0.5 ? 0 : 1, duration: reducedMotion ? 0.01 : 0.9, ease: 'power3.inOut' });
      },
    });
    mods.forEach((m) => picker.add(m.group));
    iMods.forEach((m) => picker.add(m.group));
    // configuratore: la nuova finitura scorre lungo la cucina come la lama di prima
    const cfgU = { fin: 1, top: 1, light: 1, cfg: 2 };
    const finState = { from: 'olive', to: 'olive' }, topState = { from: 'dark', to: 'dark' };
    const press = (sel, val, attr) => $$(sel).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset[attr] === String(val))));
    $$('[data-fin]').forEach((b) => b.addEventListener('click', () => {
      finState.from = state.fin; finState.to = b.dataset.fin; state.fin = b.dataset.fin; state.user = true;
      cfgU.fin = 0; gsap.to(cfgU, { fin: 1, duration: reducedMotion ? 0.01 : 1.6, ease: 'power2.inOut' });
      press('[data-fin]', b.dataset.fin, 'fin');
    }));
    $$('[data-top]').forEach((b) => b.addEventListener('click', () => {
      topState.from = state.top; topState.to = b.dataset.top; state.top = b.dataset.top; state.user = true;
      cfgU.top = 0; gsap.to(cfgU, { top: 1, duration: reducedMotion ? 0.01 : 1.6, ease: 'power2.inOut' });
      press('[data-top]', b.dataset.top, 'top');
    }));
    $$('[data-cfg]').forEach((b) => b.addEventListener('click', () => {
      state.cfg = Number(b.dataset.cfg); state.user = true;
      gsap.to(cfgU, { cfg: state.cfg, duration: reducedMotion ? 0.01 : 2.4, ease: 'power2.inOut' });
      press('[data-cfg]', b.dataset.cfg, 'cfg');
    }));
    $$('[data-light]').forEach((b) => b.addEventListener('click', () => {
      state.night = b.dataset.light === 'night' ? 1 : 0; state.user = true;
      gsap.to(cfgU, { light: state.night, duration: reducedMotion ? 0.01 : 1.8, ease: 'power2.inOut' });
      press('[data-light]', b.dataset.light, 'light');
    }));
    $('[data-replay]').addEventListener('click', () => { tl.seek(0); setTimeout(() => ctx.demo.play(), 60); });
    const lists = { material: $$('[data-list="material"] li'), layout: $$('[data-list="layout"] li'), hidden: $$('[data-list="hidden"] li') };
    const mark = (k, i) => lists[k].forEach((li, j) => li.classList.toggle('is-active', j === i));

    const setFinish = (a, b, x) => {
      const u = front.userData.uniforms;
      u.uA.value.set(FIN[a].color); u.uB.value.set(FIN[b].color);
      u.uWoodA.value = FIN[a].wood; u.uWoodB.value = FIN[b].wood;
      u.uRoughA.value = FIN[a].rough; u.uRoughB.value = FIN[b].rough;
      u.uWipe.value = x;
    };
    const setTop = (a, b, x) => {
      const u = top.userData.uniforms;
      if (top.map !== TOPS[a].map) { top.map = TOPS[a].map; top.needsUpdate = true; }
      u.uMapB.value = TOPS[b].map;
      u.uTintA.value.set(TOPS[a].tint); u.uTintB.value.set(TOPS[b].tint);
      u.uRA.value = TOPS[a].rough; u.uRB.value = TOPS[b].rough; u.uMA.value = TOPS[a].metal; u.uMB.value = TOPS[b].metal;
      u.uWipe.value = x;
    };
    const sunCol = new THREE.Color(), skyT = new THREE.Color(), skyM = new THREE.Color();
    const tmp = new THREE.Vector3();
    progress(1);

    // posizione di un modulo lungo il percorso d'ingresso: dalla porta, corsia parallela, poi indietro fino al muro
    const DOOR = new THREE.Vector3(6.5, 0, -1.0);
    const enterPos = (m, s, out) => {
      const lane = -1.0;
      const a = smooth(s / 0.55), b = smooth((s - 0.55) / 0.45);
      out.set(lerp(DOOR.x, m.home.x, a), 0, lerp(lane, m.home.z, b));
      return out;
    };

    return {
      update(p, time, dt, pointer) {
        rig.update(p, dt, pointer);
        sky.mesh.position.copy(camera.position);
        const inYours = env(p, R('hidden', 0.95), R('yours', 0.05), R('yours', 0.95), R('perfect', 0.15));
        const userOn = state.user ? inYours : 0;

        /* II · fondamenta: ogni modulo entra dalla porta e arretra fino al muro */
        const fA = R('foundation', 0), fB = R('foundation', 0.85);
        mods.forEach((m, i) => {
          const s = clamp01((p - lerp(fA, fB, i / 9)) / ((fB - fA) * 0.32));
          enterPos(m, s, m.group.position);
          m.group.visible = s > 0.001;
          m.group.rotation.y = 0;
          // il piano scende per ultimo
          m.group.children.forEach((c) => { if (c.userData.isTop) c.position.y = DIM.plinth + DIM.body + DIM.top / 2 + (1 - seg(p, lerp(fA, fB, i / 9 + 0.25), lerp(fA, fB, i / 9 + 0.36))) * 0.5; });
        });
        const late = seg(p, R('foundation', 0.75), R('foundation', 1));
        splash.scale.x = Math.max(0.001, late); splash.visible = late > 0.001;
        shelf.position.y = lerp(3.6, 1.86, late); shelf.visible = late > 0.001;

        /* VI · pianta: l'isola esce, si forma la L, l'isola rientra con le lampade */
        const lay = tl.local('layout');
        const isOut = seg(p, R('layout', 0.0), R('layout', 0.16));
        const isBack = seg(p, R('layout', 0.66), R('layout', 0.95));
        const toL = seg(p, R('layout', 0.16), R('layout', 0.62), (x) => x);
        let cfgL = toL, cfgIsland = clamp01(1 - isOut + isBack);
        if (p < R('layout', 0)) { cfgL = 0; }
        // nel configuratore, se l'utente sceglie, la pianta segue la scelta
        if (userOn > 0) { cfgL = lerp(cfgL, cfgU.cfg >= 1 ? 1 : 0, userOn); cfgIsland = lerp(cfgIsland, clamp01(cfgU.cfg - 1), userOn); }
        [6, 7].forEach((k) => {
          const m = mods[k];
          if (p < R('foundation', 1)) return;
          const s = cfgL;
          const a = smooth(s / 0.3), b = smooth((s - 0.3) / 0.35), c = smooth((s - 0.65) / 0.35);
          const lane = k === 6 ? -2.9 : -2.0;
          const L = L_POS[k];
          m.group.position.set(lerp(m.home.x, L.x, b), 0, lerp(lerp(m.home.z, lane, a), L.z, c));
          m.group.rotation.y = -Math.PI / 2 * b;
        });
        const islIn = seg(p, R('island', 0), R('island', 0.4));
        const islandShow = p < R('layout', 0) ? islIn : cfgIsland;
        island.visible = islandShow > 0.001;
        island.position.set(island.userData.home.x, 0, lerp(7.5, island.userData.home.z, smooth(islandShow)));
        const pendOn = p >= R('layout', 0.6) ? seg(p, R('layout', 0.7), R('layout', 0.98)) : 0;
        const pendShow = userOn > 0 ? lerp(pendOn, clamp01(cfgU.cfg - 1), userOn) : pendOn;
        pend.visible = pendShow > 0.01;
        pend.position.y = lerp(1.4, 0, smooth(pendShow));
        mark('layout', lay < 0.16 ? 0 : lay < 0.66 ? 1 : 2);

        /* IV · dettagli e VII · nascosto: aperture */
        const dt1 = (k) => seg(p, R('details', 0.12 + k * 0.12), R('details', 0.3 + k * 0.12)) * (1 - seg(p, R('details', 0.86), R('material', 0.05)));
        const hid = (a, b) => seg(p, R('hidden', a), R('hidden', b)) * (1 - seg(p, R('hidden', 0.92), R('daynight', 0.1)));
        mods.forEach((m) => {
          const user = state.opened.get(m)?.v || 0;
          if (m.drawers) m.drawers.forEach((d, j) => {
            let o = user;
            if (m.index === 2) o = Math.max(o, dt1(j));
            if (m.index === 4 && j === 1) o = Math.max(o, hid(0.3, 0.5));
            d.group.position.z = DIM.depth / 2 + o * d.depth * 0.82;
          });
          if (m.doors) m.doors.forEach((d) => {
            if (m.kind === 'pantry') {
              const op = Math.max(user, dt1(2) * 0.6, hid(0.05, 0.25));
              const sl = Math.max(hid(0.15, 0.32), 0);
              d.pivot.rotation.y = d.dir * (Math.PI / 2) * smooth(op / 0.6);
              d.pivot.position.z = DIM.depth / 2 + 0.0095 - sl * 0.5;
            } else {
              const op = Math.max(user, m.index === 7 ? dt1(3) : 0);
              d.pivot.rotation.y = d.dir * -1.9 * op * -1;
            }
          });
          if (m.flap) { const o = Math.max(user, hid(0.5, 0.7)); m.flap.rotation.x = -o * Math.PI / 2; m.flap.position.z = DIM.depth / 2 + 0.0095 - o * 0.42; m.flap.position.y = 1.74 + o * 0.5; }
        });
        iMods.forEach((m) => m.drawers.forEach((d) => { d.group.position.z = DIM.depth / 2 + (state.opened.get(m)?.v || 0) * d.depth * 0.82; }));
        ext2.position.x = 0.8 + hid(0.7, 0.88) * 0.8;
        const hl = tl.local('hidden');
        mark('hidden', hl < 0.3 ? 0 : hl < 0.5 ? 1 : hl < 0.75 ? 2 : 3);

        /* V · materia: rovere → nero opaco → verde oliva; travertino → pietra scura */
        const w1 = seg(p, R('material', 0.05), R('material', 0.45), (x) => x);
        const w2 = seg(p, R('material', 0.5), R('material', 0.92), (x) => x);
        const wipeX = (s) => lerp(-4.6, 4.6, s);
        if (userOn > 0.5) setFinish(finState.from, finState.to, wipeX(cfgU.fin));
        else if (p < R('material', 0.5)) setFinish('oak', 'black', wipeX(w1));
        else setFinish('black', 'olive', wipeX(w2));
        if (userOn > 0.5) setTop(topState.from, topState.to, wipeX(cfgU.top));
        else setTop('trav', 'dark', wipeX(w2));
        const ml = tl.local('material');
        mark('material', p < R('material', 0.25) ? 0 : p < R('material', 0.7) ? 1 : 2);

        /* VIII · dal giorno alla sera */
        let night = seg(p, R('daynight', 0.1), R('daynight', 0.85));
        if (userOn > 0) night = lerp(night, cfgU.light, userOn);
        document.body.classList.toggle('is-night', night > 0.55 && (tl.active.id === 'daynight' || tl.active.id === 'perfect'));
        kelvin(lerp(5600, 2400, night), sunCol);
        sun.color.copy(sunCol);
        sun.intensity = lerp(4.2, 0.25, night);
        sun.position.set(-14, lerp(9, 2.2, night), lerp(4.5, 8, night));
        hemi.intensity = lerp(0.55, 0.06, night);
        scene.environmentIntensity = lerp(1, 0.25, night);
        skyT.set(SKY.day[0]).lerp(new THREE.Color(SKY.night[0]), night);
        skyM.set(SKY.day[1]).lerp(new THREE.Color(SKY.night[1]), night);
        sky.uniforms.uTop.value.copy(skyT); sky.uniforms.uMid.value.copy(skyM); sky.uniforms.uBot.value.copy(skyM).multiplyScalar(0.6);
        scene.fog.color.copy(skyM);
        const lights = smooth((night - 0.35) / 0.4);
        ledLight.intensity = lights * 3.5;
        led.material.color.setRGB(lerp(0.35, 1, lights), lerp(0.32, 0.85, lights), lerp(0.28, 0.66, lights));
        downM.emissiveIntensity = lights * 3;
        pendLights.forEach((l) => { l.pl.intensity = lights * 2.6 * smooth(pendShow); l.bulb.material.color.setRGB(lerp(0.55, 1, lights), lerp(0.53, 0.92, lights), lerp(0.5, 0.75, lights)); });
        renderer.toneMappingExposure = lerp(1.0, 1.25, lights);
        head.visible = p < R('foundation', 1);
        head.material.opacity = 1 - seg(p, R('foundation', 0.55), R('foundation', 0.95));
        // spaccato: in pianta il soffitto si toglie
        ceiling.visible = !(p > R('material', 0.95) && p < R('hidden', 0.08));
      },
    };
  },
});
