// Atto IV · Il Polo Nord: la porta nel ghiaccio, il villaggio, l'officina esplorabile, la scuderia e il decollo.
import * as THREE from 'three';
import { V, rng, smooth, lerp, ease, instanced, snowy, glowSprite, glowTexture } from './world.js';
import { buildSleigh, buildTeam } from './sleigh.js';

export const NORTH = V(-300, 0, 0);

/** Aurora: nastri di luce verde-azzurra che ondeggiano (riusata nel finale). */
export function buildAurora() {
  const u = { uTime: { value: 0 }, uAmp: { value: 1 } };
  const geo = new THREE.PlaneGeometry(220, 50, 120, 1);
  const mat = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: `uniform float uTime; varying vec2 vUv;
      void main(){ vUv = uv; vec3 p = position; p.z += sin(p.x * .04 + uTime * .2) * 18. + sin(p.x * .11 - uTime * .3) * 5.; p.y += sin(p.x*.05+uTime*.15)*4.;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.); }`,
    fragmentShader: `uniform float uTime, uAmp; varying vec2 vUv;
      void main(){ float curtain = smoothstep(0., .25, vUv.y) * (1. - smoothstep(.35, 1., vUv.y));
        float rays = .5 + .5 * sin(vUv.x * 160. + sin(vUv.x * 30. + uTime) * 3.);
        float band = .6 + .4 * sin(vUv.x * 9. + uTime * .4);
        vec3 c = mix(vec3(.15,.95,.62), vec3(.35,.55,1.), vUv.y) * curtain * (.4 + rays * .6) * band;
        float edge = smoothstep(0., .08, vUv.x) * smoothstep(1., .92, vUv.x);
        gl_FragColor = vec4(c * .55 * uAmp * edge, 1.); }`,
  });
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  return { mesh: m, u };
}

function gearGeo(teeth = 12, r = 1, depth = 0.25) {
  const s = new THREE.Shape();
  const n = teeth * 2;
  for (let i = 0; i <= n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2;
    const rr = (Math.floor(i / 2) % 2 === 0) ? r : r * 0.82;
    if (i === 0) s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  const hole = new THREE.Path(); hole.absarc(0, 0, r * 0.25, 0, Math.PI * 2, true); s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
  g.translate(0, 0, -depth / 2);
  return g;
}

function elf(r) {
  const g = new THREE.Group();
  const wool = new THREE.MeshStandardMaterial({ color: [0x9a7a46, 0x47607e, 0x7d5a48, 0x5d6a52][(r() * 4) | 0], roughness: 1 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xe8b996, roughness: 0.7 });
  const hatM = new THREE.MeshStandardMaterial({ color: [0x2f3f5c, 0x6a3a2a, 0x3d4a3a][(r() * 3) | 0], roughness: 1 });
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.62, 12), wool); body.position.y = 0.42; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), skin); head.position.y = 0.86; g.add(head);
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.45, 12), hatM); hat.position.set(0, 1.12, 0); hat.rotation.z = 0.35; g.add(hat);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.12, 6), skin); ear.position.set(s * 0.15, 0.88, 0); ear.rotation.z = -s * 1.3; g.add(ear);
  }
  const arms = [];
  for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(s * 0.17, 0.62, 0); g.add(piv);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.2, 4, 6), wool); arm.position.y = -0.13; piv.add(arm);
    arms.push(piv);
  }
  g.userData = { arms, phase: r() * 10, speed: 2 + r() * 3 };
  return g;
}

export function buildNorth(ctx) {
  const group = new THREE.Group();
  group.position.copy(NORTH);
  const r = rng(404);
  const mob = ctx.mobile;
  const W = (x, y, z) => V(x, y, z).add(NORTH);

  // neve del suolo
  const gGeo = new THREE.PlaneGeometry(260, 260, 80, 80); gGeo.rotateX(-Math.PI / 2);
  const gp = gGeo.attributes.position;
  for (let i = 0; i < gp.count; i++) { const x = gp.getX(i), z = gp.getZ(i); const d = Math.hypot(x, z + 20); gp.setY(i, Math.sin(x * 0.08) * Math.cos(z * 0.07) * 0.8 + Math.max(0, d - 75) * 0.12); }
  gGeo.computeVertexNormals();
  group.add(new THREE.Mesh(gGeo, new THREE.MeshStandardMaterial({ color: 0xdfe6f2, roughness: 0.95 })));

  // la catena di ghiaccio con la porta
  const ice = new THREE.MeshPhysicalMaterial({ color: 0x9fc3e6, roughness: 0.25, transmission: 0, clearcoat: 1, flatShading: true, emissive: 0x0d2240, emissiveIntensity: 0.6 });
  const peaks = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const d = 52 + r() * 10;
    const x = Math.cos(a) * d, z = Math.sin(a) * d - 20;
    if (Math.abs(x) < 9 && z > 0) continue; // il varco della porta
    peaks.push({ x, y: 4 + r() * 6, z, sx: 10 + r() * 8, sy: 16 + r() * 18, sz: 10 + r() * 8, ry: r() * 6 });
  }
  const peakGeo = new THREE.IcosahedronGeometry(1, 1);
  const pp = peakGeo.attributes.position;
  for (let i = 0; i < pp.count; i++) pp.setXYZ(i, pp.getX(i) * (0.8 + r() * 0.4), pp.getY(i) * (0.8 + r() * 0.4), pp.getZ(i) * (0.8 + r() * 0.4));
  peakGeo.computeVertexNormals();
  group.add(instanced(peakGeo, ice, peaks));
  // muro della porta
  const wall = new THREE.Mesh(new THREE.BoxGeometry(26, 22, 6), ice); wall.position.set(0, 9, 32); group.add(wall);
  const opening = new THREE.Mesh(new THREE.BoxGeometry(9, 15, 7), new THREE.MeshBasicMaterial({ color: 0x0a1020 })); opening.position.set(0, 7.5, 32); group.add(opening);
  const gateMat = new THREE.MeshPhysicalMaterial({ color: 0xcfe3f6, roughness: 0.15, clearcoat: 1, emissive: 0x1d3a66, emissiveIntensity: 0.5 });
  const slabs = [];
  for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(s * 4.5, 0, 35.2); group.add(piv);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(4.5, 15, 0.8), gateMat); slab.position.set(-s * 2.25, 7.5, 0); piv.add(slab);
    // intarsio luminoso: un cerchio e raggi incisi, niente scritte
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.06, 8, 48, Math.PI), new THREE.MeshBasicMaterial({ color: 0xffd08a }));
    ring.position.set(-s * 4.5 + s * 0.0, 9, 0.45); ring.rotation.z = s > 0 ? Math.PI / 2 : -Math.PI / 2; piv.add(ring);
    slabs.push({ piv, s });
  }
  const gateGlow = glowSprite(0xffd08a, 14, 0); gateGlow.position.set(0, 8, 30); group.add(gateGlow);

  // il grande albero
  const tree = new THREE.Group(); tree.position.set(0, 0, -30); group.add(tree);
  const needle = snowy(new THREE.MeshStandardMaterial({ color: 0x15302a, roughness: 1, flatShading: true }), { amount: 1.2 });
  for (let i = 0; i < 7; i++) {
    const rad = 9 - i * 1.15, h = 7.5 - i * 0.5;
    const c = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 14, 1, true), needle);
    c.position.y = 4 + i * 4.1; tree.add(c);
  }
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.4, 5, 10), new THREE.MeshStandardMaterial({ color: 0x3a2618 })); trunk.position.y = 1.5; tree.add(trunk);
  const top = glowSprite(0xffe0a0, 6, 1); top.position.y = 33.5; tree.add(top);
  // luci dell'albero: una spirale di punti caldi
  const ln = mob ? 360 : 700;
  const lg = new THREE.BufferGeometry();
  const lpos = new Float32Array(ln * 3), lseed = new Float32Array(ln);
  for (let i = 0; i < ln; i++) {
    const k = i / ln, y = 2.5 + k * 29, rad = (1 - k) * 9.2 + 0.4, a = k * 70 + r() * 0.3;
    lpos.set([Math.cos(a) * rad, y - (r() * 1.2), Math.sin(a) * rad], i * 3); lseed[i] = r();
  }
  lg.setAttribute('position', new THREE.BufferAttribute(lpos, 3)); lg.setAttribute('seed', new THREE.BufferAttribute(lseed, 1));
  const lightsU = { uTime: { value: 0 }, uTex: { value: glowTexture() } };
  const lights = new THREE.Points(lg, new THREE.ShaderMaterial({
    uniforms: lightsU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: 'attribute float seed; uniform float uTime; varying float vA; varying float vS; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*mv; vA = .55 + .45*sin(uTime*2.+seed*40.); vS = seed; gl_PointSize = 90.*(.6+seed*.6)/-mv.z; }',
    fragmentShader: 'uniform sampler2D uTex; varying float vA; varying float vS; void main(){ float a = texture2D(uTex, gl_PointCoord).a*vA; vec3 c = mix(vec3(1.,.78,.42), vec3(1.,.93,.8), step(.7,vS)); gl_FragColor = vec4(c*a, a); }',
  }));
  tree.add(lights);

  // il villaggio: laboratori con le finestre accese
  const halls = [], roofs = [], hallWins = [];
  for (let i = 0; i < (mob ? 10 : 16); i++) {
    const a = -0.4 + (i / 16) * Math.PI * 2;
    const d = 24 + r() * 10;
    const x = Math.cos(a) * d, z = Math.sin(a) * d - 30;
    if (z > 18) continue;
    if (Math.abs(x) < 12 && z > -24) continue; // il sentiero dalla porta all'albero
    if (Math.hypot(x - 18, z + 22) < 16 || (x > 10 && Math.abs(z + 22) < 12)) continue; // scuderia e decollo
    const w = 5 + r() * 4, h = 4 + r() * 3, dd = 5 + r() * 3, ry = -a + Math.PI / 2;
    halls.push({ x, y: h / 2, z, sx: w, sy: h, sz: dd, ry });
    roofs.push({ x, y: h + 1.2, z, sx: w * 1.1, sy: 2.5, sz: dd * 1.1, ry });
    for (let k = 0; k < 3; k++) hallWins.push({ x: x - Math.cos(a) * (dd / 2 + 0.05) + Math.sin(a) * (k - 1) * 1.4, y: h * 0.5, z: z - Math.sin(a) * (dd / 2 + 0.05) - Math.cos(a) * (k - 1) * 1.4, ry: ry, s: 1 });
  }
  group.add(instanced(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x6b4a36, roughness: 0.9 }), halls));
  const prism = new THREE.CylinderGeometry(0.0, 0.75, 1, 4, 1); prism.rotateY(Math.PI / 4);
  group.add(instanced(prism, snowy(new THREE.MeshStandardMaterial({ color: 0x2b2f3a, roughness: 0.8 }), { amount: 1.5 }), roofs));
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffb35c, side: THREE.DoubleSide });
  group.add(instanced(new THREE.PlaneGeometry(0.9, 1.3), winMat, hallWins));

  // l'officina: tettoia aperta con nastri trasportatori, ingranaggi, elfi al lavoro
  const shop = new THREE.Group(); shop.position.set(-14, 0, -15); shop.rotation.y = 0.75; group.add(shop);
  const beamM = new THREE.MeshStandardMaterial({ color: 0x4a3022, roughness: 0.8 });
  for (const [x, z] of [[-7, -4], [7, -4], [-7, 4], [7, 4]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.4, 6, 0.4), beamM); p.position.set(x, 3, z); shop.add(p); }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.4, 9.5), snowy(new THREE.MeshStandardMaterial({ color: 0x3a2a20 }), { amount: 2 })); roof.position.y = 6.1; shop.add(roof);
  const shopLight = new THREE.PointLight(0xffa860, 40, 20, 1.5); shopLight.position.set(0, 5, 0); shop.add(shopLight);
  for (const x of [-4, 0, 4]) { const lg2 = glowSprite(0xffb35c, 1.4, 0.9); lg2.position.set(x, 5.3, 0); shop.add(lg2); }
  const belts = [];
  for (const z of [-1.6, 1.6]) {
    const belt = new THREE.Mesh(new THREE.BoxGeometry(13, 0.2, 1.1), new THREE.MeshStandardMaterial({ color: 0x23201e, roughness: 0.6 }));
    belt.position.set(0, 1, z); shop.add(belt);
    for (const x of [-6.5, 6.5]) { const rl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.15, 12), new THREE.MeshStandardMaterial({ color: 0xaa8a4a, metalness: 1, roughness: 0.3 })); rl.rotation.x = Math.PI / 2; rl.position.set(x, 1, z); shop.add(rl); }
    belts.push(z);
  }
  const giftN = 22;
  const giftCols = [0xe9dfc9, 0x23365c, 0xc7963f, 0x5a1a22, 0x2f4a42];
  const gifts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.42, 0.5), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }), giftN);
  const ribbons = new THREE.InstancedMesh(new THREE.BoxGeometry(0.52, 0.44, 0.1), new THREE.MeshStandardMaterial({ color: 0xd8a64c, metalness: 0.8, roughness: 0.3 }), giftN);
  for (let i = 0; i < giftN; i++) gifts.setColorAt(i, new THREE.Color(giftCols[i % giftCols.length]));
  shop.add(gifts, ribbons);
  const gears = [];
  const gearM = new THREE.MeshStandardMaterial({ color: 0xb8913f, metalness: 1, roughness: 0.35 });
  [[-5, 3.6, -3.9, 1.3, 14, 1], [-2.6, 3.0, -3.9, 0.9, 10, -1.44], [5.2, 3.8, -3.9, 1.6, 16, -0.81]].forEach(([x, y, z, rad, t, sp]) => {
    const m = new THREE.Mesh(gearGeo(t, rad, 0.3), gearM); m.position.set(x, y, z); shop.add(m); gears.push({ m, sp });
  });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(15, 6, 0.3), new THREE.MeshStandardMaterial({ color: 0x3d2a1e })); backWall.position.set(0, 3, -4.2); shop.add(backWall);
  // segreto 1: il pacco sul banco
  const bigGift = new THREE.Group(); bigGift.position.set(-3, 1.1, 3.4); shop.add(bigGift);
  const gBox = new THREE.Mesh(new THREE.BoxGeometry(1, 0.8, 1), new THREE.MeshStandardMaterial({ color: 0x23365c, roughness: 0.5 })); gBox.position.y = 0.4; bigGift.add(gBox);
  const lid = new THREE.Group(); lid.position.y = 0.8; bigGift.add(lid);
  const lidM = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.18, 1.08), new THREE.MeshStandardMaterial({ color: 0x23365c, roughness: 0.5 })); lidM.position.y = 0.09; lid.add(lidM);
  const bow = new THREE.Mesh(new THREE.TorusKnotGeometry(0.16, 0.04, 40, 6, 2, 3), new THREE.MeshStandardMaterial({ color: 0xd8a64c, metalness: 0.8, roughness: 0.3 })); bow.position.y = 0.28; lid.add(bow);
  const table = new THREE.Mesh(new THREE.BoxGeometry(3, 0.15, 1.6), beamM); table.position.set(-3, 1.02, 3.4); shop.add(table);
  const giftGlow = glowSprite(0xffd08a, 1.2, 0); giftGlow.position.set(-3, 2.4, 3.4); shop.add(giftGlow);
  // segreto 3: la cassettiera delle lettere
  const cab = new THREE.Group(); cab.position.set(4.5, 0, 3.3); shop.add(cab);
  const cabBody = new THREE.Mesh(new THREE.BoxGeometry(2, 2.2, 1), new THREE.MeshStandardMaterial({ color: 0x5a3a24, roughness: 0.7 })); cabBody.position.y = 1.1; cab.add(cabBody);
  const drawer = new THREE.Group(); drawer.position.set(0, 1.5, 0); cab.add(drawer);
  const drFront = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.5, 0.1), new THREE.MeshStandardMaterial({ color: 0x6b4a30, roughness: 0.6 })); drFront.position.z = 0.52; drawer.add(drFront);
  const letters = instanced(new THREE.BoxGeometry(0.3, 0.02, 0.2), new THREE.MeshStandardMaterial({ color: 0xf1e6cc, emissive: 0x332410 }), Array.from({ length: 12 }, (_, i) => ({ x: -0.6 + (i % 6) * 0.24, y: 0.12 + (i >> 1) * 0.005, z: 0.2 - (i >> 1) * 0.04, ry: (r() - 0.5) * 0.5 })));
  drawer.add(letters);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), gearM); knob.position.z = 0.6; drawer.add(knob);
  const drawerGlow = glowSprite(0xffd08a, 1.2, 0); drawerGlow.position.set(4.5, 2.5, 3.9); shop.add(drawerGlow);
  // segreto 2: la leva della grande macchina
  const lever = new THREE.Group(); lever.position.set(0.6, 1.2, -3.6); shop.add(lever);
  const leverArm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.2, 8), gearM); leverArm.position.y = 0.6; lever.add(leverArm);
  const leverKnob = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), new THREE.MeshStandardMaterial({ color: 0x5a1a22, roughness: 0.4 })); leverKnob.position.y = 1.2; lever.add(leverKnob);
  const machineGlow = glowSprite(0xffd08a, 1.2, 0); machineGlow.position.set(0.6, 2.7, -3.3); shop.add(machineGlow);
  // elfi
  const elves = [];
  for (let i = 0; i < (mob ? 7 : 12); i++) {
    const e = elf(r);
    const z = i % 2 ? 2.5 : -0.4;
    e.position.set(-5.5 + (i >> 1) * 2.2, 0, z);
    e.rotation.y = i % 2 ? Math.PI : 0;
    shop.add(e); elves.push(e);
  }
  for (let i = 0; i < (mob ? 6 : 12); i++) {
    const e = elf(r);
    const a = r() * Math.PI * 2, d = 12 + r() * 8;
    e.position.set(Math.cos(a) * d, 0, Math.sin(a) * d - 30);
    e.userData.walk = { a, d, sp: (r() - 0.5) * 0.15 };
    group.add(e); elves.push(e);
  }

  // la scuderia e la slitta
  const STABLE = V(18, 0, -22);
  const stable = new THREE.Group(); stable.position.copy(STABLE); group.add(stable);
  for (const [x, z] of [[-5, -4], [-5, 4], [2, -4], [2, 4], [8, -4], [8, 4]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.5, 0.4), beamM); p.position.set(x, 2.75, z); stable.add(p); }
  const sroof = new THREE.Mesh(new THREE.BoxGeometry(14, 0.4, 9.4), snowy(new THREE.MeshStandardMaterial({ color: 0x3a2a20 }), { amount: 2 })); sroof.position.set(1.5, 5.6, 0); stable.add(sroof);
  const sback = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5.5, 9), new THREE.MeshStandardMaterial({ color: 0x3d2a1e })); sback.position.set(-5.2, 2.75, 0); stable.add(sback);
  const hay = instanced(new THREE.CylinderGeometry(0.6, 0.6, 1, 14), new THREE.MeshStandardMaterial({ color: 0xc7a35a, roughness: 1 }), [{ x: -4, y: 0.6, z: -3, rz: Math.PI / 2 }, { x: -4, y: 0.6, z: -1.6, rz: Math.PI / 2 }, { x: -4, y: 1.7, z: -2.3, rz: Math.PI / 2 }]);
  stable.add(hay);
  for (const x of [-2, 3]) { const lg2 = glowSprite(0xffb35c, 1.6, 0.9); lg2.position.set(x, 4.6, 0); stable.add(lg2); }
  const stableLight = new THREE.PointLight(0xffa860, 30, 18, 1.5); stableLight.position.set(0, 4.5, 0); stable.add(stableLight);
  const sleigh = buildSleigh();
  const team = buildTeam();
  const rig = new THREE.Group(); rig.add(sleigh.root, team.team);
  rig.position.copy(STABLE).add(V(-2, 0, 0));
  group.add(rig);

  const aurora = buildAurora();
  aurora.mesh.position.set(0, 55, -110); aurora.mesh.rotation.x = 0.25;
  group.add(aurora.mesh);

  // scintille dei segreti
  const sparks = [];
  const sparkGeo = new THREE.BufferGeometry();
  const SP = 200;
  const spPos = new Float32Array(SP * 3), spVel = [];
  for (let i = 0; i < SP; i++) spVel.push(V());
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
  const sparkMat = new THREE.PointsMaterial({ color: 0xffd08a, size: 0.12, map: glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const sparkPts = new THREE.Points(sparkGeo, sparkMat); sparkPts.frustumCulled = false; group.add(sparkPts);
  let spLife = 0;
  const emit = (worldPos) => {
    const lp = worldPos.clone().sub(NORTH);
    for (let i = 0; i < SP; i++) { spPos.set([lp.x, lp.y, lp.z], i * 3); spVel[i].set((r() - 0.5) * 4, r() * 4 + 1, (r() - 0.5) * 4); }
    spLife = 1;
  };

  const st = { gift: -1, machine: -1, drawer: -1, bell: -1, found: 0, time: 0 };
  const secret = (key, obj, glow) => {
    ctx.pick.register(() => [obj, glow], () => {
      if (ctx.act !== 3 || st[key] > 0) return false;
      st[key] = st.time; st.found++;
      const wp = new THREE.Vector3(); glow.getWorldPosition(wp); emit(wp);
      ctx.sound.chime(st.found);
      ctx.showSecret(key);
      ctx.release('workshop');
      return true;
    }, { hover: true });
  };
  secret('gift', bigGift, giftGlow);
  secret('machine', lever, machineGlow);
  secret('drawer', cab, drawerGlow);
  ctx.pick.register(() => [sleigh.root.userData.bell, sleigh.root.userData.lantern], () => {
    if (ctx.act !== 3 || st.bell > 0) return false;
    st.bell = st.time;
    ctx.sound.bell(1); setTimeout(() => ctx.sound.bell(1.26), 180); setTimeout(() => ctx.sound.bell(1.5), 360);
    ctx.release('bell');
    return true;
  }, { hover: true });

  const tmpQ = V();

  return {
    group, rig, sleigh, team, aurora,
    visibleIn(act, t) { return act === 3 || (act === 4 && t < 0.02); },
    update(t, dt, time) {
      st.time = time;
      // porta di ghiaccio
      const open = ease(smooth(0.07, 0.17, t));
      slabs.forEach(({ piv, s }) => { piv.rotation.y = s * open * 1.6; });
      gateGlow.material.opacity = open * (1 - smooth(0.2, 0.3, t)) * 0.9;
      lightsU.uTime.value = time;
      aurora.u.uTime.value = time;
      // macchina
      const boost = st.machine > 0 ? 1 + 3 * Math.max(0, 1 - (time - st.machine) / 5) : 1;
      gears.forEach((g) => { g.m.rotation.z += dt * g.sp * boost; });
      lever.rotation.z = st.machine > 0 ? -0.7 : 0.35;
      const d = new THREE.Object3D();
      for (let i = 0; i < giftN; i++) {
        const lane = i % 2, k = ((i / giftN) * 13 + time * 0.8 * boost * (lane ? 1 : -1)) % 13;
        const x = (k < 0 ? k + 13 : k) - 6.5;
        d.position.set(x, 1.31, belts[lane]); d.rotation.set(0, i * 0.4, 0); d.updateMatrix();
        gifts.setMatrixAt(i, d.matrix); ribbons.setMatrixAt(i, d.matrix);
      }
      gifts.instanceMatrix.needsUpdate = ribbons.instanceMatrix.needsUpdate = true;
      // pacco
      const go = st.gift > 0 ? Math.min(1, (time - st.gift) / 0.8) : 0;
      lid.position.y = 0.8 + Math.sin(go * Math.PI) * 0.9 + go * 0.05;
      lid.rotation.z = go * 0.5; lid.rotation.y = go * 3;
      const dr = st.drawer > 0 ? ease(Math.min(1, (time - st.drawer) / 0.9)) : 0;
      drawer.position.z = dr * 0.7;
      // bagliori dei segreti: pulsano quando l'officina è inquadrata
      const near = smooth(0.34, 0.4, t) * (1 - smooth(0.58, 0.62, t));
      const pulse = 0.55 + Math.sin(time * 3) * 0.25;
      giftGlow.material.opacity = st.gift > 0 ? 0 : near * pulse;
      machineGlow.material.opacity = st.machine > 0 ? 0 : near * pulse;
      drawerGlow.material.opacity = st.drawer > 0 ? 0 : near * pulse;
      // elfi
      elves.forEach((e) => {
        const u = e.userData;
        e.position.y = Math.abs(Math.sin(time * u.speed + u.phase)) * 0.06;
        u.arms[0].rotation.x = Math.sin(time * u.speed * 2 + u.phase) * 0.9;
        u.arms[1].rotation.x = -Math.sin(time * u.speed * 2 + u.phase) * 0.9;
        if (u.walk) { u.walk.a += dt * u.walk.sp; e.position.x = Math.cos(u.walk.a) * u.walk.d; e.position.z = Math.sin(u.walk.a) * u.walk.d - 30; e.rotation.y = -u.walk.a + (u.walk.sp > 0 ? Math.PI : 0); }
      });
      // scintille
      if (spLife > 0) {
        spLife -= dt * 0.6;
        for (let i = 0; i < SP; i++) { spVel[i].y -= dt * 4; spPos[i * 3] += spVel[i].x * dt; spPos[i * 3 + 1] += spVel[i].y * dt; spPos[i * 3 + 2] += spVel[i].z * dt; }
        sparkGeo.attributes.position.needsUpdate = true;
        sparkMat.opacity = Math.max(0, spLife);
      } else sparkMat.opacity = 0;
      // la campanella oscilla dopo il tocco
      const bt = st.bell > 0 ? time - st.bell : 99;
      sleigh.root.userData.bell.parent.rotation.x = Math.sin(bt * 14) * Math.exp(-bt * 1.5) * 0.6;
      // decollo
      const fly = smooth(0.82, 1, t);
      const run = smooth(0.8, 0.86, t);
      team.run(time, run * 1.2 + 0.0001, smooth(0.86, 0.92, t));
      const f = fly;
      rig.position.copy(STABLE).add(V(-2 + f * f * 60 + f * 6, f * f * f * 34 + smooth(0.86, 0.95, t) * 1.5, 0));
      rig.rotation.z = smooth(0.85, 0.93, t) * 0.18 * (1 - f * 0.5);
      sleigh.lantern.material.opacity = 0.8 + Math.sin(time * 8) * 0.1;
      // la luce guida è la lanterna della slitta
      const g = ctx.guide;
      g.visible = t < 0.12;
      g.pos.copy(W(0, 6, 40 - t * 120));
      g.size = 1; g.power = 1; g.color.setHex(0xffd08a); g.pulse = 0;
      // con meno di tre segreti trovati, i bagliori restano cliccabili fino all'uscita dall'officina
      void tmpQ;
    },
    cam(t, out, time, pointer) {
      const P = [];
      const key = (tt, pos, look, fov = 46) => P.push({ tt, pos: W(...pos), look: W(...look), fov });
      key(0, [6, 3.2, 96], [0, 9, 30], 40);
      key(0.08, [0, 3.6, 58], [0, 8, 30], 44);
      key(0.18, [0, 4.2, 24], [0, 8, -10]);
      key(0.26, [2, 7, 4], [0, 14, -30], 50);
      key(0.34, [-4, 5, -2], [-12, 3, -14], 48);
      key(0.4, [-7.4, 3.4, -5.6], [-14, 1.8, -15], 46);
      key(0.56, [-6.6, 3.2, -6.4], [-14.5, 1.8, -15.5], 46);
      key(0.64, [6, 3.4, -8], [16, 1.2, -22], 46);
      key(0.72, [22, 2.6, -13], [16, 1.1, -22], 42);
      key(0.8, [21.5, 2.2, -16.5], [17.2, 1.3, -22], 38);
      let i = 0;
      while (i < P.length - 2 && t > P[i + 1].tt) i++;
      const a = P[i], b = P[i + 1];
      const k = ease(Math.min(1, Math.max(0, (t - a.tt) / (b.tt - a.tt))));
      out.pos.lerpVectors(a.pos, b.pos, k);
      out.look.lerpVectors(a.look, b.look, k);
      out.fov = lerp(a.fov, b.fov, k);
      // decollo: la camera si aggancia alla slitta
      const hook = smooth(0.82, 0.9, t);
      if (hook > 0) {
        const sp = rig.position.clone().add(NORTH);
        const f = smooth(0.86, 1, t);
        const side = sp.clone().add(V(lerp(0.5, -6.5, f), lerp(1.8, 3.4, f), lerp(7.5, 4, f)));
        out.pos.lerp(side, hook);
        out.look.lerp(sp.clone().add(V(lerp(2.5, 5, f), 0.9, 0)), hook);
        out.fov = lerp(out.fov, 52, hook);
      }
      out.pos.x += pointer.sx * 0.4; out.pos.y += pointer.sy * 0.25;
    },
    env(t, e) {
      e.top.setHex(0x020511); e.mid.setHex(0x0a1834); e.bot.setHex(0x23365c);
      e.sunCol.setRGB(0, 0, 0);
      e.stars = 1;
      e.fogColor.setHex(0x182848);
      e.fogDensity = 0.012;
      e.snow = 0.7;
      e.hemiSky.setHex(0x9ab0e0); e.hemiGround.setHex(0x2a3550);
      e.hemi = 0.75;
      e.sun = 0.7; e.sunColor.setHex(0xa9c0ff);
      e.snowCover = 1;
      e.exposure = 1;
      e.veil = Math.max((1 - smooth(0, 0.05, t)) * 0.95, smooth(0.94, 1, t) * 0.95);
      e.veilColor = t < 0.5 ? 0xf4f1ea : 0xeef3ff;
      e.rush = smooth(0.86, 1, t);
    },
  };
}
