// TENDALUCCIOLA: la stessa foto riaccesa a ogni ora. Quattro piani scontornati, una mappa di luce per le lucciole.
const VERT = `attribute vec2 a; varying vec2 s; void main(){ s = vec2(a.x*.5+.5, .5-a.y*.5); gl_Position = vec4(a,0.,1.); }`;
const FRAG = `precision highp float; varying vec2 s;
uniform sampler2D tBosco,tCampo,tAccesa,tErba,tFronda,tLuce;
uniform vec4 uVista,uFondo,uRiq; uniform vec3 uTinta,uSole; uniform vec2 uPunt,uAsp,uTendaC;
uniform float uEsp,uNebbia,uRaggi,uNotte,uTenda,uT,uErbaH,uErbaY,uFrondaW,uSat,uLato,uAlba;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return n(p)*.55+n(p*2.1+3.)*.3+n(p*4.3+7.)*.15; }
vec3 L(vec3 c){ return pow(max(c,0.),vec3(2.2)); }
void main(){
  vec2 u=uVista.xy+s*uVista.zw, b=uFondo.xy+s*uFondo.zw;
  float vento=sin(uT*.9+b.x*9.)*.0011+sin(uT*1.7+b.y*14.)*.0007;
  vec4 c=texture2D(tCampo,u); vec3 al=mix(L(texture2D(tBosco,b+vec2(vento,vento*.6)).rgb),L(c.rgb),c.a);
  vec2 r=(u-uRiq.xy)/uRiq.zw; vec4 ac=texture2D(tAccesa,clamp(r,0.,1.)); ac.a*=step(0.,r.x)*step(r.x,1.)*step(0.,r.y)*step(r.y,1.)*c.a;
  // foglie in moto: macchie di sole che si spostano
  float macchie=fb(u*uAsp*vec2(5.,6.)+vec2(uT*.03,uT*.05));
  float prof=1.-c.a;
  // erba e fronde davanti
  vec2 e=vec2(s.x*.95+.025+uPunt.x*.012,(s.y-uErbaY)/uErbaH); e.x+=sin(uT*1.1+s.x*11.)*.0035*max(0.,1.-e.y);
  vec4 er=texture2D(tErba,clamp(e,0.,1.)); er.a*=step(0.,e.y);
  vec2 fs=vec2(uLato>0.?1.-s.x:s.x,s.y), fv=fs*vec2(1.,uAsp.y/uAsp.x)/uFrondaW; fv+=vec2(sin(uT*.6+fv.y*3.)*.008+uPunt.x*.02*uLato,sin(uT*.8+fv.x*4.)*.01)+vec2(.04,.04);
  vec4 fr=texture2D(tFronda,clamp(fv,0.,1.)); fr.a*=step(fv.x,1.)*step(fv.y,1.);
  vec3 g=al; float mac=mix(1.,.62+.8*macchie,.55*(1.-uNotte));
  // giorno
  vec3 giorno=g*uEsp*uTinta*mac*(1.+.75*prof*smoothstep(.3,1.,uEsp));
  vec2 q=(s-.5)*uAsp; vec2 so=uSole.xy*uAsp*.5; vec2 dd=q-so; float an=atan(dd.y,dd.x);
  float ra=fb(vec2(an*7.,uT*.05))*fb(vec2(an*17.+4.,uT*.03+2.)); ra=smoothstep(.16,.5,ra)*exp(-length(dd)*uSole.z)*uRaggi;
  float neb=fb(vec2(u.x*3.+uT*.02,u.y*7.))*smoothstep(.12,.55,u.y)*smoothstep(1.05,.62,u.y)*uNebbia*(.35+.65*prof);
  vec3 calda=uTinta*uEsp;
  giorno+=calda*vec3(1.,.97,.66)*(ra*(.16+.2*prof)+neb*.24);
  // notte: luce delle lucciole e della tenda sulla stessa foto
  vec3 lu=texture2D(tLuce,u).rgb; vec2 ld=(u-uTendaC)*uAsp/vec2(uVista.z/uVista.z,1.); float fal=exp(-dot(ld,ld)*vec2(5.2,1.).x);
  vec3 notte=g*(lu.r*1.9)*vec3(.62,1.,.17)+g*fal*uTenda*vec3(1.05,.5,.13)*.95;
  vec3 col=giorno+notte*uNotte;
  col=mix(col,L(ac.rgb)*1.08,ac.a*uTenda*uNotte);
  vec3 ge=L(er.rgb); vec3 ce=ge*uEsp*uTinta*.86+ge*(lu.r*1.3)*vec3(.62,1.,.17)*uNotte+calda*neb*.2; col=mix(col,ce,er.a);
  vec3 gf=L(fr.rgb); col=mix(col,gf*uEsp*uTinta*1.05,fr.a*.96);
  float gr=dot(col,vec3(.21,.72,.07)); col=mix(vec3(gr),col,uSat);
  col*=1.-.32*dot(q/uAsp*1.35,q/uAsp*1.35);
  col=col/(1.+max(vec3(0.),col-.72)*.8);
  gl_FragColor=vec4(pow(clamp(col*uAlba,0.,1.),vec3(1./2.2))+(h(s*913.+uT)-.5)*.008,1.);
}`;

export function creaScena(cv, verticale) {
  const gl = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  if (!gl) return null;
  const sh = (t, x) => { const o = gl.createShader(t); gl.shaderSource(o, x); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(p); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  const U = {}, u = (n) => (U[n] ??= gl.getUniformLocation(p, n));
  const nomi = ['tBosco', 'tCampo', 'tAccesa', 'tErba', 'tFronda', 'tLuce'], k = verticale ? '-p' : '';
  const file = [`bosco${k}`, `campo${k}`, `accesa${k}`, `erba${k}`, 'fronda'];
  const tex = nomi.map((n, i) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.uniform1i(u(n), i); return t; });
  const S = { ok: true, v: {} };
  S.carica = () => Promise.all(file.map(async (f, i) => { const im = new Image(); im.src = `media/${f}.webp`; await im.decode(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); }));
  S.luce = (c) => { gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, tex[5]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); };
  S.misura = (w, h) => { if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h); };
  S.disegna = (v) => { for (const n in v) { const x = v[n], l = u(n); if (typeof x === 'number') gl.uniform1f(l, x); else gl[`uniform${x.length}f`](l, ...x); } gl.drawArrays(gl.TRIANGLES, 0, 3); };
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); S.ok = false; document.documentElement.classList.remove('gl'); });
  return S;
}
