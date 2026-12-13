// Il bagno segreto, nell'angolo in fondo a sinistra, dietro la parete dei prodotti.
// Da fuori è una stanza chiusa con il tetto. La porta è una libreria piena di prodotti, sulla parete che guarda la
// scrivania di Massimo, subito a sinistra del tastierino a codice. Si apre verso lo studio come una porta vera e si
// entra camminando, senza abbassarsi: niente tetto che si alza, niente pareti che scendono.
// Sopra la porta un'insegna: "WC" quando è libero, "OCCUPATO" rossa quando dentro c'è qualcuno (anche il tastierino
// lo scrive). Ci vanno anche Massimo e Guglielmo (main.js decide chi entra, chi bussa e chi aspetta).
// Dentro: una vasca piena di palline rosse e blu con una paperella che fa lo scratch, un water d'oro con lo sciacquone
// e una rivista sopra con il portfolio vero, uno specchio tondo al neon che si appanna e su cui un dito scrive "ciao",
// due anelli al neon come i due bottoni, asciugamani, una pianta, e un rotolo di carta igienica che si srotola sul
// pavimento con i crediti: Massimo Morgante e Guglielmo Bottone. Ogni oggetto si clicca.
import { t as tx } from './i18n.js';
import * as THREE from 'three';
import { rbox, lathe, rcyl, sph, cyl, torus, mk, group, canvasTex, rng } from './clay.js';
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
// una texture su canvas da ridisegnare (insegna, tastierino, pagine della rivista)
function liveTex(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return { c, ctx: c.getContext('2d'), t, w, h };
}
// testo che va a capo entro una larghezza; torna le righe
function wrap(ctx, text, maxW) {
  const out = []; let line = '';
  for (const word of String(text).split(/\s+/)) {
    const tryL = line ? `${line} ${word}` : word;
    if (ctx.measureText(tryL).width > maxW && line) { out.push(line); line = word; } else line = tryL;
  }
  if (line) out.push(line);
  return out;
}

/**
 * @param {object} o  { root, scene, M, xl (parete sinistra), quality }
 */
export function buildBath({ root, scene, M, xl, quality = {} }) {
  // la porta è sulla parete davanti (z1), quella che guarda la scrivania di Massimo
  const B = { x0: xl, x1: -8.5, z0: -5.5, z1: -2.3, h: 2.9, T: 0.14, doorX: -9.3, doorW: 1.1, doorH: 2.35 };
  const cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2, W = B.x1 - B.x0, D = B.z1 - B.z0;
  const DA = B.doorX - B.doorW / 2, DB = B.doorX + B.doorW / 2; // vano della porta: da DA (cardine) a DB
  const g = group(root);
  const tileMat = new THREE.MeshPhysicalMaterial({ map: tileTexture(), roughness: 0.16, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06, color: '#ffffff' });
  tileMat.map.wrapS = tileMat.map.wrapT = THREE.RepeatWrapping;
  const floorMat = new THREE.MeshStandardMaterial({ map: terrazzoTexture(), roughness: 0.32, color: '#ffffff' });
  floorMat.map.wrapS = floorMat.map.wrapT = THREE.RepeatWrapping;
  const porcelain = new THREE.MeshPhysicalMaterial({ color: '#f7f5f0', roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.05 });
  const gold = new THREE.MeshPhysicalMaterial({ color: '#e7b85c', metalness: 1, roughness: 0.17, clearcoat: 0.6, clearcoatRoughness: 0.1 });
  const TILE = 1.2;

  /* ---- pavimento, pareti e tetto ---- */
  mk(plane(W, D, 1.5), floorMat, { parent: g, pos: [cx, 0.004, cz], rot: [-Math.PI / 2, 0, 0], cast: false });
  // piastrelle sulle pareti del loft (fondo e sinistra), fino al soffitto del bagno
  mk(plane(W, B.h, TILE), tileMat, { parent: g, pos: [cx, B.h / 2, B.z0 + 0.004], cast: false });
  mk(plane(D, B.h, TILE), tileMat, { parent: g, pos: [B.x0 + 0.004, B.h / 2, cz], rot: [0, Math.PI / 2, 0], cast: false });
  // parete verso lo studio (a destra): piena, con il tastierino fuori
  mk(rbox(B.T, B.h, D + B.T / 2, 0.03, 3), M.shell, { parent: g, pos: [B.x1, B.h / 2, cz + B.T / 4] });
  mk(plane(D, B.h, TILE), tileMat, { parent: g, pos: [B.x1 - B.T / 2 - 0.003, B.h / 2, cz], rot: [0, -Math.PI / 2, 0], cast: false });
  // parete davanti, con il vano della porta: due tratti pieni e l'architrave
  for (const [a, b, y0, y1] of [[B.x0, DA, 0, B.h], [DB, B.x1, 0, B.h], [DA, DB, B.doorH, B.h]]) {
    mk(rbox(b - a, y1 - y0, B.T, 0.03, 3), M.shell, { parent: g, pos: [(a + b) / 2, (y0 + y1) / 2, B.z1] });
    mk(plane(b - a, y1 - y0, TILE), tileMat, { parent: g, pos: [(a + b) / 2, (y0 + y1) / 2, B.z1 - B.T / 2 - 0.003], rot: [0, Math.PI, 0], cast: false });
  }
  // stipiti neri attorno alla libreria, dal lato dello studio
  const ZF = B.z1 + B.T / 2 + 0.02;
  for (const x of [DA - 0.03, DB + 0.03]) mk(rbox(0.06, B.doorH + 0.06, 0.06, 0.015, 2), M.black, { parent: g, pos: [x, B.doorH / 2, ZF] });
  mk(rbox(B.doorW + 0.12, 0.06, 0.06, 0.015, 2), M.black, { parent: g, pos: [B.doorX, B.doorH + 0.03, ZF] });
  // il tetto, fermo, con un lucernario finto: dall'alto si capisce che lì sotto c'è qualcosa
  mk(rbox(W + B.T + 0.08, 0.12, D + B.T + 0.06, 0.05, 4), M.shell, { parent: g, pos: [cx + B.T / 4, B.h + 0.06, cz] });
  mk(rbox(0.9, 0.05, 0.9, 0.04, 3), M.black, { parent: g, pos: [cx + 0.1, B.h + 0.14, cz] });

  /* ---- la libreria che fa da porta: cardine a sinistra, si apre verso lo studio ---- */
  const door = group(g, [DA, 0, B.z1]); door.userData.dynamic = true;
  // dentro la porta il disegno è quello di una libreria con il fronte verso +x: la si gira di 90° sul cardine
  const body = group(door, [0, 0, 0], [0, -Math.PI / 2, 0]);
  const DW = B.doorW - 0.02, DT = 0.2;
  mk(rbox(DT, B.doorH - 0.02, DW, 0.02, 3), M.black, { parent: body, pos: [0.02, B.doorH / 2, -DW / 2] });
  // dal lato del bagno la porta è una parete di piastrelle come le altre
  mk(plane(DW - 0.04, B.doorH - 0.06, TILE), tileMat, { parent: body, pos: [0.02 - DT / 2 - 0.003, B.doorH / 2, -DW / 2], rot: [0, -Math.PI / 2, 0], cast: false });
  const shelvesY = [0.5, 1.02, 1.54, 2.06];
  const bodyX = 0.02 + DT / 2; // faccia verso lo studio
  for (const y of shelvesY) mk(rbox(0.24, 0.035, DW - 0.1, 0.012, 2), M.white, { parent: body, pos: [bodyX + 0.1, y, -DW / 2] });
  mk(rbox(0.24, 0.035, DW - 0.1, 0.012, 2), M.white, { parent: body, pos: [bodyX + 0.1, 0.06, -DW / 2] });
  const onShelf = (obj, y, z, ry = Math.PI / 2) => { obj.position.set(bodyX + 0.1, y + 0.018, z); obj.rotation.y = ry; body.add(obj); return obj; };
  onShelf(F.books(M, { n: 6, seed: 41, lean: -0.15 }), shelvesY[0], -0.82);
  onShelf(F.books(M, { n: 5, seed: 43 }), shelvesY[2], -0.22);
  onShelf(F.books(M, { n: 3, seed: 45, stack: true }), shelvesY[3], -0.8);
  onShelf(F.headphones(M), shelvesY[1], -0.3);
  onShelf(F.photoCamera(M), shelvesY[3], -0.32, Math.PI / 2 - 0.4);
  onShelf(F.plant(M, { h: 0.42, potR: 0.08, potH: 0.14, leaves: 12, seed: 19 }), shelvesY[0], -0.28);
  // vasi lucidi, come i prodotti della parete accanto
  const vaseMat = new THREE.MeshPhysicalMaterial({ color: '#f4f2ff', roughness: 0.1, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.5, iridescenceThicknessRange: [180, 620], envMapIntensity: 1.5 });
  mk(lathe([[0, 0], [0.06, 0], [0.075, 0.08], [0.05, 0.17], [0.03, 0.22], [0.034, 0.24], [0, 0.24]], 32), vaseMat, { parent: body, pos: [bodyX + 0.1, shelvesY[1] + 0.018, -0.8] });
  mk(sph(0.07, 28, 18), vaseMat, { parent: body, pos: [bodyX + 0.1, shelvesY[2] + 0.088, -0.82] });
  // il libro rosso: sporge un poco, ed è la maniglia (verso il lato libero della porta)
  const red = group(body, [bodyX + 0.07, shelvesY[1] + 0.018, -0.62]);
  mk(rbox(0.2, 0.27, 0.05, 0.008, 2), M.red, { parent: red, pos: [0.1, 0.135, 0] });
  mk(rbox(0.006, 0.2, 0.052, 0.002, 1), M.white, { parent: red, pos: [0.2, 0.15, 0] });
  const bookPick = mk(new THREE.BoxGeometry(0.34, 2.3, DW + 0.04), M.proxy, { parent: body, pos: [bodyX + 0.12, B.doorH / 2, -DW / 2], cast: false, receive: false, dynamic: true });
  bookPick.userData.noAO = true; bookPick.userData.bathDoor = true;
  const DOOR_OPEN = -1.42; // aperta verso lo studio, ferma prima di toccare la parete

  /* ---- l'insegna sopra la porta: WC quando è libero, OCCUPATO quando dentro c'è qualcuno ---- */
  const sign = liveTex(512, 128);
  const signMat = new THREE.MeshBasicMaterial({ map: sign.t, toneMapped: false });
  const signG = group(g, [B.doorX, B.doorH + 0.25, ZF + 0.01]); signG.userData.dynamic = true;
  mk(rbox(0.6, 0.17, 0.05, 0.02, 3), M.black, { parent: signG });
  mk(new THREE.PlaneGeometry(0.54, 0.135), signMat, { parent: signG, pos: [0, 0, 0.0262], cast: false, receive: false });
  const signPick = mk(new THREE.BoxGeometry(0.66, 0.24, 0.12), M.proxy, { parent: signG, cast: false, receive: false, dynamic: true });
  signPick.userData.noAO = true; signPick.userData.bathDoor = true;
  function drawSign(occ) {
    const { ctx, w, h } = sign;
    ctx.fillStyle = occ ? '#d4141f' : '#14141a'; ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (occ) {
      ctx.fillStyle = '#fff4f0'; ctx.font = '700 68px Fustat, system-ui, sans-serif';
      ctx.fillText('OCCUPATO', w / 2, h / 2 + 4);
    } else {
      ctx.fillStyle = '#e7b85c'; ctx.font = '700 64px Fustat, system-ui, sans-serif';
      ctx.fillText('WC', w / 2, h / 2 + 4);
      ctx.fillStyle = '#ff3b47'; ctx.beginPath(); ctx.arc(w / 2 - 110, h / 2, 13, 0, 7); ctx.fill();
      ctx.fillStyle = '#3461ff'; ctx.beginPath(); ctx.arc(w / 2 + 110, h / 2, 13, 0, 7); ctx.fill();
    }
    sign.t.needsUpdate = true;
    signMat.color.setScalar(occ ? 1.7 : 1); // rossa accesa: il bloom la fa brillare
  }

  /* ---- il tastierino a codice, fuori, sul muro a destra della porta ---- */
  const KZ = B.z1 - 0.45, KY = 1.22, KX = B.x1 + B.T / 2;
  const keysG = group(g, [KX, KY, KZ]); keysG.userData.dynamic = true;
  mk(rbox(0.035, 0.38, 0.26, 0.012, 2), M.black, { parent: keysG, pos: [0.0175, 0, 0] });
  const ledMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff3030'), toneMapped: false });
  const key = liveTex(256, 380);
  function drawKeys(mode = 'code') {
    const { ctx, w, h } = key;
    ctx.fillStyle = '#16161c'; ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#e7b85c'; ctx.font = '600 22px Fustat, system-ui, sans-serif';
    ctx.fillText('CODICE', w / 2, 62);
    ctx.fillStyle = '#0a0a0e'; ctx.beginPath(); ctx.roundRect(36, 84, w - 72, 44, 8); ctx.fill();
    if (mode === 'occ') { ctx.fillStyle = '#ff4a4a'; ctx.font = '700 23px Fustat, system-ui, sans-serif'; ctx.fillText('OCCUPATO', w / 2, 107); }
    else if (mode === 'open') { ctx.fillStyle = '#2cf06a'; ctx.font = '700 23px Fustat, system-ui, sans-serif'; ctx.fillText('APERTO', w / 2, 107); }
    else { ctx.fillStyle = '#4d4d58'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(70 + i * 38, 106, 5, 0, 7); ctx.fill(); } }
    const lab = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
    lab.forEach((c, i) => {
      const x = 44 + (i % 3) * 70, y = 156 + Math.floor(i / 3) * 52;
      ctx.fillStyle = '#2c2c36'; ctx.beginPath(); ctx.roundRect(x, y, 56, 40, 9); ctx.fill();
      ctx.fillStyle = '#f3f2ee'; ctx.font = '600 24px Fustat, system-ui, sans-serif'; ctx.fillText(c, x + 28, y + 21);
    });
    key.t.needsUpdate = true;
  }
  drawKeys();
  mk(new THREE.PlaneGeometry(0.22, 0.327), new THREE.MeshBasicMaterial({ map: key.t, toneMapped: false }), { parent: keysG, pos: [0.0362, -0.012, 0], rot: [0, Math.PI / 2, 0], cast: false });
  mk(sph(0.014, 14, 10), ledMat, { parent: keysG, pos: [0.04, 0.155, 0.085], cast: false, receive: false });
  const keyPick = mk(new THREE.BoxGeometry(0.2, 0.55, 0.42), M.proxy, { parent: keysG, pos: [0.1, 0, 0], cast: false, receive: false, dynamic: true });
  keyPick.userData.noAO = true; keyPick.userData.bathDoor = true;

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
  // su telefono le palline (oltre duecento, piccole) hanno meno facce: 176 triangoli l'una invece di 520
  const balls = new THREE.InstancedMesh(quality.tier === 'high' ? new THREE.SphereGeometry(BR, 20, 14) : new THREE.SphereGeometry(BR, 12, 8), ballMat, rests.length);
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
  const WCP = [B.x0 + 0.36, -2.9];
  const wc = group(g, [WCP[0], 0, WCP[1]], [0, Math.PI / 2, 0]);
  mk(lathe([[0, 0], [0.16, 0], [0.15, 0.04], [0.11, 0.22], [0.13, 0.3], [0, 0.3]], 40), gold, { parent: wc, pos: [0, 0, 0.04], scale: [1, 1, 1.3] });
  mk(lathe([[0, 0.26], [0.12, 0.26], [0.19, 0.31], [0.21, 0.4], [0.2, 0.415], [0.17, 0.4], [0.12, 0.33], [0, 0.31]], 48), gold, { parent: wc, pos: [0, 0, 0.08], scale: [1, 1, 1.28] });
  mk(torus(0.165, 0.024, 12, 48), gold, { parent: wc, pos: [0, 0.425, 0.08], rot: [Math.PI / 2, 0, 0], scale: [1, 1.28, 1] });
  const water = mk(new THREE.CircleGeometry(0.15, 40), new THREE.MeshPhysicalMaterial({ color: '#61b3ff', roughness: 0.04, clearcoat: 1, transmission: 0, emissive: '#1d5bd6', emissiveIntensity: 0.25 }), { parent: wc, pos: [0, 0.34, 0.08], rot: [-Math.PI / 2, 0, 0], scale: [1, 1.25, 1], cast: false, dynamic: true });
  mk(rbox(0.44, 0.38, 0.18, 0.04, 4), gold, { parent: wc, pos: [0, 0.66, -0.19] });
  mk(cyl(0.035, 0.035, 0.02, 20), M.white, { parent: wc, pos: [0.15, 0.86, -0.19] }); // il tasto dello sciacquone, di lato: sopra c'è la rivista
  // il coperchio: la cerniera sta davanti alla cassetta (prima era dietro e il coperchio aperto finiva per metà
  // dentro la cassetta, e spariva). Sotto ha la faccia in smalto bianco, che si vede quando è aperto.
  const LID_OPEN = -1.6;
  const wcLid = group(wc, [0, 0.45, -0.045]); wcLid.userData.dynamic = true;
  mk(cyl(0.19, 0.19, 0.03, 40), gold, { parent: wcLid, pos: [0, 0.015, 0.13], scale: [1, 1, 1.25] });
  mk(cyl(0.155, 0.155, 0.004, 40), M.white, { parent: wcLid, pos: [0, -0.001, 0.13], scale: [1, 1, 1.25], cast: false });
  wcLid.rotation.x = LID_OPEN; // aperto, appoggiato alla cassetta
  // la scatola del clic arriva sotto il coperchio dello sciacquone: sopra c'è la rivista, che si clicca da sola
  const wcPick = mk(new THREE.BoxGeometry(0.5, 0.8, 0.75), M.proxy, { parent: wc, pos: [0, 0.4, 0], cast: false, receive: false, dynamic: true });
  wcPick.userData.noAO = true; wcPick.userData.bath = 'wc';

  /* ---- il rotolo dei crediti: un rotolo grande sulla parete accanto alla porta, si srotola sul pavimento ---- */
  // la carta esce dal davanti del rotolo, scende lungo la parete, piega e corre sul pavimento verso il fondo:
  // chi guarda dall'alto la legge come i titoli di coda di un film
  const RX = -10.2, RY = 0.74, RR = 0.1, RWD = 0.34, RZ = B.z1 - B.T / 2 - 0.02 - RR;
  const holder = group(g, [RX, RY, B.z1 - B.T / 2]);
  mk(rbox(0.44, 0.06, 0.02, 0.008, 2), gold, { parent: holder, pos: [0, 0.07, -0.01] });
  for (const s of [-1, 1]) mk(rbox(0.014, 0.1, RR + 0.04, 0.005, 1), gold, { parent: holder, pos: [s * (RWD / 2 + 0.02), 0.03, -(RR + 0.04) / 2] });
  mk(cyl(0.012, 0.012, RWD + 0.06, 12), gold, { parent: holder, pos: [0, 0, -(RR + 0.02)], rot: [0, 0, Math.PI / 2] });
  const roll = group(g, [RX, RY, RZ]); roll.userData.dynamic = true;
  const paperMat = new THREE.MeshStandardMaterial({ color: '#fbfaf6', roughness: 0.92 });
  mk(cyl(RR, RR, RWD, 40), paperMat, { parent: roll, rot: [0, 0, Math.PI / 2], dynamic: true });
  for (const s of [-1, 1]) mk(new THREE.RingGeometry(0.026, RR - 0.002, 40), new THREE.MeshStandardMaterial({ color: '#ece8dc', roughness: 0.95, side: THREE.DoubleSide }), { parent: roll, pos: [s * (RWD / 2 + 0.001), 0, 0], rot: [0, Math.PI / 2, 0], cast: false, dynamic: true });
  // il cartoncino del cuore, con i due bottoni
  for (const s of [-1, 1]) mk(new THREE.RingGeometry(0.019, 0.026, 32), new THREE.MeshStandardMaterial({ color: s < 0 ? '#d4141f' : '#2347e0', roughness: 0.8, side: THREE.DoubleSide }), { parent: roll, pos: [s * (RWD / 2 + 0.0015), 0, 0], rot: [0, Math.PI / 2, 0], cast: false, dynamic: true });
  // la striscia: un nastro con le sue righe lungo il percorso, la texture scorre con la carta
  const FLOOR_Y = 0.012, BEND = 0.035;
  const HANG = RY - (FLOOR_Y + BEND), ARC = BEND * Math.PI / 2, RUN = 1.1;
  const LTOT = HANG + ARC + RUN;
  const NS = 96;
  const stripGeo = new THREE.PlaneGeometry(RWD - 0.008, LTOT, 1, NS);
  const sPos = stripGeo.attributes.position, sUv = stripGeo.attributes.uv;
  // punto del percorso a distanza s dal rotolo
  const pathAt = (s, out) => {
    const zFront = RZ - RR;
    if (s <= HANG) return out.set(0, RY - s, zFront);
    if (s <= HANG + ARC) { const a = (s - HANG) / BEND; return out.set(0, FLOOR_Y + BEND - Math.sin(a) * BEND, zFront - BEND + Math.cos(a) * BEND); }
    return out.set(0, FLOOR_Y, zFront - BEND - (s - HANG - ARC));
  };
  const creditsTex = canvasTex(320, Math.round(320 * LTOT / (RWD - 0.008)), (ctx, w, h) => {
    // la carta, con la riga tratteggiata dello strappo ogni foglio
    ctx.fillStyle = '#fbfaf6'; ctx.fillRect(0, 0, w, h);
    const pxm = h / LTOT; // pixel per metro
    ctx.strokeStyle = 'rgba(30,30,40,0.18)'; ctx.lineWidth = 2; ctx.setLineDash([6, 7]);
    for (let u = 0.125; u < LTOT; u += 0.125) { ctx.beginPath(); ctx.moveTo(0, u * pxm); ctx.lineTo(w, u * pxm); ctx.stroke(); }
    ctx.setLineDash([]);
    // i crediti, dall'inizio della carta (in alto nella texture = il bordo che esce per primo)
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const line = (txt, u, font, color) => { ctx.font = font; ctx.fillStyle = color; ctx.fillText(txt, w / 2, u * pxm); };
    line('CREDITI', 0.09, '700 40px Fustat, system-ui, sans-serif', '#d4141f');
    ctx.fillStyle = '#d4141f'; ctx.beginPath(); ctx.arc(w / 2 - 16, 0.16 * pxm, 9, 0, 7); ctx.fill();
    ctx.fillStyle = '#2347e0'; ctx.beginPath(); ctx.arc(w / 2 + 16, 0.16 * pxm, 9, 0, 7); ctx.fill();
    line('Massimo', 0.29, '700 62px Helvena, Fustat, sans-serif', '#141418');
    line('Morgante', 0.38, '700 62px Helvena, Fustat, sans-serif', '#141418');
    line('&', 0.47, '400 46px Helvena, Fustat, sans-serif', '#2347e0');
    line('Guglielmo', 0.57, '700 62px Helvena, Fustat, sans-serif', '#141418');
    line('Bottone', 0.66, '700 62px Helvena, Fustat, sans-serif', '#141418');
    line('Two Buttons', 0.79, '600 36px Fustat, system-ui, sans-serif', '#d4141f');
    line('fine', 0.9, '400 30px Helvena, Fustat, sans-serif', 'rgba(20,20,24,0.55)');
  }, { aniso: 8 });
  const strip = mk(stripGeo, new THREE.MeshStandardMaterial({ map: creditsTex, roughness: 0.9, side: THREE.DoubleSide }), { parent: g, pos: [RX, 0, 0], cast: false, dynamic: true });
  strip.userData.noAO = true;
  const rollSt = { p: 0.04, out: false, last: 0.04 };
  const pp = new THREE.Vector3();
  function placeStrip() {
    // la carta srotolata è lunga p·LTOT: il bordo è lì, il resto (oltre) è ancora sul rotolo
    const lead = rollSt.p * LTOT;
    for (let j = 0; j <= NS; j++) {
      const s = Math.min(lead, (1 - j / NS) * LTOT); // la riga 0 della geometria è in alto (s = LTOT dal rotolo)
      pathAt(s, pp);
      const v = 1 - (lead - s) / LTOT; // texture: il bordo della carta (u = 0) è in alto nella texture
      for (const i of [j * 2, j * 2 + 1]) { sPos.setY(i, pp.y); sPos.setZ(i, pp.z); sUv.setY(i, v); }
    }
    sPos.needsUpdate = true; sUv.needsUpdate = true;
    stripGeo.computeVertexNormals(); stripGeo.computeBoundingSphere();
  }
  placeStrip();
  const rollPick = mk(new THREE.BoxGeometry(RWD + 0.1, 0.3, 0.3), M.proxy, { parent: g, pos: [RX, RY, RZ], cast: false, receive: false, dynamic: true });
  rollPick.userData.noAO = true; rollPick.userData.bath = 'roll';
  const runPick = mk(new THREE.BoxGeometry(RWD + 0.06, 0.04, RUN), M.proxy, { parent: g, pos: [RX, 0.02, RZ - RR - BEND - RUN / 2], cast: false, receive: false, dynamic: true });
  runPick.userData.noAO = true; runPick.userData.bath = 'roll';

  /* ---- la rivista appesa al muro accanto al water, come un calendario: dentro, il portfolio vero ---- */
  // resta al suo posto: ci si avvicina e ogni tocco solleva la pagina dal basso. La pagina gira attorno alla spirale
  // in alto, si incurva mentre sale, passa sopra e svanisce; sotto c'è già il progetto dopo. Dopo l'ultimo progetto
  // torna la copertina.
  // più largo e più alto di prima: le schermate dei siti (16:10) si vedono intere, senza tagli ai lati
  const MW = 0.4, MH = 0.56, NSEG = 18;
  const MZ = -3.5, MYC = 1.5; // sulla parete sinistra, tra la vasca e il water: si vede appena si entra
  const mag = group(g, [B.x0 + 0.012, MYC, MZ], [0, Math.PI / 2, 0]); mag.userData.dynamic = true;
  const top = group(mag, [0, MH / 2, 0]); // la spirale: le pagine pendono da qui
  const PGW = 600, PGH = Math.round(600 * MH / MW);
  const pg = { A: liveTex(PGW, PGH), B: liveTex(PGW, PGH) };
  pg.A.t.anisotropy = 8; pg.B.t.anisotropy = 8;
  // la pagina: un foglio diviso in strisce orizzontali, così si può incurvare
  const sheetGeo = () => { const q = new THREE.PlaneGeometry(MW, MH, 1, NSEG); q.translate(0, -MH / 2, 0); return q; };
  // cartoncino dietro, pagina sotto (la prossima), pagina sopra (quella che si gira), con il retro
  mk(rbox(MW + 0.024, MH + 0.03, 0.006, 0.004, 2), new THREE.MeshStandardMaterial({ color: '#2a2a33', roughness: 0.85 }), { parent: mag, pos: [0, -0.004, -0.004], cast: false, dynamic: true });
  const pageMat = (t) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.62, color: '#ffffff' });
  const under = mk(sheetGeo(), pageMat(pg.B.t), { parent: top, pos: [0, 0, 0.0012], cast: false, dynamic: true });
  const backTex = canvasTex(256, 360, (ctx, w, h) => {
    ctx.fillStyle = '#ece9e2'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(20,20,24,0.08)';
    for (let y = 18; y < h; y += 26) for (let x = 18 + ((y / 26) % 2) * 13; x < w; x += 26) { ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 7); ctx.fill(); }
  });
  const flipG = group(top); flipG.userData.dynamic = true;
  const frontMat = pageMat(pg.A.t), backMat = new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.8, side: THREE.BackSide });
  for (const m of [frontMat, backMat]) { m.transparent = true; m.depthWrite = true; }
  const geoF = sheetGeo();
  const sheet = mk(geoF, frontMat, { parent: flipG, pos: [0, 0, 0.0026], cast: false, dynamic: true });
  const sheetBack = mk(geoF, backMat, { parent: flipG, pos: [0, 0, 0.0026], cast: false, dynamic: true });
  for (const o of [under, sheet, sheetBack]) o.userData.noAO = true;
  // la spirale metallica e il chiodo con il cordino
  const wire = new THREE.MeshStandardMaterial({ color: '#c9ccd6', metalness: 1, roughness: 0.25 });
  const RINGS = 17;
  for (let i = 0; i < RINGS; i++) mk(torus(0.0085, 0.0014, 6, 16), wire, { parent: top, pos: [-MW / 2 + 0.02 + i * (MW - 0.04) / (RINGS - 1), 0.001, 0.002], rot: [0, Math.PI / 2, 0], cast: false });
  mk(cyl(0.006, 0.006, 0.02, 12), gold, { parent: top, pos: [0, 0.075, -0.002], rot: [Math.PI / 2, 0, 0], cast: false });
  for (const s of [-1, 1]) {
    const len = Math.hypot(0.07, 0.075);
    mk(cyl(0.0012, 0.0012, len, 6), M.black, { parent: top, pos: [s * 0.035, 0.0375, 0.001], rot: [0, 0, s * Math.atan2(0.07, 0.075)], cast: false });
  }
  const magPick = mk(new THREE.BoxGeometry(MW + 0.06, MH + 0.12, 0.08), M.proxy, { parent: mag, pos: [0, 0.02, 0.03], cast: false, receive: false, dynamic: true });
  magPick.userData.noAO = true; magPick.userData.bath = 'mag';
  const magSt = { on: false, i: -1, f: 0, busy: false, items: [], imgs: [], front: pg.A, back: pg.B };
  // posa del foglio: angolo alla spirale a, incurvato (la parte bassa anticipa) in proporzione a curl
  const mPos = geoF.attributes.position;
  function bendSheet(f) {
    const e = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2; // easeInOut
    const a = -Math.PI * e, curl = 0.55 * Math.sin(Math.PI * f), lift = 0.012 * Math.sin(Math.PI * f);
    const seg = MH / NSEG;
    let y = 0, z = 0;
    for (let r = 0; r <= NSEG; r++) {
      // le righe della PlaneGeometry vanno dall'alto (r = 0, alla spirale) verso il basso
      for (const i of [r * 2, r * 2 + 1]) { mPos.setY(i, y); mPos.setZ(i, z + lift * (r / NSEG)); }
      const th = a * (1 + curl * (r / NSEG));
      y -= seg * Math.cos(th); z -= seg * Math.sin(th);
    }
    mPos.needsUpdate = true;
    geoF.computeVertexNormals(); geoF.computeBoundingSphere();
    const fade = f > 0.72 ? 1 - (f - 0.72) / 0.28 : 1;
    frontMat.opacity = backMat.opacity = fade;
  }
  // la schermata intera a tutta larghezza: restituisce l'altezza occupata (16:10 finché l'immagine non arriva)
  const ok = (im) => im && im.complete && im.naturalWidth;
  function wideFit(ctx, im, x, y, w, bg) {
    const h = Math.round(w * (ok(im) ? im.naturalHeight / im.naturalWidth : 0.625));
    if (ok(im)) ctx.drawImage(im, x, y, w, h); else { ctx.fillStyle = bg; ctx.fillRect(x, y, w, h); }
    ctx.strokeStyle = 'rgba(20,20,24,0.12)'; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    return h;
  }
  // il logo con le lettere bianche per la copertina: l'SVG non dichiara width/height e alcuni browser non lo
  // disegnerebbero su canvas, quindi glieli si aggiunge prima di caricarlo
  const LOGO_AR = 543.8 / 235.5;
  const logoIm = new Image();
  fetch('media/logo/logo-bianco.svg').then((r) => r.text()).then((svg) => {
    logoIm.onload = () => { if (magSt.i === -1) drawPage(magSt.front, -1); };
    logoIm.src = URL.createObjectURL(new Blob([svg.replace('<svg ', '<svg width="544" height="236" ')], { type: 'image/svg+xml' }));
  }).catch(() => {});
  // una pagina: i = -1 la copertina, altrimenti un progetto
  function drawPage(P, i) {
    const { ctx, w, h } = P, n = magSt.items.length;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    if (i < 0) {
      ctx.fillStyle = '#16245e'; ctx.fillRect(0, 0, w, h);
      // in alto il logo Two Buttons (finché non arriva, il nome scritto), sotto la prima schermata intera
      if (ok(logoIm)) ctx.drawImage(logoIm, 36, 40, 150 * LOGO_AR, 150);
      else { ctx.fillStyle = '#f3f2ee'; ctx.font = '700 92px Helvena, Fustat, sans-serif'; ctx.fillText('Two Buttons', 36, 150, w - 72); }
      wideFit(ctx, magSt.imgs[0], 36, 240, w - 72, '#24378a');
      ctx.fillStyle = '#e7b85c'; ctx.font = '600 38px Fustat, system-ui, sans-serif'; ctx.fillText(tx('PORTFOLIO'), 38, h - 140);
      ctx.fillStyle = 'rgba(243,242,238,0.85)'; ctx.font = '400 27px Fustat, system-ui, sans-serif';
      ctx.fillText(magSt.items.map((x) => x.name).slice(0, 3).join(' · '), 38, h - 96, w - 76);
      ctx.fillStyle = 'rgba(243,242,238,0.6)'; ctx.font = '500 24px Fustat, system-ui, sans-serif'; ctx.fillText(tx('tocca per sfogliare ↑'), 38, h - 42);
    } else {
      const it = magSt.items[i];
      ctx.fillStyle = '#f6f4ef'; ctx.fillRect(0, 0, w, h);
      // un nome su due righe prende un corpo più piccolo, così il dominio non finisce sopra "tocca: pagina dopo"
      ctx.font = '700 56px Helvena, Fustat, sans-serif';
      const two = wrap(ctx, it.name, w - 68).length > 1;
      const ih = wideFit(ctx, magSt.imgs[i], 30, 30, w - 60, '#dcdbe4');
      let y = ih + 30 + 100;
      ctx.fillStyle = '#141418'; ctx.font = '700 84px Helvena, Fustat, sans-serif'; ctx.fillText(String(i + 1).padStart(2, '0'), 34, y);
      ctx.fillStyle = 'rgba(20,20,24,0.45)'; ctx.font = '500 24px Fustat, system-ui, sans-serif'; ctx.fillText(`/ ${String(n).padStart(2, '0')}`, 150, y - 6);
      ctx.fillStyle = '#d4141f'; ctx.font = '600 21px Fustat, system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.fillText(tx('TWO BUTTONS · PORTFOLIO'), w - 34, y - 8); ctx.textAlign = 'left';
      y += 72;
      ctx.fillStyle = '#141418'; ctx.font = `700 ${two ? 46 : 56}px Helvena, Fustat, sans-serif`;
      const lines = wrap(ctx, it.name, w - 68).slice(0, 2);
      const lh = two ? 48 : 60;
      lines.forEach((l, k) => ctx.fillText(l, 34, y + k * lh));
      y += lines.length * lh + 4;
      ctx.fillStyle = '#e7b85c'; ctx.fillRect(34, y, 84, 5); y += two ? 40 : 48;
      ctx.fillStyle = '#3c3c46'; ctx.font = '500 28px Fustat, system-ui, sans-serif'; ctx.fillText(it.kind || '', 34, y, w - 68); y += 42;
      ctx.fillStyle = '#2347e0'; ctx.font = '600 26px Fustat, system-ui, sans-serif'; ctx.fillText(it.domain || '', 34, y, w - 68);
      ctx.fillStyle = 'rgba(20,20,24,0.45)'; ctx.font = '500 22px Fustat, system-ui, sans-serif';
      ctx.fillText(i < n - 1 ? tx('tocca: pagina dopo ↑') : tx('tocca: si torna alla copertina ↑'), 34, h - 36);
    }
    P.t.needsUpdate = true;
  }
  const nextOf = (i) => (i + 1 >= magSt.items.length ? -1 : i + 1);
  function setWork(items) {
    magSt.items = items.slice();
    magSt.imgs = items.map((it, i) => {
      const im = new Image();
      im.onload = () => { if (i === 0 && magSt.i === -1) drawPage(magSt.front, -1); if (i === magSt.i) drawPage(magSt.front, i); if (i === nextOf(magSt.i)) drawPage(magSt.back, i); };
      return im;
    });
    drawPage(magSt.front, magSt.i); drawPage(magSt.back, nextOf(magSt.i));
  }
  // le copertine della rivista (una per progetto, ~50 kB l'una) si scaricano quando la porta del bagno si apre la
  // prima volta, non all'avvio: prima toglievano banda a ciò che serve subito
  let coversAsked = false;
  function loadCovers() {
    if (coversAsked || !magSt.imgs) return;
    coversAsked = true;
    magSt.imgs.forEach((im, i) => { im.src = magSt.items[i].cover; });
  }
  bendSheet(0);
  magSt.bend = bendSheet; // per le verifiche: posa del foglio a un punto preciso del giro

  /* ---- lavabo e specchio al neon sul fondo ---- */
  const SX = -9.75;
  const sink = group(g, [SX, 0, B.z0]);
  mk(lathe([[0, 0], [0.14, 0], [0.12, 0.05], [0.08, 0.3], [0.07, 0.7], [0.1, 0.78], [0, 0.78]], 40), porcelain, { parent: sink, pos: [0, 0, 0.3] });
  mk(lathe([[0, 0.72], [0.12, 0.72], [0.26, 0.82], [0.3, 0.9], [0.28, 0.915], [0.25, 0.86], [0.12, 0.79], [0, 0.78]], 48), porcelain, { parent: sink, pos: [0, 0, 0.3], scale: [1.2, 1, 1] });
  mk(cyl(0.018, 0.018, 0.2, 14), gold, { parent: sink, pos: [0, 1.0, 0.08] });
  mk(cyl(0.016, 0.016, 0.18, 14), gold, { parent: sink, pos: [0, 1.1, 0.16], rot: [Math.PI / 2, 0, 0] });
  mk(rbox(0.06, 0.05, 0.04, 0.012, 2), M.white, { parent: sink, pos: [0.22, 0.95, 0.16] });
  // specchio: riflette davvero il bagno (una camera cubica scatta quando ci si entra)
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
  const rail = group(g, [B.x1 - B.T / 2 - 0.06, 1.25, -3.25], [0, -Math.PI / 2, 0]);
  mk(cyl(0.014, 0.014, 0.8, 14), gold, { parent: rail, rot: [0, 0, Math.PI / 2] });
  for (const s of [-1, 1]) mk(cyl(0.012, 0.012, 0.06, 10), gold, { parent: rail, pos: [s * 0.4, 0, -0.03], rot: [Math.PI / 2, 0, 0] });
  const towel = (mat, x) => { mk(rbox(0.3, 0.62, 0.035, 0.015, 2), mat, { parent: rail, pos: [x, -0.29, 0.03] }); mk(rbox(0.3, 0.5, 0.035, 0.015, 2), mat, { parent: rail, pos: [x, -0.23, -0.02] }); };
  towel(new THREE.MeshStandardMaterial({ color: '#d81b28', roughness: 0.95 }), -0.19);
  towel(new THREE.MeshStandardMaterial({ color: '#2347e0', roughness: 0.95 }), 0.19);
  // la pianta in fondo a destra, accanto al lavabo: davanti alla porta deve restare il passaggio
  const pl = F.plant(M, { h: 1.05, potR: 0.17, potH: 0.36, leaves: 24, seed: 23 }); pl.position.set(B.x1 - 0.4, 0, B.z0 + 0.42); g.add(pl);
  // tappetino tondo davanti alla vasca
  mk(cyl(0.42, 0.42, 0.018, 48), new THREE.MeshStandardMaterial({ color: '#f4c6cc', roughness: 1 }), { parent: g, pos: [B.x0 + 1.32, 0.012, -4.3], scale: [1, 1, 1.4], cast: false });

  // luce del bagno: accesa quando la porta è aperta o dentro c'è qualcuno
  const light = new THREE.PointLight('#ffe6c8', 0, 4.2, 1.6);
  light.position.set(cx + 0.2, 2.3, cz + 0.2);
  scene.add(light);

  /* ---- i due tasti "vado in bagno": rosso sulla scrivania di Massimo, blu sul tavolino di Guglielmo ---- */
  const btnTex = canvasTex(128, 128, (ctx, w) => {
    ctx.fillStyle = 'rgba(0,0,0,0)'; ctx.clearRect(0, 0, w, w);
    ctx.fillStyle = '#ffffff'; ctx.font = '800 50px Fustat, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('WC', w / 2, w / 2 + 3);
  }, { aniso: 4 });
  const wcButtons = {};
  function callButton(key, who, pos, color, rot = [0, 0, 0], parent = g) {
    const b = group(parent, pos, rot); b.userData.dynamic = true;
    mk(rcyl(0.055, 0.022, 0.008, 32), M.black, { parent: b });
    const capG = group(b, [0, 0.022, 0]); capG.userData.dynamic = true;
    const mat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 });
    mk(lathe([[0, 0], [0.04, 0], [0.04, 0.012], [0.033, 0.026], [0.018, 0.033], [0, 0.035]], 40), mat, { parent: capG, dynamic: true });
    mk(new THREE.CircleGeometry(0.022, 32), new THREE.MeshBasicMaterial({ map: btnTex, transparent: true, depthWrite: false }), { parent: capG, pos: [0, 0.0356, 0], rot: [-Math.PI / 2, 0, 0], cast: false, receive: false, dynamic: true });
    const pick = mk(new THREE.BoxGeometry(0.16, 0.12, 0.16), M.proxy, { parent: b, pos: [0, 0.04, 0], cast: false, receive: false, dynamic: true });
    pick.userData.noAO = true; pick.userData.wcBtn = who;
    wcButtons[key] = { who, group: b, cap: capG, pick, mat };
  }
  callButton('massimo', 'massimo', [-10.66, 0.76, 0.86], '#e8202e', [0, -Math.PI / 2, 0]);
  callButton('guglielmo', 'guglielmo', [0.5, 0.405, -3.22], '#2a55ff', [0, 0.4, 0]);
  // la pulsantiera "chi va in bagno?" sul muro fuori, accanto al tastierino: un tasto per Massimo, uno per Guglielmo
  {
    const PZ = B.z1 - 1.15, PY = 1.32;
    const wall = group(g, [B.x1 + B.T / 2, PY, PZ]); wall.userData.dynamic = true;
    mk(rbox(0.03, 0.5, 0.6, 0.014, 2), M.black, { parent: wall, pos: [0.015, 0, 0] });
    const lab = canvasTex(600, 500, (ctx, w, h) => {
      ctx.fillStyle = '#16161c'; ctx.fillRect(0, 0, w, h);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#e7b85c'; ctx.font = '700 44px Fustat, system-ui, sans-serif'; ctx.fillText(tx('CHI VA IN BAGNO?'), w / 2, 62);
      ctx.fillStyle = '#f3f2ee'; ctx.font = '700 36px Fustat, system-ui, sans-serif';
      ctx.fillText('MASSIMO', w * 0.28, 430); ctx.fillText('GUGLIELMO', w * 0.72, 430);
    }, { aniso: 8 });
    mk(new THREE.PlaneGeometry(0.58, 0.483), new THREE.MeshBasicMaterial({ map: lab, toneMapped: false }), { parent: wall, pos: [0.031, 0, 0], rot: [0, Math.PI / 2, 0], cast: false });
    // i tasti escono dal muro (il loro asse y diventa la x del muro), più grandi di quelli da scrivania
    callButton('massimoW', 'massimo', [0.031, -0.005, 0.128], '#e8202e', [0, 0, -Math.PI / 2], wall);
    callButton('guglielmoW', 'guglielmo', [0.031, -0.005, -0.128], '#2a55ff', [0, 0, -Math.PI / 2], wall);
    wcButtons.massimoW.group.scale.setScalar(1.6); wcButtons.guglielmoW.group.scale.setScalar(1.6);
  }
  function pressButton(who, gsap) {
    for (const b of Object.values(wcButtons)) {
      if (b.who !== who) continue;
      gsap.killTweensOf(b.cap.position);
      gsap.timeline().to(b.cap.position, { y: 0.012, duration: 0.08, ease: 'power2.in' }).to(b.cap.position, { y: 0.022, duration: 0.35, ease: 'back.out(3)' });
    }
  }

  /* ---------------- comportamento ---------------- */
  const st = { open: false, busy: false, flush: 0, fogT: -1, wcOpen: true, unlocked: false, doorK: 0, doorTo: 0, doorFast: false, occ: null };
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
  // lo specchio "si accende": la camera cubica riprende il bagno (una volta, a luce accesa)
  function snapMirror(renderer) {
    if (!renderer) return;
    mirror.visible = false; fog.visible = false;
    cubeCam.update(renderer, scene);
    mirror.visible = true; fog.visible = true;
    snapDone = true;
  }

  // codice giusto: il led diventa verde; sbagliato: il tastierino trema e il led lampeggia
  function unlock() { st.unlocked = true; ledMat.color.set('#2cf06a'); if (!st.occ) drawKeys('open'); }
  function wrong(gsap, reducedMotion = false) {
    gsap.killTweensOf([ledMat.color, keysG.position]);
    ledMat.color.set('#ff3030');
    if (reducedMotion) return;
    gsap.fromTo(ledMat.color, { r: 1, g: 0.05, b: 0.05 }, { r: 0.25, g: 0, b: 0, duration: 0.16, repeat: 5, yoyo: true, ease: 'none', onComplete: () => ledMat.color.set(st.unlocked ? '#2cf06a' : '#ff3030') });
    gsap.fromTo(keysG.position, { z: KZ - 0.014 }, { z: KZ, duration: 0.5, ease: 'elastic.out(1, 0.25)' });
  }
  // chi è dentro: insegna, tastierino e luce
  function setOcc(who) {
    st.occ = who || null;
    drawSign(!!st.occ);
    drawKeys(st.occ ? 'occ' : st.unlocked ? 'open' : 'code');
  }
  drawSign(false);
  // la porta: apre e chiude, il libro rosso fa da maniglia. doorK va da 0 (chiusa) a 1 (aperta) e avanza con il tempo
  // (update), non con un tween: così anche le persone, che aspettano la porta aperta, dipendono solo dal tempo
  const doorQ = { cb: null };
  let lastLatch = null;
  function setDoor(open, gsap, { sfx, reducedMotion = false, onDone } = {}) {
    st.doorTo = open ? 1 : 0; st.busy = true; st.doorFast = reducedMotion; doorQ.cb = onDone || null;
    lastLatch = open ? null : () => sfx?.latch?.();
    if (open) {
      gsap.killTweensOf(red.rotation);
      gsap.timeline().to(red.rotation, { z: -0.42, duration: 0.3, ease: 'back.out(2)', onStart: () => sfx?.latch?.() })
        .add(() => sfx?.creak?.(), '+=0.03').to(red.rotation, { z: 0, duration: 0.3 }, '+=0.5');
    } else sfx?.creak?.();
    if (st.doorK === st.doorTo) { st.busy = false; const cb = doorQ.cb; doorQ.cb = null; cb?.(); }
  }
  const lightOn = (on, gsap) => gsap.to(light, { intensity: on ? 2.6 : 0, duration: 0.6, overwrite: true });
  // (compatibilità) aprire e chiudere = la porta
  const open = (gsap, o = {}) => setDoor(true, gsap, { ...o, onDone: () => { st.open = true; o.onOpen?.(); } });
  const close = (gsap, o = {}) => { st.open = false; return setDoor(false, gsap, o); };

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
    } else if (what === 'duck') {
      // strizzata: la paperella si schiaccia, fa il suo verso e torna su come la gomma
      sfx?.squeak?.(0.94 + Math.random() * 0.14);
      squeezeDuck(gsap, reducedMotion);
    }
    else if (what === 'wc') flush(gsap, sfx);
    else if (what === 'mirror') writeMirror(gsap, sfx);
  }
  function squeezeDuck(gsap, reducedMotion = false) {
    gsap.killTweensOf(duck.scale);
    if (reducedMotion) return;
    gsap.timeline()
      .to(duck.scale, { x: 1.2, y: 0.62, z: 1.16, duration: 0.08, ease: 'power2.out' })
      .to(duck.scale, { x: 1, y: 1, z: 1, duration: 0.9, ease: 'elastic.out(1.2, 0.28)' });
  }
  function pokeDuck(gsap, hgt, scratch = false) {
    gsap.killTweensOf(duck.position); gsap.killTweensOf(duck.rotation);
    const y0 = duck.rotation.y;
    const tl = gsap.timeline()
      .to(duck.position, { y: 0.71 + hgt, duration: 0.32, ease: 'power2.out' })
      .to(duck.position, { y: 0.71, duration: 0.45, ease: 'bounce.out' });
    if (scratch) tl.to(duck.rotation, { keyframes: [{ y: y0 + 1.1, duration: 0.14 }, { y: y0 - 0.5, duration: 0.12 }, { y: y0 + 1.4, duration: 0.14 }, { y: y0 + Math.PI * 2, duration: 0.4, ease: 'power2.out' }] }, 0);
    else tl.to(duck.rotation, { y: y0 + Math.PI * 2, duration: 0.75, ease: 'power2.inOut' }, 0);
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
      .to(wcLid.rotation, { x: 0, duration: 0.45, ease: 'power2.in' }, 1.9)
      .add(() => sfx?.lid?.(), 2.35)
      // riapertura senza rimbalzo: con la molla il coperchio entrava nella cassetta
      .to(wcLid.rotation, { x: LID_OPEN, duration: 0.8, ease: 'power3.out' }, 2.9);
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
  // il rotolo: srotola fino in fondo (i crediti corrono sul pavimento), poi si riavvolge
  function rollToggle(gsap, { sfx, reducedMotion = false } = {}) {
    rollSt.out = !rollSt.out;
    gsap.killTweensOf(rollSt);
    sfx?.tissue?.();
    const n = rollSt.out ? 3 : 2;
    for (let i = 1; i < n; i++) setTimeout(() => sfx?.tissue?.(), i * 900);
    return gsap.to(rollSt, { p: rollSt.out ? 1 : 0.04, duration: reducedMotion ? 0.01 : rollSt.out ? 3.2 : 2.1, ease: rollSt.out ? 'power1.inOut' : 'power2.inOut' });
  }
  // la rivista: ci si avvicina (main.js sposta la camera), ogni tocco gira la pagina verso l'alto; ci si allontana
  function magTake(gsap, { sfx } = {}) {
    if (magSt.on || !magSt.items.length) return;
    magSt.on = true;
    sfx?.page?.();
  }
  function magPut(gsap, { sfx } = {}) {
    if (!magSt.on) return;
    magSt.on = false;
  }
  function magNext(gsap, o = {}) {
    if (magSt.busy || !magSt.items.length) return;
    const j = nextOf(magSt.i);
    magSt.busy = true;
    // sotto c'è già la pagina dopo (disegnata in anticipo); quella sopra si solleva
    drawPage(magSt.back, j);
    o.sfx?.page?.();
    const st = { f: 0 };
    gsap.to(st, {
      f: 1, duration: o.reducedMotion ? 0.01 : 0.95, ease: 'none',
      onUpdate: () => bendSheet(st.f),
      onComplete: () => {
        // i ruoli si scambiano: la pagina che era sotto diventa quella sopra, distesa
        const was = magSt.front; magSt.front = magSt.back; magSt.back = was;
        frontMat.map = magSt.front.t; under.material.map = magSt.back.t;
        frontMat.needsUpdate = true; under.material.needsUpdate = true;
        magSt.i = j; bendSheet(0);
        drawPage(magSt.back, nextOf(j));
        magSt.busy = false;
        o.onDone?.(j);
      },
    });
  }

  // L'interno del bagno è una stanza chiusa con il tetto: a porta chiusa non si vede da nessun punto, quindi non si
  // disegna (palline della vasca, sanitari, specchio, rivista: oltre 100 mila triangoli e un centinaio di draw call
  // in meno a ogni passata). Torna visibile appena la porta si muove o la camera è dentro. Le luci non si toccano:
  // cambiarne il numero farebbe ricompilare tutti gli shader
  const inner = group(g); let innerSet = false, innerOn = true, warm = 0;
  function cull(camera) {
    if (!innerSet) {
      innerSet = true;
      g.updateMatrixWorld(true);
      const box = new THREE.Box3(), e = 0.03;
      const room = new THREE.Box3(new THREE.Vector3(B.x0 - e, -e, B.z0 - e), new THREE.Vector3(B.x1 - B.T / 2 + e, B.h + e, B.z1 - B.T / 2 + e));
      for (const o of [...g.children]) {
        if (o === inner || o === door) continue;
        let hasLight = false; o.traverse((c) => { if (c.isLight) hasLight = true; });
        if (hasLight || box.setFromObject(o).isEmpty() || !room.containsBox(box)) continue;
        inner.add(o); // g e inner hanno la stessa trasformazione: l'oggetto resta dov'è
      }
    }
    if (warm < 30) { warm++; return; } // i primi frame tutto resta visibile: texture e shader sono già caricati alla prima apertura
    const p = camera.position;
    const show = st.doorK > 0 || st.doorTo > 0 || st.occ === 'user' || (p.x > B.x0 && p.x < B.x1 && p.z > B.z0 && p.z < B.z1 && p.y < B.h);
    if (show) loadCovers();
    if (show !== innerOn) { innerOn = show; inner.visible = show; }
  }

  function update(t, dt, renderer, camera) {
    if (camera) cull(camera); // (le verifiche automatiche fanno avanzare il bagno a mano, senza camera)
    // palline in volo
    let moving = false;
    for (const b of bs) {
      if (b.k >= 1) continue;
      moving = true;
      b.k = THREE.MathUtils.clamp((t - b.t0) / b.d, 0, 1);
      if (b.k >= 1) b.a.copy(b.b);
    }
    if (moving) placeBalls();
    // la porta gira verso il suo obiettivo (1,15 s ad aprirsi, 1 s a chiudersi)
    if (st.doorK !== st.doorTo) {
      const was = st.doorK;
      st.doorK += Math.sign(st.doorTo - st.doorK) * Math.min(1, dt / (st.doorFast ? 0.01 : st.doorTo ? 1.15 : 1.0));
      if (Math.abs(st.doorTo - st.doorK) < 1e-4 || (st.doorK - st.doorTo) * (was - st.doorTo) < 0) st.doorK = st.doorTo;
      const e = st.doorK * st.doorK * (3 - 2 * st.doorK);
      door.rotation.y = DOOR_OPEN * e;
      if (st.doorK === st.doorTo) { st.busy = false; if (!st.doorTo) lastLatch?.(); const cb = doorQ.cb; doorQ.cb = null; cb?.(); }
    }
    const lit = light.intensity > 0.05;
    if (lit) {
      duck.rotation.z = Math.sin(t * 1.7) * 0.06;
      if (st.flush > 0) { st.flush -= dt; water.rotation.z += dt * 9 * Math.min(1, st.flush); }
      if (!snapDone && st.occ === 'user' && light.intensity > 2.4 && st.doorK > 0.9) snapMirror(renderer);
    }
    // il rotolo gira mentre la carta esce o rientra
    if (rollSt.p !== rollSt.last) { roll.rotation.x -= ((rollSt.p - rollSt.last) * LTOT) / RR; rollSt.last = rollSt.p; placeStrip(); }
  }

  const picks = [tubPick, duckPick, wcPick, mirrorPick, rollPick, runPick, magPick];
  // dove stanno le persone: K davanti alla porta (fuori dal giro della libreria) per bussare e aspettare che si apra,
  // E sulla soglia, I dentro, W1/W2 i posti dove si aspetta il proprio turno
  const spots = {
    knockM: [-9.4, -1.45], knockG: [-8.85, -1.45], sill: [-9.3, -2.0], inside: [-9.3, -3.4],
    waitM: [-10.2, -0.6], waitG: [-8.15, -0.95],
    knockAt: new THREE.Vector3(-9.2, 1.42, -1.93),
  };
  return {
    group: g, B, door, light, bookPick, keyPick, signPick, magPick, picks, st, spots, wcButtons,
    open, close, setDoor, setOcc, lightOn, poke, update, snapMirror, unlock, wrong,
    rollToggle, rollSt, magTake, magPut, magNext, magSt, setWork, pressButton, drawKeys,
    // dove guarda la camera: fuori davanti alla porta, poi dentro all'altezza degli occhi (yaw 0 = verso +z)
    view: {
      out: { pos: [B.doorX, 1.6, -0.35], yaw: Math.PI, pitch: -0.04 },
      in: { pos: [B.doorX + 0.05, 1.6, -2.95], yaw: Math.PI + 0.66, pitch: -0.2 },
      roll: { pos: [-9.45, 1.55, -2.72], yaw: Math.PI + 0.95, pitch: -1.06, fov: 52 },
      // davanti alla rivista appesa sopra il water
      mag: { pos: [B.x0 + 0.84, MYC + 0.02, MZ], yaw: -Math.PI / 2, pitch: -0.02, fov: 46 },
      magSize: [MW, MH],
    },
  };
}
