// Un luogo rumoroso che si svuota. Ogni persona diventa un fascio di righe del suo colore; le righe si assottigliano e se ne vanno.
// Non è una dissolvenza: in ogni punto c'è o la gente o il posto vuoto, mai tutte e due a metà.
// Texture: A pieno (foto o video), B vuoto, M maschera (r persona, g persona allargata, b ordine in cui spariscono le cose), P parole che passano.
import { Quadro, ridotto, telefono } from './_shared/engine/film/index.js';

export const RIGHE = 7; // file di parole
const N = telefono ? 11 : 16;
const FRAG = `
const int NR=${RIGHE};
float ordine_(float n){ return n<.5?1.:clamp((sil-(1.-n/5.))*5.,0.,1.); }
/* parole: una fila per volta, ognuna con la sua altezza e la sua velocità */
float parole(vec2 q, vec4 r, float i){ float y=(q.y-r.x)/r.y+.5; float x=fract((q.x*ris.x/ris.y+t*r.z)/(r.y*32.)+r.w); return texture(P,vec2(x,(i+clamp(y,0.,1.))/float(NR))).a; }
vec4 spl(float x){ float i=1.-x; return vec4(i*i*i,4.-6.*x*x+3.*x*x*x,4.-6.*i*i+3.*i*i*i,x*x*x)/6.; }
/* quanto di una riga resta quando il silenzio è k */
float riga(float k, float a, float aa, float q, out float kr){ kr=clamp(k*1.55-a*.55,0.,1.); float sp=mix(1.+aa,-aa,smoothstep(.06,1.,kr)); return 1.-smoothstep(sp-aa,sp+aa,q); }
void main(){
  float rq=ris.x/ris.y, rt=Bd.x/Bd.y; vec2 s=(rq>rt?vec2(1.,rt/rq):vec2(rq/rt,1.))/camera.z, c0=clamp(camera.xy,s*.5,1.-s*.5), u=(v-.5)*s+c0;
  vec4 m=texture(M,u); vec3 vuoto=texture(B,u).rgb;
  /* quanto silenzio c'è in questo punto, e in che verso scappano le righe */
  vec2 p=(u-perno)*vec2(rt,1.); float ord, W=.5, asse=u.y, px=s.y/ris.y, k; vec2 dir=vec2(p.x<0.?-1.:1.,0.);
  if(modo<1.5){
    vec2 lon=max(abs(c0-s*.5-perno),abs(c0+s*.5-perno))*vec2(rt,1.);
    ord=modo<.5 ? length(p)/length(lon) : (u.x-(c0.x-s.x*.5))/s.x; if(modo>.5) dir=vec2(-1.,0.);
    ord+=(nuvola(p*2.6+7.)-.5)*.34; k=clamp((sil*(1.17+W)-ord)/W,0.,1.);
  } else if(modo<2.5){ dir=vec2(0.,-1.); asse=u.x*rt; px=s.x*rt/ris.x; k=0.; // ufficio: ognuno ha il suo momento, vedi sotto
  } else { // aereo: le file si vuotano dal fondo, verso di noi, lungo la prospettiva
    float d=max(length(p),.03); ord=m.b+(nuvola(p*4.+3.)-.5)*.2; k=clamp((sil*(1.1+W)-ord)/W,0.,1.); dir=p/d/vec2(rt,1.); asse=atan(p.y,p.x)/6.2832*1.7; px=px*.27/d;
  }
  /* righe di spessore diverso, ciascuna con il suo ritardo */
  float r=asse*fitte+(rumore(vec2(asse*fitte*.27,3.7))-.5)*3.2, j=floor(r), f=fract(r), a=caso(vec2(j,1.7)), aa=clamp(px*fitte*2.6,.02,.9);
  float q=abs(f-.5)*2., kr, c1=riga(k,a,aa,q,kr);
  if(modo>1.5&&modo<2.5){ // sei gruppi, ciascuno a che punto è; i confini tra uno e l'altro sono morbidi
    float C[6], K[6], somma=0., peso=0.; for(int n=0;n<6;n++){ C[n]=riga(ordine_(float(n)),a,aa,q,K[n]); }
    vec2 g=u*Md*.5-.5, h=fract(g); ivec2 z=ivec2(Md)-1, b0=ivec2(floor(g)); vec4 X=spl(h.x), Y=spl(h.y);
    for(int y=0;y<4;y++) for(int x=0;x<4;x++){ int n=int(texelFetch(M,clamp((b0+ivec2(x-1,y-1))*2,ivec2(0),z),0).b*6.+.5); float w=X[x]*Y[y]*C[n]; somma+=w; peso+=w*K[n]; }
    c1=somma; kr=somma>0.?peso/somma:1.; k=kr;
  }
  vec3 c; float scuro=mix(1.,grado,1.-k);
  if(modo<.5) scuro*=mix(1.,.5,(1.-k)*(ritto>.5 ? smoothstep(.36,.02,v.y) : smoothstep(.5,.06,v.x)*smoothstep(.34,.72,v.y)));
  vec4 fila=vec4(0.); float ind=-1.; if(voci>0.&&modo<1.5) for(int i=0;i<NR;i++){ vec4 g=file[i]; if(abs(v.y-g.x)<g.y*.5){ fila=g; ind=float(i); } }
  if(kr<=.001){ c=mix(vuoto,texture(A,u).rgb*scuro,c1); if(ind>=0.) c=mix(c,vec3(.965,.957,.94),parole(v,fila,ind)*voci*(1.-m.g)); }
  else if(c1<=0.) c=vuoto;
  else {
    float L=pow(kr,1.25)*(modo<2.5&&modo>1.5?.75:.46)*(.45+a), lod=clamp(log2(L*Ad.x/float(${N})*.5+1.)-.4,0.,6.)*foto_, jit=caso(gl_FragCoord.xy); vec3 S=vec3(0.); float w=1e-4;
    for(int i=0;i<${N};i++){ float z=(float(i)+jit)/float(${N}); vec2 e=dir*L*(z*1.25-.95), h=clamp(u+e,.002,.998); float g=max(1.-textureLod(M,h,0.).g,.002); vec3 x=textureLod(A,h,lod).rgb*scuro; if(ind>=0.) x=mix(x,vec3(.965,.957,.94),parole(v+e/s,fila,ind)*voci); S+=x*g; w+=g; }
    c=S/w; c=mix(vuoto,c,c1);
  }
  c=mix(c,vuoto,m.r);
  /* il rumore pesa in basso, dove corre la riga; le luci della galleria passano finché c'è rumore */
  c*=1.-(basso*(1.-sil)+piede*sil)*(ritto>.5?smoothstep(.84,.94,v.y):smoothstep(.82,1.,v.y)); c*=1.-cielo*smoothstep(.16,.02,v.y);
  if(modo>.5&&modo<1.5) c*=1.+(1.-sil)*(.34*smoothstep(.2,0.,abs(fract(u.x*.45+t*.8)-.5))-.1);
  if(notte>0.){ float l=dot(c,vec3(.3,.6,.1)); c=mix(c,(mix(vec3(l),c,.7)*vec3(.34,.4,.56))*mix(.62,1.12,smoothstep(.75,.1,length(p-vec2(-.1,.42)))),notte); }
  o=vec4(c,1.);
}`;

export class Luogo {
  /** sez: sezione con un <canvas>; il quadro nasce quando ci si avvicina e si chiude quando ci si allontana. */
  constructor(sez, o) {
    Object.assign(this, { sez, o, s: o.s0 ?? 0, q: null }); this.tela = sez.querySelector('canvas');
    new IntersectionObserver((v) => (v[0].isIntersecting ? this._apri() : this._chiudi()), { rootMargin: '110% 0px' }).observe(sez);
  }
  /** k: quota della risoluzione piena (1 = tutta). */
  risoluzione(k) { this.k = k; const q = this.q; if (!q?.ok) return; q.dpr = (q._pieno ??= q.dpr) * k; q._misura(); }
  _apri() {
    if (this.q) return; const o = this.o, seq = o.seq; seq?.carica();
    this.q = new Quadro(this.tela, {
      texture: { A: seq || o.A, B: o.B, M: o.M, P: o.parole?.() || Object.assign(document.createElement('canvas'), { width: 2, height: 2 }) },
      valori: { sil: this.s, camera: [0.5, 0.5, 1], perno: o.perno, modo: o.modo, fitte: o.fitte || 74, grado: o.grado ?? 1, basso: o.basso ?? 0, piede: o.piede ?? 0, cielo: o.cielo ?? 0, voci: o.parole ? 1 : 0, file: (o.file || Array(RIGHE).fill([0, 0, 0, 0])).flat(), ritto: 0, notte: 0, foto_: seq ? 0 : 1 },
      frag: FRAG, continuo: !ridotto, dpr: 1.5,
    });
    if (!this.q.ok) return; if (this.k) this.risoluzione(this.k); this.pronta = this.q.pronta.then(() => { this.q?.set('sil', this.s); this.tela.classList.add('su'); });
  }
  _chiudi() {
    if (!this.q || this.o.resta) return; const via = this.q; this.q = null; via.chiudi(); const n = this.tela.cloneNode(); n.classList.remove('su'); this.tela.replaceWith(n); this.tela = n;
  }
  /** Le frasi non passano mai sopra il titolo: le file che lo toccano si tolgono. */
  _file() {
    const t = this.sez.querySelector('h1,h2'), h = this.tela.clientHeight, a = t.offsetTop / h - 0.012, b = (t.offsetTop + t.offsetHeight) / h + 0.012;
    this.q.set('file', this.o.file.flatMap((r) => (r[0] + r[1] / 2 > a && r[0] - r[1] / 2 < b ? [r[0], 0, r[2], r[3]] : r)));
  }
  disegna(s, camera, notte = 0) {
    this.s = s; const q = this.q; if (!q?.ok) return; const m = innerWidth * 1e4 + innerHeight; if (this.o.parole && q._m !== m) { q._m = m; this._file(); } q.set('sil', s); q.set('camera', [...camera]); q.set('notte', notte); q.set('ritto', innerWidth / innerHeight < 1.05 ? 1 : 0);
    q.continuo = !ridotto && s < 0.995 && !!(this.o.parole || this.o.modo === 1);
  }
}
