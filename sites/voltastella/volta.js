// La volta: la sala fotografata a luci accese e spente, e sopra il soffitto il cielo vero disegnato in WebGL2.
// La foto è stata misurata (bordo della cupola e giunti dei pannelli): da lì vengono posizione, inclinazione e focale della camera.
// Così le stelle stanno sulla curva del soffitto, e alzare la testa è una rotazione vera della camera.
import { precessione, orizzonte, mul, per, unit } from './astro.js';

export const FOTO = { // misure in pixel della foto grande: centro ottico e focale
  larga: { w: 2200, h: 1235, cx: 1100, cy: 543, F: 1010, fy: 0.55 },
  alta: { w: 1235, h: 2200, cx: 627, cy: 1436, F: 1010, fy: 0.86 },
};
export const POSTO = { b: 0.6, h: 0.238, pitch: 0.3947 }; // poltrona: raggi dietro il centro, sotto il bordo, sguardo in su (radianti)
export const SCRITTA = { az: 1.3, a0: 0.08, a1: 1.28 }; // zona del soffitto coperta dalla scritta (radianti)

const COMUNE = `
precision highp float;
uniform vec2 ris, pp, pit; uniform float foc, salaK; uniform vec3 C, foto; uniform vec2 dim, pit0; uniform sampler2D MASC;
vec3 raggio(vec2 px){ vec2 c=vec2(px.x-pp.x, pp.y-px.y)/foc; return vec3(c.x, pit.x-c.y*pit.y, pit.y+c.y*pit.x); }
vec3 sulFoto(vec3 r){ float z=r.y*pit0.x+r.z*pit0.y, y=r.z*pit0.x-r.y*pit0.y; return vec3((foto.x+foto.z*r.x/z)/dim.x, (foto.y-foto.z*y/z)/dim.y, z); }
float soffitto(vec3 r, float alt){ float terra=smoothstep(-.0015,.0015,alt); if(salaK<=0.) return terra; vec3 u=sulFoto(r); float m=u.z<=0.||u.y<0.?1.:texture(MASC,clamp(u.xy,0.,1.)).r; return mix(terra,m,salaK); }
vec3 cupola(vec3 r){ float a=dot(r,r), b=dot(C,r), k=dot(C,C)-1.; return C+r*(-b+sqrt(max(b*b-a*k,0.)))/a; }
`;
const PROIETTA = `
uniform mat3 Q, P; 
vec3 vista(vec3 d){ vec3 p=d-C; return vec3(p.x, p.z*pit.x-p.y*pit.y, p.y*pit.x+p.z*pit.y); }
vec2 suSchermo(vec3 c){ return pp+foc*vec2(c.x,-c.y)/c.z; }
vec4 ndc(vec2 px){ return vec4(px.x/ris.x*2.-1., 1.-px.y/ris.y*2., 0., 1.); }
vec3 tinta(float b){ vec3 c=mix(vec3(.62,.76,1.),vec3(.84,.91,1.),smoothstep(-.3,0.,b)); c=mix(c,vec3(1.,.97,.92),smoothstep(0.,.5,b)); c=mix(c,vec3(1.,.84,.62),smoothstep(.5,1.05,b)); return mix(c,vec3(1.,.63,.38),smoothstep(1.05,1.75,b)); }
`;
const V = '#version 300 es\n';
const VF = V + 'in vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }';
const FF = V + COMUNE + `
out vec4 o; uniform sampler2D LUCI, BUIO, VIA, SCR; uniform float luce, viaK, detto, notte; uniform mat3 GE; uniform vec3 scr;
float caso(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
void main(){
  vec2 px=vec2(gl_FragCoord.x, ris.y-gl_FragCoord.y); vec3 r=raggio(px), p=cupola(r); float alt=asin(clamp(p.z,-1.,1.)), az=atan(p.x,p.y), q=max(alt,0.);
  vec3 u=sulFoto(r); vec2 uf=clamp(vec2(u.x, abs(u.y)),0.,1.); float m=soffitto(normalize(r)*length(r),alt);
  vec3 F=texture(LUCI,uf).rgb;
  // scritta proiettata sul soffitto: r = inchiostro a luci accese, g = luce al buio
  vec2 us=vec2(az/scr.x*.5+.5, 1.-(alt-scr.y)/(scr.z-scr.y)); vec2 ink=us.x>0.&&us.x<1.&&us.y>0.&&us.y<1.?texture(SCR,us).rg:vec2(0.);
  vec3 pl=F*mix(vec3(1.),vec3(.12,.10,.085),ink.r*.97);
  // la luce cala: prima il soffitto si fa grigio e freddo, per ultima la gola luminosa sul bordo
  float w=exp(-q*8.), tutto=smoothstep(.18,1.,luce), gola=smoothstep(.0,.62,luce);
  vec3 c=pl*mix(vec3(.60,.80,1.),vec3(1.),smoothstep(.30,.95,luce))*mix(tutto,gola*gola,w);
  // il cielo proiettato
  float buio=pow(1.-luce,1.5); vec3 cielo=mix(vec3(.046,.080,.118),vec3(.015,.032,.056),smoothstep(0.,1.15,q))+vec3(.40,.185,.055)*exp(-q*11.)*(1.-.45*notte)+vec3(.05,.03,.03)*exp(-q*3.5);
  vec3 g=GE*p; vec2 uv=vec2(.5-atan(g.y,g.x)/6.2831853,.5-asin(clamp(g.z,-1.,1.))/3.14159265); vec3 v=vec3(0.); float sf=clamp(foc/ris.y-.62,0.,1.6)*7.+.5, gi=caso(px)*6.2832; // da vicino la foto si ammorbidisce: niente quadretti
  for(int i=0;i<9;i++){ float an=gi+float(i)*2.39996, rg=sf*sqrt((float(i)+.3)/9.); v+=textureLod(VIA,uv+vec2(cos(an)/4096.,sin(an)/2048.)*rg,0.).rgb/9.; } float l=dot(v,vec3(.333)); v=mix(vec3(l),v,.72)*mix(vec3(.66,.86,1.02),vec3(1.10,.98,.84),smoothstep(.04,.40,l)); v=v*.95/(1.+v*.7); v*=.62+1.25*smoothstep(.05,.42,l);
  cielo+=v*viaK*smoothstep(0.,.35,alt+.04); c+=cielo*buio;
  c=mix(c,vec3(.98,.95,.88),ink.g*detto);
  // sala: foto a luci spente e accese; quando ci si alza in volo resta solo il bordo di ottone
  vec3 S=mix(texture(BUIO,uf).rgb, F, smoothstep(.02,1.,luce)); vec3 T=vec3(.012,.014,.019)+vec3(.30,.19,.075)*smoothstep(.0045,.0015,abs(alt+.0075)); S=mix(T,S,salaK);
  c=mix(S,c,m); c+=(caso(px+fract(luce*7.))-.5)*.011; o=vec4(c,1.);
}`;
const VS = V + COMUNE + PROIETTA + `
in vec3 e; in vec2 m; uniform float lim, piu, dpr; out vec3 k; out float a;
void main(){ vec3 d=normalize(Q*(P*e)), c=vista(d); float mag=m.x*12.75-1.5, bv=m.y*2.55-.4;
  float x=clamp((6.6-mag)/8.,0.,1.3), vis=smoothstep(lim+.7,lim-.5,mag)*smoothstep(-.002,.05,d.z);
  float s=(1.35+8.2*pow(x,2.3))*piu; gl_PointSize=max(s*3.6*dpr,2.); a=vis*clamp(.20+x*1.35,0.,1.)*mix(.55,1.,smoothstep(.0,.28,d.z)); k=tinta(bv);
  gl_Position=(c.z<.05||a<.004)?vec4(3.,3.,3.,1.):ndc(suSchermo(c)); }`;
const FS = V + COMUNE + `
in vec3 k; in float a; out vec4 o;
void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.) discard; vec2 px=vec2(gl_FragCoord.x, ris.y-gl_FragCoord.y); vec3 g=raggio(px); float m=soffitto(g,cupola(g).z);
  float n=exp(-r*r*26.), al=exp(-r*r*6.)*.16*(1.-r); o=vec4((mix(k,vec3(1.),n*.6)*n+k*al)*a*m,0.); }`;
// scie: ogni stella diventa un nastro lungo quanto la notte trascorsa
const PASSI_SCIA = 28;
const VT = V + COMUNE + PROIETTA + `
in vec3 e; in vec2 m; uniform float scia, dpr, forza; out vec3 k; out vec2 q;
vec3 dove(vec3 b, float f){ float s=scia*f, c=cos(s); s=sin(s); return Q*vec3(b.x*c-b.y*s, b.x*s+b.y*c, b.z); }
void main(){ vec3 b=normalize(P*e); float f=float(gl_VertexID/2)/${PASSI_SCIA}., lato=float(gl_VertexID%2)*2.-1.; vec3 d=dove(b,f), n=dove(b,f+.02), c=vista(d), c2=vista(n);
  float mag=m.x*12.75-1.5, x=clamp((6.6-mag)/8.,0.,1.3), w=(.85+2.5*x*x)*dpr; vec2 s=suSchermo(c), t=suSchermo(c2)-s; t=length(t)<1e-3?vec2(1.,0.):normalize(t);
  q=vec2(lato, clamp(.16+x*1.1,0.,1.)*mix(1.,.34,f)*smoothstep(-.002,.05,d.z)*forza); k=tinta(m.y*2.55-.4);
  gl_Position=c.z<.12?vec4(3.,3.,3.,1.):ndc(s+vec2(-t.y,t.x)*lato*w); }`;
const FT = V + COMUNE + `in vec3 k; in vec2 q; out vec4 o; void main(){ float b=1.-smoothstep(.25,1.,abs(q.x)); o=vec4(k*b*q.y,0.); }`;
const VL = V + COMUNE + `in vec4 p; in vec4 c; out vec4 k; out float b; void main(){ k=c; b=p.z; gl_Position=vec4(p.x/ris.x*2.-1.,1.-p.y/ris.y*2.,0.,1.); }`;
const FL = V + COMUNE + `in vec4 k; in float b; out vec4 o; void main(){ vec2 px=vec2(gl_FragCoord.x, ris.y-gl_FragCoord.y); vec3 g=raggio(px); float m=soffitto(g,cupola(g).z); o=k*(1.-smoothstep(.35,1.,abs(b)))*m; }`;
const VM = V + COMUNE + `uniform vec3 pos; void main(){ gl_Position=vec4(pos.x/ris.x*2.-1.,1.-pos.y/ris.y*2.,0.,1.); gl_PointSize=pos.z; }`;
const FM = V + COMUNE + `uniform vec3 sole; uniform float forza; out vec4 o;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){ vec2 s=(gl_PointCoord-.5)*2.; s.y=-s.y; float r=length(s)*1.9; vec2 px=vec2(gl_FragCoord.x, ris.y-gl_FragCoord.y); vec3 g=raggio(px); float m=soffitto(g,cupola(g).z)*forza;
  float disco=smoothstep(1.03,.97,r); vec3 q=vec3(s*1.9,sqrt(max(1.-r*r,0.))); float lume=smoothstep(-.04,.22,dot(q,sole)); float mare=.72+.28*smoothstep(.35,.62,n(s*4.3+3.)*.65+n(s*9.)*.35); vec3 c=vec3(1.,.965,.90)*mare*mix(.045,1.,lume);
  float alone=pow(max(1.-length(s),0.),2.5)*.16*max(sole.z*.5+.5,.1); o=vec4((c*disco+vec3(.9,.92,1.)*alone*(1.-disco))*m, disco*m); }`;
// equatoriale J2000 → coordinate della foto della Via Lattea (per righe). È la matrice galattica corretta di 3,9°:
// il panorama ESO è ruotato di tanto, misurato su Andromeda, Pleiadi, Orione, Rosetta, Magellano, Omega Centauri e Antares (scarto finale sotto mezzo grado).
const GAL = [-0.000443, -0.8915319, -0.4529577, 0.4799258, -0.3975735, 0.7820528, -0.877309, -0.2170397, 0.4280453];
const T3 = (m) => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
const immagine = (src) => new Promise((s, n) => { const i = new Image(); i.onload = () => s(i); i.onerror = n; i.src = src; });

export class Volta {
  constructor(canvas) {
    this.canvas = canvas; const g = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' }); this.ok = !!g; this.W = this.H = 0; this.dpr = 1; this.tetto = 2; if (!g) return;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.persa = true; canvas.classList.remove('vivo'); });
    canvas.addEventListener('webglcontextrestored', () => { this._crea(); this.persa = false; this.carica(this.fonti).then(() => { this.scritta && this._foto('SCR', this.scritta, true); this.quandoTorna?.(); }); });
    this._crea();
  }
  _prog(v, f) {
    const g = this.gl, p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS) && !g.isContextLost()) console.error(g.getShaderInfoLog(h)); g.attachShader(p, h); }
    g.linkProgram(p); const u = {}; for (let i = 0, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS) || 0; i < n; i++) { const a = g.getActiveUniform(p, i).name; u[a] = g.getUniformLocation(p, a); } return { p, u, a: (n) => g.getAttribLocation(p, n) };
  }
  _crea() {
    const g = this.gl; this.tex = {}; this.prog = { fondo: this._prog(VF, FF), stelle: this._prog(VS, FS), scie: this._prog(VT, FT), linee: this._prog(VL, FL), luna: this._prog(VM, FM) };
    const b = g.createBuffer(); this.vFondo = g.createVertexArray(); g.bindVertexArray(this.vFondo); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const a = this.prog.fondo.a('a'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
    this.bLinee = g.createBuffer(); this.vLinee = g.createVertexArray(); g.bindVertexArray(this.vLinee); g.bindBuffer(g.ARRAY_BUFFER, this.bLinee); const L = this.prog.linee; [['p', 0], ['c', 16]].forEach(([n, o]) => { const k = L.a(n); g.enableVertexAttribArray(k); g.vertexAttribPointer(k, 4, g.FLOAT, false, 32, o); });
    this.vVuoto = g.createVertexArray();
  }
  _punti(buf, prog, tipo, passo, div) { const g = this.gl, v = g.createVertexArray(); g.bindVertexArray(v); g.bindBuffer(g.ARRAY_BUFFER, buf); const e = prog.a('e'), m = prog.a('m'); g.enableVertexAttribArray(e); g.enableVertexAttribArray(m); if (tipo === 'bin') { g.vertexAttribPointer(e, 3, g.SHORT, true, passo, 0); g.vertexAttribPointer(m, 2, g.UNSIGNED_BYTE, true, passo, 6); } else { g.vertexAttribPointer(e, 3, g.FLOAT, false, passo, 0); g.vertexAttribPointer(m, 2, g.FLOAT, false, passo, 12); } if (div) { g.vertexAttribDivisor(e, 1); g.vertexAttribDivisor(m, 1); } return v; }
  _foto(n, i, mip, gira) {
    const g = this.gl; if (this.tex[n]) g.deleteTexture(this.tex[n]); const t = this.tex[n] = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, i);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, gira ? g.REPEAT : g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, mip ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR); if (mip) g.generateMipmap(g.TEXTURE_2D);
  }
  /** Foto della sala, maschera del soffitto, Via Lattea e catalogo: quando la promessa si risolve si può mostrare il canvas. */
  async carica(fonti) {
    this.fonti = fonti; const g = this.gl; const [l, b, m, v, s] = await Promise.all([immagine(fonti.luci), immagine(fonti.buio), immagine(fonti.maschera), immagine(fonti.via), fetch(fonti.stelle).then((r) => r.arrayBuffer())]);
    this._foto('LUCI', l, true); this._foto('BUIO', b, true); this._foto('MASC', m, false); this._foto('VIA', v, false, true); if (!this.tex.SCR) this._foto('SCR', new ImageData(2, 2), false);
    const k = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, k); g.bufferData(g.ARRAY_BUFFER, s, g.STATIC_DRAW); this.nStelle = s.byteLength / 8; this.vStelle = this._punti(k, this.prog.stelle, 'bin', 8); this.vScie = this._punti(k, this.prog.scie, 'bin', 8, true);
    this.bPianeti = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, this.bPianeti); g.bufferData(g.ARRAY_BUFFER, 20 * 8, g.DYNAMIC_DRAW); this.vPianeti = this._punti(this.bPianeti, this.prog.stelle, 'float', 20); this.nPianeti = 0; this.pronta = true; return this;
  }
  scrivi(canvas) { this.scritta = canvas; if (this.gl && !this.persa) this._foto('SCR', canvas, true); }
  /** Pianeti: [{ v: versore equatoriale della data, mag, bv }] */
  pianeti(l, d) { const Pt = T3(precessione(d)), a = new Float32Array(l.length * 5); l.forEach((x, i) => a.set([...per(Pt, x.v), (x.mag + 1.5) / 12.75, (x.bv + 0.4) / 2.55], i * 5)); this.nPianeti = l.length; const g = this.gl; g.bindBuffer(g.ARRAY_BUFFER, this.bPianeti); g.bufferData(g.ARRAY_BUFFER, a, g.DYNAMIC_DRAW); }

  misura() {
    const r = this.canvas.getBoundingClientRect(), W = Math.round(r.width), H = Math.round(r.height); if (!W || !H) return false;
    let d = Math.min(devicePixelRatio || 1, this.tetto); d = Math.min(d, Math.sqrt(5.2e6 / (W * H))); const w = Math.round(W * d), h = Math.round(H * d); if (w === this.canvas.width && h === this.canvas.height && W === this.W) return false;
    this.W = W; this.H = H; this.dpr = d; this.canvas.width = w; this.canvas.height = h; const f = this.f = W / H < 1.05 ? FOTO.alta : FOTO.larga, s = Math.max(W / (f.w - 8), H / (f.h - 10)); this.zero = { foc: f.F * s, x: (W - f.w * s) / 2 + f.cx * s, y: (H - f.h * s) * f.fy + f.cy * s, s, ox: (W - f.w * s) / 2, oy: (H - f.h * s) * f.fy }; if (this.zero.oy + (f.h - 6) * s < H) { const q = H - (f.h - 6) * s - this.zero.oy; this.zero.oy += q; this.zero.y += q; } return true;
  }
  /** Sguardo: posizione (b, h in raggi), inclinazione, focale in pixel, centro ottico sullo schermo. */
  camera({ b, h, pitch, foc, x, y, sala }) { this.cam = { C: [0, -b, -h], c: Math.cos(pitch), s: Math.sin(pitch), pitch, foc, x, y, sala }; }
  /** Cielo: tempo siderale del luogo e latitudine (gradi), giorno (per la precessione), azimut che sta davanti (radianti). */
  cielo({ d, lst, lat, giro }) {
    const H = orizzonte((lst - 280.46061837) / 360.98564736629, lat, 0), c = Math.cos(giro), s = Math.sin(giro); // (nord, est, alto) → (destra, davanti, alto)
    this.Q = mul([-s, c, 0, c, s, 0, 0, 0, 1], H); this.P = precessione(d); this.M = mul(this.Q, this.P);
  }
  /** Da versore J2000 (o già della data) alla cupola. */
  dir(v, data = false) { return per(data ? this.Q : this.M, v); }
  /** Punto dello schermo (pixel CSS) di una direzione della cupola; z negativo o piccolo = alle spalle. */
  suSchermo(d) { const k = this.cam, x = d[0] - k.C[0], y = d[1] - k.C[1], z = d[2] - k.C[2], Y = z * k.c - y * k.s, Z = y * k.c + z * k.s; return [k.x + k.foc * x / Z, k.y - k.foc * Y / Z, Z]; }

  disegna({ luce, lim, piu, via, detto = 0, scia = 0, forzaScia = 0, stelle = 1, linee = null, luna = null, notte = 0 }) {
    const g = this.gl, d = this.dpr, k = this.cam, f = this.f; if (!this.pronta || this.persa) return; g.viewport(0, 0, this.canvas.width, this.canvas.height); g.disable(g.BLEND); g.disable(g.DEPTH_TEST);
    const lega = (u, n, i) => { if (!u[n]) return; g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, this.tex[n]); g.uniform1i(u[n], i); };
    const usa = (p) => { const u = p.u; g.useProgram(p.p); g.uniform2f(u.ris, this.canvas.width, this.canvas.height); g.uniform2f(u.pp, k.x * d, k.y * d); g.uniform2f(u.pit, k.c, k.s); g.uniform1f(u.foc, k.foc * d); g.uniform1f(u.salaK, k.sala); g.uniform3f(u.C, ...k.C); g.uniform3f(u.foto, f.cx, f.cy, f.F); g.uniform2f(u.dim, f.w, f.h); g.uniform2f(u.pit0, Math.cos(POSTO.pitch), Math.sin(POSTO.pitch)); lega(u, 'MASC', 0); if (u.Q) { g.uniformMatrix3fv(u.Q, true, this.Q); g.uniformMatrix3fv(u.P, true, this.P); } if (u.dpr) g.uniform1f(u.dpr, d); return u; };
    let u = usa(this.prog.fondo); ['LUCI', 'BUIO', 'VIA', 'SCR'].forEach((n, i) => lega(u, n, i + 1)); g.uniform1f(u.luce, luce); g.uniform1f(u.viaK, via); g.uniform1f(u.detto, detto); g.uniform1f(u.notte, notte); g.uniform3f(u.scr, SCRITTA.az, SCRITTA.a0, SCRITTA.a1); g.uniformMatrix3fv(u.GE, true, mul(GAL, T3(this.M))); g.bindVertexArray(this.vFondo); g.drawArrays(g.TRIANGLES, 0, 3);
    if (luce > 0.985) return; g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE);
    if (scia > 0.004 && forzaScia > 0) { u = usa(this.prog.scie); g.uniform1f(u.scia, scia); g.uniform1f(u.forza, forzaScia); g.bindVertexArray(this.vScie); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, (PASSI_SCIA + 1) * 2, this.W < 760 ? 1500 : 2600); }
    if (stelle > 0) { u = usa(this.prog.stelle); g.uniform1f(u.lim, lim); g.uniform1f(u.piu, piu); g.bindVertexArray(this.vStelle); g.drawArrays(g.POINTS, 0, this.nStelle); if (this.nPianeti) { g.uniform1f(u.piu, piu * 1.05); g.bindVertexArray(this.vPianeti); g.drawArrays(g.POINTS, 0, this.nPianeti); } }
    g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    if (luna && luna.forza > 0) { const p = this.suSchermo(luna.d); if (p[2] > 0.1) { u = usa(this.prog.luna); g.uniform3f(u.pos, p[0] * d, p[1] * d, luna.px * 1.9 * d); g.uniform3f(u.sole, ...luna.sole); g.uniform1f(u.forza, luna.forza); g.bindVertexArray(this.vVuoto); g.drawArrays(g.POINTS, 0, 1); } }
    if (linee?.length) { usa(this.prog.linee); g.bindVertexArray(this.vLinee); g.bindBuffer(g.ARRAY_BUFFER, this.bLinee); g.bufferData(g.ARRAY_BUFFER, new Float32Array(linee), g.DYNAMIC_DRAW); g.drawArrays(g.TRIANGLES, 0, linee.length / 8); }
  }
  /** Aggiunge a `out` un segmento (pixel CSS) largo w con colore premoltiplicato. */
  segmento(out, a, b, w, [r, v, l, o]) { const d = this.dpr, dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, nx = -dy / n * w, ny = dx / n * w; const p = (q, s) => out.push((q[0] + nx * s) * d, (q[1] + ny * s) * d, s, 0, r * o, v * o, l * o, o); p(a, 1); p(a, -1); p(b, 1); p(b, 1); p(a, -1); p(b, -1); }
  /** Arco di cerchio massimo fra due direzioni della cupola (da t0 a t1), come lo si vede dal posto. */
  arco(out, A, B, t0, t1, w, col) { const n = 10; let p = null; for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n, v = unit([0, 1, 2].map((j) => A[j] * (1 - t) + B[j] * t)), q = this.suSchermo(v); if (p && q[2] > 0.1 && p[2] > 0.1) this.segmento(out, p, q, w, col); p = q; } }
}
