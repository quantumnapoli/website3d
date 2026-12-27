// Veglia. La pagina è una giornata: comincia alle 23 e finisce alle 23. In verticale il tempo, in orizzontale quanto è profondo il sonno.
import { gsap, ScrollTrigger, ridotto, telefono, dito, clamp, lerp, tratto, dolce, segui, ciclo, scorri, progresso, quandoVicino, mentreVisibile, Sequenza, Quadro, premi, trascina, avvia, foto } from './_shared/engine/film/index.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const M = 'media/', html = document.documentElement, piedi = matchMedia('(max-width:760px),(max-aspect-ratio:21/20)'); // «in piedi»: telefono e tablet verticale
let vert = piedi.matches, vw = innerWidth, vh = innerHeight, sh = innerHeight; // sh: altezza vera delle scene (100svh)
scorri({ lerp: 0.09 });

/* ---------- la notte: una sola serie di dati per la riga, l'ora e il grafico ---------- */
const min = (s) => { const [h, m] = s.split(':').map(Number); return (h * 60 + m + 60) % 1440; }; // minuti dalle 23:00
const orario = (m) => { const t = (Math.floor(m) + 1380) % 1440; return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
const FASI = { S: { n: 'sveglio', d: 0, bat: 62, res: 15 }, R: { n: 'sogno', d: 1 / 3, bat: 60, res: 15 }, L: { n: 'leggero', d: 2 / 3, bat: 56, res: 14 }, P: { n: 'profondo', d: 1, bat: 50, res: 12 } };
const NOTTE = [['23:00', 'S'], ['23:14', 'L'], ['23:38', 'P'], ['00:08', 'L'], ['00:32', 'R'], ['00:46', 'L'], ['01:04', 'P'], ['01:24', 'L'], ['02:24', 'P'], ['03:22', 'R'], ['04:10', 'L'], ['04:34', 'P'], ['04:46', 'L'], ['05:12', 'S'], ['05:18', 'L'], ['05:36', 'R'], ['06:20', 'L'], ['06:50', 'S']].map(([o, f]) => ({ m: min(o), f }));
const faseA = (m) => { if (m >= 480) return 'S'; let f = 'S'; for (const t of NOTTE) { if (t.m <= m) f = t.f; else break; } return f; };

/* ---------- la riga che attraversa la pagina ---------- */
const tela = $('#riga'), cx = tela.getContext('2d'), punto = Object.assign(document.createElement('i'), { id: 'punto' }), etichetta = $('#ora'), eOra = $('#ora b'), eFase = $('#ora span'); tela.after(punto); punto.setAttribute('aria-hidden', 'true');
const LUNA = [228, 231, 255], SCURO = [23, 18, 63], misto = (a, b, k) => `rgb(${a.map((x, i) => Math.round(lerp(x, b[i], k))).join()})`;
let zone = [], stanzaZ = null, ancore = [], cambi = [], testa = 0, ora = 0, giorno = 0, X0 = 0, AMP = 0, AMPIA = 0, sporca = true; // giorno: quanta alba c'è nella stanza (0..1)
/** Quota della pagina (px) → minuti dalle 23:00, e viceversa. */
const oraA = (y) => { let a = ancore[0]; for (const b of ancore) { if (y < b.y) return a === b ? b.m : lerp(a.m, b.m, (y - a.y) / Math.max(1, b.y - a.y)); a = b; } return a.m; };
const quotaDi = (m) => { let a = ancore[0]; for (const b of ancore) { if (m < b.m) return lerp(a.y, b.y, (m - a.m) / Math.max(1e-6, b.m - a.m)); a = b; } return a.y; };
function misura() {
  vert = piedi.matches; vw = html.clientWidth; vh = innerHeight; sh = $('#cima .scena').clientHeight || vh; testa = vh * 0.5; X0 = vert ? 16 : vw * 0.05; AMP = vert ? 22 : vw * 0.092; AMPIA = vert ? 22 : vw * 0.31;
  zone = $$('main > section').map((el) => { const r = el.getBoundingClientRect(); return { el, id: el.id, su: r.top + scrollY, giu: r.bottom + scrollY, tono: el.dataset.tono }; });
  stanzaZ = zone.find((z) => z.id === 'notte'); ancore = [{ y: testa, m: 0 }]; const fondo = html.scrollHeight - vh + testa;
  zone.forEach((z) => z.el.dataset.ore.split(' ').forEach((s) => { const [f, o] = s.split('@'); let y = lerp(z.su, z.giu, +f), m = min(o); if (z.id === 'avviso' && +f) { m = 1440; y = fondo; } if (y > testa + 1) ancore.push({ y, m }); }));
  cambi = []; const giri = NOTTE.map((t) => ({ y: quotaDi(t.m), d: FASI[t.f].d })); giri.forEach((t, i) => { if (!i) return; const vicino = Math.min(t.y - giri[i - 1].y, (giri[i + 1]?.y ?? 1e9) - t.y); cambi.push({ y: t.y, k: t.d - giri[i - 1].d, l: Math.min(vh * 0.2, vicino * 0.95) }); });
  const k = Math.min(devicePixelRatio || 1, 2), w = vert ? 60 : Math.ceil(X0 + AMPIA + 12), h = vh + (dito ? 90 : 0); tela.style.width = w + 'px'; tela.style.height = h + 'px'; tela.width = w * k; tela.height = h * k; cx.setTransform(k, 0, 0, k, 0, 0); sporca = true;
}
const profondita = (y) => { let d = 0; for (const c of cambi) { if (y < c.y - c.l / 2) break; d += c.k * dolce(tratto(y, c.y - c.l / 2, c.y + c.l / 2)); } return d; };
const xA = (y) => { const s = stanzaZ; const k = s ? dolce(tratto(y, s.su, s.su + vh * 0.5)) * (1 - dolce(tratto(y, s.giu - vh * 0.8, s.giu - vh * 0.2))) : 0; return X0 + profondita(y) * lerp(AMP, AMPIA, k); };
const imbruna = (z, y) => tratto(y, lerp(z.su, z.giu, 0.495), lerp(z.su, z.giu, 0.505)); // il tramonto: da scuro su pesca a luna su notte
const colore = (z, y) => (z.id === 'tramonto' ? misto(SCURO, LUNA, imbruna(z, y)) : z.id === 'notte' ? misto(LUNA, SCURO, tratto(giorno, 0.42, 0.48)) : z.tono === 'alba' ? misto(SCURO, SCURO, 0) : misto(LUNA, LUNA, 0));
let S = -1, sx = 0;
function disegna() {
  S = scrollY; sporca = false; const capo = S + testa; cx.clearRect(0, 0, tela.width, tela.height);
  for (const z of zone) {
    if (z.giu < S || z.su > capo || z.id === 'mattino') continue; const a = Math.max(z.su, S), b = Math.min(z.giu, capo); const g = cx.createLinearGradient(0, 0, 0, testa); [0.14, 0.32, 0.5, 0.6, 0.7, 0.8, 0.9, 1].forEach((s) => g.addColorStop(s, colore(z, S + s * testa).replace('rgb', 'rgba').replace(')', `,${s <= 0.5 ? (s - 0.14) * 1.53 : lerp(0.55, 1, (s - 0.5) * 2)})`)));
    cx.strokeStyle = g; cx.lineWidth = vert ? 1.5 : 1.75; cx.beginPath(); for (let y = a; y < b + 4; y += 4) { const q = Math.min(y, b); y === a ? cx.moveTo(xA(q), q - S) : cx.lineTo(xA(q), q - S); } cx.stroke();
  }
  ora = oraA(capo); const qui = zone.find((z) => z.su <= capo && z.giu > capo) || zone[0], x = xA(capo), col = colore(qui, capo), via = qui.id === 'mattino' ? 0 : 1;
  punto.style.transform = `translate(${x}px,${testa}px)`; punto.style.color = col; punto.style.opacity = via;
  const lato = qui.id === 'notte' && x > X0 + 90 ? tratto(giorno, 0.37, 0.51) : 0; if (!vert) { etichetta.style.transform = `translate(${lato > 0.5 ? x - 18 : x + 18}px,${testa}px) translate(${lato > 0.5 ? '-100%' : 0},-50%)`; etichetta.style.color = col; etichetta.style.opacity = via * Math.abs(lato * 2 - 1); } else etichetta.removeAttribute('style');
  const o = orario(ora), f = FASI[faseA(ora)].n; if (eOra.dataset.o !== o) { eOra.dataset.o = o; eOra.innerHTML = o.replace(/\d/g, '<i>$&</i>'); } if (eFase.textContent !== f) eFase.textContent = f;
  tono(); notte();
}
/** Il colore della testata segue ciò che ha sotto. All'alba, su schermo largo, ogni voce cambia quando la luce arriva a lei. */
const VOCI = $$('.testa nav a'), ARRIVA = [0.6, 0.49, 0.55, 0.55, 0.6, 0.65];
function tono() { const y = S + 34, z = zone.find((k) => k.su <= y && k.giu > y) || zone[0]; const c = z.id === 'notte' ? (giorno > 0.48 ? 'alba' : 'luna') : z.id === 'caffe' ? 'alba' : z.id === 'tramonto' ? (imbruna(z, y) > 0.5 ? 'luna' : 'alba') : z.tono; html.style.setProperty('--inchiostro', c === 'alba' ? '#17123f' : '#e4e7ff'); html.style.setProperty('--inchiostro-nome', z.id === 'caffe' && !vert ? '#e4e7ff' : z.id === 'notte' && !vert && giorno > 0.2 ? '#17123f' : 'inherit'); html.classList.toggle('di-giorno', c === 'alba'); VOCI.forEach((a, i) => { a.style.color = z.id === 'notte' && !vert ? (giorno > ARRIVA[i] ? '#17123f' : '#e4e7ff') : ''; }); html.classList.toggle('velata', z.id === 'giorno' || z.id === 'domande'); }
ciclo(() => { if (scrollY !== S || sporca) disegna(); });

/** Testi che compaiono e spariscono dentro una scena ferma. */
function finestre(el, p, conv = parseFloat) { el.forEach((e) => { e._da ??= e.dataset.da ? conv(e.dataset.da) : -1e9; e._a ??= e.dataset.a ? conv(e.dataset.a) : 1e9; e.classList.toggle('vivo', p >= e._da && p < e._a); }); }
/** Battito doppio, 0..1. */
const battito = (t, bpm = 52) => { const f = (t * bpm / 60) % 1; return Math.exp(-f * 9) + (f > 0.24 ? 0.55 * Math.exp(-(f - 0.24) * 11) : 0); };
/** In fondo alla scena la foto si spegne nella tinta della pagina. */
const SFUMA = `const vec3 PAGINA=vec3(.0392,.0353,.1647); vec3 sfuma(vec3 c, float b){ return mix(c, PAGINA, smoothstep(1.02-b*1.1, 1.3-b, v.y)); }\n`;

/** Finché le immagini non sono arrivate un Quadro dipinge nero: la scena resta del colore della pagina, poi emerge. */
const emerge = (q) => { q.pronta.then(() => requestAnimationFrame(() => q.canvas.classList.add('arrivata'))); return q; };

/* ---------- 1. Cima: la mano, l'anello, la luna che si sposta ---------- */
const luna = new Sequenza(M + 'notte', { subito: false });
const cima = { p: 0, apri: ridotto ? 1 : 0, mx: 0, my: 0 }, RT = 16 / 9;
const qMano = new Quadro($('#mano'), {
  texture: { K: foto(M + 'mano'), N: luna }, valori: { z: 1.9, T: [0.72, 0.6], m: 0, polso: 0, luce: 0, buio: 0, kr: telefono ? [0.39985, 0.5] : [0, 1], nr: telefono ? [0.40156, 0.421875] : [0, 1] },
  frag: SFUMA + `void main(){ vec2 u=vec2(.643,.6)+(v-T)*vec2(1.,ris.y/ris.x*16./9.)/z; vec3 k=texture(K,vec2((u.x-kr.x)/kr.y,u.y)).rgb, n=texture(N,vec2((u.x-nr.x)/nr.y,u.y)).rgb;
    float d=length((u-vec2(.6385,.5918))*vec2(1.,.5625)); k=lin(k); float verde=max(0.,k.g-max(k.r,k.b)); vec3 alone=vec3(.10,.95,.36)*exp(-d*d/.00035)*.10;
    k+=vec3(.25,1.,.5)*verde*(polso*1.5)+alone*polso*step(.0005,k.g); float buia=smoothstep(.0,.05,d); k*=mix(1.,luce,buia*.96+.04); k=srgb(k); o=vec4(sfuma(mix(k,n,m*step(.001,m)),buio),1.); }`,
});
function posaCima() {
  const copre = Math.max(1, (sh / vw) * RT), p = cima.p, s = ridotto ? (p > 0.3 ? 1 : 0) : dolce(tratto(p, 0.1, 0.56)); const z0 = vert ? copre * 1.2 : Math.max(2.06, copre * 1.6), z1 = copre * 1.02;
  const z = lerp(z0 * lerp(1.22, 1, cima.apri), z1, s), W = 1 / z, H = (sh / vw * RT) / z; // larghezza e altezza visibili, in frazioni della foto
  const a = telefono ? 0.4016 : 0, b = telefono ? 0.8234 : 1; let Tx = lerp(vert ? 0.54 : 0.765, vert ? 0.5 : 0.73, s) + cima.mx * 0.008, Ty = lerp(vert ? 0.66 : 0.675 + 0.08 * tratto(vw / sh, 1.7, 2.05), 0.6, s) + cima.my * 0.008;
  Tx = clamp(Tx, (0.643 + W - b) / W, (0.643 - a) / W); Ty = clamp(Ty, (0.6 + H - 1) / H, 0.6 / H);
  qMano.set('z', z); qMano.set('T', [Tx, Ty]); qMano.set('m', dolce(tratto(p, 0.2, 0.4))); qMano.set('buio', tratto(p, 0.82, 1)); qMano.set('luce', cima.apri);
  luna.vai((14 + 34 * tratto(p, 0.18, 0.96)) / 119);
}
progresso($('#cima'), (p) => { cima.p = p; posaCima(); finestre($$('#cima .tempo'), p); });
if (!dito && !ridotto) { let mx = 0, my = 0; addEventListener('pointermove', (e) => { mx = e.clientX / vw - 0.5; my = e.clientY / vh - 0.5; }, { passive: true }); ciclo((dt) => { if (!qMano.visibile || Math.abs(cima.mx - mx) + Math.abs(cima.my - my) < 1e-3) return; cima.mx = segui(cima.mx, mx, 3, dt); cima.my = segui(cima.my, my, 3, dt); posaCima(); }); }
if (!ridotto) qMano.prima = (dt, t) => { if (cima.p < 0.42) qMano.set('polso', battito(t) * dolce(cima.apri)); };

/* ---------- 2. L'anello gira e la camera entra nella luce verde ---------- */
const giro = new Sequenza(M + 'giro', { subito: false, inerzia: 0.09 }); let qGiro, pGiro = 0; const lenti = [0, 0, 0];
quandoVicino($('#anello'), () => { giro.carica(); qGiro = emerge(new Quadro($('#giro'), {
  texture: { G: giro, D: foto(M + 'dentro') }, valori: { R: [0.5, 0.5], T: [0.62, 0.54], alto: 1, m: 0, k: 0, lente: [0, 0, 0], buio: 0, piede: 0 },
  frag: SFUMA + `const vec2 SG=vec2(.5475,.3085), SD=vec2(.483,.470);
  void main(){ vec2 g=R+(v-T)*vec2(ris.x/ris.y*9./16.,1.)/alto; vec3 c=stesa(G,g); c=mix(PAGINA,c,smoothstep(-.02,.12,min(min(g.x,1.-g.x),min(g.y,1.-g.y))));
    c*=1.-.72*m; if(m>0.){ vec2 u=SD+(g-SG)/.495; vec3 d=lin(texture(D,u).rgb); float e=max(0.,d.g-max(d.r,d.b)); vec2 A=vec2(1.,.5625); vec3 q=vec3(length((u-vec2(.36,.378))*A),length((u-vec2(.483,.470))*A),length((u-vec2(.592,.598))*A)); vec3 w=lente*exp(-q*q/.0035); float su=w.x+w.y+w.z, qualcuna=max(max(lente.x,lente.y),lente.z);
      d+=vec3(.2,1.,.45)*e*(su*2.2)-vec3(.0,e,.0)*qualcuna*.55*(1.-clamp(su,0.,1.)); d+=vec3(.03,.5,.2)*su*.05; float orlo=.42*(1.-k)+1e-4; float b=smoothstep(0.,orlo,min(min(u.x,1.-u.x),min(u.y,1.-u.y)));
      vec3 x=srgb(d); x*=1.-piede*smoothstep(.55,.95,v.y)*.8; c=mix(c,x,m*b); }
    o=vec4(sfuma(c,buio),1.); }`,
})); posaGiro(); });
function posaGiro() {
  const p = pGiro, r = vw / sh / RT, f = p < 0.17 ? lerp(0, 14, p / 0.17) : p < 0.32 ? lerp(14, 36, tratto(p, 0.17, 0.32)) : lerp(36, 48, tratto(p, 0.32, 0.45)); giro.vai(f / 119); if (!qGiro) return;
  const k = ridotto ? (p > 0.52 ? 1 : 0) : dolce(tratto(p, 0.4, 0.62)), v = ridotto ? k : dolce(tratto(p, 0.36, 0.55)), copre = Math.max(1, r); // r: quanto è alta la foto se è larga quanto lo schermo
  const a0 = vert ? Math.min(0.98, r / 0.46) : Math.min(0.9, r / 0.72 * 0.86), a1 = (vert ? copre * 1.03 : copre * lerp(1.07, 1.15, tratto(p, 0.62, 1))) / 0.495, alto = a0 * Math.pow(a1 / a0, k);
  qGiro.set('alto', alto); qGiro.set('R', [lerp(0.5, 0.5475, v), lerp(0.5, 0.3085, v)]); qGiro.set('T', [lerp(vert ? 0.5 : 0.69, vert ? 0.5 + 0.27 * (lenti[0] - lenti[2]) : 0.41, v), lerp(vert ? 0.6 : 0.53, vert ? 0.47 : 0.5, v)]);
  qGiro.set('m', ridotto ? k : dolce(tratto(p, 0.5, 0.61))); qGiro.set('k', k); qGiro.set('piede', vert ? 1 : 0); qGiro.set('buio', tratto(p, 0.95, 1));
}
{ const li = $$('.sensori li'); progresso($('#anello'), (p) => { pGiro = p; posaGiro(); finestre($$('#anello .tempo'), p); finestre(li, p); const i = li.findLastIndex((x) => x.classList.contains('vivo')); li.forEach((x, k) => x.classList.toggle('ora', k === i)); });
  ciclo((dt) => { if (!qGiro?.visibile || pGiro < 0.5) return; li.forEach((x, k) => { lenti[k] = segui(lenti[k], x.classList.contains('ora') ? 1 : 0, 5, dt); }); qGiro.set('lente', lenti); if (vert) posaGiro(); }); }

/* ---------- 3. Tre anelli ---------- */
{ const f = $$('.tre figure'), im = f.map((x) => $('img', x)); progresso($('#strati'), (p) => { const a = ridotto ? 0 : 1 - dolce(tratto(p, 0.02, 0.58)); f[0].parentElement.style.setProperty('--a', a); im.forEach((x, i) => { x.style.setProperty('--x', (1 - i) * 100 * a); x.style.setProperty('--o', i === 0 ? 1 : ridotto ? 1 : dolce(tratto(p, 0.03, 0.3))); }); f.forEach((x, i) => x.classList.toggle('vivo', ridotto || p > 0.5 + i * 0.07)); }); }

/* ---------- 4. Appoggia il dito ---------- */
{ const sez = $('#battito'), eR = $('.respiro b'), eN = $('.respiro span'); let q, giu = false, provato = false, vista = false, x = 0.66, y = 0.56, forza = 0, orma = 0, resp = 0, polso = 0, t = 0, prossimo = 0, attesa = 1.2, finta = 0; const onde = Array(8).fill(-1); let k = 0;
  const casa = () => { x = vert ? 0.56 : 0.66; y = vert ? 0.68 : 0.58; }; casa(); addEventListener('resize', () => !provato && casa());
  quandoVicino(sez, () => { q = emerge(new Quadro($('#lino'), {
    texture: { L: foto(M + 'lino') }, valori: { d: [x, y], forza: 0, orma: 0, resp: 0, polso: 0, onde, fuoco: [0.5, vert ? 0.5 : 0.3] },
    frag: SFUMA + `void main(){ vec2 Q=vec2(ris.x/ris.y,1.), p=(v-d)*Q; float r=length(p); vec2 dir=p/max(r,1e-4); float cresta=0., pend=0., filo=0.;
      for(int i=0;i<8;i++){ float e=onde[i/4][i%4]; if(e<0.) continue; float a=exp(-e*1.05)*smoothstep(0.,.1,e), s=(r-.52*e)/.07, g=exp(-s*s)*a; cresta+=g; pend-=2.*s*g; float h=(abs(p.x)-.52*e)/.022; filo+=(exp(-h*h)-.38*exp(-(h+2.1)*(h+2.1))-.16*exp(-(h-2.3)*(h-2.3)))*exp(-e*.55)*smoothstep(.02,.16,e); }
      // il lenzuolo: si gonfia col respiro, si increspa a ogni battito
      float cup=resp*exp(-r*r*1.5); vec2 piega=dir*pend*.55-p*cup*3.; vec2 u=copri(v-(dir*pend*.009+p*cup*.15)/Q, Ld, fuoco); vec3 c=lin(texture(L,u).rgb);
      float l=dot(c,vec3(.25,.5,.25)), lb=dot(lin(textureLod(L,u,4.5).rgb),vec3(.25,.5,.25)), trama=clamp((l+.004)/(lb+.004),.25,2.2), corpo=.45+.55*smoothstep(.0,.05,lb); float faccia=dot(piega,vec2(-.55,-.83));
      c*=mix(.62,.30,forza)*clamp(1.+faccia*1.6,.15,3.2)*(1.+resp*.9);
      // la luce verde sotto il dito
      vec3 V=vec3(.035,.70,.23); float batte=.55+.95*polso, nucleo=exp(-r*r/.0052), alone=1./(1.+pow(r/(.08+.085*resp),2.6));
      c+=V*trama*corpo*forza*(alone*.34*batte+(.012+.05*resp)*exp(-r*2.)); c+=mix(V,vec3(.45,1.,.62),nucleo*.55)*nucleo*forza*batte*.9*(.75+.25*trama); c+=V*trama*corpo*cresta*.22*smoothstep(.05,.2,r);
      // l'impronta
      vec2 f=mat2(.95,.31,-.31,.95)*p/.098; f.x*=1.34; float m=smoothstep(1.02,.62,length(f)+(rumore(f*3.)-.5)*.16); if(m*orma>.001){ vec2 w=f+(vec2(rumore(f*1.6+2.),rumore(f*1.6+9.))-.5)*.30; w.y+=.2; float R=length(w*vec2(1.06,mix(.88,.50,smoothstep(-.35,.75,w.y)))); float s=sin(R*64.+atan(w.y,w.x)+(rumore(f*3.5)-.5)*1.5); float cr=smoothstep(-.45,.55,s)*(.5+.5*smoothstep(.22,.42,rumore(f*34.)))*(.7+.5*rumore(f*5.+4.));
        c=mix(c,c*.16,m*orma); c+=vec3(.10,.86,.32)*cr*m*orma*(.62+.7*polso); }
      float yy=(p.y+filo*.085)*ris.y, pe=dFdx(filo*.085*ris.y); float corda=1.-smoothstep(.5,1.9,abs(yy)/sqrt(1.+pe*pe)); float vela=smoothstep(.10,.17,abs(p.x))*smoothstep(0.,.12,min(v.x,1.-v.x)); c+=mix(vec3(.75,.8,1.)*.5,V*1.6+.1,exp(-abs(p.x)*2.2))*corda*vela*forza;
      c=srgb(c)+(caso(v*ris+fract(t))-.5)/255.; float bordo=smoothstep(0.,.26,v.y)*smoothstep(1.,.80,v.y); o=vec4(mix(PAGINA,c,bordo),1.); }` })); });
  mentreVisibile(sez, { entra: () => { vista = true; }, esce: () => { vista = false; lascia(); } });
  const colpo = () => { polso = 1; if (!ridotto) { onde[k++ % 8] = 0; if (giu) navigator.vibrate?.(14); } };
  function lascia() { giu = false; sez.classList.remove('premuto-ora'); html.classList.remove('respira'); }
  premi($('#premi'), { giu: (e) => { const r = sez.getBoundingClientRect(); if (e.clientX || e.clientY) { x = (e.clientX - r.left) / r.width; y = (e.clientY - r.top) / r.height; } else casa(); giu = true; provato = true; t = 0; prossimo = 0; sez.classList.add('premuto-ora', 'provato'); html.classList.add('respira'); }, su: lascia });
  $('#premi').addEventListener('pointermove', (e) => { if (!giu) return; const r = sez.getBoundingClientRect(); x = (e.clientX - r.left) / r.width; y = (e.clientY - r.top) / r.height; });
  ciclo((dt) => {
    if (!vista) return; let meta = 0;
    if (giu) { t += dt; meta = 1; const f = t % 8, dentro = f < 4; const b = dentro ? 'Inspira' : 'Espira', n = String(4 - Math.floor(f % 4)); if (eR.textContent !== b) eR.textContent = b; if (eN.textContent !== n) eN.textContent = n; resp = segui(resp, dentro ? dolce(f / 4) : 1 - dolce((f - 4) / 4), 9, dt); prossimo -= dt; if (prossimo <= 0) { colpo(); prossimo = 60 / lerp(72, 54, tratto(t, 0, 40)); } }
    else { resp = segui(resp, 0, 1.6, dt); if (!provato && !ridotto) { attesa -= dt; if (attesa <= 0) { attesa = 3.6; finta = 1.1; colpo(); } finta -= dt; meta = finta > 0 ? 0.62 : 0; } else if (!provato) meta = 0.6; }
    forza = segui(forza, meta, meta > forza ? 7 : 2.4, dt); orma = segui(orma, meta, meta > orma ? 9 : 0.9, dt); polso = segui(polso, 0, 4.2, dt); let vive = false; for (let i = 0; i < 8; i++) if (onde[i] >= 0) { onde[i] += dt; vive = true; if (onde[i] > 5) onde[i] = -1; }
    if (!q) return; q.set('d', [x, y]); q.set('forza', forza); q.set('orma', orma); q.set('resp', ridotto ? resp * 0.35 : resp); q.set('polso', polso); if (vive) q.set('onde', onde);
  }); }

/* ---------- 5. La stanza, dalla luna all'alba ---------- */
let qStanza; const fasi = $$('.fase');
quandoVicino($('#notte'), () => { const n = vert ? '-alta.webp' : '.webp'; qStanza = emerge(new Quadro($('#stanza'), { texture: { A: M + 'stanza-notte' + n, B: M + 'stanza-alba' + n }, valori: { k: 0, fuoco: [0.5, 0.5], zoom: 1, vivo: ridotto ? 0 : 1, velo: 1, cima: vert ? 1 : 0 },
  frag: SFUMA + `void main(){ vec2 u=copri(.5+(v-.5)/zoom,Ad,fuoco); float tenda=smoothstep(.17,.21,u.x)*smoothstep(.31,.27,u.x)*smoothstep(.0,.05,u.y)*smoothstep(.44,.2,u.y)*vivo; float dorme=exp(-pow(length((u-vec2(.74,.60))*vec2(1.,1.3))/.10,2.))*vivo;
    vec2 w=u+vec2(sin(t*.7+u.y*7.)*.0022*tenda, sin(t*1.25)*.0016*dorme); vec3 a=lin(texture(A,w).rgb), b=lin(texture(B,w).rgb); float L=dot(b,vec3(.3,.55,.15));
    float lontano=length((u-vec2(.14,.22))*vec2(1.,.75)); float arriva=clamp(lontano*.62+(1.-smoothstep(.02,.5,L))*.38,0.,1.); float s=smoothstep(arriva*.6,arriva*.6+.4,k); a*=1.-.35*smoothstep(0.,.25,k); vec3 calda=b*mix(vec3(.95,.46,.42),vec3(1.),smoothstep(.2,1.,s)); vec3 c=mix(a,calda,s); c*=1.-cima*(1.-smoothstep(.0,.35,k))*(1.-smoothstep(.16,.44,v.y))*.72;
    c+=c*(1.-c)*vec3(1.75,1.35,1.2)*smoothstep(.35,.6,k)*(1.-smoothstep(.08,.42,v.y)); // all'alba la luce sale sul muro, sotto la testata
    o=vec4(mix(srgb(c),PAGINA,velo*(1.-smoothstep(0.,.5,v.y))),1.); }` })); if (!ridotto) qStanza.continuo = true; sporca = true; });
/** Qui tutto segue l'ora: testi, camera, luce. */
function notte() {
  finestre(fasi, ora, min); const k = tratto(ora, min('05:20'), min('06:42')); if (k !== giorno) { giorno = k; html.style.setProperty('--k', k); sporca = true; }
  if (qStanza) { qStanza.set('k', k); qStanza.set('velo', 1 - dolce(tratto(S, stanzaZ.su - vh * 0.3, stanzaZ.su + vh * 0.2))); const g = dolce(tratto(ora, min('01:40'), min('04:30'))); qStanza.set('fuoco', [vert ? lerp(lerp(0.12, 0.74, g), 0.89, dolce(tratto(ora, min('04:20'), min('05:50')))) : 0.5, 0.5]); qStanza.set('zoom', ridotto ? 1 : lerp(1.07, 1, tratto(ora, min('01:50'), 480))); }
}

/* ---------- 6. Al mattino la riga si gira e diventa il grafico ---------- */
{ const g = $('#grafico'), tutta = $('.tutta', g), grossa = $('.fili-fase', g), cerchio = $('circle', g), spillo = $('.spillo', g), liv = $('.livelli', g), letto = $('.letto', g), conti = $('.conti'), sez = $('#mattino'); let W = 0, H = 0, R = {}, pm = 0, m = 250, scelta = null, toccato = false;
  const N = 481, D = Array.from({ length: N }, (_, i) => { let d = 0; NOTTE.forEach((t, j) => { if (j) d += (FASI[t.f].d - FASI[NOTTE[j - 1].f].d) * dolce(tratto(i, t.m - 2.5, t.m + 2.5)); }); return d; });
  const ordine = ['S', 'R', 'L', 'P'], NOMI = { S: 'Sveglio', R: 'Sogno', L: 'Leggero', P: 'Profondo' };
  const pt = (i, p) => { const q = dolce(tratto(p, 0.12, 0.82)), a = (1 - q) * Math.PI / 2, l = (i / 480) * lerp(H, R.w, q), s = D[i] * (p < 0.42 ? AMP * (1 - dolce(tratto(p, 0, 0.4))) : -R.h * dolce(tratto(p, 0.55, 1))), c = Math.cos(a), n = Math.sin(a); return [lerp(X0, R.x, q) + l * c + s * n, lerp(0, R.y, q) + l * n - s * c]; };
  function misuraG() { W = g.clientWidth; H = g.clientHeight; const lab = vert ? 0 : 116; R = vert ? { x: 98, w: W - 98 - 20, y: H * 0.42, h: H * 0.24 } : { x: X0 + lab, w: W * 0.95 - X0 - lab, y: H * 0.42, h: H * 0.27 }; $('svg', g).setAttribute('viewBox', `0 0 ${W} ${H}`);
    const passo = vert ? 120 : 60; liv.innerHTML = ordine.map((f) => { const y = R.y + FASI[f].d * R.h; return `<line x1="${R.x}" x2="${R.x + R.w}" y1="${y}" y2="${y}"/><text x="${X0}" y="${y + 5}">${NOMI[f]}</text>`; }).join('') + Array.from({ length: 480 / passo + 1 }, (_, i) => { const x = R.x + (i * passo / 480) * R.w, u = i * passo; return `<text x="${x}" y="${R.y + R.h + 38}" text-anchor="${u === 0 ? 'start' : u === 480 ? 'end' : 'middle'}">${Number(orario(u).slice(0, 2))}</text>`; }).join(''); forma(); }
  function forma() { if (!W) return; let s = ''; for (let i = 0; i < N; i += 1) { const [x, y] = pt(i, pm); s += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; } tutta.setAttribute('d', s); leggi(); }
  function leggi() { const i = Math.round(m), f = faseA(Math.min(i, 479)), [x, y] = pt(i, 1), F = FASI[f]; cerchio.setAttribute('cx', x); cerchio.setAttribute('cy', y); [['x1', x], ['x2', x], ['y1', R.y - 26], ['y2', R.y + R.h + 12]].forEach(([a, b]) => spillo.setAttribute(a, b));
    const bat = Math.round(F.bat - 3 * Math.sin((i / 480) * Math.PI) + Math.sin(i * 0.31) * 1.4), res = F.res; $('b', letto).innerHTML = orario(i).replace(/\d/g, '<i>$&</i>'); $('span', letto).textContent = `${F.n}, ${bat} battiti${vert ? '' : ` e ${res} respiri`} al minuto`; const lw = letto.offsetWidth; letto.style.transform = `translate(${clamp(x - lw * (x - R.x) / R.w, R.x, R.x + R.w - lw)}px,${R.y - 62}px)`;
    g.setAttribute('aria-valuenow', i); g.setAttribute('aria-valuetext', `${orario(i)}, ${F.n}, ${bat} battiti al minuto`); }
  const durata = (f) => NOTTE.reduce((a, t, i) => a + (t.f === f ? (NOTTE[i + 1]?.m ?? 480) - t.m : 0), 0), hm = (t) => (t < 60 ? `${t} min` : `${Math.floor(t / 60)} h ${String(t % 60).padStart(2, '0')}`);
  ['P', 'R', 'L', 'S'].forEach((f) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', false); b.innerHTML = `<b>${hm(durata(f))}</b><span>${NOMI[f]}</span>`; conti.append(b);
    const mostra = (si) => { const v = si ? f : scelta; g.classList.toggle('scelta-fase', !!v); if (v) grossa.setAttribute('d', NOTTE.map((t, i) => { if (t.f !== v) return ''; const a = R.x + (t.m / 480) * R.w, z = R.x + ((NOTTE[i + 1]?.m ?? 480) / 480) * R.w, y = R.y + FASI[v].d * R.h; return `M${a} ${y}L${z} ${y}`; }).join('')); };
    b.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && mostra(true)); b.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && mostra(false)); b.addEventListener('click', () => { scelta = scelta === f ? null : f; $$('button', conti).forEach((x) => x.setAttribute('aria-pressed', x === b && scelta === f)); mostra(false); }); });
  const vai = (e) => { if (pm < 1) return; toccato = true; const r = g.getBoundingClientRect(); m = clamp((e.clientX - r.left - R.x) / R.w) * 480; leggi(); };
  g.addEventListener('pointermove', vai); g.addEventListener('pointerdown', vai);
  g.addEventListener('keydown', (e) => { const d = { ArrowRight: 10, ArrowUp: 10, ArrowLeft: -10, ArrowDown: -10 }[e.key]; if (e.key === 'Home') m = 0; else if (e.key === 'End') m = 480; else if (d) m = clamp(m + d, 0, 480); else return; e.preventDefault(); toccato = true; leggi(); });
  new ResizeObserver(misuraG).observe(g);
  progresso(sez, (p) => { pm = ridotto ? 1 : tratto(p, 0.02, 0.56); sez.classList.toggle('pronto', pm >= 1); sez.classList.toggle('gira', pm > 0.16 && pm < 0.86); conti.classList.toggle('vivo', pm >= 1); if (!toccato && pm >= 1) m = lerp(20, 236, dolce(tratto(p, 0.5, 0.88))); forma(); }, { inizio: 'top 40%' }); }

/* ---------- 7. Il giorno: le foto si muovono appena; la sera la lampada si spegne ---------- */
if (!ridotto) ['#caffe img', '#giorno img'].forEach((s) => { const i = $(s); progresso(i.closest('section'), (p) => { i.style.setProperty('--y', (0.5 - p) * 2); }, { inizio: 'top bottom', fine: 'bottom top' }); });
progresso($('#sera'), (p) => $('#sera').style.setProperty('--spenta', dolce(tratto(p, 0.12, 0.62))), { inizio: 'top top', fine: 'bottom top' });

/* ---------- 9. Finiture ---------- */
const FIN = [{ n: 'oro', f: 'pietra' }, { n: 'acciaio', f: 'finitura-acciaio' }, { n: 'nero', f: 'finitura-nera' }]; let qPietra;
const posaPietra = () => { if (!qPietra) return; const r = vw / sh / RT; if (vert) { const a = Math.max(r / 0.42, 0.72); qPietra.set('alto', a); qPietra.set('C', [0.5 - (0.713 - 0.5) * a / r, Math.max(1 - a * 0.5, 0.64 - (0.51 - 0.5) * a)]); } else { const a = Math.max(1, r) * 1.04; qPietra.set('alto', a); qPietra.set('C', [Math.max(0.5, 1 - 0.5 * a / r), 0.5]); } };
quandoVicino($('#finiture'), () => { qPietra = emerge(new Quadro($('#pietra'), { texture: { A: foto(M + 'pietra'), B: foto(M + 'finitura-acciaio'), C3: foto(M + 'finitura-nera') }, valori: { da: 0, a: 0, k: 1, C: [0.5, 0.5], alto: 1 },
  frag: SFUMA + `vec3 uno(float i, vec2 u, vec2 dx, vec2 dy){ return i<.5?stesa(A,u,dx,dy):i<1.5?stesa(B,u,dx,dy):stesa(C3,u,dx,dy); }
  void main(){ vec2 u=colloca(v,Ad,C,alto), dx=dFdx(u), dy=dFdy(u); vec2 q=(u-vec2(.713,.51))*vec2(16./9.,1.); float g=fract(atan(q.x,-q.y)/6.2832+1.), f=k*1.16-.08-g; float m=smoothstep(-.012,.012,f), b=smoothstep(-.09,0.,f)*(1.-smoothstep(0.,.03,f))*step(.001,k)*step(k,.999); vec3 x=uno(da,u,dx,dy), y=uno(a,u,dx,dy); vec3 c=mix(x,y,m); c+=vec3(1.,.93,.85)*b*.7*smoothstep(.02,.16,distance(x,y)); o=vec4(mix(PAGINA,c,smoothstep(0.,.16,v.y)),1.); }` })); posaPietra(); });
{ const b = $$('.scelta button'); let qui = 0, tw; const vai = (i, fuoco) => { if (i === qui) return; b.forEach((x, k) => { x.setAttribute('aria-checked', k === i); x.tabIndex = k === i ? 0 : -1; }); if (fuoco) b[i].focus(); $('#finiture .riserva').src = foto(M + FIN[i].f); $('#riepilogo').textContent = `Lasciaci la mail. Ti scriviamo quando esce, in\u00a0${FIN[i].n}.`; const prima = qui; qui = i; if (!qPietra?.ok) return; tw?.kill(); const s = { k: 0 }; qPietra.set('da', prima); qPietra.set('a', i); qPietra.set('k', 0); tw = gsap.to(s, { k: 1, duration: ridotto ? 0.01 : 1.5, ease: 'sine.inOut', onUpdate: () => qPietra.set('k', s.k) }); };
  b.forEach((x, i) => { x.addEventListener('click', () => vai(i)); x.addEventListener('keydown', (e) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); vai((i + d + 3) % 3, true); } }); }); }

/* ---------- 10. Avviso: se lasci la mail, sulla mano arriva il giorno ---------- */
let domani; quandoVicino($('#avviso'), () => { domani = new Sequenza(M + 'notte', { canvas: $('#giorno-dopo'), fuoco: vert ? [0.66, 0.5] : [0, 0] }); }, '40% 0px');
$('#modulo').addEventListener('submit', (e) => { e.preventDefault(); const c = $('#mail'), ok = c.value.trim() && c.checkValidity(); c.setAttribute('aria-invalid', !ok); if (!ok) { $('#esito').textContent = 'Controlla l’indirizzo email.'; c.focus(); return; }
  $('#modulo h2').textContent = 'Buongiorno.'; $('#modulo').classList.add('fatto'); $('#esito').textContent = 'È una prova: non abbiamo inviato né salvato niente.'; $('#avviso').classList.add('mattina'); const s = { p: ridotto ? 0.72 : 0 }; domani?.vai(s.p, true); if (!ridotto) gsap.to(s, { p: 0.74, duration: 5.5, ease: 'sine.inOut', onUpdate: () => domani?.vai(s.p) }); });

/* ---------- menu ---------- */
{ const v = $$('.testa nav a'), o = new IntersectionObserver((x) => x.forEach((e) => { if (e.isIntersecting) v.forEach((a) => (a.dataset.sezione || a.hash.slice(1)) === e.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }), { rootMargin: '-45% 0px -45% 0px' }); $$('main > section').forEach((s) => o.observe(s));
  const apri = $('.apri'), chiudi = () => { html.classList.remove('aperto'); apri.setAttribute('aria-expanded', false); apri.textContent = 'Menu'; }; apri.addEventListener('click', () => { const si = html.classList.toggle('aperto'); apri.setAttribute('aria-expanded', si); apri.textContent = si ? 'Chiudi' : 'Menu'; }); $('#voci').addEventListener('click', (e) => { if (e.target.closest('a')) chiudi(); }); addEventListener('keydown', (e) => { if (e.key === 'Escape') chiudi(); }); }

/* ---------- avvio ---------- */
const rimisura = () => { misura(); posaCima(); posaGiro(); posaPietra(); };
addEventListener('resize', rimisura); new ResizeObserver(() => { misura(); ScrollTrigger.refresh(); }).observe($('main'));
luna.carica(); rimisura();
await avvia([qMano.pronta], { avanza: (k) => $('#attesa').style.setProperty('--k', k) });
rimisura(); if (!ridotto) gsap.to(cima, { apri: 1, duration: 3.2, delay: 0.3, ease: 'power2.inOut', onUpdate: posaCima }); else posaCima();

/* la testata si toglie mentre si scende e torna appena si risale: così non passa mai sopra i testi. Durante la notte resta, perché segna l'ora */
{ let ieri = scrollY; const testa = document.querySelector('.testa'), notte = document.querySelector('#notte'); addEventListener('scroll', () => { const n = notte.getBoundingClientRect(); if (n.top <= 0 && n.bottom >= innerHeight) { ieri = scrollY; testa.classList.remove('via'); return; } const d = scrollY - ieri; if (Math.abs(d) < 4) return; ieri = scrollY; testa.classList.toggle('via', d > 0 && scrollY > innerHeight * 0.5 && !document.documentElement.classList.contains('aperto')); }, { passive: true }); }
