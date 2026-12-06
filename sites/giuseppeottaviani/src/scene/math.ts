export const TAU = Math.PI * 2;
export const OCT = Math.PI / 4; // 45°
export const T8 = Math.tan(Math.PI / 8); // half-side / apothem for a regular octagon

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const expoOut = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
export const damp = (current: number, target: number, lambda: number, dt: number) =>
  lerp(current, target, 1 - Math.exp(-lambda * dt));

/** Deterministic PRNG so every Studio architecture is reproducible from its seed. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Euclidean rhythm: k onsets spread over n steps (used by Rhythm, both visual and audio). */
export function euclid(k: number, n: number, rot = 0): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i++) out.push(Math.floor(((i + rot) * k) / n) !== Math.floor(((i + rot - 1) * k) / n) ? 1 : 0);
  return out;
}

/** Vertices of a regular polygon in the XZ plane; flat side facing +Z when phase = PI/sides. */
export function polygon(sides: number, radius: number, phase = Math.PI / sides): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i < sides; i++) {
    const a = phase + (i / sides) * TAU;
    pts.push([Math.sin(a) * radius, Math.cos(a) * radius]);
  }
  return pts;
}

/** Great-circle distance (km) and initial bearing (rad) from a to b. */
export function geodesic(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371;
  const r = Math.PI / 180;
  const p1 = lat1 * r, p2 = lat2 * r, dl = (lon2 - lon1) * r;
  const d = Math.acos(clamp(Math.sin(p1) * Math.sin(p2) + Math.cos(p1) * Math.cos(p2) * Math.cos(dl), -1, 1)) * R;
  const y = Math.sin(dl) * Math.cos(p2);
  const x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
  return { km: d, bearing: Math.atan2(y, x) };
}
