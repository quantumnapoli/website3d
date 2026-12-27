// Lastra. Una lama di luce attraversa il sito: apre il telefono, entra nell'obiettivo, porta il giorno nella piazza.
import { gsap, ScrollTrigger, ridotto, telefono as stretto760, dito, clamp, lerp, tratto, dolce, segui, ciclo, scorri, progresso, quandoVicino, mentreVisibile, Sequenza, Quadro, righeAllEntrata, avvia, foto } from './_shared/engine/film/index.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const M = 'media/', html = document.documentElement, vuota = () => { const c = Object.assign(document.createElement('canvas'), { width: 2, height: 2 }), x = c.getContext('2d'); x.fillStyle = '#00014d'; x.fillRect(0, 0, 2, 2); return c; }; // finché la foto non arriva si vede il blu della pagina, non il nero
const COLORI = [
  { nome: 'Oltremare', foto: 'kv', fondo: '#0a22d6', testo: '#fff', cornice: 'fronte-taglio', sfondo: ['#1233f0', '#0514a0', '#00014d', '#5f80ff'] },
  { nome: 'Sabbia', foto: 'sabbia', fondo: '#c08f61', testo: '#1d1004', cornice: 'fronte-sabbia', sfondo: ['#96683d', '#74481f', '#33190a', '#e8c39c'] },
  { nome: 'Corallo', foto: 'corallo', fondo: '#c3262a', testo: '#fff', cornice: 'fronte-corallo', sfondo: ['#f04a45', '#a5151c', '#3d000b', '#ff9d92'] },
  { nome: 'Bosco', foto: 'bosco', fondo: '#003f22', testo: '#fff', cornice: 'fronte-bosco', sfondo: ['#0d7a48', '#004a28', '#001307', '#5fc994'] },
];
let scelto = 0;
scorri();

/* ================= Il viaggio: un solo quadro per telefono, pezzi, obiettivo e piazza ================= */
const viaggio = $('#viaggio'), tela = $('#tela'), scena = $('#viaggio .scena');
let ritto = innerWidth / innerHeight < 1.05; // schermo in piedi: foto verticale e pila ruotata
// Dalla foto (coordinate in altezze di foto) al vetro del telefono: a = da un lato lungo all'altro, b = dall'alto al basso.
const VETRO = { kv: [1.8447, 1.55774, -1.88564, 0, -0.79011, 1.06101, 0.70571, 0, -0.01677, 0.08296, 1, 0], kvp: [4.21429, 2.06989, -1.82353, 0, -1.23302, 1.85963, -0.22353, 0, -0.06294, 0.04293, 1, 0] };
const LAMA = 0.73; // dove sta la lama nella foto di partenza del video
// I sei pezzi nella foto aperta: alto sinistra, alto destra, basso destra, basso sinistra.
const PEZZI = [
  [0.25, 0.548, 0.3313, 0.4632, 0.5653, 0.8314, 0.476, 0.957], [0.3553, 0.4157, 0.4033, 0.3824, 0.6267, 0.7423, 0.5893, 0.7981],
  [0.4073, 0.3373, 0.46, 0.3017, 0.684, 0.6603, 0.64, 0.7233], [0.47, 0.2601, 0.5373, 0.2102, 0.7333, 0.5439, 0.68, 0.614],
  [0.54, 0.1663, 0.604, 0.1295, 0.808, 0.4869, 0.76, 0.5523], [0.6127, 0.0855, 0.67, 0.0487, 0.8727, 0.3979, 0.83, 0.4537],
];
const LENTE = [0.3441, 0.6238], INGRANDISCI = 9.9; // l'obiettivo sulla scocca e quanto va ingrandito per coincidere con la macro
const GL_VETRO = `
const vec2 K=vec2(.555,1.);
vec2 vetro(vec2 p, vec4 H[3]){ vec3 q=vec3(p,1.); return vec2(dot(H[0].xyz,q),dot(H[1].xyz,q))/dot(H[2].xyz,q); }
float sagoma(vec2 g){ vec2 q=abs((g-.5)*K)-(.5*K-.09); return length(max(q,0.))+min(max(q.x,q.y),0.)-.09; }
vec3 lato(sampler2D s, vec2 u, vec2 dx, vec2 dy){ vec2 c=clamp(u,0.,1.); vec3 x=textureGrad(s,c,dx,dy).rgb; float f=smoothstep(0.,.05,max(max(u.x-1.,-u.x),max(u.y-1.,-u.y))); return f<=0.?x:mix(x,textureLod(s,c,u.y>1.?6.5:5.).rgb,f); }
float lum(vec3 c){ return dot(c,vec3(.3,.5,.2)); }
`;

const strati = new Sequenza(M + 'strati', { subito: false }), lente = new Sequenza(M + 'obiettivo', { subito: false });
const q = new Quadro(tela, {
  texture: { A: foto(M + (ritto ? 'kvp-pulito' : 'kv-pulito')), B: foto(M + (ritto ? 'dentrop-pulito' : 'dentro-pulito')), S: vuota(), E: vuota(), O: vuota(), Z: vuota(), N: vuota(), G: vuota() },
  valori: {
    geo: VETRO[ritto ? 'kvp' : 'kv'], pos: [0.5, 0.5, 1], la: 1.1, ap: 1, acc: 0, sguardo: [0, 0], ritto: ritto ? 1 : 0,
    film: 0, vis: [0.5, 0.5, 1, 0], vs: [0.5, 0.5], nit: 0, att: 0, evid: 0, pezzi: PEZZI.flat(),
    tuffo: 0, altoO: 1, rapO: 1, passo: 0, zoom: 1, nitS: 0, svil: 0, giorno: 0, fuoco: 0.5,
  },
  frag: GL_VETRO + `
  /* ---------- il telefono e la lama ---------- */
  vec3 scocca(vec2 u, vec2 dx, vec2 dy){
    vec2 dim=vec2(Ad.x/Ad.y,1.), g=vetro(u*dim,geo); float s=sagoma(g), dentro=smoothstep(.003,-.003,s), fondo_=smoothstep(0.,-.09,s);
    vec2 n=normalize(vec2(geo[0].x,geo[0].y)); float d=(g.x-la)*.763;
    float lente_=exp(-pow(d/.016,2.))*sign(d)*.004*dentro; vec2 w=u+n*lente_/dim;
    vec3 a=lato(A,w,dx,dy), b=lato(B,w+sguardo*.009*fondo_/dim,dx,dy);
    float m=smoothstep(-.0012,.0012,d)*smoothstep(.0012,-.0012,d-ap), fuori=smoothstep(0.,.45,ap)*smoothstep(1.05,.35,la);
    // il vetro chiuso si accende vicino alla luce
    float dc=max(-d,0.); a*=1.+dentro*(1.5*exp(-dc/.035)+.55*exp(-dc/.16));
    // sotto il vetro ogni pezzo prende luce sul lato rivolto alla lama
    vec2 e=1.3/Bd; float gx=lum(textureLod(B,w+vec2(e.x,0.),1.).rgb)-lum(textureLod(B,w-vec2(e.x,0.),1.).rgb), gy=lum(textureLod(B,w+vec2(0.,e.y),1.).rgb)-lum(textureLod(B,w-vec2(0.,e.y),1.).rgb);
    float ds=max(d,0.), vicino=exp(-ds/.075), riflesso=max(dot(vec2(gx,gy),n),0.)*vicino;
    b=mix(b, b*(.82+1.15*vicino)+(b*1.6+vec3(.25,.4,1.)*.5)*riflesso*7., dentro);
    vec3 c=mix(a,b,mix(fuori,m,dentro));
    // la lama
    float fondoL=mix(.832,.978,smoothstep(0.,.35,ap)), punta=smoothstep(mix(.032,.014,smoothstep(0.,.35,ap))-.004,mix(.032,.014,smoothstep(0.,.35,ap))+.004,g.y)*smoothstep(fondoL+.006,fondoL-.006,g.y)*step(-.02,la)*step(la,1.02), tratto_=smoothstep(.0068,.0048,abs(d))*punta*dentro;
    float alone=punta*dentro*(.30*exp(-abs(d)/.012)+.12*exp(-abs(d)/.05));
    float buio=mix(.02+.75*exp(-abs(d)/.06)*dentro*punta,1.,acc); c*=buio;
    c+=vec3(.45,.62,1.)*alone; return mix(c,vec3(.93,.96,1.),tratto_);
  }
  /* ---------- i sei pezzi ---------- */
  vec2 quadro(vec2 uv, float zoomExtra){ vec2 p=(uv-vs)*vec2(ris.x/ris.y,1.)/(vis.z*zoomExtra); float c=cos(vis.w), s=sin(vis.w); return vis.xy+vec2(c*p.x-s*p.y,s*p.x+c*p.y)/vec2(1.7778,1.); }
  float lati(vec2 p, int i){ vec4 a=pezzi[i*2], b=pezzi[i*2+1]; vec2 v0=a.xy,v1=a.zw,v2=b.xy,v3=b.zw, r=vec2(1.7778,1.); float d=-9.; vec2 e,k;
    e=normalize((v1-v0)*r); d=max(d,dot((p-v0)*r,vec2(e.y,-e.x))); e=normalize((v2-v1)*r); d=max(d,dot((p-v1)*r,vec2(e.y,-e.x))); e=normalize((v3-v2)*r); d=max(d,dot((p-v2)*r,vec2(e.y,-e.x))); e=normalize((v0-v3)*r); d=max(d,dot((p-v3)*r,vec2(e.y,-e.x))); return d; }
  vec3 smontato(vec2 f, vec2 dx, vec2 dy){
    vec2 e=vec2((f.x+.00638+.0021*f.y)/1.01191,(f.y-.00032)/.99622); vec3 c=vec3(0.);
    if(nit<1.) c=textureGrad(S,clamp(f,.003,.997),dx,dy).rgb; if(nit>0.) c=mix(c,textureGrad(E,clamp(e,.002,.998),dx,dy).rgb,nit);
    float o=max(max(-f.x,f.x-1.),max(-f.y,f.y-1.)), k=smoothstep(-.05*ritto,.03,o); if(k>0.) c=mix(c,textureLod(E,clamp(e,vec2(.05),vec2(.95,.9)),6.).rgb,k);
    if(evid>0.){ float acceso=0., tutti=0.; for(int i=0;i<6;i++){ float d=lati(e,i), m=smoothstep(.001,-.007,d); if(i==4) m*=smoothstep(-.036,-.026,d); tutti=max(tutti,m); acceso=max(acceso,m*max(0.,1.-abs(att-float(i)))); } c*=mix(1.,mix(.46,1.3,acceso),tutti*evid); }
    return c;
  }
  /* ---------- l'obiettivo, il sensore, la foto ---------- */
  const vec2 CS=vec2(.5005,.4985), MS=vec2(.1968,.2265);
  vec3 macro(vec2 w, vec2 dx, vec2 dy){ return textureGrad(O,clamp((w-.5)*vec2(rapO,1.)+.5,.002,.998),dx*vec2(rapO,1.),dy*vec2(rapO,1.)).rgb; }
  vec2 daSchermo(vec2 uv){ return .5+(uv-.5)*vec2(ris.x/ris.y/1.7778,1.)/altoO; }
  float zmax(){ vec2 h=vec2(ris.x/ris.y/1.7778,1.)*.5/altoO; return max(h.x/MS.x,h.y/MS.y)*1.012; }
  vec2 fotoDa(vec2 r){ vec2 w=.5+(r-.5)*2.*MS*zoom, uv=.5+(w-.5)*altoO/vec2(ris.x/ris.y/1.7778,1.); uv=(uv-.5)*(zmax()/zoom)+.5; return copri(uv,Nd,vec2(fuoco,.5)); }
  vec3 piazza(vec2 p, vec2 dx, vec2 dy){
    vec3 n=textureGrad(N,p,dx,dy).rgb; if(giorno<=0.) return n; vec3 g=textureGrad(G,p,dx,dy).rgb, NN=lin(n), D=lin(g); float k=giorno;
    float alba=smoothstep(0.,.5,k); vec3 ombra=NN*mix(1.,.3,alba)+D*vec3(.13,.2,.4)*alba;
    vec2 q1=(p-vec2(.177,.685))/vec2(.036,.100), q2=(p-vec2(.500,.674))/vec2(.031,.140); float gente=max(smoothstep(1.15,.8,length(q1)),smoothstep(1.15,.8,length(q2))); // chi di notte non c'è arriva tutto insieme
    ombra=mix(ombra, mix(NN*mix(1.,.3,alba)+vec3(.30,.26,.20)*vec3(.13,.2,.4)*alba, D*(vec3(.13,.2,.4)*alba+vec3(.10,.075,.06)), smoothstep(.235,.265,k)), gente);
    float riga=k*1.72-.46-(p.y*.92+(1.-p.x)*.30)+(rumore(p*vec2(30.,17.))-.5)*.02, sole=smoothstep(-.008,.008,riga);
    vec3 luce=mix(vec3(1.3,.70,.34),vec3(1.),smoothstep(0.,.5,riga)); vec3 c=mix(ombra,D*luce,sole);
    float cielo=smoothstep(.03,.14,g.b-g.r)*smoothstep(.42,.30,p.y); vec3 alto=mix(mix(NN,vec3(.03,.09,.34),alba),D,smoothstep(.35,.95,k)); c=mix(c,alto,cielo);
    c=srgb(c); return c*mix(1.,mix(.52,1.,smoothstep(0.,.17,v.y)),k)*mix(1.,mix(.5,1.,smoothstep(1.,.62,v.y)),smoothstep(.35,.9,k));
  }
  vec3 obiettivo(){
    vec2 w0=daSchermo(v), w=CS+(w0-.5)/zoom, dx=dFdx(w), dy=dFdy(w); vec3 c=vec3(0.); vec2 r=(w-CS)/(2.*MS)+.5; float in_=step(0.,r.x)*step(r.x,1.)*step(0.,r.y)*step(r.y,1.);
    if(svil<1.){ if(nitS<1.) c=macro(w,dx,dy); if(nitS>0.){ vec2 z=vec2((w.x+.00458+.0005*w.y)/1.00855,(w.y-.00083-.0012*w.x)/.99754); c=mix(c,textureGrad(Z,clamp(z,.002,.998),dx,dy).rgb,nitS); } }
    if(svil>0.){ vec2 p=fotoDa(r), px=dFdx(p), py=dFdy(p); vec2 n=vec2(74.,48.);
      if(svil<1.) for(int k=0;k<3;k++){ vec2 id=floor(r*n), rc=(id+.5)/n, f=abs(fract(r*n)-.5); vec2 pc=fotoDa(rc); float lod=log2(max(abs(fotoDa(rc+vec2(1./n.x,0.)).x-pc.x)*Nd.x,1.));
        vec3 x=textureLod(N,clamp(pc,.0,1.),lod).rgb; float soglia=caso(id+float(k)*31.)*.22+(1.-sqrt(lum(x)))*.42+float(k)*.24; float si=step(soglia,svil*1.32)*in_; float maglia=mix(1.,smoothstep(.5,.40,max(f.x,f.y))*1.25,float(2-k)*.38);
        c=mix(c,x*maglia,si); n*=2.; }
      float fine=smoothstep(.8,1.,svil)*in_; if(svil>=1.) fine=1.; if(fine>0.) c=mix(c,piazza(p,px,py),fine); }
    return c*mix(1.,mix(.34,1.,smoothstep(.02,.15,v.y)),smoothstep(1.,1.25,zoom)*(1.-smoothstep(.8,1.,svil)*.45));
  }
  void main(){
    vec3 c=vec3(0.);
    if(passo<.5){
      vec2 a=(v-pos.xy)*vec2(ris.x/ris.y/(Ad.x/Ad.y),1.)/pos.z+.5+sguardo*.004, ax=dFdx(a), ay=dFdy(a);
      if(film<1.) c=scocca(a,ax,ay);
      if(film>0.){
        // tuffo: l'obiettivo si gira verso chi guarda (l'ellisse diventa un cerchio)
        vec2 f=quadro(v,1.); if(tuffo>0.){ vec2 h=(f-vec2(${LENTE.join(',')}))*vec2(1.7778,1.), mag=vec2(.80,.60), mn=vec2(-.60,.80); float st=mix(1.,.74,smoothstep(0.,.8,tuffo)); h=mag*dot(h,mag)+mn*dot(h,mn)*st; f=vec2(${LENTE.join(',')})+h/vec2(1.7778,1.); }
        vec2 fx=dFdx(f), fy=dFdy(f); vec3 s=smontato(f,fx,fy);
        if(tuffo>0.){ vec2 o=.5+((v-vs)*vec2(ris.x/ris.y,1.)/(vis.z/${INGRANDISCI.toFixed(1)}))/vec2(1.7778,1.); vec2 h=(o-.5)*vec2(1.7778,1.); float st=mix(1.3,1.,smoothstep(0.,.8,tuffo)); float ca=cos(vis.w), sa=sin(vis.w); vec2 mn=vec2(ca*-.60+sa*.80,-sa*-.60+ca*.80); h+=mn*dot(h,mn)*(st-1.);
          float R=length(h), stretta=step(1.1,rapO); vec2 oo=(o-.5)*vec2(rapO,1.)+.5; float cornice_=smoothstep(.0,.16,min(min(oo.x,1.-oo.x),(min(oo.y,1.-oo.y))*.7)); float m=max(smoothstep(.02,-.02,R-mix(.452,.345,stretta))*smoothstep(.10,.34,tuffo), smoothstep(.42,.86,tuffo)*mix(cornice_,1.,smoothstep(.85,1.,tuffo))); o=.5+h/vec2(1.7778,1.); if(m>0.) s=mix(s,macro(o,dFdx(o),dFdy(o)),m); }
        if(ritto>.5){ vec2 g=vetro(a*vec2(Ad.x/Ad.y,1.),geo); vec2 lar=vec2(ris.x/ris.y/(Ad.x/Ad.y),1.)/pos.z, dm=vec2(Ad.x/Ad.y,1.); float d=g.x-mix(vetro(((vec2(1.)-pos.xy)*lar+.5)*dm,geo).x+.12,vetro((-pos.xy*lar+.5)*dm,geo).x-.12,film); c=mix(c,s,smoothstep(-.002,.002,d)); float k=smoothstep(0.,.06,film)*smoothstep(1.,.94,film); c=mix(c,vec3(.93,.96,1.),smoothstep(.013,.008,abs(d))*k); c+=vec3(.2,.35,1.)*.35*exp(-abs(d)/.05)*k; }
        else c=mix(c,s,film);
      }
    } else c=obiettivo();
    o=vec4(c+(caso(gl_FragCoord.xy)-.5)/255.,1.);
  }`,
});

/* ---------- dove sta la luce ---------- */
const luce = { la: 1.12, meta: 0.44, provato: false, acc: ridotto ? 1 : 0, avvio: ridotto ? 1 : 0 }, cima = $('.a-cima'), tocca = $('#tocca'), manopola = $('#luce');
let misura = { rq: 1.6, W: 1440, H: 900 }, posa = [0.5, 0.5, 1];
function misure() {
  const r = scena.getBoundingClientRect(); misura = { rq: r.width / r.height, W: r.width, H: r.height }; const { rq } = misura;
  posa = ritto ? [0.5 - 0.03 * clamp(1 - rq), 0.5, 1] : [clamp(0.5 + (rq - 1.3) * 0.04, 0.5, 0.54), 0.5, 1];
  if (q.ok) { q.set('pos', posa); q.set('altoO', Math.max(1, rq / 1.7778)); q.set('rapO', stretto760 ? 1.7778 / 0.75 : 1); }
}
/** Punto dello schermo (0..1) → punto sul vetro (a, b). */
function sulVetro(x, y) { const dim = ritto ? 0.5614 : 1.7814, H = VETRO[ritto ? 'kvp' : 'kv'], u = ((x - posa[0]) * misura.rq / dim / posa[2] + 0.5) * dim, w = (y - posa[1]) / posa[2] + 0.5, k = H[8] * u + H[9] * w + 1; return [(H[0] * u + H[1] * w + H[2]) / k, (H[4] * u + H[5] * w + H[6]) / k]; }
const ZONE = [['Fotocamere', 0.04, 0.45, 0.02, 0.4], ['Processore', 0.45, 1, 0, 0.25], ['Bobina di ricarica', 0.45, 0.95, 0.25, 0.48], ['Batteria', 0.04, 0.97, 0.48, 0.88], ['Altoparlante', 0.04, 0.97, 0.88, 1]];
const invito = tocca.innerHTML; let detto = invito;
function dici(t) { const h = t ? `<span>${t}</span>` : invito; if (h === detto) return; detto = h; tocca.innerHTML = h; }
function punta(e) {
  if (fase !== 'cima') return; const r = scena.getBoundingClientRect(), [a, b] = sulVetro((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  if (e.isTrusted || e.finto) luce.provato = true; luce.meta = clamp(a, -0.08, 1.08); const z = ZONE.find((z) => a > z[1] && a < z[2] && b > z[3] && b < z[4]); dici(z?.[0]);
}
scena.addEventListener('pointermove', punta); scena.addEventListener('pointerdown', punta);
manopola.addEventListener('input', () => { luce.provato = true; luce.meta = manopola.value / 100; });
let fase = 'cima', occhio = [0, 0], occhioMeta = [0, 0];
if (!dito && !ridotto) addEventListener('pointermove', (e) => { occhioMeta = [e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5]; }, { passive: true });

/* ---------- la regia: quote in schermi di scroll ---------- */
const T = { chiude: [0.22, 0.8], film: [0.8, 1.05], strati: [0.95, 2.95], nitido: [2.95, 3.12], evid: [3.2, 5.6], tuffo: [5.75, 6.8], lente: [7.05, 9.1], nitS: [9.05, 9.15], sensore: [9.15, 10.2], sviluppo: [9.55, 10.45], giorno: [10.95, 12.7], fine: 13.1 };
const quote = { cima: 0, dentro: 3.45, fotocamera: 6.95, piazza: 10.65 };
const atti = $$('.atto'), voci = $$('.pezzi li'), ora = $('#ora'), dida = $$('.didascalia span');
const vivo = (el, si) => { if (el && el._v !== si) { el._v = si; el.classList.toggle('vivo', si); } };
// Lo stacco della scocca (fotogrammi 38-52) passa svelto: è lo scatto dell'apertura, e lì il video è meno preciso.
const TAPPE = [[0, 0], [0.42, 38], [0.5, 52], [1, 119]], TAPPE_RITTO = [[0, 34], [0.05, 38], [0.13, 52], [1, 119]];
const tappa = (k) => { const T = ritto ? TAPPE_RITTO : TAPPE, i = Math.max(1, T.findIndex((x) => x[0] >= k)); return [T[i - 1][1], T[i][1], tratto(k, T[i - 1][0], T[i][0])]; };
let quota = 0, S = 0; // S = schermi percorsi
function regia(s) {
  S = s; const t = (k) => tratto(s, ...T[k]); fase = s < 0.55 ? 'cima' : s < 5.75 ? 'pezzi' : s < 9.35 ? 'lente' : 'piazza';
  atti.forEach((a) => { const mio = { 'a-cima': 'cima', 'a-pezzi': 'pezzi', 'a-lente': 'lente', 'a-piazza': 'piazza' }[a.classList[1]]; a.classList.toggle('ora-qui', mio === fase); });
  // testi
  const pronta = html.classList.contains('pronta');
  vivo($('.a-cima .alto'), pronta && s < 0.3); vivo(tocca, pronta && s < 0.22);
  vivo($('.a-pezzi .alto'), s > 2.45 && s < 5.7);
  const passo_ = (T.evid[1] - T.evid[0]) / 6, g = (s - T.evid[0]) / passo_, i = clamp(Math.floor(g), 0, 5);
  voci.forEach((li, k) => { li.classList.toggle('mostra', s > 2.72 + k * 0.06 && s < 5.7); vivo(li, s > T.evid[0] - 0.1 && s < 5.7 && k === i); });
  const [f1, f2, f3] = $$('.frase .q'); vivo(f1, s > 6.6 && s < 7.32); vivo(f2, s > 7.5 && s < 8.6); vivo(f3, s > 8.75 && s < 9.42);
  const k = dolce(t('giorno')) * 0.35 + t('giorno') * 0.65, min = Math.round((k < 0.25 ? 360 * Math.pow(k / 0.25, 0.62) : 360 + 360 * Math.pow((k - 0.25) / 0.75, 1.05)) / 5) * 5; ora.textContent = `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
  vivo($('.a-piazza .ora'), s > 10.45); vivo($('.didascalia'), s > 10.45); const quando = k < 0.06 ? 'notte' : k > 0.8 ? 'giorno' : 'alba'; dida.forEach((d) => d.classList.toggle('mostra', d.dataset.quando === quando));
  if (!q.ok) return;
  // immagine
  const { rq } = misura; q.set('film', dolce(t('film')));
  const st = t('strati'); strati.vai(gsap.utils.interpolate(...tappa(st)) / 119); q.set('nit', t('nitido'));
  const sotto = Math.floor(clamp(g, 0, 5.999)), resto = clamp(g, 0, 5.999) - sotto; q.set('att', clamp(sotto + dolce(tratto(resto, 0.82, 1)), 0, 5)); q.set('evid', dolce(tratto(s, 3.12, 3.24)) * (1 - dolce(tratto(s, 5.55, 5.72))));
  // posizione: in orizzontale il fotogramma riempie, in verticale la pila si raddrizza
  let centro = [0.5, 0.5], sch = [posa[0], 0.5], alto = 1, ang = 0;
  if (ritto) { const w = Math.min(rq, 0.72), r = dolce(tratto(st, 0.12, 0.62)); centro = [lerp(0.505, 0.566, r), lerp(0.42, 0.476, r)]; sch = [0.5, lerp(0.54, rq > 0.6 ? 0.52 : 0.5, r)]; alto = lerp(w * 1.5, Math.min(w * 1.2, 0.6), r); ang = lerp(0, 0.82, r); }
  const tu = t('tuffo'), altoO = Math.max(1, rq / 1.7778); if (tu > 0) { const z = dolce(tu), fin = altoO * INGRANDISCI, zz = alto * Math.pow(fin / alto, z), pan = clamp((1 - alto / zz) / (1 - alto / fin)); // il punto dell'obiettivo scivola verso il centro mentre si ingrandisce
    const c0 = centro, dx = (LENTE[0] - c0[0]) * 1.7778 * alto, dy = (LENTE[1] - c0[1]) * alto, ca = Math.cos(ang), sa = Math.sin(ang), px = sch[0] + (ca * dx + sa * dy) / rq, py = sch[1] + (-sa * dx + ca * dy); centro = LENTE; sch = [lerp(px, 0.5, pan), lerp(py, 0.5, pan)]; alto = zz; }
  q.set('vis', [centro[0], centro[1], alto, ang]); q.set('vs', sch); q.set('tuffo', tu);
  q.set('passo', s >= T.tuffo[1] ? 1 : 0); lente.vai(t('lente')); q.set('nitS', t('nitS'));
  const h = [rq / 1.7778 / 2 / altoO / 0.1968, 0.5 / altoO / 0.2265], zmax = Math.max(...h) * 1.012; q.set('zoom', Math.pow(zmax, dolce(t('sensore')))); q.set('svil', t('sviluppo')); q.set('giorno', k); q.set('fuoco', ritto ? lerp(0.3, 0.68, dolce(tratto(s, 10.6, 12.9))) : 0.5);
}
let luceB = 0;
q.prima = (dt, t) => {
  if (S > 1.2) return; const e = dolce(tratto(S, ...T.chiude));
  if (!luce.provato && html.classList.contains('pronta') && luce.avvio > 0.99 && !ridotto) { luceB += dt; luce.meta = 0.44 + Math.sin(luceB * 0.62) * 0.2; }
  luce.la = luce.avvio < 0.99 ? luce.la : segui(luce.la, luce.meta, luce.provato ? 11 : 4, dt);
  q.set('la', lerp(luce.la, LAMA, e)); q.set('ap', lerp(0.9, 0, e)); q.set('acc', luce.acc);
  occhio = [segui(occhio[0], occhioMeta[0], 5, dt), segui(occhio[1], occhioMeta[1], 5, dt)]; q.set('sguardo', occhio.map((x) => x * (1 - e)));
};

/* ---------- i nomi dei pezzi salgono a scala, ognuno accanto al suo ---------- */
function scala() {
  if (html.classList.contains('quieto')) { voci.forEach((l) => { l.firstElementChild.style.cssText = ''; }); return; } const { rq, W, H } = misura;
  voci.forEach((l, i) => { const b = l.firstElementChild; if (ritto) { b.style.cssText = ''; return; } const p = PEZZI[i], x = posa[0] + ((p[0] * 1.01191 - 0.00638 - 0.5) * 1.7778) / rq, y = 0.5 + (p[1] - 0.5); b.style.left = `${x * W - 14}px`; b.style.top = `${y * H}px`; });
}

/* ================= montaggio della pagina ================= */
const quieto = ridotto || !q.ok; // movimento ridotto o niente WebGL: le scene stanno una sotto l'altra, con le foto
if (quieto) {
  html.classList.add('quieto'); atti.forEach((a) => { a.id = a.dataset.segno; }); $$('.segno').forEach((s) => s.remove()); $$('.atto .riserva').forEach((r, i) => { r.hidden = q.ok && i === 0; }); $$('.q, .pezzi li').forEach((x) => x.classList.add('vivo', 'mostra')); dida.forEach((d) => d.classList.toggle('mostra', d.dataset.quando === 'alba'));
  if (q.ok) cima.prepend(tela); else { cima.querySelector('.solo-tasti').hidden = true; if (ritto) $('.riserva', cima).src = foto(M + 'dentrop'); }
} else {
  viaggio.style.height = `calc(${T.fine + 1} * 100svh)`;
  $$('.segno').forEach((s) => { s.style.top = `${(quote[s.id] / (T.fine + 1)) * 100}%`; });
  progresso(viaggio, (p) => { quota = p; regia(p * T.fine); });
}
if (!q.ok) $$('.riserva').forEach((r) => { r.hidden = false; });

/* ================= Il bordo ================= */
if (q.ok) quandoVicino($('#bordo'), () => {
  const b = new Quadro($('#filo'), { texture: { A: foto(M + 'bordo') }, valori: { x: 0.2 }, frag: `
    void main(){ vec2 u=copri(v,Ad,vec2(ris.x<ris.y?.36:.5,.5)); vec3 c=lin(texture(A,u).rgb); vec2 p=u*vec2(Ad.x/Ad.y,1.), d=normalize(vec2(1.2,-.59)); float s=dot(p-vec2(.356,.974),d)/1.59;
      float chiaro=smoothstep(.22,.75,dot(c,vec3(.33))), w=exp(-pow((s-x)/.11,2.)), largo=exp(-pow((s-x)/.34,2.)); vec3 spento=vec3(.012,.07,.62)*(.25+.75*largo)*(.4+.6*c.b); c=mix(c*mix(.42,1.35,largo), mix(spento,c*1.5,w), chiaro); o=vec4(srgb(c)+(caso(gl_FragCoord.xy)-.5)/255.,1.); }` });
  let p = 0, m = 0, a = 0; progresso($('#bordo'), (x) => { p = x; }, { inizio: 'top bottom', fine: 'bottom top' });
  $('#bordo').addEventListener('pointermove', (e) => { m = (e.clientX / innerWidth - 0.5) * (dito ? 0.5 : 0.9); }); b.prima = (dt) => { a = segui(a, m, 5, dt); b.set('x', ridotto ? 0.5 : lerp(-0.35, 1.35, p) + a); };
});

/* ================= Un telefono acceso, in HTML ================= */
const ICONE = { torcia: '<svg viewBox="0 0 24 24"><path d="M8 3h8v3.200l-2 3.300V20a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1V9.500L8 6.200z"/><path class="vuoto" d="M12 12.200v2.600"/></svg>', camera: '<svg viewBox="0 0 24 24"><path d="M8.600 5h6.800l1.300 2H20a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h3.300z"/><circle class="vuoto" cx="12" cy="13" r="3.400"/></svg>', chiudi: '<svg viewBox="0 0 24 24"><path class="filo" d="M6 6l12 12M18 6 6 18"/></svg>' };
const adesso = () => { const d = new Date(), h = String(d.getHours()).padStart(2, '0'), m = String(d.getMinutes()).padStart(2, '0'); return { h, m, s: d.getSeconds() + d.getMilliseconds() / 1000, giorno: d.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }), chiaro: d.getHours() >= 7 && d.getHours() < 19 }; };
function accendi(el, { tasti = false } = {}) {
  el.innerHTML = `<img class="cornice" src="${foto(M + 'fronte-taglio')}" alt="" width="976" height="2058" loading="lazy"><div class="vetrino"><div class="sfondo"><i></i></div><div class="blocco"><p class="data"></p><p class="orologio"></p><div class="avvisi"></div>${tasti ? `<div class="tasti"><button type="button" class="t-torcia" aria-pressed="false" aria-label="Torcia">${ICONE.torcia}</button><button type="button" class="t-camera" aria-label="Apri la fotocamera">${ICONE.camera}</button></div>` : ''}</div>${tasti ? `<div class="macchina" hidden><div class="mirino"><img alt="La piazza inquadrata dalla fotocamera"></div><button type="button" class="chiudi" aria-label="Chiudi la fotocamera">${ICONE.chiudi}</button><div class="ottiche" role="radiogroup" aria-label="Ingrandimento"><button type="button" role="radio" aria-checked="true" aria-label="Uno per">1×</button><button type="button" role="radio" aria-checked="false" aria-label="Due per">2×</button></div><div class="ultima" aria-hidden="true"></div><button type="button" class="scatto" aria-label="Scatta"></button><p class="solo-voce" role="status"></p></div>` : ''}</div>`;
  const data = $('.data', el), orologio = $('.orologio', el), i = $('.sfondo i', el);
  return { el, segna() { const a = adesso(); data.textContent = a.giorno; orologio.textContent = `${a.h}:${a.m}`; i.style.setProperty('--s', (a.s / 60).toFixed(4)); } };
}
const tel = accendi($('#telefono'), { tasti: true }), tel2 = accendi($('#avvisato'));
{ // l'ora vera, in grande: scorre quando cambia il minuto
  const [ho, mi] = $$('.cifra'); let prima = ''; const metti = (el, t) => { if (el.dataset.t === t) return; const nuovo = `<span>${t}</span>`, muovi = el.dataset.t && !ridotto; el.dataset.t = t; if (!muovi) { el.innerHTML = nuovo; return; } el.insertAdjacentHTML('beforeend', nuovo); const [a, b] = $$('span', el).slice(-2); gsap.to(a, { yPercent: -108, duration: 0.9, ease: 'expo.inOut', onComplete: () => a.remove() }); gsap.fromTo(b, { yPercent: 108 }, { yPercent: 0, duration: 0.9, ease: 'expo.inOut' }); };
  const batti = () => { const a = adesso(); tel.segna(); tel2.segna(); metti(ho, a.h); metti(mi, a.m); if (prima !== a.h + a.m) { prima = a.h + a.m; $('#schermo > h2').textContent = `Sono le ${a.h}:${a.m}`; } }; batti(); setInterval(batti, 1000);
}
{ const sez = $('#schermo'), torcia = $('.t-torcia'), mac = $('.macchina'), mirino = $('.mirino img'), blocco = $('#telefono .blocco'), otti = $$('.ottiche button'), scatto = $('.scatto'), ultima = $('.ultima'), voce = $('.macchina [role=status]'); let n = 0;
  torcia.addEventListener('click', () => { const si = sez.classList.toggle('accesa'); torcia.setAttribute('aria-pressed', si); sez.dataset.tono = si ? 'bianco' : 'nero'; tono(); });
  const apri = (si) => { mac.hidden = !si; blocco.inert = si; if (si) { mirino.src = foto(M + (adesso().chiaro ? 'piazza-giorno' : 'piazza-notte')); $('.scatto').focus({ preventScroll: true }); if (!ridotto) gsap.fromTo(mac, { clipPath: 'inset(82% 4% 3% 74% round 24%)' }, { clipPath: 'inset(0% 0% 0% 0% round 0%)', duration: 0.6, ease: 'expo.out', clearProps: 'clipPath' }); } else $('.t-camera').focus({ preventScroll: true }); };
  $('.t-camera').addEventListener('click', () => apri(true)); $('.chiudi').addEventListener('click', () => apri(false)); mac.addEventListener('keydown', (e) => { if (e.key === 'Escape') apri(false); });
  otti.forEach((b, i) => { const vai = () => { otti.forEach((x, k) => { x.setAttribute('aria-checked', k === i); x.tabIndex = k === i ? 0 : -1; }); mirino.style.scale = i ? 2 : 1; }; b.tabIndex = i ? -1 : 0; b.addEventListener('click', vai); b.addEventListener('keydown', (e) => { if (/Arrow/.test(e.key)) { e.preventDefault(); const o = otti[1 - i]; o.click(); o.focus({ preventScroll: true }); } }); });
  scatto.addEventListener('click', () => { n++; const f = document.createElement('span'); f.className = 'lampo'; mac.append(f); setTimeout(() => f.remove(), 400); ultima.style.backgroundImage = `url(${mirino.src})`; ultima.style.backgroundSize = otti[1].getAttribute('aria-checked') === 'true' ? 'auto 200%' : 'cover'; ultima.classList.remove('nuova'); void ultima.offsetWidth; ultima.classList.add('nuova'); voce.textContent = n === 1 ? 'Foto scattata' : `${n} foto scattate`; });
}

/* ================= Di sera ================= */
if (q.ok) quandoVicino($('#sera'), () => {
  const b = new Quadro($('#viso'), { texture: { A: foto(M + 'mano') }, valori: { l: 0.62, sx: 0.5 }, frag: `
    void main(){ vec2 u=copri(v,Ad,vec2(ris.x<ris.y?.62:.5,.5)); vec3 c=lin(texture(A,u).rgb); vec2 p=u*vec2(Ad.x/Ad.y,1.);
      vec2 q1=(p-vec2(1.16,.40))/vec2(.40,.42); float viso=exp(-dot(q1,q1)*1.5), mano=exp(-dot((p-vec2(1.16,.80))/vec2(.42,.26),(p-vec2(1.16,.80))/vec2(.42,.26))*1.6), m=clamp(max(viso,mano)*1.15,0.,1.);
      float tel=smoothstep(.0,.03,c.b-c.r*1.35)*smoothstep(.95,.35,length((p-vec2(1.0,.70))/vec2(.34,.22))); m*=1.-tel*.75;
      float k=mix(.10,2.15,l*l); vec3 tinta=mix(vec3(1.12,.95,.80),vec3(.94,1.,1.12),l); c*=mix(vec3(1.),tinta*k,m)*mix(.3,1.,smoothstep(.0,.17,v.y)); if(ris.x<ris.y) c*=mix(1.,.22,smoothstep(.62,.86,v.y)); o=vec4(srgb(c)+(caso(gl_FragCoord.xy)-.5)/255.,1.); }` });
  const lume = $('#lume'); let l = lume.value / 100; b.prima = (dt) => { l = segui(l, lume.value / 100, 10, dt); b.set('l', l); };
});
{ const l = $('#lume'); const f = () => { l.style.setProperty('--k', l.value / 100); if (!q.ok) $('#sera .riserva').style.filter = `brightness(${0.45 + l.value / 120})`; }; l.addEventListener('input', f); f(); }

/* ================= Riparazione ================= */
const RIPARA = [
  ['Vetro', 'Due viti accanto alla presa, poi si solleva.', 'M95 670Q95 625 150 598L690 140Q760 66 840 68L880 85L1140 205Q1180 230 1165 285L1140 300L560 870Q510 912 440 898L130 735Q95 710 95 670Z'],
  ['Batteria', 'Si stacca un connettore e viene via. Niente colla.', 'M490 1088L868 690L1085 800L1130 850L1085 900L1235 1000L1330 985L975 1398Z'],
  ['Fotocamere', 'È un modulo solo. La scheda non si tocca.', 'M1156 437a101 82 0 1 1 202 0a101 82 0 1 1-202 0ZM1004 587a107 92 0 1 1 214 0a107 92 0 1 1-214 0Z'],
  ['Bobina', 'Se il telefono non si ricarica più, si parte da qui.', 'M1167 775a142 117 0 1 1 284 0a142 117 0 1 1-284 0Z'],
];
{ let guardato = false; const box = $('#ripara'), buco = $('#buco'), banco = $('.banco'); $('#foto-banco').setAttribute('href', foto(M + 'banco'));
  const b = RIPARA.map(([n, f, d], i) => { const x = document.createElement('div'); x.innerHTML = `<button type="button" aria-expanded="false" aria-controls="rip${i}">${n}</button><p id="rip${i}"><span>${f}</span></p>`; box.append(x); const t = x.firstElementChild; const vai = (si) => { b.forEach((o, k) => { const v = si && k === i; o.x.classList.toggle('vivo', v); o.t.setAttribute('aria-expanded', v); }); buco.setAttribute('d', si ? d : ''); buco.setAttribute('transform', 'translate(360 340) scale(.5)'); banco.classList.toggle('cerca', si && guardato); };
    t.addEventListener('click', () => { b.scelta = i; vai(true); }); if (!dito) t.addEventListener('pointerenter', () => { b.scelta = i; vai(true); }); return { x, t, vai }; });
  b.scelta = 1; b[1].vai(true); // la voce è già aperta, così la pagina non cambia altezza; la foto si oscura quando arrivi
  mentreVisibile(box, { entra: () => setTimeout(() => { guardato = true; b[b.scelta].vai(true); }, ridotto ? 0 : 900) }); }

/* ================= Colori: un telefono, quattro fette lungo la lama ================= */
const ruota = (el, quando) => { // parole da scegliere, con le frecce
  const b = COLORI.map((c, i) => { const x = document.createElement('button'); x.type = 'button'; x.setAttribute('role', 'radio'); x.textContent = c.nome; x.style.setProperty('--i', i); el.append(x); x.addEventListener('click', () => quando(i, true)); x.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); const k = (i + d + 4) % 4; quando(k, false); b[k].focus({ preventScroll: true }); } }); return x; });
  return (k) => b.forEach((x, i) => { x.setAttribute('aria-checked', i === k); x.tabIndex = i === Math.max(k, 0) ? 0 : -1; });
};
let intero = -1, sopra = -1; // colore a tutto schermo, fetta sotto il puntatore
const segnaScala = ruota($('#scala'), (i, tocco) => { intero = tocco && intero === i ? -1 : i; prendi(i); });
const segnaScelte = ruota($('#scelte'), (i) => prendi(i));
function prendi(i) {
  scelto = i; const c = COLORI[i], a = $('#avviso'); segnaScala(intero); segnaScelte(i); a.style.setProperty('--fondo', c.fondo); a.style.setProperty('--testo', c.testo); c.sfondo.forEach((x, k) => tel2.el.style.setProperty('--w' + k, x)); a.dataset.tono = c.testo === '#fff' ? 'bianco' : 'nero'; $('.cornice', tel2.el).src = foto(M + c.cornice); $('#colori .riserva').src = M + c.foto + '.webp'; bozza(); if (html.classList.contains('pronta')) tono();
}
if (q.ok) quandoVicino($('#colori'), () => {
  const zona = $('#colori'), tagli = [0.24, 0.47, 0.69], ora = [...tagli], k = new Quadro($('#tinte'), { texture: Object.fromEntries(COLORI.map((c, i) => ['T' + i, foto(M + c.foto)])), valori: { geo: VETRO.kv, tagli: [...ora], pos: [0.5, 0.5, 1] }, frag: GL_VETRO + `
    void main(){ vec2 u=(v-pos.xy)*vec2(ris.x/ris.y/(T0d.x/T0d.y),1.)/pos.z+.5; vec2 dx=dFdx(u), dy=dFdy(u); vec2 g=vetro(u*vec2(T0d.x/T0d.y,1.),geo); float aa=fwidth(g.x)*.7;
      vec3 c=lato(T0,u,dx,dy); vec3 sab=lato(T1,u,dx,dy); sab*=mix(.85,1.,smoothstep(.72,.95,lum(sab))); c=mix(c,sab,smoothstep(-aa,aa,g.x-tagli.x)); c=mix(c,lato(T2,u,dx,dy),smoothstep(-aa,aa,g.x-tagli.y)); c=mix(c,lato(T3,u,dx,dy),smoothstep(-aa,aa,g.x-tagli.z)); o=vec4(c+(caso(gl_FragCoord.xy)-.5)/255.,1.); }` });
  let p0 = [0.5, 0.5, 1]; const mis = () => { const rq = zona.clientWidth / zona.clientHeight; p0 = rq > 1.05 ? [clamp(0.5 + (rq - 1.3) * 0.02, 0.46, 0.52), 0.5, 1] : [0.5 + 0.012 / rq, rq < 0.62 ? 0.56 : 0.55, Math.min(1, rq / 0.86)]; k.set('pos', p0); }; mis(); new ResizeObserver(mis).observe(zona);
  const fetta = (e) => { const r = zona.getBoundingClientRect(), H = VETRO.kv, x = (((e.clientX - r.left) / r.width - p0[0]) * r.width / r.height / 1.7814 / p0[2] + 0.5) * 1.7814, y = ((e.clientY - r.top) / r.height - p0[1]) / p0[2] + 0.5, a = (H[0] * x + H[1] * y + H[2]) / (H[8] * x + H[9] * y + 1); return ora.filter((t) => a > t).length; };
  $('#tinte').addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') sopra = fetta(e); }); $('#tinte').addEventListener('pointerleave', () => { sopra = -1; });
  $('#tinte').addEventListener('click', (e) => { const i = fetta(e); intero = intero >= 0 ? -1 : i; prendi(intero < 0 ? scelto : i); });
  k.prima = (dt) => { let m = tagli; if (intero >= 0) m = [0, 1, 2].map((i) => (i < intero ? -3.2 : 3.2)); else if (sopra >= 0) { const l = [0, 1, 2, 3].map((i) => (i === sopra ? 0.46 : 0.18)); m = [l[0], l[0] + l[1], l[0] + l[1] + l[2]]; } for (let i = 0; i < 3; i++) ora[i] = ridotto ? m[i] : segui(ora[i], m[i], intero >= 0 ? 4.2 : 6.5, dt); k.set('tagli', [...ora]); };
});

/* ================= Avviso: la notifica arriva sul telefono ================= */
const mail = $('#mail'), avvisi = $('.avvisi', tel2.el); let spedito = false;
function bozza() { const c = COLORI[scelto].nome.toLowerCase(), chi = mail.value.trim(); avvisi.innerHTML = `<div class="avviso${spedito ? ' arrivato' : ''}"><i style="--c:${COLORI[scelto].fondo}"></i><p><b>Lastra</b><span></span></p></div>`; $('.avviso span', avvisi).textContent = `Lastra ${c} è disponibile.${chi && mail.checkValidity() ? ` Lo scriviamo anche a ${chi}.` : ''}`; }
mail.addEventListener('input', () => { spedito = false; $('#esito').textContent = ''; mail.removeAttribute('aria-invalid'); bozza(); $('.riga').style.setProperty('--k', mail.checkValidity() && mail.value ? 1 : Math.min(0.72, mail.value.length / 30)); });
$('#modulo').addEventListener('submit', (e) => { e.preventDefault(); const ok = mail.value.trim() && mail.checkValidity(); mail.setAttribute('aria-invalid', !ok); $('#esito').textContent = ok ? 'È una prova: non abbiamo inviato né salvato niente.' : 'Controlla l’indirizzo email.'; if (!ok) { mail.focus(); return; } spedito = true; bozza(); if (!ridotto) gsap.fromTo(tel2.el, { x: 0 }, { keyframes: { x: [0, -5, 5, -4, 4, -2, 0] }, duration: 0.5, ease: 'none' }); });

/* ================= testata ================= */
const zone = $$('main > section, #viaggio');
function tono() { const y = 40; let t = 'bianco'; for (const z of zone) { const r = z.getBoundingClientRect(); if (r.top <= y && r.bottom > y) t = z.dataset.tono || (z.id === 'schermo' ? 'nero' : 'bianco'); } html.style.setProperty('--inchiostro', t === 'bianco' ? '#fff' : t === 'nero' ? '#060a2a' : t); }
addEventListener('scroll', tono, { passive: true });
{ const v = $$('.testa nav a'), qui = () => { let a = ''; const m = innerHeight * 0.5; for (const s of ['cima', 'dentro', 'fotocamera', 'schermo', 'riparazione', 'colori', 'avviso']) { const e = document.getElementById(s); if (e && e.getBoundingClientRect().top <= m) a = s; } const bordo = $('#bordo').getBoundingClientRect().top <= m, sera = $('#sera').getBoundingClientRect(); if ((a === 'fotocamera' && bordo) || (a === 'schermo' && sera.top <= m)) a = ''; v.forEach((x) => x.hash === '#' + a ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current')); }; addEventListener('scroll', qui, { passive: true }); }
const apri = $('.apri'), chiudi = () => { html.classList.remove('aperto'); apri.setAttribute('aria-expanded', false); apri.textContent = 'Menu'; };
apri.addEventListener('click', () => { const si = html.classList.toggle('aperto'); apri.setAttribute('aria-expanded', si); apri.textContent = si ? 'Chiudi' : 'Menu'; });
$('#voci').addEventListener('click', (e) => { if (e.target.closest('a')) chiudi(); }); addEventListener('keydown', (e) => { if (e.key === 'Escape' && html.classList.contains('aperto')) { chiudi(); apri.focus(); } });

/* ================= avvio ================= */
righeAllEntrata('[data-righe]'); prendi(0); misure(); scala();
new ResizeObserver(() => { misure(); scala(); if (!quieto) regia(S); }).observe(scena);
let largo = innerWidth; addEventListener('resize', () => { if (dito && innerWidth === largo) return; const r = innerWidth / innerHeight < 1.05; largo = innerWidth; if (r !== ritto && q.ok) { ritto = r; q.set('ritto', r ? 1 : 0); q.set('geo', VETRO[r ? 'kvp' : 'kv']); q.texture('A', foto(M + (r ? 'kvp-pulito' : 'kv-pulito'))); q.texture('B', foto(M + (r ? 'dentrop-pulito' : 'dentro-pulito'))); misure(); scala(); } });
await avvia([q.pronta], { avanza: (k) => $('#attesa').style.setProperty('--k', k) });
tono(); if (!quieto) regia(S);
if (!ridotto && q.ok) { // la lama si accende nel buio, scorre, poi si accende lo studio
  const via = ciclo(() => { q.sporco = true; }); luce.la = 0.86; gsap.timeline({ onComplete: via }).to(luce, { la: 0.44, duration: 2.1, ease: 'power2.inOut' }, 0.15).to(luce, { acc: 1, duration: 1.5, ease: 'power2.inOut' }, 0.75).set(luce, { avvio: 1 }, 2.3);
}
// il resto del viaggio si carica dopo la prima schermata
if (!quieto) { strati.carica(); q.texture('S', strati); const piu = () => { q.texture('E', foto(M + 'strati-aperto')); lente.carica(); q.texture('O', lente); q.texture('Z', foto(M + 'sensore')); q.texture('N', foto(M + 'piazza-notte')); q.texture('G', foto(M + 'piazza-giorno')); }; setTimeout(piu, 1200); }

/* la testata si toglie mentre si scende e torna appena si risale: così non passa mai sopra i testi */
{ let ieri = scrollY; const testa = document.querySelector('.testa'); addEventListener('scroll', () => { const d = scrollY - ieri; if (Math.abs(d) < 4) return; ieri = scrollY; testa.classList.toggle('via', d > 0 && scrollY > innerHeight * 0.5 && !document.documentElement.classList.contains('aperto')); }, { passive: true }); }
