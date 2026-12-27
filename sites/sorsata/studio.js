// Sorsata, il banco di lavoro: dentro la parete, i cinque pezzi, il nome inciso. Un quadro solo, tre fondi pieni che salgono come acqua.
import { gsap, ridotto, telefono, clamp, lerp, tratto, dolce, segui, quandoVicino, Quadro, vaiA } from './_shared/engine/film/index.js';
import { $, $$, M, html, rgb, inPiedi, FONDI, TINTE, mare, moto, VALORI, INCRESPA, ACQUA, emerge, nitido } from './acqua.js';

const tela = $('#banco'), studio = $('#studio'), dentro = $('#dentro'), pezzi = $('#pezzi'), nome = $('#nome');
const RAP = 2736 / 1536, RITAGLIO = telefono ? { x0: 0.31494, l: 1040 / 2736 } : { x0: 0, l: 1 }; // sul telefono la foto è ritagliata attorno alla borraccia
/** I pezzi scontornati, nella foto originale: rettangolo in frazioni. */
const BOX = [[0.1407, 0.2898, 0.1999, 0.9336], [0.3388, 0.4598, 0.6973, 0.9323], [0.5088, 0.5804, 0.7487, 0.9323], [0.6093, 0.7438, 0.7194, 0.9323], [0.7785, 0.8578, 0.3757, 0.9323]].map(([a, b, c, d]) => ({ x: (a + b) / 2, y: (c + d) / 2, w: (b - a) / 2, h: (d - c) / 2 }));
const COME = ['Acqua calda, sapone e spazzola. Poi ad asciugare a testa in giù.', 'Si svita, si apre e va in lavastoviglie, nel cestello di sopra.', 'Si sfila con l’unghia. Di solito lo sporco si nasconde lì sotto.', 'Per il tè o per la frutta a pezzi. Si sciacqua sotto il rubinetto.', 'Arriva fino in fondo. Finito, si appende e sgocciola.'];
const inciso = Object.assign(document.createElement('canvas'), { width: 1400, height: 330 });
const stato = { da: TINTE[3], a: TINTE[3], k: 1 };

let q = null; const V = { ...VALORI(), linee: new Array(12).fill(1e5), cam: [0, 0, 1, 0], camn: [0, 0, 1, 0], taglio: -1e4, caldo: -1e4, strato: [0, 0, 0, 0], pezzo: new Array(20).fill(0), pelop: 1e5, campoa: rgb(TINTE[3].campo), campob: rgb(TINTE[3].campo), sale: 1e5, rit: [RITAGLIO.x0, RITAGLIO.l], corpo: rgb('#ff2f16') };
const FRAG = ACQUA + `
  const vec3 COBALTO=vec3(.090,.251,.788), GHIACCIO=vec3(.827,.914,.969), BOSCO=vec3(.055,.420,.306), CALDO=vec3(.847,.129,.047), BLU=vec3(0.,.270,.670);
  const vec4 BOX[5]=vec4[5](${BOX.map((b) => `vec4(${[b.x, b.y, b.w + 0.002, b.h].map((n) => n.toFixed(5)).join()})`).join()});
  vec2 G; vec2 orig(vec2 p, vec4 c){ return (p-c.xy)/c.z/vec2(${RAP.toFixed(5)},1.)+.5; } // coordinate nella foto intera
  vec2 rita(vec2 u){ return vec2((u.x-rit.x)/rit.y,u.y); }
  vec3 leggi(sampler2D s, vec2 u, float alto){ vec2 r=rita(u); vec3 c=stesa(s,vec2(r.x,min(r.y,1.)),vec2(G.x/alto/${RAP.toFixed(5)}/rit.y,0.),vec2(0.,G.y/alto)); return r.y<.95?c:mix(c,textureLod(s,vec2(clamp(r.x,.02,.98),.972),5.).rgb,smoothstep(.95,1.,r.y)); } // sotto la foto il pavimento continua
  vec3 parete(vec2 p, vec4 g){ vec2 u=orig(p,cam); float y=taglio-alza(p.x/schermo.x)*.5; float s=p.y-y, fred=0.; vec3 c;
    float corpo_=smoothstep(.385,.41,u.x)*smoothstep(.63,.605,u.x); if(s<0.){ c=leggi(Z,u,cam.z); if(corpo_<1.) c=mix(leggi(I,u,cam.z),c,corpo_); if(strato.w>0.){ float x=u.x; vec3 m=vec3(step(.4278,x)*step(x,.4304), step(.4304,x)*step(x,.4368), step(.4368,x)); float qui=dot(m,strato.xyz), prima_=1.-step(.4278,x); c=mix(c,c*mix(.55,1.,max(qui,prima_)),strato.w); c+=strato.w*strato.x*m.x*.28; fred=m.z*strato.w*.85; } }
    else { c=leggi(I,u+vec2(0.,exp(-s/14.)*8./cam.z),cam.z); c=mix(c,vec3(1.),smoothstep(3.,1.,s)*.55*step(.43,u.x)*step(u.x,.58)*step(.27,u.y)); }
    float lontano=smoothstep(1.2,2.2,cam.z/schermo.y); if(lontano>0.&&u.x<.4245){ vec2 q=rita(u); float k=26./cam.z; c=mix(c,textureGrad(I,q,vec2(k/rit.y,0.),vec2(0.,k*1.8)).rgb,lontano); } // da vicino il fondo si liscia: si vedrebbero i blocchi della foto
    float f=caldo+alza(p.y/schermo.y)*.8+sin(p.y*.012+t*1.4)*9.+sin(p.y*.031-t*2.1)*4., w=cam.x+(.4279-.5)*${RAP.toFixed(5)}*cam.z; if(caldo<=w+36.5) f=min(f,w); vec3 ta=p.x<f?CALDO:BOSCO; if(s<0.&&u.x>.4368&&u.x<.5742) ta=mix(BOSCO,CALDO,smoothstep(w+36.,w+260.,caldo)); vec3 tinto=ricolora(c,BLU,ta); return mix(tinto,vec3(.03,.13,.5)+dot(c,vec3(.3,.45,.25))*vec3(.62,.86,1.02),fred); } // da vicino l'interno è freddo, e si vede
  vec4 pezzi(vec2 p){ vec4 r=vec4(0.); for(int i=0;i<5;i++){ vec4 z=pezzo[i]; if(z.z<=0.) continue; vec2 d=p-z.xy; float c=cos(z.w), s=sin(z.w); d=vec2(c*d.x+s*d.y,-s*d.x+c*d.y)/z.z/vec2(2736.,1536.); if(abs(d.x)>BOX[i].z||abs(d.y)>BOX[i].w) continue; vec2 u=BOX[i].xy+d, dx=vec2(G.x/z.z/2736.,0.), dy=vec2(0.,G.y/z.z/1536.);
      float a=smoothstep(.12,.85,textureGrad(PM,u,dx,dy).r); vec3 f=textureGrad(P,u,dx,dy).rgb; if(i==0){ f=mix(f,clamp((f.b-f.r)/.62,0.,1.15)*corpo+f.r*.9,smoothstep(.02,.1,f.b-f.r)); } else f=mix(f,vec3(dot(f,vec3(.35,.5,.15))),smoothstep(.1,.3,f.b-f.r)*.8); r=vec4(mix(r.rgb,f,a),max(r.a,a)); } return r; }
  vec3 banco(vec2 p, vec4 g){ float s=p.y-(pelop-alza(p.x/schermo.x)*.5)+g.w*7.; vec4 a=vec4(0.); if(s<=0.){ a=pezzi(p); return mix(GHIACCIO,a.rgb,a.a); }
    vec2 k=p+g.xy*46.+vec2(sin(p.y*.05+t*2.)*1.5,exp(-s/14.)*8.); a=pezzi(k); vec3 c=mix(COBALTO,mix(a.rgb,COBALTO,.3+.25*smoothstep(0.,160.,s)),a.a); return mix(liquido(c,k,g,s,1.),vec3(1.),filo(s)*.34); }
  /* il nome: la vernice è via, sotto c'è l'acciaio spazzolato */
  float scava(vec2 u){ vec2 d=vec2((u.x-.5055)*${RAP.toFixed(5)},u.y-.605); d.x=asin(clamp(d.x/.1335,-.98,.98))*.1335; vec2 w=vec2(-d.y/.56+.5, d.x/.132+.5); return w.x>0.&&w.x<1.&&w.y>0.&&w.y<1.?textureLod(N,w,0.).r:0.; }
  vec3 firma(vec2 p, vec4 g){ vec2 u=orig(p,camn); vec3 f=leggi(I,u,camn.z); float s=p.y-(sale-alza(1.-p.x/schermo.x)); vec3 c=ricolora(f,BLU,s>0.?campob:campoa); float a=scava(u);
    vec2 e=vec2(.0009/${RAP.toFixed(5)},.0009); float ombra=clamp(scava(u+e)-a,0.,1.), luce=clamp(scava(u-e*1.2)-a,0.,1.); if(a+ombra+luce>0.){ float l=clamp(dot(f,vec3(.5,.5,.6))/.62,0.,1.35), gr=(rumore(vec2(u.x*2600.,u.y*60.))-.5)*.16; vec3 m=vec3(.93,.94,.96)*(.3+l*.72+gr*l); float bordo_=clamp(a-scava(u-e*1.6),0.,1.); m*=1.-bordo_*.5; c=mix(c,m,a); c=mix(c,vec3(1.),ombra*.35); }
    if(abs(s)<3.&&sale<1e4) c=mix(c,vec3(1.),smoothstep(3.,1.,abs(s))*.35); return c; }
  vec3 banda(int b, vec2 p, vec4 g){ return b<2?parete(p,g):b<3?banco(p,g):firma(p,g); }
  void main(){ G=schermo/ris; vec2 p=v*schermo; vec4 g=piega(v); int b=0, vi=0; float vicino=1e5, d=1e4; for(int i=0;i<3;i++){ float s=p.y-linea(linee[i],p.x); if(s>0.){ b=i+1; d=s; } if(abs(s)<abs(vicino)){ vicino=s; vi=i; } }
    float a=1.; if(vi==0&&b<2) a=smoothstep(-G.x,G.x,vicino); if(b==0){ if(a<=0.){ o=vec4(0.); return; } b=1; } vec3 c=banda(b,p,g); if(vi>0&&abs(vicino)<G.x) c=mix(c,banda(vicino>0.?vi:vi+1,p,g),.5-.5*abs(vicino)/G.x); if(b>0) c=mix(c,vec3(1.),filo(d)*.3); o=vec4(c+(caso(gl_FragCoord.xy)-.5)/255.,1.)*a; }`;

export function crea() {
  q = new Quadro(tela, { trasparente: true, continuo: !ridotto, passi: [INCRESPA], valori: V, frag: FRAG, texture: { I: M + (telefono ? 'intera-v.webp' : 'intera-g.webp'), Z: M + (telefono ? 'sezione-v.webp' : 'sezione-g.webp'), P: M + 'pezzi.webp', PM: M + 'pezzi-m.webp', N: inciso } });
  emerge(q); nitido(q); q.prima = (dt) => { q.guarda?.(dt); tocca = segui(tocca, 0, 7, dt); q.set('ago', [mx, my, mpx, mpy]); q.set('forza', ridotto ? 0 : tocca); mpx = mx; mpy = my; }; incidi(); return q;
}
let mx = 0.5, my = 0.5, mpx = 0.5, mpy = 0.5, tocca = 0; const tocco = (cx, cy) => { if (!q?.visibile) return; const r = tela.getBoundingClientRect(); mx = (cx - r.left) / r.width; my = (cy - r.top) / r.height; tocca = 0.8; const d = Math.abs(cy - r.top - V0.pelop); if (V0.pelop < 1e4 && d < 80) mare.impulso(mx, -260 * (1 - d / 80), 0.03); };
addEventListener('pointermove', (e) => tocco(e.clientX, e.clientY), { passive: true }); addEventListener('touchmove', (e) => tocco(e.touches[0].clientX, e.touches[0].clientY), { passive: true });

/* ---------- misure ---------- */
let W, H, Hs, T = {}, vert, sp, casa = [], insieme = [], V0 = { pelop: 1e5 };
export function misura() {
  W = html.clientWidth; H = tela.clientHeight; Hs = $('#dentro .scena').clientHeight; vert = inPiedi.matches; const y0 = studio.offsetTop; T = { su: y0, linea: y0 + Hs * 0.16, pezzi: y0 + pezzi.offsetTop, nome: y0 + nome.offsetTop, fine: y0 + studio.offsetHeight };
  sp = vert ? (Hs * 0.5) / 1127 : Math.min((Hs * 0.92) / 1536, (W * 0.92) / (0.745 * 2736)); // pixel css per pixel della foto
  const terra = Hs * (vert ? 0.77 : 0.944), xc = (b) => (vert ? 0 : W / 2 + (b.x - 0.4995) * 2736 * sp), yc = (b) => terra - b.h * 1536 * sp; casa = BOX.map((b) => ({ x: xc(b), y: yc(b), a: 0 }));
  if (vert) { let x = W * 0.5; casa.forEach((c, i) => { if (i) x += (BOX[i - 1].w + BOX[i].w) * 2736 * sp + W * 0.17; c.x = x; }); }
  const cx = W * 0.5, by = casa[0].y; insieme = BOX.map((b, i) => (i === 0 ? { x: cx, y: by, a: 0 } : i === 1 ? { x: cx + 4 * sp, y: by + (0.262 - 0.918 + (BOX[1].y - BOX[0].y)) * 1536 * sp, a: 0 } : { x: vert ? casa[i].x : casa[i].x, y: -b.h * 1536 * sp - 60, a: (i % 2 ? 1 : -1) * 0.5 }));
  V0.pelop = Hs * (vert ? 0.73 : 0.875); studio.style.setProperty('--accanto', `${Math.round(casa[0].x + BOX[0].w * 2736 * sp + W * 0.025)}px`);
}
/* ---------- nome ---------- */
export function incidi(testo = $('#inciso').value) {
  const x = inciso.getContext('2d'), s = testo.trim() || ''; x.fillStyle = '#000'; x.fillRect(0, 0, 1400, 330); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; let g = 300; x.font = `800 ${g}px Figtree`; if ('letterSpacing' in x) x.letterSpacing = '-8px'; const l = x.measureText(s).width; g = Math.min(300, (g * 1340) / Math.max(l, 1)); x.font = `800 ${g}px Figtree`; x.fillText(s, 700, 172); if (q?.ok) q.texture('N', inciso);
}
let tw; export function tinge(t) { if (t === stato.a) return; stato.da = stato.a; stato.a = t; if (!q?.ok) return; q.set('campoa', rgb(stato.da.campo)); q.set('campob', rgb(t.campo)); tw?.kill(); const o = { y: 1.12 }; mare.sbatti(260, 50); tw = gsap.to(o, { y: -0.15, duration: ridotto ? 0.01 : 1.25, ease: 'power2.inOut', onUpdate: () => q.set('sale', o.y * Hs), onComplete: () => { q.set('campoa', rgb(t.campo)); q.set('sale', 1e5); } }); }

/* ---------- pezzi ---------- */
const st = BOX.map(() => ({ x: 0, y: 0, a: 0, vx: 0, vy: 0, va: 0, tuffo: 9, bagnato: false })), nomi = $$('.nomi button'), nomiEl = $('.nomi'), titoloP = $('#pezzi h2'), come = $('#come'); let attivo = -1, pronti = false, cam0 = 0;
function scegli(i, tuffa = true) { if (i === attivo) return; const era = attivo; attivo = i; nomi.forEach((b, k) => { b.setAttribute('aria-checked', k === i); b.tabIndex = k === i ? 0 : -1; }); come.textContent = COME[i]; if (tuffa && era !== -2) st[i].tuffo = 0; }
const passoA = (i) => T.pezzi + (pezzi.offsetHeight - Hs) * (0.36 + (i + 0.5) * 0.12);
nomi.forEach((b, i) => { b.addEventListener('click', () => { if (attivo === i) st[i].tuffo = 0; else if (vert) vaiA(passoA(i), { durata: 0.9 }); else { scegli(i); mano = scrollY; } }); b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); const k = (i + d + 5) % 5; scegli(k); mano = scrollY; if (vert) vaiA(passoA(k), { durata: 0.6 }); nomi[k].focus({ preventScroll: true }); } }); });
let mano = -1e9; // dopo una scelta a mano lo scorrimento non la cambia finché non ci si sposta davvero

function posaPezzi(dt, t, p) {
  const fuori = (i) => p > [0.15, 0.1, 0.19, 0.23, 0.27][i]; const k = clamp(Math.floor((p - 0.36) / 0.12), 0, 4); if (p > 0.3 && Math.abs(scrollY - mano) > Hs * 0.25) { mano = -1e9; if (k !== attivo) scegli(k); }
  const guarda = vert ? casa[clamp(attivo, 0, 4)].x - W / 2 : 0; cam0 = vert ? segui(cam0, p > 0.3 ? guarda : 0, ridotto ? 99 : 5, dt) : 0; const P = [];
  BOX.forEach((b, i) => {
    const s = st[i], f = fuori(i), c = f ? casa[i] : insieme[i]; let x = c.x - (f || i > 1 ? cam0 : 0), y = c.y, a = c.a; const pp = V0.pelop, u = clamp(x / W);
    if (f) { y -= mare.quota(u) * 0.42; a += Math.atan(mare.china(u, 0.08)) * (i ? 0.4 : 0.14); if (i === 1 && !s.via) { s.via = true; s.vy = -900; s.vx = vert ? 200 : -500; } } else s.via = false;
    if (s.tuffo < 1 && !ridotto) { s.tuffo += dt / 1.05; y += Math.sin(Math.PI * Math.min(1, s.tuffo)) * b.h * 1536 * sp * (i === 0 || i === 4 ? 0.55 : 1.15); }
    if (ridotto || dt <= 0 || V0.sporca) Object.assign(s, { x, y, a, vx: 0, vy: 0, va: 0 }); else { const k2 = 58; s.vx += (x - s.x) * k2 * dt; s.vy += (y - s.y) * k2 * dt; s.vx *= Math.exp(-dt * 9.5); s.vy *= Math.exp(-dt * 9); s.x += s.vx * dt; s.y += s.vy * dt; s.va += (a + clamp(s.vx * 0.0006, -0.4, 0.4) - s.a) * 50 * dt; s.va *= Math.exp(-dt * 6); s.a += s.va * dt; if (!i && !vert && f && s.a > 0.07) { s.a = 0.07; s.va *= -0.3; } } // il corpo non si appoggia sul titolo
    const base = s.y + b.h * 1536 * sp, giu = base > pp - mare.quota(u) * 0.5; if (p > 0.02 && giu && Math.abs(s.vy) > 60 && s.x > -80 && s.x < W + 80) mare.impulso(u, -s.vy * dt * 7, Math.max(0.03, (b.w * 2736 * sp) / W)); if (giu !== s.bagnato) { s.bagnato = giu; if (Math.abs(s.vy) > 140) mare.impulso(u, -s.vy * 0.5, 0.05); }
    P.push(s.x, s.y, sp, s.a);
  });
  q.set('pezzo', P); titoloP.classList.toggle('vivo', p > 0.17); const ok = p > 0.31; if (ok !== pronti) { pronti = ok; nomiEl.classList.toggle('pronti', ok); }
  if (ok) nomi.forEach((n, i) => { const alto = BOX[i].h * 1536 * sp, top = Math.max(Hs * 0.17, st[i].y - Math.cos(st[i].a) * alto), l = n._l ??= n.offsetWidth; const x = clamp(casa[i].x - cam0 + clamp(Math.sin(st[i].a) * alto, -W * 0.12, i || vert ? W * 0.12 : 14) - l / 2, -400, W + 400); /* il nome segue la cima del pezzo che si inclina */ n.style.transform = `translate(${x.toFixed(1)}px,${(top - 58).toFixed(1)}px)`; n.style.opacity = vert ? (i === attivo ? 1 : 0) : ''; n.style.pointerEvents = vert && i !== attivo ? 'none' : ''; });
}

/* ---------- dentro ---------- */
const titolo = $('#dentro h2'), voci = $$('.pareti div');
/** Porta il punto (fx, fy) della foto nel punto (x, y) dello schermo, con la foto alta `a`. */
const camera = (fx, fy, x, y, a) => [x - (fx - 0.5) * RAP * a, y - (fy - 0.5) * a, a];
function posaDentro(p) {
  const A = vert ? [0.5055, 0.5, 0.5, 0.42, 0.8] : [0.5055, 0.5, 0.5, 0.53, 0.92], B = vert ? [0.4335, 0.56, 0.8, 0.4, 3.3] : [0.4335, 0.56, 0.62, 0.5, 3.9], C = vert ? [0.462, 0.43, 0.93, 0.36, 1.7] : [0.462, 0.43, 0.64, 0.5, 2.5];
  const f = dolce(tratto(p, 0.32, 0.5)), g = dolce(tratto(p, 0.7, 0.8)), h = dolce(tratto(p, 0.9, 1)); const m = (a, b, k) => a.map((v, i) => (i === 4 ? Math.exp(lerp(Math.log(v), Math.log(b[i]), k)) : lerp(v, b[i], k))); const c = m(m(m(A, B, f), C, g), A, h); const [cx, cy, a] = camera(c[0], c[1], c[2] * W, c[3] * Hs, c[4] * Hs); q.set('cam', [cx, cy, a, 0]);
  const giu = tratto(p, 0.05, 0.28); q.set('taglio', lerp(Hs * (vert ? 0.05 : 0.02), Hs * 1.15, giu)); const muro = cx + (0.4279 - 0.5) * RAP * a; q.set('caldo', p < 0.49 ? -1e4 : p < 0.7 ? lerp(-60, muro + 36, tratto(p, 0.49, 0.6)) : lerp(muro + 36, W * 1.3, tratto(p, 0.7, 0.82)));
  const quale = p < 0.46 ? -1 : p < 0.58 ? 0 : p < 0.7 ? 1 : p < 0.92 ? 2 : -1; voci.forEach((v, i) => v.classList.toggle('vivo', i === quale)); titolo.style.opacity = p < 0.33 ? 1 : 0; const forte = tratto(p, 0.44, 0.5) * (1 - tratto(p, 0.7, 0.76)); q.set('strato', [quale === 0 ? 1 : 0, quale === 1 ? 1 : 0, quale === 2 ? 1 : 0, forte]);
}

export function passo(dt, t) {
  if (!q?.ok) return; const S = scrollY; if (!q.visibile && !V0.sporca) return; const c = S < T.su ? T.su - S : Math.min(0, T.fine - S - H);
  q.set('schermo', [W, H]); q.set('onda', mare.onda); q.set('linee', [T.linea - S - c, 1, -1, 0, T.pezzi - S - c, 1, 1, 0, T.nome - S - c, 1, -1, 0]);
  const pd = tratto(S, T.linea, T.pezzi - Hs), pp = tratto(S, T.pezzi - Hs * 0.2, T.nome - Hs); posaDentro(pd); q.set('pelop', V0.pelop); posaPezzi(dt, t, S < T.pezzi - Hs ? 0 : pp);
  const [cx, cy, a] = vert ? camera(0.5055, 0.5, W * 0.5, Hs * 0.335, Hs * 0.64) : camera(0.5055, 0.5, W * 0.7, Hs * 0.53, Hs * 0.92); q.set('camn', [cx, cy, a, 0]); V0.sporca = false;
}
export const sporca = () => { V0.sporca = true; };
export function inkA(x, y) { const S = scrollY, Y = y + S; if (Y < T.linea || Y > T.fine) return null; if (q && !q.ok) return FONDI.bianco; const u = x / W; return Y - T.nome > -mare.quota(1 - u) ? FONDI.bianco : Y - T.pezzi > -mare.quota(u) ? FONDI.cobalto : FONDI.bianco; }
export const vicino = (f) => quandoVicino(studio, f, '110% 0px');
