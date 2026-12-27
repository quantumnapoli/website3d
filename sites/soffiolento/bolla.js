// SOFFIOLENTO — la «O» del nome. La ripresa vera della bolla è una trama tonda: da calda si vede com'è, raffreddandosi i suoi
// chiaroscuri diventano il rilievo di una lente di vetro colorato e dietro compare, rifratta, la sezione successiva.
const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FS = `precision highp float;
uniform vec2 R,C;uniform float raggio,freddo,foro,voce,vocer;uniform vec3 K;uniform sampler2D V,T;
vec3 vid(vec2 p){return texture2D(V,vec2(.5)+p*.4889).rgb;}
float lu(vec3 c){return dot(c,vec3(.35,.5,.15));}
// rilievo: chiaroscuro largo e senza le punte dei riflessi, altrimenti i vasi dietro si sbriciolano
float ri(vec2 p){float s=0.;for(int i=0;i<6;i++){float a=float(i)*1.0472;s+=min(lu(vid(p+.045*vec2(cos(a),sin(a)))),.62);}return s/6.;}
vec3 scena(vec2 px){vec2 u=clamp(px/R,vec2(.002),vec2(.998));return texture2D(T,u).rgb;}
void main(){
 vec2 px=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y),p=(px-C)/raggio;float r=length(p),bordo=1.-smoothstep(1.-2.2/raggio,1.,r);
 if(r>1.){gl_FragColor=vec4(0.);return;}
 vec3 c=vid(p);
 // caldo: piu' luce, soprattutto dove il vetro e' ancora fuso
 float rosso=clamp(c.r-max(c.g,c.b)*1.05,0.,1.),bianco=smoothstep(.55,.92,min(c.r,min(c.g,c.b)));
 vec3 caldo=pow(c,vec3(.64,.70,.82));caldo+=vec3(.26,.075,.0)*rosso*(1.05-.5*r);caldo+=vec3(.12,.05,.0)*(1.-smoothstep(.2,1.,r));caldo=mix(caldo,vec3(1.,.985,.95),bianco*.9);
 // freddo: lente
 float l=lu(c),e=.05;vec2 g=vec2(ri(p+vec2(e,0.))-ri(p-vec2(e,0.)),ri(p+vec2(0.,e))-ri(p-vec2(0.,e)));g*=smoothstep(.30,.50,r)/(1.+length(g)*4.);
 float anello=exp(-pow((r-.61)/.055,2.)),conca=1.-smoothstep(.0,.62,r),spalla=smoothstep(.60,1.,r);
 float k=.10*conca-.16*spalla*spalla+.022*exp(-pow((r-.62)/.13,2.));vec2 q=px-p*raggio*k*1.25-g*raggio*.035;
 // bordo del foro: il vetro si apre dal centro, come la bocca di un vaso
 float lab=foro<=0.?0.:exp(-pow((r-foro-.045)/.045,2.));q+=normalize(p+1e-5)*lab*raggio*.05*smoothstep(.04,.40,foro);
 float sp=.12+.34*spalla+.40*anello+.55*lab+.20*(1.-l);
 vec3 f=vec3(scena(q-p*raggio*.0015).r,scena(q).g,scena(q+p*raggio*.0015).b)*exp(-K*sp);
 f=mix(f,vec3(1.),bianco*.80);f+=vec3(.9,1.,1.)*(.10*smoothstep(.45,.95,l)+.35*smoothstep(.55,1.,lab)*smoothstep(.1,.9,-p.y/max(r,.01)));f*=1.-.20*smoothstep(.94,1.,r);
 // il freddo entra dal bordo e chiude sul cuore: arancio, rosso scuro ma gia' trasparente, vetro. Tutto sfumato, nessun contorno.
 float rf=mix(1.30,-.30,freddo),m=smoothstep(rf-.21,rf+.21,r+.018*sin(atan(p.y,p.x)*3.+r*7.)*smoothstep(.1,.5,r));
 float z=1.-smoothstep(.05,.50,rf);caldo=mix(caldo,vec3(lu(caldo)*.55+.52,.20,.035),z*.75);
 // dietro la frase il cuore si fa brace scura, cosi' il testo chiaro si legge
 float d=voce*(1.-smoothstep(vocer*.70,vocer*1.45,r));caldo=mix(caldo,vec3(.50,.055,.02)+caldo*vec3(.10,.03,.02),d*.94);
 caldo=mix(caldo,f*vec3(.80,.16,.08)+vec3(.26,.03,.0),z*.62);vec3 brace=f*vec3(.86,.20,.10)+vec3(.30,.035,.0)*(1.-.4*z);vec3 o=mix(mix(caldo,brace,smoothstep(0.,.62,m)),f,smoothstep(.42,1.,m));
 // l'ultimo calore si spegne tutto insieme, senza lasciare una macchia; i riflessi restano bianchi
 o=mix(o,f,1.-smoothstep(-.04,.26,rf));o=mix(o,vec3(1.,.99,.97),bianco*.8*(1.-d));float a=bordo;if(foro>0.)a*=smoothstep(foro-1.6/raggio,foro+1.6/raggio,r);
 gl_FragColor=vec4(o*a,a);}`;

export class Bolla {
  constructor(cv, max = 1.5) {
    this.cv = cv; this.max = max; const gl = this.gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('webgl');
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
    this.u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); this.u[a.name] = gl.getUniformLocation(p, a.name); }
    this.tx = ['V', 'T'].map((k, i) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(i ? [240, 243, 243] : [220, 80, 20])); gl.uniform1i(this.u[k], i); return t; });
    this.perso = false; cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.perso = true; }); this.misura();
  }
  misura() { const r = this.cv.getBoundingClientRect(); this.W = r.width || innerWidth; this.H = r.height || innerHeight; this.d = Math.min(devicePixelRatio || 1, this.max); const w = Math.round(this.W * this.d), h = Math.round(this.H * this.d); if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; } }
  tex(i, src) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + i); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src); }
  disegna({ x, y, r, freddo = 0, foro = 0, voce = 0, vocer = .3, K }) {
    if (this.perso) return; const gl = this.gl, u = this.u, d = this.d; gl.viewport(0, 0, this.cv.width, this.cv.height); gl.uniform2f(u.R, this.cv.width, this.cv.height); gl.uniform2f(u.C, x * d, y * d); gl.uniform1f(u.raggio, r * d); gl.uniform1f(u.freddo, freddo); gl.uniform1f(u.foro, foro); gl.uniform1f(u.voce, voce); gl.uniform1f(u.vocer, vocer); gl.uniform3fv(u.K, K); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
