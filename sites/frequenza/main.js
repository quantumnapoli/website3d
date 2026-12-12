// FREQUENZA — See What You Hear. Avvio e regia.
// Una sola materia (js/matter.js) attraversa tutte le sezioni: qui lo scroll (p) decide la struttura della
// scena, il segnale (js/signal.js) la fa vibrare. Ogni parametro strutturale è funzione pura di p, quindi lo
// scroll è reversibile; ciò che dipende dal tempo musicale resta vivo ma non cambia la forma della scena.
import * as THREE from 'three';
import { createApp, createPost, CameraRig, quality, seg, clamp01, damp, lerp, smooth, presetTrack, disposeTree } from './_shared/engine/vol3/index.js';
import { createClock, MIX, STEP, eventsAt } from './js/score.js';
import { createSignal } from './js/signal.js';
import { createAudio } from './js/audio.js';
import { createMatter, MODES, modeHz } from './js/matter.js';
import { createGrains } from './js/grains.js';
import { createRing } from './js/ring.js';
import { SHADE } from './js/shaders/post.glsl.js';
import { createLoader, createUI, bindSound } from './js/ui.js';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const loader = createLoader(reduced);

/** Figure di Chladni (n, m) in ordine di frequenza: f ∝ n² + m². */
const FIGS = [[1, 2], [2, 3], [3, 5], [4, 7]];
const figHz = ([n, m]) => 49 * (n * n + m * m);

// colore di una nota: il giro delle dodici altezze attraversa ultravioletto, blu elettrico e magenta
const C_UV = new THREE.Color(0.144, 0.024, 1), C_MAG = new THREE.Color(1, 0.024, 0.672), C_BLUE = new THREE.Color(0.024, 0.147, 1), C_SILVER = new THREE.Color(0.584, 0.604, 0.672);
function noteColor(midi, gain = 3) {
  const t = ((((midi % 12) + 12) % 12) / 12) * 3, i = Math.floor(t), f = t - i;
  const stops = [C_UV, C_BLUE, C_MAG, C_UV];
  return stops[i].clone().lerp(stops[i + 1], f).multiplyScalar(gain);
}

/**
 * Renderer software (SwiftShader, llvmpipe: browser senza accelerazione grafica). Lì ogni pixel costa caro:
 * il sito sceglie il profilo più leggero (niente MSAA, bloom corto, meno particelle, risoluzione minima più bassa).
 */
function softwareRenderer() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return false;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return /swiftshader|llvmpipe|softpipe|software/i.test(name);
  } catch (e) {
    return false;
  }
}
const soft = softwareRenderer();
const query = new URLSearchParams(window.location.search);
/** Scala minima della risoluzione dinamica nel profilo pieno (nel profilo ridotto scende a 0,45). */
const FLOOR = quality.pick(0.6, 0.55, 0.5);

createApp({
  loader,
  damping: 7,
  stage: { fov: 36, near: 0.1, far: 80, clearColor: 0x000000, minScale: soft ? 0.45 : FLOOR },
  fallback() {
    // senza WebGL2: pagina editoriale. I pulsanti di sezione portano ai capitoli.
    document.querySelectorAll('[data-goto]').forEach((b) => b.addEventListener('click', () => { const el = document.getElementById(b.dataset.goto); if (el) el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); }));
    const r = document.querySelector('[data-restart]');
    if (r) r.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }));
  },
  async build(ctx) {
    const { stage, timeline, load } = ctx;
    const { camera, scene, renderer } = stage;
    stage.setActive(false);

    const clock = createClock();
    const signal = createSignal(clock);
    const beats = timeline.beats;
    const B = Object.fromEntries(beats.map((b) => [b.id, b]));
    const at = (id, f) => B[id].start + (B[id].end - B[id].start) * f;

    let matter, grains, ring, post, ui, sound;
    let synth = null, synthLoading = false, logo = null, logoLoading = false;

    // stato dei transitori (pad del sintetizzatore, variazioni): decadono nel tempo
    const fx = { frag: 0, burst: 0, glitch: 0, extrude: 0, hot: 0 };
    const xy = { x: 0.35, y: 0.45 };
    const tmpDir = new THREE.Vector3(), camR = new THREE.Vector3(), camU = new THREE.Vector3(), camF = new THREE.Vector3();

    /** Direzione sulla sfera rivolta alla camera: (x, y) nel piano dello schermo, raggio < 1. */
    function facing(x, y) {
      camF.copy(camera.position).normalize();
      camR.crossVectors(THREE.Object3D.DEFAULT_UP, camF).normalize();
      camU.crossVectors(camF, camR);
      const z = Math.sqrt(Math.max(0, 1 - x * x - y * y));
      return tmpDir.set(0, 0, 0).addScaledVector(camR, x).addScaledVector(camU, y).addScaledVector(camF, z).normalize();
    }

    /** Risposta visiva a ogni evento sonoro del sintetizzatore (dal vivo o dal ciclo registrato). */
    function respond(ev) {
      if (!matter) return;
      const t = stage.time;
      if (ev.kind === 'note') {
        // il giro delle altezze è un cerchio rivolto alla camera; le ottave alte stanno più all'esterno
        const pc = ((ev.midi % 12) + 12) % 12, a = (pc / 12) * Math.PI * 2;
        const r = 0.28 + 0.5 * clamp01((ev.midi - 40) / 40);
        matter.impulse(facing(Math.sin(a) * r, Math.cos(a) * r), t, { amp: 0.11, k: 22, speed: 1.9, decay: 1.5, color: noteColor(ev.midi, 3.2) });
        fx.hot = Math.min(1, fx.hot + 0.25);
      } else {
        const i = ev.pad;
        if (i === 0) { matter.impulse(tmpDir.set(0, -1, 0), t, { amp: 0.2, k: 9, speed: 2.8, decay: 2.2, color: C_UV.clone().multiplyScalar(2.4) }); fx.frag = 1; }
        else if (i === 1) { matter.impulse(tmpDir.set(0, 1, 0), t, { amp: 0.15, k: 14, speed: 2.6, decay: 2.4, color: C_SILVER.clone().multiplyScalar(2.6) }); fx.extrude = 1; }
        else if (i === 2) { fx.burst = Math.max(fx.burst, 0.55); }
        else if (i === 3) { matter.impulse(facing(0, 0), t, { amp: 0.13, k: 18, speed: 3, decay: 2.6, color: C_MAG.clone().multiplyScalar(2.6) }); fx.burst = Math.max(fx.burst, 0.3); }
        else if (i === 4) { matter.impulse(facing(-0.8, 0.1), t, { amp: 0.2, k: 10, speed: 2.2, decay: 2, color: C_BLUE.clone().multiplyScalar(3) }); }
        else if (i === 5) { fx.glitch = 1; matter.impulse(facing(0.7, 0.4), t, { amp: 0.08, k: 34, speed: 4.5, decay: 3, color: C_MAG.clone().multiplyScalar(3) }); }
        else if (i === 6) { fx.burst = 1.15; }
        else { const ch = [0, 4, 7]; ch.forEach((s, k) => { const a = ((s + k * 0.3) / 12) * Math.PI * 2; matter.impulse(facing(Math.sin(a) * 0.55, Math.cos(a) * 0.55), t, { amp: 0.09, k: 16, speed: 1.7, decay: 1.3, color: noteColor(57 + s, 2.8) }); }); fx.extrude = 0.8; }
        fx.hot = Math.min(1, fx.hot + 0.35);
      }
      if (synth) synth.flash(ev);
    }

    const audio = createAudio({ clock, signal, onEvent: respond });

    await load([
      { label: 'geometry', weight: 6, run: async () => {
        // I bordi delle tessere sono tagliati esatti in matter.js (un triangolo a cavallo di due celle diventa tre o più):
        // la suddivisione di base può quindi essere più rada e il conto dei triangoli resta quello di prima del taglio.
        matter = await createMatter({ detail: soft ? quality.pick(36, 36, 28) : quality.pick(64, 44, 28), cells: quality.pick(520, 400, 280), yieldFrame: ctx.nextFrame });
        scene.add(matter.group);
      } },
      { label: 'grains', weight: 1, run: () => {
        grains = createGrains({ count: Math.round(64000 * quality.count * (soft ? 0.7 : 1)), matterUniforms: matter.uniforms });
        scene.add(grains.points);
      } },
      { label: 'ring', weight: 1, run: () => { ring = createRing({ fade: matter.uniforms.uFade }); scene.add(ring.group); } },
      { label: 'post', weight: 1, run: () => {
        post = createPost(stage, {
          msaa: soft ? 0 : quality.pick(4, 2, 0),
          bloom: { strength: 0.85, threshold: 1, knee: 0.6, radius: 1.15, spread: 0.9, ...(soft ? { levels: 3 } : {}) },
          shade: SHADE,
          uniforms: { uCA: { value: 0 }, uTear: { value: 0 }, uSplit: { value: 0 }, uCrush: { value: 0 }, uSeed: { value: 0 }, uFlash: { value: 0 } },
        });
        stage.render = () => post.render();
      } },
      { label: 'shaders', weight: 4, run: async () => {
        // tutti i programmi si compilano adesso (anche quelli degli oggetti nascosti): nessuno scatto al primo uso
        matter.core.visible = true; ring.group.visible = true;
        if (renderer.compileAsync) await renderer.compileAsync(scene, camera); else renderer.compile(scene, camera);
        matter.core.visible = false; ring.group.visible = false;
      } },
      { label: 'ui', weight: 1, run: () => {
        ui = createUI({ timeline, signal, reduced });
        sound = bindSound({ audio });
      } },
    ]);

    // ---- camera: percorso a chiavi, regia orizzontale e regia verticale -----------------------------------------
    const key = (p, pos, { sx = 0, sy = 0, fov = 36, roll = 0, hold = false, look = [0, 0, 0] } = {}, aspect = 1.7) => {
      // sx, sy: dove deve cadere il soggetto nello schermo (−1..1). Si sposta il bersaglio lungo destra/alto della camera.
      const P = new THREE.Vector3(...pos), L = new THREE.Vector3(...look);
      const f = L.clone().sub(P), dist = f.length(); f.normalize();
      const r = new THREE.Vector3().crossVectors(f, THREE.Object3D.DEFAULT_UP).normalize();
      const u = new THREE.Vector3().crossVectors(r, f);
      const th = Math.tan(THREE.MathUtils.degToRad(fov) / 2) * dist;
      const T = L.clone().addScaledVector(r, -sx * th * aspect).addScaledVector(u, -sy * th);
      return { p, pos, target: T.toArray(), fov, roll, hold };
    };
    // short: telefono in orizzontale. Tra le due barre resta poca altezza: la camera arretra del 24 % in ogni
    // battuta, e nel synth (lo strumento occupa mezza altezza) la materia arretra ancora e sale.
    const keysWide = (short = false) => {
      const d = (x, y, z) => (short ? [x * 1.24, y * 1.24, z * 1.24] : [x, y, z]);
      return [
        key(0, d(0, 0.12, 4.9), { sy: short ? 0.2 : 0.14 }),
        key(at('hero', 0.92), d(0.5, 0.22, 4.5), { sy: short ? 0.2 : 0.14 }),
        key(at('frequency', 0.3), d(2.5, 0.6, 3.7), { sx: -0.36, sy: 0.08, fov: 34 }),
        key(at('frequency', 0.75), d(3.0, 0.9, 3.2), { sx: -0.36, sy: 0.08, fov: 34 }),
        key(at('rhythm', 0.3), d(-2.4, 1.3, 4.9), { sx: short ? 0.42 : 0.34, sy: 0.08 }),
        key(at('rhythm', 0.78), d(-3.0, 1.7, 4.4), { sx: short ? 0.42 : 0.34, sy: 0.08 }),
        key(at('resonance', 0.24), d(-0.5, 4.9, 2.7), { sx: -0.27, sy: 0.02 }),
        key(at('resonance', 0.82), d(0.7, 5.2, 2.1), { sx: -0.27, sy: 0.02 }),
        key(at('distortion', 0.3), d(1.6, -0.5, 5.7), { sx: short ? 0.4 : 0.34, sy: 0.1, roll: 0.07 }),
        key(at('distortion', 0.8), d(0.9, -0.3, 5.3), { sx: short ? 0.4 : 0.34, sy: 0.1, roll: -0.04 }),
        key(at('synth', 0.16), [0, 0.3, short ? 12.4 : 7.8], { sx: short ? 0.42 : 0.36, sy: 0.4, hold: true }),
        key(at('synth', 0.9), [0, 0.3, short ? 12.4 : 7.8], { sx: short ? 0.42 : 0.36, sy: 0.4, hold: true }),
        key(at('silence', 0.2), [0.3, 0.1, 6.2], { sx: 0.3, sy: 0.1 }),
        key(at('silence', 0.5), [0, 0, 6.9], { sy: short ? 0.16 : 0.1, fov: 32 }),
        key(1, [0, 0, 7.6], { sy: short ? 0.24 : 0.12, fov: 30 }),
      ];
    };
    const keysTall = () => {
      const a = 0.48;
      return [
        key(0, [0, 0.1, 8.1], { sy: 0.4, fov: 38 }, a),
        key(at('hero', 0.92), [0.4, 0.2, 7.7], { sy: 0.4, fov: 38 }, a),
        key(at('frequency', 0.3), [2.7, 0.9, 6.7], { sy: 0.42, fov: 38 }, a),
        key(at('frequency', 0.75), [3.6, 1.1, 6.1], { sy: 0.42, fov: 38 }, a),
        key(at('rhythm', 0.3), [-3.0, 2.1, 9.3], { sy: 0.4, fov: 38 }, a),
        key(at('rhythm', 0.78), [-4.0, 2.6, 8.6], { sy: 0.4, fov: 38 }, a),
        key(at('resonance', 0.24), [-0.5, 8.6, 4.6], { sy: 0.36, fov: 42 }, a),
        key(at('resonance', 0.82), [0.6, 8.9, 4.0], { sy: 0.36, fov: 42 }, a),
        key(at('distortion', 0.3), [1.5, -0.5, 8.6], { sy: 0.42, fov: 38, roll: 0.05 }, a),
        key(at('distortion', 0.8), [0.8, -0.3, 8.1], { sy: 0.42, fov: 38, roll: -0.03 }, a),
        key(at('synth', 0.16), [0, 0.2, 10.8], { sy: 0.27, fov: 38, hold: true }, a),
        key(at('synth', 0.9), [0, 0.2, 10.8], { sy: 0.27, fov: 38, hold: true }, a),
        key(at('silence', 0.2), [0.2, 0.1, 7.2], { sy: 0.36, fov: 38 }, a),
        key(at('silence', 0.5), [0, 0, 7.6], { sy: 0.22, fov: 36 }, a),
        key(1, [0, 0, 7.6], { sy: 0.16, fov: 34 }, a),
      ];
    };
    const layoutOf = () => (window.innerWidth / window.innerHeight < 0.8 ? 'tall' : window.innerHeight < 520 ? 'short' : 'wide');
    const keysOf = (id) => (id === 'tall' ? keysTall() : keysWide(id === 'short'));
    let layout = layoutOf(), tall = layout === 'tall';
    const rig = new CameraRig(camera, keysOf(layout), { parallax: [0.2, 0.12], parallaxTarget: 0.2, baseAspect: tall ? 0.46 : 16 / 9, maxFov: 60 });
    // Il wordmark occupa il 74 % della larghezza; in verticale l'88 % (6 % di margine per lato; l'84 % sui tablet,
    // dove ai lati corre il telaio con le etichette) e, sugli schermi stretti, meno colonne e più larghe:
    // logo.js le calcola dalla larghezza in pixel che il logo avrà davvero.
    const logoFrac = () => (tall ? (window.innerWidth > 760 ? 0.84 : 0.88) : 0.74);
    let logoCols = null;
    stage.onResize((s) => {
      const id = layoutOf();
      if (id !== layout) { layout = id; tall = id === 'tall'; rig.baseAspect = tall ? 0.46 : 16 / 9; rig.setKeys(keysOf(id)); }
      // se la larghezza cambia abbastanza da volere un altro numero di colonne, il logo si ricostruisce al prossimo fotogramma
      if (logo && logoCols && logoCols(window.innerWidth * logoFrac()) !== logo.cols) { disposeTree(logo.mesh); logo = null; }
      grains.uniforms.uPx.value = s.ph / 900;
    });

    // ---- parametri continui per sezione (sfumati ai confini) -----------------------------------------------------
    const SHAPE = {
      hero:       { bass: 0.34, mid: 0.0,  high: 0.2,  halo: 0.9, ca: 0.5, film: 0.55 },
      frequency:  { bass: 0.04, mid: 0.0,  high: 0.07, halo: 0.3, ca: 0.35, film: 0.7 },
      rhythm:     { bass: 0.13, mid: 0.05, high: 0.14, halo: 0.55, ca: 0.5, film: 0.4 },
      resonance:  { bass: 0.0,  mid: 0.0,  high: 0.0,  halo: 0.0, ca: 0.25, film: 0.3 },
      distortion: { bass: 0.34, mid: 0.2,  high: 0.36, halo: 1.0, ca: 0.8, film: 0.5 },
      synth:      { bass: 0.2,  mid: 0.0,  high: 0.24, halo: 0.8, ca: 0.5, film: 0.6 },
      silence:    { bass: 0.22, mid: 0.0,  high: 0.2,  halo: 0.6, ca: 0.3, film: 0.6 },
    };
    const plateau = (table) => {
      const out = [];
      beats.forEach((b, i) => {
        out.push({ p: i === 0 ? 0 : at(b.id, 0.2), values: table[b.id] });
        out.push({ p: i === beats.length - 1 ? 1 : at(b.id, 0.8), values: table[b.id] });
      });
      return presetTrack(out);
    };
    const shapeAt = plateau(SHAPE), mixAt = plateau(MIX);
    const shape = {}, mix = {};
    const E = (x, a, b, c, d) => seg(x, a, b) * (1 - seg(x, c, d));

    // ---- stato esposto ai test -----------------------------------------------------------------------------------
    const st = { p: 0, mode: [0, 1, 0], modeU: 1, fig: 0, figMix: 0, hz: 110, frag: 0, plate: 0, collapse: 0, form: 0, quant: 0, sh: 0, facet: 0, synthOpen: false, fade: 0 };
    let readyAt = 0;
    const origDone = loader.done;
    loader.done = () => { readyAt = performance.now(); stage.setActive(true); return origDone(); };

    function loadSynth() {
      if (synth || synthLoading) return;
      synthLoading = true;
      import('./js/synth.js').then((m) => {
        synth = m.createSynth({ audio, clock, signal, sound, xy, root: document.querySelector('[data-synth]') });
        synthLoading = false;
      }).catch(() => { synthLoading = false; });
    }
    function loadLogo() {
      if (logo || logoLoading) return;
      logoLoading = true;
      import('./js/logo.js').then((m) => {
        logoCols = m.colsFor;
        return m.createLogo({ cols: m.colsFor(window.innerWidth * logoFrac()) });
      }).then((l) => { logo = l; scene.add(l.mesh); logoLoading = false; }).catch(() => { logoLoading = false; });
    }

    const readHz = (v) => (v >= 1000 ? `${(v / 1000).toFixed(2)} kHz` : `${Math.round(v)} Hz`);
    const U = matter.uniforms, G = grains.uniforms, PU = post.uniforms;
    const calm = stage.motion < 1 ? 0.35 : 1;

    // ---- ripiego a tempo di esecuzione ------------------------------------------------------------------------------
    // Il profilo ridotto si sceglie dal nome del renderer, ma un browser può nasconderlo e una GPU vera può non reggere
    // il profilo pieno. Se il frame resta lento il sito si alleggerisce da solo, una volta e senza tornare indietro:
    // prima toglie MSAA e un terzo delle particelle (subito se il frame supera gli 80 ms, altrimenti quando la
    // risoluzione dinamica è già al minimo e il frame resta sopra i 45 ms), poi porta la risoluzione minima a 0,45.
    // Con ?scale= o ?fixed la qualità è bloccata (scatti di regia) e il ripiego è spento; lo spegne anche ?lite=0.
    const guard = { level: soft ? 2 : 0, on: !soft && !query.has('scale') && !query.has('fixed') && query.get('lite') !== '0', last: 0, sum: 0, n: 0, slow: 0 };
    function watchFrames() {
      if (!guard.on || guard.level >= 2 || !readyAt) return;
      const now = performance.now(), d = now - guard.last;
      guard.last = now;
      if (d <= 0 || d > 1500) { guard.sum = 0; guard.n = 0; return; }   // primo frame, pausa o scheda nascosta: si riparte
      guard.sum += d; guard.n++;
      if (guard.sum < 1000) return;
      const avg = guard.sum / guard.n;
      guard.sum = 0; guard.n = 0;
      const atFloor = stage.size.scale <= FLOOR + 0.01;
      guard.slow = avg > 80 || (avg > 45 && atFloor) ? guard.slow + 1 : 0;
      if (guard.slow < 2) return;
      guard.slow = 0;
      if (guard.level === 0) {
        guard.level = 1;
        // il target si ricrea senza campioni multipli al prossimo frame; la texture resta la stessa per chi la legge
        if (post.target.samples > 0) { post.target.samples = 0; post.target.dispose(); }
        grains.points.geometry.setDrawRange(0, Math.round(grains.count * 0.7));
      } else if (atFloor) {
        guard.level = 2;
        stage.setScale(0.45);
      }
    }

    function update(p, t, dt, pointer) {
      const rdt = Math.min(0.1, dt);
      watchFrames();
      st.p = p;
      const l = {};
      for (const b of beats) l[b.id] = (p - b.start) / (b.end - b.start);

      // --- missaggio e segnale ---
      mixAt(p, mix);
      const silence = clamp01(l.silence);
      mix.master = 1 - seg(silence, 0.06, 0.44);
      shapeAt(p, shape);

      // --- Frequency: il puntatore in orizzontale sceglie il modo; da fermo il modo cambia da solo, lentamente ---
      const idle = clamp01((performance.now() - pointer.moved) / 1000 - 3.5);
      const auto = (0.5 + 0.5 * Math.sin(clock.now() * 0.13)) * (MODES.length - 1);
      const want = lerp((pointer.x * 0.5 + 0.5) * (MODES.length - 1), auto, pointer.moved ? idle : 1);
      st.modeU = damp(st.modeU, clamp01(want / (MODES.length - 1)) * (MODES.length - 1), 4, rdt);
      const ma = Math.min(MODES.length - 2, Math.floor(st.modeU)), mw = smooth((st.modeU - ma - 0.32) / 0.36);
      matter.setModes(ma, ma + 1, mw);
      st.mode = [ma, ma + 1, mw];
      const mHz = lerp(modeHz(MODES[ma][0]), modeHz(MODES[ma + 1][0]), mw);

      // --- Resonance: lo scroll alza la frequenza, la figura cambia ---
      const fu = clamp01((l.resonance - 0.3) / 0.52) * (FIGS.length - 1);
      const fi = Math.min(FIGS.length - 2, Math.floor(fu)), fw = smooth((fu - fi - 0.6) / 0.4);
      st.fig = fi; st.figMix = fw;
      const fHz = lerp(figHz(FIGS[fi]), figHz(FIGS[fi + 1]), fw);

      const inRes = l.resonance > -0.1 && l.resonance < 1.1;
      st.hz = inRes ? fHz : mHz;
      signal.tone[0] = inRes ? fHz * 0.5 : mHz;
      signal.tone[1] = inRes ? fHz * 0.25 : mHz * 1.5;
      signal.mix = mix;
      audio.setMix(mix, signal.tone);
      audio.tick();
      signal.update(rdt);
      const bands = signal.bands, beat = signal.beat;

      // --- transitori ---
      fx.frag = damp(fx.frag, 0, 5, rdt); fx.burst = damp(fx.burst, 0, 4.5, rdt); fx.glitch = damp(fx.glitch, 0, 6, rdt); fx.extrude = damp(fx.extrude, 0, 5, rdt); fx.hot = damp(fx.hot, 0, 3, rdt);

      // --- struttura (funzione di p) ---
      const sh = E(l.frequency, -0.06, 0.2, 0.8, 1.0);
      const rhythm = E(l.rhythm, 0.02, 0.24, 0.76, 0.95);
      const fragBeat = E(l.rhythm, 0.1, 0.3, 0.74, 0.92);
      const plate = E(l.resonance, 0.0, 0.2, 0.84, 1.0);
      const settle = E(l.resonance, 0.12, 0.3, 0.86, 0.97);
      const dist = E(l.distortion, 0.08, 0.3, 0.78, 0.98);
      // finale: la materia converge in un punto, il punto si stende in una linea piatta, un'onda la percorre
      const collapse = seg(l.silence, 0.12, 0.4);
      const line = seg(l.silence, 0.35, 0.47);
      const form = seg(l.silence, 0.44, 0.8, (x) => x);
      const inSynth = E(l.synth, 0.04, 0.16, 0.88, 1.0);
      const heroFill = 1 - seg(l.hero, 0.72, 1.0);

      // la superficie XY del sintetizzatore guida la deformazione: X struttura, Y ampiezza
      const sx = lerp(0, xy.x, inSynth), sy = lerp(0.45, xy.y, inSynth);
      const struct = inSynth * smooth((sx - 0.3) / 0.6);
      const facet = Math.max(rhythm, struct);
      const kick = beat.kick * mix.kick;
      let frag = fragBeat * Math.pow(Math.min(1, kick), 0.8) * 0.9 * calm
        + heroFill * beat.fill * mix.kick * 0.95 * calm
        + fx.frag * 0.8 * (calm < 1 ? 0.5 : 1)
        + Math.sin(Math.min(1, collapse * 2.2) * Math.PI) * 0.5;
      frag *= 1 - plate;
      const extrude = (rhythm * (0.05 + 0.3 * bands.mid) + struct * (0.05 + 0.25 * bands.mid) + fx.extrude * 0.22) * (1 - plate);

      U.uTime.value = t;
      U.uBands.value.set(bands.bass, bands.mid, bands.high);
      const ampY = lerp(1, 0.35 + 1.5 * sy, inSynth);
      U.uAmp.value.set(shape.bass * ampY, shape.mid, shape.high * lerp(1, 0.4 + 1.3 * sy, inSynth) + fx.burst * 0.3);
      U.uSH.value = sh;
      U.uShOsc.value = Math.sin(clock.now() * Math.PI * 2 * 0.75) * (0.17 + 0.1 * bands.mid);
      U.uFacet.value = facet;
      U.uExtrude.value = extrude;
      U.uFrag.value = frag;
      U.uPlate.value = plate;
      U.uCollapse.value = collapse;
      U.uChladni.value.set(FIGS[fi][0], FIGS[fi][1], FIGS[fi + 1][0], FIGS[fi + 1][1]);
      U.uChMix.value = fw;
      // la lastra vibra più forte mentre cambia figura
      const shake = Math.sin(fw * Math.PI);
      U.uVib.value = plate * (0.012 + 0.014 * bands.level + 0.02 * shake) * Math.sin(clock.now() * 31);
      U.uPlateGlow.value = 0.45 + 0.9 * bands.level + 1.3 * shake;
      const crush = dist * (0.3 + 0.7 * Math.min(1, kick * 1.1)) + fx.glitch * 0.7;
      U.uQuant.value = Math.min(1, crush) * (1 - plate);
      U.uSlice.value = (dist * (0.05 + 0.3 * bands.high) + fx.glitch * 0.4) * calm;
      U.uSliceSeed.value = Math.floor(beat.stepF * (calm < 1 ? 0.25 : 1)) + 0.5;
      U.uFlat.value = Math.min(1, crush * 1.4);
      U.uFilm.value = shape.film;
      U.uHot.value = fx.hot * 0.35;
      // materia chiusa: le facce posteriori non servono e si scartano prima del raster; aperta: si vede l'interno
      const open = frag > 0.002 || facet > 0.002 || collapse > 0.002 || extrude > 0.002 || U.uSlice.value > 0.02 || U.uQuant.value > 0.02;
      U.uClosed.value = open ? 0 : 1;
      matter.mesh.material.side = open ? THREE.DoubleSide : THREE.FrontSide;
      const glow = clamp01(frag * 2.5 + extrude * 5 + facet * 0.4 + collapse * 2);
      // a convergenza finita resta un punto di luce, che poi si scioglie nella linea
      const point = seg(collapse, 0.7, 1) * (1 - line);
      matter.core.visible = glow > 0.01 && plate < 0.5 && (collapse < 0.999 || point > 0.01);
      matter.core.material.uniforms.uGlow.value = glow * lerp(1, 2.4, point);
      matter.core.scale.setScalar(Math.max((0.92 + 0.12 * bands.bass) * (1 - collapse) * (1 - plate), 0.045 * point));
      matter.mesh.visible = collapse < 0.995;

      // dissolvenza d'ingresso: la sfera prende luce mentre la linea del loader svanisce
      st.fade = readyAt ? smooth((performance.now() - readyAt) / 1500) : 0;
      U.uFade.value = st.fade;

      // --- particelle ---
      G.uHalo.value = shape.halo;
      G.uGrain.value = plate;
      G.uSettle.value = settle;
      G.uShake.value = shake * settle + (1 - settle) * plate * 0.5;
      G.uBurst.value = fx.burst;
      grains.points.visible = collapse < 0.995;

      // --- anello dei sedici passi ---
      const ringOn = Math.max(E(l.rhythm, 0.04, 0.2, 0.8, 0.95), inSynth);
      ring.group.visible = ringOn > 0.01;
      if (ring.group.visible) {
        ring.uniforms.uOn.value = ringOn;
        const lv = ring.levels, cur = beat.step, frac = beat.stepF - Math.floor(beat.stepF);
        const bar0 = Math.floor(beat.stepF / 16) * 16;
        const loopOn = inSynth > 0.5 && synth && audio.loop.events.length > 0;
        for (let i = 0; i < 16; i++) {
          let v;
          if (loopOn) v = synth.stepLevel(((bar0 + i) % 64 + 64) % 64) * 0.4;
          else { const e = eventsAt(bar0 + i); v = (e.kick * mix.kick * 0.3 + e.clap * mix.clap * 0.22 + e.hat * mix.hat * 0.07); }
          if (i === cur) v = Math.max(v, 0.25) + (0.4 + v * 1.4) * Math.exp(-frac * 2.4);
          lv[i] = v;
        }
      }

      // --- logo del finale ---
      if (!logo && !logoLoading && p > at('synth', 0.3)) loadLogo();
      if (logo && p < at('distortion', 0)) { disposeTree(logo.mesh); logo = null; }
      if (logo) {
        logo.mesh.visible = line > 0.001;
        if (logo.mesh.visible) {
          logo.uniforms.uForm.value = form;
          logo.uniforms.uLine.value = line;
          logo.fit(camera, camera.position.length(), logoFrac());
          logo.mesh.position.y = 0;
        }
      }
      st.form = form;

      // --- sintetizzatore ---
      if (!synth && p > at('distortion', 0.15)) loadSynth();
      st.synthOpen = l.synth > 0.07 && l.synth < 0.94;
      if (synth) synth.setOpen(st.synthOpen, t);

      // --- camera ---
      rig.update(p, dt, pointer);

      // --- post ---
      PU.uCA.value = shape.ca * (0.2 + 1.7 * bands.high) + fx.glitch * 1.2;
      PU.uTear.value = calm < 1 ? 0 : Math.min(1, dist * Math.min(1, beat.clap * mix.clap * 1.3 + kick * 0.25) + fx.glitch * 0.9);
      PU.uSplit.value = (dist * (0.25 + 0.7 * bands.bass) + fx.glitch * 0.8) * (calm < 1 ? 0.4 : 1);
      PU.uCrush.value = dist * 0.42;
      PU.uSeed.value = Math.floor(beat.stepF * 2) * 0.618 + 1;
      PU.uFlash.value = 0;
      post.bloom.strength = lerp(0.85, 0.7, dist);

      // --- letture ---
      st.frag = frag; st.plate = plate; st.collapse = collapse; st.quant = U.uQuant.value; st.sh = sh; st.facet = facet;
      {
        const R = ui.reads;
        if (sh > 0.02) ui.setText(R.frequency, `modo l ${MODES[mw > 0.5 ? ma + 1 : ma][0]} · m ${MODES[mw > 0.5 ? ma + 1 : ma][1]} — ${readHz(mHz)}`);
        if (rhythm > 0.02) ui.setText(R.rhythm, `120 BPM — passo ${String(beat.step + 1).padStart(2, '0')}/16`);
        if (plate > 0.02) { const f = FIGS[fw > 0.5 ? fi + 1 : fi]; ui.setText(R.resonance, `figura n ${f[0]} · m ${f[1]} — ${readHz(fHz)}`); }
        if (dist > 0.02) ui.setText(R.distortion, `drive ${String(Math.round(mix.drive * 100)).padStart(3, '0')} % — ${mix.drive > 0.6 ? 'clip' : 'pulito'}`);
        if (l.silence > -0.05) {
          const db = 20 * Math.log10(Math.max(1e-4, mix.master));
          ui.setText(R.silence, mix.master < 0.003 ? 'livello −∞ dB' : `livello ${db > -0.05 ? '' : '−'}${Math.abs(db).toFixed(1)} dB`);
        }
      }
      ui.update({ hz: l.silence > 0.4 ? '0 Hz' : readHz(st.hz), end: l.silence > 0.86 });
    }

    // ---- API di prova ------------------------------------------------------------------------------------------------
    window.__exp.debug = {
      get audio() { return { state: audio.state(), on: audio.on, voices: audio.voices, held: audio.heldCount(), notes: audio.notes, wave: audio.wave, cutoff: audio.cutoff, intensity: audio.intensity }; },
      get signal() { const b = signal.bands; return { source: signal.source, bass: b.bass, mid: b.mid, high: b.high, level: b.level, step: signal.beat.step, time: signal.beat.time }; },
      get matter() { return { impulses: matter.impulses, energy: matter.impulseEnergy(stage.time), last: matter.lastImpulse, tris: matter.tris, verts: matter.verts, frag: st.frag, plate: st.plate, sh: st.sh, facet: st.facet, quant: st.quant, collapse: st.collapse, fade: st.fade }; },
      get scene() { return { p: st.p, mode: st.mode, hz: st.hz, fig: st.fig, figMix: st.figMix, form: st.form, grains: grains.count, logo: !!logo, fx: { ...fx }, xy: { ...xy }, tier: quality.tier, soft, lite: guard.level, msaa: post.target.samples }; },
      get synth() { return synth ? synth.debug() : { ready: false, open: false }; },
      get loop() { const lp = audio.loop; return { events: lp.events.length, rec: lp.rec, playing: lp.playing, list: lp.events.map((e) => ({ step: e.step, kind: e.kind, midi: e.midi, pad: e.pad, len: e.len })) }; },
      audioApi: audio,
    };

    return {
      update,
      restore() {
        // nessuno stato vive solo sulla GPU: le particelle sono funzione pura dei parametri. Basta ridisegnare.
        stage.invalidate();
      },
    };
  },
});
