// MANTECA — pagina del singolo gusto. Lo scroll scola il gelato dallo schermo, porta il cono al centro
// e fa uscire i suoi ingredienti con i richiami; poi un gesto diverso per ogni gusto.
import { gsap, reducedMotion } from './_shared/engine/flat/index.js';
import { GUSTI } from './gusti.js';
import { $, $$, L, mix, liscio, tratto, molla, metti, posaGusto, adattaParola } from './util.js';

/* Un gesto per gusto: ogni funzione riceve la scena e costruisce una timeline guidata dallo scroll. */
const GESTI = {
  // la lama passa e la fragola si apre in due
  fragola(tl, q) {
    tl.fromTo(q('.mo__intera'), { yPercent: -70, rotation: -50, scale: 0.7 }, { yPercent: 0, rotation: 0, scale: 1, duration: 3, ease: 'power2.out' })
      .fromTo(q('.mo__lama'), { yPercent: -160, opacity: 1 }, { yPercent: 160, duration: 1.4, ease: 'power2.in' })
      .set(q('.mo__intera'), { opacity: 0 }, '-=.6').set(q('.mo__a, .mo__b'), { opacity: 1 }, '<')
      .fromTo(q('.mo__a'), { xPercent: 0, rotation: 0, scale: 0.92 }, { xPercent: -46, rotation: -16, scale: 1, duration: 3, ease: 'power3.out' }, '<')
      .fromTo(q('.mo__b'), { xPercent: 0, rotation: 0, scaleX: -0.92, scaleY: 0.92 }, { xPercent: 46, rotation: 16, scaleX: -1, scaleY: 1, duration: 3, ease: 'power3.out' }, '<')
      .to(q('.mo__a, .mo__b'), { yPercent: 8, duration: 1.5 });
  },
  // lo sciroppo scende e riempie il cuore dell'albicocca
  albicocca(tl, q) {
    const filo = q('.mo__filo')[0];
    tl.fromTo(q('img:nth-child(1)'), { xPercent: 60, rotation: 40 }, { xPercent: 0, rotation: -8, duration: 3, ease: 'power2.out' })
      .fromTo(q('img:nth-child(2)'), { yPercent: 70, rotation: -30 }, { yPercent: 0, rotation: 0, duration: 3, ease: 'power2.out' }, '<')
      .fromTo(filo, { strokeDasharray: 520, strokeDashoffset: 520 }, { strokeDashoffset: 0, duration: 3, ease: 'power1.in' }, '-=1')
      .to(q('img:nth-child(2)'), { scale: 1.05, yPercent: 2, duration: 1, ease: 'power2.out' })
      .fromTo(q('.mo__cuore'), { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: 1.6, ease: 'power2.out' }, '<')
      .to(filo, { strokeDashoffset: -520, duration: 2.4, ease: 'power2.in' }, '+=.3');
  },
  // le foglie cadono ondeggiando e affondano nel latte
  menta(tl, q) {
    tl.fromTo(q('.mo__latte'), { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.5, ease: 'power2.out' });
    q('img').forEach((f, i) => {
      const x = ((i * 53) % 90) - 45, t = i * 0.55;
      tl.fromTo(f, { x: `${x}cqw`, y: '-62cqh', rotation: i * 60, rotationX: 0 }, { y: `${22 + (i % 3) * 6}cqh`, duration: 4, ease: 'power1.in' }, t)
        .to(f, { x: `${x * 0.45 + 9}cqw`, rotation: i * 60 + 70, rotationX: 50, duration: 1.3, ease: 'sine.inOut' }, t)
        .to(f, { x: `${x * 0.45 - 6}cqw`, rotation: i * 60 - 20, rotationX: -40, duration: 1.4, ease: 'sine.inOut' }, t + 1.3)
        .to(f, { x: `${x * 0.45}cqw`, rotation: i * 60 + 30, rotationX: 58, duration: 1.3, ease: 'sine.inOut' }, t + 2.7);
    });
    tl.to({}, { duration: 0.8 });
  },
  // il fico si apre come un libro
  fico(tl, q) {
    tl.fromTo(q('.mo__intera'), { yPercent: -50, rotation: 25 }, { yPercent: 0, rotation: 0, duration: 2.4, ease: 'power2.out' })
      .to(q('.mo__intera'), { scaleX: 1.12, duration: 0.8 })
      .set(q('.mo__intera'), { opacity: 0 }).set(q('.mo__a, .mo__b'), { opacity: 1 }, '<')
      .fromTo(q('.mo__a'), { rotationY: 82, transformOrigin: '100% 50%', xPercent: -50 }, { rotationY: 0, xPercent: -54, rotation: -7, duration: 3.4, ease: 'power3.out' }, '<')
      .fromTo(q('.mo__b'), { rotationY: -82, transformOrigin: '0% 50%', xPercent: 50 }, { rotationY: 0, xPercent: 54, rotation: 7, duration: 3.4, ease: 'power3.out' }, '<')
      .to({}, { duration: 1 });
  },
  // la nocciola rotola e lascia la granella dietro di sé
  nocciola(tl, q) {
    tl.fromTo(q('img'), { x: '-62cqw', rotation: -540 }, { x: '34cqw', rotation: 0, duration: 8, ease: 'none' });
    q('b').forEach((b, i) => {
      const f = i / 25;
      gsap.set(b, { left: `${4 + f * 74}%`, top: `${77 + ((i * 37) % 11) * 0.75}%`, rotation: i * 47, scale: 0.6 + ((i * 13) % 7) / 9 });
      tl.from(b, { scale: 0, y: -46 - (i % 5) * 16, duration: 0.8, ease: 'bounce.out' }, 0.9 + f * 6.1);
    });
    tl.to({}, { duration: 0.8 });
  },
  // il blocco di fondente si spezza e i pezzi cadono nella pozza
  fondente(tl, q) {
    const P = ['0 0,36 0,31 34,0 38', '36 0,70 0,64 30,31 34', '70 0,100 0,100 35,64 30', '0 38,31 34,38 66,0 63', '31 34,64 30,69 68,38 66', '64 30,100 35,100 70,69 68', '0 63,38 66,33 100,0 100', '38 66,69 68,66 100,33 100', '69 68,100 70,100 100,66 100'];
    const pz = q('.mo__blocco i');
    pz.forEach((e, i) => { e.style.clipPath = `polygon(${P[i].split(',').map((c) => c.split(' ').map((n) => `${n}%`).join(' ')).join()})`; e.style.transformOrigin = `${16 + (i % 3) * 34}% ${16 + Math.floor(i / 3) * 34}%`; });
    tl.fromTo(q('.mo__blocco'), { yPercent: -45, rotation: -20 }, { yPercent: 0, rotation: 0, duration: 2, ease: 'power2.out' })
      .to(pz, { xPercent: (i) => ((i % 3) - 1) * 22, yPercent: (i) => (Math.floor(i / 3) - 1) * 20 - 4, rotation: (i) => ((i * 47) % 70) - 35, duration: 2.6, ease: 'power3.out' })
      .fromTo(q('.mo__pozza'), { scale: 0.2, opacity: 0 }, { scale: 1, opacity: 1, duration: 3.4 }, '-=.4')
      .to(pz, { yPercent: (i) => 78 - Math.floor(i / 3) * 22, scale: 0.12, xPercent: (i) => ((i % 3) - 1) * 22, duration: 2.8, stagger: { each: 0.12, from: 'end' }, ease: 'power2.in' }, '<.2');
  },
};

export function creaGusto(id, { onda, ptr, arrivo = false }) {
  const k = GUSTI.findIndex((g) => g.id === id), g = GUSTI[k];
  const root = $('#vista');
  document.body.style.background = g.bg;
  const cono = $('#gcono img'), parola = $('#gparola'), inizio = $('#ginizio'), esploso = $('#esploso');
  const parti = $$('.parte', root), fili = $$('#fili g', root);
  const st = { t: 0, vs: -1, entra: reducedMotion || arrivo ? 1 : 0, conoOn: !arrivo, centri: null };

  function impagina() {
    root.style.setProperty('--gbin', `${2.75 * L.h}px`);
    adattaParola(parola);
    cono._bh = cono._bw = 0;
    esploso.style.visibility = 'hidden';
    parti.forEach((e) => { e.style.transform = 'none'; });
    const lato = (e) => (e.matches('.parte--0,.parte--2') ? 0 : 1);
    st.centri = parti.map((e) => {
      const r = { x: e.offsetLeft, y: e.offsetTop, w: e.offsetWidth, h: e.offsetHeight }, s = lato(e);
      const q = document.createRange(), o = esploso.getBoundingClientRect(); q.selectNodeContents($('b', e)); // il filo parte dal bordo della scritta
      const t = q.getBoundingClientRect();
      return { x: (s ? t.left : t.right) - o.left, y: t.top + t.height / 2 - o.top, s, cx: r.x + r.w / 2, cy: r.y + r.h / 2, px: +e.dataset.px, py: +e.dataset.py };
    });
    st.vs = -1;
  }

  function frame(dt) {
    const { w, h, mob } = L;
    if (!reducedMotion) st.t += dt;
    const v = scrollY / h;
    if (v > 2.8) { onda.disegna([]); return; }
    if (st.vs < 0) st.vs = v;
    st.vs += (v - st.vs) * (reducedMotion ? 1 : 1 - Math.exp(-dt * 11));
    const q = st.vs;
    // il gelato cola via verso l'alto
    onda.disegna(q < 0.98 ? [{ k, hi: -9, lo: q < 0.01 ? 9 : mix(1.3, -0.46, tratto(0.01, 0.95, q)), flow: q * 0.085 }] : [], st.t);
    // cono: dalla posa d'apertura al centro dell'esploso
    const a = posaGusto(), m = liscio(0.12, 1.0, q);
    const b = mob ? { x: w * 0.5, y: h * 0.52, H: h * 0.5, rot: 0 } : { x: w * 0.5, y: h * 0.53, H: h * 0.76, rot: 0 };
    const e = molla(st.entra), calmo = 1 - m;
    const x = mix(a.x, b.x, m) + ptr.sx * 14, y = mix(a.y, b.y, m) + (1 - e) * h * 1.1 + Math.sin(st.t * 1.1) * h * 0.007 * calmo;
    const H = mix(a.H, b.H, m), rot = mix(a.rot, b.rot, m) + ptr.sx * 3 * calmo + (1 - st.entra) * -40;
    metti(cono, x, y, H, rot);
    cono.style.visibility = st.conoOn ? 'visible' : 'hidden';
    // parola: panna sul gelato, colore del gusto sul fondo liscio; poi esce verso l'alto
    parola.style.transform = `translate3d(${(-ptr.sx * 1.2).toFixed(2)}vw,${(-liscio(0.45, 1.05, q) * 52 - ptr.sy * 0.6).toFixed(2)}vh,0)`;
    parola.classList.toggle('is-piatta', q > 0.72);
    const o = 1 - tratto(0.08, 0.3, q);
    inizio.style.opacity = o; inizio.style.visibility = o > 0.01 ? 'visible' : 'hidden';
    // esploso
    const on = q > 0.72;
    esploso.style.visibility = on ? 'visible' : 'hidden';
    if (!on || !st.centri) return;
    esploso.style.setProperty('--t', liscio(0.75, 1, q).toFixed(3));
    const W = H * (cono._bw / cono._bh);
    st.centri.forEach((c, i) => {
      const f = tratto(0.8 + i * 0.09, 1.16 + i * 0.09, q), r = molla(f);
      const px = x + (c.px - 0.5) * W, py = y + (c.py - 0.5) * H;
      parti[i].style.transform = `translate3d(${((px - c.cx) * (1 - r)).toFixed(1)}px,${((py - c.cy) * (1 - r)).toFixed(1)}px,0) scale(${Math.max(0.01, r).toFixed(3)})`;
      parti[i].style.opacity = tratto(0, 0.3, f).toFixed(2);
      const l = tratto(0.55, 1, f), [pa, ci] = fili[i].children;
      const ax = c.x + (c.s ? -8 : 8), gx = mix(ax, px, mob ? 0.001 : 0.45);
      pa.setAttribute('d', `M${px.toFixed(1)} ${py.toFixed(1)}L${mix(px, gx, Math.min(1, l * 2)).toFixed(1)} ${mix(py, c.y, Math.min(1, l * 2)).toFixed(1)}${l > 0.5 ? `L${mix(gx, ax, l * 2 - 1).toFixed(1)} ${c.y.toFixed(1)}` : ''}`);
      ci.setAttribute('cx', px); ci.setAttribute('cy', py);
      fili[i].style.opacity = l > 0 ? 1 : 0;
    });
  }

  const ctx = gsap.context(() => {
    const scena = $('#momento');
    const tl = gsap.timeline({ scrollTrigger: { trigger: '.momento', start: 'top 55%', end: 'bottom 96%', scrub: reducedMotion ? true : 0.5 } });
    GESTI[scena.dataset.tipo](tl, (s) => [...scena.querySelectorAll(s)]);
    if (reducedMotion) return;
    gsap.from('.sapore__lista li', { yPercent: 60, opacity: 0, duration: 0.8, stagger: 0.1, ease: 'power3.out', scrollTrigger: { trigger: '.sapore__lista', start: 'top 85%' } });
    gsap.from('.dati > div', { x: 50, opacity: 0, duration: 0.8, stagger: 0.07, ease: 'power3.out', scrollTrigger: { trigger: '.dati', start: 'top 85%' } });
    $$('.con .carta').forEach((c, i) => gsap.from($('.carta__cono', c), { yPercent: 70, duration: 1.1, delay: i * 0.1, ease: 'back.out(1.5)', clearProps: 'all', scrollTrigger: { trigger: c, start: 'top 82%' } }));
    $$('.altro').forEach((c, i) => gsap.fromTo($('img', c), { xPercent: -50, x: 0, rotation: i ? 40 : -40, yPercent: 40 }, { xPercent: -50, rotation: i ? 14 : -14, yPercent: 0, ease: 'none', scrollTrigger: { trigger: c, start: 'top bottom', end: 'top 25%', scrub: 0.6 } }));
    const d = arrivo ? 0.35 : 0.3;
    gsap.from(inizio.children, { y: 34, opacity: 0, duration: 0.8, stagger: 0.07, delay: d, ease: 'power3.out' });
    parola.innerHTML = [...g.parola].map((c) => `<span>${c}</span>`).join('');
    gsap.from(parola.children, { yPercent: 115, rotation: (i) => (i % 2 ? 12 : -12), opacity: 0, duration: 1, stagger: 0.04, delay: arrivo ? 0.1 : 0.15, ease: 'back.out(1.4)' });
    if (!arrivo) gsap.to(st, { entra: 1, duration: 1.2, delay: 0.25, ease: 'none' });
  }, root);

  impagina();
  return {
    k, frame, impagina, cono,
    ancora: (x) => (x === 'fatto' ? L.h * 1.45 : null),
    mostraCono() { st.conoOn = true; },
    // se il cono è ancora sullo schermo può volare verso la pagina dopo
    inScena: () => scrollY < L.h * 1.9,
    salta() { st.vs = -1; },
    distruggi() { ctx.revert(); },
  };
}
