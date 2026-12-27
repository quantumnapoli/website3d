// Sorsata. La pagina è una vasca: ogni sezione entra come acqua, la borraccia cade, i testi galleggiano.
import { gsap, ScrollTrigger, ridotto, clamp, segui, ciclo, scorri, progresso, avvia, fermaScorrimento } from './_shared/engine/film/index.js';
import { $, $$, html, inPiedi, FONDI, TINTE, mare, moto, agita, inclinabile, daChiedere, ascoltaInclinazione } from './acqua.js';
import * as vasca from './vasca.js'; import * as studio from './studio.js'; import * as giornata from './giornata.js'; import * as finale from './finale.js';

scorri({ lerp: 0.1 });

/* ---------- quadri: uno per volta, quando servono ---------- */
const parti = [vasca, studio, giornata, finale]; const misura = () => { parti.forEach((p) => p.misura()); voci.forEach((v) => { v.r = null; }); misuraSotto(); approda(); };
[studio, giornata, finale].forEach((p) => p.vicino(() => { const q = p.crea(); q.pronta.then(() => p.misura()); }));

/* ---------- testata: ogni parola prende l'inchiostro giusto per l'acqua che ha sotto e ci balla sopra ---------- */
const voci = [$('.nome'), $('.apri'), ...$$('.testa nav a')].map((el) => ({ el, r: null, c: '', y: 0 })), domande = $('#domande'); let ultimo = scrollY, su = 0;
const inchiostro = (x, y) => finale.inkA(x, y) || (domande.getBoundingClientRect().top < y ? FONDI.prugna : null) || giornata.inkA(x, y) || studio.inkA(x, y) || vasca.inkA(x, y) || FONDI.bianco;
function testata(dt) {
  const vert = inPiedi.matches, w = innerWidth; voci.forEach((v, i) => { if (vert && i > 1) return; if (!v.r) { const r = v.el.getBoundingClientRect(); v.r = { x: r.left + r.width / 2, y: 36 }; } if (!v.r.x) return; const c = inchiostro(v.r.x, v.r.y); if (c !== v.c) { v.c = c; v.el.style.color = c; } if (!ridotto) { v.y = segui(v.y, clamp(-mare.quota(v.r.x / w) * 0.09, -6, 6), 9, dt); v.el.style.transform = `translateY(${v.y.toFixed(2)}px)`; } });
  const d = scrollY - ultimo; ultimo = scrollY; su = d < -2 ? Math.min(su - d, 200) : d > 2 ? 0 : su; const f = !!giornata.suFoto(); html.classList.toggle('via', f && su < 40 && !html.classList.contains('aperto') && !$('.testa').contains(document.activeElement)); html.classList.toggle('fascia-testa', f);
}

/* ---------- testi che galleggiano: restano indietro, dondolano ---------- */
const blocchi = [...$$('.blocco').map((el) => ({ el, x: el.classList.contains('s') ? 0.2 : 0.8, k: 0.12, r: 14 })), ...$$('.elenco details').map((el, i) => ({ el, x: 0.3 + ((i * 0.23) % 0.6), k: 0.17, r: 9 })), { el: $('.oggetti'), x: 0.16, k: 0.7, r: 46, l: 10 }].map((b) => ({ ...b, y: 0, vy: 0, a: 0 }));
function dondola(dt) { if (ridotto) return; for (const b of blocchi) { b.vy += (clamp(moto.v * 0.012, -26, 26) - mare.quota(b.x) * b.k - b.y) * 60 * dt; b.vy *= Math.exp(-dt * 7); b.y += b.vy * dt; b.a = segui(b.a, clamp(-Math.atan(mare.china(b.x, 0.12)) * b.r, -(b.l || 2.4), b.l || 2.4), 5, dt); b.el.style.transform = `translateY(${b.y.toFixed(2)}px) rotate(${b.a.toFixed(3)}deg)`; } }

/* ---------- i testi svaniscono prima di finire sotto la testata ---------- */
let sotto = [];
function misuraSotto() {
  const S = scrollY, prendi = (sel, scena) => $$(sel).map((el) => { const sez = el.closest('section'), sc = scena && el.closest('.scena'), a = sez.getBoundingClientRect(), e = el.getBoundingClientRect(); return { el, k: '', y: sc ? e.top - sc.getBoundingClientRect().top : e.top + S, fine: sc ? a.bottom + S - sc.offsetHeight : 0, scena: !!sc }; });
  sotto = [...prendi('.resto,.nota,.blocco>*,.elenco>*,#domande>h2', false), ...prendi('.tempo>*,.pareti,#pezzi h2,#come,.incidi>*', true)];
}
function svanisci() { const S = scrollY; for (const s of sotto) { const y = s.scena ? (S < s.fine ? 999 : s.y + s.fine - S) : s.y - S, k = y > 92 || y < -900 ? '' : clamp((y - 34) / 58).toFixed(2); if (k !== s.k) { s.k = k; s.el.style.opacity = k; } } }

/** Un ordine solo a ogni fotogramma: prima l'acqua, poi chi la disegna, poi chi ci sta sopra. */
ciclo((dt, t) => { agita(dt, t); for (const p of parti) p.passo(dt, t); testata(dt); dondola(dt); svanisci(); });
$$('#tuffo .tempo').forEach((e) => { const da = +e.dataset.da, a = +e.dataset.a; progresso($('#tuffo'), (p) => e.classList.toggle('vivo', p >= da && p < a)); });

/* ---------- menu a tutto schermo ---------- */
{ const b = $('.apri'), apri = (si) => { html.classList.toggle('aperto', si); b.setAttribute('aria-expanded', si); b.textContent = si ? 'Chiudi' : 'Menu'; fermaScorrimento(si); }; b.addEventListener('click', () => apri(!html.classList.contains('aperto'))); $$('.testa nav a').forEach((a) => a.addEventListener('click', () => apri(false))); addEventListener('keydown', (e) => { if (e.key === 'Escape' && html.classList.contains('aperto')) { apri(false); b.focus(); } }); inPiedi.addEventListener('change', () => apri(false)); }

/* ---------- dal menu si arriva dove la scena è già in piedi, non sull'acqua che entra ---------- */
const APPRODI = { riempila: 0.04, dentro: 0.02, pezzi: 0.4, nome: 0.5, giornata: 0.015, avviso: 1 };
function approda() { const H = $('#riempila .scena').clientHeight; for (const [id, k] of Object.entries(APPRODI)) { const s = $('#' + id), v = id === 'dentro' || id === 'giornata' ? H * 0.17 : 0; $(`.testa a[href="#${id}"]`).dataset.scarto = Math.round(v + (s.offsetHeight - v - H) * k); } }

/* ---------- tinta e nome: li ricorda il modulo ---------- */
const scelta = { tinta: TINTE[3], nome: 'Marta' }, tinte = $('.tinte'), campo = $('#inciso');
function riassumi() { const n = scelta.nome.trim(); $('#riepilogo').textContent = `Ti scriviamo quando esce: ${scelta.tinta.aggettivo}, ${n ? `con scritto «${n}»` : 'senza nome'}.`; }
const bottoni = TINTE.map((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.textContent = t.nome; tinte.append(b); b.addEventListener('click', () => tingi(i)); b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); const k = (i + d + TINTE.length) % TINTE.length; tingi(k); bottoni[k].focus({ preventScroll: true }); } }); return b; });
function tingi(i) { scelta.tinta = TINTE[i]; bottoni.forEach((b, k) => { b.setAttribute('aria-checked', k === i); b.tabIndex = k === i ? 0 : -1; }); studio.tinge(TINTE[i]); finale.tinge(TINTE[i]); riassumi(); }
tingi(3); campo.addEventListener('input', () => { scelta.nome = campo.value; studio.incidi(campo.value); riassumi(); }); campo.addEventListener('focus', () => campo.select());

/* ---------- domande: ogni risposta che si apre dà un colpo all'acqua, e le altre righe ballano ---------- */
const righe = $$('.elenco details'), oggetti = $$('.oggetti img'); let mostrato = -1;
function posa(i) { if (i === mostrato || !oggetti[i]) return; oggetti.forEach((o, k) => { o.classList.toggle('giu', k === mostrato); o.classList.toggle('vivo', k === i); }); mostrato = i; }
posa(0);
righe.forEach((d, i) => { d.querySelector('summary').addEventListener('click', () => { mare.impulso(blocchi.find((b) => b.el === d).x, d.open ? 520 : -760, 0.12); mare.sbatti(i % 2 ? 90 : -90, 30); }); d.addEventListener('toggle', () => { if (d.open) posa(i); finale.misura(); misuraSotto(); approda(); }); });

/* ---------- modulo di prova ---------- */
$('#modulo').addEventListener('submit', (e) => { e.preventDefault(); const m = $('#mail'), ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m.value.trim()); m.setAttribute('aria-invalid', !ok); $('#esito').textContent = ok ? 'Fatto. È una prova: la mail non è partita.' : 'Manca qualcosa. Scrivila così: nome@posta.it'; if (ok) finale.brinda(); else m.focus(); });

/* ---------- telefono inclinato ---------- */
if (inclinabile && !ridotto) { if (daChiedere) { const b = $('#inclina'); b.hidden = false; b.addEventListener('click', async () => { if (await ascoltaInclinazione()) b.hidden = true; else b.textContent = 'Il telefono non dà il permesso'; }); } else ascoltaInclinazione(); }

/* ---------- avvio ---------- */
const livello = $('#attesa i'); misura();
addEventListener('resize', (() => { let k, w = innerWidth; return () => { clearTimeout(k); k = setTimeout(() => { if (innerWidth === w && inPiedi.matches && Math.abs(innerHeight - html.clientHeight) < 140) { misura(); return; } w = innerWidth; misura(); ScrollTrigger.refresh(); }, 160); }; })());
document.fonts?.load('900 100px Figtree').then(misura);
avvia([document.fonts?.load('900 100px Figtree'), vasca.pronta], { avanza: (k) => { livello.style.scale = `1 ${k}`; } }).then(() => { misura(); requestAnimationFrame(() => vasca.apertura()); });
