// La scena del disco di rame: il video della sabbia, poi lo stesso disco dal vivo con i granelli veri.
// La macchina da presa parte dall'inquadratura del video (misurata sulla foto) e sale fin sopra il disco.
import { clamp, telefono } from './_shared/engine/film/index.js';

/* ---------- granelli: ognuno salta dove il rame vibra e si ferma dove sta fermo ---------- */
export class Sabbia {
  constructor(lastra, quanti) {
    const n = this.n = quanti; this.L = lastra; this.p = new Float32Array(n * 4); this.v = new Float32Array(n * 3); this.mossi = 1;
    for (let i = 0; i < n; i++) this.p[i * 4 + 3] = Math.random();
    // Si parte dal disegno con cui finisce il video: due cerchi e quattro diametri.
    for (let i = 0; i < n; i++) { const k = Math.random() * 15.0, g = () => (Math.random() + Math.random() + Math.random() - 1.5) * 0.019; let x, y;
      if (k < 7.2) { const r = k < 2.58 ? 0.41 : 0.735, a = Math.random() * 6.2832; x = Math.cos(a) * r; y = Math.sin(a) * r; } else { const a = (Math.floor(Math.random() * 4) * Math.PI) / 4, r = Math.random() * 1.94 - 0.97; x = Math.cos(a) * r; y = Math.sin(a) * r; }
      this.p[i * 4] = x + g(); this.p[i * 4 + 1] = y + g(); }
  }
  passo(dt, forza) {
    const { p, v, n, L } = this, N = L.N, A = L.A, gx = L.gx, gy = L.gy, g = 9; let mossi = 0;
    for (let i = 0; i < n; i++) {
      const a = i * 4, b = i * 3;
      if (p[a + 2] > 0 || v[b + 2] > 0) { // in volo
        v[b + 2] -= g * dt; p[a] += v[b] * dt; p[a + 1] += v[b + 1] * dt; p[a + 2] += v[b + 2] * dt; mossi++;
        if (p[a + 2] <= 0) { p[a + 2] = 0; v[b + 2] = 0; const r = Math.hypot(p[a], p[a + 1]); if (r > 0.982) { const k = (0.982 - Math.random() * 0.03) / r; p[a] *= k; p[a + 1] *= k; } }
        continue;
      }
      if (forza < 0.02) continue;
      const k = Math.min(N - 1, ((p[a + 1] + 1.02) / 2.04 * N) | 0) * N + Math.min(N - 1, ((p[a] + 1.02) / 2.04 * N) | 0), s = p[a + 3], w = Math.min(A[k], 1.25) * forza;
      if (w < 0.045 + s * 0.05 || Math.random() < 0.35) continue;
      const vz = (0.3 + Math.random() * 0.75) * Math.sqrt(w), T = (2 * vz) / g, d = Math.random() * 6.2832, h = (0.07 * w * Math.random()) / T, q = (0.034 * Math.min(1, w * 2.2) * (0.4 + Math.random())) / T;
      v[b] = Math.cos(d) * h - gx[k] * q; v[b + 1] = Math.sin(d) * h - gy[k] * q; v[b + 2] = vz; p[a + 2] = 1e-5; mossi++;
    }
    this.mossi = mossi; return mossi;
  }
}

const VQ = `#version 300 es
in vec2 a; out vec2 v; void main(){ v=vec2(a.x*.5+.5,.5-a.y*.5); gl_Position=vec4(a,0.,1.); }`;
const FQ = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D V, D, W; uniform vec2 ris; uniform vec4 foto, cam; uniform float s, vivo, forza, fase, sale;
float dado(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
vec3 fondo(vec2 p){ vec3 su=mix(mix(vec3(0.,.275,.18),vec3(0.,.4,.274),smoothstep(0.,.5,p.x)),vec3(0.,.39,.272),smoothstep(.5,1.,p.x)), giu=mix(vec3(0.,.226,.135),vec3(0.,.31,.206),p.x); vec3 a=mix(su,giu,smoothstep(.1,1.,p.y));
  vec2 q=(p-vec2(.5,.44))*vec2(max(ris.x/ris.y,.7),1.); vec3 b=mix(vec3(0.,.48,.352),vec3(0.,.345,.25),smoothstep(.15,1.05,length(q))); return mix(a,b,sale); }
vec2 piano(vec2 q){ float Y=q.y/(cam.z*cos(cam.w)+s*q.y); return vec2(q.x*(1.-s*Y)/cam.z, Y); }
void main(){
  vec2 p=v*ris; vec3 c=fondo(v);
  vec2 u=(p-foto.xy)/vec2(foto.z*foto.w,foto.z)+.5; vec2 k=smoothstep(vec2(0.),vec2(.03,.045),u)*smoothstep(vec2(0.),vec2(.03,.045),1.-u);
  vec3 film=mix(c,texture(V,clamp(u,0.,1.)).rgb,k.x*k.y);
  vec2 q=p-cam.xy; float sp=sin(cam.w); vec2 P=piano(q); float r=length(P), aa=fwidth(r);
  float alt=.032*cam.z*sp; vec2 P2=piano(q-vec2(0.,alt)); float r2=length(P2);
  vec2 P3=piano(q-vec2(-.012*cam.z,.02*cam.z+alt*1.4)); float om=max(length(P3)-1.,0.); vec3 L=c*(1.-.55*exp(-om*11.)-.18*exp(-om*3.2));
  float an=atan(P2.y,P2.x); vec3 bordo=mix(vec3(.24,.085,.045),vec3(.93,.6,.4),pow(max(cos(an-.75),0.),7.)*.9+.12*max(cos(an-2.6),0.));
  L=mix(L,bordo,(1.-smoothstep(1.-aa,1.+aa,r2))*step(.004,sp));
  vec2 w=P/2.04+.5; vec2 e=vec2(.012,0.), f=vec2(cos(fase),sin(fase)); float h0=dot(texture(W,w).rg,f), hx=dot(texture(W,w+e.xy).rg,f)-h0, hy=dot(texture(W,w+e.yx).rg,f)-h0;
  vec3 rame=texture(D,P*.4972+.5).rgb; rame*=1.+forza*clamp(-(hx+hy)*.55,-.2,.26);
  L=mix(L,rame,1.-smoothstep(1.-aa,1.+aa*.4,r));
  c=mix(film,L,vivo); o=vec4(c+(dado(gl_FragCoord.xy)-.5)/255.,1.);
}`;
const VG = `#version 300 es
in vec4 a; uniform vec2 ris; uniform vec4 cam; uniform float s, grana, ombra; out float g; out float al;
void main(){ float cp=cos(cam.w), sp=sin(cam.w), k=1./(1.-s*a.y); vec2 q=ombra>.5 ? vec2(a.x+.0045+a.z*.5,(a.y+.0055+a.z*.55)*cp) : vec2(a.x,a.y*cp-a.z*sp*1.1); q=cam.xy+q*cam.z*k;
  float d=grana*cam.z*k*(.62+.8*a.w)*(ombra>.5?1.25+a.z*3.:1.+a.z*.9); gl_PointSize=max(d,1.6); g=a.w; al=min(d/1.6,1.)*(ombra>.5?.42/(1.+a.z*22.):1.); gl_Position=vec4(q.x/ris.x*2.-1.,1.-q.y/ris.y*2.,0.,1.); }`;
const FG = `#version 300 es
precision highp float; in float g; in float al; out vec4 o; uniform float ombra, vivo;
void main(){ vec2 p=gl_PointCoord*2.-1.; float t=g*40.; p=mat2(cos(t),-sin(t),sin(t),cos(t))*p; float d=ombra>.5?length(p):max(abs(p.x)*.92+abs(p.y)*.32,abs(p.y)*(.9+.4*fract(g*17.))); float m=1.-smoothstep(ombra>.5?.2:.66,1.,d); if(m<.01) discard;
  vec2 l=gl_PointCoord*2.-1.; vec3 c=ombra>.5?vec3(.16,.045,.015):mix(vec3(.83,.61,.42),vec3(1.,.9,.74),fract(g*7.31))*(.86-.3*dot(l,vec2(.6,.75))); m*=al*vivo; o=vec4(min(c,1.)*m,m); }`;

/* ---------- disegno ---------- */
export class Scena {
  constructor(canvas, { video, disco, lastra }) {
    Object.assign(this, { canvas, video, lastra }); this.foto = { cx: 0, cy: 0, h: 1 }; this.cam = { cx: 0, cy: 0, f: 1, phi: 1.0313, s: 0.0975 }; this.vivo = 0; this.sale = 0; this.fase = 0; this.forza = 0; this.grana = 0.0072; this.verVideo = this.verCampo = -1; this.dpr = 1;
    const g = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); this.ok = !!g; this.discoImg = disco;
    if (!g) { document.documentElement.classList.add('no-webgl'); this.x = canvas.getContext('2d'); } // senza WebGL: stesso calcolo, disegno piatto
    else { canvas.classList.add('senza-foto'); this.nascosta = true; this._crea(); canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.persa = true; }); canvas.addEventListener('webglcontextrestored', () => { this.persa = false; this.verVideo = this.verCampo = -1; this._crea(); }); }
    const mis = () => { const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, telefono ? 1.75 : 1.5); if (!r.width) return; this.dpr = d; const w = Math.round(r.width * d), h = Math.round(r.height * d); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } this.largo = r.width; this.alto = r.height; this.misura?.(); this.sporco = true; };
    this.rimisura = mis; new ResizeObserver(mis).observe(canvas); mis();
  }
  _prog(vs, fs) { const g = this.gl, p = g.createProgram(); [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]].forEach(([t, s]) => { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) console.error(g.getShaderInfoLog(h)); g.attachShader(p, h); }); g.bindAttribLocation(p, 0, 'a'); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) console.error(g.getProgramInfoLog(p)); const u = {}; for (let i = 0, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS) || 0; i < n; i++) { const a = g.getActiveUniform(p, i); u[a.name] = g.getUniformLocation(p, a.name); } return { p, u }; }
  _tex(mip) { const g = this.gl, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T].forEach((k) => g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE)); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, mip ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR); return t; }
  _crea() {
    const g = this.gl; this.pq = this._prog(VQ, FQ); this.pg = this._prog(VG, FG);
    const b = g.createBuffer(); this.va = g.createVertexArray(); g.bindVertexArray(this.va); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    this.bg = g.createBuffer(); this.vg = g.createVertexArray(); g.bindVertexArray(this.vg); g.bindBuffer(g.ARRAY_BUFFER, this.bg); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 4, g.FLOAT, false, 0, 0); this.bytes = 0;
    this.tV = this._tex(); this.tD = this._tex(true); this.tW = this._tex(); g.bindTexture(g.TEXTURE_2D, this.tV); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([0, 80, 55, 255])); this._disco();
  }
  _disco() { const g = this.gl, i = this.discoImg; if (!i?.width) return; g.bindTexture(g.TEXTURE_2D, this.tD); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, i); g.generateMipmap(g.TEXTURE_2D); const x = g.getExtension('EXT_texture_filter_anisotropic'); if (x) g.texParameterf(g.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 8); this.sporco = true; }
  disco(i) { this.discoImg = i; if (this.ok) this._disco(); }
  _piatto(sabbia) {
    const { x, foto: f, cam: c, dpr: d } = this, b = this.video?.attuale; if (!this.largo) return; x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, this.largo, this.alto); this.verVideo = this.video?.versione;
    if (b && this.vivo < 1) { x.globalAlpha = 1 - this.vivo; x.drawImage(b, f.cx - (f.h * 8) / 9, f.cy - f.h / 2, (f.h * 16) / 9, f.h); const y = f.cy - f.h / 2 - 1, q = x.createLinearGradient(0, y, 0, y + f.h * 0.12); q.addColorStop(0, '#00482f'); q.addColorStop(1, '#00482f00'); x.fillStyle = q; x.fillRect(0, y, this.largo, f.h * 0.12); }
    if (this.vivo > 0 && this.discoImg) { x.globalAlpha = this.vivo; x.drawImage(this.discoImg, c.cx - c.f, c.cy - c.f, c.f * 2, c.f * 2); if (sabbia) { const p = sabbia.p, r = Math.max(1.4, c.f * this.grana * 0.9); for (const [col, o] of [['rgba(50,14,3,.45)', r * 0.5], ['#fbe0ba', 0]]) { x.fillStyle = col; x.beginPath(); for (let i = 0; i < p.length; i += 4) x.rect(c.cx + p[i] * c.f + o, c.cy + p[i + 1] * c.f + o - p[i + 2] * c.f * (o ? 0 : 0.6), r, r); x.fill(); } } }
    x.globalAlpha = 1; this.sporco = false;
  }
  disegna(sabbia) {
    if (this.x) return this._piatto(sabbia); const g = this.gl; if (!this.ok || this.persa || !this.canvas.width) return; const d = this.dpr, W = this.canvas.width, H = this.canvas.height, { foto: f, cam: c } = this;
    const b = this.video?.attuale; if (this.nascosta) { if (!(this.vivo < 1 ? b : this.discoImg?.width)) return; this.nascosta = false; requestAnimationFrame(() => requestAnimationFrame(() => this.canvas.classList.remove('senza-foto'))); } // prima c'è solo il verde della sezione, non un rettangolo nero
    if (b && this.verVideo !== this.video.versione) { this.verVideo = this.video.versione; g.bindTexture(g.TEXTURE_2D, this.tV); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, b); }
    const L = this.lastra; if (L?.versione && this.verCampo !== L.versione) { this.verCampo = L.versione; g.bindTexture(g.TEXTURE_2D, this.tW); g.texImage2D(g.TEXTURE_2D, 0, g.RG16F, L.N, L.N, 0, g.RG, g.FLOAT, L.onda); }
    g.viewport(0, 0, W, H); g.disable(g.BLEND); let u = this.pq.u; g.useProgram(this.pq.p); [this.tV, this.tD, this.tW].forEach((t, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); }); g.uniform1i(u.V, 0); g.uniform1i(u.D, 1); g.uniform1i(u.W, 2);
    g.uniform2f(u.ris, W, H); g.uniform4f(u.foto, f.cx * d, f.cy * d, f.h * d, 16 / 9); g.uniform4f(u.cam, c.cx * d, c.cy * d, c.f * d, c.phi); g.uniform1f(u.s, c.s); g.uniform1f(u.vivo, this.vivo); g.uniform1f(u.forza, this.forza); g.uniform1f(u.fase, this.fase); g.uniform1f(u.sale, this.sale);
    g.bindVertexArray(this.va); g.drawArrays(g.TRIANGLES, 0, 3); g.activeTexture(g.TEXTURE0);
    if (this.vivo > 0.001 && sabbia) {
      g.bindVertexArray(this.vg); g.bindBuffer(g.ARRAY_BUFFER, this.bg); if (this.bytes !== sabbia.p.byteLength) { g.bufferData(g.ARRAY_BUFFER, sabbia.p, g.DYNAMIC_DRAW); this.bytes = sabbia.p.byteLength; } else g.bufferSubData(g.ARRAY_BUFFER, 0, sabbia.p);
      g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); u = this.pg.u; g.useProgram(this.pg.p); g.uniform2f(u.ris, W, H); g.uniform4f(u.cam, c.cx * d, c.cy * d, c.f * d, c.phi); g.uniform1f(u.s, c.s); g.uniform1f(u.grana, this.grana); g.uniform1f(u.vivo, clamp(this.vivo)); g.uniform1f(u.ombra, 1); g.drawArrays(g.POINTS, 0, sabbia.n); g.uniform1f(u.ombra, 0); g.drawArrays(g.POINTS, 0, sabbia.n);
    }
    g.bindVertexArray(null); this.sporco = false;
  }
}
