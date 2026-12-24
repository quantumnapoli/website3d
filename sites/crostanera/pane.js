// La pagnotta vista dall'alto. Due render (cruda e cotta) piu' il taglio disegnato da chi visita:
// il campo delle distanze dal segno sposta la crosta ai lati, scava il solco e scopre l'interno.
const G = 320, VS = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`, FS = `#version 300 es
precision highp float;
uniform vec2 ris, centro; uniform float raggio, schiaccia, coc, apre, strappo, ombra, luce, gira; uniform sampler2D cruda, cotta, taglio; uniform highp sampler2D campo; out vec4 esce;
float h1(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float rum(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
float riga(float y){ return .05 * sin(y * 5.3 + 1.) + .028 * sin(y * 13. + 2.) + .05 * (rum(vec2(y * 9., 3.)) - .5) + .02 * (rum(vec2(y * 41., 7.)) - .5); }
vec4 mappa(sampler2D t, vec2 q){ return texture(t, q * .5 + .5); }
vec4 pane(vec2 q){
  vec4 D = mappa(campo, q); float e = 2.6 / ${G}.;
  vec2 gr = vec2(mappa(campo, q + vec2(e, 0)).r - mappa(campo, q - vec2(e, 0)).r, mappa(campo, q + vec2(0, e)).r - mappa(campo, q - vec2(0, e)).r); gr = gr / max(length(gr), 1e-4);
  float n = rum(q * 26.) * .6 + rum(q * 61.) * .4 - .5, d = D.r, W = D.b * (mix(.013, D.a, apre) + n * mix(.003, .026, apre)), R = W + .2;
  float ds = d < W ? 0. : d < R ? (d - W) * R / (R - W) : d; vec2 s = q - gr * (d - ds);
  vec4 A = mappa(cruda, s * mix(1., .946, coc)), B = mappa(cotta, s); B.rgb *= vec3(1.12, .99, .88); A.rgb = pow(A.rgb, vec3(1.22, 1.3, 1.42)); float m = smoothstep(.0, 1., coc * 1.7 - .35 + (rum(s * 5.) - .5) * .5);
  vec4 c = mix(A, B, m); float al = mix(mappa(cruda, q * mix(1., .946, coc)).a, mappa(cotta, q).a, m); vec2 L = vec2(-.72, -.69); float lato = dot(-gr, L);
  // labbra del taglio
  float fu = max(d - W, 0.), lab = exp(-fu / mix(.010, .022, apre)); { c.rgb *= 1. - lab * mix(.10, .74, apre) * step(.001, W); c.rgb += c.rgb * dot(gr, L) * .55 * exp(-fu / .045) * min(1., D.b * 1.4); }
  // dentro il taglio
  float t = clamp(d / max(W, 1e-4), 0., 1.), dentro = 1. - smoothstep(W - .006, W, d); if (D.b < .02) dentro = 0.;
  vec3 pasta = vec3(.80, .69, .53) * (.56 + .34 * t + .42 * lato * smoothstep(.0, .5, t)), T = texture(taglio, q * .95 + .5, .7).rgb; float lu = dot(T, vec3(.3, .55, .15)); T = mix(vec3(.13, .055, .025), vec3(.93, .62, .36), clamp(pow(lu, .85) * 1.25, 0., 1.)) * .82 + T * vec3(.22, .16, .10);
  float bordo = (W - d) / max(D.a * D.b, 1e-3), buio = mix(1., .16, (1. - smoothstep(.0, .55, bordo)) * clamp(.42 - lato * .75, .12, 1.)); T *= buio * (.86 + .38 * lato * t) * mix(1.12, .8, t * t);
  vec3 F = mix(pasta, mix(pasta * vec3(.9, .72, .5), T, smoothstep(.25, .8, m)), smoothstep(.1, .6, m)); c.rgb = mix(c.rgb, F, dentro * al);
  return vec4(c.rgb, al);
}
void main(){
  vec2 p = (vec2(gl_FragCoord.x, ris.y - gl_FragCoord.y) - centro) / raggio; p.y /= schiaccia;
  float om = 0.; if (ombra > 0.) { float r1 = length(p - vec2(.05, .07)), r2 = length(p - vec2(.13, .19)); om = ombra * (.55 * (1. - smoothstep(.82, 1.02, r1)) + .24 * (1. - smoothstep(.55, 1.32, r2))); }
  vec4 c = vec4(0.);
  if (abs(p.x) < 1. + strappo + .1 && abs(p.y) < 1.3) {
    if (strappo > 0.) {
      float lato = p.x < 0. ? -1. : 1.; vec2 q = p - vec2(lato * strappo, 0.); float an = lato * strappo * .16, ca = cos(an), sa = sin(an); q = mat2(ca, -sa, sa, ca) * q;
      float d = (q.x - riga(q.y)) * lato, fr = .055 + .05 * rum(vec2(q.y * 7., lato * 3.)) + .03 * rum(vec2(q.y * 31., lato)); fr *= smoothstep(0., .25, strappo);
      if (d > 0.) { c = pane(q); c.rgb *= mix(.55, 1., smoothstep(0., .02, d)); }
      else if (d > -fr) { float al = mappa(cotta, vec2(riga(q.y) + lato * .01, q.y)).a; vec3 M = texture(taglio, q * vec2(2.2, 1.6), .5).rgb; M = mix(vec3(.34, .19, .09), vec3(.95, .74, .50), clamp(dot(M, vec3(.33)) * 1.7, 0., 1.)); c = vec4(M * mix(1.05, .45, -d / fr), al * smoothstep(-fr, -fr + .012, d)); }
    } else c = pane(p);
  }
  c.rgb *= luce; float a = c.a + (1. - c.a) * om; esce = vec4(c.rgb * c.a + vec3(.16, .07, .05) * (1. - c.a) * om, a);
}`;

/* i tagli pronti, in unita' di pagnotta (-1..1, y in basso) */
const arco = (f, n = 26) => Array.from({ length: n + 1 }, (_, i) => f(i / n)), linea = (a, b, c, d, k = 0) => arco((t) => [a + (c - a) * t - (d - b) * k * Math.sin(Math.PI * t), b + (d - b) * t + (c - a) * k * Math.sin(Math.PI * t)]);
export const TAGLI = {
  croce: { nome: 'Croce', frase: 'con il taglio a croce', t: [linea(-.52, -.44, .5, .46, .04), linea(.48, -.5, -.5, .46, .04)] },
  tre: { nome: 'Tre tagli', frase: 'con tre tagli', t: [linea(-.58, .1, .1, -.56, .05), linea(-.44, .46, .46, -.42, .05), linea(-.06, .6, .58, 0, .05)] },
  foglia: { nome: 'Foglia', frase: 'con il taglio a foglia', t: [linea(-.02, -.64, .02, .66, .03), linea(-.1, -.28, -.5, -.5, -.1), linea(.1, -.22, .5, -.44, .1), linea(-.1, .06, -.58, -.12, -.1), linea(.1, .12, .58, -.06, .1), linea(-.1, .4, -.48, .26, -.1), linea(.1, .44, .48, .32, .1)] },
  quadrato: { nome: 'Quadrato', frase: 'con il taglio a quadrato', t: [linea(-.5, -.4, .44, -.5, -.05), linea(.5, -.44, .44, .5, -.05), linea(.4, .5, -.48, .44, -.05), linea(-.52, .4, -.44, -.36, -.05)] },
};

export async function creaPane(cv, carica) {
  const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' }); if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const U = {}; for (const n of ['ris', 'centro', 'raggio', 'schiaccia', 'coc', 'apre', 'strappo', 'ombra', 'luce', 'cruda', 'cotta', 'taglio', 'campo']) U[n] = gl.getUniformLocation(p, n);
  const imgs = await Promise.all(['cruda', 'cotta', 'taglio'].map(async (n) => createImageBitmap(await carica(`media/${n}.webp`), { premultiplyAlpha: 'none' })));
  imgs.forEach((b, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const w = i === 2 ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w); b.close(); });
  ['cruda', 'cotta', 'taglio', 'campo'].forEach((n, i) => gl.uniform1i(U[n], i));
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const vuoto = () => { const f = new Float32Array(G * G * 4); for (let i = 0; i < f.length; i += 4) { f[i] = 2; f[i + 3] = .08; } return f; };
  let base = vuoto(), campo = base.slice(), segni = [], vivo = null;
  // distanza da una spezzata: r distanza, b finezza alle punte, a apertura in forno (piu' tagli = ognuno si apre meno)
  function incidi(f, pt, ap) {
    if (pt.length < 2) return; const L = [0]; for (let i = 1; i < pt.length; i++) L.push(L[i - 1] + Math.hypot(pt[i][0] - pt[i - 1][0], pt[i][1] - pt[i - 1][1])); const T = L[L.length - 1] || 1e-3, M = .46;
    for (let i = 1; i < pt.length; i++) {
      const [ax, ay] = pt[i - 1], bx = pt[i][0] - ax, by = pt[i][1] - ay, q = bx * bx + by * by || 1e-9, x0 = Math.max(0, Math.floor((Math.min(ax, ax + bx) - M + 1) / 2 * G)), x1 = Math.min(G - 1, Math.ceil((Math.max(ax, ax + bx) + M + 1) / 2 * G)), y0 = Math.max(0, Math.floor((Math.min(ay, ay + by) - M + 1) / 2 * G)), y1 = Math.min(G - 1, Math.ceil((Math.max(ay, ay + by) + M + 1) / 2 * G));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const px = (x + .5) / G * 2 - 1 - ax, py = (y + .5) / G * 2 - 1 - ay, t = Math.max(0, Math.min(1, (px * bx + py * by) / q)), d = Math.hypot(px - bx * t, py - by * t), k = (y * G + x) * 4; if (d < f[k]) { const s = L[i - 1] + (L[i] - L[i - 1]) * t, z = Math.min(1, Math.min(s, T - s) / Math.min(.3, T * .5) + .02); f[k] = d; f[k + 2] = Math.sqrt(z * (2 - z)); f[k + 3] = ap; } }
    }
  }
  const apertura = (n) => .092 / (1 + .16 * (n - 1)), manda = () => { gl.activeTexture(gl.TEXTURE3); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, G, G, 0, gl.RGBA, gl.FLOAT, campo); P.nuovo = true; };
  const P = {
    nuovo: true, get segni() { return segni; },
    rifai() { base = vuoto(); const ap = apertura(segni.length); for (const s of segni) incidi(base, s, ap); campo = base.slice(); if (vivo) incidi(campo, vivo, ap); manda(); },
    inizia(x, y) { vivo = [[x, y]]; }, segui(x, y) { const u = vivo[vivo.length - 1]; if (Math.hypot(x - u[0], y - u[1]) < .03) return; vivo.push([x, y]); campo = base.slice(); incidi(campo, vivo, apertura(segni.length + 1)); manda(); },
    posa() { const v = vivo; vivo = null; if (v && v.length > 3) segni.push(v); if (segni.length > 9) segni.shift(); P.rifai(); return !!v && v.length > 3; },
    metti(s) { segni = s.map((v) => v.slice()); vivo = null; P.rifai(); }, parziale(s) { segni = []; base = vuoto(); campo = base.slice(); const ap = apertura(s.length); for (const v of s) incidi(campo, v, ap); manda(); },
    misura(w, h) { if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } P.nuovo = true; },
    disegna(o) { gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(U.ris, cv.width, cv.height); gl.uniform2f(U.centro, o.x, o.y); gl.uniform1f(U.raggio, o.r); gl.uniform1f(U.schiaccia, o.sc ?? 1); for (const n of ['coc', 'apre', 'strappo', 'ombra']) gl.uniform1f(U[n], o[n] ?? 0); gl.uniform1f(U.luce, o.luce ?? 1); gl.drawArrays(gl.TRIANGLES, 0, 3); P.nuovo = false; },
    foto(dest, o = {}) { const w = cv.width, h = cv.height, l = dest.width; cv.width = cv.height = l; P.disegna({ x: l / 2, y: l / 2, r: l * .47, coc: 1, apre: 1, ombra: 0, ...o }); const c = dest.getContext('2d'); c.clearRect(0, 0, l, l); c.drawImage(cv, 0, 0); cv.width = w; cv.height = h; P.nuovo = true; },
  };
  P.rifai(); return P;
}
