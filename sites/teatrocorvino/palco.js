// Teatro Corvino, il palco: un solo quadro WebGL che resta fermo per tutta la pagina.
// Le foto dei palchi combaciano. Le scene sono smontate in pezzi veri (stanza, divano, luna, onde...) e ogni cambio li muove con funi, quinte, botola e luci.
import { Quadro, Sequenza, ridotto, telefono, clamp, lerp, tratto, dolce, segui, foto, immagine } from './_shared/engine/film/index.js';
import { PEZZI, BORDI } from './pezzi.js';

const M = 'media/', N = 10, RT = 2200 / 1235, CUCITURA = 0.4985;
const lato = (n) => `${M}${n}${telefono ? '-p' : ''}.webp`;

const FRAG = `
const float RT=${RT.toFixed(6)};
const vec3 notte=vec3(.0353,.0314,.1608);
float bsx(float y){ float i=clamp((y-.21)/.683,0.,1.)*23.; int a=int(floor(i)), b=min(a+1,23); return mix(bl[a/4][a%4], bl[b/4][b%4], fract(i)); }
float bdx(float y){ float i=clamp((y-.21)/.683,0.,1.)*23.; int a=int(floor(i)), b=min(a+1,23); return mix(br[a/4][a%4], br[b/4][b%4], fract(i)); }
float ondeg(float x){ float i=clamp((x-.095)/.81,0.,1.)*15.; int a=int(floor(i)), b=min(a+1,15); float f=fract(i); return mix(on[a/4][a%4], on[b/4][b%4], f*f*(3.-2.*f)); }
/* il cerchio di luce: sulla parete e' tondo, sul pavimento si allunga */
float giu(float y){ return y<.765 ? y : .765+(y-.765)*1.7; }
float fascio(vec2 u){ vec2 p=vec2((u.x-faro.x)*RT, giu(u.y)-giu(faro.y)); float d=length(p)/max(faro.z,1e-3); return (1.-smoothstep(.955,1.,d))*(1.06-.16*d*d)+.05*exp(-max(d-1.,0.)*5.); }
vec4 leggi(int z, vec2 a, vec2 dx, vec2 dy){ if(z==1) return textureGrad(Z1,a,dx,dy); if(z==2) return textureGrad(Z2,a,dx,dy); if(z==3) return textureGrad(Z3,a,dx,dy); return textureGrad(Z4,a,dx,dy); }
vec3 pezzi(vec3 c, vec2 u, vec2 dx, vec2 dy, float davanti){
  for(int i=0;i<${N};i++){ vec4 T=pT[i], X=pX[i]; if(T.z<=.001) continue; float z=X.x; bool av=z>9.; if(av!=(davanti>.5)) continue; int k=int(z)-(av?10:0); vec4 S=pS[i], A=pA[i]; if(u.y>X.y) continue;
    vec2 l=(u-S.xy-T.xy)/S.zw;
    if(X.z>.5 && l.y<.02 && u.y>.2){ for(int j=0;j<2;j++){ float d=abs(l.x-(j==0?.14:.86))*S.z*RT; float f=smoothstep(.0021,.0012,d); c=mix(c, vec3(.55,.39,.22)*(.62+.38*sin((u.y-T.y)*1500.+d*2600.))*max(T.w,.35), f); } }
    if(l.x<0.||l.x>1.||l.y<0.||l.y>1.) continue;
    vec2 q=l; float st=1.; if(X.w>0.){ q.x+=sin(l.y*9.+t*6.)*.012*X.w; float e=X.w*(.05+.045*sin(l.x*7.+t*2.)+.03*sin(l.x*19.-t*3.)); st=smoothstep(e,e+.012,l.y); }
    vec4 s=leggi(k, A.xy+clamp(q,.002,.998)*A.zw, dx/S.zw*A.zw, dy/S.zw*A.zw); if(X.w>0.) { float z=l.x*8.+.55*sin(l.x*5.3+l.y*1.7)+.22*sin(l.y*3.1+t*2.2), a1=.5+.5*sin(z*3.7+1.4*sin(z*1.3)), a2=.5+.5*sin(z*8.9+2.*sin(z*2.1)+l.y*1.2), om=min(X.w,1.)*(.3*a1*a1*a1+.13*a2*a2)*mix(1.,.45,l.y); s.rgb*=vec3(1.-.62*om,1.-1.5*om,1.-1.35*om)*(1.+.1*min(X.w,1.)*(1.-a1)); }
    c=mix(c, s.rgb*T.w, s.a*T.z*st); }
  return c; }
float piove(vec2 u){ float s=0.; for(int i=0;i<3;i++){ float k=float(i), n=150.+k*70., g=floor(u.x*n+u.y*2.), r=caso(vec2(g,k*7.)), y=fract(u.y*(2.2-k*.3)-t*(1.9+r*.7+k*.25)*-1.*-1.+r*37.), f=abs(fract(u.x*n+u.y*2.)-.5); s+=step(.35,r)*smoothstep(.42,.05,f)*smoothstep(0.,.05,y)*smoothstep(.13,.05,y)*(.75-k*.18); } return s; }
void main(){
  vec2 u=(v-inq.xy)*vec2((ris.x/ris.y)/RT,1.)/inq.z+.5, dx=dFdx(u), dy=dFdy(u), w=clamp(u,0.,1.);
  float fs=fascio(u)*faro.w; vec3 luceF=vec3(1.1,1.03,.9);
  /* la stoffa si muove: chi la tocca la sposta, le pieghe seguono */
  float yc=clamp((u.y-.205)/.69,0.,1.), peso=pow(yc,1.5), sp=ondeg(u.x)*peso; float piega=(ondeg(u.x+.012)-ondeg(u.x-.012))/.024*peso; vec2 us=vec2(w.x-sp,w.y);
  vec3 ms=textureGrad(M,w,dx,dy).rgb, p=textureGrad(P,w,dx,dy).rgb;
  /* sala: muro oltre la foto, platea che scende nel buio */
  vec3 muro=mix(textureLod(P,vec2(clamp(u.x,.004,.996),clamp(u.y,.035,.9)),4.).rgb, textureLod(P,vec2(w.x,.035),4.).rgb, step(u.y,.03)); float oltre=max(-u.y,0.)*6.+max(abs(u.x-.5)-.5,0.)*RT*2.6;
  float dentroFoto=smoothstep(0.,.012,u.y)*smoothstep(-.001,.004,u.x)*(1.-smoothstep(.996,1.001,u.x)); vec3 c=mix(muro*exp(-oltre), p, dentroFoto); 
  vec3 tintaSala=mix(vec3(.55,.66,1.2), vec3(1.), smoothstep(.12,.8,casa)); c=c*(casa*tintaSala+fs*luceF*.85); c+=notte*(1.-exp(-oltre*1.3))*.9; c=mix(c, notte, smoothstep(.925,1.,u.y));
  float g=ms.g; bool zona=g>.003||ms.r>.003;
  if(zona && u.y>0. && u.y<1.){
    float k0=1.-smoothstep(.0,.05,apre), k1=smoothstep(.95,1.,apre), L=bsx(u.y), R=bdx(u.y);
    vec3 msS=textureGrad(M,us,dx,dy).rgb; float in1=smoothstep(L-.0007,L+.0007,us.x)*(1.-smoothstep(R-.0007,R+.0007,us.x))*step(.0008,R-L)*g, m=mix(in1, msS.r*step(.001,ms.r+g), k1);
    vec3 st=p;
    if(g>.003 && m<.999){
      vec2 fu=(us-vec2(.084375,.188889))/vec2(.83125,.722222); vec3 f=texture(F,clamp(fu,.001,.999)).rgb; st=mix(f, textureGrad(C,us,dx,dy).rgb, k0); st=mix(st, textureGrad(P,us,dx,dy).rgb, k1); st=mix(p,st,g);
      /* il nome dipinto sulla stoffa si stringe con lei */
      if(dip.w>.001 && apre<.93){ bool sx=us.x<${CUCITURA}; float xm=sx ? .095+(us.x-.095)/max(L-.095,.02)*${(CUCITURA - 0.095).toFixed(4)} : .905-(.905-us.x)/max(.905-R,.02)*${(0.905 - CUCITURA).toFixed(4)};
        float lum=dot(st,vec3(.2,.3,.5)); vec2 q=(vec2(xm+(lum-.25)*.0035,us.y)-.5)*vec2(dip.z*RT/(ris.x/ris.y),dip.z)+dip.xy; if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){ float a=texture(T,q).a*dip.w*g; vec3 v2=vec3(1.,.935,.8)*clamp(.5+1.9*lum,.4,1.05); st=mix(st, v2, a*.96); } }
      st*=clamp(1.-piega*1.15,.55,1.4); st*=casa*mix(vec3(.6,.7,1.15),vec3(1.),smoothstep(.12,.8,casa))+fs*luceF;
      st*=1.-.55*step(.0008,R-L)*(1.-k1)*max(smoothstep(L-.012,L,us.x)*step(us.x,L+.001),smoothstep(R+.012,R,us.x)*step(R-.001,us.x))*.6;
    } else st=c;
    vec3 inn=vec3(0.);
    if(m>.001){
      vec3 b=vec3(0.); if(riv<2.){ vec3 k=textureGrad(K,w,dx,dy).rgb; vec2 so=vec2((w.x-.5)*.075, .02); float om=textureLod(M,w-so,2.6).b*(1.-ms.b)*step(w.y,.775); b=k*(amb+fs*luceF*1.12*(1.-.62*om)); }
      if(riv>0.){ vec3 s=p*base;
        if(lastre.x>0.) s=mix(s,textureGrad(S1,w,dx,dy).rgb,lastre.x); if(lastre.y>0.) s=mix(s,textureGrad(S2,w,dx,dy).rgb,lastre.y); if(lastre.z>0.) s=mix(s,textureGrad(S3,w,dx,dy).rgb,lastre.z); if(lastre.w>0.) s=mix(s,textureGrad(S5,w,dx,dy).rgb,lastre.w);
        if(bot.w>.002){ float a=(u.y-bot.y)/.05, h=bot.z*(.93+.12*a)*bot.w; float d=smoothstep(.0,.03,a)*(1.-smoothstep(.97,1.,a))*(1.-smoothstep(h-.0012,h+.0012,abs(u.x-bot.x))); vec3 fondo=mix(vec3(.85,.5,.2), vec3(.03,.015,.03), smoothstep(0.,.75,a)); s=mix(s, fondo, d); s+=vec3(.5,.28,.1)*bot.w*(1.-d)*exp(-max(abs(u.x-bot.x)-h,0.)*26.-max(bot.y-u.y,0.)*15.-max(u.y-bot.y-.05,0.)*40.)*.35; }
        s=pezzi(s,u,dx,dy,0.);
        if(pioggia>.002){ float z=smoothstep(.31,.36,u.x)*(1.-smoothstep(.66,.72,u.x))*smoothstep(.2,.24,u.y)*(1.-smoothstep(.86,.9,u.y)); vec2 om=(u-vec2(.513,.72))/vec2(.052,.15); z*=1.-.85*(1.-smoothstep(.75,1.,length(om))); s+=vec3(1.,.93,.82)*piove(u)*z*pioggia*.42; }
        inn = riv<=1. ? mix(b, s, clamp(fs,0.,1.)*smoothstep(0.,.25,riv)) : mix(mix(b,s,clamp(fs,0.,1.)), s, riv-1.); }
      else inn=b;
    }
    c=mix(st, inn, m);
  }
  if(riv>1.) c=pezzi(c,u,dx,dy,1.);
  o=vec4(clamp(c,0.,1.),1.); }`;

const vuota = () => { const c = document.createElement('canvas'); c.width = c.height = 2; return c; };
const io = dolce, su = (t) => 1 - (1 - t) ** 3, giuE = (t) => t * t * t;
/** Arriva, passa di poco e si assesta: un pezzo appeso o spinto a mano. */
const posa = (t, f = 1) => (t >= 1 ? 1 : t <= 0 ? 0 : 1 - Math.exp(-6.2 * t) * Math.cos(7.5 * t * f) * (1 - t * t));

export function creaPalco(tela) {
  const telo = new Sequenza(M + (telefono ? 'telo-m' : 'telo'), {}); const scritta = vuota();
  const q = new Quadro(tela, {
    dpr: 1.5, frag: FRAG,
    texture: { P: lato('palco'), C: M + 'chiuso.webp', F: telo, M: lato('maschere'), K: lato('compagnia'), T: scritta, S1: vuota(), S2: vuota(), S3: vuota(), S5: vuota(), Z1: vuota(), Z2: vuota(), Z3: vuota(), Z4: vuota() },
    valori: { inq: [0.5, 0.43, 0.86], apre: 0, casa: 1, amb: 0.03, base: 1, riv: 0, faro: [0.5, 0.6, 0.12, 0], lastre: [0, 0, 0, 0], bot: [0.5, 0.8, 0.07, 0], pioggia: 0, dip: [0.5, 0.43, 0.86, 0],
      bl: Array(24).fill(CUCITURA), br: Array(24).fill(CUCITURA), on: Array(16).fill(0), pA: Array(N * 4).fill(0), pS: Array(N * 4).fill(0), pT: Array(N * 4).fill(0), pX: Array(N * 4).fill(0) },
  });
  const P = { q, telo, scritta, inq: [0.5, 0.43, 0.86], apre: 0, visto: 0 };
  telo.cambia = (p) => { P.visto = p; };

  /* ---------- media delle scene: prima quelli della scena piu' vicina, due alla volta ---------- */
  const pronte = {}, SERVE = [['Z1', 'S1'], ['Z2', 'S2'], ['Z3', 'S3'], ['Z4'], ['Z3', 'S5']], FILE = { Z1: 'pezzi1', Z2: 'pezzi2', Z3: 'pezzi3', Z4: 'pezzi4', S1: 's1', S2: 's2', S3: 's3', S5: 's5-vuoto' }; let avviate = false;
  const arrivo = [0, 0, 0, 0, 0], pronta = (i) => SERVE[i].every((n) => pronte[n]);
  P.carica = () => {
    if (avviate || !q.ok) return; avviate = true; const prese = new Set();
    const uno = async () => { for (;;) { const ord = [0, 1, 2, 3, 4].sort((a, b) => Math.abs(a - 0.1 - P.stato.pos) - Math.abs(b - 0.1 - P.stato.pos)), n = ord.flatMap((i) => SERVE[i]).find((k) => !prese.has(k)); if (!n) return; prese.add(n); await q.texture(n, lato(FILE[n])); pronte[n] = true; } };
    uno(); uno();
  };

  /* ---------- stoffa: sedici pendoli in fila ---------- */
  const X = new Float32Array(16), V = new Float32Array(16); let quieta = 0;
  /** Spinge la stoffa nel punto x (0..1 della foto) con una velocità. */
  P.tocca = (x, forza) => { for (let i = 0; i < 16; i++) { const d = (0.095 + i * 0.054 - x) / 0.06; V[i] += clamp(forza, -1.6, 1.6) * Math.exp(-d * d) * 0.16; } quieta = 0; };
  P.soffio = (f) => { for (let i = 0; i < 16; i++) V[i] += f * Math.sin(i * 1.7) * 0.05; quieta = 0; };
  function stoffa(dt, t) {
    if (ridotto) return false; let e = 0; const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n;
    for (let k = 0; k < n; k++) for (let i = 0; i < 16; i++) { const v = i ? X[i - 1] : 0, z = i < 15 ? X[i + 1] : 0; V[i] += (-26 * X[i] + 34 * (v + z - 2 * X[i])) * h; V[i] *= Math.exp(-1.5 * h); X[i] = clamp(X[i] + V[i] * h, -0.05, 0.05); if (!i || i === 15) X[i] *= 0.6; e += Math.abs(V[i]); }
    return e > 0.004;
  }

  /* ---------- cambi di scena ---------- */
  let lista = [];
  const pz = (nome, { x = 0, y = 0, a = 1, l = 1, clip = 2, funi = 0, strappo = 0, davanti = 0 } = {}) => { if (a <= 0.001 || lista.length >= N) return; lista.push([PEZZI[nome], x, y, a, l, clip, funi, strappo, davanti]); };
  const S = { lastre: [0, 0, 0, 0], base: 1, pioggia: 0, bot: [0.5, 0.8, 0.07, 0], casa: 0.6 };
  const T = tratto;
  /** Ogni scena sa entrare (e: 0 fuori, 1 a posto) e uscire (u: 0 a posto, 1 fuori). */
  const SCENE = [
    (e, u, t) => { // piove in salotto: spenta la pioggia, l'uomo scende dalla botola, il divano va in quinta, la stanza vola in soffitta
      const l = 1 - 0.42 * T(u, 0, 0.14); S.lastre[0] = pronte.S1 ? (1 - T(u, 0.02, 0.14)) * T(e, 0.5, 1) : 0; S.pioggia = (1 - T(u, 0, 0.1)) * e; S.base = Math.min(S.base, lerp(1, 0.5, T(u, 0, 0.2))); if (S.lastre[0] === 1) return;
      const b = io(T(u, 0.1, 0.2)) * (1 - io(T(u, 0.62, 0.72))); if (b > 0) S.bot = [0.518, 0.802, 0.072, b];
      const v = T(u, 0.5, 1); pz('stanza', { y: v > 0 ? 0.012 * Math.sin(Math.min(v * 9, Math.PI)) - 0.8 * giuE(v) : 0, l, funi: 1 });
      const d = io(T(u, 0.16, 0.66)); pz('divano', { x: -0.44 * d, y: -0.0015 * Math.abs(Math.sin(d * 40)) * (d < 1 ? 1 : 0), l }); pz('uomo', { y: 0.34 * io(T(u, 0.2, 0.62)), l, clip: 0.852 });
    },
    (e, u, t) => { // il bosco: scende dalla soffitta e scorre sulle quinte
      const l = lerp(0.5, 1, T(e, 0.7, 1)) * (1 - 0.35 * T(u, 0, 0.14)); S.lastre[1] = pronte.S2 ? T(e, 0.84, 0.98) * (1 - T(u, 0, 0.12)) : 0; S.base = Math.min(S.base, e < 1 ? lerp(0.5, 0.3, T(e, 0, 0.3)) : lerp(0.3, 0.16, u)); if (S.lastre[1] === 1) return;
      pz('medi', { y: -0.75 * (1 - su(T(e, 0, 0.45))) - 0.8 * giuE(T(u, 0.45, 0.95)), l: l * 0.92 }); pz('luna', { y: -0.62 * (1 - posa(T(e, 0.12, 0.62))) - 0.62 * giuE(T(u, 0.55, 1)), l, funi: 1 });
      pz('appesi', { y: -0.36 * (1 - posa(T(e, 0.28, 0.76), 1.2)) - 0.4 * giuE(T(u, 0.3, 0.75)), l });
      pz('sx', { x: -0.36 * (1 - posa(T(e, 0.36, 0.86), 0.8)) - 0.36 * io(T(u, 0.08, 0.55)), l }); pz('dx', { x: 0.36 * (1 - posa(T(e, 0.42, 0.92), 0.8)) + 0.36 * io(T(u, 0.16, 0.62)), l });
    },
    (e, u, t) => { // qualcuno si e' alzato: buio, il tavolo sale dalla botola, poi scatta il riflettore
      const k = T(e, 0.78, 0.9); let acceso = e >= 1 ? 1 : k <= 0 ? 0 : k < 0.18 ? 0.8 : k < 0.36 ? 0.05 : k < 0.5 ? 0.9 : k < 0.62 ? 0.25 : 1; if (u > 0) acceso = u < 0.05 ? 1 : u < 0.08 ? 0.3 : u < 0.1 ? 0.8 : 0;
      S.lastre[2] = pronte.S3 ? acceso : 0; S.base = Math.min(S.base, u > 0 ? lerp(0.14, 0.4, T(u, 0.3, 1)) : 0.14); if (acceso === 1 && pronte.S3) return;
      const b = Math.max(io(T(e, 0.12, 0.3)) * (1 - io(T(e, 0.7, 0.78))), io(T(u, 0.1, 0.2)) * (1 - io(T(u, 0.62, 0.74)))); if (b > 0) S.bot = [0.532, 0.806, 0.112, b];
      pz('tavolo', { y: 0.24 * (1 - io(T(e, 0.26, 0.68))) + 0.24 * io(T(u, 0.18, 0.62)), l: lerp(0.42, 1, acceso), clip: 0.856, a: T(e, 0.24, 0.26) * (1 - T(u, 0.62, 0.64)) });
    },
    (e, u, t) => { // mare di compensato: cade il fondale, le onde scorrono in versi opposti, la balena sale
      const viva = ridotto ? 0 : T(e, 0.7, 1) * (1 - T(u, 0, 0.1)), L = lerp(0.62, 1, T(e, 0.1, 0.7)) * (1 - 0.2 * T(u, 0, 0.2)); if (u <= 0) S.base = Math.min(S.base, lerp(0.4, 0.8, T(e, 0, 0.5)));
      const cade = T(u, 0.6, 0.9); if (cade < 1) pz('fondale', { y: -0.56 * (1 - posa(T(e, 0, 0.36), 1.1)) + 0.62 * giuE(cade), l: L, clip: 0.79, strappo: cade > 0 ? Math.min(1, cade * 5) : 0 });
      pz('sole', { y: -0.42 * (1 - posa(T(e, 0.42, 0.86))) - 0.42 * giuE(T(u, 0.05, 0.42)) + viva * 0.003 * Math.sin(t * 0.5), l: L }); pz('spruzzo', { y: -0.4 * (1 - posa(T(e, 0.74, 1), 1.2)) - 0.42 * giuE(T(u, 0, 0.3)), l: L });
      pz('onde3', { x: -0.78 * (1 - su(T(e, 0.16, 0.5))) - 0.78 * io(T(u, 0.34, 0.68)) + viva * 0.005 * Math.sin(t * 0.8), l: L * 0.96 });
      pz('balena', { y: 0.42 * (1 - posa(T(e, 0.52, 0.96), 0.7)) + 0.42 * io(T(u, 0.04, 0.34)) + viva * 0.007 * Math.sin(t * 0.8 + 0.6), x: viva * 0.003 * Math.sin(t * 0.4), l: L, clip: 0.8 });
      pz('onde2', { x: 0.7 * (1 - su(T(e, 0.24, 0.6))) + 0.7 * io(T(u, 0.3, 0.64)) + viva * -0.007 * Math.sin(t * 0.8 + 1), l: L }); pz('onde1', { x: -0.74 * (1 - su(T(e, 0.3, 0.68))) - 0.74 * io(T(u, 0.26, 0.6)) + viva * 0.008 * Math.sin(t * 0.8 + 2), l: L });
      pz('davanti', { y: 0.17 * (1 - su(T(e, 0.42, 0.72))) + 0.17 * io(T(u, 0.14, 0.44)) + viva * 0.0015 * (1 + Math.sin(t * 0.8 + 3)), l: L, clip: 0.909, davanti: 1 });
    },
    (e, u, t) => { // cento fili: il telo rosa e' caduto, dietro era gia' tutto rosso; entra la danzatrice
      S.lastre[3] = pronte.S5 ? io(T(e, 0.0, 0.16)) : 0; const s = T(e, 0.52, 1), x = 1 - su(s); pz('danza', { x: -0.36 * x, y: 0.05 * x - 0.07 * Math.sin(Math.PI * clamp(su(s))) + (ridotto ? 0 : T(e, 0.9, 1) * 0.0035 * Math.sin(t * 0.9)), a: T(e, 0.5, 0.54) });
    },
  ];
  // dove finisce l'uscita e comincia l'entrata, per ogni cambio (si sovrappongono quando i macchinisti possono lavorare insieme)
  const GIRO = [[0.62, 0.47], [0.6, 0.42], [0.42, 0.3], [0.92, 0.55]];
  /** pos 0..4: intero = scena ferma, in mezzo = cambio in corso. */
  function monta(pos, t, dt) {
    lista = []; S.lastre = [0, 0, 0, 0]; S.base = 1; S.pioggia = 0; S.bot = [0.5, 0.8, 0.07, 0]; const i = Math.min(4, Math.floor(pos + 1e-4)), k = i > 3 ? 0 : clamp(pos - i);
    // se la rete e' lenta la scena entra quando e' arrivata, con lo stesso cambio degli altri
    for (let j = 0; j < 5; j++) if (pronta(j)) arrivo[j] = Math.abs(pos - j) < 0.6 ? Math.min(1, arrivo[j] + dt / 2.6) : 1;
    if (k <= 0.0005) { if (pronta(i)) SCENE[i](ridotto ? 1 : arrivo[i], 0, t); } else { const [fine, da] = GIRO[i], u = T(k, 0, fine), e = T(k, da, 1); if (i === 3) { if (e > 0) SCENE[4](e, 0, t); if (u < 1) { const r = S.lastre[3]; SCENE[3](1, u, t); S.lastre[3] = r; } } else { if (u < 1) SCENE[i](1, u, t); if (e > 0) SCENE[i + 1](e, 0, t); } }
    S.casa = [0.62, 0.42, 0.3, 0.62, 0.5][Math.round(pos)];
  }
  const A = Array(N * 4), Bx = Array(N * 4), Ct = Array(N * 4), Dx = Array(N * 4), bl = Array(24), br = Array(24);
  function invia() {
    for (let i = 0; i < N; i++) { const l = lista[i], j = i * 4; for (let h = 0; h < 4; h++) { A[j + h] = l ? l[0].a[h] : 0; Bx[j + h] = l ? l[0].s[h] : 0; } Ct[j] = l ? l[1] : 0; Ct[j + 1] = l ? l[2] : 0; Ct[j + 2] = l ? l[3] : 0; Ct[j + 3] = l ? l[4] : 0; Dx[j] = l ? l[0].z + (l[8] ? 10 : 0) : 0; Dx[j + 1] = l ? l[5] : 0; Dx[j + 2] = l ? l[6] : 0; Dx[j + 3] = l ? l[7] : 0; }
    q.set('pA', A); q.set('pS', Bx); q.set('pT', Ct); q.set('pX', Dx); q.set('lastre', S.lastre); q.set('base', S.base); q.set('pioggia', ridotto ? 0 : S.pioggia); q.set('bot', S.bot);
  }

  /* ---------- stato del palco: chi lo usa scrive questi valori, un solo passo li manda allo shader ---------- */
  P.stato = { apre: 0, pos: 0, riv: 0, amb: 0.03, casa: 1, faro: [0.51, 0.62, 0.115, 0], dip: 1, dipInq: [0.5, 0.43, 0.86], monta: false };
  P.passo = (dt, t) => {
    const s = P.stato, mossa = stoffa(dt, t); telo.vai(s.apre, true); if (!q.ok) return;
q.set('inq', P.inq); q.set('riv', s.riv); q.set('amb', s.amb); q.set('faro', s.faro); q.set('dip', [...s.dipInq, s.dip]); if (mossa) q.set('on', Array.from(X));
    if (s.riv > 0) { if (s.pos < 0) { lista = []; S.lastre = [0, 0, 0, 0]; S.base = 1; S.pioggia = 0; S.bot = [0.5, 0.8, 0.07, 0]; } else monta(s.pos, t, dt); invia(); q.set('casa', s.casa); if (!ridotto && (S.pioggia > 0 || (s.pos > 2.6 && s.pos < 4.01))) q.sporco = true; } else q.set('casa', s.casa);
  };
  // i bordi si leggono un attimo prima di disegnare: devono essere quelli del fotogramma che si vede, non del precedente
  q.prima = () => {
    const i = clamp(P.visto) * 119, a = Math.floor(i), b = Math.min(119, a + 1), f = i - a, Q = BORDI[a], R = BORDI[b]; for (let k = 0; k < 24; k++) { bl[k] = lerp(Q[0][k], R[0][k], f) / 1e4; br[k] = lerp(Q[1][k], R[1][k], f) / 1e4; }
    q.set('bl', bl); q.set('br', br); q.set('apre', P.visto);
  };
  P.casaScena = () => S.casa;
  /** Bordo del telo nella foto, alla quota y: serve alla mano che lo tira. */
  P.bordi = (y, p = P.stato.apre) => { const Q = BORDI[Math.round(clamp(p) * 119)], k = clamp((y - 0.21) / 0.683) * 23 | 0; return [Q[0][k] / 1e4, Q[1][k] / 1e4]; };
  /** Quanto deve essere aperto perche' il telo sinistro (0) o destro (1) arrivi in x. */
  P.apertura = (x, y, q_) => { const k = clamp((y - 0.21) / 0.683) * 23 | 0; let m = 0, d = 9; for (let i = 6; i < 104; i++) { const e = Math.abs(BORDI[i][q_][k] / 1e4 - x); if (e < d) { d = e; m = i; } } return m / 119; };
  P.testo = () => q.ok && q.texture('T', scritta);
  P.RT = RT; return P;
}
