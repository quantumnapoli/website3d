// Meriggio. Lo scroll è il sole: gira sul muro, attraversa le lenti, fa ruotare l'ombra su tutta la pagina.
import { gsap, ScrollTrigger, ridotto, telefono, clamp, lerp, tratto, dolce, segui, ciclo, scorri, vaiA, progresso, quandoVicino, mentreVisibile, Sequenza, Quadro, trascina, righeAllEntrata, avvia, foto } from './_shared/engine/film/index.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const M = 'media/', html = document.documentElement, RT = 2200 / 1235;
const stretta = () => innerWidth / innerHeight < 1.05 || innerWidth <= 760; // impaginazione da telefono
const LENTI = [ // stesso ordine delle lastre impilate, dall'alto
  { nome: 'Tartaruga', lente: 'lente ambra', file: 'kv', tinta: '#8f4a0a', filtro: '#ffd9a0', luce: [1, .55, .16], vede: 'Stacca i contorni. Al mare vedi dove finisce lo scoglio e dove comincia l’acqua.', x: 44.2, y: 26.2, lastra: '665,206 1000,163 1211,211 1211,243 848,297 664,236' },
  { nome: 'Miele', lente: 'lente verde', file: 'montatura-miele', tinta: '#23652b', filtro: '#b9e2b4', luce: [.3, .9, .3], vede: 'Riposa gli occhi e tocca poco i colori. La porti tutto il giorno e te la dimentichi.', x: 44.1, y: 30.8, lastra: '664,239 676,240 848,297 1200,247 1213,253 1213,295 1100,312 846,351 662,280' },
  { nome: 'Salvia', lente: 'lente rosa', file: 'montatura-salvia', tinta: '#a63f47', filtro: '#ffc4c0', luce: [1, .5, .5], vede: 'La più chiara delle quattro. Per le nuvole e per la sera, non per mezzogiorno.', x: 43.6, y: 35.700, lastra: '656,282 668,281 846,351 1211,297 1212,337 827,396 655,320' },
  { nome: 'Nera', lente: 'lente fumo', file: 'montatura-nera', tinta: '#1b130c', filtro: '#bdbbb8', luce: [.9, .88, .84], vede: 'Abbassa la luce e basta, i colori restano quelli veri. Buona per guidare.', x: 42.5, y: 40.500, lastra: '638,323 655,321 827,396 1200,340 1213,338 1213,368 838,442 638,356' },
];
const stato = { lente: 0 };
scorri();

/* ---------- il muro: video dell'ombra, dettaglio della foto, scritta dipinta ---------- */
const ombra = new Sequenza(M + 'ombra', { inerzia: 0.1 });
const MURO = `
float grana(sampler2D s, vec2 u){ return (texture(s,u).r-.502)*.664; }
vec2 nelVideo(vec2 u){ return vec2(clamp((u.x-taglio.x)/taglio.y,.002,.998), u.y); }
void main(){ vec2 u=(v-inq.xy)*vec2(ris.x/ris.y/RT,1.)/inq.z+.5; float giu=max(u.y-1.,0.), su=max(-u.y,0.);
  vec2 q=nelVideo(u); q.y = u.y>1. ? 1.-min(giu,.1) : u.y<0. ? min(su*.55,.05) : u.y; vec3 c=texture(S,q).rgb;
  float dentro=smoothstep(1.,.99,u.y)*smoothstep(0.,.01,u.y); c*=1.+grana(D,u)*dentro;
  if(giu>0.){ vec3 fa=vec3(0.), fb=vec3(0.); for(int i=0;i<8;i++){ float k=float(i); fa+=texture(S,vec2(.04+k*.05,.965-.012*mod(k,3.))).rgb; fb+=texture(S,vec2(.60+k*.05,.965-.012*mod(k,3.))).rgb; } vec3 f=mix(fa,fb,smoothstep(.1,.9,q.x))/8.; vec2 w=(u*vec2(RT,1.))*1.7, dx=dFdx(w), dy=dFdy(w); f*=1.+(textureGrad(P,fract(w),dx,dy).r-.502)*.664*1.5; f*=1.-.10*smoothstep(.0,.9,giu); c=mix(c,f,smoothstep(.0,.075,giu)); }
  vec3 h=vec3(dot(H[0].xyz,vec3(v,1.)),dot(H[1].xyz,vec3(v,1.)),dot(H[2].xyz,vec3(v,1.))); vec2 tu=h.xy/h.z; vec2 k=step(vec2(0.),tu)*step(tu,vec2(1.)); float dip=texture(T,tu).a*k.x*k.y;
  float buchi=clamp(-(texture(D,u).r-.5)*5.,0.,.7)*dentro+.07+.22*smoothstep(.66,.80,rumore(tu*vec2(420.,190.)))*smoothstep(.45,.7,rumore(tu*vec2(30.,14.))); dip*=(1.-buchi)*(1.-texture(M,u).r*dentro); c=mix(c,c*tinta,dip);
  if(sera>0.){ float L=dot(c,vec3(.3,.6,.1)); vec3 cal=c*vec3(1.09,1.0,.80)+vec3(.02,.012,0.); cal=mix(cal,c*vec3(.86,.98,1.02),smoothstep(.34,.16,L)*smoothstep(.45,.2,u.y)); c=mix(c,cal,sera); }
  float riga=v.x*.82+v.y*.34-alba*1.5+.17+(nuvola(v*vec2(3.,2.))-.5)*.02; c*=mix(vec3(1.),vec3(.40,.385,.47),smoothstep(-.035,.035,riga)*step(alba,.999)); o=vec4(c,1.); }`.replaceAll('RT', RT.toFixed(5));

/** Scrive l'insegna in piano; la prospettiva la mette lo shader. Restituisce immagine e riquadro della parola. */
async function insegna(parola, sotto) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), W = c.width = telefono ? 1400 : 2048; const F = (p, g) => `${p} ${g}px Ysabeau`;
  await Promise.all([document.fonts.load(F(780, 100)), document.fonts.load(F(560, 100))]); x.font = F(780, 100); const g = (W * 0.94) / x.measureText(parola).width * 100, b = W * 0.02 + g * 0.72; c.height = Math.round(b + g * (sotto ? 0.86 : 0.3));
  x.font = F(780, g); x.fillStyle = '#000'; x.fillText(parola, W * 0.03, b); if (sotto) { x.font = F(560, g * 0.335); x.fillText(sotto, W * 0.135, b + g * 0.62); }
  return { img: await createImageBitmap(c), r: [0.03, (b - g * 0.7) / c.height, 0.97, (b + g * 0.25) / c.height] };
}
/** Trasformazione prospettica (schermo → scritta) da quattro punti: tre vec4 pronti per lo shader. */
function prospettiva(da, a) {
  const A = [], B = []; da.forEach(([x, y], i) => { const [X, Y] = a[i]; A.push([x, y, 1, 0, 0, 0, -X * x, -X * y], [0, 0, 0, x, y, 1, -Y * x, -Y * y]); B.push(X, Y); });
  for (let i = 0; i < 8; i++) { let m = i; for (let j = i + 1; j < 8; j++) if (Math.abs(A[j][i]) > Math.abs(A[m][i])) m = j; [A[i], A[m]] = [A[m], A[i]]; [B[i], B[m]] = [B[m], B[i]]; for (let j = 0; j < 8; j++) if (j !== i) { const k = A[j][i] / A[i][i]; for (let l = i; l < 8; l++) A[j][l] -= k * A[i][l]; B[j] -= k * B[i]; } }
  const h = B.map((x, i) => x / A[i][i]); return [h[0], h[1], h[2], 0, h[3], h[4], h[5], 0, h[6], h[7], 1, 0];
}
/** Inquadratura del muro: centro e altezza della foto in frazioni di schermo. */
function inquadra(W, H) {
  const a = W / H; if (a >= 1.5) { const alto = Math.max(1, a / RT), w = alto * RT / a; return [(0.5 - (1 - 1 / w) * 0.8) * w, (0.5 - (1 - 1 / alto) * 0.12) * alto, alto]; }
  if (a >= 1.05) { const w = 1 / 0.915; return [(0.5 - 0.085) * w, w * a / RT / 2, w * a / RT]; }
  const vis = clamp(0.45 + (innerWidth / innerHeight - 0.46) * 0.65, 0.45, 0.8), w = 1 / vis, alto = w * a / RT; return [(0.5 - (0.9665 - vis)) * w, alto / 2, alto];
}
const INSEGNA = { largo: [[242, 190], [852, 292], [812, 506], [140, 358]].map(([x, y]) => [x / 1280, y / 720]), alto: [[0.155, -0.085], [0.985, 0.04], [0.93, 0.337], [0.045, 0.177]] };
function creaMuro(canvas, scritta, valori) {
  const q = new Quadro(canvas, { texture: { S: ombra, D: foto(M + 'dettaglio'), M: M + 'maschera.webp', P: M + 'pietra.webp', T: scritta.then((s) => s.img) },
    valori: { inq: [0.5, 0.5, 1], H: new Array(12).fill(0), taglio: telefono ? [0.40625, 0.5625] : [0, 1], tinta: [0.10, 0.29, 0.74], alba: 1, sera: 0, ...valori }, frag: MURO });
  const posa = async () => { const s = await scritta, r = canvas.getBoundingClientRect(); if (!r.width || !q.ok) return; const i = inquadra(r.width, r.height), a = r.width / r.height, w = i[2] * RT / a;
    const punti = a >= 1.05 ? INSEGNA.largo.map(([x, y]) => { const k = clamp(1 - (a - 1.9) * 0.5, 0.7, 1); return [(0.6656 + (x - 0.6656) * k - 0.5) * w + i[0], (0.405 + (y - 0.405) * k - 0.5) * i[2] + i[1]]; }) : INSEGNA.alto.map(([x, y]) => { const k = clamp(1.16 - a * 0.35, 0.8, 1); return [0.03 + (x - 0.03) * k, i[2] + y * a * k]; }); const [x0, y0, x1, y1] = s.r;
    q.set('inq', i); q.set('H', prospettiva(punti, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]])); };
  if (q.ok) scritta.then((s) => q.texture('T', s.img)); new ResizeObserver(posa).observe(canvas); return q;
}

/* ---------- 1. Cima: dalle otto alle cinque ---------- */
const qMuro = creaMuro($('#muro'), insegna('Meriggio', 'occhiali da sole'), { alba: ridotto ? 1 : 0 });
let ora = 0; { const ore = $$('.ore p'), frase = $('.frase'), T = [[0.17, 0.37], [0.38, 0.63], [0.64, 1.01]];
  progresso($('#cima'), (p) => { if (p >= 1) return; ora = 90 / 119 * tratto(p, 0.015, 0.93); ombra.vai(ora); frase.classList.toggle('via', p > 0.15); ore.forEach((x, i) => x.classList.toggle('vivo', p > T[i][0] && p <= T[i][1])); }); }

/* ---------- 3. Mare: gli occhiali tolgono il riflesso ---------- */
const mare = $('#mare'), presa = $('#presa'), punti = $$('.fondale li'), LX = [0.2695, 0.7305], LY = 0.517, FA = 525 / 1582;
const g = { x: 0.66, y: 0.52, mx: 0.66, my: 0.52, rot: 0, su: 0, met: 0, k: 1, occhio: 1, provato: false, t: 0, vista: false, pan: 0.5 };
let qAcqua, pMare = 0;
quandoVicino(mare, () => {
  qAcqua = new Quadro($('#acqua'), { continuo: !ridotto, texture: { A: foto(M + 'mare'), B: foto(M + 'mare-chiaro'), F: M + 'fronte.webp', L: M + 'fronte-lenti.webp' }, valori: { inq: [0.5, 0.5, 1], pos: [0.5, 0.5], largo: 0.5, rot: 0, ambra: 1, calma: 1, detto: 0, lato: 0 },
    frag: `float lum(vec3 c){ return dot(c,vec3(.3,.55,.15)); }
    float scoglio(vec2 u){ float f = u.x<.4 ? .925+(.4-u.x)*.5 : .925-(u.x-.4)*.275; return smoothstep(-.025,.02,u.y-f); }
    vec2 foto(vec2 s){ return (s-inq.xy)*vec2(ris.x/ris.y/(Ad.x/Ad.y),1.)/inq.z+.5; }
    void main(){ vec2 u=foto(v); float r=scoglio(u), vivo=1.-r; vec2 onda=vec2(rumore(u*vec2(34.,58.)+vec2(t*.55,-t*.4)),rumore(u*vec2(30.,62.)+vec2(-t*.45,t*.6)+9.))-.5; onda+= .5*(vec2(rumore(u*vec2(90.,150.)-t*.9),rumore(u*vec2(80.,160.)+t*.8+4.))-.5); onda*=.0052*vivo;
      vec2 w=u+onda; vec3 a=texture(A,w).rgb, piatta=textureLod(A,w,4.6).rgb*.9; float s=smoothstep(.70,.96,lum(a));
      float acceso=smoothstep(.30,.72,rumore(u*vec2(150.,92.)+vec2(t*1.9,-t*1.3))+.22*sin(t*2.3+rumore(u*31.)*22.)); vec3 c=mix(a,mix(piatta,a,.30),s*(1.-acceso)*vivo);
      float altre=smoothstep(.93,1.,lum(texture(A,w*vec2(1.,1.)+vec2(.071,-.043)).rgb))*smoothstep(.55,.8,rumore(u*vec2(120.,80.)-vec2(t*2.1,t*1.2)+40.)); c+=altre*.7*vivo*smoothstep(.05,.09,u.y)*smoothstep(.925,.90,u.x);
      float velo=smoothstep(.52,.86,lum(textureLod(A,w,6.2).rgb)); c=mix(c,vec3(1.,.995,.97),velo*.26*vivo);
      float zona=calma*smoothstep(.42,.12,v.x)*smoothstep(.62,.40,v.y)*vivo; c=mix(c,mix(piatta*1.12+.06,c,.42),zona);
      float basso=calma*(lato>.5?smoothstep(.95,.55,v.x)*smoothstep(.83,.90,v.y):smoothstep(.55,.68,v.x)*smoothstep(.86,.93,v.y)); c=mix(c,mix(textureLod(A,u,4.2).rgb*1.08+.09,c,.30),basso);
      vec2 d=(v-pos)*vec2(1.,ris.y/ris.x); float C=cos(rot), Z=sin(rot); d=mat2(C,-Z,Z,C)*d; vec2 gu=d/largo; gu.y*=Fd.x/Fd.y; gu+=.5;
      if(gu.x>-.02&&gu.x<1.02&&gu.y>-.05&&gu.y<1.05){ vec2 dx=dFdx(gu), dy=dFdy(gu); float l=textureGrad(L,gu,dx,dy).a; vec4 f=textureGrad(F,gu,dx,dy);
        if(l>0.){ vec2 ce=vec2(gu.x<.5?${LX[0]}:${LX[1]},${LY}), q=(gu-ce)/vec2(.163,.363); float r2=dot(q,q); float orlo=1.-textureLod(L,gu,5.).a; vec2 ds=(gu-ce)*vec2(1.,Fd.y/Fd.x)*largo*vec2(1.,ris.x/ris.y);
          float forza=smoothstep(3.,.8,largo); vec2 sv=v-ds*forza*(.09+.075*r2+orlo*.05); vec2 ub=foto(sv); vec3 b=texture(B,ub+onda*.55*(1.-scoglio(ub))).rgb;
          float Lb=lum(b); vec3 amb=mix(b,vec3(Lb),.34)*vec3(1.24,.98,.80)+vec3(.13,.05,-.045)*smoothstep(.25,.75,Lb); amb=mix(vec3(lum(amb)),amb,1.08); b=mix(b,amb,ambra); b*=1.-orlo*.5*forza; b+=vec3(1.,.93,.8)*.10*forza*smoothstep(.10,.0,abs(q.x*.8+q.y*.55+.55)-.09)*(1.-orlo); c=mix(c,b,l); }
        c=mix(c,f.rgb*(.97+.05*sin(gu.x*9.+pos.x*12.)),f.a); }
      float d0=detto*smoothstep(.62,.74,v.x)*smoothstep(.76,.86,v.y)*r; c=mix(c,textureLod(B,u,5.5).rgb*1.12,d0*.55);
      o=vec4(c,1.); }` });
});
const misureMare = () => { const W = innerWidth, H = $('.scena', mare).clientHeight || innerHeight, a = W / H; g.L = a < 1.05 ? (W <= 760 ? 0.97 : 0.8) : Math.min(0.54, 1.45 / a * 0.6); g.alto = Math.max(1, a / RT) * 1.02; g.w = g.alto * RT / a; g.W = W; g.H = H; presa.style.setProperty('--larg', g.L * W + 'px'); g.K = 1.12 * Math.max(0.625 / (0.163 * g.L), 0.625 * H / (0.363 * FA * g.L * W)); };
misureMare(); new ResizeObserver(misureMare).observe($('.scena', mare));
mentreVisibile(mare, { entra: () => { g.vista = true; }, esce: () => { g.vista = false; } });
trascina(presa, { asse: 'xy', passoTasti: 46, inizio: () => { g.provato = true; g.su = 1; }, muovi: (d) => { g.provato = true; g.mx = clamp(g.mx + d.dx / g.W, 0.08, 0.92); g.my = clamp(g.my + d.dy / g.H, 0.1, 0.9); g.gira = clamp((d.tasto ? Math.sign(d.dx) * 0.5 : d.vx) * 0.11, -0.16, 0.16); }, fine: () => { g.su = 0; } });
progresso(mare, (p) => { pMare = p; });
ciclo((dt) => { if (!g.vista) return;
  if (!g.provato && !ridotto && html.classList.contains('pronta')) { g.t += dt; const v = stretta(); g.mx = (v ? 0.5 : 0.585) + Math.sin(g.t * 0.5 + 0.5) * (v ? 0.17 : 0.15); g.my = (v ? 0.56 : 0.54) + Math.cos(g.t * 0.86) * (v ? 0.08 : 0.13); g.gira = Math.cos(g.t * 0.55) * 0.045; }
  g.x = segui(g.x, g.mx, 13, dt); g.y = segui(g.y, g.my, 13, dt); g.rot = segui(g.rot, g.gira || 0, 7, dt); g.gira = segui(g.gira || 0, 0, 5, dt); g.k = segui(g.k, g.su ? 1.045 : 1, 10, dt);
  const met = ridotto ? +(pMare > 0.45) : tratto(pMare, 0.26, 0.6); if (met <= 0) g.occhio = g.x > 0.5 ? 0 : 1; g.met = met; const e = met * met * (3 - 2 * met), k = Math.exp(Math.log(g.K) * e) * g.k, L = g.L * k;
  const lx = LX[g.occhio] - 0.5, ly = (LY - 0.5) * FA * g.W / g.H, X = lerp(g.x + lx * g.L, 0.5, e) - lx * L, Y = lerp(g.y + ly * g.L, 0.5, e) - ly * L;
  const giro = tratto(pMare, 0.6, 0.97), panL = tratto(g.x, 0.12, 0.88); g.pan = segui(g.pan, met > 0.02 && g.w > 1.6 ? lerp(lerp(panL, 0.12, e), 0.86, dolce(giro)) : panL, met > 0.02 ? 9 : 4, dt);
  const cx = (0.5 - (1 - 1 / g.w) * g.pan) * g.w; const inq = [cx, 0.5, g.alto]; presa.style.transform = `translate(${g.x * g.W - g.L * g.W / 2}px,${g.y * g.H - g.L * g.W * FA / 2}px) rotate(${g.rot}rad)`; presa.style.pointerEvents = met > 0.02 ? 'none' : '';
  punti.forEach((li) => { li.style.transform = `translate(${((+li.dataset.x - 0.5) * g.w + cx) * g.W}px,${((+li.dataset.y - 0.5) * g.alto + 0.5) * g.H}px)`; });
  mare.classList.toggle('su', met > 0.04); mare.classList.toggle('giu', met > 0.97);
  if (qAcqua?.ok) { qAcqua.set('inq', inq); qAcqua.set('pos', [X, Y]); qAcqua.set('largo', L); qAcqua.set('rot', g.rot * (1 - e)); qAcqua.set('ambra', lerp(1, 0.34, e)); qAcqua.set('calma', 1 - tratto(met, 0, 0.2)); qAcqua.set('lato', stretta() ? 1 : 0); g.detto = segui(g.detto || 0, met > 0.97 && !stretta() ? 1 : 0, 5, dt); qAcqua.set('detto', g.detto); }
  else $('.lenti').style.backgroundPosition = `${-(g.x * g.W - g.L * g.W / 2)}px ${-(g.y * g.H) + g.L * g.W * FA / 2}px`; });
$('#mettili').addEventListener('click', () => { const r = mare.getBoundingClientRect(); vaiA(r.top + scrollY + (r.height - innerHeight) * 0.66, { durata: 2.6 }); });

/* ---------- 4. Acetato: le lastre hanno un nome ---------- */
{ const svg = $('.larga svg'), nomi = $('.nomi'); const vie = [], bot = [];
  LENTI.forEach((l, i) => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('fill-rule', 'evenodd'); p.setAttribute('d', `M0 0H1500V842H0ZM${l.lastra.replaceAll(' ', 'L')}Z`); svg.append(p); vie.push(p);
    const b = document.createElement('button'); b.type = 'button'; b.textContent = l.nome; b.style.cssText = `--x:${l.x};--y:${l.y}`; b.setAttribute('aria-label', `${l.nome}, ${l.lente}. Vai alla montatura`); nomi.append(b); bot.push(b);
    const accendi = (si) => { p.classList.toggle('vivo', si); b.classList.toggle('vivo', si); }; ['pointerenter', 'focus'].forEach((k) => b.addEventListener(k, (e) => { if (e.pointerType !== 'touch') accendi(true); })); ['pointerleave', 'blur'].forEach((k) => b.addEventListener(k, () => accendi(false)));
    b.addEventListener('click', () => { accendi(true); setTimeout(() => { accendi(false); vaiA($('#montature')); setTimeout(() => scegli(i), ridotto ? 0 : 900); }, ridotto ? 0 : 420); }); }); }

/* ---------- 5. Montature: la luce passa dalla lente e arriva al muro ---------- */
let qLenti; const bLenti = [];
quandoVicino($('#montature'), () => {
  const T = {}; LENTI.forEach((l, i) => { T['K' + i] = foto(M + l.file); });
  qLenti = new Quadro($('#lenti'), { texture: T, valori: { da: 0, a: stato.lente, k: 1, luce: LENTI[stato.lente].luce, zoom: 1 },
    frag: `vec3 uno(float i, vec2 u, vec2 dx, vec2 dy){ if(i<.5) return textureGrad(K0,u,dx,dy).rgb; if(i<1.5) return textureGrad(K1,u,dx,dy).rgb; if(i<2.5) return textureGrad(K2,u,dx,dy).rgb; return textureGrad(K3,u,dx,dy).rgb; }
    void main(){ float a0=ris.x/ris.y, rt=K0d.x/K0d.y; float w=max(1.,rt/a0), alto=max(1.,a0/rt); vec2 u=vec2((v.x-.5)/w+clamp(.648,.5/w,1.-.5/w),(v.y-.5)/alto+.5); vec2 dx=dFdx(u), dy=dFdy(u);
      float via=(1.-u.x)*1.05+(u.y-.5)*.12; float f=k*1.12-.06-via; float m=smoothstep(-.004,.004,f); float raggio=smoothstep(-.10,0.,f)*(1.-smoothstep(0.,.16,f))*step(k,.999)*step(.001,k);
      vec3 x=uno(da,u,dx,dy), y=uno(a,u+vec2(raggio*.004,0.),dx,dy); float qui=smoothstep(.03,.22,distance(x,y)); vec3 c=mix(x,y,m); c+=luce*raggio*qui*.38; o=vec4(c,1.); }` });
});
const elenco = $('.elenco'), sel = $('#quale');
LENTI.forEach((l, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.style.setProperty('--tinta', l.tinta); b.innerHTML = `<b>${l.nome}</b><span>${l.lente}</span>`; elenco.append(b); bLenti.push(b);
  b.addEventListener('click', () => scegli(i)); b.addEventListener('keydown', (e) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); scegli((i + d + 4) % 4, true); } });
  const op = document.createElement('option'); op.value = i; op.textContent = `${l.nome}, ${l.lente}`; sel.append(op); });
let onda; function scegli(i, fuoco) {
  const prima = stato.lente; stato.lente = i; const l = LENTI[i]; bLenti.forEach((b, k) => { b.setAttribute('aria-checked', k === i); b.tabIndex = k === i ? 0 : -1; }); if (fuoco) bLenti[i].focus({ preventScroll: true }); sel.value = i;
  $('#vede').textContent = l.vede; $('.vista i').style.background = l.filtro; $('#montature .riserva').src = `${M}${l.file}.webp`; if (prima === i || !qLenti?.ok) return;
  onda?.kill(); const s = { k: 0 }; qLenti.set('da', prima); qLenti.set('a', i); qLenti.set('luce', l.luce); qLenti.set('k', 0); onda = gsap.to(s, { k: 1, duration: ridotto ? 0.01 : 1.35, ease: 'power1.inOut', onUpdate: () => qLenti.set('k', s.k) });
}
sel.addEventListener('change', () => scegli(+sel.value)); scegli(0);
trascina($('#lenti'), { fine: (d) => { if (Math.abs(d.tx) > 36) scegli((stato.lente + (d.tx < 0 ? 1 : 3)) % 4); } });

/* ---------- 6. Regola: la domanda porta l'inquadratura sul pezzo, e la vite fa il suo quarto di giro ---------- */
{ const p = $$('.prove>div'), giro = $('.giro'); p.forEach((x) => $('button', x).addEventListener('click', () => { p.forEach((y) => { const si = y === x; y.classList.toggle('vivo', si); $('button', y).setAttribute('aria-expanded', si); });
  const [px, py, z] = x.dataset.dove.split(','); giro.style.setProperty('--px', px); giro.style.setProperty('--py', py); giro.style.setProperty('--z', z); giro.style.setProperty('--vite', x === p[2] ? '90deg' : '0deg'); })); }

/* ---------- 7. Cura: si toglie il sale ---------- */
let qPulito; { const zona = $('.lavaggio'); const c = { x: 0.5, y: 0.5, px: 0.5, py: 0.5, giu: 0, vita: 0, provato: false, idea: 0, vista: 0 }; const celle = new Set(); let finito = false;
  const posa = () => { const r = zona.getBoundingClientRect(), v = stretta(); c.L = v ? (r.width > 760 ? 1.3 : 1.72) : 0.84; c.cx = v ? 0.5 - (LX[1] - 0.5) * c.L : 0.5; c.cy = v ? 0.47 : 0.45; c.W = r.width; c.H = r.height; qPulito?.set('posa', [c.cx, c.cy, c.L]); };
  quandoVicino(zona, () => { qPulito = new Quadro($('#pulito'), { trasparente: true, texture: { F: M + 'fronte.webp', L: M + 'fronte-lenti.webp', V: foto(M + 'uomo') }, valori: { posa: [0.5, 0.5, 0.84], ago: [0, 0, 0, 0], forza: 0, raggio: 0.085, tutto: 0 },
    passi: [{ nome: 'puro', scala: 0.5, frag: `void main(){ float m=texture(puro,vec2(v.x,1.-v.y)).r; vec2 R=vec2(ris.x/ris.y,1.), a=ago.zw*R, b=ago.xy*R, p=v*R, d=b-a; float h=clamp(dot(p-a,d)/max(dot(d,d),1e-6),0.,1.); float D=length(p-a-d*h)+(rumore(p*26.)-.5)*raggio*.35; m=max(m,forza*smoothstep(raggio,raggio*.45,D)); o=vec4(m,0.,0.,1.); }` }],
    frag: `vec2 caso2(vec2 p){ return vec2(caso(p),caso(p+17.3)); }
    float grani(vec2 p, float s){ vec2 n=floor(p), c=n+.22+.56*caso2(n); float k=caso(n+3.3), r=.08+.14*caso(n+6.1); return step(s,k)*smoothstep(r,r*.35,length((p-c)*vec2(1.,.8+.5*k))); }
    float aloni(vec2 p, float s, float gr){ vec2 i=floor(p); float o=0.; for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 n=i+vec2(x,y); float h=caso(n+2.7); if(h<s) continue; vec2 q=p-n-.2-.6*caso2(n); float k=caso(n+5.1), r=.13+.30*k*k; q*=vec2(1.,.82+.3*k); float a=atan(q.y,q.x), d=length(q)+.030*sin(a*3.+k*20.)+.018*sin(a*7.+k*50.); float sp=.030+.05*caso(n+8.);
        float bordo=smoothstep(r-sp*2.4,r-sp*.35,d)*smoothstep(r+.012,r-.008,d), dentro=smoothstep(r,r-.02,d); o=max(o,bordo*(.35+.65*gr)*(.55+.45*sin(a*2.+k*30.))+dentro*.10*(.4+gr)); } return o; }
    float dita(vec2 p, vec2 c, float a){ p-=c; p=mat2(cos(a),-sin(a),sin(a),cos(a))*p; float e=smoothstep(1.,.55,length(p/vec2(.040,.060))); vec2 z=p*vec2(1.,.72)+vec2(.006,.028); z+=.010*vec2(rumore(p*34.)-.5,rumore(p*34.+7.)-.5); float r=.5+.5*sin(length(z)*980.+atan(z.x,z.y)*1.5); return e*(.35+.65*smoothstep(.3,.8,r))*smoothstep(.25,.6,rumore(p*70.+3.)+.12); }
    void main(){ vec2 gu=(v-posa.xy)*vec2(1.,ris.y/ris.x)/posa.z; gu.y*=Fd.x/Fd.y; gu+=.5; vec4 f=texture(F,gu); float l=texture(L,gu).a; vec2 k=step(vec2(0.),gu)*step(gu,vec2(1.)); float qui=k.x*k.y; f.a*=qui; l*=qui;
      vec2 go=gu+vec2(.050,-.19); float so=0., lo=0.; for(int i=0;i<4;i++){ vec2 z=go+vec2(float(i)-1.5,1.5-float(i))*vec2(.004,.012); so+=textureLod(F,z,3.5).a*.25; lo+=textureLod(L,z,2.5).a*.25; } vec2 b=smoothstep(vec2(-.04,-.1),vec2(.04,.1),go)*smoothstep(vec2(1.04,1.1),vec2(.96,.9),go); so*=b.x*b.y; lo*=b.x*b.y;
      float caust=.55+.9*pow(nuvola(vec2(go.x*16.+go.y*5.,go.y*7.)),2.2)*lo; float A=max(so*.60,lo*.46); vec3 pc=mix(vec3(.22,.165,.20),vec3(.82,.42,.10)*caust*1.25,lo/(lo+so+.001)); vec4 r=vec4(pc*A,A);
      if(l>0.){ vec2 ce=vec2(gu.x<.5?${LX[0]}:${LX[1]},${LY}); vec2 q=(gu-ce)/vec2(.163,.363); vec2 s=(gu-vec2(${LX[1]},.5))*vec2(1.,Fd.y/Fd.x)*vec2(1.,Vd.x/Vd.y)*1.02+vec2(.515,.27); s-=(gu-ce)*vec2(1.,Fd.y/Fd.x*Vd.x/Vd.y)*dot(q,q)*.05;
        float puli=max(texture(puro,vec2(v.x,1.-v.y)).r,tutto); vec3 net=texture(V,s).rgb*vec3(1.04,.965,.84); vec3 sfo=vec3(0.); for(int i=0;i<6;i++){ float an=float(i)*1.047; sfo+=textureLod(V,s+vec2(cos(an),sin(an))*vec2(.014,.022),4.6).rgb; } sfo=sfo/6.*vec3(1.04,.965,.84);
        vec2 p=gu*vec2(1.,Fd.y/Fd.x); vec2 pw=p+(vec2(rumore(p*60.),rumore(p*60.+7.))-.5)*.0035; float gr=max(grani(pw*430.,.62),grani(pw*270.+3.,.66)), zolle=smoothstep(.34,.70,nuvola(p*vec2(15.,11.)+4.)); float sale=max(aloni(pw*17.,.62,gr)*.95,max(aloni(pw*40.+3.,.45,gr),aloni(pw*86.+8.,.40,1.)*.85)); float punti=max(gr*zolle*.95,grani(p*170.+9.,.80)*.9); float film=smoothstep(.38,.78,nuvola(p*vec2(17.,10.)))*.75+smoothstep(.55,.85,rumore(p*vec2(90.,7.)))*.18; float imp=max(dita(p,vec2(.215,.14),.45),dita(p,vec2(.80,.215),-.5));
        vec3 spo=mix(sfo,vec3(.95,.925,.88),.12+film*.42); spo=mix(spo,vec3(1.,.985,.96),clamp(sale*.80+punti*.62+imp*.20,0.,.88)); float mm=smoothstep(.35,.62,puli); float bagn=smoothstep(.2,.45,puli)*(1.-smoothstep(.5,.75,puli)); vec3 g=mix(spo,net,mm)+bagn*.12; float orlo=1.-textureLod(L,gu,4.5).a; g*=1.-orlo*.45; r=mix(r,vec4(g,1.),l); }
      r=mix(r,vec4(f.rgb,1.),f.a); o=r; }` }); posa(); }, '80% 0px');
  new ResizeObserver(posa).observe(zona); mentreVisibile(zona, { entra: () => { c.vista = 1; }, esce: () => { c.vista = 0; }, margine: '-25% 0px' });
  const segna = () => { const gx = (c.x - c.cx) / c.L + 0.5, gy = (c.y - c.cy) * c.H / c.W / c.L / FA + 0.5; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const X = Math.round(gx * 40) + i, Y = Math.round(gy * 12) + j, u = X / 40; if (Y > 1 && Y < 11 && ((u > 0.12 && u < 0.42) || (u > 0.58 && u < 0.88)) && (c.L < 1 || u > 0.58)) celle.add(X * 100 + Y); } if (!finito && celle.size > (c.L < 1 ? 26 : 13) * 9 * 0.62) fine(); };
  const fine = () => { finito = true; const s = { t: qPulito?.valori.tutto || 0 }; if (qPulito) gsap.to(s, { t: 1, duration: ridotto ? 0.01 : 0.9, ease: 'power2.out', onUpdate: () => qPulito.set('tutto', s.t) }); $('#pulisci').textContent = 'Rimetti il sale'; };
  $('#pulisci').addEventListener('click', (e) => { c.provato = true; if (!finito) return fine(); finito = false; celle.clear(); gsap.killTweensOf(qPulito?.valori || {}); qPulito?.svuota('puro'); qPulito?.set('tutto', 0); e.currentTarget.textContent = 'Pulisci tutto'; });
  const muovi = (e) => { const r = zona.getBoundingClientRect(); c.x = (e.clientX - r.left) / r.width; c.y = (e.clientY - r.top) / r.height; if (!c.giu) { c.px = c.x; c.py = c.y; } c.giu = 1; c.resta = 1; c.provato = true; c.vita = 0.4; segna(); };
  zona.addEventListener('pointermove', muovi); zona.addEventListener('pointerdown', muovi); ['pointerleave', 'pointerup', 'pointercancel'].forEach((k) => zona.addEventListener(k, (e) => { if (k === 'pointerup' && e.pointerType === 'mouse') return; c.giu = 0; }));
  ciclo((dt) => { if (!qPulito?.ok || !c.vista) return; let f = c.giu || c.resta || 0; c.resta = 0; if (!c.provato && !ridotto && c.idea < 1) { c.idea += Math.min(dt, 0.05) / 2.6; const t = clamp(c.idea), z = t * 3, onda = Math.floor(z) % 2 ? 1 - (z % 1) : z % 1, u = LX[1] - 0.10 + 0.20 * dolce(onda), w = lerp(0.36, 0.66, t); c.x = (u - 0.5) * c.L + c.cx; c.y = (w - 0.5) * FA * c.L * c.W / c.H + c.cy; if (c.idea < dt) { c.px = c.x; c.py = c.y; } f = c.idea < 1 ? 1 : 0; c.vita = 0.4; }
    if (c.vita > 0) { c.vita -= dt; qPulito.set('ago', [c.x, c.y, c.px, c.py]); qPulito.set('forza', f); qPulito.sporco = true; c.px = c.x; c.py = c.y; } }); }

/* ---------- 9. Barca: il sole passa nella lente e arriva sulla pagina ---------- */
const testa = new Sequenza(M + 'testa', { canvas: $('#testa'), subito: false, inerzia: 0.1, fuoco: [telefono ? 0.3 : 0.52, 0.5], fondo: '#3b2c22' });
quandoVicino($('#barca'), () => testa.carica());
progresso($('#barca'), (p) => { testa.vai(p); });
testa.cambia = (p) => $('#barca').style.setProperty('--lampo', (tratto(p, 0.36, 0.44) * (1 - tratto(p, 0.56, 0.66)) * 0.92).toFixed(3));

/* ---------- 11. Sera: lo stesso muro, l'ultima ombra ---------- */
let qSera; quandoVicino($('#sera'), () => { qSera = creaMuro($('#muro2'), insegna('Buonasera'), { sera: 1, tinta: [0.12, 0.27, 0.66] }); }, '60% 0px');
progresso($('#sera'), (p) => { if (p > 0) ombra.vai(lerp(93, 119, p) / 119); }, { inizio: 'top bottom', fine: 'bottom bottom' });

/* ---------- luce sulle foto, ombra sulla pagina, testata ---------- */
if (ridotto) html.style.setProperty('--s', 0); else $$('.luce').forEach((x) => progresso(x, (p) => x.style.setProperty('--s', dolce(p).toFixed(4)), { inizio: 'top 88%', fine: 'top 22%' }));
progresso(document.body, (p) => html.style.setProperty('--giro', `${lerp(-60, 62, p).toFixed(2)}deg`), { inizio: 'top top', fine: 'bottom bottom' });
righeAllEntrata('[data-righe]', { passo: 0.07 });
const voci = [...$$('.testa nav a'), $('.nome'), $('.apri')], ZONE = [['#cima', () => (ora < 0.31 ? 0 : 1)], ['#mare', () => (g.met > 0.5 ? 1 : 0)], ['#montature .quadro', (x, y) => (y < 0.2 ? 1 : 0)], ['.macro', (x, y) => (y < 0.09 && x > 0.46 && !stretta() ? 1 : 0)], ['#tavola picture', () => 0], ['#barca .quadro', (x) => (x > 0.58 ? 1 : 0)], ['#provali', () => 1], ['#sera', () => 0], ['footer', () => 1]].map(([s, f]) => [$(s), f]);
function tono() {
  const r = ZONE.map(([z, f]) => [z.getBoundingClientRect(), f]), aperto = html.classList.contains('aperto'), H = innerHeight; html.classList.toggle('in-cima', r[0][0].bottom > H * 0.55);
  voci.forEach((v) => { const b = v.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2; let t = 0; if (!aperto) for (const [q, f] of r) if (x >= q.left && x <= q.right && y >= q.top && y <= q.bottom) t = f((x - q.left) / q.width, (y - q.top) / q.height); v.style.color = t ? 'var(--panna)' : 'var(--inchiostro)'; });
}
{ let serve = true; let prima = scrollY, somma = 0; addEventListener('scroll', () => { serve = true; const d = scrollY - prima; prima = scrollY; somma = Math.sign(d) === Math.sign(somma) ? somma + d : d; if (somma > 24 && scrollY > innerHeight * 0.6) html.classList.add('via-testa'); else if (somma < -24 || scrollY < innerHeight * 0.6) html.classList.remove('via-testa'); }, { passive: true }); addEventListener('resize', () => { serve = true; }); ciclo(() => { if (serve || g.vista) { serve = false; tono(); } }); }
{ const v = $$('.testa nav a'); const o = new IntersectionObserver((x) => x.forEach((e) => { if (e.isIntersecting) v.forEach((a) => a.toggleAttribute('aria-current', a.hash === '#' + e.target.id)); }), { rootMargin: '-45% 0px -45% 0px' }); $$('main > section').forEach((s) => o.observe(s)); }
const apri = $('.apri'), menu = (si) => { html.classList.toggle('aperto', si); apri.setAttribute('aria-expanded', si); apri.textContent = si ? 'Chiudi' : 'Menu'; tono(); };
apri.addEventListener('click', () => menu(!html.classList.contains('aperto'))); $('#voci').addEventListener('click', (e) => { if (e.target.closest('a')) menu(false); }); addEventListener('keydown', (e) => { if (e.key === 'Escape' && html.classList.contains('aperto')) { menu(false); apri.focus(); } });

$('#modulo').addEventListener('submit', (e) => { e.preventDefault(); const c = $('#citta'), m = $('#mail'), okC = !!c.value.trim(), okM = !!m.value.trim() && m.checkValidity(); c.setAttribute('aria-invalid', !okC); m.setAttribute('aria-invalid', !okM); $('#esito').textContent = !okC ? 'Manca la città.' : !okM ? 'Controlla l’indirizzo email.' : 'È una prova: non abbiamo inviato né salvato niente.'; (!okC ? c : !okM ? m : null)?.focus(); });

/* ---------- avvio: la copertina è in ombra, poi arriva il sole ---------- */
await avvia([qMuro.pronta, ombra.pronta], { avanza: (k) => $('#attesa').style.setProperty('--k', k) });
tono(); if (!ridotto) { const s = { a: 0 }; gsap.to(s, { a: 1, duration: 2.1, delay: 0.25, ease: 'power2.inOut', onUpdate: () => qMuro.set('alba', s.a) }); }
