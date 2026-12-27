// Il mondo: un solo canvas dietro a tutta la pagina. Le foto hanno il fondo portato a una tinta sola, esatta: qui si compongono in rosa
// e solo alla fine si tingono, con tre punti di colore (ombra, base, luce). Fra una scena e l'altra l'oggetto affonda nella tinta e ne riemerge un altro.
import { Quadro } from './_shared/engine/film/index.js';

// fasce dell'atlante dei pezzi (y e altezza, 0..1), misure dell'atlante in unità sue: 1480 × 1722
export const FASCE = [[0, 0.14402], [0.14402, 0.1777], [0.32172, 0.27468], [0.5964, 0.09466], [0.69106, 0.15447], [0.84553, 0.15447]], ATL = [1480, 1722];

/** Lettura di una foto ferma, con i bordi che finiscono nella tinta. */
const leggi = (S) => `{ vec2 u=dove(p,${S}d); float f=fuori(u); if(f>=1.) return DA; u=clamp(u,.004,.996); return mix(textureGrad(${S},u,passoX(${S}d),vec2(0.,1./posa.z/ris.y)).rgb,DA,f); }`;

const FRAG = `
const vec3 DA=vec3(.9686,.4824,.6471), D=vec3(.73603,.15708,.00068);
float cromaRosa(float s){ return s<.65?mix(.10,.19,clamp((s-.35)/.3,0.,1.)):s<.85?mix(.19,.195,(s-.65)/.2):s<1.?mix(.195,.157,(s-.85)/.15):max(mix(.157,.078,(s-1.)/.15),.03); }
/* dal rosa delle foto alla tinta scelta: s = quanta luce, k = quanto è tinto (la scarpa bianca e la schiuma restano bianche) */
float tinto=1., bian=0.; /* solo per la tela: quanto ha già preso la tinta, e quanto è chiara da bianca */
vec3 tingi(vec3 c){ vec3 x=aLab(c); float s=x.x/D.x, k=smoothstep(.12,.82,length(x.yz)/cromaRosa(s));
  if(bagnata>0.){ float og=smoothstep(.03,.10,distance(x,D)); s=mix(s, s<1.?pow(s,1.28):1.+(s-1.)*1.9, bagnata*og); }
  float u=clamp((1.-s)/.45,0.,1.), w=clamp((s-1.)/.2,0.,1.4); vec3 q=(B+(O-B)*u+(U-B)*w)*min(s/.55,1.); q.yz*=1.+.72*u*(1.-u);
  vec3 ne=vec3(min(x.x,.99), B.yz*.12*(1.-clamp((x.x-.8)/.17,0.,1.))); vec3 f=mix(ne,q,k); if(tinto<1.) f=mix(vec3(bian,B.yz*.05),f,tinto); return daLab(f); }
vec2 dove(vec2 p, vec2 d){ return (p-posa.xy)*vec2((ris.x/ris.y)/(d.x/d.y),1.)/posa.z+.5; }
vec2 passoX(vec2 d){ return vec2((ris.x/ris.y)/(d.x/d.y)/posa.z/ris.x,0.); }
/* oltre i bordi della foto continua il fondo pieno; dove il soggetto è tagliato (bordi=0) si allunga l'ultima riga */
float fuori(vec2 u){ float b=sfuma; return max(max(bordi.x*smoothstep(b,0.,u.x), bordi.y*smoothstep(b,0.,u.y)), max(bordi.z*smoothstep(1.-b,1.,u.x), bordi.w*smoothstep(1.-b,1.,u.y))); }

vec3 cima(vec2 p){ vec2 u=dove(p,KVd), dx=passoX(KVd), dy=vec2(0.,1./posa.z/ris.y); float f=fuori(u); if(f>=1.) return DA; u=clamp(u,.002,.998);
  float vicino=smoothstep(.0,.3,(textureLod(KV,u,4.).a-.5)*2.); vec2 m=(vec2(nuvola(u*vec2(5.,4.)+vec2(t*.05,-t*.09)),nuvola(u*vec2(5.,4.)+vec2(9.2,t*.08)))-.5)*.05*vivo*(1.-vicino);
  vec3 c; if(KVd.x<KVd.y){ // verticale: la polvere si apre dalla linea della scarpa
    vec2 a=vec2(.22,.36), b=vec2(.66,.66), R=vec2(KVd.x/KVd.y,1.); float h=clamp(dot((u-a)*R,(b-a)*R)/dot((b-a)*R,(b-a)*R),0.,1.); vec2 asse=a+(b-a)*h; float r=length((u-asse)*R);
    float apri=scoppio*.62, fr=smoothstep(apri,apri-.10,r+(nuvola(u*6.)-.5)*.22); vec2 w=mix(asse+(u-asse)/max(scoppio,.25),u,smoothstep(.6,1.,scoppio)); vec4 k=textureGrad(KV,clamp(w+m,0.,1.),dx,dy); vec4 q=textureGrad(KV,u,dx,dy); float s=smoothstep(.35,.65,(q.a-.5)*2.); c=mix(mix(DA,k.rgb,fr*(1.-smoothstep(.2,.5,(k.a-.5)*2.)*(1.-s))),q.rgb,s); }
  else { c=texture(P,u).rgb; if(mescola>0.) c=mix(c,textureGrad(KV,u+m,dx,dy).rgb,mescola); }
  return mix(c,DA,f); }
vec3 vasca(vec2 p){ vec2 u=dove(p,Vd); float sotto=smoothstep(.965,.99,u.y); u=clamp(u,.004,.996); vec3 c=texture(V,u).rgb; vec2 dx=passoX(Vd), dy=vec2(0.,1./posa.z/ris.y); if(ferma.x>0.) c=mix(c,textureGrad(VI,u,dx,dy).rgb,ferma.x); if(ferma.y>0.) c=mix(c,textureGrad(VF,u,dx,dy).rgb,ferma.y); if(sotto>0.) c=mix(c,vec3(.806,.311,.463),sotto); return c; }
const vec2 F[6]=vec2[6](${FASCE.map((f) => `vec2(${f[0].toFixed(5)},${f[1].toFixed(5)})`).join(',')});
vec3 pezzi(vec2 p){ vec3 c=DA; int ordine[6]=int[6](4,3,1,2,5,0);
  for(int n=0;n<6;n++){ int i=ordine[n]; vec4 k=PZ[i]; if(k.z<=0.) continue; vec2 q=(p-k.xy)*css/unita; float co=cos(k.w), si=sin(k.w); q=vec2(q.x*co+q.y*si,-q.x*si+q.y*co); if(abs(q.x)>738.||abs(q.y)>F[i].y*861.-2.) continue;
    vec2 u=vec2(q.x/1480.+.5, F[i].x+F[i].y*.5+q.y/1722.); vec4 s=textureGrad(PZT,u,vec2(css.x/ris.x/unita/1480.,0.),vec2(0.,css.y/ris.y/unita/1722.)); c=mix(c,s.rgb,smoothstep(.1,.9,(s.a-.5)*2.)*k.z); }
  return c; }
/* la tela si tinge per capillarità: il fronte segue i fili, si scurisce sul bordo, e ogni tocco è una goccia in più */
vec3 tela(vec2 p){ vec2 u=dove(p,TEd); vec3 c=textureGrad(TE,clamp(u,.002,.998),passoX(TEd),vec2(0.,1./posa.z/ris.y)).rgb, x=aLab(c); float asp=ris.x/ris.y; vec2 q=vec2(p.x*asp,p.y);
  vec2 r=vec2(u.x*1.777*.82-u.y*.57, u.x*1.777*.57+u.y*.82); float grana=aLab(textureLod(TE,clamp(u,.002,.998),2.5).rgb).x-.70;
  float n=(nuvola(q*3.1)-.5)*.40+(nuvola(q*11.)-.5)*.10+(nuvola(r*vec2(120.,9.))-.5)*.11+(nuvola(r*vec2(8.,100.)+3.)-.5)*.09+grana*.30;
  float w=fronte-(1.-p.y)+n; for(int i=0;i<6;i++){ vec4 g=GO[i]; if(g.z<=0.) continue; w=max(w, g.z-length(q-vec2(g.x*asp,g.y))+n*.42*min(g.z*7.,1.)); }
  float orlo=exp(-pow((w-.060)/.034,2.)), umido=smoothstep(-.09,0.,w)*(1.-smoothstep(0.,.05,w));
  tinto=smoothstep(0.,.062,w); bian=clamp(.95*pow(x.x/D.x,.85),0.,.985)-umido*.06; x.x*=1.-orlo*.13; return daLab(x); }
/* il passo: prima è tinta solo la scarpa, poi il colore sale nella stoffa dei pantaloni (la maschera sta nell'alfa della foto) */
vec3 cammina(vec2 p){ vec2 u=dove(p,PAd); float f=fuori(u); if(f>=1.) return DA; u=clamp(u,.004,.996); vec4 c=textureGrad(PA,u,passoX(PAd),vec2(0.,1./posa.z/ris.y)); vec3 x=aLab(c.rgb); float k=smoothstep(.1,.9,(c.a-.5)*2.);
  if(k>0.){ vec2 q=vec2(u.x*1.78,u.y); float n=(nuvola(q*5.)-.5)*.20+(nuvola(q*17.)-.5)*.06+(nuvola(q*vec2(190.,24.))-.5)*.045, w=salita-(1.-u.y)+n, m=smoothstep(0.,.05,w);
    bian=clamp(.96*pow(x.x/D.x,.42),0.,.97)-.05*smoothstep(-.07,0.,w)*(1.-m); x.x*=1.-k*.12*exp(-pow((w-.05)/.03,2.)); tinto=1.-k*(1.-m)*(1.-.85*smoothstep(cielo*2.6,cielo*.45,p.y)); }
  return mix(daLab(x),DA,f); }
vec3 scena(vec2 p){ int i=int(chi+.5); if(i==0) return cima(p); if(i==1) return vasca(p); if(i==2) return pezzi(p); if(i==3) return tela(p);
  ${['LA', 0, 'SU', 'LV', 'AL', 'PI'].map((n, k) => `if(i==${k + 4}) ${n ? leggi(n) : 'return cammina(p);'}`).join(' ')} return DA; }
void main(){ vec3 c; vec2 g=vec2(0.,giu); if(chi>9.5||linea<-.15) c=DA; else if(linea>1.15) c=scena(v-g);
  else { float asp=ris.x/ris.y, w=linea+(sin(v.x*asp*11.+t*2.1)+.6*sin(v.x*asp*27.-t*3.))*.0024, d=v.y-w;
    if(d<0.) c=scena(v-g); else { vec2 q=vec2(v.x+sin(d*70.-t*4.+v.x*14.)*.005*smoothstep(0.,.05,d), w-d*.82)-g; c=mix(DA,scena(q),.46*exp(-d*8.)); tinto=1.; }
    float ti=tinto, bi=bian; float og=smoothstep(.03,.14,distance(scena(vec2(v.x,w-.006)-g),DA)); tinto=ti; bian=bi; c=mix(c,vec3(1.,.87,.93),og*exp(-pow((d-.001)/.0028,2.))*.85); c=mix(c,vec3(.72,.18,.38),og*exp(-pow((d-.0085)/.0055,2.))*.5); }
  if(velo.z>0.) c=mix(c,DA,velo.z*smoothstep(velo.x,velo.y,v.y)); if(cielo>0.) c=mix(c,DA,.85*smoothstep(cielo*1.15,cielo*.35,v.y)*(chi>4.5?1.:tinto));
  o=vec4(tingi(c)+(caso(gl_FragCoord.xy)-.5)/255.,1.); }`;

export function creaMondo(canvas, texture) {
  return new Quadro(canvas, { frag: FRAG, texture: { KV: null, P: null, V: null, VI: null, VF: null, PZT: null, TE: null, LA: null, PA: null, SU: null, LV: null, AL: null, PI: null, ...texture },
    valori: { B: [0, 0, 0], O: [0, 0, 0], U: [0, 0, 0], chi: 10, posa: [0.5, 0.5, 1], bordi: [1, 1, 1, 1], sfuma: 0.03, linea: 1.3, giu: 0, mescola: 0, scoppio: 1, vivo: 0, bagnata: 0, ferma: [0, 0], velo: [0, 1, 0], cielo: 0,
      PZ: new Array(24).fill(0), css: [1, 1], unita: 1, fronte: 0, salita: 0, GO: new Array(24).fill(0) } });
}
