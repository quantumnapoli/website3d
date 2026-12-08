// Il bagno segreto, nell'angolo in fondo a sinistra, dietro la parete dei prodotti.
// Da fuori è una stanza chiusa con il tetto: la sua porta è una libreria piena di prodotti, con un libro rosso che
// sporge. Tirato il libro, la libreria gira sul cardine, il tetto si alza come il coperchio di una scatola e la
// parete davanti scende nel pavimento: la stanza si apre come una casa delle bambole.
// Dentro: una vasca piena di palline rosse e blu con una paperella, un water d'oro con lo sciacquone, uno specchio
// tondo al neon che si appanna e su cui un dito scrive "ciao", due anelli al neon come i due bottoni, asciugamani,
// carta igienica, una pianta. Ogni oggetto si clicca.
import * as THREE from 'three';
import { rbox, lathe, sph, cyl, torus, mk, group, canvasTex, rng } from './clay.js';
import * as F from './models/furniture.js';

/* ---------------- texture ---------------- */
// piastrelle diritte blu, fuga chiara: la texture copre 1,2 × 1,2 m (4 × 8 piastrelle da 30 × 15)
function tileTexture() {
  const R = rng(31);
  return canvasTex(512, 512, (ctx, w) => {
    ctx.fillStyle = '#dfe5f5'; ctx.fillRect(0, 0, w, w);
    const cw = w / 4, ch = w / 8, gap = 5;
    for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) {
      const x = i * cw + (j % 2 ? cw / 2 : 0), y = j * ch;
      const l = 40 + R() * 8;
      const g = ctx.createLinearGradient(x, y, x, y + ch);
      g.addColorStop(0, `hsl(226 74% ${l + 6}%)`); g.addColorStop(1, `hsl(226 78% ${l - 4}%)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.roundRect(x + gap / 2, y + gap / 2, cw - gap, ch - gap, 6); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(x + gap, y + gap, cw - gap * 2, 3);
    }
  }, { repeat: [1, 1] });
}
// terrazzo chiaro con scaglie rosse, blu e nere: 1,5 m per lato
function terrazzoTexture() {
  const R = rng(17);
  return canvasTex(1024, 1024, (ctx, w) => {
    ctx.fillStyle = '#f1ede6'; ctx.fillRect(0, 0, w, w);
    const cols = ['#d81b28', '#2347e0', '#1d1d22', '#c9c2b6', '#e88f97', '#8ea4f2'];
    for (let i = 0; i < 2600; i++) {
      const x = R() * w, y = R() * w, r = 2 + Math.pow(R(), 3) * 16;
      ctx.fillStyle = cols[Math.floor(R() * cols.length)];
      ctx.beginPath();
      const n = 5 + Math.floor(R() * 3);
      for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + R() * 0.6, rr = r * (0.6 + R() * 0.5); const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
      ctx.closePath(); ctx.fill();
    }
  }, { repeat: [1, 1] });
}
// una piana di piastrelle: le UV in metri divise per la misura della texture
function plane(w, h, tex) {
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / tex, uv.getY(i) * h / tex);
  return g;
}

/**
 * @param {object} o  { root, scene, M, xl (parete sinistra), quality }
 */
export function buildBath({ root, scene, M, xl, quality = {} }) {
  const B = { x0: xl, x1: -8.5, z0: -5.5, z1: -2.3, h: 2.9, T: 0.14, doorZ: -4.45, doorW: 1.1, doorH: 2.35 };
  const cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2, W = B.x1 - B.x0, D = B.z1 - B.z0;
  const g = group(root);
  const tileMat = new THREE.MeshPhysicalMaterial({ map: tileTexture(), roughness: 0.16, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06, color: '#ffffff' });
  tileMat.map.wrapS = tileMat.map.wrapT = THREE.RepeatWrapping;
  const floorMat = new THREE.MeshStandardMaterial({ map: terrazzoTexture(), roughness: 0.32, color: '#ffffff' });
  floorMat.map.wrapS = floorMat.map.wrapT = THREE.RepeatWrapping;
  const porcelain = new THREE.MeshPhysicalMaterial({ color: '#f7f5f0', roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.05 });
  const gold = new THREE.MeshPhysicalMaterial({ color: '#e7b85c', metalness: 1, roughness: 0.17, clearcoat: 0.6, clearcoatRoughness: 0.1 });
  const TILE = 1.2;

  /* ---- pavimento e pareti ---- */
  mk(plane(W, D, 1.5), floorMat, { parent: g, pos: [cx, 0.004, cz], rot: [-Math.PI / 2, 0, 0], cast: false });
  // piastrelle sulle pareti del loft (fondo e sinistra), fino al soffitto del bagno
  mk(plane(W, B.h, TILE), tileMat, { parent: g, pos: [cx, B.h / 2, B.z0 + 0.004], cast: false });
  mk(plane(D, B.h, TILE), tileMat, { parent: g, pos: [B.x0 + 0.004, B.h / 2, cz], rot: [0, Math.PI / 2, 0], cast: false });
  // parete verso lo studio, con il vano della libreria
  const zA = B.doorZ - B.doorW / 2, zB = B.doorZ + B.doorW / 2;
  const east = [[B.z0, zA, 0, B.h], [zB, B.z1 + B.T / 2, 0, B.h], [zA, zB, B.doorH, B.h]];
  // il tratto tra la libreria e la parete davanti scende insieme a lei: da lì guarda la telecamera
  const south = group(g, [0, 0, 0]); south.userData.dynamic = true;
  east.forEach(([a, b, y0, y1], i) => {
    const par = i === 1 ? south : g;
    mk(rbox(B.T, y1 - y0, b - a, 0.03, 3), M.shell, { parent: par, pos: [B.x1, (y0 + y1) / 2, (a + b) / 2] });
    mk(plane(b - a, y1 - y0, TILE), tileMat, { parent: par, pos: [B.x1 - B.T / 2 - 0.003, (y0 + y1) / 2, (a + b) / 2], rot: [0, -Math.PI / 2, 0], cast: false });
  });
  // stipiti neri attorno alla libreria, dal lato dello studio
  for (const z of [zA - 0.03, zB + 0.03]) mk(rbox(0.06, B.doorH + 0.06, 0.06, 0.015, 2), M.black, { parent: g, pos: [B.x1 + B.T / 2 + 0.02, B.doorH / 2, z] });
  mk(rbox(0.06, 0.06, B.doorW + 0.12, 0.015, 2), M.black, { parent: g, pos: [B.x1 + B.T / 2 + 0.02, B.doorH + 0.03, B.doorZ] });

  // parete davanti: scende nel pavimento quando il bagno si apre
  mk(rbox(W + B.T / 2, B.h, B.T, 0.03, 3), M.shell, { parent: south, pos: [cx + B.T / 4, B.h / 2, B.z1] });
  mk(plane(W, B.h, TILE), tileMat, { parent: south, pos: [cx, B.h / 2, B.z1 - B.T / 2 - 0.003], rot: [0, Math.PI, 0], cast: false });

  // il tetto: un coperchio incernierato sulla parete di fondo
  const lid = group(g, [cx, B.h, B.z0]); lid.userData.dynamic = true;
  mk(rbox(W + B.T + 0.08, 0.12, D + B.T / 2 + 0.06, 0.05, 4), M.shell, { parent: lid, pos: [B.T / 4, 0.06, (D + B.T / 2) / 2 - 0.02] });
  // sul tetto: un lucernario finto, così dall'alto si capisce che lì sotto c'è qualcosa
  mk(rbox(0.9, 0.05, 0.9, 0.04, 3), M.black, { parent: lid, pos: [0.1, 0.14, D / 2] });

  /* ---- la libreria che fa da porta ---- */
  const door = group(g, [B.x1, 0, zB]); door.userData.dynamic = true;
  const DW = B.doorW - 0.02, DT = 0.2;
  mk(rbox(DT, B.doorH - 0.02, DW, 0.02, 3), M.black, { parent: door, pos: [0.02, B.doorH / 2, -DW / 2] });
  // dal lato del bagno la porta è una parete di piastrelle come le altre
  mk(plane(DW - 0.04, B.doorH - 0.06, TILE), tileMat, { parent: door, pos: [0.02 - DT / 2 - 0.003, B.doorH / 2, -DW / 2], rot: [0, -Math.PI / 2, 0], cast: false });
  const shelvesY = [0.5, 1.02, 1.54, 2.06];
  const bodyX = 0.02 + DT / 2; // faccia verso lo studio
  for (const y of shelvesY) mk(rbox(0.24, 0.035, DW - 0.1, 0.012, 2), M.white, { parent: door, pos: [bodyX + 0.1, y, -DW / 2] });
  mk(rbox(0.24, 0.035, DW - 0.1, 0.012, 2), M.white, { parent: door, pos: [bodyX + 0.1, 0.06, -DW / 2] });
  const onShelf = (obj, y, z, ry = Math.PI / 2) => { obj.position.set(bodyX + 0.1, y + 0.018, z); obj.rotation.y = ry; door.add(obj); return obj; };
  onShelf(F.books(M, { n: 6, seed: 41, lean: -0.15 }), shelvesY[0], -0.82);
  onShelf(F.books(M, { n: 5, seed: 43 }), shelvesY[2], -0.22);
  onShelf(F.books(M, { n: 3, seed: 45, stack: true }), shelvesY[3], -0.8);
  onShelf(F.headphones(M), shelvesY[1], -0.3);
  onShelf(F.photoCamera(M), shelvesY[3], -0.32, Math.PI / 2 - 0.4);
  onShelf(F.plant(M, { h: 0.42, potR: 0.08, potH: 0.14, leaves: 12, seed: 19 }), shelvesY[0], -0.28);
  // vasi lucidi, come i prodotti della parete accanto
  const vaseMat = new THREE.MeshPhysicalMaterial({ color: '#f4f2ff', roughness: 0.1, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.5, iridescenceThicknessRange: [180, 620], envMapIntensity: 1.5 });
  mk(lathe([[0, 0], [0.06, 0], [0.075, 0.08], [0.05, 0.17], [0.03, 0.22], [0.034, 0.24], [0, 0.24]], 32), vaseMat, { parent: door, pos: [bodyX + 0.1, shelvesY[1] + 0.018, -0.8] });
  mk(sph(0.07, 28, 18), vaseMat, { parent: door, pos: [bodyX + 0.1, shelvesY[2] + 0.088, -0.82] });
  // il libro rosso: sporge un poco, ed è la maniglia
  const red = group(door, [bodyX + 0.02, shelvesY[1] + 0.018, -0.62]);
  mk(rbox(0.2, 0.27, 0.05, 0.008, 2), M.red, { parent: red, pos: [0.1, 0.135, 0] });
  mk(rbox(0.006, 0.2, 0.052, 0.002, 1), M.white, { parent: red, pos: [0.2, 0.15, 0] });
  red.position.x += 0.05;
  const bookPick = mk(new THREE.BoxGeometry(0.34, 2.3, DW + 0.04), M.proxy, { parent: door, pos: [bodyX + 0.12, B.doorH / 2, -DW / 2], cast: false, receive: false, dynamic: true });
  bookPick.userData.noAO = true; bookPick.userData.bathDoor = true;

  /* ---- il tastierino a codice, sul muro accanto alla libreria (scende con il tratto di parete) ---- */
  const KZ = zB + 0.3, KY = 1.22, KX = B.x1 + B.T / 2;
  const keysG = group(south, [KX, KY, KZ]);
  mk(rbox(0.035, 0.38, 0.26, 0.012, 2), M.black, { parent: keysG, pos: [0.0175, 0, 0] });
  const ledMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff3030'), toneMapped: false });
  const keyTex = canvasTex(256, 380, (ctx, w, h) => {
    ctx.fillStyle = '#16161c'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#e7b85c'; ctx.font = '600 22px Fustat, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('CODICE', w / 2, 62);
    ctx.fillStyle = '#0a0a0e'; ctx.beginPath(); ctx.roundRect(36, 84, w - 72, 44, 8); ctx.fill();
    ctx.fillStyle = '#4d4d58'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(70 + i * 38, 106, 5, 0, 7); ctx.fill(); }
    const lab = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
    lab.forEach((c, i) => {
      const x = 44 + (i % 3) * 70, y = 156 + Math.floor(i / 3) * 52;
      ctx.fillStyle = '#2c2c36'; ctx.beginPath(); ctx.roundRect(x, y, 56, 40, 9); ctx.fill();
      ctx.fillStyle = '#f3f2ee'; ctx.font = '600 24px Fustat, system-ui, sans-serif'; ctx.fillText(c, x + 28, y + 21);
    });
  }, { aniso: 4 });
  mk(new THREE.PlaneGeometry(0.22, 0.327), new THREE.MeshBasicMaterial({ map: keyTex, toneMapped: false }), { parent: keysG, pos: [0.0362, -0.012, 0], rot: [0, Math.PI / 2, 0], cast: false });
  const led = mk(sph(0.014, 14, 10), ledMat, { parent: keysG, pos: [0.04, 0.155, 0.085], cast: false, receive: false });
  const keyPick = mk(new THREE.BoxGeometry(0.2, 0.55, 0.42), M.proxy, { parent: keysG, pos: [0.1, 0, 0], cast: false, receive: false, dynamic: true });
  keyPick.userData.noAO = true; keyPick.userData.bathDoor = true;

  /* ---- la porta del bagno vera, bianca, nel vano dietro la libreria: si apre verso l'interno ---- */
  const LW = B.doorW - 0.06;
  const leaf = group(g, [B.x1 - 0.13, 0, zA + 0.03]); leaf.userData.dynamic = true;
  mk(rbox(0.05, B.doorH - 0.05, LW, 0.012, 2), M.white, { parent: leaf, pos: [0, (B.doorH - 0.05) / 2, LW / 2] });
  for (const [py, ph] of [[0.62, 0.78], [1.62, 0.78]]) mk(rbox(0.012, ph, LW - 0.24, 0.006, 2), M.paper || M.white, { parent: leaf, pos: [0.028, py, LW / 2] });
  mk(sph(0.032, 16, 12), gold, { parent: leaf, pos: [0.07, 1.05, LW - 0.1], scale: [1.1, 1, 1] });
  mk(cyl(0.012, 0.012, 0.07, 10), gold, { parent: leaf, pos: [0.035, 1.05, LW - 0.1], rot: [0, 0, Math.PI / 2] });
  const wcTex = canvasTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#1a2a6e'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#e7b85c'; ctx.lineWidth = 6; ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#e7b85c'; ctx.font = '700 70px Fustat, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('WC', w / 2, h / 2 + 4);
  }, { aniso: 4 });
  mk(new THREE.PlaneGeometry(0.26, 0.13), new THREE.MeshBasicMaterial({ map: wcTex, toneMapped: false }), { parent: leaf, pos: [0.0266, 1.85, LW / 2], rot: [0, Math.PI / 2, 0], cast: false });

  /* ---- la vasca piena di palline ---- */
  const tub = group(g, [B.x0 + 0.5, 0, -4.35]);
  const tubGeo = lathe([[0, 0.1], [0.36, 0.1], [0.45, 0.17], [0.49, 0.38], [0.51, 0.56], [0.52, 0.6], [0.5, 0.625], [0.47, 0.6], [0.455, 0.4], [0.38, 0.22], [0, 0.2]], 64);
  mk(tubGeo, porcelain, { parent: tub, scale: [0.88, 1, 1.7] });
  for (const [x, z] of [[-0.28, -0.62], [0.28, -0.62], [-0.28, 0.62], [0.28, 0.62]]) mk(sph(0.05, 16, 12), gold, { parent: tub, pos: [x, 0.05, z] });
  // rubinetto d'oro sulla parete
  mk(cyl(0.022, 0.022, 0.26, 16), gold, { parent: tub, pos: [-0.47, 0.9, -0.55], rot: [0, 0, Math.PI / 2] });
  mk(sph(0.04, 16, 12), gold, { parent: tub, pos: [-0.36, 0.9, -0.55] });
  mk(cyl(0.02, 0.02, 0.12, 16), gold, { parent: tub, pos: [-0.36, 0.84, -0.55] });
  // le palline: istanze, ognuna con il suo posto nella vasca
  const R = rng(5);
  const rests = [];
  const BR = 0.06;
  for (const y of [0.38, 0.48, 0.58, 0.66]) {
    for (let x = -0.36; x <= 0.36; x += 0.118) for (let z = -0.74; z <= 0.74; z += 0.118) {
      const px = x + (R() - 0.5) * 0.04, pz = z + (R() - 0.5) * 0.04;
      const lim = (px / 0.37) ** 2 + (pz / 0.75) ** 2;
      if (lim > 1 || (y > 0.62 && R() < 0.45)) continue;
      rests.push(new THREE.Vector3(px, y + (R() - 0.5) * 0.03, pz));
    }
  }
  const ballMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.22, clearcoat: 0.9, clearcoatRoughness: 0.1 });
  const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(BR, 20, 14), ballMat, rests.length);
  const ballCols = ['#e8202e', '#2a55ff', '#ffffff', '#e8202e', '#2a55ff', '#ffd23f'];
  const col = new THREE.Color();
  rests.forEach((_, i) => balls.setColorAt(i, col.set(ballCols[Math.floor(R() * ballCols.length)])));
  balls.castShadow = true; balls.receiveShadow = true;
  tub.add(balls);
  // ogni pallina: da dove parte, dove arriva, quanto sale, quando
  const bs = rests.map((p) => ({ a: p.clone(), b: p.clone(), h: 0, t0: 0, d: 1, k: 1 }));
  const mtx = new THREE.Matrix4(), tmp = new THREE.Vector3(), qI = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
  const placeBalls = () => { bs.forEach((b, i) => { const u = b.k; tmp.lerpVectors(b.a, b.b, u); tmp.y += b.h * 4 * u * (1 - u); mtx.compose(tmp, qI, one); balls.setMatrixAt(i, mtx); }); balls.instanceMatrix.needsUpdate = true; };
  placeBalls();
  const tubPick = mk(new THREE.BoxGeometry(0.9, 0.75, 1.75), M.proxy, { parent: tub, pos: [0, 0.38, 0], cast: false, receive: false, dynamic: true });
  tubPick.userData.noAO = true; tubPick.userData.bath = 'tub';
  // la paperella
  const duck = group(tub, [0.05, 0.71, 0.25]); duck.userData.dynamic = true;
  const duckMat = new THREE.MeshPhysicalMaterial({ color: '#ffd21f', roughness: 0.3, clearcoat: 0.8 });
  mk(sph(0.085, 28, 20), duckMat, { parent: duck, scale: [1, 0.78, 1.3] });
  mk(sph(0.03, 16, 12), duckMat, { parent: duck, pos: [0, 0.03, -0.12], scale: [1, 1.3, 1] });
  mk(sph(0.058, 24, 18), duckMat, { parent: duck, pos: [0, 0.1, 0.07] });
  mk(sph(0.03, 16, 12), new THREE.MeshStandardMaterial({ color: '#ff7a1a', roughness: 0.4 }), { parent: duck, pos: [0, 0.09, 0.13], scale: [1.2, 0.45, 1.1] });
  for (const s of [-1, 1]) mk(sph(0.011, 10, 8), M.black, { parent: duck, pos: [s * 0.033, 0.125, 0.115] });
  duck.rotation.y = 0.9;
  const duckPick = mk(new THREE.BoxGeometry(0.24, 0.24, 0.3), M.proxy, { parent: duck, pos: [0, 0.06, 0], cast: false, receive: false, dynamic: true });
  duckPick.userData.noAO = true; duckPick.userData.bath = 'duck';

  /* ---- il water d'oro ---- */
  const wc = group(g, [B.x0 + 0.36, 0, -2.9], [0, Math.PI / 2, 0]);
  mk(lathe([[0, 0], [0.16, 0], [0.15, 0.04], [0.11, 0.22], [0.13, 0.3], [0, 0.3]], 40), gold, { parent: wc, pos: [0, 0, 0.04], scale: [1, 1, 1.3] });
  mk(lathe([[0, 0.26], [0.12, 0.26], [0.19, 0.31], [0.21, 0.4], [0.2, 0.415], [0.17, 0.4], [0.12, 0.33], [0, 0.31]], 48), gold, { parent: wc, pos: [0, 0, 0.08], scale: [1, 1, 1.28] });
  mk(torus(0.165, 0.024, 12, 48), gold, { parent: wc, pos: [0, 0.425, 0.08], rot: [Math.PI / 2, 0, 0], scale: [1, 1.28, 1] });
  const water = mk(new THREE.CircleGeometry(0.15, 40), new THREE.MeshPhysicalMaterial({ color: '#61b3ff', roughness: 0.04, clearcoat: 1, transmission: 0, emissive: '#1d5bd6', emissiveIntensity: 0.25 }), { parent: wc, pos: [0, 0.34, 0.08], rot: [-Math.PI / 2, 0, 0], scale: [1, 1.25, 1], cast: false, dynamic: true });
  mk(rbox(0.44, 0.38, 0.18, 0.04, 4), gold, { parent: wc, pos: [0, 0.66, -0.19] });
  mk(cyl(0.035, 0.035, 0.02, 20), M.white, { parent: wc, pos: [0, 0.86, -0.19] });
  const wcLid = group(wc, [0, 0.45, -0.1]); wcLid.userData.dynamic = true;
  mk(cyl(0.19, 0.19, 0.03, 40), gold, { parent: wcLid, pos: [0, 0.015, 0.19], scale: [1, 1, 1.25] });
  wcLid.rotation.x = -1.72; // aperto
  const wcPick = mk(new THREE.BoxGeometry(0.5, 0.9, 0.75), M.proxy, { parent: wc, pos: [0, 0.45, 0], cast: false, receive: false, dynamic: true });
  wcPick.userData.noAO = true; wcPick.userData.bath = 'wc';
  // carta igienica accanto
  const roll = group(g, [B.x0 + 0.04, 0.62, -2.42]);
  mk(cyl(0.012, 0.012, 0.14, 12), gold, { parent: roll, pos: [0.06, 0, 0], rot: [Math.PI / 2, 0, 0] });
  mk(cyl(0.055, 0.055, 0.1, 28), M.white, { parent: roll, pos: [0.08, 0, 0], rot: [Math.PI / 2, 0, 0] });

  /* ---- lavabo e specchio al neon sul fondo ---- */
  const SX = -9.75;
  const sink = group(g, [SX, 0, B.z0]);
  mk(lathe([[0, 0], [0.14, 0], [0.12, 0.05], [0.08, 0.3], [0.07, 0.7], [0.1, 0.78], [0, 0.78]], 40), porcelain, { parent: sink, pos: [0, 0, 0.3] });
  mk(lathe([[0, 0.72], [0.12, 0.72], [0.26, 0.82], [0.3, 0.9], [0.28, 0.915], [0.25, 0.86], [0.12, 0.79], [0, 0.78]], 48), porcelain, { parent: sink, pos: [0, 0, 0.3], scale: [1.2, 1, 1] });
  mk(cyl(0.018, 0.018, 0.2, 14), gold, { parent: sink, pos: [0, 1.0, 0.08] });
  mk(cyl(0.016, 0.016, 0.18, 14), gold, { parent: sink, pos: [0, 1.1, 0.16], rot: [Math.PI / 2, 0, 0] });
  mk(rbox(0.06, 0.05, 0.04, 0.012, 2), M.white, { parent: sink, pos: [0.22, 0.95, 0.16] });
  // specchio: riflette davvero il bagno (una camera cubica scatta quando la stanza si apre)
  const MR = 0.4, MY = 1.72;
  const cubeRT = new THREE.WebGLCubeRenderTarget(quality.tier === 'low' ? 128 : 256, { type: THREE.HalfFloatType });
  const cubeCam = new THREE.CubeCamera(0.05, 12, cubeRT);
  cubeCam.position.set(SX, MY, B.z0 + 1.1);
  scene.add(cubeCam);
  const mirrorMat = new THREE.MeshStandardMaterial({ color: '#f2f4f8', metalness: 1, roughness: 0.04, envMap: cubeRT.texture, envMapIntensity: 1 });
  const mirror = mk(new THREE.CircleGeometry(MR, 64), mirrorMat, { parent: g, pos: [SX, MY, B.z0 + 0.03], cast: false, dynamic: true });
  mk(torus(MR + 0.02, 0.018, 12, 64), gold, { parent: g, pos: [SX, MY, B.z0 + 0.03] });
  const neonMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd6dc').multiplyScalar(3.6) });
  mk(torus(MR + 0.07, 0.012, 10, 80), neonMat, { parent: g, pos: [SX, MY, B.z0 + 0.02], cast: false, receive: false, dynamic: true });
  // la condensa: una texture disegnata a mano, sopra lo specchio
  const fogC = document.createElement('canvas'); fogC.width = fogC.height = 512;
  const fctx = fogC.getContext('2d');
  const fogTex = new THREE.CanvasTexture(fogC); fogTex.colorSpace = THREE.SRGBColorSpace;
  const fog = mk(new THREE.CircleGeometry(MR, 64), new THREE.MeshBasicMaterial({ map: fogTex, transparent: true, depthWrite: false, opacity: 1 }), { parent: g, pos: [SX, MY, B.z0 + 0.034], cast: false, receive: false, dynamic: true });
  fog.userData.noAO = true;
  const mirrorPick = mk(new THREE.BoxGeometry(1.0, 1.0, 0.1), M.proxy, { parent: g, pos: [SX, MY, B.z0 + 0.08], cast: false, receive: false, dynamic: true });
  mirrorPick.userData.noAO = true; mirrorPick.userData.bath = 'mirror';

  /* ---- i due bottoni al neon sopra la vasca, asciugamani, pianta ---- */
  const neonRed = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff2a3a').multiplyScalar(4) });
  const neonBlue = new THREE.MeshBasicMaterial({ color: new THREE.Color('#3a68ff').multiplyScalar(4.4) });
  mk(torus(0.17, 0.016, 10, 64), neonRed, { parent: g, pos: [B.x0 + 0.04, 2.05, -4.62], rot: [0, Math.PI / 2, 0], cast: false, receive: false, dynamic: true });
  mk(torus(0.17, 0.016, 10, 64), neonBlue, { parent: g, pos: [B.x0 + 0.04, 2.05, -4.08], rot: [0, Math.PI / 2, 0], cast: false, receive: false, dynamic: true });
  // portasciugamani d'oro sulla parete verso lo studio, con un asciugamano rosso e uno blu
  const rail = group(g, [B.x1 - B.T / 2 - 0.06, 1.25, -2.95], [0, -Math.PI / 2, 0]);
  mk(cyl(0.014, 0.014, 0.8, 14), gold, { parent: rail, rot: [0, 0, Math.PI / 2] });
  for (const s of [-1, 1]) mk(cyl(0.012, 0.012, 0.06, 10), gold, { parent: rail, pos: [s * 0.4, 0, -0.03], rot: [Math.PI / 2, 0, 0] });
  const towel = (mat, x) => { mk(rbox(0.3, 0.62, 0.035, 0.015, 2), mat, { parent: rail, pos: [x, -0.29, 0.03] }); mk(rbox(0.3, 0.5, 0.035, 0.015, 2), mat, { parent: rail, pos: [x, -0.23, -0.02] }); };
  towel(new THREE.MeshStandardMaterial({ color: '#d81b28', roughness: 0.95 }), -0.19);
  towel(new THREE.MeshStandardMaterial({ color: '#2347e0', roughness: 0.95 }), 0.19);
  const pl = F.plant(M, { h: 1.05, potR: 0.17, potH: 0.36, leaves: 24, seed: 23 }); pl.position.set(B.x1 - 0.4, 0, B.z1 - 0.42); g.add(pl);
  // tappetino tondo davanti alla vasca
  mk(cyl(0.42, 0.42, 0.018, 48), new THREE.MeshStandardMaterial({ color: '#f4c6cc', roughness: 1 }), { parent: g, pos: [B.x0 + 1.32, 0.012, -4.3], scale: [1, 1, 1.4], cast: false });

  // luce del bagno: accesa solo quando è aperto
  const light = new THREE.PointLight('#ffe6c8', 0, 4.2, 1.6);
  light.position.set(cx + 0.2, 2.3, cz + 0.2);
  scene.add(light);

  /* ---------------- comportamento ---------------- */
  const st = { open: false, busy: false, flush: 0, fogT: -1, wcOpen: true, unlocked: false };
  function fogDraw(a, write) {
    const w = 512;
    fctx.clearRect(0, 0, w, w);
    if (a <= 0) { fogTex.needsUpdate = true; return; }
    fctx.globalCompositeOperation = 'source-over';
    const gr = fctx.createRadialGradient(w / 2, w / 2, w * 0.1, w / 2, w / 2, w * 0.5);
    gr.addColorStop(0, `rgba(240,244,250,${0.82 * a})`); gr.addColorStop(1, `rgba(225,232,242,${0.9 * a})`);
    fctx.fillStyle = gr; fctx.fillRect(0, 0, w, w);
    if (write > 0) {
      // il dito scrive da sinistra a destra: si cancella la condensa lungo le lettere
      fctx.save();
      fctx.beginPath(); fctx.rect(0, 0, 70 + write * 380, w); fctx.clip();
      fctx.globalCompositeOperation = 'destination-out';
      fctx.lineCap = fctx.lineJoin = 'round';
      fctx.lineWidth = 24; fctx.strokeStyle = 'rgba(0,0,0,1)';
      fctx.font = '700 150px Fustat, system-ui, sans-serif'; fctx.textAlign = 'center'; fctx.textBaseline = 'middle';
      fctx.strokeText('ciao', w / 2, w * 0.46);
      fctx.restore();
      // gocce che colano sotto le lettere
      if (write >= 1) {
        fctx.globalCompositeOperation = 'destination-out';
        fctx.fillStyle = 'rgba(0,0,0,0.9)';
        for (const [x, l] of [[150, 46], [262, 70], [356, 38]]) { fctx.beginPath(); fctx.roundRect(x - 4, w * 0.52, 8, l * Math.min(1, (write - 1) * 3 + 0.2), 4); fctx.fill(); }
      }
      fctx.globalCompositeOperation = 'source-over';
    }
    fogTex.needsUpdate = true;
  }
  fogDraw(0, 0);
  let snapDone = false;
  // lo specchio "si accende": la camera cubica riprende il bagno (una volta, a stanza aperta)
  function snapMirror(renderer) {
    if (!renderer) return;
    mirror.visible = false; fog.visible = false;
    cubeCam.update(renderer, scene);
    mirror.visible = true; fog.visible = true;
    snapDone = true;
  }

  // codice giusto: il led diventa verde; sbagliato: il tastierino trema e il led lampeggia
  function unlock() { st.unlocked = true; ledMat.color.set('#2cf06a'); }
  function wrong(gsap, reducedMotion = false) {
    gsap.killTweensOf([ledMat.color, keysG.position]);
    ledMat.color.set('#ff3030');
    if (reducedMotion) return;
    gsap.fromTo(ledMat.color, { r: 1, g: 0.05, b: 0.05 }, { r: 0.25, g: 0, b: 0, duration: 0.16, repeat: 5, yoyo: true, ease: 'none', onComplete: () => ledMat.color.set('#ff3030') });
    gsap.fromTo(keysG.position, { z: KZ - 0.014 }, { z: KZ, duration: 0.5, ease: 'elastic.out(1, 0.25)' });
  }
  function open(gsap, { sfx, reducedMotion = false, onOpen } = {}) {
    if (st.open || st.busy) return;
    st.busy = true;
    const q = reducedMotion ? 0.01 : 1;
    const tl = gsap.timeline({ onComplete: () => { st.busy = false; st.open = true; onOpen?.(); } });
    tl.to(red.rotation, { z: -0.42, duration: 0.35 * q, ease: 'back.out(2)', onStart: () => sfx?.latch?.() })
      .add(() => sfx?.creak?.(), '+=0.05')
      .to(door.rotation, { y: -1.32, duration: 1.6 * q, ease: 'power2.inOut' }, '<')
      .to(leaf.rotation, { y: -1.5, duration: 1.1 * q, ease: 'power2.inOut', onStart: () => sfx?.latch?.() }, '<0.9')
      .to(light, { intensity: 2.6, duration: 0.8 * q }, '<0.3')
      .to(lid.rotation, { x: -1.5, duration: 1.3 * q, ease: 'power3.inOut', onStart: () => sfx?.rumble?.() }, '<0.2')
      .to(south.position, { y: -B.h * 0.76, duration: 1.2 * q, ease: 'power3.inOut' }, '<');
    return tl;
  }
  function close(gsap, { sfx, reducedMotion = false } = {}) {
    if (!st.open && !st.busy) return;
    const q = reducedMotion ? 0.01 : 1;
    st.busy = true; st.open = false;
    gsap.killTweensOf([red.rotation, door.rotation, leaf.rotation, lid.rotation, south.position, light]);
    const tl = gsap.timeline({ onComplete: () => { st.busy = false; } });
    tl.to(leaf.rotation, { y: 0, duration: 0.7 * q, ease: 'power2.inOut' })
      .to(south.position, { y: 0, duration: 1.0 * q, ease: 'power3.inOut', onStart: () => sfx?.rumble?.() }, '<0.2')
      .to(lid.rotation, { x: 0, duration: 1.0 * q, ease: 'power3.inOut' }, '<')
      .to(door.rotation, { y: 0, duration: 1.2 * q, ease: 'power2.inOut', onStart: () => sfx?.creak?.() }, '<0.2')
      .to(red.rotation, { z: 0, duration: 0.3 * q }, '>-0.2')
      .add(() => sfx?.latch?.())
      .to(light, { intensity: 0, duration: 0.5 * q }, '<');
    return tl;
  }
  // un oggetto del bagno toccato
  function poke(what, gsap, { sfx, reducedMotion = false, t = 0 } = {}) {
    if (what === 'tub') {
      sfx?.balls?.();
      // ogni pallina salta e ricade in un altro posto della vasca
      const order = bs.map((_, i) => i).sort(() => Math.random() - 0.5);
      const now = t;
      bs.forEach((b, i) => {
        tmp.lerpVectors(b.a, b.b, b.k); b.a.copy(tmp); tmp.y += b.h * 4 * b.k * (1 - b.k); b.a.copy(tmp);
        b.b.copy(rests[order[i]]);
        b.h = reducedMotion ? 0 : 0.25 + Math.random() * (b.b.y > 0.6 ? 1.1 : 0.6);
        b.t0 = now + Math.random() * 0.25; b.d = 0.6 + Math.random() * 0.5; b.k = 0;
      });
      pokeDuck(gsap, 0.3);
    } else if (what === 'duck') { sfx?.squeak?.(); pokeDuck(gsap, 0.55); }
    else if (what === 'wc') flush(gsap, sfx);
    else if (what === 'mirror') writeMirror(gsap, sfx);
  }
  function pokeDuck(gsap, hgt) {
    gsap.killTweensOf(duck.position); gsap.killTweensOf(duck.rotation);
    gsap.timeline()
      .to(duck.position, { y: 0.71 + hgt, duration: 0.32, ease: 'power2.out' })
      .to(duck.position, { y: 0.71, duration: 0.45, ease: 'bounce.out' })
      .to(duck.rotation, { y: duck.rotation.y + Math.PI * 2, duration: 0.75, ease: 'power2.inOut' }, 0);
  }
  function flush(gsap, sfx) {
    if (st.flush > 0) return;
    st.flush = 2.4;
    sfx?.flush?.();
    gsap.timeline()
      .to(water.scale, { x: 0.55, y: 0.69, duration: 0.9, ease: 'power2.in' }, 0.2)
      .to(water.position, { y: 0.31, duration: 0.9, ease: 'power2.in' }, 0.2)
      .to(water.scale, { x: 1, y: 1.25, duration: 1.0, ease: 'power2.out' }, 1.3)
      .to(water.position, { y: 0.34, duration: 1.0, ease: 'power2.out' }, 1.3)
      .to(wcLid.rotation, { x: 0, duration: 0.35, ease: 'power2.in' }, 1.9)
      .to(wcLid.rotation, { x: -1.72, duration: 0.6, ease: 'back.out(1.6)' }, 2.8);
  }
  function writeMirror(gsap, sfx) {
    if (st.fogT >= 0) return;
    sfx?.steam?.();
    const f = { a: 0, w: 0 };
    st.fogT = 0;
    gsap.timeline({ onUpdate: () => fogDraw(f.a, f.w), onComplete: () => { st.fogT = -1; fogDraw(0, 0); } })
      .to(f, { a: 1, duration: 1.0, ease: 'power1.out' })
      .add(() => sfx?.squeakGlass?.(), '+=0.1')
      .to(f, { w: 1, duration: 1.3, ease: 'none' }, '<')
      .to(f, { w: 1.35, duration: 0.9, ease: 'none' })
      .to(f, { a: 0, duration: 1.4, ease: 'power1.in' }, '+=1.8');
  }

  function update(t, dt, renderer) {
    // palline in volo
    let moving = false;
    for (const b of bs) {
      if (b.k >= 1) continue;
      moving = true;
      b.k = THREE.MathUtils.clamp((t - b.t0) / b.d, 0, 1);
      if (b.k >= 1) b.a.copy(b.b);
    }
    if (moving) placeBalls();
    if (st.open) {
      duck.rotation.z = Math.sin(t * 1.7) * 0.06;
      if (st.flush > 0) { st.flush -= dt; water.rotation.z += dt * 9 * Math.min(1, st.flush); }
      if (!snapDone && !st.busy) snapMirror(renderer);
    }
  }

  const picks = [tubPick, duckPick, wcPick, mirrorPick];
  return {
    group: g, B, door, leaf, lid, south, light, bookPick, keyPick, picks, st, open, close, poke, update, snapMirror, unlock, wrong,
    // dove guarda la camera dentro il bagno
    view: {
      wide: { pos: [-7.25, 3.15, 0.35], look: [-10.05, 0.95, -3.95], fov: 46 },
      tall: { pos: [-8.45, 4.7, 1.9], look: [-10.0, 0.75, -3.9], fov: 64 },
    },
  };
}
