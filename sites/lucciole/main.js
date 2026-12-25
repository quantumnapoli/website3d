// Lucciole: un albergo su uno scoglio, di notte. Lo scroll fa entrare le lucciole nelle finestre, apre la facciata,
// porta in camera e fa sorgere il sole; il clic (o la pulsantiera) sceglie la stanza. Un'unica ripresa continua.
import { createExperience, seg, lerp, isMobile, reducedMotion, makeSpline, shadowLight, createPicker, quality } from './_shared/engine/immersive/index.js';
import { buildHotel, roomAt, COL, ROW, SEA } from './casa.js';
import { U, SK, limeMaterial, skyDome, sea, halos, fireflies } from './luce.js';

const ROOMS = [
  { name: 'Lilla', line: 'Per chi legge due libri insieme.', c: '#a98bff', cloth: '#9a86c9' },
  { name: 'Menta', line: 'Per chi parte presto.', c: '#5df0a0', cloth: '#7fbf9b' },
  { name: 'Luna', line: 'Per chi russa, con il muro più spesso.', c: '#efe6ff', cloth: '#b9b3cc' },
  { name: 'Lime', line: 'Per chi non ha sonno.', c: '#b4f23c', cloth: '#a5b85a' },
  { name: 'Acqua', line: 'Per chi ha nuotato fino a tardi.', c: '#35e8dc', cloth: '#5fb0ad' },
  { name: 'Pesca', line: 'Per chi è in due.', c: '#ff9a5c', cloth: '#e39a74' },
  { name: 'Corallo', line: 'Per chi arriva tardi e ha fame.', c: '#ff5540', cloth: '#d9664f' },
  { name: 'Zolfo', line: 'Per chi scrive cartoline.', c: '#ffe03c', cloth: '#d9b545' },
  { name: 'Fucsia', line: 'Per chi balla scalzo.', c: '#ff3fa8', cloth: '#d2609c' },
];
const ORDER = [4, 8, 0, 6, 2, 7, 3, 5, 1]; // ordine con cui lo scroll accende le finestre

// quattro momenti di cielo: notte, prima dell'alba, sole basso, mattina
const SKY = [
  { top: '#150726', mid: '#3b1450', hor: '#85306f', deep: '#1d0a30', sun: '#000000', light: '#b79bff', li: 1.75, sky: '#6a48b8', gnd: '#5a2050', amb: .62, dir: [-.62, .62, .52], stars: 1, day: 0 },
  { top: '#32165a', mid: '#8a3480', hor: '#ff7f78', deep: '#3a1450', sun: '#ff7a5a', light: '#ff9d9a', li: .8, sky: '#9a62b8', gnd: '#6a2a50', amb: .8, dir: [.10, .18, 1], stars: .35, day: .12 },
  { top: '#6d5fc4', mid: '#f58b95', hor: '#ffc68a', deep: '#6f3f78', sun: '#ffb060', light: '#ffb184', li: 2.8, sky: '#c9a0d8', gnd: '#b06a68', amb: 1.05, dir: [.16, .20, 1], stars: 0, day: .7 },
  { top: '#3fa9d6', mid: '#9edcea', hor: '#fbeedd', deep: '#0f8f9a', sun: '#ffe9c0', light: '#fff0d6', li: 3.2, sky: '#bfe4f2', gnd: '#d9b79c', amb: 1.25, dir: [.62, .72, .70], stars: 0, day: 1 },
];

createExperience({
  stage: { clearColor: 0x1c0d2e, fov: 35, near: .08, far: 700, exposure: 1.0 },
  damping: 7,
  demoDuration: 62,
  async build({ THREE, stage, timeline, progress, lenis }) {
    const { renderer, scene, camera } = stage;
    renderer.toneMapping = THREE.NeutralToneMapping;
    const tall = () => window.innerWidth / window.innerHeight < .85;

    // --- scena ---
    ROOMS.forEach((r, i) => { const c = new THREE.Color(r.c); U.uRoomCol.value[i].set(c.r, c.g, c.b); });
    const H = buildHotel(ROOMS); progress(.5); await new Promise((r) => setTimeout(r));
    const mat = limeMaterial();
    const mesh = (g) => { const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m; };
    const body = mesh(H.body), land = mesh(H.land), door = new THREE.Group();
    door.position.set(...H.hinge); const leaf = mesh(H.door); leaf.position.set(-H.hinge[0], -H.hinge[1], -H.hinge[2]); door.add(leaf);
    const water = sea(), halo = halos();
    scene.add(skyDome(), body, land, door, water, halo);
    const sun = shadowLight(renderer, new THREE.DirectionalLight('#fff', 1), { size: quality.shadowSize, area: 13, near: 1, far: 70, normalBias: .05, bias: -.0006 });
    sun.target.position.set(0, 2, -1); const hemi = new THREE.HemisphereLight('#fff', '#000', 1);
    scene.add(sun, sun.target, hemi);

    // --- lucciole che scrivono il nome ---
    await document.fonts.load('200px "Rosarivo"').catch(() => {});
    const cv = Object.assign(document.createElement('canvas'), { width: 900, height: 260 }), x = cv.getContext('2d', { willReadFrequently: true });
    x.font = '210px "Rosarivo", serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText('Lucciole', 450, 136);
    const px = x.getImageData(0, 0, 900, 260).data, pts = [];
    let sd = 4711; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    const N = isMobile ? 1100 : 2300;
    while (pts.length < N) { const a = Math.floor(rnd() * 900), b = Math.floor(rnd() * 260); if (px[(b * 900 + a) * 4 + 3] > 120) pts.push([(a / 900 - .5) * 9, (.5 - b / 260) * 2.6, (rnd() - .5) * .35]); }
    const flies = fireflies(N, pts, rnd), F = flies.userData.u; scene.add(flies);
    progress(.8);

    // --- scelta della stanza ---
    let chosen = 4, touched = false, mode = 'leggo', hover = -1;
    const keys = document.querySelector('.keys'), tag = document.querySelector('.tag');
    const btns = ROOMS.map((r, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.style.setProperty('--c', r.c); b.setAttribute('aria-label', `${r.name}. ${r.line}`); b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => choose(i)); return b;
    });
    // sulla pulsantiera la fila in alto è il piano in alto, come sulla facciata
    [6, 7, 8, 3, 4, 5, 0, 1, 2].forEach((i) => keys.append(btns[i]));
    const forced = new Array(9).fill(0), on = new Array(9).fill(0), fly = new Array(9).fill(0);
    function label() {
      const r = ROOMS[chosen]; document.documentElement.style.setProperty('--room', r.c);
      btns.forEach((b, i) => b.setAttribute('aria-pressed', String(touched && i === chosen)));
      document.querySelector('[data-room-name]').textContent = r.name; document.querySelector('[data-room-line]').textContent = r.line; document.querySelector('[data-room-word]').textContent = r.name;
      tag.querySelector('b').textContent = r.name; tag.querySelector('span').textContent = r.line;
    }
    function choose(i) { chosen = i; touched = true; forced[i] = 1; label(); }
    label();
    const go = (id, u) => { const [a, b] = timeline.range(id), y = timeline.yFor(a + (b - a) * u); if (lenis && !reducedMotion) lenis.scrollTo(y, { duration: id === 'stanza' ? 7 : 5, easing: (t) => (t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2) }); else window.scrollTo(0, y); };
    document.querySelector('[data-enter]').addEventListener('click', () => { touched = true; label(); go('stanza', .72); });
    document.querySelector('[data-back]').addEventListener('click', () => { touched = false; forced.fill(0); label(); go('accendi', .5); });
    document.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => { mode = b.dataset.mode; document.querySelectorAll('[data-mode]').forEach((o) => o.setAttribute('aria-pressed', String(o === b))); }));

    const pick = createPicker(stage, { enabled: () => ['notte', 'accendi', 'apri'].includes(timeline.active.id), onHover: (o) => { hover = o ? o.userData.i : -1; }, onPick: (o) => choose(o.userData.i) });
    const pane = new THREE.PlaneGeometry(COL * .92, ROW * .94), ghost = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    for (let i = 0; i < 9; i++) { const r = roomAt(i), m = new THREE.Mesh(pane, ghost); m.position.set(r.x, r.y + 1.2, 1.0); m.userData.i = i; m.renderOrder = -20; scene.add(m); pick.add(m); }

    // --- ripresa: chiavi { battuta, u, posizione, bersaglio, fov, peso della stanza scelta } ---
    const at = (id, u) => { const [a, b] = timeline.range(id); return a + (b - a) * u; };
    const Y = ROW + 1.42; // occhi in piedi nella stanza centrale
    const wide = [
      ['notte', 0, [-5.5, 2.6, 33], [-4.9, 3.4, 0], 35, 0], ['notte', .7, [-4.5, 3, 29], [-4.2, 3.2, 0], 35, 0],
      ['accendi', .14, [-3.2, 3.5, 21.5], [-3.0, 3.6, 0], 35, 0], ['accendi', .88, [2.8, 4.4, 20.5], [-2.7, 3.7, 0], 35, 0],
      ['apri', .30, [6.2, 6.0, 21.5], [-2.2, 3.7, -1], 35, 0], ['apri', .85, [1.6, 5.6, 18.5], [-2.3, 3.9, -2], 35, 0],
    ];
    const high = [
      ['notte', 0, [-2.4, 3.6, 50], [0, 3.6, 0], 35, 0], ['notte', .7, [-2, 3.6, 46], [0, 3.0, 0], 35, 0],
      ['accendi', .14, [-3, 3.6, 38], [.3, .6, 0], 35, 0], ['accendi', .88, [4, 4.2, 37], [.2, .6, 0], 35, 0],
      ['apri', .30, [9, 6.4, 36], [-1.3, 1.8, -1], 35, 0], ['apri', .85, [3, 6, 30], [-.2, 2.4, -2], 35, 0],
    ];
    const room = (t) => [
      ['stanza', .22, [0, Y + .25, 6.2], [0, Y - .1, -2], t ? 44 : 38, 1], ['stanza', .38, [-.30, Y + .12, .2], [.35, Y - .35, -3.2], t ? 58 : 48, 1],
      ['stanza', .50, [-1.02, Y, -2.4], [1.2, Y - .75, -2.2], t ? 66 : 54, 1], ['stanza', .62, [-1.12, Y, -3.62], t ? [.12, Y - .42, 1] : [.42, Y - .42, 1], t ? 68 : 56, 1], ['stanza', .96, [-1.06, Y, -3.5], t ? [.10, Y - .40, 1] : [.36, Y - .40, 1], t ? 68 : 55, 1],
      ['alba', .5, [-.72, Y, -3.1], [.12, Y - .24, 1], t ? 66 : 52, 1], ['alba', .98, [-.12, Y + .02, -1.7], [0, Y - .05, 3], t ? 62 : 48, 1],
    ];
    const outro = (t) => [
      ['mattina', .20, [0, Y + .2, 1.6], [.6, Y, 14], 48, 1], ['mattina', .42, [5.6, Y + 1.0, 10], [13, 4, 13], 42, .5], ['mattina', .60, [8.5, 6.2, t ? 26 : 19], [2, 3.8, 3], 38, 0],
      ['mattina', .82, t ? [4.5, 5.6, 40] : [4.6, 5.0, 23.5], t ? [.2, .8, 0] : [-3.0, 3.3, 0], 35, 0], ['mattina', 1, t ? [3.6, 5.2, 39] : [3.4, 4.6, 22.5], t ? [.2, .8, 0] : [-3.0, 3.4, 0], 35, 0],
    ];
    let posAt, tarAt, auxAt, wasTall = null;
    function shots() {
      const t = tall(); if (t === wasTall) return; wasTall = t;
      const K = [...(t ? high : wide), ...room(t), ...outro(t)].map(([id, u, pos, tar, fov, w]) => ({ t: at(id, u), pos, tar, fov, w }));
      posAt = makeSpline(K.map((k) => ({ t: k.t, v: k.pos, tension: .85 }))); tarAt = makeSpline(K.map((k) => ({ t: k.t, v: k.tar, tension: .8 }))); auxAt = makeSpline(K.map((k) => ({ t: k.t, v: [k.fov, k.w], hold: true })));
      F.uWordPos.value.set(...(t ? [0, 14.2, 1, 1.16] : [-10.9, 8.6, 1, 1.32]));
      water.position.y = SEA;
    }
    shots(); stage.onResize(shots);

    const cA = new THREE.Color(), cB = new THREE.Color(), v = new THREE.Vector3(), dir = new THREE.Vector3(), O = { x: 0, y: 0 }, M = { x: 0, y: 0 };
    const L = (id) => timeline.local(id);
    const level = { leggo: 1, parlo: .42, dormo: .0 }; let lamp = 1, last = 0, shadowKey = '';
    renderer.shadowMap.autoUpdate = false;

    function update(p, t, _dt, pointer) {
      // tempo reale (non a fotogrammi): anche su un dispositivo lento le luci rispondono in fretta
      const now = performance.now(), dt = Math.min((now - last) / 1000, .25); last = now;
      const e = 1 - Math.exp(-dt * 6); M.x += (pointer.x - M.x) * e; M.y += (pointer.y - M.y) * e;
      const no = L('notte'), ac = L('accendi'), ap = L('apri'), st = L('stanza'), al = L('alba'), ma = L('mattina');
      const T = reducedMotion ? 0 : t; U.uTime.value = T;

      // ora del giorno 0..3
      const h = seg(al, .02, .34) + seg(al, .34, .78) + seg(ma, .15, .62), i0 = Math.min(2, Math.floor(h)), f = h - i0, A = SKY[i0], B = SKY[i0 + 1];
      const mix = (k, out) => out.copy(cA.set(A[k])).lerp(cB.set(B[k]), f);
      mix('top', SK.uTop.value); mix('mid', SK.uMid.value); mix('hor', SK.uHor.value); mix('sun', SK.uSun.value); mix('deep', water.material.uniforms.uDeep.value);
      mix('light', sun.color); sun.intensity = lerp(A.li, B.li, f); mix('sky', hemi.color); mix('gnd', hemi.groundColor); hemi.intensity = lerp(A.amb, B.amb, f);
      dir.set(...A.dir).lerp(v.set(...B.dir), f).normalize(); sun.position.copy(dir).multiplyScalar(34).add(sun.target.position);
      SK.uSunDir.value.set(.13, lerp(-.10, .34, seg(h, .7, 3, (q) => q)), 1).normalize(); SK.uStars.value = lerp(A.stars, B.stars, f);
      const day = lerp(A.day, B.day, f); U.uDay.value = day; U.uGlow.value = 1 - .85 * day; halo.material.uniforms.uFade.value = (1 - day) * (1 - seg(st, .2, .4) * (1 - seg(ma, .1, .3)));
      const morning = ma > .5; document.body.classList.toggle('is-morning', morning);

      // luci: lo scroll le accende una per volta, la scelta resta accesa e le altre si abbassano
      lamp += (level[mode] - lamp) * Math.min(1, dt * 4);
      const inRoom = seg(st, .2, .5) * (1 - seg(ma, .1, .3)), dawn = seg(al, .30, .62);
      for (let i = 0; i < 9; i++) {
        const k = ORDER.indexOf(i), s = seg(ac, .05 + k * .082, .05 + k * .082 + .12, (q) => q);
        const want = Math.max(s, seg(ap, 0, .1)), ff = Math.max(want, forced[i]); fly[i] += (ff - fly[i]) * Math.min(1, dt * (forced[i] ? 1.6 : 9)); if (reducedMotion) fly[i] = ff;
        let lv = seg(fly[i], .55, 1); if (touched && i !== chosen) lv *= lerp(.42, 1, seg(ap, .05, .3)); if (i === hover) lv = Math.max(lv, .7);
        if (inRoom > 0) lv *= i === chosen ? lerp(1, lamp, inRoom) : 1;
        lv *= 1 - dawn * (i === chosen ? 1 : seg(al, .1 + k * .04, .3 + k * .04));
        on[i] = lv; U.uOn.value[i] = lv; F.uFly.value[i] = fly[i] * (1 - .0 * dawn);
        btns[i].style.setProperty('--lit', lv.toFixed(2));
      }
      F.uWord.value = 1 - seg(no, .45, .98); F.uLeave.value = seg(al, .22, .66); F.uFade.value = (1 - seg(al, .5, .8)) * lerp(1, .8, F.uWord.value);
      flies.visible = F.uFade.value > .01;
      F.uSize.value = renderer.domElement.height * (tall() ? .19 : .135) * lerp(1, .42, inRoom);

      // facciata a cerniera: si apre, e si richiude quando siamo già dentro
      door.rotation.y = -(seg(ap, .06, .52) * (1 - seg(st, .39, .57))) * 1.98;
      // l'ombra si ricalcola solo se si muovono il sole o la facciata
      const key = `${sun.position.x.toFixed(1)},${sun.position.y.toFixed(1)},${sun.position.z.toFixed(1)},${door.rotation.y.toFixed(3)}`;
      if (key !== shadowKey) { shadowKey = key; renderer.shadowMap.needsUpdate = true; }
      U.uLit.value = Math.max(...on); land.visible = !(inRoom > .97 && door.rotation.y > -.01);

      // camera
      const P = posAt(p), Q = tarAt(p), X = auxAt(p), r = roomAt(chosen);
      O.x += (r.x - O.x) * Math.min(1, dt * 6); O.y += (r.y - ROW - O.y) * Math.min(1, dt * 6); if (X[1] < .02) { O.x = r.x; O.y = r.y - ROW; }
      const w = X[1], ox = O.x * w, oy = O.y * w, par = lerp(.7, .10, w);
      camera.position.set(P[0] + ox + M.x * par, Math.max(P[1] + oy, SEA + 1.2) + M.y * par * .5, P[2]);
      camera.up.set(0, 1, 0); camera.lookAt(Q[0] + ox, Q[1] + oy, Q[2]);
      if (Math.abs(camera.fov - X[0]) > .01) { camera.fov = X[0]; camera.updateProjectionMatrix(); }
      v.set(M.x, M.y, .5).unproject(camera).sub(camera.position); const k = (3 - camera.position.z) / (v.z || -1); F.uMouse.value.set(camera.position.x + v.x * k, camera.position.y + v.y * k, 0, isMobile ? 0 : 1 - w);

      // cartellino della stanza
      const show = touched ? seg(ac, .02, .08) * (1 - seg(ac, .92, 1)) : 0;
      const shown = show > .02 && !tall(); tag.style.visibility = shown ? 'visible' : 'hidden';
      if (shown) { v.set(roomAt(chosen).x + 1.0, roomAt(chosen).y + 2.0, .6).project(camera); tag.style.opacity = show; const X2 = Math.min(innerWidth - 250, (v.x + 1) / 2 * innerWidth + 26); tag.style.transform = `translate3d(${X2.toFixed(1)}px, ${((1 - v.y) / 2 * innerHeight).toFixed(1)}px, 0)`; }
    }
    window.__lucciole = { choose, on, get chosen() { return chosen; }, get mode() { return mode; }, door };
    return { update };
  },
});
