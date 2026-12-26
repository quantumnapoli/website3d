// La ruota: ogni personaggio vive su un pannello con parete e pavimento propri. Uno shader solo disegna i due
// pannelli che si danno il cambio, il taglio dritto che li separa e la scia del movimento.
// Le misure sono in unità del riferimento: 1440 x 960, origine in alto a sinistra.
export const N = 30; // fotogrammi della giravolta: 0 = di profilo, 29 = posa di riposo
export const PERNO = [745, 865];

const pannello = (i) => `
uniform sampler2D sf${i}, fa${i}, fb${i}, vi${i}; uniform vec4 F${i}, R${i}; uniform vec4 M${i}; uniform vec3 G${i};
vec3 quadro${i}(vec2 q, float a, float z) {
  float c = cos(a), s = sin(a); vec2 r = (q - PERNO) / z, p = PERNO + vec2(r.x * c - r.y * s, r.x * s + r.y * c);
  vec3 b = textureLod(sf${i}, (p - F${i}.xy) / F${i}.zw, 0.).rgb;
  vec2 t = (p - R${i}.xy) / R${i}.zw, o = min(t, 1. - t) * R${i}.zw;
  float bordo = smoothstep(0., 22., o.x) * smoothstep(0., 14., o.y);
  if (bordo <= 0.) return b;
  vec3 f = mix(textureLod(fa${i}, t, 0.).rgb, textureLod(fb${i}, t, 0.).rgb, M${i}.x);
  if (M${i}.y > 0.) f = mix(f, pow(textureLod(vi${i}, t, 0.).rgb, G${i}), M${i}.y);
  vec3 d = abs(f - b); // dove la foto è uguale al fondo vince il fondo: niente grana, niente bordi
  return mix(b, f, bordo * smoothstep(.02, .058, max(d.r, max(d.g, d.b))));
}`;
const VS = '#version 300 es\nin vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }';
const FS = `#version 300 es
precision highp float; out vec4 esce;
const vec2 PERNO = vec2(${PERNO.map((v) => v.toFixed(1))});
uniform vec3 vista; uniform float alto; uniform vec4 ang; uniform vec3 taglio; uniform vec2 zoom; uniform float misto; uniform int passi;
${pannello(0)}${pannello(1)}
float caso(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
void main() {
  vec2 q = (vec2(gl_FragCoord.x, alto - gl_FragCoord.y) - vista.xy) / vista.z;
  float n = caso(gl_FragCoord.xy); vec3 c;
  if (misto >= 0.) c = mix(quadro0(q, 0., 1.), quadro1(q, 0., 1.), misto);
  else { // il taglio è netto, un pixel di sfumatura; la scia sta solo dentro i pannelli
    float m = clamp((dot(taglio.xy, q) + taglio.z) * vista.z + .5, 0., 1.); vec3 c0 = vec3(0.), c1 = vec3(0.);
    for (int i = 0; i < passi; i++) {
      float k = passi == 1 ? 1. : (float(i) + n) / float(passi);
      if (m < 1.) c0 += quadro0(q, mix(ang.x, ang.y, k), zoom.x);
      if (m > 0.) c1 += quadro1(q, mix(ang.z, ang.w, k), zoom.y);
    }
    c = mix(c0, c1, m) / float(passi);
  }
  esce = vec4(c + (n - .5) / 255., 1.);
}`;

export function creaRuota(tela, personaggi) {
  const gl = tela.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  let prog, U, tex;
  const monta = () => {
    const ombra = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); return s; };
    prog = gl.createProgram(); gl.attachShader(prog, ombra(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, ombra(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog);
    U = {}; const u = (n) => (U[n] ??= gl.getUniformLocation(prog, n)); U.di = u;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    ['sf0', 'fa0', 'fb0', 'vi0', 'sf1', 'fa1', 'fb1', 'vi1'].forEach((n, i) => gl.uniform1i(u(n), i));
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    tex = personaggi.map(() => ({ fondo: null, foto: Array(N).fill(null), video: null, gamma: null, tempo: -1 }));
  };
  const nuova = (sorgente, vecchia) => {
    const t = vecchia || gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sorgente);
    if (!vecchia) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
    return t;
  };
  // colore medio di un pezzetto di parete: serve a pareggiare il video con le foto sui browser che lo decodificano diverso
  const campione = (t, w, h) => {
    const fb = gl.createFramebuffer(), p = new Uint8Array(8 * 8 * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; if (ok) gl.readPixels(Math.round(w * 0.05), Math.round(h * 0.3), 8, 8, gl.RGBA, gl.UNSIGNED_BYTE, p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); if (!ok) return null;
    return [0, 1, 2].map((c) => { let s = 0; for (let i = c; i < 256; i += 4) s += p[i]; return s / 64 / 255; });
  };
  monta();
  const vicina = (lista, i) => { for (let d = 0; d < N; d++) { if (lista[i + d]) return lista[i + d]; if (lista[i - d]) return lista[i - d]; } return null; };
  return {
    gl, ripristina: monta,
    fondo(i, img) { tex[i].fondo = nuova(img); },
    foto(i, k, img) { if (k === N - 1) tex[i].misura = [img.width, img.height]; tex[i].foto[k] = nuova(img); },
    pronto: (i) => !!(tex[i].fondo && tex[i].foto[N - 1]),
    video(i, v) {
      const T = tex[i]; if (v.readyState < 2 || v.currentTime === T.tempo && T.video) return;
      T.tempo = v.currentTime; T.video = nuova(v, T.video);
      if (!T.gamma && T.foto[N - 1]) {
        const a = campione(T.video, v.videoWidth, v.videoHeight), b = campione(T.foto[N - 1], ...T.misura);
        T.gamma = a && b ? a.map((x, c) => (x > 0.02 && x < 0.98 && b[c] > 0.02 && b[c] < 0.98 ? Math.min(1.25, Math.max(0.8, Math.log(b[c]) / Math.log(x))) : 1)) : [1, 1, 1];
      }
    },
    haVideo: (i) => !!tex[i].video, gamma: (i) => tex[i].gamma,
    disegna(o) {
      const u = U.di; gl.viewport(0, 0, tela.width, tela.height);
      gl.uniform3fv(u('vista'), o.vista); gl.uniform1f(u('alto'), tela.height); gl.uniform4fv(u('ang'), o.ang);
      gl.uniform3fv(u('taglio'), o.taglio); gl.uniform2fv(u('zoom'), o.zoom); gl.uniform1f(u('misto'), o.misto ?? -1); gl.uniform1i(u('passi'), o.passi);
      o.quadri.forEach((Q, s) => { // sulle finestre alte il personaggio può avere un posto suo
        const T = tex[Q.i], k = Math.min(N - 1, Math.max(0, Q.giro * (N - 1))), i0 = Math.min(N - 2, Math.floor(k)), P = personaggi[Q.i];
        // due fotogrammi si mescolano solo quando la figura gira piano: in corsa si vedrebbero mani e piedi doppi
        const m = Math.max(0.02, 0.5 - (Q.fretta || 0) * (N - 1) * 0.55), misto = Math.min(1, Math.max(0, (k - i0 - 0.5) / (2 * m) + 0.5));
        const fa = vicina(T.foto, i0), fb = vicina(T.foto, i0 + 1);
        [T.fondo, fa, fb, T.video || fa].forEach((t, j) => { gl.activeTexture(gl.TEXTURE0 + s * 4 + j); gl.bindTexture(gl.TEXTURE_2D, t); });
        const G = o.alta && P.alta || P; gl.uniform4fv(u('F' + s), G.fondo); gl.uniform4fv(u('R' + s), G.riq); gl.uniform4f(u('M' + s), misto, T.video ? Q.vivo : 0, 0, 0); gl.uniform3fv(u('G' + s), T.gamma || [1, 1, 1]);
      });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
