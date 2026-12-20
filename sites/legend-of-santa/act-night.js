// Atto V · Una notte, un mondo: il volo intorno al pianeta, poi giù tra montagne, mare, grattacieli e camini.
import * as THREE from 'three';
import { V, rng, smooth, lerp, ease, instanced, snowy, glowSprite, glowTexture } from './world.js';
import { buildSleigh, buildTeam } from './sleigh.js';

const SKY = V(0, 400, 0);   // il volo sopra il pianeta
const CITY = V(0, 0, 700);  // la discesa tra le case

export function buildNight(ctx) {
  const group = new THREE.Group();
  const r = rng(505);
  const mob = ctx.mobile;

  // ---------- il pianeta di notte ----------
  const planetU = { uTime: { value: 0 }, uSpin: { value: 0 } };
  const planet = new THREE.Mesh(new THREE.SphereGeometry(60, 128, 64), new THREE.ShaderMaterial({
    uniforms: planetU, fog: false,
    vertexShader: 'varying vec3 vN; varying vec3 vP; varying vec3 vV; void main(){ vN = normalize(normalMatrix*normal); vP = position; vec4 mv = modelViewMatrix*vec4(position,1.); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
    fragmentShader: `uniform float uTime, uSpin; varying vec3 vN; varying vec3 vP; varying vec3 vV;
      float h(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float n(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
        return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
      float fbm(vec3 p){ float a = .5, s = 0.; for(int i=0;i<5;i++){ s += a*n(p); p *= 2.03; a *= .5; } return s; }
      void main(){
        vec3 d = normalize(vP);
        float c = cos(uSpin), s = sin(uSpin);
        d = vec3(c*d.x - s*d.z, d.y, s*d.x + c*d.z);
        float land = smoothstep(.5, .53, fbm(d*2.2 + 3.));
        float ice = smoothstep(.9, .95, abs(d.y));
        vec3 ocean = vec3(.003,.008,.026), ground = vec3(.012,.013,.016);
        vec3 col = mix(ocean, ground, land);
        col = mix(col, vec3(.16,.19,.26), ice);
        float dens = land * (1.-ice) * smoothstep(.48,.78,fbm(d*9.));
        float city = step(.91, h(floor(d*600.))) * dens * dens;
        col += vec3(1.,.66,.32) * (city * (.8 + .2*sin(uTime*3. + h(floor(d*600.))*40.)) + dens * .06);
        float rim = pow(1. - max(dot(vN, vV), 0.), 6.);
        col += vec3(.2,.4,1.) * rim * .6;
        gl_FragColor = vec4(col, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  planet.position.copy(SKY).add(V(0, -72, -20));
  planet.rotation.x = 1.15; // l'equatore verso la slitta: si vedono continenti e città, non il ghiaccio
  group.add(planet);
  // velo di nuvole sottili sotto la slitta
  const cloudU = { uTime: { value: 0 } };
  const clouds = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.ShaderMaterial({
    uniforms: cloudU, transparent: true, depthWrite: false, fog: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float uTime; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec2 p = vUv*8. + vec2(0., uTime*.15); float f = n(p)*.5 + n(p*2.1)*.25 + n(p*4.3)*.125;
        float a = smoothstep(.45,.8,f) * smoothstep(.5,.2,length(vUv-.5));
        gl_FragColor = vec4(vec3(.62,.7,.9)*.55, a*.55); }`,
  }));
  clouds.rotation.x = -Math.PI / 2;
  clouds.position.copy(SKY).add(V(0, -6, -30));
  group.add(clouds);

  // ---------- la città ----------
  const city = new THREE.Group(); city.position.copy(CITY); group.add(city);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), snowy(new THREE.MeshStandardMaterial({ color: 0x9aa6bd, roughness: 1 }), { amount: 1 }));
  ground.rotation.x = -Math.PI / 2; city.add(ground);
  // mare a sinistra
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(200, 400), new THREE.MeshStandardMaterial({ color: 0x0a1426, roughness: 0.15, metalness: 0.6 }));
  sea.rotation.x = -Math.PI / 2; sea.position.set(-160, 0.05, -60); city.add(sea);
  // montagne all'orizzonte
  const mts = [];
  for (let i = 0; i < 24; i++) mts.push({ x: -150 + i * 13 + r() * 6, y: 0, z: -230 - r() * 40, sx: 14 + r() * 14, sy: 20 + r() * 30, sz: 14 + r() * 10, ry: r() * 3 });
  const mtGeo = new THREE.ConeGeometry(1, 1, 7); mtGeo.translate(0, 0.5, 0);
  city.add(instanced(mtGeo, snowy(new THREE.MeshStandardMaterial({ color: 0x2c3448, roughness: 1, flatShading: true }), { amount: 1.6 }), mts));
  // grattacieli con le finestre
  const towers = [];
  for (let i = 0; i < (mob ? 50 : 90); i++) {
    const side = r() < 0.5 ? -1 : 1;
    const x = side * (24 + r() * 50), z = -40 - r() * 120;
    const h = 14 + Math.pow(r(), 2) * 46;
    towers.push({ x, y: h / 2, z, sx: 4 + r() * 4, sy: h, sz: 4 + r() * 4 });
  }
  const towerMat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 } }]), fog: true,
    vertexShader: `varying vec3 vWP; varying vec3 vN;
      #include <fog_pars_vertex>
      void main(){ vec4 wp = modelMatrix * instanceMatrix * vec4(position,1.); vWP = wp.xyz; vN = normalize(mat3(modelMatrix*instanceMatrix)*normal);
        vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `varying vec3 vWP; varying vec3 vN; uniform float uTime;
      #include <fog_pars_fragment>
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      void main(){ vec2 uv = abs(vN.x) > .5 ? vWP.zy : vWP.xy; vec2 cell = floor(uv * vec2(1.4, 1.1)); vec2 f = fract(uv * vec2(1.4, 1.1));
        float win = step(.25, f.x) * step(f.x, .75) * step(.3, f.y) * step(f.y, .8);
        float on = step(.55, h(cell + floor(vWP.xz*.1)));
        vec3 c = vec3(.04,.05,.08) + vec3(1.,.78,.45) * win * on * (abs(vN.y) < .5 ? 1. : 0.) * .9;
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  city.add(instanced(new THREE.BoxGeometry(1, 1, 1), towerMat, towers));
  // case con i camini lungo la rotta
  const houses = [], roofs = [], chims = [], chimGlows = [];
  const roofShape = new THREE.Shape(); roofShape.moveTo(-0.6, 0); roofShape.lineTo(0, 0.5); roofShape.lineTo(0.6, 0); roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 1, bevelEnabled: false }); roofGeo.translate(0, 0, -0.5);
  for (let i = 0; i < (mob ? 40 : 70); i++) {
    const x = (r() - 0.5) * 40, z = 10 - i * 2.4 - r();
    if (Math.abs(x) < 2) continue;
    const w = 2.2 + r(), h = 1.8 + r() * 1.2, d = 2.4 + r();
    houses.push({ x, y: h / 2, z, sx: w, sy: h, sz: d, color: [0x8f8170, 0x7c6a5c, 0x9c8d78][(r() * 3) | 0] });
    roofs.push({ x, y: h, z, sx: w * 1.8, sy: w * 1.2, sz: d * 1.05, color: [0x2c2a2e, 0x3a2a24][(r() * 2) | 0] });
    const cx = x + w * 0.25, cy = h + 0.6, cz = z;
    chims.push({ x: cx, y: cy, z: cz, sx: 0.4, sy: 1, sz: 0.4 });
    const gl = glowSprite(0xff9d4a, 1.6, 0); gl.position.set(cx, cy + 0.7, cz); city.add(gl); chimGlows.push(gl);
  }
  city.add(instanced(new THREE.BoxGeometry(1, 1, 1), snowy(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), { amount: 0.5 }), houses));
  city.add(instanced(roofGeo, snowy(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }), { amount: 2 }), roofs));
  city.add(instanced(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x5a4a40, roughness: 1 }), chims));
  const winGlowMat = new THREE.MeshBasicMaterial({ color: 0xffb35c, side: THREE.DoubleSide });
  const hw = houses.map((h) => ({ x: h.x, y: h.sy * 0.45, z: h.z + h.sz / 2 + 0.02, sx: 0.5, sy: 0.7, sz: 1 }));
  city.add(instanced(new THREE.PlaneGeometry(1, 1), winGlowMat, hw));

  // slitta di questo atto
  const sleigh = buildSleigh();
  const team = buildTeam();
  const rig = new THREE.Group(); rig.add(sleigh.root, team.team);
  rig.rotation.y = Math.PI / 2; // il muso (+x) verso -z
  group.add(rig);

  // scia di luce dietro la slitta
  const TN = 500;
  const tg = new THREE.BufferGeometry();
  const tp = new Float32Array(TN * 3), tb = new Float32Array(TN).fill(-99);
  tg.setAttribute('position', new THREE.BufferAttribute(tp, 3)); tg.setAttribute('birth', new THREE.BufferAttribute(tb, 1));
  const trailU = { uTime: { value: 0 }, uTex: { value: glowTexture() } };
  const trail = new THREE.Points(tg, new THREE.ShaderMaterial({
    uniforms: trailU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: 'attribute float birth; uniform float uTime; varying float vA; void main(){ float age = uTime-birth; vec3 p = position + vec3(sin(birth*50.),-1.,cos(birth*40.))*age*.3; vec4 mv = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*mv; vA = clamp(1.-age/2.6,0.,1.); gl_PointSize = 120.*vA/-mv.z; }',
    fragmentShader: 'uniform sampler2D uTex; varying float vA; void main(){ float a = texture2D(uTex, gl_PointCoord).a*vA; gl_FragColor = vec4(vec3(1.,.8,.48)*a, a); }',
  }));
  trail.frustumCulled = false;
  group.add(trail);
  let ti = 0, lastE = 0;

  const sp = V(), look = V();
  const flyPos = (t, out) => {
    // fase A: sopra il pianeta (0 → 0.4); fase B: sulla città (0.44 → 1)
    if (t < 0.42) {
      const k = t / 0.42;
      out.copy(SKY).add(V(Math.sin(k * 3) * 3, Math.sin(k * 6) * 0.8, -k * 12));
    } else {
      const k = smooth(0.42, 1, t);
      const z = 30 - k * 190;
      const y = lerp(26, 9, smooth(0.42, 0.55, t)) + Math.sin(k * 14) * 0.6 + smooth(0.9, 1, t) * 40;
      out.copy(CITY).add(V(Math.sin(k * 5) * 5, y, z));
    }
    return out;
  };

  return {
    group,
    visibleIn(act) { return act === 4; },
    update(t, dt, time) {
      planetU.uTime.value = time; cloudU.uTime.value = time;
      planetU.uSpin.value = 1.6 + t * 4;
      towerMat.uniforms.uTime.value = time;
      planet.visible = clouds.visible = t < 0.46;
      city.visible = t > 0.36;
      flyPos(t, sp);
      rig.position.copy(sp);
      rig.rotation.z = Math.sin(time * 0.8) * 0.05;
      rig.rotation.x = Math.sin(time * 0.6) * 0.04;
      team.run(time, 1.1, 1);
      // regali nei camini: ogni camino si accende quando la slitta ci passa sopra
      const sz = sp.z - CITY.z;
      chimGlows.forEach((g) => {
        const d = sz - g.position.z;
        const flare = Math.exp(-d * d * 0.05) * 2;
        const lit = d < 0 ? 1 : 0;
        g.material.opacity = Math.min(1.3, lit * (0.55 + Math.sin(time * 5 + g.position.x) * 0.1) + flare);
        g.scale.setScalar(1.6 + flare * 1.2);
      });
      trailU.uTime.value = time;
      if (time - lastE > 0.02) {
        lastE = time;
        const tail = sp.clone().add(V(0, 0.8, 1.2));
        tp.set([tail.x, tail.y, tail.z], ti * 3); tb[ti] = time; ti = (ti + 1) % TN;
        tg.attributes.position.needsUpdate = true; tg.attributes.birth.needsUpdate = true;
      }
      ctx.guide.visible = false;
    },
    cam(t, out, time, pointer) {
      flyPos(t, sp);
      const wide = 1 - smooth(0.0, 0.18, t) * 0.5;
      const off = t < 0.42 ? V(3.5 * wide, 2.6 + wide * 3, 9 + wide * 6) : V(4, 3.4, 10);
      out.pos.copy(sp).add(off);
      look.copy(sp).add(V(0, t < 0.42 ? -2 : -1, -6));
      out.look.copy(look);
      // l'utente può spostare un poco la visuale
      out.pos.x += pointer.sx * 3; out.pos.y += pointer.sy * 1.6;
      out.fov = t < 0.42 ? 50 : 56;
    },
    env(t, e) {
      const cityPhase = smooth(0.4, 0.46, t);
      e.top.setHex(0x01030a); e.mid.setHex(0x06102a).lerp(new THREE.Color(0x0b1838), cityPhase); e.bot.setHex(0x0e1a3a).lerp(new THREE.Color(0x2a3456), cityPhase);
      e.sunCol.setRGB(0, 0, 0);
      e.stars = 1;
      e.fogColor.setHex(0x0e1a3a).lerp(new THREE.Color(0x1a2444), cityPhase);
      e.fogDensity = lerp(0.0, 0.006, cityPhase);
      e.snow = cityPhase * 0.6;
      e.hemiSky.setHex(0x8aa0d8); e.hemiGround.setHex(0x1a2238);
      e.hemi = 0.55;
      e.sun = 0.6; e.sunColor.setHex(0x9fb4ff);
      e.snowCover = 1;
      e.exposure = 1;
      e.veil = Math.max((1 - smooth(0, 0.05, t)) * 0.95, Math.sin(Math.PI * smooth(0.37, 0.47, t)) * 0.95, smooth(0.95, 1, t) * 0.98);
      e.veilColor = t > 0.9 ? 0x04060d : 0xdfe6ff;
      e.rush = t < 0.42 ? 0.3 : 0.6;
    },
  };
}
