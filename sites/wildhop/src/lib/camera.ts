import * as THREE from 'three';
import { lineupSpacing, spacing, topSpacing } from './fx';

// Percorso continuo della camera, senza stacchi.
// Colonne: [tempo, lattina inquadrata (indice, anche frazionario), quota del bersaglio,
//           distanza, azimut°, elevazione°, focale (fov verticale), rollio°].
// La vista dall'alto iniziale e l'allineamento finale ricalcolano distanza e quota sullo schermo reale.
const KEYS: number[][] = [
  [0.0, 1.5, 1.18, 28.0, 0, 90, 10, 0],
  [0.45, 1.5, 1.18, 28.0, 0, 90, 10, 0],
  [2.0, 0.0, 1.52, 6.9, -22, 13, 30, -1.5],
  [4.3, 0.03, 1.52, 6.6, -6, 11, 30, 0],
  [5.3, 1.0, 1.5, 6.8, 20, 25, 30, 1.5],
  [6.7, 1.02, 1.5, 6.5, 32, 21, 30, 0],
  [7.7, 2.0, 1.47, 6.5, -8, 7, 33, -1.5],
  [9.1, 2.02, 1.48, 6.3, -20, 9, 33, 0],
  [10.1, 3.0, 1.48, 7.1, 28, 36, 30, 1.5],
  [11.5, 3.0, 1.5, 6.8, 16, 31, 30, 0],
  [12.7, 1.5, 1.18, 26.0, 0, 20, 12, 0],
  [14.0, 1.5, 1.18, 26.0, 0, 18.5, 12, 0],
];

/** azimut medio della camera in ogni capitolo (radianti): la lattina si gira da quella parte */
export const CHAPTER_AZIMUTH = [-14, 26, -14, 22].map((d) => THREE.MathUtils.degToRad(d));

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
const focus = track(1);
const targetY = track(2);
const radius = track(3);
const azimuth = track(4);
const elevation = track(5);
const fov = track(6);
const roll = track(7);

const rad = THREE.MathUtils.degToRad;
const lerp = THREE.MathUtils.lerp;

/** Lattina inquadrata al tempo `t` (indice, anche frazionario). */
export const focusAt = (t: number) => focus(t);

export type CameraSample = { fov: number; roll: number };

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
  const portrait = THREE.MathUtils.clamp((1.05 - aspect) / 0.6, 0, 1);
  const chapters = (1 - top) * (1 - lineup);
  const f = fov(t) * (1 + 0.2 * portrait * chapters);
  const tanV = Math.tan(rad(f) / 2);
  const tanH = tanV * aspect;

  let r = radius(t) * (1 + 0.05 * portrait * chapters);
  // su schermo largo la lattina sta più in basso, sotto il nome; in verticale torna al centro
  let ty = lerp(targetY(t), 1.24, portrait * chapters);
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

  target.set((focus(t) - 1.5) * spacing(aspect), ty, tz);
  const ce = Math.cos(el);
  const se = Math.sin(el);
  pos.set(target.x + Math.sin(az) * ce * r, target.y + se * r, target.z + Math.cos(az) * ce * r);
  // "alto" calcolato a mano: resta definito anche guardando a piombo
  up.set(-se * Math.sin(az), ce, -se * Math.cos(az));
  return { fov: f, roll: rad(roll(t)) };
}
