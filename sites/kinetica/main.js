// KINETICA — Motion Is Everything.
// Una galleria impossibile: otto sale collegate da passaggi ritorti, ognuna col proprio verticale.
// Qui si monta l'esperienza: ambiente per i riflessi, galleria, regia della camera, passata finale,
// interfaccia da catalogo. Le installazioni sono moduli in js/rooms/; CREATE e il finale arrivano con import().
import * as THREE from 'three';
import { createApp, createPost, quality, smooth } from './_shared/engine/vol3/index.js';
import { layout as buildLayout, ROOMS } from './js/config.js';
import { createEnvironment, orientEnvironment } from './js/env.js';
import { PIXEL } from './js/sculpture.js';
import { createGallery } from './js/gallery.js';
import { GalleryRig } from './js/rig.js';
import { KEYS } from './js/keys.js';
import { createLoader, createPlan, createCaptions, fillCounts, createCursor, createEnding, createPanelHint } from './js/ui.js';
import { createHall, HALL_COUNT } from './js/rooms/hall.js';
import { createInfinity, INFINITY_COUNT } from './js/rooms/infinity.js';
import { createGravity, GRAVITY_COUNT } from './js/rooms/gravity.js';
import { createReflection, REFLECTION_COUNT, REFLECTION_LEVELS } from './js/rooms/reflection.js';
import { createImpossible, PANEL_COUNT, SHARD_COUNT } from './js/rooms/impossible.js';
import { createTrace, TRACE_COUNT, TRACE_SYM } from './js/rooms/trace.js';

const NAMES = ['Ingresso', 'Infinity', 'Gravity', 'Reflection', 'Impossible Space', 'The Human Trace', 'Atelier', 'Navata'];
const CREATE_MAX = quality.pick(1200, 800, 480);
const CLEAR = 0xf4f1ea; // avorio: fondo della scena e della pagina

// Passata finale. I colori della scena sono già "da schermo" (l'avorio delle pareti è l'avorio della pagina):
// la curva è lineare fino a 0.9 e comprime solo ciò che sta sopra, così i bianchi restano puliti e i colpi di
// luce sull'acciaio arrivano al bianco senza tagli. Vignettatura appena percettibile verso l'avorio, grana minima.
const SHADE = /* glsl */ `
uniform float uVig;
vec3 kCurve(vec3 x){ vec3 k = max(x - .9, 0.); return min(x, vec3(.9)) + .1 * (1. - exp(-k / .1)); }
vec3 shade(vec2 uv){
  vec3 c = kCurve(max(scene(uv), 0.));
  vec2 q = uv - .5; q.x *= mix(1., uAspect, .35);
  float v = smoothstep(.38, .98, length(q));
  c = mix(c, vec3(.905, .88, .823), v * uVig);
  c = toSRGB(c);
  c += (hash12(uv * uRes + fract(uTime * 7.31) * 311.) - .5) * .011;
  return c;
}`;

const loader = createLoader();

/**
 * Renderer software (SwiftShader, llvmpipe: macchine virtuali, browser senza accelerazione grafica). Lì ogni
 * campione MSAA e ogni pixel degli specchi si pagano in CPU: il profilo ridotto tiene due campioni sul target di
 * scena e gli specchi di REFLECTION a mezza risoluzione senza MSAA. Geometria, materiali e regia non cambiano.
 * Con una GPU vera (o se il browser non dice il nome del renderer) vale il profilo pieno.
 */
function softwareRenderer(gl) {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
  } catch (e) { return false; }
}

createApp({
  loader,
  damping: 7,
  stage: { fov: 40, near: 0.1, far: 700, clearColor: CLEAR },
  fallback() {
    // senza WebGL 2 la pagina resta un catalogo leggibile: niente scena, niente pianta, niente generatore
    fillCounts({ hall: 900, infinity: 720, gravity: 420, reflection: 260, levels: '5 per lato', panels: 54, shards: 36, trace: 1440, traceSym: '6 bracci' });
    const restart = document.querySelector('[data-restart]');
    if (restart) restart.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  },
  async build(ctx) {
    const { stage, timeline } = ctx;
    const { renderer, scene, camera } = stage;
    const beats = timeline.beats;
    const layout = buildLayout();

    fillCounts({
      hall: HALL_COUNT, infinity: INFINITY_COUNT, gravity: GRAVITY_COUNT, reflection: REFLECTION_COUNT,
      levels: `${REFLECTION_LEVELS} per lato`, panels: PANEL_COUNT, shards: SHARD_COUNT, trace: TRACE_COUNT, traceSym: `${TRACE_SYM} bracci`,
    });

    // Su uno schermo a tocco un evento di tipo mouse può arrivare da solo all'avvio, fermo nell'angolo (0, 0):
    // il puntatore resterebbe «dentro» in alto a sinistra e la parallasse terrebbe la camera fuori asse per
    // tutta la visita (nel punto esatto dell'anamorfosi la figura resterebbe scomposta). Lì il mouse conta
    // solo dopo essersi mosso davvero: due posizioni diverse.
    const touchFirst = ctx.isMobile || window.matchMedia('(pointer: coarse)').matches;
    let mouseMoves = 0, mouseX = NaN, mouseY = NaN;
    if (touchFirst) window.addEventListener('pointermove', (e) => {
      if ((e.pointerType || 'mouse') !== 'mouse' || (e.clientX === mouseX && e.clientY === mouseY)) return;
      mouseX = e.clientX; mouseY = e.clientY; mouseMoves++;
    }, { passive: true });
    const still = {};
    const trusted = (pointer) => {
      if (!touchFirst || pointer.type !== 'mouse' || mouseMoves >= 2) return pointer;
      return Object.assign(still, pointer, { inside: false, down: false, x: 0, y: 0, sx: 0, sy: 0 });
    };

    let envMap, gallery, rig, post;
    const software = softwareRenderer(renderer.getContext());
    const kin = { layout, CREATE_MAX, software };
    ctx.kin = kin;

    const factories = {
      hall: createHall,
      infinity: createInfinity,
      gravity: createGravity,
      reflection: createReflection,
      impossible: createImpossible,
      trace: createTrace,
      atelier: (c, room, g) => import('./js/create.js').then((m) => m.createAtelier(c, room, g)),
      nave: (c, room, g) => import('./js/finale.js').then((m) => m.createNave(c, room, g)),
    };

    await ctx.load([
      { label: 'Ambiente', weight: 2, run: () => {
        envMap = createEnvironment(renderer);
        scene.environment = envMap.texture;
        kin.env = envMap;
      } },
      { label: 'Sale', weight: 3, run: () => {
        gallery = createGallery(ctx, layout, factories);
        kin.gallery = gallery;
        rig = new GalleryRig(camera, layout, timeline, KEYS);
        kin.rig = rig;
      } },
      { label: 'Ottica', weight: 2, run: () => {
        post = createPost(stage, {
          // quattro campioni anche nel profilo medio: con due i bordi delle lamelle restano a gradini
          // (due soli su renderer software: vedi softwareRenderer)
          msaa: software ? 2 : quality.pick(4, 4, 2),
          bloom: quality.tier === 'low' ? false : { strength: 0.16, threshold: 1.6, knee: 0.5, radius: 1, spread: 0.8, levels: quality.pick(4, 3, 3) },
          shade: SHADE,
          uniforms: { uVig: { value: 0.085 } },
        });
        kin.post = post;
      } },
      { label: 'Scultura', weight: 3, run: async () => {
        gallery.setCurrent(timeline.index);
        // l'installazione della sala corrente deve esistere prima del primo fotogramma
        const room = layout.rooms[timeline.index];
        for (let i = 0; i < 600 && room.state !== 'ready'; i++) await ctx.nextFrame();
      } },
    ]);

    // ——— stato per fotogramma ———
    const locals = new Array(beats.length).fill(0);
    const qA = new THREE.Quaternion();
    let lastIdx = -1, lastAll = null, fade = 1, revealV = 0;
    kin.state = { get fade() { return fade; }, get reveal() { return revealV; } };

    const gl = renderer.getContext();
    stage.render = () => {
      // tra loseContext() e l'evento webglcontextlost il contesto è già perso ma lo stage non lo sa ancora:
      // disegnare in quell'intervallo fa fallire three al primo uso di un programma appena creato
      if (gl.isContextLost()) return;
      gallery.prepass(fade);
      post.render(scene, camera);
    };
    kin.render = stage.render;

    createPlan(timeline, { names: NAMES });
    createCaptions(timeline);
    createCursor(ctx.reducedMotion);
    createEnding(timeline);
    createPanelHint();

    // ——— API di prova ———
    const debug = {
      get room() { return ROOMS[gallery.current].id; },
      get fade() { return fade; },
      get reveal() { return revealV; },
      software,
      get msaa() { return post.target.samples; },
      get calls() { return renderer.info.render.calls; },
      get triangles() { return renderer.info.render.triangles; },
      module: (id) => { const r = layout.byId[id]; return r && r.module ? (r.module.debug || {}) : null; },
    };
    for (const r of layout.rooms) Object.defineProperty(debug, r.id, { get: () => (r.module ? r.module.debug || {} : null), enumerable: true });
    Object.defineProperty(debug, 'create', { get: () => debug.atelier });
    window.__exp.debug = debug;
    window.__exp.kin = kin;

    function update(p, t, dt, rawPointer) {
      const pointer = trusted(rawPointer);
      const idx = timeline.index;
      for (let k = 0; k < beats.length; k++) locals[k] = Math.min(1, Math.max(0, (p - beats[k].start) / (beats[k].end - beats[k].start)));
      const local = locals[idx];

      // spaccato finale: quando la camera esce dalla navata tutte le sale tornano visibili
      revealV = idx === beats.length - 1 ? smooth((local - 0.56) / 0.2) : 0;
      const all = revealV > 0;
      if (idx !== lastIdx || all !== lastAll) { gallery.setCurrent(idx, all); lastIdx = idx; lastAll = all; }
      gallery.setReveal(revealV);

      rig.update(p, dt, pointer, stage.motion < 1 ? 0.4 : 1);
      // spessore minimo delle barre sullo schermo: 1.25 pixel del quadro corrente (segue la risoluzione dinamica)
      PIXEL.value = 2.5 / stage.size.ph;

      // l'ambiente dei riflessi segue il verticale della sala; nei passaggi ruota insieme alla camera
      const room = layout.rooms[idx];
      qA.copy(room.quat);
      const next = layout.rooms[idx + 1], prev = layout.rooms[idx - 1];
      if (next && local > 0.9) qA.slerp(next.quat, smooth((local - 0.9) / 0.1) * 0.5);
      else if (prev && local < 0.1) qA.slerp(prev.quat, (1 - smooth(local / 0.1)) * 0.5);
      orientEnvironment(scene, qA);

      // riflesso e ombra di contatto appartengono alla sala corrente: entrano e escono in dissolvenza nei passaggi
      const fin = idx === 0 ? 1 : smooth(local / 0.07);
      const fout = idx === beats.length - 1 ? 1 : 1 - smooth((local - 0.93) / 0.07);
      fade = fin * fout;

      gallery.update(p, t, dt, pointer, locals);
    }

    return {
      update,
      restore() {
        // al ripristino three ricrea il proprio stato e il colore di fondo torna nero: lo stage condiviso lo
        // imposta solo all'avvio, quindi va rimesso qui (si vede dai varchi aperti e nello spaccato finale)
        renderer.setClearColor(CLEAR, 1);
        // ciò che viveva solo sulla GPU: l'ambiente filtrato e i target delle installazioni
        scene.environment = envMap.generate(true);
        gallery.restore();
      },
    };
  },
});
