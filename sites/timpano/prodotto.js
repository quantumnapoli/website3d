// Gli auricolari e la custodia: tutta geometria generata, dentro compreso. Asse Y = dal gommino (giù) al tocco (su).
import * as THREE from 'three';
const { PI, sin, cos, abs, sign, pow, min, max, hypot, tan, acos } = Math, V = THREE.Vector2;

/* spigoli sempre raccordati: ogni punto è [raggio, quota, smusso] */
function raccorda(p, chiusa = false) {
  const o = [], n = p.length;
  for (let i = 0; i < n; i++) {
    const [x, y, r = 0] = p[i]; if (!r || (!chiusa && (!i || i === n - 1))) { o.push(new V(x, y)); continue; }
    const a = new V(...p[(i - 1 + n) % n].slice(0, 2)).sub(new V(x, y)), b = new V(...p[(i + 1) % n].slice(0, 2)).sub(new V(x, y)), la = a.length(), lb = b.length(); a.divideScalar(la); b.divideScalar(lb);
    const ang = acos(max(-1, min(1, a.dot(b)))); if (PI - ang < 0.02) { o.push(new V(x, y)); continue; }
    const d = min(r / tan(ang / 2), la * 0.49, lb * 0.49), rr = d * tan(ang / 2), bis = a.clone().add(b).normalize(), c = new V(x, y).addScaledVector(bis, rr / sin(ang / 2));
    const P = new V(x, y).addScaledVector(a, d), Q = new V(x, y).addScaledVector(b, d); let t0 = Math.atan2(P.y - c.y, P.x - c.x), dt = Math.atan2(Q.y - c.y, Q.x - c.x) - t0; if (dt > PI) dt -= 2 * PI; if (dt < -PI) dt += 2 * PI;
    const P0 = P.clone().addScaledVector(a, min(0.004, (la * 0.5 - d) * 0.5 + 1e-5)), Q0 = Q.clone().addScaledVector(b, min(0.004, (lb * 0.5 - d) * 0.5 + 1e-5)); o.push(P0);
    for (let k = 0; k <= 9; k++) { const t = t0 + dt * k / 9; o.push(new V(c.x + rr * cos(t), c.y + rr * sin(t))); } o.push(Q0);
  }
  return o;
}
const tornio = (p, seg = 128) => new THREE.LatheGeometry(raccorda(p).map((v) => new V(max(0, v.x), v.y)), seg);
/* curva morbida per n stazioni */
const spl = (st, t) => { const n = st.length - 1, f = min(t * n, n - 1e-6), i = Math.floor(f), u = f - i, g = (k) => st[max(0, min(n, k))]; return st[0].map((_, j) => { const a = g(i - 1)[j], b = g(i)[j], c = g(i + 1)[j], d = g(i + 2)[j]; return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u); }); };

/* superficie a maglia regolare da una funzione (u,v) -> xyz, chiusa in u */
function maglia(nu, nv, f, rovescia = false) {
  const pos = new Float32Array((nu + 1) * (nv + 1) * 3), uv = new Float32Array((nu + 1) * (nv + 1) * 2), idx = []; let k = 0, q = 0;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = f((i % nu) / nu, j / nv); pos[k++] = p[0]; pos[k++] = p[1]; pos[k++] = p[2]; uv[q++] = i / nu; uv[q++] = j / nv; }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; rovescia ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu, v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); }
  return g;
}

/* ---- guscio: tondo in alto, poi si stringe e piega verso il canale dell'orecchio ---- */
const ST = [[1.03, 0.36, 0], [1.045, 0.2, 0], [1.02, 0.02, 0.01], [0.93, -0.2, 0.05], [0.77, -0.42, 0.12], [0.58, -0.63, 0.21], [0.44, -0.82, 0.29], [0.37, -1.0, 0.36], [0.345, -1.17, 0.425], [0.34, -1.3, 0.475]];
export const BECCO = { p: new THREE.Vector3(0.475, -1.3, 0), a: 0.37 };
function guscio(sp, nu, nv, rovescia) {
  return maglia(nu, nv, (u, v) => { const [r, y, x] = spl(ST, v), e = 0.012, a = spl(ST, max(0, v - e)), b = spl(ST, min(1, v + e)), inc = Math.atan2(b[2] - a[2], a[1] - b[1]), t = u * 2 * PI, R = r - sp, sch = 1 + 0.07 * sin(PI * min(1, v * 1.25)) * cos(2 * t); const c = cos(t) * R * sch, z = sin(t) * R / sch; return [x + c * cos(inc), y + c * sin(inc), z]; }, rovescia);
}

function tela(n, f) { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const caso = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

/* piste della scheda: tracciati a 45 gradi, piazzole dorate */
const piste = () => tela(1024, (x, n) => {
  const R = caso(77); x.fillStyle = '#0c1512'; x.fillRect(0, 0, n, n); x.lineCap = 'round'; x.lineJoin = 'round';
  for (let i = 0; i < 120; i++) { let a = R() * n, b = R() * n, d = Math.floor(R() * 8); x.strokeStyle = i % 5 ? '#1d3a31' : '#2b5546'; x.lineWidth = 3 + R() * 5; x.beginPath(); x.moveTo(a, b); for (let k = 0; k < 5; k++) { const l = 24 + R() * 110; a += cos(d * PI / 4) * l; b += sin(d * PI / 4) * l; x.lineTo(a, b); d += R() > 0.5 ? 1 : -1; } x.stroke(); x.fillStyle = '#d9a24a'; x.beginPath(); x.arc(a, b, 6, 0, 7); x.fill(); x.fillStyle = '#0c1512'; x.beginPath(); x.arc(a, b, 2.4, 0, 7); x.fill(); }
  x.strokeStyle = '#d9a24a'; x.lineWidth = 9; x.beginPath(); x.arc(n / 2, n / 2, n * 0.478, 0, 7); x.stroke();
});
const fori = () => tela(512, (x, n) => { x.fillStyle = '#fff'; x.fillRect(0, 0, n, n); x.fillStyle = '#000'; const p = 27; for (let j = 0; j < 24; j++) for (let i = 0; i < 24; i++) { x.beginPath(); x.arc(i * p + (j % 2) * p / 2, j * p * 0.866, 9.4, 0, 7); x.fill(); } });

const scatola = (w, h, d, r = 0.012) => { const s = new THREE.Shape(), a = w / 2 - r, b = d / 2 - r; s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * r, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 2, curveSegments: 2 }); g.rotateX(-PI / 2); g.translate(0, r, 0); return g; };

/* gommino: cupola piena, gonna sottile aperta dietro */
function gomma() { const o = [[0.352, 0.34], [0.352, -0.2], [0.31, -0.25], [0.3, -0.32]], q = [[0.315, -0.37], [0.36, -0.385], [0.45, -0.35], [0.55, -0.25], [0.625, -0.1], [0.655, 0.08], [0.64, 0.25]], d = [[0.63, 0.272], [0.612, 0.262], [0.615, 0.08], [0.58, -0.08], [0.5, -0.215], [0.4, -0.27], [0.385, -0.2], [0.385, 0.34], [0.352, 0.34]]; const c = (l) => { const r = []; for (let i = 0; i <= 48; i++) r.push(spl(l, i / 48)); return r; }; return [...o, ...c(q), ...c(d)].map((p) => new V(p[0], p[1])); }

export function creaAuricolare(M, tel) {
  const g = new THREE.Group(), P = {}, seg = tel ? 96 : 160;
  const pezzo = (nome, ...m) => { const o = new THREE.Group(); o.name = nome; o.add(...m); g.add(o); P[nome] = o; return o; };
  const me = (geo, mat, ombre = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = ombre; m.receiveShadow = true; return m; };
  /* calotta: conca del tocco, bordo pieno */
  pezzo('calotta',
    me(tornio([[1.0, 0.43], [1.045, 0.45, 0.02], [1.05, 0.66, 0.11], [0.93, 0.79, 0.09], [0.72, 0.735, 0.4], [0.3, 0.69, 0.6], [0, 0.685]], seg), M.guscio, false),
    me(tornio([[0, 0.63], [0.3, 0.635, 0.5], [0.72, 0.68, 0.3], [0.92, 0.73, 0.08], [0.99, 0.64, 0.08], [0.99, 0.43]], seg), M.fodera, false));
  /* antenna dorata stampata sotto la calotta */
  const sp = []; for (let i = 0; i <= 260; i++) { const t = i / 260 * 2 * PI * 2.6, r = 0.86 - i / 260 * 0.24; sp.push(new THREE.Vector3(cos(t) * r, 0.484, sin(t) * r)); }
  const ant = me(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sp), 420, 0.016, 6), M.oro); ant.scale.y = 1; pezzo('antenna', ant, me(tornio([[0.56, 0.49], [0.92, 0.49, 0.004], [0.92, 0.505, 0.004], [0.56, 0.505, 0.004], [0.56, 0.49]], 96), M.film));
  /* anello in metallo con i due microfoni */
  const an = [me(tornio([[0.97, 0.36], [1.04, 0.36, 0.012], [1.062, 0.375, 0.012], [1.062, 0.42, 0.012], [1.04, 0.435, 0.012], [0.97, 0.435]], seg), M.acciaio)];
  for (const a of [0.5, 0.72, 3.6]) { const m = me(new THREE.CapsuleGeometry(0.013, 0.09, 4, 10), M.buio, false); m.rotation.set(PI / 2, 0, 0); m.position.set(cos(a) * 1.058, 0.398, sin(a) * 1.058); m.rotation.set(0, -a, 0); m.rotateX(PI / 2); an.push(m); } pezzo('anello', ...an);
  /* pila a bottone */
  const sm = tel ? 64 : 112; pezzo('pila', me(tornio([[0, 0.125], [0.3, 0.13, 0.8], [0.6, 0.145, 0.03], [0.615, 0.2, 0.02], [0.635, 0.2, 0.01], [0.635, 0.325, 0.03], [0.5, 0.325, 0.01], [0.49, 0.336, 0.008], [0.3, 0.35, 0.8], [0, 0.356]], sm), M.acciaio), me(tornio([[0.637, 0.205], [0.642, 0.21, 0.004], [0.642, 0.305, 0.004], [0.637, 0.31]], sm), M.accento));
  /* scheda con chip, condensatori e piazzole */
  const pcb = new THREE.CylinderGeometry(0.8, 0.8, 0.035, sm); const sk = [me(pcb, [M.bordo, M.scheda, M.scheda])]; sk[0].position.y = 0.05;
  const R = caso(913), chip = (w, h, d, x, z, m, a = 0) => { for (const s of [1, -1]) { const c = me(scatola(w, h, d), m); c.position.set(x, 0.05 + s * 0.0176, z); if (s < 0) { c.rotation.x = PI; c.position.z = -z; } c.rotation.y = a; sk.push(c); } };
  chip(0.36, 0.05, 0.36, -0.12, -0.08, M.chip, 0.1); chip(0.24, 0.06, 0.16, 0.36, -0.22, M.acciaio); chip(0.16, 0.045, 0.22, -0.46, 0.2, M.chip); chip(0.2, 0.05, 0.14, 0.12, 0.42, M.oro, 0.2); chip(0.12, 0.04, 0.12, 0.44, 0.18, M.chip);
  const cg = scatola(0.052, 0.036, 0.028, 0.005), N = 90, cm = new THREE.InstancedMesh(cg, M.ceramica, N), D = new THREE.Object3D(); let q = 0; for (let t = 0; q < N && t < 4000; t++) { const a = R() * 2 * PI, r = 0.3 + R() * 0.44, x = cos(a) * r, z = sin(a) * r, s = q % 2 ? 1 : -1; if ((abs(x + 0.12) < 0.24 && abs(z + 0.08) < 0.24) || (abs(x - 0.36) < 0.17 && abs(z + 0.22) < 0.13) || (abs(x + 0.46) < 0.13 && abs(z - 0.2) < 0.16) || (abs(x - 0.12) < 0.15 && abs(z - 0.42) < 0.12)) continue; D.position.set(x, 0.05 + s * 0.0176, s * z); D.rotation.set(s < 0 ? PI : 0, R() > 0.5 ? PI / 2 : 0, 0); D.updateMatrix(); cm.setMatrixAt(q++, D.matrix); } cm.castShadow = true; sk.push(cm); pezzo('scheda', ...sk);
  /* altoparlante: magnete, bobina di rame, cestello e membrana (la membrana guarda in basso) */
  const mg = [me(tornio([[0.12, -0.13], [0.5, -0.13, 0.02], [0.5, -0.02, 0.025], [0.3, -0.008, 0.8], [0.12, -0.005]], sm), M.acciaio), me(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 32, 1, true), M.buio)]; pezzo('magnete', ...mg);
  const cop = []; for (let i = 0; i < 9; i++) { const t = me(new THREE.TorusGeometry(0.36, 0.0125, 8, 96), M.rame); t.rotation.x = PI / 2; t.position.y = -0.145 - i * 0.0145; cop.push(t); } pezzo('bobina', ...cop);
  pezzo('altoparlante', me(tornio([[0.6, -0.2], [0.655, -0.24], [0.66, -0.31, 0.01], [0.74, -0.31, 0.015], [0.74, -0.24, 0.02], [0.72, -0.17, 0.02], [0.6, -0.17]], sm), M.acciaio),
    Object.assign(me(maglia(tel ? 192 : 360, 150, (u, v) => { const r = 0.66 * (1 - v) + 0.0001, t = u * 2 * PI; let y; if (r > 0.4) { const k = (r - 0.4) / 0.26; y = -0.27 - 0.055 * sin(k * PI) - 0.0065 * sin(k * PI) * sin(48 * t + k * 5.2); } else if (r > 0.36) y = -0.27; else y = -0.27 - 0.13 * (1 - pow(r / 0.36, 2)) - 0.0022 * cos(r * 210) * min(1, (0.36 - r) * 12); return [cos(t) * r, y, sin(t) * r]; }, true), M.membrana), { name: 'membrana' }));
  /* guscio anteriore, dentro e fuori */
  pezzo('guscio', me(guscio(0, seg, 110), M.guscio, false), me(guscio(0.055, 96, 70, true), M.fodera, false));
  /* becco: griglia e gommino, inclinati come il canale */
  const incl = (o) => { o.position.copy(BECCO.p); o.rotation.z = BECCO.a; return o; };
  const gr = new THREE.Group(); gr.add(me(new THREE.CircleGeometry(0.3, 64).rotateX(PI / 2).translate(0, -0.005, 0), M.griglia, false), me(tornio([[0.285, 0.02], [0.285, -0.03, 0.01], [0.345, -0.03, 0.014], [0.345, 0.02, 0.01], [0.285, 0.02]], 96), M.acciaio)); pezzo('griglia', incl(gr));
  const go = new THREE.Group(); go.add(me(new THREE.LatheGeometry(gomma(), seg), M.gomma)); pezzo('gommino', incl(go));
  return { g, P };
}

/* custodia: un sasso liscio con due pozzetti, il coperchio gira sulla cerniera dietro */
export function creaCustodia(M, tel) {
  const g = new THREE.Group(), nu = tel ? 128 : 224, A = 2.62, B = 1.5, me = (geo, m, o = true) => { const x = new THREE.Mesh(geo, m); x.castShadow = o; x.receiveShadow = true; return x; };
  const se = (t, a, b, e = 2.55) => { const c = cos(t), s = sin(t); return [a * sign(c) * pow(abs(c), 2 / e), b * sign(s) * pow(abs(s), 2 / e)]; };
  const loft = (p, rov) => { const q = raccorda(p); return maglia(nu, q.length - 1, (u, v) => { const k = q[Math.round(v * (q.length - 1))], [x, z] = se(u * 2 * PI, A * k.x, B * k.x); return k.x <= 0 ? [0, k.y, 0] : [x, k.y, z]; }, rov); };
  /* profili: 1 = bordo pieno, sotto 1 rientra della stessa misura su tutti i lati */
  const base = new THREE.Group(), co = new THREE.Group();
  base.add(me(loft([[0, -2.2], [0.02, -2.2], [0.5, -2.18, 0.9], [0.985, -1.6, 0.8], [1.02, -0.7, 2], [1, -0.05, 0.03], [0.965, -0.02]], true), M.guscio));
  const s = new THREE.Shape(); for (let i = 0; i <= 160; i++) { const [x, z] = se(i / 160 * 2 * PI, A - 0.06, B - 0.06); i ? s.lineTo(x, z) : s.moveTo(x, z); } for (const x of [-1.2, 1.2]) { const h = new THREE.Path(); h.absarc(x, 0, 1.12, 0, 2 * PI, true); s.holes.push(h); }
  const pi = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4, curveSegments: 72 }); pi.rotateX(PI / 2); pi.translate(0, -0.03, 0); base.add(me(pi, M.interno));
  for (const x of [-1.2, 1.2]) { const w = me(tornio([[1.12, -0.05], [1.1, -0.2, 0.05], [1.07, -1.1, 0.4], [0.75, -1.6, 0.3], [0, -1.7]], 96), M.pozzo); w.position.x = x; w.scale.set(1, 1, 1); base.add(w); }
  const led = me(new THREE.CapsuleGeometry(0.022, 0.16, 6, 14), M.led, false); led.rotation.z = PI / 2; led.position.set(0, -0.42, B + 0.014); base.add(led);
  co.add(me(loft([[0.965, 0.0], [1, 0.03, 0.03], [1, 0.42, 0.55], [0.5, 0.86, 0.9], [0.02, 0.9], [0, 0.9]], true), M.guscio), me(loft([[0.965, 0.0], [0.93, 0.02, 0.02], [0.92, 0.38, 0.5], [0.45, 0.78, 0.8], [0.02, 0.81], [0, 0.81]]), M.pozzo));
  const cer = new THREE.Group(); cer.position.set(0, 0.0, -B + 0.02); co.position.z = B - 0.02; cer.add(co); const per = me(new THREE.CylinderGeometry(0.07, 0.07, 1.5, 24), M.acciaio); per.rotation.z = PI / 2; cer.add(per); g.add(base, cer);
  return { g, base, cerniera: cer };
}
export { piste, fori };
