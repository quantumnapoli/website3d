// Una sola scena 3D a schermo intero: racconta la pagina allo scorrimento e poi diventa il gioco.
import { THREE, gsap, reducedMotion } from './_shared/engine/core.js';
import { buildTuktuk, bake, CARGO, RACK, M } from './modello.js';
import { light } from './luci.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (v) => { const t = clamp(v); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

// capitoli: direzione e altezza della camera, punto guardato, ingombro da inquadrare, onde, controluce
const SHOTS = [
  { yaw: 0.66, pitch: 0.13, at: [-0.28, 1.42, 0], lift: 0.135, w: 4.35, h: 4.9, wave: 0.35, rim: 1, env: 0.85, key: 2.6, color: '#f7a600' },
  { yaw: 2.5, pitch: 0.2, at: [-0.28, 1.42, 0], lift: 0.15, w: 4.5, h: 4.9, wave: 0.35, rim: 1, env: 0.85, key: 2.6, color: '#e9482b' },
  { yaw: 0.36, pitch: 0.1, at: [-0.28, 2.6, 0], lift: 0.13, w: 4.4, h: 6.6, wave: 0.35, rim: 1, env: 0.85, key: 2.6, color: '#2b6fb3' },
  { yaw: 0.72, pitch: 0.24, at: [-0.1, 2.0, 0], lift: 0.05, w: 6.2, h: 6.9, wave: 0.2, rim: 1, env: 0.9, key: 2.5, color: '#f4a6b8' },
  { yaw: 0.66 - Math.PI * 2, pitch: 0.13, at: [-0.28, 1.42, 0], lift: 0.2, w: 4.6, h: 5.2, wave: 1, rim: 1, env: 0.85, key: 2.6, color: '#f7a600' },
];
// cielo del gioco: più la torre sale, più si fa sera
const SKY = ['#f7a600', '#e9482b', '#f4a6b8', '#2b6fb3', '#0b1f3a'];

export function createScene(canvas, { lines }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const scene = new THREE.Scene();
  const lights = light(renderer, scene);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 120);
  const tanV = Math.tan(THREE.MathUtils.degToRad(15));

  const rig = new THREE.Group(); scene.add(rig);
  const { root, parts } = buildTuktuk(); rig.add(root);

  // ── onde a terra ──
  const wave = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { t: { value: 0 }, power: { value: 0 }, hit: { value: 99 } },
    vertexShader: 'varying vec2 v; void main(){ v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float t, power, hit; varying vec2 v;
      void main(){
        float a = atan(v.y, v.x), d = length(v * vec2(.86, 1.08));
        d += .1 * sin(a * 3. + t * .7) + .05 * sin(a * 7. - t * 1.1);
        float w = fwidth(d) * 1.2, r = fract(d * 1.15 - t * .32);
        float line = smoothstep(.5 - .11 - w, .5 - .11, r) * (1. - smoothstep(.5 + .11, .5 + .11 + w, r));
        float fade = smoothstep(1.3, 2.2, d) * (1. - smoothstep(3.2, 8.5, d));
        float ring = exp(-pow((d - hit * 7.) * 3.2, 2.)) * exp(-hit * 1.7);
        gl_FragColor = vec4(1., .97, .88, clamp(line * fade * power * .75 + ring * .9, 0., 1.)); }`,
  }));
  wave.rotation.x = -Math.PI / 2; wave.position.y = 0.006; wave.renderOrder = -1; scene.add(wave);

  // ── molle: smontaggio e rimbalzo superano il bersaglio e tornano ──
  const spring = (k, c) => ({ x: 0, v: 0, to: 0, step(dt) { for (let i = 0; i < 3; i++) { const h = dt / 3; this.v += ((this.to - this.x) * k - this.v * c) * h; this.x += this.v * h; } return this.x; } });
  const apart = spring(90, 9), squash = spring(260, 11), turn = spring(40, 7);
  let drop = reducedMotion ? 0 : 7, dropV = 0, landed = reducedMotion;

  // ── etichette agganciate ai pezzi ──
  const A = (x, y, z) => new THREE.Vector3(x, y, z);
  const SPOTS = [
    ['Vietnam', 'vietnam', A(1.42, 0.45, 0.12), 34, 62], ['Laos', 'laos', A(-1.18, 0.45, 0.95), 30, 70], ['Cambogia', 'cambogia', A(-1.18, 0.75, -0.83), -46, -58],
    ['Massimo alla guida', 'sedili', A(0.18, 1.22, 0.1), 74, -66], ['Alessia e Andrea', 'sedili', A(-1.7, 1.95, 0.2), -40, -84], ['I bagagli, tutti qui', 'tetto', A(-0.28, 2.86, 0.3), 60, -74],
  ].map(([text, part, at, dx, dy]) => {
    const el = document.createElement('span'); el.className = 'spot'; el.textContent = text; lines.parentNode.append(el);
    const ln = document.createElementNS('http://www.w3.org/2000/svg', 'path'), dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    dot.setAttribute('r', 5); lines.append(ln, dot);
    return { el, ln, dot, part: parts[part], at, dx, dy };
  });

  // ── misure ──
  let W = 1, H = 1, dpr = Math.min(window.devicePixelRatio || 1, 2);
  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  // ── gioco ──
  const game = { on: 0, y: 3.3, seen: new Map(), protos: new Map(), shake: 0 };
  const cargoRoot = new THREE.Group(); rig.add(cargoRoot);
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1, 8), M.black); rope.visible = false; scene.add(rope);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 10, 24), M.brass); hook.visible = false; scene.add(hook);
  // aiuto dei primi bagagli: sagoma nel punto giusto e fascio che scende dal bagaglio
  const ghostly = (opacity) => new THREE.MeshBasicMaterial({ transparent: true, opacity, depthWrite: false, toneMapped: false });
  const ghost = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.9), ghostly(0.5)), beam = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), ghostly(0.28));
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(ghost.geometry), new THREE.LineBasicMaterial({ color: '#0d1f1a', toneMapped: false }));
  ghost.add(edge); ghost.visible = beam.visible = false; scene.add(ghost, beam);
  function drawGuide(g, it, time) {
    ghost.visible = !!g; beam.visible = !!g && !it.dropping;
    if (!g) return;
    const color = g.ready ? '#07604c' : '#fff4dc', p = 1 + (reducedMotion ? 0 : Math.sin(time * 6) * 0.025);
    ghost.material.color.set(color); beam.material.color.set(color);
    ghost.position.set(g.x, g.y, 0); ghost.scale.set(g.w * p, g.h * p, 1);
    const y0 = g.y - g.h / 2, y1 = it.y - it.h / 2;
    beam.position.set(it.x, (y0 + y1) / 2, 0); beam.scale.set(it.w, Math.max(0.01, y1 - y0), 1);
  }
  function proto(kind) {
    if (!game.protos.has(kind)) { const [, w, h, build] = CARGO[kind], g = new THREE.Group(); build(g, w, h); game.protos.set(kind, bake(g)); }
    return game.protos.get(kind);
  }
  // capitolo del gioco: scorrendo, i bagagli cadono sul tetto uno alla volta e poi volano via
  const demo = [0, 3, 1, 2].map((kind, i) => ({ kind, h: CARGO[kind][2], dx: [0, 0.1, -0.08, 0.14, -0.04][i], down: false }));
  demo.forEach((b) => proto(b.kind));
  function drawDemo(u, put) {
    let y = RACK.y;
    demo.forEach((b, i) => {
      const fall = clamp((u - 1.42 - i * 0.085) / 0.15), fly = clamp((u - 2.2 - (3 - i) * 0.03) / 0.16);
      if (fall > 0 && fly < 1) {
        if (fall === 1 && !b.down) b.hit = 2;
        b.rz = (1 - fall) * 0.5 * (i % 2 ? 1 : -1) + fly * 0.6;
        put(b, RACK.x + b.dx, y + b.h / 2 + (1 - fall * fall) * 6 + fly * fly * 7);
      }
      b.down = fall === 1; y += b.h;
    });
  }
  function drawGame(state, dt, u) {
    const alive = new Set();
    const put = (b, x, y) => {
      let m = game.seen.get(b);
      if (!m) { m = proto(b.kind).clone(); m.userData.sq = spring(300, 12); game.seen.set(b, m); cargoRoot.add(m); }
      alive.add(b);
      if (b.hit) { m.userData.sq.v = -b.hit; b.hit = 0; }
      const s = m.userData.sq.step(dt);
      m.scale.set(1 - s * 0.5, 1 + s, 1 - s * 0.5);
      m.position.set(x, y + (b.h * s) / 2, b.z || 0);
      m.rotation.set(b.rx || 0, b.ry || 0, b.rz || 0);
    };
    if (state) {
      let y = RACK.y;
      state.stack.forEach((b, i) => { const s = state.sway(i); b.rz = -s * 0.12; put(b, b.x + s, y + b.h / 2); y += b.h; });
      state.falling.forEach((b) => put(b, b.x, b.y));
      if (state.item) put(state.item, state.item.x, state.item.y);
    } else drawDemo(u, put);
    game.seen.forEach((m, b) => { if (!alive.has(b)) { cargoRoot.remove(m); game.seen.delete(b); } });
    const it = state?.item, hung = !!it && !it.dropping;
    rope.visible = hook.visible = hung;
    if (hung) {
      const y0 = it.y + it.h / 2 + 0.16, y1 = game.y + 12;
      rope.position.set(it.x, (y0 + y1) / 2, 0); rope.scale.y = y1 - y0; hook.position.set(it.x, y0 - 0.07, 0);
    }
  }

  const P = new THREE.Vector3(), L = new THREE.Vector3(), GP = new THREE.Vector3(), GL = new THREE.Vector3(), tint = new THREE.Color(), tintB = new THREE.Color();
  const pos = (out, at, yaw, pitch, dist) => out.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(dist).add(at);
  const fit = (w, h) => Math.max(w / (2 * tanV * camera.aspect), h / (2 * tanV));
  // in verticale il mezzo occupa lo spazio libero sopra il testo, qualunque sia il telefono
  let room = [];
  function frameFor(n) {
    const c = SHOTS[n], tall = W < H;
    if (!tall || !room[n]) return { dist: fit(c.w, c.h * (tall ? 1.25 : 1.12)), lift: c.lift };
    const free = Math.max(150, room[n] - 62);
    return { dist: Math.max(fit(c.w, 0.1), (([3.7, 3.7, 6, 5.9][n] ?? 3.7) * H) / free / (2 * tanV)), lift: 0.5 - (62 + free / 2) / H };
  }
  let drag = 0, last = 0, slow = 0, frames = 0, prevU = 0;

  return {
    renderer, CARGO, RACK,
    amp: () => Math.min(2.75, 2.75 * Math.max(0.8, 1)),
    bounce(power = 2.2) { squash.v = -power; wave.material.uniforms.hit.value = 0; },
    ring() { wave.material.uniforms.hit.value = 0; },
    shake(v) { game.shake = v; },
    rotate(d) { drag += d; },
    release() { turn.v += drag * 2; },
    enter(on) { gsap.to(game, { on: on ? 1 : 0, duration: reducedMotion ? 0 : 1.5, ease: 'expo.inOut', overwrite: 'auto' }); if (on) game.y = 3.3; },
    warm() { CARGO.forEach((_, i) => proto(i)); },

    setRoom(tops) { room = tops; },

    // u: capitolo continuo 0..4
    frame(time, dt, u, state) {
      const portrait = W < H, k = game.on;
      const i = Math.min(SHOTS.length - 2, Math.floor(u)), f = u - i, e = mix(f, ease(f), 0.75);
      const a = SHOTS[i], b = SHOTS[i + 1], s = (key) => mix(a[key], b[key], e);

      // il mezzo cade in scena all'apertura
      if (!landed) { dropV -= 24 * dt; drop += dropV * dt; if (drop <= 0) { drop = 0; landed = true; squash.v = -3.4; wave.material.uniforms.hit.value = 0; } }
      const q = squash.step(dt);
      rig.scale.set(1 - q * 0.35, 1 + q, 1 - q * 0.35); rig.position.y = drop;

      // esploso: pieno al capitolo 3, si richiude di scatto andando al 4
      apart.to = (1 - k) * (u < 3 ? ease((u - 2.35) / 0.5) : 1 - ease((u - 3.3) / 0.3));
      const x = reducedMotion ? (apart.x = apart.to) : apart.step(dt);
      Object.values(parts).forEach((g) => g.position.copy(g.userData.out).multiply(P.set(portrait ? 0.62 : 1, portrait ? 1.75 : 1.15, portrait ? 0.75 : 1)).multiplyScalar(x));
      root.position.y = x * (portrait ? 0.5 : 0.3);
      const roll = (u - prevU) * 9 + k * 0; prevU = u;
      ['vietnam', 'laos', 'cambogia'].forEach((n) => { parts[n].userData.spin.rotation.z -= roll; });

      // rotazione col dito, con ritorno elastico
      turn.x = drag; turn.to = 0; if (!this.dragging) { turn.step(dt); drag = turn.x; } else turn.v = 0;

      const fa = frameFor(i), fb = frameFor(i + 1), lift = mix(fa.lift, fb.lift, e);
      L.set(mix(a.at[0], b.at[0], e), mix(a.at[1], b.at[1], e), 0);
      pos(P, L, s('yaw') - drag + (reducedMotion ? 0 : Math.sin(time * 0.35) * 0.035), s('pitch'), mix(fa.dist, fb.dist, e));
      const towerY = state ? state.top() : RACK.y;
      game.y += (Math.max(3.55, towerY + 0.55) - game.y) * Math.min(1, dt * 3);
      GL.set(RACK.x, game.y, 0);
      pos(GP, GL, 0.3 + Math.sin(time * 0.25) * 0.04, 0.1, fit(5.5, 8.2));
      P.lerp(GP, k); L.lerp(GL, k);
      game.shake *= Math.exp(-dt * 5);
      if (!reducedMotion) { P.x += Math.sin(time * 61) * game.shake; P.y += Math.cos(time * 53) * game.shake; }
      camera.position.copy(P); camera.lookAt(L);
      // in verticale il soggetto sta nella metà alta, in orizzontale a destra del testo
      const ox = portrait ? 0 : -mix(a.side ?? 0.17, b.side ?? 0.17, e) * (1 - k) * W, oy = portrait ? lift * (1 - k) * H : 0;
      camera.setViewOffset(W, H, ox, oy, W, H);

      // luce e colore
      const calm = 1 - k;
      lights.key.intensity = mix(2.6, s('key'), calm); scene.environmentIntensity = mix(0.85, s('env'), calm);
      lights.rimA.intensity = 1.5 * mix(1, s('rim'), calm); lights.rimB.intensity = 1.2 * mix(1, s('rim'), calm);
      lights.key.target.position.y = k * Math.max(0, game.y - 3); lights.key.position.y = 9 + lights.key.target.position.y;
      tint.set(a.color).lerp(tintB.set(b.color), e);
      const sky = clamp((towerY - RACK.y) / 7.5) * (SKY.length - 1), si = Math.min(SKY.length - 2, Math.floor(sky));
      if (k > 0) tint.lerp(new THREE.Color(SKY[si]).lerp(tintB.set(SKY[si + 1]), sky - si), k);
      const wu = wave.material.uniforms; wu.t.value = reducedMotion ? 0 : time; wu.hit.value += dt; wu.power.value = mix(0.35, s('wave'), calm);

      drawGame(state, dt, u);
      drawGuide(state?.guide, state?.item, time);

      // etichette
      const show = ease((x - 0.75) / 0.2) * (1 - k);
      lines.style.opacity = show;
      rig.updateMatrixWorld(true);
      SPOTS.forEach((o) => {
        o.el.style.opacity = show;
        if (show < 0.01) return;
        GP.copy(o.at).applyMatrix4(o.part.matrixWorld).project(camera);
        const px = (GP.x * 0.5 + 0.5) * W, py = (-GP.y * 0.5 + 0.5) * H, hw = o.el.offsetWidth / 2 + 10;
        const tx = clamp(px + o.dx * (portrait ? 0.9 : 1.7), hw, W - hw), ty = Math.max(74, py + o.dy * (portrait ? 0.85 : 1));
        o.el.style.transform = `translate(${tx}px, ${ty}px) translate(-50%, -50%)`;
        o.ln.setAttribute('d', `M${px} ${py}L${tx} ${ty}`); o.dot.setAttribute('cx', px); o.dot.setAttribute('cy', py);
      });

      renderer.render(scene, camera);

      // qualità adattiva: se il telefono fatica, meno pixel
      if (++frames > 40) { slow = slow * 0.95 + (time - last) * 0.05; if (slow > 0.026 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); slow = 0.016; frames = 0; resize(); } }
      last = time;
      return `#${tint.getHexString()}`;
    },
  };
}
