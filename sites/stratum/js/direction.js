// STRATUM — regia: percorso della camera (chiavi su p, con variante per il telefono) e parametri di scena per zona.
// Tutto è funzione pura di p: lo scroll è reversibile. Le chiavi sono espresse per battuta (id + frazione locale),
// così cambiare la lunghezza di una sezione non sposta la regia delle altre.
import { CameraRig, presetTrack, seg } from '../_shared/engine/vol3/index.js';
import { WORLD, ZONES, MONOLITH, shaftAxis, fracture } from './world.js';

/** Punto di arrivo: il centro del monolite, in piedi nel lago al centro della camera magmatica; il pozzo sbuca di lato. */
export function chamberCenter() {
  const a = shaftAxis(ZONES.magma[1]);
  return [a[0] - 3, ZONES.chamber.lake + 0.1 + MONOLITH.h / 2, a[1] - 22];
}

export function createDirection(timeline, camera) {
  const beat = (id) => timeline.beats.find((b) => b.id === id);
  const at = (id, k) => { const b = beat(id); return b.start + (b.end - b.start) * k; };

  // chiave di discesa: la macchina sta sull'asse del pozzo (più uno scarto) e guarda più in basso lungo l'asse
  const down = (p, y, { ahead = 15, off = [0, 0], aim = [0, 0], fov = 50, roll = 0, m = null } = {}) => {
    const a = shaftAxis(y), b = shaftAxis(y - ahead);
    const k = { p, pos: [a[0] + off[0], y, a[1] + off[1]], target: [b[0] + aim[0], y - ahead, b[1] + aim[1]], fov, roll };
    if (m) {
      const ah = m.ahead ?? ahead, bm = shaftAxis(y - ah), o = m.off ?? off, ai = m.aim ?? aim;
      k.m = { pos: [a[0] + o[0], y, a[1] + o[1]], target: [bm[0] + ai[0], y - ah, bm[1] + ai[1]], fov: m.fov ?? fov };
    }
    return k;
  };

  const sx = shaftAxis(-10)[0], sz = WORLD.SHAFT_Z;
  const C = chamberCenter();
  const Z = ZONES;

  const keys = [
    // ---- superficie: campo largo sul massiccio, poi un lento avvicinamento mentre la frattura si apre
    // (la macchina sta a est della frattura: così inquadra la parete del blocco ovest, quella che prende il sole)
    { p: 0, pos: [11, 9.6, 49], target: [0.5, 7.2, -18], fov: 37, m: { pos: [7, 15, 60], target: [1, 3.4, -18], fov: 40 } },
    { p: at('superficie', 0.82), pos: [9.5, 9.6, 36], target: [0, 4.2, -18], fov: 37, m: { pos: [7, 15, 48], target: [1, 0.5, -18], fov: 40 } },
    // ---- sezione: la macchina sale sul blocco est e inquadra la parete appena scoperta del blocco ovest
    { p: at('sezione', 0.14), pos: [21.5, 16.5, 9], target: [-4, 0.5, -15], fov: 34, hold: true, m: { pos: [25, 25, 14], target: [-2.5, 2.5, -14], fov: 37, shift: 0.1 } },
    { p: at('sezione', 0.88), pos: [20.5, 16, 7], target: [-4, 0.5, -15], fov: 34, m: { pos: [24, 24.5, 12], target: [-2.5, 2.5, -14], fov: 37, shift: 0.1 } },
    // ---- tuffo: sopra la frattura, lo sguardo ruota verso il basso, poi giù tra le pareti
    { p: at('sedimenti', 0.07), pos: [sx + 2.2, 13, sz + 6.5], target: [sx, -19, sz - 0.5], fov: 44 },
    { p: at('sedimenti', 0.26), pos: [sx + 0.9, 1.5, sz + 1.6], target: [sx, -24, sz - 0.2], fov: 50 },
    down(at('sedimenti', 0.46), -17, { ahead: 14, off: [0.5, 0.6], fov: 52 }),
    down(at('sedimenti', 0.74), -42, { off: [1.1, -0.4], aim: [-4, 0], fov: 52, roll: 0.05, m: { aim: [0, 0] } }),
    // ---- formazioni rocciose: l'imbuto di colonne
    // (la macchina rallenta sopra l'anfiteatro di colonne e lo guarda dall'alto prima di infilarsi nella gola)
    down(at('basalti', 0.0), Z.sediment[1] + 9, { off: [-0.6, 0.8], fov: 54, roll: -0.04 }),
    down(at('basalti', 0.5), Z.sediment[1] - 1, { ahead: 16, off: [0.5, 0.6], aim: [-4.5, 0], fov: 54, roll: 0.03, m: { aim: [0, 0] } }),
    down(at('basalti', 0.82), -97, { ahead: 16, off: [0.8, 0.5], fov: 56, roll: 0.1 }),
    // ---- cavità cristalline: si entra dall'alto, ci si accosta alla parete e lo sguardo si alza sui cristalli
    down(at('cristalli', 0.0), Z.basalt[1] + 5, { off: [-0.5, -0.6], fov: 54, roll: 0.02 }),
    down(at('cristalli', 0.38), -134, { ahead: 9, off: [-5.5, 2.5], aim: [7.5, -3], fov: 50, roll: -0.08, m: { off: [-4.5, 2], aim: [6, -2.5], fov: 56 } }),
    down(at('cristalli', 0.7), -148, { ahead: 10, off: [-3, -1.5], aim: [6, 4], fov: 50, roll: 0.03, m: { off: [-2.5, -1], aim: [5, 3], fov: 56 } }),
    // ---- faglie
    down(at('faglie', 0.0), Z.geode[1] + 2, { off: [0.6, 0.4], fov: 54, roll: 0.06 }),
    down(at('faglie', 0.5), -188, { ahead: 13, off: [-1, 0.7], aim: [-3.5, 0], fov: 54, roll: -0.09, m: { aim: [0, 0] } }),
    // ---- zone magmatiche
    down(at('magma', 0.0), Z.fault[1] + 2, { off: [0.8, -0.5], fov: 56, roll: 0.04 }),
    down(at('magma', 0.6), -236, { ahead: 16, off: [-0.4, 0.6], aim: [-4, 0], fov: 58, roll: -0.03, m: { aim: [0, 0] } }),
    // ---- camera magmatica: si sbuca dalla volta, gru verso il basso e carrello indietro fino alla vista frontale
    { p: at('camera', 0.02), pos: [C[0] + 3.2, Z.magma[1] - 2, C[2] + 22.5], target: [C[0] + 1.5, C[1] - 2, C[2] + 6], fov: 58 },
    { p: at('camera', 0.26), pos: [C[0] + 17, C[1] + 17, C[2] + 40], target: [C[0] - 7.4, C[1] + 0.5, C[2] + 3.1], fov: 42, m: { pos: [C[0] + 12, C[1] + 22, C[2] + 50], target: [C[0], C[1] - 1, C[2]], fov: 46 } },
    { p: at('camera', 0.62), pos: [C[0] + 5, C[1] + 5, C[2] + 47], target: [C[0], C[1] - 1.5, C[2]], fov: 37, m: { pos: [C[0] + 3, C[1] + 8, C[2] + 56], target: [C[0], C[1] - 4, C[2]], fov: 42 } },
    { p: 1, pos: [C[0], C[1] + 1.2, C[2] + 48], target: [C[0], C[1] - 4.6, C[2]], fov: 36, hold: true, m: { pos: [C[0], C[1] + 2, C[2] + 47], target: [C[0], C[1] - 5.5, C[2]], fov: 44 } },
  ];

  // Due regie sulle stesse chiavi. Il nucleo sceglie le varianti "m" per ogni telefono, anche tenuto in orizzontale,
  // dove però lo schermo è largo e i testi stanno a sinistra: lì vale la regia da scrivania (chiavi senza "m").
  // La scelta si rifà a ogni fotogramma, quindi ruotare il telefono cambia regia senza ricaricare.
  const opts = { parallaxTarget: 0.15, maxFov: 74, fitAmount: 0.5 };
  const rigTall = new CameraRig(camera, keys, { ...opts, parallax: [1.4, 0.7] });
  const rigWide = new CameraRig(camera, keys.map(({ m, ...k }) => k), { ...opts, parallax: [1.4, 0.7] });
  const rigNow = () => (window.innerWidth > window.innerHeight ? rigWide : rigTall);
  const rig = rigTall;

  // parametri d'atmosfera del sottosuolo: una "stazione" per zona, interpolati su p
  const st = (p, values) => ({ p, values });
  const deep = presetTrack([
    st(at('sedimenti', 0.2), { fog: [0.03, 0.032, 0.036], den: 0.02, sky: 1, lamp: 0.25, lampCol: [1, 0.95, 0.85], amb: [0.05, 0.05, 0.055], heat: 0, exposure: 1.0, bloom: 0.55, shake: 0 }),
    st(at('sedimenti', 0.6), { fog: [0.10, 0.085, 0.06], den: 0.05, sky: 0.7, lamp: 1.1, lampCol: [1, 0.93, 0.8], amb: [0.035, 0.03, 0.022], heat: 0, exposure: 1.05, bloom: 0.55, shake: 0 }),
    st(at('basalti', 0.35), { fog: [0.012, 0.012, 0.014], den: 0.02, sky: 0.12, lamp: 1.7, lampCol: [1, 0.96, 0.9], amb: [0.02, 0.02, 0.023], heat: 0, exposure: 1.05, bloom: 0.5, shake: 0 }),
    st(at('cristalli', 0.4), { fog: [0.006, 0.02, 0.019], den: 0.02, sky: 0, lamp: 1.7, lampCol: [1, 0.98, 0.94], amb: [0.006, 0.016, 0.015], heat: 0, exposure: 1.0, bloom: 0.85, shake: 0 }),
    st(at('faglie', 0.4), { fog: [0.03, 0.028, 0.026], den: 0.045, sky: 0, lamp: 1.5, lampCol: [1, 0.95, 0.86], amb: [0.012, 0.011, 0.01], heat: 0, exposure: 1.05, bloom: 0.6, shake: 1 }),
    st(at('magma', 0.45), { fog: [0.2, 0.045, 0.008], den: 0.04, sky: 0, lamp: 0.8, lampCol: [1, 0.85, 0.7], amb: [0.05, 0.012, 0.003], heat: 1, exposure: 1.0, bloom: 0.9, shake: 0.2 }),
    st(at('camera', 0.2), { fog: [0.12, 0.022, 0.004], den: 0.012, sky: 0, lamp: 0.25, lampCol: [1, 0.85, 0.7], amb: [0.03, 0.008, 0.003], heat: 0.8, exposure: 0.95, bloom: 0.95, shake: 0 }),
    st(1, { fog: [0.012, 0.009, 0.008], den: 0.008, sky: 0, lamp: 0.4, lampCol: [1, 0.93, 0.84], amb: [0.012, 0.01, 0.009], heat: 0.05, exposure: 1.1, bloom: 0.6, shake: 0 }),
  ]);

  const range = {
    heroEnd: at('superficie', 1),
    lab: [at('sezione', 0.03), at('sezione', 0.12), at('sezione', 0.9), at('sezione', 0.985)],
    dive: [at('sedimenti', 0.0), at('sedimenti', 0.5)],
    cool: [at('camera', 0.24), at('camera', 0.74)],
  };

  return { rig, rigNow, at, deep, range, keys, C, seg, fracture };
}
