// L'isola della cucina: la foto resta quella vera, il marmo del fianco e del piano e' la lastra scelta, tagliata a caduta.
import { Disegno, immagine } from './gl.js';
const FS = `#version 300 es
precision highp float;in vec2 v;out vec4 o;
uniform sampler2D uPrima,uPietra,uVecchia,uM,uL;uniform vec2 uRes;uniform vec4 uCaso,uT;uniform float uMix,uPassa;uniform vec3 uH0,uH1,uH2,uFilo;
vec3 st(sampler2D t,vec2 m){float c=cos(uT.z),s=sin(uT.z);vec2 q=uT.xy+vec2(m.x*c-m.y*s,m.x*s+m.y*c);return pow(texture(t,q/vec2(2.8,1.87)+.5,-.4).rgb,vec3(2.2));}
void main(){vec2 f=(gl_FragCoord.xy+uCaso.xy-.5)/uRes;vec2 p=vec2(f.x,1.-f.y)*vec2(560.,570.);
 vec3 k=texture(uM,f).rgb;vec3 l=pow(texture(uL,f).rgb,vec3(2.2));
 vec2 fr=vec2((p.x-91.)/411.*.95-.475,-(p.y-114.)/423.*.98);vec3 h=p.x*uH0+p.y*uH1+uH2;vec2 tp=vec2(h.x/h.z-.475,h.y/h.z);
 float A=k.r+k.g;vec2 m=k.r>k.g?fr:tp;
 float z=(p.x+p.y*.35)/760.,w=smoothstep(uPassa*1.04,uPassa*1.04-.004,z);
 vec3 c=mix(st(uVecchia,m),st(uPietra,m),w);
 c*=l*1.32;c+=l*.018;if(k.g>k.r)c+=.035*l;
 c=mix(c,vec3(.0),.35*smoothstep(1.2,.0,abs(p.y-119.5))*k.r);
 c=mix(c,uFilo,step(uPassa,.999)*smoothstep(.007,.003,abs(z-uPassa*1.04)));
 o=mix(texelFetch(uPrima,ivec2(gl_FragCoord.xy),0),vec4(c*min(A,1.),min(A,1.)),uMix);}`;
function omografia(P, Q) {                       // P: 4 punti nella foto, Q: 4 punti in metri
  const A = []; P.forEach(([x, y], i) => { const [X, Y] = Q[i]; A.push([x, y, 1, 0, 0, 0, -x * X, -y * X, X], [0, 0, 0, x, y, 1, -x * Y, -y * Y, Y]); });
  for (let i = 0; i < 8; i++) { let m = i; for (let j = i; j < 8; j++) if (Math.abs(A[j][i]) > Math.abs(A[m][i])) m = j; [A[i], A[m]] = [A[m], A[i]]; for (let j = 0; j < 8; j++) if (j !== i) { const f = A[j][i] / A[i][i]; for (let k = i; k < 9; k++) A[j][k] -= f * A[i][k]; } }
  const h = A.map((r, i) => r[8] / r[i]); return [[h[0], h[3], h[6]], [h[1], h[4], h[7]], [h[2], h[5], 1]];
}
export class Isola {
  constructor(c) {
    this.d = new Disegno(c, FS, { max: 1.5 });
    const [a, b, d] = omografia([[91, 114.5], [500, 114.5], [248.5, 24], [59, 24]], [[0, 0], [.95, 0], [.95, 1.35], [0, 1.35]]);
    this.u = { uH0: a, uH1: b, uH2: d, uT: [0, -.1, 0, 0], uPassa: 1, uFilo: [1, .12, .01] };
  }
  async pronta() { const [m, l] = await Promise.all([immagine('media/isola-m.png'), immagine('media/isola-l.webp')]); this.d.trama('uM', m, { mip: false, specchio: false }); this.d.trama('uL', l, { mip: false, specchio: false }); }
  async pietra(src) { const i = await immagine(src); this.d.trama('uVecchia', this.ora || i); this.d.trama('uPietra', i); this.ora = i; this.u.uPassa = 0; this.sporco = true; }
  taglio(t) { this.u.uT = [t.x, t.y, t.a, 0]; this.sporco = true; }
  fai(m) { const k = m || this.sporco; this.sporco = false; return this.d.fai(this.u, k); }
}
