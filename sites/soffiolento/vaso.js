// SOFFIOLENTO — il vaso del visitatore. Un raggio per pixel attraversa davvero le due pareti del vetro: si rifrange, si tinge per
// lo spessore che incontra e, quando il vetro è caldo, raccoglie luce propria. Il profilo è una curva: da qui nasce la distanza
// (raggio, altezza) scritta in una piccola tabella, così ogni forma soffiata resta liscia e con il bordo tondo.
const VS = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
const FS = `#version 300 es
precision highp float;precision highp sampler2D;
uniform vec2 R;uniform sampler2D D;uniform vec3 K,luce;uniform vec2 GR;uniform float caldo,zoom,su,alto,mx,canna,gira,aa,larg,cx,ombra,cy;uniform float cald[4];
out vec4 o;
const vec3 SOLE=normalize(vec3(-.50,.62,-.52));
float sdf(vec3 p){float r=length(p.xz),y=p.y-su;vec2 u=vec2(r/GR.x,(y+.12)/GR.y);vec2 c=clamp(u,vec2(.004),vec2(.996));float d=texture(D,c).r;vec2 e=(u-c)*GR;return d+length(e);}
// per la normale la tabella si legge con una spline cubica: niente gradini nei riflessi
float mor(vec2 q){vec2 n=vec2(textureSize(D,0)),u=clamp(vec2(q.x/GR.x,(q.y+.12)/GR.y),vec2(.004),vec2(.996))*n-.5,i=floor(u),f=u-i;vec2 a=(1.-f)*(1.-f)*(1.-f)/6.,b=(4.-6.*f*f+3.*f*f*f)/6.,d=f*f*f/6.,c=1.-a-b-d;vec2 g0=a+b,g1=c+d,h0=(i-.5+b/g0)/n,h1=(i+1.5+d/g1)/n;
 return g0.y*(g0.x*texture(D,h0).r+g1.x*texture(D,vec2(h1.x,h0.y)).r)+g1.y*(g0.x*texture(D,vec2(h0.x,h1.y)).r+g1.x*texture(D,h1).r);}
vec3 nor(vec3 p){float r=max(length(p.xz),1e-4),y=p.y-su,e=.006;float dr=mor(vec2(abs(r+e),y))-mor(vec2(abs(r-e),y)),dy=mor(vec2(r,y+e))-mor(vec2(r,y-e));vec2 g=normalize(vec2(dr,dy)+1e-7);return normalize(vec3(p.x/r*g.x,g.y,p.z/r*g.x));}
float can(vec3 p){float h=su+alto+(1.-canna)*3.;return max(length(p.xz)-.064,h-.075-p.y);}
// lo studio: parete e piano senza spigolo, luce morbida da sinistra, cartoni scuri ai lati che disegnano il contorno del vetro
float lt=0.;
vec3 sala(vec3 p,vec3 d){
 vec3 muro=mix(vec3(.985,.99,.985),vec3(.86,.905,.92),smoothstep(-.2,2.6,length(vec2(d.x*2.6+.35,d.y*2.4+.25))));
 float lato=smoothstep(.36,.92,abs(d.x))*lt;muro=mix(muro,vec3(.10,.07,.17),lato*.86);
 muro=mix(muro,vec3(.15,.11,.22),smoothstep(.45,.9,d.y)*.6);
 if(d.y<-.001){float t=-p.y/d.y;vec3 q=p+d*t;if(t>=-.02&&length(q.xz)<14.){vec3 pv=mix(vec3(.955,.965,.965),vec3(.88,.92,.93),smoothstep(.5,4.5,length(q.xz)));
   // ombra colorata: il sole attraversa il vaso e lascia sul piano la sua forma
   vec2 s=normalize(-SOLE.xz);float al=dot(q.xz,s),tr=dot(q.xz,vec2(-s.y,s.x));float h=al*SOLE.y/length(SOLE.xz);float y=h-su;
   float dentro=0.,rr=texture(D,vec2(.5,clamp((y+.12)/GR.y,.01,.99))).g;
   if(y>-.06&&y<alto+.03)dentro=(1.-smoothstep(rr-.03-.10*h,rr+.05+.10*h,abs(tr)));
   dentro*=1.-smoothstep(alto-.22,alto+.02,y);float bordo=smoothstep(rr*.60,rr*.98,abs(tr))*dentro;vec3 tin=exp(-K*(.34+.5*bordo));vec3 cal=vec3(1.)+tin*.30*(1.-smoothstep(.0,.30,abs(abs(tr)-rr*.42)/max(rr,.1)))*(1.-bordo);
   float f=ombra*exp(-max(0.,al)*.55);pv*=mix(vec3(1.),tin*mix(1.,.86,bordo)*cal,dentro*f);
   float cont=exp(-dot(q.xz,q.xz)/(larg*larg*.55+.01));pv*=1.-ombra*.30*cont*exp(-su*3.);
   if(caldo>.0)pv+=vec3(.55,.16,.02)*caldo*.40*exp(-dot(q.xz,q.xz)*.9)/(1.+su*1.2);
   muro=mix(muro,pv,(1.-smoothstep(1.2,4.6,length(q.xz*vec2(.62,1.))))*(1.-lato*.55));}}
 return muro;}
float softbox(vec3 d){vec2 p=vec2(atan(d.x,d.z),d.y);vec2 q=p-vec2(-.92,.42);float w=(1.-smoothstep(.24,.27,abs(q.x)))*(1.-smoothstep(.41,.44,abs(q.y)));w*=1.-.85*(1.-smoothstep(.012,.022,abs(q.x)))-.85*(1.-smoothstep(.012,.022,abs(q.y-.02)));
 float s=(1.-smoothstep(.05,.07,abs(p.x-1.18)))*(1.-smoothstep(.55,.62,abs(d.y-.15)))*.75;float al=smoothstep(.80,.93,d.y)*.7;return max(w,max(s,al));}
vec3 acciaio(vec3 p,vec3 d){vec3 n=normalize(vec3(p.x,0.,p.z));vec3 r=reflect(d,n);float a=.5+.5*r.x;vec3 c=mix(vec3(.17,.15,.19),vec3(.62,.62,.66),smoothstep(.35,.62,a)*(1.-smoothstep(.7,.95,a)));c+=.6*softbox(r);c=mix(c,vec3(.9,.30,.06),caldo*exp(-(p.y-su-alto+.07)*9.)*.8);return c;}
vec3 traccia(vec2 px){lt=0.;
 vec2 uv=(px-R*vec2(cx,.5))/zoom;vec3 ro=vec3(0.,2.55,5.95),av=normalize(vec3(0.,-1.62,-5.95)),dx=vec3(1.,0.,0.),dy=cross(dx,av);vec3 rd=normalize(av*6.2+dx*uv.x+dy*(uv.y-cy));
 vec3 T=vec3(1.),L=vec3(0.);
 // involucro: fuori dal cilindro che contiene il vaso c'e' solo lo studio
 float RM=GR.x+.02;float A=dot(rd.xz,rd.xz),B=dot(ro.xz,rd.xz),C=dot(ro.xz,ro.xz)-RM*RM,di=B*B-A*C;if(di<0.)return sala(ro,rd);
 float t0=(-B-sqrt(di))/A,t1=(-B+sqrt(di))/A;vec3 p=ro+rd*t0;float seg=1.;float corsa=0.,maxc=t1-t0+.05;bool primo=true;int inter=0;
 for(int i=0;i<150;i++){
  float g=sdf(p),d=g*seg;
  if(seg>0.){float c=can(p);if(canna>.02&&c<.002)return L+T*acciaio(p,rd);d=canna>.02?min(d,max(c,.002)):d;}
  if(g*seg<.0011){
   vec3 n=nor(p)*seg;float cs=clamp(-dot(rd,n),0.,1.);float eta=seg>0.?1./1.5:1.5;vec3 rf=refract(rd,n,eta);
   float F=.04+.96*pow(1.-cs,5.);
   if(seg>0.&&inter<3){vec3 r=reflect(rd,n);float sb=softbox(r);L+=T*F*mix(vec3(.75,.8,.84),vec3(.2,.16,.26),smoothstep(.2,.9,abs(r.x)))+T*sb*(primo?.92:.42)*(.16+F*1.8);T*=1.-F;primo=false;}
   inter++;lt=1.;if(inter>7)break;
   if(dot(rf,rf)<.1){rd=reflect(rd,n);p+=n*.004;}else{rd=rf;p-=n*.0045;seg=-seg;}
   continue;}
  float s=max(abs(d)*.93,.0012);
  if(seg<0.){float y=clamp((p.y-su)/alto,0.,1.);float ang=atan(p.z,p.x)+gira;float fil=1.+.20*sin(ang*2.+y*9.)*(1.-smoothstep(.2,1.,caldo))+.10*sin(ang*5.-y*21.);
   float q=caldo*mix(.72,1.12,(1.-smoothstep(.1,1.,y)));vec3 ks=mix(K*fil,vec3(.5,3.6,9.),smoothstep(.0,.5,q));vec3 em=mix(vec3(.92,.09,.006),vec3(1.08,.36,.035),smoothstep(.5,1.05,q))*q;vec3 at=exp(-(ks+q*9.)*s);L+=T*em*(1.-at)*1.18;T*=at;}
  p+=rd*s;corsa+=s;if(p.y<-.03&&rd.y<0.&&seg>0.){p-=rd*(p.y/rd.y+.001);break;}if(length(p.xz)>RM+.03&&seg>0.)break;
 }
 return L+T*sala(p,rd);}
void main(){vec3 c=traccia(gl_FragCoord.xy);if(aa>.5){c+=traccia(gl_FragCoord.xy+vec2(.5,.25));c+=traccia(gl_FragCoord.xy+vec2(.25,-.5));c+=traccia(gl_FragCoord.xy+vec2(-.25,.5));c*.25;c*=.25;}
 c=c/(1.+max(vec3(0.),c-.92)*.5);o=vec4(c,1.);}`;

const GX = 96, GY = 208, LX = 1.12, LY = 2.75, N = 26;
export const TINTE = { acqua: [5.4, .8, 1.0], rubino: [.5, 6.6, 3.6], ambra: [.3, 2.4, 8.4], prato: [3.4, .4, 7.0], viola: [2.7, 5.0, .7], fumo: [2.4, 2.6, 2.1] };

export class Vaso {
  constructor(cv) {
    this.cv = cv; const gl = this.gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('webgl2');
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    this.u = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (o[k] = gl.getUniformLocation(p, k))) });
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.dati = new Float32Array(GX * GY * 2); this.r = new Float32Array(N); this.nuovo(); this.perso = false; cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.perso = true; });
  }
  nuovo() { this.alto = .62; this.piatto = 0; this.bocca = .062; this.svaso = 0; this.vol = 0; for (let i = 0; i < N; i++) { const y = i / (N - 1); this.r[i] = .07 + .19 * Math.sqrt(Math.max(0, 1 - ((y - .40) / .52) ** 2)); } this.sporco = true; }
  /** Aria: gonfia attorno all'altezza y (0 fondo, 1 canna); il peso allunga un poco la bolla. */
  soffia(y, dt) {
    const s = .27, sp = .62 / (1 + this.vol * .55); let m = 0; for (let i = 0; i < N; i++) { const u = i / (N - 1), lim = 1 - (this.r[i] / .93) ** 3; this.r[i] += dt * sp * (Math.exp(-(((u - y) / s) ** 2)) * .92 + .10) * Math.max(0, lim) * Math.min(1, (1 - u) * 6 + .04); m = Math.max(m, this.r[i]); }
    for (let i = 1; i < N - 1; i++) { const u = i / (N - 1), w = (u - y) / (u < y ? Math.max(y, .3) * 1.55 : Math.max(1 - y, .3) * 1.12), t = m * .97 * Math.sqrt(Math.max(0, 1 - w * w)); if (t > this.r[i]) this.r[i] += (t - this.r[i]) * Math.min(1, dt * 1.5); }
    for (let k = 0; k < 3; k++) for (let i = 1; i < N - 1; i++) this.r[i] += (this.r[i - 1] + this.r[i + 1] - 2 * this.r[i]) * .16; this.r[0] += (this.r[1] - this.r[0]) * .2;
    this.alto = Math.min(2.12, this.alto + dt * .50 * (1 - this.alto / 2.3)); this.vol += dt; this.sporco = true;
  }
  raggio(u) { const f = Math.min(N - 1.001, Math.max(0, u * (N - 1))), i = f | 0, t = f - i, a = this.r[Math.max(0, i - 1)], b = this.r[i], c = this.r[i + 1], d = this.r[Math.min(N - 1, i + 2)]; return b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))); }
  profilo() {
    const P = [], H = this.alto; let jm = 1; for (let i = 2; i < N - 4; i++) if (this.r[i] > this.r[jm]) jm = i; const yc = Math.max(.24, jm / (N - 1)) * H, rm = this.r[jm]; const fondo = Math.min(.42 * H, Math.max(.10, this.raggio(.12) * (1 - .66 * this.piatto))); P.push([0, .035 * this.piatto, .05]);
    for (let i = 1; i <= 64; i++) { const u = i / 64, y = u < .35 ? H * .35 * (u / .35) ** 1.9 : H * u, v = y / H, c = Math.min(1, y / fondo), n = 2 + 1.4 * this.piatto; let r = this.raggio(v) * (1 - (1 - c) ** n) ** (1 / n);
      const w = (v - yc / H) / (1.0 - yc / H); if (w > 0 && w < 1) r = Math.max(r, rm * Math.sqrt(1 - w * w) * (1 - .22 * w * w));
      if (y < yc) r = Math.max(r, rm * Math.sqrt(1 - (1 - y / yc) ** 2) * (1 - this.piatto * .5 * (1 - y / yc) ** 2));
      const col = Math.min(1, Math.max(0, (v - .84) / .16)), k = col * col * (3 - 2 * col); r = r * (1 - k) + (this.bocca + this.svaso * Math.max(0, (v - .90) / .10) ** 2) * k; P.push([r, y, .021 + .034 * (1 - c) ** 1.2 + .004 * (v > .97 ? this.svaso * 20 : 0)]); }
    return P;
  }
  tabella() {
    const P = this.profilo(), D = this.dati; this.max = Math.max(...P.map((p) => p[0]));
    for (let j = 0; j < GY; j++) { const y = (j + .5) / GY * LY - .12; let a = 0, b = P.length - 1, q0 = P.findIndex((p) => p[1] >= y), rag = q0 < 1 ? P[P.length - 1][0] : P[q0][0]; for (let i = 0; i < GX; i++) { const x = (i + .5) / GX * LX; let m = 1e9;
      for (let k = a; k < b; k++) { const p = P[k], q = P[k + 1], ex = q[0] - p[0], ey = q[1] - p[1], l = ex * ex + ey * ey || 1e-9; let t = ((x - p[0]) * ex + (y - p[1]) * ey) / l; t = t < 0 ? 0 : t > 1 ? 1 : t; const dx = x - p[0] - ex * t, dy = y - p[1] - ey * t, d = Math.sqrt(dx * dx + dy * dy) - (p[2] + (q[2] - p[2]) * t); if (d < m) m = d; } D[(j * GX + i) * 2] = m; D[(j * GX + i) * 2 + 1] = y < 0 ? P[2][0] : rag; } }
    const gl = this.gl; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, GX, GY, 0, gl.RG, gl.FLOAT, D); this.sporco = false;
  }
  disegna(o) {
    if (this.perso) return; const gl = this.gl, u = this.u, cv = this.cv, w = Math.max(2, Math.round(o.W * o.dpr)), h = Math.max(2, Math.round(o.H * o.dpr)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    if (this.sporco) this.tabella(); gl.viewport(0, 0, w, h); gl.uniform2f(u.R, w, h); gl.uniform2f(u.GR, LX, LY); gl.uniform3fv(u.K, o.K); gl.uniform1f(u.zoom, o.zoom * o.dpr * 6.2 / 6.2); gl.uniform1f(u.larg, this.max); gl.uniform1f(u.alto, this.alto);
    for (const k of ['caldo', 'su', 'canna', 'gira', 'aa', 'cx', 'cy', 'ombra']) gl.uniform1f(u[k], o[k] ?? 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
