// TEMPESTA — dalla fisica dichiarata (parametri W) alla palette: qui si decide il colore dell'aria.
// La "luce atmosferica" è l'ora del giorno: fissa l'elevazione del sole e, da quella, i colori di zenit,
// orizzonte, alone e luce diretta (chiavi dipinte a mano, non un modello fisico). Copertura, pioggia e polvere
// li spostano: il cielo coperto ingrigisce, la pioggia chiude l'orizzonte, la polvere tinge tutto d'ocra.
import * as THREE from 'three';
import { track, clamp01, lerp, smooth, invLerp } from '../_shared/engine/vol3/index.js';

// luce 0..1 → elevazione del sole in gradi
const elevOf = track([{ p: 0, v: -16 }, { p: 0.2, v: -7 }, { p: 0.3, v: 0 }, { p: 0.4, v: 7 }, { p: 0.55, v: 18 }, { p: 0.75, v: 34 }, { p: 1, v: 58 }], 'linear');
// chiavi sull'elevazione (gradi)
const sunOf = track([{ p: -6, v: [0, 0, 0] }, { p: -1.5, v: [0.9, 0.2, 0.04] }, { p: 3, v: [2.5, 1.02, 0.36] }, { p: 9, v: [2.9, 1.9, 1.08] }, { p: 20, v: [3.0, 2.6, 2.1] }, { p: 58, v: [3.1, 2.95, 2.7] }], 'linear');
const zenithOf = track([{ p: -16, v: [0.003, 0.007, 0.02] }, { p: -7, v: [0.008, 0.018, 0.055] }, { p: 0, v: [0.035, 0.075, 0.2] }, { p: 8, v: [0.06, 0.16, 0.4] }, { p: 30, v: [0.06, 0.19, 0.5] }, { p: 58, v: [0.05, 0.17, 0.5] }], 'linear');
const horizonOf = track([{ p: -16, v: [0.008, 0.014, 0.03] }, { p: -7, v: [0.035, 0.04, 0.08] }, { p: 0, v: [0.3, 0.22, 0.24] }, { p: 8, v: [0.5, 0.48, 0.5] }, { p: 30, v: [0.5, 0.62, 0.78] }, { p: 58, v: [0.46, 0.6, 0.8] }], 'linear');
const glowOf = track([{ p: -16, v: [0, 0, 0] }, { p: -8, v: [0.12, 0.03, 0.02] }, { p: -2, v: [1.0, 0.32, 0.08] }, { p: 4, v: [1.5, 0.66, 0.22] }, { p: 12, v: [1.1, 0.72, 0.4] }, { p: 30, v: [0.55, 0.5, 0.44] }, { p: 58, v: [0.32, 0.32, 0.32] }], 'linear');

const luma = (c) => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
const mix3 = (a, b, t, o = a) => { o[0] = lerp(a[0], b[0], t); o[1] = lerp(a[1], b[1], t); o[2] = lerp(a[2], b[2], t); return o; };
const cp = (o, a) => { o[0] = a[0]; o[1] = a[1]; o[2] = a[2]; return o; };
const DUST = [0.86, 0.5, 0.22];
const MOON = new THREE.Vector3(-0.42, 0.62, -0.66).normalize();

export function createLook() {
  const L = {
    elev: 0, night: 0, gloom: 0, rain: 0,
    sunDir: new THREE.Vector3(), discDir: new THREE.Vector3(),
    sunCol: new THREE.Vector3(), sunCloud: new THREE.Vector3(), discCol: new THREE.Vector3(),
    zenith: new THREE.Vector3(), horizon: new THREE.Vector3(), glow: new THREE.Vector3(),
    ambTop: new THREE.Vector3(), ambBot: new THREE.Vector3(), tint: new THREE.Vector3(1, 1, 1),
    seaCol: new THREE.Vector3(), sssCol: new THREE.Vector3(), sandCol: new THREE.Vector3(0.84, 0.54, 0.27),
    veilCol: new THREE.Vector3(), air: new THREE.Vector3(), fogK: 4e-5, exposure: 1, grade: new THREE.Vector3(1, 1, 1),
  };
  const sun = [0, 0, 0], zen = [0, 0, 0], hor = [0, 0, 0], glow = [0, 0, 0], tmp = [0, 0, 0];

  function update(W) {
    const el = elevOf(W.light);
    const er = el * Math.PI / 180;
    L.elev = el;
    L.discDir.set(Math.sin(W.sunAz) * Math.cos(er), Math.sin(er), -Math.cos(W.sunAz) * Math.cos(er));
    const night = 1 - smooth(invLerp(-9, -2, el));
    L.night = night;
    cp(sun, sunOf(el)); cp(zen, zenithOf(el)); cp(hor, horizonOf(el)); cp(glow, glowOf(el));

    // luce principale: sotto −5° il sole non illumina più nulla e subentra una luna fredda e debole
    if (el < -5) {
      const m = smooth(invLerp(-5, -10, el));
      L.sunDir.copy(MOON);
      sun[0] = 0.085 * m; sun[1] = 0.12 * m; sun[2] = 0.19 * m;
    } else {
      L.sunDir.copy(L.discDir);
    }

    // pioggia effettiva: senza nubi non piove
    const rain = W.precip * smooth(invLerp(0.2, 0.6, W.cloud));
    L.rain = rain;
    // cielo coperto: zenit e orizzonte perdono saturazione e luce
    const gloom = clamp01(W.cloud * W.cloud * 1.15) * (1 - 0.5 * W.vort) * (1 - W.dust);
    L.gloom = gloom;
    const lh = luma(hor), lz = luma(zen);
    tmp[0] = lh * 0.62 * (1 - 0.5 * gloom); tmp[1] = lh * 0.68 * (1 - 0.5 * gloom); tmp[2] = lh * 0.78 * (1 - 0.5 * gloom);
    mix3(hor, tmp, gloom * 0.85);
    tmp[0] = (lz + lh * 0.25) * 0.5; tmp[1] = (lz + lh * 0.25) * 0.56; tmp[2] = (lz + lh * 0.25) * 0.66;
    mix3(zen, tmp, gloom * 0.8);
    // sole alto e cielo coperto: l'alone sparisce. Sole basso: la luce passa sotto lo strato e l'alone resta
    const under = 1 - smooth(invLerp(3, 13, el));
    for (let i = 0; i < 3; i++) { glow[i] *= 0.7 * (1 - 0.7 * gloom * (1 - under)); hor[i] *= 1 - 0.28 * rain; }

    // polvere: tutto prende il colore della sabbia in sospensione, il sole si fa rame
    if (W.dust > 0.001) {
      const lv = luma(hor) * 0.95 + luma(sun) * 0.1;
      tmp[0] = DUST[0] * lv * 1.35; tmp[1] = DUST[1] * lv * 1.35; tmp[2] = DUST[2] * lv * 1.35;
      mix3(hor, tmp, W.dust * 0.92);
      tmp[0] = DUST[0] * lv * 0.85; tmp[1] = DUST[1] * lv * 0.8; tmp[2] = DUST[2] * lv * 0.75;
      mix3(zen, tmp, W.dust * 0.8);
      sun[0] *= lerp(1, 0.8, W.dust); sun[1] *= lerp(1, 0.52, W.dust); sun[2] *= lerp(1, 0.3, W.dust);
    }

    L.sunCol.set(sun[0], sun[1], sun[2]);
    // sotto una nube estesa, col sole basso, la luce diretta che arriva alle basi è già stata fermata più lontano
    const occ = 0.66 * (1 - 0.72 * gloom * under);
    L.sunCloud.set(sun[0] * occ, sun[1] * occ, sun[2] * occ);
    L.zenith.set(zen[0], zen[1], zen[2]);
    L.horizon.set(hor[0], hor[1], hor[2]);
    L.glow.set(glow[0], glow[1], glow[2]);
    // disco del sole: molto sopra 1 perché il bloom lo prenda; di notte non c'è
    const disc = el > -6 ? 26 * (1 - 0.6 * W.dust) : 0;
    const base = sunOf(Math.max(el, -5.9));
    L.discCol.set(base[0] * disc + 0.4 * disc * 0.02, base[1] * disc, base[2] * disc);

    // luce ambiente sulle nubi: dall'alto il cielo, dal basso il mare e l'orizzonte
    L.ambTop.set(zen[0] * 0.6 + hor[0] * 0.55, zen[1] * 0.6 + hor[1] * 0.55, zen[2] * 0.6 + hor[2] * 0.55);
    L.ambBot.set(hor[0] * 0.3 + zen[0] * 0.08, hor[1] * 0.3 + zen[1] * 0.08, hor[2] * 0.3 + zen[2] * 0.08);
    // di notte l'aurora rischiara appena le nubi dal basso
    if (W.aurora > 0.01) { const a = W.aurora * night * 0.012; L.ambTop.x += a * 0.3; L.ambTop.y += a; L.ambTop.z += a * 0.6; }
    L.tint.set(lerp(1, 1, W.dust), lerp(1, 0.68, W.dust), lerp(1, 0.38, W.dust));

    // mare: corpo scuro verde-blu che segue la luce disponibile; creste traslucide controsole
    const light = luma(sun) * 0.22 + (L.ambTop.x * 0.2126 + L.ambTop.y * 0.7152 + L.ambTop.z * 0.0722) * 1.5;
    L.seaCol.set(0.01 * light + zen[0] * 0.04, 0.046 * light + zen[1] * 0.045, 0.074 * light + zen[2] * 0.055);
    const ls = luma(sun) * 0.5;
    L.sssCol.set(0.015 * ls, 0.17 * ls, 0.15 * ls);

    // visibilità: 80 km d'aria limpida; il cielo coperto la dimezza, la pioggia la chiude, la polvere la porta a pochi km
    const vis = 80000 * (1 - 0.45 * gloom) * (1 - 0.55 * rain) / (1 + 10 * W.dust);
    L.fogK = 3.2 / vis;
    L.veilCol.set(hor[0] * 0.92, hor[1] * 0.92, hor[2] * 0.92);
    // aria vicina: l'orizzonte senza alone, più scura sotto la nube e sotto la pioggia
    const ak = (1 - 0.45 * gloom) * (1 - 0.25 * rain);
    L.air.set(hor[0] * ak, hor[1] * ak, hor[2] * ak);
    L.exposure = lerp(1, 1.8, night) * (1 + 0.3 * gloom);
    // finale: dominante calda appena percettibile nelle alte luci quando il sole è basso e l'aria è limpida
    const warm = smooth(invLerp(14, 4, el)) * (1 - night) * (1 - gloom);
    L.grade.set(1 + 0.05 * warm, 1, 1 - 0.07 * warm);
    return L;
  }
  return { L, update };
}
