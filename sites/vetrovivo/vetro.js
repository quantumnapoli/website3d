// Il solido di vetro: tracciamento dei raggi in un solo shader WebGL2.
// Ogni pixel trova la faccia d'ingresso e quella d'uscita; insieme spostano la scritta che sta dietro,
// letta una volta per ciascuna lunghezza d'onda: da lì vengono le frange blu e arancio.
const VERT = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;

const FRAG = (onde) => `#version 300 es
precision highp float;
#define ONDE ${onde}
uniform vec2 uTela;      // lato della tela in pixel
uniform float uS;        // pixel della tela per unità (mezzo spigolo del cubo)
uniform float uD;        // distanza della camera
uniform mat3 uGira;      // da oggetto a mondo
uniform vec3 uB;         // semilati, raggio compreso
uniform float uR;        // raggio degli spigoli
uniform float uLente;    // bombatura al centro delle facce
uniform float uRotto;    // quanto spezzano gli spigoli
uniform vec3 uSposta;    // spostamento della scritta: faccia davanti, faccia dietro, dispersione
uniform sampler2D uTesto;
uniform vec2 uCentroUV;  // centro del solido nella scritta
uniform vec2 uScalaUV;   // unità -> uv
uniform float uSfoca;    // livello di sfocatura della scritta
out vec4 esito;

float sdf(vec3 p){ vec3 q = abs(p) - (uB - uR); return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - uR; }

// primo contatto da fuori; vicino = quanto è passato vicino, per il bordo morbido
float colpisci(vec3 ro, vec3 rd, out float vicino){
  vec3 m = 1. / rd, n = m * ro, k = abs(m) * (uB + .02), a = -n - k, b = -n + k;
  float tN = max(max(a.x, a.y), a.z), tF = min(min(b.x, b.y), b.z), t = tN;
  vicino = 1.;
  if (tN > tF) return -1.;
  for (int i = 0; i < 36; i++) {
    float d = sdf(ro + rd * t);
    vicino = min(vicino, d);
    if (d < .0005) return t;
    t += d;
    if (t > tF) return -1.;
  }
  return vicino < .004 ? t : -1.;
}
// uscita da dentro: il solido è convesso, quindi è il primo contatto del raggio percorso al contrario
vec3 esci(vec3 p, vec3 d){
  float v; vec3 o = p + d * 6.; float t = colpisci(o, -d, v);
  return t < 0. ? p : o - d * t;
}
float inciso = 0.; // 1 sulla linea incisa al centro della faccia
vec3 normale(vec3 p){
  inciso = 0.;
  vec3 q = abs(p) - (uB - uR), s = sign(p);
  vec3 n = normalize(max(q, 1e-5));
  if (uLente > .001 && max(n.x, max(n.y, n.z)) > .9999) {
    vec3 c = p / max(uB - uR, .05) * (1. - step(.9, n));
    vec3 z = pow(abs(c), vec3(2.7));
    float r = pow(z.x + z.y + z.z, 1. / 2.7);
    float w = max(.02, 2.2 / uS); // la linea incisa non scende mai sotto un paio di pixel
    float dentro = 1. - smoothstep(.858 - w * .3, .858 + w * .3, r);
    float solco = smoothstep(w, w * .1, abs(r - .858));
    inciso = solco * min(uLente, 1.);
    return normalize(n * s + c * uLente * (dentro * .075 + solco * .9));
  }
  return n * s;
}
// studio fotografico: due pannelli luminosi e una lama
float pannello(vec3 d, vec3 c, float dentro, float fuori){ return smoothstep(fuori, dentro, dot(d, c)); }
vec3 studio(vec3 d){
  float a = pannello(d, normalize(vec3(.80, -.58, -.10)), .985, .80);
  float b = pannello(d, normalize(vec3(-.62, .72, .10)), .97, .45);
  float c = pannello(d, normalize(vec3(.55, .75, -.30)), .96, .55);
  float lama = smoothstep(.16, .02, abs(d.y - .06 - d.x * .12)) * smoothstep(.1, .5, -d.x);
  return vec3(1., 1., 1.02) * (a * a * 1.15 + b * .19 + c * .30 + lama * .6);
}
vec3 tinta(float l){ vec3 x = (vec3(l) - vec3(.17, .43, .83)) / vec3(.40, .42, .40); return max(1. - x * x, 0.); }
float caso(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }

void main(){
  vec2 xy = (gl_FragCoord.xy - uTela * .5) / uS;
  vec3 oc = vec3(0., 0., uD), rw = normalize(vec3(xy, -uD));
  vec3 ro = oc * uGira, rd = rw * uGira; // v * M = trasposta(M) * v: da mondo a oggetto
  float vicino, t = colpisci(ro, rd, vicino);
  float bordo = 1.4 / uS;
  if (t < 0.) {
    if (vicino > bordo) { esito = vec4(0.); return; }
    esito = vec4(vec3(.20), 1.) * (1. - vicino / bordo) * .8; return;
  }
  vec3 p0 = ro + rd * t, n0 = normale(p0);
  float linea = inciso;
  float cosI = clamp(-dot(rd, n0), 0., 1.);
  float fres = .04 + .96 * pow(1. - cosI, 5.);
  // un solo attraversamento: faccia d'ingresso, faccia d'uscita e ciò che si riflette dentro
  vec3 d = refract(rd, n0, 1. / 1.16), e = esci(p0, d), m = normale(e);
  vec3 fondoN = uGira * m, davanti = uGira * n0;
  // le due facce spostano la scritta senza raddrizzarla: ogni colore un po' di più del precedente
  float spigolo = 1. - smoothstep(.93, .9995, max(abs(n0.x), max(abs(n0.y), abs(n0.z))));
  spigolo *= min(uRotto, 1.); // la sfera è tutta curva: non ha spigoli
  vec2 sposta = -davanti.xy * uSposta.x + fondoN.xy * uSposta.y;
  sposta *= 1. + (spigolo + linea) * uRotto;
  vec3 somma = vec3(0.), peso = vec3(0.);
  float g = caso(gl_FragCoord.xy);
  for (int i = 0; i < ONDE; i++) {
    float l = (float(i) + g) / float(ONDE);
    vec2 q = xy + sposta * (1. + (l - .5) * uSposta.z);
    somma += tinta(l) * textureLod(uTesto, uCentroUV + q * uScalaUV, uSfoca).r;
    peso += tinta(l);
  }
  vec3 luce = somma / max(peso, vec3(1e-4));
  luce.g = max(luce.g, .56 * max(luce.r, luce.b)); // frange arancio e azzurre, mai rosse o blu notte
  // corpo del vetro: grigio freddo; gli spigoli davanti sono barre, chiare o scure secondo i pannelli
  float dietro = 1. - smoothstep(.93, .9995, max(abs(m.x), max(abs(m.y), abs(m.z))));
  vec3 r = reflect(rw, davanti);
  vec3 corpo = vec3(.118, .124, .146) * (1. - spigolo * .55) * (1. - dietro * .22) + studio(uGira * reflect(d, -m)) * .07;
  vec3 col = corpo + (1. - corpo) * min(luce * 1.1, 1.) * (1. - spigolo * .35);
  col = col * (1. - fres * .7) + studio(r) * (.8 + fres);
  esito = vec4(min(col, 1.), 1.);
}`;

export function creaVetro(tela) {
  const gl = tela.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const compila = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pronti = new Map();
  function programma(k) {
    if (pronti.has(k)) return pronti.get(k);
    const p = gl.createProgram();
    gl.attachShader(p, compila(gl.VERTEX_SHADER, VERT));
    const f = compila(gl.FRAGMENT_SHADER, FRAG(k));
    gl.attachShader(p, f); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('shader: ' + (gl.getShaderInfoLog(f) || gl.getProgramInfoLog(p)));
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
    const esito = { p, u };
    pronti.set(k, esito);
    return esito;
  }
  let tex = null, vao = null;
  function prepara() {
    pronti.clear();
    vao = gl.createVertexArray();
    tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  }
  prepara();
  return {
    gl,
    ripristina: prepara,
    scritta(origine) {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, origine);
      gl.generateMipmap(gl.TEXTURE_2D);
    },
    disegna(s) {
      const { p, u } = programma(s.onde);
      gl.viewport(0, 0, tela.width, tela.height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(p); gl.bindVertexArray(vao); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform2f(u.uTela, tela.width, tela.height);
      gl.uniform1f(u.uS, s.S); gl.uniform1f(u.uD, s.D);
      gl.uniformMatrix3fv(u.uGira, false, s.gira);
      gl.uniform3fv(u.uB, s.b); gl.uniform1f(u.uR, s.r); gl.uniform1f(u.uLente, s.lente);
      gl.uniform3fv(u.uSposta, s.sposta); gl.uniform1f(u.uRotto, s.rotto);
      gl.uniform2fv(u.uCentroUV, s.centroUV); gl.uniform2fv(u.uScalaUV, s.scalaUV); gl.uniform1f(u.uSfoca, s.sfoca);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
