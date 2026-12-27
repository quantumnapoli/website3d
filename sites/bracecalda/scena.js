// La finestra ghiacciata, la stanza e la stufa: tutto in un solo shader, con le foto vere e la ripresa vera del fuoco.
// Unità: u = 1/500 della larghezza della foto. Lo sportello è un pannello con spessore che gira sui cardini; dietro c'è il focolare.
const VS = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a,0.,1.); }`;
const FS = `#version 300 es
precision highp float;
uniform vec2 R, E; uniform float D, F, T, heat, fire, theta, melt, vetro, brucia, neve, ombra, dpr;
uniform sampler2D tStanza, tStufa, tPorta, tFuoco, tBrina, tNome;
out vec4 o;
const vec2 HX = vec2(265.2, 349.6), HY = vec2(352.8, 497.);
const vec4 BOCCA = vec4(270., 371., 345.5, 474.), GL = vec4(274.6, 374.6, 340.8, 466.2);
const float PF = 46.;
const vec3 CALDO = vec3(1., .47, .16);
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float rq(vec2 p, vec4 r, float k){ vec2 c=(r.xy+r.zw)*.5, b=(r.zw-r.xy)*.5-k, q=abs(p-c)-b; return length(max(q,0.))+min(max(q.x,q.y),0.)-k; }
vec3 fuoco(vec2 uv, float lod){ vec3 v = textureLod(tFuoco, clamp(uv, .004, .996), lod).rgb; return v*v; }
/* il focolare visto dal punto dell'occhio lungo d (z verso il fondo) */
vec3 focolare(vec2 d){
  float sb = D + PF; vec2 P = E + d*sb; float s = sb; vec3 n = vec3(0.); float lato = 0.;
  vec4 B = vec4(262.,366.,353.,473.);
  if(P.x < B.x){ s = (B.x-E.x)/d.x; lato = 1.; } if(P.x > B.z){ s = (B.z-E.x)/d.x; lato = 1.; }
  vec2 Q = E + d*s;
  if(Q.y > B.w){ s = (B.w-E.y)/d.y; lato = 2.; } if(Q.y < B.y){ s = (B.y-E.y)/d.y; lato = 3.; }
  Q = E + d*s; float z = clamp((s - D)/PF, 0., 1.); /* 0 bocca, 1 fondo */
  vec2 uv = vec2((P.x-307.)/116.+.5, (P.y-366.5)/105.5);
  float su = 1. - uv.y, alto = smoothstep(fire*1.55+.02, fire*1.0-.34, su + .12*(n2(vec2(uv.x*5., T*1.7))-.5));
  vec3 v = fuoco(uv, 0.); v = mix(vec3(.05,.016,.006), v, smoothstep(.0,.09,su)); float L = dot(v, vec3(.4,.5,.1));
  vec3 c = v*mix(.10, 1.22, alto)*(.45+.65*fire) + v*vec3(.5,.22,.1)*(1.-alto)*.4;
  if(lato > .5){
    vec2 g = lato < 1.5 ? vec2(z*3., Q.y*.05) : vec2(Q.x*.05, z*3.);
    float gr = texture(tBrina, g*.31).b*.5+.55; vec3 luce = fuoco(vec2(lato<1.5 ? (P.x<307.?.12:.88) : clamp((Q.x-254.)/106.,.05,.95), .55), 6.);
    float fila = floor(Q.y/17.); float gg = 1.; if(lato < 1.5){ vec2 m = vec2(fract(z*1.6+fila*.5), fract(Q.y/17.)); m = min(m,1.-m)*vec2(29.,17.); gg = .35+.65*smoothstep(.25,.8,min(m.x,m.y)); gg *= .8+.35*h21(vec2(fila,floor(z*1.6+fila*.5))); }
    c = vec3(.50,.40,.33)*gr*gg*(luce*.95*fire + CALDO*.07*fire + .008)*(.12+.88*z*z);
    if(lato > 1.5 && lato < 2.5) { float br = n2(vec2(Q.x*.62,z*26.))*.55 + n2(vec2(Q.x*1.7+9.,z*70.))*.30 + n2(vec2(Q.x*4.3,z*170.))*.15; c = c*.25 + vec3(.10,.085,.08)*br*fire*(.3+z) + vec3(1.,.27,.05)*pow(smoothstep(.48,.80,br),1.6)*(.25+.75*z)*.75*fire; }
  }
  return c;
}
vec3 stanza(vec2 u){ return texture(tStanza, vec2(u.x/500., u.y/749.2)).rgb; }
void main(){
  vec2 px = vec2(gl_FragCoord.x, R.y-gl_FragCoord.y), sc = px/R; float mn = min(R.x,R.y);
  /* vetro ghiacciato, davanti a tutto */
  float zv = 1. + vetro*2.6; vec2 pv = (px - R*vec2(.5,.52))/zv + R*vec2(.5,.52);
  vec2 bu = pv/max(R.x, R.y*1.6)*vec2(1.,1.6)*(R.x<R.y?1.5:1.) + vec2(.03,.05);
  vec2 q = vec2(1./2048., 1./1280.)*1.5; vec3 b = texture(tBrina, bu).rgb;
  vec2 gr = vec2(texture(tBrina,bu+vec2(q.x,0)).r-texture(tBrina,bu-vec2(q.x,0)).r, texture(tBrina,bu+vec2(0,q.y)).r-texture(tBrina,bu-vec2(0,q.y)).r);
  vec2 nu = pv/R; vec4 nm = (nu.x>0.&&nu.x<1.&&nu.y>0.&&nu.y<1.) ? texture(tNome, nu) : vec4(0.);
  float lw = max(.06, fwidth(nm.r)*.8), let = smoothstep(.49-lw,.49+lw,nm.r), traccia = nm.g, scudo = nm.b;
  vec2 d0 = (px - R*.5)/F, u0 = E + d0*D;
  float respiro = .035*sin(T*.7);
  float buco = 1. - smoothstep(.55+respiro, 1.5, length((u0-vec2(307.,436.))/(vec2(74.,96.)*(.82+melt*1.1))));
  float forte = smoothstep(.55,1.,scudo); float M = buco*1.55*(1.-forte) + melt*1.05*(1.-scudo*.72)*(1.-forte*.9) + traccia*1.3 + vetro*1.2;
  float ghiaccio = smoothstep(0., .34, b.g*.62 + .52 - M)*(1.-let)*(1.-smoothstep(.55,1.,vetro));
  float orlo = smoothstep(.10,.42,nm.r)*(1.-let)*(1.-vetro);
  /* occhio */
  vec2 pr = px + gr*ghiaccio*70.*dpr + (let>0.? vec2(0.) : vec2(0.));
  vec2 d = (pr - R*.5)/F, u = E + d*D;
  vec3 c = vec3(0.); float amb = mix(.35, .50, heat); vec3 tinta = mix(vec3(.46,.68,1.06), vec3(1.22,.80,.50), smoothstep(.1,.95,heat));
  float fl = .9 + .1*sin(T*9.)*sin(T*5.3+1.) + .08*n2(vec2(T*4.,1.));
  bool dentro = D < 1.;
  if(!dentro){
    vec3 f = stanza(u); vec2 su = (u-vec2(245.,335.))/vec2(120.,270.);
    if(su.x>0.&&su.x<1.&&su.y>0.&&su.y<1.){ float m = smoothstep(0.,.04,min(min(su.x,1.-su.x),min(su.y,1.-su.y))); f = mix(f, texture(tStufa, su).rgb, m); }
    f *= f;                                                        /* luce lineare, circa */
    float corpo = step(rq(u, vec4(255.,346.,359.,592.), 5.), 0.); float tubo = step(abs(u.x-306.), 23.)*step(u.y, 348.);
    float dist = length((u-vec2(307.,440.))*vec2(1.,.82));
    float bagno = exp(-max(0.,dist-34.)/74.)*fire*fl; float pav = smoothstep(552.,575.,u.y)*exp(-abs(u.x-307.)/90.)*exp(-max(0.,u.y-575.)/70.)*fire*fl;
    vec3 luce = tinta*amb*amb*2.0 + CALDO*(bagno*(corpo>.5 ? .30 : 1.0)*(1.+theta*.22) + pav*2.4);
    if(corpo>.5 && u.y>503.) luce += CALDO*fire*fl*.35*exp(-(u.y-503.)/30.);
    c = f*luce;
    float curva = 3.8*(1.-pow((u.x-307.4)/42.2,2.));
    /* dietro lo sportello: battuta di ghisa e focolare */
    vec3 dietro = c; float inVano = step(HX.x,u.x)*step(u.x,HX.y)*step(HY.x,u.y)*step(u.y,HY.y+curva);
    if(inVano>.5 && theta>.0005){
      float bq = rq(u, BOCCA, 5.); vec3 gh = vec3(.030,.032,.038)*(.7+.6*texture(tBrina,u*.07).b)*luce*1.7;
      gh += CALDO*fire*fl*.30*exp(-max(bq,0.)/3.2) + vec3(.02)*smoothstep(1.2,.0,abs(bq-6.5)); gh *= .45+.55*smoothstep(0.,3.,min(min(u.x-HX.x,HX.y-u.x),u.y-HY.x));
      dietro = bq < 0. ? focolare(d) : gh;
      if(bq<0.) dietro *= .35+.65*smoothstep(0.,-3.,bq);
    }
    /* sportello: faccia esterna, faccia interna, costa */
    float cs = cos(theta), sn = sin(theta), w = HX.y-HX.x, sp = 5.; float best = 1e6; int chi = 0; vec2 h = vec2(0.);
    if(theta < .0005){ if(inVano>.5){ chi = 1; h = vec2(u.x-HX.x, u.y); } }
    else {
      float a = (E.x + d.x*D - HX.x)/(cs + d.x*sn), s = D - a*sn; float y = E.y + d.y*s; if(a>0.&&a<w&&s>1.&&y>HY.x&&y<HY.y+3.8*(1.-pow((a-42.2)/42.2,2.))){ best = s; chi = 1; h = vec2(a,y); }
      vec2 O = vec2(HX.x + sp*sn, -sp*cs); a = (E.x + d.x*(D-O.y) - O.x)/(cs + d.x*sn); s = D-O.y-a*sn; y = E.y + d.y*s;
      if(a>0.&&a<w&&s>1.&&s<best&&y>HY.x&&y<HY.y+3.8*(1.-pow((a-42.2)/42.2,2.))){ best = s; chi = 2; h = vec2(a,y); }
      O = vec2(HX.x + w*cs, w*sn); a = (E.x + d.x*(D-O.y) - O.x)/(-sn + d.x*cs); s = D-O.y-a*cs; y = E.y + d.y*s;
      if(a<0.&&a>-sp&&s>1.&&s<best&&y>HY.x&&y<HY.y){ best = s; chi = 3; h = vec2(a,y); }
    }
    if(inVano>.5) c = dietro;
    if(chi>0){
      vec2 pu = vec2(HX.x+h.x, h.y); float g = rq(pu, GL + vec4(0,0,0,4.2*(1.-pow((pu.x-307.7)/33.,2.))-1.), 2.5); float ve = smoothstep(.35,-.35,g);
      vec3 pt = textureLod(tPorta, (pu-vec2(258.,346.))/vec2(99.,159.), chi==3?6.:0.).rgb; pt *= pt;
      if(chi==1){
        vec3 lp = tinta*amb*amb*2.0*(1.-.35*sn) + CALDO*bagno*.3; vec3 met = pt*lp + CALDO*fire*fl*.16*exp(-max(g,0.)/3.)*(1.-sn);
        vec3 sotto = theta<.0005 ? focolare(d) : c; float rif = dot(pt,vec3(.33));
        sotto = sotto*(theta<.0005?.96:.8) + rif*tinta*amb*amb*(.42-.3*fire)*(1.-.6*fire);
        c = mix(met, sotto, ve);
      } else if(chi==2){
        vec3 met = vec3(.045,.046,.052)*(.6+.7*texture(tBrina,pu*.05).b)*(tinta*amb*1.2) + CALDO*vec3(1.,.9,.8)*fire*fl*.16*smoothstep(1.6,.4,abs(h.x-20.)/40.);
        met *= .7+.3*smoothstep(0.,2.5,min(min(h.x,w-h.x),min(pu.y-HY.x,HY.y+2.-pu.y))); met += CALDO*fire*.10*smoothstep(1.,.0,abs(g-4.));
        c = mix(met, c*.82+CALDO*.03*fire, ve);
      } else c = vec3(.10,.105,.12)*(tinta*amb*1.6)*(.6+.4*smoothstep(-sp,0.,h.x)) + CALDO*fire*.05;
    }
  } else c = focolare(d);
  c = c/(1.+max(c-.60,0.)*.75); c = pow(max(c,0.), vec3(.5));
  c *= 1. - ombra*smoothstep(.75,.0,R.x<R.y ? 1.-sc.y : sc.x)*.82;
  /* le lettere pulite col dito, poi la brina */
  c = mix(c, c*mix(vec3(.62,.68,.78), vec3(.40,.235,.17), smoothstep(.12,.8,heat)), let*(1.-vetro));
  vec2 nl = normalize(vec2(-.5,-.8)); float ril = dot(gr, -nl);
  vec3 ice = mix(vec3(.60,.735,.83), vec3(.955,.985,1.), clamp(b.r*1.15+.12+(b.b-.5)*.18,0.,1.)) + ril*1.1; float alone = exp(-length((u0-vec2(307.,430.))/vec2(1.,1.15))/70.)*fire*fl;
  ice += vec3(.42,.16,-.06)*alone*1.1; ice = mix(ice, ice*vec3(1.05,.98,.92), heat*.6);
  c = mix(c, ice, clamp(ghiaccio*(.80+.2*b.r+.16*scudo),0.,1.));
  c += orlo*(.10 + .35*max(0.,ril*4.))*vec3(.8,.9,1.)*(1.-heat*.5);
  float bordo = smoothstep(.0,.5,ghiaccio)*(1.-smoothstep(.5,1.,ghiaccio)); c += bordo*vec3(.10,.13,.15)*(1.-vetro);
  /* neve fuori, davanti al vetro */
  if(neve>.01){ for(int i=0;i<3;i++){ float k = float(i), z = 9. - k*2.6; vec2 p = px/mn*z; p.y -= T*(.55+k*.22); p.x += sin(T*.3+k*2.)*.35 + p.y*.10*(k-1.); vec2 id = floor(p); vec2 fr = fract(p)-.5; float r = h21(id+k*17.); vec2 of = (vec2(h21(id+3.1+k),h21(id+7.7+k))-.5)*.7; float rag = (.035+.05*h21(id+9.))*(.8+k*.35); float ff = smoothstep(rag, rag*.25, length(fr-of))*step(.62,r); c = mix(c, vec3(1.), ff*(.5+.2*k)*neve); } }
  /* le fiamme si aprono sulla stanza calda */
  float al = 1.; if(brucia>0.){ vec2 k = (sc-.5)*vec2(R.x/R.y,1.)*(R.x<R.y?1.2:1.); vec2 kk = sc*vec2(R.x/R.y,1.); kk.x += .05*sin(kk.y*9.+T*2.); float dd = length(k*vec2(.75,1.))*.9 + (n2(vec2(kk.x*6., kk.y*2.6+T*1.5))-.5)*.36 + (n2(vec2(kk.x*17., kk.y*6.+T*3.))-.5)*.20 + (n2(vec2(kk.x*42., kk.y*15.+T*5.))-.5)*.08; float t = brucia*1.75-.42; al = smoothstep(t-.004, t+.016, dd); float br = smoothstep(t+.13, t+.0, dd)*min(1.,brucia*4.); c = mix(c, vec3(1.,.42,.08), br*.55); c = mix(c, vec3(1.,.90,.58), smoothstep(t+.045, t, dd)*min(1.,brucia*4.)); }
  c += (h21(px+fract(T)*61.)-.5)*.016;
  o = vec4(clamp(c,0.,1.)*al, al);
}`;

export function creaScena(cv, { video, mobile }) {
  const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' }); if (!gl) return null;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const la = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(la); gl.vertexAttribPointer(la, 2, gl.FLOAT, false, 0, 0);
  const U = {}, u = (n) => U[n] ?? (U[n] = gl.getUniformLocation(pr, n));
  const nomi = ['tStanza', 'tStufa', 'tPorta', 'tFuoco', 'tBrina', 'tNome'], tex = nomi.map((n, i) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([30, 40, 55, 255])); gl.uniform1i(u(n), i); return t; });
  const metti = (i, src, wrap, mip) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mip) gl.generateMipmap(gl.TEXTURE_2D); };
  const img = (s) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; });
  const pronta = Promise.all([['media/stanza.webp', 0, gl.MIRRORED_REPEAT], ['media/stufa.webp', 1, gl.CLAMP_TO_EDGE], ['media/sportello.webp', 2, gl.CLAMP_TO_EDGE], ['media/fuoco.jpg', 3, gl.CLAMP_TO_EDGE], ['media/brina.webp', 4, gl.MIRRORED_REPEAT]].map(async ([s, i, w]) => metti(i, await img(s), w, true)));
  let W = 1, H = 1, dpr = 1, scala = 1, ultimo = -1, sw = 0;
  const S = {
    gl, pronta,
    misura(w, h) { dpr = Math.min(devicePixelRatio || 1, mobile ? 1.5 : 1.6) * scala; W = w; H = h; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); gl.viewport(0, 0, cv.width, cv.height); },
    qualita(v) { if (v !== scala) { scala = v; S.misura(W, H); } }, get scala() { return scala; },
    nome(c) { metti(5, c, gl.CLAMP_TO_EDGE, false); },
    disegna(s) {
      if (video.readyState >= 2 && video.currentTime !== ultimo) { ultimo = video.currentTime; metti(3, video, gl.CLAMP_TO_EDGE, true); }
      gl.uniform2f(u('R'), cv.width, cv.height); gl.uniform2f(u('E'), s.x, s.y); gl.uniform1f(u('dpr'), dpr); gl.uniform1f(u('F'), s.F * dpr);
      for (const k of ['D', 'T', 'heat', 'fire', 'theta', 'melt', 'vetro', 'brucia', 'neve', 'ombra']) gl.uniform1f(u(k), s[k]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
  return S;
}
