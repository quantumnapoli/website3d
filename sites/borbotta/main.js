// Borbotta. Una regola sola: quello che premi si gonfia e spinge via il resto. I blocchi della cima, gli spicchi della tazza, le ante dei colori, la finestra della cucina.
import { gsap, ridotto, telefono, dito, clamp, lerp, tratto, dolce, segui, ciclo, scorri, vaiA, fermaScorrimento, progresso, quandoVicino, mentreVisibile, Sequenza, Quadro, avvia, foto, immagine } from './_shared/engine/film/index.js';
import { Voce } from './suono.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const M = 'media/', html = document.documentElement;
const COLORI = [
  { nome: 'Burro', foto: 'kvm', riga: 'Il primo che abbiamo fatto. Sveglia la stanza prima del&nbsp;caffè.', sfondo: '#efc95c' },
  { nome: 'Pomodoro', foto: 'kvm-pomodoro', riga: 'Si vede dal corridoio. Se la cucina è tutta bianca, ci sta&nbsp;benissimo.', sfondo: '#c61a08' },
  { nome: 'Salvia', foto: 'kvm-salvia', riga: 'Va d’accordo con il legno, con il marmo e con le piante sul&nbsp;davanzale.', sfondo: '#969e74' },
  { nome: 'Panna', foto: 'kvm-panna', riga: 'La più discreta. Resta in vista solo la&nbsp;leva.', sfondo: '#e0cbb1' },
];
const CAFFE = [
  { nome: 'Ristretto', foto: 't-ristretto', dice: 'Adesso è un ristretto.', battute: ['Hai mollato presto. Due sorsi, e sei già in ritardo.', 'Corto e serio. Il cucchiaino resta in piedi da solo.'] },
  { nome: 'Espresso', foto: 't-espresso', dice: 'Adesso è un espresso. Molla!', battute: ['Preciso. Fai finta che ti venga sempre così.', 'Un altro giusto. Adesso puoi dare consigli agli altri.'] },
  { nome: 'Lungo', foto: 't-lungo', dice: 'Sta diventando lungo.', battute: ['Hai tenuto un po’ troppo. Basta anche per la seconda pagina del giornale.', 'Lungo. Da bere seduti, parlando d’altro.'] },
  { nome: 'Bruciato', foto: 't-bruciato', dice: 'Si brucia!', battute: ['Ti sei distratto. È finito anche nel piattino.', 'Di nuovo. Il lavandino è a sinistra.'] },
];
const ricordo = { colore: 0, caffe: null };
scorri();

/* ---------- attrezzi comuni ---------- */
/** Quadro un po' più fitto sul telefono (il motore si ferma a 1,25 pixel per punto e i bordi netti si vedono sgranati) e invisibile finché le foto non ci sono: prima dipinge nero.
    Disegna dopo i cicli della pagina, non prima: altrimenti i blocchi dipinti restano un fotogramma indietro rispetto ai testi. */
class Tela extends Quadro { constructor(c, o) { super(c, o); if (this.ok) { this.dpr = telefono ? 1.8 : 1.5; this._mis = false; this._misura(); c.style.opacity = 0; this.pronta.then(() => { c.style.opacity = ''; }); this._via(); queueMicrotask(() => { this._via = ciclo((dt) => this._passo(dt)); }); } } }
/** Molla con massa: { x, v } verso `meta`. */
const molla = (s, meta, k, c, dt) => { for (let i = 0; i < 2; i++) { s.v += ((meta - s.x) * k - s.v * c) * dt / 2; s.x += s.v * dt / 2; } return s.x; };
/** Centro e altezza di una foto che deve coprire un rettangolo tenendo lì sopra il punto `f`. Tutto in frazioni di schermo. */
function copri(r, rt, rq, f, alto, orlo = 0) {
  const w = r[2] - r[0] + orlo * 2, h = r[3] - r[1] + orlo * 2, a = Math.max(alto, h, (w * rq) / rt), l = (a * rt) / rq;
  return [clamp((r[0] + r[2]) / 2 + (0.5 - f[0]) * l, r[2] + orlo - l / 2, r[0] - orlo + l / 2), clamp((r[1] + r[3]) / 2 + (0.5 - f[1]) * a, r[3] + orlo - a / 2, r[1] - orlo + a / 2), a];
}
const stampa = (el, x, y, extra = '') => { el.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)${extra}`; };
const COMUNE = `
const vec3 CAFFE=vec3(.1647,.0784,.0392), CREMA=vec3(.9529,.8902,.7647), PANNA=vec3(.992,.965,.918);
float orlo(float px){ return clamp(px+.5,0.,1.); }
/* Dentro un rettangolo con i lati che si gonfiano: g = quanto sporge ogni lato (sinistra, alto, destra, basso). */
float gonfio(vec2 p, vec4 r, vec4 g){ vec2 q=clamp((p-r.xy)/(r.zw-r.xy),0.,1.); vec2 h=2.*q-1.; h=1.-h*h; float gx=h.y, gy=h.x;
  return orlo(min(min((p.x-r.x+g.x*gx)*ris.x,(r.z+g.z*gx-p.x)*ris.x), min((p.y-r.y+g.y*gy)*ris.y,(r.w+g.w*gy-p.y)*ris.y))); }
float dentro(vec2 p, vec4 r){ return orlo(min(min(p.x-r.x,r.z-p.x)*ris.x,min(p.y-r.y,r.w-p.y)*ris.y)); }
`;

/* ---------- 1. Cima: tieni premuto ---------- */
const cima = $('#cima'), bottone = $('#tieni'), detto = $('.detto'), insegna = $('.insegna'), misura = $('.misura'), mano = $('.mano'), agoMano = $('.mano .ago'), voceTesto = $('.voce');
const voce = new Voce(), video = document.createElement('video');
Object.assign(video, { muted: true, playsInline: true, preload: 'auto', loop: false }); video.setAttribute('playsinline', ''); video.setAttribute('muted', ''); video.setAttribute('aria-hidden', 'true'); video.tabIndex = -1;
video.style.cssText = 'position:absolute;left:0;bottom:0;width:2px;height:2px;opacity:.01;pointer-events:none'; cima.prepend(video);
const DUR = 9.95, FILO = 2.3, SOGLIE = [3.2, 5, 7.5, DUR]; // secondi del video: primo filo, ristretto, espresso, lungo, fine
const S = { e: { x: 0, v: 0 }, apre: { x: ridotto ? 1 : 0, v: 0 }, ago: { x: 0, v: 0 }, meta: 0, tempo: 0, oltre: 0, preme: false, prova: false, gira: 0, tazza: 0, nebbia: 0, finto: 0, quanti: 0, livello: 0, passo: -1, vivo: true, W: 1, H: 1 };
let riserva = null, filmPronto = false; // sequenza di fotogrammi, se il video non può partire
const caffeFoto = [];
const qCima = new Tela($('#banco'), {
  texture: { K: foto(M + 'kvm'), V: foto(M + 'estrazione-vuota'), E: video, R: null },
  valori: { A: [0, 0, 1, 1], B: [1, 0, 1, 1], C: [1, 1, 1, 1], D: [1, 1, 1, 1], g: [0, 0, 0, 0], pK: [0.5, 0.5, 1], pR: [0.5, 0.5, 1], pC: [0.5, 0.5, 1], Q: [0, 1, 0, 1], bordo: [0, 0], verticale: 0, gira: 0, tazza: 0, nebbia: 0, trema: [0, 0] },
  frag: COMUNE + `vec3 sale(vec3 c, vec2 p){ c=mix(c,vec3(.788,.533,.259),dentro(p,vec4(Q.x,Q.y-bordo.y,Q.z+bordo.x,Q.w))); return mix(c,CAFFE,dentro(p,Q)); }
    void main(){ vec2 p=v+trema/ris;
    vec3 k=stesa(K,colloca(p,Kd,pK.xy,pK.z)), r=stesa(R,colloca(p,Rd,pR.xy,pR.z)); float dv=dentro(p,vec4(D.x,D.y-.05*(1.-verticale),D.zw));
    // i vicini passano un poco sotto al blocco centrale: quando i suoi bordi rientrano non resta un buco
    vec3 c=mix(mix(CAFFE,CREMA,verticale),tazza>.5?r:k,dentro(p,vec4(A.xy,A.zw+.06))); if(verticale<.5) c=sale(c,p); c=mix(c,CAFFE,dentro(p,vec4(B.xyz,B.w+.05*(1.-verticale)))); c=mix(c,CREMA,dv);
    if(verticale>.5) c=sale(c,p);
    vec2 u=colloca(p,Vd,pC.xy,pC.z); vec3 a=texture(V,u).rgb, b=texture(E,u).rgb; c=mix(c,gira>.5?b:a,gonfio(p,C,g));
    if(nebbia>.001){ vec2 q=vec2(v.x*ris.x/ris.y,v.y)*1.9; float s=t*.55; vec2 w=vec2(nuvola(q+vec2(0.,s)),nuvola(q*1.3+vec2(5.2,s*1.3))); float n=nuvola(q+w*1.7+vec2(0.,s*1.7)); float d=smoothstep(1.02-nebbia*1.32, 1.42-nebbia*1.18, n+(v.y-.5)*.22); c=mix(c,mix(vec3(.93,.87,.78),PANNA,smoothstep(.3,.75,n)),d); }
    o=vec4(c,1.); }`,
});

/** Tutta la geometria della cima dipende da due numeri: quanto si è aperta all'inizio e quanto stai premendo. */
function posa(e, apre) {
  const { W, H } = S, rq = W / H, vert = rq < 1.05, FK = 16 / 9, FT = 4 / 3;
  const g = {};
  if (!vert) {
    const ax0 = 0.58, by0 = 0.42, dy0 = 0.76, fuori = (1 - apre) * 0.43, ax = lerp(ax0, 0.25, e) + fuori, by = lerp(by0, 0, e), dy = lerp(dy0, 1, e);
    g.A = [-0.2, -0.2, ax, 1.2]; g.B = [ax, -0.2, 1.6, by]; g.C = [ax, by, 1.04 + fuori, dy]; g.D = [ax, dy, 1.6, 1.6];
    const l = FK / rq, a = Math.min(1, (ax0 * 0.9) / (0.42 * l)), c0 = (ax0 + fuori) / 2 + 0.012 * l * a; g.pK = [lerp(c0, 0.25 - 0.487 * l * a, e), 0.5 + (1 - a) * 0.4, a];
    const b = Math.min(1.03, (ax0 * 0.93) / (0.61 * (FT / rq))); g.pR = [ax0 / 2 + (ax - ax0) * 1.3, 0.505, b];
    g.pC = copri([ax, by, 1 + fuori, dy], FK, rq, [lerp(0.56, 0.605, e), lerp(0.37, 0.5, e)], 0.4, 0.02 + 0.03 * clamp(e)); g.ax = ax;
    g.detto = [fuori * W, (by - by0) * H]; g.bot = [fuori * W, (dy - dy0) * H]; g.ins = [(ax - ax0 - fuori) * W * 1.7, 0];
    const r = mano.offsetWidth * lerp(1, 1.3, e) / 2; g.mano = [ax * W, lerp(dy0 * H, r + H * 0.035, e), lerp(1, 1.3, e)];
  } else {
    const s = 0.76 * e, f = (1 - apre) * 0.27, y0 = 0.25 - f, y1 = 0.76 + f, cx = 0.4;
    g.B = [-0.2, -2, 1.2, y0 - s]; g.A = [-0.2, y0 - s, 1.2, y1 - s]; g.C = [-0.02 * clamp(e), y1 - s, lerp(cx, 1.02, e), lerp(1.02, 0.7, e) + f]; g.D = [-0.2, y1 - s, 1.2, 2]; g.ax = 1;
    const l = FK / rq, a = Math.min(0.525, 0.84 / (0.42 * l)); g.pK = [0.5 + 0.012 * l * a, 0.512 - s, a];
    const b = Math.min(0.62, 0.93 / (0.61 * (FT / rq))); g.pR = [0.5, 0.505 - s, b];
    g.pC = copri(g.C, FK, rq, [lerp(0.6, 0.6, e), lerp(0.4, 0.5, e)], 0.3, 0.02);
    g.detto = [0, -(f + s) * H]; g.bot = [0, f * H]; g.ins = [0, -s * H];
    const r = mano.offsetWidth / 2, z = lerp(1, 1.12, e); g.mano = [lerp(cx * W, r * z + 10, e), lerp(y1 * H, r * z + 10, e), z];
  }
  g.vert = vert; return g;
}
/** Dal tempo del video all'altezza del caffè nella misura: ogni qualità di caffè ha la sua fascia. */
function livelloDa(t, oltre) {
  const T = [0, SOGLIE[0], SOGLIE[1], SOGLIE[2], DUR], L = S.vert ? [0, 14, 39, 65, 86] : [0, 20, 42, 64, 86];
  if (t >= DUR - 0.05) return 86 + clamp(oltre / 2) * 14; let i = 0; while (i < 3 && t > T[i + 1]) i++; return lerp(L[i], L[i + 1], tratto(t, T[i], T[i + 1]));
}
const qualeDa = () => (S.oltre > 0.9 ? 3 : S.tempo >= SOGLIE[2] ? 2 : S.tempo >= SOGLIE[1] ? 1 : S.tempo >= SOGLIE[0] ? 0 : -1);
function parla(t) { if (voceTesto.textContent !== t) voceTesto.textContent = t; }

function giu(quando = performance.now()) {
  if (S.preme || !html.classList.contains('pronta') || html.classList.contains('aperto')) return;
  S.preme = true; S.prova = true; S.finto = 0; S.tempo = 0; S.oltre = 0; S.passo = -1; S.gira = 0; S.inizio = performance.now(); S.da = quando;
  S.meta = 1; clearTimeout(S.t1); html.classList.add('parla'); parla('Tieni premuto'); bottone.classList.add('premuto');
  voce.sblocca(); voce.parti(); if (!ridotto) navigator.vibrate?.(14);
  const n = S.giro = (S.giro || 0) + 1; S.parte = 0;
  // se il video sta ancora arrivando la pressione sale lo stesso, e il caffè parte appena c'è
  if (riserva) S.parte = S.inizio; else film.then(() => { if (!S.preme || S.giro !== n) return; if (!filmPronto) return suRiserva(); S.parte = performance.now(); video.currentTime = 0; video.play().catch((e) => { if (e?.name !== 'AbortError') suRiserva(); }); });
}
/** Il video non parte (risparmio energetico, codec): si passa ai fotogrammi. Un tocco breve che interrompe play() non conta come guasto. */
function suRiserva() { if (!riserva) { riserva = new Sequenza(M + 'estrazione', { subito: false }); riserva.carica(); qCima.ok && qCima.texture('E', riserva); } }
function su(quando = performance.now()) {
  if (!S.preme) return; S.preme = false; S.meta = 0; video.pause(); bottone.classList.remove('premuto'); html.classList.remove('parla');
  const durata = quando - S.da, q = qualeDa(); voce.sblocca(); voce.ferma(q < 0 ? 0.25 : 1);
  if (durata < 420) { scrivi('Non basta toccare.', 'Tieni premuto.'); return; }
  if (q < 0) { esito('Due gocce', 'Ti è scappato il dito. Riprova, e stavolta aspetta che scenda il filo.'); setTimeout(() => { if (!S.preme) { S.gira = 0; } }, 420); return; }
  S.quanti++; ricordo.caffe = q; const c = CAFFE[q]; c.volte = (c.volte || 0) + 1; let riga = c.battute[(c.volte - 1) % 2];
  if (S.quanti === 4) riga += ' E sono quattro.'; if (S.quanti === 7) riga = 'Sette caffè. Stanotte guardi il soffitto, ma lo guardi benissimo.';
  if (caffeFoto[q] && qCima.ok) qCima._su(qCima.tex.R, caffeFoto[q], true); $('.ra img').src = M + c.foto + '.webp';
  if (ridotto) { S.tazza = 1; esito(c.nome, riga); } else { gsap.killTweensOf(S, 'nebbia'); gsap.timeline().to(S, { nebbia: 1, duration: 0.42, ease: 'power2.out' }).add(() => { S.tazza = 1; esito(c.nome, riga); }).to(S, { nebbia: 0, duration: 1.5, ease: 'power1.inOut' }, '+=.08'); }
  scrivi('Tieni premuto', S.quanti > 2 ? 'e fanne un altro. Se&nbsp;vuoi.' : 'e fanne un&nbsp;altro.'); aggiornaAvviso();
}
function scrivi(a, b) { $('b', bottone).textContent = a; $('.dopo', bottone).innerHTML = b; }
function esito(nome, riga) { cima.classList.toggle('due-gocce', nome === 'Due gocce'); $('.che').textContent = nome; $('.battuta').textContent = riga; cima.classList.add('fatto'); $('#annuncio').textContent = `${nome}. ${riga}`; }
function riparti() { if (S.preme) return; S.tazza = 0; S.gira = 0; S.nebbia = 0; cima.classList.remove('fatto'); $('.ra img').src = M + 'kvm.webp'; if (S.quanti) scrivi('Tieni premuto', 'e fanne un&nbsp;altro.'); S.sporco = true; }

function misuraCima() { const r = cima.getBoundingClientRect(); S.W = r.width; S.H = r.height; S.vert = r.width / r.height < 1.05; S.sporco = true; }
new ResizeObserver(misuraCima).observe(cima); misuraCima();
mentreVisibile(cima, { entra: () => { S.vivo = true; S.sporco = true; }, esce: () => { S.vivo = false; if (S.preme) su(); riparti(); } });
let attesaProva = 2.4, giriProva = 0;
ciclo((dt) => {
  if (!S.vivo) return; const pronta = html.classList.contains('pronta');
  // finché nessuno prova, il pulsante si riempie da solo e la pagina si gonfia un poco: due volte, poi basta
  if (pronta && !S.prova && !ridotto && giriProva < 2 && scrollY < 40) { attesaProva -= dt; if (attesaProva < 0) { S.finto = Math.min(1, S.finto + dt / 1.5); if (S.finto >= 1) { giriProva++; attesaProva = 5; } } else S.finto = Math.max(0, S.finto - dt * 3); } else if (!S.preme) S.finto = Math.max(0, S.finto - dt * 3);
  bottone.style.setProperty('--p', S.preme ? 0 : dolce(S.finto));
  if (S.preme) {
    const lento = S.tempo < FILO ? 2 : 1.2;
    const ora = performance.now(), vero = Math.min(0.25, (ora - (S.ora || ora)) / 1000); S.ora = ora;
    if (riserva) S.tempo = Math.min(DUR, S.tempo + (riserva.n ? vero * lento : 0)); else { if (video.playbackRate !== lento) video.playbackRate = lento; if (S.parte) S.tempo = Math.max(S.tempo, Math.min(DUR, video.currentTime)); if (S.parte && video.ended) S.tempo = DUR; }
    if (!riserva && S.parte && !video.currentTime && ora - S.parte > 4000) suRiserva();
    if (riserva) riserva.vai(S.tempo / 10); S.gira = S.tempo > 0.05 && (!riserva || riserva.attuale) ? 1 : 0;
    if (S.tempo >= DUR - 0.05) S.oltre += vero;
    const filo = tratto(S.tempo, FILO - 0.3, FILO + 0.8), q = qualeDa(); voce.vivi(dt, S.ago.x, filo, S.tempo / DUR);
    const passo = S.oltre > 0.05 ? 3 : q < 0 ? (S.tempo > 1.3 ? -0.5 : -1) : q;
    if (passo !== S.passo) { S.passo = passo; if (passo === -0.5) { parla('Eccolo, aspetta.'); voce.goccia(); } else if (passo >= 0) { parla(CAFFE[passo].dice); if (!ridotto) navigator.vibrate?.(10); } }
    if (S.oltre > 2) su();
  } else S.ora = 0;
  // pressione: sale di colpo, poi piano; se esageri l'ago va in fondo
  const pr = S.preme ? (1 - Math.exp(-(performance.now() - S.inizio) / 620)) * 0.56 + (S.tempo / DUR) * 0.2 + clamp(S.oltre) * 0.2 : dolce(S.finto) * 0.3;
  const fermo = !S.preme && S.meta === 0 && Math.abs(S.e.x) + Math.abs(S.e.v) < 1e-3 && Math.abs(S.ago.v) + Math.abs(S.ago.x - pr) < 2e-3 && !S.finto && !S.nebbia && S.apre.x > 0.9995;
  if (fermo && !S.sporco) return; S.sporco = false;
  if (ridotto) { S.e.x = S.meta; S.ago.x = pr; } else { molla(S.e, S.meta + dolce(S.finto) * 0.07, S.preme ? 62 : 48, S.preme ? 12.5 : 11.5, dt); molla(S.ago, pr, 110, 9, dt); if (pronta) molla(S.apre, 1, 34, 10, dt); }
  if (fermo) { S.e.x = 0; S.e.v = 0; }
  const e = S.e.x, scossa = S.preme && !ridotto ? 0.5 + S.ago.x * 0.9 + clamp(S.oltre) * 1.6 : 0, tx = (Math.random() - 0.5) * 2 * scossa, ty = (Math.random() - 0.5) * 2 * scossa, G = posa(e, S.apre.x);
  const spinta = ridotto ? 0 : clamp(S.e.v * 0.014 + (S.preme ? S.ago.x * 0.012 + Math.random() * 0.0012 : 0) + dolce(S.finto) * 0.012, -0.03, 0.06), sx = G.vert ? 0 : 1;
  S.livello = S.preme ? livelloDa(S.tempo, S.oltre) : S.livello; misura.style.setProperty('--l', S.livello.toFixed(2) + '%'); misura.style.opacity = tratto(e, 0.5, 0.85); if (!G.vert) misura.style.width = (G.ax * 100).toFixed(2) + '%';
  const l = S.preme || e > 0.02 ? (S.livello / 100) * (G.vert ? tratto(e, 0.3, 0.7) : tratto(e, 0.05, 0.4)) : 0;
  if (qCima.ok) { qCima.set('Q', l < 0.002 ? [-0.1, 1.1, 0, 1.2] : G.vert ? [-0.1, lerp(1.1, 0.7, tratto(e, 0.3, 0.9)), l, 1.2] : [-0.1, 1 - l, G.ax + 0.06, 1.2]); qCima.set('bordo', G.vert ? [8 / S.W, 0] : [0, 12 / S.H]); qCima.set('A', G.A); qCima.set('B', G.B); qCima.set('C', G.C); qCima.set('D', G.D); qCima.set('pK', G.pK); qCima.set('pR', G.pR); qCima.set('pC', G.pC); qCima.set('verticale', G.vert ? 1 : 0); qCima.set('g', G.vert ? [0, spinta * 0.6, spinta * (1 - clamp(e)), spinta * 0.6 * clamp(e)] : [spinta, spinta * 1.5 * (1 - clamp(e)), 0, spinta * 1.5 * (1 - clamp(e))]); qCima.set('gira', S.gira); qCima.set('tazza', S.tazza); qCima.set('nebbia', S.nebbia); qCima.set('trema', [tx, ty]); if (S.nebbia > 0) qCima.sporco = true; } else ripiego(G);
  stampa(detto, G.detto[0], G.detto[1]); stampa(insegna, G.ins[0], G.ins[1]); insegna.style.opacity = S.tazza ? 0 : 1; stampa(bottone, G.bot[0], G.bot[1]);
  bottone.style.opacity = G.vert ? 1 - tratto(e, 0.05, 0.3) : 1;
  const m = mano.offsetWidth / 2; stampa(mano, G.mano[0] - m + tx, G.mano[1] - m + ty, ` scale(${G.mano[2].toFixed(4)})`);
  agoMano.style.transform = `rotate(${(-121 + S.ago.x * 242 + (scossa ? (Math.random() - 0.5) * 2.2 * scossa : 0)).toFixed(2)}deg)`;
});
/** Senza WebGL: gli stessi blocchi, fatti di riquadri. */
function ripiego(G) { const b = (el, r) => { el.style.cssText = `left:${r[0] * 100}%;top:${r[1] * 100}%;width:${(Math.min(r[2], 1) - r[0]) * 100}%;height:${(Math.min(r[3], 1) - r[1]) * 100}%`; }; b($('.ra'), G.A); b($('.rd'), G.D); b($('.rc'), G.C); $('.rc img').src = S.gira ? M + 'estrazione.webp' : M + 'estrazione-vuota.webp'; }

// Il gesto. Mouse subito; dito dopo un attimo, così chi scorre la pagina non fa caffè per sbaglio; spazio e invio uguali.
{
  let id = null, ritardo = 0, x = 0, y = 0, toccato = 0, tasto = null;
  cima.addEventListener('pointerdown', (e) => {
    if (id !== null || e.button || e.target.closest('a')) return; id = e.pointerId; x = e.clientX; y = e.clientY; toccato = performance.now(); S.prova = true;
    if (e.pointerType === 'mouse') { cima.setPointerCapture?.(id); giu(e.timeStamp); } else ritardo = setTimeout(giu, 130);
  });
  const via = (e) => { if (e.pointerId !== id) return; id = null; toccato = performance.now(); const era = S.preme; clearTimeout(ritardo); su(e.timeStamp); if (!era && e.type === 'pointerup' && e.pointerType !== 'mouse') { voce.sblocca(); scrivi('Non basta toccare.', 'Tieni premuto.'); } };
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((k) => cima.addEventListener(k, via));
  // finché il caffè scende, il dito può spostarsi senza far scorrere la pagina
  cima.addEventListener('touchmove', (e) => { if (S.preme && e.cancelable) e.preventDefault(); }, { passive: false });
  ['contextmenu', 'dragstart', 'selectstart'].forEach((k) => cima.addEventListener(k, (e) => e.preventDefault()));
  const inCima = () => scrollY < innerHeight * 0.35 && !html.classList.contains('aperto');
  addEventListener('keydown', (e) => {
    const suo = document.activeElement === bottone, libero = document.activeElement === document.body || document.activeElement === null; if (e.key !== ' ' && !(e.key === 'Enter' && suo)) return; if (!inCima() || !(suo || libero)) return;
    e.preventDefault(); toccato = performance.now(); if (e.repeat || tasto) return; tasto = { suo, t: e.timeStamp }; giu(e.timeStamp);
  });
  addEventListener('keyup', (e) => { if (!tasto || (e.key !== ' ' && e.key !== 'Enter')) return; e.preventDefault(); const t = tasto; tasto = null; toccato = performance.now(); const breve = e.timeStamp - t.t < 260; su(e.timeStamp); if (breve && !t.suo) { scrivi('Tieni premuto', 'e fai un&nbsp;caffè.'); vaiA(scrollY + innerHeight * 0.86, { durata: 0.9 }); } });
  addEventListener('blur', () => su()); document.addEventListener('visibilitychange', () => { if (document.hidden) su(); });
  // chi usa un lettore di schermo «attiva» il pulsante senza poterlo tenere: l'espresso si fa da solo
  bottone.addEventListener('click', (e) => { if (performance.now() - toccato < 700 || S.preme) return; giu(); const k = setInterval(() => { if (!S.preme) return clearInterval(k); if (S.tempo > SOGLIE[1] + 0.6) { su(); clearInterval(k); } }, 60); });
  // l'audio si può accendere solo dentro un gesto: si prepara al primo tocco qualunque, in silenzio
  ['touchend', 'click', 'keydown'].forEach((k) => addEventListener(k, () => voce.sblocca(), { once: true, passive: true }));
}
{ const b = $('.suono'); b.addEventListener('click', () => { const si = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', si); voce.sblocca(); voce.zitta(!si); }); }

/* ---------- 2. Quattro caffè in una tazza ---------- */
{
  const sez = $('#quattro'), b = $$('.gusti button'), w = [0, 1, 2, 3].map(() => ({ x: ridotto ? 1 : 0, v: 0 })), stato = { fisso: -1, sopra: -1, entrato: ridotto }; if (!ridotto) w[1].x = 4; let q, vista = false, posto = [0.5, 0.5, 1];
  const centra = () => { const r = sez.getBoundingClientRect(), rq = r.width / r.height, vert = rq < 1.05; const su = $('h2', sez).getBoundingClientRect().bottom - r.top, giu = $('.gusti').getBoundingClientRect().top - r.top; const a = vert ? Math.min((giu - su - 26) / (0.81 * r.height), 0.94 / ((0.61 * 4) / 3 / rq)) : Math.min(1.12, 0.5 / ((0.61 * 4) / 3 / rq)); posto = [0.5, vert ? (su + giu) / 2 / r.height + 0.004 : 0.5, a]; q?.set('p', posto); };
  quandoVicino(sez, () => { q = new Tela($('#spicchi'), { texture: { T0: foto(M + 't-ristretto'), T1: foto(M + 't-espresso'), T2: foto(M + 't-lungo'), T3: foto(M + 't-bruciato'), Z: M + 'tazza-maschera.webp' }, valori: { p: posto, w: [0, 4, 0, 0] },
    frag: COMUNE + `void main(){ vec2 u=colloca(v,T0d,p.xy,p.z); vec2 dx=dFdx(u), dy=dFdy(u); vec2 d=(u-vec2(.4992,.4975))*vec2(T0d.x/T0d.y,1.); float r=length(d), R=r*p.z*ris.y; float a=atan(d.x,-d.y)/1.5707963; if(a<0.) a+=4.;
      vec3 c=vec3(0.); float s=0., i=0.; vec4 z=w; for(int k=0;k<4;k++){ float f=i+z[k]; float cop=clamp((min(a-i,f-a))*1.5708*R+.5,0.,1.)*step(.002,z[k]); vec3 x=k==0?textureGrad(T0,u,dx,dy).rgb:k==1?textureGrad(T1,u,dx,dy).rgb:k==2?textureGrad(T2,u,dx,dy).rgb:textureGrad(T3,u,dx,dy).rgb; c+=x*cop; s+=cop; i=f; } c/=max(s,.001);
      bool fuori=u.x<0.||u.y<0.||u.x>1.||u.y>1.; float m=fuori?0.:textureGrad(Z,u,dx,dy).r; vec3 f=texture(T1,clamp(u,0.,1.)).rgb; float ombra=smoothstep(.36,.78,dot(f,vec3(.3,.6,.1))); ombra=mix(1.,ombra,smoothstep(.52,.44,r)); o=vec4(mix(CAFFE*mix(.52,1.,ombra),c,m),1.); }` }); centra(); });
  new ResizeObserver(centra).observe(sez);
  mentreVisibile(sez, { entra: () => { vista = true; }, esce: () => { vista = false; } }); new IntersectionObserver((x) => { if (x[0].isIntersecting) stato.entrato = true; }, { threshold: 0.55 }).observe(sez);
  const segna = () => { const i = stato.sopra >= 0 ? stato.sopra : stato.fisso; b.forEach((x, k) => x.setAttribute('aria-pressed', k === i)); sez.classList.toggle('scelto', i >= 0); };
  b.forEach((x, i) => { x.addEventListener('click', () => { stato.fisso = stato.fisso === i ? -1 : i; stato.sopra = -1; segna(); }); x.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { stato.sopra = i; segna(); } }); x.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { stato.sopra = -1; segna(); } }); });
  const spicchio = (e) => { const r = sez.getBoundingClientRect(), dx = e.clientX - r.left - posto[0] * r.width, dy = e.clientY - r.top - posto[1] * r.height, raggio = 0.4 * posto[2] * r.height; if (Math.hypot(dx, dy) > raggio) return -1; let a = Math.atan2(dx, -dy) / (Math.PI / 2); if (a < 0) a += 4; return Math.min(3, Math.floor(a)); };
  $('#spicchi').addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const i = spicchio(e); if (stato.dove === i) return; stato.dove = i; stato.sopra = i; segna(); });
  $('#spicchi').addEventListener('pointerleave', () => { stato.dove = -1; stato.sopra = -1; segna(); }); $('#spicchi').addEventListener('click', (e) => { const i = spicchio(e); stato.fisso = stato.fisso === i ? -1 : i; segna(); });
  ciclo((dt) => { if (!vista || !q?.ok) return; const i = stato.sopra >= 0 ? stato.sopra : stato.fisso; w.forEach((s, k) => { const meta = !stato.entrato ? (k === 1 ? 4 : 0) : i < 0 ? 1 : k === i ? 4 : 0; if (ridotto) s.x = meta; else s.x = segui(s.x, meta, 6.5, dt); }); const tot = w.reduce((a, s) => a + Math.max(0, s.x), 0) || 1; q.set('w', w.map((s) => Math.round((Math.max(0, s.x) / tot) * 4 * 5e3) / 5e3)); });
}

/* ---------- 3. Macina, pressa, aggancia ---------- */
{
  const [uno, due, tre] = $$('.gesto'), rimbalzo = (t) => (t >= 1 ? 1 : t < 0.86 ? Math.pow(t / 0.86, 2.2) : 1 - Math.sin(((t - 0.86) / 0.14) * Math.PI) * 0.022);
  progresso($('#gesti'), (p) => {
    // il secondo scende e schiaccia il primo; il terzo gira sul perno e si blocca
    const a = rimbalzo(tratto(p, 0.16, 0.42)), b = rimbalzo(tratto(p, 0.6, 0.88));
    uno.style.transformOrigin = '50% 100%'; uno.style.transform = `scale3d(1,${Math.max(0.0001, 1 - a)},1)`; uno.style.visibility = a >= 1 ? 'hidden' : '';
    due.style.transform = `translate3d(0,${(a - 1) * 100}%,0)`; due.style.visibility = a <= 0 ? 'hidden' : '';
    tre.style.transformOrigin = '100% 100%'; tre.style.transform = `rotate(${(1 - b) * 90}deg)`; tre.style.visibility = b <= 0 ? 'hidden' : '';
  });
}

/* ---------- 4. Latte ---------- */
{
  const s = new Sequenza(M + 'latte', { canvas: $('#foglia'), subito: false, inerzia: 0.1, fuoco: [0.5, 0.5] }), col = $('.bicchiere'), li = $$('.strato').map((x) => $$('li', x));
  quandoVicino($('#latte'), () => s.carica());
  progresso($('#latte'), (p) => { s.vai(tratto(p, 0.04, 0.9)); col.style.setProperty('--s', (tratto(p, 0.16, 0.84) * 100).toFixed(2) + '%'); const k = p < 0.34 ? 0 : p < 0.7 ? 1 : 2; li.forEach((l) => l.forEach((x, i) => x.classList.toggle('vivo', i === k))); });
}

/* ---------- 5. Il manometro misura lo scroll ---------- */
{
  const ago = $('#manometro .ago'), s = { x: 0, v: 0 }; let vista = false, y = scrollY, forza = 0;
  mentreVisibile($('#manometro'), { entra: () => { vista = true; y = scrollY; }, esce: () => { vista = false; } });
  const metti = (x) => { ago.style.transform = `rotate(${(-121 + x * 242).toFixed(2)}deg)`; }; metti(ridotto ? 0.62 : 0);
  if (!ridotto) ciclo((dt) => { if (!vista) return; const v = Math.abs(scrollY - y) / Math.max(dt, 0.008); y = scrollY; forza = Math.max(segui(forza, 0, 2.2, dt), Math.min(1, v / 3600)); metti(clamp(molla(s, forza, 90, 11, dt), -0.02, 1.04)); });
}

/* ---------- 6. La leva scende con lo scroll e spinge su il blocco ---------- */
{
  const im = $('#leva img'), b = $('.incastro');
  // a vuoto, poi resistenza, poi il fondo corsa con un piccolo rinculo
  const tira = (t) => (t >= 1 ? 1 : t < 0.8 ? Math.pow(t / 0.8, 1.7) : 1 + Math.sin(((t - 0.8) / 0.2) * Math.PI) * 0.035);
  let corsa = 0, ora = 0; const h = $('h2', b);
  const metti = (p) => { ora = p; const k = ridotto ? 1 : tira(tratto(p, 0.04, 0.82)); im.style.transform = `translate3d(0,${((Math.min(1, k) - 1) * 12.28).toFixed(3)}%,0)`; b.style.transform = `translate3d(0,${((1 - k) * corsa).toFixed(1)}px,0)`; };
  // da ferma si vede sempre il titolo intero: la corsa è quello che avanza sotto
  new ResizeObserver(() => { corsa = Math.max(0, Math.min(b.offsetHeight - (h.offsetTop * 1.9 + h.offsetHeight), S.vert ? b.offsetHeight * 0.24 : 1e4)); metti(ora); }).observe(b);
  progresso($('#leva'), metti);
}

/* ---------- 7. Colori: quattro ante che si spingono ---------- */
{
  const zona = $('.ante'), testo = $('#colori'), b = [], pesi = COLORI.map(() => ({ x: 1, v: 0 })); let q, vista = false, scelta = -1, sopra = -1, W = 1, H = 1, px = 0.5, py = 0.5, pa = 1; const lato = { x: 0, v: 0 };
  COLORI.forEach((c, i) => { const x = document.createElement('button'); x.type = 'button'; x.dataset.i = i; x.textContent = c.nome; x.setAttribute('role', 'radio'); x.setAttribute('aria-checked', false); x.tabIndex = i ? -1 : 0; x.style.backgroundImage = 'none'; zona.append(x); b.push(x);
    x.addEventListener('click', () => scegli(scelta === i ? -1 : i)); x.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') sopra = i; }); x.addEventListener('pointerleave', () => { sopra = -1; });
    x.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); const k = (i + d + 4) % 4; scegli(k); b[k].focus({ preventScroll: true }); } }); });
  function scegli(i) { scelta = i; b.forEach((x, k) => { x.setAttribute('aria-checked', k === i); x.tabIndex = k === Math.max(0, i) ? 0 : -1; }); $('.nome', testo).textContent = i < 0 ? '' : COLORI[i].nome; $('.riga', testo).innerHTML = i < 0 ? 'Aprine una.' : COLORI[i].riga; if (i >= 0) { ricordo.colore = i; aggiornaAvviso(); } }
  const dispone = () => { const r = zona.getBoundingClientRect(); W = r.width; H = r.height; if (!W) return; const rq = W / H, l = 16 / 9 / rq, a = Math.min(1, 0.97 / (0.42 * l)); px = 0.5 + 0.012 * l * a; py = 1 - a / 2; pa = a; };
  quandoVicino(zona, () => { q = new Tela($('#tinte'), { texture: Object.fromEntries(COLORI.map((c, i) => ['K' + i, foto(M + c.foto)])), valori: { p: [0.5, 0.5, 1], x: [0.25, 0.5, 0.75], g: [0, 0, 0] },
    frag: COMUNE + `void main(){ vec2 u=colloca(v,K0d,p.xy,p.z), dx=dFdx(u), dy=dFdy(u); float k=2.*v.y-1.; k=1.-k*k; vec3 X=(v.x-x-g*k)*ris.x; vec3 c=stesa(K0,u,dx,dy); c=mix(c,stesa(K1,u,dx,dy),orlo(X.x)); c=mix(c,stesa(K2,u,dx,dy),orlo(X.y)); c=mix(c,stesa(K3,u,dx,dy),orlo(X.z)); o=vec4(c,1.); }` }); dispone(); if (!q.ok) b.forEach((x, i) => { x.style.backgroundImage = `url(${M + COLORI[i].foto}-p.webp)`; }); });
  new ResizeObserver(dispone).observe(zona); mentreVisibile(zona, { entra: () => { vista = true; }, esce: () => { vista = false; } });
  const prima = [0.25, 0.5, 0.75];
  ciclo((dt) => { if (!vista) return; const stretto = W < 760, min = stretto ? 46 / W : Math.max(0.085, 116 / W), grande = 1 - min * 3;
    pesi.forEach((s, i) => { let meta = scelta < 0 ? 0.25 : i === scelta ? grande : min; if (sopra >= 0 && sopra !== scelta && !stretto) meta += i === sopra ? 0.045 : -0.015; if (ridotto) s.x = meta; else molla(s, meta, 70, 11.5, dt); });
    // la macchina si sposta al centro dell'anta aperta: chi si apre spinge anche lei
    const centro = scelta < 0 ? 0 : min * scelta + grande / 2 - 0.4925; if (ridotto) lato.x = centro; else molla(lato, centro, 70, 11.5, dt); q?.ok && q.set('p', [Math.round((px + lato.x) * 1e4) / 1e4, py, pa]);
    const tot = pesi.reduce((a, s) => a + s.x, 0); let x = 0; const X = []; pesi.forEach((s, i) => { const l = s.x / tot; b[i].style.left = (x * 100).toFixed(3) + '%'; b[i].style.width = (l * 100).toFixed(3) + '%'; x += l; if (i < 3) X.push(x); });
    const g = X.map((v, i) => clamp(((v - prima[i]) / dt) * 0.05, -0.05, 0.05)); X.forEach((v, i) => { prima[i] = v; }); q?.ok && (q.set('x', X.map((v) => Math.round(v * 2e4) / 2e4)), q.set('g', q.valori.g.map((v, i) => { const y = segui(v, g[i], 14, dt); return Math.abs(y) < 2e-4 ? 0 : y; }))); });
  scegli(-1);
}

/* ---------- 8. Cucina: la finestra si gonfia ---------- */
{
  const sez = $('#cucina'), scena = $('.scena', sez), h = $('h2', sez), sotto = $('.sotto', sez), P = { p: 0, v: 0, x: 0 }; let q, vista = false;
  quandoVicino(sez, () => { q = new Tela($('#finestra'), { continuo: !ridotto, texture: { F: foto(M + 'cucina') }, valori: { r: [0.5, 0, 1, 1], g: [0, 0, 0, 0], p: [0.5, 0.5, 1], crema: 0 },
    frag: COMUNE + `void main(){ vec2 u=colloca(v,Fd,p.xy,p.z); vec3 c=texture(F,u).rgb; vec2 s=(u-vec2(.322,.735))*vec2(Fd.x/Fd.y,1.); float su=-s.y; float larg=.045+su*.16; float onda=(nuvola(vec2(su*5.-t*.35,3.))-.5)*.16*smoothstep(0.,.3,su); float corpo=smoothstep(larg,larg*.15,abs(s.x-onda))*smoothstep(-.005,.05,su)*smoothstep(.42,.1,su);
      float f=nuvola(vec2(s.x*9.,s.y*5.5+t*.5)+nuvola(vec2(s.x*6.,s.y*4.+t*.3))*1.6); c+=(1.-c)*vec3(1.,.95,.86)*corpo*smoothstep(.38,.8,f)*.62; o=vec4(mix(mix(CAFFE,CREMA,crema*step(.5,v.y)),c,gonfio(v,r,g)),1.); }` }); regia(0); });
  mentreVisibile(sez, { entra: () => { vista = true; if (q) q.continuo = !ridotto; }, esce: () => { vista = false; if (q) q.continuo = false; } });
  function regia(dt) {
    if (!q) return; const W = scena.clientWidth, H = scena.clientHeight, vert = W / H < 1.05, a = tratto(P.x, 0.06, 0.6), k = a * a * (3 - 2 * a), z = dolce(tratto(P.x, 0.72, 0.9)), v = dt ? (P.x - (P.y ?? P.x)) / dt : 0; P.y = P.x;
    const r0 = vert ? [0, 0.44, 1, 1] : [0.5, 0, 1, 1], alto = vert ? 0.25 : 0.24, r = [lerp(r0[0], 0, k), lerp(r0[1], 0, k), lerp(r0[2], 1, k), lerp(r0[3], 1, k)];
    const s = (1 - Math.abs(2 * k - 1)) * 0.035 + clamp(v * 0.05, -0.02, 0.04) * (k > 0 && k < 1 ? 1 : 0); r[3] -= alto * z;
    const o = z > 0 ? 0 : 0.01; q.set('crema', z > 0 ? 1 : 0); q.set('r', [r[0] - (k >= 1 ? 0.01 : 0), r[1] - (vert && k < 1 ? 0 : 0.01), r[2] + 0.01, r[3] + o]); q.set('g', vert ? [0, s * 1.3, 0, 0] : [s, 0, 0, 0]); q.set('p', copri(r, 16 / 9, W / H, vert ? [lerp(0.29, 0.31, k), 0.6] : [lerp(0.33, 0.5, k), lerp(0.62, lerp(0.5, 0.42, z), k)], lerp(vert ? 0.62 : 0.86, 1, k), 0.045 * (1 - z)));
    if (vert) stampa(h, 0, (r[1] - r0[1]) * H); else stampa(h, (r[0] - r0[0]) * W * 1.08, 0); sotto.style.transform = `translate3d(0,${(1 - z) * 101}%,0)`;
  }
  progresso(sez, (p) => { P.p = p; }); ciclo((dt) => { if (!vista) return; P.x = ridotto ? P.p : segui(P.x, P.p, 12, dt); regia(dt); }); new ResizeObserver(() => regia(0)).observe(scena);
}

/* ---------- 9. Pulizia: la vaschetta entra come un cassetto ---------- */
let arrivata = ridotto;
if (!ridotto) progresso($('.cassetto'), (p) => { arrivata = p >= 1; $('.cassetto img').style.setProperty('--fuori-di', ((1 - (1 - Math.pow(1 - p, 3))) * -100).toFixed(2) + '%'); }, { inizio: 'top bottom', fine: 'top 30%' });

{ // la goccia si asciuga davvero, da dove arrivi
  const c = $('.cassetto'), g = $('.goccia'), via = (x) => { if (!arrivata || c.classList.contains('pulita')) return; const r = g.getBoundingClientRect(); $('.asciuga').classList.toggle('sin', x > r.left + r.width / 2); $('.asciuga').offsetWidth; c.classList.add('pulita'); if (voce.c && !voce.muto) voce.goccia(); $('.invito').textContent = 'Visto? Fino al prossimo caffè.'; };
  g.addEventListener('click', (e) => via(e.clientX)); c.addEventListener('pointermove', (e) => { if (!e.movementX && !e.movementY) return; const r = g.getBoundingClientRect(); if (e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) via(e.clientX - e.movementX * 40); });
}

/* ---------- 10. Avviso ---------- */
const parole = COLORI.map((c, i) => { const x = document.createElement('button'); x.type = 'button'; x.textContent = c.nome; x.setAttribute('role', 'radio'); $('.parole').append(x); x.addEventListener('click', () => { ricordo.colore = i; aggiornaAvviso(); }); x.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); ricordo.colore = (i + d + 4) % 4; aggiornaAvviso(); parole[ricordo.colore].focus({ preventScroll: true }); } }); return x; });
$('.parole').setAttribute('role', 'radiogroup'); $('.parole').setAttribute('aria-label', 'Colore');
let mostrato = 0;
function aggiornaAvviso() {
  const i = ricordo.colore, zona = $('.vetrina'); parole.forEach((x, k) => { x.setAttribute('aria-checked', k === i); x.tabIndex = k === i ? 0 : -1; });
  if (i !== mostrato) { const giuSu = i > mostrato ? 1 : -1, n = i, v = zona.lastElementChild; mostrato = i; immagine(M + foto(COLORI[i].foto)).then((im) => { if (mostrato !== n) return; im.alt = ''; zona.append(im); if (ridotto) return v.remove(); gsap.fromTo(im, { yPercent: 100 * giuSu }, { yPercent: 0, duration: 0.8, ease: 'expo.out' }); gsap.to(v, { yPercent: -100 * giuSu, duration: 0.8, ease: 'expo.out', onComplete: () => v.remove() }); }).catch(() => {}); }
  const c = ricordo.caffe, t = $('.tuo'); $('img', t).hidden = c === null; if (c !== null) $('img', t).src = M + CAFFE[c].foto + '-p.webp'; $('p', t).innerHTML = c === null ? 'Il caffè non l’hai ancora fatto. <u>Fallo&nbsp;adesso</u>' : `Il tuo ${CAFFE[c].nome.toLowerCase()}`; t.setAttribute('aria-label', c === null ? 'Il caffè non l’hai ancora fatto. Torna su e fallo.' : `Il tuo ${CAFFE[c].nome.toLowerCase()}. Torna su e fanne un altro.`);
}
$('#modulo').addEventListener('submit', (e) => { e.preventDefault(); const m = $('#mail'), ok = m.value.trim() && m.checkValidity(); m.setAttribute('aria-invalid', !ok); $('#risposta').textContent = ok ? 'È una prova: non abbiamo inviato né salvato niente.' : 'Controlla l’indirizzo email.'; if (!ok) m.focus(); });

/* ---------- menu ---------- */
{ const v = $$('.piano nav a'), chi = (id) => (id === 'leva' ? 'manometro' : id === 'cucina' ? 'colori' : id); const o = new IntersectionObserver((x) => x.forEach((e) => { if (e.isIntersecting) v.forEach((a) => a.toggleAttribute('aria-current', a.hash === '#' + chi(e.target.id))); }), { rootMargin: '-45% 0px -45% 0px' }); $$('main > section').forEach((s) => o.observe(s)); mentreVisibile(insegna, { entra: () => html.classList.add('in-cima'), esce: () => html.classList.remove('in-cima') }); }
const apri = $('.apri'), menu = (si) => { html.classList.toggle('aperto', si); fermaScorrimento(si); apri.setAttribute('aria-expanded', si); apri.textContent = si ? 'Chiudi' : 'Menu'; };
apri.addEventListener('click', () => menu(!html.classList.contains('aperto'))); $$('.piano a').forEach((a) => a.addEventListener('click', () => menu(false), true)); addEventListener('keydown', (e) => { if (e.key === 'Escape' && html.classList.contains('aperto')) { menu(false); apri.focus(); } });

/* ---------- avvio ---------- */
aggiornaAvviso();
// Il video arriva tutto insieme in memoria: quando si preme parte subito, senza aspettare la rete.
const film = (async () => { const f = video.canPlayType('video/mp4; codecs="avc1.64001f"') ? 'estrazione.mp4' : 'estrazione.webm', b = await fetch(M + f).then((r) => (r.ok ? r.blob() : Promise.reject())); await new Promise((ok, no) => { video.addEventListener('loadeddata', ok, { once: true }); video.addEventListener('error', no, { once: true }); video.src = URL.createObjectURL(b); video.load(); setTimeout(ok, 2500); }); filmPronto = !video.error; })().catch(() => {});
await avvia([qCima.pronta, document.fonts.load('700 40px Parkinsans'), immagine(M + 'quadrante.webp'), immagine(M + 'ago.webp')], { avanza: (k) => $('#attesa').style.setProperty('--k', k) });
await film; CAFFE.forEach((c, i) => immagine(M + foto(c.foto)).then((x) => { caffeFoto[i] = x; }).catch(() => {}));
