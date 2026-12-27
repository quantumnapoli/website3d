// Oggetti della sala costruiti in codice: scarpa da bowling, stella, palloncino.

/** Scarpa: superficie parametrica (u = tacco → punta, v = giro della tomaia), suola, bordo dell'imboccatura, lacci e fiocco, tutto in una geometria. */
export function geoScarpa(THREE) {
  const NU = 72, NV = 56, L = 2.1, pos = [], uv = [], idx = [];
  const li = (a, b, k) => { k = Math.min(1, Math.max(0, (k - a) / (b - a))); return k * k * (3 - 2 * k); };
  const larg = (u) => { const e = Math.sqrt(Math.max(0, 1 - ((u - 0.5) / 0.5) ** 6)); return (0.27 + 0.13 * li(0.35, 0.72, u) - 0.03 * li(0.2, 0.42, u) * (1 - li(0.42, 0.62, u))) * e; };
  const alt = (u) => { const base = 0.98 - 0.16 * li(0, 0.2, u) + 0.06 * li(0.3, 0.42, u) - 0.5 * li(0.42, 0.82, u); return Math.max(0.02, base * Math.pow(Math.max(0, 1 - Math.max(0, (u - 0.8) / 0.2) ** 2.6), 0.5) * Math.pow(Math.max(0, 1 - Math.max(0, (0.05 - u) / 0.05) ** 2.2), 0.4)); };
  const X = (u) => (u - 0.5) * L, Y0 = 0.16;
  // imboccatura: un'ellisse in pianta tra il tacco e il collo del piede
  const cu = 0.235, ru = 0.19, dentro = (u, z) => ((u - cu) / ru) ** 2 + (z / 0.215) ** 2;
  const punto = (u, v) => { // v: 0 = fondo sinistro, 0.5 = sommo, 1 = fondo destro
    const a = Math.PI * v, c = Math.cos(a), s = Math.sin(a), w = larg(u), h = alt(u);
    const rot = 0.72; let z = -Math.sign(c) * Math.pow(Math.abs(c), rot) * w * (1 - 0.18 * s * (1 - li(0.4, 0.8, u))), y = Y0 + Math.pow(s, 0.82) * h;
    return [X(u), y, z];
  };
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { // i punti si addensano in punta e tacco
    const t = i / NU, u = 0.5 - 0.5 * Math.cos(Math.PI * t), v = j / NV, p = punto(u, v), d = dentro(u, p[2]);
    if (d < 1 && v > 0.12 && v < 0.88) p[1] = Math.min(p[1], Y0 + 0.05 + (p[1] - Y0) * Math.pow(d, 3) * 0.96);
    pos.push(...p); uv.push(u, v);
  }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const parti = []; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); parti.push(g);
  const tinta = (geo, u, v) => { const n = geo.attributes.position.count, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = u; a[i * 2 + 1] = v; } geo.setAttribute('uv', new THREE.BufferAttribute(a, 2)); parti.push(geo); };
  // suola: il contorno della tomaia, un po' più largo; tacco più spesso
  const bordo = []; for (let i = 0; i <= 40; i++) { const u = 0.5 - 0.5 * Math.cos(Math.PI * i / 40); bordo.push([X(u) * 1.025, larg(u) + 0.035]); }
  const suola = (da, a) => { const B = bordo.filter(([x]) => x >= da && x <= a), f = new THREE.Shape([...B.map(([x, z]) => new THREE.Vector2(x, z)), ...B.reverse().map(([x, z]) => new THREE.Vector2(x, -z))]); return f; };
  const ex = (f, h, y) => { const e = new THREE.ExtrudeGeometry(f, { depth: h, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 2, curveSegments: 1 }); e.rotateX(-Math.PI / 2); e.translate(0, y, 0); return e; };
  tinta(ex(suola(-9, 9), 0.05, 0.115), 0.98, -0.5); tinta(ex(suola(-9, 9), 0.03, 0.055), 0.02, -0.5); tinta(ex(suola(-9, -0.42), 0.05, -0.02), 0.02, -0.5);
  // bordo imbottito dell'imboccatura
  const orlo = []; for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, u = cu + Math.cos(a) * ru, zz = Math.sin(a) * 0.215; let best = null; for (let j = 8; j <= NV * 2 - 8; j++) { const p = punto(Math.max(0.02, u), j / (NV * 2)); const e = Math.abs(p[2] - zz); if (!best || e < best.e) best = { e, p }; } orlo.push(new THREE.Vector3(best.p[0], best.p[1] - 0.012, zz)); }
  tinta(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(orlo, true), 80, 0.034, 8, true), 0.5, -0.5);
  // lacci: cinque barrette sulla mascherina e il fiocco
  const cima = (u) => punto(u, 0.5);
  for (let k = 0; k < 5; k++) { const u = 0.47 + k * 0.055, p = [-1, -0.5, 0, 0.5, 1].map((s) => { const q = punto(u, 0.5 + s * 0.1); return new THREE.Vector3(q[0] + s * (k % 2 ? 0.02 : -0.02), q[1] + 0.022, q[2]); }); tinta(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 14, 0.025, 7), 0.5, -0.5); }
  const n0 = cima(0.445), nodo = new THREE.Vector3(n0[0], n0[1] + 0.05, 0);
  tinta(new THREE.SphereGeometry(0.052, 12, 10).translate(...nodo.toArray()), 0.5, -0.5);
  for (const s of [-1, 1]) {
    const c = [[0, 0, 0], [0.02, 0.09, 0.14], [0.06, 0.07, 0.3], [0.13, -0.03, 0.33], [0.1, -0.03, 0.16]].map(([x, y, z]) => new THREE.Vector3(nodo.x + x, nodo.y + y, z * s));
    tinta(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c, true), 34, 0.021, 7, true), 0.5, -0.5);
    const d = [[0, 0, 0], [0.12, 0.02, 0.09], [0.26, -0.08, 0.17], [0.34, -0.2, 0.24]].map(([x, y, z]) => new THREE.Vector3(nodo.x + x, nodo.y + y, z * s));
    tinta(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(d), 16, 0.019, 7), 0.5, -0.5);
  }
  return unisci(THREE, parti);
}
function unisci(THREE, parti) {
  const P = [], N = [], U = [];
  for (const q of parti) { const g = q.index ? q.toNonIndexed() : q; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); U.push(...g.attributes.uv.array); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return g;
}

/** Pelle bicolore: fianchi colorati, punta e mascherina panna, cuciture. La fascia bassa (v < 0) porta i colori di suola, tacco e lacci. */
export function pelle(THREE, colore) {
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  const X = (u) => u * S, Y = (v) => S * 0.8 * (1 - v); // la tomaia occupa l'80% alto, la fascia dei colori pieni il 20% basso
  x.fillStyle = colore; x.fillRect(0, 0, S, S * 0.8);
  const panna = '#fbefd8', filo = 'rgba(255,246,228,.85)';
  x.fillStyle = panna; // punta con il bordo curvo e mascherina centrale che sale fino ai lacci
  x.beginPath(); x.moveTo(S, 0); x.lineTo(X(0.93), 0); x.bezierCurveTo(X(0.86), Y(0.8), X(0.76), Y(0.68), X(0.7), Y(0.6)); x.lineTo(X(0.36), Y(0.63)); x.lineTo(X(0.36), Y(0.37)); x.lineTo(X(0.7), Y(0.4)); x.bezierCurveTo(X(0.76), Y(0.32), X(0.86), Y(0.2), X(0.93), Y(0)); x.lineTo(S, Y(0)); x.fill();
  x.beginPath(); x.moveTo(0, 0); x.lineTo(X(0.1), 0); x.bezierCurveTo(X(0.13), Y(0.75), X(0.13), Y(0.25), X(0.1), Y(0)); x.lineTo(0, Y(0)); x.fill(); // tallone
  x.lineWidth = 5; x.setLineDash([13, 9]);
  for (const [k, col] of [[1, filo], [-1, filo]]) { x.strokeStyle = col; const V = (v) => Y(k > 0 ? v : 1 - v); x.beginPath(); x.moveTo(X(0.905), V(0.995)); x.bezierCurveTo(X(0.835), V(0.83), X(0.745), V(0.71), X(0.69), V(0.635)); x.lineTo(X(0.42), V(0.665)); x.stroke(); }
  x.setLineDash([]); x.fillStyle = '#3a2418';
  for (let k = 0; k < 5; k++) for (const v of [0.4, 0.6]) { x.beginPath(); x.ellipse(X(0.47 + k * 0.055), Y(v), 9, 7, 0, 0, 7); x.fill(); }
  x.fillStyle = '#5a3a24'; x.fillRect(0, S * 0.84, S * 0.34, S * 0.16); x.fillStyle = '#fffaf0'; x.fillRect(S * 0.34, S * 0.84, S * 0.33, S * 0.16); x.fillStyle = '#e8c08a'; x.fillRect(S * 0.67, S * 0.84, S * 0.33, S * 0.16);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.repeat.set(1, 0.8); t.offset.set(0, 0.2); t.wrapT = THREE.ClampToEdgeWrapping;
  // v = -0.5 → 0.2 - 0.4 = -0.2: si riporta dentro la fascia piena
  const m = new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.25, side: THREE.DoubleSide, envMapIntensity: 0.9 });
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', 'vec4 sampledDiffuseColor = texture2D(map, vec2(vMapUv.x, vMapUv.y < 0.0 ? 0.08 : max(vMapUv.y, 0.204))); diffuseColor *= sampledDiffuseColor;'); };
  return m;
}

export function geoStella(THREE) {
  const f = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.4 : 0.86; f[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } f.closePath();
  const g = new THREE.ExtrudeGeometry(f, { depth: 0.12, bevelEnabled: true, bevelSize: 0.09, bevelThickness: 0.09, bevelSegments: 5, curveSegments: 1 }); g.translate(0, 0, -0.06); return g;
}

export function geoPalloncino(THREE) {
  const p = []; for (let i = 0; i <= 40; i++) { const a = Math.PI * i / 40, y = -Math.cos(a), r = Math.sin(a) * (y < 0 ? 1 - 0.16 * y * y : 1); p.push(new THREE.Vector2(Math.max(0, r) * 0.94, y < 0 ? y * 1.18 : y)); }
  const g = new THREE.LatheGeometry(p, 40), n = new THREE.ConeGeometry(0.1, 0.16, 16).translate(0, -1.22, 0);
  const filo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, -1.28, 0], [0.12, -1.7, 0.05], [-0.1, -2.15, 0], [0.06, -2.7, 0.04]].map((v) => new THREE.Vector3(...v))), 30, 0.014, 6);
  return unisci(THREE, [g, n, filo]);
}
