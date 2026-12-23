// Motore dei fuochi di Pirotecnica Santelmo: pool fisso di colpi, fumo, luci, mare e composizione.
// Il tempo arriva da fuori con passo(dt): nessuna simulazione per scintilla sulla CPU.
import * as THREE from 'three';
import * as SH from './shader.js';
import { campiona } from './lettere.js';
import { creaOggetti } from './oggetti.js';

// profilo della costa in golfo.webp (pixel sopra l'orizzonte, una misura ogni 10 px)
const COSTA = [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,26,27,26,26,27,27,26,27,25,23,24,28,29,29,27,30,32,30,31,31,31,31,30,30,29,31,28,27,26,25,26,28,28,24,25,26,27,27,29,30,31,32,32,32,33,33,33,32,32,32,32,32,34,34,34,35,34,36,36,36,36,37,38,38,39,40,42,43,44,45,47,48,49,50,51,52,54,55,57,58,60,61,63,65,66,67,69,71,73,75,77,79,81,83,86,88,91,94,97,101,105,109,113,117,119,120,121,118,114,111,112,109,108,106,107,111,115,119,124,127,129,128,126,125,122,118,114,111,107,103,100,97,95,92,89,87,85,82,81,78,77,75,73,71,70,68,67,65,63,61,59,58,57,55,54,53,52,50,49,48,46,45,44,43,43,41,40,40,39,38,38,39,39,39,40,41,41,43,44,45,46,47,47,47,45,44,44,44,43,43,43,42,41,41,41,40,40,40,39,39,39,39,39,39,39,39,39,39,40,41,41,40,39,37,36,35,34,34];
const FOTO = { w: 2560, h: 1098, oriz: 836 };
const FOV = 40, TAN = Math.tan((FOV * Math.PI) / 360);

export const COL = {
  rosso: [1.0, 0.045, 0.04], verde: [0.05, 0.95, 0.15], oro: [1.0, 0.46, 0.085],
  bianco: [0.86, 0.90, 1.0], blu: [0.06, 0.18, 1.0], ambra: [1.0, 0.27, 0.035],
};
const { rosso, verde, oro, bianco, blu, ambra } = COL;

// n = scintille, g = brace, dur = secondi dallo scoppio, R = raggio, luce = [ampiezza, attacco, coda]
export const TIPI = [
  { nome: 'Peonia', n: 640, g: 220, dur: 2.6, sale: 1.15, R: 41, luce: [1.0, 0.13, 0.62], pal: [[rosso, bianco, oro], [blu, rosso, bianco], [verde, bianco, rosso], [rosso, verde, oro], [bianco, blu, rosso]] },
  { nome: 'Salice', n: 300, g: 900, dur: 5.5, sale: 1.3, R: 39, luce: [0.85, 0.2, 2.0], pal: [[oro, ambra, oro], [oro, ambra, bianco]] },
  { nome: 'Palma', n: 400, g: 620, dur: 3.2, sale: 1.2, R: 48, luce: [0.9, 0.16, 1.1], pal: [[oro, verde, oro], [oro, bianco, oro], [ambra, rosso, oro]] },
  { nome: 'Crossette', n: 504, g: 160, dur: 2.25, sale: 1.1, R: 42, luce: [0.7, 0.14, 0.7], pal: [[bianco, verde, oro], [oro, rosso, oro], [bianco, blu, bianco]] },
  { nome: 'Anelli', n: 570, g: 160, dur: 2.4, sale: 1.1, R: 38, luce: [0.85, 0.13, 0.7], pal: [[blu, bianco, rosso], [verde, oro, bianco], [rosso, blu, oro]] },
  { nome: 'Cascata', n: 1100, g: 420, dur: 7.4, sale: 0, R: 30, luce: [0.8, 0.7, 0], pal: [[bianco, oro, oro]] },
  { nome: 'Girandola', n: 1000, g: 320, dur: 5.8, sale: 0, R: 25, luce: [0.75, 0.5, 0], pal: [[oro, rosso, bianco], [verde, bianco, oro], [bianco, blu, bianco]] },
  { nome: 'Scritta', n: 1500, g: 420, dur: 6, sale: 1.1, R: 20, luce: [0.95, 0.2, 0], pal: [[oro, ambra, oro], [bianco, oro, bianco], [rosso, ambra, rosso]] },
  { nome: 'Ventaglio', n: 900, g: 260, dur: 5.4, sale: 0, R: 30, luce: [0.7, 0.6, 0], pal: [[bianco, blu, blu]] },
];

export function inviluppo(k, a, tenuta) { // luce del colpo nel tempo, mai a gradino
  const T = TIPI[k], [amp, att, coda] = T.luce;
  if (a <= 0) return 0;
  const su = Math.min(1, a / att), s = su * su * (3 - 2 * su);
  if (coda) {
    let v = amp * s * Math.exp(-Math.max(0, a - att) / coda);
    if (k === 3) v += 0.55 * Math.max(0, Math.min(1, (a - 0.8) / 0.12)) * Math.exp(-Math.max(0, a - 0.92) / 0.4);
    return v * Math.min(1, Math.max(0, (T.dur - a) / 0.6));
  }
  const fine = k === 7 ? tenuta + 1.6 : T.dur;
  return amp * s * Math.min(1, Math.max(0, (fine - a) / 1.6));
}

function rumore() { // texture di onde ripetibile: rg = pendenza, b = altezza
  const N = 256, h = new Float32Array(N * N), r = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  for (let o = 0, f = 6, a = 0.5; o < 5; o++, f *= 2, a *= 0.55) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x / N) * f, v = (y / N) * f, i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j, sx = p * p * (3 - 2 * p), sy = q * q * (3 - 2 * q), i1 = (i + 1) % f, j1 = (j + 1) % f;
    h[y * N + x] += a * (r(i, j, o) * (1 - sx) * (1 - sy) + r(i1, j, o) * sx * (1 - sy) + r(i, j1, o) * (1 - sx) * sy + r(i1, j1, o) * sx * sy);
  }
  let mi = 9, ma = -9; for (const v of h) { if (v < mi) mi = v; if (v > ma) ma = v; }
  const d = new Uint8Array(N * N * 4), at = (x, y) => (h[((y + N) % N) * N + ((x + N) % N)] - mi) / (ma - mi);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (y * N + x) * 4, b = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
    d[i] = b(0.5 + (at(x + 1, y) - at(x - 1, y)) * 5); d[i + 1] = b(0.5 + (at(x, y + 1) - at(x, y - 1)) * 5); d[i + 2] = b(at(x, y)); d[i + 3] = 255;
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return { t, at, N };
}

function sbuffi(on) { // quattro sbuffi di fumo: rg = normale finta, a = densità
  const M = 128, N = M * 2, d = new Uint8Array(N * N * 4);
  for (let c = 0; c < 4; c++) {
    const ox = (c % 2) * M, oy = Math.floor(c / 2) * M, den = new Float32Array(M * M);
    for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) {
      const u = (x / M) * 2 - 1, v = (y / M) * 2 - 1;
      const w = on.at((x + c * 61) | 0, (y + c * 37) | 0) - 0.5, z = on.at((x * 2 + c * 17) | 0, (y * 2 + 90) | 0) - 0.5;
      const r = Math.hypot(u + w * 0.55, v + z * 0.45);
      let a = Math.max(0, 1 - r / 0.92); a = a * a * (3 - 2 * a) * (0.45 + 1.1 * on.at((x * 1.4 + 40 * c) | 0, (y * 1.4) | 0));
      const bordo = Math.max(0, Math.min(1, (1 - Math.max(Math.abs(u), Math.abs(v))) * 7));
      den[y * M + x] = Math.max(0, Math.min(1, a * 1.15)) * bordo;
    }
    const q = (x, y) => den[Math.max(0, Math.min(M - 1, y)) * M + Math.max(0, Math.min(M - 1, x))];
    for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) {
      const i = ((y + oy) * N + x + ox) * 4;
      d[i] = Math.max(0, Math.min(255, 128 - (q(x + 3, y) - q(x - 3, y)) * 300)); d[i + 1] = Math.max(0, Math.min(255, 128 - (q(x, y + 3) - q(x, y - 3)) * 300));
      d[i + 2] = 0; d[i + 3] = q(x, y) * 255;
    }
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

export function creaCielo(canvas, { mobile = false, golfo, platea }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false, depth: false });
  renderer.autoClear = false; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
  const gl = renderer.getContext();
  const tipo = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const frazione = mobile ? 0.34 : 1;
  const SEG = mobile ? 9 : 14, NMAX = Math.round(1100 * (mobile ? 0.42 : 1)), NTXT = mobile ? 620 : 1500, GMAX = mobile ? 320 : 964;

  // ---------- attributi condivisi ----------
  let sem = 7; const rnd = () => { sem = (sem * 16807) % 2147483647; return sem / 2147483647; };
  function nubi(n) {
    const dir = new Float32Array(n * 3), r = new Float32Array(n * 4), ord = [...Array(n).keys()];
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [ord[i], ord[j]] = [ord[j], ord[i]]; }
    for (let i = 0; i < n; i++) {
      const k = ord[i], y = 1 - (2 * (k + 0.5)) / n, f = k * 2.399963, s = Math.sqrt(1 - y * y), j = 0.09;
      const v = [Math.cos(f) * s + (rnd() - 0.5) * j, y + (rnd() - 0.5) * j, Math.sin(f) * s + (rnd() - 0.5) * j], l = Math.hypot(...v);
      dir.set(v.map((q) => q / l), i * 3); r.set([rnd(), rnd(), rnd(), rnd()], i * 4);
    }
    return { dir, r };
  }
  const nN = nubi(NTXT), nG = nubi(GMAX);
  const aDir = new THREE.InstancedBufferAttribute(nN.dir, 3), aR = new THREE.InstancedBufferAttribute(nN.r, 4);
  const righe = [];
  righe.push(0, -1, -1, 0, 1, -1); // calotta di testa
  for (let i = 0; i <= SEG; i++) { const u = Math.pow(i / SEG, 1.35); righe.push(u, -1, 0, u, 1, 0); }
  const base = new THREE.BufferAttribute(new Float32Array(righe), 3), idx = [];
  for (let i = 0; i <= SEG; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  const index = new THREE.Uint16BufferAttribute(idx, 1);
  const gPos = new THREE.BufferAttribute(nG.dir, 3), gR = new THREE.BufferAttribute(nG.r, 4);

  // ---------- uniform comuni ----------
  const U = {
    uTime: { value: 0 }, uVP: { value: new THREE.Matrix4() }, uRes: { value: new THREE.Vector2(1, 1) }, uPx: { value: 1 }, uMinPx: { value: 1 },
    uLP: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 1)) }, uLC: { value: Array.from({ length: 8 }, () => new THREE.Vector3()) },
    uLS: { value: Array.from({ length: 8 }, () => new THREE.Vector3(0, 0, 1)) },
  };
  const add = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor };
  const scenaFuoco = new THREE.Scene(), scenaFumo = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 1, 1, 900);
  scenaFuoco.matrixAutoUpdate = false;
  const vuota = new THREE.DataTexture(new Float32Array(4), 1, 1, THREE.RGBAFormat, THREE.FloatType); vuota.needsUpdate = true;

  // ---------- pool di colpi ----------
  function creaPosto(testo) {
    const un = { ...U };
    Object.assign(un, {
      uAge: { value: 0 }, uSeed: { value: 0 }, uR: { value: 20 }, uRise: { value: 0 }, uNT: { value: 1 }, uHold: { value: 3 }, uW: { value: 1 }, uGrav: { value: 1 }, uLuce: { value: 1 }, uKind: { value: 0 },
      uO: { value: new THREE.Vector3() }, uL: { value: new THREE.Vector3() }, uC1: { value: new THREE.Vector3() }, uC2: { value: new THREE.Vector3() }, uC3: { value: new THREE.Vector3() },
      uRot: { value: new THREE.Matrix3() }, uTgt: { value: vuota },
    });
    const g = new THREE.InstancedBufferGeometry(); g.setIndex(index); g.setAttribute('position', base); g.setAttribute('aDir', aDir); g.setAttribute('aR', aR);
    const scie = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: SH.SCIA_V, fragmentShader: SH.SCIA_F, uniforms: un, side: THREE.DoubleSide, ...add }));
    const gb = new THREE.BufferGeometry(); gb.setAttribute('position', gPos); gb.setAttribute('aR', gR);
    const brace = new THREE.Points(gb, new THREE.ShaderMaterial({ vertexShader: SH.BRACE_V, fragmentShader: SH.BRACE_F, uniforms: un, ...add }));
    scie.frustumCulled = brace.frustumCulled = false; scie.visible = brace.visible = false; scenaFuoco.add(scie, brace);
    const p = { un, scie, brace, g, gb, vivo: false, testo, nascita: 0, k: 0 };
    if (testo) { p.dati = new Float32Array(64 * 24 * 4); p.tex = new THREE.DataTexture(p.dati, 64, 24, THREE.RGBAFormat, THREE.FloatType); un.uTgt.value = p.tex; }
    return p;
  }
  const posti = Array.from({ length: mobile ? 14 : 28 }, () => creaPosto(false));
  const testi = [creaPosto(true), creaPosto(true)];
  const guidati = Array.from({ length: mobile ? 5 : 8 }, () => { const p = creaPosto(false); p.scrub = true; return p; }); // colpi guidati dallo scroll
  const tutti = [...posti, ...testi, ...guidati];

  // ---------- fumo ----------
  const NF = mobile ? 60 : 132, NFS = 10; // i primi NFS sbuffi sono del colpo guidato dallo scroll
  const fg = new THREE.InstancedBufferGeometry();
  fg.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); fg.setIndex([0, 1, 2, 0, 2, 3]);
  const aP = new THREE.InstancedBufferAttribute(new Float32Array(NF * 4), 4), aS = new THREE.InstancedBufferAttribute(new Float32Array(NF * 4), 4);
  for (let i = 0; i < NF; i++) { aP.array[i * 4 + 3] = 1e6; aS.array[i * 4 + 1] = 1; }
  fg.setAttribute('aP', aP); fg.setAttribute('aS', aS); fg.instanceCount = NF;
  const on = rumore();
  const uF = { ...U, uNow: { value: 0 }, uAspP: { value: 1 }, uF: { value: new THREE.Vector2(1, 1) }, uSbuffo: { value: sbuffi(on) } };
  const fumo = new THREE.Mesh(fg, new THREE.ShaderMaterial({ vertexShader: SH.FUMO_V, fragmentShader: SH.FUMO_F, uniforms: uF, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
  fumo.frustumCulled = false; scenaFumo.add(fumo);
  let iF = NFS;
  function sbuffo(i, x, y, z, t, R, vita, den) { aP.array.set([x, y, z, t], i * 4); aS.array.set([R, vita, Math.random(), den], i * 4); aP.needsUpdate = aS.needsUpdate = true; }
  const nuovo = (...a) => { sbuffo(iF, ...a); iF = iF + 1 >= NF ? NFS : iF + 1; };

  // ---------- target ----------
  const rt = (f) => new THREE.WebGLRenderTarget(4, 4, { type: tipo, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false, ...f });
  const LIV = 6, rtFuoco = rt(), rtFumo = rt(), giu = Array.from({ length: LIV }, () => rt()), su = Array.from({ length: LIV - 1 }, () => rt());

  const pieno = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))); pieno.frustumCulled = false;
  const scenaP = new THREE.Scene(); scenaP.add(pieno);
  const mat = (f, un, o = {}) => new THREE.ShaderMaterial({ vertexShader: SH.PIENO_V, fragmentShader: f, uniforms: un, depthTest: false, depthWrite: false, ...o });
  const mGiu = mat(SH.GIU_F, { tex: { value: null }, px: { value: new THREE.Vector2() }, primo: { value: 0 } });
  const mSu = mat(SH.SU_F, { tex: { value: null }, sotto: { value: null }, px: { value: new THREE.Vector2() }, peso: { value: 1 } });
  golfo.wrapS = THREE.MirroredRepeatWrapping; golfo.wrapT = THREE.ClampToEdgeWrapping; golfo.colorSpace = THREE.NoColorSpace; golfo.anisotropy = 4;
  const costa = new THREE.DataTexture(new Uint8Array(COSTA.flatMap((v0, i) => { const v = i < 38 ? 0 : v0 * Math.min(1, 0.2 + (i - 38) / 14); const q = Math.round((v / FOTO.h / 0.2) * 255); return [q, q, q, 255]; })), 256, 1, THREE.RGBAFormat);
  costa.minFilter = costa.magFilter = THREE.LinearFilter; costa.wrapS = THREE.MirroredRepeatWrapping; costa.needsUpdate = true;
  const uQ = {
    ...U, tFuoco: { value: rtFuoco.texture }, tAlone: { value: su[0].texture }, tRifl: { value: su[1].texture }, tFumo: { value: rtFumo.texture }, tGolfo: { value: golfo }, tOnde: { value: on.t }, tCosta: { value: costa },
    uShift: { value: new THREE.Vector2(0, -0.5) }, uK: { value: new THREE.Vector2() }, uFoto: { value: new THREE.Vector2(0.5, 1 - FOTO.oriz / FOTO.h) }, uAsp: { value: 1 }, uTan: { value: TAN }, uYaw: { value: 0 }, uNow: { value: 0 },
    uNotte: { value: 0 }, uEsp: { value: 1 }, uAlta: { value: 0.03 }, uRiv: { value: 1 }, uGrana: { value: 0.022 },
  };
  const mQuadro = mat(SH.QUADRO_F, uQ);
  const uB = { value: new THREE.Vector4(0, 0, 1, 1) };
  const scenaPub = new THREE.Scene();
  let pub = null;
  function mettiPlatea(tex) {
    tex.colorSpace = THREE.NoColorSpace; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.premultiplyAlpha = false;
    pub = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: SH.PLATEA_V, fragmentShader: SH.PLATEA_F, uniforms: { ...U, tPub: { value: tex }, uBox: uB, uEsp: uQ.uEsp, uTan: uQ.uTan, uAsp: uQ.uAsp, uShift: uQ.uShift }, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide }));
    pub.frustumCulled = false; scenaPub.add(pub);
  }
  if (platea) mettiPlatea(platea);

  // ---------- stato ----------
  const S = { now: 0, W: 1, H: 1, asp: 1, dpr: 1, scala: 1, larghezza: 100, qualita: 1, attivi: 0, luce: 0 };
  // vista: bersaglio x/z, distanza, altezza camera, rotazione, spostamento d'obiettivo
  const vista = { x: 0, z: 0, D: 200, y: 6, yaw: 0, sx: 0, sy: -0.5, notte: 0, zoomFoto: 1, platea: 0, fotoX: 0.5 };

  const ogg = creaOggetti({ renderer, cam, U, uQ, tipo, mobile }); scenaFuoco.add(ogg.scintille, ogg.stelline);

  // foto dei servizi: stanno sul canvas, così i fuochi ci scoppiano davanti e ne escono
  const uP = { ...U, tA: { value: null }, tB: { value: null }, tFuoco: uQ.tFuoco, tAlone: uQ.tAlone, uEsp: uQ.uEsp, uAsp: uQ.uAsp, uM: { value: 1 }, uAspF: { value: 0.8 }, uPar: { value: new THREE.Vector2() }, uCen: { value: new THREE.Vector2(0.5, 0.7) }, uBox: { value: new THREE.Vector4() } };
  const foto = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat(SH.FOTO_F, uP, { vertexShader: SH.FOTO_V })), scenaFoto = new THREE.Scene(); foto.frustumCulled = false; foto.visible = false; scenaFoto.add(foto);

  function misura(w, h, dpr) {
    S.W = w; S.H = h; S.asp = w / h; S.dpr = dpr;
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    const W = Math.floor(w * dpr), Hh = Math.floor(h * dpr);
    rtFuoco.setSize(W, Hh); ogg.misura(W, Hh); rtFumo.setSize(Math.max(2, W >> 2), Math.max(2, Hh >> 2));
    giu.forEach((r, i) => r.setSize(Math.max(2, W >> (i + 1)), Math.max(2, Hh >> (i + 1))));
    su.forEach((r, i) => r.setSize(Math.max(2, W >> (i + 1)), Math.max(2, Hh >> (i + 1))));
    U.uRes.value.set(W, Hh); U.uMinPx.value = Math.max(0.75, 0.82 * dpr * (mobile ? 0.9 : 1));
    uQ.uAsp.value = S.asp;
    S.larghezza = 2 * 200 * TAN * S.asp;                    // unità di mondo visibili alla distanza base
    S.scala = Math.max(0.56, Math.min(1, S.larghezza / 175)); // raggio dei colpi sugli schermi stretti
  }

  const m4 = new THREE.Matrix4(), v3 = new THREE.Vector3();
  function applicaVista() {
    const v = vista;
    cam.position.set(v.x + Math.sin(v.yaw) * v.D, v.y, v.z + Math.cos(v.yaw) * v.D); cam.rotation.set(0, v.yaw, 0);
    cam.aspect = S.asp; cam.updateProjectionMatrix();
    const e = cam.projectionMatrix.elements; e[8] = -v.sx; e[9] = -v.sy;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld(true);
    U.uVP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    U.uPx.value = U.uRes.value.y * 0.5 * e[5]; uF.uF.value.set(e[0], e[5]);
    uQ.uShift.value.set(v.sx, v.sy); uQ.uYaw.value = Math.tan(v.yaw); uQ.uNotte.value = v.notte;
    const ky = 1 / (2 * TAN * v.zoomFoto); uQ.uK.value.set((ky * FOTO.h) / FOTO.w, ky); uQ.uFoto.value.x = v.fotoX;
    uQ.uAlta.value = 0.030 * (0.6 + v.y / 15);
  }

  /** Punto di schermo (0..1, y verso il basso) → mondo, sul piano z del colpo. */
  function daSchermo(px, py, z = 0) {
    v3.set(px * 2 - 1, 1 - py * 2, 0.5).unproject(cam).sub(cam.position);
    const n = new THREE.Vector3(Math.sin(vista.yaw), 0, Math.cos(vista.yaw)), p0 = new THREE.Vector3(vista.x, 0, vista.z).addScaledVector(n, z);
    const t = p0.sub(cam.position).dot(n) / v3.dot(n);
    return v3.multiplyScalar(t).add(cam.position).clone();
  }
  const suSchermo = (p) => { v3.copy(p).project(cam); return [v3.x * 0.5 + 0.5, 0.5 - v3.y * 0.5]; };

  const R9 = new THREE.Euler(), Q = new THREE.Quaternion();
  function prepara(p, o) {
    const T = TIPI[o.k], un = p.un, seme = o.seme ?? Math.random() * 40;
    p.k = o.k; p.sale = o.sale ?? T.sale; p.dur = T.dur; p.ritmo = o.ritmo ?? 1; p.R = (o.R ?? T.R) * S.scala; p.forza = o.forza ?? 1;
    un.uKind.value = o.k; un.uSeed.value = seme; un.uRise.value = p.sale; un.uR.value = p.R; un.uGrav.value = S.scala < 0.8 && o.k !== 1 && o.k !== 5 ? 0.8 : 1;
    un.uO.value.copy(o.pos); if (o.da) un.uL.value.copy(o.da); else un.uL.value.set(o.pos.x * 0.86 + (o.dx ?? (Math.random() - 0.5) * 5), 0, o.pos.z);
    un.uHold.value = p.tenuta = o.tenuta ?? 3; un.uLuce.value = o.luce ?? 1;
    un.uW.value = o.k === 5 || o.k === 8 ? (o.largo ?? 120) : 0.35; p.larga = un.uW.value;
    const c = o.pal || T.pal[Math.floor(Math.random() * T.pal.length)];
    un.uC1.value.fromArray(c[0]); un.uC2.value.fromArray(c[1]); un.uC3.value.fromArray(c[2]); p.col = c;
    R9.set(seme * 1.7, seme * 2.3, seme * 0.9); m4.makeRotationFromQuaternion(Q.setFromEuler(R9)); un.uRot.value.setFromMatrix4(m4);
    const fr = frazione * S.qualita;
    p.n = Math.min(NMAX, Math.round(T.n * fr) + 3); p.ng = Math.min(GMAX, 64 + Math.round(T.g * fr));
    if (o.k === 7) {
      const { punti, scala, largo } = campiona(o.testo || '', o.forma, NTXT - 3, o.largo, o.alto, S.asp < 0.8);
      punti.forEach(([x, y, u], i) => p.dati.set([o.centro.x + x, o.centro.y + y, o.centro.z, u], i * 4));
      p.tex.needsUpdate = true; un.uNT.value = punti.length; p.larga = largo; p.n = punti.length + 3; p.dur = p.tenuta + 4.2; un.uW.value = Math.min(0.9, scala * 0.26);
      p.ng = Math.min(GMAX, 64 + Math.round(punti.length * (mobile ? 0.7 : 0.9)));
      // id 0..2 sono la stella che sale: i bersagli si prendono modulo il numero di punti
    }
    p.g.instanceCount = p.n; p.gb.setDrawRange(0, p.ng);
  }

  const api = {
    S, vista, cam, renderer, ogg, foto, uFoto: uP, TAN, luci: { p: U.uLP.value, c: U.uLC.value }, altreLuci: [], daSchermo, suSchermo, misura, applicaVista, mettiPlatea,
    eventi: { scoppio: null, lancio: null },
    /** Lancia un colpo. o: { k, pos, pal, testo|forma, centro, largo, alto, tenuta, R, ritmo } */
    lancia(o) {
      const pool = o.k === 7 ? testi : posti; S.lanci = (S.lanci || 0) + 1;
      if (o.solo) for (const q of testi) if (q.vivo && !q.smorza) q.smorza = S.now; // una parola alla volta
      let p = pool.find((q) => !q.vivo);
      if (!p) p = pool.reduce((a, b) => (a.nascita < b.nascita ? a : b));
      prepara(p, o); p.vivo = true; p.scoppiato = false; p.smorza = 0; p.nascita = S.now + (o.ritardo || 0); p.eta = -p.sale;
      const L = p.un.uL.value;
      if (p.sale) { nuovo(L.x, 1.5, L.z, p.nascita, 4.5 * S.scala + 1, 5, 0.34); if (api.eventi.lancio) api.eventi.lancio(p); }
      return p;
    },
    /** Colpo guidato dallo scroll: età in secondi dallo scoppio (negativa mentre sale). i = posto; solo il primo lascia fumo. */
    guida(o, eta, i = 0, luce = 1) {
      const g = guidati[i]; if (!g) return;
      if (!o) { if (g.vivo) { g.vivo = false; if (!i) { for (let j = 0; j < NFS; j++) aP.array[j * 4 + 3] = 1e6; aP.needsUpdate = true; } } return; }
      if (!g.vivo || g.chi !== o) {
        prepara(g, o); g.vivo = true; g.chi = o;
        if (!i) for (let j = 0; j < NFS; j++) {
          const a = j * 2.4, r = g.R * 0.42 * Math.sqrt((j + 0.5) / NFS), casc = o.k === 5;
          sbuffo(j, o.pos.x + (casc ? (j / NFS - 0.5) * o.largo : Math.cos(a) * r), o.pos.y + (casc ? -26 - (j % 3) * 4 : Math.sin(a) * r), o.pos.z + (j % 3) * 5 - 5, 0, g.R * 0.6, 12, 0.22);
        }
      }
      g.eta = eta; g.un.uLuce.value = luce;
      if (!i) { for (let j = 0; j < NFS; j++) aP.array[j * 4 + 3] = S.now - Math.max(-0.01, eta) * 1.1 + 0.1; aP.needsUpdate = true; }
    },
    fumata(c, R) { for (let i = 0; i < (mobile ? 6 : 12); i++) { const a = i * 2.4, r = R * 0.8 * Math.sqrt((i + 0.5) / 12); nuovo(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, (i % 3) * 6 - 6, S.now + 0.15, R * (0.45 + Math.random() * 0.25), 13 + Math.random() * 6, 0.3); } },
    spegni(da = 0) { for (let i = da; i < guidati.length; i++) api.guida(null, 0, i); },
    /** I colpi in aria si smorzano in poco più di mezzo secondo: serve ai cambi di scena. */
    sfuma() { for (const p of [...posti, ...testi]) if (p.vivo && !p.smorza) p.smorza = S.now; },
    get vivi() { let n = 0; for (const p of tutti) if (p.vivo) n++; return n; },

    passo(dt) {
      S.now += dt; U.uTime.value = S.now % 97; uF.uNow.value = S.now; uQ.uNow.value = S.now;
      const luci = [...api.altreLuci]; let somma = luci.reduce((a, l) => a + l.a * 0.7, 0), n = ogg.scintille.visible || ogg.stelline.visible ? 1 : 0;
      for (const p of tutti) {
        if (!p.vivo) { p.scie.visible = p.brace.visible = false; continue; }
        if (!p.scrub) {
          p.eta = (S.now - p.nascita) * p.ritmo - p.sale;
          if (p.eta > p.dur + 0.9) { p.vivo = false; p.scie.visible = p.brace.visible = false; continue; }
          if (p.smorza) { const q = 1 - (S.now - p.smorza) / 0.7; if (q <= 0) { p.vivo = false; p.scie.visible = p.brace.visible = false; continue; } p.un.uLuce.value = q * q; }
          if (p.eta >= 0 && !p.scoppiato && !p.smorza) {
            p.scoppiato = true;
            const O = p.un.uO.value, k = p.k, q = k === 7 ? 9 : mobile ? 4 : 7;
            for (let i = 0; i < q; i++) {
              const a = i * 2.4 + p.nascita, r = p.R * 0.45 * Math.sqrt((i + 0.5) / q);
              if (k === 5) nuovo(O.x + ((i + 0.5) / q - 0.5) * p.un.uW.value, 8 + (i % 3) * 5, O.z + 4, S.now + 0.8 + i * 0.3, 15 * S.scala, 12, 0.24);
              else nuovo(O.x + Math.cos(a) * r, O.y + Math.sin(a) * r - 2, O.z + (i % 3) * 5 - 5, S.now, p.R * (0.5 + Math.random() * 0.3), 12 + Math.random() * 7, 0.38);
            }
            if (api.eventi.scoppio) api.eventi.scoppio(p);
          }
        }
        n++;
        const inAria = p.eta > -p.sale && p.un.uLuce.value > 0.004;
        p.scie.visible = p.brace.visible = inAria; p.un.uAge.value = p.eta;
        // prima dello scoppio si disegna solo la stella che sale
        const sopra = p.eta < 0; p.g.instanceCount = sopra ? 3 : p.n; p.gb.setDrawRange(0, sopra ? 64 : p.ng);
        const a = inviluppo(p.k, p.eta, p.tenuta) * p.forza * p.un.uLuce.value;
        if (a > 0.004) {
          const c = p.col[p.k === 0 && p.eta > 1.05 ? 1 : 0], O = p.un.uO.value;
          const y = p.k === 1 ? O.y - Math.max(0, p.eta - 0.8) * 6 : p.k === 5 ? O.y - 14 : O.y;
          const l = { a, x: O.x, y, z: O.z, R: p.R * 0.95, c, b: Math.exp(-Math.max(0, p.eta) * 6) * 0.6 };
          if (p.k === 5 || p.k === 7 || p.k === 8) for (const f of [-0.33, 0, 0.33]) luci.push({ ...l, a: a * 0.45, x: O.x + f * p.larga, R: Math.max(8, p.larga * 0.2), b: 0.15 }); // sorgenti larghe: tre luci in fila
          else luci.push(l);
        } else if (inAria && p.sale && p.eta < 0) {
          const s = (p.eta + p.sale) / p.sale, L = p.un.uL.value, O = p.un.uO.value, e = 1 - Math.pow(1 - s, 1.75), f = 0.55 * Math.exp(-s * 9) + 0.10 * (1 - s);
          luci.push({ a: f, x: L.x + (O.x - L.x) * e, y: O.y * e + 2, z: O.z, R: 9, c: COL.oro, b: 0 });
        }
        somma += a;
      }
      luci.sort((a, b) => b.a - a.a);
      for (let i = 0; i < 8; i++) {
        const l = luci[i], C = U.uLC.value[i];
        if (!l) { C.set(0, 0, 0); continue; }
        C.set(l.c[0] + (1 - l.c[0]) * l.b, l.c[1] + (1 - l.c[1]) * l.b, l.c[2] + (1 - l.c[2]) * l.b).multiplyScalar(l.a);
        U.uLP.value[i].set(l.x, l.y, l.z, l.R);
      }
      S.nLuci = Math.min(8, luci.length); S.attivi = n; S.luce = somma;
      // l'esposizione scende quando il cielo si riempie, come su una macchina fotografica
      const bers = 1.12 / (1 + 0.16 * Math.max(0, somma - 0.9)); uQ.uEsp.value += (bers - uQ.uEsp.value) * Math.min(1, dt * 7);
    },

    render() {
      applicaVista();
      for (let i = 0; i < 8; i++) {
        const l = U.uLP.value[i]; v3.set(l.x, l.y, l.z).project(cam);
        U.uLS.value[i].set((v3.x - vista.sx) * S.asp * TAN - uQ.uYaw.value, (v3.y - vista.sy) * TAN, 1);
      }
      const r = renderer, passa = (m, t) => { pieno.material = m; r.setRenderTarget(t); r.render(scenaP, cam); };
      r.setClearColor(0x000000, 0);
      if (S.attivi || !S.pulito) {
        r.setRenderTarget(rtFuoco); r.clear(true, false, false); r.render(scenaFuoco, cam);
        let src = rtFuoco;
        for (let i = 0; i < LIV; i++) { mGiu.uniforms.tex.value = src.texture; mGiu.uniforms.px.value.set(1 / src.width, 1 / src.height); mGiu.uniforms.primo.value = i === 0 ? 1 : 0; passa(mGiu, giu[i]); src = giu[i]; }
        for (let i = LIV - 2; i >= 0; i--) { mSu.uniforms.tex.value = src.texture; mSu.uniforms.sotto.value = giu[i].texture; mSu.uniforms.px.value.set(0.5 / src.width, 0.5 / src.height); mSu.uniforms.peso.value = 0.82; passa(mSu, su[i]); src = su[i]; }
        S.pulito = !S.attivi;
      }
      r.setRenderTarget(rtFumo); r.clear(true, false, false); r.render(scenaFumo, cam);
      passa(mQuadro, null);
      if (foto.visible) { r.setRenderTarget(null); r.render(scenaFoto, cam); }
      ogg.disegna();
      if (pub && vista.platea > 0.001) {
        const asp = 1200 / 800, stretto = S.asp < 0.9;
        const wN = stretto ? 2 : Math.min(1.24, 1.62 / S.asp), hN = ((wN / 2) * S.asp / asp) * 2;
        const x0 = 1 - wN, cima = stretto ? -0.42 : -0.16;
        uB.value.set(x0, cima - (1 - vista.platea) * (hN * 0.9), wN, hN);
        r.setRenderTarget(null); r.render(scenaPub, cam);
      }
    },
  };
  return api;
}
