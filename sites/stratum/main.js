// STRATUM — Earth Is Not Silent. Avvio e collegamenti.
// La superficie (paesaggio, frattura, sezione interattiva) si costruisce dentro il loader, a tappe reali.
// Il sottosuolo (pozzo) e la camera magmatica sono moduli tardivi: si importano e si costruiscono dopo
// l'ingresso, mentre il visitatore guarda la montagna spaccarsi.
import { createApp, createPost, quality, seg, env, damp, THREE } from './_shared/engine/vol3/index.js';
import { WORLD, UNIT_COLORS, UNIT_HARD, UNIT_SPEED, ZONES, simulatedDepth, lerp, smoothstep } from './js/world.js';
import { createTerrain, buildField, createSharedUniforms } from './js/terrain.js';
import { createDirection } from './js/direction.js';
import { createLoader, createUI, fallbackUI } from './js/ui.js';
import { SHADE } from './js/shaders/post.js';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const query = new URLSearchParams(location.search);

// le tappe del caricamento sono gli strati del loader, dal basso verso l'alto
const STAGES = [
  { label: 'Campo di quota', weight: 3, color: '#211f1d', ink: '#ece2cb' },
  { label: 'Blocco ovest', weight: 2, color: '#5c5a55', ink: '#ece2cb' },
  { label: 'Blocco est', weight: 2, color: '#8a8780', ink: '#0c0b0a' },
  { label: 'Cielo e nebbia', weight: 1, color: '#3f8f83', ink: '#0c0b0a' },
  { label: 'Polvere di frattura', weight: 1, color: '#a8926a', ink: '#0c0b0a' },
  { label: 'Luce radente', weight: 2, color: '#d9c7a3', ink: '#0c0b0a' },
];
const loader = createLoader(STAGES, { reduced });

// ipocentri predefiniti (coordinate di roccia): il comando "Sposta l'ipocentro" li scorre, anche da tastiera
const HYPOS = [[-4.5, -2, -13], [-9, 5.5, -24], [-3.5, -11, 1], [7.5, -3, -17]];

/**
 * Renderer software (SwiftShader, llvmpipe: macchine virtuali, GPU bloccata dal browser). Lì ogni pixel e ogni
 * campione MSAA si pagano per intero sulla CPU: l'antialias multicampione si spegne e la risoluzione dinamica può
 * scendere più in basso del solito. Si chiede a un contesto di prova, prima di creare lo stage, perché la scala
 * minima è un'opzione dello stage. Firefox dichiara il renderer in RENDERER (e avvisa in console se si chiede
 * l'estensione); gli altri browser lo dichiarano solo attraverso l'estensione.
 */
function softwareRenderer() {
  try {
    const g = document.createElement('canvas').getContext('webgl2');
    if (!g) return '';
    let name = String(g.getParameter(g.RENDERER) || '');
    if (!/firefox/i.test(navigator.userAgent)) {
      const info = g.getExtension('WEBGL_debug_renderer_info');
      if (info) name = String(g.getParameter(info.UNMASKED_RENDERER_WEBGL) || name);
    }
    return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name) ? name : '';
  } catch (e) { return ''; }
}
const softGL = softwareRenderer();

createApp({
  loader,
  fallback: fallbackUI,
  stage: { fov: 37, near: 0.3, far: 520, clearColor: 0x0c0b0a, ...(softGL ? { minScale: 0.4 } : {}) },
  async build(ctx) {
    const { stage, timeline } = ctx;
    const { renderer, scene, camera } = stage;

    const palette = UNIT_COLORS.map((h) => new THREE.Color(h));
    const units = UNIT_HARD.map((h, i) => new THREE.Vector2(h, UNIT_SPEED[i]));
    const U = createSharedUniforms(palette, units);
    const terrain = createTerrain(stage, U);
    const dir = createDirection(timeline, camera);
    const { range, at } = dir;

    // catena di post: target HDR con MSAA, bloom per soglia (lava, cristalli, orizzonte), passata finale del sito
    const PU = { uHeat: { value: 0 }, uExposure: { value: 1 }, uGrain: { value: 0.045 }, uVignette: { value: 0.42 } };
    // (su renderer software niente MSAA: vedi softwareRenderer)
    const post = createPost(stage, {
      msaa: softGL ? 0 : quality.pick(4, 2, 0),
      bloom: { strength: 0.55, threshold: 1, knee: 0.55, radius: 1, spread: 0.85 },
      shade: SHADE, uniforms: PU,
    });
    stage.render = () => post.render(scene, camera);

    const state = {
      lab: { cutT: 0, cutS: 0, waves: false, wavesK: 0, waveT: 0, yawT: 0, pitchT: 0, yaw: 0, pitch: 0, hypoIndex: 0, topY: WORLD.TOP },
      entered: -1, open: 0, labK: 0, gapW: 0, gapE: 0, cutY: WORLD.TOP, camY: 0,
      modules: { surface: false, shaft: false, chamber: false },
    };
    const deep = { shaft: null, chamber: null };


    // ------------------------------------------------------------ azioni dell'interfaccia
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
    const hypoScreen = { x: 0, y: 0, visible: false };
    const actions = {
      labLive: () => state.labK > 0.5,
      cutY: () => lerp(state.lab.topY, WORLD.CUT_MIN, state.lab.cutT),
      setWaves(on) { state.lab.waves = !!on; if (on) state.lab.waveT = 0; ui.syncWaves(); },
      setHypo(v) { U.waves.uHypo.value.copy(v); state.lab.waveT = 0; },
      nextHypo() {
        state.lab.hypoIndex = (state.lab.hypoIndex + 1) % HYPOS.length;
        actions.setHypo(tmp.fromArray(HYPOS[state.lab.hypoIndex]));
        if (!state.lab.waves) actions.setWaves(true);
      },
      orbit(dyaw, dpitch) {
        state.lab.yawT = Math.max(-0.5, Math.min(0.5, state.lab.yawT + dyaw));
        state.lab.pitchT = Math.max(-0.14, Math.min(0.14, state.lab.pitchT + dpitch));
      },
      /** Raycast dal punto toccato sul solido tagliato: il punto colpito (appena dentro la roccia) diventa l'ipocentro. */
      pickHypo(cx, cy) {
        ndc.set((cx / window.innerWidth) * 2 - 1, -(cy / window.innerHeight) * 2 + 1);
        ray.setFromCamera(ndc, camera);
        const hit = terrain.pick(ray.ray.origin, ray.ray.direction, state.gapW, state.gapE, state.cutY);
        if (!hit) return false;
        hit.rock.addScaledVector(ray.ray.direction, 1.1);
        actions.setHypo(hit.rock);
        if (!state.lab.waves) actions.setWaves(true);
        return true;
      },
    };
    const ui = createUI({ timeline, state, actions, reduced });
    U.waves.uHypo.value.fromArray(HYPOS[0]);

    // ------------------------------------------------------------ fotogramma
    const UP = new THREE.Vector3(0, 1, 0), right = new THREE.Vector3(), fwd = new THREE.Vector3();
    const params = {};
    const F = { p: 0, t: 0, dt: 0, params, camY: 0, lampDir: fwd, cool: 0, labK: 0, motion: stage.motion };
    const forceOpen = query.has('open') ? parseFloat(query.get('open')) : null;
    const free = { on: false, pos: [0, 0, 0], target: [0, 0, -1], fov: 40 };
    const tune = { mist: 1 };

    function frame(p, t, dt, pointer) {
      // -- frattura: parte da sola dopo pochi istanti; lo scroll la porta comunque a compimento (max dei due)
      const now = performance.now() / 1000;
      const auto = state.entered < 0 || reduced ? 0 : smoothstep(1.2, 9.5, now - state.entered);
      const byScroll = seg(p, 0.004, range.heroEnd * 0.8);
      const open = forceOpen !== null ? forceOpen : Math.max(auto, byScroll);
      state.open = open;
      const crack = smoothstep(0, 0.3, open);
      const sep = seg(open, 0.24, 1);
      const widen = seg(p, range.heroEnd * 0.86, range.lab[1]);
      state.gapW = WORLD.GAP_HERO * sep;
      state.gapE = WORLD.GAP_HERO * sep + WORLD.GAP_LAB * widen;
      U.crack.value = crack;
      U.dust.value = smoothstep(0.02, 0.2, open) * (1 - 0.8 * smoothstep(0.7, 1, open)) * (1 - seg(p, range.heroEnd, range.lab[1])) * (reduced ? 0.5 : 1);

      // -- sezione interattiva: taglio, onde, rotazione della vista (attivi solo dentro la battuta)
      const labK = env(p, range.lab[0], range.lab[1], range.lab[2], range.lab[3]);
      state.labK = labK; F.labK = labK;
      const L = state.lab;
      L.cutS = damp(L.cutS, L.cutT, 9, dt);
      if (Math.abs(L.cutS - L.cutT) < 1e-4) L.cutS = L.cutT;
      const cutK = L.cutS * labK;
      state.cutY = cutK > 0.0005 ? lerp(L.topY, WORLD.CUT_MIN, cutK) : WORLD.TOP;
      L.wavesK = damp(L.wavesK, L.waves ? 1 : 0, 6, dt);
      if (L.waves) L.waveT += dt * (reduced ? 0.6 : 1);
      U.waves.uWaveT.value = L.waveT;
      U.waves.uWaveOn.value = L.wavesK * labK;
      U.xray.value = L.wavesK * labK;
      L.yaw = damp(L.yaw, L.yawT, 7, dt); L.pitch = damp(L.pitch, L.pitchT, 7, dt);

      // -- camera: percorso a chiavi; il puntatore sposta il punto di vista (di più in superficie)
      const inShaft = seg(p, range.dive[0], range.dive[1]);
      const surfK = 1 - inShaft;
      const rig = dir.rigNow();
      rig.parallax[0] = lerp(0.35, lerp(1.7, 0.6, widen), surfK);
      rig.parallax[1] = lerp(0.35, lerp(0.8, 0.35, widen), surfK);
      rig.update(p, dt, pointer);
      if (labK > 0.001 && (Math.abs(L.yaw) > 1e-4 || Math.abs(L.pitch) > 1e-4)) {
        tmp.copy(camera.position).sub(rig.target);
        tmp.applyAxisAngle(UP, L.yaw * labK);
        right.crossVectors(tmp, UP).normalize();
        tmp.applyAxisAngle(right, L.pitch * labK);
        camera.position.copy(rig.target).add(tmp);
        camera.lookAt(rig.target);
      }
      if (free.on) {
        // camera libera per il collaudo (window.__exp.debug.cam)
        camera.position.fromArray(free.pos); camera.up.set(0, 1, 0); camera.lookAt(free.target[0], free.target[1], free.target[2]);
        if (camera.fov !== free.fov) { camera.fov = free.fov; camera.updateProjectionMatrix(); }
      }
      dir.deep(p, params);
      // micro-scossa nelle faglie: deterministica nel tempo, attenuata da reduced-motion
      const shake = params.shake * inShaft * stage.motion * (reduced ? 0 : 1);
      if (shake > 0.001) {
        const a = 0.035 * shake;
        camera.position.x += Math.sin(t * 31.7) * a + Math.sin(t * 17.3 + 1.2) * a * 0.6;
        camera.position.z += Math.sin(t * 27.1 + 0.7) * a;
        camera.rotateZ(Math.sin(t * 23.9) * 0.0035 * shake);
      }
      camera.updateMatrixWorld();
      camera.getWorldDirection(fwd);
      state.camY = camera.position.y; F.camY = state.camY;

      // -- superficie
      const surfaceOn = p < at('basalti', 0.2);
      terrain.group.visible = surfaceOn;
      if (surfaceOn) {
        U.surface.uTime.value = t;
        U.mist.value = tune.mist * (1 - 0.45 * widen) * (1 - seg(p, range.dive[0], at('sedimenti', 0.22)));
        U.fill.value = 1.15 * widen * (1 - 0.6 * seg(p, range.dive[0], at('sedimenti', 0.3)));
        U.surface.uFogDen.value = lerp(0.0125, 0.0065, widen);
        terrain.update({ gapW: state.gapW, gapE: state.gapE, cutY: state.cutY });
      }

      // -- sottosuolo e camera magmatica (moduli tardivi)
      F.p = p; F.t = t; F.dt = dt; F.cool = seg(p, range.cool[0], range.cool[1]);
      if (deep.shaft) deep.shaft.update(F);
      if (deep.chamber) deep.chamber.update(F);

      // -- post
      PU.uExposure.value = lerp(1.0, params.exposure, inShaft);
      PU.uHeat.value = params.heat * inShaft * (reduced ? 0.35 : 1);
      post.bloom.strength = lerp(0.6, params.bloom, inShaft);
      PU.uVignette.value = lerp(0.4, 0.55, inShaft);

      // -- interfaccia
      let depthY = state.camY;
      if (p > at('camera', 0.02)) depthY = lerp(ZONES.magma[1], -300, seg(p, at('camera', 0.02), at('camera', 0.62)));
      if (labK > 0.3) {
        terrain.rockToWorld(U.waves.uHypo.value, state.gapW, state.gapE, tmp2);
        tmp2.project(camera);
        hypoScreen.visible = tmp2.z < 1 && L.wavesK > 0.2;
        hypoScreen.x = (tmp2.x * 0.5 + 0.5) * window.innerWidth; hypoScreen.y = (-tmp2.y * 0.5 + 0.5) * window.innerHeight;
      }
      ui.update({ p, depth: simulatedDepth(depthY), labK, hypo: hypoScreen });
    }

    // ------------------------------------------------------------ caricamento a tappe (gli strati del loader)
    let field = null;
    await ctx.load([
      { label: STAGES[0].label, weight: STAGES[0].weight, run: async () => {
        field = await buildField(ctx.nextFrame);
        let top = -1e9;
        for (let i = 0; i < field.data.length; i++) if (field.data[i] > top) top = field.data[i];
        state.lab.topY = top + 0.4;
      } },
      { label: STAGES[1].label, weight: STAGES[1].weight, run: () => terrain.buildBlock(field, -1) },
      { label: STAGES[2].label, weight: STAGES[2].weight, run: () => terrain.buildBlock(field, 1) },
      { label: STAGES[3].label, weight: STAGES[3].weight, run: () => { terrain.buildSky(); terrain.buildMist(); } },
      { label: STAGES[4].label, weight: STAGES[4].weight, run: () => terrain.buildDust() },
      { label: STAGES[5].label, weight: STAGES[5].weight, run: () => {
        // compilazione anticipata dei programmi (anche del tappo del taglio, che all'inizio è invisibile)
        frame(timeline.p, 0, 0.016, stage.pointer);
        renderer.setRenderTarget(post.target);
        renderer.compile(scene, camera);
        renderer.setRenderTarget(null);
      } },
    ]);
    state.modules.surface = true;

    // ------------------------------------------------------------ moduli tardivi: pozzo e camera magmatica
    const whenDeep = (async () => {
      await loader.entered;
      const shared = { stage, U, post, dir, state, quality, renderer, scene, camera };
      try {
        await ctx.idle();
        const { createShaft } = await import('./js/shaft.js');
        deep.shaft = await createShaft(shared, ctx);
        state.modules.shaft = true;
        await ctx.idle();
        const { createChamber } = await import('./js/chamber.js');
        deep.chamber = await createChamber(shared, ctx);
        state.modules.chamber = true;
      } catch (e) {
        console.error('STRATUM: moduli del sottosuolo non caricati', e);
      }
    })();

    // ------------------------------------------------------------ API di prova
    window.__exp.debug = {
      state, uniforms: U, terrain, actions, ui, dir, post, gpu: { software: !!softGL, name: softGL },
      whenDeep,
      get cutY() { return state.cutY; },
      get waves() { return { on: state.lab.waves, k: state.lab.wavesK, t: state.lab.waveT, hypo: U.waves.uHypo.value.toArray() }; },
      get depth() { return simulatedDepth(state.camY); },
      setCut: (t) => ui.setCut(t),
      tune,
      /** Camera libera: cam([x,y,z],[tx,ty,tz],fov) la attiva, cam() la spegne. */
      cam(pos, target, fov = 40) { free.on = !!pos; if (pos) { free.pos = pos; free.target = target; free.fov = fov; } },
    };

    return {
      update: frame,
      restore() {
        // dopo la perdita del contesto Three ricrea programmi e buffer; i target del post vanno ridimensionati
        post.setSize(stage.size.pw, stage.size.ph);
        if (deep.shaft && deep.shaft.restore) deep.shaft.restore();
        if (deep.chamber && deep.chamber.restore) deep.chamber.restore();
      },
    };
  },
}).then((api) => {
  // l'orologio della frattura parte quando il loader si è aperto
  if (api && api.scene && api.debug) api.debug.state.entered = performance.now() / 1000;
});
