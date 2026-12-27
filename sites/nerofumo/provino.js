// Il provino a contatto: sei pose, quelle del visitatore prendono il posto delle nostre. Matita rossa, lentino, stampa da scaricare.
import { dito, clamp, telefono } from './_shared/engine/film/index.js';
import { suStampa, DIAFRAMMI, TEMPI } from './mirino.js';

const $ = (s, r = document) => r.querySelector(s), sez = $('#provino'), fogli = $('.fogli'), strisce = [...document.querySelectorAll('.pellicola')];
const verticale = () => innerWidth / innerHeight < 1.05 || telefono;
const NOSTRE = [
  { i: 0, j: 1, alt: 'La donna in cappotto nero davanti al caffè, tutto il resto sfocato.' },
  { i: 5, j: 7, alt: 'Il tram ridotto a una scia di luce.' },
  { i: 4, j: 3, alt: 'Un uomo attraversa la strada bagnata.' },
  { i: 1, j: 2, alt: 'I neon rossi del caffè, sfocati.' },
  { i: 6, j: 7, alt: 'Il gatto fermo sotto la macchina, chi passava è quasi sparito.' },
  { i: 5, j: 5, alt: 'I fili del tram contro il cielo di notte.' },
];
const valori = (o) => `f/${DIAFRAMMI[o.i]}   1/${TEMPI[o.j]}`;
// tre giri di matita, uno diverso dall'altro
const SEGNI = ['M12 60C6 24 38 4 82 7c46 3 66 24 62 52-5 30-44 40-84 37C24 93 4 74 14 44 20 26 46 10 88 13', 'M20 24C44 2 112 0 136 28c18 26-6 62-58 68C30 100 0 78 8 46 14 26 34 14 66 10', 'M132 20C100-2 34 2 14 34-4 66 30 98 84 95c44-3 70-28 60-58C136 16 104 8 70 12'];
const scatti = []; let scelta = 0;
const pose = Array.from({ length: 6 }, (_, k) => {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'posa'; b.setAttribute('aria-pressed', 'false');
  const v = verticale(); b.innerHTML = `<svg viewBox="${v ? '0 0 100 150' : '0 0 150 100'}" aria-hidden="true"><path pathLength="1" d="${SEGNI[k % 3]}"${v ? ' transform="matrix(0 1 1 0 0 0)"' : ''}/></svg><span></span>`;
  strisce[k < 3 ? 0 : 1].append(b); b.addEventListener('click', () => segna(k)); return b;
});
function riempi(k) {
  const b = pose[k], mia = scatti[k]; b.querySelector('img,canvas')?.remove(); let f;
  if (mia) { f = mia.img; b.setAttribute('aria-label', `La tua foto numero ${k + 1}, ${valori(mia)}`); } else { f = new Image(); f.loading = 'lazy'; f.src = `media/c${k + 1}${verticale() ? '-v' : ''}.webp`; f.alt = ''; b.setAttribute('aria-label', `Nostra: ${NOSTRE[k].alt} ${valori(NOSTRE[k])}`); }
  b.prepend(f); b.querySelector('span').textContent = valori(mia || NOSTRE[k]); b.classList.toggle('mia', !!mia);
}
function segna(k) {
  scelta = k; pose.forEach((b, i) => b.setAttribute('aria-pressed', i === k)); const mia = scatti[k];
  $('#salva').disabled = !mia; $('#dati').textContent = `${mia ? 'La tua' : 'Una delle nostre'}, ${valori(mia || NOSTRE[k]).replace(/\s+/, ' e\u00a0')} di\u00a0secondo.`;
}
const NUMERI = ['', 'Una è tua', 'Due sono tue', 'Tre sono tue', 'Quattro sono tue', 'Cinque sono tue', 'Sono tutte tue'];
function racconta() { const n = scatti.length; $('#stato').innerHTML = !n ? 'Queste sono nostre. Scatta le&nbsp;tue e&nbsp;prendono il&nbsp;loro&nbsp;posto.' : n < 6 ? `${NUMERI[n]}. Il&nbsp;resto del&nbsp;rullino aspetta.` : 'Sono tutte tue. Segna quella che ti&nbsp;piace e&nbsp;portala&nbsp;via.'; }
suStampa((s) => { if (!s) { scatti.length = 0; pose.forEach((_, k) => riempi(k)); segna(0); racconta(); return; } if (scatti.length >= 6) scatti.length = 0; scatti.push(s); riempi(scatti.length - 1); segna(scatti.length - 1); racconta(); });
pose.forEach((_, k) => riempi(k));

/* carta neutra o calda */
const carte = [...document.querySelectorAll('.carta button')];
const metti = (c, fuoco) => { carte.forEach((b) => { const si = b.dataset.carta === c; b.setAttribute('aria-checked', si); b.tabIndex = si ? 0 : -1; if (si && fuoco) b.focus(); }); sez.classList.toggle('calda', c === 'calda'); };
carte.forEach((b, i) => { b.addEventListener('click', () => metti(b.dataset.carta)); b.addEventListener('keydown', (e) => { if (/Arrow/.test(e.key)) { e.preventDefault(); metti(carte[1 - i].dataset.carta, true); } }); });

/* la stampa da portare via: bordo bianco e viraggio, in JPEG */
$('#salva').addEventListener('click', () => {
  const s = scatti[scelta]; if (!s) return; const w = s.img.width, h = s.img.height, b = Math.round(Math.max(w, h) * 0.045), c = document.createElement('canvas'); c.width = w + b * 2; c.height = h + b * 2;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(s.img, b, b);
  if (sez.classList.contains('calda')) { const d = x.getImageData(0, 0, c.width, c.height), p = d.data; for (let k = 0; k < p.length; k += 4) { const l = p[k] / 255; p[k] = 255 * Math.pow(l, 0.86) * 0.985 + 3; p[k + 1] = 255 * Math.pow(l, 0.98) * 0.955; p[k + 2] = 255 * Math.pow(l, 1.14) * 0.89; } x.putImageData(d, 0, 0); }
  c.toBlob((f) => { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = `nerofumo-${scelta + 1}.jpg`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/jpeg', 0.92);
});

/* lentino: dove c'è il mouse la pellicola si vede ingrandita */
if (!dito && matchMedia('(hover:hover)').matches) {
  const l = $('#lentino'), x = l.getContext('2d'), Z = 2.3, D = 250, k = Math.min(devicePixelRatio || 1, 2); l.width = l.height = D * k;
  const disegna = (e) => {
    const o = fogli.getBoundingClientRect(), X = e.clientX, Y = e.clientY; const sotto = strisce.some((s) => { const r = s.getBoundingClientRect(); return Y > r.top && Y < r.bottom; }) && X > o.left && X < o.right; l.classList.toggle('vivo', sotto); if (!sotto) return;
    l.style.translate = `${clamp(X - o.left, 0, o.width)}px ${Y - o.top}px`; x.setTransform(k, 0, 0, k, 0, 0); x.save(); x.beginPath(); x.arc(D / 2, D / 2, D / 2, 0, 7); x.clip(); x.fillStyle = '#ff2a12'; x.fillRect(0, 0, D, D);
    x.translate(D / 2, D / 2); x.scale(Z, Z); x.translate(-X, -Y); x.fillStyle = '#0d0908'; strisce.forEach((s) => { const r = s.getBoundingClientRect(); x.fillRect(r.left, r.top, r.width, r.height); }); x.imageSmoothingQuality = 'high'; const calda = sez.classList.contains('calda') && 'filter' in x; if (calda) x.filter = 'sepia(.42) saturate(1.05)';
    pose.forEach((b) => { const r = b.getBoundingClientRect(), f = b.firstElementChild; if (r.right < X - 80 || r.left > X + 80 || r.bottom < Y - 80 || r.top > Y + 80) return; if (f.complete === false) return; x.drawImage(f, r.left, r.top, r.width, r.height); }); x.restore();
    x.lineWidth = 5; x.strokeStyle = '#0a0706'; x.beginPath(); x.arc(D / 2, D / 2, D / 2 - 2.5, 0, 7); x.stroke();
  };
  fogli.addEventListener('pointermove', disegna); fogli.addEventListener('pointerleave', () => l.classList.remove('vivo'));
}
