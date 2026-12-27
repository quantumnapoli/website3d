// Cerachiara: il miele scende dentro la pagina e, dove passa, la pagina è cambiata.
import { gsap, ScrollTrigger, ridotto, telefono, dito, clamp, lerp, tratto, dolce, segui, ciclo, scorri, vaiA, progresso, mentreVisibile, quandoVicino, Sequenza, Quadro, trascina, puntatore, avvia } from './_shared/engine/film/index.js';
import { MIELI, MIELE, Filo, griglia, passi, velo, valoriVelo } from './fluido.js';

const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const html = document.documentElement, M = 'media/';
const verticale = matchMedia('(max-width:760px),(max-aspect-ratio:21/20)').matches;
const p_ = telefono ? '-p' : '', alta = verticale ? '-alta' : '';
const PRUGNA = 'vec3(.024,.0103,.0468)', LUCE = 'vec3(.905,.855,.973)'; // #2b1a3d e #f4eefc in luce lineare
const arrivata = (q) => q.pronta.then(() => requestAnimationFrame(() => requestAnimationFrame(() => { if (!q.ok) return; q.canvas.classList.add('arrivata'); q.canvas.parentElement.classList.add('viva'); })));
scorri();

/* ---------- la goccia che indica la voce scelta: la testa corre, la coda arriva dopo ---------- */
function goccia(dove, colore) {
  const g = document.createElement('span'); g.className = 'goccia'; g.setAttribute('aria-hidden', 'true'); if (colore) g.style.background = colore; dove.append(g);
  let testa = 0, coda = 0, meta = null, y = 0;
  ciclo((dt) => { if (meta === null || (Math.abs(testa - meta) < 0.05 && Math.abs(coda - meta) < 0.05)) return; testa = segui(testa, meta, 11, dt); coda = segui(coda, meta, 4.2, dt); const l = Math.abs(testa - coda); g.style.width = 11 + l + 'px'; g.style.height = 13 - Math.min(6, l * 0.05) + 'px'; g.style.transform = `translate(${Math.min(testa, coda)}px,${y}px)`; });
  return (el, tinta) => { g.classList.toggle('viva', !!el); if (!el) { meta = null; return; } const a = el.getBoundingClientRect(), b = dove.getBoundingClientRect(); y = a.bottom - b.top - 13; const x = a.left - b.left + Math.min(a.width / 2 - 5, 20); if (meta === null || ridotto) testa = coda = x - 0.1; meta = x; if (tinta) g.style.background = tinta; };
}
const TINTA = { trifoglio: '#f3cf4a', lavanda: '#f3dfae', millefiori: '#f0921a', melata: '#b5441c' };

/* ---------- scritte dentro il vetro: si misurano nel DOM e si dipingono in una texture, così il miele le piega ---------- */
function dipingi(tela, base, gruppi) {
  const r = base.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, telefono ? 1.25 : 1.5); if (!r.width) return; tela.width = Math.round(r.width * k); tela.height = Math.round(r.height * k);
  const x = tela.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, tela.width, tela.height); x.globalCompositeOperation = 'lighter'; x.textBaseline = 'alphabetic';
  gruppi.forEach(([el, colore, testo]) => { if (!el) return; x.fillStyle = colore; const foglie = testo !== undefined ? [el] : $$('*', el).filter((e) => !e.children.length); (foglie.length ? foglie : [el]).forEach((f) => { const st = getComputedStyle(f), px = parseFloat(st.fontSize) * k; x.font = `400 ${px}px Belleza`; if ('letterSpacing' in x) x.letterSpacing = (parseFloat(st.letterSpacing) || 0) * k + 'px';
    const t = testo ?? f.textContent; const righe = testo !== undefined ? [[t, f.getBoundingClientRect()]] : inRighe(f);
    righe.forEach(([s, b]) => { const m = x.measureText(s), asc = m.fontBoundingBoxAscent, des = m.fontBoundingBoxDescent; const cx = testo !== undefined ? (b.left - r.left + b.width / 2) * k - m.width / 2 : (b.left - r.left) * k; x.fillText(s, cx, (b.top - r.top + b.height / 2) * k + (asc - des) / 2); }); }); });
  x.globalCompositeOperation = 'source-over';
}
/** Le righe vere di un elemento di solo testo, con il loro rettangolo. */
function inRighe(el) {
  const n = el.firstChild; if (!n) return []; const g = document.createRange(), out = []; const re = /\S+/g; let m, y = null;
  while ((m = re.exec(n.data))) { g.setStart(n, m.index); g.setEnd(n, m.index + m[0].length); const b = g.getBoundingClientRect(); if (y === null || Math.abs(b.top - y) > 4) { out.push([m[0], { left: b.left, top: b.top, width: b.width, height: b.height }]); y = b.top; } else { const u = out.at(-1); u[0] += ' ' + m[0]; u[1].width = b.right - u[1].left; } }
  return out;
}

/* ================= 1. Il vetro: il cucchiaio, poi i quattro campi ================= */
const cima = $('#cima'), vetro = $('#vetro'), CAMPI = ['c-trifoglio', 'c-lavanda', 'c-millefiori', 'c-bosco'];
const SOGLIE = [0, 0.86, 2.02, 3.18, 4.34]; // in schermi: dove comincia ogni quadro
const ferma = verticale || ridotto; // sul telefono e con movimento ridotto la colata è una fotografia
const colata = ferma ? null : new Sequenza(M + 'v-colata');
const scritte = document.createElement('canvas');
const mieleDi = (i) => MIELI[i ? i - 1 : 2]; // il cucchiaio è di millefiori
const q = new Quadro($('#colata'), {
  texture: { K: verticale ? `${M}kvp${p_}.webp` : colata || `${M}kv.webp`, KN: ferma ? null : M + 'kv.webp', C1: null, C2: null, C3: null, C4: null, T: null },
  passi: [velo(vetro)], dpr: 1.5,
  valori: { ...valoriVelo(), mis: [vetro.clientWidth, vetro.clientHeight], sigA: MIELI[2].sig, sigB: MIELI[2].sig, tor: [0.1, 0.1], wip: 0, sfuma: 0, scorso: 0, sA: 0, sB: 0, viva: ferma ? 0 : 1, vert: verticale ? 1 : 0 },
  frag: `const vec2 FUOCO=vec2(${telefono ? '1.' : '.5'},${verticale ? '1.' : '.5'}); vec2 DX,DY,EX,EY; float W;
  vec3 cucchiaio(vec2 uv, float s){ vec2 u=copri(uv,Kd,FUOCO);
    if(vert>.5){ float f=smoothstep(.17,.26,u.y)*smoothstep(.87,.70,u.y); u.x+=(sin(u.y*13.-t*1.1)+.6*sin(u.y*29.-t*1.7))*.0016*f; vec2 r=(u-vec2(.565,.885))*vec2(1.,3.2); float d=length(r); u.y+=sin(d*120.-t*2.4)*.0022*smoothstep(.24,.05,d)*smoothstep(.0,.03,d); }
    vec3 c=textureGrad(K,u,EX,EY).rgb; if(viva>.5){ vec3 n=textureGrad(KN,copri(uv,KNd),EX,EY).rgb; c=mix(n,c,smoothstep(.05,.13,distance(n,c))); }
    if(vert>.5){ float f=smoothstep(.03,.0,abs(u.x-.562))*smoothstep(.17,.24,u.y)*smoothstep(.88,.8,u.y); c*=1.+f*.35*(rumore(vec2(u.x*90.,u.y*11.-t*1.5))-.5); }
    float lav=smoothstep(-.035,.03,c.b-c.r); vec3 l=lin(c); l.b*=mix(1.,.42,(1.-lav)*smoothstep(.55,.75,c.r)); l=mix(l,${PRUGNA},s*lav); return l*(1.-.55*s*(1.-lav)*smoothstep(.6,.8,c.r)); }
  vec3 scena(float i, vec2 uv, float s){ if(i<.5) return cucchiaio(uv,s); vec2 u=copri(uv,C1d); vec3 c;
    if(i<1.5) c=textureGrad(C1,u,DX,DY).rgb; else if(i<2.5) c=textureGrad(C2,u,DX,DY).rgb; else if(i<3.5) c=textureGrad(C3,u,DX,DY).rgb; else c=textureGrad(C4,u,DX,DY).rgb;
    float L=dot(c,vec3(.3,.5,.2)); // il titolo sta nel cielo, dietro alberi e colline: ogni foto ha il suo cielo
    float dietro_=i>3.5 ? 1. : i>2.5 ? smoothstep(.49,.55,L)*smoothstep(.02,.06,c.b-c.g) : i>1.5 ? smoothstep(.69,.725,L) : smoothstep(.70,.77,L);
    vec3 l=lin(c)*mix(1.,.16,smoothstep(.56,.98,uv.y)); if(i>3.5) l*=mix(.5,1.,smoothstep(.22,.5,uv.y)); return mix(l, i>3.5 ? ${LUCE} : ${PRUGNA}, s*dietro_); }
  vec3 cieloDi(float i, vec2 uv){ if(i<.5) return vec3(.60,.56,.81); vec2 u=copri(uv,C1d); if(i<1.5) return lin(textureLod(C1,u,7.).rgb); if(i<2.5) return lin(textureLod(C2,u,7.).rgb); if(i<3.5) return lin(textureLod(C3,u,7.).rgb); return lin(textureLod(C4,u,7.).rgb)*1.5; }
  vec3 dietro(vec2 uv){ vec2 s=texture(T,uv).rg; if(W<.002) return scena(sA,uv,s.r); if(W>.998) return scena(sB,uv,s.g); return mix(scena(sA,uv,s.r),scena(sB,uv,s.g),W); }
  vec3 aria(vec2 uv){ return mix(cieloDi(sA,uv),cieloDi(sB,uv),W); }
  ${MIELE}
  void main(){ vec2 a=copri(v,C1d), b=copri(v,Kd,FUOCO); DX=dFdx(a); DY=dFdy(a); EX=dFdx(b); EY=dFdy(b); W=max(smoothstep(0.,1.,texture(M,vetro(v)).g)*wip, sfuma); o=vec4(srgb(miele(v,dietro(v),sigA,sigB,tor,scorso)),1.); }`,
});
arrivata(q);

const st = { ora: 0, dopo: -1, T: 0, meta: 0, detto: 0, vivo: 0, corsa: 0, auto: 0, riposo: 0, demo: -1, provato: false, giu: 0.3, passo: 0.016 };
const filo = new Filo(), mano = { giu: false, x: 0, y: 0, sx: 0, sy: 0, posa: false };
const scrivi = () => { dipingi(scritte, vetro, [[$(`.grande[data-quadro="${st.ora}"]`), '#f00'], [st.dopo >= 0 && $(`.grande[data-quadro="${st.dopo}"]`), '#0f0']]); if (q.ok) q.texture('T', scritte); };
const segnaMiele = goccia($('.mieli'));
/** Il testo vero della pagina segue il quadro che sta arrivando. */
function racconta(i) {
  st.detto = i; vetro.dataset.ora = i; vetro.classList.toggle('campi', i > 0); $$('#vetro [data-quadro]').forEach((e) => e.classList.toggle('ora', +e.dataset.quadro === i));
  if (i) { const a = $(`.mieli [data-va="${i}"]`); $$('.mieli a').forEach((b) => b.toggleAttribute('aria-current', b === a)); segnaMiele(a, TINTA[MIELI[i - 1].id]); }
  if (!q.ok) { $('source', vetro)?.remove(); const f = $('.riserva', vetro); f.src = M + (i ? CAMPI[i - 1] : verticale ? 'kvp' : 'kv') + (i ? alta : '') + '.webp'; } tono();
}
function parte(i) { // il miele del campo che arriva comincia a scendere
  if (st.passo > 0.03 && q.dpr > 0.8) { q.dpr = Math.max(0.8, Math.min(q.dpr, devicePixelRatio || 1) * 0.75); q._misura(); st.passo = 0.016; } // computer lento: meno pixel, mai durante la colata
  st.dopo = i; st.T = 0; st.vivo = 26; st.demo = -1; const a = mieleDi(st.ora), b = mieleDi(i); q.set('sigA', a.sig); q.set('sigB', b.sig); q.set('tor', [a.torbo, b.torbo]); q.set('sB', i); q.set('fronte', [Math.random() * 9, -999, 99999]); q.set('nuovo', 1); scrivi(); if (ridotto) racconta(i);
}
function arriva() { st.ora = st.dopo; st.dopo = -1; const m = mieleDi(st.ora); q.set('sigA', m.sig); q.set('tor', [m.torbo, m.torbo]); q.set('sA', st.ora); q.set('wip', 0); q.set('sfuma', 0); q.set('vela', 0); st.riposo = 0; st.giu = 1; scrivi(); }

const carichi = []; // i campi già scaricati: il miele non scende su una foto che non c'è
const verso = { v: 0 }; let ultimaY = scrollY;
q.prima = (dt, t) => {
  const vel = Math.abs(scrollY - ultimaY) / Math.max(dt, 0.008); ultimaY = scrollY; if (st.vivo > 0) st.passo = lerp(st.passo, dt, 0.05); verso.v = segui(verso.v, clamp(vel / 2600), 5, dt);
  if (st.dopo < 0 && st.meta !== st.ora && (!st.meta || carichi[st.meta])) parte(st.meta);
  if (st.dopo >= 0) {
    st.T += dt; const T = st.T, piu = st.meta === st.dopo ? 1 : 1.5;
    if (ridotto) { q.set('sfuma', dolce(clamp(T / 0.5))); if (T > 0.5) arriva(); }
    else {
      if (T > 0.06) q.set('nuovo', 0); q.set('wip', 1); q.set('corre', 1.05); q.set('distende', 1); q.set('giu', (1.25 + verso.v * 1.1) * piu * clamp(q.valori.mis[1] / 780, 0.9, 1.5));
      q.set('fonte', T < 1.7 ? 1.9 : Math.max(0, 1.9 * (1 - (T - 1.7) / 0.9))); q.set('vela', T > 2.7 ? (T - 2.7) * 1.6 : 0); q.set('asciuga', T > 2.8 ? 6 : 1); q.set('quanti', 0);
      if (st.detto !== st.dopo && T > 1.9) racconta(st.dopo); if (T > 3.6) arriva();
    }
  } else {
    q.set('fonte', 0); q.set('nuovo', 0); const m = mieleDi(st.ora); st.riposo += dt;
    // finché nessuno prova, il sito lo fa vedere
    if (!st.provato && !ridotto && st.ora && st.demo < 0 && !mano.giu && st.riposo > 1.5 && st.riposo < 1.6) st.demo = 0;
    let versa = mano.giu; if (versa) { mano.sx = segui(mano.sx, mano.x, 16, dt); mano.sy = segui(mano.sy, mano.y, 16, dt); }
    if (st.demo >= 0) { const [w, h] = q.valori.mis, f = st.demo / 4.4; if (f >= 1) st.demo = -1; else { versa = true; const a = Math.pow(f, 1.75); mano.sx = w * (verticale ? lerp(0.1, 0.94, a) : lerp(0.09, 0.9, st.ora % 2 ? a : 1 - a)); mano.sy = h * ((verticale ? 0.5 : 0.52) + 0.05 * Math.sin(f * 5.2)); st.demo += dt; } }
    if (versa && !mano.posa) { filo.comincia(mano.sx, mano.sy); mano.posa = true; }
    if (versa) { const s = verticale ? 0.68 : clamp(q.valori.mis[0] / 1350, 0.8, 1.25); const n = filo.posa(mano.sx, mano.sy, dt, { raggio: m.raggio * s, passo: m.passo * s }); q.valori.filo = [...filo.seg]; q.sporco = true; q.set('quanti', n); q.set('largo', 9.5 * s); q.set('carico', 1.1); st.vivo = 24; st.giu = 0.13; }
    else { q.set('quanti', 0); mano.posa = false; st.giu = segui(st.giu, 0.42, 0.6, dt); }
    q.set('corre', m.corre); q.set('giu', st.giu + verso.v * 0.8); q.set('distende', versa ? 0.3 : 0.55); q.set('asciuga', st.riposo < 2.4 || st.vivo < 10 ? 7 : 1.6);
  }
  st.corsa += dt * 60 * q.valori.giu; q.set('scorso', st.corsa); st.vivo = Math.max(0, st.vivo - dt); if (st.vivo > 0) passi(q, dt); else { q.passi[0].ripeti = 1; q.valori.N = 1; }
  q.continuo = st.vivo > 0 || st.dopo >= 0 || (verticale && !ridotto && st.ora === 0);
  if (colata && (st.ora === 0 || st.dopo === 0)) { st.auto = Math.min(0.5, st.auto + dt / 26); colata.vai(Math.max(st.auto, tratto(scrollY / innerHeight, 0, 0.95))); }
};
const quadroDi = () => { const s = scrollY / innerHeight + 0.001; let i = 0; SOGLIE.forEach((k, j) => { if (s >= k) i = j; }); return i; };
const legge = () => { st.meta = quadroDi(); if (!q.ok && st.detto !== st.meta) racconta(st.meta); }; addEventListener('scroll', legge, { passive: true });
$$('[data-va]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); vaiA((SOGLIE[+a.dataset.va] + 0.42) * innerHeight, { durata: 1.1 }); }));

// tieni premuto e muoviti
const punto = (e) => { const r = vetro.getBoundingClientRect(); mano.x = e.clientX - r.left; mano.y = e.clientY - r.top; };
const comincia = () => { if (mano.giu) return; mano.giu = true; mano.sx = mano.x; mano.sy = mano.y; mano.posa = false; st.demo = -1; st.provato = true; vetro.classList.add('versato'); };
let attende = 0, x0 = 0;
vetro.addEventListener('pointerdown', (e) => { if (e.button || e.target.closest('a,button')) return; punto(e); x0 = e.clientX; vetro.setPointerCapture(e.pointerId); if (e.pointerType === 'mouse') comincia(); else attende = setTimeout(comincia, 170); });
vetro.addEventListener('pointermove', (e) => { if (!mano.giu && !attende) return; punto(e); if (attende && Math.abs(e.clientX - x0) > 7) { clearTimeout(attende); attende = 0; comincia(); } });
['pointerup', 'pointercancel', 'lostpointercapture'].forEach((k) => vetro.addEventListener(k, () => { clearTimeout(attende); attende = 0; mano.giu = false; }));
$('#versa').addEventListener('click', () => { st.demo = 0; st.provato = true; vetro.classList.add('versato'); });

/* ================= 2. I vasetti ================= */
const DETTO = {
  trifoglio: 'Dolce e leggero. Va bene nel tè, nello yogurt e dove non vuoi che copra il resto.',
  lavanda: 'Cremoso, profumato, chiaro come il burro. Si spalma sul pane e resta lì.',
  millefiori: 'Pieno, con un fondo di frutta matura. È quello da tenere sempre aperto in cucina.',
  melata: 'Scuro, poco dolce, sa di malto e di resina. Provalo con un formaggio stagionato.',
};
const nomeDi = (id) => MIELI.find((m) => m.id === id).nome;
const ordine = { vasi: MIELI.map((m) => m.id), nome: '', adottata: false };
let scelto = 2;
const vasetti = $('#vasetti'), piccola = $('.piccola');
piccola.innerHTML = MIELI.map((m, i) => `<button type="button" role="radio" aria-checked="${i === 2}" tabindex="${i === 2 ? 0 : -1}" aria-label="${m.nome}"><img src="${M}mensola-${m.id}.webp" alt="" width="800" height="748" loading="lazy"></button>`).join('');
const radio = (gruppo, fn) => { const b = $$('[role=radio]', gruppo); const va = (i, fuoco) => { b.forEach((x, j) => { x.setAttribute('aria-checked', j === i); x.tabIndex = j === i ? 0 : -1; }); if (fuoco) b[i].focus(); fn(i); }; b.forEach((x, i) => { x.addEventListener('click', () => va(i)); x.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); va((i + d + b.length) % b.length, true); } }); }); return va; };
let qVaso = null; const sale = { da: 2, a: 2, k: 1 };
const descrivi = () => { const m = MIELI[scelto]; $('.scheda h3').textContent = m.nome; $('.scheda p').textContent = DETTO[m.id]; };
radio(piccola, (i) => {
  if (i === scelto) return; scelto = i; gsap.fromTo('.scheda', { opacity: ridotto ? 1 : 0 }, { opacity: 1, duration: 0.8 }); descrivi();
  if (!qVaso?.ok) { $('#vasetti .riserva').src = `${M}vasetto-${MIELI[i].id}.webp`; return; }
  sale.da = sale.a; sale.a = i; gsap.killTweensOf(sale); sale.k = 0; qVaso.set('da', sale.da); qVaso.set('a', i); qVaso.set('sale', 0);
  gsap.to(sale, { k: 1, duration: ridotto ? 0.01 : 2.3, ease: 'power1.inOut', onUpdate: () => qVaso.set('sale', sale.k) });
});
descrivi();
quandoVicino(vasetti, () => {
  const tex = Object.fromEntries(MIELI.map((m, i) => ['V' + i, `${M}vasetto-${m.id}${p_}.webp`])); const c = $('#vaso');
  qVaso = new Quadro(c, { texture: tex, passi: [velo(c)], valori: { ...valoriVelo(), mis: [c.clientWidth, c.clientHeight], posa: [0.36, 0.5, 1], da: 2, a: 2, sale: 1, scorso: 0, luce: [0, 0] },
    frag: `float s_; vec3 foto_(float i, vec2 u, vec2 dx, vec2 dy){ if(i<.5) return stesa(V0,u,dx,dy); if(i<1.5) return stesa(V1,u,dx,dy); if(i<2.5) return stesa(V2,u,dx,dy); return stesa(V3,u,dx,dy); }
    vec3 leggi(float i, vec2 u, vec2 dx, vec2 dy){ vec3 c=foto_(i,u,dx,dy); return mix(c,vec3(.541,.525,.765),smoothstep(.90,.995,u.y)*${verticale ? '1.' : '0.'}); }
    vec2 DX,DY;
    vec3 dietro(vec2 uv){ vec2 u=colloca(uv,V0d,posa.xy,posa.z); if(sale>.999) return lin(leggi(a,u,DX,DY));
      float dentro=smoothstep(.276,.284,u.x)*smoothstep(.724,.716,u.x)*smoothstep(.885,.87,u.y), forza=sin(sale*3.1416);
      float pelo=mix(.885,.352,sale)+forza*(sin(u.x*21.+t*4.6)*.006+sin(u.x*37.-t*6.1)*.0032)+.012*pow(abs(u.x-.5)*4.4,6.)*-1.; float d=u.y-pelo;
      vec3 A=leggi(da,u,DX,DY), B=leggi(a,u+vec2(sin(u.y*60.-t*5.)*.0016,0.)*forza*dentro,DX,DY); float m=mix(smoothstep(.15,.95,sale), smoothstep(-.0015,.0015,d), dentro); vec3 c=mix(lin(A),lin(B),m);
      float pancia=smoothstep(0.,.02,d)*smoothstep(.036,.018,d)*dentro*forza; c=mix(c,lin(B)*1.5+.02,pancia*.5); float filo_=smoothstep(.0035,.0,abs(d-.002))*dentro*forza; return c+vec3(1.,.9,.72)*filo_*.45; }
    vec3 aria(vec2 uv){ return vec3(.52,.49,.78); }
    ${MIELE}
    void main(){ vec2 u=colloca(v,V0d,posa.xy,posa.z); DX=dFdx(u); DY=dFdy(u); vec3 sig=vec3(1.,3.4,5.2); o=vec4(srgb(miele(v,dietro(v),sig,sig,vec2(.04),scorso)),1.); }` });
  const misura = () => { const w = c.clientWidth, h = c.clientHeight; if (qVaso.ok) Object.assign(qVaso.passi[0], griglia(c)); qVaso.set('mis', [w, h]); if (verticale) { const alto = Math.min(w * 1.12, innerHeight * 0.62); qVaso.set('posa', [0.5, (74 + alto * 0.35) / h, alto / h]); } else { const alto = clamp((w * 0.6) / (h * 1.781 * 0.47), 0.7, 1.06); qVaso.set('posa', [0.345, 0.52, alto]); } };
  misura(); addEventListener('resize', misura);
  if (qVaso.ok) { // dal bosco di sopra cola la melata sul bordo della sezione
    let T = -1; if (!ridotto) mentreVisibile(vasetti, { entra: () => { if (T < 0) { T = 0; const w = c.clientWidth; qVaso.set('fronte', [Math.random() * 9, w * (verticale ? 0.36 : 0.6), verticale ? w * 0.76 : 99999]); } }, margine: '0px 0px -18% 0px' });
    qVaso.prima = (dt) => { const vive = T >= 0 && T < 26; if (vive) { T += dt; passi(qVaso, dt); qVaso.set('scorso', T * 40); qVaso.set('corre', 0.85); qVaso.set('giu', T < 2.2 ? 1 : Math.max(0.12, 1 - (T - 2.2) * 0.5)); qVaso.set('fonte', T < 1.5 ? 1.15 : Math.max(0, 1.15 * (1 - (T - 1.5) / 0.8))); qVaso.set('asciuga', T > 9 ? 5 : 1.6); } qVaso.continuo = vive || sale.k < 1; };
  }
  arrivata(qVaso);
});
$('#aggiungi').addEventListener('click', (e) => { const si = metti(MIELI[scelto].id); const b = e.currentTarget; b.textContent = si ? 'Fatto, è nella cassetta' : 'La cassetta è piena'; clearTimeout(b._t); b._t = setTimeout(() => { b.textContent = 'Mettilo nella cassetta'; }, 1900); });

/* ================= 3. Le mani: la macchina da presa si sposta sulla fotografia ================= */
{
  const m = $('#mani'), sc = $('.scena', m), im = $('img', m), parole = $$('h2 span', m);
  // centro (x, y nella foto) e ingrandimento: il ricciolo di cera, la centrifuga in fondo, tutta la scena
  const INQ = verticale ? [[0.43, 0.46, 1.3], [0.745, 0.34, 1.3], [0.47, 0.5, 1]] : [[0.40, 0.55, 1.75], [0.76, 0.36, 1.75], [0.5, 0.5, 1]];
  const cam = { p: 0, meta: 0 };
  const gira = () => {
    const w = sc.clientWidth, h = sc.clientHeight, rt = 2736 / 1536, p = cam.p, a = tratto(p, 0.16, 0.44), b = tratto(p, 0.54, 0.84), [A, B, C] = INQ;
    const v = [0, 1, 2].map((k) => lerp(lerp(A[k], B[k], dolce(a)), C[k], dolce(b))), alto = Math.max(h, w / rt), W = alto * rt, s = v[2] * (1 + 0.04 * (1 - p));
    im.style.width = W + 'px'; im.style.height = alto + 'px'; im.style.transform = `translate3d(${clamp(w / 2 - v[0] * W * s, w - W * s, 0)}px,${clamp(h * 0.42 - v[1] * alto * s, h - alto * s, 0)}px,0) scale(${s})`;
    parole.forEach((e, i) => e.classList.toggle('ora', p >= [-1, 0.3, 0.6][i])); sc.classList.toggle('larga', p > 0.68);
  };
  if (ridotto) { m.style.height = '100svh'; cam.p = 1; } else progresso(m, (p) => { cam.meta = p; });
  gira(); addEventListener('resize', gira); ciclo((dt) => { if (Math.abs(cam.meta - cam.p) < 1e-4 || ridotto) return; cam.p = segui(cam.p, cam.meta, 7, dt); gira(); });
  if (!ridotto) gsap.fromTo('#ape img', { scale: 1.16 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '#ape', start: 'top bottom', end: 'bottom bottom', scrub: true } });
}

/* ================= 4. Il favo in controluce ================= */
const mira = puntatore({ forza: 3.2 });
quandoVicino($('#favo'), () => {
  const f = $('#favo'), qf = new Quadro($('#luce'), { texture: { A: `${M}favo-macro${alta}.webp` }, continuo: !ridotto, valori: { L: [0.72, 0.42] },
    frag: `void main(){ vec2 R=vec2(ris.x/ris.y,1.); float d=length((v-L)*R); vec2 u=copri(v,Ad,vec2(.6,.5)); u=(u-L)*mix(.97,1.,smoothstep(0.,.55,d))+L; vec3 c=lin(texture(A,u).rgb), b=lin(textureLod(A,u,4.).rgb);
      float g=exp(-d*d*5.2), vivo=smoothstep(.04,.5,c.r-c.b); vec3 giorno=c*vec3(.20,.12,.135); vec3 acceso=c*(1.05+vivo*1.0)+b*b*vec3(1.1,.55,.12)*.8; vec3 r=mix(giorno,acceso,g); r+=b*vec3(.6,.22,.03)*exp(-d*3.4)*.28;
      r*=mix(1.,.42,smoothstep(.6,.0,v.x)*smoothstep(.38,.85,v.y)*${verticale ? '0.' : '1.'})*mix(1.,.3,smoothstep(.55,.95,v.y)*${verticale ? '1.' : '0.'}); o=vec4(srgb(r),1.); }` });
  const l = [0.72, 0.42]; let mio = 0; f.addEventListener('pointermove', () => { mio = 1; }, { passive: true }); f.addEventListener('pointerleave', () => { mio = 0; });
  let peso = 0; qf.prima = (dt, t) => { if (ridotto) return; peso = segui(peso, mio, 2, dt); const r = f.getBoundingClientRect(); const X = 0.66 + 0.2 * Math.sin(t * 0.33), Y = 0.42 + 0.17 * Math.sin(t * 0.47 + 1); l[0] = lerp(X, mira.sx, peso); l[1] = lerp(Y, clamp((mira.sy * innerHeight - r.top) / r.height), peso); qf.set('L', [...l]); };
  arrivata(qf);
});

/* ================= 6. L'arnia che si apre, poi il tuo nome ================= */
const VERNICI = [{ nome: 'Lilla', c: null, v: '#f7efe0' }, { nome: 'Gialla', c: [0.62, 0.34, 0.035], v: '#2b1a3d' }, { nome: 'Celeste', c: [0.13, 0.33, 0.47], v: '#fbf3e4' }, { nome: 'Rossa', c: [0.42, 0.06, 0.045], v: '#fbefdc' }];
const arnia = $('#arnia'), scenaA = $('#arnia .scena'), modA = $('.adozione'), nomeEl = $('#nome'), legni = $$('.legno'), dipinta = document.createElement('canvas');
$('.tinte').innerHTML = VERNICI.map((v, i) => `<button type="button" role="radio" aria-checked="${!i}" tabindex="${i ? -1 : 0}">${v.nome}</button>`).join('');
const apre = new Sequenza(M + 'v-arnia', { subito: false, inerzia: ridotto ? 0 : 0.12 });
let qA = null, fase = -2, vernice = 0;
/** Dove cade sullo schermo l'asse di legno della cassa: serve a scritte e campo. */
function asse() {
  const w = scenaA.clientWidth, h = scenaA.clientHeight, rt = verticale ? 0.75 : 1.7778, s = Math.max(w / rt, h), W = s * rt, X = (w - W) * 0.5, Y = h - s; // la foto poggia in basso
  const [a, b, c, d] = verticale ? [0, 1, 0.8, 0.912] : [0.19, 0.795, 0.806, 0.912]; const imp = (n, v) => scenaA.style.setProperty(n, v + 'px'); imp('--lx', X + W * a); imp('--lw', W * (b - a)); imp('--ly', Y + s * c); imp('--lh', s * (d - c));
}
function pittura() { // la scritta sul legno
  if (!qA?.ok) return; const e = fase >= 0 && fase < 3 ? legni[fase] : null; const testo = nomeEl.value.trim() || nomeEl.placeholder;
  dipingi(dipinta, scenaA, fase === 3 ? [[nomeEl, nomeEl.value.trim() ? '#f00' : '#b80000', testo]] : e ? [[e, '#f00']] : []); qA.texture('L', dipinta); qA.sporco = true;
}
const steso = { k: 0 }, segnaTinta = goccia($('.tinte'));
function passoArnia(p) {
  apre.vai(tratto(p, 0.03, 0.66)); qA?.set('nitido', dolce(tratto(p, 0.665, 0.72))); qA?.set('bruma', dolce(tratto(p, 0.7, 0.8)));
  let f = -1; if (p > 0.74) f = 3; else legni.forEach((e, i) => { if (p >= +e.dataset.da && p < +e.dataset.a) f = i; });
  if (f === fase) return; fase = f; legni.forEach((e, i) => e.classList.toggle('ora', i === f)); modA.classList.toggle('ora', f === 3); if (f === 3) segnaTinta($$('.tinte button')[vernice]);
  pittura(); gsap.killTweensOf(steso); steso.k = 0; gsap.to(steso, { k: 1, duration: ridotto ? 0.01 : 1.1, ease: 'power1.out', onUpdate: () => qA?.set('steso', steso.k) });
}
asse(); progresso(arnia, passoArnia);
quandoVicino(arnia, () => {
  apre.carica();
  qA = new Quadro($('#telaino'), { texture: { S: apre, F: M + 'telaino.webp', L: null }, valori: { nitido: 0, bruma: 0, steso: 1, tinta: [0, 0, 0], quanta: 0, inch: [0.93, 0.86, 0.75], vert: verticale ? 1 : 0 },
    frag: `void main(){ vec2 u=copri(v,mix(Sd,vec2(3.,4.),vert),vec2(.5,1.)); vec3 c=texture(S,u).rgb; vec2 w=vert>.5?vec2(.2891+u.x*.4219,u.y):u; if(nitido>0.) c=mix(c,texture(F,w).rgb,nitido);
      vec3 l=lin(c); float lum=dot(l,vec3(.3,.55,.15)), cassa=smoothstep(.772,.79,w.y)*smoothstep(-.01,.05,min(c.r,c.b)-c.g)*smoothstep(.16,.168,w.x)*smoothstep(.826,.818,w.x);
      l=mix(l,tinta*(lum/.20),cassa*quanta*.92);
      vec2 e=vec2(1.5)/ris; float s=texture(L,v).r, ombra=texture(L,v-vec2(0.,e.y)).r; float grana=dot(lin(texture(${verticale ? 'S,u' : 'F,w'}).rgb),vec3(.3,.55,.15)), n=nuvola(w*vec2(26.,150.));
      float tiene=smoothstep(.006,.035,grana)*mix(.84,1.,smoothstep(.30,.42,n)); float onda=smoothstep(0.,.18,steso*1.2-(v.x*.55+.45*n)+.02); float k=s*tiene*mix(onda,1.,step(.999,steso));
      l=mix(l, inch*mix(.86,1.1,smoothstep(.04,.28,lum)), k*.97); l*=1.-.35*max(ombra-s,0.)*onda;
      l=mix(l, vec3(.82,.76,.66), bruma*smoothstep(${verticale ? '.50' : '.46'},.0,v.y)*.72); o=vec4(srgb(l),1.); }` });
  arrivata(qA); qA.set('steso', steso.k); pittura(); ScrollTrigger.refresh();
});
nomeEl.addEventListener('input', () => { pittura(); if (ordine.adottata) { ordine.nome = nomeEl.value.trim(); riepiloga(); } });
radio($('.tinte'), (i) => { vernice = i; const v = VERNICI[i]; segnaTinta($$('.tinte button')[i]); scenaA.style.setProperty('--vernice', v.v); if (!qA) return; const c = v.v.match(/\w\w/g).map((h) => { const x = parseInt(h, 16) / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); qA.set('inch', c); if (v.c) qA.set('tinta', v.c); const o = { k: qA.valori.quanta }; gsap.to(o, { k: v.c ? 1 : 0, duration: 0.7, onUpdate: () => qA.set('quanta', o.k) }); if (ordine.adottata) riepiloga(); });
modA.addEventListener('submit', (e) => { e.preventDefault(); const n = nomeEl.value.trim(); if (!n) { nomeEl.focus(); nomeEl.placeholder = 'Scrivilo qui'; pittura(); return; } ordine.nome = n; ordine.adottata = true; riepiloga(); $('.adozione .tasto').textContent = 'Adottata'; vaiA($('#cassetta')); });
nomeEl.addEventListener('focus', () => { if (nomeEl.value) return; nomeEl.placeholder = 'Il tuo nome'; });

/* ================= 7. Un anno ================= */
// luce: esposizione · erba: tinta della vegetazione · gelo · cielo · foschia
const ANNO = [
  { m: 'Gennaio', d: 'Le api stanno strette in una palla e si scaldano fra loro. Noi non apriamo niente.', luce: 0.84, erba: [0.92, 0.9, 1.04], sat: 0.16, gelo: 1, cielo: [0.9, 0.97, 1.12], nebbia: 0.5 },
  { m: 'Febbraio', d: 'Nelle ore di sole escono per un giro breve. Fiorisce il nocciolo e arriva il primo polline.', luce: 0.95, erba: [1.0, 0.94, 0.94], sat: 0.34, gelo: 0.45, cielo: [0.95, 0.99, 1.08], nebbia: 0.3 },
  { m: 'Marzo', d: 'Prima visita. Guardiamo se c’è la regina e quanto miele è rimasto.', luce: 1.0, erba: [0.96, 1.04, 0.86], sat: 0.7, gelo: 0, cielo: [0.98, 1, 1.05], nebbia: 0.12 },
  { m: 'Aprile', d: 'La famiglia cresce in fretta e lo spazio finisce. Aggiungiamo telaini.', luce: 1.06, erba: [0.8, 1.14, 0.7], sat: 1.05, gelo: 0, cielo: [0.92, 1, 1.1], nebbia: 0 },
  { m: 'Maggio', d: 'Fiorisce il trifoglio. È anche il mese degli sciami: suona il telefono e si corre.', luce: 1.1, erba: [0.78, 1.18, 0.62], sat: 1.2, gelo: 0, cielo: [0.88, 1, 1.14], nebbia: 0 },
  { m: 'Giugno', d: 'Apre la lavanda. Le arnie si spostano di notte, quando le api sono tutte in casa.', luce: 1.12, erba: [0.98, 1.06, 0.78], sat: 1.15, gelo: 0, cielo: [0.92, 0.97, 1.12], nebbia: 0 },
  { m: 'Luglio', d: 'Si smiela. Chi ha adottato un’arnia può venire a girare la centrifuga.', luce: 1.16, erba: [1.2, 1.04, 0.6], sat: 1.05, gelo: 0, cielo: [0.98, 1, 1.06], nebbia: 0 },
  { m: 'Agosto', d: 'Nel bosco arriva la melata. Le api tornano la sera e il miele nei telaini è scuro.', luce: 1.08, erba: [1.32, 1.0, 0.54], sat: 0.95, gelo: 0, cielo: [1.06, 1, 0.98], nebbia: 0 },
  { m: 'Settembre', d: 'Partono i vasetti. Alle api lasciamo quello che serve per l’inverno.', luce: 1.0, erba: [1.26, 0.96, 0.56], sat: 1.0, gelo: 0, cielo: [1.08, 0.98, 0.92], nebbia: 0.1 },
  { m: 'Ottobre', d: 'Stringiamo gli ingressi, così passano le api e non i topi.', luce: 0.92, erba: [1.5, 0.82, 0.44], sat: 1.1, gelo: 0, cielo: [1.08, 0.97, 0.9], nebbia: 0.3 },
  { m: 'Novembre', d: 'Ultimi voli nelle ore calde. Poi si sta in casa.', luce: 0.8, erba: [1.2, 0.86, 0.68], sat: 0.55, gelo: 0.1, cielo: [0.98, 0.98, 1], nebbia: 0.6 },
  { m: 'Dicembre', d: 'Si ridipingono le cassette vuote. È il mese giusto per scegliere il colore della tua.', luce: 0.82, erba: [0.96, 0.9, 0.98], sat: 0.24, gelo: 0.8, cielo: [0.94, 0.97, 1.08], nebbia: 0.4 },
];
const anno = { p: 3, meta: 3, ora: -1, mio: false, preso: false, attesa: 0 }; let qM = null;
const mesi = $('#mesi'), nastro = $('.nastro'); nastro.innerHTML = ANNO.map((a) => `<span>${a.m}</span>`).join(''); let posti = [];
const misuraNastro = () => { posti = $$('span', nastro).map((s) => s.offsetLeft); };
function stagione() {
  const p = anno.p, i = clamp(Math.floor(p), 0, 11), j = Math.min(11, i + 1), f = dolce(clamp(p - i)); const A = ANNO[i], B = ANNO[j], x = (n) => lerp(A[n], B[n], f), y = (n) => A[n].map((a, k) => lerp(a, B[n][k], f));
  qM?.set('luce', x('luce')); qM?.set('sat', x('sat')); qM?.set('gelo', x('gelo')); qM?.set('nebbia', x('nebbia')); qM?.set('erba', y('erba')); qM?.set('cielo', y('cielo'));
  nastro.style.transform = `translateX(${-lerp(posti[i] || 0, posti[j] || 0, clamp(p - i))}px)`; $('.lancetta i').style.left = (p / 11) * 100 + '%';
  const k = Math.round(p); if (k !== anno.ora) { anno.ora = k; $$('span', nastro).forEach((s, n) => s.classList.toggle('ora', n === k)); $('#mese').textContent = ANNO[k].d; mesi.setAttribute('aria-valuenow', k + 1); mesi.setAttribute('aria-valuetext', ANNO[k].m); }
}
let vistoAnno = false; mentreVisibile($('#anno'), { entra: () => { vistoAnno = true; }, esce: () => { vistoAnno = false; }, margine: '-30% 0px' });
trascina(mesi, { inizio: () => { anno.mio = anno.preso = true; }, muovi: (g) => { anno.mio = true; if (g.tasto) anno.meta = clamp(Math.round(anno.meta) + Math.sign(g.dx), 0, 11); else anno.meta = clamp(anno.meta - g.dx / (innerWidth * (verticale ? 0.42 : 0.24)), -0.2, 11.2); }, fine: (g) => { anno.preso = false; anno.meta = clamp(Math.round(anno.meta - g.vx * 0.5), 0, 11); } });
ciclo((dt) => { if (!vistoAnno) return; if (!anno.mio && !ridotto) { anno.attesa += dt; if (anno.attesa > 4.2) { anno.attesa = 0; anno.meta = (Math.round(anno.meta) + 1) % 12; } } if (Math.abs(anno.p - anno.meta) < 0.0005) return; anno.p = ridotto ? anno.meta : segui(anno.p, anno.meta, anno.preso ? 14 : 3.4, dt); stagione(); });
quandoVicino($('#anno'), () => {
  qM = new Quadro($('#stagioni'), { texture: { A: `${M}apiario${alta}.webp` }, valori: { luce: 1, sat: 1, gelo: 0, nebbia: 0, erba: [1, 1, 1], cielo: [1, 1, 1] },
    frag: `void main(){ vec2 u=copri(v,Ad,vec2(.5,.6)); vec3 c=texture(A,u).rgb, b=textureLod(A,u,3.).rgb; vec3 l=lin(c); float lum=dot(l,vec3(.3,.55,.15));
      float su=smoothstep(.50,.30,u.y)*smoothstep(.30,.5,dot(b,vec3(.33)))*smoothstep(-.16,-.02,b.b-b.g+.04); float verde=smoothstep(.0,.10,c.g-c.b)*(1.-su)*smoothstep(-.10,.02,c.g-c.r+.10);
      vec3 g=l*mix(vec3(1.),erba,verde); g=mix(vec3(dot(g,vec3(.3,.55,.15))),g,mix(1.,sat,verde*.85+.15)); 
      float cima=smoothstep(.02,.32,lum+.10*(rumore(u*vec2(420.,300.))-.5)); float terra=smoothstep(.34,.72,u.y); g=mix(g, vec3(.70,.78,.92)*(.34+.95*lum+.25*cima), gelo*(1.-su)*mix(.35,.88,cima)*mix(.45,1.,terra)*smoothstep(-.02,.06,c.g-c.b+.05));
      g=mix(g,l*cielo,su*.9); g=mix(g, vec3(.62,.68,.78), nebbia*smoothstep(.62,.36,u.y)*(1.-su)*.62); g*=luce;
      g*=mix(1.,.26-.12*gelo,smoothstep(.56,.97,v.y)*${verticale ? '1.' : 'mix(1.,.35,smoothstep(.35,.75,v.x))'}); o=vec4(srgb(g),1.); }` });
  arrivata(qM); stagione();
});

/* ================= 8. La tua cassetta ================= */
const mensola = $('#mensola');
$('.aggiungi').innerHTML = MIELI.map((m) => `<button type="button" data-id="${m.id}" style="--c:${TINTA[m.id]}" aria-label="Aggiungi ${m.nome}"><i aria-hidden="true"></i>${m.nome}</button>`).join('');
const vaso = (id) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `Togli ${nomeDi(id)}`); b.innerHTML = `<img src="${M}mensola-${id}.webp" alt="" width="800" height="748">`; return b; };
function metti(id) { if (ordine.vasi.length >= 6) return false; ordine.vasi.push(id); const b = vaso(id); mensola.append(b); if (!ridotto) { gsap.from(b, { width: 0, duration: 0.9, ease: 'power3.out', clearProps: 'width' }); } riepiloga(); return true; }
const NUMERI = ['', 'uno', 'due', 'tre', 'quattro', 'cinque', 'sei'];
const elenco = (v) => (v.length < 2 ? v.join('') : v.slice(0, -1).join(', ') + ' e ' + v.at(-1));
function riepiloga() {
  const n = ordine.vasi.length, conta = MIELI.map((m) => [m, ordine.vasi.filter((x) => x === m.id).length]).filter((x) => x[1]); const nomi = conta.map(([m, k]) => `${NUMERI[k]} di ${m.nome.toLowerCase()}`);
  let t = n ? `${NUMERI[n][0].toUpperCase() + NUMERI[n].slice(1)} vasett${n === 1 ? 'o' : 'i'}: ${elenco(nomi)}.` : 'La cassetta è vuota.'; if (ordine.adottata && ordine.nome) t += ` E un’arnia ${VERNICI[vernice].nome.toLowerCase()} che si chiama ${ordine.nome}.`;
  $('#riepilogo').textContent = t; $$('.aggiungi button').forEach((b) => { b.disabled = n >= 6; });
}
mensola.append(...ordine.vasi.map(vaso)); riepiloga();
$('.aggiungi').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) metti(b.dataset.id); });
mensola.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.dataset.via) return; const i = [...mensola.children].filter((x) => !x.dataset.via).indexOf(b); ordine.vasi.splice(i, 1); b.dataset.via = 1; const poi = b.nextElementSibling || b.previousElementSibling; if (document.activeElement === b) poi?.focus({ preventScroll: true }); if (ridotto || verticale) b.remove(); else gsap.to(b, { width: 0, duration: 0.6, ease: 'power3.inOut', onComplete: () => b.remove() }); riepiloga(); });
$('#modulo').addEventListener('submit', (e) => { e.preventDefault(); const m = $('#mail'), vuota = !ordine.vasi.length && !ordine.adottata, ok = m.value.trim() && m.checkValidity(); m.setAttribute('aria-invalid', !ok); $('#esito').textContent = vuota ? 'Metti almeno un vasetto.' : ok ? 'È una prova: non abbiamo inviato né salvato niente.' : 'Controlla l’indirizzo email.'; if (!ok && !vuota) m.focus(); });

/* ================= testata ================= */
const sezioni = $$('main > section'), voci = $$('.testa nav a'), segna = goccia($('.testa nav'));
function tono() { const y = 36; let t = 'prugna', id = 'cima'; for (const s of sezioni) { const r = s.getBoundingClientRect(); if (r.top <= y && r.bottom > y) { t = s.id === 'cima' ? (st.detto === 4 ? 'luce' : 'prugna') : s.dataset.tono; id = s.id; } } html.style.setProperty('--inchiostro', t === 'luce' ? '#f4eefc' : '#2b1a3d'); return id; }
let voce = '';
function dove() { const id = tono(); const a = $('#arnia').getBoundingClientRect(); const v = id === 'cima' ? (st.detto ? 'campi' : '') : id === 'arnia' && a.bottom < innerHeight * 1.9 ? 'adotta' : id; if (v === voce) return; voce = v; let x = null; voci.forEach((l) => { const si = l.hash === '#' + v; l.toggleAttribute('aria-current', si); if (si) x = l; }); segna(x); }
let prec = scrollY; addEventListener('scroll', () => { dove(); const d = scrollY - prec; if (Math.abs(d) < 6) return; prec = scrollY; html.classList.toggle('giu', d > 0 && cima.getBoundingClientRect().bottom < innerHeight && !html.classList.contains('aperto')); }, { passive: true }); // scendendo la testata si toglie, risalendo torna
$('.testa').addEventListener('focusin', () => html.classList.remove('giu'));
const apri = $('.apri'), chiudi = () => { html.classList.remove('aperto'); apri.setAttribute('aria-expanded', false); apri.textContent = 'Menu'; };
apri.addEventListener('click', () => { const si = html.classList.toggle('aperto'); apri.setAttribute('aria-expanded', si); apri.textContent = si ? 'Chiudi' : 'Menu'; });
$('#voci').addEventListener('click', (e) => { if (e.target.closest('a')) chiudi(); }); addEventListener('keydown', (e) => { if (e.key === 'Escape' && html.classList.contains('aperto')) { chiudi(); apri.focus(); } });

/* ================= avvio ================= */
let largo = innerWidth; addEventListener('resize', () => { if (telefono && innerWidth === largo) return; largo = innerWidth; if (q.ok) Object.assign(q.passi[0], griglia(vetro)); q.set('mis', [vetro.clientWidth, vetro.clientHeight]); scrivi(); asse(); pittura(); misuraNastro(); stagione(); });
racconta(0); const pronti = document.fonts.load('100px Belleza').then(() => { scrivi(); misuraNastro(); stagione(); });
await avvia([q.pronta, pronti], { avanza: (k) => $('#attesa').style.setProperty('--k', k), tetto: 8000 });
scrivi(); legge(); dove(); if (q.ok) CAMPI.forEach((c, i) => q.texture('C' + (i + 1), `${M}${c}${alta}.webp`).then(() => { carichi[i + 1] = true; }));
