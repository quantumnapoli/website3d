// Porta + Atto I · La luce: la porta nella neve, il buio, la luce toccata che diventa stella, Myra all'alba.
import * as THREE from 'three';
import { V, rng, smooth, lerp, instanced, snowy, glowSprite, ease } from './world.js';

export function buildLight(ctx) {
  const group = new THREE.Group();
  const r = rng(101);

  // ---------- la porta ----------
  const door = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x3a2519, roughness: 0.85 });
  const woodDark = new THREE.MeshStandardMaterial({ color: 0x20140d, roughness: 0.9 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: 0.5, metalness: 0.8 });
  const stone = snowy(new THREE.MeshStandardMaterial({ color: 0x55565e, roughness: 0.95, flatShading: true }), { amount: 1.2 });
  // arco di pietra
  const W = 2.6, H = 4.2;
  const arch = new THREE.Shape();
  arch.moveTo(-W / 2 - 0.55, 0); arch.lineTo(-W / 2 - 0.55, H - 0.4); arch.absarc(0, H - 0.4, W / 2 + 0.55, Math.PI, 0, true); arch.lineTo(W / 2 + 0.55, 0); arch.lineTo(W / 2, 0); arch.lineTo(W / 2, H - 0.4);
  arch.absarc(0, H - 0.4, W / 2, 0, Math.PI, false); arch.lineTo(-W / 2, 0); arch.closePath();
  const archGeo = new THREE.ExtrudeGeometry(arch, { depth: 0.9, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 1, curveSegments: 24 });
  archGeo.translate(0, 0, -0.45);
  door.add(new THREE.Mesh(archGeo, stone));
  // due ante con assi verticali
  const leafShape = (side) => {
    const s = new THREE.Shape();
    s.moveTo(0, 0); s.lineTo(W / 2, 0); s.lineTo(W / 2, H - 0.4);
    // quarto d'arco della lunetta
    for (let i = 0; i <= 16; i++) { const a = (i / 16) * (Math.PI / 2); s.lineTo((W / 2) * Math.cos(a) * 1, H - 0.4 + (W / 2) * Math.sin(a)); }
    s.lineTo(0, H - 0.4 + W / 2); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: false, curveSegments: 16 });
    g.translate(0, 0, -0.07);
    if (side < 0) g.scale(-1, 1, 1);
    return g;
  };
  const leaves = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * W / 2, 0, 0);
    const leaf = new THREE.Mesh(leafShape(1), wood);
    // il pannello è disegnato da 0 (centro) a W/2 (cardine): lo porto nello spazio del cardine
    leaf.scale.x = side; leaf.position.x = -side * W / 2;
    pivot.add(leaf);
    for (let i = 1; i < 5; i++) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(0.03, H - 0.5, 0.02), woodDark);
      plank.position.set(-side * (i * W / 10), (H - 0.5) / 2, 0.08);
      pivot.add(plank);
    }
    for (const y of [0.9, 2.9]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(W / 2 - 0.15, 0.1, 0.03), iron);
      band.position.set(-side * (W / 4), y, 0.09);
      pivot.add(band);
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.02, 8, 20), iron);
    ring.position.set(-side * (W / 2 - 0.25), 1.9, 0.12);
    pivot.add(ring);
    door.add(pivot);
    leaves.push({ pivot, side });
  }
  // luce calda che filtra dalle fessure: un piano dietro la porta
  const behind = new THREE.Mesh(new THREE.PlaneGeometry(W, H + 1), new THREE.MeshBasicMaterial({ color: 0xffd39a, transparent: true, opacity: 0, fog: false }));
  behind.position.set(0, H / 2, -0.3);
  door.add(behind);
  const seam = glowSprite(0xffc477, 2.2, 0.0);
  seam.position.set(0, 2.1, 0.2); seam.scale.set(0.6, 4.6, 1);
  door.add(seam);
  group.add(door);

  // campo di neve intorno alla porta, con sassi e due lanterne
  const snowField = new THREE.Mesh(new THREE.CircleGeometry(60, 64), new THREE.MeshStandardMaterial({ color: 0xc9d3e6, roughness: 1 }));
  snowField.rotation.x = -Math.PI / 2;
  group.add(snowField);
  const drifts = [];
  for (let i = 0; i < 70; i++) { const a = r() * Math.PI * 2, d = 3 + r() * 30; drifts.push({ x: Math.cos(a) * d, y: -0.2, z: Math.sin(a) * d + 4, sx: 1 + r() * 3, sy: 0.3 + r() * 0.6, sz: 1 + r() * 2.5, ry: r() * 3 }); }
  const doorland = new THREE.Group();
  group.add(doorland);
  doorland.add(instanced(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshStandardMaterial({ color: 0xd4ddef, roughness: 1 }), drifts));
  const pines = [];
  for (let i = 0; i < 46; i++) { const a = (r() - 0.5) * Math.PI * 1.5 + Math.PI, d = 14 + r() * 26; pines.push({ x: Math.sin(a) * d * 1.4, y: 0, z: Math.cos(a) * d - 6, s: 1.2 + r() * 1.6, ry: r() * 6 }); }
  const pineGeo = new THREE.ConeGeometry(1, 4.4, 7); pineGeo.translate(0, 2.2, 0);
  doorland.add(instanced(pineGeo, snowy(new THREE.MeshStandardMaterial({ color: 0x14261f, roughness: 1, flatShading: true }), { amount: 1.4 }), pines));
  const lanterns = [];
  for (const s of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.2, 8), iron);
    post.position.set(s * 2.4, 1.1, 0.9);
    group.add(post);
    const fl = glowSprite(0xffb35c, 1.6, 0.9);
    fl.position.set(s * 2.4, 2.3, 0.9);
    group.add(fl);
    lanterns.push(fl);
  }
  const lanternLight = new THREE.PointLight(0xffb066, 6, 14, 1.6);
  lanternLight.position.set(0, 2.6, 2.4);
  group.add(lanternLight);

  // ---------- Myra: città sulla costa, all'alba ----------
  const myra = new THREE.Group();
  const plaster = snowy(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, vertexColors: false }), { amount: 0 });
  const houses = [];
  const domes = [];
  const palette = [0xf6efe2, 0xf1e4cc, 0xfaf5ec, 0xead8b8, 0xf3e7d6, 0xe2cba6];
  for (let z = -22; z > -88; z -= 2.6) {
    for (let k = 0; k < 6; k++) {
      const side = k < 3 ? -1 : 1;
      const x = side * (3.2 + (k % 3) * 4.2 + r() * 2.4);
      if (x > 9) continue; // a destra c'è il mare
      const terrace = Math.max(0, (-x - 3) * 0.35);
      const w = 1.6 + r() * 2.2, h = 1.4 + r() * 2.6, d = 1.6 + r() * 2;
      houses.push({ x, y: terrace + h / 2, z: z + r() * 1.5, sx: w, sy: h, sz: d, ry: (r() - 0.5) * 0.2, color: palette[(r() * palette.length) | 0] });
      if (r() < 0.12) domes.push({ x, y: terrace + h, z, s: Math.min(w, d) * 0.5 });
    }
  }
  const houseMesh = instanced(new THREE.BoxGeometry(1, 1, 1), plaster, houses);
  myra.add(houseMesh);
  myra.add(instanced(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xc9b089, roughness: 0.8 }), domes));
  // la basilica: corpo, abside, cupola e colonnato
  const basil = new THREE.Group();
  const stoneWarm = new THREE.MeshStandardMaterial({ color: 0xd7c3a1, roughness: 0.85 });
  const nave = new THREE.Mesh(new THREE.BoxGeometry(6, 5, 12), stoneWarm); nave.position.y = 2.5; basil.add(nave);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.6, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xb89a6c, roughness: 0.6 })); dome.position.y = 5.6; basil.add(dome);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.7, 0.8, 32), stoneWarm); drum.position.y = 5.3; basil.add(drum);
  const cols = [];
  for (let i = 0; i < 8; i++) cols.push({ x: -3.6 + i * 1.03, y: 1.6, z: 6.4 });
  basil.add(instanced(new THREE.CylinderGeometry(0.18, 0.22, 3.2, 12), stoneWarm, cols));
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(8, 0.4, 1), stoneWarm); lintel.position.set(0, 3.4, 6.4); basil.add(lintel);
  basil.position.set(-12, 2.5, -56);
  basil.rotation.y = 0.5;
  myra.add(basil);
  // ulivi e cipressi
  const olives = [], cypress = [];
  for (let i = 0; i < 90; i++) {
    const x = -2 - r() * 26, z = -20 - r() * 70;
    if (r() < 0.6) olives.push({ x, y: Math.max(0, (-x - 3) * 0.35) + 1.2, z, s: 0.7 + r() * 0.6 });
    else cypress.push({ x, y: Math.max(0, (-x - 3) * 0.35), z, sx: 0.8, sz: 0.8, sy: 0.7 + r() * 0.5 });
  }
  myra.add(instanced(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0x6f7a4e, roughness: 1, flatShading: true }), olives));
  const cyGeo = new THREE.ConeGeometry(0.32, 3, 8); cyGeo.translate(0, 1.5, 0);
  myra.add(instanced(cyGeo, new THREE.MeshStandardMaterial({ color: 0x3b4a2c, roughness: 1, flatShading: true }), cypress));
  // terreno a terrazze e mare
  const groundGeo = new THREE.PlaneGeometry(80, 120, 60, 80);
  groundGeo.rotateX(-Math.PI / 2);
  const gp = groundGeo.attributes.position;
  for (let i = 0; i < gp.count; i++) { const x = gp.getX(i); gp.setY(i, Math.max(0, (-x - 3) * 0.35) - Math.max(0, x - 22) * 0.2 + Math.sin(gp.getZ(i) * 0.3) * 0.15); }
  groundGeo.computeVertexNormals();
  const ground = new THREE.Mesh(groundGeo, new THREE.MeshStandardMaterial({ color: 0xb39a72, roughness: 1 }));
  ground.position.set(-10, 0, -55);
  myra.add(ground);
  const seaU = { uTime: { value: 0 }, uSky: { value: new THREE.Color(0xf6c38a) }, uDeep: { value: new THREE.Color(0x163a52) } };
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 400, 1, 1), new THREE.ShaderMaterial({
    uniforms: seaU, fog: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(vP,1.); }',
    fragmentShader: `uniform float uTime; uniform vec3 uSky, uDeep; varying vec3 vP;
      void main(){ float w = sin(vP.x*.8+uTime)*.5+sin(vP.z*1.3-uTime*1.2)*.5; float glint = pow(max(0.,sin(vP.x*3.+w*2.+uTime*2.)*sin(vP.z*2.7-uTime)),12.);
      float far = smoothstep(10.,160.,length(vP.xz-cameraPosition.xz));
      vec3 c = mix(uDeep, uSky*.8, far*.9) + uSky*glint*.6*(1.-far);
      gl_FragColor = vec4(c,1.);
      #include <colorspace_fragment>
      }`,
  }));
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(212, -0.4, -60);
  myra.add(sea);
  group.add(myra);

  // ---------- la luce nel buio e la stella ----------
  const burst = (() => {
    const n = 900;
    const g = new THREE.BufferGeometry();
    const p = new Float32Array(n * 3), dir = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const v = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize();
      // le punte della stella: più particelle lungo 5 direzioni
      if (i % 3 === 0) { const a = ((i % 5) / 5) * Math.PI * 2 + Math.PI / 2; v.set(Math.cos(a), Math.sin(a), (r() - 0.5) * 0.2).normalize(); }
      dir.set([v.x * (0.4 + r()), v.y * (0.4 + r()), v.z * (0.4 + r())], i * 3);
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('dir', new THREE.BufferAttribute(dir, 3));
    const u = { uT: { value: 0 }, uTime: { value: 0 } };
    const m = new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: `attribute vec3 dir; uniform float uT, uTime; varying float vA;
        void main(){ float e = 1. - pow(1. - uT, 3.); vec3 p = dir * e * 3.2; p.y -= uT*uT*.6;
          vec4 mv = modelViewMatrix * vec4(p,1.); gl_Position = projectionMatrix*mv; vA = (1.-uT) * step(.001,uT); gl_PointSize = 70. * (1.-uT*.6) / -mv.z; }`,
      fragmentShader: 'varying float vA; void main(){ float a = smoothstep(.5,0.,length(gl_PointCoord-.5))*vA; gl_FragColor = vec4(vec3(1.,.82,.5)*a, a); }',
    });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false;
    return { pts, u };
  })();
  group.add(burst.pts);
  const lightHome = V(0, 1.7, -16);
  burst.pts.position.copy(lightHome);

  const state = { open: 0, touched: false, touchT: -1, time: 0 };
  ctx.pick.register(() => ctx.guide.core, () => {
    if (ctx.act !== 0 || state.touched) return false;
    state.touched = true; state.touchT = state.time;
    ctx.sound.bell(1.4); ctx.sound.shimmer();
    ctx.release('light');
    return true;
  });

  return {
    group,
    get touched() { return state.touched; },
    setOpen(v) { state.open = v; },
    update(t, dt, time) {
      state.time = time;
      const o = ease(Math.min(1, state.open));
      leaves.forEach(({ pivot, side }) => { pivot.rotation.y = -side * o * 1.75; });
      behind.material.opacity = o * 0.9;
      seam.material.opacity = (1 - o) * 0.55 + Math.sin(time * 1.7) * 0.05;
      lanterns.forEach((l, i) => { l.material.opacity = 0.75 + Math.sin(time * 9 + i * 2) * 0.12; });
      door.visible = snowField.visible = doorland.visible = t < 0.2;
      lanternLight.intensity = 6 * (1 - smooth(0.05, 0.15, t));
      myra.visible = t > 0.45;
      seaU.uTime.value = time;
      // la stella: esplode dal tocco
      const bt = state.touchT > 0 ? Math.min(1, (time - state.touchT) / 2.6) : 0;
      burst.u.uT.value = bt;
      // la luce guida
      const g = ctx.guide;
      const appear = smooth(0.08, 0.2, t);
      const dawn = smooth(0.55, 0.75, t);
      const star = state.touched ? Math.min(1, (time - state.touchT) / 1.4) : 0;
      g.pos.copy(lightHome);
      g.pos.y += Math.sin(time * 1.3) * 0.08;
      // dopo la sosta la stella si alza e precede la camera su Myra
      const lift = smooth(0.55, 1, t);
      g.pos.set(lerp(g.pos.x, -2, lift), lerp(g.pos.y, 6 + Math.sin(time) * 0.2, lift), lerp(g.pos.z, -78, lift));
      g.color.setHex(0xffd08a);
      g.size = (0.25 + appear * 0.75) * (1 + star * 0.6) * (1 + Math.sin(time * 2.2) * 0.06) * (1 - dawn * 0.25);
      g.power = appear * (1 + star) * (1 - dawn * 0.4);
      g.visible = t > 0.06;
      g.pulse = !state.touched && t > 0.4 && t < 0.56 ? 1 : 0;
    },
    cam(t, out, time, pointer) {
      // prima della porta (t = 0) → dentro il buio → la luce → in volo su Myra
      const o = ease(Math.min(1, state.open));
      const a = V(0, 1.75, 7.5 - o * 3.2);
      const b = V(0, 1.7, -4);
      const c = V(0, 1.7, -12.4);
      const d = V(0.4, 5.2, -30);
      const e = V(-1.5, 7.5, -62);
      let p, look;
      if (t < 0.12) { const k = ease(t / 0.12); p = a.clone().lerp(b, k); look = V(0, 1.9 - k * 0.2, -10); }
      else if (t < 0.5) { const k = ease((t - 0.12) / 0.38); p = b.clone().lerp(c, k); look = lightHome.clone(); }
      else if (t < 0.56) { p = c.clone(); look = lightHome.clone(); }
      else if (t < 0.8) { const k = ease((t - 0.56) / 0.24); p = c.clone().lerp(d, k); look = lightHome.clone().lerp(V(-3, 3, -60), k); }
      else { const k = ease((t - 0.8) / 0.2); p = d.clone().lerp(e, k); look = V(-3, 3, -60).lerp(V(-2, 5, -110), k); }
      p.x += pointer.sx * 0.35; p.y += pointer.sy * 0.2;
      out.pos.copy(p); out.look.copy(look); out.fov = 42;
    },
    env(t, e) {
      const dark = smooth(0.06, 0.16, t) * (1 - smooth(0.56, 0.74, t));
      const dawn = smooth(0.56, 0.8, t);
      // notte di neve → buio pieno → alba dorata
      e.top.setHex(0x050a1c).lerp(new THREE.Color(0x000000), dark).lerp(new THREE.Color(0x2b3d6b), dawn);
      e.mid.setHex(0x0f1d3d).lerp(new THREE.Color(0x000000), dark).lerp(new THREE.Color(0xd98f6a), dawn);
      e.bot.setHex(0x1d2a4a).lerp(new THREE.Color(0x000000), dark).lerp(new THREE.Color(0xffcf94), dawn);
      e.sunCol.setRGB(1.0, 0.62, 0.32).multiplyScalar(dawn);
      e.sunDir.set(0.55, 0.12, -1).normalize();
      e.stars = 1 - Math.max(dark, dawn);
      e.fogColor.copy(e.bot).lerp(e.mid, 0.4);
      e.fogDensity = lerp(0.028, 0.2, dark) * (1 - dawn) + 0.005 * dawn;
      e.snow = 1 - smooth(0.06, 0.14, t);
      e.hemiSky.setHex(0x6d82b8).lerp(new THREE.Color(0xffe0b8), dawn);
      e.hemiGround.setHex(0x1a2238).lerp(new THREE.Color(0x5a4630), dawn);
      e.hemi = lerp(0.55, 0.02, dark) * (1 - dawn) + 1.25 * dawn;
      e.sun = 2.6 * dawn;
      e.sunColor.setHex(0xffc58a);
      e.snowCover = 0;
      e.exposure = 1;
    },
  };
}
