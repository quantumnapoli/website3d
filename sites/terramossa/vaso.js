// Vaso vero (foto) smaltato in tempo reale. La foto dà luci e ombre, qui si aggiungono terra, biscotto, smalto che cola e cottura.
const VS = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;
const FS = `#version 300 es
precision highp float; out vec4 o;
uniform sampler2D tV, tH, tC, tS; uniform highp sampler2D tP;
uniform vec2 R; uniform vec4 B; uniform vec4 Q; uniform float T, rot, bis, wet, dip, dipI, fired, heat, pool, poolB, poolI, yShadow, ombra, tintaI;
float ha(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float no(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(ha(i), ha(i+vec2(1,0)), f.x), mix(ha(i+vec2(0,1)), ha(i+vec2(1,1)), f.x), f.y); }
float prof(float v){ float x = clamp(v, 0., 1.) * 128. - .5; int i = int(floor(x)); float f = x - float(i); return mix(texelFetch(tP, ivec2(clamp(i,0,127),0), 0).r, texelFetch(tP, ivec2(clamp(i+1,0,127),0), 0).r, f); }
vec3 smalto(float k, vec2 p){ vec2 m = abs(fract(p * .5) * 2. - 1.); m = m * .94 + .03; return textureLod(tS, vec2((k + m.x) / 8., m.y), 0.).rgb; }
vec4 vaso(vec2 q){ // q: 0..1 nel riquadro del vaso; restituisce colore e copertura
  if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) return vec4(0.);
  float m = textureLod(tV, vec2((q.x + 2.) / 3., q.y), 0.).r; if (m < .004) return vec4(0.);
  float sh = textureLod(tV, vec2(q.x / 3., q.y), 0.).r, gl = textureLod(tV, vec2((clamp(q.x,.004,.996) + 1.) / 3., q.y), 0.).r;
  float P = max(prof(q.y), .02), u = clamp((q.x - .5) * 2. / P, -.999, .999), th = asin(u), an = th + rot;
  vec2 g = vec2(an / 6.2832 + .5, q.y); float gr = no(q * vec2(R.y) * .55) - .5, fas = no(vec2(q.y * 90., 3.)) - .5 + (no(vec2(q.y * 260., 9.)) - .5) * .6;
  // terra cruda bagnata e poi biscotto
  vec3 cruda = vec3(.60,.545,.51) * (1. + fas * .16), cotta = mix(vec3(.95,.80,.70), vec3(.99,.90,.82), no(vec2(an * 2., q.y * 5.))) * (1. + fas * .055 + gr * .07);
  vec3 c = mix(cruda, cotta, bis) * sh * 1.08 + gl * mix(.34 * wet, .015, bis);
  // smalto colato a mano
  vec2 px = vec2(1. / 640., 1. / 640.);
  float h = texture(tH, g).r, hx = texture(tH, g + vec2(px.x * 1.6, 0.)).r - texture(tH, g - vec2(px.x * 1.6, 0.)).r, hy = texture(tH, g + vec2(0., px.y * 1.6)).r - texture(tH, g - vec2(0., px.y * 1.6)).r;
  float cov = smoothstep(.40, .50, h), orlo = cov * (1. - smoothstep(.50, .92, h));
  vec3 idx = texture(tC, g).rgb; float k = floor(idx.r * 255. / 28. + .5);
  // smalto per immersione
  float on = no(vec2(an * 2.2, 4.)) * .020 + no(vec2(an * 7., 8.)) * .007, li = dip + on, cd = smoothstep(li - .003, li + .004, q.y) * step(.0001, 1. - dip);
  float bordoD = cd * (1. - smoothstep(li, li + .028, q.y)); if (cov < .5 && cd > cov) { k = dipI; orlo = bordoD; hx = 0.; hy = bordoD * .22 ; } cov = max(cov, cd);
  vec3 tx = smalto(k, vec2(an * 1.25, q.y * 3.1) + .13), tb = smalto(k, vec2(.5)); 
  float spes = no(vec2(an * 5., q.y * 2.2)) * .5 + no(vec2(an * 14., q.y * 6.)) * .3; 
  float lab = 1. - smoothstep(.012, .035, q.y);
  vec3 vivo = pow(tx, vec3(1.0 + (1. - sh) * .9)) * (sh * 1.16 + .03) * (.90 + spes * .26); vivo *= 1. - orlo * .20; vivo = mix(vivo, vivo * .55 + vec3(.30,.17,.09) * sh, lab * .7);
  vec3 polvere = mix(tx, vec3(1.), .34) * sh * 1.06 * (1. + gr * .05);
  float luce = clamp(-hy * 1.5 - hx * 1.1 * cos(th), -1., 1.);
  vec3 cs = mix(polvere, vivo + gl * vec3(1.0, .99, .97) * .92 + pow(abs(u), 5.) * .07, fired);
  cs += max(luce, 0.) * mix(.10, .55, fired) * cov * orlo * 1.6; cs *= 1. - max(-luce, 0.) * .45 * orlo;
  c = mix(c * (1. - smoothstep(.16, .42, h) * (1. - cov) * .22), cs, cov);
  // forno
  float br = heat * (1. - .52 * pow(abs(u), 2.4)) * (.66 + .34 * no(vec2(an * 2.2, q.y * 3. - T * .35))) * (.80 + .22 * smoothstep(0., .8, q.y)) * (1. + fas * .22 + gr * .16);
  vec3 fu = mix(vec3(.75,.05,.0), mix(vec3(1.,.36,.03), vec3(1.,.86,.45), smoothstep(.55, 1., br)), smoothstep(.1, .6, br));
  fu = mix(vec3(.30,.02,.01), fu, smoothstep(.12, .62, br)); c = mix(c, fu * (.42 + sh * .62) + c * vec3(.34,.16,.07) + gl * .10, smoothstep(0., .55, heat) * .94);
  return vec4(c, m);
}
void main(){
  vec2 p = vec2(gl_FragCoord.x, R.y - gl_FragCoord.y), q = (p - B.xy) / B.zw; vec4 c = vec4(0.);
  float cx = B.x + B.z * .5, fy = B.y + B.w * yShadow, hb = B.z * .5 * prof(yShadow - .03);
  // ombra a terra
  vec2 s = vec2((p.x - cx - hb * .30) / (hb * 1.55), (p.y - fy + hb * .02) / (hb * .30)); float so = exp(-dot(s, s) * 1.5) * .42 + exp(-pow(length(vec2((p.x - cx) / hb, (p.y - fy) / (hb * .13))), 2.) * 1.1) * .45;
  so *= ombra; c = vec4(vec3(.02, .03, .06) * so, so);
  vec2 ha2 = (p - vec2(cx, B.y + B.w * .55)) / (B.w * vec2(.62, .72)); float al = exp(-dot(ha2, ha2) * 2.4) * heat * .75; c = mix(c, vec4(vec3(1., .42, .06) * al, al), al); 
  float yb = pool - poolB; bool inP = p.y > yb && poolB > .5;
  vec4 v = vaso(q);
  if (inP) {
    float e = (p.y - yb) / max(R.y - yb, 1.), pf = prof(clamp((pool - B.y) / B.w, 0., .97)) * B.z * .5; vec2 d = vec2(p.x - cx, (p.y - pool) * 3.4); float r = length(d) / max(pf, 8.);
    float on = sin(r * 9. - T * 3.) * exp(-max(r - 1., 0.) * 1.5) * .5 + (no(vec2(p.x * .006 + T * .15, p.y * .03 - T * .2)) - .5) * .8 + (no(vec2(p.x * .016 - T * .1, p.y * .07)) - .5) * .35;
    vec3 k = smalto(poolI, vec2(.5)); vec3 base = mix(mix(k, vec3(1.), .34), mix(k, vec3(1.), .10), smoothstep(0., 1., e));
    base *= 1. + on * .10; base += smoothstep(.36, .62, on) * .20; 
    float my = 2. * pool - p.y; vec4 re = vaso((vec2(p.x + on * 10., my + on * 8.) - B.xy) / B.zw); base = mix(base, re.rgb * .55 + base * .35, re.a * .55 * exp(-(p.y - pool) / (B.w * .30)) * step(pool, p.y));
    base *= 1. - .34 * exp(-pow(max(r - .96, 0.) * 7., 1.)) * step(0., p.y - pool + pf * .3); base += .5 * exp(-pow((r - 1.09) * 22., 2.)) * step(pool - pf * .06, p.y);
    float ap = smoothstep(0., 2., p.y - yb); c = mix(c, vec4(base, 1.), ap);
    float ycut = pool + pf / 3.4 * sqrt(max(1. - pow((p.x - cx) / pf, 2.), 0.)); if (p.y > ycut) v.a = 0.;
  }
  c = vec4(mix(c.rgb, v.rgb, v.a), max(c.a, v.a)); o = vec4(min(c.rgb, vec3(c.a)), c.a);
}`;

const carica = (s) => new Promise((ok, no) => { const i = new Image(); i.onload = () => i.decode ? i.decode().then(() => ok(i), () => ok(i)) : ok(i); i.onerror = no; i.src = s; });
let comuni; const risorse = () => comuni ||= Promise.all([fetch('vasi.json').then((r) => r.json()), carica('media/smalti.webp'), ...['goccia', 'bottiglia', 'torre'].map((n) => carica(`media/vaso-${n}.webp`))]).then(([info, s, ...v]) => ({ info, s, v: { goccia: v[0], bottiglia: v[1], torre: v[2] } }));

export class Vaso {
  static async nuovo(canvas, forma) { const V = new Vaso(); V.c = canvas; const g = V.g = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!g) return null; V.r = await risorse(); V.prepara(); V.forma(forma || 'goccia'); return V; }
  prepara() {
    const g = this.g, p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]]) { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(h)); g.attachShader(p, h); }
    g.bindAttribLocation(p, 0, 'a'); g.linkProgram(p); g.useProgram(p); this.p = p; this.u = {}; const n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = g.getActiveUniform(p, i); this.u[a.name] = g.getUniformLocation(p, a.name); }
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    const tx = (u, rip) => { const t = g.createTexture(); g.activeTexture(g.TEXTURE0 + u); g.bindTexture(g.TEXTURE_2D, t); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, rip ? g.REPEAT : g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); return t; };
    tx(0); tx(1, 1); tx(2, 1); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST); tx(3); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, this.r.s);
    tx(4); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST);
    ['tV', 'tH', 'tC', 'tS', 'tP'].forEach((k, i) => g.uniform1i(this.u[k], i));
    this.h = document.createElement('canvas'); this.h.width = this.h.height = 640; this.k = document.createElement('canvas'); this.k.width = this.k.height = 640; this.xh = this.h.getContext('2d'); this.xk = this.k.getContext('2d');
    this.s = { rot: 0, bis: 1, wet: 1, dip: 1, dipI: 4, fired: 0, heat: 0, pool: 0, poolB: 0, poolI: 4, ombra: 1 }; this.gocce = []; this.pulisci();
  }
  forma(n) { const g = this.g, i = this.i = this.r.info[n]; this.n = n; g.activeTexture(g.TEXTURE0); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, this.r.v[n]); g.activeTexture(g.TEXTURE4); g.texImage2D(g.TEXTURE_2D, 0, g.R32F, 128, 1, 0, g.RED, g.FLOAT, new Float32Array(i.p)); }
  pulisci() { this.xh.globalCompositeOperation = 'source-over'; this.xh.fillStyle = '#000'; this.xh.fillRect(0, 0, 640, 640); this.xh.globalCompositeOperation = 'lighten'; this.xk.fillStyle = '#000'; this.xk.fillRect(0, 0, 640, 640); this.gocce.length = 0; this.sporco = true; }
  misura(w, h) { if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; } }
  posa(cx, base, H) { const w = H * this.i.w / this.i.h; this.b = [cx - w / 2, base - H * this.i.fondo, w, H]; } // base = punto d'appoggio
  bolla(th, v, r, k) { // r in altezze di vaso
    const P = Math.max(.12, this.i.p[Math.min(127, Math.max(0, v * 128 | 0))]) * this.i.w / this.i.h / 2, ry = r * 640, rx = r / P / (Math.PI * 2) * 640, x = ((th / (Math.PI * 2) + .5) % 1 + 1) % 1 * 640, y = v * 640;
    for (const X of [x - 640, x, x + 640]) { if (X < -rx * 1.8 || X > 640 + rx * 1.8) continue;
      const a = this.xh; a.save(); a.translate(X, y); a.scale(rx * 1.7, ry * 1.7); const g = a.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#d8d8d8'); g.addColorStop(.62, '#6a6a6a'); g.addColorStop(1, '#000'); a.fillStyle = g; a.beginPath(); a.arc(0, 0, 1, 0, 7); a.fill(); a.restore();
      const b = this.xk; b.fillStyle = `rgb(${k * 28},0,0)`; b.beginPath(); b.ellipse(X, y, rx * 1.12, ry * 1.12, 0, 0, 7); b.fill(); }
    this.sporco = true;
  }
  versa(th, v, k, forza = 1) { this.bolla(th, v, .030 * forza, k); this.gocce.push({ th, v, k, r: (.013 + Math.random() * .013) * forza, s: .26 + Math.random() * .34, f: Math.random() * 6, t: 0, d: .5 + Math.random() * .9 }); if (this.gocce.length > 90) this.gocce.shift(); }
  passo(dt) {
    dt = Math.min(dt, .05); if (!this.gocce.length) return false;
    for (const g of this.gocce) { let q = 3; while (q--) { const d = dt / 3; g.t += d; g.v += g.s * d; g.s *= 1 - d / g.d * .95; g.th += Math.sin(g.t * 5 + g.f) * .05 * d; if (g.s > .012 && g.v < 1) this.bolla(g.th, g.v, g.r * (.82 + .18 * Math.sin(g.t * 9 + g.f)), g.k); } if (g.s <= .03 && !g.fine) { g.fine = 1; this.bolla(g.th, g.v, g.r * 1.28, g.k); } }
    this.gocce = this.gocce.filter((g) => g.s > .03 && g.v < .985); return true;
  }
  disegna(t) {
    const g = this.g, u = this.u, s = this.s; g.viewport(0, 0, this.c.width, this.c.height);
    if (this.sporco) { this.sporco = false; g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.activeTexture(g.TEXTURE1); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, this.h); g.activeTexture(g.TEXTURE2); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, this.k); }
    g.uniform2f(u.R, this.c.width, this.c.height); g.uniform4f(u.B, ...this.b); g.uniform1f(u.T, t % 600); g.uniform1f(u.yShadow, this.i.fondo - .006);
    for (const k in s) if (u[k]) g.uniform1f(u[k], s[k]); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.drawArrays(g.TRIANGLES, 0, 3);
  }
}
