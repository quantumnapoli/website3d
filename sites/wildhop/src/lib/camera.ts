import * as THREE from 'three';
import { lineupSpacing, shot, topSpacing } from './fx';

// Percorso continuo della camera, senza stacchi. Il palco è l'origine: la camera gira intorno
// alla lattina in scena e sono le lattine a darsi il cambio.
// Colonne: [tempo, quota del bersaglio, distanza, azimut°, elevazione°, focale (fov verticale), rollio°].
// La vista dall'alto iniziale e l'allineamento finale ricalcolano distanza e quota sullo schermo reale.
const KEYS: number[][] = [
  [0.0, 1.18, 28.0, 0, 90, 10, 0],
  [0.45, 1.18, 28.0, 0, 90, 10, 0],
  [2.0, 1.52, 6.9, -22, 13, 30, -1.5],
  [4.2, 1.52, 6.7, -9, 11, 30, 0],
  // urto: la camera si allarga e gira incontro alla lattina che entra
  [4.9, 1.5, 7.7, 6, 16, 30, 1],
  [5.6, 1.5, 6.8, 20, 25, 30, 1.5],
  [6.5, 1.5, 6.5, 31, 21, 30, 0],
  // martello: la camera alza lo sguardo incontro alla lattina che cade, poi scende insieme alla pressa
  [6.98, 3.2, 11.3, 18, 9, 30, 0],
  [7.3, 2.45, 10.2, 8, 12, 30, 0],
  [7.9, 1.47, 6.5, -8, 7, 33, -1.5],
  [9.1, 1.48, 6.3, -20, 9, 33, 0],
  // taglio: mezzo giro intorno alla lattina mentre cambia veste
  [10.3, 1.48, 7.1, 27, 35, 30, 1.5],
  [11.5, 1.5, 6.8, 16, 31, 30, 0],
  [12.7, 1.18, 26.0, 0, 20, 12, 0],
  [14.0, 1.18, 26.0, 0, 18.5, 12, 0],
];

/** azimut medio della camera in ogni capitolo (radianti): la lattina si gira da quella parte */
export const CHAPTER_AZIMUTH = [-15, 26, -14, 21].map((d) => THREE.MathUtils.degToRad(d));

// Interpolazione cubica monotona (Fritsch–Carlson): fluida e senza rimbalzi tra un keyframe e l'altro.
function monotone(xs: number[], ys: number[]) {
  const n = xs.length;
  const d: number[] = [];
  const m: number[] = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i] / d[i];
    const b = m[i + 1] / d[i];
    const s = a * a + b * b;
    if (s > 9) {
      const k = 3 / Math.sqrt(s);
      m[i] = k * a * d[i];
      m[i + 1] = k * b * d[i];
    }
  }
  return (x: number) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0;
    while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i];
    const t = (x - xs[i]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * ys[i] +
      (t3 - 2 * t2 + t) * h * m[i] +
      (-2 * t3 + 3 * t2) * ys[i + 1] +
      (t3 - t2) * h * m[i + 1]
    );
  };
}

const T = KEYS.map((k) => k[0]);
const track = (col: number) => monotone(T, KEYS.map((k) => k[col]));
const targetY = track(1);
const radius = track(2);
const azimuth = track(3);
const elevation = track(4);
const fov = track(5);
const roll = track(6);

const rad = THREE.MathUtils.degToRad;
const lerp = THREE.MathUtils.lerp;

export type CameraSample = { fov: number; roll: number };

/** Proporzioni (larghezza / altezza) dello scatto di prodotto. */
export const SHOT_ASPECT = 0.8;

/**
 * Campiona il percorso al tempo di regia `t`.
 * `top` e `lineup` (0..1) sono i pesi delle due inquadrature adattate allo schermo;
 * `bandTop` è la frazione di altezza in cui parte la fascia finale.
 */
export function sampleCamera(
  t: number,
  top: number,
  lineup: number,
  aspect: number,
  bandTop: number,
  pos: THREE.Vector3,
  target: THREE.Vector3,
  up: THREE.Vector3,
): CameraSample {
  // scatto di prodotto: teleobiettivo, lattina al centro di un riquadro verticale ritagliato dallo schermo
  if (shot.index >= 0) {
    const f = 16;
    const tanV = Math.tan(rad(f) / 2);
    // frazione dell'altezza dello schermo occupata dal riquadro
    shot.crop = Math.min(1, aspect / SHOT_ASPECT);
    const r = 2.36 / (2 * tanV * 0.72 * shot.crop);
    const el = rad(7);
    target.set(0, 1.12, 0);
    pos.set(0, target.y + Math.sin(el) * r, Math.cos(el) * r);
    up.set(0, 1, 0);
    return { fov: f, roll: 0 };
  }

  const portrait = THREE.MathUtils.clamp((1.05 - aspect) / 0.6, 0, 1);
  const chapters = (1 - top) * (1 - lineup);
  const f = fov(t) * (1 + 0.2 * portrait * chapters);
  const tanV = Math.tan(rad(f) / 2);
  const tanH = tanV * aspect;

  let r = radius(t) * (1 + 0.05 * portrait * chapters);
  // su schermo largo la lattina sta più in basso, sotto il nome; in verticale torna al centro
  let ty = targetY(t) - 0.26 * portrait * chapters;
  let tz = 0;
  const el = rad(elevation(t));
  const az = rad(azimuth(t));

  // vista dall'alto: le quattro lattine stanno in larghezza, un po' sotto il centro (sopra c'è il titolo)
  const span = 3 * topSpacing(aspect) + 1 + (portrait > 0.5 ? 0.5 : 1.7);
  const rTop = Math.max(span / 2 / tanH, 1.9 / tanV);
  r = lerp(r, rTop, top);
  tz = -top * 0.2 * rTop * tanV;

  // allineamento: ogni lattina al centro del proprio quarto di schermo, base poco sopra la fascia
  const rLine = (2 * lineupSpacing(aspect)) / tanH;
  const baseNdc = 1 - 2 * (bandTop - 0.055);
  const tyLine = (-baseNdc * rLine * tanV) / Math.cos(el);
  r = lerp(r, rLine, lineup);
  ty = lerp(ty, tyLine, lineup);

  target.set(0, ty, tz);
  const ce = Math.cos(el);
  const se = Math.sin(el);
  pos.set(target.x + Math.sin(az) * ce * r, target.y + se * r, target.z + Math.cos(az) * ce * r);
  // "alto" calcolato a mano: resta definito anche guardando a piombo
  up.set(-se * Math.sin(az), ce, -se * Math.cos(az));
  return { fov: f, roll: rad(roll(t)) };
}
