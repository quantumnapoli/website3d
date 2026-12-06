import * as THREE from 'three';
import { clamp, lerp, smooth } from './math';
import { ROUT } from './segment';

const N = 180;

/**
 * Chapter 01 / 08. A single frequency that becomes a line, then eight directions.
 * Eight polylines: at split = 0 they overlap into one horizontal sine; at split = 1
 * each one lies along its octagon direction k·45° and reaches the edge of module k.
 */
export class Frequency {
  readonly group = new THREE.Group();
  private lines: THREE.Line[] = [];
  private positions: Float32Array[] = [];

  constructor() {
    for (let k = 0; k < 8; k++) {
      const pos = new Float32Array(N * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const mat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
      mat.color.setScalar(k === 0 ? 2.2 : 1.7);
      const line = new THREE.Line(geo, mat);
      line.frustumCulled = false;
      this.lines.push(line);
      this.positions.push(pos);
      this.group.add(line);
    }
  }

  private wave = new Float32Array(N);

  /** `readWave` fills a buffer with the real audio waveform when sound is on */
  update(visible: number, split: number, time: number, amp: number, readWave?: (out: Float32Array) => boolean) {
    this.group.visible = visible > 0.001;
    if (!this.group.visible) return;
    const sp = smooth(clamp(split));
    const live = readWave ? readWave(this.wave) : false;
    for (let k = 0; k < 8; k++) {
      const pos = this.positions[k];
      // direction interpolates from the shared horizontal axis to the module axis
      const target = k * (Math.PI / 4);
      const base = Math.PI / 2; // +X axis in (sin, cos) convention
      const ang = lerp(base, target, sp);
      const dx = Math.sin(ang), dz = Math.cos(ang);
      // start point: centre of a long horizontal line → origin
      const len = lerp(ROUT * 2.6, ROUT, sp);
      const start = lerp(-len / 2, 0.15, sp);
      const freq = lerp(3.2, 2 + (k % 4) * 0.5, sp);
      const ampK = (0.32 + amp * 0.5) * lerp(1, 0.55, sp);
      for (let i = 0; i < N; i++) {
        const s = i / (N - 1);
        const d = start + s * len;
        const env = Math.sin(Math.PI * s) ** 1.4;
        const sig = live ? this.wave[(i + k * 22) % N] * (1.1 - sp * 0.4) : 0;
        const y = 0.55 + (Math.sin(s * Math.PI * 2 * freq - time * 1.6 + k * 0.785 * sp) * ampK + sig) * env;
        pos[i * 3] = dx * d;
        pos[i * 3 + 1] = y;
        pos[i * 3 + 2] = dz * d;
      }
      (this.lines[k].geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      const mat = this.lines[k].material as THREE.LineBasicMaterial;
      // before the split only one line is visible; the others are born from it
      mat.opacity = visible * (k === 0 ? 1 : clamp(sp * 1.6)) * 0.95;
    }
  }
}
