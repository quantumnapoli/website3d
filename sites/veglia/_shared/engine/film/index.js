// website3d — motore «film» (collezione Vol. 09): fotografia che si muove.
// Sequenze di fotogrammi su canvas, quadri WebGL2 per effetti fra foto allineate, scorrimento, gesti, testi.
// Non importa Three.js. Richiede GSAP + ScrollTrigger globali (Lenis facoltativo).
// Qui ci sono solo gli attrezzi: regia, impaginazione e shader sono del singolo sito.

const gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);
export { gsap, ScrollTrigger };

const mq = (q) => window.matchMedia(q);
export const ridotto = mq('(prefers-reduced-motion: reduce)').matches;
export const telefono = mq('(max-width: 760px)').matches;
export const dito = mq('(pointer: coarse)').matches;

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
/** Riporta v dall'intervallo [a,b] a 0..1 (con limite). */
export const tratto = (v, a, b) => clamp((v - a) / (b - a));
export const dolce = (t) => t * t * (3 - 2 * t);
/** Smorzamento indipendente dai fotogrammi al secondo: v = segui(v, meta, 8, dt). */
export const segui = (v, meta, forza, dt) => lerp(v, meta, 1 - Math.exp(-forza * dt));

/** Un solo ciclo per tutto il sito: fn(dt in secondi, tempo). Restituisce la funzione che lo ferma. */
export function ciclo(fn) {
  const f = (t, d) => { if (!document.hidden) fn(Math.min(d / 1000, 0.05), t); };
  gsap.ticker.add(f); return () => gsap.ticker.remove(f);
}

/* ---------- scorrimento ---------- */
let _lenis = null;
/** Scorrimento morbido (mouse); sul tocco resta quello nativo. Gestisce i link #ancora. */
export function scorri({ lerp: l = 0.11, scarto = 0 } = {}) {
  if (!ridotto && !dito && window.Lenis) {
    _lenis = new window.Lenis({ lerp: l, smoothWheel: true });
    _lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => _lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href^="#"]'); if (!a) return;
    const id = a.getAttribute('href'); const el = id.length > 1 && document.querySelector(id); if (!el) return;
    e.preventDefault(); vaiA(el, { scarto: +(a.dataset.scarto || scarto) });
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  });
  return _lenis;
}
/** Porta la pagina a un elemento o a una quota in pixel. */
export function vaiA(meta, { scarto = 0, durata = 1.4 } = {}) {
  const y = typeof meta === 'number' ? meta : meta.getBoundingClientRect().top + scrollY + scarto;
  if (_lenis) _lenis.scrollTo(y, { duration: durata }); else scrollTo({ top: y, behavior: ridotto ? 'auto' : 'smooth' });
}
export const fermaScorrimento = (si) => { if (_lenis) si ? _lenis.stop() : _lenis.start(); document.documentElement.classList.toggle('fermo', si); };

/** Avanzamento 0..1 di una sezione (di solito alta più schermi, con dentro un figlio `position: sticky`). */
export function progresso(el, fn, { inizio = 'top top', fine = 'bottom bottom' } = {}) {
  return ScrollTrigger.create({ trigger: el, start: inizio, end: fine, invalidateOnRefresh: true,
    onUpdate: (s) => fn(s.progress, s), onRefresh: (s) => fn(s.progress, s) });
}
/** entra/esce quando l'elemento è (quasi) a schermo: per accendere e spegnere video, canvas, suoni. */
export function mentreVisibile(el, { entra, esce, margine = '0px' }) {
  const o = new IntersectionObserver((v) => v.forEach((x) => (x.isIntersecting ? entra : esce)?.(x)), { rootMargin: margine });
  o.observe(el); return o;
}
/** Una volta sola, quando l'elemento si avvicina: per caricare i media sotto la piega. */
export function quandoVicino(el, fn, margine = '120% 0px') {
  const o = new IntersectionObserver((v) => { if (v.some((x) => x.isIntersecting)) { o.disconnect(); fn(); } }, { rootMargin: margine });
  o.observe(el); return o;
}

/* ---------- immagini e sequenze ---------- */
export const immagine = (src) => new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => (i.decode ? i.decode().then(() => ok(i), () => ok(i)) : ok(i)); i.onerror = no; i.src = src; });
/** Sceglie il file giusto: 'media/kv' → media/kv.webp oppure media/kv-p.webp sul telefono. */
export const foto = (nome) => `${nome}${telefono ? '-p' : ''}.webp`;

/**
 * Sequenza di fotogrammi (creata da scripts/fotogrammi.sh): scarica prima un fotogramma ogni 16, poi 8, 4, 2, 1,
 * così si muove subito; tiene decodificata solo una finestra intorno al punto attuale.
 *   const s = new Sequenza('media/monta', { canvas, adatta: 'contain', fondo: '#0a7a5c' }); await s.pronta; s.vai(0.4);
 * Senza canvas serve da texture per un Quadro (s.attuale, s.versione).
 */
export class Sequenza {
  constructor(base, { canvas = null, adatta = 'cover', fuoco = [0.5, 0.5], zoom = 1, inerzia = 0, fondo = null, subito = true, ciclica = false } = {}) {
    Object.assign(this, { base, canvas, adatta, fuoco, zoom, inerzia, fondo, ciclica });
    this.p = 0; this.meta = 0; this.versione = 0; this.attuale = null; this.blob = []; this.bmp = new Map(); this.coda = new Set(); this.n = 0; this.ultimo = -1;
    this.pronta = new Promise((ok) => { this._ok = ok; });
    if (canvas) { this.cx = canvas.getContext('2d', { alpha: !fondo }); this._ro = new ResizeObserver(() => this._misura()); this._ro.observe(canvas); }
    if (subito) this.carica();
    ciclo((dt) => this._passo(dt));
  }
  async carica() {
    if (this._avviata) return this.pronta; this._avviata = true;
    const d = await fetch(`${this.base}/dati.json`).then((r) => r.json());
    this.n = d.n; const v = telefono ? 'p' : 'g'; [this.w, this.h] = d[v];
    const ordine = [...new Set([0, d.n - 1, ...[16, 8, 4, 2, 1].flatMap((k) => Array.from({ length: Math.ceil(d.n / k) }, (_, i) => i * k))])];
    const uno = async (i) => { try { const r = await fetch(`${this.base}/${v}/${String(i).padStart(3, '0')}.webp`); this.blob[i] = await r.blob(); } catch { /* resta il vicino */ } };
    await uno(0); await this._decodifica(0); this._ok(this); this._disegna(true);
    let k = 1; await Promise.all(Array.from({ length: 6 }, async () => { while (k < ordine.length) { const i = ordine[k++]; if (i) await uno(i); this.avanzamento = k / ordine.length; } }));
    this.completa = true; return this;
  }
  /** p da 0 a 1 (oltre 1 riparte, se ciclica). */
  vai(p, secco = false) { this.meta = this.ciclica ? p : clamp(p); if (secco || !this.inerzia) this.p = this.meta; }
  _indice() { const p = this.ciclica ? ((this.p % 1) + 1) % 1 : this.p; return this.ciclica ? Math.floor(p * this.n) % this.n : Math.round(p * (this.n - 1)); }
  async _decodifica(i) {
    if (!this.blob[i] || this.bmp.has(i) || this.coda.has(i)) return; this.coda.add(i);
    try { this.bmp.set(i, await createImageBitmap(this.blob[i])); } catch { /* */ } this.coda.delete(i);
    const max = telefono ? 26 : 40;
    if (this.bmp.size > max) { const c = this._indice(); const via = [...this.bmp.keys()].sort((a, b) => this._dist(b, c) - this._dist(a, c)).slice(0, this.bmp.size - max); via.forEach((k) => { if (this.bmp.get(k) !== this.attuale) { this.bmp.get(k).close(); this.bmp.delete(k); } }); }
    this.ultimo = -1;
  }
  _dist(a, b) { const d = Math.abs(a - b); return this.ciclica ? Math.min(d, this.n - d) : d; }
  _passo(dt) {
    if (!this.n) return;
    if (this.inerzia && Math.abs(this.meta - this.p) > 1e-4) this.p = segui(this.p, this.meta, 1 / this.inerzia, dt);
    this._disegna();
  }
  _disegna(forza) {
    const i = this._indice(); if (i === this.ultimo && !forza) return;
    const verso = i >= (this._prec ?? i) ? 1 : -1; this._prec = i;
    if (this.coda.size < 4) for (const k of [0, 1, 2, 3, 4, 5, -1, -2]) { let j = i + k * verso; if (this.ciclica) j = (j + this.n) % this.n; if (j >= 0 && j < this.n) this._decodifica(j); }
    let b = this.bmp.get(i), chi = i;
    if (!b) { let m = Infinity; for (const k of this.bmp.keys()) { const d = this._dist(k, i); if (d < m) { m = d; chi = k; } } b = this.bmp.get(chi); }
    if (!b) return; if (chi === i) this.ultimo = i;
    if (b === this.attuale && !forza) return;
    this.attuale = b; this.versione++; this.cambia?.(chi / (this.n - 1));
    if (this.cx) this._stampa();
  }
  _misura() {
    const c = this.canvas, r = c.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, telefono ? 1.5 : 1.5);
    const w = Math.round(r.width * d), h = Math.round(r.height * d); if (!w || !h || (c.width === w && c.height === h)) return;
    c.width = w; c.height = h; this._stampa();
  }
  _stampa() {
    const b = this.attuale, c = this.canvas; if (!b || !c.width) return; const x = this.cx;
    const s = (this.adatta === 'cover' ? Math.max : Math.min)(c.width / b.width, c.height / b.height) * this.zoom, w = b.width * s, h = b.height * s;
    if (this.fondo) { x.fillStyle = this.fondo; x.fillRect(0, 0, c.width, c.height); } else x.clearRect(0, 0, c.width, c.height);
    x.imageSmoothingQuality = 'high'; x.drawImage(b, (c.width - w) * this.fuoco[0], (c.height - h) * this.fuoco[1], w, h);
  }
}

/* ---------- quadro WebGL2 ---------- */
const VERT = `#version 300 es
in vec2 a; out vec2 v; void main(){ v = vec2(a.x*.5+.5, .5-a.y*.5); gl_Position = vec4(a,0.,1.); }`;
/** Funzioni GLSL sempre disponibili nei frammenti di un Quadro. v: 0..1 con y verso il basso, come nel CSS. */
export const GLSL = `
vec2 copri(vec2 uv, vec2 dim, vec2 fuoco){ float rq=ris.x/ris.y, rt=dim.x/dim.y; vec2 s = rq>rt ? vec2(1.,rt/rq) : vec2(rq/rt,1.); return (uv-fuoco)*s + mix(s*.5, 1.-s*.5, fuoco) + (fuoco-.5)*s; }
vec2 copri(vec2 uv, vec2 dim){ return copri(uv, dim, vec2(.5)); }
vec2 contieni(vec2 uv, vec2 dim){ float rq=ris.x/ris.y, rt=dim.x/dim.y; vec2 s = rq<rt ? vec2(1.,rt/rq) : vec2(rq/rt,1.); return (uv-.5)*s+.5; }
/* Mette la foto dove si vuole: centro sullo schermo (0..1) e altezza in frazioni di schermo. Fuori dalla foto le coordinate escono da 0..1: leggerla con stesa(). */
vec2 colloca(vec2 uv, vec2 dim, vec2 centro, float alto){ return (uv-centro)*vec2((ris.x/ris.y)/(dim.x/dim.y),1.)/alto+.5; }
/* Legge una foto su fondo pieno e, oltre i bordi, continua il fondo senza righe né stacchi (prende la tinta dai due lati). */
vec3 stesa(sampler2D s, vec2 u, vec2 dx, vec2 dy){ vec3 c=textureGrad(s,u,dx,dy).rgb; float y=clamp(u.y,.04,.96), f=max(max(smoothstep(.022,0.,u.y),smoothstep(.985,1.,u.y)*step(1.0001,u.y)),max(smoothstep(.02,0.,u.x),smoothstep(.98,1.,u.x)));
  if(f<=0.) return c; return mix(c, mix(textureLod(s,vec2(.015,y),5.).rgb, textureLod(s,vec2(.985,y),5.).rgb, smoothstep(0.,1.,u.x)), f); }
vec3 stesa(sampler2D s, vec2 u){ return stesa(s,u,dFdx(u),dFdy(u)); }
vec3 lin(vec3 c){ return mix(c/12.92, pow((c+.055)/1.055, vec3(2.4)), step(.04045, c)); }
vec3 srgb(vec3 c){ c=max(c,0.); return mix(c*12.92, 1.055*pow(c, vec3(1./2.4))-.055, step(.0031308, c)); }
float caso(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float rumore(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(caso(i),caso(i+vec2(1,0)),f.x), mix(caso(i+vec2(0,1)),caso(i+vec2(1,1)),f.x), f.y); }
float nuvola(vec2 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*rumore(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
vec3 aLab(vec3 c){ c=lin(c); vec3 l=pow(max(mat3(.4122214708,.2119034982,.0883024619,.5363325363,.6806995451,.2817188376,.0514459929,.1073969566,.6299787005)*c,0.),vec3(1./3.)); return mat3(.2104542553,1.9779984951,.0259040371,.793617785,-2.428592205,.7827717662,-.0040720468,.4505937099,-.808675766)*l; }
vec3 daLab(vec3 L){ vec3 l=mat3(1.,1.,1.,.3963377774,-.1055613458,-.0894841775,.2158037573,-.0638541728,-1.291485548)*L; l=l*l*l; return srgb(clamp(mat3(4.0767416621,-1.2684380046,-.0041960863,-3.3077115913,2.6097574011,-.7034186147,.2309699292,-.3413193965,1.707614701)*l,0.,1.)); }
/* Ricolora una foto monocolore: 'da' è la tinta di partenza, 'a' quella nuova. Ombre e riflessi restano; ciò che non è di quella tinta resta com'è. */
vec3 ricolora(vec3 c, vec3 da, vec3 a){ vec3 x=aLab(c), d=aLab(da), t=aLab(a); float cd=max(length(d.yz),.02), cx=length(x.yz); float k=clamp(cx/cd,0.,1.3);
  float stessa=smoothstep(.55,.86, dot(x.yz,d.yz)/max(cx*cd,1e-4)); stessa=mix(1.,stessa,smoothstep(.02,.05,cx));
  float L = x.x<d.x ? t.x*pow(max(x.x/d.x,0.),mix(1.,1.15,step(d.x,t.x))) : mix(t.x,1.,(x.x-d.x)/max(1.-d.x,.02)); return mix(c, daLab(vec3(L, t.yz*k)), stessa); }
`;
/**
 * Quadro a tutto canvas con un frammento GLSL e quante texture si vuole.
 *   const q = new Quadro(canvas, { texture: { A: 'media/kv.webp', B: seq }, valori: { p: 0, m: [0, 0] }, frag: `void main(){ o = texture(A, copri(v, Ad)); }` });
 * Texture: percorso, immagine, canvas, video o Sequenza. Per ogni texture X c'è anche `uniform vec2 Xd` con le sue misure.
 * Già dichiarati: v (0..1, y in basso), o (uscita), ris (pixel), t (secondi), più tutte le funzioni di GLSL.
 * passi: [{ nome, frag, scala: .25 }] mappe in virgola mobile che si rileggono da sole (uniform sampler2D nome): scie, fluidi, onde.
 * Disegna solo se visibile e se qualcosa è cambiato; `continuo: true` per gli effetti che vivono da soli.
 */
export class Quadro {
  constructor(canvas, { frag, texture = {}, valori = {}, passi = [], continuo = false, dpr = 1.5, trasparente = false } = {}) {
    Object.assign(this, { canvas, frag, fonti: texture, valori: { ...valori }, defPassi: passi, continuo, dpr: telefono ? Math.min(dpr, 1.25) : dpr, trasparente });
    this.sporco = true; this.visibile = true; this.t = 0; this.dt = 0; this.ok = this._crea();
    if (!this.ok) { document.documentElement.classList.add('no-webgl'); canvas.style.display = 'none'; this.pronta = Promise.resolve(this); return; }
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.persa = true; });
    canvas.addEventListener('webglcontextrestored', () => { this.persa = false; this._crea(); this._carica(); });
    this._ro = new ResizeObserver(() => this._misura()); this._ro.observe(canvas);
    this._io = mentreVisibile(canvas, { entra: () => { this.visibile = true; this.sporco = true; }, esce: () => { this.visibile = false; }, margine: '10% 0px' });
    this.pronta = this._carica(); this._misura(); this._via = ciclo((dt) => this._passo(dt));
  }
  _prog(frag, extra) {
    const g = this.gl, mk = (tipo, s) => { const h = g.createShader(tipo); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) { console.error(g.getShaderInfoLog(h), '\n' + s.split('\n').map((r, i) => `${i + 1}: ${r}`).join('\n')); } return h; };
    const tipi = (n, x) => (Array.isArray(x) ? (x.length > 4 ? `uniform vec4 ${n}[${x.length / 4}];` : `uniform vec${x.length} ${n};`) : `uniform float ${n};`);
    const testa = `#version 300 es\nprecision highp float; in vec2 v; out vec4 o; uniform vec2 ris; uniform float t, dt;\n${Object.keys(this.fonti).map((n) => `uniform sampler2D ${n}; uniform vec2 ${n}d;`).join('\n')}\n${this.defPassi.map((p) => `uniform sampler2D ${p.nome}; uniform vec2 ${p.nome}d;`).join('\n')}\n${Object.entries(this.valori).map(([n, x]) => tipi(n, x)).join('\n')}\n${GLSL}\n`;
    const p = g.createProgram(); g.attachShader(p, mk(g.VERTEX_SHADER, VERT)); g.attachShader(p, mk(g.FRAGMENT_SHADER, testa + frag)); g.bindAttribLocation(p, 0, 'a'); g.linkProgram(p);
    const u = {}; const k = g.getProgramParameter(p, g.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < k; i++) { const a = g.getActiveUniform(p, i), n = a.name.replace('[0]', ''); u[n] = g.getUniformLocation(p, a.name); } return { p, u, extra };
  }
  _crea() {
    const g = this.gl = this.canvas.getContext('webgl2', { alpha: this.trasparente, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' }); if (!g) return false;
    g.getExtension('EXT_color_buffer_float'); g.getExtension('EXT_color_buffer_half_float'); g.getExtension('OES_texture_float_linear'); this.aniso = g.getExtension('EXT_texture_filter_anisotropic');
    const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    this.main = this._prog(this.frag); this.passi = this.defPassi.map((d) => ({ ...d, prog: this._prog(d.frag), A: null, B: null })); this.tex = {}; return true;
  }
  async _carica() {
    // Finché le foto non ci sono il canvas sarebbe nero: resta nascosto e si vede il colore della sezione. Le Sequenze contano solo se non c'è altro: accanto alle foto spesso partono dopo.
    const c = this.canvas, tutte = Object.entries(this.fonti).map(([n, s]) => [s, this.texture(n, s)]), di = (che) => tutte.filter(([s]) => che(s)).map(([, p]) => p), foto = di((s) => typeof s === 'string'), video = di((s) => s instanceof Sequenza);
    if (foto.length || video.length) { c.classList.add('senza-foto'); this.attende = true; (foto.length ? Promise.all(foto) : Promise.race(video)).then(() => { this.attende = false; this.sporco = true; requestAnimationFrame(() => requestAnimationFrame(() => c.classList.remove('senza-foto'))); }); }
    await Promise.all(tutte.map(([, p]) => p)); this.sporco = true; return this;
  }
  /** Cambia (o carica) una texture già dichiarata. */
  async texture(n, s) {
    const T = (this.tex[n] ??= { id: null, w: 1, h: 1, ver: -1 }); T.fonte = s;
    if (s instanceof Sequenza) { T.seq = s; await s.pronta; this.sporco = true; return; } T.seq = null;
    if (typeof s === 'string') { T.attesa = s; let i; try { i = await immagine(s); } catch { console.error('immagine mancante', s); return; } if (T.attesa !== s) return; this._su(T, i, true); } else if (s instanceof HTMLVideoElement) T.video = s; else if (s) this._su(T, s, !(s instanceof HTMLCanvasElement));
    this.sporco = true;
  }
  _su(T, i, mip) {
    const g = this.gl, w = i.naturalWidth || i.videoWidth || i.width, h = i.naturalHeight || i.videoHeight || i.height; if (!w || this.persa) return;
    const nuova = !T.id || T.w !== w || T.h !== h; if (nuova) { if (T.id) g.deleteTexture(T.id); T.id = g.createTexture(); }
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, T.id); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    if (nuova) { T.w = w; T.h = h; g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, i); [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T].forEach((k) => g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE)); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, mip ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR); if (mip && this.aniso) g.texParameterf(g.TEXTURE_2D, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4); } else g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, g.RGBA, g.UNSIGNED_BYTE, i);
    if (mip) g.generateMipmap(g.TEXTURE_2D); this.sporco = true;
  }
  /** Cambia un valore dichiarato in `valori`. */
  set(n, x) { const y = this.valori[n]; if (Array.isArray(x) ? x.every((k, i) => k === y[i]) : x === y) return; this.valori[n] = Array.isArray(x) ? [...x] : x; this.sporco = true; }
  _misura() {
    const c = this.canvas, r = c.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, this.dpr), w = Math.round(r.width * d), h = Math.round(r.height * d);
    if (!w || !h || (c.width === w && c.height === h && this._mis)) return; this._mis = true; c.width = w; c.height = h;
    const g = this.gl; this.passi.forEach((p) => { const s = p.scala || 0.25, W = Math.max(8, Math.round(p.w || w * s)), H = Math.max(8, Math.round(p.h || h * s)); [p.A, p.B].forEach((x) => { if (x) { g.deleteTexture(x.id); g.deleteFramebuffer(x.fb); } });
      const mk = () => { const id = g.createTexture(), fb = g.createFramebuffer(); g.bindTexture(g.TEXTURE_2D, id); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, W, H, 0, g.RGBA, g.HALF_FLOAT, null); [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T].forEach((k) => g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE)); [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER].forEach((k) => g.texParameteri(g.TEXTURE_2D, k, g.LINEAR)); g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, id, 0); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); return { id, fb, w: W, h: H }; }; p.A = mk(); p.B = mk(); }); g.bindFramebuffer(g.FRAMEBUFFER, null); this.sporco = true;
  }
  _usa(P, w, h) {
    const g = this.gl, u = P.u; g.useProgram(P.p); if (u.ris) g.uniform2f(u.ris, w, h); if (u.t) g.uniform1f(u.t, this.t); if (u.dt) g.uniform1f(u.dt, this.dt); let k = 0;
    const lega = (n, id, W, H) => { if (!u[n] && !u[n + 'd']) return; if (u[n]) { g.activeTexture(g.TEXTURE0 + k); g.bindTexture(g.TEXTURE_2D, id); g.uniform1i(u[n], k++); } if (u[n + 'd']) g.uniform2f(u[n + 'd'], W, H); };
    for (const n in this.fonti) { const T = this.tex[n]; lega(n, T?.id || null, T?.w || 1, T?.h || 1); } this.passi.forEach((p) => p.A && lega(p.nome, p.A.id, p.A.w, p.A.h));
    for (const n in this.valori) { const x = this.valori[n]; if (!u[n]) continue; if (!Array.isArray(x)) g.uniform1f(u[n], x); else if (x.length > 4) g.uniform4fv(u[n], x); else g[`uniform${x.length}fv`](u[n], x); }
    g.viewport(0, 0, w, h); g.drawArrays(g.TRIANGLES, 0, 3);
  }
  _passo(dt) {
    this.t += dt; this.dt = dt; if (!this.visibile || this.persa || !this.canvas.width || this.spento) return; this.prima?.(dt, this.t); if (this.attende) return; // da nascosto non si disegna: i comandi si accoderebbero e bloccherebbero la pagina
    for (const n in this.tex) { const T = this.tex[n]; if (T.seq && T.seq.attuale && T.ver !== T.seq.versione) { T.ver = T.seq.versione; this._su(T, T.seq.attuale, false); } else if (T.video && T.video.readyState > 1 && !T.video.paused) this._su(T, T.video, false); }
    if (!this.sporco && !this.continuo) return; this.sporco = false; const g = this.gl;
    for (const p of this.passi) for (let i = 0; i < (p.ripeti || 1); i++) { g.bindFramebuffer(g.FRAMEBUFFER, p.B.fb); this._usa(p.prog, p.B.w, p.B.h); [p.A, p.B] = [p.B, p.A]; }
    g.bindFramebuffer(g.FRAMEBUFFER, null); this._usa(this.main, this.canvas.width, this.canvas.height);
  }
  /** Azzera le mappe dei passi (scie, fluidi). */
  svuota(nome) { const g = this.gl; this.passi.forEach((p) => { if (nome && p.nome !== nome) return; [p.A, p.B].forEach((x) => { if (!x) return; g.bindFramebuffer(g.FRAMEBUFFER, x.fb); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); }); }); g.bindFramebuffer(g.FRAMEBUFFER, null); this.sporco = true; }
  chiudi() { this._via?.(); this._ro?.disconnect(); this._io?.disconnect(); this.gl?.getExtension('WEBGL_lose_context')?.loseContext(); }
}
/**
 * Passo pronto per le rivelazioni liquide: macchia che segue mouse o dito, si allarga, si unisce e si ritira.
 * Va in `passi`; valori da dichiarare: ago:[x,y,x0,y0] (0..1), forza:0..1, raggio:.12, durata:.985. Rosso = quantità (0..1).
 */
export const SCIA = { nome: 'scia', scala: 0.25, frag: `void main(){ vec2 px=1./sciad; float m=texture(scia,vec2(v.x,1.-v.y)).r; vec2 q=vec2(v.x,1.-v.y);
  float s=(texture(scia,q+px*vec2(1.5,0)).r+texture(scia,q-px*vec2(1.5,0)).r+texture(scia,q+px*vec2(0,1.5)).r+texture(scia,q-px*vec2(0,1.5)).r)*.25; float k=min(dt*60.,3.); m=mix(m,s,.55)*pow(durata,k)-.0012*k;
  vec2 R=vec2(ris.x/ris.y,1.); vec2 a=ago.zw*R,b=ago.xy*R,p=v*R; vec2 d=b-a; float h=clamp(dot(p-a,d)/max(dot(d,d),1e-6),0.,1.); float D=length(p-a-d*h);
  D+=(rumore(p*7.+t*.35)-.5)*raggio*.55; m=max(m, forza*smoothstep(raggio, raggio*.12, D)); o=vec4(clamp(m,0.,1.),0.,0.,1.); }` };
/** Nei frammenti: float m = macchia(v) → 0 fuori, 1 dentro, bordo netto e liquido. */
export const MACCHIA = `float macchia(vec2 uv){ float m=texture(scia,vec2(uv.x,1.-uv.y)).r; return smoothstep(.34,.40,m); } float orlo(vec2 uv){ float m=texture(scia,vec2(uv.x,1.-uv.y)).r; return smoothstep(.26,.36,m)*(1.-smoothstep(.40,.56,m)); }`;

/* ---------- gesti ---------- */
/** Trascinamento con mouse, dito e frecce. muovi({dx,dy,x,y,vx,vy}) in pixel. asse 'x' lascia libero lo scroll verticale. */
export function trascina(el, { inizio, muovi, fine, asse = 'x', passoTasti = 40 } = {}) {
  el.style.touchAction = asse === 'x' ? 'pan-y' : asse === 'y' ? 'pan-x' : 'none'; let id = null, X, Y, x0, y0, vx = 0, vy = 0, T;
  el.addEventListener('pointerdown', (e) => { if (id !== null || e.button) return; id = e.pointerId; X = x0 = e.clientX; Y = y0 = e.clientY; vx = vy = 0; T = e.timeStamp; el.setPointerCapture?.(id); el.classList.add('preso'); inizio?.({ x: X, y: Y, e }); });
  el.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const dx = e.clientX - X, dy = e.clientY - Y, dt = Math.max(1, e.timeStamp - T); T = e.timeStamp; vx = lerp(vx, dx / dt, 0.4); vy = lerp(vy, dy / dt, 0.4); X = e.clientX; Y = e.clientY; muovi?.({ dx, dy, x: X, y: Y, tx: X - x0, ty: Y - y0, vx, vy, e }); });
  const su = (e) => { if (e.pointerId !== id) return; id = null; el.classList.remove('preso'); fine?.({ vx, vy, x: X, y: Y, tx: X - x0, ty: Y - y0, e }); };
  el.addEventListener('pointerup', su); el.addEventListener('pointercancel', su); el.addEventListener('dragstart', (e) => e.preventDefault());
  el.addEventListener('keydown', (e) => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!k || (asse === 'x' && !k[0]) || (asse === 'y' && !k[1])) return; e.preventDefault(); muovi?.({ dx: k[0] * passoTasti, dy: k[1] * passoTasti, tx: 0, ty: 0, vx: 0, vy: 0, tasto: true, e }); });
}
/** Tieni premuto: mouse, dito, spazio o invio. giu() e su(). */
export function premi(el, { giu, su }) {
  let on = false; const a = (e) => { if (on || (e.button ?? 0)) return; on = true; el.classList.add('premuto'); giu?.(e); }, b = (e) => { if (!on) return; on = false; el.classList.remove('premuto'); su?.(e); };
  el.style.touchAction = 'manipulation'; el.style.webkitUserSelect = el.style.userSelect = 'none'; el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('pointerdown', (e) => { el.setPointerCapture?.(e.pointerId); a(e); }); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((k) => el.addEventListener(k, b));
  el.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) a(e); } }); el.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') b(e); }); el.addEventListener('blur', b);
}
/** Puntatore 0..1 sulla finestra, con inerzia; sul tocco segue il dito. */
export function puntatore({ forza = 7 } = {}) {
  const p = { x: 0.5, y: 0.5, sx: 0.5, sy: 0.5, attivo: false }; const m = (e) => { p.x = e.clientX / innerWidth; p.y = e.clientY / innerHeight; p.attivo = true; };
  addEventListener('pointermove', m, { passive: true }); addEventListener('pointerdown', m, { passive: true }); document.documentElement.addEventListener('mouseleave', () => { p.attivo = false; });
  ciclo((dt) => { p.sx = segui(p.sx, p.x, forza, dt); p.sy = segui(p.sy, p.y, forza, dt); }); return p;
}

/* ---------- testi e avvio ---------- */
/** Divide un testo in righe vere (secondo l'impaginazione) e le fa salire da dietro una maschera; poi rimette il testo com'era. */
export function righe(el, { ritardo = 0, passo = 0.08, durata = 1.05, ease = 'expo.out' } = {}) {
  if (ridotto) return gsap.timeline(); const html = el.innerHTML, parole = el.textContent.trim().split(/\s+/); const testo = el.textContent.trim();
  el.innerHTML = parole.map((p) => `<span class="fr-p">${p.replace(/[<&]/g, (c) => (c === '<' ? '&lt;' : '&amp;'))}</span>`).join(' ');
  const r = []; let y = null; el.querySelectorAll('.fr-p').forEach((s) => { const k = s.offsetTop; if (y === null || Math.abs(k - y) > 4) { r.push([]); y = k; } r.at(-1).push(s.textContent); });
  el.innerHTML = r.map((x) => `<span class="fr-r" aria-hidden="true"><span>${x.join(' ').replace(/[<&]/g, (c) => (c === '<' ? '&lt;' : '&amp;'))}</span></span>`).join(''); el.setAttribute('aria-label', testo); if (!/^H\d$/.test(el.tagName)) el.setAttribute('role', 'text');
  return gsap.fromTo(el.querySelectorAll('.fr-r > span'), { yPercent: 112 }, { yPercent: 0, duration: durata, ease, stagger: passo, delay: ritardo, onComplete() { el.innerHTML = html; el.removeAttribute('aria-label'); if (el.getAttribute('role') === 'text') el.removeAttribute('role'); } });
}
/** Applica `righe` a ogni elemento del selettore quando entra a schermo. */
export function righeAllEntrata(sel = '[data-righe]', opz = {}) {
  document.querySelectorAll(sel).forEach((el) => { if (ridotto) return; el.style.visibility = 'hidden'; const o = new IntersectionObserver((v) => { if (!v[0].isIntersecting) return; o.disconnect(); el.style.visibility = ''; righe(el, { ritardo: +(el.dataset.ritardo || 0), ...opz }); }, { rootMargin: '0px 0px -12% 0px' }); o.observe(el); });
}
/** Aspetta caratteri e media indispensabili (al massimo `tetto` ms), segnala l'avanzamento, poi toglie html.attesa. */
export async function avvia(attese = [], { avanza, tetto = 9000 } = {}) {
  const tutte = [document.fonts?.ready, ...attese]; let k = 0; tutte.forEach((p) => Promise.resolve(p).catch(() => {}).finally(() => avanza?.(++k / tutte.length)));
  await Promise.race([Promise.allSettled(tutte), new Promise((r) => setTimeout(r, tetto))]); document.documentElement.classList.remove('attesa'); document.documentElement.classList.add('pronta'); ScrollTrigger.refresh();
}
