// MAYPAD32 — The Game. Regia: boot giocabile → titolo (Molten Ink) → mappa → cutscene → livello 1 (la scheda 3D)
// → dialogo → livello 2 (il case si monta) → inventario → shop → continue/game over → Start now.
// Effetti GSAP dal catalogo docs/gsap, riscritti qui: 024 (marquee opposti), 013 (marquee che accelera con lo scroll),
// 011 (scroll orizzontale con lettere elastiche), 046 (titoli a lettere mescolate), 017 (griglia che segue il puntatore),
// 006 (dialogo a parole), 000 (icone con inerzia), 043 (carte a ventaglio), 039 (carte 3D che seguono il puntatore),
// 027 (lettere che cadono in ordine casuale), 041 (lettere del menu al passaggio).
import {
  THREE, gsap, ScrollTrigger, createStage, smoothScroll, autoReveal, scrubVideo, mediaReady,
  webglAvailable, noWebGLFallback, customCursor, isMobile, reducedMotion,
} from './_shared/engine/core.js';
import { initMolten, T, span, easeOut3, clamp01 } from './molten.js';
import { buildConsole, W, PCB_W, PCB_SPOTS } from './console3d.js';
import { initGame } from './game.js';
import { initInventory } from './inventory3d.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const html = document.documentElement;
const params = new URLSearchParams(location.search);
const skipBoot = params.has('skip');
if (window.InertiaPlugin) gsap.registerPlugin(window.InertiaPlugin);

const lenis = smoothScroll();
customCursor();
autoReveal();
const game = initGame();
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const wrapLetters = (el, inner = false) => {
  const text = el.textContent;
  el.setAttribute('aria-label', text.trim());
  el.innerHTML = Array.from(text).map((ch) => {
    const c = ch === ' ' ? '&nbsp;' : ch;
    return inner ? `<span class="lt" aria-hidden="true"><span>${c}</span></span>` : `<span class="lt" aria-hidden="true">${c}</span>`;
  }).join('');
  return $$('.lt', el);
};

// ================= BOOT =================
const molten = initMolten();
const reel = $('.mit-reel');
const reelVideo = $('.mit-reel-video');
const reelReady = mediaReady(reelVideo);
let cons = null;
let consReady = Promise.resolve();

html.classList.add('booting');
if (lenis) lenis.stop();
const afterBoot = ({ chips = 0 } = {}) => {
  html.classList.remove('booting');
  molten.begin();
  html.classList.add('is-ready');
  if (chips) { game.addScore(chips * 10); setTimeout(() => game.toast(`Bonus boot · ${chips} chip`, 'cyan'), 900); }
  ScrollTrigger.refresh();
  if (lenis) setTimeout(() => lenis.start(), skipBoot ? 0 : (T.loaderOut[1] - 0.3) * 1000);
};
let boot = null;
if (skipBoot) { $('#boot').hidden = true; afterBoot(); }
else boot = game.runBoot({ onExit: afterBoot });

// "Rigioca l'intro": dal menu del titolo e dal fondo pagina il boot riparte quando si vuole
const replayBoot = () => {
  if (!$('#boot').hidden) return;
  if (lenis) { lenis.scrollTo(0, { immediate: true }); lenis.stop(); } else window.scrollTo(0, 0);
  html.classList.add('booting');
  const again = game.runBoot({
    onExit: ({ chips = 0 } = {}) => {
      html.classList.remove('booting');
      if (chips) { game.addScore(chips * 10); setTimeout(() => game.toast(`Bonus boot · ${chips} chip`, 'cyan'), 700); }
      if (lenis) lenis.start();
    },
  });
  again.setProgress(1);
};
$$('[data-replay]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); e.stopImmediatePropagation(); replayBoot(); }));


// ================= CUTSCENE: video scrubbato, bande cinema =================
reelVideo.addEventListener('error', () => reel.classList.add('is-still'), { once: true });
fetch('media/reel.mp4', { method: 'HEAD' }).then((r) => { if (!r.ok) reel.classList.add('is-still'); }).catch(() => reel.classList.add('is-still'));
if (!reducedMotion) scrubVideo(reelVideo, '.mit-reel', { start: 'top bottom', end: 'bottom bottom' });
gsap.fromTo(reel, { '--cine': 0 }, { '--cine': 1, ease: 'none', scrollTrigger: { trigger: reel, start: 'top 60%', end: 'top top', scrub: true } });

// ================= LIVELLO CORRENTE nell'HUD + messaggi d'ingresso =================
$$('[data-world]').filter((el) => !el.closest('.hud')).forEach((el) => {
  ScrollTrigger.create({ trigger: el, start: 'top 55%', end: 'bottom 55%', onToggle: (self) => self.isActive && game.setWorld(el.dataset.world) });
});
const once = (el, fn, start = 'top 40%') => ScrollTrigger.create({ trigger: el, start, once: true, onEnter: fn });
once($('#scheda'), () => { game.toast('Livello 1-1 · Start!'); game.audio.fx('start'); });
once($('#case'), () => { game.toast('Livello 2-1 · Start!'); game.audio.fx('start'); });
once($('#shop'), () => { game.toast('Benvenuto nello shop', 'pink'); game.audio.fx('select'); }, 'top 50%');

// ================= 046: titoli a lettere mescolate =================
$$('[data-shuffle]').forEach((el) => {
  const letters = wrapLetters(el, true).map((l) => l.firstElementChild);
  if (reducedMotion) return;
  gsap.set(letters, { yPercent: 110 });
  gsap.to(letters, {
    yPercent: 0, duration: 0.8, ease: 'power4.inOut', stagger: { each: 0.07, from: 'random' },
    scrollTrigger: { trigger: el.closest('section'), start: 'top 45%', toggleActions: 'play none none reverse' },
  });
});

// ================= 024 + 013: INSERT COIN =================
{
  const ticker = $('.ticker');
  const [r1, r2] = $$('.ticker-row p', ticker);
  gsap.set(r2, { yPercent: 100 });
  if (!reducedMotion) {
    const a = gsap.to(r1, { x: () => -r1.scrollWidth / 2, duration: 16, ease: 'none', repeat: -1 });
    const b = gsap.fromTo(r2, { x: () => -r2.scrollWidth / 2 }, { x: 0, duration: 16, ease: 'none', repeat: -1 });
    // 013: la velocità dello scroll spinge i marquee
    let boost = 1;
    ScrollTrigger.create({ trigger: ticker, start: 'top bottom', end: 'bottom top', onUpdate: (self) => { boost = 1 + Math.min(5, Math.abs(self.getVelocity()) / 400); } });
    gsap.ticker.add(() => { boost += (1 - boost) * 0.05; a.timeScale(boost); b.timeScale(boost); });
  }
  gsap.timeline({ scrollTrigger: { trigger: ticker, start: 'top top', end: 'bottom bottom', scrub: true } })
    .to([r1, r2], { yPercent: '-=100', ease: 'none' });
}

// ================= 011: WORLD MAP orizzontale =================
const mapSt = { p: 0, dist: 1, tw: 1, walkerX: 0, dir: 1 };
{
  const map = $('.map');
  const pin = $('.map-pin', map);
  const track = $('.map-track', map);
  const path = $('.map-path path', map);
  const walker = $('.map-walker', map);
  const nodes = $$('.map-node', map);
  const chipsBox = $('.map-chips', map);
  const N_CHIPS = 12;
  const chips = Array.from({ length: N_CHIPS }, () => { const c = document.createElement('i'); c.className = 'map-chip'; chipsBox.appendChild(c); return c; });
  let yAt = () => 0;
  const layout = () => {
    const vw = window.innerWidth, vh = pin.clientHeight;
    const tw = Math.round(Math.max(vw * 3.4, 2600));
    mapSt.tw = tw;
    mapSt.dist = tw - vw;
    track.style.setProperty('--tw', tw + 'px');
    map.style.height = (vh + mapSt.dist) + 'px';
    const base = vh * (vw < 720 ? 0.6 : 0.64), amp = vh * 0.07, wl = Math.max(vw * 0.32, 420);
    yAt = (x) => base + Math.sin(x / wl) * amp;
    let d = '';
    for (let x = 0; x <= tw; x += 16) d += (x ? 'L' : 'M') + x + ' ' + yAt(x).toFixed(1);
    path.setAttribute('d', d);
    nodes.forEach((n) => { const x = parseFloat(n.dataset.at) * tw; n._x = x; n.style.left = x + 'px'; n.style.top = yAt(x) + 'px'; });
    // chip tra un nodo e l'altro, sospesi sopra il sentiero
    chips.forEach((c, i) => {
      const seg = Math.floor(i / 3), k = (i % 3) + 1;
      const a = seg === 0 ? vw * 0.42 : parseFloat(nodes[seg - 1].dataset.at) * tw;
      const b = parseFloat(nodes[Math.min(nodes.length - 1, seg)].dataset.at) * tw;
      const x = seg === 0 ? a + (b - a) * (k / 4) : a + (b - a) * (k / 4);
      c._x = x;
      c.style.left = x + 'px';
      c.style.top = (yAt(x) - 70 - Math.sin((k / 4) * Math.PI) * 26) + 'px';
    });
  };
  layout();
  window.addEventListener('resize', layout);

  const tween = gsap.to(track, {
    x: () => -mapSt.dist, ease: 'none',
    scrollTrigger: {
      trigger: map, start: 'top top', end: 'bottom bottom', scrub: reducedMotion ? true : 0.4, invalidateOnRefresh: true,
      onUpdate: (self) => { mapSt.p = self.progress; mapSt.dir = self.direction; },
    },
  });
  // le lettere del titolo arrivano da posizioni casuali e si posano con un rimbalzo elastico
  const letters = wrapLetters($('.map-big', map));
  if (!reducedMotion) {
    letters.forEach((l) => {
      gsap.from(l, {
        yPercent: (Math.random() - 0.5) * 400, rotation: (Math.random() - 0.5) * 60, ease: 'elastic.out(1.2, 1)',
        scrollTrigger: { trigger: l, containerAnimation: tween, start: 'left 95%', end: 'left 35%', scrub: 0.5 },
      });
    });
  }
  // il personaggio cammina sul sentiero: raccoglie i chip e accende i livelli che supera
  const face = walker.firstElementChild;
  let hop = 0, lastP = 0;
  gsap.ticker.add(() => {
    const r = map.getBoundingClientRect();
    if (r.bottom < 0 || r.top > window.innerHeight) return;
    const vw = window.innerWidth;
    const wx = vw * 0.3 + gsap.getProperty(track, 'x') * -1;
    mapSt.walkerX = wx;
    const moving = Math.abs(mapSt.p - lastP) > 0.0002;
    lastP = mapSt.p;
    hop = Math.max(0, hop - 0.05);
    const bob = moving && !reducedMotion ? Math.abs(Math.sin(performance.now() / 90)) * 6 : 0;
    gsap.set(walker, { y: yAt(wx) - bob - Math.sin(hop * Math.PI) * 50, scaleX: mapSt.dir < 0 ? -1 : 1 });
    face.style.animationPlayState = moving ? 'running' : 'paused';
    chips.forEach((c) => { if (!c.classList.contains('is-got') && c._x < wx + 20) game.grab(c, { auto: true }); });
    nodes.forEach((n) => {
      if (!n.classList.contains('is-clear') && n._x < wx) {
        n.classList.add('is-clear');
        hop = 1;
        game.audio.fx('unlock');
        game.addScore(250);
        const b = n.querySelector('b').getBoundingClientRect();
        game.pop(b.left + b.width / 2, b.top, '+250');
      }
    });
  });
}

// ================= LIVELLO 1-1: progresso, oggetti sbloccati, griglia 017 =================
const lv1 = $('.lv1');
const lv1St = { p: 0 };
const UNLOCK = [['display', 0.16], ['joystick', 0.3], ['buttons', 0.44], ['logo', 0.58], ['mini', 0.72]];
const spotsBox = $('.spots', lv1);
document.body.appendChild(spotsBox);   // le etichette stanno sopra il canvas 3D
const spotEls = Object.fromEntries($$('.spot', spotsBox).map((el) => [el.dataset.spot, el]));
const questEls = Object.fromEntries($$('.lv-quest li', lv1).map((el) => [el.dataset.spot, el]));
const unlocked = new Set();
let lv1Clear = false;
const onUnlock = [];   // reazioni 3D (pulsanti premuti, joystick, schermo)
ScrollTrigger.create({
  trigger: lv1, start: 'top top', end: 'bottom bottom',
  onUpdate: (self) => {
    lv1St.p = self.progress;
    UNLOCK.forEach(([id, at], i) => {
      if (self.progress >= at && !unlocked.has(id)) {
        unlocked.add(id);
        questEls[id].classList.add('is-on');
        game.audio.fx('unlock');
        game.addScore(100);
        onUnlock.forEach((fn) => fn(id, i));
      }
    });
    if (self.progress > 0.88 && !lv1Clear) { lv1Clear = true; game.toast('Level clear! +1000'); game.audio.fx('clear'); game.addScore(1000); }
  },
});
gsap.to($('.lv-bar i', lv1), { scaleX: 1, ease: 'none', scrollTrigger: { trigger: lv1, start: 'top top', end: 'bottom bottom', scrub: true } });
{
  // 017: il pavimento si inclina col puntatore; su touch segue lo scroll
  const grid = $('.lv-grid', lv1);
  const g = { gx: 70, gz: 0 };
  const apply = () => { grid.style.setProperty('--gx', g.gx.toFixed(2) + 'deg'); grid.style.setProperty('--gz', g.gz.toFixed(2) + 'deg'); };
  const gx = gsap.quickTo(g, 'gx', { duration: 0.9, ease: 'power3', onUpdate: apply });
  const gz = gsap.quickTo(g, 'gz', { duration: 0.9, ease: 'power3', onUpdate: apply });
  if (window.matchMedia('(pointer: fine)').matches) {
    lv1.addEventListener('pointermove', (e) => { gx(66 + (e.clientY / window.innerHeight) * 10); gz((e.clientX / window.innerWidth - 0.5) * 14); });
  } else if (!reducedMotion) {
    ScrollTrigger.create({ trigger: lv1, start: 'top bottom', end: 'bottom top', onUpdate: (s) => gz(Math.sin(s.progress * Math.PI * 4) * 6) });
  }
}

// ================= 006: il dialogo, parola per parola =================
{
  const dlg = $('.dialog');
  const paras = $$('.dialog-p', dlg).map((p) => {
    const text = p.textContent;
    p.setAttribute('aria-label', text);
    p.innerHTML = text.split(' ').map((w) => `<span class="word" aria-hidden="true"><span>${w}</span></span>`).join(' ');
    return $$('.word > span', p);
  });
  paras.slice(1).forEach((ws) => gsap.set(ws, { yPercent: 100 }));
  if (!reducedMotion) gsap.set(paras[0], { yPercent: 100 });
  const tl = gsap.timeline({ scrollTrigger: { trigger: dlg, start: 'top 40%', end: 'bottom bottom', scrub: true } });
  if (!reducedMotion) tl.to(paras[0], { yPercent: 0, stagger: 0.06, ease: 'power4.out', duration: 0.8 });
  for (let i = 0; i < paras.length - 1; i++) {
    tl.to(paras[i], { yPercent: -100, stagger: 0.03, ease: 'power4.in', duration: 0.6 }, '+=2.6')
      .to(paras[i + 1], { yPercent: 0, stagger: 0.06, ease: 'power4.out', duration: 0.8 }, '-=0.15');
  }
  tl.to({}, { duration: 2 });
  let line = -1;
  ScrollTrigger.create({ trigger: dlg, start: 'top top', end: 'bottom bottom', onUpdate: (s) => {
    const l = Math.min(paras.length - 1, Math.floor(s.progress * paras.length));
    if (l !== line) { line = l; if (s.progress > 0.02) game.audio.fx('tick'); }
  } });
}

// ================= LIVELLO 2-1: il case si monta, poi le viste =================
const views = $('.views');
const steps = $$('.views-steps li', views);
const countEl = $('.views-count b', views);
const vs = { p: 0 };
let step = -1;
let caseDone = false;
const setStep = (i) => {
  if (i === step) return;
  step = i;
  views.dataset.step = String(i);
  steps.forEach((li, j) => li.classList.toggle('is-on', j === i));
  countEl.textContent = String(i + 1).padStart(2, '0');
};
setStep(0);
ScrollTrigger.create({ trigger: views, start: 'top top', end: 'bottom bottom', scrub: reducedMotion ? true : 0.6, onUpdate: (self) => { vs.p = self.progress; } });
gsap.to($('.views-bar i', views), { scaleX: 1, ease: 'none', scrollTrigger: { trigger: views, start: 'top top', end: 'bottom bottom', scrub: true } });

const ASM = [0.04, 0.26];   // tratto di scroll del montaggio
const POSES = [
  { rx: 0.3, ry: 0.78, rz: -0.04, rim: 0x23d3ff },   // esploso, di tre quarti (il fronte verso destra)
  { rx: 0, ry: 0, rz: 0, rim: 0xff3df2 },              // fronte
  { rx: 0, ry: Math.PI / 2, rz: 0, rim: 0x23d3ff },    // lato
  { rx: 0, ry: Math.PI, rz: 0, rim: 0x6a00ff },        // retro
  { rx: Math.PI / 2, ry: Math.PI * 2, rz: 0, rim: 0xf5b700 }, // alto
];
const tmpA = new THREE.Color();
const tmpB = new THREE.Color();
function poseAt(p, out) {
  let seg, k;
  if (p < 0.3) { seg = 0; k = smooth(0.16, 0.3, p); }
  else {
    const q = Math.min(3 - 1e-6, ((p - 0.3) / 0.7) * 3 * 1.1);
    seg = 1 + Math.floor(q);
    k = smooth(0.3, 0.85, q - Math.floor(q));
  }
  const a = POSES[Math.min(seg, 4)], b = POSES[Math.min(seg + 1, 4)];
  out.rx = a.rx + (b.rx - a.rx) * k;
  out.ry = a.ry + (b.ry - a.ry) * k;
  out.rz = a.rz + (b.rz - a.rz) * k;
  out.rim = tmpA.set(a.rim).lerp(tmpB.set(b.rim), k);
  out.step = p < 0.3 ? (k > 0.5 ? 1 : 0) : (k > 0.5 ? Math.min(4, seg + 1) : seg);
  out.asm = smooth(ASM[0], ASM[1], p);
  return out;
}

// ================= INVENTARIO 3D: i nove pezzi in un mucchio fisico (stile studio 3D) =================
{
  const sec = $('#inventario');
  const stage = $('.inv-stage', sec);
  const tip = $('.inv-tip', sec);
  const countEl = $('.inv-count b', sec);
  const btns = $$('[data-piece]', sec);
  const info = Object.fromEntries(btns.map((b) => [b.dataset.piece, { name: $('b', b).textContent, spec: $('span', b).textContent, btn: b }]));
  const got = new Set();
  let inv = null;
  const collect = (id) => {
    const p = info[id];
    if (!p) return;
    game.audio.unlock();
    if (got.has(id)) { game.audio.fx('select'); return; }
    got.add(id);
    p.btn.setAttribute('aria-pressed', 'true');
    countEl.textContent = String(got.size);
    game.audio.fx('coin');
    game.addScore(100);
    const r = (inv && tip.classList.contains('is-on') ? tip : p.btn).getBoundingClientRect();
    game.pop(r.left + r.width / 2, r.top, '+100');
    // effetto 000: la voce della legenda riceve una spinta con inerzia
    if (window.InertiaPlugin && !reducedMotion) gsap.fromTo(p.btn, { y: -14 }, { inertia: { y: { velocity: 260, end: 0 } } });
    if (got.size === btns.length) {
      game.addScore(900);
      game.audio.fx('clear');
      game.toast('Inventario completo · +900', 'pink');
    } else game.toast(`${p.name} raccolto · ${got.size}/9`);
  };
  if (webglAvailable()) {
    inv = initInventory({
      stage, canvas: $('.inv-c', sec), tip, mobile: isMobile, reduced: reducedMotion,
      onPick: collect,
      onHover: (id) => {
        btns.forEach((b) => b.classList.toggle('is-hot', b.dataset.piece === id));
        if (id) { $('b', tip).textContent = info[id].name; $('span', tip).textContent = info[id].spec; }
      },
    });
    if (lenis) lenis.on('scroll', (e) => inv.kick(e.velocity));
  }
  btns.forEach((b) => {
    const id = b.dataset.piece;
    b.addEventListener('mouseenter', () => inv && inv.spotlight(id));
    b.addEventListener('mouseleave', () => inv && inv.spotlight(null));
    b.addEventListener('focus', () => inv && inv.spotlight(id));
    b.addEventListener('blur', () => inv && inv.spotlight(null));
    b.addEventListener('click', () => { collect(id); if (inv) inv.celebrate(id); });
  });
}

// ================= SHOP: 043 ventaglio + 039 inclinazione 3D + selezione =================
{
  const shop = $('.shop');
  const items = $$('.item', shop);
  let sel = 0;
  const select = (i, sound = true) => {
    sel = (i + items.length) % items.length;
    items.forEach((it, j) => {
      it.classList.toggle('is-sel', j === sel);
      gsap.to(it, { opacity: j === sel ? 1 : 0.62, scale: j === sel ? 1 : 0.96, duration: 0.4, ease: 'power3.out' });
    });
    if (sound) game.audio.fx('select');
  };
  select(0, false);
  items.forEach((it, i) => it.addEventListener('click', (e) => { if (!e.target.closest('a')) select(i); }));
  $$('[data-pick]', shop).forEach((b) => b.addEventListener('click', () => select(sel + Number(b.dataset.pick))));
  window.addEventListener('keydown', (e) => {
    const r = shop.getBoundingClientRect();
    if (r.top > window.innerHeight * 0.5 || r.bottom < window.innerHeight * 0.5) return;
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') select(sel + (e.code === 'ArrowRight' ? 1 : -1));
    else if (e.code === 'Enter' && !document.activeElement.closest('a, button')) $('.item-buy', items[sel]).click();
  });
  // 043: le carte arrivano ruotando a ventaglio con un rimbalzo elastico
  const narrow = () => window.innerWidth < 900;
  const angle = 7;
  items.forEach((it, i) => gsap.set(it, { rotation: narrow() ? 0 : (i - (items.length - 1) / 2) * angle }));
  if (!reducedMotion) {
    gsap.from(items, {
      rotation: (i) => (narrow() ? (i ? 10 : -10) : 40), y: (i) => (narrow() ? 80 : 0), stagger: 0.12, duration: 1.5, ease: 'elastic.out(1, 0.75)',
      scrollTrigger: { trigger: $('.shop-cards', shop), start: 'top 78%', once: true },
    });
  }
  // 039: la carta segue il puntatore in 3D; su touch fluttua da sola
  items.forEach((it, i) => {
    const tilt = $('.item-tilt', it);
    const img = $('.item-media img', it);
    if (reducedMotion) return;
    if (window.matchMedia('(pointer: fine)').matches) {
      const rx = gsap.quickTo(tilt, 'rotationX', { duration: 1, ease: 'power4' });
      const ry = gsap.quickTo(tilt, 'rotationY', { duration: 1, ease: 'power4' });
      const ix = gsap.quickTo(img, 'x', { duration: 1, ease: 'power4' });
      const iy = gsap.quickTo(img, 'y', { duration: 1, ease: 'power4' });
      it.addEventListener('pointermove', (e) => {
        const r = tilt.getBoundingClientRect();
        const u = (e.clientX - r.left) / r.width - 0.5, v = (e.clientY - r.top) / r.height - 0.5;
        rx(-v * 16); ry(u * 20); ix(u * 26); iy(v * 18);
        gsap.to(img, { scale: 1.08, duration: 0.6, ease: 'power3.out', overwrite: 'auto' });
      });
      it.addEventListener('pointerleave', () => { rx(0); ry(0); ix(0); iy(0); gsap.to(img, { scale: 1, duration: 0.8, ease: 'power3.out', overwrite: 'auto' }); });
      it.addEventListener('pointerenter', () => { if (sel !== i) select(i); });
    } else {
      gsap.to(tilt, { rotationY: i ? -6 : 6, rotationX: 4, duration: 2.6 + i * 0.4, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    }
  });
}

// ================= CONTINUE? 9…0 e GAME OVER (027) =================
{
  const over = $('.over');
  const q = $('.over-q', over);
  const n = $('.over-n b', over);
  const score = $('.over-score', over);
  const letters = $$('.over-go > span', over).flatMap((s) => wrapLetters(s));
  gsap.set(letters, { yPercent: -120 });
  const tl = gsap.timeline({ scrollTrigger: { trigger: over, start: 'top top', end: 'bottom bottom', scrub: reducedMotion ? true : 1 } });
  tl.to({}, { duration: 5.5 })
    .to([q, $('.over-n', over)], { autoAlpha: 0, yPercent: 30, duration: 0.6, ease: 'power2.in' })
    .to(letters, { yPercent: 0, ease: 'power1.inOut', duration: 1, stagger: { each: 0.05, from: 'random' } })
    .to(score, { autoAlpha: 1, duration: 0.6 })
    .to({}, { duration: 0.8 });
  let last = 9, sad = false;
  ScrollTrigger.create({ trigger: over, start: 'top top', end: 'bottom bottom', onUpdate: (s) => {
    const k = s.progress / 0.6;
    const v = Math.max(0, 9 - Math.floor(k * 10));
    if (v !== last) {
      last = v;
      n.textContent = String(v);
      if (!reducedMotion) gsap.fromTo(n, { scale: 1.35 }, { scale: 1, duration: 0.35, ease: 'back.out(3)' });
      game.audio.fx('tick');
    }
    if (s.progress > 0.62 && !sad) { sad = true; game.audio.fx('over'); }
    if (s.progress < 0.5) sad = false;
  } });
}

// ================= SCENA 3D =================
function buildScene() {
  const stage = createStage({ fov: 30, cameraPosition: [0, 0, 30], exposure: 1.05 });
  const { scene, camera, renderer } = stage;
  renderer.localClippingEnabled = true;   // il case è tagliato in due metà da piani di taglio
  const canvas = renderer.domElement;
  const CAM_Z = 30;

  scene.add(new THREE.HemisphereLight(0xf4f6ff, 0x1a2a6a, 1.15));
  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(-8, 12, 16);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xff3df2, 2.6);
  rim.position.set(10, 6, -12);
  scene.add(rim);
  const fill = new THREE.DirectionalLight(0x8fb2ff, 0.9);
  fill.position.set(12, -6, 10);
  scene.add(fill);
  const glow = new THREE.PointLight(0xb46bff, 6, 18, 2);   // luce dello schermo acceso
  scene.add(glow);

  const holder = new THREE.Group();     // segue il segnaposto nel DOM
  const spin = new THREE.Group();       // rotazioni
  holder.add(spin);
  scene.add(holder);
  cons = buildConsole({ mobile: isMobile });
  consReady = cons.ready;
  spin.add(cons.group);
  holder.add(cons.shadow);
  cons.shadow.rotation.x = -Math.PI / 2 + 0.35;
  cons.shadow.position.set(0, -4.6, -1.5);

  // pixel: particelle quadrate nei colori della scheda
  const N = isMobile ? 160 : 460;
  const pos = new Float32Array(N * 3);
  const col = new Float32Array(N * 3);
  const seed = new Float32Array(N);
  const pal = [0xff3df2, 0x23d3ff, 0xf5b700, 0xe8321e, 0x6a00ff, 0xe4e4e4].map((c) => new THREE.Color(c));
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 34;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 18;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 14 - 2;
    const c = pal[i % pal.length];
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    seed[i] = Math.random();
  }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  pg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pm = new THREE.PointsMaterial({ size: 0.16, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: true, toneMapped: false });
  const pixels = new THREE.Points(pg, pm);
  holder.add(pixels);
  const base = pos.slice();

  const wpp = () => (2 * CAM_Z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / window.innerHeight;
  const gadgetEl = $('.mit-gadget');
  const lv1Box = $('.lv1-box');
  const boxEl = $('.views-box');
  const hero = $('.mit-hero');
  const pose = {};
  let mode = '';
  const orbit = new THREE.Euler();
  const camQ = new THREE.Quaternion();
  const camV = new THREE.Vector3();
  const v3 = new THREE.Vector3();
  const spotList = Object.entries(PCB_SPOTS);
  const extra = { spin: 0, press: [0, 0, 0, 0], joy: 0, flash: 0 };

  // reazioni della scheda quando si sbloccano gli oggetti
  onUnlock.push((id) => {
    const el = spotEls[id];
    if (el) gsap.fromTo(el, { scale: 0.4, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.5, ease: 'back.out(2.6)' });
    if (id === 'buttons') extra.press.forEach((_, i) => gsap.fromTo(extra.press, { [i]: 0 }, { [i]: 1, duration: 0.12, yoyo: true, repeat: 1, delay: i * 0.13, ease: 'power2.inOut' }));
    if (id === 'joystick') gsap.fromTo(extra, { joy: 0 }, { joy: 1, duration: 1.1, ease: 'none' });
    if (id === 'display') gsap.fromTo(extra, { flash: 1 }, { flash: 0, duration: 0.9, ease: 'power2.out' });
  });
  window.addEventListener('may32:cheat', () => gsap.to(extra, { spin: extra.spin + Math.PI * 2, duration: 1.4, ease: 'power3.inOut' }));

  const place = (rect, k, width = W) => {
    const f = wpp();
    const cx = rect.left + rect.width / 2 - window.innerWidth / 2;
    const cy = rect.top + rect.height / 2 - window.innerHeight / 2;
    holder.position.set(cx * f, -cy * f, 0);
    const s = (rect.width * f) / width * k;
    holder.scale.setScalar(s);
    return s;
  };
  const inV = (r, vh) => r.top < vh && r.bottom > 0;
  const resetCam = () => { camera.position.set(0, 0, CAM_Z); camera.quaternion.identity(); };

  stage.onFrame((t, dt, ptr) => {
    const vh = window.innerHeight;
    const t2 = molten.clock();
    const hr = hero.getBoundingClientRect();
    const l1 = lv1.getBoundingClientRect();
    const vr = views.getBoundingClientRect();
    const next = hr.bottom > 0 && t2 >= T.gadgetIn[0] ? 'hero' : inV(l1, vh) ? 'l1' : inV(vr, vh) ? 'l2' : '';
    if (next !== mode) {
      mode = next;
      canvas.style.visibility = mode ? 'visible' : 'hidden';
      stage.setActive(!!mode);
      spotsBox.classList.toggle('is-live', mode === 'l1');
      cons.showCase(mode !== 'l1');
      cons.showPcb(mode === 'l1' || mode === 'l2');
    }
    if (!mode) return;
    const still = reducedMotion;

    if (mode === 'hero') {
      // ingresso: la console sale e si gira verso di noi; poi fluttua e segue il puntatore
      const k = still ? 1 : easeOut3(span(t2, T.gadgetIn));
      place(gadgetEl.getBoundingClientRect(), 0.86 + 0.14 * k);
      holder.position.y -= (1 - k) * 1.2 + (still ? 0 : Math.sin(t * 1.3) * 0.12);
      spin.rotation.set(
        -0.42 + (1 - k) * 0.6 + ptr.sy * 0.12,
        0.38 - (1 - k) * 0.9 + ptr.sx * 0.22 + (still ? 0 : Math.sin(t * 0.7) * 0.05) + extra.spin,
        0.07 + (still ? 0 : Math.sin(t * 0.6) * 0.025),
      );
      cons.setAssembly(1);
      cons.shadow.material.opacity = 0.9 * k;
      cons.shadow.visible = true;
      pm.opacity = 0;
      rim.color.set(0xff3df2);
      resetCam();
      if (k < 0.02) holder.scale.setScalar(0.0001);
    } else if (mode === 'l1') {
      // la scheda entra capovolta, si gira e si presenta inclinata sul pavimento synthwave
      const p = lv1St.p;
      const enter = clamp01((vh - l1.top) / vh);
      const e = easeOut3(enter);
      place(lv1Box.getBoundingClientRect(), 0.92 + 0.08 * smooth(0, 0.9, p), PCB_W);
      holder.position.y -= (1 - e) * 3;
      spin.rotation.set(
        -0.62 + (1 - e) * -2.2 + ptr.sy * 0.05 + (still ? 0 : Math.sin(t * 0.8) * 0.02),
        -0.32 + p * 0.64 + ptr.sx * 0.08 + extra.spin,
        0.05 - p * 0.1,
      );
      // pulsanti premuti, joystick che gira, schermo che lampeggia
      cons.pcb.tacts.forEach((c, i) => { c.position.z = 0.08 + 0.42 - extra.press[i] * 0.14; });
      const ja = extra.joy * Math.PI * 2;
      cons.pcb.jCap.rotation.set(Math.PI / 2 + Math.sin(ja) * 0.25 * (extra.joy > 0 && extra.joy < 1 ? 1 : 0), 0, Math.cos(ja) * 0.25 * (extra.joy > 0 && extra.joy < 1 ? 1 : 0));
      cons.pcb.screenMat.color.setScalar(1 + extra.flash * 1.6);
      cons.shadow.visible = false;
      pm.opacity = 0;
      rim.color.set(0xff3df2);
      rim.intensity = 3.2;
      resetCam();
      // etichette agganciate ai punti della scheda
      holder.updateMatrixWorld(true);
      const nextOf = (i) => (UNLOCK[i + 1] ? UNLOCK[i + 1][1] : 1.1);
      spotList.forEach(([id, loc]) => {
        const el = spotEls[id];
        const i = UNLOCK.findIndex((u) => u[0] === id);
        const on = unlocked.has(id) && p >= UNLOCK[i][1] - 0.02 && p < nextOf(i);
        if (!on) { if (el._on) { el._on = false; gsap.to(el, { autoAlpha: 0, scale: 0.6, duration: 0.25, overwrite: 'auto' }); } return; }
        if (!el._on) { el._on = true; gsap.to(el, { autoAlpha: 1, scale: 1, duration: 0.4, ease: 'back.out(2.4)', overwrite: 'auto' }); }
        v3.set(loc[0], loc[1], loc[2]);
        cons.pcb.group.localToWorld(v3);
        v3.project(camera);
        const x = (v3.x * 0.5 + 0.5) * window.innerWidth;
        const y = (-v3.y * 0.5 + 0.5) * vh;
        const ew = el.offsetWidth;
        el.style.left = Math.min(window.innerWidth - ew - 8, Math.max(8, x - ew / 2)).toFixed(1) + 'px';
        el.style.setProperty('--tip', (x - Math.min(window.innerWidth - ew - 8, Math.max(8, x - ew / 2))).toFixed(1) + 'px');
        el.style.top = (y - el.offsetHeight - 30).toFixed(1) + 'px';
      });
    } else {
      poseAt(vs.p, pose);
      setStep(pose.step);
      const r = boxEl.getBoundingClientRect();
      const enter = clamp01((vh - vr.top) / vh);
      const sc = place(r, 1 - 0.12 * (1 - pose.asm));
      holder.position.x += (1 - pose.asm) * 2.4 * sc;   // da esploso la pila si allarga: la si sposta verso destra
      spin.rotation.set(pose.rx + (1 - enter) * 0.8 + ptr.sy * 0.06, pose.ry - (1 - enter) * 1.2 + ptr.sx * 0.1, pose.rz);
      cons.setAssembly(still ? Math.round(pose.asm) : pose.asm);
      cons.showPcb(pose.asm < 0.999);
      if (pose.asm >= 0.999 && !caseDone) {
        caseDone = true;
        game.toast('Case equipaggiato! +1000', 'pink');
        game.audio.fx('clear');
        game.addScore(1000);
      }
      cons.shadow.visible = false;
      rim.color.copy(pose.rim);
      rim.intensity = 2.4;
      // la camera orbita attorno alla console: la console resta nel suo riquadro
      orbit.set(-Math.sin(vs.p * Math.PI) * 0.06, (vs.p - 0.5) * 0.24, 0);
      camQ.setFromEuler(orbit);
      camV.set(-holder.position.x, -holder.position.y, CAM_Z).applyQuaternion(camQ);
      camera.position.copy(holder.position).add(camV);
      camera.quaternion.copy(camQ);
      pm.opacity = Math.min(1, enter * 1.2) * (0.5 + 0.5 * (1 - pose.asm));
      pm.size = (isMobile ? 3.5 : 5) * wpp();
      const arr = pg.attributes.position.array;
      for (let i = 0; i < N; i++) {
        const sd = seed[i];
        arr[i * 3] = base[i * 3] + Math.sin(t * (0.2 + sd * 0.4) + sd * 10) * 0.6;
        arr[i * 3 + 1] = ((base[i * 3 + 1] + t * (0.25 + sd * 0.5) + 9) % 18) - 9;
      }
      pg.attributes.position.needsUpdate = true;
    }
    holder.updateMatrixWorld(true);
    cons.updateClip();
    glow.position.set(holder.position.x, holder.position.y, 6);
    glow.intensity = mode === 'hero' ? 5 : mode === 'l1' ? 4 : 3 + 5 * (1 - (pose.asm ?? 1));
  });

  cons.ready.then(() => ScrollTrigger.refresh());
}

if (webglAvailable()) buildScene(); else { noWebGLFallback(); }

// ================= progresso del boot (caricamento reale) =================
if (boot) {
  const tasks = [
    [document.fonts ? document.fonts.ready : Promise.resolve(), 2],
    [consReady, 3],
    [Promise.race([reelReady, new Promise((r) => setTimeout(r, 7000))]), 3],
    [new Promise((r) => (document.readyState === 'complete' ? r() : window.addEventListener('load', r, { once: true }))), 2],
  ];
  const total = tasks.reduce((a, [, w]) => a + w, 0);
  let done = 0;
  tasks.forEach(([p, w]) => Promise.resolve(p).catch(() => {}).finally(() => { done += w; boot.setProgress(done / total); }));
  setTimeout(() => boot.setProgress(1), 12000);   // mai bloccati sul caricamento
}

window.addEventListener('load', () => ScrollTrigger.refresh());
