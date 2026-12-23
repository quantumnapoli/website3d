// Vapore di Fontescura: simulazione di fluido (WebGL2) più composizione dei due video, giorno e notte.
// Coordinate di schermo e di simulazione: x 0..1 da sinistra, y 0..1 dall'alto. Velocità in altezze di schermo al secondo.

const VERT = `#version 300 es
layout(location=0) in vec2 a; out vec2 v;
void main(){ v = a*.5+.5; gl_Position = vec4(a,0.,1.); }`;

const TESTA = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform vec2 px; uniform float asp;`;

// ---------- passi della simulazione ----------
const S_AVV = `${TESTA} uniform sampler2D uV,uD,uNoise; uniform float dt,t; uniform vec4 mano[2]; uniform vec4 forza[2];
void main(){
  vec2 vel = texture(uV,v).xy;
  vec2 p = v - vec2(vel.x/asp, vel.y)*dt;
  vec2 w = texture(uV,p).xy * exp(-dt*1.1);
  float den = texture(uD,v).r;
  w.y -= den*.10*dt;                                   // il caldo sale
  vec2 q = vec2(v.x*asp,v.y);
  vec4 n = texture(uNoise,q*.55+vec2(.013,.05)*t), n2 = texture(uNoise,q*1.3+vec2(-.03,.08)*t);
  w += (vec2(n.r+n2.g,n.g+n2.b)-1.)*.15*dt;            // aria mossa
  for(int i=0;i<2;i++){
    vec2 d = (v-mano[i].xy)*vec2(asp,1.); float g = exp(-dot(d,d)/(mano[i].z*mano[i].z));
    w = mix(w, forza[i].xy, g*forza[i].z);
    w += normalize(d+1e-5)*g*forza[i].w*dt;            // la mano sposta il vapore di lato
  }
  vec2 b = smoothstep(vec2(0.),vec2(.02),v)*smoothstep(vec2(0.),vec2(.02),1.-v);
  o = vec4(clamp(w,-2.5,2.5)*b.x*b.y,0.,1.);
}`;
const S_ROT = `${TESTA} uniform sampler2D uV; void main(){
  float l=texture(uV,v-vec2(px.x,0)).y, r=texture(uV,v+vec2(px.x,0)).y, a=texture(uV,v-vec2(0,px.y)).x, b=texture(uV,v+vec2(0,px.y)).x;
  o=vec4(r-l-b+a,0,0,1); }`;
const S_VOR = `${TESTA} uniform sampler2D uV,uR; uniform float dt; void main(){
  float l=abs(texture(uR,v-vec2(px.x,0)).r), r=abs(texture(uR,v+vec2(px.x,0)).r), a=abs(texture(uR,v-vec2(0,px.y)).r), b=abs(texture(uR,v+vec2(0,px.y)).r), c=texture(uR,v).r;
  vec2 f=vec2(b-a,l-r); f=f/(length(f)+1e-4)*c*vec2(1.,1.);
  o=vec4(texture(uV,v).xy+f*1.5*dt,0,1); }`;
const S_DIV = `${TESTA} uniform sampler2D uV; void main(){
  float l=texture(uV,v-vec2(px.x,0)).x, r=texture(uV,v+vec2(px.x,0)).x, a=texture(uV,v-vec2(0,px.y)).y, b=texture(uV,v+vec2(0,px.y)).y;
  o=vec4(.5*(r-l+b-a),0,0,1); }`;
const S_PRE = `${TESTA} uniform sampler2D uP,uDiv; void main(){
  float l=texture(uP,v-vec2(px.x,0)).r, r=texture(uP,v+vec2(px.x,0)).r, a=texture(uP,v-vec2(0,px.y)).r, b=texture(uP,v+vec2(0,px.y)).r;
  o=vec4((l+r+a+b-texture(uDiv,v).r)*.25,0,0,1); }`;
const S_GRA = `${TESTA} uniform sampler2D uP,uV; void main(){
  float l=texture(uP,v-vec2(px.x,0)).r, r=texture(uP,v+vec2(px.x,0)).r, a=texture(uP,v-vec2(0,px.y)).r, b=texture(uP,v+vec2(0,px.y)).r;
  o=vec4(texture(uV,v).xy-.5*vec2(r-l,b-a),0,1); }`;
// r = vapore, g = apertura fatta con la mano, ba = quanto l'aria ha trascinato la grana del vapore
const S_TIN = `${TESTA} uniform sampler2D uV,uD,uNoise; uniform float dt,t,dens,inverti,chiudi; uniform vec4 mano[2]; uniform vec4 forza[2];
void main(){
  vec2 vel = texture(uV,v).xy; vec2 passo = vel*dt;
  vec4 d = texture(uD, v-vec2(passo.x/asp,passo.y));
  vec2 pv = v-vec2(passo.x/asp,passo.y);
  vec4 in4 = .25*(texture(uD,pv+vec2(px.x*1.5,0.))+texture(uD,pv-vec2(px.x*1.5,0.))+texture(uD,pv+vec2(0.,px.y*1.5))+texture(uD,pv-vec2(0.,px.y*1.5)));
  d.ba = mix(d.ba,in4.ba,.55); d.rg = mix(d.rg,in4.rg,vec2(.22,.24));   // il vapore si diffonde, non si stira
  d.ba = (d.ba - passo)*exp(-dt*1.3);
  vec2 q = vec2(v.x*asp,v.y)+d.ba;
  float n = texture(uNoise,q*.4+vec2(-.01,.035)*t).r;
  float alto = smoothstep(.20,.80,v.y);
  float meta = dens*(.07+1.05*alto)*(.35+1.1*n);
  d.r += (meta-d.r)*(1.-exp(-dt*.42));
  d.g = max(0., d.g*exp(-dt*.045*chiudi) - dt*.05*chiudi);
  for(int i=0;i<2;i++){
    vec2 a = mano[i].xy*vec2(asp,1.), pp = v*vec2(asp,1.);
    vec2 b = a - forza[i].xy*dt; vec2 ab = a-b; float h = clamp(dot(pp-b,ab)/(dot(ab,ab)+1e-6),0.,1.);
    float dd = length(pp-b-ab*h)/mano[i].z;
    float g = exp(-dd*dd*1.1);
    d.g = min(1.12, d.g + g*mano[i].w*dt);
    d.r *= 1.-g*clamp(mano[i].w*dt*.8,0.,.9);
    d.r += exp(-pow((dd-1.75)*1.9,2.))*mano[i].w*dt*.16;   // il vapore spostato si ammassa ai bordi
  }
  if(inverti>.5) d.g = max(0., 1.08-d.g);
  o = d;
}`;

// ---------- composizione ----------
const COMP = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform sampler2D uG0,uG1,uN0,uN1,uD,uNoise;
uniform float uGm,uNm,T,uNotte,uCopri,uCaldo,uDens,uNeve,uVA,uFinA,uMano,uLegno,uForza2,uNebbia;
uniform vec4 uRg,uRn,uFin,uTesto,uTesto2,uGoc[3],uGocR[3]; uniform float uGocK[3];
uniform vec3 uCov,uBloCol; uniform vec2 uBlo,uRes;
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec3 giorno(vec2 u){ vec3 c=mix(texture(uG0,u).rgb,texture(uG1,u).rgb,uGm);
  float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.18); c=mix(c,c*c*(3.-2.*c),.35); return c*vec3(.97,1.05,1.13)*1.03; }
vec3 notte(vec2 u){ vec3 c=mix(texture(uN0,u).rgb,texture(uN1,u).rgb,uNm);
  float l=dot(c,vec3(.3,.59,.11)); float cielo=smoothstep(.40,.16,u.y)*(1.-smoothstep(.05,.14,l));
  c+=vec3(.012,.035,.055)*smoothstep(.62,.0,u.y)*(1.-smoothstep(.1,.3,l));
  vec2 g=u*vec2(uVA,1.);
  for(int k=0;k<2;k++){ float sc=k==0?46.:27.; vec2 q=g*sc, id=floor(q), f=fract(q)-.5; float r=h1(id+float(k)*17.3);
    if(r>.74){ vec2 off=(vec2(h1(id+3.1),h1(id+7.7))-.5)*.7; float d=length(f-off);
      float s=k==0?.055+.045*h1(id+1.7):.045+.05*h1(id+9.1); float tw=.62+.38*sin(T*(.6+2.*h1(id+5.))+r*60.);
      c+=mix(vec3(.75,.88,1.),vec3(1.,.9,.74),h1(id+2.))*smoothstep(s,s*.15,d)*tw*(.35+.65*h1(id+11.))*cielo; } }
  return c; }
vec3 caldo(vec3 c){ float l=dot(c,vec3(.36,.46,.18)); vec3 a=vec3(1.18,.74,.40)*pow(l,.82)*1.06; return mix(c*vec3(1.1,.8,.6),a,.86); }
// parete e panca di legno della sauna, illuminate di taglio
vec3 legno(vec2 p,float asp){
  float luceX=exp(-pow((p.x-asp*.66)/(asp*.34),2.)), y=p.y, sc=9.; bool panca=y>.80; if(panca){ y=.80+(y-.80)*1.9; sc=5.; }
  float id=floor(y*sc), f=fract(y*sc), h=h1(vec2(id,3.7)); float xx=p.x+h*5.;
  float gio=step(.5,h)*smoothstep(.0025,.0,abs(fract(xx*.42)-.5)/.42);
  float a=texture(uNoise,vec2(xx*.22,y*2.6+h*3.)).r, b=texture(uNoise,vec2(xx*.55,y*11.+h)).g, c=texture(uNoise,vec2(xx*1.6,y*38.)).b;
  float ven=.5+.5*sin((f*5.+a*13.+h*6.)*2.4);
  float t=clamp(.16+a*.34+b*.24+ven*.16+(h-.5)*.22,0.,1.);
  vec3 col=mix(vec3(.30,.145,.060),vec3(.80,.50,.27),t)*(.86+.22*c);
  float fuga=smoothstep(.0,.035,f)*smoothstep(1.,.955,f); col*=mix(.10,1.,fuga)*(1.-.75*gio);
  col*=1.+.35*smoothstep(.10,.035,f)*fuga;
  float l=.13+1.05*luceX*(panca?.80:1.)*exp(-pow((p.y-(panca?.80:.70))/(panca?.17:.36),2.))+.10*luceX;
  if(!panca) l*=1.-.5*smoothstep(.035,.0,.80-p.y); else l*=1.+.6*smoothstep(.02,.0,p.y-.80);
  return col*l*vec3(1.22,.92,.66)*1.25; }
vec2 dentro(vec4 r,vec2 s){ return clamp(r.xy+s*r.zw,.001,.999); }
void main(){
  vec2 s=vec2(v.x,1.-v.y), P=s*uRes; float asp=uRes.x/uRes.y; vec2 p=vec2(s.x*asp,s.y);
  vec4 d=texture(uD,s); vec2 q=p+d.ba;
  // grana del vapore: rumore che si piega su se stesso e segue l'aria
  float w1=texture(uNoise,q*.21+vec2(.004,.012)*T).r, w2=texture(uNoise,q*.25+vec2(.41,.17)+vec2(-.006,.010)*T).g;
  vec2 r=q+(vec2(w1,w2)-.5)*.34;
  vec2 r1=r*vec2(.40,.46)+vec2(-.006,.022)*T, r2=r*vec2(1.0,1.12)+vec2(.010,.046)*T, r3=r*2.6+vec2(-.02,.10)*T;
  float a=texture(uNoise,r1).r, b=texture(uNoise,r2).g, c3=texture(uNoise,r3).b;
  float n=clamp((a*.60+b*.29+c3*.11-.5)*1.7+.5,0.,1.);
  float fine=clamp((b*.52+c3*.48-.5)*2.1+.5,0.,1.);
  vec2 L=vec2(-.030,-.034); float ns=clamp((texture(uNoise,r1+L*.46).r*.62+texture(uNoise,r2+L).g*.38-.5)*1.75+.5,0.,1.);
  float luce=clamp(.52+(n-ns)*1.5,0.,1.);

  // l'apertura si legge sfocata su un anello largo: i bordi restano di vapore, mai un taglio netto
  float gb=0.; for(int k=0;k<8;k++){ float aa=float(k)*.785398+n*2.; vec2 dd=vec2(cos(aa)/asp,sin(aa))*(k%2==0?.034:.072); gb+=texture(uD,s+dd).g; }
  float g=(d.g*.22+gb*.0975)*uMano;
  float orlo=smoothstep(.0,.30,g)*(1.-smoothstep(.82,1.06,g));
  float m=smoothstep(.06,.98, g+((n-.5)*.62+(fine-.5)*.42)*orlo);
  float mostra=mix(uNotte,1.-uNotte,m);
  // la scena si vede leggermente rifratta dall'aria calda
  vec2 tr=(vec2(b,c3)-.5)*.0035*(1.-uCaldo);
  vec2 ug=dentro(uRg,s+tr), un=dentro(uRn,s+tr);
  vec3 col=vec3(0.);
  if(mostra<.999) col+=giorno(ug)*(1.-mostra);
  if(mostra>.001) col+=notte(un)*mostra;
  if(uCaldo>.001) col=mix(col,caldo(col),uCaldo);

  if(uLegno>.001) col=mix(col,legno(p+tr*1.5,asp),uLegno);

  // dove sta il testo: lì il vapore si dirada e la scena si scurisce
  vec2 tc=(uTesto.xy+uTesto.zw)*.5, th=(uTesto.zw-uTesto.xy)*.5; vec2 e=max(abs(P-tc)-th,0.);
  float kT=asp<1.?70.:15., le=length(e)/uRes.y, om=exp(-le*le*kT); om*=1.-.8*m*smoothstep(.04,.20,le)*smoothstep(.40,.95,mostra);
  vec2 e2=max(abs(P-(uTesto2.xy+uTesto2.zw)*.5)-(uTesto2.zw-uTesto2.xy)*.5,0.); le=length(e2)/uRes.y; om=max(om,exp(-le*le*48.)*uForza2);

  // vapore
  float bordo=4.*m*(1.-m), alone=smoothstep(.02,.34,g)*(1.-m);
  float sp=d.r*(.04+1.15*n*n)*(1.-.62*m) + bordo*(.30+1.3*fine*n+.8*n) + alone*(.15+1.3*n*fine) + m*pow(fine*n,2.)*1.1;
  sp+=uNebbia*(.35+1.3*n);
  float f=(1.-exp(-sp*1.45))*(1.-.66*exp(-length(e)*length(e)/(uRes.y*uRes.y)*kT)*(1.-uLegno));
  vec3 vg=mix(vec3(.60,.69,.79),vec3(1.,.992,.972),smoothstep(.15,.85,luce*.75+n*.35));
  float pozza=exp(-pow((un.y-.66)/.17,2.));
  vec3 vn=mix(mix(vec3(.045,.10,.135),vec3(.16,.26,.31),luce), mix(vec3(.10,.50,.55),vec3(.55,.93,.94),luce), pozza*.75);
  vec3 vc=mix(vec3(.30,.17,.09),vec3(.86,.60,.38),luce*.8+n*.15);
  vec3 vap=mix(vg,vn,smoothstep(.45,1.,mostra)); vap=mix(vap,vc,uCaldo);
  col=mix(col,vap,f*mix(.94,.80,mostra));

  // neve al sole, su tre piani: dove si apre la notte diventano stelle
  if(uNeve>.01){ float gi=(1.-mostra)*uNeve;
    if(gi>.01) for(int k=0;k<3;k++){ float fk=float(k), sc=5.5+fk*5.; vec2 z=(p+d.ba*(.9-fk*.2))*sc+vec2(T*(.16-fk*.03)+sin(T*.3+fk)*.2,-T*(.26-fk*.03)*1.0);
      vec2 id=floor(z), ff=fract(z)-.5; float rr=h1(id+fk*31.);
      if(rr>.66){ vec2 of=(vec2(h1(id+1.3),h1(id+8.1))-.5)*.62; float R=k==0?.052+.05*h1(id+4.):.036+.04*h1(id+4.);
        float dd=length(ff-of); float bl=k==0?.25:.5; float lu=.5+.5*sin(T*1.7+rr*50.);
        col+=vec3(1.,.985,.95)*smoothstep(R,R*bl*.6,dd)*gi*(k==0?.22:.55)*(.35+.65*lu)*smoothstep(.95,.5,s.y); } } }

  // ombra morbida solo dietro al testo
  col=mix(col,col*mix(vec3(.20,.29,.40),vec3(.30,.24,.20),uCaldo),om*.84);

  // gocce sospese: ognuna rifrange un posto delle terme
  for(int i=0;i<3;i++){ vec4 G=uGoc[i]; if(G.w<.01) continue;
    vec2 k=(P-G.xy)/G.z; float an=atan(k.y,k.x); float R=1.+.022*sin(an*2.+T*.9+float(i)*2.)+.016*sin(an*3.-T*.7+float(i));
    float l=length(k)/R; float sh=smoothstep(1.5,.7,length(k-vec2(.10,.22)));
    col*=1.-.20*sh*G.w*step(1.,l);
    if(l<1.02){ float z=sqrt(max(0.,1.-l*l)); vec2 u=uGocR[i].xy-k*uGocR[i].zw*(.42+.58*l*l*l);   // immagine capovolta, come in una goccia vera
      u=clamp(u,.002,.998); vec3 cc=uGocK[i]<.5?giorno(u):notte(u); if(uGocK[i]>1.5) cc=caldo(cc)*1.12;
      vec3 amb=vec3(.62,.74,.86);
      cc=mix(cc,amb,pow(l,7.)*.55); cc*=1.-.55*smoothstep(.70,.97,l)*smoothstep(.35,-.9,k.y);
      cc+=vec3(.9,.97,1.)*smoothstep(.55,1.,l)*smoothstep(.2,.95,k.y)*.42*(1.-smoothstep(.95,1.,l));
      vec2 hl=k-vec2(-.40,-.50); hl=mat2(.77,.64,-.64,.77)*hl; cc+=vec3(1.)*smoothstep(1.,.35,length(hl/vec2(.20,.095)))*.92;
      cc+=vec3(1.)*smoothstep(1.,.1,length((k-vec2(-.60,-.16))/vec2(.045,.06)))*.6;
      col=mix(col,cc,smoothstep(1.02,.985,l)*G.w); } }

  // vapore che copre tutto tra una scena e l'altra
  float cv=smoothstep(0.,.55,uCopri*1.55-n);
  col=mix(col,uCov*(.90+.16*luce),cv);

  col*=mix(vec3(1.),vec3(.42,.50,.60),smoothstep(.17,.0,s.y)*.85);   // sotto al menu

  // banco di vapore su cui poggiano i capitoli chiari
  float yy=(P.y-uBlo.x)/uRes.y, y2=(uBlo.y-P.y)/uRes.y;
  if(yy>-.4&&y2>-.4){ float ond=(n-.5)*.34;
    float bl=smoothstep(-.10,.17,yy+ond)*smoothstep(-.10,.17,y2+ond);
    vec3 bc=uBloCol*(1.+(luce-.5)*.10+(n-.5)*.045);
    if(uFinA>.01){ float el=length((P-uFin.xy)/uFin.zw); float fi=1.-smoothstep(.66,1.02,el+(n-.5)*.62);
      fi=max(fi,m*(1.-smoothstep(1.0,1.22,el))); bl*=1.-fi*uFinA; }
    col=mix(col,bc,bl); }
  col+=(h1(P+fract(T))-.5)/200.;
  o=vec4(col,1.);
}`;

const RID = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform vec4 c; void main(){ o=c; }`;

function rumore(N = 256) {
  // rumore a ottave ripetibile, tre canali indipendenti normalizzati 0..1
  const out = new Float32Array(N * N * 4);
  for (let ch = 0; ch < 3; ch++) {
    const acc = new Float32Array(N * N); let amp = 1;
    for (let per = 4; per <= 128; per *= 2) {
      const g = new Float32Array(per * per); for (let i = 0; i < g.length; i++) g[i] = Math.random();
      const k = per / N;
      for (let y = 0; y < N; y++) {
        const fy = y * k, iy = fy | 0; let ty = fy - iy; ty = ty * ty * ty * (ty * (ty * 6 - 15) + 10); const y0 = iy * per, y1 = ((iy + 1) % per) * per;
        for (let x = 0; x < N; x++) {
          const fx = x * k, ix = fx | 0; let tx = fx - ix; tx = tx * tx * tx * (tx * (tx * 6 - 15) + 10); const x1 = (ix + 1) % per;
          const p = g[y0 + ix] + (g[y0 + x1] - g[y0 + ix]) * tx, q = g[y1 + ix] + (g[y1 + x1] - g[y1 + ix]) * tx;
          acc[y * N + x] += (p + (q - p) * ty) * amp;
        }
      }
      amp *= 0.52;
    }
    let lo = 1e9, hi = -1e9; for (const v of acc) { if (v < lo) lo = v; if (v > hi) hi = v; }
    for (let i = 0; i < acc.length; i++) out[i * 4 + ch] = (acc[i] - lo) / (hi - lo);
  }
  return out;
}

export function creaVapore(canvas, { mobile = false } = {}) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return null;

  const prog = (fs) => {
    const p = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  };
  const P = { avv: prog(S_AVV), rot: prog(S_ROT), vor: prog(S_VOR), div: prog(S_DIV), pre: prog(S_PRE), gra: prog(S_GRA), tin: prog(S_TIN), comp: prog(COMP), rid: prog(RID) };
  const vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const tex = (wrap, filt = gl.LINEAR) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t; };
  const buf = (w, h) => { const t = tex(gl.CLAMP_TO_EDGE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('fbo'); return { t, f, w, h }; };
  const coppia = (w, h) => { const c = { a: buf(w, h), b: buf(w, h), gira() { const x = c.a; c.a = c.b; c.b = x; } }; return c; };

  const rum = tex(gl.REPEAT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 256, 256, 0, gl.RGBA, gl.FLOAT, rumore());

  // video: due copie per ciascuno, così il giro ricomincia con una dissolvenza invisibile
  const nero = new Uint8Array([20, 34, 48, 255]);
  const film = () => { const o = { t: [tex(gl.CLAMP_TO_EDGE), null], mix: 0, w: 0 }; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, nero); o.t[1] = tex(gl.CLAMP_TO_EDGE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, nero); return o; };
  const F = { giorno: film(), notte: film() };

  let sim, div, rot, pre, tin, W = 0, H = 0, asp = 1, scala = 1;
  function misura(w, h) {
    const na = w / h; const nuovo = !sim || Math.abs(na - asp) > 0.12;
    W = w; H = h; asp = na;
    canvas.width = Math.round(w * scala); canvas.height = Math.round(h * scala);
    if (!nuovo) return;
    const dim = (base) => (asp > 1 ? [Math.round(base * asp), base] : [base, Math.round(base / asp)]);
    const [a, b] = dim(mobile ? 72 : 100), [c, d] = dim(mobile ? 180 : 300);
    if (sim) [sim.a, sim.b, div, rot, pre.a, pre.b, tin.a, tin.b].forEach((x) => { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); });
    sim = coppia(a, b); div = buf(a, b); rot = buf(a, b); pre = coppia(a, b); tin = coppia(c, d);
    svuota(sim.a, 0, 0); svuota(pre.a, 0, 0); svuota(tin.a, 1.6, 0);
  }
  function svuota(dst, r, g) { usa(P.rid, dst); gl.uniform4f(P.rid.u.c, r, g, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  let cur;
  function usa(p, dst) { cur = p; gl.useProgram(p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.f : null); gl.viewport(0, 0, dst ? dst.w : canvas.width, dst ? dst.h : canvas.height); if (dst && p.u.px) gl.uniform2f(p.u.px, 1 / dst.w, 1 / dst.h); if (p.u.asp) gl.uniform1f(p.u.asp, asp); }
  const lega = (nome, t, i) => { if (!cur.u[nome]) return; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(cur.u[nome], i); };
  const f1 = (n, x) => cur.u[n] && gl.uniform1f(cur.u[n], x);
  const tri = () => gl.drawArrays(gl.TRIANGLES, 0, 3);

  const mz = new Float32Array(8), fz = new Float32Array(8);
  /** mani: [{x,y,vx,vy,raggio,apri,spingi}] in coordinate 0..1 e altezze al secondo */
  function passo(dt, t, { mani = [], densita = 0.5, inverti = false, chiudi = 1, giri = 10 } = {}) {
    for (let i = 0; i < 2; i++) { const m = mani[i]; mz.set(m ? [m.x, m.y, m.raggio, m.apri] : [-9, -9, 0.01, 0], i * 4); fz.set(m ? [m.vx, m.vy, m.spingi, m.apri > 0 ? 0.9 : 0] : [0, 0, 0, 0], i * 4); }
    const mano = () => { gl.uniform4fv(cur.u.mano, mz); gl.uniform4fv(cur.u.forza, fz); };
    usa(P.avv, sim.b); lega('uV', sim.a.t, 0); lega('uD', tin.a.t, 1); lega('uNoise', rum, 2); f1('dt', dt); f1('t', t); mano(); tri(); sim.gira();
    usa(P.rot, rot); lega('uV', sim.a.t, 0); tri();
    usa(P.vor, sim.b); lega('uV', sim.a.t, 0); lega('uR', rot.t, 1); f1('dt', dt); tri(); sim.gira();
    usa(P.div, div); lega('uV', sim.a.t, 0); tri();
    for (let i = 0; i < giri; i++) { usa(P.pre, pre.b); lega('uP', pre.a.t, 0); lega('uDiv', div.t, 1); tri(); pre.gira(); }
    usa(P.gra, sim.b); lega('uP', pre.a.t, 0); lega('uV', sim.a.t, 1); tri(); sim.gira();
    usa(P.tin, tin.b); lega('uV', sim.a.t, 0); lega('uD', tin.a.t, 1); lega('uNoise', rum, 2); f1('dt', dt); f1('t', t); f1('dens', densita); f1('inverti', inverti ? 1 : 0); f1('chiudi', chiudi); mano(); tri(); tin.gira();
  }

  function carica(nome, sorgente, copia = 0) {
    const f = F[nome]; gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, f.t[copia]);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sorgente); f.w = 1; } catch { /* fotogramma non pronto */ }
  }

  function disegna(s) {
    usa(P.comp, null);
    lega('uG0', F.giorno.t[0], 0); lega('uG1', F.giorno.t[1], 1); lega('uN0', F.notte.t[0], 2); lega('uN1', F.notte.t[1], 3); lega('uD', tin.a.t, 4); lega('uNoise', rum, 5);
    const u = cur.u;
    f1('uGm', F.giorno.mix); f1('uNm', F.notte.mix); f1('T', s.t); f1('uNotte', s.notte); f1('uCopri', s.copri); f1('uCaldo', s.caldo); f1('uNeve', s.neve); f1('uVA', s.va); f1('uFinA', s.finA); f1('uMano', s.mano); f1('uLegno', s.legno); f1('uForza2', s.forza2); f1('uNebbia', s.nebbia);
    gl.uniform4fv(u.uRg, s.rg); gl.uniform4fv(u.uRn, s.rn); gl.uniform4fv(u.uFin, s.fin); gl.uniform4fv(u.uTesto, s.testo); gl.uniform4fv(u.uTesto2, s.testo2);
    gl.uniform4fv(u.uGoc, s.gocce); gl.uniform4fv(u.uGocR, s.gocceR); gl.uniform1fv(u.uGocK, s.gocceK);
    gl.uniform3fv(u.uCov, s.cov); gl.uniform3fv(u.uBloCol, s.bloCol); gl.uniform2fv(u.uBlo, s.blo); gl.uniform2f(u.uRes, W, H);
    tri();
  }
  return { gl, F, misura, passo, disegna, carica, get scala() { return scala; }, setScala(x) { scala = x; canvas.width = Math.round(W * scala); canvas.height = Math.round(H * scala); } };
}
