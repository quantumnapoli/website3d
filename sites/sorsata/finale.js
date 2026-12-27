// Sorsata, il fondo della pagina: la borraccia nella tinta scelta, il nome del marchio che galleggia, il modulo.
import { gsap, ridotto, telefono, clamp, lerp, segui, quandoVicino, Quadro } from './_shared/engine/film/index.js';
import { $, M, html, rgb, inPiedi, FONDI, TINTE, mare, VALORI, INCRESPA, ACQUA, LETTERE, Galla, emerge, nitido } from './acqua.js';

const tela = $('#fondo'), sez = $('#avviso'), galla = new Galla([{ testo: 'Sorsata', vuoto: [7, 0], alta: 0.27 }]);
let q = null, W, H, Hs, T = {}, vert, sporcata = true, colma = 0, tinta = TINTE[3], mx = 0.5, my = 0.5, px = 0.5, py = 0.5, tocca = 0, Y = 0, calma = 1; const LIV = () => (vert ? 0.525 : 0.2);
/** Da largo la parola sta sotto il modulo e lascia libera la borraccia; in piedi va da un bordo all'altro. */
const misuraParola = () => { galla.misura(vert ? W : W * 0.57, Hs, vert ? 20 : 36); galla.scegli(0); };
const FRAG = ACQUA + LETTERE(9) + `
  const vec3 COBALTO=vec3(.090,.251,.788), BLU=vec3(.0,.24,.72); vec2 G;
  void main(){ G=schermo/ris; vec2 p=v*schermo; vec4 g=piega(v); float su=p.y-linea(vec4(cima,calma,-1.,0.),p.x), s=p.y-linea(vec4(pelop,1.,1.,0.),p.x)+g.w*7.; if(su<-G.x){ o=vec4(0.); return; }
    vec2 R=vec2(Fd.x/Fd.y,1.), u=(p-foto.xy)/foto.z/R+.5; vec3 c=ricolora(stesa(F,u,vec2(G.x/foto.z/R.x,0.),vec2(0.,G.y/foto.z)),BLU,tinta); float mv=clamp((u.x-.0),0.,1.);
    if(s>0.) c=liquido(COBALTO,p,g,s,1.); vec2 q=p; if(s>0.) q+=g.xy*46.+vec2(0.,exp(-s/16.)*9.); c=mix(c,vec3(1.),lettere(q,vec2(0.))); if(s>0.) c=mix(c,vec3(1.),filo(s)*.34); o=vec4(c+(caso(gl_FragCoord.xy)-.5)/255.,1.)*smoothstep(-G.x,G.x,su); }`;
export function crea() {
  misuraParola();
  q = new Quadro(tela, { trasparente: true, continuo: !ridotto, passi: [INCRESPA], frag: FRAG, valori: { ...VALORI(), cima: 0, calma: 1, pelop: 1e5, foto: [0, 0, 1], tinta: rgb(tinta.metallo), parola: [1, 0, 7, 0], lettera: new Array(36).fill(0), cella: new Array(36).fill(0) }, texture: { F: M + (telefono ? 'tappo-v.webp' : 'tappo.webp'), A: galla.tela } }); emerge(q); nitido(q);
  q.prima = (dt) => { q.guarda?.(dt); tocca = segui(tocca, 0, 7, dt); q.set('ago', [mx, my, px, py]); q.set('forza', ridotto ? 0 : tocca); px = mx; py = my; }; return q;
}
const tocco = (x, y) => { if (!q?.visibile) return; const r = tela.getBoundingClientRect(), d = Math.abs(y - r.top - Y); if (d < 110) mare.impulso(x / W, clamp(-(y - r.top - my * H) * 9 - Math.abs(x - mx * W) * 3, -400, 400) * (1 - d / 110), 0.034); mx = x / W; my = (y - r.top) / r.height; tocca = 0.8; };
addEventListener('pointermove', (e) => tocco(e.clientX, e.clientY), { passive: true }); addEventListener('touchmove', (e) => tocco(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
export function misura() { W = html.clientWidth; H = tela.clientHeight; Hs = $('#avviso .scena').clientHeight; vert = inPiedi.matches; T = { su: sez.offsetTop, linea: sez.offsetTop + Hs * 0.16, fine: sez.offsetTop + sez.offsetHeight }; sporcata = true; if (q?.ok) { misuraParola(); q.texture('A', galla.tela); } }
export const tinge = (t) => { tinta = t; q?.set('tinta', rgb(t.metallo)); };
/** Modulo spedito: l'acqua sale di colpo e torna giù. */
export function brinda() { if (ridotto || !q?.ok) return; const o = { k: 0 }; mare.sbatti(420, 90); gsap.timeline({ onUpdate: () => { colma = o.k; } }).to(o, { k: 0.16, duration: 0.55, ease: 'power3.out' }).to(o, { k: 0, duration: 1.6, ease: 'elastic.out(1,.5)' }); }
export function passo(dt) {
  if (!q?.ok || (!q.visibile && !sporcata)) return; const S = scrollY, c = S < T.su ? T.su - S : Math.min(0, T.fine - S - H), y0 = T.linea - S - c; Y = y0 + Hs * (1 - LIV() - colma); q.set('schermo', [W, H]); q.set('onda', mare.onda); calma = clamp(y0 / (Hs * 0.35)); q.set('cima', y0); q.set('calma', calma); q.set('pelop', Y);
  const R = telefono ? 1200 / 1104 : 2200 / 1235, z = vert ? Math.min((W * 1.14) / (telefono ? R : R * 0.62), Hs * 0.53) : Hs * 0.9; q.set('foto', vert ? [W * (telefono ? 0.5 : 0.5) - (telefono ? 0 : 0.17 * z * R), y0 + z * 0.485 + Hs * 0.05, z] : [W * 0.76 - 0.17 * z * R, y0 + z * 0.5 + Hs * 0.055, z]);
  galla.passo(dt, W, (x) => Y - mare.quota(x), (x) => -mare.china(x)); q.set('lettera', galla.lettera); q.set('cella', galla.cella); q.set('parola', [galla.k, 0, 7, 0]); sporcata = false;
}
export const inkA = (x, y) => { return y + scrollY > T.linea - calma * mare.quota(1 - x / W) ? FONDI.bianco : null; };
export const vicino = (f) => quandoVicino(sez, f, '110% 0px');
