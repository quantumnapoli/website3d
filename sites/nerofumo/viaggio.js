// La ripresa unica: fumo, vetri, diaframma, strada. Un solo quadro WebGL comandato dallo scroll.
import { ridotto, telefono, clamp, lerp, tratto, dolce, ciclo, Sequenza, Quadro, foto } from './_shared/engine/film/index.js';

const M = 'media/', R = 2200 / 1235;
export const verticale = () => innerWidth / innerHeight < 1.05;
/** Dove sta la foto della strada quando riempie lo schermo (o la parte sopra la fascia dei comandi). Vale per questo quadro e per il mirino. */
export function piazza(W, H, tx, ty = 0.5) { const pw = Math.max(W, H * R) * 1.03, ph = pw / R; return { x: -(pw - W) * tx, y: -(ph - H) * ty, w: pw, h: ph }; }

export const fumo = new Sequenza(M + 'fumo', {});
export const iride = new Sequenza(M + 'iride', { subito: false });

const FRAG = `
const vec3 BUIO=vec3(.0196,.0039,.0039);
#define ASP vec2(ris.x/ris.y,1.)
float rampa(float a,float b,float x){ return smoothstep(a,b,x); }

/* Il fumo vive: due letture della stessa foto che scorrono lungo la corrente e si danno il cambio, così non si stira mai. */
vec3 scenaFumo(vec2 q){
  vec2 u=(q-kvR.xy)/kvR.zw; vec4 w=texture(vento,vec2(v.x,1.-v.y))*vento_;
  float aria=texture(C,u).r*step(0.,u.x)*step(u.x,1.)*rampa(-.02,.08,u.y);
  float e=.08; vec2 p=u*vec2(4.2,2.6)+vec2(0.,t*.05);
  vec2 giro=vec2(nuvola(p+vec2(0.,e))-nuvola(p-vec2(0.,e)), -(nuvola(p+vec2(e,0.))-nuvola(p-vec2(e,0.))))/(2.*e);
  vec2 fl=(giro*.05+vec2(.004,-.03)+w.xy*vec2(.10,.12))*aria*vivo;
  float f0=fract(t*.16), f1=fract(t*.16+.5), k=abs(f0*2.-1.);
  vec3 a=texture(K,u-fl*(f0-.5)).rgb, b=texture(K,u-fl*(f1-.5)).rgb, c=mix(a,b,k);
  if(nitida<1.){ vec2 uf=vec2((u.x-taglio.x)/taglio.y,u.y)-w.xy*.03*aria; c=mix(texture(F,uf).rgb,c,nitida); }
  float n=nuvola(u*vec2(6.,3.6)+vec2(-w.x*.6,t*.10-w.y*.6)); n=pow(n,1.7);
  vec3 tinta=mix(vec3(.86,.05,.03),vec3(.42,.36,.36),rampa(.42,.74,u.x));
  c+=tinta*n*clamp(w.z,0.,1.)*aria*.75*(1.-c);
  float bordo=rampa(-.02,.17,u.y)*(1.-rampa(.9,1.03,u.y)); return mix(BUIO,c,mix(1.,bordo,sfuma));
}
/* I vetri in fila: restano al buio finché il raggio non li raggiunge. */
vec3 scenaVetri(vec2 q){
  vec2 u=(q-lenR.xy)/lenR.zw; vec3 c=texture(L,u).rgb;
  float fronte=fascio+.02*sin(u.y*9.)-.012*sin(u.y*31.), acceso=1.-rampa(fronte-.05,fronte+.012,u.x);
  float testa_=exp(-pow((u.x-fronte)/.016,2.))*exp(-pow((u.y-.522)/.012,2.))*step(fascio,.985)*step(.015,fascio);
  vec3 spento=vec3(dot(c,vec3(.3,.5,.2)))*vec3(.30,.20,.20); c=mix(spento,c*1.06,acceso)+vec3(1.,.32,.2)*testa_*.9;
  float b=rampa(0.,.16,u.y)*(1.-rampa(.84,1.,u.y)); return mix(BUIO,c,mix(1.,b,sfuma));
}
void main(){
  vec3 c=BUIO; vec2 q;
  if(fase<1.5){                              // fumo, poi dentro la lente
    if(vede<1.||ra<1.2){ q=(v-c0)/zk+c0; c=scenaFumo(q); c*=1.-spegni; }
    if(ra>0.){ // la finestra è il vetro frontale della foto, si allarga con lo zoom
      float d=length((v-c0)*ASP/(ra*vec2(1.,1.14))), m=1.-rampa(.9,1.,d); if(m>0.){ q=c0+(v-c0)*(1.-.42*pow(min(d,1.),3.)*orlo); vec3 l=scenaVetri(q); l*=1.-.6*orlo*rampa(.6,1.,d); c=mix(c,l,m*vede); } }
  } else {                                   // vetri, poi il diaframma visto davanti
    float hI=cI.z; if(spegni<1.){ q=(v-c1)/zl+c1; c=scenaVetri(q)*(1.-spegni); }
    if(hI>0.){ vec2 w=(v-cI.xy)*ASP/hI; float rr=length(w-vec2(0.,-.002)); vec2 u=w/vec2(16./9.,1.)+.5; float m=1.-rampa(.462,.494,rr);
      if(m>0.){ vec3 i=texture(I,u).rgb; float g=max(i.g,i.b);
        if(strada>0.){ float key=rampa(.05,.13,i.r-g*1.15)*(1.-rampa(foro*1.05,foro*1.12+.002,rr)); key=max(key,vetro*(1.-rampa(.258,.268,rr)));
          vec2 us=(v-stR.xy)/stR.zw; us+=(us-.5)*-.10*(1.-pieno)*pow(rr/.27,2.); vec3 s=texture(S,us).rgb*mix(.86,1.,pieno); float ombra=mix(rampa(foro*1.02,foro*.90,rr),1.,pieno); i=mix(i,s*mix(.35,1.,ombra)+vec3(g)*.55*(1.-pieno),key); }
        c=mix(c,i,m*velo); } }
  }
  o=vec4(c,1.);
}`;
/* Vento: la mano lascia una corrente (rosso e verde) e un po' di fumo nuovo (blu). */
const VENTO = { nome: 'vento', scala: 0.2, frag: `void main(){ vec2 px=1./ventod; vec4 a=texture(vento,vec2(v.x,1.-v.y)); vec2 b=v-a.xy*dt*.55; vec2 q=vec2(b.x,1.-b.y);
  vec4 c=texture(vento,q)*.5+(texture(vento,q+vec2(px.x,0.))+texture(vento,q-vec2(px.x,0.))+texture(vento,q+vec2(0.,px.y))+texture(vento,q-vec2(0.,px.y)))*.125;
  float k=min(dt*60.,3.); c.xy*=pow(.972,k); c.z*=pow(.984,k);
  vec2 A=ago.zw*ASPV,B=ago.xy*ASPV,P=v*ASPV,d=B-A; float h=clamp(dot(P-A,d)/max(dot(d,d),1e-6),0.,1.); float f=exp(-pow(length(P-A-d*h)/.11,2.));
  c.xy+=spinta*f; c.z+=min(length(spinta)*f*.55,.12); o=vec4(clamp(c.xyz,-3.,3.),1.); }`.replaceAll('ASPV', 'vec2(ris.x/ris.y,1.)') };

export const st = { s: 0, tx: 0.5, basso: 0, W: 1, H: 1 };
export let q = null;
const g = {}; // misure correnti

/** Quota d'inizio di ogni tratto, in schermi di scroll. */
export const T = { lente: 1.2, vetri: 2.85, dentro: 3.45, chiude: [3.62, 4.18], riapre: [4.72, 5.5], fuori: [4.9, 5.85], fascia: [5.9, 6.2], fine: 6.8 };

function misura(W, H) {
  const v = verticale(); st.W = W; st.H = H;
  if (v) { const pw = (0.9 * W) / 0.335, ph = pw / R; g.kv = { x: W * 0.5 - 0.695 * pw, y: H * 0.665 - 0.56 * ph, w: pw, h: ph }; } else { const pw = Math.max(W, H * R), ph = pw / R; g.kv = { x: -(pw - W) * 0.62, y: -(ph - H) * 0.55, w: pw, h: ph }; }
  g.v = v; g.asp = W / H;
  return g;
}
/** Punto della lente accesa, in frazioni di schermo: serve anche al puntino dell'attesa. */
export function lente() { return [(g.kv.x + 0.6595 * g.kv.w) / st.W, (g.kv.y + 0.604 * g.kv.h) / st.H]; }

export function crea(canvas) {
  misura(innerWidth, innerHeight);
  q = new Quadro(canvas, { texture: { F: fumo, K: foto(M + 'kv'), C: M + 'aria.webp', L: null, I: null, S: null }, passi: [VENTO],
    valori: { fase: 0, kvR: [0, 0, 1, 1], lenR: [0, 0, 1, 1], stR: [0, 0, 1, 1], c0: [0.6, 0.6], c1: [0.5, 0.5], cI: [0.5, 0.5, 0], zk: 1, zl: 1, ra: 0, vede: 0, orlo: 0, fascio: 0, spegni: 0, foro: 0, vetro: 0, strada: 0, pieno: 0, velo: 1, nitida: ridotto ? 1 : 0, vivo: ridotto ? 0 : 1, vento_: 1, sfuma: 0, taglio: telefono ? [0.4891, 0.4219] : [0, 1], ago: [0.5, 0.5, 0.5, 0.5], spinta: [0, 0] }, frag: FRAG });
  return q;
}
/** Il resto dei media arriva dopo l'apertura, nell'ordine in cui serve. */
export async function carica() { if (!q?.ok) return; await q.texture('L', foto(M + 'lenti')); iride.carica(); await q.texture('S', M + 'strada.webp'); q.texture('I', iride); }

/* La mano che muove il fumo. */
export function mano(zona) {
  let x = 0.5, y = 0.5, px = x, py = y, on = false;
  zona.addEventListener('pointermove', (e) => { const nx = e.clientX / st.W, ny = e.clientY / st.H; if (!on) { px = nx; py = ny; } x = nx; y = ny; on = true; }, { passive: true });
  zona.addEventListener('pointerleave', () => { on = false; }); zona.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') on = false; });
  if (q?.ok) q.prima = (dt) => { const viva = st.s < T.lente + 0.2 && !ridotto; q.continuo = viva; if (!viva) return; const k = on ? 1 : 0; q.set('ago', [x, y, px, py]); q.set('spinta', [clamp((x - px) / Math.max(dt, 0.008), -3, 3) * 0.32 * k * st.W / st.H, clamp((y - py) / Math.max(dt, 0.008), -3, 3) * 0.32 * k]); px = x; py = y; };
}

const espo = (a, b, k) => a * Math.pow(b / a, k); // zoom regolare all'occhio
/** Fin dove è arrivato il raggio, in frazioni della foto dei vetri. */
export const fronte = (s, v, pp) => v ? Math.max(0.3, lerp(0.05, 1.05, pp) + 0.08) : lerp(0.33, 1.06, tratto(s, 1.15, T.vetri - 0.45));
export function regia() {
  if (!q?.ok) return; const { s, W, H } = st, v = g.v, n = (r) => [r.x / W, r.y / H, r.w / W, r.h / H];
  q.set('kvR', n(g.kv)); q.set('sfuma', v ? 1 : 0);
  // vetri: su schermo largo tutti insieme, in verticale il carrello li passa uno per uno
  const pp = tratto(s, T.lente + (v ? 0.32 : -0.1), T.vetri - 0.15), rientro = dolce(tratto(s, T.vetri, T.dentro - 0.1)); let len;
  if (v) { const ph = H * 0.62, pw = ph * R, cx = lerp(lerp(0.2, 0.8, pp), 0.5486, rientro); len = { x: W * 0.5 - cx * pw, y: H * 0.44 - 0.52 * ph, w: pw, h: ph }; g.cx = cx; } else { const z = lerp(1.1, 1, dolce(tratto(s, 0.6, T.lente + 0.5))), pw = Math.max(W, H * R) * z, ph = pw / R; len = { x: (W - pw) * 0.5, y: (H - ph) * 0.5 - H * 0.02 * 0, w: pw, h: ph }; }
  // si entra attraverso la ghiera già accesa, vicinissima, poi la ripresa arretra e scopre tutta la fila
  const c0 = [(g.kv.x + 0.6423 * g.kv.w) / W, (g.kv.y + 0.6089 * g.kv.h) / H], e0 = ridotto ? 1 : dolce(tratto(s, 0.62, 1.62)), A = v ? [0.19, 0.522] : [0.235, 0.522];
  if (e0 < 1) { const w = len.w * espo(v ? 1.9 : 2.5, 1, e0), h = w / R, X = lerp(c0[0] * W, len.x + A[0] * len.w, e0), Y = lerp(c0[1] * H, len.y + A[1] * len.h, e0); len = { x: X - A[0] * w, y: Y - A[1] * h, w, h }; }
  g.len = len; g.arrivo = e0; q.set('lenR', n(len)); q.set('fascio', fronte(s, v, pp));
  const c1 = [(len.x + 0.5486 * len.w) / W, (len.y + 0.5247 * len.h) / H];
  // 1. dentro la lente
  const a = tratto(s, 0, T.lente);
  q.set('fase', s < T.lente + 0.2 ? 0 : 2); q.set('c0', c0); q.set('c1', c1);
  if (ridotto) { q.set('zk', 1); q.set('ra', a > 0.6 ? 30 : 0); q.set('vede', 1); q.set('orlo', 0); } else { const z = espo(1, 17, dolce(a) * 0.35 + a * a * 0.65); q.set('zk', z); q.set('ra', z * 0.0745 * g.kv.h / H); q.set('vede', dolce(tratto(a, 0.3, 0.72))); q.set('orlo', 1 - tratto(a, 0.8, 1)); }
  // 2. dal diaframma in fila al diaframma visto davanti
  const b = tratto(s, T.vetri, T.dentro), c = dolce(tratto(s, T.fuori[0], T.fuori[1])), hBase = v ? (W / H) * 1.04 : Math.min(1.1, g.asp * 0.68), base = v ? [0.5, 0.41] : [0.385, 0.5];
  const diag = Math.hypot(g.asp * 0.5, 0.5), hFin = (diag / 0.255) * 1.06, k2 = tratto(s, T.fuori[0], T.fuori[1]);
  let hI = 0, ci = c1; if (b > 0) { const e = dolce(b); hI = ridotto ? hBase : hBase * lerp(0.62, 1, dolce(tratto(b, 0.35, 1))); ci = base; }
  if (k2 > 0) { const e = Math.pow(k2, 1.5); hI = ridotto ? (k2 > 0.5 ? hFin * 1.2 : hBase) : espo(hBase, hFin, e); const m = dolce(tratto(k2, 0, 0.75)); ci = [lerp(base[0], 0.5, m), lerp(base[1], 0.5, m)]; }
  q.set('cI', [ci[0], ci[1], hI]); q.set('zl', ridotto ? 1 : espo(1, 13, b * b * 0.5 + dolce(b) * 0.5)); q.set('velo', ridotto ? (b > 0.5 ? 1 : 0) : dolce(tratto(b, 0.5, 0.95))); q.set('spegni', s > T.lente + 0.2 ? tratto(b, 0.3, 0.62) : 0);
  const f = s < T.chiude[0] ? 0 : s < T.riapre[0] ? lerp(0, 56, tratto(s, ...T.chiude)) : lerp(64, 119, tratto(s, ...T.riapre)); iride.vai(f / 119);
  q.set('foro', clamp(0.017 + (f - 64) * 0.0058, 0.017, 0.272)); q.set('vetro', tratto(f, 97, 107)); q.set('strada', s > (T.chiude[1] + T.riapre[0]) / 2 ? 1 : 0); q.set('pieno', dolce(tratto(k2, 0.55, 0.98)));
  q.set('stR', n(piazza(W, H, st.tx)));
}
export { misura, g as misure };
