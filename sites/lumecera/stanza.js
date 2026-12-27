// La stanza: una fotografia vera spenta e riaccesa. Ogni fiamma illumina muro, tavolo, ottone e cera, e fa ombra.
import { Tela, TESTA, lim, dolce } from './cera.js';
// misure sulla fotografia (1500 x 1000): stoppino, quanto sta avanti, corpo, durata
export const CANDELE = [
  { n: 'Cero basso rosa', f: '7 × 12 cm', ore: 40, x: 403, y: 584, z: 150, xa: 321, xb: 497, ya: 594, yb: 929, alta: 140 },
  { n: 'Candela da tavola lilla, a sinistra', f: '2,5 × 20 cm', ore: 8, x: 671, y: 158, z: 175, xa: 635, xb: 703, ya: 166, yb: 658, alta: 118 },
  { n: 'Cero avorio', f: '7,5 × 13 cm', ore: 45, x: 802, y: 626, z: 330, xa: 698, xb: 890, ya: 630, yb: 988, alta: 134 },
  { n: 'Cero piccolo rosa chiaro', f: '6 × 10 cm', ore: 25, x: 887, y: 628, z: 110, xa: 886, xb: 980, ya: 640, yb: 916, alta: 96 },
  { n: 'Candela da tavola lilla, a destra', f: '2,5 × 20 cm', ore: 8, x: 1042, y: 160, z: 250, xa: 1010, xb: 1084, ya: 170, yb: 677, alta: 144 },
  { n: 'Cero alto rosa', f: '7 × 20 cm', ore: 70, x: 1309, y: 386, z: 190, xa: 1216, xb: 1394, ya: 392, yb: 928, alta: 122 },
];
const FRAG = TESTA.replace('uCera', 'uFoto') + `
uniform vec4 uVista, uMondo; uniform vec2 uRy[6]; uniform vec2 uPasso; uniform float uGiorno, uTel; uniform float uAcc[7], uFumo[6]; uniform vec4 uL[7], uB[6]; uniform vec3 uFiam;
vec4 fiamma(vec2 p, vec2 base, float alta, float sf){
  vec2 q=vec2((p.x-base.x)/(alta*.6566)+.552,(base.y-p.y)/alta+.035);
  if(q.x<=0.||q.x>=1.||q.y<=0.||q.y>=1.) return vec4(0.);
  float f=mod(uT*11.+sf*7.3,58.); f=f>29.?58.-f:f; float a=floor(f), b=min(a+1.,29.); vec2 g=vec2(q.x*.988+.006,(1.-q.y)*.98);
  vec3 m=mix(texture2D(uFiamma,(vec2(mod(a,6.),floor(a/6.))+g)/vec2(6.,5.)).rgb,texture2D(uFiamma,(vec2(mod(b,6.),floor(b/6.))+g)/vec2(6.,5.)).rgb,fract(f));
  float l=max(m.r,max(m.g,m.b)); return vec4(m*smoothstep(.10,.45,l),smoothstep(.34,.95,l));
}
float rett(vec2 p, vec4 b, float s){ return smoothstep(-s,s,min(min(p.x-b.x,b.y-p.x),min(p.y-b.z,b.w-p.y))); }
vec3 foto(vec2 p){ vec2 u=clamp((p-uMondo.xy)/uMondo.zw,0.,1.); return texture2D(uFoto,u).rgb; }
void main(){
  vec2 p=uVista.xy+vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)*uVista.z;
  vec3 f=foto(p); vec3 alb=pow(f,vec3(1.55)); float lum=dot(f,vec3(.33));
  float e=2.2; vec2 g=vec2(dot(foto(p+vec2(e,0.)),vec3(.33))-lum,dot(foto(p+vec2(0.,e)),vec3(.33))-lum);
  // di che cosa e' fatto questo punto
  float chi=-1., nx=0.; vec4 cb=vec4(0.);
  for(int i=0;i<6;i++){ int k=i==0?3:i==1?0:i==2?1:i==3?5:i==4?4:2; 
    for(int j=0;j<6;j++) if(j==k){ vec4 b=uB[j]; float pend=(j==4?.0205*(p.y-170.):j==1?-.003*(p.y-166.):0.); vec4 b2=vec4(b.x+pend,b.y+pend,b.z,b.w);
      float ss=clamp((p.x-(b2.x+b2.y)*.5)/((b2.y-b2.x)*.5),-1.,1.), cc=sqrt(1.-ss*ss); if(p.x>b2.x&&p.x<b2.y&&p.y>b2.z-uRy[j].x*cc&&p.y<b2.w-uRy[j].y*(1.-cc)){ chi=float(j); cb=b2; } } }
  bool ott=(p.x>632.&&p.x<698.&&p.y>658.&&p.y<912.&&chi<0.)||(p.x>1018.&&p.x<1097.&&p.y>677.&&p.y<936.);
  bool piatto=!ott&&chi<0.&&((length((p-vec2(648.,914.))/vec2(111.,29.))<1.)||(length((p-vec2(1059.,937.))/vec2(135.,31.))<1.));
  bool tav=p.y>(mix(882.,858.,p.x/1500.))&&chi<0.&&!ott&&!piatto;
  float zp=chi>=0.||ott?0.:0.;
  vec3 luceTot=vec3(0.); float somma=0.;
  for(int i=0;i<7;i++){
    float a=uAcc[i]; if(a<.004) continue; vec4 L=uL[i];
    vec2 d=vec2(L.x-p.x,L.y-p.y); float r2=dot(d,d); float vac=.93+.07*sin(uT*(6.+float(i))+float(i)*2.4)*sin(uT*3.1+float(i));
    float E;
    if(chi>=0.||ott){
      if(float(i)==chi) E=0.; else {
      float nn=clamp((p.x-(ott?(p.x<800.?665.:1057.):(cb.x+cb.y)*.5))/(ott?36.:(cb.y-cb.x)*.5),-1.,1.);
      float lat=clamp(sign(d.x)*nn*.75+.35,0.,1.); E=lat*1.05/(1.+r2/42000.); if(ott) E=1.5*pow(lat,3.)/(1.+r2/60000.); }
    } else if(tav||piatto){ float gy=p.y-880.; vec2 q=vec2(d.x,(L.z-120.-gy*2.2)*1.); float h=max(880.-L.y,60.); E=1.25*h/(h+140.)/(1.+(dot(q,q)+h*h*.35)/52000.);
      for(int j=0;j<6;j++){ if(j==i) continue; vec4 b=uB[j]; float cx=(b.x+b.y)*.5, w=(b.y-b.x)*.5; float lat=cx-L.x; float t=(p.x-L.x)/(abs(lat)<30.?30.:lat);
        if(j!=2&&abs(lat)>60.) E*=1.-.6*smoothstep(1.,1.25,t)*smoothstep(2.6,1.3,t)*step(b.z,L.y+260.); } }
    else {
      E=1./(1.+r2/(30000.+L.z*230.));
      E*=1.+clamp(dot(g,normalize(d+1e-3))*(-9.)*min(1.,sqrt(r2)/160.),-.6,.9);
      for(int j=0;j<6;j++){ if(j==i) continue; float zj=uL[j].z; if(zj>=L.z-8.) continue; vec4 b=uB[j]; float k=zj/L.z; // il punto del raggio alla profondita' della candela j
        vec2 q=mix(p,L.xy,k); float s=6.+26.*(1.-k)*.5; float fondo=j==1||j==4?920.:b.w; E*=1.-.72*smoothstep(-s,s,min(q.x-b.x,b.y-q.x))*smoothstep(-s,s,q.y-b.z)*step(q.y,fondo+40.); }
    }
    luceTot+=a*vac*E*vec3(1.,.60,.27); somma+=a;
  }
  vec3 cielo=mix(vec3(.105,.095,.215),vec3(1.06,1.05,1.04),uGiorno);
  vec3 k=alb*cielo;
  luceTot/=1.+.24*max(somma-1.,0.); k+=alb*luceTot*mix(1.45,.3,uGiorno);
  // la cera si accende da dentro
  if(chi>=0.) for(int i=0;i<6;i++) if(float(i)==chi){ float a=uAcc[i]; float w=(cb.y-cb.x), g1=(p.y-cb.z)/w; float s=(p.x-(cb.x+cb.y)*.5)/(w*.5); s=sqrt(max(0.,1.-s*s*.96));
      float dn=a*(.9*exp(-g1*1.6)+.62*exp(-g1*.5))*(.55+.45*s); vec3 t=mix(vec3(1.,.80,.46),pow(f,vec3(1.,2.1,2.0))*vec3(1.15,.8,.62),smoothstep(0.,.9,g1)); k=mix(k,t*(.8+.35*lum),clamp(dn,0.,1.)*mix(.92,.42,uGiorno)); }
  if(ott||piatto) k+=pow(f,vec3(3.))*luceTot*mix(1.1,.2,uGiorno);
  k=mix(k,1.-exp(-k*1.25),1.-uGiorno); k=pow(max(k,0.),vec3(mix(1./1.7,1./1.55,uGiorno)));
  // aloni, fiamme, fumo
  for(int i=0;i<7;i++){ float a=uAcc[i]; vec4 L=uL[i]; vec2 d=p-L.xy;
    if(a>.004) k+=vec3(1.,.56,.2)*a*mix(.2,.1,uGiorno)*exp(-dot(d,d)/(L.w*L.w*1.7)); }
  for(int i=0;i<7;i++){ float a=uAcc[i]; if(a<.004) continue; vec4 L=uL[i]; vec4 q=fiamma(p,vec2(L.x,L.y+L.w*.42),L.w*(.35+.65*a),float(i)); if(i==3&&p.x<891.&&p.y>624.) q*=0.; k=k*(1.-q.a*a)+q.rgb*a; }
  for(int i=0;i<6;i++){ float s=uFumo[i]; if(s<=0.||s>=1.) continue; vec4 L=uL[i]; vec2 d=p-vec2(L.x,L.y+L.w*.30); float su=-d.y/(120.+420.*s);
    if(su>0.&&su<1.){ float ox=(sin(su*9.-uT*2.2+float(i))*14.+sin(su*21.-uT*3.7)*6.)*su*1.7; float sp=3.5+20.*su; float al=exp(-pow((d.x-ox)/sp,2.))*(1.-su)*(1.-s)*smoothstep(0.,.05,su)*.5; k=mix(k,vec3(.80,.80,.88)*mix(.75,.55,uGiorno),al); } }
  gl_FragColor=vec4(k,1.);
}`;
export function creaStanza(tela, im) {
  const T = new Tela(tela, FRAG, { uFiamma: im.fiamma, uFoto: im.stanza });
  const acc = new Float32Array(7), verso = new Float32Array(7), fumo = new Float32Array(6).fill(1), v = {};
  const L = new Float32Array(28), B = new Float32Array(24), RY = new Float32Array([12, 15, 8, 0, 13, 15, 8, 8, 8, 0, 12, 15]);
  const M = im.verticale ? [540, -750, 960, 1750] : [-700, -130, 2200, 1130];
  CANDELE.forEach((c, i) => { L.set([c.x, c.y - c.alta * .42, c.z, c.alta], i * 4); B.set([c.xa, c.xb, c.ya, c.yb], i * 4); });
  let prima = 0;
  return {
    T, acc, verso, v,
    vista() {
      const w = tela.clientWidth, h = tela.clientHeight, a = w / h;
      let k, x, y;
      if (a > 1.2) { const alto = Math.max(985, 0); k = alto / h; x = 1500 - w * k - Math.max(0, 60 - (a - 1.6) * 200) * 0; y = 1004 - alto; if (x < -690) { k = 2190 / w; x = -690; y = 1000 - h * k; } }
      else { k = (a < .8 ? 790 : 1010) / w; x = a < .8 ? 610 : 490; y = 1010 - h * k * (a < .8 ? .93 : 1); if (a < .8) y = 1000 - h * k; if (y < -745) { k = 1740 / h; y = -742; } }
      v.k = k; v.x = x; v.y = y; return v;
    },
    schermo(i) { const c = CANDELE[i]; return [(c.x - v.x) / v.k, (c.y - v.y) / v.k]; },
    punto(x, y) { return [v.x + x * v.k, v.y + y * v.k]; },
    accendi(i, si) { if (!si && verso[i] > 0) fumo[i] = 0.001; verso[i] = si ? 1 : 0; },
    fiammifero(x, y, si) { L.set([x, y - 30, 380, 70], 24); verso[6] = si ? .8 : 0; },
    anima(t) {
      const d = Math.min(.05, (t - prima) / 1000 || .016); prima = t;
      for (let i = 0; i < 7; i++) acc[i] += (verso[i] - acc[i]) * (1 - Math.exp(-d * (verso[i] > acc[i] ? 4.5 : 12)));
      for (let i = 0; i < 6; i++) if (fumo[i] < 1) fumo[i] = Math.min(1, fumo[i] + d / 2.6);
    },
    disegna(t, giorno) {
      if (!T.pronta || !T.misura()) return; const w = this.vista();
      T.f('uT', (t / 1000) % 1000); T.f('uVista', w.x, w.y, w.k * T.W / T.c.width, 0); T.f('uGiorno', giorno);
      T.f('uMondo', ...M); T.fv('uRy', 2, RY); T.fv('uAcc', 1, acc); T.fv('uFumo', 1, fumo); T.fv('uL', 4, L); T.fv('uB', 4, B); T.disegna();
    },
  };
}
