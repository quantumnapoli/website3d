/**
 * Adaptive quality. Starts from the device profile and steps down when the
 * average frame time over two seconds stays above budget. Never steps back up
 * in the same session (avoids oscillation).
 */
export type Quality = { level: 0 | 1 | 2; dpr: number; shadows: boolean; shadowSize: number };

export class QualityManager {
  private samples: number[] = [];
  private acc = 0;
  quality: Quality;
  onChange?: (q: Quality) => void;

  constructor(private mobile: boolean) {
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio : 1;
    this.quality = mobile
      ? { level: 1, dpr: Math.min(dpr, 1.5), shadows: true, shadowSize: 1024 }
      : { level: 2, dpr: Math.min(dpr, 1.75), shadows: true, shadowSize: 2048 };
  }

  sample(dt: number) {
    if (dt > 0.25) return; // tab switch, ignore
    this.samples.push(dt);
    this.acc += dt;
    if (this.acc < 2) return;
    const avg = this.samples.reduce((a, b) => a + b, 0) / this.samples.length;
    this.samples = [];
    this.acc = 0;
    if (avg > 1 / 48 && this.quality.level > 0) this.stepDown();
  }

  private stepDown() {
    const q = this.quality;
    if (q.level === 2) this.quality = { level: 1, dpr: Math.min(q.dpr, 1.5), shadows: true, shadowSize: 1024 };
    else this.quality = { level: 0, dpr: 1, shadows: false, shadowSize: 512 };
    this.onChange?.(this.quality);
  }
}
