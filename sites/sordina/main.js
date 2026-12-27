// Sordina. Una riga corre in fondo a tutto il sito: è quello che senti. Si tiene premuto, si stira, e il mondo attorno si spegne.
import { gsap, ridotto, telefono, dito, clamp, lerp, tratto, dolce, segui, ciclo, scorri, progresso, mentreVisibile, fermaScorrimento, Sequenza, Quadro, trascina, premi, avvia, foto } from './_shared/engine/film/index.js';
import { Luogo, RIGHE } from './luogo.js';
import { Suono, anticipa } from './suono.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const M = 'media/', html = document.documentElement, suono = new Suono();
const ritto = () => innerWidth / innerHeight < 1.05;
const alto = ritto(); // decide quali foto caricare
scorri();

/* ================= lo stato: quanto silenzio c'è ================= */
const S = { mano: null, dove: '', quota: 0, sempre: false, tenuto: false, h: 0, lento: 0, intro: !ridotto, provato: false };
/** La mano sulla riga: vale lì dove sei. Se poi scorri via, resta solo il silenzio pieno. */
function mano(v) { S.mano = clamp(v); S.dove = attuale().id; S.quota = scrollY; S.sempre = false; S.provato = true; S.intro = false; }
function lascia() { if (S.mano !== null && Math.abs(scrollY - S.quota) > innerHeight * 0.45) { S.sempre = S.mano >= 0.9 && S.dove !== 'ufficio'; S.mano = null; } }
function tieni(si, vero = true) { S.tenuto = si; S.lento = 1.8; if (vero) { S.provato = true; S.intro = false; if (si) audio(true); } const b = $('#tieni'); b.setAttribute('aria-pressed', si); }

/* ================= i luoghi ================= */
/** Le frasi sentite di passaggio, scritte in una striscia che scorre dietro la persona. */
const striscia = (frasi) => () => {
  const c = Object.assign(document.createElement('canvas'), { width: telefono ? 2048 : 4096, height: (telefono ? 64 : 128) * RIGHE }), x = c.getContext('2d'), h = c.height / RIGHE; x.fillStyle = '#fff'; x.textBaseline = 'middle';
  x.font = `560 ${h * 0.74}px "Host Grotesk", sans-serif`; if ('letterSpacing' in x) x.letterSpacing = `${-h * 0.03}px`;
  frasi.forEach((f, i) => f.forEach((t, k) => x.fillText(t, (c.width / f.length) * k + 8, h * (i + 0.5)))); return c;
};
const larga = (z) => { const rq = innerWidth / innerHeight, rt = 2200 / 1235; return (rq > rt ? 1 : rq / rt) / z; }; // quanta foto si vede, in larghezza
const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
if (!dito && !ridotto) addEventListener('pointermove', (e) => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; }, { passive: true });

const folla = new Sequenza(M + (alto ? 'v-folla-v' : 'v-folla'), { subito: false, ciclica: true });
const luoghi = {
  cima: {
    o: { modo: 0, B: foto(M + (alto ? 'vuotap' : 'vuota')), M: M + (alto ? 'm-kvp' : 'm-folla') + '.webp', seq: folla, perno: alto ? [0.5, 0.375] : [0.5, 0.265], fitte: alto ? 104 : 78, grado: alto ? 0.86 : 0.8, basso: alto ? 0.62 : 0.42, cielo: 0.3, piede: alto ? -0.16 : 0, s0: ridotto ? 0 : 1, resta: true,
      parole: ridotto ? null : striscia([['permesso, scusi', 'arrivo, arrivo'], ['ti sento male'], ['hai visto che ore sono?'], ['no, l’altro semaforo', 'aspetta'], ['un caffè e andiamo'], ['sono qui davanti'], ['ma dove sei?', 'eccomi']]),
      // centro, altezza (in schermi), velocità, partenza
      file: alto ? [[0.352, 0.026, 0.05, 0.1], [0.4, 0.034, -0.07, 0.55], [0.447, 0.028, 0.06, 0.3], [0.5, 0.042, -0.09, 0.8], [0.552, 0.03, 0.05, 0.15], [0.605, 0.05, 0.11, 0.6], [0.66, 0.034, -0.06, 0.35]]
        : [[0.14, 0.036, 0.05, 0.12], [0.2, 0.052, -0.08, 0.62], [0.265, 0.04, 0.06, 0.4], [0.335, 0.064, -0.12, 0.85], [0.402, 0.04, 0.07, 0.2], [0.468, 0.07, 0.15, 0.68], [0.534, 0.036, -0.06, 0.5]] },
    base: (p) => dolce(tratto(p, 0.12, 0.8)),
    camera: (p) => { if (alto) return [0.5, 0.45, 1 + p * 0.05]; const z = 1.07 + dolce(p) * 0.1; return [0.48 - (0.565 - 0.5) * larga(z) + mouse.sx * 0.012, 0.46 + mouse.sy * 0.012, z]; },
  },
  metro: {
    o: { modo: 1, A: M + 'metro.webp', B: M + 'metro-vuota.webp', M: M + 'm-metro.webp', perno: [0.5, 0.33], fitte: 66, grado: 0.94, basso: 0.4, piede: 0.42, cielo: 0.36,
      parole: ridotto ? null : striscia([['porte in chiusura'], ['sono in metro, ti richiamo'], ['scende alla prossima?'], ['pronto? pronto?', 'mi senti?'], ['permesso'], ['ma chi suona a quest’ora'], ['no, giovedì non posso']]),
      file: [[0.13, 0.034, 0.05, 0.3], [0.2, 0.05, -0.07, 0.1], [0.268, 0.036, 0.06, 0.7], [0.34, 0.06, -0.11, 0.42], [0.41, 0.036, 0.05, 0.9], [0.47, 0.044, -0.05, 0.25], [0.54, 0.05, 0.09, 0.6]] },
    base: (p) => dolce(tratto(p, 0.24, 0.76)),
    camera: (p, s, t) => { const c = (1 - s) * (ridotto ? 0 : 1), urto = Math.pow(Math.max(0, 1 - ((t * 0.833) % 1) * 9), 2) + Math.pow(Math.max(0, 1 - ((t * 0.833 + 0.89) % 1) * 9), 2), z = 1.05 + p * 0.04;
      return [(ritto() ? lerp(0.86, 0.5, dolce(tratto(p, 0.05, 0.62))) : 0.5 + mouse.sx * 0.012) + c * Math.sin(t * 2.1) * 0.0018, 0.5 + c * (Math.sin(t * 13) * 0.0009 + urto * 0.0042), z]; },
  },
  ufficio: {
    o: { modo: 2, A: M + 'ufficio-gente.webp', B: M + 'ufficio-vuoto.webp', M: M + 'm-ufficio.webp', perno: [0.5, 0.45], fitte: 120, grado: 1, basso: 0, cielo: -0.4, s0: 1 },
    base: (p) => 1 - tratto(p, 0.14, 0.86),
    camera: (p, s) => { const z = 1.02; if (!ritto()) return [0.5 + mouse.sx * 0.012, 0.52, z]; const w = (1 - s) * 5, C = [0.5, 0.625, 0.775, 0.33, 0.1, 0.92], i = Math.min(4, Math.floor(w)); return [lerp(C[i], C[i + 1], dolce(tratto(w - i, 0, 0.55))), 0.5, z]; },
  },
  aereo: {
    o: { modo: 3, A: M + 'aereo.webp', B: M + 'aereo-vuoto.webp', M: M + 'm-aereo.webp', perno: [0.565, 0.24], fitte: 150, grado: 0.92, basso: 0.3, piede: 0.2, cielo: 0.3 },
    base: (p) => dolce(tratto(p, 0.16, 0.64)), notte: (p) => dolce(tratto(p, 0.68, 0.9)),
    camera: (p, s, t) => { const c = ridotto ? 0 : 1 - s * 0.8, z = 1.03 + p * 0.07; return [(ritto() ? lerp(lerp(0.13, 0.88, dolce(tratto(p, 0.08, 0.3))), 0.5, dolce(tratto(p, 0.36, 0.62))) : 0.5 + mouse.sx * 0.01) + c * Math.sin(t * 0.7) * 0.0016, 0.55 + c * Math.sin(t * 1.1) * 0.002, z]; },
  },
};
for (const id in luoghi) {
  const L = luoghi[id]; L.id = id; L.sez = $('#' + id); L.p = 0; L.s = L.o.s0 ?? 0; L.v = L.s; L.pieno = $('.pieno.detto', L.sez); L.vuoto = $('.vuoto.detto', L.sez); L.quadro = new Luogo(L.sez, L.o);
  progresso(L.sez, (p) => { L.p = p; }); premi($('.presa', L.sez), { giu: () => tieni(true), su: () => tieni(false) }); $('.presa', L.sez).style.touchAction = 'pan-y';
  mentreVisibile(L.sez, { entra: () => { L.qui = true; }, esce: () => { L.qui = false; } });
}
premi($('#tieni'), { giu: () => tieni(true), su: () => tieni(false) });

/** Le parole nel DOM seguono lo stesso silenzio: si schiacciano in righe, le righe si ritirano. */
function parla(el, q) { q = Math.round(q * 200) / 200; if (!el || el._q === q) return; el._q = q; el.style.setProperty('--q', q); el.style.visibility = q >= 0.98 ? 'hidden' : 'visible'; }

const CHI = ['Niente.', 'Le tastiere in&nbsp;fondo.', 'Anche il&nbsp;carrello.', 'Anche due&nbsp;colleghi.', 'Anche le&nbsp;risate.', 'Anche la&nbsp;telefonata.'], chi = $('#chi'); let chiOra = -1;
let fase = 0, tempo = 0, prima = performance.now(), fiacca = 0, nitido = 1;
ciclo(() => {
  // il motore non conta più di 50 ms a fotogramma: su un computer lento il gesto si trascinerebbe. Qui vale il tempo vero,
  // e se i fotogrammi continuano ad arrivare tardi i luoghi perdono un po' di risoluzione
  const ora = performance.now(), dt = clamp((ora - prima) / 1000, 0, 0.2); prima = ora; fiacca = dt > 0.042 ? fiacca + 1 : Math.max(0, fiacca - 2);
  if (fiacca > 20 && nitido > 0.5) { fiacca = 0; nitido *= 0.75; for (const id in luoghi) luoghi[id].quadro.risoluzione(nitido); }
  tempo += dt; lascia(); mouse.sx = segui(mouse.sx, mouse.x, 4, dt); mouse.sy = segui(mouse.sy, mouse.y, 4, dt); S.lento -= dt; S.h = segui(S.h, S.tenuto ? 1 : 0, 6, dt); html.style.setProperty('--hold', S.h > 0.01 ? S.h.toFixed(3) : 0);
  for (const id in luoghi) {
    const L = luoghi[id]; if (!L.qui) continue; const b = L.base(L.p), sua = S.mano !== null && S.dove === id;
    let meta = sua ? S.mano : S.sempre && id !== 'ufficio' ? 1 : b; if (S.tenuto || (S.intro && id === 'cima')) meta = 1;
    const lento = S.tenuto || S.lento > 0 || S.finta; L.s = ridotto ? meta : segui(L.s, meta > 0.5 && lento ? 1.06 : meta < 0.5 && lento ? meta - 0.04 : meta, sua ? 13 : lento ? 2.5 : 8, dt); L.s = clamp(L.s); if (Math.abs(L.s - meta) < 0.002) L.s = meta;
    parla(L.pieno, tratto(L.s, 0.02, 0.6)); parla(L.vuoto, 1 - tratto(L.s, 0.9, 0.998)); L.sez.classList.toggle('quieto', L.s > 0.5);
    L.quadro.disegna(L.s, L.camera(L.p, L.s, tempo), L.notte?.(L.p) || 0);
    if (id === 'cima') L.sez.classList.toggle('mano', S.tenuto || (S.h > 0.05 && !S.intro));
    if (id === 'ufficio') { const w = Math.round((1 - L.s) * 5 - 0.15); if (w !== chiOra && w >= 0) { chiOra = w; chi.innerHTML = CHI[w]; } }
  }
  const C = luoghi.cima; if (C.qui && !ridotto) { fase += (dt / 5) * lerp(1, 0.12, C.s); if (C.s < 0.999) folla.vai(fase); }
});

/* ================= le onde ================= */
const onde = { sez: $('#onde'), v: 0, spost: 0.8, toccata: false, s: 0 };
{
  const tela = $('#banco canvas'), presa = $('#contraria'), esito = $('#somma'); let zero = false, tAuto = 0;
  onde.f = (x, P) => { const k = (x / P) * Math.PI * 2; return 0.56 * Math.sin(k) + 0.27 * Math.sin(k * 2 + 1.1) + 0.17 * Math.sin(k * 3 + 2.3); };
  onde.passo = () => clamp(innerWidth / 3.4, 210, 460);
  const corre = () => (ridotto ? 0 : tempo * 60);
  onde.somma = (x) => { const P = onde.passo(), z = x - corre(); return onde.f(z, P) - onde.f(z - onde.spost * P * 0.5, P); };
  const segna = () => { const v = Math.round((1 - Math.abs(onde.spost)) * 100); presa.setAttribute('aria-valuenow', v); presa.setAttribute('aria-valuetext', v === 100 ? 'le due onde si annullano' : `allineata al ${v} per cento`); };
  onde.metti = (v) => { onde.spost = Math.abs(v) < 0.035 ? 0 : clamp(v, -1, 1); onde.toccata = true; segna(); };
  let grezzo = 0;
  trascina(presa, { passoTasti: 1, inizio: () => { grezzo = onde.spost; onde.toccata = true; S.provato = true; audio(true); }, muovi: (g) => { if (g.tasto) return onde.metti(onde.spost + g.dx * 0.05); grezzo = clamp(grezzo + g.dx / (onde.passo() * 0.5), -1, 1); onde.metti(grezzo); } });
  mentreVisibile(onde.sez, { entra: () => { onde.qui = true; }, esce: () => { onde.qui = false; } });
  ciclo((dt) => {
    if (!onde.qui) return;
    if (S.mano !== null && S.dove === 'onde') onde.metti((1 - S.mano) * (Math.sign(onde.spost) || 1));
    if (!onde.toccata && !ridotto) { tAuto += dt; const k = (tAuto % 7) / 7; onde.spost = k < 0.5 ? lerp(0.86, 0, dolce(k * 2)) : k < 0.68 ? 0 : lerp(0, 0.86, dolce((k - 0.68) / 0.32)); }
    onde.s = 1 - Math.abs(onde.spost); const z = onde.spost === 0; if (z !== zero) { zero = z; esito.innerHTML = z ? 'Zero. Nelle cuffie succede di continuo, da&nbsp;solo.' : 'Trascina l’onda rossa finché la riga in basso è&nbsp;piatta.'; }
    const r = tela.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), W = Math.round(r.width * d), H = Math.round(r.height * d); if (!W) return; if (tela.width !== W || tela.height !== H) { tela.width = W; tela.height = H; }
    const x = tela.getContext('2d'), P = onde.passo(), A = r.height * 0.2, sp = clamp(r.height * 0.045, 9, 20); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, r.width, r.height); x.lineWidth = sp; x.lineJoin = x.lineCap = 'round';
    const via = (fn, y, c) => { x.beginPath(); for (let i = -20; i <= r.width + 20; i += 4) x.lineTo(i, y - fn(i) * A); x.strokeStyle = c; x.stroke(); };
    via((i) => onde.f(i - corre(), P), r.height * 0.27, '#16110f'); via((i) => -onde.f(i - corre() - onde.spost * P * 0.5, P), r.height * 0.77, '#ee3d1c');
  });
}

/* ================= quadri che nascono vicino e muoiono lontano ================= */
function vicino(sez, crea) {
  const t = { q: null }; let tela = $('canvas', sez);
  new IntersectionObserver((v) => {
    if (v[0].isIntersecting) { if (t.q) return; const q = t.q = crea(tela); q.pronta.then(() => { if (t.q === q && q.ok) tela.classList.add('su'); }); } else if (t.q) { t.q.chiudi(); t.q = null; const n = tela.cloneNode(); n.classList.remove('su'); tela.replaceWith(n); tela = n; }
  }, { rootMargin: '90% 0px' }).observe(sez); return t;
}

// oltre il bordo della foto il fondo continua senza una piega: la coordinata rallenta e si ferma, non sbatte
const MORBIDO = `float mo(float x, float m){ return x>1.-m ? 1.-m*exp(-(x-1.+m)/m) : x<m ? m*exp(-(m-x)/m) : x; }
/* m: quanto spazio ha per fermarsi ai lati, in alto, in basso */
vec3 fondo(sampler2D s, vec2 u, vec3 m, vec2 dx, vec2 dy){ vec2 q=vec2(mo(u.x,m.x),mo(u.y,u.y<.5?m.y:m.z)); float d=max(0.,max(u.y-1.+m.z,m.y-u.y)); if(d<=.002) return textureGrad(s,q,dx,dy).rgb;
  vec3 c=vec3(0.); float j=caso(gl_FragCoord.xy)-.5; for(int i=0;i<12;i++){ float x=u.x+(float(i)-5.5+j)/6.*min(d*1.1,.34); c+=textureGrad(s,vec2(mo(clamp(x,-.2,1.2),m.x),q.y),dx,dy).rgb/12.; } return c; }
/* a destra e in basso le foto dei prodotti scendono troppo per reggere un testo nero: un po' di luce in più */
vec3 aria(vec3 c, vec2 w){ return c*(1.+.17*max(smoothstep(.45,1.,w.x),smoothstep(.7,.96,w.y)*smoothstep(.1,.6,w.x))); }\n`;

/* ---------- pezzi ---------- */
{
  const sez = $('#pezzi'), scena = $('.scena', sez), seq = new Sequenza(M + 'v-pezzi', { subito: false }), li = $$('.nomi li'), filo = $('.filo'), via = $('.filo path'), punto = $('.filo circle'), titolo = $('h2', sez);
  const DOVE = [[0.145, 0.76], [0.222, 0.72], [0.29, 0.7], [0.43, 0.73], [0.5, 0.31]]; let p = 0, ora = -1, cx = 0.5, qui = false;
  const T = vicino(sez, (tela) => { seq.carica(); return new Quadro(tela, { texture: { A: seq }, valori: { posa: [0.5, 0.42, 0.83] }, frag: MORBIDO + 'void main(){ vec2 u=colloca(v,Ad,posa.xy,posa.z); o=vec4(aria(fondo(A,u,vec3(.05,.012,.072),dFdx(u),dFdy(u)),v),1.); }' }); });
  mentreVisibile(sez, { entra: () => { qui = true; }, esce: () => { qui = false; } }); progresso(sez, (x) => { p = x; });
  ciclo((dt) => {
    if (!qui) return; const W = scena.clientWidth, H = scena.clientHeight, v = ritto(), rq = W / H, rt = 1.7778, h = v ? Math.min(0.62, (rq / rt) * 2.1) : 0.83, y = v ? 0.47 : 0.43, largo = (h * rt) / rq;
    const f = p < 0.2 ? lerp(0, 42, dolce(tratto(p, 0.04, 0.2))) : p < 0.84 ? lerp(42, 60, tratto(p, 0.2, 0.84)) : lerp(60, 119, dolce(tratto(p, 0.84, 0.97))); seq.vai(f / 119);
    const i = p > 0.2 && p < 0.84 && seq.ultimo > 34 ? Math.min(4, Math.floor(tratto(p, 0.2, 0.84) * 5)) : -1;
    const vuole = !v ? 0.5 : i < 0 ? 0.49 : clamp(DOVE[i][0] + 0.12, 0.5 / largo + 0.02, 1); cx = segui(cx, vuole, 6, dt); const x = 0.5 - (cx - 0.5) * largo; T.q?.set('posa', [x, y, h]);
    if (i !== ora) { ora = i; li.forEach((l, k) => l.classList.toggle('vivo', k === i)); titolo.style.opacity = i < 0 ? 1 : 0; filo.style.opacity = i < 0 || !T.q?.ok ? 0 : 1; }
    if (i >= 0) { const l = li[i], ax = (x + (DOVE[i][0] - 0.5) * largo) * W, ay = (y + (DOVE[i][1] - 0.5) * h) * H, b = parseFloat(getComputedStyle(titolo).left); l.style.left = (v ? b : clamp(ax - 3, b, W - b - l.offsetWidth)) + 'px'; filo.setAttribute('viewBox', `0 0 ${W} ${H}`); via.setAttribute('d', `M${ax} ${ay}V${l.offsetTop - 12}`); punto.setAttribute('cx', ax); punto.setAttribute('cy', ay); }
  });
}

/* ---------- cuscino: il dito affonda nella schiuma ---------- */
{
  const sez = $('#cuscino'), presa = $('.presa', sez), D = { x: 0.62, y: 0.4, f: 0, premuto: false, visto: false, qui: false, t: 0 };
  const T = vicino(sez, (tela) => new Quadro(tela, {
    texture: { A: M + 'padiglione-glicine.webp', M: M + 'm-padiglione.webp' }, valori: { dito_: [0.6, 0.4, 0], raggio: 0.15, ritto: 0 },
    passi: [{ nome: 'fossa', w: 240, h: 150, frag: `void main(){ float m=texture(fossa,vec2(v.x,1.-v.y)).r, k=min(dt*60.,3.); m*=pow(.984,k); m=max(0.,m-.0006*k); vec2 d=(v-dito_.xy)*vec2(ritto,1.); float g=(1.-smoothstep(0.,1.,length(d)/(raggio*2.1)))*dito_.z; m=max(m,mix(m,g,1.-pow(.8,k))); o=vec4(m,0.,0.,1.); }` }],
    frag: MORBIDO + `float F(vec2 q){ return texture(fossa,vec2(q.x,1.-q.y)).r; }
    void main(){ float rq=ris.x/ris.y, w=1.7814; vec2 u = rq>1.05 ? copri(v,Ad,vec2(1.,.5)) : (rq>.6 ? colloca(v,Ad,vec2(.5+(.5-.37)*(w/rq),.5),1.) : colloca(v,Ad,vec2(.5+(.5-.475)*(.69*w/rq),.655),.69));
      vec2 e=vec2(.014/rq,.014); float m=smoothstep(.12,.9,textureLod(M,clamp(u,0.,1.),2.8).r), h=F(v)*m; vec2 k=vec2(F(v+vec2(e.x,0.))-F(v-vec2(e.x,0.)),F(v+vec2(0.,e.y))-F(v-vec2(0.,e.y)))*m;
      /* la maglia scende verso il fondo della fossa; la luce viene da sinistra in alto */
      vec2 z=u-k*vec2(.046,.08); vec3 c=rq>1.05?textureGrad(A,z,dFdx(u),dFdy(u)).rgb:fondo(A,z,vec3(.02,.02,.05),dFdx(u),dFdy(u)); float luce=-dot(k,vec2(.6,.8))*2.9, buio=clamp(-luce,0.,1.)*.85+h*.36;
      c=pow(c,vec3(1.)+buio*vec3(1.,1.12,.72)); c=mix(c,vec3(.93,.8,1.),clamp(luce,0.,1.)*.62)+(caso(gl_FragCoord.xy)-.5)*.014; o=vec4(c,1.); }`,
  }));
  const dove = (e) => { const r = presa.getBoundingClientRect(); D.x = (e.clientX - r.left) / r.width; D.y = (e.clientY - r.top) / r.height; };
  presa.addEventListener('pointermove', (e) => { dove(e); }); premi(presa, { giu: (e) => { if (e.clientX) dove(e); else { D.x = ritto() ? 0.7 : 0.62; D.y = ritto() ? 0.66 : 0.42; } D.premuto = true; D.visto = true; }, su: () => { D.premuto = false; } }); presa.style.touchAction = 'pan-y';
  mentreVisibile(sez, { entra: () => { D.qui = true; D.t = 0; }, esce: () => { D.qui = false; }, margine: '-30% 0px' });
  ciclo((dt) => {
    if (!T.q?.ok) return; let f = D.premuto ? 1 : 0; if (!D.visto && D.qui && !ridotto) { D.t += dt; const k = D.t % 4.2; if (k > 0.8 && k < 1.9) { f = 0.9; [D.x, D.y] = ritto() ? [0.62, 0.72] : [[0.62, 0.42], [0.55, 0.7], [0.83, 0.3]][Math.floor(D.t / 4.2) % 3]; } }
    D.f = f; T.q.set('dito_', [D.x, D.y, f]); T.q.set('ritto', innerWidth / innerHeight); T.q.set('raggio', ritto() ? 0.062 : 0.088); if (f) D.vita = 7; D.vita = (D.vita || 0) - dt; T.q.continuo = D.vita > 0;
  });
}

/* ---------- cerniera: il perno esce davvero ---------- */
{
  const sez = $('#cerniera'); let p = 0;
  const T = vicino(sez, (tela) => new Quadro(tela, { texture: { A: M + 'cerniera-lime.webp' }, valori: { esce: 0 },
    // sopra il taglio tutto sale; la riga di metallo sul taglio si allunga e riempie il vuoto
    frag: `void main(){ float rq=ris.x/ris.y; vec2 u=rq>1.05?copri(v,Ad,vec2(0.,.5)):copri(v,Ad,vec2(.27,.5)); vec2 dx=dFdx(u), dy=dFdy(u); const float T=.648; vec3 c;
      if(u.y>=T-esce&&u.y<T){ c=vec3(0.); float fuori=1.-smoothstep(.25,.262,u.x)*(1.-smoothstep(.374,.386,u.x)), largo_=mix(.0004,.0032,fuori), lod=fuori*2.5; for(int i=0;i<9;i++) c+=textureLod(A,vec2(u.x+(float(i)-4.+caso(gl_FragCoord.xy)-.5)*largo_,T-.011+float(i)*.00275),lod).rgb/9.; c+=(caso(gl_FragCoord.xy)-.5)*.014; } else { vec2 z=vec2(u.x,u.y<T?u.y+esce:u.y); c=textureGrad(A,z,dx,dy).rgb; }
      o=vec4(c,1.); }` }));
  progresso(sez, (x) => { p = x; }, { inizio: 'top 70%', fine: 'bottom 70%' }); let e = 0;
  ciclo((dt) => { const meta = 0.17 * dolce(tratto(p, 0.18, 0.95)); e = segui(e, meta, 9, dt); T.q?.set('esce', e); });
}

/* ================= fermo ================= */
const fermo = { sez: $('#fermo'), agita: 0, da: 0, record: 0, s: 1 };
{
  const conta = $('#conta'), unita = $('#unita'), regola = $('#regola'); if (dito) regola.innerHTML = 'Giù le mani dallo schermo. Contiamo quanto&nbsp;dura.'; let vista = false, n = 0, X = 0, Y = 0, finito = 0;
  const muovi = (k) => { if (!vista) return; fermo.agita = Math.min(1.25, fermo.agita + k); };
  addEventListener('pointermove', (e) => { muovi(Math.min(0.4, Math.hypot(e.clientX - X, e.clientY - Y) / 90)); X = e.clientX; Y = e.clientY; }, { passive: true }); addEventListener('pointerdown', () => muovi(0.9), { passive: true }); addEventListener('keydown', () => muovi(0.9)); addEventListener('scroll', () => muovi(0.16), { passive: true });
  mentreVisibile(fermo.sez, { entra: () => { vista = true; fermo.da = 0; }, esce: () => { vista = false; }, margine: '-35% 0px' });
  ciclo((dt) => {
    if (!vista) return; fermo.agita = Math.max(0, fermo.agita - dt * 1.5); fermo.s = segui(fermo.s, 1 - clamp(fermo.agita), 14, dt); finito -= dt;
    if (fermo.agita > 0.12) { if (n >= 3) { fermo.record = Math.max(fermo.record, n); regola.innerHTML = `Ti sei mosso. Il tuo silenzio più lungo: ${fermo.record}&nbsp;secondi.`; } fermo.da = 0; } else fermo.da += dt;
    const k = Math.floor(fermo.da); if (k !== n) { n = k; conta.textContent = n; unita.textContent = n === 1 ? 'secondo' : 'secondi'; }
  });
}

/* ================= colori ================= */
const TINTE = [
  { nome: 'Corallo', foto: 'corallo', muro: '#e95036', fondo: '#ff5533', chi: 'Le porta lei, all’incrocio.' },
  { nome: 'Glicine', foto: 'glicine', muro: '#b885d1', fondo: '#b79cf2', chi: 'Le porta lui, in\u00a0metro.' },
  { nome: 'Lime', foto: 'lime', muro: '#b0c11c', fondo: '#cdeb3c', chi: 'Le porta lei, in\u00a0ufficio.' },
];
function scelta(el, quando) {
  const b = TINTE.map((t, i) => { const x = document.createElement('button'); x.type = 'button'; x.setAttribute('role', 'radio'); x.textContent = t.nome; el.append(x); x.addEventListener('click', () => quando(i));
    x.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); const k = (i + d + 3) % 3; quando(k); b[k].focus({ preventScroll: true }); } }); return x; });
  return (k) => b.forEach((x, i) => { x.setAttribute('aria-checked', i === k); x.tabIndex = i === k ? 0 : -1; });
}
{
  const sez = $('#colori'), K = { da: 0, a: 0, k: 1 }; let tw, toccato = false, vista = false, t = 0;
  const T = vicino(sez, (tela) => new Quadro(tela, { texture: { C: foto(M + 'corallo'), G: foto(M + 'glicine'), L: foto(M + 'lime') }, valori: { da: K.a, a: K.a, k: 1 },
    frag: MORBIDO + `vec3 uno(float i, vec2 u, vec2 dx, vec2 dy){ vec3 m=vec3(.14,.02,.06); if(i<.5) return fondo(C,u,m,dx,dy); if(i<1.5) return fondo(G,u,m,dx,dy); return fondo(L,u,m,dx,dy); }
    void main(){ float rq=ris.x/ris.y, rt=Cd.x/Cd.y; vec2 u=rq>1.05?colloca(v,Cd,vec2(.5,.45),.86):colloca(v,Cd,vec2(.5,.42),min(.6,rq/rt/.47)); vec2 dx=dFdx(u), dy=dFdy(u); if(k>=1.){ o=vec4(aria(uno(a,u,dx,dy),v),1.); return; }
      /* il colore nuovo arriva come righe che si ingrossano fino a toccarsi */
      float n=46., r=v.y*n+(rumore(vec2(v.y*n*.27,9.1))-.5)*3., j=floor(r), f=fract(r), h=caso(vec2(j,4.2)), aa=clamp(n/ris.y*2.4,.02,.9); float kr=clamp(k*2.1-h*.5-abs(v.y-.45)*1.1,0.,1.), sp=mix(-aa,1.+aa,smoothstep(0.,1.,kr)), m=1.-smoothstep(sp-aa,sp+aa,abs(f-.5)*2.);
      float sc=(1.-smoothstep(0.,1.,kr))*(h<.5?-1.:1.)*(.05+.16*h); o=vec4(aria(mix(uno(da,u,dx,dy),uno(a,u+vec2(sc,0.),dx,dy),m),v),1.); }` }));
  const vai = (i, vera = true) => { if (vera) toccato = true; if (i === K.a) return; K.da = K.a; K.a = i; segna(i); $('#chiporta').textContent = TINTE[i].chi; $('.sotto', sez).src = foto(M + TINTE[i].foto); sez.style.background = TINTE[i].muro; prefer(i); tw?.kill(); K.k = 0; const q = T.q; q?.set('da', K.da); q?.set('a', i); q?.set('k', 0); tw = gsap.to(K, { k: 1, duration: ridotto ? 0.01 : 1.25, ease: 'power1.inOut', onUpdate: () => T.q?.set('k', K.k) }); };
  const segna = scelta($('.tinte', sez), vai); segna(0);
  mentreVisibile(sez, { entra: () => { vista = true; t = 0; }, esce: () => { vista = false; }, margine: '-30% 0px' });
  ciclo((dt) => { if (!vista || toccato || ridotto) return; t += dt; if (t > 2.6) { t = 0; vai((K.a + 1) % 3, false); } });
}

/* ================= borsa, avviso ================= */
// tolte le cuffie il mondo ricomincia: qui il rumore torna da solo
let tolte = 0; progresso($('#borsa'), (p) => { $('#borsa').style.setProperty('--p', p.toFixed(3)); tolte = dolce(tratto(p, 0.32, 0.5)) * (1 - tratto(p, 0.72, 0.8)); }, { inizio: 'top bottom', fine: 'bottom top' });
const segnaPrefer = scelta($('#avviso .tinte'), (i) => prefer(i)); function prefer(i) { segnaPrefer(i); $('#avviso').style.setProperty('--tinta', TINTE[i].fondo); document.querySelectorAll('#avviso .scelte picture').forEach((f, k) => f.classList.toggle('vivo', k === i)); } prefer(0);
const posta = { scossa: 0, x: 0 };
{ const m = $('#mail'), c = document.createElement('canvas').getContext('2d'), esito = $('#esito');
  m.addEventListener('input', () => { const st = getComputedStyle(m); c.font = `${st.fontWeight} ${st.fontSize} "Host Grotesk"`; posta.x = Math.min(m.offsetWidth, c.measureText(m.value).width * 0.95) + m.getBoundingClientRect().left; posta.scossa = 1; esito.textContent = ''; m.removeAttribute('aria-invalid'); });
  $('#modulo').addEventListener('submit', (e) => { e.preventDefault(); const ok = m.value.trim() && m.checkValidity(); m.setAttribute('aria-invalid', !ok); esito.textContent = ok ? 'È una prova: non abbiamo inviato né salvato niente.' : 'Controlla l’indirizzo email.'; if (!ok) m.focus(); }); }

/* ================= la riga ================= */
const sezioni = $$('main > section'); let qui = sezioni[0], calma = 1;
function attuale() { return qui; }
const barra = $('#barra'), linea = $('#linea'), pista = $('#pista'), pomo = $('#pomo'), brusio = $('#brusio');
{
  let id = null; const x = (e) => { const r = pista.getBoundingClientRect(); mano((e.clientX - r.left) / r.width); };
  pista.addEventListener('pointerdown', (e) => { if (id !== null || e.button) return; id = e.pointerId; pista.setPointerCapture(id); pista.classList.add('preso'); audio(true); x(e); });
  pista.addEventListener('pointermove', (e) => { if (e.pointerId === id) x(e); }); ['pointerup', 'pointercancel'].forEach((k) => pista.addEventListener(k, (e) => { if (e.pointerId === id) { id = null; pista.classList.remove('preso'); } }));
  pomo.addEventListener('keydown', (e) => { const d = { ArrowRight: 0.1, ArrowUp: 0.1, ArrowLeft: -0.1, ArrowDown: -0.1, PageUp: 0.25, PageDown: -0.25 }[e.key]; const v = e.key === 'Home' ? 0 : e.key === 'End' ? 1 : d !== undefined ? clamp(vera + d) : null; if (v === null) return; e.preventDefault(); mano(v); });
}
const VOCI = ['permesso', 'hai due minuti?', 'ti richiamo io', 'ma dove sei?', 'scusi, è libero?', 'un attimo solo', 'non ho capito', 'arrivo'];
if (!ridotto) VOCI.forEach((t, i) => { const s = document.createElement('span'); s.textContent = t; s.style.cssText = `top:${8 + i * 10.2}%;font-size:${[2.2, 4.6, 3, 6.4, 2.6, 5.2, 3.4, 7][i] * (telefono ? 1.9 : 1)}vw`; s._v = [90, -170, 120, -230, 80, 200, -110, 260][i]; s._x = i * 0.137; brusio.append(s); });
let vera = 0, mostrata = 1, ferma = false;
const n1 = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f), h = (k) => { const s = Math.sin(k * 127.1) * 43758.5453; return s - Math.floor(s); }; return lerp(h(i), h(i + 1), u); };
function disegnaLinea(forma, largo) {
  const W = innerWidth, d = Math.min(devicePixelRatio || 1, 2), w = Math.round(linea.clientWidth * d), h = 180 * d; if (linea.width !== w || linea.height !== h) { linea.width = w; linea.height = h; } const x = linea.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, 180);
  x.beginPath(); for (let i = 0; i <= linea.clientWidth + 3; i += 2.5) { let y = forma ? forma(i) : 0; if (y > 0 && !largo) y *= 0.62; x.lineTo(i, 90 + clamp(y, -86, 86)); } x.lineWidth = 2.25; x.lineJoin = 'round'; x.strokeStyle = getComputedStyle(barra).color; x.stroke();
}
let toni = '';
ciclo((dt) => {
  const y0 = innerHeight * 0.6; for (const s of sezioni) { const r = s.getBoundingClientRect(); if (r.top <= y0 && r.bottom > y0) { qui = s; break; } }
  const id = qui.id, L = luoghi[id], libera = S.mano !== null && S.dove === id;
  calma = segui(calma, !L && libera ? S.mano : id === 'borsa' && !S.sempre ? 1 - tolte : 1, libera ? 12 : 5, dt); if (calma > 0.997) calma = 1;
  vera = L ? L.s : id === 'onde' ? onde.s : id === 'fermo' && !libera ? fermo.s : calma;
  if (Math.abs(vera - (+pomo.dataset.v || 0)) > 0.004 || (vera === 1) !== (pomo.dataset.v === '1')) { pomo.dataset.v = vera; const v = Math.round(vera * 100); pomo.setAttribute('aria-valuenow', v); pomo.setAttribute('aria-valuetext', v > 97 ? 'silenzio' : v < 3 ? 'tutto il rumore' : `rumore spento al ${v} per cento`); }
  mostrata = segui(mostrata, vera, libera ? 30 : 12, dt); if (Math.abs(mostrata - vera) < 0.001) mostrata = vera; const largo = pista.clientWidth, xp = mostrata * largo, b = pista.offsetLeft; pomo.style.transform = `translate(${xp}px, ${id === 'onde' ? clamp(-onde.somma(xp + b) * (innerWidth < 760 ? 26 : 34) * 0.56, -60, 60) : 0}px)`; pomo.style.opacity = id === 'avviso' ? 0 : 1; pomo.style.visibility = id === 'avviso' ? 'hidden' : '';
  // colore di testata e riga: quello che serve su ciò che c'è sotto in questo momento
  const tono = (y) => { for (const s of sezioni) { const r = s.getBoundingClientRect(); if (r.top <= y && r.bottom > y) { const l = luoghi[s.id]; if (s.id === 'cima' && y < 60 && !ritto()) return 'bianco'; return l && l.s > (s.id === 'cima' ? 0.6 : 0.8) ? s.dataset.quieto : s.dataset.tono; } } return 'nero'; };
  const t1 = tono(30), t2 = tono(barra.getBoundingClientRect().top + 36), k = t1 + t2; if (k !== toni) { toni = k; const c = { nero: '#16110f', bianco: '#f6f4f0' }; html.style.setProperty('--inchiostro', c[t1]); html.style.setProperty('--sotto', c[t2]); }
  html.classList.toggle('cielo', id === 'cima' && t1 === 'nero' && ritto()); // sul telefono, a folla sparita: palazzo scuro sotto il nome, cielo chiaro sotto «Menu»
  // la forma: da sinistra è già stirata, a destra della mano è ancora mossa
  posta.scossa = Math.max(0, posta.scossa - dt * 1.7); const T = tempo, stretto = innerWidth < 760 ? 26 : 34;
  let forma = null; if (id === 'onde') forma = (x) => -onde.somma(x) * stretto * 0.56;
  else if (id === 'avviso' && posta.scossa > 0) forma = (x) => Math.sin(x * 0.24 + T * 40) * 15 * posta.scossa * Math.exp(-Math.pow((x - posta.x) / 70, 2));
  else if (mostrata < 0.999 && !ridotto) forma = (x) => { const a = clamp((x - b - xp + 10) / 120); if (a <= 0) return 0; const e = Math.pow(n1(x * 0.0085 + T * 0.9), 1.6) * 1.35 + 0.12; return a * a * e * stretto * (Math.sin(x * 0.071 + T * 9) * 0.42 + Math.sin(x * 0.163 - T * 15) * 0.34 + Math.sin(x * 0.31 + T * 23) * 0.2 + (n1(x * 0.5 + T * 30) - 0.5) * 0.7); };
  else if (mostrata < 0.999) forma = (x) => (x - b > xp ? Math.sin(x * 0.11) * Math.sin(x * 0.013) * stretto * 0.7 : 0);
  const c = getComputedStyle(barra).color + linea.clientWidth; if (forma || !ferma || c !== linea._c) { disegnaLinea(forma, id === 'onde'); linea._c = c; } ferma = !forma;
  // le voci che attraversano le pagine calme
  const br = !L && id !== 'onde' && id !== 'avviso' && (libera || id === 'borsa') && calma < 0.97; brusio.classList.toggle('alto', id === 'borsa'); brusio.classList.toggle('vivo', br); if (br) for (const s of brusio.children) { s._w ||= s.offsetWidth; const g = innerWidth + s._w; s._x = (((s._x + (s._v * dt) / g) % 1) + 1) % 1; s.style.transform = `translateX(${s._x * g - s._w}px) scaleY(${(1 - calma * 0.97).toFixed(3)})`; }
  // e il suono
  if (suono.acceso) {
    const w = L && id === 'ufficio' ? (1 - L.s) * 5 : 0; const g = (n) => Math.round(clamp(w - n + 1) * 20) / 20;
    if (id === 'ufficio') { suono.dove('ufficio', { tasti: g(1), carrello: g(2), colleghi: g(3), risate: g(4), telefonata: g(5) }); suono.silenzio(w > 0.02 ? 0 : 1); }
    else { suono.dove(L ? id : id === 'onde' || id === 'avviso' ? 'niente' : 'calma'); suono.silenzio(L ? L.s : id === 'fermo' && !libera ? fermo.s : calma); }
    suono.onde(id === 'onde' ? 0.3 : 0, Math.abs(onde.spost) * 0.004545);
  }
});
const tasto = $('#audio'); let spentoDaLui = false;
function audio(si, lui = false) { if (lui) spentoDaLui = !si; if (si && spentoDaLui) return; if (si) { suono.accendi(); anticipa(['metro', 'ufficio', 'aereo']); } else suono.spegni(); tasto.textContent = si ? 'Spegni l’audio' : 'Accendi l’audio'; tasto.setAttribute('aria-pressed', si); }
tasto.addEventListener('click', () => audio(!suono.acceso, true));
document.addEventListener('visibilitychange', () => { if (suono.cx && suono.acceso) document.hidden ? suono.cx.suspend() : suono.cx.resume(); });

/* ================= testata ================= */
{ const v = $$('.testa nav a'); const o = new IntersectionObserver((x) => x.forEach((e) => { if (e.isIntersecting) v.forEach((a) => a.toggleAttribute('aria-current', a.hash === '#' + e.target.id)); }), { rootMargin: '-45% 0px -45% 0px' }); sezioni.forEach((s) => o.observe(s)); }
const apri = $('.apri'), chiudi = () => { html.classList.remove('aperto'); fermaScorrimento(false); apri.setAttribute('aria-expanded', false); apri.textContent = 'Menu'; };
apri.addEventListener('click', () => { const si = html.classList.toggle('aperto'); fermaScorrimento(si); apri.setAttribute('aria-expanded', si); apri.textContent = si ? 'Chiudi' : 'Menu'; });
$('#voci').addEventListener('click', (e) => { if (e.target.closest('a')) chiudi(); }); addEventListener('keydown', (e) => { if (e.key === 'Escape') chiudi(); });

/* ================= avvio: prima il silenzio, poi arriva la folla ================= */
const primo = () => new Promise((ok) => { const g = () => (luoghi.cima.quadro.pronta ? luoghi.cima.quadro.pronta.then(ok) : luoghi.cima.quadro.q && !luoghi.cima.quadro.q.ok ? ok() : setTimeout(g, 30)); g(); });
document.fonts.ready.then(() => { for (const id in luoghi) if (luoghi[id].quadro.q) luoghi[id].quadro.q._m = 0; });
await avvia([document.fonts.load('560 40px "Host Grotesk"').catch(() => {}), primo()], { avanza: (k) => $('#attesa').style.setProperty('--k', k), tetto: 12000 });
if (!ridotto) {
  gsap.delayedCall(1.1, () => { S.intro = false; S.lento = 2.4; });
  // se nessuno prova, il sito fa vedere il gesto due volte, poi smette
  let volte = 0; const mostra = () => { if (S.provato || volte >= 2) return; if (scrollY > 40 || document.hidden) return gsap.delayedCall(3, mostra); volte++; tieni(true, false); gsap.delayedCall(2.3, () => { if (S.provato) return; tieni(false, false); gsap.delayedCall(7, mostra); }); }; gsap.delayedCall(8.5, mostra);
} else S.intro = false;
if (window.OfflineAudioContext) setTimeout(() => anticipa(['cima']), ridotto ? 1500 : 3200);

/* la testata si toglie mentre si scende e torna appena si risale: così non passa mai sopra i testi */
{ let ieri = scrollY; const testa = document.querySelector('.testa'); addEventListener('scroll', () => { const d = scrollY - ieri; if (Math.abs(d) < 4) return; ieri = scrollY; testa.classList.toggle('via', d > 0 && scrollY > innerHeight * 0.5 && !document.documentElement.classList.contains('aperto')); }, { passive: true }); }
