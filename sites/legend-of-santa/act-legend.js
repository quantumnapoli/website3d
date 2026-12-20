// Atto II · La leggenda viaggia: dalla costa di Myra alla foresta, fino a un villaggio del Nord.
// Un solo piano sequenza: dove passa la luce rossa gli alberi cambiano specie, la neve si posa, le finestre si accendono.
import * as THREE from 'three';
import { V, rng, smooth, lerp, instanced, snowy, shared, ease, glowTexture } from './world.js';

/** Instanced mesh che cresce o si ritira in base alla posizione della luce (morph per istanza). */
function morphing(geo, mat, items, mode) {
  const u = { uFront: { value: 1e4 } };
  mat.onBeforeCompile = ((prev) => (sh) => {
    if (prev) prev(sh);
    sh.uniforms.uFront = u.uFront;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uFront;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float iz = instanceMatrix[3].z;
        float passed = smoothstep(uFront - 3., uFront + 3., iz);
        float k = ${mode === 'grow' ? 'passed' : '1. - passed'};
        k = k * k * (3. - 2. * k);
        transformed *= max(k, .0001);
        transformed.y += sin(k * 3.14159) * .25;`);
  })(mat.onBeforeCompile);
  mat.customProgramCacheKey = () => 'morph' + mode;
  const m = instanced(geo, mat, items);
  m.frustumCulled = false;
  return { mesh: m, u };
}

export function buildLegend(ctx) {
  const group = new THREE.Group();
  const r = rng(202);
  const mob = ctx.mobile;

  // terreno: dalla costa alla pianura del Nord
  const gGeo = new THREE.PlaneGeometry(120, 220, 60, 110);
  gGeo.rotateX(-Math.PI / 2);
  const gp = gGeo.attributes.position;
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i), z = gp.getZ(i);
    const hills = Math.sin(x * 0.12 + z * 0.05) * 1.4 + Math.sin(z * 0.11) * 0.8;
    const path = Math.exp(-(x * x) / 40);
    gp.setY(i, hills * (1 - path * 0.85) - 0.4 + Math.max(0, Math.abs(x) - 30) * 0.25);
  }
  gGeo.computeVertexNormals();
  const ground = new THREE.Mesh(gGeo, snowy(new THREE.MeshStandardMaterial({ color: 0x6b6a45, roughness: 1 }), { amount: 1.6 }));
  ground.position.set(0, 0, -170);
  group.add(ground);

  // alberi: latifoglie (prima della luce) → abeti (dopo il suo passaggio)
  const trees = [];
  const N = mob ? 150 : 300;
  for (let i = 0; i < N; i++) {
    const z = -92 - r() * 98;
    let x = (r() - 0.5) * 70;
    if (Math.abs(x) < 6.5) x += Math.sign(x || 1) * 7;
    const h = Math.sin(x * 0.12 + (z + 170) * 0.05) * 1.4 + Math.sin((z + 170) * 0.11) * 0.8;
    trees.push({ x, y: h * (1 - Math.exp(-(x * x) / 40) * 0.85) - 0.4, z, s: 0.8 + r() * 0.9, ry: r() * 6 });
  }
  const trunkGeo = new THREE.CylinderGeometry(0.12, 0.2, 2.2, 6); trunkGeo.translate(0, 1.1, 0);
  group.add(instanced(trunkGeo, new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 1 }), trees));
  const leafGeo = new THREE.IcosahedronGeometry(1.5, 1); leafGeo.scale(1, 0.9, 1); leafGeo.translate(0, 2.9, 0);
  const autumn = morphing(leafGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }),
    trees.map((t) => ({ ...t, color: [0xb0763a, 0x9c8a3e, 0xc0582c, 0x7f8a3a][(r() * 4) | 0] })), 'shrink');
  group.add(autumn.mesh);
  const firGeo = new THREE.ConeGeometry(1.5, 4.6, 8); firGeo.translate(0, 3.6, 0);
  const fir = morphing(firGeo, snowy(new THREE.MeshStandardMaterial({ color: 0x173326, roughness: 1, flatShading: true }), { amount: 1.5 }), trees, 'grow');
  group.add(fir.mesh);

  // villaggio del Nord: case a graticcio con il tetto spiovente, finestre che si accendono
  const houses = [], roofs = [], wins = [];
  const roofShape = new THREE.Shape(); roofShape.moveTo(-0.6, 0); roofShape.lineTo(0, 0.55); roofShape.lineTo(0.6, 0); roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 1, bevelEnabled: false }); roofGeo.translate(0, 0, -0.5);
  for (let i = 0; i < (mob ? 26 : 40); i++) {
    const side = i % 2 ? 1 : -1;
    const z = -196 - (i >> 1) * 3.2 - r() * 1.2;
    const x = side * (4.2 + r() * 7);
    const w = 2.4 + r() * 1.4, h = 2 + r() * 1.6, d = 2.6 + r();
    const ry = (r() - 0.5) * 0.3 + (side > 0 ? 0 : Math.PI);
    houses.push({ x, y: h / 2 - 0.3, z, sx: w, sy: h, sz: d, ry, color: [0xd9cdb6, 0xcbb89a, 0xbfae95, 0xa58e72][(r() * 4) | 0] });
    roofs.push({ x, y: h - 0.32, z, sx: w * 1.9, sy: w * 1.3, sz: d * 1.08, ry: ry + Math.PI / 2, color: [0x4a2f25, 0x3a2a24, 0x51352a][(r() * 3) | 0] });
    for (let k = 0; k < 2; k++) {
      const off = (k ? 0.5 : -0.5) * w * 0.45;
      const fx = -Math.sin(ry) * (d / 2 + 0.02), fz = -Math.cos(ry) * (d / 2 + 0.02);
      wins.push({ x: x + fx + Math.cos(ry) * off, y: h * 0.45, z: z + fz - Math.sin(ry) * off, ry: ry + Math.PI });
    }
  }
  group.add(instanced(new THREE.BoxGeometry(1, 1, 1), snowy(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), { amount: 0.6 }), houses));
  group.add(instanced(roofGeo, snowy(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }), { amount: 1.8 }), roofs));
  // la casa d'arrivo, in fondo al sentiero: la luce entra dalla sua finestra
  const last = new THREE.Group();
  const lh = new THREE.Mesh(new THREE.BoxGeometry(5, 3.6, 4), snowy(new THREE.MeshStandardMaterial({ color: 0xcbb89a, roughness: 0.9 }), { amount: 0.6 }));
  lh.position.y = 1.5; last.add(lh);
  const lr = new THREE.Mesh(roofGeo, snowy(new THREE.MeshStandardMaterial({ color: 0x3a2a24, roughness: 0.8 }), { amount: 1.8 }));
  lr.scale.set(9, 6, 4.3); lr.position.y = 3.3; lr.rotation.y = 0; last.add(lr);
  last.position.set(0, 0, -250);
  group.add(last);
  wins.push({ x: 0, y: 2, z: -247.95, ry: 0, s: 1.6 });
  const winU = { uFront: { value: 1e4 }, uTime: { value: 0 } };
  const winMat = new THREE.ShaderMaterial({
    uniforms: winU, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: `uniform float uFront; varying vec2 vUv; varying float vLit;
      void main(){ vUv = uv; float iz = instanceMatrix[3].z; vLit = smoothstep(uFront - 2., uFront + 6., iz);
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform float uTime; varying vec2 vUv; varying float vLit;
      void main(){ vec2 c = abs(vUv - .5); float pane = step(c.x, .42) * step(c.y, .42) * (1. - step(c.x, .03)) * (1. - step(c.y, .03));
        float halo = smoothstep(.9, .0, length(vUv - .5) * 1.6) * .35;
        float fl = .9 + .1 * sin(uTime * 7. + vUv.x * 3.);
        vec3 col = vec3(1., .66, .3) * (pane + halo) * vLit * fl;
        gl_FragColor = vec4(col, (pane + halo) * vLit); }`,
  });
  const winMesh = instanced(new THREE.PlaneGeometry(0.62, 0.8), winMat, wins);
  winMesh.frustumCulled = false;
  group.add(winMesh);
  // un campanile
  const tower = new THREE.Group();
  const tw = new THREE.Mesh(new THREE.BoxGeometry(2.2, 9, 2.2), snowy(new THREE.MeshStandardMaterial({ color: 0xb8a990, roughness: 0.9 }), { amount: 0.5 }));
  tw.position.y = 4.5; tower.add(tw);
  const sp = new THREE.Mesh(new THREE.ConeGeometry(1.7, 5.5, 4), snowy(new THREE.MeshStandardMaterial({ color: 0x2f3b3a, roughness: 0.7 }), { amount: 1 }));
  sp.position.y = 11.7; sp.rotation.y = Math.PI / 4; tower.add(sp);
  tower.position.set(-13, 0, -228);
  group.add(tower);

  // scia della luce: particelle rosse che restano nell'aria
  const trailN = 420;
  const tg = new THREE.BufferGeometry();
  const tp = new Float32Array(trailN * 3), tb = new Float32Array(trailN);
  tg.setAttribute('position', new THREE.BufferAttribute(tp, 3));
  tg.setAttribute('birth', new THREE.BufferAttribute(tb, 1));
  const trailU = { uTime: { value: 0 }, uTex: { value: glowTexture() } };
  const trail = new THREE.Points(tg, new THREE.ShaderMaterial({
    uniforms: trailU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: `attribute float birth; uniform float uTime; varying float vA;
      void main(){ float age = uTime - birth; vec3 p = position + vec3(sin(birth*50.)*.3, -age*.25, cos(birth*40.)*.3) * age;
        vec4 mv = modelViewMatrix * vec4(p,1.); gl_Position = projectionMatrix * mv; vA = clamp(1. - age / 3.5, 0., 1.) * step(0., age);
        gl_PointSize = 60. * vA / -mv.z; }`,
    fragmentShader: 'uniform sampler2D uTex; varying float vA; void main(){ float a = texture2D(uTex, gl_PointCoord).a * vA; gl_FragColor = vec4(vec3(1.,.35,.22)*a, a); }',
  }));
  trail.frustumCulled = false;
  group.add(trail);
  let trailI = 0, lastEmit = 0;

  // percorso della camera e della luce
  const camPts = [V(-1.5, 7.5, -62), V(-0.5, 6, -86), V(0, 4.2, -112), V(0.6, 3, -140), V(-0.4, 3.2, -168), V(0, 3.6, -196), V(0, 2.6, -224), V(0, 2.1, -244)];
  const camCurve = new THREE.CatmullRomCurve3(camPts);
  const lightCurve = new THREE.CatmullRomCurve3([V(-2, 6, -78), V(-0.5, 4.5, -100), V(0.4, 3.3, -126), V(-0.6, 2.8, -152), V(0.5, 3, -180), V(0, 3, -206), V(0, 2.4, -232), V(0, 2, -248.2)]);
  const tmp = V();

  return {
    group,
    visibleIn(act, t) { return act === 1 || (act === 0 && t > 0.82) || (act === 2 && t < 0.02); },
    update(t, dt, time) {
      const lt = Math.min(1, t * 1.02);
      lightCurve.getPointAt(lt, tmp);
      const g = ctx.guide;
      g.pos.copy(tmp); g.pos.y += Math.sin(time * 2) * 0.1;
      // dall'oro di Myra al rosso della leggenda
      g.color.setHex(0xffd08a).lerp(new THREE.Color(0xff4b36), smooth(0.04, 0.2, t));
      g.size = 0.9 + Math.sin(time * 3) * 0.05 + smooth(0.9, 1, t) * 1.5;
      g.power = 1.0;
      g.visible = true;
      g.pulse = 0;
      autumn.u.uFront.value = fir.u.uFront.value = g.pos.z;
      winU.uFront.value = g.pos.z; winU.uTime.value = time;
      trailU.uTime.value = time;
      if (time - lastEmit > 0.03) {
        lastEmit = time;
        tp.set([g.pos.x, g.pos.y, g.pos.z], trailI * 3); tb[trailI] = time;
        trailI = (trailI + 1) % trailN;
        tg.attributes.position.needsUpdate = true; tg.attributes.birth.needsUpdate = true;
      }
      shared.uSnowEdge.value = -112;
    },
    cam(t, out, time, pointer) {
      const k = ease(t) * 0.25 + t * 0.75;
      camCurve.getPointAt(Math.min(0.999, k), out.pos);
      lightCurve.getPointAt(Math.min(1, k * 1.02 + 0.025), out.look);
      out.look.lerp(V(0, 2, -248), smooth(0.86, 1, t));
      out.pos.x += pointer.sx * 0.5; out.pos.y += pointer.sy * 0.25;
      out.fov = 44 - smooth(0.85, 1, t) * 10;
    },
    env(t, e) {
      const dusk = smooth(0.15, 0.55, t), night = smooth(0.5, 0.85, t);
      e.top.setHex(0x2b3d6b).lerp(new THREE.Color(0x1c2347), dusk).lerp(new THREE.Color(0x03060f), night);
      e.mid.setHex(0xd98f6a).lerp(new THREE.Color(0x8d5a6a), dusk).lerp(new THREE.Color(0x0d1a38), night);
      e.bot.setHex(0xffcf94).lerp(new THREE.Color(0xc77b5a), dusk).lerp(new THREE.Color(0x1c2a4a), night);
      e.sunCol.setRGB(1.0, 0.55, 0.3).multiplyScalar(1 - night);
      e.sunDir.set(0.55, 0.12 - dusk * 0.12, -1).normalize();
      e.stars = night;
      e.fogColor.copy(e.bot).lerp(e.mid, 0.5);
      e.fogDensity = lerp(0.008, 0.022, dusk) + night * 0.004;
      e.snow = smooth(0.35, 0.6, t) * 0.9;
      e.hemiSky.setHex(0xffe0b8).lerp(new THREE.Color(0x7d8fc0), night);
      e.hemiGround.setHex(0x5a4630).lerp(new THREE.Color(0x182038), night);
      e.hemi = lerp(0.85, 0.45, night);
      e.sun = 1.8 * (1 - night) * (1 - dusk * 0.4);
      e.sunColor.setHex(0xffb37a);
      e.snowCover = 1;
      e.exposure = 1;
      e.veil = smooth(0.93, 1, t) * 0.95;
      e.veilColor = 0xffe2b0;
    },
  };
}
