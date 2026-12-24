// La lastra vista dall'alto: fori passanti con spessore vero, pezzi tagliati che si alzano, luce radente e riflesso.
import { Disegno, immagine } from './gl.js';
const FS = `#version 300 es
precision highp float;precision highp int;
in vec2 v;out vec4 o;
uniform sampler2D uPrima,uPietra,uFori;
uniform vec2 uRes,uVista,uCam,uLastra;uniform vec4 uCaso,uFR,uTx,uLuce;
uniform float uMix,uT,uApri,uFronte,uZoom,uA,uLucido,uLibro,uTaglio,uRiga;uniform vec4 uMac;uniform vec3 uBase,uFilo;
uniform int uN;uniform vec4 uP[6],uQ[6];uniform vec2 uK[6];
const float HC=2.3;
float rr(vec2 p,vec2 h,float r){p=abs(p)-h+r;return min(max(p.x,p.y),0.)+length(max(p,0.))-r;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float forma(vec2 q,int i){vec4 p=uP[i];float k=uK[i].x,d;
 if(k<.5)d=length(q)-p.z;
 else{d=rr(q,p.zw,.012);
  if(k>1.5&&k<2.5){float f=rr(q-vec2(0.,-p.w*.16),p.zw*vec2(.44,.52),.02);d=max(d,-f);d=max(d,p.w*.075-length(q-vec2(0.,p.w*.62)));}
  if(k>3.5&&k<4.5)d=max(d,.0045-min(abs(q.y-.1175),abs(q.y+.3625)));
  if(k>4.5)d=rr(q,p.zw,p.w);
  if(k>2.5&&k<3.5){float g=2.*p.w/5.,y=mod(q.y+p.w,g);if(abs(q.y)<p.w-.05)d=max(d,.0045-min(y,g-y));}}
 return d;}
float pezzo(vec2 q,int i){return forma(rot(uQ[i].w+uK[i].y)*(q-uP[i].xy-uQ[i].xy),i);}
float fori(vec2 q){
 float ax=abs(q.x);
 if(uApri>0.&&ax<uApri)return uApri-ax;
 vec2 r=vec2(q.x-sign(q.x)*uApri,q.y);
 vec2 m=(r-uFR.xy)/uFR.zw;float h=-.06;
 if(m.x>0.&&m.y>0.&&m.x<1.&&m.y<1.)h=texture(uFori,vec2(m.x,1.-m.y)).r;
 for(int i=0;i<uN;i++)h=max(h,-forma(rot(uK[i].y)*(r-uP[i].xy),i)+.0022);
 h=min(h,uFronte-(q.x*.94-q.y*.34));
 return max(h,rr(r,uLastra,.006));}
vec3 pietra(vec2 q){float s=1.;vec2 u=q;if(uLibro>.5)u.x=abs(q.x)-uApri;return pow(texture(uPietra,u*uTx.xy+uTx.zw,-.6).rgb,vec3(2.2));}
vec3 lato_(vec2 q,float l){vec2 u=q;if(uLibro>.5)u.x=abs(q.x)-uApri;return pow(textureLod(uPietra,u*uTx.xy+uTx.zw,l).rgb,vec3(2.2));}
vec2 grad(vec2 q){vec2 e=vec2(.0016,0.);return normalize(vec2(fori(q+e)-fori(q-e),fori(q+e.yx)-fori(q-e.yx))+1e-6);}
float ombre(vec2 q,float z){float s=1.;vec3 L=vec3(uLuce.xy,uLuce.z);
 for(int i=0;i<uN;i++){float l=uQ[i].z;if(l<=z+.001)continue;vec2 a=q+(L.xy-q)*(l-z)/(L.z-z);float w=.006+.24*(l-z);s*=mix(1.,.36,1.-smoothstep(-w,w,pezzo(a,i)));}
 return s;}
float rum(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
#define H(a) fract(sin(dot(a,vec2(127.1,311.7)))*43758.5)
 return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+vec2(1,1)),f.x),f.y);}
vec3 sopra(vec2 q,float z,vec2 dt,float bordo,vec2 nb){
 vec3 c=pietra(dt);float g=dot(c,vec3(.33));
 vec2 e=vec2(.0022,0.);vec2 r=vec2(dot(pietra(dt+e)-c,vec3(.33)),dot(pietra(dt+e.yx)-c,vec3(.33)));
 float lu=uLucido;
 if(uMac.w>.5){vec2 m=q-uMac.xy;float a=atan(m.y,m.x);float rr=uMac.z*(1.+.16*sin(a*3.+1.)+.09*sin(a*5.+2.4)+.05*sin(a*9.));float d=length(m)-rr;
  float n1=rum(q*26.),k=smoothstep(.012,-.012,d+(n1-.5)*.018);
  if(uMac.w<1.5){lu*=1.-k;c=mix(c,c*.93+.045+.03*rum(q*160.),k);r*=1.+k*2.;}
  else if(uMac.w<2.5){float b=k*(.62+.38*smoothstep(-.05,.0,d))*(.75+.4*n1);c*=mix(vec3(1.),vec3(.60,.27,.34),min(b,1.));}
  else{float b=smoothstep(.05,-.10,d+(n1-.5)*.05);c*=mix(vec3(1.),vec3(.66,.62,.50),b);}}
 vec3 L=vec3(uLuce.xy,uLuce.z)-vec3(q,z);float d2=dot(L,L);L/=sqrt(d2);
 vec3 n=normalize(vec3(-r*.55*(1.-lu*.6)+nb*bordo*.12,1.));
 float dif=max(dot(n,L),0.);
 c*=.50+uLuce.w+.62*dif*(1.6/(.6+d2));
 vec2 vd=(uCam-q)/HC;vec2 rf=q-vd*1.5+n.xy*2.4;                      // dove guarda il riflesso, sul soffitto
 vec2 w=(rf-uLuce.xy*1.05)*rot(.5);float fin=smoothstep(.62,.40,abs(w.x))*smoothstep(.40,.24,abs(w.y));
 fin*=1.-.5*smoothstep(.018,.0,abs(w.x));
 c+=lu*fin*(.10+.12*(1.-g));c*=1.+bordo*(.16*dot(nb,normalize(uLuce.xy-q))-.10);
 return c;}
void main(){
 vec2 j=uCaso.xy-.5;vec2 p=((gl_FragCoord.xy+j)/uRes*2.-1.)*uVista/uZoom+0.;
 vec3 col=vec3(0.),cp=vec3(0.);float A=1.,pen=0.,px=uVista.y*2./uRes.y/uZoom;bool ok=false;   // cp, pen: filo del pezzo alzato, sfumato su un solo pixel
 #define AT(z) (uCam+(p-uCam)*(HC-(z))/HC)
 float top=-1.;float lodl=max(0.,log2(uVista.x*2./uRes.x/uZoom*uTx.x*float(textureSize(uPietra,0).x)));
 // pezzi alzati, dal piu' alto
 for(int k=0;k<uN&&!ok;k++){int i=0;float m=-9.;for(int a=0;a<uN;a++){float l=uQ[a].z;if(l>m&&(k==0||l<top)){m=l;i=a;}}
  if(m<-8.)break;top=m;vec2 q=AT(m);float d=pezzo(q,i);
  mat2 R=rot(uQ[i].w);
  if(d<.5*px){vec2 e=vec2(.0015,0.);vec2 nb=normalize(vec2(pezzo(q+e,i)-pezzo(q-e,i),pezzo(q+e.yx,i)-pezzo(q-e.yx,i))+1e-6);
   col=sopra(q,m,R*(q-uP[i].xy-uQ[i].xy)+uP[i].xy,smoothstep(.0018,.0,-d),nb);
   float b=1.;for(int a=0;a<uN;a++){float l=uQ[a].z;if(l<=m+.001)continue;vec2 s=q+(uLuce.xy-q)*(l-m)/(uLuce.z-m);float w=.006+.24*(l-m);b*=mix(1.,.4,1.-smoothstep(-w,w,pezzo(s,a)));}
   col*=b;if(uRiga>0.)col=mix(col,uFilo*1.3,uRiga*smoothstep(.0095,.006,-d));float cv=clamp(.5-d/px,0.,1.);if(cv>.99||pen>0.){ok=true;break;}cp=col;pen=cv;}
  for(int s=1;s<=11;s++){float f=(float(s)-uCaso.z*.98)/11.,z=m-uT*f;vec2 q2=AT(z);if(pezzo(q2,i)<0.){vec2 e=vec2(.0025,0.);vec2 nb=normalize(vec2(pezzo(q2+e,i)-pezzo(q2-e,i),pezzo(q2+e.yx,i)-pezzo(q2-e.yx,i))+1e-6);
    col=lato_(R*(q2-uP[i].xy-uQ[i].xy)+uP[i].xy,lodl)*(.34+.34*max(dot(nb,normalize(uLuce.xy-q2)),0.))+uBase*.012;ok=true;break;}}
 }
 if(!ok){vec2 q=AT(0.);float h=fori(q),cop=clamp(.5-h/px,0.,1.);vec2 q0=q;float h0=h;vec3 c0=vec3(0.);
  if(cop>0.){vec2 dt=vec2(q.x-sign(q.x)*uApri*(1.-uLibro),q.y);vec2 nb=h>-.006?grad(q):vec2(0.);
   col=sopra(q,0.,uLibro>.5?q:dt,smoothstep(.0018,.0,-h),nb)*ombre(q,0.);
   if(uLibro>.5)col*=1.-.35*smoothstep(.0011,.0,abs(abs(q.x)-uApri))*step(uApri,.001);
   float fr=uFronte-(q.x*.94-q.y*.34);col=mix(col,uFilo*1.4,smoothstep(.007,.001,-h)*smoothstep(.34,.0,fr)*step(0.,fr));
   if(uRiga>0.)col=mix(col,uFilo*1.3,uRiga*smoothstep(.0075,.0045,abs(forma(rot(uK[0].y)*(q-uP[0].xy),0))));}
  if(cop<1.){c0=col;h=max(h,.0004);vec2 dir=(p-uCam)*(-1./HC);float sp=max(length(dir),1e-4),z=0.;bool lato=false;
   for(int s=0;s<14;s++){float st=max(h,.0004)/sp;z-=st;if(z<-uT)break;q=AT(z);h=fori(q);if(h<.0005){lato=true;break;}}
   if(lato){vec2 nb=grad(q);float f=-z/uT;col=lato_(q,lodl)*(.90-.50*f)*(.60+.42*max(dot(-nb,normalize(uLuce.xy-q)),0.))*mix(1.,ombre(q,z),.6)+uBase*.035*f;}
   else{z=-uT;q=AT(z);vec2 a=q+(uLuce.xy-q)*uT/(uLuce.z+uT);float w=.010+uT*.22;
    float s=mix(.30,1.,smoothstep(-w,w,fori(a)));s*=mix(.72,1.,smoothstep(0.,uT*1.1,fori(q)));s*=ombre(q,z);
    float fr=uFronte-(q.x*.94-q.y*.34);
    col=uBase*s*uA;A=uA+(1.-uA)*(1.-s)*.7;col+=uFilo*A*.8*smoothstep(.10,.0,fr)*uTaglio;}
   col=mix(col,c0,cop);A=mix(A,1.,cop);}}
 col=mix(col,cp,pen);A=mix(A,1.,pen);vec4 c=vec4(col,A);
 o=mix(texelFetch(uPrima,ivec2(gl_FragCoord.xy),0),c,uMix);
}`;

// distanza dal bordo dei fori: trasformata esatta su una maschera disegnata in 2D
function edt(g, w, h) {
  const n = Math.max(w, h), f = new Float32Array(n), d = new Float32Array(n), v = new Int16Array(n), z = new Float32Array(n + 1);
  const uno = (o, st, m) => {
    for (let i = 0; i < m; i++) f[i] = g[o + i * st];
    let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20;
    for (let q = 1; q < m; q++) { let s; do { const r = v[k]; s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = 1e20; }
    for (let q = 0, i = 0; q < m; q++) { while (z[i + 1] < q) i++; const r = v[i]; g[o + q * st] = f[r] + (q - r) * (q - r); }
  };
  for (let x = 0; x < w; x++) uno(x, w, h); for (let y = 0; y < h; y++) uno(y * w, 1, w);
}
export function distanze(cv, scala) {           // scala: unita' del disegno per pixel della maschera
  const w = cv.width, h = cv.height, a = cv.getContext('2d').getImageData(0, 0, w, h).data, N = w * h, A = new Float32Array(N), B = new Float32Array(N), o = new Float32Array(N);
  for (let i = 0; i < N; i++) { const k = a[i * 4 + 3] / 255; A[i] = k >= 1 ? 0 : k <= 0 ? 1e12 : Math.max(0, .5 - k) ** 2; B[i] = k <= 0 ? 0 : k >= 1 ? 1e12 : Math.max(0, k - .5) ** 2; }
  edt(A, w, h); edt(B, w, h);
  for (let i = 0; i < N; i++) o[i] = Math.max(-.06, Math.min(.06, (Math.sqrt(B[i]) - Math.sqrt(A[i])) * scala));
  return o;
}

export class Lastra {
  constructor(canvas, op) {
    this.d = new Disegno(canvas, FS, { min: 1, max: op.max || 1.5 });
    this.d.trama('uFori', new Float32Array([-.06]), { r8: [1, 1], mip: false, specchio: false });
    this.u = { uFR: [0, 0, 1, 1], uTx: [.5, .75, 0, .5], uLuce: [-.55, .62, 1.25, 0], uCam: [0, 0], uLastra: [9, 9], uT: .05, uApri: 0, uFronte: 9, uZoom: 1, uA: 1, uLucido: 1, uLibro: 0, uTaglio: 0, uRiga: 0, uMac: [0, 0, 0, 0], uBase: op.base, uFilo: op.filo || [1, .12, .01] };
    this.pezzi = []; this.p = new Float32Array(24); this.q = new Float32Array(24); this.k = new Float32Array(12);
  }
  async pietra(src) { const i = await immagine(src); this.d.trama('uPietra', i); this.sporco = true; }
  fori(cv, rect, scala) { this.d.trama('uFori', distanze(cv, scala), { r8: [cv.width, cv.height], mip: false, specchio: false }); this.u.uFR = rect; this.sporco = true; }
  vista(w, h) { this.u.uVista = [w / 2, h / 2]; }
  fai(mosso) {
    this.pezzi.forEach((z, i) => { this.p.set([z.x, z.y, z.w, z.h], i * 4); this.q.set([z.dx || 0, z.dy || 0, z.z || 0, z.a || 0], i * 4); this.k.set([z.k, z.ra || 0], i * 2); });
    const m = mosso || this.sporco; this.sporco = false;
    return this.d.fai({ ...this.u, uP: { t: 4, d: this.p }, uQ: { t: 4, d: this.q }, uK: { t: 2, d: this.k }, uN: { i: this.pezzi.length } }, m);
  }
}
