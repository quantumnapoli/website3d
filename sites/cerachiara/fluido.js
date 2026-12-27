// Il miele di Cerachiara: un velo denso su un vetro verticale.
// `velo` è la simulazione (pellicola viscosa: la portata cresce col cubo dello spessore, la tensione superficiale fa le dita e le gocce),
// `MIELE` è l'aspetto (il colore viene dall'assorbimento: più è spesso, più è scuro; ciò che sta dietro viene piegato),
// `Filo` è il cucchiaio: un filo che cade su un piano che si muove fa ricci se vai piano, onde se vai svelto, una riga se corri.
import { clamp, telefono } from './_shared/engine/film/index.js';

/* ---------- i quattro mieli ---------- */
// sig: quanto assorbe rosso, verde, blu · torbo: quanto è cremoso · corre: velocità · raggio, passo: ricci (px) e miele al secondo · tiene: quanto un riccio resta in piedi
export const MIELI = [
  { id: 'trifoglio', nome: 'Trifoglio', sig: [0.03, 0.31, 1.75], torbo: 0.05, corre: 1.4, raggio: 25, passo: 620 },
  { id: 'lavanda', nome: 'Lavanda', sig: [0.02, 0.13, 0.5], torbo: 0.85, corre: 0.6, raggio: 31, passo: 470 },
  { id: 'millefiori', nome: 'Millefiori', sig: [0.05, 0.92, 4.6], torbo: 0.1, corre: 1, raggio: 28, passo: 540 },
  { id: 'melata', nome: 'Melata', sig: [1.0, 3.4, 5.2], torbo: 0.04, corre: 0.75, raggio: 35, passo: 480 },
];

/* ---------- simulazione ---------- */
export const SEGMENTI = 12; // tratti di filo posati per fotogramma
/** Valori da dichiarare nel Quadro. */
export const valoriVelo = () => ({ mis: [1, 1], corre: 1, giu: 1, distende: 1, N: 5, fonte: 0, fronte: [0, -999, 99999], nuovo: 0, largo: 11, carico: 0.9, asciuga: 1, vela: 0, filo: new Array(SEGMENTI * 4).fill(-999), quanti: 0 });
/** Quanti passi per fotogramma: tanti piccoli, così il miele resta stabile anche quando il computer rallenta. */
export const passi = (q, dt) => { const n = clamp(Math.ceil(dt / 0.0025), 3, 10); q.passi[0].ripeti = n; q.valori.N = n; };
/** Maglia della simulazione: una cella ogni 3 pixel CSS circa, così il miele corre uguale su ogni schermo. */
export const griglia = (el, cella = telefono ? 2.6 : 3.1) => ({ w: Math.round(el.clientWidth / cella), h: Math.round((el.clientHeight + 44) / cella) });
/** M: r = spessore, g = quanto il miele è già passato di qui, b = miele nuovo (per il colore), a = quanto è fresco. */
export const velo = (el, ripeti = 5) => ({ nome: 'M', ripeti, ...griglia(el), frag: `
  ivec2 S; ivec2 Q;
  vec4 m(int a, int b){ return texelFetch(M, clamp(Q+ivec2(a,b), ivec2(0), S-1), 0); }
  float H(int a, int b){ ivec2 k=Q+ivec2(a,b); if(k.y<0) k.y=0; return texelFetch(M, clamp(k, ivec2(0), S-1), 0).r; }
  float curva(int a, int b){ return (H(a+2,b)+H(a-2,b)+H(a,b+2)+H(a,b-2)-4.*H(a,b))*.25; }
  float bagna(int b){ return smoothstep(.02,.3,H(0,b)); }
  float presso(int b){ return 1.-.70*(1.-(bagna(b-3)+bagna(b-6)+bagna(b-10))*.3333); }
  void main(){
    S=textureSize(M,0); Q=ivec2(gl_FragCoord.xy); vec4 c=m(0,0); float d=min(dt/N,.0031), px=mis.x/float(S.x); vec2 p=vec2(v.x*mis.x, v.y*(mis.y+44.)-44.); // 44 px di vetro sopra il bordo, dove nasce la tenda
    if(nuovo>.5){ c.g=0.; c.b=0.; }
    float su=H(0,1), sotto=H(0,-1), sx=H(-1,0), dx=H(1,0), k0=curva(0,0), kS=curva(0,1), kG=curva(0,-1), kA=curva(-1,0), kB=curva(1,0);
    // il vetro non è uguale dappertutto: dove scivola meglio nascono le colate
    float presa=mix(.45,1.4, smoothstep(.2,.8, rumore(vec2(p.x/96., p.y/900.+3.+fronte.x))))*mix(.8,1.2,rumore(p/vec2(23.,160.)));
    // davanti al fronte il miele rallenta e si ammucchia: è il labbro grosso della colata
    float labbro=presso(0), labbroS=presso(1);
    float G=corre*giu*presa/px*d*400., T=min(corre*.35*d*60.,.07);
    float qui=c.r*min(labbro*G*c.r*c.r/(1.+.55*c.r*c.r),.30), sopra=su*min(labbroS*G*su*su/(1.+.55*su*su),.30);
    float mu=min(c.r,1.), ms=min(su,1.); float f0=min(qui+T*mu*mu*mu*(kG-k0),c.r*.6), f1=min(sopra+T*ms*ms*ms*(k0-kS),su*.6);
    f0*=mix(smoothstep(.34,.9,c.r),1.,smoothstep(.02,.12,sotto)); f1*=mix(smoothstep(.34,.9,su),1.,smoothstep(.02,.12,c.r)); f1=max(f1,-c.r*.2); f0=max(f0,-sotto*.2); if(Q.y==S.y-1) f1=0.;
    float hA=min(.5*(sx+c.r),1.), hB=min(.5*(dx+c.r),1.); float gA=clamp(T*hA*hA*hA*(k0-kA),-c.r*.16,sx*.16), gB=clamp(T*hB*hB*hB*(kB-k0),-dx*.16,c.r*.16);
    float D=min(.3*corre*distende*d*60.,.12); float liv=D*((sx-c.r)*hA+(dx-c.r)*hB+(su-c.r)*min(1.,.5*(su+c.r))*.6+(sotto-c.r)*min(1.,.5*(sotto+c.r))*.6);
    float h=max(0., c.r+f1-f0+gA-gB+liv);
    vec4 mS=m(0,1), mA=m(-1,0), mB=m(1,0); float resta=max(c.r-f0,0.), entra=max(f1,0.)+max(gA,0.)+max(-gB,0.);
    float fr=resta+entra>1e-4 ? (c.b*resta+mS.b*max(f1,0.)+mA.b*max(gA,0.)+mB.b*max(-gB,0.))/(resta+entra) : c.b;
    // la sorgente in alto: una tenda che parte prima dove il vetro scivola (fronte: seme, da x, a x)
    if(fonte>.001){ float a=rumore(vec2(p.x/118.+fronte.x*1.7,fronte.x)), b=rumore(vec2(p.x/37.+4.,fronte.x*.7)), q=fonte*(.7+1.3*a+.3*b)*smoothstep(-14.+10.*a,-44.,p.y)*smoothstep(fronte.y,fronte.y+90.,p.x)*smoothstep(fronte.z,fronte.z-90.,p.x); if(q>h){ h=mix(h,q,min(1.,d*12.)); fr=1.; } }
    // il filo che cade dal cucchiaio
    if(quanti>.5){ float add=0.; for(int i=0;i<${SEGMENTI};i++){ if(float(i)>=quanti) break; vec4 s=filo[i]; vec2 w=s.zw-s.xy, r=p-s.xy; float l=length(w); if(l<.01) continue; float t=dot(r,w)/(l*l); if(t<-.02||t>1.02) continue; float e=length(r-w*t)/largo; add+=sqrt(max(0.,1.-e*e)); } h+=add*carico/N; if(add>0.) fr=mix(fr,1.,.6); }
    h-=asciuga*d*(.012+.055*h); h=clamp(h,0.,3.4);
    float g=c.g+d*fr*smoothstep(.12,.5,h)*4.2+d*vela*3.; o=vec4(h, min(g,1.), fr, 1.);
  }` });

/* ---------- aspetto ---------- */
// Prima di questo pezzo il sito deve definire:  vec3 dietro(vec2 uv)  (la pagina, in luce lineare)  e  vec3 aria(vec2 uv)  (la stessa, molto sfocata).
export const MIELE = `
vec4 _cub(float x){ vec4 n=vec4(1.,2.,3.,4.)-x, s=n*n*n; float a=s.x,b=s.y-4.*s.x,c=s.z-4.*s.y+6.*s.x; return vec4(a,b,c,6.-a-b-c)/6.; }
vec2 vetro(vec2 uv){ return vec2(uv.x, 1.-(uv.y*mis.y+44.)/(mis.y+44.)); }
float alto(vec2 uv){ vec2 P=vetro(uv)*Md-.5, f=fract(P); P-=f; vec4 X=_cub(f.x), Y=_cub(f.y); vec2 gx=vec2(X.x+X.y,X.z+X.w), gy=vec2(Y.x+Y.y,Y.z+Y.w); vec2 ax=vec2(P.x-.5+X.y/gx.x,P.x+1.5+X.w/gx.y), ay=vec2(P.y-.5+Y.y/gy.x,P.y+1.5+Y.w/gy.y);
  return mix(mix(texture(M,vec2(ax.y,ay.y)/Md).r,texture(M,vec2(ax.x,ay.y)/Md).r,gx.x),mix(texture(M,vec2(ax.y,ay.x)/Md).r,texture(M,vec2(ax.x,ay.x)/Md).r,gx.x),gy.x); }
const float H0=.075;
float cupola(float h){ float t=max(h-H0,0.); return 23.*sqrt(t)+3.*t; } // altezza della goccia, in px: ripida al bordo, piena al centro
float riq(vec2 p, vec2 c, vec2 l, float s){ vec2 d=abs(p-c)-l; return smoothstep(s,-s,max(d.x,d.y)); }
/* sigA, sigB: assorbimento del miele di prima e di quello nuovo; torbi: quanto sono cremosi; scorso: quanta strada ha fatto (px) */
vec3 miele(vec2 uv, vec3 sotto, vec3 sigA, vec3 sigB, vec2 torbi, float scorso){
  vec2 e=2.2/mis, P=uv*mis; float h=alto(uv);
  float hs=alto(uv-vec2(4.,8.)/mis); vec4 st=texture(M,vetro(uv)); float nuova=clamp(st.b,0.,1.); vec3 sig=mix(sigA,sigB,nuova); float torbo=mix(torbi.x,torbi.y,nuova);
  vec3 c=sotto*mix(vec3(1.),exp(-sig*.22-.20),smoothstep(H0,.8,hs)*.8); // ombra ambrata appena sotto la colata
  if(h<=H0*.6) return c;
  vec2 g=vec2(cupola(alto(uv+vec2(e.x,0.)))-cupola(alto(uv-vec2(e.x,0.))), cupola(alto(uv+vec2(0.,e.y)))-cupola(alto(uv-vec2(0.,e.y))))/4.4; float z=cupola(h), corpo=smoothstep(H0,.6,h);
  float f1=rumore(vec2(P.x/19.,(P.y-scorso)/420.)), f2=rumore(vec2(P.x/47.+7.,(P.y-scorso)/700.)); vec2 filo_=vec2(rumore(vec2(P.x/19.+.25,(P.y-scorso)/420.))-f1, 0.)*1.1*corpo; // le striature di quando scende
  vec3 n=normalize(vec3(-g-filo_*.5,1.05)); float pend=1.-n.z;
  vec2 storto=(g+filo_*.35)/(1.+length(g)*.5)*(z*1.5+7.); vec3 vista=dietro(uv+storto/mis); float lum=dot(aria(uv),vec3(.3,.55,.15)); lum=max(lum,.86*dot(aria(uv*vec2(1.,.35)),vec3(.3,.55,.15))); lum=mix(lum,max(lum,.80),torbo*torbo); float L=dot(vista,vec3(.3,.55,.15));
  float l=max(h-H0,0.)*(1.05+.9*f1*f2+.3*f2)+pend*.6; vec3 tr=exp(-sig*l), vivo=exp(-sig*(.32+.42*l));
  vec3 col=mix(vista,vec3(L),.86*smoothstep(.05,.75,l))*tr*1.06; // attraverso il miele i colori si spengono, resta il disegno
  col=mix(col, vivo*(lum*mix(1.34,1.08,torbo)+.05)*(.84+.34*f1), (1.-exp(-l*l*2.8))*mix(.62,.96,torbo)); // luce che gira dentro
  col*=mix(vec3(1.),exp(-sig*.75-.12),smoothstep(.12,.62,pend)); // orlo più scuro
  float entra=max(dot(normalize(vec3(-g,.55)),normalize(vec3(.45,.72,.30))),0.); col+=vivo*pow(entra,4.)*(.25+.95*lum)*smoothstep(.03,.30,pend)*(1.-smoothstep(.55,.95,pend))*exp(-sig*.25); // la luce esce dal lato opposto
  vec3 r=vec3(2.*n.z*n.x,2.*n.z*n.y,2.*n.z*n.z-1.); r.xy+=(uv-vec2(.42,.36))*vec2(.42,.34); float F=.05+.95*pow(1.-n.z,4.);
  float fin=riq(r.xy,vec2(-.50,-.52),vec2(.15,.25),.05), piatta=riq(r.xy,vec2(-.07,-.10),vec2(.055,.15),.05)*.10, lama=riq(r.xy,vec2(.78,-.02),vec2(.05,.5),.06), cielo=smoothstep(.2,-1.,r.y);
  col+=vec3(1.,.985,.95)*smoothstep(H0,H0+.14,h)*smoothstep(4.,60.,P.y)*(fin*(.55+.6*lum)+piatta*lum+lama*.28*(.3+lum)+F*cielo*.55*(.25+lum));
  return mix(c,col,smoothstep(H0*.6,H0*1.35,h)); }
`;

/* ---------- il filo ---------- */
/** Modello geometrico di un filo viscoso su un nastro che scorre (Brun, Audoly, Ribe, Eaves, Lister 2015). */
export class Filo {
  constructor() { this.q = [0, 0]; this.ang = 0; this.su = false; this.seg = new Array(SEGMENTI * 4).fill(-999); }
  comincia(x, y) { this.x = x; this.y = y; this.ang = Math.random() * 6.28; this.q = [Math.cos(this.ang) * 2, Math.sin(this.ang) * 2]; this.su = true; this.ox = x + this.q[0]; this.oy = y + this.q[1]; this.v = [0, 0]; }
  /** Porta il cucchiaio in x,y durante dt e restituisce quanti tratti ha posato (in this.seg). */
  posa(x, y, dt, { raggio, passo }) {
    const L = passo * dt, n = clamp(Math.ceil(L / 4), 1, SEGMENTI), ds = L / n; const vx = (x - this.x) / Math.max(L, 1e-3), vy = (y - this.y) / Math.max(L, 1e-3); const k = Math.hypot(vx, vy), f = k > 1.6 ? 1.6 / k : 1;
    let X = this.x, Y = this.y;
    for (let i = 0; i < n; i++) {
      const r = Math.max(Math.hypot(this.q[0], this.q[1]), 1e-3), psi = Math.atan2(this.q[1], this.q[0]); const c = Math.cos(this.ang - psi);
      const curva = Math.sqrt(r / raggio) * (1 + 0.715 * c * r / raggio) / raggio; this.ang += curva * ds;
      X += (x - this.x) / n; Y += (y - this.y) / n; this.q[0] += Math.cos(this.ang) * ds - vx * ds; this.q[1] += Math.sin(this.ang) * ds - vy * ds;
      const rr = Math.hypot(this.q[0], this.q[1]), max = raggio * 1.6; if (rr > max && f === 1) { this.q[0] *= max / rr; this.q[1] *= max / rr; } if (k > 1) { const t = Math.min(1, 0.25 * (k - 1) + 0.12); this.q[0] *= 1 - t; this.q[1] *= 1 - t; }
      const nx = X + this.q[0], ny = Y + this.q[1]; this.seg[i * 4] = this.ox; this.seg[i * 4 + 1] = this.oy; this.seg[i * 4 + 2] = nx; this.seg[i * 4 + 3] = ny; this.ox = nx; this.oy = ny;
    }
    this.x = x; this.y = y; return n;
  }
}
