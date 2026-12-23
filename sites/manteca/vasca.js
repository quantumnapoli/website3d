// MANTECA — il mantecatore visto dall'alto: la stessa foto del gelato dentro un cerchio. Con q = 0 è una miscela
// liquida (foto sfumata e molto attorcigliata), con q = 1 è gelato mantecato (foto nitida). Lo scroll la fa girare.
const VS = `#version 300 es
in vec2 a; out vec2 v; void main(){ v = a; gl_Position = vec4(a, 0., 1.); }`;
const FS = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform sampler2D uTex; uniform float uQ, uG;
void main(){
  float r = length(v); if (r > 1.) discard;
  float liq = 1. - uQ;
  float a = atan(v.y, v.x) + uG + liq * 5. * (1. - r) + .35 * sin(r * 9. - uG * 2.) * (1. - uQ * .6);
  vec2 q = vec2(cos(a), sin(a)) * r;
  vec3 c = textureLod(uTex, q * vec2(.28, .495) + .5, liq * 5.5).rgb;
  vec3 pallida = mix(c, vec3(.96, .72, .75), .55 * liq);
  // onde della miscela liquida
  float onda = sin(a * 3. + r * 14. - uG * 3.) * .06 * liq;
  c = pallida * (1. + onda);
  c *= mix(1., .55, smoothstep(.8, 1., r)) * (1. + .12 * dot(normalize(v + .001), vec2(-.5, .8)) * r);
  o = vec4(c, 1.) * smoothstep(1., .992, r);
}`;
export function creaVasca(canvas, src) {
  let gl = null;
  try { gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false }); } catch { /* niente */ }
  if (!gl) { canvas.style.background = `url(${src}) center/cover`; return { disegna() {}, chiudi() {} }; }
  const pr = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(pr, x); }
  gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
  const uQ = gl.getUniformLocation(pr, 'uQ'), uG = gl.getUniformLocation(pr, 'uG');
  let ok = false, prima = '';
  const im = new Image();
  im.onload = () => {
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
    ok = true; prima = '';
  };
  im.src = src;
  return {
    disegna(q, g) {
      if (!ok) return;
      const s = Math.min(720, Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1, 1.5)));
      const ora = `${q.toFixed(3)},${g.toFixed(3)},${s}`;
      if (ora === prima || !s) return;
      prima = ora;
      if (canvas.width !== s) { canvas.width = canvas.height = s; gl.viewport(0, 0, s, s); }
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(uQ, q); gl.uniform1f(uG, g); gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    chiudi() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
