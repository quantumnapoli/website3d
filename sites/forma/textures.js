// FORMA — texture procedurali su canvas 2D.
// Le stesse texture vestono la scena Three.js e i campioni circolari dell'interfaccia (nav, campionario, configuratore).

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

/** Travertino a poro aperto con qualche venatura calda. */
export function travertine(size = 512, seed = 7) {
  const r = rng(seed);
  const [c, x] = canvas(size);
  x.fillStyle = '#E3D6C0'; x.fillRect(0, 0, size, size);
  // bande orizzontali ondulate (stratificazione della pietra)
  for (let i = 0; i < 70; i++) {
    const y0 = r() * size, th = 2 + r() * 16, amp = 1 + r() * 5, f = 0.004 + r() * 0.01, ph = r() * 6;
    x.fillStyle = r() < 0.55 ? `rgba(190,168,130,${0.08 + r() * 0.18})` : `rgba(250,244,232,${0.15 + r() * 0.3})`;
    x.beginPath();
    x.moveTo(0, y0);
    for (let px = 0; px <= size; px += 8) x.lineTo(px, y0 + Math.sin(px * f + ph) * amp);
    for (let px = size; px >= 0; px -= 8) x.lineTo(px, y0 + th + Math.sin(px * f + ph + 0.6) * amp);
    x.closePath(); x.fill();
  }
  // pori allungati
  for (let i = 0; i < size * 2.2; i++) {
    const px = r() * size, py = r() * size;
    x.fillStyle = `rgba(${130 + r() * 30},${105 + r() * 25},${72 + r() * 20},${0.25 + r() * 0.4})`;
    x.beginPath(); x.ellipse(px, py, 0.8 + r() * 5, 0.5 + r() * 1.3, 0, 0, Math.PI * 2); x.fill();
  }
  // venature sottili
  x.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    let px = r() * size, py = r() * size * 0.3;
    x.strokeStyle = `rgba(150,118,80,${0.18 + r() * 0.2})`; x.lineWidth = 0.6 + r() * 1.4;
    x.beginPath(); x.moveTo(px, py);
    for (let k = 0; k < 40; k++) { px += (r() - 0.35) * 14; py += 6 + r() * 10; x.lineTo(px, py); }
    x.stroke();
  }
  return c;
}

/** Rovere: venatura dritta con fiamme leggere. */
export function oak(size = 512, seed = 11) {
  const r = rng(seed);
  const [c, x] = canvas(size);
  const g = x.createLinearGradient(0, 0, size, 0);
  g.addColorStop(0, '#B4855A'); g.addColorStop(0.5, '#BF9163'); g.addColorStop(1, '#AE7E52');
  x.fillStyle = g; x.fillRect(0, 0, size, size);
  for (let i = 0; i < 260; i++) {
    const x0 = r() * size, amp = 2 + r() * 9, f = 0.004 + r() * 0.012, ph = r() * 6;
    const dark = r() < 0.6;
    x.strokeStyle = dark ? `rgba(110,72,40,${0.08 + r() * 0.22})` : `rgba(230,192,145,${0.08 + r() * 0.2})`;
    x.lineWidth = 0.4 + r() * 2;
    x.beginPath();
    for (let py = 0; py <= size; py += 6) {
      const px = x0 + Math.sin(py * f + ph) * amp + Math.sin(py * 0.05 + i) * 0.6;
      py === 0 ? x.moveTo(px, py) : x.lineTo(px, py);
    }
    x.stroke();
  }
  // raggi midollari (piccole macchie chiare)
  for (let i = 0; i < 120; i++) {
    x.fillStyle = `rgba(235,200,150,${0.12 + r() * 0.15})`;
    x.fillRect(r() * size, r() * size, 1 + r() * 2, 4 + r() * 10);
  }
  return c;
}

/** Bouclé: migliaia di piccoli anelli di lana. */
export function boucle(size = 512, seed = 3) {
  const r = rng(seed);
  const [c, x] = canvas(size);
  x.fillStyle = '#B07148'; x.fillRect(0, 0, size, size);
  const n = size * size / 55;
  for (let i = 0; i < n; i++) {
    const px = r() * size, py = r() * size, rad = 1.4 + r() * 3.2;
    const v = r();
    x.strokeStyle = v < 0.45 ? `rgba(226,170,116,${0.35 + r() * 0.4})` : v < 0.8 ? `rgba(120,68,38,${0.3 + r() * 0.4})` : `rgba(196,132,84,0.6)`;
    x.lineWidth = 0.9 + r() * 1.2;
    x.beginPath(); x.arc(px, py, rad, r() * 6, r() * 6 + 4.2); x.stroke();
  }
  return c;
}

/** Bronzo spazzolato. */
export function bronze(size = 512, seed = 5) {
  const r = rng(seed);
  const [c, x] = canvas(size);
  const g = x.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, '#8A6538'); g.addColorStop(0.45, '#B48C58'); g.addColorStop(0.7, '#94703F'); g.addColorStop(1, '#6F5030');
  x.fillStyle = g; x.fillRect(0, 0, size, size);
  for (let i = 0; i < 900; i++) {
    const py = r() * size, px = r() * size, len = 30 + r() * 260;
    x.strokeStyle = r() < 0.5 ? `rgba(255,226,170,${0.04 + r() * 0.12})` : `rgba(60,40,20,${0.05 + r() * 0.12})`;
    x.lineWidth = 0.5 + r();
    x.beginPath(); x.moveTo(px, py); x.lineTo(px + len, py + (r() - 0.5) * 2); x.stroke();
  }
  return c;
}

/** Vetro fumé (solo per i campioni dell'interfaccia: nel 3D è un materiale fisico trasparente). */
export function glass(size = 512) {
  const [c, x] = canvas(size);
  const g = x.createRadialGradient(size * 0.38, size * 0.34, size * 0.04, size * 0.5, size * 0.5, size * 0.75);
  g.addColorStop(0, '#D8D1C6'); g.addColorStop(0.35, '#9A9085'); g.addColorStop(0.75, '#6E6559'); g.addColorStop(1, '#4F483F');
  x.fillStyle = g; x.fillRect(0, 0, size, size);
  // riflessi curvi
  x.strokeStyle = 'rgba(255,250,240,.55)'; x.lineWidth = size * 0.02; x.lineCap = 'round';
  x.beginPath(); x.arc(size * 0.5, size * 0.5, size * 0.36, Math.PI * 1.1, Math.PI * 1.45); x.stroke();
  x.strokeStyle = 'rgba(255,250,240,.2)'; x.lineWidth = size * 0.05;
  x.beginPath(); x.arc(size * 0.5, size * 0.5, size * 0.3, Math.PI * 0.15, Math.PI * 0.4); x.stroke();
  return c;
}

/** Parquet in rovere a doghe (pavimento finale). */
export function parquet(size = 1024, seed = 21) {
  const r = rng(seed);
  const [c, x] = canvas(size);
  const plankH = size / 8;
  const wood = oak(512, seed + 1);
  for (let row = 0; row < 8; row++) {
    let px = -r() * size * 0.5;
    while (px < size) {
      const len = size * (0.35 + r() * 0.4);
      x.save();
      x.beginPath(); x.rect(px, row * plankH, len, plankH); x.clip();
      x.translate(px, row * plankH);
      x.rotate(Math.PI / 2);
      x.drawImage(wood, -r() * 200, -len - r() * 100, plankH * 4, len * 1.4);
      x.restore();
      x.fillStyle = `rgba(${r() < 0.5 ? '255,235,205' : '90,55,30'},${0.04 + r() * 0.1})`;
      x.fillRect(px, row * plankH, len, plankH);
      x.fillStyle = 'rgba(70,44,24,.45)';
      x.fillRect(px, row * plankH, 1.5, plankH);
      px += len;
    }
    x.fillStyle = 'rgba(70,44,24,.4)';
    x.fillRect(0, row * plankH, size, 1.5);
  }
  return c;
}

/** Tappeto in lana color sabbia. */
export function rug(size = 512, seed = 31) {
  const r = rng(seed);
  const [c, x] = canvas(size);
  x.fillStyle = '#D6C3A3'; x.fillRect(0, 0, size, size);
  for (let i = 0; i < size * 30; i++) {
    x.fillStyle = r() < 0.5 ? `rgba(240,226,200,${0.25 + r() * 0.3})` : `rgba(160,132,96,${0.2 + r() * 0.3})`;
    x.fillRect(r() * size, r() * size, 1 + r() * 2.5, 1);
  }
  x.strokeStyle = 'rgba(150,120,85,.35)'; x.lineWidth = size * 0.012;
  x.strokeRect(size * 0.04, size * 0.04, size * 0.92, size * 0.92);
  return c;
}

/** Vista dalla finestra ad arco: cielo chiaro e chiome d'olivo sfocate. */
export function garden(size = 512, seed = 41) {
  const r = rng(seed);
  const [c, x] = canvas(size);
  const g = x.createLinearGradient(0, 0, 0, size);
  g.addColorStop(0, '#EEF2F0'); g.addColorStop(0.55, '#E2E6DC'); g.addColorStop(1, '#C9CDB8');
  x.fillStyle = g; x.fillRect(0, 0, size, size);
  x.filter = 'blur(7px)';
  const greens = ['#8C9873', '#6E7B58', '#A7B18D', '#7D8866', '#B9C1A2'];
  for (let i = 0; i < 160; i++) {
    x.fillStyle = greens[(r() * greens.length) | 0];
    x.globalAlpha = 0.35 + r() * 0.5;
    x.beginPath(); x.arc(r() * size, size * 0.15 + r() * size * 0.85, 8 + r() * 30, 0, Math.PI * 2); x.fill();
  }
  x.globalAlpha = 1; x.filter = 'none';
  x.strokeStyle = 'rgba(90,80,60,.5)'; x.lineWidth = 5;
  x.beginPath(); x.moveTo(size * 0.42, size); x.quadraticCurveTo(size * 0.46, size * 0.6, size * 0.38, size * 0.4); x.stroke();
  return c;
}

/** Macchia di sole con ombre di foglie (luce del pomeriggio). */
export function sunpatch(w = 512, h = 512, seed = 51) {
  const r = rng(seed);
  const [c, x] = canvas(w, h);
  x.filter = 'blur(10px)';
  x.fillStyle = 'rgba(255,240,214,1)';
  x.beginPath();
  x.moveTo(w * 0.18, h * 0.95); x.lineTo(w * 0.62, h * 0.95);
  x.lineTo(w * 0.86, h * 0.28);
  x.quadraticCurveTo(w * 0.78, h * 0.02, w * 0.6, h * 0.08);
  x.lineTo(w * 0.42, h * 0.3);
  x.closePath(); x.fill();
  x.filter = 'blur(5px)';
  x.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 90; i++) {
    x.globalAlpha = 0.25 + r() * 0.45;
    x.beginPath(); x.ellipse(r() * w, r() * h, 3 + r() * 14, 2 + r() * 6, r() * 3, 0, Math.PI * 2); x.fill();
  }
  x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.filter = 'none';
  return c;
}

/** Tutte le texture dei materiali, con un URL per i campioni CSS. */
export function materialCanvases() {
  const list = { marmo: travertine(512), legno: oak(512), tessuto: boucle(512), metallo: bronze(512), vetro: glass(256) };
  const urls = {};
  for (const k in list) {
    // per i campioni CSS basta una miniatura
    const [m, mx] = canvas(192);
    mx.drawImage(list[k], 0, 0, 192, 192);
    urls[k] = m.toDataURL('image/jpeg', 0.86);
  }
  return { canvases: list, urls };
}
