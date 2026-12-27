import { gsap, ScrollTrigger, reducedMotion, clamp, lerp, span, ease, smoothScroll } from './_shared/engine/flat/index.js';
import { Luce, lin, kelvin } from './luce.js';
import { SOSPENSIONI, TAVOLO, STANZE, PEZZI } from './dati.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const html = document.documentElement, D = 1500; // distanza di chi guarda dal muro
if (reducedMotion) html.classList.add('fermo');
const lenis = smoothScroll();
let W = innerWidth, H = innerHeight, vert = W < H && W <= 900, dpr = 1;
const dprMax = () => Math.min(devicePixelRatio || 1, vert ? 1.75 : 1.5);
dpr = dprMax();

/* ---------- la luce ---------- */
let luce = null;
try { luce = new Luce(); } catch (e) { html.classList.add('senza-gl'); }
const pronta = luce ? Promise.all([luce.prepara(), document.fonts.load('600 100px Sen')]).then(() => luce.scritta('Lucemorbida', 'Sen')).catch(() => { html.classList.add('senza-gl'); luce = null; }) : Promise.resolve();

// ogni scena si ridisegna solo se si vede e se e' cambiata qualcosa
const scene = [];
function scena(el, disegna) { const s = { el, disegna, vista: false, sporca: true, sempre: false }; new IntersectionObserver((v) => { s.vista = v[0].isIntersecting; s.sporca = true; }, { rootMargin: '60px' }).observe(el); scene.push(s); return s; }

/* ---------- apertura e stanza ---------- */
const CAVI = ['#b9b45c', '#efece2', '#d2a96c', '#99602f'].map(lin);
const pose = () => vert
  ? [{ x: .215, y: .015, h: .46 }, { x: .56, y: -.085, h: .36 }, { x: .99, y: -.10, h: .39 }, { x: .795, y: .05, h: .43 }]
  : [{ x: .145, y: -.03, h: .60 }, { x: .35, y: -.08, h: .50 }, { x: .60, y: -.05, h: .585 }, { x: .80, y: -.10, h: .50 }];
const ordine = [1, 2, 0, 3]; // chi sta dietro si disegna prima
const lampade = [0, 1, 2, 3].map((i) => ({ i, a: 0, v: 0, on: 0, acc: false, px: 0, py: 0, h: 0 }));
const stato = { p: 0, int: .7, k: 2700, muro: lin('#a92a50'), amb: 1, x: 905, y: 330, toccata: false, tirata: false, on: 0, sx: 905, sy: 330 };
const palco = $('#palco'), presenta = $('#presenta'), prova = $('#prova'), presa = $('#presa');
const corde = [0, 1, 2, 3].map((i) => {
  const b = document.createElement('button'); b.className = 'corda'; b.innerHTML = `<i></i><img src="media/pomello.webp" width="55" height="25" alt=""><span class="sr">Cordicella della lampada ${SOSPENSIONI[i].nome}: accendi o spegni</span>`; $('#corde').append(b);
  const c = { b, i, tiro: 0 }; let y0 = null, fatto = false;
  b.addEventListener('pointerdown', (e) => { y0 = e.clientY; fatto = false; b.setPointerCapture(e.pointerId); });
  b.addEventListener('pointermove', (e) => { if (y0 === null) return; c.tiro = clamp(e.clientY - y0, 0, 46); if (c.tiro > 26 && !fatto) { fatto = true; tira(i); } });
  const su = () => { if (y0 === null) return; y0 = null; gsap.to(c, { tiro: 0, duration: .9, ease: 'elastic.out(1.1,.32)' }); };
  b.addEventListener('pointerup', su); b.addEventListener('pointercancel', su);
  b.addEventListener('click', () => { if (fatto) { fatto = false; return; } gsap.timeline().to(c, { tiro: 30, duration: .14, ease: 'power2.in' }).add(() => tira(i)).to(c, { tiro: 0, duration: .9, ease: 'elastic.out(1.1,.32)' }); });
  return c;
});
function tira(i, v) {
  const l = lampade[i], inStanza = stato.p > .5 || reducedMotion;
  if (i === 0 && inStanza) { stato.tirata = true; accendiStanza(v ?? !stato.acc); return; }
  l.acc = v ?? !l.acc; l.v += .35 * (i % 2 ? 1 : -1); gsap.to(l, { on: l.acc ? 1 : 0, duration: l.acc ? .5 : .25, ease: 'power2.out', overwrite: true });
}
function accendiStanza(v) {
  stato.acc = v; lampade[0].v += .25; gsap.to(stato, { on: v ? 1 : 0, duration: reducedMotion ? 0 : v ? .7 : .3, ease: 'power2.out', overwrite: 'auto', onUpdate: sporcaStanza });
  corde[0].b.classList.toggle('guida', !v && !stato.tirata);
  $('#titolo-prova').textContent = v ? 'Ora spostala' : 'Tira la cordicella'; racconta();
}
const eroeS = { sporca: true };
function sporcaStanza() { eroeS.sporca = true; if (fermaS) fermaS.sporca = true; }
let fermaS = null;

/** Quanta stanza si vede: x, y in alto a sinistra e unita' di stanza per ogni pixel. */
function vistaStanza(w, h, pan) {
  if (vert) { const k = 850 / w; const alto = h - pan; return { x: 672, y: 948 - alto * k, k }; }
  const k = Math.max(820 / h, 1050 / w); return { x: Math.max(1545 - w * k, -200 + 0) , y: 938 - h * k, k };
}
const pannello = () => vert ? $('.comandi').offsetHeight || 350 : 0;
let altPan = 350;

function luceDa(px, py, z, oc) { const f = (D - z) / D; return [oc[0] + (px - oc[0]) * f, oc[1] + (py - oc[1]) * f, z]; }

function disegnaEroe(tela, w, h, p, fermo) {
  const st = vistaStanza(w, h, altPan), giu = fermo ? 1 : ease(span(p, .07, .47)), salto = 1500 * (vert ? 1.35 : 1);
  const v = { x: st.x, y: st.y - salto * (1 - giu), k: st.k }, k = v.k, oc = [v.x + w * k / 2, v.y + h * k / 2, D];
  const ps = pose(), zL = 235, inStanza = giu > .5, luci = [], lam = [];
  const eS = ease(span(p, .16, .48)), q = fermo ? 1 : eS;
  // la gialla va dalla sua posa d'apertura alla stanza
  const hs = vert ? 300 : 310;
  for (const i of ordine) {
    const l = lampade[i], o = ps[i]; if (fermo && i) continue;
    let x = v.x + o.x * w * k, y = v.y + o.y * h * k, hh = o.h * h * k * (!vert && h < 700 ? .9 : 1), on = l.on;
    if (i === 0) { x = lerp(x, stato.sx, q); y = lerp(y, stato.sy - hs, q); hh = lerp(hh, hs, q); on = lerp(l.on, 0, ease(span(p, .3, .46))) ; if (p > .46 || fermo) on = stato.on * (.35 + .65 * stato.int); }
    else { const su = ease(span(p, .06 + .035 * i, .30 + .035 * i)); y -= su * h * k * 1.05; if (su >= 1) continue; }
    const a = l.a, L = 900 + hh * .95, bx = x - Math.sin(a) * L, by = y - 900 + Math.cos(a) * L;
    l.px = (bx - v.x) / k; l.py = (by - v.y) / k; l.hp = hh / k; l.vis = true;
    const S = luceDa(bx, by - hh * .06, zL, oc);
    const forza = i === 0 && (p > .46 || fermo) ? stato.on * lerp(.5, 5.6, stato.int) : on * 1.75;
    luci.push({ x: S[0], y: S[1], z: zL, r: 20, c: kelvin(i === 0 ? lerp(2700, stato.k, span(p, .3, .5) || (fermo ? 1 : 0)) : 2700), i: forza, d: [-Math.sin(a), Math.cos(a), -.10], cono: i ? .40 : lerp(.40, .10, giu) });
    lam.push({ x, y, h: hh, a, cella: i, luce: luci.length - 1, on, cavo: CAVI[i] });
  }
  // il giorno gira: la finestra passa da sinistra a destra mentre si scorre
  const g = fermo ? .55 : p, sole = [oc[0] + lerp(-1050, 700, g), oc[1] - lerp(420, 620, g), 950];
  const sera = lerp(1, .64, ease(span(p, .28, .5))), buio = lerp(1, .80, stato.on * span(p, .4, .5));
  const f = sera * buio * stato.amb;
  luce.disegna(tela, { ...v, occhio: oc, occhioS: [750, 480, D], zL, muro: stato.muro, amb: [.72 * f, .70 * f, .78 * f], sole, soleC: [.62 * f, .58 * f, .52 * f], luci, lampade: lam,
    nome: !fermo && p < .085 ? nomeR(v, w, h, st, salto) : null, nomeA: 1 - span(p, .02, .08), ogg: giu > .25 ? { t: 'ogg', r: [680, 300, 820, 620], z: [50, 185] } : null, piano: 1, pavY: 820 }, dpr);
  return { v, k };
}
function nomeR(v, w, h, st, salto) { // il nome sta fermo sul muro: posizione calcolata sulla vista d'apertura
  const k = st.k, y0 = st.y - salto, l = w * (vert ? .955 : .945) * k, a = l * 460 / 2048, x = st.x + (w * k - l) / 2;
  return [x, y0 + h * k * (vert ? .605 : 0) + (vert ? 0 : (h - presenta.offsetHeight - 22) * k - a * .845), l, a];
}

function aggiornaEroe(t, dt) {
  const p = stato.p, vel = lenis ? clamp(lenis.velocity || 0, -60, 60) : 0;
  for (const l of lampade) { // pendolo: gravita', attrito, un filo d'aria e la spinta dello scorrimento
    const f = Math.min(dt, .033); l.v += (-7.2 * l.a - .62 * l.v + Math.sin(t * .8 + l.i * 1.9) * .055 - vel * .010 * (l.i % 2 ? 1 : -1) * (l.i ? 1 : 1 - .6 * span(p, .3, .5))) * f; l.v = clamp(l.v, -.5, .5); l.a = clamp(l.a + l.v * f, -.13, .13);
  }
  // se il visitatore non tocca niente, la luce attraversa la stanza con lo scorrimento
  if (!stato.toccata) { const s = span(p, .66, 1); stato.x = lerp(vert ? 880 : 850, vert ? 1300 : 1255, ease(s)); stato.y = lerp(400, 330, Math.sin(s * Math.PI)); }
  if (p > .70 && !stato.acc && !stato.tirata) { stato.tirata = true; gsap.timeline().to(corde[0], { tiro: 30, duration: .16 }).add(() => accendiStanza(true)).to(corde[0], { tiro: 0, duration: .9, ease: 'elastic.out(1.1,.32)' }); }
  if (p < .44 && stato.acc && !stato.toccata) { stato.acc = false; stato.on = 0; stato.tirata = false; }
  const dx = stato.x - stato.sx; stato.sx += dx * Math.min(1, dt * 9); stato.sy += (stato.y - stato.sy) * Math.min(1, dt * 9); if (stato.trascina) lampade[0].v += clamp(dx * .012, -.6, .6) * dt * 6;
  disegnaEroe($('#tela'), W, H, p, false); posaComandi(p, corde);
}
function posaComandi(p, cc) {
  const aperti = clamp(1 - span(p, .02, .07)); presenta.style.opacity = aperti; presenta.style.transform = `translateY(${(1 - aperti) * 60}px)`; presenta.style.visibility = aperti ? 'visible' : 'hidden';
  const s = span(p, .45, .54), si = p > .45; prova.classList.toggle('si', si); prova.inert = !(p > .5);
  $('.comandi').style.transform = `translateY(${(1 - ease(s)) * 125}%)`;
  cc.forEach((c, i) => { const l = lampade[i], vis = i ? p < .12 && !(vert && i < 3) : (p < .3 || p > .47); c.b.style.visibility = vis ? 'visible' : 'hidden'; if (!vis) return;
    const hc = i || p < .3 ? (vert ? 62 : 74) : 92, off = i || p < .3 ? .10 : .13; c.b.style.height = hc + 'px';
    c.b.style.transform = `translate(${l.px + l.hp * off}px,${l.py - 2 + c.tiro}px) rotate(${l.a * .5}rad)`; });
  corde[0].b.classList.toggle('guida', p > .5 && !stato.acc && !stato.tirata); posaPresa();
}
function posaPresa() { const l = lampade[0], w = l.hp * .56; presa.style.width = w + 'px'; presa.style.height = l.hp * .96 + 'px'; presa.style.transform = `translate(${l.px - w / 2}px,${l.py - l.hp * .94}px)`; presa.classList.toggle('mostra', !!stato.acc && !stato.toccata); }

// trascinare la lampada: mouse, dito, frecce
let pr = null; const scala = () => vistaStanza(W, H, altPan).k;
const limiti = () => { const v = vistaStanza(W, H, altPan); return [vert ? 740 : Math.max(620, v.x + 640 * v.k), vert ? 1440 : 1450, Math.max(190, v.y + (vert ? 190 : 120)), 610]; };
function sposta(x, y) { const [a, b, c, d] = limiti(); stato.toccata = true; stato.x = clamp(x, a, b); stato.y = clamp(y, c, d); racconta(); sporcaStanza(); if (reducedMotion) { stato.sx = stato.x; stato.sy = stato.y; } }
presa.addEventListener('pointerdown', (e) => { pr = { x: e.clientX, y: e.clientY, sx: stato.x, sy: stato.y, m: 0 }; presa.setPointerCapture(e.pointerId); stato.trascina = true; });
presa.addEventListener('pointermove', (e) => { if (!pr) return; const dx = e.clientX - pr.x, dy = e.clientY - pr.y; pr.m = Math.max(pr.m, Math.hypot(dx, dy)); if (pr.m > 4) { if (!stato.acc) { stato.tirata = true; accendiStanza(true); } sposta(pr.sx + dx * scala(), pr.sy + dy * scala()); } });
const lascia = () => { pr = null; stato.trascina = false; }; presa.addEventListener('pointerup', lascia); presa.addEventListener('pointercancel', lascia);
presa.addEventListener('keydown', (e) => { const f = { ArrowLeft: [-30, 0], ArrowRight: [30, 0], ArrowUp: [0, -25], ArrowDown: [0, 25] }[e.key]; if (f) { e.preventDefault(); sposta(stato.x + f[0], stato.y + f[1]); } if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); stato.tirata = true; accendiStanza(!stato.acc); } });
const nomeCalore = (k) => k < 2500 ? 'molto calda, quasi da candela' : k < 3100 ? 'calda, da sera' : k < 3800 ? 'chiara ma ancora calda' : k < 4500 ? 'neutra, da lavoro' : 'fredda, come di giorno';
function racconta() {
  if (!stato.acc) { $('#consiglio').textContent = 'Poi trascina la lampada: la luce e le ombre si spostano con lei.'; return; }
  const lm = Math.round((150 + stato.int * 950) / 50) * 50, a = stato.y > 500 ? 'Bassa: luce raccolta.' : stato.y < 330 ? 'Alta: illumina tutto intorno.' : 'Altezza media: ombre lunghe.';
  $('#consiglio').textContent = `Circa ${lm} lumen, luce ${nomeCalore(stato.k)}. ${a}`;
}
$('#r-int').addEventListener('input', (e) => { stato.int = e.target.value / 100; $('#o-int').textContent = e.target.value + '%'; if (!stato.acc) { stato.tirata = true; accendiStanza(true); } racconta(); sporcaStanza(); });
$('#r-cal').addEventListener('input', (e) => { stato.k = +e.target.value; $('#o-cal').textContent = e.target.value + ' K'; if (!stato.acc) { stato.tirata = true; accendiStanza(true); } racconta(); sporcaStanza(); });
$$('[name=muro]').forEach((r) => r.addEventListener('change', () => { const a = [...stato.muro], b = lin(r.value), o = { t: 0 }; gsap.to(o, { t: 1, duration: reducedMotion ? 0 : .7, onUpdate() { stato.muro = a.map((v, i) => lerp(v, b[i], o.t)); sporcaStanza(); } }); }));

/* ---------- sospensioni ---------- */
const pile = $('#pile');
SOSPENSIONI.forEach((s, i) => {
  const a = document.createElement('article'); a.className = 'foglio'; a.style.cssText = `--f:${s.fondo};--i:${s.inchiostro};z-index:${i}`;
  a.innerHTML = `<div class="fascio"></div><div class="pende"><i style="background:${s.cavoC}"></i><img src="media/${s.id}.webp" width="560" height="1000" alt="Lampada a sospensione ${s.nome}, campana in ceramica smaltata" ${i ? 'loading="lazy"' : ''}></div>
  <div class="dir sx"><h3>${s.nome}</h3><p>${s.testo}</p></div>
  <div class="dir dx"><dl><div><dt>Misure</dt><dd>22 cm di diametro, 40 di altezza</dd></div><div><dt>Lampadina</dt><dd>E27, consigliata 800 lumen a 2700 K</dd></div><div><dt>Cavo</dt><dd>${s.cavo}, fino a 3 metri</dd></div><div><dt>Dove sta bene</dt><dd>${s.dove}</dd></div></dl></div>`;
  pile.append(a);
});
pile.insertAdjacentHTML('beforeend', '<h2 class="titolo-s">Sospensioni in ceramica</h2>');
const fogli = $$('.foglio');
function sospensioni(p) {
  const q = p * 3.45; // tre passaggi piu' una sosta finale
  fogli.forEach((f, i) => {
    const u = i ? span(q, i - .52, i) : 1, via = i < 3 ? span(q, i + .36, i + .5) : 0, dopo = i ? span(q, i - .12, i + .04) : 1;
    const sale = i < 3 ? ease(span(q, i + .48, i + .76)) : 0; // la lampada sale e sotto la bocca si apre il colore nuovo
    if (i) { const s = ease(span(q, i - .52, i - .24)), y = (vert ? 52 : 77.5) - s * (vert ? 57 : 84), a = (vert ? 24 : 9.5) + Math.pow(s, 1.5) * 75, b = a + 8 + Math.pow(s, .8) * 90; f.style.clipPath = u >= 1 ? 'none' : `polygon(${50 - a}% ${y}%,${50 + a}% ${y}%,${50 + b}% 101%,${50 - b}% 101%)`; }
    f.style.visibility = (u > 0 && !(i < 3 && q > i + 1.02)) ? 'visible' : 'hidden';
    f._t.forEach((x, j) => { const o = Math.min(dopo, 1 - via); x.style.opacity = o; x.style.transform = `translateX(${(j ? 1 : -1) * (1 - dopo) * 40}px)`; x.style.visibility = o > .01 ? 'visible' : 'hidden'; });
    const cala = i ? ease(span(q, i - .47, i - .04)) : 1, ang = lampade[i].a * 60 + (1 - cala) * 4 * (i % 2 ? 1 : -1), dy = -(sale + 1 - cala) * (vert ? 57 : 84);
    f._p.style.transform = `translateY(${dy}vh) rotate(${ang}deg)`; f._f.style.transform = `translateY(${dy}vh) rotate(${ang}deg)`; f._f.style.opacity = cala;
  });
  const vivo = clamp(Math.floor(q + .34), 0, 3); if (vivo !== sosU) { sosU = vivo; $('.titolo-s').style.color = SOSPENSIONI[vivo].inchiostro; }
}
fogli.forEach((f) => { f._p = $('.pende', f); f._f = $('.fascio', f); f._t = $$('.dir', f); });

/* ---------- da tavolo ---------- */
const tav = { p: 0, on: TAVOLO.map(() => 0), acc: TAVOLO.map(() => false), mano: TAVOLO.map(() => false), dito: 0 };
const etic = $('#etichette'), telaT = $('#tela-tavolo');
const bT = TAVOLO.map((t, i) => { const b = document.createElement('button'); b.textContent = t.nome; b.setAttribute('aria-pressed', 'false'); b.addEventListener('click', () => { tav.mano[i] = true; accendiT(i, !tav.acc[i]); }); etic.append(b); return b; });
function accendiT(i, v) { if (tav.acc[i] === v) return; tav.acc[i] = v; bT[i].setAttribute('aria-pressed', v); const o = { v: tav.on[i] }; gsap.to(o, { v: v ? 1 : 0, duration: reducedMotion ? 0 : .45, onUpdate() { tav.on[i] = o.v; tavS.sporca = true; } }); }
const vistaT = () => { const w = telaT.clientWidth, h = telaT.clientHeight, k = vert ? Math.max(540 / w, 430 / h) : Math.max(1180 / w, 440 / h); const lar = w * k; const x = lar > 1520 ? 750 - lar / 2 : lerp(-20, 1520 - lar, ease(span(tav.p, .08, .92))); return { x, y: 404 - h * k, k }; };
telaT.addEventListener('click', (e) => { const r = telaT.getBoundingClientRect(), v = vistaT(), x = v.x + (e.clientX - r.left) * v.k; const i = TAVOLO.findIndex((t) => x > t.x0 - 6 && x < t.x1 + 6); if (i >= 0) bT[i].click(); });
const tavS = scena(telaT, () => {
  if (!luce || !luce.t.scr) return; const v = vistaT(), oS = [750, 110, D], p = tav.p;
  const luci = TAVOLO.map((t, i) => { const f = (D - t.l[2]) / D; return { x: oS[0] + (t.l[0] - oS[0]) * f, y: oS[1] + (t.l[1] - oS[1]) * f, z: t.l[2] + 25, r: 26, c: kelvin(t.c), i: tav.on[i] * 2.3, d: t.d, cono: .42 }; }).filter((l) => l.i > 0);
  const s = 1 - .5 * ease(span(p, .1, .7));
  luce.disegna(telaT, { ...v, occhio: oS, occhioS: oS, zL: 200, muro: lin('#1f7a62'), amb: [.78 * s, .78 * s, .8 * s], sole: [lerp(-500, 2000, p), lerp(-420, -260, p), 760], soleC: [.8 * s, .72 * s, .58 * s], luci, lampade: [], ogg: { t: 'scr', r: [0, 0, 1500, 398], z: [135, 215] }, piano: 2, pavY: 346, tavolo: lin('#f0873e') }, dpr);
});

/* ---------- da parete ---------- */
const par = { on: [0, 0, 0], su: 1, giu: 1, x: 0 }; const telaP = $('#tela-parete');
const parS = scena(telaP, () => {
  if (!luce) return; const w = telaP.clientWidth, h = telaP.clientHeight, k = 1000 / Math.max(h, 420), v = { x: 0, y: 0, k }, oc = [w * k / 2, 500, D], zL = 62, lw = w * k;
  const n = lw < 620 ? 2 : 3, hh = Math.min(330, lw / n * .92), luci = [], lam = [], col = [2, 1, 3];
  for (let i = 0; i < n; i++) { const x = lw * (n === 2 ? .29 + .43 * i : .215 + .295 * i), y = 500 - hh * .5 + (i % 2 ? -46 : 38), S = luceDa(x, y + hh * .92, zL, oc), T = luceDa(x, y + hh * .13, zL, oc), c = kelvin(2700);
    luci.push({ x: S[0], y: S[1], z: zL, r: 14, c, i: par.on[i] * par.giu * 3.4, d: [0, 1, -.12], cono: .42 }, { x: T[0], y: T[1], z: zL, r: 14, c, i: par.on[i] * par.su * 2.9, d: [0, -1, -.12], cono: .50 });
    lam.push({ x, y, h: hh, a: 0, cella: col[i], luce: i * 2, on: par.on[i], cavo: CAVI[0], taglio: .102 }); }
  luce.disegna(telaP, { ...v, occhio: oc, zL: 90, muro: lin('#2b4bb0'), amb: [.5, .52, .58], sole: [lerp(-300, lw + 300, par.x), -200, 900], soleC: [.34, .32, .28], luci, lampade: lam }, dpr);
});
new IntersectionObserver((v, o) => { if (v[0].isIntersecting) { o.disconnect(); [0, 1, 2].forEach((i) => { const q = { v: 0 }; gsap.to(q, { v: 1, duration: reducedMotion ? 0 : .7, delay: reducedMotion ? 0 : .25 + i * .4, onUpdate() { par.on[i] = q.v; parS.sporca = true; } }); }); } }, { threshold: .35 }).observe(telaP);
$$('.versi button').forEach((b, i, t) => b.addEventListener('click', () => { t.forEach((x) => x.setAttribute('aria-pressed', x === b)); gsap.to(par, { su: i === 2 ? 0 : 1, giu: i === 1 ? 0 : 1, duration: reducedMotion ? 0 : .5, onUpdate() { parS.sporca = true; } }); }));

/* ---------- quale luce ---------- */
const qua = { k: 2700, i: 1.5, x: 1010, a: 0, sel: 0, mq: 16 }, telaQ = $('#tela-quale');
$('#stanze').innerHTML = STANZE.map((s, i) => `<label><input type="radio" name="stanza" value="${i}" ${i ? '' : 'checked'}><span>${s.nome}</span></label>`).join('');
const quaS = scena(telaQ, () => {
  if (!luce) return; const w = telaQ.clientWidth, h = telaQ.clientHeight, es = $('.esito').offsetHeight, k = Math.max(860 / w, 700 / (h - es)), v = { x: 1095 - w * k / 2, y: 945 - (h - es) * k, k }, oc = [v.x + w * k / 2, v.y + h * k / 2, D], zL = 235, hh = 250, y = 235 - hh * .3;
  const L = 900 + hh * .95, bx = qua.x - Math.sin(qua.a) * L, by = y - 900 + Math.cos(qua.a) * L, S = luceDa(bx, by - 14, zL, oc);
  luce.disegna(telaQ, { ...v, occhio: oc, occhioS: [750, 480, D], zL, muro: lin('#efdcc0'), amb: [.34, .34, .38], sole: [2100, -300, 900], soleC: [.16, .17, .2], luci: [{ x: S[0], y: S[1], z: zL, r: 24, c: kelvin(qua.k), i: qua.i, d: [-Math.sin(qua.a), Math.cos(qua.a), -.1], cono: .06 }], lampade: [{ x: qua.x, y, h: hh, a: qua.a, cella: 1, luce: 0, on: 1, cavo: CAVI[1] }], ogg: { t: 'ogg', r: [680, 300, 820, 620], z: [50, 185] }, piano: 1, pavY: 820 }, dpr);
});
function scegli(i, mossa) {
  qua.sel = i; const s = STANZE[i], lm = Math.round(s.lux * qua.mq / 50) * 50;
  $('#e-k').textContent = s.k + ' K'; $('#e-kt').textContent = 'Luce ' + s.kt + '.'; $('#e-lm').textContent = 'circa ' + lm.toLocaleString('it-IT') + ' lumen';
  $('#e-lmt').textContent = `${s.lux} lux per ${qua.mq} m². ${s.nota}`; $('#o-mq').textContent = qua.mq + ' m²';
  if (mossa) { gsap.to(qua, { k: s.k, i: 1.9 + s.lux / 100, x: [1010, 960, 1090, 930, 1000, 1060][i], duration: reducedMotion ? 0 : .9, ease: 'power2.inOut', onUpdate() { quaS.sporca = true; } }); if (!reducedMotion) gsap.fromTo(qua, { a: .05 }, { a: 0, duration: 2.6, ease: 'elastic.out(1.6,.24)' }); }
}
$$('[name=stanza]').forEach((r) => r.addEventListener('change', () => scegli(+r.value, true)));
$('#r-mq').addEventListener('input', (e) => { qua.mq = +e.target.value; scegli(qua.sel); }); qua.i = 1.9 + 1; scegli(0);

/* ---------- riprese a fotogrammi ---------- */
function ripresa(tela, cart, n) {
  const f = { n, im: [], i: 0, partita: false, sporca: true }, x = tela.getContext('2d', { alpha: false });
  f.carica = () => { if (f.partita) return; f.partita = true; const c = cart + (vert ? '-p' : ''); const ord = [...Array(n).keys()].sort((a, b) => (a % 6 ? 1 : 0) - (b % 6 ? 1 : 0) || a - b); let k = 0; const uno = () => { if (k >= ord.length) return; const j = ord[k++], m = new Image(); m.onload = () => { f.im[j] = m; f.disegna(true); uno(); }; m.onerror = uno; m.src = `media/${c}/${String(j).padStart(2, '0')}.webp`; }; for (let j = 0; j < 6; j++) uno(); };
  let ult = null; f.vai = (p) => { f.i = Math.round(clamp(p) * (n - 1)); f.disegna(); };
  f.disegna = (forza) => { let m = null; for (let d = 0; d < n && !m; d++) m = f.im[f.i - d] || f.im[f.i + d]; if (!m || (m === ult && !forza)) return; ult = m; const d = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(tela.clientWidth * d), h = Math.round(tela.clientHeight * d); if (!w) return; if (tela.width !== w || tela.height !== h) { tela.width = w; tela.height = h; } const s = Math.max(w / m.width, h / m.height), a = m.width * s, b = m.height * s; x.drawImage(m, (w - a) * (f.fuoco ?? .5), (h - b) / 2, a, b); };
  new IntersectionObserver((v, o) => { if (v[0].isIntersecting) { o.disconnect(); f.carica(); } }, { rootMargin: '150% 0px' }).observe(tela); return f;
}
const terra = ripresa($('#tela-terra'), 'terra', 36), colata = ripresa($('#tela-colata'), 'colata', 48); terra.fuoco = 1; colata.fuoco = 0;

/* ---------- come sono fatte: la ripresa vista attraverso la sagoma di una lampada ---------- */
const SAG = [[-.075, 0], [-.08, .035], [-.105, .06], [-.178, .083], [-.186, .11], [-.21, .2], [-.27, .4], [-.34, .6], [-.41, .78], [-.45, .87], [-.462, .905], [-.45, .932], [-.40, .955], [-.27, .972], [0, .98]];
const punti = [...SAG, ...SAG.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
$('#maschera').innerHTML = '<svg><path fill="#ffc23d" fill-rule="evenodd"/><path class="filo" fill="none" stroke="#331027" stroke-width="4"/></svg>';
const [mP, mF] = $$('#maschera path'), passi = $$('#passi li');
function fatte(p) {
  const e = Math.pow(ease(span(p, .12, .52)), 1.6), w = W, h = vert ? H * .48 : H, x0 = vert ? 0 : w * .42, cx = vert ? w / 2 : x0 + (w - x0) * .5, h0 = h * (vert ? .74 : .76), s = lerp(1, vert ? 5 : 6.2, e) * h0, cy = lerp(h * (vert ? .56 : .54), h * .40, e);
  // il ritaglio non copre mai la colonna del testo
  const q = punti.map(([x, y]) => `${clamp(cx + x * s, x0, w).toFixed(1)} ${clamp(cy + (y - .5) * s, 0, h).toFixed(1)}`).join('L');
  mP.setAttribute('d', `M0 0H${w}V${H}H0ZM${q}Z`); const y1 = cy - .5 * s; mF.setAttribute('d', y1 > 0 ? `M${cx} 0V${y1 + 2}` : ''); colata.vai(span(p, .02, .97));
  passi.forEach((l, i) => l.classList.toggle('fatto', p > .16 + i * .2));
}

/* ---------- materiali ---------- */
const ante = $$('#liste article'); const apriA = (a) => ante.forEach((x) => { x.classList.toggle('si', x === a); $('button', x).setAttribute('aria-expanded', x === a); });
ante.forEach((a) => { const b = $('button', a); b.addEventListener('click', () => apriA(a)); if (matchMedia('(hover:hover)').matches) a.addEventListener('pointerenter', () => !vert && apriA(a)); }); apriA(ante[0]);

/* ---------- su misura ---------- */
const mis = { l: 200, banco: false }, fila = $('#fila'); let app = [];
function misura() {
  const n = clamp(Math.round(mis.l / (mis.banco ? 85 : 75)), 1, mis.banco ? 7 : 8), passo = mis.l / n, alt = mis.banco ? 80 : 75, d = $('#disegno'), dw = d.clientWidth, dh = d.clientHeight, sc = Math.min(vert ? 1.5 : 2.5, dw * (vert ? .86 : .76) / mis.l, (dh - 150) / 150), sL = Math.max(sc, vert ? .62 : 0);
  // un centimetro e' sc pixel: la vista si allontana quando il piano si allunga; le lampade sono un terzo piu' grandi del vero per leggerle
  const pianoY = dh - 96, hl = 40 * sL * 1.0 * 1.35, wl = hl * .56, bocca = pianoY - alt * sc;
  while (app.length < 8) { const a = document.createElement('div'); a.className = 'appesa'; const s = SOSPENSIONI[app.length % 4]; a.innerHTML = `<i></i><img src="media/${s.id}.webp" width="560" height="1000" alt="" loading="lazy"><u></u>`; a.style.setProperty('--cv', s.cavoC); fila.append(a); app.push(a); }
  app.forEach((a, i) => { const si = i < n; a.style.opacity = si ? 1 : 0; a.style.left = ((Math.min(i, n - 1) + .5) * passo - mis.l / 2) * sc + 'px'; const [f, m, u] = a.children; f.style.height = bocca - hl * .95 + 'px'; m.style.cssText = `height:${hl}px;top:${bocca - hl}px`; u.style.cssText = `top:${bocca - hl * .03}px;height:${pianoY - bocca + hl * .03}px;width:${Math.min(passo * sc * 1.25, wl * 2.9)}px`; });
  const pi = $('.piano', d); pi.style.top = pianoY + 'px'; pi.style.width = mis.l * sc + 'px'; $('.binario').style.width = Math.max(60, (n - 1) * passo * sc + 40) + 'px'; $('#o-lun').textContent = mis.l + ' cm'; $('#quota').textContent = `${mis.l} cm di ${mis.banco ? 'bancone' : 'tavolo'}`;
  $('#conto').textContent = n === 1 ? `Basta una lampada al centro, con il bordo a circa ${alt} cm dal piano.` : `${n} lampade, una ogni ${Math.round(passo)} cm. Il bordo sta a circa ${alt} cm dal piano, così illumina senza abbagliare.`;
}
$('#r-lun').addEventListener('input', (e) => { mis.l = +e.target.value; misura(); }); $$('[name=piano]').forEach((r) => r.addEventListener('change', () => { mis.banco = r.value === 'banco'; misura(); }));

/* ---------- ricambi e modulo ---------- */
$('#pezzi').innerHTML = PEZZI.map((p, i) => `<label><input type="checkbox" value="${i}"><span>${p}</span></label>`).join('');
const testo = $('#modulo textarea'); let scritto = false; testo.addEventListener('input', () => { scritto = true; });
$('#pezzi').addEventListener('change', () => { const s = $$('#pezzi :checked').map((c) => PEZZI[c.value].toLowerCase()); if (!scritto) testo.value = s.length ? `Mi serve un ricambio: ${s.join(', ')}.` : ''; });
$('#modulo').addEventListener('submit', (e) => { e.preventDefault(); const f = e.target, no = [f.nome, f.email].filter((c) => { const k = !c.checkValidity(); c.setAttribute('aria-invalid', k); return k; }); const r = $('#risposta'); if (no.length) { r.textContent = no[0] === f.nome ? 'Manca il nome.' : 'Controlla l’indirizzo email.'; no[0].focus(); return; } r.textContent = `Grazie ${f.nome.value.trim()}, la richiesta è pronta. Questo è un sito dimostrativo: non è stato inviato nulla.`; });

/* ---------- menu ---------- */
const apri = $('#apri'), tenda = $('#tenda'); const menu = (v) => { apri.setAttribute('aria-expanded', v); tenda.classList.toggle('si', v); tenda.inert = !v; };
apri.addEventListener('click', () => menu(!tenda.classList.contains('si'))); addEventListener('keydown', (e) => { if (e.key === 'Escape' && tenda.classList.contains('si')) { menu(false); apri.focus(); } });
document.addEventListener('pointerdown', (e) => { if (!tenda.contains(e.target) && !apri.contains(e.target)) menu(false); }); $$('a', tenda).forEach((a) => a.addEventListener('click', () => menu(false)));
// «Prova la luce» porta al punto in cui la stanza e' pronta
const vaiStanza = (e) => { if (reducedMotion) return; e.preventDefault(); e.stopImmediatePropagation(); const y = $('#eroe').offsetTop + ($('#eroe').offsetHeight - H) * .575; lenis ? lenis.scrollTo(y, { duration: 2.4 }) : scrollTo(0, y); };
$$('a[href="#stanza"]').forEach((a) => { a.addEventListener('click', vaiStanza, true); });
$('.salta').addEventListener('click', () => { const s = $('#sospensioni'); s.tabIndex = -1; s.focus({ preventScroll: true }); });

/* ---------- scorrimento ---------- */
let terraCaldo = 0;
function monta() {
  const st = (el, fn, o = {}) => ScrollTrigger.create({ trigger: el, start: 'top top', end: 'bottom bottom', onUpdate: (s) => fn(s.progress), onRefresh: (s) => fn(s.progress), ...o });
  const marchio = $('#marchio'); const fisse = ['#eroe', '#sospensioni', '#tavolo', '#terra', '#fatte'].map((x) => $(x)); let uy = scrollY;
  const nm = () => { const y = scrollY, fermo = !reducedMotion && fisse.some((e) => { const r = e.getBoundingClientRect(); return r.top <= 6 && r.bottom >= H * .99; }); marchio.classList.toggle('si', fermo && y > H * .9);
    if (fermo || y < uy - 3 || y < 40) $('#apri').classList.remove('via'); else if (y > uy + 1) $('#apri').classList.add('via'); uy = y; };
  addEventListener('scroll', nm, { passive: true }); nm();
  if (reducedMotion) { fogli.forEach((f) => { f.style.clipPath = 'none'; f.style.visibility = 'visible'; }); [0, 2, 4, 5].forEach((i) => accendiT(i, true)); tav.p = .5; terra.vai(1); fatte(.75); passi.forEach((l) => l.classList.add('fatto')); misura(); return; }
  st('#eroe', (p) => { stato.p = p; }); st('#sospensioni', (p) => { sosP = p; });
  st('#tavolo', (p) => { tav.p = p; tavS.sporca = true; TAVOLO.forEach((_, i) => { if (!tav.mano[i]) accendiT(i, p > .10 + i * .115); }); });
  st('#terra', (p) => terra.vai(span(p, -.24, .84))); st('#fatte', fatte);
  st('#parete', (p) => { par.x = p; parS.sporca = true; }, { start: 'top bottom', end: 'bottom top' });
  // ricambi: la lampada si apre lungo il cavo
  gsap.timeline({ scrollTrigger: { trigger: '#smonta', start: 'top 62%', end: vert ? 'top 5%' : 'top -4%', scrub: .5 } }).fromTo('#smonta .collo', { y: 0 }, { y: '-7vh', ease: 'none' }, 0).fromTo('#smonta .corpo', { y: 0 }, { y: '7vh', ease: 'none' }, 0).fromTo('#smonta .cordino', { y: '-8vh' }, { y: '13vh', ease: 'none' }, 0);
  // soglie: il colore di prima si ritira a forma di paralume
  [['.quale', '#2b4bb0'], ['.materiali', '#ffc23d'], ['.misura', '#331027'], ['.ricambi', '#ff8f73'], ['.negozio', '#8fd0c4']].forEach(([s, c]) => { const i = document.createElement('i'); i.className = 'soglia'; i.style.background = c; $(s).append(i); gsap.fromTo(i, { clipPath: 'polygon(0% 0%,100% 0%,100% 100%,0% 100%)' }, { clipPath: 'polygon(47% 0%,53% 0%,62% 0%,38% 0%)', ease: 'none', scrollTrigger: { trigger: s, start: 'top 96%', end: 'top 30%', scrub: true } }); });
  $$('.parete .testo>*,.scelta h2,.spiega p,.materiali h2,.misura header>*,.ricambi .testo>*,.visita>*').forEach((e) => gsap.from(e, { y: 46, opacity: 0, duration: .8, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: e, start: 'top 94%', once: true } }));
  misura();
}
let sosP = 0, sosU = -1; const sosV = { v: false }; new IntersectionObserver((v) => { sosV.v = v[0].isIntersecting; }).observe($('#sospensioni'));
const eroeV = { v: true }; new IntersectionObserver((v) => { eroeV.v = v[0].isIntersecting; }).observe($('#eroe'));
new IntersectionObserver((v, o) => { if (v[0].isIntersecting && luce) { o.disconnect(); pronta.then(() => luce?.tavolo()).then(() => { tavS.sporca = true; }); } }, { rootMargin: '200% 0px' }).observe($('#tavolo'));

function ridimensiona() { W = innerWidth; H = $('#palco').clientHeight || innerHeight; vert = innerWidth < innerHeight && innerWidth <= 900; altPan = pannello(); dpr = Math.min(dpr, dprMax()); scene.forEach((s) => { s.sporca = true; }); misura(); terra.disegna(true); colata.disegna(true); if (!reducedMotion) sospensioni(sosP); }
let rT, uW = innerWidth; addEventListener('resize', () => { if (innerWidth === uW && Math.abs(innerHeight - H) < 130 && vert) return; uW = innerWidth; clearTimeout(rT); rT = setTimeout(() => { ridimensiona(); ScrollTrigger.refresh(); }, 120); });

pronta.then(() => {
  ridimensiona(); html.classList.remove('avvio');
  if (reducedMotion) {
    if (luce) { $('#ferma').hidden = false; $('#ferma').append(prova); prova.inert = false; const c = corde[0].b; $('#stanza').remove(); $('#ferma').id = 'stanza'; $('#stanza').append(c); altPan = pannello(); stato.on = 1; stato.acc = true; stato.sx = stato.x = vert ? 900 : 900; stato.sy = stato.y = 420; $('#titolo-prova').textContent = 'Accendi e sposta la lampada'; racconta();
      lampade.forEach((l) => { l.on = 1; l.acc = true; }); const e0 = scena($('#tela'), () => { disegnaEroe($('#tela'), W, H, 0, false); corde.slice(1).forEach((c, i) => { const l = lampade[i + 1]; if (vert && i < 2) { c.b.style.display = "none"; return; } c.b.style.height = '66px'; c.b.style.transform = `translate(${l.px + l.hp * .1}px,${l.py - 2}px)`; }); });
      fermaS = scena($('#tela2'), () => { disegnaEroe($('#tela2'), W, H, 1, true); posaPresa(); const l = lampade[0]; c.style.height = '92px'; c.style.transform = `translate(${l.px + l.hp * .13}px,${l.py - 2}px)`; }); corde.slice(1).forEach((c) => c.b.addEventListener('click', () => { gsap.ticker.add(function f() { e0.sporca = true; }); })); }
    monta(); gsap.ticker.add(disegnaScene); return;
  }
  monta(); ScrollTrigger.refresh();
  lampade.forEach((l, i) => { l.a = (i % 2 ? 1 : -1) * .05; gsap.delayedCall(.25 + [0, .32, .6, .9][i], () => tira(i, true)); });
  let lento = 0, ut = performance.now();
  gsap.ticker.add((t) => {
    const ora = performance.now(), dt = Math.min(.1, (ora - ut) / 1000); ut = ora;
    if (eroeV.v && luce) { aggiornaEroe(t, dt); lento = dt > .026 ? lento + 1 : Math.max(0, lento - .5); if (lento > 24 && !window.__dprFisso && dpr > .75) { dpr = Math.max(.75, dpr * .82); lento = 0; scene.forEach((s) => { s.sporca = true; }); } } else lento = 0;
    if (sosV.v) { if (!eroeV.v) for (const l of lampade) { const f = Math.min(dt, .033); l.v += (-7.2 * l.a - .7 * l.v + Math.sin(t * .8 + l.i) * .06 + clamp(lenis?.velocity || 0, -50, 50) * .008) * f; l.a = clamp(l.a + l.v * f, -.1, .1); } sospensioni(sosP); }
    disegnaScene();
  });
});
function disegnaScene() { for (const s of scene) if (s.vista && s.sporca && luce) { s.sporca = false; s.disegna(); } }
