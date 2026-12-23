// Il mestiere in 3D: marchio in rilievo, miccia, sfere di carta, razzi, girandole, candele, stelle e coriandoli.
// Tutto è costruito nel codice (carta, spago ed etichette sono texture disegnate su canvas). Sono oggetti di scena, non spaccati tecnici.
import * as THREE from 'three';
import { PAROLA, DESCR, EMBLEMA, SFERA, CIMA, forme, semina } from './logo.js';
import * as SH from './shader.js';
import { campiona } from './lettere.js';

const ROSSO = '#cf3219', CARTA = '#f1e5c9', ORO = '#f0ad45', NOTTE = '#17224f';
let sem = 11; const rnd = () => { sem = (sem * 16807) % 2147483647; return sem / 2147483647; };
const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), dolce = (t) => { t = lim(t); return t * t * (3 - 2 * t); };

// ---------- texture ----------
function tela(w, h, f, colore = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); f(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = colore ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
function fibre(x, w, h, n = 1400, a = 0.09) { // grana della carta e un'ombra di usura
  for (let i = 0; i < n; i++) { x.strokeStyle = rnd() < 0.5 ? `rgba(60,30,10,${a * rnd()})` : `rgba(255,250,235,${a * rnd()})`; x.lineWidth = 0.6 + rnd(); const a0 = rnd() * 6.28, l = 4 + rnd() * 16, px = rnd() * w, py = rnd() * h; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a0) * l, py + Math.sin(a0) * l); x.stroke(); }
}
function stella(x, cx, cy, R, col) { x.fillStyle = col; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? R * 0.42 : R; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.closePath(); x.fill(); }
const strisce = (cols, n = 1) => tela(512, 512, (x, w, h) => { const k = cols.length * n; for (let i = 0; i < k; i++) { x.fillStyle = cols[i % cols.length]; x.fillRect((i * w) / k, 0, w / k + 1, h); } fibre(x, w, h); });
const spirale = (cols) => tela(256, 512, (x, w, h) => { x.fillStyle = cols[0]; x.fillRect(0, 0, w, h); x.fillStyle = cols[1]; for (let i = -2; i < 6; i++) { const y = i * 128; x.beginPath(); x.moveTo(0, y); x.lineTo(w, y + 128); x.lineTo(w, y + 192); x.lineTo(0, y + 64); x.fill(); } fibre(x, w, h, 700); });
function etichetta(fondo, scritta, bordo) { // fascia stampata: filetti, nome della ditta e stelle
  return tela(2048, 256, (x, w, h) => {
    x.fillStyle = fondo; x.fillRect(0, 0, w, h); x.fillStyle = bordo; x.fillRect(0, 0, w, 20); x.fillRect(0, h - 20, w, 20); x.fillRect(0, 30, w, 5); x.fillRect(0, h - 35, w, 5);
    x.textBaseline = 'middle'; x.font = '500 128px Jost, Futura, sans-serif'; if ('letterSpacing' in x) x.letterSpacing = '14px'; x.fillStyle = scritta; const L = x.measureText('SANTELMO').width;
    for (let i = 0; i < 2; i++) { const c = w * (0.25 + i * 0.5); x.textAlign = 'center'; x.fillText('SANTELMO', c + 7, h / 2 + 8, 790); for (const s of [-1, 1]) stella(x, c + (s * w) / 4, h / 2, 48, bordo); void L; }
    fibre(x, w, h, 2600, 0.1);
  });
}
function carta() { // carta da pacchi stropicciata: pieghe piatte con spigoli netti (rilievo) e grana (colore)
  const W = 512, H = 256, P = Array.from({ length: 95 }, () => { const y = rnd(); return [rnd() * W, Math.acos(1 - 2 * y) / Math.PI * H, (rnd() - 0.5) * 0.09, (rnd() - 0.5) * 0.09, rnd()]; });
  const alt = new Uint8ClampedArray(W * H), tono = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let d1 = 1e9, k = 0; for (let i = 0; i < P.length; i++) { let dx = Math.abs(x - P[i][0]); if (dx > W / 2) dx = W - dx; dx *= Math.sin(((y + 0.5) / H) * Math.PI) + 0.12; const dy = y - P[i][1], d = dx * dx + dy * dy; if (d < d1) { d1 = d; k = i; } }
    let dx = x - P[k][0]; if (dx > W / 2) dx -= W; if (dx < -W / 2) dx += W;
    alt[y * W + x] = 128 + (dx * P[k][2] + (y - P[k][1]) * P[k][3]) * 26 + (rnd() - 0.5) * 5; tono[y * W + x] = P[k][4];
  }
  const mappa = (f) => (x) => { const im = x.createImageData(W, H); for (let i = 0; i < W * H; i++) { const c = f(i); im.data[i * 4] = c[0]; im.data[i * 4 + 1] = c[1]; im.data[i * 4 + 2] = c[2]; im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0); };
  return { colore: tela(W, H, (x) => { mappa((i) => { const v = 0.86 + tono[i] * 0.2; return [201 * v, 150 * v, 92 * v]; })(x); fibre(x, W, H, 2200, 0.16); }), rilievo: tela(W, H, mappa((i) => [alt[i], alt[i], alt[i]]), false) };
}

export function creaOggetti({ renderer, cam, U, uQ, tipo, mobile }) {
  const scena = new THREE.Scene(), T = {
    carta: carta(), spago: tela(64, 64, (x, w, h) => { x.fillStyle = '#c9b48a'; x.fillRect(0, 0, w, h); x.lineWidth = 9; for (let i = -2; i < 5; i++) { x.strokeStyle = i % 2 ? '#8d774c' : '#efe0b8'; x.beginPath(); x.moveTo(i * 21, 0); x.lineTo(i * 21 + 42, h); x.stroke(); } }),
    legno: tela(64, 512, (x, w, h) => { x.fillStyle = '#c79a5e'; x.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(90,50,15,${rnd() * 0.22})`; x.fillRect(rnd() * w, 0, 1 + rnd() * 2, h); } }),
    fascia: etichetta(CARTA, NOTTE, ROSSO), fasciaBlu: etichetta(NOTTE, CARTA, ORO), fasciaRossa: etichetta(ROSSO, CARTA, CARTA),
    rigaRossa: strisce([ROSSO, CARTA], 5), rigaBlu: strisce([NOTTE, CARTA], 5), rigaOro: strisce([ORO, ROSSO, CARTA], 3), giro: spirale([CARTA, ROSSO]), giroBlu: spirale([CARTA, NOTTE]),
    bollo: tela(256, 256, (x, w) => { x.fillStyle = ROSSO; x.fillRect(0, 0, w, w); x.strokeStyle = CARTA; x.lineWidth = 7; x.beginPath(); x.arc(128, 128, 108, 0, 7); x.stroke(); stella(x, 128, 134, 82, CARTA); fibre(x, w, w, 400); }),
  };
  // riflessi: una stanza buia con una lampada calda, un pannello chiaro e una lama blu
  { const s = new THREE.Scene(), pan = (c, k, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    s.background = new THREE.Color('#0b1233'); pan('#ff9a3c', 14, -6, 3, 5, 5, 4); pan('#ffe2b0', 9, 5, 6, 4, 6, 2); pan('#5b78ff', 6, 7, -1, -4, 1.6, 9); pan('#ff6a2a', 3, 0, -7, 2, 14, 3); pan('#8fa4ff', 3, -7, 1, -5, 2, 8);
    const p = new THREE.PMREMGenerator(renderer), e = p.fromScene(s, 0.03); scena.environment = e.texture; scena.environmentIntensity = 0.9; p.dispose(); renderer.setRenderTarget(null); }
  const chiave = new THREE.DirectionalLight('#ffc27a', 2.3); chiave.position.set(-60, 70, 160); const taglio = new THREE.DirectionalLight('#5c78ff', 1.5); taglio.position.set(90, 40, -80); scena.add(chiave, taglio);
  const lampi = [0, 1, 2].map(() => { const l = new THREE.DirectionalLight('#fff', 0); scena.add(l, l.target); return l; });
  const brace = new THREE.PointLight('#ff9a40', 0, 0, 1.4); scena.add(brace);

  const M = (o) => new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0, ...o });
  const mSpago = M({ map: T.spago, roughness: 0.95 }), mLegno = M({ map: T.legno, roughness: 0.8 }), mOro = M({ color: '#ffbe58', metalness: 0.8, roughness: 0.34, emissive: '#7a3c06', emissiveIntensity: 0.5 }), mCarta = M({ map: T.carta.colore, bumpMap: T.carta.rilievo, bumpScale: 5, roughness: 0.82 });
  const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
  const gTuboS = new THREE.TorusGeometry(1.015, 0.03, 8, 64); { const u = gTuboS.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 46, u.getY(i)); }

  function micciaCorta(da, a, b, r = 0.035) { const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...da), new THREE.Vector3(...a), new THREE.Vector3(...b)), g = new THREE.TubeGeometry(c, 18, r, 7), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 14, u.getY(i)); return mesh(g, mSpago); }
  const F = {
    sfera(stile) {
      const g = new THREE.Group(), righe = stile !== 'carta';
      g.add(mesh(new THREE.SphereGeometry(1, 64, 40), righe ? M({ map: stile === 'blu' ? T.rigaBlu : T.rigaRossa, bumpMap: T.carta.rilievo, bumpScale: 1.4, roughness: 0.5 }) : mCarta));
      const fascia = new THREE.SphereGeometry(1.014, 72, 10, 0, Math.PI * 2, Math.PI * 0.40, Math.PI * 0.2); fascia.rotateY(-0.35);
      g.add(mesh(fascia, M({ map: stile === 'blu' ? T.fasciaRossa : righe ? T.fasciaBlu : T.fascia, roughness: 0.45 })));
      const giri = righe ? [[0, 0]] : [[0, 0.2], [0, 1.25], [0, 2.3]];
      for (const [a, b] of giri) { const t = mesh(gTuboS, mSpago); t.rotation.set(a, b, 0); g.add(t); }
      const tappo = mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.2, 28), M({ map: T.giro, roughness: 0.6 }), 0, 1.04, 0); g.add(tappo, mesh(new THREE.TorusGeometry(0.235, 0.035, 8, 28).rotateX(Math.PI / 2), mSpago, 0, 1.0, 0), micciaCorta([0, 1.1, 0], [0.05, 1.7, 0.1], [0.55, 1.62, 0.2]));
      return g;
    },
    razzo(col) {
      const g = new THREE.Group(), corpo = new THREE.CylinderGeometry(0.21, 0.21, 1.15, 40, 1, true), mappa = [T.rigaRossa, T.rigaBlu, T.rigaOro][col];
      g.add(mesh(corpo, M({ map: mappa, roughness: 0.5, side: THREE.DoubleSide }), 0, 0.62, 0), mesh(new THREE.CylinderGeometry(0.214, 0.214, 0.36, 40, 1, true).rotateY(-1.2), M({ map: [T.fasciaBlu, T.fasciaRossa, T.fascia][col], roughness: 0.45 }), 0, 0.66, 0));
      g.add(mesh(new THREE.ConeGeometry(0.29, 0.62, 44), M({ color: [ROSSO, ORO, NOTTE][col], roughness: 0.42, bumpMap: T.carta.rilievo, bumpScale: 1 }), 0, 1.5, 0), mesh(new THREE.TorusGeometry(0.275, 0.025, 8, 44).rotateX(Math.PI / 2), mOro, 0, 1.2, 0), mesh(new THREE.SphereGeometry(0.045, 16, 12), mOro, 0, 1.82, 0));
      g.add(mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.12, 30), M({ color: '#3a2413', roughness: 0.9 }), 0, 0.0, 0), mesh(new THREE.BoxGeometry(0.075, 3.0, 0.075), mLegno, -0.245, -0.45, 0));
      for (const y of [0.25, 1.05]) for (let i = 0; i < 3; i++) { const t = mesh(new THREE.TorusGeometry(0.235, 0.019, 6, 36).rotateX(Math.PI / 2), mSpago, -0.02, y + i * 0.036, 0); t.scale.set(1.12, 1, 1); g.add(t); }
      g.add(micciaCorta([0, -0.05, 0], [0.02, -0.5, 0.05], [0.24, -0.55, 0.1], 0.022)); g.children.forEach((c) => { c.position.y -= 0.1; });
      return g;
    },
    girandola() {
      const g = new THREE.Group(), n = 8;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, p = new THREE.Group(); p.rotation.z = a;
        const t = mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.68, 24), M({ map: i % 2 ? T.giro : T.giroBlu, roughness: 0.5 }), 0.8, 0.12, 0); t.rotation.z = 0.32; p.add(t);
        const b = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 24), mOro, 0.8 - Math.sin(0.32) * 0.34, 0.12 + Math.cos(0.32) * 0.34, 0); b.rotation.z = 0.32; p.add(b, mesh(new THREE.BoxGeometry(0.7, 0.055, 0.04), mLegno, 0.42, 0, -0.06)); g.add(p);
      }
      g.add(mesh(new THREE.TorusGeometry(0.7, 0.026, 8, 72), mSpago, 0, 0, 0.05), mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.12, 48).rotateX(Math.PI / 2), M({ color: CARTA }), 0, 0, 0.02), mesh(new THREE.CircleGeometry(0.33, 48), M({ map: T.bollo, roughness: 0.45 }), 0, 0, 0.085), mesh(new THREE.SphereGeometry(0.045, 16, 12), mOro, 0, 0, 0.1));
      return g;
    },
    candela(blu) {
      const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.15, 0.15, 1.8, 32), M({ map: blu ? T.giroBlu : T.giro, roughness: 0.5 })), mesh(new THREE.CylinderGeometry(0.156, 0.156, 0.42, 32, 1, true), M({ map: blu ? T.fasciaRossa : T.fasciaBlu, roughness: 0.45 }), 0, -0.1, 0));
      for (const y of [-0.9, 0.9]) g.add(mesh(new THREE.CylinderGeometry(0.162, 0.162, 0.09, 32), mOro, 0, y, 0)); g.add(micciaCorta([0, 0.92, 0], [0, 1.3, 0], [0.26, 1.34, 0.05], 0.022)); return g;
    },
    stella() { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.44 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.1, bevelSegments: 2 }); g.center(); const q = new THREE.Group(); q.add(mesh(g, mOro)); return q; },
  };

  // ---------- marchio in rilievo, che brucia dal punto in cui arriva la miccia ----------
  const uBr = { value: 0 }, uOr = { value: new THREE.Vector2(SFERA[1] * 0 + 11, SFERA[1] - 3) }, marchio = new THREE.Group();
  const brucia = (m, z0) => { m.onBeforeCompile = (s) => {
    s.uniforms.uBr = uBr; s.uniforms.uOr = uOr; void z0;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoc = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc; uniform float uBr; uniform vec2 uOr; float hb(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); vec4 h=fract(sin(vec4(dot(i,vec2(12.9,78.2)),dot(i+vec2(1.,0.),vec2(12.9,78.2)),dot(i+vec2(0.,1.),vec2(12.9,78.2)),dot(i+1.,vec2(12.9,78.2))))*43758.5); return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y); }')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat db = distance(vLoc.xy, uOr) + hb(vLoc.xy*.9)*7. + hb(vLoc.xy*3.1)*2.5 - uBr; if(uBr > 0.01){ if(db < 0.) discard; totalEmissiveRadiance += vec3(1.,.36,.07) * (smoothstep(7.,0.,db)*2.6 + smoothstep(1.4,0.,db)*9.); }'); }; return m; };
  const mk = (d, m, prof, z, bis = 0.28) => { const fs = [].concat(d).flatMap(forme), g = new THREE.ExtrudeGeometry(fs, { depth: prof, curveSegments: 14, bevelEnabled: true, bevelSize: bis * 0.6, bevelThickness: bis, bevelSegments: 2, bevelOffset: -bis * 0.6 }); g.translate(0, 0, z); marchio.add(new THREE.Mesh(g, m)); return fs; };
  const mk2 = (o) => brucia(M(o));
  const mBianco = mk2({ color: '#f8ecd0', roughness: 0.38, emissive: '#ffe9c4', emissiveIntensity: 0.34 }), mGiallo = mk2({ color: '#f3b14a', roughness: 0.3, metalness: 0.35, emissive: '#e08a1c', emissiveIntensity: 0.3 }), mRosso = mk2({ color: '#d6331a', roughness: 0.3, emissive: '#b01c08', emissiveIntensity: 0.32 });
  const fP = mk(PAROLA, mBianco, 3.4, -2, 0.42), fD = mk(DESCR, mGiallo, 1.2, -0.4, 0.14), fS = mk(EMBLEMA.cerchio, mRosso, 3, -1.6, 0.7), fT = mk(EMBLEMA.stella, mBianco, 1.0, 1.6, 0.3), fO = mk(EMBLEMA.oro, mGiallo, 2, -1, 0.4), fC = mk(EMBLEMA.carta, mBianco, 2, -1, 0.4);
  scena.add(marchio);

  // ---------- miccia: esce dalla sfera del marchio, gli gira intorno e sottolinea il nome ----------
  const via = new THREE.CatmullRomCurve3([[-56, 4.5, 3], [-52.5, -2.5, 3], [-42, -5.4, 2], [-22, -4.2, 2], [0, -5.6, 2], [24, -4.2, 2], [44, -5.4, 2], [55, -2, 3], [58, 8, 4], [52.5, 19, 4], [40, 24, 4], [30, 30, 5], [22, 35.500, 4], [SFERA[1] * 0 + 11, SFERA[1] - 3, 1]].map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  const gV = new THREE.TubeGeometry(via, 260, 0.55, 8), uM = { value: 0 };
  const mVia = M({ map: T.spago, roughness: 0.9 }); mVia.onBeforeCompile = (s) => { s.uniforms.uM = uM; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vLu;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLu = uv.x;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = uv * vec2(95., 1.);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLu; uniform float uM;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat dm = vLu - uM; if(dm < 0.) discard; diffuseColor.rgb *= mix(.12, 1., smoothstep(0., .02, dm)); totalEmissiveRadiance += vec3(1.,.42,.1) * smoothstep(.02, 0., dm) * 4.;'); };
  marchio.add(new THREE.Mesh(gV, mVia));

  // ---------- oggetti: [forma, x, y (schermo 0..1), z mondo, altezza (frazione di schermo), rotazione, fuoco] ----------
  // fuoco = [tipo, x, y sullo schermo a camera alzata, istante del lancio, tavolozza, raggio]
  const PIANTA = mobile || innerWidth / innerHeight < 0.9 ? [
    ['sfera', 'rossa', 0.10, 0.45, 80, 0.115, [0.25, 0.5, 0.35], [4, 0.24, 0.30, 0.15, 0, 0.8]], ['sfera', 'carta', 0.90, 0.475, 95, 0.13, [0.3, -0.4, -0.3], [1, 0.74, 0.30, 0.45, 0, 0.9]],
    ['razzo', 0, 0.90, 0.15, 20, 0.2, [0.15, 0.5, -0.32], [2, 0.66, 0.16, 0, 0, 0.8]], ['razzo', 1, 0.09, 0.80, 100, 0.23, [0.1, -0.4, 0.3], [0, 0.30, 0.16, 0.3, 0, 0.85]], ['girandola', 0, 0.12, 0.135, 10, 0.095, [0.1, 0.5, 0], [6, 0, 0, 0.1, 0, 0]],
    ['candela', 0, 0.93, 0.775, 90, 0.15, [0.3, 0, -0.5]], ['stella', 0, 0.30, 0.445, 60, 0.03, [0.3, 0.5, 0.2]], ['stella', 0, 0.68, 0.425, 40, 0.022, [0.1, -0.6, -0.2]], ['stella', 0, 0.80, 0.30, 0, 0.022, [0.1, -0.6, -0.2]],
  ] : [
    ['sfera', 'rossa', 0.105, 0.40, 95, 0.225, [0.22, 0.5, 0.3], [4, 0.2, 0.24, 0.12, 0, 0.8]], ['sfera', 'carta', 0.905, 0.715, 112, 0.29, [0.35, -0.35, -0.28], [1, 0.83, 0.34, 0.5, 0, 0.85]], ['razzo', 0, 0.80, 0.27, 45, 0.40, [0.12, 0.5, -0.42], [2, 0.73, 0.2, 0, 0, 0.8]],
    ['razzo', 1, 0.115, 0.79, 118, 0.52, [0.1, -0.4, 0.5], [0, 0.27, 0.36, 0.3, 0, 0.8]], ['razzo', 2, 0.262, 0.235, 5, 0.19, [0.1, 0.3, 0.25], [3, 0.38, 0.13, 0.55, 1, 0.65]], ['girandola', 0, 0.93, 0.36, 70, 0.17, [0.12, -0.5, 0], [6, 0, 0, 0.2, 0, 0]], ['girandola', 0, 0.20, 0.585, 45, 0.115, [0.1, 0.55, 0], [6, 0, 0, 0.35, 1, 0]],
    ['sfera', 'blu', 0.70, 0.14, -20, 0.085, [0.2, -0.4, -0.3], [0, 0.6, 0.15, 0.7, 1, 0.7]], ['candela', 0, 0.805, 0.615, 80, 0.21, [0.4, 0, -0.75]], ['candela', 1, 0.035, 0.20, 60, 0.2, [0.3, 0, 0.45]],
    ['stella', 0, 0.225, 0.42, 60, 0.03, [0.3, 0.5, 0.2]], ['stella', 0, 0.735, 0.44, 90, 0.034, [0.1, -0.6, -0.2]], ['stella', 0, 0.965, 0.12, 30, 0.03, [0.3, -0.3, 0.3]], ['stella', 0, 0.33, 0.1, 0, 0.02, [0.2, 0.6, 0]], ['stella', 0, 0.045, 0.60, 80, 0.03, [0.2, 0.6, 0.4]],
  ];
  const cose = PIANTA.map(([tp, st, px, py, z, h, rot, fuoco], i) => {
    const g = new THREE.Group(), d = F[tp](st), alt = { sfera: 2.1, razzo: 3.75, girandola: 2, candela: 1.9, stella: 2 }[tp]; if (tp === 'razzo') d.position.y = 0.05; g.add(d); scena.add(g);
    return { g, d, tp, px, py, z, h, alt, rot: new THREE.Euler(...rot), fuoco, a: new THREE.Vector3(), b: new THREE.Vector3(), s: 1, f: i * 1.7, v: new THREE.Vector3(rnd() - 0.5, rnd() * 0.6, rnd() * 0.5) };
  });
  // coriandoli di carta
  const NC = mobile ? 46 : 110, gC = new THREE.PlaneGeometry(1, 0.62, 5, 1); { const p = gC.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.cos(p.getX(i) * 2.6) * 0.22); gC.computeVertexNormals(); }
  const cor = new THREE.InstancedMesh(gC, M({ side: THREE.DoubleSide, roughness: 0.55 }), NC); cor.frustumCulled = false; scena.add(cor);
  const pc = Array.from({ length: NC }, (_, i) => { cor.setColorAt(i, new THREE.Color([ROSSO, CARTA, ORO, '#2c49b8', CARTA][i % 5])); return { x: rnd(), y: rnd(), z: -30 + rnd() * 150, s: 0.7 + rnd() * 0.9, r: [rnd() * 6, rnd() * 6, rnd() * 6], w: 0.3 + rnd(), p: new THREE.Vector3(), d: new THREE.Vector3(rnd() - 0.5, rnd() - 0.35, rnd() - 0.3).normalize(), k: 0.5 + rnd() }; });

  // ---------- scintille in cui si frantuma il marchio ----------
  const NS = mobile ? 2500 : 7200, SEG = mobile ? 7 : 11, righe = [0, -1, -1, 0, 1, -1], idx = [];
  for (let i = 0; i <= SEG; i++) { const u = Math.pow(i / SEG, 1.4); righe.push(u, -1, 0, u, 1, 0); idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); }
  const gS = new THREE.InstancedBufferGeometry(); gS.setIndex(idx); gS.setAttribute('position', new THREE.Float32BufferAttribute(righe, 3)); gS.instanceCount = NS;
  const aDa = new THREE.InstancedBufferAttribute(new Float32Array(NS * 4), 4), aA = new THREE.InstancedBufferAttribute(new Float32Array(NS * 4), 4), aD = new THREE.InstancedBufferAttribute(new Float32Array(NS * 3), 3), aR = new THREE.InstancedBufferAttribute(new Float32Array(NS * 4), 4);
  gS.setAttribute('aDa', aDa); gS.setAttribute('aA', aA); gS.setAttribute('aDir', aD); gS.setAttribute('aR', aR);
  for (let i = 0; i < NS; i++) { const y = 1 - (2 * (i + 0.5)) / NS, f = i * 2.399963, q = Math.sqrt(1 - y * y), j = 0.12, v = [Math.cos(f) * q + (rnd() - 0.5) * j, y + (rnd() - 0.5) * j, Math.sin(f) * q + (rnd() - 0.5) * j], l = Math.hypot(...v); aD.array.set(v.map((e) => e / l), i * 3); aR.array.set([rnd(), rnd(), rnd(), rnd()], i * 4); }
  // su schermi stretti le lettere piene si impastano: la scritta usa l'alfabeto a tratto unico
  const tratto = () => { const q = campiona('SANTELMO', null, NS, 100, 60), v = Array.from({ length: NS }, (_, i) => q.punti[i % q.punti.length]); return v.map(([x, y]) => [x + (rnd() - 0.5) * 0.35, y + 7 + (rnd() - 0.5) * 0.35]); };
  const mescola = (v) => { for (let i = v.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; } return v; };
  const da = mescola(semina([...fP, ...fD, ...fS, ...fT, ...fO, ...fC], NS, 0.35, rnd)), verso = mobile ? tratto() : semina(fP, NS, 0.72, rnd); mescola(verso);
  const uS = { ...U, uT: { value: -1 }, uFine: { value: -1 }, uCaduta: { value: -1 }, uRag: { value: 70 }, uInt: { value: mobile ? 0.62 : 1 } };
  const scintille = new THREE.Mesh(gS, new THREE.ShaderMaterial({ vertexShader: SH.ESPLODE_V, fragmentShader: SH.SCIA_F, uniforms: uS, side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }));
  scintille.frustumCulled = false; scintille.visible = false;
  // stelline sulla punta della miccia
  const gT = new THREE.InstancedBufferGeometry(); gT.setIndex([0, 1, 2, 2, 1, 3]); gT.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 0, 1, 0, 1, -1, 0, 1, 1, 0], 3)); gT.instanceCount = mobile ? 60 : 120;
  const uT = { ...U, uPunta: { value: new THREE.Vector3() }, uForza: { value: 0 }, uMis: { value: 6 } };
  const stelline = new THREE.Mesh(gT, new THREE.ShaderMaterial({ vertexShader: SH.STELLINE_V, fragmentShader: SH.SCIA_F, uniforms: uT, side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }));
  stelline.frustumCulled = false; stelline.visible = false;

  // ---------- quadro degli oggetti: MSAA, poi composizione sopra il cielo ----------
  const rtO = new THREE.WebGLRenderTarget(4, 4, { type: tipo, samples: 4, depthBuffer: true, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
  const uC = { tO: { value: rtO.texture }, tFuoco: uQ.tFuoco, tAlone: uQ.tAlone, uEsp: uQ.uEsp, uAsp: uQ.uAsp, uDav: { value: 0 }, uPt: { value: new THREE.Vector3(-1, -1, 0.001) } };
  const pieno = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), new THREE.ShaderMaterial({ vertexShader: SH.PIENO_V, fragmentShader: SH.SOPRA_F, uniforms: uC, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
  pieno.frustumCulled = false; const scenaC = new THREE.Scene(); scenaC.add(pieno);

  const L = { scala: 1, pos: new THREE.Vector3(), centro: new THREE.Vector3() }, v = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), m4 = new THREE.Matrix4(), SU = new THREE.Vector3(0, 1, 0), sc = new THREE.Vector3(), eu = new THREE.Euler();
  const api = {
    scena, scintille, stelline, cose, L, attivo: false, uDav: uC.uDav,
    misura(W, H) { rtO.setSize(W, H); },
    /** Dispone tutto sulla prima schermata. daSchermo vale per la vista di partenza, daAlto per la vista alzata del fuoco. */
    disponi({ daSchermo, vistaA, vistaB, asp, TAN }) {
      vistaA(); const st = asp < 0.9, zL = 55, mis = (z) => 2 * (200 - z) * TAN; // altezza visibile a quella profondità
      const largo = Math.min(st ? 0.84 : 0.415, (st ? 0.42 : 0.625) / asp) * mis(zL) * asp; L.scala = largo / 100;
      const alto = CIMA * L.scala; L.pos.copy(daSchermo(0.5, st ? 0.37 : 0.525, zL)); L.pos.y += 0; void alto; marchio.scale.setScalar(L.scala); L.centro.set(0, SFERA[1] * L.scala * 0.7, 0).add(L.pos);
      for (const c of cose) { c.a.copy(daSchermo(c.px, c.py, c.z)); c.s = (c.h * mis(c.z)) / c.alt; c.R = (c.h * mis(c.z)) / 2; }
      for (const c of pc) { c.p.copy(daSchermo(c.x * 1.1 - 0.05, c.y * 0.9, c.z)); c.g = (mis(c.z) / 100) * (st ? 1.25 : 1.6) * c.s; }
      vistaB(); for (const c of cose) if (c.fuoco && c.tp !== 'girandola') c.b.copy(daSchermo(c.fuoco[1], c.fuoco[2], 0));
      const A = daSchermo(0.5, st ? 0.40 : 0.40, 0), W = (st ? 0.9 : 0.74) * mis(0) * asp;
      for (let i = 0; i < NS; i++) {
        const [x, y] = da[i], dist = Math.hypot(x - uOr.value.x, y - uOr.value.y), p = verso[i];
        aDa.array.set([L.pos.x + x * L.scala, L.pos.y + y * L.scala, L.pos.z + (rnd() - 0.5) * 3 * L.scala, dist * 0.0052 + rnd() * 0.03], i * 4);
        aA.array.set([A.x + (p[0] / 100) * W, A.y + ((p[1] - 7) / 100) * W * (st ? 1.25 : 1), A.z + (rnd() - 0.5), p[0] / 100 + 0.5], i * 4);
      }
      aDa.needsUpdate = aA.needsUpdate = true; L.cielo = A.clone(); L.largo = W; uS.uRag.value = st ? 46 : 74;
    },
    /** t = orologio, miccia 0..1, th = secondi dal primo lancio, tau = secondi dallo scoppio del marchio, cad = secondi dall'inizio della caduta */
    aggiorna({ t, dt, miccia, th, tau, cad, mx, my, luci, calmo }) {
      const vivo = calmo ? 0.25 : 1; uM.value = miccia; uBr.value = tau > 0 ? tau / 0.0052 + 3 : 0; marchio.visible = tau < 0.7;
      const trema = dolce((miccia - 0.8) / 0.2) * (tau <= 0 ? 1 : 0), g = 1 - dolce(miccia * 1.4);
      marchio.position.copy(L.pos); marchio.position.y += Math.sin(t * 0.7) * 0.5 * vivo * g; marchio.position.x += Math.sin(t * 61) * 0.18 * trema; marchio.position.y += Math.cos(t * 53) * 0.18 * trema;
      marchio.rotation.set((my * 0.10 + Math.sin(t * 0.5) * 0.02 * vivo) * g, (mx * 0.22 + Math.sin(t * 0.37) * 0.05 * vivo) * g, 0); marchio.updateMatrixWorld();
      // punta della miccia
      const acceso = miccia < 0.999 ? 1 : lim(1 - tau * 5); via.getPointAt(lim(miccia, 0, 1), v); marchio.localToWorld(v); uT.uPunta.value.copy(v); uT.uForza.value = acceso * (0.75 + 0.6 * dolce(miccia * 6)); uT.uMis.value = L.scala * (8.5 + 5 * dolce(miccia * 6)); stelline.visible = acceso > 0.01;
      brace.position.copy(v); brace.position.z += 4; brace.intensity = acceso * (160 + 60 * Math.sin(t * 31) * Math.sin(t * 17)); api.punta = v.clone(); api.acceso = acceso;
      for (const c of cose) {
        const o = c.g, f = c.fuoco; let vis = 1, s = c.s;
        o.position.copy(c.a); o.position.y += Math.sin(t * 0.55 + c.f) * c.R * 0.10 * vivo; o.position.x += Math.cos(t * 0.4 + c.f * 2) * c.R * 0.05 * vivo;
        eu.set(c.rot.x + Math.sin(t * 0.43 + c.f) * 0.10 * vivo, c.rot.y + Math.sin(t * 0.31 + c.f) * 0.3 * vivo, c.rot.z + Math.sin(t * 0.5 + c.f * 3) * 0.07 * vivo); q.setFromEuler(eu);
        if (c.tp === 'girandola') { c.giro = (c.giro || 0) + dt * (0.5 * vivo + (th > f[3] && th < f[3] + 6 ? 11 : 0)); c.d.rotation.z = -c.giro; const e = th - f[3]; vis = 1 - dolce((e - 2.6) / 0.8); }
        else if (c.tp === 'sfera') c.d.rotation.y = Math.sin(t * 0.16) * 0.7 * vivo + 0.45 - c.rot.y;
        else if (c.tp === 'stella') c.d.rotation.y = t * 0.6 * vivo + c.f;
        else c.d.rotation.y = t * 0.25 * vivo + c.f;
        if (f && c.tp !== 'girandola' && th > f[3]) { // parte: stessa curva della scia
          const k = lim((th - f[3]) / 1.1), e = 1 - Math.pow(1 - k, 1.75); sc.copy(c.b).sub(c.a); o.position.copy(c.a).addScaledVector(sc, e); q2.setFromUnitVectors(SU, sc.normalize()); q.slerp(q2, dolce(k * 5)); vis = k >= 1 ? 0 : 1; s *= 1 - 0.45 * e;
        } else if (!f && tau > 0) { const e = 1 - Math.exp(-tau * 1.9); sc.copy(c.a).sub(L.centro).normalize().multiplyScalar(60).addScaledVector(c.v, 40); o.position.addScaledVector(sc, e); o.position.y -= 11 * tau * tau; eu.set(tau * 5, tau * 3, tau * 4); q.multiply(q2.setFromEuler(eu)); vis = 1 - dolce((tau - 0.8) / 0.9); }
        o.quaternion.copy(q); o.visible = vis > 0.01; o.scale.setScalar(Math.max(0.001, s * vis));
      }
      for (let i = 0; i < NC; i++) {
        const c = pc[i]; v.copy(c.p); v.y += Math.sin(t * 0.5 * c.w + i) * 1.6 * vivo; v.x += Math.cos(t * 0.35 * c.w + i * 2) * 1.6 * vivo; let s = c.g;
        if (tau > 0) { const e = 1 - Math.exp(-tau * 2.2); v.addScaledVector(c.d, e * 60 * c.k); v.y -= 5 * tau * tau; s *= 1 - dolce((tau - 0.9) / 1.4); }
        eu.set(c.r[0] + t * 0.5 * c.w * vivo + Math.max(0, tau) * 6, c.r[1] + t * 0.35 * c.w * vivo, c.r[2] + Math.max(0, tau) * 4); m4.compose(v, q.setFromEuler(eu), sc.setScalar(Math.max(0.001, s))); cor.setMatrixAt(i, m4);
      }
      cor.instanceMatrix.needsUpdate = true; cor.visible = tau < 2.4;
      // i fuochi illuminano gli oggetti
      for (let i = 0; i < 3; i++) { const l = luci.p[i], c = luci.c[i], d = lampi[i]; d.position.set(l.x, l.y, l.z + 40); d.target.position.copy(L.centro); d.color.setRGB(Math.min(1, c.x), Math.min(1, c.y), Math.min(1, c.z)); d.intensity = 2.6 * Math.min(1.2, Math.max(c.x, c.y, c.z)); d.target.updateMatrixWorld(); }
      uS.uT.value = tau; uS.uCaduta.value = cad; scintille.visible = tau > 0 && cad < 3.2; uC.uDav.value = dolce(th / 0.4) * 0.8;
      api.attivo = marchio.visible || cor.visible;
    },
    disegna() {
      if (!api.attivo) return;
      v.copy(uT.uPunta.value).project(cam); uC.uPt.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, api.acceso > 0.01 ? 0.13 : 0.0001);
      renderer.setRenderTarget(rtO); renderer.setClearColor(0, 0); renderer.clear(true, true, false); renderer.render(scena, cam);
      renderer.setRenderTarget(null); renderer.render(scenaC, cam);
    },
  };
  return api;
}
