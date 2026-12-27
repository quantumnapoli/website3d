// MANTECA — home. Un palco fisso guidato dallo scroll: ventaglio di coni piantati nel gelato, poi i sei gusti.
// Posizione p: 0 = apertura, k+1 = gusto k a riposo. In ogni passaggio (tr 0..1):
//   0,00-0,50 l'onda del gusto nuovo monta e copre tutto; il cono vecchio viene lanciato via, gli ingredienti risucchiati
//   0,50-1,00 l'onda esce dall'alto colando e scopre colore e parola nuovi; il cono nuovo cade al suo posto
import { gsap, reducedMotion, clamp } from './_shared/engine/flat/index.js';
import { HERO, GUSTI } from './gusti.js';
import { $, $$, L, ROOT, mix, liscio, tratto, molla, fuori, metti, mostra, posaHome, adattaParola } from './util.js';
import { creaVasca } from './vasca.js';

const N = GUSTI.length, SOSTA = 0.55, CAMBIO = 1.15, PASSO = SOSTA + CAMBIO;
const STATI = [HERO, ...GUSTI];
export const quotaGusto = (k) => L.h * (CAMBIO + k * PASSO + SOSTA * 0.5);
const fine = () => CAMBIO + (N - 1) * PASSO + SOSTA;

export function creaHome({ onda, ptr, scorri, intro = true }) {
  const st = { p: 0, ps: -1, t: 0, intro: intro && !reducedMotion ? 0 : 1, stato: -1, art: -1, vivo: true };
  const root = $('#vista');
  document.body.style.background = HERO.bg;

  /* ── palco ── */
  const dietro = $('#dietro'), davanti = $('#davanti'), parola = $('#parola'), sfondo = $('#sfondo');
  const img = (src, cls, dove) => { const i = new Image(); i.src = `${ROOT}media/${src}.webp`; i.alt = ''; i.decoding = 'async'; i.className = cls; dove.appendChild(i); return i; };
  const ventaglio = $$('#ventaglio a').map((a, i) => ({ a, el: a, su: 0, k: i }));
  // ingredienti dell'apertura: tutti dietro ai coni
  const NOMI = ['fragola', 'menta', 'albicocca', 'nocciole', 'fico-meta', 'fragola-meta', 'scaglie', 'nocciola-guscio', 'albicocca-meta', 'cioccolato', 'fico', 'cacao'];
  const volanti = NOMI.map((n, j) => ({ el: img(`i-${n}`, 'ingr', dietro), j }));
  const gruppi = GUSTI.map((g) => Array.from({ length: 6 }, (_, j) => ({ el: img(`i-${g.ingr[j % 2]}`, 'ingr', davanti), j })));
  const coni = GUSTI.map((g) => img(`cono-${g.id}`, 'cono', davanti));
  const articoli = $$('.gusto', root), bottoni = $$('#mesi button', root);

  /* ── impaginazione ── */
  let fan, slotH, slotG;
  function impagina() {
    root.style.setProperty('--binario', `${(fine() + 1) * L.h}px`);
    [...ventaglio.map((v) => v.el), ...coni, ...volanti.map((v) => v.el), ...gruppi.flat().map((v) => v.el)].forEach((e) => { e._bh = e._bw = 0; });
    const { w, h, mob } = L;
    // ventaglio: angolo, raggio (dal perno sotto il gelato), altezza, piano
    const R = mob ? Math.min(h * 0.4, w * 0.86) : Math.min(h * 0.98, w * 0.565);
    const px = mob ? w * 0.5 : w * 0.677, py = mob ? h * 1.0 : h * 1.03;
    const T = mob
      ? [[-37, 0.6, 0.98, 1], [-15, 0.8, 0.98, 1], [-21, 0.42, 1.08, 3], [36, 0.62, 0.95, 1], [19, 0.44, 1.08, 3], [13, 0.8, 0.98, 2]]
      : [[-33, 0.47, 0.68, 3], [-18.5, 0.57, 0.68, 1], [-4, 0.47, 0.72, 4], [10, 0.6, 0.7, 1], [23.5, 0.48, 0.7, 3], [37, 0.56, 0.66, 1]];
    fan = T.map(([a, r, H, z]) => { const q = (a * Math.PI) / 180; return { x: px + Math.sin(q) * r * R, y: py - Math.cos(q) * r * R, H: H * R, rot: a, z, px, py }; });
    ventaglio.forEach((v, i) => { v.el.style.zIndex = fan[i].z; });
    slotH = mob
      ? [[0.04, 0.225, 0.62], [0.965, 0.235, 0.62], [0.97, 0.305, 0.5], [0.03, 0.305, 0.5], [0.5, 0.56, 0.6], [0.04, 0.565, 0.55], [0.96, 0.56, 0.6], [0.95, 0.125, 0.4], [0.93, 0.845, 0.75], [0.07, 0.86, 0.8], [0.03, 0.13, 0.4], [0.5, 0.5, 0.36]]
      : [[0.385, 0.22, 1.05], [0.47, 0.75, 0.8], [0.955, 0.2, 1.15], [0.425, 0.6, 0.7], [0.965, 0.6, 1.0], [0.49, 0.19, 0.7], [0.86, 0.82, 0.8], [0.03, 0.2, 0.75], [0.395, 0.42, 0.5], [0.965, 0.82, 0.75], [0.405, 0.8, 0.6], [0.155, 0.185, 0.45]];
    slotG = mob
      ? [[0.14, 0.24, 0.95], [0.86, 0.21, 0.8], [0.88, 0.45, 1.2], [0.11, 0.49, 1.1], [0.2, 0.36, 0.5], [0.8, 0.6, 0.7]]
      : [[0.34, 0.28, 0.85], [0.735, 0.24, 1.0], [0.755, 0.62, 1.35], [0.375, 0.74, 1.05], [0.88, 0.42, 0.7], [0.27, 0.13, 0.5]];
    const b = mob ? w * 0.19 : Math.min(w * 0.085, h * 0.16);
    [...volanti, ...gruppi.flat()].forEach((o) => { o.el.style.height = `${b}px`; });
    L.ing = b;
    st.stato = -1; st.ps = -1;
  }

  function statoFondo(s) {
    if (st.stato === s) return;
    st.stato = s;
    const g = STATI[s];
    sfondo.style.background = g.bg; parola.style.color = g.word;
    parola.innerHTML = [...g.parola].map((c) => `<span>${c}</span>`).join('');
    adattaParola(parola);
  }

  const leggiP = () => {
    const v = scrollY / L.h;
    if (v < CAMBIO) return Math.max(0, v / CAMBIO);
    const u = (v - CAMBIO) / PASSO, k = Math.min(Math.floor(u), N - 1);
    return Math.min(N, k + 1 + clamp(((u - k) * PASSO - SOSTA) / CAMBIO));
  };

  /* ── fotogramma ── */
  function frame(dt) {
    const { w, h, mob } = L;
    st.t += reducedMotion ? 0 : dt;
    const attivo = scrollY < (fine() + 1) * h;
    if (attivo !== st.vivo) {
      st.vivo = attivo;
      [sfondo, dietro, davanti, $('#ventaglio')].forEach((e) => { e.style.display = attivo ? '' : 'none'; });
    }
    if (!attivo) { onda.disegna([]); return; }
    st.p = leggiP();
    if (st.ps < 0) st.ps = st.p;
    st.ps += (st.p - st.ps) * (reducedMotion ? 1 : 1 - Math.exp(-dt * 11));
    if (Math.abs(st.p - st.ps) < 2e-4) st.ps = st.p;
    const p = st.ps, s = Math.min(Math.floor(p), N), tr = p - s, dopo = tr >= 0.5;
    const X = ptr.sx, Y = ptr.sy;

    /* onda e gelato sul fondo */
    const flow = s < N && tr > 0 ? mix(-0.085, 0.085, tr) : 0.085; // resta dentro la foto: niente ripetizioni a specchio
    const riva = (mob ? 0.925 : 0.905) + (1 - fuori(clamp(st.intro * 2.2))) * 0.35;
    const strati = [{ k: dopo ? Math.min(s, N - 1) : Math.max(s - 1, 0), hi: riva, lo: 9, flow: dopo ? flow : 0.085, amp: 0.035 }];
    if (tr > 0.001 && s < N) {
      strati.push(dopo
        ? { k: s, hi: -9, lo: mix(1.32, -0.46, tratto(0.5, 0.97, tr)), flow }
        : { k: s, hi: mix(1.12, -0.42, Math.pow(tratto(0.02, 0.5, tr), 0.9)), lo: 9, flow, amp: 0.11 });
    }
    onda.disegna(strati, st.t);

    /* fondo e parola gigante */
    statoFondo(dopo ? s + 1 : s);
    const pw = dopo ? (1 - fuori(tratto(0.55, 1, tr))) * 16 : -tr * 26;
    parola.style.transform = `translate3d(${(-X * 1.1).toFixed(2)}vw,${(pw - Y * 0.7).toFixed(2)}vh,0)`;

    /* ventaglio dell'apertura */
    const inHero = p < 0.52;
    ventaglio.forEach((v, i) => {
      mostra(v.el, inHero);
      if (!inHero) return;
      const f = fan[i];
      v.su += ((v.sopra ? 1 : 0) - v.su) * Math.min(1, dt * 9);
      const e = molla(tratto(0.06 + i * 0.055, 0.5 + i * 0.055, st.intro));
      const lift = v.su * h * 0.035 + Math.sin(st.t * 0.9 + i * 1.3) * h * 0.004;
      const q = (f.rot * Math.PI) / 180;
      const rot = f.rot * mix(0.1, 1, e) + Math.sin(st.t * 0.7 + i) * 0.6 + X * (f.z > 2 ? 2.2 : 1.2);
      const giuY = (1 - e) * h * 1.05 + tr * h * 0.25;
      metti(v.el, mix(f.px, f.x, e) + Math.sin(q) * lift + X * (f.z > 2 ? 12 : 5), f.y - Math.cos(q) * lift + giuY - Y * (f.z > 2 ? 8 : 4), f.H, rot);
    });
    volanti.forEach((o, j) => {
      mostra(o.el, inHero && st.intro > 0.3);
      if (!inHero) return;
      const [sx, sy, dp] = slotH[j], e = molla(tratto(0.36 + (j % 5) * 0.03, 0.82 + (j % 5) * 0.035, st.intro));
      const tt = st.t * (0.45 + (j % 4) * 0.08) + j * 1.7;
      const cx = fan[0].px, cy = h * 0.55;
      metti(o.el, mix(cx, sx * w, e) + Math.sin(tt) * 7 - X * 30 * dp, mix(cy, sy * h, e) + Math.cos(tt * 0.9) * 10 - Y * 22 * dp - tr * h * 0.5 * dp, L.ing * dp * Math.max(0.01, mix(0.1, 1, e)), Math.sin(tt * 0.6) * 12 + (j % 2 ? 14 : -14) + (1 - e) * 200);
    });
    const testo = $('.hero__testo', root);
    if (inHero) { const o = 1 - tratto(0.03, 0.2, p); testo.style.opacity = o; testo.style.visibility = o > 0.01 ? 'visible' : 'hidden'; }

    /* coni dei gusti */
    const c = posaHome();
    coni.forEach((el, k) => {
      const off = p - (k + 1);
      let vis = off > -0.62 && off < 0.6;
      if (vis) {
        let { x, y, H, rot } = c, sx = 1, sy = 1;
        if (off < 0) {
          const e = tratto(0.4, 0.93, 1 + off), b = molla(e);
          if (reducedMotion) y += (1 - e) * h;
          else if (k === 0) { y += (1 - b) * h * 1.15; rot -= (1 - fuori(e)) * 40; }
          else { y -= (1 - b) * h * 1.2; x += (1 - fuori(e)) * w * 0.16; rot += (1 - fuori(e)) * 95; }
          const sq = Math.sin(clamp((e - 0.55) / 0.45) * Math.PI) * 0.035; sx += sq; sy -= sq; // atterraggio: si schiaccia appena
          vis = e > 0;
        } else {
          const l = tratto(0.03, 0.56, off), q = l * l * (1.7 - 0.7 * l);
          y -= q * h * 1.35; if (!reducedMotion) { x -= q * w * 0.24; rot -= q * 190; } H *= 1 - q * 0.18;
          vis = l < 1;
        }
        const calmo = 1 - Math.min(1, Math.abs(off) * 6);
        y += Math.sin(st.t * 1.2 + k) * h * 0.007 * calmo; rot += X * 3 * calmo; x += X * 12 * calmo;
        if (vis) metti(el, x, y, H, rot, sx, sy);
      }
      mostra(el, vis && !el._via);
    });

    /* ingredienti dei gusti: risucchiati nel cono e poi riesplosi */
    gruppi.forEach((items, k) => {
      const off = p - (k + 1);
      const e = off < 0 ? molla(tratto(0.62, 0.99, 1 + off)) : 1 - Math.pow(tratto(0.01, 0.34, off), 1.5);
      const vis = off > -0.4 && off < 0.34 && e > 0.01;
      items.forEach((o, j) => {
        mostra(o.el, vis);
        if (!vis) return;
        const [sx, sy, dp] = slotG[j], tt = st.t * (0.5 + (j % 3) * 0.1) + j * 2.1 + k;
        const gir = (1 - Math.min(e, 1)) * (j % 2 ? 2.4 : -2.4), cx = c.x, cy = c.y - c.H * 0.28;
        const dx = (sx * w - cx) * e, dy = (sy * h - cy) * e;
        metti(o.el, cx + dx * Math.cos(gir) - dy * Math.sin(gir) + Math.sin(tt) * 7 - X * 26 * dp, cy + dx * Math.sin(gir) + dy * Math.cos(gir) + Math.cos(tt * 0.8) * 10 - Y * 18 * dp, Math.max(0.5, L.ing * dp * Math.min(1.1, 0.15 + 0.85 * e)), Math.sin(tt * 0.7) * 13 + gir * 70);
      });
    });

    /* testi */
    const a = Math.round(p) - 1, art = a >= 0 && Math.abs(p - (a + 1)) < 0.13 ? a : -1;
    if (art !== st.art) {
      st.art = art;
      articoli.forEach((x, i) => x.classList.toggle('is-on', i === art));
      $('#mesi').classList.toggle('is-on', p > 0.8);
      bottoni.forEach((b, i) => b.setAttribute('aria-current', i === Math.max(0, a) ? 'true' : 'false'));
      davanti.style.setProperty('--ink', STATI[a + 1]?.ink || HERO.ink);
    }
  }

  /* ── sezioni ── */
  const ctx = gsap.context(() => {
    ventaglio.forEach((v) => {
      v.a.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') v.sopra = true; });
      v.a.addEventListener('pointerleave', () => { v.sopra = false; });
      v.a.addEventListener('focus', () => { v.sopra = v.a.matches(':focus-visible'); });
      v.a.addEventListener('blur', () => { v.sopra = false; });
    });
    bottoni.forEach((b, i) => b.addEventListener('click', () => scorri(quotaGusto(i))));

    // vetrina: i coni spuntano dalle vaschette
    if (!reducedMotion) {
      $$('.vetrina .carta').forEach((c, i) => {
        gsap.from(c, { y: 90, rotation: i % 2 ? 3 : -3, duration: 1, ease: 'power3.out', delay: (i % 3) * 0.08, scrollTrigger: { trigger: c.parentElement, start: 'top 94%' } });
        gsap.from($('.carta__cono', c), { yPercent: 60, duration: 1.1, ease: 'back.out(1.5)', clearProps: 'all', delay: 0.15 + (i % 3) * 0.08, scrollTrigger: { trigger: c.parentElement, start: 'top 80%' } });
      });
      $$('.formato').forEach((f, i) => gsap.from($$('img, .palla, svg, .vaschetta', f), { y: 120, opacity: 0, rotation: (j) => (j - 1) * 14, duration: 1, stagger: 0.09, delay: i * 0.1, ease: 'back.out(1.3)', scrollTrigger: { trigger: '.formati__tre', start: 'top 72%' } }));
      gsap.fromTo('#doveCono img', { yPercent: 55, rotation: -16 }, { yPercent: 0, rotation: 8, ease: 'none', scrollTrigger: { trigger: '.dove', start: 'top 70%', end: 'bottom bottom', scrub: 0.6 } });
    }

    // mantecatore
    const vasca = creaVasca($('#vascaGl'), `${ROOT}media/macro-fragola.webp`);
    const frutti = $$('.vasca__f'), passi = $$('.passi li'), pala = $('#pala');
    const passo = (q) => {
      const n = Math.min(3, Math.floor(q * 4));
      passi.forEach((l, i) => l.classList.toggle('is-on', i === n));
      const ang = q * 15;
      vasca.disegna(liscio(0.42, 0.8, q), ang);
      pala.style.transform = `rotate(${(-ang * 57.3).toFixed(1)}deg) scale(${(liscio(0.2, 0.32, q) * (1 - liscio(0.84, 0.94, q))).toFixed(3)})`;
      frutti.forEach((f, i) => {
        const a = i * 1.2566 - 1.9 + q * 3, e = tratto(0.08 + i * 0.03, 0.26 + i * 0.03, q), r = mix(46, 6, e * e);
        f.style.transform = `translate(-50%,-50%) translate(${(Math.cos(a) * r * 1.0).toFixed(2)}cqw,${(Math.sin(a) * r).toFixed(2)}cqw) rotate(${(i * 40 + e * 260).toFixed(0)}deg) scale(${(1 - 0.75 * e).toFixed(3)})`;
        f.style.opacity = (1 - liscio(0.75, 1, e)).toFixed(3);
      });
    };
    st.vasca = { giro: () => { const r = $('#come').getBoundingClientRect(); if (r.top > L.h || r.bottom < 0) return; passo(clamp((L.h * 0.4 - r.top) / (r.height - L.h * 0.6))); }, chiudi: vasca.chiudi };

    // scelta del gusto (dimostrativa)
    const form = $('#ordine'), esito = $('#esito'), im = $('#doveCono img');
    const scelto = () => GUSTI.find((g) => g.id === form.elements.gusto.value);
    form.addEventListener('change', () => {
      const g = scelto();
      const cambia = () => { im.src = `${ROOT}media/cono-${g.id}.webp`; $('#doveGelato').style.backgroundImage = `url(${ROOT}media/macro-${g.id}.webp)`; $('.dove').style.background = g.bg; $('.dove').style.color = g.ink; };
      esito.textContent = 'Pulsante dimostrativo: non inviamo nessun dato.';
      if (reducedMotion) { cambia(); return; }
      gsap.killTweensOf('#doveCono');
      gsap.timeline().to('#doveCono', { y: '75%', duration: 0.32, ease: 'power2.in', onComplete: cambia }).to('#doveCono', { y: 0, duration: 0.75, ease: 'back.out(1.7)' });
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      esito.textContent = `Ecco come apparirebbe la conferma: gelato ${scelto().prep} tenuto da parte. È una prova, non abbiamo inviato nulla.`;
      if (!reducedMotion) gsap.fromTo('#doveCono', { y: 0 }, { y: '-9%', duration: 0.24, yoyo: true, repeat: 1, ease: 'power2.out' });
    });
  }, root);

  impagina();
  statoFondo(0);
  if (!reducedMotion && intro) {
    gsap.to(st, { intro: 1, duration: 2.3, delay: 0.15, ease: 'none' });
    gsap.from(parola.children, { yPercent: 120, rotation: (i) => (i % 2 ? 14 : -14), duration: 1.1, stagger: 0.045, delay: 0.1, ease: 'back.out(1.5)' });
    gsap.from('.hero__testo > *', { y: 40, opacity: 0, duration: 0.9, stagger: 0.09, delay: 0.55, ease: 'power3.out' });
  }

  return {
    frame(dt) { frame(dt); st.vasca.giro(); },
    impagina,
    ancora(id) { return id === 'gusti' ? quotaGusto(0) : null; },
    // il cono k è a riposo al centro? allora il volo può atterrarci sopra
    atterra(k) { return Math.abs(leggiP() - (k + 1)) < 0.05 && scrollY < fine() * L.h + 10 ? { posa: posaHome(), el: coni[k] } : null; },
    salta() { st.ps = -1; },
    distruggi() { st.vasca.chiudi(); ctx.revert(); },
  };
}
