// CERACHIARA — regia. u = quante schermate si sono scorse nel viaggio:
// 0 apertura, 0.15–1.5 il miele sale, 1.5–2.9 dentro il miele, 2.7–4 il miele resta appeso e cola,
// 3.5–7.4 l'arnia si apre, 7.4–9.6 le celle si riempiono, 9.5–10.9 si entra nel favo, 10.7–11.4 cola il miele dei vasetti.
import { gsap, ScrollTrigger, smoothScroll, createPointer, isMobile, reducedMotion, clamp, span, lerp, ease } from './_shared/engine/flat/index.js';
import { MIELI, TINTE, TARGA } from './dati.js';
import { Miele, carica, dita } from './miele.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement, M = 'media/', params = new URLSearchParams(location.search);
const mob = isMobile || innerWidth / innerHeight < 0.95, rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const GLI = rgb('#cdc5f1'), AMB = rgb('#eda32f');
let fermo = reducedMotion || params.has('fermo');
const mescola = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
const lenis = fermo ? null : smoothScroll(), P = createPointer();
if (!fermo) ScrollTrigger.config({ ignoreMobileResize: true });

/* ---------- sequenza dell'arnia: file scaricati una volta, solo i fotogrammi vicini restano decodificati ---------- */
function sequenza(dir, N, raggio) {
  const blob = [], bm = new Map(), corso = new Set(); let via = false;
  const nome = (i) => `${dir}${String(i).padStart(2, '0')}.webp`;
  const decodifica = async (i) => { if (!blob[i] || bm.has(i) || corso.has(i)) return; corso.add(i); try { bm.set(i, await createImageBitmap(blob[i])); } catch { /* resta il vicino */ } corso.delete(i); };
  return {
    async carica() { if (via) return; via = true; const ord = [...Array(N).keys()].sort((a, b) => (a % 4 ? 1 : 0) - (b % 4 ? 1 : 0) || a - b); const f = async () => { while (ord.length) { const i = ord.shift(); try { blob[i] = await (await fetch(nome(i))).blob(); } catch { /* fotogramma saltato */ } } }; await Promise.all([f(), f(), f(), f()]); },
    prendi(k) { for (let d = 0; d <= raggio; d++) { if (k + d < N) decodifica(k + d); if (k - d >= 0) decodifica(k - d); } for (const [i, b] of bm) if (Math.abs(i - k) > raggio + 3) { b.close(); bm.delete(i); } let m = null; for (const i of bm.keys()) if (m === null || Math.abs(i - k) < Math.abs(m - k)) m = i; return m === null ? null : [m, bm.get(m)]; },
  };
}
/* qualità adattiva: se il disegno resta lento si abbassa la risoluzione del miele */
function regola(V) { let s = 0, n = 0; return (dt) => { s += dt; if (++n < 45) return; const m = s / n; s = n = 0; if (m > 0.026 && V.q > 0.5) { V.q = Math.max(0.5, V.q * 0.8); V.misura(); } }; }

/* ---------- viaggio ---------- */
const TEL = { g: [0.05, 0.2766, 0.9], p: [0.0222, 0.4045, 0.9556] }; // riquadro del telaino nell'ultimo fotogramma
const FAVO = [0.43317, 0.11314, 0.3031, 0.56934];
async function viaggio() {
  const cv = $('#miele'), ca = $('#arnia'), cx = ca.getContext('2d'), sez = $('#viaggio'); let V; try { if (params.has('senza')) throw 0; V = new Miele(cv, mob ? 1.7 : 1.5); } catch (e) { return senza(e); }
  const [cuc, mas] = await Promise.all([carica(M + 'cucchiaio.webp'), carica(M + 'cucchiaio-m.webp'), document.fonts.load('80px Belleza')]); V.immagine('tC', cuc); V.immagine('tM', mas);
  const seq = sequenza(`${M}arnia/${mob ? 'p' : 'g'}/`, 40, mob ? 4 : 6), qual = regola(V);
  const apre = $('#apre'), gr = $('.grande', apre), dice = $('.dice', apre), art = $$('#testi article'), pic = $('h1 span', apre);
  art.forEach((a) => { const h = $('h2', a), t = h.textContent; h.setAttribute('aria-label', t); h.innerHTML = t.split(' ').map((w) => `<span class="w" aria-hidden="true"><span class="c">${w}</span></span>`).join(' '); a.pz = $$('.c', h); a.par = $('p', a); });
  const MIL = MIELI[2].sig;

  /* fiori: x, y del centro (frazioni di schermo), larghezza in vw, profondità, rotazione */
  const POSA = mob
    ? { lav: [0.93, 0.27, 15, 1.1, 14], fio: [0.8, 0.115, 27, 0.9, 0], tri: [0.1, 0.44, 24, 1.5, -20], fog: [0.97, 0.535, 32, 1.7, 30], fi2: [0.34, 0.5, 9, 0.6, 40] }
    : { lav: [0.785, 0.2, 6.6, 0.8, 14], fio: [0.915, 0.24, 15, 1.1, 0], tri: [0.965, 0.66, 11.5, 1.7, 10], fog: [0.045, 0.86, 15, 1.9, -28], fi2: [0.36, 0.5, 4.6, 0.6, 40] };
  const voli = Object.entries(POSA).map(([k, p], i) => ({ el: $('.f.' + k), p, i, e: 0 }));

  let W, H, u = 0, uv = 0, vivo = true, pre = false, riga = 0, corpo = 0; const en = { c: 0, g: 0, t: 0, d: 0 };
  const testo = document.createElement('canvas'), tx = testo.getContext('2d');
  const scrivi = () => { const q = V.dpr; testo.width = Math.round(W * q); testo.height = Math.round(H * q); tx.setTransform(q, 0, 0, q, 0, 0); const cs = getComputedStyle(gr), fs = parseFloat(cs.fontSize), r = gr.getBoundingClientRect(), pr = apre.getBoundingClientRect(); tx.font = `400 ${fs}px Belleza`; tx.textAlign = 'center'; tx.textBaseline = 'alphabetic'; const m = tx.measureText('Cerachiara'); if (m.width > W * 0.955) tx.font = `400 ${fs * W * 0.955 / m.width}px Belleza`; tx.fillStyle = '#000'; riga = r.top - pr.top + r.height * 0.9; corpo = fs; tx.fillText('Cerachiara', W / 2, riga); V.immagine('tT', testo); };
  const misura = () => { V.misura(); W = V.W; H = V.H; const q = Math.min(devicePixelRatio || 1, 1.5); ca.width = Math.round(W * q); ca.height = Math.round(H * q); ult = -1; voli.forEach((v) => { v.w = v.p[2] / 100 * W * (mob ? 1 : Math.min(1, H * 1.9 / W)); v.h = v.w * v.el.getAttribute('height') / v.el.getAttribute('width'); v.el.style.width = v.w + 'px'; }); scrivi(); };
  let ult = -1; misura(); let wPrec = innerWidth, hPrec = innerHeight; addEventListener('resize', () => { if (mob && innerWidth === wPrec && Math.abs(innerHeight - hPrec) < 140) return; wPrec = innerWidth; hPrec = innerHeight; misura(); });
  const leggi = () => { u = (scrollY - sez.offsetTop) / innerHeight; }; ScrollTrigger.create({ trigger: sez, start: 'top top', end: 'bottom bottom', onUpdate: leggi, onRefresh: leggi });
  new IntersectionObserver(([e]) => { vivo = e.isIntersecting; }).observe(sez);
  const vis = (el, o) => { const s = o.toFixed(3); if (el._o === s) return; el._o = s; el.style.opacity = s; el.style.visibility = o < 0.004 ? 'hidden' : 'visible'; };
  const riquadro = (f = 39) => { const A = mob ? 720 / 1120 : 1.6, pieno = Math.max(W, H * A), w = mob ? lerp(pieno, W * 1.03, ease(span(f, 31, 38))) : pieno, h = w / A; return [(W - w) / 2, (H - h) * (mob ? 0.5 : 0.6), w, h]; };
  // entrata/uscita di ogni testo del viaggio
  const T = [[1.52, 2.72], [3.86, 5.05], [5.2, 6.65], [7.55, 9.0], [9.75, 10.72]], FIN = sez.offsetHeight / innerHeight - 1, K = 11.4 / FIN;

  function quadro(t, dt) {
    qual(dt); const x = clamp(u * K, 0, 11.4); uv += (x - uv) * Math.min(1, dt * 10); if (Math.abs(x - uv) < 0.0004) uv = x; const g = uv;
    const o = { t, sig: MIL, bg: [...GLI, 1], fondo: [1, 0.97, 0.9] };
    /* apertura: cucchiaio, filo, pozza che sale */
    const sale = span(g, 0.12, 1.5), dentro = g >= 1.5 && g < 2.75;
    if (g < 1.6) {
      const cw = mob ? W * 1.22 : Math.min(W * 0.58, H * 1.06), ch = cw * 1390 / 1500, e = 1 - (1 - en.c) ** 3, cxs = W * 0.6435 - cw * 0.829, cys = mob ? Math.min(H * 0.02, riga - corpo * 0.78 - H * 0.035 - ch * 0.866) : H * 0.6 - ch * 0.866;
      const x0 = cxs + P.sx * -9 - (1 - e) * W * 0.5, y0 = cys + P.sy * -6 - (1 - e) * H * 0.7 - sale * H * 0.25;
      o.C = [x0, y0, cw, ch]; o.Cr = [x0, y0, (1 - e) * -0.35 + Math.sin(t * 0.6) * 0.004]; o.uT = en.t;
      const sx = x0 + cw * 0.829, sy = y0 + ch * 0.8, liv = lerp(mob ? riga + H * 0.03 : H * 0.955, -70, ease(sale) ** 0.9);
      if (en.g > 0.01) { const gi = lerp(sy, liv + 40, en.g); o.S = [sx, sy, cw * 0.034, cw * (en.g < 1 ? 0.017 : 0.0105)]; o.S2 = [en.g < 1 ? gi : liv + 60, H * 0.14, W * 0.006 * en.g, 5]; if (en.g >= 1) { const m = Math.min(1, (t - en.f) / 2.2); o.mo = [cw * (mob ? 0.045 : 0.062) * ease(clamp(m)), liv]; } }
      o.L = en.g >= 1 ? liv + (1 - ease(clamp((t - en.f) / 2))) * 90 : 1e5; o.Lr = 46; o.uT *= 1 - span(g, 1.2, 1.5);
      o.bg = [...mescola(GLI, [1, 0.96, 0.82], span(g, 0.7, 1.5)), 1];
    } else if (g < 4.3) {
      /* il miele resta sopra di noi: il bordo scorre via e le colate si allungano */
      o.bg = [0, 0, 0, 0]; const k = span(g, 2.72, 4.25); o.B = lerp(H * 1.06, -H * 0.9, k); o.G = dita(W, H, span(k, 0.0, 0.9), 1, 1); o.fondo = [1, 0.96, 0.82]; if (k <= 0) { o.B = -1000; o.L = -70; o.Lr = 46; o.bg = [1, 0.96, 0.82, 1]; }
    } else o.bg = [0, 0, 0, 0];
    /* arnia */
    if (g > 0.6 && !pre) { pre = true; seq.carica(); for (const [n, f] of [['tV', 'telaio-vuoto'], ['tP', 'telaio-pieno'], ['tO', 'ordine'], ['tF', 'favo']]) carica(M + f + '.webp').then((im) => im && V.immagine(n, im)); }
    const mostra = g > 2.6 && g < 7.75; ca.style.visibility = mostra ? 'visible' : 'hidden';
    if (g > 1.2 && g < 9) { const fv = ease(span(g, 3.75, 7.4)) * 0.35 * 39 + span(g, 3.75, 7.4) * 0.65 * 39, f = !mob && Math.abs(x - g) < 0.004 ? Math.round(fv / 3) * 3 : Math.round(fv), /* da fermi si posa sul fotogramma più definito (uno ogni tre) */ r = seq.prendi(f); if (r && mostra && r[0] !== ult) { ult = r[0]; const q = ca.width / W, [a, b, c, d] = riquadro(r[0]); cx.setTransform(q, 0, 0, q, 0, 0); cx.clearRect(0, 0, W, H); cx.imageSmoothingQuality = 'high'; cx.drawImage(r[1], a, b, c, d); if (d < H - 2) for (const [y, v] of [[b, 1], [b + d, -1]]) { const s = d * 0.16 * v, gr = cx.createLinearGradient(0, y, 0, y + s); gr.addColorStop(0, '#000'); gr.addColorStop(1, '#0000'); cx.globalCompositeOperation = 'destination-out'; cx.fillStyle = gr; cx.fillRect(0, Math.min(y - v, y + s), W, Math.abs(s) + 1); cx.globalCompositeOperation = 'source-over'; } } }
    /* telaino: si riempie, poi ci si entra */
    if (g > 7.4) {
      const [a, b, c, d] = riquadro(), R = TEL[mob ? 'p' : 'g'], z = span(g, 9.35, 10.95), w0 = R[2] * c, h0 = w0 * 0.327, x0 = a + R[0] * c, y0 = b + R[1] * d;
      const zf = Math.max(W / (w0 * FAVO[2]), H / (h0 * FAVO[3])) * 1.04, sc = Math.exp(Math.log(zf) * ease(z)), fx = FAVO[0] + FAVO[2] / 2, fy = FAVO[1] + FAVO[3] / 2, ez = sc <= 1 ? 0 : (1 - 1 / sc) / (1 - 1 / zf);
      const cx0 = lerp(x0 + w0 * fx, W / 2, ez), cy0 = lerp(y0 + h0 * fy, H / 2, ez), al = mob ? 0 : -H * 0.09 * ease(span(g, 7.5, 7.9)) * (1 - ez);
      o.F = [cx0 - w0 * sc * fx, cy0 - h0 * sc * fy + al, w0 * sc, h0 * sc]; o.Ff = [span(g, 7.85, 8.9), span(g, 8.75, 9.6), ease(span(sc, 1.5, 2.6)), ease(span(g, 7.42, 7.6))]; o.Fr = FAVO; if (g > 7.6) ca.style.visibility = 'hidden';
      o.bg = [0, 0, 0, 0];
      /* il miele dei vasetti scende e apre la sezione dopo */
      const k = span(g, 10.55, 11.4); if (k > 0) { o.B = lerp(-60, H * 1.02, ease(k)); o.G = dita(W, H, Math.min(1, k * 1.7), 2, 0.8); o.fondo = [1, 0.92, 0.7]; o.piatto = span(k, 0.55, 0.97); o.cP = AMB; }
    }
    V.disegna(o);
    /* fiori */
    const via = span(g, 0.05, 1.15); if (via < 1 || !voli.chiuso) { voli.chiuso = via >= 1; for (const v of voli) { const [px, py, , d, r] = v.p, on = Math.sin(t * (0.5 + v.i * 0.09) + v.i * 1.9), e = 1 - (1 - v.e) ** 3; v.el.style.transform = `translate3d(${(px * W - v.w / 2 + P.sx * 22 * d).toFixed(1)}px,${(py * H - v.h / 2 + on * 10 * d + P.sy * 14 * d - via * H * (0.35 + d * 0.62) - (1 - e) * H * 0.6).toFixed(1)}px,0) rotate(${(r + on * 4 + via * 30 * (v.i % 2 ? 1 : -1) + (1 - e) * 60).toFixed(2)}deg)`; v.el.style.opacity = Math.min(1, v.e * 3) * (via >= 1 ? 0 : 1); } }
    const va = span(g, 0.1, 0.5); vis(dice, en.d * (1 - va)); dice.style.transform = `translateY(${(-va * 60 + (1 - en.d) * 30).toFixed(1)}px)`; vis(pic, en.d * (1 - va)); apre.style.visibility = va < 1 ? 'visible' : 'hidden';
    art.forEach((a, i) => { const [s, f] = T[i], e = span(g, s, s + 0.32), w = span(g, f - 0.22, f), on = e > 0 && w < 1; vis(a, on ? (mob && (i === 1 || i === 2 || i === 4) ? span(e, 0.05, 0.4) * (1 - span(w, 0.2, 0.7)) : i === 4 ? Math.min(1, e * 2) * (1 - w) : 1) : 0); if (!on) return; const n = a.pz.length; a.pz.forEach((c, j) => { c.style.transform = `translateY(${(112 * (1 - ease(span(e, j / n * 0.5, 0.5 + j / n * 0.5))) - 118 * ease(span(w, j / n * 0.4, 0.6 + j / n * 0.4))).toFixed(1)}%)`; }); a.par.style.opacity = span(e, 0.45, 1) * (1 - span(w, 0, 0.6)); });
  }
  let t0 = performance.now(); root.classList.remove('is-boot'); root.classList.add('is-ready');
  gsap.ticker.add(() => { const n = performance.now(), dt = Math.min(0.08, (n - t0) / 1000); t0 = n; if (vivo && !document.hidden) quadro(n / 1000, dt); });
  const tl = gsap.timeline(); en.f = 1e9; tl.to(en, { t: 1, duration: 0.9, ease: 'power2.out' }, 0).to(en, { c: 1, duration: 1.3, ease: 'power1.out' }, 0.1).to(en, { g: 1, duration: 0.75, ease: 'power2.in', onComplete: () => { en.f = performance.now() / 1000; } }, 1.05).to(en, { d: 1, duration: 0.9, ease: 'power2.out' }, 0.55); voli.forEach((v, i) => tl.to(v, { e: 1, duration: 1.4, ease: 'power1.out' }, 0.3 + i * 0.08));
  if (scrollY > 60 || params.has('subito')) { tl.progress(1); en.f = performance.now() / 1000 - 9; }
}
function senza() { fermo = true; root.classList.add('fermo'); root.classList.remove('is-boot'); $$('.vaso__f').forEach((e) => gsap.set(e, { clearProps: 'transform' })); }

/* ---------- i quattro mieli ---------- */
const FIORI = { trifoglio: ['4%', '-6%', '31vw', -14], lavanda: ['9%', '-12%', '15vw', -16], millefiori: ['-11%', '-16%', '44vw', 0], bosco: ['-8%', '6%', '46vw', 8] };
const FM = { trifoglio: ['58%', '-7%', '52vw', 14], lavanda: ['76%', '-4%', '24vw', 12], millefiori: ['-24%', '-9%', '78vw', 0], bosco: ['-22%', '-6%', '88vw', 160] };
function mieli() {
  const bin = $('#binario'), sez = $('#mieli');
  MIELI.forEach((m) => { const [x, y, w, r] = (mob ? FM : FIORI)[m.id], a = document.createElement('article'); a.className = 'vaso'; a.style.setProperty('--c', m.pagina); a.innerHTML = `<img class="vaso__f" src="${M}${m.fiore}.webp" alt="" loading="lazy" style="left:${x};top:${y};width:${w};rotate:${r}deg"><div class="vaso__j"><img src="${M}vaso-${m.id}.webp" alt="Vasetto di miele: ${m.nome}" width="900" height="1146" loading="lazy"><img src="${M}vaso-${m.id}-sopra.webp" alt="" width="900" height="1146" loading="lazy"></div><div class="vaso__t"><h3>${m.nome}</h3><dl><div><dt>Colore</dt><dd>${m.colore}</dd></div><div><dt>Consistenza</dt><dd>${m.densita}</dd></div><div><dt>Sapore</dt><dd>${m.sapore}</dd></div><div><dt>Sta bene con</dt><dd>${m.con}</dd></div></dl><a class="bt" href="#cola" data-m="${m.id}">Guardalo colare</a></div>`; bin.append(a); });
  bin.addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (!b) return; scegliMiele(b.dataset.m); if (lenis) { e.preventDefault(); lenis.scrollTo('#cola', { duration: 1.6 }); } });
  if (fermo) return;
  const V = $$('.vaso', bin);
  if (mob) { V.forEach((v) => { gsap.fromTo($('.vaso__f', v), { yPercent: 16, rotation: -14 }, { yPercent: -8, rotation: 8, ease: 'none', scrollTrigger: { trigger: v, start: 'top bottom', end: 'bottom top', scrub: true } }); gsap.from($$('.vaso__j img', v), { y: 90, scale: 0.86, ease: 'power2.out', scrollTrigger: { trigger: v, start: 'top 85%', end: 'top top', scrub: true } }); }); return; }
  const corsa = () => bin.scrollWidth - innerWidth, tw = gsap.to(bin, { x: () => -corsa(), ease: 'none', scrollTrigger: { trigger: sez, pin: true, start: 'top top', end: () => '+=' + corsa() * 0.9, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1 } });
  V.forEach((v) => {
    const st = { trigger: v, containerAnimation: tw, start: 'left right', end: 'right left', scrub: true };
    gsap.fromTo($('.vaso__f', v), { xPercent: 26, rotation: -16 }, { xPercent: -26, rotation: 16, ease: 'none', scrollTrigger: st });
    gsap.fromTo($$('.vaso__j img', v), { x: () => innerWidth * 0.12 }, { x: () => innerWidth * -0.12, ease: 'none', scrollTrigger: { ...st } });
    gsap.from([$('h3', v), ...$$('dl > div', v), $('.bt', v)], { y: 60, autoAlpha: 0, stagger: 0.08, duration: 0.7, ease: 'power3.out', scrollTrigger: { trigger: v, containerAnimation: tw, start: 'left 45%', toggleActions: 'play none none none' } });
  });
  // chi arriva con il tabulatore vede la scheda giusta
  bin.addEventListener('focusin', (e) => { const v = e.target.closest('.vaso'); if (!v || !e.target.matches(':focus-visible')) return; const s = tw.scrollTrigger; const y = s.start + Math.min(v.offsetLeft, corsa()) / corsa() * (s.end - s.start); lenis ? lenis.scrollTo(y, { immediate: true }) : scrollTo(0, y); });
}

/* ---------- fallo colare ---------- */
let scegliMiele = () => {};
async function versa() {
  const box = $('#scelta'), esito = $('#esito'), sez = $('#cola'), bt = $('#versa'), presa = $('#presa'), chi = $('#chiuso'); let m = MIELI[2]; const st = { k: 0, lv: 0, col: [...m.sig], rat: [...m.ratio], pag: rgb(m.pagina), sp: m.spesso, op: 0 };
  box.innerHTML = MIELI.map((b) => `<button type="button" role="radio" data-id="${b.id}" aria-checked="${b === m}" tabindex="${b === m ? 0 : -1}"><img src="${M}${b.fiore}.webp" alt="">${b.nome}</button>`).join(''); const bs = $$('button', box);
  let V = null, giu = false, pieno = false, get = null, cade = 0, incl = 0, ang = -0.5, goccia = 2.4, x0 = 0, visto = false;
  const coperto = () => { for (const i of $$('img', chi)) i.src = `${M}vaso-${m.id}-sopra.webp`; };
  const texV = (id) => carica(`${M}vaso-nudo-${id}.webp`).then((im) => { if (im && V && id === m.id) V.immagine('tJp', im); });
  const svuota = () => { pieno = false; bt.disabled = false; $('span', bt).textContent = 'Tieni premuto'; gsap.killTweensOf(chi.children); gsap.set(chi, { visibility: 'hidden' }); gsap.to(st, { lv: 0, duration: 0.5, ease: 'power2.inOut', overwrite: 'auto' }); bt.style.setProperty('--k', 0); };
  scegliMiele = (id) => { const n = MIELI.find((b) => b.id === id); bs.forEach((b) => { const v = b.dataset.id === id; b.setAttribute('aria-checked', v); b.tabIndex = v ? 0 : -1; }); if (n === m) return; m = n; svuota(); esito.textContent = m.cola; const a = { ...st, col: [...st.col], rat: [...st.rat], pag: [...st.pag] }, p = rgb(m.pagina), q = { k: 0 }; gsap.to(q, { k: 1, duration: 0.8, ease: 'power2.inOut', onUpdate() { st.col = mescola(a.col, m.sig, q.k); st.rat = mescola(a.rat, m.ratio, q.k); st.pag = mescola(a.pag, p, q.k); st.sp = lerp(a.sp, m.spesso, q.k); sez.style.setProperty('--cp', `rgb(${st.pag.map((v) => Math.round(v * 255)).join()})`); } }); texV(id); };
  box.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) scegliMiele(b.dataset.id); });
  box.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const i = (bs.indexOf(document.activeElement) + d + 4) % 4; bs[i].focus(); scegliMiele(bs[i].dataset.id); });
  esito.textContent = m.cola; if (fermo) return;
  try { V = new Miele($('#versatoio'), mob ? 1.7 : 1.5); } catch { return; }
  const inizia = (e) => { if (pieno) { if (e.type !== 'pointerdown' || e.currentTarget === bt) svuota(); return; } giu = true; x0 = e.clientX || 0; if (e.pointerId !== undefined) e.currentTarget.setPointerCapture?.(e.pointerId); }, smetti = () => { giu = false; incl = 0; };
  for (const el of [bt, presa]) {
    el.addEventListener('pointerdown', inizia); el.addEventListener('pointermove', (e) => { if (giu) incl = clamp((e.clientX - x0) / (mob ? 120 : 260), -0.6, 1); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) el.addEventListener(n, smetti);
    el.addEventListener('contextmenu', (e) => e.preventDefault()); el.addEventListener('keydown', (e) => { if (e.key !== ' ' && e.key !== 'Enter') return; e.preventDefault(); if (!e.repeat) inizia(e); }); el.addEventListener('keyup', smetti);
  }
  let W, H, vivo = false; const qual = regola(V);
  const misura = () => { V.misura(); W = V.W; H = V.H; }; misura(); addEventListener('resize', misura);
  new IntersectionObserver(async ([e]) => { vivo = e.isIntersecting; if (vivo && !visto) { visto = true; const [c, k, j] = await Promise.all([carica(M + 'cucchiaio.webp'), carica(M + 'cucchiaio-m.webp'), carica(M + 'vaso-vuoto.webp')]); V.immagine('tC', c); V.immagine('tM', k); V.immagine('tJv', j); texV(m.id); st.op = 1; } }, { rootMargin: '60% 0px' }).observe(sez);
  const fine = () => { pieno = true; giu = false; coperto(); $('span', bt).textContent = 'Versa di nuovo'; esito.textContent = `Ecco il tuo vasetto di ${m.nome.toLowerCase()}. ${m.sapore}.`; const [tp, ca] = chi.children; gsap.set(chi, { visibility: 'visible' }); gsap.fromTo(tp, { y: -H * 0.6, rotation: -14, autoAlpha: 1 }, { y: 0, rotation: 0, duration: 0.95, delay: 0.5, ease: 'bounce.out' }); gsap.fromTo(ca, { clipPath: 'inset(25% 100% 0 0)' }, { clipPath: 'inset(25% 0% 0 0)', duration: 0.8, delay: 1.15, ease: 'power2.inOut' }); };
  let t0 = performance.now();
  gsap.ticker.add(() => {
    const n = performance.now(), dt = Math.min(0.08, (n - t0) / 1000), t = n / 1000; t0 = n; if (!vivo || !st.op || document.hidden) return; qual(dt);
    const jh = mob ? Math.min(H * 0.4, W * 0.95) : Math.min(H * 0.66, W * 0.42), jw = jh * 900 / 1146, jx = (mob ? W * 0.5 : W * 0.585) - jw / 2, jy = mob ? H * 0.155 : H * 0.95 - jh, cxj = jx + jw / 2;
    const giusto = giu && !pieno, forza = giusto ? 1 + incl * 0.6 : 0, mir = giusto ? 0.02 + incl * 0.16 : -0.3; ang += (mir - ang) * Math.min(1, dt * 3.2 * Math.sqrt(m.flusso)); const esce = ang > -0.1;
    const yl = lerp(0.925, 0.312, st.lv), liv = jy + jh * yl;
    /* cucchiaio: il bordo da cui esce il miele sta sempre sopra il centro del vasetto */
    const cw = mob ? W * 0.92 : Math.max(W * 0.46, jw * 1.45), ch = cw * 1390 / 1500, bx = cw * 0.829, by = ch * 0.62, px = cxj, pv = jy - (mob ? H * 0.02 : H * 0.075), X = px - bx, Y = pv - by; goccia += ((giusto ? 1.45 : 2.4) - goccia) * Math.min(1, dt * 3 * m.flusso); const dy = ch * (0.266 / goccia - 0.02), py = pv + Math.cos(ang) * dy, pxs = px - Math.sin(ang) * dy;
    const o = { t, sig: st.col, rat: st.rat, bg: [...st.pag, 1], fondo: [1, 1, 1], opaco: 0, versa: goccia + Math.sin(t * 1.7) * 0.04, C: [X, Y, cw, ch], Cr: [px, pv, ang], J: [jx, jy, jw, jh], Jl: [yl, 0.405, 0.016, st.lv > 0.002 ? 1 : 0] };
    /* il filo parte, cade, poi si stacca in fondo quando si lascia */
    if (esce && giusto && !get) get = { a: 0, c: 0, v: 0 };
    if (get) { get.v += dt * H * 2.6 * m.flusso; if (giusto || get.a < 0.05) get.a = Math.min(1, get.a + get.v * dt / (liv - py)); else { get.a = Math.min(1, get.a + get.v * dt / (liv - py)); get.c += dt * (0.9 + get.c * 5) * m.flusso; } if (giusto && get.c > 0) get = { a: 0, c: 0, v: 0 }; if (get.c > 1.05) get = null; }
    if (get) { const w = cw * 0.0125 * st.sp * (0.8 + forza * 0.3), cima = py + get.c * (liv - py); o.S = [pxs, get.c > 0 ? cima : cima - 50, get.c > 0 ? w * 0.5 : cw * 0.034, w]; o.S2 = [lerp(py, liv + (get.a >= 1 ? 8 : 0), get.a), H * 0.05, get.a >= 1 && get.c === 0 ? jw * 0.016 * (0.4 + m.flusso) : 0, 3 + 4.5 * m.flusso]; if (get.a >= 1 && get.c < 0.9) { cade = Math.min(1, cade + dt * 2); if (!pieno) st.lv = Math.min(1, st.lv + dt * 0.27 * m.flusso * Math.max(0.25, forza)); } } else cade = Math.max(0, cade - dt * 0.8);
    if (cade > 0.02 && st.lv > 0.01 && !pieno) o.mo = [jw * 0.12 * m.spesso * cade * (1.3 - st.lv * 0.4), liv + 3]; o.S2 ||= [0, 1, 0, 1]; if (cade > 0.02 && !o.S) o.S = [pxs, 0, 0, 0];
    if (st.lv >= 1 && !pieno) fine(); if (!pieno) { const k = st.lv.toFixed(3); if (bt._k !== k) { bt._k = k; bt.style.setProperty('--k', k); } }
    V.disegna(o); chi.style.width = jw + 'px'; chi.style.height = jh + 'px'; chi.style.transform = `translate(${jx}px,${jy}px)`;
  });
}

/* ---------- adozione ---------- */
function matrice(w, h, q) { // omografia dal rettangolo w×h ai quattro angoli della targhetta
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q, a1 = x1 - x2, a2 = x3 - x2, a3 = x0 - x1 + x2 - x3, b1 = y1 - y2, b2 = y3 - y2, b3 = y0 - y1 + y2 - y3, d = a1 * b2 - a2 * b1, g = (a3 * b2 - a2 * b3) / d, i = (a1 * b3 - a3 * b1) / d;
  return [(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + i * x3) / h, (y3 - y0 + i * y3) / h, 0, i / h, 0, 0, 1, 0, x0, y0, 0, 1];
}
function adotta() {
  const im = $('#casetta'), ta = $('#targa'), sp = $('span', ta), nome = $('#nome'), tin = $('#tinte'), nota = $('#notaA');
  const posa = () => { const w = im.clientWidth; ta.style.transform = `matrix3d(${matrice(240, 66, TARGA.map(([x, y]) => [x * w, y * w])).join()})`; sp.style.transform = 'none'; const l = sp.offsetWidth; sp.style.transform = l > 212 ? `scale(${212 / l})` : 'none'; }; posa(); new ResizeObserver(posa).observe(im); document.fonts.ready.then(posa);
  nome.addEventListener('input', () => { sp.textContent = nome.value.trim() || 'Il tuo nome'; posa(); if (!fermo) gsap.fromTo(ta, { opacity: 0.4 }, { opacity: 1, duration: 0.3 }); });
  tin.innerHTML = TINTE.map(([c, n], i) => `<button type="button" role="radio" aria-checked="${!i}" tabindex="${i ? -1 : 0}" aria-label="${n}" style="--t:#${c}"></button>`).join(''); tin.setAttribute('role', 'radiogroup'); tin.setAttribute('aria-label', 'Colore della cassetta'); const bs = $$('button', tin);
  const metti = (i) => { bs.forEach((b, j) => { b.setAttribute('aria-checked', i === j); b.tabIndex = i === j ? 0 : -1; }); const s = `${M}arnia-${TINTE[i][0]}.webp`; carica(s).then(() => { im.src = s; if (!fermo) gsap.fromTo(im.parentNode, { y: -16 }, { y: 0, duration: 0.7, ease: 'bounce.out' }); }); };
  bs.forEach((b, i) => { b.addEventListener('click', () => metti(i)); b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const k = (i + d + 4) % 4; bs[k].focus(); metti(k); }); });
  $('#modulo').addEventListener('submit', (e) => { e.preventDefault(); if (!nome.value.trim()) { nota.textContent = 'Scrivi un nome per la targhetta.'; nome.focus(); return; } nota.textContent = `L’arnia di ${nome.value.trim()} è pronta. È una prova: non abbiamo inviato nulla.`; });
  $('#scrivi').addEventListener('submit', (e) => { e.preventDefault(); const m = $('#mail'), ok = /.+@.+\..+/.test(m.value); $('#notaC').textContent = ok ? 'Messaggio di prova completato. Non è stato inviato nulla.' : 'Controlla l’indirizzo email.'; if (!ok) m.focus(); });
  if (fermo) return;
  gsap.from('.casetta', { y: 120, rotation: -4, ease: 'power2.out', scrollTrigger: { trigger: '.adotta', start: 'top 70%', end: 'top 5%', scrub: 0.6 } });
  gsap.from('.ricevi li', { yPercent: 60, autoAlpha: 0, stagger: 0.12, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '.ricevi', start: 'top 88%' } });
  gsap.fromTo('.mg', { yPercent: 40, rotation: -26 }, { yPercent: -4, rotation: 4, ease: 'none', scrollTrigger: { trigger: '.domande', start: 'top bottom', end: 'bottom top', scrub: 0.8 } });
}

/* ---------- comune ---------- */
function comune() {
  const b = $('.apri'), m = $('#menu'), metti = (v) => { m.classList.toggle('su', v); b.setAttribute('aria-expanded', v); b.textContent = v ? 'Chiudi' : 'Menu'; }; b.addEventListener('click', () => metti(!m.classList.contains('su'))); m.addEventListener('click', () => metti(false)); addEventListener('keydown', (e) => { if (e.key === 'Escape' && m.classList.contains('su')) { metti(false); b.focus(); } }); document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.menu,.apri')) metti(false); });
  if (!fermo) ScrollTrigger.create({ start: () => innerHeight * 0.7, end: 9e6, toggleClass: { targets: '.testa', className: 'corta' } });
  if (!fermo) $$('video.colata').forEach((v) => new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); }, { rootMargin: '20% 0px' }).observe(v));
  if (fermo) return;
  $$('.primo h2, .cola h2, .modulo h2, .domande h2, .fine h2').forEach((h) => { const t = h.textContent; h.setAttribute('aria-label', t); h.innerHTML = t.split(' ').map((w) => `<span class="w" aria-hidden="true"><span class="c">${w}</span></span>`).join(' '); gsap.from($$('.c', h), { yPercent: 112, duration: 1, ease: 'power4.out', stagger: 0.07, scrollTrigger: { trigger: h, start: 'top 86%' } }); });
}

if (fermo) { root.classList.add('fermo'); root.classList.remove('is-boot'); }
mieli(); adotta(); comune(); versa(); if (!fermo) viaggio();
addEventListener('load', () => ScrollTrigger.refresh());
