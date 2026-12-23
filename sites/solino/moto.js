// Lettere in movimento: spezzate una a una, salgono nella loro finestra e si allargano come tela tirata.
import { gsap } from './_shared/engine/core.js';
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mor = (t) => t * t * (3 - 2 * t);

/* avvolge ogni parola in .par e ogni lettera in .let; chi legge con lo screen reader sente la frase intera */
export function spezza(el, etichetta = true) {
  if (etichetta) el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
  const nodi = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); while (w.nextNode()) nodi.push(w.currentNode);
  nodi.forEach((n) => { const f = document.createDocumentFragment(); n.textContent.split(/([ \n]+)/).forEach((s) => { if (!s) return; if (!s.trim()) { f.append(' '); return; } const p = document.createElement('span'); p.className = 'par'; p.setAttribute('aria-hidden', 'true'); p.innerHTML = [...s].map((c) => `<span class="let">${c}</span>`).join(''); f.append(p); }); n.replaceWith(f); });
  return [...el.querySelectorAll('.let')];
}
/* v da 0 (nascoste sotto) a 1 (in riga); via da 0 a 1 le porta fuori dall'alto */
export function sali(lettere, v, via = 0) {
  const n = lettere.length; lettere.forEach((l, j) => { const r = j / Math.max(n, 6), a = mor(lim((v - r * 0.45) / 0.55)), b = mor(lim((via - r * 0.4) / 0.6)); l.style.transform = `translate3d(0,${((1 - a) * 118 - b * 118).toFixed(2)}%,0) rotate(${((1 - a) * 9).toFixed(2)}deg)`; });
}
export const titolo = (el, inizio = 'top 92%', fine = 'top 48%', innesco = el) => gsap.fromTo(spezza(el), { yPercent: 118, rotation: 10 }, { yPercent: 0, rotation: 0, ease: 'power3.out', stagger: 0.03, scrollTrigger: { trigger: innesco, start: inizio, end: fine, scrub: 0.6 } });

/* il puntatore tira le lettere vicine: più larghe e più pesanti. Senza puntatore passa un'onda leggera */
export function tira(lettere, { larga = [100, 121], peso = [500, 800], raggio = 0.15, dentro }) {
  const p = { x: -1e4, y: 0, ora: -1e4 }, k = lettere.map(() => 0), ul = lettere.map(() => -1);
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { p.x = e.clientX; p.y = e.clientY; p.ora = performance.now(); } }, { passive: true });
  let vis = false; new IntersectionObserver((e) => { vis = e[0].isIntersecting; }).observe(dentro);
  gsap.ticker.add((t) => {
    if (!vis) return; const mouse = performance.now() - p.ora < 2600, R = raggio * innerWidth, box = mouse ? lettere.map((l) => l.getBoundingClientRect()) : null;
    lettere.forEach((l, i) => {
      const m = mouse ? Math.exp(-((box[i].left + box[i].width / 2 - p.x) ** 2 + ((box[i].top + box[i].height / 2 - p.y) * 1.3) ** 2) / (R * R)) : Math.max(0, Math.sin(t * 1.15 - i * 0.24)) ** 8 * 0.75;
      k[i] += (m - k[i]) * 0.13; const v = Math.round(k[i] * 60) / 60; if (v === ul[i]) return; ul[i] = v;
      l.style.fontVariationSettings = `"wdth" ${(larga[0] + (larga[1] - larga[0]) * v).toFixed(1)}, "wght" ${Math.round(peso[0] + (peso[1] - peso[0]) * v)}`;
    });
  });
}
/* bottoni che seguono il puntatore quando ci si passa sopra */
export function calamite() {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  addEventListener('pointermove', (e) => { const b = e.target.closest && e.target.closest('.bott'); if (calamite.b && calamite.b !== b) calamite.b.style.transform = ''; calamite.b = b; if (!b) return; const r = b.getBoundingClientRect(); b.style.transform = `translate(${((e.clientX - r.left - r.width / 2) * 0.22).toFixed(1)}px,${((e.clientY - r.top - r.height / 2) * 0.35).toFixed(1)}px)`; }, { passive: true });
}
