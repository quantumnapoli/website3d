// Le sezioni del club: partite (in partite.js), lezioni, tabellone dei tornei, foto che si ricompone, contatti.
import { CORSI } from './dati.js';
import { partite } from './partite.js';
const $ = (s) => document.querySelector(s);

export function sezioni({ gsap, ScrollTrigger, fermo, lenis }) {
  partite({ lenis }); lezioni(gsap, fermo); tornei(ScrollTrigger, fermo); club(gsap, ScrollTrigger, fermo); contatti(gsap, fermo);
}

/* ---------- lezioni */
function lezioni(gsap, fermo) {
  const box = $('#corsi');
  CORSI.forEach(([n, d, t], i) => { const el = document.createElement('div'); el.className = `corso${i ? '' : ' on'}`; el.innerHTML = `<button type="button" aria-expanded="${!i}" aria-controls="corso${i}">${n}<span>${d}</span></button><div id="corso${i}"><p>${t}</p></div>`; el.firstChild.addEventListener('click', () => { const era = el.classList.contains('on'); for (const c of box.children) { const on = c === el && !era; c.classList.toggle('on', on); c.firstChild.setAttribute('aria-expanded', on); } }); box.append(el); });
  if (fermo) return;
  gsap.fromTo('#lastra', { rotateX: -62 }, { rotateX: 0, ease: 'none', scrollTrigger: { trigger: '#lezioni', start: 'top bottom', end: 'top 12%', scrub: true } });
  gsap.fromTo('.lezioni figure img', { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: '#lezioni', start: 'top bottom', end: 'bottom top', scrub: true } });
}

/* ---------- tornei: le linee del tabellone sono le righe di un campo, la finale è sulla rete */
function tornei(ScrollTrigger, fermo) {
  const box = $('#tabellone'), nomi = 'ABCDEFGH'.split(''), NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), righe = document.createElementNS(NS, 'path'), via = document.createElementNS(NS, 'path'); svg.setAttribute('aria-hidden', 'true'); via.setAttribute('class', 'via'); svg.append(righe, via); box.append(svg);
  const bt = nomi.map((n, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = `Coppia ${n}`; b.addEventListener('click', () => { scelta = i; disegna(); posa(p); }); box.append(b); return b; });
  const nodi = ['Quarti', 'Semifinale', 'Finale', 'Semifinale', 'Quarti'].map((t, i) => { const s = document.createElement('span'); s.className = `nodo${i === 2 ? ' fin' : ''}`; s.textContent = t; box.append(s); return s; }), palla = new Image(); palla.src = 'media/b/02.webp'; palla.alt = ''; box.append(palla);
  let scelta = 2, p = fermo ? 1 : 0, L = 1;
  function disegna() {
    const W = box.clientWidth, H = box.clientHeight, mob = W < 720, A = mob ? H : W, B = mob ? W : H, m = mob ? 30 : 76, X = [m, A * (mob ? 0.21 : 0.235), A * (mob ? 0.36 : 0.375), A / 2], XY = (a, b) => (mob ? [b, a] : [a, b]), f = (a, b) => XY(a, b).map((n) => n.toFixed(1)).join(' ');
    const bq = (i) => B * (mob ? 0.125 + i * 0.25 : 0.1 + i * 0.2667), bs = (i) => (bq(i * 2) + bq(i * 2 + 1)) / 2, bf = B / 2; let d = `M${f(X[3], 0)}L${f(X[3], B)}`;
    for (const s of [0, 1]) { const x = (k) => (s ? A - X[k] : X[k]); for (let i = 0; i < 4; i++) d += `M${f(x(0), bq(i))}L${f(x(1), bq(i))}L${f(x(1), bs(i >> 1))}`; for (let i = 0; i < 2; i++) d += `M${f(x(1), bs(i))}L${f(x(2), bs(i))}L${f(x(2), bf)}`; d += `M${f(x(2), bf)}L${f(X[3], bf)}`; }
    righe.setAttribute('d', d); const s = scelta > 3 ? 1 : 0, i = scelta % 4, x = (k) => (s ? A - X[k] : X[k]);
    via.setAttribute('d', `M${f(x(0), bq(i))}L${f(x(1), bq(i))}L${f(x(1), bs(i >> 1))}L${f(x(2), bs(i >> 1))}L${f(x(2), bf)}L${f(X[3], bf)}`); L = via.getTotalLength(); via.style.strokeDasharray = `${L} ${L}`;
    bt.forEach((b, k) => { const q = k > 3, [l, t] = XY(q ? A - X[0] : X[0], bq(k % 4)); b.style.left = `${l}px`; b.style.top = `${t}px`; b.setAttribute('aria-pressed', k === scelta); });
    nodi.forEach((n, k) => { const pos = [[X[1], bs(0)], [X[2], bf], [X[3], B * (mob ? 0.86 : 0.13)], [A - X[2], bf], [A - X[1], bs(1)]][k], [l, t] = XY(...pos); n.style.left = `${l}px`; n.style.top = `${t}px`; });
  }
  const T = $('#torP'), base = T.textContent; let testo = 0;
  function posa(v) { p = v; const q = via.getPointAtLength(L * v), r = palla.offsetWidth / 2; via.style.strokeDashoffset = L * (1 - v); palla.style.transform = `translate(${q.x - r}px, ${q.y - r}px) rotate(${v * 900}deg)`; const n = v < 0.02 ? 0 : v < 0.45 ? 1 : v < 0.88 ? 2 : 3; if (n !== testo || n) { testo = n; T.textContent = [base, `La coppia ${nomi[scelta]} gioca il suo quarto: chi vince va in semifinale, chi perde continua nel tabellone di consolazione.`, `La coppia ${nomi[scelta]} è in semifinale: due set, e sul pari un tie‑break a dieci punti.`, `La coppia ${nomi[scelta]} è in finale, sul campo centrale.`][n]; } }
  const tutto = () => { disegna(); posa(p); }; document.fonts.ready.then(tutto); new ResizeObserver(tutto).observe(box); tutto();
  if (!fermo) ScrollTrigger.create({ trigger: '#tornei', start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: (e) => posa(Math.min(1, Math.max(0, (e.progress - 0.06) / 0.8))) });
}

/* ---------- club: due metà di una foto, si danno la mano quando si incontrano */
function club(gsap, ScrollTrigger, fermo) {
  const st = $('.club__s'), im = st.querySelector('img'), cuc = 1044 / 2000; // colonna della foto dove le mani si toccano
  const taglio = () => { const W = im.clientWidth, H = im.clientHeight, s = Math.max(W / 2000, H / 1333), px = parseFloat(getComputedStyle(im).objectPosition) / 100; st.style.setProperty('--taglio', `${((W - 2000 * s) * px + 2000 * s * cuc).toFixed(1)}px`); };
  taglio(); addEventListener('resize', taglio); if (fermo) return;
  const tl = gsap.timeline({ scrollTrigger: { trigger: '#club', start: 'top 75%', end: 'bottom bottom', scrub: true } });
  tl.fromTo('.meta--a', { xPercent: -58, yPercent: 10 }, { xPercent: 0, yPercent: 0, ease: 'power2.out', duration: 1 }, 0).fromTo('.meta--b', { xPercent: 58, yPercent: -10 }, { xPercent: 0, yPercent: 0, ease: 'power2.out', duration: 1 }, 0).fromTo('.club__c', { yPercent: 125 }, { yPercent: 0, ease: 'power3.out', duration: 0.5 }, 0.95).to({}, { duration: 0.2 });
}

/* ---------- contatti */
function contatti(gsap, fermo) {
  const f = $('#scrivi'), es = $('#esito');
  f.addEventListener('submit', (e) => { e.preventDefault(); const vuoti = [...f.querySelectorAll('[required]')].filter((i) => { const v = !i.value.trim(); i.setAttribute('aria-invalid', v); return v; }); if (vuoti.length) { es.textContent = 'Scrivi il nome e un recapito, così possiamo risponderti.'; vuoti[0].focus(); return; } es.textContent = `Grazie ${f.nome.value.trim()}. È una prova: il messaggio non è stato inviato.`; });
  if (fermo) return;
  const s = { trigger: '#contatti', start: 'top bottom', end: 'bottom bottom', scrub: 0.6 };
  gsap.fromTo('#fineR', { yPercent: -45, rotate: -30 }, { yPercent: 0, rotate: 24, ease: 'none', scrollTrigger: s }); gsap.fromTo('#fineB', { y: () => -innerHeight * 1.1, x: () => innerWidth * 0.25, rotate: -260 }, { y: 0, x: 0, rotate: 0, ease: 'bounce.out', scrollTrigger: { ...s, start: 'top 70%' } });
}
