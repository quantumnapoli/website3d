// Fisica della pista: nessuna dipendenza da three.js o dal DOM, così la stessa sala gira
// a schermo, nei tiri «del banco» fuori scena e nei test con node.
import { LETTERE, ALTEZZA } from './lettere.js';

export const PASSO = 1 / 120;
export const PISTA = { mezza: 7.1, canale: 2.5, fondo: -17.4, inizio: 9, fallo: -3.4 };
export const PALLA = { r: 1.2, massa: 30, casa: [0, 1.2, 0] };
export const SPESSORE = 0.66;
const BORDO = PISTA.mezza + PISTA.canale; // ±8,65
const BUCA = -21.2;

/* ---------- il birillo vero: profilo regolamentare in centimetri [altezza, raggio] ----------
   Nei titoli si scrive «|»: completa a dieci i titoli più corti e vale come una lettera. */
export const BIRILLO = '|', ALTO_BIRILLO = 2.36;
const CM = ALTO_BIRILLO / 38.1;
export const PROFILO = [[0, 2.45], [0.35, 2.75], [1.9, 3.55], [5.7, 4.97], [8.6, 5.75], [11.4, 6.05], [14.9, 5.8], [18.4, 4.95], [21.9, 3.62], [24, 2.85], [25.8, 2.38], [27.8, 2.28], [29.8, 2.45], [32.2, 2.98], [34.3, 3.23], [36, 3.02], [37.2, 2.35], [37.9, 1.2], [38.1, 0]].map(([y, r]) => [y * CM, r * CM]);
const anelli = (da, a, s = 1, giu = 0) => { const v = []; for (const [y, r] of PROFILO) if (y >= da * CM - 1e-6 && y <= a * CM + 1e-6) for (let i = 0; i < 12; i++) v.push(Math.cos(i * Math.PI / 6) * r * s, (y - giu) * s, Math.sin(i * Math.PI / 6) * r * s); return new Float32Array(v); };
const TRATTI = [[0, 18.4], [18.4, 25.8], [25.8, 38.1]];
const G_BIRILLO = { w: 0.8, base: [-0.15, 0.15], cx: 0, area: 1.1 };
const glifo = (ch) => (ch === BIRILLO ? G_BIRILLO : LETTERE[ch]);

/* ---------- formazioni ---------- */
const larg = (ch) => (ch === ' ' ? 0.34 : glifo(ch).w);
/** z del vertice, spazio tra le lettere, pendenza del cuneo, rotazione verso il centro */
function fila(testo, z, gap, cuneo = 0, gira = 0) {
  const L = [...testo], tot = L.reduce((t, c) => t + larg(c), 0) + gap * (L.length - 1), out = [];
  let x = -tot / 2;
  for (const ch of L) {
    const cx = x + larg(ch) / 2;
    x += larg(ch) + gap;
    if (ch !== ' ') out.push({ ch, x: cx, z: z - Math.abs(cx) * cuneo, ry: -gira * Math.max(-1, Math.min(1, cx / 1.2)) });
  }
  return out;
}
const passo = (testo, z, p) => [...testo].map((ch, i) => ({ ch, x: (i - (testo.length - 1) / 2) * p, z, ry: 0 }));
/** titolo.righe: la prima riga è la più lontana, così si legge dall'alto in basso. */
export function disponi(titolo, tipo) {
  if (tipo === 'triangolo') { // il triangolo regolamentare 4-3-2-1
    const L = titolo.righe.join('').replace(/ /g, ''), p = 1.95, d = 2, z = -10.2;
    return [...passo(L.slice(0, 4), z - 3 * d, p), ...passo(L.slice(4, 7), z - 2 * d, p), ...passo(L.slice(7, 9), z - d, p), ...passo(L.slice(9), z, p)];
  }
  // in orizzontale il titolo sta su una riga sola, sempre leggibile, ma ogni volta schierato in modo diverso
  const L = titolo.larga ?? titolo.righe.join(titolo.stacco ?? ' '), riga = (z, gap = 0) => fila(L, z, gap), con = (f, apri) => Object.assign(f, { apri: titolo.apri?.[tipo] ?? apri }); // ogni parola pesa diverso: l'apertura si tara titolo per titolo
  if (tipo === 'punta') return con(fila(L, -9.4, 0, titolo.cuneo ?? 0.86, 0.24), 0.7); // a cuneo verso chi tira
  if (tipo === 'scala' || tipo === 'scala2') { // in diagonale, come una fila di domino
    const s = tipo === 'scala' ? 1 : -1, f = riga(0), x0 = Math.min(...f.map((o) => s * o.x));
    return con(f.map((o) => ({ ...o, z: -9 - (s * o.x - x0) * 0.45, ry: s * 0.26 })), 0.92);
  }
  // in verticale due righe, la prima parola dietro e ben staccata
  const r = titolo.righe.length > 1 ? titolo.righe : titolo.spezza;
  return con([...fila(r[0], -13.9, 0.06, 0.12, 0.05), ...fila(r[1], -9.6, 0.06, 0.3, 0.1)], 0.15);
}

/* ---------- numeri casuali ripetibili (i tiri del banco) ---------- */
export function seme(a) {
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export function tiroDelBanco(rnd = Math.random) {
  const x = (rnd() - 0.5) * 1.6;
  return { x, ang: -x * 0.05 + (rnd() - 0.5) * 0.09, vel: 15 + rnd() * 5, giro: (rnd() - 0.5) * 1.3 };
}

const su = (q) => 1 - 2 * (q.x * q.x + q.z * q.z); // componente y dell'asse verticale della lettera

export class Sala {
  constructor(R) {
    this.R = R;
    const w = this.world = new R.World({ x: 0, y: -17, z: 0 });
    w.timestep = PASSO;
    w.numSolverIterations = 8;
    this.eventi = new R.EventQueue(true);
    this.t = 0; this.lettere = []; this.palla = null; this.rastrello = null;
    const box = (hx, hy, hz, x, y, z, fr = 0.35, re = 0.2, rot) => {
      const d = R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setFriction(fr).setRestitution(re);
      if (rot) d.setRotation(rot);
      return w.createCollider(d);
    };
    const { mezza, canale, fondo, inizio } = PISTA, lz = (inizio - fondo) / 2, cz = (inizio + fondo) / 2;
    this.pista = box(mezza, 1, lz, 0, -1, cz, 0.32, 0.25);
    for (const s of [-1, 1]) {
      box(canale / 2, 0.5, lz, s * (mezza + canale / 2), -1.08, cz, 0.2, 0.1); // fondo del canale
      box(0.5, 0.75, lz, s * (BORDO + 0.5), -0.35, cz, 0.3, 0.2); // cordolo
      box(0.3, 6, 7.2, s * (BORDO + 0.42), 6, -14.8, 0.2, 0.35); // paratia attorno alle lettere
    }
    box(BORDO, 0.5, 2.5, 0, -4.2, -19.8, 0.9, 0.05); // fondo della buca
    box(BORDO, 5, 0.5, 0, 0, BUCA - 0.5, 0.6, 0.12); // tenda
    box(12, 6, 0.4, 0, 4.5 + 6, fondo - 0.6, 0.4, 0.3); // facciata sopra l'apertura
    // braccio spazzatore (cinematico)
    const rb = this.rastrello = w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, 9, -8.6));
    w.createCollider(R.ColliderDesc.cuboid(mezza - 0.05, 0.8, 0.16).setTranslation(0, 0.86, 0).setFriction(0.3), rb);
    for (const s of [-1, 1]) w.createCollider(R.ColliderDesc.cuboid(canale / 2 - 0.05, 1.05, 0.16).setTranslation(s * (mezza + canale / 2), 0.55, 0).setFriction(0.3), rb);
    // palla
    this.palla = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...PALLA.casa).setCcdEnabled(true).setAngularDamping(0.1).setLinearDamping(0.01));
    this.collPalla = w.createCollider(R.ColliderDesc.ball(PALLA.r).setMass(PALLA.massa).setFriction(0.12).setRestitution(0.3).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS), this.palla);
    this.palla.setEnabled(false);
    this.tiro = null;
  }

  /** Toglie le lettere e mette in piedi quelle della formazione. */
  componi(formazione) {
    for (const l of this.lettere) this.world.removeRigidBody(l.b);
    this.lettere = formazione.map((f) => this.#lettera(f));
    this.apri = formazione.apri ?? 0.05; this.catena = 0; // quanto le lettere colpite scartano di lato
    this.tiro = null; this.rastrelloA(9, -8.6, true);
  }

  #lettera(f) {
    const { R, world } = this, G = glifo(f.ch), vero = f.ch === BIRILLO;
    const b = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(f.x, 0, f.z)
      .setRotation({ x: 0, y: Math.sin(f.ry / 2), z: 0, w: Math.cos(f.ry / 2) }).setCcdEnabled(true).setAngularDamping(0.35).setLinearDamping(0.04));
    const h = SPESSORE / 2;
    for (const p of vero ? TRATTI : G.pezzi) {
      let v;
      if (vero) v = anelli(...p);
      else { v = new Float32Array(p.length * 6); p.forEach(([x, y], i) => v.set([x, y, h, x, y, -h], i * 6)); }
      const d = R.ColliderDesc.convexHull(v);
      if (!d) continue;
      world.createCollider(d.setDensity(0).setFriction(0.26).setRestitution(0.57).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS), b);
    }
    const m = 1.1 + G.area * 0.42, w = G.w, A = ALTEZZA;
    const cb = Math.min(Math.max(G.cx, G.base[0] + 0.1), G.base[1] - 0.1);
    b.setAdditionalMassProperties(m, { x: cb, y: A * 0.57, z: 0 },
      { x: m * (A * A + SPESSORE ** 2) / 11, y: m * (w * w + SPESSORE ** 2) / 10, z: m * (A * A + w * w) / 11 }, { x: 0, y: 0, z: 0, w: 1 }, false);
    b.sleep();
    return { ch: f.ch, b, posto: f, giu: false, viva: true };
  }

  /** Gli oggetti che galleggiano attorno al titolo: da qui in poi hanno peso, cadono e partecipano all'urto. Non contano nel punteggio. */
  sgancia(oggetti) {
    const { R, world } = this, C = R.ColliderDesc;
    this.togliOggetti();
    this.oggetti = oggetti.map(({ tipo, s = 1, p, q, v, w }) => {
      const b = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p.x, p.y, p.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }).setLinvel(v.x, v.y, v.z).setAngvel(w)
        .setLinearDamping(tipo === 'palloncino' ? 1.1 : 0.05).setAngularDamping(0.4).setGravityScale(tipo === 'palloncino' ? -0.42 : 1).setCcdEnabled(tipo !== 'palloncino'));
      const forme = tipo === 'birillo' ? TRATTI.map((k) => C.convexHull(anelli(...k, s, ALTO_BIRILLO * 0.44)))
        : tipo === 'palla' ? [C.ball(s)] : tipo === 'palloncino' ? [C.ball(s * 0.95)]
        : tipo === 'scarpa' ? [C.cuboid(1.02 * s, 0.17 * s, 0.4 * s).setTranslation(0, 0.17 * s, 0), C.cuboid(0.5 * s, 0.42 * s, 0.32 * s).setTranslation(-0.45 * s, 0.45 * s, 0)]
        : [C.cuboid(0.62 * s, 0.62 * s, 0.13 * s)]; // stella
      const m = { birillo: 1.7, palla: 9, scarpa: 1.6, stella: 0.7, palloncino: 0.15 }[tipo] * s ** 2 / forme.length;
      for (const f of forme) world.createCollider(f.setMass(m).setFriction(0.35).setRestitution(tipo === 'palla' ? 0.35 : 0.5), b);
      return b;
    });
  }
  togliOggetti() { for (const b of this.oggetti ?? []) this.world.removeRigidBody(b); this.oggetti = []; }

  pallaA(x, z = 0) {
    this.palla.setEnabled(true);
    this.palla.setTranslation({ x, y: PALLA.r, z }, true);
    this.palla.setLinvel({ x: 0, y: 0, z: 0 }, true); this.palla.setAngvel({ x: 0, y: 0, z: 0 }, true);
  }

  /** x: partenza, ang: direzione (rad, + a destra), vel: u/s, giro: -1..1 effetto (+ a destra). */
  tira({ x = 0, z = null, ang = 0, vel = 15, giro = 0 }) {
    const p = this.palla;
    const zz = z ?? p.translation().z;
    p.setEnabled(true); p.setTranslation({ x, y: PALLA.r, z: zz }, true);
    const vx = Math.sin(ang) * vel, vz = -Math.cos(ang) * vel;
    p.setLinvel({ x: vx, y: 0, z: vz }, true);
    p.setAngvel({ x: vz / PALLA.r, y: 0, z: -vx / PALLA.r - giro * 6 }, true);
    this.tiro = { giro, t: 0, impatto: null, forza: 0, quiete: 0, fine: false, canale: false, vel };
  }

  /** Un passo fisso. Restituisce true quando il tiro si è assestato. */
  passo() {
    const { world, tiro, palla } = this;
    if (tiro && !tiro.fine) {
      tiro.t += PASSO;
      const p = palla.translation();
      if (!tiro.impatto && Math.abs(p.x) < PISTA.mezza) {
        // olio nella prima metà, legno asciutto nella seconda: l'effetto morde tardi, come in pista vera
        const k = Math.min(1, Math.max(0, (PISTA.fallo - p.z) / 6));
        if (k > 0 && p.z > -17) palla.applyImpulse({ x: tiro.giro * 13 * k * PALLA.massa * PASSO, y: 0, z: 0 }, true);
      }
      if (!tiro.canale && Math.abs(p.x) > PISTA.mezza && p.y < PALLA.r - 0.2 && !tiro.impatto) tiro.canale = true;
    }
    world.step(this.eventi);
    this.t += PASSO;
    this.eventi.drainCollisionEvents((a, b, on) => {
      if (!on || !tiro) return;
      if (this.catena && tiro.impatto && a !== this.collPalla.handle && b !== this.collPalla.handle) { this.#passaparola(a, b); return; }
      const altro = a === this.collPalla.handle ? b : b === this.collPalla.handle ? a : null;
      const par = altro === null ? null : world.getCollider(altro)?.parent();
      const i = par ? this.lettere.findIndex((l) => l.b.handle === par.handle) : -1;
      if (i < 0) return;
      const v = palla.linvel(), forza = Math.hypot(v.x, v.z), l = this.lettere[i];
      if (!tiro.impatto) { tiro.impatto = tiro.t; tiro.forza = Math.min(1, forza / 17); if (Math.abs(palla.translation().x) > 1.7) this.catena = 0; }
      // la palla prende le lettere sotto il baricentro: oltre alla botta c'è una leva che le alza da terra
      if (!l.colpita && forza > 4) { l.colpita = true; const m = l.b.mass(), k = 0.2 + 0.16 * ((i * 7) % 5) / 4;
        const p = l.b.translation(), lato = Math.sign(p.x + 1e-3 - palla.translation().x);
        l.volo = tiro.t + (this.catena ? 0.13 : 0.2);
        l.b.applyImpulse({ x: lato * m * forza * this.apri, y: m * forza * k, z: 0 }, true); l.b.applyTorqueImpulse({ x: m * forza * 0.13, y: m * forza * 0.05 * (i % 2 ? 1 : -1), z: 0 }, true); }
    });
    if (!tiro || tiro.fine) return false;
    // passato l'urto alla vicina, la lettera viene lanciata in alto, verso il centro e verso chi guarda
    const K = this.catena ? 1 : 0.65; this.lettere.forEach((l, i) => { if (!l.volo || tiro.t < l.volo) return; l.volo = 0; const m = l.b.mass(), v = l.b.linvel(), x = l.b.translation().x;
      l.b.applyImpulse({ x: m * K * (-v.x - x * (0.75 + 0.2 * (i % 3))), y: m * K * (3.6 + (i * 3) % 4 - v.y * 0.6), z: m * K * (-v.z * 0.7 + 2.6 + (i * 5) % 6) }, true); });
    // quiete: niente si muove più sulla pista
    const p = palla.translation(), vp = palla.linvel();
    const pallaVia = p.y < -1.5 || p.z < -18 || Math.hypot(vp.x, vp.y, vp.z) < 0.15 || (tiro.canale && p.z < -16);
    let mosso = !pallaVia;
    for (const l of this.lettere) {
      if (!l.viva || l.b.isSleeping() || !l.b.isEnabled()) continue;
      const q = l.b.translation(); if (q.y < -1.2) continue;
      const v = l.b.linvel(), a = l.b.angvel();
      if (Math.hypot(v.x, v.y, v.z) + 0.4 * Math.hypot(a.x, a.y, a.z) > 0.25) { mosso = true; break; }
    }
    tiro.quiete = mosso ? 0 : tiro.quiete + PASSO;
    if (tiro.quiete > 0.3 || tiro.t > (tiro.impatto ? tiro.impatto + 5.5 : 7)) { tiro.fine = true; return true; }
    return false;
  }

  /** Solo al primo tiro della visita: chi è travolto da una vicina riceve anche lui un po' di leva, così la fila viene giù a catena. */
  #passaparola(a, b) {
    const di = (h) => { const q = this.world.getCollider(h)?.parent(); return q ? this.lettere.find((l) => l.b.handle === q.handle) : null; };
    let da = di(a), su2 = di(b); if (!da || !su2 || da === su2) return; if (!da.colpita) [da, su2] = [su2, da];
    if (!da.colpita || su2.colpita) return;
    const v = da.b.linvel(), f = Math.hypot(v.x, v.z); if (f < 1.2) return; su2.colpita = true; su2.volo = this.tiro.t + 0.13;
    const m = su2.b.mass(), lato = Math.sign(su2.b.translation().x - da.b.translation().x) || 1, k = this.catena * Math.max(f, 5);
    su2.b.applyImpulse({ x: lato * m * k * 0.7, y: m * k * 0.5, z: -m * k * 0.35 }, true); su2.b.applyTorqueImpulse({ x: -m * k * 0.3, y: lato * m * k * 0.1, z: -lato * m * k * 0.15 }, true);
  }

  /** Aggiorna lo stato in piedi / a terra. Restituisce quante sono cadute con questo tiro. */
  conta() {
    let n = 0;
    for (const l of this.lettere) {
      if (!l.viva || l.giu) continue;
      if (this.caduta(l)) { l.giu = true; n++; }
    }
    return n;
  }
  caduta(l) { const p = l.b.translation(); return l.giu || su(l.b.rotation()) < 0.78 || p.y < -0.25; }
  get inPiedi() { return this.lettere.filter((l) => l.viva && !l.giu); }

  rastrelloA(y, z, subito = false) {
    if (subito) this.rastrello.setTranslation({ x: 0, y, z }, true);
    this.rastrello.setNextKinematicTranslation({ x: 0, y, z });
  }
  /** Le lettere in piedi escono dalla simulazione mentre il raccoglitore le tiene. */
  solleva() { for (const l of this.inPiedi) { const p = l.b.translation(); l.presa = { x: p.x, z: p.z, q: raddrizza(l.b.rotation()) }; l.b.setEnabled(false); } }
  posa() {
    for (const l of this.lettere) if (l.presa) {
      l.b.setTranslation({ x: l.presa.x, y: 0, z: l.presa.z }, false); l.b.setRotation(l.presa.q, false);
      l.b.setLinvel({ x: 0, y: 0, z: 0 }, false); l.b.setAngvel({ x: 0, y: 0, z: 0 }, false);
      l.b.setEnabled(true); l.b.sleep(); l.presa = null;
    }
  }
  /** Dove far calare il braccio: davanti a tutto quello che è rimasto sulla pista. */
  frontale(tutte) {
    let z = -7.6;
    for (const l of this.lettere) if (l.viva && (l.giu || tutte)) { const p = l.b.translation(); if (p.y > -1) z = Math.max(z, p.z + 2); }
    for (const b of this.oggetti ?? []) { const p = b.translation(); if (p.y > -1 && p.y < 3 && p.z < 1.6) z = Math.max(z, p.z + 1.6); }
    const p = this.palla.translation(); if (this.palla.isEnabled() && p.y > -1) z = Math.max(z, p.z + 1.4);
    return Math.min(z, 3);
  }
  /** Le cadute, ormai nella buca, spariscono. */
  svuota() {
    for (const l of this.lettere) if (l.giu && l.viva) { l.viva = false; l.b.setEnabled(false); }
    this.palla.setEnabled(false);
  }
  libera() { this.world.free(); this.eventi.free(); }
}
const raddrizza = (q) => { const n = Math.hypot(q.y, q.w) || 1; return { x: 0, y: q.y / n, z: 0, w: q.w / n }; };

/** Spazzata: posizione del braccio e del raccoglitore al tempo t (secondi), usata da scena e test. */
export const SPAZZATA = { durata: 4.4, cala: 0.45, presa: 1, su: 1.55, via: 1.35, fondo: 2.45, ritorno: 3, posa: 3.65, molla: 3.8 };
export const BECCO = { alto: 15, presa: 4.5, su: 8.2 }; // quota della trave del raccoglitore
const liscia = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
/** z0: dove cala il braccio (davanti alla lettera caduta più vicina a chi tira). */
export function fasi(t, z0 = -7, porta = true) {
  const S = SPAZZATA, corsa = z0 + 19;
  let trave = BECCO.alto;
  if (porta) trave += (BECCO.presa - BECCO.alto) * liscia(0.3, S.presa, t) + (BECCO.su - BECCO.presa) * liscia(S.presa + 0.05, S.su, t) + (BECCO.presa - BECCO.su) * liscia(S.ritorno - 0.05, S.posa, t);
  else trave += (BECCO.presa - BECCO.alto) * liscia(S.fondo + 0.1, S.posa, t);
  trave += (BECCO.alto - BECCO.presa) * liscia(S.molla, S.durata, t);
  return { braccioY: 9 - 9 * liscia(0, S.cala, t) + 9 * liscia(S.ritorno, S.posa, t), braccioZ: z0 - corsa * liscia(S.via, S.fondo, t) + corsa * liscia(S.fondo + 0.05, S.ritorno, t), trave };
}
