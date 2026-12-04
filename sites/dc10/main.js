// DC-10 Ibiza — "Sotto la pancia dell'aereo".
// Lo scroll è un avvicinamento all'atterraggio: piano sequenza in hero, trimotore 3D procedurale lungo il sentiero
// di discesa (luci di pista che si ricompongono nella sagoma dell'aereo), sala, no phones, foto, serate, atterraggio.
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, autoReveal, boot,
  mediaReady, webglAvailable, noWebGLFallback, isMobile, reducedMotion, dotTexture,
} from './_shared/engine/core.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const finePointer = window.matchMedia('(pointer: fine)').matches && !isMobile;
const RED = 0xff0300;

smoothScroll();

/* ------------------------------------------------------------------ video: sorgente per dispositivo */
const heroVideo = $('.hero video');
const clubVideo = $('.inside video');
[heroVideo, clubVideo].forEach((v) => { v.src = isMobile && v.dataset.mobile ? v.dataset.mobile : v.dataset.src; });

/** Scrub del currentTime: un seek alla volta, solo mentre la sezione è attiva. */
function scrub(video, trigger, start, end) {
  if (reducedMotion) return;
  const st = { t: 0 };
  let live = false;
  const go = () => {
    const d = video.duration || 8;
    gsap.to(st, {
      t: d - 0.06, ease: 'none',
      scrollTrigger: { trigger, start, end, scrub: 0.4, invalidateOnRefresh: true },
    });
    ScrollTrigger.create({ trigger, start: 'top bottom', end: 'bottom top', onToggle: (s) => { live = s.isActive; } });
    gsap.ticker.add(() => {
      if (!live || video.seeking || video.readyState < 2) return;
      if (Math.abs(video.currentTime - st.t) > 1 / 48) video.currentTime = st.t;
    });
  };
  video.pause();
  if (video.readyState >= 1) go(); else video.addEventListener('loadedmetadata', go, { once: true });
}

/* ------------------------------------------------------------------ cursore reticolo + variante touch */
function cursor() {
  if (!finePointer) {
    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;
      const t = document.createElement('div');
      t.className = 'tap';
      t.style.left = `${e.clientX}px`; t.style.top = `${e.clientY}px`;
      document.body.appendChild(t);
      gsap.fromTo(t, { scale: 0.2, opacity: 1 }, { scale: 1.5, opacity: 0, duration: 0.7, ease: 'power2.out', onComplete: () => t.remove() });
    }, { passive: true });
    return;
  }
  const r = document.createElement('div');
  r.className = 'reticle';
  r.innerHTML = '<div class="reticle__ring"></div><div class="reticle__dot"></div><span class="reticle__label"></span>';
  document.body.appendChild(r);
  const label = r.querySelector('.reticle__label');
  const xTo = gsap.quickTo(r, 'x', { duration: 0.22, ease: 'power3' });
  const yTo = gsap.quickTo(r, 'y', { duration: 0.22, ease: 'power3' });
  window.addEventListener('pointermove', (e) => { xTo(e.clientX); yTo(e.clientY); }, { passive: true });
  $$('a, button, [data-tilt]').forEach((el) => {
    el.addEventListener('mouseenter', () => {
      label.textContent = el.dataset.cursor || (el.target === '_blank' ? 'Decolla' : 'Vai');
      r.classList.add('is-hover');
    });
    el.addEventListener('mouseleave', () => r.classList.remove('is-hover'));
  });
  // bottoni magnetici
  $$('[data-magnetic]').forEach((b) => {
    const bx = gsap.quickTo(b, 'x', { duration: 0.6, ease: 'elastic.out(1, .45)' });
    const by = gsap.quickTo(b, 'y', { duration: 0.6, ease: 'elastic.out(1, .45)' });
    b.addEventListener('pointermove', (e) => {
      const rc = b.getBoundingClientRect();
      bx((e.clientX - rc.left - rc.width / 2) * 0.28);
      by((e.clientY - rc.top - rc.height / 2) * 0.4);
    });
    b.addEventListener('pointerleave', () => { bx(0); by(0); });
  });
}
cursor();

/* ------------------------------------------------------------------ stato condiviso con la scena 3D */
const prog = { entry: 0, story: 0, landing: 0 };
const vis = { hero: true, story: false, landing: false };
let stage = null;
const updateStage = () => { if (stage) stage.setActive(vis.hero || vis.story || vis.landing); };

/* ================================================================== 1. PIN (prima di tutto, in ordine di pagina) */

// --- DAL 1989: capitoli + stato 3D
const chapters = $$('.chapter');
const railItems = $$('.story__rail li');
const digits = $('.story__digits');
let chapterIdx = 0;
function scramble(el, to) {
  const chars = '0123456789';
  let n = 0;
  const id = setInterval(() => {
    n++;
    el.textContent = n > 7 ? to : [...to].map((c) => (/\d/.test(c) || Math.random() > 0.5 ? chars[(Math.random() * 10) | 0] : c)).join('');
    if (n > 7) clearInterval(id);
  }, 45);
}
const storyTl = gsap.timeline({
  defaults: { ease: 'none' },
  scrollTrigger: {
    trigger: '#storia', start: 'top top', end: () => `+=${window.innerHeight * 4.4}`,
    pin: true, scrub: 0.6, anticipatePin: 1, invalidateOnRefresh: true,
    onUpdate: (s) => {
      prog.story = s.progress;
      const i = Math.min(3, Math.floor(s.progress * 4 + 0.14));
      if (i !== chapterIdx) {
        chapterIdx = i;
        railItems.forEach((li, k) => li.classList.toggle('is-on', k === i));
        scramble(digits, chapters[i].dataset.year);
      }
    },
    onToggle: (s) => { vis.storyPin = s.isActive; vis.story = vis.storyPin || vis.storyEntry || vis.storyExit; updateStage(); },
  },
});
storyTl.to({}, { duration: 4 }, 0);
chapters.forEach((ch, i) => {
  if (i > 0) storyTl.fromTo(ch, { autoAlpha: 0, yPercent: 14, clipPath: 'inset(0 0 100% 0)' }, { autoAlpha: 1, yPercent: 0, clipPath: 'inset(0 0 0% 0)', duration: 0.14, ease: 'power3.out' }, i - 0.14);
  if (i < chapters.length - 1) storyTl.to(ch, { autoAlpha: 0, yPercent: -10, clipPath: 'inset(0 0 0 0)', duration: 0.1, ease: 'power2.in' }, i + 0.74);
});
storyTl.fromTo('.story__year', { xPercent: 6 }, { xPercent: -6, duration: 4 }, 0);

// --- NO PHONES: le parole si accendono una a una
const copy = $('.nophones__copy');
(function splitWords(el) {
  const walk = (node) => {
    [...node.childNodes].forEach((c) => {
      if (c.nodeType === 3) {
        const frag = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach((w) => {
          if (!w) return;
          if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(' ')); return; }
          const s = document.createElement('span'); s.className = 'nw'; s.textContent = w; frag.appendChild(s);
        });
        c.replaceWith(frag);
      } else if (c.nodeType === 1) walk(c);
    });
  };
  walk(el);
}(copy));
const npTl = gsap.timeline({
  scrollTrigger: { trigger: '#nophones', start: 'top top', end: () => `+=${window.innerHeight * 1.6}`, pin: true, scrub: 0.5, anticipatePin: 1, invalidateOnRefresh: true },
});
// fromTo e non from: con invalidateOnRefresh un from rileggerebbe come arrivo lo stato iniziale (opacità 0)
npTl.fromTo('.nophones__title span:first-child', { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.25, ease: 'power3.out' }, 0)
  .fromTo('.nophones__exp', { x: 60, opacity: 0 }, { x: 0, opacity: 1, duration: 0.25 }, 0.05)
  .to('.nophones__copy .nw', { opacity: 1, stagger: 0.05, duration: 0.1 }, 0.25)
  .fromTo('.nophones__it', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.2 }, '>-0.1')
  .to({}, { duration: 0.25 });

// le due scritte convergono verso il mazzo (verso l'interno, così non escono dallo schermo)
// --- GALLERIA (catalogo 042, z_scroll_gallery): le foto avanzano e decollano sopra la testa
(function zGallery() {
  const pinH = $('.gallery__pin');
  const wrap = $('.gallery__wrap');
  const medias = $$('.gallery__media');
  ScrollTrigger.create({ trigger: pinH, start: 'top top', end: 'bottom bottom', pin: wrap });
  const gap = isMobile ? 22 : 30;
  const n = medias.length;
  gsap.set(medias, { y: gap * (n - 1), z: -gap * (n - 1), zIndex: (i) => n - i });
  const dist = () => (pinH.clientHeight - window.innerHeight) / n;
  medias.forEach((m, i) => {
    const tl = gsap.timeline({
      scrollTrigger: { trigger: pinH, start: () => `top top+=${dist() * i}`, end: () => `bottom bottom+=${dist() * i}`, scrub: 0.5, invalidateOnRefresh: true },
    });
    for (let k = 0; k < n - 1; k++) tl.to(m, { y: `-=${gap}`, z: `+=${gap}`, ease: 'back.inOut(3)' });
    tl.to(m, { yPercent: -85, y: '-55vh', scale: 1.25, rotation: (Math.random() - 0.5) * 46, ease: 'power4.in' });
  });
  gsap.fromTo('.gallery__text p:first-child', { x: 0 }, { x: '3vw', ease: 'none', scrollTrigger: { trigger: pinH, start: 'top top', end: 'bottom bottom', scrub: true } });
  gsap.fromTo('.gallery__text p:last-child', { x: 0 }, { x: '-3vw', ease: 'none', scrollTrigger: { trigger: pinH, start: 'top top', end: 'bottom bottom', scrub: true } });
}());

/* ================================================================== 2. HERO */
const hero = $('#hero');
scrub(heroVideo, hero, 'top top', () => `+=${(hero.offsetHeight - window.innerHeight) * 0.74}`);
const heroTl = gsap.timeline({
  defaults: { ease: 'none' },
  scrollTrigger: {
    trigger: hero, start: 'top top', end: 'bottom bottom', scrub: 0.5,
  },
});
heroTl
  .to('.hero__cue', { autoAlpha: 0, duration: 0.04 }, 0)
  .to('.hero .kicker', { autoAlpha: 0, y: -30, duration: 0.15 }, 0.04)
  .to('.ht--a .ht__in', { xPercent: -70, duration: 0.34, ease: 'power2.in' }, 0.02)
  .to('.ht--b .ht__in', { xPercent: 80, duration: 0.34, ease: 'power2.in' }, 0.05)
  .to('.ht--c .ht__in', { xPercent: -90, duration: 0.34, ease: 'power2.in' }, 0.08)
  .to('.hero__title', { autoAlpha: 0, duration: 0.08 }, 0.34)
  .fromTo('.hero__quote', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.07, ease: 'power2.out' }, 0.45)
  .to('.hero__quote', { autoAlpha: 0, y: -40, duration: 0.06, ease: 'power2.in' }, 0.67)
  // zoom-through: l'iride si chiude sul carrello, resta il buio dove nasce il 3D
  .fromTo('.hero__media', { clipPath: 'circle(80% at 50% 42%)' }, { clipPath: 'circle(0% at 50% 42%)', duration: 0.24, ease: 'power2.in' }, 0.76)
  .fromTo('.hero__media .bg-video', { scale: 1 }, { scale: 1.4, duration: 0.24, ease: 'power2.in' }, 0.76);
ScrollTrigger.create({ trigger: hero, start: 'top bottom', end: 'bottom top', onToggle: (s) => { vis.hero = s.isActive; updateStage(); } });

/* ================================================================== 3. ingresso/uscita della storia (per il 3D) */
ScrollTrigger.create({
  trigger: '#storia', start: 'top bottom', end: 'top top',
  onUpdate: (s) => { prog.entry = s.progress; },
  onToggle: (s) => { vis.storyEntry = s.isActive; vis.story = vis.storyPin || vis.storyEntry || vis.storyExit; updateStage(); },
});

/* ================================================================== 4. IN SALA */
const inside = $('#dentro');
ScrollTrigger.create({
  trigger: inside, start: 'top bottom', end: 'top top',
  onToggle: (s) => { vis.storyExit = s.isActive; vis.story = vis.storyPin || vis.storyEntry || vis.storyExit; updateStage(); },
});
ScrollTrigger.create({ trigger: inside, start: 'top 300%', once: true, onEnter: () => { clubVideo.preload = 'auto'; clubVideo.load(); } });
gsap.fromTo('.inside__wipe', { scaleY: 1 }, { scaleY: 0, ease: 'power2.inOut', scrollTrigger: { trigger: inside, start: 'top 45%', end: 'top -25%', scrub: 0.4 } });
scrub(clubVideo, inside, 'top top', () => `+=${(inside.offsetHeight - window.innerHeight) * 0.72}`);
const words = $$('.iw');
const insideTl = gsap.timeline({
  defaults: { ease: 'none' },
  scrollTrigger: { trigger: inside, start: 'top -25%', end: 'bottom bottom', scrub: 0.4 },
});
words.forEach((w, i) => {
  const at = i * 0.13;
  insideTl.fromTo(w, { autoAlpha: 0, scale: 1.25 }, { autoAlpha: 1, scale: 1, duration: 0.03, ease: 'power3.out' }, at);
  if (i < words.length - 1) insideTl.to(w, { autoAlpha: 0, scale: 0.92, duration: 0.02 }, at + 0.11);
});
insideTl.fromTo('.inside__caption', { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.05 }, 0.02)
  .to('.inside__caption', { autoAlpha: 0, duration: 0.04 }, 0.7)
  // spegnimento da vecchio schermo: la sala collassa in una riga e sparisce → no phones
  .to('.inside__screen', { scaleY: 0.004, duration: 0.13, ease: 'power3.in' }, 0.76)
  .to('.inside__line', { opacity: 1, scaleX: 1, duration: 0.01 }, 0.88)
  .to('.inside__line', { scaleX: 0, duration: 0.08, ease: 'power3.in' }, 0.9)
  .to('.inside__screen', { autoAlpha: 0, duration: 0.01 }, 0.9)
  .to('.inside__line', { opacity: 0, duration: 0.02 }, 0.98);

/* ================================================================== 5. BANDA (catalogo 024, opposing marquee) */
(function band() {
  const plane = '<img src="media/brand/dc10-plane.png" alt="" width="434" height="158">';
  const a = ['DC-10 Ibiza', 'Since 1989', 'Raw beats', 'Pure essence'];
  const b = ['No filters', 'No compromises', 'Just music', 'Sweat', 'Madness'];
  const fill = (row, list) => { row.innerHTML = Array(3).fill(list.map((t) => `<span>${t} ${plane}</span>`).join('')).join(''); };
  fill($('.band__row--a'), a);
  fill($('.band__row--b'), b);
  gsap.fromTo('.band__row--a', { xPercent: 0 }, { xPercent: -33.333, ease: 'none', scrollTrigger: { trigger: '.band', start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
  gsap.fromTo('.band__row--b', { xPercent: -33.333 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: '.band', start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
}());

/* ================================================================== 6. SERATE: tilt col mouse, variante a scroll su touch */
$$('[data-tilt]').forEach((card) => {
  if (finePointer) {
    const rx = gsap.quickTo(card, 'rotationX', { duration: 0.6, ease: 'power3' });
    const ry = gsap.quickTo(card, 'rotationY', { duration: 0.6, ease: 'power3' });
    card.addEventListener('pointermove', (e) => {
      const rc = card.getBoundingClientRect();
      ry(((e.clientX - rc.left) / rc.width - 0.5) * 14);
      rx(-((e.clientY - rc.top) / rc.height - 0.5) * 14);
    });
    card.addEventListener('pointerleave', () => { rx(0); ry(0); });
  } else {
    gsap.fromTo(card, { rotationX: 12 }, { rotationX: -6, ease: 'none', scrollTrigger: { trigger: card, start: 'top bottom', end: 'bottom top', scrub: true } });
  }
});
gsap.from('.night', { y: 80, opacity: 0, duration: 1, stagger: 0.12, ease: 'power3.out', scrollTrigger: { trigger: '.nights__cards', start: 'top 85%' } });

/* ================================================================== 7. ATTERRAGGIO */
ScrollTrigger.create({
  trigger: '#atterraggio', start: 'top 130%', end: 'bottom top',
  onUpdate: (s) => { prog.landing = s.progress; },
  onToggle: (s) => { vis.landing = s.isActive; updateStage(); },
});
gsap.from('.landing__title span', { yPercent: 105, opacity: 0, duration: 1.1, stagger: 0.09, ease: 'expo.out', scrollTrigger: { trigger: '.landing__title', start: 'top 85%' } });
gsap.from('.landing__cta .btn, .landing__info > div', { y: 40, opacity: 0, duration: 0.9, stagger: 0.07, ease: 'power3.out', scrollTrigger: { trigger: '.landing__cta', start: 'top 92%' } });

autoReveal();

/* ================================================================== 8. HUD + nav attiva */
(function hud() {
  const phase = $('.hud__phase');
  const ticks = $('.hud__ticks');
  const papi = $$('.hud__papi i');
  const links = $$('.nav__links a');
  gsap.to(ticks, { yPercent: -50, ease: 'none', scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 0.3 } });
  ScrollTrigger.create({
    trigger: document.body, start: 'top top', end: 'bottom bottom',
    onUpdate: (s) => { const red = Math.min(4, Math.round(s.progress * 4.4)); papi.forEach((p, i) => p.classList.toggle('is-red', i < red)); },
  });
  $$('[data-phase]').forEach((sec) => {
    ScrollTrigger.create({
      trigger: sec, start: 'top 55%', end: 'bottom 55%',
      onToggle: (s) => {
        if (!s.isActive) return;
        phase.textContent = sec.dataset.phase;
        links.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === `#${sec.id}`));
      },
    });
  });
}());

/* ================================================================== 9. SCENA 3D: trimotore procedurale */
function buildScene() {
  stage = createStage({ fov: 40, cameraPosition: [0, 0, 14], exposure: 1.05, far: 400 });
  const { scene, camera, renderer } = stage;
  scene.fog = new THREE.FogExp2(0x050303, 0.012);

  // --- ambiente riflesso: strisce di neon rosso e un tramonto basso, per il metallo scuro
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = new THREE.Scene();
  const strip = (w, h, c, p) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
    m.position.set(...p); m.lookAt(0, 0, 0); env.add(m);
  };
  strip(30, 1.2, new THREE.Color(5, 0.12, 0.02), [0, 9, -6]);
  strip(30, 0.7, new THREE.Color(4, 0.1, 0.02), [-8, 6, 8]);
  strip(2, 16, new THREE.Color(3, 0.08, 0.02), [10, 2, 0]);
  strip(40, 5, new THREE.Color(2.2, 0.7, 0.25), [0, -8, -12]);
  strip(12, 6, new THREE.Color(0.25, 0.22, 0.3), [0, 12, 8]);
  const envMap = pmrem.fromScene(env, 0.03).texture;

  scene.add(new THREE.HemisphereLight(0x5a4650, 0x120202, 0.6));
  const key = new THREE.DirectionalLight(0xffb07a, 1.6); key.position.set(-6, -4, -10); scene.add(key);
  const rim = new THREE.PointLight(RED, 30, 30, 1.6); rim.position.set(0, -4, 3); scene.add(rim);

  // --- materiali
  const metal = new THREE.MeshStandardMaterial({ color: 0x18171b, metalness: 0.92, roughness: 0.28, envMap, envMapIntensity: 1.3, transparent: true });
  const wireMat = new THREE.LineBasicMaterial({ color: RED, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  const plane = new THREE.Group();
  scene.add(plane);

  const part = (geo, { sample = true, edges = 1, mat = metal } = {}) => {
    const m = new THREE.Mesh(geo, mat);
    m.userData.sample = sample;
    if (edges) m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, edges), wireMat));
    return m;
  };

  // fusoliera (tornio): la coda va verso +Z, il muso verso -Z
  const prof = [[0, -5.25], [0.12, -5.15], [0.26, -4.75], [0.4, -4.05], [0.52, -3.1], [0.56, -2.1], [0.56, -0.6], [0.56, 1.2], [0.56, 2.8], [0.54, 3.5], [0.48, 4.1], [0.38, 4.6], [0.24, 4.95], [0, 5.15]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  const fusGeo = new THREE.LatheGeometry(prof, 22);
  fusGeo.rotateX(-Math.PI / 2);
  plane.add(part(fusGeo, { edges: 1 }));

  // ali a freccia (estruse), un filo di diedro
  const wing = (s) => {
    const sh = new THREE.Shape();
    const pts = [[0.4, -1.0], [5.6, 1.9], [5.6, 2.5], [2.2, 1.15], [0.4, 1.5]];
    pts.forEach(([x, y], i) => (i ? sh.lineTo(x * s, y) : sh.moveTo(x * s, y)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 1 });
    g.rotateX(Math.PI / 2);
    const m = part(g, { edges: 20 });
    m.position.y = -0.3; m.rotation.z = 0.06 * s;
    return m;
  };
  plane.add(wing(1), wing(-1));

  // piani di coda orizzontali
  const stab = (s) => {
    const sh = new THREE.Shape();
    [[0.25, 3.9], [2.3, 4.75], [2.3, 5.05], [0.25, 4.95]].forEach(([x, y], i) => (i ? sh.lineTo(x * s, y) : sh.moveTo(x * s, y)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: false });
    g.rotateX(Math.PI / 2);
    const m = part(g, { edges: 20 }); m.position.y = 0.16; m.rotation.z = 0.08 * s;
    return m;
  };
  plane.add(stab(1), stab(-1));

  // deriva, sopra il terzo motore (la firma del DC-10)
  const finSh = new THREE.Shape();
  [[3.55, 1.0], [4.55, 2.85], [5.1, 2.85], [4.95, 1.0]].forEach(([x, y], i) => (i ? finSh.lineTo(x, y) : finSh.moveTo(x, y)));
  const finGeo = new THREE.ExtrudeGeometry(finSh, { depth: 0.08, bevelEnabled: false });
  finGeo.rotateY(-Math.PI / 2); finGeo.translate(0.04, 0, 0);
  plane.add(part(finGeo, { edges: 20 }));

  // gondole motore + anello della presa d'aria al neon
  const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.06, 0.02), transparent: true, toneMapped: false });
  const engine = (x, y, z, len) => {
    const g = new THREE.Group();
    const nac = new THREE.CylinderGeometry(0.3, 0.25, len, 20, 1, true); nac.rotateX(Math.PI / 2);
    g.add(part(nac, { edges: 1 }));
    const core = new THREE.CylinderGeometry(0.14, 0.08, len * 0.4, 12); core.rotateX(Math.PI / 2); core.translate(0, 0, len * 0.55);
    g.add(part(core, { edges: 0 }));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.025, 8, 32), ringMat);
    ring.position.z = -len / 2; g.add(ring);
    g.position.set(x, y, z);
    return g;
  };
  plane.add(engine(2.1, -0.82, -0.55, 1.5), engine(-2.1, -0.82, -0.55, 1.5), engine(0, 0.72, 4.0, 1.6));
  const pyl = (x) => { const m = part(new THREE.BoxGeometry(0.08, 0.22, 1.0), { edges: 20 }); m.position.set(x, -0.46, -0.2); return m; };
  plane.add(pyl(2.1), pyl(-2.1));
  const fair = part(new THREE.BoxGeometry(0.14, 0.3, 1.3), { edges: 20 }); fair.position.set(0, 0.42, 4.0); plane.add(fair);

  // carrello: tre gambe con ruote, si apre tra 1989 e 1999
  const gearMat = new THREE.MeshStandardMaterial({ color: 0x0c0c0e, metalness: 0.6, roughness: 0.5, envMap });
  const leg = (h, wheels) => {
    const pivot = new THREE.Group();
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, h, 8), gearMat); strut.position.y = -h / 2; pivot.add(strut);
    wheels.forEach(([wx, wz]) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 16), gearMat);
      w.rotation.z = Math.PI / 2; w.position.set(wx, -h, wz); pivot.add(w);
    });
    return pivot;
  };
  const gearR = leg(0.85, [[0.11, 0.2], [-0.11, 0.2], [0.11, -0.2], [-0.11, -0.2]]); gearR.position.set(1.0, -0.42, 0.75);
  const gearL = leg(0.85, [[0.11, 0.2], [-0.11, 0.2], [0.11, -0.2], [-0.11, -0.2]]); gearL.position.set(-1.0, -0.42, 0.75);
  const gearN = leg(0.62, [[0.09, 0], [-0.09, 0]]); gearN.position.set(0, -0.48, -3.8);
  plane.add(gearR, gearL, gearN);

  // luci di navigazione e di atterraggio
  const glow = (color, scale) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture(), color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }));
    s.scale.setScalar(scale); return s;
  };
  const navR = glow(new THREE.Color(0.2, 2, 0.5), 0.9); navR.position.set(5.6, 0.02, 2.2);
  const navL = glow(new THREE.Color(3, 0.1, 0.05), 0.9); navL.position.set(-5.6, 0.02, 2.2);
  const strobe = glow(new THREE.Color(3, 3, 3), 1.2); strobe.position.set(0, 0.15, 5.3);
  const beaconT = glow(new THREE.Color(3, 0.1, 0.05), 0.8); beaconT.position.set(0, 0.6, -0.4);
  const beaconB = glow(new THREE.Color(3, 0.1, 0.05), 0.8); beaconB.position.set(0, -0.6, 0.3);
  plane.add(navR, navL, strobe, beaconT, beaconB);
  const landingLights = [[0.95, -0.36, -0.95], [-0.95, -0.36, -0.95], [0, -0.75, -3.85]].map((p) => {
    const g = glow(new THREE.Color(3, 2.6, 2.1), 1.6); g.position.set(...p); plane.add(g); return g;
  });
  // coni di luce (volumetrici finti)
  const coneMat = new THREE.ShaderMaterial({
    uniforms: { uI: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'varying vec2 vUv; uniform float uI; void main(){ float a = pow(vUv.y, 2.2) * uI * 0.16; gl_FragColor = vec4(vec3(1.0,0.86,0.7) * a, a); }',
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const coneGeo = new THREE.ConeGeometry(1.5, 11, 24, 1, true);
  coneGeo.translate(0, -5.5, 0); coneGeo.rotateX(-Math.PI / 2 - 0.12);
  [[0.95, -0.36, -0.95], [-0.95, -0.36, -0.95]].forEach((p) => { const c = new THREE.Mesh(coneGeo, coneMat); c.position.set(...p); plane.add(c); });

  // --- particelle: luci di pista ↔ sagoma dell'aereo (morph)
  const N = isMobile ? 1700 : 5200;
  const aPlane = samplePlane(plane, N);
  const aRun = new Float32Array(N * 3);
  const aCol = new Float32Array(N * 3);
  const aSeed = new Float32Array(N);
  const RUN_L = 150, RUN_MIN = -105;
  let k = 0;
  const put = (x, y, z, c) => { if (k >= N) return; aRun.set([x, y, z], k * 3); aCol.set(c, k * 3); aSeed[k] = Math.random(); k++; };
  const WARM = [1, 0.78, 0.5], WHITE = [1, 0.95, 0.9], REDC = [1, 0.06, 0.02], AMBER = [1, 0.45, 0.12];
  for (let z = RUN_MIN; z < RUN_MIN + RUN_L; z += 2.4) { put(3.3, 0, z, WARM); put(-3.3, 0, z, WARM); }
  for (let z = RUN_MIN; z < RUN_MIN + RUN_L; z += 3.2) put(0, 0, z, WHITE);
  for (let z = -100; z < -70; z += 5) for (let x = -2.4; x <= 2.4; x += 0.8) put(x, 0, z, Math.abs(x) > 1.5 ? REDC : WHITE);
  for (let z = -66; z < -46; z += 4) [-2.2, -1.6, 1.6, 2.2].forEach((x) => put(x, 0, z, WHITE));
  while (k < N) {
    const side = Math.random() > 0.5 ? 1 : -1;
    put(side * (7 + Math.random() ** 1.6 * 70), 0, RUN_MIN + Math.random() * RUN_L, Math.random() > 0.55 ? AMBER : REDC);
  }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(aRun.slice(), 3));
  pg.setAttribute('aRun', new THREE.BufferAttribute(aRun, 3));
  pg.setAttribute('aPlane', new THREE.BufferAttribute(aPlane, 3));
  pg.setAttribute('aCol', new THREE.BufferAttribute(aCol, 3));
  pg.setAttribute('aSeed', new THREE.BufferAttribute(aSeed, 1));
  const pm = new THREE.ShaderMaterial({
    uniforms: {
      uMix: { value: 0 }, uTime: { value: 0 }, uFlow: { value: 0 }, uGround: { value: -12 },
      uRun: { value: 0 }, uDots: { value: 1 }, uScale: { value: 1 }, uPlaneM: { value: new THREE.Matrix4() },
      uL: { value: RUN_L }, uMin: { value: RUN_MIN },
    },
    vertexShader: /* glsl */`
      attribute vec3 aRun; attribute vec3 aPlane; attribute vec3 aCol; attribute float aSeed;
      uniform float uMix, uTime, uFlow, uGround, uRun, uDots, uScale, uL, uMin; uniform mat4 uPlaneM;
      varying vec3 vC; varying float vA;
      void main(){
        vec3 r = aRun; r.z = mod(r.z + uFlow - uMin, uL) + uMin; r.y += uGround;
        vec3 p = (uPlaneM * vec4(aPlane, 1.0)).xyz;
        float m = clamp(uMix * 1.7 - aSeed * 0.7, 0.0, 1.0); m = m * m * (3.0 - 2.0 * m);
        vec3 pos = mix(r, p, m);
        pos.y += sin(m * 3.14159) * (1.5 + aSeed * 5.0);
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mv;
        float tw = 0.7 + 0.3 * sin(uTime * 2.5 + aSeed * 50.0);
        gl_PointSize = mix(0.16, 0.06, m) * tw * uScale / max(0.5, -mv.z);
        vC = mix(aCol, vec3(1.0, 0.1, 0.03), m);
        float fade = smoothstep(150.0, 40.0, -mv.z);
        vA = mix(uRun, uDots, m) * fade;
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vC; varying float vA;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(vC * (0.6 + a * 1.6), a * vA);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(pg, pm);
  points.frustumCulled = false;
  scene.add(points);

  // --- griglia del terreno che scorre (sentiero di discesa)
  const grid = new THREE.GridHelper(240, 60, RED, 0x3a0603);
  grid.material.transparent = true; grid.material.opacity = 0.35; grid.material.depthWrite = false;
  scene.add(grid);

  // --- polvere/luci calde sopra il video dell'hero
  const DN = isMobile ? 260 : 800;
  const dpos = new Float32Array(DN * 3); const dseed = new Float32Array(DN);
  for (let i = 0; i < DN; i++) { dpos.set([(Math.random() - 0.5) * 26, (Math.random() - 0.5) * 16, Math.random() * 26 - 12], i * 3); dseed[i] = Math.random(); }
  const dg = new THREE.BufferGeometry();
  dg.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  dg.setAttribute('aSeed', new THREE.BufferAttribute(dseed, 1));
  const dm = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uA: { value: 1 }, uScale: { value: 1 }, uSpeed: { value: 0 } },
    vertexShader: /* glsl */`
      attribute float aSeed; uniform float uTime, uScale, uSpeed; varying float vS;
      void main(){
        vec3 p = position;
        p.z = mod(p.z + 12.0 + uSpeed + uTime * (0.3 + aSeed * 0.5), 26.0) - 12.0;
        p.x += sin(uTime * 0.4 + aSeed * 30.0) * 0.4; p.y += cos(uTime * 0.3 + aSeed * 20.0) * 0.3;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = (0.03 + aSeed * 0.06) * uScale / max(0.3, -mv.z); vS = aSeed;
      }`,
    fragmentShader: /* glsl */`
      uniform float uA; varying float vS;
      void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d) * uA * (0.35 + vS * 0.65);
        gl_FragColor = vec4(mix(vec3(1.0, 0.5, 0.2), vec3(1.0, 0.08, 0.02), vS) * a, a); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const dust = new THREE.Points(dg, dm); dust.frustumCulled = false; scene.add(dust);

  // --- fotogrammi chiave della regia 3D (T: -1 hero · 0..4 capitoli · 5 atterraggio finale)
  const K = {
    '-1': { cx: 0, cy: 0, cz: 14, lx: 0, ly: 0, lz: 0, px: 0, py: 40, pz: -30, pitch: 0, roll: 0, mix: 0, wire: 0, solid: 0, dots: 0, run: 0, dust: 1, ground: -16, gear: 0, lights: 0, flow: 0.4 },
    0: { cx: 7.5, cy: -2.8, cz: -14, lx: 0, ly: -0.6, lz: -1, px: 0, py: 0, pz: 0, pitch: 0.06, roll: 0.14, mix: 0, wire: 0, solid: 0, dots: 0.9, run: 1, dust: 0.2, ground: -12, gear: 0, lights: 0, flow: 0.6 },
    1: { cx: 9.5, cy: -1.5, cz: -6.5, lx: 0, ly: 0, lz: 0, px: 0, py: 0, pz: 0, pitch: 0.05, roll: 0.05, mix: 1, wire: 1, solid: 0.35, dots: 0.75, run: 0.8, dust: 0.15, ground: -11, gear: 0, lights: 0.25, flow: 0.8 },
    2: { cx: 13, cy: 0.3, cz: 2.5, lx: 0, ly: -0.2, lz: 0.5, px: 0, py: 0, pz: 0, pitch: 0.04, roll: 0, mix: 1, wire: 0.3, solid: 1, dots: 0.12, run: 0.8, dust: 0.1, ground: -8.5, gear: 1, lights: 1, flow: 1.2 },
    3: { cx: 0.6, cy: -5.8, cz: 3.2, lx: 0, ly: 0.6, lz: -3, px: 0, py: 0, pz: -1, pitch: 0.03, roll: 0, mix: 1, wire: 0.22, solid: 1, dots: 0.08, run: 1, dust: 0.1, ground: -7, gear: 1, lights: 1, flow: 2.4 },
    4: { cx: 2.6, cy: -0.85, cz: 13, lx: 0, ly: -1.1, lz: -8, px: 0, py: 0, pz: -3, pitch: 0.08, roll: 0, mix: 1, wire: 0.2, solid: 1, dots: 0.06, run: 1, dust: 0.05, ground: -1.46, gear: 1, lights: 1, flow: 7 },
    5: { cx: 5.5, cy: -0.3, cz: 17, lx: -2.2, ly: -2.1, lz: -3, px: 0, py: 0, pz: -2, pitch: 0, roll: 0, mix: 1, wire: 0.35, solid: 1, dots: 0.05, run: 1, dust: 0.2, ground: -1.46, gear: 1, lights: 1, flow: 2.6 },
  };
  const keys = Object.keys(K[0]);
  const S = { ...K['-1'] };
  const target = { ...S };
  const ease = (t) => t * t * (3 - 2 * t);
  function sample(T) {
    const a = Math.max(-1, Math.min(5, Math.floor(T)));
    const b = Math.min(5, a + 1);
    const f = ease(Math.max(0, Math.min(1, T - a)));
    const A = K[a], B = K[b];
    keys.forEach((kk) => { target[kk] = A[kk] + (B[kk] - A[kk]) * f; });
  }

  const look = new THREE.Vector3();
  let flowPos = 0;
  const onResize = () => {
    const sc = renderer.getPixelRatio() * window.innerHeight * 0.5;
    pm.uniforms.uScale.value = sc; dm.uniforms.uScale.value = sc;
  };
  onResize(); stage.onResize(onResize);

  stage.onFrame((t, dt, ptr) => {
    let T;
    if (prog.landing > 0) T = 4 + Math.min(1, prog.landing * 1.6);
    else if (prog.story > 0) T = prog.story * 4;
    else T = prog.entry - 1;
    sample(T);
    const lerp = 1 - Math.exp(-dt * 5);
    keys.forEach((kk) => { S[kk] += (target[kk] - S[kk]) * lerp; });

    // aereo
    const airborne = Math.min(1, Math.max(0, (-S.ground - 2.5) / 3));
    plane.position.set(S.px, S.py + Math.sin(t * 0.9) * 0.06 * airborne, S.pz);
    plane.rotation.set(S.pitch + Math.sin(t * 0.7) * 0.01 * airborne, 0, S.roll + Math.sin(t * 0.5) * 0.02 * airborne);
    plane.visible = S.solid > 0.01 || S.wire > 0.01;
    metal.opacity = S.solid; metal.depthWrite = S.solid > 0.95; metal.visible = S.solid > 0.01;
    wireMat.opacity = S.wire * 0.85;
    ringMat.opacity = Math.max(S.wire, S.solid);
    const g = S.gear;
    gearR.rotation.z = -Math.PI / 2 * (1 - g); gearL.rotation.z = Math.PI / 2 * (1 - g); gearN.rotation.x = Math.PI / 2 * (1 - g);
    [gearR, gearL, gearN].forEach((p) => { p.visible = g > 0.03 && S.solid > 0.05; });
    const on = Math.max(S.wire, S.solid);
    navR.material.opacity = on; navL.material.opacity = on;
    strobe.material.opacity = on * ((t % 1.3) < 0.07 ? 1 : 0);
    const bc = on * (0.25 + 0.75 * Math.max(0, Math.sin(t * 4.2)) ** 6);
    beaconT.material.opacity = bc; beaconB.material.opacity = bc;
    landingLights.forEach((l) => { l.material.opacity = S.lights; });
    coneMat.uniforms.uI.value = S.lights * S.solid;
    rim.intensity = 12 + 30 * S.solid;

    // pista e particelle
    flowPos += S.flow * dt * 6;
    plane.updateMatrixWorld();
    pm.uniforms.uPlaneM.value.copy(plane.matrixWorld);
    pm.uniforms.uMix.value = S.mix;
    pm.uniforms.uTime.value = t;
    pm.uniforms.uFlow.value = flowPos;
    pm.uniforms.uGround.value = S.ground;
    pm.uniforms.uRun.value = S.run;
    pm.uniforms.uDots.value = S.dots;
    points.visible = S.run > 0.01 || S.dots * S.mix > 0.01;
    grid.position.set(0, S.ground - 0.01, (flowPos % 4));
    grid.material.opacity = 0.3 * S.run;
    grid.visible = S.run > 0.01;

    dm.uniforms.uTime.value = t;
    dm.uniforms.uA.value = S.dust;
    dm.uniforms.uSpeed.value = prog.entry * 10;
    dust.visible = S.dust > 0.01;

    // camera: sul verticale si allontana per far stare l'aereo nell'inquadratura
    const portrait = camera.aspect < 1 ? 1.75 : 1;
    look.set(S.lx, S.ly, S.lz);
    camera.position.set(
      S.lx + (S.cx - S.lx) * portrait + ptr.sx * 0.9,
      S.ly + (S.cy - S.ly) * portrait + ptr.sy * 0.6,
      S.lz + (S.cz - S.lz) * portrait,
    );
    camera.lookAt(look);
  });
  updateStage();
}

/** Campiona punti sulla superficie dell'aereo (pesati per area), nello spazio locale del gruppo. */
function samplePlane(group, count) {
  group.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const tris = []; let total = 0;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  group.traverse((o) => {
    if (!o.isMesh || !o.userData.sample) return;
    const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    const pos = o.geometry.attributes.position; const idx = o.geometry.index;
    const n = idx ? idx.count : pos.count;
    for (let i = 0; i < n; i += 3) {
      a.fromBufferAttribute(pos, idx ? idx.getX(i) : i).applyMatrix4(m);
      b.fromBufferAttribute(pos, idx ? idx.getX(i + 1) : i + 1).applyMatrix4(m);
      c.fromBufferAttribute(pos, idx ? idx.getX(i + 2) : i + 2).applyMatrix4(m);
      const area = e1.subVectors(b, a).cross(e2.subVectors(c, a)).length() * 0.5;
      if (area < 1e-6) continue;
      total += area;
      tris.push([a.clone(), b.clone(), c.clone(), total]);
    }
  });
  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = Math.random() * total;
    let lo = 0, hi = tris.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (tris[mid][3] < r) lo = mid + 1; else hi = mid; }
    const [A, B, C] = tris[lo];
    let u = Math.random(), v = Math.random();
    if (u + v > 1) { u = 1 - u; v = 1 - v; }
    out[i * 3] = A.x + (B.x - A.x) * u + (C.x - A.x) * v;
    out[i * 3 + 1] = A.y + (B.y - A.y) * u + (C.y - A.y) * v;
    out[i * 3 + 2] = A.z + (B.z - A.z) * u + (C.z - A.z) * v;
  }
  return out;
}

if (webglAvailable()) buildScene(); else noWebGLFallback();

/* ================================================================== 10. LOADER e ingresso dell'hero (effetto entro 2 s) */
const loaderPlane = $('.loader__plane');
const critical = [mediaReady(heroVideo), document.fonts ? document.fonts.ready : Promise.resolve()];
let done = 0;
critical.forEach((p) => Promise.resolve(p).finally(() => { done++; if (loaderPlane) loaderPlane.style.left = `${(done / critical.length) * 100}%`; }));
boot([mediaReady(heroVideo)], {
  onReady: () => {
    gsap.timeline({ delay: 0.35 })
      .from('.ht__in', { yPercent: 110, duration: 1.1, stagger: 0.09, ease: 'expo.out' }, 0)
      .from('.hero .kicker span', { y: 20, opacity: 0, duration: 0.7, stagger: 0.06, ease: 'power3.out' }, 0.2)
      .from('.hero__media .bg-video', { scale: 1.12, duration: 2.2, ease: 'power2.out' }, 0)
      .from('.hero__cue', { opacity: 0, duration: 0.6 }, 0.8)
      .from('.nav', { yPercent: -100, duration: 0.8, ease: 'power3.out' }, 0.3);
  },
});
