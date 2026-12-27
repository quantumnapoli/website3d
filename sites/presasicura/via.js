// Il gesto: salire una via toccando le prese giuste, nell'ordine. Mouse, dito, tastiera (frecce e Invio).
// [colore, immagine, x, y dal basso, grandezza, giro, specchiata, x e y sul telefono]
const PRESE = [
  ['gialla', 'f-giallo', .16, .07, 1, 0, 0], ['gialla', 'giallo', .36, .22, 1.35, 8, 0], ['gialla', 'g-verde2', .17, .39, 1.1, -20, 0], ['gialla', 'giallo', .42, .56, 1.3, -14, 1], ['gialla', 'f-giallo', .22, .74, 1, 30, 0], ['gialla', 'g-verde2', .44, .92, 1.15, 40, 0],
  ['verde', 'verde', .61, .06, 1.25, 0, 0], ['verde', 'f-verde', .45, .16, .9, 0, 0], ['verde', 'verde2', .6, .24, 1.05, 12, 0], ['verde', 'verde3', .42, .38, .95, -20, 0], ['verde', 'f-verde', .63, .48, .95, 60, 0], ['verde', 'verde', .27, .56, 1.1, 50, 0], ['verde', 'verde2', .58, .7, 1, -40, 1], ['verde', 'verde3', .68, .91, 1.05, 30, 0],
  ['rossa', 'rossa', .85, .08, 1.5, 0, 0], ['rossa', 'rosso2', .76, .24, 1.2, 0, 0], ['rossa', 'f-rosso2', .93, .34, .9, 0, 0], ['rossa', 'f-rosso', .78, .44, .9, 40, 0], ['rossa', 'rosso2', .47, .47, 1.1, 70, 0], ['rossa', 'f-rosso2', .77, .62, .9, -60, 0], ['rossa', 'rossa', .93, .71, 1.2, 25, 0], ['rossa', 'f-rosso', .8, .82, .85, 0, 0], ['rossa', 'rosso2', .92, .925, 1.15, -8, 0],
];
const NOMI = { gialla: 'gialla', verde: 'verde', rossa: 'rossa' }, TINTA = { gialla: '#ffd21f', verde: '#23a052', rossa: '#e0263a' };
export function avviaVia({ sbuffo, calmo, gsap, sale, attiva }) {
  const muro = document.querySelector('#muro'), voce = document.querySelector('#voce'), braccia = document.querySelector('.braccia'), barra = braccia.querySelector('b'), tasti = [...document.querySelectorAll('.scelta button')];
  muro.innerHTML = '<svg aria-hidden="true"><polyline fill="none" stroke="#16181d" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/><polyline fill="none" stroke="#fff" stroke-width="2.4" stroke-dasharray="5 9"/></svg>';
  const bt = PRESE.map(([c, img, x, y, g, r, f]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'presa'; b.dataset.c = c; b.style.cssText = `left:${x * 100}%;bottom:calc(${y * 100}% + 0px);--r:${r}deg;--f:${f ? -1 : 1}`; b.innerHTML = `<img src="media/prese/${img}.webp" alt="" draggable="false"><span class="mano"></span>`; b.g = g; b.x = x; b.y = y; muro.append(b); return b; });
  const misura = () => { const L = Math.min(muro.clientWidth * .165, muro.clientHeight * .15, 140); bt.forEach((b) => { const w = Math.max(48, L * b.g); b.style.setProperty('--w', w + 'px'); b.style.marginBottom = -w / 2 + 'px'; b.style.marginTop = 0; }); linea(); };
  let via = 'gialla', fatte = 0, forza = 1, corre = false, giu = false; const mia = () => bt.filter((b) => b.dataset.c === via);
  function linea() { const R = muro.getBoundingClientRect(), p = mia().slice(0, fatte).map((b) => `${b.x * R.width},${(1 - b.y) * R.height}`).join(' '); muro.querySelectorAll('polyline').forEach((l) => l.setAttribute('points', p)); }
  function mostra() {
    const m = mia(); bt.forEach((b) => { const k = m.indexOf(b); b.classList.toggle('spenta', k < 0); b.classList.toggle('presa-ok', k >= 0 && k < fatte); b.classList.toggle('ora', k === fatte && (via === 'gialla' || fatte === 0)); b.querySelector('.cima-t')?.remove(); if (k === m.length - 1) b.insertAdjacentHTML('beforeend', '<span class="cima-t">Cima</span>'); b.setAttribute('aria-label', `Presa ${NOMI[b.dataset.c]}${k >= 0 ? `, ${k + 1} di ${m.length}${k < fatte ? ', già presa' : ''}${k === m.length - 1 ? ', cima' : ''}` : ''}`); });
    linea(); sale(fatte / m.length); braccia.hidden = via !== 'rossa' || calmo;
  }
  const di = (t) => { voce.textContent = t; };
  const inizio = (t) => { fatte = 0; forza = 1; corre = false; giu = false; barra.style.transform = ''; mostra(); di(t || `Parti dalla presa ${NOMI[via]} più in basso.`); };
  function no(b, t) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); di(t); }
  function cadi() { corre = false; giu = true; di('Braccia finite. Scuotile un attimo e riparti dal basso.'); const r = muro.getBoundingClientRect(); sbuffo(r.left + r.width * .8, r.bottom - 40, 50, 1.6); const p = { v: fatte }; const fine = () => inizio('Riparti: la via rossa va salita senza fermarsi.'); if (gsap && !calmo) gsap.to(p, { v: 0, duration: 1.3, ease: 'power2.in', onUpdate: () => { const n = Math.ceil(p.v); if (n !== fatte) { fatte = n; mostra(); } }, onComplete: fine }); else fine(); }
  function tocca(b) {
    if (giu) return; const m = mia(), k = m.indexOf(b); if (k < 0) return no(b, `Quella è ${NOMI[b.dataset.c]}. Sulla via ${NOMI[via]} usi solo le prese ${via === 'verde' ? 'verdi' : via === 'gialla' ? 'gialle' : 'rosse'}.`);
    if (k < fatte) return no(b, 'Quella l\'hai già presa: guarda più in alto.'); if (k > fatte) return no(b, fatte ? 'Troppo lontana: ce n\'è una più vicina.' : 'Si parte dal basso.');
    fatte++; const r = b.getBoundingClientRect(); sbuffo(r.left + r.width / 2, r.top + r.height / 2, 24, 1); if (gsap && !calmo) gsap.fromTo(b, { scale: .84 }, { scale: 1, duration: .5, ease: 'back.out(3)' }); if (via === 'rossa' && !calmo) { corre = true; forza = Math.min(1, forza + .1); } mostra();
    const manca = m.length - fatte; if (!manca) { corre = false; const altra = { gialla: 'Ora prova la verde.', verde: 'Ti resta la rossa.', rossa: 'Più di così c\'è solo la parete vera.' }[via]; di(`In cima! ${altra}`); m.forEach((x, i) => setTimeout(() => { const q = x.getBoundingClientRect(); sbuffo(q.left + q.width / 2, q.top + q.height / 2, 16, 1.2); }, calmo ? 0 : i * 70)); }
    else di(manca === 1 ? 'Ne manca una: è la cima.' : fatte === 1 ? `Bene. Ancora ${manca} prese.` : `${fatte % 2 ? 'Mano sinistra' : 'Mano destra'}. Ancora ${manca} prese.`);
  }
  muro.addEventListener('click', (e) => { const b = e.target.closest('.presa'); if (b) tocca(b); });
  muro.addEventListener('keydown', (e) => { const d = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key], a = document.activeElement; if (!d || !a.classList.contains('presa')) return; e.preventDefault(); let best, bv = 1e9; for (const b of bt) { const x = b.x - a.x, y = b.y - a.y, av = x * d[0] + y * d[1], lat = Math.abs(x * d[1]) + Math.abs(y * d[0]); if (av > .01 && av + lat * 2 < bv) { bv = av + lat * 2; best = b; } } best?.focus({ preventScroll: true }); });
  tasti.forEach((t) => t.addEventListener('click', () => { via = t.dataset.via; tasti.forEach((x) => x.setAttribute('aria-pressed', x === t)); inizio(via === 'rossa' && !calmo ? 'Parti dal basso. Se ti fermi troppo, le braccia cedono.' : undefined); }));
  document.querySelector('#rifai').addEventListener('click', () => inizio());
  let pr = 0; (function tempo(t) { const dt = Math.min(.1, (t - pr) / 1000 || 0); pr = t; if (corre && attiva()) { forza -= dt / 11; barra.style.transform = `scaleX(${Math.max(0, forza)})`; if (forza <= 0) cadi(); } requestAnimationFrame(tempo); })(0);
  new ResizeObserver(misura).observe(muro); misura(); inizio();
}
