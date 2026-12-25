// Molle: caramelle gelée con fisica molle su una tovaglia che cambia colore a ogni gusto.
// Lo scroll decide il gusto in scena, quanto si inclina la tovaglia, quanto pesa il lampone e dove sta la pressa;
// il resto (rimbalzi, scivolate, urti) lo fa la fisica in soft.js.
import { createExperience, seg, lerp, isMobile, reducedMotion, slab } from './_shared/engine/immersive/index.js';
import { SHAPES, shapeGeometry } from './shapes.js';
import { Soft, World } from './soft.js';
import { cloth, clothMesh, jellyMaterial, solidMaterial } from './jelly.js';

const C = { limone: '#ffc400', anguria: '#ff2136', kiwi: '#6cc21a', lampone: '#ff0a50', arancia: '#ff6a00' };
const TYPE = { limone: 1, anguria: 2, kiwi: 3, lampone: 4, arancia: 5 };
const SCENES = {
  cade: { field: '#b8e6ff', word: '#b8e6ff', text: '' },
  limone: { field: '#ffdc2e', word: '#ff9d00', text: 'salta', cut: 'sal ta' },
  anguria: { field: '#ff7d84', word: '#d2002f', text: 'scivola', cut: 'sci vo la' },
  kiwi: { field: '#a9e645', word: '#3f9c12', text: 'rotola', cut: 'ro to la' },
  lampone: { field: '#ff94c8', word: '#e0006a', text: 'si siede', cut: 'si sie de' },
  arancia: { field: '#ffb03a', word: '#f05a00', text: 'dondola', cut: 'don do la' },
  pressa: { field: '#bba3ff', word: '#7a4bf0', text: '', cut: '' },
  scatola: { field: '#7be3d0', word: '#7be3d0', text: '' },
  finale: { field: '#ff8fab', word: '#ff8fab', text: '' },
};
const FRUITS = Object.keys(TYPE);

createExperience({
  stage: { clearColor: 0xb8e6ff, fov: 32, near: .1, far: 400 },
  damping: 8,
  demoDuration: 60,
  async build({ THREE, stage, timeline, progress }) {
    const { renderer, scene, camera } = stage;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // gli shader consegnano già sRGB
    const portrait = () => window.innerWidth / window.innerHeight < .9;

    // --- parole stampate sulla tovaglia ---
    await document.fonts.load('200px "Bagel Fat One"').catch(() => {});
    const words = {};
    function printWord(id) {
      const tall = portrait(), key = id + tall; if (words[key]) return words[key];
      const c = Object.assign(document.createElement('canvas'), tall ? { width: 1024, height: 2048 } : { width: 2048, height: 1024 });
      const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
      const rows = SCENES[id].text ? (tall ? SCENES[id].cut.split(' ') : [SCENES[id].text]) : [];
      if (rows.length) {
        let size = 1400; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
        do { size -= 12; x.font = `${size}px "Bagel Fat One"`; } while (Math.max(...rows.map((r) => x.measureText(r).width)) > c.width * .95 || size * .8 * rows.length > c.height * .9);
        x.fillStyle = '#fff';
        const lh = tall ? size * .82 : 0;
        rows.forEach((r, i) => x.fillText(r, c.width / 2, c.height / 2 + size * .27 + (i - (rows.length - 1) / 2) * lh));
      }
      const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace;
      return (words[key] = t);
    }

    // --- corpi ---
    const world = new World();
    if (reducedMotion) world.g[1] = -15;
    const shadowScene = new THREE.Scene();
    const all = [];
    function make(name, { scale = 1, type = 0, color = '#fff', hz, friction, damp } = {}) {
      const body = new Soft(SHAPES[name], { scale, hz, friction, damp });
      const mat = jellyMaterial(type, color, body.half, scale), geo = shapeGeometry(name, isMobile ? .078 : .062);
      body.mesh = new THREE.Mesh(geo, mat.body); body.shade = new THREE.Mesh(geo, mat.shadow); body.u = mat.own; body.name = name; body.dust = 0;
      body.mesh.frustumCulled = body.shade.frustumCulled = false; body.mesh.visible = body.shade.visible = false;
      scene.add(body.mesh); shadowScene.add(body.shade); world.bodies.push(body); all.push(body);
      return body;
    }
    const letters = [['M', '#ff1f3d'], ['O', '#ff7a00'], ['L', '#ffc800'], ['L', '#5fc417'], ['E', '#ff1469']].map(([n, color]) => make(n, { color, hz: 4.4, friction: .3 }));
    progress(.45); await new Promise((r) => setTimeout(r));
    const big = {
      limone: make('limone', { scale: 1.42, type: 1, hz: 4.2 }), anguria: make('anguria', { scale: 1.42, type: 2, hz: 4.2, friction: .012 }),
      kiwi: make('kiwi', { scale: 1.42, type: 3, hz: 4.8, friction: .5 }), lampone: make('lampone', { scale: 1.42, type: 4, hz: 3.8 }),
      arancia: make('arancia', { scale: 1.42, type: 5, hz: 4.8, friction: .4 }),
    };
    progress(.75); await new Promise((r) => setTimeout(r));
    const MAX = 12;
    const small = FRUITS.flatMap((f) => Array.from({ length: 5 }, () => make(f, { scale: .72, type: TYPE[f], hz: 5, friction: .3 })));

    // --- tovaglia, scatola, pressa ---
    scene.add(clothMesh());
    const S = { size: isMobile ? 384 : 640 };
    const shadowRT = new THREE.WebGLRenderTarget(S.size, S.size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
    cloth.uShadow.value = shadowRT.texture;
    const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const TR = 2.55, box = new THREE.Group();
    const sq = (h, r, P = new THREE.Shape()) => { P.moveTo(-h + r, -h); P.lineTo(h - r, -h); P.quadraticCurveTo(h, -h, h, -h + r); P.lineTo(h, h - r); P.quadraticCurveTo(h, h, h - r, h); P.lineTo(-h + r, h); P.quadraticCurveTo(-h, h, -h, h - r); P.lineTo(-h, -h + r); P.quadraticCurveTo(-h, -h, -h + r, -h); return P; };
    const rim = sq(TR + .2, .66); rim.holes.push(sq(TR, .5, new THREE.Path()));
    box.add(new THREE.Mesh(new THREE.ExtrudeGeometry(rim, { depth: .86, bevelSize: .035, bevelThickness: .035, bevelSegments: 3, curveSegments: 10 }).rotateX(-Math.PI / 2), solidMaterial('#ffffff')));
    box.visible = false; scene.add(box);
    cloth.uTray.value.set(0, TR, .5);

    const press = new THREE.Group();
    const plate = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [2.05, 0], [2.2, .05], [2.27, .18], [2.27, .5], [2.2, .63], [2.05, .68], [.62, .72], [.48, .86], [.44, 1.2], [.44, 9]].map(([x, y]) => new THREE.Vector2(x, y)), 72), solidMaterial('#ffffff'));
    press.add(plate); press.visible = false; scene.add(press);

    // --- cambio di scena: il nuovo gusto cade e il suo colore si allarga dal punto d'impatto ---
    let current = null, since = 0, waveOn = false, clearA = new THREE.Color(), clearB = new THREE.Color();
    const q = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z)).toArray();
    function dropLetters(sugar) {
      const P = portrait() ? [[-2.2, -1.7], [0, -1.7], [2.1, -1.7], [-1.1, 1.5], [1.15, 1.5]] : [[-4.45, 0], [-1.95, .1], [.25, 0], [2.25, .1], [4.25, 0]];
      letters.forEach((b, i) => { b.dust = sugar; b.u.uDust.value = sugar; b.home = [P[i][0], P[i][1], 3]; b.place([P[i][0], 3.4 + i * 1.3, P[i][1]], q(0, (i % 2 ? -.12 : .12), (i % 2 ? 1 : -1) * .25), [0, -2, 0]); });
    }
    let boxed = [];
    const count = document.querySelector('[data-count]');
    const refreshCount = () => {
      count.textContent = boxed.length >= MAX ? 'Piena. Adesso scuotila.' : `${boxed.length} su ${MAX}`;
      document.querySelectorAll('[data-drop]').forEach((b) => { b.disabled = boxed.length >= MAX || boxed.filter((x) => x.name === b.dataset.drop).length >= 5; });
    };
    let sugar = 0;
    function dropIn(f, i = 0) {
      const b = small.find((s) => s.name === f && !s.active); if (!b || boxed.length >= MAX) return;
      const a = Math.random() * 6.28; b.dust = sugar; b.u.uDust.value = sugar; b.friction = .3;
      b.place([Math.cos(a) * 1.1, 3.6 + i * 1.3, Math.sin(a) * 1.1], q(Math.random() * 3, Math.random() * 3, Math.random() * 3), [0, -3, 0]);
      boxed.push(b); refreshCount();
    }
    const UP = [0, .149, 0, .989];
    const PILE = [[big.kiwi, 0], [big.arancia, 1], [big.anguria, 1], [big.limone, 1], [big.lampone, 1.5]];
    const cast = {
      cade: () => dropLetters(0),
      limone: () => big.limone.place([.1, 6, .3], q(0, .1, .5), [0, -6, 0]),
      anguria: () => big.anguria.place([-.2, 6, .3], q(0, -.05, -.3), [0, -6, 0]),
      kiwi: () => big.kiwi.place([0, 6, .3], q(0, .12, 0), [0, -6, 0]),
      lampone: () => big.lampone.place([0, 7, .2], q(0, .3, .1), [0, -8, 0]),
      arancia: () => big.arancia.place([0, 6, .3], q(0, .08, .45), [0, -6, 0]),
      pressa: () => ['kiwi', 'arancia', 'anguria', 'limone', 'lampone'].forEach((f, i) => {
        const b = big[f], pose = f === 'lampone' ? q(0, 0, 0) : q(-Math.PI / 2, 0, [0, .5, 2.7, -.6][i]);
        b.align = [pose, .05]; b.place([0, .75 + i * 1.25, 0], pose, [0, -1, 0]);
      }),
      scatola: () => { boxed = []; ['limone', 'lampone', 'kiwi', 'anguria'].forEach((f, i) => dropIn(f, i)); refreshCount(); },
      finale: () => dropLetters(1),
    };
    function setScene(id) {
      if (id === current) return;
      const first = current === null; current = id; since = 0;
      world.bodies.forEach((b) => {
        b.home = null; b.align = null; b.squash = 1; if (!b.active || b.exit) return;
        const s = Math.sign(b.c[0] + (Math.random() - .5) * .4) || 1;
        b.kick(s * (6 + Math.random() * 3), 7 + Math.random() * 3, 2 + Math.random() * 3, -s * 3); b.exit = .001;
      });
      boxed = [];
      const F = SCENES[id];
      cloth.cFA.value.copy(first ? new THREE.Color(F.field) : cloth.cFB.value); cloth.cWA.value.copy(cloth.cWB.value); cloth.uWA.value = cloth.uWB.value || printWord(id);
      cloth.cFB.value.set(F.field); cloth.cWB.value.set(F.word); cloth.uWB.value = printWord(id);
      cloth.uWave.value = first ? 999 : 0; waveOn = !first;
      clearA.copy(clearB); clearB.set(F.field); if (first) clearA.copy(clearB);
      cast[id]();
    }
    const fitBox = () => {
      const t = portrait(); cloth.uBox.value.set(...(t ? [5.6, 11.2, 0, -.6] : [12.6, 9.2, 0, -.2]));
      cloth.uArea.value = t ? 7.5 : 9;
    };
    fitBox();
    stage.onResize(() => { fitBox(); if (current) { cloth.uWB.value = printWord(current); cloth.uWA.value = cloth.uWB.value; } });

    // --- mano ---
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), P3 = new THREE.Vector3(), plane = new THREE.Plane();
    function touch(x, y) {
      ndc.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); ray.setFromCamera(ndc, camera);
      let best = null, bd = 1e9;
      for (const b of world.bodies) if (b.active && !b.exit) for (const k of b.balls) {
        const c = b.ballCentre(k); P3.set(...c); const d = ray.ray.distanceToPoint(P3);
        if (d < k.r * 1.1) { const z = P3.distanceTo(camera.position) - k.r; if (z < bd) { bd = z; best = { body: b, ball: k, at: [...c] }; } }
      }
      return best;
    }
    const ui = (e) => e.target.closest && e.target.closest('a,button,input,[data-ui]');
    let down = null;
    window.addEventListener('pointerdown', (e) => {
      if (ui(e)) return; const h = touch(e.clientX, e.clientY); down = { x: e.clientX, y: e.clientY, h };
      if (h && e.pointerType === 'mouse') { world.hold = h; plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()), P3.set(...h.at)); document.documentElement.style.cursor = 'grabbing'; e.preventDefault(); }
    });
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      if (world.hold) {
        ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(ndc, camera);
        if (ray.ray.intersectPlane(plane, P3)) world.hold.at = [P3.x, Math.max(.3, P3.y), P3.z];
      } else document.documentElement.style.cursor = !ui(e) && touch(e.clientX, e.clientY) ? 'grab' : '';
    }, { passive: true });
    window.addEventListener('pointerup', (e) => {
      const still = down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 10;
      if (still && down.h) { const { body, at } = down.h; ray.ray.direction.toArray(P3a); body.poke(at, P3a, 9, .9 * body.scale); body.kick(0, body.name === 'limone' && current === 'limone' ? 8.5 : 3.6, 0, (Math.random() - .5) * 2); }
      world.hold = null; down = null; document.documentElement.style.cursor = '';
    });
    const P3a = [0, 0, 0];

    document.querySelectorAll('[data-drop]').forEach((b) => b.addEventListener('click', () => dropIn(b.dataset.drop)));
    document.querySelector('[data-shake]').addEventListener('click', () => { world.shake = 1; });
    document.querySelector('[data-sugar]').addEventListener('click', (e) => { sugar = 1 - sugar; e.currentTarget.setAttribute('aria-pressed', String(!!sugar)); boxed.forEach((b) => { b.dust = sugar; b.kick(0, 1.5, 0); }); });
    document.querySelector('[data-empty]').addEventListener('click', () => { boxed.forEach((b) => { b.kick((Math.random() - .5) * 8, 10, (Math.random() - .5) * 8, 3); b.exit = .001; }); boxed = []; refreshCount(); });
    document.querySelector('[data-again]').addEventListener('click', () => dropLetters(1));

    // --- inquadrature: distanza, altezza dello sguardo, angolo dall'alto, punto guardato, giro con lo scroll ---
    const CAM = {
      cade: { d: 15.2, a: .30, y: .95, x: 0, z: 0, w: .10, P: { d: 28, a: .72, y: 0, z: .55 } },
      limone: { d: 13.8, a: .74, y: .35, x: 0, z: .5, w: .22, P: { d: 23, a: .86, y: 0, z: .8 } },
      anguria: { d: 13.8, a: .74, y: .35, x: 0, z: .5, w: .18, P: { d: 23, a: .86, y: 0, z: .8 } },
      kiwi: { d: 13.8, a: .72, y: .35, x: 0, z: .5, w: .2, P: { d: 23, a: .84, y: 0, z: .8 } },
      lampone: { d: 13.4, a: .72, y: .35, x: 0, z: .5, w: .24, P: { d: 23, a: .84, y: 0, z: .8 } },
      arancia: { d: 13.8, a: .74, y: .35, x: 0, z: .5, w: .2, P: { d: 23, a: .86, y: 0, z: .8 } },
      pressa: { d: 16.5, a: .20, y: 2.5, x: -1.2, z: 0, w: .5, P: { d: 24, a: .22, y: 1.9, x: 0, z: 0 } },
      scatola: { d: 14.5, a: .92, y: 0, x: -2.1, z: .1, w: .1, P: { d: 25, a: 1.0, y: 0, x: 0, z: 2.4 } },
      finale: { d: 15.6, a: .34, y: .75, x: 0, z: .2, w: .1, P: { d: 28, a: .72, y: 0, z: .7 } },
    };
    const ids = timeline.beats.map((b) => b.id);
    const pick = (id, k) => { const c = CAM[id]; return portrait() && c.P[k] !== undefined ? c.P[k] : c[k]; };
    const look = new THREE.Vector3();
    let tilt = 0, jump = 1.2, rock = 0, last = performance.now();

    function update(p, t, dt, pointer) {
      const now = performance.now(); dt = Math.min(.25, Math.max(.001, (now - last) / 1000)); last = now; // tempo vero, non quello limitato dello stage
      const i = Math.max(0, ids.indexOf(timeline.active.id)), id = ids[i], u = timeline.local(id);
      setScene(id); since += dt;

      // onda di colore: parte quando la caramella tocca la tovaglia
      if (waveOn) {
        if (since > .42) cloth.uWave.value = ((since - .42) * 3.1) ** 2.4;
        if (cloth.uWave.value > 220) { cloth.uWave.value = 999; waveOn = false; }
      }
      renderer.setClearColor(clearA.clone().lerp(clearB, seg(since, .6, 1.1)).convertLinearToSRGB(), 1);

      // carattere di ogni gusto
      let want = 0, gy = -15; world.press = 99; world.wall = 0; world.pile = null; world.g[2] = 0;
      if (id === 'limone' && big.limone.active) { jump -= dt; big.limone.home = [0, .3, 5]; if (jump < 0 && big.limone.c[1] < 1.4 * 1.1) { big.limone.kick(0, 6.4 + Math.random() * 1.6, 0, (Math.random() - .5) * 1.6); jump = 1.5 + Math.random() * .7; } }
      if (id === 'anguria') { want = Math.sin(u * Math.PI * 2.6 + .4) * .30; big.anguria.home = [0, .3, portrait() ? 4.6 : 1.9]; }
      if (id === 'kiwi') { want = Math.sin(u * Math.PI * 3 + .3) * .20; big.kiwi.home = [0, .3, portrait() ? 4 : 1.3]; }
      if (id === 'lampone') { const w = seg(u, .22, .64) * (1 - seg(u, .74, .79)); gy = -15 - 22 * w; big.lampone.squash = 1 - .62 * w; big.lampone.home = [0, .2, 4]; big.lampone.align = [UP, .02]; }
      if (id === 'arancia') { rock += dt; big.arancia.home = [0, .3, 6]; world.g[0] = Math.sin(rock * 3.3) * (1.7 + Math.min(3, Math.abs(timeline.velocity) * 60)); }
      if (id === 'pressa') { world.pile = PILE; FRUITS.forEach((f) => { big[f].home = [0, 0, 26]; }); world.press = lerp(10, 2.9, seg(u, .20, .58)) + seg(u, .64, .74) * 9; }
      if (id === 'scatola') { world.wall = TR; }
      tilt += (want - tilt) * Math.min(1, dt * 5);
      if (id !== 'arancia') world.g[0] = Math.sin(tilt) * 22;
      world.g[1] = gy;
      if (world.shake > 0) { world.shake -= dt * .9; const k = Math.max(0, world.shake); boxed.forEach((b) => b.kick((Math.random() - .5) * 5 * k, Math.random() * 3.2 * k, (Math.random() - .5) * 5 * k, (Math.random() - .5) * 4)); }
      world.step(dt);
      // chi esce dalla scatola torna dentro
      boxed.forEach((b) => { if (Math.hypot(b.c[0], b.c[2]) > 5) b.place([0, 3.5, 0], [0, 0, 0, 1], [0, -2, 0]); });

      press.visible = id === 'pressa'; press.position.y = world.press;
      const show = id === 'scatola' ? seg(since, .25, .7) : 0;
      box.visible = show > .01; box.scale.set(1, Math.max(.01, show), 1); cloth.uTray.value.x = show;

      for (const b of all) {
        b.mesh.visible = b.shade.visible = b.active; if (!b.active) continue;
        const P = b.u.uP.value; for (let n = 0; n < 27; n++) P[n].set(b.x[n * 3], b.x[n * 3 + 1], b.x[n * 3 + 2]);
        b.u.uDust.value += (b.dust - b.u.uDust.value) * Math.min(1, dt * 3);
      }

      // camera
      const next = ids[Math.min(ids.length - 1, i + 1)], m = seg(u, .86, 1), g = (k) => lerp(pick(id, k) ?? 0, pick(next, k) ?? 0, m);
      const a = g('a') + pointer.sy * -.03, d = g('d'), yaw = lerp((u - .5) * pick(id, 'w') * 2, -pick(next, 'w'), m) + pointer.sx * .05;
      look.set(g('x'), g('y'), g('z'));
      camera.position.set(look.x + Math.sin(yaw) * Math.cos(a) * d, look.y + Math.sin(a) * d, look.z + Math.cos(yaw) * Math.cos(a) * d);
      camera.up.set(0, 1, 0); camera.lookAt(look); camera.rotateZ(tilt * .55);
      cloth.uFar.value.set(d * .8, d * 2.2); cloth.uT.value = t;

      renderer.setRenderTarget(shadowRT); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(shadowScene, flat); renderer.setRenderTarget(null);
      renderer.setClearColor(clearA.clone().lerp(clearB, seg(since, .6, 1.1)).convertLinearToSRGB(), 1);
    }
    window.__molle = { world, big, letters, get boxed() { return boxed; } };
    return { update };
  },
});
