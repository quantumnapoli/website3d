// Timpano. Tutto corre su una linea: i pezzi che si montano, la nota da trascinare, il rumore che si spegne.
import { gsap, ridotto, telefono, dito, clamp, lerp, tratto, dolce, segui, ciclo, scorri, vaiA, progresso, quandoVicino, mentreVisibile, immagine, Sequenza, Quadro, trascina, premi, avvia, foto } from './_shared/engine/film/index.js';
import { Lastra, nota, descrivi, F_MIN, F_MAX } from './chladni.js';
import { Sabbia, Scena } from './sabbia.js';
import { Suono } from './suono.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const M = 'media/', html = document.documentElement, alPiede = window.matchMedia('(max-width:760px),(max-aspect-ratio:21/20)');
const CREMA = '#eff7ed', VIVO = '#f6b58a';
const TINTE = [
  { nome: 'Smeraldo', file: 'chiuso', rgb: [0, 0.451, 0.333], fondo: '#00694c', tono: 'crema' },
  { nome: 'Corallo', file: 'corallo', rgb: [0.95, 0.33, 0.227], fondo: '#d8432d', tono: 'scuro' },
  { nome: 'Notte', file: 'notte', rgb: [0, 0.13, 0.32], fondo: '#001a40', tono: 'crema' },
  { nome: 'Sabbia', file: 'sabbia', rgb: [0.863, 0.769, 0.651], fondo: '#d0b896', tono: 'scuro' },
];
const stato = { tinta: 0, hz: 1394 }; // si parte dal disegno con cui finisce il video: quattro diametri e due cerchi
const suono = new Suono(), lenis = scorri();

/** Canvas 2D a misura d'elemento: disegna(x, largo, alto). */
function tela(c) {
  const t = { x: c.getContext('2d'), w: 0, h: 0, visibile: false }; const mis = () => { const r = c.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); t.w = c.clientWidth || r.width; t.h = c.clientHeight || r.height; c.width = Math.round(t.w * d); c.height = Math.round(t.h * d); t.x.setTransform(d, 0, 0, d, 0, 0); t.misura?.(); };
  new ResizeObserver(mis).observe(c); mis(); mentreVisibile(c, { entra: () => { t.visibile = true; }, esce: () => { t.visibile = false; } }); t.pulisci = () => t.x.clearRect(0, 0, t.w, t.h); return t;
}
/* Legge una foto e, oltre i bordi, la continua: la coordinata rallenta senza scatti e la foto sfuma, così il fondo pieno non ha stacchi. */
const distesa = (m) => `
vec2 molle(vec2 u){ const float M=${m}; vec2 a=M*exp((u-M)/M), b=1.-M*exp((1.-M-u)/M); return mix(mix(u,a,step(u,vec2(M))),b,step(vec2(1.-M),u)); }
vec3 distesa(sampler2D s, vec2 u, vec2 dx, vec2 dy){ const float M=${m}; vec2 q=molle(u); vec3 c=textureGrad(s,q,dx,dy).rgb; vec2 f=max(M-u,u-1.+M)/M; float k=smoothstep(.3,1.5,max(f.x,f.y)); if(k<=0.) return c;
  vec3 r=vec3(0.); for(int i=-2;i<=2;i++) for(int j=-1;j<=1;j++) r+=textureLod(s,clamp(q+vec2(float(i),float(j))*.009,.006,.994),4.5).rgb; return mix(c,r/15.,k); }
vec3 distesa(sampler2D s, vec2 u){ return distesa(s,u,dFdx(u),dFdy(u)); }
float dado(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))))-.5; }`;
/* Porta il verde del prodotto a un'altra tinta: le ombre seguono la tinta nuova, i riflessi e il rame restano. */
const TINGI = `
vec3 tingi(vec3 c, vec3 t, float k){ if(k<.01) return c; vec3 da=vec3(0.,.451,.333), x=aLab(c), d=aLab(da), a=aLab(t); float cd=length(d.yz), cx=length(x.yz); float stessa=mix(1.,smoothstep(.35,.75,dot(x.yz,d.yz)/max(cx*cd,1e-4)),smoothstep(.02,.05,cx));
  float r=x.x/d.x; float e=mix(1.,.62,smoothstep(.3,.75,a.x)); float L=r<1.?a.x*pow(max(r,0.),e):mix(a.x,1.,(x.x-d.x)/(1.-d.x)); float cr=clamp(cx/cd,0.,1.15); cr=mix(cr,mix(1.,cr,.45),1.-smoothstep(1.,1.8,r)); vec3 y=daLab(vec3(L,a.yz*cr)); return mix(c,mix(c,y,stessa),k); }
/* il corallo si scurisce verso gli angoli: in alto si schiarisce, così il menu si legge */
vec3 cielo(vec3 c, vec3 t, float k){ return mix(c,vec3(.968,.341,.231),.85*k*step(.9,t.r)*step(t.g,.5)*(1.-smoothstep(.03,.18,v.y))); }`;

/* ---------- 1. Cima: otto pezzi che si montano ---------- */
const NOMI = $$('.nomi li');
const TRACCE = [ // dove sta ogni pezzo nel video: [fotogramma, x su 1280]
  [[0, 190], [30, 190], [35, 207], [40, 252], [45, 317], [50, 394], [55, 475], [60, 548], [66, 600]],
  [[0, 382], [5, 382], [10, 354], [15, 310], [20, 268], [25, 245]],
  [[0, 504], [10, 504], [15, 480], [20, 433], [25, 380], [30, 338], [35, 316], [40, 343], [45, 385]],
  [[0, 630], [15, 630], [20, 602], [25, 555], [30, 502], [35, 460], [40, 441], [45, 453], [50, 487], [55, 530]],
  [[0, 746], [20, 746], [25, 717], [30, 665], [35, 612], [40, 570], [45, 552], [50, 559], [55, 590]],
  [[0, 859], [25, 857], [30, 827], [35, 777], [40, 724], [45, 680], [50, 651], [55, 643], [60, 650]],
  [[0, 970], [25, 970], [30, 966], [35, 934], [40, 881], [45, 825], [50, 772], [55, 733], [60, 710]],
  [[0, 1118], [30, 1118], [35, 1116], [40, 1073], [45, 1006], [50, 930], [55, 857], [60, 795], [66, 752]],
];
const ENTRA = [66, 18, 36, 47, 52, 57, 60, 66], SOTTO = [0.672, 0.592, 0.59, 0.585, 0.6, 0.648, 0.6, 0.624], SOPRA = [0.313, 0.397, 0.403, 0.411, 0.397, 0.35, 0.395, 0.375];
const traccia = (i, f) => { const t = TRACCE[i]; let k = 0; while (k < t.length - 2 && f > t[k + 1][0]) k++; return lerp(t[k][1], t[k + 1][1], tratto(f, t[k][0], t[k + 1][0])) / 1280; };
const monta = new Sequenza(M + 'monta', { subito: true });
const NC = 96, corda = new Float32Array(NC), velo = new Float32Array(NC); // la fila dei pezzi è una corda: se la pizzichi l'onda passa da uno all'altro
const qCima = new Quadro($('#auricolare'), {
  texture: { S: monta, A: foto(M + 'pezzi'), B: foto(M + 'chiuso') }, valori: { posto: [0.5, 0.5], alto: 1, giro: 0, ka: 1, kb: 0, corda: Array(NC).fill(0) },
  frag: distesa('.045') + `float onda(float x){ float f=clamp(x,0.,1.)*${NC - 4}.+1.; int i=int(f); float t=f-float(i); vec4 w=vec4((1.-t)*(1.-t)*(1.-t), 3.*t*t*t-6.*t*t+4., -3.*t*t*t+3.*t*t+3.*t+1., t*t*t)/6.; float s=0.; for(int k=0;k<4;k++){ int j=clamp(i-1+k,0,${NC - 1}); s+=w[k]*corda[j/4][j%4]; } return s; }
  void main(){ vec2 P=(v-posto)*ris; float c=cos(giro), s=sin(giro); vec2 u=vec2(P.x*c+P.y*s,-P.x*s+P.y*c)/(alto*ris.y)/vec2(16./9.,1.)+.5; vec2 dx=dFdx(u), dy=dFdy(u);
    u.y-=onda(u.x)*smoothstep(.1,.27,u.y)*(1.-smoothstep(.72,.9,u.y));
    vec3 x=vec3(0.); if(ka<1.&&kb<1.) x=distesa(S,u,dx,dy); if(ka>0.) x=mix(x,distesa(A,u,dx,dy),ka); if(kb>0.) x=mix(x,distesa(B,u,dx,dy),kb); o=vec4(x+dado(gl_FragCoord.xy)/255.,1.); }`,
});
const cima = { p: 0, fot: 0, entrata: null, W: 1, H: 1, w: 1, cx: 0, cy: 0, a: 0, nomi: 0, vita: 0 };
/** Dai punti della foto (0..1) ai pixel dello schermo, con la stessa posa dello shader. */
const dove = (ux, uy) => { const dx = (ux - 0.5) * cima.w, dy = ((uy - 0.5) * cima.w * 9) / 16, c = Math.cos(cima.a), s = Math.sin(cima.a); return [cima.cx + dx * c - dy * s, cima.cy + dx * s + dy * c]; };
const h1 = $('#cima h1'), piedi = $$('.piede');
function posaCima() {
  const W = cima.W, H = cima.H, piede = alPiede.matches, f = cima.fot, fin = dolce(tratto(f, 74, 116));
  if (piede) { // telefono: la fila sta in piedi, e l'auricolare si raddrizza quando è chiuso
    const testa = piedi[0].offsetTop + piedi[0].offsetHeight + 18, fondo = H - 24, w0 = Math.min((0.98 * W * 16) / 9, (fondo - testa) / 0.891), w1 = Math.min((W * 0.8) / 0.38, H * 0.9);
    cima.w = lerp(w0, w1, fin); cima.a = (Math.PI / 2) * (1 - fin); cima.cx = W * lerp(0.4, 0.425, fin); cima.cy = lerp(testa + w0 * 0.446, H * 0.38, fin);
  } else { const w0 = Math.min(W, (H * 1.02 * 16) / 9), k = lerp(1, 1.12, fin); cima.w = w0 * k; cima.a = 0; cima.cx = W * lerp(0.5, 0.485, fin); cima.cy = H * lerp(0.53, 0.5, fin); }
  const ho = (cima.w * 9) / 16; qCima.set('posto', [cima.cx / W, cima.cy / H]); qCima.set('alto', ho / H); qCima.set('giro', cima.a); qCima.set('ka', 1 - tratto(f, 0.4, 4)); qCima.set('kb', tratto(f, 113, 119)); monta.vai(f / 119);
  if (!qCima.ok) { const r = $('#cima .riserva img'), chiuso = f > 70; if (r.dataset.c !== String(chiuso)) { r.dataset.c = chiuso; r.src = M + (chiuso ? 'chiuso.webp' : 'pezzi.webp'); } r.style.cssText = `inset:auto;left:0;top:0;width:${cima.w}px;height:${ho}px;transform:translate(${cima.cx - cima.w / 2}px,${cima.cy - ho / 2}px) rotate(${cima.a}rad)`; }
}
function misuraCima() { // il titolo è largo esattamente quanto la fila dei pezzi
  const s = $('#cima .scena'); cima.W = s.clientWidth; cima.H = s.clientHeight; const { fontStretch, opacity } = h1.style; h1.style.cssText = ''; if (!alPiede.matches) { const w = Math.min(cima.W, (cima.H * 1.02 * 16) / 9), l = cima.W / 2 + (0.0535 - 0.5) * w, largo = w * 0.892; h1.style.fontSize = '100px'; const m = h1.getBoundingClientRect().width; const g = Math.min((largo / m) * 100, cima.H * 0.11); h1.style.fontSize = g + 'px'; h1.style.left = l + 'px'; h1.style.top = Math.max(76, cima.H * 0.53 - w * 0.1055 - g * 2.05) + 'px'; } h1.style.fontStretch = fontStretch; h1.style.opacity = opacity; posaCima();
}
const filo = tela($('#filo')); filo.misura = misuraCima;
const finito = $('.finito');
function disegnaCima(t) {
  const { x, w: W, h: H } = filo, f = cima.fot, piede = alPiede.matches, uL = piede ? 0.245 : 0.742; filo.pulisci(); x.lineCap = 'butt';
  const L = cima.nomi, esce = tratto(cima.p, 0.7, 0.79), bocca = dove(0.668, 0.628), ho = (cima.w * 9) / 16;
  const alza = (u) => { const k = clamp(u, 0, 1) * (NC - 4) + 1, i = Math.floor(k); return lerp(corda[i], corda[Math.min(i + 1, NC - 1)], k - i) * ho; };
  x.strokeStyle = CREMA; x.lineWidth = 1.5; x.beginPath();
  if (piede && f < 70) { const [X] = dove(0.5, uL), Y0 = Math.round((piedi[0].offsetTop + piedi[0].offsetHeight + 14) * parseFloat(h1.style.opacity || 1)); for (let y = Y0; y <= H + 6; y += 6) x[y > Y0 ? 'lineTo' : 'moveTo'](X + alza((y - cima.cy) / cima.w + 0.5), y); x.globalAlpha = 1 - tratto(f, 60, 69); x.stroke(); x.globalAlpha = 1; }
  else { // la linea si accorcia fino alla bocca dell'auricolare e diventa suono
    const Y0 = dove(0.5, uL)[1], da = piede ? bocca[0] : lerp(0, bocca[0], dolce(esce)), Y = piede ? bocca[1] : lerp(Y0, bocca[1], dolce(esce)), A = tratto(cima.p, 0.76, 0.84) * Math.min(24, W * 0.03), quanto = piede ? tratto(cima.p, 0.72, 0.8) : 1, fine = lerp(da, W, quanto);
    if (A > 0.2) { x.strokeStyle = VIVO; x.lineWidth = 2; }
    if (quanto > 0) { for (let X = da; X <= fine; X += 3) { const d = X - da; let y = Y - (A < 0.2 ? alza((X - cima.cx) / cima.w + 0.5) : 0); if (A > 0.2) y += A * (1 - Math.exp(-d / 40)) * Math.sin(d * 0.105 - t * 0.011) * (0.35 + 0.65 * Math.sin(d * 0.013 - t * 0.0021) ** 2); x[X === da ? 'moveTo' : 'lineTo'](X, y); } x.stroke(); }
  }
  x.strokeStyle = CREMA; x.lineWidth = 1.5;
  NOMI.forEach((n, i) => {
    const u = traccia(i, f), vivo = clamp(L * 9.5 - (i === 0 ? 0 : i) * 1.05) * (1 - tratto(f, ENTRA[i] - 4, ENTRA[i] + 1)), o = alza(u); n.style.opacity = vivo; if (!vivo) return;
    if (piede) { const [X, Y] = dove(u, uL), [a] = dove(u, SOPRA[i]); n.style.transform = `translate(${X + 14 + o}px,${Y}px) translateY(-50%)`; x.beginPath(); x.moveTo(lerp(X, a + 8, vivo) + o, Y); x.lineTo(X + 6 + o, Y); x.stroke(); }
    else { const [X, Y] = dove(u, uL), b = dove(u, SOTTO[i])[1] + 12; n.style.transform = `translate(${X}px,${Y + 14 - o}px) translateX(-50%)`; x.beginPath(); x.moveTo(X, Y - o); x.lineTo(X, lerp(Y, b, vivo) - o); x.stroke(); }
  });
}
// l'onda: equazione della corda, smorzata; mouse e dito la pizzicano
{ let px = null, py = 0; const zona = $('#cima .scena'); zona.addEventListener('pointermove', (e) => { if (cima.fot > 60 || !cima.nomi) return; const r = zona.getBoundingClientRect(), X = e.clientX - r.left, Y = e.clientY - r.top, piede = alPiede.matches, u = piede ? (Y - cima.cy) / cima.w + 0.5 : (X - cima.cx) / cima.w + 0.5, fuori = piede ? (X - cima.cx) / ((cima.w * 9) / 16) : (Y - cima.cy) / ((cima.w * 9) / 16);
    if (px !== null && Math.abs(fuori) < 0.3) { const m = clamp(((piede ? e.clientY - py : e.clientX - px) || 0) / 60, -1, 1), n = clamp((piede ? -(e.clientX - px) : e.clientY - py) / 60, -1, 1); pizzica(u, Math.abs(m) * 0.17 - n * 0.2); } px = e.clientX; py = e.clientY; }, { passive: true }); zona.addEventListener('pointerleave', () => { px = null; }); }
function pizzica(u, forza, largo = 0.05) { if (ridotto) return; for (let i = 0; i < NC; i++) { const d = ((i - 1) / (NC - 4) - u) / largo; velo[i] += forza * Math.exp(-d * d); } cima.vita = 5; }
function ondeggia(dt) { if (cima.vita <= 0) return false; cima.vita -= dt; const n = 4, h = dt / n; for (let s = 0; s < n; s++) { for (let i = 1; i < NC - 1; i++) velo[i] += ((corda[i - 1] - 2 * corda[i] + corda[i + 1]) * 5200 - corda[i] * 26) * h; for (let i = 1; i < NC - 1; i++) { velo[i] *= 1 - 2.6 * h; corda[i] = clamp(corda[i] + velo[i] * h, -0.035, 0.035); } } if (cima.vita <= 0) { corda.fill(0); velo.fill(0); } return true; }
progresso($('#cima'), (p) => {
  cima.p = p; if (cima.entrata && p > 0.004) { cima.entrata.kill(); cima.entrata = null; cima.nomi = 1; } if (!cima.entrata) cima.fot = tratto(p, 0.05, 0.7) * 119; cima.sporca = true;
  h1.style.opacity = 1 - tratto(p, 0.44, 0.52); piedi.forEach((q) => { q.style.opacity = 1 - tratto(p, 0.02, 0.07); });
  const k = tratto(p, 0.72, 0.8); finito.style.opacity = k; finito.style.visibility = k ? 'visible' : 'hidden'; finito.style.setProperty('--l', k); $('h2', finito).style.fontStretch = lerp(75, 125, dolce(tratto(p, 0.72, 0.84))) + '%';
});
ciclo((dt, t) => { if (!filo.visibile) return; const onda = ondeggia(dt); if (onda) qCima.set('corda', Array.from(corda)); if (cima.sporca || onda || cima.entrata || cima.p > 0.7) { cima.sporca = false; posaCima(); disegnaCima(t); } });

/* ---------- 2 e 3. Il disco grande e la nota ---------- */
const sabbiaVideo = new Sequenza(M + 'membrana', { subito: false, inerzia: 0.08 });
const rame = { p: 0, x: 0.62, meta: 0.62, forza: 0, tiene: false, provato: false, attesa: 0.6, giro: 0, pronta: false, vista: false };
const LF = Math.log(F_MIN), LR = Math.log(F_MAX) - LF; const aHz = (x) => Math.exp(LF + clamp(x) * LR), aX = (hz) => (Math.log(hz) - LF) / LR; rame.x = rame.meta = aX(1394);
let lastra, sabbia, scena; const leva = $('#leva'), gesto = $('.gesto'), invito = $('.invito'), lettura = $('.lettura'), passi = $$('.passo'), linea = tela($('#corda')), pomo = $('#pomo');
quandoVicino($('#rame'), async () => {
  sabbiaVideo.carica(); lastra = new Lastra(telefono ? 112 : 144); lastra.suona(aHz(rame.x)); sabbia = new Sabbia(lastra, telefono ? 11000 : 21000); scena = new Scena($('#disco'), { video: sabbiaVideo, lastra, disco: null }); scena.misura = inquadra;
  scena.disco(await immagine(foto(M + 'disco-taglio'))); rame.pronta = true; inquadra(); if (rame.leggi) leggiNota(true);
}, '160% 0px');
/** Dal punto di vista del video fin sopra il disco. */
function inquadra() {
  if (!scena?.largo) return; const W = scena.largo, H = scena.alto, piede = alPiede.matches, p = rame.p; const k = !scena.ok ? 1 : ridotto ? (p > 0.44 ? 1 : 0) : dolce(tratto(p, 0.45, 0.66));
  const hf = piede ? H * 0.6 : Math.max(H, (W * 9) / 16), cx = W / 2, cy = piede ? H * 0.64 : Math.max(H * 0.7, 200 + 0.422 * hf); scena.foto = { cx, cy, h: hf };
  const C0 = [cx + (0.4998 - 0.5) * hf * (16 / 9), cy + (0.4561 - 0.5) * hf], F0 = 0.8486 * hf, su = invito.offsetTop + invito.offsetHeight, giu = lettura.offsetTop, F1 = piede ? Math.min(W * 0.455, (giu - su) / 2 - 16) : Math.min(H * 0.365, W * 0.25), C1 = [W / 2, piede ? (su + giu) / 2 : H * 0.452];
  scena.cam = { cx: lerp(C0[0], C1[0], k), cy: lerp(C0[1], C1[1], k), f: Math.exp(lerp(Math.log(F0), Math.log(F1), k)), phi: 1.0314 * (1 - k), s: 0.0975 * (Math.sin(1.0314 * (1 - k)) / Math.sin(1.0314)) };
  scena.sale = k; scena.vivo = tratto(p, 0.415, 0.45); scena.grana = lerp(0.0064, piede ? 0.0125 : 0.0088, k); scena.sporco = true;
}
progresso($('#rame'), (p) => {
  rame.p = p; sabbiaVideo.vai(tratto(p, 0.03, 0.4)); inquadra();
  const a = [1 - tratto(p, 0.15, 0.18), tratto(p, 0.19, 0.22) * (1 - tratto(p, 0.44, 0.48))]; passi.forEach((q, i) => { q.style.opacity = a[i]; q.style.visibility = a[i] ? 'visible' : 'hidden'; }); $('h2', passi[1]).style.fontStretch = lerp(75, 125, dolce(tratto(p, 0.19, 0.27))) + '%';
  const g = tratto(p, 0.61, 0.68); gesto.style.opacity = g; gesto.style.visibility = g ? 'visible' : 'hidden'; leva.style.visibility = g > 0.5 ? 'visible' : 'hidden'; rame.attivo = g > 0.5; if (!rame.attivo && rame.tiene) molla();
});
const elNota = $('#nota'), elHz = $('#hz'), elFig = $('#figura');
function leggiNota(forza) {
  const hz = Math.round(aHz(rame.x)); if (hz === rame.letto && !forza) return; rame.letto = hz; const m = lastra.vicino(hz), giusto = Math.abs(m.hz / hz - 1) < 0.012, [a, b] = nota(hz).split(' ');
  elNota.firstElementChild.textContent = a; elNota.lastElementChild.textContent = b || ''; elNota.firstElementChild.style.fontStretch = lerp(125, 75, clamp(rame.x)) + '%'; elHz.textContent = `${hz} hertz`; const dice = giusto ? descrivi(m) : 'a metà fra due disegni'; elFig.textContent = dice;
  leva.setAttribute('aria-valuenow', hz); leva.setAttribute('aria-valuetext', `${nota(hz)}, ${hz} hertz, ${dice}`);
}
const tacche = () => tacche.v || (tacche.v = lastra?.modi.filter((m) => m.n && m.hz > F_MIN && m.hz < F_MAX));
/** Le note che danno un disegno pulito attirano la manopola. */
const calamita = (x, raggio) => { const v = tacche().map((m) => aX(m.hz)).reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a)); return Math.abs(v - x) < raggio ? v : x; };
const margine = () => Math.max(28, linea.w * 0.028), xPomo = (x) => margine() + x * (linea.w - margine() * 2);
function disegnaCorda(t) {
  const { x, w: W, h: H } = linea, Y = H / 2; linea.pulisci(); const X0 = xPomo(rame.x), A = rame.forza * lerp(34, 13, rame.x), n = Math.round(lerp(3, 54, rame.x)), f = Math.cos(t * 0.021);
  x.strokeStyle = CREMA; x.lineWidth = 1.5; x.beginPath(); for (const m of tacche()) { const X = xPomo(aX(m.hz)); x.moveTo(X, Y + 5); x.lineTo(X, Y + 13); } x.stroke();
  x.beginPath(); x.strokeStyle = A > 0.6 ? VIVO : CREMA; x.lineWidth = A > 0.6 ? 2 : 1.5; for (let X = 0; X <= W + 3; X += 3) x[X ? 'lineTo' : 'moveTo'](X, Y + (A > 0.2 ? A * Math.sin((Math.PI * n * X) / W) * f * Math.min(1, Math.sin((Math.PI * X) / W) * 2.2) : 0)); x.stroke();
  const y = A * Math.sin((Math.PI * n * X0) / W) * f * 0.35; pomo.style.transform = `translate(${X0}px,${y}px)`;
}
function molla() { rame.tiene = false; rame.coda = 1.1; suono.lascia(); if (rame.provato) { rame.meta = calamita(rame.meta, 0.035); stato.hz = Math.round(aHz(rame.meta)); aggiorna(); } }
{ const metti = (X) => { rame.meta = calamita(clamp((X - margine()) / (linea.w - margine() * 2)), 0.007); };
  const via = () => { rame.provato = true; rame.auto = null; };
  trascina(leva, { passoTasti: 1, inizio: (g) => { via(); suono.sveglia(); metti(g.x); rame.tiene = true; suono.nota(aHz(rame.meta)); }, muovi: (g) => {
    if (g.tasto) { via(); suono.sveglia(); rame.meta = clamp(rame.meta + g.dx / 57); const vic = tacche().map((m) => aX(m.hz)).find((x) => Math.abs(x - rame.meta) < 1 / 120); if (vic !== undefined) rame.meta = vic; suono.nota(aHz(rame.meta)); rame.battuta = 0.75; return; } metti(g.x); }, fine: () => { suono.sveglia(); molla(); } });
  leva.addEventListener('keydown', (e) => { const t = tacche(), qui = aHz(rame.meta); let m; if (e.key === 'PageUp') m = t.find((k) => k.hz > qui * 1.004); if (e.key === 'PageDown') m = t.filter((k) => k.hz < qui * 0.996).at(-1); if (e.key === 'Home') m = t[0]; if (e.key === 'End') m = t.at(-1); if (!m) return; e.preventDefault(); via(); suono.sveglia(); rame.meta = aX(m.hz); suono.nota(m.hz); rame.battuta = 0.9; });
  ['touchend', 'click'].forEach((k) => leva.addEventListener(k, () => suono.sveglia(), { passive: true })); }
const DEMO = [1394, 518, 1869, 719, 1097, 345, 1503, 945]; // finché nessuno prova, il disco cambia nota da solo e in silenzio
ciclo((dt, t) => {
  if (!rame.pronta || !linea.visibile) { if (rame.pronta && scena.canvas.getBoundingClientRect().bottom > 0 && scena.canvas.getBoundingClientRect().top < innerHeight && (scena.sporco || (sabbiaVideo.attuale && scena.verVideo !== sabbiaVideo.versione))) scena.disegna(sabbia); return; }
  if (rame.battuta > 0) { rame.battuta -= dt; rame.tieneTasto = true; if (rame.battuta <= 0) { rame.tieneTasto = false; molla(); } }
  rame.coda = Math.max(0, (rame.coda || 0) - dt); const suona = rame.tiene || rame.tieneTasto || rame.coda > 0;
  if (rame.attivo && !rame.provato && !ridotto) { rame.attesa -= dt; if (rame.attesa <= 0) { rame.giro++; rame.auto = { da: rame.meta, a: calamita(aX(DEMO[rame.giro % DEMO.length]), 0.05), k: 0 }; rame.attesa = 4.4; } if (rame.auto) { rame.auto.k = Math.min(1, rame.auto.k + dt / 1.1); rame.meta = lerp(rame.auto.da, rame.auto.a, dolce(rame.auto.k)); } }
  const autoOn = !rame.provato && rame.auto && rame.attesa > 1.7; rame.x = Math.abs(rame.meta - rame.x) < 2e-5 ? rame.meta : segui(rame.x, rame.meta, 16, dt); rame.forza = segui(rame.forza, suona ? 1 : autoOn ? 0.85 : 0, suona || autoOn ? 11 : 1.7, dt); if (rame.forza < 0.004) rame.forza = 0;
  if (rame.tiene || rame.tieneTasto) suono.segui(aHz(rame.x)); if (scena.vivo > 0) { const hz = aHz(rame.x); if (Math.abs(hz / lastra.hz - 1) > 2e-4) lastra.suona(hz); leggiNota(); }
  scena.fase += dt * lerp(9, 17, rame.x); scena.forza = rame.forza; const mossi = scena.vivo > 0 && (rame.forza > 0 || sabbia.mossi) ? sabbia.passo(dt, rame.forza) : 0;
  if (scena.sporco || mossi || rame.forza || (sabbiaVideo.attuale && scena.verVideo !== sabbiaVideo.versione)) scena.disegna(sabbia); if (rame.attivo) disegnaCorda(t);
});
/* un solo interruttore, scritto dove serve */
const voci = $$('[data-suono]'); voci.forEach((b) => b.addEventListener('click', () => { suono.accendi(!suono.acceso); suono.sveglia(); voci.forEach((k) => { k.setAttribute('aria-pressed', suono.acceso); k.textContent = suono.acceso ? 'Suono acceso' : 'Suono spento'; }); }));

/* ---------- 4. Bobina: la linea entra nel filo di rame ---------- */
const segnale = tela($('#segnale')), fotoBobina = $('#bobina .foto');
ciclo((dt, t) => {
  if (!segnale.visibile || (ridotto && segnale.fatto === segnale.w)) return; segnale.fatto = segnale.w; const { x, w: W, h: H } = segnale; segnale.pulisci();
  const b = fotoBobina, bw = b.offsetWidth, bh = b.offsetHeight, s = Math.max(bw / 2200, bh / 1235), ox = b.offsetLeft + (bw - 2200 * s) / 2, oy = b.offsetTop + (bh - 1235 * s) / 2, px = ox + 1202 * s, py = oy + 700 * s, y0 = alPiede.matches ? py - 46 * s : H * 0.5, g = Math.min(150, px * 0.42), xc = px - g;
  const tr = () => { x.beginPath(); const T = ridotto ? 900 : t; for (let X = -4; X <= xc; X += 3) { const k = clamp((xc - X) / 90) * clamp((X + 30) / 60 + 0.4), pac = Math.max(0, Math.sin((X - T * 0.24) * 0.0088)) ** 2; const y = y0 + Math.min(30, H * 0.034) * k * pac * Math.sin((X - T * 0.24) * 0.092); x[X < 0 ? 'moveTo' : 'lineTo'](X, y); } x.bezierCurveTo(xc + g * 0.62, y0, px - 40 * s, py - 53 * s, px, py); x.quadraticCurveTo(px + 24 * s, py + 32 * s, px + 52 * s, py + 62 * s); }; // sopra il filo della foto si dissolve
  const sfuma = (c) => { const d = x.createLinearGradient(px + 10 * s, py + 13 * s, px + 46 * s, py + 56 * s); d.addColorStop(0, c); d.addColorStop(1, c + '00'); return d; };
  const sp = 9.5 * s; x.lineCap = 'round'; x.lineJoin = 'round'; for (const [l, c, d] of [[sp, '#6e2c12', 0], [sp * 0.74, '#b9602f', -sp * 0.08], [sp * 0.42, '#e59a68', -sp * 0.16], [sp * 0.16, '#ffe0c0', -sp * 0.24]]) { x.save(); x.translate(0, d); x.lineWidth = Math.max(l, 0.8); x.strokeStyle = sfuma(c); tr(); x.stroke(); x.restore(); }
});

/* ---------- 5. Rumore: il bordo della foto è l'onda del rumore ---------- */
const bordo = tela($('#bordo')), binario = $('.binario'), posti = $$('.posti > div'), tappa = $('#tappa'), dice = $('#tappa span'), scenaR = $('#rumore .scena'); const TIPI = ['bar', 'pioggia', 'treno', 'russa']; const rum = { s: 0, q: 0, on: false, ora: 0, provato: false, giro: 0 };
progresso($('#rumore'), (p) => { const k = p * 3, i = Math.floor(k), f = dolce(tratto(k - i, 0.28, 0.72)); rum.s = Math.min(3, i + f); binario.style.transform = `translate3d(${-rum.s * 100}vw,0,0)`; const n = Math.round(rum.s); if (n !== rum.ora) { if (rum.on) lasciaRumore(); rum.ora = n; rum.giro = 0; posti.forEach((d, j) => d.classList.toggle('vivo', j === n)); } });
const h01 = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }, liscio = (x) => { const i = Math.floor(x), f = x - i; return lerp(h01(i), h01(i + 1), f * f * (3 - 2 * f)) * 2 - 1; };
const ONDE = {
  bar: (x, t) => { let s = 0; for (let k = 0; k < 3; k++) s += Math.sin(x * (0.055 + k * 0.031) - t * (5 + k * 1.7)) * Math.max(0, liscio(x * 0.008 + k * 9 - t * (1.1 + k * 0.3)) + 0.25); return s * 0.75; },
  pioggia: (x, t) => { const q = Math.floor(t * 18); return (liscio(x * 0.17 + q * 31.7) * 0.75 + liscio(x * 0.43 + q * 17.3) * 0.5) * (0.55 + 0.45 * liscio(x * 0.012 + t * 0.9)); },
  treno: (x, t) => { const u = ((((x * 0.0021 + t * 0.62) % 1) + 1) % 1), c = Math.exp(-(((u - 0.3) / 0.045) ** 2)) + Math.exp(-(((u - 0.47) / 0.045) ** 2)); return Math.sin(x * 0.012 + t * 5) * 0.28 + Math.sin(x * 0.13) * c * 1.15; },
  russa: (x, t) => { const u = Math.sin(x * 0.0052 + t * 1.5), k = Math.max(0, u) ** 1.6; return Math.sin(x * 0.105 + t * 10) * k * 1.1 + Math.sin(x * 0.02 + t) * 0.08; },
};
ciclo((dt, t) => {
  if (!bordo.visibile) return; if (!rum.provato && !ridotto) rum.giro = (rum.giro + dt) % 6; const solo = !rum.provato && rum.giro > 3.4 && rum.giro < 5; tappa.classList.toggle('mostra', solo); rum.q = segui(rum.q, rum.on || solo ? 1 : 0, rum.on || solo ? 3.1 : 5, dt); const { x, w: W, h: H } = bordo, Y = 110, T = ridotto ? 1.3 : t / 1000, amp = Math.min(46, W * 0.075), xk = W / 2, R = rum.q * W * 0.72; bordo.pulisci();
  const y = (X) => { const g = X / W + rum.s, i = clamp(Math.floor(g), 0, 3), f = g - i; return Y + ONDE[TIPI[i]](X, T) * amp * clamp(Math.min(f, 1 - f) * 14) * clamp((Math.abs(X - xk) - 44) / 60) * (1 - tratto(R - Math.abs(X - xk), 0, W * 0.1)); };
  x.beginPath(); x.moveTo(0, H + 2); const P = telefono ? 2 : 3; for (let X = 0; X <= W + P; X += P) x.lineTo(X, y(X)); x.lineTo(W + 4, H + 2); x.fillStyle = '#00382a'; x.fill();
  x.beginPath(); for (let X = 0; X <= W + P; X += P) x[X ? 'lineTo' : 'moveTo'](X, y(X)); x.strokeStyle = VIVO; x.lineWidth = 2; x.stroke();
});
function lasciaRumore() { if (!rum.on) return; rum.on = false; suono.sveglia(); suono.apre(); scenaR.classList.remove('quieto'); dice.textContent = 'Tieni premuto e ascolta'; }
premi(tappa, { giu: () => { rum.on = rum.provato = true; suono.sveglia(); suono.chiude(TIPI[rum.ora]); scenaR.classList.add('quieto'); dice.textContent = 'Così, con i Timpano'; }, su: lasciaRumore });
mentreVisibile($('#rumore'), { entra() {}, esce: () => { lasciaRumore(); suono.zitto(); } });

/* ---------- 6. Tinte: il colore esce dall'auricolare come un'onda ---------- */
let qTinta; const scale = $$('.scale button'); const tin = { ora: 0, scelto: false, tw: null, k: { v: 1 } };
quandoVicino($('#tinte'), () => {
  const T = {}; TINTE.forEach((c, i) => { T['T' + i] = foto(M + c.file); });
  qTinta = new Quadro($('#tinta'), { texture: T, valori: { da: 0, a: 0, k: 1, posto: [0.5, 0.5], alto: 1 }, frag: distesa('.12') + `vec3 T(float i, vec2 u, vec2 x, vec2 y){ if(i<.5) return distesa(T0,u,x,y); if(i<1.5) return mix(distesa(T1,u,x,y),vec3(.968,.341,.231),.85*(1.-smoothstep(.03,.18,v.y))); if(i<2.5) return distesa(T2,u,x,y); return distesa(T3,u,x,y); }
    void main(){ vec2 u=(v-posto)*vec2(ris.x/ris.y/(16./9.),1.)/alto+.5, dx=dFdx(u), dy=dFdy(u); vec2 b=(u-vec2(.668,.628))*vec2(16./9.,1.); float d=length(b), R=k*2.1-.02; float e=d-R; vec2 n=b/max(d,1e-4)/vec2(16./9.,1.);
      float on=step(k,.9999)*smoothstep(0.,.06,k); float tr=e<0.?exp(e*5.)*sin(e*62.):exp(-e*26.)*sin(e*62.); vec2 q=u-n*tr*.0135*on*smoothstep(.02,.12,d); vec3 x=T(a,q,dx,dy); if(on>0.&&e>-.004){ float aa=fwidth(e); x=mix(x,T(da,q,dx,dy),smoothstep(-aa,aa,e)); }
      x*=1.+tr*.07*on; o=vec4(x+dado(gl_FragCoord.xy)/255.,1.); }` });
  const mis = () => { const s = $('#tinte'), W = s.clientWidth, H = s.clientHeight, piede = alPiede.matches; const w = piede ? (W * 0.86) / 0.385 : Math.max(W * 1.12, H * 1.7); qTinta.set('alto', (w * 9) / 16 / H); qTinta.set('posto', piede ? [0.485, 0.47] : [0.485, 0.455]); qTinta.sporco = true; }; new ResizeObserver(mis).observe($('#tinte')); mis();
});
function tingi(i) {
  if (i === tin.ora) return; const prima = tin.ora; tin.ora = i; stato.tinta = i; scale.forEach((b, j) => { b.setAttribute('aria-checked', j === i); b.tabIndex = j === i ? 0 : -1; }); const s = $('#tinte'); s.style.background = TINTE[i].fondo; $('.riserva', s).src = M + TINTE[i].file + '.webp';
  setTimeout(() => { s.dataset.tono = TINTE[i].tono; tono(); }, ridotto || !qTinta?.ok ? 0 : 420); aggiorna(); if (!qTinta?.ok) return; tin.tw?.kill(); tin.k.v = 0; qTinta.set('da', prima); qTinta.set('a', i); qTinta.set('k', 0); tin.tw = gsap.to(tin.k, { v: 1, duration: ridotto ? 0.01 : 2.1, ease: 'power1.inOut', onUpdate: () => qTinta.set('k', tin.k.v) });
}
scale.forEach((b, i) => { b.addEventListener('click', () => { tin.scelto = true; tingi(i); }); b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); tin.scelto = true; const k = (i + d + 4) % 4; tingi(k); scale[k].focus({ preventScroll: true }); }); });
$('#tinta').addEventListener('click', () => { tin.scelto = true; tingi((tin.ora + 1) % 4); });
{ let att = 0, vista = false; new IntersectionObserver((v) => { vista = v[0].isIntersecting; }, { threshold: 0.6 }).observe($('#tinte')); ciclo((dt) => { if (!vista || tin.scelto || ridotto || !qTinta) return; att += dt; if (att > (tin.ora ? 3.6 : 1.5)) { att = 0; tingi((tin.ora + 1) % 4); if (!tin.ora) tin.scelto = true; } }); }

/* ---------- 7. Custodia: il coperchio gira sulla cerniera ---------- */
let qCust; const cust = { v: 0, su: false, tw: null, toccata: false }, cop = $('#coperchio');
quandoVicino($('#custodia'), () => {
  qCust = new Quadro($('#astuccio'), { texture: { K: foto(M + 'custodia-chiusa'), O: foto(M + 'custodia-aperta'), P: M + 'custodia-base.webp', Q: M + 'custodia-maschere.webp' }, valori: { ang: 0, posto: [0.5, 0.5], alto: 1, tinta: TINTE[stato.tinta].rgb, k: stato.tinta ? 1 : 0 },
    frag: distesa('.12') + TINGI + `const vec2 DIM=vec2(2200.,1235.), C=vec2(1190.,652.), H=vec2(480.,90.); const float FINE=1.501; vec2 Dv(float a){ return cos(a)*vec2(-225.,141.)+sin(a)*vec2(0.,-356.); }
    vec2 gira(vec2 px, float da, float a){ return (C+mat2(H,Dv(da))*inverse(mat2(H,Dv(a)))*(px-C))/DIM; }
    void main(){ vec2 u=(v-posto)*vec2(ris.x/ris.y/(16./9.),1.)/alto+.5; vec2 dx=dFdx(u), dy=dFdy(u); float a=ang*FINE; vec3 c=distesa(O,u,dx,dy); float via=0.; for(int i=0;i<8;i++) via=max(via,texture(Q,u+vec2(cos(float(i)*.785),sin(float(i)*.785)*1.78)*.0042).r); c=mix(c,textureLod(P,u,0.).rgb,max(via,texture(Q,u).r)); vec2 px=u*DIM;
      if(a<.36){ vec2 q=gira(px,0.,a); c=mix(c,textureGrad(K,q,dx,dy).rgb*(1.+a*.5),texture(Q,q).g); } else if(a>.6){ vec2 q=gira(px,FINE,a); c=mix(c,textureGrad(O,q,dx,dy).rgb*mix(.72,1.,smoothstep(.5,1.4,a)),texture(Q,q).r); }
      else { vec2 q=(px-C-vec2(0.,-26.)); float h=clamp(q.x/H.x,-.52,.52); vec2 e=q-vec2(h*H.x,h*H.y); float m=1.-smoothstep(30.,34.,length(e*vec2(.7,1.))); vec3 b=mix(vec3(0.,.17,.11),vec3(.1,.5,.37),(1.-smoothstep(-26.,4.,e.y))*.8); c=mix(c,b,m); }
      c=mix(c,distesa(K,u,dx,dy),1.-smoothstep(0.,.05,a)); c=mix(c,distesa(O,u,dx,dy),smoothstep(FINE-.03,FINE,a)); c=cielo(tingi(c,tinta,k),tinta,k); o=vec4(c+dado(gl_FragCoord.xy)/255.,1.); }` });
  const mis = () => { const s = $('#custodia'), W = s.clientWidth, H = s.clientHeight, piede = alPiede.matches; const w = piede ? Math.min((W * 0.88) / 0.36, H * 1.12) : Math.max(W * 1.06, H * 1.62); qCust.set('alto', (w * 9) / 16 / H); qCust.set('posto', piede ? [0.51, H < 740 ? 0.6 : 0.56] : [0.74, 0.46]); qCust.sporco = true; }; new ResizeObserver(mis).observe($('#custodia')); mis();
});
function coperchio(si) { if (cust.su === si) return; cust.su = si; cop.textContent = si ? 'Chiudi' : 'Apri'; cop.setAttribute('aria-pressed', si); $('#custodia .riserva').src = M + (si ? 'custodia-aperta' : 'custodia-chiusa') + '.webp'; suono.scatto(si); cust.tw?.kill(); cust.tw = gsap.to(cust, { v: si ? 1 : 0, duration: ridotto ? 0.01 : si ? 0.85 : 0.6, ease: si ? 'back.out(1.25)' : 'power3.in', onUpdate: () => qCust?.ok && qCust.set('ang', Math.min(cust.v, 1.04)) }); }
[cop, $('#astuccio')].forEach((e) => e.addEventListener('click', () => { cust.toccata = true; coperchio(!cust.su); }));
new IntersectionObserver((v) => { if (v[0].isIntersecting && !cust.toccata) setTimeout(() => !cust.toccata && coperchio(true), 700); }, { threshold: 0.65 }).observe($('#custodia'));

/* ---------- 8. Pezzi: la stessa fila, da vicino ---------- */
const PEZZI = [
  ['Guscio', 0.148, 0.672, 'Due metà lucide a incastro. Si pulisce con un panno asciutto.'],
  ['Circuito', 0.298, 0.592, 'Riceve la musica dal telefono e la passa alla bobina.'],
  ['Batteria', 0.393, 0.59, 'Si ricarica nella custodia. È la prima a stancarsi, e si cambia.'],
  ['Bobina', 0.492, 0.585, 'Filo di rame arrotolato stretto. È il motore.'],
  ['Anello', 0.583, 0.6, 'Tiene la bobina al centro e chiude il collo dell’auricolare.'],
  ['Membrana', 0.671, 0.648, 'Il velo di rame che vibra. È l’unico pezzo che senti.'],
  ['Retina', 0.757, 0.6, 'Ferma la polvere prima che arrivi al rame. Si spazzola a secco.'],
  ['Gommino', 0.873, 0.624, 'Si sfila e si lava con acqua e sapone. In tre misure.'],
];
const TAGLI = [[0.0493, 0.2493], [0.2548, 0.3406], [0.3498, 0.4357], [0.4415, 0.5398], [0.545, 0.6181], [0.6235, 0.7153], [0.724, 0.788], [0.7953, 0.9488]]; // dove comincia e finisce ogni pezzo nel foglio dei ritagli
{ const corsa = $('.corsa'), assi = $('.assi'), scheda = $('.scheda'), sez = $('#pezzi'), st = { x: PEZZI[5][1], meta: PEZZI[5][1], i: -1, vista: false, preso: false, w: 1, h: 1, mosso: 0, messo: -1, attesa: 0.9 };
  const pz = TAGLI.map(([a, z]) => { const o = document.createElement('div'), n = document.createElement('i'); o.style.cssText = `left:${a * 100}%;width:${(z - a) * 100}%`; n.style.cssText = `background-size:${100 / (z - a)}% 100%;background-position:${(a / (1 - (z - a))) * 100}% 0`; o.append(n); corsa.append(o); return { o, n, c: (a + z) / 2 }; });
  const b = PEZZI.map(([n], i) => { const k = document.createElement('button'); k.type = 'button'; k.textContent = n; k.setAttribute('role', 'tab'); k.setAttribute('aria-controls', 'scheda'); assi.append(k); k.addEventListener('click', () => { st.meta = PEZZI[i][1]; }); k.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const j = clamp(i + d, 0, 7); st.meta = PEZZI[j][1]; b[j].focus({ preventScroll: true }); }); return k; });
  const vicino = (x) => PEZZI.reduce((a, p, i) => (Math.abs(p[1] - x) < Math.abs(PEZZI[a][1] - x) ? i : a), 0);
  /** Il pezzo al centro si ingrandisce e gli altri gli fanno posto, come sotto una lente. */
  const posa = () => { const { w, h } = st, W = sez.clientWidth, H = sez.clientHeight, piede = alPiede.matches, Y = (piede ? 0.43 : 0.45) * H, L = (parseFloat(getComputedStyle(sez).getPropertyValue('--linea')) / 100) * H, g = piede ? 0.16 : 0.14; corsa.style.transform = `translate3d(${W / 2 - st.x * w}px,${Y - 0.494 * h}px,0)`;
    PEZZI.forEach((p, i) => { const d = (p[1] - st.x) / 0.052, q = Math.exp(-d * d), k = 1 + g * q, sp = Math.tanh(d * 1.3) * w * 0.0105, dx = sp + (pz[i].c - p[1]) * w * (k - 1); pz[i].o.style.transform = `translate3d(${dx}px,0,0) scale(${k})`; b[i].style.transform = `translateX(calc(${W / 2 + (p[1] - st.x) * w + sp}px - 50%))`; b[i].style.setProperty('--t', Math.max(6, L - (Y + (p[2] - 0.494) * h * k) - 14) + 'px'); });
    const i = vicino(st.preso ? st.x : st.meta); if (i !== st.i) { st.i = i; b.forEach((k, j) => { k.setAttribute('aria-selected', j === i); k.tabIndex = j === i ? 0 : -1; }); $('h3', scheda).textContent = PEZZI[i][0]; $('p', scheda).textContent = PEZZI[i][3]; if (!ridotto && st.vista) gsap.fromTo($('h3', scheda), { fontStretch: '80%' }, { fontStretch: '125%', duration: 0.7, ease: 'expo.out' }); } };
  /** Il pezzo vecchio cade, quello nuovo scende al suo posto. */
  const cambia = (i) => { st.messo = i; if (ridotto) return; const n = pz[i].n, H = sez.clientHeight; gsap.killTweensOf(n); gsap.timeline().to(n, { y: H * 0.42, rotation: i % 2 ? 11 : -11, duration: 0.42, ease: 'power2.in' }).to(n, { opacity: 0, duration: 0.14, ease: 'none' }, 0.28).set(n, { y: -H * 0.6, rotation: 0, opacity: 1 }).to(n, { y: 0, duration: 0.7, ease: 'back.out(1.15)' }); };
  const mis = () => { const W = sez.clientWidth, H = sez.clientHeight; st.w = alPiede.matches ? Math.min(W * 3.5, H * 1.65) : Math.max(W * 1.25, Math.min(W * 1.9, H * 3.05)); st.h = (st.w * 9) / 16; corsa.style.width = st.w + 'px'; corsa.style.height = st.h + 'px'; posa(); }; new ResizeObserver(mis).observe(sez); mis();
  new IntersectionObserver((v) => { st.vista = v[0].isIntersecting; }, { threshold: 0.5 }).observe(sez);
  trascina($('#presa'), { inizio: () => { st.preso = true; st.mosso = 0; }, muovi: (g) => { st.mosso += Math.abs(g.dx); st.x = clamp(st.x - g.dx / st.w, 0.1, 0.92); st.meta = st.x; posa(); }, fine: (g) => { st.preso = false; if (st.mosso < 6) { const i = vicino(st.x + (g.x - innerWidth / 2) / st.w); if (i === st.i) cambia(i); st.meta = PEZZI[i][1]; return; } const i = vicino(st.x), v = -g.vx; st.meta = PEZZI[clamp(Math.abs(v) > 0.35 && vicino(st.x - (v * 60) / st.w) === i ? i + Math.sign(v) * (Math.sign(v) === Math.sign(st.x - PEZZI[i][1]) || Math.abs(v) > 0.7 ? 1 : 0) : i, 0, 7)][1]; } });
  ciclo((dt) => { if (!st.vista || st.preso) return; if (Math.abs(st.x - st.meta) > 4e-5) { st.x = ridotto ? st.meta : segui(st.x, st.meta, 6.5, dt); posa(); } if (st.messo !== st.i && Math.abs(st.x - st.meta) < 0.012) { st.attesa -= dt; if (st.attesa <= 0) { st.attesa = 0.12; cambia(st.i); } } }); }

/* ---------- 9. Domande: la parola è scritta con la sabbia ---------- */
{ const c = $('#parola'), t = { x: c.getContext('2d') }, sez = $('#domande'), titolo = $('#domande h2'); let n = 0, P, D, gr = [], vive = 0, parte = false, vista = false, px = null, py = 0;
  // otto granelli disegnati una volta sola, ognuno con la sua ombra
  const semi = (r, d) => Array.from({ length: 8 }, (_, k) => { const q = document.createElement('canvas'), L = Math.ceil((r * 2 + 4) * d); q.width = q.height = L; const x = q.getContext('2d'); x.scale(d, d); const o = r + 1.2, s = r * (0.72 + 0.42 * (k / 7)); x.fillStyle = 'rgba(60,18,4,.42)'; x.beginPath(); x.arc(o + r * 0.42, o + r * 0.5, s * 1.05, 0, 7); x.fill(); const g = x.createLinearGradient(o - s, o - s, o + s, o + s); g.addColorStop(0, ['#fffaf0', '#fff3e0', '#ffeed4', '#fff6e8'][k % 4]); g.addColorStop(1, ['#e3bd92', '#edc9a0', '#dcb083', '#f0d3b0'][k % 4]); x.fillStyle = g; x.beginPath(); for (let a = 0; a < 6; a++) { const w = (a / 6) * 6.283 + k, m = s * (0.86 + 0.2 * Math.abs(Math.sin(k * 3.1 + a * 1.7))); x[a ? 'lineTo' : 'moveTo'](o + Math.cos(w) * m, o + Math.sin(w) * m); } x.closePath(); x.fill(); return q; });
  let img; const prepara = async () => { img ||= await immagine(M + 'domande-sabbia.webp'); const W = c.clientWidth, H = c.clientHeight, d = Math.min(devicePixelRatio || 1, 2); if (!W) return; c.width = Math.round(W * d); c.height = Math.round(H * d); t.W = W; t.H = H; t.d = d; const r = titolo.getBoundingClientRect(), q = c.getBoundingClientRect(), lw = r.width, lh = (lw * img.height) / img.width, ox = r.left - q.left, oy = r.top - q.top + (r.height - lh) / 2;
    const m = document.createElement('canvas'); m.width = img.width; m.height = img.height; const x = m.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); const a = x.getImageData(0, 0, m.width, m.height).data, si = []; for (let i = 0; i < m.width * m.height; i++) if (a[i * 4] > 120) si.push(i); const passo = clamp(lw / 460, 1.05, 2.9); t.r = passo * 0.78; gr = semi(t.r, d);
    n = Math.min(11000, Math.round(((si.length * (lw / m.width) ** 2) / (passo * passo)) * 1.25)); P = new Float32Array(n * 7); for (let i = 0; i < n; i++) { const k = si[(Math.random() * si.length) | 0], o = i * 7; P[o] = ox + (((k % m.width) + Math.random()) / m.width) * lw; P[o + 1] = oy + ((Math.floor(k / m.width) + Math.random()) / m.height) * lh; if (parte || ridotto) { P[o + 2] = P[o]; P[o + 3] = P[o + 1]; } else { P[o + 2] = Math.random() * W; P[o + 3] = Math.random() * H; } } vive = 1; disegna(); titolo.classList.add('sabbia'); };
  const disegna = () => { const x = t.x; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); const o = (t.r + 1.2) * t.d; for (let i = 0; i < n; i++) { const k = i * 7; x.drawImage(gr[i & 7], P[k + 2] * t.d - o, (P[k + 3] - P[k + 4]) * t.d - o); } };
  quandoVicino(sez, () => { prepara(); let L = c.clientWidth; new ResizeObserver(() => { if (c.clientWidth !== L) { L = c.clientWidth; prepara(); } }).observe(c); });
  new IntersectionObserver((v) => { vista = v[0].isIntersecting; if (v[0].intersectionRatio > 0.45) setTimeout(() => { parte = true; vive = 1; }, 250); }, { threshold: [0, 0.45, 0.5] }).observe(c);
  // P: casa x,y · posizione x,y · altezza · velocità in su · attesa
  const muovi = (dt) => { let v = 0; for (let i = 0; i < n; i++) { const o = i * 7; if (P[o + 4] > 0 || P[o + 5] > 0) { P[o + 5] -= 520 * dt; P[o + 4] = Math.max(0, P[o + 4] + P[o + 5] * dt); if (P[o + 4] === 0) P[o + 5] = 0; P[o + 2] += D[o] * dt; P[o + 3] += D[o + 1] * dt; v++; continue; }
      if (P[o + 6] > 0) { P[o + 6] -= dt; v++; continue; } const dx = P[o] - P[o + 2], dy = P[o + 1] - P[o + 3], l = Math.hypot(dx, dy); if (l < 0.6 || !parte) continue; v++; if (Math.random() < 0.25) continue; const su = 26 + Math.random() * 44 + Math.min(40, l * 0.12), T = (2 * su) / 520, k = l < 7 ? 1 : 0.3 + Math.random() * 0.45, e = l < 7 ? 0 : l * 0.22; D[o] = (dx * k + (Math.random() - 0.5) * e) / T; D[o + 1] = (dy * k + (Math.random() - 0.5) * e) / T; P[o + 5] = su; P[o + 4] = 0.01; } return v; };
  c.addEventListener('pointermove', (e) => { if (!P || !parte || ridotto) return; const r = c.getBoundingClientRect(), X = e.clientX - r.left, Y = e.clientY - r.top; if (px !== null) { const vx = X - px, vy = Y - py, f = Math.min(1, Math.hypot(vx, vy) / 26), R = Math.max(26, t.W * 0.036); if (f > 0.05) for (let i = 0; i < n; i++) { const o = i * 7, dx = P[o + 2] - X, dy = P[o + 3] - Y, l2 = dx * dx + dy * dy; if (l2 > R * R || P[o + 4] > 4) continue; const l = Math.sqrt(l2) || 1, q = (1 - l / R) * f; D[o] = (vx * 9 + (dx / l) * 190) * q + (Math.random() - 0.5) * 60; D[o + 1] = (vy * 9 + (dy / l) * 190) * q + (Math.random() - 0.5) * 60; P[o + 5] = 60 + 90 * q * Math.random(); P[o + 4] = 0.01; P[o + 6] = 0.5 + Math.random() * 0.5; } vive = 1; } px = X; py = Y; }, { passive: true }); c.addEventListener('pointerleave', () => { px = null; });
  ciclo((dt) => { if (!vista || !vive || !P) return; if (!D || D.length !== P.length) D = new Float32Array(P.length); vive = muovi(Math.min(dt, 0.034)); disegna(); }); }

/* ---------- 10. Avviso: la tua nota incisa sul coperchio ---------- */
let qInc; const figura = document.createElement('canvas');
function incidi() { // il disegno: la vibrazione della lastra alla nota scelta, scritta in un'immagine
  const L = lastra || (lastra = new Lastra(144)); const prima = L.hz; L.suona(stato.hz); const N = L.N; figura.width = figura.height = N; const x = figura.getContext('2d'), d = x.createImageData(N, N); for (let k = 0; k < N * N; k++) { d.data[k * 4] = Math.min(255, L.A[k] * 640); d.data[k * 4 + 3] = 255; } x.putImageData(d, 0, 0); if (prima) L.suona(prima); if (qInc?.ok) qInc.texture('F', figura);
}
quandoVicino($('#avviso'), () => {
  incidi(); qInc = new Quadro($('#inciso'), { texture: { K: foto(M + 'custodia-chiusa'), F: figura }, valori: { posto: [0.5, 0.5], alto: 1, tinta: TINTE[stato.tinta].rgb, k: stato.tinta ? 1 : 0, luce: [0, 0], segno: 1 },
    frag: distesa('.12') + TINGI + `const vec2 DIM=vec2(2200.,1235.);
    float linea(vec2 q){ float A=texture(F,q/2.04+.5).r; float r=length(q); float w=fwidth(A)*.8+.02; float l=1.-smoothstep(.19-w,.19+w,A); l*=1.-smoothstep(.96,.985,r); l=max(l,smoothstep(.95,.965,r)*(1.-smoothstep(.99,1.005,r))); return l; }
    void main(){ vec2 u=(v-posto)*vec2(ris.x/ris.y/(16./9.),1.)/alto+.5; vec3 b=distesa(K,u), c=cielo(tingi(b,tinta,k),tinta,k);
      vec2 p=u*DIM-vec2(1092.,646.); mat2 M=mat2(vec2(151.,30.),vec2(-84.,55.)); vec2 q=inverse(M)*p; q.y+=q.x*q.x*.05; float r=length(q);
      if(r<1.15){ float s=1.-smoothstep(segno-.06,segno-.02,r/1.1); float l=linea(q)*s, l2=linea(q+vec2(.022,.03))*s; float lum=aLab(b).x; vec3 ram=mix(vec3(.42,.17,.07),vec3(.98,.71,.49),clamp(.42+(lum-.42)*2.2+.35*dot(normalize(q+1e-4),normalize(vec2(-.6,-.8)+luce))*r+.3*sin(q.x*2.4-q.y*1.3+luce.x*3.),0.,1.)); c*=1.-.45*max(l2-l,0.); c=mix(c,ram,l*.96); }
      o=vec4(c+dado(gl_FragCoord.xy)/255.,1.); }` });
  const mis = () => { const s = $('#avviso'), W = s.clientWidth, H = s.clientHeight, piede = alPiede.matches; const w = piede ? (W * 0.9) / 0.35 : Math.max(W * 1.02, H * 1.62); qInc.set('alto', (w * 9) / 16 / H); qInc.set('posto', [0.51, piede ? 0.48 : 0.5]); qInc.sporco = true; }; new ResizeObserver(mis).observe($('#avviso')); mis();
  if (!ridotto) { const g = { v: 0 }; qInc.set('segno', 0); new IntersectionObserver((v, o) => { if (!v[0].isIntersecting) return; o.disconnect(); gsap.to(g, { v: 1, duration: 1.8, delay: 0.3, ease: 'power2.inOut', onUpdate: () => qInc.set('segno', g.v * 1.06) }); }, { threshold: 0.45 }).observe($('#avviso')); }
  if (!dito && !ridotto) { let x = 0, y = 0, sx = 0, sy = 0; $('#avviso').addEventListener('pointermove', (e) => { x = e.clientX / innerWidth - 0.5; y = e.clientY / innerHeight - 0.5; }, { passive: true }); ciclo((dt) => { if (!qInc.visibile) return; sx = segui(sx, x, 4, dt); sy = segui(sy, y, 4, dt); qInc.set('luce', [+(sx * 2.4).toFixed(3), +(sy * 2.4).toFixed(3)]); }); }
});
// la riga del modulo è ancora la linea: ogni lettera la fa vibrare
const sotto = tela($('#sotto')), mail = $('#mail'); const colpi = []; let ferma = false;
mail.addEventListener('input', () => { if (ridotto) return; const r = mail.getBoundingClientRect(), x = document.createElement('canvas').getContext('2d'); x.font = getComputedStyle(mail).font; colpi.push({ x: Math.min(r.left + x.measureText(mail.value).width, r.right), t: 0 }); if (colpi.length > 6) colpi.shift(); ferma = false; });
sotto.misura = () => { ferma = false; };
ciclo((dt) => { if (!sotto.visibile || ferma) return; const { x, w: W, h: H } = sotto; sotto.pulisci(); colpi.forEach((c) => { c.t += dt; }); while (colpi[0]?.t > 1.4) colpi.shift(); x.strokeStyle = getComputedStyle(mail).color; x.lineWidth = 1.5; x.beginPath(); for (let X = 0; X <= W + 3; X += 3) { let y = H / 2; for (const c of colpi) { const d = Math.abs(X - c.x), fr = c.t * 900; y += 13 * Math.exp(-c.t * 3.2) * Math.exp(-(((d - fr) / 90) ** 2)) * Math.sin((d - fr) * 0.11); } x[X ? 'lineTo' : 'moveTo'](X, y); } x.stroke(); ferma = !colpi.length; });
function aggiorna() {
  const t = TINTE[stato.tinta], a = $('#avviso'), n = nota(stato.hz); $('#riepilogo').textContent = `Color ${t.nome.toLowerCase()}, con il disegno del ${rame.provato ? 'tuo ' : ''}${n} inciso sul coperchio.`; const c = $('#custodia');
  [a, c].forEach((s) => { s.style.background = t.fondo; s.dataset.tono = t.tono; }); [qInc, qCust].forEach((q) => { if (q?.ok) { q.set('tinta', t.rgb); q.set('k', stato.tinta ? 1 : 0); } }); if (aggiorna.hz !== stato.hz) { aggiorna.hz = stato.hz; if (qInc) incidi(); } ferma = false; if (html.classList.contains('pronta')) tono();
}
$('#modulo').addEventListener('submit', (e) => { e.preventDefault(); const ok = mail.value.trim() && mail.checkValidity(); mail.setAttribute('aria-invalid', !ok); $('#esito').textContent = ok ? 'È una prova: non abbiamo inviato né salvato niente.' : 'Manca un indirizzo email valido.'; if (!ok) mail.focus(); });

/* ---------- testata, menu, titoli ---------- */
const zone = $$('main > section'), COL = { crema: CREMA, scuro: '#00140e', bruno: '#1c0a03' };
function tono() { let t = 'crema'; for (const z of zone) { const r = z.getBoundingClientRect(); if (r.top <= 34 && r.bottom > 34) t = z.id === 'domande' ? 'bruno' : z.id === 'rumore' ? 'crema' : z.dataset.tono; } html.style.setProperty('--inchiostro', COL[t]); }
addEventListener('scroll', tono, { passive: true });
{ const v = $$('.testa nav a'), qui = () => { const y = innerHeight * 0.45; let id = ''; for (const z of zone) { const r = z.getBoundingClientRect(); if (r.top <= y && r.bottom > y) id = z.id; } if (id === 'rame' && rame.p > 0.55) id = 'suona'; if (id !== qui.id) { qui.id = id; v.forEach((a) => a.toggleAttribute('aria-current', a.hash === '#' + id)); } }; addEventListener('scroll', qui, { passive: true }); }
const apri = $('.apri'), chiudi = () => { html.classList.remove('aperto'); apri.setAttribute('aria-expanded', false); apri.textContent = 'Menu'; };
apri.addEventListener('click', () => { const si = html.classList.toggle('aperto'); apri.setAttribute('aria-expanded', si); apri.textContent = si ? 'Chiudi' : 'Menu'; });
$('#voci').addEventListener('click', (e) => { if (e.target.closest('a')) chiudi(); }); addEventListener('keydown', (e) => { if (e.key === 'Escape') chiudi(); });
{ const o = new IntersectionObserver((v) => v.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('vivo'); o.unobserve(e.target); } }), { rootMargin: '0px 0px -14% 0px' }); $$('.largo').forEach((e) => (ridotto ? e.classList.add('vivo') : o.observe(e))); }

/* ---------- avvio: l'auricolare intero si apre negli otto pezzi ---------- */
rame.leggi = true; let largoPrima = innerWidth; addEventListener('resize', () => { if (telefono && innerWidth === largoPrima) return; largoPrima = innerWidth; cima.sporca = true; });
if (!ridotto && scrollY < 40) { cima.fot = 119; h1.style.fontStretch = '75%'; } posaCima(); // il titolo si legge subito, anche mentre arriva il resto
await avvia([qCima.pronta, monta.carica(), document.fonts.load('300 100px Mona').then(() => { misuraCima(); html.classList.add('scritto'); })], { avanza: (k) => $('#attesa').style.setProperty('--k', k), tetto: 8000 });
misuraCima(); tono(); aggiorna(); cima.sporca = true;
if (ridotto || scrollY > 40 || !qCima.ok) { cima.nomi = 1; cima.fot = tratto(cima.p, 0.05, 0.7) * 119; h1.style.fontStretch = '125%'; }
else {
  const s = { f: 119, n: 0, w: 75 };
  cima.entrata = gsap.timeline({ onComplete: () => { cima.entrata = null; cima.sporca = true; pizzica(0.02, 0.5, 0.06); } }).to(s, { f: 0, duration: 2.5, ease: 'power2.inOut', onUpdate: () => { cima.fot = s.f; } }, 0.35).to(s, { n: 1, duration: 1.1, ease: 'none', onUpdate: () => { cima.nomi = s.n; } }, 2.3).to(s, { w: 125, duration: 1.7, ease: 'expo.out', onUpdate: () => { h1.style.fontStretch = s.w + '%'; } }, 0.2);
}

/* la testata si toglie mentre si scende e torna appena si risale: così non passa mai sopra i testi */
{ let ieri = scrollY; const testa = document.querySelector('.testa'); addEventListener('scroll', () => { const d = scrollY - ieri; if (Math.abs(d) < 4) return; ieri = scrollY; testa.classList.toggle('via', d > 0 && scrollY > innerHeight * 0.5 && !document.documentElement.classList.contains('aperto')); }, { passive: true }); }
