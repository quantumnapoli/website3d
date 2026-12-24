// Base comune ai due disegni della pietra: un triangolo a tutto schermo, fotogrammi che si sommano
// (bordi puliti e ombre morbide quando la scena sta ferma) e risoluzione che si adatta al dispositivo.
const VS = `#version 300 es
in vec2 a;out vec2 v;void main(){v=a;gl_Position=vec4(a,0.,1.);}`;
const COPIA = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D uS;
void main(){vec4 c=texture(uS,v*.5+.5);o=vec4(pow(c.rgb,vec3(.4545)),c.a);
float g=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));o.rgb+=(g-.5)/255.;o.rgb*=1.;}`;

const immagini = new Map();
export const immagine = (src) => {
  if (!immagini.has(src)) immagini.set(src, new Promise((ok, no) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().then(() => ok(i), () => ok(i)) : ok(i)); i.onerror = no; i.src = src; }));
  return immagini.get(src);
};

export class Disegno {
  constructor(canvas, frag, { alfa = true, max = 1.5, min = .6 } = {}) {
    this.c = canvas; this.max = max; this.min = min;
    const gl = this.gl = canvas.getContext('webgl2', { alpha: alfa, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('webgl2');
    this.hdr = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
    gl.getExtension('OES_texture_float_linear');
    this.p = this.programma(frag); this.q = this.programma(COPIA);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.sc = Math.min(devicePixelRatio || 1, max); this.n = 0; this.t = []; this.tex = {};
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.perso = true; canvas.classList.add('spento'); });
  }
  programma(fs) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); p.u = {}; return p;
  }
  u(p, n) { return n in p.u ? p.u[n] : (p.u[n] = this.gl.getUniformLocation(p, n)); }
  trama(nome, img, { mip = true, specchio = true, r8 = null } = {}) {
    const gl = this.gl, t = this.tex[nome] || (this.tex[nome] = { t: gl.createTexture(), i: Object.keys(this.tex).length + 1 });
    gl.activeTexture(gl.TEXTURE0 + t.i); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, !r8); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    if (r8) gl.texImage2D(gl.TEXTURE_2D, 0, img.BYTES_PER_ELEMENT === 4 ? gl.R16F : gl.R8, r8[0], r8[1], 0, gl.RED, img.BYTES_PER_ELEMENT === 4 ? gl.FLOAT : gl.UNSIGNED_BYTE, img);
    else { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); t.w = img.naturalWidth || img.width; t.h = img.naturalHeight || img.height; }
    const w = specchio ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    this.n = 0; return t;
  }
  misura() {
    const r = this.c.getBoundingClientRect(), w = Math.max(2, Math.round(this.c.clientWidth * this.sc)), h = Math.max(2, Math.round(this.c.clientHeight * this.sc));
    if (w === this.w && h === this.h) return r;
    const gl = this.gl; this.w = this.c.width = w; this.h = this.c.height = h; this.n = 0;
    if (this.f) this.f.forEach((x) => { gl.deleteFramebuffer(x.f); gl.deleteTexture(x.t); });
    this.f = [0, 1].map(() => {
      const t = gl.createTexture(), f = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
      if (this.hdr) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f };
    });
    return r;
  }
  // mosso 'poco' = movimento lento: una scia di cinque fotogrammi fa da antialias; true = nessuna scia.
  // uni: { nome: numero | array }. mosso: la scena e' cambiata rispetto al fotogramma prima.
  fai(uni, mosso) {
    if (this.perso) return false;
    const gl = this.gl, ora = performance.now(); this.misura();
    if (!mosso && this.n > (this.hdr ? 40 : 6)) { this.prima = 0; return false; }
    // adatta la risoluzione alla velocita' vera
    if (this.prima && mosso) { this.t.push(ora - this.prima); if (this.t.length > 14) { const m = this.t.sort((a, b) => a - b)[7]; this.t = []; this.lento = m > 30; if (m > 30 && this.sc > this.min) { this.sc = Math.max(this.min, this.sc * .8); this.alto = this.sc; } else if (m < 17.5 && !this.alto && this.sc < this.max) this.sc = Math.min(this.max, this.sc * 1.1); } }
    this.prima = mosso ? ora : 0;
    this.n = mosso === 'poco' ? Math.min(this.n, 4) + 1 : mosso ? 1 : this.n + 1; this.giro = ((this.giro || 0) + 1) % 4096;
    const [a, b] = this.f; gl.viewport(0, 0, this.w, this.h); gl.disable(gl.BLEND);
    gl.useProgram(this.p); gl.bindFramebuffer(gl.FRAMEBUFFER, b.f);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a.t); gl.uniform1i(this.u(this.p, 'uPrima'), 0);
    for (const k in this.tex) { gl.activeTexture(gl.TEXTURE0 + this.tex[k].i); gl.bindTexture(gl.TEXTURE_2D, this.tex[k].t); gl.uniform1i(this.u(this.p, k), this.tex[k].i); }
    for (const k in this.nomi || {}) if (this.tex[this.nomi[k]]) gl.uniform1i(this.u(this.p, k), this.tex[this.nomi[k]].i);
    gl.uniform2f(this.u(this.p, 'uRes'), this.w, this.h); gl.uniform1f(this.u(this.p, 'uMix'), 1 / this.n);
    const g = this.giro; gl.uniform4f(this.u(this.p, 'uCaso'), (g * .7548776662) % 1, (g * .5698402909) % 1, (g * .6180339887) % 1, g);
    for (const k in uni) { const v = uni[k], l = this.u(this.p, k); if (l === null) continue; if (typeof v === 'number') gl.uniform1f(l, v); else if (v.m) gl.uniformMatrix3fv(l, false, v.m); else if (v.i !== undefined) gl.uniform1i(l, v.i); else gl[`uniform${v.t || v.length}fv`](l, v.d || v); }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(this.q); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, b.t); gl.uniform1i(this.u(this.q, 'uS'), 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.f.reverse(); return true;
  }
}
