// Sala 00 — ingresso. La scultura dell'hero: centinaia di barre d'acciaio che passano da sfera ad anello,
// spirale, forma monumentale. La sequenza è una timeline GSAP che gira da sola nell'ingresso; lo scroll vi
// si somma (stessa variabile m), quindi scorrendo la trasformazione prosegue e, tornando indietro, si riavvolge.
import * as THREE from 'three';
import { quality, seg } from '../../_shared/engine/vol3/index.js';
import { Sculpture, FORM } from '../sculpture.js';

const ORDER = [FORM.sphere, FORM.ring, FORM.spiral, FORM.monument];

export const HALL_COUNT = quality.pick(900, 600, 350);

export function createHall(ctx, room) {
  const { gsap, stage } = ctx;
  const group = new THREE.Group();
  const center = new THREE.Vector3(0, 6.9, 0);
  const sc = new Sculpture({ max: HALL_COUNT, scale: 3.4, elem: [0.6, 0.16, 0.045] });
  sc.mesh.position.copy(center);
  sc.uniforms.uBehave.value.set(0.55, 0.3, 0, 0);
  group.add(sc.mesh);

  // Coreografia GSAP: quattro stati con una pausa su ognuno, poi di nuovo la sfera (m = 4 ≡ 0).
  const auto = { m: 0 };
  const tl = gsap.timeline({ repeat: -1, paused: true });
  for (let v = 1; v <= 4; v++) tl.to(auto, { m: v, duration: 3.6, ease: 'power3.inOut' }, '+=2.6');
  let playing = false;
  const state = { count: HALL_COUNT, m: 0, form: 'sphere', push: 0 };

  return {
    group,
    shadow: { center: [0, 0], size: 17, strength: 0.42 },
    debug: state,
    update(local, t, dt, pointer, isCurrent) {
      const want = isCurrent && !ctx.reducedMotion && local < 0.9;
      if (want !== playing) { playing = want; if (want) tl.play(); else tl.pause(); }
      const m = auto.m + seg(local, 0.1, 0.8, (x) => x) * 3;
      const a = Math.floor(m) % 4, b = (a + 1) % 4;
      sc.setForms(ORDER[a], ORDER[b], m - Math.floor(m));
      state.m = m; state.form = Object.keys(FORM).find((k) => FORM[k] === ORDER[m % 1 > 0.5 ? b : a]);
      sc.tick(dt * stage.motion);
      sc.mesh.rotation.y = sc.time * 0.06;

      state.push = sc.pointerPush(stage.camera, pointer, isCurrent && pointer.inside, dt);
    },
    dispose() { tl.kill(); sc.dispose(); },
  };
}
