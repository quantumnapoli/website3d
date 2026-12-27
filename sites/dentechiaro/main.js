// DENTECHIARO — regia: schiuma da spazzolare, bocca che si apre, striscia di dentifricio, corsie nella schiuma, allineatori, poltrona, mano alzata.
import { gsap, ScrollTrigger, smoothScroll, isMobile, reducedMotion, clamp, span, lerp, ease } from './_shared/engine/flat/index.js';
import { Schiuma, immagine } from './schiuma.js';
import { VOCI, PASSI } from './dati.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement, qs = new URLSearchParams(location.search);
let fermo = reducedMotion || qs.has('fermo'); const mob = () => innerWidth <= 900 || innerWidth / innerHeight < 0.95;
const prova = (() => { try { return !qs.has('senza') && !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })(); if (!prova) fermo = true;
if (fermo) root.classList.add('fermo'); root.classList.remove('is-boot');
const lenis = fermo ? null : smoothScroll(); if (qs.has('debug')) window.__dc = {};
const quadro = [], ciclo = (sez, fn) => { let v = false; new IntersectionObserver(([e]) => { v = e.isIntersecting; }, { rootMargin: '10% 0px' }).observe(sez); gsap.ticker.add((t, d) => { if (v) fn(Math.min(d / 1000, 0.05), t); }); };
const avanti = (sez) => { const r = sez.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };
const SETOLE = [0.075, 0.118]; // punta delle setole dentro la foto dello spazzolino
const metti = (el, x, y, rot = 0, sc = 1) => { el.style.transformOrigin = `${SETOLE[0] * 100}% ${SETOLE[1] * 100}%`; el.style.transform = `translate3d(${x - el.offsetWidth * SETOLE[0]}px,${y - el.offsetHeight * SETOLE[1]}px,0) rotate(${rot}deg) scale(${sc})`; };

/* ---------- apertura ---------- */
async function apertura(foto) {
  const sez = $('#apre'), palco = $('#palco'), sp = $('#spazz'), presa = $('#presa'), su = $('h1 .su'), giu = $('h1 .giu'), testo = $('#apreT'), tit = $('#titolone'), cN = $('#contaN'), cT = $('#contaT'), conta = $('#conta'), nav = $('#testa nav');
  let S; try { S = new Schiuma($('#schiuma'), foto, { dpr: mob() ? 1.5 : 1.25, ombra: [0.66, 0.85, 0.77] }); } catch (e) { console.warn(e.message); return false; }
  let W, H, R; const mis = () => { W = palco.clientWidth; H = palco.clientHeight; palco.style.setProperty('--sh', H + 'px'); R = mob() ? Math.min(W * 0.17, 92) : clamp(H * 0.115, 70, 130); S.misura(); }; mis();
  const riposo = () => (mob() ? [W * 0.80, H * 0.475] : [Math.min(W * 0.885, W / 2 + H * 0.70), H * 0.47]);
  const b = { x: W * 1.2, y: H * 0.2, tx: 0, ty: 0, auto: true, giu: false, rot: 0, ult: -9, sec: 0 }, pt = { x: b.x, y: b.y };
  let u = 0, prima = true, tut = 1;
  /* la prima passata la fa da solo: due file di denti, poi la frase */
  const passata = () => {
    const h1 = $('h1').getBoundingClientRect(), r0 = palco.getBoundingClientRect(), a = su.getBoundingClientRect(), g = giu.getBoundingClientRect(), f = testo.getBoundingClientRect(), y = (r) => r.top - r0.top + r.height / 2, tot = mob() ? 3.8 : 4.8;
    const x0 = a.left - R * 0.2, x1 = a.right + R * 0.2, g0 = g.left - R * 0.1, g1 = g.right + R * 0.1, ya = y(a), yg = y(g), dy = R * 0.62;
    b.auto = true; b.fine = false; b.salta = true; b.s0 = 0;
    /* tante passate quante ne servono perché tra una e l'altra non resti schiuma sulle lettere */
    const p = [], ta = ya - a.height * 0.14, tb = yg + g.height * 0.36, nr = Math.max(4, Math.ceil((tb - ta) / (R * 0.82))), ns = nr + (nr % 2 ? 0 : 1);
    for (let i = 0; i <= ns; i++) { const yy = lerp(ta, tb, i / ns), k = clamp((yy - ya) / (yg - ya)), l = lerp(x0, g0, k), d = lerp(x1, g1, k); p.push(...(i % 2 ? [[l, yy], [d, yy]] : [[d, yy], [l, yy]])); }
    const ft = f.top - r0.top, fb = f.bottom - r0.top, fl = f.left + R * 0.2, fr = Math.min(f.right - R * 0.2, W - R * 0.2, mob() ? 1e5 : $('#conta').getBoundingClientRect().left - r0.left - R * 2.3) /* la nota resta tutta sulla schiuma */, n = Math.ceil((fb - ft) / (R * 1.0)); for (let i = 0; i <= n; i++) { const yy = lerp(ft + R * 0.3, fb - R * 0.1, i / n); p.push(...(i % 2 ? [[fr, yy], [fl, yy]] : [[fl, yy], [fr, yy]])); }
    p.unshift([W + R * 2, ya - dy]); p.push(riposo()); const du = p.slice(1).map((q, i) => 0.25 + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]) / W), som = du.reduce((c, d) => c + d, 0), tm = [0]; du.forEach((d) => tm.push(tm.at(-1) + d / som)); b.via = (s) => { let i = 0; while (i < du.length - 1 && s > tm[i + 1]) i++; const q = ease(span(s, tm[i], tm[i + 1])); return [lerp(p[i][0], p[i + 1][0], q), lerp(p[i][1], p[i + 1][1], q)]; }; b.s = 0; return gsap.to(b, { s: 1, duration: tot, delay: 0.25, ease: 'sine.inOut', onComplete() { b.fine = true; } });
  };
  let tl = null; const via = () => { S.riempi(1); S.vivaFino = 0; tl?.kill(); tl = passata(); };
  const muovi = (e) => { if (u > 0.25) return; const r = palco.getBoundingClientRect(); if (b.auto) { if (e.type !== 'pointerdown' && b.s < 0.72) return; tl?.kill(); b.auto = false; } b.tx = e.clientX - r.left; b.ty = e.clientY - r.top; b.ult = gsap.ticker.time; if (e.type === 'pointerdown') { b.preme = true; b.dab = true; } };
  presa.addEventListener('pointermove', muovi, { passive: true }); presa.addEventListener('pointerdown', muovi, { passive: true }); testo.addEventListener('pointermove', muovi, { passive: true });
  addEventListener('pointerup', () => { b.preme = false; });
  presa.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault(); tl?.kill(); b.auto = false; b.tx = clamp(b.tx + d[0] * R * 0.75, 0, W); b.ty = clamp(b.ty + d[1] * R * 0.75, 0, H); b.ult = gsap.ticker.time; });
  $('#ancora').addEventListener('click', () => { b.sec = 0; prima = true; conta.classList.remove('ok'); cN.textContent = 'Spazzola tu'; cT.textContent = 'La schiuma è tornata.'; S.riempi(1); tl?.kill(); b.auto = false; const [x, y] = riposo(); b.tx = x; b.ty = y; b.ult = -9; });
  let prossima = 0, tw = innerWidth; addEventListener('resize', () => { const a = W; mis(); if (Math.abs(a - W) > 2) via(); else S.sporca = true; tw = innerWidth; });
  via(); if (window.__dc) Object.assign(window.__dc, { S, b, via });
  let uv = -1;
  ciclo(sez, (dt, t) => {
    u = avanti(sez); const ap = ease(span(u, 0.04, 0.8)), g = ap * H * 0.62, fermi = !b.auto && t - b.ult > 2.4;
    let tx = b.tx, ty = b.ty; if (fermi && !b.preme) { const [x, y] = riposo(); tx = x + Math.sin(t * 7) * 5 * Math.max(0, Math.sin(t * 0.9)); ty = y + Math.sin(t * 0.8) * 7; }
    const f = dt * 60, k = 1 - (1 - (fermi ? 0.05 : 0.36)) ** f, ox = b.x, oy = b.y; if (b.auto) { const s0 = b.s0 ?? 0, n = Math.min(70, Math.ceil((b.s - s0) / 0.005)); for (let i = 1; i <= n; i++) { const [x, y] = b.via(lerp(s0, b.s, i / n)); if (!b.salta && lerp(s0, b.s, i / n) < 0.965) S.tratto(b.x, b.y, x, y, R, 0.5); b.x = x; b.y = y; b.salta = false; } b.s0 = b.s; if (b.fine) { b.auto = b.fine = false; b.ult = -9; } } else { b.x = lerp(b.x, tx, k); b.y = lerp(b.y, ty, k); } const v = Math.hypot(b.x - ox, b.y - oy);
    if (!b.auto && u < 0.2 && !fermi && (v > 1.2 || b.dab)) { S.tratto(ox, oy, b.x, b.y, R, Math.min(1, v / 14)); b.dab = false; b.sec += dt; }
    b.rot = lerp(b.rot, clamp((b.x - ox) * 0.22, -9, 9) + (b.x / W - 0.6) * 9, 0.16); const e = ease(span(u, 0.05, 0.62)); metti(sp, b.x + e * W * 0.5, b.y + e * H * 0.9 + Math.sin(t * 40) * (b.auto && v > 3 ? 1.5 : 0), b.rot + e * 16);
    if (u !== uv) { su.style.transform = `translate3d(0,${-g}px,0)`; giu.style.transform = `translate3d(0,${g}px,0)`; testo.style.transform = `translate3d(0,${g}px,0)`; conta.style.opacity = 1 - span(u, 0.02, 0.15); tit.style.visibility = ap > 0.03 ? 'visible' : 'hidden'; tit.firstElementChild.style.transform = `scale(${lerp(0.55, 1, ap)})`; tit.style.clipPath = `inset(${Math.max(0, 50 - ap * 62)}% 0)`; presa.style.pointerEvents = u > 0.2 ? 'none' : ''; S.s.apri = ap; nav.style.opacity = ap > 0.06 && ap < 0.82 ? 0 : ''; nav.style.visibility = ap > 0.06 && ap < 0.82 ? 'hidden' : ''; S.sporca = true; uv = u; }
    S.passo(dt); if (S.sporca && ap < 0.999) S.disegna(); $('#schiuma').style.visibility = ap >= 0.999 ? 'hidden' : '';
    if (!b.auto && b.sec > 0.4 && t > prossima) { prossima = t + 0.7; const p = Math.round((1 - S.resta()) * 100), s = Math.round(b.sec); if (s >= 120) { cN.textContent = 'Due minuti. Perfetto.'; cT.textContent = 'È il tempo giusto anche a casa, mattina e sera.'; } else if (p >= 97) { cN.textContent = 'Tutto pulito'; cT.textContent = `Ci hai messo ${s} ${s === 1 ? 'secondo' : 'secondi'}. A casa ne servono 120.`; } else { cN.textContent = `Pulito al ${p}%`; cT.textContent = `${s} ${s === 1 ? 'secondo' : 'secondi'} su 120: due minuti, come a casa.`; } }
  });
  return true;
}

/* ---------- prima visita: dentifricio ---------- */
async function visita() {
  const sez = $('#visita'), box = $('.pasta'), tubo = $('#tubo'), passi = $$('.passi li'), { Pasta } = await import('./pasta.js'); let P; try { P = new Pasta($('#pasta'), mob() ? 1.6 : 1.4); } catch (e) { console.warn(e.message); return; }
  let W, H, R, i = 0, largh = 0; const mis = (forza) => {
    const w = box.clientWidth, h = box.clientHeight; if (!forza && w === W && Math.abs(h - H) < 2 && sez.offsetHeight === largh) return; W = w; H = h; largh = sez.offsetHeight; const m = mob(); R = m ? clamp(W * 0.044, 15, 30) : clamp(W * 0.0265, 26, 46); const top = sez.getBoundingClientRect().top, pt = [[W * 0.5, H * (m ? 0.10 : 0.12)]];
    passi.forEach((l, n) => { const r = l.getBoundingClientRect(), y = r.top - top + r.height / 2, d = m ? r.height * 0.5 : Math.min(H * 0.22, 190), dx = m ? 1 : n % 2 ? -1 : 1; if (m) { const c = W * 0.135; pt.push([c + W * 0.055, y - d * 0.9], [c - W * 0.045, y - d * 0.1], [c + W * 0.04, y + d * 0.8]); if (n < passi.length - 1) pt.push([c + W * (W > 600 ? 0.12 : 0.42), y + d + H * 0.10], [c + W * (W > 600 ? 0.10 : 0.30), y + d + H * 0.165]); } else pt.push([W * (0.5 + dx * (dx < 0 ? 0.06 : 0.10)), y - d], [W * (0.5 + dx * (dx < 0 ? 0.10 : 0.135)), y], [W * (0.5 + dx * 0.05), y + d]); });
    const u = pt.at(-1); pt.push(m ? [W * 0.5, u[1] + H * 0.14] : [W * 0.5, u[1] + H * 0.16]); P.misura(W, H, pt, R); };
  await document.fonts.ready; mis(true); addEventListener('resize', () => mis()); ScrollTrigger.addEventListener('refresh', () => mis());
  ciclo(sez, (dt, t) => { const top = sez.getBoundingClientRect().top, arrivo = ease(span(top, H * 0.98, H * 0.62)); /* il tubetto entra da sinistra, poi comincia a spremere */ const sy = Math.max(0, -top), arr = P.indice(-top + H * (mob() ? 0.66 : 0.70)); i = Math.abs(arr - i) > P.N * 0.5 ? arr : lerp(i, arr, 1 - Math.exp(-dt * 7)); if (top > H * 0.6) i = 0;
    const fine = clamp(-top, 0, sez.offsetHeight - H), p = P.disegna(i, fine), via = span(i, P.N - 14, P.N), q = Math.round(i), a = P.pts[Math.min(P.N, q + 3)], c = P.pts[Math.max(0, q - 3)], ang = clamp((a.x - c.x) / Math.max(4, Math.abs(a.y - c.y)), -1.6, 1.6);
    tubo._r = lerp(tubo._r ?? 0, (mob() ? -4 - span(p.x / W, 0.15, 0.34) * 58 /* si corica verso il bordo e lascia libero il testo */ : 13 + ang * -9) + Math.sin(t * 1.3) * 1.5, 0.08); const L = tubo.offsetWidth, A = tubo.offsetHeight; tubo.style.transformOrigin = '89% 98%'; tubo.style.transform = arrivo <= 0 ? 'translate(-200vw,0)' : `translate3d(${p.x - L * 0.89 - via * W * 0.3 - (1 - arrivo) * (p.x + A)}px,${-p.y - fine - A * 0.98 + R * 0.35 - via * H * 0.9}px,0) rotate(${tubo._r}deg)`; });
}

/* ---------- igiene: tre corsie nella schiuma ---------- */
function igiene(foto) {
  const sez = $('#igiene'), palco = $('.igiene__p'), sp = $('#spazz2'), f = $('.igiene__f'), co = $('.corsie'), h = $('.igiene h2'); let S; try { S = new Schiuma($('#schiuma2'), foto, { analitica: true, dpr: mob() ? 1.3 : 1.1, ombra: [0.80, 0.84, 0.86], maxPx: 1.2e6 }); } catch { return; }
  Object.assign(S.s, { y0: 0.31, passo: 0.256 }); let uv = -1, W, H; const mis = () => { S.misura(); W = palco.clientWidth; H = palco.clientHeight; palco.style.setProperty('--sh', H + 'px'); uv = -1; }; mis(); addEventListener('resize', mis);
  ciclo(sez, (dt, t) => { const r = sez.getBoundingClientRect(), pre = span(innerHeight - r.top, 0, innerHeight * 0.9), u = avanti(sez); S.misura() && mis(); const chiave = u + pre; if (Math.abs(chiave - uv) < 1e-5) return; uv = chiave;
    const s = S.s; s.livello = span(u, 0, 0.17); s.corsie = [0, 1, 2].map((i) => ease(span(u, 0.22 + 0.2 * i, 0.40 + 0.2 * i))); s.evapora = ease(span(u, 0.85, 0.97)) * 1.25;
    const pieno = s.livello > 0.995; f.style.visibility = co.style.visibility = pieno ? 'visible' : 'hidden'; h.style.visibility = s.livello > 0.93 ? 'visible' : 'hidden'; h.style.opacity = span(u, 0.158, 0.19); if (r.top < innerHeight) S.disegna();
    const i = u < 0.41 ? 0 : u < 0.61 ? 1 : 2, k = s.corsie[i], dir = i === 1 ? -1 : 1, x = k * W * 1.0 + 0, X = dir > 0 ? x : W - x, y = H * (0.31 + 0.256 * i) + Math.sin(X / W * 9 + i * 2) * H * 0.012; let px = X, py = y, e = 0;
    if (u < 0.22) { e = 1 - ease(span(u, 0.15, 0.22)); px = lerp(0, -W * 0.05, e); py = y + e * H * 0.2; if (e === 1) px = -W * 2; } else if (i < 2 && k > 0.999) { const q = ease(span(u, 0.40 + 0.2 * i, 0.42 + 0.2 * i)); py = lerp(y, H * (0.31 + 0.256 * (i + 1)), q); } else if (i === 2 && k > 0.999) { const q = ease(span(u, 0.80, 0.90)); px = W + q * W * 0.4; py = y + q * H * 0.4; }
    metti(sp, px, py + Math.sin(X / 26) * H * 0.022, dir * 4 + Math.sin(X / 40) * 2); });
}

/* ---------- allineatori ---------- */
function allineatori() {
  const sez = $('#allineatori'), denti = $$('.al'), ma = $('#masch'), fasi = $$('#fasi li'), arc = $('#arcata'); const posa = (q) => { const U = arc.clientWidth / 7; denti.forEach((d, i) => { const [x, y, r] = PASSI[i]; d.style.transform = `translate3d(${x * U * q}px,${y * U * q}px,0) rotate(${r * q}deg)`; }); };
  let uv = -1; if (fermo) { posa(0); ma.style.transform = 'none'; fasi.forEach((f) => f.style.setProperty('--k', 1)); return; }
  ciclo(sez, () => { const u = avanti(sez), chiave = u; if (Math.abs(chiave - uv) < 1e-5) return; uv = chiave;
    const N = 3, c = clamp((u - 0.10) / 0.78) * N, n = Math.min(N - 1, Math.floor(c)), l = c >= N ? 1 : c - n, sp = 1 - (n + ease(span(l, 0.42, 0.78))) / N, ult = n === N - 1; posa(sp);
    const giu = innerHeight * 0.62, sale = ease(span(l, 0.02, 0.36)), scende = ult ? 0 : ease(span(l, 0.82, 1)); const y = u < 0.1 ? 1 : 1 - sale + scende, scatto = Math.sin(span(l, 0.34, 0.46) * Math.PI) * 5; ma.style.opacity = 1 - span(y, 0.45, 0.8); ma.style.transform = `translate3d(0,${y * giu - scatto}px,0) rotate(${(1 - sale) * 9 - scende * 9}deg)`;
    fasi.forEach((f, i) => f.style.setProperty('--k', span(u, 0.04 + i * 0.22, 0.24 + i * 0.22).toFixed(3)));  });
}

/* ---------- bambini: la poltrona ---------- */
function poltrona() {
  const box = $('#poltrona'), su = $('.ps', box), br = $('.pb', box), me = $('.mela', box), out = $('#quota'), st = { q: 0, t: 0, v: 0, m: 0, mv: 0 }; let dir = 0, tocco = 0;
  const disegna = () => { su.style.transform = `translate3d(0,${-st.q * 12}%,0)`; br.style.transform = `rotate(${-24 - st.q * 21}deg) scaleX(${1 + st.q * 0.32}) rotate(24deg)`; me.style.transform = `translate3d(0,${st.m}px,0) rotate(${clamp(st.v * 26, -5, 5)}deg)`; };
  const parla = () => { const q = st.t; out.textContent = q > 0.98 ? 'In cima. Vista bellissima.' : q < 0.02 ? 'A terra. Si scende.' : `A metà strada: ${Math.round(q * 100)}%.`; };
  const lega = (b, d) => { const via = (e) => { dir = d; tocco = performance.now(); if (e.pointerId !== undefined) try { b.setPointerCapture(e.pointerId); } catch { /* tocco sintetico */ } }, stop = () => { if (!dir) return; if (performance.now() - tocco < 260) st.t = clamp(st.t + d * 0.25); dir = 0; parla(); }; b.addEventListener('pointerdown', via); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => b.addEventListener(n, stop)); b.addEventListener('contextmenu', (e) => e.preventDefault()); b.addEventListener('keydown', (e) => { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); st.t = clamp(st.t + d * 0.25); parla(); }); };
  lega($('#suB'), 1); lega($('#giuB'), -1); if (fermo) st.t = st.q = 0.3; disegna(); let visto = false;
  new IntersectionObserver(([e], o) => { if (e.isIntersecting && !visto && !fermo) { visto = true; o.disconnect(); gsap.to(st, { t: 0.5, duration: 1.4, ease: 'power2.inOut', delay: 0.2 }); } }, { threshold: 0.5 }).observe(box);
  ciclo($('#bambini'), (dt) => { if (dir && performance.now() - tocco > 180) st.t = clamp(st.t + dir * dt * 0.55); const p = st.q; st.q = lerp(st.q, st.t, 1 - Math.exp(-dt * (fermo ? 60 : 6))); const v = st.q - p, sc = v - st.v; st.v = v; st.mv += -st.m * 180 * dt - st.mv * 9 * dt + sc * 1500 * (sc < 0 ? 1 : 0); st.m = Math.min(0, st.m + st.mv * dt); if (st.m === 0 && st.mv > 0) st.mv *= -0.3; disegna(); });
}

/* ---------- paura: le bolle e la mano ---------- */
function paura() {
  const sez = $('#paura'), cv = $('#bolle'), x = cv.getContext('2d'), mano = $('#mano'), stato = $('#stato'), mt = $('#manoT'); let W, H, k, su = false, vel = 1, B = [], testi = [];
  const sprite = document.createElement('canvas'); sprite.width = sprite.height = 320; { const c = sprite.getContext('2d'), g = c.createRadialGradient(160, 160, 60, 160, 160, 156); [[0, '#ffffff00'], [0.62, '#ffffff08'], [0.84, '#bff6da30'], [0.93, '#ffc0dc8c'], [0.975, '#fffffff0'], [1, '#ffffff00']].forEach(([a, b]) => g.addColorStop(a, b)); c.fillStyle = g; c.fillRect(0, 0, 320, 320); c.lineCap = 'round'; c.filter = 'blur(3px)'; c.strokeStyle = '#fffffff2'; c.lineWidth = 15; c.beginPath(); c.arc(160, 160, 122, Math.PI * 1.08, Math.PI * 1.36); c.stroke(); c.lineWidth = 11; c.beginPath(); c.arc(160, 160, 122, Math.PI * 1.43, Math.PI * 1.47); c.stroke(); c.filter = 'blur(7px)'; c.strokeStyle = '#ffd94a70'; c.lineWidth = 16; c.beginPath(); c.arc(160, 160, 118, Math.PI * 0.12, Math.PI * 0.42); c.stroke(); }
  const rnd = ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(91), mis = () => { W = sez.clientWidth; H = sez.clientHeight; const o = sez.getBoundingClientRect(), g = document.createRange(); testi = $$('p, li, h2', sez).map((e) => { g.selectNodeContents(e); const r = g.getBoundingClientRect(); return [r.left - o.left, r.top - o.top, r.right - o.left, r.bottom - o.top]; }); k = Math.min(devicePixelRatio, 1.5, Math.sqrt(2.2e6 / (W * H))); cv.width = W * k; cv.height = H * k; B = Array.from({ length: mob() ? 54 : 46 }, () => { const z = rnd() ** 2.2; return { x: rnd() * W, y: rnd() * H, r: lerp(9, mob() ? 40 : 104, z), f: rnd() * 6.3, z }; }); }; mis(); addEventListener('resize', () => { if (sez.clientWidth !== W) mis(); });
  const dis = (t) => { x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, W, H); for (const b of B) { if (b.pop) continue; let lib = 1; /* vicino a una scritta la bolla svanisce */ for (const [l, a, r, d] of testi) lib = Math.min(lib, span(Math.hypot(Math.max(l - b.x, 0, b.x - r), Math.max(a - b.y, 0, b.y - d)) - b.r, 2, mob() ? 16 : 46)); if (lib <= 0) continue; const sq = 1 + Math.sin(t * 2.2 + b.f) * 0.025 * vel; x.globalAlpha = lerp(0.4, 0.95, b.z) * lib; x.drawImage(sprite, b.x - b.r * sq, b.y - b.r / sq, b.r * 2 * sq, b.r * 2 / sq); } };
  const alza = (v) => { if (v === su) return; su = v; mano.setAttribute('aria-pressed', v); mt.textContent = v ? 'Fermi' : 'Alza la mano'; stato.textContent = v ? 'Tutto fermo. Riprendiamo quando lo dici tu.' : 'Mano giù: si riprende piano.'; };
  mano.addEventListener('pointerdown', (e) => { try { mano.setPointerCapture(e.pointerId); } catch { /* */ } alza(true); }); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => mano.addEventListener(n, () => alza(false))); mano.addEventListener('contextmenu', (e) => e.preventDefault());
  mano.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); alza(true); } }); mano.addEventListener('keyup', () => alza(false)); mano.addEventListener('blur', () => alza(false));
  let T = 0; dis(0); if (fermo) return;
  ciclo(sez, (dt) => { vel = lerp(vel, su ? 0 : 1, 1 - Math.exp(-dt * (su ? 22 : 2.2))); if (vel < 0.004) return; T += dt * vel; for (const b of B) { b.y -= (18 + b.r * 0.85) * dt * vel; b.x += Math.sin(T * 0.9 + b.f) * 14 * dt * vel; if (b.y < -b.r * 1.2) { b.y = H + b.r * 1.2; b.x = Math.random() * W; } } dis(T); });
}

/* ---------- preventivo ---------- */
function preventivo() {
  const A = $('#gAdesso'), D = $('#gDopo'), so = $('#somma'), el = new Map();
  for (const v of VOCI) { const li = document.createElement('li'); li.innerHTML = `<button class="voce" type="button"><b>${v.nome}</b><span>${v.perche}</span><i></i></button>`; el.set(v.id, li); li.firstChild.addEventListener('click', () => { v.adesso = !v.adesso; sposta(); li.firstChild.focus({ preventScroll: true }); }); }
  const metti2 = () => { for (const v of VOCI) { const li = el.get(v.id); (v.adesso ? A : D).append(li); $('i', li).textContent = v.adesso ? 'Più avanti' : 'Fallo adesso'; } const n = VOCI.filter((v) => v.adesso).length; so.innerHTML = `<b>${n ? (n === 1 ? 'Una voce' : n + ' voci') + ' adesso' : 'Per ora niente'}</b>, ${VOCI.length - n === 0 ? 'niente rimandato' : VOCI.length - n + ' più avanti'}. Accanto a ogni voce lo studio scrive l’importo.`; };
  const sposta = () => { const p = new Map([...el].map(([k, l]) => [k, l.getBoundingClientRect().top])); metti2(); if (!fermo) el.forEach((l, k) => { const d = p.get(k) - l.getBoundingClientRect().top; if (Math.abs(d) > 1) gsap.fromTo(l, { y: d }, { y: 0, duration: 0.6, ease: 'back.out(1.3)', overwrite: true, clearProps: 'transform' }); }); }; metti2();
  if (!fermo) gsap.fromTo('#foglio', { rotateX: -48, y: 90, transformPerspective: 1400 }, { rotateX: 0, y: 0, ease: 'none', scrollTrigger: { trigger: '#foglio', start: 'top 98%', end: 'top 45%', scrub: 0.4 } });
}

/* ---------- contatti ---------- */
function contatti() {
  const f = $('#modulo'), n = $('#nome'), es = $('#esito'); f.addEventListener('submit', (e) => { e.preventDefault(); const v = n.value.trim(); n.setAttribute('aria-invalid', !v); if (!v) { es.textContent = 'Manca il nome, così sappiamo come chiamarti.'; n.focus(); return; } es.textContent = `Ecco fatto, ${v}: qui lo studio riceverebbe la richiesta per ${new FormData(f).get('p')}${$('#ansia').checked ? ', con la nota di fare con calma' : ''}. È una prova, non è partito niente.`; });
  if (fermo) return; const m = $('#morde'); gsap.timeline({ scrollTrigger: { trigger: m, start: 'top bottom', end: 'bottom bottom', scrub: 0.5 } }).fromTo('#morde .su', { y: () => -innerHeight * 0.05, opacity: 1 }, { y: 0, ease: 'power2.in' }, 0).fromTo('#morde .giu', { y: () => innerHeight * 0.42 }, { y: 0, ease: 'power2.in' }, 0);
}

/* ---------- testata ---------- */
function testata() { let y0 = scrollY; addEventListener('scroll', () => { const d = scrollY - y0; if (Math.abs(d) < 6) return; $('#testa').classList.toggle('via', d > 0 && scrollY > innerHeight * 1.15); y0 = scrollY; }, { passive: true }); const t = $('#testa'), sc = $$('#allineatori, #paura'), voci = $$('nav a', t), sez = voci.map((a) => $(a.getAttribute('href')).closest('section')); const agg = () => { const y = 44; t.classList.toggle('chiara', sc.some((s) => { const r = s.getBoundingClientRect(); return r.top < y && r.bottom > y; })); sez.forEach((s, i) => { const r = s.getBoundingClientRect(), q = r.top < innerHeight * 0.5 && r.bottom > innerHeight * 0.5; voci[i].classList.toggle('qui', q); q ? voci[i].setAttribute('aria-current', 'true') : voci[i].removeAttribute('aria-current'); }); }; agg(); addEventListener('scroll', agg, { passive: true }); addEventListener('resize', agg); }

/* i bordi a denti spuntano mentre la sezione entra */
if (!fermo) for (const e of ['#bambini', '#paura', '#preventivo']) gsap.fromTo(e, { '--sp': 0 }, { '--sp': 1, ease: 'power2.out', scrollTrigger: { trigger: e, start: 'top 98%', end: 'top 45%', scrub: 0.3 } });

testata(); allineatori(); poltrona(); paura(); preventivo(); contatti();
if (fermo) { const sp = $('#spazz'), m = () => { const p = $('#palco'); p.style.setProperty('--sh', p.clientHeight + 'px'); metti(sp, p.clientWidth * (mob() ? 0.8 : 0.885), p.clientHeight * 0.47); }; sp.decode?.().catch(() => {}).then(m); addEventListener('resize', m); } else {
  document.fonts.ready.then(async () => { const foto = await immagine('media/schiuma.webp'); await $('#spazz').decode?.().catch(() => {}); if (!(await apertura(foto))) { location.search = '?senza'; return; } igiene(foto); await visita(); ScrollTrigger.refresh(); });
}
