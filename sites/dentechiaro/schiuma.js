// Schiuma in WebGL2. Il disegno delle bolle viene da una foto vera (media/schiuma.webp), lo spessore è una piccola simulazione:
// lo spazzolino la toglie, ne ammucchia un po’ sui bordi, e quella che resta scivola piano verso il basso.
const VS = `#version 300 es
in vec2 a; out vec2 v; void main(){ v=a*.5+.5; gl_Position=vec4(a,0.,1.); }`;
const RUM = `float ha(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ru(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(ha(i),ha(i+vec2(1,0)),f.x),mix(ha(i+vec2(0,1)),ha(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return ru(p)*.55+ru(p*2.1+7.)*.28+ru(p*4.3+3.)*.17; }`;
// x = spessore; coordinate in pixel CSS con la y verso il basso
const MONTE = 'float monte(vec2 p,float s){ return .74+.75*(fb(p/250.+s)-.5)+.22*(ru(p/62.+s*2.)-.5); }';
const SIM = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uT; uniform vec2 uR; uniform vec4 uS; uniform float uG,uF,uD,uV; ${RUM}${MONTE}
void main(){ vec2 p=vec2(v.x,1.-v.y)*uR; float t;
 if(uF>=0.){ o=vec4(monte(p,0.)*uF,0,0,1); return; }
 t=texture(uT,v).r;
 if(uD>0.){ float col=.2+1.5*ru(vec2(p.x/64.,p.y/300.)); float su=texture(uT,v+vec2(0.,uD*col*8./uR.y)).r; vec2 e=vec2(3./uR.x,0.),f=vec2(0.,3./uR.y); float me=(texture(uT,v+e).r+texture(uT,v-e).r+texture(uT,v+f).r+texture(uT,v-f).r)*.25; t=mix(t,su,.5); t=mix(t,me,.22*min(1.,uD*60.)); }
 if(uG>0.){ vec2 b=uS.zw-uS.xy,c=p-uS.xy; float h=clamp(dot(c,b)/max(dot(b,b),1e-3),0.,1.); float d=length(c-b*h)+(ru(p/34.)-.5)*uG*.34+(ru(p/14.)-.5)*uG*.10; float via=smoothstep(uG*.66,uG*1.18,d); float cr=exp(-pow((d-uG*1.42)/(uG*.30),2.)); t=t*via+cr*uV*.10*smoothstep(.12,.5,t); }
 o=vec4(clamp(t,0.,1.5),0,0,1); }`;
// spessore calcolato dallo scroll: livello che sale, tre corsie, evaporazione
const COR = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform vec2 uR; uniform float uL,uZ,uCr; uniform vec3 uK; ${RUM}${MONTE}
float corsia(vec2 p,float i,float k,float dir){ if(k<=0.) return 1.; float y=uR.y*(uZ+uCr*i)+sin(p.x/uR.x*9.+i*2.)*uR.y*.012; float r=uCr*uR.y*.40; float x=dir>0.?p.x:uR.x-p.x; float dx=max(0.,x-(k*(uR.x+r*3.)-r*1.5)); float d=length(vec2(dx,p.y-y))+(ru(p/38.)-.5)*r*.34+(ru(p/15.)-.5)*r*.1; return smoothstep(r*.94,r*1.32,d); }
void main(){ vec2 p=vec2(v.x,1.-v.y)*uR; float t=monte(p,4.); float y=uR.y*(1.-uL*1.3)+(ru(vec2(p.x/190.,uL*2.))-.5)*uR.y*.24+(ru(vec2(p.x/60.,uL*3.))-.5)*uR.y*.06; t*=smoothstep(-10.,uR.y*.12,p.y-y); t*=corsia(p,0.,uK.x,1.)*corsia(p,1.,uK.y,-1.)*corsia(p,2.,uK.z,1.); o=vec4(clamp(t,0.,1.5),0,0,1); }`;
const DIS = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uT,uB; uniform vec2 uR; uniform float uA,uE; uniform vec3 uO; ${RUM}
float spes(vec2 p){ float g=uA*uR.y*.62,m=uR.y*.44+(uA>.001?(ru(vec2(p.x/80.,2.))-.5)*70.:0.); bool s=p.y<m; float q=s?p.y+g:p.y-g; float t=texture(uT,vec2(p.x/uR.x,1.-q/uR.y)).r; if(uA>.001) t*=1.-smoothstep(-46.,0.,s?q-m:m-q); return t-uE; }
float bol(vec2 p){ return texture(uB,p/470.).r; }
float cupola(float t){ return sqrt(smoothstep(.16,.62,t)); }
// bolle intere lungo il bordo: ogni bolla c'è o non c'è, a seconda dello spessore nel suo centro
vec4 bolle(vec2 p,float L,float so,float sd){ vec2 c=floor(p/L); vec4 b=vec4(0.); for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 k=c+vec2(i,j); float h=ha(k+sd),h2=ha(k*1.7+sd+3.); vec2 o2=(k+.5+(vec2(h,h2)-.5)*.75)*L; float r=L*(.34+.34*ha(k*2.3+sd)); float d=length(p-o2)/r; if(d<1.){ float t=spes(o2); if(t>so*(.55+.9*h2)&&h>b.w){ b=vec4((p-o2)/r,d,max(h,.001)); } } } return b; }
void main(){ vec2 p=vec2(v.x,1.-v.y)*uR; float t=spes(p); const float e=7.;
 float corpo=smoothstep(.27,.36,t);
 float sx=cupola(spes(p+vec2(e,0)))-cupola(spes(p-vec2(e,0))),sy=cupola(spes(p+vec2(0,e)))-cupola(spes(p-vec2(0,e)));
 vec2 lar=vec2(spes(p+vec2(34,0))-spes(p-vec2(34,0)),spes(p+vec2(0,34))-spes(p-vec2(0,34)));
 vec3 n=normalize(vec3(-vec2(sx,sy)*1.9-lar*.95,1.)); vec3 L=normalize(vec3(-.5,-.72,.95)); float l=dot(n,L);
 float b=bol(p),b2=bol(p*1.9+200.); vec3 c=mix(uO,vec3(1.),smoothstep(-.02,.79,l)); c*=.98+(b-.5)*.26+(b2-.5)*.06; c+=smoothstep(.62,.95,b)*.10+.012;
 c=min(c,vec3(1.)); float a=corpo;
 if(t>-.05&&t<.62){ // bordo: bolle singole
  for(int q=0;q<2;q++){ vec4 z=q==0?bolle(p,25.,.17,1.):bolle(p,12.5,.10,9.); if(z.w>0.){ float d=z.z; vec3 m=vec3(z.xy,sqrt(max(0.,1.-d*d))); float lu=dot(m,L); float orlo=smoothstep(.66,.97,d); float ri=smoothstep(.93,.985,dot(m,normalize(vec3(-.55,-.7,.62)))); float bb=smoothstep(1.,.93,d); vec3 cb=mix(uO*.98,vec3(1.),clamp(.45+.5*lu,0.,1.)+orlo*.2); cb=min(cb+ri,vec3(1.)); float ab=bb*clamp(.42+.5*orlo+ri,0.,1.); float dove=1.-smoothstep(.34,.58,t); ab*=mix(.0,1.,dove); c=mix(c*a,cb,ab)/max(1e-3,a+ab-a*ab)*1.; c=min(c,vec3(1.)); a=a+ab-a*ab; } } }
 float om=0.; if(a<.98){ for(int i=1;i<4;i++){ float k=float(i); om+=smoothstep(.10,.34,spes(p-vec2(3.4,6.)*k)); } om=om/3.*.30*(1.-a); }
 o=vec4(c*a,a+om); }`;

export class Schiuma {
  constructor(cv, img, { dpr = 1.25, ombra = [0.7, 0.86, 0.8], analitica = false, maxPx = 1.5e6 } = {}) {
    const gl = this.gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('senza webgl2');
    Object.assign(this, { cv, dpr, ombra, analitica, maxPx, s: { apri: 0, livello: 0, evapora: 0, corsie: [0, 0, 0], y0: 0.24, passo: 0.26 } });
    const mk = (fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u }; };
    this.sim = mk(analitica ? COR : SIM); this.dis = mk(DIS); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.b = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.b); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    this.mezzo = !!gl.getExtension('EXT_color_buffer_float') && !!gl.getExtension('OES_texture_float_linear'); this.tratti = []; this.misura();
  }
  misura() {
    const { gl, cv } = this, W = cv.clientWidth || innerWidth, H = cv.clientHeight || innerHeight; if (W === this.W && H === this.H) return false;
    this.W = W; this.H = H; const k = Math.min(devicePixelRatio || 1, this.dpr, Math.sqrt(this.maxPx / (W * H))); cv.width = Math.round(W * k); cv.height = Math.round(H * k);
    { this.w = Math.round(W / 3); this.h = Math.round(H / 3); (this.f || []).forEach((x) => { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.b); });
      this.f = [0, 1].map(() => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); if (this.mezzo) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, this.w, this.h, 0, gl.RED, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, this.w, this.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); const b = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, b }; }); if (!this.analitica) this.riempi(1); }
    return true;
  }
  #giro(set) { const { gl, f, sim } = this; gl.bindFramebuffer(gl.FRAMEBUFFER, f[1].b); gl.viewport(0, 0, this.w, this.h); gl.disable(gl.BLEND); gl.useProgram(sim.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, f[0].t); gl.uniform1i(sim.u.uT, 0); gl.uniform2f(sim.u.uR, this.W, this.H); gl.uniform1f(sim.u.uF, -1); gl.uniform1f(sim.u.uD, 0); gl.uniform1f(sim.u.uG, 0); set(gl, sim.u); gl.drawArrays(gl.TRIANGLES, 0, 3); f.reverse(); }
  riempi(v) { this.#giro((gl, u) => gl.uniform1f(u.uF, v)); this.sporca = true; }
  tratto(x0, y0, x1, y1, r, spinta = 1) { this.tratti.push([x0, y0, x1, y1, r, spinta]); this.vivaFino = performance.now() + 2200; }
  passo(dt) { const t = this.tratti.splice(0, 60); for (const q of t) this.#giro((gl, u) => { gl.uniform4f(u.uS, q[0], q[1], q[2], q[3]); gl.uniform1f(u.uG, q[4]); gl.uniform1f(u.uV, q[5]); }); if (performance.now() < (this.vivaFino || 0)) { this.#giro((gl, u) => gl.uniform1f(u.uD, Math.min(dt, 0.05))); this.sporca = true; } if (t.length) this.sporca = true; }
  /* quanta schiuma è rimasta, letta su una griglia rada */
  resta() { const { gl, f, w, h } = this, tipo = this.mezzo ? gl.FLOAT : gl.UNSIGNED_BYTE, px = this.mezzo ? new Float32Array(w * 4) : new Uint8Array(w * 4), so = this.mezzo ? 0.24 : 61; gl.bindFramebuffer(gl.FRAMEBUFFER, f[0].b); let n = 0, k = 0; for (let j = 1; j < 14; j++) { gl.readPixels(0, Math.round((h * j) / 14), w, 1, gl.RGBA, tipo, px); for (let i = 4; i < w; i += 8) { k++; if (px[i * 4] > so) n++; } } return n / k; }
  disegna() { const { gl, dis, s } = this, u = dis.u;
    if (this.analitica) { const c = this.sim; gl.bindFramebuffer(gl.FRAMEBUFFER, this.f[0].b); gl.viewport(0, 0, this.w, this.h); gl.useProgram(c.p); gl.uniform2f(c.u.uR, this.W, this.H); gl.uniform1f(c.u.uL, s.livello); gl.uniform1f(c.u.uZ, s.y0); gl.uniform1f(c.u.uCr, s.passo); gl.uniform3f(c.u.uK, ...s.corsie); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.cv.width, this.cv.height); gl.useProgram(dis.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.f[0].t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.b); gl.uniform1i(u.uT, 0); gl.uniform1i(u.uB, 1); gl.uniform2f(u.uR, this.W, this.H); gl.uniform1f(u.uA, s.apri); gl.uniform1f(u.uE, s.evapora); gl.uniform3f(u.uO, ...this.ombra); gl.drawArrays(gl.TRIANGLES, 0, 3); this.sporca = false; }
}
export const immagine = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
