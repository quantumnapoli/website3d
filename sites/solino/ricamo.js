// Ricamo a punto pieno disegnato su canvas: il testo fa da sagoma, dentro si posano centinaia di fili inclinati.
export const FILI = { bordeaux: { nome: 'Filo bordeaux', hex: '#8a1c2e' }, blu: { nome: 'Filo blu', hex: '#1c3170' }, bianco: { nome: 'Filo bianco', hex: '#f5f3ee' }, oro: { nome: 'Filo ocra', hex: '#c98a2c' }, nero: { nome: 'Filo nero', hex: '#1a1b1f' } };
const X = 330, Y = 340;
export function creaRicamo(cv) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height, nuovo = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const mask = nuovo(), m = mask.getContext('2d'), fili = nuovo(), f = fili.getContext('2d'); let giro = 0;
  function prepara(t, { stile, filo }) {
    const corsivo = stile === 'corsivo', hex = FILI[filo].hex, n = parseInt(hex.slice(1), 16), rgb = [n >> 16, n >> 8 & 255, n & 255];
    m.clearRect(0, 0, W, H); m.fillStyle = '#000'; m.strokeStyle = '#000'; m.textAlign = 'center'; m.textBaseline = 'middle'; let dim = corsivo ? 176 : 118; const font = () => { m.font = corsivo ? `${dim}px "Pinyon Script", cursive` : `500 ${dim}px "Mona Sans", sans-serif`; };
    font(); const testo = corsivo ? t : [...t].join('\u2009'); while (m.measureText(testo).width > 470) { dim -= 4; font(); } m.lineWidth = corsivo ? 5 : 1; m.lineJoin = 'round'; m.fillText(testo, X, Y); m.strokeText(testo, X, Y);
    f.globalCompositeOperation = 'source-over'; f.clearRect(0, 0, W, H); f.lineCap = 'round';
    for (let i = -140; i < 1100; i += 2.6) { const k = 0.76 + 0.5 * Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1); f.strokeStyle = `rgb(${rgb.map((v) => Math.min(255, v * k + (k > 1.1 ? 26 : 0)) | 0)})`; f.lineWidth = 2.5; f.beginPath(); f.moveTo(i - 90, Y + 130); f.lineTo(i + 10, Y - 130); f.stroke(); }
    f.globalCompositeOperation = 'destination-in'; f.drawImage(mask, 0, 0); f.globalCompositeOperation = 'source-over';
  }
  function posa(k) { g.clearRect(0, 0, W, H); g.save(); g.beginPath(); const x = X - 290 + 580 * k; g.moveTo(0, 0); g.lineTo(x + 40, 0); g.lineTo(x - 40, H); g.lineTo(0, H); g.clip(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 5; g.shadowOffsetX = 2; g.shadowOffsetY = 4; g.drawImage(fili, 0, 0); g.shadowColor = 'transparent'; g.restore(); }
  return { disegna(t, o, subito) { const mio = ++giro; prepara(t, o); if (subito) return posa(1); const t0 = performance.now(); const passo = (n) => { if (mio !== giro) return; const k = Math.min(1, (n - t0) / 1100); posa(k); if (k < 1) requestAnimationFrame(passo); }; requestAnimationFrame(passo); } };
}
