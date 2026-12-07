// Stadio Maradona 3D — intro allo scroll + esploratore "vista dal posto".
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, autoReveal, boot,
  webglAvailable, noWebGLFallback, customCursor, isMobile, reducedMotion, dotTexture, splitText,
} from './_shared/engine/core.js';
import { STADIUM, FACTS } from './data.js';
import { makeCurve, buildSeatModel, standGeometry, ribbon, seatGeometry, tierProfile } from './stadium.js';
import { createControls } from './controls.js';
import { createSquad, ROLE } from './players.js';
import { createHeroes } from './heroes.js';
import { createFans } from './fans.js';
import { createBenches } from './benches.js';
import { createCity, createHorizon, sunPosition } from './city.js';
import { createChoreo, createLights, createSound } from './show.js';
import { createPenalty } from './penalty.js';
import { createLineup, MODULI } from './lineup.js';

const S = STADIUM;
const $ = (s) => document.querySelector(s);

/* ---------- diagnostica: ?diag mostra a schermo errori, tempi e scheda grafica; ?lite salta il quartiere ---------- */
const params = new URLSearchParams(location.search);
const LITE = params.has('lite');
const diag = (() => {
  if (!params.has('diag')) return () => {};
  const box = document.createElement('pre');
  box.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:9999;max-width:min(92vw,640px);max-height:45vh;overflow:auto;margin:0;padding:10px 12px;border-radius:10px;background:rgba(0,0,0,.85);color:#9ef;font:12px/1.4 ui-monospace,monospace;white-space:pre-wrap;pointer-events:auto';
  const t0 = performance.now();
  const lines = [];
  const add = (m) => { lines.push(`${((performance.now() - t0) / 1000).toFixed(1)}s ${m}`); box.textContent = lines.slice(-40).join('\n'); };
  const mount = () => document.body.appendChild(box);
  if (document.body) mount(); else addEventListener('DOMContentLoaded', mount);
  addEventListener('error', (e) => add(`ERRORE ${e.message} @ ${(e.filename || '').split('/').pop()}:${e.lineno}`));
  addEventListener('unhandledrejection', (e) => add(`PROMESSA ${e.reason && (e.reason.stack || e.reason.message || e.reason)}`));
  const ow = console.warn.bind(console), oe = console.error.bind(console);
  console.warn = (...a) => { add('warn ' + a.map(String).join(' ').slice(0, 400)); ow(...a); };
  console.error = (...a) => { add('error ' + a.map(String).join(' ').slice(0, 400)); oe(...a); };
  add(`${navigator.userAgent.slice(0, 120)} · dpr ${devicePixelRatio} · ${innerWidth}x${innerHeight}`);
  return add;
})();
window.__diag = diag;

// testi delle battute (dati verificati in data.js)
FACTS.forEach((f, i) => {
  $(`#fact${i + 1}-num`).textContent = f.num;
  $(`#fact${i + 1}-title`).textContent = f.title;
  $(`#fact${i + 1}-text`).textContent = f.text;
});

const lenis = smoothScroll();
// sfumatura dietro al titolo: copre tutto lo schermo (nessun bordo netto) e sparisce con lo scroll insieme al testo
gsap.to('.hero-shade', { opacity: 0, ease: 'none', scrollTrigger: { trigger: '.intro', start: 'top top', end: () => `+=${Math.round(window.innerHeight * 0.45)}`, scrub: true } });
customCursor();
autoReveal();

/* ---------- testi animati: il titolo entra a fine caricamento, ogni blocco entra ed esce con lo scroll ---------- */
// "Benvenuti nella Casa Azzurra" entra sulla vista aerea; testo e invito a continuare arrivano quando la camera
// si è fermata dentro lo stadio
const heroIntro = (() => {
  const kick = $('#hero-k'), title = $('.hero__title'), sub = $('.hero__sub'), hint = $('.scroll-hint');
  const kw = splitText(kick, 'words'), chars = splitText(title, 'chars'), words = splitText(sub, 'words');
  if (reducedMotion) return null;
  // stato iniziale nascosto dietro al preloader
  gsap.set(kw, { yPercent: 110, opacity: 0 });
  gsap.set(chars, { yPercent: 118, rotate: 7, scaleY: 1.35, transformOrigin: '50% 100%', filter: 'blur(6px)' });
  gsap.set(words, { yPercent: 70, opacity: 0 });
  gsap.set(hint, { opacity: 0, y: 16 });
  return {
    title: gsap.timeline({ paused: true })
      .to(kw, { yPercent: 0, opacity: 1, duration: 0.8, ease: 'expo.out', stagger: 0.08 })
      .to(chars, { yPercent: 0, rotate: 0, scaleY: 1, duration: 1.25, ease: 'expo.out', stagger: { each: 0.05, from: 'start' } }, 0.25)
      .to(chars, { filter: 'blur(0px)', duration: 0.7, ease: 'power2.out', stagger: 0.05, clearProps: 'filter' }, 0.35),
    rest: gsap.timeline({ paused: true })
      .to(words, { yPercent: 0, opacity: 1, duration: 0.8, ease: 'power3.out', stagger: 0.022 })
      .to(hint, { opacity: 1, y: 0, duration: 0.6, ease: 'back.out(2)' }, 0.5),
  };
})();
const playHero = () => heroIntro && heroIntro.title.progress() === 0 && heroIntro.title.play();
const playRest = () => heroIntro && heroIntro.rest.progress() === 0 && heroIntro.rest.play();
// il blocco del titolo sale e sfuma mentre si scorre verso la prima battuta
if (!reducedMotion) {
  gsap.fromTo('.beat--hero', { y: 0, opacity: 1 }, { y: -90, opacity: 0, ease: 'none', immediateRender: false,
    scrollTrigger: { trigger: '.intro', start: 'top top', end: () => `+=${Math.round(window.innerHeight * 0.6)}`, scrub: true } });
}
document.querySelectorAll('.beat--fact').forEach((beat) => {
  const num = beat.querySelector('.beat__num'), h = beat.querySelector('h2'), p = beat.querySelector('p');
  const right = beat.classList.contains('beat--right');
  const hw = splitText(h, 'words'), pw = splitText(p, 'words');
  if (reducedMotion) return;
  // il numero scorre fino al valore vero (anni da 1900, quantità da zero)
  const target = Number(num.textContent.replace(/\D/g, '')) || 0;
  const from = target < 3000 ? 1900 : 0;
  const fmt = (v) => (target >= 10000 ? Math.round(v).toLocaleString('it-IT') : String(Math.round(v)));
  const count = { v: from };
  const tl = gsap.timeline({ paused: true })
    .fromTo(num, { clipPath: right ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)', x: right ? 50 : -50 },
      { clipPath: 'inset(0 0% 0 0%)', x: 0, duration: 1, ease: 'power4.out' })
    .fromTo(count, { v: from }, { v: target, duration: 1.3, ease: 'power3.out', onUpdate: () => { num.textContent = fmt(count.v); } }, 0)
    .fromTo(hw, { yPercent: 80, opacity: 0, rotate: 4 }, { yPercent: 0, opacity: 1, rotate: 0, duration: 0.9, ease: 'expo.out', stagger: 0.07 }, 0.18)
    .fromTo(pw, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.55, ease: 'power3.out', stagger: 0.01 }, 0.5);
  const play = () => tl.timeScale(1).play();
  const back = () => tl.timeScale(2).reverse();
  ScrollTrigger.create({ trigger: beat, start: 'top 68%', end: 'bottom 32%', onEnter: play, onEnterBack: play, onLeave: back, onLeaveBack: back });
});

/* =========================================================== scena */

function build(roster, cityData) {
  const stage = createStage({ fov: 40, near: 0.1, far: 4000, cameraPosition: [300, 260, 300], dprMax: 1.5, exposure: 1.0 });
  const { scene, camera, renderer } = stage;
  const hiQ = !isMobile;
  renderer.shadowMap.enabled = hiQ;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  {
    const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
    diag(`build: GPU ${ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)} · maxTex ${gl.getParameter(gl.MAX_TEXTURE_SIZE)}`);
    // se la scheda grafica cede (contesto WebGL perso) si ricarica una volta la versione leggera, senza quartiere:
    // lo stadio deve vedersi comunque
    renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      diag('CONTESTO WEBGL PERSO');
      if (!LITE && !params.has('diag')) { const u = new URL(location.href); u.searchParams.set('lite', ''); location.replace(u.toString().replace('lite=', 'lite')); }
    });
    if (params.has('diag')) window.__r = { renderer, scene, camera };
  }

  const curve = makeCurve(S.plan);
  const model = buildSeatModel(curve);
  window.__stadium = { model, curve };

  /* ---------- cielo ---------- */
  const sky = {
    top: new THREE.Color('#0b1730'), mid: new THREE.Color('#2a3f6b'), low: new THREE.Color('#e48a5a'),
  };
  const skyU = { uTop: { value: sky.top }, uMid: { value: sky.mid }, uLow: { value: sky.low } };
  const skyMesh = new THREE.Mesh(
    new THREE.SphereGeometry(2500, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: skyU,
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `uniform vec3 uTop, uMid, uLow; varying vec3 vP;
        void main(){ float h = vP.y; vec3 c = mix(uLow, uMid, smoothstep(-0.02, 0.18, h)); c = mix(c, uTop, smoothstep(0.18, 0.7, h));
        gl_FragColor = vec4(c, 1.); }`,
    }),
  );
  scene.add(skyMesh);
  scene.fog = new THREE.Fog('#1a2238', 700, 2400);

  const stars = (() => {
    const n = 900, p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, e = 0.12 + Math.random() * 1.35;
      p.set([Math.cos(a) * Math.cos(e) * 2000, Math.sin(e) * 2000, Math.sin(a) * Math.cos(e) * 2000], i * 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    return new THREE.Points(g, new THREE.PointsMaterial({ size: 3, sizeAttenuation: false, color: '#cfe2ff', transparent: true, opacity: 0, fog: false, depthWrite: false }));
  })();
  scene.add(stars);

  /* ---------- luci ---------- */
  const hemi = new THREE.HemisphereLight('#9db7e8', '#2b2620', 0.9);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffc89a', 2.2);
  sun.position.set(-420, 220, 260);
  sun.castShadow = hiQ;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -190, right: 190, top: 160, bottom: -160, near: 50, far: 1200 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.6;
  scene.add(sun, sun.target);
  // proiettori della copertura: due luci zenitali incrociate (l'impianto vero è una corona di fari sul bordo del tetto)
  const floodA = new THREE.DirectionalLight('#f4f7ff', 0);
  floodA.position.set(60, 160, 90);
  const floodB = new THREE.DirectionalLight('#f4f7ff', 0);
  floodB.position.set(-60, 160, -90);
  scene.add(floodA, floodB);

  /* ---------- terreno esterno ---------- */
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(3400, 64),
    new THREE.MeshStandardMaterial({ color: '#3d3e40', roughness: 1 }),
  );
  ground.rotation.x = -Math.PI / 2; ground.position.y = -1.5; // ben sotto il terreno del quartiere: niente sfarfallio da lontano
  ground.receiveShadow = hiQ;
  scene.add(ground);

  /* ---------- Fuorigrotta: l'esterno dai dati OpenStreetMap ---------- */
  // il quartiere è un di più: se qualcosa va storto lo stadio resta in piedi su terreno neutro
  const tryMake = (name, fn) => { try { return fn(); } catch (e) { console.warn(`[casa-azzurra] ${name} disattivato:`, e); return null; } };
  const city = cityData ? tryMake('quartiere', () => createCity(cityData, { hiQ, aniso: maxAniso, dot: dotTexture() })) : null;
  if (city) scene.add(city.group);
  const horizon = cityData ? tryMake('orizzonte', () => createHorizon(cityData.meta)) : null;
  if (horizon) scene.add(horizon.group);
  diag(`quartiere ${city ? 'ok' : 'assente'} · orizzonte ${horizon ? 'ok' : 'assente'}`);
  window.__city = city ? city.stats : null;

  /* ---------- campo + pista (texture disegnata in pianta) ---------- */
  const field = fieldMesh(curve, hiQ ? 4096 : 2048, maxAniso);
  field.receiveShadow = hiQ;
  scene.add(field);
  const goalsGrp = goals();
  scene.add(goalsGrp);

  /* ---------- gradinate ---------- */
  const concrete = new THREE.MeshStandardMaterial({ color: '#b9b6ae', roughness: 0.92, side: THREE.DoubleSide, map: concreteTexture(maxAniso) });
  const bowl = new THREE.Group(); // struttura del 1959
  const add1990 = new THREE.Group(); // terzo anello e copertura del 1990
  scene.add(bowl, add1990);

  const pickables = [];
  for (const block of model.blocks) {
    const g = standGeometry(curve, block.tier, block.u0, block.u1);
    const m = new THREE.Mesh(g, concrete);
    m.castShadow = hiQ; m.receiveShadow = hiQ;
    m.userData.block = block;
    bowl.add(m);
    pickables.push(m);
  }
  // camminamento tra i due anelli e anello esterno di chiusura
  const lowTop = S.tiers.inf.d0 + S.tiers.inf.rows * S.tiers.inf.tread;
  const walk = new THREE.Mesh(ribbon(curve, [[lowTop + 0.3, 8.4], [S.tiers.sup.d0, 8.4]], { segs: 512 }), concrete);
  walk.receiveShadow = hiQ;
  bowl.add(walk);
  // vetrate al posto delle ringhiere (2019) [V]: davanti a ogni anello
  const glass = new THREE.MeshPhysicalMaterial({ color: '#cfe8f5', transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0, side: THREE.DoubleSide, depthWrite: false });
  for (const t of ['inf', 'sup']) {
    const tr = S.tiers[t];
    bowl.add(new THREE.Mesh(ribbon(curve, [[tr.d0 + 0.05, tr.y0], [tr.d0 + 0.05, tr.y0 + 1.1]], { segs: 512 }), glass));
  }
  // facciata esterna: 56 costoloni in cemento armato [V] e muro di chiusura
  const supEnd = S.tiers.sup.d0 + S.tiers.sup.rows * S.tiers.sup.tread;
  const supTop = S.tiers.sup.y0 + (S.tiers.sup.rows - 1) * S.tiers.sup.rise + 1.2;
  const facade = new THREE.Mesh(ribbon(curve, [[supEnd + 0.35, 0], [supEnd + 0.35, supTop]], { segs: 512 }), concrete);
  facade.castShadow = hiQ; facade.receiveShadow = hiQ;
  bowl.add(facade);
  bowl.add(ribs(curve, 56, supEnd, supTop, concrete, hiQ));

  // terzo anello: chiuso, coperto da teloni [V] (qui teloni lisci, senza scritte)
  const terzo = S.tiers.terzo;
  const terzoMesh = new THREE.Mesh(ribbon(curve, tierProfile(terzo), { segs: 640 }).toNonIndexed(), concrete);
  terzoMesh.geometry.computeVertexNormals();
  terzoMesh.castShadow = hiQ; terzoMesh.receiveShadow = hiQ;
  add1990.add(terzoMesh);
  const tEnd = terzo.d0 + terzo.rows * terzo.tread;
  const tarp = new THREE.Mesh(
    ribbon(curve, [[terzo.d0 + 0.3, terzo.y0 + 0.9], [tEnd - 0.4, terzo.y0 + (terzo.rows - 1) * terzo.rise + 0.9]], { segs: 640 }),
    new THREE.MeshStandardMaterial({ color: '#1e6fb0', roughness: 0.8, side: THREE.DoubleSide }),
  );
  tarp.receiveShadow = hiQ;
  add1990.add(tarp);
  const roofParts = roof(curve, hiQ);
  roofParts.lampMat = roofParts.lamps.material; // resta quello vero anche quando la copertura è "in progetto"
  add1990.add(roofParts.group);

  /* ---------- seggiolini ---------- */
  const seats = seatMesh(model, hiQ);
  bowl.add(seats.mesh);

  /* ---------- tifosi: posti occupati, la scritta NAPOLI resta libera ---------- */
  const fans = createFans(model, { occupancy: hiQ ? 0.78 : 0.32, simple: !hiQ, skip: letteringMask(model) });
  bowl.add(fans.mesh);

  /* ---------- panchine davanti alla tribuna ---------- */
  const tpBlock = model.blocks.find((b) => b.sector.id === 'tp');
  const tribunaSide = Math.sign(model.pos[tpBlock.firstSeat * 3 + 2]) || 1;
  const benches = createBenches({ side: tribunaSide, pitchHalfW: S.pitch.width / 2, trackIn: S.track.radius });
  scene.add(benches);

  /* ---------- maxischermi e "dirigibile" ---------- */
  const screens = screensAndGantry(curve, model);
  add1990.add(screens);

  /* ---------- marcatore del posto selezionato ---------- */
  const marker = new THREE.Group();
  const pin = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.6, 20), new THREE.MeshBasicMaterial({ color: '#ffd23f' }));
  pin.rotation.x = Math.PI; pin.position.y = 2.6;
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.75, 32), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }));
  halo.rotation.x = -Math.PI / 2; halo.position.y = 0.05;
  marker.add(pin, halo);
  marker.visible = false;
  scene.add(marker);

  /* ---------- rosa: figurine schierate a metà campo ---------- */
  const squad = createSquad(roster ? roster.giocatori : [], { anisotropy: Math.min(8, maxAniso) });
  scene.add(squad.group);
  // due giocatori in 3D a mezzo busto davanti alla fila (prova di mesh generate da foto)
  const byslug = Object.fromEntries((roster ? roster.giocatori : []).map((p) => [p.slug, p]));
  const heroes = createHeroes([
    { src: 'media/3d/kevin-de-bruyne.glb', voice: 'media/audio/speaker-de-bruyne.mp3', player: byslug['kevin-de-bruyne'], x: -2.9, z: 6 },
    { src: 'media/3d/scott-francis-mctominay.glb', voice: 'media/audio/speaker-mctominay.mp3', player: byslug['scott-francis-mctominay'], x: 2.9, z: 6, bubble: true },
  ].filter((e) => e.player), { renderer, lights: hiQ, lazy: true }); // 8 MB di GLB: si scaricano dopo l'apertura, non bloccano il caricamento
  squad.group.add(heroes.group);
  const bubble = document.querySelector('#bubble');
  const bubbleHero = heroes.items.find((it) => it.bubble);
  // stessa grafica delle etichette dei giocatori (sottopancia da diretta), fissa sul busto con il fumetto
  const labelHTML = (p) => `<div class="plabel__in"><span class="plabel__num">${p.numero}</span><span class="plabel__txt"><span class="plabel__first">${p.nome || ''}</span><span class="plabel__last">${p.cognome}</span><span class="plabel__role">${ROLE[p.ruolo]}</span></span></div>`;
  if (bubble && bubbleHero) bubble.innerHTML = labelHTML(bubbleHero.player);
  const proj = new THREE.Vector3();
  /** porta un'etichetta sul punto 3D (già proiettato in proj); resta dentro lo schermo, la stanghetta punta sempre al giocatore */
  function pinLabel(el) {
    const inner = el.firstElementChild;
    const half = (inner ? inner.offsetWidth : 0) / 2 + 8;
    const px = (proj.x * 0.5 + 0.5) * window.innerWidth;
    const right = window.innerWidth < 700 ? 66 : 8; // su mobile non finisce sotto il dock
    const x = half * 2 + right < window.innerWidth ? THREE.MathUtils.clamp(px, half, window.innerWidth - half - right) : px;
    el.style.setProperty('--ax', `${THREE.MathUtils.clamp(px - x, -half + 16, half - 16).toFixed(1)}px`);
    const y = Math.max((-proj.y * 0.5 + 0.5) * window.innerHeight, (inner ? inner.offsetHeight : 0) + 30);
    el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  }
  function placeBubble() {
    if (!bubble || !bubbleHero || !bubbleHero.loaded) return;
    proj.copy(bubbleHero.head).project(camera);
    const dist = camera.position.distanceTo(bubbleHero.head);
    const on = !focused && !sheetPl && !(plTarget && plTarget.hero === bubbleHero) && squad.group.visible && proj.z < 1 && Math.abs(proj.x) < 1.1 && Math.abs(proj.y) < 1.1 && dist < 45;
    bubble.classList.toggle('is-on', on);
    if (on) pinLabel(bubble);
  }

  /* ---------- etichette dei settori (vista d'insieme) ---------- */
  const labels = sectorLabels(curve, model);
  scene.add(labels);

  /* ---------- pulviscolo nei fasci dei fari ---------- */
  const dust = (() => {
    const n = hiQ ? 1400 : 500, p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = Math.random(), d = -38 + Math.random() * 30;
      const v = curve.at(u, d);
      p.set([v.x, 3 + Math.random() * 38, v.z], i * 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    return new THREE.Points(g, new THREE.PointsMaterial({ size: 0.25, map: dotTexture(), color: '#fff6dc', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  })();
  scene.add(dust);

  /* =========================================================== atmosfera: sera/notte/giorno */
  const look = { night: 0, day: 0, flash: 0 };
  const C = (h) => new THREE.Color(h);
  const palettes = {
    dusk: { top: C('#0b1730'), mid: C('#2a3f6b'), low: C('#e48a5a'), fog: C('#2a2f45'), hemi: 0.8, sun: 2.0, sunC: C('#ffb27a'), exp: 1.0 },
    night: { top: C('#03060d'), mid: C('#0a1428'), low: C('#20304f'), fog: C('#0a1020'), hemi: 0.35, sun: 0.0, sunC: C('#9fb5ff'), exp: 1.05 },
    day: { top: C('#3d7cc9'), mid: C('#8fbbe6'), low: C('#dfe9f2'), fog: C('#b9cde0'), hemi: 1.3, sun: 3.0, sunC: C('#fff1de'), exp: 0.95 },
  };
  const tmpC = new THREE.Color();
  // ora del giorno scelta da chi guarda: il sole è nella posizione vera per Napoli in quella data e ora
  const timeState = { on: false, hour: 21, el: -20, az: 270 };
  const smooth = (a, b, x) => { const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  let cityNight = 0;
  function applyLook() {
    if (timeState.on) {
      look.night = 1 - smooth(-9, -1, timeState.el);
      look.day = smooth(3, 16, timeState.el);
    }
    const a = palettes.dusk, b = palettes.night, c = palettes.day;
    const mixC = (k) => tmpC.copy(a[k]).lerp(b[k], look.night).lerp(c[k], look.day);
    skyU.uTop.value.copy(mixC('top'));
    skyU.uMid.value.copy(mixC('mid'));
    skyU.uLow.value.copy(mixC('low'));
    scene.fog.color.copy(mixC('fog'));
    sun.color.copy(mixC('sunC'));
    const lerp = (k) => (a[k] + (b[k] - a[k]) * look.night) * (1 - look.day) + c[k] * look.day;
    hemi.intensity = lerp('hemi');
    sun.intensity = lerp('sun');
    renderer.toneMappingExposure = lerp('exp');
    // flash: i riflettori si accendono di colpo all'arrivo, poi tornano alla luce dell'ora
    const flood = Math.max(look.night * (1 - look.day), look.flash || 0);
    floodA.intensity = floodB.intensity = flood * 1.6;
    roofParts.lampMat.color.setScalar(0.25 + flood * 1.75);
    roofParts.glows.material.opacity = flood * 0.75;
    stars.material.opacity = look.night * (1 - look.day) * 0.9;
    dust.material.opacity = flood * 0.55;
    // al giorno il sole è alto, alla sera radente
    sun.position.set(-420 + look.day * 200, 220 + look.day * 260, 260);
    if (timeState.on && horizon) {
      const el = THREE.MathUtils.degToRad(timeState.el), az = THREE.MathUtils.degToRad(timeState.az);
      const [sx, sz] = horizon.toScene(Math.sin(az) * Math.cos(el), Math.cos(az) * Math.cos(el));
      sun.position.set(sx * 520, Math.max(Math.sin(el), 0.05) * 520, sz * 520);
      sun.intensity *= smooth(-2, 3, timeState.el);
    }
    // finestre, lampioni e fari delle auto: si accendono con il buio
    cityNight = (1 - look.day) * (0.3 + 0.7 * look.night);
  }
  applyLook();

  /* =========================================================== intro allo scroll */
  // posa di riposo dell'intro: dentro lo stadio, sopra le prime file della tribuna, sotto la copertura
  const cam = { theta: 0.95, phi: 1.25, radius: 74, ty: 5, shift: isMobile ? 0 : 0.1 };
  // vista aerea su cui compare "Benvenuti nella Casa Azzurra"
  const AER = { theta: 0.95, phi: 1.02, radius: 470, ty: 18, shift: isMobile ? 0 : 0.2 };
  // arrivo dopo l'ouverture: la camera scende a spirale fino alla vista aerea (k), resta lì per il titolo e poi
  // vola dentro la conca passando dall'apertura della copertura (m). Gli shader sono già compilati.
  const arrive = { k: reducedMotion ? 0 : 1, m: reducedMotion ? 0 : 1, seats: reducedMotion ? 1 : 0 };
  let arrTl = null, landedOnce = reducedMotion;
  const landed = () => {
    if (landedOnce) return; landedOnce = true;
    playRest();
    // un piccolo giro di scroll fatto da noi: si vede che scorrendo la camera si muove, poi si torna su
    setTimeout(() => {
      if (window.scrollY > 4 || !lenis || !lenis.scrollTo || mode !== 'intro') return;
      nudging = true;
      // se chi guarda tocca, scorre o preme un tasto, la pagina resta dove l'ha portata lui
      let mine = false;
      const stop = () => { mine = true; };
      ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach((ev) => addEventListener(ev, stop, { once: true, capture: true, passive: true }));
      lenis.scrollTo(Math.round(window.innerHeight * 0.3), { duration: 1.3, easing: (t) => 1 - (1 - t) ** 3,
        onComplete: () => setTimeout(() => {
          if (mine) { nudging = false; return; }
          lenis.scrollTo(0, { duration: 1.1, onComplete: () => { nudging = false; } });
        }, 250) });
    }, 1600);
  };
  let nudging = false;
  startArrival = () => {
    if (reducedMotion) { playHero(); playRest(); return; }
    arrTl = gsap.timeline()
      .to(arrive, { k: 0, duration: 3.6, ease: 'power3.out' }, 0)
      .to(arrive, { seats: 1, duration: 3.4, ease: 'sine.inOut' }, 0.2)
      .to(look, { flash: 1, duration: 0.25, ease: 'power2.out', onUpdate: applyLook }, 1.5)
      .to(look, { flash: 0, duration: 2.6, ease: 'sine.inOut', onUpdate: applyLook }, 1.9)
      .call(playHero, null, 1.0)
      // giù nello stadio
      .to(arrive, { m: 0, duration: 3.6, ease: 'power2.inOut' }, 4.4)
      .call(() => sound.roar(0.55, 3), null, 6.2)
      .call(landed, null, 8.0);
  };
  // chi scorre durante l'arrivo non aspetta: la camera chiude il volo in meno di un secondo
  const hurryArrival = () => {
    if (!arrTl || landedOnce) return;
    arrTl.kill(); arrTl = null;
    gsap.to(arrive, { k: 0, m: 0, seats: 1, duration: 0.9, ease: 'power2.out' });
    playHero(); landedOnce = true; playRest();
  };
  if (!pre || preState.closing) startArrival(); // il caricamento si è già chiuso (tempo scaduto): parte subito
  Object.defineProperty(window, '__arr', { configurable: true, get: () => arrTl }); // verifiche: timeline dell'arrivo

  /* ---------- epoche: 1959, 1990, oggi ----------
     1959: bianco e nero d'archivio, solo le gradinate in cemento; terzo anello e copertura restano come sagoma
     trasparente ("arriveranno"). 1990: la copertura e il terzo anello scendono al loro posto, colori spenti, i
     seggiolini tornano grigi. Oggi: colori pieni, i seggiolini del 2019 si colorano a onda, teloni, maxischermi e
     la scritta NAPOLI. Tutto è guidato dallo scroll, quindi tornando su si torna indietro nel tempo. */
  const era = { sepia: 0, sat: 1, y90: 1, ghost: 0, seats: 1, old: 0, now: 1 };
  const ghostMesh = new THREE.MeshBasicMaterial({ color: '#9adfff', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  const ghostLine = new THREE.LineBasicMaterial({ color: '#9adfff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const parts90 = [];
  add1990.traverse((o) => { if (o.isMesh || o.isLine || o.isPoints) parts90.push({ o, mat: o.material, cast: o.castShadow }); });
  // compilati con il resto della scena: il primo scroll verso il 1959 non si inceppa
  {
    const tiny = new THREE.BoxGeometry(0.01, 0.01, 0.01);
    const warm = new THREE.Group();
    warm.add(new THREE.Mesh(tiny, ghostMesh), new THREE.InstancedMesh(tiny, ghostMesh, 1), new THREE.LineSegments(tiny, ghostLine));
    warm.position.y = -30; warm.traverse((o) => { o.frustumCulled = false; });
    scene.add(warm);
  }
  let ghostOn = false;
  function setGhost(on) {
    if (on === ghostOn) return; ghostOn = on;
    for (const p of parts90) {
      if (p.o.isPoints) { p.o.visible = !on; continue; }
      p.o.material = on ? (p.o.isLine ? ghostLine : ghostMesh) : p.mat;
      p.o.castShadow = on ? false : p.cast;
    }
  }
  const gl = renderer.domElement, eraEl = $('#era');
  let lastFilter = '';
  function applyEra() {
    const solid = era.y90 > 0.001;
    setGhost(!solid);
    add1990.visible = solid || era.ghost > 0.01;
    add1990.position.y = solid ? (1 - era.y90) * 46 : 0;
    ghostMesh.opacity = era.ghost * 0.025; ghostLine.opacity = era.ghost * 0.06;
    // teloni sul terzo anello e maxischermi sono di oggi
    tarp.visible = screens.visible = era.now > 0.5;
    seats.reveal.value = arrive.seats * era.seats;
    seats.old.value = era.old;
    seats.letters.value = era.now;
    const f = era.sepia > 0.002 || era.sat < 0.998 ? `sepia(${era.sepia.toFixed(3)}) saturate(${era.sat.toFixed(3)}) contrast(${(1 + era.sepia * 0.15).toFixed(3)})` : '';
    if (f !== lastFilter) { gl.style.filter = f; eraEl.style.opacity = String(Math.min(1, era.sepia * 1.15)); eraEl.hidden = !f; eraEl.classList.toggle('is-on', era.sepia > 0.3); lastFilter = f; }
  }
  const intro = gsap.timeline({ paused: true, defaults: { ease: 'sine.inOut' } });
  // 0 → 1: dentro lo stadio · 1959 · 1990 · oggi · esploratore
  intro
    // 1959: vista aerea · 1990: di tre quarti, copertura e terzo anello in vista · poi dentro la conca (la rosa
    // compare e i seggiolini nuovi si colorano attorno) · oggi: si esce dall'apertura della copertura
    .to(cam, { theta: 2.1, phi: 0.95, radius: 330, ty: 6, shift: isMobile ? 0 : -0.16, duration: 1.3 }, 0)
    .to(cam, { theta: 3.5, phi: 1.08, radius: 270, ty: 10, shift: isMobile ? 0 : 0.16, duration: 1.3 }, 1.3)
    .to(look, { night: 1, duration: 1.2 }, 1.6)
    .to(cam, { theta: 4.35, phi: 1.18, radius: 60, ty: 6, shift: isMobile ? 0 : -0.16, duration: 0.7 }, 2.6)
    .fromTo(squad.state, { appear: 0 }, { appear: 1, duration: 0.5, ease: 'none' }, 2.9)
    // uscita dall'apertura centrale della copertura, senza attraversare il tetto
    .to(cam, { theta: 4.8, phi: 0.42, radius: 100, ty: 4, shift: 0, duration: 0.35, ease: 'sine.in' }, 3.3)
    .to(cam, { theta: 5.2, phi: 0.98, radius: 300, ty: 0, shift: isMobile ? 0 : 0.12, duration: 0.35, ease: 'sine.out' }, 3.65)
    // indietro fino al 1959: i colori sbiadiscono, i seggiolini spariscono a onda, copertura e terzo anello si alzano
    // e restano come sagoma
    // (i capitoli cadono a 1,33 · 2,67 · 4 della timeline: un capitolo per schermo dopo il titolo)
    .to(era, { sepia: 0.9, sat: 0.25, seats: 0, now: 0, duration: 0.55, ease: 'none' }, 0.45)
    .to(era, { y90: 0, duration: 0.4, ease: 'power2.in' }, 0.5)
    .to(era, { ghost: 1, duration: 0.15, ease: 'none' }, 0.9)
    // 1990: la copertura scende al suo posto, arrivano i seggiolini (grigi), colori spenti
    .to(era, { ghost: 0, duration: 0.1, ease: 'none' }, 1.8)
    .to(era, { y90: 1, duration: 0.5, ease: 'power2.out' }, 1.85)
    .to(era, { sepia: 0.18, sat: 0.6, duration: 0.45, ease: 'none' }, 1.9)
    .set(era, { old: 1 }, 2.0)
    .to(era, { seats: 1, duration: 0.45, ease: 'none' }, 2.0)
    // oggi: colori pieni, i seggiolini nuovi si colorano a onda
    .to(era, { sepia: 0, sat: 1, duration: 0.35, ease: 'none' }, 3.1)
    .to(era, { old: 0, duration: 0.55, ease: 'none' }, 3.15)
    .to(era, { now: 1, duration: 0.05, ease: 'none' }, 3.5);
  intro.eventCallback('onUpdate', applyLook);
  const introST = ScrollTrigger.create({
    trigger: '.intro', start: 'top top', end: 'bottom bottom',
    scrub: reducedMotion ? true : 1,
    onUpdate: (st) => { intro.progress(st.progress); if (st.progress > 0.015 && !nudging) hurryArrival(); },
  });
  applyLook();

  /* =========================================================== esploratore */
  const hit = $('#hit');
  const controls = createControls(camera, hit, { onTap, onHover });
  window.__ctl = controls;
  let mode = 'intro'; // intro | orbit | seat | flying | game (rigori) | show (presentazione della squadra)
  let selected = -1;
  let standing = false;
  const tip = $('#tip');
  let moving = false, drag = null; // modalità Sposta (più sotto)
  let plTarget = null, plTimer = 0; // etichetta del giocatore (più sotto)
  let sheetPl = null; // giocatore della scheda aperta (più sotto)
  let coachHook = null; // guida al primo accesso (più sotto)
  let chooseHook = null; // "Cosa vuoi fare?" all'ingresso (più sotto)

  const exST = ScrollTrigger.create({
    trigger: '.explorer', start: 'top 55%', end: 'bottom top',
    onEnter: enterExplorer, onEnterBack: enterExplorer,
    onLeaveBack: leaveExplorer,
  });

  function enterExplorer() {
    if (mode !== 'intro') return;
    controls.state.theta = controls.state.goal.theta = cam.theta;
    controls.state.phi = controls.state.goal.phi = cam.phi;
    controls.state.radius = controls.state.goal.radius = cam.radius;
    controls.state.target.set(0, cam.ty, 0);
    controls.state.fov = controls.state.goalFov = camera.fov;
    setShift(0);
    controls.setOrbit();
    controls.state.enabled = true;
    mode = 'orbit';
    document.body.classList.add('is-exploring');
    heroes.load();
    if (chooseHook && chooseHook()) { /* la guida arriva dopo la scelta */ } else if (coachHook) coachHook('rosa');
    if (selected < 0) selectSeat(seatFromForm());
  }
  function leaveExplorer() {
    // volo del drone e presentazione bloccano lo scroll: se arriva comunque un'uscita (ricalcolo dei trigger) si ignora
    if (droneTween || (lineup && lineup.active)) return;
    // tornando su verso l'intro si chiude tutto: rigori, presentazione, volo del drone, voli di camera.
    // Prima la camera restava ferma sul posto mentre la pagina scorreva sotto.
    stopKick(); unfocus();
    if (lineup && lineup.active) lineup.stop();
    if (flyTw) { flyTw.kill(); flyTw = null; }
    closePops(); closePanel();
    controls.state.enabled = false;
    mode = 'intro';
    labels.visible = true; marker.visible = selected >= 0;
    document.body.classList.remove('is-exploring', 'is-seated', 'is-cinema', 'is-kicking');
    tip.classList.remove('is-on');
    chooseAgain.hidden = true;
    if (!choose.hidden) { choose.hidden = true; if (lenis && lenis.start) lenis.start(); }
  }

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function pickAt(x, y) {
    ndc.set((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(pickables, false);
    return hits[0] || null;
  }
  function nearestSeat(block, p) {
    let best = -1, bd = Infinity;
    const P = model.pos;
    for (let i = block.firstSeat, e = block.firstSeat + block.count; i < e; i++) {
      const dx = P[i * 3] - p.x, dy = P[i * 3 + 1] - p.y, dz = P[i * 3 + 2] - p.z;
      const d = dx * dx + dy * dy * 2 + dz * dz;
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }
  let lastHero = null;
  function pickPlayer(x, y) {
    if (!squad.group.visible) return null;
    ndc.set((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const h = ray.intersectObjects([...squad.hits, ...heroes.hits()], false)[0];
    lastHero = h ? h.object.userData.hero || null : null;
    return h ? h.object.userData.player : null;
  }
  function onTap(x, y, dbl) {
    if (mode === 'flying' || mode === 'show') return;
    const pl = pickPlayer(x, y);
    if (pl) {
      screens.userData.paint(`${pl.numero} ${pl.cognome}`, ROLE[pl.ruolo]);
      tip.classList.remove('is-on'); setPlabel(null);
      if (lastHero) { focusHero(lastHero); openSheet(pl, { fly: false }); return; }
      openSheet(pl); return;
    }
    const h = pickAt(x, y);
    if (!h) return;
    const i = nearestSeat(h.object.userData.block, h.point);
    if (i < 0) return;
    selectSeat(i, { syncForm: true });
    if (dbl || mode === 'seat') flyToSeat(i);
  }
  let hoverBlock = null;
  function onHover(x, y) {
    if (mode !== 'orbit' && mode !== 'seat') return;
    const pl = pickPlayer(x, y);
    if (pl) { hit.style.cursor = moving ? 'grab' : 'pointer'; hoverBlock = null; tip.classList.remove('is-on'); setPlabel(pl, lastHero); return; }
    hidePlabelSoon();
    if (mode !== 'orbit') { tip.classList.remove('is-on'); return; }
    const h = pickAt(x, y);
    const b = h ? h.object.userData.block : null;
    if (b !== hoverBlock) {
      hoverBlock = b;
      hit.style.cursor = b ? 'pointer' : 'grab';
    }
    if (b) {
      tip.textContent = `${b.sector.name} · ${b.tier.name}`;
      tip.style.transform = `translate(${x + 16}px, ${y + 16}px)`;
      tip.classList.add('is-on');
    } else tip.classList.remove('is-on');
  }

  /* ---------- form ---------- */
  const fSector = $('#f-sector'), fTier = $('#f-tier'), fRow = $('#f-row'), fSeat = $('#f-seat');
  const blocksBy = {};
  for (const b of model.blocks) (blocksBy[b.sector.id] ||= {})[b.tierId] = b;
  const sectorOrder = ['tp', 'tn', 'ta', 'tc', 'tf', 'di', 'ca', 'cb', 'os'];
  fSector.innerHTML = sectorOrder.map((id) => `<option value="${id}">${S.sectors[id].name}</option>`).join('');
  const opts = (n, sel) => Array.from({ length: n }, (_, i) => `<option value="${i + 1}"${i + 1 === sel ? ' selected' : ''}>${i + 1}</option>`).join('');
  function fillTier(pref) {
    const tiers = Object.keys(blocksBy[fSector.value]);
    fTier.innerHTML = tiers.map((t) => `<option value="${t}">${S.tiers[t].name}</option>`).join('');
    fTier.value = tiers.includes(pref) ? pref : tiers[0];
  }
  function curBlock() { return blocksBy[fSector.value][fTier.value]; }
  function fillRows(sel = 1) { fRow.innerHTML = opts(curBlock().rows.length, sel); }
  function fillSeats(sel = 1) {
    const row = curBlock().rows[+fRow.value - 1];
    fSeat.innerHTML = opts(row.count, Math.min(sel, row.count));
  }
  function seatFromForm() {
    const row = curBlock().rows[+fRow.value - 1];
    return row.first + (+fSeat.value - 1);
  }
  fSector.addEventListener('change', () => { fillTier(fTier.value); fillRows(Math.ceil(curBlock().rows.length / 2)); fillSeats(Math.ceil(curBlock().rows[0].count / 2)); selectSeat(seatFromForm()); });
  fTier.addEventListener('change', () => { fillRows(Math.ceil(curBlock().rows.length / 2)); fillSeats(Math.ceil(curBlock().rows[0].count / 2)); selectSeat(seatFromForm()); });
  fRow.addEventListener('change', () => { fillSeats(+fSeat.value); selectSeat(seatFromForm()); });
  fSeat.addEventListener('change', () => selectSeat(seatFromForm()));
  $('#picker').addEventListener('submit', (e) => { e.preventDefault(); if (selected < 0) selectSeat(seatFromForm()); flyToSeat(selected); });

  fSector.value = 'tp'; fillTier('sup'); fillRows(12); fillSeats(Math.ceil(curBlock().rows[11].count / 2));

  function seatInfo(i) {
    const b = model.blocks[model.meta[i * 3]];
    return { block: b, row: model.meta[i * 3 + 1], seat: model.meta[i * 3 + 2] };
  }
  function selectSeat(i, { syncForm = false } = {}) {
    selected = i;
    fans.freeSeats([i]);
    const { block, row, seat } = seatInfo(i);
    if (syncForm) {
      fSector.value = block.sector.id; fillTier(block.tierId); fillRows(row); fillSeats(seat);
    }
    marker.position.set(model.pos[i * 3], model.pos[i * 3 + 1] + 0.5, model.pos[i * 3 + 2]);
    marker.visible = mode !== 'seat';
    $('#sel-title').textContent = `${block.sector.name}`;
    $('#sel-hint').textContent = `${block.tier.name} · fila ${row} · posto ${seat}`;
    const eye = eyeOf(i);
    const horiz = Math.hypot(eye.x, eye.z);
    $('#st-dist').textContent = `${Math.round(Math.hypot(horiz, eye.y))} m`;
    $('#st-h').textContent = `${eye.y.toFixed(1)} m`;
    $('#st-ang').textContent = `${Math.round(THREE.MathUtils.radToDeg(Math.atan2(eye.y, horiz)))}°`;
    $('#stats').hidden = false;
  }
  function eyeOf(i, out = new THREE.Vector3()) {
    const yaw = model.yaw[i];
    // occhi leggermente dietro il centro della seduta, verso lo schienale
    return out.set(
      model.pos[i * 3] + Math.sin(yaw) * 0.12,
      model.pos[i * 3 + 1] + (standing ? 1.62 : 1.18),
      model.pos[i * 3 + 2] + Math.cos(yaw) * 0.12,
    );
  }

  /* ---------- transizioni camera ---------- */
  const lookNow = new THREE.Vector3();
  function currentLook() {
    const dir = new THREE.Vector3(); camera.getWorldDirection(dir);
    return lookNow.copy(camera.position).addScaledVector(dir, 60);
  }
  let flyTw = null;
  function fly(toPos, toLook, toFov, done, dur = 2.2) {
    mode = 'flying';
    controls.state.enabled = false;
    const p0 = camera.position.clone(), l0 = currentLook().clone(), f0 = camera.fov;
    const mid = p0.clone().lerp(toPos, 0.5); mid.y = Math.max(p0.y, toPos.y) + p0.distanceTo(toPos) * 0.25;
    const t = { k: 0 };
    const a = new THREE.Vector3(), b = new THREE.Vector3(), L = new THREE.Vector3();
    if (flyTw) flyTw.kill();
    flyTw = gsap.to(t, {
      k: 1, duration: reducedMotion ? 0.01 : dur, ease: 'power2.inOut',
      onUpdate: () => {
        a.lerpVectors(p0, mid, t.k); b.lerpVectors(mid, toPos, t.k);
        camera.position.lerpVectors(a, b, t.k);
        L.lerpVectors(l0, toLook, t.k);
        camera.lookAt(L);
        camera.fov = f0 + (toFov - f0) * t.k; camera.updateProjectionMatrix();
      },
      onComplete: () => { flyTw = null; controls.state.fov = controls.state.goalFov = camera.fov; done(); controls.state.enabled = true; },
    });
  }
  const pitchTarget = new THREE.Vector3(0, 0, 0);
  // in verticale serve un fov verticale più ampio, altrimenti l'orizzonte visibile si restringe troppo
  const seatFov = () => (camera.aspect < 1 ? 50 + 28 / Math.max(camera.aspect, 0.4) * 0.5 : 60);
  function flyToSeat(i) {
    if (i < 0 || mode === 'flying') return;
    unfocus(); stopKick(); stopShow();
    selectSeat(i);
    const eye = eyeOf(i);
    marker.visible = false;
    labels.visible = false;
    tip.classList.remove('is-on');
    document.body.classList.add('is-seated');
    closePanel();
    fly(eye, pitchTarget, seatFov(), () => { controls.setSeat(eye, pitchTarget, seatFov()); controls.state.yawLimit = Math.PI * 0.75; mode = 'seat'; });
  }
  function toOverview() {
    closeSheet();
    // Esc e "Vista d'insieme" funzionano anche durante i rigori e la presentazione
    if (kickMode) stopKick();
    stopShow();
    if (mode !== 'seat') return;
    unfocus();
    const st = controls.state;
    // ritorno in quota sopra il settore scelto
    const ang = Math.atan2(camera.position.z, camera.position.x);
    st.goal.theta = st.theta = ang; st.goal.phi = st.phi = 0.9; st.goal.radius = st.radius = 300;
    st.target.set(0, 0, 0);
    const pos = controls.orbitPosition(st);
    document.body.classList.remove('is-seated');
    fly(pos, st.target.clone(), 45, () => { controls.setOrbit(); mode = 'orbit'; labels.visible = true; marker.visible = selected >= 0; });
  }
  $('#b-overview').addEventListener('click', toOverview);
  const panel = $('#panel'), bChange = $('#b-change');
  bChange.addEventListener('click', () => {
    const open = !panel.classList.contains('is-open');
    panel.classList.toggle('is-open', open);
    bChange.setAttribute('aria-expanded', String(open));
    bChange.textContent = open ? 'Chiudi' : 'Cambia posto';
  });
  const closePanel = () => { panel.classList.remove('is-open'); bChange.setAttribute('aria-expanded', 'false'); bChange.textContent = 'Cambia posto'; };
  $('#b-stand').addEventListener('click', (e) => {
    if (kickMode || mode === 'show') return; // durante rigori e presentazione la camera non è la tua
    standing = !standing;
    e.currentTarget.setAttribute('aria-pressed', String(standing));
    // il testo resta "In piedi": lo stato lo dice aria-pressed (e lo stile del pulsante)
    if (selected >= 0) {
      selectSeat(selected);
      if (mode === 'seat') gsap.to(controls.state.eye, { y: eyeOf(selected).y, duration: 0.6, ease: 'power2.inOut' });
    }
  });
  const fansBtn = $('#b-fans');
  fansBtn.addEventListener('click', () => {
    fans.mesh.visible = !fans.mesh.visible;
    fansBtn.setAttribute('aria-pressed', String(fans.mesh.visible));
  });
  /* ---------- ora del giorno: sole vero su Napoli ---------- */
  const timeBtn = $('#b-time'), timePop = $('#timepop'), timeRange = $('#t-range'), timeOut = $('#t-out'), timeSun = $('#t-sun');
  const romeHour = (d) => {
    const [h, m] = new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d).split(':').map(Number);
    return h + m / 60;
  };
  const fmtH = (h) => `${String(Math.floor(h) % 24).padStart(2, '0')}:${String(Math.round((h % 1) * 60) % 60).padStart(2, '0')}`;
  const timeTw = { h: 21 };
  function setHour(h, animate = true) {
    const now = Date.now(), from = timeState.on ? timeState.hour : 21;
    timeState.on = true;
    gsap.killTweensOf(timeTw);
    timeTw.h = from;
    gsap.to(timeTw, {
      h, duration: animate && !reducedMotion ? 1.4 : 0.01, ease: 'sine.inOut',
      onUpdate: () => {
        timeState.hour = timeTw.h;
        const sp = sunPosition(new Date(now + (timeTw.h - romeHour(new Date(now))) * 3600e3));
        timeState.el = sp.el; timeState.az = sp.az;
        applyLook();
        timeOut.textContent = fmtH(timeTw.h);
        timeBtn.textContent = `Ora ${fmtH(timeTw.h)}`;
        timeSun.textContent = sp.el > 0 ? `Sole a ${Math.round(sp.el)}° sull'orizzonte, azimut ${Math.round(sp.az)}°` : `Sole sotto l'orizzonte (${Math.round(sp.el)}°)`;
      },
    });
    timeRange.value = String(h);
  }
  timeBtn.addEventListener('click', () => {
    const open = timePop.hidden;
    closePops();
    timePop.hidden = !open;
    timeBtn.setAttribute('aria-expanded', String(open));
    if (open && !timeState.on) setHour(21, false);
  });
  timeRange.addEventListener('input', () => setHour(+timeRange.value, false));
  $('#t-now').addEventListener('click', () => setHour(romeHour(new Date())));
  timePop.querySelectorAll('[data-h]').forEach((b) => b.addEventListener('click', () => setHour(+b.dataset.h)));
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') toOverview(); });
  // a bordo campo, davanti alla rosa schierata
  const fieldEye = new THREE.Vector3(0, 1.7, 13), fieldLook = new THREE.Vector3(0, 1.2, 0);
  function toField() {
    if (mode === 'flying') return;
    marker.visible = false; labels.visible = false;
    tip.classList.remove('is-on');
    document.body.classList.add('is-seated');
    closePanel();
    squad.group.visible = true; squadBtn.setAttribute('aria-pressed', 'true');
    $('#sel-title').textContent = 'A bordo campo';
    $('#sel-hint').textContent = `La rosa schierata a metà campo: ${squad.list.length} giocatori. Tocca una figurina per i dettagli.`;
    $('#stats').hidden = true;
    // in verticale la camera arretra e sale un po', così i due busti restano nell'inquadratura
    fieldEye.set(0, camera.aspect < 1 ? 2.6 : 1.7, camera.aspect < 1 ? 19 : 13);
    fly(fieldEye, fieldLook, seatFov(), () => { controls.setSeat(fieldEye, fieldLook, seatFov()); controls.state.yawLimit = Math.PI; mode = 'seat'; });
  }
  $('#b-field').addEventListener('click', () => { closeSheet(); unfocus(); stopKick(); stopShow(); toField(); });
  // primo piano di un giocatore 3D: la camera vola davanti al busto, che gira lento sul piedistallo
  let focused = null;
  function unfocus() { if (focused) { focused.focus = false; focused = null; squad.setDim(1); } }
  function focusHero(it) {
    if (mode === 'flying' || !it.loaded) return;
    unfocus();
    focused = it; it.focus = true;
    squad.setDim(0.18);
    marker.visible = false; labels.visible = false;
    document.body.classList.add('is-seated');
    closePanel();
    const p = it.player;
    $('#sel-title').textContent = `${p.numero} · ${p.cognome}`;
    $('#sel-hint').textContent = `${[p.nome, p.cognome].filter(Boolean).join(' ')} · ${ROLE[p.ruolo]}. Trascina per guardarti intorno, "In campo" per tornare indietro.`;
    $('#stats').hidden = true;
    // annuncio dello speaker con nome e numero (se l'audio è acceso)
    if (it.voice) sound.announce(it.voice);
    const { eye, look } = heroes.focusPose(it);
    const fov = camera.aspect < 1 ? 50 : 32;
    fly(eye, look, fov, () => { controls.setSeat(eye, look, fov); controls.state.yawLimit = 0.7; mode = 'seat'; }, 2.0);
  }
  const squadBtn = $('#b-squad');
  squadBtn.addEventListener('click', () => {
    if (kickMode || mode === 'show') return;
    squad.group.visible = !squad.group.visible;
    squadBtn.setAttribute('aria-pressed', String(squad.group.visible));
    if (!squad.group.visible) setMoving(false);
  });

  /* =========================================================== spettacolo */
  const choreo = createChoreo(model, 'cb');
  bowl.add(choreo.mesh);
  const crowdLights = createLights(model, dotTexture(), { hiQ });
  bowl.add(crowdLights.torch, crowdLights.smoke);
  // lotteria dei rigori sotto la Curva B (porta a +x)
  const kick = createPenalty({ goalX: S.pitch.length / 2, camera, hitEl: $('#hit'), roster: roster ? roster.giocatori : [], onEvent: (type, d) => onPenalty(type, d) });
  scene.add(kick.group);
  if (!camera.parent) scene.add(camera); // i guanti del portiere sono figli della camera
  const sound = createSound();
  soundApi = sound;
  let nowT = 0, hype = 0;
  const shout = $('#shout');
  function shoutText(text, sub = '') {
    shout.innerHTML = `<b>${text}</b>${sub ? `<span>${sub}</span>` : ''}`;
    gsap.killTweensOf(shout);
    gsap.timeline()
      .fromTo(shout, { opacity: 0, scale: reducedMotion ? 1 : 0.6 }, { opacity: 1, scale: 1, duration: 0.45, ease: 'back.out(2)' })
      .to(shout, { opacity: 0, duration: 0.5, delay: 1.4 });
  }
  const press = (el, v) => el.setAttribute('aria-pressed', String(v));
  // vista "da spettacolo": come la vista dal posto, ma da un punto scelto
  function flyView(eye, look, fov, yawLimit = 0.9, dur = 2.2) {
    unfocus(); stopShow();
    marker.visible = false; labels.visible = false;
    tip.classList.remove('is-on');
    document.body.classList.add('is-seated');
    closePanel();
    fly(eye, look, fov, () => { controls.setSeat(eye, look, fov); controls.state.yawLimit = yawLimit; mode = 'seat'; }, dur);
  }

  // coreografia: la Curva B alza i cartoncini e compone la scritta scelta
  const choreoBtn = $('#x-choreo'), choreoPop = $('#choreopop'), choreoText = $('#c-text');
  choreoBtn.addEventListener('click', () => {
    if (choreo.on) { choreo.hide(); press(choreoBtn, false); choreoPop.hidden = true; return; }
    const open = choreoPop.hidden; closePops(); choreoPop.hidden = !open;
    choreoBtn.setAttribute('aria-expanded', String(open));
    if (open) choreoText.focus({ preventScroll: true });
  });
  $('#choreopop').addEventListener('submit', (e) => {
    e.preventDefault();
    if (mode === 'flying') return;
    const text = choreoText.value.trim() || 'Napoli';
    choreoPop.hidden = true;
    stopKick();
    choreo.show(text, nowT + 2.2);
    press(choreoBtn, true);
    hype = 1;
    screens.userData.paint(text, 'Curva B');
    // i cartoncini si girano a ondate (vedi choreo.show): fruscio e poi applauso
    setTimeout(() => sound.cards(3), 2000);
    // in verticale la curva intera entra solo da più lontano
    const portrait = camera.aspect < 1;
    const ce = portrait ? choreo.view.eye.clone().setX(choreo.view.eye.x * 1.75).setY(30) : choreo.view.eye;
    flyView(ce, choreo.view.look, portrait ? 70 : 48, 0.8);
    $('#sel-title').textContent = 'Coreografia';
    $('#sel-hint').textContent = `La Curva B compone "${text.toUpperCase()}" con ${choreo.count.toLocaleString('it-IT')} cartoncini, uno per posto.`;
    $('#stats').hidden = true;
  });

  // torce dei telefoni e fumogeni azzurri
  const torchBtn = $('#x-torch');
  torchBtn.addEventListener('click', () => {
    const on = crowdLights.state.torch < 0.5;
    gsap.to(crowdLights.state, { torch: on ? 1 : 0, smoke: on ? 1 : 0, duration: on ? 2.4 : 1.2, ease: 'sine.inOut' });
    press(torchBtn, on);
    if (on) { hype = Math.max(hype, 0.7); sound.flares(5); if (cityNight < 0.4) shoutText('Meglio di sera', 'Le torce si vedono con il buio: prova l\'ora 21:00'); }
  });

  // rigori: si entra in modalità "game", la camera la guida il gioco
  const kickBtn = $('#x-kick');
  let kickMode = false, squadWasVisible = true;
  const goalNets = [];
  goalsGrp.traverse((o) => { if (o.userData.net === 1) goalNets.push(o); });
  function startKick() {
    if (mode === 'flying') return;
    stopShow(); unfocus(); closePanel(); closePops();
    tip.classList.remove('is-on');
    kickMode = true; press(kickBtn, true);
    squadWasVisible = squad.group.visible; squad.group.visible = false;
    marker.visible = false; labels.visible = false;
    document.body.classList.add('is-kicking', 'is-seated');
    mode = 'game'; controls.state.enabled = false;
    camera.clearViewOffset();
    goalNets.forEach((n) => { n.visible = false; });
    $('#sel-title').textContent = 'Rigori';
    $('#sel-hint').textContent = 'Napoli contro ospiti: cinque a testa, poi a oltranza.';
    $('#stats').hidden = true;
    sound.whistle();
    kick.start();
  }
  function stopKick() {
    if (!kickMode) return;
    kickMode = false; press(kickBtn, false);
    kick.stop();
    squad.group.visible = squadWasVisible;
    goalNets.forEach((n) => { n.visible = true; });
    document.body.classList.remove('is-kicking');
    if (mode === 'game') {
      // si resta dove si è, con i controlli della vista dal posto
      const look = camera.position.clone().add(new THREE.Vector3(0, 0, -10).applyQuaternion(camera.quaternion));
      controls.setSeat(camera.position.clone(), look, camera.fov); controls.state.yawLimit = Math.PI; controls.state.enabled = true; mode = 'seat';
    }
  }
  kickBtn.addEventListener('click', () => { if (kickMode) { stopKick(); toField(); } else { closePops(); startKick(); } });
  function onPenalty(type, d = {}) {
    if (type === 'start') { shoutText('Rigori', 'Napoli contro ospiti · cinque a testa'); sound.roar(0.5, 3); return; }
    if (type === 'kick') { sound.kick(); return; }
    if (type === 'decisive') { shoutText('Rigore decisivo', d.sudden ? 'A oltranza: chi sbaglia perde' : d.by === 'home' ? 'Segna e il Napoli vince' : 'Para e il Napoli vince'); sound.heart(4); return; }
    if (type === 'post') { buzz(25); sound.post(); shoutText(d.bar ? 'Traversa!' : 'Palo!'); sound.roar(0.6, 2); return; }
    if (type === 'result') {
      const home = d.by === 'home';
      buzz(d.res === 'gol' ? [30, 50, 80] : 45);
      if (d.res === 'gol') {
        sound.net();
        if (home) { shoutText('Gol!', 'Il Maradona esplode'); screens.userData.paint('Gol!', 'Casa Azzurra'); hype = 1; sound.roar(1, 6); sound.announce('media/audio/speaker-gol.mp3', 0.1); }
        else { shoutText('Gol degli ospiti', d.early ? 'Ti sei buttato troppo presto: ti ha letto' : 'Spiazzato'); sound.roar(0.12, 1); }
      } else if (d.res === 'parata') {
        if (home) { shoutText('Parato', 'Il portiere ospite ci arriva'); sound.roar(0.3, 2); }
        else { shoutText('Parata!', 'Il Maradona è in piedi'); hype = 1; sound.roar(1, 5); sound.announce('media/audio/speaker-parata.mp3', 0.1); }
      } else if (home) { shoutText('Fuori!', 'Troppa potenza o troppo angolo'); sound.roar(0.2, 1.5); }
      else { shoutText('Fuori!', 'Gli ospiti sbagliano'); hype = Math.max(hype, 0.8); sound.roar(0.8, 3); }
      return;
    }
    if (type === 'end') {
      if (d.win === 'home') { shoutText('Napoli vince!', `${d.h} a ${d.a} ai rigori`); screens.userData.paint('Napoli', `${d.h}-${d.a} ai rigori`); hype = 1; sound.roar(1, 8); }
      else shoutText('Vincono gli ospiti', `${d.a} a ${d.h} ai rigori`);
      recordPenalties(d);
    }
  }
  function shootAt(x, y) { kick.tap(x, y); }

  /* ---------- record dei rigori e sfida via link (#sfida=4-3&da=Nome) ---------- */
  const PK_KEY = 'casa-azzurra:rigori';
  const readJSON = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') || d; } catch { return d; } };
  const writeJSON = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* niente memoria: pazienza */ } };
  const pkRec = readJSON(PK_KEY, { giocate: 0, vinte: 0, best: null });
  let challenge = null; // { h, a, da } dal link
  let lastGame = null;
  const pkScore = (r) => (r ? (r.h - r.a) * 10 + r.h : -1e9); // vince lo scarto, a parità più gol
  function recordPenalties(d) {
    lastGame = { h: d.h, a: d.a };
    pkRec.giocate++; if (d.win === 'home') pkRec.vinte++;
    if (d.win === 'home' && pkScore(lastGame) > pkScore(pkRec.best)) pkRec.best = { ...lastGame };
    writeJSON(PK_KEY, pkRec);
    if (challenge) {
      const won = pkScore(lastGame) > pkScore(challenge), tie = pkScore(lastGame) === pkScore(challenge);
      setTimeout(() => shoutText(won ? 'Sfida vinta' : tie ? 'Pari' : 'Sfida persa', `${challenge.da || 'Il tuo amico'}: ${challenge.h}-${challenge.a} · tu: ${d.h}-${d.a}`), 2200);
    }
    challengeBtn.hidden = false;
  }
  // pulsante "Sfida un amico" nel pannello di fine lotteria
  const challengeBtn = document.createElement('button');
  challengeBtn.type = 'button'; challengeBtn.className = 'mini'; challengeBtn.textContent = 'Sfida un amico'; challengeBtn.hidden = true;
  document.querySelector('.pk__end')?.appendChild(challengeBtn);
  challengeBtn.addEventListener('click', () => {
    if (!lastGame) return;
    const name = (readJSON(PASS_KEY, {}).nome || '').trim();
    const url = `${location.origin}${location.pathname}#sfida=${lastGame.h}-${lastGame.a}${name ? `&da=${encodeURIComponent(name)}` : ''}`;
    shareLink(url, `Ai rigori al Maradona ho fatto ${lastGame.h} a ${lastGame.a}. Riesci a fare meglio?`, challengeBtn);
  });
  /** condivide con il pannello di sistema, altrimenti copia negli appunti; il pulsante conferma a voce bassa */
  async function shareLink(url, text, btn) {
    const label = btn.textContent;
    const done = (msg) => { btn.textContent = msg; setTimeout(() => { btn.textContent = label; }, 2200); };
    if (navigator.share && isMobile) { try { await navigator.share({ title: 'Casa Azzurra', text, url }); return; } catch { /* annullato: si prova a copiare */ } }
    try { await navigator.clipboard.writeText(url); done('Link copiato'); } catch { window.prompt('Copia il link', url); }
  }

  /* ---------- formazione del giorno e presentazione dello speaker ---------- */
  const xiBtn = $('#x-xi'), xiPop = $('#xipop');
  const lineup = createLineup({
    roster: roster ? roster.giocatori : [], squad, sound, camera,
    paint: (a, b) => screens.userData.paint(a, b),
    onStart: () => {
      closeSheet(); setDep(''); stopKick(); unfocus(); closePanel(); closePops();
      if (flyTw) { flyTw.kill(); flyTw = null; }
      tip.classList.remove('is-on');
      mode = 'show'; controls.state.enabled = false;
      camera.clearViewOffset();
      squad.group.visible = true; press(squadBtn, true);
      marker.visible = false; labels.visible = false;
      $('#cine-cap').dataset.k = 'Formazione'; $('#cine-cap').textContent = 'Presentazione';
      $('#cine-skip').textContent = 'Salta';
      document.body.classList.add('is-cinema', 'is-seated');
      press(xiBtn, true);
      lockScroll(true);
    },
    onEnd: (finished) => {
      lockScroll(false);
      document.body.classList.remove('is-cinema');
      $('#cine-cap').dataset.k = 'Volo'; $('#cine-skip').textContent = 'Salta il volo';
      press(xiBtn, false);
      if (mode === 'show') {
        const look = camera.position.clone().add(new THREE.Vector3(0, 0, -20).applyQuaternion(camera.quaternion));
        controls.setSeat(camera.position.clone(), look, camera.fov); controls.state.yawLimit = Math.PI; controls.state.enabled = true; mode = 'seat';
      }
      $('#sel-title').textContent = 'Formazione del giorno';
      $('#sel-hint').textContent = finished ? 'Squadra presentata. Trascina per guardarti intorno, "In campo" per tornare alla rosa.' : 'Presentazione interrotta.';
      $('#stats').hidden = true;
    },
  });
  function stopShow() { if (lineup.active) lineup.stop(); }
  xiBtn.addEventListener('click', () => {
    if (lineup.active) { lineup.stop(); return; }
    const open = xiPop.hidden; closePops(); xiPop.hidden = !open;
    xiBtn.setAttribute('aria-expanded', String(open));
    if (open) lineup.renderEditor();
  });
  $('#xi-deploy').addEventListener('click', () => {
    if (mode === 'flying') return;
    stopKick(); closePops();
    squad.group.visible = true; press(squadBtn, true);
    lineup.deploy();
    $('#sel-title').textContent = 'Formazione del giorno';
    $('#sel-hint').textContent = `${MODULI[lineup.state.mod].label}${lineup.state.custom ? '' : ' · esempio, non ufficiale'}. Titolari sul prato, panchina lungo la linea laterale.`;
    const portrait = camera.aspect < 1;
    flyView(new THREE.Vector3(-8, portrait ? 34 : 24, portrait ? 48 : 44), new THREE.Vector3(-28, 0, 0), portrait ? 70 : 48, 1.2);
    $('#stats').hidden = true;
  });
  $('#xi-present').addEventListener('click', () => { if (mode !== 'flying') lineup.present(); });
  $('#xi-share').addEventListener('click', (e) => shareLink(lineup.shareUrl(), `La mia formazione del Napoli: ${MODULI[lineup.state.mod].label}`, e.currentTarget));
  $('#xi-reset').addEventListener('click', () => { closePops(); lineup.undeploy(); });

  /* ---------- pass del tifoso: un'immagine con nome, posto, formazione e record ai rigori ---------- */
  const PASS_KEY = 'casa-azzurra:pass';
  const passBtn = $('#x-pass'), passPop = $('#passpop'), passName = $('#p-name');
  // l'anteprima nasce qui, senza src vuoto nell'HTML: si mostra solo quando il pass è stato creato
  const passImg = document.createElement('img');
  passImg.id = 'p-img'; passImg.className = 'pass__img'; passImg.alt = 'Anteprima del pass del tifoso'; passImg.hidden = true;
  $('#p-actions').before(passImg);
  passName.value = readJSON(PASS_KEY, {}).nome || '';
  passBtn.addEventListener('click', () => {
    const open = passPop.hidden; closePops(); passPop.hidden = !open;
    passBtn.setAttribute('aria-expanded', String(open));
    if (open) passName.focus({ preventScroll: true });
  });
  let passBlob = null;
  $('#passpop').addEventListener('submit', async (e) => {
    e.preventDefault();
    const nome = passName.value.trim().slice(0, 22) || 'Tifoso azzurro';
    writeJSON(PASS_KEY, { nome });
    const seat = selected >= 0 ? seatInfo(selected) : null;
    const c = drawPass({
      nome,
      posto: seat ? { settore: seat.block.sector.name, anello: seat.block.tier.name, fila: seat.row, posto: seat.seat } : null,
      mod: MODULI[lineup.state.mod].label, custom: lineup.state.custom,
      xi: lineup.state.xi.map((n) => (roster ? roster.giocatori.find((p) => p.numero === n) : null)).filter(Boolean),
      slots: MODULI[lineup.state.mod].slots,
      rigori: pkRec,
      campo: (() => { const L = fieldLayout(); return L && L.any ? { ...L, lim: { x: S.pitch.length / 2, z: S.pitch.width / 2 } } : null; })(),
    });
    passBlob = await new Promise((r) => c.toBlob(r, 'image/png'));
    if (passImg.src) URL.revokeObjectURL(passImg.src);
    passImg.src = URL.createObjectURL(passBlob); passImg.hidden = false;
    $('#p-actions').hidden = false;
    sound.shutter();
  });
  $('#p-down').addEventListener('click', () => {
    if (!passBlob) return;
    const a = document.createElement('a'); a.download = 'pass-casa-azzurra.png'; a.href = passImg.src; a.click();
  });
  $('#p-share').addEventListener('click', async (e) => {
    if (!passBlob) return;
    const file = new File([passBlob], 'pass-casa-azzurra.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Il mio pass Casa Azzurra' }); return; } catch { /* annullato */ }
    }
    const pos = posString();
    shareLink(`${location.origin}${location.pathname}#${lineup.toHash()}${pos ? `&pos=${pos}` : ''}`, 'Il mio Napoli in 3D', e.currentTarget);
  });

  /* ---------- link in arrivo: formazione o sfida ai rigori ---------- */
  const invite = $('#invite');
  function showInvite(text, cta, act) {
    invite.querySelector('p').textContent = text;
    const b = invite.querySelector('[data-act="go"]'); b.textContent = cta;
    b.onclick = () => { invite.hidden = true; goExplorer(act); };
    invite.hidden = false;
  }
  invite.querySelector('[data-act="close"]').addEventListener('click', () => { invite.hidden = true; });
  /** porta la pagina all'esploratore e poi esegue l'azione */
  function goExplorer(act) {
    const run = () => { if (mode === 'intro') enterExplorer(); act(); };
    if (document.body.classList.contains('is-exploring')) { run(); return; }
    const el = document.getElementById('posti');
    if (lenis && lenis.scrollTo) lenis.scrollTo(el, { immediate: true, force: true }); else el.scrollIntoView();
    ScrollTrigger.refresh();
    requestAnimationFrame(() => requestAnimationFrame(run));
  }
  const sfida = /(?:^|[#&])sfida=(\d{1,2})-(\d{1,2})(?:&da=([^&]*))?/.exec(location.hash);
  if (sfida) {
    let da = ''; try { da = decodeURIComponent(sfida[3] || '').replace(/[<>]/g, '').slice(0, 22); } catch { da = ''; }
    challenge = { h: +sfida[1], a: +sfida[2], da };
    showInvite(`${da || 'Un amico'} ti sfida ai rigori: ha vinto ${challenge.h} a ${challenge.a}. Riesci a fare meglio?`, 'Accetta la sfida', () => startKick());
  } else if (lineup.fromLink) {
    const s = lineup.state;
    showInvite(`Ti hanno mandato una formazione: ${MODULI[s.mod].label}. Lo speaker la presenta allo stadio.`, 'Presentala', () => lineup.present());
  }

  // durante volo e presentazione la pagina non scorre: rotella, tocco e tasti di scorrimento non interrompono la sequenza
  let scrollLocked = false;
  const blockScroll = (e) => { if (scrollLocked) e.preventDefault(); };
  const blockKeys = (e) => { if (scrollLocked && [' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key) && !/input|textarea|select/i.test(e.target.tagName)) e.preventDefault(); };
  addEventListener('wheel', blockScroll, { passive: false });
  addEventListener('touchmove', blockScroll, { passive: false });
  addEventListener('keydown', blockKeys);
  function lockScroll(on) {
    scrollLocked = on;
    if (lenis) { if (on) lenis.stop?.(); else lenis.start?.(); }
  }
  // volo del drone: da sopra la Mostra d'Oltremare, Piazzale Tecchio, il tetto, giù fino al prato
  const droneBtn = $('#x-drone'), cine = $('#cine');
  const dronePath = new THREE.CatmullRomCurve3([
    [640, 190, 760], [420, 120, 480], [320, 78, 230], [255, 58, 70], [180, 64, 6], [118, 60, 0], [52, 40, -6], [0, 18, -14], [-26, 5, -22],
  ].map((p) => new THREE.Vector3(...p)), false, 'centripetal', 0.5);
  const droneEnd = { look: new THREE.Vector3(0, 2, 0) };
  let droneTween = null;
  function startDrone() {
    if (mode === 'flying') return;
    stopKick(); stopShow(); unfocus(); closePops();
    mode = 'flying'; controls.state.enabled = false;
    press(droneBtn, true);
    document.body.classList.add('is-cinema');
    marker.visible = false; labels.visible = false;
    camera.clearViewOffset();
    const k = { t: 0 };
    const P = new THREE.Vector3(), L = new THREE.Vector3(), A = new THREE.Vector3();
    sound.roar(0.25, 6);
    sound.drone(true);
    lockScroll(true);
    droneTween = gsap.to(k, {
      t: 1, duration: reducedMotion ? 0.01 : 26, ease: 'sine.inOut',
      onUpdate: () => {
        dronePath.getPointAt(k.t, P);
        dronePath.getPointAt(Math.min(1, k.t + 0.035), A);
        A.y -= 14 * (1 - k.t);
        // nell'ultimo tratto lo sguardo si posa sul centro del campo
        L.copy(A).lerp(droneEnd.look, smooth(0.62, 0.95, k.t));
        camera.position.copy(P); camera.lookAt(L);
        camera.fov = 52 - 10 * k.t; camera.updateProjectionMatrix();
        const cap = k.t < 0.25 ? 'Mostra d\'Oltremare' : k.t < 0.45 ? 'Piazzale Tecchio' : k.t < 0.62 ? 'La copertura del 1990' : 'Il prato';
        if (cine.dataset.cap !== cap) { cine.dataset.cap = cap; $('#cine-cap').textContent = cap; }
      },
      onComplete: () => endDrone(P.clone(), L.clone()),
    });
  }
  function endDrone(eye, look) {
    droneTween = null;
    lockScroll(false);
    sound.drone(false);
    press(droneBtn, false);
    document.body.classList.remove('is-cinema');
    document.body.classList.add('is-seated');
    controls.setSeat(eye || camera.position.clone(), look || droneEnd.look, camera.fov);
    controls.state.yawLimit = Math.PI; controls.state.enabled = true; mode = 'seat';
    $('#sel-title').textContent = 'A bordo campo';
    $('#sel-hint').textContent = 'Fine del volo. Trascina per guardarti intorno.';
    $('#stats').hidden = true;
  }
  droneBtn.addEventListener('click', () => { if (droneTween) { droneTween.progress(1); } else startDrone(); });
  $('#cine-skip').addEventListener('click', () => { if (droneTween) droneTween.progress(1); else stopShow(); });

  // suono
  const soundBtn = $('#x-sound');
  soundBtn.addEventListener('click', () => sound.toggle());
  sound.onChange((v) => press(soundBtn, v));
  // l'atmosfera parte al primo tocco o clic sulla pagina (non sul pulsante del suono, che decide da sé)
  sound.armAuto(soundBtn);
  const snd = $('#snd');
  snd.addEventListener('click', () => sound.toggle());
  sound.onChange((v) => snd.setAttribute('aria-pressed', String(v)));

  // foto: scatto della vista corrente con la firma del progetto
  $('#x-photo').addEventListener('click', () => {
    renderer.render(scene, camera);
    const src = renderer.domElement;
    const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
    const g = c.getContext('2d');
    g.drawImage(src, 0, 0);
    const u = c.width / 1000;
    const gr = g.createLinearGradient(0, c.height * 0.72, 0, c.height); gr.addColorStop(0, 'rgba(7,11,20,0)'); gr.addColorStop(1, 'rgba(7,11,20,.82)');
    g.fillStyle = gr; g.fillRect(0, c.height * 0.7, c.width, c.height * 0.3);
    g.fillStyle = '#fff'; g.font = `400 ${Math.round(34 * u)}px beNapoli, sans-serif`; g.textBaseline = 'alphabetic';
    g.fillText('CASA ', 28 * u, c.height - 54 * u);
    const w = g.measureText('CASA ').width; g.fillStyle = '#37b6ea'; g.fillText('AZZURRA', 28 * u + w, c.height - 54 * u);
    g.fillStyle = '#d6dfea'; g.font = `500 ${Math.round(15 * u)}px "JetBrains Mono", monospace`;
    const where = mode === 'seat' ? `${$('#sel-title').textContent} · ${$('#sel-hint').textContent}`.slice(0, 90) : 'Stadio Diego Armando Maradona · Fuorigrotta, Napoli';
    g.fillText(where.toUpperCase(), 28 * u, c.height - 26 * u);
    const a = document.createElement('a');
    a.download = `casa-azzurra-${Date.now()}.jpg`;
    a.href = c.toDataURL('image/jpeg', 0.92);
    a.click();
    sound.shutter();
    const fl = $('#flash'); gsap.fromTo(fl, { opacity: 0.9 }, { opacity: 0, duration: 0.7, ease: 'power2.out' });
  });

  function closePops() {
    timePop.hidden = true; choreoPop.hidden = true; xiPop.hidden = true; passPop.hidden = true;
    $('#findpop').hidden = true; $('#b-find').setAttribute('aria-expanded', 'false');
    timeBtn.setAttribute('aria-expanded', 'false'); choreoBtn.setAttribute('aria-expanded', 'false');
    xiBtn.setAttribute('aria-expanded', 'false'); passBtn.setAttribute('aria-expanded', 'false');
  }
  const compassNeedle = $('#compass-dial'), compassTxt = $('#compass-txt');
  const fwd = new THREE.Vector3();
  const DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];

  // API per i test automatici
  window.__exp = {
    selectSeat: (sector, tier, row, seat) => { const b = blocksBy[sector][tier]; const i = b.rows[row - 1].first + seat - 1; selectSeat(i, { syncForm: true }); return i; },
    flyToSeat: (i) => flyToSeat(i), toOverview, lineup, stopShow, camera, toField, setHour: (h) => setHour(h, false), startKick, shootAt, kick, sound, startDrone, droneTo: (t) => { if (droneTween) droneTween.progress(t); }, get droneT() { return droneTween ? droneTween.progress() : -1; }, choreo: (txt) => { choreoText.value = txt; $('#choreopop').requestSubmit(); }, torches: () => torchBtn.click(), focusHero: (n) => focusHero(heroes.items[n]), get heroesReady() { return heroes.items.every((h) => h.loaded); }, get mode() { return mode; }, get moving() { return moving; }, cardU: (n) => { const u = squad.cardOf(n).userData; return { f: u.f, spin: u.spin, h: u.h }; }, get kickState() { return kick.state; }, cardXY: (n, h = 0.5) => { const c = squad.cardOf(n); const v = c.localToWorld(new THREE.Vector3(0, 1.97 * h, 0)).project(camera); return { x: (v.x * 0.5 + 0.5) * window.innerWidth, y: (-v.y * 0.5 + 0.5) * window.innerHeight, wx: c.position.x, wz: c.position.z }; }, model, squad: squad.list,
  };

  // decentramento ottico: sposta lo stadio di lato senza ruotare la camera (lascia spazio ai testi)
  let shiftNow = null;
  function setShift(s) {
    if (s === shiftNow) return;
    shiftNow = s;
    const w = window.innerWidth, h = window.innerHeight;
    if (Math.abs(s) < 1e-4) camera.clearViewOffset();
    else camera.setViewOffset(w, h, -s * w, 0, w, h);
  }
  stage.onResize?.(() => { const s = shiftNow; shiftNow = null; setShift(s ?? 0); });

  /* ---------- frame ---------- */
  // gli extra (quartiere, spettacolo, suono) non devono mai fermare il disegno dello stadio:
  // se uno di loro lancia un errore viene spento e il resto continua
  const extrasOff = new Set();
  const safe = (name, fn) => { if (extrasOff.has(name)) return; try { fn(); } catch (e) { extrasOff.add(name); console.warn(`[casa-azzurra] ${name} disattivato:`, e); } };
  stage.onFrame((t, dt) => safe('extra', () => frameExtras(t, dt)));
  // diagnostica: fotogrammi al secondo e programmi compilati
  let dF = 0, dT = 0, dFirst = true;
  stage.onFrame((t, dt) => {
    if (dFirst) { dFirst = false; diag('primo fotogramma'); }
    dF++; dT += dt;
    if (dT > 2) { diag(`fps ${(dF / dT).toFixed(0)} · draw ${renderer.info.render.calls} · programmi ${renderer.info.programs.length} · modo ${mode}`); dF = 0; dT = 0; }
  });
  function frameExtras(t, dt) {
    nowT = t;
    if (city) {
      city.update(t, dt, camera, cityNight);
      const r = camera.position.length();
      city.labels.visible = (mode === 'orbit' || mode === 'intro') && r > 200;
      const lo = THREE.MathUtils.clamp((r - 200) / 120, 0, 1);
      for (const sp of city.labels.children) sp.material.opacity = lo;
    }
    if (horizon) horizon.update(camera, scene.fog.color, skyU.uLow.value);
    // il terreno neutro segue la camera: arriva sempre fin sotto i rilievi all'orizzonte
    ground.position.x = camera.position.x; ground.position.z = camera.position.z;
    choreo.update(t);
    crowdLights.update(t, renderer, cityNight);
    hype = Math.max(0, hype - dt * 0.07);
    fans.uniforms.uHype.value = 0.6 + hype * 0.4;
    if (sound.on) {
      const ang = Math.atan2(camera.position.z, camera.position.x) / (Math.PI * 2) + 0.5;
      const od = Math.abs(((ang - fans.uniforms.uOla.value + 0.5) % 1 + 1) % 1 - 0.5);
      const inside = THREE.MathUtils.clamp(1 - (camera.position.length() - 60) / 200, 0, 1);
      // da che lato arriva l'onda: destra (+1) o sinistra (-1) rispetto a dove si guarda
      const wa = (fans.uniforms.uOla.value - 0.5) * Math.PI * 2;
      camera.getWorldDirection(fwd);
      const wx = Math.cos(wa) * 100 - camera.position.x, wz = Math.sin(wa) * 60 - camera.position.z;
      const side = (-fwd.z * wx + fwd.x * wz) / (Math.hypot(wx, wz) || 1);
      // anche da fuori lo stadio si sente un po' di ola, lontana
      const near = Math.max(inside, 0.25);
      sound.update(inside, Math.exp(-od * od * 160) * near, hype, side);
    }
    if (horizon) {
      camera.getWorldDirection(fwd);
      const e = fwd.x * horizon.east[0] + fwd.z * horizon.east[1], n = fwd.x * horizon.north[0] + fwd.z * horizon.north[1];
      const hd = (THREE.MathUtils.radToDeg(Math.atan2(e, n)) + 360) % 360;
      compassNeedle.style.transform = `rotate(${(-hd).toFixed(1)}deg)`;
      compassTxt.textContent = `${DIRS[Math.round(hd / 45) % 8]} ${Math.round(hd)}°`;
    }
  }
  /* ---------- etichetta del giocatore: agganciata alla figurina (o al busto 3D), la segue ovunque vada ---------- */
  const plabel = $('#plabel');
  const plNum = plabel.querySelector('.plabel__num'), plFirst = plabel.querySelector('.plabel__first');
  const plLast = plabel.querySelector('.plabel__last'), plRole = plabel.querySelector('.plabel__role');
  function setPlabel(pl, hero = null, ms = 0) {
    clearTimeout(plTimer); plTimer = 0;
    if (!pl) { plTarget = null; plabel.classList.remove('is-on'); return; }
    const same = plTarget && plTarget.pl === pl;
    plTarget = { pl, hero, card: hero ? null : squad.cardOf(pl.numero) };
    if (!same) {
      plNum.textContent = pl.numero;
      plFirst.textContent = pl.nome || '';
      plLast.textContent = pl.cognome;
      plRole.textContent = ROLE[pl.ruolo];
      // riparte l'apertura a tendina a ogni cambio di giocatore
      plabel.classList.remove('is-on'); void plabel.offsetWidth;
      placePlabel();
      plabel.classList.add('is-on');
    }
    if (ms) plTimer = setTimeout(() => setPlabel(null), ms);
  }
  function hidePlabelSoon() {
    if (plTarget && !plTimer && !drag) plTimer = setTimeout(() => setPlabel(null), 280);
  }
  function placePlabel() {
    if (!plTarget) return;
    if (!squad.group.visible || focused || (mode !== 'orbit' && mode !== 'seat')) { setPlabel(null); return; }
    const { hero, card } = plTarget;
    if (hero) proj.copy(hero.head); else if (card) squad.topOf(card, proj); else return;
    proj.project(camera);
    const on = proj.z < 1 && Math.abs(proj.x) < 1.15 && Math.abs(proj.y) < 1.15;
    plabel.style.visibility = on ? '' : 'hidden';
    if (on) pinLabel(plabel);
  }

  /* ---------- modalità Sposta: figurine e busti si trascinano sul prato (mouse e dito) ---------- */
  const moveBtn = $('#b-move'), lineBtn = $('#b-line');
  const gestureEl = $('#gesture'), gestureTxt = gestureEl.textContent;
  let movedOnce = false;
  /** le figurine non si compenetrano: chi viene urtato scivola via; contro un busto è la carta a fermarsi */
  const CARD_R = 0.95, HERO_R = 1.55;
  function pushApart(obj, isHero) {
    const r = isHero ? HERO_R : CARD_R;
    for (const c of squad.cards) {
      if (c === obj) continue;
      let dx = c.position.x - obj.position.x, dz = c.position.z - obj.position.z;
      let d = Math.hypot(dx, dz);
      if (d >= r) continue;
      if (d < 1e-4) { dx = 1; dz = 0; d = 1; }
      gsap.killTweensOf(c.position);
      c.position.x = THREE.MathUtils.clamp(c.position.x + (dx / d) * (r - d), -LIM_X, LIM_X);
      c.position.z = THREE.MathUtils.clamp(c.position.z + (dz / d) * (r - d), -LIM_Z, LIM_Z);
    }
    for (const it of heroes.items) {
      const h = it.holder;
      if (h === obj) continue;
      let dx = obj.position.x - h.position.x, dz = obj.position.z - h.position.z;
      let d = Math.hypot(dx, dz);
      const rr = isHero ? HERO_R * 1.6 : HERO_R;
      if (d >= rr) continue;
      if (d < 1e-4) { dx = 0; dz = 1; d = 1; }
      obj.position.x = THREE.MathUtils.clamp(h.position.x + (dx / d) * rr, -LIM_X, LIM_X);
      obj.position.z = THREE.MathUtils.clamp(h.position.z + (dz / d) * rr, -LIM_Z, LIM_Z);
    }
  }
  const fp = new THREE.Vector3(), mvFwd = new THREE.Vector3(), mvSide = new THREE.Vector3();
  const LIM_X = S.pitch.length / 2 - 1.5, LIM_Z = S.pitch.width / 2 - 1.5;
  function setMoving(on) {
    if (on && (kickMode || mode === 'show' || mode === 'flying' || mode === 'intro')) return;
    moving = on;
    press(moveBtn, on);
    lineBtn.hidden = !on;
    document.body.classList.toggle('is-moving', on);
    gestureEl.textContent = on ? 'Trascina una figurina o un busto sul prato · "Sposta" per finire' : gestureTxt;
    if (!on) { endDrag(); if (coachHook && movedOnce) coachHook('rigori'); return; }
    unfocus();
    squad.group.visible = true; press(squadBtn, true);
    if (mode === 'orbit') toField();
    else document.body.classList.add('is-seated');
  }
  moveBtn.addEventListener('click', () => setMoving(!moving));
  // "In fila": tutti tornano al loro posto (la formazione, se è schierata, oppure la fila a metà campo)
  lineBtn.addEventListener('click', () => {
    if (lineup.arranged) lineup.deploy(1.2); else squad.arrange(null, 1.2);
    for (const it of heroes.items) gsap.to(it.holder.position, { x: it.x, z: it.z, duration: 1.2, ease: 'power2.inOut' });
    hashSet('pos', '');
  });
  // in cattura: se il dito parte da un giocatore la camera non si muove, si sposta il giocatore
  hit.addEventListener('pointerdown', (e) => {
    if (!moving || drag || e.button > 0 || (mode !== 'orbit' && mode !== 'seat')) return;
    const pl = pickPlayer(e.clientX, e.clientY);
    if (!pl) return;
    const hero = lastHero;
    const obj = hero ? hero.holder : squad.cardOf(pl.numero);
    if (!obj) return;
    e.stopImmediatePropagation(); e.preventDefault();
    try { hit.setPointerCapture(e.pointerId); } catch { /* puntatore già rilasciato */ }
    gsap.killTweensOf(obj.position);
    drag = { id: e.pointerId, obj, pl, hero, x: e.clientX, y: e.clientY };
    movedOnce = true;
    if (!hero) gsap.to(obj.userData, { h: 0.55, duration: 0.25, ease: 'power2.out', overwrite: 'auto' });
    setPlabel(pl, hero);
    buzz(12);
    plabel.classList.add('is-drag');
    hit.style.cursor = 'grabbing';
  }, { capture: true });
  hit.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    e.stopImmediatePropagation();
    // spostamento in spazio schermo: destra/sinistra lungo la vista, su/giù = più lontano/più vicino sul prato.
    // Con la camera bassa a bordo campo un raggio sul piano del prato è troppo instabile.
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY;
    drag.obj.getWorldPosition(fp);
    const dist = camera.position.distanceTo(fp);
    const k = (2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)) / window.innerHeight;
    camera.getWorldDirection(mvFwd); mvFwd.y = 0; mvFwd.normalize();
    mvSide.set(-mvFwd.z, 0, mvFwd.x);
    fp.addScaledVector(mvSide, dx * k).addScaledVector(mvFwd, -dy * k * 2.2);
    // mai dietro la camera né troppo addosso
    const ahead = (fp.x - camera.position.x) * mvFwd.x + (fp.z - camera.position.z) * mvFwd.z;
    if (ahead < 3) fp.addScaledVector(mvFwd, 3 - ahead);
    const p = drag.obj.parent.worldToLocal(fp);
    drag.obj.position.x = THREE.MathUtils.clamp(p.x, -LIM_X, LIM_X);
    drag.obj.position.z = THREE.MathUtils.clamp(p.z, -LIM_Z, LIM_Z);
    pushApart(drag.obj, !!drag.hero);
  }, { capture: true });
  function endDrag(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    if (e) e.stopImmediatePropagation();
    if (!drag.hero) gsap.to(drag.obj.userData, { h: 0, duration: 0.5, ease: 'back.out(2.2)', overwrite: 'auto' });
    const { pl, hero } = drag;
    drag = null;
    plabel.classList.remove('is-drag');
    hit.style.cursor = moving ? 'grab' : '';
    setPlabel(pl, hero, moving ? 4000 : 1800);
    savePositions();
  }
  hit.addEventListener('pointerup', endDrag, { capture: true });
  hit.addEventListener('pointercancel', endDrag, { capture: true });

  /* ---------- scheda del giocatore: dati ufficiali (rosa.json), la camera vola davanti alla figurina ---------- */
  const sheet = $('#sheet');
  const sh = Object.fromEntries(['big', 'photo', 'k', 'first', 'last', 'num', 'role', 'born', 'naz', 'season', 'kpi', 'more', 'voice', 'chant', 'prev', 'next', 'prev-t', 'next-t', 'src', 'close', 'cmp', 'vs', 'kick', 'card', 'link', 'live'].map((k) => [k, $('#sh-' + k)]));
  let shReturn = null;
  const shImg = new Image(); shImg.alt = ''; shImg.decoding = 'async'; shImg.width = 512; shImg.height = 720;
  sh.photo.append(shImg);
  const fmtN = (v) => { const n = Number(String(v).replace(',', '.')); return Number.isFinite(n) ? n.toLocaleString('it-IT') : v; };
  function ageOf(dmy) {
    const [d, m, y] = String(dmy || '').split('/').map(Number);
    if (!y) return null;
    const now = new Date();
    let a = now.getFullYear() - y;
    if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) a--;
    return a;
  }
  let shSprite = null, shClips = null;
  async function shLoadVoices() {
    if (shClips) return;
    try {
      const [j, buf] = await Promise.all([fetch('media/audio/formazione.json').then((r) => r.json()), sound.loadSprite('media/audio/formazione.mp3')]);
      shClips = j.clip; shSprite = buf;
    } catch { shClips = {}; }
  }
  async function shSay(id) {
    if (!sound.on) soundBtn.click();
    await shLoadVoices();
    const c = shClips[id];
    if (c && shSprite) sound.clip(shSprite, c[0], c[1]);
  }
  const shCard = new THREE.Vector3();
  function flyToCard(pl) {
    const card = squad.cardOf(pl.numero);
    if (!card) return;
    card.getWorldPosition(shCard);
    const dir = new THREE.Vector3(camera.position.x - shCard.x, 0, camera.position.z - shCard.z);
    if (dir.lengthSq() < 1e-4) dir.set(0, 0, 1);
    dir.normalize();
    const narrow = window.innerWidth <= 760;
    const s = card.userData.s || 1;
    const eye = shCard.clone().addScaledVector(dir, (narrow ? 9 : 6.2) * s);
    eye.y = (narrow ? 2.1 : 1.5) * s;
    // la figurina va a sinistra (scheda a destra) o in alto (scheda in basso su mobile)
    const right = new THREE.Vector3(dir.z, 0, -dir.x);
    const look = shCard.clone().addScaledVector(right, narrow ? 0 : 1.6 * s);
    look.y = (narrow ? -0.35 : 1.3) * s;
    const fov = narrow ? 52 : 40;
    marker.visible = false; labels.visible = false;
    document.body.classList.add('is-seated');
    fly(eye, look, fov, () => { controls.setSeat(eye, look, fov); controls.state.yawLimit = 0.8; mode = 'seat'; }, 1.5);
  }
  function openSheet(pl, { fly: doFly = true } = {}) {
    if (!pl || kickMode || mode === 'show' || (lineup && lineup.active)) return;
    const changed = sheetPl !== pl;
    sheetPl = pl;
    const meta = roster && roster.schede;
    sh.big.textContent = pl.numero;
    shImg.src = pl.foto || `media/rosa/${pl.slug}.webp`;
    sh.k.textContent = `Scheda giocatore · ${pl.reparto || ROLE[pl.ruolo]}`;
    sh.first.textContent = pl.nome || '';
    sh.last.textContent = pl.cognome;
    sh.num.textContent = pl.numero;
    sh.role.textContent = ROLE[pl.ruolo];
    const a = ageOf(pl.nascita);
    sh.born.textContent = pl.nascita ? `${pl.nascita}${a != null ? ` · ${a} anni` : ''}` : '—';
    sh.naz.textContent = pl.nazionalita || '—';
    sh.season.textContent = (roster && roster.stagione) || '';
    const st = pl.stats || [];
    sh.kpi.innerHTML = st.slice(0, 4).map(([k, v]) => { const r = rankOf(k, v); return `<div><b data-v="${String(v).replace(/[^\d.]/g, '')}">${fmtN(v)}</b><span>${k}</span>${r.txt ? `<i>${r.txt}</i>` : ''}</div>`; }).join('');
    sh.more.innerHTML = st.length
      ? st.slice(4).map(([k, v]) => { const r = rankOf(k, v); return `<div style="--w:${r.pct}%"><dt>${k}${r.txt ? `<em>${r.txt}</em>` : ''}</dt><dd>${fmtN(v)}</dd></div>`; }).join('')
      : `<p class="sheet__none">Nessuna statistica di questa stagione sulla pagina ufficiale${meta ? ` al ${meta.rilevato.split('-').reverse().join('/')}` : ''}.</p>`;
    sh.kpi.hidden = !st.length;
    const url = `https://sscnapoli.it/stagione/rosa/${pl.slug}`;
    sh.src.innerHTML = `Dati ufficiali dalla <a href="${url}" target="_blank" rel="noopener">pagina del giocatore su sscnapoli.it</a>${meta ? `, rilevati il ${meta.rilevato.split('-').reverse().join('/')}` : ''}: le statistiche cambiano partita dopo partita.`;
    const i = squad.list.indexOf(pl), n = squad.list.length;
    const prev = squad.list[(i - 1 + n) % n], next = squad.list[(i + 1) % n];
    sh['prev-t'].textContent = `${prev.numero} ${prev.cognome}`;
    sh['next-t'].textContent = `${next.numero} ${next.cognome}`;
    sh.prev.dataset.n = prev.numero; sh.next.dataset.n = next.numero;
    // confronto: solo con lo stesso reparto, così le voci statistiche coincidono
    sh.cmp.innerHTML = '<option value="">con…</option>' + squad.list.filter((q) => q !== pl && q.ruolo === pl.ruolo && (q.stats || []).length)
      .map((q) => `<option value="${q.numero}">${q.numero} ${q.cognome}</option>`).join('');
    sh.cmp.disabled = !st.length || sh.cmp.options.length < 2;
    showCompare(null);
    hashSet('g', String(pl.numero));
    sh.live.textContent = `Scheda di ${[pl.nome, pl.cognome].filter(Boolean).join(' ')}, ${ROLE[pl.ruolo]}`;
    if (sheet.hidden) shReturn = document.activeElement && document.activeElement !== document.body ? document.activeElement : null;
    if (changed || sheet.hidden) {
      buzz(8);
      if (doFly && !reducedMotion) setTimeout(() => { if (sheetPl === pl) squad.flip(pl.numero); }, 650);
      sheet.hidden = false;
      try { sh.close.focus({ preventScroll: true }); } catch { /* vecchi browser */ }
      sheet.classList.remove('is-in'); void sheet.offsetWidth; sheet.classList.add('is-in');
      sheet.querySelector('.sheet__body').scrollTop = 0;
      // i numeri salgono da zero
      if (!reducedMotion) sh.kpi.querySelectorAll('b').forEach((b, k) => {
        const to = Number(b.dataset.v);
        if (!Number.isFinite(to)) return;
        const o = { v: 0 };
        gsap.to(o, { v: to, duration: 1.1, delay: 0.25 + k * 0.08, ease: 'power2.out', onUpdate: () => { b.textContent = Math.round(o.v).toLocaleString('it-IT'); } });
      });
    }
    document.body.classList.add('has-sheet');
    closePanel(); closePops();
    squad.highlight(pl.numero);
    screens.userData.paint(`${pl.numero} ${pl.cognome}`, ROLE[pl.ruolo]);
    shLoadVoices().then(() => {
      if (sheetPl !== pl) return;
      sh.voice.disabled = !shClips['a' + pl.numero];
      sh.chant.disabled = !shClips['c' + pl.numero];
    });
    if (doFly) { unfocus(); flyToCard(pl); }
  }
  function closeSheet() {
    if (!sheetPl) return;
    sheetPl = null;
    sheet.hidden = true;
    document.body.classList.remove('has-sheet');
    if (!(lineup && lineup.active)) squad.highlight(null);
    hashSet('g', '');
    if (shReturn && document.contains(shReturn)) { try { shReturn.focus({ preventScroll: true }); } catch { /* niente */ } }
    shReturn = null;
    if (coachHook) coachHook('sposta');
  }
  sh.close.addEventListener('click', closeSheet);
  sh.voice.addEventListener('click', () => sheetPl && shSay('a' + sheetPl.numero));
  sh.chant.addEventListener('click', () => sheetPl && shSay('c' + sheetPl.numero));
  const shGo = (n) => { const pl = squad.list.find((p) => p.numero === Number(n)); if (pl) openSheet(pl); };
  sh.prev.addEventListener('click', () => shGo(sh.prev.dataset.n));
  sh.next.addEventListener('click', () => shGo(sh.next.dataset.n));
  // in cattura: Esc chiude la scheda (non la vista), le frecce scorrono la rosa
  window.addEventListener('keydown', (e) => {
    if (!sheetPl || e.target.closest?.('input, select, textarea')) return;
    if (e.key === 'Escape') { e.stopImmediatePropagation(); closeSheet(); }
    else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.stopImmediatePropagation(); e.preventDefault(); shGo((e.key === 'ArrowRight' ? sh.next : sh.prev).dataset.n); }
  }, true);

  /* ---------- posizione in rosa per ogni statistica (calcolata sui dati ufficiali di rosa.json) ---------- */
  const NEG = new Set(['Gol subiti', 'Palle perse', 'Falli commessi', 'Cartellini gialli', 'Cartellini rossi']);
  const num = (v) => Number(String(v).replace(',', '.'));
  const statCols = {};
  for (const p of squad.list) for (const [k, v] of p.stats || []) (statCols[k] ||= []).push(num(v));
  function rankOf(k, v) {
    const col = statCols[k] || [], x = num(v);
    const max = Math.max(...col, 0);
    const pct = max > 0 ? Math.round((x / max) * 100) : 0;
    if (NEG.has(k) || !(x > 0) || col.length < 3) return { pct, txt: '' };
    const r = 1 + col.filter((y) => y > x).length;
    return { pct, txt: r === 1 ? '1° in rosa' : `${r}° su ${col.length}` };
  }
  /* ---------- confronto con un compagno di reparto ---------- */
  function showCompare(other) {
    const pl = sheetPl;
    sh.vs.hidden = !other; sh.kpi.hidden = !!other || !(pl && (pl.stats || []).length); sh.more.hidden = !!other;
    if (!other) { sh.cmp.value = ''; return; }
    const B = Object.fromEntries(other.stats || []);
    const rows = (pl.stats || []).filter(([k]) => k in B).map(([k, v]) => {
      const a = num(v), b = num(B[k]);
      const aTop = NEG.has(k) ? a < b : a > b, bTop = NEG.has(k) ? b < a : b > a;
      return `<tr><td>${k}</td><td class="${aTop ? 'is-top' : ''}">${fmtN(v)}</td><td class="${bTop ? 'is-top' : ''}">${fmtN(B[k])}</td></tr>`;
    }).join('');
    sh.vs.innerHTML = `<table><thead><tr><th scope="col">Voce</th><th scope="col">${pl.cognome}</th><th scope="col">${other.cognome}</th></tr></thead><tbody>${rows}</tbody><caption>Il punto azzurro segna il dato migliore (per palle perse, falli e gol subiti vale il più basso).</caption></table>`;
  }
  sh.cmp.addEventListener('change', () => {
    const o = squad.list.find((q) => q.numero === Number(sh.cmp.value));
    showCompare(o || null);
    if (o) sh.live.textContent = `Confronto tra ${sheetPl.cognome} e ${o.cognome}`;
  });
  /* ---------- link alla scheda e allo schieramento (hash) ---------- */
  function hashGet(k) { const m = new RegExp(`(?:^|[#&])${k}=([^&]*)`).exec(location.hash); return m ? decodeURIComponent(m[1]) : null; }
  function hashSet(k, v) {
    const parts = location.hash.replace(/^#/, '').split('&').filter((x) => x && !x.startsWith(k + '='));
    if (v) parts.push(`${k}=${v}`);
    const h = parts.join('&');
    try { history.replaceState(history.state, '', h ? `#${h}` : location.pathname + location.search); } catch { /* file:// */ }
  }
  async function copyBtn(btn, url, text) {
    const html = btn.innerHTML;
    const done = (msg) => { btn.lastChild.textContent = msg; setTimeout(() => { btn.innerHTML = html; }, 2200); };
    if (navigator.share && isMobile) { try { await navigator.share({ title: 'Casa Azzurra', text, url }); return; } catch { /* annullato */ } }
    try { await navigator.clipboard.writeText(url); done('Link copiato'); } catch { window.prompt('Copia il link', url); }
  }
  sh.link.addEventListener('click', () => sheetPl && copyBtn(sh.link, `${location.origin}${location.pathname}#g=${sheetPl.numero}`, `${sheetPl.numero} ${sheetPl.cognome} nel Maradona in 3D`));
  // posizioni di "Sposta": solo le figurine spostate rispetto alla fila, in decimetri
  const homePos = new Map(squad.cards.map((c) => [c, { x: c.position.x, z: c.position.z }]));
  /** posizioni sul prato: figurine e busti, con chi è stato spostato rispetto alla fila (null se la formazione è schierata) */
  function fieldLayout() {
    if (lineup.arranged) return null;
    const cards = squad.cards.map((c) => { const h = homePos.get(c); return { n: c.userData.player.numero, x: c.position.x, z: c.position.z, moved: Math.hypot(c.position.x - h.x, c.position.z - h.z) > 0.05 }; });
    const busts = heroes.items.map((it, i) => { const h = it.holder.position; return { i, n: it.player.numero, x: h.x, z: h.z, moved: Math.hypot(h.x - it.x, h.z - it.z) > 0.05 }; });
    return { cards, busts, any: cards.some((c) => c.moved) || busts.some((b) => b.moved) };
  }
  function posString() {
    const L = fieldLayout();
    if (!L) return '';
    return [...L.cards.filter((c) => c.moved).map((c) => `${c.n}:${c.x.toFixed(1)}:${c.z.toFixed(1)}`),
      ...L.busts.filter((b) => b.moved).map((b) => `h${b.i}:${b.x.toFixed(1)}:${b.z.toFixed(1)}`)].join(',');
  }
  function savePositions() {
    if (lineup.arranged) return;
    hashSet('pos', posString());
  }
  (function restorePositions() {
    const v = hashGet('pos');
    if (!v) return;
    for (const t of v.split(',')) {
      const [id, xs, zs] = t.split(':');
      const x = THREE.MathUtils.clamp(Number(xs), -LIM_X, LIM_X), z = THREE.MathUtils.clamp(Number(zs), -LIM_Z, LIM_Z);
      if (!Number.isFinite(x) || !Number.isFinite(z)) continue;
      if (id[0] === 'h') { const it = heroes.items[Number(id.slice(1))]; if (it) it.holder.position.set(x, 0, z); }
      else { const c = squad.cardOf(Number(id)); if (c) { c.position.x = x; c.position.z = z; } }
    }
  })();
  // #g=22: si arriva direttamente alla scheda (dopo il caricamento si scende allo stadio)
  (function openFromLink() {
    const n = Number(hashGet('g'));
    const pl = n && squad.list.find((p) => p.numero === n);
    if (!pl) return;
    let tries = 0, scrolled = false;
    const go = () => {
      if (++tries > 200) return;
      if (document.getElementById('pre')) { setTimeout(go, 300); return; }
      if (!scrolled) { scrolled = true; $('.nav__cta')?.click(); }
      if (mode === 'orbit' || mode === 'seat') { squad.group.visible = true; press(squadBtn, true); openSheet(pl); return; }
      setTimeout(go, 300);
    };
    setTimeout(go, 300);
  })();
  /* ---------- cerca giocatore e filtro per reparto ---------- */
  const findBtn = $('#b-find'), findPop = $('#findpop'), fQ = $('#f-q'), fList = $('#f-list');
  const depBtns = [...document.querySelectorAll('#f-dep [data-dep]')];
  let dep = '';
  const norm = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  function renderFind() {
    const q = norm(fQ.value.trim());
    const list = squad.list.filter((p) => (!dep || p.ruolo === dep) && (!q || String(p.numero) === q || norm(`${p.nome || ''} ${p.cognome}`).includes(q)));
    fList.innerHTML = list.length
      ? list.map((p) => `<li><button type="button" data-n="${p.numero}"><img src="media/rosa/${p.slug}.webp" alt="" loading="lazy" width="44" height="44"><b>${p.numero}</b><span>${[p.nome, p.cognome].filter(Boolean).join(' ')}</span><small>${ROLE[p.ruolo]}</small></button></li>`).join('')
      : '<li class="find__none">Nessun giocatore con questo nome o numero.</li>';
  }
  function setDep(d) {
    dep = d;
    depBtns.forEach((b) => { const on = b.dataset.dep === d; b.setAttribute('aria-pressed', String(on)); b.classList.toggle('mini--on', on); });
    squad.filter(d ? (p) => p.ruolo === d : null);
    renderFind();
  }
  depBtns.forEach((b) => b.addEventListener('click', () => setDep(b.dataset.dep)));
  function openFind() {
    if (kickMode || mode === 'show') return;
    closePops();
    findPop.hidden = false; findBtn.setAttribute('aria-expanded', 'true');
    renderFind();
    try { fQ.focus({ preventScroll: true }); fQ.select(); } catch { /* niente */ }
  }
  $('#f-close').addEventListener('click', () => { closePops(); findBtn.focus(); });
  // dalla scheda si torna alla ricerca con l'ultima parola cercata già pronta
  $('#sh-find').addEventListener('click', () => { closeSheet(); openFind(); });
  /* ---------- barra su mobile: "…" apre le opzioni secondarie, la stella apre la colonna dello spettacolo ---------- */
  const tbEl = $('#toolbar'), moreBtn = $('#b-more'), dockEl = $('#dock'), dockTg = $('#dock-toggle');
  moreBtn.addEventListener('click', () => { const on = tbEl.classList.toggle('is-more'); moreBtn.setAttribute('aria-expanded', String(on)); });
  dockEl.addEventListener('click', (e) => {
    const b = e.target.closest('.dock__b'); if (!b) return;
    const on = b === dockTg ? !dockEl.classList.contains('is-open') : false;
    dockEl.classList.toggle('is-open', on); dockTg.setAttribute('aria-expanded', String(on));
    if (b !== dockTg) { tbEl.classList.remove('is-more'); moreBtn.setAttribute('aria-expanded', 'false'); }
  });
  // la colonna parte sotto la barra, qualunque sia la sua altezza (una o due righe)
  if (window.ResizeObserver) new ResizeObserver(() => document.body.style.setProperty('--tb-h', `${tbEl.offsetHeight}px`)).observe(tbEl);
  findBtn.addEventListener('click', () => { if (findPop.hidden) openFind(); else closePops(); });
  fQ.addEventListener('input', renderFind);
  fQ.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); fList.querySelector('button')?.focus(); }
    if (e.key === 'Enter') { e.preventDefault(); fList.querySelector('button')?.click(); }
  });
  fList.addEventListener('keydown', (e) => {
    const bs = [...fList.querySelectorAll('button')], i = bs.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' && i >= 0) { e.preventDefault(); bs[Math.min(i + 1, bs.length - 1)].focus(); }
    if (e.key === 'ArrowUp' && i >= 0) { e.preventDefault(); (i === 0 ? fQ : bs[i - 1]).focus(); }
  });
  fList.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-n]');
    const pl = b && squad.list.find((p) => p.numero === Number(b.dataset.n));
    if (!pl) return;
    closePops();
    squad.group.visible = true; press(squadBtn, true);
    // chi ha il busto 3D si apre lì: prima la ricerca portava alla figurina e il giocatore sembrava doppio
    const bust = heroes.items.find((it) => it.loaded && it.player.numero === pl.numero);
    if (bust) { focusHero(bust); openSheet(pl, { fly: false }); } else openSheet(pl);
  });
  // "/" apre la ricerca; Esc la chiude
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !findPop.hidden) { e.stopImmediatePropagation(); closePops(); findBtn.focus(); return; }
    if (e.key !== '/' || e.target.closest?.('input, select, textarea') || !document.body.classList.contains('is-exploring')) return;
    e.preventDefault(); openFind();
  }, true);
  /* ---------- dalla scheda ai rigori: il giocatore scelto calcia per primo ---------- */
  sh.kick.addEventListener('click', () => {
    const pl = sheetPl;
    if (!pl) return;
    closeSheet();
    if (flyTw) { flyTw.kill(); flyTw = null; mode = 'seat'; }
    kick.setFirst(pl.numero);
    startKick();
  });
  /* ---------- figurina da condividere (1080×1350) ---------- */
  sh.card.addEventListener('click', async () => {
    const pl = sheetPl;
    if (!pl) return;
    if (!shImg.complete) await new Promise((r) => { shImg.onload = r; shImg.onerror = r; });
    const c = drawPlayerCard(pl, shImg.naturalWidth ? shImg : null, roster && roster.stagione, roster && roster.schede, rankOf);
    const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
    if (!blob) return;
    sound.shutter();
    const name = `figurina-${pl.slug}.png`;
    const file = new File([blob], name, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: `${pl.numero} ${pl.cognome}` }); return; } catch { /* annullato: si scarica */ }
    }
    const a = document.createElement('a'); a.download = name; a.href = URL.createObjectURL(blob); a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  });
  /* ---------- scheda su mobile: swipe orizzontale = altro giocatore, giù sulla foto = chiudi ---------- */
  let swipe = null;
  sheet.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' && !e.target.closest('button, select, a')) swipe = { x: e.clientX, y: e.clientY, t: performance.now(), art: !!e.target.closest('.sheet__art') }; });
  sheet.addEventListener('pointercancel', () => { swipe = null; });
  sheet.addEventListener('pointerup', (e) => {
    if (!swipe || !sheetPl) return;
    const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y, quick = performance.now() - swipe.t < 700;
    const art = swipe.art; swipe = null;
    if (!quick) return;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) shGo((dx < 0 ? sh.next : sh.prev).dataset.n);
    else if (art && dy > 70 && dy > Math.abs(dx) * 1.5) closeSheet();
  });
  /* ---------- vibrazione leggera su mobile (gol, parata, presa della figurina) ---------- */
  const coarse = matchMedia('(pointer: coarse)');
  function buzz(p) { if (reducedMotion || !coarse.matches || !navigator.vibrate) return; try { navigator.vibrate(p); } catch { /* non supportato */ } }
  /* ---------- guida al primo accesso: tre suggerimenti, una volta sola ---------- */
  const coach = $('#coach'), coachT = $('#coach-t');
  const COACH = {
    rosa: `Tocca una <b>figurina</b> per aprire la scheda del giocatore. Con <b>Cerca</b>${coarse.matches ? '' : ' (o il tasto /)'} lo trovi subito.`,
    sposta: 'Con <b>Sposta</b> trascini figurine e busti sul prato: lo schieramento resta nel link da condividere.',
    rigori: 'Sfida il portiere con <b>Rigori</b>. Dalla scheda di un giocatore scegli chi calcia per primo.',
  };
  let coachSeen = [];
  try { coachSeen = JSON.parse(localStorage.getItem('ca-coach') || '[]'); } catch { coachSeen = []; }
  let coachTimer = 0, coachOn = false;
  function hideCoach() { coach.hidden = true; coachOn = false; clearTimeout(coachTimer); }
  coachHook = (id) => {
    if (coachSeen.includes(id) || coachOn || /[?&]nocoach/.test(location.search)) return;
    setTimeout(() => {
      if (coachSeen.includes(id) || coachOn || (mode !== 'orbit' && mode !== 'seat')) return;
      coachSeen.push(id);
      try { localStorage.setItem('ca-coach', JSON.stringify(coachSeen)); } catch { /* storage bloccato */ }
      coachT.innerHTML = COACH[id];
      coach.hidden = false; coachOn = true;
      coach.classList.remove('is-in'); void coach.offsetWidth; coach.classList.add('is-in');
      clearTimeout(coachTimer); coachTimer = setTimeout(hideCoach, 9000);
    }, id === 'rosa' ? 2600 : 700);
  };
  $('#coach-ok').addEventListener('click', hideCoach);

  /* ---------- "Cosa vuoi fare?": all'ingresso nell'esploratore ci si ferma e si sceglie ----------
     Una volta per visita; poi resta il pulsante per riaprirlo. Non compare con i link diretti (#g=, #xi=…) né
     nelle verifiche automatiche (?ouv=0, ?nocoach). */
  const choose = $('#choose'), chooseAgain = $('#choose-again');
  let chooseSeen = params.get('ouv') === '0' || params.has('nocoach') || location.hash.length > 1;
  function openChoose() {
    if (!choose.hidden) return;
    hideCoach(); closePops(); closePanel();
    choose.hidden = false; chooseAgain.hidden = true;
    if (lenis && lenis.stop) lenis.stop();
    if (!reducedMotion) {
      gsap.fromTo('.choose__t', { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.7, ease: 'expo.out' });
      gsap.fromTo('.opt', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'power3.out', stagger: 0.09, delay: 0.12 });
      gsap.fromTo('.choose__free', { opacity: 0 }, { opacity: 1, duration: 0.4, delay: 0.5 });
    }
    sound.tick(0.2, 2400);
    setTimeout(() => choose.querySelector('.opt').focus({ preventScroll: true }), 60);
  }
  function doChoose(what) {
    choose.hidden = true; chooseAgain.hidden = false;
    if (lenis && lenis.start) lenis.start();
    // l'esploratore a tutto schermo, poi l'azione scelta
    const sec = $('#posti');
    if (lenis && lenis.scrollTo) lenis.scrollTo(sec, { duration: 0.8 }); else sec.scrollIntoView();
    setTimeout(() => {
      let spot = null;
      if (what === 'seat') { panel.classList.add('is-open'); bChange.setAttribute('aria-expanded', 'true'); bChange.textContent = 'Chiudi'; $('#f-sector').focus({ preventScroll: true }); spot = panel; }
      else if (what === 'xi') { if (xiPop.hidden) xiBtn.click(); spot = xiPop; }
      else if (what === 'choreo') { if (choreoPop.hidden && !choreo.on) choreoBtn.click(); spot = choreoPop; }
      else if (coachHook) coachHook('rosa');
      // un alone giallo per due secondi: si vede subito dove si è aperto lo strumento scelto
      if (spot) { spot.classList.remove('is-spot'); void spot.offsetWidth; spot.classList.add('is-spot'); setTimeout(() => spot.classList.remove('is-spot'), 2600); }
    }, 850);
  }
  choose.addEventListener('click', (e) => {
    const b = e.target.closest('[data-do]');
    if (b) doChoose(b.dataset.do);
    else if (e.target === choose) doChoose('free');
  });
  choose.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); doChoose('free'); return; }
    // Tab gira solo tra le scelte; le frecce passano da una all'altra
    const items = [...choose.querySelectorAll('[data-do]')], i = items.indexOf(document.activeElement);
    const step = e.key === 'Tab' ? (e.shiftKey ? -1 : 1) : e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    e.preventDefault(); e.stopPropagation();
    items[(i + step + items.length) % items.length].focus({ preventScroll: true });
  });
  chooseAgain.addEventListener('click', openChoose);
  chooseHook = () => {
    if (chooseSeen) { chooseAgain.hidden = false; return false; }
    chooseSeen = true;
    setTimeout(() => { if (mode === 'orbit') openChoose(); }, 500);
    return true;
  };
  window.__choose = { open: openChoose, pick: doChoose };

  stage.onFrame((t, dt) => {
    if (sheetPl && (!squad.group.visible || (mode !== 'orbit' && mode !== 'seat' && mode !== 'flying'))) closeSheet();
    if (moving && mode !== 'orbit' && mode !== 'seat') setMoving(false);
    squad.update(t, camera);
    heroes.group.visible = squad.state.appear > 0.45 && !(lineup && lineup.arranged);
    heroes.update(t, camera, dt);
    placeBubble();
    placePlabel();
    applyEra();
    fans.uniforms.uAppear.value = seats.reveal.value;
    fans.update(t, camera, mode === 'seat' && !focused && selected >= 0 && camera.position.y > 3 ? 2.0 : 0); // solo i vicini di posto e la fila davanti: lo stadio resta pieno intorno
    if (mode === 'intro') {
      const m = arrive.m, L = (a, b) => a + (b - a) * m;
      // a metà volo la camera sale più in verticale: entra dall'apertura della copertura, non dal tetto
      const dip = Math.sin(Math.PI * Math.min(1, m)) * 0.55;
      const ph = L(cam.phi, AER.phi) - dip - arrive.k * 0.75, th = L(cam.theta, AER.theta) - arrive.k * 1.6;
      const rad0 = L(cam.radius, AER.radius), ty = L(cam.ty, AER.ty);
      // in verticale le viste da lontano arretrano, così lo stadio entra intero nello schermo stretto
      const rad = rad0 * (camera.aspect < 1 ? 1 + 0.45 * smooth(110, 260, rad0) : 1) + arrive.k * 460;
      const sp = Math.sin(ph);
      camera.position.set(rad * sp * Math.cos(th), rad * Math.cos(ph) + ty, rad * sp * Math.sin(th));
      camera.lookAt(0, ty, 0);
      setShift(L(cam.shift, AER.shift));
    } else if (mode === 'game') kick.update(dt);
    else if (mode === 'show') lineup.update(dt);
    else if (mode !== 'flying') controls.update(Math.min(dt, 0.05));
    pin.position.y = 2.6 + Math.sin(t * 3) * 0.3;
    halo.scale.setScalar(1 + (Math.sin(t * 3) * 0.5 + 0.5) * 0.6);
    // marcatore leggibile anche da lontano
    marker.scale.setScalar(THREE.MathUtils.clamp(camera.position.distanceTo(marker.position) / 40, 1, 6));
    labels.children.forEach((s) => { s.material.opacity = mode === 'orbit' || (mode === 'intro' && camera.aspect >= 1) ? Math.min(1, Math.max(0, (camera.position.length() - 210) / 80)) : 0; });
    dust.rotation.y = t * 0.004;
  });

  // shader compilati in anticipo e in parallelo (dove il browser lo consente): il primo fotogramma non deve
  // bloccare la scheda grafica per secondi
  if (renderer.compileAsync) {
    stage.setActive(false);
    const tc = performance.now();
    renderer.compileAsync(scene, camera)
      .catch((e) => diag(`compilazione: ${e && e.message}`))
      .then(() => {
        diag(`shader pronti in ${Math.round(performance.now() - tc)} ms`);
        stage.setActive(true);
        // il velo del caricamento si toglie solo dopo due fotogrammi veri: niente scatti a pagina visibile
        requestAnimationFrame(() => requestAnimationFrame(preBump));
      });
  } else preBump();

  return { introST, exST };
}

/* =========================================================== costruttori */

function fieldMesh(curve, W, aniso) {
  const a = S.plan.a + 1, b = S.plan.b + 1;
  const H = Math.round(W * b / a);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const k = W / (2 * a);
  const X = (x) => (x + a) * k, Z = (z) => (z + b) * k;
  // fondo: grigio della pista fuori dalle corsie (Mondo: azzurro e grigio) [V colori, S disposizione]
  g.fillStyle = '#7f8790'; g.fillRect(0, 0, W, H);
  const T = S.track;
  const racetrack = (r) => {
    g.beginPath();
    g.moveTo(X(-T.straight / 2), Z(-r));
    g.lineTo(X(T.straight / 2), Z(-r));
    g.arc(X(T.straight / 2), Z(0), r * k, -Math.PI / 2, Math.PI / 2);
    g.lineTo(X(-T.straight / 2), Z(r));
    g.arc(X(-T.straight / 2), Z(0), r * k, Math.PI / 2, Math.PI * 1.5);
    g.closePath();
  };
  const rOut = T.radius + T.lanes * T.lane;
  racetrack(rOut + 1.2); g.fillStyle = '#868e97'; g.fill();
  racetrack(rOut); g.fillStyle = '#2f86c8'; g.fill();
  // corsie
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = Math.max(1, 0.05 * k);
  for (let i = 0; i <= T.lanes; i++) { racetrack(T.radius + i * T.lane); g.stroke(); }
  // prato
  racetrack(T.radius); g.fillStyle = '#2f6b2c'; g.fill();
  g.save(); racetrack(T.radius); g.clip();
  const P = S.pitch;
  // strisce di taglio trasversali
  const n = 20;
  for (let i = 0; i < n + 6; i++) {
    const x0 = -P.length / 2 - 3 * (P.length / n) + i * (P.length / n);
    g.fillStyle = i % 2 ? '#3b7f35' : '#336f2f';
    g.fillRect(X(x0), 0, (P.length / n) * k + 1, H);
  }
  g.restore();
  // linee del campo (regolamento)
  g.strokeStyle = '#f4f6f2'; g.lineWidth = Math.max(1.5, 0.12 * k); g.lineJoin = 'miter';
  const L = P.length / 2, Wd = P.width / 2;
  const rect = (x0, z0, x1, z1) => g.strokeRect(X(x0), Z(z0), (x1 - x0) * k, (z1 - z0) * k);
  rect(-L, -Wd, L, Wd);
  g.beginPath(); g.moveTo(X(0), Z(-Wd)); g.lineTo(X(0), Z(Wd)); g.stroke();
  g.beginPath(); g.arc(X(0), Z(0), 9.15 * k, 0, Math.PI * 2); g.stroke();
  const dot = (x, z, r) => { g.beginPath(); g.arc(X(x), Z(z), r * k, 0, Math.PI * 2); g.fillStyle = '#f4f6f2'; g.fill(); };
  dot(0, 0, 0.15);
  for (const s of [-1, 1]) {
    const gx = s * L;
    rect(Math.min(gx, gx - s * 16.5), -20.16, Math.max(gx, gx - s * 16.5), 20.16);
    rect(Math.min(gx, gx - s * 5.5), -9.16, Math.max(gx, gx - s * 5.5), 9.16);
    dot(gx - s * 11, 0, 0.15);
    const ang = Math.acos(5.5 / 9.15);
    g.beginPath();
    if (s > 0) g.arc(X(gx - 11), Z(0), 9.15 * k, Math.PI - ang, Math.PI + ang);
    else g.arc(X(gx + 11), Z(0), 9.15 * k, -ang, ang);
    g.stroke();
    for (const t of [-1, 1]) {
      g.beginPath();
      const cx = X(gx), cz = Z(t * Wd);
      const st = s > 0 ? (t > 0 ? Math.PI : Math.PI / 2) : (t > 0 ? -Math.PI / 2 : 0);
      g.arc(cx, cz, 1 * k, st + (s > 0 && t > 0 ? 0 : 0), st + Math.PI / 2);
      g.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = aniso;
  // ventaglio sul bordo interno delle gradinate
  const N = 512;
  const pos = [0, 0.0, 0], uv = [0.5, 0.5];
  const v = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    curve.at(i / N, 0.2, v);
    pos.push(v.x, 0, v.z);
    uv.push((v.x + a) / (2 * a), 1 - (v.z + b) / (2 * b));
  }
  const idx = [];
  for (let i = 1; i <= N; i++) idx.push(0, i + 1, i);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  if (geo.attributes.normal.getY(0) < 0) { geo.setIndex(idx.map((_, j) => idx[j - (j % 3) + [0, 2, 1][j % 3]])); geo.computeVertexNormals(); }
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }));
}

function goals() {
  const grp = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 });
  const net = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false });
  const L = S.pitch.length / 2;
  for (const s of [-1, 1]) {
    const g = new THREE.Group();
    const post = new THREE.CylinderGeometry(0.06, 0.06, 2.44, 10);
    for (const z of [-3.66, 3.66]) { const m = new THREE.Mesh(post, white); m.position.set(0, 1.22, z); g.add(m); }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 7.44, 10), white); bar.rotation.x = Math.PI / 2; bar.position.y = 2.44; g.add(bar);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(7.32, 2.44), net); back.rotation.y = Math.PI / 2; back.position.set(s * 2, 1.22, 0); g.add(back);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(2, 7.32), net); top.rotation.x = -Math.PI / 2; top.position.set(s * 1, 2.44, 0); g.add(top);
    back.userData.net = top.userData.net = s; // la rete della porta dei rigori viene sostituita da quella animata
    g.position.x = s * L;
    grp.add(g);
  }
  // bandierine
  const flag = new THREE.MeshStandardMaterial({ color: '#ffd23f' });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6), white); p.position.set(sx * L, 0.75, sz * S.pitch.width / 2);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.3), flag); f.position.set(sx * L + 0.2, 1.35, sz * S.pitch.width / 2);
    grp.add(p, f);
  }
  return grp;
}

function concreteTexture(aniso) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#c9c6be'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2200; i++) {
    const v = 170 + Math.random() * 60;
    g.fillStyle = `rgba(${v},${v - 3},${v - 8},.35)`;
    g.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 3, 1 + Math.random() * 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  return t;
}

function ribs(curve, n, d, top, mat, shadow) {
  // costoloni inclinati sulla facciata esterna
  const geo = new THREE.BoxGeometry(1.1, 1, 2.2);
  geo.translate(0, 0.5, 0);
  const mesh = new THREE.InstancedMesh(geo, mat, n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), nrm = new THREE.Vector3();
  const lean = 0.12;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    curve.at(u, d + 3.2, p, 0);
    curve.normal(u, nrm);
    const yaw = Math.atan2(nrm.x, nrm.z);
    q.setFromEuler(new THREE.Euler(-lean, yaw, 0, 'YXZ'));
    sc.set(1, top / Math.cos(lean) + 0.6, 1);
    m.compose(p, q, sc);
    mesh.setMatrixAt(i, m);
  }
  mesh.castShadow = shadow; mesh.receiveShadow = shadow;
  return mesh;
}

function roof(curve, hiQ) {
  const R = S.roof;
  const group = new THREE.Group();
  // manto in policarbonato traslucido
  const sheet = new THREE.Mesh(
    ribbon(curve, [[R.dInner, R.yInner], [R.dOuter, R.yOuter]], { segs: 560 }),
    new THREE.MeshStandardMaterial({ color: '#dfe7ee', roughness: 0.6, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false }),
  );
  sheet.castShadow = hiQ;
  sheet.renderOrder = 2;
  group.add(sheet);
  // travatura reticolare: correnti anulari + montanti e diagonali
  const steel = new THREE.LineBasicMaterial({ color: '#d7dde3', transparent: true, opacity: 0.7 });
  const pts = [];
  const v = new THREE.Vector3(), w = new THREE.Vector3();
  const chords = [[R.dInner, R.yInner], [R.dInner + 10, R.yInner + 0.8], [R.dInner + 20, R.yInner + 1.6], [R.dOuter, R.yOuter], [R.dInner + 4, R.yInner - 3.5], [R.dOuter - 4, R.yOuter - 4]];
  const N = 448;
  for (const [d, y] of chords) {
    for (let i = 0; i < N; i++) { curve.at(i / N, d, v, y); curve.at((i + 1) / N, d, w, y); pts.push(v.x, v.y, v.z, w.x, w.y, w.z); }
  }
  const nT = R.pylons * 8;
  for (let i = 0; i < nT; i++) {
    const u = i / nT, u2 = (i + 0.5) / nT;
    curve.at(u, R.dInner, v, R.yInner); curve.at(u, R.dOuter, w, R.yOuter); pts.push(v.x, v.y, v.z, w.x, w.y, w.z);
    curve.at(u, R.dInner + 4, v, R.yInner - 3.5); curve.at(u2, R.dOuter - 4, w, R.yOuter - 4); pts.push(v.x, v.y, v.z, w.x, w.y, w.z);
    curve.at(u, R.dInner + 4, v, R.yInner - 3.5); curve.at(u, R.dInner, w, R.yInner); pts.push(v.x, v.y, v.z, w.x, w.y, w.z);
  }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  group.add(new THREE.LineSegments(lg, steel));
  // 28 piloni in acciaio a cavalletto [V]: montante, puntone inclinato e braccio che regge il bordo esterno della travatura [S forma]
  const steelM = new THREE.MeshStandardMaterial({ color: '#c9d0d6', roughness: 0.45, metalness: 0.55 });
  const segs = [];
  const H = R.yOuter + 9;
  const P = (u, d, y) => curve.at(u, d, new THREE.Vector3(), y);
  for (let i = 0; i < R.pylons; i++) {
    const u = (i + 0.5) / R.pylons;
    const top = P(u, R.pylonD, H);
    segs.push([P(u, R.pylonD, 0), top, 1.4]);
    segs.push([P(u, R.pylonD + 13, 0), P(u, R.pylonD + 0.6, H - 2), 1.0]);
    segs.push([top, P(u, R.dOuter - 2, R.yOuter + 0.6), 0.9]);
    segs.push([top, P(u, R.dInner + 12, R.yInner + 1.2), 0.35]);
  }
  const pylons = beams(segs, steelM);
  pylons.castShadow = hiQ;
  group.add(pylons);
  // corona dei fari sul bordo interno
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), nrm = new THREE.Vector3();
  const nL = 140;
  const lampGeo = new THREE.BoxGeometry(2.2, 0.7, 0.5);
  const lamps = new THREE.InstancedMesh(lampGeo, new THREE.MeshBasicMaterial({ color: '#ffffff' }), nL);
  const gpos = new Float32Array(nL * 3);
  for (let i = 0; i < nL; i++) {
    const u = (i + 0.5) / nL;
    curve.at(u, R.dInner + 0.6, p, R.yInner - 0.6);
    curve.normal(u, nrm);
    q.setFromEuler(new THREE.Euler(0.5, Math.atan2(nrm.x, nrm.z), 0, 'YXZ'));
    m.compose(p, q, sc.set(1, 1, 1));
    lamps.setMatrixAt(i, m);
    gpos.set([p.x, p.y - 0.4, p.z], i * 3);
  }
  group.add(lamps);
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(gpos, 3));
  const glows = new THREE.Points(gg, new THREE.PointsMaterial({ size: 7, map: dotTexture(), color: '#fff3d6', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  group.add(glows);
  return { group, lamps, glows };
}

/** Travi tra coppie di punti, in un'unica InstancedMesh. segs: [[p0, p1, spessore], ...] */
function beams(segs, mat) {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const mesh = new THREE.InstancedMesh(geo, mat, segs.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), mid = new THREE.Vector3(), dir = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  segs.forEach(([a, b, t], i) => {
    dir.subVectors(b, a);
    const len = dir.length();
    q.setFromUnitVectors(up, dir.normalize());
    m.compose(mid.addVectors(a, b).multiplyScalar(0.5), q, sc.set(t, len, t));
    mesh.setMatrixAt(i, m);
  });
  return mesh;
}

function seatMesh(model, hiQ) {
  const geo = seatGeometry(!hiQ);
  const n = model.total;
  const seed = new Float32Array(n), letter = new Float32Array(n);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.05 }), n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
  const col = new THREE.Color();
  const pal = {};
  for (const [t, list] of Object.entries(S.seatColors)) {
    let acc = 0;
    pal[t] = list.map(([h, w]) => { acc += w; return [new THREE.Color(h), acc]; });
  }
  // generatore deterministico: lo stesso posto ha sempre lo stesso colore
  let s0 = 1337;
  const rnd = () => ((s0 = (s0 * 1664525 + 1013904223) >>> 0) / 4294967296);
  const letters = letteringMask(model);
  for (let i = 0; i < n; i++) {
    p.set(model.pos[i * 3], model.pos[i * 3 + 1], model.pos[i * 3 + 2]);
    q.setFromAxisAngle(up, model.yaw[i]);
    m.compose(p, q, one);
    mesh.setMatrixAt(i, m);
    const b = model.blocks[model.meta[i * 3]];
    // la scritta (dal 2020) diventa bianca nello shader: prima di allora quei posti hanno i colori degli altri
    const r = rnd();
    const list = pal[b.tierId];
    col.copy(list.find(([, a]) => r <= a)?.[0] ?? list[0][0]);
    if (letters.has(i)) letter[i] = 1;
    mesh.setColorAt(i, col);
    // onda di comparsa: gira attorno allo stadio, dal basso verso l'alto
    const ang = (Math.atan2(p.z, p.x) / (Math.PI * 2) + 1) % 1;
    seed[i] = ang * 0.75 + (p.y / 40) * 0.2 + rnd() * 0.05;
  }
  geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 1));
  geo.setAttribute('aLetter', new THREE.InstancedBufferAttribute(letter, 1));
  const reveal = { value: 1 }, old = { value: 0 }, lettersOn = { value: 1 };
  mesh.material.onBeforeCompile = (sh) => {
    sh.uniforms.uReveal = reveal; sh.uniforms.uOld = old; sh.uniforms.uLetters = lettersOn;
    // uOld: seggiolini di prima del 2019 (grigi), si colorano a onda quando scende a zero
    sh.vertexShader = 'attribute float aSeed;\nattribute float aLetter;\nuniform float uReveal;\nuniform float uOld;\nuniform float uLetters;\nvarying float vMix;\nvarying float vOld;\nvarying float vLet;\n' + sh.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n float kk = clamp(uReveal * 2.0 - aSeed, 0.0, 1.0); vMix = kk; transformed *= max(kk, 0.001);\n vOld = clamp(uOld * 2.0 - aSeed, 0.0, 1.0); vLet = aLetter * uLetters;',
    );
    sh.fragmentShader = 'varying float vMix;\nvarying float vOld;\nvarying float vLet;\n' + sh.fragmentShader.replace(
      '#include <color_fragment>',
      '#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.888, 0.905, 0.922), vLet);\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.45, 0.48), vOld);\n diffuseColor.rgb = mix(vec3(1.0, 0.85, 0.35), diffuseColor.rgb, smoothstep(0.0, 1.0, vMix));',
    );
  };
  mesh.instanceMatrix.needsUpdate = true;
  mesh.instanceColor.needsUpdate = true;
  mesh.receiveShadow = hiQ;
  mesh.frustumCulled = false;
  return { mesh, reveal, old, letters: lettersOn };
}

/** Scritta di seggiolini bianchi (Distinti, dal 2020) rasterizzata sulla griglia file × posti. */
function letteringMask(model) {
  const Lt = S.lettering;
  const block = model.blocks.find((b) => b.sector.id === Lt.sector && b.tierId === Lt.tier);
  const set = new Set();
  if (!block) return set;
  const rows = block.rows.slice(Lt.rowFrom - 1, Lt.rowFrom - 1 + Lt.rows);
  const c = document.createElement('canvas');
  const g = c.getContext('2d', { willReadFrequently: true });
  const raster = (w) => {
    c.width = w; c.height = Lt.rows;
    g.clearRect(0, 0, w, Lt.rows);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `900 ${Lt.rows * 1.32}px Arial, sans-serif`;
    const tw = g.measureText(Lt.text).width;
    g.setTransform(w / tw * 0.98, 0, 0, 1, w / 2, Lt.rows / 2 + 1);
    g.fillText(Lt.text, 0, 0);
    g.setTransform(1, 0, 0, 1, 0, 0);
    const d = g.getImageData(0, 0, w, Lt.rows).data;
    let count = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 128) count++;
    return { d, count };
  };
  // larghezza scelta per avvicinarsi ai 1.400 seggiolini dichiarati
  let best = null;
  for (let w = 60; w <= 260; w += 4) { const r = raster(w); if (!best || Math.abs(r.count - 1400) < Math.abs(best.count - 1400)) best = { ...r, w }; }
  const { d, w } = best;
  rows.forEach((row, ri) => {
    const gy = Lt.rows - 1 - ri; // file alte = parte alta della scritta
    const off = Math.floor((row.count - w) / 2);
    for (let gx = 0; gx < w; gx++) {
      if (d[(gy * w + gx) * 4 + 3] > 128) {
        const j = row.count - 1 - (off + gx); // letta da chi guarda dal lato opposto
        if (j >= 0 && j < row.count) set.add(row.first + j);
      }
    }
  });
  return set;
}

function screensAndGantry(curve, model) {
  const grp = new THREE.Group();
  const sup = S.tiers.sup;
  const dTop = sup.d0 + sup.rows * sup.tread;
  const yTop = sup.y0 + sup.rows * sup.rise;
  // due maxischermi nella parte alta degli spalti (2019) [V]; posizione negli angoli [S].
  // Stanno davanti al fronte del terzo anello, così non vengono coperti dal telone; contenuto disegnato su canvas.
  const scr = document.createElement('canvas'); scr.width = 1024; scr.height = 448;
  const g = scr.getContext('2d');
  const tex = new THREE.CanvasTexture(scr); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  function paint(title = 'Napoli', sub = 'Stadio Diego Armando Maradona') {
    const gr = g.createLinearGradient(0, 0, 0, 448); gr.addColorStop(0, '#1569a8'); gr.addColorStop(1, '#0a3563');
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 448);
    g.fillStyle = '#37b6ea'; g.fillRect(0, 0, 1024, 18); g.fillRect(0, 430, 1024, 18);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff';
    let size = 170; const t = title.toUpperCase();
    do { g.font = `400 ${size}px beNapoli, sans-serif`; size -= 4; } while (g.measureText(t).width > 940 && size > 40);
    g.fillText(t, 512, 185);
    g.fillStyle = '#ffd23f'; g.font = '400 60px beNapoli, sans-serif'; g.fillText(sub.toUpperCase(), 512, 330, 940);
    tex.needsUpdate = true;
  }
  paint();
  const face = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const frame = new THREE.MeshStandardMaterial({ color: '#15191e', roughness: 0.6, metalness: 0.3 });
  const corners = [];
  for (const b of model.blocks) if (b.tierId === 'sup' && (b.sector.id === 'ca' || b.sector.id === 'cb')) corners.push(b.sector.id === 'ca' ? b.u1 : b.u0);
  const T3 = S.tiers.terzo;
  for (const u of corners) {
    // appeso al fronte del terzo anello, sopra l'ultima fila dell'anello superiore: niente spalti che lo tagliano
    const w = 17, h = w * 448 / 1024;
    const p = curve.at(u % 1, T3.d0 - 2.2, new THREE.Vector3(), T3.base + h / 2 + 0.9);
    const s = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, h + 0.8, 0.7), frame);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), face); f.position.z = -0.46; f.rotation.y = Math.PI; // 10 cm davanti alla cornice: niente sfarfallio da lontano
    // staffe che lo agganciano alla struttura e mensola sotto
    const strut = new THREE.BoxGeometry(0.25, 0.25, 1.6);
    for (const sx of [-w / 3, 0, w / 3]) for (const sy of [-h / 3, h / 3]) {
      const st = new THREE.Mesh(strut, frame); st.position.set(sx, sy, 1.0); s.add(st);
    }
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(w + 1.4, 0.35, 2.2), frame); shelf.position.set(0, -h / 2 - 0.55, 0.6);
    s.add(box, f, shelf);
    s.position.copy(p);
    // rivolto al centro del campo, leggermente inclinato in basso
    s.lookAt(0, p.y - 10, 0);
    s.rotateY(Math.PI);
    grp.add(s);
  }
  void dTop; void yTop;
  grp.userData.paint = paint;
  // "dirigibile": postazione sopraelevata per telecronisti e regie sopra la tribuna [V]; misure [S]
  const R = S.roof;
  const gan = new THREE.Mesh(
    ribbon(curve, [[R.dInner + 6, R.yInner - 5], [R.dInner + 6, R.yInner - 2.2], [R.dInner + 9.5, R.yInner - 2.2], [R.dInner + 9.5, R.yInner - 5], [R.dInner + 6, R.yInner - 5]], { u0: 0.2, u1: 0.3, segs: 40, closed: false }),
    new THREE.MeshStandardMaterial({ color: '#e6e9ec', roughness: 0.5, side: THREE.DoubleSide }),
  );
  grp.add(gan);
  return grp;
}

function sectorLabels(curve, model) {
  const grp = new THREE.Group();
  const seen = new Set();
  for (const b of model.blocks) {
    if (b.tierId !== 'sup' || seen.has(b.sector.id)) continue;
    seen.add(b.sector.id);
    const u = (b.u0 + b.u1) / 2;
    const p = curve.at(u % 1, 30, new THREE.Vector3(), 52);
    const c = document.createElement('canvas');
    const g = c.getContext('2d');
    const font = '400 54px beNapoli, sans-serif';
    const txt = b.sector.name.toUpperCase();
    g.font = font;
    const tw = Math.ceil(g.measureText(txt).width);
    c.width = tw + 64; c.height = 96;
    g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(7,11,20,.78)';
    g.beginPath(); g.roundRect(4, 10, c.width - 8, 76, 38); g.fill();
    g.fillStyle = '#ffffff'; g.fillText(txt, c.width / 2, 50);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    s.scale.set(7.5 * c.width / 96, 7.5, 1);
    s.position.copy(p);
    s.renderOrder = 10;
    grp.add(s);
  }
  return grp;
}

/* =========================================================== avvio */

// loading "Casa Azzurra": font, rosa, costruzione della scena e i due busti 3D. L'anello dello stadio si
// disegna con il progresso; alla fine si allarga e si apre sulla scena mentre la camera arriva dall'alto.
const pre = document.getElementById('pre');
const preState = { done: 0, total: 5, shown: 0, t0: performance.now(), closing: false };
let startArrival = null;
let soundApi = null; // l'atmosfera sonora, creata con la scena
function preBump() { preState.done = Math.min(preState.total, preState.done + 1); }
if (pre) {
  const fill = document.getElementById('pre-fill'), pct = document.getElementById('pre-pct'), status = document.getElementById('pre-status');
  const pyls = [...pre.querySelectorAll('.pre__pyl')];
  // cosa sta succedendo davvero, in ordine: font, rosa, quartiere, scena, busti, shader
  const STEPS = ['Accendo i riflettori', 'Chiamo la rosa', 'Disegno Fuorigrotta', 'Monto le tribune', 'Sistemo i seggiolini', 'Scaldo i busti', 'Ultimi ritocchi', 'Si entra'];
  const SEATS = 54726; // capienza ufficiale [V]
  let lit = 0;
  const tick = () => {
    const target = preState.done / preState.total * 100;
    preState.shown += (target - preState.shown) * 0.08;
    fill.style.strokeDashoffset = String(100 - preState.shown);
    pct.textContent = Math.round(preState.shown / 100 * SEATS).toLocaleString('it-IT');
    const n = Math.min(pyls.length, Math.floor(preState.shown / 100 * pyls.length + 0.02));
    while (lit < n) pyls[lit++].classList.add('is-on');
    const msg = STEPS[Math.min(STEPS.length - 1, preState.done)];
    if (status.textContent !== msg) status.textContent = msg;
    const elapsed = performance.now() - preState.t0;
    if (!preState.closing && ((preState.done >= preState.total && preState.shown > 99.2) || elapsed > 20000)) closePre();
  };
  gsap.ticker.add(tick);
  function closePre() {
    preState.closing = true;
    gsap.ticker.remove(tick);
    fill.style.strokeDashoffset = '0'; pct.textContent = '54.726'; status.textContent = 'Si entra';
    pyls.forEach((p) => p.classList.add('is-on'));
    if (reducedMotion) {
      gsap.to(pre, { opacity: 0, duration: 0.01, onComplete: () => pre.remove() });
      playHero(); playRest(); return;
    }
    if (OUVERTURE) { openGate(); return; }
    // uscita: lampo dei riflettori, l'anello si allarga verso la camera e un'iride si apre al centro sulla scena,
    // mentre la camera comincia a scendere. Il titolo entra quando la camera sta atterrando.
    const R = Math.hypot(innerWidth, innerHeight);
    gsap.timeline({ onComplete: () => pre.remove() })
      .to('.pre__fill', { stroke: '#ffffff', duration: 0.18, ease: 'power1.out' }, 0)
      .to('.pre__brand', { yPercent: -40, opacity: 0, duration: 0.5, ease: 'power2.in' }, 0.12)
      .to('.pre__foot', { opacity: 0, y: 14, duration: 0.4, ease: 'power2.in' }, 0.05)
      .to('.pre__stage', { scale: 1.06, duration: 0.3, ease: 'power2.out' }, 0)
      .to('.pre__stage', { scale: 4.2, opacity: 0, duration: 1.05, ease: 'power3.in' }, 0.3)
      .to('.pre__beam', { opacity: 0, duration: 0.6 }, 0.3)
      .fromTo(pre, { '--hole': '0px' }, { '--hole': `${R}px`, duration: 1.15, ease: 'power2.in' }, 0.4)
      .call(() => { if (startArrival) startArrival(); else { playHero(); playRest(); } }, null, 0.4);
  }
  // fine caricamento: un solo tasto per entrare. Serve al browser per accendere l'audio, e chi non lo vuole
  // entra senza (il tasto "senza audio" non accende niente, vedi show.js)
  function openGate() {
    const gate = document.getElementById('gate');
    gate.hidden = false;
    const foot = pre.querySelector('.pre__foot');
    foot.style.animation = 'none'; // l'animazione CSS d'ingresso terrebbe ferma l'opacità
    gsap.to(foot, { opacity: 0, y: 14, duration: 0.4, ease: 'power2.in' });
    gsap.from(gate.children, { opacity: 0, y: 22, duration: 0.6, ease: 'power3.out', stagger: 0.1, delay: 0.15 });
    let gone = false;
    const go = () => {
      if (gone) return; gone = true;
      gsap.to(gate, { opacity: 0, duration: 0.3, onComplete: () => { gate.hidden = true; } });
      playOuverture();
    };
    document.getElementById('gate-in').addEventListener('click', go);
    document.getElementById('gate-mute').addEventListener('click', go);
    document.getElementById('gate-in').focus({ preventScroll: true });
    window.__gate = go;
  }
}

/* ---------- ouverture: Napoli → cosa sta per succedere → il tempio → lo stadio ----------
   Tre quadri piatti dopo il caricamento. Si salta con il pulsante, con Esc o aprendo un link diretto (#g=, #xi=…);
   ?ouv=0 la disattiva (verifiche automatiche), con "riduci movimento" non parte. */
const OUVERTURE = !!pre && !reducedMotion && params.get('ouv') !== '0' && location.hash.length < 2 && webglAvailable();
function playOuverture() {
  const ouv = document.getElementById('ouv'), R = Math.hypot(innerWidth, innerHeight);
  const q = (sel) => [...ouv.querySelectorAll(sel)];
  ouv.hidden = false;
  document.documentElement.classList.add('is-ouv');
  if (lenis && lenis.stop) lenis.stop();
  document.getElementById('ouv-ring').setAttribute('d', document.getElementById('pre-fill').getAttribute('d'));
  q('[data-ouv-words]').forEach((el) => splitText(el, 'words'));
  const [A, B, C] = ['a', 'b', 'c'].map((k) => ouv.querySelector(`.ouv__s--${k}`));
  const up = { yPercent: 112 }, bar = document.getElementById('ouv-bar');
  gsap.set([A.querySelectorAll('.ouv__c, .c'), B.querySelectorAll('.c'), C.querySelectorAll('.ouv__c')], up);
  gsap.set(q('.ouv__k, .ouv__meta span'), { opacity: 0, y: 14 });
  gsap.set(q('.ouv__dot'), { scale: 0 });
  // quadro 2: le quattro scene partono vuote
  const acts = q('.act'), sq = q('.act .sq'), me = ouv.querySelector('.sq--me'), pinEl = ouv.querySelector('.act .pin');
  const dots = q('.act .dot'), cards = q('.act .card'), keeper = ouv.querySelector('.keeper'), ball = ouv.querySelector('.act .ball');
  gsap.set(acts, { opacity: 0, y: 40 });
  gsap.set(pinEl, { opacity: 0, y: -14 });
  gsap.set(cards, { scaleY: 0, transformOrigin: '50% 50%' });
  let done = false;
  const finish = () => {
    if (done) return; done = true;
    document.documentElement.classList.remove('is-ouv');
    if (lenis && lenis.start) lenis.start();
    window.removeEventListener('keydown', onKey);
    pre.remove();
  };
  // suoni a tempo con i quadri (solo se l'audio è acceso)
  const sfx = (fn, ...a) => () => { if (soundApi && soundApi.on) soundApi[fn](...a); };
  const tl = gsap.timeline({ onComplete: finish });
  tl.call(sfx('muffle', true), null, 0)
    // dal caricamento all'azzurro: l'anello lampeggia e un cerchio piatto riempie lo schermo partendo dal campo
    .to('.pre__fill', { stroke: '#ffffff', duration: 0.18 }, 0)
    .to('.pre__foot, .pre__brand', { opacity: 0, duration: 0.3 }, 0.05)
    .call(sfx('whoosh', 0.9, 0.55), null, 0.1)
    .to('.ouv__flood', { clipPath: `circle(${R}px at 50% 46%)`, duration: 0.95, ease: 'power3.inOut' }, 0.15)
    // 1 · Napoli: una lettera per colpo di tamburo
    .set(A, { visibility: 'visible' }, 0.7)
    .to(A.querySelector('.ouv__k'), { opacity: 1, y: 0, duration: 0.5 }, 0.8)
    .to(A.querySelectorAll('.ouv__c'), { yPercent: 0, duration: 1.05, ease: 'expo.out', stagger: 0.09 }, 0.8)
    .to('.ouv__dot', { scale: 1, duration: 0.5, ease: 'back.out(3)' }, 1.4);
  for (let i = 0; i < 6; i++) tl.call(sfx('hit', 0.32 + i * 0.04, 70 - i * 2), null, 0.82 + i * 0.09);
  tl.call(sfx('hit', 0.75, 46), null, 1.42)
    .fromTo('.ouv__big', { x: 0 }, { x: () => -innerWidth * 0.025, duration: 3, ease: 'none' }, 0.8)
    .to(A.querySelectorAll('.c'), { yPercent: 0, duration: 0.7, ease: 'power3.out', stagger: 0.05 }, 1.5)
    .to(A.querySelectorAll('.ouv__c, .c'), { yPercent: -112, duration: 0.5, ease: 'power3.in', stagger: 0.022 }, 3.2)
    // passaggio: una fascia bianca attraversa lo schermo
    .call(sfx('whoosh', 0.7, 0.45), null, 3.3)
    .to('.ouv__wipe', { scaleX: 1, duration: 0.5, ease: 'power3.inOut' }, 3.45)
    .set(A, { visibility: 'hidden' }, 3.95)
    .set(B, { visibility: 'visible' }, 3.95)
    .set('.ouv__wipe', { transformOrigin: '100% 50%' }, 3.95)
    .to('.ouv__wipe', { scaleX: 0, duration: 0.55, ease: 'power3.inOut' }, 4.0)
    // 2 · cosa succede dentro: quattro scene, ognuna fa vedere la sua azione
    .to(B.querySelector('.ouv__k'), { opacity: 1, y: 0, duration: 0.45 }, 4.2)
    .to(B.querySelectorAll('.c'), { yPercent: 0, duration: 0.85, ease: 'expo.out', stagger: 0.07 }, 4.2)
    .to(acts, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out', stagger: 0.3 }, 4.6);
  acts.forEach((_, i) => tl.call(sfx('tick', 0.25, 2200 + i * 300), null, 4.62 + i * 0.3));
  // il posto: i seggiolini si accendono a onda, poi il tuo diventa giallo e cade il segnaposto
  tl.to(sq, { fill: '#37b6ea', duration: 0.25, stagger: { each: 0.012, from: 'start' } }, 4.9)
    .to(me, { fill: '#ffd23f', duration: 0.2 }, 5.65)
    .to(pinEl, { opacity: 1, y: 0, duration: 0.5, ease: 'bounce.out' }, 5.65)
    .call(sfx('tick', 0.3, 3200), null, 5.7)
    // la formazione: dalla fila al 4-3-3
    .to(dots, { attr: { cx: (i, el) => el.dataset.x, cy: (i, el) => el.dataset.y }, duration: 0.8, ease: 'power3.inOut', stagger: 0.05 }, 5.2)
    // la coreografia: i cartoncini si alzano colonna per colonna e scrivono la N
    .to(cards, { scaleY: 1, duration: 0.3, ease: 'back.out(2)', stagger: { each: 0.022, grid: [7, 11], from: 'start', axis: 'x' } }, 5.55)
    .call(sfx('whoosh', 0.6, 0.25), null, 5.55)
    // il rigore: il portiere va da una parte, la palla dall'altra
    .to(keeper, { x: -18, rotation: -25, transformOrigin: '50% 100%', duration: 0.45, ease: 'power2.out' }, 6.15)
    .to(ball, { attr: { cx: 86, cy: 24, r: 3.6 }, duration: 0.42, ease: 'power2.out' }, 6.1)
    .call(sfx('hit', 0.6, 90), null, 6.1)
    .call(sfx('roar', 0.5, 1.6), null, 6.5)
    .to('.act .net', { x: 1.5, y: -1, duration: 0.08, yoyo: true, repeat: 3 }, 6.5)
    // 3 · il tempio: la notte sale dal basso e l'anello dello stadio si disegna
    .call(sfx('whoosh', 0.9, 0.5, false), null, 8.5)
    .to('.ouv__night', { y: 0, duration: 0.75, ease: 'power3.inOut' }, 8.6)
    .set(B, { visibility: 'hidden' }, 9.35)
    .set(C, { visibility: 'visible' }, 9.1)
    .to('.ouv__bar', { backgroundColor: 'rgba(238,243,248,.16)', duration: 0.3 }, 9.0)
    .to('.ouv__skip', { backgroundColor: '#eef3f8', color: '#04121c', duration: 0.3 }, 9.0)
    .to('#ouv-ring', { strokeDashoffset: 0, duration: 1.5, ease: 'power2.inOut' }, 9.25)
    .to(C.querySelector('.ouv__k'), { opacity: 1, y: 0, duration: 0.45 }, 9.6)
    .to(C.querySelectorAll('.ouv__c'), { yPercent: 0, duration: 0.95, ease: 'expo.out', stagger: 0.12 }, 9.65)
    .call(sfx('hit', 0.8, 44), null, 9.66)
    .call(sfx('hit', 0.6, 50), null, 9.78)
    .call(sfx('hit', 0.9, 40), null, 9.9)
    .to(C.querySelectorAll('.ouv__meta span'), { opacity: 1, y: 0, duration: 0.45, stagger: 0.12 }, 10.4)
    .to(bar, { scaleX: 1, duration: 12.7, ease: 'none' }, 0)
    // uscita: sparisce tutto, l'anello si allarga e l'iride si apre sullo stadio vero; la folla si sente di colpo
    .addLabel('exit', 12.7)
    .to(q('.ouv__s, .ouv__skip, .ouv__bar'), { opacity: 0, duration: 0.4, ease: 'power2.in' }, 12.7)
    .to('.ouv__flood, .pre__stage, .pre__beam', { opacity: 0, duration: 0.01 }, 12.7)
    .fromTo(pre, { '--hole': '0px' }, { '--hole': `${R}px`, duration: 1.15, ease: 'power2.in' }, 13.0)
    .call(sfx('muffle', false, 0.5), null, 13.0)
    .call(sfx('roar', 0.85, 5), null, 13.05)
    .call(() => { if (startArrival) startArrival(); else { playHero(); playRest(); } }, null, 13.0)
    .to({}, { duration: 0.1 }, 14.2);
  const skip = () => { if (tl.time() < tl.labels.exit) tl.seek('exit', true).play(); }; // senza eseguire i suoni saltati
  const onKey = (e) => { if (e.key === 'Escape') skip(); };
  document.getElementById('ouv-skip').addEventListener('click', skip);
  window.addEventListener('keydown', onKey);
  window.__ouv = tl;
}

/* ---------- percorso e invito a scorrere ---------- */
(() => {
  const go = (sel) => { const el = document.querySelector(sel); if (!el) return; if (lenis && lenis.scrollTo) lenis.scrollTo(el, { duration: 1.6 }); else el.scrollIntoView({ behavior: 'smooth' }); };
  const hint = document.getElementById('scroll-hint');
  if (hint) hint.addEventListener('click', (e) => { e.preventDefault(); go('#capitolo-1'); });
  const links = [...document.querySelectorAll('#trail a')];
  let cur = 0;
  const next = document.getElementById('trail-next');
  const mark = (i) => { cur = i; links.forEach((a, k) => { a.classList.toggle('is-on', k === i); a.classList.toggle('is-done', k < i); if (k === i) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); }); };
  // tappa successiva o precedente: con il pulsante accanto al percorso oppure con le frecce della tastiera
  const hop = (d) => { const i = Math.max(0, Math.min(links.length - 1, cur + d)); if (i !== cur) go(links[i].getAttribute('href')); };
  if (next) next.addEventListener('click', () => hop(1));
  addEventListener('keydown', (e) => {
    const d = e.key === 'ArrowRight' || e.key === 'PageDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'PageUp' ? -1 : 0;
    if (!d || e.altKey || e.ctrlKey || e.metaKey) return;
    const cl = document.documentElement.classList, t = e.target;
    if (cl.contains('is-ouv') || document.getElementById('pre') || document.body.classList.contains('is-exploring')) return;
    if (t && t.closest && t.closest('input, select, textarea, [role="dialog"]')) return;
    e.preventDefault(); hop(d);
  });
  links.forEach((a, i) => {
    a.addEventListener('click', (e) => { e.preventDefault(); go(a.getAttribute('href')); });
    const el = document.querySelector(a.getAttribute('href'));
    if (el && i) ScrollTrigger.create({ trigger: el, start: 'top 55%', onEnter: () => mark(i), onLeaveBack: () => mark(i - 1) });
  });
})();

if (webglAvailable()) {
  // le etichette usano il font del sito: si costruisce dopo il caricamento dei font
  const roster = fetch('rosa.json').then((r) => (r.ok ? r.json() : null)).catch(() => null);
  if (document.fonts) document.fonts.ready.then(preBump);
  else preBump();
  roster.then(preBump);
  // Fuorigrotta da OpenStreetMap: se manca, lo stadio resta su un terreno neutro
  const cityData = LITE ? Promise.resolve(null) : fetch('media/city.json').then((r) => (r.ok ? r.json() : null)).catch(() => null);
  cityData.then(preBump);
  const ready = Promise.all([document.fonts ? document.fonts.ready : null, roster, cityData])
    .then(([, ro, ci]) => new Promise((r) => requestAnimationFrame(() => {
      diag(`dati pronti: rosa ${ro ? 'ok' : 'NO'} · quartiere ${ci ? 'ok' : LITE ? 'saltato (lite)' : 'NO'}`);
      const tb = performance.now();
      try { build(ro, ci); diag(`scena costruita in ${Math.round(performance.now() - tb)} ms`); } catch (e) { diag(`ERRORE nella costruzione: ${e && (e.stack || e.message)}`); console.error(e); }
      preBump(); r();
    })));
  boot([ready]);
} else {
  noWebGLFallback();
  if (pre) pre.remove();
  playHero(); playRest();
  boot([]);
}
// lo scroll dentro l'esploratore è gestito dai controlli, non da Lenis
if (lenis && lenis.stop) { /* Lenis resta attivo sul resto della pagina */ }

/* =========================================================== pass del tifoso */
/** Immagine 1080×1350 (formato dei social): nome, posto scelto, formazione del giorno, record ai rigori. */
/** Prato intero visto dall'alto con lo schieramento di "Sposta": in evidenza chi è stato spostato, i busti in oro. */
function drawField(g, { cards, busts, lim }, x0, y0, w, h) {
  g.save();
  g.font = '600 22px "JetBrains Mono", monospace'; g.fillStyle = '#ffd23f'; g.textAlign = 'left';
  g.fillText('IL MIO SCHIERAMENTO', x0, y0 - 18);
  g.fillStyle = '#123d22'; g.beginPath(); g.roundRect(x0, y0, w, h, 28); g.fill();
  g.beginPath(); g.roundRect(x0, y0, w, h, 28); g.clip();
  // si inquadra la zona dei giocatori (e il punto da cui guardi), non tutto il campo: x lungo il campo in verticale
  const EYE = { x: 0, z: 13 };
  const pts = [...cards, ...busts, EYE];
  let minX = Math.min(...pts.map((p) => p.x)) - 4, maxX = Math.max(...pts.map((p) => p.x)) + 4;
  let minZ = Math.min(...pts.map((p) => p.z)) - 4, maxZ = Math.max(...pts.map((p) => p.z)) + 4;
  const aw = w - 40, ah = h - 100;
  const k = Math.min(ah / (maxX - minX), aw / (maxZ - minZ));
  const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
  const mx = x0 + w / 2, my = y0 + 20 + ah / 2;
  const at = (p) => [mx + (p.z - cz) * k, my - (p.x - cx) * k];
  const L = lim.x, Z = lim.z;
  for (let i = -10; i < 10; i++) { const [, ya] = at({ x: i * (L / 10), z: 0 }); g.fillStyle = i % 2 ? 'rgba(255,255,255,.03)' : 'rgba(0,0,0,.05)'; g.fillRect(x0, ya - (L / 10) * k, w, (L / 10) * k); }
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3;
  const rect = (xa, za, xb, zb) => { const [x1, y1] = at({ x: xa, z: za }), [x2, y2] = at({ x: xb, z: zb }); g.strokeRect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1)); };
  rect(-L, -Z, L, Z);
  { const [a, ya] = at({ x: 0, z: -Z }), [b] = at({ x: 0, z: Z }); g.beginPath(); g.moveTo(a, ya); g.lineTo(b, ya); g.stroke(); }
  { const [c0, c1] = at({ x: 0, z: 0 }); g.beginPath(); g.arc(c0, c1, 9.15 * k, 0, Math.PI * 2); g.stroke(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(c0, c1, 4, 0, Math.PI * 2); g.fill(); }
  rect(L, -20.15, L - 16.5, 20.15); rect(-L, -20.15, -L + 16.5, 20.15);
  for (const c of cards) if (!c.moved) { const [x, y] = at(c); g.fillStyle = 'rgba(238,243,248,.32)'; g.beginPath(); g.arc(x, y, Math.max(4, 0.5 * k), 0, Math.PI * 2); g.fill(); }
  const R = Math.max(16, Math.min(20, 0.9 * k));
  // i pallini non si coprono: se due cadono vicini, il secondo si scosta quanto basta
  const placed = [];
  const dot = (p, fill) => {
    let [x, y] = at(p);
    for (let t = 0; t < 8; t++) {
      const o = placed.find(([px, py]) => Math.hypot(px - x, py - y) < R * 2.1);
      if (!o) break;
      const d = Math.hypot(x - o[0], y - o[1]) || 1, ux = d > 1 ? (x - o[0]) / d : 0.7, uy = d > 1 ? (y - o[1]) / d : 0.7;
      x = o[0] + ux * R * 2.2; y = o[1] + uy * R * 2.2;
    }
    placed.push([x, y]);
    g.fillStyle = fill; g.beginPath(); g.arc(x, y, R, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#04121c'; g.textAlign = 'center'; g.font = `400 ${Math.round(R * 1.15)}px beNapoli, sans-serif`; g.fillText(String(p.n), x, y + R * 0.4);
  };
  for (const b of busts) dot(b, b.moved ? '#ffd23f' : 'rgba(255,210,63,.55)');
  for (const c of cards) if (c.moved) dot(c, '#37b6ea');
  // da dove guardi con "In campo": un segno giallo che punta verso la fila
  const [ex, ey] = at(EYE);
  g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(ex - 10, ey); g.lineTo(ex + 8, ey - 10); g.lineTo(ex + 8, ey + 10); g.closePath(); g.fill();
  g.fillStyle = '#0d2a18'; g.fillRect(x0, y0 + h - 72, w, 72);
  g.textAlign = 'left'; g.font = '500 16px "JetBrains Mono", monospace'; g.fillStyle = '#b3c0cf';
  g.fillText('AZZURRO: SPOSTATI', x0 + 20, y0 + h - 44);
  g.fillText('ORO: BUSTI  ◀ TU', x0 + 20, y0 + h - 20);
  g.restore();
}

/** Figurina da condividere 1080×1350: foto ufficiale, numero, dati anagrafici e quattro statistiche con la fonte. */
function drawPlayerCard(p, img, stagione, meta, rankOf) {
  const W = 1080, H = 1350;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, W * 0.4, H);
  bg.addColorStop(0, '#1d78b8'); bg.addColorStop(0.5, '#0d3e6e'); bg.addColorStop(1, '#05090f');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.save(); g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 30;
  for (let i = -H; i < W; i += 90) { g.beginPath(); g.moveTo(i, H); g.lineTo(i + H, 0); g.stroke(); }
  g.restore();
  const PAD = 72;
  // numero gigante in contorno
  g.save(); g.font = '400 720px beNapoli, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'alphabetic';
  g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,.3)'; g.strokeText(String(p.numero), W + 30, 640); g.restore();
  // foto scontornata
  if (img) {
    const ih = 820, iw = ih * (img.naturalWidth / img.naturalHeight);
    g.drawImage(img, (W - iw) / 2 - 90, 150, iw, ih);
  }
  // testata
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.font = '400 54px beNapoli, sans-serif'; g.fillStyle = '#ffffff'; g.fillText('CASA', PAD, 112);
  const wC = g.measureText('CASA ').width; g.fillStyle = '#37b6ea'; g.fillText('AZZURRA', PAD + wC, 112);
  g.font = '500 24px "JetBrains Mono", monospace'; g.fillStyle = 'rgba(238,243,248,.75)';
  g.fillText(`STAGIONE ${stagione || ''}`.toUpperCase(), PAD, 152);
  // pannello inferiore
  const y0 = 860;
  const pg = g.createLinearGradient(0, y0 - 120, 0, y0 + 40);
  pg.addColorStop(0, 'rgba(6,11,22,0)'); pg.addColorStop(1, 'rgba(6,11,22,.96)');
  g.fillStyle = pg; g.fillRect(0, y0 - 120, W, 160);
  g.fillStyle = 'rgba(6,11,22,.96)'; g.fillRect(0, y0 + 40, W, H - y0 - 40);
  g.font = '500 28px "JetBrains Mono", monospace'; g.fillStyle = '#b3c0cf';
  g.fillText(`${(p.nome || '').toUpperCase()}`, PAD, y0 - 30);
  g.font = '400 132px beNapoli, sans-serif'; g.fillStyle = '#ffffff';
  let size = 132; while (g.measureText(p.cognome.toUpperCase()).width > W - PAD * 2 - 170 && size > 70) { size -= 6; g.font = `400 ${size}px beNapoli, sans-serif`; }
  g.fillText(p.cognome.toUpperCase(), PAD, y0 + 90);
  // numero pieno
  g.fillStyle = '#37b6ea'; g.fillRect(W - PAD - 150, y0 - 20, 150, 120);
  g.font = '400 100px beNapoli, sans-serif'; g.fillStyle = '#06121f'; g.textAlign = 'center'; g.fillText(String(p.numero), W - PAD - 75, y0 + 82);
  g.textAlign = 'left';
  const ROLES = { POR: 'Portiere', DIF: 'Difensore', CEN: 'Centrocampista', ATT: 'Attaccante' };
  g.font = '600 30px "Work Sans", sans-serif'; g.fillStyle = '#ffd23f';
  g.fillText([ROLES[p.ruolo], p.nazionalita, p.nascita ? `nato il ${p.nascita}` : ''].filter(Boolean).join(' · '), PAD, y0 + 148);
  // statistiche
  const st = (p.stats || []).slice(0, 4);
  const bw = (W - PAD * 2 - 3 * 18) / 4, by = y0 + 190;
  st.forEach(([k, v], i) => {
    const x = PAD + i * (bw + 18);
    g.fillStyle = 'rgba(55,182,234,.14)'; g.strokeStyle = 'rgba(55,182,234,.4)'; g.lineWidth = 2;
    g.beginPath(); g.roundRect(x, by, bw, 150, 18); g.fill(); g.stroke();
    g.textAlign = 'center'; g.fillStyle = '#ffffff'; g.font = '400 70px beNapoli, sans-serif';
    g.fillText(Number(v).toLocaleString('it-IT'), x + bw / 2, by + 78);
    g.font = '500 19px "JetBrains Mono", monospace'; g.fillStyle = '#b3c0cf';
    g.fillText(k.toUpperCase(), x + bw / 2, by + 112);
    const r = rankOf(k, v);
    if (r.txt) { g.font = '600 20px "Work Sans", sans-serif'; g.fillStyle = '#ffd23f'; g.fillText(r.txt, x + bw / 2, by + 138); }
  });
  if (!st.length) { g.font = '500 26px "Work Sans", sans-serif'; g.fillStyle = '#b3c0cf'; g.fillText('Nessuna statistica stagionale sulla pagina ufficiale.', PAD, by + 60); }
  g.textAlign = 'left'; g.font = '500 20px "Work Sans", sans-serif'; g.fillStyle = 'rgba(179,192,207,.85)';
  const when = meta && meta.rilevato ? ` al ${meta.rilevato.split('-').reverse().join('/')}` : '';
  g.fillText(`Dati ufficiali sscnapoli.it${when} · foto © SSC Napoli · concept non ufficiale`, PAD, H - 48);
  return c;
}

function drawPass({ nome, posto, mod, custom, xi, slots, rigori, campo }) {
  const W = 1080, H = 1350;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  // fondo: notte azzurra con le righe diagonali delle figurine
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0b2a4f'); bg.addColorStop(0.55, '#081528'); bg.addColorStop(1, '#05090f');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.save(); g.strokeStyle = 'rgba(55,182,234,.06)'; g.lineWidth = 26;
  for (let i = -H; i < W; i += 80) { g.beginPath(); g.moveTo(i, H); g.lineTo(i + H, 0); g.stroke(); }
  g.restore();
  const PAD = 72;
  // testata
  g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  g.font = '400 64px beNapoli, sans-serif'; g.fillStyle = '#ffffff';
  g.fillText('CASA ', PAD, 128);
  const w0 = g.measureText('CASA ').width; g.fillStyle = '#37b6ea'; g.fillText('AZZURRA', PAD + w0, 128);
  g.font = '600 24px "JetBrains Mono", monospace'; g.fillStyle = '#ffd23f';
  g.fillText('PASS DEL TIFOSO', PAD, 172);
  g.textAlign = 'right'; g.fillStyle = '#8fa3ba';
  g.fillText(new Date().toLocaleDateString('it-IT', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase(), W - PAD, 172);
  g.textAlign = 'left';
  // nome
  let size = 124; const N = nome.toUpperCase();
  do { g.font = `400 ${size}px beNapoli, sans-serif`; size -= 4; } while (g.measureText(N).width > W - PAD * 2 && size > 48);
  g.fillStyle = '#ffffff'; g.fillText(N, PAD, 318);
  g.fillStyle = '#ffd23f'; g.fillRect(PAD, 346, 120, 8);
  // posto
  const label = (t, x, y) => { g.font = '600 22px "JetBrains Mono", monospace'; g.fillStyle = '#8fa3ba'; g.fillText(t, x, y); };
  const value = (t, x, y, s = 46) => { g.font = `400 ${s}px beNapoli, sans-serif`; g.fillStyle = '#ffffff'; g.fillText(t, x, y); };
  label('IL MIO POSTO', PAD, 424);
  if (posto) {
    value(posto.settore.toUpperCase(), PAD, 478, 54);
    g.font = '600 26px "JetBrains Mono", monospace'; g.fillStyle = '#b3c0cf';
    g.fillText(`${posto.anello.toUpperCase()} · FILA ${posto.fila} · POSTO ${posto.posto}`, PAD, 520);
  } else value('OVUNQUE, PURCHÉ AL MARADONA', PAD, 478, 40);
  // record ai rigori
  label('AI RIGORI', W - PAD - 300, 424);
  value(rigori.giocate ? `${rigori.vinte} SU ${rigori.giocate}` : 'DA GIOCARE', W - PAD - 300, 478, 54);
  g.font = '600 22px "JetBrains Mono", monospace'; g.fillStyle = '#b3c0cf';
  g.fillText(rigori.best ? `MIGLIORE ${rigori.best.h}-${rigori.best.a}` : 'LOTTERIE VINTE', W - PAD - 300, 520);
  // formazione: mini campo verticale, si attacca verso l'alto
  // con lo schieramento personale ("Sposta") la formazione si stringe a sinistra e a destra va il prato visto dall'alto
  const fx = PAD, fy = 600, fw = campo ? 560 : W - PAD * 2, fh = 616;
  const narrow = !!campo;
  g.fillStyle = '#123d22'; g.beginPath(); g.roundRect(fx, fy, fw, fh, 28); g.fill();
  g.save(); g.beginPath(); g.roundRect(fx, fy, fw, fh, 28); g.clip();
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.03)' : 'rgba(0,0,0,.05)'; g.fillRect(fx, fy + (fh / 8) * i, fw, fh / 8); }
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 4;
  g.strokeRect(fx + 30, fy + 30, fw - 60, fh - 30); // metà campo in alto, la propria porta in basso
  g.beginPath(); g.arc(fx + fw / 2, fy + 30, 90, 0, Math.PI); g.stroke();
  g.strokeRect(fx + fw / 2 - 200, fy + fh - 150, 400, 150);
  g.strokeRect(fx + fw / 2 - 90, fy + fh - 55, 180, 55);
  g.restore();
  g.font = '600 22px "JetBrains Mono", monospace'; g.fillStyle = '#ffd23f';
  g.fillText(`FORMAZIONE ${mod}`, fx + (narrow ? 0 : 30), fy - 18);
  if (!custom) { g.textAlign = 'right'; g.fillStyle = '#8fa3ba'; if (narrow) g.font = '600 16px "JetBrains Mono", monospace'; g.fillText('ESEMPIO, NON UFFICIALE', fx + fw - (narrow ? 0 : 30), fy - 18); g.textAlign = 'left'; }
  xi.forEach((p, i) => {
    const [u, v] = slots[i];
    const x = fx + 70 + ((v + 1) / 2) * (fw - 140), y = fy + fh - 74 - ((u - 0.06) / 0.81) * (fh - 170);
    const R = narrow ? 27 : 34, max = narrow ? 9 : 12;
    g.fillStyle = '#37b6ea'; g.beginPath(); g.arc(x, y, R, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#04121c'; g.textAlign = 'center'; g.font = `400 ${narrow ? 30 : 36}px beNapoli, sans-serif`; g.fillText(String(p.numero), x, y + (narrow ? 11 : 13));
    g.fillStyle = '#ffffff'; g.font = `700 ${narrow ? 18 : 22}px "JetBrains Mono", monospace`;
    const t = p.cognome.toUpperCase();
    g.fillText(t.length > max ? t.slice(0, max - 1) + '.' : t, x, y + (narrow ? 54 : 66));
    g.textAlign = 'left';
  });
  if (campo) drawField(g, campo, fx + fw + 36, fy, W - PAD - (fx + fw + 36), fh);
  // piede
  g.font = '500 19px "JetBrains Mono", monospace'; g.fillStyle = '#6f8299';
  g.fillText('STADIO DIEGO ARMANDO MARADONA · FUORIGROTTA, NAPOLI', PAD, H - 92);
  g.fillText('PROGETTO DIMOSTRATIVO NON UFFICIALE · NON È UN BIGLIETTO', PAD, H - 62);
  return c;
}
