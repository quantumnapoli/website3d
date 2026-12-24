// LEGATORIA CARTAFITTA — la foto del quaderno ricolorata: ombre e trama restano quelle vere
const VS = 'attribute vec2 p; varying vec2 u; void main(){ u=vec2(p.x*.5+.5,.5-p.y*.5); gl_Position=vec4(p,0.,1.); }';
const FS = `precision highp float; varying vec2 u; uniform sampler2D f, m; uniform vec4 k0,k1,l0,l1,c0,c1; uniform vec3 t;
vec3 tin(vec3 c, float s){ return s>1. ? c+(s-1.)*1.8*(1.-c) : c*pow(vec3(max(s,0.)),1.+.25*(1.-c)); }
vec3 v(vec4 c, float s, vec3 o){ return mix(o, tin(c.rgb,s), c.a); }
void main(){ vec4 F=texture2D(f,u); vec3 M=texture2D(m,u).rgb; float s=M.r*1.2;
 float on=u.x*.5+(1.-u.y)*.5; vec3 g=smoothstep(on*.6,on*.6+.4,t);
 vec3 o=mix(v(k0,s,F.rgb),v(k1,s,F.rgb),g.x); vec3 ca=mix(v(c0,s,F.rgb),v(c1,s,F.rgb),g.z); o=mix(o,ca,M.b); vec3 fi=mix(v(l0,s,F.rgb),v(l1,s,F.rgb),g.y); o=mix(o,fi,M.g);
 float a=smoothstep(.35,.95,F.a); gl_FragColor=vec4(o*a,a); }`;
const rgb = (c) => (c ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).concat(1) : [1, 1, 1, 0]);
export async function creaTinto(vista) {
  // lo shader lavora fuori scena e si copia su un canvas 2D: il canvas WebGL in pagina, accanto a un video, veniva tagliato in basso
  const cv = document.createElement('canvas'), x2 = vista.getContext('2d');
  const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true }); if (!gl) return null;
  const im = await Promise.all(['media/base.webp', 'media/tinte.webp'].map((s) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; })));
  cv.width = im[0].naturalWidth; cv.height = im[0].naturalHeight; vista.width = cv.width; vista.height = cv.height; gl.viewport(0, 0, cv.width, cv.height);
  const P = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(P, h); } gl.linkProgram(P); gl.useProgram(P);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(gl.getAttribLocation(P, 'p'), 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  im.forEach((i, n) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); });
  const U = (n) => gl.getUniformLocation(P, n); gl.uniform1i(U('f'), 0); gl.uniform1i(U('m'), 1);
  const N = [['k0', 'k1'], ['l0', 'l1'], ['c0', 'c1']], st = [null, null, null].map(() => ({ da: null, a: null, t: 1 }));
  const dis = () => { N.forEach(([a, b], i) => { gl.uniform4fv(U(a), rgb(st[i].da)); gl.uniform4fv(U(b), rgb(st[i].a)); }); gl.uniform3f(U('t'), ...st.map((s) => s.t)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); x2.clearRect(0, 0, cv.width, cv.height); x2.drawImage(cv, 0, 0); };
  return (i, col, anima) => { const s = st[i]; if (s.a === col && s.t === 1) { dis(); return; } s.da = s.a; s.a = col; if (s.tw) s.tw.kill(); if (!anima) { s.t = 1; dis(); return; } s.t = 0; s.tw = window.gsap.to(s, { t: 1, duration: .9, ease: 'power2.inOut', onUpdate: dis }); };
}
