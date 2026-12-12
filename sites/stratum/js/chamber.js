// STRATUM — la camera magmatica: volta, lago di lava e il monolite che si raffredda fino a diventare il marchio.
// Modulo tardivo come il pozzo: si importa dopo l'ingresso e si compila in anticipo.
import * as THREE from 'three';
import { quality, rng, seg } from '../_shared/engine/vol3/index.js';
import { ZONES, MONOLITH, shaftAxis } from './world.js';
import { chamberCenter } from './direction.js';
import { DOME_VERT, DOME_FRAG, LAKE_VERT, LAKE_FRAG, MONO_VERT, MONO_FRAG } from './shaders/chamber.js';
import { MOTE_VERT, MOTE_FRAG } from './shaders/shaft.js';

// Il marchio in coordinate 0..100 (y verso il basso, come nell'SVG): quattro strati a ovest della faglia, cinque a est,
// scesi di 10. La faglia è la retta x = 60 − 0.18·y; il taglio è largo 4.
const ROWS_W = [[0, 20], [24, 46], [50, 68], [72, 100]];
const ROWS_E = [[0, 6], [10, 30], [34, 56], [60, 78], [82, 100]];
const faultX = (y) => 60 - 0.18 * y;
const CUT = 2;

/**
 * Geometria del monolite: per ogni pezzo sei facce suddivise (quadrilateri bilineari). Ogni vertice porta la
 * posizione finale ("position"), quella a tagli chiusi ("aClosed") e aInfo = (faccia interna a un taglio, lato, pezzo).
 */
function monolithGeometry() {
  const { w: W, h: H, d: D } = MONOLITH;
  const step = quality.pick(0.42, 0.52, 0.7);
  const pos = [], closed = [], nor = [], info = [], idx = [];
  const X = (mx) => (mx - 50) / 100 * W, Y = (my) => (50 - my) / 100 * H;

  // quadrilatero a → b → c → d (in senso antiorario visto da fuori), in due versioni: aperta e chiusa
  function face(o, c, inner, side, piece) {
    const e1 = [o[1][0] - o[0][0], o[1][1] - o[0][1], o[1][2] - o[0][2]];
    const e2 = [o[3][0] - o[0][0], o[3][1] - o[0][1], o[3][2] - o[0][2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const nl = Math.hypot(n[0], n[1], n[2]) || 1;
    const nu = Math.max(1, Math.round(Math.hypot(...e1) / step)), nv = Math.max(1, Math.round(Math.hypot(...e2) / step));
    const base = pos.length / 3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv;
      for (let k = 0; k < 3; k++) {
        pos.push((o[0][k] * (1 - u) + o[1][k] * u) * (1 - v) + (o[3][k] * (1 - u) + o[2][k] * u) * v);
        closed.push((c[0][k] * (1 - u) + c[1][k] * u) * (1 - v) + (c[3][k] * (1 - u) + c[2][k] * u) * v);
      }
      nor.push(n[0] / nl, n[1] / nl, n[2] / nl);
      info.push(inner, side, piece);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = base + j * (nu + 1) + i, b = a + 1, d = a + nu + 1, e = d + 1;
      idx.push(a, b, e, a, e, d);
    }
  }

  let piece = 0;
  const build = (rows, side) => rows.forEach(([y0, y1], r) => {
    // righe chiuse: ogni pezzo arriva a metà del taglio che lo separa dal vicino
    const c0 = r === 0 ? y0 : y0 - CUT, c1 = r === rows.length - 1 ? y1 : y1 + CUT;
    // angoli in pianta (x, y) per la versione aperta e per quella chiusa; xa è il lato esterno, xb quello sulla faglia
    const corners = (ya, yb, off) => side < 0
      ? [[0, ya], [faultX(ya) - off, ya], [faultX(yb) - off, yb], [0, yb]]
      : [[faultX(ya) + off, ya], [100, ya], [100, yb], [faultX(yb) + off, yb]];
    const o2 = corners(y0, y1, CUT), c2 = corners(c0, c1, 0);
    const P = (q, z) => [X(q[0]), Y(q[1]), z];
    const zf = D / 2, zb = -D / 2;
    const [oTL, oTR, oBR, oBL] = o2, [cTL, cTR, cBR, cBL] = c2;
    const topInner = r === 0 ? 0 : 1, botInner = r === rows.length - 1 ? 0 : 1;
    const leftInner = side < 0 ? 0 : 1, rightInner = side < 0 ? 1 : 0;
    const F = (a, inner) => face(a.o.map((q, i) => P(q, a.z[i])), a.c.map((q, i) => P(q, a.z[i])), inner, side, piece / 9);
    // fronte (z+), retro (z−), sopra, sotto, sinistra, destra: sempre in senso antiorario visti da fuori
    F({ o: [oBL, oBR, oTR, oTL], c: [cBL, cBR, cTR, cTL], z: [zf, zf, zf, zf] }, 0);
    F({ o: [oBR, oBL, oTL, oTR], c: [cBR, cBL, cTL, cTR], z: [zb, zb, zb, zb] }, 0);
    F({ o: [oTL, oTR, oTR, oTL], c: [cTL, cTR, cTR, cTL], z: [zf, zf, zb, zb] }, topInner);
    F({ o: [oBL, oBR, oBR, oBL], c: [cBL, cBR, cBR, cBL], z: [zb, zb, zf, zf] }, botInner);
    F({ o: [oBL, oTL, oTL, oBL], c: [cBL, cTL, cTL, cBL], z: [zf, zf, zb, zb] }, leftInner);
    F({ o: [oBR, oTR, oTR, oBR], c: [cBR, cTR, cTR, cBR], z: [zb, zb, zf, zf] }, rightInner);
    piece++;
  });
  build(ROWS_W, -1);
  build(ROWS_E, 1);

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('aClosed', new THREE.BufferAttribute(new Float32Array(closed), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute('aInfo', new THREE.BufferAttribute(new Float32Array(info), 3));
  g.setIndex(idx);
  return g;
}

export async function createChamber(shared, ctx) {
  const { stage, U, post } = shared;
  const { renderer, scene, camera } = stage;
  const Z = ZONES.chamber;
  const C = chamberCenter();                       // centro del monolite
  const dome = [C[0], Z.y, C[2]];                  // centro della volta
  const mouthA = shaftAxis(ZONES.magma[1]);
  const group = new THREE.Group();
  group.name = 'camera-magmatica';
  group.visible = false;

  const D = {
    uFogCol: { value: new THREE.Color(0.1, 0.02, 0.004) }, uFogDen: { value: 0.012 }, uTime: U.surface.uTime,
    uCool: { value: 0 }, uGlow: { value: new THREE.Color(1, 0.3, 0.06) }, uAmb: { value: new THREE.Color(0.01, 0.01, 0.01) },
  };

  // ---- volta
  const domeMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1, quality.pick(56, 44, 32), quality.pick(36, 28, 20)),
    new THREE.ShaderMaterial({
      vertexShader: DOME_VERT, fragmentShader: DOME_FRAG, side: THREE.BackSide,
      uniforms: { ...D, uLakeY: { value: Z.lake }, uCenter: { value: new THREE.Vector3(...dome) }, uMouth: { value: new THREE.Vector3(mouthA[0], mouthA[1], 10.5) } },
    }),
  );
  domeMesh.position.set(...dome); domeMesh.scale.set(Z.rx, Z.ry, Z.rx);
  domeMesh.updateMatrix(); domeMesh.matrixAutoUpdate = false; domeMesh.frustumCulled = false;
  group.add(domeMesh);

  // ---- lago
  const lake = new THREE.Mesh(
    new THREE.CircleGeometry(Z.rx + 2, 48),
    new THREE.ShaderMaterial({ vertexShader: LAKE_VERT, fragmentShader: LAKE_FRAG, uniforms: { ...D, uMono: { value: new THREE.Vector3(...C) } } }),
  );
  lake.rotation.x = -Math.PI / 2; lake.position.set(dome[0], Z.lake, dome[2]);
  lake.updateMatrix(); lake.matrixAutoUpdate = false;
  group.add(lake);
  await ctx.idle();

  // ---- monolite
  const key = new THREE.Vector3(-0.62, 0.62, 0.48).normalize();
  const monoU = {
    ...D, uShape: { value: 0 }, uOpen: { value: 0 }, uSlip: { value: 0 }, uEmber: { value: 0.36 },
    uHalf: { value: new THREE.Vector3(MONOLITH.w / 2, MONOLITH.h / 2, MONOLITH.d / 2) },
    uKeyDir: { value: key }, uKeyCol: { value: new THREE.Color(0, 0, 0) },
  };
  const mono = new THREE.Mesh(monolithGeometry(), new THREE.ShaderMaterial({ vertexShader: MONO_VERT, fragmentShader: MONO_FRAG, uniforms: monoU }));
  mono.position.set(...C);
  mono.updateMatrix(); mono.matrixAutoUpdate = false; mono.frustumCulled = false;
  group.add(mono);

  // ---- braci: salgono dal lago (stesso shader delle particelle del pozzo)
  const count = Math.round(700 * quality.count);
  const rnd = rng(41);
  const seed = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * (Z.rx * 0.8);
    seed[i * 4] = dome[0] + Math.cos(a) * r; seed[i * 4 + 1] = Z.lake + rnd() * 46; seed[i * 4 + 2] = dome[2] + Math.sin(a) * r; seed[i * 4 + 3] = rnd();
  }
  const eg = new THREE.BufferGeometry();
  eg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  eg.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  const emberMat = new THREE.ShaderMaterial({
    vertexShader: MOTE_VERT, fragmentShader: MOTE_FRAG, transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: D.uTime, uLampPos: { value: new THREE.Vector3() }, uLampDir: { value: new THREE.Vector3(0, -1, 0) }, uLamp: { value: 0 }, uPx: { value: 400 },
      uRise: { value: 1.3 }, uSpan: { value: new THREE.Vector2(Z.lake, 46) }, uSize: { value: 0.05 }, uTwinkle: { value: 0.3 }, uLit: { value: 0 },
      uWobble: { value: 0.9 }, uCol: { value: new THREE.Color(4.5, 1.2, 0.2) },
    },
  });
  const embers = new THREE.Points(eg, emberMat);
  embers.frustumCulled = false; embers.matrixAutoUpdate = false;
  group.add(embers);
  stage.onResize((sz) => { emberMat.uniforms.uPx.value = sz.ph; });

  scene.add(group);
  group.visible = true;
  renderer.setRenderTarget(post.target);
  const parallel = renderer.extensions.has('KHR_parallel_shader_compile');
  const compiling = parallel ? renderer.compileAsync(scene, camera) : (renderer.compile(scene, camera), Promise.resolve());
  renderer.setRenderTarget(null);
  group.visible = false;
  await compiling.catch(() => {});

  const pShow = shared.dir.at('magma', 0.3);
  const SLIP = MONOLITH.h * 0.07;

  function update(F) {
    const on = F.p > pShow;
    group.visible = on;
    if (!on) return;
    const P = F.params, cool = F.cool;
    D.uFogCol.value.setRGB(P.fog[0], P.fog[1], P.fog[2]);
    D.uFogDen.value = P.den;
    D.uAmb.value.setRGB(P.amb[0], P.amb[1], P.amb[2]);
    D.uCool.value = cool;
    // il bagliore del lago cala con il raffreddamento; la luce "della macchina" sale e scopre il monolite
    const g = 1 - 0.8 * cool;
    D.uGlow.value.setRGB(1.5 * g, 0.42 * g, 0.08 * g);
    monoU.uShape.value = seg(cool, 0.08, 0.62);
    monoU.uOpen.value = seg(cool, 0.56, 0.9);
    monoU.uSlip.value = SLIP * (1 - seg(cool, 0.5, 0.88));
    const k = seg(cool, 0.45, 1);
    monoU.uKeyCol.value.setRGB(2.1 * k, 2.08 * k, 2.05 * k);
    emberMat.uniforms.uCol.value.setRGB(4.5 * (1 - 0.7 * cool), 1.2 * (1 - 0.7 * cool), 0.2 * (1 - 0.7 * cool));
  }

  return { group, update, restore() {} };
}
