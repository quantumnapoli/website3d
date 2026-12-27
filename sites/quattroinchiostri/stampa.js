// QUATTROINCHIOSTRI — il motore di stampa. Un solo shader: retino vero (quattro angoli diversi), sovrapposizione
// sottrattiva degli inchiostri in luce lineare, rulli che stendono il colore, carta con la sua grana.
const VS = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;
const FS = `#version 300 es
precision highp float;
out vec4 fuori;
uniform sampler2D uC, uM, uY, uK, uMuro;
uniform vec2 uRes, uCam; uniform float uS, uAsp, uL, uMuroOn, uGrana, uGuadagno, uTempo;
uniform vec2 uOff[4]; uniform vec4 uAng, uQta, uRx, uPos; uniform vec3 uCarta; uniform float uR, uCop, uCopR; uniform vec2 uEst; uniform float uPerno;
uniform vec4 uLente; // x, y, raggio (px), ingrandimento
const vec3 T[4] = vec3[4](vec3(0., .38, .78), vec3(.80, 0., .20), vec3(1., .84, 0.), vec3(.012));
float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
float fb(vec2 p){ return n2(p) * .5 + n2(p * 2.1 + 7.) * .3 + n2(p * 4.3 + 19.) * .2; }
float lastra(int i, vec2 p, float lod){
  vec2 u = vec2(p.x, p.y / uAsp); if (u.x < 0. || u.y < 0. || u.x > 1. || u.y > 1.) return 0.;
  return i == 0 ? textureLod(uC, u, lod).r : i == 1 ? textureLod(uM, u, lod).r : i == 2 ? textureLod(uY, u, lod).r : textureLod(uK, u, lod).r;
}
// punto di retino: soglia coseno con area uguale al tono; sotto i 3-4 pixel per cella diventa tono pieno
float punto(int i, float a, vec2 p, float cella, out float alt){
  float t = uAng[i], c = cos(t), s = sin(t); vec2 q = mat2(c, -s, s, c) * p * uL;
  float g = .5 * (cos(6.28318 * q.x) + cos(6.28318 * q.y)), x = 1. - 2. * clamp(a * (1. + uGuadagno * (1. - a)), 0., 1.), S = sign(x) * pow(abs(x), 1.5708);
  float m = smoothstep(30., 260., cella); g += (fb(p * uL * 22.) - .5) * .05 * m;
  float w = clamp(3.4 / cella, .002, .7), d = smoothstep(-w, w, g - S); alt = g - S;
  if (a < .012) d *= a / .012;
  return mix(a, d, smoothstep(2.6, 6.2, cella));
}
float lodK;
vec3 stampa(vec2 fr, vec2 p, float cella, float lod){
  vec3 col = uCarta; float fibra = (fb(p * uL * 3.1) - .5) * .05 * smoothstep(20., 200., cella) + (h(floor(fr)) - .5) * uGrana;
  if (uGrana > .03) fibra += (fb(fr * .045) - .5) * uGrana * 1.1 + (n2(fr * vec2(.9, .35)) - .5) * uGrana * .8;
  col *= 1. + fibra;
  float mac = smoothstep(24., 220., cella);
  for (int i = 0; i < 4; i++){
    if (uQta[i] <= 0.) continue;
    float fronte = uRx[i] + (n2(vec2(fr.y * .05, float(i) * 9.)) - .5) * 3.; float st = smoothstep(fronte - 1., fronte + 1., fr.x); if (st <= 0.) continue;
    vec2 q = p - uOff[i]; float alt, a = lastra(i, q, i == 3 ? min(lod, lodK) : lod) * uQta[i], cop = punto(i, a, q, cella, alt) * st;
    float dens = 1. - mac * (.10 * fb(q * uL * 9.) + .05 * n2(q * uL * 70.)); // pellicola non uniforme
    float orlo = mac * exp(-alt * alt * 900.) * .10;                          // bordo del punto, più carico
    col *= mix(vec3(1.), pow(T[i] + .001, vec3(dens + orlo)), cop);
  }
  return col;
}
// un rullo ad asse verticale che va verso sinistra: porta la lastra a specchio, avvolta sulla superficie
vec4 rullo(vec2 fr, float rx, float R, int i, float lod, float pieno){
  float d = (fr.x - rx) / R, su = uEst.x, giu = uEst.y; vec4 o = vec4(0.);
  float ad = abs(d); if (ad >= 1.) return o;
  float corpo = step(su, fr.y) * step(fr.y, giu), dy = min(fr.y - su, giu - fr.y);
  if (corpo < .5 || dy < R * .16){ // anello d'acciaio e perno
    if (-dy > uPerno && corpo < .5) return o; float rr = corpo > .5 ? .985 : .30; float e = d / rr; if (abs(e) >= 1.) return o; float z = sqrt(1. - e * e);
    float l = .10 + .55 * pow(max(0., dot(vec2(e, z), normalize(vec2(-.55, .83)))), 5.) + .35 * exp(-pow((e - .52) * 9., 2.)) + .10 * z;
    l *= .92 + .08 * n2(vec2(fr.y * 2.2, 3.)); if (corpo > .5) l *= .55 + .45 * smoothstep(0., 3., dy) * smoothstep(0., 3., R * .16 - dy);
    return vec4(vec3(l) * vec3(.96, .98, 1.), smoothstep(1., 1. - 1.6 / (R * rr), abs(e)));
  }
  float z = sqrt(1. - d * d), th = asin(d), X = rx - R * (3.14159 + th);
  vec2 p = uCam + (vec2(X, fr.y) - .5 * uRes) / uS, q = p - uOff[i]; float alt, a = max(lastra(i, q, lod) * uQta[i], pieno), c = punto(i, a, q, uS / uL * max(z, .25), alt);
  vec3 ink = pow(T[i] + .001, vec3(1.18)) * .94 + .004, gomma = mix(vec3(.80, .81, .83), T[i], i == 3 ? .97 : .90); vec3 b = mix(gomma, ink, max(c, pieno));
  float lu = max(0., dot(vec2(d, z), normalize(vec2(-.5, .86)))); b *= .16 + .95 * lu * lu + .10 * z;
  float yy = fr.y / uRes.y, righe = .9 + .1 * n2(vec2(d * 3., fr.y * .35)), fin = smoothstep(.0, .1, yy - su / uRes.y) * smoothstep(.0, .1, giu / uRes.y - yy);
  float s1 = smoothstep(.10, .0, abs(d + .50) - .015) * righe, s2 = exp(-pow((d - .66) * 11., 2.)), s3 = smoothstep(.045, 0., abs(d + .26)) * .3;
  b += (s1 * .62 + s3 * .35) * mix(.5, 1., fin) * mix(.75, 1., max(c, pieno)) + s2 * .16; b += pow(1. - z, 4.) * .10;
  return vec4(b, smoothstep(1., 1. - 1.6 / R, ad));
}
float ombra(vec2 fr, float rx, float R){ float d = (fr.x - rx) / R; float y = smoothstep(uEst.x - R * .5, uEst.x + R * .4, fr.y) * smoothstep(uEst.y + R * .5, uEst.y - R * .4, fr.y); return 1. - y * (.52 * exp(-max(0., abs(d - .12) - .9) * 5.5) + .16 * exp(-max(0., abs(d - .5) - .7) * 1.5)); }
void main(){
  vec2 fr = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y); float S = uS; vec2 p = uCam + (fr - .5 * uRes) / uS; float vetro = 0., bordo = 0.;
  if (uLente.z > 0.){ // contafili: dentro la lente la stessa stampa, ingrandita
    vec2 v = fr - uLente.xy; float r = length(v) / uLente.z; vetro = smoothstep(1., 1. - 1.5 / uLente.z, r); bordo = r;
    if (r < 1.){ float k = uLente.w * (1. - .16 * r * r); vec2 c = uCam + (uLente.xy - .5 * uRes) / uS; p = c + v / (uS * k); S = uS * uLente.w; }
  }
  float cella = S / uL, tw = float(textureSize(uC, 0).x), lod = max(0., log2(tw / S)); lodK = lod; if (cella > 5.) lod = max(lod, log2(tw / uL) - 1.4);
  vec3 col;
  bool fuoriP = p.x < -.004 || p.y < -.004 || p.x > 1.004 || p.y > uAsp + .004;
  if (uMuroOn > .5){
    vec2 w = (vec2(956.6, 499.5) + p.x * vec2(501.8, -6.8) + p.y / uAsp * vec2(12.2, 720.4)) / vec2(2400., 1600.);
    vec3 m = pow(texture(uMuro, w).rgb, vec3(2.2)); col = fuoriP ? m : stampa(fr, clamp(p, vec2(.0005), vec2(.9995, uAsp - .0005)), cella, lod) * m / uCarta * 1.02;
  } else col = stampa(fr, p, cella, lod);
  if (uLente.z > 0.){
    float r = bordo; col = mix(col, col * (1. - .5 * smoothstep(.72, 1., r)) + .10 * smoothstep(.5, 0., length((fr - uLente.xy) / uLente.z + vec2(.42, .5))), vetro);
    float an = smoothstep(1., 1.01, r) * smoothstep(1.13, 1.12, r); vec2 nn = normalize(fr - uLente.xy + .001); col = mix(col, vec3(.02 + .5 * pow(max(0., dot(nn, normalize(vec2(-.6, -.8)))), 8.) * smoothstep(.06, .0, abs(r - 1.06))), an);
    col *= 1. - .38 * step(1.12, r) * exp(-max(0., length((fr - uLente.xy - vec2(.05, .12) * uLente.z)) / uLente.z - 1.05) * 7.);
  }
  vec3 cian = T[0] * (1. - .05 * fb(fr * .006)) + .004;
  if (uCopR > 0.){ if (fr.x > uCop) col = cian; col *= ombra(fr, uCop, uCopR); }
  if (uR > 0.) for (int i = 0; i < 4; i++) if (uRx[i] > -2. * uR && uRx[i] < uRes.x + 2. * uR) col *= ombra(fr, uRx[i], uR);
  if (uR > 0.) for (int i = 0; i < 4; i++) if (uRx[i] > -1.2 * uR && uRx[i] < uRes.x + 1.2 * uR){ vec4 r = rullo(fr, uRx[i], uR, i, lod, 0.); col = mix(col, r.rgb, r.a); }
  if (uCopR > 0.){ vec4 r = rullo(fr, uCop, uCopR, 0, lod, 1.); col = mix(col, r.rgb, r.a); }
  col = mix(12.92 * col, 1.055 * pow(max(col, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, col)); fuori = vec4(col + (h(fr) - .5) / 255., 1.);
}`;
export const ANGOLI = [15, 75, 0, 45].map((g) => g * Math.PI / 180);
const NOMI = ['uC', 'uM', 'uY', 'uK'], cache = new Map();
const scarica = (u) => { if (!cache.has(u)) cache.set(u, fetch(u).then((r) => r.blob()).then((b) => createImageBitmap(b, { colorSpaceConversion: 'none' }))); return cache.get(u); };

export class Stampa {
  constructor(cv, { dpr = 1.5 } = {}) {
    this.cv = cv; this.max = dpr; const g = this.g = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); if (!g) throw new Error('webgl2');
    const mk = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); return o; }, P = this.P = g.createProgram(), a = mk(g.VERTEX_SHADER, VS), b = mk(g.FRAGMENT_SHADER, FS);
    g.attachShader(P, a); g.attachShader(P, b); g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) throw new Error(g.getShaderInfoLog(b) || 'shader');
    g.useProgram(P); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const l = g.getAttribLocation(P, 'a'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0);
    this.u = {}; const n = g.getProgramParameter(P, g.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const k = g.getActiveUniform(P, i).name; this.u[k.replace('[0]', '')] = g.getUniformLocation(P, k); }
    this.serie = {}; this.muro = this.trama(null, false); this.misura();
  }
  trama(im, r8 = true) {
    const g = this.g, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE); g.pixelStorei(g.UNPACK_ALIGNMENT, 1);
    if (im) { if (r8) g.texImage2D(g.TEXTURE_2D, 0, g.R8, g.RED, g.UNSIGNED_BYTE, im); else g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, im); } else g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
    if (im) g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, im ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); return t;
  }
  async lastre(nome) { const im = await Promise.all([...'cmyk'].map((k) => scarica(`media/lastre/${nome}-${k}.webp`))); this.serie[nome] = { t: im.map((i) => this.trama(i)), asp: im[0].height / im[0].width }; }
  async parete(u) { this.muro = this.trama(await scarica(u), false); this.conMuro = true; }
  misura() { const r = this.cv.getBoundingClientRect(), d = this.d = Math.min(devicePixelRatio || 1, this.max); this.W = r.width; this.H = r.height; const w = Math.round(r.width * d), h = Math.round(r.height * d); if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; } }
  /** tutte le misure in px CSS; cam = centro dell'inquadratura in larghezze d'immagine */
  disegna({ img, cam, s, linee, off = null, qta = [1, 1, 1, 1], rx = null, R = 0, cop = 0, copR = 0, est = [-999, 99999], perno = 99999, muro = 0, carta = [.955, .955, .945], grana = .012, guadagno = 0, lente = null }) {
    const g = this.g, u = this.u, d = this.d, S = this.serie[img]; if (!S) return; g.viewport(0, 0, this.cv.width, this.cv.height);
    NOMI.forEach((n, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, S.t[i]); g.uniform1i(u[n], i); }); g.activeTexture(g.TEXTURE4); g.bindTexture(g.TEXTURE_2D, this.muro); g.uniform1i(u.uMuro, 4);
    g.uniform2f(u.uRes, this.cv.width, this.cv.height); g.uniform2f(u.uCam, cam[0], cam[1]); g.uniform1f(u.uS, s * d); g.uniform1f(u.uAsp, S.asp); g.uniform1f(u.uL, linee); g.uniform1f(u.uMuroOn, muro && this.conMuro ? 1 : 0);
    g.uniform1f(u.uGrana, grana); g.uniform1f(u.uGuadagno, guadagno); g.uniform2fv(u.uOff, new Float32Array((off || [[0, 0], [0, 0], [0, 0], [0, 0]]).flat())); g.uniform4fv(u.uAng, ANGOLI); g.uniform4fv(u.uQta, qta); g.uniform3fv(u.uCarta, carta);
    g.uniform4fv(u.uRx, (rx || [-1e5, -1e5, -1e5, -1e5]).map((x) => x * d)); g.uniform1f(u.uR, R * d); g.uniform1f(u.uCop, cop * d); g.uniform1f(u.uCopR, copR * d); g.uniform2f(u.uEst, est[0] * d, est[1] * d); g.uniform1f(u.uPerno, perno * d); g.uniform4fv(u.uLente, lente ? [lente[0] * d, lente[1] * d, lente[2] * d, lente[3]] : [0, 0, 0, 0]);
    g.drawArrays(g.TRIANGLES, 0, 3);
  }
}
