import { clamp, easeInOut, lerp } from './math';

/** Everything the render loop needs, as plain numbers: chapters are pure functions of scroll. */
export type WorldState = {
  assembly: number;
  explode: number;
  tiltX: number;
  stage: number;
  led: number;
  freq: number;
  split: number;
  gallery: number;
  map: number;
  studio: number;
  heroPhoto: number;
  matchCut: number;
  cam: [number, number, number];
  target: [number, number, number];
  fov: number;
  /** horizontal framing offset, fraction of viewport width (object shifted right when > 0) */
  frameX: number;
  frameY: number;
};

type Key = { at: number } & WorldState;

const base: WorldState = {
  assembly: 1, explode: 0, tiltX: 0, stage: 0, led: 0.6, freq: 0, split: 0, gallery: 0, map: 0, studio: 0,
  heroPhoto: 0, matchCut: 0, cam: [7.6, 4.8, 12.1], target: [0, 0.1, 0], fov: 30, frameX: 0.205, frameY: 0.03,
};
const k = (at: number, s: Partial<WorldState>): Key => ({ ...base, ...s, at });

/**
 * Keyframes. Integer positions = end of a chapter section; fractional = intermediate beats
 * inside a section (portal rotation before the traverse, match-cut at the end of the stage).
 * Section i (1..8) maps scroll to the interval [i-1, i].
 */
export const KEYS: Key[] = [
  k(0, { heroPhoto: 1 }),
  // 01 ORIGIN — modules retract, one frequency, then eight directions
  k(0.45, { assembly: 0.25, freq: 0.6, split: 0, cam: [0, 2.4, 11], target: [0, 0.5, 0], frameX: 0.12, led: 0.25 }),
  k(1, { assembly: 0, freq: 1, split: 1, cam: [0, 4.2, 10.5], target: [0, 0.4, 0], frameX: 0.12, led: 0.2 }),
  // 02 INSTRUMENT — directions become modules; frontal → top view
  k(1.55, { assembly: 0.75, freq: 0.25, split: 1, cam: [0, 7.5, 9.5], target: [0, 0.2, 0], frameX: 0.16, led: 0.6 }),
  k(2, { assembly: 1, freq: 0, split: 1, cam: [0, 15.5, 0.02], target: [0, 0, 0], frameX: 0.2, led: 0.85 }),
  // 03 PORTAL — rotate 90° on X, then the camera goes through
  k(2.5, { tiltX: Math.PI / 2, cam: [0, 0.2, 13.5], target: [0, 0, 0], frameX: 0, led: 0.95, fov: 34, gallery: 0.35 }),
  k(3, { tiltX: Math.PI / 2, cam: [0, 0, -4.4], target: [0, 0, -40], frameX: 0, led: 0.6, gallery: 1, fov: 44 }),
  // 04 MUSIC — the architecture of releases
  k(4, { tiltX: Math.PI / 2, cam: [0, 0, -42.2], target: [0, 0, -80], frameX: 0, led: 0.3, gallery: 1, fov: 44 }),
  // 05 PERFORMANCE — stage proportions, audience eye level, match-cut
  k(4.35, { tiltX: 0, stage: 0.6, cam: [0, 3.2, 15], target: [0, 0.6, 0], frameX: 0.16, led: 0.9, fov: 36 }),
  k(4.75, { tiltX: 0, stage: 1, cam: [0, 6.4, 12.2], target: [0, 0.2, -0.6], frameX: 0.08, frameY: -0.1, led: 1, fov: 38 }),
  k(5, { tiltX: 0, stage: 1, cam: [0, 6.4, 12.2], target: [0, 0.2, -0.6], frameX: 0, frameY: -0.1, led: 1, fov: 38, matchCut: 1 }),
  // 06 CREATION — the Studio
  k(5.5, { stage: 0.2, studio: 1, cam: [8.5, 7.6, 10.5], target: [0, 1.2, 0], frameX: -0.17, led: 0.8 }),
  k(6, { studio: 1, cam: [9.5, 8.6, 11.5], target: [0, 1.4, 0], frameX: -0.17, led: 0.8 }),
  // 07 WORLD — the structure opens, a geographic system
  k(6.5, { explode: 0.6, map: 0.5, studio: 0, cam: [0, 14, 9], target: [0, 0, 0], frameX: 0.14, led: 0.5 }),
  k(7, { explode: 1, map: 1, studio: 0, cam: [0, 21, 1.2], target: [0, 0, -0.4], frameX: 0.16, led: 0.4, assembly: 0.9 }),
  // 08 INFINITY — everything collapses into the original frequency
  k(7.6, { assembly: 0.15, explode: 0.1, freq: 0.8, split: 0.6, cam: [0, 3.6, 10.5], target: [0, 0.4, 0], frameX: 0, frameY: -0.1, led: 0.2 }),
  k(8, { assembly: 0, freq: 1, split: 0, cam: [0, 2.2, 11], target: [0, 0.5, 0], frameX: 0, frameY: -0.17, led: 0.1 }),
];

const NUM_KEYS: (keyof WorldState)[] = ['assembly', 'explode', 'tiltX', 'stage', 'led', 'freq', 'split', 'gallery', 'map', 'studio', 'heroPhoto', 'matchCut', 'fov', 'frameX', 'frameY'];

export function stateAt(p: number, out: WorldState): WorldState {
  const x = clamp(p, 0, KEYS[KEYS.length - 1].at);
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1].at < x) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const t = easeInOut(clamp((x - a.at) / Math.max(1e-6, b.at - a.at)));
  for (const key of NUM_KEYS) (out as any)[key] = lerp(a[key] as number, b[key] as number, t);
  // the traverse is linear: scroll speed is camera speed
  const lin = clamp((x - a.at) / Math.max(1e-6, b.at - a.at));
  const ct = a.at >= 2.5 && b.at <= 4 ? lin : t;
  for (let j = 0; j < 3; j++) {
    out.cam[j] = lerp(a.cam[j], b.cam[j], ct);
    out.target[j] = lerp(a.target[j], b.target[j], ct);
  }
  return out;
}

export const newState = (): WorldState => ({ ...base, cam: [...base.cam] as [number, number, number], target: [...base.target] as [number, number, number] });
