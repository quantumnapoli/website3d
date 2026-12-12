// Installazione 04 — Impossible Space. Una sala dentro la sala: nove cornici di pannelli (pareti, pavimento,
// soffitto) che ruotano mentre si scorre. Ogni pannello è una lamella a due facce, avorio e grafite, e si
// ribalta quando passa l'onda; le cornici ruotano una dopo l'altra attorno all'asse del percorso, finché in
// fondo il pavimento è diventato una parete. Le cornici si restringono verso il fondo (prospettiva forzata).
// Al centro, un'anamorfosi: 36 frammenti vermigli sparsi in profondità che compongono il marchio (un quadrato
// in tre rotazioni) soltanto dal punto V. Ogni frammento è la proiezione di un pezzo della figura su un piano
// inclinato a caso, lungo i raggi che partono da V; in più scorre avanti e indietro lungo il proprio raggio,
// quindi da V la figura resta ferma mentre da ogni altro punto si vede muoversi.
import * as THREE from 'three';
import { rng, smooth } from '../../_shared/engine/vol3/index.js';
import { C } from '../config.js';

export const PANEL_COUNT = 54;
export const SHARD_COUNT = 36;

/** Punto di vista esatto dell'anamorfosi, in coordinate della sala (la regia della camera lo usa come chiave). */
export const VIEWPOINT = [0, 6, 5];

const RINGS = 9, PITCH = 1.5, Z0 = 8.6;      // cornici lungo z, dalla più vicina all'ingresso
const FW = 9, FH = 7, AXIS_Y = 6;            // misura interna della cornice e quota dell'asse
const DEPTH = 1.4, THICK = 0.1, TAPER = 0.3;

const IVORY = `vec3(${C.ivory.r.toFixed(4)}, ${C.ivory.g.toFixed(4)}, ${C.ivory.b.toFixed(4)})`;

const PANEL_VERT = /* glsl */ `
attribute vec3 aIn;
varying vec3 vN; varying float vFace;
void main(){
  vN = normalize(mat3(instanceMatrix) * normal);
  vFace = dot(normal, aIn);
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.);
}`;
// Stessa logica dell'intonaco: nessuna luce di scena, un chiarore dall'alto scritto a mano (nel riferimento della sala).
const PANEL_FRAG = /* glsl */ `
varying vec3 vN; varying float vFace;
void main(){
  vec3 n = normalize(vN);
  float l = .5 + .5 * dot(n, normalize(vec3(.28, 1., .42)));
  vec3 ivory = ${IVORY} * (.78 + .22 * l);
  vec3 graphite = vec3(.016, .017, .019) * (.55 + 1.5 * l * l);
  vec3 edge = ${IVORY} * (.62 + .2 * l);
  vec3 col = vFace > .5 ? ivory : (vFace < -.5 ? graphite : edge);
  gl_FragColor = vec4(col, 1.);
}`;

const SHARD_VERT = /* glsl */ `
attribute vec3 aRef; attribute float aPhase;
uniform vec3 uV; uniform float uTime, uAmp;
void main(){
  // scorrimento lungo il raggio che parte dal punto di vista: la proiezione vista da V non cambia
  float s = 1. + uAmp * sin(uTime * (.35 + .25 * fract(aPhase * 7.13)) + aPhase * 6.2832);
  vec3 p = uV + aRef * s;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`;
const SHARD_FRAG = /* glsl */ `
uniform vec3 uColor;
void main(){ gl_FragColor = vec4(uColor, 1.); }`;

const _m = new THREE.Matrix4(), _r = new THREE.Matrix4(), _t = new THREE.Matrix4(), _f = new THREE.Matrix4(), _s = new THREE.Matrix4();
const _cam = new THREE.Vector3(), _vw = new THREE.Vector3();

export function createImpossible(ctx, room, gallery) {
  const { stage } = ctx;
  const group = new THREE.Group();
  // verso della torsione: in fondo al percorso il "pavimento" delle cornici deve coincidere col verticale della sala successiva
  const upNext = gallery.room('trace').up.clone().applyQuaternion(room.quat.clone().invert());
  const SGN = upNext.x > 0 ? -1 : 1;

  // ——— pannelli: per ogni cornice due pareti, due lastre di pavimento, due di soffitto ———
  const SLOTS = [
    { pos: [-FW / 2, 0], size: [THICK, FH, DEPTH], axis: 'y', inward: [1, 0, 0] },
    { pos: [FW / 2, 0], size: [THICK, FH, DEPTH], axis: 'y', inward: [-1, 0, 0] },
    { pos: [-FW / 4, -FH / 2], size: [FW / 2, THICK, DEPTH], axis: 'x', inward: [0, 1, 0] },
    { pos: [FW / 4, -FH / 2], size: [FW / 2, THICK, DEPTH], axis: 'x', inward: [0, 1, 0] },
    { pos: [-FW / 4, FH / 2], size: [FW / 2, THICK, DEPTH], axis: 'x', inward: [0, -1, 0] },
    { pos: [FW / 4, FH / 2], size: [FW / 2, THICK, DEPTH], axis: 'x', inward: [0, -1, 0] },
  ];
  const panelGeo = new THREE.BoxGeometry(1, 1, 1);
  const aIn = new Float32Array(PANEL_COUNT * 3);
  for (let k = 0; k < RINGS; k++) SLOTS.forEach((s, j) => aIn.set(s.inward, (k * SLOTS.length + j) * 3));
  panelGeo.setAttribute('aIn', new THREE.InstancedBufferAttribute(aIn, 3));
  const panelMat = new THREE.ShaderMaterial({ vertexShader: PANEL_VERT, fragmentShader: PANEL_FRAG });
  const panels = new THREE.InstancedMesh(panelGeo, panelMat, PANEL_COUNT);
  panels.frustumCulled = false;
  panels.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(panels);

  function layoutPanels(local, px, py) {
    // l'onda dei ribaltamenti percorre le cornici; la torsione cresce con lo scroll
    const head = -2 + 18 * local;
    const twist = SGN * smooth((local - 0.22) / 0.68) * Math.PI / 2;
    let i = 0;
    for (let k = 0; k < RINGS; k++) {
      const x = head - k;
      const flip = Math.PI * (smooth(x) + smooth(x - 3));
      const theta = twist * (k / (RINGS - 1));
      // prospettiva forzata: le cornici si restringono verso il fondo, la sala sembra più lunga di quanto è
      const taper = 1 - TAPER * (k / (RINGS - 1));
      _r.makeRotationZ(theta);
      for (const s of SLOTS) {
        _t.makeTranslation(s.pos[0] * taper, s.pos[1] * taper, 0);
        if (s.axis === 'y') _f.makeRotationY(flip + px * 0.4); else _f.makeRotationX(flip + py * 0.4);
        _s.makeScale(s.size[0] > 1 ? s.size[0] * taper : s.size[0], s.size[1] > 1 ? s.size[1] * taper : s.size[1], s.size[2]);
        _m.makeTranslation(0, AXIS_Y, Z0 - k * PITCH).multiply(_r).multiply(_t).multiply(_f).multiply(_s);
        panels.setMatrixAt(i++, _m);
      }
    }
    panels.instanceMatrix.needsUpdate = true;
    return { head, twist };
  }

  // ——— anamorfosi ———
  const V = new THREE.Vector3(...VIEWPOINT);
  const D0 = 10, HS = 1.6, T = 0.19;
  const rand = rng(4);
  const ref = [], phase = [], index = [];
  for (let sq = 0; sq < 3; sq++) {
    const rot = sq * Math.PI / 6;
    for (let side = 0; side < 4; side++) {
      const a = rot + side * Math.PI / 2;
      // lato del quadrato: normale n verso l'esterno, direzione e lungo il lato
      const n = new THREE.Vector2(Math.cos(a), Math.sin(a)), e = new THREE.Vector2(-Math.sin(a), Math.cos(a));
      const L = HS + T / 2;
      for (let seg = 0; seg < 3; seg++) {
        const u0 = -L + (2 * L) * (seg / 3), u1 = -L + (2 * L) * ((seg + 1) / 3);
        const corners = [[u0, HS - T / 2], [u1, HS - T / 2], [u1, HS + T / 2], [u0, HS + T / 2]].map(([u, w]) =>
          new THREE.Vector3(e.x * u + n.x * w, e.y * u + n.y * w, -D0));
        const centre = corners.reduce((acc, c) => acc.add(c), new THREE.Vector3()).multiplyScalar(0.25);
        // profondità e inclinazione proprie di ogni frammento
        const d = 3.2 + rand() * 6.6;
        const tilt = new THREE.Vector3((rand() - 0.5) * 1.5, (rand() - 0.5) * 1.5, 1).normalize();
        const Cd = centre.clone().multiplyScalar(d / D0);
        const ph = rand();
        const base = ref.length / 3;
        for (const c of corners) {
          const r = c.clone().normalize();
          const t = Cd.dot(tilt) / r.dot(tilt);
          ref.push(r.x * t, r.y * t, r.z * t);
          phase.push(ph);
        }
        index.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
    }
  }
  const shardGeo = new THREE.BufferGeometry();
  shardGeo.setAttribute('aRef', new THREE.Float32BufferAttribute(ref, 3));
  shardGeo.setAttribute('position', new THREE.Float32BufferAttribute(ref, 3));
  shardGeo.setAttribute('aPhase', new THREE.Float32BufferAttribute(phase, 1));
  shardGeo.setIndex(index);
  const shardMat = new THREE.ShaderMaterial({
    vertexShader: SHARD_VERT, fragmentShader: SHARD_FRAG, side: THREE.DoubleSide,
    uniforms: { uV: { value: V }, uTime: { value: 0 }, uAmp: { value: 0.07 }, uColor: { value: C.vermilion.clone() } },
  });
  const shards = new THREE.Mesh(shardGeo, shardMat);
  shards.frustumCulled = false;
  group.add(shards);

  const debug = { panels: PANEL_COUNT, shards: SHARD_COUNT, offAxis: 99, aligned: false, twist: 0, head: 0 };
  let time = 0;
  layoutPanels(0, 0, 0);

  return {
    group, debug,
    update(local, t, dt, pointer, isCurrent) {
      time += dt * stage.motion;
      const active = isCurrent && pointer.inside;
      const st = layoutPanels(local, active ? pointer.sx : 0, active ? pointer.sy : 0);
      shardMat.uniforms.uTime.value = time;
      debug.twist = st.twist; debug.head = st.head;
      // quanto la camera è lontana dal punto esatto
      _vw.copy(V).applyMatrix4(room.matrix);
      debug.offAxis = _cam.copy(stage.camera.position).distanceTo(_vw);
      debug.aligned = debug.offAxis < 0.06;
    },
    dispose() { panelGeo.dispose(); panelMat.dispose(); panels.dispose(); shardGeo.dispose(); shardMat.dispose(); },
  };
}
