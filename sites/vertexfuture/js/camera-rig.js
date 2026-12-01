// Cinepresa virtuale: dolly, orbit, crane, fly-through e roll controllato su spline Catmull-Rom.
// Ogni chiave ha: p (progress globale), pos, look, fov, roll (rad), par (ampiezza del parallasse del puntatore).
// La regia mobile usa inquadrature più strette, percorsi semplificati (chiavi "d" solo desktop) e niente roll marcato.
import * as THREE from 'three';
import { clamp, smooth } from './util.js';
import { ORIGIN, ENTRY, ENTRY_N, ENTRY_T, LAB, STATIONS, blockById } from './world.js';

const deg = Math.PI / 180;
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const orbit = (angDeg, r, h, c = [0, 0, 0]) => [c[0] + Math.sin(angDeg * deg) * r, h, c[2] + Math.cos(angDeg * deg) * r];

function desktopKeys() {
  const SG1 = blockById('SG1');
  const flyY = SG1.y0 + SG1.fh * 0.5;
  const E = ENTRY, N = ENTRY_N, T = ENTRY_T;
  const inside = add(E, N, -2.6);
  return [
    // 01 THE ORIGIN — buio, la particella al centro; dolly indietro mentre nasce il reticolo, poi crane verso il terreno
    { p: 0.0, pos: [0, 14, 44], look: ORIGIN, fov: 30, par: 1.4 },
    { p: 0.03, pos: [0, 15, 52], look: ORIGIN, fov: 31, par: 1.6 },
    { p: 0.062, pos: [14, 36, 112], look: [0, 14, 0], fov: 34, par: 2.2, roll: -0.02 },
    { p: 0.09, pos: [16, 52, 104], look: [0, 2, 0], fov: 35, par: 2.2 },
    { p: 0.12, pos: orbit(11, 70, 50), look: [0, -5, 0], fov: 36, par: 2 },
    // 02 THE FOUNDATION — orbita attorno allo scavo, quota che scende
    { p: 0.15, pos: orbit(27, 62, 44), look: [0, -7, 0], fov: 36, par: 2.6 },
    { p: 0.18, pos: orbit(50, 56, 38), look: [0, -8, 0], fov: 37, par: 2.6, d: 1 },
    { p: 0.21, pos: orbit(77, 54, 32), look: [0, -8, 0], fov: 37, par: 2.6 },
    { p: 0.235, pos: orbit(101, 55, 28), look: [0, -7, 0], fov: 37, par: 2.4, d: 1 },
    // 03 THE RISE — spirale ascendente con la torre, poi il volo attraverso il giardino pensile
    { p: 0.255, pos: orbit(120, 58, 22), look: [0, 0, 0], fov: 38, par: 2 },
    { p: 0.282, pos: orbit(168, 62, 26), look: [0, 14, 0], fov: 40, par: 2, roll: 0.02 },
    { p: 0.31, pos: orbit(222, 60, 38), look: [0, 32, 0], fov: 42, par: 1.8, roll: 0.03 },
    { p: 0.328, pos: [-44, flyY + 2, 9], look: [0, flyY, 5.5], fov: 46, par: 0.8, roll: 0.0 },
    { p: 0.342, pos: [-14, flyY + 0.3, 5.6], look: [10, flyY, 5.2], fov: 52, par: 0.3 },
    { p: 0.352, pos: [6, flyY, 5.6], look: [30, flyY + 1, 5.0], fov: 54, par: 0.3, roll: -0.04 },
    { p: 0.366, pos: [34, flyY + 6, 8], look: [60, flyY + 18, 14], fov: 46, par: 1, roll: -0.05 },
    { p: 0.383, pos: [78, 40, 84], look: [0, 72, 0], fov: 40, par: 1.8, roll: -0.02 },
    { p: 0.405, pos: [104, 14, 158], look: [0, 54, 0], fov: 40, par: 1.6 },
    // 04 INSIDE THE STRUCTURE — avvicinamento alla facciata, varco, attraversamento, esploso tecnico
    { p: 0.425, pos: add(E, N, 52), look: add(E, [0, 1, 0]), fov: 36, par: 1.4 },
    { p: 0.445, pos: add(E, N, 22), look: E, fov: 38, par: 1 },
    { p: 0.46, pos: add(E, N, 8), look: E, fov: 44, par: 0.5 },
    { p: 0.47, pos: add(E, N, 0.6), look: add(E, N, -10), fov: 52, par: 0.3 },
    { p: 0.479, pos: inside, look: add(inside, T, 12), fov: 56, par: 0.5, roll: 0.02 },
    { p: 0.49, pos: add(add(E, N, 5), [0, 2, 0]), look: add(E, [0, 0, 0]), fov: 48, par: 1 },
    { p: 0.505, pos: [36, 78, 72], look: [2, 62, 0], fov: 40, par: 1.4 },
    { p: 0.528, pos: [42, 80, 80], look: [6, 64, 8], fov: 38, par: 1.4 },
    // 05 MATERIAL INTELLIGENCE — dolly sulla trave, ingresso nella materia, tre stazioni
    { p: 0.545, pos: add(LAB, [10, 6, 22]), look: LAB, fov: 36, par: 1 },
    { p: 0.558, pos: add(LAB, [2.5, 1.2, 7]), look: LAB, fov: 40, par: 0.5 },
    { p: 0.568, pos: add(LAB, [0.4, 0.3, 2.2]), look: add(LAB, [2, 0, 0]), fov: 50, par: 0.3 },
    { p: 0.58, pos: add(LAB, [5, 0.2, -0.5]), look: add(LAB, [26, 0, -1]), fov: 54, par: 0.6 },
    { p: 0.596, pos: [30, 64.4, 39.2], look: STATIONS.steel, fov: 44, par: 1 },
    { p: 0.614, pos: [42, 64.0, 38.5], look: STATIONS.concrete, fov: 46, par: 1 },
    { p: 0.632, pos: [58.5, 64.6, 40.2], look: STATIONS.glass, fov: 44, par: 1 },
    { p: 0.646, pos: [61, 65.6, 47.5], look: [70, 64.4, 39], fov: 42, par: 0.8 },
    // 06 THE CITY — uscita, la scala cambia: crane indietro e in alto
    { p: 0.662, pos: [86, 74, 86], look: [8, 56, 0], fov: 40, par: 1.4 },
    { p: 0.69, pos: [118, 98, 158], look: [0, 50, 0], fov: 38, par: 2 },
    { p: 0.73, pos: [168, 142, 248], look: [0, 38, 0], fov: 38, par: 2.4 },
    { p: 0.775, pos: [226, 200, 322], look: [0, 30, -16], fov: 38, par: 2.6 },
    // 07 BEYOND TOMORROW — sorvolo notturno con leggera inclinazione
    { p: 0.8, pos: [196, 168, 196], look: [-10, 40, -60], fov: 40, par: 2.4, roll: -0.04 },
    { p: 0.83, pos: [104, 138, 54], look: [-100, 34, -126], fov: 42, par: 2.4, roll: -0.08 },
    { p: 0.86, pos: [-24, 148, -76], look: [-150, 30, -170], fov: 42, par: 2.4, roll: 0.0, d: 1 },
    { p: 0.885, pos: [-124, 178, -150], look: [-40, 24, 10], fov: 40, par: 2.2, roll: 0.06 },
    // 08 THE FINAL STATEMENT — la camera si allontana, la città diventa simbolo
    { p: 0.905, pos: [-170, 236, -196], look: [0, 0, 0], fov: 40, par: 2 },
    { p: 0.94, pos: [-170, 350, -212], look: [0, 0, 0], fov: 40, par: 1.6 },
    { p: 0.966, pos: [-150, 482, -192], look: [0, 10, 0], fov: 40, par: 1.2 },
    { p: 1.0, pos: [-149, 485, -191], look: [0, 10, 0], fov: 40, par: 1.0 },
  ];
}

/** Regia mobile: stessa storia, inquadrature verticali e percorsi più semplici. */
function mobileKeys() {
  const out = [];
  for (const k of desktopKeys()) {
    if (k.d) continue;
    const m = { ...k };
    const dist = k.p < 0.12 ? 1.25 : k.p > 0.335 && k.p < 0.36 ? 1 : k.p > 0.455 && k.p < 0.6 ? 1.0 : k.p > 0.65 ? 1.12 : 1.18;
    m.pos = [k.look[0] + (k.pos[0] - k.look[0]) * dist, k.look[1] + (k.pos[1] - k.look[1]) * dist, k.look[2] + (k.pos[2] - k.look[2]) * dist];
    m.fov = Math.min(72, (k.fov || 38) * 1.42);
    m.roll = (k.roll || 0) * 0.4;
    m.par = (k.par || 1) * 0.6;
    out.push(m);
  }
  return out;
}

export function createCameraRig(camera, { mobile }) {
  let keys, posCurve, lookCurve, n;
  const tmpPos = new THREE.Vector3(), tmpLook = new THREE.Vector3();
  const right = new THREE.Vector3(), up = new THREE.Vector3(), fwd = new THREE.Vector3();
  const pose = { fov: 38, roll: 0, par: 1 };

  function build(isMobile) {
    keys = isMobile ? mobileKeys() : desktopKeys();
    n = keys.length;
    posCurve = new THREE.CatmullRomCurve3(keys.map((k) => new THREE.Vector3(...k.pos)), false, 'centripetal');
    lookCurve = new THREE.CatmullRomCurve3(keys.map((k) => new THREE.Vector3(...k.look)), false, 'centripetal');
  }
  build(mobile);

  /** Posa della camera al progress p (pura, senza puntatore). */
  function evaluate(p, outPos, outLook) {
    let i = 0;
    while (i < n - 2 && p > keys[i + 1].p) i++;
    const a = keys[i], b = keys[i + 1];
    const t = clamp((p - a.p) / (b.p - a.p));
    const u = (i + t) / (n - 1);
    posCurve.getPoint(u, outPos);
    lookCurve.getPoint(u, outLook);
    const s = smooth(t);
    pose.fov = (a.fov ?? 38) + ((b.fov ?? 38) - (a.fov ?? 38)) * s;
    pose.roll = (a.roll ?? 0) + ((b.roll ?? 0) - (a.roll ?? 0)) * s;
    pose.par = (a.par ?? 1) + ((b.par ?? 1) - (a.par ?? 1)) * s;
    return pose;
  }

  let lastFov = 0;
  function update(p, pointer) {
    evaluate(p, tmpPos, tmpLook);
    // parallasse: la camera si sposta sul proprio piano, lo sguardo resta quasi fermo → leggera variazione prospettica
    fwd.subVectors(tmpLook, tmpPos).normalize();
    right.crossVectors(fwd, camera.up).normalize();
    up.crossVectors(right, fwd).normalize();
    const px = pointer.x * pose.par, py = pointer.y * pose.par * 0.6;
    tmpPos.addScaledVector(right, px).addScaledVector(up, py);
    tmpLook.addScaledVector(right, px * 0.18).addScaledVector(up, py * 0.18);
    camera.position.copy(tmpPos);
    camera.lookAt(tmpLook);
    if (pose.roll) camera.rotateZ(pose.roll);
    if (Math.abs(pose.fov - lastFov) > 1e-3) {
      camera.fov = pose.fov;
      camera.updateProjectionMatrix();
      lastFov = pose.fov;
    }
  }

  /** Posa finale (p = 1): serve a collocare il simbolo davanti all'ultima inquadratura. */
  function finalPose() {
    const pos = new THREE.Vector3(), look = new THREE.Vector3();
    evaluate(1, pos, look);
    return { pos, look, fov: pose.fov };
  }

  return { update, evaluate, finalPose, rebuild: build, get keys() { return keys; } };
}
