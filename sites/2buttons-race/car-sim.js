// Fisica arcade delle auto, indipendente dalla grafica.
// Longitudinale: cambio automatico a cinque marce (come nel test drive), freno, retromarcia, boost.
// Sterzo: velocità di imbardata dalla geometria (passo e angolo delle ruote), limitata dall'aderenza:
// oltre il limite l'auto sottosterza, perde velocità e le gomme stridono. Muri e urti fra le auto
// si risolvono a 120 Hz. Unità: metri, secondi; v in m/s (negativa in retromarcia).
import { ROAD_W, WALL_LAT, locate, pointAt, surfaceAt, wallLimits } from './track-data.js';

export const GEAR_TOP = [0, 58, 98, 142, 192, 290]; // km/h a fondo scala di ogni marcia
const GEAR_PUSH = [0, 30, 21, 14, 9.5, 6];          // km/h al secondo a gas pieno
const IDLE = 850, REDLINE = 6900;
const WHEELBASE = 2.72;
const GRIP = 17;                 // m/s² di accelerazione laterale massima sull'asfalto
const HALF_W = 0.95, HALF_L = 2.3;
const OFF = ROAD_W / 2 + 1.4;    // oltre i cordoli si è sull'erba
const G = 13;                    // gravità "arcade": salti un po' più brevi e secchi del vero
const surf = {}, wl = {};
const WRECK_IN = { throttle: 0, brake: 0.4, steer: 0, boost: false };

export function createSim(T, s, lat, seed = 0) {
  const p = pointAt(T, s, lat);
  const c = {
    x: p.x, z: p.z, h: Math.atan2(-p.tz, p.tx), v: 0,
    steer: 0, throttle: 0, brakeIn: 0, gear: 0, shiftT: 0, rpm: IDLE, accel: 0, latAcc: 0,
    slide: 0, drift: 0, burn: 0, spool: 0, boost: false, charge: 1, brakeLight: 0,
    pushX: 0, pushZ: 0, idx: -1, s: 0, lat: 0, off: false, hitWall: 0, hitCar: 0,
    events: [], want: false, seed, held: true,
    // verticale e incidenti: altezza, velocità verticale, rotazioni del ribaltamento, testacoda, ruota persa
    y: 0, vy: 0, air: false, ground: 0, grip: 1, rollA: 0, rollV: 0, spinV: 0, wheelOff: '', wheelT: 0, fall: 0,
    damage: 0, impact: null, landed: 0, turboT: 0, shield: 0, magnet: 0,
    // auto distrutta (atterraggio storto o danni al 100%), fantasma, rallentamento del "lag spike", nitro
    wreckT: 0, ghost: 0, slowT: 0, nitro: 0, takeoff: false,
    // derapata comandata: verso (0 = no), energia accumulata, scia di chi sta davanti (0..1)
    dr: 0, drE: 0, draft: 0,
  };
  locate(T, c.x, c.z, -1, c);
  c.idx = c.i;
  return c;
}

/** Riposiziona l'auto al centro della pista, ferma e dritta (tasto R). */
export function resetSim(T, c, s, lat = 0) {
  const p = pointAt(T, s, lat);
  Object.assign(c, { x: p.x, z: p.z, h: Math.atan2(-p.tz, p.tx), v: 0, pushX: 0, pushZ: 0, drift: 0, slide: 0, gear: 1, y: 0, vy: 0, air: false, rollA: 0, rollV: 0, spinV: 0, fall: 0, wreckT: 0, takeoff: false, dr: 0, drE: 0 });
  locate(T, c.x, c.z, -1, c); c.idx = c.i;
}

/** Livelli di carica della derapata: oltre il primo (blu) e il secondo (rosso) il rilascio dà un colpo di turbo. */
export const DRIFT_E = [0.75, 1.7];

/** Un passo di simulazione. inp: { throttle 0..1, brake 0..1, steer -1..1 (+ sinistra), boost bool, drift bool }. */
export function stepCar(T, c, inp, dt, opts = {}) {
  const tune = opts.tune || 1; // l'IA facile spinge un po' meno
  // distrutta: niente comandi finché non riparte; danni al 100% = distrutta
  if (c.wreckT > 0) {
    c.wreckT -= dt;
    inp = WRECK_IN;
    if (c.wreckT <= 0) { c.wreckT = 0; c.events.push('respawn'); }
  } else if (c.damage >= 1 && !c.held) wreck(c, 'damage');
  // lag spike: per qualche secondo il motore risponde a metà
  if (c.slowT > 0) { c.slowT -= dt; inp = { ...inp, throttle: inp.throttle * 0.45, boost: false }; }
  // boost: si consuma mentre è attivo, si ricarica da solo
  if (inp.boost && !c.boost && c.charge > 0.25 && !c.held) c.boost = true;
  if (!inp.boost) c.boost = false;
  if (c.boost) { c.charge -= dt * 0.32; if (c.charge <= 0) { c.charge = 0; c.boost = false; } }
  else c.charge = Math.min(1, c.charge + dt * 0.085);

  let thr = Math.max(inp.throttle, c.boost ? 1 : 0), brk = inp.brake;
  // da fermo il freno diventa retromarcia; in retromarcia il gas frena
  const reverse = c.v < -0.3 || (c.v < 0.4 && brk > 0.5 && thr < 0.1);
  let kmh = Math.abs(c.v) * 3.6;
  const want = thr > 0.05;
  const wasWant = c.want; c.want = want;
  c.throttle += ((want ? thr : 0) - c.throttle) * Math.min(1, dt * 9);

  let a; // km/h al secondo, nel verso di marcia
  if (c.held) {
    // partenza: freni tirati, il motore sale di giri col gas
    a = 0; c.v = 0; kmh = 0;
  } else if (reverse) {
    c.gear = -1;
    if (brk > 0.5) a = -(c.v > -7 ? 14 : 0);           // indietro fino a 25 km/h
    else if (want) a = 40;                              // gas in retromarcia: frena
    else a = c.v < 0 ? 6 : 0;
    if (want && c.v > -0.5) { c.gear = 1; }
  } else {
    if (c.gear === -1) c.gear = 0;
    if (c.gear <= 0 && want) c.gear = 1;
    if (c.shiftT > 0) { c.shiftT -= dt; a = c.boost ? 4 : -1.2; }
    else if (want && c.gear > 0) {
      a = GEAR_PUSH[c.gear] * c.throttle * (1 - kmh / 262) * tune;
      if (c.boost) a = Math.max(a, 0) + 15 * (1 - kmh / 300);
      if (c.draft > 0) a += c.draft * 7;                // in scia l'aria la sposta chi sta davanti
    } else a = -(1.5 + kmh * 0.028);
    if (brk > 0) a -= brk * 46;                         // circa 1,3 g
  }
  // turbo del power-up: spinta fortissima per un attimo
  if (c.turboT > 0) { c.turboT -= dt; if (!c.held) a = Math.max(a, 0) + 55 * (1 - kmh / 340); }
  // in aria il motore gira a vuoto: niente spinta, niente freni
  if (c.air) a = -kmh * 0.01;
  // ruota persa: si va piano finché non torna (o fino ai box)
  if (c.wheelOff && kmh > 95) a = Math.min(a, -(kmh - 95) * 0.8);
  // erba: attrito forte e velocità che cala verso 90 km/h
  wallLimits(T, c.s, c.lat, 0, wl);
  const off = Math.abs(c.lat) > OFF && !c.air && !wl.pit;   // la corsia dei box è asfalto
  c.off = off;
  if (off && kmh > 70) a -= (kmh - 70) * 0.9 + 6;
  else if (off) a -= kmh * 0.1;

  // sterzo: ruote che girano meno con la velocità; imbardata limitata dall'aderenza
  c.steer += (inp.steer - c.steer) * Math.min(1, dt * (Math.abs(inp.steer) > Math.abs(c.steer) ? 7 : 10));
  const v = c.v;
  const av = Math.abs(v);
  const maxD = 0.62 / (1 + av / 13);
  const wGeom = (v * Math.tan(c.steer * maxD)) / WHEELBASE;
  const grip = GRIP * (off ? 0.6 : 1) * (opts.grip || 1) * c.grip * (c.air ? 0.12 : 1);
  const wMax = av > 1 ? grip / av : Infinity;
  let w = Math.max(-wMax, Math.min(wMax, wGeom));
  // derapata: si tiene premuto il tasto in curva, il retrotreno parte e lo sterzo stringe o allarga l'arco;
  // più dura più carica accumula, al rilascio l'auto schizza in avanti
  if (!c.dr && inp.drift && Math.abs(inp.steer) > 0.25 && v > 15 && !c.air && !off && !c.held && c.wreckT <= 0) { c.dr = Math.sign(inp.steer); c.drE = 0; }
  if (c.dr) {
    if (!inp.drift || v < 10 || c.air || off || c.wreckT > 0 || c.hitWall > 0.25) {
      if (!inp.drift && !off && c.wreckT <= 0) {
        if (c.drE > DRIFT_E[1]) { c.turboT = Math.max(c.turboT, 1.0); c.charge = Math.min(1, c.charge + 0.35); c.events.push('mini2'); }
        else if (c.drE > DRIFT_E[0]) { c.turboT = Math.max(c.turboT, 0.5); c.charge = Math.min(1, c.charge + 0.15); c.events.push('mini1'); }
        else c.events.push('mini0');
      } else c.events.push('mini0');
      c.dr = 0; c.drE = 0;
    } else {
      const into = c.steer * c.dr;                       // 1 stringe, -1 allarga
      w = c.dr * Math.min(1.25, (GRIP * 1.32 * c.grip * (opts.grip || 1)) / av) * (0.56 + 0.44 * into);
      c.drE += dt * (0.55 + 0.45 * Math.max(0, into)) * Math.min(1, av / 26);
      a -= 2.5 + 3.5 * Math.max(0, into);
    }
  }
  const excess = c.dr ? 0.8 : av > 6 ? Math.max(0, Math.abs(wGeom) / wMax - 1) : 0;
  c.slide += (Math.min(1, excess) - c.slide) * Math.min(1, dt * 6);
  // sottosterzo: chi chiede più di quanto le gomme danno perde velocità
  if (excess > 0 && !c.dr) a -= Math.min(excess, 1.5) * 9;
  c.h += w * dt;
  // testacoda: rotazione in più che si smorza (più in fretta con le ruote a terra)
  if (Math.abs(c.spinV) > 0.01) {
    c.h += c.spinV * dt;
    c.spinV *= Math.exp(-dt * (c.air ? 0.3 : 1.7));
    if (!c.air) c.v *= Math.exp(-dt * Math.min(2.5, Math.abs(c.spinV) * 0.45));
  }
  // ghiaccio o olio: il muso scivola da solo
  if (c.grip < 0.6 && av > 8 && !c.air) c.spinV += (Math.random() - 0.5) * dt * 6 * (1 - c.grip);
  if (c.wheelOff) c.h += (c.wheelOff[1] === 'L' ? 1 : -1) * 0.05 * dt * Math.min(1, av / 15);
  c.latAcc = w * v;
  // angolo di deriva visivo: il retrotreno "scivola" un poco verso l'esterno
  const driftT = c.dr ? c.dr * (0.34 + 0.16 * c.steer * c.dr) : Math.sign(w) * Math.min(0.2, c.slide * 0.22) * Math.min(1, av / 20);
  c.drift += (driftT - c.drift) * Math.min(1, dt * 5);

  // velocità
  const before = c.v;
  // in retromarcia a > 0 significa "verso avanti", cioè freno
  if (c.gear === -1) c.v = Math.min(0, Math.max(-7, before + (a / 3.6) * dt));
  else c.v = Math.max(0, Math.min((c.turboT > 0 ? 330 : c.boost ? 290 : 255) / 3.6, before + (a / 3.6) * dt));
  c.accel += (a - c.accel) * Math.min(1, dt * 6);
  c.brakeLight = brk > 0.1 && !reverse ? 1 : (c.gear === -1 ? 0.6 : 0);

  // posizione: marcia più la spinta residua degli urti, che si smorza
  const fx = Math.cos(c.h), fz = -Math.sin(c.h);
  c.x += (fx * c.v + c.pushX) * dt;
  c.z += (fz * c.v + c.pushZ) * dt;
  const damp = Math.exp(-dt * 3.5);
  c.pushX *= damp; c.pushZ *= damp;

  // fondo: rampe, buchi; in aria la gravità, all'atterraggio urto e rimbalzo
  surfaceAt(T, c.s, c.lat, surf);
  c.grip = surf.grip;
  const gnd = surf.gap ? -40 : surf.h;
  c.ground = gnd;
  if (!c.air) {
    if (c.y > gnd + 0.08) { c.air = true; }
    else {
      c.y = gnd;
      // sulla rampa la velocità verticale segue la pendenza: alla fine della rampa si decolla
      c.vy = surf.ramp ? c.v * surf.ramp * 1.05 : 0;
    }
  }
  if (c.air) {
    // in volo lo sterzo fa ruotare l'auto sul lato: atterrare storti la distrugge
    if (c.wreckT <= 0 && !c.held && Math.abs(c.vy) + Math.abs(c.y - gnd) > 0.6) c.rollV += inp.steer * dt * 3.2;
    c.vy -= G * dt;
    c.y += c.vy * dt;
    c.rollA += c.rollV * dt;
    if (c.y <= gnd) {
      c.y = gnd;
      const imp = -c.vy;
      // ribaltamento: atterra dritto solo quando il giro è (quasi) completo, altrimenti rimbalza e continua
      const tilt = Math.atan2(Math.sin(c.rollA), Math.cos(c.rollA));
      if (c.wreckT > 0) {
        // relitto: si ferma sul tetto (o sul fianco), con un ultimo saltello
        if (imp > 4) { c.vy = imp * 0.3; c.v *= 0.6; c.rollV *= 0.5; }
        else { c.air = false; c.vy = 0; c.rollV = 0; c.rollA = Math.PI; }
        c.landed = Math.min(1, imp / 10);
      } else if ((Math.abs(tilt) > 0.95 && imp > 3) || imp > 17) {
        // atterraggio sbagliato (sul fianco, sul tetto o da troppo in alto): auto distrutta
        wreck(c, 'landing');
      } else if (Math.abs(tilt) > 0.5 && Math.abs(c.rollV) > 0.5) {
        c.vy = Math.max(3.2, imp * 0.45); c.rollV = Math.sign(c.rollV || 1) * Math.max(5, Math.abs(c.rollV));
        c.v *= 0.7; c.hitWall = Math.max(c.hitWall, 0.7);
        c.impact = { x: 0, y: 1, z: 0, str: 0.8 };
      } else if (imp > 7.5) {
        c.vy = imp * 0.28; c.rollA = 0; c.rollV = 0;   // rimbalzo
        c.hitWall = Math.max(c.hitWall, Math.min(1, imp / 16));
        c.landed = Math.min(1, imp / 14);
        if (imp > 10) c.impact = { x: 1.6, y: -0.3, z: 0, str: Math.min(1, (imp - 9) / 10) };
      } else { c.air = false; c.vy = 0; c.rollA = 0; c.rollV = 0; c.landed = Math.min(1, imp / 10); }
    }
    // caduto nel vuoto (ponte aperto): si ricomincia oltre il buco
    if (c.y < -6) c.fall = 1;
  }
  if (c.wheelOff) { c.wheelT -= dt; if (c.wheelT <= 0) { c.wheelOff = ''; c.events.push('wheelback'); } }

  // muri: oltre il limite si torna dentro, si perde la componente contro il muro e il muso si raddrizza
  locate(T, c.x, c.z, c.idx, c);
  c.idx = c.i;
  wallLimits(T, c.s, c.lat, HALF_W + 0.25, wl);
  if (c.lat > wl.hi || c.lat < wl.lo) {
    const sg = c.lat > wl.hi ? 1 : -1;
    const lx = T.tz[c.i], lz = -T.tx[c.i];       // sinistra della pista
    const pen = sg > 0 ? c.lat - wl.hi : wl.lo - c.lat;
    c.x -= lx * sg * pen; c.z -= lz * sg * pen;
    c.lat = sg > 0 ? wl.hi : wl.lo;
    // velocità nel mondo, componente verso il muro
    let vx = fx * c.v + c.pushX, vz = fz * c.v + c.pushZ;
    const nx = lx * sg, nz = lz * sg;             // normale verso il muro
    const vn = vx * nx + vz * nz;
    if (vn > 0) {
      vx -= nx * vn * 1.25; vz -= nz * vn * 1.25;
      // attrito contro il muro
      const k = Math.max(0.55, 1 - vn * 0.05);
      vx *= k; vz *= k;
      c.v = vx * fx + vz * fz;
      if (c.gear !== -1) c.v = Math.max(0, c.v);
      c.pushX = vx - fx * c.v; c.pushZ = vz - fz * c.v;
      // il muso gira verso la direzione della pista
      const th = Math.atan2(-T.tz[c.i], T.tx[c.i]);
      let dh = th - c.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
      if (Math.abs(dh) < 1.4) c.h += dh * Math.min(0.5, vn * 0.04);
      if (vn > 2.5) c.hitWall = Math.max(c.hitWall, Math.min(1, vn / 14));
      // botta forte: ammaccatura sul fianco, e oltre i 60 km/h di impatto un testacoda
      if (vn > 6) c.impact = { x: (Math.random() - 0.3) * 2, y: 0.55, z: -sg * 1, str: Math.min(1, (vn - 5) / 14) };
      if (vn > 16) crashKick(c, Math.min(1, (vn - 16) / 12), -sg);
    }
  }

  // giri motore e cambio automatico
  kmh = Math.abs(c.v) * 3.6;
  let rpm = IDLE;
  if (c.gear > 0) rpm = (kmh / GEAR_TOP[c.gear]) * REDLINE;
  else if (c.gear === -1) rpm = IDLE + kmh * 120;
  const slip = IDLE + c.throttle * (c.held ? 5600 : 2600) * Math.max(0, 1 - kmh / 28);
  rpm = Math.max(rpm, slip, IDLE);
  if (c.shiftT > 0) rpm *= 0.97;
  if (c.shiftT <= 0 && c.gear > 0 && !c.held) {
    if (want && rpm > 6500 && c.gear < 5) {
      c.gear++; c.shiftT = 0.2; c.events.push('shift');
      if (c.spool > 0.5) c.events.push('pop');
    } else if (c.gear > 1 && rpm < (want ? 2600 : 1500)) c.gear--;
  }
  c.rpm += (Math.min(rpm, REDLINE + 150) - c.rpm) * Math.min(1, dt * 14);
  if (c.rpm > REDLINE && want) c.rpm -= Math.random() * 260;
  const rpmN = Math.min(1, c.rpm / REDLINE);
  const spoolT = want ? Math.min(1, c.throttle * (0.3 + 0.7 * rpmN) + (c.boost ? 0.35 : 0)) : 0;
  c.spool += (spoolT - c.spool) * Math.min(1, dt * (want ? 1.5 : 6));
  if (wasWant && !want) {
    if (c.spool > 0.4) c.events.push('blowoff');
    if (c.rpm > 4000 && Math.random() < 0.8) c.events.push('pop');
  }
  c.burn = !c.held && want && c.gear === 1 && kmh < 35 && c.throttle > 0.6 ? 1 - kmh / 35 : 0;
}

/** Urto fra due auto: ognuna è due cerchi (muso e coda); spinta e scambio di velocità alla pari. */
export function collideCars(a, b) {
  let hit = 0;
  if (a.ghost > 0 || b.ghost > 0 || a.wreckT > 0 || b.wreckT > 0) return 0;   // fantasma o relitto: si passa attraverso
  const R = HALF_W + 0.1, off = HALF_L - R + 0.15;
  for (const ka of [-1, 1]) for (const kb of [-1, 1]) {
    const ax = a.x + Math.cos(a.h) * off * ka, az = a.z - Math.sin(a.h) * off * ka;
    const bx = b.x + Math.cos(b.h) * off * kb, bz = b.z - Math.sin(b.h) * off * kb;
    let nx = bx - ax, nz = bz - az;
    const d = Math.hypot(nx, nz);
    if (d >= R * 2 || d < 1e-4) continue;
    nx /= d; nz /= d;
    const pen = R * 2 - d;
    a.x -= nx * pen / 2; a.z -= nz * pen / 2;
    b.x += nx * pen / 2; b.z += nz * pen / 2;
    const va = vel(a), vb = vel(b);
    const rel = (vb[0] - va[0]) * nx + (vb[1] - va[1]) * nz;
    if (rel < 0) {
      const j = -(1 + 0.25) * rel / 2;
      setVel(a, va[0] - nx * j, va[1] - nz * j);
      setVel(b, vb[0] + nx * j, vb[1] + nz * j);
      hit = Math.max(hit, -rel);
    }
  }
  if (hit > 1.5) { a.hitCar = b.hitCar = Math.min(1, hit / 10); }
  if (hit > 6) {
    // punto d'urto nelle coordinate di ciascuna auto (x avanti, z = destra), per le ammaccature
    const nx = b.x - a.x, nz = b.z - a.z, d = Math.hypot(nx, nz) || 1;
    const local = (c, sx, sz) => {
      const fx = Math.cos(c.h), fz = -Math.sin(c.h);
      const f = (sx * fx + sz * fz) / d, r = (sx * -fz + sz * fx) / d;   // destra = (-fz, fx)
      return { x: f * 2.1, y: 0.6, z: r * 1.0, str: Math.min(1, (hit - 5) / 14) };
    };
    a.impact = local(a, nx, nz); b.impact = local(b, -nx, -nz);
  }
  // urto esagerato: le auto saltano, girano su sé stesse, a volte si ribaltano o perdono una ruota
  if (hit > 11) {
    const k = Math.min(1, (hit - 11) / 14);
    crashKick(a, k, Math.random() < 0.5 ? 1 : -1);
    crashKick(b, k, Math.random() < 0.5 ? 1 : -1);
  }
  return hit;
}
/** Auto distrutta: esplode, vola, ricade sul tetto e brucia per qualche secondo; poi si riparte. */
export function wreck(c, why = 'crash') {
  if (c.wreckT > 0 || c.held) return;
  c.wreckT = 3.2;
  c.why = why;
  c.air = true; c.y += 0.1;
  c.vy = Math.max(c.vy, 8.5);
  c.rollV = (Math.random() < 0.5 ? 1 : -1) * (6 + Math.random() * 3);
  c.spinV += (Math.random() - 0.5) * 6;
  c.v *= 0.55;
  c.damage = 1; c.boost = false; c.turboT = 0;
  c.events.push('wreck');
}

/** Incidente spettacolare: salto, testacoda, ribaltamento (k > 0.55), ruota che vola via (k > 0.4). */
export function crashKick(c, k, dir = 1) {
  if (c.held || c.shield > 0 || c.ghost > 0 || c.wreckT > 0) return;   // lo scudo protegge anche dagli urti
  c.vy = Math.max(c.vy, 3 + 5 * k);
  c.y += 0.05; c.air = true;
  c.spinV += dir * (3.5 + 6 * k);
  if (k > 0.55 && Math.random() < 0.7) c.rollV = dir * (7 + 4 * k);
  if (k > 0.4 && !c.wheelOff && Math.random() < 0.45) {
    c.wheelOff = ['FL', 'FR', 'BL', 'BR'][Math.floor(Math.random() * 4)];
    c.wheelT = 6 + Math.random() * 3;
    c.events.push('wheeloff');
  }
}

function vel(c) { const fx = Math.cos(c.h), fz = -Math.sin(c.h); return [fx * c.v + c.pushX, fz * c.v + c.pushZ]; }
function setVel(c, vx, vz) {
  const fx = Math.cos(c.h), fz = -Math.sin(c.h);
  const v = vx * fx + vz * fz;
  c.v = c.gear === -1 ? Math.min(0, v) : Math.max(0, v);
  c.pushX = vx - fx * c.v; c.pushZ = vz - fz * c.v;
}

// ---------------------------------------------------------------------------------------------
// Pilota automatico: segue una traiettoria (dentro nelle curve), frena in base alla curvatura che vede
// arrivare, schiva l'avversario se gli è davanti, usa il boost sui rettilinei.
// ---------------------------------------------------------------------------------------------
export const AI_LEVELS = { easy: { speed: 0.8, tune: 0.88 }, normal: { speed: 0.92, tune: 0.97 }, hard: { speed: 1.0, tune: 1.03 } };

/** pace: ritmo rispetto al livello (elastico) e aderenza del mondo in cui si corre */
export function aiInput(T, c, opp, level, out = {}, pace = 1) {
  const L = AI_LEVELS[level] || AI_LEVELS.normal;
  const v = Math.max(0, c.v);
  const sNow = c.s;
  // velocità ammessa: guarda avanti quanto serve per frenare (più un margine)
  const decel = 11, grip = GRIP * 0.94 * L.speed * pace;
  let target = 300 / 3.6;
  const look = 30 + (v * v) / (2 * decel);
  for (let d = 0; d < look; d += 4) {
    const i = ((Math.round((sNow + d) / T.ds) % T.N) + T.N) % T.N;
    const k = Math.abs(T.curv[i]);
    if (k < 1e-4) continue;
    const vmax = Math.sqrt(grip / k);
    const allowed = Math.sqrt(vmax * vmax + 2 * decel * Math.max(0, d - 4));
    if (allowed < target) target = allowed;
  }
  // traiettoria: verso l'interno della prossima curva, poco prima della corda
  const ahead = 10 + v * 0.55;
  const ia = ((Math.round((sNow + ahead + 8) / T.ds) % T.N) + T.N) % T.N;
  let latT = Math.max(-3.6, Math.min(3.6, T.curv[ia] * 260));
  // avversario davanti e vicino: si sposta dalla parte con più spazio
  if (opp) {
    let ds = opp.s - sNow;
    if (ds < -T.length / 2) ds += T.length;
    if (ds > T.length / 2) ds -= T.length;
    if (ds > -3 && ds < 26 && Math.abs(opp.lat - latT) < 2.8) latT = opp.lat > 0 ? opp.lat - 3.4 : opp.lat + 3.4;
    latT = Math.max(-ROAD_W / 2 + 1.3, Math.min(ROAD_W / 2 - 1.3, latT));
  }
  const P = pointAt(T, sNow + ahead, latT);
  const dx = P.x - c.x, dz = P.z - c.z;
  const want = Math.atan2(-dz, dx);
  let err = want - c.h; err = Math.atan2(Math.sin(err), Math.cos(err));
  out.steer = Math.max(-1, Math.min(1, err * 2.6));
  // fuori pista o di traverso: rallenta e raddrizza
  if (v > target + 0.8) { out.throttle = 0; out.brake = Math.min(1, (v - target) / 5); }
  else { out.brake = 0; out.throttle = v > target - 2 ? 0.5 : 1; }
  // boost sul rettilineo, se c'è carica e la curva è lontana
  out.boost = c.charge > 0.55 && target > 70 && v > 25 && Math.abs(err) < 0.08;
  // bloccata contro il muro o girata: retromarcia breve
  if (Math.abs(err) > 1.6 && v < 3) { out.throttle = 0; out.brake = 1; out.steer = -out.steer; }
  out.tune = L.tune;
  return out;
}
