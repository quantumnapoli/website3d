// Colatura: il liquido. Due passate WebGL2, senza Three.js.
// 1) "campo": su una tela piccola, la distanza dal bordo del nastro, dell'ombra e delle gocce
// 2) "pagina": a piena risoluzione, l'inchiostro dentro il bordo, le lettere bianche, l'ombra lilla, il puntino
export const NODI = 72, GOCCE = 16;

const VERTICE = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0, 1); }`;

const RUMORE = `
float caso(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float grana(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(caso(i), caso(i + vec2(1, 0)), f.x), mix(caso(i + vec2(0, 1)), caso(i + vec2(1, 1)), f.x), f.y); }
float rumore(vec2 p){ return .5 + (grana(p) - .5) * .62 + (grana(mat2(.8, .6, -.6, .8) * p * 1.13 + 17.3) - .5) * .62; }`;

const CAMPO = `#version 300 es
precision highp float;
uniform vec4 nodi[${NODI}];   // x, y, raggio dell'inchiostro, raggio dell'ombra (+1000: qui comincia un altro tratto)
uniform vec4 gocce[${GOCCE}]; // centro, semiassi
uniform vec4 giro[${GOCCE}];  // coseno, seno, curvatura, -
uniform float eta[${NODI}];    // quanti secondi fa il puntatore è passato di lì
uniform int quantiNodi, quanteGocce;
uniform vec3 passo;           // unità per punto, altezza della tela, tempo
uniform vec4 marea;           // livello, verso, accesa, altezza della finestra
layout(location = 0) out vec4 esce;
layout(location = 1) out vec4 svanire; // opacità dell'inchiostro e dell'ombra: la coda sfuma, non si assottiglia
${RUMORE}
const float K = 15.;
float goccia(vec2 p, int i){ vec2 q = p - gocce[i].xy, g = giro[i].xy, r = gocce[i].zw; q = vec2(q.x * g.x + q.y * g.y, q.y * g.x - q.x * g.y);
  q.y += q.x * q.x * giro[i].z / max(r.x, 1.); vec2 k = q / r; float a = length(k), b = length(k / r); return (a - 1.) * (b > 1e-4 ? a / b : min(r.x, r.y)); }
void main(){
  vec2 p = vec2(gl_FragCoord.x, passo.y - gl_FragCoord.y) * passo.x; float t = passo.z;
  // il bordo ondeggia: gobbe larghe e lente più una grana fine
  vec2 q = p / 215.; float ond = (rumore(q + vec2(t * .22, -t * .16)) - .5) * 62. + (rumore(q * 2.7 + vec2(-t * .3, t * .24) + 9.) - .5) * 20.;
  vec2 po = p - vec2(11., 19.);
  float si = 0., so = 0., ei = 0., eo = 0.;
  for (int i = 1; i < ${NODI}; i++) {
    if (i >= quantiNodi) break;
    vec4 a = nodi[i - 1], b = nodi[i]; if (b.w > 500.) continue; if (a.w > 500.) a.w -= 1000.;
    vec2 ba = b.xy - a.xy; float l = max(dot(ba, ba), 1e-3);
    float h = clamp(dot(p - a.xy, ba) / l, 0., 1.); float e = exp(-min(length(p - a.xy - ba * h) - mix(a.z, b.z, h), 900.) / K); si += e; ei += e * mix(eta[i - 1], eta[i], h);
    h = clamp(dot(po - a.xy, ba) / l, 0., 1.); e = exp(-min(length(po - a.xy - ba * h) - mix(a.w, b.w, h), 900.) / K); so += e; eo += e * mix(eta[i - 1], eta[i], h);
  }
  float ink = -K * log(si + 1e-25) + ond, omb = -K * log(so + 1e-25) + ond;
  float vi = smoothstep(.6, .53, ei / (si + 1e-25)), vo = smoothstep(.83, .73, eo / (so + 1e-25));
  if (marea.z > .5) { // la marea che copre la pagina quando si cambia schermata
    float onda = (rumore(vec2(p.x / 420. + 3., t * .35)) - .5) * 210. + (rumore(vec2(p.x / 150., t * .5 + 7.)) - .5) * 70.;
    float m = marea.y * (marea.x - p.y + onda); vi = max(vi, smoothstep(34., 12., m)); vo = max(vo, smoothstep(60., 38., m)); ink = min(ink, m); omb = min(omb, m - 26.);
  }
  vec2 lente = vec2(0); float vetro = 0.;
  for (int i = 0; i < ${GOCCE}; i++) {
    if (i >= quanteGocce) break;
    float w = (rumore(p / 31. + float(i) * 7.) - .5) * 17. + (rumore(p / 11. + float(i) * 3.) - .5) * 5.;
    float d = goccia(p, i) + w;
    if (d < ink && d < 6.) { vetro = smoothstep(6., 0., d) * smoothstep(-20., 14., ink); lente = (gocce[i].xy - p) * vetro; }
    float ds = goccia(p - vec2(15., 23.), i) + w; if (d < ink) vi = max(vi, smoothstep(15., 5., d)); if (ds < omb) vo = max(vo, smoothstep(15., 5., ds));
    float k = max(20. - abs(d - ink), 0.) / 20.; ink = min(ink, d) - k * k * 5.;
    omb = min(omb, ds);
  }
  esce = vec4(ink, omb, lente); svanire = vec4(vi, vo, vetro, 1);
}`;

const PAGINA = `#version 300 es
precision highp float;
uniform sampler2D campo, sfuma, parole, tinte, luceA, luceB, colA, colB, motoA, motoB;
uniform vec4 vista;    // unità per punto, altezza in punti, larghezza e altezza della finestra in unità
uniform vec4 quale;    // schermata di partenza, di arrivo, avanzamento, tempo
uniform vec4 spinta;   // spostamento delle lettere (xy), posizione del puntino (zw)
uniform vec4 formato;  // scala dell'immagine (xy), girata di 90 gradi, raggio del puntino
out vec4 esce;
${RUMORE}
vec3 bagno(sampler2D luce, sampler2D col, sampler2D moto, vec2 uv, float n){
  // l'inchiostro continua a scorrere lungo le velocità della simulazione: due copie sfasate che si danno il cambio
  vec2 v = (texture(moto, uv).rg * 2. - 1.) * .05; float f = quale.w / 9., a = fract(f) - .5, b = fract(f + .5) - .5, m = abs(a) * 2.;
  vec2 ua = uv - v * a, ub = uv - v * b;
  float l = mix(texture(luce, ua).r, texture(luce, ub).r, m), c = mix(texture(col, ua).r, texture(col, ub).r, m);
  return texture(tinte, vec2(c * .984 + .008, (n + l * .984 + .008) / 3.)).rgb;
}
void main(){
  vec2 g = vec2(gl_FragCoord.x, vista.y - gl_FragCoord.y), p = g * vista.x, W = vista.zw;
  vec4 F = texture(campo, gl_FragCoord.xy / vec2(textureSize(parole, 0)));
  vec3 V = texture(sfuma, gl_FragCoord.xy / vec2(textureSize(parole, 0))).rgb;
  float dentro = clamp(.5 - F.x / vista.x, 0., 1.) * V.x, ombra = clamp(.5 - F.y / (vista.x * 1.6), 0., 1.) * V.y * .567;
  float punto = clamp(.5 + (formato.w - length(p - spinta.zw)) / vista.x, 0., 1.);
  if (dentro + ombra + punto <= 0.) { esce = vec4(0); return; }
  vec3 c = vec3(.953, .953, .941);
  if (dentro > 0.) {
    vec2 q = p + F.zw * .55, uv = q - W * .5; if (formato.z > .5) uv = vec2(-uv.y, uv.x); uv = uv / formato.xy + .5;
    // il colore nuovo sboccia dal centro, come una macchia che si allarga
    float fronte = length(p - W * .5) / length(W * .5) + (rumore(p / 230. + quale.w * .1) - .5) * .5 + (rumore(p / 74. + 5.) - .5) * .13;
    float passa = quale.z <= 0. ? 0. : quale.z >= 1. ? 1. : smoothstep(-.006, .006, quale.z * 1.7 - .35 - fronte);
    vec3 parola = texture(parole, (g - spinta.xy / vista.x) / vec2(textureSize(parole, 0))).rgb;
    int A = int(quale.x), B = int(quale.y); float bianco = parola[A];
    c = passa < 1. ? bagno(luceA, colA, motoA, uv, quale.x) : vec3(0);
    if (passa > 0.) { c = mix(c, bagno(luceB, colB, motoB, uv, quale.y), passa); bianco = mix(bianco, parola[B], passa); }
    c = mix(c, c * (.68 + .3 * smoothstep(-6., 0., F.x)), V.z); // le gocce sono lenti: più scure dentro, un filo di luce sul bordo
    c = mix(c, vec3(1), bianco);
  }
  float a = dentro + ombra * (1. - dentro); vec3 pre = c * dentro + vec3(.863, .863, .894) * ombra * (1. - dentro);
  if (punto > 0.) { vec3 sotto = pre + vec3(.953, .953, .941) * (1. - a); pre = mix(pre, 1. - sotto, punto); a = mix(a, 1., punto); }
  esce = vec4(pre, a);
}`;

export function creaInchiostro(tela, tavolozze) {
  const gl = tela.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  let campo, pagina, tCampo, tSfuma, fCampo, tParole, tTinte, quadri, cw = 0, ch = 0, mezzo = false;
  const TIPI = ['luce', 'col', 'moto'];

  function programma(frammento) {
    const p = gl.createProgram();
    for (const [tipo, testo] of [[gl.VERTEX_SHADER, VERTICE], [gl.FRAGMENT_SHADER, frammento]]) { const s = gl.createShader(tipo); gl.shaderSource(s, testo); gl.compileShader(s); gl.attachShader(p, s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    const u = new Map(); return { p, u: (n) => { if (!u.has(n)) u.set(n, gl.getUniformLocation(p, n)); return u.get(n); } };
  }
  function tex(filtro = gl.LINEAR, bordo = gl.CLAMP_TO_EDGE) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filtro); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, bordo); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, bordo); return t;
  }
  function prepara() {
    mezzo = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    if (!mezzo) throw new Error('niente superfici a mezza precisione');
    campo = programma(CAMPO); pagina = programma(PAGINA); gl.bindVertexArray(gl.createVertexArray());
    tCampo = tex(); tSfuma = tex(); fCampo = gl.createFramebuffer(); tParole = tex(); cw = ch = 0;
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    tTinte = tex(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 64, 192, 0, gl.RGBA, gl.UNSIGNED_BYTE, tavolozze);
    quadri = [0, 1, 2].map(() => ({}));
    gl.useProgram(pagina.p);
    ['campo', 'sfuma', 'parole', 'tinte', 'luceA', 'luceB', 'colA', 'colB', 'motoA', 'motoB'].forEach((n, i) => gl.uniform1i(pagina.u(n), i));
  }
  prepara();
  const lega = (unita, t) => { gl.activeTexture(gl.TEXTURE0 + unita); gl.bindTexture(gl.TEXTURE_2D, t); };

  return {
    gl, ripristina: prepara,
    pronto: (i) => !!(quadri[i].luce && quadri[i].col && quadri[i].moto),
    immagine(i, tipo, bitmap) {
      if (!TIPI.includes(tipo)) return;
      gl.activeTexture(gl.TEXTURE0); const t = tex(tipo === 'luce' ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR, gl.MIRRORED_REPEAT);
      if (tipo === 'moto') gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, bitmap); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, bitmap);
      if (tipo === 'luce') gl.generateMipmap(gl.TEXTURE_2D);
      quadri[i][tipo] = t;
    },
    parole(disegno) { lega(2, tParole); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, disegno); },
    // s: { u: unità per punto, W, H in unità, t, nodi, n, gocce, giro, g, marea, da, a, passa, lettere, punta, raggio, formato, girata }
    disegna(s) {
      const w = Math.max(2, Math.ceil(tela.width / s.riduci)), h = Math.max(2, Math.ceil(tela.height / s.riduci));
      if (w !== cw || h !== ch) {
        cw = w; ch = h; gl.bindFramebuffer(gl.FRAMEBUFFER, fCampo);
        [tCampo, tSfuma].forEach((t, i) => { lega(0, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0); });
        gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, fCampo); gl.viewport(0, 0, w, h); gl.useProgram(campo.p); lega(0, null); lega(1, null);
      gl.uniform4fv(campo.u('nodi'), s.nodi); gl.uniform1i(campo.u('quantiNodi'), s.n); gl.uniform1fv(campo.u('eta'), s.eta);
      gl.uniform4fv(campo.u('gocce'), s.gocce); gl.uniform4fv(campo.u('giro'), s.giro); gl.uniform1i(campo.u('quanteGocce'), s.g);
      gl.uniform3f(campo.u('passo'), s.u * tela.height / h, h, s.t); gl.uniform4f(campo.u('marea'), s.marea[0], s.marea[1], s.marea[2], s.H);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, tela.width, tela.height); gl.useProgram(pagina.p);
      const A = quadri[s.da], B = this.pronto(s.a) ? quadri[s.a] : A;
      [tCampo, tSfuma, tParole, tTinte, A.luce, B.luce, A.col, B.col, A.moto, B.moto].forEach((t, i) => lega(i, t));
      gl.uniform4f(pagina.u('vista'), s.u, tela.height, s.W, s.H); gl.uniform4f(pagina.u('quale'), s.da, s.a, s.passa, s.t);
      gl.uniform4f(pagina.u('spinta'), s.lettere[0], s.lettere[1], s.punta[0], s.punta[1]); gl.uniform4f(pagina.u('formato'), s.formato[0], s.formato[1], s.girata ? 1 : 0, s.raggio);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
