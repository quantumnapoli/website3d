// Montamondo: l'apertura. I cinque monumenti crescono pezzo per pezzo dalle loro basette; scorrendo si smontano.
import { Quadro, gsap, ciclo, dolce, lerp, tratto, segui, foto, immagine, progresso, ridotto, vaiA, mentreVisibile } from './_shared/engine/film/index.js';
import { stretto, FOTO } from './cantiere.js';

// A = i cinque finiti, B = le stesse basette vuote, M = mappa: rosso quale monumento, verde quando compare (0 in basso, 1 in cima), blu dove c'è qualcosa che cresce
const FRAG = `
vec3 mappa(vec2 u){ ivec2 d=ivec2(Md); return texelFetch(M, clamp(ivec2(u*Md), ivec2(0), d-1), 0).rgb; }
float quale(vec2 u){ return floor(mappa(u).r*255./40.+.5); }
float monta(float e){ int i=int(e); return i==1?m[0].x:i==2?m[0].y:i==3?m[0].z:i==4?m[0].w:i==5?m[1].x:1.; }
/* quanto un punto appartiene al monumento scelto: media di un giro di campioni, così il bordo è morbido e sta un pelo dentro */
float peso(vec2 u){ float s=0.; for(int i=0;i<20;i++){ float a=float(i)*2.39996, r=sqrt(float(i)+.5)*.95; s+=float(quale(u+vec2(cos(a),sin(a))*r/Md)==su); } return smoothstep(.58,.96,s/20.); }
void main(){
  vec2 u=(v-pos.xy)/pos.zw; vec2 dx=dFdx(u), dy=dFdy(u); vec3 c=vec3(1.);
  if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){
    c=textureGrad(B,u,dx,dy).rgb; vec3 q=mappa(u); float e=floor(q.r*255./40.+.5);
    float tutti=min(min(min(m[0].x,m[0].y),min(m[0].z,m[0].w)),m[1].x); vec3 finita=textureGrad(A,u,dx,dy).rgb; if(tutti>.9999){ c=finita; q.b=0.; } else if(e>0. && q.b<.5) c=mix(c,finita,step(.9999,monta(e)));
    if(q.b>.5 && e>0.){
      vec2 griglia=vec2(celle*pos.z*ris.x/(pos.w*ris.y), celle); vec2 k=floor(u*griglia); k.x=floor(u.x*griglia.x+.5*mod(k.y,2.)); vec2 centro=vec2((k.x+.5-.5*mod(floor(u.y*griglia.y),2.))/griglia.x,(k.y+.5)/griglia.y); vec3 qc=mappa(centro);
      float quando=(qc.b>.5 && abs(floor(qc.r*255./40.+.5)-e)<.5)?qc.g:q.g; quando=quando*.86+caso(k+e*17.)*.075;
      float x=clamp((monta(e)*1.02-quando)/.065,0.,1.), y=1.-pow(1.-x,3.); vec2 s=vec2(0., (1.-y)*.021); vec3 pezzo=textureGrad(A,u-s,dx,dy).rgb; vec3 qs=mappa(u-s);
      c=mix(c, pezzo, step(.001,x)*mix(step(.5,qs.b),1.,step(.999,y))*smoothstep(0.,.25,x)); }
    if(isola>.001){ float t=peso(u); c=mix(c, vec3(1.), isola*(1.-t)*.86); }
    vec2 b=min(u,1.-u); c=mix(vec3(1.),c,smoothstep(0.,.012,min(b.x,b.y)));
  }
  o=vec4(c,1.);
}`;

export function apriCima() {
  const sez = document.querySelector('#cima'), scena = sez.querySelector('.scena'), tela = scena.querySelector('canvas'), sotto = scena.querySelector('.sotto img'), piena = scena.querySelector('.riserva img'), voci = [...scena.querySelectorAll('.cinque a')], titolo = scena.querySelector('.apertura'), tocca = scena.querySelector('.tocca-a-te');
  let st = stretto(); const nomi = () => ({ A: foto(st ? 'media/kvp' : 'media/kv'), B: foto(st ? 'media/kvp-vuoto' : 'media/kv-vuoto'), M: st ? 'media/kvp-mappa.png' : 'media/kv-mappa.png' });
  const N = nomi(), q = new Quadro(tela, { frag: FRAG, dpr: 2, texture: N, valori: { m: [0, 0, 0, 0, 0, 0, 0, 0], pos: [0, 0, 1, 1], celle: st ? 116 : 80, su: 0, isola: 0 } });
  const nascita = [0, 0, 0, 0, 0]; let p = 0, su = 0, isola = 0, dati = null, X = 0, Y = 0, W = 1, H = 1;

  function posa() {
    const L = scena.clientWidth, A = scena.clientHeight, prop = st ? 1235 / 2200 : FOTO;
    /* in verticale la punta della torre (al 9% della foto) resta sempre sotto il titolo, qualunque sia lo schermo */
    if (st) { const h = titolo.querySelector('h1'), fine = titolo.offsetTop + h.offsetTop + h.offsetHeight + 10; W = Math.min(L, (A - fine) / .875 * prop); H = W / prop; X = (L - W) / 2; Y = A - H * .965; }
    else { W = Math.min(Math.max(L * .985, Math.min(A * 1.02 * prop, L * 1.1)), (A - 54) / .995 * prop); H = W / prop; X = (L - W) * .55; Y = A - H * .995 - 2; if (H < A * .8) Y = A - H - 8; }
    sotto.style.cssText = piena.style.cssText = `left:${X}px;top:${Y}px;width:${W}px;height:${H}px`; q.set('pos', [X / L, Y / A, W / L, H / A]);
  }
  const mappa = async () => { const i = await immagine(nomi().M), c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); dati = { w: c.width, h: c.height, d: x.getImageData(0, 0, c.width, c.height).data }; };
  const chi = (x, y) => { if (!dati) return 0; const r = scena.getBoundingClientRect(), a = (x - r.left - X) / W, b = (y - r.top - Y) / H; if (a < 0 || b < 0 || a > 1 || b > 1) return 0; return Math.round(dati.d[(Math.floor(b * dati.h) * dati.w + Math.floor(a * dati.w)) * 4] / 40); };
  posa(); mappa(); document.fonts?.ready.then(posa); addEventListener('resize', () => { const n = stretto(); if (n !== st) { st = n; const k = nomi(); q.texture('A', k.A); q.texture('B', k.B); q.texture('M', k.M); q.set('celle', st ? 116 : 80); mappa(); } posa(); }); new ResizeObserver(posa).observe(scena);

  const accendi = (k) => { if (k === su) return; su = k; voci.forEach((a) => a.classList.toggle('on', +a.dataset.k === k)); scena.querySelector('.cinque').classList.toggle('uno', !!k); scena.style.cursor = k ? 'pointer' : ''; };
  scena.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || p > .12) return; const a = e.target.closest?.('.cinque a'); accendi(a ? +a.dataset.k : e.target.closest('.apertura') ? 0 : chi(e.clientX, e.clientY)); });
  scena.addEventListener('pointerleave', () => accendi(0));
  voci.forEach((a) => { a.addEventListener('focus', () => accendi(+a.dataset.k)); a.addEventListener('blur', () => accendi(0)); });
  scena.addEventListener('click', (e) => { if (e.target.closest('a, button') || p > .12) return; const k = chi(e.clientX, e.clientY); if (k) vaiA(document.querySelector(voci[k - 1].getAttribute('href'))); });

  if (!ridotto) progresso(sez, (x) => { p = x; });
  let vista = true; mentreVisibile(scena, { entra: () => { vista = true; }, esce: () => { vista = false; } });
  ciclo((dt) => {
    if (!vista) return; if (p > .12 && su) accendi(0); isola = segui(isola, su ? 1 : 0, 12, dt); if (isola < .002) isola = 0; if (su) q.set('su', su); q.set('isola', isola);
    const giu = tratto(p, .06, .62); const m = nascita.map((n, i) => { const o = [2, 0, 1, 3, 4].indexOf(i) * .07; return Math.min(n, 1 - tratto(giu, o, o + .72)); }); q.set('m', [...m, 0, 0, 0]);
    if (!q.ok) piena.style.opacity = 1 - dolce(giu); const via = tratto(p, .04, .3); titolo.style.opacity = 1 - dolce(tratto(via, .2, 1)); titolo.style.transform = `translateY(${-60 * via}px)`; titolo.style.visibility = via >= 1 ? 'hidden' : '';
    const l = scena.querySelector('.cinque'); l.style.opacity = 1 - dolce(via); l.style.visibility = via >= 1 ? 'hidden' : '';
    const v = tratto(p, .5, .68); tocca.style.opacity = dolce(v); tocca.style.transform = `translateY(${lerp(50, 0, 1 - (1 - v) ** 3)}px)`;
  });
  return { pronta: q.pronta, nasci() {
    tela.classList.add('viva'); if (ridotto || scrollY > innerHeight * .4) { nascita.fill(1); return; }
    [2, 3, 0, 1, 4].forEach((i, o) => gsap.to(nascita, { [i]: 1, duration: 1.9, delay: .15 + o * .16, ease: 'power1.inOut' }));
  } };
}
