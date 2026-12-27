// Il mirino, lo scatto e la bacinella. La stampa esce dallo stesso shader del mirino: stessa inquadratura, stessi valori.
import { gsap, ridotto, clamp, lerp, tratto, segui, ciclo, Quadro, trascina, immagine } from './_shared/engine/film/index.js';
import { piazza, verticale, st } from './viaggio.js';
import * as S from './suoni.js';

const $ = (s) => document.querySelector(s), M = 'media/', R = 2200 / 1235;
export const DIAFRAMMI = ['2', '2.8', '4', '5.6', '8', '11', '16'], TEMPI = ['250', '125', '60', '30', '15', '8', '4', '2'], SECONDI = [1 / 250, 1 / 125, 1 / 60, 1 / 30, 1 / 15, 1 / 8, 1 / 4, 1 / 2];
export const m = { x: 0.46, y: 0.6, mx: 0.46, my: 0.6, i: 3, j: 3, mi: 3, mj: 3, modo: 'mirino', visto: false, provato: false, attivo: false, scatti: [] };
let q = null;

/* ---------- la fotografia: dai due anelli ai numeri dello shader ---------- */
export function resa(i, j) {
  const E = j - i, eff = E > 0 ? 1.7 * (1 - Math.exp(-E / 3.5)) : -2.5 * (1 - Math.exp(E / 3.4));
  return { E, eff, aper: Math.pow(1 - i / 6, 1.9), moto: ((x) => x * x * (3 - 2 * x))(tratto(j, 1, 7)), luce: Math.pow(2, eff), grana: 0.045 + Math.max(0, -eff) * 0.062 };
}
const FRAG = `
#define ASP vec2(ris.x/ris.y,1.)
vec3 grana_(vec3 c, vec2 p, float g){ vec2 k=floor(p); float n=caso(k)+caso(k+71.3)+caso(k*1.7+19.1)-1.5, m=rumore(p*.62)-.5; float l=dot(c,vec3(.3,.5,.2)); return c+(n*.62+m*.9)*g*(.35+2.6*l*(1.-l)); }
vec3 esponi(vec3 c){ c=lin(c)*luce; vec3 s=.62+.38*(1.-exp(-(c-.62)/.38)); c=mix(c,s,step(.62,c)); return srgb(c); }
/* Le quattro foto della stessa strada. In mezzo ai due estremi lo sfocato è calcolato: un disco di campioni, tranne sulla donna. */
vec3 strada(vec2 u, vec2 dx, vec2 dy){
  vec3 n=mix(textureGrad(S,u,dx,dy).rgb,textureGrad(N,u,dx,dy).rgb,moto); if(aper<.02) return n; vec3 b=n;
  if(aper<.985){ float fuori=1.-texture(D,u).r, r=aper*.0125*fuori; float lod=max(0.,log2(max(length(dx),length(dy))*2200.+.001)); lod=max(lod,log2(max(r*2200./4.2,1.))); vec3 s=lin(n)*.6; float W=.6;
    for(int i=0;i<30;i++){ float f=float(i)+.5; vec2 k=u+sqrt(f/30.)*r*vec2(cos(f*2.39996),sin(f*2.39996)*Sd.x/Sd.y); vec3 c=lin(mix(textureLod(S,k,lod).rgb,textureLod(N,k,lod).rgb,moto)); float w=(1.-texture(D,k).r*.96)*(1.+pow(dot(c,vec3(.34,.5,.16)),2.)*7.); s+=c*w; W+=w; }
    b=mix(n,srgb(s/W),smoothstep(.0,.0012,r)); }
  vec3 vera=mix(textureGrad(A,u,dx,dy).rgb,textureGrad(B,u,dx,dy).rgb,moto); return mix(b,vera,smoothstep(.72,1.,aper));
}
float alto(vec2 p){ return texture(onde,vec2(p.x,1.-p.y)).r; }
void main(){
  if(modo>1.5){ // la stampa: solo il riquadro, in bianco e nero
    vec2 u=taglio.xy+v*taglio.zw; vec3 c=esponi(strada(u,dFdx(u),dFdy(u))); float l=dot(lin(c),vec3(.36,.50,.14)); l=srgb(vec3(l)).r; l=mix(l,smoothstep(.02,.94,l),.62)*1.04; vec2 px=v*(taglio.z*Sd.x>taglio.w*Sd.y?vec2(1200.,800.):vec2(800.,1200.));
    vec3 g=grana_(vec3(l),px*.82,grana*1.5); vec2 w=v-.5; g*=1.-dot(w,w)*.22; o=vec4(clamp(g,0.,1.),1.); return; }
  if(modo>.5){ // la bacinella
    vec2 e=2.5/onded; vec2 gr=vec2(alto(v+vec2(e.x,0.))-alto(v-vec2(e.x,0.)),alto(v+vec2(0.,e.y))-alto(v-vec2(0.,e.y))); float lap=alto(v+vec2(e.x,0.))+alto(v-vec2(e.x,0.))+alto(v+vec2(0.,e.y))+alto(v-vec2(0.,e.y))-4.*alto(v);
    vec2 w0=(v-vR.xy)/vR.zw, u0=gira>.5?vec2(w0.y,1.-w0.x):w0; float dentro=smoothstep(.228,.25,u0.x)*(1.-smoothstep(.76,.785,u0.x))*smoothstep(.165,.20,u0.y)*(1.-smoothstep(.84,.872,u0.y));
    vec2 w=(v+gr*.040*(1.-.5*giorno)*dentro-vR.xy)/vR.zw, u=gira>.5?vec2(w.y,1.-w.x):w; vec3 c=texture(V,u).rgb;
    float ty=(u.y-.3035)/.453, sx=(u.x-mix(.331,.327,ty))/mix(.344,.350,ty); vec2 p=gira>.5?vec2(1.-ty,sx):vec2(sx,ty); vec2 pi=(p-.5)/(gira>.5?vec2(.816,.90):vec2(.90,.816))+.5;
    vec2 fw=max(fwidth(w0.xy)*2.6,vec2(1e-4)).xx, in_=smoothstep(-fw,fw,pi)*smoothstep(-fw,fw,1.-pi); float dove=in_.x*in_.y; float l=texture(P,vec2(pi.x,pi.y)).r; float nb=rumore(pi*vec2(5.,4.))*.6+rumore(pi*vec2(17.,13.))*.4;
    float den=(1.-l)*smoothstep(0.,.55,sviluppo*1.72-l-nb*.17)*dove*step(.001,sviluppo);
    vec3 rosso=c*(1.-den*.955); rosso+=vec3(1.,.22,.12)*(max(lap,0.)*1.5+pow(max(dot(normalize(vec3(-gr*3.,.4)),normalize(vec3(-.4,-.6,.7))),0.),26.)*length(gr)*7.)*dentro;
    float y=c.r; vec3 bianco=pow(vec3(y),vec3(1.12))*vec3(.985,.975,.94)*(1.-den*.955); bianco+=vec3(.9)*(max(lap,0.)*.8)*dentro;
    o=vec4(mix(rosso,bianco,giorno)*lampada*mix(.30,1.,smoothstep(.02,.17,v.y)),1.); return; }
  // il mirino
  vec2 u=(v-fR.xy)/fR.zw, dx=dFdx(u), dy=dFdy(u); vec2 d=(abs(v-qd.xy)-qd.zw)*ris; float bordo=max(d.x,d.y); vec3 c;
  if(bordo<0.){ vec2 k=(v-qd.xy)/qd.zw*.5+.5; c=esponi(strada(u,dx,dy)); c=grana_(c,k*(qd.z*ris.x>qd.w*ris.y?vec2(1200.,800.):vec2(800.,1200.))*.82,grana);
    float tx=(v.x-qd.x)/qd.z*.5+.5; c*=smoothstep(tenda-.02,tenda,tx)*smoothstep(prima,prima-.02,tx);
  } else { c=textureGrad(S,u,dx,dy).rgb; vec3 l=lin(c); float y=dot(l,vec3(.3,.5,.2)); l=mix(l,mix(vec3(y),l,.62)*.20,linee); c=srgb(l)*fuori; }
  float sp=1.1*ris.y/900.+.35; float lungo=.30; vec2 a=abs(v-qd.xy)/qd.zw; float riga=smoothstep(sp+.7,sp-.3,abs(bordo-sp)); riga*=step(1.-lungo*1.5,a.x*step(d.x,0.)+step(0.,d.x))*step(1.-lungo*1.5,a.y*step(d.y,0.)+step(0.,d.y))*step(0.,bordo+1.); 
  c=mix(c,vec3(1.,.985,.95),riga*linee); o=vec4(c,1.);
}`;
/* L'acqua: onda vera su una griglia piccola. */
const ONDE = { nome: 'onde', scala: 0.25, frag: `void main(){ if(modo<.5||modo>1.5){ o=vec4(0.); return; } vec2 e=1./onded, p=vec2(v.x,1.-v.y); vec4 c=texture(onde,p); float s=texture(onde,p+vec2(e.x,0.)).r+texture(onde,p-vec2(e.x,0.)).r+texture(onde,p+vec2(0.,e.y)).r+texture(onde,p-vec2(0.,e.y)).r;
  float h=(s*.5-c.g)*.986; h=mix(h,s*.25,.02); vec2 A=vec2(ris.x/ris.y,1.); h+=toc.z*exp(-pow(length((v-toc.xy)*A)/toc.w,2.)); o=vec4(clamp(h,-1.5,1.5),c.r,0.,1.); }` };

export function crea(canvas) {
  const vuota = document.createElement('canvas'); vuota.width = 1200; vuota.height = 800; const x = vuota.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 1200, 800);
  q = new Quadro(canvas, { texture: { S: M + 'strada.webp', N: M + 'strada-mossa.webp', A: M + 'strada-aperta.webp', B: M + 'strada-aperta-mossa.webp', D: M + 'donna.webp', V: M + 'vasca.webp', P: vuota }, passi: [ONDE],
    valori: { modo: 0, fR: [0, 0, 1, 1], qd: [0.5, 0.5, 0.2, 0.2], taglio: [0, 0, 1, 1], vR: [0, 0, 1, 1], gira: 0, aper: 0, moto: 0, luce: 1, grana: 0.04, linee: 0, fuori: 1, tenda: 0, prima: 1.1, sviluppo: 0, giorno: 0, lampada: 1, toc: [0.5, 0.5, 0, 0.03] }, frag: FRAG });
  return q;
}

/* ---------- inquadratura ---------- */
const box = $('#quadro'), corpo = $('.corpo'); let fascia = 0, foto = null;
/** Misure del riquadro in frazioni della foto: orizzontale 3:2, in verticale 2:3 (la macchina si gira come il telefono). */
export function riquadro() { const v = verticale(); if (v) { const h = 0.66; return { w: h / 1.5 / R, h }; } const w = 0.4; return { w, h: (w * R) / 1.5 }; }
const limiti = () => { const r = riquadro(); return { x0: r.w / 2 + 0.006, x1: 1 - r.w / 2 - 0.006, y0: r.h / 2 + 0.01, y1: 1 - r.h / 2 - 0.01 }; };
function posto(x, y) { const L = limiti(); return piazza(st.W, st.H - fascia * st.basso, clamp((x - L.x0) / (L.x1 - L.x0)), clamp((y - L.y0) / (L.y1 - L.y0))); }
export function misura() { fascia = corpo.offsetHeight; }
/** Punto della foto sotto un punto dello schermo, tenendo conto che la foto scorre insieme al riquadro. */
function daSchermo(X, Y) { const L = limiti(), H = st.H - fascia * st.basso, p = piazza(st.W, H, 0, 0), ax = (st.W - p.w) / (L.x1 - L.x0), ay = (H - p.h) / (L.y1 - L.y0); return [(X + ax * L.x0) / (ax + p.w), (Y + ay * L.y0) / (ay + p.h)]; }

const dentro = ([a, b, c, d]) => { const r = riquadro(), x0 = m.x - r.w / 2, y0 = m.y - r.h / 2; const w = Math.min(c, x0 + r.w) - Math.max(a, x0), h = Math.min(d, y0 + r.h) - Math.max(b, y0); return w > 0 && h > 0 && (w * h) / ((c - a) * (d - b)) > 0.55; };
function frase() {
  const { aper, moto, E } = resa(m.i, m.j), donna = dentro([0.68, 0.45, 0.80, 0.9]), tram = dentro([0.385, 0.46, 0.49, 0.64]), uomo = dentro([0.232, 0.52, 0.312, 0.78]), gatto = dentro([0.048, 0.75, 0.086, 0.81]);
  const f = aper > 0.7 ? (donna ? 'A fuoco solo lei.' : 'Tutto morbido: il fuoco è sulla donna.') : aper > 0.2 ? (donna ? 'Lei è nitida, lo sfondo si scioglie.' : 'Lo sfondo si scioglie.') : gatto ? 'Nitido tutto, anche il gatto sotto la macchina.' : 'A fuoco tutta la via.';
  const t = moto > 0.5 ? (tram ? 'Il tram diventa una scia.' : uomo ? 'Chi cammina sparisce.' : 'Chi si muove sparisce.') : moto > 0.12 ? 'Il movimento comincia a vedersi.' : tram ? 'Il tram è fermo.' : uomo ? 'Il passante è fermo a metà passo.' : 'Tutto fermo.';
  const l = E < -1.4 ? 'Poca luce, sale la grana.' : E > 2.4 ? 'Troppa luce, i bianchi bruciano.' : 'Luce giusta.';
  return `${f} ${t} ${l}`;
}
let detta = ''; const pFrase = $('#frase');
function scrivi() { const f = frase().replace(/ (il|la|i|lo|a|è|si|sulla|una) /g, ' $1\u00a0'); if (f !== detta) { detta = f; pFrase.textContent = f; } }

/* ---------- ghiere ---------- */
function ghiera(cv, voci, chiave, dice) {
  const x = cv.getContext('2d'); let W = 0, H = 0, k = 1, preso = false, ultimo = -1, visto = NaN;
  const passo = () => Math.max(58, Math.min(W * 0.17, 104));
  const mis = () => { const r = cv.getBoundingClientRect(); k = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height; if (!W) return; cv.width = Math.round(W * k); cv.height = Math.round(H * k); visto = NaN; };
  new ResizeObserver(mis).observe(cv);
  const max = voci.length - 1, vai = (n, tasto) => { m['m' + chiave] = clamp(Math.round(n), 0, max); tocca(); if (tasto) S.tacca(); };
  trascina(cv, { passoTasti: 1, inizio: () => { preso = true; tocca(); S.sblocca(); }, muovi: (g) => { if (g.tasto) return; m['m' + chiave] = m[chiave] = clamp(m[chiave] - g.dx / passo(), -0.3, max + 0.3); }, fine: (g) => { preso = false; let n = m[chiave] - (g.vx * 60) / passo(); if (Math.abs(g.tx) < 5) { const r = cv.getBoundingClientRect(); n = m[chiave] + Math.round(((g.x - r.left) - W / 2) / passo()); } vai(n); } });
  cv.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); vai(Math.round(m['m' + chiave]) + d, true); } if (e.key === 'Home') { e.preventDefault(); vai(0, true); } if (e.key === 'End') { e.preventDefault(); vai(max, true); } });
  return (dt) => {
    if (!preso) m[chiave] = Math.abs(m[chiave] - m['m' + chiave]) < 0.002 ? m['m' + chiave] : segui(m[chiave], m['m' + chiave], 11, dt);
    const v = m[chiave], n = clamp(Math.round(v), 0, max); if (n !== ultimo) { if (ultimo >= 0) S.tacca(); ultimo = n; cv.setAttribute('aria-valuenow', n); cv.setAttribute('aria-valuetext', dice(n)); }
    if (v === visto || !W) return; visto = v; x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, W, H);
    // proiezione su un cilindro: al centro si legge, ai lati gira via
    const Rg = W * 0.5, p = passo(), cx = W / 2, base = H * 0.56, g = Math.min(H * 0.42, 34), giro = (d) => { const a = (d * p) / Rg; return Math.abs(a) > 1.5 ? null : [cx + Math.sin(a) * Rg, Math.cos(a)]; };
    for (let t = -4; t <= (max + 1) * 8 - 4 + 8; t++) { const r = giro(t / 8 - v); if (!r) continue; const pieno = t % 8 === 0 && t >= 0 && t <= max * 8, l = r[1]; x.fillStyle = `rgba(201,196,188,${(pieno ? 0.95 : 0.34) * l * l})`; x.fillRect(r[0] - (pieno ? 1 : 0.5), base + 7, (pieno ? 2 : 1), pieno ? H * 0.26 : H * 0.15); }
    x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    voci.forEach((s, i) => { const r = giro(i - v); if (!r) return; const c = clamp(1 - Math.abs(i - v)); x.save(); x.translate(r[0], base - 4); x.scale(Math.max(r[1], 0.05), 1); x.font = `${Math.round(400 + c * 200)} ${lerp(g * 0.72, g, c)}px Schibsted`; x.fillStyle = c > 0.5 ? '#efebe4' : `rgba(201,196,188,${0.8 * r[1]})`; x.fillText(s, 0, 0); x.restore(); });
    x.fillStyle = '#ff2a12'; x.beginPath(); x.moveTo(cx - 6, H); x.lineTo(cx + 6, H); x.lineTo(cx, H - 9); x.fill();
  };
}
const giraN = ghiera($('#gh-n'), DIAFRAMMI, 'i', (n) => `f ${DIAFRAMMI[n]}. ${n < 2 ? 'Aperto, a fuoco una cosa sola' : n > 4 ? 'Chiuso, a fuoco tutta la via' : 'A metà'}`);
const giraT = ghiera($('#gh-t'), TEMPI.map((t) => '1/' + t), 'j', (n) => `un ${TEMPI[n]}esimo di secondo. ${n < 3 ? 'Il movimento è fermo' : n > 4 ? 'Il movimento lascia la scia' : 'Comincia a vedersi'}`);

/* ---------- gesti sul mirino ---------- */
let demo = null, attesa = 1.4, riposo = [0.46, 0.6], fermo = 0, sopra = false;
function tocca() { if (!m.provato) { m.provato = true; } demo?.kill(); demo = null; }
const scena = $('#p-scatta');
/** Finché nessuno prova, il mirino si muove da solo: donna, tram, passante, con i valori giusti per ciascuno. */
const POSE = [[0.70, 0.70, 0, 1], [0.44, 0.56, 5, 7], [0.29, 0.66, 5, 2], [0.80, 0.30, 1, 1]]; let posa = 0;
function mostra(dt) { if (m.provato || ridotto || !m.attivo || m.modo !== 'mirino') return; if (demo) return; attesa -= dt; if (attesa > 0) return; const p = POSE[posa++ % POSE.length]; demo = gsap.to(m, { mx: p[0], my: p[1], mi: p[2], mj: p[3], duration: 1.9, ease: 'power2.inOut', onComplete: () => { demo = null; attesa = 1.5; } }); }

export function gesti() {
  const su = (e) => { const [x, y] = daSchermo(e.clientX, e.clientY - scena.getBoundingClientRect().top); m.mx = x; m.my = y; };
  scena.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || !m.attivo || m.modo !== 'mirino') return; if (e.target.closest('.corpo')) { if (sopra) { sopra = false;[m.mx, m.my] = riposo; } return; } if (e.isTrusted) tocca(); sopra = true; su(e); });
  let vx = 0; // dito: la strada scorre sotto il riquadro come una mappa
  trascina(box, { asse: 'x', passoTasti: 1, inizio: ({ e }) => { S.sblocca(); vx = 0; if (e.pointerType !== 'mouse') tocca(); }, muovi: (g) => { if (g.tasto || g.e.pointerType === 'mouse' || m.modo !== 'mirino') return; muoviDito(g); }, fine: () => {} });
  const terra = $('#mirino'); terra.style.touchAction = 'pan-y'; let id = null, X = 0, Y = 0;
  scena.addEventListener('pointerdown', (e) => { if (e.target.closest('.corpo,#quadro') || e.pointerType === 'mouse') return; id = e.pointerId; X = e.clientX; Y = e.clientY; if (m.modo === 'mirino') tocca(); });
  scena.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const g = { dx: e.clientX - X, dy: e.clientY - Y }; X = e.clientX; Y = e.clientY; if (m.modo === 'mirino') muoviDito(g); }); ['pointerup', 'pointercancel'].forEach((k) => scena.addEventListener(k, () => { id = null; }));
  function muoviDito(g) { const L = limiti(), p = piazza(st.W, st.H - fascia, 0, 0), ax = (st.W - p.w) / (L.x1 - L.x0), ay = (st.H - fascia - p.h) / (L.y1 - L.y0); m.mx = clamp(m.mx + (Math.abs(ax) > p.w * 0.35 ? g.dx / ax : g.dx / (ax + p.w)), L.x0, L.x1); if (Math.abs(ay + p.h) > 20) m.my = clamp(m.my + g.dy / (ay + p.h), L.y0, L.y1); }
  scena.addEventListener('click', (e) => { if (!m.attivo || m.modo !== 'mirino' || e.target.closest('.corpo') || e.pointerType === 'touch') return; su(e); scatta(); });
  box.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { e.preventDefault(); tocca(); const L = limiti(); m.mx = clamp(m.mx + d[0] * 0.03, L.x0, L.x1); m.my = clamp(m.my + d[1] * 0.04, L.y0, L.y1); } if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) scatta(); } });
  $('#scatto').addEventListener('click', () => { tocca(); scatta(); }); $('#ancora').addEventListener('click', () => torna(true));
  const s = $('#suono'); s.addEventListener('click', () => { const si = s.getAttribute('aria-pressed') !== 'true'; s.setAttribute('aria-pressed', si); s.textContent = si ? 'Suono acceso' : 'Suono spento'; S.suoni.attivi = si; if (si) { S.sblocca(); S.tacca(); } });
  // l'acqua si muove con mouse e dito
  let lx = 0, ly = 0; scena.addEventListener('pointermove', (e) => { if (m.modo !== 'vasca' || !q) return; const x = e.clientX / st.W, y = e.clientY / st.H, k = Math.hypot(x - lx, y - ly); lx = x; ly = y; onda(x, y, Math.min(k * 2.2, 0.16)); agita = Math.min(agita + k * 0.9, 1.6); }, { passive: true });
}

/* ---------- lo scatto ---------- */
let agita = 0, svil = 0, goccio = 0, finita = false, fase = null; const nuova = new Set(); export const suStampa = (f) => nuova.add(f);
const onda = (x, y, f, r = 0.03) => { colpi.push([x, y, f, r]); if (colpi.length > 6) colpi.shift(); }; const colpi = [];
const aspetta = (s) => new Promise((r) => { gsap.delayedCall(s, r); });
/** Fa la stampa: disegna il solo riquadro a tutto quadro con lo stesso shader e lo ricopia su un canvas suo. */
export function stampa(c) {
  const alta = c.h * 1235 > c.w * 2200, t = document.createElement('canvas'); t.width = alta ? 800 : 1200; t.height = alta ? 1200 : 800; const x = t.getContext('2d', { willReadFrequently: false }); x.imageSmoothingQuality = 'high';
  const r = resa(c.i, c.j); q.set('modo', 2); q.set('taglio', [c.x, c.y, c.w, c.h]); q.set('aper', r.aper); q.set('moto', r.moto); q.set('luce', r.luce); q.set('grana', r.grana); q.sporco = true; const vis = q.visibile; q.visibile = true; q._passo(0); x.drawImage(q.canvas, 0, 0, t.width, t.height); q.visibile = vis; q.set('modo', 0); q.sporco = true; return t;
}
async function scatta() {
  if (m.modo !== 'mirino') return; m.modo = 'scatto'; const i = clamp(Math.round(m.mi), 0, 6), j = clamp(Math.round(m.mj), 0, 7); m.i = m.mi = i; m.j = m.mj = j; m.mx = m.x; m.my = m.y;
  const r = riquadro(), L = limiti(), sec = SECONDI[j], b = $('#scatto'); b.classList.add('giu'); setTimeout(() => b.classList.remove('giu'), 160); S.otturatore(sec);
  const c = { x: clamp(m.x, L.x0, L.x1) - r.w / 2, y: clamp(m.y, L.y0, L.y1) - r.h / 2, w: r.w, h: r.h, i, j }; let img;
  if (!q?.ok) { img = await senzaWebgl(c); m.modo = 'mirino'; m.scatti.push({ ...c, img }); nuova.forEach((f) => f(m.scatti.at(-1))); $('#conta').textContent = m.scatti.length % 6 ? 'Fatta, è nel provino.' : 'Rullino finito.'; return; }
  box.style.visibility = 'hidden'; const T = Math.max(0.16, sec);
  // la pellicola vede solo il riquadro, per il tempo scelto: la luce si accumula, le scie si allungano
  fase = { posa: 0 }; q.set('fuori', 0); q.set('linee', 0); q.set('prima', 0); q.set('tenda', 0);
  const tl = gsap.timeline(); const s = { p: 0, t: 0 }; tl.to(s, { p: 1.05, duration: ridotto ? 0.01 : 0.05, ease: 'none', onUpdate: () => q.set('prima', s.p) }).to(fase, { posa: 1, duration: T, ease: 'none' }, 0).to(s, { t: 1.05, duration: ridotto ? 0.01 : 0.06, ease: 'none', onUpdate: () => q.set('tenda', s.t) }, T); await tl;
  fase = null; img = stampa(c); const scatto = { ...c, img, nome: `f/${DIAFRAMMI[i]}  1/${TEMPI[j]}` }; m.scatti.push(scatto); nuova.forEach((f) => f(scatto)); await q.texture('P', img);
  // camera oscura
  q.svuota('onde'); m.modo = 'vasca'; svil = 0; agita = 0; finita = false; goccio = 0.5; q.set('sviluppo', 0); q.set('giorno', 0); q.set('lampada', 0); q.set('modo', 1); q.set('fuori', 1); q.set('tenda', 0); q.set('prima', 1.1); m.spinta = 0;
  $('.bacinella').hidden = false; document.documentElement.classList.add('in-rosso'); const ult = m.scatti.length >= 6;
  $('#affiora').textContent = 'Affiora da sola. Muovi l’acqua e fa prima.'; $('#ancora').textContent = ult ? 'Rullino nuovo' : 'Scatta ancora'; $('#ancora').focus({ preventScroll: true }); await aspetta(0.28);
  gsap.to({ k: 0 }, { k: 1, duration: 0.9, ease: 'power1.out', onUpdate() { q.set('lampada', this.targets()[0].k); } }); onda(0.5, 0.42, 0.5, 0.12); S.goccia();
}
function finisci() { finita = true; S.interruttore(); const n = m.scatti.length; $('#affiora').textContent = n >= 6 ? 'Era l’ultima del rullino. Guardale tutte insieme.' : `Eccola. ${['Prima', 'Seconda', 'Terza', 'Quarta', 'Quinta'][n - 1]} di\u00a0sei.`; document.documentElement.classList.remove('in-rosso'); const g = { k: 0 }; gsap.to(g, { k: 1, duration: ridotto ? 0.01 : 0.35, ease: 'steps(3)', onUpdate: () => q.set('giorno', g.k) }); }
/** Torna al mirino: la leva fa avanzare la pellicola. */
function torna(fuoco) { if (m.modo !== 'vasca') return; if (m.scatti.length >= 6) { m.scatti.length = 0; nuova.forEach((f) => f(null)); } S.leva(); m.modo = 'mirino'; document.documentElement.classList.remove('in-rosso'); $('.bacinella').hidden = true; q.set('modo', 0); q.set('lampada', 1); box.style.visibility = ''; $('#conta').textContent = m.scatti.length ? ['', 'Ne resta una', 'Ne restano due', 'Ne restano tre', 'Ne restano quattro', 'Ne restano cinque'][6 - m.scatti.length] : 'Rullino da sei'; if (fuoco) $('#scatto').focus({ preventScroll: true }); const g = { k: 0 }; q.set('linee', 0); q.set('fuori', 0); gsap.to(g, { k: 1, duration: 0.35, onUpdate: () => { q.set('linee', g.k); q.set('fuori', g.k); } }); }
export { torna, scatta, finisci };

/** Riserva senza WebGL: la stessa stampa, più semplice, fatta con i pixel. */
async function senzaWebgl(c) {
  const r = resa(c.i, c.j), alta = verticale(), W = alta ? 500 : 750, H = alta ? 750 : 500, t = document.createElement('canvas'); t.width = W; t.height = H; const x = t.getContext('2d');
  const pesi = [['strada', 1], ['strada-mossa', r.moto], ['strada-aperta', r.aper], ['strada-aperta-mossa', r.aper * r.moto]]; for (const [n, k] of pesi) { if (k < 0.02) continue; const f = await immagine(M + n + '.webp'); x.globalAlpha = k; x.drawImage(f, c.x * f.width, c.y * f.height, c.w * f.width, c.h * f.height, 0, 0, W, H); }
  const d = x.getImageData(0, 0, W, H), p = d.data; for (let k = 0; k < p.length; k += 4) { let l = (p[k] * 0.36 + p[k + 1] * 0.5 + p[k + 2] * 0.14) / 255; l = Math.min(1, l * Math.pow(r.luce, 0.45)); l = lerp(l, l * l * (3 - 2 * l), 0.6) + (Math.random() - 0.5) * r.grana * 2; p[k] = p[k + 1] = p[k + 2] = clamp(l) * 255; } x.putImageData(d, 0, 0); return t;
}

/* ---------- ciclo ---------- */
export function passo(dt, linee) {
  if (!q?.ok) return; const v = verticale();
  if (m.modo === 'mirino') mostra(dt);
  giraN(dt); giraT(dt); const L = limiti(); m.mx = clamp(m.mx, L.x0, L.x1); m.my = clamp(m.my, L.y0, L.y1);
  if (m.modo === 'mirino') { const f = m.provato ? 13 : 7, px = m.x, py = m.y; m.x = segui(m.x, m.mx, f, dt); m.y = segui(m.y, m.my, f, dt); if (Math.abs(m.x - m.mx) + Math.abs(m.y - m.my) < 2e-4) { m.x = m.mx; m.y = m.my; } fermo = Math.hypot(m.x - px, m.y - py) / dt < 0.05 ? fermo + dt : 0; if (sopra && fermo > 0.16) riposo = [m.x, m.y]; scrivi(); }
  const r = resa(m.i, m.j), p = posto(m.x, m.y), rq = riquadro(), W = st.W, H = st.H; q.set('fR', [p.x / W, p.y / H, p.w / W, p.h / H]);
  const cx = p.x + m.x * p.w, cy = p.y + m.y * p.h, w = rq.w * p.w, h = rq.h * p.h; q.set('qd', [cx / W, cy / H, w / 2 / W, h / 2 / H]);
  if (m.modo === 'mirino') { q.set('aper', r.aper * linee); q.set('moto', r.moto * linee); q.set('luce', lerp(1, r.luce, linee)); q.set('grana', r.grana * linee); if (q.valori.linee !== linee && !gsap.isTweening(q)) q.set('linee', Math.min(linee, 1)); box.style.transform = `translate(${cx - w / 2}px,${cy - h / 2}px)`; box.style.width = w + 'px'; box.style.height = h + 'px'; }
  if (fase) { q.set('aper', r.aper); q.set('moto', r.moto * fase.posa); q.set('luce', r.luce * lerp(0.12, 1, fase.posa)); q.set('grana', r.grana); }
  if (m.modo === 'vasca') {
    const Hs = H - fascia, z = lerp(1, 0, Math.pow(1 - tratto(svil, 0, 1), 2)); q.set('gira', v ? 1 : 0);
    if (v) { const w0 = Math.max(W, Hs / R), bw = lerp(w0 * 1.02, Math.min((0.8 * W) / 0.453, (0.8 * Hs) / 0.344 / R), z), bh = bw * R; q.set('vR', [(W * 0.5 - 0.47 * bw) / W, (Hs * 0.52 - 0.5025 * bh) / H, bw / W, bh / H]); } else { const h0 = Math.max(Hs, W / R) * 1.02, bh = lerp(h0, Math.max(h0, (0.72 * Hs) / 0.453), z), bw = bh * R; q.set('vR', [(W * 0.5 - 0.5025 * bw) / W, (Hs * 0.53 - 0.53 * bh) / H, bw / W, bh / H]); }
    agita = Math.max(0, agita - dt * 0.8); svil = Math.min(1, svil + (dt / 6.2) * (1 + agita * 1.1)); q.set('sviluppo', svil); if (svil >= 0.985 && !finita) finisci();
    goccio -= dt; if (goccio < 0 && !ridotto) { goccio = 1.1 + Math.random() * 1.6; const x = 0.28 + Math.random() * 0.44, y = 0.16 + Math.random() * 0.5; onda(x, y, 0.34, 0.022); if (Math.random() < 0.6 && !finita) S.goccia(); }
    const o = colpi.shift(); q.set('toc', o || [0.5, 0.5, 0, 0.03]); q.continuo = true;
  } else q.continuo = false;
}

/** Senza WebGL il mirino resta: la foto è un'immagine, il riquadro una cornice, la stampa si fa con i pixel. */
export function passoFermo(dt) {
  const img = scena.querySelector('.riserva'), r = scena.getBoundingClientRect(); st.W = r.width; st.H = r.height; st.basso = 1; fascia = corpo.offsetHeight; m.attivo = true; m.provato = true;
  giraN(dt); giraT(dt); const L = limiti(); m.mx = clamp(m.mx, L.x0, L.x1); m.my = clamp(m.my, L.y0, L.y1); m.x = segui(m.x, m.mx, 13, dt); m.y = segui(m.y, m.my, 13, dt); if (sopra) riposo = [m.x, m.y]; scrivi();
  const p = posto(m.x, m.y), q_ = riquadro(), w = q_.w * p.w, h = q_.h * p.h; Object.assign(img.style, { inset: 'auto', left: p.x + 'px', top: p.y + 'px', width: p.w + 'px', height: p.h + 'px' });
  Object.assign(box.style, { width: w + 'px', height: h + 'px', transform: `translate(${p.x + m.x * p.w - w / 2}px,${p.y + m.y * p.h - h / 2}px)` });
}
