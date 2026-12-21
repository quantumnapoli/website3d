// THE LEGEND OF SANTA — la regia. Un solo mondo Three.js, sei tratti di timeline guidati dallo scroll,
// soste interattive, voce narrante in sottotitoli, suono sintetizzato.
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, boot, webglAvailable, isMobile, reducedMotion,
} from './_shared/engine/core.js';
import { createSky, createSnow, glowSprite, shared, V, smooth } from './world.js';
import { buildLight } from './act-light.js';
import { buildLegend } from './act-legend.js';
import { buildIcon } from './act-icon.js';
import { buildNorth } from './act-north.js';
import { buildNight } from './act-night.js';
import { buildEpilogue } from './act-epilogue.js';
import { createSound } from './sound.js';
import { createPipeline, makeEnvironment } from './render.js';
import { ACTS, LINES, GATES, SECRETS, UI } from './story.js';

const params = new URLSearchParams(location.search);
const root = document.documentElement;
let lang = params.get('lang') === 'en' ? 'en' : 'it';
const $ = (s) => document.querySelector(s);

// ---------------------------------------------------------------- fallback leggibile
function buildFallback() {
  const box = $('#fallbackText');
  box.innerHTML = '';
  ACTS.forEach((a, i) => {
    const h = document.createElement('h3'); h.textContent = `${a.n ? a.n + ' · ' : ''}${a[lang]}`; box.appendChild(h);
    LINES.filter((l) => l.act === i).forEach((l) => { const p = document.createElement('p'); p.textContent = l[lang]; box.appendChild(p); });
  });
  const end = document.createElement('p'); end.innerHTML = `<em>The legend never ends.</em> — ${UI[lang].credit} <strong>Two Buttons</strong>`; box.appendChild(end);
}
if (!webglAvailable() || reducedMotion || params.has('testo')) {
  root.classList.add('is-fallback');
  buildFallback();
  boot([]);
} else {
  run();
}

function run() {
  const sound = createSound();
  const variant = params.get('santa') === 'light' ? 'light' : 'figure';
  const gatesOn = params.has('gates') || !(navigator.webdriver || params.has('nogates'));

  // ---------------------------------------------------------------- stage
  const stage = createStage({ fov: 42, near: 0.05, far: 900, cameraPosition: [0, 1.75, 7.5], clearAlpha: 1, clearColor: 0x04060d, dprMax: 1.5 });
  const { scene, camera, renderer, pointer } = stage;
  scene.fog = new THREE.FogExp2(0x0f1d3d, 0.02);
  const hemi = new THREE.HemisphereLight(0x6d82b8, 0x1a2238, 0.6); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffc58a, 0); scene.add(sun, sun.target);
  // ombre morbide dal sole/luna, che segue la camera; pipeline in HDR con bloom e color grading
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  sun.castShadow = true; sun.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 160 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
  const pipeline = createPipeline(renderer, scene, camera, { mobile: isMobile });
  stage.setActive(false); // il render lo fa la pipeline, in fondo al frame
  stage.onResize((w, h) => pipeline.resize(w, h));
  // due ambienti generati: notte di neve e alba mediterranea
  const envTex = {
    night: makeEnvironment(renderer, { top: 0x050a1c, mid: 0x1a2a52, bot: 0x0b1220, sun: V(-0.4, 0.5, -1), sunColor: 0xaec4ff, sunPower: 3 }),
    dawn: makeEnvironment(renderer, { top: 0x6f8fc4, mid: 0xf2c79a, bot: 0x6a5a4a, sun: V(0.7, 0.25, -1), sunColor: 0xffd9a0, sunPower: 9 }),
  };
  scene.environment = envTex.night;
  const sky = createSky(); scene.add(sky.mesh);
  const snow = createSnow(isMobile ? 1200 : 2600); scene.add(snow.points);

  // la luce guida: un nucleo, un alone, una luce vera, e una sfera invisibile più grande per toccarla
  const guide = { pos: V(0, 1.7, -16), color: new THREE.Color(0xffd08a), size: 1, power: 1, visible: false, pulse: 0 };
  const gCore = glowSprite(0xffffff, 0.5, 1);
  const gHalo = glowSprite(0xffd08a, 3, 0.55);
  const gLight = new THREE.PointLight(0xffd08a, 0, 26, 1.6);
  const gHit = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  scene.add(gCore, gHalo, gLight, gHit);
  guide.core = gHit;

  // ---------------------------------------------------------------- picking (soste e segreti)
  const picks = [];
  const pick = { register: (get, fn, opt = {}) => picks.push({ get, fn, hover: !!opt.hover }) };
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const objectsOf = (p) => [].concat(p.get()).filter(Boolean);
  function pickAt(x, y, click) {
    ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    for (const p of picks) {
      const objs = objectsOf(p);
      if (!objs.some((o) => o.visible !== false)) continue;
      if (ray.intersectObjects(objs, true).length) {
        if (!click) return p.hover || p === picks[0];
        if (p.fn()) return true;
      }
    }
    return false;
  }

  // ---------------------------------------------------------------- contesto per gli atti
  const ctx = {
    scene, camera, mobile: isMobile, variant, sound, guide, pick, act: 0,
    release: (key) => releaseGate(key),
    showSecret: (key) => {
      const el = $('#secret');
      el.textContent = SECRETS[key][lang];
      el.classList.add('is-on');
      clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('is-on'), 3800);
    },
  };
  const acts = [buildLight(ctx), buildLegend(ctx), buildIcon(ctx), buildNorth(ctx), buildNight(ctx), buildEpilogue(ctx)];
  acts.forEach((a) => scene.add(a.group));
  acts[0].visibleIn = (act, t) => act === 0 || (act === 1 && t < 0.4);

  // ---------------------------------------------------------------- scroll → timeline
  const sections = [...document.querySelectorAll('.act')];
  const lens = sections.map((s) => parseFloat(s.dataset.len) || 2);
  const vh = () => innerHeight;
  const sizeSections = () => sections.forEach((s, i) => { s.style.height = `${lens[i] * (isMobile ? 85 : 100) * vh() / 100}px`; });
  sizeSections();
  const total = lens.reduce((a, b) => a + b, 0);
  const starts = lens.reduce((acc, l, i) => (acc.push(i ? acc[i - 1] + lens[i - 1] : 0), acc), []);
  const toAct = (P) => {
    const x = P * total;
    let i = 0;
    while (i < lens.length - 1 && x >= starts[i] + lens[i]) i++;
    return { act: i, t: Math.min(1, Math.max(0, (x - starts[i]) / lens[i])) };
  };
  const toP = (act, t) => (starts[act] + lens[act] * t) / total;
  const journey = $('#journey');
  const journeyTop = () => journey.getBoundingClientRect().top + scrollY;
  const journeyLen = () => journey.offsetHeight - innerHeight;
  const yOf = (P) => journeyTop() + P * journeyLen();

  const lenis = smoothScroll();
  const scrollState = { P: 0 };
  ScrollTrigger.create({ trigger: journey, start: 'top top', end: 'bottom bottom', onUpdate: (s) => { scrollState.P = s.progress; } });
  addEventListener('resize', () => { sizeSections(); ScrollTrigger.refresh(); });

  // ---------------------------------------------------------------- porta
  root.classList.add('is-locked');
  if (lenis) lenis.stop();
  let entered = false;
  const doorEl = $('#door');
  const enterBtn = $('#enter');
  const hint = $('#hint');
  function enter() {
    if (entered) return;
    entered = true;
    sound.set(true); paintSound();
    sound.bell(0.75);
    const st = { o: 0 };
    gsap.to(doorEl.children, { autoAlpha: 0, y: -16, duration: 0.9, stagger: 0.06, ease: 'power2.in' });
    doorEl.classList.add('is-gone');
    gsap.to(st, {
      o: 1, duration: 3.2, ease: 'power2.inOut',
      onUpdate: () => acts[0].setOpen(st.o),
      onComplete: () => {
        root.classList.remove('is-locked');
        root.classList.add('is-journey');
        if (lenis) lenis.start();
        ScrollTrigger.refresh();
        hint.classList.add('is-on');
        // il primo tratto parte da solo, con calma: poi lo scroll è dell'utente
        const y = yOf(toP(0, 0.1));
        if (lenis) lenis.scrollTo(y, { duration: 3.5, easing: (x) => 1 - Math.pow(1 - x, 3) }); else scrollTo({ top: y, behavior: 'smooth' });
      },
    });
  }
  enterBtn.addEventListener('click', enter);
  // nei test automatici si entra subito
  if ((params.has('enter') || navigator.webdriver) && !params.has('door')) { acts[0].setOpen(1); entered = true; root.classList.remove('is-locked'); root.classList.add('is-journey'); doorEl.style.display = 'none'; if (lenis) lenis.start(); }

  // ---------------------------------------------------------------- soste
  const released = {};
  const gateEl = $('#gate');
  const gateText = gateEl.querySelector('.gate__text');
  const gateGo = gateEl.querySelector('.gate__go');
  let activeGate = null, gateTimer = 0;
  const gateP = (g) => toP(g.act, g.at);
  function holdGate(g) {
    activeGate = g;
    if (lenis) { lenis.stop(); lenis.scrollTo(yOf(gateP(g)), { immediate: true, force: true }); } else { scrollTo(0, yOf(gateP(g))); root.classList.add('is-locked'); }
    gateText.textContent = g[lang];
    gateGo.querySelector('span').textContent = UI[lang].go;
    gateEl.hidden = false;
    gateEl.classList.remove('is-counting'); void gateEl.offsetWidth; gateEl.classList.add('is-counting');
    gsap.fromTo(gateEl, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.6 });
    clearTimeout(gateTimer);
    // la storia aspetta, ma non per sempre: dopo qualche secondo riparte da sola
    gateTimer = setTimeout(() => releaseGate(g.key), g.key === 'workshop' ? 14000 : 10000);
  }
  function releaseGate(key) {
    released[key] = true;
    if (!activeGate || activeGate.key !== key) return;
    activeGate = null;
    clearTimeout(gateTimer);
    gsap.to(gateEl, { autoAlpha: 0, duration: 0.5, onComplete: () => { gateEl.hidden = true; } });
    root.classList.remove('is-locked');
    if (lenis) {
      lenis.start();
      // un piccolo passo avanti, così si capisce che si può proseguire
      lenis.scrollTo(scrollY + innerHeight * 0.25, { duration: 1.6 });
    }
  }
  gateGo.addEventListener('click', () => activeGate && releaseGate(activeGate.key));
  gateEl.style.setProperty('--dur', '10s');

  // ---------------------------------------------------------------- capitoli, lingua, suono
  const chapterBtns = [...document.querySelectorAll('#chapters button')];
  chapterBtns.forEach((b) => b.addEventListener('click', () => {
    const a = +b.dataset.act;
    GATES.forEach((g) => { if (gateP(g) < toP(a, 0.02)) released[g.key] = true; });
    if (activeGate) releaseGate(activeGate.key);
    const y = yOf(toP(a, a === 0 ? 0.1 : 0.03));
    if (lenis) lenis.scrollTo(y, { duration: 2.2 }); else scrollTo(0, y);
  }));
  const langBtn = $('#lang');
  function paintLang() {
    root.lang = lang;
    langBtn.textContent = UI[lang].lang;
    langBtn.setAttribute('aria-label', UI[lang].langLabel);
    $('.door__kicker').textContent = UI[lang].kicker;
    $('.door__note').textContent = UI[lang].note;
    $('#hint span').textContent = UI[lang].scroll;
    $('#again').textContent = UI[lang].again;
    $('.finale__credit').innerHTML = `${UI[lang].credit} <strong>Two Buttons</strong>`;
    chapterBtns.forEach((b, i) => { b.querySelector('span').textContent = `${ACTS[i].n ? ACTS[i].n + ' · ' : ''}${ACTS[i][lang]}`; });
    if (activeGate) gateText.textContent = activeGate[lang];
    lastLine = null;
  }
  langBtn.addEventListener('click', () => { lang = lang === 'it' ? 'en' : 'it'; paintLang(); });
  const sndBtn = $('#snd');
  function paintSound() { sndBtn.setAttribute('aria-pressed', String(sound.on)); sndBtn.setAttribute('aria-label', sound.on ? UI[lang].sndOn : UI[lang].sndOff); }
  sndBtn.addEventListener('click', () => { sound.set(!sound.on); paintSound(); });
  $('#again').addEventListener('click', () => {
    if (lenis) lenis.scrollTo(yOf(toP(0, 0.1)), { duration: 4 }); else scrollTo(0, yOf(toP(0, 0.1)));
  });

  // ---------------------------------------------------------------- input: tocco e hover
  let downAt = null;
  addEventListener('pointerdown', (e) => { downAt = { x: e.clientX, y: e.clientY }; });
  addEventListener('pointerup', (e) => {
    if (!downAt || Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 12) return;
    if (e.target.closest('button')) return;
    pickAt(e.clientX, e.clientY, true);
  });
  let hoverQ = 0;
  addEventListener('pointermove', (e) => {
    if (++hoverQ % 3) return;
    document.body.style.cursor = pickAt(e.clientX, e.clientY, false) && (ctx.act === 3 || (ctx.act === 0 && guide.pulse)) ? 'pointer' : '';
  }, { passive: true });

  // ---------------------------------------------------------------- testi
  const subEl = $('#sub');
  let lastLine = null;
  function showLine(line) {
    if (line === lastLine) return;
    lastLine = line;
    gsap.killTweensOf(subEl);
    if (!line) { gsap.to(subEl, { autoAlpha: 0, duration: 0.5 }); return; }
    subEl.innerHTML = line[lang].split(' ').map((w) => `<span class="w">${w}</span>`).join(' ');
    gsap.set(subEl, { autoAlpha: 1 });
    [...subEl.children].forEach((w, i) => setTimeout(() => w.classList.add('is-in'), 40 + i * 70));
  }
  const titleEl = $('#actTitle');
  let titleAct = -1;
  function showTitle(a, t) {
    const show = entered && a < 5 && t > (a === 0 ? 0.0 : 0.02) && t < (a === 0 ? 0.08 : 0.12) && !(a === 0 && scrollState.P < 0.002);
    if (show && titleAct !== a) {
      titleAct = a;
      titleEl.querySelector('.act-title__n').textContent = ACTS[a].n;
      titleEl.querySelector('.act-title__t').textContent = ACTS[a][lang];
      gsap.fromTo(titleEl, { autoAlpha: 0, y: 14, filter: 'blur(8px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 1.2, ease: 'power3.out' });
    } else if (!show && titleAct !== -1) {
      titleAct = -1;
      gsap.to(titleEl, { autoAlpha: 0, y: -10, filter: 'blur(6px)', duration: 0.8 });
    }
  }

  // ---------------------------------------------------------------- ambiente
  const env = {
    top: new THREE.Color(), mid: new THREE.Color(), bot: new THREE.Color(), sunCol: new THREE.Color(), sunDir: V(0, 0.1, -1),
    fogColor: new THREE.Color(), fogDensity: 0.02, stars: 1, snow: 1, hemiSky: new THREE.Color(), hemiGround: new THREE.Color(),
    hemi: 0.5, sun: 0, sunColor: new THREE.Color(), snowCover: 0, exposure: 1, veil: 0, veilColor: 0xffffff, rush: 0,
    envI: 0.35, envDawn: 0, bloom: 0.55, vig: 0.55, shadowDir: V(0, 0, 0),
  };
  const veil = $('.veil');
  const finale = $('#finale');
  const camOut = { pos: V(), look: V(), fov: 42 };
  const camPos = V(), camLook = V();
  let first = true, lastAct = -1;
  const visCache = acts.map(() => null);

  stage.onFrame((time, dt) => {
    shared.uTime.value = time;
    // la timeline: ferma alla sosta finché non viene sciolta
    let P = entered ? scrollState.P : 0;
    if (gatesOn && entered) {
      for (const g of GATES) {
        const gp = gateP(g);
        if (!released[g.key] && P > gp) {
          if (!activeGate) holdGate(g);
          P = gp;
          break;
        }
      }
    }
    const { act, t } = toAct(P);
    ctx.act = act;
    if (act !== lastAct) {
      chapterBtns.forEach((b, i) => b.classList.toggle('is-current', i === act));
      if (lastAct !== -1) sound.whoosh();
      lastAct = act;
    }
    // ogni atto decide cosa è visibile
    acts.forEach((a, i) => {
      const v = a.visibleIn ? a.visibleIn(act, t) : i === act;
      if (visCache[i] !== v) { a.group.visible = v; visCache[i] = v; }
    });
    shared.uSnowEdge.value = 1e4;
    const cur = acts[act];
    // gli atti vicini restano vivi nei passaggi
    acts.forEach((a, i) => { if (i !== act && a.group.visible) a.update(i < act ? 1 : 0, dt, time, pointer); });
    cur.update(t, dt, time, pointer);
    env.veil = 0; env.rush = 0;
    env.shadowDir.set(0, 0, 0);
    cur.env(t, env);
    cur.cam(t, camOut, time, pointer);

    // camera: inerzia morbida, senza scatti
    if (first) { camPos.copy(camOut.pos); camLook.copy(camOut.look); first = false; }
    const k = 1 - Math.pow(0.0009, dt);
    if (camPos.distanceTo(camOut.pos) > 40) { camPos.copy(camOut.pos); camLook.copy(camOut.look); }
    camPos.lerp(camOut.pos, k); camLook.lerp(camOut.look, k);
    camera.position.copy(camPos); camera.lookAt(camLook);
    if (Math.abs(camera.fov - camOut.fov) > 0.01) { camera.fov += (camOut.fov - camera.fov) * k; camera.updateProjectionMatrix(); }

    // cielo, nebbia, luci, neve
    const su = sky.uniforms;
    su.uTop.value.copy(env.top); su.uMid.value.copy(env.mid); su.uBot.value.copy(env.bot);
    su.uSunCol.value.copy(env.sunCol); su.uSun.value.copy(env.sunDir); su.uStars.value = env.stars; su.uTime.value = time;
    sky.mesh.position.copy(camera.position);
    scene.fog.color.copy(env.fogColor); scene.fog.density = env.fogDensity;
    renderer.setClearColor(env.bot);
    hemi.color.copy(env.hemiSky); hemi.groundColor.copy(env.hemiGround); hemi.intensity = env.hemi;
    sun.intensity = env.sun; sun.color.copy(env.sunColor);
    sun.position.copy(camera.position).addScaledVector(env.sunDir, 60); sun.target.position.copy(camera.position);
    shared.uSnow.value = env.snowCover;
    snow.uniforms.uTime.value = time; snow.uniforms.uCam.value.copy(camera.position); snow.uniforms.uAmount.value = env.snow; snow.uniforms.uRush.value = env.rush;
    renderer.toneMappingExposure = env.exposure;
    scene.environment = env.envDawn > 0.5 ? envTex.dawn : envTex.night; scene.environmentIntensity = env.envI;
    pipeline.set({ bloom: env.bloom, vig: env.vig });
    sun.position.copy(camera.position).addScaledVector(env.shadowDir.lengthSq() > 0 ? env.shadowDir : env.sunDir, 60); // ombre dal verso della luce
    veil.style.opacity = env.veil.toFixed(3);
    veil.style.background = '#' + new THREE.Color(env.veilColor).getHexString();

    // la luce guida
    gCore.visible = gHalo.visible = gLight.visible = guide.visible;
    gHit.position.copy(guide.pos);
    const pulse = guide.pulse ? 1 + Math.sin(time * 4) * 0.25 : 1;
    gCore.position.copy(guide.pos); gHalo.position.copy(guide.pos); gLight.position.copy(guide.pos);
    gCore.scale.setScalar(0.45 * guide.size * pulse);
    gHalo.scale.setScalar(3.2 * guide.size * pulse);
    gHalo.material.color.copy(guide.color); gLight.color.copy(guide.color);
    gLight.intensity = guide.power * 14;

    // testi
    const line = entered ? LINES.find((l) => l.act === act && t >= l.from && t < l.to) : null;
    showLine(line || null);
    showTitle(act, t);
    hint.classList.toggle('is-on', entered && P < 0.004 && !activeGate);
    const fin = act === 5 ? smooth(0.86, 0.94, t) : 0;
    finale.style.opacity = fin.toFixed(3);
    finale.classList.toggle('is-on', fin > 0.5);
    finale.setAttribute('aria-hidden', fin > 0.5 ? 'false' : 'true');

    sound.update(act, t, time, env.rush);
    if (renderer.domElement.style.opacity === '' || parseFloat(renderer.domElement.style.opacity) > 0.01) pipeline.render(time, dt);
  });

  paintLang();
  paintSound();
  boot([new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))], {
    onReady: () => { if (!navigator.webdriver) enterBtn.focus({ preventScroll: true }); },
  });

  // stato per i test e per la regia
  window.__legend = { toP, yOf, acts, get act() { return ctx.act; }, released };
}
