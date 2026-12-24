// CANTALUPPO — il bicchiere. Ogni fotogramma della ripresa porta a destra la sua maschera: lo shader usa la maschera per
// poggiare il bicchiere su qualunque fondo e ricalcola il colore della birra (assorbimento della luce) per ogni stile.
const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FS = `precision highp float;
uniform vec2 R;uniform vec4 Q;uniform sampler2D A,B,P,F;uniform vec3 pag,K1,K2;uniform float mAB,mF,xA,xB,op,cl,yS,giro,oro,sch,t,alfa,bol;
vec2 cl2(vec2 u){return clamp(u,vec2(.004,.002),vec2(.996,.998));}
vec3 col(sampler2D s,vec2 u){u=cl2(u);return texture2D(s,vec2(u.x*.66666,u.y)).rgb;}
float mat(sampler2D s,vec2 u){u=cl2(u);u.x=clamp(u.x,.006,.994);return texture2D(s,vec2(.66666+u.x*.33333,u.y*.5)).r;}
vec3 tinta(vec3 p,vec3 K){float D=max(0.,log((p.r+.012)/(p.b+.012)));return p*exp(-D*K);}
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec4 voro(vec2 p){vec2 i=floor(p),f=fract(p),m=vec2(0.);float d1=9.,d2=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);float a=h(i+g);vec2 o=g+.5+.36*sin(t*.4+6.28*vec2(a,h(i+g+7.)))-f;float d=dot(o,o);if(d<d1){d2=d1;d1=d;m=o;}else if(d<d2)d2=d;}return vec4(sqrt(d1),sqrt(d2),m);}
vec3 strato(vec4 v,float forza){float e=v.y-v.x;return vec3(1.03)-vec3(.09,.11,.15)*forza*smoothstep(.34,.0,e)-vec3(.09,.10,.13)*forza*smoothstep(-.1,.75,v.x-.35*(v.z+v.w))+.12*forza*smoothstep(.17,.03,length(v.zw+vec2(.17,.15)));}
float bolle(vec2 p,float s,float v,out float luce){p*=s;float c=floor(p.x);p.y+=t*v*(.6+.8*h(vec2(c,3.)))+h(vec2(c,9.))*31.;vec2 i=vec2(c,floor(p.y)),f=fract(p)-.5;float a=h(i);f.x+=.2*sin(t*1.3+a*40.)*(1.-a)+(h(i+2.)-.5)*.5;float r=.05+.16*a*a;float d=length(f)/r;luce=smoothstep(.45,.1,length(f/r+vec2(.35,-.35)))*step(d,1.);return step(.42,h(i+5.))*(smoothstep(1.05,.92,d)*(.18+.82*smoothstep(.55,1.,d)));}
void main(){
 vec2 px=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y),u=(px-Q.xy)/Q.zw,s=px/R;vec3 c=pag;
 if(alfa>0.&&u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){
  float bordo=smoothstep(0.,.03,u.x)*smoothstep(1.,.97,u.x)*alfa;
  float ta=clamp(1.-u.y/.275,0.,1.);vec2 ua=u+vec2(xA*ta,0.),ub=u+vec2(xB*ta,0.);
  vec3 p=mix(col(A,ua),col(B,ub),mAB);float m=mix(mat(A,ua),mat(B,ub),mAB);
  float cx=.443+.105*u.y,b=smoothstep(.125,.095,abs(u.x-cx-.01))*(1.-smoothstep(yS-.012,yS+.004,u.y));
  float v=smoothstep(op+.02,op-.02,u.y)*smoothstep(cl-.02,cl+.02,u.y);b*=1.-v;
  p=mix(p,texture2D(P,cl2(u)).rgb,b);m*=1.-b;
  if(mF>0.){p=mix(p,col(F,u),mF);m=mix(m,mat(F,u),mF);}
  vec3 K=mix(K1,K2,smoothstep(-.05,.05,giro*1.15-(1.-u.y)-.03*sin(u.x*16.+t*3.)));
  p=tinta(p,K);p=mix(vec3(1.),p,bordo);c=mix(pag*p,p,m*bordo);
 }
 if(oro>0.){
  float yb=1.-s.y,sup=sch+.022*sin(s.x*7.+t*.9)+.014*sin(s.x*17.-t*1.3),asp=R.x/R.y;vec2 q=vec2(s.x*asp,s.y);
  vec3 g=vec3(.975,.775-.13*s.y,.13-.05*s.y),K=mix(K1,K2,smoothstep(0.,1.,giro));
  float l1,l2,l3,x=bolle(q,7.,.55,l1)*.5+bolle(q+3.,15.,1.1,l2)*.42+bolle(q+9.,30.,1.9,l3)*.3;
  g=tinta(g,K);g=mix(g,g*.55+vec3(.52,.48,.40),clamp(x*bol,0.,1.)*.55)+(l1*.35+l2*.3)*bol;
  float sopra=sch>0.?smoothstep(sup-.30,sup-.26,yb):1.;c=mix(c,g,oro*sopra);
  if(sch>0.){
   float dd=clamp((sup-yb)/.5,0.,1.);vec4 v1=voro(q*17.),v2=voro(q*34.+4.),v3=voro(q*80.+9.);
   vec3 f=vec3(.985,.972,.935)*mix(mix(strato(v1,1.),strato(v2,.8),smoothstep(.0,.3,dd+.12*(v1.x-.4))),strato(v3,.45),smoothstep(.25,.62,dd+.1*(v2.x-.4)));
   f=mix(f,tinta(vec3(.95,.93,.86),K)*strato(v3,.3),.35);
   float su=sup+(.5-v1.x)*.045,a=smoothstep(su+.003,su-.003,yb),gi=sup-.52+(v2.x-.35)*.13+(v1.x-.4)*.12;a*=smoothstep(gi-.004,gi+.004,yb);c=mix(c,f,a);
  }
 }
 gl_FragColor=vec4(c,1.);}`;

export const carica = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(u); return createImageBitmap(await r.blob()); };

export class Vetro {
  constructor(cv, max = 1.75) {
    this.cv = cv; this.max = max; const gl = this.gl = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('webgl');
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
    this.u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); this.u[a.name] = gl.getUniformLocation(p, a.name); }
    this.tx = {}; ['A', 'B', 'P', 'F'].forEach((k, i) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255])); gl.uniform1i(this.u[k], i); this.tx[k] = { i, chi: null }; });
    this.misura(); this.perso = false; cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.perso = true; });
  }
  misura() { const r = this.cv.getBoundingClientRect(); this.W = r.width || innerWidth; this.H = r.height || innerHeight; this.d = Math.min(devicePixelRatio || 1, this.max); const w = Math.round(this.W * this.d), h = Math.round(this.H * this.d); if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; } }
  tex(k, src, chi) { const t = this.tx[k], gl = this.gl; if (!src || (chi !== undefined && t.chi === chi)) return; t.chi = chi; gl.activeTexture(gl.TEXTURE0 + t.i); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src); }
  disegna(o) {
    if (this.perso) return; const gl = this.gl, u = this.u, d = this.d; gl.viewport(0, 0, this.cv.width, this.cv.height); gl.uniform2f(u.R, this.cv.width, this.cv.height); gl.uniform4f(u.Q, o.q[0] * d, o.q[1] * d, o.q[2] * d, o.q[3] * d);
    gl.uniform3fv(u.pag, o.pag); gl.uniform3fv(u.K1, o.K1); gl.uniform3fv(u.K2, o.K2); for (const k of ['mAB', 'mF', 'xA', 'xB', 'op', 'cl', 'yS', 'giro', 'oro', 'sch', 't', 'alfa', 'bol']) gl.uniform1f(u[k], o[k] ?? 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

/** Sequenza: file compressi in memoria, decodificata solo una finestra intorno al fotogramma in mostra. */
export function sequenza(dir, n, raggio) {
  const blob = new Array(n), bmp = new Map(), corso = new Set(); let qui = 0, avviata = null;
  const dec = (k) => { if (k < 0 || k >= n || !blob[k] || bmp.has(k) || corso.has(k)) return; corso.add(k); createImageBitmap(blob[k]).then((b) => { corso.delete(k); if (Math.abs(k - qui) > raggio + 4) b.close(); else { bmp.set(k, b); S.nuovo = true; } }, () => corso.delete(k)); };
  const S = {
    nuovo: false, n,
    carica() { if (avviata) return avviata; const ord = [n - 1]; for (const [a, p] of [[0, 8], [4, 8], [2, 4], [1, 2]]) for (let k = a; k < n; k += p) ord.push(k); let j = 0; const uno = async () => { while (j < ord.length) { const k = ord[j++]; if (blob[k]) continue; try { const r = await fetch(`${dir}${String(k).padStart(3, '0')}.webp`); if (r.ok) { blob[k] = await r.blob(); if (Math.abs(k - qui) <= raggio) dec(k); } } catch { /* usa il vicino */ } } }; return (avviata = Promise.all(Array.from({ length: 6 }, uno))); },
    punta(f) { qui = Math.round(f); for (let e = 0; e <= raggio; e++) { dec(qui + e); if (e) dec(qui - e); } for (const [k, b] of bmp) if (Math.abs(k - qui) > raggio + 4) { b.close(); bmp.delete(k); } },
    prendi(f) { let k = null, d = 1e9; for (const j of bmp.keys()) { const e = Math.abs(j - f); if (e < d) { d = e; k = j; } } return k === null ? null : [k, bmp.get(k)]; }, ha: (k) => bmp.get(k),
  };
  return S;
}
