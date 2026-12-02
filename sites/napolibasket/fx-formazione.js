// Squadra in formazione 3D: i 13 giocatori diventano pannelli olografici in cerchio su un parquet scuro
// che li riflette. Si ruota trascinando (mouse e touch, con inerzia) e un po' anche con lo scroll;
// un clic su un giocatore porta la camera davanti a lui e apre la sua scheda breve (solo dati di players.js).
import { THREE, gsap, ScrollTrigger, reducedMotion, isMobile, webglAvailable } from './_shared/engine/core.js';
import { PLAYERS } from './players.js';

const $ = (s, r = document) => r.querySelector(s);
const CYAN = new THREE.Color('#2bbcf0');

export function initFormazione() {
  const root = $('#formazione');
  if (!root) return;

  // ---------- DOM ----------
  root.innerHTML = `
    <div class="fx-form__pin">
      <canvas class="fx-form__gl" aria-hidden="true"></canvas>
      <div class="fx-form__shade" aria-hidden="true"></div>
      <header class="fx-form__head">
        <p class="kicker kicker--spaced">La squadra</p>
        <h2 class="fx-form__title">In <em>formazione</em></h2>
        <p class="fx-form__hint"><span class="fx-form__hand" aria-hidden="true"></span>Trascina per ruotare · tocca un giocatore</p>
      </header>
      <aside class="fx-form__card" aria-live="polite" hidden>
        <span class="fx-form__num" data-f-num></span>
        <p class="fx-form__role" data-f-role></p>
        <h3 class="fx-form__name"><span data-f-first></span><strong data-f-last></strong></h3>
        <p class="fx-form__nat" data-f-nat></p>
        <div class="fx-form__ctas">
          <a class="btn btn--solid btn--sm" data-f-page hidden>Scheda completa <i aria-hidden="true">→</i></a>
          <button class="btn btn--ghost btn--sm" type="button" data-f-close>Torna alla formazione <i aria-hidden="true">↺</i></button>
        </div>
      </aside>
      <ul class="fx-form__list" role="list" aria-label="Scegli un giocatore">
        ${PLAYERS.map((p, i) => `<li><button type="button" data-f-pick="${i}" aria-label="${p.first} ${p.last}, numero ${p.n}"><b>${p.n}</b>${p.last}</button></li>`).join('')}
      </ul>
    </div>`;

  const card = $('.fx-form__card', root);
  const canvas = $('.fx-form__gl', root);
  const pickBtns = [...root.querySelectorAll('[data-f-pick]')];

  // ingresso dei testi
  if (!reducedMotion) {
    gsap.from(root.querySelectorAll('.fx-form__head > *'), {
      y: 40, autoAlpha: 0, duration: 0.9, stagger: 0.08, ease: 'expo.out',
      scrollTrigger: { trigger: root, start: 'top 70%' },
    });
    gsap.from(root.querySelectorAll('.fx-form__list li'), {
      y: 16, autoAlpha: 0, duration: 0.5, stagger: 0.025, ease: 'power3.out',
      scrollTrigger: { trigger: root, start: 'top 45%' },
    });
  }

  if (!webglAvailable()) { root.classList.add('is-flat'); bindFlat(); return; }

  // ---------- scena (creata quando la sezione si avvicina) ----------
  let S = null;
  ScrollTrigger.create({ trigger: root, start: 'top 250%', end: 'bottom -150%', onToggle: (self) => { if (self.isActive && !S) S = build(); } });

  function bindFlat() {
    pickBtns.forEach((b) => b.addEventListener('click', () => showCard(+b.dataset.fPick)));
    $('[data-f-close]', root).addEventListener('click', hideCard);
  }

  function showCard(i) {
    const p = PLAYERS[i];
    $('[data-f-num]', card).textContent = p.n;
    $('[data-f-role]', card).textContent = p.role;
    $('[data-f-first]', card).textContent = p.first;
    $('[data-f-last]', card).textContent = p.last;
    $('[data-f-nat]', card).textContent = p.nat;
    const link = $('[data-f-page]', card);
    if (p.page) { link.href = p.page; link.hidden = false; } else link.hidden = true;
    pickBtns.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
    card.hidden = false;
    root.classList.add('is-focus');
    if (!reducedMotion) {
      gsap.fromTo(card.children, { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.6, stagger: 0.05, ease: 'power3.out', delay: 0.25, overwrite: true });
      gsap.fromTo($('[data-f-num]', card), { scale: 1.6, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.7, ease: 'expo.out', delay: 0.2 });
    }
  }
  function hideCard() {
    card.hidden = true;
    root.classList.remove('is-focus');
    pickBtns.forEach((b) => b.setAttribute('aria-pressed', 'false'));
  }

  function build() {
    const N = PLAYERS.length;
    const R = isMobile ? 3.4 : 5.8;          // raggio della formazione
    const H = isMobile ? 2.0 : 2.55;          // altezza dei pannelli
    const W = H * (480 / 697);
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x040b1c, 0);
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x040b1c, 12, 30);
    const camera = new THREE.PerspectiveCamera(isMobile ? 46 : 34, 1, 0.1, 100);
    const home = isMobile
      ? { pos: new THREE.Vector3(0, 4.2, 14.6), look: new THREE.Vector3(0, 1.7, 0) }
      : { pos: new THREE.Vector3(0, 5.2, 16.4), look: new THREE.Vector3(0, 0.5, -0.6) };
    camera.position.copy(home.pos);
    const look = home.look.clone();

    const ring = new THREE.Group();
    scene.add(ring);
    const loader = new THREE.TextureLoader();
    const uTime = { value: 0 };

    // --- parquet scuro con linee del campo al neon e riflessi (sotto c'è la copia specchiata dei giocatori)
    const floorMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uR: { value: R }, uTime, uFocus: { value: 0 } },
      vertexShader: /* glsl */`varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: /* glsl */`
        varying vec2 vP; uniform float uR, uTime, uFocus;
        float h(float n){ return fract(sin(n*127.1)*43758.5453); }
        void main(){
          vec2 p = vP; float r = length(p);
          // listelli di parquet: righe lungo x, giunti sfalsati
          float row = floor(p.y / 0.32);
          float off = h(row) * 3.0;
          float plank = floor((p.x + off) / 2.1);
          float tone = h(row * 31.0 + plank) * 0.5 + 0.5;
          vec3 wood = mix(vec3(0.05,0.07,0.12), vec3(0.11,0.12,0.16), tone);
          float seam = smoothstep(0.012, 0.0, abs(fract(p.y/0.32) - 0.0) * 0.32) + smoothstep(0.02, 0.0, abs(fract((p.x+off)/2.1)) * 2.1);
          wood *= 1.0 - seam * 0.35;
          // luce dall'alto al centro
          wood += vec3(0.05,0.18,0.26) * exp(-r*r*0.05) * 0.9;
          vec3 cy = vec3(0.17,0.74,0.94);
          // cerchio dei giocatori e cerchio di centrocampo
          float l1 = smoothstep(0.05, 0.0, abs(r - uR));
          float l2 = smoothstep(0.04, 0.0, abs(r - 1.8));
          float l3 = smoothstep(0.04, 0.0, abs(p.x)) * step(r, 1.8);
          // impulso che corre lungo il cerchio
          float ang = atan(p.y, p.x);
          float pulse = pow(0.5 + 0.5 * sin(ang * 3.0 - uTime * 1.6), 6.0);
          vec3 col = wood + cy * (l1 * (0.55 + pulse * 0.9) + (l2 + l3) * 0.45);
          col += cy * exp(-pow((r - uR) * 2.2, 2.0)) * 0.08;
          float a = (1.0 - smoothstep(uR * 1.15, uR * 2.3, r)) * 0.9;
          gl_FragColor = vec4(col, a * (1.0 - uFocus * 0.25));
        }`,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(R * 5, R * 5), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.renderOrder = 1;
    scene.add(floor);

    // --- cono di luce centrale e pulviscolo
    const coneMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uTime },
      vertexShader: /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: /* glsl */`varying vec2 vUv; uniform float uTime;
        void main(){ float a = pow(1.0 - vUv.y, 1.6) * 0.16 * (0.8 + 0.2 * sin(uTime * 0.7));
          a *= smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x);
          gl_FragColor = vec4(vec3(0.3,0.75,1.0) * a, a); }`,
    });
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.4, R * 0.8, 9, 40, 1, true), coneMat);
    cone.position.y = 4.4;
    cone.renderOrder = 3;
    scene.add(cone);

    const NP = isMobile ? 160 : 420;
    const dust = new THREE.BufferGeometry();
    const dp = new Float32Array(NP * 3);
    for (let i = 0; i < NP; i++) {
      const a = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * R * 1.3;
      dp.set([Math.cos(a) * rr, Math.random() * 6, Math.sin(a) * rr], i * 3);
    }
    dust.setAttribute('position', new THREE.BufferAttribute(dp, 3));
    const dustMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime, uPR: { value: renderer.getPixelRatio() } },
      vertexShader: /* glsl */`uniform float uTime, uPR; varying float vA;
        void main(){ vec3 p = position; p.y = mod(p.y + uTime * 0.12, 6.0);
          vec4 mv = modelViewMatrix * vec4(p,1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = 26.0 * uPR / -mv.z; vA = smoothstep(0.0,1.0,p.y) * smoothstep(6.0,4.0,p.y); }`,
      fragmentShader: /* glsl */`varying float vA; void main(){ vec2 c = gl_PointCoord - 0.5; float d = dot(c,c);
          float f = exp(-d * 18.0) * vA * 0.55; gl_FragColor = vec4(vec3(0.6,0.85,1.0) * f, f); }`,
    });
    const dustPts = new THREE.Points(dust, dustMat);
    dustPts.renderOrder = 3;
    if (!reducedMotion) scene.add(dustPts);

    // --- pannelli dei giocatori: ologramma con alone ciano, a colori quando sono scelti o sotto il mouse
    const photoVS = /* glsl */`
      varying vec2 vUv; varying float vY;
      void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.0); vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }`;
    const photoFS = /* glsl */`
      uniform sampler2D uMap; uniform float uTime, uLit, uDim, uMirror, uSeed, uIn, uTexel;
      varying vec2 vUv; varying float vY;
      void main(){
        vec2 uv = vUv;
        // piccolo disturbo orizzontale da ologramma
        float g = step(0.985, fract(sin(floor(uTime * 9.0 + uSeed * 10.0) * 91.7) * 43758.5)) * (1.0 - uLit);
        uv.x += g * 0.012 * sin(uv.y * 80.0);
        vec4 t = texture2D(uMap, uv);
        // alone: alfa dei vicini dove il pixel è vuoto
        float n = 0.0; float d = uTexel;
        n += texture2D(uMap, uv + vec2( d, 0.0)).a; n += texture2D(uMap, uv + vec2(-d, 0.0)).a;
        n += texture2D(uMap, uv + vec2(0.0,  d)).a; n += texture2D(uMap, uv + vec2(0.0, -d)).a;
        n += texture2D(uMap, uv + vec2( d,  d) * 0.7).a; n += texture2D(uMap, uv + vec2(-d, -d) * 0.7).a;
        n += texture2D(uMap, uv + vec2( d, -d) * 0.7).a; n += texture2D(uMap, uv + vec2(-d,  d) * 0.7).a;
        n /= 8.0;
        float halo = n * (1.0 - t.a);
        float edge = t.a * (1.0 - n) * 2.0;
        vec3 cy = vec3(0.17,0.74,0.94);
        float lum = dot(t.rgb, vec3(0.3,0.59,0.11));
        vec3 holo = mix(vec3(0.03,0.12,0.24), vec3(0.55,0.88,1.0), lum);
        float scan = 0.82 + 0.18 * sin(vUv.y * 420.0 - uTime * 6.0);
        holo *= scan;
        vec3 col = mix(holo, t.rgb * 1.08, uLit);
        col *= mix(1.0, 0.5, uDim);
        col += cy * edge * (0.7 + uLit * 0.6);
        float a = t.a + halo * (0.85 + uLit * 0.6);
        col = mix(col, cy * 1.3, halo / max(a, 0.001));
        a *= mix(1.0, 0.22, uDim);
        // costruzione dal basso all'ingresso
        float build = smoothstep(uIn - 0.02, uIn, vUv.y);
        a *= 1.0 - build;
        col += cy * smoothstep(0.04, 0.0, abs(vUv.y - uIn)) * (1.0 - step(1.0, uIn)) * 2.0;
        // copia specchiata: sfuma allontanandosi dal pavimento
        if (uMirror > 0.5) { a *= smoothstep(-1.6, 0.0, vY) * 0.32; col *= 0.75; }
        if (a < 0.003) discard;
        gl_FragColor = vec4(col, a);
      }`;

    const players = PLAYERS.map((p, i) => {
      const ang = (i / N) * Math.PI * 2;
      const uni = {
        uMap: { value: null }, uTime, uLit: { value: 0 }, uDim: { value: 0 }, uMirror: { value: 0 },
        uSeed: { value: Math.random() }, uIn: { value: reducedMotion ? 1.02 : 0 }, uTexel: { value: isMobile ? 0.012 : 0.009 },
      };
      const geo = new THREE.PlaneGeometry(W, H);
      geo.translate(0, H / 2, 0);
      const mat = new THREE.ShaderMaterial({ uniforms: uni, vertexShader: photoVS, fragmentShader: photoFS, transparent: true, depthWrite: false });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.renderOrder = 2;
      const mUni = { ...uni, uMirror: { value: 1 } };
      const mirror = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: mUni, vertexShader: photoVS, fragmentShader: photoFS, transparent: true, depthWrite: false }));
      mirror.scale.y = -1;
      mirror.renderOrder = 0;
      // anello luminoso ai piedi
      const base = new THREE.Mesh(new THREE.RingGeometry(W * 0.32, W * 0.42, 48), new THREE.MeshBasicMaterial({
        color: CYAN, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false,
      }));
      base.rotation.x = -Math.PI / 2; base.position.y = 0.01; base.renderOrder = 3;
      // numero di maglia sopra la testa
      const num = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), new THREE.MeshBasicMaterial({
        map: numberTexture(p.n), transparent: true, depthWrite: false, opacity: 0.85,
      }));
      num.position.y = H + 0.32; num.renderOrder = 3;
      const holder = new THREE.Group();
      holder.add(mirror, mesh, base, num);
      holder.position.set(Math.sin(ang) * R, 0, Math.cos(ang) * R);
      ring.add(holder);
      const tex = loader.load(p.photo, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; uni.uMap.value = t; mUni.uMap.value = t; });
      tex.colorSpace = THREE.SRGBColorSpace;
      return { p, i, ang, holder, mesh, base, num, uni, mUni, hover: 0, lit: 0 };
    });

    function numberTexture(n) {
      const c = document.createElement('canvas'); c.width = 256; c.height = 128;
      const x = c.getContext('2d');
      x.font = 'italic 900 104px "Barlow Condensed", "Arial Narrow", sans-serif';
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.shadowColor = 'rgba(43,188,240,.9)'; x.shadowBlur = 18;
      x.lineWidth = 3; x.strokeStyle = '#2bbcf0'; x.strokeText(String(n), 128, 68);
      x.fillStyle = 'rgba(43,188,240,.18)'; x.fillText(String(n), 128, 68);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      return t;
    }

    // ---------- stato e interazione ----------
    const st = { rot: 0, vel: reducedMotion ? 0 : 0.0025, drag: false, scroll: 0, focus: -1, camT: 0 };
    let hovered = -1;
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let down = null;

    function pickAt(cx, cy) {
      const r = canvas.getBoundingClientRect();
      ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const hits = ray.intersectObjects(players.map((o) => o.mesh), false);
      for (const h of hits) {
        // ignora i pixel vuoti: si prende solo la sagoma
        const o = players.find((q) => q.mesh === h.object);
        if (!o.uni.uMap.value || !h.uv) return o.i;
        if (alphaAt(o, h.uv) > 0.25) return o.i;
      }
      return -1;
    }
    // lettura dell'alfa dalla foto (canvas ridotto, una volta per giocatore)
    const alphaCache = new Map();
    function alphaAt(o, uv) {
      let a = alphaCache.get(o.i);
      if (!a) {
        const img = o.uni.uMap.value.image;
        const c = document.createElement('canvas'); c.width = 48; c.height = 70;
        const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, 48, 70);
        a = x.getImageData(0, 0, 48, 70).data; alphaCache.set(o.i, a);
      }
      const px = Math.min(47, Math.floor(uv.x * 48)), py = Math.min(69, Math.floor((1 - uv.y) * 70));
      return a[(py * 48 + px) * 4 + 3] / 255;
    }

    canvas.addEventListener('pointerdown', (e) => {
      down = { x: e.clientX, y: e.clientY, last: e.clientX, t: performance.now(), moved: 0 };
      st.drag = true;
    });
    window.addEventListener('pointermove', (e) => {
      if (down) {
        const dx = e.clientX - down.last;
        down.last = e.clientX; down.moved += Math.abs(dx);
        if (st.focus < 0) { const k = 0.0065 * (isMobile ? 1.4 : 1); st.rot += dx * k; st.vel = dx * k * 0.9; }
      }
      if (e.pointerType === 'mouse' && st.focus < 0 && isOver(e)) {
        const h = pickAt(e.clientX, e.clientY);
        if (h !== hovered) { hovered = h; canvas.style.cursor = h >= 0 ? 'pointer' : 'grab'; }
      }
    }, { passive: true });
    const endDrag = (e) => {
      if (!down) return;
      const click = down.moved < 6 && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 8;
      down = null; st.drag = false;
      if (!click) return;
      const h = pickAt(e.clientX, e.clientY);
      if (h >= 0 && h !== st.focus) focus(h); else if (st.focus >= 0) unfocus();
    };
    window.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', () => { down = null; st.drag = false; });
    canvas.addEventListener('pointerleave', () => { if (hovered >= 0) hovered = -1; });
    function isOver(e) { const r = canvas.getBoundingClientRect(); return e.clientY > r.top && e.clientY < r.bottom; }

    pickBtns.forEach((b) => b.addEventListener('click', () => focus(+b.dataset.fPick)));
    $('[data-f-close]', root).addEventListener('click', () => { unfocus(); pickBtns[0].focus({ preventScroll: true }); });
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && st.focus >= 0) unfocus(); });

    // lo scroll dentro la sezione gira un po' la formazione
    ScrollTrigger.create({ trigger: root, start: 'top bottom', end: 'bottom top', onUpdate: (s) => { st.scroll = s.progress * 1.4; } });

    // focus: la formazione ruota finché il giocatore è davanti, la camera gli vola incontro
    const camTo = new THREE.Vector3(), lookTo = new THREE.Vector3();
    function focus(i) {
      st.focus = i; st.vel = 0; hovered = -1;
      // angolo che porta il giocatore davanti alla camera (z positivo), lungo la strada più breve
      const cur = st.rot + st.scroll;
      let target = -players[i].ang;
      target += Math.round((cur - target) / (Math.PI * 2)) * Math.PI * 2;
      const dur = reducedMotion ? 0 : 1.3;
      gsap.to(st, { rot: target - st.scroll, duration: dur, ease: 'power3.inOut' });
      if (isMobile) { camTo.set(0, 2.2, R + 7.2); lookTo.set(0, -0.35, R); }
      else { camTo.set(-0.9, 2.0, R + 6.8); lookTo.set(-1.55, 1.3, R); }
      gsap.to(camera.position, { x: camTo.x, y: camTo.y, z: camTo.z, duration: dur * 1.1, ease: 'power3.inOut' });
      gsap.to(look, { x: lookTo.x, y: lookTo.y, z: lookTo.z, duration: dur * 1.1, ease: 'power3.inOut' });
      gsap.to(floorMat.uniforms.uFocus, { value: 1, duration: 0.8 });
      showCard(i);
    }
    function unfocus() {
      st.focus = -1;
      const dur = reducedMotion ? 0 : 1.1;
      gsap.to(camera.position, { x: home.pos.x, y: home.pos.y, z: home.pos.z, duration: dur, ease: 'power3.inOut' });
      gsap.to(look, { x: home.look.x, y: home.look.y, z: home.look.z, duration: dur, ease: 'power3.inOut' });
      gsap.to(floorMat.uniforms.uFocus, { value: 0, duration: 0.8 });
      if (!reducedMotion) st.vel = 0.0025;
      hideCard();
    }
    // clic a vuoto sulla sezione (fuori dalla card e dalla lista) chiude
    root.addEventListener('click', (e) => {
      if (st.focus < 0 || e.target === canvas || e.target.closest('.fx-form__card, .fx-form__list')) return;
      unfocus();
    });

    // ingresso: i pannelli si costruiscono dal basso uno dopo l'altro
    if (!reducedMotion) {
      ScrollTrigger.create({
        trigger: root, start: 'top 95%', once: true,
        onEnter: () => players.forEach((o, k) => gsap.to([o.uni.uIn, o.mUni.uIn], { value: 1.02, duration: 1.1, delay: 0.1 + k * 0.06, ease: 'power2.inOut' })),
      });
    }

    // ---------- resize e ciclo di render (solo quando la sezione è a schermo) ----------
    function resize() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
    }
    resize();
    window.addEventListener('resize', resize);

    const clock = new THREE.Clock();
    let running = false, raf = 0;
    const tmp = new THREE.Vector3();
    function frame() {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(clock.getDelta(), 0.05);
      if (!reducedMotion) uTime.value += dt;
      if (!st.drag && st.focus < 0) { st.rot += st.vel; st.vel += (0.0025 * (reducedMotion ? 0 : 1) - st.vel) * 0.03; }
      ring.rotation.y = st.rot + st.scroll;
      camera.lookAt(look);
      players.forEach((o) => {
        // ogni pannello guarda la camera (solo rotazione verticale)
        o.holder.getWorldPosition(tmp);
        o.holder.rotation.y = Math.atan2(camera.position.x - tmp.x, camera.position.z - tmp.z) - ring.rotation.y;
        const want = st.focus >= 0 ? (o.i === st.focus ? 1 : 0) : (o.i === hovered ? 1 : 0);
        o.lit += (want - o.lit) * 0.12;
        const dim = st.focus >= 0 && o.i !== st.focus ? 1 : 0;
        o.uni.uDim.value += (dim - o.uni.uDim.value) * 0.08;
        o.uni.uLit.value = o.lit; o.mUni.uLit.value = o.lit; o.mUni.uDim.value = o.uni.uDim.value;
        o.base.material.opacity = 0.25 + o.lit * 0.6;
        o.base.scale.setScalar(1 + o.lit * 0.15);
        o.holder.position.y = o.lit * 0.12;
        o.num.material.opacity = 0.55 + o.lit * 0.45;
      });
      renderer.render(scene, camera);
    }
    const io = new IntersectionObserver(([en]) => {
      if (en.isIntersecting && !running) { running = true; clock.getDelta(); resize(); frame(); }
      else if (!en.isIntersecting && running) { running = false; cancelAnimationFrame(raf); }
    });
    io.observe(canvas);
    return { renderer };
  }
}
