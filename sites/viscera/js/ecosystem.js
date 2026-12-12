// VISCERA — scala 05, ecosistemi: il campo largo, da leggere come acqua abitata e non come spazio.
// Attorno all'organismo (che resta in raymarching) vivono:
//   · colonie alla deriva su più piani di profondità, un quadrato istanziato ciascuna: quelle sul piano
//     dell'organismo sono nitide, quelle lontane si sciolgono nel mezzo, quelle vicine alla camera passano
//     grandi e fuori fuoco ai bordi del quadro;
//   · correnti: scie di plancton che percorrono linee di flusso, tutte attorno a una direzione dominante;
//   · plancton in sospensione, trascinato dalla stessa corrente, con il suo cerchio di confusione.
// Il velo di luce del mezzo (gradiente, fasci dall'alto) lo calcola la passata dell'organismo, a risoluzione
// ridotta, e la composizione lo tinge dietro a tutto: qui se ne espone solo l'intensità (water). La
// profondità scritta dalla composizione nasconde ciò che passa dietro l'organismo. Tutto il moto è
// funzione del tempo e di semi: niente stato, lo scroll resta reversibile.
import * as THREE from 'three';
import { quality, rng, seg } from '../_shared/engine/vol3/index.js';
import {
  drifterVertex, drifterFragment, planktonVertex, planktonFragment, streamVertex, streamFragment,
} from './shaders/particles.glsl.js';

const CURRENT = [0.857, -0.2, 0.475];           // la stessa direzione dominante di particles.glsl.js

export async function create({ stage, dir, zone }) {
  const { P } = dir;
  const group = new THREE.Scene();
  const quad = new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]);
  const zoneU = { uZone: { value: zone.rect }, uMask: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } };
  stage.onResize((s) => zoneU.uRes.value.set(s.pw, s.ph));

  const nDrift = Math.max(70, Math.round(260 * quality.count));
  const nNear = Math.max(8, Math.round(16 * quality.count));
  const nStreams = quality.pick(12, 9, 6);
  const perStream = Math.round((9000 * quality.count) / nStreams);
  const nPlankton = Math.round(16000 * quality.count);

  // ── geometrie (riempite da layout) ──────────────────────────────────────────────────────────────
  const dPos = new Float32Array((nDrift + nNear) * 3), dData = new Float32Array((nDrift + nNear) * 4);
  const dGeo = new THREE.InstancedBufferGeometry();
  dGeo.setAttribute('position', new THREE.BufferAttribute(quad, 3));
  dGeo.setIndex([0, 1, 2, 0, 2, 3]);
  dGeo.setAttribute('aPos', new THREE.InstancedBufferAttribute(dPos, 3));
  dGeo.setAttribute('aData', new THREE.InstancedBufferAttribute(dData, 4));
  const dU = { uTime: { value: 0 }, uOpacity: { value: 0 }, uFocus: { value: 60 }, uBlur: { value: 2 }, ...zoneU };
  const drifters = new THREE.Mesh(dGeo, new THREE.ShaderMaterial({
    vertexShader: drifterVertex, fragmentShader: drifterFragment, uniforms: dU,
    transparent: true, premultipliedAlpha: true, depthWrite: false, toneMapped: false,
  }));
  drifters.frustumCulled = false;
  drifters.renderOrder = 0;
  group.add(drifters);

  const nS = nStreams * perStream;
  const sO = new Float32Array(nS * 3), sD = new Float32Array(nS * 4), sS = new Float32Array(nS * 4), sP = new Float32Array(nS * 4);
  const sGeo = new THREE.InstancedBufferGeometry();
  sGeo.setAttribute('position', new THREE.BufferAttribute(quad, 3));
  sGeo.setIndex([0, 1, 2, 0, 2, 3]);
  sGeo.setAttribute('aO', new THREE.InstancedBufferAttribute(sO, 3));
  sGeo.setAttribute('aD', new THREE.InstancedBufferAttribute(sD, 4));
  sGeo.setAttribute('aS', new THREE.InstancedBufferAttribute(sS, 4));
  sGeo.setAttribute('aP', new THREE.InstancedBufferAttribute(sP, 4));
  sGeo.instanceCount = nS;
  const sU = { uTime: { value: 0 }, uScale: { value: 1000 }, uOpacity: { value: 0 }, uMotion: { value: stage.motion < 1 ? 0.5 : 1 }, ...zoneU };
  const streams = new THREE.Mesh(sGeo, new THREE.ShaderMaterial({
    vertexShader: streamVertex, fragmentShader: streamFragment, uniforms: sU,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  }));
  streams.frustumCulled = false;
  streams.renderOrder = 1;
  group.add(streams);

  const pp = new Float32Array(nPlankton * 3), ps = new Float32Array(nPlankton * 4);
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  pGeo.setAttribute('aSeed', new THREE.BufferAttribute(ps, 4));
  const pU = { uTime: { value: 0 }, uScale: { value: 1000 }, uOpacity: { value: 0 }, uFocus: { value: 60 }, uMaxSize: { value: 32 }, ...zoneU };
  const plankton = new THREE.Points(pGeo, new THREE.ShaderMaterial({
    vertexShader: planktonVertex, fragmentShader: planktonFragment, uniforms: pU,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  }));
  plankton.frustumCulled = false;
  plankton.renderOrder = 2;
  group.add(plankton);

  // ── popolamento ─────────────────────────────────────────────────────────────────────────────────
  // Le posizioni si scelgono dentro i quadri che la camera attraversa davvero (campo largo, avvicinamento,
  // editor), così ogni piano di profondità è abitato dove si guarda. Si rifà se lo schermo cambia orientamento.
  const pA = dir.T4[0], pB = P('dna', 0.6);
  const zero = { sx: 0, sy: 0 };
  const v = new THREE.Vector3();
  let portrait = null;

  function layout() {
    const R = rng(19);
    const cams = [];
    for (let i = 0; i <= 40; i++) {
      const c = dir.camera('organism', pA + ((pB - pA) * i) / 40, 0.016, zero);
      cams.push({ pos: c.position.clone(), world: c.matrixWorld.clone(), inv: c.projectionMatrixInverse.clone() });
    }
    /** Punto del mondo visto dalla camera campione k in (x, y) dello schermo (−1..1), a distanza d. */
    const place = (k, x, y, d) => {
      v.set(x, y, 0.5).applyMatrix4(k.inv).applyMatrix4(k.world).sub(k.pos).normalize().multiplyScalar(d).add(k.pos);
      return v;
    };
    /** Distanza minima dai segmenti camera → organismo: lì dentro non deve stare nulla. */
    const corridor = (x, y, z) => {
      let m = 1e9;
      for (const k of cams) {
        const ax = k.pos.x, ay = k.pos.y, az = k.pos.z;
        const l2 = ax * ax + ay * ay + az * az;
        const t = Math.max(0, Math.min(1, (x * ax + y * ay + z * az) / l2));
        m = Math.min(m, Math.hypot(x - ax * t, y - ay * t, z - az * t));
      }
      return m;
    };
    const pick = () => cams[Math.floor(R() * cams.length)];

    // colonie: taglie diverse (molte piccole, poche grandi) su piani a ogni distanza; quelle di primo piano
    // stanno tra la camera e l'organismo, di lato, e la sfocatura le rende macchie grandi e tenui
    const list = [];
    let guard = 0;
    while (list.length < nDrift && guard++ < 20000) {
      // dal piano davanti all'organismo fino a tre volte la sua distanza: più piani, mai a ridosso della camera
      const k = pick(), size = 0.7 + Math.pow(R(), 2.2) * 4.2, D = k.pos.length();
      const q = place(k, (R() * 2 - 1) * 1.15, (R() * 2 - 1) * 1.15, D * (0.6 + Math.pow(R(), 1.4) * 2.4));
      if (q.length() < 13 + size || corridor(q.x, q.y, q.z) < 4 + size) continue;
      list.push([q.x, q.y, q.z, size, R(), 0.05 + R() * 0.12, R()]);
    }
    guard = 0;
    const far = list.length;
    while (list.length < far + nNear && guard++ < 20000) {
      // primo piano: a qualche decina di unità dalla camera, verso i bordi del quadro
      const k = pick(), size = 1.8 + R() * 2.2;
      const q = place(k, (R() * 2 - 1) * 1.2, (R() * 2 - 1) * 1.2, 20 + R() * 24);
      if (q.length() < 14 + size || corridor(q.x, q.y, q.z) < 5.5 + size * 0.8) continue;
      list.push([q.x, q.y, q.z, size, R(), 0.04 + R() * 0.08, R()]);
    }
    // dal fondo verso la camera: la fusione delle trasparenze resta corretta senza riordinare a ogni quadro
    list.sort((a, b) => a[2] - b[2]);
    list.forEach((d, i) => { dPos.set(d.slice(0, 3), i * 3); dData.set(d.slice(3), i * 4); });
    dGeo.instanceCount = list.length;
    dGeo.attributes.aPos.needsUpdate = true; dGeo.attributes.aData.needsUpdate = true;

    // correnti: ognuna passa per un punto del campo inquadrato e devia poco dalla direzione dominante
    let i = 0;
    for (let s = 0; s < nStreams; s++) {
      let ox = 0, oy = 0, oz = 0, dx = 1, dy = 0, dz = 0, L = 150, amp = 4, rad = 3, ok = false;
      for (let tries = 0; tries < 60 && !ok; tries++) {
        const k = pick(), D = k.pos.length();
        const q = place(k, (R() * 2 - 1) * 0.9, (R() * 2 - 1) * 0.9, D * (0.5 + R() * 1.1));
        ox = q.x; oy = q.y; oz = q.z;
        const yaw = (R() - 0.5) * 0.9, tilt = (R() - 0.5) * 0.4;
        const cx = CURRENT[0] * Math.cos(yaw) - CURRENT[2] * Math.sin(yaw), cz = CURRENT[0] * Math.sin(yaw) + CURRENT[2] * Math.cos(yaw);
        const n = Math.hypot(cx, CURRENT[1] + tilt, cz);
        dx = cx / n; dy = (CURRENT[1] + tilt) / n; dz = cz / n;
        L = 130 + R() * 90; amp = 4 + R() * 6; rad = 0.7 + R() * 1.5;
        ok = true;
        for (let u = -L / 2; u <= L / 2 && ok; u += 5) {
          const x = ox + dx * u, y = oy + dy * u, z = oz + dz * u;
          if (Math.hypot(x, y, z) < 11 + amp + rad || corridor(x, y, z) < 3 + amp * 0.6 + rad) ok = false;
        }
      }
      const freq = 0.035 + R() * 0.04, phase = R() * 6.2831, speed = 1.6 + R() * 2.4;
      for (let j = 0; j < perStream; j++, i++) {
        sO.set([ox, oy, oz], i * 3);
        sD.set([dx, dy, dz, phase], i * 4);
        // fitte al centro della corrente, rade ai margini
        sS.set([R(), rad * Math.pow(R(), 0.8), R() * 6.2831, R()], i * 4);
        sP.set([L, freq, amp, speed * (0.8 + 0.4 * R())], i * 4);
      }
    }
    for (const a of ['aO', 'aD', 'aS', 'aP']) sGeo.attributes[a].needsUpdate = true;

    for (let j = 0; j < nPlankton; j++) {
      const q = place(pick(), (R() * 2 - 1) * 1.3, (R() * 2 - 1) * 1.3, 4 + Math.pow(R(), 1.15) * 190);
      pp[j * 3] = q.x; pp[j * 3 + 1] = q.y; pp[j * 3 + 2] = q.z;
      ps[j * 4] = R(); ps[j * 4 + 1] = R(); ps[j * 4 + 2] = R(); ps[j * 4 + 3] = R();
    }
    pGeo.attributes.position.needsUpdate = true; pGeo.attributes.aSeed.needsUpdate = true;
  }
  stage.onResize(() => { const now = dir.portrait(); if (now !== portrait) { portrait = now; layout(); } });

  const api = {
    name: 'ecosystem', space: 'organism', material: null, group, update,
    /** Intensità del velo di luce del mezzo, letta dalla composizione. */
    water: 0,
    counts: { drifters: nDrift + nNear, streams: nStreams, streaks: nS, plankton: nPlankton },
  };

  function update(p, t, dt, pointer, cam) {
    const enter = seg(p, dir.T4[0], dir.T4[1]);
    // entra con la dissolvenza dalla membrana, si attenua quando l'organismo si dissolve nel logo
    const o = enter * (1 - 0.86 * seg(p, P('finale', 0.05), P('finale', 0.28)));
    const leave = 1 - seg(p, P('finale', 0.02), P('finale', 0.14));
    group.visible = p >= dir.T4[0] && o > 0.002;
    // nell'editor l'acqua si fa più scura e il campo più quieto: l'organismo che si sta scrivendo deve
    // staccare dal fondo
    const edit = seg(p, P('ecosistemi', 0.8), P('dna', 0.13));
    const calm = 1 - 0.3 * edit;
    api.water = enter * leave * (1 - 0.45 * edit);
    const focus = cam.position.length();
    const scale = stage.size.ph / (2 * Math.tan((cam.fov * Math.PI) / 360));
    // la zona del testo si alleggerisce soltanto; quella dei comandi dell'editor si svuota
    zoneU.uMask.value = zone.vis * (0.5 + 0.5 * seg(p, P('dna', 0), P('dna', 0.1)));
    dU.uTime.value = t; sU.uTime.value = t; pU.uTime.value = t;
    dU.uFocus.value = focus; pU.uFocus.value = focus;
    dU.uOpacity.value = enter * leave * calm;
    drifters.visible = dU.uOpacity.value > 0.003;
    sU.uOpacity.value = o * calm; sU.uScale.value = scale;
    pU.uOpacity.value = o; pU.uScale.value = scale;
    pU.uMaxSize.value = Math.min(48, stage.size.ph * 0.045);
  }

  return api;
}
