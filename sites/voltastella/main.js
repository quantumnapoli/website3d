// VOLTASTELLA — regia. Lo scroll fa scorrere una notte vera: s va da 0 (cupola chiusa) a FINE (il Sole sorge e diventa la pagina).
import { gsap, ScrollTrigger, smoothScroll, createPointer, isMobile, reducedMotion, clamp, lerp, span, ease } from './_shared/engine/flat/index.js';
import { creaCielo } from './cielo.js';
import { giorni, orizzonte, corpo, per, altaz, daRaDec } from './astro.js';
import { FIGURE } from './dati/figure.js';
import { STORIE } from './dati.js';
import { sezioni } from './sezioni.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement, Q = new URLSearchParams(location.search);
const FINE = 12, MEZZANOTTE = Date.parse('2027-08-31T00:00:00+02:00'), hm = (h, m) => h * 60 + m;
let lenis = null, vai = null; const mie = new Set();
const pagina = sezioni({ mie, vaiA: (el) => { if (lenis) lenis.scrollTo(el, { duration: 1.2, force: true }); else scrollTo({ top: el, behavior: 'smooth' }); } });

/* menu */
const bm = $('#apriMenu'), menu = $('#menu'), chiudi = () => { root.classList.remove('menu-su'); bm.setAttribute('aria-expanded', 'false'); };
bm.addEventListener('click', () => { const v = root.classList.toggle('menu-su'); bm.setAttribute('aria-expanded', String(v)); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('menu-su')) { chiudi(); bm.focus(); } });
$$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => { const t = $(a.getAttribute('href')); if (!t) return; if (a.dataset.tipo) $(`input[value="${a.dataset.tipo}"]`).checked = true; chiudi(); if (lenis) { e.preventDefault(); lenis.scrollTo(t.id === 'cima' ? 0 : t, { duration: 1.6, force: true }); history.replaceState(null, '', a.getAttribute('href')); t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); } }));
new IntersectionObserver(([e]) => root.classList.toggle('giorno', !e.isIntersecting), { rootMargin: '0px 0px -92% 0px' }).observe($('#notte'));

if (!reducedMotion && !Q.has('fermo')) avvia().catch((e) => { console.info('Versione con immagini fisse:', e.message); root.classList.remove('vivo'); root.classList.add('fermo'); pagina.ferma(); }); else pagina.ferma();

async function avvia() {
  const palco = $('#palco'), cv = $('#gl'), sg = $('#segni'), cx = sg.getContext('2d'), pf = isMobile ? '-p' : '';
  if (!document.createElement('canvas').getContext('webgl2')) throw new Error('WebGL assente');
  const cielo = await creaCielo(cv, { stelle: 'dati/stelle.bin', via: 'media/vialattea.webp', foto: { saturno: `media/saturno${pf}.webp`, titano: 'media/titano.webp', dione: 'media/dione.webp' } });
  const P = createPointer(), st = { s: 0, v: 0, entra: 0 };

  /* le figure: versori, stato del disegno */
  const FIG = Object.entries(FIGURE).map(([id, f]) => ({ id, e: f.s.map((x) => daRaDec(x[0], x[1])), nomi: f.s.map((x) => x[3]), mag: f.s.map((x) => x[2]), l: f.l.map(([a, b]) => ({ a, b, t: 0, mia: false, auto: 0 })), px: [], tocc: new Set(), ult: null, fatta: false, polso: 0, alfa: 0 })), figura = Object.fromEntries(FIG.map((f) => [f.id, f]));
  const centro = (f) => { const v = [0, 0, 0]; f.e.forEach((e) => e.forEach((x, i) => { v[i] += x; })); const m = Math.hypot(...v); return v.map((x) => x / m); };

  /* la scaletta: ogni tappa ha un'ora vera e la direzione in cui la sua costellazione si trova a quell'ora */
  const TAPPE = [{ f: 'scorpione', a: 1.5, b: 3, t: [hm(20, 52), hm(21, 15)] }, { f: 'cigno', a: 3.5, b: 5, t: [hm(21, 50), hm(22, 15)] }, { f: 'cassiopea', a: 5.5, b: 6.8, t: [hm(24, 5), hm(24, 30)] }, { f: 'saturno', a: 7.2, b: 9.25, t: [hm(25, 50), hm(26, 5)] }, { f: 'orione', a: 9.55, b: 11, t: [hm(28, 30), hm(28, 55)] }];
  const kf = (l, s) => { if (s <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (s <= l[i][0]) return lerp(l[i - 1][1], l[i][1], ease((s - l[i - 1][0]) / (l[i][0] - l[i - 1][0]))); return l.at(-1)[1]; };
  const lin = (l, s) => { if (s <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (s <= l[i][0]) return lerp(l[i - 1][1], l[i][1], (s - l[i - 1][0]) / (l[i][0] - l[i - 1][0])); return l.at(-1)[1]; };
  const ORE = [[0, hm(20, 2)], [1, hm(20, 22)], ...TAPPE.flatMap((t) => [[t.a, t.t[0]], [t.b, t.t[1]]]), [FINE - 0.15, hm(30, 34)]], momento = (min) => giorni(MEZZANOTTE + min * 6e4), alle = (min, e) => altaz(per(orizzonte(momento(min)), e));
  const eSat = corpo('saturno', momento(hm(25, 58)));
  $$('.tappa').forEach((el) => { const t = TAPPE.find((x) => x.f === el.dataset.f); t.el = el; t.at = $('.attesa', el); t.st = $('.storia', el); t.passi = $$('.passo', el); });

  let W, H, mob, dpr, qual = 1, K = {};
  function misura() {
    W = palco.clientWidth; H = palco.clientHeight; mob = W < 761; dpr = Math.min(devicePixelRatio || 1, mob ? 2 : 1.5) * qual; if (W * H * dpr * dpr > 3.4e6) dpr = Math.max(0.6, Math.sqrt(3.4e6 / (W * H)));
    cielo.misura(W, H, dpr); sg.width = Math.round(W * dpr); sg.height = Math.round(H * dpr);
    const lato = mob ? Math.min(W * 0.41, H * 0.24) : Math.min(W * 0.27, H * 0.35), OX = mob ? 0 : 0.27, OY = mob ? 0.3 : 0.1;
    const cam = { az: [], alt: [], fov: [], ox: [], oy: [] }, agg = (s, o) => { for (const k in cam) cam[k].push([s, o[k]]); };
    const f0 = mob ? 112 : 104, yOr = mob ? 0.665 : 0.655, sc = 2 * Math.tan(f0 * Math.PI / 720), a0 = 2 * Math.atan((yOr * 2 - 1) * sc / 2) * 180 / Math.PI;
    agg(0, { az: 238, alt: a0, fov: f0, ox: 0, oy: 0 }); agg(0.9, { az: 236, alt: a0 + 4, fov: f0 - 8, ox: 0, oy: 0 });
    for (const t of TAPPE) {
      const sat = t.f === 'saturno', c = sat ? eSat : centro(figura[t.f]), h = alle((t.t[0] + t.t[1]) / 2, c); let g;
      if (sat) g = { az: h.az, alt: h.alt, fov: mob ? 80 : 58, ox: 0, oy: 0 };
      else { const r = Math.max(...figura[t.f].e.map((e) => 2 * Math.tan(Math.acos(Math.min(1, e[0] * c[0] + e[1] * c[1] + e[2] * c[2])) / 2))); g = { az: h.az, alt: h.alt, fov: Math.min(100, Math.atan(r * (H / 2) / lato / 2) * 720 / Math.PI), ox: OX, oy: OY }; }
      t.cam = g; agg(t.a, g); if (!sat) agg(t.b, { ...g, fov: g.fov * 0.97 });
    }
    // dopo Saturno il cielo ricompare già rivolto a est
    const o = TAPPE[4].cam; for (const k in cam) cam[k] = cam[k].filter(([s]) => s < 9.2 || s >= 9.55); agg(FINE - 0.35, { az: 79, alt: mob ? 16 : 13, fov: mob ? 74 : 62, ox: 0, oy: 0 }); for (const k in cam) cam[k].sort((a, b) => a[0] - b[0]);
    K = cam; K.o = o; arco();
  }
  const camera = (s) => {
    const c = {}; for (const k of ['az', 'alt', 'fov', 'ox', 'oy']) c[k] = kf(K[k], s);
    if (s > 7.2 && s < 9.2) { const g = TAPPE[3].cam, u = span(s, 7.45, 8.15); Object.assign(c, g); c.fov = Math.exp(lerp(Math.log(g.fov), Math.log(0.02), Math.pow(u, 1.25))); }
    if (s >= 9.2 && s < 9.55) { Object.assign(c, K.o); c.fov = K.o.fov * lerp(1.6, 1, ease(span(s, 9.2, 9.55))); }
    return c;
  };

  /* l'arco delle ore */
  const na = $('#arco'), svA = $('svg', na), pb = $('.arco__b', na), pv = $('.arco__v', na), ora = $('#ora'), nodi = [];
  TAPPE.forEach((t) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'arco__n'; b.setAttribute('aria-label', `${t.f === 'saturno' ? 'Saturno' : STORIE[t.f][0]}, ore ${ore(t.t[0])}`); b.innerHTML = '<i></i>'; b.addEventListener('click', () => vai(t.f === 'saturno' ? 8.75 : t.a + 0.5)); na.append(b); nodi.push(b); });
  function ore(m) { const h = Math.floor(m / 60) % 24, k = Math.floor(m % 60); return `${h}:${String(k).padStart(2, '0')}`; }
  const yA = (u) => H - (mob ? 26 : 30) - Math.sin(u * Math.PI) * (mob ? 14 : 26), xA = (u) => lerp(mob ? 24 : 48, W - (mob ? 24 : 48), u);
  function arco() { let d = ''; for (let i = 0; i <= 40; i++) d += `${i ? 'L' : 'M'}${xA(i / 40).toFixed(1)} ${yA(i / 40).toFixed(1)}`; svA.setAttribute('viewBox', `0 0 ${W} ${H}`); pb.setAttribute('d', d); pv.setAttribute('d', d); pv.style.strokeDasharray = pv.getTotalLength(); st.lung = pv.getTotalLength(); nodi.forEach((b, i) => { const t = TAPPE[i], u = ((t.a + t.b) / 2) / FINE; b.style.transform = `translate(${xA(u) - 22}px,${yA(u) - 22}px)`; }); }

  misura(); addEventListener('resize', () => { const w = W; misura(); if (w !== W) ScrollTrigger.refresh(); });

  /* ---------- il gesto: unire le stelle ---------- */
  const G = { giu: false, x: 0, y: 0, sopra: null, elastico: false, id: null }, bu = $('#unisci'), butT = $('span', bu), extra = $('#extra'), stato = $('#stato');
  const attiva = () => TAPPE.find((t) => t.f !== 'saturno' && st.v > t.a - 0.22 && st.v < t.b + 0.18);
  const libera = () => st.v > 1.15 && !(st.v > 7.3 && st.v < 9.5) && st.v < 11.4;
  function vicina(x, y, raggio) { let b = null, d = raggio; if (!libera()) return null; const at = attiva(); for (const f of FIG) for (let i = 0; i < f.px.length; i++) { const p = f.px[i]; if (!p.v) continue; const e = Math.hypot(p.x - x, p.y - y) * (at && f.id === at.f ? 0.75 : 1); if (e < d) { d = e; b = { f, i }; } } return b; }
  function percorso(f, da, a) { const v = new Map([[da, null]]), c = [da]; while (c.length) { const n = c.shift(); if (n === a) break; for (const l of f.l) { const m = l.a === n ? l.b : l.b === n ? l.a : -1; if (m >= 0 && !v.has(m)) { v.set(m, [n, l]); c.push(m); } } } const r = []; let k = a; while (v.get(k)) { const [n, l] = v.get(k); r.unshift([n, l]); k = n; } return r; }
  function tocca(f, i) {
    if (f.fatta) return; f.polso = 1; f.onda = { i, t: performance.now() };
    if (f.ult === null) { f.ult = i; f.tocc.add(i); return; }
    if (f.ult === i) return; let ri = 0;
    for (const [da, l] of percorso(f, f.ult, i)) { if (!l.mia) { l.mia = true; l.da = da; gsap.to(l, { t: 1, duration: 0.42, delay: ri++ * 0.12, ease: 'power2.out' }); } f.tocc.add(l.a); f.tocc.add(l.b); }
    f.ult = i; if (f.tocc.size === f.e.length) completa(f, ri * 0.12 + 0.3);
  }
  function completa(f, att = 0) {
    f.fatta = true; f.l.forEach((l) => { if (!l.mia) { l.mia = true; l.da = l.a; gsap.to(l, { t: 1, duration: 0.5, delay: att, ease: 'power2.out' }); } });
    gsap.fromTo(f, { lampo: 0 }, { lampo: 1, duration: 1.5, delay: att, ease: 'power2.out' }); mie.add(f.id); pagina.accendi(f.id); const [n, a, b] = STORIE[f.id]; stato.textContent = `${n}. ${a} ${b}`;
    if (navigator.vibrate) try { navigator.vibrate(18); } catch { /* niente vibrazione */ }
    const t = TAPPE.find((x) => x.f === f.id); if (!(t && attiva() === t)) { $('h2', extra).textContent = n; $('p', extra).textContent = `${a} ${b}`; extra.classList.add('su'); clearTimeout(st.ex); st.ex = setTimeout(() => extra.classList.remove('su'), 6500); }
  }
  const pos = (e) => { const r = palco.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  palco.addEventListener('pointerdown', (e) => { if (e.button || e.target.closest('button,a')) return; const [x, y] = pos(e), n = vicina(x, y, e.pointerType === 'mouse' ? 26 : 34); if (!n) { G.elastico = false; return; } G.giu = true; G.x = x; G.y = y; G.f = n.f; G.elastico = true; if (e.pointerType === 'mouse') e.preventDefault(); tocca(n.f, n.i); });
  addEventListener('pointermove', (e) => { const r = palco.getBoundingClientRect(); if (r.bottom < 0) return; const [x, y] = pos(e); G.x = x; G.y = y; const n = e.pointerType === 'mouse' || G.giu ? vicina(x, y, G.giu ? 30 : 26) : null; G.sopra = n; palco.classList.toggle('mira', !!n); if (G.giu && n && n.f === G.f) tocca(n.f, n.i); }, { passive: true });
  const su = () => { G.giu = false; G.elastico = false; }; addEventListener('pointerup', su); addEventListener('pointercancel', su);
  // il dito che parte da una stella disegna; da ogni altro punto la pagina scorre come sempre
  palco.addEventListener('touchstart', (e) => { if (e.touches.length > 1 || e.target.closest('button,a')) return; const [x, y] = pos(e.touches[0]); if (vicina(x, y, 34)) e.preventDefault(); }, { passive: false });
  bu.addEventListener('click', () => { const t = attiva(); if (!t) return; const f = figura[t.f]; if (f.fatta) return; if (f.ult === null) { tocca(f, 0); const l = f.l.find((k) => k.a === 0 || k.b === 0); tocca(f, l.a === 0 ? l.b : l.a); return; } const l = f.l.find((k) => !k.mia && (f.tocc.has(k.a) || f.tocc.has(k.b))); if (!l) return; f.ult = f.tocc.has(l.a) ? l.a : l.b; tocca(f, f.ult === l.a ? l.b : l.a); });

  /* ---------- disegno ---------- */
  const sala = $('#sala'), astri = $$('.astro').map((el) => ({ el, z: +el.dataset.z, sat: el.classList.contains('a-saturno') })), nomi = $$('.nome'), testo = $('.apre__t'), apre = $('#apre'), sole = $('#sole'), km = $('#km'), metro = $('.metro'), testa = $('#testa');
  const opa = (el, v, y) => { const o = clamp(v).toFixed(3), k = o + (y ?? ''); if (el._o === k) return; el._o = k; el.style.opacity = o; el.style.visibility = v < 0.004 ? 'hidden' : 'visible'; if (y !== undefined) el.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`; };
  const ORO = '255,213,138', FREDDO = '190,222,232';
  function segni(s, now, a) {
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H); cx.lineCap = 'round'; const at = attiva(), ok = libera();
    for (const f of FIG) {
      const mia = at && at.f === f.id; f.alfa += ((ok ? 1 : 0) - f.alfa) * 0.12; if (f.alfa < 0.01) continue; f.polso *= 0.95; const t = TAPPE.find((x) => x.f === f.id), aut = t && !f.fatta ? ease(span(s, t.b - 0.42, t.b - 0.12)) : 0; if (t && !f.fatta) t.auto = aut;
      const L = f.l.length; f.l.forEach((l, i) => { const p = f.px[l.a], q = f.px[l.b]; if (p.z < 0.1 || q.z < 0.1 || !p.v || !q.v) return; const ta = clamp(aut * L - i), u = l.mia ? Math.max(l.t, ta) : ta; if (u <= 0) return; let A = p, B = q; if (l.mia && l.da === l.b) { A = q; B = p; } const d = Math.hypot(B.x - A.x, B.y - A.y), m = Math.min(7, d * 0.2), ux = (B.x - A.x) / d, uy = (B.y - A.y) / d, x0 = A.x + ux * m, y0 = A.y + uy * m, x1 = lerp(x0, B.x - ux * m, u), y1 = lerp(y0, B.y - uy * m, u); cx.strokeStyle = l.mia ? `rgba(${ORO},${(0.95 * f.alfa).toFixed(3)})` : `rgba(${FREDDO},${(0.5 * f.alfa).toFixed(3)})`; cx.lineWidth = l.mia ? 1.8 : 1.2; cx.beginPath(); cx.moveTo(x0, y0); cx.lineTo(x1, y1); cx.stroke(); });
      if (mia && !f.fatta && aut < 0.05) { const v = f.alfa * ease(span(s, at.a - 0.2, at.a + 0.05)); f.px.forEach((p, i) => { if (!p.v) return; const preso = f.tocc.has(i), puls = 0.5 + 0.5 * Math.sin(now * 2.4 - i * 0.55); cx.strokeStyle = `rgba(${ORO},${(v * (preso ? 0.95 : 0.35 + puls * 0.5)).toFixed(3)})`; cx.lineWidth = 1.4; cx.beginPath(); cx.arc(p.x, p.y, preso ? 8 : 10 + puls * 3, 0, 7); cx.stroke(); }); }
      if (f.onda) { const u = (performance.now() - f.onda.t) / 700, p = f.px[f.onda.i]; if (u < 1) { cx.strokeStyle = `rgba(${ORO},${(1 - u) * 0.8})`; cx.lineWidth = 1.6; cx.beginPath(); cx.arc(p.x, p.y, 8 + u * 34, 0, 7); cx.stroke(); } else f.onda = null; }
      if (f.lampo > 0 && f.lampo < 1) f.px.forEach((p, i) => { if (!p.v) return; const u = clamp(f.lampo * 1.8 - i * 0.05); if (u <= 0 || u >= 1) return; const g = cx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 34); g.addColorStop(0, `rgba(${ORO},${0.55 * (1 - u)})`); g.addColorStop(1, `rgba(${ORO},0)`); cx.fillStyle = g; cx.fillRect(p.x - 34, p.y - 34, 68, 68); });
      // nomi delle stelle, quando la figura è completa o sotto il puntatore
      const nv = (f.fatta ? 1 : aut) * f.alfa * (mia || !t ? 1 : 0.25); cx.font = `400 ${mob ? 13 : 14}px Voltastella, sans-serif`; cx.textBaseline = 'middle';
      f.px.forEach((p, i) => { const h = G.sopra && G.sopra.f === f && G.sopra.i === i; if (!f.nomi[i] || !p.v || (!h && (nv < 0.05 || f.mag[i] > (mob ? 2.285 : 2.35)))) return; cx.fillStyle = `rgba(233,241,240,${h ? 1 : 0.82 * nv})`; const dx = p.x > W - 100 ? -14 : 14; cx.textAlign = dx < 0 ? 'right' : 'left'; cx.fillText(f.nomi[i], p.x + dx, p.y - 9); });
    }
    if (G.sopra && ok && !G.sopra.f.fatta) { const p = G.sopra.f.px[G.sopra.i]; cx.strokeStyle = `rgba(${ORO},1)`; cx.lineWidth = 1.8; cx.beginPath(); cx.arc(p.x, p.y, 15, 0, 7); cx.stroke(); }
    if (G.elastico && G.f && !G.f.fatta && G.f.ult !== null) { const p = G.f.px[G.f.ult]; cx.strokeStyle = `rgba(${ORO},.7)`; cx.lineWidth = 1.4; cx.setLineDash([3, 6]); cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(G.x, G.y); cx.stroke(); cx.setLineDash([]); }
    const an = span(s, 7.1, 7.25) * (1 - span(s, 7.52, 7.64)); if (an > 0) { cx.strokeStyle = `rgba(${ORO},${an})`; cx.lineWidth = 1.6; cx.beginPath(); cx.arc(a.x, a.y, 20 + 3 * Math.sin(now * 2.4), 0, 7); cx.stroke(); }
    if (a.oc > 0) { const m = Math.hypot(W, H) / 2 + 20, r = a.r; if (r < m) { cx.fillStyle = `rgba(3,6,8,${a.oc})`; cx.beginPath(); cx.rect(0, 0, W, H); cx.moveTo(a.x + r, a.y); cx.arc(a.x, a.y, r, 0, Math.PI * 2); cx.fill('evenodd'); cx.strokeStyle = `rgba(150,180,185,${0.35 * a.oc})`; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(a.x, a.y, r + 1, 0, 7); cx.stroke(); } }
  }

  const KM0 = 1293563000;
  function quadro(now, dt) {
    st.v += (st.s - st.v) * Math.min(1, dt * (mob ? 11 : 8)); if (Math.abs(st.s - st.v) < 0.0004) st.v = st.s; const s = st.v, c = camera(s);
    const min = lin(ORE, s), d = momento(min), Qm = orizzonte(d), vs = per(Qm, corpo('sole', d)), as = altaz(vs), respiro = s < 1 ? 1 : 0;
    cielo.camera({ ...c, az: c.az + P.sx * (c.fov > 20 ? 1.6 : 0) * (0.4 + respiro * 0.8), alt: c.alt - P.sy * (c.fov > 20 ? 1.1 : 0) });
    for (const f of FIG) f.px = f.e.map((e) => { const h = per(Qm, e), [x, y, z] = cielo.proietta(h); return { x, y, z, v: z > 0.05 && h[2] > 0.045 && x > -40 && x < W + 40 && y > -40 && y < H + 40 }; });

    /* Saturno: puntino, oculare, viaggio, passaggio accanto */
    const foto = [], S = {}; let forza = 1, buio = 0, piu = clamp(1 + (60 - c.fov) / 90, 0.85, 1.35); if (s > 6.9 && s < 9.6) {
      const [px, py] = cielo.proietta(per(Qm, eSat)), m = Math.min(W, H), re = mob ? W * 0.42 : H * 0.34, yy = mob ? H * 0.4 : H * 0.5, xx = mob ? W / 2 : W * 0.64;
      const zo = span(s, 7.45, 8.15), oc = ease(span(s, 7.62, 7.95)) * (1 - span(s, 8.38, 8.62)); S.x = lerp(px, xx, ease(span(s, 7.5, 8.0))); S.y = lerp(py, yy, ease(span(s, 7.5, 8.0)));
      const tele = re * 0.85 * ease(span(s, 7.82, 8.15)), grande = mob ? W * 1.12 : Math.min(W * 0.72, H * 1.36), vi = ease(span(s, 8.3, 8.78)), fuori = Math.pow(span(s, 8.98, 9.44), 2.1);
      const l = lerp(tele, grande, vi) * (1 + fuori * 3.2), xf = lerp(S.x, mob ? W * 0.5 : W * 0.605, vi) - fuori * W * 0.35, yf = lerp(S.y, mob ? H * 0.36 : H * 0.43, vi) + fuori * (H * 0.75 + grande * 1.35) + Math.sin(now * 0.5) * 4 * vi;
      if (tele > 1) foto.push({ id: 'saturno', x: xf + P.sx * -10 * vi, y: yf + P.sy * -8 * vi, l, rot: lerp(0.42, 0.2, vi) + fuori * 0.25, op: span(s, 7.84, 7.96) * (1 - span(s, 9.42, 9.46)) });
      const ti = span(s, 8.48, 8.98); if (ti > 0 && ti < 1) { const q = Math.pow(ti, 1.7); foto.push({ id: 'titano', x: lerp(W * 0.66, W * 1.32, q), y: lerp(H * 0.42, H * 0.98, q), l: lerp(3, m * 0.42, q), op: span(ti, 0, 0.12), ombra: 1, rot: 0 }); }
      const di = span(s, 9.02, 9.5); if (di > 0 && di < 1) { const q = Math.pow(di, 1.8); foto.push({ id: 'dione', x: lerp(W * 0.56, -W * 0.3, q), y: lerp(H * 0.4, -H * 0.15, q), l: lerp(4, m * 0.62, q), op: span(di, 0, 0.1), ombra: 1, rot: 0.3 }); }
      S.r = lerp(Math.hypot(W, H) * 0.62, re, ease(span(s, 7.62, 7.95))) + ease(span(s, 8.28, 8.62)) * Math.hypot(W, H); S.oc = s < 7.6 ? 0 : oc > 0 ? 0.985 * span(s, 7.6, 7.85) * (1 - span(s, 8.5, 8.62)) : 0;
      buio = ease(span(s, 7.5, 7.95)) * (1 - ease(span(s, 9.25, 9.55))) * 1; piu += zo * 0.6 * (1 - span(s, 8.3, 8.5)); forza = (1 - span(s, 7.82, 7.95) * 0.0) * (s < 9.1 ? 1 : span(s, 9.24, 9.5)); if (s > 9.1 && s < 9.24) forza = 0;
      const kk = s < 7.45 ? KM0 : Math.exp(lerp(Math.log(KM0), Math.log(1.1e6), ease(span(s, 8.2, 8.86)))) , kt = s > 9.05 ? 1.1e6 : kk; const txt = (Math.round(kt / 1000) * 1000).toLocaleString('it-IT'); if (km.textContent !== txt) km.textContent = txt; opa(metro, span(s, 7.2, 7.35) * (1 - span(s, 9.02, 9.12)));
    } else opa(metro, 0);
    cielo.pianeti([...(s < 7.88 || s > 9.2 ? [[eSat, 0.35, 0.95]] : []), [corpo('marte', d), 1.3, 1.6], [corpo('giove', d), -1.7, 0.75], [corpo('venere', d), -3.9, 0.5]]);

    const apri = s < 1.55 ? Math.pow(span(s, 0.3, 1.5), 1.7) * 3.25 : 3.3, luci = (1 - ease(span(s, 0.08, 0.55))) * (0.25 + 0.75 * st.entra);
    cielo.disegna({ Q: Qm, sole: vs, altSole: as.alt, apri, luci, azCupola: 238, tempo: now, buio, stelle: forza * (s < 0.6 ? lerp(0.8, 1, span(s, 0, 0.6)) : 1), piu, lim: s < 0.35 ? 5.2 : buio > 0.5 ? 11 : undefined, foto });
    const segniOn = s > 1; if (segniOn || st.pulire) { segni(s, now, { x: S.x ?? W / 2, y: S.y ?? H / 2, r: S.r ?? 1e4, oc: S.oc || 0 }); st.pulire = segniOn; }

    /* apertura: pianeti, nome, sala */
    if (s < 1.3 || st.ap) { st.ap = s < 1.3; opa(apre, s < 1.28 ? 1 : 0);
      const via = ease(span(s, 0.02, 0.95)); nomi.forEach((n) => { n.style.opacity = (1 - span(s, 0.12, 0.5)) * st.entra; n.style.transform = `translate3d(${(P.sx * -6).toFixed(1)}px,${(-via * H * 0.3 + (1 - st.entra) * 30).toFixed(1)}px,0) scale(${(1 + via * 0.12).toFixed(3)})`; });
      const [ox, oy] = cielo.proietta(per(Qm, eSat)); void ox; void oy;
      astri.forEach((a, i) => { const e = clamp(st.entra * 1.5 - i * 0.16), on = Math.sin(now * (0.5 + i * 0.13) + i * 1.9), v = Math.pow(ease(span(s, 0.02, 0.8 + i * 0.05)), 1.25), lato = a.sat ? 0.1 : [0, -1, 1, 1][i]; a.el.style.opacity = (e * (1 - span(s, 0.62, 0.9))).toFixed(3); a.el.style.transform = `translate3d(${(P.sx * 18 * a.z + lato * v * W * 0.22).toFixed(1)}px,${(P.sy * 12 * a.z + on * 7 * a.z + (1 - e) * 60 - v * H * 0.24).toFixed(1)}px,0) scale(${((0.82 + 0.18 * e) * (1 - v * 0.985)).toFixed(4)}) rotate(${(a.sat ? -9 + on * 0.5 : on * 1.2).toFixed(2)}deg)`; });
      const giu = Math.pow(span(s, 0.1, 1.2), 1.4); sala.style.transform = `translate3d(${(P.sx * 9).toFixed(1)}px,${(giu * H * 0.62 + P.sy * 4).toFixed(1)}px,0) scale(${(1.03 + giu * 0.35).toFixed(4)})`; sala.style.filter = `brightness(${(lerp(0.4, 1, luci)).toFixed(3)})`; opa(testo, (1 - span(s, 0.03, 0.2)) * span(st.entra, 0.5, 1), -span(s, 0.03, 0.25) * 40); }

    /* testi delle tappe */
    for (const t of TAPPE) { const v = span(s, t.a - 0.12, t.a + 0.08) * (1 - span(s, t.b - 0.02, t.b + 0.14)), f = figura[t.f]; opa(t.el, v); if (v <= 0) continue;
      if (f) { const sv = f.fatta || t.auto > 0.85; t.k = (t.k ?? 0) + ((sv ? 1 : 0) - (t.k ?? 0)) * Math.min(1, dt * 5); opa(t.at, 1 - t.k * 2, -t.k * 26); opa(t.st, t.k * 2 - 1, (1 - t.k) * 30); }
      else { const [a, b, z] = t.passi; opa(a, 1 - span(s, 7.62, 7.74), -span(s, 7.62, 7.74) * 22); opa(b, span(s, 7.86, 7.98) * (1 - span(s, 8.28, 8.38)), (1 - span(s, 7.86, 7.98)) * 22 - span(s, 8.28, 8.38) * 22); opa(z, span(s, 8.74, 8.86) * (1 - span(s, 9.02, 9.14)), (1 - span(s, 8.74, 8.86)) * 26); } }
    const at = attiva(), f = at && figura[at.f], vb = at ? span(s, at.a, at.a + 0.12) * (1 - span(s, at.b - 0.42, at.b - 0.34)) * (f.fatta ? 0 : 1) : 0; opa(bu, vb); if (at) { const tx = f.tocc.size > 1 ? `Unisci la prossima, ${f.tocc.size} di ${f.e.length}` : 'Unisci due stelle'; if (butT.textContent !== tx) butT.textContent = tx; } bu.tabIndex = vb > 0.5 ? 0 : -1;

    /* arco delle ore e alba */
    const u = clamp(s / FINE), oo = ore(min); opa(na, span(s, 0.75, 1.1) * (1 - span(s, 11.45, 11.6))); pv.style.strokeDashoffset = st.lung * (1 - u); ora.style.transform = `translate(${xA(u).toFixed(1)}px,${yA(u).toFixed(1)}px) translate(-50%,-160%)`; if (ora.textContent !== oo) ora.textContent = oo; nodi.forEach((b, i) => { b.classList.toggle('on', s > TAPPE[i].a - 0.1); });
    const al = span(s, 11.52, 11.97); if (al > 0) { const [x] = cielo.proietta(vs); root.classList.toggle('giorno', al > 0.8); const r = Math.hypot(W, H) * 1.75, y = H * (mob ? 0.62 : 0.68); sole.style.visibility = 'visible'; sole.style.transform = `translate3d(${lerp(clamp(x, 0, W), W / 2, al).toFixed(1)}px,${y.toFixed(1)}px,0) scale(${(Math.pow(al, 2.2) * r / 50 + 0.35 * span(al, 0, 0.15)).toFixed(4)})`; } else { if (sole.style.visibility !== 'hidden') root.classList.remove('giorno'); sole.style.visibility = 'hidden'; }
    testa.classList.toggle('sottile', s > 0.4);
    if (s > 5.5 || Q.has('s')) cielo.caricaFoto();
  }

  /* via */
  lenis = smoothScroll(); const notte = $('#notte'); await document.fonts.ready;
  root.classList.remove('fermo'); root.classList.add('vivo'); misura();
  const yDi = (s) => notte.offsetTop + (s / FINE) * (notte.offsetHeight - innerHeight);
  vai = (s, subito) => { const t = clamp(Math.abs(s - st.s) * 0.75, 1.2, 4.5); if (subito) { if (lenis) lenis.scrollTo(yDi(s), { immediate: true, force: true }); else scrollTo(0, yDi(s)); st.s = st.v = s; } else if (lenis) lenis.scrollTo(yDi(s), { duration: t, force: true, easing: (x) => (x < 0.5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2) }); else scrollTo({ top: yDi(s), behavior: 'smooth' }); };
  ScrollTrigger.create({ trigger: notte, start: 'top top', end: 'bottom bottom', onUpdate: (e) => { st.s = e.progress * FINE; }, onRefresh: (e) => { st.s = e.progress * FINE; } });
  let vista = true; new IntersectionObserver(([e]) => { vista = e.isIntersecting; }).observe(notte);
  pagina.viva(); ScrollTrigger.refresh(); st.v = st.s; let t0 = performance.now();
  if (location.hash && $(location.hash)) setTimeout(() => $(location.hash).scrollIntoView(), 60);
  gsap.to(st, { entra: 1, duration: 2.2, ease: 'power3.out', delay: 0.1 }); if (st.s > 0.3) st.entra = 1;
  // se il dispositivo fatica, si abbassa la risoluzione del cielo, non la fluidità
  let lenti = 0, conta = 0;
  gsap.ticker.add(() => { const n = performance.now(), vero = (n - t0) / 1000, dt = Math.min(0.06, vero); t0 = n; if (!vista || document.hidden) return; quadro(n / 1000, dt); if (vero < 0.5) { conta++; if (vero > 0.027) lenti++; } if (conta >= 60) { if (lenti > 32 && qual > 0.6) { qual -= 0.2; misura(); quadro(n / 1000, 0.001); } lenti = conta = 0; } });
  if (/^(127\.0\.0\.1|localhost)$/.test(location.hostname)) window.__V = { st, vai, figura, completa, cielo, TAPPE, quadro, K, get W() { return W; }, get H() { return H; } };
}
