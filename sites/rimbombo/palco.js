// Rimbombo, il palco: un solo quadro WebGL fisso dietro la pagina. Ogni scena è una fotografia di cui il quadro conosce i coni, il terreno e ciò che si può muovere.
// Tutte le misure sono in frazioni della foto orizzontale (2200×1235); le versioni verticali sono ritagli della stessa foto con il cielo prolungato.
import { Quadro, clamp } from './_shared/engine/film/index.js';

export const ASP = 2200 / 1235, N_ONDE = 10;
export const FOTO = ['kv', 'notte', 'cono-fermo', 'prato-alto', 'chiusa', 'aperta', 'manopole', 'spiaggia', 'cortile', 'bici', 'maniglia', 'alba'];
// ritaglio verticale: da x, largo quanto, quota di cielo aggiunta in alto
const RITAGLI = { kv: [0.415, 0.47, 0.2842], notte: [0.415, 0.47, 0.2842], alba: [0.415, 0.47, 0.2842], spiaggia: [0.5, 0.47, 0.2842], bici: [0.435, 0.47, 0.2842], cortile: [0.46, 0.47, 0.2842], maniglia: [0.36, 0.47, 0.2842], manopole: [0.42, 0.42, 0.1979], chiusa: [0.265, 0.47, 0.2842], aperta: [0.265, 0.47, 0.2842], 'cono-fermo': [0.3352, 0.4219, 0], 'prato-alto': [0.2891, 0.4219, 0] };

const CAMPO = { coni: [[0.5358, 0.5625, 0.0365, 0.0833], [0.6709, 0.5925, 0.0457, 0.0947]], asse: [-0.24, 0.06, 0.05, -0.18], terra: [0.645, 0.7, 0.262, 0], forza: 0.058, centro: [0.6709, 0.5925], fuocoY: 0.3 };
// tipo: 0 semplice, 1 prato di giorno, 2 prato di notte, 3 cono con la farina, 4 prato dall'alto, 5 smontata, 6 comandi, 7 cortile, 8 spiaggia
export const SCENE = {
  tramonto: { ...CAMPO, foto: 0, tipo: 1, tinta: '#8a6a34', zoom: [1, 1.05] },
  notte: { ...CAMPO, foto: 1, tipo: 2, tinta: '#0b1017', zoom: [1.05, 1.09] },
  farina: { foto: 2, tipo: 3, tinta: '#2a1a10', terra: [0.55, 0.58, -1, -1], forza: 0.012, centro: [0.55, 0.58], fuoco: 0, zoom: [1, 1.05], ombra: 0.8 },
  alto: { foto: 3, tipo: 4, tinta: '#343a0c', coni: [[0.4617, 0.5397, 0.0274, 0.049], [0.5489, 0.5145, 0.0274, 0.049]], asse: [0, 0, 0.1, -0.15], terra: [0.507, 0.527, -1, 5], forza: 0.03, centro: [0.507, 0.527], zoom: [1, 1.06], ombra: 0.42 },
  smontata: { foto: 4, tipo: 5, tinta: '#f3650c', coni: [[0.4062, 0.5927, 0.0557, 0.1021], [0.5933, 0.5929, 0.0557, 0.1021]], asse: [0, 0, 0.08, 0], terra: [0.5, 0.59, -1, -1], forza: 0, centro: [0.5933, 0.5929], zoom: [1, 1.1], sposta: 0.085 },
  comandi: { foto: 6, tipo: 6, tinta: '#c5601f', terra: [0.3, 0.55, -1, -1], forza: 0, centro: [0.547, 0.475], fuoco: 0, zoom: [1, 1.03] },
  spiaggia: { foto: 7, tipo: 8, tinta: '#c99a68', coni: [[0.6111, 0.6217, 0.0426, 0.0926], [0.7677, 0.6491, 0.053, 0.105]], asse: [-0.22, 0.06, 0.05, -0.2], terra: [0.74, 0.8, 0.3, 1], forza: 0.03, centro: [0.7677, 0.6491], fuoco: 0.85, zoom: [1, 1.05] },
  cortile: { foto: 8, tipo: 7, tinta: '#5a3c1c', coni: [[0.6122, 0.7162, 0.0333, 0.0801], [0.7392, 0.7475, 0.0447, 0.0942]], asse: [-0.24, 0.06, 0.05, -0.16], terra: [0.7, 0.85, -1, 2], forza: 0, centro: [0.7392, 0.7475], fuoco: 0.6, zoom: [1, 1.05], ombra: 0.75 },
  bici: { foto: 9, tipo: 0, tinta: '#a39a86', coni: [[0.5866, 0.3731, 0.0277, 0.0645], [0.6886, 0.378, 0.0354, 0.0727]], asse: [-0.2, 0.04, 0.05, 0], terra: [0.64, 0.46, -1, 3], forza: 0.01, centro: [0.6886, 0.378], fuoco: 0.5, zoom: [1, 1.05], ombra: -0.62 },
  maniglia: { foto: 10, tipo: 0, tinta: '#8c6a24', coni: [[0.4545, 0.8704, 0.0364, 0.1231], [0.609, 0.872, 0.0491, 0.1425]], asse: [-0.16, 0.05, 0.05, -0.33], terra: [0.5, 0.8, -1, 4], forza: 0.028, centro: [0.609, 0.872], fuoco: 0.55, zoom: [1, 1.05], ombra: -0.8 },
  veglia: { ...CAMPO, foto: 1, tipo: 2, tinta: '#0b1017', zoom: [1.05, 1.05] },
  alba: { ...CAMPO, foto: 11, tipo: 1, tinta: '#a9b0a6', zoom: [1.05, 1.05] },
};
// comandi fotografati (in pixel sulla foto da 2200): quattro tasti e tre manopole
export const TASTI = [[177, 697, 88, 50, 803], [445, 684, 83, 49, 783], [698, 670, 79, 48, 764], [942, 656, 77, 48, 748]];
export const MANOPOLE = [[1202, 588, 85, 49], [1426, 577, 84, 48], [1641, 565, 81, 47]];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

const FRAG = `
const float ASP=${ASP.toFixed(5)};
mat2 gira(float a){ float c=cos(a), s=sin(a); return mat2(c,s,-s,c); }
vec3 leggi(int i, vec2 u, vec2 dx, vec2 dy){ ${FOTO.map((_, i) => `if(i==${i}) return textureGrad(F${i},u,dx,dy).rgb;`).join(' ')} return vec3(0.); }
vec3 maschera(float cella, vec2 L){ if(cella<-.5) return vec3(1.,0.,0.); vec2 u=clamp(L,.003,.997), c=vec2(mod(cella,3.),floor(cella/3.)); return textureLod(M,(u+c)/vec2(3.,2.),0.).rgb; }
/* posizione sul terreno: con l'orizzonte i cerchi diventano ellissi in prospettiva, dall'alto restano cerchi */
vec2 terra(vec2 u, float ori){ if(ori<-.5) return u*vec2(ASP,1.)*2.4; float y=max(u.y-ori,.03); return vec2((u.x-.5)*ASP,1.)/y; }
vec2 membrana(vec2 L, vec4 c, vec4 E, float k, inout float luce){ if(c.z<=0.) return L; vec2 q=gira(-E.w)*((L-c.xy)*vec2(ASP,1.))/(c.zw*vec2(ASP,1.)); float r=length(q); if(r>1.4) return L;
  float w=1.-smoothstep(.985,1.34,r); luce+=k*w*(.13+.1*smoothstep(1.,.2,r)); luce-=k*.35*smoothstep(.97,1.12,r)*(1.-smoothstep(1.12,1.34,r)); vec2 s=E.xy*c.zw*k*w; return c.xy+(L-c.xy-s)/(1.+E.z*k*w); }
float lum(vec3 c){ return dot(c,vec3(.3,.59,.11)); }

/* Le quattro parti della cassa aperta: la parte scelta resta com'è, il resto diventa arancio su arancio */
float parte(int i, vec2 L){ vec2 p=L*vec2(2200.,1235.); float d;
  if(i==0){ d=min(length(p-vec2(888.,723.)),length(p-vec2(1313.,723.)))-158.; }
  else if(i==1){ vec2 q=abs(p-vec2(1106.,778.))-vec2(66.,66.); d=length(max(q,0.))+min(max(q.x,q.y),0.)-8.; }
  else if(i==2){ vec2 q=abs(p-vec2(1098.,876.))-vec2(128.,26.); d=length(max(q,0.))+min(max(q.x,q.y),0.)-10.; }
  else { vec2 a=abs(p-vec2(1098.,730.))-vec2(388.,183.), b=abs(p-vec2(1099.,736.))-vec2(364.,160.); d=max(max(a.x,a.y),-max(b.x,b.y)); }
  return 1.-smoothstep(-1.5,1.5,d); }

vec3 scena(int b, vec2 p){
  vec4 A=Q[b], T=Q[b+1], c1=Q[b+2], c2=Q[b+3], E=Q[b+4], G=Q[b+5], C=Q[b+6], K=Q[b+7]; int tipo=int(C.w+.5), f=int(K.x+.5);
  if(K.y<=0.) return C.rgb;
  vec2 L=p*A.xy+A.zw; float oltre=1.; if(tipo==5){ oltre+=16.*smoothstep(.93,1.,L.x); if(L.x>1.) L.x=2.-L.x; } vec2 dx=vec2(A.x/ris.x,0.)*oltre, dy=vec2(0.,A.y/ris.y)*oltre; vec3 m=maschera(G.w,L);
  /* onde */
  vec2 g=terra(L,G.z), sp=vec2(0.); float cresta=0., fili=rumore(L*vec2(120.,16.))-.5;
  for(int i=0;i<${N_ONDE};i++){ vec4 a=on[i], z=om[i]; if(a.w<=0.||a.z<0.) continue; vec2 q=g-terra(a.x<-5.?G.xy:a.xy,G.z); float D=length(q)+1e-4, s=D-a.z*z.x+fili*z.y*.42; if(abs(s)>z.y*4.5) continue;
    float e=s/z.y, h=e+1.75, y=(exp(-e*e)-.6*exp(-h*h))*a.w*exp(-D*z.z); sp+=q/D*y; cresta+=y; }
  sp*=min(1.,1.15/max(length(sp),.001)); vec2 du; float vicino=1.; if(G.z>-.5){ vicino=max(L.y-G.z,.03); du=vec2(sp.x*vicino/ASP-(L.x-.5)*sp.y*vicino, -sp.y*vicino*vicino)*K.z; } else du=sp*K.z/vec2(ASP,1.);
  /* vento sull'erba */
  if((tipo==1||tipo==2)&&vento>0.){ float n=rumore(L*vec2(5.,2.4)+vec2(-t*.42,t*.07))-.5, n2=rumore(L*vec2(46.,9.)+vec2(-t*1.1,0.))-.5; du.x+=(n*.0075+n2*.0030)*vento*smoothstep(.0,.5,max(vicino,.16)); }
  vec2 L0=L; L-=du*m.r*(1.-maschera(G.w,L-du*m.r).b); L.y+=m.b*batti*.0022;
  float luce=0.; 
  if(tipo!=5&&tipo!=6&&tipo!=3){ L=membrana(L,c1,E,ex.x,luce); L=membrana(L,c2,E,ex.y,luce); }
  vec2 u=L*T.xy+T.zw; dx*=T.xy; dy*=T.xy; vec3 c;

  if(tipo==3){ vec2 z=L*Tc.xy+Tc.zw; c=leggi(f,u,dx,dy); if(farina>0.) c=mix(c,texture(S,z).rgb,farina); c*=1.+cresta*.25; c*=mix(.36,1.,smoothstep(.02,.13,p.y)); }
  else if(tipo==4){ vec2 z=L*Tp.xy+Tp.zw; c=leggi(f,u,dx,dy); if(erba>0.) c=mix(c,texture(P,z).rgb,erba); c*=1.+luce; cresta=clamp(cresta,-.4,1.); c*=1.+cresta*m.r*.55; c+=max(cresta,0.)*m.r*vec3(.16,.15,.10); if(T.x>1.01) c*=mix(1.,.42,smoothstep(.76,.93,p.y)*(1.-smoothstep(.45,.95,p.x))); }
  else if(tipo==5){ /* il frontale se ne va dalle quattro viti: un cerchio per vite, finché resta solo il centro */
    float fuori=smoothstep(-.012,.03,max(abs(L.x-.5)-.2,abs(L.y-.55)-.235)); vec2 w=vec2(.5-abs(L.x-.4987)-.3287, .592-abs(L.y-.592)-.4545); float d=length(w*vec2(ASP,1.))-apre*.36, px=A.y/ris.y; float dentro=(1.-smoothstep(-px,px,d))*step(.001,apre)*(1.-fuori);
    float l1=0., l2=0.; vec2 La=membrana(membrana(L,c1,E,ex.x,l1),c2,E,ex.y,l1);
    vec4 e1=vec4(.4033,.5854,.0407,.0741), e2=vec4(.5971,.5856,.0407,.0741); vec2 Lb=membrana(membrana(L,e1,E,ex.x*1.15,l2),e2,E,ex.y*1.15,l2);
    c=dentro<1.?leggi(4,La*T.xy+T.zw,dx,dy)*(1.+l1):vec3(0.);
    if(dentro>0.){ vec3 y=leggi(5,Lb*T.xy+T.zw,dx,dy)*(1.+l2); float o1=parte(int(pezzo.x+.5),L), o0=parte(int(pezzo.y+.5),L); float sc=mix(o0,o1,pezzo.z)*pezzo.w+(1.-pezzo.w);
      vec2 r=abs(L*vec2(2200.,1235.)-vec2(1099.,729.))-vec2(392.,187.); float vano=1.-smoothstep(-2.,2.,max(r.x,r.y)); vec3 duo=mix(vec3(.55,.15,.0),vec3(1.,.47,.10),smoothstep(.0,.85,lum(y))); y=mix(y,duo,(1.-sc)*vano*.93); c=mix(c,y,dentro); }
    float orlo=(1.-smoothstep(px,px*2.4,abs(d-px)))*step(.001,apre)*step(apre,.999)*(1.-fuori); c=mix(c,vec3(.949,.906,.812),orlo);
    c*=1.+cresta*.16*fuori; c=mix(c,vec3(.953,.42,.07),(1.-smoothstep(.02,.34,p.y))*.8*fuori); }
  else if(tipo==6){ vec2 q=L*vec2(2200.,1235.); float ombra=0.;
    ${TASTI.map((k, i) => `{ float k=tasti.${'xyzw'[i]}; if(k>.001&&abs(q.x-${k[0]}.)<${k[2] + 14}.&&q.y>${k[1] - k[3] - 60}.&&q.y<${k[4] + 6}.){ float b=${k[4]}., a=${k[1] - k[3]}., w=1.-smoothstep(${k[2]}.,${k[2] + 12}.,abs(q.x-${k[0]}.)), h=22.*k*w; float y=q.y<a+h ? a-60.+(q.y-a+60.)*60./(60.+h) : b-(b-q.y)*(b-a)/(b-a-h); ombra+=k*w*.16*step(a+h,q.y)*step(q.y,b); q.y=y; } }`).join('\n    ')}
    ${MANOPOLE.map((k, i) => `{ vec2 r=(q-vec2(${k[0]}.,${k[1]}.))/vec2(${k[2]}.,${k[3]}.); float l=length(r); if(l<.97){ float w=1.-smoothstep(.90,.95,l); vec2 z=gira(-giri.${'xyz'[i]})*r; vec2 y=vec2(${k[0]}.,${k[1]}.)+z*vec2(${k[2]}.,${k[3]}.); q=mix(q,y,step(.5,w)); } else if(abs(r.x)<1.&&r.y>0.&&l>1.02&&r.y<sqrt(1.-r.x*r.x)+1.5){ float a=asin(r.x), z=fract(giri.${'xyz'[i]}/.15)*.15; q.x=${k[0]}.+${k[2]}.*sin(clamp(a-z*(1.-smoothstep(1.2,1.5,abs(a))),-1.57,1.57)); } }`).join('\n    ')}
    L=q/vec2(2200.,1235.); c=leggi(f,L*T.xy+T.zw,dx,dy); c*=1.-ombra*smoothstep(.12,.4,c.r-c.b); c=mix(c,vec3(.97,.78,.45),T.w>.01?(1.-smoothstep(.24,.44,p.y))*.46:(1.-smoothstep(.05,.13,p.y))*.42); }
  else { c=leggi(f,u,dx,dy); c*=1.+luce; float cr=clamp(cresta,-.3,1.)*m.r;
    if(tipo==1){ if(f==0){ float h=smoothstep(.12,.19,L0.y)*(1.-smoothstep(.235,.31,L0.y))*(1.-smoothstep(.46,.66,L0.x)); c=mix(c,vec3(1.,.80,.55),h*.62*(1.-lum(c))); if(T.w>.01) c*=mix(1.,.5,smoothstep(.86,.96,p.y)); } else c*=mix(1.,.40,smoothstep(.70,.87,p.y)); c*=1.+cr*.62; c+=max(cr,0.)*vec3(.17,.15,.07)*(.3+lum(c)); }
    else if(tipo==2){ c*=1.+cr*1.5; c+=max(cr,0.)*vec3(.030,.040,.045);
      /* le lucciole della foto lampeggiano, e al colpo si accendono tutte */
      vec3 z=leggi(f,u,dx*16.,dy*16.); float lu=smoothstep(.055,.13,min(z.r,z.g)-z.b)*(1.-m.b)*smoothstep(1.12,1.0,z.r/max(z.g,.01)); vec2 q=floor(L*vec2(34.,19.)); float fase=caso(q)*6.28, on1=smoothstep(.1,.9,.5+.5*sin(t*(1.1+caso(q+7.)*1.4)+fase)); c*=mix(1.,clamp(.14+on1*.95+batti*1.3,0.,1.9),lu); }
    else if(tipo==7){ float vibra=batti*1.15; c*=1.+m.g*vibra; c+=m.g*m.g*vibra*vec3(.55,.33,.10); c*=mix(1.,.93+batti*.12,1.-m.g); c*=T.w>.01?mix(.5,1.,smoothstep(.1,.36,p.y)):mix(.27,1.,smoothstep(.0,.17,p.y)); }
    else if(tipo==8){ c*=1.+cr*.45; if(T.w<.01) c*=mix(1.,.58,smoothstep(.70,.88,p.y)); c+=m.g*batti*pow(lum(c),2.)*vec3(.9,.7,.45)*step(.45,rumore(L*vec2(260.,420.)+t*3.)); }
    else { c*=1.+cr*.5; if(f==10&&T.w<.01) c*=mix(.36,1.,smoothstep(.0,.19,p.y)); if(f==9&&T.w<.01&&ris.x>ris.y*1.9) c*=mix(.34,1.,smoothstep(.06,.26,p.y)); } }
  if(K.w!=0.){ vec2 q=vec2(p.x*min(1.3,ris.x/ris.y*.8), K.w>0.?p.y:1.-p.y); c*=mix(1.,1.-abs(K.w),1.-smoothstep(.12,.82,length(q*vec2(.92,1.15)))); }
  return mix(C.rgb,c,K.y); }

void main(){ float asp=ris.x/ris.y; vec2 d=(v-lim.xy)*vec2(asp,1.); float r=length(d)+1e-5, s=r-lim.z, px=1.2/ris.y; float w=lim.w>0.?1.-smoothstep(-px,px,s):0.; float b=lim.w*exp(-pow(s/.05,2.))*smoothstep(.06,.34,lim.z);
  vec2 p=v-(d/r)*b*.018/vec2(asp,1.); vec3 c=vec3(0.); if(w<1.) c=scena(0,p); if(w>0.) c=mix(c,scena(8,p),w);
  c*=1.+b*.35*(1.-smoothstep(.0,.035,abs(s+.012))); o=vec4(c,1.); }`;

export class Palco {
  constructor(canvas, base, verticale, piccolo) {
    this.base = base; this.canvas = canvas; this.verticale = verticale; this.piccolo = piccolo; this.onde = Array.from({ length: N_ONDE }, () => ({ eta: 9, durata: 0 }));
    const texture = Object.fromEntries(FOTO.map((_, i) => ['F' + i, null])); this.pronte = {};
    this.q = new Quadro(canvas, {
      texture: { ...texture, S: null, P: null, M: null }, frag: FRAG,
      valori: { Q: Array(64).fill(0), on: Array(N_ONDE * 4).fill(0), om: Array(N_ONDE * 4).fill(0), lim: [0.5, 0.5, 0, 0], ex: [0, 0], batti: 0, vento: 1, tasti: [0, 0, 0, 0], giri: [0, 0, 0], farina: 0, erba: 0, apre: 0, pezzo: [0, 0, 1, 0], Tc: [1, 1, 0, 0], Tp: [1, 1, 0, 0] },
    });
    this.ok = this.q.ok; const video = (x) => (piccolo ? [1 / 0.421875, 1, -x / 0.421875, 0] : [1, 1, 0, 0]); if (this.ok) { this.q.set('Tc', video(0.33516)); this.q.set('Tp', video(0.28906)); }
  }
  file(i, vert = this.verticale) { return `${this.base}${FOTO[i]}${vert ? '-v' : this.piccolo ? '-p' : ''}.webp`; }
  /** Carica la foto i (una volta sola) e la fa comparire. */
  carica(i) {
    if (!this.ok) return Promise.resolve(); const ch = i + (this.verticale ? 'v' : 'o'); if (this.pronte[i]?.ch === ch) return this.pronte[i].p;
    const x = (this.pronte[i] = { ch, k: 0, vert: this.verticale }); x.p = this.q.texture('F' + i, this.file(i)).then(() => { x.si = true; }); return x.p;
  }
  /** Inquadratura: quale pezzo di foto riempie lo schermo. [largo, alto, da x, da y] */
  inquadra(nome, zoom = 1) {
    const s = SCENE[nome], r = this.canvas.getBoundingClientRect(), w = r.width || innerWidth, h = r.height || this.alto || innerHeight, v = this.verticale, k = v ? RITAGLI[FOTO[s.foto]] : [0, 1, 0], rw = k[1] * ASP, rh = 1 / (1 - k[2]);
    const m = Math.max(w / rw, h / rh) * zoom, Lw = w / m / ASP, Lh = h / m, fx = v ? s.fuocoV ?? 0.5 : s.fuoco ?? 0.5, fy = v ? 1 - 0.4 * clamp((w / h - 0.62) / 0.2) : w / h > 1.9 && s.fuocoY ? 0 : s.fuocoY ?? 0.5; return [Lw, Lh, k[0] + (k[1] - Lw) * fx + (v ? 0 : s.sposta || 0), 1 - rh + (rh - Lh) * fy];
  }
  /** Da un punto della foto ai pixel dello schermo, e ritorno. */
  schermo([x, y], A) { const r = this.canvas; return [((x - A[2]) / A[0]) * (r.clientWidth || innerWidth), ((y - A[3]) / A[1]) * (r.clientHeight || this.alto || innerHeight)]; }
  suFoto([x, y], A) { const r = this.canvas; return [(x / r.clientWidth) * A[0] + A[2], (y / r.clientHeight) * A[1] + A[3]]; }
  _blocco(nome, A) {
    const s = SCENE[nome], n = FOTO[s.foto], x = this.pronte[s.foto], k = x?.vert ? RITAGLI[n] : [0, 1, 0], c = s.coni || [[0, 0, 0, 0], [0, 0, 0, 0]], t = rgb(s.tinta);
    return [...A, 1 / k[1], 1 - k[2], -k[0] / k[1], k[2], ...c[0], ...c[1], ...(s.asse || [0, 0, 0, 0]), ...s.terra, ...t, s.tipo, s.foto, x?.k || 0, s.forza, s.ombra && !(this.verticale && nome !== 'farina') ? s.ombra : 0];
  }
  /** Un'onda parte dalla cassa della scena, o da un punto della foto. */
  onda({ forza = 1, vel = 2.4, largo = 0.16, spegne = 0.35, dopo = 0, punto = null }) {
    let o = this.onde[0]; for (const x of this.onde) if (x.eta * x.vel > o.eta * o.vel || !x.vel) { o = x; if (!x.vel) break; }
    Object.assign(o, { eta: -dopo, forza, vel, largo, spegne, punto });
  }
  get mosso() { return this.onde.some((o) => o.vel); }
  passo(dt, a, b, lim) {
    const q = this.q; for (const x of Object.values(this.pronte)) if (x.si && x.k < 1) x.k = clamp(x.k + dt / 0.35);
    const on = [], om = []; for (const o of this.onde) { if (o.vel) { o.eta += dt; if (o.eta * o.vel > 11) o.vel = 0; } on.push(...(o.vel ? [o.punto ? o.punto[0] : -9, o.punto ? o.punto[1] : 0, o.eta, o.forza] : [0, 0, 0, 0])); om.push(o.vel || 0, o.largo || 1, o.spegne || 1, 0); }
    q.set('on', on); q.set('om', om); q.set('Q', [...this._blocco(a.nome, a.A), ...(b ? this._blocco(b.nome, b.A) : Array(32).fill(0))]); q.set('lim', lim);
  }
}
