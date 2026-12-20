// Epilogo: di ritorno al Polo Nord. Lui scende, si volta, parla. Poi il cappello vola verso di noi e diventa il titolo.
import * as THREE from 'three';
import { V, rng, smooth, lerp, ease, instanced, glowSprite } from './world.js';
import { buildSanta, buildLightSanta } from './santa.js';
import { buildSleigh } from './sleigh.js';
import { buildAurora } from './act-north.js';

const O = V(0, 0, -700);

export function buildEpilogue(ctx) {
  const group = new THREE.Group();
  group.position.copy(O);
  const r = rng(606);

  const snow = new THREE.Mesh(new THREE.CircleGeometry(120, 64), new THREE.MeshStandardMaterial({ color: 0xdfe6f2, roughness: 1 }));
  snow.rotation.x = -Math.PI / 2; group.add(snow);
  const drifts = [];
  for (let i = 0; i < 60; i++) { const a = r() * Math.PI * 2, d = 6 + r() * 50; drifts.push({ x: Math.cos(a) * d, y: -0.3, z: Math.sin(a) * d - 10, sx: 2 + r() * 4, sy: 0.5 + r(), sz: 2 + r() * 3 }); }
  group.add(instanced(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshStandardMaterial({ color: 0xe6ecf6, roughness: 1 }), drifts));
  const sleigh = buildSleigh();
  sleigh.root.position.set(-3.2, 0, -4); sleigh.root.rotation.y = 0.5;
  group.add(sleigh.root);
  const aurora = buildAurora();
  aurora.mesh.position.set(0, 45, -120); aurora.mesh.rotation.x = 0.2;
  group.add(aurora.mesh);

  const fig = buildSanta();
  fig.root.position.set(0, 0, -1.5);
  fig.root.scale.setScalar(1.05);
  group.add(fig.root);
  const light = buildLightSanta(buildSanta().parts, ctx.mobile ? 5000 : 11000);
  light.points.position.copy(fig.root.position);
  light.points.scale.copy(fig.root.scale);
  group.add(light.points);
  const faceLight = new THREE.PointLight(0xffc48a, 0, 4, 1.4);
  faceLight.position.set(0, 1.9, 0.6);
  group.add(faceLight);
  const rim = new THREE.SpotLight(0xa9c4ff, 50, 20, 0.5, 0.7, 1.2); rim.position.set(0, 6, -8); rim.target = fig.root; group.add(rim);

  // il cappello che vola: copia staccata del cappello vero, nello spazio del gruppo
  const flyingHat = fig.hat.clone(true);
  flyingHat.visible = false;
  group.add(flyingHat);
  const hatGlow = glowSprite(0xffd08a, 2, 0);
  group.add(hatGlow);
  const hatHome = new THREE.Matrix4();
  const pHome = V(), qHome = new THREE.Quaternion(), sHome = V();

  return {
    group,
    visibleIn(act) { return act === 5; },
    update(t, dt, time) {
      const lightMode = ctx.variant === 'light';
      fig.root.visible = !lightMode;
      light.points.visible = lightMode;
      light.uniforms.uTime.value = time;
      light.uniforms.uForm.value = 1;
      aurora.u.uTime.value = time;
      // si volta verso di noi e fa un passo
      const turn = ease(smooth(0.04, 0.2, t));
      fig.root.rotation.y = lerp(Math.PI * 0.92, 0, turn);
      fig.root.position.z = -1.5 + ease(smooth(0.18, 0.4, t)) * 0.9;
      fig.head.rotation.x = lerp(0, -0.08, smooth(0.2, 0.3, t));
      fig.head.rotation.z = Math.sin(time * 0.7) * 0.02;
      light.points.rotation.y = fig.root.rotation.y;
      light.points.position.z = fig.root.position.z;
      light.uniforms.uGlow.value = 1 + smooth(0.2, 0.45, t) * 0.5;
      faceLight.intensity = smooth(0.1, 0.3, t) * 3;
      // il cappello: si toglie e vola verso la camera
      const lift = smooth(0.66, 0.74, t);
      const fly = smooth(0.72, 0.86, t);
      fig.root.updateMatrixWorld(true);
      fig.hat.visible = lift <= 0;
      flyingHat.visible = lift > 0 && !lightMode;
      hatHome.copy(group.matrixWorld).invert().multiply(fig.hat.matrixWorld);
      hatHome.decompose(pHome, qHome, sHome);
      const cam = ctx.camera.position.clone().sub(O).add(V(0, -0.05, 0));
      const p = pHome.clone().add(V(0.25 * lift, 0.35 * lift, 0.15 * lift)).lerp(cam.clone().add(V(0, 0.1, -0.25)), ease(fly));
      flyingHat.position.copy(p);
      flyingHat.quaternion.copy(qHome);
      flyingHat.rotateY(fly * 5); flyingHat.rotateZ(Math.sin(fly * 6) * 0.6 + lift * 0.4);
      flyingHat.scale.copy(sHome).multiplyScalar(1 + fly * 0.8);
      hatGlow.position.copy(p);
      hatGlow.material.opacity = lightMode ? Math.min(1, lift * 2) * (1 - fly * 0.3) : lift * 0.4;
      hatGlow.scale.setScalar(lightMode ? 1.2 + fly * 6 : 1 + fly * 3);
      ctx.guide.visible = false;
    },
    cam(t, out, time, pointer) {
      const push = ease(smooth(0.2, 0.66, t));
      out.pos.set(lerp(1.6, 0.15, push), lerp(2.1, 2.05, push), lerp(6.5, 2.2, push)).add(O);
      out.look.set(0, lerp(1.05, 1.75, push), -1.2).add(O);
      out.pos.x += pointer.sx * 0.25; out.pos.y += pointer.sy * 0.12;
      out.fov = lerp(40, 34, push);
    },
    env(t, e) {
      e.top.setHex(0x020511); e.mid.setHex(0x0a1834); e.bot.setHex(0x1f3258);
      e.sunCol.setRGB(0, 0, 0);
      e.stars = 1;
      e.fogColor.setHex(0x16264a);
      e.fogDensity = 0.016;
      e.snow = 0.8;
      e.hemiSky.setHex(0x9ab0e0); e.hemiGround.setHex(0x2a3550);
      e.hemi = 0.6;
      e.sun = 0.6; e.sunColor.setHex(0xa9c0ff);
      e.snowCover = 1;
      e.exposure = 1;
      e.veil = Math.max((1 - smooth(0, 0.06, t)) * 0.98, smooth(0.82, 0.88, t));
      e.veilColor = 0x04060d;
    },
  };
}
