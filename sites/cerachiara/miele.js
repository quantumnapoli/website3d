// CERACHIARA — il miele. Un solo shader a tutto schermo: campo di distanze (filo, livello, tenda che cola),
// da lì spessore e normale; la pagina dietro viene rifratta e filtrata dal miele (legge di Beer-Lambert).
const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FS = `precision highp float;
uniform vec2 R;uniform float dpr,t;
uniform vec4 bg;uniform vec3 ink;uniform vec3 sig;uniform vec3 fondo;uniform float opaco,caldo;
uniform sampler2D tT;uniform float uT;uniform vec2 dT;
uniform sampler2D tC,tM;uniform vec4 C;uniform vec3 Cr;uniform vec3 rat;uniform float versa;
uniform vec4 F;uniform sampler2D tV,tP,tO,tF;uniform vec4 Ff;uniform vec4 Fr;
uniform vec4 J;uniform sampler2D tJv,tJp;uniform vec4 Jl;
uniform vec4 S;uniform vec4 S2;
uniform float L,Lr;uniform vec2 mo;
uniform float B;uniform vec4 G[10];
uniform float piatto;uniform vec3 cP;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
vec2 sm(vec2 a,vec2 b,float k){float h=max(k-abs(a.x-b.x),0.)/k,w=clamp(.5+.5*(a.x-b.x)/k,0.,1.);return vec2(max(a.x,b.x)+h*h*k*.25,mix(b.y,a.y,w));}
float larg(float y){float q=max(0.,y-S.y);return mix(S.w,S.z,exp(-q/S2.y));}
vec2 campo(vec2 p){
  vec2 o=vec2(-1e4,30.);
  if(S.w>.05){float w=larg(p.y),v=smoothstep(S2.x-150.,S2.x,p.y),x=p.x-S.x-v*S2.z*sin(t*S2.w+p.y*.035)-1.5*sin(p.y*.012+t*.8);
    if(p.y>S.y)o=vec2(w-length(vec2(x,max(0.,p.y-S2.x))),w);}
  if(mo.x>.5){for(int i=0;i<4;i++){float f=float(i);vec2 r=vec2(mo.x*(1.-f*.17),mo.x*.27);vec2 c=vec2(S.x+mo.x*.26*sin(t*S2.w*.8-f*1.9),mo.y-r.y*(.25+f*.92));vec2 v=(p-c)/r;float l=length(v);o=sm(o,vec2((1.-l)*r.y*(1.+.35*abs(v.x)),r.y),mo.x*.16);}if(J.z>1.)o.x=min(o.x,mo.y+3.-p.y);}
  if(L<R.y+80.){float s=L+4.*sin(p.x*.007+t*.7)+2.5*sin(p.x*.019-t*.9);o=sm(o,vec2(p.y-s,Lr),mo.x*.5+24.);}
  if(B>-900.){vec2 c=vec2(B-p.y+6.*sin(p.x*.006+t*.5),46.);for(int i=0;i<10;i++){vec4 g=G[i];if(g.z>0.){float w=g.z*(1.+.35*exp(-pow((p.y-B-g.y)/(g.z*1.6),2.)))*mix(1.25,.8,clamp((p.y-B)/max(g.y,1.),0.,1.));c=sm(c,vec2(w-length(vec2(p.x-g.x,max(0.,p.y-B-g.y))),w),g.w);}}o=sm(o,c,20.);}
  return o;}
vec4 sopra(vec4 a,vec4 b){return a+b*(1.-a.a);}
vec4 pagina(vec2 p){
  vec4 c=vec4(bg.rgb*bg.a,bg.a);
  if(uT>.002){vec2 q=(p-dT)/R;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){float a=texture2D(tT,q).a*uT;c=sopra(vec4(ink*a,a),c);}}
  if(J.z>1.){vec2 q=(p-J.xy)/J.zw;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){
    vec3 v=c.rgb*texture2D(tJv,q).rgb;vec4 ft=texture2D(tJp,q);vec3 f=mix(c.rgb*ft.rgb,ft.rgb,ft.a);float ex=(q.x-.5)/Jl.y,cu=sqrt(max(0.,1.-ex*ex))*Jl.z;
    float piu=step(abs(ex),1.),giu=smoothstep(-.002,.002,q.y-(Jl.x+cu)),su=smoothstep(-.002,.002,q.y-(Jl.x-cu))*piu;
    vec3 m=mix(v,f,abs(ex)>1.?step(Jl.x,q.y):giu);vec3 cima=exp(-sig*.95)*(.9+.22*q.x)*mix(.75,1.,smoothstep(1.,.75,abs(ex)));
    float d=su*(1.-giu)*Jl.w;m=mix(m,cima*mix(vec3(1.),texture2D(tJv,q).rgb,.6),d);c.rgb=mix(v,m,Jl.w);}}
  if(C.z>1.){vec2 q=p-Cr.xy;float a=Cr.z,s=sin(a),k=cos(a);q=vec2(k*q.x+s*q.y,-s*q.x+k*q.y)+Cr.xy;q=(q-C.xy)/C.zw;if(q.x>.772&&q.y>.6)q.y=.6+(q.y-.6)*versa;
    if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){vec4 z=texture2D(tC,q);vec2 m=texture2D(tM,q).rg;vec3 k2=z.rgb;
      vec3 g=pow(max(k2,vec3(.03)),rat);g=mix(g,vec3(dot(g,vec3(.33)))*exp(-sig*.7)*1.5,opaco*.5);k2=mix(k2,g,m.g);k2=mix(k2,k2*mix(vec3(1.),bg.rgb,.3),m.r);
      float A=z.a;c=sopra(vec4(k2*A,A),c);}}
  if(F.z>1.){vec2 q=(p-F.xy)/F.zw;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){
    vec4 e=texture2D(tV,q),f=texture2D(tP,q);float o=texture2D(tO,q).r;vec3 am=e.rgb*mix(vec3(1.03,.80,.36),vec3(1.,.66,.2),smoothstep(.9,.35,e.b));
    float a=smoothstep(o-.035,o+.035,Ff.x*1.1-.04),b=smoothstep(o-.05,o+.05,Ff.y*1.14-.06);vec3 k=mix(mix(e.rgb,am,a*smoothstep(.052,.06,q.x)*smoothstep(.948,.94,q.x)*smoothstep(.095,.115,q.y)*smoothstep(.935,.92,q.y)),f.rgb,b);
    if(Ff.z>0.){vec2 w=(q-Fr.xy)/Fr.zw;vec2 z=smoothstep(vec2(0.),vec2(.03),w)*smoothstep(vec2(0.),vec2(.03),1.-w);k=mix(k,texture2D(tF,w).rgb,Ff.z*z.x*z.y);}
    float A=mix(e.a,f.a,b)*Ff.w;c=sopra(vec4(k*A,A),c);}}
  return c;}
void main(){
  vec2 p=vec2(gl_FragCoord.x,R.y*dpr-gl_FragCoord.y)/dpr;vec2 c=campo(p);
  if(c.x<-1.){gl_FragColor=pagina(p);return;}
  vec2 e=vec2(1.2,0.);vec2 g=vec2(campo(p+e.xy).x-campo(p-e.xy).x,campo(p+e.yx).x-campo(p-e.yx).x)/2.4;float gl=length(g);g/=max(gl,.6);
  float rr=max(c.y,2.),T=clamp(c.x/rr,0.,1.),nz=sqrt(T*(2.-T));vec2 n=-g*(1.-T);
  vec2 on=vec2(no(p*vec2(.012,.004)-vec2(0.,t*.35))-.5,no(p*vec2(.007,.005)+vec2(9.,-t*.25))-.5);n+=on*.16*min(1.,rr/30.);
  float ln=length(n);if(ln>.999)n*=.999/ln;nz=max(nz,.02);
  float cop=clamp(c.x*dpr+.5,0.,1.);if(S.w>.05&&p.y<S.y+110.&&c.y<S.z*1.1&&B<-900.)cop*=smoothstep(S.y,S.y+80.,p.y);
  vec4 d=pagina(p);
  vec2 q=p-n*rr*.85+on*10.;vec4 pr=pagina(q);vec3 dietro=pr.rgb*mix(vec3(1.),fondo/max(bg.rgb,vec3(.2)),caldo*bg.a)+(1.-pr.a)*fondo;
  float prof=0.;if(L<R.y+80.)prof=clamp((p.y-L)/R.y,0.,1.);if(B>-900.)prof=max(prof,clamp((p.y+60.)/R.y,0.,1.));
  float h=rr*nz;float tau=.4+min(h,34.)*.021+prof*.55+(on.x+on.y)*.35*min(1.,rr/30.);
  vec3 tr=exp(-sig*tau);vec3 col=dietro*tr;
  col=mix(col,mix(fondo,vec3(1.),.35)*exp(-sig*.75),opaco);
  float bordo=pow(1.-min(1.,nz),2.2);col*=mix(vec3(1.),vec3(.62,.34,.16),bordo*.85);
  col+=tr*.16*smoothstep(.1,.75,n.x)*smoothstep(1.,.75,n.x);
  float ax=1.-min(1.,abs(n.y)*1.3);
  float lu=.95*smoothstep(.13,.02,abs(n.x+.56))*ax+.45*smoothstep(.05,.01,abs(n.x-.66))*ax+.8*smoothstep(.16,.03,abs(n.y+.60))*(1.-ax)+.5*smoothstep(.07,.01,abs(n.y-.72))*(1.-ax);
  lu*=smoothstep(0.,.25,T)*(.75+.5*no(p*vec2(.01,.006)-vec2(0.,t*.5)));col+=vec3(1.,.97,.9)*lu*(1.-opaco*.5);
  if(L<R.y||B>0.){for(int k=0;k<2;k++){float s=k==0?150.:260.;vec2 u=p/s+vec2(float(k)*7.3,t*(k==0?.028:.016));vec2 id=floor(u);float a=h1(id+float(k)*31.);if(a>.45){vec2 ce=(id+.25+.5*vec2(h1(id+3.),h1(id+8.)))*s-vec2(float(k)*7.3,t*(k==0?.028:.016))*s;float r=(k==0?3.:7.)*(.5+a);vec2 v=(p-ce)/r;float l=length(v);if(l<1.15&&c.x>r+6.){float an=smoothstep(1.1,.95,l);col*=mix(1.,.62,an*smoothstep(.45,1.,l)*(.6-.4*v.y));col+=vec3(1.,.96,.82)*(.75*smoothstep(.34,.12,length(v-vec2(-.36,-.42)))+.28*an*smoothstep(.3,1.,v.y));}}}}
  col=mix(col,cP,piatto);
  vec4 o=vec4(clamp(col,0.,1.),1.);gl_FragColor=o*cop+d*(1.-cop);
}`;
export function carica(src) { return new Promise((ok) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().then(() => ok(i), () => ok(i)) : ok(i)); i.onerror = () => ok(null); i.src = src; }); }
export class Miele {
  constructor(cv, max = 1.5) {
    this.cv = cv; this.max = max; const gl = this.gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('webgl');
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const p = this.p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
    this.u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); this.u[a.name.replace('[0]', '')] = { l: gl.getUniformLocation(p, a.name), t: a.type, n: a.size }; }
    this.unit = {}; ['tT', 'tC', 'tM', 'tV', 'tP', 'tO', 'tF', 'tJv', 'tJp'].forEach((k, i) => { this.unit[k] = i; this.immagine(k, null); if (this.u[k]) gl.uniform1i(this.u[k].l, i); });
    this.base = { bg: [1, 1, 1, 1], ink: [0.169, 0.102, 0.239], sig: [0.05, 0.5, 1.7], fondo: [1, 1, 1], opaco: 0, caldo: 0.85, uT: 0, dT: [0, 0], C: [0, 0, 0, 0], Cr: [0, 0, 0], rat: [1, 1, 1], versa: 1, F: [0, 0, 0, 0], Ff: [0, 0, 0, 1], Fr: [0, 0, 1, 1], J: [0, 0, 0, 0], Jl: [1, 0.4, 0.02, 0], S: [0, 0, 0, 0], S2: [0, 1, 0, 1], L: 1e5, Lr: 34, mo: [0, 0], B: -1000, G: new Array(40).fill(0), piatto: 0, cP: [1, 1, 1], t: 0 };
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.perso = true; }); this.misura();
  }
  immagine(k, im) { const gl = this.gl, i = this.unit[k]; gl.activeTexture(gl.TEXTURE0 + i); const T = this['_' + k] ||= gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, T); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); if (im) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 0])); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); }
  misura() { const r = this.cv.getBoundingClientRect(); this.W = r.width || innerWidth; this.H = r.height || innerHeight; this.q ||= 1; this.dpr = Math.min(devicePixelRatio || 1, this.max) * this.q; this.cv.width = Math.round(this.W * this.dpr); this.cv.height = Math.round(this.H * this.dpr); }
  disegna(o) {
    if (this.perso) return; const gl = this.gl, v = { ...this.base, ...o, R: [this.W, this.H], dpr: this.dpr }; gl.viewport(0, 0, this.cv.width, this.cv.height);
    for (const k in this.u) { if (k[0] === 't' && k.length > 1) continue; const u = this.u[k], x = v[k]; if (x === undefined) continue; if (u.t === gl.FLOAT) gl.uniform1f(u.l, x); else if (u.t === gl.FLOAT_VEC2) gl.uniform2fv(u.l, x); else if (u.t === gl.FLOAT_VEC3) gl.uniform3fv(u.l, x); else if (u.t === gl.FLOAT_VEC4) gl.uniform4fv(u.l, x); }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
// dita di miele della tenda: posizione, lunghezza e larghezza diverse, scendono in tempi diversi
export function dita(W, H, k, seme = 1, quanto = 1) {
  const o = [], m = W < 700, n = m ? 6 : 10, r = (i) => { const x = Math.sin((i + 1) * 127.1 * seme) * 43758.5453; return x - Math.floor(x); };
  for (let i = 0; i < 10; i++) { if (i >= n) { o.push(0, 0, 0, 1); continue; } const x = (i + 0.5 + (r(i) - 0.5) * 0.7) / n * W, w = (m ? 9 : 13) + r(i + 20) * (m ? 16 : 30), l = H * (0.10 + 0.62 * r(i + 40) ** 1.4) * quanto; o.push(x, l * Math.min(1, Math.max(0, k * 1.5 - r(i + 60) * 0.5)) ** 1.2, w, w * 3.2 + 30); }
  return o;
}
