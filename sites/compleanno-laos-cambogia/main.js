import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, autoReveal, boot, reducedMotion,
  webglAvailable, noWebGLFallback, particles, isMobile, dotTexture,
} from './_shared/engine/core.js';

// ── Dati del regalo: per mettere l'IBAN vero si cambia solo qui ──
const REGALO = {
  intestatario: 'Massimo Morgante',
  iban: 'IT00 X000 0000 0000 0000 0000 000', // segnaposto volutamente non valido
  causale: 'Buon compleanno! Viaggio Laos e Cambogia',
};

document.querySelector('#holder').textContent = REGALO.intestatario;
document.querySelector('#iban').textContent = REGALO.iban;
document.querySelector('#reason').textContent = REGALO.causale;
document.querySelector('#warn').hidden = !REGALO.iban.startsWith('IT00');

document.querySelectorAll('.copy').forEach((b) => b.addEventListener('click', async () => {
  const el = document.querySelector('#' + b.dataset.copy);
  const value = b.dataset.copy === 'iban' ? REGALO.iban.replace(/\s/g, '') : REGALO.causale;
  const out = document.querySelector('#copied');
  try {
    await navigator.clipboard.writeText(value);
    out.textContent = 'Copiato. Grazie di cuore!';
  } catch {
    getSelection().selectAllChildren(el);
    out.textContent = 'Testo selezionato: copialo dal menu.';
  }
}));

smoothScroll();
autoReveal();

const line = document.querySelector('.route__line path');
if (!reducedMotion) {
  // clip invece di dasharray: con non-scaling-stroke la lunghezza del tratto non è affidabile
  gsap.fromTo('.route__line', { clipPath: 'inset(0 0 100% 0)' }, {
    clipPath: 'inset(0 0 0% 0)', ease: 'none',
    scrollTrigger: { trigger: line.closest('.route__body'), start: 'top 75%', end: 'bottom 75%', scrub: true },
  });
}

// ── Scena 3D: Angkor in controluce e lanterne volanti ──
function buildScene() {
  const stage = createStage({ fov: 40, cameraPosition: [0, 0.6, 14], toneMapping: THREE.NoToneMapping });
  const { scene, camera } = stage;
  scene.fog = new THREE.Fog(0x2b1c4d, 14, 34);

  const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture(), color: 0xff7a3d, transparent: true, depthWrite: false, fog: false }));
  sun.scale.set(16, 16, 1); sun.position.set(0, -2.2, -8); scene.add(sun);

  const stone = new THREE.MeshBasicMaterial({ color: 0x0c0d26 });
  const temple = new THREE.Group();
  const box = (w, h, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 1), stone); m.position.set(x, y, 0); temple.add(m); };
  // profilo a bocciolo di loto, tipico delle torri di Angkor
  const profile = [[0.62, 0], [0.7, 0.35], [0.55, 0.45], [0.62, 0.8], [0.46, 0.9], [0.5, 1.2], [0.32, 1.35], [0.34, 1.55], [0.14, 1.75], [0, 2.15]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  const tower = new THREE.LatheGeometry(profile, 12);
  [[0, 1.25, 1], [-1.9, 0.85, 0.8], [1.9, 0.85, 0.8], [-3.5, 0.45, 0.62], [3.5, 0.45, 0.62]].forEach(([x, y, s]) => {
    const t = new THREE.Mesh(tower, stone); t.position.set(x, y, 0); t.scale.set(s, s, s); temple.add(t);
    box(1.4 * s, y, x, y / 2);
  });
  box(9.4, 0.5, 0, 0.25); box(11, 0.25, 0, 0);
  const sc = isMobile ? 0.55 : 1;
  temple.scale.setScalar(sc); temple.position.set(0, isMobile ? -3.9 : -4, 0); scene.add(temple);

  const lanternGeo = new THREE.CylinderGeometry(0.2, 0.14, 0.38, 10, 1, true);
  const lanternMat = new THREE.MeshBasicMaterial({ color: 0xffb04a, side: THREE.DoubleSide });
  const glowMat = new THREE.SpriteMaterial({ map: dotTexture(), color: 0xff8a2a, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
  const lanterns = Array.from({ length: isMobile ? 22 : 48 }, () => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(lanternGeo, lanternMat));
    const glow = new THREE.Sprite(glowMat); glow.scale.set(1.2, 1.2, 1); g.add(glow);
    g.position.set((Math.random() - 0.5) * (isMobile ? 11 : 24), Math.random() * 18 - 6, -Math.random() * 10 + 3);
    g.scale.setScalar(0.5 + Math.random() * 0.6);
    g.userData = { v: 0.15 + Math.random() * 0.35, ph: Math.random() * 6 };
    scene.add(g);
    return g;
  });
  const stars = particles({ count: isMobile ? 200 : 500, spread: [40, 22, 6], size: 0.07, color: 0xfff3dc });
  stars.position.set(0, 4, -12); scene.add(stars);

  const journey = { p: 0 };
  gsap.to(journey, { p: 1, ease: 'none', scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 1 } });
  // sotto la hero la scena si attenua per lasciare leggere i testi
  gsap.to('#gl', { opacity: 0.28, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom 30%', scrub: true } });

  stage.onFrame((t, dt, pointer) => {
    if (!reducedMotion) {
      lanterns.forEach((l) => {
        l.position.y += l.userData.v * dt;
        l.position.x += Math.sin(t * 0.6 + l.userData.ph) * dt * 0.12;
        if (l.position.y > 13) l.position.y = -7;
      });
    }
    camera.position.set(pointer.sx * 0.5, 0.6 + journey.p * 4, 14 - journey.p * 2);
    camera.lookAt(0, journey.p * 3, 0);
  });
}
if (webglAvailable()) buildScene(); else noWebGLFallback();

// ── Gioco: scegli come far viaggiare Massimo ──
// ogni scelta: [icona, mezzo, cosa succede, comfort, avventura, schiena]
const LEGS = [
  ['Italia → Luang Prabang', [
    ['✈️', 'Aereo con scali', 'Tre aeroporti e un panino triste. Ma arriva.', 0, 1, -1],
    ['🥂', 'Business, è il suo compleanno', 'Massimo dorme disteso e ti considera il suo migliore amico.', 3, -1, 2],
    ['👍', 'Autostop', 'Arriverà per il compleanno del 2031.', -3, 3, -2],
  ]],
  ['Luang Prabang → Vientiane', [
    ['🚆', 'Treno Laos-Cina', 'Puntuale e comodo. Massimo è quasi deluso.', 2, 0, 1],
    ['🚐', 'Minivan tra le curve', 'Ha visto le montagne. Anche il pranzo, due volte.', -1, 2, -1],
    ['🚲', 'Bicicletta', 'Polpacci da professionista, umore da rivedere.', -2, 3, -2],
  ]],
  ['Vientiane → 4000 isole', [
    ['🚌', 'Bus notturno a cuccette', 'Dorme accanto a uno sconosciuto che ora è suo cugino.', -1, 2, -1],
    ['🛩️', 'Volo fino a Pakse', 'Veloce e riposato: l\'amaca lo aspetta.', 2, 0, 1],
    ['🛵', 'Scooter', 'Libertà totale e abbronzatura a forma di casco.', -2, 3, -2],
  ]],
  ['4000 isole → Siem Reap', [
    ['🚶', 'Frontiera a piedi e minivan', 'Un timbro in più sul passaporto e tanta polvere.', -2, 2, -1],
    ['✈️', 'Volo comodo', 'Atterra fresco e pronto per Angkor.', 2, -1, 1],
    ['🛺', 'Tuk-tuk fino in fondo', 'L\'autista ride da tre ore. Massimo no.', -2, 3, -3],
  ]],
  ['Siem Reap → Phnom Penh', [
    ['🛶', 'Barca sul Tonle Sap', 'Villaggi galleggianti e zero fretta.', 0, 2, 0],
    ['🚌', 'Bus con aria condizionata', 'Temperatura polare, schiena salva.', 2, 0, 1],
    ['🏃', 'A piedi', 'Massimo ha smesso di rispondere ai messaggi.', -3, 3, -3],
  ]],
];
const $ = (id) => document.getElementById(id);
let leg = 0, totals = [0, 0, 0], picks = [];

function meters() {
  ['m-comfort', 'm-fun', 'm-back'].forEach((id, i) => {
    $(id).style.transform = `scaleX(${Math.max(0.05, Math.min(1, 0.5 + totals[i] / 24))})`;
  });
}

function drive(icon, done) {
  const v = $('vehicle');
  const end = v.parentElement.clientWidth - 64;
  v.textContent = icon;
  // le icone guardano a sinistra: si specchiano per andare avanti
  gsap.fromTo(v, { x: 0, scaleX: -1 }, { x: end, duration: reducedMotion ? 0 : 1.4, ease: 'power1.inOut', onComplete: done });
}

function showLeg() {
  const [name, options] = LEGS[leg];
  $('step').textContent = `Tappa ${leg + 1} di ${LEGS.length}`;
  $('leg').textContent = name;
  $('outcome').textContent = '';
  $('next').hidden = true;
  $('choices').replaceChildren(...options.map((o) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-pressed', 'false');
    const icon = document.createElement('span');
    icon.textContent = o[0];
    icon.setAttribute('aria-hidden', 'true');
    b.append(icon, o[1]);
    b.addEventListener('click', () => choose(o, b));
    return b;
  }));
}

function choose([icon, means, text, ...score], button) {
  $('choices').querySelectorAll('button').forEach((b) => { b.disabled = true; });
  button.setAttribute('aria-pressed', 'true');
  picks.push(means);
  totals = totals.map((t, i) => t + score[i]);
  meters();
  drive(icon, () => {
    $('outcome').textContent = text;
    $('next').textContent = leg < LEGS.length - 1 ? 'Prossima tappa' : 'Vedi com\'è andata';
    $('next').hidden = false;
    ScrollTrigger.refresh();
  });
}

function finale() {
  const [comfort, fun, back] = totals;
  const [title, text] = comfort >= 5 ? ['Massimo, viaggiatore di lusso', 'Torna riposato e convinto di meritarselo.']
    : fun >= 10 ? ['Massimo l\'esploratore', 'Torna con mille storie e un fisioterapista.']
      : ['Massimo zaino in spalla', 'Il giusto mix: un po\' di avventura e la schiena quasi intera.'];
  $('step').textContent = 'Itinerario completato';
  $('leg').textContent = title;
  $('choices').replaceChildren();
  $('outcome').textContent = `${text} Hai scelto: ${picks.join(', ')}.`;
  $('next').textContent = 'Rifai il viaggio';
  $('go-gift').hidden = false;
  $('stamp').hidden = false;
  ScrollTrigger.refresh();
}

$('next').addEventListener('click', () => {
  if (leg === LEGS.length) {
    leg = 0; totals = [0, 0, 0]; picks = [];
    $('go-gift').hidden = true;
    $('vehicle').textContent = '🎒';
    gsap.set('#vehicle', { x: 0, scaleX: 1 });
    meters(); showLeg();
    return;
  }
  leg++;
  if (leg === LEGS.length) finale(); else showLeg();
});
showLeg();

boot([], { onReady: () => ScrollTrigger.refresh() });
