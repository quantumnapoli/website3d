// VIVAIO FIORAPERTO — regia. Lo scroll fa crescere il girasole (due riprese vere in time-lapse), poi il fiore apre le piante da interno.
import { gsap, ScrollTrigger, smoothScroll, createPointer, reducedMotion, clamp, lerp, span } from './_shared/engine/flat/index.js';
import { CASA, SCELTA, MESI, oreDiLuce } from './dati.js';
import { annaffia } from './acqua.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
const params = new URLSearchParams(location.search), fermo = reducedMotion || params.has('fermo');
let mobile = matchMedia('(max-width:860px)').matches;
const liscia = (t) => t * t * (3 - 2 * t), fuori = (t) => 1 - (1 - t) ** 3;
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
const scuro = (bg) => ['#2c47f0', '#0b6b45'].includes(bg);

/* ── fotogrammi: una finestra di immagini già decodificate attorno al punto in cui siamo ── */
export function pellicola(nome, n, R) {
  const blob = new Array(n), bmp = new Map(), corso = new Set(); let qui = 0, avviata = null;
  const F = { n, nuovo: false, pronti: 0 };
  const dec = (k) => { if (!blob[k] || bmp.has(k) || corso.has(k)) return; corso.add(k); createImageBitmap(blob[k]).then((b) => { corso.delete(k); if (Math.abs(k - qui) > R + 3) { b.close(); return; } bmp.set(k, b); F.nuovo = true; }, () => corso.delete(k)); };
  F.carica = (inFila) => avviata || (avviata = (async () => {
    const ord = []; if (inFila) for (let k = 0; k < n; k++) ord.push(k); else for (const [a, p] of [[0, 8], [4, 8], [2, 4], [1, 2]]) for (let k = a; k < n; k += p) ord.push(k); let j = 0;
    const uno = async () => { while (j < ord.length) { const k = ord[j++]; try { const r = await fetch(`media/${nome}/${String(k).padStart(2, '0')}.webp`); if (r.ok) { blob[k] = await r.blob(); while (blob[F.pronti]) F.pronti++; if (Math.abs(k - qui) <= R) dec(k); } } catch { /* lo sostituisce il vicino */ } } };
    await Promise.all(Array.from({ length: 6 }, uno));
  })());
  F.prendi = (f) => { qui = Math.round(f); for (let e = 0; e <= R; e++) { dec(qui + e); if (e) dec(qui - e); } for (const [k, b] of bmp) if (Math.abs(k - qui) > R + 3) { b.close(); bmp.delete(k); } const a = Math.floor(f), t = f - a, A = bmp.get(a); if (A) return [A, bmp.get(a + 1), t]; let V = null, d = 99; for (const [k, b] of bmp) if (Math.abs(k - f) < d) { d = Math.abs(k - f); V = b; } return [V, null, 0]; };
  return F;
}
const S1 = mobile ? 'solep' : 'sole', sole = pellicola(S1, 48, 5), semi = pellicola(mobile ? 'semip' : 'semi', 84, 6);

/* ── la serra: vetri colorati sotto una falda che sale verso il fiore ── */
const VETRI = [
  { bg: '#2c47f0', w: 1.12 },
  { bg: '#ffd21f', w: 0.95, p: [{ id: 'falangio', h: 0.4 }] },
  { bg: '#2fd0bb', w: 0.95, p: [{ id: 'ginseng', h: 0.5 }] },
  { bg: '#ff5127', w: 1.05, p: [{ id: 'audrey', h: 0.68 }] },
  { bg: '#8fd6ff', w: 1.05, p: [{ id: 'palma', h: 0.76 }] },
  { bg: '#ff8fbd', w: 2.05 },
];
const VETRI_P = [{ bg: '#2c47f0', w: 1.15 }, { bg: '#ffd21f', w: 0.95, p: [{ id: 'ginseng', h: 0.37 }] }, { bg: '#ff5127', w: 1.05, p: [{ id: 'palma', h: 0.52 }] }, { bg: '#ff8fbd', w: 1.75 }];

costruisci();
viaggio(); scegli(); mese(); file(); consegna(); modulo(); menu();
annaffia({ gsap, ScrollTrigger, clamp, lerp, span, fermo, mobile });

function costruisci() {
  const box = $('#serra'); (mobile ? VETRI_P : VETRI).forEach((v, i) => { const l = el('div', 'lastra'); l.style.background = v.bg; box.append(l); v.l = l; if (!i) l.style.display = 'none'; });
  (mobile ? VETRI_P : VETRI).forEach((v) => (v.p || []).forEach((p) => { const d = el('div', 'vaso', `<img src="media/piante/${p.id}.webp" alt="">`); p.e = d; d._v = v; d._p = p; box.append(d); }));
  $('#stanze').innerHTML = `<h2 class="casa__t" id="casaT">Piante da interno</h2>`;
  CASA.forEach((c) => $('#stanze').append(Object.assign(el('article', 'stanza', `<div class="pianta" style="height:calc(${c.h} * ${mobile ? '50svh' : '86vh'})"><img src="media/piante/${c.id}.webp" alt="${c.nome} in vaso"></div><div class="chi"><h3>${c.nome}</h3><p class="lat"><i lang="la">${c.lat}</i></p><p>${c.testo}</p><dl class="schede"><div><dt>Luce</dt><dd>${c.luce}</dd></div><div><dt>Acqua</dt><dd>${c.acqua}</dd></div><div><dt>Animali</dt><dd>${c.animali}</dd></div></dl></div>`), { style: `--bg:${c.bg};--fg:${c.fg}` })));
}

function viaggio() {
  const V = mobile ? VETRI_P : VETRI, palco = $('#palco'), cielo = $('#cielo'), apre = $('#apre'), stanze = $('#stanze'), st = $$('.stanza'), vasi = $$('.vaso', $('#serra')), titolo = $('#casaT');
  const cF = $('#fiore'), cS = $('#semi'), xF = cF.getContext('2d'), xS = cS.getContext('2d'), dida = $$('.dida').map((d) => ({ d, a: +d.dataset.a, b: +d.dataset.b }));
  const s = { p: 0, pv: 0, su: fermo ? 1 : 0, f: fermo ? 30 : 0, fv: 0 }; let W, H, dpr, w1, yL, yR, yB = 0; const P = createPointer();
  const tot = V.reduce((a, v) => a + v.w, 0);
  function misura() {
    W = palco.clientWidth; H = fermo ? innerHeight : palco.clientHeight; dpr = Math.min(devicePixelRatio || 1, mobile ? 1.75 : 1.5);
    for (const c of [cF, cS]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    yL = H * (mobile ? 0.83 : 0.8); yR = H * (mobile ? 0.5 : 0.14); let x = 0; const base = $('.apre').getBoundingClientRect();
    if (mobile) { yB = base.height + 82; yR = Math.min(Math.max(H * 0.42, yB + 20), H * 0.6); } 
    V.forEach((v) => { v.x = x; v.W = v.w / tot * W; x += v.W; }); w1 = V[0].W;
    s.firma = '';
  }
  const falda = (x) => yL + (yR - yL) * x / W;
  misura(); let wP = innerWidth, hP = innerHeight; addEventListener('resize', () => { if (mobile && innerWidth === wP && Math.abs(innerHeight - hP) < 130) return; wP = innerWidth; hP = innerHeight; misura(); ScrollTrigger.refresh(); });

  const disegna = (cx, F, f, x, y, w, h) => { const [A, B, t0] = F.prendi(f), t = liscia(clamp((t0 - 0.36) / 0.28)); if (!A) return; cx.drawImage(A, x, y, w, h); if (B && t > 0.04) { cx.globalAlpha = t; cx.drawImage(B, x, y, w, h); cx.globalAlpha = 1; } };

  // tempi del viaggio (0..1 su tutto il percorso)
  const T = { apri: [0.004, 0.1], semi: [0.03, 0.44], sale: [0.36, 0.5], via: [0.44, 0.545], fiore: [0.44, 0.6], zoom: [0.585, 0.68], casa: [0.605, 0.675] };
  const casa0 = 0.72, passo = (0.985 - casa0) / (CASA.length - 1);

  function quadro(t, dt) {
    s.pv += (s.p - s.pv) * Math.min(1, dt * 10); if (Math.abs(s.p - s.pv) < 2e-5) s.pv = s.p; const p = fermo ? 0 : s.pv;
    root.classList.toggle('oltre', p > 0.07 || scrollY > innerHeight * 8);
    /* 1. il primo vetro si allarga e spinge via gli altri */
    const a = liscia(span(p, ...T.apri)), xe = lerp(w1, W, a), g0 = 1 - s.su, spinta = xe - w1;
    const y0 = lerp(yL, -2, a) + g0 * H * 0.5, y1 = lerp(falda(w1), -2, fuori(a)) + g0 * H * 0.5;
    cielo.style.clipPath = `polygon(0 ${y0.toFixed(1)}px,${(xe + (a < 1 ? 0.6 : 0)).toFixed(1)}px ${y1.toFixed(1)}px,${(xe + 0.6).toFixed(1)}px 100%,0 100%)`;
    const vetriSu = a < 1; $('#serra').style.visibility = vetriSu ? '' : 'hidden';
    if (vetriSu) {
      V.forEach((v, i) => { if (!i) return; const r = clamp(s.su * 1.9 - i * 0.16), q = (1 - fuori(r)) * H; v.l.style.clipPath = `polygon(${v.x.toFixed(1)}px ${(falda(v.x) + q).toFixed(1)}px,${(v.x + v.W + (i < V.length - 1 ? 0.6 : 0)).toFixed(1)}px ${(falda(v.x + v.W) + q).toFixed(1)}px,${(v.x + v.W + 0.6).toFixed(1)}px 100%,${v.x.toFixed(1)}px 100%)`; v.l.style.transform = `translate3d(${spinta.toFixed(1)}px,0,0)`; });
      vasi.forEach((d, i) => { const v = d._v, q = d._p, im = d.firstChild, h = q.h * H * (mobile ? 1 : clamp(W / H / 1.5, 0.72, 1.08)), k = im.naturalWidth ? im.naturalWidth / im.naturalHeight : 0.7, w = h * k, r = clamp(s.su * 1.8 - 0.35 - i * 0.12), e = r <= 0 ? 0 : 1 - Math.cos(r * 9) * (1 - r) ** 2.4;
        d.style.width = `${w}px`; d.style.transform = `translate3d(${(v.x + v.W / 2 - w / 2 + spinta - P.sx * (6 + i * 5)).toFixed(1)}px,${(H * 0.012).toFixed(1)}px,0) rotate(${(Math.sin(t * 0.7 + i * 1.7) * 0.55 + P.sx * 1.1 + (d._s || 0)).toFixed(2)}deg) scale(${e.toFixed(3)},${e.toFixed(3)})`; });
    }
    const via = liscia(span(p, 0.004, 0.075)); apre.style.transform = `translate3d(0,${(-via * H * 0.95).toFixed(1)}px,0)`; apre.style.visibility = via >= 1 ? 'hidden' : '';
    s.q = lerp(s.q || 0, Math.abs(s.p - s.pv) < 3e-4 ? 1 : 0, Math.min(1, dt * 7));
    /* 2. i semi germogliano; poi la cinepresa sale e i germogli escono dal basso */
    const ss = span(p, ...T.semi), scende = liscia(span(p, ...T.via)), fs0 = lerp(0, 83, ss), fs = lerp(fs0, Math.round(fs0), s.q), vivi = scende < 1;
    if (p > 0.0005 || s.su > 0.9) semi.carica();
    const firma = `${fs.toFixed(2)}|${xe.toFixed(0)}|${scende.toFixed(4)}|${g0.toFixed(3)}`;
    if (vivi && (firma !== s.firma || semi.nuovo)) { s.firma = firma; semi.nuovo = false; xS.setTransform(dpr, 0, 0, dpr, 0, 0); xS.clearRect(0, 0, W, H);
      const ar = mobile ? 719 / 800 : 16 / 9, w = Math.max(W * (mobile ? 1.5 : 1), H * (mobile ? lerp(0.6, 0.84, liscia(span(ss, 0.5, 1))) : 0.94) * ar) * (1 + scende * 0.35), h = w / ar, y = H - h + scende * h * 1.05 + g0 * H * 0.3;
      xS.save(); if (xe < W) { xS.beginPath(); xS.rect(0, 0, xe, H); xS.clip(); } disegna(xS, semi, fs, mobile ? -(w - W) * 0.42 : (W - w) / 2, y + 1, w, h); xS.restore(); }
    cS.style.visibility = vivi ? '' : 'hidden';
    /* 3. il girasole: prima nella serra, poi cresce dietro ai germogli, si apre, riempie lo schermo */
    const z = span(p, ...T.zoom), casaT = liscia(span(p, ...T.casa));
    let f, w, h, x, y, ang = 0; xF.setTransform(dpr, 0, 0, dpr, 0, 0); let c1 = 0, c2 = 0;
    if (a < 1) { // in apertura il fiore sboccia da solo
      const v = V[V.length - 1]; f = Math.min(s.f, Math.max(0, sole.pronti - 1)); h = mobile ? Math.min(H - yB, W * 1.16) : Math.min(H * 0.955, W * 0.56); w = h * 1165 / 960; x = v.x + v.W * (mobile ? 0.42 : 0.5) - w * 0.485 + spinta - P.sx * 26; y = H - h + (1 - fuori(clamp(s.su * 1.8 - 0.5))) * h; ang = Math.sin(t * 0.6) * 0.006 + P.sx * 0.012;
    } else {
      const su = fuori(span(p, ...T.sale)), b = span(p, ...T.fiore), k = lerp(0.78, 1, su), base = mobile ? Math.min(H * 0.74, W * 1.32) : H * 1.0; h = base * k * (1 + b * 0.05); w = h * 1165 / 960;
      const fMax = lerp(0, 30, b); f = z > 0 ? 30 : fMax; x = W * (mobile ? 0.5 : 0.63) - w * 0.485; y = H - h * su; ang = Math.sin(t * 0.55) * 0.005;
      if (z > 0) { const q = z * z * (2.2 - 1.2 * z), g = 1 + q * (mobile ? 5.4 : 4.4), m = liscia(clamp(z * 1.5)); const X = x + w * 0.485, Y = y + h * 0.395; c1 = lerp(X, W / 2, m); c2 = lerp(Y, H * 0.5, m); w *= g; h *= g; x = c1 - w * 0.485; y = c2 - h * 0.395; if (y < -h * 0.02) f = Math.min(47, 30 + span(z, 0.18, 1) * 17); }
    }
    if (a >= 1 && z < 0.6) { f = lerp(f, Math.round(f), s.q); }
    const visF = casaT < 1 && (a < 1 || p > T.sale[0]); cF.style.visibility = visF ? '' : 'hidden';
    if (visF) { xF.clearRect(0, 0, W, H); xF.save(); xF.translate(x + w * 0.485, y + h); xF.rotate(ang); disegna(xF, sole, f, -w * 0.485, -h, w, h); xF.restore(); }
    /* 4. dal centro del fiore si aprono le piante da interno */
    stanze.style.visibility = casaT > 0 ? 'visible' : 'hidden'; if (!fermo) stanze.style.clipPath = casaT >= 1 ? 'none' : `circle(${(casaT ** 1.5 * Math.hypot(W, H) * 0.56).toFixed(1)}px at ${(c1 || W / 2).toFixed(1)}px ${(c2 || H / 2).toFixed(1)}px)`;
    if (casaT > 0 && !fermo) { const q = clamp((p - casa0 + passo * 0.82) / passo, 0, CASA.length - 1); let ora = 0;
      st.forEach((e, i) => { const r = i ? clamp((q - i + 0.9) / 0.9) : 1, b = liscia(r), y = H * 1.32 * (1 - b), y2 = y - H * 0.3 * Math.min(1, (1 - b) * 3); if (b > 0.5) ora = i; const vis = r > 0 && !(i < CASA.length - 1 && q >= i + 1); e.style.visibility = vis ? '' : 'hidden'; if (!vis) return;
        e.style.clipPath = r >= 1 ? 'none' : `polygon(0 ${y.toFixed(1)}px,100% ${y2.toFixed(1)}px,100% 100%,0 100%)`;
        const pi = e._pi || (e._pi = $('.pianta', e)), ch = e._ch || (e._ch = $('.chi', e)), ar = i ? r : casaT, m = clamp((ar - 0.35) / 0.65), osc = m >= 1 ? 0 : Math.sin(m * 12) * (1 - m) * 5;
        pi.style.transform = `translate3d(50%,${((1 - fuori(m)) * H * 0.42).toFixed(1)}px,0) rotate(${(osc + Math.sin(t * 0.6 + i) * 0.5 + P.sx * 0.8).toFixed(2)}deg)`; ch.style.transform = `translate3d(0,${((1 - fuori(clamp((ar - 0.45) / 0.55))) * H * 0.16).toFixed(1)}px,0)`; if (!i) ch.style.opacity = span(ar, 0.4, 0.8).toFixed(2); });
      titolo.style.color = CASA[ora].fg; }
    if (!fermo) dida.forEach(({ d, a: A, b: B }) => { const e = span(p, A, A + 0.018), u = span(p, B - 0.012, B + 0.006), v = e > 0 && u < 1; d.style.visibility = v ? 'visible' : 'hidden'; if (v) { d.style.opacity = (e * (1 - u)).toFixed(3); d.style.transform = `translate3d(0,${((1 - fuori(e)) * 46 - u * 60).toFixed(1)}px,0)`; } });
  }
  s.quadro = quadro;
  if (fermo) { root.classList.add('fermo'); root.classList.remove('is-boot'); const ferma = () => { misura(); s.su = 1; quadro(0, 1); }; ferma(); $$('#serra img').forEach((i) => { if (!i.complete) i.addEventListener('load', ferma); }); addEventListener('load', ferma); const v = V[V.length - 1], d = el('div', 'vaso', `<img src="media/${S1}/30.webp" alt="">`); const hh = () => { const h = mobile ? Math.min(H - yB, W * 1.16) : Math.min(H * 0.955, W * 0.56), w = h * 1165 / 960; d.style.width = `${w}px`; d.style.left = `${v.x + v.W * (mobile ? 0.42 : 0.5) - w * 0.485}px`; }; hh(); addEventListener('resize', hh); $('#serra').append(d); return; }

  sole.carica(true); let visto = true;
  ScrollTrigger.create({ trigger: '#viaggio', start: 'top top', end: 'bottom bottom', onUpdate: (e) => { s.p = e.progress; } });
  new IntersectionObserver(([e]) => { visto = e.isIntersecting; }).observe(palco);
  const lenis = smoothScroll(); if (lenis) root._lenis = lenis;
  gsap.ticker.add((t, d) => { if (visto) quadro(t, Math.min(d / 1000, 0.05)); });
  const via = () => { root.classList.remove('is-boot'); if (params.has('pronto')) { s.su = 1; s.f = 30; return; }
    gsap.to(s, { su: 1, duration: 1.7, ease: 'power1.out' }); gsap.to(s, { f: 30, duration: 3, delay: 0.75, ease: 'power1.inOut' });
    gsap.from('.n0, .n1', { yPercent: 60, autoAlpha: 0, duration: 0.9, stagger: 0.12, ease: 'power3.out' }); gsap.from('.apre p, .apre .bt', { y: 34, autoAlpha: 0, duration: 0.8, delay: 0.35, stagger: 0.1, ease: 'power3.out' }); };
  const caricate = Promise.all($$('#serra img').map((i) => i.decode().catch(() => {}))); Promise.race([Promise.all([caricate, document.fonts.ready]), new Promise((r) => setTimeout(r, 2500))]).then(via);
  vasi.forEach((d) => { d.style.pointerEvents = 'auto'; d.addEventListener('pointerenter', () => { gsap.killTweensOf(d, '_s'); gsap.fromTo(d, { _s: (Math.random() < 0.5 ? -1 : 1) * 5 }, { _s: 0, duration: 1.8, ease: 'elastic.out(1,.25)' }); }); });
}

/* ── quale pianta sta bene da te ── */
function scegli() {
  const box = $('#vetrina'), form = $('#domande'), esito = $('#esito');
  SCELTA.forEach((s) => { const d = el('div', 'posto', `<div class="vetro"></div><figure><img src="media/piante/${s.id}.webp" alt="" loading="lazy"></figure><p>${s.nome}</p>`); d.style.cssText = `--bg:${s.bg};--k:${s.k};--fg:${scuro(s.bg) ? '#fff' : '#0c2f1e'}`; s.d = d; s.v = $('.vetro', d); s.f = $('figure', d); box.append(d); });
  const calcola = (subito) => {
    const g = Object.fromEntries(new FormData(form)), l = +g.luce, t = +g.tempo, an = g.animali === '1';
    const voti = SCELTA.map((s) => { let v = (s.luce[0] === l ? 1 : s.luce.includes(l) ? 0.72 : 0.12) * 0.6 + (s.tempo[0] === t ? 1 : s.tempo.includes(t) ? 0.75 : 0.25) * 0.4; if (an && !s.sicura) v = 0; return v; });
    const ord = SCELTA.map((s, i) => [s, voti[i]]).sort((a, b) => b[1] - a[1]), ok = ord.filter(([s, v], i) => v > 0.55 && i < (an ? 2 : 3)); if (!ok.length) ok.push(ord[0]);
    SCELTA.forEach((s, i) => { const si = ok.some(([o]) => o === s), k = si ? (s === ok[0][0] ? 1 : 0.84) : an && !s.sicura ? 0.3 : 0.42 + voti[i] * 0.12; s.d.classList.toggle('giu', !si && ord.findIndex(([o]) => o === s) > 3); s.d.setAttribute('aria-hidden', String(!si));
      const hV = si ? (s === ok[0][0] ? 6 : 20) : 62 - voti[i] * 14; const o = { duration: subito ? 0 : 1.25, ease: 'elastic.out(1,.55)', delay: subito ? 0 : i * 0.05, overwrite: true };
      gsap.to(s.v, { yPercent: hV, ...o, ease: 'back.out(1.2)' }); gsap.to(s.f, { scale: k, ...o }); });
    esito.innerHTML = ok.map(([s]) => `<p>${s.nome} <span>${s.perche}</span></p>`).join('') + (an ? '<p class="n">Qui mostriamo solo piante non tossiche per cani e gatti.</p>' : ''); };
  form.addEventListener('change', () => calcola(fermo)); form.addEventListener('submit', (e) => e.preventDefault());
  if (fermo) calcola(true); else { gsap.set(SCELTA.map((s) => s.v), { yPercent: 100 }); gsap.set(SCELTA.map((s) => s.f), { scale: 0 }); ScrollTrigger.create({ trigger: box, start: 'top 88%', once: true, onEnter: () => calcola() }); gsap.from('.scegli__t > *, .domande fieldset', { y: 50, autoAlpha: 0, stagger: 0.07, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '#scegli', start: 'top 62%' } }); }
}

/* ── file di fiori che salgono con lo scroll ── */
function file() {
  if (fermo) return; const m = mobile;
  gsap.fromTo('.gerani', { yPercent: m ? 46 : 74 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '#balcone', start: m ? 'top -10%' : 'top 40%', end: m ? 'bottom 92%' : 'bottom 110%', scrub: 0.6 } });
  gsap.fromTo('.campanule', { yPercent: 96 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '#balcone', start: 'bottom 170%', end: 'bottom 74%', scrub: 0.6 } });
  gsap.from('.balcone dl div', { y: 60, autoAlpha: 0, stagger: 0.09, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.balcone dl', start: 'top 80%' } });
  gsap.fromTo('.aroma', { yPercent: 12 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '#orto', start: 'top bottom', end: 'top 15%', scrub: 0.6 } });
  gsap.from('.orto__t h2, .orto__t > p, .orto li', { y: 60, autoAlpha: 0, stagger: 0.08, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.orto__t h2', start: 'top 86%' } });
  gsap.from('.passi p', { y: 60, autoAlpha: 0, stagger: 0.1, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.passi', start: 'top 86%' } });
  gsap.fromTo('#soleFine', { yPercent: 34, rotate: -7 }, { yPercent: 0, rotate: 3, ease: 'none', scrollTrigger: { trigger: '#soleFine', start: 'top bottom', end: 'bottom bottom', scrub: 0.8 } });
}

/* ── cosa piantare questo mese ── */
function mese() {
  const anno = $('#anno'), max = Math.max(...oreDiLuce) + 0.25, col = ['#2c47f0', '#2fd0bb', '#8fd6ff', '#ffd21f', '#ff5127', '#0b6b45'], nome = $('#nomeMese'), dd = $$('#lavori dd'), oggi = new Date().getMonth(), y = (o) => (o - 7.6) / (max - 7.6);
  MESI.forEach((m, i) => { const o = oreDiLuce[i], pr = (oreDiLuce[(i + 11) % 12] + o) / 2, su = (oreDiLuce[(i + 1) % 12] + o) / 2, top = Math.max(pr, su, o), h = y(top), bg = col[i % 6], ore = Math.floor(o), min = Math.round((o - ore) * 60 / 5) * 5; const l = el('label', '', `<input type="radio" name="mese" value="${i}" aria-label="${m.m}, circa ${ore} ore e ${min} minuti di luce"><i></i><span aria-hidden="true"><b class="lungo">${m.m}</b><b class="corto">${m.m[0]}</b><small>${ore}h ${String(min % 60).padStart(2, '0')}</small></span>`); l.style.cssText = `--o:${h};--bg:${bg};--a:${((1 - y(pr) / h) * 100).toFixed(2)}%;--b:${((1 - y(su) / h) * 100).toFixed(2)}%;--fg:${scuro(bg) ? '#fff' : '#0c2f1e'}`; anno.append(l); });
  const scrivi = (i, moto) => { const m = MESI[i], v = [m.orto, m.giardino, m.balcone], met = () => { nome.textContent = m.m.toLowerCase(); $('.mese h2').firstChild.textContent = i === 3 || i === 7 || i === 9 ? 'Cosa piantare ad ' : 'Cosa piantare a '; dd.forEach((d, j) => { d.textContent = v[j]; }); }; if (!moto || fermo) return met(); gsap.timeline().to([nome, ...dd], { y: -18, autoAlpha: 0, duration: 0.18, stagger: 0.02 }).add(met).fromTo([nome, ...dd], { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.45, stagger: 0.05, ease: 'power3.out' }); };
  const inp = $$('input', anno); inp[oggi].checked = true; scrivi(oggi); anno.addEventListener('change', (e) => scrivi(+e.target.value, true));
  if (!fermo) gsap.from('#anno label', { yPercent: 105, stagger: 0.04, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: anno, start: 'top 92%' } });
}

/* ── il carrello che parte carico ── */
function consegna() {
  const carico = $('#carico'), carro = $('#carro'), h = [['falangio', 230], ['audrey', 400], ['ginseng', 250], ['strelitzia', 430], ['felce', 215], ['palma', 410], ['benjamina', 270]];
  h.forEach(([id, a], i) => { if (mobile && (id === 'ginseng' || id === 'benjamina')) return; const m = new Image(); m.src = `media/piante/${id}.webp`; m.alt = ''; m.loading = 'lazy'; m.style.height = `${a * (mobile ? 0.86 : 1)}px`; m._i = i; carico.append(m); });
  const pezzi = $$('img', carico), ruote = $$('.ruota', carro); let p = 0.5, v = 0, x0 = 0, piega = 0, pv = null;
  const metti = () => { const W = innerWidth, L = carro.offsetWidth, k = clamp(W / 1500, mobile ? 0.8 : 0.72, 1.25), x = lerp(-L * k * (mobile ? 0.75 : 0.62), W - L * k * (mobile ? 0.62 : 0.74), p); carro.style.transformOrigin = '0 100%'; carro.style.transform = `translate3d(${x.toFixed(1)}px,0,0) scale(${k.toFixed(3)})`; ruote.forEach((r) => { r.style.transform = `rotate(${(x / k / 33 * 57.3).toFixed(1)}deg)`; }); return x; };
  if (fermo) { carro.style.transform = 'translate3d(2vw,0,0)'; return; }
  let vis = false; ScrollTrigger.create({ trigger: '#strada', start: 'top bottom', end: 'bottom 40%', onToggle: (e) => { vis = e.isActive; }, onUpdate: (e) => { p = e.progress; } }); p = 0; metti();
  gsap.ticker.add((t, d) => { if (!vis) return; const dt = Math.min(d / 1000, 0.05); if (pv === null) pv = p; const mira = p; pv += (mira - pv) * Math.min(1, dt * 5); const s = p; p = pv; const x = metti(); p = s; const vel = (x - x0) / Math.max(dt, 0.008); x0 = x; const f = clamp(-vel / 260, -5, 5) - piega; v += (f * 60 - v * 5) * dt; piega += v * dt; pezzi.forEach((m, i) => { m.style.transform = `rotate(${(piega * (0.7 + (i % 3) * 0.25) + Math.sin(t * 1.1 + i) * 0.4).toFixed(2)}deg)`; }); });
}

function modulo() {
  const f = $('#modulo'), r = $('#risposta'); f.addEventListener('submit', (e) => { e.preventDefault(); const manca = ['nome', 'email'].map((n) => f.elements[n]).find((i) => !i.value.trim() || !i.checkValidity()); if (manca) { manca.setAttribute('aria-invalid', 'true'); r.textContent = manca.name === 'nome' ? 'Scrivi il tuo nome.' : 'Controlla l’indirizzo email.'; manca.focus(); return; } $$('[aria-invalid]', f).forEach((i) => i.removeAttribute('aria-invalid')); const d = { casa: 'in casa', balcone: 'sul balcone', giardino: 'in giardino', orto: 'nell’orto' }[new FormData(f).get('posto')]; r.textContent = `Richiesta pronta, ${f.elements.nome.value.trim()}: piante ${d}. È una dimostrazione, non è partito nessun messaggio.`; });
}
function menu() {
  const b = $('#apri'), chiudi = () => { root.classList.remove('menu-su'); b.setAttribute('aria-expanded', 'false'); b.textContent = 'Menu'; }; b.addEventListener('click', () => { const su = root.classList.toggle('menu-su'); b.setAttribute('aria-expanded', String(su)); b.textContent = su ? 'Chiudi' : 'Menu'; }); $('#menu').addEventListener('click', chiudi); addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('menu-su')) { chiudi(); b.focus(); } });
}
