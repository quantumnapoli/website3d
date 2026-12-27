// Testadura. Il casco si toglie passando il dito, le tinte cambiano su una riga netta che segue lo scroll.
import { gsap, ScrollTrigger, ridotto, telefono, dito, clamp, lerp, tratto, dolce, segui, ciclo, scorri, vaiA, progresso, quandoVicino, mentreVisibile, Sequenza, Quadro, SCIA, trascina, avvia, foto } from './_shared/engine/film/index.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const M = 'media/', html = document.documentElement;
const stato = { vista: 0, scelta: 0, cm: 57 }; // vista = tinta a schermo, scelta = quella toccata
const TINTE = [
  { nome: 'Nero', fondo: '#bfde00', punto: '#0b0c08', casco: 'kv', volto: 'volto', inchiostro: 'nero' },
  { nome: 'Arancio', fondo: '#fe5e00', punto: '#ff6a00', casco: 'p1-casco', volto: 'p1-volto', inchiostro: 'nero' },
  { nome: 'Blu', fondo: '#0037bb', punto: '#0a45e0', casco: 'p2-casco', volto: 'p2-volto', inchiostro: 'bianco' },
  { nome: 'Rosa', fondo: '#fc77b3', punto: '#ff74b4', casco: 'p3-casco', volto: 'p3-volto', inchiostro: 'nero' },
];
scorri();

/* ---------- GLSL comune: inquadratura e bordo liquido ---------- */
// Su schermo largo la testa sta al centro, sotto il menu; in verticale sta in basso. Oltre la foto il fondo pieno continua.
const POSA = `
vec2 posa(vec2 uv, vec2 d, float largo){ float rq=ris.x/ris.y, rt=d.x/d.y; if(rt<1.) return copri(uv,d,vec2(.5,1.)); float alto=rq>1.05?.9:rq/rt/largo; return colloca(uv,d,vec2(.5,1.-alto*.5),alto); }
float campo(vec2 u){ return texture(scia, vec2(u.x,1.-u.y)).r; }
vec3 liquido(vec2 u, out float m){ vec2 e=2./sciad; float f=campo(u); vec2 g=vec2(campo(u+vec2(e.x,0.))-campo(u-vec2(e.x,0.)), campo(u+vec2(0.,e.y))-campo(u-vec2(0.,e.y)));
  m=smoothstep(.36,.385,f); float b=smoothstep(.2,.37,f)*(1.-smoothstep(.37,.62,f)); return vec3(g*b, b); }
float lucido(vec3 l){ vec3 n=normalize(vec3(-l.xy*9., .55)); return pow(max(dot(n, normalize(vec3(-.45,-.62,.64))),0.),18.)*l.z; }
`;

/** Collega una scia a mouse e dito; `idea` disegna il gesto da sola finché nessuno prova. */
function conScia(q, zona, { idea } = {}) {
  let x = 0.5, y = 0.4, px = x, py = y, dentro = 0, vita = 0, provato = false, attesa = 1.6;
  const su = (e) => { const r = zona.getBoundingClientRect(); x = (e.clientX - r.left) / r.width; y = (e.clientY - r.top) / r.height; if (!dentro) { px = x; py = y; } dentro = 1; vita = 4; if (e.isTrusted) provato = true; };
  zona.addEventListener('pointermove', su); zona.addEventListener('pointerdown', su);
  ['pointerleave', 'pointerup', 'pointercancel'].forEach((k) => zona.addEventListener(k, (e) => { if (k === 'pointerup' && e.pointerType === 'mouse') return; dentro = 0; }));
  let fase = 0;
  q.prima = (dt) => {
    let f = dentro;
    if (!provato && idea && !ridotto && html.classList.contains('pronta')) { attesa -= dt; if (attesa < 0) { fase += dt / 2.1; const p = idea(dolce(clamp(fase))); x = p[0]; y = p[1]; f = 1; vita = 4; if (fase < dt) { px = x; py = y; } if (fase >= 1) { fase = 0; attesa = 3.4; px = x; py = y; } } }
    q.set('ago', [x, y, px, py]); q.set('forza', f); px = x; py = y; vita -= dt; q.continuo = vita > 0;
  };
  return { mostra(si) { provato = true; vita = 1e9; q.set('tutto', si ? 1 : 0); } };
}

/* ---------- 1. Cima ---------- */
const cima = $('#cima'), tela = $('#volto'), scritta = document.createElement('canvas');
const verticale = innerWidth / innerHeight < 1.05, stretto = innerWidth / innerHeight < 0.62; // telefono: foto verticale
const qCima = new Quadro(tela, {
  texture: { C: foto(M + (stretto ? 'kvp' : 'kv')), V: foto(M + (stretto ? 'kvp-volto' : 'volto')), T: scritta }, passi: [SCIA],
  valori: { ago: [0.5, 0.4, 0.5, 0.4], forza: 0, raggio: verticale ? 0.075 : 0.13, durata: 0.982, veste: 0, tutto: 0, sguardo: [0, 0] },
  frag: POSA + `void main(){ float m; vec3 l=liquido(v,m); m=max(m,tutto); vec2 q=v+l.xy*.075+sguardo*.012; vec2 u=posa(q,Cd,.62);
    float onda=veste*1.5-.25-v.y+(nuvola(vec2(v.x*3.,v.y*2.-t*.2))-.5)*.16; float w=smoothstep(-.004,.004,onda); float bw=smoothstep(-.05,0.,onda)*(1.-smoothstep(0.,.05,onda))*step(veste,.999);
    vec3 casco=stesa(C,u), volto=stesa(V,u+vec2(0.,bw*.012)); vec3 c=mix(volto,casco,mix(m,1.-m,w));
    vec3 fondo=vec3(.749,.871,0.); float d=distance(aLab(c).yz,aLab(fondo).yz); float dietro=1.-smoothstep(.05,.13,d); c*=1.-texture(T,v).a*dietro;
    c+=lucido(l)*.55*smoothstep(.05,.3,distance(casco,volto)); o=vec4(c,1.); }`,
});
/** Riporta nella texture le parole che stanno dietro la testa, lette dall'impaginazione vera. */
function scrivi() {
  const r = tela.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 1.5); if (!r.width) return; scritta.width = Math.round(r.width * k); scritta.height = Math.round(r.height * k);
  const x = scritta.getContext('2d'); x.fillStyle = '#000'; x.textBaseline = 'alphabetic';
  $$('.dietro').forEach((s) => { const b = s.getBoundingClientRect(), st = getComputedStyle(s), g = parseFloat(st.fontSize) * k; x.font = `900 ${g}px "Hubot stretto"`; if ('letterSpacing' in x) x.letterSpacing = parseFloat(st.letterSpacing) * k + 'px'; const m = x.measureText(s.textContent); const alto = m.fontBoundingBoxAscent + m.fontBoundingBoxDescent; x.fillText(s.textContent, (b.left - r.left) * k, (b.top - r.top) * k + (b.height * k - alto) / 2 + m.fontBoundingBoxAscent); });
  if (qCima.ok) qCima.texture('T', scritta);
}
const sciaCima = conScia(qCima, cima, { idea: (t) => (verticale ? [lerp(0.24, 0.76, t), 0.6 + Math.sin(t * 6.3) * 0.04] : [lerp(0.38, 0.62, t), 0.44 + Math.sin(t * 6.3) * 0.05]) });
$('#togli').addEventListener('click', (e) => { const si = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', si); e.currentTarget.textContent = si ? 'Metti il casco' : 'Togli il casco'; sciaCima.mostra(si); qCima.sporco = true; });
if (!dito && !ridotto) { let sx = 0, sy = 0, mx = 0, my = 0; addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true }); ciclo((dt) => { if (!qCima.visibile) return; sx = segui(sx, mx, 5, dt); sy = segui(sy, my, 5, dt); qCima.set('sguardo', [sx, sy]); }); }

/* ---------- 2. Giro ---------- */
const giro = new Sequenza(M + 'giro', { ciclica: true, subito: false });
quandoVicino($('#giro'), () => { giro.carica(); new Quadro($('#tondo'), { texture: { S: giro }, valori: { largo: 0.5 }, frag: `void main(){ float rq=ris.x/ris.y, rt=Sd.x/Sd.y; float alto=rq>1.05?1.:rq/rt/largo; vec2 u=colloca(v,Sd,vec2(.5,rq>1.05?.53:.5),alto); o=vec4(ricolora(stesa(S,u), vec3(.722,.878,0.), vec3(.88,.9,.84)),1.); }` }); });
{ let a = 0, vel = 0.045, preso = false, vista = false, ferma = 0; const lati = $$('.lati p');
  mentreVisibile($('#giro'), { entra: () => { vista = true; }, esce: () => { vista = false; } });
  trascina($('#tondo'), { passoTasti: innerWidth / 16, inizio: () => { preso = true; }, muovi: (g) => { a -= g.dx / innerWidth * (telefono ? 1.1 : 0.8); vel = 0; ferma = 2.5; }, fine: (g) => { preso = false; vel = -g.vx * 1000 / innerWidth * 0.8; } });
  ciclo((dt) => { if (!vista) return; if (!preso) { ferma -= dt; const base = ridotto || ferma > 0 ? 0 : 0.045; vel = segui(vel, base, 2.2, dt); a += vel * dt; } giro.vai(a); const g = ((a % 1) + 1) % 1; const l = g < 0.14 || g > 0.86 ? 0 : g > 0.36 && g < 0.64 ? 2 : 1; lati.forEach((p) => p.classList.toggle('vivo', +p.dataset.lato === l)); }); }

/* ---------- 3. Città ---------- */
const citta = new Sequenza(M + 'visiera', { canvas: $('#riflesso'), subito: false, inerzia: 0.12, fondo: '#050505' });
quandoVicino($('#citta'), () => citta.carica());
progresso($('#citta'), (p) => citta.vai(p), { inizio: 'top bottom', fine: 'bottom top' });

/* ---------- 4. Visiera ---------- */
let qModi;
quandoVicino($('#visiera'), () => {
  qModi = new Quadro($('#modi'), { texture: { A: foto(M + 'kv'), B: foto(M + 'chiara'), C: foto(M + 'alzata') }, valori: { da: 0, a: 0, k: 1 },
    frag: POSA.split('float campo')[0] + `vec3 uno(float i, vec2 u, vec2 dx, vec2 dy){ if(i<.5) return stesa(A,u,dx,dy); if(i<1.5) return stesa(B,u,dx,dy); return stesa(C,u,dx,dy); }
    void main(){ vec2 u=posa(v,Ad,.5); bool su=a>1.5||da>1.5; float dir=su?(.86-u.y)/.84:(u.x-.32)/.36; if(da>1.5) dir=1.-dir; float f=k*1.24-.12-dir+(nuvola(u*vec2(16.,9.))-.5)*.14; float m=smoothstep(-.006,.006,f); float b=smoothstep(-.05,0.,f)*(1.-smoothstep(0.,.06,f))*step(k,.999)*step(.001,k);
      vec2 q=u+vec2(b*.008,b*.004); vec2 dx=dFdx(u), dy=dFdy(u); vec3 x=uno(da,q,dx,dy), y=uno(a,q,dx,dy); o=vec4(mix(x,y,m)+b*.16*smoothstep(.05,.3,distance(x,y)),1.); }` });
});
{ const b = $$('.scelta button'); let ora = 0, tw;
  const vai = (i, fuoco) => { if (i === ora) return; b.forEach((x, k) => { x.setAttribute('aria-checked', k === i); x.tabIndex = k === i ? 0 : -1; }); if (fuoco) b[i].focus(); const r = $('#visiera .riserva'); r.src = M + ['kv', 'chiara', 'alzata'][i] + '.webp'; const prima = ora; ora = i; if (!qModi?.ok) return; tw?.kill(); const s = { k: 0 }; qModi.set('da', prima); qModi.set('a', i); qModi.set('k', 0); tw = gsap.to(s, { k: 1, duration: ridotto ? 0.01 : 1.05, ease: 'power2.inOut', onUpdate: () => qModi.set('k', s.k) }); };
  b.forEach((x, i) => { x.addEventListener('click', () => vai(i)); x.addEventListener('keydown', (e) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); vai((i + d + 3) % 3, true); } }); }); }

/* ---------- 5. Dentro ---------- */
let qTaglio, pTaglio = 0;
quandoVicino($('#dentro'), () => {
  qTaglio = new Quadro($('#taglio'), { texture: { A: foto(M + 'lato'), B: foto(M + 'sezione') }, valori: { p: pTaglio },
    frag: `void main(){ float rq=ris.x/ris.y, rt=Ad.x/Ad.y; vec2 u=colloca(v,Ad,rq>1.05?vec2(.47,.53):vec2(.5,.45),rq>1.05?1.06:rq/rt/.52); float x=mix(.76,.24,p); float s=u.x-x+(u.y-.5)*.12; float m=smoothstep(-.0008,.0008,s); vec3 a=stesa(A,u),b=stesa(B,u); vec3 c=mix(a,b,m); float riga=1.-smoothstep(.0008,.0022,abs(s)); riga*=step(.001,p)*step(p,.999); c=mix(c,vec3(.97,.98,.92),riga); o=vec4(c,1.); }` });
});
{ const li = $$('.strati li'), scena = $('#dentro .scena'), svg = $('.fili'), vie = $$('.fili path'), punti = $$('.fili circle');
  const ANCORE = [[0.717, 0.365], [0.699, 0.43], [0.676, 0.505], [0.622, 0.6]]; // guscio, schiuma, spugna, tessuto: posizione nella foto della sezione
  const fili = () => { const W = scena.clientWidth, H = scena.clientHeight, rq = W / H, rt = 2200 / 1235; if (rq <= 1.05) { svg.style.display = 'none'; return; } svg.style.display = ''; svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    li.forEach((l, i) => { const x = (0.47 + (ANCORE[i][0] - 0.5) * 1.06 * rt / rq) * W, y = (0.53 + (ANCORE[i][1] - 0.5) * 1.06) * H, r = l.firstElementChild.getBoundingClientRect(), o = scena.getBoundingClientRect(), X = r.left - o.left - 12, Y = r.top - o.top + r.height / 2 - (l.classList.contains('vivo') ? 0 : 12); vie[i].setAttribute('d', `M${X} ${Y}L${x} ${y}`); punti[i].setAttribute('cx', x); punti[i].setAttribute('cy', y); }); };
  new ResizeObserver(fili).observe(scena); document.fonts?.ready.then(fili);
  progresso($('#dentro'), (p) => { pTaglio = dolce(tratto(p, 0.04, 0.42)); qTaglio?.set('p', pTaglio); li.forEach((x, i) => { const si = p > 0.4 + i * 0.12; x.classList.toggle('vivo', si); vie[i].parentNode.classList.toggle('vivo', si); }); }); }

/* ---------- 6. Colori ---------- */
const N = TINTE.length, strati = $$('.tinta');
/** Una riga di pallini: frecce per spostarsi, tocco per scegliere. */
function tavolozza(el, quando) {
  const b = TINTE.map((t, i) => {
    const x = document.createElement('button'); x.type = 'button'; x.setAttribute('role', 'radio'); x.setAttribute('aria-label', t.nome); x.style.setProperty('--c', t.punto); x.innerHTML = '<i></i>'; el.append(x);
    x.addEventListener('click', () => quando(i));
    x.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); const k = (i + d + N) % N; quando(k); b[k].focus({ preventScroll: true }); } });
    return x;
  });
  const segna = (k) => b.forEach((x, i) => { x.setAttribute('aria-checked', i === k); x.tabIndex = i === k ? 0 : -1; }); segna(0); return segna;
}
let qTeste, riga = 0; const sezColori = $('#colori');
const segnaVista = tavolozza($('#colori .tavolozza'), (i) => { stato.scelta = i; aggiorna(); const r = sezColori.getBoundingClientRect(); vaiA(r.top + scrollY + (r.height - innerHeight) * (i / (N - 1)), { durata: 1.2 }); });
const segnaScelta = tavolozza($('#modulo .tavolozza'), (i) => { stato.scelta = i; aggiorna(); });
quandoVicino(sezColori, () => {
  const T = {}; TINTE.forEach((t, i) => { T['K' + i] = foto(M + t.casco); T['V' + i] = foto(M + t.volto); });
  const scegli = (n) => `vec3 ${n}(int i, vec2 u, vec2 dx, vec2 dy){ ${TINTE.map((_, i) => `if(i==${i}) return stesa(${n}${i},u,dx,dy);`).join(' ')} return vec3(0.); }`;
  qTeste = new Quadro($('#teste'), { texture: T, passi: [SCIA], valori: { ago: [0.5, 0.4, 0.5, 0.4], forza: 0, raggio: telefono ? 0.075 : 0.13, durata: 0.982, riga, tutto: 0 },
    frag: POSA + scegli('K') + scegli('V') + `void main(){ float m; vec3 l=liquido(v,m); vec2 u=posa(v+l.xy*.075,K0d,.5), dx=dFdx(posa(v,K0d,.5)), dy=dFdy(posa(v,K0d,.5)); float g=floor(riga), f=riga-g; int i=int(g)+(v.y>1.-f?1:0); vec3 x=K(i,u,dx,dy), y=V(i,u,dx,dy), c=mix(x,y,m); c+=lucido(l)*.5*smoothstep(.05,.3,distance(x,y)); o=vec4(c,1.); }` });
  qTeste.set('riga', riga); conScia(qTeste, $('#colori .scena'), { idea: (t) => (verticale ? [lerp(0.24, 0.76, t), 0.64 + Math.sin(t * 6.3) * 0.03] : [lerp(0.38, 0.62, t), 0.45 + Math.sin(t * 6.3) * 0.05]) });
});
const PIANO = 0.42; // quota di ogni passo in cui la tinta resta ferma
progresso(sezColori, (p) => {
  const g = p * (N - 1) * 0.9999, i = Math.floor(g), f = dolce(tratto(g - i, PIANO / 2, 1 - PIANO / 2)); riga = Math.min(i + f, N - 1 - 1e-4); if (i + f >= N - 1) riga = N - 1; qTeste?.set('riga', riga);
  strati.forEach((s, k) => { const alto = clamp(1 - (riga - (k - 1))) * 100, basso = clamp(riga - k) * 100; s.style.clipPath = `inset(${k ? alto : 0}% 0 ${basso}% 0)`; s.style.visibility = (k && alto >= 100) || basso >= 100 ? 'hidden' : 'visible'; });
  const t = Math.round(riga); if (t !== stato.vista) { stato.vista = t; segnaVista(t); }
});

/* ---------- 8. Taglia ---------- */
const metro = $('#metro'), nastro = $('#metro canvas'), lettera = $('#lettera'), LETTERE = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const tagliaDi = (cm) => LETTERE[clamp(Math.floor((Math.round(cm) - 53) / 2), 0, 5)]; let cm = 57, meta = 57;
function disegnaNastro() {
  const r = nastro.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2), x = nastro.getContext('2d'); if (!r.width) return; if (nastro.width !== Math.round(r.width * k)) { nastro.width = Math.round(r.width * k); nastro.height = Math.round(r.height * k); }
  x.setTransform(k, 0, 0, k, 0, 0); const w = r.width, h = r.height, u = Math.max(74, w / 13); x.fillStyle = '#f6f7ef'; x.fillRect(0, 0, w, h); x.fillStyle = '#0b0c08';
  for (let c = Math.floor((cm - w / 2 / u) * 10) - 1; c <= (cm + w / 2 / u) * 10 + 1; c++) { const px = w / 2 + (c / 10 - cm) * u, i = c % 10 === 0, m = c % 5 === 0; x.fillRect(px - (i ? 1 : 0.5), 0, i ? 2 : 1, h * (i ? 0.34 : m ? 0.24 : 0.14)); if (i) { x.font = `600 ${Math.min(h * 0.36, u * 0.42)}px Hubot`; x.textAlign = 'center'; x.fillText(c / 10, px, h * 0.8); } }
}
function leggiMetro() { const v = Math.round(clamp(cm, 53, 64)), t = tagliaDi(v); if (lettera.textContent !== t) { lettera.textContent = t; misuraLettera(); if (!ridotto) gsap.fromTo(lettera, { yPercent: 9 }, { yPercent: 0, duration: 0.5, ease: 'expo.out' }); } $('#cm').textContent = `${v}\u00a0cm`; metro.setAttribute('aria-valuenow', v); metro.setAttribute('aria-valuetext', `${v} centimetri, taglia ${t}`); if (stato.cm !== v) { stato.cm = v; aggiorna(); } }
/** La lettera riempie lo spazio che c'è, qualunque taglia sia. */
function misuraLettera() { const x = document.createElement('canvas').getContext('2d'); x.font = '900 100px "Hubot stretto"'; const r = lettera.getBoundingClientRect(), w = x.measureText(lettera.textContent).width / 100 - 0.03 * lettera.textContent.length; lettera.style.fontSize = Math.min(r.height / 0.735, (r.width * (telefono ? 0.9 : 0.8)) / w) + 'px'; }
new ResizeObserver(misuraLettera).observe(lettera);
{ let preso = false, vista = false; const u = () => Math.max(74, nastro.clientWidth / 13);
  mentreVisibile(metro, { entra: () => { vista = true; disegnaNastro(); }, esce: () => { vista = false; } });
  trascina(metro, { passoTasti: 1, inizio: () => { preso = true; }, muovi: (g) => { if (g.tasto) { meta = clamp(Math.round(meta) + g.dx, 53, 64); return; } meta = clamp(cm - g.dx / u(), 52.4, 64.6); cm = meta; }, fine: (g) => { preso = false; meta = clamp(Math.round(cm - g.vx * 130 / u()), 53, 64); } });
  metro.addEventListener('keydown', (e) => { if (e.key === 'Home') { meta = 53; e.preventDefault(); } if (e.key === 'End') { meta = 64; e.preventDefault(); } });
  ciclo((dt) => { if (!vista) return; if (!preso && Math.abs(cm - meta) > 0.001) cm = segui(cm, meta, 9, dt); disegnaNastro(); leggiMetro(); }); }

/* ---------- 10. Avviso ---------- */
function aggiorna() {
  const t = TINTE[stato.scelta]; segnaScelta(stato.scelta);
  $('#riepilogo').textContent = `${t.nome}, taglia ${tagliaDi(stato.cm)}.`; $('#scelto').src = foto(M + t.casco); const a = $('#avviso'); a.style.setProperty('--fondo', t.fondo); a.dataset.tono = t.inchiostro; if (html.classList.contains('pronta')) tono();
}
$('#modulo').addEventListener('submit', (e) => { e.preventDefault(); const m = $('#mail'), ok = m.value.trim() && m.checkValidity(); m.setAttribute('aria-invalid', !ok); $('#esito').textContent = ok ? 'È una prova: non abbiamo inviato né salvato niente.' : 'Controlla l’indirizzo email.'; if (!ok) m.focus(); });

/* ---------- testata: il colore segue ciò che ha sotto ---------- */
const zone = [...$$('main > section:not(#colori)'), ...strati];
function tono() { const y = 36; let t = 'nero'; for (const z of zone) { const r = z.getBoundingClientRect(); if (z.classList.contains('tinta')) { if (z.style.visibility === 'hidden') continue; const i = +z.dataset.tinta, alto = clamp(1 - (riga - (i - 1))) * (i ? 1 : 0), basso = 1 - clamp(riga - i); if (y >= r.top + r.height * alto && y < r.top + r.height * basso) t = z.dataset.tono; } else if (r.top <= y && r.bottom > y) t = z.dataset.tono; } html.style.setProperty('--inchiostro', t === 'bianco' ? '#f6f7ef' : '#0b0c08'); }
addEventListener('scroll', tono, { passive: true });
{ const v = $$('.testa nav a'); const o = new IntersectionObserver((x) => x.forEach((e) => { if (e.isIntersecting) v.forEach((a) => a.toggleAttribute('aria-current', a.hash === '#' + e.target.id)); }), { rootMargin: '-45% 0px -45% 0px' }); $$('main > section').forEach((s) => o.observe(s)); }
const apri = $('.apri'), chiudi = () => { html.classList.remove('aperto'); apri.setAttribute('aria-expanded', false); apri.textContent = 'Menu'; };
apri.addEventListener('click', () => { const si = html.classList.toggle('aperto'); apri.setAttribute('aria-expanded', si); apri.textContent = si ? 'Chiudi' : 'Menu'; });
$('#voci').addEventListener('click', (e) => { if (e.target.closest('a')) chiudi(); }); addEventListener('keydown', (e) => { if (e.key === 'Escape') chiudi(); });

/* ---------- avvio ---------- */
let largo = innerWidth; addEventListener('resize', () => { if (telefono && innerWidth === largo) return; largo = innerWidth; scrivi(); });
await avvia([qCima.pronta, document.fonts.load('900 100px "Hubot stretto"').then(scrivi)], { avanza: (k) => $('#attesa').style.setProperty('--k', k) });
tono(); aggiorna();
const s = { v: ridotto ? 1 : 0 }; qCima.set('veste', s.v); if (!ridotto) { const via = ciclo(() => { qCima.sporco = true; }); gsap.to(s, { v: 1, duration: 1.7, delay: 0.55, ease: 'power2.inOut', onUpdate: () => qCima.set('veste', s.v), onComplete: via }); }

/* la testata si toglie mentre si scende e torna appena si risale: così non passa mai sopra i testi */
{ let ieri = scrollY; const testa = document.querySelector('.testa'); addEventListener('scroll', () => { const d = scrollY - ieri; if (Math.abs(d) < 4) return; ieri = scrollY; testa.classList.toggle('via', d > 0 && scrollY > innerHeight * 0.5 && !document.documentElement.classList.contains('aperto')); }, { passive: true }); }
