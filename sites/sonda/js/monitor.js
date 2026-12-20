// SONDA — monitor «sezione dal vivo»: prende i punti in una fascia sottile attorno a un'altezza
// e li disegna visti dall'alto (piano trasversale), luminosi, come una sezione di TC.
export function createMonitor(canvas) {
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1;
  function resize() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = canvas.width = Math.max(2, Math.round(r.width * dpr)); H = canvas.height = Math.max(2, Math.round(r.height * dpr));
  }
  const lower = (a, v) => { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] < v) lo = m + 1; else hi = m; } return lo; };
  /** cloud: nuvola con order/ys; y: altezza locale; rot: rotazione attorno a y; color: css; band: semi-spessore */
  function draw(cloud, y, rot, color, band = 0.016) {
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, W, H);
    if (!cloud || !cloud.ys) return 0;
    const lo = lower(cloud.ys, y - band), hi = lower(cloud.ys, y + band);
    const cx = (cloud.xmin + cloud.xmax) / 2, cz = (cloud.zmin + cloud.zmax) / 2;
    const ext = Math.max(cloud.xmax - cloud.xmin, (cloud.zmax - cloud.zmin) * 1.25);
    const sc = (W * 0.74) / ext;
    const c = Math.cos(rot), s = Math.sin(rot);
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.55;
    const p = cloud.pos, sz = 1.6 * dpr;
    for (let i = lo; i < hi; i++) {
      const k = cloud.order[i] * 3;
      const x = p[k] - cx, z = p[k + 2] - cz;
      const xr = x * c + z * s, zr = -x * s + z * c;
      ctx.fillRect(W * 0.46 + xr * sc - sz / 2, H / 2 + zr * sc - sz / 2, sz, sz);
    }
    // alone: la stessa immagine sfocata sommata sopra
    ctx.globalAlpha = 0.9;
    ctx.filter = `blur(${3 * dpr}px)`;
    ctx.drawImage(canvas, 0, 0);
    ctx.filter = 'none';
    return hi - lo;
  }
  resize();
  return { resize, draw };
}
