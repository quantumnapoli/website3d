// Montamondo: regia. Lo scorrimento è l'unica fonte: tenere premuto, trascinare e toccare spostano la pagina (o il pezzo), e il monumento segue.
import { gsap, ScrollTrigger, telefono, ridotto, dito, clamp, lerp, tratto, dolce, segui, ciclo, scorri, vaiA, fermaScorrimento, progresso, quandoVicino, premi, avvia } from './_shared/engine/film/index.js';
import { Cantiere, stretto, FOTO, PEZZI, riposa, sequenza } from './cantiere.js';
import { apriStampa } from './stampa.js';
import { apriCima } from './cima.js';
import { apriTrova, apriOmini, apriScala } from './gioco.js';
import { clic, tac } from './suono.js';

const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const lenis = scorri({ lerp: .12 });
const subito = (y) => { if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo(0, y); };

/* ---------- testata: via scendendo, torna salendo, del colore della sezione ---------- */
{
  const t = $('.testa'), apri = $('.apri'); let prima = scrollY, fatta = 0;
  const chiudi = () => { if (!t.classList.contains('aperta')) return; t.classList.remove('aperta'); apri.setAttribute('aria-expanded', 'false'); apri.textContent = 'Menu'; fermaScorrimento(false); };
  apri.addEventListener('click', () => { if (t.classList.contains('aperta')) { chiudi(); return; } t.classList.add('aperta'); apri.setAttribute('aria-expanded', 'true'); apri.textContent = 'Chiudi'; fermaScorrimento(true); });
  $('#voci').addEventListener('click', (e) => { if (e.target.closest('a')) chiudi(); }, true); addEventListener('keydown', (e) => { if (e.key === 'Escape') { chiudi(); } });
  addEventListener('scroll', () => { const y = scrollY, d = y - prima; if (Math.abs(d) < 3) return; fatta = Math.sign(d) === Math.sign(fatta) ? fatta + d : d; prima = y; if (t.contains(document.activeElement) && document.activeElement.matches(':focus-visible')) return; if (y < 40 || fatta < -50) t.classList.remove('via'); else if (fatta > 24) t.classList.add('via'); }, { passive: true });
  t.addEventListener('focusin', () => t.classList.remove('via')); addEventListener('resize', () => { if (!stretto()) chiudi(); });
}
const testaNotte = (si) => $('.testa').classList.toggle('notte', si);

/** Collega una sezione lunga al suo cantiere: p di scorrimento → p di costruzione. */
const daA = { eiffel: [.05, .86], colosseo: [.04, .8], tower: [.05, .82], opera: [.03, .56] };
function lega(k, cant, extra) {
  const sez = $(`#${k}`), scena = $('.scena', sez), [a, b] = daA[k]; const vai = (x, secco) => { const p = tratto(x, a, b); cant.vai(p, secco); scena.classList.toggle('fatta', p >= .995); extra?.(p, x); };
  quandoVicino(sez, () => cant.carica()); new IntersectionObserver((v) => { if (!v[0].isIntersecting) riposa(k); }, { rootMargin: '150% 0px' }).observe(sez);
  if (ridotto) { vai(1, true); return sez; } let primo = true; progresso(sez, (x) => { vai(x, primo); primo = false; }); return sez;
}

/* ---------- 1 ---------- */
const cima = apriCima();

/* ---------- 2. Torre Eiffel: tieni premuto ---------- */
{
  const sez = $('#eiffel'), scena = $('.scena', sez), tela = $('canvas', sez), b = $('.tieni', sez), voce = $('.voce', b), pieno = $('.pieno', b); let p = 0, senso = 1;
  // mezza larghezza della torre a ogni altezza della foto: le etichette si appoggiano al suo profilo
  const profilo = [[.03, .008], [.12, .02], [.3, .034], [.5, .05], [.64, .088], [.72, .13], [.8, .232]]; const mezza = (y) => { for (let i = 1; i < profilo.length; i++) if (y <= profilo[i][0]) { const [u, v] = [profilo[i - 1], profilo[i]]; return lerp(u[1], v[1], tratto(y, u[0], v[0])); } return .25; };
  const parti = $$('.parti li', sez).map((el) => ({ el, y: +el.dataset.y, da: +el.dataset.da, w: 0 })); const mis = () => parti.forEach((o) => { o.w = o.el.offsetWidth; }); document.fonts.ready.then(mis); addEventListener('resize', mis);
  const cant = new Cantiere(tela, 'eiffel', { tinta: '#b3261e',
    inquadra(t, L, A) {
      const e = dolce(tratto(t, .1, .95)), st = stretto(); const fondo = st ? A - (L < 500 ? 104 : 120) : A - 22, w1 = st ? Math.min((L - 6) / .466, (fondo - 72 - L * .164 - 110) / .95 * FOTO) : Math.min((A - 48) / .95 * FOTO, L * 1.25), w = w1 * (1 + .13 * Math.sin(Math.PI * e)), cx = st ? .5 : .625; return { x: L * cx - w * .5, y: fondo - .98 * w / FOTO, w };
    },
    cambia(t, q) {
      pieno.style.transform = `scaleX(${t})`; const L = scena.clientWidth, st = stretto(); let ultima = null; parti.forEach((o) => { let x = q.x + q.w * (.5 + mezza(o.y)) + (st ? 10 : 20); const su = t >= o.da - .001 && x < L - o.w - 10; o.el.classList.toggle('su', su); if (su) ultima = o; o.el.style.transform = `translate(${x}px, ${q.y + o.y * q.w / FOTO}px) translateY(-50%)`; }); parti.forEach((o) => o.el.classList.toggle('ora', o === ultima && t < .999));
    },
  });
  const scrivi = () => { if (p >= .995) senso = -1; else if (p <= .005) senso = 1; voce.textContent = ridotto ? (senso > 0 ? 'Monta un piano' : 'Smontala') : senso > 0 ? 'Tieni premuto e monta' : 'Tieni premuto e smonta'; };
  lega('eiffel', cant, (x) => { p = x; scrivi(); });
  if (ridotto) { $('.prima', sez).textContent = 'Un tocco, un piano. Quando è finita, un altro tocco la smonta.'; b.addEventListener('click', () => { p = senso < 0 ? 0 : Math.min(1, p + 1 / 6); cant.vai(p, true); tac('ferro', p, senso < 0); scena.classList.toggle('fatta', p > .99); scrivi(); }); } else {
    // tenere premuto fa scorrere la pagina: così costruzione e scorrimento non litigano mai
    let verso = 0, y = 0, forza = 0; const lim = () => { const r = sez.getBoundingClientRect(), s = r.top + scrollY, h = sez.offsetHeight - innerHeight, [a, z] = daA.eiffel; return [s + h * a * .6, s + h * (z + .015), h * (z - a)]; };
    const giu = () => { verso = senso; y = scrollY; forza = 0; }, su = () => { verso = 0; };
    ciclo((dt) => { if (!verso) return; const [i, f, corsa] = lim(); forza = segui(forza, 1, 5, dt); y = clamp(y + verso * forza * corsa / 5.4 * dt, i, f); subito(y); if (y === (verso > 0 ? f : i)) verso = 0; }); premi(b, { giu, su }); b.style.touchAction = 'none';
    // anche sul modello: fermo = tieni premuto, mosso = lo tiri su o giù
    let id = null, Y = 0, t = 0, tira = false; tela.style.cursor = 'grab'; tela.addEventListener('contextmenu', (e) => e.preventDefault());
    tela.addEventListener('pointerdown', (e) => { if (e.button) return; id = e.pointerId; Y = e.clientY; tira = false; if (e.pointerType === 'mouse') { tela.setPointerCapture(id); tela.style.cursor = 'grabbing'; } t = setTimeout(giu, 170); });
    tela.addEventListener('pointermove', (e) => { if (e.pointerId !== id || e.pointerType !== 'mouse') return; const d = e.clientY - Y; if (!tira && Math.abs(d) < 6) return; if (!tira) { tira = true; clearTimeout(t); su(); y = scrollY; } Y = e.clientY; const [i, f] = lim(); y = clamp(y - d * 3, i, f); subito(y); });
    const molla = (e) => { if (e.pointerId !== id) return; id = null; clearTimeout(t); su(); tela.style.cursor = 'grab'; }; ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((k) => tela.addEventListener(k, molla));
  }
}

/* ---------- 3. Colosseo ---------- */
{
  const inquadra = (t, L, A) => { const e = dolce(tratto(t, .2, 1)); if (stretto()) { const w = lerp(L * 1.86, L * 1.36, e); return { x: L * .5 - w * lerp(.507, .5, e), y: A * lerp(.62, .6, e) - w / FOTO * .5, w }; } const w1 = Math.min(L * .96, (A - 150) / .92 * FOTO), w = lerp(Math.min(L * 1.3, A * 1.62), w1, e), h = w / FOTO; return { x: L * .5 - w * lerp(.51, .5, e), y: lerp(A * .55 - h * .53, A - 14 - h * .985, e), w }; };
  const c = apriStampa($('#colosseo canvas'), 'colosseo', { inquadra, testo: [['Qui va', 'il Colosseo'], { centro: [.507, .475], asseX: [1, -.075], asseY: [.1, .64], corpo: .092, tinta: '#8f5200' }] }); lega('colosseo', c);
}

/* ---------- 4, 6 ---------- */
apriTrova(); apriOmini();

/* ---------- 5. Tower Bridge: anche il titolo si congiunge ---------- */
{
  const sez = $('#tower'), h = $('h2', sez), [a, b] = $$('span', h); let W = 0, wa = 0, wb = 0, H = 0, lato = 0, sottoTesto = 0, sottoTitolo = 0; const mis = () => { W = h.clientWidth; wa = a.offsetWidth; wb = b.offsetWidth; H = b.offsetHeight; const n = $('.nota', sez); lato = parseFloat(getComputedStyle(n).left) || 20; sottoTesto = n.offsetTop + n.offsetHeight + 14; sottoTitolo = h.offsetTop + H * .98; }; mis(); document.fonts.ready.then(mis); addEventListener('resize', mis);
  const cant = new Cantiere($('canvas', sez), 'tower', { tinta: '#1d4fb8',
    inquadra(t, L, A) { const e = dolce(tratto(t, .15, 1)); if (stretto()) { const w = Math.min(lerp(L * 2.6, L * 2.02, e), (A * .92 - sottoTesto) * FOTO / .635); return { x: L * .5 - w * lerp(.38, .507, dolce(tratto(t, 0, .85))), y: A * .92 - w / FOTO * .82, w }; } const terra = Math.max(A * .905, A - 84), w = Math.min(lerp(1.12, 1.03, e) * L, (terra - sottoTitolo) * FOTO / .615), h1 = w / FOTO; return { x: L * .5 - w * lerp(.52, .51, e), y: terra - h1 * .805, w }; },
    cambia(t) { const g = tratto(t, .5, .72), e = g * g * (3 - 2 * g); if (stretto()) { a.style.transform = `translateX(${lato}px)`; b.style.transform = `translate(${lerp(W - lato - wb, lato, e)}px, ${H * .97}px)`; return; } const spazio = W * .022, tot = wa + wb + spazio; a.style.transform = `translateX(${lerp(lato, (W - tot) / 2, e)}px)`; b.style.transform = `translateX(${lerp(W - lato - wb, (W - tot) / 2 + wa + spazio, e)}px)`; },
  }); lega('tower', cant);
}

/* ---------- 7. Taj Mahal: un tocco, un pezzo ---------- */
{
  const sez = $('#taj'), scena = $('.scena', sez), b = $('.tocco', sez), N = PEZZI.taj; let i = 0, mano = false, t = null, giu = false;
  const cant = new Cantiere($('canvas', sez), 'taj', { tinta: '#a8434a', inquadra(t, L, A) { if (stretto()) { const w = Math.min(L * 1.62, (A - 170 - 72 - L * .2) * FOTO); return { x: L * .5 - w * .502, y: A - 178 - w / FOTO * .975, w }; } const h = Math.min((A - 104 - Math.min(214, A * .1 + L * .096)) / .945, L * .56), w = h * FOTO; return { x: L * .5 - w * .502, y: A - 104 - h * .985, w }; } });
  const stato = () => { cant.vai(i / N, false); scena.classList.toggle('fatta', i === N); b.textContent = i === N ? 'Smontalo' : 'Metti un pezzo'; };
  const tocca = () => { clearInterval(t); if (i === N || giu) { if (giu) return; giu = true; t = setInterval(() => { i--; if (i <= 0) { i = 0; clearInterval(t); giu = false; } stato(); }, 130); return; } i++; stato(); };
  b.addEventListener('click', () => { mano = true; tocca(); }); $('canvas', sez).addEventListener('click', () => { mano = true; tocca(); }); $('canvas', sez).style.cursor = 'pointer';
  quandoVicino(sez, () => cant.carica()); new IntersectionObserver((v) => { if (!v[0].isIntersecting) riposa('taj'); }, { rootMargin: '150% 0px' }).observe(sez);
  if (ridotto) { i = N; stato(); cant.vai(1, true); } else new IntersectionObserver((v, io) => { if (!v[0].isIntersecting) return; io.disconnect(); setTimeout(() => { if (mano) return; t = setInterval(() => { if (mano || i >= N) { clearInterval(t); return; } i++; stato(); }, 820); }, 500); }, { threshold: .55 }).observe(scena);
}

/* ---------- 8. Opera House, poi la notte ---------- */
{
  const sez = $('#opera'), titolo = $('h2', sez), int = $('.interruttore', sez), quali = $$('.quali button', sez); let notte = false, auto = null, scelto = 'opera'; const NOMI = Object.fromEntries(quali.map((b) => [b.dataset.n, b.textContent]));
  const inquadra = (t, L, A) => {
    const e = dolce(tratto(t, .1, 1)), st = stretto(); let q; if (st) { const w = lerp(L * 1.66, L * 1.42, e); q = { x: L * .5 - w * lerp(.46, .49, e), y: A * lerp(.56, .54, e) - w / FOTO * .5, w }; } else { const w = lerp(1.22, 1.0, e) * Math.min(L, A * 1.72), h = w / FOTO; q = { x: L * .5 - Math.max(0, L - A * 1.72) * .25 - w * lerp(.47, .5, e), y: lerp(A * 1.03, A - 6, e) - h * .965, w }; }
    if (scelto !== 'opera') { const d = { eiffel: st ? [1.95, .5, .52] : [A * .97 * FOTO / L, .5, .5], colosseo: st ? [1.38, .5, .52] : [.86, .5, .52], tower: st ? [1.5, .507, .5] : [1, .51, .52], taj: st ? [1.6, .502, .5] : [.86, .502, .5] }[scelto], w = L * d[0]; q = { x: L * .5 - w * d[1], y: A * (st ? .47 : .53) - w / FOTO * d[2], w }; if (!st) q.y = Math.min(q.y, A * .985 - w / FOTO * ({ eiffel: .985, tower: .86 }[scelto] || .97)); } return q;
  };
  const c = apriStampa($('canvas', sez), 'opera', { inquadra, testo: [['Qui va', 'l’Opera House'], { centro: [.42, .545], asseX: [.93, -.345], asseY: [.62, .27], corpo: .074, tinta: '#0b6a5e' }] });
  const luce = (si, suona) => { if (si === notte) return; notte = si; sez.classList.toggle('buia', si); int.textContent = si ? 'Accendi la luce' : 'Spegni la luce'; int.setAttribute('aria-pressed', si); testa(); c.notte(si); if (suona) clic(); };
  const scegli = (k) => { scelto = k; quali.forEach((b) => b.setAttribute('aria-pressed', b.dataset.n === k)); titolo.textContent = NOMI[k]; c.mostra(k); };
  const testa = () => { const r = sez.getBoundingClientRect(); testaNotte(notte && r.top < 50 && r.bottom > 50); }; addEventListener('scroll', testa, { passive: true });
  int.addEventListener('click', () => luce(!notte, true)); quali.forEach((b) => b.addEventListener('click', () => { scegli(b.dataset.n); tac('ceramica', .4); }));
  lega('opera', c, (p, x) => { if (ridotto) return; if (p < .985) { luce(false); if (scelto !== 'opera') scegli('opera'); } const ora = x > .72; if (auto !== null && ora !== auto) luce(ora && p > .98, true); auto = ora; });
  $$('a[data-parte="notte"]').forEach((a) => a.addEventListener('click', (e) => { if (ridotto) { setTimeout(() => luce(true), 300); return; } e.preventDefault(); e.stopPropagation(); const s = sez.getBoundingClientRect().top + scrollY; vaiA(s + (sez.offsetHeight - innerHeight) * .84, { durata: 1.8 }); sez.setAttribute('tabindex', '-1'); sez.focus({ preventScroll: true }); }));
}

// le basette vuote arrivano presto: con una rete lenta si vede subito da dove si parte
const anticipa = () => ['eiffel', 'colosseo', 'tower', 'taj', 'opera'].forEach((k) => { new Image().src = `media/monta-${k}/${telefono ? 'p' : 'g'}/000.webp`; });

/* ---------- 9 ---------- */
{ const dai = apriScala(); if (!ridotto) progresso($('#scala'), (x) => dai(tratto(x, .08, .8))); }

/* ---------- 11. scegli il primo ---------- */
{
  const sez = $('#primo'), v = $('.vetrina', sez), bot = $$('.scelta button', sez), nome = $('.scelto', sez), form = $('form', sez), detto = $('#detto'), posta = $('#posta'); const ART = { eiffel: 'la Torre Eiffel', colosseo: 'il Colosseo', tower: 'il Tower Bridge', taj: 'il Taj Mahal', opera: 'l’Opera House' };
  const INQ = { eiffel: [.29, .71, .02, .985], colosseo: [.08, .93, .05, .985], tower: [.04, .975, .19, .81], taj: [.06, .945, .03, .975], opera: [.03, .975, .06, .97] }; let cant = null, k = 'eiffel', tw = null;
  const inquadra = (t, L, A) => { const [a, b, c, d] = INQ[k], m = stretto() ? 14 : 0, w = Math.min((L - m) / (b - a), (A - 6) / (d - c) * FOTO), h = w / FOTO; return { x: L * .5 - w * (a + b) / 2, y: A - 4 - h * d, w }; };
  function mostra(n, subito) {
    k = n; bot.forEach((b) => { const s = b.dataset.n === n; b.setAttribute('aria-checked', s); b.tabIndex = s ? 0 : -1; if (s) sez.style.setProperty('--c', b.style.getPropertyValue('--c')); }); const lab = $('label', form); lab.innerHTML = `Ti scriviamo quando si può ordinare <span class="scelto">${ART[n]}</span>.`; if (!cant) return;
    tw?.kill(); cant.seq = sequenza(n); cant.k = n; cant.hd = null; cant.fino = 0; cant._c = null; cant.scatti.k = n; cant.scatti.n = PEZZI[n]; cant.carica(); const mio = n; const o = { p: 0 }; cant.vai(ridotto || subito ? 1 : 0, true); cant.p = cant.meta; cant.ver = -1;
    if (!ridotto && !subito) cant.seq.pronta.then(() => { if (k === mio) tw = gsap.to(o, { p: 1, duration: 2.3, ease: 'none', delay: .1, onUpdate: () => cant.vai(o.p) }); });
  }
  bot.forEach((b, i) => { b.addEventListener('click', () => mostra(b.dataset.n)); b.addEventListener('keydown', (e) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const n = bot[(i + d + bot.length) % bot.length]; n.focus(); mostra(n.dataset.n); }); }); mostra('eiffel');
  quandoVicino(sez, () => { cant = new Cantiere($('canvas', v), 'eiffel', { inquadra }); cant.carica(); if (ridotto) mostra('eiffel', true); else new IntersectionObserver((x, io) => { if (x[0].isIntersecting) { io.disconnect(); mostra(k); } }, { threshold: .35 }).observe(v); }, '60% 0px');
  form.addEventListener('submit', (e) => { e.preventDefault(); const ok = posta.validity.valid && posta.value; posta.setAttribute('aria-invalid', !ok); detto.textContent = ok ? `Segnato: ${ART[k]}. È una prova, non parte nessuna email.` : 'Manca un indirizzo email scritto per bene.'; if (ok) tac('omino', .6); else posta.focus(); });
}

avvia([cima.pronta], { tetto: 7000 }).then(() => { cima.nasci(); ScrollTrigger.refresh(); setTimeout(anticipa, 1200); });
addEventListener('load', () => ScrollTrigger.refresh());
