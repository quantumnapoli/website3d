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

/* ================================================================ tiro in porta */
// Pallone sul dischetto del limite, portiere che si tuffa; mira toccando lo specchio della porta.
export function createKick({ goalX = 52.5 } = {}) {
  const grp = new THREE.Group();
  // pallone: pannelli disegnati su canvas
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#f7f7f4'; g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#0d1b2e';
  for (let i = 0; i < 12; i++) {
    const x = (i % 6) * 44 + (Math.floor(i / 6) ? 22 : 0) + 10, y = Math.floor(i / 6) * 64 + 32;
    g.beginPath(); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 - Math.PI / 2; g.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12); } g.fill();
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 16), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 }));
  ball.castShadow = true;
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.13, 20), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.35, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  // portiere: maglia gialla, guanti, in posizione al centro della porta
  const gk = new THREE.Group();
  const kit = new THREE.MeshStandardMaterial({ color: '#f4d03f', roughness: 0.7 });
  const dark = new THREE.MeshStandardMaterial({ color: '#1b1f27', roughness: 0.8 });
  const skin = new THREE.MeshStandardMaterial({ color: '#c99b78', roughness: 0.8 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.62, 4, 10), kit); body.position.y = 1.15;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), skin); head.position.y = 1.72;
  const legs = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.62, 4, 8), dark); legs.position.y = 0.45; legs.scale.x = 1.7;
  const armG = new THREE.CapsuleGeometry(0.07, 0.55, 4, 8); armG.translate(0, -0.3, 0);
  const armL = new THREE.Mesh(armG, kit), armR = new THREE.Mesh(armG, kit);
  armL.position.set(0, 1.45, -0.3); armR.position.set(0, 1.45, 0.3);
  armL.rotation.x = -0.5; armR.rotation.x = 0.5;
  const glove = new THREE.SphereGeometry(0.08, 10, 8);
  const gl1 = new THREE.Mesh(glove, dark); gl1.position.y = -0.62; armL.add(gl1);
  const gl2 = new THREE.Mesh(glove, dark); gl2.position.y = -0.62; armR.add(gl2);
  const inner = new THREE.Group(); inner.add(body, head, legs, armL, armR);
  gk.add(inner);
  gk.position.set(goalX - 0.6, 0, 0);
  gk.rotation.y = -Math.PI / 2;
  grp.add(ball, shadow, gk);
  grp.visible = false;

  const spot = new THREE.Vector3(goalX - 20, 0.11, 0);
  const st = { phase: 'idle', v: new THREE.Vector3(), t: 0, dive: 0, diveTo: 0, diveUp: 0, result: null, goals: 0, saves: 0, misses: 0, spin: 0 };
  function reset() {
    ball.position.copy(spot); st.v.set(0, 0, 0); st.phase = 'ready'; st.t = 0; st.dive = 0; st.result = null;
    gk.position.set(goalX - 0.6, 0, 0); inner.rotation.set(0, 0, 0); inner.position.set(0, 0, 0);
  }
  reset();
  /** tira verso il punto (y, z) sulla linea di porta; ritorna false se non è il momento */
  function shoot(ty, tz) {
    if (st.phase !== 'ready') return false;
    const T = 0.72 + Math.random() * 0.12; // tempo di volo
    const dx = goalX + 0.3 - spot.x;
    st.v.set(dx / T, (ty - spot.y + 0.5 * 9.81 * T * T) / T, tz / T);
    st.phase = 'flying'; st.t = 0;
    // il portiere legge il tiro con un po' di ritardo e indovina il lato quasi sempre; arriva fin dove arriva
    const guess = Math.random() < 0.8 ? tz : -tz * 0.5;
    st.diveTo = THREE.MathUtils.clamp(guess, -2.6, 2.6);
    st.diveUp = THREE.MathUtils.clamp(ty, 0.2, 2.1);
    st.dive = 0;
    return true;
  }
  let onResult = () => {};
  function update(dt) {
    if (!grp.visible) return;
    shadow.position.set(ball.position.x, 0.012, ball.position.z);
    shadow.material.opacity = 0.35 * THREE.MathUtils.clamp(1 - ball.position.y / 3, 0.1, 1);
    if (st.phase === 'flying' || st.phase === 'after') {
      st.t += dt;
      st.v.y -= 9.81 * dt;
      ball.position.addScaledVector(st.v, dt);
      ball.rotation.z -= st.v.x * dt * 4; ball.rotation.x += st.v.z * dt * 4;
      if (ball.position.y < 0.11) { ball.position.y = 0.11; st.v.y = Math.abs(st.v.y) * 0.5; st.v.x *= 0.8; st.v.z *= 0.8; }
      // tuffo: parte dopo 0,22 s
      if (st.phase === 'flying' && st.t > 0.22) st.dive = Math.min(1, st.dive + dt * 2.6);
      const side = Math.sign(st.diveTo) || 1;
      gk.position.z = st.diveTo * st.dive;
      inner.rotation.x = -side * st.dive * Math.min(1.25, Math.abs(st.diveTo) * 0.5);
      inner.position.y = Math.sin(st.dive * Math.PI) * 0.25 + (st.diveUp - 1) * 0.4 * st.dive;
      armL.rotation.x = -0.5 - st.dive * 2.4; armR.rotation.x = 0.5 + st.dive * 2.4;
      if (st.phase === 'flying') {
        // parata: il pallone passa vicino alle mani (sagoma del portiere in tuffo)
        if (ball.position.x > goalX - 1.2 && ball.position.x < goalX + 0.1) {
          const hz = gk.position.z, hy = 1.2 + inner.position.y;
          const dz = ball.position.z - hz, dy = ball.position.y - hy;
          const reach = 0.55 + st.dive * 1.15;
          if (Math.abs(dz) < reach && Math.abs(dy) < 1.15) { st.v.x = -Math.abs(st.v.x) * 0.35; st.v.z *= 0.4; st.v.y = Math.abs(st.v.y) * 0.4 + 2; st.phase = 'after'; st.result = 'parata'; st.saves++; onResult('parata'); }
        }
        if (st.phase === 'flying' && ball.position.x >= goalX) {
          const inGoal = Math.abs(ball.position.z) < 3.66 - 0.11 && ball.position.y < 2.44 - 0.11;
          st.phase = 'after';
          st.result = inGoal ? 'gol' : 'fuori';
          if (inGoal) { st.goals++; st.v.multiplyScalar(0.25); } else st.misses++;
          onResult(st.result);
        }
      }
      // rete: il pallone si ferma dentro la porta
      if (st.result === 'gol') { if (ball.position.x > goalX + 1.7) { ball.position.x = goalX + 1.7; st.v.x = 0; st.v.z *= 0.5; } }
      if (st.t > 3.2) reset();
    }
  }
  const view = { eye: new THREE.Vector3(goalX - 24.5, 1.75, 0), look: new THREE.Vector3(goalX, 1.3, 0) };
  return {
    group: grp, ball, shoot, update, reset, view, state: st, goalX,
    set onResult(fn) { onResult = fn; },
  };
}

/* ================================================================ atmosfera sonora */
// Tutto sintetizzato con Web Audio: brusio della folla (rumore filtrato), battimani ritmati dalla curva,
// boato per la ola e per il gol, fischio dell'arbitro. Parte spento; si accende con un gesto.
export function createSound() {
  let ctx = null, master, bed, bedF, chantG, roarG, roarF, on = false;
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
    master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    const buf = noiseBuffer(ctx);
    // brusio di fondo
    bedF = ctx.createBiquadFilter(); bedF.type = 'lowpass'; bedF.frequency.value = 700;
    bed = ctx.createGain(); bed.gain.value = 0.5;
    loopNoise(buf).connect(bedF).connect(bed).connect(master);
    // "voce" della curva: banda media modulata lentamente
    const vf = ctx.createBiquadFilter(); vf.type = 'bandpass'; vf.frequency.value = 520; vf.Q.value = 0.9;
    chantG = ctx.createGain(); chantG.gain.value = 0.0;
    loopNoise(buf).connect(vf).connect(chantG).connect(master);
    // boato
    roarF = ctx.createBiquadFilter(); roarF.type = 'bandpass'; roarF.frequency.value = 650; roarF.Q.value = 0.6;
    roarG = ctx.createGain(); roarG.gain.value = 0;
    loopNoise(buf).connect(roarF).connect(roarG).connect(master);
  }
  function clap(when, gain = 0.25) {
    const len = 0.06, b = ctx.createBuffer(1, ctx.sampleRate * len, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.012));
    const s = ctx.createBufferSource(); s.buffer = b;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 0.7;
    const gN = ctx.createGain(); gN.gain.value = gain;
    s.connect(f).connect(gN).connect(master); s.start(when);
  }
  let nextClap = 0, beat = 0;
  function toggle() {
    if (!ctx) init();
    on = !on;
    if (ctx.state === 'suspended') ctx.resume();
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(on ? 0.9 : 0, ctx.currentTime, 0.4);
    return on;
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
  /** near: 0..1 quanto la camera è dentro la folla; ola: 0..1 quanto la ola è vicina; hype: 0..1 */
  function update(near, ola, hype) {
    if (!ctx || !on) return;
    const t = ctx.currentTime;
    bed.gain.setTargetAtTime(0.35 + near * 0.35 + ola * 0.5, t, 0.3);
    bedF.frequency.setTargetAtTime(500 + near * 500 + ola * 600, t, 0.3);
    chantG.gain.setTargetAtTime((0.12 + hype * 0.25) * (0.6 + 0.4 * Math.sin(t * 0.7)), t, 0.4);
    // battimani a tempo dalla curva (tre colpi e pausa)
    if (t > nextClap - 0.05) {
      const pat = [0, 0.38, 0.76];
      if (beat % 4 !== 3) for (const o of pat) for (let k = 0; k < 6; k++) clap(nextClap + o + Math.random() * 0.03, (0.05 + hype * 0.07) * (0.6 + near * 0.6));
      nextClap = Math.max(t, nextClap) + 1.5; beat++;
    }
  }
  return { toggle, roar, whistle, update, get on() { return on; } };
}
