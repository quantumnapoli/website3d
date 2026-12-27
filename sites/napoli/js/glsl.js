// Shader della ripresa. Un solo materiale "uber" per la strada, varianti per modelli, rider, tavola, bucato e piccioni.
export const LIB = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray;
#define PI 3.14159265
#define sat(x) clamp(x, 0., 1.)
uniform vec3 uSunDir, uSunCol, uCam; uniform float uTime, uFrame; uniform vec2 uRes;
float lum(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
float ign(vec2 p, float f){ p += 5.588238 * mod(f, 64.); return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
vec3 octD(vec2 e){ vec3 n = vec3(e, 1. - abs(e.x) - abs(e.y)); float t = max(-n.z, 0.); n.x += n.x >= 0. ? -t : t; n.y += n.y >= 0. ? -t : t; return normalize(n); }
vec2 octE(vec3 n){ n /= abs(n.x) + abs(n.y) + abs(n.z); vec2 s = vec2(n.x >= 0. ? 1. : -1., n.y >= 0. ? 1. : -1.); return n.z >= 0. ? n.xy : (1. - abs(n.yx)) * s; }
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 sat2(vec2 v){ return clamp(v, 0., 1.); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float hg(float m, float g){ return (1. - g * g) / pow(1. + g * g - 2. * g * m, 1.5) * .25; }
uniform vec3 uHz; vec3 hazeCol(vec3 d){ float mu = dot(d, uSunDir); return uHz + vec3(1., .72, .47) * (hg(mu, .6) * 1.0 + hg(mu, .86) * .22); }
/** foschia marina: densita' esponenziale in quota, piu' fitta sul porto */
float hazeT(vec3 a, vec3 b){ float d = distance(a, b), H = 62., ya = (a.y + 78.) / H, yb = (max(b.y, -78.) + 78.) / H, dy = yb - ya, k = abs(dy) < 1e-3 ? exp(-ya) : (exp(-ya) - exp(-yb)) / dy; return exp(-max(d - 6., 0.) * (5.0e-4 * k + 1.5e-5)); }
vec3 haze(vec3 c, vec3 p){ float T = hazeT(uCam, p); return c * T + hazeCol(normalize(p - uCam)) * (1. - T); }`;

export const SKYF = /* glsl */`
uniform sampler2D uSky; const vec2 SKY = vec2(1024. / 560., 0.);
vec3 skyAt(vec3 d, float l){ float el = asin(clamp(d.y, -1., 1.)); return textureLod(uSky, vec2(.5 + atan(d.x, -d.z) / (2. * PI), min((.5 - el / PI) * SKY.x, .998)), l).rgb; }`;

export const LIGHT = SKYF + /* glsl */`
uniform sampler2DArray uProbe; uniform vec4 uPI; uniform vec3 uSH[9]; uniform sampler2D uShS, uShD; uniform mat4 uMS, uMD; uniform vec4 uSS, uSD; uniform vec3 uRoadZ;
vec3 shE(vec3 n){ return max(vec3(0.), uSH[0] * .282095 + (uSH[1] * n.y + uSH[2] * n.z + uSH[3] * n.x) * .488603 + (uSH[4] * n.x * n.y + uSH[5] * n.y * n.z + uSH[7] * n.x * n.z) * 1.092548 + uSH[6] * .315392 * (3. * n.z * n.z - 1.) + uSH[8] * .546274 * (n.x * n.x - n.y * n.y)); }
// quota della strada vicino al punto (retta locale: basta per la correzione di parallasse)
float ry(float z){ return uRoadZ.x + (z - uRoadZ.y) * uRoadZ.z; }
vec3 probe1(vec3 h, float i, float lod){ i = clamp(i, 0., uPI.z - 1.); float z = -(uPI.x + uPI.y * i); vec3 d = normalize(h - vec3(.2, ry(z) + 1.5, z)); return textureLod(uProbe, vec3(.5 + atan(d.x, -d.z) / (2. * PI), .5 - asin(clamp(d.y, -1., 1.)) / PI, i), lod).rgb; }
/** riflessione dai panorami lungo la strada, corretta per la parallasse del "canyon" di facciate */
vec3 env(vec3 P, vec3 R, float rough){
  float a = rough * rough, lod = clamp(log2(max(a, 1e-4) * 150.), 0., 6.2), tx = R.x > 0. ? (6.6 - P.x) / max(R.x, 1e-4) : (P.x + 6.6) / max(-R.x, 1e-4), s = uRoadZ.z, den = R.y - s * R.z, tg = den < -1e-4 ? (ry(P.z) - P.y) / den : 1e5; tx = abs(P.x) > 6.56 && P.x * R.x > 0. ? 1.2 : tx < .12 ? 40. : tx;   // oltre il filo delle facciate c'e' subito un muro
  float t = min(tx, max(tg, .02)); vec3 h = P + R * min(t, 60.);
  float top = ry(h.z) + 10.6; float open = tg > tx ? smoothstep(-1.2, 1.2, h.y - top) : 0.; float zi = clamp(-(h.z + P.z) * .5, -P.z - 26., -P.z + 26.), f = (zi - uPI.x) / uPI.y, i = floor(f); vec3 far = P + R * 400.; h = mix(h, far, open);
  vec3 c = mix(probe1(h, i, lod), probe1(h, i + 1., lod), smoothstep(.15, .85, f - i)); return c; }
// riflesso largo (vernici, casco): quattro campioni ruotati, cosi' i texel dei panorami non si vedono
vec3 envS(vec3 P, vec3 R, float rough){ vec3 T = normalize(cross(R, abs(R.y) < .9 ? vec3(0., 1., 0.) : vec3(1., 0., 0.))), B = cross(R, T), c = vec3(0.); float ph = ign(gl_FragCoord.xy, uFrame) * 6.2832; for (int i = 0; i < 4; i++){ float a = ph + float(i) * 2.39996, r = sqrt((float(i) + .5) / 4.) * rough * .62; c += env(P, normalize(R + (T * cos(a) + B * sin(a)) * r), rough * .62); } return c * .25; }
float shTap(sampler2D m, vec3 c, vec2 o, float b){ return step(c.z - b, textureLod(m, c.xy + o, 0.).r); }
float shadow(sampler2D m, mat4 M, vec4 S, vec3 p, float rnd, int n){ // S: texel uv, metri->uv xy, profondita' in metri
  vec3 c = (M * vec4(p, 1.)).xyz; if (any(lessThan(c, vec3(.001))) || any(greaterThan(c, vec3(.999)))) return 1.; float ph = rnd * 6.2832, bs = 0., bn = 0.; vec2 q = S.yz;
  for (int i = 0; i < 5; i++){ float r = sqrt((float(i) + .5) / 5.), a = float(i) * 2.39996 + ph; vec2 o = vec2(cos(a), sin(a)) * r * .11 * q; float d = textureLod(m, c.xy + o, 0.).r; if (d < c.z - .0006 * 40. / S.w){ bs += d; bn += 1.; } }
  if (bn < .5) return 1.; float w = clamp((c.z - bs / bn) * S.w * .0062, .006, .20), s = 0.;
  for (int i = 0; i < n; i++){ float r = sqrt((float(i) + .5) / float(n)), a = float(i) * 2.39996 + ph; s += shTap(m, c, vec2(cos(a), sin(a)) * r * max(S.x * 1.35, w) * q, (.010 + S.x + w * r * .35) / S.w); } return s / float(n); }
float sun(vec3 P, vec3 Ng){ float nl = dot(Ng, uSunDir); float r = ign(gl_FragCoord.xy, uFrame); vec3 p = P + Ng * (.012 + .02 * (1. - sat(nl))) + uSunDir * .01;
#ifdef CLOTH
  p += uSunDir * .30; // la stoffa si muove, la mappa statica no: niente auto-ombra
#endif
 float s = shadow(uShS, uMS, uSS, p, r, 9); if (s > .001) s *= shadow(uShD, uMD, uSD, p, r, 7); return s; }
vec3 fres(vec3 f0, float c){ return f0 + (1. - f0) * pow(1. - sat(c), 5.); }
vec3 envBRDF(vec3 f0, float r, float nv){ vec4 q = r * vec4(-1., -.0275, -.572, .022) + vec4(1., .0425, 1.04, -.04); float a = min(q.x * q.x, exp2(-9.28 * nv)) * q.x + q.y; vec2 ab = vec2(-1.04, 1.04) * a + q.zw; return f0 * ab.x + ab.y; }
float ggx(vec3 N, vec3 V, vec3 L, float r){ vec3 H = normalize(V + L); float a = max(r * r, .0035), a2 = a * a, nh = sat(dot(N, H)), nl = sat(dot(N, L)), nv = sat(dot(N, V)) + 1e-4, d = nh * nh * (a2 - 1.) + 1.; return nl * a2 / (PI * d * d) * .5 / (nl * sqrt(nv * nv * (1. - a2) + a2) + nv * sqrt(nl * nl * (1. - a2) + a2) + 1e-5); }
struct Surf { vec3 alb, N, Ng, f0, gi, trans; float rough, ao, so, ssr, sheen, coat; };
Surf S0(vec3 N){ Surf s; s.alb = vec3(.5); s.N = N; s.Ng = N; s.f0 = vec3(.04); s.gi = vec3(.3); s.trans = vec3(0.); s.rough = .8; s.ao = 1.; s.so = 1.; s.ssr = 0.; s.sheen = 0.; s.coat = 0.; return s; }
void shade(Surf s, vec3 P, out vec3 col, out vec3 spec, out float w){
  vec3 V = normalize(uCam - P), L = uSunDir; vec3 dx = dFdx(s.N), dy = dFdy(s.N); float kv = min((dot(dx, dx) + dot(dy, dy)) * .22, .12), rs = sqrt(sqrt(min(pow(s.rough, 4.) + kv, 1.))); float nv = max(dot(s.N, V), 1e-3), nl = dot(s.N, L);
  float sh = (nl > 0. || lum(s.trans) > 0.) ? sun(P, s.Ng * sign(dot(s.Ng, L) + 1e-5)) : 0.; sh *= smoothstep(-.02, .06, dot(s.Ng, L) * (lum(s.trans) > 0. ? 0. : 1.) + (lum(s.trans) > 0. ? 1. : 0.));
  vec3 F = s.f0 + (max(vec3(1. - s.rough * .92), s.f0) - s.f0) * pow(1. - sat(dot(V, normalize(V + L))), 5.); col = s.alb * (uSunCol * sh * max(nl, 0.) * (1. - F) + s.gi * s.ao) + s.trans * uSunCol * sh * max(-nl, 0.) + s.trans * s.gi * .35; { vec3 g = ggx(s.N, V, L, max(rs, .07)) * F; if (s.ssr < .5) g = min(g, vec3(.10)); col += uSunCol * PI * sh * g; }
  if (s.sheen > 0.) col += s.sheen * s.alb * pow(1. - nv, 3.) * (s.gi * s.ao + uSunCol * sh * .25 * sat(nl + .4));
  vec3 R = reflect(-V, s.N); R = normalize(R + s.Ng * max(0., .02 - dot(R, s.Ng))); vec3 B = envBRDF(s.f0, rs, nv); 
#if defined(MODEL) || defined(RIDER)
  spec = envS(P, R, rs) * B * s.so;
#else
  spec = env(P, R, rs) * B * s.so;
#endif
  w = lum(B) * s.so;
  if (s.coat > 0.){ float fc = (.04 + .80 * pow(1. - nv, 5.)) * s.coat; vec3 Rc = reflect(-V, s.Ng); col = col * (1. - fc) + uSunCol * PI * sh * ggx(s.Ng, V, L, .10) * .05 * s.coat; spec = spec * (1. - fc) + envS(P, Rc, .46) * fc * s.so; } }`;

export const SURF = /* glsl */`
uniform sampler2D tAsN, tAsM, tPlN, tPlM, tGr; uniform sampler2DArray tLN, tLM, tRoad;
vec3 bump(vec3 N, vec3 P, vec2 uv, vec2 n, float k){ vec3 px = dFdx(P), py = dFdy(P); vec2 ux = dFdx(uv), uy = dFdy(uv); vec3 a = cross(py, N), b = cross(N, px), T = a * ux.x + b * uy.x, B = a * ux.y + b * uy.y; float m = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-20)); return normalize(N + (T * m * n.x + B * m * n.y) * k); }
vec2 nn(vec3 t){ return t.xy * 2. - 1.; }
float rz(float a, float b, float y){ return smoothstep(a - 2.5, a + 1., y) * (1. - smoothstep(b - 1., b + 2.5, y)); }
// quota dell'acqua: il webp dimezza la risoluzione del colore e la riva delle pozzanghere verrebbe a gradini. Lettura bicubica (B-spline) sul secondo livello
vec2 concaT(vec2 u){ vec3 c = textureLod(tRoad, vec3(u.x, clamp(fract(u.y), .5 / 1024., 1. - .5 / 1024.), mod(floor(u.y), 2.)), 2.).rgb; return c.rb - c.g * vec2(.37, .35); }
vec2 conche(vec2 ru){ vec2 z = vec2(256., 1024.), q = ru * z - .5, f = fract(q), i = floor(q), f2 = f * f, f3 = f2 * f, w0 = (1. - f) * (1. - f) * (1. - f) / 6., w1 = (4. - 6. * f2 + 3. * f3) / 6., w3 = f3 / 6., w2 = 1. - w0 - w1 - w3, g0 = w0 + w1, g1 = w2 + w3, a = (i - .5 + w1 / g0) / z, b = (i + 1.5 + w3 / g1) / z;
  return (concaT(a) * g0.x + concaT(vec2(b.x, a.y)) * g1.x) * g0.y + (concaT(vec2(a.x, b.y)) * g0.x + concaT(b) * g1.x) * g1.y; }
void road(inout Surf s, vec3 P){
  float x = P.x, y = -P.z, D = distance(P, uCam); vec2 p = vec2(x, y), ru = vec2((x + 4.) / 8., (y + 10.) / 80.); float L = floor(ru.y); vec3 rm = textureGrad(tRoad, vec3(ru.x, fract(ru.y), mod(L, 2.)), dFdx(ru), dFdy(ru)).rgb; { vec3 rl = textureLod(tRoad, vec3(ru.x, fract(ru.y), mod(L, 2.)), 4.).rgb; rm.rb = mix(mix(rm.rb, sat2(rl.rb - rl.g * vec2(.37, .35)), smoothstep(.02, .16, rm.g)), sat2(conche(ru)), 1. - smoothstep(9., 18., D)); }
  float rough = max(rz(17., 27., y), max(rz(50., 60., y), rz(90., 101., y)));
  vec2 u1 = p / 1.6, u2 = mat2(.8, .6, -.6, .8) * p / 2.31 + .37; vec3 n1 = texture(tAsN, u1).rgb, n2 = texture(tAsN, u2).rgb, m1 = texture(tAsM, u1).rgb, m2 = texture(tAsM, u2).rgb; float k = smoothstep(.35, .65, vnoise(p * .8 + 3.) * .7 + rm.r * .3); vec3 n = mix(n1, n2, k), m = mix(m1, m2, k); vec3 mg = texture(tAsM, mat2(.6, -.8, .8, .6) * p / 5.3 + .11).rgb, ng = texture(tAsN, mat2(.6, -.8, .8, .6) * p / 5.3 + .11).rgb; float gr = mg.r * .55 + m.r * .45;
  vec3 dn = texture(tAsN, p / .41 + .2).rgb; float near = 1. - smoothstep(4., 14., D), lf = vnoise(p * vec2(.55, .22) + 7.), mf = vnoise(p * vec2(2.2, 1.1));
  float crack = smoothstep(.20, 1., rm.g * (.42 + .52 * vnoise(p * 6.5) + .45 * vnoise(p * 23.))) * mix(.8, 1.2, rough), h = n.b * .75 + .13; 
  // livello dell'acqua: conche, cunetta, solchi; i granuli piu' alti bucano la superficie
  float lev = rm.b - .632 + (mf - .5) * .035 + (.5 - h) * .055; float pud = smoothstep(.0, .030, lev), rim = smoothstep(-.085, .0, lev);
  float gut = smoothstep(3.46, 3.70, abs(x) + (lf - .5) * .25) * (1. - smoothstep(3.93, 3.99, abs(x))); pud = max(pud, gut * smoothstep(.25, .6, rm.b + .15)); 
  float damp = sat(.66 + (lf - .5) * .85 + rim * .7 + (rm.b - .5) * 1.0 + (mf - .5) * .25); damp = max(damp, .34);
  vec3 dry = mix(vec3(.040, .040, .040), vec3(.150, .145, .138), sat(gr * 2.5 - .78)) * (.52 + .72 * rm.r); dry = mix(dry, dry * vec3(1.07, 1., .90), lf * .6); dry *= 1. - .50 * smoothstep(.10, .9, crack); dry *= mix(1., .82, smoothstep(.35, .0, abs(abs(x) - 1.05)) * .6);
  vec3 wet = dry * dry * 1.5 + dry * .26; vec3 alb = mix(dry, wet, damp); alb = mix(alb, wet * vec3(.60, .62, .62), pud * .85); 
  float film = smoothstep(.45, 1., damp); s.rough = mix(.86 - .24 * damp, .25 + .16 * m.g + .10 * (1. - m.r), film); s.rough = mix(s.rough, .035, pud);
  float nk = mix(1.45, .80, film) * (1. - pud * .985); vec2 nt = nn(n) * nk + nn(dn) * .45 * near * (1. - film * .5) * (1. - pud) + nn(ng) * .55 * (1. - pud);
  vec2 rp = (nn(texture(tPlN, p / 1.7 + uTime * vec2(.012, -.05)).rgb) + nn(texture(tPlN, p / .73 - uTime * vec2(.02, .09)).rgb)) * mix(.0032, .016, gut) * pud; nt += rp;
  s.N = normalize(s.N + vec3(nt.x, 0., -nt.y) * .9); s.alb = alb; s.f0 = vec3(mix(.034, .021, max(pud, film * .7))); s.ao = mix(m.b * .45 + .62, 1., pud); s.so = mix(mix(.55, .9, film), 1., pud) * (1. - .70 * smoothstep(.08, .5, crack) * (1. - pud)); s.rough = mix(s.rough, .5, smoothstep(.06, .34, crack) * (1. - pud)); s.ssr = 1.; }
void surface(inout Surf s, float mat, vec2 uv, vec3 P, vec3 tint, float aux){
  float D = distance(P, uCam); s.alb = tint; vec3 g = texture(tGr, vec2(uv.x * .19 + floor(P.z * .13) * .37, P.y * .11)).rgb; float below = 1. - smoothstep(-.75, .55, uv.y);
  float occ = sat(lum(s.gi) * 5.); s.so = sat(lum(s.gi) * 4.5 + .12);
  if (mat < .5){ // intonaco dipinto: rullate, crepe capillari, colature, zoccolo umido
    vec3 n = texture(tPlN, uv / 2.4).rgb, m = texture(tPlM, uv / 2.4).rgb, n2 = texture(tPlN, uv / .83 + .3).rgb; float st = smoothstep(.52, .95, g.g) * (.35 + .65 * g.r), dirt = sat(st * .40 + below * (.40 + .45 * g.r) + (1. - occ) * .30); vec3 c = tint * (m.r / .80) * (.93 + .14 * g.r); c = mix(c, vec3(lum(c)) * vec3(1.04, 1., .95), .06 + .10 * (1. - g.r)); float rm = 1.;
    if (aux > 1.5){ vec2 q = uv / vec2(.46, .27); q.x += .5 * mod(floor(q.y), 2.) + .13 * hash(vec2(floor(q.y), 3.)); vec2 f = abs(fract(q) - .5) * vec2(.46, .27); float h = hash(floor(q)), j = max(smoothstep(.222, .230, f.x + .004 * g.r), smoothstep(.126, .134, f.y + .004 * g.r)); c *= (.74 + .46 * h) * (.80 + .40 * vnoise(uv * 14.)); c = mix(c, vec3(.36, .32, .26), j * .75); rm = 1.15; }   // muro a conci di tufo
    else if (aux > .5){ float basso = 1. - smoothstep(.3, 2.6, uv.y), sc = vnoise(uv * 1.15 + 7.) * .55 + vnoise(uv * 3.9) * .27 + vnoise(uv * 13.) * .10 + g.r * .16, x = sc - mix(.80, .635, basso), pe = smoothstep(.0, .018, x), orlo = smoothstep(-.030, -.002, x) * (1. - pe); vec3 sotto = mix(vec3(.40, .30, .17), vec3(.42, .38, .32), smoothstep(.3, .6, vnoise(uv * 2.3 + 20.))) * (.62 + .6 * vnoise(uv * 19.)); c = mix(c * (1. + .16 * orlo), sotto, pe * .92); c *= 1. - .35 * smoothstep(.0, .012, x) * (1. - smoothstep(.012, .034, x)); c *= .90 + .20 * smoothstep(.25, .75, vnoise(uv * vec2(.42, .30) + 31.)); }   // intonaco scrostato
    c *= mix(vec3(1.), vec3(.55, .49, .42), dirt * .85); c *= 1. - g.b * .45;
    float wet = below * smoothstep(.35, .7, g.r + .25) ; c *= mix(1., .62, wet); s.alb = c; s.rough = min(mix(m.g * 1.02, .42, wet * .7) * rm, 1.); s.ao = mix(1., m.b * 1.35, .55); s.N = bump(s.N, P, uv, nn(n) * 1.5 + nn(n2) * .5 * (1. - smoothstep(6., 22., D)), 1.); s.f0 = vec3(.035); }
  else if (mat < 1.5 || (mat > 6.5 && mat < 8.5)){ // cornici, infissi, terracotta, coperture
    bool tr = mat < 1.5; vec3 n = tr ? texture(tPlN, uv / 1.3).rgb : texture(tLN, vec3(uv / 1.1, 2.)).rgb, m = tr ? texture(tPlM, uv / 1.3).rgb : texture(tLM, vec3(uv / 1.1, 2.)).rgb; float dirt = sat(smoothstep(.45, .95, g.g) * .5 + (1. - occ) * .55); s.alb = tint * (tr ? m.r / .80 : m.r / .70) * mix(vec3(1.), vec3(.52, .46, .38), dirt * .8); s.rough = tr ? .58 : .80; s.N = bump(s.N, P, uv, nn(n) * .8, 1.); if (mat > 6.5 && mat < 7.5){ s.alb *= .7; s.rough = .55; } }
  else if (mat < 2.5){ vec3 m = texture(tLM, vec3(uv.yx / .9, 0.)).rgb, wn = texture(tLN, vec3(uv.yx / .9, 1.)).rgb; float chip = smoothstep(.62, .45, m.r); s.alb = mix(tint * m.r / .84, vec3(.24, .16, .10), chip) * mix(1., .72, sat(below * .6 + (1. - occ) * .6)); s.rough = mix(m.g * .95, .8, chip); s.N = bump(s.N, P, uv.yx, nn(wn) * 1.6, 1.); }
  else if (mat < 3.5 || (mat > 18.5 && mat < 19.5)){ vec3 m = texture(tLM, vec3(uv.yx / .9, 1.)).rgb, n = texture(tLN, vec3(uv.yx / .9, 1.)).rgb; float fe = smoothstep(.60, .84, vnoise(vec2(uv.x * 62., uv.y * 1.1)) * .75 + vnoise(vec2(uv.x * 140., uv.y * 3.)) * .25); s.alb = tint * m.r / .61 * (1. - .6 * fe) * (.8 + .4 * vnoise(vec2(uv.x * 18., uv.y * .5))); s.rough = m.g * .95; s.N = bump(s.N, P, uv.yx, nn(n) * 2.4, 1.); if (mat > 18.){ s.rough = .34; if (aux > .5){ float l = fract(uv.y * 3.5); s.alb = mix(tint * .8, tint * vec3(.42, .27, .17), step(.5, l)); s.rough = .5; } } }
  else if (mat < 5.5 || (mat > 10.5 && mat < 12.5) || (mat > 19.5 && mat < 20.5) || mat > 21.5 && mat < 22.5){ vec3 m = texture(tLM, vec3(uv / .5, 3.)).rgb; float rust = smoothstep(.75, .4, m.r); bool fuso = mat > 19.; s.alb = mix(tint, vec3(.17, .075, .035), fuso ? 0. : rust); s.rough = fuso ? .34 : mix(m.g * 1.1, .85, rust); if (fuso){ s.f0 = tint * .9; s.alb = tint * .12; } if (mat > 11.5 && mat < 12.5) s.rough = .6;
    if (aux > .5 && mat > 10.5 && mat < 11.5){ vec2 q = uv * 2.; float col = smoothstep(.56, .92, vnoise(vec2(q.x * 21., q.y * .9)) * .62 + vnoise(vec2(q.x * 57., q.y * 2.3)) * .38) * (.35 + .65 * g.r), sp = vnoise(q * vec2(2.1, .7) + 5.); s.alb = mix(tint * (.80 + .30 * sp), vec3(.20, .095, .045), col * .55) * (1. - .35 * sat(below)); s.rough = mix(.42, .75, col); } }   // serranda: colature di ruggine, non macchie
  else if (mat < 6.5){ // cemento, cordoli, ciottoli, gradini: umidi dopo la pioggia
    if (aux > 1.5){ s.alb = tint * .55; s.rough = .42; s.f0 = vec3(.03); }
    else { vec2 q = uv; vec3 n = texture(tLN, vec3(q / 1.6, 2.)).rgb, m = texture(tLM, vec3(q / 1.6, 2.)).rgb; float a = vnoise(P.xz * 1.1 + P.y * 2.) * .6 + vnoise(P.xz * 4.3) * .25 + g.r * .25, up = smoothstep(.75, .96, s.Ng.y), wet = smoothstep(.36, .72, a) * mix(.55, 1., up), fuori = smoothstep(6.72, 6.60, abs(P.x)), pool = up * fuori * smoothstep(.68, .92, a) * smoothstep(.80, .42, n.b); wet *= mix(.45, 1., fuori); vec3 c = tint * (m.r / .70) * (.80 + .32 * vnoise(P.xz * .5 + 9.)); c = mix(c, c * c * 1.1 + c * .34, wet); c *= mix(1., .70, (1. - occ) * .8); if (aux < .5 && s.Ng.y > .9 && abs(P.x) > 4.2 && abs(P.x) < 6.62){ float fx = abs(P.x) - 4.15, ci = floor(fx / .82), jy = abs(fract(-P.z / 1.25 + ci * .5) - .5) * 1.25, jx = abs(fract(fx / .82) - .5) * .82, j = max(smoothstep(.012, .004, .625 - jy), smoothstep(.011, .004, .41 - jx) * step(.3, fx)); c *= .84 + .34 * hash(vec2(ci, floor(-P.z / 1.25 + ci * .5))); c *= 1. - .6 * j; } s.alb = c; s.rough = mix(mix(m.g, .40, wet), .17, pool); s.f0 = vec3(mix(.04, .022, pool)); s.N = bump(s.N, P, q, nn(n) * 1.5 * (1. - pool), 1.); s.ssr = pool > .3 ? 1. : 0.; } }
  else if (mat < 9.5){ vec3 c = tint * (.75 + .5 * aux); float vein = smoothstep(.10, .0, abs(uv.x - .5)); c *= 1. + .25 * vein; s.alb = c; s.rough = .66; s.trans = c * vec3(1.25, 1.35, .45) * .55; s.f0 = vec3(.028); s.so *= .55; }
  else if (mat < 10.5){ s.alb = tint * (.92 + .1 * vnoise(uv * 400.)); s.rough = .95; s.so *= .25; s.f0 = vec3(.02); }
  else if (mat < 14.5 && mat > 13.5){ s.alb = tint * (.5 + vnoise(uv * 9.) * .9); s.rough = .9; }
  else if (mat < 15.5){ // interni: muri unti e scrostati, roba impolverata, lampadina accesa
    float m = texture(tPlM, uv / 1.9).r / .8, k = vnoise(uv * 2.3) * .6 + vnoise(uv * 7.) * .28 + vnoise(uv * 23.) * .12; s.alb = aux > 1.5 ? tint : aux > .5 ? mix(tint * m * (.62 + .5 * k), vec3(.36, .31, .25) * m, smoothstep(.60, .66, k)) * mix(.62, 1., smoothstep(0., .5, uv.y)) : tint * (.80 + .35 * k); s.rough = 1.; s.so = 0.; }
  else if (mat < 16.5){ // citta': finestre procedurali con riflessi del cielo, sfumate alla distanza
    s.rough = .8; s.so = .5; if (aux > .5 && aux < 3.5 && uv.y > .4 && abs(s.Ng.y) < .3){ vec2 c = vec2(3.4, 3.1), q = uv / c, f = fract(q), id = floor(q), fw = fwidth(q); vec2 w = aux < 1.5 ? vec2(.42, .50) : aux < 2.5 ? vec2(.98, .46) : vec2(.92, .88); vec2 a = smoothstep(.5 * w + fw, .5 * w - fw, abs(f - vec2(.5, .52))); float win = mix(a.x * a.y, w.x * w.y, sat(max(fw.x, fw.y) * 1.3)); float r = hash(id + floor(P.xz * .02)); vec3 gl = mix(vec3(.030, .036, .042), vec3(.16, .15, .13), step(.72, r) * (1. - sat(fw.x))); s.alb = mix(tint * (.86 + .2 * hash(floor(uv / vec2(3.4, 40.)))), gl, win); s.rough = mix(.8, .12, win); s.f0 = mix(vec3(.04), vec3(aux > 2.5 ? .16 : .07), win); s.so = mix(.4, 1., win); }
    else if (aux > 4.5 && aux < 5.5) s.alb = tint * (.8 + .25 * step(.5, fract(uv.x * 2.))); }
  else if (mat < 17.5){ float a = vnoise(P.xz * 2.6 + P.y * 1.7), b = vnoise(P.zy * 6.); s.alb = tint * (.45 + 1.1 * a) * (.7 + .6 * b); s.N = normalize(s.N + (vec3(a, b, vnoise(P.xy * 4.)) - .5) * 1.5); s.rough = .8; s.trans = s.alb * .35; s.so = .2; }
  else if (mat < 18.5){ vec3 n = texture(tAsN, uv / .19).rgb; float r = texture(tAsM, uv / .19).r; s.alb = tint * (.55 + .95 * r); s.rough = .82; s.f0 = vec3(.010); s.alb *= .8; s.N = bump(s.N, P, uv, nn(n) * .8, 1.); }
  else { s.rough = aux > .5 ? .6 : .36; s.alb = tint; } }`;

const OUT = /* glsl */`
layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1; layout(location = 2) out vec4 o2; layout(location = 3) out vec4 o3; in vec4 vC, vPv;
void emit(vec3 col, vec3 spec, float w, vec3 N, float rough, float ssr){ vec2 v = (vC.xy / vC.w - vPv.xy / vPv.w) * .5; o0 = vec4(min(col + (ssr > .5 ? vec3(0.) : spec), vec3(300.)), 1.); o1 = vec4(octE(N), rough, ssr); o2 = vec4(ssr > .5 ? min(spec, vec3(300.)) : vec3(0.), w); o3 = vec4(v, 0., 1.); }`;

export const VS = /* glsl */`
precision highp float; precision highp int; uniform mat4 modelMatrix, uVP, uVPn, uVPp; uniform float uTime, uDt, uPix; uniform vec3 uCam; in vec4 position; in vec2 nrm; out vec4 vC, vPv; out vec3 vP, vN; out vec2 vUv;
#ifdef HAS_UV
in vec2 uv;
#endif
#ifdef HAS_COL
in vec4 col; out vec4 vCol;
#endif
#ifdef HAS_GI
in vec4 gi; out vec3 vGi;
#endif
out float vAux;
vec3 octD(vec2 e){ vec3 n = vec3(e, 1. - abs(e.x) - abs(e.y)); float t = max(-n.z, 0.); n.x += n.x >= 0. ? -t : t; n.y += n.y >= 0. ? -t : t; return normalize(n); }
#ifdef MODEL
uniform mat3 uR; uniform vec4 uTwist;
#endif
#ifdef RIDER
in vec4 ji, jw; in float ao; out float vAo; uniform vec4 uB[84]; uniform vec4 uBp[84]; uniform mat4 uM, uMp;
vec3 sk(vec4 B[84], vec4 p){ vec3 r = vec3(0.); for (int i = 0; i < 4; i++){ int k = int(ji[i] + .5) * 3; r += jw[i] * vec3(dot(B[k], p), dot(B[k + 1], p), dot(B[k + 2], p)); } return r; }
#endif
#ifdef BOARD
uniform mat4 uM, uMp; uniform vec2 uRoll, uSpin;
#endif
#ifdef BIRD
in vec4 iP, iQ, iPp, iQp, iV; out vec3 vL; out vec4 vV;
vec3 qr(vec4 q, vec3 v){ return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
vec3 wing(vec3 p, float part, float s, float ph, float amp){ 
#ifdef FLY
  if (part > .5 && part < 2.5){ float sg = part < 1.5 ? -1. : 1., x = abs(p.x) - .03, a = amp * sin(ph) + .16, b = amp * .75 * sin(ph - .95) - .10; vec2 e = vec2(cos(a), sin(a)); float x1 = min(x, .15), x2 = max(x - .15, 0.); vec2 q = e * x1 + vec2(cos(a + b), sin(a + b)) * x2; float up = .5 + .5 * cos(ph); q.x *= 1. - .16 * up; return vec3(sg * (.03 + q.x), p.y + q.y - (p.y - .016) * 0., p.z + x2 * .30 * up); } return p;
#else
  if (part < 3.5){ float k = smoothstep(.16, .20, p.y) * step(p.z, .03), a = amp * k * .95; vec2 q = p.yz - vec2(.165, -.035); q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q; p.yz = mix(p.yz, q + vec2(.165, -.035), k); p.z -= ph * k; q = p.yz - vec2(.115, .0); p.yz = mat2(cos(amp), -sin(amp), sin(amp), cos(amp)) * q + vec2(.115, .0); } return p;
#endif
}
#endif
#ifdef CLOTH
vec3 sway(vec3 p, float v, float t){ float w = v * v; vec2 q = p.zy; float a = sin(t * 1.7 + q.x * 1.3) * .6 + sin(t * 2.9 + q.x * 2.7 + q.y * 1.2) * .3 + sin(t * .63 + 2.) * .5; p.x += w * .085 * a + w * .018 * sin(t * 5.1 + q.x * 7. + q.y * 5.); p.z += w * .035 * sin(t * 1.3 + q.y * 2.); return p; }
#endif
void main(){
  vec4 w = modelMatrix * vec4(position.xyz, 1.), wp = w; vec3 n = octD(nrm); vUv = vec2(0.); vAux = position.w * 16.;
#ifdef HAS_UV
  vUv = uv;
#endif
#ifdef HAS_COL
  vCol = vec4(col.rgb * col.rgb * 1.1, col.a * 255.);
#endif
#ifdef HAS_GI
  vGi = gi.rgb * gi.rgb * 8.;
#endif
#ifdef MODEL
  n = uR * n; if (uTwist.w > 0.){ float k = smoothstep(uTwist.y, uTwist.y + .11, w.y); vec2 c = uTwist.xz; float a = k * uTwist.w - k; mat2 m = mat2(cos(a), -sin(a), sin(a), cos(a)); w.xz = c + m * (w.xz - c); n.xz = m * n.xz; wp = w; }
#endif
#ifdef RIDER
  vec3 l = sk(uB, w), lp = sk(uBp, w); vec4 z = vec4(n, 0.); vec3 ln = normalize(sk(uB, z)); vAo = ao; w = uM * vec4(l, 1.); wp = uMp * vec4(lp, 1.); n = mat3(uM) * ln;
#endif
#ifdef BOARD
  { vec3 p = w.xyz, pp = p; vec2 c = vec2(cos(uRoll.x), sin(uRoll.x)), cp = vec2(cos(uRoll.y), sin(uRoll.y)); bool truck = p.y < .0935 ; float f = smoothstep(.078, .098, p.y); if (vCol.a > 20.5 && vCol.a < 21.5 && abs(p.x) > .07 && vAux < .5){ float zc = p.z > 0. ? .355 : -.355, a = uSpin.x; vec2 q = p.zy - vec2(zc, .036); mat2 m = mat2(cos(a), sin(a), -sin(a), cos(a)); q = m * q; n.zy = m * n.zy; p.zy = q + vec2(zc, .036); pp = p; }
    p.xy = mix(p.xy, mat2(c.x, -c.y, c.y, c.x) * p.xy, f); pp.xy = mix(pp.xy, mat2(cp.x, -cp.y, cp.y, cp.x) * pp.xy, f); if (f > .5) n.xy = mat2(c.x, -c.y, c.y, c.x) * n.xy; float st = p.z > 0. ? -1. : 1.; if (truck){ float a = st * uRoll.x * .55 * (1. - f); vec2 zc = vec2(0., -st * .355); vec2 q = p.xz - zc; p.xz = zc + mat2(cos(a), sin(a), -sin(a), cos(a)) * q; pp.xz = p.xz; } w = uM * vec4(p, 1.); wp = uMp * vec4(pp, 1.); n = mat3(uM) * n; }
#endif
#ifdef BIRD
  vL = w.xyz; vV = iV; { vec3 p = wing(w.xyz, vAux, vUv.x, iP.w, iV.y) * iV.z, pp = wing(w.xyz, vAux, vUv.x, iPp.w, iV.w) * iV.z; w = vec4(iP.xyz + qr(iQ, p), 1.); wp = vec4(iPp.xyz + qr(iQp, pp), 1.); n = qr(iQ, n); }
#endif
#ifdef CAVO
  { float d = distance(w.xyz, uCam) * uPix, r = .0115, k = max(r, d * .95); w.xyz += n * (k - r); wp = w; vAux = r / k; }
#endif
#ifdef CLOTH
  { float v = vAux > 8.5 ? 0. : (vAux > 3.5 ? vUv.y * .8 : vUv.y); wp.xyz = sway(w.xyz, v, uTime - uDt); w.xyz = sway(w.xyz, v, uTime); }
#endif
  vP = w.xyz; vN = n; vec4 c = uVP * w; vC = uVPn * w; vPv = uVPp * wp; gl_Position = c;
#ifdef DEPTHONLY
  gl_Position = uVP * w;
#endif
}`;

const CLOTHMASK = /* glsl */`
bool cut(vec2 u, float a){ if (a > 3.5 && a < 4.5){ float d = abs(u.x - .5), v = u.y; float body = .335 - d, sl = min(min(v - .62, .97 - .10 * d - v), .335 + (v - .60) * .9 - d); float neck = v > .93 ? .15 * sqrt(sat((v - .93) / .07)) - d : -1.; return max(body, sl) < 0. || neck > 0.; } if (a > 4.5 && a < 5.5) return u.y > .30 && abs(u.x - .5) < .035 + .07 * (u.y - .3) ; return false; }`;
export const FS_DEPTH = /* glsl */`precision highp float; in vec2 vUv; in float vAux;
#define sat(x) clamp(x, 0., 1.)
${CLOTHMASK}
void main(){
#ifdef CLOTH
  if (cut(vUv, vAux)) discard;
#endif
}`;
export const FS = LIB + LIGHT + SURF + OUT + CLOTHMASK + /* glsl */`
in vec3 vP, vN; in vec2 vUv; in float vAux;
#ifdef HAS_COL
in vec4 vCol;
#endif
#ifdef HAS_GI
in vec3 vGi;
#endif
#if defined(MODEL) || defined(RIDER)
uniform sampler2D tC, tN, tM; uniform vec4 uTint;
#endif
#ifdef RIDER
in float vAo;
#endif
#ifdef BIRD
in vec3 vL; in vec4 vV;
#endif
void main(){
  vec3 Ng = normalize(vN), V = normalize(uCam - vP); Surf s = S0(Ng); vec3 col, spec; float w;
#ifdef HAS_GI
  s.gi = vGi;
#else
  s.gi = shE(Ng);
#endif
#ifdef CLOTH
  if (cut(vUv, vAux)) discard; if (!gl_FrontFacing) { s.N = -s.N; s.Ng = -s.Ng; }
  { vec3 c = vCol.rgb; float wv = vnoise(vUv * (vAux > 3.5 ? 420. : 520.)); if (vAux > 1.5 && vAux < 2.5) c = mix(c, vec3(.82, .80, .74), step(.72, fract(vUv.y * 5.4)) ); else if (vAux > 2.5 && vAux < 3.5) c = mix(c, vec3(.80, .77, .70), step(.8, fract(vUv.x * 9.))); if (vAux < 3.5){ float hem = smoothstep(.030, .026, vUv.y); c *= 1. - .12 * hem; } s.alb = c * (.88 + .2 * wv); s.rough = .92; s.f0 = vec3(.025); s.so = .35; s.trans = vAux > 8.5 ? vec3(0.) : c * c * .42 + c * .10; s.sheen = .5; }
#elif defined(MODEL) || defined(RIDER)
  { vec4 c = texture(tC, vUv); vec3 m = texture(tM, vUv).rgb, n = texture(tN, vUv).rgb; s.N = bump(Ng, vP, vUv, (n.xy * 2. - 1.) * vec2(1., 1.), 1.); vec3 a = c.rgb * uTint.rgb; s.alb = a * (1. - m.b * .9); s.f0 = mix(vec3(.04), a, m.b); s.rough = clamp(m.g, .08, 1.); s.gi = mix(vec3(lum(s.gi)), s.gi, .62); s.gi *= clamp(lum(shE(s.N)) / max(lum(shE(Ng)), 1e-3), .55, 1.6); s.so = sat(lum(s.gi) * 3.5 + .1);
#ifdef MODEL
    if (uTint.w > .5){ float dark = 1. - smoothstep(.015, .05, lum(c.rgb)); s.coat = (1. - dark * .6) * smoothstep(.75, .35, m.g) + .12; s.rough = max(s.rough, .42); float dust = vnoise(vP.xz * 3. + vP.y * 5.) * .5 + .5; s.alb *= mix(1., .86, dust); } else { s.sheen = .35; s.rough = max(s.rough, .5); s.so *= .5; }
#else
    s.ao = vAo * vAo * .35 + vAo * .65; s.so = vAo * .8; float red = smoothstep(.02, .10, c.r - max(c.g, c.b)), white = smoothstep(.45, .7, min(c.r, min(c.g, c.b))); s.sheen = .55 * (1. - white); s.rough = mix(max(s.rough, .55), .20, white * step(1.35, vP.y * 0. + 2.)); s.coat = white * .8; { vec2 q = vUv * 2048.; float f1 = vnoise(q * .55), f2 = vnoise(q * .16), f3 = vnoise(q * .035); s.alb *= mix(1., .74 + .26 * f1 + .16 * f2 + .16 * f3, 1. - white) * mix(vec3(1.), vec3(.90, .84, .84), red); s.N = normalize(s.N + (vec3(f1, vnoise(q * .55 + 9.), f2) - .5) * .30 * (1. - white)); } s.alb = mix(vec3(lum(s.alb)), s.alb, .88) + .004; s.trans = vec3(0.);
#endif
  }
#elif defined(BIRD)
  { if (!gl_FrontFacing){ s.N = -s.N; s.Ng = -s.Ng; } vec3 c = vCol.rgb * vec3(.50, .54, .60); float r = vV.x, fe = vnoise(vL.xz * vec2(160., 70.)) * .25 + .87; if (r > .93) c = mix(c, vec3(.42, .40, .37), .7); else if (r > .74) c *= vec3(1.25, .86, .66); else if (r < .20) c *= .55; c *= fe; 
#ifndef FLY
    float nk = smoothstep(.165, .185, vL.y) * (1. - smoothstep(.215, .232, vL.y)) * step(vAux, 3.5);
#else
    float nk = smoothstep(-.07, -.09, vL.z) * (1. - smoothstep(-.118, -.13, vL.z)) * step(abs(vL.x), .04);
#endif
    float iri = pow(1. - sat(dot(s.N, V)), 1.4); s.f0 = mix(vec3(.04), mix(vec3(.05, .20, .10), vec3(.20, .06, .20), sat(iri * 1.4)), nk); s.alb = c; s.rough = mix(.72, .42, nk); s.sheen = .5; s.trans = vAux > .5 && vAux < 2.5 ? c * .35 : vec3(0.); s.so = .7; s.ao = vAux < .5 ? .75 + .25 * s.N.y : 1.; }
#else
  { float m = floor(vCol.a + .5); 
#ifdef BOARD
    s.gi *= m > 18.5 ? .38 : .72; s.so = m > 18.5 ? .4 : .7;
#endif
    if (m == 13.) road(s, vP); else { 
    if (m == 9. || m == 10.) { if (dot(s.Ng, V) < 0.) { s.N = -s.N; s.Ng = -s.Ng; } }
    float so = s.so; surface(s, m, vUv, vP, vCol.rgb, vAux); 
#ifdef BOARD
    s.so = so;
#endif
    vec3 e0 = shE(s.Ng); s.gi *= clamp(lum(shE(s.N)) / max(lum(e0), 1e-3), .5, 1.7); } }
#endif
  shade(s, vP, col, spec, w); emit(col, spec, w, s.N, s.rough, s.ssr); }`;

/** Vetri: strato premoltiplicato composto dopo la geometria opaca */
export const FS_GLASS = LIB + LIGHT + /* glsl */`
in vec3 vP, vN; in vec2 vUv; in float vAux; in vec4 vC, vPv; layout(location = 0) out vec4 o0; uniform vec4 uTint; uniform sampler2D tPlN;
void main(){ vec3 N = normalize(vN), V = normalize(uCam - vP); if (dot(N, V) < 0.) N = -N; float car = uTint.w; vec2 q = car > .5 ? vP.xz * .4 + vP.y * .3 : vP.zy * .55 + vAux * 3.; vec2 b = texture(tPlN, q * .35).xy * 2. - 1.; vec3 Ng = N; N = normalize(N + vec3(b.x, b.y, b.y - b.x) * (car > .5 ? .006 : .022)); float nv = sat(dot(N, V)), F = .04 + .96 * pow(1. - nv, 5.); F = F * (car > .5 ? 1.0 : 1.75);
  vec3 R = reflect(-V, N); float dirt = vnoise(q * 9.) * .5 + vnoise(q * 31.) * .5; vec3 c = (car > .5 ? envS(vP, R, .16) : env(vP, R, .06)) * F; float sh = sun(vP, Ng * sign(dot(Ng, uSunDir))); c += uSunCol * PI * sh * ggx(N, V, uSunDir, .09) * .05; c += vec3(.55, .52, .48) * uSunCol * sh * .012 * dirt; float a = car > .5 ? .42 + F * .5 : .10 + F * .9; c += (1. - F) * vec3(.012, .016, .015) * a; a = sat(a + dirt * .03); float T = hazeT(uCam, vP); o0 = vec4(min(c, vec3(120.)) * T + hazeCol(-V) * (1. - T) * a, a); }`;
/** Cavi: mai piu' sottili di un pixel, l'opacita' tiene conto della copertura reale */
export const FS_CAVO = LIB + LIGHT + `in vec3 vP, vN; in float vAux; layout(location = 0) out vec4 o0; void main(){ vec3 V = normalize(uCam - vP), N = normalize(vN); float a = sat(vAux * 1.55 * min(1., .35 + abs(dot(N, V)))), sh = sun(vP, N); vec3 c = vec3(.022) * (shE(N) + uSunCol * sh * sat(dot(N, uSunDir))) + uSunCol * sh * .05 * pow(sat(1. - abs(dot(normalize(uSunDir + V), normalize(cross(N, vec3(0., 1., 0.)) + 1e-4)))), 24.) * 0.; float T = hazeT(uCam, vP); o0 = vec4((c * T + hazeCol(-V) * (1. - T)) * a, a); }`;
/** Ombra di contatto (occlusione ambientale) sotto tavola e piccioni */
export const VS_BLOB = /* glsl */`precision highp float; uniform mat4 uVP; in vec3 position; in vec4 iA, iB, iC; out vec2 vU; out float vK; void main(){ vU = position.xz * 2.; vK = iC.w; gl_Position = uVP * vec4(iA.xyz + iB.xyz * position.x + iC.xyz * position.z, 1.); }`;
export const FS_BLOB = /* glsl */`precision highp float; in vec2 vU; in float vK; layout(location = 0) out vec4 o0; void main(){ float r = length(vU); if (r > 1.) discard; float k = 1. - r * r; o0 = vec4(0., 0., 0., vK * k * k); }`;

/** Goccioline sollevate dalle ruote: scie orientate secondo il moto relativo alla camera */
export const VS_GOCCE = `precision highp float; uniform mat4 uVP; uniform vec3 uCam, uVc; in vec3 position; in vec4 iA, iB; out vec2 vU; out float vK; out vec3 vP; void main(){ vec3 a = (iB.xyz - uVc) * .009, V = normalize(uCam - iA.xyz), s = normalize(cross(a, V) + 1e-5) * iA.w; a += normalize(a + 1e-5) * iA.w * 2.; vU = position.xz * 2.; vK = iB.w; vP = iA.xyz + a * position.x + s * 2. * position.z; gl_Position = uVP * vec4(vP, 1.); }`;
export const FS_GOCCE = LIB + SKYF + `in vec2 vU; in float vK; in vec3 vP; layout(location = 0) out vec4 o0; void main(){ float r = dot(vU, vU); if (r > 1.) discard; vec3 d = normalize(vP - uCam); float a = vK * (1. - r); vec3 c = skyAt(normalize(d + vec3(0., .55, 0.)), 5.) * .75 + uSunCol * .10 * pow(sat(dot(d, uSunDir)), 5.); o0 = vec4(c * a, a); }`;
const FSQ = /* glsl */`in vec2 vU;`;
export const VS_FS = /* glsl */`precision highp float; in vec3 position; out vec2 vU; void main(){ vU = position.xy * .5 + .5; gl_Position = vec4(position.xy, 1., 1.); }`;
/** Cielo + Vesuvio (lastra resa a parte, foschia calcolata qui) */
export const FS_SKY = LIB + SKYF + OUT.replace('in vec4 vC, vPv;', '') .replace(/void emit[\s\S]*/, '') + FSQ + /* glsl */`
uniform mat4 uIVP, uVPn, uVPp; uniform sampler2D uMount; uniform vec4 uMR; uniform float uMK;
void main(){ vec4 h = uIVP * vec4(vU * 2. - 1., 1., 1.); vec3 d = normalize(h.xyz / h.w - uCam); vec3 c = skyAt(d, 0.) * vec3(.93, 1.04, 1.0); float az = degrees(atan(d.x, -d.z)), el = degrees(asin(d.y)); float mu = dot(d, uSunDir); c += vec3(1., .74, .45) * (exp((mu - 1.) * 900.) * 6. + exp((mu - 1.) * 90000.) * 400.);
  float terra = 0.; vec2 q = vec2((az - uMR.x) / (uMR.y - uMR.x), 1. - (el - uMR.z) / (uMR.w - uMR.z)); if (all(greaterThan(q, vec2(.001))) && all(lessThan(q, vec2(.999)))){ vec4 m = texture(uMount, q); vec3 a = pow(max(m.rgb, 0.), vec3(2.2)) * uMK; vec3 p = uCam + d * 5400.; float T = hazeT(uCam, p) * mix(.40, .66, smoothstep(-.5, 9.5, el)); vec3 mc = a * T + hazeCol(d) * vec3(.60, .85, 1.04) * (1. - T) * .78; terra = smoothstep(.25, .75, m.a); c = mix(c, mc, terra); }
  if (d.y < 0.002) c = mix(c, hazeCol(d), smoothstep(.002, -.004, d.y) * (1. - terra)); vec4 P = vec4(uCam + d * 20000., 1.), n = uVPn * P, p = uVPp * P; o0 = vec4(c, 1.); o1 = vec4(0., 0., 1., 0.); o2 = vec4(0.); o3 = vec4((n.xy / n.w - p.xy / p.w) * .5, 0., 1.); }`;
export const FS_SEA = LIB + SKYF + OUT + /* glsl */`
in vec3 vP; uniform sampler2D uMount; uniform vec4 uMR; void main(){ vec3 d = vP - uCam; float D = length(d); d /= D; if (D > 1500.){ vec2 m = vec2((degrees(atan(d.x, -d.z)) - uMR.x) / (uMR.y - uMR.x), 1. - (degrees(asin(d.y)) - uMR.z) / (uMR.w - uMR.z)); if (m.x > 0. && m.x < 1. && m.y < 1. && textureLod(uMount, m, 0.).a > .5) discard; }   // oltre la costa vesuviana il mare finisce
  vec2 q = vP.xz; float a = vnoise(q * .06 + uTime * .3) + vnoise(q * .021 - uTime * .12), b = vnoise(q.yx * .055 - uTime * .27) + vnoise(q.yx * .019 + 40.); vec2 sl = (vec2(a, b) - 1.) * .16 * exp(-D / 9000.); vec3 N = normalize(vec3(sl.x, 1., sl.y)), R = reflect(d, N); R.y = abs(R.y) + .035; float nv = sat(dot(-d, N)), F = .02 + .98 * pow(1. - nv, 5.) * .62; vec3 c = mix(vec3(.030, .085, .125), skyAt(normalize(R), 2.5) * vec3(.62, .80, 1.), F * .8); vec3 H = normalize(uSunDir - d); float s = 1. - H.y * H.y, g = exp(-s / (H.y * H.y) / .030) / (.030 * PI * pow(H.y, 4.)); c += uSunCol * PI * g * .12 * F * (.55 + .9 * step(.62, vnoise(q * .35 + uTime * 1.3)) * exp(-D / 2500.)); c *= 1. - .25 * smoothstep(.45, .7, vnoise(q * vec2(.0012, .004) + 3.)); emit(c, vec3(0.), 0., N, .2, 0.); }`;

const DEP = /* glsl */`uniform sampler2D tDepth; uniform mat4 uIVP, uVPn, uView; uniform vec2 uZ; vec3 wpos(vec2 u, float d){ vec4 h = uIVP * vec4(vec3(u, d) * 2. - 1., 1.); return h.xyz / h.w; } float lin(float d){ return uZ.x * uZ.y / (uZ.y - d * (uZ.y - uZ.x)); }`;
/** Composizione: riflessioni in screen space sull'asfalto bagnato (ripiego: panorami), foschia, vetri */
export const FS_COMP = LIB + SKYF + FSQ + DEP + /* glsl */`
layout(location = 0) out vec4 o0; uniform sampler2D t0, t1, t2, tGlass; uniform int uSteps;
vec4 ssr(vec3 P, vec3 R, float rnd, float D){
  float len = min(120., 10. + D * 6.); vec3 E = P + R * len; vec4 a = uVPn * vec4(P, 1.), b = uVPn * vec4(E, 1.); if (b.w < uZ.x){ float t = (a.w - uZ.x * 1.05) / (a.w - b.w); b = mix(a, b, t); } vec3 A = a.xyz / a.w, B = b.xyz / b.w; float ia = 1. / a.w, ib = 1. / b.w; vec2 dl = B.xy - A.xy; float t = 1.; vec2 lim = (sign(dl) - A.xy) / (abs(dl) + 1e-6) * sign(dl); vec2 tl = (sign(dl) * vec2(1.) - A.xy) / dl; t = min(1., min(abs(dl.x) > 1e-5 ? tl.x : 1., abs(dl.y) > 1e-5 ? tl.y : 1.)); float px = length(dl * t * uRes * .5); if (px < 2.) return vec4(0.);
  float n = float(uSteps), pt = 0., pz = a.w; for (int i = 0; i < uSteps; i++){ float f = (float(i) + rnd) / n; f = f * (.25 + .75 * f) * t; vec2 u = mix(A.xy, B.xy, f) * .5 + .5; float rz = 1. / mix(ia, ib, f), d = textureLod(tDepth, u, 0.).r, sz = lin(d); float th = max(abs(rz - pz) * 1.4, .12 + rz * .012);
    if (rz > sz + .002 * rz && d < 1. && rz - sz < th + .25){ float lo = pt, hi = f, dz = abs(rz - pz); for (int j = 0; j < 7; j++){ float m = (lo + hi) * .5; u = mix(A.xy, B.xy, m) * .5 + .5; rz = 1. / mix(ia, ib, m); if (rz > lin(textureLod(tDepth, u, 0.).r)) hi = m; else lo = m; } u = mix(A.xy, B.xy, hi) * .5 + .5; vec2 e = smoothstep(vec2(0.), vec2(.06), u) * (1. - smoothstep(vec2(.94), vec2(1.), u)); float sd = textureLod(tDepth, u, 0.).r; rz = 1. / mix(ia, ib, hi); if (rz - lin(sd) > .08 + rz * .010 + dz * .03){ pt = f; pz = rz; continue; } vec3 c = textureLod(t0, u, 0.).rgb + textureLod(t2, u, 0.).rgb; vec3 hp = wpos(u, sd); float T = hazeT(P, hp); return vec4(min(c, vec3(24.)) * T + hazeCol(R) * (1. - T), e.x * e.y); } pt = f; pz = rz; }
  vec2 u = mix(A.xy, B.xy, t) * .5 + .5; if (R.y > 0. && len > 60.){ vec4 q = uVPn * vec4(P + R * 3e4, 1.); if (q.w > 0.){ u = q.xy / q.w * .5 + .5; if (all(greaterThan(u, vec2(.0))) && all(lessThan(u, vec2(1.))) && textureLod(tDepth, u, 0.).r >= 1.){ vec2 e = smoothstep(vec2(0.), vec2(.08), u) * (1. - smoothstep(vec2(.9), vec2(1.), u)); return vec4(min(textureLod(t0, u, 0.).rgb, vec3(24.)), e.x * e.y); } } } return vec4(0.); }
void main(){ vec2 u = vU; float d = textureLod(tDepth, u, 0.).r; vec4 c = textureLod(t0, u, 0.); vec3 col = c.rgb; if (d < 1.){ vec4 g = textureLod(t1, u, 0.), s = textureLod(t2, u, 0.); vec3 P = wpos(u, d); if (g.a > .5){ vec3 N = octD(g.xy), V = normalize(uCam - P); float r1 = ign(gl_FragCoord.xy, uFrame), r2 = ign(gl_FragCoord.yx + 31., uFrame + 17.); float a = g.z * g.z; a = min(a, .20); vec3 T = normalize(cross(N, vec3(0., 0., 1.))), B = cross(N, T); float t = a * sqrt(r1 / (1. - r1 * .82)) * .8, ph = 6.2832 * r2; vec3 H = normalize(N + (T * cos(ph) + B * sin(ph)) * t); vec3 R = reflect(-V, H); if (R.y < .015) R.y = .015; R = normalize(R); float D = distance(P, uCam); vec4 h = s.a > .002 ? ssr(P + N * .01, R, fract(hash(gl_FragCoord.xy * .731 + 3.7) + uFrame * .61803399), D) : vec4(0.); h.a *= 1. - smoothstep(.45, .8, g.z); col += mix(s.rgb, h.rgb * s.a, h.a); } col = haze(col, P); } vec4 gl = textureLod(tGlass, u, 0.); col = col * (1. - gl.a) + gl.rgb; o0 = vec4(max(col, vec3(0.)), 1.); }`;

export const FS_TAA = /* glsl */`precision highp float; in vec2 vU; layout(location = 0) out vec4 o0; uniform sampler2D tCur, tHist, tVel, tDepth; uniform vec2 uRes; uniform float uReset, uBlend, uVelK;
vec3 Y(vec3 c){ return vec3(dot(c, vec3(.25, .5, .25)), dot(c, vec3(.5, 0., -.5)), dot(c, vec3(-.25, .5, -.25))); } vec3 iY(vec3 c){ return vec3(c.x + c.y - c.z, c.x + c.z, c.x - c.y - c.z); } vec3 tm(vec3 c){ return c / (1. + max(c.r, max(c.g, c.b))); } vec3 itm(vec3 c){ return c / max(1. - max(c.r, max(c.g, c.b)), 1e-4); }
vec3 cat(vec2 u){ vec2 p = u * uRes, c = floor(p - .5) + .5, f = p - c, w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f), w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f), w12 = w1 + w2, t0 = (c - 1.) / uRes, t3 = (c + 2.) / uRes, t12 = (c + w2 / w12) / uRes; vec4 r = vec4(0.);
#define A(x, y, w) { vec3 q = tm(textureLod(tHist, vec2(x, y), 0.).rgb); r += vec4(q, 1.) * (w); }
A(t12.x, t0.y, w12.x * w0.y) A(t0.x, t12.y, w0.x * w12.y) A(t12.x, t12.y, w12.x * w12.y) A(t3.x, t12.y, w3.x * w12.y) A(t12.x, t3.y, w12.x * w3.y) return max(r.rgb / r.w, vec3(0.)); }
void main(){ vec2 px = 1. / uRes; float bd = 2.; vec2 bo = vec2(0.); vec3 m1 = vec3(0.), m2 = vec3(0.), mn = vec3(9.), mx = vec3(-9.), cur = vec3(0.); float ws = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 o = vec2(x, y); float d = textureLod(tDepth, vU + o * px, 0.).r; if (d < bd){ bd = d; bo = o; } vec3 c = Y(tm(textureLod(tCur, vU + o * px, 0.).rgb)); m1 += c; m2 += c * c; mn = min(mn, c); mx = max(mx, c); float w = exp(-dot(o, o) * 1.9); cur += c * w; ws += w; } cur /= ws;
  vec2 v = textureLod(tVel, vU + bo * px, 0.).xy * uVelK, h = vU - v; if (uReset > .5 || any(lessThan(h, vec2(0.))) || any(greaterThan(h, vec2(1.)))){ o0 = vec4(itm(iY(cur)), 1.); return; } m1 /= 9.; vec3 sd = sqrt(max(m2 / 9. - m1 * m1, 0.)); float sp = length(v * uRes), g = uVelK < .5 ? 3. : mix(1.35, .95, clamp(sp / 24., 0., 1.)); vec3 lo = max(mn, m1 - g * sd), hi = min(mx, m1 + g * sd), H = Y(cat(h)); vec3 c = (lo + hi) * .5, e = (hi - lo) * .5 + 1e-4, dv = H - c, a = abs(dv / e); float k = max(a.x, max(a.y, a.z)); H = k > 1. ? c + dv / k : H; float b = uVelK < .5 ? uBlend : mix(uBlend, max(uBlend, .16), clamp(sp / 60., 0., 1.)); o0 = vec4(itm(max(iY(mix(H, cur, b)), vec3(0.))), 1.); }`;

export const FS_TILE = /* glsl */`precision highp float; in vec2 vU; layout(location = 0) out vec4 o0; uniform sampler2D tVel; uniform vec2 uPx; uniform float uN; void main(){ vec2 b = vec2(0.); float m = -1.; for (float y = 0.; y < uN; y++) for (float x = 0.; x < uN; x++){ vec2 v = textureLod(tVel, vU + (vec2(x, y) - (uN - 1.) * .5) * uPx, 0.).xy; float l = dot(v, v); if (l > m){ m = l; b = v; } } o0 = vec4(b, 0., 1.); }`;
/** Sfocatura di movimento: otturatore a 180 gradi, separa primo piano e sfondo con la profondita' */
export const FS_MB = LIB + FSQ + DEP + /* glsl */`layout(location = 0) out vec4 o0; uniform sampler2D tCol, tVel, tTile; uniform float uShut; uniform int uTaps;
void main(){ vec3 c0 = textureLod(tCol, vU, 0.).rgb; float j = ign(gl_FragCoord.xy, 0.) - .5; vec2 v = textureLod(tTile, vU + (vec2(ign(gl_FragCoord.xy, 3.), ign(gl_FragCoord.yx, 5.)) - .5) * 14. / uRes, 0.).xy * uShut, vc = textureLod(tVel, vU, 0.).xy * uShut; float lv = length(v * uRes), lc = length(vc * uRes); if (lv < .75){ o0 = vec4(c0, 1.); return; } float mxl = 74.; v *= min(1., mxl / lv); lv = min(lv, mxl); float z0 = lin(textureLod(tDepth, vU, 0.).r); vec4 s = vec4(c0, 1.) / max(1.5, lc * .5 / float(uTaps) + 1.); for (int i = 0; i < uTaps; i++){ float t = (float(i) + .5 + j) / float(uTaps) - .5; vec2 d = (i & 1) == 1 ? normalize(vc + 1e-9) * min(lc, mxl) / uRes : v; if (lc < .75) d = v; vec2 u = clamp(vU + d * t, vec2(.0005), vec2(.9995)); float z = lin(textureLod(tDepth, u, 0.).r), l = min(length(textureLod(tVel, u, 0.).xy * uRes) * uShut, mxl), r = abs(t) * length(d * uRes); float fg = sat(1. + (z0 - z) / (.02 * z0 + .05)), bg = sat(1. + (z - z0) / (.02 * z0 + .05)); float w = fg * sat(1. + (l * .5 - r) * .5) + bg * sat(1. + (lc * .5 - r) * .5) + sat(1. + l * .5 - r) * sat(1. + lc * .5 - r) * .5; s += vec4(mix(c0, textureLod(tCol, u, 0.).rgb, smoothstep(.6, 3., max(l, lc))), 1.) * w; } o0 = vec4(s.rgb / s.a, 1.); }`;
export const FS_DOWN = /* glsl */`precision highp float; in vec2 vU; layout(location = 0) out vec4 o0; uniform sampler2D tCol; uniform vec2 uPx; uniform float uFirst; vec3 T(vec2 o){ vec3 c = textureLod(tCol, vU + o * uPx, 0.).rgb; if (uFirst > .5){ float l = max(c.r, max(c.g, c.b)); c *= smoothstep(1.1, 4.5, l); c = min(c, vec3(40.)); c /= 1. + .03 * l; } return c; } void main(){ vec3 a = T(vec2(-1., -1.)) + T(vec2(1., -1.)) + T(vec2(-1., 1.)) + T(vec2(1., 1.)), b = T(vec2(-2., -2.)) + T(vec2(2., -2.)) + T(vec2(-2., 2.)) + T(vec2(2., 2.)), c = T(vec2(0., -2.)) + T(vec2(0., 2.)) + T(vec2(-2., 0.)) + T(vec2(2., 0.)); o0 = vec4(a * .125 + b * .03125 + c * .0625 + T(vec2(0.)) * .125, 1.); }`;
export const FS_UP = /* glsl */`precision highp float; in vec2 vU; layout(location = 0) out vec4 o0; uniform sampler2D tCol, tAdd; uniform vec2 uPx; uniform float uK; void main(){ vec3 c = vec3(0.); c += textureLod(tCol, vU, 0.).rgb * 4.; for (int i = 0; i < 4; i++){ vec2 o = i == 0 ? vec2(1, 0) : i == 1 ? vec2(-1, 0) : i == 2 ? vec2(0, 1) : vec2(0, -1); c += textureLod(tCol, vU + o * uPx, 0.).rgb * 2.; vec2 d = i == 0 ? vec2(1, 1) : i == 1 ? vec2(-1, 1) : i == 2 ? vec2(1, -1) : vec2(-1, -1); c += textureLod(tCol, vU + d * uPx, 0.).rgb; } o0 = vec4(c / 16. * uK + textureLod(tAdd, vU, 0.).rgb, 1.); }`;
/** Sviluppo: esposizione, bloom, AgX, contrasto da pellicola, vignettatura e grana */
export const FS_OUT = LIB + FSQ + /* glsl */`layout(location = 0) out vec4 o0; uniform sampler2D tCol, tBloom; uniform float uExp, uGrain, uBloom, uSharp, uFade; uniform vec3 uWB;
vec3 agx(vec3 c){ const mat3 I = mat3(.856627153315983, .0951212405381588, .0482516061458583, .137318972929847, .761241990602591, .101439036467562, .11189821299995, .0767994186031903, .811302368396859); const mat3 toR = mat3(.6274, .0691, .0164, .3293, .9195, .0880, .0433, .0113, .8956); const mat3 frR = mat3(1.6605, -.1246, -.0182, -.5876, 1.1329, -.1006, -.0728, -.0083, 1.1187); const mat3 O = mat3(1.1271005818144368, -.1413297634984383, -.14132976349843826, -.11060664309660323, 1.157823702216272, -.11060664309660294, -.016493938717834573, -.016493938717834257, 1.2519364065950405);
  c = I * (toR * c); c = sat((log2(max(c, 1e-10)) + 12.47393) / 16.5); vec3 x2 = c * c, x4 = x2 * x2; c = 15.5 * x4 * x2 - 40.14 * x4 * c + 31.96 * x4 - 6.868 * x2 * c + .4298 * x2 + .1191 * c - .00232; float l = lum(c); c = pow(max(c, 0.), vec3(1.13)); l = lum(c); c = l + (c - l) * 1.12; c = O * c; c = pow(max(c, 0.), vec3(2.2)); return sat(frR * c); }
void main(){ vec2 u = vU, q = u - .5; float r2 = dot(q * vec2(1., uRes.y / uRes.x) * 2., q * vec2(1., uRes.y / uRes.x) * 2.); vec2 ca = q * r2 * .0006; vec2 p = 1. / uRes; vec3 c = vec3(textureLod(tCol, u + ca, 0.).r, textureLod(tCol, u, 0.).g, textureLod(tCol, u - ca, 0.).b); vec3 b = (textureLod(tCol, u + vec2(p.x, 0.), 0.).rgb + textureLod(tCol, u - vec2(p.x, 0.), 0.).rgb + textureLod(tCol, u + vec2(0., p.y), 0.).rgb + textureLod(tCol, u - vec2(0., p.y), 0.).rgb) * .25; vec3 dl = c - b; c = max(c + dl * uSharp / (1. + 2. * abs(lum(dl)) / (lum(b) + .05)), vec3(0.)); c += textureLod(tBloom, u, 0.).rgb * uBloom; c *= uWB * uExp * (1. - .18 * smoothstep(.15, 1.25, r2)); c *= mix(vec3(.86, 1.01, 1.10), vec3(1.), smoothstep(0., .16, lum(c))); vec3 o = agx(c); o = pow(o, vec3(1. / 2.2));
  o = mix(o, o * o * (3. - 2. * o), .12); o += vec3(.006, .002, -.006) * (1. - o) * 0. ; float l = lum(o); o = mix(vec3(l), o, 1.0); float g = (hash(gl_FragCoord.xy + fract(uFrame * .137) * 511.) + hash(gl_FragCoord.xy * 1.31 + 77. + fract(uFrame * .713) * 311.) - 1.); o += g * uGrain * (.35 + .65 * (1. - abs(l * 2. - 1.))); o0 = vec4(sat(o) * uFade, 1.); }`;
