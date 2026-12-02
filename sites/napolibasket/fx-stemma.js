// Stemma a particelle: lo stemma del club campionato pixel per pixel diventa uno sciame di punti luminosi.
// Entrando con lo scroll lo sciame arriva e compone lo stemma; il cursore (o il dito) lo scompone con un vortice,
// le particelle in movimento virano al ciano e brillano; ferme, tornano al loro posto con una molla morbida.
// Uscendo verso il basso lo stemma si apre in una leggera esplosione.
import { THREE, gsap, ScrollTrigger, reducedMotion, isMobile } from './_shared/engine/core.js';

const $ = (s, r = document) => r.querySelector(s);

/** Campiona il logo: posizioni normalizzate (-0.5..0.5) e colori dei pixel pieni. */
function sampleLogo(url, size, count) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, 0, size, size);
      const d = g.getImageData(0, 0, size, size).data;
      const pts = [];
      let x0 = size, x1 = 0, y0 = size, y1 = 0;
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const i = (y * size + x) * 4;
          if (d[i + 3] > 140) {
            pts.push(x, y, d[i], d[i + 1], d[i + 2]);
            if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
          }
        }
      }
      // normalizzo sul riquadro reale dello stemma (l'SVG ha margini): altezza = 1
      const bh = y1 - y0 || 1, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      const total = pts.length / 5;
      const pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
      for (let k = 0; k < count; k++) {
        const j = Math.floor(Math.random() * total) * 5;
        // piccolo jitter sub-pixel: niente griglia visibile
        pos[k * 3] = (pts[j] + Math.random() - 0.5 - cx) / bh;
        pos[k * 3 + 1] = (cy - (pts[j + 1] + Math.random() - 0.5)) / bh;
        pos[k * 3 + 2] = (Math.random() - 0.5) * 0.02;
        let r = pts[j + 2] / 255, gg = pts[j + 3] / 255, b = pts[j + 4] / 255;
        // il blu notte dello stemma sparirebbe sul fondo: lo schiarisco in un blu leggibile
        const lum = 0.2126 * r + 0.7152 * gg + 0.0722 * b;
        if (lum < 0.18) { r = 0.09 + r * 0.5; gg = 0.17 + gg * 0.5; b = 0.38 + b * 0.5; }
        col[k * 3] = r; col[k * 3 + 1] = gg; col[k * 3 + 2] = b;
      }
      resolve({ pos, col });
    };
    img.onerror = reject;
    img.src = url;
  });
}

export function initStemma() {
  const root = $('#stemma');
  if (!root) return;

  // ---- DOM: canvas proprio + testo
  root.innerHTML = `
    <div class="fx-stemma__stage">
      <canvas class="fx-stemma__gl" aria-hidden="true"></canvas>
      <div class="fx-stemma__copy">
        <p class="kicker kicker--spaced">Napoli Basket</p>
        <h2 class="fx-stemma__title">Il basket<br>è <em>Napoli</em></h2>
      </div>
      <p class="fx-stemma__hint" aria-hidden="true">${isMobile ? 'Tocca e trascina lo stemma' : 'Muovi il cursore sullo stemma'}</p>
    </div>`;
  const stage = $('.fx-stemma__stage', root);
  const canvas = $('.fx-stemma__gl', root);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
  } catch (e) {
    // niente WebGL: lo stemma statico
    stage.insertAdjacentHTML('afterbegin', '<img class="fx-stemma__fallback" src="media/brand/logo.svg" alt="" width="420" height="420">');
    return;
  }
  const PR = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5);
  renderer.setPixelRatio(PR);
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 10);
  const visH = 2 * 10 * Math.tan(THREE.MathUtils.degToRad(17.5)); // altezza visibile sul piano z=0

  const N = isMobile ? 15000 : 38000;
  const S = { arrive: 0, explode: 0, scatter: 0, w: 1, h: 1, scale: 4 };
  let home, col, P, V, heat, geo, running = false, ready = false;

  // puntatore nel mondo (piano z=0) e sua velocità
  const ptr = { x: 99, y: 99, vx: 0, vy: 0, active: false, last: 0, down: false };
  const toWorld = (cx, cy) => {
    const r = canvas.getBoundingClientRect();
    const nx = (cx - r.left) / r.width - 0.5, ny = 0.5 - (cy - r.top) / r.height;
    return [nx * visH * (r.width / r.height), ny * visH];
  };
  const onMove = (e) => {
    const [x, y] = toWorld(e.clientX, e.clientY);
    const now = performance.now();
    if (ptr.active) {
      const dt = Math.max(8, now - ptr.last) / 1000;
      ptr.vx = THREE.MathUtils.lerp(ptr.vx, (x - ptr.x) / dt, 0.5);
      ptr.vy = THREE.MathUtils.lerp(ptr.vy, (y - ptr.y) / dt, 0.5);
    }
    ptr.x = x; ptr.y = y; ptr.last = now; ptr.active = true;
  };
  stage.addEventListener('pointermove', onMove);
  stage.addEventListener('pointerleave', () => { ptr.active = false; ptr.x = ptr.y = 99; });
  // tocco / clic: onda d'urto dal punto toccato (su mobile è il gesto principale)
  let shock = null;
  stage.addEventListener('pointerdown', (e) => {
    onMove(e);
    shock = { x: ptr.x, y: ptr.y, t: 0 };
  });

  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.NormalBlending,
    uniforms: { uPR: { value: PR }, uSize: { value: isMobile ? 2.3 : 2.0 }, uTime: { value: 0 } },
    vertexShader: /* glsl */`
      attribute vec3 aCol; attribute float aHeat;
      uniform float uPR, uSize, uTime;
      varying vec3 vCol; varying float vA;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float h = clamp(aHeat, 0.0, 1.0);
        gl_PointSize = uSize * uPR * (1.0 + h * 1.8) * (10.0 / -mv.z);
        // in movimento il colore vira al ciano e si schiarisce verso il bianco
        vec3 cyan = vec3(0.17, 0.74, 0.94);
        vCol = mix(aCol, mix(cyan, vec3(1.0), h * h * 0.6), smoothstep(0.0, 0.6, h)) * (0.85 + h * 0.9);
        vA = 0.9 + h * 0.1;
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vCol; varying float vA;
      void main(){
        vec2 c = gl_PointCoord - 0.5; float d = dot(c, c);
        if (d > 0.25) discard;
        float f = smoothstep(0.25, 0.08, d);
        gl_FragColor = vec4(vCol, f * vA);
      }`,
  });

  // dimensioni: lo stemma occupa ~62% dell'altezza (da mobile limitato dalla larghezza)
  const resize = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    S.w = w; S.h = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const visW = visH * camera.aspect;
    S.scale = Math.min(visH * (isMobile ? 0.44 : 0.52), visW * 0.8);
    S.oy = isMobile ? visH * 0.12 : visH * 0.085; // lascia spazio al titolo sotto
  };

  // ---- simulazione su CPU (Float32Array): molla verso il bersaglio + vortice del cursore
  let scatterDir; // direzioni di provenienza dello sciame
  const step = (dt, t) => {
    const k = 22, damp = Math.exp(-6.5 * dt);
    const sc = S.scale, oy = S.oy;
    const arrive = S.arrive, explode = S.explode, scatter = S.scatter;
    const px = ptr.active ? ptr.x : 99, py = ptr.active ? ptr.y : 99;
    const pspeed = Math.min(1, Math.hypot(ptr.vx, ptr.vy) / 14);
    const R = sc * (isMobile ? 0.26 : 0.2), R2 = R * R;
    const sh = shock; const shR = shock ? shock.t * sc * 1.6 : 0;
    const pos = geo.attributes.position.array;
    for (let i = 0; i < N; i++) {
      const i3 = i * 3;
      const hx = home[i3] * sc, hy = home[i3 + 1] * sc + oy, hz = home[i3 + 2] * sc;
      const dx0 = scatterDir[i3], dy0 = scatterDir[i3 + 1], dz0 = scatterDir[i3 + 2];
      // bersaglio: dallo sciame sparso allo stemma, poi esplosione in uscita
      const far = (1 - arrive) * 9 + explode * (2.5 + (i % 7) * 0.35) + scatter * 0.6 * ((i % 5) / 5);
      // un respiro leggero quando è composto
      const br = 0.012 * Math.sin(t * 1.3 + i * 0.37);
      const tx = hx + dx0 * far + br, ty = hy + dy0 * far + br, tz = hz + dz0 * far;
      let vx = V[i3], vy = V[i3 + 1], vz = V[i3 + 2];
      vx += (tx - P[i3]) * k * dt; vy += (ty - P[i3 + 1]) * k * dt; vz += (tz - P[i3 + 2]) * k * dt;
      // vortice del cursore: spinge via e fa girare attorno al puntatore, più forte se il cursore corre
      const ex = P[i3] - px, ey = P[i3 + 1] - py, d2 = ex * ex + ey * ey;
      if (d2 < R2) {
        const d = Math.sqrt(d2) + 1e-4, f = (1 - d / R);
        const push = f * f * (26 + pspeed * 70) * dt;
        vx += (ex / d) * push - (ey / d) * push * 0.9 + ptr.vx * f * 0.9 * dt;
        vy += (ey / d) * push + (ex / d) * push * 0.9 + ptr.vy * f * 0.9 * dt;
        vz += (Math.random() - 0.5) * push * 0.8;
      }
      // onda d'urto del tocco: un anello che si allarga
      if (sh) {
        const sx = P[i3] - sh.x, sy = P[i3 + 1] - sh.y, sd = Math.sqrt(sx * sx + sy * sy) + 1e-4;
        const band = 1 - Math.min(1, Math.abs(sd - shR) / (sc * 0.12));
        if (band > 0) { const f = band * 60 * dt * (1 - sh.t); vx += (sx / sd) * f; vy += (sy / sd) * f; vz += (Math.random() - 0.5) * f; }
      }
      vx *= damp; vy *= damp; vz *= damp;
      V[i3] = vx; V[i3 + 1] = vy; V[i3 + 2] = vz;
      P[i3] += vx * dt; P[i3 + 1] += vy * dt; P[i3 + 2] += vz * dt;
      pos[i3] = P[i3]; pos[i3 + 1] = P[i3 + 1]; pos[i3 + 2] = P[i3 + 2];
      // calore = velocità (con memoria breve): guida colore e dimensione nello shader
      const sp = Math.sqrt(vx * vx + vy * vy + vz * vz);
      heat[i] = Math.max(sp / (sc * 0.9), heat[i] * Math.exp(-3 * dt));
    }
    if (sh) { sh.t += dt * 1.4; if (sh.t >= 1) shock = null; }
    ptr.vx *= Math.exp(-5 * dt); ptr.vy *= Math.exp(-5 * dt);
    geo.attributes.position.needsUpdate = true;
    geo.attributes.aHeat.needsUpdate = true;
  };

  let last = 0;
  const tick = () => {
    const now = performance.now() / 1000;
    const dt = Math.min(1 / 30, last ? now - last : 1 / 60);
    last = now;
    S.scatter *= Math.exp(-2.5 * dt);
    step(dt, now);
    material.uniforms.uTime.value = now;
    renderer.render(scene, camera);
  };
  const start = () => { if (running || !ready) return; running = true; last = 0; gsap.ticker.add(tick); };
  const stop = () => { if (!running) return; running = false; gsap.ticker.remove(tick); };

  sampleLogo('media/brand/logo.svg', isMobile ? 260 : 420, N).then(({ pos, col: c }) => {
    home = pos; col = c;
    P = new Float32Array(N * 3); V = new Float32Array(N * 3); heat = new Float32Array(N);
    scatterDir = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(0.4 + Math.random());
      scatterDir.set([v.x * 1.4, v.y, v.z], i * 3);
    }
    geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aCol', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aHeat', new THREE.BufferAttribute(heat, 1).setUsage(THREE.DynamicDrawUsage));
    const pts = new THREE.Points(geo, material);
    pts.frustumCulled = false;
    scene.add(pts);
    resize();
    window.addEventListener('resize', resize);

    if (reducedMotion) {
      // stemma composto e fermo: un solo render
      S.arrive = 1;
      for (let i = 0; i < N * 3; i += 3) {
        P[i] = home[i] * S.scale; P[i + 1] = home[i + 1] * S.scale + S.oy; P[i + 2] = 0;
      }
      geo.attributes.position.array.set(P); geo.attributes.position.needsUpdate = true;
      renderer.render(scene, camera);
      return;
    }

    // posizione iniziale: lo sciame sparso
    for (let i = 0; i < N * 3; i += 3) {
      P[i] = scatterDir[i] * 9; P[i + 1] = scatterDir[i + 1] * 9; P[i + 2] = scatterDir[i + 2] * 9;
    }
    ready = true;

    // arrivo guidato dallo scroll (la molla lo rende morbido), esplosione in uscita verso il basso
    ScrollTrigger.create({
      trigger: root, start: 'top 85%', end: 'top 15%', scrub: true,
      onUpdate: (self) => { S.arrive = gsap.parseEase('power2.out')(self.progress); },
    });
    ScrollTrigger.create({
      trigger: root, start: 'bottom 160%', end: 'bottom 60%', scrub: true,
      onUpdate: (self) => { S.explode = gsap.parseEase('power2.in')(self.progress) * 1.1; },
    });
    // lo scroll veloce scuote lo sciame
    ScrollTrigger.create({
      trigger: root, start: 'top bottom', end: 'bottom top',
      onUpdate: (self) => { S.scatter = Math.min(1.2, Math.max(S.scatter, Math.abs(self.getVelocity()) / 2500)); },
      onToggle: (self) => (self.isActive ? start() : stop()),
    });
    if (ScrollTrigger.isInViewport(root)) start();
  }).catch(() => {});

  // il testo entra quando lo stemma è quasi composto
  if (!reducedMotion) {
    gsap.from('.fx-stemma__copy > *', {
      y: 40, autoAlpha: 0, duration: 0.9, stagger: 0.1, ease: 'power3.out',
      scrollTrigger: { trigger: root, start: 'top 35%' },
    });
    gsap.from('.fx-stemma__hint', { autoAlpha: 0, duration: 0.8, delay: 0.6, scrollTrigger: { trigger: root, start: 'top 35%' } });
  }
}
