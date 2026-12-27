// Vita della scena: stormo di piccioni (a terra, poi in volo al passaggio) e piccoli gesti delle persone sedute.
// Come in motion.js tutto dipende solo dal tempo: nessuno stato fra un fotogramma e l'altro.
import { Vector3 as V3, Quaternion as Q, Euler } from 'three';
import { ss, noise } from './motion.js';
const mix = (a, b, t) => a + (b - a) * t, rnd = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export class Stormo {
  constructor(path, n = 40) {
    this.path = path; const R = rnd(41), B = this.b = []; let guard = 0;
    while (B.length < n && guard++ < 6000) {
      const a = R() * 6.283, r = Math.sqrt(R()), x = .55 + Math.cos(a) * r * 2.05, y = 79.4 + Math.sin(a) * r * 4.6; if (x < -1.35 || B.some(q => (q.x - x) ** 2 + (q.y - y) ** 2 < .085)) continue;
      B.push({ x, y, h: R() * 6.283, col: R(), s: .94 + .14 * R(), k: R(), walk: R() < .28 ? .10 + .14 * R() : 0, f: 7.8 + 1.6 * R(), ph: R() * 6.283, side: 0, r1: R(), r2: R(), r3: R(), r4: R() });
    }
    for (const b of B) { // istante del decollo: il rider entra nella distanza di fuga; chi e' piu' vicino parte prima e trascina gli altri
      const d = 8.2 + 2.6 * b.r1; let t = 6; while (t < 16 && b.y - path.rider(t).y > d) t += .01; b.tb = t + .05 + .16 * b.r2; if (b.r3 < .22) b.tb = Math.min(b.tb, 9.95 + .4 * b.r4);
      b.side = b.x + (b.r3 - .5) * 1.3 > .45 ? 1 : -1; b.ang = b.side * mix(.24, .98, b.r4); b.v = mix(5.2, 8.2, b.r2); b.up = mix(2.7, 4.3, b.r1); b.curve = (b.r3 - .5) * .5;
    }
  }
  /** stato di un piccione: posizione, orientamento, gesto */
  at(b, t, p, q) {
    const g = (x, y) => this.path.road(x, y); if (t < b.tb) {
      const w = b.walk ? b.walk * Math.max(0, t - 2) : 0, x = b.x + Math.sin(b.h) * w * .7, y = b.y + Math.cos(b.h) * w * .7, c = (t * .42 + b.k * 7) % 1, n = Math.floor(t * .42 + b.k * 7), pk = noise(n * 3.7, 71 + b.k * 9) > .05 ? ss(.12, .26, c) * (1 - ss(.62, .78, c)) * (.80 + .20 * Math.sin(t * 17 + b.ph)) : 0, alert = ss(-.55, -.15, t - b.tb);
      p.set(x, g(x, y), -y); q.setFromEuler(new Euler(0, -b.h - .5 * noise(t * .6 + b.k * 30, 73), 0, 'YXZ')); return { fly: 0, head: .018 * Math.sin(t * 9 + b.ph) * (b.walk ? 1 : .2) * (1 - pk), pitch: .92 * pk * (1 - alert) - .18 * alert };
    }
    const u = t - b.tb, s = b.v * (u - (1 - Math.exp(-2.6 * u)) / 2.6), a = b.ang + b.curve * ss(.4, 2.4, u) * u * .35, l0 = b.x + (b.walk ? Math.sin(b.h) * b.walk * (b.tb - 2) * .7 : 0), y0 = b.y + (b.walk ? Math.cos(b.h) * b.walk * (b.tb - 2) * .7 : 0), k = 1 / (1 + .05 * u * u);
    const x = l0 + Math.sin(a) * s * .62 * k, y = y0 + Math.cos(a) * s, up = b.up * (u - (1 - Math.exp(-7 * u)) / 7) * (1 - .085 * Math.min(u, 4.2)) + .10 * ss(0, .1, u) + .05 * Math.sin(u * b.f * 6.283 + b.ph) * ss(0, .15, u) * .4;
    p.set(x, g(l0, y0) + up + .05, -y); const yaw = mix(-b.h, 0, 0), tgt = -Math.atan2(Math.sin(a) * .62, Math.cos(a)); let d = tgt - yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    q.setFromEuler(new Euler(mix(.95, .16, ss(.1, 1.3, u)) * ss(0, .09, u) + .05 * noise(u * 3 + b.k * 20, 75), yaw + d * ss(0, .32, u), b.side * -.42 * ss(.05, .5, u) * (1 - .6 * ss(1, 2.4, u)) + .12 * noise(u * 2.2 + b.k * 11, 76), 'YXZ'));
    return { fly: 1, ph: b.ph + 6.2832 * (b.f * u - .22 * Math.min(u, 4) ** 2), amp: mix(1.12, .82, ss(.4, 2, u)) };
  }
}
/** Lieve rotazione della testa di chi guarda passare il rider (k = 0..2) */
export function testa(k, t, y, path) { const d = y - path.rider(t).y, look = ss(16, 9, d) * 1 - ss(2, -9, d) * 1.0 ; return .10 * noise(t * .5 + k * 9, 80 + k) + look * .0 + mix(-.42, .34, ss(12, -7, d)) * ss(24, 15, d) * [1, .8, 1.1][k]; }
