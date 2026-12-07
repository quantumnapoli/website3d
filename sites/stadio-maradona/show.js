// Spettacolo: coreografia a cartoncini in curva, torce dei telefoni e fumogeni, tiro in porta con portiere,
// atmosfera sonora generata in tempo reale (nessun file audio, nessun coro registrato).
import * as THREE from 'three';

/* ================================================================ coreografia in curva */
// Ogni posto della curva alza un cartoncino; il colore viene dal pixel corrispondente di un disegno su canvas.
// La scritta la decide chi guarda: si compone dal basso verso l'alto, a onde.
export function createChoreo(model, sectorId = 'cb') {
  const idx = [];
  for (const b of model.blocks) if (b.sector.id === sectorId) for (let i = 0; i < b.count; i++) idx.push(b.firstSeat + i);
  const n = idx.length;
  let z0 = Infinity, z1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const i of idx) { const z = model.pos[i * 3 + 2], y = model.pos[i * 3 + 1]; z0 = Math.min(z0, z); z1 = Math.max(z1, z); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  // cartoncino 0,62 × 0,46 m sopra la testa, rivolto al campo (il posto guarda verso -z locale)
  const geo = new THREE.PlaneGeometry(0.62, 0.46);
  geo.rotateY(Math.PI);
  const delay = new Float32Array(n);
  const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false });
  const uniforms = { uT: { value: -10 }, uOn: { value: 0 } };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = 'attribute float aDelay; uniform float uT; uniform float uOn; varying float vK;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  // apertura del cartoncino: ruota attorno all'asse orizzontale e si apre a onda
  float k = clamp((uT - aDelay) * 2.2, 0.0, 1.0) * uOn;
  float a = (1.0 - k) * 1.57;
  transformed = vec3(transformed.x * k, transformed.y * cos(a), transformed.y * sin(a));
  transformed.y += sin(uT * 3.0 + aDelay * 9.0) * 0.03 * k;
  vK = k;`);
    sh.fragmentShader = 'varying float vK;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n if (vK < 0.02) discard;');
  };
  const mesh = new THREE.InstancedMesh(geo, mat, n);
  mesh.frustumCulled = false;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
  idx.forEach((i, k) => {
    p.set(model.pos[i * 3], model.pos[i * 3 + 1] + 1.95, model.pos[i * 3 + 2]);
    q.setFromAxisAngle(up, model.yaw[i]);
    m.compose(p, q, one); mesh.setMatrixAt(k, m);
    mesh.setColorAt(k, new THREE.Color('#37b6ea'));
    // dal basso verso l'alto, con un leggero sfalsamento laterale
    const yy = (model.pos[i * 3 + 1] - y0) / (y1 - y0 || 1), zz = (model.pos[i * 3 + 2] - z0) / (z1 - z0 || 1);
    delay[k] = yy * 2.2 + Math.abs(zz - 0.5) * 0.8 + Math.random() * 0.15;
  });
  geo.setAttribute('aDelay', new THREE.InstancedBufferAttribute(delay, 1));
  mesh.visible = false;

  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 160;
  const g = cv.getContext('2d', { willReadFrequently: true });
  const col = new THREE.Color();
  function paint(text) {
    const t = (text || 'NAPOLI').toUpperCase().slice(0, 18);
    // fondo azzurro, fasce bianche e blu in alto e in basso, scritta bianca
    g.fillStyle = '#1b8fd2'; g.fillRect(0, 0, 512, 160);
    g.fillStyle = '#f4f7fb'; g.fillRect(0, 0, 512, 14); g.fillRect(0, 146, 512, 14);
    g.fillStyle = '#0d3f86'; g.fillRect(0, 14, 512, 8); g.fillRect(0, 138, 512, 8);
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    let size = 120;
    // BE NAPOLI è stretto e alto: la scritta deve stare sia in larghezza sia tra le due fasce
    let m;
    do { g.font = `400 ${size}px beNapoli, sans-serif`; m = g.measureText(t); size -= 4; }
    while ((m.width > 470 || m.actualBoundingBoxAscent + m.actualBoundingBoxDescent > 100) && size > 24);
    g.textBaseline = 'alphabetic';
    g.fillText(t, 256, 80 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    const data = g.getImageData(0, 0, 512, 160).data;
    idx.forEach((i, k) => {
      // da campo si legge con z crescente da sinistra a destra; in alto le file più alte
      const zz = (model.pos[i * 3 + 2] - z0) / (z1 - z0 || 1);
      const yy = 1 - (model.pos[i * 3 + 1] - y0) / (y1 - y0 || 1);
      const px = Math.min(511, Math.max(0, Math.round(zz * 511))), py = Math.min(159, Math.max(0, Math.round(yy * 159)));
      const o = (py * 512 + px) * 4;
      col.setRGB(data[o] / 255, data[o + 1] / 255, data[o + 2] / 255, THREE.SRGBColorSpace);
      mesh.setColorAt(k, col);
    });
    mesh.instanceColor.needsUpdate = true;
  }
  let t0 = 0, on = false;
  function show(text, now) { paint(text); mesh.visible = true; on = true; uniforms.uOn.value = 1; t0 = now; }
  function hide() { on = false; mesh.visible = false; uniforms.uOn.value = 0; }
  function update(now) { if (on) uniforms.uT.value = now - t0; }
  // punto di vista: dalla curva opposta, in alto, guardando la curva della coreografia
  const sx = Math.sign(model.pos[idx[0] * 3]) || 1;
  const view = { eye: new THREE.Vector3(-sx * 40, 22, 0), look: new THREE.Vector3(sx * 105, 16, 0) };
  return { mesh, show, hide, update, view, get on() { return on; }, count: n };
}

/* ================================================================ torce dei telefoni e fumogeni */
export function createLights(model, dot, { hiQ = true } = {}) {
  const r = (() => { let s = 99; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); })();
  const pick = hiQ ? 0.3 : 0.12;
  const p = [], ph = [];
  for (let i = 0; i < model.total; i++) {
    if (r() > pick) continue;
    p.push(model.pos[i * 3] + (r() - 0.5) * 0.4, model.pos[i * 3 + 1] + 1.9 + r() * 0.4, model.pos[i * 3 + 2] + (r() - 0.5) * 0.4);
    ph.push(r());
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('aPh', new THREE.Float32BufferAttribute(ph, 1));
  const u = { uT: { value: 0 }, uK: { value: 0 }, uMap: { value: dot }, uScale: { value: 300 } };
  const torch = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float aPh; uniform float uT; uniform float uK; uniform float uScale; varying float vA;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        // le torce si accendono a onda e oscillano piano
        float on = smoothstep(0.0, 1.0, uK * 1.6 - aPh * 0.6);
        vA = on * (0.7 + 0.3 * sin(uT * 2.0 + aPh * 40.0));
        gl_PointSize = clamp(uScale * 0.55 / -mv.z, 1.5, 14.0) * on;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform sampler2D uMap; varying float vA;
      void main(){ vec4 t = texture2D(uMap, gl_PointCoord); gl_FragColor = vec4(vec3(1.0, 0.97, 0.9) * t.a * vA * 1.6, 1.0); }`,
  }));
  torch.frustumCulled = false;

  // fumogeni azzurri e bianchi nelle due curve: particelle che salgono e si allargano, in ciclo
  const smokeN = hiQ ? 900 : 260;
  const sp = [], sd = [];
  const curves = model.blocks.filter((b) => b.sector.id === 'ca' || b.sector.id === 'cb');
  for (let i = 0; i < smokeN; i++) {
    const b = curves[Math.floor(r() * curves.length)];
    const row = b.rows[Math.floor(r() * b.rows.length)];
    const s = row.first + Math.floor(r() * row.count);
    sp.push(model.pos[s * 3], model.pos[s * 3 + 1] + 1.5, model.pos[s * 3 + 2]);
    sd.push(r(), r() < 0.7 ? 0 : 1);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  sg.setAttribute('aD', new THREE.Float32BufferAttribute(sd, 2));
  const su = { uT: { value: 0 }, uK: { value: 0 }, uMap: { value: dot }, uScale: { value: 300 } };
  const smoke = new THREE.Points(sg, new THREE.ShaderMaterial({
    uniforms: su, transparent: true, depthWrite: false,
    vertexShader: `attribute vec2 aD; uniform float uT; uniform float uK; uniform float uScale; varying float vA; varying float vW;
      void main(){
        float life = fract(uT * 0.09 + aD.x);
        vec3 p = position + vec3(sin(aD.x * 50.0 + uT * 0.3) * 4.0 * life, life * 26.0, cos(aD.x * 31.0 + uT * 0.2) * 4.0 * life);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vA = uK * smoothstep(0.0, 0.12, life) * (1.0 - life) * 0.55;
        vW = aD.y;
        gl_PointSize = clamp(uScale * (3.0 + life * 14.0) / -mv.z, 2.0, 220.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform sampler2D uMap; varying float vA; varying float vW;
      void main(){ vec4 t = texture2D(uMap, gl_PointCoord); vec3 c = mix(vec3(0.33, 0.72, 0.95), vec3(0.95, 0.97, 1.0), vW);
        gl_FragColor = vec4(c, t.a * vA); }`,
  }));
  smoke.frustumCulled = false;
  const state = { torch: 0, smoke: 0 };
  function update(t, renderer, night) {
    const h = renderer.domElement.height;
    u.uScale.value = su.uScale.value = h * 0.9;
    u.uT.value = su.uT.value = t;
    // di giorno le torce non si vedono: contano solo con il buio
    u.uK.value = state.torch * (0.15 + 0.85 * night);
    su.uK.value = state.smoke;
    torch.visible = u.uK.value > 0.003;
    smoke.visible = state.smoke > 0.003;
  }
  return { torch, smoke, state, update };
}

/* ================================================================ atmosfera sonora */
// Tutto sintetizzato con Web Audio, nessun file: brusio della folla (rumore filtrato), voce della curva, battimani e
// tamburo a tempo, ola che passa da un orecchio all'altro, boato, fischio, pallone, cartoncini della coreografia,
// torce e fumogeni, ronzio del drone, scatto della foto. Il browser lo lascia partire solo dopo un gesto (tocco, clic, tasto).
export function createSound() {
  let ctx = null, master, fxBus, ouvLP, bed, bedF, chantG, roarG, roarF, olaG, olaF, olaPan, droneG, droneO, on = false;
  let noise = null;
  function noiseBuffer(c, sec = 3) {
    const b = c.createBuffer(2, c.sampleRate * sec, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch); let last = 0;
      for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5 * 0.6 + w * 0.08; }
    }
    return b;
  }
  function loopNoise(buf) { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(); return s; }
  function init() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0;
    // compressore finale: boati e tamburo non saturano
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    // filtro dell'ouverture: la folla si sente ovattata finché lo stadio non compare
    ouvLP = ctx.createBiquadFilter(); ouvLP.type = 'lowpass'; ouvLP.frequency.value = 18000;
    master.connect(ouvLP).connect(comp).connect(ctx.destination);
    // effetti dell'ouverture: non passano dal filtro
    fxBus = ctx.createGain(); fxBus.gain.value = 0; fxBus.connect(comp);
    noise = noiseBuffer(ctx);
    // brusio di fondo
    bedF = ctx.createBiquadFilter(); bedF.type = 'lowpass'; bedF.frequency.value = 700;
    bed = ctx.createGain(); bed.gain.value = 0.5;
    loopNoise(noise).connect(bedF).connect(bed).connect(master);
    // "voce" della curva: banda media modulata lentamente
    const vf = ctx.createBiquadFilter(); vf.type = 'bandpass'; vf.frequency.value = 520; vf.Q.value = 0.9;
    chantG = ctx.createGain(); chantG.gain.value = 0.0;
    loopNoise(noise).connect(vf).connect(chantG).connect(master);
    // boato
    roarF = ctx.createBiquadFilter(); roarF.type = 'bandpass'; roarF.frequency.value = 650; roarF.Q.value = 0.6;
    roarG = ctx.createGain(); roarG.gain.value = 0;
    loopNoise(noise).connect(roarF).connect(roarG).connect(master);
    // ola: un "ooooh" (due formanti) che si sposta a destra o sinistra seguendo l'onda
    olaF = ctx.createBiquadFilter(); olaF.type = 'bandpass'; olaF.frequency.value = 420; olaF.Q.value = 2.2;
    const olaF2 = ctx.createBiquadFilter(); olaF2.type = 'bandpass'; olaF2.frequency.value = 820; olaF2.Q.value = 3;
    olaG = ctx.createGain(); olaG.gain.value = 0;
    olaPan = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
    const src = loopNoise(noise); src.connect(olaF); src.connect(olaF2);
    olaF.connect(olaG); olaF2.connect(olaG); olaG.connect(olaPan).connect(master);
    // ronzio del drone (spento finché non vola)
    droneO = ctx.createOscillator(); droneO.type = 'sawtooth'; droneO.frequency.value = 185;
    const dF = ctx.createBiquadFilter(); dF.type = 'lowpass'; dF.frequency.value = 900;
    const trem = ctx.createOscillator(); trem.frequency.value = 23; const tg = ctx.createGain(); tg.gain.value = 0.35;
    droneG = ctx.createGain(); droneG.gain.value = 0;
    const am = ctx.createGain(); am.gain.value = 0.65; trem.connect(tg).connect(am.gain);
    droneO.connect(dF).connect(am).connect(droneG).connect(master); droneO.start(); trem.start();
  }
  // colpo breve di rumore filtrato: battimano, cartoncino, scoppiettio
  function burst(when, { gain = 0.25, freq = 1400, q = 0.7, decay = 0.012, len = 0.06, pan = 0, bus = null } = {}) {
    const b = ctx.createBuffer(1, Math.max(1, ctx.sampleRate * len), ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * decay));
    const s = ctx.createBufferSource(); s.buffer = b;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const gN = ctx.createGain(); gN.gain.value = gain;
    let out = s.connect(f).connect(gN);
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; out = out.connect(p); }
    out.connect(bus || master); s.start(when);
  }
  const clap = (when, gain = 0.25) => burst(when, { gain, pan: (Math.random() - 0.5) * 0.8 });
  // colpo grave: tamburo della curva, calcio al pallone
  function thump(when, { freq = 62, gain = 0.5, dur = 0.35 } = {}) {
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(freq * 2.2, when); o.frequency.exponentialRampToValueAtTime(freq, when + 0.06);
    const gN = ctx.createGain(); gN.gain.setValueAtTime(0.0001, when); gN.gain.exponentialRampToValueAtTime(gain, when + 0.008); gN.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    o.connect(gN).connect(master); o.start(when); o.stop(when + dur + 0.05);
  }
  let nextClap = 0, beat = 0, autoArmed = false, userOff = false;
  const listeners = new Set();
  const notify = () => listeners.forEach((fn) => fn(on));
  function setOn(v) {
    if (!ctx) init();
    on = v;
    if (ctx.state === 'suspended') ctx.resume();
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(on ? 0.9 : 0, ctx.currentTime, 0.4);
    fxBus.gain.cancelScheduledValues(ctx.currentTime);
    fxBus.gain.setTargetAtTime(on ? 0.8 : 0, ctx.currentTime, 0.05);
    notify();
    return on;
  }
  function toggle() { userOff = on; return setOn(!on); }
  // il primo gesto sulla pagina accende l'atmosfera, con un boato di un secondo come benvenuto
  function armAuto(skipEl) {
    if (autoArmed) return; autoArmed = true;
    const go = (e) => {
      if (skipEl && e.target && skipEl.contains(e.target)) return;
      if (e.target && e.target.closest && e.target.closest('[data-soundbtn]')) return; // decide il pulsante
      // "Entra senza audio": il gesto non accende niente e vale come scelta di chi guarda
      if (e.target && e.target.closest && e.target.closest('[data-nosound]')) {
        ['pointerdown', 'keydown', 'touchend'].forEach((ev) => removeEventListener(ev, go, true));
        userOff = true; return;
      }
      ['pointerdown', 'keydown', 'touchend'].forEach((e) => removeEventListener(e, go, true));
      if (on || userOff) return;
      setOn(true); intro();
    };
    ['pointerdown', 'keydown', 'touchend'].forEach((e) => addEventListener(e, go, true));
  }
  function intro() {
    const t = ctx.currentTime;
    roarG.gain.cancelScheduledValues(t);
    roarG.gain.setValueAtTime(0, t); roarG.gain.linearRampToValueAtTime(0.75, t + 0.25); roarG.gain.setTargetAtTime(0, t + 0.6, 0.18);
    roarF.frequency.setValueAtTime(420, t); roarF.frequency.linearRampToValueAtTime(950, t + 0.5);
    thump(t + 0.02, { gain: 0.6 }); thump(t + 0.5, { gain: 0.45 });
  }
  /* ---------- effetti dell'ouverture ---------- */
  // folla ovattata (dietro i quadri piatti) oppure aperta (lo stadio è comparso)
  function muffle(v, tau = 0.6) {
    if (!ctx) return;
    const t = ctx.currentTime;
    ouvLP.frequency.cancelScheduledValues(t);
    ouvLP.frequency.setTargetAtTime(v ? 420 : 18000, t, v ? 0.05 : tau);
  }
  // soffio filtrato che sale o scende: passaggi tra un quadro e l'altro
  function whoosh(dur = 0.7, gain = 0.5, up = true) {
    if (!ctx || !on) return;
    const t = ctx.currentTime;
    const s = ctx.createBufferSource(); s.buffer = noise;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(up ? 260 : 2600, t); f.frequency.exponentialRampToValueAtTime(up ? 2600 : 260, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(fxBus); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
  }
  // colpo di grancassa (lettere, quadri)
  function hit(gain = 0.55, freq = 58) {
    if (!ctx || !on) return;
    const t = ctx.currentTime + 0.01;
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(freq * 2.4, t); o.frequency.exponentialRampToValueAtTime(freq, t + 0.07);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    o.connect(g).connect(fxBus); o.start(t); o.stop(t + 0.55);
  }
  // scatto secco e chiaro (elementi che compaiono)
  function tick(gain = 0.22, freq = 2600) {
    if (!ctx || !on) return;
    burst(ctx.currentTime + 0.005, { gain, freq, q: 2, decay: 0.006, len: 0.05, pan: (Math.random() - 0.5) * 0.6, bus: fxBus });
  }
  function roar(level = 1, dur = 4) {
    if (!ctx || !on) return;
    const t = ctx.currentTime;
    roarG.gain.cancelScheduledValues(t);
    roarG.gain.setTargetAtTime(0.9 * level, t, 0.15);
    roarG.gain.setTargetAtTime(0, t + dur * 0.6, dur * 0.25);
    roarF.frequency.setValueAtTime(500, t); roarF.frequency.linearRampToValueAtTime(900, t + 0.6);
  }
  function whistle() {
    if (!ctx || !on) return;
    const t = ctx.currentTime;
    for (const [s, d] of [[0, 0.18], [0.26, 0.18], [0.52, 0.7]]) {
      const o = ctx.createOscillator(); o.frequency.value = 2900;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 38; const lg = ctx.createGain(); lg.gain.value = 120; lfo.connect(lg).connect(o.frequency);
      const gN = ctx.createGain(); gN.gain.setValueAtTime(0, t + s); gN.gain.linearRampToValueAtTime(0.12, t + s + 0.02); gN.gain.setValueAtTime(0.12, t + s + d - 0.03); gN.gain.linearRampToValueAtTime(0, t + s + d);
      o.connect(gN).connect(master); o.start(t + s); lfo.start(t + s); o.stop(t + s + d + 0.05); lfo.stop(t + s + d + 0.05);
    }
  }
  /** calcio al pallone: colpo sordo e un fruscio */
  function kick() {
    if (!ctx || !on) return;
    const t = ctx.currentTime + 0.02;
    thump(t, { freq: 95, gain: 0.7, dur: 0.18 });
    burst(t, { gain: 0.35, freq: 900, q: 0.5, decay: 0.02, len: 0.12 });
  }
  /** battito del cuore sul rigore decisivo: due colpi bassi, n volte, e la folla che trattiene il fiato */
  function heart(n = 4) {
    if (!ctx || !on) return;
    const t = ctx.currentTime + 0.05;
    for (let i = 0; i < n; i++) {
      thump(t + i * 0.82, { freq: 52, gain: 0.55, dur: 0.16 });
      thump(t + i * 0.82 + 0.2, { freq: 46, gain: 0.38, dur: 0.18 });
    }
    duckUntil = Math.max(duckUntil, t + n * 0.82);
  }
  /** pallone in rete: fruscio lungo */
  function net() {
    if (!ctx || !on) return;
    burst(ctx.currentTime, { gain: 0.3, freq: 2400, q: 0.4, decay: 0.12, len: 0.4 });
  }
  /** coreografia: migliaia di cartoncini che si girano a ondate, poi applauso */
  function cards(dur = 3) {
    if (!ctx || !on) return;
    const t = ctx.currentTime;
    for (let i = 0; i < 260; i++) {
      const w = t + (i / 260) * dur + Math.random() * 0.05;
      burst(w, { gain: 0.05 + Math.random() * 0.05, freq: 2600 + Math.random() * 2200, q: 1.2, decay: 0.006, len: 0.03, pan: (i / 260) * 1.6 - 0.8 });
    }
    roar(0.55, dur + 3);
  }
  /** torce e fumogeni: "ohh" della folla e lo sfrigolio dei fumogeni */
  function flares(dur = 5) {
    if (!ctx || !on) return;
    const t = ctx.currentTime;
    for (let i = 0; i < 180; i++) burst(t + Math.random() * dur, { gain: 0.04 + Math.random() * 0.06, freq: 3500 + Math.random() * 3000, q: 2, decay: 0.004, len: 0.02, pan: (Math.random() - 0.5) * 1.4 });
    olaG.gain.cancelScheduledValues(t);
    olaBoost = t + 2.2; // il coro delle torce vince sull'ola per un paio di secondi
  }
  /** drone: ronzio che sale quando decolla e si spegne all'atterraggio */
  function drone(active) {
    if (!ctx || (!on && active)) return; // lo spegnimento vale anche ad audio spento, così il ronzio non resta acceso
    const t = ctx.currentTime;
    droneG.gain.setTargetAtTime(active ? 0.05 : 0, t, active ? 0.6 : 0.4);
    droneO.frequency.setTargetAtTime(active ? 205 : 150, t, 1.2);
  }
  /** pallone sul palo o sulla traversa: colpo metallico che risuona */
  function post() {
    if (!ctx || !on) return;
    const t = ctx.currentTime;
    for (const [f, g] of [[620, 0.22], [1180, 0.14], [1730, 0.08], [2950, 0.05]]) {
      const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
      const gN = ctx.createGain(); gN.gain.setValueAtTime(g, t); gN.gain.exponentialRampToValueAtTime(0.0008, t + 0.9);
      o.connect(gN).connect(master); o.start(t); o.stop(t + 1);
    }
    thump(t, { freq: 140, gain: 0.35, dur: 0.12 });
  }
  /** scatto della foto */
  function shutter() {
    if (!ctx || !on) return;
    const t = ctx.currentTime;
    burst(t, { gain: 0.4, freq: 3200, q: 1, decay: 0.004, len: 0.03 });
    burst(t + 0.07, { gain: 0.3, freq: 2200, q: 1, decay: 0.006, len: 0.04 });
  }
  /** speaker dello stadio: annuncio registrato (nome e numero), la folla abbassa il coro e poi esplode sul cognome */
  const voices = new Map();
  let voiceSrc = null, duckUntil = 0, olaBoost = 0;
  function announce(src, surnameAt = 3.1) {
    if (!ctx || !on) return;
    if (voiceSrc) { try { voiceSrc.stop(); } catch (e) { /* già finito */ } voiceSrc = null; }
    const play = (buf) => {
      if (!on) return;
      const t = ctx.currentTime + 0.05;
      const s = ctx.createBufferSource(); s.buffer = buf;
      const g = ctx.createGain(); g.gain.value = 1.25;
      s.connect(g).connect(master); s.start(t);
      voiceSrc = s; s.onended = () => { if (voiceSrc === s) voiceSrc = null; };
      duckUntil = t + surnameAt;
      // sul cognome: boato e tamburo
      const at = (surnameAt + 0.1) * 1000;
      setTimeout(() => { roar(1, 5); thump(ctx.currentTime, { gain: 0.55 }); thump(ctx.currentTime + 0.38, { gain: 0.45 }); }, at);
    };
    if (voices.has(src)) { voices.get(src).then((b) => b && play(b)); return; }
    const p = fetch(src).then((r) => r.arrayBuffer()).then((ab) => ctx.decodeAudioData(ab)).catch(() => null);
    voices.set(src, p);
    p.then((b) => b && play(b));
  }
  /** file audio con più clip (formazione): si decodifica una volta */
  const sprites = new Map();
  function loadSprite(url) {
    if (!ctx) init();
    if (!sprites.has(url)) sprites.set(url, fetch(url).then((r) => r.arrayBuffer()).then((ab) => ctx.decodeAudioData(ab)).catch(() => null));
    return sprites.get(url);
  }
  /** suona un pezzo [off, dur] del buffer; abbassa la folla mentre parla lo speaker; ritorna la sorgente */
  function clip(buf, off, dur, { gain = 1.4, delay = 0, duck = true } = {}) {
    if (!ctx || !on || !buf) return null;
    const t = ctx.currentTime + 0.03 + delay;
    const s = ctx.createBufferSource(); s.buffer = buf;
    const g = ctx.createGain(); g.gain.value = gain;
    s.connect(g).connect(master); s.start(t, off, dur);
    if (duck) duckUntil = Math.max(duckUntil, t + dur);
    return s;
  }
  /** near: 0..1 quanto la camera è dentro la folla; ola: 0..1 quanto la ola è vicina; hype: 0..1; olaPan: -1..1 da che lato arriva */
  function update(near, ola, hype, olaSide = 0) {
    if (!ctx || !on) return;
    const t = ctx.currentTime;
    const duck = t < duckUntil ? 0.35 : 1; // lo speaker parla: la folla si abbassa
    bed.gain.setTargetAtTime((0.3 + near * 0.35 + ola * 0.3) * duck, t, 0.3);
    bedF.frequency.setTargetAtTime(500 + near * 500 + ola * 600, t, 0.3);
    chantG.gain.setTargetAtTime((0.12 + hype * 0.25) * (0.6 + 0.4 * Math.sin(t * 0.7)) * (0.4 + near * 0.6) * duck, t, 0.4);
    // ola: "ooooh" che cresce quando l'onda passa vicino e arriva dal lato giusto
    olaG.gain.setTargetAtTime(t < olaBoost ? Math.max(ola * 0.55, 0.5) : ola * 0.55, t, t < olaBoost ? 0.3 : 0.12);
    olaF.frequency.setTargetAtTime(380 + ola * 160, t, 0.2);
    if (olaPan.pan) olaPan.pan.setTargetAtTime(Math.max(-1, Math.min(1, olaSide)), t, 0.15);
    // battimani e tamburo a tempo dalla curva (tre colpi e pausa)
    if (t > nextClap - 0.05) {
      const pat = [0, 0.38, 0.76];
      const g = (0.05 + hype * 0.07) * (0.4 + near * 0.8);
      if (beat % 4 !== 3) {
        for (const o of pat) {
          for (let k = 0; k < 6; k++) clap(nextClap + o + Math.random() * 0.03, g);
          thump(nextClap + o, { gain: 0.12 + near * 0.25 + hype * 0.15 });
        }
      }
      nextClap = Math.max(t, nextClap) + 1.5; beat++;
    }
  }
  return {
    toggle, armAuto, muffle, whoosh, hit, tick, roar, whistle, kick, net, post, heart, cards, flares, drone, shutter, announce, loadSprite, clip, update,
    onChange: (fn) => listeners.add(fn),
    get on() { return on; },
  };
}
