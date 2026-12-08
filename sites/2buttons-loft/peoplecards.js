// Clic su Massimo o su Guglielmo: accanto alla figura clay si accende un ologramma a grandezza naturale.
// Una pedana di luce nel suo colore, un cono che sale, particelle, e la foto vera (scontornata) che si
// materializza dal basso con una linea di scansione. Ogni tanto il segnale ha un glitch e per un attimo
// passa al ritratto in bianco e nero. Attorno gira una fascia con nome e ruolo.
// Restano oggetti della scena, non finestre: un altro clic o Esc li spengono.
import * as THREE from 'three';

const HOLO_H = 1.95;            // altezza dell'ologramma (metri): una persona in piedi
const PAD_R = 0.62;             // raggio della pedana

const loadImg = (src) => new Promise((res, rej) => { const im = new Image(); im.decoding = 'async'; im.onload = () => res(im); im.onerror = rej; im.src = src; });
const texOf = (im) => { const t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; };

const NOISE = /* glsl */`
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }`;
const VUV = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

// la foto: rivelazione dal basso, scanline, aberrazione cromatica, glitch a fette e scambio col bianco e nero
function holoMaterial(color) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: {
      uA: { value: null }, uB: { value: null }, uBs: { value: new THREE.Vector2(1, 1) }, uBo: { value: new THREE.Vector2() },
      uR: { value: 0 }, uOp: { value: 0 }, uMix: { value: 0 }, uGl: { value: 0 }, uT: { value: 0 }, uCol: { value: new THREE.Color(color) },
    },
    vertexShader: VUV,
    fragmentShader: /* glsl */`
      uniform sampler2D uA, uB; uniform vec2 uBs, uBo; uniform float uR, uOp, uMix, uGl, uT; uniform vec3 uCol;
      varying vec2 vUv;
      ${NOISE}
      void main() {
        vec2 uv = vUv;
        // glitch: fette orizzontali spostate a scatti
        float row = floor(uv.y * 46.0), tick = floor(uT * 15.0);
        float n = hash(vec2(row, tick));
        uv.x += (n - 0.5) * 0.16 * uGl * step(0.68, n);
        float ca = 0.0025 + uGl * 0.014;
        vec4 a = texture2D(uA, uv);
        a.r = texture2D(uA, uv + vec2(ca, 0.0)).r; a.b = texture2D(uA, uv - vec2(ca, 0.0)).b;
        // il ritratto in bianco e nero ha il fondo nero: lo si ritaglia con la luminanza e una vignetta
        vec2 ub = uv * uBs + uBo;
        float inB = step(0.0, ub.x) * step(ub.x, 1.0) * step(0.0, ub.y) * step(ub.y, 1.0);
        vec3 b = texture2D(uB, ub).rgb; float bl = dot(b, vec3(0.299, 0.587, 0.114));
        float ba = smoothstep(0.02, 0.12, bl) * inB * (1.0 - smoothstep(0.38, 0.52, length((uv - vec2(0.5, 0.6)) * vec2(1.0, 0.82))));
        vec3 col = mix(a.rgb, b * vec3(0.92, 0.97, 1.08), uMix);
        float al = mix(a.a, ba, uMix);
        // un velo del suo colore, le righe del segnale e un tremolio
        float lum = dot(col, vec3(0.299, 0.587, 0.114));
        col = mix(col, uCol * lum * 1.7, 0.12) * 1.25;
        col *= 0.9 + 0.1 * sin(vUv.y * 480.0 - uT * 7.0);
        col += uCol * 0.18 * smoothstep(0.985, 1.0, fract(vUv.y * 3.0 - uT * 0.45));
        // la scansione che la costruisce dal basso
        float e = uR * 1.14 - vUv.y + (noise(vec2(vUv.x * 16.0, vUv.y * 5.0 + uT * 0.7)) - 0.5) * 0.07;
        float vis = smoothstep(0.0, 0.012, e);
        float edge = exp(-abs(e) * 70.0) * (1.0 - smoothstep(0.97, 1.06, uR));
        col += uCol * edge * 3.0;
        float flick = 0.96 + 0.04 * sin(uT * 41.0) * sin(uT * 17.0);
        gl_FragColor = vec4(col, max(al * vis, edge * (0.2 + 0.8 * a.a)) * uOp * flick);
      }`,
  });
}

// cono di luce che sale dalla pedana
function coneMaterial(color) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 }, uOp: { value: 0 }, uCol: { value: new THREE.Color(color) } },
    vertexShader: VUV,
    fragmentShader: /* glsl */`
      uniform float uT, uOp; uniform vec3 uCol; varying vec2 vUv;
      void main() {
        float fall = pow(1.0 - vUv.y, 1.8);
        float streak = 0.55 + 0.45 * sin(vUv.x * 6.2832 * 14.0 + uT * 1.3) * sin(vUv.x * 6.2832 * 5.0 - uT * 0.8);
        float band = 0.6 + 0.4 * smoothstep(0.9, 1.0, fract(vUv.y * 4.0 - uT * 0.6));
        gl_FragColor = vec4(uCol * 1.4, fall * streak * band * 0.26 * uOp * (gl_FrontFacing ? 1.0 : 0.55));
      }`,
  });
}

// pedana: anelli, tacche che girano, un'onda che si allarga
function padMaterial(color) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 }, uOp: { value: 0 }, uCol: { value: new THREE.Color(color) } },
    vertexShader: VUV,
    fragmentShader: /* glsl */`
      uniform float uT, uOp; uniform vec3 uCol; varying vec2 vUv;
      float ring(float r, float at, float w) { return exp(-pow((r - at) / w, 2.0)); }
      void main() {
        vec2 p = (vUv - 0.5) * 2.0; float r = length(p), a = atan(p.y, p.x);
        float v = ring(r, 0.96, 0.025) * 1.2 + ring(r, 0.8, 0.012) * 0.8;
        v += ring(r, 0.68, 0.03) * step(0.5, fract(a * 9.549 * 0.5 + uT * 0.35)) * 0.9;   // tacche che girano
        v += ring(r, fract(uT * 0.45), 0.05) * (1.0 - fract(uT * 0.45)) * 0.9;            // onda
        v += exp(-r * 3.0) * 0.55;                                                         // cuore
        v *= step(r, 1.0);
        gl_FragColor = vec4(uCol * 1.6, v * uOp);
      }`,
  });
}

// particelle che salgono dentro il cono
function sparkMaterial(color) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 }, uOp: { value: 0 }, uCol: { value: new THREE.Color(color) }, uPx: { value: 1 } },
    vertexShader: /* glsl */`
      attribute vec4 seed; uniform float uT, uPx; varying float vA;
      void main() {
        float y = fract(seed.x + uT * (0.08 + seed.y * 0.12));
        float ang = seed.z * 6.2832 + uT * (0.2 + seed.y * 0.5);
        float rad = (0.15 + seed.w * 0.45) * (1.0 - y * 0.3);
        vec3 p = vec3(cos(ang) * rad, y * 2.3, sin(ang) * rad);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (2.0 + seed.y * 3.5) * uPx * (3.0 / -mv.z);
        vA = sin(y * 3.1416) * (0.4 + seed.w * 0.6);
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uCol; uniform float uOp; varying float vA;
      void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(uCol * 1.8 + 0.3, smoothstep(0.5, 0.1, d) * vA * uOp); }`,
  });
}

// fascia con nome e ruolo che gira attorno all'ologramma
function bandTexture(name, line, color) {
  const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 96;
  const c = cv.getContext('2d');
  c.clearRect(0, 0, cv.width, cv.height);
  c.textBaseline = 'middle';
  const unit = [name.toUpperCase(), line.toUpperCase()];
  let x = 20;
  while (x < cv.width) {
    for (const [i, s] of unit.entries()) {
      c.font = i ? '500 40px Fustat, sans-serif' : '600 52px Gatega, Fustat, sans-serif';
      c.fillStyle = i ? 'rgba(255,255,255,0.82)' : '#ffffff';
      c.fillText(s, x, 50); x += c.measureText(s).width + 34;
      c.fillStyle = color; c.beginPath(); c.arc(x - 17, 48, 7, 0, Math.PI * 2); c.fill(); x += 20;
    }
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}
function bandMaterial(tex) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { uMap: { value: tex }, uT: { value: 0 }, uOp: { value: 0 } },
    vertexShader: VUV,
    fragmentShader: /* glsl */`
      uniform sampler2D uMap; uniform float uT, uOp; varying vec2 vUv;
      void main() {
        // il lato dietro si legge al contrario: lo si tiene più tenue
        vec4 c = texture2D(uMap, vec2(vUv.x * 2.0 - uT * 0.035, vUv.y));
        gl_FragColor = vec4(c.rgb * 1.3, c.a * uOp * (gl_FrontFacing ? 0.95 : 0.22));
      }`,
  });
}

export function createPeopleCards({ scene, people, gsap, reducedMotion = false, onOpen = null, onClose = null, onGlitch = null }) {
  const sets = {};
  const st = { open: null, k: 0 };
  const tmp = new THREE.Vector3(), head = new THREE.Vector3();
  // una sola luce, creata subito (spenta): aggiungerla dopo farebbe ricompilare tutti i materiali
  const glow = new THREE.PointLight('#ffffff', 0, 4.5, 2);
  scene.add(glow);

  function build(id) {
    const P = people[id];
    const g = new THREE.Group(); g.visible = false; g.userData.dynamic = true;
    // pedana
    const padM = padMaterial(P.color);
    const pad = new THREE.Mesh(new THREE.CircleGeometry(PAD_R, 64), padM);
    pad.rotation.x = -Math.PI / 2; pad.position.y = 0.012; pad.renderOrder = 2;
    g.add(pad);
    // cono
    const coneM = coneMaterial(P.color);
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(PAD_R * 0.82, PAD_R * 0.96, 2.4, 64, 1, true), coneM);
    cone.position.y = 1.2; cone.renderOrder = 3;
    g.add(cone);
    // particelle
    const N = 220, seeds = new Float32Array(N * 4);
    for (let i = 0; i < N * 4; i++) seeds[i] = Math.random();
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    pg.setAttribute('seed', new THREE.BufferAttribute(seeds, 4));
    pg.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.2, 0), 2);
    const sparkM = sparkMaterial(P.color);
    const sparks = new THREE.Points(pg, sparkM); sparks.renderOrder = 4; sparks.frustumCulled = false;
    g.add(sparks);
    // la foto, sempre girata verso la camera
    const face = new THREE.Group(); g.add(face);
    const holoM = holoMaterial(P.color);
    const holo = new THREE.Mesh(new THREE.PlaneGeometry(1, HOLO_H), holoM);
    holo.position.y = HOLO_H / 2 + 0.03; holo.renderOrder = 5; holo.visible = false;
    face.add(holo);
    // la fascia col nome
    const bandM = bandMaterial(bandTexture(P.name, P.line, `#${new THREE.Color(P.color).getHexString()}`));
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.13, 96, 1, true), bandM);
    band.position.y = 0.42; band.renderOrder = 6;
    g.add(band);
    scene.add(g);

    const S = { g, face, holo, mats: [padM, coneM, sparkM, holoM, bandM], holoM, ready: false, k: 0, r: 0, t0: 0, off: new THREE.Vector3() };
    Promise.all([loadImg(P.photos[0]), loadImg(P.photos[1]), document.fonts?.load('600 52px Gatega').catch(() => 0)]).then(([a, b]) => {
      const asp = a.width / a.height;
      holo.scale.x = HOLO_H * asp;
      holoM.uniforms.uA.value = texOf(a);
      holoM.uniforms.uB.value = texOf(b);
      // il ritratto in bianco e nero riempie il piano centrato sul viso (cover)
      const bAsp = b.width / b.height;
      if (bAsp > asp) holoM.uniforms.uBs.value.set(asp / bAsp, 1); else holoM.uniforms.uBs.value.set(1, bAsp / asp);
      // un po' più grande e alzato: il viso cade dove sta il viso della foto a colori
      holoM.uniforms.uBs.value.multiplyScalar(1.35);
      holoM.uniforms.uBo.value.set((1 - holoM.uniforms.uBs.value.x) / 2, (1 - holoM.uniforms.uBs.value.y) / 2 - 0.42);
      bandM.uniforms.uMap.value.needsUpdate = true;
      holo.visible = true;
      S.ready = true;
    }).catch(() => {});
    return S;
  }

  // dove sta la testa della persona (segue Guglielmo quando cammina)
  function headOf(id, out) {
    const r = people[id].root.userData.rig;
    r.head.updateWorldMatrix(true, false);
    return out.set(0, 0.12, 0).applyMatrix4(r.head.matrixWorld);
  }
  // direzione da cui guardarlo e lato su cui sta l'ologramma
  function dirOf(id, camera) {
    const P = people[id];
    headOf(id, head);
    let dir;
    if (P.view) dir = new THREE.Vector3(...P.view);
    else { dir = camera.position.clone().sub(head); dir.y = 0; if (dir.lengthSq() < 1e-4) dir.set(0, 0, 1); }
    dir.y = 0; dir.normalize();
    const right = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(-1); // destra di chi guarda
    return { dir, right };
  }

  function show(id, camera) {
    if (st.open === id) return;
    if (st.open) hide();
    const S = sets[id] || (sets[id] = build(id));
    const P = people[id];
    st.open = id;
    if (camera) {
      const { dir, right } = dirOf(id, camera);
      S.off.copy(right).multiplyScalar(P.side ?? 1.15).addScaledVector(dir, P.ahead ?? 0.2);
    }
    S.g.visible = true;
    S.t0 = null; // lo fissa update() con l'orologio del loop
    gsap.killTweensOf(S);
    glow.color.set(P.color);
    if (reducedMotion) { S.k = 1; S.r = 1; }
    else {
      S.k = 0; S.r = 0;
      gsap.to(S, { k: 1, duration: 0.6, ease: 'power2.out' });
      gsap.to(S, { r: 1, duration: 1.5, delay: 0.25, ease: 'power2.inOut' });
    }
    if (onOpen) onOpen(id);
  }
  function hide() {
    const id = st.open; if (!id) return;
    const S = sets[id];
    st.open = null;
    gsap.killTweensOf(S);
    if (reducedMotion) { S.k = 0; S.r = 0; S.g.visible = false; }
    else {
      gsap.to(S, { r: 0, duration: 0.45, ease: 'power2.in' });
      gsap.to(S, { k: 0, duration: 0.4, delay: 0.25, ease: 'power2.in', onComplete: () => { if (st.open !== id) S.g.visible = false; } });
    }
    if (onClose) onClose(id);
  }
  const toggle = (id, camera) => (st.open === id ? hide() : show(id, camera));

  let lastSwap = -1;
  function update(t, camera, renderer) {
    let lit = 0;
    for (const [id, S] of Object.entries(sets)) {
      if (!S.g.visible) continue;
      headOf(id, head);
      // l'ologramma poggia sul pavimento accanto alla persona
      S.g.position.set(head.x + S.off.x, 0, head.z + S.off.z);
      tmp.copy(camera.position).sub(S.g.position);
      S.face.rotation.y = Math.atan2(tmp.x, tmp.z);
      // il segnale: 4 s a colori, 2,2 s in bianco e nero, con un glitch a ogni cambio
      if (S.t0 === null) S.t0 = t;
      const c = (t - S.t0) % 6.2, on = st.open === id && S.r > 0.98 && !reducedMotion;
      const swap = on && c > 4.0 ? 1 : 0;
      const u = S.holoM.uniforms;
      // cambio legato al tempo, non ai frame: anche a pochi fps non resta mai a metà
      u.uMix.value = on ? Math.min(1, Math.max(0, (c - 4.0) / 0.12)) * Math.min(1, Math.max(0, (6.2 - c) / 0.12)) : 0;
      const gl = Math.max(Math.exp(-Math.abs(c - 4.0) * 9), Math.exp(-Math.abs(c - 6.2) * 9), Math.exp(-c * 9));
      u.uGl.value = on ? gl : (1 - S.r) * 0.6;
      if (on && swap !== lastSwap) { if (lastSwap !== -1 && onGlitch) onGlitch(swap); lastSwap = swap; }
      u.uR.value = S.r;
      u.uOp.value = S.k;
      for (const m of S.mats) { m.uniforms.uT.value = t; if (m !== S.holoM) m.uniforms.uOp.value = S.k; }
      S.mats[2].uniforms.uPx.value = renderer ? renderer.domElement.height / 600 : 1;
      S.g.children[1].rotation.y = t * 0.15;     // il cono gira piano
      glow.position.set(S.g.position.x, 1.3, S.g.position.z);
      lit = Math.max(lit, S.k);
    }
    if (st.open === null) lastSwap = -1;
    glow.intensity = lit * 3.2;
  }
  // inquadratura che tiene insieme la figura e il suo ologramma
  function frame(id, camera) {
    const P = people[id];
    const { dir, right } = dirOf(id, camera);
    headOf(id, head);
    const off = right.clone().multiplyScalar(P.side ?? 1.15).addScaledVector(dir, P.ahead ?? 0.2);
    const look = new THREE.Vector3(head.x + off.x * 0.5, (head.y + 1.05) / 2 + 0.05, head.z + off.z * 0.5);
    const narrow = camera.aspect < 1;
    const dist = (P.dist || 3.6) * (narrow ? 1.75 : 1);
    const pos = look.clone().addScaledVector(dir, dist); pos.y = look.y + (narrow ? 0.9 : 0.45);
    return { pos, look, fov: narrow ? 52 : 42 };
  }
  return { st, sets, show, hide, toggle, update, frame, isOpen: () => !!st.open };
}
