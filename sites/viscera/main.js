// VISCERA — The Future Is Alive. Avvio e collegamenti.
// Un quadro si compone così: 1) la passata di raymarching della scala corrente (due durante un passaggio)
// in un target a risoluzione ridotta; 2) composizione a piena risoluzione nel target HDR: la sagoma
// dell'organismo si ricava qui dal campo di distanza scritto dalla passata, insieme a fondo e profondità;
// 3) sfere "impostor" e particelle rasterizzate nello stesso target; 4) bloom per soglia e finitura.
// Solo l'organismo è caricato subito: le altre scale arrivano con import() mentre si guarda l'hero.
import * as THREE from 'three';
import { createApp, createPost, passMaterial, renderPass, quality } from './_shared/engine/vol3/index.js';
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
    // Le passate di raymarching vivono a una frazione della risoluzione dello stage. L'organismo ha un
    // target suo con due bersagli ([0] colore + distanza dal bordo in pixel, [1] distanza lungo il raggio +
    // alfa interna); le altre scale scrivono solo il colore.
    const rmScale = quality.pick(0.75, 0.5, 0.5);
    const rmTarget = (count) => {
      const t = new THREE.WebGLRenderTarget(4, 4, { count, type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
      stage.onResize((s) => t.setSize(Math.max(2, Math.round(s.pw * rmScale)), Math.max(2, Math.round(s.ph * rmScale))));
      return t;
    };
    const rtA = rmTarget(1), rtB = rmTarget(1), rtO = rmTarget(2);
    // zona del testo attivo, in uv dello schermo (centro e semiassi) con la sua visibilità: la usano il velo
    // della finitura e le scene che devono tenere libero lo spazio dietro i paragrafi e i comandi
    const zone = { rect: new THREE.Vector4(0.5, 0.5, 0.3, 0.3), vis: 0 };
    const post = createPost(stage, {
      msaa: 0,
      bloom: { strength: quality.pick(0.85, 0.8, 0.7), threshold: 1, knee: 0.5, radius: 1.1, spread: 0.9 },
      shade: SHADE,
      uniforms: {
        uVeil: { value: zone.rect }, uVeilK: { value: 0 },
        uGrain: { value: 0.028 }, uGrainT: { value: 0 },
      },
    });
    const medium = passMaterial(mediumFragment, { uTime: { value: 0 }, uProjInv: { value: new THREE.Matrix4() }, uViewInv: { value: new THREE.Matrix4() } });
    const composite = passMaterial(compositeFragment, {
      tA: { value: rtA.texture }, tB: { value: rtB.texture }, tAux: { value: rtO.textures[1] },
      uMix: { value: 0 }, uOrg: { value: 0 },
      // soglia della sagoma: un pixel di passata vale 1 / rmScale pixel di schermo, la rampa è larga 1,2
      uEdge: { value: 1 / (rmScale * 1.2) },
      uAspect: { value: 1 }, uTime: { value: 0 }, uThrough: { value: 0 }, uWater: { value: 0 },
      uProjInv: { value: new THREE.Matrix4() }, uViewInv: { value: new THREE.Matrix4() }, uProjZ: { value: new THREE.Vector2() },
      uSub: { value: new THREE.Vector4(1, 1, 1, 1) },
    }, { depthTest: true, depthWrite: true });
    composite.depthFunc = THREE.AlwaysDepth;
    stage.onResize((s) => { composite.uniforms.uAspect.value = s.aspect; });

    // ── scene ──────────────────────────────────────────────────────────────────────────────────
    const scenes = { organism: null, molecular: null, tunnel: null, membrane: null, ecosystem: null, finale: null };
    const env = { stage, dir, genome, quality, timeline, THREE, zone };

    /** Compila un materiale di passata con lo stesso tipo di target su cui verrà usato (stessa chiave di programma). */
    const tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const tiny = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
    const tinyO = new THREE.WebGLRenderTarget(4, 4, { count: 2, type: THREE.HalfFloatType, depthBuffer: false });
    const tinyDepth = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: true });
    const compileCam = new THREE.PerspectiveCamera();
    async function compile({ material, group, camera, target = tiny }) {
      if (material) {
        const s = new THREE.Scene(), m = new THREE.Mesh(tri, material);
        m.frustumCulled = false; s.add(m);
        renderer.setRenderTarget(target);
        await renderer.compileAsync(s, compileCam);
        renderPass(renderer, material, target);
      }
      if (group) {
        renderer.setRenderTarget(tinyDepth);
        await renderer.compileAsync(group, camera || compileCam);
      }
      renderer.setRenderTarget(null);
    }

    await ctx.load([
      // l'organismo si scalda su un target a due bersagli come quello vero: stesso programma, stessa routine di disegno
      { label: 'membrana', weight: 5, run: async () => { scenes.organism = createOrganism(env); await compile({ material: scenes.organism.material, target: tinyO }); } },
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

      // zona del testo attivo: posizione dal riquadro reale del blocco, forza dalla sua visibilità
      const v = hud.veil(p);
      const kv = Math.min(1, dt * 6);
      veilK += (v.k - veilK) * kv;
      zone.vis += (v.vis - zone.vis) * kv;
      if (v.k > 0.001 || v.vis > 0.001) zone.rect.set(v.x, v.y, v.rx, v.ry);
      post.uniforms.uVeilK.value = veilK;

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

      post.uniforms.uGrainT.value = stage.motion < 1 ? 0 : (t % 8);
      hud.update(p, t, organism, scenes);
      editor.update(organism);
    }

    function drawPass(name, target) {
      const s = scenes[name];
      const cam = dir.cams[name];
      let mat = s && s.material;
      if (!mat) { mat = medium; setCamUniforms(medium, cam); }
      if (mat.uniforms.uPix) mat.uniforms.uPix.value = (2 * Math.tan((cam.fov * Math.PI) / 360)) / target.viewport.w;
      renderPass(renderer, mat, target);
    }

    stage.render = () => {
      // l'organismo disegna nel suo target a due bersagli, le altre scale in A o in B
      const ta = active.a === 'organism' ? rtO : rtA;
      const tb = active.b === 'organism' ? rtO : rtB;
      const slot = active.a === 'organism' ? 1 : active.b === 'organism' ? 2 : 0;
      const cu = composite.uniforms;
      // l'acqua dell'ecosistema: la passata dell'organismo ne calcola la luce, la composizione la tinge
      const water = (scenes.ecosystem && scenes.ecosystem.water) || 0;
      organism.uniforms.uWater.value = water;
      // Risoluzione della passata dell'organismo. Quando l'organismo riempie il quadro (editor, discesa nella
      // membrana, dilatazione del finale) è lui il costo del quadro; se la macchina è già in affanno (la
      // risoluzione dinamica dello stage è scesa) la passata usa solo una parte del suo target, fino al 70%
      // del lato. La sagoma non ne risente: viene dal campo di distanza, non dalla griglia della passata.
      let sub = 1;
      if (slot) {
        const cam = dir.cams.organism;
        const size = organism.uniforms.uBound.value.w / (Math.max(cam.position.length(), 0.01) * Math.tan((cam.fov * Math.PI) / 360));
        const stress = Math.min(1, Math.max(0, (1 - stage.size.scale) / 0.3));
        sub = Math.round((1 - (1 - Math.min(1, Math.max(0.7, 1.4 - 0.62 * size))) * stress) * 20) / 20;
      }
      const vw = Math.max(2, Math.round(rtO.width * sub)), vh = Math.max(2, Math.round(rtO.height * sub));
      rtO.viewport.set(0, 0, vw, vh);
      cu.uSub.value.set(vw / rtO.width, vh / rtO.height, (vw - 0.5) / rtO.width, (vh - 0.5) / rtO.height);
      cu.uEdge.value = 1 / (rmScale * sub * 1.2);
      debug.pass = sub;
      drawPass(active.a, ta);
      if (active.b) drawPass(active.b, tb);
      cu.tA.value = ta.texture; cu.tB.value = tb.texture;
      cu.uMix.value = active.b ? active.mix : 0;
      // sagoma, fondo e profondità vengono dall'organismo, quando è lui in quadro
      cu.uOrg.value = slot;
      if (slot) {
        const cam = dir.cams.organism, ou = organism.uniforms;
        cu.uProjInv.value.copy(cam.projectionMatrixInverse);
        cu.uViewInv.value.copy(cam.matrixWorld);
        cu.uTime.value = ou.uTime.value;
        cu.uThrough.value = Math.max(ou.uProx.value * 0.9, ou.uInside.value);
        cu.uWater.value = water;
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
      // per le misure: scene caricate e passate di quadro (non enumerabili, non finiscono nei rapporti)
      scenes: { get: () => scenes },
      passes: { get: () => ({ composite, medium, post }) },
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
