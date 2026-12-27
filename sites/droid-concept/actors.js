// Personaggi umanoidi del concept: TROOPER e KORAH, modelli del committente (FBX con scheletro, convertiti in GLB).
// Nessuna animazione registrata: ogni posa è calcolata qui ruotando le ossa. Le rotazioni si scrivono negli assi del
// modello (X di lato, Y in alto, Z avanti o indietro) rispetto alla posa a T, e ogni osso le riceve nel suo sistema
// locale con  q = P0⁻¹ · D · P0 · L0  (P0 rotazione a riposo del genitore, L0 rotazione locale a riposo).
import { THREE } from './_shared/engine/core.js';
import { GLTFLoader } from './_shared/vendor/three-addons/loaders/GLTFLoader.js';

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const qTmp = new THREE.Quaternion(), qGoal = new THREE.Quaternion();
const clamp = (a, b, v) => Math.min(b, Math.max(a, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const ease = (t) => t * t * (3 - 2 * t);

class Rig {
  constructor(root) {
    root.updateMatrixWorld(true);
    this.b = {};
    root.traverse((o) => { if (o.isBone || o.type === 'Bone') this.b[o.name] = o; });
    this.first = true;
    const wq = new THREE.Quaternion();
    for (const k in this.b) {
      const o = this.b[k];
      const p0 = o.parent ? o.parent.getWorldQuaternion(wq).clone() : new THREE.Quaternion();
      o.userData.rig = { L0: o.quaternion.clone(), P0: p0, P0i: p0.clone().invert(), D: new THREE.Quaternion(), on: false };
    }
  }
  // aggiunge una rotazione (assi del modello) all'osso, dopo quelle già date in questo fotogramma
  rot(name, axis, a) {
    const o = this.b[name]; if (!o || !a) return;
    const r = o.userData.rig; r.D.premultiply(qTmp.setFromAxisAngle(axis, a)); r.on = true;
  }
  // la posa calcolata è un bersaglio: ogni osso ci arriva con uno smorzamento esponenziale, così i passaggi tra
  // camminata, guardia, gesti e ballo non scattano mai, anche quando un livello entra o esce di colpo
  apply(dt) {
    const k = this.first ? 1 : 1 - Math.exp(-dt * 13);
    for (const name in this.b) {
      const o = this.b[name], r = o.userData.rig;
      if (r.on) qGoal.copy(r.P0i).multiply(r.D).multiply(r.P0).multiply(r.L0);
      else qGoal.copy(r.L0);
      o.quaternion.slerp(qGoal, k);
      r.D.identity(); r.on = false;
    }
    this.first = false;
  }
  reset() { for (const k in this.b) this.b[k].quaternion.copy(this.b[k].userData.rig.L0); }
}

// configurazione dei due modelli: nomi delle ossa (lato P = +X, lato N = −X), verso del davanti, altezza voluta
const CFG = {
  trooper: {
    url: 'media/trooper.glb', front: -1, headTo: 3.9,
    bones: { spine: 'CHEST', head: 'HEAD', armP: 'ARM001', foreP: 'FOREARM001', armN: 'ARM002', foreN: 'FOREARM002',
      thighP: 'THIGH_L', shinP: 'SHIN_L', thighN: 'THIGH_R', shinN: 'SHIN_R' },
    // gli stivali nel file sono comandi IK appesi all'armatura: li aggancio agli stinchi perché seguano la gamba
    reparent: [['LEG_R', 'SHIN_R'], ['LEG_L', 'SHIN_L']],
    lower: 1.2, mats: { color: '#d8231a', GLOW: '#3d6bff' },
  },
  korah: {
    url: 'media/korah.glb', front: 1, headTo: 5.5,
    bones: { spine: 'spine_01x', head: 'headx', armP: 'arm_stretchl', foreP: 'forearm_stretchl', armN: 'arm_stretchr', foreN: 'forearm_stretchr',
      thighP: 'thigh_stretchl', shinP: 'leg_stretchl', thighN: 'thigh_stretchr', shinN: 'leg_stretchr' },
    reparent: [], lower: 1.25, mats: {},
  },
};

class Actor {
  constructor(kind, gltf) {
    const c = this.c = CFG[kind];
    this.kind = kind;
    const model = gltf.scene;
    model.updateMatrixWorld(true);
    // aggancia gli stivali agli stinchi prima di misurare la posa a riposo
    const byName = {}; model.traverse((o) => { byName[o.name] = o; });
    for (const [a, b] of c.reparent) if (byName[a] && byName[b]) byName[b].attach(byName[a]);
    model.updateMatrixWorld(true);
    this.rig = new Rig(model);
    const head = this.rig.b[c.bones.head].getWorldPosition(new THREE.Vector3());
    this.scale = c.headTo / head.y;
    model.scale.setScalar(this.scale);
    model.updateMatrixWorld(true);
    // lunghezza della gamba (altezza dell'anca): serve per legare il passo alla velocità, senza piedi che scivolano
    this.legLen = this.rig.b[c.bones.thighP].getWorldPosition(new THREE.Vector3()).y;
    model.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true; o.frustumCulled = false;
      const m = o.material;
      if (m && m.isMeshStandardMaterial) {
        if (c.mats[m.name]) m.color.set(c.mats[m.name]);
        if (/glow/i.test(m.name)) { m.emissive = m.color.clone(); m.emissiveIntensity = 2.2; }
        m.envMapIntensity = 1.1;
        m.roughness = Math.min(m.roughness, /glass/i.test(m.name) ? 0.08 : 0.42);
      }
    });
    this.face = new THREE.Group(); this.face.rotation.y = c.front === -1 ? Math.PI : 0; this.face.add(model);
    this.root = new THREE.Group(); this.root.add(this.face);
    this.model = model;
    Object.assign(this, { x: 30, z: 0.5, yaw: 0, tx: 30, tz: 0.5, speed: 0, phase: 0, lift: 0, crouch: 0,
      act: null, actT: 0, cool: 0, look: 0, dance: 0, home: null, offX: 30, arrived: false,
      kvx: 0, kvz: 0, guard: 0, bobS: 0, px: 30, pz: 0.5, r: kind === 'korah' ? 1.15 : 1.0, bumpDir: 1, acc: 0, yawV: 0, fallH: 0 });
  }

  // gesti: 'wave' saluto, 'jump' salto di gioia, 'slash' fendente, 'spin' fendente girando su se stesso
  play(kind) {
    if (this.act) return false;
    this.act = kind; this.actT = 0;
    this.actDur = { wave: 2.2, jump: 1.2, slash: 1.1, spin: 1.5, bump: 0.95, land: 1.7 }[kind];
    return true;
  }

  // ingresso dall'alto: cade sul posto, atterraggio da supereroe in ginocchio, poi si rialza in guardia
  drop(x, z, onLand) {
    this.x = this.px = this.tx = x; this.z = this.pz = this.tz = z;
    this.kvx = this.kvz = 0; this.speed = 0; this.act = null; this.arrived = false;
    this.yaw = -Math.sign(x) * 0.5;
    this.onLand = onLand; this.landed = false;
    this.play('land');
  }

  // urto: spinta all'indietro e barcollata; interrompe saluto e ballo ma non un salto o un fendente già partiti
  knock(nx, nz, power) {
    this.kvx += nx * power; this.kvz += nz * power;
    // da che parte arriva il colpo rispetto al davanti del personaggio: decide se cade all'indietro o in avanti
    this.bumpDir = (Math.sin(this.yaw) * nx + Math.cos(this.yaw) * nz) > 0 ? -1 : 1;
    if (this.act === 'land') { this.kvx *= 0.2; this.kvz *= 0.2; return; }
    if (this.act === 'wave' || !this.act) { this.act = null; this.play('bump'); }
  }

  update(dt, time, ctx) {
    const c = this.c, B = c.bones, f = c.front, R = this.rig;
    this.cool = Math.max(0, this.cool - dt);
    // dove andare: a casa se il blocco è il suo, altrimenti fuori scena dal suo lato
    if (this.home) { this.tx = this.home.x; this.tz = this.home.z; } else { this.tx = this.offX; this.tz = -1.2; }
    let wx = this.tx, wz = this.tz;
    // se la strada passa sopra il droide gli gira dietro invece di attraversarlo
    if (ctx.dr > 0) {
      const sx = wx - this.x, sz = wz - this.z, L2 = sx * sx + sz * sz, Rr = ctx.dr + this.r + 0.5;
      if (L2 > 0.01) {
        const t = clamp(0, 1, ((ctx.dx - this.x) * sx + (ctx.dz - this.z) * sz) / L2);
        if (t > 0.02 && t < 0.98 && Math.hypot(this.x + sx * t - ctx.dx, this.z + sz * t - ctx.dz) < Rr) {
          wx = ctx.dx + Math.sign(sx || 1) * Rr * 0.35; wz = ctx.dz - Rr;
        }
      }
    }
    const dx = wx - this.x, dz = wz - this.z, d = Math.hypot(dx, dz);
    const dHome = Math.hypot(this.tx - this.x, this.tz - this.z);
    const busy = this.act && this.act !== 'wave';
    this.px = this.x; this.pz = this.z;
    // spinta degli urti, che si smorza
    this.x += this.kvx * dt; this.z += this.kvz * dt;
    const damp = Math.exp(-dt * 5); this.kvx *= damp; this.kvz *= damp;
    // entra e esce di corsa, frena deciso vicino al posto; da lontano corre, da vicino cammina
    const want = dHome > 0.25 && !busy ? Math.min(this.home && dHome < 4 ? 3.2 : 7.2, dHome * 2.6 + 0.6) : 0;
    const sp0 = this.speed;
    this.speed += (want - this.speed) * Math.min(1, dt * (want > this.speed ? 3 : 5));
    this.acc += ((this.speed - sp0) / Math.max(dt, 1e-3) - this.acc) * Math.min(1, dt * 6);
    let yawT;
    if (dHome > 0.25 && this.speed > 0.15) {
      yawT = Math.atan2(dx, dz);
      this.x += Math.sin(this.yaw) * this.speed * dt * Math.max(0, Math.cos(wrap(yawT - this.yaw)));
      this.z += Math.cos(this.yaw) * this.speed * dt * Math.max(0, Math.cos(wrap(yawT - this.yaw)));
      this.arrived = false;
    } else {
      // fermo: guarda verso di noi, un po' girato verso il droide
      const toDroid = Math.atan2(ctx.dx - this.x, ctx.dz - this.z);
      yawT = clamp(-0.9, 0.9, wrap(toDroid) * 0.45);
      if (!this.arrived && this.home) { this.arrived = true; this.onArrive?.(); }
    }
    const y0 = this.yaw;
    this.yaw += clamp(-dt * 4.5, dt * 4.5, wrap(yawT - this.yaw) * Math.min(1, dt * 5));
    this.yawV += ((this.yaw - y0) / Math.max(dt, 1e-3) - this.yawV) * Math.min(1, dt * 8);

    // corsa: da 3.5 in su il corpo si piega avanti, le braccia si chiudono a 90° e pompano, le ginocchia salgono
    const run = ease(clamp(0, 1, (this.speed - 3.4) / 2.6));
    const stride = 0.34 + 0.2 * run;
    // il passo avanza con la strada percorsa: un ciclo (due passi) copre 4 · gamba · sin(passo)
    const turnStep = clamp(0, 1, Math.abs(this.yawV) / 2.5) * (1 - Math.min(1, this.speed));
    this.phase += dt * (Math.PI * this.speed / (4 * this.legLen * Math.sin(stride) * (1 + 0.35 * run)) + turnStep * 4.5);
    const walk = Math.max(ease(Math.min(1, this.speed / 1.2)), turnStep * 0.6);
    // un appoggio ogni mezzo ciclo: main.js ci aggancia il suono dei passi
    const stepK = Math.floor(this.phase * 2 / Math.PI);
    if (stepK !== this.stepK) { this.stepK = stepK; if (walk > 0.25 && this.onStep && this.act !== 'land') this.onStep(this, walk); }
    const ph = this.phase * 2, s = Math.sin(ph), cph = Math.cos(ph), fw = (a) => -f * a;   // fw: rotazione attorno a X che porta avanti l'estremo

    /* posa di base: braccia lungo i fianchi con i gomiti appena piegati, respiro, peso che si sposta piano */
    const breath = Math.sin(time * 1.7) * 0.03;
    R.rot(B.armP, Z, -c.lower + 0.06); R.rot(B.armN, Z, c.lower - 0.06);
    R.rot(B.foreP, Y, f * -0.22); R.rot(B.foreN, Y, f * 0.22);
    R.rot(B.spine, X, fw(0.04 + breath));
    R.rot(B.spine, Z, Math.sin(time * 0.7 + this.r * 3) * 0.035 * (1 - walk));
    R.rot(B.head, X, fw(Math.sin(time * 0.9) * 0.04));

    /* camminata */
    if (walk > 0.01) {
      // il ginocchio si piega mentre la gamba torna avanti (derivata del passo positiva), con attacco e uscita morbidi
      const kn = 0.8 + 0.6 * run;
      R.rot(B.thighP, X, fw((stride * s + 0.12 * run) * walk)); R.rot(B.thighN, X, fw((-stride * s + 0.12 * run) * walk));
      R.rot(B.shinP, X, fw(-kn * Math.pow(Math.max(0, cph), 1.5) * walk - 0.1 * walk));
      R.rot(B.shinN, X, fw(-kn * Math.pow(Math.max(0, -cph), 1.5) * walk - 0.1 * walk));
      // braccia in controfase, un poco in ritardo sulle gambe; correndo i gomiti si chiudono
      const sa = Math.sin(ph - 0.3), sw = (0.38 + 0.3 * run) * walk;
      R.rot(B.foreP, Y, f * -1.15 * run * walk); R.rot(B.foreN, Y, f * 1.15 * run * walk);
      R.rot(B.armP, X, fw(-sw * sa)); R.rot(B.armN, X, fw(sw * sa));
      R.rot(B.armP, Z, 0.12 * run); R.rot(B.armN, Z, -0.12 * run);
      R.rot(B.spine, Y, (0.08 + 0.06 * run) * s * walk);
      // busto avanti quando corre o accelera, indietro quando frena
      R.rot(B.spine, X, fw(clamp(-0.3, 0.35, 0.05 * walk + 0.22 * run + this.acc * 0.045)));
      R.rot(B.head, X, fw(-0.12 * run));
    }

    R.rot(B.spine, Z, clamp(-0.18, 0.18, -this.yawV * this.speed * 0.025));

    /* testa: segue il droide (o il puntatore) */
    const lookT = clamp(-0.8, 0.8, wrap(Math.atan2(ctx.lx - this.x, ctx.lz - this.z) - this.yaw));
    this.look += (lookT - this.look) * Math.min(1, dt * 4);
    R.rot(B.head, Y, this.look * (f === -1 ? 1 : 1));

    /* ballo: ginocchia, fianchi, braccia alternate a tempo */
    this.dance += ((ctx.dance && !walk && !this.act ? 1 : 0) - this.dance) * Math.min(1, dt * 3);
    let bob = 0;
    if (this.dance > 0.01) {
      const k = this.dance, bt = ctx.beat;
      const up = Math.max(0, Math.sin(bt)), dn = Math.max(0, -Math.sin(bt));
      const knee = (1 - Math.cos(bt * 2)) / 2;
      R.rot(B.thighP, X, fw(0.35 * knee * k)); R.rot(B.thighN, X, fw(0.35 * knee * k));
      R.rot(B.shinP, X, fw(-0.7 * knee * k)); R.rot(B.shinN, X, fw(-0.7 * knee * k));
      R.rot(B.armP, Z, (c.lower + 0.5) * up * k + 0.2 * k); R.rot(B.armN, Z, -(c.lower + 0.5) * dn * k - 0.2 * k);
      R.rot(B.foreP, Y, f * -0.9 * k); R.rot(B.foreN, Y, f * 0.9 * k);
      R.rot(B.spine, Z, Math.sin(bt) * 0.16 * k);
      bob = -knee * 0.35 * k * this.scale * 4;
    }

    /* gesti */
    let lift = 0, spin = 0;
    if (this.act) {
      this.actT += dt;
      const u = clamp(0, 1, this.actT / this.actDur);
      if (this.act === 'wave') {
        // saluto con il braccio libero (lato N): sale, la mano oscilla, scende
        const a = Math.sin(Math.PI * u) ** 0.6;
        R.rot(B.armN, Z, -(c.lower + 1.15) * a);
        R.rot(B.foreN, Z, (-0.7 - 0.45 * Math.sin(time * 14)) * a);
        R.rot(B.spine, Z, 0.08 * a);
      } else if (this.act === 'bump') {
        // barcollata: il busto va indietro (o avanti), braccia larghe, piccolo saltello, poi ritorna
        const a = Math.sin(Math.PI * Math.pow(u, 0.7));
        const d = this.bumpDir;
        R.rot(B.spine, X, fw(-0.45 * a * d)); R.rot(B.spine, Z, 0.18 * a * Math.sin(u * 9));
        R.rot(B.armP, Z, (c.lower + 0.7) * a); R.rot(B.armN, Z, -(c.lower + 0.7) * a);
        R.rot(B.foreP, Y, f * -0.6 * a); R.rot(B.foreN, Y, f * 0.6 * a);
        R.rot(B.thighP, X, fw(0.35 * a * d)); R.rot(B.shinP, X, fw(-0.5 * a));
        R.rot(B.thighN, X, fw(-0.2 * a * d));
        R.rot(B.head, X, fw(0.25 * a * d));
        lift = Math.sin(Math.PI * clamp(0, 1, u / 0.45)) * 0.45 * (u < 0.45 ? 1 : 0);
      } else if (this.act === 'land') {
        // 0–0.28 cade, 0.28–0.7 a terra in ginocchio con la spada indietro, 0.7–1 si rialza
        const tL = 0.28;
        if (u < tL) {
          const q = u / tL; this.fallH = 15 * (1 - q * q);
          R.rot(B.thighP, X, fw(0.5)); R.rot(B.thighN, X, fw(0.25)); R.rot(B.shinP, X, fw(-0.9)); R.rot(B.shinN, X, fw(-0.5));
          R.rot(B.armP, Z, c.lower + 0.4); R.rot(B.armN, Z, -(c.lower + 0.4));
        } else {
          this.fallH = 0;
          if (!this.landed) { this.landed = true; this.onLand?.(); }
          const k = u < 0.7 ? Math.min(1, (u - tL) / 0.05) : 1 - ease((u - 0.7) / 0.3);
          R.rot(B.thighP, X, fw(1.25 * k)); R.rot(B.shinP, X, fw(-1.75 * k));
          R.rot(B.thighN, X, fw(-0.45 * k)); R.rot(B.shinN, X, fw(-1.5 * k));
          R.rot(B.spine, X, fw(0.55 * k)); R.rot(B.head, X, fw(-0.35 * k));
          R.rot(B.armP, Z, 0.5 * k); R.rot(B.armP, X, fw(-0.9 * k));
          R.rot(B.armN, X, fw(0.95 * k)); R.rot(B.foreN, Y, f * 0.3 * k);
          bob -= 1.5 * k * (this.legLen / 2);
        }
      } else if (this.act === 'jump') {
        const cr = u < 0.22 ? Math.sin(Math.PI * u / 0.22) : u > 0.82 ? Math.sin(Math.PI * (u - 0.82) / 0.18) : 0;
        const air = u >= 0.22 && u <= 0.82 ? Math.sin(Math.PI * (u - 0.22) / 0.6) : 0;
        lift = air * 2.4; bob -= cr * 0.6;
        R.rot(B.thighP, X, fw(0.6 * (cr + air * 0.6))); R.rot(B.thighN, X, fw(0.6 * (cr + air * 0.6)));
        R.rot(B.shinP, X, fw(-1.1 * (cr + air * 0.5))); R.rot(B.shinN, X, fw(-1.1 * (cr + air * 0.5)));
        R.rot(B.armP, Z, (c.lower + 1.2) * air); R.rot(B.armN, Z, -(c.lower + 1.2) * air);
      } else {
        // fendente: carica con la spada (lato P) sopra la testa, colpisce in avanti e in basso, torna in guardia
        const wind = u < 0.4 ? ease(u / 0.4) : 1 - ease(clamp(0, 1, (u - 0.4) / 0.18));
        const hit = u < 0.4 ? 0 : u < 0.58 ? ease((u - 0.4) / 0.18) : 1 - ease(clamp(0, 1, (u - 0.7) / 0.3));
        R.rot(B.armP, Z, (c.lower + 1.5) * wind);
        R.rot(B.armP, X, fw(1.5 * hit));
        R.rot(B.foreP, Y, f * -0.5 * wind);
        R.rot(B.spine, Y, -0.35 * wind + 0.45 * hit);
        R.rot(B.spine, X, fw(0.25 * hit));
        R.rot(B.thighN, X, fw(0.35 * hit)); R.rot(B.shinN, X, fw(-0.3 * hit));
        bob -= hit * 0.3;
        if (this.act === 'spin') spin = ease(clamp(0, 1, (u - 0.35) / 0.5)) * Math.PI * 2;
      }
      if (u >= 1) { this.act = null; this.fallH = 0; }
    }
    // korah in guardia: spada avanti, ginocchia piegate. Il peso sale e scende piano, così entra ed esce senza scatti
    const gT = this.kind === 'korah' && !this.act && this.dance < 0.5 ? 1 - walk : 0;
    this.guard += (gT - this.guard) * Math.min(1, dt * 4);
    if (this.guard > 0.01) {
      const g = this.guard;
      R.rot(B.armP, X, fw(0.55 * g)); R.rot(B.foreP, Y, f * -0.6 * g);
      R.rot(B.thighP, X, fw(0.18 * g)); R.rot(B.shinP, X, fw(-0.3 * g)); R.rot(B.thighN, X, fw(-0.1 * g));
      bob -= 0.15 * g;
    }

    R.apply(dt);
    // molleggio del passo senza spigoli: due salite per ciclo, con un coseno al posto del valore assoluto
    const step = (1 - Math.cos(ph * 2)) / 2 * 0.1 * walk;
    this.bobS += (bob * 0.25 - this.bobS) * Math.min(1, dt * (this.act === 'land' ? 18 : 8));
    this.root.position.set(this.x, Math.max(0, lift) + this.fallH + this.bobS + step, this.z);
    this.root.rotation.y = this.yaw + spin;
    // il corpo ondeggia un poco sui fianchi a ogni passo
    this.root.rotation.z = Math.sin(ph) * 0.03 * walk;
  }
}

export async function loadActors(scene) {
  const L = new GLTFLoader();
  const [t, k] = await Promise.all([CFG.trooper.url, CFG.korah.url].map((u) => L.loadAsync(u)));
  const trooper = new Actor('trooper', t), korah = new Actor('korah', k);
  scene.add(trooper.root, korah.root);
  return { trooper, korah, list: [trooper, korah] };
}
