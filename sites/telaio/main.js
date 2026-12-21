// TELAIO — regia della pagina. Il film (Blender Cycles, un'unica ripresa da 36 s) viene scaricato tutto in memoria
// mentre il contatore del caricamento sale; poi il contatore diventa il timecode e la linea diventa la barra.
// Lo scroll guida il tempo del film (video all-intra: ogni fotogramma è una chiave), i capitoli si accendono a tempo.
import { gsap, ScrollTrigger, smoothScroll, reducedMotion, finePointer, clamp } from './_shared/engine/flat/index.js';

const $ = (s, r = document) => r.querySelector(s);
const DUR = 36;
// finestre dei capitoli sul film (frazione 0..1) e loro nome nella scala
const CAPI = [
  [0.0, 0.1, 'Luce'], [0.12, 0.24, 'Corona'], [0.27, 0.37, 'Cassa'], [0.41, 0.52, 'Telaio'],
  [0.56, 0.7, 'Tourbillon'], [0.75, 0.84, 'Profilo'], [0.92, 1.01, 'T1'],
];
const portrait = () => innerWidth / innerHeight < 0.8;
const src = () => (portrait() ? 'media/telaio-v.mp4' : 'media/telaio.mp4');

let lenis = null;
const v = $('#filmV');
const caps = [...document.querySelectorAll('.cap')];
const st = { target: 0, cur: 0, raf: 0, dur: DUR, k: -1 };

/** scarica il film come blob con avanzamento reale (fallback: streaming dopo 15 s o se fetch fallisce) */
function loadFilm(onProg) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (url) => { if (done) return; done = true; v.src = url; resolve(); };
    const timer = setTimeout(() => { v.preload = 'auto'; finish(src()); }, 15000);
    fetch(src()).then(async (r) => {
      if (!r.ok || !r.body) throw new Error(r.status);
      const tot = +r.headers.get('content-length') || 0;
      const reader = r.body.getReader();
      const parts = [];
      let got = 0;
      for (;;) {
        const { done: end, value } = await reader.read();
        if (end) break;
        parts.push(value); got += value.length;
        if (tot) onProg(got / tot);
      }
      clearTimeout(timer);
      finish(URL.createObjectURL(new Blob(parts, { type: 'video/mp4' })));
    }).catch(() => { clearTimeout(timer); v.preload = 'auto'; finish(src()); });
  });
}

/* ───────────────────────── scrub ───────────────────────── */
function kick() { if (!st.raf) st.raf = requestAnimationFrame(step); }
function step() {
  st.raf = 0;
  st.cur += (st.target - st.cur) * 0.18;
  if (Math.abs(st.target - st.cur) < 0.0003) st.cur = st.target;
  let off = 0;
  if (v.readyState >= 1) {
    const t = st.cur * (st.dur - 0.04);
    off = Math.abs(v.currentTime - t);
    if (off > 0.012 && !v.seeking) v.currentTime = t;
  }
  if (st.cur !== st.target || off > 0.012) kick();
}

function setProgress(p) {
  st.target = p;
  kick();
  $('#bar').style.transform = `scaleX(${p.toFixed(4)})`;
  const t = p * DUR;
  $('#tc').textContent = `${String(Math.floor(t / 60)).padStart(2, '0')}:${(t % 60).toFixed(1).padStart(4, '0')}`;
  let k = -1;
  CAPI.forEach(([a, b], i) => { if (p >= a && p < b) k = i; });
  caps.forEach((c, i) => c.classList.toggle('is-on', i === k));
  const near = CAPI.reduce((best, [a, b], i) => (p >= a - 0.02 ? i : best), 0);
  if (near !== st.k) {
    st.k = near;
    document.querySelectorAll('#scala button').forEach((b, i) => b.setAttribute('aria-current', i === near ? 'true' : 'false'));
  }
}

function filmY(p) {
  const s = $('.film');
  const top = s.getBoundingClientRect().top + scrollY;
  return top + (s.offsetHeight - innerHeight) * p;
}

function buildScala() {
  $('#scala').innerHTML = CAPI.map(([a, b, n], i) => `<li><button type="button" data-k="${i}" aria-label="Vai al capitolo ${n}">${n}<i></i></button></li>`).join('');
  $('#scala').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const [a, z] = CAPI[+b.dataset.k];
    const y = filmY(Math.min((a + z) / 2, 1));
    if (lenis) lenis.scrollTo(y, { duration: 1.6 }); else scrollTo({ top: y, behavior: 'smooth' });
  });
}

/* il titolo della scheda: due parole su piani diversi che scorrono a velocità diverse */
function setupScheda() {
  document.querySelectorAll('.scheda [data-depth]').forEach((el) => {
    const d = +el.dataset.depth;
    gsap.fromTo(el, { xPercent: 18 * d }, { xPercent: -6 * d, ease: 'none', scrollTrigger: { trigger: '.scheda', start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  gsap.from('.spec > div', { y: 30, autoAlpha: 0, duration: 0.8, stagger: 0.06, ease: 'power3.out', scrollTrigger: { trigger: '.spec', start: 'top 80%' } });
}

/* il puntatore sposta appena i capitoli: piano davanti al film */
function setupPointer() {
  if (!finePointer || reducedMotion) return;
  const pt = { x: 0, y: 0 };
  addEventListener('pointermove', (e) => { pt.x = e.clientX / innerWidth - 0.5; pt.y = e.clientY / innerHeight - 0.5; }, { passive: true });
  const qx = caps.map((c) => gsap.quickTo(c, 'x', { duration: 0.9, ease: 'power3.out' }));
  const qy = caps.map((c) => gsap.quickTo(c, 'y', { duration: 0.9, ease: 'power3.out' }));
  gsap.ticker.add(() => { caps.forEach((c, i) => { qx[i](pt.x * -18); qy[i](pt.y * -12); }); });
}

/* ───────────────────────── avvio ───────────────────────── */
async function start() {
  buildScala();
  const ldN = $('#ldN'), ldL = $('#ldL');
  const prog = (q) => { ldN.textContent = String(Math.round(q * 100)).padStart(3, '0'); ldL.style.transform = `scaleX(${q})`; };
  if (reducedMotion) {
    // movimento ridotto: niente scrub, il film si guarda con i comandi
    v.src = src(); v.preload = 'metadata'; v.controls = true; v.removeAttribute('aria-hidden');
    await (document.fonts ? document.fonts.ready : Promise.resolve());
    $('#loader').remove();
    document.body.classList.add('is-ready');
    caps[0].classList.add('is-on');
    return;
  }
  await Promise.all([document.fonts ? document.fonts.ready : Promise.resolve(), loadFilm(prog)]);
  prog(1);
  await new Promise((r) => { if (v.readyState >= 1) r(); else v.addEventListener('loadedmetadata', r, { once: true }); setTimeout(r, 4000); });
  st.dur = v.duration || DUR;
  lenis = smoothScroll();
  setProgress(0);

  // il loader diventa l'interfaccia: il contatore vola al timecode, la linea diventa la barra del film
  const ld = $('#loader');
  const a = ldN.getBoundingClientRect(), b = $('#tc').getBoundingClientRect();
  const tl = gsap.timeline({ onComplete: () => { ld.remove(); document.body.classList.add('is-ready'); } });
  tl.to('.loader__k, .loader__m', { autoAlpha: 0, duration: 0.3 })
    .to(ldN, { x: b.right - a.right, y: b.top - a.top, scale: b.height / a.height * 1.1, transformOrigin: '100% 0%', duration: 0.9, ease: 'power3.inOut' }, 0.1)
    .to('.loader__line', { bottom: getComputedStyle($('.hud')).bottom, duration: 0.9, ease: 'power3.inOut' }, 0.1)
    .to(ldL, { scaleX: 0, duration: 0.6, ease: 'power2.inOut' }, 0.5)
    .to(ld, { backgroundColor: 'rgba(12,13,15,0)', duration: 0.6 }, 0.4)
    .to(ldN, { autoAlpha: 0, duration: 0.2 }, 0.95);
  gsap.from('.cap--intro > *', { y: 30, autoAlpha: 0, duration: 0.9, stagger: 0.1, delay: 0.7, ease: 'power3.out' });

  const trig = ScrollTrigger.create({ trigger: '.film', start: 'top top', end: 'bottom bottom', onUpdate: (s) => setProgress(s.progress) });
  // oltre la fine del film HUD e scala si spengono (controllo sulla posizione: un salto di scroll non perde lo stato)
  const fuori = () => document.body.classList.toggle('is-fuori', scrollY > trig.end + 4);
  addEventListener('scroll', fuori, { passive: true });
  ScrollTrigger.addEventListener('refresh', fuori);
  setupScheda();
  setupPointer();
  // al cambio di orientamento (verticale ⇄ orizzontale) si ricarica il film giusto
  let was = portrait();
  addEventListener('resize', () => {
    if (portrait() === was) return;
    was = portrait();
    loadFilm(() => {}).then(() => { v.addEventListener('loadedmetadata', () => { st.dur = v.duration || DUR; kick(); }, { once: true }); });
  });
  requestAnimationFrame(() => ScrollTrigger.refresh());
}
start();
