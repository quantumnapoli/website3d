// Molle: fisica dei corpi molli. Ogni caramella è una gabbia 3x3x3 di punti che cerca di tornare alla
// sua forma (shape matching): la mesh segue la gabbia nello shader, quindi sulla CPU girano solo 27 punti a testa.
const N = 27, DT = 1 / 120;

export const basis = (u) => [(1 - u) * (1 - 2 * u), 4 * u * (1 - u), u * (2 * u - 1)];

export class Soft {
  constructor(shape, { scale = 1, hz = 4.4, damp = .016, friction = .35 } = {}) {
    this.scale = scale; this.damp = damp; this.friction = friction;
    this.k = (2 * Math.PI * hz * DT) ** 2;
    this.half = shape.box.map((b) => b * scale);
    this.q = new Float32Array(N * 3); this.x = new Float32Array(N * 3); this.p = new Float32Array(N * 3); this.v = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) for (let a = 0; a < 3; a++) this.q[i * 3 + a] = (Math.floor(i / 3 ** a) % 3 - 1) * this.half[a];
    this.balls = shape.balls.map(([x, y, z, r]) => {
      const b = [x, y, z].map((c, a) => basis((c * scale / this.half[a] + 1) / 2));
      const w = new Float32Array(N), m = new Float32Array(N); let s = 0;
      // m: la spinta si scarica in parte su tutto il corpo, altrimenti il peso piega la mesh su se stessa
      for (let i = 0; i < N; i++) { w[i] = b[0][i % 3] * b[1][Math.floor(i / 3) % 3] * b[2][Math.floor(i / 9)]; m[i] = w[i] * .62 + .38 / N * 1.6; s += w[i] * m[i]; }
      return { w, m, s, r: r * scale, c: [0, 0, 0] };
    });
    this.reach = Math.max(...shape.balls.map(([x, y, z, r]) => Math.hypot(x, y, z) + r)) * scale;
    this.quat = [0, 0, 0, 1]; this.c = [0, 0, 0]; this.active = false; this.exit = 0; this.home = null; this.align = null; this.squash = 1; this.hits = 0;
  }
  place([x, y, z], quat = [0, 0, 0, 1], vel = [0, 0, 0]) {
    this.quat = [...quat]; const r = rotation(this.quat);
    for (let i = 0; i < N * 3; i += 3) {
      const u = this.q[i], v = this.q[i + 1], w = this.q[i + 2];
      this.x[i] = x + r[0] * u + r[1] * v + r[2] * w; this.x[i + 1] = y + r[3] * u + r[4] * v + r[5] * w; this.x[i + 2] = z + r[6] * u + r[7] * v + r[8] * w;
      for (let a = 0; a < 3; a++) this.v[i + a] = vel[a];
    }
    this.active = true; this.exit = 0; this.hits = 0; this.centre();
  }
  centre() { const c = this.c; c[0] = c[1] = c[2] = 0; for (let i = 0; i < N * 3; i++) c[i % 3] += this.x[i] / N; return c; }
  kick(vx, vy, vz, spin = 0) {
    for (let i = 0; i < N; i++) {
      const dx = this.x[i * 3] - this.c[0], dy = this.x[i * 3 + 1] - this.c[1];
      this.v[i * 3] += vx - dy * spin; this.v[i * 3 + 1] += vy + dx * spin; this.v[i * 3 + 2] += vz;
    }
  }
  // spinta locale: deforma solo intorno al punto toccato
  poke(at, dir, force = 5, radius = .8) {
    for (let i = 0; i < N; i++) {
      const d = Math.hypot(this.x[i * 3] - at[0], this.x[i * 3 + 1] - at[1], this.x[i * 3 + 2] - at[2]);
      const f = force * Math.exp(-((d / radius) ** 2));
      for (let a = 0; a < 3; a++) this.v[i * 3 + a] += dir[a] * f;
    }
  }
  ballCentre(b, src = this.x) { const c = b.c; c[0] = c[1] = c[2] = 0; for (let i = 0; i < N; i++) { const w = b.w[i]; c[0] += w * src[i * 3]; c[1] += w * src[i * 3 + 1]; c[2] += w * src[i * 3 + 2]; } return c; }
  push(b, dx, dy, dz) { const x = this.x, s = 1 / b.s; for (let i = 0; i < N; i++) { const w = b.m[i] * s; x[i * 3] += w * dx; x[i * 3 + 1] += w * dy; x[i * 3 + 2] += w * dz; } }
  match() {
    const { x, q, quat } = this, c = this.centre();
    let a00 = 0, a01 = 0, a02 = 0, a10 = 0, a11 = 0, a12 = 0, a20 = 0, a21 = 0, a22 = 0;
    for (let i = 0; i < N * 3; i += 3) {
      const X = x[i] - c[0], Y = x[i + 1] - c[1], Z = x[i + 2] - c[2], u = q[i], v = q[i + 1], w = q[i + 2];
      a00 += X * u; a01 += X * v; a02 += X * w; a10 += Y * u; a11 += Y * v; a12 += Y * w; a20 += Z * u; a21 += Z * v; a22 += Z * w;
    }
    // la gabbia è simmetrica: Aqq è diagonale (18 * semilato²)
    const [hx, hy, hz] = this.half, ix = 1 / (18 * hx * hx), iy = 1 / (18 * hy * hy), iz = 1 / (18 * hz * hz);
    a00 *= ix; a10 *= ix; a20 *= ix; a01 *= iy; a11 *= iy; a21 *= iy; a02 *= iz; a12 *= iz; a22 *= iz;
    let r;
    for (let it = 0; it < 3; it++) { // rotazione migliore, a partire da quella del passo prima
      r = rotation(quat);
      const ox = r[3] * a20 - r[6] * a10 + r[4] * a21 - r[7] * a11 + r[5] * a22 - r[8] * a12;
      const oy = r[6] * a00 - r[0] * a20 + r[7] * a01 - r[1] * a21 + r[8] * a02 - r[2] * a22;
      const oz = r[0] * a10 - r[3] * a00 + r[1] * a11 - r[4] * a01 + r[2] * a12 - r[5] * a02;
      const dn = 1 / (Math.abs(r[0] * a00 + r[3] * a10 + r[6] * a20 + r[1] * a01 + r[4] * a11 + r[7] * a21 + r[2] * a02 + r[5] * a12 + r[8] * a22) + 1e-6);
      const wx = ox * dn, wy = oy * dn, wz = oz * dn, l = Math.hypot(wx, wy, wz);
      if (l < 1e-7) break;
      const s = Math.sin(l / 2) / l, cw = Math.cos(l / 2), X = wx * s, Y = wy * s, Z = wz * s, [qx, qy, qz, qw] = quat;
      quat[0] = cw * qx + X * qw + Y * qz - Z * qy; quat[1] = cw * qy - X * qz + Y * qw + Z * qx; quat[2] = cw * qz + X * qy - Y * qx + Z * qw; quat[3] = cw * qw - X * qx - Y * qy - Z * qz;
      const nl = 1 / Math.hypot(...quat); for (let a = 0; a < 4; a++) quat[a] *= nl;
    }
    let Q = quat;
    if (this.align) { // posa preferita: una molla che riporta la caramella in quel verso
      const [t, f] = this.align, sg = quat[0] * t[0] + quat[1] * t[1] + quat[2] * t[2] + quat[3] * t[3] < 0 ? -1 : 1;
      Q = quat.map((v, a) => v + (t[a] * sg - v) * f); const nl = 1 / Math.hypot(...Q); Q = Q.map((v) => v * nl);
    }
    r = rotation(Q);
    // parte lineare a volume costante: se si schiaccia, si allarga
    const det = a00 * (a11 * a22 - a12 * a21) - a01 * (a10 * a22 - a12 * a20) + a02 * (a10 * a21 - a11 * a20);
    const n = 1 / Math.cbrt(Math.max(.15, det)), B = .55, R = 1 - B, k = this.k;
    const sy = this.squash, sx = 1 / Math.sqrt(sy); // si siede: più basso e più largo
    const g0 = (R * r[0] + B * n * a00) * sx, g1 = R * r[1] * sy + B * n * a01 * Math.sqrt(sy), g2 = (R * r[2] + B * n * a02) * sx;
    const g3 = (R * r[3] + B * n * a10) * sx, g4 = R * r[4] * sy + B * n * a11 * Math.sqrt(sy), g5 = (R * r[5] + B * n * a12) * sx;
    const g6 = (R * r[6] + B * n * a20) * sx, g7 = R * r[7] * sy + B * n * a21 * Math.sqrt(sy), g8 = (R * r[8] + B * n * a22) * sx;
    for (let i = 0; i < N * 3; i += 3) {
      const u = q[i], v = q[i + 1], w = q[i + 2];
      x[i] += (g0 * u + g1 * v + g2 * w + c[0] - x[i]) * k; x[i + 1] += (g3 * u + g4 * v + g5 * w + c[1] - x[i + 1]) * k; x[i + 2] += (g6 * u + g7 * v + g8 * w + c[2] - x[i + 2]) * k;
    }
  }
}
function rotation([x, y, z, w]) {
  return [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
}

// mondo: gravità, tovaglia, pressa, bordi della scatola, urti tra caramelle, mano dell'utente
export class World {
  constructor() { this.bodies = []; this.g = [0, -15, 0]; this.press = 99; this.wall = 0; this.wallH = 1; this.hold = null; this.acc = 0; this.shake = 0; this.pile = null; }
  step(dt) {
    this.acc = Math.min(this.acc + dt, .25); // se il video rallenta, la fisica resta in tempo reale
    while (this.acc >= DT) { this.acc -= DT; this.sub(); }
  }
  sub() {
    const B = this.bodies.filter((b) => b.active), [gx, gy, gz] = this.g;
    for (const b of B) {
      const { x, p, v } = b, dm = 1 - b.damp * .25;
      // i punti vicini si trascinano: toglie il tremolio, lascia l'onda lunga
      let mx = 0, my = 0, mz = 0; for (let i = 0; i < N * 3; i += 3) { mx += v[i]; my += v[i + 1]; mz += v[i + 2]; } mx /= N; my /= N; mz /= N;
      let tx = 0, tz = 0; if (b.home) { tx = (b.home[0] - b.c[0]) * b.home[2]; tz = (b.home[1] - b.c[2]) * b.home[2]; }
      for (let i = 0; i < N * 3; i += 3) {
        v[i] = (mx + (v[i] - mx) * (1 - b.damp)) * dm + (gx + tx) * DT; v[i + 1] = (my + (v[i + 1] - my) * (1 - b.damp)) * dm + gy * DT; v[i + 2] = (mz + (v[i + 2] - mz) * (1 - b.damp)) * dm + (gz + tz) * DT;
        for (let a = 0; a < 3; a++) { p[i + a] = x[i + a]; x[i + a] += v[i + a] * DT; }
      }
      b.match();
    }
    if (this.pile) { // torre: ognuna resta sopra quella di prima, più vicina se la pressa scende
      const tot = this.pile.reduce((a, [, g]) => a + g, .6), f = Math.min(1, this.press / tot);
      for (let i = 1; i < this.pile.length; i++) {
        const [a] = this.pile[i - 1], [b, g] = this.pile[i], d = (g * f - (b.c[1] - a.c[1])) * .12;
        if (d > 0) for (let n = 1; n < N * 3; n += 3) { b.x[n] += d; a.x[n] -= d * .4; }
      }
    }
    if (this.hold) {
      const { body, ball, at } = this.hold, c = body.ballCentre(ball), f = .16;
      body.push(ball, (at[0] - c[0]) * f, (at[1] - c[1]) * f, (at[2] - c[2]) * f);
    }
    for (const b of B) for (const k of b.balls) b.ballCentre(k);
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
      const a = B[i], b = B[j]; if (a.exit || b.exit) continue;
      if (Math.hypot(a.c[0] - b.c[0], a.c[1] - b.c[1], a.c[2] - b.c[2]) > (a.reach + b.reach) * 1.25) continue;
      for (const s of a.balls) for (const t of b.balls) {
        const dx = s.c[0] - t.c[0], dy = s.c[1] - t.c[1], dz = s.c[2] - t.c[2], d = Math.hypot(dx, dy, dz), r = s.r + t.r;
        if (d >= r || d < 1e-5) continue;
        const f = (r - d) / d * .30;
        a.push(s, dx * f, dy * f, dz * f); b.push(t, -dx * f, -dy * f, -dz * f);
      }
    }
    for (const b of B) {
      if (!b.exit) for (const k of b.balls) {
        const c = b.ballCentre(k), pen = k.r * b.squash - c[1];
        if (pen > 0) {
          const nx = c[0], nz = c[2], o = b.ballCentre(k, b.p), mu = b.friction;
          b.push(k, (o[0] - nx) * mu, pen * .7, (o[2] - nz) * mu);
          b.hits = 1;
        }
        const top = c[1] + k.r - this.press; if (top > 0) b.push(k, 0, -top * .5, 0);
        if (this.wall) {
          const W = this.wall - k.r, ex = Math.abs(c[0]) - W, ez = Math.abs(c[2]) - W;
          if (ex > 0) b.push(k, -Math.sign(c[0]) * ex * .6, 0, 0); if (ez > 0) b.push(k, 0, 0, -Math.sign(c[2]) * ez * .6);
        }
      }
      const { x, p, v } = b, m = 26 * DT; // limite di velocità per punto
      for (let i = 0; i < N * 3; i++) { const d = Math.max(-m, Math.min(m, x[i] - p[i])); x[i] = p[i] + d; v[i] = d / DT; }
      if (b.exit) { b.exit += DT; if (b.exit > 1.7) { b.active = false; b.exit = 0; } }
    }
  }
}
