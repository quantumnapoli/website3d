// Sorsata, la vasca. Dal rosso d'apertura fino in fondo al mare è un quadro solo: fasce di colore pieno separate da acqua vera,
// una borraccia che cade davanti ai testi e cambia tinta sulla linea, la pagina che si riempie, il tuffo.
import { gsap, ridotto, telefono, dito, clamp, lerp, tratto, dolce, segui, quandoVicino, Sequenza, Quadro, premi } from './_shared/engine/film/index.js';
import { $, $$, M, html, rgb, inPiedi, FONDI, TINTE, mare, moto, VALORI, INCRESPA, ACQUA, LETTERE, Galla, stampa, emerge, nitido } from './acqua.js';

const metallo = (id) => rgb(TINTE.find((x) => x.id === id).metallo), F = Object.fromEntries(Object.entries(FONDI).map(([k, h]) => [k, rgb(h)]));
/** Ogni fascia: fondo, tipo (0 piena, 1 foto d'apertura, 2 mare, 3 muro con la scritta), quanto è acqua, tinta della borraccia, inchiostro del menu. */
const FASCE = {
  cima: { fondo: F.vermiglio, tipo: 1, acqua: 0, tinta: metallo('cobalto'), ink: FONDI.bianco },
  collo: { fondo: F.cobalto, tipo: 0, acqua: 1, tinta: metallo('vermiglio'), ink: FONDI.bianco },
  gelata: { fondo: F.ghiaccio, tipo: 0, acqua: 1, tinta: metallo('bosco'), ink: FONDI.cobalto },
  larga: { fondo: F.rosa, tipo: 0, acqua: 1, tinta: metallo('prugna'), ink: FONDI.prugna },
  riempila: { fondo: F.panna, tipo: 3, acqua: 0, tinta: metallo('vermiglio'), ink: FONDI.cobalto },
  piena: { fondo: F.cobalto, tipo: 3, acqua: 1, tinta: metallo('vermiglio'), ink: FONDI.panna },
  tuffo: { fondo: [0, 0.2, 0.5], tipo: 2, acqua: 1, tinta: metallo('cobalto'), ink: FONDI.bianco },
};
const ORDINE = ['cima', 'collo', 'gelata', 'larga', 'riempila', 'tuffo'];
/** Le parole che galleggiano sulle linee: sopra l'acqua hanno una tinta, sotto un'altra. vuoto = [lettere prima del buco, larghezza del buco]. */
const PAROLE = [
  { sotto: 'collo', testo: 'Borraccia', vuoto: [6, 0.155], su: F.bianco, giu: F.bianco, goccia: 0 },
  { sotto: 'gelata', testo: 'Gelata', vuoto: [4, 0.12], su: F.ghiaccio, giu: F.cobalto, alta: 0.42, goccia: 1 },
  { sotto: 'larga', testo: 'Larga', vuoto: [3, 0.12], su: F.cobalto, giu: F.prugna, alta: 0.46, goccia: 2 },
];
const LUNGA = 663; // lunghezza della borraccia in un fotogramma di media/cade (cella 288 × 704, asse al centro)
/** Dov'è la borraccia nella foto d'apertura: serve a far combaciare quella che cade. */
const POSA = telefono ? { x: 0.4612, y: 0.588, scala: 1.834 / 1807, ang: -26.3, rap: 1100 / 1294 } : { x: 0.4694, y: 0.4835, scala: 1.995 / 1536, ang: -27.5, rap: 2200 / 1235 };
const RAD = Math.PI / 180, GOCCE = 18;

const tela = $('#vasca'), sez = Object.fromEntries(ORDINE.map((id) => [id, $('#' + id)]));
const giro = new Sequenza(M + 'cade', { ciclica: true }), tuffo = new Sequenza(M + 'tuffo', { subito: false, inerzia: 0.1 });
const tinta = (w = 4) => Object.assign(document.createElement('canvas'), { width: w, height: w });
const galla = new Galla(PAROLE), muro = tinta();

const q = new Quadro(tela, {
  texture: { F: M + (telefono ? 'kvt.webp' : 'kv.webp'), FM: M + (telefono ? 'kvt-m.webp' : 'kv-m.webp'), B: giro, A: galla.tela, W: muro, V: tinta() }, passi: [INCRESPA], continuo: !ridotto,
  valori: { ...VALORI(), linee: new Array(12).fill(1e5), fondi: new Array(16).fill(0), tinte: new Array(16).fill(0),
    foto: [0, 0, 1], apri: ridotto ? 1 : 0, giu: 0, bott: [0, 0, 0, 1], gira: 0, parola: [1, -1, 0, 0], su: [1, 1, 1], sotto: [1, 1, 1], lettera: new Array(36).fill(0), cella: new Array(36).fill(0),
    gocce: new Array(GOCCE * 4).fill(0), getto: [0, 0, 0, 0], gettob: 0, scena: [0, 1], cambio: 0, video: [0, 0, 1, 1], bordo: 0 },
  frag: ACQUA + LETTERE(9) + `
  const vec3 COBALTO=vec3(.090,.251,.788), PANNA=vec3(.965,.925,.875);
  vec2 G; // pixel css per pixel vero
  vec3 piatto(vec2 u){ u=clamp(u,0.,1.); return mix(mix(vec3(.906,.098,.008),vec3(.933,.122,.02),u.x), mix(vec3(.906,.086,.004),vec3(.973,.157,.047),u.x), u.y); }
  bool in01(vec2 u){ return u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.; }
  /* La foto d'apertura, smontata: fondo, schizzo che scoppia, borraccia che arriva dall'alto. In w quanto copre ciò che sta dietro. */
  float scuro; // quanto l'acqua dello schizzo toglie luce a ciò che ha dietro
  vec4 eroe(vec2 p){ vec2 R=vec2(Fd.x/Fd.y,1.), u=(p-foto.xy)/foto.z/R+.5, dx=vec2(G.x/foto.z/R.x,0.), dy=vec2(0.,G.y/foto.z); vec3 f=piatto(u), tutta=f; float mb=0.;
    if(in01(u)){ tutta=textureGrad(F,u,dx,dy).rgb; vec2 m=min(u,1.-u); tutta=mix(f,tutta,max(smoothstep(0.,.2,min(m.x*1.2,m.y)),smoothstep(.07,.2,distance(tutta,f)))); } vec3 c=tutta; // il bordo della foto si scioglie nella tinta piena
    if(apri>.999){ if(in01(u)) mb=textureLod(FM,u,0.).r; }
    else { c=f; vec2 C=vec2(.5,.55); float s=mix(.18,1.,apri); vec2 w=C+(u-C)/s; if(in01(w)){ vec3 k=textureGrad(F,w,dx/s,dy/s).rgb; c=mix(c,k,smoothstep(.06,.2,distance(k,piatto(w)))*(1.-textureLod(FM,w,0.).r)*smoothstep(.02,.2,apri)); }
      vec2 b=u-vec2(0.,giu); if(in01(b)){ mb=textureLod(FM,b,0.).r; c=mix(c,textureGrad(F,b,dx,dy).rgb,mb); } c=mix(c,tutta,smoothstep(.93,1.,apri)); }
    scuro=max(0.,dot(f-c,vec3(.32,.56,.12))-.03); return vec4(c, mb); }
  /* Gocce sul metallo: stanno sul cilindro e girano con lui. */
  float bagnato(float r, float y){ float th=asin(r), l=0.; for(int j=0;j<2;j++){ float g=j==0?13.:25.; vec2 z=vec2(th*99.-gira*622.,y+float(j)*7.)/g, i=floor(z), w=fract(z)-.5, s=vec2(caso(i+3.1),caso(i.yx+7.7))-.5; float R=.05+.2*pow(caso(i+11.3),4.); vec2 n=(w-s*.55)/R; float D=length(n);
      if(D<1.) l+=(-dot(n,vec2(.5,.8))*.75+pow(max(0.,1.-length(n+vec2(.35,.45))*1.9),2.)*1.7)*(1.-D*D*.4); else if(D<1.7) l-=.4*(1.7-D)*max(0.,dot(n/D,vec2(.5,.85))); } return l*cos(th); }
  /* La borraccia che cade: a sinistra del fotogramma c'è il colore, a destra la sagoma. */
  vec4 borraccia(vec2 p, vec3 C){ vec2 d=p-bott.xy; float cs=cos(bott.z), sn=sin(bott.z); d=vec2(cs*d.x+sn*d.y,-sn*d.x+cs*d.y)/bott.w; vec2 k=d+vec2(144.,359.); if(k.x<2.||k.x>286.||k.y<1.||k.y>703.) return vec4(0.);
    vec2 u=vec2(k.x/576.,k.y/704.), e=vec2(1./576.,1./704.); float a=smoothstep(.22,.8,textureLod(B,u+vec2(.5,0.),0.).r); if(a<=0.) return vec4(0.);
    vec3 f=textureLod(B,u,0.).rgb, m=(textureLod(B,u+vec2(e.x,0.),0.).rgb+textureLod(B,u-vec2(e.x,0.),0.).rgb+textureLod(B,u+vec2(0.,e.y),0.).rgb+textureLod(B,u-vec2(0.,e.y),0.).rgb)*.25; f=clamp(f+(f-m)*.7,0.,1.);
    float corpo=smoothstep(150.,190.,k.y); vec3 n=clamp((f.b-f.r)/.62,0.,1.15)*C+f.r*.9; n=mix(f,n,smoothstep(.02,.1,f.b-f.r)); float l=corpo*bagnato(clamp(d.x/99.,-.98,.98),k.y); n*=1.+l*.34; n+=max(l,0.)*.07; return vec4(n,a); }
  vec3 banda(int b, vec2 p, vec4 g, float d){ vec4 S=fondi[b], T=tinte[b]; vec3 c=S.rgb; vec2 q=p; float opaco=0., acquoso=0.; bool acqua=T.a>0., mare_=S.a>1.5&&S.a<2.5;
    if(acqua) q+=g.xy*46.+vec2(0.,exp(-max(d,0.)/16.)*9.); // sotto il pelo dell'acqua tutto si piega
    if(S.a>2.5){ vec2 u=vec2(q.x/schermo.x,(q.y-scena.x)/scena.y); if(in01(u)){ vec3 w=textureLod(W,u+vec2(sin(u.y*38.+t*9.)*.012*sin(cambio*3.1416),0.),0.).rgb; c=mix(c,acqua?PANNA:COBALTO,mix(w.r,w.g,smoothstep(.35,.65,cambio))); } }
    else if(mare_){ vec2 u=(q-video.xy)/video.zw; if(Vd.x<8.) c=mix(vec3(.03,.36,.72),vec3(0.,.07,.24),clamp(u.y*1.1,0.,1.)); /* il mare c'è già, anche prima del filmato */ else c=mix(stesa(V,vec2(u.x,min(u.y,1.)),vec2(1e-4,0.),vec2(0.,1e-4)),textureLod(V,vec2(.5,.93),7.).rgb,smoothstep(.78,.99,u.y)*bordo); }
    else if(S.a>.5){ vec4 e=eroe(q); c=e.rgb; opaco=e.a*(1.-parola.w); acquoso=scuro*(1.-parola.w); }
    float a=S.a<2.5&&parola.y>=0.?lettere(q,vec2(0.))*(1.-opaco):0.; vec3 ink=(float(b)>parola.y?sotto:su)*(1.-min(acquoso*2.4,.7)); if(parola.w<.5) c=mix(c,ink,a);
    if(S.a<.5||S.a>2.5){ vec4 z=borraccia(q,T.rgb); c=mix(c,mix(z.rgb,S.rgb,acqua?.1:0.),z.a); }
    if(parola.w>.5) c=mix(c,ink,a);
    if(mare_) c*=(1.+clamp(g.z*2.,-.35,.6))*mix(.45,1.,smoothstep(10.,150.,p.y)); /* in alto più scuro: ci sta il menu */ else if(acqua) c=liquido(c,q,g,d,T.a); return c; }
  void main(){ G=schermo/ris; vec2 p=v*schermo; vec4 g=piega(v); int b=0, vi=0; float d=1e4, vicino=1e5;
    for(int i=0;i<3;i++){ float s=p.y-linea(linee[i],p.x)+g.w*7.; if(s>0.){ b=i+1; d=s; } if(abs(s)<abs(vicino)){ vicino=s; vi=i; } }
    vec3 c=banda(b,p,g,d); if(abs(vicino)<G.x){ vec3 k=banda(vicino>0.?vi:vi+1,p,g,0.); c=mix(c,k,.5-.5*abs(vicino)/G.x); }
    if(tinte[b].a>0.) c=mix(c,vec3(1.),filo(d)*.34);
    if(getto.w>0.&&p.y>getto.y&&p.y<getto.z&&float(b)<=gettob){ float w=getto.w*(.82+.18*sin(p.y*.021-t*9.)+.12*sin(p.y*.06-t*17.)), x=p.x-getto.x-sin(p.y*.012-t*6.)*2.5, k=smoothstep(w+G.x,w-G.x,abs(x));
      if(k>0.){ float n=rumore(vec2(x*.16,p.y*.013-t*13.))*.6+rumore(vec2(x*.4+9.,p.y*.02-t*21.))*.4; c=mix(c,mix(COBALTO,vec3(1.),smoothstep(.56,.8,n)*.6+.35*smoothstep(w-5.,w-1.,abs(x))),k); } }
    for(int i=0;i<${GOCCE};i++){ vec4 z=gocce[i]; float r=abs(z.z); if(r<.5) continue; vec2 n=(p-z.xy)/r; float D=length(n); if(D>1.) continue; float k=smoothstep(1.,1.-1.6*G.x/r,D), s=smoothstep(.42,.1,length(n+vec2(.34,.38)));
      if(z.z>0.){ vec3 a=z.w<.5?COBALTO:z.w<1.5?vec3(.827,.914,.969):vec3(1.,.702,.769); c=mix(c,mix(a*(1.-.22*max(0.,dot(n,vec2(.4,.7)))),vec3(1.),s*.9),k); } else c=mix(c,vec3(1.),k*(smoothstep(.6,1.,D)*.42+s*.75)); }
    o=vec4(c+(caso(gl_FragCoord.xy)-.5)/255.,1.); }`,
});
emerge(q);
export const pronta = q.pronta;

/* ---------- misure ---------- */
let W = innerWidth, H = innerHeight, Hs = H, bordo = 24, su = {}, vert = inPiedi.matches, chiavi = [], foto = { x: 0, y: 0, z: 1 }, buchi = [0.5, 0.5, 0.5], scalaCade = 1;
export function misura() {
  W = html.clientWidth; H = tela.clientHeight; Hs = $('#riempila .scena').clientHeight; vert = inPiedi.matches; bordo = parseFloat(getComputedStyle(html).getPropertyValue('--bordo-px')) || parseFloat(getComputedStyle($('.nome')).left) || (vert ? 20 : 36);
  mare.largo = W; mare.tetto = Math.min(Hs * 0.15, W * 0.2); for (const id of ORDINE) su[id] = sez[id].offsetTop; su.fine = sez.tuffo.offsetTop + sez.tuffo.offsetHeight;
  galla.misura(W, Hs, bordo); if (q.ok) q.texture('A', galla.tela);
  buchi = galla.righe.map((r, i) => { if (vert) return 0.5; const n = PAROLE[i].vuoto[0], a = r.celle[n - 1], b = r.celle[n]; return ((a.x + a.w / 2 + b.x - b.w / 2) / 2) / W; });
  const L = su.collo, z = vert ? Math.max(Hs * 0.8, (W * 1.4) / POSA.rap) : Hs * 0.9, mezza = (LUNGA / 2) * POSA.scala * z * Math.cos(POSA.ang * RAD), fondoY = L + Hs * (vert ? 0.055 : 0.14); // il fondo della borraccia sta sotto il pelo dell'acqua
  const cy = fondoY - mezza, cx = (vert ? 0.5 : buchi[0]) * W + Math.tan(POSA.ang * RAD) * (L - cy) * (vert ? 0.55 : 1); foto = { z, x: cx - (POSA.x - 0.5) * z * POSA.rap, y: cy - (POSA.y - 0.5) * z, cx, cy, s: POSA.scala * z };
  scalaCade = Math.min(vert ? Hs * 0.6 : foto.s * LUNGA, 900) / LUNGA;
  tracciato(); scriviMuro(); sporca = true;
}
/** Il volo della borraccia: dove sta quando un testo è a metà schermo, e quando passa nel buco di una parola. */
function tracciato() {
  const m = Hs * 0.5, k = [{ s: 0, posa: 1 }, { s: clamp(su.collo - (foto.cy - (LUNGA / 2) * foto.s * 0.9) + 50, su.collo * 0.5, su.collo * 0.95), posa: 1 }], ap = vert ? (W < 600 ? 0.43 : 0.35) : 0.03, inc = vert ? 5 : 13; let giri = 0;
  $$('#caduta .blocco').forEach((b) => { const r = b.getBoundingClientRect(), y = r.top + scrollY + r.height / 2, sin = b.classList.contains('s'); k.push({ s: y - m, x: 0.5 + (sin ? ap : -ap), y: 0.52, a: sin ? inc : -inc }); });
  PAROLE.slice(1).forEach((p, i) => k.push({ s: su[p.sotto] - m, x: buchi[i + 1], y: 0.5, a: i % 2 ? 7 : -7 }));
  k.push({ s: su.riempila - Hs * 0.62, x: vert ? 0.5 : 0.56, y: 0.42, a: -16 }); k.sort((a, b) => a.s - b.s); k.forEach((c, i) => { if (i > 1) giri += (c.s - k[i - 1].s) / Hs * 0.42; c.g = giri; }); chiavi = k;
}
const posaA = (s) => { let i = chiavi.findIndex((c) => c.s > s); if (i < 0) i = chiavi.length; const a = chiavi[Math.max(0, i - 1)], b = chiavi[Math.min(chiavi.length - 1, i)], t = dolce(tratto(tratto(s, a.s, Math.max(a.s + 1, b.s)), a.posa ? 0 : 0.14, 0.86)); const v = (c) => (c.posa ? { x: foto.cx, y: foto.cy, a: POSA.ang, z: foto.s, g: 0 } : { x: c.x * W, y: c.y * Hs, a: c.a, z: scalaCade, g: c.g }), A = v(a), B = v(b); return { x: lerp(A.x, B.x, t), y: lerp(A.y, B.y, t), a: lerp(A.a, B.a, t), z: lerp(A.z, B.z, t), g: lerp(A.g, B.g, tratto(s, a.s, Math.max(a.s + 1, b.s))), ferma: !!(a.posa && b.posa) }; };

/* ---------- gocce e bolle ---------- */
const gocce = Array.from({ length: GOCCE }, () => ({ r: 0 })); let gi = 0;
function spruzza(x, y, n, forza, tipo = 0, ampio = 1) { if (ridotto) return; for (let i = 0; i < n; i++) { const g = gocce[gi++ % GOCCE], a = (Math.random() - 0.5) * 1.5 * ampio; Object.assign(g, { x: x + (Math.random() - 0.5) * 30 * ampio, y: y - 4, vx: Math.sin(a) * forza * (0.4 + Math.random() * 0.7), vy: -Math.cos(a) * forza * (0.5 + Math.random() * 0.6), r: (telefono ? 0.7 : 1) * (3 + Math.random() ** 2 * 11), tipo, bolla: false, vita: 3 }); } }
function bolla(x, y) { if (ridotto) return; const g = gocce[gi++ % GOCCE]; Object.assign(g, { x: x + (Math.random() - 0.5) * 46, y: y + 20 + Math.random() * 90, vx: 0, vy: 40, r: 3 + Math.random() * 8, bolla: true, vita: 2.4, f: Math.random() * 6 }); }

/* ---------- riempila ---------- */
const VUOTO = 0.13, COLMO = telefono ? 0.8 : 0.87, SORSO = (COLMO - VUOTO) / 5; let livello = VUOTO, meta = VUOTO, preme = false, sorsi = 0, piena = false, dito01 = 0.5, getto = { su: 0, giu: 0 }, cambio = 0, testoOra = 0, scala = 1;
const scenaR = $('#riempila .scena'), titoloR = $('#scritta'), bottone = $('#rubinetto'), dice = $('#dice');
const SCRITTE = { vuota: () => (vert ? ['Tieni', 'premuto', 'e riempila'] : ['Tieni premuto', 'e riempila']), piena: () => (vert ? ['Piena.', 'Ora fai', 'una sorsata'] : ['Piena. Ora fai', 'una sorsata']), 1: () => ['Una.'], 2: () => ['Due.'], 3: () => ['Tre.'], 4: () => ['Quattro.'], 5: () => (vert ? ['Finita.', 'Riempila', 'ancora'] : ['Finita.', 'Riempila ancora']) };
let scritta = 'vuota', prossima = null, coda = null;
/** La scritta sul muro si adatta allo schermo e finisce in una texture: rosso quella di adesso, verde la prossima. */
function componi(nome) { titoloR.innerHTML = SCRITTE[nome]().map((r) => `<span>${r}</span>`).join(' '); titoloR.style.fontSize = '100px'; const l = Math.max(...[...titoloR.children].map((s) => s.getBoundingClientRect().width)); titoloR.style.fontSize = Math.min(((W - bordo * 2) / l) * 100, (Hs * (vert ? 0.42 : 0.66)) / titoloR.children.length / 0.88) + 'px'; }
function scriviMuro() {
  if (!q.ok) { titoloR.style.fontSize = Math.min(W * 0.1, Hs * 0.2) + 'px'; return; }
  const k = Math.min(devicePixelRatio || 1, 2), o = scenaR.getBoundingClientRect(), cx = muro.getContext('2d'); muro.width = Math.round(W * k); muro.height = Math.round(Hs * k); cx.fillStyle = '#000'; cx.fillRect(0, 0, muro.width, muro.height); cx.globalCompositeOperation = 'lighter';
  if (prossima) { cx.fillStyle = '#0f0'; componi(prossima); stampa(cx, titoloR, o, k); } cx.fillStyle = '#f00'; componi(scritta); if (!q.ok) return; stampa(cx, titoloR, o, k); if (prossima) componi(prossima); cx.globalCompositeOperation = 'source-over'; if (q.ok) q.texture('W', muro);
}
function dici(nome) { if (nome === (prossima || scritta)) return; if (prossima) { coda = nome; return; } prossima = nome; scriviMuro(); cambio = ridotto ? 1 : 0.001; html.style.setProperty('--gioco', nome === 'vuota' ? 1 : 0); }
function cambiaScritta(dt) { if (!prossima) return; cambio = Math.min(1, cambio + dt * 1.7); if (cambio >= 1) { scritta = prossima; prossima = null; scriviMuro(); cambio = 0; if (coda) { const c = coda; coda = null; dici(c); } } q.set('cambio', cambio); }
premi(bottone, {
  giu: (e) => { if (e.clientX) dito01 = clamp(e.clientX / W, 0.06, 0.94); else dito01 = 0.5; if (piena) return sorso(); preme = true; getto.su = 0; },
  su: () => { preme = false; },
});
function sorso() { sorsi++; meta = Math.max(VUOTO, livello - SORSO); mare.sbatti((sorsi % 2 ? 1 : -1) * 240, 60); mare.impulso(0.5, -500, 0.2); dici(sorsi); dice.textContent = sorsi < 5 ? `${sorsi === 1 ? 'Una sorsata' : sorsi + ' sorsate'}.` : 'Finita. Tieni premuto per riempirla.'; if (sorsi >= 5) { piena = false; meta = VUOTO; } }

/* ---------- a ogni fotogramma ---------- */
let sporca = true, S = 0, visibile = [], linee = [], b = { x: 0, y: 0, a: 0, vx: 0, vy: 0, va: 0, z: 1, g: 0 }, galleggia = 0, idro = 1, scesa = 0, prima = null, partita = false;
const L4 = new Array(12), F4 = new Array(16), T4 = new Array(16), G4 = new Array(GOCCE * 4), specchio = (i) => (i % 2 ? -1 : 1);
const quota = (l, x) => l.y - l.amp * mare.quota(l.z > 0 ? x : 1 - x), china = (l, x) => -l.amp * l.z * mare.china(l.z > 0 ? x : 1 - x);
const urto = (l, x, f, w) => mare.impulso(l.z > 0 ? x : 1 - x, f, w);
export function passo(dt, t) {
  if (!q.ok || (!q.visibile && !sporca)) return; S = scrollY; const cima = Math.min(0, su.fine - S - H); // il quadro è incollato in alto; alla fine sale con la pagina
  /* livello dell'acqua nella scena «riempila» */
  const inR = tratto(S, su.riempila, su.tuffo - Hs), scenaY = Math.max(0, su.riempila - S) + Math.min(0, su.tuffo - S - Hs) - cima;
  if (preme && !piena) { meta = Math.min(COLMO, Math.max(meta, livello) + dt * 0.33); if (meta >= COLMO - 1e-3) { piena = true; sorsi = 0; preme = false; dici('piena'); dice.textContent = 'Piena. Ogni tocco è una sorsata.'; mare.sbatti(320, 80); q.set('tonfo', [0.5, 0.3, 0.5, 1.4]); } else if (!piena) dici('vuota'); }
  livello = ridotto ? meta : segui(livello, meta, 7, dt); const colma = Math.max(livello, lerp(VUOTO, 1.32, dolce(tratto(inR, 0.52, 0.94))));
  /* linee a schermo */
  const conf = [['collo'], ['gelata'], ['larga'], ['riempila'], ['piena'], ['tuffo']].map(([id], i) => ({ id, amp: 1, z: specchio(i), y: id === 'piena' ? clamp(scenaY + Hs * (1 - colma), su.riempila - S - cima, su.tuffo - S - cima) : su[id] - S - cima }));
  for (const l of conf) if (l.id === 'riempila' && l.y < 0) l.amp = 1 - tratto(-l.y, 0, Hs * 0.14);
  const m = Hs * 0.34; let sopra = 'cima'; linee = conf.filter((c) => { if (c.y <= -m) { sopra = c.id; return false; } return c.y < H + m; }).slice(0, 3); visibile = [sopra, ...linee.map((l) => l.id)];
  for (let i = 0; i < 3; i++) { const l = linee[i]; L4.splice(i * 4, 4, l ? l.y : 1e5, l ? l.amp : 0, l ? l.z : 1, 0); } for (let i = 0; i < 4; i++) { const f = FASCE[visibile[i] || visibile.at(-1)]; F4.splice(i * 4, 4, ...f.fondo, f.tipo); T4.splice(i * 4, 4, ...f.tinta, f.acqua); }
  q.set('schermo', [W, H]); q.set('linee', L4); q.set('fondi', F4); q.set('tinte', T4); q.set('onda', mare.onda); q.set('scena', [scenaY, Hs]);
  /* parola */
  const pi = PAROLE.findIndex((p) => linee.some((l) => l.id === p.sotto)), lp = pi >= 0 && linee.find((l) => l.id === PAROLE[pi].sotto);
  if (lp) { if (galla.ora !== pi) { galla.scegli(pi, pi === 0 && !partita && !ridotto); q.set('cella', galla.cella); q.set('su', PAROLE[pi].su); q.set('sotto', PAROLE[pi].giu); } if (partita || pi) galla.passo(dt, W, (x) => quota(lp, x), (x) => china(lp, x), (x, v) => { urto(lp, x, -Math.min(v * 0.55, 700), 0.035); spruzza(x * W, quota(lp, x), 3, 620, 0); }); q.set('lettera', galla.lettera); q.set('parola', [galla.k, linee.indexOf(lp), partita || pi ? galla.righe[pi].celle.length : 0, vert ? 1 : 0]); } else q.set('parola', [1, -1, 0, 0]);
  /* borraccia */
  const p = posaA(S), lv = linee.find((l) => l.id === 'piena'); galleggia = segui(galleggia, S > su.riempila - Hs * 0.42 ? 1 : 0, ridotto ? 99 : 4.5, dt);
  if (lv && galleggia > 0.001) { const x = (vert ? 0.5 : 0.62) + Math.sin(t * 0.23) * (vert ? 0.05 : 0.07) * (ridotto ? 0 : 1), z = scalaCade * (vert ? 0.74 : 0.8); const f = { x: x * W, y: quota(lv, x) + 14 * z, a: 74 + Math.atan(china(lv, x)) / RAD, z }; const g = galleggia; p.x = lerp(p.x, f.x, g); p.y = lerp(p.y, f.y, g); p.a = lerp(p.a, f.a, g); p.z = lerp(p.z, f.z, g); p.g += g * 0.04 * Math.sin(t * 0.31); }
  if (p.ferma || ridotto || dt <= 0 || sporca) { Object.assign(b, { x: p.x, y: p.y, a: p.a, z: p.z, g: p.g, vx: 0, vy: 0, va: 0 }); } else {
    const rit = clamp(moto.v * 0.022, -Hs * 0.05, Hs * 0.05) * (1 - galleggia), k = lerp(70, 110, galleggia); b.vx += (p.x - b.x) * 46 * dt; b.vx *= Math.exp(-dt * 9); b.vy += (p.y - rit - b.y) * k * dt; b.vy *= Math.exp(-dt * lerp(11, 8, galleggia)); b.x += b.vx * dt; b.y += b.vy * dt;
    b.va += (p.a + clamp(b.vx * 0.02, -14, 14) * (1 - galleggia) - b.a) * 34 * dt; b.va *= Math.exp(-dt * 5); b.a += b.va * dt; b.z = segui(b.z, p.z, 8, dt); b.g = segui(b.g, p.g, 6, dt); if (galleggia > 0.5 && lv) urto(lv, b.x / W, clamp(-b.vy, -420, 420) * dt * 9, 0.09);
  }
  const caduta = scesa * foto.z; q.set('foto', [foto.x, foto.y, foto.z]); q.set('bott', [b.x, b.y + (p.ferma ? caduta : 0), b.a * RAD, b.z]); const g = b.g + 0.93; giro.vai(g); q.set('gira', g);
  /* la linea che attraversa la borraccia la spruzza */
  for (const l of linee) { if (l.id === 'piena' || l.id === 'tuffo') continue; const dentro = Math.abs(l.y - b.y) < LUNGA * b.z * 0.48, v = Math.abs(moto.v); if (dentro && v > 260 && Math.random() < dt * v * 0.012) { const x = clamp(b.x / W + (Math.random() - 0.5) * 0.16), pp = PAROLE.find((k) => k.sotto === l.id); urto(l, x, (Math.random() - 0.35) * Math.min(v, 1600) * 0.16, 0.03); if (pp) spruzza(x * W, quota(l, x), 1, 300 + Math.min(v, 1500) * 0.25, pp.goccia); } }
  /* getto */
  if (preme && lv) { getto.su = 0; getto.giu = Math.min(getto.giu + dt * 3200, 1e5); } else if (getto.giu > 0) { getto.su += dt * 3600; } const pelo = lv ? quota(lv, dito01) : 0; if (getto.su >= pelo) { getto.su = getto.giu = 0; }
  const arriva = getto.giu >= pelo && getto.giu > 0; if (arriva) { getto.giu = Math.max(getto.giu, pelo); urto(lv, dito01, -(420 + Math.random() * 900) * dt * 6, 0.02 + Math.random() * 0.03); if (Math.random() < dt * 16) spruzza(dito01 * W, pelo, 1, 420, 0, 1.3); if (Math.random() < dt * 14) bolla(dito01 * W, pelo); }
  q.set('getto', [dito01 * W, getto.su, Math.min(getto.giu, pelo + 6), getto.giu > 0 ? (vert ? 11 : 17) : 0]); q.set('gettob', lv ? linee.indexOf(lv) : 0);
  if (arriva) q.set('tonfo', [dito01, (pelo + 24) / H, 0.02, 0.55]); else if (q.valori.tonfo[3]) q.set('tonfo', [0.5, 0.5, 0.05, 0]);
  /* gocce */
  gocce.forEach((g, i) => { if (g.r > 0) { g.vita -= dt; if (g.bolla) { g.vy = segui(g.vy, -150 - g.r * 9, 5, dt); g.x += Math.sin(t * 7 + g.f) * 26 * dt; } else g.vy += 2300 * dt; g.x += (g.vx || 0) * dt; g.y += g.vy * dt; const l = linee.find((k) => k.y > -m); const y = g.bolla ? (lv ? quota(lv, clamp(g.x / W)) : 0) : l ? quota(l.id === 'riempila' && lv ? lv : l, clamp(g.x / W)) : H + 90; if (g.vita < 0 || g.y > H + 60 || (g.bolla ? g.y < y : g.vy > 0 && g.y > y)) { if (!g.bolla && l && g.vita > 0) urto(l, clamp(g.x / W), -g.r * 7, 0.016); g.r = 0; } } G4.splice(i * 4, 4, g.x || 0, g.y || 0, g.bolla ? -g.r : g.r, g.tipo || 0); }); q.set('gocce', G4);
  cambiaScritta(dt);
  /* mare */
  const inT = clamp((S - su.tuffo) / (su.fine - su.tuffo - Hs)); if (S > su.tuffo - H * 1.2) { const rap = telefono ? 540 / 720 : 1280 / 720, vh = vert ? Hs * 0.86 : Math.max(Hs, W / rap), vw = Math.max(vh * rap), y0 = Math.max(0, su.tuffo - S) + Math.min(0, su.fine - S - Hs) - cima; q.set('bordo', vert ? 1 : 0); tuffo.vai(tratto(inT, 0.0, 0.97)); q.set('video', [(W - vw) / 2, y0 + (vert ? 0 : (Hs - vh) * 0.35), vw, vh]); }
  html.style.setProperty('--tuffo', inT.toFixed(3)); sporca = false; dopo?.(inT);
}
let dopo = null; export const alMare = (f) => { dopo = f; };
if (!q.ok) { titoloR.textContent = 'Riempila dove vuoi'; bottone.hidden = true; } else quandoVicino(sez.larga, () => { tuffo.carica(); tuffo.pronta.then(() => q.texture('V', tuffo)); });

/** Inchiostro giusto per il menu in quel punto dello schermo (null se la vasca non è lì). */
export function inkA(x, y) { if (!q.ok) { const id = ORDINE.findLast((k) => su[k] - scrollY <= y); return scrollY + y < su.fine ? FASCE[id]?.ink : null; } if (S > su.fine - 40) return null; const c = Math.min(0, su.fine - S - H); let f = visibile[0]; linee.forEach((l, i) => { if (y - c > quota(l, clamp(x / W))) f = visibile[i + 1]; }); return FASCE[f]?.ink; }
/** Pendenza e altezza dell'acqua in x (pixel): serve ai testi che galleggiano. */
export const pelo = (x) => ({ alto: mare.quota(clamp(x / W)), china: mare.china(clamp(x / W), 0.09) });

/* ---------- dito e mouse ---------- */
{ let px = 0.5, py = 0.5, x = 0.5, y = 0.5, tocca = 0, fermo = 0;
  const muovi = (cx, cy, cl, forte) => {
    const c = Math.min(0, su.fine - scrollY - H), nx = cx / W, ny = (cy - c) / H, dx = cx - x * W, dy = cy - c - y * H; x = nx; y = ny; fermo = 0; tocca = Math.min(1, tocca + Math.hypot(dx, dy) / 60);
    for (const l of linee) { const Y = quota(l, clamp(nx)), d = cy - c - Y; if (Math.abs(d) < 90) { const k = 1 - Math.abs(d) / 90; urto(l, clamp(nx), clamp(-dy * 9 * k - Math.abs(dx) * 3.4 * k, -420, 420) * forte, 0.032); } }
  };
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') muovi(e.clientX, e.clientY, 0, 1); }, { passive: true }); addEventListener('touchmove', (e) => { const k = e.touches[0]; muovi(k.clientX, k.clientY, 0, 0.6); }, { passive: true });
  addEventListener('pointerdown', (e) => { x = px = e.clientX / W; y = py = (e.clientY - Math.min(0, su.fine - scrollY - H)) / H; tocca = 1; if (e.target.closest('a,button:not(#rubinetto),input,label,summary')) return; const c = Math.min(0, su.fine - scrollY - H); for (const l of linee) { if (l.id === 'piena') continue; const X = clamp(e.clientX / W), Y = quota(l, X), d = Math.abs(e.clientY - c - Y); if (d < 260) { urto(l, X, -900 * (1 - d / 300), 0.04); const pp = PAROLE.find((k) => k.sotto === l.id); if (pp) spruzza(X * W, Y, 5, 700 * (1 - d / 420), pp.goccia); } } }, { passive: true });
  q.prima = (dt) => { q.guarda?.(dt); fermo += dt; if (fermo > 0.06) tocca = segui(tocca, 0, 10, dt); q.set('ago', [x, y, px, py]); q.set('forza', ridotto ? 0 : tocca * 0.85); px = x; py = y; };
}
nitido(q);

/** La borraccia arriva dall'alto, lo schizzo scoppia, le lettere cadono in acqua. */
export function apertura() {
  partita = true; const o = { giu: -1.25, apri: 0 }, porta = () => { scesa = o.giu; q.set('giu', o.giu); q.set('apri', o.apri); };
  if (ridotto || scrollY > su.collo * 0.4 || !q.ok) { scesa = 0; q.set('giu', 0); q.set('apri', 1); galla.scegli(Math.max(0, galla.ora)); return; }
  galla.scegli(0, true); porta(); const l = () => linee.find((k) => k.id === 'collo');
  gsap.timeline({ onUpdate: porta }).to(o, { giu: 0.035, duration: 0.62, ease: 'power2.in' }, 0.1).add(() => { const k = l(); if (!k) return; const x = foto.cx / W + 0.05; urto(k, x, -1500, 0.06); urto(k, x - 0.12, 700, 0.05); urto(k, x + 0.12, 700, 0.05); mare.sbatti(-260); spruzza(x * W, k.y, 9, 1050, 0, 1.4); }).to(o, { giu: 0, duration: 0.9, ease: 'elastic.out(1,.6)' }).to(o, { apri: 1, duration: 1.05, ease: 'expo.out' }, 0.68);
}
export const vascaOk = () => q.ok;
