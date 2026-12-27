// La poltrona: una pianta della sala fatta di posti veri. Passando su un posto si vola fin li' e si guarda il palco.
// Le tre foto sono legate da un'omografia: gli stessi quattro angoli del palco restano al loro posto mentre ci si sposta.
import { Quadro, ridotto, telefono, clamp, lerp, segui, ciclo, trascina, mentreVisibile } from './_shared/engine/film/index.js';

const M = 'media/', f = (n) => `${M}${n}${telefono ? '-p' : ''}.webp`;
// angoli del palco in ogni foto: fondale in alto a sinistra e a destra, proscenio a destra e a sinistra
const ANGOLI = [
  [[0.193, 0.125], [0.845, 0.15], [1.01, 0.915], [-0.02, 0.915]],
  [[0.285, 0.015], [0.765, 0.17], [0.955, 0.69], [0.42, 0.93]],
  [[0.41, 0.345], [0.585, 0.345], [0.627, 0.587], [0.365, 0.587]],
];
/** Matrice 3x3 (per righe) che porta il quadrilatero a nel quadrilatero b. */
function omografia(a, b) {
  const A = []; for (let i = 0; i < 4; i++) { const [x, y] = a[i], [u, v] = b[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]); }
  for (let i = 0; i < 8; i++) { let p = i; for (let r = i + 1; r < 8; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r; [A[i], A[p]] = [A[p], A[i]]; for (let r = 0; r < 8; r++) if (r !== i) { const k = A[r][i] / A[i][i]; for (let c = i; c < 9; c++) A[r][c] -= k * A[i][c]; } }
  return [...A.map((r, i) => r[8] / r[i]), 1];
}
const FRAG = `
vec2 per(vec4 a, vec4 b, vec4 c, vec2 p){ vec3 q=vec3(dot(a.xyz,vec3(p,1.)),dot(b.xyz,vec3(p,1.)),dot(c.xyz,vec3(p,1.))); return q.xy/q.z; }
void main(){ vec2 u=copri(v,vec2(2200.,1235.),fuoco); u=(u-.5)/zum.x+.5+zum.yz; vec2 a=per(m[0],m[1],m[2],u), b=per(m[3],m[4],m[5],u); vec2 ax=dFdx(a),ay=dFdy(a),bx=dFdx(b),by=dFdy(b);
  /* scia del movimento verso il palco, solo in volo */
  vec3 A=vec3(0.),B=vec3(0.); float n=0.; float g=mosso>0.?caso(v*ris):0.; int N=mosso>0.?10:1; for(int i=0;i<N;i++){ float k=1.+(N>1?((float(i)+g)/10.-.5)*mosso*.1:0.); vec2 c=vec2(.5,.45); A+=textureGrad(DA,clamp(c+(a-c)*k,.001,.999),ax,ay).rgb; B+=textureGrad(VE,clamp(c+(b-c)*k,.001,.999),bx,by).rgb; n+=1.; } A/=n; B/=n;
  vec2 da=max(-a,a-1.), db=max(-b,b-1.); float fa=max(da.x,da.y), fb=max(db.x,db.y); A*=exp(-max(fa,0.)*7.); B*=exp(-max(fb,0.)*7.);
  float ia=1.-smoothstep(-.03,.0,fa), ib=1.-smoothstep(-.03,.0,fb), w=smoothstep(.36,.64,q); w=mix(w, step(ia,ib), step(.02,abs(ia-ib))*(1.-min(ia,ib))); o=vec4(mix(A,B,w)*luce,1.); }`;

/** Posti: { x, y } sulla pianta 100x88, zona, fila, posto. Il palco e' in alto. */
function posti() {
  const P = [];
  for (let r = 0; r < 9; r++) { const n = 12 + (r > 2 ? 2 : 0) + (r > 5 ? 2 : 0), R = 34 + r * 4.6; for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2, a = (k * 4.35 + Math.sign(k) * 1.6) / R; P.push({ x: 50 + Math.sin(a) * R, y: -15.5 + Math.cos(a) * R, zona: 0, fila: r + 1, posto: i + 1, l: k / (n / 2), d: r / 8 }); } }
  for (const s of [-1, 1]) for (let b = 0; b < 6; b++) for (let i = 0; i < 2; i++) P.push({ x: 50 + s * (43 + i * 4 - b * 0), y: 13 + b * 7.3, zona: 1, fila: b + 1 + (s > 0 ? 6 : 0), posto: i + 1, l: s, d: b / 5 });
  for (let r = 0; r < 3; r++) { const n = 18 + r, R = 81 + r * 4.6; for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2, a = (k * 4.4) / R; P.push({ x: 50 + Math.sin(a) * R, y: -8.5 + Math.cos(a) * R, zona: 2, fila: r + 1, posto: i + 1, l: k / (n / 2), d: r / 2 }); } }
  return P;
}
export const NOMI = ['Platea', 'Palco', 'Loggione'];

export function creaPosto(sezione, { scelto }) {
  const svg = sezione.querySelector('svg'), detto = sezione.querySelector('.qui'), zone = [...sezione.querySelectorAll('[data-zona]')], tela = sezione.querySelector('canvas'), P = posti(), NS = 'http://www.w3.org/2000/svg';
  const el = (n, a, dove = svg) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); dove.append(e); return e; };
  el('path', { d: 'M27 0H73L69 9Q50 12.5 31 9Z' }); el('text', { x: 50, y: 6.6 }).textContent = 'palco'; const cerchi = P.map((p) => el('circle', { cx: p.x.toFixed(2), cy: p.y.toFixed(2), r: 1.42 })), qua = el('circle', { class: 'qua', r: 3 });
  let io = P.findIndex((p) => !p.zona && p.fila === 5 && p.posto === 8), quadro = null, da = 0, verso = 0, q = 1, Z = [1, 0, 0], provato = false;
  const testo = (p) => (p.zona === 1 ? `Numero ${p.fila}, ${p.posto === 1 ? 'davanti' : 'dietro'}` : `Fila ${p.fila}, posto ${p.posto}`);
  function siedi(i, annuncia = true) {
    if (i < 0) return; cerchi[io].classList.remove('mio'); io = i; const p = P[i]; cerchi[i].classList.add('mio'); qua.setAttribute('cx', p.x); qua.setAttribute('cy', p.y); detto.firstElementChild.textContent = NOMI[p.zona]; detto.lastElementChild.textContent = testo(p);
    zone.forEach((b, k) => b.setAttribute('aria-pressed', k === p.zona)); if (provato) scelto(p.zona, `${NOMI[p.zona].toLowerCase()}, ${testo(p).toLowerCase()}`); sezione.querySelector('.veduta img').alt = `Il palco visto da: ${NOMI[p.zona]}, ${testo(p)}.`;
    if (!quadro?.ok) sezione.querySelector('.veduta img').srcset = f(['vista-platea', 'vista-palco', 'vista-loggione'][p.zona]);
  }
  const vicino = (x, y) => { let m = -1, d = 90; P.forEach((p, i) => { const e = (p.x - x) ** 2 + (p.y - y) ** 2; if (e < d) { d = e; m = i; } }); return m; };
  const punto = (e) => { const c = svg.getScreenCTM(); return [(e.clientX - c.e) / c.a, (e.clientY - c.f) / c.d]; };
  svg.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { provato = true; siedi(vicino(...punto(e))); } }); trascina(svg, { inizio: ({ e }) => { provato = true; siedi(vicino(...punto(e))); }, muovi: ({ e, tasto }) => { if (!tasto) siedi(vicino(...punto(e))); } });
  svg.addEventListener('keydown', (e) => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!k) return; e.preventDefault(); e.stopImmediatePropagation(); provato = true; const p = P[io]; let m = -1, d = 1e9; P.forEach((z, i) => { const dx = z.x - p.x, dy = z.y - p.y, a = dx * k[0] + dy * k[1], b = Math.abs(dx * k[1]) + Math.abs(dy * k[0]); if (a > 0.9 && a + b * 2.4 < d) { d = a + b * 2.4; m = i; } }); siedi(m); }, true);
  const CASE = [io, P.findIndex((p) => p.zona === 1 && p.fila === 2 && p.posto === 1), P.findIndex((p) => p.zona === 2 && p.fila === 1 && p.posto === 9)]; zone.forEach((b, k) => b.addEventListener('click', () => { provato = true; siedi(CASE[k]); })); siedi(io);

  return function accendi() {
    quadro = new Quadro(tela, { dpr: 1.4, frag: FRAG, texture: { V0: f('vista-platea'), V1: f('vista-palco'), V2: f('vista-loggione'), DA: document.createElement('canvas'), VE: document.createElement('canvas') }, valori: { m: Array(24).fill(0), q: 1, zum: [1, 0, 0], fuoco: [0.5, 0.5], mosso: 0, luce: 1 } });
    if (!quadro.ok) return; const foto = [0, 1, 2]; let pronta = false;
    // DA e VE puntano alle foto gia' caricate: si scambiano gli identificativi, non i pixel
    quadro.pronta.then(() => { pronta = true; quadro.sporco = true; monta(); requestAnimationFrame(() => tela.classList.add('accesa')); });
    function monta() { quadro.tex.DA = quadro.tex['V' + da]; quadro.tex.VE = quadro.tex['V' + verso]; quadro.sporco = true; }
    let attesa = 1.6, giro = 0;
    ciclo((dt) => {
      if (!pronta || !quadro.visibile) return; const p = P[io];
      if (!provato && !ridotto) { attesa -= dt; if (attesa < 0) { giro++; attesa = 2.6; if (giro > 3) provato = true; siedi(CASE[giro % 3], false); } }
      if (p.zona !== verso && q > 0.985) { da = verso; verso = p.zona; q = 0; monta(); } else if (p.zona !== verso && q < 0.5 && p.zona === da) { [da, verso] = [verso, da]; q = 1 - q; monta(); }
      q = ridotto ? 1 : Math.min(1, q + dt / 1.15); const s = q * q * (3 - 2 * q), S = q >= 1 ? 1 : s;
      const Q = ANGOLI[da].map((c, i) => { const e = ANGOLI[verso][i]; return [lerp(c[0], e[0], S), lerp(c[1], e[1], S)]; }), a = omografia(Q, ANGOLI[da]), b = omografia(Q, ANGOLI[verso]);
      const m = []; for (const h of [a, b]) for (let r = 0; r < 3; r++) m.push(h[r * 3], h[r * 3 + 1], h[r * 3 + 2], 0); quadro.set('m', m); quadro.set('q', S); quadro.set('mosso', q < 1 ? Math.sin(Math.PI * q) : 0);
      // dentro la zona: piu' avanti = piu' vicino, di lato = si guarda di sbieco
      const z = p.zona === 0 ? lerp(1.24, 1.02, p.d) : p.zona === 1 ? lerp(1.16, 1.03, p.d) : lerp(1.3, 1.08, p.d), lim = (1 - 1 / z) / 2, meta = [z, clamp((p.zona === 1 ? 0.35 : p.l * 0.9), -1, 1) * -lim, p.zona === 2 ? -lim * 0.3 : lim * 0.2]; Z = Z.map((x, i) => (ridotto ? meta[i] : segui(x, meta[i], 5, dt))); quadro.set('zum', Z.map((x) => +x.toFixed(5)));
      const verticale = tela.clientWidth / tela.clientHeight < 1.35; quadro.set('fuoco', [verticale ? lerp(...[da, verso].map((k) => [0.5, 0.62, 0.5][k]), S) : [0.5, 0.56, 0.5][verso], 0.5]);
    });
    mentreVisibile(tela, { entra: () => { quadro.sporco = true; } });
  };
}
