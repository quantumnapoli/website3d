// Bolleverde: bolle di sapone in WebGL2, senza librerie.
// La pellicola è calcolata come nella realtà: due facce, riflessi dritti davanti e capovolti dietro,
// colori da interferenza (spessore × angolo), più sottile in alto e più spessa in basso; allo scoppio il buco si allarga e il bordo si sfila.
const SIL = `
uniform vec4 uA; // onda 2: ampiezza, fase · onda 3: ampiezza, fase
float sil(float f){ return 1. + uA.x*cos(2.*f+uA.y) + uA.z*cos(3.*f+uA.w); }`;
const RUM = `
float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fb(vec3 p){ return .58*n3(p)+.28*n3(p*2.1+3.1)+.14*n3(p*4.3+7.7); }`;
const LUCE = `
uniform vec3 uCielo, uTerra;
float fin(vec3 r, vec3 n, vec3 u, vec2 m, float cr){ // finestra: riquadro luminoso con la crociera
 vec3 t=normalize(cross(u,n)), b=cross(n,t); float k=dot(r,n); if(k<.05) return 0.; vec2 w=vec2(dot(r,t),dot(r,b))/k;
 vec2 a=smoothstep(m+.05,m-.05,abs(w)); vec2 c=smoothstep(.02,.06,abs(w)); return a.x*a.y*mix(1.,c.x*c.y,cr); }
vec3 amb(vec3 r){ vec3 c=mix(uTerra,uCielo,smoothstep(-.7,.8,r.y)); 
 float f=fin(r,normalize(vec3(-.62,.55,.56)),vec3(0,1,0),vec2(.42,.55),1.); f+=.55*fin(r,normalize(vec3(.8,.12,.5)),vec3(0,1,0),vec2(.16,.8),0.);
 f+=.3*smoothstep(.93,.99,dot(r,normalize(vec3(.35,-.8,.45)))); return c+vec3(1.,.985,.95)*f*2.6; }`;
const VQ = `#version 300 es
in vec2 p; uniform vec2 uRis; uniform vec4 uR; uniform vec2 uRot; uniform float uEs; out vec2 q; out vec2 sp;
void main(){ q=p*uEs; vec2 a=q*uR.zw; a=vec2(a.x*uRot.x-a.y*uRot.y,a.x*uRot.y+a.y*uRot.x)+uR.xy; sp=a; gl_Position=vec4(a.x/uRis.x*2.-1.,1.-a.y/uRis.y*2.,0,1); }`;
const FI = `#version 300 es
precision highp float; in vec2 q; in vec2 sp; out vec4 o; uniform sampler2D uT; uniform float uAl, uOm, uDentro; uniform vec4 uC; ${SIL}
void main(){ float k=1.; if(uDentro!=0.){ vec2 d=sp-uC.xy; float r=length(d)/(uC.z*sil(atan(-d.y,d.x))); float e=fwidth(r); k=uDentro>0.?smoothstep(1.+e,1.-e,r):smoothstep(1.-e,1.+e,r); if(k<.003) discard; }
 vec2 u=q*.5+.5; if(uOm>0.){ float a=0.; for(int i=0;i<9;i++){ vec2 j=vec2(float(i%3),float(i/3))-1.; vec2 v=u+j*.05; vec2 b=smoothstep(vec2(-.06),vec2(.05),v)*smoothstep(vec2(1.06),vec2(.95),v); a+=textureLod(uT,clamp(v,.04,.96),4.6).a*.111*b.x*b.y; } a*=uOm*k*uAl; o=vec4(vec3(0.,.02,.05)*a,a); return; }
 if(any(lessThan(u,vec2(0)))||any(greaterThan(u,vec2(1)))) discard; vec4 c=texture(uT,u); o=c*k*uAl; }`;
const FB = `#version 300 es
precision highp float; in vec2 q; out vec4 o; uniform sampler2D uL; uniform float uT, uSp, uSeme, uAl, uPiano, uBuco, uForza; uniform vec3 uH; ${SIL}${RUM}${LUCE}
vec3 pel(vec3 n, float c, out float fr){ vec3 s=n*vec3(1.1,1.9,1.1)+uSeme; float w=uT*.09;
 vec3 g=vec3(fb(s+vec3(0,-w,w)),fb(s+vec3(5.2,w,1.3)),0.); float f=fb(s*1.25+g*2.3+vec3(w*.7,-w*1.3,0.));
 float gr=mix(1.45,.32,smoothstep(-1.,1.,n.y)); float d=uSp*(gr+(f-.5)*1.25); d=max(d,8.);
 float ct=sqrt(1.-(1.-c*c)/1.7689); fr=.13+.87*pow(1.-c,2.4); return texture(uL,vec2(2.66*d*ct/2600.,.5)).rgb; }
float vivo(vec3 n, out float bo){ bo=0.; if(uBuco<=0.) return 1.; float a=acos(clamp(dot(n,uH),-1.,1.)); float j=(n3(n*2.6+uSeme)-.5)*.34*min(1.,uBuco)-abs(n3(n*8.+uSeme*2.)-.5)*.2*min(1.,uBuco); float x=a-uBuco-j; float sp=.010+.014*n3(n*14.+3.); bo=.62*exp(-pow((x-sp*.6)/sp,2.))+.38*exp(-max(x,0.)/.09)*step(0.,x); return smoothstep(-.006,.006,x); }
void main(){ float r=length(q)/sil(atan(-q.y,q.x)); float e=fwidth(r); float m=smoothstep(1.,1.-1.6*e,r); if(m<=0.) discard; r=min(r,.9995);
 vec2 p=normalize(q+1e-6)*r*vec2(1,-1); float z=sqrt(1.-r*r); vec3 nf=vec3(p,z), nb=vec3(p,-z); float zz=mix(z,.92,uPiano);
 if(uPiano>.5){ nf=normalize(vec3(p*.32,1.)); nb=nf; }
 float f1,f2,b1,b2; vec3 c1=pel(nf,zz,f1), c2=pel(nb*vec3(1,1,1)+vec3(0,0,uPiano*3.),zz,f2); float v1=vivo(nf,b1), v2=vivo(nb,b2);
 vec3 r1=vec3(2.*nf.z*nf.x,2.*nf.z*nf.y,2.*nf.z*nf.z-1.); vec3 r2=vec3(-2.*z*p.x,-2.*z*p.y,2.*z*z-1.);
 vec3 a1=amb(r1), a2=amb(r2); vec3 col=c1*a1*f1*v1 + c2*a2*f2*.62*v2*(1.-uPiano);
 float lu1=max(0.,a1.g-1.1), lu2=max(0.,a2.g-1.1); col+=(lu1*v1*.13+lu2*v2*.07*(1.-uPiano)); 
 float cre=smoothstep(.93,.995,r)*(1.-uPiano); col+=cre*vec3(.5,.56,.6)*.5*max(v1,v2); col*=uForza; 
 col+=(b1+b2*.55)*vec3(.95,1.,1.)*.5; float a=clamp(max(col.r,max(col.g,col.b))*.78+cre*.05*max(v1,v2)+(b1+b2)*.12,0.,1.);
 o=vec4(min(col,vec3(1.)),a)*m*uAl; }`;
const FA = `#version 300 es
precision highp float; in vec2 q; out vec4 o; uniform vec3 uCol; uniform float uGr, uMan, uPx; ${LUCE}
void main(){ float R=1.-uGr; float r=length(q); vec2 dir=q/max(r,1e-5); float d1=(r-R)/uGr; vec3 n; float d;
 // manico: capsula verso il basso, con tre anelli
 float y=q.y-1.; float w=uGr*(.92+.16*smoothstep(uMan*.45,uMan,y)); float g=.12*smoothstep(.5,1.,sin(y*46.))*step(uMan*.35,y)*step(y,uMan*.8); float yy=clamp(y,0.,uMan-w); vec2 dm=vec2(q.x,y-yy); float d2=length(dm)/(w*(1.-g));
 if(abs(d1)<d2){ d=abs(d1); vec2 u=dir*d1; n=vec3(u.x,-u.y,sqrt(max(0.,1.-min(1.,d1*d1)))); } else { d=d2; vec2 u=dm/w; n=vec3(u.x,-u.y,sqrt(max(0.,1.-min(1.,dot(u,u))))); }
 float e=fwidth(d); float m=smoothstep(1.,1.-1.5*e,d); if(m<=0.) discard;
 float dif=.52+.55*max(0.,dot(n,normalize(vec3(-.5,.7,.55)))); vec3 rr=vec3(2.*n.z*n.x,2.*n.z*n.y,2.*n.z*n.z-1.); vec3 c=uCol*dif + (amb(rr)-.4)*(.05+.5*pow(1.-n.z,3.)) + pow(max(0.,dot(rr,normalize(vec3(-.62,.55,.56)))),40.)*.5;
 o=vec4(clamp(c,0.,1.),1.)*m; }`;
const VG = `#version 300 es
in vec4 a; uniform vec2 uRis; uniform float uD; out float al; void main(){ al=a.w; gl_Position=vec4(a.x/uRis.x*2.-1.,1.-a.y/uRis.y*2.,0,1); gl_PointSize=max(1.5,a.z*uD); }`;
const FG = `#version 300 es
precision mediump float; in float al; out vec4 o; void main(){ vec2 q=gl_PointCoord*2.-1.; float r=length(q); float m=smoothstep(1.,.75,r); float l=smoothstep(.42,.1,length(q-vec2(-.35,-.4))); float b=smoothstep(.5,.95,r); vec3 c=vec3(.9,.97,1.)*(.62+.35*b)+l; float a=(.2+.4*b+l*.9)*m*al; o=vec4(min(c*a,vec3(a)),a); }`;

/** Tabella dei colori d'interferenza: ampiezza riflessa sin²(π·cammino/λ) integrata sulle curve dell'occhio. */
function tabella() {
  const g = (x, m, s1, s2) => Math.exp(-0.5 * ((x - m) / (x < m ? s1 : s2)) ** 2), N = 1024, out = new Uint8Array(N * 4), lin = []; let mx = 0;
  for (let i = 0; i < N; i++) {
    const op = 2600 * i / (N - 1); let X = 0, Y = 0, Z = 0, W = 0;
    for (let l = 390; l <= 700; l += 6) {
      const s = Math.sin(Math.PI * op / l) ** 2, x = 1.056 * g(l, 599.8, 37.9, 31) + .362 * g(l, 442, 16, 26.7) - .065 * g(l, 501.1, 20.4, 26.2), y = .821 * g(l, 568.8, 46.9, 40.5) + .286 * g(l, 530.9, 16.3, 31.1), z = 1.217 * g(l, 437, 11.8, 36) + .681 * g(l, 459, 26, 13.8);
      X += s * x; Y += s * y; Z += s * z; W += y;
    }
    X /= W; Y /= W; Z /= W * 1.09; X *= .95;
    const c = [3.24 * X - 1.54 * Y - .5 * Z, -.97 * X + 1.88 * Y + .04 * Z, .056 * X - .2 * Y + 1.057 * Z];
    const m = (c[0] + c[1] + c[2]) / 3, v = c.map((k) => Math.max(0, m + (k - m) * 1.25)); lin.push(v); mx = Math.max(mx, ...v);
  }
  lin.forEach((v, i) => { v.forEach((k, j) => (out[i * 4 + j] = 255 * Math.min(1, k / mx * 1.12) ** .8)); out[i * 4 + 3] = 255; });
  return { N, out };
}

export class Bolle {
  constructor(cv) {
    const gl = this.gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('webgl2'); this.cv = cv; this.tex = {};
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const pr = (v, f, a) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.bindAttribLocation(p, 0, a); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
    this.pi = pr(VQ, FI, 'p'); this.pb = pr(VQ, FB, 'p'); this.pa = pr(VQ, FA, 'p'); this.pg = pr(VG, FG, 'a');
    this.vq = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.vq); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); this.vg = gl.createBuffer();
    const t = tabella(); this.lut = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.lut); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, t.N, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, t.out);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([a, b]) => gl.texParameteri(gl.TEXTURE_2D, a, b));
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); this.cielo = [.62, .66, .7]; this.terra = [.34, .4, .4]; this.perso = false;
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.perso = true; });
  }
  async carica(nomi, dir = 'media/') {
    const gl = this.gl; await Promise.all(nomi.map(async (n) => {
      const im = new Image(); im.src = `${dir}${n}.webp`; await im.decode(); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); this.tex[n] = { t, r: im.naturalWidth / im.naturalHeight };
    })); return this;
  }
  misura(maxLato = 1700, dprMax = 2) {
    const w = this.cv.clientWidth, h = this.cv.clientHeight; this.w = w; this.h = h; const d = this.d = Math.min(devicePixelRatio || 1, dprMax, maxLato / Math.max(w, h)) * (this.q || 1), W = Math.round(w * d), H = Math.round(h * d); if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; }
  }
  inizia(t) { const gl = this.gl; this.t = t; gl.viewport(0, 0, this.cv.width, this.cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
  _q(P, x, y, sx, sy, rot, es) {
    const gl = this.gl, u = P.u; gl.useProgram(P.p); gl.bindBuffer(gl.ARRAY_BUFFER, this.vq); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(u.uRis, this.w, this.h); gl.uniform4f(u.uR, x, y, sx, sy); gl.uniform2f(u.uRot, Math.cos(rot), Math.sin(rot)); gl.uniform1f(u.uEs, es); if (u.uCielo) { gl.uniform3fv(u.uCielo, this.cielo); gl.uniform3fv(u.uTerra, this.terra); }
  }
  /** immagine scontornata: altezza h in px; clip = {x,y,r,on} con dentro 1/-1; ombra 0..1 */
  img(n, x, y, h, rot = 0, { al = 1, ombra = 0, clip = null, dentro = 0, scA = 1 } = {}) {
    const T = this.tex[n]; if (!T || al <= 0 || h < 1) return; const gl = this.gl, w = h * T.r * scA, D = Math.hypot(w, h) / 2; if (x < -D || y < -D * 1.2 || x > this.w + D || y > this.h + D) return;
    for (let k = ombra > 0 ? 0 : 1; k < 2; k++) {
      this._q(this.pi, x + (k ? 0 : h * .035), y + (k ? 0 : h * .075), w / 2, h / 2, rot, k ? 1 : 1.22); const u = this.pi.u; gl.bindTexture(gl.TEXTURE_2D, T.t); gl.uniform1i(u.uT, 0); gl.uniform1f(u.uAl, al); gl.uniform1f(u.uOm, k ? 0 : ombra); gl.uniform1f(u.uDentro, clip ? dentro : 0);
      if (clip) { gl.uniform4f(u.uC, clip.x, clip.y, clip.r, 0); gl.uniform4fv(u.uA, clip.on || [0, 0, 0, 0]); } gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }
  bolla({ x, y, r, on = [0, 0, 0, 0], sp = 420, seme = 0, al = 1, buco = 0, hd = [0, 1, 0], piano = 0, forza = 1, sx = 1, sy = 1, rot = 0 }) {
    if (r < 1 || al <= 0 || buco > 3.6 || x < -r * 1.2 || y < -r * 1.2 || x > this.w + r * 1.2 || y > this.h + r * 1.2) return; const gl = this.gl, u = this.pb.u; this._q(this.pb, x, y, r * sx, r * sy, rot, 1.12);
    gl.bindTexture(gl.TEXTURE_2D, this.lut); gl.uniform1i(u.uL, 0); gl.uniform1f(u.uT, this.t); gl.uniform1f(u.uSp, sp); gl.uniform1f(u.uSeme, seme); gl.uniform1f(u.uAl, al); gl.uniform1f(u.uPiano, piano); gl.uniform1f(u.uBuco, buco); gl.uniform1f(u.uForza, forza); gl.uniform3fv(u.uH, hd); gl.uniform4fv(u.uA, on); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  anello(x, y, r, col, rot, { gr = .085, man = 2.6, sx = 1 } = {}) { const gl = this.gl, u = this.pa.u, es = 1 + man + .05; this._q(this.pa, x, y, r * sx, r, rot, es); gl.uniform3fv(u.uCol, col); gl.uniform1f(u.uGr, gr); gl.uniform1f(u.uMan, man); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  gocce(arr) { // [x,y,diametro,alfa,…] in px
    if (!arr.length) return; const gl = this.gl; gl.useProgram(this.pg.p); gl.bindBuffer(gl.ARRAY_BUFFER, this.vg); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.uniform2f(this.pg.u.uRis, this.w, this.h); gl.uniform1f(this.pg.u.uD, this.d); gl.drawArrays(gl.POINTS, 0, arr.length / 4);
  }
}
/** gocce dello scoppio: funzione pura di buco (0..π) e tempo, così va d'accordo con lo scroll */
const R0 = Array.from({ length: 420 }, (_, i) => { const s = (n) => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); }; return [s(1), s(2), s(3), s(4), s(5)]; });
export function schizzi(out, { x, y, r, hd, a, n = 220, gr = 1 }) {
  const [hx, hy, hz] = hd; let tx = -hy, ty = hx, tz = 0; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; const bx = hy * tz - hz * ty, by = hz * tx - hx * tz;
  for (let i = 0; i < n; i++) {
    const [u, v, w, s, k] = R0[i], th = Math.acos(1 - 2 * u) , e = a - th; if (e <= 0) continue; const f = v * 6.2832, ct = Math.cos(th), st = Math.sin(th), cf = Math.cos(f), sf = Math.sin(f);
    const px = hx * ct + (tx * cf + bx * sf) * st, py = hy * ct + (ty * cf + by * sf) * st, vx = -hx * st + (tx * cf + bx * sf) * ct, vy = -hy * st + (ty * cf + by * sf) * ct, q = e * (.12 + .32 * w);
    const X = x + r * (px + vx * q + px * e * .09), Y = y - r * (py + vy * q + py * e * .09) + r * .045 * e * e * gr, al = Math.max(0, 1 - e / (1.5 + 1.6 * k)); if (al > 0) out.push(X, Y, Math.max(1.6, r * (.004 + .02 * s * s * s)), al);
  } return out;
}
