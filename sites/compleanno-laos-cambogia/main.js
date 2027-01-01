import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, autoReveal, boot, reducedMotion,
  webglAvailable, noWebGLFallback, particles, isMobile, dotTexture,
} from './_shared/engine/core.js';

// ── Dati del regalo: per mettere l'IBAN vero si cambia solo qui ──
const REGALO = {
  intestatario: 'Vincenzo Morgante',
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

// ── Gioco del tuk-tuk ──
const cv = document.querySelector('#road');
const ctx = cv.getContext('2d');
const W = 360, H = 520, LANES = [90, 180, 270], PLAYER_Y = 430, DURATION = 40;
const STOPS = ['Luang Prabang', 'Vientiane', '4000 isole', 'Siem Reap', 'Phnom Penh'];
const ui = Object.fromEntries(['screen', 'screen-title', 'screen-text', 'start', 'hud-stop', 'hud-score', 'hud-lives', 'hud-bar', 'stamp']
  .map((id) => [id, document.getElementById(id)]));

const ratio = Math.min(window.devicePixelRatio || 1, 2);
cv.width = W * ratio; cv.height = H * ratio; ctx.scale(ratio, ratio);

let g = { playing: false, lane: 1, x: LANES[1], items: [], time: 0, score: 0, lives: 3, spawn: 0, hurt: 0, road: 0 };

function hud() {
  const stop = Math.floor((g.time / DURATION) * STOPS.length);
  ui['hud-stop'].textContent = g.time ? STOPS[Math.min(stop, STOPS.length - 1)] : 'Partenza';
  ui['hud-score'].textContent = `${g.score} ${g.score === 1 ? 'lanterna' : 'lanterne'}`;
  ui['hud-lives'].textContent = `${g.lives} ${g.lives === 1 ? 'vita' : 'vite'}`;
  ui['hud-bar'].style.transform = `scaleX(${Math.min(g.time / DURATION, 1)})`;
}

function start() {
  g = { ...g, playing: true, lane: 1, x: LANES[1], items: [], time: 0, score: 0, lives: 3, spawn: 0, hurt: 0 };
  ui.screen.hidden = true;
  hud();
}

function end(won) {
  g.playing = false;
  ui.screen.hidden = false;
  ui['screen-title'].textContent = won ? 'Sei a Phnom Penh!' : 'Il bufalo ha vinto';
  ui['screen-text'].textContent = won
    ? `${g.score} lanterne raccolte. La mia richiesta di regalo è ufficialmente approvata: scorri in basso.`
    : 'Capita anche ai migliori. Un altro giro?';
  ui.start.textContent = 'Rigioca';
  if (won) ui.stamp.hidden = false;
}

const move = (d) => { if (g.playing) g.lane = Math.max(0, Math.min(2, g.lane + d)); };
ui.start.addEventListener('click', start);
document.querySelector('#left').addEventListener('click', () => move(-1));
document.querySelector('#right').addEventListener('click', () => move(1));
cv.addEventListener('pointerdown', (e) => {
  const r = cv.getBoundingClientRect();
  move(e.clientX - r.left < r.width / 2 ? -1 : 1);
});
addEventListener('keydown', (e) => {
  if (!g.playing) return;
  if (e.key === 'ArrowLeft' || e.key === 'a') { move(-1); e.preventDefault(); }
  if (e.key === 'ArrowRight' || e.key === 'd') { move(1); e.preventDefault(); }
});

const oval = (x, y, rx, ry, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); };
const rect = (x, y, w, h, r, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); };

const SPRITES = {
  lantern(x, y) {
    oval(x, y, 24, 24, 'rgba(255,157,46,.25)');
    rect(x - 12, y - 15, 24, 30, 10, '#ff9d2e');
    rect(x - 7, y - 19, 14, 5, 2, '#fff3dc'); rect(x - 7, y + 14, 14, 5, 2, '#fff3dc');
  },
  buffalo(x, y) {
    ctx.strokeStyle = '#fff3dc'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x, y + 2, 24, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    oval(x, y + 6, 19, 24, '#5b4a55');
    oval(x, y + 21, 13, 9, '#a58b93');
    oval(x - 8, y + 1, 3, 3, '#fff3dc'); oval(x + 8, y + 1, 3, 3, '#fff3dc');
  },
  hole(x, y) { oval(x, y, 30, 17, '#8a5a3c'); oval(x, y + 2, 22, 11, '#3a2430'); },
};

function tuktuk(x, y) {
  rect(x - 27, y - 4, 10, 30, 5, '#0c0d26'); rect(x + 17, y - 4, 10, 30, 5, '#0c0d26');
  rect(x - 5, y - 48, 10, 18, 5, '#0c0d26');
  rect(x - 22, y - 36, 44, 68, 14, '#ff5470');
  rect(x - 19, y - 12, 38, 40, 8, '#fff3dc');
  for (let i = -19; i < 19; i += 13) rect(x + i, y - 12, 6, 40, 2, '#ff9d2e');
  oval(x - 11, y - 30, 4, 4, '#ffe9a8'); oval(x + 11, y - 30, 4, 4, '#ffe9a8');
}

function draw() {
  ctx.fillStyle = '#1f4d43'; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 8; i++) {
    const y = ((i * 85 + g.road) % 680) - 60;
    const x = i % 2 ? 20 : 340;
    oval(x, y, 17, 17, '#2f6b52'); oval(x - 5, y - 5, 8, 8, '#3f8461');
  }
  ctx.fillStyle = '#6b4a52'; ctx.fillRect(45, 0, 270, H);
  ctx.fillStyle = 'rgba(255,243,220,.5)';
  for (let y = (g.road % 60) - 60; y < H; y += 60) { ctx.fillRect(133, y, 4, 30); ctx.fillRect(223, y, 4, 30); }
  g.items.forEach((it) => SPRITES[it.type](LANES[it.lane], it.y));
  if (g.hurt <= 0 || Math.floor(g.hurt * 10) % 2) tuktuk(g.x, PLAYER_Y);
}

function step(dt) {
  g.time += dt;
  g.hurt -= dt;
  const speed = 190 + (g.time / DURATION) * 150;
  g.road += speed * dt;
  g.x += (LANES[g.lane] - g.x) * Math.min(1, dt * 16);
  g.spawn -= dt;
  if (g.spawn <= 0) {
    const roll = Math.random();
    // un solo elemento per riga: un varco libero c'è sempre
    g.items.push({ type: roll < 0.5 ? 'lantern' : roll < 0.75 ? 'buffalo' : 'hole', lane: Math.floor(Math.random() * 3), y: -40 });
    g.spawn = 0.75 - (g.time / DURATION) * 0.25;
  }
  g.items = g.items.filter((it) => {
    it.y += speed * dt;
    if (Math.abs(it.y - PLAYER_Y) < 38 && Math.abs(LANES[it.lane] - g.x) < 40) {
      if (it.type === 'lantern') { g.score++; return false; }
      if (g.hurt <= 0) { g.lives--; g.hurt = 1.2; return false; }
    }
    return it.y < H + 50;
  });
  hud();
  if (g.lives <= 0) end(false);
  else if (g.time >= DURATION) end(true);
}

// il gioco si ferma quando esce dallo schermo
let visible = false;
new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.35 }).observe(cv);
gsap.ticker.add((time, delta) => {
  if (!visible) return;
  if (g.playing) step(Math.min(delta / 1000, 0.05));
  draw();
});

boot([], { onReady: () => ScrollTrigger.refresh() });
