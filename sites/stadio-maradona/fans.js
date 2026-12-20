// Tifosi sugli spalti: una figura stilizzata (busto, testa, braccia) per ogni posto occupato, tutte in un solo
// InstancedMesh. Il movimento è tutto nello shader: respiro, salti in curva e la "ola" che gira attorno allo
// stadio alzando le braccia. Colori delle maglie e della pelle per istanza, deterministici.
import * as THREE from 'three';

// la figura guarda verso -z (come il seggiolino, che ha lo schienale a +z); seduta sulla seduta a y 0.45
function personGeometry(simple) {
  const parts = [];
  const add = (g, part) => {
    const n = (g.index ? g.toNonIndexed() : g);
    const cnt = n.attributes.position.count;
    n.setAttribute('aPart', new THREE.Float32BufferAttribute(new Float32Array(cnt).fill(part), 1));
    parts.push(n);
  };
  const torso = new THREE.BoxGeometry(0.4, 0.52, 0.22); torso.translate(0, 0.74, 0.06); add(torso, 0);
  const head = simple ? new THREE.BoxGeometry(0.19, 0.22, 0.2) : new THREE.IcosahedronGeometry(0.115, 0);
  head.translate(0, 1.14, 0.04); add(head, 1);
  if (!simple) {
    // braccia: pivot alla spalla (y 0.96), lo shader le alza ruotando attorno all'asse x
    for (const sx of [-1, 1]) { const a = new THREE.BoxGeometry(0.1, 0.46, 0.1); a.translate(sx * 0.26, 0.74, 0.0); add(a, 2); }
    const legs = new THREE.BoxGeometry(0.36, 0.14, 0.42); legs.translate(0, 0.52, -0.16); add(legs, 3);
  }
  const g = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'aPart']) {
    const size = parts[0].attributes[name].itemSize;
    const total = parts.reduce((s, p) => s + p.attributes[name].array.length, 0);
    const arr = new Float32Array(total); let o = 0;
    for (const p of parts) { arr.set(p.attributes[name].array, o); o += p.attributes[name].array.length; }
    g.setAttribute(name, new THREE.BufferAttribute(arr, size));
  }
  return g;
}

/**
 * @param model modello dei posti (pos, yaw, meta, blocks)
 * @param opts.occupancy quota di posti occupati (0..1)
 * @param opts.skip Set di indici di posto da lasciare liberi (es. la scritta NAPOLI)
 */
export function createFans(model, { occupancy = 0.75, simple = false, skip = new Set() } = {}) {
  const geo = personGeometry(simple);
  let s0 = 4242;
  const rnd = () => ((s0 = (s0 * 1664525 + 1013904223) >>> 0) / 4294967296);
  const idx = [];
  for (let i = 0; i < model.total; i++) if (!skip.has(i) && rnd() < occupancy) idx.push(i);
  const n = idx.length;
  const mat = new THREE.MeshLambertMaterial();
  const mesh = new THREE.InstancedMesh(geo, mat, n);
  mesh.frustumCulled = false;
  const seed = new Float32Array(n), stand = new Float32Array(n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
  // maglie: prevale l'azzurro, poi blu, bianco, scuro (giacche), qualche sciarpa gialla [S]
  const shirts = [['#37b6ea', 0.42], ['#1b5fae', 0.16], ['#f2f4f7', 0.14], ['#1a1f2a', 0.22], ['#ffd23f', 0.06]];
  let acc = 0; const pal = shirts.map(([h, w]) => { acc += w; return [new THREE.Color(h), acc]; });
  const col = new THREE.Color();
  const seatToFan = new Map();
  const standing = new Set(['ca', 'cb']); // in curva si sta in piedi [S]
  for (let k = 0; k < n; k++) {
    const i = idx[k];
    seatToFan.set(i, k);
    p.set(model.pos[i * 3], model.pos[i * 3 + 1], model.pos[i * 3 + 2]);
    q.setFromAxisAngle(up, model.yaw[i]);
    m.compose(p, q, one);
    mesh.setMatrixAt(k, m);
    const r = rnd();
    col.copy(pal.find(([, a]) => r <= a)[0]);
    mesh.setColorAt(k, col);
    seed[k] = rnd();
    const b = model.blocks[model.meta[i * 3]];
    stand[k] = standing.has(b.sector.id) ? 1 : 0;
  }
  geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 1));
  geo.setAttribute('aStand', new THREE.InstancedBufferAttribute(stand, 1));

  const uniforms = { uTime: { value: 0 }, uOla: { value: 0 }, uOlaOn: { value: 1 }, uHype: { value: 0.6 }, uAppear: { value: 1 }, uCam: { value: new THREE.Vector3() }, uNear: { value: 0 } };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = `attribute float aPart; attribute float aSeed; attribute float aStand;
uniform float uTime; uniform float uOla; uniform float uOlaOn; uniform float uHype; uniform float uAppear; uniform vec3 uCam; uniform float uNear;
varying float vPart; varying float vSeed;
` + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vPart = aPart; vSeed = aSeed;
  vec3 ip = vec3(instanceMatrix[3]);
  // fronte della ola: angolo attorno allo stadio
  float ang = atan(ip.z, ip.x) / 6.2831853 + 0.5;
  float d = abs(fract(ang - uOla + 0.5) - 0.5);
  float ola = uOlaOn * exp(-d * d * 900.0);
  // salti in curva e piccolo dondolio per tutti
  float hop = aStand * uHype * max(0.0, sin(uTime * 7.0 + aSeed * 40.0)) * 0.16;
  float sway = sin(uTime * 1.3 + aSeed * 30.0) * 0.03;
  float lift = aStand * 0.38 + ola * (1.0 - aStand) * 0.4 + hop;
  if (aPart > 2.5) { // gambe: con la ola o in piedi si raddrizzano sotto il busto
    float up = clamp(aStand + ola, 0.0, 1.0);
    transformed.z = mix(transformed.z, 0.06, up);
  }
  if (aPart > 1.5 && aPart < 2.5) {
    // braccia alzate: con la ola tutti, in curva a tratti
    float raise = max(ola, aStand * uHype * smoothstep(0.55, 1.0, sin(uTime * 2.2 + aSeed * 17.0)));
    float a = raise * 2.9;
    vec3 piv = vec3(0.0, 0.96, 0.0);
    vec3 v = transformed - piv;
    transformed = piv + vec3(v.x, v.y * cos(a) - v.z * sin(a), v.y * sin(a) + v.z * cos(a));
  }
  transformed.y += lift;
  transformed.x += sway * (transformed.y - 0.45);
  // nella vista dal posto spariscono solo le figure a ridosso della camera (entro ~2 m: vicini e fila davanti), gli altri tifosi restano seduti
  float near = smoothstep(uNear * 0.75, uNear, distance(ip, uCam));
  float kk = clamp(uAppear * 2.0 - aSeed, 0.0, 1.0) * near;
  transformed = mix(vec3(0.0, 0.45, 0.0), transformed, kk);
`);
    sh.fragmentShader = `varying float vPart; varying float vSeed;
` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  // testa e braccia color pelle, tre toni; gambe scure
  vec3 skin = mix(vec3(0.93, 0.76, 0.62), vec3(0.55, 0.38, 0.26), step(0.72, fract(vSeed * 7.31)));
  skin = mix(skin, vec3(0.78, 0.6, 0.46), step(0.45, fract(vSeed * 3.17)) * 0.6);
  if (vPart > 0.5 && vPart < 2.5) diffuseColor.rgb = skin;
  if (vPart > 2.5) diffuseColor.rgb = vec3(0.12, 0.14, 0.18);
  // la testa ha i capelli scuri in alto: semplice variazione di tono
  diffuseColor.rgb *= 0.92 + 0.16 * fract(vSeed * 13.7);
`);
  };
  mesh.instanceMatrix.needsUpdate = true;

  // posto scelto dall'utente: lì non deve sedere nessuno (la camera è al suo posto)
  const hidden = new Set();
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  function freeSeats(list) {
    for (const k of hidden) { const i = idx[k]; p.set(model.pos[i * 3], model.pos[i * 3 + 1], model.pos[i * 3 + 2]); q.setFromAxisAngle(up, model.yaw[i]); m.compose(p, q, one); mesh.setMatrixAt(k, m); }
    hidden.clear();
    for (const i of list) { const k = seatToFan.get(i); if (k !== undefined) { mesh.setMatrixAt(k, zero); hidden.add(k); } }
    mesh.instanceMatrix.needsUpdate = true;
  }
  function update(t, camera, near = 0) {
    uniforms.uTime.value = t;
    if (camera) uniforms.uCam.value.copy(camera.position);
    uniforms.uNear.value = near;
    uniforms.uOla.value = (t / 16) % 1; // un giro di ola ogni 16 s
  }
  return { mesh, uniforms, update, freeSeats, count: n };
}
