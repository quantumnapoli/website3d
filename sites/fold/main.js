// FOLD — From flat to extraordinary.
// Regia: camera a teleobiettivo (fov stretto, sguardo da tavolo di progettazione), movimenti rettilinei e precisi.
// Tutto è funzione del progresso p (0..1) della timeline: piegature, stampa, aperture, coreografie.
import {
  createExperience, CameraRig, studioEnvironment, shadowLight, contactShadow, typePlane, fontsReady,
  createPicker, createDrag, roundedBox, seg, env, smooth, clamp01, lerp, zones, idle,
  paperTexture, kraftTexture, pbr, THREE, gsap, isMobile, reducedMotion,
} from './_shared/engine/immersive/index.js';
import { particles } from './_shared/engine/core.js';
import { C, FONT, tableTexture, cropMarks, embossBump } from './js/prints.js';
import {
  makeLayout, buildFoldBox, magneticBox, hexBox, drawerBox, tubeBox, accordion, edgeMaterial,
} from './js/packaging.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// tacche del righello: una per battuta
function rulerTicks(tl) {
  const box = $('.ruler__ticks');
  tl.beats.forEach((b) => { const i = document.createElement('i'); i.style.left = `${b.start * 100}%`; box.appendChild(i); });
}

createExperience({
  stage: { fov: 24, near: 0.1, far: 160, clearColor: C.paper, exposure: 1.0, cameraPosition: [0, 15, 1] },
  build: async (ctx) => {
    const { stage, timeline: tl, quality, progress } = ctx;
    const { scene, camera, renderer } = stage;
    rulerTicks(tl);
    await fontsReady([`800 200px ${FONT.display}`, `600 80px ${FONT.display}`, `500 60px ${FONT.mono}`]);
    const R = (id, f = 0) => { const [a, b] = tl.range(id); return a + (b - a) * f; };

    /* ---------------- luce e ambiente ---------------- */
    scene.background = new THREE.Color(C.paper);
    scene.fog = new THREE.Fog(C.paper, 26, 75);
    const envMap = studioEnvironment(renderer, {
      top: '#ffffff', horizon: '#efe9dd', bottom: '#cfc6b6',
      panels: [
        { pos: [-4, 7, 4], size: [7, 4], color: '#fff6ea', intensity: 2.6 },
        { pos: [6, 3, -3], size: [3, 6], color: '#eef2ff', intensity: 1.4 },
        { pos: [0, 2, 9], size: [10, 2], color: '#ffffff', intensity: 1.0 },
      ],
    });
    scene.environment = envMap.texture;
    const hemi = new THREE.HemisphereLight('#ffffff', '#d9d0bf', 0.55);
    scene.add(hemi);
    const key = new THREE.DirectionalLight('#fff4e6', 2.4);
    shadowLight(renderer, key, { size: quality.shadowSize, area: 6.5, far: 40, radius: 5, bias: -0.0006, normalBias: 0.015 });
    scene.add(key, key.target);
    if (!quality.shadows) renderer.shadowMap.enabled = false;

    /* ---------------- tavolo ---------------- */
    const tableTex = tableTexture();
    tableTex.repeat.set(160, 60);
    const table = new THREE.Mesh(new THREE.PlaneGeometry(320, 120), new THREE.MeshStandardMaterial({ map: tableTex, roughness: 0.95, envMapIntensity: 0.6 }));
    table.rotation.x = -Math.PI / 2;
    table.position.x = 60;
    table.receiveShadow = true;
    scene.add(table);
    progress(0.2);

    /* ---------------- 1-4 · il foglio, la piega, la scatola, l'apertura ---------------- */
    const hero = new THREE.Group();
    scene.add(hero);
    const drawU = { value: 0 }, printU = { value: 0 };
    const layout = makeLayout();
    const box = buildFoldBox({ layout, design: { color: 'paper', pattern: 'stripes', graphic: 'wordmark' }, drawU, printU });
    box.outside.userData.uniforms.uOrigin.value.set(0, 0.5, 0);
    hero.add(box.group);
    const b = layout.bounds;
    const netCx = (b.x0 + b.x1) / 2, netCz = (b.z0 + b.z1) / 2;

    // crocini di registro sul tavolo attorno alla fustella
    const crops = new THREE.Mesh(new THREE.PlaneGeometry(b.x1 - b.x0 + 1.2, b.z1 - b.z0 + 1.2), new THREE.MeshBasicMaterial({ map: cropMarks(b.x1 - b.x0 + 1.2, b.z1 - b.z0 + 1.2), transparent: true, depthWrite: false }));
    crops.rotation.x = -Math.PI / 2; crops.position.set(netCx, 0.002, netCz);
    hero.add(crops);

    // titolo tipografico stampato sul tavolo: si legge dall'alto, poi diventa prospettiva
    const headline = typePlane(['IT ALL STARTS', 'WITH A SHEET.'], isMobile ? 4.6 : 5.6, { font: `800 220px ${FONT.display}`, color: C.ink, align: 'left', lineHeight: 0.9, letterSpacing: -8, lit: true });
    headline.rotation.x = -Math.PI / 2;
    headline.material.roughness = 0.6;
    if (isMobile) headline.position.set(-0.05, 0.003, b.z1 + 1.35); else headline.position.set(b.x0 - 3.05, 0.003, netCz + 0.15);
    headline.receiveShadow = true;
    hero.add(headline);
    const figLabel = typePlane(['FIG. 01 — DIELINE / MAILER BOX / 12 PANELS'], isMobile ? 3.4 : 3.8, { font: `500 60px ${FONT.mono}`, color: C.ink, align: 'left', letterSpacing: 4 });
    figLabel.rotation.x = -Math.PI / 2;
    if (isMobile) figLabel.position.set(-0.4, 0.003, b.z0 - 0.45); else figLabel.position.set(b.x0 - 3.95, 0.003, netCz - 1.75);
    hero.add(figLabel);

    // inserto fustellato e prodotto geometrico (creato per la demo)
    const { W, D, H, t } = layout;
    const insertShape = new THREE.Shape();
    insertShape.moveTo(-W / 2 + 0.05, -D / 2 + 0.05); insertShape.lineTo(W / 2 - 0.05, -D / 2 + 0.05); insertShape.lineTo(W / 2 - 0.05, D / 2 - 0.05); insertShape.lineTo(-W / 2 + 0.05, D / 2 - 0.05);
    const hole = new THREE.Path(); hole.absarc(0, 0, 0.34, 0, Math.PI * 2, true); insertShape.holes.push(hole);
    const insertGeo = new THREE.ExtrudeGeometry(insertShape, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 48 });
    insertGeo.rotateX(-Math.PI / 2);
    const insert = new THREE.Mesh(insertGeo, [new THREE.MeshStandardMaterial({ color: '#1b1b1b', roughness: 0.85 }), edgeMaterial()]);
    insert.castShadow = insert.receiveShadow = true;
    hero.add(insert);
    const product = new THREE.Group();
    const gem = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 1), new THREE.MeshPhysicalMaterial({ color: '#0d0d0d', roughness: 0.18, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.08, flatShading: true }));
    gem.castShadow = true;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.014, 16, 120), new THREE.MeshStandardMaterial({ color: C.fluo, roughness: 0.25, metalness: 0.6 }));
    ring.rotation.x = Math.PI / 2.3;
    ring.castShadow = true;
    product.add(gem, ring);
    hero.add(product);
    const productShadow = contactShadow(1.1, 1.1, { opacity: 0.4 });
    hero.add(productShadow);

    // stampa interna del coperchio: compare quando la scatola si apre
    const lidMesh = box.pivots.lid.children[0];
    const lidText = typePlane(['DESIGNED', 'TO REVEAL.'], W * 0.78, { font: `800 200px ${FONT.display}`, color: C.ink, align: 'left', lineHeight: 0.9, letterSpacing: -6, lit: true });
    lidText.rotation.x = -Math.PI / 2;
    lidText.position.set(0, t / 2 + 0.003, 0);
    lidText.material.opacity = 0;
    lidMesh.add(lidText);
    progress(0.35);
    await idle();

    /* ---------------- 5 · oltre la scatola ---------------- */
    const beyond = new THREE.Group();
    scene.add(beyond);
    const pk = [
      { make: magneticBox, x: 7, name: '01 — MAGNETIC / RIGID' },
      { make: hexBox, x: 10.2, name: '02 — HEXAGONAL' },
      { make: drawerBox, x: 13.4, name: '03 — DRAWER / SLEEVE' },
      { make: tubeBox, x: 16.4, name: '04 — TUBE / COLLAR' },
    ].map((d, i) => {
      const o = d.make();
      o.group.position.set(d.x, 0, 0);
      o.group.rotation.y = [-0.35, 0.2, -0.5, 0][i];
      o.user = { v: 0 };
      o.index = i;
      o.group.userData.pack = o;
      beyond.add(o.group);
      const sh = contactShadow(2.4, 2.0, { opacity: 0.25 }); sh.position.set(d.x, 0.001, 0); beyond.add(sh);
      const label = typePlane([d.name], 1.7, { font: `500 60px ${FONT.mono}`, color: C.ink, align: 'left', letterSpacing: 4 });
      label.rotation.x = -Math.PI / 2; label.position.set(d.x - 0.2, 0.003, 1.2);
      beyond.add(label);
      o.cx = d.x;
      return o;
    });
    progress(0.5);
    await idle();

    /* ---------------- 6 · architettura di carta ---------------- */
    const arch = new THREE.Group();
    scene.add(arch);
    const paperM = new THREE.MeshStandardMaterial({ color: '#f6f3ec', roughness: 0.82 });
    const kraftSet = kraftTexture({ seed: 4 });
    const kraftM = pbr(kraftSet, { roughness: 0.9, bumpScale: 1.5 });
    const fluoM = new THREE.MeshStandardMaterial({ color: C.fluo, roughness: 0.62 });
    const blueM = new THREE.MeshStandardMaterial({ color: C.blue, roughness: 0.55 });
    const inkM = new THREE.MeshStandardMaterial({ color: '#171717', roughness: 0.5 });
    // moduli impilati: le scatole arrivano in fila e salgono sulle colonne del portale
    const stackGeo = roundedBox(1.05, 0.62, 0.9, 0.02, 2);
    const stackMats = [paperM, kraftM, fluoM, paperM, inkM, kraftM, blueM, paperM];
    const stacks = [];
    const cols = [[20.4, -2.6], [21.7, -2.6], [20.4, 2.6], [21.7, 2.6]];
    cols.forEach(([x, z], c) => {
      for (let k = 0; k < 4; k++) {
        const m = new THREE.Mesh(stackGeo, stackMats[(c * 3 + k) % stackMats.length]);
        m.castShadow = m.receiveShadow = true;
        const idx = c * 4 + k;
        const from = new THREE.Vector3(16.5 + idx * 0.25, 0.31, z * 1.6);
        const to = new THREE.Vector3(x, 0.31 + k * 0.62, z);
        m.userData = { from, to, idx };
        arch.add(m);
        stacks.push(m);
      }
    });
    // pareti a soffietto: la sinistra bicolore, la destra con il testo che si ricompone quando si distende
    const textCanvas = document.createElement('canvas');
    textCanvas.width = 4096; textCanvas.height = 1024;
    {
      const c2 = textCanvas.getContext('2d');
      c2.fillStyle = C.fluo; c2.fillRect(0, 0, 4096, 1024);
      c2.fillStyle = C.ink;
      c2.font = `800 300px ${FONT.display}`;
      if ('letterSpacing' in c2) c2.letterSpacing = '-10px';
      c2.textBaseline = 'alphabetic';
      c2.fillText('FROM FLAT TO', 90, 470);
      c2.fillText('EXTRAORDINARY.', 90, 760);
      c2.font = `500 52px ${FONT.mono}`;
      if ('letterSpacing' in c2) c2.letterSpacing = '6px';
      c2.fillText('FOLD — PAPER ARCHITECTURE / 14 PANELS / 1 GESTURE', 96, 930);
    }
    const textTex = new THREE.CanvasTexture(textCanvas);
    textTex.colorSpace = THREE.SRGBColorSpace; textTex.anisotropy = 8;
    const textM = new THREE.MeshStandardMaterial({ map: textTex, roughness: 0.65 });
    const wallL = accordion({ n: 14, pw: 0.62, h: 3.2, front: [paperM, paperM, kraftM, paperM, blueM], back: paperM });
    wallL.group.position.set(22.6, 0, -2.5);
    const wallR = accordion({ n: 14, pw: 0.62, h: 3.2, front: paperM, back: fluoM, textTex: textM });
    wallR.group.position.set(31.3, 0, 2.5);
    wallR.group.rotation.y = Math.PI;
    arch.add(wallL.group, wallR.group);
    // soffitto plissettato: un unico foglio a soffietto che copre il corridoio e disegna ombre a strisce
    const ribbon = accordion({ n: 18, pw: 0.52, h: 5.6, front: paperM, back: fluoM });
    ribbon.group.rotation.x = -Math.PI / 2;
    ribbon.group.position.set(22.0, 3.55, 2.8);
    arch.add(ribbon.group);
    // architrave sopra le colonne del portale
    const lintel = new THREE.Mesh(roundedBox(2.4, 0.5, 6.2, 0.03, 2), inkM);
    lintel.position.set(21.05, 2.73, 0);
    lintel.castShadow = lintel.receiveShadow = true;
    arch.add(lintel);
    // muro modulare in fondo: le scatole diventano mattoni (un solo draw call)
    const brickGeo = roundedBox(0.98, 0.58, 0.8, 0.02, 2);
    const brickCols = 7, brickRows = 7;
    const bricks = new THREE.InstancedMesh(brickGeo, new THREE.MeshStandardMaterial({ roughness: 0.75 }), brickCols * brickRows);
    const palette = [C.paper, C.paper, C.kraft, C.paper, C.fluo, C.kraft, '#171717', C.paper, C.blue];
    const mtx = new THREE.Matrix4(), col3 = new THREE.Color();
    let bi = 0;
    for (let r = 0; r < brickRows; r++) for (let c = 0; c < brickCols; c++) {
      const off = r % 2 ? 0.5 : 0;
      mtx.makeTranslation(0, 0.29 + r * 0.6, (c - (brickCols - 1) / 2 + off - 0.25) * 1.0);
      bricks.setMatrixAt(bi, mtx);
      bricks.setColorAt(bi, col3.set(palette[(r * 3 + c * 5) % palette.length]));
      bi++;
    }
    bricks.position.set(35.2, 0, 0);
    bricks.castShadow = bricks.receiveShadow = true;
    bricks.userData.base = [];
    for (let i = 0; i < bi; i++) { bricks.getMatrixAt(i, mtx); bricks.userData.base.push(new THREE.Vector3().setFromMatrixPosition(mtx)); }
    arch.add(bricks);
    progress(0.62);
    await idle();

    /* ---------------- 7 · materia ---------------- */
    const matZone = new THREE.Group();
    scene.add(matZone);
    const paperSet = paperTexture({ seed: 9, base: '#f2eee5', fiber: '#d6cdbd' });
    const kraftSet2 = kraftTexture({ seed: 12 });
    const emb = embossBump();
    emb.repeat.set(2, 2);
    const cardMats = [
      pbr(paperSet, { roughness: 0.92, bumpScale: 1.6, envMapIntensity: 2 }),
      pbr(kraftSet2, { roughness: 0.9, bumpScale: 1.1, envMapIntensity: 2 }),
      new THREE.MeshStandardMaterial({ color: '#f5f3ee', roughness: 0.7, bumpMap: emb, bumpScale: 4, envMapIntensity: 2 }),
      new THREE.MeshStandardMaterial({ color: '#dfe2e7', roughness: 0.2, metalness: 1, bumpMap: paperSet.bumpMap, bumpScale: 0.8, envMapIntensity: 7 }),
      new THREE.MeshPhysicalMaterial({ color: '#2b2a2c', roughness: 0.85, sheen: 1, sheenColor: new THREE.Color('#a3a3a3'), sheenRoughness: 0.45, envMapIntensity: 2 }),
    ];
    const cards = cardMats.map((m, i) => {
      const g = new THREE.Group();
      const mesh = new THREE.Mesh(roundedBox(1.0, 0.03, 1.36, 0.012, 2), [edgeMaterial(), edgeMaterial(), m, m, edgeMaterial(), edgeMaterial()]);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.position.set(0, 0.015, 0);
      g.add(mesh);
      g.position.set(36.5 + i * 1.18, 0, (i % 2 ? 0.06 : -0.04));
      g.rotation.y = [0.05, -0.04, 0.03, -0.06, 0.04][i];
      matZone.add(g);
      return g;
    });
    const motes = particles({ count: Math.round(900 * quality.particles), spread: [8, 2.2, 3], size: 0.012, color: '#9b8f7e', opacity: 0.55 });
    motes.position.set(38.8, 1.1, 0.4);
    matZone.add(motes);
    progress(0.72);
    await idle();

    /* ---------------- 8 · su misura ---------------- */
    const custom = new THREE.Group();
    custom.position.set(46, 0, 0);
    scene.add(custom);
    const turntable = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.8, 0.07, 96), new THREE.MeshPhysicalMaterial({ color: '#1a1a1a', roughness: 0.3, clearcoat: 0.6 }));
    turntable.position.y = 0.035;
    turntable.receiveShadow = turntable.castShadow = true;
    custom.add(turntable);
    const design = { color: 'paper', pattern: 'stripes', graphic: 'wordmark' };
    const cBox = buildFoldBox({ layout: makeLayout(), design });
    cBox.outside.userData.uniforms.uPrint.value = 1;
    cBox.inside.userData.uniforms.uDraw.value = 1;
    const spin = new THREE.Group();
    spin.position.y = 0.07;
    spin.add(cBox.group);
    custom.add(spin);
    const cState = { fold: 1, foldTarget: 1, drag: 0, dragV: 0 };
    progress(0.82);
    await idle();

    /* ---------------- 9-10 · collezione e composizione finale ---------------- */
    const coll = new THREE.Group();
    coll.position.set(56, 0, 0);
    scene.add(coll);
    const smallL = makeLayout({ W: 1.6, D: 1.15, H: 0.72, t: 0.028, tf: 0.3, simple: true });
    const variants = ['fluo', 'paper', 'ink', 'blue', 'kraft', 'paper'].map((c, i) => buildFoldBox({ layout: smallL, design: { color: c, pattern: ['solid', 'stripes', 'grid', 'dots', 'solid', 'grid'][i], graphic: i % 2 ? 'mark' : 'wordmark' } }));
    variants.forEach((v) => { v.outside.userData.uniforms.uPrint.value = 1; });
    const nBoxes = isMobile ? 9 : 12;
    const colsN = isMobile ? 3 : 4;
    const collBoxes = [];
    // posizioni della scultura finale: gradoni sfalsati e ruotati
    const sculpt = [];
    const lv = [[-1.7, 0, -0.9, 0], [0, 0, -0.9, 0], [1.7, 0, -0.9, 0], [-1.7, 0, 0.35, 0], [0, 0, 0.35, 0], [1.7, 0, 0.35, 0],
      [-0.85, 1, -0.55, Math.PI / 2], [0.85, 1, -0.55, Math.PI / 2], [-0.85, 1, 0.45, 0.2], [0.85, 1, 0.45, -0.2], [0, 2, -0.3, 0.6], [0, 2, 0.7, -0.4]];
    for (let i = 0; i < nBoxes; i++) {
      const src = variants[i % variants.length];
      const bx = i === 0 ? src : buildFoldBox({ layout: smallL, shared: src.shared });
      if (bx !== src) bx.print = src.print;
      bx.setFold(1);
      const col = i % colsN, row = Math.floor(i / colsN);
      const rowsN = Math.ceil(nBoxes / colsN);
      const gp = new THREE.Vector3((col - (colsN - 1) / 2) * 2.6, 0, (row - (rowsN - 1) / 2) * 2.35);
      const s = sculpt[i] || lv[i % lv.length];
      const sp = new THREE.Vector3(s[0], s[1] * (smallL.H + smallL.t), s[2]);
      const holder = new THREE.Group();
      holder.add(bx.group);
      holder.userData = { grid: gp, sculpt: sp, rot: s[3], i, col, row, user: { v: 0 }, box: bx };
      coll.add(holder);
      collBoxes.push(holder);
    }
    // manifesto finale: un foglio a quattro ante che si distende e rivela il titolo
    const posterCanvas = document.createElement('canvas');
    posterCanvas.width = 4096; posterCanvas.height = 1594;
    {
      const c2 = posterCanvas.getContext('2d');
      c2.fillStyle = C.ink; c2.fillRect(0, 0, 4096, 1594);
      c2.fillStyle = C.paper;
      c2.font = `800 400px ${FONT.display}`;
      if ('letterSpacing' in c2) c2.letterSpacing = '-16px';
      c2.fillText('FOLD.', 110, 470);
      const w1 = c2.measureText('FOLD. ').width;
      c2.fillStyle = C.fluo;
      c2.fillText('THINK', 110 + w1, 470);
      c2.fillStyle = C.paper;
      c2.fillText('OUTSIDE THE BOX.', 110, 860);
      c2.font = `500 56px ${FONT.mono}`;
      if ('letterSpacing' in c2) c2.letterSpacing = '6px';
      c2.fillText('FROM FLAT TO EXTRAORDINARY', 120, 1120);
      c2.fillRect(120, 990, 3850, 6);
    }
    const posterTex = new THREE.CanvasTexture(posterCanvas);
    posterTex.colorSpace = THREE.SRGBColorSpace; posterTex.anisotropy = 8;
    const poster = accordion({ n: 4, pw: 2.7, h: 4.2, front: paperM, back: kraftM, textTex: new THREE.MeshStandardMaterial({ map: posterTex, roughness: 0.55 }) });
    poster.group.position.set(-5.4, 0, -4.2);
    coll.add(poster.group);
    progress(0.92);

    /* ---------------- zone: si disegna solo ciò che serve ---------------- */
    const zoneFn = zones([
      { group: hero, from: 0, to: R('beyond', 0.28) },
      { group: beyond, from: R('reveal', 0.55), to: R('architecture', 0.45) },
      { group: arch, from: R('beyond', 0.7), to: R('material', 0.35) },
      { group: matZone, from: R('architecture', 0.75), to: R('custom', 0.2) },
      { group: custom, from: R('material', 0.7), to: R('collection', 0.35) },
      { group: coll, from: R('custom', 0.65), to: 1.01 },
    ]);

    /* ---------------- camera ---------------- */
    const K = (id, f, pos, target, o = {}) => ({ p: R(id, f), pos, target, fov: o.fov ?? 24, hold: o.hold, m: o.m });
    const top = isMobile ? [0, 15.2, 0.8] : [netCx - 2.6, 17.6, netCz + 0.75];
    const topT = isMobile ? [0, 0, netCz - 0.55] : [netCx - 2.6, 0, netCz];
    const rig = new CameraRig(camera, [
      K('sheet', 0, top, topT, { hold: true, m: { shift: -0.04 } }),
      K('sheet', 0.75, [top[0] + 0.3, top[1] - 1.4, top[2] + 0.9], [topT[0] + 0.3, 0, topT[2] + 0.2], { m: { pos: [0.2, 13.8, 2.2], target: [0, 0, -1.0], shift: 0.02 } }),
      K('fold', 0.55, [2.8, 8.4, 7.6], [0, 0.35, -0.7], { m: { pos: [2.6, 8.6, 8.2], target: [0, 0.4, -0.8] } }),
      K('fold', 1, [4.9, 4.7, 6.6], [0, 0.55, -0.15], { m: { pos: [4.6, 5.2, 7.4], target: [0, 0.6, -0.2] } }),
      K('box', 0.55, [-0.6, 3.0, 5.9], [0, 0.6, 0], { m: { pos: [-0.6, 3.6, 6.8], target: [0, 0.6, 0] } }),
      K('box', 1, [-4.1, 3.1, 4.4], [0, 0.6, 0], { m: { pos: [-4.6, 3.8, 5.2], target: [0, 0.6, 0] } }),
      K('reveal', 0.32, [-1.6, 3.9, 4.4], [0, 0.85, -0.45], { m: { pos: [-1.8, 4.6, 5.4], target: [0, 0.9, -0.5] } }),
      K('reveal', 0.7, [0.35, 2.55, 2.2], [0, 1.0, -0.75], { m: { pos: [0.4, 3.0, 3.0], target: [0, 1.05, -0.8] } }),
      K('reveal', 1, [0.95, 1.85, 1.0], [0.05, 0.62, -0.2], { m: { pos: [1.0, 2.1, 1.4], target: [0.05, 0.6, -0.3] } }),
      K('beyond', 0.1, [5.6, 5.0, 6.8], [7.3, 0.2, 0], { m: { pos: [6.2, 5.6, 8.4], target: [7.1, 0.2, 0] } }),
      K('beyond', 0.36, [9.3, 4.8, 6.4], [10.0, 0.15, 0], { m: { pos: [9.6, 5.4, 8], target: [10.1, 0.2, 0] } }),
      K('beyond', 0.62, [12.6, 4.8, 6.4], [13.3, 0.15, 0], { m: { pos: [12.8, 5.4, 8], target: [13.4, 0.2, 0] } }),
      K('beyond', 0.86, [15.6, 4.8, 6.4], [16.3, 0.4, 0], { m: { pos: [15.9, 5.4, 8], target: [16.4, 0.4, 0] } }),
      K('beyond', 1, [17.6, 3.4, 4.2], [21, 1.6, 0], { m: { pos: [17.4, 3.6, 4.8], target: [21, 1.6, 0] } }),
      K('architecture', 0.22, [19.4, 2.05, 0], [26, 1.75, 0], { fov: 30 }),
      K('architecture', 0.55, [23.6, 1.9, 0], [30, 1.7, 0], { fov: 32 }),
      K('architecture', 0.84, [27.6, 2.0, 0.1], [33.5, 1.5, 0], { fov: 30 }),
      K('architecture', 1, [32.4, 3.0, 1.8], [37.2, 0.2, 0], { fov: 26 }),
      K('material', 0.12, [36.0, 1.45, 2.5], [36.8, 0.0, -0.1], { fov: 24, m: { pos: [36.6, 2.8, 4.0], target: [36.9, 0, 0] } }),
      K('material', 0.88, [41.6, 1.45, 2.5], [41.2, 0.0, -0.1], { m: { pos: [41.2, 2.8, 4.0], target: [41.1, 0, 0] } }),
      K('material', 1, [43.2, 2.6, 4.4], [45.6, 0.5, 0]),
      K('custom', 0.18, [46, 3.0, 6.6], [46.35, 0.72, 0], { hold: true, m: { pos: [46, 3.6, 6.6], target: [46, 0.6, 0], shift: 0.26 } }),
      K('custom', 0.84, [46.2, 2.9, 6.4], [46.35, 0.72, 0], { hold: true, m: { pos: [46.2, 3.5, 6.4], target: [46, 0.6, 0], shift: 0.26 } }),
      K('collection', 0.35, [52.6, 11.5, 13.6], [56, -0.2, 0.2], { m: { pos: [55.4, 15.5, 13], target: [56, -0.2, 0.4] } }),
      K('collection', 1, [59.2, 10.4, 13.4], [56, 0.1, 0.2], { m: { pos: [56.8, 14.5, 13], target: [56, 0.1, 0.4] } }),
      K('final', 0.55, [56.4, 6.8, 14.4], [56, 1.7, -1.6], { m: { pos: [56, 8.2, 21], target: [56, 1.9, -1.6] } }),
      K('final', 1, [56, 7.6, 19.2], [56, 1.9, -2], { m: { pos: [56, 9.4, 26], target: [56, 2.1, -2] } }),
    ], { parallax: [0.18, 0.12], parallaxTarget: 0.25, maxFov: 52, mobileShift: 0.15, fitAmount: 0.5 });

    /* ---------------- interazioni ---------------- */
    const beatIs = (...ids) => () => ids.includes(tl.active.id);
    const picker = createPicker(stage, {
      enabled: beatIs('beyond', 'collection', 'reveal'),
      onPick: (o) => {
        const u = o.userData.pack ? o.userData.pack.user : o.userData.user;
        if (!u) return;
        gsap.to(u, { v: u.v > 0.5 ? 0 : 1, duration: reducedMotion ? 0.01 : 1.1, ease: 'power3.inOut' });
      },
    });
    pk.forEach((o) => picker.add(o.group));
    collBoxes.forEach((h) => picker.add(h));
    const heroUser = { v: 0 };
    box.group.userData.user = heroUser;
    picker.add(box.group);

    createDrag({
      enabled: beatIs('custom'),
      onDrag: (dx) => { cState.drag += dx * Math.PI * 2.2; },
    });
    const syncButtons = () => $$('[data-set]').forEach((btn) => btn.setAttribute('aria-pressed', String(design[btn.dataset.set] === btn.dataset.value)));
    $$('[data-set]').forEach((btn) => btn.addEventListener('click', () => {
      design[btn.dataset.set] = btn.dataset.value;
      cBox.setDesign(design);
      syncButtons();
      // piccola spinta di rotazione: la nuova grafica si mostra su un'altra faccia
      gsap.to(cState, { drag: cState.drag + 0.6, duration: 0.9, ease: 'power3.out' });
    }));
    const foldIn = $('[data-fold]'), foldOut = $('[data-fold-out]');
    foldIn.addEventListener('input', () => { cState.foldTarget = foldIn.value / 100; foldOut.textContent = `${foldIn.value}%`; });
    $('[data-replay]').addEventListener('click', () => { tl.seek(0); setTimeout(() => ctx.demo.play(), 60); });

    // voci delle liste sincronizzate con la scena
    const listBeyond = $$('[data-list="beyond"] li');
    const listMat = $$('[data-list="material"] li');
    const setActive = (list, i) => list.forEach((li, k) => li.classList.toggle('is-active', k === i));

    /* ---------------- intro: le linee si disegnano da sole al caricamento ---------------- */
    const intro = { v: reducedMotion ? 1 : 0 };
    if (!reducedMotion) gsap.to(intro, { v: 1, duration: 2.6, ease: 'power2.inOut', delay: 0.5 });

    const bg = new THREE.Color(), paperC = new THREE.Color(C.paper), darkC = new THREE.Color('#1d1b19');
    const focus = new THREE.Vector3();
    const tmp = new THREE.Vector3();
    progress(1);

    return {
      update(p, time, dt, pointer) {
        zoneFn(p);
        rig.update(p, dt, pointer);

        // luce: segue il punto osservato; nella zona materia diventa radente e scorre sui campioni
        focus.copy(rig.target);
        const rake = env(p, R('architecture', 0.85), R('material', 0.1), R('material', 0.9), R('custom', 0.1));
        const rakeX = lerp(-2.6, 2.8, seg(p, R('material', 0.05), R('material', 0.95), (x) => x));
        tmp.set(lerp(-3.5, -3.6, rake), lerp(8.5, 1.5, rake), lerp(5, 0.9, rake));
        key.position.copy(focus).add(tmp);
        key.target.position.copy(focus);
        key.intensity = lerp(2.4, 5.5, rake);
        hemi.intensity = lerp(0.55, 0.05, rake);
        scene.environmentIntensity = lerp(1, 0.3, rake);
        // il laboratorio dei materiali si spegne: resta solo la luce radente
        bg.copy(paperC).lerp(darkC, rake);
        scene.background.copy(bg); scene.fog.color.copy(bg);
        table.material.color.setScalar(lerp(1, 0.22, rake));

        /* 1-4 · eroe */
        if (hero.visible) {
          const draw = Math.max(intro.v * 0.62, 0.62 + 0.4 * seg(p, R('sheet', 0.05), R('sheet', 0.7)));
          drawU.value = draw;
          const f = seg(p, R('sheet', 0.72), R('fold', 1), (x) => x);
          const open = Math.max(seg(p, R('reveal', 0.08), R('reveal', 0.55)), heroUser.v);
          box.setFold(f, open);
          printU.value = seg(p, R('box', 0.05), R('box', 0.9), (x) => x);
          headline.material.opacity = 1 - seg(p, R('sheet', 0.9), R('fold', 0.4));
          figLabel.material.opacity = 1 - seg(p, R('fold', 0.2), R('fold', 0.5));
          crops.material.opacity = 1 - seg(p, R('fold', 0.1), R('fold', 0.5));
          // l'inserto e il prodotto vengono inseriti prima della chiusura del coperchio
          const ins = seg(f, 0.5, 0.62);
          insert.visible = ins > 0.001;
          insert.position.set(0, lerp(2.6, H * 0.46, ins), 0);
          const put = seg(f, 0.56, 0.7);
          const lift = seg(p, R('reveal', 0.3), R('reveal', 0.85));
          product.visible = put > 0.001;
          product.position.set(0, lerp(3.2, H * 0.46 + 0.29, put) + lift * 0.55, 0);
          gem.rotation.y = (reducedMotion ? 0 : time * 0.25) + p * 9;
          gem.rotation.x = p * 3;
          ring.rotation.z = p * 4 + (reducedMotion ? 0 : time * 0.15);
          productShadow.position.set(0, H * 0.46 + 0.04, 0);
          productShadow.material.opacity = 0.4 * put * (1 - lift * 0.6);
          productShadow.visible = put > 0.01;
          lidText.material.opacity = seg(p, R('reveal', 0.2), R('reveal', 0.5));
        }

        /* 5 · quattro meccanismi: si aprono quando la camera li raggiunge */
        if (beyond.visible) {
          let near = -1, best = 9;
          pk.forEach((o, i) => {
            const c = R('beyond', 0.12 + i * 0.25);
            const s = env(p, c - 0.03, c + 0.004, c + 0.05, c + 0.08);
            const hov = picker.hovered === o.group ? 0.06 : 0;
            o.set(clamp01(Math.max(s, o.user.v)));
            o.group.position.y = hov;
            const d = Math.abs(p - (c + 0.025));
            if (d < best) { best = d; near = i; }
          });
          setActive(listBeyond, near);
        }

        /* 6 · architettura */
        if (arch.visible) {
          const a0 = R('architecture', 0), a1 = R('architecture', 1);
          stacks.forEach((m) => {
            const { from, to, idx } = m.userData;
            const s = seg(p, lerp(R('beyond', 0.82), a0 + (a1 - a0) * 0.2, idx / 16), lerp(R('beyond', 0.92), a0 + (a1 - a0) * 0.32, idx / 16));
            m.position.lerpVectors(from, to, s);
            m.position.y += Math.sin(s * Math.PI) * 0.9;
            m.rotation.y = (1 - s) * 0.5;
          });
          const camX = camera.position.x;
          // la parete sinistra si piega a zig-zag man mano che la camera passa, la destra si distende
          wallL.set(lerp(0.12, 1.0, smooth((camX - 21) / 8)));
          wallR.set(lerp(1.15, 0.0, smooth((camX - 21.5) / 5.5)));
          ribbon.set(lerp(0.95, 0.42, smooth((camX - 20) / 10)));
          // i mattoni del muro di fondo scorrono avanti e indietro in fila: il muro si apre come un'anta modulare
          const opn = seg(p, R('architecture', 0.6), R('architecture', 0.95));
          bricks.userData.base.forEach((v, i) => {
            const side = Math.sign(v.z || 1);
            const k = smooth((opn - Math.abs(v.z) * 0.04) / 0.8) * (Math.abs(v.z) < 1.6 ? 1 : 0.25);
            mtx.makeTranslation(v.x - k * 0.9 * (Math.abs(v.z) < 1.6 ? 1 : 0), v.y, v.z + side * k * 2.2);
            bricks.setMatrixAt(i, mtx);
          });
          bricks.instanceMatrix.needsUpdate = true;
        }

        /* 7 · materia */
        if (matZone.visible) {
          let best = 9, idx = 0;
          cards.forEach((g, i) => {
            const d = g.position.x - focus.x;
            const k = Math.exp(-d * d * 1.4);
            g.children[0].position.y = 0.015 + k * 0.16;
            g.children[0].rotation.z = -k * 0.22;
            if (Math.abs(d) < best) { best = Math.abs(d); idx = i; }
          });
          setActive(listMat, idx);
          if (!reducedMotion) { motes.rotation.y = time * 0.02; motes.position.y = 1.1 + Math.sin(time * 0.3) * 0.05; }
        }

        /* 8 · su misura */
        if (custom.visible) {
          cState.fold += (cState.foldTarget - cState.fold) * Math.min(1, dt * 6);
          cBox.setFold(cState.fold, 0);
          spin.rotation.y = -0.5 + seg(p, R('custom', 0), R('custom', 1), (x) => x) * Math.PI * 1.6 + cState.drag;
        }

        /* 9-10 · collezione e scultura */
        if (coll.visible) {
          const l = tl.local('collection');
          const toS = seg(p, R('final', 0.0), R('final', 0.62), (x) => x);
          collBoxes.forEach((h) => {
            const { grid, sculpt: sp, rot, col, row, i, user, box: bx } = h.userData;
            const ph = (col + row) * 0.09;
            const wave = env(l, ph + 0.05, ph + 0.28, ph + 0.48, ph + 0.7);
            const s = smooth((toS - i * 0.035) / 0.6);
            const hov = picker.hovered === h ? 0.05 : 0;
            h.position.lerpVectors(grid, sp, s);
            h.position.y += Math.sin(s * Math.PI) * 1.2 + hov;
            h.rotation.y = rot * s;
            bx.setFold(1, clamp01(Math.max(wave * 0.85, user.v) * (1 - s)));
          });
          poster.set(lerp(1.25, 0, seg(p, R('final', 0.12), R('final', 0.72))));
        }
      },
    };
  },
});
