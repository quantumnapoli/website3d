// Riga: due passaggi.
// 1. RILIEVO: raymarching di forme SDF (bassotto, busta, sveglia, tazza) in un buffer piccolo.
//    Canali: r = altezza sul foglio, g = scuro (spessore della riga), b = pieno d'inchiostro, a = rosso.
// 2. FOGLIO: ogni riga del quaderno sale di quanto è alto il rilievo sotto di lei, come in una scansione laser.
//    Le righe davanti (più in basso) coprono quelle dietro.

export const VERT = /* glsl */`
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

export const RELIEF = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform vec4 uView;      // centro x, y, semialtezza, aspect
uniform float uT, uA, uB, uMix, uRise, uYaw, uPitch;
uniform vec4 uPos;       // x, y, scala, -
uniform float uLen, uLie, uBlink, uWag, uEar, uBreath;
uniform vec2 uLook;      // rotazione della testa (z, y)
uniform vec3 uClock;     // angoli ore, minuti, secondi
uniform sampler2D uText; uniform float uTextOn; uniform vec4 uTextBox;

float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float cap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); return length(pa - ba * h) - r; }
float cone(vec3 p, vec3 a, vec3 b, float ra, float rb){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); return length(pa - ba * h) - mix(ra, rb, h); }
float ell(vec3 p, vec3 r){ float k0 = length(p / r), k1 = length(p / (r * r)); return k0 * (k0 - 1.) / k1; }
float rbox(vec3 p, vec3 b, float r){ vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

// testa del bassotto nel suo spazio locale: sfera, muso lungo, orecchia che pende
vec3 headSpace(vec3 p){
  vec3 piv = vec3(uLen + mix(.30, .34, uLie), mix(.40, .10, uLie), 0.);
  p -= piv;
  p.xy = rot(-uLook.x + uLie * .30) * p.xy;
  p.xz = rot(uLook.y) * p.xz;
  return p;
}
float gEar; // distanza dall'orecchia: serve a disegnarla più scura del resto
float dog(vec3 p){
  float L = uLen;
  p.y += uLie * .30;
  float br = uBreath * .025;
  float d = cap(p, vec3(-L, .0, 0.), vec3(L, .03, 0.), .255 + br);
  d = smin(d, length(p - vec3(L + .02, -.01, 0.)) - .30, .22);
  d = smin(d, length(p - vec3(-L - .02, .0, 0.)) - .285, .2);
  float lg = mix(1., .22, uLie);
  float step = sin(uT * 1.6) * .012;
  for (int i = 0; i < 4; i++) {
    float f = i < 2 ? 1. : -1.; float z = (i == 0 || i == 2) ? .15 : -.13;
    float x = f * (L - .02) + (z > 0. ? .06 : -.20);
    float leg = cap(p, vec3(x, -.1, z), vec3(x, -.12 - .40 * lg, z), .074);
    leg = smin(leg, ell(p - vec3(x + .055 + uLie * .12, -.15 - .41 * lg, z), vec3(.125, .066, .09)), .06);
    d = smin(d, leg, .09);
  }
  // coda
  vec3 t0 = vec3(-L - .22, .08, 0.);
  vec3 t1 = t0 + vec3(-.30, mix(.14, -.10, uLie) + uWag * .10, uWag * .12);
  vec3 t2 = t1 + vec3(-.20, mix(.26, -.06, uLie) + uWag * .12, uWag * .10);
  d = smin(d, min(cone(p, t0, t1, .085, .055), cone(p, t1, t2, .055, .028)), .08);
  // collo e testa
  vec3 h = headSpace(p);
  vec3 piv = vec3(L + mix(.30, .34, uLie), mix(.40, .10, uLie), 0.);
  d = smin(d, cone(p, vec3(L + .04, .08, 0.), piv + vec3(.02, .05, 0.), .24, .175), .16);
  float hd = ell(h - vec3(.10, .15, 0.), vec3(.235, .205, .19));
  hd = smin(hd, cone(h, vec3(.18, .11, 0.), vec3(.60, .02, 0.), .15, .088), .12);
  hd = smin(hd, ell(h - vec3(.40, -.045, 0.), vec3(.22, .05, .07)), .05);
  hd = smin(hd, length(h - vec3(.655, .055, 0.)) - .062, .03);
  d = smin(d, hd, .1);
  // orecchia
  vec3 e = h - vec3(-.02, .20, .17);
  e.xy = rot(uEar) * e.xy;
  float ear = ell(e - vec3(-.04, -.19, .03), vec3(.145, .27, .065));
  gEar = ear;
  d = smin(d, ear, .035);
  return d;
}
vec2 dogInk(vec3 p){
  p.y += uLie * .30;
  vec3 h = headSpace(p);
  float eye = length((h.xy - vec2(.19, .185)) * vec2(1., mix(1., 7., uBlink))) - .050;
  float nose = length(h - vec3(.665, .06, 0.)) - .085;
  float collar = abs(dot(p - vec3(uLen + .17, .22, 0.), normalize(vec3(.62, .78, 0.)))) - .038;
  collar = max(collar, length(p - vec3(uLen + .17, .22, 0.)) - .34);
  collar = mix(collar, 1., step(.5, uLie));
  return vec2(h.z > 0. && eye < .034 ? (eye < 0. ? 1. : -1.) : 0., min(nose, collar) < 0. ? 1. : 0.);
}
float seg2(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0., 1.)); }
float envelope(vec3 p){
  float d = rbox(p, vec3(1.02, .68, .16), .07);
  vec2 q = vec2(abs(p.x), p.y);
  float flap = seg2(q, vec2(1.0, .66), vec2(0., -.10));
  float low = seg2(q, vec2(1.0, -.66), vec2(.34, .02));
  float g = min(flap, low);
  d = max(d, -(max(g - .030, .10 - p.z)));
  d = smin(d, ell(p - vec3(0., -.10, .17), vec3(.17, .17, .08)), .02);
  return d;
}
float clock(vec3 p){
  float r = length(p.xy);
  float d = max(r - .74, abs(p.z) - .17) - .05;
  d = max(d, -max(r - .60, .13 - p.z));
  vec2 q = vec2(abs(p.x), p.y);
  float bell = ell(vec3(rot(-.72) * (q - vec2(.50, .80)), p.z), vec3(.27, .19, .2));
  bell = max(bell, -(dot(q - vec2(.50, .80), normalize(vec2(.6, .8))) + .07));
  d = min(d, bell);
  d = smin(d, cap(p, vec3(0., .74, 0.), vec3(0., .96, 0.), .035), .04);
  d = min(d, length(p - vec3(0., .99, 0.)) - .07);
  d = smin(d, cap(vec3(q, p.z), vec3(.42, -.58, 0.), vec3(.60, -.90, 0.), .06), .05);
  vec2 hv = vec2(sin(uClock.x), cos(uClock.x)), mv = vec2(sin(uClock.y), cos(uClock.y));
  d = min(d, cap(p, vec3(0., 0., .18), vec3(hv * .30, .18), .055));
  d = min(d, cap(p, vec3(0., 0., .18), vec3(mv * .46, .18), .042));
  return d;
}
vec2 clockInk(vec3 p){
  vec2 hv = vec2(sin(uClock.x), cos(uClock.x)), mv = vec2(sin(uClock.y), cos(uClock.y)), sv = vec2(sin(uClock.z), cos(uClock.z));
  float d = min(seg2(p.xy, vec2(0.), hv * .30) - .055, seg2(p.xy, vec2(0.), mv * .46) - .042);
  float a = atan(p.x, p.y) / 6.2831853 * 12.; float r = length(p.xy);
  float tick = max(abs(fract(a + .5) - .5) * r * .52 - .022, abs(r - .535) - .045);
  d = min(d, tick);
  float s = min(seg2(p.xy, -sv * .1, sv * .5) - .016, r - .07);
  return vec2(d < 0. && p.z > 0. ? 1. : 0., s < 0. && p.z > 0. ? 1. : 0.);
}
float cup(vec3 p){
  float y = clamp((p.y + .55) / 1.1, 0., 1.);
  float R = mix(.46, .72, sqrt(y));
  float d = max(length(p.xz) - R, abs(p.y) - .55) * .85 - .035;
  float inn = max(length(p.xz) - R + .07, .30 - p.y);
  d = max(d, -inn);
  vec3 h = p - vec3(.80, .06, 0.);
  h.x *= .92;
  float to = length(vec2(length(h.xy) - .27, h.z)) - .075;
  d = smin(d, to, .07);
  d = min(d, max(ell(p - vec3(0., -.62, 0.), vec3(1.10, .13, 1.10)) * .8, -ell(p - vec3(0., -.50, 0.), vec3(.95, .12, .95))));
  return d;
}
vec2 cupInk(vec3 p){ // una riga rossa gira intorno alla tazza
  return vec2(0., abs(p.y - .10) < .075 && length(p.xz) > .5 && length(p.xz) < .78 && p.x < .70 ? 1. : 0.);
}
float shape(float id, vec3 p){
  if (id < .5) return dog(p);
  if (id < 1.5) return envelope(p);
  if (id < 2.5) return clock(p);
  return cup(p);
}
vec2 inkOf(float id, vec3 p){
  if (id < .5) return dogInk(p);
  if (id < 1.5) return vec2(0., length(p.xy - vec2(0., -.10)) < .15 ? 1. : 0.);
  if (id < 2.5) return clockInk(p);
  return cupInk(p);
}
float map(vec3 p){
  if (uMix < .001) return shape(uA, p);
  if (uMix > .999) return shape(uB, p);
  return mix(shape(uA, p), shape(uB, p), uMix);
}
void main(){
  vec2 w = uView.xy + (vUv * 2. - 1.) * vec2(uView.w, 1.) * uView.z;
  vec4 o = vec4(0.);
  if (uRise > .002) {
    vec3 ro = vec3((w - uPos.xy) / uPos.z, 1.4), rd = vec3(0., 0., -1.);
    mat2 rx = rot(uPitch); ro.yz = rx * ro.yz; rd.yz = rx * rd.yz;
    mat2 ry = rot(uYaw); ro.xz = ry * ro.xz; rd.xz = ry * rd.xz;
    float t = 0.; float d = 1.; bool hit = false;
    for (int i = 0; i < 44; i++) {
      d = map(ro + rd * t);
      if (d < .004) { hit = true; break; }
      t += d * .92;
      if (t > 2.8) break;
    }
    if (hit) {
      vec3 p = ro + rd * t; vec2 e = vec2(.006, 0.);
      vec3 n = normalize(vec3(map(p + e.xyy) - map(p - e.xyy), map(p + e.yxy) - map(p - e.yxy), map(p + e.yyx) - map(p - e.yyx)));
      n.xz = n.xz * ry; n.yz = n.yz * rx;
      float l = clamp(dot(n, normalize(vec3(-.45, .75, .55))), 0., 1.);
      float rim = pow(1. - clamp(n.z, 0., 1.), 1.6);
      // l'altezza scende a zero sul contorno: le righe salgono sul corpo invece di scavalcarlo
      o.r = clamp(1.60 - t, 0., 1.6) * smoothstep(.0, .5, n.z) * uPos.z * uRise;
      o.g = clamp(1.02 - l * 1.02 + rim * .28, .0, 1.) * uRise + .02;
      if (uMix < .001 && uA < .5) { map(p); o.g += .55 * smoothstep(.02, -.01, gEar) * uRise; }
      vec2 k = mix(inkOf(uA, p), inkOf(uB, p), step(.5, uMix));
      if (k.x < 0.) { o.g = .0; o.r += .02; k.x = 0.; } // alone chiaro intorno all'occhio
      o.b = k.x * uRise; o.a = k.y * uRise;
    }
  }
  if (uTextOn > .002) {
    vec2 q = (w - uTextBox.xy) / uTextBox.zw + .5;
    if (q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) {
      float s = 0.; vec2 px = vec2(1. / 1024., 1. / 768.);
      for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) s += texture2D(uText, q + vec2(i, j) * px * 2.2).r;
      s /= 9.;
      o.r = max(o.r, smoothstep(.1, .9, s) * .16 * uTextOn);
      o.g = max(o.g, smoothstep(.35, .6, s) * 1.18 * uTextOn);
    }
  }
  gl_FragColor = o;
}`;

export const SHEET = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D uH;
uniform vec4 uView; uniform vec2 uRes;
uniform float uT, uGap, uAmp, uSwell, uSteam, uReach;
uniform vec2 uNoise;     // disordine a sinistra e a destra del margine
uniform vec2 uInk;       // 0 = foglio bianco, 1 = foglio blu (sinistra, destra)
uniform float uMargin, uMarginOn;
uniform vec3 uPoke;      // x, y, forza
uniform vec4 uRip;       // x, y, età, -
uniform vec3 cPaper, cInk, cRed;

float h1(float n){ return fract(sin(n * 91.345) * 47453.5453); }
float n2(vec2 x){ vec2 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); float n = i.x + i.y * 57.;
  return mix(mix(h1(n), h1(n + 1.), f.x), mix(h1(n + 57.), h1(n + 58.), f.x), f.y); }

vec2 toUv(vec2 w){ return ((w - uView.xy) / (uView.z * vec2(uView.w, 1.))) * .5 + .5; }
vec4 relief(vec2 w){ return texture2D(uH, clamp(toUv(w), 0., 1.)); }

float mW; // posizione del margine nel mondo
float lift(float x, float yk, float k, float r){
  float y = r * uAmp;
  // respiro del foglio
  y += sin(x * 1.3 + k * .21 + uT * .55) * uSwell;
  // disordine: ogni riga perde la sua strada
  float nz = mix(uNoise.y, uNoise.x, smoothstep(.05, -.05, x - mW));
  if (nz > .001) {
    float a = n2(vec2(x * 1.7 + k * 3.1, k * .9 + uT * .35)) - .5;
    float b = n2(vec2(x * 7. - k * 1.7, k * 2.3 - uT * .8)) - .5;
    float c = n2(vec2(x * 27., k * 5.1 + uT * 1.9)) - .5;
    y += nz * (a * 1.15 + b * .42 + c * .12);
  }
  if (uSteam > .001) { // vapore sopra la tazza
    float m = exp(-pow(x / .34, 2.)) * smoothstep(.70, .98, yk) * smoothstep(2.1, .9, yk) * uSteam;
    y += m * sin(x * 9. + yk * 7. - uT * 2.2) * .075;
  }
  vec2 d = vec2(x, yk) - uPoke.xy;
  y += uPoke.z * .20 * exp(-dot(d, d) / .035);
  float rr = length(vec2(x, yk) - uRip.xy);
  y += .10 * exp(-uRip.z * 1.7) * sin((rr - uRip.z * 1.6) * 15.) * exp(-pow((rr - uRip.z * 1.6) / .24, 2.)) * step(uRip.z, 5.);
  return y;
}
void main(){
  vec2 w = uView.xy + (vUv * 2. - 1.) * vec2(uView.w, 1.) * uView.z;
  float px = uView.z * 2. / uRes.y;
  mW = uView.x + (uMargin * 2. - 1.) * uView.w * uView.z;
  float inv = w.x < mW ? uInk.x : uInk.y;
  vec3 paper = mix(cPaper, cInk, inv), ink = mix(cInk, cPaper, inv);
  vec3 col = vec3(0.); float T = 1.;
  float k0 = floor(w.y / uGap);
  // dalla riga più vicina (in basso) alla più lontana: la prima che copre il pixel vince
  for (int i = 0; i < 40; i++) {
    float k = k0 - uReach + float(i);
    float yk = k * uGap;
    vec4 r = relief(vec2(w.x, yk));
    float Y = yk + lift(w.x, yk, k, r.r);
    if (Y + uGap * .62 < w.y) continue;
    float body = smoothstep(.0, .06, r.r + r.g);
    float half_ = uGap * mix(.030, mix(.08, .40, r.g), body);
    half_ = max(half_, px * .55);
    half_ = mix(half_, uGap * .62, smoothstep(.2, .8, r.b));
    half_ = mix(half_, uGap * .50, smoothstep(.2, .8, r.a));
    float dist = abs(Y - w.y);
    if (dist < half_ * 9.) {
      float e = px * 1.5;
      float s = clamp((lift(w.x + e, yk, k, relief(vec2(w.x + e, yk)).r) - (Y - yk)) / e, -9., 9.);
      dist /= sqrt(1. + s * s);
      float a = 1. - smoothstep(half_ - px * .55, half_ + px * .55, dist);
      col += T * a * mix(ink, cRed, smoothstep(.3, .6, r.a));
      T *= 1. - a;
    }
    if (Y > w.y || T < .01) { col += T * paper; T = 0.; break; }
  }
  col += T * paper;
  // margine rosso del quaderno: è lui che mette in ordine
  float md = abs(w.x - mW);
  float mk = 1. - smoothstep(px * 1.2, px * 2.2, md);
  col = mix(col, cRed, mk * uMarginOn);
  gl_FragColor = vec4(col, 1.);
}`;
