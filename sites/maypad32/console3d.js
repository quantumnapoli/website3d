// MAYPAD32 — i due "oggetti" del gioco in Three.js procedurale.
// 1. LA SCHEDA: la vera PRG32 (foto ufficiale scontornata come faccia superiore) con spessore e componenti in rilievo:
//    joystick, display sul supporto rosso, pulsanti A·B·C·D, i due tastini sotto lo schermo.
// 2. IL CASE: il guscio grigio dalle quote della tavola tecnica del committente, diviso in due metà (fronte e retro)
//    con due piani di taglio, così nel livello 2 si chiude attorno alla scheda e le viti si avvitano.
// Unità: 1 = 10 mm. Guscio 14,5 × 7 × 2.
import { THREE, loadTexture } from './_shared/engine/core.js';

export const W = 14.5;
export const H = 7.0;
export const D = 2.0;
const FRONT = D / 2;

// scheda: 1600 × 682 px nella foto → 13,4 × 5,71 unità
export const PCB_W = 13.4;
export const PCB_H = PCB_W / 2.346;
const PCB_T = 0.16;
const TOP = PCB_T / 2;
// coordinate dalla foto (px su 1024 × 436) → unità scheda
const px = (x) => (x / 1024 - 0.5) * PCB_W;
const py = (y) => (0.5 - y / 436) * PCB_H;

/** Punti notevoli della scheda (coordinate locali), usati per le etichette "oggetto sbloccato" del livello 1. */
export const PCB_SPOTS = {
  display: [px(518), py(182), 0.62],
  joystick: [px(95), py(215), 0.95],
  buttons: [px(925), py(225), 0.55],
  logo: [px(125), py(92), TOP + 0.02],
  mini: [px(655), py(358), 0.3],
};

function roundedRect(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** Profilo frontale del guscio: rettangolo molto arrotondato con un leggero incavo al centro del lato basso (le impugnature). */
function shellShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  const notch = 0.22;
  s.moveTo(x + r, y);
  s.lineTo(-w * 0.3, y);
  s.bezierCurveTo(-w * 0.24, y, -w * 0.22, y + notch, -w * 0.16, y + notch);
  s.lineTo(w * 0.16, y + notch);
  s.bezierCurveTo(w * 0.22, y + notch, w * 0.24, y, w * 0.3, y);
  s.lineTo(x + w - r, y);
  s.bezierCurveTo(x + w - r * 0.35, y, x + w, y + r * 0.35, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.bezierCurveTo(x + w, y + h - r * 0.35, x + w - r * 0.35, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.bezierCurveTo(x + r * 0.35, y + h, x, y + h - r * 0.35, x, y + h - r);
  s.lineTo(x, y + r);
  s.bezierCurveTo(x, y + r * 0.35, x + r * 0.35, y, x + r, y);
  return s;
}

/** Contorno della scheda PRG32: angoli arrotondati e l'incavo largo sul lato basso (tra le due file di fori). */
export function pcbShape() {
  const w = PCB_W * 0.994, h = PCB_H * 0.99;
  const x0 = -w / 2, y0 = -h / 2, r = 0.5;
  const n1 = px(212), n2 = px(812), nd = 0.42, nr = 0.22;
  const s = new THREE.Shape();
  s.moveTo(x0 + r, y0);
  s.lineTo(n1 - nr, y0);
  s.quadraticCurveTo(n1, y0, n1, y0 + nr);
  s.lineTo(n1, y0 + nd - nr);
  s.quadraticCurveTo(n1, y0 + nd, n1 + nr, y0 + nd);
  s.lineTo(n2 - nr, y0 + nd);
  s.quadraticCurveTo(n2, y0 + nd, n2, y0 + nd - nr);
  s.lineTo(n2, y0 + nr);
  s.quadraticCurveTo(n2, y0, n2 + nr, y0);
  s.lineTo(-x0 - r, y0);
  s.quadraticCurveTo(-x0, y0, -x0, y0 + r);
  s.lineTo(-x0, -y0 - r);
  s.quadraticCurveTo(-x0, -y0, -x0 - r, -y0);
  s.lineTo(x0 + r, -y0);
  s.quadraticCurveTo(x0, -y0, x0, -y0 - r);
  s.lineTo(x0, y0 + r);
  s.quadraticCurveTo(x0, y0, x0 + r, y0);
  return s;
}

function canvasTex(size, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const letterTexture = (ch) => canvasTex(128, (x) => {
  x.fillStyle = '#141416';
  x.fillRect(0, 0, 128, 128);
  x.fillStyle = '#3a3b40';
  x.font = "900 70px 'Orbitron', system-ui, sans-serif";
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(ch, 64, 70);
});

// cappuccio del joystick della scheda: anelli concentrici grigi
const ringsTexture = () => canvasTex(128, (x) => {
  x.fillStyle = '#8d8e92';
  x.fillRect(0, 0, 128, 128);
  for (let r = 60; r > 4; r -= 9) {
    x.beginPath();
    x.arc(64, 64, r, 0, Math.PI * 2);
    x.strokeStyle = r % 2 ? '#6f7074' : '#a9aaae';
    x.lineWidth = 4;
    x.stroke();
  }
});

function shadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  // gradiente che arriva a zero prima del bordo: il piano non mostra spigoli
  const g = x.createRadialGradient(128, 128, 4, 128, 128, 126);
  g.addColorStop(0, 'rgba(0,0,10,.55)');
  g.addColorStop(0.55, 'rgba(0,0,10,.18)');
  g.addColorStop(1, 'rgba(0,0,10,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

/** Le facce interne del guscio tagliato (viste da dentro) escono più scure: sembra davvero un guscio cavo. */
function darkenBackFaces(mat, k = 0.42) {
  mat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>\n if (!gl_FrontFacing) gl_FragColor.rgb *= ${k.toFixed(2)};`);
  };
  return mat;
}

/** LA SCHEDA PRG32 in 3D. */
function buildPcb({ mobile }) {
  const g = new THREE.Group();
  const seg = mobile ? 24 : 40;

  // spessore: estrusione del contorno, bordo blu scuro con il rame che si vede sul taglio
  const body = new THREE.Mesh(
    new THREE.ExtrudeGeometry(pcbShape(), { depth: PCB_T, bevelEnabled: false, curveSegments: mobile ? 6 : 10 }),
    [new THREE.MeshStandardMaterial({ color: 0x0d2a86, roughness: 0.55 }), new THREE.MeshStandardMaterial({ color: 0x18307a, roughness: 0.4, metalness: 0.2 })],
  );
  body.position.z = -TOP;
  g.add(body);

  // faccia superiore: la foto ufficiale (lo scontorno fa da forma esatta)
  const topMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0.05, alphaTest: 0.5, transparent: false });
  const top = new THREE.Mesh(new THREE.PlaneGeometry(PCB_W, PCB_H), topMat);
  top.position.z = TOP + 0.002;
  g.add(top);

  // supporto rosso del display e vetro con lo schermo PRG32 acceso
  const red = new THREE.Mesh(new THREE.BoxGeometry(px(791) - px(222), py(22) - py(343), 0.06), new THREE.MeshStandardMaterial({ color: 0xd8301c, roughness: 0.5 }));
  red.position.set((px(222) + px(791)) / 2, (py(22) + py(343)) / 2, TOP + 0.24);
  g.add(red);
  const posts = new THREE.CylinderGeometry(0.12, 0.12, 0.24, 10);
  posts.rotateX(Math.PI / 2);
  [[240, 42], [772, 42], [240, 322], [772, 322]].forEach(([x, y]) => {
    const m = new THREE.Mesh(posts, new THREE.MeshStandardMaterial({ color: 0xb8a25a, roughness: 0.4, metalness: 0.6 }));
    m.position.set(px(x), py(y), TOP + 0.12);
    g.add(m);
  });
  const lcdW = px(746) - px(288), lcdH = py(30) - py(336);
  const lcdC = [(px(288) + px(746)) / 2, (py(30) + py(336)) / 2];
  const lcdBox = new THREE.Mesh(new THREE.BoxGeometry(lcdW + 0.12, lcdH + 0.12, 0.2), new THREE.MeshStandardMaterial({ color: 0xd9dbe0, roughness: 0.35, metalness: 0.5 }));
  lcdBox.position.set(lcdC[0], lcdC[1], TOP + 0.37);
  g.add(lcdBox);
  const screenMat = new THREE.MeshBasicMaterial({ color: 0x111122, toneMapped: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(lcdW, lcdH), screenMat);
  screen.position.set(lcdC[0], lcdC[1], TOP + 0.475);
  g.add(screen);

  // joystick: modulo bianco/oro, cappuccio grigio ad anelli
  const jx = px(95), jy = py(215);
  const jBase = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.55, 0.36), new THREE.MeshStandardMaterial({ color: 0xece9df, roughness: 0.6 }));
  jBase.position.set(jx + 0.18, jy, TOP + 0.18);
  g.add(jBase);
  const jGold = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.2, 0.3), new THREE.MeshStandardMaterial({ color: 0xe0a722, roughness: 0.4, metalness: 0.3 }));
  jGold.position.set(jx + 0.98, jy, TOP + 0.16);
  g.add(jGold);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.3, 16), new THREE.MeshStandardMaterial({ color: 0x5c5d62 }));
  stem.rotation.x = Math.PI / 2;
  stem.position.set(jx, jy, TOP + 0.5);
  g.add(stem);
  const capMats = [new THREE.MeshStandardMaterial({ color: 0x7d7e83, roughness: 0.7 }), new THREE.MeshStandardMaterial({ map: ringsTexture(), roughness: 0.75 }), new THREE.MeshStandardMaterial({ color: 0x7d7e83 })];
  const jCap = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.86, 0.32, seg), capMats);
  jCap.rotation.x = Math.PI / 2;
  jCap.position.set(jx, jy, TOP + 0.78);
  g.add(jCap);

  // pulsanti tattili A·B·C·D: base metallica quadrata e cappuccio nero
  const tactBase = new THREE.BoxGeometry(0.98, 0.98, 0.3);
  const tactCap = new THREE.CylinderGeometry(0.33, 0.35, 0.26, 24);
  tactCap.rotateX(Math.PI / 2);
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x2a2b30, roughness: 0.5, metalness: 0.4 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x141416, roughness: 0.35 });
  const tacts = [];
  [[970, 140], [880, 185], [970, 262], [880, 305]].forEach(([x, y]) => {
    const b = new THREE.Mesh(tactBase, baseMat);
    b.position.set(px(x), py(y), TOP + 0.15);
    const c = new THREE.Mesh(tactCap, capMat);
    c.position.set(px(x), py(y), TOP + 0.42);
    g.add(b, c);
    tacts.push(c);
  });
  // i due tastini sotto lo schermo
  const mini = new THREE.CylinderGeometry(0.16, 0.16, 0.16, 16);
  mini.rotateX(Math.PI / 2);
  [608, 703].forEach((x) => {
    const m = new THREE.Mesh(mini, capMat);
    m.position.set(px(x), py(358), TOP + 0.08);
    g.add(m);
  });

  return { group: g, topMat, screenMat, tacts, jCap };
}

/**
 * Costruisce scheda e case. Ritorna:
 * - group: tutto l'oggetto (da posizionare/ruotare);
 * - pcb, front, back, screws: le parti, per il montaggio del livello 2;
 * - setAssembly(k): 0 esploso (le due metà lontane, le viti fuori) → 1 console chiusa;
 * - showCase(v), showPcb(v): visibilità delle parti;
 * - updateClip(): da chiamare dopo aver mosso il gruppo (i piani di taglio sono in coordinate mondo);
 * - ready: promessa delle texture.
 */
export function buildConsole({ mobile = false } = {}) {
  const group = new THREE.Group();
  const front = new THREE.Group();
  const back = new THREE.Group();
  const screws = new THREE.Group();
  const pcb = buildPcb({ mobile });
  pcb.group.position.z = -0.25;
  group.add(pcb.group, back, front, screws);

  // guscio: un solo solido estruso, tagliato a metà da due piani (davanti tiene z ≥ 0, dietro z ≤ 0)
  const bevel = 0.42;
  const shellGeo = new THREE.ExtrudeGeometry(shellShape(W - bevel * 2, H - bevel * 2, 1.15), {
    depth: D - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: mobile ? 5 : 8, curveSegments: mobile ? 18 : 32,
  });
  shellGeo.translate(0, 0, -(D - bevel * 2) / 2);
  shellGeo.computeVertexNormals();
  const planeF = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const planeB = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
  const shellOpts = { color: 0xc6c7cb, roughness: 0.62, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.5, sheen: 0.3, sheenColor: new THREE.Color(0xffffff), side: THREE.DoubleSide };
  const shellF = new THREE.Mesh(shellGeo, darkenBackFaces(new THREE.MeshPhysicalMaterial({ ...shellOpts, clippingPlanes: [planeF] })));
  const shellB = new THREE.Mesh(shellGeo, darkenBackFaces(new THREE.MeshPhysicalMaterial({ ...shellOpts, clippingPlanes: [planeB] })));
  front.add(shellF);
  back.add(shellB);

  const dark = new THREE.MeshStandardMaterial({ color: 0x111114, roughness: 0.35, metalness: 0.1 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: 0.78 });
  const silver = new THREE.MeshStandardMaterial({ color: 0xa6a8ae, roughness: 0.32, metalness: 0.75 });
  const greyDark = new THREE.MeshStandardMaterial({ color: 0x6b6d73, roughness: 0.6 });
  const hole = new THREE.MeshStandardMaterial({ color: 0x2b2c31, roughness: 0.9 });

  // cornice dello schermo e schermo
  const bezel = new THREE.Mesh(new THREE.ExtrudeGeometry(roundedRect(7.5, 4.9, 0.28), { depth: 0.06, bevelEnabled: false, curveSegments: 6 }), dark);
  bezel.position.set(0, 0.5, FRONT - 0.03);
  front.add(bezel);
  const screenMat = new THREE.MeshBasicMaterial({ color: 0x222233, toneMapped: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 4.1), screenMat);
  screen.position.set(0, 0.5, FRONT + 0.04);
  front.add(screen);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 4.1), new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.05, metalness: 0, clearcoat: 1, transparent: true, opacity: 0.18 }));
  glass.position.set(0, 0.5, FRONT + 0.05);
  front.add(glass);

  // joystick del case: anello, cappuccio concavo, frecce
  const jx = -5.47, jy = 0.58;
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.22, 0.14, 48), silver);
  ring.rotation.x = Math.PI / 2;
  ring.position.set(jx, jy, FRONT + 0.05);
  front.add(ring);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.96, 0.62, 40), rubber);
  cap.rotation.x = Math.PI / 2;
  cap.position.set(jx, jy, FRONT + 0.36);
  front.add(cap);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.12, 12, 40), rubber);
  lip.position.set(jx, jy, FRONT + 0.67);
  front.add(lip);
  const tri = new THREE.Shape();
  tri.moveTo(0, 0.26); tri.lineTo(0.26, -0.14); tri.lineTo(-0.26, -0.14); tri.lineTo(0, 0.26);
  const triGeo = new THREE.ExtrudeGeometry(tri, { depth: 0.05, bevelEnabled: false });
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(triGeo, greyDark);
    const a = (i * Math.PI) / 2;
    m.position.set(jx + Math.sin(a) * 1.6, jy + Math.cos(a) * 1.6, FRONT - 0.01);
    m.rotation.z = -a;
    front.add(m);
  }

  // pulsanti A e B
  const btnGeo = new THREE.CylinderGeometry(0.6, 0.62, 0.34, 40);
  [['A', 6.2, 0.83], ['B', 4.73, -0.05]].forEach(([ch, x, y]) => {
    const b = new THREE.Mesh(btnGeo, dark);
    b.rotation.x = Math.PI / 2;
    b.position.set(x, y, FRONT + 0.15);
    front.add(b);
    const top = new THREE.Mesh(new THREE.CircleGeometry(0.6, 40), new THREE.MeshStandardMaterial({ map: letterTexture(ch), roughness: 0.4 }));
    top.position.set(x, y, FRONT + 0.325);
    front.add(top);
  });

  // speaker: due griglie di fori
  const holeGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.04, 10);
  holeGeo.rotateX(Math.PI / 2);
  const rows = [8, 9, 9, 8];
  const holesPer = rows.reduce((a, b) => a + b, 0);
  const holes = new THREE.InstancedMesh(holeGeo, hole, holesPer * 2);
  const m4 = new THREE.Matrix4();
  let n = 0;
  [-5.56, 5.54].forEach((cx) => {
    rows.forEach((cols, r) => {
      for (let c = 0; c < cols; c++) {
        m4.makeTranslation(cx + (c - (cols - 1) / 2) * 0.22, -2.26 + (1.5 - r) * 0.22, FRONT + 0.0);
        holes.setMatrixAt(n++, m4);
      }
    });
  });
  front.add(holes);

  // lato alto: tasti dorsali L/R e USB-C (montati sulla metà frontale)
  const shoulderGeo = new THREE.ExtrudeGeometry(roundedRect(1.7, 0.9, 0.22), { depth: 0.36, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 3 });
  shoulderGeo.rotateX(-Math.PI / 2);
  [-5.4, 5.4].forEach((x) => {
    const s = new THREE.Mesh(shoulderGeo, rubber);
    s.position.set(x, H / 2 - 0.12, 0.05);
    front.add(s);
  });
  const usbGeo = new THREE.ExtrudeGeometry(roundedRect(1.0, 0.34, 0.16), { depth: 0.04, bevelEnabled: false });
  usbGeo.rotateX(-Math.PI / 2);
  const usb = new THREE.Mesh(usbGeo, dark);
  usb.position.set(0, H / 2 + 0.005, 0.02);
  front.add(usb);

  // retro: pannello e quattro viti (con l'intaglio a croce, così si vede che girano)
  const panel = new THREE.Mesh(
    new THREE.ExtrudeGeometry(roundedRect(6.5, 4.2, 0.35), { depth: 0.05, bevelEnabled: false, curveSegments: 6 }),
    new THREE.MeshPhysicalMaterial({ color: 0xbcbdc1, roughness: 0.5, clearcoat: 0.2 }),
  );
  panel.position.set(0, 0.1, -FRONT - 0.03);
  back.add(panel);
  const screwHead = new THREE.CylinderGeometry(0.2, 0.2, 0.06, 24);
  screwHead.rotateX(Math.PI / 2);
  const slot = new THREE.BoxGeometry(0.3, 0.06, 0.02);
  const slotMat = new THREE.MeshBasicMaterial({ color: 0x3c3d42 });
  const screwShaft = new THREE.CylinderGeometry(0.08, 0.05, 1.1, 10);
  screwShaft.rotateX(Math.PI / 2);
  const SCREWS = [[-6.25, 2.55], [6.25, 2.55], [-6.25, -2.55], [6.25, -2.55]];
  SCREWS.forEach(([x, y]) => {
    const s = new THREE.Group();
    const head = new THREE.Mesh(screwHead, silver);
    const sl1 = new THREE.Mesh(slot, slotMat);
    const sl2 = new THREE.Mesh(slot, slotMat);
    sl1.position.z = sl2.position.z = -0.035;
    sl2.rotation.z = Math.PI / 2;
    const shaft = new THREE.Mesh(screwShaft, silver);
    shaft.position.z = 0.55;
    s.add(head, sl1, sl2, shaft);
    s.userData.home = new THREE.Vector3(x, y, -FRONT - 0.03);
    s.position.copy(s.userData.home);
    screws.add(s);
  });

  // ombra di contatto (non ruota con la console: la si aggiunge al contenitore esterno)
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.35, W * 0.42), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, opacity: 0.9 }));
  shadow.renderOrder = 0;

  const ready = Promise.all([
    loadTexture('media/official/screen-prg32.webp').then((t) => {
      if (!t) return;
      [screenMat, pcb.screenMat].forEach((m) => { m.map = t; m.color.set(0xffffff); m.needsUpdate = true; });
    }),
    loadTexture(mobile ? 'media/official/pcb-prg32-1024.webp' : 'media/official/pcb-prg32.webp').then((t) => {
      if (!t) return;
      t.anisotropy = 4;
      pcb.topMat.map = t;
      pcb.topMat.needsUpdate = true;
    }),
  ]);

  // montaggio: 0 = esploso, 1 = chiuso
  let asm = -1;
  function setAssembly(k) {
    if (Math.abs(k - asm) < 0.0005) return;
    asm = k;
    // le metà arrivano con un piccolo ritardo l'una sull'altra; le viti per ultime, girando
    const kb = Math.min(1, k * 1.35);
    const kf = Math.max(0, Math.min(1, (k - 0.1) * 1.35));
    const ks = Math.max(0, Math.min(1, (k - 0.55) / 0.45));
    back.position.set(0, -0.4 * (1 - kb), -5.2 * (1 - kb) ** 1.6);
    back.rotation.x = 0.25 * (1 - kb);
    front.position.set(0, 0.6 * (1 - kf), 4.6 * (1 - kf) ** 1.6);
    front.rotation.x = -0.3 * (1 - kf);
    screws.children.forEach((s, i) => {
      const d = (1 - ks) * (4.5 + i * 0.4);
      s.position.set(s.userData.home.x * (1 + 0.12 * (1 - ks)), s.userData.home.y * (1 + 0.12 * (1 - ks)), s.userData.home.z - d);
      s.rotation.z = (1 - ks) * Math.PI * 6;
    });
  }
  setAssembly(1);

  const showCase = (v) => { front.visible = v; back.visible = v; screws.visible = v; };
  const showPcb = (v) => { pcb.group.visible = v; };
  showPcb(false);

  // piani di taglio in coordinate mondo: seguono le due metà
  const localF = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const localB = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
  function updateClip() {
    planeF.copy(localF).applyMatrix4(front.matrixWorld);
    planeB.copy(localB).applyMatrix4(back.matrixWorld);
  }

  return { group, shadow, pcb, front, back, screws, setAssembly, showCase, showPcb, updateClip, ready, screen };
}
