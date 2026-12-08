// MAYPAD32 — la console in Three.js procedurale, dalle quote della tavola tecnica del committente.
// Unità: 1 = 10 mm. Guscio 14,5 × 7 × 2. Dentro c'è la vera scheda PRG32 (foto ufficiale scontornata).
import { THREE, loadTexture } from './_shared/engine/core.js';

export const W = 14.5;
export const H = 7.0;
export const D = 2.0;
const FRONT = D / 2;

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

function letterTexture(ch) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#141416';
  x.fillRect(0, 0, 128, 128);
  x.fillStyle = '#3a3b40';
  x.font = "900 70px 'Orbitron', system-ui, sans-serif";
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(ch, 64, 70);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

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

/**
 * Costruisce la console. Ritorna:
 * - group: da posizionare/ruotare;
 * - setXray(k): 0 guscio pieno → 1 guscio di vetro con la scheda in vista (il morphing);
 * - ready: promessa delle texture (schermo PRG32, scheda).
 */
export function buildConsole({ mobile = false } = {}) {
  const group = new THREE.Group();
  const fadeMats = [];   // materiali che svaniscono nei raggi X
  const track = (m) => { m.userData.baseOpacity = m.opacity; fadeMats.push(m); return m; };

  // guscio
  const bevel = 0.42;
  const shellGeo = new THREE.ExtrudeGeometry(shellShape(W - bevel * 2, H - bevel * 2, 1.15), {
    depth: D - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: mobile ? 5 : 8, curveSegments: mobile ? 18 : 32,
  });
  shellGeo.translate(0, 0, -(D - bevel * 2) / 2);
  shellGeo.computeVertexNormals();
  const shellMat = track(new THREE.MeshPhysicalMaterial({ color: 0xc6c7cb, roughness: 0.62, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.5, sheen: 0.3, sheenColor: new THREE.Color(0xffffff), transparent: true }));
  const shell = new THREE.Mesh(shellGeo, shellMat);
  shell.renderOrder = 2;
  group.add(shell);

  // contorni a raggi X (compaiono quando il guscio si fa vetro)
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(shellGeo, 28), new THREE.LineBasicMaterial({ color: 0xff3df2, transparent: true, opacity: 0, depthWrite: false }));
  edges.renderOrder = 3;
  group.add(edges);

  const dark = track(new THREE.MeshStandardMaterial({ color: 0x111114, roughness: 0.35, metalness: 0.1, transparent: true }));
  const rubber = track(new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: 0.78, transparent: true }));
  const silver = track(new THREE.MeshStandardMaterial({ color: 0xa6a8ae, roughness: 0.32, metalness: 0.75, transparent: true }));
  const greyDark = track(new THREE.MeshStandardMaterial({ color: 0x6b6d73, roughness: 0.6, transparent: true }));
  const hole = track(new THREE.MeshStandardMaterial({ color: 0x2b2c31, roughness: 0.9, transparent: true }));

  // cornice dello schermo e schermo
  const bezel = new THREE.Mesh(new THREE.ExtrudeGeometry(roundedRect(7.5, 4.9, 0.28), { depth: 0.06, bevelEnabled: false, curveSegments: 6 }), dark);
  bezel.position.set(0, 0.5, FRONT - 0.03);
  group.add(bezel);
  const screenMat = track(new THREE.MeshBasicMaterial({ color: 0x222233, toneMapped: false, transparent: true }));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 4.1), screenMat);
  screen.position.set(0, 0.5, FRONT + 0.04);
  group.add(screen);
  // un velo lucido sopra lo schermo
  const glassMat = track(new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.05, metalness: 0, clearcoat: 1, transparent: true, opacity: 0.18 }));
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 4.1), glassMat);
  glass.position.set(0, 0.5, FRONT + 0.05);
  group.add(glass);

  // joystick: anello, cappuccio concavo, frecce
  const jx = -5.47, jy = 0.58;
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.22, 0.14, 48), silver);
  ring.rotation.x = Math.PI / 2;
  ring.position.set(jx, jy, FRONT + 0.05);
  group.add(ring);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.96, 0.62, 40), rubber);
  cap.rotation.x = Math.PI / 2;
  cap.position.set(jx, jy, FRONT + 0.36);
  group.add(cap);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.12, 12, 40), rubber);
  lip.position.set(jx, jy, FRONT + 0.67);
  group.add(lip);
  const tri = new THREE.Shape();
  tri.moveTo(0, 0.26); tri.lineTo(0.26, -0.14); tri.lineTo(-0.26, -0.14); tri.lineTo(0, 0.26);
  const triGeo = new THREE.ExtrudeGeometry(tri, { depth: 0.05, bevelEnabled: false });
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(triGeo, greyDark);
    const a = (i * Math.PI) / 2;
    m.position.set(jx + Math.sin(a) * 1.6, jy + Math.cos(a) * 1.6, FRONT - 0.01);
    m.rotation.z = -a;
    group.add(m);
  }

  // pulsanti A e B
  const btnGeo = new THREE.CylinderGeometry(0.6, 0.62, 0.34, 40);
  [['A', 6.2, 0.83], ['B', 4.73, -0.05]].forEach(([ch, x, y]) => {
    const b = new THREE.Mesh(btnGeo, dark);
    b.rotation.x = Math.PI / 2;
    b.position.set(x, y, FRONT + 0.15);
    group.add(b);
    const topMat = track(new THREE.MeshStandardMaterial({ map: letterTexture(ch), roughness: 0.4, transparent: true }));
    const top = new THREE.Mesh(new THREE.CircleGeometry(0.6, 40), topMat);
    top.position.set(x, y, FRONT + 0.325);
    group.add(top);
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
  group.add(holes);

  // lato alto: tasti dorsali L/R e USB-C
  const shoulderGeo = new THREE.ExtrudeGeometry(roundedRect(1.7, 0.9, 0.22), { depth: 0.36, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 3 });
  shoulderGeo.rotateX(-Math.PI / 2);
  [-5.4, 5.4].forEach((x) => {
    const s = new THREE.Mesh(shoulderGeo, rubber);
    s.position.set(x, H / 2 - 0.12, 0.05);
    group.add(s);
  });
  const usbGeo = new THREE.ExtrudeGeometry(roundedRect(1.0, 0.34, 0.16), { depth: 0.04, bevelEnabled: false });
  usbGeo.rotateX(-Math.PI / 2);
  const usb = new THREE.Mesh(usbGeo, dark);
  usb.position.set(0, H / 2 + 0.005, 0.02);
  group.add(usb);

  // retro: quattro viti e pannello
  const screwGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.05, 24);
  screwGeo.rotateX(Math.PI / 2);
  [[-6.25, 2.55], [6.25, 2.55], [-6.25, -2.55], [6.25, -2.55]].forEach(([x, y]) => {
    const s = new THREE.Mesh(screwGeo, dark);
    s.position.set(x, y, -FRONT - 0.005);
    group.add(s);
  });
  const panelMat = track(new THREE.MeshPhysicalMaterial({ color: 0xbcbdc1, roughness: 0.5, clearcoat: 0.2, transparent: true }));
  const panelGeo = new THREE.ExtrudeGeometry(roundedRect(6.5, 4.2, 0.35), { depth: 0.05, bevelEnabled: false, curveSegments: 6 });
  const panel = new THREE.Mesh(panelGeo, panelMat);
  panel.position.set(0, 0.1, -FRONT - 0.03);
  group.add(panel);

  // dentro: la scheda PRG32 (foto ufficiale) — visibile solo nei raggi X
  const pcbMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, toneMapped: false, depthWrite: false, side: THREE.DoubleSide });
  const pcb = new THREE.Mesh(new THREE.PlaneGeometry(13.4, 13.4 / 2.346), pcbMat);
  pcb.position.set(0, -0.05, 0.05);
  pcb.renderOrder = 1;
  group.add(pcb);

  // ombra di contatto (non ruota con la console: la si aggiunge al contenitore esterno)
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.35, W * 0.42), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, opacity: 0.9 }));
  shadow.renderOrder = 0;

  const ready = Promise.all([
    loadTexture('media/official/screen-prg32.webp').then((t) => { if (t) { screenMat.map = t; screenMat.color.set(0xffffff); screenMat.needsUpdate = true; } }),
    loadTexture(mobile ? 'media/official/pcb-prg32-1024.webp' : 'media/official/pcb-prg32.webp').then((t) => { if (t) { pcbMat.map = t; pcbMat.needsUpdate = true; } }),
  ]);

  let xr = -1;
  function setXray(k) {
    if (Math.abs(k - xr) < 0.002) return;
    xr = k;
    shellMat.opacity = 1 - 0.8 * k;
    shellMat.depthWrite = k < 0.02;
    fadeMats.forEach((m) => {
      if (m === shellMat) return;
      m.opacity = m.userData.baseOpacity * (1 - k * 0.85);
      m.depthWrite = k < 0.02;
    });
    edges.material.opacity = Math.min(1, k * 1.4) * 0.9;
    pcbMat.opacity = Math.min(1, k * 1.25);
    pcb.visible = k > 0.001;
    edges.visible = k > 0.001;
  }
  setXray(0);

  return { group, shadow, setXray, ready, screen };
}
