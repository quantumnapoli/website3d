// NEROBOSCO — la ricerca: torcia, indizi, scavo, scheda della specie
import { gsap, clamp, lerp } from './_shared/engine/flat/index.js';
import { carica, tela, fig, Buio, buca, caso } from './luce.js';
import { SPECIE, MESI } from './dati.js';
const $ = (s) => document.querySelector(s);
export async function cerca({ fermo, piedi, mob, inStagione }) {
  const cv = $('#campo'), g = cv.getContext('2d'), prato = $('#prato'), manico = $('#torcia'), ind = $('#indizio'), scava = $('#scava'), scheda = $('#scheda'), lista = $('#trovati'), buio = new Buio(), S = {};
  const [suolo] = await Promise.all([carica('media/suolo.webp'), ...['intero', 'intero2', 'meta-bianco', 'meta-uncinato', 'zolla1', 'zolla2', 'zolla3'].map((n) => carica(`media/t/${n}.webp`).then((i) => { S[n] = i; }))]);
  const seme = Number(new URLSearchParams(location.search).get('semina')) || Math.floor(Math.random() * 1e6), R = caso(seme);
  let W = 1, H = 1, V = false, T = [], finte = [], pz = [], L = { x: .5, y: .5, mx: .5, my: .5 }, presa = false, attivo = false, caldo = 0, vicino = null, dito = false;
  const semina = () => { const cols = [.14, .38, .63, .86].sort(() => R() - .5), ritto = [[.24, .37], [.75, .40], [.27, .60], [.72, .64]].sort(() => R() - .5); T = SPECIE.map((s, i) => ({ s, i, c: cols[i], ry: R(), cv: ritto[i], rot: (R() - .5) * 1.4, colpi: 0, esce: 0, preso: false, z: [...Array(6)].map((_, k) => ({ a: k / 6 * 6.28 + R() * .7, r: .27 + R() * .17, k: 1 + Math.floor(R() * 3), s: .34 + R() * .2, g: R() * 6 })) })); finte = []; lista.innerHTML = SPECIE.map((s) => `<span data-id="${s.id}"><i></i><span class="sr-only">${s.nome}: ancora da trovare</span></span>`).join(''); };
  const dim = () => V ? H * .155 : H * .21, posto = (t) => V ? [t.cv[0] * W, t.cv[1] * H] : [t.c * W, H * lerp(.42, .72, t.ry)];
  const misura = () => { [W, H] = tela(cv, mob ? 2 : 1.5); V = piedi(); };
  semina(); misura(); addEventListener('resize', misura);
  const muovi = (x, y) => { L.mx = clamp(x / W, .02, .98); L.my = clamp(y / H, .12, .95); };
  const qui = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  prato.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') muovi(...qui(e)); }, { passive: true });
  let giu = null; prato.addEventListener('pointerdown', (e) => { giu = [e.clientX, e.clientY]; });
  prato.addEventListener('click', (e) => { if (giu && Math.hypot(e.clientX - giu[0], e.clientY - giu[1]) > 14) return; const [x, y] = qui(e), lx = L.mx * W, ly = L.my * H; const gia = Math.hypot(x - lx, y - ly) < dim() * .8; muovi(x, y); if (e.pointerType === 'touch' && !gia) return; L.x = L.mx; L.y = L.my; scavo(); });
  /* sul telefono la torcia si trascina dal suo centro: il resto del campo lascia scorrere la pagina */
  manico.addEventListener('pointerdown', (e) => { presa = true; dito = false; giu = [e.clientX, e.clientY]; manico.setPointerCapture(e.pointerId); e.preventDefault(); });
  manico.addEventListener('pointermove', (e) => { if (!presa) return; if (Math.hypot(e.clientX - giu[0], e.clientY - giu[1]) > 8) dito = true; if (dito) muovi(...qui(e)); });
  const lascia = () => { if (presa && !dito) scavo(); presa = false; }; manico.addEventListener('pointerup', lascia); manico.addEventListener('pointercancel', () => { presa = false; });
  prato.addEventListener('keydown', (e) => { const p = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (p) { e.preventDefault(); const s = Math.min(W, H) * (e.shiftKey ? .12 : .055); muovi(L.mx * W + p[0] * s, L.my * H + p[1] * s); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); scavo(); } });
  scava.addEventListener('click', () => { if (T.every((t) => t.preso)) { semina(); aggiorna(true); return; } scavo(); });
  const terra = (x, y, n, f) => { for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 2.3, v = f * (.4 + Math.random()); pz.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: H * (.018 + Math.random() * .045), g: Math.random() * 6, vg: (Math.random() - .5) * 9, k: 1 + i % 3, t: 0 }); } };
  function scavo() {
    if (!scheda.hidden) return; const x = L.mx * W, y = L.my * H; L.x = L.mx; L.y = L.my; valuta();
    if (vicino && vicino.d < dim() * .62) { const t = vicino.t; t.colpi++; const [a, b] = posto(t); terra(a, b, fermo ? 0 : 16, H * .75); gsap.fromTo(t, { colpo: 1 }, { colpo: 0, duration: .5 }); if (t.colpi >= 3) { t.preso = true; gsap.to(t, { esce: 1, duration: fermo ? .01 : .75, ease: 'power2.in', onComplete: () => mostra(t) }); } aggiorna(true); }
    else { finte.push({ x: x / W, y: y / H, r: 0 }); gsap.to(finte.at(-1), { r: 1, duration: .35, ease: 'back.out(2)' }); if (finte.length > 14) finte.shift(); terra(x, y, fermo ? 0 : 9, H * .5); ind.textContent = 'Qui non c’è. Copri la buca e prova più in là'; ind.dataset.t = performance.now() + 1500; }
  }
  function mostra(t) {
    const s = t.s, ora = inStagione(s); $('#s-img').src = `media/t/${s.intero}.webp`; $('#s-img').alt = `Tartufo: ${s.nome}`; $('#s-fetta').src = `media/t/${s.fetta}.webp`; $('#s-fetta').alt = `${s.nome} tagliato`; $('#s-nome').textContent = s.nome; $('#s-lat').textContent = s.latino; $('#s-quando').textContent = `Si raccoglie ${s.periodo}`; $('#s-com').textContent = s.com; $('#s-ora').textContent = ora; const m = T.every((q) => q.preso); $('#s-avanti').textContent = m ? 'Chiudi' : 'Continua a cercare'; scheda.style.setProperty('--tinta', s.tinta); scheda.hidden = false;
    const p = lista.querySelector(`[data-id="${s.id}"]`); p.className = 'si'; p.innerHTML = `<img src="media/t/${s.intero}.webp" alt=""><span class="sr-only">${s.nome}: trovato</span>`;
    if (!fermo) { const [a, b] = posto(t), r = $('#s-img').getBoundingClientRect(), c = cv.getBoundingClientRect(); gsap.fromTo(scheda, { clipPath: `circle(0% at ${a / W * 100}% ${b / H * 100}%)` }, { clipPath: `circle(150% at ${a / W * 100}% ${b / H * 100}%)`, duration: .8, ease: 'power2.out', clearProps: 'clipPath' }); gsap.from('#s-img', { x: a + c.left - r.left - r.width / 2, y: b + c.top - r.top - r.height / 2, scale: .35, rotation: -160, duration: .95, ease: 'power3.out' }); gsap.from('#s-fetta', { x: -140, rotation: -120, opacity: 0, duration: .8, delay: .4, ease: 'power3.out' }); gsap.from('.scheda__t > *', { y: 26, opacity: 0, duration: .55, stagger: .06, delay: .3 }); }
    $('#s-avanti').focus({ preventScroll: true });
  }
  const chiudi = () => { scheda.hidden = true; aggiorna(true); prato.focus({ preventScroll: true }); };
  $('#s-avanti').addEventListener('click', chiudi); scheda.addEventListener('keydown', (e) => { if (e.key === 'Escape') chiudi(); });
  function valuta() { vicino = null; for (const t of T) { if (t.preso) continue; const [a, b] = posto(t), d = Math.hypot(L.x * W - a, L.y * H - b); if (!vicino || d < vicino.d) vicino = { t, d }; } }
  let detto = ''; function aggiorna(forza) { valuta(); if (!forza && performance.now() < Number(ind.dataset.t || 0)) return; const m = Math.min(W, H), n = T.filter((t) => t.preso).length; let s; if (n === 4) s = 'Trovati tutti e quattro'; else if (vicino.d < dim() * .62) s = vicino.t.colpi ? `Ancora ${3 - vicino.t.colpi === 1 ? 'un colpo' : 'due colpi'}` : 'È qui sotto: scava'; else if (vicino.d < m * .34) s = 'Fuoco'; else if (vicino.d < m * .58) s = 'Fuochino'; else s = 'Qui non c’è odore'; if (s !== detto || forza) { detto = s; ind.textContent = s; scava.textContent = n === 4 ? 'Ricomincia' : 'Scava qui'; } caldo = lerp(caldo, vicino ? clamp(1 - vicino.d / (m * .6)) : 0, .1); }
  function disegna(dt, t) {
    if (!attivo) return; const k = fermo ? 1 : 1 - Math.exp(-dt * 11); L.x += (L.mx - L.x) * k; L.y += (L.my - L.y) * k; aggiorna();
    const s = Math.max(W / suolo.naturalWidth, H / suolo.naturalHeight) * 1.04; g.drawImage(suolo, (W - suolo.naturalWidth * s) / 2 - (L.x - .5) * 24, (H - suolo.naturalHeight * s) / 2 - (L.y - .5) * 16, suolo.naturalWidth * s, suolo.naturalHeight * s);
    const d = dim(); for (const f of finte) buca(g, f.x * W, f.y * H, d * .26 * f.r, f.x * 40, .72);
    for (const q of T) { const [a, b] = posto(q), c = q.colpi; buca(g, a, b + d * .05, d * (.40 + c * .11), q.i * 3 + 1, .82); if (q.esce >= 1) continue; const e = q.esce, im = S[q.s.intero]; fig(g, im, a + (q.colpo || 0) * Math.sin(t * 60) * 4, b - e * H * .1, d * (.70 + c * .07 + e * .7), q.rot + e * 1.2, 0, 1 - e * .3); for (const z of q.z.slice(c * 2)) fig(g, S['zolla' + z.k], a + Math.cos(z.a) * z.r * d, b + Math.sin(z.a) * z.r * d * .85 + d * .08, d * z.s, z.g); }
    pz = pz.filter((o) => { o.t += dt; o.vy += H * 2.6 * dt; o.x += o.vx * dt; o.y += o.vy * dt; fig(g, S['zolla' + o.k], o.x, o.y, o.r, o.g + o.vg * o.t); return o.y < H + 60 && o.t < 2; });
    const lx = L.x * W, ly = L.y * H, r = (V ? H * .20 : H * .29) * (1 + Math.sin(t * 5) * .012 * (1 + caldo * 2)); buio.stendi(g, W, H, [[lx, ly, r]], .84);
    g.save(); g.strokeStyle = `rgb(203 229 106 / ${.18 + caldo * .8})`; g.lineWidth = 1.5 + caldo * 4; g.beginPath(); g.arc(lx, ly, r * .9 + Math.sin(t * (3 + caldo * 6)) * 3 * caldo, 0, 7); g.stroke(); g.restore();
    manico.style.transform = `translate(${lx - 48}px,${ly - 48}px)`;
  }
  aggiorna(true); $('#come').textContent = mob ? 'Trascina la torcia dal centro, oppure tocca dove vuoi guardare. Quando ne vedi uno, scava.' : 'Muovi la torcia con il mouse o con le frecce. Quando ne vedi uno, clicca o premi Invio per scavare.';
  return { disegna, misura, set attivo(v) { attivo = v; }, get attivo() { return attivo; }, posti: () => T.map((t) => [...posto(t), t.s.id]) };
}
export { MESI };
