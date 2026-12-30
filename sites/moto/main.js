// Moto: showreel di animazioni di 2Buttons. Qui si collegano scene, testi e comandi; le scene sono in scenes.js.
import { THREE, gsap, ScrollTrigger, smoothScroll, webglAvailable, noWebGLFallback, customCursor, isMobile, reducedMotion } from './_shared/engine/core.js';
import { Director, loadCardTextures, textSDF, remap } from './_shared/engine/motion/index.js';
import { C, heroScene, towerScene, wordScene, trailScene, reelScene, ribbonScene, buttonScene, gridScene, deckScene } from './scenes.js';
import { Pills } from './pills.js';

const $ = (s, r = document) => r.querySelector(s);
const TALL = ['rockburger', 'chroma', 'conmollicaosenza', 'puok', 'fold', 'mandofirenze', 'playform', 'skassapanza', 'modular', 'allanticovinaio', 'ciciolio', 'smashamoroma', 'cicciaebriciole', 'tortorachiaia', 'porcobrado', 'artigian', 'smashtag'];
const WIDE = ['gravity', 'anyma', 'wildhop', 'maradona', 'esposito', 'immersive', 'kinetic'];
// stesso ordine del video media/reel.mp4 (36 fotogrammi per lavoro)
const REEL = [
  ['rockburger', 'Rock Burger', 'https://rockburger-3d-concept.netlify.app'],
  ['gravity', 'Gravity', 'https://gravity-zero-g-showroom.netlify.app/'],
  ['allanticovinaio', 'All’Antico Vinaio', 'https://allanticovinaio-3d-concept.netlify.app'],
  ['maradona', 'Stadio Maradona', 'https://stadio-maradona-3d-concept.netlify.app/'],
  ['conmollicaosenza', 'Con Mollica o Senza', 'https://conmollicaosenza-3d-concept.netlify.app'],
  ['skassapanza', 'Skassapanza', 'https://skassapanza-3d-concept.netlify.app'],
  ['puok', 'PUOK', 'https://puok-landing-202606.netlify.app'],
  ['ciciolio', 'Ciciolio', 'https://ciciolio-3d-concept.netlify.app'],
  ['tortorachiaia', 'Tortora Chiaia', 'https://tortorachiaia-3d-concept.netlify.app'],
  ['immersive', 'Immersive Concepts', 'https://immersive-10-concepts.netlify.app/'],
];
const FONT = '800 expanded {s}px "Mona Sans"';
const root = document.documentElement;

/* ---------- interfaccia che serve anche senza WebGL ---------- */
document.querySelectorAll('[data-letters]').forEach((el) => {
  const t = el.textContent; el.setAttribute('aria-label', t); el.textContent = '';
  [...t].forEach((ch, i) => { const s = document.createElement('span'); s.className = 'l'; s.style.setProperty('--i', i); s.textContent = ch; s.setAttribute('aria-hidden', 'true'); el.append(s); });
});
const strip = $('.reel__strip'), rName = $('.reel__name'), rLink = $('.reel__link');
const thumbs = REEL.map(([id, name], i) => {
  const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', i === 0); b.setAttribute('aria-label', name);
  const im = new Image(); im.src = `media/reel/${id}.webp`; im.alt = ''; im.decoding = 'async'; b.append(im); strip.append(b); return b;
});
const setItem = (i) => {
  thumbs.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  rName.textContent = REEL[i][1]; rLink.href = REEL[i][2]; rLink.setAttribute('aria-label', `Apri il sito ${REEL[i][1]}`);
};
setItem(0);

const clean = (s) => s.toUpperCase().replace(/[^\p{L}\p{N} .!?&+’'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14);
const load = $('.load');
const progress = (k) => load && load.style.setProperty('--k', k);

async function run() {
  const lenis = smoothScroll();
  await Promise.all([document.fonts.load('800 40px "Mona Sans"', 'MOTOabc3'), document.fonts.load('40px "League Gothic"', 'LAVORI')]).catch(() => {});
  progress(0.15);
  const small = isMobile;
  const textures = await loadCardTextures([...TALL, ...WIDE].map((n) => ({ src: `media/works/${n}.webp` })), { width: small ? 320 : 512, height: small ? 400 : 640, onProgress: (k) => progress(0.15 + k * 0.6) });
  const tall = TALL.map((_, i) => i), wide = WIDE.map((_, i) => TALL.length + i);

  const params = new URLSearchParams(location.search);
  const input = $('#w');
  const word0 = clean(params.get('parola') || '') || 'IN MOTO';
  input.value = word0;
  const makeWord = (w) => textSDF(`${w} `, { font: FONT, size: small ? 112 : 144, fill: 0.7, gap: 0.3, radius: small ? 14 : 18 });
  let sdf = makeWord(word0);

  const video = document.createElement('video');
  Object.assign(video, { muted: true, playsInline: true, preload: 'none', src: small ? 'media/reel-mobile.mp4' : 'media/reel.mp4' });
  video.setAttribute('playsinline', '');
  const tl = new THREE.TextureLoader();
  const posters = REEL.map(([id]) => { const t = tl.load(`media/reel/${id}.webp`); t.colorSpace = THREE.SRGBColorSpace; return t; });

  const base = { textures, tall, wide, sdf };
  const scenes = {};
  Object.assign(scenes, {
    hero: heroScene(base), tower: towerScene(base), word: wordScene(base), trail: trailScene(base),
    reel: reelScene({ video, thumbs: posters, count: REEL.length, frames: 36, ratio: small ? 1 : 16 / 9 }), ribbons: ribbonScene(), grid: gridScene(), deck: deckScene(base),
  });
  // la scena dei bottoni vuole il renderer per l'ambiente di riflessione: si crea subito dopo il regista
  const placeholder = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera() };
  scenes.button = placeholder;
  const dir = new Director({ canvas: $('#gl'), scenes });
  scenes.button = buttonScene({ renderer: dir.renderer });
  dir.sections.forEach((s) => { if (s.scene === placeholder) s.scene = scenes.button; });
  dir.resize();
  progress(0.9);

  /* ---------- parola del visitatore ---------- */
  let deb;
  const apply = (w) => {
    const old = sdf; sdf = makeWord(w);
    scenes.word.setText(sdf); scenes.tower.setText(sdf);
    old.texture.dispose();
    const u = new URL(location.href); if (w === 'IN MOTO') u.searchParams.delete('parola'); else u.searchParams.set('parola', w);
    history.replaceState(null, '', u);
  };
  input.addEventListener('input', () => { clearTimeout(deb); deb = setTimeout(() => apply(clean(input.value) || 'IN MOTO'), 120); });
  $('.word').addEventListener('submit', (e) => { e.preventDefault(); input.blur(); });
  const go = (id, p, o = {}) => {
    const s = dir.sections.find((x) => x.id === id);
    const y = s.top + (s.height - innerHeight) * p;
    if (lenis && !o.jump) lenis.scrollTo(y, { duration: o.d || 1.4 }); else { lenis && lenis.scrollTo(y, { immediate: true, force: true }); window.scrollTo(0, y); }
  };
  const shapes = [...document.querySelectorAll('.word__shapes button')];
  shapes.forEach((b) => b.addEventListener('click', () => go('parola', +b.dataset.at)));
  thumbs.forEach((b, i) => b.addEventListener('click', () => go('galleria', (i + 0.45) / REEL.length)));
  scenes.reel.onItem = setItem;

  /* ---------- trascinamento della parola e pressione del bottone ---------- */
  const dragL = $('[data-drag]'); let lx = null;
  dragL.addEventListener('pointerdown', (e) => { if (e.target.closest('.word')) return; lx = e.clientX; dragL.classList.add('is-drag'); });
  window.addEventListener('pointermove', (e) => { if (lx === null) return; scenes.word.drag(e.clientX - lx); lx = e.clientX; }, { passive: true });
  const pressL = $('[data-press]');
  const ndc = (e) => [(e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2];
  pressL.addEventListener('pointerdown', (e) => scenes.button.down(...ndc(e)));
  pressL.addEventListener('pointermove', (e) => { pressL.style.cursor = scenes.button.hit(...ndc(e)) >= 0 ? 'pointer' : 'auto'; });
  ['pointerup', 'pointercancel', 'blur'].forEach((n) => window.addEventListener(n, () => { lx = null; dragL.classList.remove('is-drag'); setTimeout(() => scenes.button.up(), 90); }));

  /* ---------- pillole e riga battuta a macchina ---------- */
  const pills = new Pills($('.pills__box'), { onPop: () => scenes.grid.kick() });
  const typeEl = $('.js-type'), PHRASE = 'E ogni volta\nne aggiungiamo una.';

  const caps = [...document.querySelectorAll('.caps .cap')];
  const INK = { hero: 'light', torre: 'plate', parola: 'plate', lavori: 'plate', galleria: 'plate', nastri: 'plate', orbita: 'plate', pillole: 'dark', card: 'plate', fine: 'light' };
  dir.onSection = (s) => {
    root.dataset.section = s.id;
    const i = dir.sections.indexOf(s);
    if (i >= dir.sections.findIndex((x) => x.id === 'parola')) scenes.reel.load();
  };
  gsap.ticker.add(() => {
    const s = dir.sections[dir.current]; if (!s) return;
    let ink = INK[s.id];
    if (s.id === 'parola') { const k = scenes.word.shape; if (shapes[k].getAttribute('aria-pressed') !== 'true') shapes.forEach((b, j) => b.setAttribute('aria-pressed', j === k)); }
    if (s.id === 'card') { const st = scenes.deck.stage; caps.forEach((c, j) => c.classList.toggle('is-in', j === st)); }
    if (root.dataset.ink !== ink) root.dataset.ink = ink;
    const g = dir.sections.find((x) => x.id === 'pillole');
    const on = s === g;
    if (on || pills.active) {
      pills.update(on ? remap(g.p, 0.14, 0.92) : 0, dir.ctx);
      const n = reducedMotion ? PHRASE.length : Math.round(remap(g.p, 0, 0.2) * PHRASE.length);
      const txt = PHRASE.slice(0, n) + (Math.floor(dir.ctx.t * 2.4) % 2 || n < PHRASE.length ? '|' : '\u2009');
      if (typeEl.textContent !== txt) typeEl.textContent = txt;
    }
  });

  customCursor();
  window.addEventListener('pointermove', () => root.classList.add('has-pointer'), { once: true, passive: true });
  dir.warm();
  ScrollTrigger.refresh();
  progress(1);
  dir.start();
  // iOS decodifica i fotogrammi di un video fermo solo dopo un primo play dentro un gesto
  window.addEventListener('pointerdown', () => { scenes.reel.load(); const p = video.play(); p && p.then(() => video.pause()).catch(() => {}); }, { once: true });
  await new Promise((r) => setTimeout(r, reducedMotion ? 50 : 520));
  root.classList.add('is-ready');
  gsap.to(load, { autoAlpha: 0, duration: 0.45, ease: 'power2.out', onComplete: () => load.remove() });
  scenes.hero.ready = true; scenes.hero.begin(dir.ctx.t);
  window.__moto = { dir, scenes, go: (id, p) => go(id, p, { jump: true }), pills };
}

if (webglAvailable()) run().catch((e) => { console.error(e); noWebGLFallback(); load && load.remove(); });
else { noWebGLFallback(); load.remove(); $('.js-type').textContent = 'E ogni volta\nne aggiungiamo una.'; }
