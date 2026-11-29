// Artigian — homepage: otto scene guidate dallo scroll.
import { gsap, ScrollTrigger, reduced, isMobile, lowPower, root, splitLines, lenis } from './common.js';
import { createLoader, slowNetwork } from './loader.js';

const boot = createLoader();

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const seg = (p, a, b) => clamp01((p - a) / (b - a)); // progresso locale in [a, b]

/* ------------------------------------------------ video a scrub (un solo seek per frame, mai durante un seek) */
function scrubbable(video, section) {
  if (!video) return null;
  const st = { target: 0, ready: false, active: false };
  const load = () => {
    if (video.src) return;
    video.src = root + (isMobile && video.dataset.srcMobile ? video.dataset.srcMobile : video.dataset.src);
    video.preload = 'auto';
    video.load();
  };
  video.addEventListener('loadeddata', () => { st.ready = true; video.classList.add('is-ready'); });
  video.addEventListener('error', () => video.remove());
  ScrollTrigger.create({ trigger: section, start: 'top bottom+=120%', once: true, onEnter: load });
  ScrollTrigger.create({ trigger: section, start: 'top bottom', end: 'bottom top', onToggle: (s) => { st.active = s.isActive; } });
  gsap.ticker.add(() => {
    if (!st.ready || !st.active || video.seeking || !video.duration) return;
    const t = st.target * (video.duration - 0.05);
    if (Math.abs(video.currentTime - t) > 1 / 30) video.currentTime = t;
  });
  return st;
}

/* ================================================ 01 HERO — frame sequence */
const KEYS = [[0, 0], [0.45, 0.52], [0.78, 0.72], [1, 1]];
function timeAt(p) {
  for (let i = 1; i < KEYS.length; i++) {
    const [p0, t0] = KEYS[i - 1], [p1, t1] = KEYS[i];
    if (p <= p1) return t0 + (t1 - t0) * ((p - p0) / (p1 - p0));
  }
  return 1;
}
function hero() {
  const sec = $('[data-hero]');
  if (!sec) return;
  const canvas = $('[data-seq-canvas]', sec);
  const ctx = canvas.getContext('2d');
  const count = Number(isMobile ? sec.dataset.seqM : sec.dataset.seqD) || 0;
  const ext = sec.dataset.seqExt || 'webp';
  const dir = `${root}media/seq/hero/${isMobile ? 'm' : 'd'}/`;
  const frames = new Array(count);
  let current = -1; let want = 0;

  const size = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 2 : 1.5);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    current = -1;
  };
  const draw = (i) => {
    // usa il fotogramma caricato più vicino
    let k = i; let d = 0;
    while (!frames[k]?.complete && d < count) { d++; k = frames[i - d]?.complete ? i - d : i + d; }
    const img = frames[k];
    if (!img || !img.naturalWidth || k === current) return;
    current = k;
    const cw = canvas.width, ch = canvas.height, r = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
    const w = img.naturalWidth * r, h = img.naturalHeight * r;
    ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
  };
  if (count && !reduced) {
    size();
    window.addEventListener('resize', () => { size(); draw(want); });
    const pad = (n) => String(n + 1).padStart(4, '0');
    const loadFrame = (i) => new Promise((res) => {
      const im = new Image(); im.decoding = 'async'; im.onload = im.onerror = () => res(); im.src = `${dir}${pad(i)}.${ext}`; frames[i] = im;
    });
    // primo fotogramma e uno ogni 8 durante il loader (lo scrub è fluido da subito), poi il resto
    boot.track(loadFrame(0).then(() => { sec.classList.add('has-seq'); draw(0); }));
    const first = [];
    for (let i = 8; i < count; i += 8) first.push(i);
    const rest = [];
    for (let i = 1; i < count; i++) if (i % 8) rest.push(i);
    // il loader aspetta solo un fotogramma ogni 16 (nessuno con rete lenta o risparmio dati): gli altri arrivano dopo
    first.forEach((i) => { const pr = loadFrame(i); if (!slowNetwork && i % 16 === 0) boot.track(pr); });
    let next = 0;
    const worker = async () => { while (next < rest.length) { const i = rest[next++]; await loadFrame(i); if (Math.abs(i - want) < 10) draw(want); } };
    boot.done.then(() => { for (let w = 0; w < (isMobile ? 4 : 6); w++) worker(); });
  }
  const posterImg = $('.hero__poster', sec);
  if (posterImg?.decode) boot.track(posterImg.decode().catch(() => {}));
  boot.start();

  const title = $$('.hero__line > span', sec);
  const note = $('[data-hero-note]', sec);
  const end = $('[data-hero-end]', sec);
  const bar = $('[data-hero-progress]', sec);
  const fade = ['[data-hero-eyebrow]', '[data-hero-sub]', '[data-hero-cta]', '[data-scroll-cue]'].map((s) => $(s, sec));

  // Ingresso (dopo il loader) e uscita (con lo scroll) usano proprietà diverse, così non si sovrascrivono:
  // ingresso = transform/opacity dei singoli elementi (GSAP); uscita = `translate` CSS delle parole e
  // opacità del contenitore del testo.
  const copy = $('[data-hero-copy]', sec);
  if (!reduced) {
    const rest = fade.slice(0, 3).filter(Boolean);
    gsap.set(title, { yPercent: 110 });
    gsap.set(rest, { opacity: 0, y: 24 });
    boot.done.then(() => {
      const scrolled = window.scrollY > window.innerHeight * 0.1;
      gsap.to(title, { yPercent: 0, duration: scrolled ? 0 : 1.4, ease: 'expo.out', stagger: scrolled ? 0 : 0.08 });
      gsap.to(rest, { opacity: 1, y: 0, duration: scrolled ? 0 : 1, ease: 'power3.out', stagger: 0.1, delay: scrolled ? 0 : 0.5, clearProps: 'transform' });
    });
  }
  if (reduced) return;
  // fallback senza frame sequence: le immagini chiave in sequenza
  const poster = $('.hero__poster', sec);
  const cue = $('[data-scroll-cue]', sec);

  ScrollTrigger.create({
    trigger: sec, start: 'top top', end: 'bottom bottom', scrub: true,
    onUpdate: (s) => {
      const p = s.progress;
      // scroll → tempo non lineare: più spazio al volo veloce tra le due metà (8-10 s del video)
      if (count) { want = Math.round(timeAt(p) * (count - 1)); draw(want); }
      bar.style.transform = `scaleX(${p})`;
      const out = seg(p, 0.03, 0.16);
      title.forEach((el) => { el.style.translate = `0 ${-out * 115}%`; });
      copy.style.opacity = String(1 - seg(p, 0.05, 0.15));
      copy.style.visibility = p > 0.16 ? 'hidden' : 'visible';
      if (cue) cue.style.opacity = String(1 - seg(p, 0.02, 0.1));
      const n = seg(p, 0.22, 0.28) * (1 - seg(p, 0.44, 0.49));
      note.style.opacity = n; note.style.visibility = n > 0.01 ? 'visible' : 'hidden';
      note.style.transform = isMobile ? `translateY(${(1 - n) * 20}px)` : `translateY(calc(-50% + ${(1 - n) * 20}px))`;
      const e = seg(p, 0.86, 0.93);
      end.style.opacity = e; end.style.visibility = e > 0.01 ? 'visible' : 'hidden';
      end.style.transform = `translateY(${(1 - e) * 40}px)`;
      if (!count && poster) poster.style.transform = `scale(${1 + p * 0.25})`;
    },
  });
}

/* ------------------------------------------------ briciole di panatura (canvas 2D leggero) */
function crumbs() {
  const c = $('[data-crumbs]');
  if (!c || reduced) return;
  const ctx = c.getContext('2d');
  const N = lowPower ? 26 : isMobile ? 40 : 90;
  let W = 0, H = 0, dpr = 1, vel = 0, on = true;
  const P = Array.from({ length: N }, () => ({ x: Math.random(), y: Math.random(), z: 0.3 + Math.random() * 0.9, r: Math.random() * Math.PI, s: 1 + Math.random() * 3, k: Math.random() }));
  const resize = () => { dpr = Math.min(window.devicePixelRatio || 1, 1.5); W = c.width = c.clientWidth * dpr; H = c.height = c.clientHeight * dpr; };
  resize(); window.addEventListener('resize', resize);
  if (lenis) lenis.on('scroll', (e) => { vel = e.velocity || 0; });
  ScrollTrigger.create({ trigger: '[data-hero]', start: 'top top', end: 'bottom top', onToggle: (s) => { on = s.isActive; } });
  gsap.ticker.add((t) => {
    if (!on) return;
    ctx.clearRect(0, 0, W, H);
    for (const p of P) {
      p.y -= (0.00025 + vel * 0.00006) * p.z;
      p.x += Math.sin(t * 0.4 + p.k * 6) * 0.00015 * p.z;
      p.r += 0.004 * p.z;
      if (p.y < -0.05) { p.y = 1.05; p.x = Math.random(); }
      if (p.y > 1.05) p.y = -0.05;
      const sz = p.s * p.z * dpr * 1.4;
      ctx.save();
      ctx.translate(p.x * W, p.y * H);
      ctx.rotate(p.r);
      ctx.globalAlpha = 0.35 + p.z * 0.5;
      ctx.fillStyle = p.k > 0.5 ? '#e2a04a' : '#c27a2c';
      ctx.beginPath();
      ctx.moveTo(-sz, -sz * 0.6); ctx.lineTo(sz * 0.8, -sz); ctx.lineTo(sz, sz * 0.5); ctx.lineTo(-sz * 0.4, sz);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  });
}

/* ================================================ 02 THE CRUNCH */
function crunch() {
  const sec = $('[data-crunch]');
  if (!sec || reduced) return;
  const frame = $('[data-crunch-frame]', sec);
  const video = $('video', sec);
  const st = scrubbable(video, sec);
  const title = $('[data-crack]', sec);
  // lettere: si compongono dalle briciole mentre la sezione entra, restano ferme, si "spezzano" all'uscita
  $$('span', title).forEach((w) => { w.innerHTML = [...w.textContent].map((ch) => `<span class="ch">${ch}</span>`).join(''); });
  const chars = $$('.ch', title);
  const k0 = isMobile ? 0.45 : 1;
  const seed = chars.map(() => ({ x: (Math.random() - 0.5) * 260 * k0, y: (120 + Math.random() * 220) * k0, r: (Math.random() - 0.5) * 70 }));
  const chips = $$('.chip', sec);
  const quote = $('[data-crunch-quote]', sec);
  const eyebrow = $('.crunch__copy .eyebrow', sec);
  const inset = isMobile ? [22, 12, 30, 12] : [18, 30, 18, 30];
  // un solo trigger da quando la sezione entra (top bottom) alla fine: f = quota di ingresso.
  // Così il titolo non appare, sparisce e riappare: si compone durante l'ingresso e resta.
  const render = (P) => {
    const f = Math.min(0.45, window.innerHeight / (sec.offsetHeight || 1));
    const enter = seg(P, f * 0.25, f); // 0 → 1 mentre la sezione sale fino in cima
    const p = seg(P, f, 1); // progresso a sezione bloccata
    if (st) st.target = seg(p, 0.02, 0.96);
    const o = 1 - seg(p, 0.02, 0.42);
    frame.style.clipPath = `inset(${inset[0] * o}% ${inset[1] * o}% ${inset[2] * o}% ${inset[3] * o}% round ${8 * o}px)`;
    const a = 1 - enter; // briciole → titolo
    const b = seg(p, 0.86, 1); // rottura
    chars.forEach((c, i) => {
      const k = seed[i];
      const crackY = (i % 2 ? -1 : 1) * b * 60;
      c.style.transform = `translate(${k.x * a}px, ${k.y * a + crackY}px) rotate(${k.r * a + b * (i % 2 ? -8 : 8)}deg)`;
      c.style.opacity = String(Math.max(0, 1 - a * 0.9 - b * 0.7));
    });
    if (eyebrow) eyebrow.style.opacity = String(enter * (1 - b));
    chips.forEach((c) => {
      const d = Number(c.dataset.depth) || 1;
      c.style.transform = `translate3d(0, ${(1 - enter) * 120 - p * 220 * d}px, 0)`;
      c.style.opacity = String(enter * (1 - seg(p, 0.78, 0.92)));
    });
    quote.style.opacity = String(seg(p, 0.32, 0.46) * (1 - seg(p, 0.86, 0.98)));
    quote.style.transform = `translateY(${(1 - seg(p, 0.32, 0.46)) * 30}px)`;
  };
  const trig = ScrollTrigger.create({ trigger: sec, start: 'top bottom', end: 'bottom bottom', onUpdate: (s) => render(s.progress), onRefresh: (s) => render(s.progress) });
  render(trig.progress);
}

/* ================================================ fascia marquee: i nomi dei 57 prodotti (effetto 024 della libreria docs/gsap)
   due righe in direzioni opposte; la velocità e il verso seguono lo scroll, ferme fuori schermo */
function marquee() {
  const sec = $('[data-marquee]');
  if (!sec) return;
  const rows = $$('[data-marquee-row]', sec).map((row) => {
    const track = $('.marquee__track', row);
    const dir = Number(row.dataset.marqueeRow);
    const tween = gsap.fromTo(track, { xPercent: dir > 0 ? 0 : -50 }, { xPercent: dir > 0 ? -50 : 0, ease: 'none', duration: isMobile ? 38 : 60, repeat: -1 });
    return { row, tween };
  });
  if (reduced) { rows.forEach((r) => r.tween.pause()); return; }
  let boost = 1;
  ScrollTrigger.create({
    trigger: sec, start: 'top bottom', end: 'bottom top',
    onToggle: (s) => rows.forEach((r) => (s.isActive ? r.tween.resume() : r.tween.pause())),
    onUpdate: (s) => {
      const v = s.getVelocity();
      boost = gsap.utils.clamp(-6, 6, 1 + v / 450) || 1;
      rows.forEach((r) => gsap.to(r.tween, { timeScale: s.direction > 0 ? Math.abs(boost) : -Math.abs(boost), duration: 0.3, overwrite: true }));
      gsap.to($$('.marquee__row', sec), { skewX: gsap.utils.clamp(-8, 8, -v / 300), duration: 0.4, overwrite: 'auto' });
    },
  });
  // a scroll fermo torna alla velocità base, senza inclinazione
  gsap.ticker.add(() => {
    rows.forEach((r) => { const ts = r.tween.timeScale(); r.tween.timeScale(ts + ((Math.sign(ts) || 1) - ts) * 0.04); });
  });
  ScrollTrigger.addEventListener('scrollEnd', () => gsap.to($$('.marquee__row', sec), { skewX: 0, duration: 0.6, ease: 'power3.out' }));
  gsap.fromTo($$('.marquee__row', sec), { yPercent: 30 }, { yPercent: -30, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: 0.4 } });
}

/* ================================================ 04 THE COLLECTION — orizzontale con 5 rivelazioni diverse */
const REVEALS = {
  circle: (m) => [m, { clipPath: 'circle(0% at 28% 55%)' }, { clipPath: 'circle(80% at 28% 55%)' }],
  slit: (m) => [m, { clipPath: 'inset(49% 0% 49% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)' }],
  diagonal: (m) => [m, { clipPath: 'polygon(0% 0%, 0% 0%, -30% 100%, -30% 100%)' }, { clipPath: 'polygon(0% 0%, 130% 0%, 100% 100%, -30% 100%)' }],
  zoom: (m) => [m.querySelector('img'), { scale: 1.6 }, { scale: 1 }],
};
function collection() {
  const sec = $('[data-collection]');
  if (!sec || reduced) return;
  const track = $('[data-collection-track]', sec);
  const panels = $$('.panel--cat', sec);
  const reveal = (panel, opts) => {
    const media = $('[data-panel-media]', panel);
    const type = panel.dataset.revealType;
    const copy = $$('.panel__copy > *', panel);
    if (type === 'blinds') gsap.fromTo($$('.blinds i', panel), { scaleX: 1 }, { scaleX: 0, ease: 'none', stagger: 0.08, scrollTrigger: { ...opts } });
    else if (REVEALS[type]) { const [el, from, to] = REVEALS[type](media); gsap.fromTo(el, from, { ...to, ease: 'none', scrollTrigger: { ...opts } }); }
    if (type === 'zoom') gsap.fromTo(media, { clipPath: 'inset(14% 14% 14% 14%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { ...opts } });
    gsap.from(copy, { x: 60, opacity: 0, stagger: 0.06, ease: 'power2.out', scrollTrigger: { ...opts } });
  };
  if (isMobile) {
    panels.forEach((p) => reveal(p, { trigger: p, start: 'top 85%', end: 'top 25%', scrub: true }));
    return;
  }
  const dist = () => track.scrollWidth - window.innerWidth;
  const tween = gsap.to(track, {
    x: () => -dist(), ease: 'none',
    scrollTrigger: { trigger: sec, pin: '.collection__pin', start: 'top top', end: () => `+=${dist()}`, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 },
  });
  panels.forEach((p) => reveal(p, { trigger: p, containerAnimation: tween, start: 'left 95%', end: 'left 15%', scrub: true }));
}

/* ================================================ 05 SIGNATURE */
function signature() {
  const sec = $('[data-signature]');
  if (!sec || reduced || isMobile) return;
  const imgs = $$('[data-sig-img]', sec);
  const infos = $$('[data-sig-info]', sec);
  const nav = $$('[data-sig-go]', sec);
  const n = imgs.length;
  let cur = 0;
  const show = (i) => {
    if (i === cur) return;
    const prev = cur; cur = i;
    gsap.killTweensOf([imgs[prev], imgs[i], infos[prev], infos[i]]);
    gsap.to(imgs[prev], { clipPath: 'circle(0% at 50% 55%)', duration: 0.7, ease: 'expo.inOut' });
    gsap.fromTo(imgs[i], { clipPath: 'circle(0% at 50% 55%)' }, { clipPath: 'circle(75% at 50% 55%)', duration: 0.9, ease: 'expo.inOut' });
    gsap.fromTo($('img', imgs[i]), { scale: 1.15, rotate: i > prev ? 6 : -6 }, { scale: 1, rotate: 0, duration: 1.1, ease: 'expo.out' });
    infos.forEach((el, k) => { el.classList.toggle('is-active', k === i); el.setAttribute('aria-hidden', String(k !== i)); });
    gsap.fromTo(infos[i].children, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.05, ease: 'power3.out' });
    nav.forEach((b, k) => b.setAttribute('aria-current', String(k === i)));
  };
  gsap.set(imgs.slice(1), { clipPath: 'circle(0% at 50% 55%)' });
  const trig = ScrollTrigger.create({ trigger: sec, start: 'top top', end: 'bottom bottom', onUpdate: (s) => show(Math.min(n - 1, Math.floor(s.progress * n))) });
  nav.forEach((b, i) => b.addEventListener('click', () => {
    const y = trig.start + ((i + 0.5) / n) * (trig.end - trig.start);
    if (lenis) lenis.scrollTo(y); else window.scrollTo({ top: y, behavior: 'smooth' });
  }));
}

/* ================================================ 06 FROM KITCHEN TO TABLE */
function kitchen() {
  const sec = $('[data-kitchen]');
  if (!sec) return;
  const select = $('[data-kitchen-select]', sec);
  const temp = $('[data-gauge="temp"]', sec), time = $('[data-gauge="time"]', sec);
  const label = $('[data-kitchen-label]', sec), fryer = $('[data-kitchen-fryer]', sec);
  const steps = $$('[data-step]', sec);
  const ready = $('[data-kitchen-ready]', sec);
  const video = $('video', sec);
  const st = reduced ? null : scrubbable(video, sec);
  let target = { oven: 170, tmax: 22 };
  let prog = reduced ? 1 : 0;
  const render = () => {
    const p = prog;
    const heat = seg(p, 0.1, 0.55), cook = seg(p, 0.35, 0.9);
    $('[data-gauge-num]', temp).textContent = Math.round((target.oven || 0) * heat);
    $('[data-gauge-bar]', temp).style.strokeDashoffset = String(100 - heat * Math.min(100, ((target.oven || 0) / 200) * 100));
    $('[data-gauge-num]', time).textContent = Math.round((target.tmax || 0) * cook);
    $('[data-gauge-bar]', time).style.strokeDashoffset = String(100 - cook * 100);
    steps.forEach((s, i) => s.classList.toggle('on', p >= [0, 0.15, 0.55, 0.88][i]));
    if (!video?.classList.contains('is-ready') && ready) ready.style.opacity = String(seg(p, 0.3, 0.85));
    if (st) st.target = seg(p, 0.05, 0.95);
  };
  const pick = () => {
    const o = select.selectedOptions[0];
    target = { oven: Number(o.dataset.oven) || 0, tmax: Number(o.dataset.tmax) || 0 };
    label.textContent = `${o.textContent} · ${o.dataset.time || '—'}${o.dataset.oven ? ' · forno ' + o.dataset.oven + '°C' : ''}`;
    fryer.hidden = !o.dataset.fryer;
    if (o.dataset.fryer) $('b', fryer).textContent = o.dataset.fryer;
    render();
  };
  select.addEventListener('change', pick);
  pick();
  if (reduced) return;
  ScrollTrigger.create({ trigger: sec, start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: (s) => { prog = s.progress; render(); } });
}

/* ================================================ 08 FINALE */
function finale() {
  const sec = $('[data-finale]');
  if (!sec || reduced) return;
  const st = scrubbable($('video', sec), sec);
  const poster = $('.finale__poster', sec);
  ScrollTrigger.create({
    trigger: sec, start: 'top bottom', end: 'bottom bottom', scrub: true,
    onUpdate: (s) => {
      const p = s.progress;
      if (st) st.target = seg(p, 0.35, 1);
      if (poster) poster.style.transform = `scale(${1.15 - p * 0.15})`;
    },
  });
}

hero();
crumbs();
crunch();
marquee();
collection();
signature();
kitchen();
finale();
// i pin cambiano le altezze: ricalcola dopo font e immagini
window.addEventListener('load', () => ScrollTrigger.refresh());
