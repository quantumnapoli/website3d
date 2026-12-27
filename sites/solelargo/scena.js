// La casa vista dall'alto, illuminata in tempo reale: la foto dà il colore, una mappa del rilievo dà
// inclinazioni e altezze. Le ombre sono calcolate lanciando un raggio verso il sole per ogni punto.
import { NORMALI, sole } from './sole.js';

const MX = 60, MY = 80, MW = 1740, MH = 620;           // rettangolo coperto dalla foto
const HX = -700, HY = -500, HW = 3000, HH = 2300;      // rettangolo della mappa d'altezza
const ZMAX = 255;

const VS_PIENO = `#version 300 es
in vec2 a;uniform vec4 uCam;uniform vec2 uRot;out vec2 p;out vec2 s;
void main(){gl_Position=vec4(a,0.,1.);s=a;vec2 q=vec2(a.x,-a.y)*uCam.zw;p=uCam.xy+vec2(q.x*uRot.x-q.y*uRot.y,q.x*uRot.y+q.y*uRot.x);}`;
const VS_MAPPA = `#version 300 es
in vec2 a;out vec2 p;uniform vec4 uH;void main(){gl_Position=vec4(a,0.,1.);p=uH.xy+(a*.5+.5)*uH.zw;}`;

const FS_OMBRA = `#version 300 es
precision highp float;in vec2 p;out vec4 o;uniform sampler2D tH;uniform vec4 uH;uniform vec3 uL;uniform int uPassi;
float h(vec2 q){return texture(tH,(q-uH.xy)/uH.zw).r*${ZMAX}.;}
float r(vec2 c){return fract(sin(dot(c,vec2(12.9898,78.233)))*43758.5453);}
void main(){float h0=h(p);float tz=uL.z/length(uL.xy);vec2 d=normalize(uL.xy);
 float L=min((224.-h0)/tz,1150.);float st=L/float(uPassi);float j=r(gl_FragCoord.xy)*.9+.1;float b=0.;
 for(int i=0;i<96;i++){if(i>=uPassi)break;float t=(float(i)+j)*st;float dz=h(p+d*t)-(h0+t*tz);
  b=max(b,clamp((dz+.4)/(1.6+t*.05*max(tz,.25)),0.,1.));if(b>.995)break;}
 o=vec4(b,0.,0.,1.);}`;

const LUCE = `
uniform vec3 uL;uniform vec3 uSole;uniform vec3 uCielo;uniform float uNotte;
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
vec3 esci(vec3 c){c=max(c,0.);c=mix(c,1.-exp(-c*1.18),smoothstep(.55,1.6,c));return pow(c,vec3(1./2.2));}
`;
const FS_TERRA = `#version 300 es
precision highp float;in vec2 p;in vec2 s;out vec4 o;
uniform sampler2D tCasa,tPrato,tGeo,tMat,tOmbra,tNome;uniform vec4 uH,uNome;uniform float uNomeA,uAsp,uSoleB,uTempo;uniform vec2 uSoleS;
${LUCE}
float hash(vec2 q){return fract(sin(dot(q,vec2(41.3,289.1)))*43758.5453);}
float ru(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
vec3 finestra(vec2 q,vec4 f,float l){vec2 d=q-f.xy;float n=dot(d,f.zw);float t=abs(dot(d,vec2(-f.w,f.z)));if(n<0.)return vec3(0.);
 float ap=l+n*.62;float m=smoothstep(ap,ap*.45,t);float v=1./(1.+n*n/2600.);return vec3(m*v*smoothstep(-2.,8.,n));}
void main(){
 vec2 u=(p-vec2(${MX}.,${MY}.))/vec2(${MW}.,${MH}.);bool dentro=u.x>.001&&u.x<.999&&u.y>.001&&u.y<.999;
 // prato: due letture della stessa tessera, mescolate per non far vedere la ripetizione
 vec2 g=p/360.;float k=smoothstep(.35,.65,ru(p/170.));vec2 g2=vec2(g.x*.8-g.y*.6,g.x*.6+g.y*.8)*.93+.37;
 vec3 a1=texture(tPrato,g).rgb,a2=texture(tPrato,g2).rgb;vec3 alb=lin(mix(a1,a2,k));
 float lum=dot(alb,vec3(.3,.6,.1));
 float fascia=smoothstep(-.08,.08,sin((p.y*.97+p.x*.12)/29.));alb*=mix(.86,1.15,fascia)*mix(.86,1.12,ru(p/420.+9.));alb*=vec3(.92,.96,1.35);
 vec3 N=vec3(0.,0.,1.);float ao=1.,mat=0.,luc=0.,tetto=0.;
 if(dentro){vec4 c=texture(tCasa,u);vec3 m=texture(tMat,u).rgb;vec3 ge=texture(tGeo,u).rgb;
  vec3 cc=lin(c.rgb);tetto=smoothstep(.8,.95,m.r);
  if(tetto>.5)cc*=vec3(.90,.80,.78);cc*=mix(vec3(1.),vec3(.70,.69,.72),smoothstep(.15,.3,m.r)*(1.-smoothstep(.4,.55,m.r)));
  alb=mix(alb,cc,c.a);mat=m.r;luc=m.g;ao=m.b;vec2 nn=(ge.gb-.5)*2.;
  vec2 e=vec2(1.6/${MW}.,0.);vec2 e2=vec2(0.,1.6/${MH}.);
  float gx=dot(texture(tCasa,u+e).rgb-texture(tCasa,u-e).rgb,vec3(.33)),gy=dot(texture(tCasa,u+e2).rgb-texture(tCasa,u-e2).rgb,vec3(.33));
  nn+=vec2(-gx,-gy)*mix(.25,1.1,tetto)*c.a;N=normalize(vec3(nn,1.));}
 vec2 uo=(p-uH.xy)/uH.zw;float om=texture(tOmbra,uo).r;
 // luce del sole riferita al piano: 1 sul prato, di piu' sulle falde che lo guardano
 float d=clamp(dot(N,uL)/max(uL.z,.24),0.,1.24);if(uL.z<.24&&N.z>.995)d=mix(d,1.,.8);
 vec3 luce=uSole*d*(1.-om)+uCielo*ao*mix(1.,.93,tetto);
 // nome posato sul prato: bianco, prende la stessa luce
 float t=0.;if(uNomeA>0.){vec2 un=(p-uNome.xy)/uNome.zw;if(un.x>0.&&un.x<1.&&un.y>0.&&un.y<1.)t=texture(tNome,un).a*uNomeA;}
 alb=mix(alb,vec3(1.12),t);if(t>.0)luce=mix(luce,uSole*(1.-om*.55)*1.06+uCielo*1.15,t);
 vec3 col=alb*luce;
 if(uNotte>0.){
  vec3 f=finestra(p,vec4(797.,240.,1.,0.),26.)+finestra(p,vec4(797.,330.,1.,0.),20.)+finestra(p,vec4(711.,592.,1.,0.),18.)
   +finestra(p,vec4(185.,673.,0.,1.),30.)+finestra(p,vec4(352.,673.,0.,1.),56.)+finestra(p,vec4(560.,673.,0.,1.),40.)+finestra(p,vec4(71.,470.,-1.,0.),24.);
  float fuori=1.-tetto;vec3 cal=vec3(1.,.62,.27);
  vec3 lam=vec3(0.);for(int i=0;i<6;i++){vec2 q=i<4?vec2(1076.+float(i)*118.,372.-float(i)*31.):vec2(1082.,470.+float(i-4)*120.);float r=length(p-q);lam+=vec3(1.)*(.9/(1.+r*r/420.)+3.*smoothstep(4.5,2.5,r));}
  col+=(alb*cal*(f*2.5+lam*1.5)*fuori  )*uNotte;
  col=mix(col,vec3(1.25,.80,.38)*(.75+.35*alb),luc*uNotte);
 }
 // il sole vela l'immagine dalla sua parte
 vec2 q=(s-uSoleS)*vec2(uAsp,1.);float r=length(q);col+=uSole*uSoleB*(.30*exp(-r*1.5)+.35*exp(-r*r*14.));
 col*=1.-.10*dot(s,s)*.5;
 o=vec4(esci(col),1.);}`;

const VS_PAN = `#version 300 es
in vec2 a;in vec4 iR;in vec4 iN;in vec4 iS;uniform vec4 uCam;uniform vec2 uRot;uniform vec3 uL;uniform float uOmbra;
out vec2 uv;out vec2 p;out vec3 n;out vec4 st;out vec2 dim;
void main(){vec2 c=a;uv=a*.5+.5;float z=iS.x;vec2 sz=iR.zw;st=iS;dim=iR.zw;n=iN.xyz;
 float bordo=uOmbra>.5?1.+(3.+z*.10)*2./min(sz.x,sz.y):1.;uv=(a*bordo)*.5+.5;
 vec2 loc=c*bordo*sz*.5;float sc=1.;
 float ro=iS.w*(z>.5?1.:0.);loc=vec2(loc.x*cos(ro)-loc.y*sin(ro),loc.x*sin(ro)+loc.y*cos(ro));
 vec2 w=iR.xy+loc;
 if(uOmbra>.5){vec2 k=-uL.xy/max(uL.z,.30);w+=k*(3.2+z);}
 p=w;
 float persp=uOmbra>.5?1.:1.+z/900.;vec2 q=(w-uCam.xy)*persp;q=vec2(q.x*uRot.x+q.y*uRot.y,-q.x*uRot.y+q.y*uRot.x);
 gl_Position=vec4(q.x/uCam.z,-q.y/uCam.w,0.,1.);if(iS.y<=0.)gl_Position=vec4(3.,3.,3.,1.);}`;
const FS_PAN_OMBRA = `#version 300 es
precision highp float;in vec2 uv;in vec2 dim;in vec4 st;out vec4 o;uniform vec3 uTinta;uniform float uForza;
void main(){vec2 d=(.5-abs(uv-.5))*dim;float m=3.+st.x*.10;vec2 e=smoothstep(-m,m,d+0.);float b=e.x*e.y*uForza*st.y*mix(1.,.55,clamp(st.x/300.,0.,1.));o=vec4(mix(vec3(1.),uTinta,b),1.);}`;
const FS_PAN = `#version 300 es
precision highp float;in vec2 uv;in vec2 p;in vec3 n;in vec4 st;in vec2 dim;out vec4 o;
uniform vec4 uCam;uniform vec4 uH;uniform sampler2D tOmbra;uniform float uTempo,uPx,uAbb;uniform vec3 uOrizz,uZen;uniform vec3 uLR;
${LUCE}
float hash(vec2 q){return fract(sin(dot(q,vec2(41.3,289.1)))*43758.5453);}
float ru(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float riga(float x,float w,float aa){return 1.-smoothstep(w-aa*.5,w+aa,abs(x));}
void main(){
 bool ver=dim.y>dim.x;vec2 c=(uv-.5)*dim;vec2 q=ver?c:c.yx;vec2 D=ver?dim:dim.yx;float aa=uPx;
 vec2 b=D*.5-abs(q);float bordo=min(b.x,b.y);
 float cor=1.-smoothstep(1.05-aa*.5,1.05+aa*.5,bordo);
 vec2 A=D-vec2(3.4,3.8);vec2 cel=vec2(A.x/6.,A.y/20.);
 vec2 gg=vec2(q.x/cel.x,(q.y)/cel.y);vec2 fr=(fract(gg)-.5)*cel;vec2 id=floor(gg);
 float gap=max(1.-smoothstep(.10-aa*.3,.10+aa*.9,.5*cel.x-abs(fr.x)),1.-smoothstep(.08-aa*.3,.08+aa*.9,.5*cel.y-abs(fr.y)));
 float forza=clamp(.30/max(aa,.12),0.,1.);gap*=forza;
 float mezzo=riga(q.y,.34,aa)*clamp(.8/max(aa,.2),0.,1.);
 float bus=riga((fract(q.x/(cel.x/9.))-.5)*(cel.x/9.),.025,aa*.5)*clamp(.10/aa,0.,1.);
 // spigoli smussati delle celle: il rombo chiaro tipico del monocristallino
 vec2 an=vec2(.5*cel.x-abs(fr.x),(mod(id.y,2.)<.5?fr.y+.5*cel.y:.5*cel.y-fr.y));float rom=1.-smoothstep(.55,.55+aa,an.x+an.y);rom*=clamp(.5/aa,0.,1.);
 bool in_=b.x>1.7&&b.y>1.9;
 vec3 alb=mix(vec3(.0085,.0125,.030),vec3(.011,.017,.042),hash(id+st.zz*7.))*(1.+.35*hash(vec2(st.z,3.)));
 alb=mix(alb,vec3(.10,.12,.17),max(gap,max(rom*.9,mezzo)));alb=mix(alb,vec3(.16,.18,.24),bus*.8);
 if(!in_)alb=mix(vec3(.05,.055,.07),alb,0.);
 vec3 N=normalize(n+vec3(hash(vec2(st.z,1.))-.5,hash(vec2(st.z,2.))-.5,0.)*.020);
 float om=texture(tOmbra,(p-uH.xy)/uH.zw).r;if(st.x>8.)om=0.;
 float d=clamp(dot(N,uL)/max(uL.z,.24),0.,1.6);vec3 luce=uSole*d*(1.-om)+uCielo;
 vec3 col=alb*luce*mix(.75,1.5,smoothstep(.0,.3,uAbb));
 // riflesso: direzione dello sguardo ribaltata sul vetro
 vec3 V=normalize(vec3(uCam.xy-p,1150.));vec3 Rf=reflect(-V,N);
 float el=clamp(Rf.z,0.,1.);float nu=ru(Rf.xy*7.+vec2(uTempo*.012,0.))*.6+ru(Rf.xy*17.+vec2(uTempo*.02,4.))*.4;
 vec3 cielo=mix(uOrizz,uZen,smoothstep(.15,1.,el))*(.78+.5*smoothstep(.45,.75,nu));
 float fre=.020+.25*pow(1.-max(dot(V,N),0.),3.);
 float gr=.92+.16*hash(floor(uv*dim*9.));
 if(in_)col+=cielo*fre*uAbb*(1.-.5*gap)*(1.-uNotte*.6);
 float a=acos(clamp(dot(Rf,uLR),-1.,1.));
 float lo=exp(-a*a*900.)*3.2+exp(-a*a*110.)*.50+exp(-a*a*18.)*.10;lo*=uAbb;
 if(in_)col+=uSole*lo*(1.-om)*gr*(1.-.35*gap);
 // telaio di alluminio
 vec3 tel=vec3(.42,.44,.48)*luce*(.75+.5*smoothstep(0.,1.,dot(normalize(q),vec2(0.,-1.))*.5+.5))+uSole*lo*.8*(1.-om);
 col=mix(col,tel,cor);
 o=vec4(esci(col),1.);}`;

function programma(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
    gl.attachShader(p, sh);
  }
  gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
  return { p, u };
}
const img = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const mix = (a, b, t) => a + (b - a) * t, mix3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Colori della luce secondo l'altezza del sole. */
export function atmosfera(alt) {
  const giorno = ss(-5, 9, alt), pieno = ss(6, 34, alt), notte = 1 - ss(-5, 5, alt);
  const caldo = mix3([1.5, .62, .30], mix3([1.42, .98, .62], [1.18, 1.12, 1.0], pieno), ss(-2, 14, alt));
  return {
    notte,
    sole: caldo.map((v) => v * ss(-3, 6, alt)),
    cielo: mix3([.035, .05, .125], mix3([.42, .36, .50], [.40, .46, .60], pieno), giorno),
    orizz: mix3([.05, .07, .16], mix3([1.5, .85, .60], [1.25, 1.35, 1.5], pieno), giorno),
    zen: mix3([.02, .03, .09], mix3([.42, .45, .80], [.35, .62, 1.15], pieno), giorno),
  };
}

export async function creaScena(tela, { mobile }) {
  const gl = tela.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('webgl2');
  const [casa, prato, geo, mat] = await Promise.all([img(mobile ? 'media/casa-m.webp' : 'media/casa.webp'), img('media/prato.webp'), img('media/rilievo.webp'), img('media/materia.webp')]);
  const terra = programma(gl, VS_PIENO, FS_TERRA), ombra = programma(gl, VS_MAPPA, FS_OMBRA), pan = programma(gl, VS_PAN, FS_PAN), panO = programma(gl, VS_PAN, FS_PAN_OMBRA);

  const tex = (src, { rip = false, mip = true, pre = false } = {}) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pre);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    const w = rip ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    return t;
  };
  const T = { casa: tex(casa), prato: tex(prato, { rip: true }), geo: tex(geo, { mip: false }), mat: tex(mat, { mip: false }) };

  // altezze: il rosso del rilievo diventa un grigio dentro una mappa più grande, dove si aggiunge il nome
  const q = mobile ? .42 : .56, mw = Math.round(HW * q), mh = Math.round(HH * q);
  const gr = document.createElement('canvas'); gr.width = geo.width; gr.height = geo.height; const gx = gr.getContext('2d', { willReadFrequently: true });
  gx.drawImage(geo, 0, 0); const dd = gx.getImageData(0, 0, gr.width, gr.height); for (let i = 0; i < dd.data.length; i += 4) dd.data[i + 1] = dd.data[i + 2] = dd.data[i]; gx.putImageData(dd, 0, 0);
  const alt = document.createElement('canvas'); alt.width = mw; alt.height = mh; const ax = alt.getContext('2d');
  const nomeC = document.createElement('canvas'); let nome = null, tNome = tex(gr, { mip: false }), tH = null;

  function componiAltezze() {
    ax.setTransform(q, 0, 0, q, -HX * q, -HY * q); ax.fillStyle = '#000'; ax.fillRect(HX, HY, HW, HH);
    ax.drawImage(gr, MX, MY, MW, MH);
    if (nome && st.nomeAlt > 0) { const v = Math.round(st.nomeAlt); const c = document.createElement('canvas'); c.width = nomeC.width; c.height = nomeC.height; const x = c.getContext('2d'); x.drawImage(nomeC, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(0, 0, c.width, c.height); ax.drawImage(c, ...nome); }
    if (tH) gl.deleteTexture(tH); tH = tex(alt, { mip: false });
  }
  const st = { nomeAlt: 30, nomeA: 1 };
  /** Scrive il nome sul prato: righe di testo in un rettangolo del mondo. */
  function scriviNome({ x, y, w, testo, corpo, font }) {
    const k = mobile ? 1.6 : 1.9, c = nomeC.getContext('2d'); c.font = font(corpo * k); let m = c.measureText(testo); const f = w * k / m.width; const px = corpo * k * f; c.font = font(px); m = c.measureText(testo);
    const su = m.actualBoundingBoxAscent, giu = m.actualBoundingBoxDescent, pad = 8 * k; nomeC.width = Math.ceil(w * k + pad * 2); nomeC.height = Math.ceil(su + giu + pad * 2);
    c.font = font(px); c.fillStyle = '#fff'; c.fillText(testo, pad, pad + su);
    nome = [x - 8, y, nomeC.width / k, nomeC.height / k]; gl.deleteTexture(tNome); tNome = tex(nomeC, { mip: true }); componiAltezze(); sporco = true;
    return nome;
  }

  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const vaoP = gl.createVertexArray(); gl.bindVertexArray(vaoP); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const N = 40, dati = new Float32Array(N * 12), ist = gl.createBuffer(); const vaos = [];
  for (const pr of [pan, panO]) {
    const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, ist); gl.bufferData(gl.ARRAY_BUFFER, dati.byteLength, gl.DYNAMIC_DRAW);
    ['iR', 'iN', 'iS'].forEach((n, i) => { const l = gl.getAttribLocation(pr.p, n); if (l < 0) return; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(l, 1); });
    vaos.push(v);
  }
  // bersaglio per la mappa delle ombre
  const tO = gl.createTexture(), fb = gl.createFramebuffer(); let ow = mw, oh = mh, qualita = 1;
  function bersaglio() { gl.bindTexture(gl.TEXTURE_2D, tO); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, ow, oh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tO, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
  bersaglio(); componiAltezze();

  let W = 1, H = 1, dpr = 1, sporco = true, chiave = '';
  function misura() { dpr = Math.min(devicePixelRatio || 1, mobile ? 1.75 : 1.6) * qualita; W = innerWidth; H = tela.clientHeight || innerHeight; tela.width = Math.round(W * dpr); tela.height = Math.round(H * dpr); sporco = true; }
  misura();
  const lega = (pr, n, t, i) => { if (pr.u[n] === undefined) return; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(pr.u[n], i); };

  /** Inquadratura: rettangolo del mondo che deve stare tutto nello schermo. */
  function camera(r) { const s = Math.min(W / r[2], H / r[3]); const c = { x: r[0] + r[2] / 2, y: r[1] + r[3] / 2, s, rot: r[4] || 0 }; return c; }
  function schermo(c, x, y) { const dx = x - c.x, dy = y - c.y, co = Math.cos(c.rot), si = Math.sin(c.rot); return [W / 2 + (dx * co + dy * si) * c.s, H / 2 + (-dx * si + dy * co) * c.s]; }

  /** Disegna. S: {cam, luce:{v,alt,az}, pannelli:[{x,y,w,h,falda,z,a}], nomeA, soleS:[x,y] in px, velo, tempo} */
  function disegna(S) {
    const at = atmosfera(S.luce.alt), v = S.luce.v; const hz = Math.hypot(v[0], v[1]) || 1e-3, z = Math.max(v[2], .16);
    const k = Math.sqrt(Math.max(1 - z * z, 1e-4)) / hz, L = [v[0] * k, v[1] * k, z];
    const nk = v.map((n) => n.toFixed(4)).join() + S.nomeAlt + ow;
    if (nk !== chiave || sporco) {
      if (S.nomeAlt !== undefined && Math.round(S.nomeAlt) !== Math.round(st.nomeAlt)) { st.nomeAlt = S.nomeAlt; componiAltezze(); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, ow, oh); gl.disable(gl.BLEND); gl.useProgram(ombra.p); gl.bindVertexArray(vaoP);
      gl.uniform4f(ombra.u.uH, HX, HY, HW, HH); gl.uniform3fv(ombra.u.uL, L); gl.uniform1i(ombra.u.uPassi, Math.round((mobile ? 38 : 64) * (qualita < .8 ? .7 : 1))); lega(ombra, 'tH', tH, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); chiave = nk; sporco = false;
    }
    const c = S.cam, cam = [c.x, c.y, W / 2 / c.s, H / 2 / c.s], rot = [Math.cos(c.rot), Math.sin(c.rot)];
    gl.viewport(0, 0, tela.width, tela.height);
    const comune = (pr) => { gl.useProgram(pr.p); const u = pr.u; u.uCam && gl.uniform4fv(u.uCam, cam); u.uRot && gl.uniform2fv(u.uRot, rot); u.uH && gl.uniform4f(u.uH, HX, HY, HW, HH); u.uL && gl.uniform3fv(u.uL, L); u.uSole && gl.uniform3fv(u.uSole, at.sole); u.uCielo && gl.uniform3fv(u.uCielo, at.cielo); u.uNotte && gl.uniform1f(u.uNotte, at.notte); u.uTempo && gl.uniform1f(u.uTempo, S.tempo || 0); };
    comune(terra); gl.bindVertexArray(vaoP); gl.disable(gl.BLEND);
    lega(terra, 'tCasa', T.casa, 0); lega(terra, 'tPrato', T.prato, 1); lega(terra, 'tGeo', T.geo, 2); lega(terra, 'tMat', T.mat, 3); lega(terra, 'tOmbra', tO, 4); lega(terra, 'tNome', tNome, 5);
    if (nome) gl.uniform4fv(terra.u.uNome, nome); gl.uniform1f(terra.u.uNomeA, nome ? S.nomeA ?? 1 : 0); gl.uniform1f(terra.u.uAsp, W / H); gl.uniform1f(terra.u.uSoleB, S.velo ?? 0);
    gl.uniform2f(terra.u.uSoleS, (S.soleS?.[0] ?? 0) / W * 2 - 1, 1 - (S.soleS?.[1] ?? 0) / H * 2);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    const P = S.pannelli || []; if (!P.length) return at;
    P.forEach((p, i) => { const n = NORMALI[p.falda]; dati.set([p.x, p.y, p.w, p.h, n[0], n[1], n[2], 0, p.z || 0, p.a ?? 1, i + 1, p.gira || 0], i * 12); });
    gl.bindBuffer(gl.ARRAY_BUFFER, ist); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dati.subarray(0, P.length * 12));
    comune(panO); gl.bindVertexArray(vaos[1]); gl.enable(gl.BLEND); gl.blendFunc(gl.DST_COLOR, gl.ZERO); gl.uniform1f(panO.u.uOmbra, 1); gl.uniform3f(panO.u.uTinta, .34, .33, .47); gl.uniform1f(panO.u.uForza, 1 - at.notte * .8);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, P.length);
    comune(pan); gl.bindVertexArray(vaos[0]); gl.disable(gl.BLEND); lega(pan, 'tOmbra', tO, 0); gl.uniform1f(pan.u.uOmbra, 0); gl.uniform1f(pan.u.uPx, 1 / (c.s * dpr)); gl.uniform1f(pan.u.uAbb, Math.min(1, Math.max(.004, W / c.s / 420)));
    gl.uniform3fv(pan.u.uOrizz, at.orizz); gl.uniform3fv(pan.u.uZen, at.zen);
    // direzione usata per il riflesso: la corsa del sole è compressa perché il lampo attraversi tutta la falda
    const az = S.luce.az * .16 * Math.PI / 180, e = (40.5 + (Math.max(S.luce.alt, 0) - 42) * .10) * Math.PI / 180;
    gl.uniform3f(pan.u.uLR, Math.sin(az) * Math.cos(e), -Math.cos(az) * Math.cos(e), Math.sin(e));
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, P.length); gl.disable(gl.BLEND);
    return at;
  }
  function cambiaQualita(n) { qualita = n; ow = Math.round(mw * Math.min(1, n + .1)); oh = Math.round(mh * Math.min(1, n + .1)); bersaglio(); misura(); }
  return { gl, disegna, camera, schermo, misura, scriviNome, cambiaQualita, get qualita() { return qualita; }, sporca() { sporco = true; }, sole };
}
