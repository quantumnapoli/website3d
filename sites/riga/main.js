// Riga: un bassotto fatto delle righe di un quaderno.
// La scena non ha mesh: due passaggi a schermo intero (vedi shaders.js). Lo scroll guida posa, lunghezza,
// inquadratura e disordine; il puntatore guida lo sguardo del cane e solleva il foglio.
import { createExperience, seg, lerp, isMobile, reducedMotion } from './_shared/engine/immersive/index.js';
import { VERT, RELIEF, SHEET } from './shaders.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const outBack = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;

createExperience({
  stage: { clearColor: 0xfbfcfa },
  damping: 9,
  demoDuration: 38,
  async build({ THREE, stage, timeline }) {
    const { renderer, scene } = stage;
    // il motore usa una resa filmica: qui i colori devono restare quelli dell'inchiostro
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

    const raw = (hex) => { const n = parseInt(hex.slice(1), 16); return new THREE.Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quad = new THREE.PlaneGeometry(2, 2);

    // --- testo in rilievo ---
    const TW = 1024, TH = 768;
    const tc = Object.assign(document.createElement('canvas'), { width: TW, height: TH });
    const tx = tc.getContext('2d');
    const textTex = new THREE.CanvasTexture(tc);
    await document.fonts.load('400 120px "Playwrite IT Moderna"').catch(() => {});
    // sul telefono la riga va a capo a metà, così le lettere restano grandi
    function splitText(s) {
      if (window.innerWidth >= window.innerHeight || !s.includes(' ')) return [s];
      const cuts = [...s].map((c, i) => (c === ' ' ? i : -1)).filter((i) => i > 0);
      const at = cuts.reduce((best, i) => (Math.abs(i - s.length / 2) < Math.abs(best - s.length / 2) ? i : best), cuts[0]);
      return [s.slice(0, at), s.slice(at + 1)];
    }
    function drawText(str) {
      const rows = splitText((str || '').trim());
      tx.fillStyle = '#000'; tx.fillRect(0, 0, TW, TH);
      let size = rows.length > 1 ? 318 : 260;
      tx.textAlign = 'center'; tx.textBaseline = 'middle';
      do { size -= 6; tx.font = `400 ${size}px "Playwrite IT Moderna", cursive`; } while (Math.max(...rows.map((r) => tx.measureText(r).width)) > TW * .93 && size > 30);
      tx.fillStyle = '#fff'; tx.strokeStyle = '#fff'; tx.lineJoin = 'round'; tx.lineWidth = size * .045;
      rows.forEach((r, i) => {
        const y = TH / 2 + (i - (rows.length - 1) / 2) * size * 1.18 - size * .04;
        tx.strokeText(r, TW / 2, y); tx.fillText(r, TW / 2, y);
      });
      textTex.needsUpdate = true;
    }
    const input = document.querySelector('#riga-testo');
    drawText(input.value);
    input.addEventListener('input', () => { drawText(input.value); ripple(0, 0); });
    input.form.addEventListener('submit', (e) => { e.preventDefault(); input.blur(); });

    // --- passaggio 1: rilievo ---
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
    const view = new THREE.Vector4(0, 0, 1.5, 1.6);
    const R = {
      uView: { value: view }, uT: { value: 0 }, uA: { value: 0 }, uB: { value: 1 }, uMix: { value: 0 }, uRise: { value: 0 }, uYaw: { value: 0 }, uPitch: { value: 0 },
      uPos: { value: new THREE.Vector4(0, 0, 1, 0) }, uLen: { value: .5 }, uLie: { value: 1 }, uBlink: { value: 1 }, uWag: { value: 0 }, uEar: { value: 0 }, uBreath: { value: 0 },
      uLook: { value: new THREE.Vector2() }, uClock: { value: new THREE.Vector3() },
      uText: { value: textTex }, uTextOn: { value: 0 }, uTextBox: { value: new THREE.Vector4(0, 0, 4, 1) },
    };
    const reliefScene = new THREE.Scene();
    reliefScene.add(new THREE.Mesh(quad, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: RELIEF, uniforms: R, depthTest: false, depthWrite: false, blending: THREE.NoBlending })));

    // --- passaggio 2: foglio ---
    const S = {
      uH: { value: rt.texture }, uView: { value: view }, uRes: { value: new THREE.Vector2(1, 1) }, uT: { value: 0 },
      uGap: { value: .042 }, uReach: { value: 8 }, uAmp: { value: .34 }, uSwell: { value: .006 }, uSteam: { value: 0 },
      uNoise: { value: new THREE.Vector2() }, uInk: { value: new THREE.Vector2() }, uMargin: { value: .08 }, uMarginOn: { value: 1 },
      uPoke: { value: new THREE.Vector3(0, 0, 0) }, uRip: { value: new THREE.Vector4(0, 0, 9, 0) },
      cPaper: { value: raw('#fbfcfa') }, cInk: { value: raw('#2340f5') }, cRed: { value: raw('#ff3b30') },
    };
    const sheet = new THREE.Mesh(quad, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: SHEET, uniforms: S, depthTest: false, depthWrite: false }));
    sheet.frustumCulled = false;
    scene.add(sheet);

    const size = new THREE.Vector2();
    function fit() {
      renderer.getDrawingBufferSize(size);
      S.uRes.value.copy(size);
      const h = Math.round(Math.min(isMobile ? 420 : 560, size.y * .7));
      const w = Math.round(h * window.innerWidth / window.innerHeight);
      if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
    }
    fit();
    stage.onResize(() => { fit(); drawText(input.value); });

    // --- settimana: le etichette seguono il dorso del cane ---
    const week = [...document.querySelectorAll('.week li')];
    const LMAX = 4.3;
    let calm; // il tocco richiama lo sguardo per un paio di secondi

    // --- puntatore ---
    const toWorld = (nx, ny) => [view.x + nx * view.w * view.z, view.y + ny * view.z];
    let poke = 0, pokeT = 0;
    function ripple(nx, ny) { const [x, y] = toWorld(nx, ny); S.uRip.value.set(x, y, 0, 0); }
    window.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') pokeT = 1; }, { passive: true });
    document.addEventListener('pointerleave', () => { pokeT = 0; });
    let down = null;
    window.addEventListener('pointerdown', (e) => {
      down = [e.clientX, e.clientY];
      if (e.pointerType !== 'mouse') { pokeT = 1; clearTimeout(calm); calm = setTimeout(() => { pokeT = 0; }, 2600); }
    }, { passive: true });
    window.addEventListener('pointerup', (e) => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 10 || e.target.closest('a,button,input,form')) return;
      ripple(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
      bark = 1;
    });

    let bark = 0, blinkAt = 2.5, blink = 0;
    const look = { z: 0, y: 0 };
    const L = (id) => timeline.local(id);

    function update(p, t, dt, pointer) {
      fit();
      const aspect = window.innerWidth / window.innerHeight;
      const tall = aspect < 1;
      const time = reducedMotion ? 0 : t;
      const cop = L('copertina'), sv = L('sveglia'), se = L('settimana'), ru = L('rumore'), fo = L('forme'), sc = L('scrivi'), no = L('notte');

      // posa del cane
      const wake = seg(sv, .02, .34);
      const sleepAgain = seg(no, .30, .52);
      const lie = no > 0 ? sleepAgain : 1 - outBack(seg(sv, .04, .34, (x) => x));
      const stretch = seg(se, .10, .30) * (1 - seg(se, .84, .97));
      const len = lerp(.55, LMAX, stretch);
      R.uLen.value = len;
      R.uLie.value = clamp(lie, -.08, 1);

      // forma attiva: 0 cane, 1 busta, 2 sveglia, 3 tazza. Tra una e l'altra il rilievo si abbassa e risale
      let a = 0, b = 0, m = 0, rise = 1;
      if (fo > 0 && sc <= 0) {
        a = fo < .36 ? 1 : fo < .69 ? 1 : 2; b = fo < .36 ? 1 : fo < .69 ? 2 : 3;
        if (fo < .30) { a = 1; b = 1; }
        m = fo < .5 ? seg(fo, .31, .40) : seg(fo, .64, .73);
        rise = seg(fo, .0, .08) * (1 - .55 * Math.sin(Math.PI * clamp(m, 0, 1))) * (1 - seg(fo, .95, 1));
        if (fo >= .5) { a = 2; b = 3; } else if (fo >= .30) { a = 1; b = 2; }
      }
      rise *= lerp(.55, 1, Math.max(wake, 0));
      if (fo <= 0) rise *= 1 - seg(ru, .04, .20);
      if (sc > 0 && no <= .28) rise = 0;
      if (no > .28) rise = seg(no, .28, .48);
      R.uA.value = a; R.uB.value = b; R.uMix.value = a === b ? 0 : m; R.uRise.value = rise;

      // inquadratura: centro e semialtezza del mondo visibile
      let cx = 0, cy = 0, hh = tall ? 2.15 : 1.5, px = 0, py = -.1, ps = 1;
      if (fo > 0 && sc <= 0) {
        cx = tall ? 0 : -.95; cy = tall ? -.35 : 0; hh = tall ? 2.35 : 1.35; py = 0; ps = tall ? .9 : 1;
        cx += Math.sin(fo * 6) * .05;
      } else if (sc > 0 && no <= .28) {
        hh = tall ? 2.4 : 1.35; cy = tall ? 0 : -.15;
      } else if (no > .28) {
        cx = tall ? .12 : -.62; cy = tall ? .9 : .56; hh = tall ? Math.max(2.5, 1.62 / aspect) : 1.56; py = 0;
      } else {
        const open = seg(cop, 0, 1);
        // copertina: il cane dorme in basso a destra; poi la camera lo raggiunge
        const sx = tall ? lerp(.12, .1, wake) : lerp(-.86, -.35, wake), sy = tall ? 1.15 : lerp(.74, .22, wake), sh = tall ? Math.max(2.4, 1.6 / aspect) : lerp(1.66, 1.28, wake);
        cx = sx + open * .06; cy = lerp(sy, tall ? .5 : .22, wake); hh = sh;
        // settimana: carrello dalla coda alla testa
        const go = seg(se, .06, .20), pan = seg(se, .22, .86, (x) => x);
        const zoom = tall ? 1.55 : 1.02;
        const tail = -LMAX - .05, head = LMAX + (tall ? .25 : -.35);
        cx = lerp(cx, lerp(tail, head, pan), go * (1 - seg(se, .88, 1)));
        cy = lerp(cy, tall ? .22 : .16, go); hh = lerp(hh, zoom, go);
        hh = lerp(hh, tall ? 2.3 : 1.35, seg(se, .88, 1));
        cx = lerp(cx, tall ? .05 : -.1, seg(se, .88, 1));
        if (ru > 0) hh = lerp(hh, tall ? 2.0 : 1.4, seg(ru, 0, .3));
      }
      view.set(cx + pointer.sx * .03, cy + pointer.sy * .02, hh, aspect);
      R.uPos.value.set(px, py, ps, 0);
      R.uYaw.value = (a === 0 ? -.10 : -.30) + pointer.sx * (a === 0 ? .10 : .34);

      R.uPitch.value = a === 0 ? 0 : a === 2 && b === 3 ? .46 * m : 0;

      // sguardo: la testa cerca il puntatore; da sola, si guarda intorno
      const [wx, wy] = toWorld(pointer.sx, pointer.sy);
      const hx = px + len + .55, hy = py + .55;
      const follow = pokeT * (1 - R.uLie.value);
      const tz = clamp(Math.atan2(wy - hy, Math.abs(wx - hx) + .9), -.45, .62);
      look.z += (lerp(Math.sin(time * .7) * .09 * (1 - lie), tz, follow) - look.z) * Math.min(1, dt * 5);
      look.y += (lerp(Math.sin(time * .43) * .22 * (1 - lie), clamp((hx - wx) * .35, -.25, .7), follow) - look.y) * Math.min(1, dt * 5);
      bark = Math.max(0, bark - dt * 2.4);
      R.uLook.value.set(look.z + Math.sin(bark * 9) * bark * .22, look.y);
      R.uEar.value = Math.sin(time * 1.3) * .05 + clamp(timeline.velocity * 6, -.6, .6) - look.z * .5 + bark * .4;
      R.uWag.value = Math.sin(time * lerp(9, 17, bark)) * (1 - clamp(lie, 0, 1)) * (.35 + follow * .5 + bark);
      R.uBreath.value = Math.sin(time * 1.5) * lerp(.4, 1, clamp(lie, 0, 1));
      if (t > blinkAt) { blink = 1; blinkAt = t + 1.8 + Math.random() * 3.4; }
      blink = Math.max(0, blink - dt * 7);
      R.uBlink.value = Math.max(Math.sin(blink * Math.PI), clamp(lie * 1.3, 0, 1));

      const now = new Date();
      const s = now.getSeconds() + now.getMilliseconds() / 1000, mi = now.getMinutes() + s / 60, h = (now.getHours() % 12) + mi / 60;
      R.uClock.value.set(h / 12 * Math.PI * 2, mi / 60 * Math.PI * 2, s / 60 * Math.PI * 2);

      // disordine e margine rosso: il margine attraversa il foglio e lascia ordine (o notte) dietro di sé
      let mg = tall ? .06 : .07, nl = 0, nr = 0, il = 0, ir = 0, on = 1;
      if (ru > 0 && fo <= 0) {
        const mess = seg(ru, .06, .30) * (tall ? .7 : .62);
        nl = nr = mess;
        const sweep = seg(ru, .52, .82);
        if (sweep > 0) { nl = 0; mg = lerp(mg, 1.03, sweep); }
        if (ru > .84) { nr = 0; nl = 0; mg = tall ? .06 : .07; on = seg(ru, .88, 1); }
      }
      if (no > 0) {
        const sweep = seg(no, .04, .27);
        mg = lerp(mg, 1.03, sweep); il = 1;
        if (no >= .28) { ir = 1; mg = tall ? .06 : .07; on = seg(no, .30, .5); }
      }
      S.uNoise.value.set(nl, nr); S.uInk.value.set(il, ir); S.uMargin.value = mg; S.uMarginOn.value = on;
      document.body.classList.toggle('is-night', ir > .5);

      S.uSteam.value = seg(fo, .72, .80) * (1 - seg(fo, .94, 1)) * (sc > 0 ? 0 : 1);
      S.uSwell.value = lerp(.010, .004, wake);
      S.uAmp.value = lerp(.46, .40, seg(se, 0, .2));
      // nella scena della scrittura le righe si stringono, così il testo ha più dettaglio
      S.uGap.value = (tall ? lerp(.058, .047, seg(se, .06, .2)) : .042) * lerp(1, tall ? .62 : .60, seg(sc, 0, .16) * (1 - seg(no, .0, .28)));
      // quante righe più in basso possono arrivare fin qui: serve a non fare giri inutili nello shader
      S.uReach.value = Math.ceil((rise > 0 ? S.uAmp.value * 1.0 : 0) / S.uGap.value + Math.max(nl, nr) * .85 / S.uGap.value + 2);
      R.uTextOn.value = seg(sc, .04, .22) * (1 - seg(sc, .90, 1)) * (no > .1 ? 0 : 1);
      const tw = tall ? 2 * hh * aspect * 1.02 : 4.4;
      R.uTextBox.value.set(cx + (tall ? 0 : .05), cy + (tall ? .62 : .24), tw, tw * .75);

      poke += (pokeT - poke) * Math.min(1, dt * 4);
      S.uPoke.value.set(wx, wy, poke * (reducedMotion ? 0 : 1) * (sc > 0 && no <= 0 ? .4 : 1));
      S.uRip.value.z += dt;
      R.uT.value = time; S.uT.value = time;

      // etichette dei giorni
      const labels = seg(se, .20, .26) * (1 - seg(se, .84, .88));
      week.forEach((el, i) => {
        const x = lerp(-LMAX + .35, LMAX - .75, i / 6);
        const sxp = ((x - view.x) / (view.z * aspect) + 1) / 2;
        const yy = ((py + (tall ? 1.02 : .80) + .06 * Math.sin(i * 2.1) - view.y) / view.z + 1) / 2;
        const v = labels > .01 && sxp > -.25 && sxp < 1.25;
        el.style.visibility = v ? 'visible' : 'hidden';
        if (!v) return;
        el.style.opacity = labels;
        el.style.transform = `translate3d(${(sxp * innerWidth).toFixed(1)}px, ${((1 - yy) * innerHeight).toFixed(1)}px, 0) rotate(${(Math.sin(i * 4.3) * 3).toFixed(1)}deg)`;
      });

      renderer.setRenderTarget(rt);
      renderer.render(reliefScene, cam);
      renderer.setRenderTarget(null);
    }
    return { update };
  },
});
