// SONDA — traccia sullo sfondo: elettrocardiogramma (cuore), respiro (polmoni), onde cerebrali (cervello).
// È una traccia "a spazzola" come sui monitor: la testa scorre verso destra e la scia sbiadisce.
const g = (x, c, w, a) => a * Math.exp(-((x - c) * (x - c)) / (2 * w * w));
export const BPM = 66;
export function ecg(ph) { return g(ph, 0.1, 0.022, 0.12) + g(ph, 0.215, 0.008, -0.12) + g(ph, 0.235, 0.009, 1) + g(ph, 0.255, 0.01, -0.28) + g(ph, 0.45, 0.04, 0.26); }
export function breath(t) { return Math.sin((t / 5) * Math.PI * 2 - Math.PI / 2) * 0.5 + 0.5; }
function eeg(t, k) { return 0.22 * Math.sin(t * 9.1 + k) + 0.16 * Math.sin(t * 15.3 + k * 2.1) + 0.12 * Math.sin(t * 23.7 + k * 0.7) + 0.1 * Math.sin(t * 3.1 + k * 3.3); }

export function createTrace(canvas) {
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1;
  function resize() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = canvas.width = Math.round(r.width * dpr); H = canvas.height = Math.round(r.height * dpr);
  }
  function value(mode, t) {
    if (mode === 0) return ecg(((t * BPM) / 60) % 1) * 0.85;
    if (mode === 1) return (breath(t) - 0.5) * 0.7;
    return eeg(t, 0);
  }
  function draw(weights, t) {
    ctx.clearRect(0, 0, W, H);
    const speed = 260 * dpr, head = (t * speed) % W, mid = H * 0.55, amp = H * 0.42;
    const step = 3 * dpr;
    ctx.lineWidth = 1.4 * dpr; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (let mode = 0; mode < 3; mode++) {
      const wgt = weights[mode];
      if (wgt < 0.01) continue;
      const lines = mode === 2 ? 2 : 1;
      for (let l = 0; l < lines; l++) {
        let bucket = -1;
        for (let x = 0; x <= W; x += step) {
          const age = ((head - x + W) % W) / W;
          if (age > 0.9) { if (bucket >= 0) { ctx.stroke(); bucket = -1; } continue; }
          const tx = t - (age * W) / speed;
          const v = mode === 2 ? eeg(tx, l * 2.4) * (l ? 0.7 : 1) : value(mode, tx);
          const y = mid - v * amp + (mode === 2 ? (l - 0.5) * H * 0.3 : 0);
          const edge = Math.min(1, x / (W * 0.12), (W - x) / (W * 0.12));
          const b = Math.min(9, Math.floor((1 - age) * 10 * Math.max(0, edge)));
          if (b !== bucket) {
            if (bucket >= 0) { ctx.lineTo(x, y); ctx.stroke(); }
            bucket = b;
            ctx.strokeStyle = `rgba(255,255,255,${(0.08 + 0.085 * b) * wgt})`;
            ctx.beginPath(); ctx.moveTo(x, y);
          } else ctx.lineTo(x, y);
        }
        if (bucket >= 0) ctx.stroke();
      }
    }
  }
  resize();
  return { resize, draw };
}
