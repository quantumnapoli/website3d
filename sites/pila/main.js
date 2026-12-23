// Pila · pagina: lega lo scroll alla scena, gestisce muro, filtri, scheda aperta e finale.
import { gsap, ScrollTrigger, reducedMotion, isMobile, clamp, span, ease, smoothScroll } from './_shared/engine/flat/index.js';
import { PROJECTS as P, SECTORS, FLIGHT, NEEDS } from './projects.js';

const $ = (s, r = document) => r.querySelector(s);
const root = document.documentElement;
const N = P.length;
const bySlug = (s) => P.findIndex((p) => p.slug === s);
const METHOD = 'valico';
const SERVICES = ['frantuma', 'calibro', 'modular', 'nuvola'];
// colori del fondale, sezione per sezione: dal mango al corallo e ritorno
const PAL = [['#FFC21A', '#FF8F1F'], ['#FF9A3D', '#FF5F45'], ['#FFB199', '#FF7A66'], ['#FFD04A', '#FF9F2E'], ['#FFE3B0', '#FFB84D'], ['#FF8A4A', '#FF5638']];

// ------------------------------------------------------------------ contenuti ripetuti
$('#voloPin').innerHTML = FLIGHT.map((s) => { const p = P[bySlug(s)]; return `<article class="stop"><p class="kick">${p.what}</p><h2>${p.name}</h2><p class="say">${p.line}</p><p><button class="btn btn--dark" data-open="${s}" aria-label="Apri la scheda di ${p.name}">Apri la scheda</button></p></article>`; }).join('');
$('#filters').innerHTML = SECTORS.map(([k, l], i) => `<button data-f="${k}" aria-pressed="${i === 0}">${l}</button>`).join('');
$('#needs').innerHTML = NEEDS.map(([l], i) => `<button data-n="${i}" aria-pressed="false">${l}</button>`).join('');
const stops = [...document.querySelectorAll('.stop')];

let hasGL = false;
try { const c = document.createElement('canvas'); hasGL = !!(c.getContext('webgl2')); } catch { hasGL = false; }
if (/[?&]nowebgl/.test(location.search)) hasGL = false;
const FLAT = reducedMotion || !hasGL;

const lenis = FLAT ? null : smoothScroll();
const goTo = (y) => (lenis ? lenis.scrollTo(y, { duration: 1.2 }) : window.scrollTo(0, y));

// ------------------------------------------------------------------ scheda aperta (comune alle due versioni)
const sheet = $('#sheet');
let openI = -1, lastFocus = null, api = null;
const inertEls = [$('main'), $('.nav'), $('.skip')];
const rect = (el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
function fill(i) {
  const p = P[i];
  $('#sWhat').textContent = p.what; $('#sName').textContent = p.name; $('#sLine').textContent = p.line;
  $('#sFacts').innerHTML = p.facts.map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join('');
  sheet.style.setProperty('--sink', p.ink); sheet.style.setProperty('--sbg', p.bg[0]);
  if (FLAT) [['#slotCard', '', 'Schermata del sito'], ['#slotPhone', '-tel', 'Versione telefono del sito']].forEach(([s, x, a]) => { const im = $('img', $(s)) || $(s).appendChild(new Image()); im.src = `media/siti/${p.slug}${x}.webp`; im.alt = `${a} ${p.name}`; });
}
function openSheet(i, from) {
  if (openI === i) return;
  const was = openI; openI = i; fill(i);
  if (was < 0) {
    lastFocus = from || document.activeElement; sheet.hidden = false; root.classList.add('is-open'); lenis && lenis.stop();
    inertEls.forEach((e) => { e.inert = true; });
    sheet.scrollTop = 0; void sheet.offsetWidth; sheet.classList.add('is-on'); $('#sClose').focus({ preventScroll: true });
  } else { sheet.classList.remove('is-on'); void sheet.offsetWidth; sheet.classList.add('is-on'); sheet.scrollTop = 0; }
  if (api) {
    api.open(i, rect($('#slotCard')), rect($('#slotPhone')), P[i].bg[0], P[i].bg[1]);
    api.cards.forEach((c) => gsap.to(c, { open: c.i === i ? 1 : 0, duration: c.i === i ? 1.25 : 0.7, ease: 'none', overwrite: true }));
  }
}
function closeSheet() {
  if (openI < 0) return;
  const i = openI; openI = -1; sheet.classList.remove('is-on'); root.classList.remove('is-open');
  inertEls.forEach((e) => { e.inert = false; }); lenis && lenis.start();
  if (api) api.cards.forEach((c) => gsap.to(c, { open: 0, duration: c.i === i ? 0.95 : 0.3, ease: 'none', overwrite: true }));
  setTimeout(() => { if (openI < 0) sheet.hidden = true; }, 260);
  if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
}
$('#sClose').onclick = closeSheet;
$('#sPrev').onclick = () => openSheet((openI + N - 1) % N);
$('#sNext').onclick = () => openSheet((openI + 1) % N);
sheet.addEventListener('scroll', () => { if (api && openI >= 0) api.setSlots(rect($('#slotCard')), rect($('#slotPhone'))); }, { passive: true });
sheet.addEventListener('keydown', (e) => {
  if (e.key !== 'Tab') return;
  const f = [...sheet.querySelectorAll('button')], a = f[0], b = f[f.length - 1];
  if (e.shiftKey && document.activeElement === a) { e.preventDefault(); b.focus(); } else if (!e.shiftKey && document.activeElement === b) { e.preventDefault(); a.focus(); }
});
document.addEventListener('click', (e) => { const b = e.target.closest('[data-open]'); if (b) openSheet(bySlug(b.dataset.open), b); });

// ------------------------------------------------------------------ finale
let need = -1;
document.querySelectorAll('#needs button').forEach((b) => b.addEventListener('click', () => {
  need = +b.dataset.n; const [l, s, t] = NEEDS[need], p = P[bySlug(s)];
  document.querySelectorAll('#needs button').forEach((x) => x.setAttribute('aria-pressed', x === b));
  $('#answer').hidden = false; $('#contatti').classList.add('has-need'); if (isMobile) b.scrollIntoView({ block: 'nearest', inline: 'center' }); $('#aName').textContent = `${l}: partiremmo da ${p.name}`; $('#aTxt').textContent = t; $('#demo').textContent = '';
  if (api) api.pick(bySlug(s));
}));
$('#ask').onclick = () => { $('#demo').textContent = 'Questo è un sito dimostrativo: non parte nessuna richiesta e non raccogliamo dati.'; };
$('#aOpen').onclick = (e) => openSheet(bySlug(NEEDS[Math.max(0, need)][1]), e.currentTarget);

// ------------------------------------------------------------------ filtri e muro
let list = P.map((_, i) => i), shown = N, wall = 0, target = 0, vel = 0, drag = null, front = -1;
const mod = (a, n) => ((a % n) + n) % n;
function setFilter(k) {
  document.querySelectorAll('#filters button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.f === k));
  const yes = P.map((p, i) => i).filter((i) => k === 'tutti' || P[i].sector.split(' ').includes(k)), no = P.map((_, i) => i).filter((i) => !yes.includes(i));
  list = [...yes, ...no]; shown = yes.length;
  wall = target = k === 'tutti' ? 0 : Math.floor((shown - 1) / 2); vel = 0; front = -1;
  if (api) api.setOrder(list, shown);
  document.querySelectorAll('#flatgrid button').forEach((b) => { b.hidden = !yes.includes(bySlug(b.dataset.open)); });
}
$('#filters').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setFilter(b.dataset.f); });
const bound = (v) => (shown === N ? v : clamp(v, 0, shown - 1));
const move = (d) => { vel = 0; target = bound(Math.round(target) + d); };
$('#prev').onclick = () => move(-1); $('#next').onclick = () => move(1);
$('#wOpen').onclick = (e) => openSheet(list[mod(Math.round(target), shown === N ? N : shown)], e.currentTarget);
function wallText() {
  const i = list[mod(Math.round(wall), shown === N ? N : shown)];
  if (i === front) return; front = i; const p = P[i];
  $('#wWhat').textContent = p.what; $('#wName').textContent = p.name; $('#wLine').textContent = p.line;
  if (!FLAT) gsap.fromTo('.wall__txt > *', { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.4, stagger: 0.04, ease: 'power3.out', overwrite: true });
}

if (FLAT) flat(); else full();

// ================================================================== versione ferma
function flat() {
  root.classList.add('flat', 'is-in'); document.body.dataset.noWebgl = '';
  const im = (s, a = '') => `<img src="media/siti/${s}.webp" width="1440" height="900" alt="${a}" loading="lazy" decoding="async">`;
  $('.hero__flat').innerHTML = im('frantuma') + im('valico');
  $('#flatgrid').innerHTML = P.map((p) => `<button data-open="${p.slug}">${im(p.slug, `Schermata del sito ${p.name}`)}<b>${p.name}</b>${p.what}. ${p.line}</button>`).join('');
  $('.flatsteps').innerHTML = ['passi/appunti', 'passi/bozza', 'passi/struttura', 'siti/valico'].map((s) => `<img src="media/${s}.webp" width="1440" height="900" alt="" loading="lazy">`).join('');
  document.addEventListener('keydown', keys);
  ScrollTrigger.create({ trigger: '#lavori', start: 'top center' });
}

function keys(e) {
  if (e.key === 'Escape') return closeSheet();
  const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
  if (!d) return;
  if (openI >= 0) return openSheet(mod(openI + d, N));
  if (api && api.S.stage > 1.5 && api.S.stage < 2.5) { e.preventDefault(); move(d); }
  else if (api && api.S.stage > 0.5 && api.S.stage < 1.5) { e.preventDefault(); const k = clamp(Math.round(api.S.fly) + d, 0, FLIGHT.length - 1); goTo(voloY(k)); }
}
let voloY = () => 0;

// ================================================================== versione 3D
async function full() {
  const pointer = { x: 0, y: 0 };
  const { createScene } = await import('./scene3d.js');
  await Promise.race([Promise.all([document.fonts.load('800 40px "Funnel Display"'), document.fonts.load('500 20px "Funnel Sans"')]), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});
  try { api = createScene($('#gl'), { projects: P, flight: FLIGHT, method: METHOD, mobile: isMobile, pointer }); } catch (e) { api = null; lenis && lenis.destroy(); return flat(); }
  api.setServices(SERVICES);
  const S = api.S, gl = $('#gl');
  window.__pila = { api, S, set wall(v) { target = v; }, setFilter, openSheet, closeSheet };

  // misure delle sezioni
  const secs = ['#hero', '#volo', '#lavori', '#servizi', '#metodo', '#contatti'].map((s) => $(s));
  let tops = [], hs = [], vh = innerHeight, lastW = 0;
  const measure = () => {
    vh = innerHeight; const y = window.scrollY;
    tops = secs.map((s) => s.getBoundingClientRect().top + y); hs = secs.map((s) => s.offsetHeight);
    api.resize(gl.clientWidth, gl.clientHeight); lastW = innerWidth;
    if (openI >= 0) api.setSlots(rect($('#slotCard')), rect($('#slotPhone')));
  };
  const local = (k, y) => clamp((y - tops[k]) / Math.max(1, hs[k] - vh));
  const FL = FLIGHT.length - 1;
  voloY = (k) => tops[1] + (0.04 + (k / FL) * 0.90) * (hs[1] - vh) + 2;
  measure();
  window.addEventListener('resize', () => { if (isMobile && innerWidth === lastW) return; measure(); ScrollTrigger.refresh(); });

  const svcLi = [...document.querySelectorAll('#svcList li')], metLi = [...document.querySelectorAll('#metList li')];
  const navA = [...document.querySelectorAll('.nav nav a')];
  // i testi bloccati entrano ed escono in dissolvenza: durante il passaggio non finiscono mai sopra le schede
  const pins = [1, 2, 3, 4].map((k) => ({ k, el: secs[k].querySelector('.pin'), o: '' }));
  let curSvc = -1, curMet = -1, curPal = -1, curStop = -2;
  const onList = (li, k) => li.forEach((l, i) => l.classList.toggle('is-on', i === k));

  function read(y) {
    let st = 0; for (let k = 1; k < secs.length; k++) st += span(y, tops[k] - vh * 0.92, tops[k] - vh * 0.02);
    S.stage = st; S.hero = clamp(st);
    S.fly = span(local(1, y), 0.04, 0.94) * FL;
    const v = local(3, y); S.helix = v; const sk = Math.min(3, Math.floor(v * 4)); S.svc = sk;
    svcLi.forEach((l, i) => l.style.setProperty('--p', clamp(v * 4 - i).toFixed(3)));
    if (sk !== curSvc) { curSvc = sk; onList(svcLi, sk); const p = P[bySlug(SERVICES[sk])]; $('#svcEg').textContent = `Nella scheda: ${p.name}, ${p.what.toLowerCase()}.`; }
    // metodo: ogni passo ha una sosta, poi la passata che trasforma la pagina
    const m = local(4, y) * 4; const mk = Math.min(3, Math.floor(m + 0.12));
    S.step = ease(span(m, 0.72, 1.2)) + ease(span(m, 1.72, 2.2)) + ease(span(m, 2.62, 3.1));
    metLi.forEach((l, i) => l.style.setProperty('--p', clamp(m - i).toFixed(3)));
    if (mk !== curMet) { curMet = mk; onList(metLi, mk); }
    S.crown = local(5, y);
    for (const p of pins) {
      const inn = span(y, tops[p.k] - vh * 0.38, tops[p.k] - vh * 0.08), out = span(y, tops[p.k] + hs[p.k] - vh * 0.98, tops[p.k] + hs[p.k] - vh * 0.74);
      const o = Math.min(inn, 1 - out).toFixed(2);
      if (o !== p.o) { p.o = o; p.el.style.opacity = o; }
    }
    const near = st > 0.35 && st < 1.65 ? Math.round(S.fly) : -1;
    const ok = near >= 0 && Math.abs(S.fly - near) < 0.36 && st > 0.72 && st < 1.28 ? near : -1;
    if (ok !== curStop) { curStop = ok; stops.forEach((s, i) => s.classList.toggle('is-on', i === ok)); }
    const pk = Math.round(st);
    if (pk !== curPal) {
      curPal = pk; api.setPalette(...PAL[pk]);
      navA.forEach((a, i) => a.classList.toggle('is-on', i + 2 === pk));
    }
    if (pk !== 5 && st < 4.6) api.pick(-1); else if (need >= 0) api.pick(bySlug(NEEDS[need][1]));
  }
  secs.forEach((s) => ScrollTrigger.create({ trigger: s, start: 'top bottom', end: 'bottom top' }));
  ScrollTrigger.addEventListener('refresh', measure);

  // puntatore: parallasse, passaggio sopra le schede, tocco per aprire, trascinamento del muro
  const interactive = (t) => t.closest && t.closest('a, button, input, .sheet, .chips');
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') { pointer.x = (e.clientX / innerWidth) * 2 - 1; pointer.y = (e.clientY / innerHeight) * 2 - 1; }
    if (drag && e.pointerId === drag.id) {
      const dx = e.clientX - drag.x, now = performance.now();
      if (!drag.on && Math.abs(dx) > 6) { drag.on = true; pinW.classList.add('is-drag'); try { pinW.setPointerCapture(e.pointerId); } catch {} }
      if (drag.on) {
        const k = (isMobile ? 1.5 : 3.3) / innerWidth, nx = drag.w - dx * k;
        const lim = shown === N ? nx : nx < 0 ? nx * 0.3 : nx > shown - 1 ? shown - 1 + (nx - shown + 1) * 0.3 : nx;
        const dt = Math.max(8, now - drag.t); vel = vel * 0.6 + ((lim - wall) / dt) * 0.4; drag.t = now; wall = target = lim;
      }
    } else if (e.pointerType === 'mouse' && openI < 0) document.body.style.cursor = !interactive(e.target) && api.hit(e.clientX, e.clientY) >= 0 ? 'pointer' : '';
  }, { passive: true });
  const pinW = $('#wallPin'); let down = null;
  addEventListener('pointerdown', (e) => {
    if (e.button || interactive(e.target)) { down = null; return; }
    down = { x: e.clientX, y: e.clientY, s: scrollY };
    if (e.target.closest('#wallPin') && S.stage > 1.5 && S.stage < 2.5) drag = { id: e.pointerId, x: e.clientX, w: wall, t: performance.now(), on: false };
  });
  const end = (e) => {
    if (drag && e.pointerId === drag.id) {
      const was = drag.on; if (was) { target = bound(Math.round(wall + clamp(vel, -0.02, 0.02) * 260)); down = null; pinW.classList.remove('is-drag'); } drag = null;
    }
    if (e.type === 'pointerup' && down && openI < 0 && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 9 && Math.abs(scrollY - down.s) < 9) {
      const i = api.hit(e.clientX, e.clientY);
      if (i >= 0) {
        const slot = list.indexOf(i);
        if (S.stage > 1.6 && S.stage < 2.4 && slot < shown) { let r = slot - target; if (shown === N) r -= N * Math.round(r / N); if (Math.abs(r) > 0.5) { target = bound(Math.round(target) + Math.round(r)); down = null; return; } }
        openSheet(i, $('#wOpen'));
      }
    }
    down = null;
  };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
  document.addEventListener('keydown', keys);
  let gyro = false;
  if (isMobile) addEventListener('deviceorientation', (e) => { if (e.gamma == null) return; gyro = true; pointer.x = clamp(e.gamma / 30, -1, 1); pointer.y = clamp((e.beta - 45) / 40, -1, 1); }, { passive: true });

  // caricamento reale: conta le schede arrivate
  let n = 0; const num = $('#load b');
  await Promise.race([Promise.all([api.loadAll(() => { num.textContent = ++n; }), api.setHeroPhones(['nuvola', 'calibro', 'tondo'])]), new Promise((r) => setTimeout(r, 9000))]);
  measure(); ScrollTrigger.refresh();
  root.classList.add('is-in');
  if (scrollY > vh * 0.5) S.intro = 1; else gsap.to(S, { intro: 1, duration: 2.1, ease: 'none' });
  const passi = () => api.loadSteps(['media/passi/appunti.webp', 'media/passi/bozza.webp', 'media/passi/struttura.webp']);
  setTimeout(passi, 600); setTimeout(() => api.askPhone(bySlug(SERVICES[3])), 900);

  let last = performance.now(), hidden = false;
  document.addEventListener('visibilitychange', () => { hidden = document.hidden; last = performance.now(); });
  gsap.ticker.add(() => {
    if (hidden) return;
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (isMobile && !gyro) { pointer.x = Math.sin(now / 2600) * 0.35; pointer.y = Math.cos(now / 3300) * 0.25; }
    read(window.scrollY);
    if (!drag || !drag.on) wall += (target - wall) * (1 - Math.exp(-dt * 6));
    S.wall = wall; if (S.stage > 1.3 && S.stage < 2.7) wallText();
    api.frame(dt); if (S.intro >= 1) api.adapt(dt);
  });
}
if (FLAT) wallText();
