import * as THREE from 'three';

// Percorso continuo della camera in coordinate cilindriche attorno al prodotto (che resta all'origine).
// Un solo movimento senza tagli: dolly-in, fly-through, orbit, avvicinamento, attraversamento, orbit, hero.
//            t     raggio  azimut°  quota   fov   quota-target  rollio°
const KEYS: number[][] = [
  [0.0, 9.0, 0, 0.0, 38, 0.0, 0],
  [1.1, 4.7, 6, 0.12, 42, 0.0, -2],
  [2.0, 3.3, 28, 0.3, 50, 0.05, -5],
  [3.0, 1.75, 105, 0.55, 64, 0.1, -9],
  [4.0, 3.9, 195, 0.95, 50, 0.0, -4],
  [5.0, 4.6, 285, 0.6, 42, 0.0, 0],
  [6.0, 4.4, 360, 0.18, 38, 0.0, 0],
  [6.8, 3.45, 366, 0.05, 40, 0.0, 1],
  [7.6, 1.45, 372, 0.0, 56, 0.0, 4],
  [8.3, 2.3, 398, 0.2, 52, 0.05, 6],
  [9.2, 4.2, 470, 0.45, 40, 0.05, 2],
  [10.0, 5.1, 540, -0.35, 34, 0.06, 0],
  [12.0, 6.0, 546, -0.25, 32, 0.06, 0],
];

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
const radius = track(1);
const azimuth = track(2);
const height = track(3);
const fov = track(4);
const targetY = track(5);
const roll = track(6);

export type CameraSample = { fov: number; roll: number; azimuth: number };

/** Campiona il percorso al tempo di regia `t`. `portrait` (0..1) allontana e allarga su schermi verticali. */
export function sampleCamera(t: number, pos: THREE.Vector3, target: THREE.Vector3, portrait = 0): CameraSample {
  const az = THREE.MathUtils.degToRad(azimuth(t));
  const r = radius(t) * (1 + 0.16 * portrait);
  pos.set(Math.sin(az) * r, height(t), Math.cos(az) * r);
  target.set(0, targetY(t), 0);
  return { fov: fov(t) * (1 + 0.22 * portrait), roll: THREE.MathUtils.degToRad(roll(t)), azimuth: az };
}

/** Direzione (unitaria, orizzontale) dal centro verso la camera al tempo `t`. */
export function cameraDirection(t: number, out = new THREE.Vector3()) {
  const az = THREE.MathUtils.degToRad(azimuth(t));
  return out.set(Math.sin(az), 0, Math.cos(az));
}

export const IMPACT_TIME = 7.3; // momento in cui l'onda investe la camera
export const FINAL_TIME = 11.0; // inquadratura hero
