// Movimento della ripresa: traiettoria, spinta, carve, postura del rider (IK) e camera a seguire.
// Tutto è funzione pura del tempo: stesso t = stesso fotogramma, in tempo reale come nel render offline.
import { Vector3 as V3, Quaternion as Q, Matrix4 as M4, Euler } from 'three';

export const DUR = 16, H = 1 / 240, N = Math.round((DUR + 1) / H);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };
export const noise = (x, s = 0) => { const i = Math.floor(x), f = x - i, u = f * f * f * (f * (f * 6 - 15) + 10); return mix(hash(i, s), hash(i + 1, s), u); };
const fbm = (x, s) => noise(x, s) * .6 + noise(x * 2.13 + 5, s + 1) * .3 + noise(x * 4.4 + 9, s + 2) * .15;
/** Curva di Hermite monotona fra chiavi [t, valore] */
const curve = (keys) => { const n = keys.length, T = keys.map(k => k[0]), P = keys.map(k => k[1]), d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((P[i + 1] - P[i]) / (T[i + 1] - T[i])); for (let i = 0; i < n; i++) m.push(i === 0 ? 0 : i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return (t) => { if (t <= T[0]) return P[0]; if (t >= T[n - 1]) return P[n - 1]; let i = 0; while (t > T[i + 1]) i++; const h = T[i + 1] - T[i], u = (t - T[i]) / h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * P[i] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * P[i + 1] + (u3 - u2) * h * m[i + 1]; }; };

/** Tratti dissestati: qui la camera vibra di più (e lo shader mette più crepe e ghiaia). y in metri lungo la discesa */
export const ROUGH = [[17, 27], [50, 60], [90, 101]];
export const roughAt = (y) => ROUGH.reduce((a, [p, q]) => Math.max(a, ss(p - 2.5, p + 1, y) * (1 - ss(q - 1, q + 2.5, y))), 0);

export class Path {
  constructor(profile) {
    const { y: py, z: pz } = profile, y0 = py[0], dy = (py[py.length - 1] - y0) / (pz.length - 1); this.zr = (y) => { const f = (y - y0) / dy, i = clamp(Math.floor(f), 1, pz.length - 3), u = f - i, a = pz[i - 1], b = pz[i], c = pz[i + 1], d = pz[i + 2]; return b + .5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a))); };
    this.slope = (y) => (this.zr(y + .4) - this.zr(y - .4)) / .8;
    const vel = (t) => 3.15 + 1.75 * ss(.60, 1.02, t) + (t > 1 ? 4.9 * (1 - Math.exp(-(t - 1) / 7.0)) : 0) - .10 * ss(.0, .6, t) * (1 - ss(.6, .8, t));
    const F = this.F = { y: new Float64Array(N + 1), v: new Float64Array(N + 1), x: new Float64Array(N + 1), ax: new Float64Array(N + 1) };
    const xf = (t) => .38 + ss(2.6, 5.0, t) * (.98 * Math.sin((t - 3.0) * 2 * Math.PI / 4.7) + .10 * Math.sin(t * .83)) + .035 * Math.sin(t * 2.1 + .4);
    let y = 0; for (let i = 0; i <= N; i++) { const t = i * H; F.y[i] = y; F.v[i] = vel(t); F.x[i] = xf(t); y += (vel(t) + vel(t + H)) / 2 * H; }
    for (let i = 0; i <= N; i++) { const t = i * H, e = .02; F.ax[i] = (xf(t + e) - 2 * xf(t) + xf(t - e)) / (e * e); }
    this.camera();
  }
  g(a, t) { const f = clamp(t / H, 0, N - 1), i = Math.floor(f); return mix(a[i], a[i + 1], f - i); }
  /** superficie della carreggiata (senza gli avvallamenti fini, compensati nello shader con l'ombra di contatto) */
  road(x, y) { const low = .012 * Math.sin(y * .43 + 1.2 * Math.sin(x * .5)) + .010 * Math.sin(y * .91 + x * .8 + 2) + .006 * Math.sin(y * 2.3 - x * 1.7) - .012 * Math.exp(-(((Math.abs(x) - 1.05) / .32) ** 2)); return this.zr(y) + .055 * (1 - (x / 4) ** 2) + low; }
  rider(t) { const F = this.F, y = this.g(F.y, t), x = this.g(F.x, t), v = this.g(F.v, t), ax = this.g(F.ax, t), vx = (this.g(F.x, t + .01) - this.g(F.x, Math.max(0, t - .01))) / (t < .01 ? .01 + t : .02); return { x, y, v, ax, vx, z: this.road(x, y), head: Math.atan2(vx, v), lean: Math.atan(ax / 9.81), slope: this.slope(y), rough: roughAt(y) }; }
  camera() { // inseguimento con molle smorzate: ritardo naturale di chi segue sullo skate dietro di lui
    const C = this.C = { x: new Float64Array(N + 1), y: new Float64Array(N + 1), yaw: new Float64Array(N + 1), roll: new Float64Array(N + 1), z: new Float64Array(N + 1) }; let r = this.rider(0), x = r.x - .30, vx = 0, d = 4.55, vd = 0, yaw = .045, wy = 0, ro = 0, wr = 0, z = null, vz = 0;
    for (let i = 0; i <= N; i++) {
      const t = Math.min(i * H, DUR + .9); r = this.rider(t); const tx = mix(.10, r.x, .72) + .18 * fbm(t * .35, 50) - .10, td = 4.50 + .18 * fbm(t * .4, 60) - .25 * ss(9, 13, t) + .28 * ss(.7, 1.1, t) * (1 - ss(1.2, 2.6, t));
      vx += ((tx - x) * 9 - vx * 5.4) * H; x += vx * H; vd += ((td - d) * 10 - vd * 5.8) * H; d += vd * H; const cy = r.y - d;
      const ty = Math.atan2(r.x + .10 - x, d + 7.5) * .92; wy += ((ty - yaw) * 26 - wy * 9.5) * H; yaw += wy * H; const tr = r.lean * .30; wr += ((tr - ro) * 22 - wr * 8.6) * H; ro += wr * H;
      const tz = this.zr(cy) + .055; if (z === null) z = tz; vz += ((tz - z) * 160 - vz * 24 ) * H; z += vz * H + this.slope(cy) * r.v * H * .0; C.x[i] = x; C.y[i] = cy; C.yaw[i] = yaw; C.roll[i] = ro; C.z[i] = tz;
    }
  }
  /** Camera in coordinate three (y su, -z avanti) */
  cam(t) {
    const C = this.C, r = this.rider(t), x = this.g(C.x, t), y = this.g(C.y, t), rg = roughAt(y), k = (.30 + .95 * rg) * mix(.55, 1.1, clamp((r.v - 3) / 6)) * (this.mosso ? this.mosso(t) : 1), a = C.fa ? this.g(C.fa, t) : t * (5.5 + r.v * .35), b = C.fb ? this.g(C.fb, t) : t * (11 + r.v * .8);
    const px = x + k * (.0075 * noise(a, 1) + .0028 * noise(b, 2)), pz = this.g(C.z, t) + 1.78 + .07 * noise(t * .5, 8) - .12 * ss(8, 13, t) + k * (.0095 * noise(a * 1.1, 3) + .0042 * noise(b * 1.13, 4)); const pit = -.168 + .010 * noise(t * .45, 9) + k * (.0034 * noise(a * .9, 5) + .0012 * noise(b, 6)) + (C.lp ? this.g(C.lp, t) : 0), yaw = this.g(C.yaw, t) + k * (.0026 * noise(a * .85, 7) + .0009 * noise(b * 1.2, 10)), roll = this.g(C.roll, t) + .006 * noise(t * .6, 11) + k * (.0042 * noise(a * .8, 12) + .0012 * noise(b * .9, 13));
    return { pos: new V3(px, pz, -y), quat: new Q().setFromEuler(new Euler(pit, -yaw, -roll, 'YXZ')) };
  }
}

// ---------- rider: rotazioni assolute per osso rispetto alla posa di riferimento (rivolto a +Z)
const X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1);
const ax = (v, a) => new Q().setFromAxisAngle(v, a), rad = (d) => d * Math.PI / 180;
const basis = (d, n) => { const x = d.clone().normalize(), y = n.clone().addScaledVector(x, -n.dot(x)).normalize(), z = x.clone().cross(y); return new M4().makeBasis(x, y, z); };
export class Rider {
  constructor(skel) { this.names = skel.map(b => b.name); this.b = {}; skel.forEach(b => { this.b[b.name] = { name: b.name, parent: b.parent, o: new V3(...b.pos), p: new V3(), D: new Q() }; }); this.order = this.names; }
  put(name, D) { const b = this.b[name]; b.D.copy(D); if (b.parent) { const q = this.b[b.parent]; b.p.copy(b.o).sub(q.o).applyQuaternion(q.D).add(q.p); } return b; }
  ik(a, b, c, target, pole, pole0) {
    const A = this.b[a], B = this.b[b], C = this.b[c], Pa = this.b[A.parent]; A.p.copy(A.o).sub(Pa.o).applyQuaternion(Pa.D).add(Pa.p); const l1 = A.o.distanceTo(B.o), l2 = B.o.distanceTo(C.o), t = target.clone().sub(A.p), L = t.length(), mx = (l1 + l2) * .9985, d = L > mx * .97 ? mx * (.97 + .03 * (1 - Math.exp(-(L - mx * .97) / (mx * .03)))) : L; t.normalize();
    const p = pole.clone().addScaledVector(t, -pole.dot(t)).normalize(), ca = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), k = A.p.clone().addScaledVector(t, l1 * ca).addScaledVector(p, l1 * Math.sqrt(Math.max(0, 1 - ca * ca))), e = A.p.clone().addScaledVector(t, d);
    const set = (bone, d0, d1) => { const n0 = d0.clone().cross(pole0), n1 = d1.clone().cross(p); bone.D.setFromRotationMatrix(basis(d1, n1).multiply(basis(d0, n0).transpose())); };
    set(A, B.o.clone().sub(A.o), k.clone().sub(A.p)); B.p.copy(k); set(B, C.o.clone().sub(B.o), e.clone().sub(k)); C.p.copy(e); return e;
  }
  /** Posa al tempo t nel riferimento della tavola (-Z avanti, +X destra, y=0 a terra). Ritorna l'inclinazione della tavola */
  pose(t, path) {
    // st: gesti decisi da chi guida (js/guida.js); q: orologio della spinta, che nella ripresa coincide col tempo
    const st = path.stile ? path.stile(t) : null, q = st ? Math.max(0, st.tf) : t, film = st ? 0 : 1, raccolto = st ? st.raccolto : 0;
    const r = path.rider(t), b = this.b, br = (f, s) => noise(t * f, s), lean = r.lean, crouch = st ? st.crouch : ss(1.45, 2.9, t), push = st ? st.push : 1 - ss(1.15, 1.85, t), carve = lean / .19, k = r.rough;
    const jolt = (.004 + .010 * k) * noise(t * 9, 21) * clamp(r.v / 7), low = .02 * Math.sin(t * .9) + .035 * Math.abs(carve) + film * .03 * ss(9.6, 10.6, t) * (1 - ss(12.6, 14, t));
    // assetto tavola: rolla dentro la curva; il corpo si inclina di più
    const roll = clamp(lean * .75, -.16, .16) + .006 * noise(t * 7, 22) * (1 + 2 * k), deck = .118;
    const hipY = mix(.93, .605, crouch) - low * crouch - .055 * ss(.45, .72, q) * (1 - ss(.85, 1.25, q)) - .085 * raccolto + jolt * .6 + .012 * br(1.1, 23), hx = -.02 + mix(.02, .135, crouch) + Math.sin(lean) * .42 + .012 * br(.9, 24), hz = mix(-.10, .03, crouch) + .022 * br(.7, 25);
    const open = mix(66, 24, crouch) + 5 * br(.5, 26), chest = mix(80, 58, crouch) + 6 * br(.45, 27) - 9 * carve, bend = mix(20, 34, crouch) + 3 * br(.8, 28) + 4 * Math.abs(carve) + 15 * raccolto, side = -lean * .55;
    const yaw = (o) => ax(Y, rad(-90 - o)), tilt = ax(Z, side);
    const hips = b.Hips; hips.p.set(hx, deck + hipY, hz); hips.D.copy(tilt).multiply(yaw(open)).multiply(ax(X, rad(bend * .62))).multiply(ax(Z, rad(2.5 * br(.8, 29) - 4 * crouch)));
    const sp = (f, o) => tilt.clone().multiply(yaw(o)).multiply(ax(X, rad(bend * f + 16 * crouch * (f - .62)))).multiply(ax(Z, rad((3 * br(.7, 30) + 5 * carve) * (f - .6))));
    this.put('Spine02', sp(.95, mix(open, chest, .35))); this.put('Spine01', sp(1.25, mix(open, chest, .7))); this.put('Spine', sp(1.42, chest));
    const lookY = 172 + 7 * br(.33, 31) - 14 * carve * .35 - film * 26 * ss(3.6, 4.1, t) * (1 - ss(4.8, 5.4, t)) * .9 + (st ? st.sguardo : 0), lookP = 7 + 4 * br(.4, 32) + film * 5 * ss(9.4, 10.2, t) * (1 - ss(11.4, 12.2, t)), hd = (f) => ax(Y, rad(-mix(90 + chest, lookY, f))).multiply(ax(X, rad(mix(bend * 1.2, lookP, f)))).multiply(ax(Z, side * .3));
    this.put('neck', hd(.45)); this.put('Head', hd(1)); this.put('head_end', hd(1)); this.put('headfront', hd(1));
    // spalle e braccia: davanti (destra) protesa, dietro (sinistra) larga per bilanciare
    const sw = push * Math.sin(clamp((q - .05) / 1.2) * Math.PI * 2), S = b.Spine.D; this.put('LeftShoulder', S.clone().multiply(ax(Z, rad(5 + 4 * crouch)))); this.put('RightShoulder', S.clone().multiply(ax(Z, rad(-5 - 4 * crouch))));
    const rel = (x, y, z) => new V3(x, y, z).applyQuaternion(ax(Y, rad(-90 - chest))).add(b.Spine.p), w = crouch, up = .05 * Math.abs(carve);
    let RH = rel(mix(-.36, -.60, w) - .03 * br(.8, 33) - .05 * carve, mix(-.44, -.30, w) + up + .05 * br(.75, 34) + .05 * carve + .5 * jolt, mix(.10 + .30 * sw, .24, w) + .05 * br(.6, 35));
    let LH = rel(mix(.36, .60, w) + .04 * br(.7, 36) - .05 * carve, mix(-.46, -.25, w) + up + .06 * br(.65, 37) - .06 * carve + .5 * jolt, mix(.08 - .30 * sw, .05, w) + .06 * br(.55, 38));
    if (raccolto) { RH.lerp(rel(-.24, -.40, .30), raccolto * .8); LH.lerp(rel(.26, -.36, -.16), raccolto * .8); }
    const chestQ = ax(Y, rad(-90 - chest)), pl = (x, y, z) => new V3(x, y, z).applyQuaternion(chestQ); this.b.LeftArm.p.set(0, 0, 0);
    this.ik('LeftArm', 'LeftForeArm', 'LeftHand', LH, pl(.30, -.45, -.80), new V3(0, 0, -1)); this.ik('RightArm', 'RightForeArm', 'RightHand', RH, pl(-.35, -.55, -.70), new V3(0, 0, -1));
    for (const s of ['Left', 'Right']) { const f = b[s + 'ForeArm'].D.clone().multiply(ax(X, rad(-10 + 6 * br(.9, s === 'Left' ? 39 : 40)))).multiply(ax(Z, rad(s === 'Left' ? 8 : -8))); b[s + 'Hand'].D.copy(f); this.put(s + 'Hand_End', f); }
    // piedi: il destro (avanti) resta incollato alla tavola e ruota; il sinistro spinge una volta e torna
    const rl = ax(Z, -roll), onDeck = (x, z, o) => new V3(x, deck + .012, z).applyQuaternion(rl), Ry = (o, bind) => rl.clone().multiply(ax(Y, rad(-90 - o - bind)));
    const footR = { pos: onDeck(-.012, mix(-.235, -.300, crouch)), o: mix(66, 27, st ? clamp(crouch) : ss(1.5, 2.4, t)) }, tc = .62, te = st ? st.te : .97, T0 = st ? st.t0 : 0, F = path.F, corsa = F.s || F.y, y0 = path.g(corsa, T0 + tc), dz = (u) => -.40 + (path.g(corsa, T0 + u) - y0); let L, Lo, Lp = 0, air = 0;
    const gx = -.235, end = dz(te); if (q < tc) { const u = q / tc; L = new V3(mix(-.02, gx, ss(0, .62, u)), curve([[0, deck + .012], [.35, .20], [.75, .10], [1, .004]])(u), curve([[0, .20], [.35, .06], [.8, -.36], [1, -.40]])(u)); Lo = mix(30, 84, ss(0, .7, u)); Lp = curve([[0, 0], [.3, 14], [.8, -16], [1, -4]])(u); }
    else if (q < te) { const u = (q - tc) / (te - tc); L = new V3(gx, .004 + .05 * ss(.55, 1, u), dz(q)); Lo = 84; Lp = curve([[0, -4], [.25, 0], [.55, 8], [1, 46]])(u); }
    else { const u = clamp((q - te) / .78); L = new V3(mix(gx, -.018, ss(.35, .92, u)), curve([[0, .054], [.25, .25], [.62, .27], [1, deck + .012]])(u), curve([[0, end], [.18, end + .13], [.62, .44], [1, .265]])(u)); Lo = mix(84, 6, ss(.3, 1, u)); Lp = curve([[0, 46], [.25, 58], [.7, 16], [1, 0]])(u); if (u >= 1) L.copy(onDeck(-.018, .265)); }
    if (st) {
      if (st.passo < 1) { const w = st.passo, P = onDeck(-.018, .265); L = P.lerp(L, w); L.y += .12 * w * (1 - w); Lo = mix(6, Lo, w); Lp *= w; }      // dalla posizione raccolta il piede torna avanti per spingere
      if (st.freno > 0) { const w = st.freno, a = ss(0, .6, w), g = new V3(-.225, .004 + .003 * noise(t * 31, 45), .05 + .02 * noise(t * 7, 46)); L = new V3(mix(L.x, g.x, a), mix(L.y, g.y, ss(.40, 1, w)) + .10 * a * (1 - ss(.45, 1, w)), mix(L.z, g.z, a)); Lo = mix(Lo, 82, a); Lp = mix(Lp, -5, w); }   // freno: suola a terra accanto alla tavola
    }
    // caviglia sopra la suola: la rotazione avviene attorno alla punta quando il tallone si alza
    const foot = (s, P, o, pitch, bind) => { const A = b[s + 'Foot'], Tb = b[s + 'ToeBase'], D = Ry(o, 0).multiply(ax(Y, rad(bind))).multiply(ax(Y, 0)), P2 = ax(Y, rad(-90 - o)).multiply(ax(X, rad(pitch))).multiply(ax(Y, rad(bind))), Df = pitch ? P2 : D; const toe = new V3(Tb.o.x, 0, Tb.o.z), an = A.o.clone().sub(toe).applyQuaternion(Df).add(toe.sub(new V3(A.o.x, 0, A.o.z)).applyQuaternion(ax(Y, rad(-90 - o + bind)))).add(P); return { an, Df }; };
    const fr = foot('Right', footR.pos, footR.o, 0, 11), fl = foot('Left', L, Lo, Lp, -19), kn = (o, i) => new V3(0, .12, 1).applyQuaternion(ax(Y, rad(-90 - o - i)));
    this.ik('RightUpLeg', 'RightLeg', 'RightFoot', fr.an, kn(footR.o, mix(4, 10, crouch)), Z); b.RightFoot.D.copy(fr.Df); this.ik('LeftUpLeg', 'LeftLeg', 'LeftFoot', fl.an, kn(mix(Lo, 20, clamp(crouch)), mix(0, 12, clamp(crouch))), Z); b.LeftFoot.D.copy(fl.Df);
    const bendToe = q > tc && q < te + .1 ? ss(.45, 1, (q - tc) / (te - tc)) * (1 - ss(te, te + .1, q)) : 0; this.put('LeftToeBase', fl.Df.clone().multiply(ax(X, rad(-38 * bendToe)))); this.put('LeftToe_end', b.LeftToeBase.D); this.put('RightToeBase', fr.Df); this.put('RightToe_end', fr.Df);
    return { roll, r };
  }
  /** Matrici di skinning (righe 3x4) scritte in un Float32Array */
  write(out) { const m = new M4(), o = new V3(); this.names.forEach((n, i) => { const b = this.b[n]; m.makeRotationFromQuaternion(b.D); o.copy(b.o).applyQuaternion(b.D).negate().add(b.p); const e = m.elements, k = i * 12; out[k] = e[0]; out[k + 1] = e[4]; out[k + 2] = e[8]; out[k + 3] = o.x; out[k + 4] = e[1]; out[k + 5] = e[5]; out[k + 6] = e[9]; out[k + 7] = o.y; out[k + 8] = e[2]; out[k + 9] = e[6]; out[k + 10] = e[10]; out[k + 11] = o.z; }); return out; }
}
/** Matrice della tavola nel mondo: posizione, pendenza e direzione */
export function boardMatrix(path, r, roll = 0) { const p = new V3(r.x, r.z, -r.y), q = ax(Y, -r.head).multiply(ax(X, Math.atan(r.slope))), m = new M4().compose(p, q, new V3(1, 1, 1)); return roll ? m.multiply(new M4().makeRotationZ(-roll)) : m; }
