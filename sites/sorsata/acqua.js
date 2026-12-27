// Sorsata, l'acqua. Una sola superficie per tutto il sito: la simulazione sta qui, i quadri la disegnano.
// In orizzontale è un'equazione delle onde vera su 128 colonne (pareti che rimbalzano, pendenza che la fa sbattere);
// dentro l'acqua ogni quadro ha in più la sua increspatura a due dimensioni, calcolata sulla scheda grafica.
import { ridotto, dito, clamp, lerp, segui } from './_shared/engine/film/index.js';

export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const M = 'media/', html = document.documentElement;
export const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
/** «In piedi»: telefono e tablet verticale. */
export const inPiedi = matchMedia('(max-width:760px),(max-aspect-ratio:21/20)');

export const FONDI = { vermiglio: '#f0260f', cobalto: '#1740c9', ghiaccio: '#d3e9f7', rosa: '#ffb3c4', panna: '#f6ecdf', bosco: '#0e6b4e', prugna: '#6b1a52', bianco: '#ffffff' };
/** Le quattro tinte in vendita. `metallo`: colore del corpo nel giro; `campo`: colore pieno della scena in cui si scrive il nome. */
export const TINTE = [
  { id: 'vermiglio', nome: 'Vermiglio', aggettivo: 'vermiglia', metallo: '#ff2f16', campo: '#d8210c' },
  { id: 'cobalto', nome: 'Cobalto', aggettivo: 'cobalto', metallo: '#1f52e6', campo: '#1740c9' },
  { id: 'bosco', nome: 'Bosco', aggettivo: 'verde bosco', metallo: '#12906a', campo: '#0e6b4e' },
  { id: 'prugna', nome: 'Prugna', aggettivo: 'prugna', metallo: '#97276f', campo: '#6b1a52' },
];

/* ---------- la superficie ---------- */
export const NS = 128;
export const mare = {
  h: new Float32Array(NS), v: new Float32Array(NS), onda: new Array(NS).fill(0),
  pendenza: 0, // quanto è inclinata, in pixel da un lato all'altro
  telefono: null, // inclinazione vera, quando il telefono la dà
  scossa: 0, resto: 0, largo: innerWidth, tetto: 200,
  /** Spinge la superficie in x (0..1). f in pixel al secondo: positiva verso l'alto. */
  impulso(x, f, l = 0.045) { if (ridotto) return; for (let i = 0; i < NS; i++) { const d = (i / (NS - 1) - x) / l; if (d > -3 && d < 3) this.v[i] += f * Math.exp(-d * d); } },
  /** Sciabordio di tutta la vasca: il primo modo, più un po' di onda corta. */
  sbatti(f, corta = 0) { if (ridotto) return; for (let i = 0; i < NS; i++) { const x = i / (NS - 1); this.v[i] += f * Math.cos(Math.PI * x) + corta * Math.sin(x * 17 + f); } },
  quota(x) { const p = clamp(x) * (NS - 1), i = Math.min(NS - 2, Math.floor(p)); return lerp(this.onda[i], this.onda[i + 1], p - i); },
  /** Pendenza in quel punto (pixel su pixel), misurata su un tratto largo `l`. */
  china(x, l = 0.05) { return (this.quota(x + l) - this.quota(x - l)) / ((Math.min(1, x + l) - Math.max(0, x - l)) * this.largo); },
  passo(dt, t) {
    if (ridotto) return; const { h, v } = this, dx = this.largo / (NS - 1), C = Math.min(0.62, ((dito ? 520 : 900) / 120 / dx) ** 2), e = (this.telefono ?? 0) + this.scossa;
    this.pendenza = segui(this.pendenza, clamp(e, -this.largo * 0.42, this.largo * 0.42), 9, dt); const s = this.pendenza / (NS - 1);
    this.resto = Math.min(this.resto + dt, 0.06);
    while (this.resto > 1 / 120) {
      this.resto -= 1 / 120; const q = 1 / 120; let m = 0;
      for (let i = 0; i < NS; i++) { const a = i ? h[i - 1] : h[0] - s, b = i < NS - 1 ? h[i + 1] : h[NS - 1] + s; v[i] += ((a + b - 2 * h[i]) * C) / q; }
      let p = v[0]; for (let i = 0; i < NS; i++) { const k = v[i], n = i < NS - 1 ? v[i + 1] : k; v[i] = (k + (p + n - 2 * k) * 0.05) * 0.9925; p = k; }
      // una brezza leggera: l'acqua non è mai ferma del tutto
      for (let i = 0; i < NS; i++) { const x = i / NS; v[i] += (Math.sin(x * 7 + t * 1.3) + Math.sin(x * 13 - t * 1.9 + 2) * 0.7) * 0.42; h[i] += v[i] * q; m += h[i]; }
      m /= NS; for (let i = 0; i < NS; i++) h[i] = clamp(h[i] - m, -this.tetto * 2, this.tetto * 2);
    }
    const T = this.tetto; for (let i = 0; i < NS; i++) this.onda[i] = T * Math.tanh(h[i] / T); // le onde alte si schiacciano, non si tagliano
  },
};

/** Che cosa muove l'acqua, oltre al dito: lo scorrimento, la finestra che si sposta, il telefono che si inclina. */
let sy = scrollY, vs = 0, wx = screenX, wv = 0, verso = 1, quieta = 0; export const moto = { v: 0 };
export function agita(dt, t) {
  const y = scrollY, n = clamp((y - sy) / Math.max(dt, 0.008), -5000, 5000); sy = y; const da = n - vs; vs = segui(vs, n, 14, dt); moto.v = vs;
  if (Math.abs(n) < 30) { quieta += dt; } else { if (quieta > 0.25) verso *= -1; quieta = 0; }
  if (Math.abs(da) > 120) mare.sbatti(clamp(da * 0.016, -34, 34) * verso, clamp(da * 0.006, -14, 14));
  const x = screenX, a = (x - wx) / Math.max(dt, 0.008); wx = x; const db = a - wv; wv = segui(wv, a, 10, dt); // la finestra spostata è un secchio che si muove
  mare.scossa = clamp(vs * 0.05, -110, 110) * verso + clamp(-db * 0.12, -260, 260);
  mare.passo(dt, t);
}
/** Inclinazione del telefono: su iPhone va chiesta dopo un tocco, altrove arriva da sola. */
export const inclinabile = dito && 'DeviceOrientationEvent' in window; export const daChiedere = inclinabile && typeof DeviceOrientationEvent.requestPermission === 'function';
export async function ascoltaInclinazione() {
  if (ridotto || !inclinabile) return false; if (daChiedere) { try { if ((await DeviceOrientationEvent.requestPermission()) !== 'granted') return false; } catch { return false; } }
  addEventListener('deviceorientation', (e) => {
    if (e.gamma == null) return; const b = e.beta * Math.PI / 180, g = e.gamma * Math.PI / 180; let gx = Math.sin(g) * Math.cos(b), gy = Math.sin(b); const r = (screen.orientation?.angle || 0) * Math.PI / 180; [gx, gy] = [gx * Math.cos(r) + gy * Math.sin(r), -gx * Math.sin(r) + gy * Math.cos(r)];
    const forte = clamp((Math.hypot(gx, gy) - 0.18) / 0.3); mare.telefono = Math.tan(clamp(Math.atan2(gx, Math.max(Math.abs(gy), 0.2)), -0.75, 0.75)) * mare.largo * forte;
  }); return true;
}

/* ---------- GLSL comune ---------- */
/** Valori che ogni quadro con l'acqua dichiara. */
export const VALORI = () => ({ schermo: [innerWidth, innerHeight], onda: new Array(NS).fill(0), ago: [0.5, 0.5, 0.5, 0.5], forza: 0, tonfo: [0.5, 0.5, 0.05, 0] });
/** Increspatura: altezza (r) e velocità (g) su una griglia, tre passi a fotogramma. `ago` è il dito, `tonfo` un colpo solo. */
export const INCRESPA = { nome: 'onde', scala: 0.13, ripeti: 3, frag: `void main(){ vec2 px=1./onded, q=vec2(v.x,1.-v.y); vec4 s=texture(onde,q); float h=s.r, w=s.g, k=clamp(dt*60.,.3,1.35);
  float L=texture(onde,q+vec2(px.x,0.)).r+texture(onde,q-vec2(px.x,0.)).r+texture(onde,q+vec2(0.,px.y)).r+texture(onde,q-vec2(0.,px.y)).r-4.*h; w+=L*.2*k; w*=pow(.986,k); h=(h+w*k)*pow(.9965,k);
  vec2 p=v*schermo, a=ago.zw*schermo, b=ago.xy*schermo, e=b-a; float m=clamp(dot(p-a,e)/max(dot(e,e),1e-3),0.,1.), D=length(p-a-e*m)/26.; w-=forza*exp(-D*D)*.05*k;
  float T=length(p-tonfo.xy*schermo)/max(tonfo.z*schermo.x,1.); w-=tonfo.w*exp(-T*T)*.05*k; o=vec4(clamp(h,-2.,2.),clamp(w,-1.,1.),0.,1.); }` };
export const ACQUA = `
float alza(float x){ x=clamp(x,0.,1.)*${NS - 1}.; float i=floor(x+.5), f=x-i; int k=int(i), a=max(k-1,0), c=min(k+1,${NS - 1}); return onda[a>>2][a&3]*.5*(.5-f)*(.5-f)+onda[k>>2][k&3]*(.75-f*f)+onda[c>>2][c&3]*.5*(.5+f)*(.5+f); }
/* quota della superficie in x: L = (y, ampiezza, verso, 0) in pixel css */
float linea(vec4 L, float x){ float q=x/schermo.x; return L.x-L.y*alza(L.z>0.?q:1.-q); }
/* x,y: quanto piega la luce; z: quanto la raccoglie; w: altezza dell'increspatura */
vec4 piega(vec2 v){ vec2 e=1.6/onded, q=vec2(v.x,1.-v.y); float h=texture(onde,q).r, a=texture(onde,q-vec2(e.x,0.)).r, b=texture(onde,q+vec2(e.x,0.)).r, c=texture(onde,q+vec2(0.,e.y)).r, d=texture(onde,q-vec2(0.,e.y)).r; return vec4(b-a, d-c, (a+b+c+d)*.25-h, h); }
/* riflessi del sole sul fondo: due reti che scorrono una sull'altra */
float rete(vec2 p){ p*=.011; float a=t*.55; p+=vec2(sin(p.y*1.7+a),cos(p.x*1.4-a*.8))*.55; float x=sin(p.x*1.9+a)+sin(p.y*2.3-a*.7)+sin((p.x+p.y)*1.5+a*.5); return pow(max(0.,1.-abs(x)*.62),3.); }
/* tinta piena bagnata: resta piatta, ma si vede che è acqua */
vec3 liquido(vec3 c, vec2 p, vec4 g, float d, float quanta){ float su=exp(-max(d,0.)/190.); float l=clamp(g.z*2.4,-.5,.6)*quanta+rete(p)*su*.13*quanta; c=mix(c*(1.+min(l,0.)*.7), mix(c,vec3(1.),.8), max(l,0.)*.55); return pow(max(c,0.),vec3(1.+.32*smoothstep(60.,760.,d)*quanta)); }
/* il filo di luce sulla superficie */
float filo(float d){ return smoothstep(5.,1.2,d)*step(0.,d); }
`;

/* ---------- parole che galleggiano ---------- */
export const LETTERE = (n) => `
float lettere(vec2 p, vec2 A_){ float a=0.; for(int i=0;i<${n};i++){ if(float(i)>=parola.z) break; vec4 L=lettera[i]; vec2 d=p-L.xy; d=vec2(L.z*d.x+L.w*d.y,-L.w*d.x+L.z*d.y); vec4 C=cella[i]; vec2 h=vec2((C.z-C.x)*Ad.x,(C.w-C.y)*Ad.y)*.5/parola.x; if(abs(d.x)<h.x&&abs(d.y)<h.y) a=max(a, textureLod(A,mix(C.xy,C.zw,d/h*.5+.5),0.).r); } return a; }
`;
/**
 * Una parola fatta di lettere che stanno a galla ognuna per conto suo.
 * voci: [{ testo, vuoto: [quante lettere a sinistra, spazio in frazioni di larghezza], alta: tetto del corpo in frazioni di altezza }]
 */
export class Galla {
  constructor(voci, { peso = 900, stretta = -0.05, massimo = 9 } = {}) { Object.assign(this, { voci, peso, stretta, massimo, tela: document.createElement('canvas'), l: [], ora: -1 }); this.lettera = new Array(massimo * 4).fill(0); this.cella = new Array(massimo * 4).fill(0); this.tela.width = this.tela.height = 4; }
  misura(W, H, bordo) {
    const k = this.k = Math.min(devicePixelRatio || 1, 2), x = this.tela.getContext('2d'), F = (g) => `${this.peso} ${g}px Figtree`; const vert = inPiedi.matches; let y = 0, max = 0;
    this.righe = this.voci.map((v) => {
      x.font = F(200); const lar = [...v.testo].map((c, i) => (x.measureText(v.testo.slice(0, i + 1)).width - x.measureText(v.testo.slice(0, i)).width) / 200 + this.stretta); const somma = lar.reduce((a, b) => a + b) - this.stretta, vuoto = vert ? 0 : v.vuoto[1] * W;
      const g = Math.min((W - bordo * 2 - vuoto) / somma, H * (v.alta || 0.5)); const tot = somma * g + vuoto; let cx = (W - tot) / 2; const pad = g * 0.06, r = { g, y, celle: [], alta: g * 1.12 }; let ax = 2;
      lar.forEach((a, i) => { if (i === v.vuoto[0]) cx += vuoto; const w = (a - this.stretta) * g; r.celle.push({ c: v.testo[i], x: cx + w / 2, ax, w: w + pad * 2, pad }); ax += w + pad * 2 + 4; cx += a * g; }); max = Math.max(max, ax); y += r.alta + 4; return r;
    });
    this.tela.width = Math.ceil(max * k); this.tela.height = Math.ceil(y * k); x.fillStyle = '#000'; x.fillRect(0, 0, this.tela.width, this.tela.height); x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
    for (const r of this.righe) { x.font = F(r.g * k); for (const c of r.celle) x.fillText(c.c, (c.ax + c.pad) * k, (r.y + r.g * 0.8) * k); }
    this.ora = -1; return this.tela;
  }
  /** Prepara la parola i. dall alto: le lettere cadono una dopo l'altra. */
  scegli(i, dallAlto = false) {
    if (i === this.ora && !dallAlto) return; this.ora = i; const r = this.righe[i]; this.l = r.celle.map((c, j) => ({ ...c, y: null, vy: 0, a: 0, va: 0, dx: 0, attesa: dallAlto ? 0.12 + ((j * 5) % r.celle.length) * 0.07 : 0, cade: dallAlto }));
    this.cella.fill(0); r.celle.forEach((c, j) => { const T = this.tela, k = this.k; this.cella.splice(j * 4, 4, (c.ax * k) / T.width, (r.y * k) / T.height, ((c.ax + c.w) * k) / T.width, ((r.y + r.alta) * k) / T.height); });
  }
  /** quota(x01) → altezza della superficie in pixel; china(x01) → pendenza. impatto(x01, v) quando una lettera entra in acqua. */
  passo(dt, W, quota, china, impatto) {
    if (this.ora < 0) return; const g = this.righe[this.ora].g;
    this.l.forEach((l, i) => {
      const x = l.x / W, riposo = quota(x) - g * 0.03; if (l.y === null) { l.y = l.cade ? -g : riposo; } if (l.attesa > 0) { l.attesa -= dt; l.y = -g; } else if (ridotto) { l.y = riposo; l.a = 0; } else {
        if (l.cade && l.y < riposo - 6) { l.vy += 3400 * dt; l.y += l.vy * dt; l.a = Math.sin(i * 2.1) * 0.35 * clamp((riposo - l.y) / 500); if (l.y >= riposo - 6) { l.cade = false; impatto?.(x, l.vy); l.vy *= 0.42; } } else { l.vy += (riposo - l.y) * 90 * dt; l.vy *= Math.exp(-dt * 7.5); l.y += l.vy * dt; if (Math.abs(l.y - riposo) > g) l.y = riposo + Math.sign(l.y - riposo) * g; l.va += (Math.atan(china(x)) * 0.85 - l.a) * 70 * dt; l.va *= Math.exp(-dt * 5); l.a += l.va * dt; l.dx = segui(l.dx, clamp(china(x) * -26, -g * 0.05, g * 0.05), 3, dt); }
      }
      this.lettera.splice(i * 4, 4, l.x + l.dx, l.y, Math.cos(l.a), Math.sin(l.a));
    });
  }
}

/* ---------- testo vero riportato in una texture ---------- */
/** Ridisegna in `cx` il testo di un elemento, parola per parola, dov'è davvero. `o` è il rettangolo di riferimento. */
export function stampa(cx, el, o, k) {
  const g = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), r = document.createRange(); let n;
  while ((n = g.nextNode())) {
    const st = getComputedStyle(n.parentElement), px = parseFloat(st.fontSize); cx.font = `${st.fontWeight} ${px * k}px Figtree`; if ('letterSpacing' in cx) cx.letterSpacing = (parseFloat(st.letterSpacing) || 0) * k + 'px'; cx.textBaseline = 'alphabetic';
    for (const m of n.textContent.matchAll(/[^\s]+/g)) { r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); const b = r.getBoundingClientRect(); if (!b.width) continue; const mis = cx.measureText('H'), alto = mis.fontBoundingBoxAscent + mis.fontBoundingBoxDescent; cx.fillText(m[0], (b.left - o.left) * k, (b.top - o.top) * k + (b.height * k - alto) / 2 + mis.fontBoundingBoxAscent); }
  }
}

/** Il quadro parte invisibile e compare quando ha qualcosa da mostrare (altrimenti dipinge nero). */
/* Finché le immagini non ci sono il quadro sta fermo: disegnare un canvas invisibile non trova freno e intasa la scheda grafica. */
export const emerge = (q) => { q.spento = true; q.pronta.then(() => { q.spento = false; q.sporco = true; }); q.pronta.then(() => requestAnimationFrame(() => requestAnimationFrame(() => q.canvas.classList.add('arrivata')))); return q; };
/** Più nitido del motore sul telefono, finché il telefono ce la fa: se rallenta scende da solo. */
export function nitido(q, max = 2) {
  if (!q.ok) return q; const gradini = [Math.min(devicePixelRatio || 1, max), 1.5, 1.25, 1].filter((x, i, a) => !i || x < a[i - 1]); let g = 0, lenti = 0, n = 0; const mette = () => { q.dpr = gradini[g]; q._mis = false; q._misura(); }; mette();
  q.guarda = (dt) => { n++; if (dt > 0.03) lenti++; if (n >= 90) { if (lenti > 45 && g < gradini.length - 1) { g++; mette(); } n = lenti = 0; } }; return q;
}
