// FRANTUMA: la macina.
// Una mola di granito in piedi corre in una vasca di pietra. Le olive sono sfere con attrito (PBD semplice) disegnate come ovoidi:
// quando la mola ci passa sopra si schiacciano secondo lo spazio che resta, si aprono in polpa, buttano gocce. Quelle frante
// ricadono dall'alto, intere, così si può premere quanto si vuole.
import * as THREE from 'three';
import { rng, oliveGeo, oliveMat, granite, NOISE3 } from './materia.js';

const TAU = Math.PI * 2, V3 = THREE.Vector3, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const PIANO = 0.62, RW = 1.5, SP = 0.66, ORB = 1.78, RIN = 0.62, ROUT = 2.72, RO = 0.172;

function letterGeo(gl, depth) {
  const sh = new THREE.ShapePath();
  for (const c of gl.p) {
    if (c[0] === 'm') sh.moveTo(c[1], c[2]); else if (c[0] === 'l') sh.lineTo(c[1], c[2]);
    else if (c[0] === 'q') sh.quadraticCurveTo(c[1], c[2], c[3], c[4]); else if (c[0] === 'c') sh.bezierCurveTo(c[1], c[2], c[3], c[4], c[5], c[6]);
  }
  const g = new THREE.ExtrudeGeometry(sh.toShapes(false), { depth, bevelEnabled: true, bevelThickness: 9, bevelSize: 6, bevelOffset: -6, bevelSegments: 2, curveSegments: 10 });
  return g;
}

export class Macina {
  constructor({ env, plaster, leaves, glyphs, mobile, quality = 1 }) {
    this.mobile = mobile; const N = this.N = mobile ? 170 : 270;
    const s = this.scene = new THREE.Scene(); s.environment = env; s.environmentIntensity = .5;
    this.camera = new THREE.PerspectiveCamera(30, 1.6, .5, 60);
    this.R = rng(5); this.theta = 1.18; this.om = 0; this.roll = 0; this.press = 0; this.olio = 0; this.count = 0; this.shake = 0; this.t = 0; this.crushEnergy = 0;

    // ---- luce di mezzogiorno ----
    s.add(new THREE.HemisphereLight(0xe6f0ff, 0xd8d3c4, .5));
    const sun = this.sun = new THREE.DirectionalLight(0xfff8ec, 4.2); sun.position.set(-5.2, 9.4, 6.4); sun.target.position.set(0, 1, -.6); s.add(sun, sun.target);
    sun.castShadow = true; const sz = mobile ? 1024 : 2048; sun.shadow.mapSize.set(sz, sz); sun.shadow.bias = -.0004; sun.shadow.normalBias = .028; sun.shadow.radius = 2.2;
    Object.assign(sun.shadow.camera, { left: -7.5, right: 7.5, top: 8, bottom: -5, near: 1, far: 26 });

    const G = granite(mobile ? 512 : 1024);
    // ---- muro e pavimento di calce con ombra di fronde ----
    const calce = (rep) => {
      const m = new THREE.MeshStandardMaterial({ color: 0xf1f0ec, roughness: .95, envMapIntensity: .7 }); m.userData.t = { value: 0 };
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uPl = { value: plaster }; sh.uniforms.uLv = { value: leaves }; sh.uniforms.uTm = m.userData.t;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>', '#include <project_vertex>\n vWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform sampler2D uPl, uLv; uniform float uTm;')
          .replace('#include <color_fragment>', `
            vec2 pu = ${rep === 'muro' ? 'vWp.xy' : 'vWp.xz'} * .17; vec4 pl = texture2D(uPl, pu); vec4 p2 = texture2D(uPl, pu * 3.1 + .3);
            diffuseColor.rgb *= .80 + .26 * pl.r + .14 * (p2.r - .5);
            diffuseColor.rgb *= mix(vec3(1.0), vec3(1.0, .985, .955), smoothstep(.45, .75, pl.g));
            vec2 lu = vec2(vWp.x + vWp.z * .5, ${rep === 'muro' ? 'vWp.y' : 'vWp.z'}) * .105 + vec2(sin(uTm * .5) * .006 + .12, cos(uTm * .37) * .005);
            float lf = texture2D(uLv, lu + (pl.g - .5) * .004).r;
            float zona = ${rep === 'muro' ? 'smoothstep(7.5, 3.6, distance(vWp.xy, vec2(6.2, 5.4)))' : 'smoothstep(4.5, 2.0, distance(vWp.xz, vec2(5.5, 1.0)))'};
            diffuseColor.rgb *= mix(vec3(1.0), vec3(.52, .56, .60) + .48 * lf, zona);`);
      };
      m.customProgramCacheKey = () => 'calce' + rep; return m;
    };
    this.calce = [calce('muro'), calce('terra')];
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(44, 30), this.calce[0]); wall.position.set(0, 8, -4.7); wall.receiveShadow = true; s.add(wall);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(44, 30), this.calce[1]); floor.rotation.x = -Math.PI / 2; floor.position.z = 8; floor.receiveShadow = true; s.add(floor);

    // ---- la scritta: lettere di pietra scura, si accorciano quando la mola passa ----
    const ink = new THREE.MeshStandardMaterial({ color: 0x1b200c, roughness: .62, envMapIntensity: .7 });
    this.letters = []; const rows = mobile ? ['FRAN', 'TUMA'] : ['FRANTUMA'];
    const Wd = mobile ? 5.9 : 13.1; const upm = glyphs.cap; this.word = new THREE.Group(); s.add(this.word);
    rows.forEach((w, ri) => {
      let tot = 0; for (const ch of w) tot += glyphs.g[ch].a; const k = Wd / tot; let x = -Wd / 2;
      const capH = mobile ? 3.05 : 3.5; const sy = capH / upm;
      for (const ch of w) {
        const gl = glyphs.g[ch], m = new THREE.Mesh(letterGeo(gl, 260), ink); m.scale.set(k, sy, .0021); const base = mobile ? (ri ? .9 : .9 + capH + .16) : .9;
        m.position.set(x, base, -3.95); m.castShadow = m.receiveShadow = true; this.word.add(m);
        this.letters.push({ m, sy, base, row: ri, cx: x + gl.a * k / 2, v: 0, s: 1, capH }); x += gl.a * k;
      }
    });
    const stone = (o = {}) => new THREE.MeshStandardMaterial({ map: G.map, bumpMap: G.bump, bumpScale: 1.6, roughness: .82, envMapIntensity: .8, ...o });
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(mobile ? 9 : 17, .9, 1.5), [0, 0, 1, 1, 0, 0].map((i) => this.calce[i])); shelf.position.set(0, .45, -3.95); shelf.castShadow = shelf.receiveShadow = true; s.add(shelf);

    // ---- vasca ----
    const P = (...a) => a.map(([x, y]) => new THREE.Vector2(x, y));
    const bmat = stone({ color: 0xdedcd6 }); bmat.map = G.map.clone(); bmat.map.repeat.set(9, 1.4); bmat.bumpMap = G.bump.clone(); bmat.bumpMap.repeat.set(9, 1.4);
    const basin = new THREE.Mesh(new THREE.LatheGeometry(P([3.12, 0], [3.16, .06], [3.16, .78], [3.10, .85], [2.92, .86], [2.84, .82], [2.76, PIANO + .03], [2.70, PIANO], [.0, PIANO]), 96), bmat);
    basin.castShadow = basin.receiveShadow = true; s.add(basin);
    // beccuccio frontale
    const lip = new THREE.Mesh(new THREE.BoxGeometry(.62, .2, .66), bmat); lip.position.set(0, .80, 3.2); lip.castShadow = lip.receiveShadow = true;

    // ---- perno, asse, mola ----
    const wood = new THREE.MeshStandardMaterial({ color: 0x6f5233, roughness: .8 });
    wood.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vO = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; ${NOISE3}`).replace('#include <color_fragment>', `float gr = n3(vec3(vO.x * 26.0, vO.y * 1.6, vO.z * 26.0)); diffuseColor.rgb *= .55 + .8 * gr; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42,.36,.27), .35 * n3(vO * vec3(9.0, .7, 9.0)));`);
    };
    const iron = new THREE.MeshStandardMaterial({ color: 0x2b2c2a, roughness: .5, metalness: .8 });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(.2, .23, 3.3, 20), wood); post.position.y = PIANO + 1.65; post.castShadow = true; s.add(post);
    [[.5, .27], [1.86, .25], [3.1, .23]].forEach(([y, r]) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r, .12, 24), iron); b.position.y = PIANO + y; b.castShadow = true; s.add(b); });
    const hub = new THREE.Mesh(new THREE.LatheGeometry(P([.66, 0], [.62, .16], [.42, .30], [.0, .34]), 40), bmat); hub.position.y = PIANO; hub.castShadow = hub.receiveShadow = true; s.add(hub);
    this.arm = new THREE.Group(); s.add(this.arm);
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(.105, .105, 2.75, 16), wood); axle.rotation.z = Math.PI / 2; axle.position.set(1.18, PIANO + RW, 0); axle.castShadow = true; this.arm.add(axle);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, .1, 20), iron); cap.rotation.z = Math.PI / 2; cap.position.set(ORB + SP / 2 + .13, PIANO + RW, 0); cap.castShadow = true; this.arm.add(cap);
    // mola: profilo tornito con spigoli consumati, facce a scalpello, collo e foro
    const h = SP / 2, prof = P([.13, -h - .02], [.34, -h - .02], [.37, -h + .02], [.42, -h + .03], [RW - .16, -h], [RW - .05, -h + .05], [RW, -h + .15], [RW, h - .15], [RW - .05, h - .05], [RW - .16, h], [.42, h - .03], [.37, h - .02], [.34, h + .02], [.13, h + .02]);
    const wg = new THREE.LatheGeometry(prof, 120); const wp = wg.attributes.position, wu = wg.attributes.uv;
    for (let i = 0; i < wp.count; i++) { const x = wp.getX(i), y = wp.getY(i), z = wp.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x); const face = Math.abs(y) > h - .06; if (face) wu.setXY(i, x * .3 + .5, z * .3 + .5); else wu.setXY(i, i / wp.count * 3.2, y * .3); const k = 1 + (Math.sin(a * 7) * .0018 + Math.sin(a * 17 + 2) * .0016 + Math.sin(a * 41) * .001) * (r > 1 ? 1 : 0); wp.setX(i, x * k); wp.setZ(i, z * k); }
    wg.computeVertexNormals();
    const wm = this.wheelMat = new THREE.MeshPhysicalMaterial({ map: G.map, bumpMap: G.bump, bumpScale: 2.2, color: 0xcfcdc8, roughness: .8, envMapIntensity: .85 }); wm.userData.wet = { value: 0 };
    wm.onBeforeCompile = (sh) => {
      sh.uniforms.uWet = wm.userData.wet;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vO = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; uniform float uWet; ${NOISE3}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float r_ = length(vO.xz), an_ = atan(vO.z, vO.x);
          float gro = abs(fract(an_ / 6.28318 * 30.0 + r_ * .55) - .5) * 2.0; float cut = smoothstep(.16, .03, gro) * step(.46, r_) * smoothstep(${(RW - .06).toFixed(2)}, ${(RW - .2).toFixed(2)}, r_) * step(${(h - .06).toFixed(3)}, abs(vO.y));
          diffuseColor.rgb *= 1.0 - .38 * cut; diffuseColor.rgb *= .82 + .3 * n3(vO * 2.1);
          float drip = n3(vec3(an_ * 5.0, r_ * 1.2, vO.y * 3.0)) * .5 + n3(vec3(an_ * 17.0, r_ * 2.0, 2.0)) * .3;
          float wq = uWet * .62 - (${RW.toFixed(2)} - r_) + drip * .62 * uWet - .20; float wet = smoothstep(.0, .05, wq);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * mix(vec3(.62, .70, .16), vec3(.36, .46, .02), smoothstep(.0, .4, wq)), wet);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .14, wet);');
    };
    this.wheel = new THREE.Mesh(wg, wm); this.wheel.castShadow = this.wheel.receiveShadow = true;
    this.wheelPivot = new THREE.Group(); this.wheelPivot.position.set(ORB, PIANO + RW, 0); this.wheelPivot.rotation.z = -Math.PI / 2; this.wheelPivot.add(this.wheel); this.arm.add(this.wheelPivot);

    // ---- olio e pasta nella vasca ----
    const pm = this.poolMat = new THREE.MeshPhysicalMaterial({ color: 0xa3b80a, roughness: .06, transparent: true, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1.25, depthWrite: false }); pm.userData.u = { uA: { value: 0 }, uTm: { value: 0 }, uW: { value: new V3() } };
    pm.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, pm.userData.u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>', '#include <project_vertex>\n vWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWp; uniform float uA, uTm; uniform vec3 uW; ${NOISE3}
        float hh(vec2 p){ float d = distance(p, uW.xz); return n3(vec3(p * 2.2, uTm * .35)) * .5 + n3(vec3(p * 5.0, uTm * .5)) * .16 + sin(d * 15.0 - uTm * 9.0) * exp(-d * 1.7) * .20 * uW.y; }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float nz = n3(vec3(vWp.xz * 1.9, 3.0)) * .6 + n3(vec3(vWp.xz * 5.5, 1.0)) * .28 + n3(vec3(vWp.xz * 14.0, 1.0)) * .12;
          float cv = uA * 1.25 - nz + .04; float al = smoothstep(.0, .045, cv);
          float th = smoothstep(.0, .5, cv); diffuseColor.rgb = mix(vec3(.42, .50, .03), vec3(.20, .275, .004), th); diffuseColor.a = al * mix(.62, .95, th);`)
        .replace('#include <normal_fragment_maps>', `
          vec2 e_ = vec2(.02, 0.0); float h0 = hh(vWp.xz); vec3 wn = normalize(vec3(-(hh(vWp.xz + e_.xy) - h0) / .02 * .16, 1.0, -(hh(vWp.xz + e_.yx) - h0) / .02 * .16));
          float edge = 1.0 - smoothstep(.0, .13, cv); wn = normalize(wn + vec3(n3(vec3(vWp.xz * 6.0, 7.0)) - .5, 0.0, n3(vec3(vWp.zx * 6.0, 5.0)) - .5) * edge * 1.6);
          normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz);`)
        .replace('#include <clearcoat_normal_fragment_begin>', 'vec3 clearcoatNormal = normal;');
    };
    this.pool = new THREE.Mesh(new THREE.RingGeometry(.4, 2.80, 96, 1), pm); this.pool.rotation.x = -Math.PI / 2; this.pool.position.y = PIANO + .012; this.pool.receiveShadow = true; this.pool.renderOrder = 2; s.add(this.pool);

    // ---- olive ----
    const og = oliveGeo(mobile ? 14 : 18, mobile ? 9 : 12); this.aO = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2); og.setAttribute('aO', this.aO);
    this.mesh = new THREE.InstancedMesh(og, oliveMat({ instanced: true, detail: 1 }), N); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; s.add(this.mesh);
    this.o = Array.from({ length: N }, (_, i) => ({ p: new V3(), v: new V3(), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(this.R() * 6, this.R() * 6, this.R() * 6)), sz: .88 + this.R() * .28, sq: 0, dead: 0, wait: 0, side: this.R() }));
    this.o.forEach((o, i) => { this.aO.setXY(i, this.R() < .46 ? this.R() * .34 : .5 + this.R() * .5, this.R() * 9); this.drop(o, true); });

    // ---- polpa: strappi schiacciati con il nocciolo ----
    const K = this.K = mobile ? 150 : 300; const pg = new THREE.IcosahedronGeometry(1, 3), pp = pg.attributes.position, pc = new Float32Array(pp.count * 3), v = new V3();
    for (let i = 0; i < pp.count; i++) { v.fromBufferAttribute(pp, i); const a = Math.atan2(v.z, v.x), lob = 1 + .22 * Math.sin(a * 3 + 1) + .14 * Math.sin(a * 5 + 2.2) + .09 * Math.sin(a * 11); const rr = Math.hypot(v.x, v.z); pp.setXYZ(i, v.x * lob, v.y * .26 + .10 * Math.sin(v.x * 7) * Math.cos(v.z * 6) * (v.y > 0 ? 1 : 0), v.z * lob); const sk = clamp((rr - .72) * 5); const c = new THREE.Color().setRGB(.235, .265, .022).lerp(new THREE.Color().setRGB(.15, .06, .09), sk * .8); pc.set([c.r, c.g, c.b], i * 3); }
    pg.setAttribute('color', new THREE.BufferAttribute(pc, 3)); pg.computeVertexNormals();
    this.pulp = new THREE.InstancedMesh(pg, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .32, clearcoat: .8, clearcoatRoughness: .12 }), K); this.pulp.receiveShadow = true; this.pulp.frustumCulled = false; s.add(this.pulp);
    this.pit = new THREE.InstancedMesh(oliveGeo(8, 6), new THREE.MeshStandardMaterial({ color: 0x8a6238, roughness: .7 }), K); this.pit.castShadow = true; this.pit.frustumCulled = false; s.add(this.pit);
    this.pl = Array.from({ length: K }, () => ({ s: 0, k: 0, x: 0, z: 0, a: 0, w: 1, px: 0, pz: 0, born: -9 })); this.pi = 0;

    // ---- gocce ----
    const D = this.D = mobile ? 70 : 150; this.dm = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshPhysicalMaterial({ color: 0xa9bf0a, roughness: .04, clearcoat: 1, envMapIntensity: 1.5 }), D); this.dm.frustumCulled = false; this.dm.castShadow = true; s.add(this.dm);
    this.dr = Array.from({ length: D }, () => ({ p: new V3(0, -9, 0), v: new V3(), l: 0, r: .02 })); this.di = 0;
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._s = new V3(); this._a = new V3(); this._e = new THREE.Euler();
    this.resize(1.6);
  }

  resize(asp) {
    const c = this.camera; c.aspect = asp; this.asp = asp;
    if (this.mobile || asp < 1) { c.fov = 33; this.cp = [0, 7.4, 18.6]; this.cl = [0, 3.2, 0]; } else { c.fov = 30; const k = Math.max(1, 1.78 / asp); this.cp = [0, 5.35, 11.6 * (.35 + .65 * k)]; this.cl = [0, 2.2, -.6]; }
    c.updateProjectionMatrix();
  }

  drop(o, first = false) {
    const a = this.R() * TAU, r = RIN + .2 + Math.sqrt(this.R()) * (ROUT - RIN - .4); o.p.set(Math.cos(a) * r, first ? 7 + this.R() * 9 : 6.2 + this.R() * 3, Math.sin(a) * r);
    o.v.set((this.R() - .5) * .6, first ? -3 : -5, (this.R() - .5) * .6); o.sq = 0; o.dead = 0; o.wait = 0;
  }
  drip(x, y, z, vx, vy, vz, r) { const d = this.dr[this.di = (this.di + 1) % this.D]; d.p.set(x, y, z); d.v.set(vx, vy, vz); d.l = 1; d.r = r; }

  crush(o, dir, strong) {
    this.count++; this.shake = Math.min(1, this.shake + .28); this.crushEnergy = Math.min(1, this.crushEnergy + .2);
    const q = this.pl[this.pi = (this.pi + 1) % this.K]; q.x = o.p.x; q.z = o.p.z; q.a = this.R() * TAU; q.w = .8 + this.R() * .6; q.s = 0; q.k = 1; q.px = (this.R() - .5) * .2; q.pz = (this.R() - .5) * .2; q.born = this.t;
    const n = this.mobile ? 2 : 4; for (let i = 0; i < n; i++) { const a = this.R() * TAU, k = 1 + this.R() * 2.2; this.drip(o.p.x, PIANO + .08, o.p.z, Math.cos(a) * k * .7 + dir.x * 1.2, 1.4 + this.R() * 3.0, Math.sin(a) * k * .7 + dir.z * 1.2, .016 + this.R() * .034); }
    o.dead = 1; o.wait = .5 + this.R() * 1.4; this.onCrush && this.onCrush(this.count);
  }

  step(dt) {
    const o = this.o, N = this.N, ct = Math.cos(this.theta), st = Math.sin(this.theta);
    const C = this._c || (this._c = new V3()); C.set(ct * ORB, PIANO + RW, st * ORB);
    const sgn = this.om >= 0 ? 1 : -1, tx = -st * sgn, tz = ct * sgn, sp = Math.abs(this.om) * ORB, dir = this._d || (this._d = new V3()); dir.set(tx, 0, tz);
    for (let i = 0; i < N; i++) {
      const a = o[i], p = a.p, v = a.v;
      if (a.dead) { a.wait -= dt; a.sq = 1; if (a.wait < 0) this.drop(a); continue; }
      v.y -= 14 * dt; p.addScaledVector(v, dt);
      const R = RO * a.sz, fl = PIANO + R * .82;
      let ground = false;
      if (p.y < fl) { p.y = fl; if (v.y < 0) v.y *= -.18; ground = true; const f = Math.exp(-dt * 3.4); v.x *= f; v.z *= f; }
      const r = Math.hypot(p.x, p.z);
      if (p.y < PIANO + 1.2) { if (r > ROUT - R) { const k = (ROUT - R) / r; p.x *= k; p.z *= k; const vn = (v.x * p.x + v.z * p.z) / (r * r); if (vn > 0) { v.x -= p.x * vn * 1.3; v.z -= p.z * vn * 1.3; } } }
      if (r < RIN + R && r > .001 && p.y < PIANO + 3.2) { const lim = p.y > PIANO + .4 ? .24 + R : RIN + R; if (r < lim) { const k = lim / r; p.x *= k; p.z *= k; v.x += p.x * .5; v.z += p.z * .5; } }
      // mola
      const dx = p.x - C.x, dz = p.z - C.z, ax = dx * ct + dz * st, t = dx * tx + dz * tz, dy = p.y - C.y; a.sq *= Math.exp(-dt * 2);
      if (Math.abs(ax) < SP / 2 + R) {
        const rr = Math.hypot(t, dy);
        if (rr < RW + R) {
          if (Math.abs(ax) > SP / 2 - .02) { const k = SP / 2 + R - Math.abs(ax), sg = Math.sign(ax); p.x += ct * sg * k * .5; p.z += st * sg * k * .5; v.x += ct * sg * .4; v.z += st * sg * .4; }
          else {
            const gap = RW - Math.sqrt(Math.max(0, RW * RW - t * t));
            if (sp > .12 && p.y < PIANO + R * 2.1) { a.sq = Math.max(a.sq, clamp(1 - gap / (2 * R))); v.x *= .8; v.z *= .8; if (a.sq > .88) { this.crush(a, dir, sp); continue; } }
            else { const k = RW + R - rr, nx = t / rr, ny = dy / rr; p.x += tx * nx * k; p.z += tz * nx * k; p.y += Math.max(ny * k, 0); v.x += tx * nx * k * 9; v.z += tz * nx * k * 9; }
          }
        }
      }
      // rotolamento
      if (ground || p.y < PIANO + .6) { const s2 = Math.hypot(v.x, v.z); if (s2 > .02) { this._a.set(v.z / s2, 0, -v.x / s2); this._q.setFromAxisAngle(this._a, s2 * dt / R); a.q.premultiply(this._q); } }
    }
    for (let i = 0; i < N; i++) {
      const a = o[i]; if (a.dead) continue;
      for (let j = i + 1; j < N; j++) {
        const b = o[j]; const dx = b.p.x - a.p.x; if (dx > .4 || dx < -.4 || b.dead) continue; const dz = b.p.z - a.p.z; if (dz > .4 || dz < -.4) continue; const dy = b.p.y - a.p.y; if (dy > .4 || dy < -.4) continue;
        const m = RO * (a.sz + b.sz) * .93, d2 = dx * dx + dy * dy + dz * dz; if (d2 > m * m || d2 < 1e-6) continue;
        const d = Math.sqrt(d2), k = (m - d) / d * .42, x = dx * k, y = dy * k, z = dz * k;
        a.p.x -= x; a.p.y -= y; a.p.z -= z; b.p.x += x; b.p.y += y; b.p.z += z;
        const rv = ((b.v.x - a.v.x) * dx + (b.v.y - a.v.y) * dy + (b.v.z - a.v.z) * dz) / d2 * .5; if (rv < 0) { a.v.x += dx * rv; a.v.y += dy * rv; a.v.z += dz * rv; b.v.x -= dx * rv; b.v.y -= dy * rv; b.v.z -= dz * rv; }
      }
    }
  }

  /** Il puntatore sposta le olive: punto sul piano della vasca, raggio e spinta. */
  poke(ray, vx, vz) {
    const y = PIANO + .25, t = (y - ray.origin.y) / ray.direction.y; if (!(t > 0)) return; const x = ray.origin.x + ray.direction.x * t, z = ray.origin.z + ray.direction.z * t;
    if (Math.hypot(x, z) > 3.2) return; const sp = Math.min(1, Math.hypot(vx, vz));
    for (const o of this.o) { const dx = o.p.x - x, dz = o.p.z - z, d = Math.hypot(dx, dz); if (d < .85 && o.p.y < PIANO + 1.2) { const k = (1 - d / .85) * sp; o.v.x += (dx / (d + .05) * 2.4 + vx * 2) * k; o.v.z += (dz / (d + .05) * 2.4 + vz * 2) * k; o.v.y += 2.6 * k * o.side; } }
  }

  update(dt, { hold, scroll = 0, press = 0, px = 0, py = 0 }) {
    this.t += dt; const target = hold ? 1.75 : 0; this.om += (target - this.om) * Math.min(1, dt * (hold ? 1.5 : 1.1));
    const extra = clamp(scroll, -3.5, 3.5); const w = this.om + extra; if (Math.abs(w) < .004) this.om = 0;
    const keep = this.om; this.om = w; const n = Math.min(4, Math.max(1, Math.ceil(dt / .017))), h = dt / n;
    for (let i = 0; i < n; i++) { this.theta += w * h; this.roll += w * h * ORB / RW; this.step(h); } this.om = keep;
    this.shake *= Math.exp(-dt * 6); this.crushEnergy *= Math.exp(-dt * 3);
    this.arm.rotation.y = -this.theta; this.wheel.rotation.y = this.roll; this.arm.position.y = this.shake * .02 * Math.sin(this.t * 60);
    this.wheelMat.userData.wet.value += (press - this.wheelMat.userData.wet.value) * Math.min(1, dt * 1.5);
    const u = this.poolMat.userData.u; u.uA.value += (clamp(press * 1.7 + (press > .001 ? .12 : 0)) - u.uA.value) * Math.min(1, dt * 2); u.uTm.value = this.t; u.uW.value.set(Math.cos(this.theta) * ORB, Math.min(1, Math.abs(w)), Math.sin(this.theta) * ORB); this.pool.visible = u.uA.value > .01; this.pool.position.y = PIANO + .012 + .11 * u.uA.value;
    this.calce.forEach((m) => { m.userData.t.value = this.t; });
    // istanze
    const M = this._m, S = this._s, Q = this._q; let p2 = this._a;
    this.o.forEach((o, i) => {
      if (o.dead) S.setScalar(0.0001), M.compose(p2.set(0, -5, 0), o.q, S);
      else if (o.sq > .02) { const k = 1 - o.sq * .86, R = RO * o.sz, w2 = 1 + o.sq * .75; M.makeRotationFromQuaternion(o.q); M.scale(S.set(R * .98, R * 1.22, R * .98)); const T = this._t || (this._t = new THREE.Matrix4()); T.makeScale(w2, k, w2); M.premultiply(T); M.setPosition(o.p.x, PIANO + (o.p.y - PIANO) * k, o.p.z); }
      else { const R = RO * o.sz; M.compose(o.p, o.q, S.set(R * .98, R * 1.22, R * .98)); }
      this.mesh.setMatrixAt(i, M);
    }); this.mesh.instanceMatrix.needsUpdate = true;
    this.pl.forEach((q, i) => {
      if (q.k) q.s += (1 - q.s) * Math.min(1, dt * 14); const s = q.s * .24 * q.w; Q.setFromAxisAngle(p2.set(0, 1, 0), q.a);
      M.compose(p2.set(q.x, PIANO + .03 + .06 * this.poolMat.userData.u.uA.value, q.z), Q, S.set(s || .0001, s || .0001, s || .0001)); this.pulp.setMatrixAt(i, M);
      Q.setFromEuler(this._e.set(1.5, q.a, q.w * 3)); const k = (q.s * .072) || .0001; M.compose(p2.set(q.x + q.px, PIANO + .09, q.z + q.pz), Q, S.set(k, k * 1.35, k)); this.pit.setMatrixAt(i, M);
    }); this.pulp.instanceMatrix.needsUpdate = this.pit.instanceMatrix.needsUpdate = true;
    this.dr.forEach((d, i) => {
      if (d.l > 0) { d.v.y -= 9.8 * dt; d.p.addScaledVector(d.v, dt); if (d.p.y < PIANO && Math.hypot(d.p.x, d.p.z) < 2.8 || d.p.y < 0) d.l = 0; }
      const r = d.l > 0 ? d.r : .0001, st = 1 + Math.min(1.4, d.v.length() * .14); Q.setFromUnitVectors(S.set(0, 1, 0), p2.copy(d.v).normalize()); M.compose(d.p, Q, S.set(r, r * st, r)); this.dm.setMatrixAt(i, M);
    }); this.dm.instanceMatrix.needsUpdate = true;
    // lettere: si accorciano quando la mola ci passa davanti e quando si preme
    const wx = Math.cos(this.theta) * ORB * 1.5, act = clamp(Math.abs(w) / 1.2);
    let below = 1;
    this.letters.forEach((L) => {
      const near = Math.exp(-Math.pow((L.cx - wx * (this.mobile ? .9 : 1.9)) / 1.5, 2)); const tg = 1 - act * near * .34 - this.crushEnergy * .05;
      L.v += (tg - L.s) * 120 * Math.min(dt, .03); L.v *= Math.exp(-dt * 9); L.s = clamp(L.s + L.v * Math.min(dt, .03), .3, 1.15);
      L.m.scale.y = L.sy * L.s; const under = this.mobile && L.row === 0 ? this.letters[this.letters.indexOf(L) + 4] : null; L.m.position.y = under ? under.base + under.capH * under.s + .16 : L.base;
    });
    const c = this.camera, k = press; c.position.set(this.cp[0] + px * .55 + Math.sin(this.t * 71) * this.shake * .018, this.cp[1] + py * .3 - k * .35 + Math.cos(this.t * 83) * this.shake * .018, this.cp[2] - k * (this.mobile ? 1.6 : 1.3)); c.lookAt(this.cl[0] + px * .12, this.cl[1] - k * .22, this.cl[2]);
  }
}
