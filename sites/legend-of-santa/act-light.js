// Porta + Atto I · La luce: la porta nella neve, il buio, la luce toccata che diventa stella, Myra all'alba.
// Versione 2: materiali PBR procedurali (pietra, quercia, intonaco, acciottolato, neve), rilievi veri, ombre, lanterne con luce reale.
import * as THREE from 'three';
import { V, rng, smooth, lerp, instanced, snowy, glowSprite, ease } from './world.js';
import { stoneTexture, woodTexture, plasterTexture, cobbleTexture, snowTexture } from './textures.js';
import { boxUV, rep, houseGeometry, domeGeometry, pineGeometry, lanternPost, boatGeometry, heightNoise } from './scenery.js';

export function buildLight(ctx) {
  const group = new THREE.Group();
  const r = rng(101);
  const TS = ctx.mobile ? 256 : 512;
  const noise = heightNoise(7);
  const pbr = (set, rx, ry, extra = {}) => new THREE.MeshStandardMaterial({ ...rep(set, rx, ry), roughness: 1, ...extra });
  const shadow = (o, cast = true, recv = true) => { o.traverse?.((m) => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = recv; } }); o.castShadow = cast; o.receiveShadow = recv; return o; };

  const stoneT = stoneTexture(TS), woodT = woodTexture(TS), plasterT = plasterTexture(TS), cobbleT = cobbleTexture(TS), snowT = snowTexture(TS);
  const earthT = plasterTexture(TS, 55, [0.66, 0.54, 0.38], [0.46, 0.37, 0.25]);
  const tileT = plasterTexture(TS, 77, [0.74, 0.36, 0.21], [0.5, 0.21, 0.13]);
  const warmStoneT = plasterTexture(TS, 91, [0.86, 0.76, 0.6], [0.68, 0.56, 0.4]);

  // ---------- la porta ----------
  const door = new THREE.Group();
  const iron = new THREE.MeshStandardMaterial({ color: 0x232327, roughness: 0.42, metalness: 0.9 });
  const stoneMat = snowy(pbr(stoneT, 0.38, 0.38), { amount: 1.1 });
  const woodMat = pbr(woodT, 0.4, 0.2);
  const W = 2.6, H = 4.2;
  // arco di pietra: spalle, cornice in rilievo e chiave di volta
  const arch = new THREE.Shape();
  arch.moveTo(-W / 2 - 0.55, 0); arch.lineTo(-W / 2 - 0.55, H - 0.4); arch.absarc(0, H - 0.4, W / 2 + 0.55, Math.PI, 0, true); arch.lineTo(W / 2 + 0.55, 0); arch.lineTo(W / 2, 0); arch.lineTo(W / 2, H - 0.4);
  arch.absarc(0, H - 0.4, W / 2, 0, Math.PI, false); arch.lineTo(-W / 2, 0); arch.closePath();
  const archGeo = new THREE.ExtrudeGeometry(arch, { depth: 0.9, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 32 });
  archGeo.translate(0, 0, -0.45);
  door.add(new THREE.Mesh(archGeo, stoneMat));
  const mould = new THREE.Shape();
  mould.absarc(0, H - 0.4, W / 2 + 0.75, Math.PI, 0, true); mould.lineTo(W / 2 + 0.55, H - 0.4); mould.absarc(0, H - 0.4, W / 2 + 0.55, 0, Math.PI, false); mould.closePath();
  const mouldGeo = new THREE.ExtrudeGeometry(mould, { depth: 0.14, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, curveSegments: 32 });
  mouldGeo.translate(0, 0, 0.45);
  door.add(new THREE.Mesh(mouldGeo, stoneMat));
  const key = new THREE.Mesh(boxUV(0.55, 0.8, 0.3), stoneMat); key.position.set(0, H + W / 2 + 0.05, 0.5); door.add(key);
  for (const s of [-1, 1]) { const plinth = new THREE.Mesh(boxUV(0.95, 0.45, 1.1), stoneMat); plinth.position.set(s * (W / 2 + 0.28), 0.22, 0.05); door.add(plinth); }
  const step = new THREE.Mesh(boxUV(W + 1.8, 0.2, 1.4), stoneMat); step.position.set(0, 0.0, 0.7); door.add(step);
  const step2 = new THREE.Mesh(boxUV(W + 2.6, 0.2, 1.1), stoneMat); step2.position.set(0, -0.1, 1.2); door.add(step2);
  // due ante di quercia: assi, fasce di ferro con borchie, anelli
  const leafShape = () => {
    const s = new THREE.Shape();
    s.moveTo(0, 0); s.lineTo(W / 2, 0); s.lineTo(W / 2, H - 0.4);
    for (let i = 0; i <= 24; i++) { const a = (i / 24) * (Math.PI / 2); s.lineTo((W / 2) * Math.cos(a), H - 0.4 + (W / 2) * Math.sin(a)); }
    s.lineTo(0, H - 0.4 + W / 2); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1, curveSegments: 16 });
    g.translate(0, 0, -0.07);
    return g;
  };
  const studGeo = new THREE.SphereGeometry(0.028, 8, 6);
  const leaves = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * W / 2, 0, 0);
    const leaf = new THREE.Mesh(leafShape(), woodMat);
    leaf.scale.x = side; leaf.position.x = -side * W / 2;
    pivot.add(leaf);
    const studs = [];
    for (const y of [0.75, 1.45, 2.3, 3.05]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(W / 2 - 0.06, 0.12, 0.03), iron);
      band.position.set(-side * (W / 4 - 0.03), y, 0.085);
      pivot.add(band);
      const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.22, 8), iron); hinge.position.set(-side * 0.03, y, 0.09); pivot.add(hinge);
      for (let k = 0; k < 9; k++) studs.push({ x: -side * (0.18 + k * ((W / 2 - 0.34) / 8)), y: y + 0.03, z: 0.105, s: 1 });
      for (let k = 0; k < 9; k++) studs.push({ x: -side * (0.18 + k * ((W / 2 - 0.34) / 8)), y: y - 0.03, z: 0.105, s: 1 });
    }
    pivot.add(instanced(studGeo, iron, studs));
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 20), iron); plate.rotation.x = Math.PI / 2; plate.position.set(-side * (W / 2 - 0.3), 1.85, 0.1); pivot.add(plate);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.024, 10, 28), iron); ring.position.set(-side * (W / 2 - 0.3), 1.7, 0.14); pivot.add(ring);
    door.add(pivot);
    leaves.push({ pivot, side });
  }
  const behind = new THREE.Mesh(new THREE.PlaneGeometry(W, H + 1), new THREE.MeshBasicMaterial({ color: 0xffd39a, transparent: true, opacity: 0, fog: false }));
  behind.position.set(0, H / 2, -0.3);
  door.add(behind);
  const seam = glowSprite(0xffc477, 2.2, 0.0);
  seam.position.set(0, 2.1, 0.2); seam.scale.set(0.6, 4.6, 1);
  door.add(seam);
  shadow(door);
  group.add(door);

  // campo di neve con dune vere: piatto davanti alla porta, ondulato più lontano
  const snowGeo = new THREE.PlaneGeometry(140, 140, ctx.mobile ? 110 : 190, ctx.mobile ? 110 : 190);
  snowGeo.rotateX(-Math.PI / 2);
  const sp = snowGeo.attributes.position;
  const snowH = (x, z) => { const m = smooth(5, 15, Math.hypot(x * 0.8, z - 4)); return ((noise(x * 0.045 + 3, z * 0.045, 4) - 0.5) * 3.4 + Math.sin(x * 0.21 + noise(z * .1, x * .1) * 5) * 0.12) * m - 0.05; };
  for (let i = 0; i < sp.count; i++) sp.setY(i, snowH(sp.getX(i), sp.getZ(i)));
  snowGeo.computeVertexNormals();
  const uvs = snowGeo.attributes.uv; for (let i = 0; i < uvs.count; i++) uvs.setXY(i, uvs.getX(i) * 70, uvs.getY(i) * 70);
  const snowMat = new THREE.MeshStandardMaterial({ map: snowT.map, normalMap: snowT.normalMap, roughnessMap: snowT.roughnessMap, roughness: 1, normalScale: new THREE.Vector2(0.7, 0.7) });
  for (const k of ['map', 'normalMap', 'roughnessMap']) snowMat[k].repeat.set(1, 1);
  const snowField = new THREE.Mesh(snowGeo, snowMat);
  snowField.receiveShadow = true;
  group.add(snowField);

  const doorland = new THREE.Group();
  group.add(doorland);
  // abeti veri, carichi di neve, con scala e inclinazione variabili
  const pineGeo = pineGeometry(9, 9);
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x2b1d14, roughness: 1 });
  const needleMat = snowy(new THREE.MeshStandardMaterial({ color: 0x24402f, roughness: 0.92 }), { amount: 1.5 });
  const pines = [];
  for (let i = 0; i < (ctx.mobile ? 42 : 80); i++) {
    const a = (r() - 0.5) * Math.PI * 1.7 + Math.PI, d = 11 + r() * 38;
    const x = Math.sin(a) * d * 1.3, z = Math.cos(a) * d - 6;
    if (Math.abs(x) < 5 && z > -3 && z < 12) continue; // il vialetto davanti alla porta resta libero
    const s = 0.9 + r() * 1.5;
    pines.push({ x, y: snowH(x, z) - 0.1, z, s, ry: r() * 6.28, rx: (r() - 0.5) * 0.06, rz: (r() - 0.5) * 0.06, color: new THREE.Color().setHSL(0.38 + r() * 0.04, 0.3, 0.85 + r() * 0.15) });
  }
  const pineMesh = instanced(pineGeo, [barkMat, needleMat], pines);
  pineMesh.castShadow = true; pineMesh.receiveShadow = true;
  doorland.add(pineMesh);
  // sassi sotto la neve
  const rocks = [];
  for (let i = 0; i < 50; i++) { const x = (r() - 0.5) * 70, z = (r() - 0.5) * 70 + 6; if (Math.abs(x) < 4 && z > -2) continue; rocks.push({ x, y: snowH(x, z) + 0.02, z, sx: 0.5 + r(), sy: 0.3 + r() * 0.4, sz: 0.5 + r(), ry: r() * 6 }); }
  const rockMesh = instanced(new THREE.IcosahedronGeometry(1, 2), snowy(new THREE.MeshStandardMaterial({ color: 0x4c4e55, roughness: 0.95 }), { amount: 1.4 }), rocks);
  rockMesh.castShadow = rockMesh.receiveShadow = true;
  doorland.add(rockMesh);

  // lanterne con luce vera
  const lanterns = [], lanternLights = [];
  for (const s of [-1, 1]) {
    const lp = lanternPost(2.7);
    lp.group.position.set(s * 3.4, 0, 1.7);
    group.add(lp.group);
    const fl = glowSprite(0xffb35c, 2.6, 0.85);
    fl.position.set(s * 3.4, lp.lampY + 0.02, 1.7);
    group.add(fl);
    const pl = new THREE.PointLight(0xffa85a, 0, 16, 2);
    pl.position.set(s * 3.4, lp.lampY, 1.7);
    group.add(pl);
    lanterns.push({ glow: fl, glass: lp.glass, post: lp.group });
    lanternLights.push(pl);
  }

  // ---------- Myra: città sulla costa, all'alba ----------
  const myra = new THREE.Group();
  // il terreno: terrazze con muri di sostegno a sinistra, scarpata verso il mare a destra, strada piana al centro
  const T = 1.15;
  const terraceH = (x) => { const raw = Math.max(0, (-x - 3) * 0.3) / T, f = raw - Math.floor(raw); const s = Math.min(1, Math.max(0, (f - 0.72) / 0.28)); return (Math.floor(raw) + s * s * (3 - 2 * s)) * T; };
  const groundH = (x, z) => terraceH(x) - Math.max(0, x - 22) * 0.2 + (noise(x * 0.18, z * 0.18, 3) - 0.5) * 0.35 * smooth(3, 7, Math.abs(x));
  const gGeo = new THREE.PlaneGeometry(100, 150, 150, 200);
  gGeo.rotateX(-Math.PI / 2); gGeo.translate(-10, 0, -60);
  const gp = gGeo.attributes.position;
  for (let i = 0; i < gp.count; i++) gp.setY(i, groundH(gp.getX(i), gp.getZ(i)));
  gGeo.computeVertexNormals();
  { const uv = gGeo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 22, uv.getY(i) * 30); }
  const ground = new THREE.Mesh(gGeo, pbr(earthT, 1, 1, { normalScale: new THREE.Vector2(1.2, 1.2) }));
  ground.receiveShadow = true;
  myra.add(ground);
  // la via acciottolata
  const road = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 90, 1, 1), pbr(cobbleT, 6.4 / 2.4, 90 / 2.4, { normalScale: new THREE.Vector2(1.4, 1.4) }));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0.04, -62); road.receiveShadow = true;
  myra.add(road);

  // le case: tre varianti × tre taglie, orientate verso la via; intonaco, imposte, porte, tegole
  const plasterMat = pbr(plasterT, 1, 1, { color: 0xffffff });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x2a3540, roughness: 0.18, metalness: 0.2, emissive: 0x1a2530, emissiveIntensity: 0.6 });
  const shutterMat = pbr(woodT, 1, 1, { color: 0xb9d0cf });
  const tileMat = pbr(tileT, 1, 1);
  const houseMats = [plasterMat, glassMat, shutterMat, tileMat];
  const classes = [[3.2, 3.0, 3.4], [4.4, 4.2, 4.0], [5.2, 3.2, 5.0]];
  const buckets = new Map();
  const placed = [];
  const palette = [0xffffff, 0xf8f1e6, 0xf2e6d2, 0xf6ead8, 0xe9d8bc, 0xfbf7ef];
  for (let z = -20; z > -92; z -= 3.4) {
    for (let k = 0; k < 6; k++) {
      const side = k < 3 ? -1 : 1;
      const x = side * (4.8 + (k % 3) * 5.2 + r() * 2.2);
      if (x > 9.5) continue;
      const cls = (r() * 3) | 0, variant = r() < 0.4 ? 2 : (r() < 0.5 ? 1 : 0);
      const [w0, h0, d0] = classes[cls];
      const w = w0 * (0.85 + r() * 0.3), h = h0 * (0.85 + r() * 0.35), d = d0 * (0.85 + r() * 0.3);
      const key = cls + ':' + variant;
      if (!buckets.has(key)) buckets.set(key, { geo: houseGeometry(variant, w0, h0, d0, rng(cls * 13 + variant * 7 + 1)), items: [], base: [w0, h0, d0] });
      const b = buckets.get(key);
      const zz = z + r() * 1.6;
      b.items.push({ x, y: groundH(x, zz) - 0.15, z: zz, sx: w / w0, sy: h / h0, sz: d / d0, ry: (side < 0 ? Math.PI / 2 : -Math.PI / 2) + (r() - 0.5) * 0.14, color: palette[(r() * palette.length) | 0] });
      placed.push({ x, z: zz, w: Math.max(w, d) });
    }
  }
  for (const b of buckets.values()) { const m = instanced(b.geo, houseMats, b.items); m.castShadow = m.receiveShadow = true; myra.add(m); }

  // la basilica: croce latina, cupola sul tamburo, pronao con colonne e frontone, campanile
  const basil = new THREE.Group();
  const stoneWarm = pbr(warmStoneT, 0.4, 0.4);
  const leadMat = new THREE.MeshStandardMaterial({ color: 0x7a8a84, roughness: 0.45, metalness: 0.55 });
  const nave = new THREE.Mesh(boxUV(6, 5.4, 15, 2.5), stoneWarm); nave.position.y = 2.7; basil.add(nave);
  const transept = new THREE.Mesh(boxUV(13, 4.6, 5, 2.5), stoneWarm); transept.position.set(0, 2.3, -1.5); basil.add(transept);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.9, 1.6, 32), stoneWarm); drum.position.set(0, 6.2, -1.5); basil.add(drum);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const w = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.8, 0.1), glassMat); w.position.set(Math.cos(a) * 2.78, 6.3, -1.5 + Math.sin(a) * 2.78); w.rotation.y = -a + Math.PI / 2; basil.add(w); }
  const dome = new THREE.Mesh(domeGeometry(2.75), leadMat); dome.position.set(0, 7.0, -1.5); basil.add(dome);
  const pron = new THREE.Mesh(boxUV(7, 0.5, 2.6, 2.5), stoneWarm); pron.position.set(0, 4.1, 8.4); basil.add(pron);
  const ped = new THREE.Shape(); ped.moveTo(-3.7, 0); ped.lineTo(3.7, 0); ped.lineTo(0, 1.5); ped.closePath();
  const pedMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(ped, { depth: 2.6, bevelEnabled: false }), stoneWarm); pedMesh.position.set(0, 4.35, 7.1); basil.add(pedMesh);
  const cols = [];
  for (let i = 0; i < 6; i++) cols.push({ x: -2.9 + i * 1.16, y: 1.95, z: 9.5 });
  basil.add(instanced(new THREE.CylinderGeometry(0.22, 0.27, 3.9, 16), stoneWarm, cols));
  const colCap = []; for (let i = 0; i < 6; i++) colCap.push({ x: -2.9 + i * 1.16, y: 3.98, z: 9.5 });
  basil.add(instanced(new THREE.BoxGeometry(0.6, 0.18, 0.6), stoneWarm, colCap));
  const portal = new THREE.Mesh(new THREE.BoxGeometry(1.7, 3.0, 0.2), shutterMat); portal.position.set(0, 1.6, 7.6); basil.add(portal);
  const tower = new THREE.Mesh(boxUV(2.4, 11, 2.4, 2.5), stoneWarm); tower.position.set(6.8, 5.5, 4.6); basil.add(tower);
  const towerTop = new THREE.Mesh(new THREE.ConeGeometry(1.9, 2.4, 4), pbr(tileT, 1, 1)); towerTop.rotation.y = Math.PI / 4; towerTop.position.set(6.8, 12.2, 4.6); basil.add(towerTop);
  for (const a of [0, 1, 2, 3]) { const arch2 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.4, 0.2), glassMat); arch2.position.set(6.8 + Math.sin(a * Math.PI / 2) * 1.2, 9.4, 4.6 + Math.cos(a * Math.PI / 2) * 1.2); arch2.rotation.y = a * Math.PI / 2; basil.add(arch2); }
  basil.position.set(-14, groundH(-14, -56) - 0.1, -56);
  basil.rotation.y = 0.5;
  shadow(basil);
  myra.add(basil);

  // ulivi (tronco nodoso e chioma argentea), cipressi
  const oliveParts = [];
  const trunkG = new THREE.CylinderGeometry(0.16, 0.3, 1.6, 7, 3); { const p = trunkG.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + Math.sin(y * 3.1) * 0.12); } } trunkG.translate(0, 0.8, 0);
  const leafBlobs = [];
  for (let i = 0; i < 5; i++) { const b = new THREE.IcosahedronGeometry(0.9 + r() * 0.35, 2); const p = b.attributes.position; for (let k = 0; k < p.count; k++) { const n = 1 + (noise(p.getX(k) * 2 + i, p.getY(k) * 2 + p.getZ(k), 2) - 0.5) * 0.5; p.setXYZ(k, p.getX(k) * n, p.getY(k) * n * 0.72, p.getZ(k) * n); } b.translate((r() - 0.5) * 1.3, 1.9 + r() * 0.5, (r() - 0.5) * 1.3); leafBlobs.push(b); }
  const oliveGeo = (() => { return { trunk: trunkG, leaf: leafBlobs }; })();
  const olives = [], cypress = [];
  for (let i = 0; i < 130; i++) {
    const x = -2 - r() * 34, z = -20 - r() * 74;
    if (placed.some((p) => Math.hypot(p.x - x, p.z - z) < p.w * 0.9 + 0.8)) continue;
    if (Math.abs(x) < 3.6) continue;
    const gy = groundH(x, z);
    if (r() < 0.62) olives.push({ x, y: gy - 0.05, z, s: 0.8 + r() * 0.6, ry: r() * 6 });
    else cypress.push({ x, y: gy - 0.05, z, sx: 0.9, sz: 0.9, sy: 0.8 + r() * 0.6 });
  }
  const oBark = new THREE.MeshStandardMaterial({ color: 0x4a3d33, roughness: 1 });
  const oLeaf = new THREE.MeshStandardMaterial({ color: 0x5f7a4e, roughness: 0.8 });
  { const trunkM = instanced(oliveGeo.trunk, oBark, olives); trunkM.castShadow = true; myra.add(trunkM);
        for (const lg of oliveGeo.leaf) { const m = instanced(lg, oLeaf, olives); m.castShadow = m.receiveShadow = true; myra.add(m); } }
  const cyGeo = new THREE.ConeGeometry(0.5, 4.2, 10, 8); { const p = cyGeo.attributes.position; for (let i = 0; i < p.count; i++) { const n = 1 + (noise(p.getX(i) * 3, p.getY(i) * 2, 2) - 0.5) * 0.55; p.setX(i, p.getX(i) * n); p.setZ(i, p.getZ(i) * n); } } cyGeo.translate(0, 2.1, 0); cyGeo.computeVertexNormals();
  const cyM = instanced(cyGeo, new THREE.MeshStandardMaterial({ color: 0x2f3f2a, roughness: 0.95 }), cypress); cyM.castShadow = true; myra.add(cyM);

  // il mare, la riva e le barche
  const seaU = { uTime: { value: 0 }, uSky: { value: new THREE.Color(0xf6c38a) }, uDeep: { value: new THREE.Color(0x12344a) } };
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 400, 1, 1), new THREE.ShaderMaterial({
    uniforms: seaU, fog: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(vP,1.); }',
    fragmentShader: `uniform float uTime; uniform vec3 uSky, uDeep; varying vec3 vP;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){
        vec2 p = vP.xz;
        float w = n(p*.35+vec2(uTime*.25,uTime*.1))*.6 + n(p*1.1-vec2(uTime*.4,0.))*.3 + n(p*3.2+uTime*.6)*.1;
        vec3 view = normalize(cameraPosition - vP);
        vec3 nn = normalize(vec3((n(p*1.3+uTime*.5)-.5)*.9, 1., (n(p*1.3-uTime*.5+9.)-.5)*.9));
        float fres = pow(1. - max(dot(view, nn), 0.), 3.);
        vec3 sunDir = normalize(vec3(.55,.12,-1.));
        float spec = pow(max(dot(reflect(-sunDir, nn), view), 0.), 90.);
        float far = smoothstep(10.,170.,length(p-cameraPosition.xz));
        vec3 c = mix(uDeep, uDeep*1.6+vec3(.02,.05,.06), w);
        c = mix(c, uSky*.85, fres*.75 + far*.55);
        c += vec3(1.,.8,.5) * spec * 3.;
        gl_FragColor = vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  }));
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(212, -0.4, -60);
  myra.add(sea);
  const boatGeo = boatGeometry();
  const boatMat = pbr(woodT, 0.5, 0.5, { color: 0xd9c2a0 });
  const boats = [];
  for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(boatGeo, boatMat); b.position.set(30 + r() * 38, -0.28, -28 - r() * 70); b.rotation.y = r() * 6.28; b.scale.setScalar(0.8 + r() * 0.4); b.castShadow = true; b.userData.p = r() * 10; boats.push(b); myra.add(b); }
  group.add(myra);

  // ---------- la luce nel buio e la stella ----------
  const burst = (() => {
    const n = 900;
    const g = new THREE.BufferGeometry();
    const p = new Float32Array(n * 3), dir = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const v = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize();
      // le punte della stella: più particelle lungo 5 direzioni
      if (i % 3 === 0) { const a = ((i % 5) / 5) * Math.PI * 2 + Math.PI / 2; v.set(Math.cos(a), Math.sin(a), (r() - 0.5) * 0.2).normalize(); }
      dir.set([v.x * (0.4 + r()), v.y * (0.4 + r()), v.z * (0.4 + r())], i * 3);
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('dir', new THREE.BufferAttribute(dir, 3));
    const u = { uT: { value: 0 }, uTime: { value: 0 } };
    const m = new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: `attribute vec3 dir; uniform float uT, uTime; varying float vA;
        void main(){ float e = 1. - pow(1. - uT, 3.); vec3 p = dir * e * 3.2; p.y -= uT*uT*.6;
          vec4 mv = modelViewMatrix * vec4(p,1.); gl_Position = projectionMatrix*mv; vA = (1.-uT) * step(.001,uT); gl_PointSize = 70. * (1.-uT*.6) / -mv.z; }`,
      fragmentShader: 'varying float vA; void main(){ float a = smoothstep(.5,0.,length(gl_PointCoord-.5))*vA; gl_FragColor = vec4(vec3(1.,.82,.5)*a, a); }',
    });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false;
    return { pts, u };
  })();
  group.add(burst.pts);
  const lightHome = V(0, 1.7, -16);
  burst.pts.position.copy(lightHome);

  const state = { open: 0, touched: false, touchT: -1, time: 0 };
  ctx.pick.register(() => ctx.guide.core, () => {
    if (ctx.act !== 0 || state.touched) return false;
    state.touched = true; state.touchT = state.time;
    ctx.sound.bell(1.4); ctx.sound.shimmer();
    ctx.release('light');
    return true;
  });

  return {
    group,
    get touched() { return state.touched; },
    setOpen(v) { state.open = v; },
    update(t, dt, time) {
      state.time = time;
      const o = ease(Math.min(1, state.open));
      leaves.forEach(({ pivot, side }) => { pivot.rotation.y = -side * o * 1.75; });
      behind.material.opacity = o * 0.9;
      seam.material.opacity = (1 - o) * 0.55 + Math.sin(time * 1.7) * 0.05;
      lanterns.forEach((l, i) => { const fl = 0.85 + Math.sin(time * 9 + i * 2) * 0.08 + Math.sin(time * 23 + i) * 0.04; l.glow.material.opacity = 0.8 * fl; l.glass.emissiveIntensity = 4.5 * fl; });
      door.visible = snowField.visible = doorland.visible = t < 0.2;
      lanternLights.forEach((pl, i) => { pl.intensity = 55 * (1 - smooth(0.05, 0.15, t)) * (0.9 + Math.sin(time * 9 + i * 2) * 0.06); });
      myra.visible = t > 0.45;
      seaU.uTime.value = time;
      // la stella: esplode dal tocco
      const bt = state.touchT > 0 ? Math.min(1, (time - state.touchT) / 2.6) : 0;
      burst.u.uT.value = bt;
      // la luce guida
      const g = ctx.guide;
      const appear = smooth(0.08, 0.2, t);
      const dawn = smooth(0.55, 0.75, t);
      const star = state.touched ? Math.min(1, (time - state.touchT) / 1.4) : 0;
      g.pos.copy(lightHome);
      g.pos.y += Math.sin(time * 1.3) * 0.08;
      // dopo la sosta la stella si alza e precede la camera su Myra
      const lift = smooth(0.55, 1, t);
      g.pos.set(lerp(g.pos.x, -2, lift), lerp(g.pos.y, 6 + Math.sin(time) * 0.2, lift), lerp(g.pos.z, -78, lift));
      g.color.setHex(0xffd08a);
      g.size = (0.25 + appear * 0.75) * (1 + star * 0.6) * (1 + Math.sin(time * 2.2) * 0.06) * (1 - dawn * 0.25);
      g.power = appear * (1 + star) * (1 - dawn * 0.4);
      g.visible = t > 0.06;
      g.pulse = !state.touched && t > 0.4 && t < 0.56 ? 1 : 0;
    },
    cam(t, out, time, pointer) {
      // prima della porta (t = 0) → dentro il buio → la luce → in volo su Myra
      const o = ease(Math.min(1, state.open));
      const a = V(0, 1.75, 7.5 - o * 3.2);
      const b = V(0, 1.7, -4);
      const c = V(0, 1.7, -12.4);
      const d = V(0.4, 5.2, -30);
      const e = V(-1.5, 7.5, -62);
      let p, look;
      if (t < 0.12) { const k = ease(t / 0.12); p = a.clone().lerp(b, k); look = V(0, 1.9 - k * 0.2, -10); }
      else if (t < 0.5) { const k = ease((t - 0.12) / 0.38); p = b.clone().lerp(c, k); look = lightHome.clone(); }
      else if (t < 0.56) { p = c.clone(); look = lightHome.clone(); }
      else if (t < 0.8) { const k = ease((t - 0.56) / 0.24); p = c.clone().lerp(d, k); look = lightHome.clone().lerp(V(-3, 3, -60), k); }
      else { const k = ease((t - 0.8) / 0.2); p = d.clone().lerp(e, k); look = V(-3, 3, -60).lerp(V(-2, 5, -110), k); }
      p.x += pointer.sx * 0.35; p.y += pointer.sy * 0.2;
      out.pos.copy(p); out.look.copy(look); out.fov = 42;
    },
    env(t, e) {
      const dark = smooth(0.06, 0.16, t) * (1 - smooth(0.56, 0.74, t));
      const dawn = smooth(0.56, 0.8, t);
      // notte di neve → buio pieno → alba dorata
      e.top.setHex(0x050a1c).lerp(new THREE.Color(0x000000), dark).lerp(new THREE.Color(0x2b3d6b), dawn);
      e.mid.setHex(0x0f1d3d).lerp(new THREE.Color(0x000000), dark).lerp(new THREE.Color(0xd98f6a), dawn);
      e.bot.setHex(0x1d2a4a).lerp(new THREE.Color(0x000000), dark).lerp(new THREE.Color(0xffcf94), dawn);
      e.sunCol.setRGB(1.0, 0.62, 0.32).multiplyScalar(dawn);
      e.sunDir.set(0.55, 0.12, -1).normalize();
      e.stars = 1 - Math.max(dark, dawn);
      e.fogColor.copy(e.bot).lerp(e.mid, 0.4);
      e.fogDensity = lerp(0.028, 0.2, dark) * (1 - dawn) + 0.005 * dawn;
      e.snow = 1 - smooth(0.06, 0.14, t);
      e.hemiSky.setHex(0x6d82b8).lerp(new THREE.Color(0xffe0b8), dawn);
      e.hemiGround.setHex(0x1a2238).lerp(new THREE.Color(0x5a4630), dawn);
      e.hemi = lerp(0.55, 0.02, dark) * (1 - dawn) + 1.25 * dawn;
      e.sun = 2.6 * dawn;
      e.sunColor.setHex(0xffc58a);
      e.snowCover = 0;
      e.exposure = 1;
      e.envI = lerp(0.35, 0.12, dark) * (1 - dawn) + 0.9 * dawn;
      e.envDawn = dawn > 0.5 ? 1 : 0;
      e.bloom = lerp(0.6, 0.9, dark) * (1 - dawn) + 0.45 * dawn;
      e.vig = 0.6;
      // luna di notte (ombre lunghe e fredde), sole basso all'alba
      e.shadowDir.set(-0.5, 0.65, 0.55).lerp(new THREE.Vector3(0.7, 0.28, -0.6), dawn).normalize();
    },
  };
}
