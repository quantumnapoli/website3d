// Corsia. Tutto il sito è una striscia: scorri e il mondo passa da destra a sinistra sotto il trolley.
// La corsia sta sempre alla stessa quota (84%-96% della scena): gialla nel mondo, chiara dentro le stanze gialle.
import { gsap, ridotto, telefono, dito, clamp, lerp, tratto, dolce, segui, ciclo, scorri, Sequenza, Quadro, trascina, avvia, foto, immagine } from './_shared/engine/film/index.js';
import { creaValigia } from './valigia.js';
import { Suono } from './suono.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const M = 'media/', html = document.documentElement, corsa = !ridotto; // con il movimento ridotto le sezioni stanno una sotto l'altra
const scena = $('.scena'), pista = $('#pista'), suono = new Suono();
const RAMPA = 0.62, NERO = '#191303', CALCE = '#f7f0e1';
let W = 1, H = 1, vert = false;

/* ---------- le tinte ---------- */
const TINTE = [
  { id: 'giallo', nome: 'Giallo', hex: '#fec107', su: NERO, detto: 'giallo', nota: 'Il colore della corsia. Sul nastro dei bagagli lo riconosci da lontano.' },
  { id: 'moquette', nome: 'Moquette', hex: '#a62027', su: CALCE, detto: 'rosso moquette', nota: 'Il rosso del corridoio d’albergo.' },
  { id: 'persiana', nome: 'Persiana', hex: '#126a4c', su: CALCE, detto: 'verde persiana', nota: 'Il verde delle finestre nel vicolo.' },
  { id: 'calce', nome: 'Calce', hex: '#e9dfcc', su: NERO, detto: 'bianco calce', nota: 'Il bianco dell’ingresso di casa. È quello che si sporca di più, meglio saperlo.' },
  { id: 'treno', nome: 'Treno', hex: '#1c4a92', su: CALCE, detto: 'blu treno', nota: 'Il blu della carrozza al binario.' },
];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

/* ---------- i pannelli della striscia ---------- */
const quota = telefono ? { ruote: 1690 / 960, maniglia: 1758 / 960 } : { ruote: 2626 / 1200, maniglia: 2754 / 1200 };
const PAN = [
  { n: 'cima', w: () => W, dx: RAMPA, su: NERO },
  { n: 'casa', w: () => H * 2834 / 1200, su: NERO, scuri: '00000000000000000000000000000000000000000011000110', suolo: 'parquet', luce: [1, 1] },
  { n: 'vicolo', w: () => H * 2800 / 1200, su: NERO, scuri: '00000000000100000000000000000110100000000000000001', suolo: 'ciottoli', luce: [0.97, 1.02] },
  { n: 'ruote', w: () => H * quota.ruote, isola: true, su: NERO },
  { n: 'binario', w: () => H * 2804 / 1200, su: CALCE, suolo: 'pietra', luce: [0.86, 0.94] },
  { n: 'maniglia', w: () => H * quota.maniglia, isola: true, su: NERO },
  { n: 'aeroporto', w: () => H * 3095 / 1200, su: NERO, suolo: 'liscio', luce: [1.01, 0.96] },
  { n: 'cappelliera', w: () => H * 2138 / 1200, su: NERO, scuri: '11111111111111111111000000000000000000000000000000', suolo: 'liscio', luce: [1, 1] },
  { n: 'albergo', w: () => H * 2838 / 1200, su: CALCE, suolo: 'moquette', luce: [0.6, 1.02] },
  { n: 'valigia', w: () => W, sx: RAMPA, su: NERO },
  { n: 'tinte', w: () => W, su: null },
  { n: 'domande', w: () => W, su: null, suolo: 'liscio' },
  { n: 'avviso', w: () => W, su: null, suolo: 'liscio' },
];
const pan = Object.fromEntries(PAN.map((p) => { p.el = $(`[data-p=${p.n}]`); return [p.n, p]; }));
let tappe = [], lunga = 0; // scorrimento verticale → posizione della striscia

function misura() {
  W = scena.clientWidth; H = corsa ? scena.clientHeight : innerHeight; vert = W / H < 1.05; let x = 0;
  for (const p of PAN) { p.larg = Math.round(p.w()); p.x = Math.round(x - (p.isola ? RAMPA * H : 0)); x = p.x + p.larg; if (corsa && p.w() !== W) p.el.style.width = p.larg + 'px'; else if (corsa) p.el.style.width = W + 'px'; }
  if (!corsa) return;
  tappe = []; let y = 0; const passo = vert ? 2.35 : 1.85, dopo = vert ? 1 : 1.35;
  const ferma = (n, l) => { tappe.push({ n, y0: y, y1: (y += l), a: pan[n].x, b: pan[n].x }); }, vai = (a, b, r) => { tappe.push({ n: a, y0: y, y1: (y += (pan[b].x - pan[a].x) / r), a: pan[a].x, b: pan[b].x }); };
  ferma('cima', H * 0.95); vai('cima', 'valigia', passo); ferma('valigia', H * 5.2); vai('valigia', 'tinte', dopo); ferma('tinte', H * 2.6); vai('tinte', 'domande', dopo); ferma('domande', H * 0.4); vai('domande', 'avviso', dopo); ferma('avviso', H * 0.12);
  lunga = y; pista.style.height = `${Math.round(lunga + H)}px`;
  const metti = (n, a, l = 0) => { const s = $('#' + n); s.style.top = `${Math.round(a)}px`; s.style.height = `${Math.round(H + l)}px`; };
  metti('cima', 0, tappe[0].y1); metti('strada', yDi(pan.casa.x + H * 0.02)); metti('valigia', tappe[2].y0 + tappe[2].y1 * 0 + H * 5.2 * GIOCO, 0); metti('tinte', tappe[4].y0 + 4, H * 2.6 - 8); metti('domande', tappe[6].y0, H * 0.4); metti('avviso', tappe[8].y0, H * 0.12);
}
const GIOCO = 0.38; // punto della valigia in cui si gioca
const tappaDi = (y) => tappe.find((t) => y <= t.y1) || tappe.at(-1);
/** Quota di scorrimento in cui la striscia è alla posizione x. */
const yDi = (x) => { const t = tappe.find((t) => t.b > t.a && x <= t.b); return t ? lerp(t.y0, t.y1, (x - t.a) / (t.b - t.a)) : lunga; };

if (corsa) {
  html.classList.add('corsa');
  // I segnalibri prendono il nome delle sezioni e stanno alla quota giusta dello scorrimento.
  $$('[data-segno]').forEach((s) => { s.removeAttribute('id'); const m = document.createElement('span'); m.id = s.dataset.segno; m.className = 'segno'; m.style.cssText = 'position:absolute;left:0;width:1px;pointer-events:none'; pista.prepend(m); });
  pista.style.position = 'relative';
}

/* ---------- scorrimento ---------- */
let tweenY = null, lenis = null;
const portaA = (y) => { if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo({ top: y, behavior: 'instant' }); };
/** Porta la pagina a una quota con un tempo deciso da noi; un gesto del visitatore la ferma. */
function andatura(y, durata = 1.6, ease = 'power2.inOut', poi) { tweenY?.kill(); if (ridotto) return portaA(y); const s = { y: scrollY }; tweenY = gsap.to(s, { y, duration: durata, ease, onUpdate: () => portaA(s.y), onComplete: () => { tweenY = null; poi?.(); } }); }
const fermaTween = () => { tweenY?.kill(); tweenY = null; spinta = 0; };
let spinta = 0;
addEventListener('wheel', (e) => { fermaTween(); if (corsa && Math.abs(e.deltaX) > Math.abs(e.deltaY) && !e.ctrlKey) { e.preventDefault(); portaA(scrollY + e.deltaX * 0.8); } }, { passive: false });
addEventListener('touchstart', fermaTween, { passive: true }); addEventListener('keydown', (e) => { if (/^(Arrow|Page|Home|End| )/.test(e.key)) fermaTween(); });
document.addEventListener('click', (e) => {
  const a = e.target.closest?.('a[href^="#"]'); if (!a || !corsa) return; const m = $(a.getAttribute('href')); if (!m) return;
  e.preventDefault(); e.stopImmediatePropagation(); const y = m.offsetTop + pista.offsetTop, d = Math.abs(y - scrollY) / innerHeight; const s = $(`[data-segno="${m.id}"]`); suono.sveglia(); andatura(y, clamp(0.9 + d * 0.16, 1, 3.4), 'power3.inOut', () => { const b = m.id === 'valigia' ? $('#falla') : s; if (b === s) s.tabIndex = -1; b.focus({ preventScroll: true }); });
});
lenis = scorri({ lerp: 0.1 });

/* ---------- 1. cima: arriva, frena, si gira ---------- */
const giro = new Sequenza(M + (telefono ? 'giro' : 'v-giro'), { ciclica: true });
const ritaglio = telefono ? [282 / 1280, 818 / 1280] : [0, 1], ritFermo = telefono ? [0.34, 0.62] : [0, 1], FERMO = M + (telefono ? 'kv-m.webp' : 'kv.webp');
// Il fotogramma 0 del video e la foto grande sono la stessa posa: da fermo si vede la foto, nitida.
const SGUARDO = `
vec3 posa(vec2 u, float fermo){ vec3 c=stesa(S,vec2((u.x-rit.x)/rit.y,u.y)); if(fermo>0.){ vec2 k=vec2((u.x+.13906)/1.01,(u.y+.00833)/1.01); c=mix(c,stesa(K,vec2((k.x-ritK.x)/ritK.y,k.y)),fermo); } return c; }
vec3 sfondo(vec2 u){ return textureLod(F,clamp(u,.01,.99),0.).rgb; }
/* quanto la foto si scosta dal suo fondo vuoto: 1 = fondo, meno = ombra e trolley. Ai margini torna a 1, così il rettangolo sparisce. */
vec3 scarto(vec2 u, vec3 c){ float m=smoothstep(.328,.35,u.x)*smoothstep(.87,.81,u.x)*(1.-smoothstep(.665,.70,u.x)*smoothstep(.48,.42,u.y))*smoothstep(.012,.036,u.y)*smoothstep(1.,.975,u.y); vec3 r=c/max(sfondo(u),.02); r=mix(r,min(r,vec3(1.)),smoothstep(.67,.69,u.x)); float d=max(abs(1.-r.r),abs(1.-r.g)); float s=smoothstep(.33,.36,u.x)*smoothstep(.675,.65,u.x)*smoothstep(.2,.3,u.y-.09*smoothstep(.52,.62,u.x)); return mix(vec3(1.),r,m*max(smoothstep(.045,.10,d),s*smoothstep(.01,.04,d))); }`;
const qCima = new Quadro($('#giro'), { texture: { S: giro, K: FERMO, F: M + 'fondo.webp' }, valori: { rit: ritaglio, ritK: ritFermo, centro: [2, 0.5], alto: 1, fermo: 0, via: 0, piatto: 0, g: rgb('#fec107') },
  frag: SGUARDO + `void main(){ vec2 u=colloca(v,vec2(1280.,720.),centro,alto); vec3 c=posa(u,fermo); if(piatto>0.) c=mix(c,scarto(u,c)*mix(sfondo(u),g,smoothstep(0.,.6,piatto)),smoothstep(0.,.18,piatto)); if(via>0.) c=mix(c,g,via); o=vec4(c,1.); }` });
const PROFILO = 101 / 120; // la posa di fianco, con la maniglia dietro
if (ridotto) $('.invito').textContent = 'Trascina e gira.'; // qui lo scroll non fa partire niente
const cima = { a: 0, vel: 0, entra: ridotto ? 1 : 0, preso: false, toccato: false, ozio: 2.2, fermo: 1, p: 0 };
{ const el = $('#giro');
  trascina(el, { passoTasti: 40, inizio: () => { cima.preso = true; cima.toccato = true; suono.sveglia(); }, muovi: (g) => { cima.toccato = true; const d = -g.dx / (Math.min(W, 1500) * (vert ? 1.05 : 0.62)); cima.a += d; cima.vel = g.tasto ? d * 6 : 0; }, fine: (g) => { cima.preso = false; cima.vel = clamp(-g.vx * 1000 / (Math.min(W, 1500) * (vert ? 1.05 : 0.62)), -2.4, 2.4); } }); }
/** Dove sta il trolley grande nella prima scena. */
function posaCima() { const alto = vert ? Math.min(W * 2.2 / (1280 / 720) / H, 0.575) : 1.0; return { alto, x: vert ? 0.49 : 0.658, y: (vert ? 0.945 : 0.965) - 0.47 * alto }; }
const trattoX = () => (vert ? 0.34 : 0.3); // dove rotola il trolley, in frazioni di schermo
function disegnaCima(dt) {
  const c = cima, k = posaCima(), p = c.p;
  if (!c.preso) { c.a += c.vel * dt; c.vel *= Math.exp(-1.9 * dt); if (Math.abs(c.vel) < 0.004) c.vel = 0;
    if (!c.toccato && c.entra >= 1 && p === 0 && !ridotto && html.classList.contains('pronta')) { c.ozio -= dt; if (c.ozio < 0) { c.giro = (c.giro ?? 0) + dt / 4.6; const e = clamp(c.giro); c.a = -(e < 0.5 ? 4 * e ** 3 : 1 - (-2 * e + 2) ** 3 / 2); if (c.giro >= 1) { c.a = 0; c.giro = null; c.ozio = 5; } } } }
  const e = c.entra, frena = 1 - (1 - e) ** 3, gx = lerp(-0.42, k.x, frena); let a = lerp(PROFILO - 1, 0, dolce(tratto(e, 0.42, 1))) + c.a;
  const f = dolce(tratto(p, 0, 0.86)), vicino = Math.round(a - PROFILO) + PROFILO; a = lerp(a, vicino, dolce(tratto(p, 0, 0.62)));
  const alto = lerp(k.alto, 0.465, f), x = lerp(gx, trattoX() - 0.009 * 1.7778 * H * 0.465 / W, f), y = lerp(k.y, 0.6555, f);
  const zero = Math.abs(a - Math.round(a)); c.fermo = segui(c.fermo, zero < 0.0035 && Math.abs(c.vel) < 0.05 && e >= 1 ? 1 : 0, 14, dt); if (c.fermo < 0.01) c.fermo = 0;
  giro.vai(a); qCima.set('centro', [x, y]); qCima.set('alto', alto); qCima.set('fermo', c.fermo > 0.995 ? 1 : c.fermo); qCima.set('via', tratto(p, 0.9, 0.97)); qCima.set('piatto', vert ? 1 : Math.max(tratto(p, 0, 0.4), 1 - tratto(e, 0.5, 1)));
  const inv = c.inv ??= $('.invito'), oi = ridotto ? 1 : (e < 1 ? tratto(e, 0.8, 1) : 1) * (1 - tratto(p, 0.04, 0.24)); if (inv.o !== oi) { inv.o = oi; inv.style.opacity = oi; }
  if (!qCima.ok) { if (!c.foto) $('.invito').textContent = 'Scorri e parte.'; const f = c.foto ??= $('.p-cima .riserva'), o = 1 - tratto(p, 0.45, 0.9); if (f.o !== o) { f.o = o; f.style.opacity = o; } }
  // il titolo: arrivando il trolley lo scopre, ripartendo lo spinge fuori
  const h = c.h ??= $('.p-cima h1'), larghi = dolce(clamp(Math.abs(a - vicino) * 5)), sin = x * W - lerp(0.068, 0.152, larghi) * 1.7778 * H * alto, r = c.scritta ??= { x: h.offsetLeft, w: Math.max(...[...h.children].map((s) => s.offsetWidth)) };
  const q = vert ? clamp(frena * 1.15) : clamp((sin - r.x) / r.w), taglio = e < 1 ? `inset(-10% ${((1 - q) * 105 - 5).toFixed(2)}% -10% -5%)` : ''; if (h.taglio !== taglio) { h.taglio = taglio; h.style.clipPath = taglio; }
  const sp = p > 0 && !ridotto ? Math.min(vert ? 0 : Math.min(0, sin - 0.02 * W - r.x - r.w), -(vert ? 1.05 : 0.46) * W * dolce(tratto(p, 0.3, 1))) : 0; if (h.sp !== sp) { h.sp = sp; h.style.transform = `translate3d(${sp}px,0,0)`; }
}

/* ---------- 2. la strada: il trolley rotola ---------- */
const troll = $('#trolley'), corpo = $('.corpo', troll), specchio = $('.specchio', troll), ombra = $('i', troll);
const caso = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }, onda = (x) => { const i = Math.floor(x), f = dolce(x - i); return lerp(caso(i), caso(i + 1), f) - 0.5; };
const giunto = (x, passo) => { const f = ((x / passo) % 1 + 1) % 1; return Math.exp(-(((f - 0.5) * passo / 0.004) ** 2)); };
// Altezza del pavimento (in frazioni di schermo) e quanto frena una spinta.
const SUOLO = {
  parquet: { h: (x) => giunto(x, 0.075) * 0.0011, mu: 1.5 }, ciottoli: { h: (x) => onda(x / 0.03) * 0.0105 + onda(x / 0.012) * 0.004, mu: 3.4 }, pietra: { h: (x) => -giunto(x, 0.24) * 0.0032, mu: 1.9 },
  liscio: { h: () => 0, mu: 0.42 }, moquette: { h: (x) => onda(x / 0.2) * 0.0016, mu: 4.4 },
};
let X = 0, Xprima = 0, vel = 0, inclina = 0, vInclina = 0, velPrima = 0, uscita = 0;
const suoloA = (wx) => PAN.find((p) => p.luce && wx >= p.x && wx < p.x + p.larg) || pan.casa;
function muoviTrolley(dt) {
  const inStrada = X < pan.valigia.x, casaMia = vert ? pan.avviso : pan.domande; let ax, base = 0.874, vis, bianco = 1, stira = 1;
  if (inStrada) { ax = trattoX() * W; const p = cima.p; bianco = tratto(p, 0.9, 0.95); stira = lerp(1.24, 1, dolce(tratto(p, 0.9, 1))); vis = bianco > 0; }
  else { ax = Math.max(casaMia.x - X, 0) + (vert ? 0.79 : 0.84) * W + uscita; base = vert ? 0.848 : 0.874; vis = X > casaMia.x - W * 0.9; }
  if (troll.vis !== vis) { troll.vis = vis; troll.style.visibility = vis ? 'visible' : 'hidden'; } if (!vis) { suono.rotola(0, 'liscio'); return; }
  const wx = X + ax, p = suoloA(wx), s = inStrada ? SUOLO[p.suolo] : SUOLO.liscio, d = 0.043 * H, h1 = s.h((wx - d) / H), h2 = s.h((wx + d) / H);
  const acc = clamp((vel - velPrima) / Math.max(dt, 0.008), -9000, 9000); velPrima = vel; const metaI = clamp(-acc * 0.0011 - vel * 0.0011, -7, 7); vInclina += ((metaI - inclina) * 130 - vInclina * 13) * dt; inclina += vInclina * dt;
  const ang = inclina + Math.atan2(-(h2 - h1) * H, 2 * d) * 57.3, dy = -(h1 + h2) / 2 * H - Math.abs(inclina) * 0.05 * H * 0.01;
  const tw = 0.1325 * H, th = 0.43 * H; troll.style.transform = `translate3d(${ax - tw / 2}px,${base * H - th}px,0)`; troll.style.opacity = bianco;
  corpo.style.transform = `translateY(${dy}px) rotate(${ang.toFixed(3)}deg) scaleX(${stira})`;
  if (inStrada) { // luce del posto, riflesso solo sul pavimento lucido
    let [l, sat] = p.luce; if (p.n === 'albergo') { const q = (wx - p.x) / p.larg; l += 0.2 * Math.exp(-(((q - 0.37) / 0.09) ** 2)) + 0.2 * Math.exp(-(((q - 0.65) / 0.09) ** 2)); }
    luce[0] = segui(luce[0], l, 9, dt); luce[1] = segui(luce[1], sat, 9, dt); const f = `brightness(${luce[0].toFixed(3)}) saturate(${luce[1].toFixed(3)})`; if (corpo.f !== f) { corpo.f = f; corpo.style.filter = f; }
    const A = pan.aeroporto, sx = clamp((A.x - (wx - tw / 2)) / tw) * 100, dx = clamp(((wx + tw / 2) - A.x - A.larg) / tw) * 100, r = sx < 100 && dx < 100; specchio.style.opacity = r ? 0.3 : 0; if (r) { specchio.style.transform = `translateY(${dy}px) scaleY(-1) rotate(${ang}deg)`; specchio.style.transformOrigin = '50% 50%'; specchio.style.clipPath = `inset(0 ${dx}% 0 ${sx}%)`; }
    ombra.style.opacity = p.n === 'albergo' ? 0.9 : p.n === 'aeroporto' ? 0.6 : 0.85;
  } else { if (corpo.f) { corpo.f = ''; corpo.style.filter = ''; } specchio.style.opacity = 0; ombra.style.opacity = 0.62; }
  suono.rotola(inStrada && sopraIsola(ax) ? vel * 0.35 : vel, inStrada ? p.suolo : 'liscio', wx / H);
}
const luce = [1, 1], sopraIsola = (ax) => [pan.ruote, pan.maniglia, pan.cappelliera].some((p) => { const x = p.x - X + (p.isola ? RAMPA * H * 0.4 : 0); return ax > x && ax < p.x - X + p.larg; });
/** Muove la striscia di dX pixel, restando nella strada. */
function spingi(dX) { const t = tappe[1], r = (t.y1 - t.y0) / (t.b - t.a); const y = clamp(scrollY - pista.offsetTop + dX * r, t.y0 + 1, yDi(pan.valigia.x - W * 0.4)); portaA(y + pista.offsetTop); return y; }
if (corsa) {
  const gesto = (segno, forza) => ({ inizio: () => { fermaTween(); suono.sveglia(); presa = true; }, muovi: (g) => { if (!g.tasto) spingi(g.dx * segno * forza); }, fine: (g) => { presa = false; spinta = clamp(g.vx * 1000 * segno * forza, -5200, 5200); } });
  trascina(troll, gesto(1, 2.2)); $$('.amb,.isola').forEach((el) => trascina(el, gesto(-1, 1)));
}
let presa = false;

/* ---------- 9. tinte: il trolley nuovo entra e spinge fuori l'altro ---------- */
const tinte = { ora: 0, da: 0, t: 1, scelta: 0, scorso: 0 }; let qTinte;
const tavola = $('.tavola'), nota = $('#nota-tinta');
const bottoni = TINTE.map((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.textContent = t.nome; b.style.setProperty('--c', t.hex); b.style.setProperty('--i', t.su); b.addEventListener('click', () => { suono.sveglia(); scegli(i); });
  b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); const k = (i + d + 5) % 5; scegli(k); bottoni[k].focus({ preventScroll: true }); } }); tavola.append(b); return b; });
function posaTinte() { const alto = vert ? Math.min(W * 2.3 / 1.7778 / H, 0.55) : 0.735; return { alto, x: vert ? 0.47 : 0.69, y: 0.838 - 0.47 * alto, larga: 1.7778 * alto * H / W }; }
function creaTinte() {
  if (qTinte) return; qTinte = new Quadro($('#tinteggia'), { texture: { S: giro, K: FERMO, F: M + 'fondo.webp' }, valori: { rit: ritaglio, ritK: ritFermo, TA: rgb(TINTE[0].hex), TB: rgb(TINTE[0].hex), bordo: 2, cA: [0.7, 0.5], cB: [0.7, 0.5], alto: 0.7, fB: 1, nA: 1, nB: 1 },
    frag: SGUARDO + `vec3 tingi(vec3 c, vec3 a){ vec3 x=aLab(c), d=aLab(vec3(.9961,.7569,.0275)), t=aLab(a); float s=step(t.x,.7), k=length(x.yz)/length(d.yz), q=x.x/d.x; float L=q<1.?t.x*pow(max(q,0.),mix(1.12,1.45,s)):t.x+(x.x-d.x)*mix(.9,.75+1.25*smoothstep(0.,.05,x.x-d.x),s); return daLab(vec3(L,t.yz*(q>1.?clamp(k,.82,1.):clamp(k,.35,1.)))); }
    vec3 stanza(vec2 centro, float fermo, vec3 tinta, float uguale){ vec2 u=colloca(v,vec2(1280.,720.),centro,alto); vec3 c=scarto(u,posa(u,fermo))*vec3(.9961,.7569,.0275); return uguale>.5?c:tingi(c,tinta); }
    void main(){ vec3 c = v.x<bordo ? stanza(cB,fB,TB,nB) : stanza(cA,1.,TA,nA); o=vec4(c,1.); }` });
  $('#tinteggia').style.opacity = 0; qTinte.pronta.then(() => { $('#tinteggia').style.opacity = 1; }); tingi();
}
/** Una scelta fatta a mano vale fino in fondo alla pagina: da lì in poi lo scorrimento non la cambia più. */
function scegli(i) { tinte.mia = true; cambia(i); tingi(); }
function cambia(i, subito) {
  if (i === tinte.ora) return; tinte.da = tinte.ora; tinte.ora = i; tinte.t = ridotto || subito ? 1 : 0; if (tinte.t === 0) suono.rotola(900, 'liscio', 0); tingi();
}
/** Aggiorna testi, bottoni e le stanze che vengono dopo. */
function tingi() {
  const t = TINTE[tinte.ora]; bottoni.forEach((b, k) => { b.setAttribute('aria-checked', k === tinte.ora); b.tabIndex = k === tinte.ora ? 0 : -1; });
  if (nota.textContent !== t.nota) { nota.textContent = t.nota; if (!ridotto && html.classList.contains('pronta')) gsap.fromTo(nota, { x: -26, opacity: 0 }, { x: 0, opacity: 1, duration: 0.7, delay: 0.25, ease: 'expo.out' }); }
  $('#scelta').textContent = tinte.mia ? `Lo vuoi in ${t.detto}.` : `Per ora lo vedi in ${t.detto}.`; html.style.setProperty('--tinta', t.hex); html.style.setProperty('--su-tinta', t.su);
  const r = $('.p-tinte .riserva'); r.src = `${M}lato-${t.id}.webp`; pan.tinte.el.style.background = t.hex;
}
let attoreTinta = 0;
function vestiAttore() { const v = X > pan.valigia.x ? tinte.ora : 0; if (v !== attoreTinta) { attoreTinta = v; $$('img', troll).forEach((m) => { m.src = `${M}lato-${TINTE[v].id}.webp`; }); } }
function disegnaTinte(dt) {
  if (!qTinte) return; const k = posaTinte(), T = tinte, A = TINTE[T.da], B = TINTE[T.ora]; if (T.t < 1) T.t = Math.min(1, T.t + dt / 1.75);
  const t = T.t, corre = 1 - (1 - clamp(t / 0.92)) ** 3, xB = lerp(-0.2 * k.larga - 0.1, k.x, corre), fuori = dolce(tratto(t, 0.4, 0.98)), bordo = t >= 1 ? 3 : xB + 0.178 * k.larga + fuori * (1.1 - k.x + 0.25), xA = Math.max(k.x, bordo + 0.172 * k.larga);
  if (!T.spento || t < 1) { giro.vai(lerp(PROFILO - 1, 0, dolce(tratto(t, 0.36, 0.95)))); }
  qTinte.set('alto', k.alto); qTinte.set('cA', [xA, k.y]); qTinte.set('cB', [xB, k.y]); qTinte.set('bordo', bordo); qTinte.set('TA', rgb(A.hex)); qTinte.set('TB', rgb(B.hex)); qTinte.set('nA', T.da === 0 ? 1 : 0); qTinte.set('nB', T.ora === 0 ? 1 : 0); qTinte.set('fB', tratto(t, 0.955, 1)); T.bordo = bordo;
}

/* ---------- valigia ---------- */
const valigia = creaValigia({ suono, ridotto, telefono, foto, immagine, Sequenza, M, vaiA: (q, d) => { const t = tappe[2]; andatura(lerp(t.y0, t.y1, q) + pista.offsetTop, d, 'power1.inOut'); }, gioco: GIOCO });

/* ---------- il ciclo ---------- */
const testa = $('.testa'), tinge = $$('[data-tinge]'); let centri = [];
const misuraTesta = () => { centri = tinge.map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.right]; }); };
/** Colore di una parola della testata: conta ciò che le passa sotto (le strisce `scuri` dicono dove la foto è scura, a cinquantesimi). */
function inchiostro([a, b]) {
  const x = (a + b) / 2; if (x < pan.cima.x + W - X + RAMPA * H * 0.3) return NERO; let c = NERO;
  for (const p of PAN) { const s = p.x - X, v = s + (p.isola ? RAMPA * H * 0.86 : p.sx ? -RAMPA * H * 0.14 : 0); if (x < v) continue; if (p.n === 'tinte') c = ((x - s) / W < (tinte.bordo ?? 3) ? TINTE[tinte.ora] : TINTE[tinte.da]).su; else if (p.su === null) c = TINTE[tinte.ora].su; else c = p.su;
    if (p.scuri) { let n = 0; for (let k = 0; k < 5; k++) if (p.scuri[Math.floor((lerp(a, b, (k + 0.5) / 5) - s) / p.larg * 50)] === '1') n++; if (n > 2) c = CALCE; } }
  return c;
}
// Questi restano raggiungibili col tasto Tab anche da lontano: la striscia ci va da sola (vedi focusin).
const DAFUOCO = new Set(['tinte', 'domande', 'avviso']); if (corsa) DAFUOCO.forEach((n) => { pan[n].el.style.visibility = 'visible'; pan[n].el.style.transform = 'translate3d(200vw,0,0)'; });
function mostra(p, si) { if (p.vis === si) return; p.vis = si; if (!DAFUOCO.has(p.n)) p.el.style.visibility = si ? 'visible' : 'hidden'; p.el.style.willChange = si ? 'transform' : ''; if (si) $$('img[loading=lazy]', p.el).forEach((i) => { i.loading = 'eager'; }); }
let yVista = -1, attesaTinte = false;
function passo(dt) {
  if (spinta && !presa) { const s = SUOLO[suoloA(X + trattoX() * W).suolo]; const y0 = scrollY; spingi(spinta * dt); spinta *= Math.exp(-s.mu * dt); if (Math.abs(spinta) < 14 || (scrollY === y0 && Math.abs(spinta * dt) > 3)) spinta = 0; }
  const y = clamp(scrollY - pista.offsetTop, 0, lunga), t = tappaDi(y), f = t.y1 > t.y0 ? clamp((y - t.y0) / (t.y1 - t.y0)) : 1; X = lerp(t.a, t.b, f); const dpr = devicePixelRatio || 1; X = Math.round(X * dpr) / dpr;
  const v = dt > 0 ? (X - Xprima) / dt : 0; Xprima = X; vel = segui(vel, v, 16, dt); if (Math.abs(vel) < 0.5) vel = 0;
  cima.p = t.n === 'cima' && t.a === t.b ? f : 1; const cambiato = y !== yVista; yVista = y;
  for (const p of PAN) { const a = p.x - X, vis = a - (p.sx || 0) * H < W + 60 && a + p.larg + (p.dx || 0) * H > -60; mostra(p, vis); if ((vis || DAFUOCO.has(p.n)) && p.ultima !== a) { p.ultima = a; p.el.style.transform = `translate3d(${a}px,0,0)`; } }
  if (pan.cima.vis) disegnaCima(dt); vestiAttore(); muoviTrolley(dt);
  if (X > pan.binario.x || prontoTutto) { valigia.carica(); } if (X > pan.albergo.x) creaTinte();
  if (pan.valigia.vis) { const tv = tappe[2]; valigia.passo(dt, t === tv ? f : X > pan.valigia.x ? 1 : 0, true); }
  if (pan.tinte.vis) { const tt = tappe[4]; if (t === tt && cambiato) { const i = Math.min(4, Math.floor(f * 5)); if (i !== tinte.scorso) { tinte.scorso = i; if (!tinte.mia) cambia(i); } } disegnaTinte(dt); }
  const oltre = X > pan.tinte.x + 2; if (scena.oltre !== oltre) { scena.oltre = oltre; scena.classList.toggle('oltre', oltre); }
  const giu = Math.max(0, Math.round(scrollY - pista.offsetTop - lunga)); if (testa.giu !== giu) { testa.giu = giu; testa.style.transform = giu ? `translateY(${-giu}px)` : ''; } // in fondo la testata scorre via con la scena
  tinge.forEach((e, i) => { const c = inchiostro(centri[i]); if (e.tinta !== c) { e.tinta = c; e.style.color = c; } });
}
/** Versione ferma: ogni sezione al suo posto, il gioco e i gesti restano. */
function passoFermo(dt) { disegnaCima(dt); disegnaTinte(dt); valigia.passo(dt, valigia.chiusa ? 1 : GIOCO, true); }

/* ---------- domande, modulo, menu, suono ---------- */
$$('.domande summary').forEach((s) => s.addEventListener('click', (e) => { if (s.parentNode.open) e.preventDefault(); }));
$('#modulo').addEventListener('submit', (e) => {
  e.preventDefault(); const m = $('#mail'), ok = m.value.trim() && m.checkValidity(); m.setAttribute('aria-invalid', !ok); $('#esito').textContent = ok ? 'È una prova: non abbiamo inviato né salvato niente.' : 'Controlla l’indirizzo email.'; if (!ok) return m.focus();
  if (corsa) { suono.sveglia(); const s = { x: 0 }; gsap.timeline({ onUpdate: () => { const d = s.x - uscita; uscita = s.x; vel = d * 40; } }).to(s, { x: W * 0.5, duration: 0.9, ease: 'power2.in' }).set(s, { x: -W * 1.1 }, '+=0.35').to(s, { x: 0, duration: 1.9, ease: 'power3.out' }); }
});
const apri = $('.apri'), chiudi = () => { html.classList.remove('aperto'); apri.setAttribute('aria-expanded', false); apri.textContent = 'Menu'; };
apri.addEventListener('click', () => { const si = html.classList.toggle('aperto'); apri.setAttribute('aria-expanded', si); apri.textContent = si ? 'Chiudi' : 'Menu'; });
$('#voci').addEventListener('click', (e) => { if (e.target.closest('a')) chiudi(); }); addEventListener('keydown', (e) => { if (e.key === 'Escape') chiudi(); });
{ const b = $('#suono'); b.addEventListener('click', () => { const si = suono.commuta(); b.setAttribute('aria-pressed', si); b.textContent = si ? 'Spegni il suono' : 'Accendi il suono'; misuraTesta(); }); }
// Da tastiera si arriva anche a ciò che è fuori scena: la striscia ci va da sola.
addEventListener('focusin', (e) => { if (!corsa || !e.target.matches(':focus-visible')) return; const s = e.target.closest('.p'); if (!s) return; const p = pan[s.dataset.p]; if (Math.abs(p.x - X) < W * 0.5 && !tweenY) return; fermaTween(); const m = s.dataset.segno && $('#' + s.dataset.segno); portaA((m ? m.offsetTop : yDi(p.x)) + pista.offsetTop); });

/* ---------- avvio ---------- */
let prontoTutto = false, largo = 0, alto = 0;
function rifai(forza) { if (!forza && scena.clientWidth === largo && scena.clientHeight === alto) return; const t = tappe.length ? tappaDi(clamp(scrollY - pista.offsetTop, 0, lunga)) : null, i = tappe.indexOf(t), f = t && t.y1 > t.y0 ? (scrollY - pista.offsetTop - t.y0) / (t.y1 - t.y0) : 0;
  largo = scena.clientWidth; alto = scena.clientHeight; misura(); PAN.forEach((p) => { p.ultima = null; }); cima.scritta = null; valigia.misura(W, corsa ? H : pan.valigia.el.clientHeight, corsa ? vert : pan.valigia.el.clientWidth / pan.valigia.el.clientHeight < 1.05); misuraTesta(); if (t && corsa) portaA(lerp(tappe[i].y0, tappe[i].y1, f) + pista.offsetTop); }
addEventListener('resize', () => rifai());
tingi(); rifai(true); if (!corsa) { creaTinte(); valigia.carica(); }
const primo = new Promise((ok) => { giro.pronta.then(ok); });
if (corsa) ciclo(passo); else ciclo(passoFermo);
await avvia([qCima.pronta, primo, document.fonts.load('800 80px "Rethink Sans"')], { avanza: (k) => $('#attesa').style.setProperty('--k', k) });
rifai(true); misuraTesta(); if (location.hash && $(location.hash) && corsa) portaA($(location.hash).offsetTop + pista.offsetTop);
if (!ridotto) { const cisono = [96, 104, 112].every((i) => giro.blob[i]); // i fotogrammi di profilo sono già arrivati?
  if (scrollY < 40 && cisono) gsap.to(cima, { entra: 1, duration: 2.5, delay: 0.25, ease: 'none' });
  else { cima.entra = 1; if (scrollY < 40) gsap.fromTo('.p-cima h1 span', { xPercent: -112 }, { xPercent: 0, duration: 1.1, stagger: 0.07, delay: 0.15, ease: 'expo.out', clearProps: 'transform' }); } }
// Il resto si carica con calma, nell'ordine in cui passerà.
(async () => { for (const n of ['casa', 'vicolo', 'ruote', 'binario', 'maniglia', 'aeroporto', 'cappelliera', 'albergo']) { const i = $('img', pan[n].el); i.loading = 'eager'; try { await i.decode(); } catch { /* arriverà */ } } prontoTutto = true; if (!corsa) return; TINTE.slice(1).forEach((t) => { new Image().src = `${M}lato-${t.id}.webp`; }); })();
