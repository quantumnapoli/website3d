// Teatro Corvino, la regia: sipario, buio, cinque scene, intervallo, uscita. Il palco (palco.js) resta fermo e la pagina gli passa davanti.
import { gsap, ScrollTrigger, ridotto, telefono, dito, clamp, lerp, tratto, dolce, segui, ciclo, scorri, vaiA, trascina, quandoVicino, mentreVisibile, avvia, Sequenza } from './_shared/engine/film/index.js';
import { creaPalco } from './palco.js';
import { creaPosto } from './posto.js';

const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)], H = document.documentElement;
const lenis = scorri({ lerp: 0.12 }), palcoBox = $('.palco'), P = creaPalco($('#palco')), viva = P.q.ok; if (!viva) H.classList.remove('viva');
history.scrollRestoration = 'manual';

/* ---------- camera e misure ---------- */
const RT = P.RT, atti = $$('.scena-n'), Y = {}; let W, A, stretto, scena = [0.5, 0.45, 0.9], apertura = [0.5, 0.45, 0.9];
const orlo = (c) => c[1] + 0.452 * c[2];
function misura() {
  const r = palcoBox.getBoundingClientRect(); W = r.width || innerWidth; A = r.height || innerHeight; stretto = W <= 760 || W / A <= 21 / 20;
  if (stretto) { const alto = Math.min(W >= 700 ? 0.6 : 0.56, W / 0.47 / RT / A); scena = [0.5, 58 / A + alto / 2, alto]; const h = 0.765 / 0.683; apertura = [0.5, 0.752 - 0.393 * h, h]; }
  else { const largo = W / A / RT, alto = Math.min(largo, 1.12); scena = [0.5, Math.min(0.845 - 0.44 * alto, alto / 2), alto]; apertura = scena; }
  H.style.setProperty('--orlo', `${(orlo(scena) * A).toFixed(1)}px`); H.style.setProperty('--orlo0', `${((apertura[1] + 0.462 * apertura[2]) * A).toFixed(1)}px`); const c = apertura, pw = c[2] * A * RT; for (const [k, v] of [['px', c[0] * W - pw / 2], ['py', (c[1] - c[2] / 2) * A], ['pw', pw]]) H.style.setProperty('--' + k, v.toFixed(1) + 'px');
  H.style.setProperty('--dy', `${((stretto ? 0.36 : scena[1] + (0.545 - 0.5) * scena[2]) * 100).toFixed(1)}%`);
  H.style.setProperty('--dy1', `${((scena[1] + 0.045 * scena[2]) * 100).toFixed(1)}%`);
  $$('main > section').forEach((s) => { Y[s.id] = s.offsetTop; }); Y.fine = H.scrollHeight - innerHeight; dipingi(true);
}

/* ---------- il testo dipinto sul velluto ---------- */
const PAROLE = { cima: $('#cima .dipinto'), pausa: $('.pausa .dipinto'), uscita: $('#uscita .dipinto') }; let quale = '';
function dipingi(forza, nome = quale || 'cima') {
  if (!viva || (nome === quale && !forza)) return; quale = nome; const c = P.scritta, d = Math.min(devicePixelRatio || 1, 1.5); c.width = Math.round(W * d); c.height = Math.round(A * d); const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  const box = palcoBox.getBoundingClientRect(); for (const s of $$('span', PAROLE[nome])) { const r = s.getBoundingClientRect(), f = parseFloat(getComputedStyle(s).fontSize); x.font = `850 ultra-condensed ${f * d}px Anybody`; const m = x.measureText(s.textContent), k = Math.min(1.2, r.width / (m.width / d)); x.save(); x.translate((r.left - box.left + r.width / 2) * d, (r.top - box.top + r.height / 2 + f * 0.35) * d); x.scale(k, 1); x.fillText(s.textContent, 0, 0); x.restore(); }
  P.testo();
}

/* ---------- sipario: lo tira la mano ---------- */
const S = P.stato, st = { mano: 0, a: 0, preso: false, provato: false, sbircio: 0, buio: 0, pos: 0, meta: 0, verso: 1 }; let riga = $('#cima .riga');
const righe = $$('.riga'), rCima = $('#cima .riga'), rLuce = $('#luce .riga'), rPausa = $('.pausa'), rUscita = $('#uscita .riga');
const foto = (x, y, c = P.inq) => [(x / W - c[0]) * (W / A / RT) / c[2] + 0.5, (y / A - c[1]) / c[2] + 0.5];
let presa = null;
trascina($('#cima .presa'), {
  inizio: ({ x, y }) => { const [u, v] = foto(x, y); st.provato = st.preso = true; const lato = u < 0.4985 ? 0 : 1; presa = { lato, v: clamp(v, 0.25, 0.88), da: st.a, x0: x, bordo: P.bordi(clamp(v, 0.25, 0.88), Math.max(st.a, 0.05))[lato] }; P.tocca(u, lato ? 0.5 : -0.5); },
  muovi: ({ x, dx, tx, tasto }) => { if (tasto || !presa) return; const fuori = presa.lato ? tx : -tx, [u] = foto(x, 0); P.tocca(u, clamp(dx / 14, -1.5, 1.5));
    if (stretto) st.mano = clamp(presa.da + fuori / (W * 0.62)); else { const m = presa.bordo + (tx / W) * (W / A / RT) / P.inq[2]; st.mano = clamp(fuori <= 0 && presa.da < 0.05 ? Math.min(0.05, -fuori / 4000) : P.apertura(m, presa.v, presa.lato)); } },
  fine: ({ vx }) => { if (!presa) return; const via = (presa.lato ? vx : -vx) > 0.45; st.preso = false; if (st.mano > 0.3 || (via && st.mano > 0.06)) apri(); else { st.mano = 0; P.soffio(1); } presa = null; },
});
function apri() { st.provato = true; if (ridotto) { salta(); return; } st.preso = false; st.andando = true; gsap.to(st, { mano: 1, duration: lerp(2.3, 1, st.a), ease: 'power2.inOut', overwrite: true, onComplete: salta }); }
/** Aperto a mano: la pagina passa alla quota del palco aperto senza che si veda, cosi' scorrimento e sipario sono d'accordo. */
function salta() { st.andando = false; if (scrollY < Y.luce) { lenis ? lenis.scrollTo(Y.luce, { immediate: true, force: true }) : scrollTo({ top: Y.luce, behavior: 'instant' }); } st.mano = 0; st.a = Math.max(st.a, 1); }
$('.tira').addEventListener('click', apri);
addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || riga !== rCima || st.preso) return; const [u, v] = foto(e.clientX, e.clientY); if (v > 0.2 && v < 0.9 && u > 0.09 && u < 0.91) P.tocca(u, clamp(e.movementX / 26, -1, 1) * tratto(v, 0.2, 0.7)); }, { passive: true });

/* ---------- il seguipersona ---------- */
const CHI = [
  { x: 0.514, y: 0.7, r: 0.165, scena: 'piove', genere: 'prosa', t: 'Prosa, dal 12 ottobre' }, { x: 0.318, y: 0.69, r: 0.175, scena: 'mare', genere: 'bambini', t: 'Per bambini, 14 e 15 febbraio' }, { x: 0.405, y: 0.4, r: 0.17, scena: 'fili', genere: 'danza', t: 'Danza, dal 20 marzo' },
  { x: 0.632, y: 0.42, r: 0.16, scena: 'bosco', genere: 'bambini', t: 'Per bambini, 8 e 9 novembre' }, { x: 0.678, y: 0.775, r: 0.165, scena: 'qualcuno', genere: 'prosa', t: 'Prosa, dal 17 gennaio' }];
const L = { x: 0.62, y: 0.55, r: 0.15, vx: 0, vy: 0, mx: 0.62, my: 0.55, suo: false, giro: -1, attesa: 1.1, fermo: 9 }; let trovato = null; if (ridotto) L.attesa = 0;
const titolo = $('.trovato h2'), chi = $('.trovato .chi'), generi = $$('[data-genere]'); if (viva) titolo.textContent = 'Cerca con la luce.';
const punta = (e) => { if (riga !== rLuce) return; const [u, v] = foto(e.clientX, e.clientY); L.mx = clamp(u, 0.1, 0.9); L.my = clamp(v, 0.22, 0.92); L.suo = true; L.fermo = 0; };
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !e.target.closest?.('.trovato, .fianco, .testa')) punta(e); }, { passive: true });
trascina($('#luce .presa'), { inizio: ({ e }) => punta(e), muovi: ({ e, tasto }) => { if (!tasto) punta(e); } });
const verso = (i) => { const c = CHI[i]; L.mx = c.x; L.my = c.y; L.giro = i; };
generi.forEach((b) => b.addEventListener('click', () => { const di = CHI.map((c, i) => i).filter((i) => CHI[i].genere === b.dataset.genere), k = di.indexOf(CHI.indexOf(trovato)); L.suo = true; L.fermo = 0; verso(di[(k + 1) % di.length]); }));
function luce(dt) {
  if (!L.suo && riga === rLuce) { L.attesa -= dt; if (L.attesa < 0) { verso((L.giro + 1) % CHI.length); L.attesa = ridotto ? 1e9 : 3.4; } } else if (L.suo) { L.fermo += dt; if (L.fermo > 14) { L.suo = false; L.attesa = 0; } }
  let mx = L.mx, my = L.my; let m = null, d = 0.13; for (const c of CHI) { const e = Math.hypot((mx - c.x) * RT, my - c.y); if (e < d) { d = e; m = c; } }
  if (ridotto) { L.x = mx; L.y = my; } else for (let k = 0, n = Math.ceil(dt / 0.01); k < n; k++) { const h = dt / n, F = L.suo ? 95 : 16, D = L.suo ? 15 : 7; L.vx += ((mx - L.x) * F - L.vx * D) * h; L.vy += ((my - L.y) * F - L.vy * D) * h; L.x += L.vx * h; L.y += L.vy * h; }
  L.r = segui(L.r, m ? m.r : 0.14, 6, dt);
  if (riga === rLuce && Math.hypot((L.x - L.mx) * RT, L.y - L.my) < 0.07 && m !== trovato) { trovato = m; cambia(m); }
}
function cambia(c) {
  const nuovo = c ? $(`#${c.scena} h2`).textContent : 'Cerca con la luce.'; generi.forEach((b) => b.setAttribute('aria-pressed', !!c && c.genere === b.dataset.genere));
  const metti = () => { titolo.textContent = nuovo; chi.hidden = !c; if (c) { chi.firstElementChild.textContent = 'Fammi vedere'; chi.firstElementChild.href = '#' + c.scena; chi.lastElementChild.textContent = c.t; } };
  if (ridotto) return metti(); gsap.killTweensOf([titolo, chi]); gsap.timeline().to([titolo, chi], { yPercent: 0, y: 26, opacity: 0, duration: 0.16, ease: 'power2.in', onComplete: metti }).fromTo([titolo, chi], { y: 40, opacity: 1, clipPath: 'inset(0 0 100% 0)' }, { y: 0, clipPath: 'inset(-10% -5% -20% 0)', duration: 0.5, ease: 'expo.out', stagger: 0.05 });
}

/* ---------- la serata, legata allo scorrimento ---------- */
const FERMA = 0.8; let fermoDa = 0, yPrima = 0, coperto = false;
function serata(dt, t) {
  const y = scrollY, h = innerHeight; if (Math.abs(y - yPrima) > 0.5) { st.verso = y > yPrima ? 1 : -1; fermoDa = 0; } else fermoDa += dt; yPrima = y;
  // coperto dalle sezioni piene: si spegne tutto
  const c = y > Y.foyer + 4 && y < Y.uscita - h - 4; if (c !== coperto) { coperto = c; P.q.spento = c; palcoBox.style.visibility = c ? 'hidden' : ''; if (!c) P.q.sporco = true; } if (c) { mostra(null); return; }
  const uscita = y > Y.foyer + 2;
  let ap, casa = 1, amb = 0.03, riv = 0, faroW = 0, cam = 1, r = null; P.inq = scena;
  if (uscita) { ap = 1 - tratto(y, Y.uscita - 0.1 * h, Y.uscita + 0.85 * h); riv = 2; casa = lerp(0.95, 0.74, 1 - ap); S.pos = -1; r = ap < 0.93 ? rUscita : null; if (ap < 0.9) dipingi(false, 'uscita'); }
  else {
    const aScroll = tratto(y, 0.05 * h, Y.luce - 0.2 * h);
    if (!st.provato && y < 4 && !ridotto) { st.sbircio += dt; const k = (st.sbircio - 1.8) % 6; st.sb = k > 0 && k < 2.6 ? 0.15 * Math.sin(Math.PI * dolce(k / 2.6)) : 0; if (k > 0 && k < 0.05) P.soffio(1.4); } else st.sb = 0;
    const meta = Math.max(aScroll, st.mano, st.sb || 0); st.a = ridotto ? Math.round(meta) : segui(st.a, meta, st.preso || st.andando ? 22 : 7, dt); if (Math.abs(st.a - meta) < 0.0006) st.a = meta;
    // chiusura per l'intervallo
    const chiude = tratto(y, Y.fili + 0.75 * h, Y.foyer - 1.15 * h); ap = y > Y.fili + 0.7 * h ? 1 - chiude : st.a; if (y > Y.luce) dipingi(false, 'pausa'); else dipingi(false, 'cima');
    cam = dolce(tratto(st.a, 0.08, 0.95));
    // le luci di sala calano di colpo, in due tempi, quando il palco e' aperto
    const spegne = y > Y.luce - 0.12 * h && st.a > 0.9; st.buio = ridotto ? +spegne : clamp(st.buio + (spegne ? dt / 1.1 : -dt / 0.5)); const b = st.buio, giu = b < 0.18 ? b / 0.18 * 0.45 : b < 0.5 ? 0.45 : 0.45 + 0.55 * tratto(b, 0.5, 0.62);
    amb = lerp(0.92, 0.028, giu); casa = lerp(1, 0.13, giu); faroW = tratto(b, 0.72, 0.8);
    // dal cerchio di luce alla prima scena
    const k = tratto(y, Y.luce + 1 * h, Y.piove - 0.08 * h); if (k > 0) { L.mx = lerp(L.mx, CHI[0].x, Math.min(1, k * 6)); L.my = lerp(L.my, CHI[0].y, Math.min(1, k * 6)); L.suo = false; L.attesa = 1; riv = tratto(k, 0.16, 0.34) + tratto(k, 0.8, 0.9); faroW *= 1 - tratto(k, 0.9, 1); const g = tratto(k, 0.4, 1); if (g > 0) L.r = lerp(0.165, 1.75, g * g); casa = lerp(casa, 0.62, tratto(k, 0.75, 1)); }
    // scene
    let p = 0; atti.forEach((s, i) => { const top = Y[s.id], alta = s.offsetHeight / h; if (i < 4 && y >= top) p = i + tratto((y - top) / h, FERMA, alta); if (i === 4 && y >= top) p = 4; });
    // un cambio lasciato a meta' lo finiscono i macchinisti
    const f = p % 1; if (fermoDa > 0.5 && f > 0.02 && f < 0.98) p = st.verso > 0 ? (f > 0.14 ? Math.ceil(p) : Math.floor(p)) : f < 0.86 ? Math.floor(p) : Math.ceil(p);
    if (Math.abs(p - st.pos) > 1.3 || ridotto) st.pos = Math.round(p); else { const v = clamp((p - st.pos) * 5, -0.62, 0.62); st.pos = Math.abs(p - st.pos) < 0.0008 ? p : st.pos + v * dt; }
    if (riv < 2 && y < Y.piove) st.pos = 0; S.pos = st.pos; if (riv >= 2) casa = st.casa = segui(st.casa ?? casa, P.casaScena(), 3, dt); else st.casa = casa; if (y > Y.fili + 0.7 * h) casa = lerp(casa, 0.9, chiude);
    if (y < Y.luce - 0.12 * h || st.a < 0.9) r = st.a < 0.86 ? rCima : null; else if (y > Y.fili + 0.72 * h) r = ap < 0.45 ? rPausa : null; else if (riv >= 1.6) { const i = Math.round(st.pos); r = Math.abs(st.pos - i) < 0.12 ? $('.riga', atti[i]) : null; } else if (k < 0.1) r = b > 0.7 ? rLuce : null;
  }
  luce(dt);
  if (uscita) cam = 1 - dolce(1 - ap); P.inq = stretto ? scena.map((v, i) => lerp(apertura[i], v, cam)) : scena; if (stretto && riv < 2 && faroW > 0 && !uscita) { const via = clamp((L.x - 0.5) * 0.75, -0.13, 0.13) * scena[2] * RT * A / W * (1 - riv / 2) * (L.r < 0.3 ? 1 : 0); st.pan = segui(st.pan || 0, via, 4, dt); } else st.pan = segui(st.pan || 0, 0, 5, dt); if (stretto && Math.abs(st.pan) > 1e-4) P.inq = [P.inq[0] - st.pan, P.inq[1], P.inq[2]];
  Object.assign(S, { apre: ap, casa, amb, riv, faro: [L.x, L.y, L.r, faroW], dip: 1, dipInq: quale === 'pausa' ? scena : apertura }); P.passo(dt, t); mostra(r);
}
function mostra(r) { if (r === riga) return; riga?.classList.remove('qui'); r?.classList.add('qui'); riga = r; }

/* ---------- testata: chiara sul palco in ombra; dal foyer in poi torna solo risalendo, su una fascia di notte ---------- */
const testa = $('.testa');
let yT = 0; function testata() { const y = scrollY, dentro = viva && y > Y.foyer + 30 && y < Y.uscita, aperto = H.classList.contains('menu'); testa.classList.toggle('senza-nome', viva && riga === rCima && y < Y.foyer && !aperto); testa.classList.toggle('fascia', dentro && !aperto); if (Math.abs(y - yT) > 8) { testa.classList.toggle('via', y > yT && y > Y.foyer && y < Y.uscita && !aperto); yT = y; } }
const apriMenu = $('.apri'); const menu = (si) => { H.classList.toggle('menu', si); apriMenu.setAttribute('aria-expanded', si); apriMenu.textContent = si ? 'Chiudi' : 'Menu'; }; apriMenu.addEventListener('click', () => menu(!H.classList.contains('menu'))); $$('.testa a').forEach((a) => a.addEventListener('click', () => menu(false))); addEventListener('keydown', (e) => { if (e.key === 'Escape' && H.classList.contains('menu')) { menu(false); apriMenu.focus(); } });

/* ---------- foyer: le luci calano due volte ---------- */
{ const f = $('#foyer img'); if (!ridotto) new IntersectionObserver((v, o) => { if (v[0].isIntersecting) { o.disconnect(); setTimeout(() => f.classList.add('cala'), 500); } }, { threshold: 0.6 }).observe($('.consigli p:last-child')); }

/* ---------- cartellone: ogni titolo riempie la riga cambiando larghezza alle lettere ---------- */
const voci = $$('.manifesto li');
function manifesto() {
  const largo = $('.manifesto').clientWidth, bordo = parseFloat(getComputedStyle($('.manifesto button')).paddingLeft), utile = largo - bordo * 2, tetto = stretto ? largo * 0.19 : Math.min(innerHeight * 0.165, largo * 0.11); const m = document.createElement('span'); m.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font-family:Anybody;font-weight:800;letter-spacing:-.008em;font-size:100px;line-height:1'; document.body.append(m);
  for (const li of voci) { const b = $('button', li); m.textContent = b.textContent; const w = (k) => { m.style.fontStretch = k + '%'; return m.offsetWidth / 100; }; let c = tetto, a = 60, z = 150; if (w(60) * c > utile) { c = utile / w(60); a = z = 60; } else if (w(150) * c < utile) { c = Math.min(utile / w(150), tetto * 1.5); a = z = 150; } else for (let i = 0; i < 12; i++) { const k = (a + z) / 2; if (w(k) * c > utile) z = k; else a = k; } b.style.setProperty('--largo', a.toFixed(1) + '%'); b.style.setProperty('--corpo', c.toFixed(1) + 'px'); }
  m.remove();
}
const apriVoce = (li, si) => { voci.forEach((l) => { const v = l === li && si; l.classList.toggle('aperta', v); $('button', l).setAttribute('aria-expanded', v); }); };
voci.forEach((li) => $('button', li).addEventListener('click', () => { apriVoce(li, !li.classList.contains('aperta')); setTimeout(() => { misura(); ScrollTrigger.refresh(); }, 620); }));
new IntersectionObserver((v, o) => { if (v[0].isIntersecting) { o.disconnect(); if (!$('.manifesto .aperta')) apriVoce(voci[0], true); setTimeout(misura, 620); } }, { threshold: 0.35 }).observe($('.manifesto'));

/* ---------- modulo ---------- */
const DATE = { piove: ['12 ottobre', '13 ottobre', '14 ottobre'], bosco: ['8 novembre', '9 novembre'], qualcuno: ['17 gennaio', '18 gennaio', '19 gennaio'], mare: ['14 febbraio', '15 febbraio'], fili: ['20 marzo', '21 marzo', '22 marzo'], tutti: ['con l’abbonamento'] };
const TINTE = { piove: ['#f08a24', '#1c1040'], bosco: ['#a9a2ec', '#150f4d'], qualcuno: ['#efe6d3', '#14100d'], mare: ['#f4766a', '#062c33'], fili: ['#c4120d', '#fff3e4'], tutti: ['#1b2bd0', '#ffffff'] };
const form = $('form'), F = form.elements, bigl = $('#biglietti'), esito = $('#esito');
function spettacolo(k) { F.spettacolo.value = k; F.data.innerHTML = DATE[k].map((d) => `<option>${d}</option>`).join(''); $('.giorno').textContent = k === 'tutti' ? '' : /^8/.test(DATE[k][0]) ? 'l’' : 'il'; bigl.style.setProperty('--fondo', TINTE[k][0]); bigl.style.setProperty('--inchiostro', TINTE[k][1]); larghi(); ribalta(k); }
/** I menu a tendina larghi quanto la parola scelta, anche dove field-sizing non c'e'. */
function larghi() { if (CSS.supports?.('field-sizing', 'content')) return; const m = document.createElement('span'); m.style.cssText = 'position:absolute;visibility:hidden;white-space:pre'; $('.detto').append(m); $$('.detto select').forEach((s) => { m.textContent = s.selectedOptions[0]?.textContent || ''; s.style.width = `min(100%, calc(${m.offsetWidth + 2}px + .62em))`; }); m.remove(); }
/** Sopra la frase il sipario si chiude, la scena cambia, il sipario si riapre. */
const QUADRI = { piove: 's1', bosco: 's2', qualcuno: 's3', mare: 's4', fili: 's5', tutti: 'compagnia' }, rib = $('.ribalta'); let inScena = 'piove';
function ribalta(k) { if (k === inScena) return; inScena = k; const i = $('img', rib), n = new Image(); n.src = `media/${QUADRI[k]}${telefono ? '-p' : ''}.webp`; const chiuso = new Promise((r) => setTimeout(r, ridotto ? 0 : 380)); if (!ridotto) rib.classList.add('cambio'); Promise.all([chiuso, n.decode().catch(() => {})]).then(() => { if (k === inScena) i.src = n.src; requestAnimationFrame(() => rib.classList.remove('cambio')); }); }
spettacolo('piove'); F.spettacolo.addEventListener('change', () => spettacolo(F.spettacolo.value)); F.data.addEventListener('change', () => { $('.giorno').textContent = /^8 /.test(F.data.value) ? 'l’' : F.spettacolo.value === 'tutti' ? '' : 'il'; larghi(); }); form.addEventListener('change', larghi); $$('[data-prendi]').forEach((a) => a.addEventListener('click', () => spettacolo(a.dataset.prendi)));
form.addEventListener('submit', (e) => { e.preventDefault(); const ok = F.email.validity.valid; F.email.setAttribute('aria-invalid', !ok); if (!ok) { esito.textContent = F.email.value ? 'Manca qualcosa nell’indirizzo. Controllalo, per favore.' : 'Scrivi un indirizzo, così sappiamo a chi rispondere.'; F.email.focus(); return; } esito.textContent = 'Fatto, per finta: questo modulo è una prova e non ha inviato niente.'; });

/* ---------- la poltrona ---------- */
const accendiVista = creaPosto($('#posto'), { scelto: (z, d) => { F.posto.selectedIndex = z; larghi(); } }); quandoVicino($('#posto'), () => accendiVista(), '100% 0px');

/* ---------- dietro le quinte: i fondali salgono ---------- */
const fond = [$('.funi'), $('.specchio')], quote = [0, 0]; function quinte(dt) { if (!viva || ridotto && 0) return; const s = $('#dietro'), y = scrollY, h = innerHeight; if (y < Y.dietro - h || y > Y.abbonamento + h) return; const k = (y - Y.dietro) / h; [[0.35, 1.15], [1.5, 2.3]].forEach(([a, b], i) => { let m = tratto(k, a, b); m = ridotto ? Math.round(m) : m * m * (3 - 2 * m); quote[i] = ridotto ? m : segui(quote[i], m, 9, dt); if (Math.abs(m - quote[i]) < 2e-4) quote[i] = m; fond[i].style.transform = `translate3d(0,${(-quote[i] * 101).toFixed(2)}%,0)`; fond[i].style.visibility = quote[i] > 0.999 ? 'hidden' : ''; }); }

/* ---------- l'abbonamento: se non la prendi tu, si posa il corvo ---------- */
quandoVicino($('#abbonamento'), () => {
  const tela = $('#corvo'), b = $('.mia'), stato = $('.stato'); const libera = stato.textContent, presa = 'Presa. Da ottobre a marzo è tua, il corvo si cerca un altro posto.'; if (ridotto) { let tua = false; b.addEventListener('click', () => { tua = !tua; stato.textContent = tua ? presa : libera; b.textContent = tua ? 'Lasciala libera' : 'È mia'; }); return; }
  const seq = new Sequenza('media/corvo', { canvas: tela, adatta: 'cover', fuoco: stretto ? [0.5, 1] : [0.5, 0.6] }); let p = 0, meta = 0, visibile = false, attesa = 2.2, tua = false; const frasi = [libera, 'Occupata. Il corvo ha preso il posto e non si sposta da solo.', presa];
  const di = (k, t) => { if (stato.textContent !== frasi[k]) stato.textContent = frasi[k]; b.textContent = t; };
  b.addEventListener('click', () => { tua = !tua; if (tua) { meta = 0; di(2, 'Lasciala libera'); } else { attesa = 1; di(0, 'È mia'); } }); mentreVisibile($('.tua'), { entra: () => { visibile = true; }, esce: () => { visibile = false; } });
  ciclo((dt) => { if (!visibile || !seq.n) return; if (!tua && meta === 0) { attesa -= dt; if (attesa < 0) { meta = 1; } } const v = meta > p ? dt / 5 : -dt / 1.5; p = clamp(p + (Math.abs(meta - p) < Math.abs(v) ? meta - p : v)); if (!tua && p > 0.46 && meta === 1) di(1, 'Mandalo via, è mia'); seq.vai(p, true); });
}, '100% 0px');

/* ---------- avvio ---------- */
let pronto = false; function tutto() { misura(); manifesto(); misura(); larghi(); }
misura(); P.inq = apertura; ciclo((dt, t) => { if (viva && pronto) serata(dt, t); testata(); quinte(dt); });
new ResizeObserver(() => { clearTimeout(tutto.t); tutto.t = setTimeout(tutto, 120); }).observe(document.body); addEventListener('resize', () => { clearTimeout(tutto.t); tutto.t = setTimeout(tutto, 120); });
P.q.pronta.then(async () => { await document.fonts.load('850 100px Anybody').catch(() => {}); pronto = true; tutto(); serata(0.001, 0); requestAnimationFrame(() => requestAnimationFrame(() => { palcoBox.classList.add('acceso'); setTimeout(P.carica, 300); })); });
avvia([viva ? P.q.pronta : 0], { tetto: 5000 }).then(tutto); if (location.hash && $(location.hash)) setTimeout(() => vaiA($(location.hash), { durata: 0.1 }), 60);
