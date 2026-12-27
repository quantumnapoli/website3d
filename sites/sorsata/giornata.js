// Sorsata, una giornata: cinque posti veri. Fra uno e l'altro l'acqua sale fino in cima e scende a un livello più basso: la stai bevendo.
import { ridotto, telefono, clamp, lerp, tratto, dolce, segui, quandoVicino, Quadro } from './_shared/engine/film/index.js';
import { $, $$, M, html, inPiedi, FONDI, mare, VALORI, INCRESPA, ACQUA, emerge, nitido } from './acqua.js';

const tela = $('#posti'), sez = $('#giornata'), testi = $$('.posto'), POSTI = ['fontana', 'zaino', 'scrivania', 'lavaggio', 'montagna'], N = POSTI.length;
/** Livello dell'acqua a riposo e punto della foto da tenere al centro. */
const ALTA = { l: [0.33, 0.29, 0.26, 0.23, 0.21], v: [0.43, 0.4, 0.37, 0.34, 0.31] }, FUOCO = [[0.62, 0.62], [0.75, 0.3], [0.2, 0.5], [0.6, 0.55], [0.23, 0.5]];
let q = null, W, H, Hs, T = {}, vert, sporcata = true, lv = 1, px = 0.5, py = 0.5, mx = 0.5, my = 0.5, tocca = 0, ora = 0;
const nomi = POSTI.map((n) => 'D' + n[0].toUpperCase() + n.slice(1, 3));
const FRAG = ACQUA + `
  const vec3 COBALTO=vec3(.090,.251,.788); vec2 G;
  vec3 uno(int i, vec2 u, vec2 a, vec2 b){ ${nomi.map((n, i) => `if(i==${i}) return textureGrad(${n},u,a,b).rgb;`).join(' ')} return vec3(0.); }
  void main(){ G=schermo/ris; vec2 p=v*schermo; vec4 g=piega(v); float su=p.y-linea(vec4(cima,1.,1.,0.),p.x), giu=p.y-linea(vec4(piede,1.,-1.,0.),p.x), s=p.y-linea(vec4(pelop,.7,1.,0.),p.x)+g.w*7.; if(su<-G.x){ o=vec4(0.); return; }
    vec2 d=vec2(${telefono ? '924./1200.' : '2200./1235.'},1.), R=vec2(schermo.x,alta+34.); float k=max(R.x/d.x,R.y)*zoom; vec2 dim=d*k, u=(p-vec2(0.,cimaf))/dim+(1.-R/dim)*fuoco; u=1.-abs(1.-abs(u)); /* oltre il bordo si specchia: le onde alte lo scoprono */ vec3 c=uno(int(posto+.5),u,vec2(G.x/dim.x,0.),vec2(0.,G.y/dim.y));
    vec3 w=mix(liquido(COBALTO,p,g,s,1.),vec3(1.),filo(s)*.34); c=mix(c,w,smoothstep(-G.x,G.x,s)); c=mix(c,vec3(.965,.925,.875),smoothstep(-G.x,G.x,giu)); float a=smoothstep(-G.x,G.x,su); o=vec4(c+(caso(gl_FragCoord.xy)-.5)/255.,1.)*a; }`;
export function crea() {
  q = new Quadro(tela, { trasparente: true, continuo: !ridotto, passi: [INCRESPA], frag: FRAG, valori: { ...VALORI(), cima: 0, cimaf: 0, piede: 1e5, pelop: 1e5, posto: 0, alta: 600, zoom: 1, fuoco: [0.5, 0.5] }, texture: Object.fromEntries(POSTI.map((n, i) => [nomi[i], M + n + (telefono ? '-v' : '') + '.webp'])) }); emerge(q); nitido(q);
  if (!q.ok) { testi.forEach((t, i) => t.before(Object.assign(new Image(), { src: M + POSTI[i] + '.webp', alt: '', loading: 'lazy', className: 'piana' }))); return q; } // senza webgl: foto e testi uno sotto l'altro
  q.prima = (dt) => { q.guarda?.(dt); tocca = segui(tocca, 0, 7, dt); q.set('ago', [mx, my, px, py]); q.set('forza', ridotto ? 0 : tocca); px = mx; py = my; }; return q;
}
const tocco = (x, y) => { if (!q?.visibile) return; const r = tela.getBoundingClientRect(), ny = (y - r.top) / r.height, Y = Hs * (1 - lv), d = Math.abs(y - r.top - Y); if (d < 90) mare.impulso(x / W, clamp(-(y - r.top - my * H) * 9 - Math.abs(x - mx * W) * 3, -360, 360) * (1 - d / 90), 0.032); mx = x / W; my = ny; tocca = 0.8; };
addEventListener('pointermove', (e) => tocco(e.clientX, e.clientY), { passive: true }); addEventListener('touchmove', (e) => tocco(e.touches[0].clientX, e.touches[0].clientY), { passive: true });

export function misura() { W = html.clientWidth; H = tela.clientHeight; Hs = $('#giornata .scena').clientHeight; vert = inPiedi.matches; T = { su: sez.offsetTop, linea: sez.offsetTop + Hs * 0.16, fine: sez.offsetTop + sez.offsetHeight }; sporcata = true; ALTA[vert ? 'v' : 'l'].forEach((a, i) => testi[i].style.setProperty('--alta', a)); }
/** Livello a ogni punto: fermo, su fino in cima, giù al posto dopo. Sull'ultimo entra la sezione seguente. */
function livello(p) { const x = clamp(p) * (N - 0.25), i = Math.min(N - 1, Math.floor(x)), f = x - i, A = ALTA[vert ? 'v' : 'l'], FERMO = 0.6; if (f < FERMO || i === N - 1) return [i, A[i]]; const k = (f - FERMO) / (1 - FERMO); return k < 0.5 ? [i, lerp(A[i], 1.18, dolce(k * 2))] : [i + 1, lerp(1.18, A[i + 1], dolce(k * 2 - 1))]; }
export function passo(dt) {
  if (!q?.ok || (!q.visibile && !sporcata)) return; const S = scrollY, c = S < T.su ? T.su - S : Math.min(0, T.fine - S - H), p = tratto(S, T.linea, T.fine - Hs * 1.1); const [i, l] = livello(p); if (i !== ora) { ora = i; mare.sbatti(i % 2 ? 190 : -190, 40); } lv = l;
  const A = ALTA[vert ? 'v' : 'l'][i], y0 = Math.max(0, T.linea - S); q.set('schermo', [W, H]); q.set('onda', mare.onda); q.set('cima', T.linea - S - c); q.set('cimaf', y0 - c); q.set('piede', T.fine - Hs * 0.1 - S - c); q.set('pelop', y0 - c + Hs * (1 - l)); q.set('posto', i); q.set('alta', Hs * (1 - A)); q.set('fuoco', FUOCO[i]); q.set('zoom', 1.02 + 0.05 * Math.abs(l - A)); 
  testi.forEach((t, k) => t.classList.toggle('vivo', k === i && Math.abs(l - A) < 0.03)); sporcata = false;
}
export function inkA(x, y) { const Y = y + scrollY; if (Y < T.linea || Y > T.fine) return null; if (Y > T.fine - Hs * 0.1) return FONDI.prugna; return FONDI.bianco; }
/** Vero quando in alto c'è una foto: la testata si toglie di mezzo. */
export const suFoto = () => q?.ok && scrollY > T.linea - 40 && scrollY < T.fine - Hs * 0.1 && lv < 0.96;
export const vicino = (f) => quandoVicino(sez, f, '110% 0px');
