// LUCEMORBIDA — la luce. Le lampade, la poltrona, la pianta e il pavimento sono fotografie; muro, luce e ombre si calcolano qui.
// Ogni punto dello schermo sa dove si trova nella stanza (muro, pavimento, oggetto) e guarda ogni lampada: quanto è lontana,
// se sta dentro il cono del paralume, se la poltrona o le foglie le fanno ombra. Una sola tela nascosta serve tutte le scene.
const VS = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
const FS = `#version 300 es
precision highp float;
uniform vec2 R;uniform vec3 V;            // angolo in alto a sinistra e scala
uniform vec3 occhio,occhioS;              // da dove si guarda: lampade e stanza
uniform sampler2D tLam,tOgg,tNor,tPav,tGra,tNom;
uniform vec3 muro,amb,sole,soleC,crema;uniform vec4 nomeR;uniform float nomeA;
uniform int nL,nP;uniform vec4 L[8];uniform vec3 Lc[8];uniform vec4 Ld[8];
uniform vec4 P[6];uniform vec4 Pd[6];uniform vec3 Pc[6];uniform float Pon[6];uniform float zL;
uniform vec4 oggR;uniform vec2 oggZ;uniform int piano;uniform vec4 pavY;uniform vec3 tavolo;
out vec4 o;
const float LP=900.;
vec2 loc(int i,vec2 p){float a=P[i].w;vec2 q=p-vec2(P[i].x,P[i].y-LP);float c=cos(a),s=sin(a);return vec2(c*q.x+s*q.y,-s*q.x+c*q.y);}
vec4 lam(int i,vec2 p,float lod){vec2 q=loc(i,p);float h=P[i].z;vec2 u=vec2(q.x/(h*.56)+.5,(q.y-LP)/h);
 vec4 k=vec4(0.);float v0=Pd[i].z;if(u.x>.003&&u.x<.997&&u.y>v0&&u.y<.997)k=textureLod(tLam,vec2((u.x+Pd[i].x)*.25,u.y),lod<0.?max(0.,log2(1000./h*V.z)-.35):lod);
 if(v0>.01)k.a*=smoothstep(v0,v0+.004,u.y);
 float b=lod<0.?.9*V.z:3.+lod*2.4;float cw=h*.0125;float f=(1.-smoothstep(cw-b*.5,cw+b*.6,abs(q.x)))*step(q.y,LP+h*.03)*step(v0,.01)*(lod<0.?1.:min(1.,cw*2./b));
 if(f>k.a&&k.a<.9){float t=q.x/cw;float g=.82+.18*sin(q.y*2.2+q.x*3.);k=vec4(mix(Pc[i]*(1.-.55*t*t)*(lod<0.?g:1.),k.rgb,k.a),max(f,k.a));}
 return k;}
float mas(vec2 p,float lod){vec2 u=(p-oggR.xy)/oggR.zw;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)return 0.;return textureLod(tOgg,u,lod).a;}
// l'ombra: dal punto verso la luce, incontro i piani degli oggetti e leggo la loro sagoma, piu' sfocata se e' lontana
float ombra(vec3 X,vec3 S,float gr){bool su=X.z>.5;float j=su?fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))):.5;if(oggR.z<1.)return 1.;float s=0.;float n=0.;
 for(int i=0;i<4;i++){float z=mix(oggZ.x,oggZ.y,(float(i)+j)/4.);float d=S.z-X.z;if(abs(d)<1.)continue;float t=(z-X.z)/d;if(t<=.004||t>=.995)continue;vec2 Q=mix(X.xy,S.xy,t);
  vec2 q=occhioS.xy+(Q-occhioS.xy)*occhioS.z/(occhioS.z-z);float pen=gr*t/(1.-t+.02);float lod=clamp(log2(1.+pen*2.),su?2.8:0.,6.);
  float r=pen*.35;float m=(mas(q+vec2(r,r*.4),lod)+mas(q+vec2(-r*.4,r),lod)+mas(q+vec2(-r,-r*.5),lod)+mas(q+vec2(r*.5,-r),lod))*.25;s=max(s,m);}
 return 1.-s;}
vec3 lampade(vec3 X,vec3 N,float av,bool om){vec3 e=vec3(0.);
 for(int i=0;i<nL;i++){if(dot(Lc[i],Lc[i])<1e-5)continue;vec3 v=L[i].xyz-X;float r2=dot(v,v),r=sqrt(r2);v/=r;float nl=max(0.,(dot(N,v)+av)/(1.+av));
  float c=dot(-v,Ld[i].xyz);float co=smoothstep(Ld[i].w-.20,Ld[i].w+.30,c);co*=co*(3.-2.*co)*.35+.65;
  float d=1./(.28+r2/90000.);float s=1.;if(om&&co*nl*d>.01)s=ombra(X,L[i].xyz,L[i].w);
  e+=Lc[i]*(nl*d*co*s+.055/(.6+r2/260000.));}
 return e;}
void main(){
 vec2 p=V.xy+vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)*V.z;
 vec3 X=vec3(p,0.),N=vec3(0.,0.,1.),al=muro;
 bool giu=piano>0&&p.y>pavY.x;vec3 gr=texture(tGra,p/760.).rgb;vec3 gr2=texture(tGra,p/2600.+.37).rgb;
 vec3 e;
 if(giu){float s=(p.y-occhioS.y)/(pavY.x-occhioS.y);X=vec3(occhioS.xy+(p-occhioS.xy)/s,occhioS.z*(1.-1./s));X.y=pavY.x;N=vec3(0.,-1.,0.);
  if(piano==1){float x=abs(p.x-690.);x=mod(x,1380.);x=x>690.?1380.-x:x;vec2 u=vec2((690.-x)/1380.,(p.y-760.)/240.);al=pow(texture(tPav,u).rgb,vec3(2.2));al*=.96;}
  else{al=tavolo*(.93+.14*texture(tGra,vec2(X.x/900.,X.z/60.)).b);}
 }else{
  N=normalize(vec3((gr.xy-.5)*.085+(gr2.xy-.5)*.05,1.));al*=.95+.10*gr2.b;
  if(piano==1&&p.y>pavY.x-53.){float v=(p.y-760.)/240.;float b=texture(tPav,vec2(.2,clamp(v,.004,.24))).g;al=mix(al,vec3(dot(al,vec3(.3,.5,.2)))*1.2+.02,.12)*pow(b/.86,2.6)*1.12;if(p.y>pavY.x-3.)al*=.45;N=vec3(0.,0.,1.);}
  if(nomeA>0.){vec2 u=(p-nomeR.xy)/nomeR.zw;if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.)al=mix(al,crema,texture(tNom,u).r*nomeA);}
 }
 // finestra: luce del giorno, larga, che gira con lo scorrimento
 float oc=ombra(X,sole,60.);float ol=1.;
 for(int i=0;i<nP;i++){float t=(zL-X.z)/(sole.z-X.z);vec2 Q=mix(X.xy,sole.xy,t);vec2 q=occhio.xy+(Q-occhio.xy)*occhio.z/(occhio.z-zL);ol=min(ol,1.-.92*lam(i,q,3.4).a);}
 vec3 vs=normalize(sole-X);
 e=amb*(giu?.9:1.)+soleC*max(0.,dot(N,vs))*oc*ol+lampade(X,N,0.,true);
 if(giu&&piano==1){float ao=mas(p-vec2(0.,26.),5.2);e*=1.-.55*ao;}
 if(giu)e*=mix(.62,1.,smoothstep(0.,26.,p.y-pavY.x));
 else if(piano==1)e*=mix(.8,1.,smoothstep(0.,120.,pavY.x-p.y));
 vec3 c=al*e;
 // poltrona, pianta, lampade da tavolo
 if(oggR.z>1.){vec2 u=(p-oggR.xy)/oggR.zw;if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){vec4 k=texture(tOgg,u);if(k.a>.004){vec3 n=normalize(texture(tNor,u).xyz*2.-1.);n.xy*=.9;
   float z=mix(oggZ.x,oggZ.y,.6);vec3 Y=vec3(occhioS.xy+(p-occhioS.xy)*(occhioS.z-z)/occhioS.z,z);vec3 a2=pow(k.rgb,vec3(2.2))*1.25;
   vec3 e2=amb*(.75-.25*n.y)+soleC*max(0.,dot(n,normalize(sole-Y))*.8+.2)+lampade(Y,n,.35,false);
   float acc=piano==2?smoothstep(.72,.95,max(k.r,k.g))*smoothstep(.06,.25,k.r-k.b)*.7:0.;c=mix(c,a2*(e2+acc),k.a);}}}
 // le lampade di ceramica, davanti a tutto
 for(int i=0;i<nP;i++){vec4 k=lam(i,p,-1.);vec2 q=loc(i,p);float v=(q.y-LP)/P[i].z,u=q.x/(P[i].z*.56);
  float on=Pon[i];vec3 lc=Lc[min(int(Pd[i].y),nL-1)];float m=max(lc.r,max(lc.g,lc.b));vec3 lt=m>0.?lc/m:vec3(1.);
  // alone sotto la bocca
  if(on>.001&&Pd[i].z<.01){vec2 d=vec2(u*1.05,(v-.975)*1.9);c+=lt*on*.55*exp(-dot(d,d)*26.)*smoothstep(.90,.99,v);}
  if(k.a>.002){vec3 a2=pow(k.rgb,vec3(2.2));float ed=1.-.35*smoothstep(.55,1.,abs(u)*2./(.36+.66*v));vec3 e2=amb*1.0+soleC*(.58+.42*smoothstep(.5,-.5,u*sign(P[i].x-sole.x)))*.95*ed;
   vec3 ce=vec3(0.);for(int j=0;j<nL;j++)ce+=Lc[j]*(j==int(Pd[i].y)?.05+.5*smoothstep(.70,1.,v)*smoothstep(.70,1.,v):.02);
   vec3 b=a2*(e2+ce);float bordo=Pd[i].z<.01?smoothstep(.945+.028*(1.-4.*u*u*1.15),.975+.012*(1.-4.*u*u*1.15),v):0.;b+=lt*on*bordo*1.6;c=mix(c,b,k.a);}}
 c=max(c,0.);c=1.-exp(-c*1.18);c=pow(c,vec3(1./2.2));c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;
 o=vec4(c,1.);}`;

export const lin = (h) => [1, 3, 5].map((i) => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
/** Colore di una sorgente a K gradi Kelvin, come lo vede un occhio abituato alla luce di casa (bianco a 4300 K). */
export function kelvin(K) {
  const f = (k) => { const t = k / 100; return [t <= 66 ? 255 : 329.7 * Math.pow(t - 60, -0.1332), t <= 66 ? 99.47 * Math.log(t) - 161.12 : 288.12 * Math.pow(t - 60, -0.0755), t >= 66 ? 255 : t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04].map((v) => Math.pow(Math.min(255, Math.max(6, v)) / 255, 2.2)); };
  const a = f(K), b = f(4300), c = a.map((v, i) => Math.pow(v / b[i], .92)), m = c[0] * .3 + c[1] * .5 + c[2] * .2; return c.map((v) => v / m);
}
const carica = (u) => new Promise((si, no) => { const i = new Image(); i.onload = () => si(i); i.onerror = no; i.src = u; });

export class Luce {
  constructor() {
    this.c = document.createElement('canvas'); this.c.width = this.c.height = 4;
    const g = this.g = this.c.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    if (!g) throw new Error('webgl2');
    const sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)); return x; };
    const p = this.p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, VS)); g.attachShader(p, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(p); g.useProgram(p);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(p, 0, 'a'); g.vertexAttribPointer(g.getAttribLocation(p, 'a'), 2, g.FLOAT, false, 0, 0);
    this.u = {}; this.t = {}; this.viva = true;
    this.c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.viva = false; });
  }
  l(n) { return this.u[n] ?? (this.u[n] = this.g.getUniformLocation(this.p, n)); }
  tex(nome, im, ripeti) {
    const g = this.g, t = this.t[nome] || g.createTexture(); this.t[nome] = t; g.activeTexture(g.TEXTURE7); g.bindTexture(g.TEXTURE_2D, t);
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); const w = ripeti ? g.REPEAT : g.CLAMP_TO_EDGE; g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, w); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, w);
    const an = g.getExtension('EXT_texture_filter_anisotropic'); if (an) g.texParameterf(g.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  }
  async prepara() {
    const [lam, ogg, nor, pav] = await Promise.all(['lampade', 'poltrona', 'poltrona-n', 'pavimento'].map((n) => carica('media/' + n + '.webp')));
    this.tex('lam', lam); this.tex('ogg', ogg); this.tex('nor', nor); this.tex('pav', pav); this.grana();
  }
  async tavolo() { if (this._t) return this._t; return this._t = Promise.all(['scrivania', 'scrivania-n'].map((n) => carica('media/' + n + '.webp'))).then(([a, b]) => { this.tex('scr', a); this.tex('scrN', b); }); }
  grana() { // intonaco: rumore a piu' ottave, con pendenze x e y nei canali r e g
    const n = 256, h = new Float32Array(n * n); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (const [f, k] of [[4, .5], [8, .34], [16, .2], [32, .15], [64, .13], [128, .1]]) { const q = Float32Array.from({ length: f * f }, r); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * f, v = y / n * f, i = u | 0, j = v | 0; let a = u - i, b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const g = (i, j) => q[(j % f) * f + (i % f)]; h[y * n + x] += k * ((g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b); } }
    const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), d = x.createImageData(n, n);
    for (let y = 0; y < n; y++) for (let i = 0; i < n; i++) { const k = (y * n + i) * 4, a = h[y * n + i]; d.data[k] = 128 + (a - h[y * n + (i + 1) % n]) * 1500; d.data[k + 1] = 128 + (a - h[((y + 1) % n) * n + i]) * 1500; d.data[k + 2] = 255 * Math.min(1, a / 1.42); d.data[k + 3] = 255; }
    x.putImageData(d, 0, 0); this.tex('gra', c, true);
  }
  /** Il nome dipinto sul muro: due righe di canvas 2D, poi e' la luce a farlo leggere. */
  scritta(testo, font) { const c = document.createElement('canvas'); c.width = 2048; c.height = 460; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 2048, 460); x.fillStyle = '#fff'; x.font = `600 100px ${font}`; const w = x.measureText(testo).width, k = 2000 / w * 100; x.font = `600 ${k}px ${font}`; x.textBaseline = 'alphabetic'; x.letterSpacing = '0px'; x.fillText(testo, 24, 372); this.tex('nom', c); return k; }
  /** Disegna la scena s dentro la tela 2D di destinazione. */
  disegna(dest, s, dpr) {
    if (!this.viva) return; const g = this.g, W = Math.round(dest.clientWidth * dpr), H = Math.round(dest.clientHeight * dpr); if (!W || !H) return;
    if (dest.width !== W || dest.height !== H) { dest.width = W; dest.height = H; }
    if (this.c.width < W || this.c.height < H) { this.c.width = Math.max(W, this.c.width); this.c.height = Math.max(H, this.c.height); }
    const f = (n, ...v) => g['uniform' + v.length + 'f'](this.l(n), ...v), v4 = (n, a) => g.uniform4fv(this.l(n + '[0]'), a), v3 = (n, a) => g.uniform3fv(this.l(n + '[0]'), a);
    g.viewport(0, 0, W, H); f('R', W, H); f('V', s.x, s.y, s.k / dpr); f('occhio', ...s.occhio); f('occhioS', ...(s.occhioS || s.occhio)); f('zL', s.zL);
    f('muro', ...s.muro); f('amb', ...s.amb); f('sole', ...s.sole); f('soleC', ...s.soleC); f('crema', .93, .82, .62); f('nomeR', ...(s.nome || [0, 0, 1, 1])); f('nomeA', s.nome ? s.nomeA ?? 1 : 0);
    const nl = s.luci.length, np = s.lampade.length, A = new Float32Array(32), C = new Float32Array(24), D = new Float32Array(32), Q = new Float32Array(24), E = new Float32Array(24), F = new Float32Array(18), O = new Float32Array(6);
    s.luci.forEach((l, i) => { A.set([l.x, l.y, l.z, l.r ?? 22], i * 4); C.set(l.c.map((v) => v * l.i), i * 3); const d = l.d || [0, 1, 0], m = Math.hypot(...d); D.set([d[0] / m, d[1] / m, d[2] / m, l.cono ?? .45], i * 4); });
    s.lampade.forEach((l, i) => { Q.set([l.x, l.y, l.h, l.a || 0], i * 4); E.set([l.cella, l.luce ?? i, l.taglio || 0, 0], i * 4); F.set(l.cavo, i * 3); O[i] = l.on; });
    g.uniform1i(this.l('nL'), nl); g.uniform1i(this.l('nP'), np); v4('L', A); v3('Lc', C); v4('Ld', D); v4('P', Q); v4('Pd', E); v3('Pc', F); g.uniform1fv(this.l('Pon[0]'), O);
    f('oggR', ...(s.ogg ? s.ogg.r : [0, 0, 0, 0])); f('oggZ', ...(s.ogg ? s.ogg.z : [1, 2])); g.uniform1i(this.l('piano'), s.piano || 0); f('pavY', s.pavY || 0, 0, 0, 0); f('tavolo', ...(s.tavolo || [1, 1, 1]));
    [['tLam', 'lam'], ['tOgg', s.ogg ? s.ogg.t : 'ogg'], ['tNor', s.ogg ? s.ogg.t === 'scr' ? 'scrN' : 'nor' : 'nor'], ['tPav', 'pav'], ['tGra', 'gra'], ['tNom', 'nom']].forEach(([u, t], i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, this.t[t] || this.t.gra); g.uniform1i(this.l(u), i); });
    g.drawArrays(g.TRIANGLES, 0, 3);
    const x = dest._x || (dest._x = dest.getContext('2d', { alpha: false })); x.drawImage(this.c, 0, this.c.height - H, W, H, 0, 0, W, H);
  }
}
