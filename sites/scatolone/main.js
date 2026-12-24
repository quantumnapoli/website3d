// SCATOLONE: regia. La casa esce dalla scatola, si carica il camion, si guarda il lavoro, si chiede il preventivo.
import { gsap, ScrollTrigger, smoothScroll, createPointer, reducedMotion, clamp, lerp, span, ease } from './_shared/engine/flat/index.js';
import { COSE, BILOCALE, MODI, IMBALLO, FASI, BOX, GIORNO } from './dati.js';
import { PROFILI } from './profili.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
const fermo = reducedMotion || new URLSearchParams(location.search).has('fermo'), stretto = () => innerWidth <= 900;
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
const num = (v, d = 1) => v.toLocaleString('it-IT', { minimumFractionDigits: 0, maximumFractionDigits: d });
const arrivo = (s) => { const r = s.getBoundingClientRect(), h = r.height - innerHeight; return h > 0 ? clamp(-r.top / h) : 0; };
const vicino = (s, m = 0.6) => { const r = s.getBoundingClientRect(); return r.bottom > -innerHeight * m && r.top < innerHeight * (1 + m); };
let metri = 0;

if (fermo) root.classList.add('fermo');
root.classList.remove('is-boot');
const lenis = fermo ? null : smoothScroll(), P = createPointer();
testata(); casa(); camion(); servizi(); imballo(); montaggio(); scala(); deposito(); giornata(); preventivo(); giunti();
addEventListener('load', () => ScrollTrigger.refresh());

/* ── testata ── */
function testata() {
  const t = $('#testa'), b = $('#apri'), apri = (a) => { t.classList.toggle('aperta', a); b.setAttribute('aria-expanded', a); b.textContent = a ? 'Chiudi' : 'Menu'; a ? lenis?.stop() : lenis?.start(); };
  b.addEventListener('click', () => apri(!t.classList.contains('aperta')));
  $$('a', t).forEach((a) => a.addEventListener('click', () => apri(false), { capture: true })); addEventListener('keydown', (e) => { if (e.key === 'Escape' && t.classList.contains('aperta')) { apri(false); b.focus({ preventScroll: true }); } });
  let y0 = 0; addEventListener('scroll', () => { const y = scrollY; if (!t.classList.contains('aperta')) t.classList.toggle('via', y > y0 + 1 && y > innerHeight && !t.contains(document.activeElement)); if (Math.abs(y - y0) > 1) y0 = y; }, { passive: true });
}

/* ── nastro adesivo steso sul confine fra due sezioni ── */
function giunti() { if (fermo) return; $$('.giunto').forEach((g) => gsap.fromTo(g, { '--n': 0 }, { '--n': 1, ease: 'none', scrollTrigger: { trigger: g, start: 'top 96%', end: 'top 38%', scrub: 0.4 } })); }

/* ── la casa nello scatolone ── */
async function casa() {
  const sez = $('#casa'), scena = $('#scena'), cv = $('#gl'), did = $$('#didascalie .etichetta'), eti = $('#etichetta'), voli = $$('.vola', scena), alto = innerWidth / innerHeight < 0.85;
  const riserva = () => { cv.hidden = true; $('.riserva', scena).hidden = false; };
  let G; try { const { creaScatola } = await import('./scena.js'); G = await creaScatola(cv, { alto, dpr: Math.min(devicePixelRatio || 1, alto ? 1.75 : 1.5) }); } catch (e) { console.warn('WebGL non disponibile', e); riserva(); }
  const st = { ap: 0 }, misura = () => G?.misura(innerWidth, cv.clientHeight); misura(); addEventListener('resize', () => { misura(); if (fermo) G?.disegna(0, 1, { sx: 0, sy: 0 }, 0); });
  cv.classList.add('pronta'); document.body.dataset.pronto = '1';
  if (fermo) { G?.disegna(0, 1, { sx: 0, sy: 0 }, 0); return; }
  gsap.to(st, { ap: 1, duration: 2.5, ease: 'none', delay: 0.15 }); gsap.from(voli, { opacity: 0, '--s': 0.4, duration: 0.8, delay: 0.7, stagger: 0.12, ease: 'back.out(1.7)' }); gsap.fromTo(eti, { yPercent: 40, opacity: 0, rotation: 7 }, { yPercent: 0, opacity: 1, rotation: -2.5, duration: 0.7, delay: 0.9, ease: 'back.out(1.8)', clearProps: 'yPercent' });
  let p = 0; gsap.ticker.add((t) => {
    if (!vicino(sez, 0)) return; const q = arrivo(sez); p += (q - p) * 0.22; if (Math.abs(q - p) < 1e-5) p = q; if (st.ap < 1 && q > 0.02) st.ap = Math.min(1, st.ap + 0.03);
    G?.disegna(p, st.ap, P, t);
    const via = ease(span(p, 0.02, 0.07)); voli.forEach((v, i) => { v.style.setProperty('--dx', `${P.sx * -26 * (i ? 1 : 1.3) + (i ? 1 : -1) * via * innerWidth * 0.35}px`); v.style.setProperty('--dy', `${P.sy * -16 + Math.sin(t * 0.9 + i * 2) * 9 + via * innerHeight * 0.4}px`); v.style.setProperty('--r', `${(i ? 9 : -11) + Math.sin(t * 0.7 + i) * 2.5}deg`); }); eti.style.setProperty('--via', via); voli.forEach((v) => { v.style.visibility = via >= 1 ? 'hidden' : 'visible'; }); eti.style.visibility = via >= 1 ? 'hidden' : 'visible';
    did.forEach((d, i) => { const a = +d.dataset.a, b = +d.dataset.b, e = ease(span(p, a, a + 0.03)), u = ease(span(p, b - 0.025, b)); d.style.opacity = e * (1 - u); d.style.transform = `translate3d(0,${(1 - e) * 60 - u * 60}px,0) rotate(${(i % 2 ? 1.5 : -1.5) + (1 - e) * 5}deg)`; d.style.visibility = e > 0 && u < 1 ? 'visible' : 'hidden'; });
  });
}

/* ── il camion ── */
function camion() {
  const COL = 12, RIG = 5, CAP = 15, vano = $('#vano'), gri = $('#griglia'), roba = $('#roba'), mc = $('#mc'), stima = $('#stima'), mezzo = $('#mezzo'), per = Object.fromEntries(COSE.map((c) => [c.id, c]));
  const F = (id) => (id === 'uovo' ? 0.86 : id === 'pouf' || id === 'scatola-piccola' ? 0.94 : 0.97), alt = (c) => (c.c * F(c.id)) / PROFILI[c.id].a; let dentro = [], conto = { v: 0 }, partito = false;
  const url = (id) => `media/${id === 'pianta' ? 'pianta-scatola' : id}.webp`, tot = () => dentro.reduce((s, d) => s + per[d.id].v, 0);
  const appoggio = (c, col, h) => { let y = 0; for (let i = 0; i < c.c; i++) y = Math.max(y, h[col + i]); return y; };
  const posa = (c, col, y, h) => PROFILI[c.id].p.forEach((q, i) => { h[col + i] = Math.max(h[col + i], y + alt(c) * q); });
  const altezze = (salta) => { const h = Array(COL).fill(0); for (const d of dentro) { if (d === salta) continue; const c = per[d.id]; d.y = appoggio(c, d.col, h); posa(c, d.col, d.y, h); } return h; };
  const entra = (c, h) => { let m = null; for (let col = COL - c.c; col >= 0; col--) { const y = appoggio(c, col, h); if (y + alt(c) <= RIG + 0.04 && (!m || y < m.y - 0.12)) m = { col, y }; } return m; };
  const css = (d) => ({ left: `${((d.col + per[d.id].c * (1 - F(d.id)) / 2) / COL) * 100}%`, bottom: `${(d.y / RIG) * 100}%`, width: `${(per[d.id].c * F(d.id) / COL) * 100}%` });
  const scrivi = (msg) => { const t = tot(); gsap.to(conto, { v: t, duration: fermo ? 0 : 0.5, onUpdate: () => { mc.textContent = num(conto.v, 2); }, onComplete: () => { mc.textContent = num(t, 2); } }); metri = t; const f = $('#fMc'); if (f && !f.dataset.mano) f.value = t ? num(t, 2) : '';
    stima.textContent = msg || (t ? `Avete caricato ${dentro.length} ${dentro.length === 1 ? 'cosa' : 'cose'}, circa ${num(t, 2)} metri cubi: ${t < 4 ? 'basta un furgone' : t < 9 ? 'mezzo camion come questo' : 'un camion quasi pieno'}. Stima dimostrativa, con volumi medi.` : 'Il camion è vuoto. Cominciate dal divano: i pezzi grossi vanno per primi.'); };
  const assesta = () => { altezze(); dentro.forEach((d) => gsap.to(d.el, { ...css(d), duration: fermo ? 0 : 0.45, ease: 'bounce.out' })); };
  const togli = (d, msg) => { dentro = dentro.filter((x) => x !== d); gsap.to(d.el, { scale: 0.3, opacity: 0, duration: fermo ? 0 : 0.25, onComplete: () => d.el.remove() }); assesta(); scrivi(msg); };
  const aggiungi = (id, col, da) => {
    if (partito) return false; const c = per[id], h = altezze(), m = col === undefined ? entra(c, h) : (() => { const y = appoggio(c, col, h); return y + alt(c) <= RIG + 0.04 ? { col, y } : null; })();
    if (!m) { scrivi(`${c.n}: qui non ci sta. Togliete qualcosa o serve un secondo viaggio.`); gsap.fromTo(vano, { x: -5 }, { x: 0, duration: 0.5, ease: 'elastic.out(1.4,.3)' }); return false; }
    const d = { id, col: m.col, y: m.y }, b = el('button', 'pezzo', `<img src="${url(id)}" alt="" draggable="false">`); b.type = 'button'; b.setAttribute('aria-label', `${c.n}, caricato. Frecce per spostarlo, Canc per toglierlo`); d.el = b; Object.assign(b.style, css(d)); gri.append(b); dentro.push(d);
    if (!fermo) { const r = b.getBoundingClientRect(), o = da || { x: r.left + r.width / 2, y: r.top - 160 }; gsap.from(b, { x: o.x - r.left - r.width / 2, y: o.y - r.top - r.height / 2, duration: da ? 0.6 : 0.4, ease: 'power2.in', onComplete: () => { gsap.fromTo(b, { scaleY: 0.9, scaleX: 1.05 }, { scaleY: 1, scaleX: 1, duration: 0.5, ease: 'elastic.out(1.2,.4)', transformOrigin: '50% 100%' }); gsap.fromTo(mezzo, { y: 3 }, { y: 0, duration: 0.5, ease: 'elastic.out(1,.3)' }); } }); }
    b.addEventListener('keydown', (e) => { const k = e.key; if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); const i = dentro.indexOf(d); togli(d); ($$('.pezzo', gri).filter((x) => x !== b)[Math.max(0, i - 1)] || $('button', roba)).focus({ preventScroll: true }); } else if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); const s = k === 'ArrowLeft' ? -1 : 1, n = d.col + s; if (n < 0 || n + c.c > COL) return; const v = d.col; dentro = dentro.filter((x) => x !== d).concat(d); d.col = n; altezze(); if (dentro.some((x) => x.y + alt(per[x.id]) > RIG + 0.04)) { d.col = v; altezze(); } assesta(); } });
    trascina(b, id, d); scrivi(); return true;
  };

  /* trascinamento: mouse subito, dito dopo una breve pressione (così la pagina continua a scorrere) */
  function trascina(b, id, d) {
    const c = per[id]; let g = null, attesa = 0, x0, y0, mosso = false, ultimo = null;
    const cella = () => { const r = gri.getBoundingClientRect(); return { r, u: r.width / COL }; };
    const avvia = (x, y) => { if (partito) return; mosso = true; const { u } = cella(), w = u * c.c * F(id); g = el('div', 'fantasma', `<img src="${url(id)}" alt="">`); g.style.width = w + 'px'; document.body.append(g); if (d) b.style.opacity = 0.2; sposta(x, y); root.classList.add('trascino'); };
    const guida = el('div', 'guida');
    const sposta = (x, y) => { const { r, u } = cella(); g.style.transform = `translate(${x - g.offsetWidth / 2}px,${y - g.offsetHeight * 0.55}px) rotate(-3deg)`; const den = x > r.left - u && x < r.right + u && y > r.top - r.height * 0.5 && y < r.bottom + u; ultimo = null; if (den) { const col = Math.round(clamp((x - r.left) / u - c.c / 2, 0, COL - c.c)), yy = appoggio(c, col, altezze(d)); const ok = yy + alt(c) <= RIG + 0.04; Object.assign(guida.style, { left: `${col / COL * 100}%`, width: `${c.c / COL * 100}%`, bottom: `${yy / RIG * 100}%`, height: `${Math.min(alt(c), RIG - yy) / RIG * 100}%` }); guida.classList.toggle('no', !ok); gri.append(guida); ultimo = ok ? col : 'pieno'; } else guida.remove(); };
    const fine = (x, y) => { clearTimeout(attesa); if (!g) return; const o = { x, y }; g.remove(); g = null; guida.remove(); root.classList.remove('trascino'); if (d) { b.style.opacity = ''; if (ultimo === null) togli(d); else if (typeof ultimo === 'number') { dentro = dentro.filter((q) => q !== d).concat(d); d.col = ultimo; assesta(); scrivi(); } } else if (typeof ultimo === 'number') aggiungi(id, ultimo, o); else if (ultimo === 'pieno') scrivi(`${c.n}: in quel punto non ci sta.`); setTimeout(() => { mosso = false; }, 60); };
    b.addEventListener('pointerdown', (e) => { if (e.button) return; x0 = e.clientX; y0 = e.clientY; mosso = false; if (e.pointerType === 'mouse') { const mv = (q) => { if (!g && Math.hypot(q.clientX - x0, q.clientY - y0) > 6) avvia(q.clientX, q.clientY); if (g) sposta(q.clientX, q.clientY); }, up = (q) => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); fine(q.clientX, q.clientY); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); } });
    b.addEventListener('touchstart', (e) => { const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; attesa = setTimeout(() => avvia(x0, y0), 220); }, { passive: true });
    b.addEventListener('touchmove', (e) => { const t = e.touches[0]; if (g) { e.preventDefault(); e.stopPropagation(); sposta(t.clientX, t.clientY); } else if (Math.hypot(t.clientX - x0, t.clientY - y0) > 8) clearTimeout(attesa); }, { passive: false });
    b.addEventListener('touchend', (e) => { const t = e.changedTouches[0]; if (g) e.preventDefault(); fine(t.clientX, t.clientY); }); b.addEventListener('touchcancel', () => { clearTimeout(attesa); if (g) { ultimo = d ? d.col : null; fine(0, 0); } }); b.addEventListener('contextmenu', (e) => e.preventDefault());
    b.addEventListener('click', () => { if (mosso) return; if (d) togli(d); else { const r = b.getBoundingClientRect(); aggiungi(id, undefined, { x: r.left + r.width / 2, y: r.top + r.height / 2 }); } });
  }
  COSE.forEach((c) => { const b = el('button', 'cosa', `<img src="${url(c.id)}" alt="" draggable="false" loading="lazy"><span>${c.n}</span><small>${num(c.v, 2)} m³</small>`); b.type = 'button'; b.setAttribute('aria-label', `Carica ${c.n}, ${num(c.v, 2)} metri cubi`); roba.append(b); trascina(b, c.id, null); });
  $('#svuota').addEventListener('click', () => { [...dentro].forEach((d) => d.el.remove()); dentro = []; scrivi(); });
  $('#prova').addEventListener('click', () => { if (partito) return; [...dentro].forEach((d) => d.el.remove()); dentro = []; BILOCALE.forEach((id, i) => fermo ? aggiungi(id) : gsap.delayedCall(i * 0.13, () => aggiungi(id))); });
  const sponda = $('#sponda'), ruote = $$('.ruota', mezzo);
  $('#parti').addEventListener('click', () => { if (partito) return; if (!dentro.length) { scrivi('Partire vuoti sarebbe comodo, ma non serve a nessuno. Caricate almeno una scatola.'); return; } if (fermo) { scrivi(`Partito con ${num(tot(), 2)} metri cubi. Il numero è già nel preventivo qui sotto.`); return; }
    partito = true; const t = tot(); gsap.timeline({ onComplete: () => { partito = false; } }).to(sponda, { yPercent: 100, duration: 0.7, ease: 'power2.in' }).to(mezzo, { x: -14, duration: 0.35, ease: 'power1.out' }).to(ruote, { rotation: '+=900', duration: 1.7, ease: 'power2.in' }, '>-.05').to(mezzo, { x: () => innerWidth, duration: 1.7, ease: 'power2.in' }, '<').add(() => scrivi(`Partito con ${num(t, 2)} metri cubi. Il numero è già nel preventivo in fondo alla pagina.`)).set(mezzo, { x: () => -innerWidth * 1.05 }).to(ruote, { rotation: '+=900', duration: 1.6, ease: 'power2.out' }, '+=.7').to(mezzo, { x: 0, duration: 1.6, ease: 'power2.out' }, '<').to(sponda, { yPercent: 0, duration: 0.6, ease: 'power2.out' }); });
  altezze(); aggiungi('scatola-grande', 10); scrivi();
  if (!fermo) { gsap.fromTo(mezzo, { x: () => -innerWidth }, { x: 0, ease: 'power2.out', scrollTrigger: { trigger: '#camion', start: 'top 75%', end: 'top 8%', scrub: 0.5 } }); gsap.fromTo(ruote, { rotation: -720 }, { rotation: 0, ease: 'power2.out', immediateRender: false, scrollTrigger: { trigger: '#camion', start: 'top 75%', end: 'top 8%', scrub: 0.5 } }); gsap.from('.cosa', { y: 90, rotation: (i) => (i % 2 ? 9 : -9), opacity: 0, stagger: 0.04, duration: 0.6, ease: 'back.out(1.6)', scrollTrigger: { trigger: roba, start: 'top 98%' } }); }
}

/* ── casa e uffici: la pianta con i colori ── */
function servizi() {
  const pi = $('#pianta'), piano = el('div', 'piano'); pi.append(piano); let ora = '';
  const metti = (m) => { if (m === ora) return; ora = m; const M = MODI[m]; $('#modo').textContent = M.t; $('#voci').innerHTML = M.voci.map((v) => `<li>${v}</li>`).join(''); $$('.scelta button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.m === m));
    piano.innerHTML = M.st.map(([n, id, c, a]) => `<div class="stanza" style="grid-area:${a};--c:${c}"><b>${n}</b><i class="bollo"></i><div class="su"><img src="media/${id}.webp" alt=""></div></div>`).join('');
    if (!fermo) { gsap.from($$('.stanza', piano), { scale: 0.4, opacity: 0, duration: 0.5, stagger: 0.07, ease: 'back.out(1.7)' }); gsap.from($$('.su', piano), { '--alza': 0, duration: 0.9, stagger: 0.09, delay: 0.25, ease: 'elastic.out(1,.6)' }); } };
  $$('.scelta button').forEach((b) => b.addEventListener('click', () => metti(b.dataset.m))); metti('casa');
  if (!fermo) { gsap.fromTo(piano, { '--z': '-50deg', '--x': '38deg' }, { '--z': '-16deg', '--x': '56deg', ease: 'none', scrollTrigger: { trigger: '#servizi', start: 'top bottom', end: 'bottom top', scrub: 0.6 } }); ScrollTrigger.create({ trigger: pi, start: 'top 65%', once: true, onEnter: () => { ora = ''; metti($('.scelta [aria-pressed=true]').dataset.m); } }); }
}

/* ── fotogrammi delle riprese ── */
function pellicola(dir, NF) {
  const R = 7, blob = [], bmp = new Map(), corso = new Set(); let qui = 0, avviata;
  const dec = (k) => { if (!blob[k] || bmp.has(k) || corso.has(k)) return; corso.add(k); createImageBitmap(blob[k]).then((b) => { corso.delete(k); if (Math.abs(k - qui) > R + 3) b.close(); else bmp.set(k, b); }, () => corso.delete(k)); };
  return {
    carica() { return avviata ||= (async () => { const ord = []; for (const [a, p] of [[0, 8], [4, 8], [2, 4], [1, 2]]) for (let k = a; k < NF; k += p) ord.push(k); let j = 0; await Promise.all(Array.from({ length: 5 }, async () => { while (j < ord.length) { const k = ord[j++]; try { const r = await fetch(`${dir}${String(k).padStart(2, '0')}.webp`); if (r.ok) { blob[k] = await r.blob(); if (Math.abs(k - qui) <= R) dec(k); } } catch { /* resta il vicino */ } } })); })(); },
    prendi(f) { qui = Math.round(f); for (let e = 0; e <= R; e++) { dec(qui + e); if (e) dec(qui - e); } for (const [k, b] of bmp) if (Math.abs(k - qui) > R + 3) { b.close(); bmp.delete(k); } const a = Math.floor(f), A = bmp.get(a); if (A) return [A, bmp.get(a + 1), f - a, a]; let d = 99, m = null, z = -1; for (const [k, b] of bmp) if (Math.abs(k - f) < d) { d = Math.abs(k - f); m = b; z = k; } return [m, null, 0, z]; },
  };
}
function film(cv, dir, NF, sez, map, fuoco = [0.5, 0.5]) {
  const pel = pellicola(dir, NF), x = cv.getContext('2d', { alpha: false }); let f = 0, chiave = ''; const mis = () => { const k = Math.min(devicePixelRatio || 1, 1.5); cv.width = cv.clientWidth * k; cv.height = cv.clientHeight * k; chiave = ''; }; mis(); addEventListener('resize', mis);
  ScrollTrigger.create({ trigger: sez, start: 'top 250%', once: true, onEnter: () => pel.carica() });
  return (p) => { const q = Math.round(map(p) * (NF - 1)); f += (q - f) * 0.3; if (Math.abs(q - f) < 0.01) f = q; const [A, B, m, k] = pel.prendi(f), c = `${k}|${B ? m.toFixed(2) : ''}`; if (!A || c === chiave) return; chiave = c; const W = cv.width, H = cv.height, s = Math.max(W / A.width, H / A.height), w = A.width * s, h = A.height * s, X = (W - w) * fuoco[0], Y = (H - h) * fuoco[1]; x.globalAlpha = 1; x.drawImage(A, X, Y, w, h); if (B && m > 0.02) { x.globalAlpha = m; x.drawImage(B, X, Y, w, h); x.globalAlpha = 1; } };
}

/* ── imballaggio: si aprono le falde e sotto c'è una stanza vera vista dall'alto ── */
function imballo() {
  const sez = $('#imballaggio'), n = $('#note1 p'), alto = innerWidth / innerHeight < 0.85; if (fermo) { $('.riserva', sez).hidden = false; $('#film1').hidden = true; n.textContent = IMBALLO.join(' '); return; }
  const fr = film($('#film1'), `media/divano/${alto ? 'p' : 'g'}/`, 60, sez, (p) => span(p, 0.1, 0.97)), [s, d, a, g] = $$('.f', sez), nota = $('#note1'); let v = -1;
  gsap.ticker.add(() => { if (!vicino(sez, 0.1)) return; const r = sez.getBoundingClientRect(), p = arrivo(sez), pre = span(-r.top, -innerHeight * 0.35, innerHeight * 0.55); fr(p);
    const m = ease(span(pre, 0, 0.62)), l = ease(span(pre, 0.32, 1)); a.style.transform = `rotateX(${m * 118}deg)`; g.style.transform = `rotateX(${-m * 118}deg)`; s.style.transform = `rotateY(${-l * 118}deg)`; d.style.transform = `rotateY(${l * 118}deg)`; for (const [e, k] of [[a, m], [g, m], [s, l], [d, l]]) { e.style.visibility = k > 0.985 ? 'hidden' : 'visible'; e.style.setProperty('--om', k * 0.55); }
    const i = p < 0.42 ? 0 : p < 0.7 ? 1 : 2; if (i !== v) { v = i; n.textContent = IMBALLO[i]; gsap.fromTo(n, { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4 }); } const e = ease(span(pre, 0.7, 1)); nota.style.transform = `translateY(${(1 - e) * 120}%) rotate(${-2 + (1 - e) * 8}deg)`; nota.style.opacity = e; });
}

/* ── montaggio: la cassettiera si smonta e si rimonta ── */
function montaggio() {
  const sez = $('#montaggio'), mo = $('#mobile'), t = $('#fase'), sac = $('#sacchetto'), R = [[4, 14.91], [19.18, 14.82], [34.27, 14.64], [49.18, 14.55], [64, 14.45], [78.73, 14.55]];
  const cas = R.map(([y, h], i) => { const c = el('div', 'cassetto', `<img src="media/cassetto-${i}.webp" alt=""><b>${i + 1}</b>`); Object.assign(c.style, { left: '7.14%', width: '85.5%', top: y + '%', height: h + '%' }); mo.append(c); return c; });
  if (fermo) { t.textContent = FASI.slice(1).join(' '); mo.classList.add('ferma'); return; }
  let v = -1; const M = [[-0.93, 0.0, -8], [1.12, -0.05, 8], [-1.32, 0.06, 6], [1.3, 0.02, -7], [-1.14, 0.1, -5], [1.12, 0.06, 6]], Ms = [[-0.66, -0.5, -8], [0.66, -0.3, 7], [-0.7, -0.35, 5], [0.72, -0.05, -6], [-0.62, 1.15, -4], [0.68, 1.35, 6]];
  gsap.ticker.add((tm) => { if (!vicino(sez, 0)) return; const p = arrivo(sez), W = mo.clientWidth, H = mo.clientHeight, st = stretto();
    cas.forEach((c, i) => { const k = ease(span(p, 0.1 + i * 0.035, 0.28 + i * 0.035)) * (1 - ease(span(p, 0.64 + (5 - i) * 0.035, 0.8 + (5 - i) * 0.035))), [x, y, r] = (st ? Ms : M)[i], avanti = Math.sin(clamp(k * 1.0) * Math.PI) * 0.12, o = Math.sin(tm * 1.1 + i) * 5 * k; c.style.transform = `translate3d(${x * W * k * (st ? 0.98 : 1)}px,${(st ? y * H * 0.1 : y * H) * k + o}px,0) rotate(${r * k}deg) scale(${1 + k * (st ? -0.24 : 0.1) + avanti})`; c.style.setProperty('--k', k); c.style.zIndex = k > 0.01 ? 3 : 1; });
    const e = ease(span(p, 0.4, 0.5)) * (1 - ease(span(p, 0.62, 0.7))); sac.style.opacity = e; sac.style.transform = `translateY(${(1 - e) * -120}px) rotate(${Math.sin(tm * 1.4) * 4 + 5}deg)`; mo.style.transform = `rotate(${Math.sin(span(p, 0.12, 0.8) * Math.PI) * -3}deg)`;
    const i = p < 0.12 ? 0 : p < 0.4 ? 1 : p < 0.64 ? 2 : 3; if (i !== v) { v = i; t.textContent = FASI[i]; gsap.fromTo(t, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4 }); } });
}

/* ── scala esterna: si scorre giù, il divano sale ── */
function scala() {
  const sez = $('#scala'), cab = $('#cabina'); if (fermo) { $('.riserva', sez).hidden = false; $('#film2').hidden = true; return; }
  const fr = film($('#film2'), `media/scala/${stretto() ? 'p' : 'g'}/`, 56, sez, (p) => span(p, 0, 0.94) * (stretto() ? 0.55 : 0.78), [0.52, 0.5]);
  gsap.ticker.add(() => { if (!vicino(sez, 0.1)) return; const p = arrivo(sez); fr(p); cab.style.top = `${lerp(92, 4, span(p, 0, 0.94))}%`; });
}

/* ── deposito ── */
function deposito() {
  const b = $('#box3'), tutti = BOX.map((x) => { const e = el('button', 'garage', `<span class="dentro">${x.d.map(([n, l, w, y]) => `<img src="media/${n}.webp" alt="" style="left:${l}%;width:${w}%;bottom:calc(6% + ${y}cqw)" loading="lazy">`).join('')}</span><span class="serranda" style="--c:${x.c}"></span><span class="targa"><b>${x.mc} m³</b><span>${x.t}</span></span>`); e.type = 'button'; e.style.setProperty('--c', x.c); if (x.c === '#2b3ae8') e.classList.add('scuro'); e.style.flexGrow = 0.6 + x.mc / 14; e.setAttribute('aria-pressed', 'false'); const giro = (v) => { e.setAttribute('aria-pressed', v); e.classList.toggle('su', v); }; e.addEventListener('click', () => { e.dataset.mano = '1'; giro(!e.classList.contains('su')); }); b.append(e); return [e, giro]; });
  if (fermo) { tutti.forEach(([, g]) => g(true)); return; }
  tutti.forEach(([e, g], i) => ScrollTrigger.create({ trigger: b, start: `top ${62 - i * 16}%`, once: true, onEnter: () => { if (!e.dataset.mano) g(true); } }));
}

/* ── la giornata ── */
function giornata() {
  const sez = $('#giornata'), pa = $('#paese'), v = $('#viaggio'), ruote = $$('.ruota', v), T = ['scatola-media', 'scatola-grande', 'scatola-piccola']; let s = 5; const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  GIORNO.forEach((g, i) => { const q = el('article', 'tappa', `<div class="cartello"><b>${g.o}</b><h3>${g.t}</h3><p>${g.d}</p></div><div class="isolato" aria-hidden="true"></div>`), iso = $('.isolato', q); for (let k = 0; k < 3; k++) { const pal = el('div', 'palazzo'), np = 1 + Math.floor(r() * 3) + (i === 5 && k === 1 ? 1 : 0); pal.style.setProperty('--w', 20 + r() * 12 + '%'); for (let j = 0; j < np; j++) { const n = T[Math.floor(r() * 2)]; pal.append(el('div', `pianoB ${n}`, `<img src="media/${n}.webp" alt="" loading="lazy"><i></i><i></i>`)); } iso.append(pal); } pa.append(q); });
  if (fermo) return;
  gsap.ticker.add(() => { if (!vicino(sez, 0.2)) return; const rr = sez.getBoundingClientRect(), p = arrivo(sez), q = span(-rr.top, -innerHeight * 0.9, 0), corsa = pa.scrollWidth - innerWidth; pa.style.transform = `translate3d(${-corsa * p}px,0,0)`; const x = lerp(-v.clientWidth * 1.1, 0, ease(q)) + (innerWidth - v.clientWidth - innerWidth * 0.08) * ease(span(p, 0.9, 1)) * (stretto() ? 0.2 : 0.75); v.style.transform = `translate3d(${x}px,${Math.sin(p * 160) * 1.2}px,0)`; const g = ((corsa * p + x) / (v.clientWidth * 0.0535)) * 57.3; ruote.forEach((w) => { w.style.transform = `rotate(${g}deg)`; }); });
}

/* ── preventivo ── */
function preventivo() {
  const f = $('#modulo'), es = $('#esito'), mc = $('#fMc'); for (const n of ['p1', 'p2']) f.elements[n].innerHTML = ['Piano terra', 'Primo piano', 'Secondo piano', 'Terzo piano', 'Quarto piano', 'Quinto piano o più su'].flatMap((x) => [x, x + ', con ascensore']).filter((x) => x !== 'Piano terra, con ascensore').map((x) => `<option>${x}</option>`).join('');
  mc.addEventListener('input', () => { mc.dataset.mano = '1'; }); if (metri) mc.value = num(metri, 2);
  f.addEventListener('submit', (e) => { e.preventDefault(); const da = f.elements.da.value.trim(), a = f.elements.a.value.trim(), nome = f.elements.nome.value.trim(); const manca = !da ? 'da' : !a ? 'a' : !nome ? 'nome' : ''; $$('input', f).forEach((i) => i.removeAttribute('aria-invalid')); if (manca) { es.textContent = { da: 'Manca la città di partenza.', a: 'Manca la città di arrivo.', nome: 'Manca il vostro nome.' }[manca]; f.elements[manca].setAttribute('aria-invalid', 'true'); f.elements[manca].focus(); return; }
    const s = $$('[name=s]:checked', f).map((i) => i.value); es.textContent = `${nome}, ecco la vostra richiesta: da ${da} a ${a}${mc.value ? `, circa ${mc.value} metri cubi` : ''}${s.length ? `, con ${s.join(', ')}` : ''}. È una prova: non è stata inviata.`; f.classList.add('timbrato'); if (!fermo) gsap.fromTo('#timbro', { scale: 2.6, opacity: 0, rotation: 6 }, { scale: 1, opacity: 1, rotation: -12, duration: 0.35, ease: 'power4.in', onComplete: () => gsap.fromTo(f, { y: 6 }, { y: 0, duration: 0.4, ease: 'elastic.out(1.2,.4)' }) }); });
  if (!fermo) gsap.from(f, { y: 140, rotation: 8, ease: 'power2.out', scrollTrigger: { trigger: f, start: 'top 100%', end: 'top 45%', scrub: 0.5 } });
}
