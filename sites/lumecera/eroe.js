// La candela gigante della prima schermata: è una fotografia. Il WebGL fa solo la luce, la traslucenza e il consumo:
// l'orlo fotografato scende, il corpo resta fermo e il nome stampato sulla cera viene mangiato dall'alto.
import { Tela, TESTA, CERA, lim, tra, dolce, esa } from './cera.js';
const FRAG = TESTA + `
uniform sampler2D uTesto, uMuro, uFoto; uniform vec3 uParete, uInk; uniform vec4 uTx;
uniform float uX, uR, uTop, uTop0, uFl, uLit;
` + CERA.slice(CERA.indexOf('vec4 fiamma('), CERA.indexOf('vec4 candela(')) + `
vec2 spec(vec2 a){ a=abs(mod(a,2.)-1.); return a; }
// x e v in raggi: v=0 è il punto più alto dell'orlo. La foto copre 1.0442 raggi per lato e 2.3 in altezza.
vec4 foto(float x, float v){ return texture2D(uFoto,vec2(.5+x*.47881,(v+.1903)/2.3009)); }
void main(){
  vec2 p=gl_FragCoord.xy/uRes.y; float asp=uRes.x/uRes.y;
  vec2 g=p*vec2(.72,.9)+.13; float e=.0025;
  float m=texture2D(uMuro,spec(g)).r-.5, mx=texture2D(uMuro,spec(g+vec2(e,0.))).r-.5, my=texture2D(uMuro,spec(g+vec2(0.,e))).r-.5;
  vec2 base=vec2(uX+.004*uR,uTop+.078*uR), dv=p-base-vec2(0.,uFl*.40); float d=length(dv);
  float fl=uLit*uLuce, luce=fl*(.62*exp(-d*d*6.)+.42*exp(-d*1.7));
  vec3 k=uParete*(1.+m*.6)*(.95+.07*p.y-.05*abs(p.x-asp*.35)/asp);
  k=mix(k,k*vec3(1.08,1.22,1.18)+vec3(.11,.14,.05),luce);
  k+=dot(vec2(mx-m,my-m),normalize(dv+1e-4))*(-2.6)*luce*vec3(1.,.8,.5);
  float sx=abs(p.x-uX-.085-.05*(uTop-p.y)), om=smoothstep(uR+.07,uR-.07,sx)*smoothstep(uTop+.05,uTop-.14,p.y);
  k*=1.-.26*om*(1.-min(luce*1.3,.85));

  float x=(p.x-uX)/uR, v=(uTop-p.y)/uR, giu=(uTop0-uTop)/uR; vec4 o=vec4(0.);
  if(abs(x)<1.04&&v>-.19){
    vec4 a=foto(x,v);
    float w=v+giu; w=abs(mod(w-.62,2.9)-1.45); w=2.07-w;            // più giù della foto si torna indietro, senza stacchi
    vec4 b=foto(x,w); float z=smoothstep(.30,.66,v);
    vec3 c=mix(a.rgb,b.rgb,z); float al=mix(a.a,b.a,smoothstep(.36,.5,v));
    float xx=clamp(x,-1.,1.), s=sqrt(1.-xx*xx), labbro=.172*(.62+.38*s);
    float cera=smoothstep(-.012,.03,v-.004-.11*(1.-s))*smoothstep(.0,.05,al);
    // cera color burro, meno luce ai lati, il muro corallo che rimbalza sui bordi
    float lu=dot(c,vec3(.3,.55,.15));
    vec3 q=c*vec3(1.03,.915,.775); q*=(.80+.19*s)*(1.-.08*smoothstep(.4,2.2,v));
    q=mix(q,q*vec3(1.06,.76,.64),.62*pow(1.-s,1.35));
    // traslucenza: la fiamma accende la cera da dentro, forte sotto l'orlo e via via più rossa
    float sotto=max(v-labbro,0.), den=fl*(.78*exp(-sotto*3.)+.34*exp(-sotto*.8))*(.45+.55*exp(-x*x*1.5));
    vec3 vivo=mix(vec3(1.13,.965,.68),vec3(1.10,.80,.52),smoothstep(0.,.9,sotto))*(lu*lu*.55+.49);
    q=mix(q,vivo,clamp(den,0.,.9)*cera);
    // la conca: luce diretta della fiamma sulle bolle e sul bordo interno
    float conca=smoothstep(labbro+.004,labbro-.012,v)*cera, dd=length(vec2(x+.02,(v-.12)*3.2));
    q=mix(q,q*vec3(1.14,.945,.74)+vec3(.20,.12,.06)*exp(-dd*dd*2.6),conca*fl);
    // il nome: inchiostro piatto sulla cera, il colore della foto passa sotto
    float u=asin(xx); vec2 t=vec2((u*uR-uTx.x)/uTx.z+.5,.5-(p.y-.10*uR*(1.-s)-uTx.y)/uTx.w);
    if(t.x>0.&&t.x<1.&&t.y>0.&&t.y<1.){ float ink=texture2D(uTesto,t).r*smoothstep(labbro+.012,labbro+.05,v); q=mix(q,uInk*(.55+.6*lu)+vec3(.20,.03,.0)*den*.5,ink*.94); }
    q=mix(c*mix(vec3(1.),vec3(1.1,.8,.55),fl*.6),q,cera);
    o=vec4(min(q,1.)*al,al);
  }
  vec4 ff=fiamma(p,base,uFl*(.25+.75*uLit),2.); o=sopra(o,ff*min(uLit*1.4,1.));
  vec3 al=vec3(1.,.62,.25)*fl*.17*exp(-pow(length(dv*vec2(1.3,.9))/(uFl*.62),2.));
  gl_FragColor=vec4(o.rgb+k*(1.-o.a)+al*(1.-.5*o.a),1.);
}`;
export function creaEroe(tela, im) {
  const nome = document.createElement('canvas');
  const T = new Tela(tela, FRAG, { uFiamma: im.fiamma, uMuro: im.muro, uTesto: scrivi(nome), uFoto: im.foto });
  T.f('uParete', ...esa('#ea5b40')); T.f('uInk', ...esa('#4a1236'));
  const g = {};
  function geometria(p) {
    const W = innerWidth, H = tela.clientHeight || innerHeight, a = W / H, st = a < .8, me = !st && a < 1.45;
    const r0 = st ? a * .455 : me ? Math.min(.47, a * .4) : .5, top0 = st ? .625 : .605;
    const giu = dolce(tra(.02, .8, p)), poi = dolce(tra(.72, 1, p));
    // g.top è il centro dell'orlo, g.e lo schiacciamento dell'ellisse nella fotografia
    g.top = top0 - (top0 - .17) * giu - .06 * poi; g.e = .088;
    g.r = r0 * (1 + .05 * giu) + ((st ? a * .54 : Math.max(r0 * 1.2, a * .47)) - r0) * poi;
    g.x = a / 2; g.r0 = r0; g.top0 = top0; g.nome = top0 - (st ? .115 : .185);
    g.fl = (st ? .23 - .05 * tra(.05, .4, p) : .30) * (1 + .12 * poi); g.a = a; g.st = st; g.H = H;
    return g;
  }
  return {
    T, g, geometria,
    rifai() { T.aggiorna('uTesto', scrivi(nome)); },
    disegna(t, p, acc) {
      if (!T.pronta || !T.misura()) return; geometria(p);
      const s = t / 1000, fl = 1 + .05 * Math.sin(s * 7.1) * Math.sin(s * 3.3) + .03 * Math.sin(s * 13.7);
      T.f('uT', s % 1000); T.f('uLuce', fl); T.f('uX', g.x); T.f('uR', g.r); T.f('uTop', g.top + g.e * g.r); T.f('uTop0', g.top0 + g.e * g.r); T.f('uFl', g.fl); T.f('uLit', acc);
      const w = g.r0 * 1.62; T.f('uTx', 0, g.nome, w, w * .3); T.disegna();
    },
  };
}
function scrivi(c) {
  const st = innerWidth / innerHeight < .8, h = innerHeight, r = st ? innerWidth / h * .455 : .5;
  const W = Math.round(Math.min(1800, r * 1.62 * h * Math.min(1.5, devicePixelRatio || 1) * 1.15)), H = Math.round(W * .3); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
  x.font = '400 100px Overlock'; const px = 100 * (W * .94) / x.measureText('Lumecera').width; x.font = `400 ${px}px Overlock`;
  x.textAlign = 'center'; x.fillStyle = '#f00'; x.fillText('Lumecera', W / 2, H * .5 + px * .33);
  return c;
}
