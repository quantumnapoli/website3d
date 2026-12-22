// Shader del cielo di BOTTO. Tutte le traiettorie sono analitiche: posizione = f(tempo dallo scoppio).

// ---------- fisica comune a scie e brace ----------
export const FISICA = /* glsl */`
uniform float uAge, uSeed, uR, uTime, uRise, uPx, uMinPx, uNT, uHold, uW, uGrav, uLuce;
uniform int uKind;
uniform vec3 uO, uL, uC1, uC2, uC3;
uniform mat3 uRot;
uniform mat4 uVP;
uniform vec2 uRes;
uniform highp sampler2D uTgt;

float h1(float n){ return fract(sin(mod(n, 971.3) * 12.9898 + uSeed * 4.137) * 43758.5453); }
float D(float t, float k){ return (1. - exp(-k * t)) / k; }           // spazio percorso con resistenza dell'aria
float G(float t, float k, float g){ return -g / k * (t - D(t, k)); }  // caduta con resistenza dell'aria

struct S { float b; float d; float tr; float w; float dec; float I; };

S info(float id, vec4 r){
  if(uKind==0){ bool p = r.w < .24; return S(0., (p ? 1.35 : 1.75) + .85*r.x, .62, .16, 3.7, p ? 1.5 : 1.9); }
  if(uKind==1) return S(0., 3.4 + 2.1*r.x, 2.0, .13, 1.35, 1.75);
  if(uKind==2) return S(0., 1.8 + 1.4*r.x, 1.5, .16, 1.6, .55);
  if(uKind==3) return S(0., 1.6 + .75*r.x, .62, .13, 3.6, 1.0);
  if(uKind==4) return S(0., 1.8 + .6*r.x, .6, .16, 3.6, 2.1);
  if(uKind==5){ float b = max(abs(r.y - .5) * .9, 0.) + r.z*4.4 ; return S(b, b + 2.3 + 1.6*r.x, 1.5, .13, 1.25, 1.15); }
  if(uKind==6){ float b = r.z * 4.8; return S(b, b + .75 + .75*r.x, .34, .13, 3.8, 1.7); }
  return S(0., uHold + 1.1 + 1.7*r.x, .3, .19, 6., 1.7);
}

vec3 ramo(float a, float n){ // direzione di un braccio, distribuita sulla sfera e ruotata dal seme
  float y = 1. - 2. * (a + .5) / n, f = a * 2.39996 + uSeed;
  return vec3(cos(f), 0., sin(f)) * sqrt(max(0., 1. - y*y)) + vec3(0., y, 0.);
}

vec3 P(float id, vec3 dir, vec4 r, float t, S s){
  vec3 d = uRot * dir;
  if(uKind==0){
    float k = 2.3, R = uR * (r.w < .24 ? .42 : 1.) * (.9 + .17*r.y);
    return uO + d * R * k * D(t, k) + vec3(0., G(t, k, 8.5*uGrav), 0.);
  }
  if(uKind==1){
    float k = 1.15, R = uR * (.72 + .36*r.y);
    d = normalize(d + vec3(0., .34, 0.));
    return uO + d * R * k * D(t, k) + vec3(0., G(t, k, 14.5*uGrav), 0.);
  }
  if(uKind==2){
    float a = mod(id, 15.);
    float az = a * 2.51327 + uSeed + h1(a + 4.) * .22, el = a > 13.5 ? 1.3 : mod(a, 3.) < 1. ? .16 : mod(a, 3.) < 2. ? .52 : .9;
    vec3 b = vec3(cos(az) * cos(el), sin(el), sin(az) * cos(el));
    vec3 j = (vec3(r.x, r.y, r.z) - .5) * .11;
    float k = 1.6, R = uR * 1.3 * (.9 + .14*h1(a)) * (1. - .34*r.z*r.z);
    return uO + (b + j) * R * k * D(t, k) + vec3(0., G(t, k, 25.*uGrav), 0.);
  }
  if(uKind==3){
    float a = mod(id, 18.), sub = mod(floor(id / 18.), 4.);
    vec3 b = ramo(a, 18.);
    float k = 1.9, R = uR * .82 * (.92 + .16*h1(a + 3.)), ts = .72 + .16*h1(a + 9.);
    vec3 e1 = normalize(cross(b, vec3(.31, .9, .27))), e2 = cross(b, e1);
    float q = h1(a + 21.) * 1.57;
    vec3 c = sub < 1. ? e1 : sub < 2. ? -e1 : sub < 3. ? e2 : -e2;
    c = c * cos(q) + cross(b, c) * sin(q);
    float dt = max(0., t - ts);
    vec3 p = uO + b * R * k * D(min(t, ts), k) + b * R * k * exp(-k*ts) * D(dt, k*1.6);
    c = normalize(c + (vec3(r.x, r.y, r.w) - .5) * .22);
    p += c * uR * (.40 + .16*r.y) * 3. * D(dt, 3.);
    p.y -= 5. * uGrav * dt * dt * .9;
    return p + vec3(0., G(t, k, 8.*uGrav), 0.);
  }
  if(uKind==4){
    float a = mod(id, 3.), th = r.x * 6.28318;
    vec3 n = normalize(vec3(h1(a+1.)-.5, .55 + .5*h1(a+2.), (h1(a+5.)-.5)*1.4 + .35));
    vec3 e1 = normalize(cross(n, vec3(0., .2, 1.))), e2 = cross(n, e1);
    float k = 2.2, R = uR * (a < 1. ? 1.06 : a < 2. ? .74 : .42) * (.985 + .03*r.y);
    return uO + (e1*cos(th) + e2*sin(th)) * R * k * D(t, k) + vec3(0., G(t, k, 7.*uGrav), 0.);
  }
  if(uKind==5){
    float x = (r.y - .5), tt = t - s.b, k = 1.25;
    vec3 p = uO + vec3(x * uW, 4.*(x*x*4. - 1.), (r.w - .5)*2.);
    p += vec3(dir.x*2.6, dir.y*1.6 + .8, dir.z*2.6) * D(tt, k);
    return p + vec3(0., G(tt, k, 17.*uGrav), 0.);
  }
  if(uKind==6){
    float tt = t - s.b, a = mod(id, 4.) * 1.5708 + s.b * (3.2 + min(s.b, 2.) * 1.3) + uSeed, k = 2.1;
    vec3 e = vec3(cos(a), sin(a), 0.), tg = vec3(sin(a), -cos(a), 0.);
    vec3 p = uO + e * uR * .16 + (tg * (.86 + .28*r.y) + e * (.12 + .2*r.w) + vec3(dir.xy*.05, dir.z*.12)) * uR * k * D(tt, k);
    return p + vec3(0., G(tt, k, 10.*uGrav), 0.);
  }
  // parole e forme: ogni scintilla ha il suo posto
  float it = mod(id, max(uNT, 1.));
  vec4 T = texelFetch(uTgt, ivec2(int(mod(it, 64.)), int(floor(it / 64.))), 0);
  float k = 3.3 + r.y*.9, a = (1. - exp(-k * t));
  vec3 g = T.xyz + (vec3(r.x, r.y, r.z) - .5) * uW;
  vec3 p = mix(uO, g, a);
  p.y += sin(a * 3.14159) * (r.w - .3) * 5.;
  float tt = max(0., t - uHold - T.w * .55 - r.z * .5), k2 = 1.3;
  p += dir * 5. * D(tt, k2);
  p.y += G(tt, k2, 15.*uGrav);
  return p;
}

vec3 risale(float s){ // salita dal mare al punto toccato: parte forte e rallenta
  float e = 1. - pow(1. - clamp(s, 0., 1.), 1.75);
  vec3 p = mix(uL, uO, e);
  p.x += sin(s * 9. + uSeed) * .35 * s;
  return p;
}

vec3 colore(float id, vec4 r, float f, float t, S s){
  vec3 c = uC1;
  if(uKind==0){
    c = r.w < .24 ? uC3 : mix(uC1, uC2, smoothstep(.42, .56, f + r.y*.06));
  } else if(uKind==1 || uKind==2){
    c = mix(uC1, vec3(1., .30, .06), smoothstep(.35, 1., f)); if(uKind==2 && r.w > .8) c = uC2;
  } else if(uKind==3){
    c = t < .8 ? uC1 : uC2;
  } else if(uKind==4){
    float a = mod(id, 3.); c = a < 1. ? uC1 : a < 2. ? uC2 : uC3;
  } else if(uKind==5){
    c = mix(uC1, uC2, smoothstep(.25, .9, f));
  } else if(uKind==6){
    c = mix(mod(id, 2.) < 1. ? uC1 : uC2, uC3, smoothstep(.5, 1., f)*.6);
  } else {
    c = mix(uC1, uC2, smoothstep(.0, .8, (t - uHold) / 1.4));
  }
  float caldo = uKind==7 ? smoothstep(.0, .5, t) : smoothstep(0., .2, f);
  return mix(vec3(1.35, 1.25, 1.1), c, caldo);
}
`;

// ---------- scie: nastro lungo la traiettoria, luce che decade dietro la testa ----------
export const SCIA_V = /* glsl */`
attribute vec3 aDir; attribute vec4 aR;
varying vec3 vC; varying vec2 vS;
${FISICA}
void fuori(){ gl_Position = vec4(3., 3., 2., 1.); vC = vec3(0.); vS = vec2(0.); }
void main(){
  float id = float(gl_InstanceID), u = position.x, side = position.y, cap = position.z;
  vec3 p, q; float I, w; vec3 c;
  if(id < 3.){                                   // stella che sale
    if(uRise < .05){ fuori(); return; }
    bool pal = uKind==2; float tl = uAge + uRise, fine = uRise * (pal ? .99 : .84), th = min(tl, fine), tt = max(tl - (pal ? 1.7 : .5), 0.);
    if(tl <= 0. || tt >= th){ fuori(); return; }
    float t = mix(th, tt, u);
    p = risale(t / uRise); q = risale(t / uRise + .02);
    float r = h1(id + floor(uTime * 30.));
    I = 1.5 * exp(-(tl - t) * (pal ? 1.9 : 7.)) * (.6 + .5*r) * (pal ? .7 : 1. - .7*smoothstep(.5, 1., th / fine)); w = pal ? .24 : .17; c = vec3(1., .72, .38);
  } else {
    S s = info(id, aR);
    float th = min(uAge, s.d), tt = max(uAge - s.tr, s.b);
    if(uAge <= s.b || tt >= s.d){ fuori(); return; }
    float t = mix(th, tt, u);
    p = P(id, aDir, aR, t, s); q = P(id, aDir, aR, t + .02, s);
    float f = clamp((t - s.b) / (s.d - s.b), 0., 1.);
    float fl = step(.42, h1(floor((uTime + aR.y*3.) * 15.) + id * 1.7));
    float spegne = uKind==1 ? 1. - smoothstep(.55, 1., f) : 1. - smoothstep(.74, 1., f);
    I = s.I * exp(-(uAge - t) * s.dec) * smoothstep(0., .05, t - s.b + .012) * spegne;
    I *= mix(1., .25 + 1.5*fl, smoothstep(.55, .85, f) * (uKind==7 ? .5 : .8));
    I *= .55 + .9 * aR.z * aR.z + .25;
    if(uKind==3 && t < .8) I *= .6;
    if(uKind==7) I *= (.72 + .5 * h1(id + floor(uTime * 9. + aR.x * 5.))) * (1. + .7 * smoothstep(.7, 1.6, t));
    // allo scoppio le scintille si sovrappongono tutte: la luce sale con gradualità
    if(uKind<5) I *= .22 + .78 * smoothstep(0., .34, uAge);
    w = s.w * (.75 + .6*aR.w); c = colore(id, aR, f, t, s);
    I *= smoothstep(-.6, .8, p.y);
    vec4 h = uVP * vec4(P(id, aDir, aR, th, s), 1.);
    if(h.w < 5.){ fuori(); return; }
    I *= smoothstep(5., 22., h.w);
  }
  vec4 a = uVP * vec4(p, 1.), b = uVP * vec4(q, 1.);
  vec2 d = (b.xy / b.w - a.xy / a.w) * uRes; float l = length(d);
  d = l > 1e-4 ? d / l : vec2(0., 1.);
  float px = w * uPx / a.w, wp = clamp(px, uMinPx, 7.);
  I *= clamp(px / wp, .35, 1.6) ; if(px > wp) I *= .8;
  float k = mix(1., .34, sqrt(u));
  vec2 off = (vec2(-d.y, d.x) * side - d * cap) * wp * k * 2.4;
  a.xy += off / uRes * a.w * 2.;
  gl_Position = a;
  vC = c * I * uLuce; vS = vec2(side, cap);
}`;
export const SCIA_F = /* glsl */`
varying vec3 vC; varying vec2 vS;
void main(){
  float r = dot(vS, vS); if(r > 1.) discard;
  float core = exp(-r * 9.), alo = exp(-r * 2.6) * (1. - r) * .32;
  float l = max(vC.r, max(vC.g, vC.b));
  gl_FragColor = vec4(vC * (core * 1.5 + alo) + vec3(l) * core * core * .16, 1.);
}`;

// ---------- brace: punti lasciati lungo la scia, che cadono e sfarfallano ----------
export const BRACE_V = /* glsl */`
attribute vec4 aR;
varying vec3 vC;
${FISICA}
void fuori(){ gl_Position = vec4(3., 3., 2., 1.); gl_PointSize = 1.; vC = vec3(0.); }
void main(){
  float id = float(gl_VertexID);
  vec3 p, c; float I, w = .15;
  vec3 dr = vec3(h1(id*1.3 + 1.), h1(id*2.1 + 2.), h1(id*3.7 + 3.)) - .5;
  float st = step(.4, h1(floor(uTime * 16. + aR.z * 11.) + id * 1.9));
  if(id < 64.){
    if(uRise < .05){ fuori(); return; }
    float tl = uAge + uRise, tb = aR.x * uRise * .84, dt = tl - tb, vita = .35 + .8*aR.y;
    if(dt < 0. || dt > vita){ fuori(); return; }
    p = risale(tb / uRise) + dr * dt * 3.2; p.y -= 4. * dt * dt;
    I = 1.1 * exp(-dt * 4.) * (.3 + st); c = vec3(1., .66, .3);
  } else {
    S s = info(id, aR);
    float tb, vita, len = s.d - s.b;
    if(uKind==0){ tb = s.b + len * mix(.78, 1.04, aR.y); vita = .12 + .3*aR.x; }
    else if(uKind==1){ tb = s.b + len * mix(.05, .92, aR.y); vita = .5 + 1.2*aR.w; }
    else if(uKind==2){ tb = s.b + len * mix(.03, .8, aR.y*aR.y); vita = .4 + 1.1*aR.w; }
    else if(uKind==7){ float giro = .55 + .5*aR.x; tb = aR.y*giro + floor(max(0., uAge - aR.y*giro) / giro) * giro; vita = min(giro, .3 + .6*aR.w); if(tb < .45 || tb > s.d){ fuori(); return; } }
    else { tb = s.b + len * mix(.1, .95, aR.y); vita = .3 + .5*aR.w; }
    float dt = uAge - tb;
    if(dt < 0. || dt > vita){ fuori(); return; }
    p = P(id, position, aR, tb, s) + dr * dt * (uKind==1 ? 2.4 : uKind==7 ? 6.5 : 4.);
    p.y -= (uKind==1 ? 3.2 : 4.5) * dt * dt + 1.2 * dt;
    float f = clamp((tb - s.b) / len, 0., 1.);
    c = uKind==0 ? vec3(1., .93, .8) : mix(colore(id, aR, f, tb, s), vec3(1., .5, .16), clamp(dt / vita, 0., 1.) * .6);
    I = (uKind==0 ? 2.4 : 1.7) * (1. - dt / vita) * (.12 + 1.25*st) * smoothstep(-.4, 1., p.y);
    if(uKind<5) I *= .25 + .75 * smoothstep(0., .34, uAge);
  }
  vec4 a = uVP * vec4(p, 1.);
  if(a.w < 8.){ fuori(); return; }
  float px = w * uPx / a.w, wp = clamp(px, uMinPx * .9, 5.);
  gl_Position = a; gl_PointSize = wp * 5.;
  vC = c * I * clamp(px / wp, .4, 1.) * uLuce;
}`;
export const BRACE_F = /* glsl */`
varying vec3 vC;
void main(){
  vec2 q = gl_PointCoord * 2. - 1.; float r = dot(q, q); if(r > 1.) discard;
  gl_FragColor = vec4(vC * (exp(-r * 11.) * 1.5 + exp(-r * 3.) * .16 * (1. - r)), 1.);
}`;

// ---------- fumo: sbuffi che restano, vanno col vento e prendono luce dal colpo dopo ----------
export const FUMO_V = /* glsl */`
attribute vec4 aP; attribute vec4 aS; // posizione+nascita, raggio+durata+seme+densità
uniform mat4 uVP; uniform float uNow, uAspP; uniform vec2 uF;
uniform vec4 uLP[8]; uniform vec3 uLC[8];
varying vec2 vU; varying vec3 vL; varying float vA; varying vec2 vD; varying float vSd;
void main(){
  float t = uNow - aP.w, f = t / aS.y;
  if(t < 0. || f > 1. || aS.w <= 0.){ gl_Position = vec4(3.,3.,2.,1.); vU=vec2(0.); vL=vec3(0.); vA=0.; vD=vec2(0.); vSd=0.; return; }
  vec3 c = aP.xyz + vec3(1.9 * t, -.35 * t + .5*sin(aS.z * 40.), 0.);
  float R = aS.x * (.45 + .95 * (1. - exp(-t * .55)));
  vec4 q = uVP * vec4(c, 1.);
  if(q.w < 12.){ gl_Position = vec4(3.,3.,2.,1.); vU=vec2(0.); vL=vec3(0.); vA=0.; vD=vec2(0.); vSd=0.; return; }
  float a = aS.z * 6.28 + t * .03 * (aS.z > .5 ? 1. : -1.);
  vec2 k = mat2(cos(a), -sin(a), sin(a), cos(a)) * position.xy;
  vU = position.xy; vSd = aS.z;
  q.xy += k * R * uF;
  gl_Position = q;
  vL = vec3(0.); vec2 dir = vec2(0.);
  for(int i = 0; i < 8; i++){
    vec3 d = uLP[i].xyz - c; float r2 = dot(d, d), Rl = uLP[i].w;
    float g = 1. / (1. + r2 / (Rl * Rl)); g *= g;
    vL += uLC[i] * g; dir += d.xy / sqrt(r2 + 40.) * g * dot(uLC[i], vec3(.4));
  }
  // la direzione della luce va riportata nello spazio dello sbuffo ruotato
  vD = transpose(mat2(cos(a), -sin(a), sin(a), cos(a))) * dir / (length(dir) + .15);
  vA = aS.w * smoothstep(0., .9, t) * pow(1. - f, 1.4) * smoothstep(12., 60., q.w);
}`;
export const FUMO_F = /* glsl */`
uniform sampler2D uSbuffo;
varying vec2 vU; varying vec3 vL; varying float vA; varying vec2 vD; varying float vSd;
void main(){
  vec2 cella = vec2(floor(mod(vSd * 97., 2.)), floor(mod(vSd * 53., 2.)));
  vec4 s = texture2D(uSbuffo, (vU * .49 + .5 + cella) * .5);
  float a = s.a * vA; if(a < .002) discard;
  float lato = clamp(.55 + .75 * dot((s.rg - .5) * 2.4 + vU * .5, vD), .12, 1.6);
  gl_FragColor = vec4(vL * lato * a, a * .5);
}`;

// ---------- passate a tutto schermo ----------
export const PIENO_V = /* glsl */`varying vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`;
export const GIU_F = /* glsl */`
uniform sampler2D tex; uniform vec2 px; uniform float primo; varying vec2 vUv;
vec3 T(vec2 o){ vec3 c = texture2D(tex, vUv + o * px).rgb; return primo > .5 ? c / (1. + max(c.r, max(c.g, c.b)) * .12) : c; }
void main(){ gl_FragColor = vec4((T(vec2(0.)) * 4. + T(vec2(1.)) + T(vec2(-1.)) + T(vec2(1.,-1.)) + T(vec2(-1.,1.))) / 8., 1.); }`;
export const SU_F = /* glsl */`
uniform sampler2D tex, sotto; uniform vec2 px; uniform float peso; varying vec2 vUv;
void main(){
  vec3 c = texture2D(tex, vUv + vec2(-2.,0.)*px).rgb + texture2D(tex, vUv + vec2(2.,0.)*px).rgb
         + texture2D(tex, vUv + vec2(0.,2.)*px).rgb + texture2D(tex, vUv + vec2(0.,-2.)*px).rgb
         + 2. * (texture2D(tex, vUv + vec2(1.,1.)*px).rgb + texture2D(tex, vUv + vec2(-1.,1.)*px).rgb
         + texture2D(tex, vUv + vec2(1.,-1.)*px).rgb + texture2D(tex, vUv + vec2(-1.,-1.)*px).rgb);
  gl_FragColor = vec4(texture2D(sotto, vUv).rgb + c / 12. * peso, 1.);
}`;

export const QUADRO_F = /* glsl */`
uniform sampler2D tFuoco, tAlone, tRifl, tFumo, tGolfo, tOnde, tCosta;
uniform vec2 uShift, uK, uFoto; uniform float uAsp, uTan, uYaw, uNow, uNotte, uEsp, uAlta, uRiv, uGrana;
uniform vec3 uLS[8]; uniform vec3 uLC[8];
varying vec2 vUv;
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 foto(vec2 p){ return texture2D(tGolfo, p).rgb; }
vec3 notte(vec3 c, float luci){ // la sera diventa notte con lo scroll: il cielo scende, le finestre restano accese
  vec3 n = c * mix(vec3(.78, .74, .80), vec3(.20, .22, .34), uNotte);
  return mix(n, c * 1.05, luci);
}
void main(){
  vec2 nd = vUv * 2. - 1.;
  vec2 r = (nd - uShift) * vec2(uAsp, 1.) * uTan; r.x -= uYaw;
  float hy = (uShift.y + 1.) * .5;
  vec3 bg, fx = vec3(0.);
  if(r.y >= 0.){
    vec2 p = vec2(uFoto.x + r.x * uK.x, uFoto.y + r.y * uK.y);
    vec3 c = foto(vec2(p.x, min(p.y, .996)));
    float alt = r.y * uK.y;                                   // altezza sopra l'orizzonte in altezze di foto
    float sil = texture2D(tCosta, vec2(p.x, .5)).r * .2;
    float m = smoothstep(sil + .0022, sil - .0008, alt) * step(.0005, sil);
    float luci = m * smoothstep(.34, .72, c.r) * (.86 + .14 * sin(uNow * (1.5 + 3.*h2(floor(p * 500.))) + 40.*h2(floor(p * 420.))));
    c *= mix(1., .5, smoothstep(.45, 1.7, alt));
    bg = notte(c, luci * .9);
    // stelle, poche e ferme
    vec2 g = r * 46.; vec2 ig = floor(g); float hs = h2(ig);
    vec2 sp = vec2(h2(ig + 3.1), h2(ig + 7.7)) * .8 + .1;
    float sd = length(fract(g) - sp);
    bg += (1. - m) * step(.86, hs) * smoothstep(.055, .0, sd) * (.15 + .55*h2(ig + 1.7)) * (.25 + .75*uNotte) * smoothstep(.12, .5, alt) * vec3(.8, .88, 1.);
    float grana = .55 + .9 * texture2D(tOnde, p * vec2(9., 14.)).b;
    for(int i = 0; i < 8; i++){
      vec2 d = r - uLS[i].xy; float z = uLS[i].z;
      float g2 = dot(d, d);
      vec3 L = uLC[i];
      fx += L * (1. - m) * (.010 / (.02 + g2) * .55 + .06 * exp(-r.y * 5.) / (1. + 6.*d.x*d.x));   // aria e foschia
      float vicino = 1. / (1. + 10. * d.x * d.x);
      fx += L * m * vicino * (grana * (.075 + .2*c.b + luci*.05) + .26 * smoothstep(sil - .012, sil, alt)); // costa e cresta
    }
    vec4 fm = texture2D(tFumo, vUv);
    bg *= 1. - fm.a * .75; bg += fm.a * vec3(.030, .034, .055) * (1. - .4*uNotte);
    fx += fm.rgb;
    fx += texture2D(tFuoco, vUv).rgb * (1. - m*.0) + texture2D(tAlone, vUv).rgb * .20;
  } else {
    float y = -r.y, dist = uAlta / (y + .0022);
    vec2 wp = vec2(r.x * dist, dist * 1.5) * 60.;
    vec4 n1 = texture2D(tOnde, mat2(.82, .57, -.57, .82) * (wp * vec2(.045, .12)) + vec2(uNow * .008, uNow * .020));
    vec4 n2 = texture2D(tOnde, mat2(.94, -.34, .34, .94) * (wp * vec2(.13, .36)) + vec2(-uNow * .016, uNow * .043));
    vec4 n3 = texture2D(tOnde, wp * vec2(.34, .92) + vec2(uNow * .03, uNow * .085));
    vec2 sl = (n1.rg - .5) * 1.0 + (n2.rg - .5) * 1.0 + (n3.rg - .5) * .8;
    float hw = n1.b * .28 + n2.b * .42 + n3.b * .30;
    float pr = y / (uTan * 2. * max(hy, .05));                 // 0 all'orizzonte, 1 in fondo
    vec2 p = vec2(uFoto.x + r.x * uK.x + sl.x * .004 * (.4 + pr), uFoto.y - y * uK.y * .8 + sl.y * .012 * (.2 + pr));
    p.y = clamp(p.y, .004, uFoto.y - .002);
    vec3 c = foto(p) * mix(1., .62, smoothstep(.2, 1.1, pr));
    bg = notte(c, smoothstep(.5, .8, c.r) * .6) * (.74 + .55 * smoothstep(.35, .68, hw));
    // riflesso: il cielo specchiato intorno all'orizzonte, allungato in verticale e rotto dalle onde
    float dep = hy - vUv.y, K = min((1. - hy) / max(hy, .02) * 1.02, 4.4);
    vec3 acc = vec3(0.);
    float jit = h2(gl_FragCoord.xy) ;
    for(int i = 0; i < 7; i++){
      float fi = (float(i) + jit) / 7.;
      float sy = hy + dep * K * mix(.35, 1.75, fi * fi) + sl.y * (.10 + .26 * pr) + .03 * fi;
      float sx = vUv.x + sl.x * (.010 + .10 * pr) * (.4 + fi) / max(uAsp, .8);
      acc += texture2D(tRifl, vec2(sx, min(sy, 1.))).rgb * smoothstep(1.12, .9, sy);
    }
    float creste = smoothstep(.43, .60, hw + sl.y * .30);
    float strisce = mix(.10, 2.3, creste) * mix(1., .8, pr);
    fx += acc / 7. * .85 * strisce;
    for(int i = 0; i < 8; i++){
      float dx = r.x - uLS[i].x + sl.x * (.03 + .16*pr);
      float col = exp(-dx*dx * 70. / (1. + pr * 2.5)) , largo = exp(-dx*dx * 5.);
      fx += uLC[i] * (col * strisce * .16 + largo * strisce * .055) * exp(-pr * .9);
      fx += uLC[i] * largo * smoothstep(.80, .97, hw + n3.b*.32) * .5;
    }
    vec4 fm = texture2D(tFumo, vec2(vUv.x + sl.x*.02, min(1., hy + dep * K)));
    fx += fm.rgb * .16 * strisce;
    fx += texture2D(tFuoco, vUv).rgb + texture2D(tAlone, vUv).rgb * .13;   // luce diretta davanti all'acqua
    fx *= mix(.75, 1., smoothstep(0., .03, pr));
  }
  vec3 k = fx * uEsp;
  float lm = max(k.r, max(k.g, k.b));
  k += vec3(lm) * smoothstep(1.6, 8., lm) * .30;              // la pellicola va in bianco dove brucia
  vec3 col = 1. - (1. - clamp(bg, 0., 1.)) * exp(-k);
  vec2 v = vUv - .5; col *= 1. - dot(v, v) * .42;
  col += (h2(gl_FragCoord.xy + fract(uNow) * 91.) - .5) * uGrana;
  gl_FragColor = vec4(col * uRiv, 1.);
}`;

// ---------- pubblico in controluce ----------
export const PLATEA_V = /* glsl */`uniform vec4 uBox; varying vec2 vUv; void main(){ vUv = position.xy * .5 + .5;
  gl_Position = vec4(mix(-1., 1., vUv.x), mix(uBox.y - uBox.w, uBox.y, vUv.y), 0., 1.); }`;
export const PLATEA_F = /* glsl */`
uniform sampler2D tPub; uniform vec4 uBox; uniform vec3 uLC[8]; uniform vec3 uLS[8]; uniform float uEsp, uTan, uAsp; uniform vec2 uShift;
varying vec2 vUv;
void main(){
  float x = (mix(-1., 1., vUv.x) - uBox.x) / uBox.z;            // coordinate del ritaglio
  vec2 p = vec2(x, vUv.y); float fuori = 0.;
  if(x < 0.){ float q = -x * 14.; q = abs(mod(q + 1., 2.) - 1.); p.x = .001 + q * .055; fuori = 1.; }
  if(x > 1.){ p.x = .999 - (x - 1.) * .2; fuori = 1.; }
  if(p.y > 1.) discard;
  vec4 t = texture2D(tPub, p);
  if(fuori > .5 && p.y > .487) discard;
  if(t.a < .01) discard;
  if(fuori > .5) t.rgb = mix(t.rgb, texture2D(tPub, p, 4.).rgb, .8) * (.62 + .38 * exp(min(x, 0.) * 6.)); // muretto continuo, senza trama ripetuta
  float l = dot(t.rgb, vec3(.3, .5, .2));
  vec3 luce = vec3(0.); float sx = mix(-1., 1., vUv.x);
  for(int i = 0; i < 8; i++){ float d = (sx - uShift.x) * uAsp * uTan - uLS[i].x; luce += uLC[i] / (1. + 5.*d*d); }
  float bordo = texture2D(tPub, p + vec2(0., .010)).a, b2 = texture2D(tPub, p + vec2(.004, .004)).a, b3 = texture2D(tPub, p + vec2(-.004, .004)).a;
  float orlo = clamp(3. - bordo - b2 - b3, 0., 1.);
  vec3 c = t.rgb * vec3(.34, .36, .46);
  vec3 k = luce * uEsp * (l * 1.5 + orlo * .36 * step(.4, p.y));
  c = 1. - (1. - c) * exp(-k);
  gl_FragColor = vec4(c * t.a, t.a);
}`;
