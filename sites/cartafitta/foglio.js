// LEGATORIA CARTAFITTA — il foglio che si piega davvero.
// Una maglia segue una curva a lunghezza costante (la carta si piega, non si allunga);
// l'ombra sulle pagine sotto e' calcolata dalla stessa curva con una luce larga.
const NS = 56, NB = 20, PHI = 13, RX = 192, RB = 8;
const VS = 'attribute vec4 p; attribute vec2 u; attribute vec2 l; varying vec2 vu; varying vec2 vl; void main(){ gl_Position=p; vu=u; vl=l; }';
const FS = `precision highp float; varying vec2 vu; varying vec2 vl; uniform sampler2D a, b; uniform float asse;
void main(){ bool f = vl.x > 0.; vec2 q = vu; vec4 c;
  if (f) c = texture2D(a, asse > .5 ? vec2(q.y, q.x) : q);
  else { q.x = 1. - q.x; c = texture2D(b, asse > .5 ? vec2(q.y, q.x) : q); }
  float s = abs(vl.y); vec3 k = c.rgb * min(s, 1.) + max(s - 1., 0.) * (1. - c.rgb) * .8; gl_FragColor = vec4(k, 1.); }`;
const VO = 'attribute vec4 p; attribute vec2 u; varying vec2 vu; void main(){ gl_Position=p; vu=u; }';
const FO = 'precision mediump float; varying vec2 vu; uniform sampler2D o; void main(){ gl_FragColor = vec4(vec3(.03,.035,.1), 1.) * texture2D(o, vu).a; }';
const smo = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

export function creaFoglio(cv) {
  const gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const prog = (v, f) => { const P = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(P, h); } gl.bindAttribLocation(P, 0, 'p'); gl.bindAttribLocation(P, 1, 'u'); gl.bindAttribLocation(P, 2, 'l'); gl.linkProgram(P); return P; };
  const P = prog(VS, FS), O = prog(VO, FO);
  const nv = (NS + 1) * (NB + 1), V = new Float32Array(nv * 8), idx = new Uint16Array(NS * NB * 6);
  for (let j = 0, k = 0; j < NB; j++) for (let i = 0; i < NS; i++) { const a = j * (NS + 1) + i; idx.set([a, a + 1, a + NS + 1, a + 1, a + NS + 2, a + NS + 1], k); k += 6; }
  const bV = gl.createBuffer(), bI = gl.createBuffer(), bQ = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bI); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  const tex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return t; };
  const T = { a: tex(), b: tex(), o: tex() }, chi = { a: null, b: null }, om = new Uint8Array(RX * RB * 4);
  const uP = { a: gl.getUniformLocation(P, 'a'), b: gl.getUniformLocation(P, 'b'), asse: gl.getUniformLocation(P, 'asse') }, uO = gl.getUniformLocation(O, 'o');
  let W = 1, H = 1, vuoto = true;
  const carica = (k, c) => { const id = c && c._id + ':' + (c._v || 0); if (chi[k] === id) return; chi[k] = id; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T[k]); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); };

  return {
    misura(w, h, dpr) { W = w; H = h; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); gl.viewport(0, 0, cv.width, cv.height); vuoto = false; },
    pulisci() { if (vuoto) return; gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); vuoto = true; },
    // g: { vert, cx (cardine), cy (inizio lungo il dorso), w (larghezza pagina), h (lungo il dorso), t 0..1, ang -1..1 (che angolo guida), sotto (lato in ombra a sinistra) }
    disegna(g, A, B) {
      vuoto = false; carica('a', A); carica('b', B);
      const { vert, cx, cy, w, h, t } = g, D = 2.3 * Math.max(w * 1.6, h), sn = Math.sin(Math.PI * t), Lx = -.42, Lz = .907, pro = [];
      for (let j = 0, k = 0; j <= NB; j++) {
        const b = j / NB, d = (b - .5) * (g.ang ?? 1), tb = Math.min(1, Math.max(0, t + .13 * sn * d)), e = .5 - .5 * Math.cos(Math.PI * tb), c = .62 * Math.sin(2 * Math.PI * tb);
        let x = 0, z = 0; const riga = [];
        for (let i = 0; i <= NS; i++) {
          const s = i / NS, u = e + c * (s - .42) * (.55 + .45 * s), th = Math.PI * (u <= 0 ? 0 : u >= 1 ? 1 : smo(u) * .35 + u * .65);
          if (i) { x += Math.cos(th) * w / NS; z += Math.sin(th) * w / NS; }
          const q = D / (D - z), X = vert ? cy + b * h : cx + x, Y = vert ? cx + x : cy + b * h;
          const px = W / 2 + (X - W / 2) * q, py = H / 2 + (Y - H / 2) * q, ww = 1 / q;
          // la faccia che guarda in su prende la luce: quella davanti se nz>0, il retro altrimenti
          const nx = -Math.sin(th), nz = Math.cos(th), giu = nz < 0 ? -1 : 1, L = 1 + .6 * (giu * nx * Lx + Math.abs(nz) * Lz - Lz);
          V.set([(px / W * 2 - 1) * ww, (1 - py / H * 2) * ww, (.5 - z / (2.2 * w)) * ww * .9, ww, s, b, 0, Math.max(.5, Math.min(1.14, L))], k); k += 8; riga.push(x, z);
        }
        pro.push(riga);
      }
      // ombra
      const da = -w, larg = 2 * w;
      for (let r = 0; r < RB; r++) {
        const riga = pro[Math.round(r / (RB - 1) * NB)], acc = new Float32Array(RX);
        for (let f = 0; f < PHI; f++) {
          const a = (f / (PHI - 1) - .5) * 2.1 - .18, tg = Math.tan(a), pes = Math.cos(a) / PHI; let mn = 0, mx = 0;
          for (let i = 0; i < riga.length; i += 2) { const v = riga[i] + riga[i + 1] * tg; if (v < mn) mn = v; if (v > mx) mx = v; }
          const m = w * .03 * (1 + Math.abs(a));
          for (let i = 0; i < RX; i++) { const X = da + (i + .5) / RX * larg; acc[i] += pes * smo((X - mn + m) / (2 * m)) * smo((mx + m - X) / (2 * m)); }
        }
        const vela = Math.min(1, sn * 5);
        for (let i = 0; i < RX; i++) om[(r * RX + i) * 4 + 3] = 255 * .74 * vela * Math.min(1, acc[i]);
      }
      gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.o); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, RX, RB, 0, gl.RGBA, gl.UNSIGNED_BYTE, om);
      const p = (X, Y) => vert ? [Y / W * 2 - 1, 1 - X / H * 2] : [X / W * 2 - 1, 1 - Y / H * 2], a0 = g.solo ? .5 : 0;
      const Q = []; for (const [i, j] of [[a0, 0], [1, 0], [a0, 1], [1, 1]]) { const [x, y] = p(cx - w + i * 2 * w, cy + j * h); Q.push(x, y, 0, 1, i, j); }
      gl.useProgram(O); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindBuffer(gl.ARRAY_BUFFER, bQ); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(Q), gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.disableVertexAttribArray(2); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 16);
      gl.uniform1i(uO, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.useProgram(P); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND);
      // faccia davanti o dietro: verso della proiezione, uguale per triangolo
      gl.bindBuffer(gl.ARRAY_BUFFER, bV); gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 32, 16); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 32, 24);
      gl.uniform1i(uP.a, 0); gl.uniform1i(uP.b, 1); gl.uniform1f(uP.asse, vert ? 1 : 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, T.b); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.a);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bI); gl.enable(gl.CULL_FACE);
      for (const lato of [1, -1]) {
        for (let k = 6; k < V.length; k += 8) V[k] = lato;
        gl.bufferData(gl.ARRAY_BUFFER, V, gl.DYNAMIC_DRAW); gl.cullFace((lato > 0) !== !!vert ? gl.FRONT : gl.BACK); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
      }
      gl.disable(gl.CULL_FACE);
    },
  };
}

// ---- una pagina HTML ridisegnata su una tela, parola per parola, alle stesse coordinate
const num = (v) => parseFloat(v) || 0;
function parole(n) {
  const r = document.createRange(), o = [], re = /\S+/g; let m;
  while ((m = re.exec(n.data))) { r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); const q = r.getClientRects(); if (q.length === 1) o.push([m[0], q[0]]); else for (let i = 0; i < m[0].length; i++) { r.setStart(n, m.index + i); r.setEnd(n, m.index + i + 1); const c = r.getClientRects()[0]; if (c) o.push([m[0][i], c]); } }
  return o;
}
const pieno = (c) => c && c !== 'transparent' && !/, 0\)$/.test(c);
let seq = 0;
export function dipingi(pag, dpr) {
  const R = pag.getBoundingClientRect(), c = pag._t || (pag._t = document.createElement('canvas')); if (!c._id) c._id = ++seq; c._v = (c._v || 0) + 1;
  const W = Math.max(2, Math.round(R.width * dpr)), H = Math.max(2, Math.round(R.height * dpr)); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  const x = c.getContext('2d'); x.setTransform(W / R.width, 0, 0, H / R.height, 0, 0); x.fillStyle = getComputedStyle(pag).backgroundColor; x.fillRect(0, 0, R.width, R.height);
  const el = (e) => {
    const s = getComputedStyle(e); if (s.display === 'none') return; const b = e.getBoundingClientRect(), X = b.left - R.left, Y = b.top - R.top, w = b.width, h = b.height;
    if (e !== pag) {
      if (pieno(s.backgroundColor)) { x.fillStyle = s.backgroundColor; x.beginPath(); x.roundRect(X, Y, w, h, [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomRightRadius, s.borderBottomLeftRadius].map(num)); x.fill(); }
      const bt = num(s.borderTopWidth); if (bt) { x.fillStyle = s.borderTopColor; x.fillRect(X, Y, w, bt); }
      if (/^(IMG|VIDEO|CANVAS)$/.test(e.tagName)) {
        let src = e, iw = e.naturalWidth || e.videoWidth || e.width, ih = e.naturalHeight || e.videoHeight || e.height;
        if (e.tagName === 'VIDEO' && e.readyState < 2) { src = e._poster; if (!src || !src.naturalWidth) return; iw = src.naturalWidth; ih = src.naturalHeight; }
        if (e.tagName === 'IMG' && !iw) return; if (!iw || !ih) return;
        const pl = num(s.paddingLeft), pt = num(s.paddingTop), ww = w - 2 * pl, hh = h - 2 * pt, k = s.objectFit === 'cover' ? Math.max(ww / iw, hh / ih) : s.objectFit === 'contain' ? Math.min(ww / iw, hh / ih) : 0;
        x.save(); x.beginPath(); x.rect(X + pl, Y + pt, ww, hh); x.clip(); x.imageSmoothingQuality = 'high';
        if (k) x.drawImage(src, X + pl + (ww - iw * k) / 2, Y + pt + (hh - ih * k) / 2, iw * k, ih * k); else x.drawImage(src, X + pl, Y + pt, ww, hh); x.restore(); return;
      }
    }
    for (const n of e.childNodes) {
      if (n.nodeType === 1) el(n);
      else if (n.nodeType === 3 && n.data.trim()) {
        x.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; x.fillStyle = s.color; x.textBaseline = 'alphabetic'; if ('letterSpacing' in x) x.letterSpacing = s.letterSpacing === 'normal' ? '0px' : s.letterSpacing;
        const m = x.measureText('H'), as = m.fontBoundingBoxAscent, de = m.fontBoundingBoxDescent;
        for (const [t, q] of parole(n)) x.fillText(t, q.left - R.left, q.top - R.top + (q.height - as - de) / 2 + as);
      }
    }
  };
  el(pag);
  // la piega: stessa ombra del foglio di stile
  const v = R.width >= innerWidth * .8, sx = pag.dataset.p.endsWith('s'), L = v ? R.height : R.width, g = v ? (sx ? x.createLinearGradient(0, L, 0, L * .89) : x.createLinearGradient(0, 0, 0, L * .11)) : (sx ? x.createLinearGradient(L, 0, L * .89, 0) : x.createLinearGradient(0, 0, L * .11, 0));
  g.addColorStop(0, 'rgba(15,18,45,.3)'); g.addColorStop(.35, 'rgba(15,18,45,.09)'); g.addColorStop(1, 'rgba(15,18,45,0)'); x.fillStyle = g; x.fillRect(0, 0, R.width, R.height);
  return c;
}
export function tinta(col, w = 4, h = 4) { const c = document.createElement('canvas'); c._id = ++seq; c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = col; x.fillRect(0, 0, w, h); return c; }
