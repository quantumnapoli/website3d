//! Particelle di Two Buttons — Race: fumo, spruzzi, scintille, detriti.
//! Tutto in memoria statica, nessuna allocazione: JavaScript scrive le richieste con `emit`/`burst`, chiama `update`
//! una volta per fotogramma e carica sulla scheda video il blocco `out` così com'è (16 float per particella).
//! Per il disegno con trasparenza le particelle escono già ordinate dalla più lontana alla più vicina (radix sort).

const MAX: usize = 6000;
const STRIDE: usize = 16;

/// 0 fumo e spruzzi, 1 scintille (additive, allungate), 2 detriti che rotolano, 3 gocce, 4 fiamme
#[derive(Clone, Copy)]
struct P {
    x: f32, y: f32, z: f32,
    vx: f32, vy: f32, vz: f32,
    size: f32, grow: f32,
    life: f32, max: f32, alpha: f32,
    r: f32, g: f32, b: f32,
    kind: f32, seed: f32,
}
const ZERO: P = P { x: 0., y: 0., z: 0., vx: 0., vy: 0., vz: 0., size: 0., grow: 0., life: 0., max: 0., alpha: 0., r: 0., g: 0., b: 0., kind: 0., seed: 0. };

// (lo stato iniziale è tutto a zero: così il file .wasm non deve contenere mezzo mega di memoria vuota)
/// auto che spostano l'aria: posizione, velocità
#[derive(Clone, Copy)]
struct Car { x: f32, y: f32, z: f32, vx: f32, vz: f32 }

pub struct World {
    p: [P; MAX],
    n: usize,
    out: [f32; MAX * STRIDE],
    key: [u32; MAX],
    ord: [u16; MAX],
    tmp: [u16; MAX],
    car: [Car; 4],
    seed: u32,
    time: f32,
}

impl World {
    const fn new() -> Self {
        World { p: [ZERO; MAX], n: 0, out: [0.; MAX * STRIDE], key: [0; MAX], ord: [0; MAX], tmp: [0; MAX], car: [Car { x: 0., y: 0., z: 0., vx: 0., vz: 0. }; 4], seed: 0, time: 0. }
    }
    fn rnd(&mut self) -> f32 {
        if self.seed == 0 { self.seed = 0x9E37_79B9; }
        self.seed ^= self.seed << 13; self.seed ^= self.seed >> 17; self.seed ^= self.seed << 5;
        (self.seed >> 8) as f32 / 16_777_216.0
    }
    fn push(&mut self, p: P) {
        if self.n < MAX { self.p[self.n] = p; self.n += 1; }
        else { let i = (self.rnd() * MAX as f32) as usize % MAX; self.p[i] = p; }
    }
    /// `n` particelle dallo stesso punto, sparpagliate in una sfera di velocità `spread`
    #[allow(clippy::too_many_arguments)]
    fn burst(&mut self, n: u32, base: P, spread: f32, up: f32) {
        for _ in 0..n {
            let (a, b, c, d, e) = (self.rnd() - 0.5, self.rnd(), self.rnd() - 0.5, self.rnd(), self.rnd());
            let mut q = base;
            q.vx += a * spread * 2.; q.vz += c * spread * 2.; q.vy += b * up;
            q.max = base.max * (0.6 + 0.8 * d); q.life = q.max;
            q.size *= 0.7 + 0.6 * e; q.seed = d * 6.2831;
            self.push(q);
        }
    }
    fn update(&mut self, dt: f32, cx: f32, cy: f32, cz: f32) -> usize {
        self.time += dt;
        let t = self.time;
        let cars = self.car;
        let mut i = 0;
        while i < self.n {
            let p = &mut self.p[i];
            p.life -= dt;
            if p.life <= 0. { self.n -= 1; self.p[i] = self.p[self.n]; continue; }
            match p.kind as u32 {
                0 | 4 => {
                    // aria: vortici lenti e scia delle auto che trascina il fumo
                    let s = 0.55;
                    let wx = (p.z * s + t * 0.9 + p.seed).sin() + (p.y * 1.3 - t * 0.7).cos() * 0.6;
                    let wz = (p.x * s - t * 0.8 + p.seed * 1.7).sin() + (p.y * 1.1 + t * 0.6).cos() * 0.6;
                    let drag = (-dt * if p.kind > 3. { 1.6 } else { 1.9 }).exp();
                    p.vx = p.vx * drag + wx * dt * 1.5; p.vz = p.vz * drag + wz * dt * 1.5; p.vy *= (-dt * 0.9).exp();
                    for c in &cars {
                        let (dx, dy, dz) = (p.x - c.x, p.y - c.y - 0.6, p.z - c.z);
                        let d2 = dx * dx + dy * dy * 2. + dz * dz;
                        if d2 < 36. {
                            let k = (1. - d2 / 36.) * dt * 3.2;
                            p.vx += (c.vx * 0.42 - p.vx) * k; p.vz += (c.vz * 0.42 - p.vz) * k; p.vy += k * 0.9;
                        }
                    }
                    p.size += p.size * p.grow * dt * (p.life / p.max);
                    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
                    let floor = p.size * 0.28;
                    if p.y < floor { p.y = floor; p.vy = p.vy.abs() * 0.2; }
                }
                k => {
                    // corpi pesanti: gravità e rimbalzo sull'asfalto
                    p.vy -= 9.81 * dt * if k == 1 { 0.9 } else { 1.25 };
                    let a = (-dt * if k == 3 { 0.8 } else { 0.35 }).exp();
                    p.vx *= a; p.vz *= a;
                    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
                    if p.y < 0.03 && p.vy < 0. {
                        p.y = 0.03;
                        if k == 3 { p.life = p.life.min(0.05); }
                        let e = if k == 1 { 0.42 } else { 0.36 };
                        p.vy = -p.vy * e; p.vx *= 0.72; p.vz *= 0.72;
                    }
                }
            }
            i += 1;
        }
        self.sort(cx, cy, cz);
        self.write();
        self.n
    }
    /// due passate da 8 bit sulla distanza quantizzata: dalla più lontana alla più vicina
    fn sort(&mut self, cx: f32, cy: f32, cz: f32) {
        let n = self.n;
        for i in 0..n {
            let p = &self.p[i];
            let d = ((p.x - cx).powi(2) + (p.y - cy).powi(2) + (p.z - cz).powi(2)).sqrt();
            self.key[i] = 65535 - (d * 128.).min(65535.) as u32;
            self.ord[i] = i as u16;
        }
        for shift in [0u32, 8] {
            let mut count = [0usize; 257];
            for i in 0..n { count[((self.key[i] >> shift) & 255) as usize + 1] += 1; }
            for i in 0..256 { count[i + 1] += count[i]; }
            for i in 0..n { let o = self.ord[i]; let c = &mut count[((self.key[o as usize] >> shift) & 255) as usize]; self.tmp[*c] = o; *c += 1; }
            self.ord[..n].copy_from_slice(&self.tmp[..n]);
        }
    }
    fn write(&mut self) {
        for i in 0..self.n {
            let p = &self.p[self.ord[i] as usize];
            let k = p.life / p.max;
            // entra in fretta, svanisce piano
            let a = if p.kind < 0.5 || p.kind > 3.5 { p.alpha * ((1. - k) * 7.).min(1.) * k * k.sqrt() } else { p.alpha * (k * 3.).min(1.) };
            let o = &mut self.out[i * STRIDE..(i + 1) * STRIDE];
            o.copy_from_slice(&[p.x, p.y, p.z, p.size, p.r, p.g, p.b, a, p.vx, p.vy, p.vz, p.kind, p.seed, k, 0., 0.]);
        }
    }
}

static mut W: World = World::new();
#[allow(static_mut_refs)]
fn w() -> &'static mut World { unsafe { &mut W } }

#[no_mangle]
#[allow(clippy::too_many_arguments)]
pub extern "C" fn emit(kind: f32, x: f32, y: f32, z: f32, vx: f32, vy: f32, vz: f32, size: f32, grow: f32, life: f32, alpha: f32, r: f32, g: f32, b: f32) {
    let s = w().rnd() * 6.2831;
    w().push(P { x, y, z, vx, vy, vz, size, grow, life, max: life, alpha, r, g, b, kind, seed: s });
}
#[no_mangle]
#[allow(clippy::too_many_arguments)]
pub extern "C" fn burst(n: u32, kind: f32, x: f32, y: f32, z: f32, vx: f32, vy: f32, vz: f32, size: f32, grow: f32, life: f32, alpha: f32, r: f32, g: f32, b: f32, spread: f32, up: f32) {
    w().burst(n, P { x, y, z, vx, vy, vz, size, grow, life, max: life, alpha, r, g, b, kind, seed: 0. }, spread, up);
}
#[no_mangle]
pub extern "C" fn car(i: u32, x: f32, y: f32, z: f32, vx: f32, vz: f32) { if i < 4 { w().car[i as usize] = Car { x, y, z, vx, vz }; } }
#[no_mangle]
pub extern "C" fn update(dt: f32, cx: f32, cy: f32, cz: f32) -> u32 { w().update(dt, cx, cy, cz) as u32 }
/// svuota tutto e allontana le auto
#[no_mangle]
pub extern "C" fn clear() { w().n = 0; for c in w().car.iter_mut() { c.x = 1e6; } }
#[no_mangle]
pub extern "C" fn out() -> *const f32 { w().out.as_ptr() }
#[no_mangle]
pub extern "C" fn capacity() -> u32 { MAX as u32 }

#[cfg(test)]
mod tests {
    use super::*;
    fn world() -> Box<World> {
        // direttamente nell'heap: sullo stack dei test il blocco non ci sta
        unsafe { let l = std::alloc::Layout::new::<World>(); let p = std::alloc::alloc_zeroed(l) as *mut World; (*p).seed = 7; for c in (*p).car.iter_mut() { c.x = 1e6; } Box::from_raw(p) }
    }
    fn at(x: f32, kind: f32, life: f32) -> P { P { x, y: 1., size: 0.3, life, max: life, alpha: 1., kind, ..ZERO } }
    #[test]
    fn sorted_far_to_near() {
        let mut w = world();
        for i in 0..500 { let x = ((i * 137) % 500) as f32 * 0.5; w.push(at(x, 0., 5.)); }
        let n = w.update(0.001, 0., 1., 0.);
        assert_eq!(n, 500);
        for i in 1..n { assert!(w.out[(i - 1) * STRIDE] >= w.out[i * STRIDE] - 0.02); }
    }
    #[test]
    fn particles_die_and_pool_never_overflows() {
        let mut w = world();
        for _ in 0..MAX + 900 { w.push(at(3., 1., 0.5)); }
        assert_eq!(w.n, MAX);
        for _ in 0..70 { w.update(1. / 60., 0., 0., 0.); }
        assert_eq!(w.n, 0);
    }
    #[test]
    fn sparks_stay_above_the_road() {
        let mut w = world();
        w.burst(300, at(0., 1., 3.), 8., 5.);
        for _ in 0..120 { let n = w.update(1. / 60., 0., 0., 0.); for i in 0..n { assert!(w.out[i * STRIDE + 1] >= 0.0 && w.out[i * STRIDE].is_finite()); } }
    }
}
