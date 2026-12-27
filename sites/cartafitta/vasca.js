// La vasca per marmorizzare. Non è un fluido generico: è la matematica della carta marmorizzata.
// Ogni gesto è un'operazione che conserva l'area (una goccia spinge via le altre, un dente trascina l'inchiostro e lo fa tornare ai lati).
// Le operazioni restano in un elenco: per sapere il colore di un punto si risale il tempo dall'ultima alla prima. Così i bordi sono sempre
// netti, si può annullare, cambiare inchiostri a disegno fatto e stampare più grande dello schermo.
// Coordinate della vasca: y da -.5 a .5 verso il basso, x in proporzione, centro in mezzo.

const MAX = 1900, VELO = 220; // operazioni tenute in memoria (la tabella ne porta 2048); ogni VELO operazioni lo schermo riparte da una copia fina
const AMPIO = 0.055;           // quanto davanti e dietro arriva la spinta di un dente

const VERT = `#version 300 es
in vec2 a; out vec2 v; void main(){ v=vec2(a.x*.5+.5,.5-a.y*.5); gl_Position=vec4(a,0.,1.); }`;

// Risale le operazioni da `fino` (esclusa) a `da`. Esce con i pesi dei quattro inchiostri: tutto a zero vuol dire acqua.
const RISALI = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray;
uniform sampler2D O, B; uniform int da, fino, giri; uniform vec4 vista, sotto; uniform vec2 dim; uniform float occhio; out vec4 o;
vec2 scarto(vec2 q, vec4 A, vec4 D){ float l=length(D.xy); if(l<1e-6) return vec2(0.); vec2 m=D.xy/l, t=vec2(-m.y,m.x), d=q-A.yz; float x=dot(d,m), y=dot(d,t);
  if(abs(x)>${(AMPIO * 2.7).toFixed(4)}) return vec2(0.); float g=exp(-x*x*${(1 / AMPIO ** 2).toFixed(2)}), a=A.w, f, F, W, dW, n=1.;
  if(D.w>0.){ if(abs(y)>D.z+D.w) return vec2(0.); float s=D.w, yy=y-s*round(y/s), e=exp(-abs(yy)/a), k=2.*a/s*(1.-exp(-.5*s/a)); f=e-k; F=sign(yy)*a*(1.-e)-k*yy; n=1./(1.-k);
    float b=clamp((abs(y)-D.z+s*.5)/s,0.,1.); W=1.-b*b*(3.-2.*b); dW=-6.*b*(1.-b)/s*sign(y); }
  else { float e=exp(-abs(y)/a); f=e; F=sign(y)*a*(1.-e); W=exp(-y*y*70.); dW=-140.*y*W; }
  return (m*(f*W+F*dW)*g + t*(F*W*2.*x*${(1 / AMPIO ** 2).toFixed(2)}*g))*l*n; }
vec4 colore(vec2 q){ for(int i=fino-1;i>=da;i--){ ivec2 c=ivec2((i&255)*2,i>>8); vec4 A=texelFetch(O,c,0);
    if(A.x>=0.){ vec2 d=q-A.yz; float D=dot(d,d), R=A.w*A.w; if(D<R){ int k=int(A.x); if(k>3||sqrt(D)>A.w-occhio) return vec4(0.); return vec4(k==0,k==1,k==2,k==3); } q=A.yz+d*sqrt(max(0.,1.-R/D)); }
    else q-=scarto(q,A,texelFetch(O,c+ivec2(1,0),0)); }
  vec2 u=(q-sotto.xy)/sotto.zw; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) return vec4(0.); return textureLod(B,u,0.); }
void main(){ vec4 s=vec4(0.); for(int k=0;k<giri;k++){ vec2 j=giri==1?vec2(.5):giri==4?vec2[4](vec2(.375,.125),vec2(.875,.375),vec2(.125,.625),vec2(.625,.875))[k]:vec2(fract(float(k)*.7548777+.5),fract(float(k)*.5698403+.5));
    s+=colore(vista.xy+(floor(gl_FragCoord.xy)+j)/dim*vista.zw); } o=s/float(giri); }`;

// Dai pesi ai colori: acqua, pellicola d'inchiostro, onde, luce della finestra, foglio che si appoggia.
const FINALE = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D W; uniform vec3 T[10]; uniform vec4 onde[6]; uniform float asp, t, foglio, piatto, cambio, morbido; uniform vec2 ris;
float caso(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float rumore(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(caso(i),caso(i+vec2(1,0)),f.x),mix(caso(i+vec2(0,1)),caso(i+vec2(1,1)),f.x),f.y); }
float nuvola(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*rumore(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
void main(){ vec2 q=(v-.5)*vec2(asp,1.), g=vec2(0.);
  if(piatto<.5){ for(int i=0;i<6;i++){ vec4 O=onde[i]; if(O.w<=0.) continue; vec2 d=q-O.xy; float r=length(d)+1e-4, k=r-O.z*.36; g+=d/r*sin(k*95.)*exp(-k*k*420.)*exp(-O.z*2.3)*O.w; }
    g+=(vec2(rumore(q*5.+vec2(t*.22,0.)),rumore(q*5.+vec2(7.,t*.19)))-.5)*.16; }
  vec2 k=v+g*.007/vec2(asp,1.); vec4 w=texture(W,k); if(morbido>0.){ vec2 e=morbido/vec2(textureSize(W,0)); w=w*.32+(texture(W,k+e)+texture(W,k-e)+texture(W,k+vec2(e.x,-e.y))+texture(W,k+vec2(-e.x,e.y)))*.17; } float pieno=clamp(dot(w,vec4(1.)),0.,1.);
  // il cambio d'inchiostri passa su una riga netta, da sinistra a destra
  int p=v.x+(rumore(v.yy*9.)-.5)*.03<cambio?5:0; vec3 acqua=T[p], c=acqua*(1.-pieno)+T[p+1]*w.x+T[p+2]*w.y+T[p+3]*w.z+T[p+4]*w.w;
  float f=nuvola(q*4.+3.)-.47; c*=1.+f*.16*pieno; c+=(rumore(v*ris*.7)-.5)*.014;
  if(piatto<.5){ c*=1.+(1.-pieno)*(nuvola(q*3.-t*.02)-.5)*.10;
    // due vetri di finestra riflessi, storti e mossi dalle onde
    vec2 r=mat2(.93,.36,-.36,.93)*(q-vec2(asp*.27,-.27))+g*.05; float b=.012+.02*rumore(q*6.); float fin=0.; for(int i=0;i<2;i++){ vec2 h=abs(r-vec2(float(i)*.155-.078,0.))-vec2(.066,.15); fin+=smoothstep(b,-b,max(h.x,h.y)); }
    c+=(vec3(1.)-c)*fin*.13; c+=max(0.,dot(g,vec2(-.5,-.7)))*.22;
    float l=smoothstep(.05,0.,v.x*asp)*.20+smoothstep(.03,0.,v.y)*.14; c*=1.-l; }
  if(foglio>0.){ float s=dot(v-vec2(0.,1.),normalize(vec2(1.,-.62)))+ (rumore(v*vec2(3.,4.))-.5)*.02, riga=foglio*1.42-.06; vec3 carta=vec3(.952,.945,.932)*(1.+(nuvola(v*ris*.09)-.5)*.05);
    float bagnato=smoothstep(.0,.34,riga-s); carta=mix(carta*.9, mix(carta, c, .13), bagnato); if(s<riga) c=carta; else c*=1.-.5*exp(-(s-riga)*26.); }
  o=vec4(c,1.); }`;
const COPIA = `#version 300 es
precision highp float; uniform sampler2D W; uniform vec2 dim; out vec4 o; void main(){ o=texture(W,gl_FragCoord.xy/dim); }`;

const esa = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

export class Vasca {
  constructor(canvas, { palette, densita = 1.5 } = {}) {
    this.canvas = canvas; this.densita = densita; this.ops = []; this.storia = []; this.dati = new Float32Array(512 * 8 * 4); this.asp = 1; this.t = 0; this.cambio = 1; this.pal = [palette, palette];
    this.copia = { fino: 0, giri: 0 }; this.lavoro = null; this.eventi = []; this.passate = []; this.onde = []; this.prossimo = 0; this.foglio = 0; this.fermo = 0; this.passo_ = 26e6; this.media = 16; this.scala = 1; this.sporco = true; this.attiva = false; this.agio = 0;
    const g = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); this.ok = !!g; if (!g) return;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.persa = true; }); canvas.addEventListener('webglcontextrestored', () => { this.persa = false; this._crea(); this._misura(true); });
    this._crea(); this._ro = new ResizeObserver(() => this._misura()); this._ro.observe(canvas); this._misura();
  }
  _crea() {
    const g = this.gl, mk = (k, s) => { const h = g.createShader(k); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) console.error(g.getShaderInfoLog(h)); return h; };
    const pr = (f) => { const p = g.createProgram(); g.attachShader(p, mk(g.VERTEX_SHADER, VERT)); g.attachShader(p, mk(g.FRAGMENT_SHADER, f)); g.bindAttribLocation(p, 0, 'a'); g.linkProgram(p); const u = {}; for (let i = 0; i < g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i++) { const n = g.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = g.getUniformLocation(p, n); } return { p, u }; };
    this.risali = pr(RISALI); this.finale = pr(FINALE); this.duplica = pr(COPIA);
    const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    this.O = g.createTexture(); g.bindTexture(g.TEXTURE_2D, this.O); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA32F, 512, 8, 0, g.RGBA, g.FLOAT, null); [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER].forEach((k) => g.texParameteri(g.TEXTURE_2D, k, g.NEAREST));
    this._vuota();
  }
  _vuota() { this._getta(this.base); this.base = this._tela(1, 1); this.base.vista = [-9, -9, 0.001, 0.001]; this._scopri(); }
  _scopri() { this._getta(this.velo?.tela); this.velo = { tela: null, fino: 0 }; } // il velo serve solo allo schermo: la stampa grande rifà tutto da capo
  _tela(w, h) {
    const g = this.gl, id = g.createTexture(), fb = g.createFramebuffer(); g.bindTexture(g.TEXTURE_2D, id); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null);
    [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T].forEach((k) => g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE)); [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER].forEach((k) => g.texParameteri(g.TEXTURE_2D, k, g.LINEAR));
    g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, id, 0); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.bindFramebuffer(g.FRAMEBUFFER, null); return { id, fb, w, h };
  }
  _getta(T) { if (T) { this.gl.deleteTexture(T.id); this.gl.deleteFramebuffer(T.fb); } }
  _misura(forza) {
    if (!this.gl || this.persa) return; const r = this.canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, this.densita), w = Math.round(r.width * d), h = Math.round(r.height * d); if (!w || !h || (!forza && w === this.w && h === this.h)) return;
    this.w = w; this.h = h; this.asp = w / h; this.canvas.width = w; this.canvas.height = h; [this.S0, this.S1, this.V].forEach((x) => this._getta(x));
    this.S0 = this._tela(w, h); this.S1 = this._tela(w, h); this.V = this._tela(Math.round(w * this.scala), Math.round(h * this.scala)); this.copia = { fino: 0, giri: 0, vuota: true }; this.lavoro = null; this.sporco = true; this._scopri();
  }
  get vista() { return [-this.asp / 2, -0.5, this.asp, 1]; }

  /* ---------- operazioni ---------- */
  goccia(x, y, r, c = this.prossimo++ % 4, durata = 0.85) { if (this.calma) durata = 0.01; this.ops.push({ g: 1, x, y, r, c, nasce: this.t, durata }); this._onda(x, y, Math.min(1, r * 9)); this.fermo = 0; }
  dente(x, y, dx, dy, { largo = 0, passo = 0, punta = 0.02 } = {}) { this.ops.push({ x, y, dx, dy, largo, passo, punta }); this.fermo = 0; }
  _onda(x, y, f) { if (this.calma) return; this.onde.unshift([x, y, 0, f]); this.onde.length = Math.min(6, this.onde.length); }
  segna() { this.storia.push(this.ops.length); }
  annulla() { this.ferma(); let n = this.storia.pop(); while (n !== undefined && n >= this.ops.length) n = this.storia.pop(); if (n === undefined) return false; this.ops.length = n; if (this.velo.fino > n) this._scopri(); if (this.copia.fino > n) { this.copia.vuota = true; this.copia.fino = 0; } this.lavoro = null; this.sporco = true; return true; }
  svuota() { this.ferma(); this.ops.length = 0; this.storia.length = 0; this.prossimo = 0; this._vuota(); this.copia = { fino: 0, giri: 0, vuota: true }; this.lavoro = null; this.sporco = true; }
  ferma() { this.eventi.length = 0; this.passate.length = 0; }
  /** Porta subito in fondo il disegno in corso: chi appoggia il foglio a metà pettinata lo riceve intero. */
  compi() {
    for (let k = 0; this.occupata && k < 600; k++) { const e = this.eventi.sort((a, b) => a.a - b.a).shift(); if (e) e.fn(); else this._avanza(this.passate[0], 99); }
    for (const o of this.ops) if (o.g && this.t - o.nasce < o.durata) o.nasce = this.t - o.durata; this.onde.length = 0;
  }
  get occupata() { return this.eventi.length + this.passate.length > 0; }
  inchiostri(p) { this.pal = [this.pal[1], p]; this.cambio = 0; }

  /* ---------- gesti già pronti ---------- */
  dopo(s, fn) { this.eventi.push({ a: this.t + s, fn }); }
  /** Una passata: il pettine segue una linea fn(u) → [x, y], u da 0 a 1, a velocità costante. */
  passata(fn, opz, lungo = 1.4, velocita = 1.7) { this.passate.push({ fn, opz, lungo, velocita, u: 0, p: null }); }
  pioggia(n = 46, durata = 1.5, grande = 0.105) {
    const a = this.asp / 2, punti = []; // sparsi ma non ammucchiati
    for (let i = 0; i < n; i++) { let m = null, md = -1; for (let k = 0; k < 9; k++) { const p = [(Math.random() * 2 - 1) * (a + 0.04), (Math.random() - 0.5) * 1.08]; let d = 9; for (const q of punti) d = Math.min(d, Math.hypot(p[0] - q[0], p[1] - q[1])); if (d > md) { md = d; m = p; } } punti.push(m); }
    punti.forEach((p, i) => { const k = i / n; this.dopo(k * durata, () => this.goccia(p[0], p[1], grande * (1.12 - k * 0.62) * (0.8 + Math.random() * 0.45))); });
    for (let i = 0; i < n * 0.5; i++) this.dopo(durata + 0.1 + i * 0.012, () => this.goccia((Math.random() * 2 - 1) * a, Math.random() - 0.5, 0.006 + Math.random() * 0.016, undefined, 0.5));
    return durata + 0.4;
  }
  disegno(nome) {
    this.svuota(); const a = this.asp / 2, su = 0.62, lato = a + 0.12, V = (x, da, z) => (u) => [x, da + (z - da) * u];
    const T = this.pioggia(nome === 'ciottoli' ? 74 : 62, nome === 'ciottoli' ? 2 : 1.4, nome === 'ciottoli' ? 0.12 : 0.14);
    if (nome === 'ciottoli') return;
    this.dopo(T, () => { // andata e ritorno, a denti larghi e sfalsati
      const l = { largo: lato, passo: 0.17, punta: 0.036 }; this.passata(V(0, -su, su), l, 1.24, 2.1); this.passata(V(0.085, su, -su), l, 1.24, 2.1);
      this.passata((u) => [lato - 2 * lato * u, 0.01], { largo: 0.6, passo: nome === 'pavone' ? 0.052 : 0.062, punta: 0.012 }, 2 * lato, 1.9);
      if (nome === 'pavone') { const o = { largo: 0.62, passo: 0.2, punta: 0.03 }; this.passata((u) => [-lato + 2 * lato * u, 0.05 * Math.sin(u * lato * 26)], o, 2 * lato * 1.3, 1.9); }
    });
  }

  /* ---------- ciclo ---------- */
  _raggio(o) { const k = Math.min(1, (this.t - o.nasce) / o.durata); return o.r * (k >= 1 ? 1 : 1 - Math.pow(1 - k, 3.2)); }
  _carica() {
    const D = this.dati, N = this.ops.length; for (let i = this.copia.vuota || this.lavoro ? 0 : this.copia.fino; i < N; i++) { const o = this.ops[i], k = i * 8; if (o.g) { D[k] = o.c; D[k + 1] = o.x; D[k + 2] = o.y; D[k + 3] = this._raggio(o); } else { D[k] = -1; D[k + 1] = o.x; D[k + 2] = o.y; D[k + 3] = o.punta; D[k + 4] = o.dx; D[k + 5] = o.dy; D[k + 6] = o.largo; D[k + 7] = o.passo; } }
    const g = this.gl; g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.O); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, 512, 8, g.RGBA, g.FLOAT, D);
  }
  _risali(dest, sotto, da, fino, giri, vista, y0, righe) {
    const g = this.gl, { p, u } = this.risali; g.useProgram(p); g.bindFramebuffer(g.FRAMEBUFFER, dest.fb); g.viewport(0, 0, dest.w, dest.h); g.enable(g.SCISSOR_TEST); g.scissor(0, y0, dest.w, righe);
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.O); g.uniform1i(u.O, 0); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, sotto.id); g.uniform1i(u.B, 1); g.uniform1i(u.da, da); g.uniform1i(u.fino, fino); g.uniform1i(u.giri, giri);
    g.uniform4fv(u.vista, vista); g.uniform4fv(u.sotto, sotto.vista); g.uniform2f(u.dim, dest.w, dest.h); g.uniform1f(u.occhio, 0.0021); g.drawArrays(g.TRIANGLES, 0, 3); g.disable(g.SCISSOR_TEST);
  }
  _pronte() { let i = 0; const N = this.ops.length; for (i = Math.min(this.copia.fino, N); i < N; i++) { const o = this.ops[i]; if (o.g && this.t - o.nasce < o.durata) break; } return i; }
  passo(dt) {
    if (!this.ok || this.persa || !this.w) return; this.t += dt; this.media += (dt * 1000 - this.media) * 0.08; this.fermo += dt; this.agio = this.media < 18.5 ? this.agio + dt : this.media > 23 ? -6 : this.agio; // se il computer ce la fa, quattro campioni anche in movimento
    for (let i = 0; i < this.eventi.length;) { if (this.eventi[i].a <= this.t) this.eventi.splice(i, 1)[0].fn(); else i++; }
    const P = this.passate[0]; if (P) this._avanza(P, dt);
    if (this.cambio < 1) this.cambio = Math.min(1, this.cambio + dt * 1.5); this.onde.forEach((o) => { o[2] += dt; }); if (this.onde.length && this.onde.at(-1)[2] > 2.6) this.onde.pop();
    if (this.ops.length > MAX && !this.copia.vuota) this._appoggia();
    // copia esatta del disegno, a strisce: non blocca mai il gesto
    const S = this._pronte(), N = this.ops.length; if (N || this.lavoro) this._carica();
    if (!this.lavoro) {
      if (this.copia.vuota || S > this.copia.fino) this.lavoro = { dest: this.S1, fino: S, giri: this.agio > 1 || S - this.velo.fino > VELO * 1.6 ? 4 : 1, y: 0, vista: this.vista };
      else if (this.copia.giri < 4 && this.fermo > 0.22 && S === N && !this.occupata) this.lavoro = { dest: this.S1, fino: S, giri: 4, y: 0, vista: this.vista };
      else if (this.coda) { this.lavoro = this.coda; this.coda = null; }
    }
    const L = this.lavoro; if (L) {
      if (!L.stampa && L.giri > 1 && S > L.fino && this.agio <= 1) this.lavoro = null; else {
        if (this.media > 30) this.passo_ = Math.max(4e6, this.passo_ * 0.9); else if (this.media < 19) this.passo_ = Math.min(5e8, this.passo_ * 1.12);
        const righe = Math.max(4, Math.min(L.dest.h - L.y, Math.floor(this.passo_ / (L.dest.w * L.giri * (L.fino - (L.stampa ? 0 : this.velo.fino) + 6))))); this._risali(L.dest, L.stampa ? this.base : this.velo.tela || this.base, L.stampa ? 0 : this.velo.fino, L.fino, L.giri, L.vista, L.y, righe); L.y += righe;
        if (L.y >= L.dest.h) { this.lavoro = null; if (L.stampa) L.stampa(L); else { [this.S0, this.S1] = [this.S1, this.S0]; this.copia = { fino: L.fino, giri: L.giri }; this.sporco = true; if (L.giri > 1 && L.fino - this.velo.fino > VELO) { const v = this._copia(); this._scopri(); this.velo = { tela: v, fino: L.fino }; } } }
      }
    }
    if (this.scala < 1 && this.agio > 3) { this.scala = 1; this._getta(this.V); this.V = this._tela(this.w, this.h); }
    if (!this.attiva && !this.forza) return; const M = this.ops.length, F = this.copia.vuota ? 0 : this.copia.fino; let W = this.S0, fine = this.copia.giri > 1;
    if (M > F || this.copia.vuota) { // le ultime mosse si ricalcolano a ogni fotogramma sopra la copia
      if (this.media > 42 && M - F > 14 && this.scala > 0.5) { this.scala = 0.5; this._getta(this.V); this.V = this._tela(this.w >> 1, this.h >> 1); }
      fine = this.agio > 1 && M - F <= 9; this.S0.vista = this.vista; this._risali(this.V, this.copia.vuota ? this.velo.tela || this.base : this.S0, this.copia.vuota ? this.velo.fino : F, M, fine ? 4 : 1, this.vista, 0, this.V.h); W = this.V;
    }
    this.fine = fine; this._finale(W, false);
  }
  _copia() { const g = this.gl, b = this._tela(this.w, this.h), { p, u } = this.duplica; g.useProgram(p); g.bindFramebuffer(g.FRAMEBUFFER, b.fb); g.viewport(0, 0, b.w, b.h); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.S0.id); g.uniform1i(u.W, 0); g.uniform2f(u.dim, b.w, b.h); g.drawArrays(g.TRIANGLES, 0, 3); b.vista = this.vista; return b; }
  /** Tabella piena: il disegno fin qui diventa il fondo e l'elenco riparte. */
  _appoggia() { const n = this.copia.fino, b = this._copia(); this._vuota(); this._getta(this.base); this.base = b; this.ops.splice(0, n); this.storia = this.storia.filter((k) => k >= n).map((k) => k - n); this.copia.fino = 0; this.lavoro = null; }
  _avanza(P, dt) {
    if (P.u === 0 && !P.p) { P.p = P.fn(0); this._onda(P.p[0], P.p[1], 0.5); } let resta = P.velocita * dt; const passo = 0.017;
    while (resta > 0 && P.u < 1) { const q = Math.min(1, P.u + Math.min(passo, resta) / P.lungo), n = P.fn(q); this.dente((P.p[0] + n[0]) / 2, (P.p[1] + n[1]) / 2, n[0] - P.p[0], n[1] - P.p[1], P.opz); P.dir = [n[0] - P.p[0], n[1] - P.p[1]]; P.p = n; P.u = q; resta -= passo; }
    this.mostra?.(P); if (P.u >= 1) { this.passate.shift(); if (!this.passate.length) this.mostra?.(null); }
  }
  _finale(W, piatto, w = this.w, h = this.h, fb = null) {
    const g = this.gl, { p, u } = this.finale; g.useProgram(p); g.bindFramebuffer(g.FRAMEBUFFER, fb); g.viewport(0, 0, w, h); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, W.id); g.uniform1i(u.W, 0);
    const c = [...this.pal[0], ...this.pal[1]].flatMap(esa); g.uniform3fv(u.T, c); const O = new Float32Array(24); this.onde.forEach((x, i) => O.set(x, i * 4)); g.uniform4fv(u.onde, O); g.uniform1f(u.asp, this.asp); g.uniform1f(u.morbido, (piatto ? this.copia.giri > 1 : this.fine) ? 0 : 0.62); g.uniform1f(u.t, this.calma ? 0 : this.t); g.uniform1f(u.foglio, piatto ? 0 : this.foglio); g.uniform1f(u.piatto, piatto ? 1 : 0); g.uniform1f(u.cambio, piatto ? 1 : this.cambio * 1.06 - 0.03 + (this.cambio >= 1 ? 1 : 0)); g.uniform2f(u.ris, w, h); g.drawArrays(g.TRIANGLES, 0, 3);
  }
  /** Copia del disegno com'è adesso, senza acqua né riflessi, dentro un canvas 2D (per la copertina e per il rovescio del foglio). */
  istantanea(tela) {
    if (!this.ok || this.persa || !this.w) return false; this._carica(); const N = this.ops.length, F = this.copia.vuota ? 0 : this.copia.fino; let W = this.S0;
    if (N > F || this.copia.vuota) { this.S0.vista = this.vista; this._risali(this.S1, this.copia.vuota ? this.velo.tela || this.base : this.S0, this.copia.vuota ? this.velo.fino : F, N, 1, this.vista, 0, this.h); this.lavoro = null; W = this.S1; }
    this._finale(W, true); tela.width = this.w; tela.height = this.h; tela.getContext('2d').drawImage(this.canvas, 0, 0); this.sporco = true; return true;
  }
  /** Stampa grande, ricalcolata punto per punto: promessa di un canvas 2D. vista: [x, y, larghezza, altezza] nelle coordinate della vasca. */
  stampa(w, h, vista = this.vista) {
    return new Promise((ok) => { const dest = this._tela(w, h); this.coda = { dest, vista, fino: this.ops.length, giri: 4, y: 0, stampa: () => { const g = this.gl, R = this._tela(w, h); const a = this.asp; this._finale(dest, true, w, h, R.fb); this.asp = a; const px = new Uint8Array(w * h * 4); g.bindFramebuffer(g.FRAMEBUFFER, R.fb); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px);
      const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), im = x.createImageData(w, h); for (let y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); x.putImageData(im, 0, 0); this._getta(dest); this._getta(R); ok(c); } }; });
  }
}
