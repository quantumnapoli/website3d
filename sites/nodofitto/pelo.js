// Pelo: un tappeto annodato disegnato nodo per nodo (WebGL2, nessuna libreria).
// Unità di misura: 1 = la distanza fra due nodi. Il tappeto sta nel piano xy, il pelo sale lungo z.
// Ogni pixel "entra" nel pelo dall'alto e scende finché tocca una fibra: per questo da vicino si vedono i nodi veri.

const PELO = 2.1;          // altezza del pelo, in nodi
const FOV = 26 * Math.PI / 180;

const COMUNI = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
uniform mat4 uPV; uniform vec3 uOcc; uniform vec2 uDim; uniform vec2 uE; uniform float uX; uniform float uR; uniform float uL; uniform float uC;
`;

const VERT = COMUNI + `
layout(location=0) in vec2 a;
uniform int uParte;               // 0 pelo, 1 rovescio, 2 bordo
out vec2 vF; out vec3 vW; out vec3 vT; out vec3 vN; out float vS; out float vZ; out float vAng;
const float T=2.75;
void main(){
  float m = 3.0;
  float s = mix(-7.0, uL+7.0, a.x);
  float c = mix(-m, uC+m, a.y);
  float alza = uParte==0 ? ${PELO.toFixed(2)} : 0.02;
  if(uParte==2){ alza = a.y<0.5?0.0:${(PELO * .92).toFixed(2)}; c = uC>0.0 ? (uDim.x>0.0? 0.0:0.0) : 0.0; }
  vec2 e=uE; vec2 q=vec2(-e.y,e.x);           // e = verso in cui si srotola, q = traverso
  float qs = s-uX; vec3 P; vec3 N; vec3 Tn; float ang=0.0;
  if(qs<=0.0 || uR<=0.01){ P=vec3(e*s,0.0); N=vec3(0.,0.,1.); Tn=vec3(e,0.0); }
  else{
    float disc = max(0.0, uR*uR - T*qs/3.14159265);
    ang = (uR - sqrt(disc))*2.0*3.14159265/T;
    float r = max(0.6, uR - T*ang/(2.0*3.14159265));
    vec2 k = vec2(sin(ang), -cos(ang));
    P = vec3(e*(uX+r*k.x), uR + r*k.y);
    N = vec3(e*(-k.x), -k.y);
    Tn = vec3(e*cos(ang), sin(ang));
  }
  vAng=ang;
  P += N*alza;
  float cc = c;
  // origine del traverso: il tappeto è centrato
  P.xy += q*(cc-uC*0.5) ;
  vec2 base = e*(s-uL*0.5) + q*(cc-uC*0.5);
  P.xy -= e*uL*0.5;
  vF = base; vS=s; vW=P; vT=Tn; vN=N; vZ=cc;
  gl_Position = uPV*vec4(P,1.0);
}`;

const FRAG = COMUNI + `
in vec2 vF; in vec3 vW; in vec3 vT; in vec3 vN; in float vS; in float vZ; in float vAng;
uniform int uParte; uniform int uPiatto;
uniform sampler2D uA, uB, uFib, uPet, uFoto;
uniform vec2 uCentro; uniform float uOnda; uniform float uGiri; uniform float uPx; uniform vec3 uLuce; uniform float uFr; uniform float uTempo; uniform float uAngolo;
out vec4 o;
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec2 h2(vec2 p){ return vec2(h1(p),h1(p+17.3)); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
vec2 orig(vec2 f){ return f+uDim*0.5*vec2(1.,1.); }
// colore del nodo con bordo netto ma senza scalettature ballerine
vec3 nodo(sampler2D t, vec2 g, float k){
  vec2 p=g-0.5; vec2 i=floor(p), f=p-i; float w=clamp(k,1.0,40.0);
  f=clamp((f-0.5)*w+0.5,0.,1.); vec2 uv=(i+0.5+f)/uDim; uv.y=1.0-uv.y;
  float l=max(0.0,-log2(max(k,1e-3)));
  return pow(textureLod(t,uv,l).rgb,vec3(2.2));
}
float quale(vec2 n){ // avanzamento del cambio di disegno per questo nodo: 0 vecchio, 1 nuovo
  float d=distance(n,uCentro)+h1(n)*3.2+vn(n*.22)*6.0;
  return clamp((uOnda-d)/5.0,0.,1.);
}
vec2 pettine(vec2 f){ vec4 t=texture(uPet,(f+uDim*0.5)/uDim*vec2(1.,-1.)+vec2(0.,1.)); 
  vec2 c=(t.rg-0.5)*2.0; vec2 nat=vec2(.20,-.34)+(vec2(vn(f*.055),vn(f*.055+9.))-.5)*.34; return mix(nat,c*1.05,t.b); }
vec3 mostra(vec3 c){ c/=1.0+max(0.,dot(c,vec3(.3,.59,.11))-.72)*.62; c=c/(1.0+max(vec3(0.),c-.82)*.55); return pow(clamp(c,0.,1.),vec3(1./2.2)); }

void main(){
  vec2 g = vF+uDim*0.5;                         // coordinate in nodi, 0..uDim
  float k = uPx;                                // pixel per nodo
  vec2 dx=dFdx(vF), dy=dFdy(vF); float kk=1.0/max(1e-4,sqrt(max(dot(dx,dx),dot(dy,dy)))); k=min(k*1.3,kk);
  vec3 L=uLuce;
  float s=vS, c=vZ;
  // ombra del rotolo sulla parte già stesa
  float omb=1.0;
  if(uR>0.01 && s<uX){ float d=(uX-s)/uR; omb=mix(.34,1.0,smoothstep(0.1,1.9,d)); }
  if(uR>0.01 && s>uX){ omb=mix(.42,1.0,smoothstep(0.0,1.6,vW.z/uR)); if(vAng>5.6) omb*=.35; }

  // frange: i fili dell'ordito che escono dai due capi
  if(uFr>0.5 && (s<0.0 || s>uL)){
    if(uParte==2) discard;
    float t = s<0.0 ? -s : s-uL; if(t>6.6) discard;
    if(c<0.4||c>uC-0.4) discard;
    float id=floor(c/1.5); float r=h1(vec2(id,s<0.?1.:7.));
    float len=5.4+r*1.1; if(t>len) discard;
    float cx=(id+.5)*1.5 + sin(t*.75+r*6.3)*.20*t*.45 + (r-.5)*t*.22;
    float w=mix(.62,.40,smoothstep(0.,1.2,t))+ .20*smoothstep(3.6,len,t);
    float d=abs(c-cx)/w; 
    float al=1.0-smoothstep(1.0-min(.9,1.6/k),1.0+min(.9,1.6/k)*.6,d);
    if(al<.35) discard;
    float tors=.5+.5*sin((t*3.2+(c-cx)*4.0)); float ombf=sqrt(max(0.,1.-d*d*.85));
    vec3 col=vec3(.86,.82,.74)*(.45+.55*ombf)*(mix(1.,.80+.28*tors,smoothstep(2.,7.,k)))*omb;
    if(t<.9) col*=.72+.3*t;
    o=vec4(mostra(col),1.0); return;
  }
  if(s<-0.6||s>uL+0.6||c<-1.4||c>uC+1.4) { if(uParte!=0) discard; }

  vec3 V=normalize(vW-uOcc);
  vec2 e=uE,q=vec2(-e.y,e.x);
  vec3 B=vec3(q,0.);
  vec3 vt=vec3(dot(V,vT),dot(V,B),dot(V,vN));
  vec3 D=vec3(e*vt.x+q*vt.y, vt.z);             // direzione dello sguardo nel sistema del tessuto

  if(uParte==1 || uPiatto==1){                  // rovescio (o tessuto piatto): si vedono i nodi stretti dalla trama
    if(s<0.||s>uL||c<0.||c>uC) discard;
    vec2 n=floor(g); float w=quale(n); vec3 col=mix(nodo(uA,g,k),nodo(uB,g,k),step(.5,w));
    vec2 f=fract(g); float vis=smoothstep(2.2,7.,k);
    if(uPiatto==1){
      // trama battuta: ogni passata copre l'ordito a puntini alterni
      vec2 gg=g*vec2(1.,2.0); float riga=floor(gg.y); vec2 ff=vec2(fract(gg.x*1.0+.5*mod(riga,2.)),fract(gg.y));
      float bx=sin(ff.x*3.14159), by=sin(ff.y*3.14159);
      float b=pow(bx,.45)*pow(by,.55); float tw=.5+.5*sin((ff.x*1.6+ff.y*.9)*9.0+h1(vec2(floor(gg.x),riga))*4.);
      col*=mix(.80,(.34+.72*b)*(.90+.16*tw)*(.92+.16*h1(vec2(floor(g.x/9.),riga))),vis);
      float fo=texture(uFoto,g/26.).r-.5; col*=1.0+fo*.5*(1.-vis*.6);
    } else {
      float bx=sin(f.x*6.28318); bx=pow(abs(bx),.6); float by=pow(sin(f.y*3.14159),.55);
      float b=bx*by; col=mix(col,vec3(dot(col,vec3(.33))),.10)*1.02;
      col*=mix(.80,.36+.70*b,vis); col+=vec3(.05)*(1.-b)*vis;
      float fo=texture(uFoto,g/26.).r-.5; col*=1.0+fo*.35;
    }
    vec3 n3 = uPiatto==1 ? vN : -vN; float lam=max(0.,dot(n3,L)); 
    col*= (.30+.86*lam)*omb*(uPiatto==1?1.22:1.08);
    float bordo=min(min(c,uC-c),2.)/2.; col*=mix(.72,1.,smoothstep(0.,.5,bordo));
    o=vec4(mostra(col),1.0); return;
  }
  if(uParte==2){ vec3 col=mix(nodo(uA,clamp(g,vec2(.5),uDim-.5),k),nodo(uB,clamp(g,vec2(.5),uDim-.5),k),step(.5,quale(floor(g)))); o=vec4(mostra(col*.42*omb),1.); return; }

  // ---- pelo ----
  vec2 pt=pettine(vF);
  float vicino=smoothstep(4.0,13.0,k);
  vec3 col=vec3(0.); float al=0.;
  vec2 lisca=pt+ (h2(floor(vF*.5))-.5)*.12;
  float luceP=dot(normalize(vec3(-pt*1.5,1.)),L);
  float verso=dot(pt,normalize(L.xy));
  if(vicino<1.0){
    vec2 gg=g; float ruv=.55*(1.-smoothstep(6.,14.,k));
    gg+=(vec2(vn(g*1.7),vn(g*1.7+31.))-.5)*ruv*1.5;
    bool fuori=(gg.x<0.||gg.y<0.||gg.x>uDim.x||gg.y>uDim.y);
    vec2 n=floor(gg); float w=quale(n);
    vec3 a=nodo(uA,gg,k), b=nodo(uB,gg,k);
    float cr=abs(w*2.-1.);
    vec3 cc=mix(a,b,step(.5,w))*mix(.45,1.,cr);
    vec2 pf=texture(uFoto,g/27.+pt*.12).rg-.5; vec2 pf2=texture(uFoto,g.yx/61.+.37).rg-.5;
    vec2 f=fract(gg)-.5; float sol=1.-smoothstep(.30,.56,length(f));
    float gr=smoothstep(2.6,6.,k);
    float lum=1.0+pf.x*mix(.62,1.05,gr)+pf2.x*.42; lum*=mix(1.,.70+.40*sol,gr);
    lum*=.90+.20*vn(g*.045+3.)+.05;
    lum*=1.0-verso*.74; lum*=.62+.46*luceP;
    float al1=fuori?0.:1.;
    col=(cc*lum*.86+vec3(.012)*lum)*omb; al=al1;
    if(vicino<=0.0){ if(fuori) discard; }
  }
  if(vicino>0.0){
    float passi = k>26. ? 46. : 22.;
    float dz=-min(D.z,-.22); vec2 dir=D.xy/dz*${PELO.toFixed(2)};
    float dith=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    float lod=log2(max(.5,256./k))-.7;
    float hit=-1.; vec2 rp=vec2(0.); vec4 fb=vec4(0.); vec2 nn=vec2(0.); float w=0.; float top=1.;
    vec3 cb=vec3(0.);
    for(float i=0.;i<passi;i++){
      float h=1.0-(i+dith*.6+.2)/passi;
      vec2 p=g+dir*(1.-h);
      vec2 disord=(vec2(vn(p*2.3+5.),vn(p*2.3+40.))-.5)*.42;
      vec2 r=p-(lisca+disord)*h*h*${(PELO * .72).toFixed(3)};
      vec2 n=floor(r);
      if(n.x<0.||n.y<0.||n.x>=uDim.x||n.y>=uDim.y) continue;
      vec4 F=textureLod(uFib,r*.25,lod);
      // le fibre di confine sconfinano nel nodo accanto
      vec2 nr=clamp(floor(r+(F.ba-.5)*.46),vec2(0.),uDim-1.);
      float ww=quale(nr); float cresce = ww<.5 ? 1.-ww*2. : ww*2.-1.; cresce=cresce*cresce*(3.-2.*cresce);
      ivec2 tq=ivec2(int(nr.x),int(uDim.y-1.-nr.y)); cresce*= ww<.5 ? texelFetch(uA,tq,0).a : texelFetch(uB,tq,0).a;
      vec2 l=r-(nr+.5); l*=1.0+.10*sin(nr.yx*7.);
      float ciuffo=1.-smoothstep(.36,.80,length(l)*mix(1.7,1.,cresce));
      float hf=mix(.54+.46*ciuffo,.32+.68*ciuffo,smoothstep(16.,60.,k))*(.66+.20*F.g+.20*F.r)*(.965+.07*h1(nr))*(cresce);
      hf*=mix(.80,1.,smoothstep(.0,.55,F.r+ (1.-smoothstep(.5,3.,lod+2.))*.0));
      if(h<hf){ hit=h; rp=r; fb=F; nn=nr; w=ww; top=max(.05,cresce); break; }
    }
    vec3 cv; float av=1.;
    if(hit<0.){
      vec2 p=g+dir;
      if(p.x<0.||p.y<0.||p.x>uDim.x||p.y>uDim.y){ av=0.; cv=vec3(0.); }
      else { // fondo: ordito e trama di cotone, visibili quando il nodo è aperto
        vec2 f=vec2(fract(p.x*2.),fract(p.y*2.)); vec2 id=floor(p*2.);
        float su=mod(id.x+id.y,2.); float fx=sin(f.x*3.14159), fy=sin(f.y*3.14159);
        float b= su<.5 ? pow(fx,.6)*(.55+.45*fy) : pow(fy,.6)*(.55+.45*fx);
        float tw=.5+.5*sin((su<.5? p.y*2.+f.x*.5 : p.x*2.+f.y*.5)*19.);
        vec2 nr=floor(p); float ww=quale(nr); float ap=1.-abs(ww*2.-1.); ap=max(ap,1.-texelFetch(uA,ivec2(int(nr.x),int(uDim.y-1.-nr.y)),0).a);
        cv=vec3(.80,.73,.60)*(.20+.95*b)*(.80+.25*tw)*mix(.20,1.0,ap);
      }
    } else {
      cb = w<.5 ? texelFetch(uA,ivec2(int(nn.x),int(uDim.y-1.-nn.y)),0).rgb : texelFetch(uB,ivec2(int(nn.x),int(uDim.y-1.-nn.y)),0).rgb;
      cb=pow(cb,vec3(2.2));
      float hr=clamp(hit/top,0.,1.);
      vec3 Tf=normalize(vec3((lisca+(fb.ba-.5)*1.3)*2.*hit,1.1));
      float tl=dot(Tf,L); float dif=sqrt(max(0.,1.-tl*tl));
      vec3 H=normalize(L-V); float th=dot(Tf,H); float sp=pow(sqrt(max(0.,1.-th*th)),22.);
      float ao=mix(.10,1.10,smoothstep(.12,.98,hr*(.86+.14*fb.r)));
      float punta=smoothstep(.70,.98,hr);
      cv=cb*(.60+.62*dif+.42*max(0.,luceP)*punta)*.86*ao*(.60+.46*fb.g)*(.90+.20*fb.b);
      cv=mix(cv,vec3(dot(cv,vec3(.3,.55,.15))),.06+.10*fb.a);
      cv*=1.0-verso*.42;
      cv+=(cb*.5+.05)*sp*.20*hr;
      cv*=.95+.12*h1(nn+3.);
      cv+=cb*cb*.18*(1.-hr);                    // la lana lascia passare un po' di luce
    }
    cv*=omb;
    col=mix(col,cv,al<.5?1.:vicino); al=mix(al,av,vicino);
    if(al<.5) discard;
  }
  o=vec4(mostra(col),1.0);
}`;

const VPAV = COMUNI + `layout(location=0) in vec2 a; out vec3 vW; void main(){ vec2 p=(a-.5)*3600.; vW=vec3(p,-0.05); gl_Position=uPV*vec4(vW,1.); }`;
const FPAV = COMUNI + `in vec3 vW; uniform vec3 uPav; uniform float uPx; uniform vec2 uRis; uniform sampler2D uFoto; uniform vec3 uLuce; out vec4 o;
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float sd(vec2 p, vec2 b){ vec2 d=abs(p)-b; return length(max(d,0.))+min(max(d.x,d.y),0.); }
void main(){
  vec2 e=uE; vec2 q=vec2(-e.y,e.x); vec2 p=vW.xy; float s=dot(p,e)+uL*.5, c=dot(p,q);
  vec3 col=pow(uPav,vec3(2.2));
  float fine=min(uX,uL);
  vec2 sc=vec2(s-fine*.5+.6*dot(uLuce.xy,e)*2.2, c+dot(uLuce.xy,q)*2.2);
  float d=sd(sc,vec2(fine*.5,uC*.5));
  float om=1.-smoothstep(-2.,7.,d); float contatto=1.-smoothstep(-1.,1.8,d);
  float k=1.-.30*om; k*=1.-.35*contatto;
  if(uR>.01 && uX<uL){
    vec2 z=vec2(s-(uX+uR*.55),c+dot(uLuce.xy,q)*uR*.9);
    float a=sd(z,vec2(uR*.55,uC*.5)); k*=1.-.52*(1.-smoothstep(-uR*.2,uR*2.1,a)); k*=1.-.45*(1.-smoothstep(-uR*.2,uR*.35,a));
  }
  vec2 uv=gl_FragCoord.xy/uRis; 
  float l=1.04-.16*distance(uv,vec2(.35,.75));
  l+= (texture(uFoto,p/150.).r-.5)*.035;
  col*=k*l; col=pow(clamp(col,0.,1.),vec3(1./2.2)); o=vec4(col+(h1(gl_FragCoord.xy)-.5)/255.,1.);
}`;

function programma(gl, v, f) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
    const o = gl.createShader(t); gl.shaderSource(o, s.trim()); gl.compileShader(o); gl.attachShader(p, o);
    p['e' + t] = o;
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error([p['e' + gl.VERTEX_SHADER], p['e' + gl.FRAGMENT_SHADER]].map((o) => gl.getShaderInfoLog(o)).join('\n') + gl.getProgramInfoLog(p));
  }
  const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a); }
  return { p, u };
}

// Sezione delle fibre viste dall'alto: 4×4 nodi, ripetibile. R profilo, G altezza, B/A scarto casuale.
function fibre() {
  const N = 1024, C = 92, d = new Uint8Array(N * N * 4), px = [], rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  for (let i = 0; i < C * C; i++) px.push([rnd(), rnd(), rnd(), rnd(), rnd()]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const gx = x / N * C, gy = y / N * C, ix = Math.floor(gx), iy = Math.floor(gy); let m = 9, best = null;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
      const c = px[((iy + j + C) % C) * C + (ix + i + C) % C]; const ax = ix + i + c[0] - gx, ay = iy + j + c[1] - gy, q = ax * ax + ay * ay;
      if (q < m) { m = q; best = c; }
    }
    const o = (y * N + x) * 4; d[o] = Math.max(0, 1 - m * 1.9) * 255; d[o + 1] = best[2] * 255; d[o + 2] = best[3] * 255; d[o + 3] = best[4] * 255;
  }
  return { N, d };
}

const mul = (a, b) => { const r = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; r[i * 4 + j] = s; } return r; };
const nrm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export class Pelo {
  constructor(tela, { w, h, foto, asse = 'x', conserva = false, alfa = false }) {
    this.tela = tela; this.w = w; this.h = h; this.asse = asse; this.alfa = alfa;
    const gl = this.gl = tela.getContext('webgl2', { antialias: true, alpha: alfa, preserveDrawingBuffer: conserva, powerPreference: 'high-performance' });
    if (!gl) throw new Error('webgl2');
    this.t = programma(gl, VERT, FRAG); this.pv = programma(gl, VPAV, FPAV);
    const n = 700, v = []; for (let i = 0; i <= n; i++) v.push(i / n, 0, i / n, 1);
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); this.nv = v.length / 2;
    this.vq = gl.createVertexArray(); gl.bindVertexArray(this.vq);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.tx = {};
    const f = fibre(); this.tx.fib = this.#tex(5); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, f.N, f.N, 0, gl.RGBA, gl.UNSIGNED_BYTE, f.d); this.#mip(true);
    this.tx.foto = this.#tex(5); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, foto); this.#mip(true);
    this.tx.a = this.#tex(5); this.tx.b = this.#tex(5); this.tx.c = this.#tex(5); this.coppia = ['a', 'b'];
    this.tx.pet = this.#tex(5); this.rifaiPettine();
    this.sporco = false;
    this.s = { x: 0, y: 0, k: 4, tilt: .35, giro: 0, steso: 1e4, onda: 0, cx: 0, cy: 0, pav: [1, .78, .1], piatto: false, frange: true, pavimento: true };
  }
  // mappa del pettine: direzione (r,g) e quanto è stato pettinato (b)
  rifaiPettine() {
    const gl = this.gl; this.pw = Math.min(512, Math.ceil(this.w)); this.ph = Math.min(512, Math.ceil(this.h));
    this.pet = new Uint8Array(this.pw * this.ph * 4).fill(128); for (let i = 2; i < this.pet.length; i += 4) this.pet[i] = 0;
    gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, this.tx.pet); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.pw, this.ph, 0, gl.RGBA, gl.UNSIGNED_BYTE, this.pet); this.#mip(false);
  }
  #tex(u) { const gl = this.gl, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); return t; }
  #mip(rip) {
    const gl = this.gl; gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const m = rip ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, m); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, m);
    const x = gl.getExtension('EXT_texture_filter_anisotropic'); if (x && rip) gl.texParameterf(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  }
  disegno(quale, tela) {
    const gl = this.gl; gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, this.tx[quale]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tela); this.#mip(false);
  }
  // disegno da numeri (r,g,b,altezza del nodo): serve al telaio, dove i nodi crescono uno per uno
  dati(quale, w, h, d) { const gl = this.gl; gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, this.tx[quale]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); this.#mip(false); }
  misura(w, h, dpr) { this.lw = w; this.lh = h; this.dpr = dpr; const W = Math.round(w * dpr), H = Math.round(h * dpr); if (this.tela.width !== W || this.tela.height !== H) { this.tela.width = W; this.tela.height = H; } }
  // passa il pettine nel punto (x,y) del tappeto, verso (dx,dy)
  pettina(x, y, dx, dy, raggio, forza = .5) {
    const l = Math.hypot(dx, dy); if (l < 1e-4) return; dx /= l; dy /= l;
    const kx = this.pw / this.w, ky = this.ph / this.h, cx = (x + this.w / 2) * kx, cy = (this.h / 2 - y) * ky, r = raggio * kx;
    const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(this.pw - 1, Math.ceil(cx + r)), y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(this.ph - 1, Math.ceil(cy + r));
    const p = this.pet;
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const d = Math.hypot(i - cx, j - cy) / r; if (d >= 1) continue; const f = forza * Math.min(1, (1 - d) * 2.4), o = (j * this.pw + i) * 4;
      p[o] += (128 + dx * 118 - p[o]) * f; p[o + 1] += (128 + dy * 118 - p[o + 1]) * f; p[o + 2] += (255 - p[o + 2]) * f;
    }
    this.sporco = true;
  }
  spettina() { for (let i = 0; i < this.pet.length; i += 4) { this.pet[i] = this.pet[i + 1] = 128; this.pet[i + 2] = 0; } this.sporco = true; }
  camera() {
    const s = this.s, dist = this.lh / 2 / Math.tan(FOV / 2) / s.k, st = Math.sin(s.tilt), ct = Math.cos(s.tilt), sg = Math.sin(s.giro), cg = Math.cos(s.giro);
    const av = [sg * st, cg * st, -ct], occ = [s.x - av[0] * dist, s.y - av[1] * dist, -av[2] * dist], su0 = [sg, cg, 0];
    const r = nrm(cr(av, su0)), u = cr(r, av), n = dist * .1, f = dist * 6 + 400, a = this.lw / this.lh, t = 1 / Math.tan(FOV / 2);
    const V = new Float32Array([r[0], u[0], -av[0], 0, r[1], u[1], -av[1], 0, r[2], u[2], -av[2], 0, -(r[0] * occ[0] + r[1] * occ[1] + r[2] * occ[2]), -(u[0] * occ[0] + u[1] * occ[1] + u[2] * occ[2]), av[0] * occ[0] + av[1] * occ[1] + av[2] * occ[2], 1]);
    const P = new Float32Array([t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]);
    this.cam = { occ, r, u, av, PV: mul(P, V), t, a }; return this.cam;
  }
  // dal punto sullo schermo (px) al punto sul tappeto
  punta(px, py) {
    const c = this.cam || this.camera(), nx = (px / this.lw * 2 - 1) * c.a / c.t, ny = (1 - py / this.lh * 2) / c.t;
    const d = [0, 1, 2].map((i) => c.av[i] + c.r[i] * nx + c.u[i] * ny), k = (PELO - c.occ[2]) / d[2]; return [c.occ[0] + d[0] * k, c.occ[1] + d[1] * k];
  }
  // dal tappeto allo schermo
  schermo(x, y, z = 0) { const m = (this.cam || this.camera()).PV, w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [(((m[0] * x + m[4] * y + m[8] * z + m[12]) / w) + 1) / 2 * this.lw, (1 - ((m[1] * x + m[5] * y + m[9] * z + m[13]) / w)) / 2 * this.lh]; }
  raggio() { const L = this.asse === 'x' ? this.w : this.h, r = L - Math.max(0, this.s.steso); return r <= 0 ? 0 : Math.sqrt(9 + r * 2.75 / Math.PI); }
  disegna() {
    const gl = this.gl, s = this.s, c = this.camera(), oriz = this.asse === 'x', L = oriz ? this.w : this.h, C = oriz ? this.h : this.w;
    const e = oriz ? [1, 0] : [0, -1], R = this.raggio(), luce = nrm([-.46, .62, .74]);
    if (this.sporco) { gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, this.tx.pet); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.pw, this.ph, gl.RGBA, gl.UNSIGNED_BYTE, this.pet); gl.generateMipmap(gl.TEXTURE_2D); this.sporco = false; }
    gl.viewport(0, 0, this.tela.width, this.tela.height);
    this.alfa ? gl.clearColor(0, 0, 0, 0) : gl.clearColor(...s.pav, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    [...this.coppia, 'fib', 'pet', 'foto'].forEach((n, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, this.tx[n]); });
    const comuni = (p) => {
      gl.useProgram(p.p); const u = p.u; gl.uniformMatrix4fv(u.uPV, false, c.PV); gl.uniform3fv(u.uOcc, c.occ); gl.uniform2f(u.uDim, this.w, this.h); gl.uniform2fv(u.uE, e);
      gl.uniform1f(u.uX, Math.min(L, s.steso)); gl.uniform1f(u.uR, R); gl.uniform1f(u.uL, L); gl.uniform1f(u.uC, C); gl.uniform1f(u.uPx, s.k * this.dpr); gl.uniform3fv(u.uLuce, luce); gl.uniform1i(u.uFoto, 4); return u;
    };
    gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST);
    if (s.pavimento) { const u = comuni(this.pv); gl.uniform3fv(u.uPav, s.pav); gl.uniform2f(u.uRis, this.tela.width, this.tela.height); gl.bindVertexArray(this.vq); gl.depthMask(false); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(true); }
    const u = comuni(this.t); gl.uniform1i(u.uA, 0); gl.uniform1i(u.uB, 1); gl.uniform1i(u.uFib, 2); gl.uniform1i(u.uPet, 3);
    gl.uniform2f(u.uCentro, s.cx + this.w / 2, s.cy + this.h / 2); gl.uniform1f(u.uOnda, s.onda); gl.uniform1i(u.uPiatto, s.piatto ? 1 : 0); gl.uniform1f(u.uFr, s.frange ? 1 : 0);
    gl.bindVertexArray(this.vao); gl.enable(gl.CULL_FACE);
    const facce = [gl.FRONT, gl.BACK];
    gl.uniform1i(u.uParte, 1); gl.cullFace(facce[1]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, this.nv);
    gl.uniform1i(u.uParte, 0); gl.cullFace(facce[0]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, this.nv);
  }
}
