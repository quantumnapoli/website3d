// Stanze fotografate: la foto resta quella vera, cambia solo il marmo. Ogni piano (tavolo, top, gradini, isola) ha la
// sua prospettiva misurata sulla foto; la lastra scelta ci si posa sopra con la luce della foto.
import { Disegno, immagine } from './gl.js';
import { misure } from './misure.js';
export const FW = 2100, FH = 1400;
const PASSI = { tavolo: [330, 1370, 0], lavabo: [172, 1870, 0], scala: [655, 1445, .1], cucina: [1140, 610, 0] };   // da dove parte la linea di taglio, quanto e' lungo il pezzo, ritardo tra i piani
const LUCE = { tavolo: [1.3, .02], lavabo: [1.24, .02], scala: [1.3, .022], cucina: [1.32, .02] };
const FS = `#version 300 es
precision highp float;precision highp int;in vec2 v;out vec4 o;
uniform sampler2D uPrima,uFA,uMA,uLA,uPA,uVA,uFB,uMB,uLB,uPB,uVB;uniform vec2 uRes;uniform vec4 uCaso;uniform float uMix;
uniform vec3 uOA,uOB;uniform mat3 uHA[6],uHB[6];uniform vec4 uTA,uTB,uKA,uKB,uWA,uWB;   // inquadratura; piani; taglio; copertura; passo e luce
uniform vec3 uFilo,uBase;uniform vec4 uCut;uniform float uBanda;
uniform mat3 uHV,uHS;uniform vec4 uVolo,uGiu;                                            // lastra in volo: attiva, spessore, posa, ombra; linea, scarto, luce
const vec2 CA=vec2(1.125,.479);
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
vec2 om(mat3 H,vec2 p){vec3 q=H*vec3(p,1.);return q.xy/q.z;}
vec2 su(vec2 m,vec4 T){if(T.w>.5)return vec2(.995-abs(m.x)/2.8,m.y/1.87+.5);float c=cos(T.z),s=sin(T.z);return (T.xy+vec2(m.x*c-m.y*s,m.x*s+m.y*c))/vec2(2.8,1.87)+.5;}
vec3 marmo(sampler2D P,mat3 H,vec2 p,float e,vec4 T){vec2 a=su(om(H,p),T),b=su(om(H,p+vec2(e,0.)),T),c=su(om(H,p+vec2(0.,e)),T);return lin(textureGrad(P,a,(b-a)*.72,(c-a)*.72).rgb);}
float cap(vec2 q){q.x=max(abs(q.x)-CA.x+CA.y,0.);return length(q)-CA.y;}
vec3 stanza(sampler2D F,sampler2D M,sampler2D L,sampler2D P,sampler2D V,vec3 O,mat3 H[6],vec4 T,vec4 K,vec4 W,vec2 px){
 vec2 p=clamp(O.xy+px*O.z,vec2(1.),vec2(${FW - 1}.,${FH - 1}.)),f=vec2(p.x/${FW}.,1.-p.y/${FH}.);vec3 c=lin(texture(F,f,-.5).rgb);
 vec4 m=texture(M,f);float A=m.r;if(A<.004||K.x<=0.)return c;
 int i=int(texelFetch(M,ivec2(p.x,${FH - 1}.-p.y),0).g*8.5+.4);vec3 l=lin(texture(L,f).rgb);
 float z=(p.x-W.x+(p.y-700.)*.3)/W.y*(1.-W.z*5.)+W.z*float(i),t=K.x*1.3-.15,w=smoothstep(t,t-.004,z);
 vec3 n=marmo(P,H[i],p,O.z,T)*l*K.y+l*K.z,b=c;if(K.w>.5)b=mix(c,marmo(V,H[i],p,O.z,T)*l*K.y+l*K.z,A);
 vec3 r=mix(b,mix(c,n,A),w);return mix(r,uFilo*1.1,A*step(K.x,.999)*smoothstep(.0042,.0022,abs(z-t)));}
void main(){vec2 px=gl_FragCoord.xy+uCaso.xy-.5;px.y=uRes.y-px.y;vec3 c=vec3(0.);
 #define SA(q) stanza(uFA,uMA,uLA,uPA,uVA,uOA,uHA,uTA,uKA,uWA,q)
 #define SB(q) stanza(uFB,uMB,uLB,uPB,uVB,uOB,uHB,uTB,uKB,uWB,q)
 float H=uBanda*uRes.y;
 if(px.y>H)c=uBase;
 else if(uCut.x<=0.)c=SA(px);
 else{vec2 n=vec2(.94,.34),q=px-vec2(uRes.x,H)*.5;float s=dot(q,n),D=uCut.y*(.62*uRes.x+.3*H);float u=dot(q,vec2(-n.y,n.x))/H;
  if(abs(s)<D){c=SB(px);float d=D-abs(s);c*=1.-.45*exp(-d/(uRes.y*.035))*(1.-uCut.y);c=mix(c,uFilo,smoothstep(1.6,.6,d/uCut.z)*(1.-uCut.y));}
  else c=SA(px-sign(s)*n*D);
  float L=uCut.x;c=mix(c,uFilo*1.15,step(-u,L*1.9-.9)*smoothstep(2.4,1.2,abs(s)/uCut.z)*step(D,.5));}
 if(uVolo.x>.5){
  float w=.02+.22*uVolo.w;vec3 zq=uHV*vec3(px-vec2(0.,uRes.y*.10*uVolo.w),1.);if(zq.z>0.&&px.y<H)c*=1.-.5*uVolo.w*smoothstep(w,-w,cap(zq.xy/zq.z));
  if(uGiu.y<1.){vec2 q=om(uHS,px);float d=cap(q);if(abs(q.y)<.935&&d>(uGiu.y>0.?.002:-1.))c=marmo(uPA,uHS,px,1.,vec4(0.,0.,0.,1.))*uGiu.z;}
  vec3 z0=uHV*vec3(px,1.);vec2 f=(uOA.xy+px*uOA.z)/vec2(${FW}.,${FH}.);f.y=1.-f.y;vec3 l=mix(vec3(uGiu.z),lin(texture(uLA,f).rgb)*uKA.y,uVolo.z);float A=mix(1.,texture(uMA,f).r,smoothstep(.72,1.,uVolo.z));
  if(z0.z>0.&&cap(z0.xy/z0.z)<0.)c=mix(c,marmo(uPA,uHV,px,1.,vec4(0.,0.,0.,1.))*l+l*.015*uVolo.z,A);
  else if(uVolo.y>.3)for(int i=1;i<=6;i++){vec2 q=px-vec2(0.,uVolo.y*float(i)/6.);vec3 y=uHV*vec3(q,1.);if(y.z>0.&&cap(y.xy/y.z)<0.){c=mix(c,marmo(uPA,uHV,q,1.,vec4(0.,0.,0.,1.))*mix(vec3(uGiu.z*.55),l,uVolo.z),A);break;}}
  if(uGiu.x>0.&&uGiu.w>0.){vec2 q=om(uHV,px);float a=atan(q.y*2.,-q.x)/6.2832+.5;c=mix(c,uFilo*1.2,uGiu.w*step(a,uGiu.x)*smoothstep(.0062,.004,abs(cap(q))));}}
 o=mix(texelFetch(uPrima,ivec2(gl_FragCoord.xy),0),vec4(c,1.),uMix);}`;
// 4 punti di partenza, 4 di arrivo; ritorna la matrice per colonne, positiva al centro dei punti
export function omografia(P, Q) {
  const A = []; P.forEach(([x, y], i) => { const [X, Y] = Q[i]; A.push([x, y, 1, 0, 0, 0, -x * X, -y * X, X], [0, 0, 0, x, y, 1, -x * Y, -y * Y, Y]); });
  for (let i = 0; i < 8; i++) { let m = i; for (let j = i; j < 8; j++) if (Math.abs(A[j][i]) > Math.abs(A[m][i])) m = j; [A[i], A[m]] = [A[m], A[i]]; for (let j = 0; j < 8; j++) if (j !== i) { const f = A[j][i] / A[i][i]; for (let k = i; k < 9; k++) A[j][k] -= f * A[i][k]; } }
  const h = A.map((r, i) => r[8] / r[i]), cx = P.reduce((s, p) => s + p[0], 0) / 4, cy = P.reduce((s, p) => s + p[1], 0) / 4, k = h[6] * cx + h[7] * cy + 1 > 0 ? 1 : -1;
  return [h[0], h[3], h[6], h[1], h[4], h[7], h[2], h[5], 1].map((x) => x * k);
}
export const PIANO = misure.tavolo.quad, CAPSULA = [[-1.125, .479], [1.125, .479], [1.125, -.479], [-1.125, -.479]];

export class Stanze {
  constructor(canvas, base, max = 1.5) {
    this.d = new Disegno(canvas, FS, { max, min: .75 }); this.pronte = new Set(); this.pietre = new Set();
    this.u = { uFilo: [1, .12, .01], uBase: base, uBanda: 1, uCut: [0, 0, 1, 0], uVolo: [0, 0, 0, 0], uGiu: [0, 1, 1, 0], uHV: { m: [1, 0, 0, 0, 1, 0, 0, 0, 1] }, uHS: { m: [1, 0, 0, 0, 1, 0, 0, 0, 1] } }; this.d.nomi = {};
    for (const l of 'AB') Object.assign(this.u, { ['uO' + l]: [0, 0, 1], ['uT' + l]: [0, 0, 0, 0], ['uK' + l]: [0, 1, 0, 0], ['uW' + l]: [0, 1, 0, 0], ['uH' + l]: { m: new Float32Array(54) } });
  }
  async carica(k) {
    if (this.pronte.has(k)) return; const [f, m, l] = await Promise.all(['', '-m', '-l'].map((s) => immagine(`media/${k}${s}.${s === '-m' ? 'png' : 'webp'}`))); if (this.pronte.has(k)) return;
    this.d.trama(k + 'F', f, { specchio: false }); this.d.trama(k + 'M', m, { mip: false, specchio: false }); this.d.trama(k + 'L', l, { mip: false, specchio: false }); this.pronte.add(k);
  }
  async pietra(nome, src) { const i = await immagine(src); this.d.trama('p' + nome, i); this.pietre.add(nome); }
  // lato 'A' o 'B': stanza, pietra (e pietra di prima), inquadratura { x, y, s }, taglio, quanto e' gia' coperto
  metti(l, k, { nuova, vecchia, vis, taglio, passa = 1 }) {
    const n = this.d.nomi, u = this.u; n['uF' + l] = k + 'F'; n['uM' + l] = k + 'M'; n['uL' + l] = k + 'L'; n['uP' + l] = 'p' + nuova; n['uV' + l] = 'p' + (vecchia || nuova);
    u['uO' + l] = [vis.x, vis.y, vis.s]; u['uT' + l] = [taglio.x || 0, taglio.y || 0, taglio.a || 0, taglio.libro ? 1 : 0]; u['uK' + l] = [passa, ...LUCE[k], vecchia ? 1 : 0]; u['uW' + l] = [...PASSI[k], 0];
    const m = u['uH' + l].m; misure[k].H.forEach((h, i) => { for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) m[i * 9 + c * 3 + r] = h[r][c]; });
  }
  // la foto copre w x h pixel dello schermo; cx, cy: che cosa deve stare al centro; z: ingrandimento
  vista(w, h, cx, cy, z = 1, dx = 0, dy = 0) { const s = Math.min(FW / w, FH / h) / z, lim = (a, m) => Math.max(0, Math.min(m, a)); return { x: lim(cx - w * s / 2 + dx, FW - w * s), y: lim(cy - h * s / 2 + dy, FH - h * s), s }; }
  fai(m) { return this.d.fai(this.u, m); }
}
