// VISCERA — The Future Is Alive. Avvio e collegamenti.
// Un quadro si compone così: 1) la passata di raymarching della scala corrente (due durante un passaggio)
// in un target a risoluzione ridotta; 2) composizione a piena risoluzione nel target HDR, con profondità;
// 3) sfere "impostor" e particelle rasterizzate nello stesso target; 4) bloom per soglia e finitura.
// Solo l'organismo è caricato subito: le altre scale arrivano con import() mentre si guarda l'hero.
import * as THREE from 'three';
import { createApp, createPost, passMaterial, renderPass, scaledTarget, quality, clamp01 } from './_shared/engine/vol3/index.js';
import { createDirection } from './js/direction.js';
import { createGenome } from './js/genome.js';
import { createOrganism } from './js/organism.js';
import { createLoader } from './js/loader.js';
import { createHud } from './js/hud.js';
import { createEditor } from './js/editor.js';
import { mediumFragment, compositeFragment, SHADE } from './js/shaders/frame.glsl.js';

const genome = createGenome();
const loader = createLoader();
const debug = { scene: 'organism', loaded: ['organism'], genome: genome.values };
// l'interfaccia non dipende da WebGL: scala degli ingrandimenti, editor e pulsanti funzionano comunque
const hud = createHud();
const editor = createEditor(genome);

createApp({
  loader,
  // la risoluzione dinamica può scendere più del default: l'immagine è fatta di superfici morbide e di luce,
  // regge bene la riduzione, e i testi (DOM) restano nitidi
  stage: { clearColor: 0x030605, dpr: quality.pick(1.75, 1.5, 1.25), minScale: quality.pick(0.6, 0.45, 0.45) },
  fallback() { hud.fallback(); },
  async build(ctx) {
    const { stage, timeline } = ctx;
    const { renderer } = stage;
    renderer.autoClear = false;
    const dir = createDirection(timeline, stage);
    const { P } = dir;

    // ── target e catena di post ────────────────────────────────────────────────────────────────
    const rmScale = quality.pick(0.75, 0.6, 0.5);
    const rtA = scaledTarget(stage, rmScale), rtB = scaledTarget(stage, rmScale);
    const post = createPost(stage, {
      msaa: 0,
      bloom: { strength: quality.pick(0.85, 0.8, 0.7), threshold: 1, knee: 0.5, radius: 1.1, spread: 0.9 },
      shade: SHADE,
      uniforms: {
        uVeil: { value: new THREE.Vector4(0.5, 0.5, 0.3, 0.3) }, uVeilK: { value: 0 },
        uGrain: { value: 0.028 }, uGrainT: { value: 0 },
      },
    });
    const medium = passMaterial(mediumFragment, { uTime: { value: 0 }, uProjInv: { value: new THREE.Matrix4() }, uViewInv: { value: new THREE.Matrix4() } });
    const composite = passMaterial(compositeFragment, {
      tA: { value: rtA.target.texture }, tB: { value: rtB.target.texture }, tDepth: { value: rtA.target.texture },
      uMix: { value: 0 }, uDepthOn: { value: 0 }, uProjInv: { value: new THREE.Matrix4() }, uProjZ: { value: new THREE.Vector2() },
    }, { depthTest: true, depthWrite: true });
    composite.depthFunc = THREE.AlwaysDepth;

    // ── scene ──────────────────────────────────────────────────────────────────────────────────
    const scenes = { organism: null, molecular: null, tunnel: null, membrane: null, ecosystem: null, finale: null };
    const env = { stage, dir, genome, quality, timeline, THREE };

    /** Compila un materiale di passata con lo stesso tipo di target su cui verrà usato (stessa chiave di programma). */
    const tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const tiny = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
    const tinyDepth = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: true });
    const compileCam = new THREE.PerspectiveCamera();
    async function compile({ material, group, camera }) {
      if (material) {
        const s = new THREE.Scene(), m = new THREE.Mesh(tri, material);
        m.frustumCulled = false; s.add(m);
        renderer.setRenderTarget(tiny);
        await renderer.compileAsync(s, compileCam);
        renderPass(renderer, material, tiny);
      }
      if (group) {
        renderer.setRenderTarget(tinyDepth);
        await renderer.compileAsync(group, camera || compileCam);
      }
      renderer.setRenderTarget(null);
    }

    await ctx.load([
      { label: 'membrana', weight: 5, run: async () => { scenes.organism = createOrganism(env); await compile({ material: scenes.organism.material }); } },
      { label: 'mezzo', weight: 2, run: () => compile({ material: medium }) },
      { label: 'ottica', weight: 2, run: async () => {
        renderer.setRenderTarget(post.target);
        renderPass(renderer, composite, post.target);
        post.finish();
      } },
    ]);
    const organism = scenes.organism;

    // moduli tardivi: import() quando la battuta si avvicina, oppure a riposo dopo l'ingresso
    const late = {
      molecular: () => import('./js/molecular.js'),
      tunnel: () => import('./js/tunnel.js'),
      membrane: () => import('./js/membrane.js'),
      ecosystem: () => import('./js/ecosystem.js'),
      finale: () => import('./js/finale.js'),
    };
    const pending = {};
    function ensure(name) {
      if (scenes[name] || pending[name] || !late[name]) return pending[name] || Promise.resolve(scenes[name]);
      pending[name] = late[name]().then(async (mod) => {
        const s = await mod.create(env, { organism });
        await compile({ material: s.material, group: s.group, camera: s.camera || dir.cams[s.space || name] });
        scenes[name] = s;
        debug.loaded.push(name);
        return s;
      }).catch((e) => { console.error(`modulo ${name}:`, e); });
      return pending[name];
    }
    /** Quali moduli servono a p (con un margine prima della battuta). */
    function need(p) {
      const m = 0.05;
      if (p > dir.T1 - m && p < dir.T2 + m) ensure('molecular');
      if (p > dir.T2 - m && p < dir.T3[1] + m) ensure('tunnel');
      if (p > dir.T3[0] - m && p < dir.T4[1] + m) ensure('membrane');
      if (p > dir.T4[0] - m) ensure('ecosystem');
      if (p > P('dna', 0.5)) ensure('finale');
    }

    // ── interfaccia ────────────────────────────────────────────────────────────────────────────
    hud.attach({ timeline, dir, stage, lenis: ctx.lenis, restart: () => organism.restart() });
    editor.attach({ organism });

    const veil = post.uniforms.uVeil.value;
    let veilK = 0;
    const projZ = composite.uniforms.uProjZ.value;
    const active = { a: 'organism', b: null, mix: 0, main: 'organism' };

    function setCamUniforms(mat, cam) {
      mat.uniforms.uProjInv.value.copy(cam.projectionMatrixInverse);
      mat.uniforms.uViewInv.value.copy(cam.matrixWorld);
    }

    function update(p, t, dt, pointer) {
      const pl = dir.plan(p);
      active.a = pl.a; active.b = pl.b; active.mix = pl.mix; active.main = pl.main;
      need(p);

      const fin = scenes.finale;
      const fState = dir.finaleState(p);

      for (const name of [pl.a, pl.b]) {
        if (!name) continue;
        const cam = dir.camera(name, p, dt, pointer);
        if (name === 'organism') {
          organism.update(p, t, dt, pointer, cam, { dissolve: fState.dissolve, expand: fState.expand, glow: fState.glow, react: p < dir.T1 || p > dir.T4[1] });
          if (scenes.ecosystem) scenes.ecosystem.update(p, t, dt, pointer, cam);
          if (fin) fin.update(p, t, dt, pointer, cam);
        } else if (scenes[name]) scenes[name].update(p, t, dt, pointer, cam);
      }
      medium.uniforms.uTime.value = t;
      stage.camera = dir.cams[pl.main];
      debug.scene = pl.b ? `${pl.a}>${pl.b}` : pl.a;

      // velo dietro il testo attivo: posizione dal riquadro reale del blocco, forza dalla sua visibilità
      const v = hud.veil(p);
      veilK += (v.k - veilK) * Math.min(1, dt * 6);
      if (v.k > 0.001) veil.set(v.x, v.y, v.rx, v.ry);
      post.uniforms.uVeilK.value = veilK;
      post.uniforms.uGrainT.value = stage.motion < 1 ? 0 : (t % 8);
      hud.update(p, t, organism, scenes);
      editor.update(organism);
    }

    function drawPass(name, target) {
      const s = scenes[name];
      const cam = dir.cams[name];
      let mat = s && s.material;
      if (!mat) { mat = medium; setCamUniforms(medium, cam); }
      if (mat.uniforms.uPix) mat.uniforms.uPix.value = (2 * Math.tan((cam.fov * Math.PI) / 360)) / target.height;
      renderPass(renderer, mat, target);
    }

    stage.render = () => {
      drawPass(active.a, rtA.target);
      if (active.b) drawPass(active.b, rtB.target);
      const cu = composite.uniforms;
      cu.uMix.value = active.b ? active.mix : 0;
      // la profondità viene dall'organismo, quando è lui in quadro
      const orgTex = active.a === 'organism' ? rtA.target.texture : active.b === 'organism' ? rtB.target.texture : null;
      cu.uDepthOn.value = orgTex ? 1 : 0;
      if (orgTex) {
        const cam = dir.cams.organism;
        cu.tDepth.value = orgTex;
        cu.uProjInv.value.copy(cam.projectionMatrixInverse);
        projZ.set(cam.projectionMatrix.elements[10], cam.projectionMatrix.elements[14]);
      }
      renderer.setRenderTarget(post.target);
      renderPass(renderer, composite, post.target);
      // geometria rasterizzata, ognuna con la camera del proprio spazio
      for (const name of [active.a, active.b]) {
        if (!name) continue;
        if (name === 'organism') {
          if (scenes.ecosystem && scenes.ecosystem.group.visible) renderer.render(scenes.ecosystem.group, dir.cams.organism);
          if (scenes.finale && scenes.finale.group.visible) renderer.render(scenes.finale.group, dir.cams.organism);
        } else if (scenes[name] && scenes[name].group && scenes[name].group.visible) {
          renderer.render(scenes[name].group, dir.cams[name]);
        }
      }
      post.finish();
    };

    window.__exp.debug = debug;
    Object.defineProperties(debug, {
      organism: { get: () => organism.debug, enumerable: true },
      membrane: { get: () => (scenes.membrane ? scenes.membrane.debug : null), enumerable: true },
      finale: { get: () => (scenes.finale ? scenes.finale.debug : null), enumerable: true },
      sequence: { get: () => editor.sequence(), enumerable: true },
    });
    /** Per i test: aspetta che tutti i moduli tardivi siano pronti. */
    window.__exp.whenLoaded = () => Promise.all(Object.keys(late).map(ensure));

    // dopo l'ingresso: le altre scale si caricano una alla volta, a riposo
    loader.onDone(async () => {
      organism.start(stage.time);
      for (const name of Object.keys(late)) { await ctx.idle(); await ensure(name); }
    });

    return {
      update,
      restore() { /* nessuno stato vive solo sulla GPU: i target si rigenerano al primo quadro */ },
    };
  },
});
