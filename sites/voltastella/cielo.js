// Il cielo: atmosfera, Via Lattea, stelle del catalogo HYG, colline, cupola che si apre e pianeti fotografati. WebGL2 senza librerie.
const VQ = `#version 300 es
in vec2 p; out vec2 q; void main(){ q=p; gl_Position=vec4(p,0.,1.); }`;
const COMUNI = `
uniform mat3 cam; uniform vec2 scala, sposta; uniform float apri, luci; uniform vec3 asse, lato;
float ap0(vec3 d){ float s=dot(d,lato); return abs(atan(s,d.z))-apri; }
`;
const FC = `#version 300 es
precision highp float; in vec2 q; out vec4 o; ${COMUNI}
uniform vec3 zen,med,ori,bag,sole; uniform float via, notte, tempo, terra; uniform mat3 gal; uniform sampler2D tex;
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n1(float x){ float i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(h1(vec2(i,1.7)),h1(vec2(i+1.,1.7)),f); }
float profilo(float a,float s){ float x=a*s; return n1(x*3.)*.55+n1(x*7.+4.)*.27+n1(x*17.+9.)*.12+n1(x*41.)*.06; }
vec3 aria(vec3 d){ float h=max(d.z,0.); vec3 c=mix(ori,med,smoothstep(0.,.24,h)); c=mix(c,zen,smoothstep(.12,.85,h)); float g=max(dot(normalize(d.xy+1e-5),normalize(sole.xy)),0.); c+=bag*pow(g,2.5)*exp(-h*5.5); c+=bag*.35*exp(-h*13.)*(.4+.6*g); return c; }
void main(){
  vec2 p=(q-sposta)*scala; float r2=dot(p,p); vec3 v=vec3(p*4.,4.-r2)/(4.+r2); vec3 d=normalize(cam*v); vec3 c;
  float al=asin(clamp(d.z,-1.,1.)), az=atan(d.y,d.x), a0=ap0(d);
  c=aria(d);
  if(via>0.){ vec3 g=gal*d; vec2 uv=vec2(.5-atan(g.y,g.x)/6.2831853,.5-asin(clamp(g.z,-1.,1.))/3.14159265); vec3 m=textureLod(tex,uv,0.).rgb; float l=dot(m,vec3(.33)); m=mix(vec3(l),m,.7); m=pow(m,vec3(.92))*vec3(1.03,1.,.94); m=m*mix(vec3(.62,.86,1.02),vec3(1.05,.98,.88),smoothstep(.05,.42,l))*.78/(1.+m*.6); c+=m*via*smoothstep(.0,.42,d.z+.02); }
  // due profili di colline: quello lontano prende luce dall'aria
  if(terra>0.){ float s1=.022+.062*profilo(az+7.,2.2), s2=-.012+.055*profilo(az+31.,1.3), k=.0016+fwidth(al);
    vec3 lon=aria(vec3(d.xy,.02))*.34+vec3(.004,.010,.013), vic=aria(vec3(d.xy,.02))*.10+vec3(.003,.007,.009);
    vec2 cel=vec2(az*260.,al*420.), id=floor(cel); float lume=step(.988,h1(id))*smoothstep(.5,.1,length(fract(cel)-.5))*notte*step(al,s2+.035)*step(-.03,al);
    lon+=vec3(1.,.62,.28)*lume*.75*(.75+.25*sin(tempo*2.+id.x));
    c=mix(c,lon,smoothstep(s1+k,s1-k,al)*terra); c=mix(c,vic,smoothstep(s2+k,s2-k,al)*terra); }
  // cupola: due metà che scorrono intorno all'asse
  if(a0>-.05){ float s=dot(d,lato), rr=length(vec2(s,d.z)), sg=s<0.?-1.:1., t=dot(d,asse); vec3 e=vec3(rr*sin(a0)*sg,t,rr*cos(a0)); float ae=asin(clamp(e.z,-1.,1.)), ze=atan(e.x,e.y), cs=max(cos(ae),.06);
    float nz=ae>1.13?16.:(ae>.72?32.:64.); float mz=ze/6.2831853*nz, ma=ae/.1571; vec2 id=floor(vec2(mz,ma)); float k=fwidth(al)*.7+.0002;
    float dz=abs(fract(mz+.5)-.5)/nz*6.2831853*cs, da=abs(fract(ma+.5)-.5)*.1571; float giunto=min(smoothstep(k*.6,k*2.2,dz),smoothstep(k*.6,k*2.2,da));
    float pan=.95+.10*h1(id); vec3 L=(vec3(1.,.66,.36)*.62*exp(-max(ae,0.)*6.)+vec3(.62,.46,.30)*.26*exp(-max(ae,0.)*2.1))*luci+vec3(.034,.105,.128)*(.72+.28*luci)*(1.+.35*d.z);
    vec3 cu=L*pan*mix(.74,1.,giunto); cu+=vec3(.010,.016,.017)*luci*(h1(floor(q*900.))-.5);
    float bordo=smoothstep(.03,.0,a0)*step(0.,a0)*smoothstep(0.,.03,apri); cu=mix(cu,aria(vec3(d.xy,.25))*1.15+vec3(.02,.03,.03)+vec3(.35,.18,.07)*luci,bordo*.8); cu*=mix(1.,.55+.45*smoothstep(.02,.2,a0),smoothstep(0.,.05,apri)*(1.-bordo));
    float f=smoothstep(-k,k,a0); c=mix(c,cu,f); }
  c+=(h1(q*917.+tempo*.01)-.5)*.0075; o=vec4(c,1.); }`;
const VS = `#version 300 es
precision highp float; in vec3 e; in vec2 m; ${COMUNI}
uniform mat3 ori3; uniform float dpr, lim, tempo, piu, forza; out vec3 k; out float a;
vec3 tinta(float b){ vec3 c=mix(vec3(.60,.74,1.),vec3(.82,.90,1.),smoothstep(-.3,0.,b)); c=mix(c,vec3(1.,.97,.92),smoothstep(0.,.5,b)); c=mix(c,vec3(1.,.83,.60),smoothstep(.5,1.05,b)); return mix(c,vec3(1.,.60,.34),smoothstep(1.05,1.75,b)); }
void main(){ vec3 d=ori3*e; vec3 c=transpose(cam)*d; float mag=m.x*12.75-1.5, bv=m.y*2.55-.4;
  vec2 n=2.*c.xy/(1.+c.z)/scala+sposta; float ex=.32/max(d.z+.03,.06)-.31; float M=mag+min(ex,3.)*.55; float x=clamp((7.4-M)/7.6,0.,1.25);
  float vis=smoothstep(lim+.9,lim-.7,M)*smoothstep(-.012,.02,d.z); float ap=ap0(d); float sotto=ap>0.?.55*(.3+.7*piu):1.;
  float sc=sin(tempo*(3.+fract(e.x*91.)*4.)+e.y*70.)*.5+.5; float tr=1.-sc*mix(.42,.08,smoothstep(.1,.7,d.z))*smoothstep(4.6,1.,mag);
  float s=(2.2+pow(x,1.75)*34.)*piu; gl_PointSize=max(s,1.6)*dpr; a=vis*tr*sotto*forza*clamp(.34+x*1.8,0.,1.2); k=tinta(bv);
  gl_Position=(c.z<-.6||vis<=.002)?vec4(3.,3.,3.,1.):vec4(n,0.,1.); }`;
const FS = `#version 300 es
precision highp float; in vec3 k; in float a; out vec4 o;
void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.) discard; float n=exp(-r*r*34.), al=exp(-r*r*7.)*.30+pow(max(1.-r,0.),3.)*.16; vec3 c=mix(k,vec3(1.),n*.72)*n+k*al; o=vec4(c*a,0.); }`;
const VP = `#version 300 es
in vec2 p; uniform vec4 box; uniform float rot, asp; out vec2 u; void main(){ u=p*.5+.5; u.y=1.-u.y; vec2 l=p*box.zw; float c=cos(rot),s=sin(rot); l=vec2(l.x*c-l.y*s,l.x*s+l.y*c); gl_Position=vec4(box.xy+vec2(l.x,l.y*asp),0.,1.); }`;
const FP = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D tex; uniform float op, ombra; void main(){ vec4 c=texture(tex,u); float s=mix(1.,smoothstep(-.35,.75,dot(u-.5,vec2(.75,-.45))+.32),ombra); o=vec4(c.rgb*c.a*s,c.a)*op; }`;
const GAL = [-0.0548755604, 0.4941094279, -0.867666149, -0.8734370902, -0.44482963, -0.1980763734, -0.4838350155, 0.7469822445, 0.4559837762]; // per colonne
// tinte del cielo secondo l'altezza del Sole
const T = [[4, [0.36, 0.60, 0.72], [0.66, 0.79, 0.80], [0.98, 0.84, 0.62], [0.60, 0.30, 0.06]], [-0.5, [0.17, 0.36, 0.46], [0.45, 0.62, 0.66], [0.95, 0.74, 0.50], [0.62, 0.28, 0.05]], [-4, [0.05, 0.155, 0.225], [0.17, 0.335, 0.39], [0.62, 0.50, 0.36], [0.62, 0.27, 0.05]], [-8, [0.018, 0.066, 0.105], [0.045, 0.135, 0.18], [0.20, 0.255, 0.255], [0.50, 0.21, 0.05]], [-13, [0.011, 0.040, 0.066], [0.020, 0.064, 0.094], [0.052, 0.112, 0.135], [0.12, 0.06, 0.02]], [-18, [0.008, 0.029, 0.050], [0.014, 0.045, 0.070], [0.036, 0.082, 0.104], [0.0, 0.0, 0.0]]];
function tinte(a) { if (a >= T[0][0]) return T[0].slice(1); for (let i = 1; i < T.length; i++) if (a >= T[i][0]) { const k = (T[i - 1][0] - a) / (T[i - 1][0] - T[i][0]); return [1, 2, 3, 4].map((j) => T[i - 1][j].map((x, n) => x + (T[i][j][n] - x) * k)); } return T.at(-1).slice(1); }
const immagine = (src) => new Promise((s, n) => { const i = new Image(); i.onload = () => s(i); i.onerror = n; i.src = src; });

export async function creaCielo(cv, { stelle, via, foto }) {
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: /cattura/.test(location.search) }); if (!gl) throw new Error('WebGL assente');
  const prog = (v, f) => { const P = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const S = gl.createShader(t); gl.shaderSource(S, s); gl.compileShader(S); if (!gl.getShaderParameter(S, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(S)); gl.attachShader(P, S); } gl.linkProgram(P); const U = {}; for (let i = 0; i < gl.getProgramParameter(P, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(P, i).name; U[n] = gl.getUniformLocation(P, n); } return { P, U, a: (n) => gl.getAttribLocation(P, n) }; };
  const pc = prog(VQ, FC), ps = prog(VS, FS), pp = prog(VP, FP);
  const quad = (pr) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.enableVertexAttribArray(pr.a('p')); gl.vertexAttribPointer(pr.a('p'), 2, gl.FLOAT, false, 0, 0); return v; };
  const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); const vc = quad(pc), vp = quad(pp);
  const punti = (dati) => { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, dati, gl.STATIC_DRAW); const e = ps.a('e'), m = ps.a('m'); gl.enableVertexAttribArray(e); gl.vertexAttribPointer(e, 3, gl.SHORT, true, 8, 0); gl.enableVertexAttribArray(m); gl.vertexAttribPointer(m, 2, gl.UNSIGNED_BYTE, true, 8, 6); return { v, b, n: dati.byteLength / 8 }; };
  const [bin, iv] = await Promise.all([fetch(stelle).then((r) => { if (!r.ok) throw new Error('catalogo'); return r.arrayBuffer(); }), immagine(via)]);
  const S = punti(bin), V = punti(new ArrayBuffer(8 * 6)); let nV = 0;
  const texture = (im, mip) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, mip ? gl.CLAMP_TO_EDGE : gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mip) gl.generateMipmap(gl.TEXTURE_2D); return t; };
  const tv = texture(iv, false), F = {}; let W = 1, H = 1, dpr = 1;
  const caricaFoto = () => Object.entries(foto).forEach(async ([k, s]) => { if (F[k] !== undefined) return; F[k] = null; try { const i = await immagine(s); await i.decode?.(); F[k] = { t: texture(i, true), r: i.height / i.width }; } catch { /* senza foto resta il puntino */ } });
  const C = { cam: null, sx: 1, sy: 1, ox: 0, oy: 0 };
  return {
    gl, caricaFoto, foto: F,
    misura(w, h, d) { W = w; H = h; dpr = d; cv.width = Math.round(w * d); cv.height = Math.round(h * d); },
    // pianeti a occhio nudo: [versore equatoriale, magnitudine, indice di colore]
    pianeti(l) { const b = new ArrayBuffer(l.length * 8), D = new DataView(b); l.forEach(([e, m, c], i) => { e.forEach((x, j) => D.setInt16(i * 8 + j * 2, Math.round(x * 32767), true)); D.setUint8(i * 8 + 6, Math.round((m + 1.5) * 20)); D.setUint8(i * 8 + 7, Math.round((c + 0.4) * 100)); }); nV = l.length; gl.bindBuffer(gl.ARRAY_BUFFER, V.b); gl.bufferData(gl.ARRAY_BUFFER, b, gl.DYNAMIC_DRAW); },
    // punto dello schermo (px) di una direzione dell'orizzonte
    proietta(d) { const m = C.cam, x = m[0] * d[0] + m[1] * d[1] + m[2] * d[2], y = m[3] * d[0] + m[4] * d[1] + m[5] * d[2], z = m[6] * d[0] + m[7] * d[1] + m[8] * d[2], k = 2 / (1 + Math.max(z, -0.98)); return [((x * k / C.sx + C.ox) + 1) / 2 * W, (1 - (y * k / C.sy + C.oy)) / 2 * H, z]; },
    camera({ az, alt, fov, ox = 0, oy = 0 }) { const R = Math.PI / 180, a = az * R, h = alt * R, ca = Math.cos(a), sa = Math.sin(a), ch = Math.cos(h), sh = Math.sin(h); C.cam = [-sa, ca, 0, -sh * ca, -sh * sa, ch, ch * ca, ch * sa, sh]; C.sy = 2 * Math.tan(fov * R / 4); C.sx = C.sy * W / H; C.ox = ox; C.oy = oy; },
    disegna({ Q, sole, altSole, via: fv = 1, apri = 3.3, luci = 0, azCupola = 220, tempo = 0, terra = 1, lim, piu = 1, buio = 0, stelle: forza = 1, foto: lista = [] }) {
      const [z, m, o, b] = tinte(altSole).map((c) => c.map((x) => x * (1 - buio))), n = Math.min(1, Math.max(0, (-altSole - 7) / 8)), a = azCupola * Math.PI / 180;
      gl.viewport(0, 0, cv.width, cv.height); gl.disable(gl.BLEND);
      const com = (p) => { gl.useProgram(p.P); gl.uniformMatrix3fv(p.U.cam, false, C.cam); gl.uniform2f(p.U.scala, C.sx, C.sy); gl.uniform2f(p.U.sposta, C.ox, C.oy); gl.uniform1f(p.U.apri, apri); gl.uniform1f(p.U.luci, luci); gl.uniform3f(p.U.asse, Math.cos(a), Math.sin(a), 0); gl.uniform3f(p.U.lato, -Math.sin(a), Math.cos(a), 0); gl.uniform1f(p.U.tempo, tempo); };
      com(pc); const U = pc.U; gl.uniform3fv(U.zen, z); gl.uniform3fv(U.med, m); gl.uniform3fv(U.ori, o); gl.uniform3fv(U.bag, b); gl.uniform3fv(U.sole, sole); gl.uniform1f(U.via, fv * Math.min(1, Math.max(0, (-altSole - 9) / 7)) * (1 - buio)); gl.uniform1f(U.notte, n); gl.uniform1f(U.terra, terra * (1 - buio * 0.9));
      // orizzonte -> equatoriale -> galattico
      const E = [Q[0], Q[1], Q[2], Q[3], Q[4], Q[5], Q[6], Q[7], Q[8]], g = new Float32Array(9); for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) g[c * 3 + r] = GAL[r] * E[c * 3] + GAL[3 + r] * E[c * 3 + 1] + GAL[6 + r] * E[c * 3 + 2];
      gl.uniformMatrix3fv(U.gal, false, g); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tv); gl.uniform1i(U.tex, 0); gl.bindVertexArray(vc); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); com(ps); gl.uniformMatrix3fv(ps.U.ori3, true, Q); gl.uniform1f(ps.U.dpr, dpr); gl.uniform1f(ps.U.lim, lim ?? Math.min(9, Math.max(-2, -altSole * 0.62 - 1.2))); gl.uniform1f(ps.U.piu, piu); gl.uniform1f(ps.U.forza, forza);
      gl.bindVertexArray(S.v); gl.drawArrays(gl.POINTS, 0, S.n); if (nV) { gl.bindVertexArray(V.v); gl.drawArrays(gl.POINTS, 0, nV); }
      if (lista.length) { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(pp.P); gl.uniform1i(pp.U.tex, 0); gl.uniform1f(pp.U.asp, W / H); gl.bindVertexArray(vp); for (const f of lista) { const i = F[f.id]; if (!i || f.op <= 0) continue; gl.bindTexture(gl.TEXTURE_2D, i.t); gl.uniform4f(pp.U.box, f.x / W * 2 - 1, 1 - f.y / H * 2, f.l / W, f.l / W * i.r); gl.uniform1f(pp.U.rot, f.rot || 0); gl.uniform1f(pp.U.op, f.op ?? 1); gl.uniform1f(pp.U.ombra, f.ombra || 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } }
    },
  };
}
