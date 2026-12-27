// Albora. Una stanza di notte: ogni lampada aggiunge solo la sua luce, e le parole si leggono perché qualcosa le illumina.
import { gsap, ScrollTrigger, ridotto, telefono, clamp, lerp, tratto, dolce, segui, ciclo, scorri, progresso, quandoVicino, mentreVisibile, Sequenza, Quadro, avvia, foto } from './_shared/engine/film/index.js';
import { Cordini, clic, suono, sblocca } from './cordino.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const M = 'media/', html = document.documentElement, inPiedi = () => innerWidth <= 760 || innerWidth / innerHeight <= 1.05;
scorri();

/* ---------- colore della luce ---------- */
const lin = (c) => Math.pow(c / 255, 2.2), srgb = (x) => 255 * Math.pow(clamp(x), 1 / 2.2), chiarezza = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
const contrasto = (a, b) => { const x = chiarezza(a) + 0.05, y = chiarezza(b) + 0.05; return x > y ? x / y : y / x; };
/** calore 0 fredda, 0,7 com'è in foto, 1 candela: moltiplica la luce in lineare. */
const FREDDA = [0.72, 1.02, 1.74], CALDA = [1.1, 0.83, 0.46];
const tinta = (c) => [0, 1, 2].map((i) => (c < 0.7 ? lerp(FREDDA[i], 1, c / 0.7) : lerp(1, CALDA[i], (c - 0.7) / 0.3)));
const L = [
  { nome: 'Palla', col: [255, 230, 198], on: false, luce: 1, calore: 0.7, v: 0 },
  { nome: 'Airone', col: [255, 218, 166], on: false, luce: 1, calore: 0.7, v: 0 },
  { nome: 'Fungo', col: [255, 168, 172], on: false, luce: 1, calore: 0.7, v: 0 },
];
const LUNA = [183, 198, 230];
const testoDi = (l) => { const t = tinta(l.calore); return l.col.map((c, i) => Math.round(srgb(lin(c) * lerp(1, t[i], 0.8)))); };
const css = (c) => `rgb(${c.map(Math.round)})`;

/* ---------- 1. la stanza ---------- */
// Coordinate sulla foto (0..1): dove si attacca ogni filo, quanto è lungo (in altezze di foto), dov'è la lampadina.
const VISTE = {
  stanza: { dim: [2200, 1235], fuoco: [0.88, 0.06], capi: [[0.1827, 0.338, 0.098], [0.5135, 0.2755, 0.15], [0.9682, 0.447, 0.098]], luci: [[0.183, 0.27], [0.487, 0.25], [0.945, 0.41]] },
  alta: { dim: [1235, 2200], fuoco: [0.5, 0.06], capi: [[0.1087, 0.2385, 0.078], [0.6413, 0.3246, 0.068], [0.9284, 0.4917, 0.064]], luci: [[0.131, 0.166], [0.572, 0.3], [0.873, 0.46]] },
};
let vista = inPiedi() ? 'alta' : 'stanza', posto = 'cima', R = { x: 0, y: 0, w: 1, h: 1 };
const palco = $('.palco'), stanze = { cima: $('#cima .stanza'), notte: $('#notte .stanza') }, scritta = document.createElement('canvas');
const file = (n) => foto(`${M}${vista}-${n}`);
const qLuce = new Quadro($('#luce'), {
  dpr: 2, texture: { S: file('spenta'), P: file('palla'), A: file('airone'), F: file('fungo'), K: file('muro'), T: scritta },
  valori: { dove: [0, 0, 1, 1], q: [0, 0, 0], tp: [1, 1, 1], ta: [1, 1, 1], tf: [1, 1, 1], cp: [1, 1, 1], ca: [1, 1, 1], cf: [1, 1, 1], lpa: [0, 0, 0, 0], lf: [0, 0], luna: 1 },
  frag: `const vec3 W=vec3(.2126,.7152,.0722); vec3 li(vec3 c){ return pow(c,vec3(2.2)); }
  float vicina(vec2 u, vec2 p, vec2 R){ float d=length((u-p)*R); return 1./(1.+pow(d/.46,2.)); }
  void main(){ vec2 u=(v-dove.xy)/dove.zw; vec3 s=li(texture(S,u).rgb), c=s*luna;
    c+=q.x*tp*max(li(texture(P,u).rgb)-s,0.); c+=q.y*ta*max(li(texture(A,u).rgb)-s,0.); c+=q.z*tf*max(li(texture(F,u).rgb)-s,0.);
    c*=mix(.34,1.,smoothstep(0.,.17,v.y)); /* sotto le voci del menu la parete scende di mezzo tono */ vec3 h=max(c-.88,0.); c=min(c,.88)+h/(1.+h*1.9);
    /* Le parole sono vernice sull'intonaco: prendono luna e lampade, stanno dietro agli oggetti, e non scendono mai sotto un contrasto minimo con il muro che hanno sotto. */
    float a=texture(T,v).a; if(a>.003){ a*=texture(K,u).r; float muro=dot(c,W), grana=clamp(mix(1.,dot(s,W)/max(dot(li(textureLod(S,u,4.5).rgb),W),.003),.6),.7,1.28); vec2 R=vec2(dove.z*ris.x/(dove.w*ris.y),1.);
      vec3 e=vec3(.27,.36,.58)*mix(.75,1.,luna); e+=cp*q.x*1.05*vicina(u,lpa.xy,R)+ca*q.y*1.05*vicina(u,lpa.zw,R)+cf*q.z*1.05*vicina(u,lf,R); e*=grana;
      float serve=min(3.7*(muro+.05)-.05,.97); e*=max(1.,serve/max(dot(e,W),.001)); e/=max(1.,max(e.r,max(e.g,e.b))); float m=dot(e,W); e=mix(e,vec3(1.),clamp((serve-m)/max(1.-m,.01),0.,1.)); c=mix(c,e,a); }
    c=pow(max(c,0.),vec3(1./2.2)); o=vec4(c+(caso(v*ris)-.5)/255.,1.); }`,
});
if (telefono && qLuce.ok) { qLuce.dpr = 2; qLuce._mis = false; qLuce._misura(); } // qui dentro c'è del testo: sul telefono il motore si ferma a 1,25 e verrebbe sfocato
const riserve = qLuce.ok ? null : ['spenta', 'palla', 'airone', 'fungo'].map((n, i) => { const im = new Image(); im.alt = i ? '' : 'Un soggiorno di notte con tre lampade: un globo a parete, una ad arco da terra, una rosa da tavolo.'; im.src = file(n); im.style.opacity = i ? 0 : 1; return im; });
if (riserve) palco.prepend(...riserve);

/** Dove cade la foto nella stanza, in pixel. Lo sanno anche CSS, fili e shader. */
function misuraStanza() {
  const S = stanze[posto], W = S.clientWidth, H = S.clientHeight, v = VISTE[vista], k = Math.max(W / v.dim[0], H / v.dim[1]), w = v.dim[0] * k, h = v.dim[1] * k; R = { x: (W - w) * v.fuoco[0], y: (H - h) * v.fuoco[1], w, h, W, H };
  for (const s of Object.values(stanze)) { s.style.setProperty('--fx', R.x + 'px'); s.style.setProperty('--fy', R.y + 'px'); s.style.setProperty('--fw', w + 'px'); s.style.setProperty('--fh', h + 'px'); s.style.setProperty('--corpo', Math.min(w * 0.0722, W * 0.0722, (R.y + 0.2 * h - 60) / 0.84) + 'px'); } // --corpo: la prima riga del titolo sta sopra il globo di Palla e l'arco di Airone le passa in mezzo
  qLuce.set('dove', [R.x / W, R.y / H, w / W, h / H]); qLuce.set('lpa', [...v.luci[0], ...v.luci[1]]); qLuce.set('lf', v.luci[2]);
  riserve?.forEach((im) => Object.assign(im.style, { left: R.x + 'px', top: R.y + 'px', width: w + 'px', height: h + 'px' }));
}
/** Ridisegna nella texture le parole dipinte sul muro, lette dall'impaginazione vera. */
function scrivi() {
  const S = stanze[posto], r = S.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2); if (!r.width || !qLuce.ok) return; scritta.width = Math.round(r.width * k); scritta.height = Math.round(r.height * k);
  const x = scritta.getContext('2d'); x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
  $$('.scritta', S).forEach((e) => { const b = e.getBoundingClientRect(), st = getComputedStyle(e), g = parseFloat(st.fontSize) * k; x.font = `${st.fontWeight} ${g}px "Instrument Sans"`; if ('letterSpacing' in x) x.letterSpacing = parseFloat(st.letterSpacing) * k + 'px'; const m = x.measureText('A'), su = m.fontBoundingBoxAscent, giu = m.fontBoundingBoxDescent; x.fillText(e.textContent, (b.left - r.left) * k, (b.top - r.top) * k + (b.height * k - su - giu) / 2 + su); });
  qLuce.texture('T', scritta);
}
/** La luce che arriva in un punto della stanza, per colorare fili e pomelli. */
function luceIn(x, y) {
  const u = (x - R.x) / R.w, w = (y - R.y) / R.h, v = VISTE[vista], k = R.w / R.h, e = [0.13, 0.17, 0.27].map((c) => c * (html.classList.contains('buio') ? 0.7 : 1));
  L.forEach((l, i) => { const d = Math.hypot((u - v.luci[i][0]) * k, w - v.luci[i][1]), f = (l.v * l.luce * 0.95) / (1 + (d / 0.3) ** 2), t = tinta(l.calore); e.forEach((_, j) => { e[j] += f * lin(l.col[j]) * t[j]; }); }); return e.map(srgb);
}

/* fili della stanza */
const fili = new Cordini($('#fili')), interruttori = $$('.palco .tira'); let provato = false, conferma = 0;
const notte = { on: [true, true, true], mano: false, p: 0 }; // stato della stanza quando torna in fondo alla pagina
const accesa = (i) => (posto === 'notte' ? notte.on[i] : L[i].on);
function commuta(i, da) { if (posto === 'notte') { notte.on[i] = !notte.on[i]; notte.mano = true; } else L[i].on = !L[i].on; clic(da ? 0.9 : 1, [1.05, 0.9, 1][i]); if (posto === 'cima') scegli(i); quadro(); }
let verso = [-1, -1, -1];
const fStanza = interruttori.map((b, i) => fili.aggiungi({
  bottone: b, palla: 22, luce: luceIn, dove: () => { const [x, y, l] = VISTE[vista].capi[i]; return { x: R.x + x * R.w, y: R.y + y * R.h, l: l * R.h, palla: telefono ? 21 : clamp(R.w * 0.0165, 20, 32) }; },
  afferra: () => { provato = true; }, scatta: (da) => commuta(i, da), molla: () => clic(0.28, 1.35),
  tieni: (dt) => { if (!accesa(i)) return; const l = L[i]; l.luce += verso[i] * dt * 0.55; if (l.luce < 0.15) { l.luce = 0.15; verso[i] = 1; } if (l.luce > 1.4) { l.luce = 1.4; verso[i] = -1; } quadro(); },
}));

/* quadro dei comandi */
const regole = $$('.regola'), nomi = $$('.nomi button'), tutte = $('#tutte');
function scegli(i) { regole.forEach((r, k) => r.classList.toggle('ora', k === i)); nomi.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); }
function quadro() {
  L.forEach((l, i) => { const on = accesa(i), c = css(testoDi(l)), r = regole[i]; interruttori[i].setAttribute('aria-checked', on); r.classList.toggle('accesa', l.on); nomi[i].classList.toggle('accesa', l.on); r.style.setProperty('--c', c); nomi[i].style.setProperty('--c', c);
    const [a, b] = $$('input', r); a.value = Math.round(l.luce * 100); a.style.setProperty('--v', ((a.value - 15) / 125) * 100 + '%'); a.setAttribute('aria-valuetext', l.on ? `${a.value} per cento` : 'spenta'); b.value = Math.round(l.calore * 100); b.setAttribute('aria-valuetext', l.calore > 0.8 ? 'molto calda' : l.calore > 0.5 ? 'calda' : l.calore > 0.25 ? 'neutra' : 'fredda'); });
  tutte.textContent = L.every((l) => l.on) ? 'Spegni tutto' : 'Accendi tutto';
}
regole.forEach((r, i) => $$('input', r).forEach((x) => x.addEventListener('input', () => { provato = true; const l = L[i]; l[x.name] = x.value / 100; if (!l.on) { sblocca(); fStanza[i].strappo(); } quadro(); })));
nomi.forEach((b, i) => b.addEventListener('click', () => { scegli(i); if (!L[i].on) { provato = true; sblocca(); fStanza[i].strappo(); } }));
tutte.addEventListener('click', () => { provato = true; sblocca(); const meta = !L.every((l) => l.on); L.map((l, i) => i).filter((i) => L[i].on !== meta).forEach((i, k) => setTimeout(() => fStanza[i].strappo(), k * 170)); });

/* La stessa stanza serve due volte: in cima e in fondo. Si sposta il palco, non si crea un secondo quadro. */
function sposta(dove) { if (posto === dove) return; posto = dove; stanze[dove].prepend(palco); misuraStanza(); fili.misura(); scrivi(); qLuce.sporco = true; notte.scala?.(notte.p); quadro(); }
new IntersectionObserver((v) => { if (v.at(-1).isIntersecting) sposta('notte'); }, { rootMargin: '50% 0px' }).observe($('#notte'));
new IntersectionObserver((v) => { if (v.at(-1).isIntersecting) sposta('cima'); }, { rootMargin: '50% 0px' }).observe($('#cima'));

let lunaOra = 1, invito = 3.2;
ciclo((dt) => {
  let mosso = false;
  L.forEach((l, i) => { const m = accesa(i) ? 1 : 0, v = Math.abs(m - l.v) < 0.002 ? m : segui(l.v, m, ridotto ? 60 : m ? 15 : 8, dt); if (v !== l.v) { l.v = v; mosso = true; } });
  const lm = html.classList.contains('buio') ? 0.55 : 1; lunaOra = Math.abs(lm - lunaOra) < 0.002 ? lm : segui(lunaOra, lm, 3, dt);
  if (!qLuce.visibile) return; if (mosso) fili.sporco = true;
  qLuce.set('luna', lunaOra); qLuce.set('q', L.map((l) => l.v * l.luce)); riserve?.forEach((im, i) => { if (i) im.style.opacity = clamp(L[i - 1].v * l1(L[i - 1].luce)); });
  ['p', 'a', 'f'].forEach((k, i) => { const l = L[i], t = tinta(clamp(l.calore + (1 - l.v) * 0.28)); qLuce.set('t' + k, t); qLuce.set('c' + k, l.col.map((c, j) => lin(c) * t[j])); });
  // finché nessuno prova, i cordini delle lampade spente si muovono un poco: si capisce che sono da tirare
  if (!provato && !ridotto && posto === 'cima' && html.classList.contains('pronta')) { invito -= dt; if (invito < 0) { invito = 3.6; fStanza.forEach((f, i) => { if (!L[i].on) f.spinta(i === 2 ? -120 : 130); }); } }
});
const l1 = (x) => Math.min(1, x);

/* ---------- parole illuminate (fuori dalla stanza) ---------- */
/** Dice a ogni .lume dentro `scena` dove sta la lampada (px, rispetto alla scena). */
function illumina(scena, x, y, el = $$('.lume', scena)) { const s = scena.getBoundingClientRect(); el.forEach((e) => { const r = e.getBoundingClientRect(); e.style.setProperty('--lx', x - (r.left - s.left) + 'px'); e.style.setProperty('--ly', y - (r.top - s.top) + 'px'); }); }
const accendiParole = (el, q, c) => el.forEach((e) => { e.style.setProperty('--q', q.toFixed(3)); if (c) e.style.setProperty('--tinta', c); });

/* ---------- 2. il filo ---------- */
{ const sez = $('#filo'), scena = $('#filo .scena'), lumi = $$('.lume', sez), tela = $('#mano'); let q = 0, qm = 0, vistaOra = false;
  const seq = new Sequenza(M + 'filo', { canvas: tela, subito: false, inerzia: 0.09, fuoco: telefono ? [0.75, 1] : inPiedi() ? [0.17, 1] : [0.3, 0.5] });
  quandoVicino(sez, () => seq.carica());
  progresso(sez, (p) => { const f = p < 0.12 ? (p / 0.12) * 20 : p < 0.5 ? 20 + ((p - 0.12) / 0.38) * 24 : 44 + ((p - 0.5) / 0.5) * 75; seq.vai(f / 119); }, { inizio: 'top 20%', fine: 'bottom bottom' });
  seq.cambia = (p) => { const m = p * 119 >= 38.6 ? 1 : 0; if (m !== qm && vistaOra) clic(m ? 1 : 0.6); qm = m; };
  mentreVisibile(sez, { entra: () => { vistaOra = true; }, esce: () => { vistaOra = false; } });
  ciclo((dt) => { if (!vistaOra) return; const v = Math.abs(qm - q) < 0.004 ? qm : segui(q, qm, 14, dt); if (v !== q) { q = v; accendiParole(lumi, q, '#ffd9b8'); } });
  const dove = () => { const t = tela.getBoundingClientRect(), s = scena.getBoundingClientRect(), [w, h] = telefono ? [540, 720] : [1280, 720], k = Math.max(t.width / w, t.height / h), fx = seq.fuoco[0], fy = seq.fuoco[1]; illumina(scena, t.left - s.left + (t.width - w * k) * fx + 0.37 * w * k, t.top - s.top + (t.height - h * k) * fy + 0.6 * h * k, lumi); };
  new ResizeObserver(dove).observe(scena); document.fonts?.ready.then(dove); }

/* ---------- 3. le stanze ---------- */
{ const sez = $('#stanze'), tela = $('#porte'), camere = $$('.camera'), ap = [0.34, 0.33, 0.33], qv = [0, 0, 0]; let scelta = -1, q3 = null, vistaOra = false, W = 0, H = 0, piedi = false, sporco = true;
  const LAMPADE = [[0.907, 0.24], [0.422, 0.2], [0.75, 0.36]], APERTE = [[1, 0.3], [0.55, 0.35], [0.65, 0.4]], APERTE_P = [[0.98, 0.4], [0.36, 0.42], [0.72, 0.5]];
  quandoVicino(sez, () => {
    q3 = new Quadro(tela, { texture: { Aa: foto(M + 'letto-spenta'), Ab: foto(M + 'letto-accesa'), Ba: foto(M + 'cucina-spenta'), Bb: foto(M + 'cucina-accesa'), Ca: foto(M + 'scrivania-spenta'), Cb: foto(M + 'scrivania-accesa') },
      valori: { tagli: [0.33, 0.66], piedi: 0, scala: [1, 1], oa: [0, 0], ob: [0, 0], oc: [0, 0], q: [0, 0, 0], ta: [1, 1, 1], tb: [1, 1, 1], tc: [1, 1, 1] },
      frag: `vec3 li(vec3 c){ return pow(c,vec3(2.2)); } vec3 due(sampler2D a, sampler2D b, vec2 u, float k, vec3 t){ vec2 dx=vec2(1./ris.x,0.)/scala, dy=vec2(0.,1./ris.y)/scala; vec3 s=li(textureGrad(a,u,dx,dy).rgb); return s+k*t*max(li(textureGrad(b,u,dx,dy).rgb)-s,0.); }
      void main(){ vec2 asse=piedi>.5?vec2(0.,1.):vec2(1.,0.); float k=dot(v,asse); vec3 c; if(k<tagli.x) c=due(Aa,Ab,v/scala+oa,q.x,ta); else if(k<tagli.y) { vec2 u=(v-asse*tagli.x)/scala+ob; c=due(Ba,Bb,u,q.y*(1.-.66*(1.-piedi)*smoothstep(.47,.56,u.x)*(1.-smoothstep(.3,.55,u.y))),tb); } else c=due(Ca,Cb,(v-asse*tagli.y)/scala+oc,q.z,tc); c*=mix(.2,1.,smoothstep(0.,piedi>.5?.2:.14,v.y)); o=vec4(pow(c,vec3(1./2.2))+(caso(v*ris)-.5)/255.,1.); }` });
    if (!q3.ok) riservaStanze(); misura(); });
  const PESO = 3.7;
  function misura() { piedi = inPiedi(); W = tela.clientWidth || sez.clientWidth; H = tela.clientHeight || sez.clientHeight; sporco = true; }
  function posa() {
    const peso = ap.map((a) => 1 + a * (PESO - 1)), tot = peso[0] + peso[1] + peso[2], lungo = piedi ? H : W, misure = peso.map((p) => (p / tot) * lungo), attivo = (PESO / (PESO + 2)) * lungo, k = piedi ? Math.max(attivo / 1235, W / 2200) : Math.max(H / 1235, attivo / 2200), fw = 2200 * k, fh = 1235 * k;
    let da = 0; const o = []; camere.forEach((c, i) => {
      const m = misure[i], w = piedi ? W : m, h = piedi ? m : H, f = (piedi ? APERTE_P : APERTE)[i], sx = w / fw, sy = h / fh, chiusa = [clamp(LAMPADE[i][0] - sx / 2, 0, 1 - sx), clamp(LAMPADE[i][1] - sy / 2, 0, 1 - sy)], aperta = [f[0] * (1 - sx), f[1] * Math.max(0, 1 - sy)], a = dolce(ap[i]); o.push([lerp(chiusa[0], aperta[0], a), lerp(chiusa[1], aperta[1], a)]);
      c.style.transform = piedi ? `translate(0,${da}px)` : `translate(${da}px,0)`; c.style.width = w + 'px'; c.style.height = h + 'px'; if (piedi) c.style.setProperty('--giu', H + 20 - da + 'px');
      const rx = (LAMPADE[i][0] - o[i][0]) * fw, ry = (LAMPADE[i][1] - o[i][1]) * fh; if (i === scelta) illumina(c, rx, piedi ? H * 0.5 - da : ry); da += m; });
    if (q3?.ok) { q3.set('tagli', [misure[0] / lungo, (misure[0] + misure[1]) / lungo]); q3.set('piedi', piedi ? 1 : 0); q3.set('scala', [fw / W, fh / H]); q3.set('oa', o[0]); q3.set('ob', o[1]); q3.set('oc', o[2]); }
    riserve3?.forEach((r, i) => { r.forEach((im) => Object.assign(im.style, { position: 'absolute', maxWidth: 'none', width: fw + 'px', height: fh + 'px', left: -o[i][0] * fw + 'px', top: -o[i][1] * fh + 'px' })); });
  }
  let riserve3 = null; function riservaStanze() { riserve3 = ['letto', 'cucina', 'scrivania'].map((n, i) => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;inset:0;overflow:hidden'; const c = ['spenta', 'accesa'].map((s) => { const im = new Image(); im.alt = ''; im.src = foto(`${M}${n}-${s}`); im.style.opacity = s === 'spenta' ? 1 : 0; d.append(im); return im; }); camere[i].prepend(d); return c; }); }
  function apri(i, conClic) { if (i === scelta) return; const prima = scelta; scelta = i; camere.forEach((c, k) => { c.classList.toggle('aperta', k === i); $('button', c).setAttribute('aria-pressed', k === i); }); accendiParole($$('.lume', camere[i]), 0, css(testoDi(L[i]))); if (conClic && prima >= 0) clic(0.8, [1.05, 0.9, 1][i]); sporco = true; }
  camere.forEach((c, i) => { const b = $('button', c); b.addEventListener('click', () => { sblocca(); apri(i, true); }); b.addEventListener('focus', () => { if (b.matches(':focus-visible')) apri(i); });
    c.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') apri(i); }); });
  mentreVisibile(sez, { entra: () => { vistaOra = true; }, esce: () => { vistaOra = false; } });
  { const o = new IntersectionObserver((v) => { if (v.at(-1).intersectionRatio > 0.5) { o.disconnect(); if (scelta < 0) apri(0); } }, { threshold: [0.5, 0.6] }); o.observe(sez); }
  ciclo((dt) => { if (!vistaOra) return; let mosso = sporco; ap.forEach((a, i) => { const m = scelta < 0 ? 0.33 : i === scelta ? 1 : 0, v = Math.abs(m - a) < 0.0006 ? m : segui(a, m, ridotto ? 60 : 6.2, dt); if (v !== a) { ap[i] = v; mosso = true; } });
    qv.forEach((a, i) => { const m = i === scelta && ap[i] > 0.4 ? 1 : 0, v = Math.abs(m - a) < 0.003 ? m : segui(a, m, ridotto ? 60 : m ? 12 : 7, dt); if (v !== a) { qv[i] = v; if (i === scelta) accendiParole($$('.lume', camere[i]), v); riserve3 && (riserve3[i][1].style.opacity = v); } });
    if (mosso) { sporco = false; posa(); } if (q3?.ok) { q3.set('q', qv.map((v, i) => v * Math.max(0.6, L[i].luce))); ['ta', 'tb', 'tc'].forEach((n, i) => q3.set(n, tinta(L[i].calore))); } });
  new ResizeObserver(misura).observe(sez); misura(); }

/* ---------- 4. la pagina diventa lampada ---------- */
{ const sez = $('#calore'), momento = $('#momento'), uso = $('#uso'), sc = $('#asse-calore'), sl = $('#asse-luce'); let x = 0.26, y = 0.8, toccato = false, vistaOra = false, W = 1, H = 1, tempo = 0, nome = '';
  const SCALA = [[0, 255, 132, 38], [0.34, 255, 183, 101], [0.67, 255, 226, 188], [1, 214, 228, 255]], ORE = [[0.2, 'Candela', 'Per quando la giornata è\u00a0finita.'], [0.5, 'Tramonto', 'Per cenare senza\u00a0fretta.'], [0.8, 'Mattina', 'Per leggere senza strizzare gli\u00a0occhi.'], [2, 'Mezzogiorno', 'Per cucire, disegnare, cercare una\u00a0vite.']];
  const campo = (y0 = y) => { let i = 0; while (i < 2 && x > SCALA[i + 1][0]) i++; const a = SCALA[i], b = SCALA[i + 1], k = clamp((x - a[0]) / (b[0] - a[0])), f = 0.02 + 0.98 * Math.pow(y0, 1.7); const n = (1 - y0) * clamp((x - 0.5) / 0.3); /* fredda e bassa: un bianco spento sarebbe grigio, qui diventa sera */ return [1, 2, 3].map((j) => srgb(lerp(lin(a[j]), lin(b[j]), k) * f * lerp(1, [0.5, 0.82, 1.5][j - 1], n))); };
  const LATI = () => [Math.max(56, W * 0.07), H * 0.13, H * (inPiedi() ? 0.44 : 0.6)]; // margine, alto, basso
  const tenda = new Cordini($('#tenda')); let bg = [255, 183, 101];
  const filo = tenda.aggiungi({ bottone: $('#calore .tira'), libero: true, luce: () => bg.map((c) => Math.min(255, 26 + c * 0.9)), dove: (w, h) => { W = w; H = h; const [m, a, b] = LATI(); return { x: lerp(m, W - m, x), y: -8, l: lerp(a, b, y) + 8, palla: telefono ? 84 : clamp(W * 0.075, 88, 132) }; },
    afferra: () => { tocca(); }, muovi: (p) => { const [m, a, b] = LATI(); p.x = clamp(p.x, m, W - m); p.y = clamp(p.y, a, b); x = (p.x - m) / (W - 2 * m); y = (p.y - a) / (b - a); mostra(); } });
  const tocca = () => { if (toccato) return; toccato = true; momento.setAttribute('aria-live', 'polite'); };
  const inchiostro = (c) => (contrasto(c, [27, 11, 16]) > contrasto(c, [255, 226, 188]) ? 'scuro' : 'chiaro');
  function larga() { const c = getComputedStyle(momento), k = document.createElement('canvas').getContext('2d'); k.font = `500 100px "Instrument Sans"`; const w = k.measureText(nome).width / 100 - 0.065 * nome.length, spazio = sez.clientWidth - parseFloat(getComputedStyle(sez.querySelector('.assi')).left) * 2; momento.style.fontSize = Math.min(spazio / (w + 0.04), sez.clientHeight * (inPiedi() ? 0.24 : 0.37)) + 'px'; }
  function mostra() {
    bg = campo(); sez.style.backgroundColor = css(bg); if (toccato) $('#domande').style.backgroundColor = css(campo(Math.max(y, 0.9))); // la luce scelta qui resta accesa anche più sotto
    const t = inchiostro(bg); if (sez.dataset.tono !== t) { sez.dataset.tono = t; sez.style.color = t === 'scuro' ? '' : '#ffe2bc'; tono(); } sc.value = Math.round(x * 100); sl.value = Math.round(y * 100); tenda.sporco = true;
    const o = ORE.find((k) => x < k[0]); if (o[1] !== nome) { nome = o[1]; momento.textContent = nome; uso.textContent = o[2]; larga(); if (toccato) clic(0.3, 1.5); sc.setAttribute('aria-valuetext', nome); }
  }
  const rimetti = () => { const p = filo.dove(W, H); filo.x = p.x; filo.l = p.l; filo.sveglio = true; filo.calma = 0; };
  sc.addEventListener('input', () => { tocca(); sblocca(); x = sc.value / 100; mostra(); rimetti(); }); sl.addEventListener('input', () => { tocca(); y = sl.value / 100; mostra(); rimetti(); });
  mentreVisibile(sez, { entra: () => { vistaOra = true; }, esce: () => { vistaOra = false; } });
  ciclo((dt) => { if (!vistaOra) return;
    if (filo.preso) { const p = filo.preso; filo.x = segui(filo.x, p.x, 7, dt); filo.l = Math.hypot(p.x - filo.x, p.y - filo.y); return; }
    if (toccato) { const p = filo.dove(W, H); if (Math.abs(p.x - filo.x) > 0.4 || Math.abs(p.l - filo.l) > 0.4) { filo.x = segui(filo.x, p.x, 9, dt); filo.l = segui(filo.l, p.l, 9, dt); filo.sveglio = true; } return; }
    if (ridotto) return; tempo += dt; x = 0.36 + 0.32 * Math.sin(tempo * 0.42 - 0.3); y = 0.78 + 0.2 * Math.sin(tempo * 0.63 + 0.6); mostra(); rimetti(); });
  new ResizeObserver(larga).observe(sez); document.fonts?.ready.then(larga); queueMicrotask(mostra); }

// Oltre il bordo della foto il fondale di carta continua: si prosegue la riga di bordo, sfocandola man mano che ci si allontana.
const OLTRE = `vec3 oltre(sampler2D s, vec2 u, vec2 dx, vec2 dy){ vec2 k=clamp(u,vec2(.006),vec2(.994)), l=u-k; float f=length(l); vec3 c=textureGrad(s,k,dx,dy).rgb; if(f<=0.) return c;
  bool su=abs(l.y)>abs(l.x); vec2 verso=su?vec2(1.,0.):vec2(0.); /* di lato niente sfocatura: il cavo deve uscire dritto */ vec3 b=vec3(0.); float w=min(f*.5,.07); for(int i=-4;i<=4;i++) b+=textureLod(s,clamp(k+verso*w*float(i)/4.,vec2(.006),vec2(.994)),su?3.+min(f*20.,2.):min(f*20.,1.)).rgb/9.; return mix(c,b,smoothstep(0.,.03,f)); }\n`;
// Il fondale rosa è in ombra a destra, dove c'è testo scuro: lì gli si ridà luce, in lineare.
const SCHIARITO = 'vec3 schiarito(vec3 c, float k){ return pow(pow(c,vec3(2.2))*(1.+k*smoothstep(.55,1.,v.x)),vec3(1./2.2)); }\n';

/* ---------- 5. dentro ---------- */
{ const sez = $('#dentro'), scena = $('#dentro .scena'), voci = $$('.elenco li'), seq = new Sequenza(M + 'esploso', { subito: false, inerzia: 0.1 }); let q5 = null, dove = [0, 0, 1, 1];
  const QUANDO = [0.13, 0.24, 0.35, 0.46, 0.57, 0.68];
  quandoVicino(sez, () => { seq.carica(); q5 = new Quadro($('#pezzi'), { texture: { S: seq }, valori: { dove, forza: inPiedi() ? 0.15 : 0.88 }, frag: OLTRE + SCHIARITO + 'void main(){ vec2 u=(v-dove.xy)/dove.zw; o=vec4(schiarito(oltre(S,u,dFdx(u),dFdy(u)),forza)+(caso(v*ris)-.5)/255.,1.); }' }); misura(); });
  function misura() {
    const W = scena.clientWidth, H = scena.clientHeight, piedi = inPiedi(), rt = telefono ? 0.75 : 16 / 9, asse = telefono ? 0.5 : 0.5234, mezza = telefono ? 0.245 : 0.104; const y = piedi ? 74 : Math.max(H * 0.075, 78), h = piedi ? Math.min(H - 236, W * 1.5) : H * 0.985 - y, w = h * rt, X = piedi ? W - mezza * w - 14 : W * 0.53, x = X - asse * w;
    dove = [x / W, y / H, w / W, h / H]; q5?.set('dove', dove); q5?.set('forza', piedi ? 0.15 : 0.88); if (q5 && !q5.ok) { const r = $('#dentro .riserva'); r.src = `${M}esploso/${telefono ? 'p' : 'g'}/092.webp`; Object.assign(r.style, { inset: 'auto', maxWidth: 'none', objectFit: 'fill', left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }); } const s = scena.style, g = W * 0.032; s.setProperty('--fy', y + 'px'); s.setProperty('--fh', h + 'px'); s.setProperty('--sx', X - mezza * w - g + 'px'); s.setProperty('--dx', X + mezza * w + g + 'px'); s.setProperty('--fondo-testo', y + h + 24 + 'px'); }
  progresso(sez, (p) => { seq.vai(lerp(16, 92, tratto(p, 0.05, 0.6)) / 119); sez.classList.toggle('aperto', p > 0.07); let u = -1; voci.forEach((l, i) => { const si = p > QUANDO[i]; if (si) u = i; l.classList.toggle('vivo', si); }); voci.forEach((l, i) => l.classList.toggle('ultimo', i === u)); });
  new ResizeObserver(misura).observe(scena); }

/* ---------- 6. le tinte ---------- */
const TINTE = [
  { id: 'rosa', fondo: '#f28397', nome: 'Rosa', ink: '#1b0b10', tono: 'scuro', luce: [255, 206, 206], frase: 'Scalda la stanza anche da\u00a0spenta.' },
  { id: 'verde', fondo: '#104d38', nome: 'Verde bosco', ink: '#dff2e4', tono: 'chiaro', luce: [150, 190, 165], frase: 'Vicino alle piante quasi si\u00a0nasconde.' },
  { id: 'crema', fondo: '#dfcfb7', nome: 'Crema', ink: '#2b1a0c', tono: 'scuro', luce: [255, 246, 226], frase: 'Va d’accordo con quello che hai\u00a0già.' },
  { id: 'blu', fondo: '#003594', nome: 'Blu', ink: '#dfe8ff', tono: 'chiaro', luce: [140, 170, 255], frase: 'Si fa notare prima ancora di\u00a0accenderla.' },
];
{ const sez = $('#tinte'), lista = $('.tavolozza'), detto = $('#della-tinta'), riserva = $('#tinte .riserva'); let ora = 0, q6 = null, tw = null, r6 = { x: 0, y: 0, w: 1, h: 1 }, giro = { k: 9 }, da = 0, prova = false;
  const b = TINTE.map((t, i) => { const x = document.createElement('button'); x.type = 'button'; x.textContent = t.nome; x.setAttribute('role', 'radio'); lista.append(x); x.addEventListener('click', () => { sblocca(); cambia(i, true); });
    x.addEventListener('keydown', (e) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); const k = (i + d + 4) % 4; cambia(k, true); b[k].focus({ preventScroll: true }); } }); return x; });
  const segna = () => { b.forEach((x, k) => { x.setAttribute('aria-checked', k === ora); x.tabIndex = k === ora ? 0 : -1; }); detto.textContent = TINTE[ora].frase; }; segna();
  const appesi = new Cordini($('#filo-tinte')), centro = () => [r6.x + 0.52 * r6.w, r6.y + 0.5 * r6.h];
  appesi.aggiungi({ bottone: $('#tinte .tira'), luce: () => TINTE[ora].luce.map((c, i) => lerp(TINTE[da].luce[i], c, clamp(giro.k * 3))), dove: () => { misura(); return { x: r6.x + 0.5972 * r6.w, y: r6.y + 0.4925 * r6.h, l: 0.224 * r6.h, palla: clamp(r6.h * 0.032, 22, 40) }; }, scatta: () => { prova = true; cambia((ora + 1) % 4); }, molla: () => clic(0.28, 1.35), afferra: () => { prova = true; } });
  function misura() { const W = sez.clientWidth, H = sez.clientHeight, piedi = inPiedi(), h = piedi ? Math.min(H * 0.72, W * 1.5) : Math.max(H, W / (2200 / 1235)) * 1.04, w = (h * 2200) / 1235; r6 = piedi ? { x: W * 0.52 - 0.52 * w, y: H - h * 0.985 - H * 0.035, w, h } : { x: Math.max(W - w, W * 0.66 - 0.52 * w) - 0, y: H * 0.5 - h * 0.55, w, h }; if (!piedi) r6.x = W * 0.68 - 0.52 * w; if (q6 && !q6.ok) Object.assign(riserva.style, { inset: 'auto', maxWidth: 'none', objectFit: 'fill', left: r6.x + 'px', top: r6.y + 'px', width: w + 'px', height: h + 'px' }); q6?.set('dove', [r6.x / W, r6.y / H, w / W, h / H]); }
  quandoVicino(sez, () => { q6 = new Quadro($('#colore'), { texture: Object.fromEntries(TINTE.map((t, i) => ['ABCD'[i], foto(M + 'tinta-' + t.id)])), valori: { dove: [0, 0, 1, 1], da: 0, a: 0, k: 9, forza: inPiedi() ? 0.1 : 0.6 },
      frag: `${OLTRE}${SCHIARITO} vec3 una(float i, vec2 u, vec2 dx, vec2 dy){ if(i<.5) return schiarito(oltre(A,u,dx,dy),forza); if(i<1.5) return oltre(B,u,dx,dy); if(i<2.5) return oltre(C,u,dx,dy); return oltre(D,u,dx,dy); }
      void main(){ vec2 u=(v-dove.xy)/dove.zw, dx=dFdx(u), dy=dFdy(u); vec2 c=dove.xy+vec2(.52,.5)*dove.zw; float d=length((v-c)*vec2(ris.x/ris.y,1.))-k; float m=smoothstep(.0012,-.0012,d); vec3 x= m>.001 ? una(a,u,dx,dy) : vec3(0.), y= m<.999 ? una(da,u,dx,dy) : x; o=vec4(mix(y,x,m)+(caso(v*ris)-.5)/255.,1.); }` }); misura(); });
  function cambia(i, mano) {
    if (i === ora) return; if (mano) prova = true; tw?.kill(); da = ora; ora = i; clic(mano ? 0.7 : 1); segna(); const t = TINTE[i]; if (riserva) { riserva.src = foto(M + 'tinta-' + t.id); if (!q6?.ok) sez.style.background = t.fondo; }
    const W = sez.clientWidth, H = sez.clientHeight, [cx, cy] = centro(), s = sez.getBoundingClientRect(), fine = Math.max(...[[0, 0], [W, 0], [0, H], [W, H]].map(([x, y]) => Math.hypot(x - cx, y - cy))) / H + 0.02, el = [...b, detto].map((e) => { const r = e.getBoundingClientRect(); return [e, Math.hypot(r.left - s.left + r.width / 2 - cx, r.top - s.top + r.height / 2 - cy) / H]; });
    giro = { k: 0 }; q6?.set('k', 0); q6?.set('da', da); q6?.set('a', i); let testa = false; const agg = () => { q6?.set('k', giro.k); appesi.sporco = true; el.forEach(([e, d]) => { if (giro.k > d) e.style.setProperty('--ink', t.ink); }); if (!testa && giro.k > Math.hypot(cx - W * 0.2, cy) / H) { testa = true; sez.dataset.tono = t.tono; tono(); } };
    tw = gsap.to(giro, { k: fine, duration: ridotto || !q6?.ok ? 0.01 : 1.15, ease: 'power2.in', onUpdate: agg, onComplete: () => { giro.k = 9; agg(); } }); $('#quale').value = t.id; frase();
  }
  // finché nessuno tira, lo fa vedere da sola una volta
  if (!ridotto) mentreVisibile(sez, { entra: () => { gsap.delayedCall(2.2, () => { const r = sez.getBoundingClientRect(); if (!prova && Math.abs(r.top) < innerHeight * 0.35) { prova = true; appesi.fili[0].strappo(); } }); } }); }

/* ---------- 7. da vicino ---------- */
{ const sez = $('#vicino'), lumi = $$('.lume', sez); let q7 = null, mx = 0.42, my = 0.36, tx = mx, ty = my, vistaOra = false, conMouse = 0, tempo = 0;
  quandoVicino(sez, () => { q7 = new Quadro($('#torcia'), { texture: { A: foto(M + 'smalto-pulito'), B: foto(M + 'cordino') }, valori: { taglio: inPiedi() ? 0.5 : 0.62, piedi: inPiedi() ? 1 : 0, mano: [mx, my], raggio: 0.4, cima: 0, alto: 1 },
    frag: `void main(){ vec2 asse=piedi>.5?vec2(0.,1.):vec2(1.,0.); float k=dot(v,asse); bool pr=k<taglio; vec2 s=mix(vec2(1.),vec2(pr?taglio:1.-taglio),asse), da=pr?vec2(0.):asse*taglio, q=(v-da)/s; float rq=s.x*ris.x/(s.y*ris.y), rt=Ad.x/Ad.y; vec2 f=rq>rt?vec2(1.,rt/rq):vec2(rq/rt,1.);
      vec2 u=(pr?vec2(piedi>.5?.43:.3,.3):vec2(.72,.9))*(1.-f)+q*f, dx=vec2(1./(s.x*ris.x),0.)*f.x, dy=vec2(0.,1./(s.y*ris.y))*f.y; vec3 c=pow(pr?textureGrad(A,u,dx,dy).rgb:textureGrad(B,u,dx,dy).rgb,vec3(2.2));
      float d=length((v-mano)*vec2(ris.x/ris.y,1.))/raggio; float l=exp(-d*d); vec3 e=(vec3(.07,.085,.13)+vec3(1.22,1.1,.92)*l)*mix(.35,1.,smoothstep(0.,.12*alto,v.y-cima)); o=vec4(pow(c*e,vec3(1./2.2))+(caso(v*ris)-.5)/255.,1.); }` }); });
  sez.addEventListener('pointermove', (e) => { const r = sez.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width; ty = (e.clientY - r.top) / r.height; conMouse = 2.5; }, { passive: true }); sez.addEventListener('pointerdown', (e) => { const r = sez.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width; ty = (e.clientY - r.top) / r.height; conMouse = 4; });
  mentreVisibile(sez, { entra: () => { vistaOra = true; accendiParole(lumi, 1, '#ffdcb0'); }, esce: () => { vistaOra = false; } });
  ciclo((dt) => { if (!vistaOra) return; conMouse -= dt; if (conMouse < 0 && !ridotto) { tempo += dt; if (inPiedi()) { const r = sez.getBoundingClientRect(), p = clamp(-(r.top - innerHeight * 0.55) / r.height); tx = 0.55 + 0.26 * Math.sin(tempo * 0.7); ty = p; } else { tx = 0.5 + 0.3 * Math.sin(tempo * 0.45 - 0.4); ty = 0.42 + 0.16 * Math.sin(tempo * 0.7); } }
    const a = segui(mx, tx, 5, dt), b = segui(my, ty, 5, dt); if (Math.abs(a - mx) + Math.abs(b - my) < 1e-5) return; mx = a; my = b; q7?.set('mano', [mx, my]); if (q7) { q7.set('raggio', inPiedi() ? 0.3 : 0.42); const r = sez.getBoundingClientRect(); q7.set('cima', clamp(-r.top / r.height)); q7.set('alto', innerHeight / r.height); } illumina(sez, mx * sez.clientWidth, my * sez.clientHeight, lumi); });
  new ResizeObserver(() => { q7?.set('taglio', inPiedi() ? 0.5 : 0.62); q7?.set('piedi', inPiedi() ? 1 : 0); illumina(sez, mx * sez.clientWidth, my * sez.clientHeight, lumi); }).observe(sez); }

/* ---------- 9. avviso ---------- */
const FONDI = { rosa: ['#f27a9b', '#1b0b10'], verde: ['#0f4a36', '#e3f4e8'], crema: ['#e9dcc8', '#2b1a0c'], blu: ['#0a3da6', '#e4ecff'], palla: ['#f6f1e6', '#1d1a16'], airone: ['#16120f', '#ffdfb3'], tutte: ['#ffb45e', '#1f1006'] };
function frase() { const s = $('#quale'), a = $('#avviso'), [f, p] = FONDI[s.value]; a.style.setProperty('--fondo', f); a.style.setProperty('--penna', p); a.style.color = p; a.dataset.tono = chiarezza([1, 3, 5].map((i) => parseInt(p.slice(i, i + 2), 16))) > 0.4 ? 'chiaro' : 'scuro'; const c = getComputedStyle(s), x = document.createElement('canvas').getContext('2d'); const g = parseFloat(c.fontSize), n = s.selectedOptions[0].textContent; x.font = `500 ${g}px "Instrument Sans"`; s.style.width = Math.ceil(x.measureText(n).width - n.length * 0.045 * g + g * 0.1) + 'px'; tono(); }
$('#quale').addEventListener('change', frase); new ResizeObserver(() => frase()).observe($('#avviso'));
$('#modulo').addEventListener('submit', (e) => { e.preventDefault(); const m = $('#mail'), ok = m.value.trim() && m.checkValidity(); m.setAttribute('aria-invalid', !ok); $('#esito').textContent = ok ? 'È una prova: non abbiamo inviato né salvato niente.' : 'Controlla l’indirizzo email.'; if (!ok) m.focus(); });

/* ---------- 10. notte ---------- */
{ const sez = $('#notte'), bottone = $('#notte .tira.grande'), invito = $('#ultimo-invito'), tela = notte.tela = new Cordini($('#ultimo'));
  const buio = (si) => { html.classList.toggle('buio', si); bottone.setAttribute('aria-pressed', si); invito.textContent = si ? 'A domani.' : 'Tira l’ultimo\u00a0cordino.'; };
  tela.aggiungi({ bottone, luce: (x, y) => luceIn(x, y).map((c) => c * 0.86 + 6), dove: (W, H) => ({ x: inPiedi() ? W * 0.27 : R.x + R.w * 0.735, y: -14, l: H * (inPiedi() ? 0.5 : 0.52), palla: inPiedi() ? clamp(W * 0.2, 74, 130) : clamp(W * 0.066, 84, 128) }),
    scatta: () => { const spegni = notte.on.some(Boolean); notte.mano = true; notte.on = notte.on.map((_, i) => !spegni && i === 2); clic(1.1, 0.82); buio(spegni); quadro(); }, molla: () => clic(0.35, 1.1) });
  // scendendo, la casa si spegne una lampada alla volta: resta accesa solo quella sul mobile
  notte.scala = (p) => { notte.p = p; if (notte.mano || posto !== 'notte') return; const on = [p < 0.45, p < 0.8, true]; on.forEach((s, i) => { if (s !== notte.on[i]) { notte.on[i] = s; clic(0.5, [1.05, 0.9, 1][i]); } }); quadro(); };
  progresso(sez, notte.scala, { inizio: 'top 85%', fine: 'top 4%' });
  new IntersectionObserver((v) => { if (!v.at(-1).isIntersecting) { notte.mano = false; notte.on = [true, true, true]; buio(false); } }).observe(sez);
  ciclo(() => { if (tela.visibile && L.some((l, i) => Math.abs(l.v - (accesa(i) ? 1 : 0)) > 0.002)) tela.sporco = true; }); }

/* ---------- testata ---------- */
const testa = $('.testa'), zone = $$('main > section');
function tono() { let t = 'chiaro'; for (const z of zone) { const r = z.getBoundingClientRect(); if (r.top <= 34 && r.bottom > 34) t = z.dataset.tono; } if (testa.dataset.tono !== t) testa.dataset.tono = t; }
// Quando una sezione esce verso l'alto le sue parole passerebbero sotto le voci: scendendo la testata si toglie, torna appena si risale o arriva la sezione dopo.
{ let prima = scrollY; const esce = () => zone.some((z) => { const r = z.getBoundingClientRect(); return r.top < -40 && r.bottom > 60 && !(z.classList.contains('lunga') && r.bottom > innerHeight - 40); });
  addEventListener('scroll', () => { const y = scrollY; if (Math.abs(y - prima) > 1) testa.classList.toggle('via', y > prima && esce()); prima = y; tono(); }, { passive: true }); }
{ const v = $$('.testa nav a'), o = new IntersectionObserver((x) => x.forEach((e) => { if (e.isIntersecting) v.forEach((a) => a.toggleAttribute('aria-current', a.hash === '#' + e.target.id)); }), { rootMargin: '-45% 0px -45% 0px' }); zone.forEach((s) => o.observe(s)); }
const apri = $('.apri'), chiudi = () => { html.classList.remove('aperto'); apri.setAttribute('aria-expanded', false); apri.textContent = 'Menu'; };
apri.addEventListener('click', () => { const si = html.classList.toggle('aperto'); apri.setAttribute('aria-expanded', si); apri.textContent = si ? 'Chiudi' : 'Menu'; });
$('#voci').addEventListener('click', (e) => { if (e.target.closest('a')) chiudi(); }); addEventListener('keydown', (e) => { if (e.key === 'Escape') chiudi(); });
$('.audio').addEventListener('click', (e) => { const b = e.currentTarget; suono.muto = !suono.muto; b.setAttribute('aria-pressed', !suono.muto); b.textContent = suono.muto ? 'Suono no' : 'Suono sì'; if (!suono.muto) { sblocca(); setTimeout(() => clic(0.7), 60); } });

/* ---------- misure e avvio ---------- */
function tutto() {
  const v = inPiedi() ? 'alta' : 'stanza'; if (v !== vista) { vista = v; if (qLuce.ok) [['S', 'spenta'], ['P', 'palla'], ['A', 'airone'], ['F', 'fungo'], ['K', 'muro']].forEach(([n, f]) => qLuce.texture(n, file(f))); riserve?.forEach((im, i) => { im.src = file(['spenta', 'palla', 'airone', 'fungo'][i]); }); }
  misuraStanza(); fili.misura(); notte.tela?.misura(); scrivi();
}
Object.values(stanze).forEach((s) => new ResizeObserver(() => { if (s === stanze[posto]) tutto(); }).observe(s));
quadro(); misuraStanza();
await avvia([qLuce.pronta, document.fonts.load('500 100px "Instrument Sans"')], { avanza: (k) => $('#attesa').style.setProperty('--k', k) });
tutto(); tono(); frase();
// La prima lampada si accende da sola: si vede il filo che si tira, e si capisce come si fa.
if (ridotto) { L[1].on = true; quadro(); } else gsap.delayedCall(0.95, () => { if (L.some((l) => l.on)) return; if (posto === 'cima' && fili.visibile) fStanza[1].strappo(); else { L[1].on = true; quadro(); } });
