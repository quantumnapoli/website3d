// Modalità senza WebGL: per ogni capitolo un disegno assonometrico in SVG generato dal codice (nessuna immagine).
import { rng } from './util.js';

const NS = 'http://www.w3.org/2000/svg';
const iso = (x, y, z) => [(x - z) * 0.866, (x + z) * 0.5 - y];
const pts = (arr) => arr.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ');

function prism(x, y, z, w, h, d, cls) {
  const A = iso(x, y, z), B = iso(x + w, y, z), C = iso(x + w, y, z + d), D = iso(x, y, z + d);
  const At = iso(x, y + h, z), Bt = iso(x + w, y + h, z), Ct = iso(x + w, y + h, z + d), Dt = iso(x, y + h, z + d);
  return `<polygon class="${cls} f1" points="${pts([D, C, Ct, Dt])}"/><polygon class="${cls} f2" points="${pts([B, C, Ct, Bt])}"/><polygon class="${cls} f3" points="${pts([At, Bt, Ct, Dt])}"/>`;
}

function art(i) {
  const r = rng(300 + i);
  let g = '';
  if (i === 0) {
    g += '<circle cx="0" cy="0" r="5" fill="#FF5A1F"/>';
    for (let k = 0; k < 160; k++) { const a = r() * 6.283, d = 30 + r() * 260; g += `<rect x="${(Math.cos(a) * d).toFixed(1)}" y="${(Math.sin(a) * d * 0.6).toFixed(1)}" width="2" height="2" fill="#F2F2EF" opacity="${(0.2 + r() * 0.6).toFixed(2)}"/>`; }
  } else if (i === 1) {
    for (let t = 0; t < 3; t++) { const s = 140 - t * 22; g += prism(-s, -t * 30, -s, s * 2, 2, s * 2, 'ln'); }
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) g += prism(a * 34 - 6, -110, b * 34 - 6, 12, 26, 12, 'cc');
  } else if (i === 2 || i === 6) {
    const blocks = [[60, 0, 46], [44, 46, 60], [40, 110, 60], [30, 175, 46]];
    blocks.forEach(([w, y0, h], k) => { g += prism(-w / 2, y0 - 120, -w / 2, w, h, w, k % 2 ? 'gl' : 'cc'); });
    if (i === 6) for (let k = 0; k < 40; k++) { const x = -200 + r() * 400, h = 30 + r() * 120; g += prism(x, -120, 120 + r() * 120, 20, h, 20, 'ct'); }
  } else if (i === 3) {
    for (let f = 0; f < 6; f++) g += prism(-50, -120 + f * 42, -50, 100, 3, 100, f === 3 ? 'ac' : 'ln');
    g += `<path class="dash" d="M${pts([iso(-50, -120, -50), iso(-50, 110, -50)]).replace(' ', ' L')}"/>`;
  } else if (i === 4) {
    g += prism(-170, -20, 0, 70, 10, 20, 'cc') + prism(-150, -60, 0, 30, 40, 20, 'cc');
    for (let k = 0; k < 9; k++) g += prism(-20 + (k % 3) * 22 + r() * 4, -40 + Math.floor(k / 3) * 22, 0, 18, 18, 18, 'cc');
    for (let k = 0; k < 6; k++) g += `<rect class="gl2" x="${110 + k * 9}" y="${-70 + k * 4}" width="70" height="110"/>`;
  } else if (i === 5) {
    for (let k = 0; k < 70; k++) { const x = -260 + r() * 520, z = -100 + r() * 200, h = 20 + r() * (k < 10 ? 180 : 90); g += prism(x, -120, z, 18 + r() * 14, h, 18 + r() * 14, k % 3 ? 'ct' : 'cc'); }
  } else {
    g += '<use href="#vx-symbol" x="-90" y="-150" width="180" height="180" color="#F2F2EF"/>';
  }
  return `<svg xmlns="${NS}" viewBox="-400 -260 800 520" preserveAspectRatio="xMidYMid slice"><g>${g}</g></svg>`;
}

export function buildFallback() {
  const style = document.createElement('style');
  style.textContent = `.fb polygon{stroke:#747C87;stroke-width:.7;fill:#0E1116}.fb .f2{fill:#12161b}.fb .f3{fill:#1a1f25}
    .fb .gl{stroke:#A3AAB3}.fb .gl.f2{fill:#18202a}.fb .ac{stroke:#FF5A1F}.fb .ln{fill:none}.fb .ct{stroke:#4a525c}
    .fb .gl2{fill:rgba(160,200,210,.06);stroke:#A3AAB3;stroke-width:.7}.fb .dash{stroke:#FF5A1F;stroke-dasharray:4 5;fill:none}
    .fb svg{opacity:.85}`;
  document.head.appendChild(style);
  document.querySelectorAll('.chapter').forEach((sec, i) => {
    const d = document.createElement('div');
    d.className = 'fb';
    d.setAttribute('aria-hidden', 'true');
    d.innerHTML = art(i);
    sec.prepend(d);
  });
}
