// VISCERA — scena dell'organismo: collega il modello (colony.js), il genoma e lo shader di raymarching.
// Crescita: g = max(crescita nel tempo, crescita dallo scroll). Da sola la cellula arriva a quattro in
// pochi secondi; lo scroll porta all'organismo completo ed è reversibile, perché g torna a essere funzione di p.
import * as THREE from 'three';
import { passMaterial, quality, track, seg, clamp01, smooth, damp, lerp } from '../_shared/engine/vol3/index.js';
import { createColony, MAX_CELLS } from './colony.js';
import { organismFragment } from './shaders/organism.glsl.js';

export function createOrganism({ stage, dir, genome }) {
  const colony = createColony();
  const N = colony.N;
  // i passi servono ai raggi radenti (quelli che sfiorano un lobo e proseguono): gli altri escono molto prima
  const steps = quality.pick(96, 80, 60);
  const cells = Array.from({ length: N }, () => new THREE.Vector4());
  const links = Array.from({ length: N }, () => new THREE.Vector4());
  const U = {
    uCells: { value: cells }, uLinks: { value: links }, uCount: { value: 1 },
    uK: { value: 0.9 }, uTube: { value: 0 }, uTime: { value: 0 }, uGlow: { value: 1 }, uIri: { value: 0.6 },
    uInside: { value: 0 }, uProx: { value: 0 }, uDissolve: { value: 0 }, uPix: { value: 0.002 }, uDetail: { value: 3 },
    uTouch: { value: new THREE.Vector4(0, 0, 0, 0) }, uRipple: { value: new THREE.Vector4(0, 0, 0, 0) },
    uBound: { value: new THREE.Vector4(0, 0, 0, 2) }, uWater: { value: 0 },
    uProjInv: { value: new THREE.Matrix4() }, uViewInv: { value: new THREE.Matrix4() },
  };
  const material = passMaterial(organismFragment({ maxCells: N, steps }), U);
  // organelli per cellula: tre quando le cellule sono poche e grandi, uno quando sono molte e piccole
  // (il costo per pixel resta lo stesso). Il valore è frazionario: l'ultimo organello sfuma, non scatta.
  const detailFor = (n) => (n <= 5 ? 3 : n <= 9 ? 2 : 1);
  let detail = 3, fitReady = false;

  const { P } = dir;
  // crescita guidata dallo scroll: quattro cellule a metà hero, organismo quasi completo a fine hero
  const gScroll = track([
    { p: 0, v: 0 }, { p: P('hero', 0.12), v: 0 }, { p: P('hero', 0.55), v: colony.gAt(Math.min(N, 5)) },
    { p: P('hero', 1), v: colony.gAt(N * 0.72) }, { p: P('origine', 0.3), v: 1 },
  ], 'linear');
  const gAlone = colony.gAt(4);          // dove arriva da sola, senza scroll
  let born = -1;                          // istante (tempo di scena) in cui il loader è uscito

  // genoma smorzato: i cursori cambiano il bersaglio, la geometria lo insegue senza scatti
  const live = { ...genome.values };

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const hit = { x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 1, r: 1, miss: 0 };
  const touch = { x: 0, y: 0, z: 0, s: 0, wave: 0 };
  const debug = { cells: 1, k: 0, glow: 0, tube: 0, growth: 0, inside: 0, topology: 0 };

  function start(t) { if (born < 0) born = t; }
  /** "Ricomincia": la coltura riparte da una cellula. */
  function restart() { born = stage.time; }

  /**
   * @param p        progresso globale
   * @param t, dt    tempo di scena
   * @param pointer  puntatore dello stage
   * @param camera   camera dello spazio organismo, già aggiornata
   * @param opt      { dissolve, expand, react } dal finale e dalla regia
   */
  function update(p, t, dt, pointer, camera, opt = {}) {
    const k = 1 - Math.exp(-dt * 5);
    live.structure += (genome.values.structure - live.structure) * k;
    live.growth += (genome.values.growth - live.growth) * k;
    live.luminosity += (genome.values.luminosity - live.luminosity) * k;

    const alone = born < 0 ? 0 : gAlone * smooth((t - born - 0.6) / 7);
    // il gene crescita fissa il tetto: da quattro cellule all'organismo intero
    const cap = colony.gAt(lerp(4, N, live.growth));
    const g = Math.min(Math.max(alone, gScroll(p)), Math.max(cap, gAlone));
    const radius = lerp(0.84, 1.12, live.growth);
    const st = colony.update({
      g, structure: live.structure, radius, time: t,
      yaw: t * 0.05 + p * 2.2, pitch: Math.sin(t * 0.07) * 0.18, expand: opt.expand || 0,
    });
    for (let i = 0; i < N; i++) {
      const q = i * 4;
      cells[i].set(colony.cells[q], colony.cells[q + 1], colony.cells[q + 2], colony.cells[q + 3]);
      links[i].set(colony.links[q], colony.links[q + 1], colony.links[q + 2], colony.links[q + 3]);
    }
    U.uCount.value = st.count;
    U.uK.value = st.k;
    U.uTube.value = st.tube;
    U.uBound.value.w = st.bound;
    U.uTime.value = t;
    U.uGlow.value = lerp(0.18, 2.4, live.luminosity) * (opt.glow ?? 1);
    U.uIri.value = lerp(0.12, 1.15, live.luminosity);
    U.uDissolve.value = opt.dissolve || 0;
    detail = damp(detail, detailFor(st.count), 2.5, dt);
    U.uDetail.value = detail;
    // ingombro per l'inquadratura dell'hero (js/direction.js): segue le divisioni con un ritardo morbido
    dir.fit.R = fitReady ? damp(dir.fit.R, st.extent, 1.7, dt) : st.extent;
    fitReady = true;

    // la camera rispetto alla membrana: a contatto il corpo diventa trasparente, dentro è il mezzo
    const cp = camera.position;
    const d0 = colony.sdf(cp.x, cp.y, cp.z);
    const forced = seg(p, P('origine', 0.84), P('origine', 0.915));
    const inOrigin = p < dir.T1 + 0.001 && p > P('origine', 0.4);
    U.uProx.value = inOrigin ? smooth(1 - d0 / 1.4) : 0;
    U.uInside.value = inOrigin ? Math.max(smooth(-d0 / 0.25 + 0.2), forced) : 0;

    // reazione al puntatore: la membrana si gonfia verso il raggio del puntatore e parte un'onda.
    // Senza puntatore (tocco, inattività) un punto di attenzione vaga da solo, più debole.
    const idle = performance.now() - pointer.moved > 3200 || !pointer.moved;
    let strength = 0;
    if (opt.react !== false) {
      if (idle) ndc.set(Math.sin(t * 0.31) * 0.12, Math.cos(t * 0.23) * 0.1 + 0.03);
      else ndc.set(pointer.x, pointer.y);
      ray.setFromCamera(ndc, camera);
      if (colony.probe(ray.ray.origin, ray.ray.direction, hit)) {
        const reach = smooth(1 - hit.miss / (hit.r * 1.5));
        strength = reach * (idle ? 0.45 : 1) * (pointer.down ? 1.35 : 1);
        const kk = 1 - Math.exp(-dt * (idle ? 1.5 : 6));
        const far = Math.hypot(hit.x - touch.x, hit.y - touch.y, hit.z - touch.z) > 2.5 && touch.s < 0.05;
        const f = far ? 1 : kk;
        const bx = hit.x + hit.nx * hit.r * 0.12, by = hit.y + hit.ny * hit.r * 0.12, bz = hit.z + hit.nz * hit.r * 0.12;
        touch.x += (bx - touch.x) * f; touch.y += (by - touch.y) * f; touch.z += (bz - touch.z) * f;
        touch.r = hit.r;
      }
    }
    touch.s = damp(touch.s, strength, strength > touch.s ? 5 : 1.6, dt);
    touch.wave = damp(touch.wave, strength, strength > touch.wave ? 8 : 0.9, dt);
    U.uTouch.value.set(touch.x, touch.y, touch.z, (touch.r || 1) * 0.42 * touch.s);
    U.uRipple.value.set(touch.x, touch.y, touch.z, 0.035 * touch.wave * stage.motion);

    U.uProjInv.value.copy(camera.projectionMatrixInverse);
    U.uViewInv.value.copy(camera.matrixWorld);

    debug.cells = st.count; debug.k = +st.k.toFixed(4); debug.glow = +U.uGlow.value.toFixed(4);
    debug.tube = +st.tube.toFixed(4); debug.growth = +g.toFixed(4); debug.inside = +U.uInside.value.toFixed(3);
    debug.topology = st.topology; debug.touch = +touch.s.toFixed(3);
  }

  return { name: 'organism', material, uniforms: U, colony, update, start, restart, debug, cells, live };
}
