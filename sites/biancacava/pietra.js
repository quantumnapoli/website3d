// Il blocco che si apre in lastre: solidi di pietra vera (la foto della lastra attraversa lo spessore), illuminati da
// un pannello morbido. Ogni pixel lancia raggi d'ombra e di luce riflessa; a scena ferma i fotogrammi si sommano.
import { Disegno, immagine } from './gl.js';
export const MAX = 20;
const FS = `#version 300 es
precision highp float;precision highp int;
in vec2 v;out vec4 o;
uniform sampler2D uPrima,uPietra,uCava;
uniform vec2 uRes;uniform vec4 uCaso,uSfondo,uCavaR;uniform float uMix,uFuoco,uRaggi,uGrezzo;
uniform vec3 uOcchio,uX,uY,uZ,uBase,uLuce,uAnta;uniform vec2 uSposta;
uniform int uN;uniform vec3 uC[${MAX}],uH[${MAX}],uU[${MAX}],uV[${MAX}];uniform vec4 uR[${MAX}];uniform vec3 uO[${MAX}];
vec3 qr(vec4 q,vec3 p){return p+2.*cross(q.xyz,cross(q.xyz,p)+q.w*p);}
vec4 qi(vec4 q){return vec4(-q.xyz,q.w);}
float colpo(vec3 ro,vec3 rd,int i,out vec3 n){vec3 a=qr(qi(uR[i]),ro-uC[i]),d=qr(qi(uR[i]),rd);vec3 m=1./d,k=abs(m)*uH[i],t1=-m*a-k,t2=-m*a+k;
 float tn=max(max(t1.x,t1.y),t1.z),tf=min(min(t2.x,t2.y),t2.z);if(tn>tf||tn<1e-4)return 1e9;
 n=-sign(d)*step(t1.yzx,t1.xyz)*step(t1.zxy,t1.xyz);return tn;}
bool copre(vec3 ro,vec3 rd,int i){vec3 a=qr(qi(uR[i]),ro-uC[i]),d=qr(qi(uR[i]),rd);vec3 m=1./d,k=abs(m)*uH[i],t1=-m*a-k,t2=-m*a+k;
 return max(max(t1.x,t1.y),t1.z)<min(min(t2.x,t2.y),t2.z)&&min(min(t2.x,t2.y),t2.z)>1e-3;}
bool buio(vec3 ro,vec3 rd){for(int i=0;i<uN;i++)if(copre(ro,rd,i))return true;return false;}
float traccia(vec3 ro,vec3 rd,out int id,out vec3 n){float t=1e8;id=-1;vec3 m;for(int i=0;i<uN;i++){float h=colpo(ro,rd,i,m);if(h<t){t=h;id=i;n=m;}}
 if(rd.y<-1e-4&&uSfondo.w>.0){float f=-ro.y/rd.y;if(f>0.&&f<t){t=f;id=-2;n=vec3(0,1,0);}}return t;}
vec3 trama(vec3 l,int i,float lod){vec2 u=vec2(dot(l,uU[i]),dot(l,uV[i]))+uO[i].xy;return pow(textureLod(uPietra,u,lod).rgb,vec3(2.2));}
vec3 albedo(vec3 l,vec3 n,int i,float lod){float m=uO[i].z;
 if(m<.5){vec3 c=trama(l,i,lod);
  if(uGrezzo>0.){float s=.82+.18*sin(l.x*3.+l.z*160.);vec3 r=mix(vec3(dot(c,vec3(.33))),c,.6)*.72*s+.10;
   if(n.z>.5&&i==0){vec2 f=l.xy/uH[i].xy*.5+.5;r=pow(texture(uCava,uCavaR.xy+vec2(f.x,f.y)*uCavaR.zw).rgb,vec3(2.2))*1.55;}c=mix(c,r,uGrezzo);}
  return c;}
 if(m<1.5)return vec3(.012,.013,.02);
 if(m<2.5)return uAnta;
 return vec3(.66,.68,.74);}
vec3 cielo(vec3 d){float a=dot(d,normalize(uLuce));vec3 c=mix(uBase*.35+.05,vec3(.66,.69,.78),smoothstep(-.1,.9,d.y));
 // pannello di luce rettangolare con la croce del telaio
 vec3 L=normalize(uLuce),X=normalize(cross(vec3(0,1,0),L)),Y=cross(L,X);if(a>0.){vec2 q=vec2(dot(d,X),dot(d,Y))/a;c+=vec3(3.4,3.3,3.2)*smoothstep(.50,.42,abs(q.x))*smoothstep(.36,.30,abs(q.y))*(.35+.65*smoothstep(.0,.025,abs(q.x)));}
 return c;}
void main(){
 vec2 px=gl_FragCoord.xy,j=fract(uCaso.xy+.37)-.5;vec2 s=((px+j)*2.-uRes)/uRes.y+uSposta;
 vec3 rd=normalize(s.x*uX+s.y*uY+uFuoco*uZ),ro=uOcchio,n=vec3(0);int id;float t=traccia(ro,rd,id,n);
 vec4 pr=texelFetch(uPrima,ivec2(px),0);vec3 col=uBase;float A=uSfondo.x;
 float h1=fract(52.9829189*fract(dot(px,vec2(.06711056,.00583715)))+uCaso.x),h2=fract(52.9829189*fract(dot(px.yx+17.3,vec2(.06711056,.00583715)))+uCaso.y);
 // il blu dello studio sale come una linea di taglio
 float sy=px.y/uRes.y;float su=smoothstep(.002,-.002,sy-uSfondo.y);A*=su;
 if(id==-1){}
 else{
  vec3 p=ro+rd*t,g=n;vec3 l=p,ln=n;float lod=0.;bool marmo=false;vec3 al;
  if(id>=0){l=qr(qi(uR[id]),p-uC[id]);marmo=uO[id].z<.5;
   vec3 e=uH[id]-abs(l);float b=.0035+.0009*t;                       // filo smussato
   vec3 bv=vec3(0);if(uO[id].z<.1||uO[id].z>.5)bv=(1.-abs(ln))*smoothstep(b,0.,e)*sign(l);
   n=normalize(qr(uR[id],normalize(ln+bv*.8)));g=qr(uR[id],ln);
   lod=log2(max(t/uFuoco*2./uRes.y*length(uU[id])*1400./max(abs(dot(rd,g)),.2),.6))-.1;al=albedo(l,ln,id,lod);p+=g*2e-4;}
  else{al=uBase;p.y+=2e-4;g=n;}
  vec3 L=normalize(uLuce),X=normalize(cross(vec3(0,1,0),L)),Y=cross(L,X);
  float sh=0.,am=0.;vec3 bo=vec3(0);int S=int(uRaggi);float fS=float(S);
  vec3 T=normalize(abs(g.y)<.9?cross(g,vec3(0,1,0)):cross(g,vec3(1,0,0))),B=cross(g,T);
  for(int k=0;k<S;k++){float a=fract(h1+float(k)*.618034),b=(float(k)+h2)/fS;
   vec2 d=vec2(cos(a*6.2832),sin(a*6.2832))*sqrt(b);vec3 r=normalize(L+(X*d.x+Y*d.y)*.24);float nl=dot(n,r);if(nl>0.&&!buio(p,r))sh+=nl;
   vec3 w=normalize(T*d.x+B*d.y+g*sqrt(max(1.-b,.02)));
   if(!buio(p,w)){if(w.y<-.02&&id>=0)bo+=uBase;else am+=1.;}else bo+=vec3(.16);}
  sh/=fS;am/=fS;bo/=fS;
  if(id==-2){float k=(.30+.24*am+.46*sh/max(L.y,.2));k=mix(1.,min(k,1.06),smoothstep(15.,7.,length(p.xz-uOcchio.xz)));
   col=uBase*k;A=mix((1.-k)*uSfondo.w,1.,A);if(uSfondo.x<.999||su<.999)col*=A;}
  else{A=1.;
   col=al*(sh*vec3(1.02,.99,.95)*1.02+(am*vec3(.94,.96,1.0)+bo*vec3(.6,.6,.42))*.56);
   float ks=marmo?mix(1.,.05,uGrezzo):uO[id].z<1.5?.7:.35;
   vec3 rf=reflect(rd,n);float F=.036+.95*pow(1.-max(dot(-rd,n),0.),5.);F=min(F*1.5,.7);
   if(!marmo)rf=normalize(rf+(vec3(h1,h2,fract(h1+h2))-.5)*.12);
   int ir;vec3 nr;float tr=traccia(p,rf,ir,nr);vec3 c;
   if(ir==-1)c=cielo(rf);else if(ir==-2){vec3 fp=p+rf*tr;c=uBase*.62+.02;}
   else{vec3 rp=qr(qi(uR[ir]),p+rf*tr-uC[ir]);c=albedo(rp,nr,ir,lod+1.)*(.35+.55*max(dot(qr(uR[ir],nr),L),0.));}
   col+=c*F*ks;}
 }
 if(id==-1)col*=A;
 o=mix(pr,vec4(col,A),uMix);
}`;

export class Scena {
  constructor(canvas, base, max = 1.35) {
    this.d = new Disegno(canvas, FS, { max }); this.d.trama('uCava', new Uint8Array([200]), { r8: [1, 1], mip: false });
    this.u = { uSfondo: [1, 2, 0, 1], uCavaR: [0, 0, 1, 1], uRaggi: 4, uGrezzo: 0, uBase: base, uAnta: [.86, .105, .012], uLuce: [-.62, 1, .55], uSposta: [0, 0], uFuoco: 2.2 };
    this.a = Object.fromEntries(['uC', 'uH', 'uU', 'uV', 'uO'].map((k) => [k, new Float32Array(MAX * 3)])); this.r = new Float32Array(MAX * 4);
  }
  async pietra(src) { this.d.trama('uPietra', await immagine(src)); this.sporco = true; }
  occhio(da, a) {
    const s = (x, y) => x.map((k, i) => k - y[i]), n = (x) => { const l = Math.hypot(...x); return x.map((k) => k / l); }, c = (x, y) => [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
    const z = n(s(a, da)), x = n(c(z, [0, 1, 0])), y = c(x, z); Object.assign(this.u, { uOcchio: da, uX: x, uY: y, uZ: z });
  }
  solidi(L) { this.n = L.length; L.forEach((b, i) => { this.a.uC.set(b.c, i * 3); this.a.uH.set(b.h, i * 3); this.a.uU.set(b.u, i * 3); this.a.uV.set(b.v, i * 3); this.a.uO.set([b.o[0], b.o[1], b.m || 0], i * 3); this.r.set(b.r || [0, 0, 0, 1], i * 4); }); }
  fai(mosso) {
    const m = mosso || this.sporco; this.sporco = false; const U = { ...this.u, uN: { i: this.n }, uR: { t: 4, d: this.r } };
    for (const k in this.a) U[k] = { t: 3, d: this.a[k] };
    U.uRaggi = this.d.n > 3 && !m ? 6 : this.u.uRaggi; return this.d.fai(U, m);
  }
}

// ---- forme, in metri. La lastra e' 2,80 x 1,87: u e v portano i metri sulla foto.
export const LX = 2.8, LY = 1.87;
