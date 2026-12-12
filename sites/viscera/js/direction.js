// VISCERA — regia: battute, finestre delle scene, camere.
// Sta tutta qui (ed è caricata subito) perché la camera deve essere funzione pura di p anche quando la
// scena di una battuta non è ancora arrivata dalla rete: i moduli pesanti si caricano dopo, la regia no.
//
// Quattro spazi, ognuno con la propria camera:
//   organism  → hero, origine cellulare, ecosistemi, editor del DNA, finale
//   molecular → dentro la cellula: elica e reticolo
//   tunnel    → il tessuto: un giroide attraversato in volo
//   membrane  → la membrana che si ferisce e si richiude
// I passaggi tra spazi sono tagli nascosti nel "mezzo" (schermo pieno di citoplasma) oppure brevi
// dissolvenze incrociate tra due inquadrature composte per coincidere.
import * as THREE from 'three';
import { CameraRig, track, seg, clamp01, smooth, quality } from '../_shared/engine/vol3/index.js';

/** Percorso del tunnel: la stessa funzione vive in GLSL (TUNNEL_PATH) e deve restare identica. */
export const tunnelPath = (z) => [
  Math.sin(z * 0.21) * 1.3 + Math.sin(z * 0.13 + 1) * 0.7,
  Math.cos(z * 0.17) * 1.0 + Math.sin(z * 0.09) * 0.4,
];
export const TUNNEL_PATH = /* glsl */ `
vec2 path(float z){ return vec2(sin(z * .21) * 1.3 + sin(z * .13 + 1.) * .7, cos(z * .17) + sin(z * .09) * .4); }
`;
export const TUNNEL = { z0: 0, z1: 40, cap: 44 };

export function createDirection(timeline, stage) {
  const range = (id) => timeline.range(id);
  /** p globale di un punto locale (0..1) dentro una battuta. */
  const P = (id, local) => { const [a, b] = range(id); return a + (b - a) * local; };
  const portrait = () => stage.size.aspect < 0.8;

  // ── finestre delle scene ────────────────────────────────────────────────────────────────────────
  const T1 = P('origine', 0.93);                             // organismo → molecole (taglio nel mezzo)
  const T2 = P('molecole', 0.9);                             // molecole → tunnel (taglio nel mezzo)
  const T3 = [P('tessuti', 0.9), P('rigenera', 0.05)];       // tunnel → membrana (dissolvenza)
  const T4 = [P('rigenera', 0.9), P('ecosistemi', 0.07)];    // membrana → ecosistema (dissolvenza)

  const out = { a: 'organism', b: null, mix: 0, main: 'organism' };
  function plan(p) {
    out.b = null; out.mix = 0;
    if (p < T1) out.a = 'organism';
    else if (p < T2) out.a = 'molecular';
    else if (p < T3[0]) out.a = 'tunnel';
    else if (p < T3[1]) { out.a = 'tunnel'; out.b = 'membrane'; out.mix = smooth((p - T3[0]) / (T3[1] - T3[0])); }
    else if (p < T4[0]) out.a = 'membrane';
    else if (p < T4[1]) { out.a = 'membrane'; out.b = 'organism'; out.mix = smooth((p - T4[0]) / (T4[1] - T4[0])); }
    else out.a = 'organism';
    out.main = out.b && out.mix > 0.5 ? out.b : out.a;
    return out;
  }

  // ── camere ──────────────────────────────────────────────────────────────────────────────────────
  const mk = () => new THREE.PerspectiveCamera(30, stage.size.aspect, 0.05, 400);
  const cams = { organism: mk(), molecular: mk(), tunnel: mk(), membrane: mk() };
  stage.onResize((s) => { for (const k in cams) { cams[k].aspect = s.aspect; cams[k].updateProjectionMatrix(); } });

  const F = 26;
  // In verticale il rig allarga il campo per conservare quello orizzontale: qui lo fa poco (fitAmount 0.3,
  // circa 43° al posto di 26°) e le chiavi "m" avvicinano la camera, così l'organismo resta grande senza
  // la prospettiva spinta di un grandangolo.
  const organismRig = new CameraRig(cams.organism, [
    { p: 0, pos: [0, 0, 19], target: [0, 0, 0], fov: F, hold: true, m: { pos: [0, 0, 15.5] } },
    { p: P('hero', 0.6), pos: [2.4, 0.8, 21], target: [0, 0, 0], fov: F, m: { pos: [1.4, 0.7, 17.5] } },
    { p: P('hero', 1), pos: [6, 1.8, 22], target: [0, 0, 0], fov: F, m: { pos: [3.4, 1.4, 20] } },
    { p: P('origine', 0.34), pos: [-8, 3, 23], target: [0, 0, 0], fov: F, m: { pos: [-4.5, 2.2, 21.5] } },
    { p: P('origine', 0.62), pos: [-10.5, 1.4, 12], target: [0, 0, 0], fov: F + 4 },
    { p: P('origine', 0.8), pos: [-5.2, 0.5, 4.6], target: [0, 0, 0], fov: F + 10 },
    { p: P('origine', 0.9), pos: [-2.1, 0.1, 1.8], target: [0, 0, 0], fov: F + 14 },
    { p: T1, pos: [-1, 0, 0.9], target: [0, 0, 0], fov: F + 14, hold: true },
    // dopo la membrana: campo largo sull'ecosistema, poi l'organismo per l'editor, poi il logo
    { p: T4[0], pos: [0, 5, 120], target: [0, 0, 0], fov: F, hold: true },
    { p: P('ecosistemi', 0.35), pos: [-16, 7, 84], target: [0, 0, 0], fov: F },
    { p: P('ecosistemi', 0.75), pos: [-12, 5, 56], target: [0, 0, 0], fov: F },
    { p: P('dna', 0.13), pos: [0, 0.8, 22], target: [0, 0, 0], fov: F, m: { pos: [0, 0.8, 24] } },
    { p: P('dna', 0.55), pos: [3.2, 1, 21.5], target: [0, 0, 0], fov: F, m: { pos: [3, 1, 23.5] } },
    { p: P('dna', 0.95), pos: [0, 0.6, 22], target: [0, 0, 0], fov: F, m: { pos: [0, 0.6, 24] } },
    { p: P('finale', 0.3), pos: [0, 0, 24], target: [0, 0, 0], fov: F, m: { pos: [0, 0, 33] } },
    { p: 1, pos: [0, 0, 27], target: [0, 0, 0], fov: F, hold: true, m: { pos: [0, 0, 39] } },
  ], { parallax: [0.9, 0.55], parallaxTarget: 0.15, fitAmount: 0.3 });

  // Hero: l'organismo deve dominare a qualunque stadio (una cellula all'apertura, quattro dopo pochi secondi,
  // una decina scorrendo). Finché dura l'hero la distanza della camera non viene dalle chiavi ma dall'ingombro
  // dell'organismo (fit.R, aggiornato dalla scena con un ritardo morbido): il suo diametro occupa circa metà
  // dell'altezza della finestra, oppure il 62% della larghezza quando la finestra è stretta. Verso la fine
  // dell'hero il peso scende a zero e tornano a valere le chiavi.
  const fit = { R: 1 };
  const fitW = track([{ p: 0, v: 1 }, { p: P('hero', 0.3), v: 1 }, { p: P('hero', 1), v: 0 }]);
  const FIT_H = 0.54, FIT_W = 0.62;

  // spostamento dell'inquadratura in frazioni di schermo (x destra, y alto): tiene il soggetto dove serve
  // al testo. Desktop: composizione laterale; verticale: soggetto in alto, testi e comandi sotto il pollice.
  const offD = track([
    { p: 0, v: [0, 0.1] }, { p: P('hero', 0.6), v: [0.03, 0.09] }, { p: P('hero', 1), v: [0.1, 0.03] }, { p: P('origine', 0.4), v: [0.17, 0] },
    { p: P('origine', 0.72), v: [0, 0] }, { p: T4[0], v: [0, 0] }, { p: P('ecosistemi', 0.4), v: [0.16, 0.04] },
    // l'organismo resta a destra finché il testo dell'ecosistema è leggibile, poi passa a sinistra per l'editor
    { p: P('ecosistemi', 0.8), v: [0.16, 0.04] },
    { p: P('dna', 0.13), v: [-0.17, 0.02] }, { p: P('dna', 0.95), v: [-0.17, 0.02] }, { p: P('finale', 0.28), v: [0, 0.03] }, { p: 1, v: [0, 0.03] },
  ]);
  const offM = track([
    { p: 0, v: [0, 0.1] }, { p: P('hero', 1), v: [0, 0.14] }, { p: P('origine', 0.4), v: [0, 0.17] },
    { p: P('origine', 0.72), v: [0, 0] }, { p: T4[0], v: [0, 0] }, { p: P('ecosistemi', 0.4), v: [0, 0.14] },
    { p: P('dna', 0.13), v: [0, 0.2] }, { p: P('dna', 0.95), v: [0, 0.2] }, { p: P('finale', 0.28), v: [0, 0.05] }, { p: 1, v: [0, 0.05] },
  ]);
  // orizzontale da telefono: poco spazio in altezza, il soggetto sta a sinistra e i comandi a destra
  const offL = track([
    { p: 0, v: [0.22, 0.02] }, { p: P('hero', 1), v: [0.22, 0] }, { p: P('origine', 0.4), v: [0.2, 0] },
    { p: P('origine', 0.72), v: [0, 0] }, { p: T4[0], v: [0, 0] }, { p: P('ecosistemi', 0.4), v: [0.18, 0] },
    { p: P('dna', 0.13), v: [-0.24, 0] }, { p: P('dna', 0.95), v: [-0.24, 0] }, { p: P('finale', 0.28), v: [0, 0.1] }, { p: 1, v: [0, 0.22] },
  ]);

  // la camera vola parallela all'elica, poco sopra e di lato: il filamento entra grande dal bordo sinistro
  // in basso e fugge verso il centro, la metà destra resta al reticolo e al testo. In verticale la camera
  // passa sotto l'asse: l'elica occupa la parte alta, il testo sta in basso.
  const molecularRig = new CameraRig(cams.molecular, [
    { p: T1, pos: [-7.5, 3, -4], target: [-6.4, 2.6, 12], fov: 38, hold: true },
    { p: P('molecole', 0.3), pos: [-6.2, 2.3, 8], target: [-5.6, 2.5, 23], fov: 36, m: { pos: [0.9, -4.5, 7], target: [0.5, -5.5, 22], fov: 38 } },
    { p: P('molecole', 0.55), pos: [-5.8, 2.1, 20], target: [-5.3, 2.4, 35], fov: 34, m: { pos: [0.7, -4.3, 19], target: [0.4, -5.3, 34], fov: 36 } },
    { p: P('molecole', 0.78), pos: [-6.2, 2.4, 33], target: [-5.2, 2.5, 48], fov: 38, m: { pos: [0.9, -4.4, 32], target: [0.5, -5.2, 47], fov: 38 } },
    { p: T2, pos: [-9, 3.4, 42], target: [-4, 2, 58], fov: 44, hold: true },
  ], { parallax: [0.35, 0.22], parallaxTarget: 0.2 });

  const membraneRig = new CameraRig(cams.membrane, [
    { p: T3[0], pos: [0, 0, 1.5], target: [0, 0, 0], fov: 40, hold: true },
    { p: P('rigenera', 0.22), pos: [0.5, 0.25, 3.3], target: [0.1, 0, 0], fov: 40 },
    { p: P('rigenera', 0.55), pos: [-0.7, -0.35, 3.7], target: [-0.2, 0.05, 0], fov: 40 },
    { p: P('rigenera', 0.84), pos: [0.4, 0.1, 4.4], target: [0, 0, 0], fov: 40 },
    { p: T4[0], pos: [0, -0.6, 8], target: [0, 0, 0], fov: 38 },
    { p: T4[1], pos: [0, -3, 64], target: [0, 0, 0], fov: 30, hold: true },
  ], { parallax: [0.14, 0.09], parallaxTarget: 0.4 });

  const tunnelZ = (p) => TUNNEL.z0 + (TUNNEL.z1 - TUNNEL.z0) * seg(p, T2, T3[1], (t) => 1 - Math.pow(1 - t, 1.6));
  const va = new THREE.Vector3(), vb = new THREE.Vector3();
  function tunnelCamera(p, pointer) {
    const c = cams.tunnel;
    const z = tunnelZ(p);
    const a = tunnelPath(z), b = tunnelPath(z + 2.6), d = tunnelPath(z + 0.6), e = tunnelPath(z - 0.6);
    va.set(a[0] + pointer.sx * 0.12, a[1] + pointer.sy * 0.08, z);
    vb.set(b[0] + pointer.sx * 0.3, b[1] + pointer.sy * 0.2, z + 2.6);
    c.position.copy(va);
    c.up.set(0, 1, 0);
    c.lookAt(vb);
    // banking: la camera si inclina nella curva (derivata laterale del percorso)
    c.rotateZ(Math.max(-0.3, Math.min(0.3, -(d[0] - e[0]) * 0.55)));
    const fov = portrait() ? 82 : 64;
    if (Math.abs(c.fov - fov) > 0.01) { c.fov = fov; c.updateProjectionMatrix(); }
    c.clearViewOffset();
  }

  const zero = { sx: 0, sy: 0 };
  /** Aggiorna la camera di uno spazio al progresso p. */
  function camera(name, p, dt, pointer) {
    const c = cams[name];
    const ptr = stage.motion < 1 ? zero : pointer;
    if (name === 'tunnel') tunnelCamera(p, ptr);
    else {
      (name === 'organism' ? organismRig : name === 'molecular' ? molecularRig : membraneRig).update(p, dt, ptr);
      if (name === 'organism') {
        const w = fitW(p);
        if (w > 0) {
          const D = fit.R / (Math.tan((c.fov * Math.PI) / 360) * Math.min(FIT_H, FIT_W * stage.size.aspect));
          c.position.multiplyScalar(1 + (D / c.position.length() - 1) * w);
        }
        const o = (portrait() ? offM : stage.size.aspect > 1.9 && quality.coarse ? offL : offD)(p);
        const W = stage.size.w, H = stage.size.h;
        if (o[0] || o[1]) c.setViewOffset(W, H, -o[0] * W, o[1] * H, W, H); else c.clearViewOffset();
      }
    }
    c.updateMatrixWorld();
    return c;
  }

  // ── tracce di scena ─────────────────────────────────────────────────────────────────────────────
  // larghezza reale del campo inquadrato (in metri, fittizia come ogni lettura dello strumento): guida
  // la barra di scala e l'ingrandimento del mirino. Interpolata in logaritmo.
  const fieldLog = track([
    { p: 0, v: Math.log10(160e-6) }, { p: P('hero', 1), v: Math.log10(90e-6) }, { p: P('origine', 0.6), v: Math.log10(40e-6) },
    { p: P('origine', 0.9), v: Math.log10(3e-6) }, { p: T1, v: Math.log10(120e-9) }, { p: P('molecole', 0.5), v: Math.log10(30e-9) },
    { p: T2, v: Math.log10(400e-9) }, { p: P('tessuti', 0.12), v: Math.log10(900e-6) }, { p: P('tessuti', 0.9), v: Math.log10(600e-6) },
    { p: P('rigenera', 0.1), v: Math.log10(70e-6) }, { p: P('rigenera', 0.85), v: Math.log10(90e-6) }, { p: P('ecosistemi', 0.1), v: Math.log10(8e-3) },
    { p: P('ecosistemi', 0.8), v: Math.log10(3e-3) }, { p: P('dna', 0.13), v: Math.log10(60e-6) }, { p: 1, v: Math.log10(70e-6) },
  ], 'smooth');

  // finale: ciò che la chiusura chiede all'organismo (più luce nella forma definitiva, dilatazione,
  // dissoluzione). Sta nella regia perché deve valere anche prima che il modulo delle particelle sia arrivato.
  const fin = { dissolve: 0, expand: 0, glow: 1, x: 0 };
  const f0 = P('finale', 0);
  function finaleState(p) {
    const x = clamp01((p - f0) / (1 - f0));
    fin.x = x;
    fin.glow = 1 + 1.2 * seg(x, 0, 0.08);
    fin.expand = seg(x, 0.02, 0.23);
    fin.dissolve = seg(x, 0.06, 0.25);
    return fin;
  }

  return { P, T1, T2, T3, T4, plan, cams, camera, tunnelZ, fieldLog, portrait, finaleState, fit };
}
