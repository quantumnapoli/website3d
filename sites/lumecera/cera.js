// Lumecera: la candela disegnata in WebGL (cera traslucida, colature, fiamma vera) e gli attrezzi comuni.
export const TESTA = `precision highp float;
uniform vec2 uRes; uniform float uT, uLuce;
uniform sampler2D uFiamma, uCera;
`;
// Una candela: p e misure in unita' "altezza della tela = 1", y verso l'alto. Restituisce colore premoltiplicato.
export const CERA = `
struct C { float x, base, top, r, e, lit, seed, melt, fl; vec3 col; };
float h1(float n){ return fract(sin(n*127.1+3.7)*43758.5453); }
float orlo(float u, C c){ return c.r*c.melt*(.026*sin(u*3.1+c.seed)+.017*sin(u*7.3+c.seed*2.1)+.008*sin(u*13.+c.seed*5.)); }
// spessore delle colature: q.x angolo, q.y distanza sotto l'orlo in raggi
float colate(vec2 q, C c){
  float s=0.;
  for(int i=0;i<13;i++){
    float f=float(i), a=-1.42+2.84*(f+.5+(h1(c.seed+f)-.5)*.75)/13.;
    float k=h1(c.seed+f*3.1), L=(.13+.92*k*k)*c.melt, w=.036+.05*h1(c.seed+f*7.7);
    float t=clamp(q.y/max(L,.001),0.,1.);
    float ww=w*mix(1.6,mix(1.12,.64,smoothstep(.2,.6,L)),smoothstep(0.,.5,t)); ww=mix(ww,w*1.12,smoothstep(.66,1.,t));
    vec2 d=vec2(q.x-a-.016*sin(q.y*8.+f*2.3),max(q.y-L,0.))/ww;
    float p=sqrt(max(0.,1.-dot(d,d)))*ww*.8; p*=p; s+=p*p*smoothstep(.25,.5,c.melt);
  }
  float lab=.062*c.melt*smoothstep(.17,.02,q.y+.03*sin(q.x*5.+c.seed)+.018*sin(q.x*17.+c.seed*3.)); lab*=lab; s+=lab*lab;
  return sqrt(sqrt(s));
}
vec4 fiamma(vec2 p, vec2 base, float alta, float sfasa){
  float larga=alta*.6566;
  vec2 q=vec2((p.x-base.x)/larga+.552,(p.y-base.y)/alta+.035);
  if(q.x<=.0||q.x>=1.||q.y<=0.||q.y>=1.) return vec4(0.);
  float f=mod(uT*11.+sfasa*7.,58.); f=f>29.?58.-f:f; float a=floor(f), b=min(a+1.,29.);
  vec2 g=vec2(q.x*.988+.006,(1.-q.y)*.988);
  vec3 A=texture2D(uFiamma,(vec2(mod(a,6.),floor(a/6.))+g*vec2(1.,.99))/vec2(6.,5.)).rgb;
  vec3 B=texture2D(uFiamma,(vec2(mod(b,6.),floor(b/6.))+g*vec2(1.,.99))/vec2(6.,5.)).rgb;
  vec3 m=mix(A,B,fract(f)); float al=max(m.r,max(m.g,m.b)); m*=smoothstep(.12,.5,al); al=smoothstep(.22,.95,al);
  return vec4(m,al);
}
vec4 sopra(vec4 giu, vec4 su){ return vec4(su.rgb+giu.rgb*(1.-su.a), su.a+giu.a*(1.-su.a)); }
vec4 candela(vec2 p, C c, float px, float ink, float rilievo, vec3 inchiostro, vec3 rimbalzo){
  vec4 o=vec4(0.);
  float x=(p.x-c.x)/c.r, ry=c.e*c.r;
  float xx=clamp(x,-1.,1.), s=sqrt(max(1.-xx*xx,0.)), u=asin(xx), ob=orlo(u,c);
  float bordo=smoothstep(0.,px*1.5/c.r,1.-abs(x));
  float cr=.05+.03*c.melt, xr=clamp(x/(1.-cr),-1.,1.), sr=sqrt(max(1.-xr*xr,0.)), fuori=clamp((abs(x)-1.+cr)/cr,0.,1.);
  float cade=cr*c.r*1.1*(1.-sqrt(max(0.,1.-fuori*fuori)));
  float yf=c.top-ry*sr*(1.-cr)+ob-cade, yb=c.top+ry*sr*(1.-cr)+orlo(3.14-u,c)*.7*sr+ob*(1.-sr)-cade;
  float yg=c.base-ry*s;
  float fl=c.lit*uLuce;
  vec3 sat=pow(c.col,vec3(1.1,2.9,2.7));
  if(p.y<yf+px&&p.y>yg-px){
    vec2 q=vec2(u,(yf-p.y)/c.r); float e=.012;
    float h=colate(q,c), hx=(colate(q+vec2(e,0.),c)-h)/e, hy=(colate(q+vec2(0.,e),c)-h)/e;
    vec3 er=vec3(xx,0.,s), eu=vec3(s,0.,-xx);
    float det=texture2D(uCera,vec2(.5+u*.31,fract((p.y-c.base)/c.r*.12+c.seed*.13))).r-.5;
    vec3 n=normalize(er-eu*hx*1.25+vec3(0.,hy*1.25,0.));
    vec3 L=normalize(vec3(-.6,.45,.7));
    float dl=dot(n,L)*.5+.5; dl*=dl;
    float giu=q.y;                                        // quanto sotto l'orlo
    float dentro=fl*(.95*exp(-giu*3.4)+.5*exp(-giu*1.15))*(.62+.38*s);
    float vuoto=clamp(length(vec2(hx,hy))*.2,0.,.34);     // ombra nelle pieghe
    vec3 alb=c.col*(1.+det*.5);
    alb=mix(alb,sat,.18*(1.-s)+.1*smoothstep(.0,1.6,giu));
    vec3 k=mix(sat*vec3(.76,.74,.70),alb,clamp(.02+1.02*dl,0.,1.))*(1.-vuoto*vec3(.3,.62,.95));
    k+=alb*rimbalzo*pow(1.-s,1.6)*.9;
    vec3 caldo=mix(mix(vec3(1.,.93,.70),c.col,.35),sat*vec3(1.04,.92,.78),smoothstep(.0,.42,giu))*(.86+.24*dl)*(1.-vuoto*vec3(.14,.52,.9));
    k=mix(k,caldo,clamp(fl*(1.05*exp(-giu*2.1))*(.7+.3*s),0.,.96));
    vec3 H=normalize(L+vec3(0.,0.,1.)); float sp=pow(max(dot(n,H),0.),70.);
    k+=vec3(1.,.97,.92)*(sp*.42+pow(max(dot(n,normalize(vec3(-.35,.75,.62))),0.),22.)*.26*step(.004,h));
    k+=vec3(1.)*smoothstep(.10,.0,abs(n.x+.56))*.07*(1.-.6*clamp(dentro,0.,1.));
    k*=1.-.22*smoothstep(.25,0.,(p.y-yg)/c.r);
    k=mix(k,inchiostro+vec3(.22,.04,.0)*dentro*.35,ink);
    k+=rilievo*(1.-ink)*.2*vec3(1.,.93,.78);
    k/=max(1.,max(k.r,max(k.g,k.b)));
    float a=bordo*smoothstep(yg-px,yg+px,p.y)*smoothstep(yf+px,yf-px,p.y);
    o=vec4(k*a,a);
  }
  if(p.y>=yf-px&&p.y<yb+px&&fuori<=0.){
    vec2 z=vec2(xr,(p.y-c.top)/ry); float rr=length(z);
    float conca=smoothstep(.93,.8,rr);                     // cera liquida dentro l'orlo
    vec3 fondo=mix(c.col,sat,.55)*vec3(1.05,.96,.86);
    vec3 k=mix(c.col*1.02,mix(c.col*.93,fondo*(.9+.4*fl*exp(-rr*1.6)),clamp(.25+c.melt*.6*step(.01,fl),0.,1.)),conca);
    k+=vec3(.75,.6,.36)*fl*(.4*exp(-rr*2.4)+.12*(1.-conca));
    float onda=.012*sin(z.y*26.+uT*2.1)+.008*sin(z.y*41.-uT*3.);
    k+=vec3(1.)*smoothstep(.05,.0,abs(rr-.87))*smoothstep(-.2,.9,-z.x*.7+z.y*.6)*.22;
    k*=1.-.16*smoothstep(.0,.9,z.y)*(1.-fl*.6)-.12*smoothstep(.07,.0,abs(rr-.80))*(1.-fl*.5);
    k/=max(1.,max(k.r,max(k.g,k.b))*.98);
    k+=vec3(1.,.86,.55)*fl*conca*exp(-pow((x+onda)/.05,2.))*smoothstep(.12,-.1,z.y)*exp(-max(-z.y,0.)*1.5)*.6;
    k+=vec3(.12,.12,.06)*fl*conca*exp(-rr*rr*7.);
    float a=bordo*smoothstep(yb+px,yb-px,p.y)*smoothstep(yf-px,yf+px,p.y);
    o=sopra(o,vec4(k*a,a));
  }
  // stoppino
  float hs=c.fl*.27; vec2 w=p-vec2(c.x,c.top-ry*.05); float tt=clamp(w.y/hs,0.,1.);
  float ws=abs(w.x-hs*.16*tt*tt)-c.fl*.017*(1.-.25*tt); ws=max(ws,max(-w.y,w.y-hs));
  float wa=smoothstep(px,-px,ws); vec3 wc=mix(vec3(.55,.36,.24),vec3(.13,.08,.07),smoothstep(.1,.42,tt));
  wc+=vec3(1.,.36,.06)*c.lit*smoothstep(.82,1.,tt);
  o=sopra(o,vec4(wc*wa,wa));
  if(c.lit>.01){ vec4 f=fiamma(p,vec2(c.x,c.top-ry*.05),c.fl*(.25+.75*c.lit),c.seed); o=sopra(o,f*c.lit); }
  return o;
}
`;
const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const Q = new URLSearchParams(location.search);
export const qualita = Q.has('q') ? +Q.get('q') : 0;
let scala = 1;
export class Tela {
  constructor(canvas, frag, trame = {}, opz = {}) {
    this.c = canvas; this.opz = opz; this.u = {}; this.pronta = false; this.vecchi = [];
    const gl = this.gl = canvas.getContext('webgl', { alpha: !!opz.alfa, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('webgl assente');
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const p = this.p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, frag)); gl.linkProgram(p); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const l = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    this.trame = Object.entries(trame); this.trame.forEach(([n, im], i) => this.carica(n, i, im)); this.pronta = true;
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.pronta = false; opz.persa && opz.persa(); });
  }
  loc(n) { return n in this.u ? this.u[n] : (this.u[n] = this.gl.getUniformLocation(this.p, n)); }
  carica(n, i, im, ripeti) {
    const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + i); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.uniform1i(this.loc(n), i);
  }
  aggiorna(n, im) { const i = this.trame.findIndex(t => t[0] === n); this.carica(n, i, im); }
  misura() {
    const w = this.c.clientWidth, h = this.c.clientHeight; if (!w || !h) return false;
    const max = innerWidth < 760 ? 1.6 : 1.4, d = (qualita || Math.min(devicePixelRatio || 1, max) * scala);
    const W = Math.round(w * d), H = Math.round(h * d);
    if (this.c.width !== W || this.c.height !== H) { this.c.width = W; this.c.height = H; }
    this.W = w; this.H = h; this.gl.viewport(0, 0, W, H); this.f('uRes', W, H); return true;
  }
  f(n, ...v) { this.gl['uniform' + v.length + 'f'](this.loc(n), ...v); }
  fv(n, k, a) { this.gl['uniform' + k + 'fv'](this.loc(n + '[0]'), a); }
  disegna() { this.gl.drawArrays(this.gl.TRIANGLES, 0, 3); }
}
// se la macchina non regge si abbassa la definizione, mai l'effetto
let lenti = 0, conta = 0, ultimo = 0;
export function polso(t) {
  if (qualita) return; const d = t - ultimo; ultimo = t; if (d > 200 || d <= 0) return;
  conta++; if (d > 24) lenti++; if (conta >= 45) { if (lenti > 24 && scala > .5) scala = Math.max(.5, scala - .15); conta = lenti = 0; }
}
export const immagine = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
export const esa = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
export const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const tra = (a, b, v) => lim((v - a) / (b - a));
export const dolce = t => t * t * (3 - 2 * t);
