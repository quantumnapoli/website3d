// Motore delle carte: un solo disegno per tutte, poi la lente che sfuma verso il centro e i bordi separando i colori.
export const CARTE = 56, PER_CARTA = 16;
const COLONNE = 12, RIGHE = 16;

const V_CARTA = `#version 300 es
precision highp float;
layout(location=0) in vec2 a;
layout(location=1) in vec4 posto;   // xyz, luce
layout(location=2) in vec4 giro;    // quaternione
layout(location=3) in vec4 piega;   // curva in altezza, curva in larghezza, immagine, raggio degli angoli
layout(location=4) in vec4 altro;   // scala, ombra da luce radente, velo, -
uniform vec4 campo;                 // mezza larghezza, mezza altezza (in unità), distanza, -
uniform vec2 centro; uniform vec2 carta;
out vec2 uv; flat out vec4 dati; out float luce; flat out float velo;
vec3 gira(vec4 q, vec3 v){ return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main(){
  vec2 p = a * carta * altro.x;
  float kx = piega.y / (carta.x * altro.x), ky = piega.x / (carta.y * altro.x);
  vec3 l = vec3(p, 0.), n = vec3(0., 0., 1.);
  if (abs(ky) > 1e-6) { float t = p.y * ky; l.y = sin(t) / ky; l.z += (1. - cos(t)) / ky; n = vec3(0., -sin(t), cos(t)); }
  if (abs(kx) > 1e-6) { float t = p.x * kx; l.x = sin(t) / kx; l.z += (1. - cos(t)) / kx; n = normalize(n + vec3(-sin(t), 0., 0.)); }
  vec3 w = gira(giro, l) + posto.xyz; n = gira(giro, n);
  float d = campo.z - w.z;
  gl_Position = vec4((w.xy * campo.z + centro * d) / campo.xy, (d - 900.) * .5, d);
  gl_Position.z = d * (1. - 2. * 40. / max(d, 40.)) ;
  uv = a + .5; dati = vec4(piega.z, piega.w, posto.w, carta.x / carta.y);
  vec3 verso = normalize(vec3(0., 0., campo.z) - w); if (dot(n, verso) < 0.) n = -n;
  luce = mix(1., clamp(.8 + .16 * dot(n, normalize(vec3(-.35, .5, .8))), 0., 1.), altro.y); velo = altro.z;
}`;

const F_CARTA = `#version 300 es
precision highp float; precision highp sampler2DArray;
in vec2 uv; flat in vec4 dati; in float luce; flat in float velo;
uniform sampler2DArray immagini; uniform vec3 fondo;
out vec4 c;
void main(){
  vec2 t = uv; if (!gl_FrontFacing) t.x = 1. - t.x;
  vec2 m = vec2(dati.w, 1.), q = abs(uv - .5) * m - m * .5 + dati.y;
  float s = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - dati.y, sf = fwidth(s);
  float a = clamp(.5 - s / max(sf, 1e-5), 0., 1.); if (a < .02) discard;
  vec3 k = texture(immagini, vec3(t.x, 1. - t.y, dati.x)).rgb * luce;
  c = vec4(mix(fondo, k, dati.z * velo), a);
}`;

const V_LENTE = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;

const F_LENTE = `#version 300 es
precision highp float;
uniform sampler2D foto; uniform vec2 misura; uniform vec2 perno; uniform vec4 dentro; uniform vec4 bordi; uniform vec2 taglio; uniform vec3 fondo; uniform float u;
out vec4 c;
const int N = PASSI;
vec3 tinta(float t){ // da rosso (verso il centro) a blu (verso fuori): la somma fa bianco
  return vec3(smoothstep(.78, .28, t), smoothstep(-.02, .34, t) * smoothstep(1.02, .66, t), smoothstep(.22, .72, t));
}
void main(){
  vec2 p = gl_FragCoord.xy, q = p / misura;
  if (p.x > taglio.x || p.y < taglio.y) { c = vec4(fondo, 1.); return; }
  vec2 v = p - perno; float r = length(v) / u;
  // dentro: raggio pieno, raggio nitido, ampiezza; bordi: ampiezza, fascia, quanto conta il bordo destro
  float k = dentro.z * smoothstep(30., 200., r) * (1. - smoothstep(dentro.x, dentro.y, r));
  vec2 orlo = vec2(min(p.x, bordi.z > .5 ? misura.x - p.x : 1e5), min(p.y - taglio.y, misura.y - p.y)) / u;
  float o = 1. - smoothstep(0., bordi.y, min(orlo.x, orlo.y)); k += bordi.x * o * o;
  vec2 d = v / max(length(v), 1.) * k * u;
  if (k < .35) { c = vec4(texture(foto, q).rgb, 1.); return; }
  float j = fract(52.9829189 * fract(dot(floor(p), vec2(.06711056, .00583715))));
  vec3 s = vec3(0.), w = vec3(0.);
  for (int i = 0; i < N; i++) {
    float t = (float(i) + j) / float(N); vec3 h = tinta(t); vec2 g = q + d * (t - .5) / misura;
    s += pow(textureLod(foto, clamp(g, vec2(.0005), vec2(.9995)), 0.).rgb, vec3(2.)) * h; w += h;
  }
  c = vec4(sqrt(s / w), 1.);
}`;

export function creaCarte(tela, { leggero = false } = {}) {
  const gl = tela.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('WebGL2 non disponibile');
  let perso = false;
  const programma = (v, f) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o));
      gl.attachShader(p, o);
    }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    const luoghi = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; luoghi[a] = gl.getUniformLocation(p, a); }
    return { p, l: luoghi };
  };

  let carta, lente, vao, dati, atlante, quadro, foto, w = 0, h = 0, conto = 0;
  function monta() {
    carta = programma(V_CARTA, F_CARTA); lente = programma(V_LENTE, F_LENTE.replace('PASSI', leggero ? '14' : '26'));
    const v = [], f = [];
    for (let y = 0; y <= RIGHE; y++) for (let x = 0; x <= COLONNE; x++) v.push(x / COLONNE - .5, y / RIGHE - .5);
    for (let y = 0; y < RIGHE; y++) for (let x = 0; x < COLONNE; x++) { const a = y * (COLONNE + 1) + x, b = a + COLONNE + 1; f.push(a, a + 1, b + 1, a, b + 1, b); }
    conto = f.length; vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(f), gl.STATIC_DRAW);
    dati = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, dati); gl.bufferData(gl.ARRAY_BUFFER, CARTE * PER_CARTA * 4, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, PER_CARTA * 4, i * 16); gl.vertexAttribDivisor(i + 1, 1); }
    gl.bindVertexArray(null); quadro = foto = null; w = h = 0;
  }
  monta();

  // le immagini in un solo pacchetto: ogni manifesto è uno strato
  function immagini(tele) {
    const l = tele[0].width, a = tele[0].height, livelli = Math.floor(Math.log2(Math.max(l, a))) + 1;
    atlante = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, atlante);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, livelli, gl.RGBA8, l, a, tele.length);
    tele.forEach((t, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, l, a, 1, gl.RGBA, gl.UNSIGNED_BYTE, t));
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(gl.TEXTURE_2D_ARRAY, e.TEXTURE_MAX_ANISOTROPY_EXT, leggero ? 4 : 8);
  }

  function tele(lw, lh) {
    if (lw === w && lh === h && quadro) return; w = lw; h = lh;
    for (const o of [quadro, foto]) if (o) { gl.deleteFramebuffer(o.f); o.r && gl.deleteRenderbuffer(o.r); o.z && gl.deleteRenderbuffer(o.z); o.t && gl.deleteTexture(o.t); }
    const campioni = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
    quadro = { f: gl.createFramebuffer(), r: gl.createRenderbuffer(), z: gl.createRenderbuffer() };
    gl.bindFramebuffer(gl.FRAMEBUFFER, quadro.f);
    gl.bindRenderbuffer(gl.RENDERBUFFER, quadro.r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, campioni, gl.RGBA8, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, quadro.r);
    gl.bindRenderbuffer(gl.RENDERBUFFER, quadro.z); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, campioni, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, quadro.z);
    foto = { f: gl.createFramebuffer(), t: gl.createTexture() };
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, foto.t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, foto.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, foto.t, 0);
  }

  // s: vista { mezzaW, mezzaH, distanza, centro, carta, u (pixel per unità), dentro, bordi, taglio, fondo }
  function disegna(pose, s) {
    if (perso || !atlante) return;
    tele(tela.width, tela.height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, quadro.f); gl.viewport(0, 0, w, h);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.disable(gl.BLEND);
    gl.clearColor(...s.fondo, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(carta.p); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, dati); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pose);
    gl.uniform4f(carta.l.campo, s.mezzaW, s.mezzaH, s.distanza, 0); gl.uniform2f(carta.l.centro, ...s.centro); gl.uniform2f(carta.l.carta, ...s.carta);
    gl.uniform3f(carta.l.fondo, ...s.fondo); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, atlante); gl.uniform1i(carta.l.immagini, 0);
    gl.drawElementsInstanced(gl.TRIANGLES, conto, gl.UNSIGNED_SHORT, 0, CARTE);
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, quadro.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, foto.f); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.useProgram(lente.p); gl.bindVertexArray(null);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, foto.t); const l = lente.l;
    gl.uniform1i(l.foto, 1); gl.uniform2f(l.misura, w, h); gl.uniform2f(l.perno, w / 2 + s.perno[0] * s.u, h / 2 + s.perno[1] * s.u); gl.uniform4f(l.dentro, ...s.dentro, 0); gl.uniform4f(l.bordi, ...s.bordi, 0);
    gl.uniform2f(l.taglio, s.taglio[0] * w, s.taglio[1] * h); gl.uniform3f(l.fondo, ...s.fondo); gl.uniform1f(l.u, s.u);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  let tornata = () => {};
  tela.addEventListener('webglcontextlost', (e) => { e.preventDefault(); perso = true; atlante = null; });
  tela.addEventListener('webglcontextrestored', () => { perso = false; monta(); tornata(); });
  return { disegna, immagini, alRitorno: (f) => { tornata = f; }, massima: () => gl.getParameter(gl.MAX_TEXTURE_SIZE) };
}
