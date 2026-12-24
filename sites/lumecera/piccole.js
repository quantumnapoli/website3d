// Candele piccole in fila su fondo trasparente: servono per le durate e per le candele su misura.
import { Tela, TESTA, CERA } from './cera.js';
const N = 9;
const FRAG = TESTA + CERA + `
uniform vec4 uA[${N}], uC[${N}], uD[${N}]; uniform vec3 uRim;
void main(){
  vec2 p=gl_FragCoord.xy/uRes.y; float px=1./uRes.y; vec4 o=vec4(0.);
  for(int i=0;i<${N};i++){ vec4 a=uA[i], c=uC[i], d=uD[i]; if(a.w<=0.) continue;
    float al=exp(-dot((p-vec2(a.x,a.z+d.z*.4))*vec2(1.2,.9),(p-vec2(a.x,a.z+d.z*.4))*vec2(1.2,.9))/(d.z*d.z*1.6))*c.w;
    o=sopra(o,vec4(vec3(1.,.60,.24)*al*.34,al*.10));
    if(p.y<a.y+a.w*.5&&abs(p.x-a.x-a.w*.5)<a.w*2.){ vec2 q=(p-vec2(a.x+a.w*.35,a.y-a.w*d.w*.55))/vec2(a.w*1.5,a.w*d.w*1.5+.008); float om=.34*exp(-dot(q,q)*1.7); o=sopra(o,vec4(vec3(0.),om)); }
    if(abs(p.x-a.x)>max(a.w*1.02,d.z*.42)) continue;
    o=sopra(o,candela(p,C(a.x,a.y,a.z,a.w,d.w,c.w,d.x,d.y,d.z,c.rgb),px,0.,0.,vec3(0.),uRim));
  }
  gl_FragColor=o;
}`;
export function creaPiccole(tela, im, rim = [.2, .25, .5]) {
  const T = new Tela(tela, FRAG, { uFiamma: im.fiamma, uCera: im.cera }, { alfa: true });
  const A = new Float32Array(N * 4), C = new Float32Array(N * 4), D = new Float32Array(N * 4);
  return {
    T, disegna(t, lista) {
      if (!T.pronta || !T.misura()) return; A.fill(0);
      lista.slice(0, N).forEach((c, i) => { A.set([c.x, c.base, c.top, c.r], i * 4); C.set([...c.col, c.lit], i * 4); D.set([c.seed, c.melt, c.fl, c.e || .2], i * 4); });
      T.f('uT', (t / 1000) % 1000); T.f('uLuce', 1 + .04 * Math.sin(t / 130) * Math.sin(t / 310)); T.f('uRim', ...rim);
      T.fv('uA', 4, A); T.fv('uC', 4, C); T.fv('uD', 4, D); T.disegna();
    },
  };
}
