// Il sito è un quaderno: ogni sezione è un foglio cucito a sinistra e lo scroll lo volta.
// La parte di pagina ancora piatta resta HTML vero, ritagliata con clip-path lungo il bordo della piega;
// il foglio che si alza (cilindro, rovescio, ombre) è uno shader su un solo canvas trasparente sopra a tutto.
import { gsap, ScrollTrigger, Quadro, clamp, lerp, tratto, segui, ciclo, vaiA, telefono, mentreVisibile } from './_shared/engine/film/index.js';

const PI = Math.PI, esa = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const FRAG = `
float sd(vec2 P){ return max(max(pag.x-P.x,P.x-pag.z),max(pag.y-P.y,P.y-pag.w)); }
vec3 rovescio(vec2 P, float luce){ vec3 c=tinta; vec2 u=(P-cam.xy)/(cam.zw-cam.xy); if(stampa>.5&&u.x>0.&&u.y>0.&&u.x<1.&&u.y<1.) c=textureLod(S,u,0.).rgb*.985;
  float g=(rumore(P*vec2(.55,.16)+9.)-.5)*.030+(rumore(P*1.3)-.5)*.030+(nuvola(P*.012)-.5)*.035; return clamp(c*luce*(1.+g),0.,1.); }
float ombra(vec2 p, float x, float R){ float s=1.5708*R; vec2 P=p+dir*(s-x); return smoothstep(R*.9,-R*1.4,sd(P)); }
vec4 uno(vec2 p){ float c=pie.x, R=pie.y, x=dot(p-pag.xy,dir)-c; bool dentro=sd(p)<0.;
  if(x<R){ // il foglio, dal più alto al più basso
    float fi, s; if(x>=0.){ float a=asin(clamp(x/R,0.,1.)); fi=PI-a; } else fi=PI; s = x>=0. ? R*fi : PI*R-x; vec2 P=p+dir*(s-x);
    if(sd(P)<0.){ float d=.86*-cos(fi)-.5*sin(fi), l=.56+.5*smoothstep(-.5,.86,d)+.10*exp(-pow((fi-2.42)/.26,2.)); if(x<0.){ float y=-x/(R*.55); l-=.06*y*exp(1.-y); } return vec4(rovescio(P,l),1.); }
    if(x>=0.){ float a=asin(clamp(x/R,0.,1.)); vec2 P1=p+dir*(R*a-x); if(sd(P1)<0.) return vec4(0.,0.,0.,.52*smoothstep(.15,1.57,a)); }
    else if(dentro){ // ombra del lembo sulla pagina ancora piatta
      vec2 q=p-vec2(.55,.8)*R*.42; float xq=dot(q-pag.xy,dir)-c; vec2 Q=q+dir*(PI*R-2.*xq); float e=max(sd(Q),0.); return vec4(0.,0.,0.,.34*exp(-e/(R*.6+4.))*smoothstep(0.,R*.8,-x+R*.2)); }
  }
  if(!dentro) return vec4(0.); float o=.44*ombra(p,x,R)*exp(-max(x-R*.55,0.)/(R*1.25+5.)); vec4 z=vec4(0.,0.,0.,o); return buco>0. ? vec4(mix(sotto,vec3(0.),o),1.)*buco+z*(1.-buco) : z; }
void main(){ float k=ris.x/largo; vec2 b=floor(v*ris); vec4 s=vec4(0.); for(int i=0;i<4;i++){ vec2 j=vec2[4](vec2(.375,.125),vec2(.875,.375),vec2(.125,.625),vec2(.625,.875))[i]; vec4 z=uno((b+j)/k); s+=vec4(z.rgb*z.a,z.a); } o=s*.25; }`;
const PIG = 'const float PI=3.14159265;\n';

export class Quaderno {
  constructor({ canvas, fogli, dorso, segue }) {
    this.fogli = fogli.map((el, i) => ({ el, i, pag: el.querySelector('.pagina'), id: el.id, verso: el.dataset.verso || '#ffffff', angolo: el.dataset.angolo || '#ffffff', giro: 0, tieni: 0, lembo: 0 }));
    this.dorso = dorso; this.segue = segue; this.ora = 0; this.vivo = true; this.sopra = false; this.stampa = null; this.fermo = /[?&]ferma\b/.test(location.search);
    const vuota = document.createElement('canvas'); vuota.width = vuota.height = 2;
    this.q = new Quadro(canvas, { trasparente: true, texture: { S: vuota }, valori: { pag: [0, 0, 1, 1], cam: [0, 0, 1, 1], pie: [9999, 10], dir: [1, 0], tinta: [1, 1, 1], sotto: [1, 1, 1], buco: 0, stampa: 0, largo: 1 }, frag: PIG + FRAG }); if (telefono) this.q.dpr = 1.5;
    document.documentElement.classList.add('sfoglia'); this.misura(); ScrollTrigger.addEventListener('refresh', () => this.misura()); addEventListener('resize', () => this.misura());
    ciclo((dt) => this._passo(dt)); if (!this.fermo) this._cade();
  }
  misura() {
    const y = scrollY, P = this.fogli[0].pag.getBoundingClientRect(); this.W = P.width; this.H = P.height; this.x0 = P.left; this.giroPx = this._sonda();
    this.fogli.forEach((f) => { f.da = f.el.getBoundingClientRect().top + y; }); this.fogli.forEach((f, i) => { const n = this.fogli[i + 1]; f.gira = n ? n.da : Infinity; f.fine = n ? n.da + this.giroPx : Infinity; f.ferma = i ? f.da + this.giroPx : 0; }); this.sporco = true;
  }
  _sonda() { const s = document.createElement('i'); s.style.cssText = 'position:absolute;visibility:hidden;height:calc(var(--g)*1svh)'; document.body.append(s); const h = s.offsetHeight; s.remove(); return h || innerHeight * 0.9; }
  /** Quota di scroll in cui il foglio è voltato per intero e la sezione è ferma. */
  quota(f) { return f.ferma + 1; }
  vai(id, durata) { const f = this.fogli.find((x) => x.id === id); if (!f) return; this.viaggio = performance.now() + 2600; const d = Math.abs(this.ora - f.i); vaiA(this.quota(f), { durata: durata ?? clamp(0.9 + d * 0.28, 1.1, 2.8) }); }
  prossima() { const f = this.fogli[Math.min(this.fogli.length - 1, this.ora + 1)]; this.vai(f.id, 1.5); }
  _passo(dt) {
    const y = scrollY; let ora = this.fogli.length - 1;
    for (const f of this.fogli) { f.giro = tratto(y, f.gira, f.fine); if (f.giro < 0.9995) { ora = f.i; break; } }
    const f = this.fogli[ora]; f.tieni = f.gira === Infinity ? 0 : tratto(y, f.ferma, f.gira); const entra = f.i ? tratto(y, f.da, f.ferma) : 1;
    if (ora !== this.ora || !this._visto) { this._visto = true; this.ora = ora; this.fogli.forEach((x) => { const v = x.i < ora ? 'girato' : x.i > ora + 1 ? 'sotto' : ''; if (x.stato !== v) { x.stato = v; x.pag.classList.toggle('girato', v !== ''); } if (x.i !== ora && x.taglio) { x.pag.style.clipPath = ''; x.taglio = false; } x.lembo = 0; }); this.segue?.cambia?.(f, this.fogli[ora + 1]); }
    // l'angolo resta un po' sollevato: dice che la pagina si volta
    const riposo = f.gira === Infinity ? 0 : (telefono ? 58 : 84) * (this.sopra ? 1.7 : 1); f.lembo = segui(f.lembo, this.vivo ? riposo : 0, 7, dt); this._piega(f, f.lembo);
    this.segue?.passo?.(f, ora, dt, entra); this.dorso?.(ora, f.giro);
  }
  _piega(f, lembo) {
    const { W, H, x0 } = this, t = f.giro, q = this.q; if (t <= 0 && lembo < 1) { if (f.taglio) { f.pag.style.clipPath = ''; f.taglio = false; } q.set('pie', [99999, 10]); q.set('buco', 0); return; }
    const an = lerp(W > H ? 0.80 : 0.72, 0.03, clamp(t * 1.12) ** 0.75), n = [Math.cos(an), Math.sin(an)], m = W * n[0] + H * n[1], R = lerp(Math.max(8, lembo * 0.2), Math.min(W, H) * (W > H ? 0.105 : 0.13), clamp(t / 0.32) ** 0.8), L = Math.max(lembo, (m + R + 8) * (t * (0.72 + 0.28 * t))), c = m - L;
    // bordo della parte ancora piatta: si cammina sul contorno della pagina e si arrotola ciò che sta oltre la piega
    const top = Math.round(f.pag.getBoundingClientRect().top), p = [], K = 26, X = (s) => (s <= 0 ? s : R * Math.sin(Math.min(s, PI * R / 2) / R)); const metti = (x, y) => { const s = x * n[0] + y * n[1] - c, d = X(s) - s; p.push(`${(x + n[0] * d).toFixed(1)}px ${(y + n[1] * d).toFixed(1)}px`); };
    metti(0, 0); for (let i = 0; i <= K; i++) metti(W * i / K, 0); for (let i = 1; i <= K; i++) metti(W, H * i / K); for (let i = 1; i <= K; i++) metti(W * (1 - i / K), H); for (let i = 1; i < K; i++) metti(0, H * (1 - i / K));
    f.pag.style.clipPath = `polygon(${p.join(',')})`; f.taglio = true;
    q.set('largo', innerWidth); q.set('pag', [x0, top, x0 + W, top + H]); q.set('dir', n); q.set('pie', [c, R]); q.set('tinta', esa(f.verso)); q.set('sotto', esa(this.fogli[f.i + 1]?.angolo || '#ffffff')); q.set('buco', t > 0 ? 0 : 1); const r = f.stampa?.() || null; q.set('stampa', r ? 1 : 0); if (r) q.set('cam', r);
  }
  /** Nuova immagine per il rovescio (il foglio marmorizzato). */
  rovescio(tela) { this.q.texture('S', tela); }
  /** Se ci si ferma a metà, la pagina cade da sola dal lato più vicino. */
  _cade() {
    let t = 0, dito = false, y = -1; const via = () => { clearTimeout(t); t = setTimeout(prova, 190); };
    const prova = () => { if (dito || performance.now() < (this.viaggio || 0)) return via(); if (Math.abs(scrollY - y) > 0.5) { y = scrollY; return via(); } const f = this.fogli[this.ora]; if (f.giro > 0.015 && f.giro < 0.985) { const su = f.giro > (this.verso > 0 ? 0.3 : 0.7); this.viaggio = performance.now() + 1100; vaiA(su ? f.fine + 1 : f.gira - 1, { durata: 0.9 }); } };
    let p = scrollY; addEventListener('scroll', () => { if (scrollY !== p) this.verso = scrollY - p; p = scrollY; via(); }, { passive: true }); addEventListener('touchstart', () => { dito = true; }, { passive: true }); ['touchend', 'touchcancel'].forEach((k) => addEventListener(k, () => { dito = false; via(); }, { passive: true }));
  }
}
