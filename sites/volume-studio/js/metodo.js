// Sezione 7 · METODO — "Come lavoriamo" in cinque fasi.
// Porta l'effetto 142 (Unclip Panel Strip) della libreria, riscritto per 2Buttons:
// - desktop: sezione alta con sticky; il foglio di carta si apre da una finestra al centro della notte (clip-path),
//   poi lo scroll verticale fa scorrere la striscia in orizzontale. Ogni pannello è ritagliato e si "sgancia"
//   (il ritaglio si allarga) quando arriva al centro: il numero enorme si conta come un contachilometri, il titolo sale
//   lettera per lettera, il testo compare, il visivo della fase si compone. In uscita il foglio si richiude.
// - mobile (≤ 760 px) e movimento ridotto: pila verticale con lo stesso ritaglio che si apre pannello per pannello.
// Tutti i valori dipendono da k (0 = pannello chiuso, 1 = aperto), letto dalla posizione reale della striscia.
import { gsap, ScrollTrigger } from './util.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const liscio = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const esce = (t) => 1 - Math.pow(1 - t, 3);
const pad = (n) => String(n).padStart(2, '0');

const NOMI = ['Strategy', 'Execution', 'Direzione', 'Un processo', 'Intelligenza artificiale'];
const CHIUSO = 'inset(17% 29% 17% 29% round 32px)';
const APERTO = 'inset(0% 0% 0% 0% round 0px)';
const FINE = 'inset(13% 10% 13% 10% round 32px)';

/* ---------------------------------------------------------------- visivi delle fasi */

// 1 · Ascolto: onde che prendono ampiezza quando il pannello si apre
function visOnde(vis) {
  const NS = 'http://www.w3.org/2000/svg';
  vis.classList.add('vis-onde');
  const onde = [
    { per: 200, amp: 34, alfa: 0.22, dur: 7, fase: 0 },
    { per: 160, amp: 52, alfa: 0.34, dur: 5.5, fase: 1.1 },
    { per: 260, amp: 70, alfa: 0.18, dur: 9, fase: 2.2 },
    { per: 130, amp: 22, alfa: 0.5, dur: 4.2, fase: 0.6 },
    { per: 220, amp: 86, alfa: 0.12, dur: 11, fase: 3.1 },
    { per: 180, amp: 44, alfa: 1, dur: 6.2, fase: 1.7, acc: true },
  ];
  let g = '';
  onde.forEach((o) => {
    let d = '';
    for (let x = 0; x <= 400 + o.per; x += 4) {
      const y = 150 + Math.sin((x / o.per) * Math.PI * 2 + o.fase) * o.amp;
      d += (x ? 'L' : 'M') + x + ' ' + y.toFixed(1);
    }
    const stile = o.acc ? '' : ` stroke="rgba(242,239,233,${o.alfa})"`;
    g += `<path class="onda${o.acc ? ' onda--acc' : ''}" d="${d}"${stile} style="--per:${o.per};--dur:${o.dur}s"/>`;
  });
  vis.innerHTML = `<svg viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true"><g class="onde__amp">${g}</g></svg>
    <span class="vis__rec">Button 01</span><span class="vis__tag">Cosa · per chi · perché</span>`;
  const amp = vis.querySelector('.onde__amp');
  const rec = vis.querySelector('.vis__rec');
  amp.setAttribute('transform', 'translate(0 150) scale(1 0.06) translate(0 -150)');
  return {
    applica(k) {
      const a = 0.06 + 0.94 * esce(liscio(0.1, 0.95, k));
      amp.setAttribute('transform', `translate(0 150) scale(1 ${a.toFixed(3)}) translate(0 -150)`);
      rec.style.opacity = liscio(0.4, 0.8, k).toFixed(3);
    },
  };
}

// 2 · Regia: fotogrammi di storyboard che compaiono in sequenza, con la testina che li percorre
function visStory(vis) {
  vis.classList.add('vis-story');
  const foto = ['hero-soglia', 'studio-notte', 'kinetic', 'fold', 'chroma', 'sfera'];
  vis.innerHTML = `<div class="story">${foto.map((f, i) => `<figure class="story__f"><span class="story__img" style="background-image:url(media/img/${f}-s.webp)"></span><figcaption><span>S${pad(i + 1)}</span><i>${i % 2 ? '→' : '↗'}</i></figcaption></figure>`).join('')}<span class="story__testina"></span></div>
    <span class="vis__tag">Trasformiamo la strategia in esperienza</span>`;
  const fot = [...vis.querySelectorAll('.story__f')];
  const testina = vis.querySelector('.story__testina');
  return {
    applica(k) {
      fot.forEach((f, i) => {
        const t = esce(liscio(0.12 + i * 0.085, 0.36 + i * 0.085, k));
        f.style.opacity = t.toFixed(3);
        f.style.transform = `translate3d(0, ${((1 - t) * 18).toFixed(1)}px, 0) scale(${(0.9 + 0.1 * t).toFixed(3)})`;
      });
      testina.style.opacity = liscio(0.7, 0.95, k).toFixed(3);
    },
  };
}

// 3 · Materia: la sfera, rivelata da un cerchio che si allarga
function visMateria(vis, mobile) {
  vis.classList.add('vis-materia');
  vis.innerHTML = `<div class="materia__foto"><img src="media/img/sfera${mobile ? '-s' : ''}.webp" alt="" width="${mobile ? 480 : 900}" height="${mobile ? 640 : 1200}" loading="lazy" decoding="async"></div>
    <ul class="materia__chip"><li>Strategy</li><li>Execution</li></ul><span class="vis__tag" style="color:var(--chiaro)">Strategia → esperienza</span>`;
  const foto = vis.querySelector('.materia__foto');
  const img = vis.querySelector('img');
  const chip = [...vis.querySelectorAll('.materia__chip li')];
  return {
    applica(k) {
      const t = esce(liscio(0.05, 0.92, k));
      foto.style.clipPath = `circle(${(16 + 66 * t).toFixed(2)}% at 50% 46%)`;
      img.style.transform = `scale(${(1.22 - 0.22 * t).toFixed(4)})`;
      chip.forEach((c, i) => {
        const u = liscio(0.5 + i * 0.1, 0.75 + i * 0.1, k);
        c.style.opacity = u.toFixed(3);
        c.style.transform = `translate3d(0, ${((1 - u) * -10).toFixed(1)}px, 0)`;
      });
    },
  };
}

// 4 · Costruzione: i blocchi di una pagina arrivano sparsi e si compongono sulla griglia a 12 colonne
function visGriglia(vis) {
  vis.classList.add('vis-griglia');
  // [x, y, w, h] in % della pagina, variante
  const B = [
    [0, 2, 16, 6, ''], [57, 3, 9, 4, 'muto'], [69, 3, 9, 4, 'muto'], [82, 1, 18, 8, 'acc'],
    [0, 20, 60, 11, ''], [0, 34, 44, 11, ''], [0, 51, 38, 0, 'riga'], [0, 55, 30, 3, 'muto'],
    [64, 19, 36, 38, 'img:kinetic'],
    [0, 66, 31, 34, 'img:fold'], [34.5, 66, 31, 34, 'img:chroma'], [69, 66, 31, 34, 'img:playform'],
  ];
  const casuale = (i, s) => { const v = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return v - Math.floor(v); };
  vis.innerHTML = `<div class="griglia__colonne" aria-hidden="true">${'<i></i>'.repeat(12)}</div><div class="griglia__pagina">${B.map(([x, y, w, h, v]) => {
    const img = v.startsWith('img:') ? v.slice(4) : '';
    const cls = img ? 'gb gb--img' : `gb${v ? ' gb--' + v : ''}`;
    const bg = img ? `background-image:url(media/img/${img}-s.webp);` : '';
    return `<b class="${cls}" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%;${bg}"></b>`;
  }).join('')}</div><span class="vis__tag">Creatività · design · sviluppo · AI</span>`;
  const colonne = vis.querySelector('.griglia__colonne');
  const pagina = vis.querySelector('.griglia__pagina');
  const blocchi = [...vis.querySelectorAll('.gb')].map((el, i) => ({
    el, dx: (casuale(i, 1) - 0.5) * 1.1, dy: (casuale(i, 2) - 0.5) * 1.2, r: (casuale(i, 3) - 0.5) * 50,
  }));
  let pw = 300;
  return {
    misura() { pw = pagina.offsetWidth || pw; },
    applica(k) {
      colonne.style.opacity = liscio(0, 0.45, k).toFixed(3);
      blocchi.forEach((b, i) => {
        const t = esce(liscio(0.08 + i * 0.03, 0.55 + i * 0.03, k));
        const q = 1 - t;
        b.el.style.opacity = (0.12 + 0.88 * t).toFixed(3);
        b.el.style.transform = `translate3d(${(q * b.dx * pw).toFixed(1)}px, ${(q * b.dy * pw).toFixed(1)}px, 0) rotate(${(q * b.r).toFixed(2)}deg)`;
      });
    },
  };
}

// 5 · Messa a punto: una linea che passa da nervosa a fluida, con un punto che la percorre
function visPunto(vis) {
  vis.classList.add('vis-punto');
  vis.innerHTML = `<svg viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true"><path class="punto__guida" d="M0 150 H400"/><path class="punto__ombra"/><path class="punto__linea"/></svg>
    <span class="punto__dot"></span><div class="punto__schermi"><i></i><i></i><i></i></div><span class="vis__tag">Amplifica, non sostituisce</span>`;
  const linea = vis.querySelector('.punto__linea');
  const ombra = vis.querySelector('.punto__ombra');
  const dot = vis.querySelector('.punto__dot');
  const schermi = [...vis.querySelectorAll('.punto__schermi i')];
  const N = 56;
  const rumore = (i, s) => { const v = Math.sin(i * 91.17 + s * 47.53) * 24634.6345; return (v - Math.floor(v)) * 2 - 1; };
  let k = 0, w = 400, h = 300, ultimoT = -1;
  const yA = (x, t, nerv, s) => {
    const liscia = Math.sin(x * Math.PI * 2 * 1.5 - t * 1.4) * 46 * (0.55 + 0.45 * (1 - nerv));
    const scatti = (rumore(Math.round(x * N), s) * 62 + rumore(Math.round(x * N * 2.3), s + 3) * 24) * nerv;
    return 150 + liscia + scatti;
  };
  function disegna(t) {
    const nerv = 1 - esce(liscio(0.1, 0.95, k));
    const s = Math.floor(t * 9);   // il nervosismo cambia a scatti, nove volte al secondo
    let d = '';
    for (let i = 0; i <= N; i++) {
      const x = i / N;
      d += (i ? 'L' : 'M') + (x * 400).toFixed(1) + ' ' + yA(x, t, nerv, s).toFixed(1);
    }
    linea.setAttribute('d', d);
    ombra.setAttribute('d', d);
    const px = (t * 0.11) % 1;
    const py = yA(px, t, nerv, s) / 300;
    dot.style.transform = `translate3d(${(px * w).toFixed(1)}px, ${(py * h).toFixed(1)}px, 0)`;
  }
  return {
    misura() { w = vis.clientWidth || w; h = vis.clientHeight || h; },
    applica(kk) {
      k = kk;
      schermi.forEach((el, i) => el.classList.toggle('is-on', kk > 0.55 + i * 0.15));
      if (ultimoT >= 0) disegna(ultimoT);
    },
    tick(t) { ultimoT = t; disegna(t); },
  };
}

const VISIVI = { ascolto: visOnde, regia: visStory, materia: visMateria, costruzione: visGriglia, punto: visPunto };

/* ---------------------------------------------------------------- pannello */
function preparaFase(el, i, mobile) {
  const n = i + 1;
  const testo = el.querySelector('.fase__testo');
  const numEl = el.querySelector('.fase__n');
  const h3 = el.querySelector('h3');
  const p = testo.querySelector('p');

  // etichetta "Fase" sopra il numero
  const etichetta = document.createElement('p');
  etichetta.className = 'fase__etichetta';
  etichetta.setAttribute('aria-hidden', 'true');
  etichetta.textContent = 'Fase';
  testo.insertBefore(etichetta, numEl);

  // numero a contachilometri: decine ferme, unità che scorrono da 0 a n
  numEl.setAttribute('aria-label', pad(n));
  numEl.innerHTML = `<span class="odo__col" aria-hidden="true"><span class="odo__nastro"><span>0</span></span></span><span class="odo__col" aria-hidden="true"><span class="odo__nastro">${Array.from({ length: n + 1 }, (_, d) => `<span>${d}</span>`).join('')}</span></span>`;
  const nastro = numEl.querySelectorAll('.odo__nastro')[1];

  // titolo lettera per lettera (parole che non si spezzano)
  const titolo = h3.textContent;
  h3.setAttribute('aria-label', titolo);
  h3.innerHTML = titolo.split(' ').map((w) => `<span class="fw" aria-hidden="true">${[...w].map((c) => `<span class="fc">${c}</span>`).join('')}</span>`).join(' ');
  const lettere = [...h3.querySelectorAll('.fc')];

  // visivo
  const vis = document.createElement('div');
  vis.className = 'fase__vis';
  vis.setAttribute('aria-hidden', 'true');
  el.insertBefore(vis, testo);
  const visivo = (VISIVI[el.dataset.fase] || (() => ({ applica() {} })))(vis, mobile);

  let ultimoK = -1;
  return {
    el, n, vis, visivo, k: 0,
    applica(k, forza) {
      if (!forza && Math.abs(k - ultimoK) < 0.0008) return;
      ultimoK = k;
      this.k = k;
      const q = 1 - esce(k);
      // il ritaglio si allarga fino a sganciare il pannello
      el.style.clipPath = k >= 0.999 ? 'inset(0% 0% 0% 0% round 28px)'
        : `inset(${(q * 9).toFixed(2)}% ${(q * 7).toFixed(2)}% ${(q * 9).toFixed(2)}% ${(q * 7).toFixed(2)}% round 28px)`;
      // il numero si conta
      const c = esce(liscio(0.12, 0.88, k));
      nastro.style.transform = `translate3d(0, ${(-c * n / (n + 1) * 100).toFixed(3)}%, 0)`;
      etichetta.style.opacity = liscio(0.25, 0.6, k).toFixed(3);
      // titolo
      lettere.forEach((l, j) => {
        const t = esce(liscio(0.32 + j * 0.028, 0.66 + j * 0.028, k));
        l.style.transform = `translate3d(0, ${((1 - t) * 108).toFixed(1)}%, 0)`;
      });
      // testo
      const tp = liscio(0.55, 0.95, k);
      p.style.opacity = tp.toFixed(3);
      p.style.transform = `translate3d(0, ${((1 - tp) * 18).toFixed(1)}px, 0)`;
      visivo.applica(k);
    },
  };
}

/* ---------------------------------------------------------------- init */
export function init(ctx) {
  const { reducedMotion, isMobile } = ctx;
  const sezione = document.querySelector('#metodo');
  if (!sezione) return null;
  const carta = sezione.querySelector('.metodo__carta');
  const corsia = sezione.querySelector('.metodo__corsia');
  const track = sezione.querySelector('.metodo__striscia');
  const head = [...sezione.querySelectorAll('.metodo__head > *')];
  const statoN = sezione.querySelector('.metodo__stato-n');
  const statoNome = sezione.querySelector('.metodo__stato-nome');
  const segmenti = [...sezione.querySelectorAll('.metodo__barra b')];
  const fasi = [...track.querySelectorAll('.fase')].map((el, i) => preparaFase(el, i, isMobile));
  const N = fasi.length;
  const punto = fasi.find((f) => f.el.dataset.fase === 'punto');

  // animazioni a tempo (onde, testina, linea) solo con la sezione in vista
  let attiva = false;
  new IntersectionObserver(([e]) => {
    attiva = e.isIntersecting;
    sezione.classList.toggle('is-attiva', attiva);
  }, { rootMargin: '10% 0px' }).observe(sezione);

  let modo = 'pila';
  let G = { vw: 1, pw: 1, passo: 1, x0: 0, corsa: 0 };
  let ultimoX = null;
  let indice = -1;
  const apre = { v: 0 };   // apertura del foglio (0..1): il primo pannello si apre insieme al foglio
  let ultimoApre = -1;

  function misura() {
    const vw = corsia.clientWidth || document.documentElement.clientWidth;
    const pw = fasi[0].el.offsetWidth;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    G = { vw, pw, passo: pw + gap, x0: (vw - pw) / 2, corsa: (pw + gap) * (N - 1) };
    fasi.forEach((f) => f.visivo.misura && f.visivo.misura());
    ultimoX = null;
  }

  function statoFase(i) {
    if (i === indice) return;
    indice = i;
    statoN.textContent = pad(i + 1);
    statoNome.textContent = NOMI[i] || '';
    if (!reducedMotion) gsap.fromTo([statoN, statoNome], { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.45, ease: 'power3.out', overwrite: true });
  }

  // a ogni frame: posizione reale della striscia (già smorzata dallo scrub) → apertura di ogni pannello
  function frame() {
    if (!attiva) return;
    const t = performance.now() / 1000;
    if (modo === 'orizzontale') {
      const x = gsap.getProperty(track, 'x');
      if (x !== ultimoX || apre.v !== ultimoApre) {
        ultimoX = x;
        ultimoApre = apre.v;
        fasi.forEach((f, i) => {
          const centro = x + i * G.passo + G.pw / 2;
          const o = (centro - G.vw / 2) / G.passo;
          f.o = o;
          if (Math.abs(o) > 1.7) { f.applica(0); return; }
          const k = 1 - liscio(0.05, 0.82, Math.abs(o));
          f.applica(i === 0 ? Math.min(k, apre.v) : k);
        });
        const hp = clamp((G.x0 - x) / G.corsa, 0, 1) * (N - 1);
        segmenti.forEach((b, i) => { b.style.transform = `scaleX(${clamp(hp - i + 1, 0, 1).toFixed(3)})`; });
        statoFase(Math.round(hp));
      }
      if (punto && Math.abs(punto.o) < 1.4) punto.visivo.tick(t);
    } else if (punto && punto.inVista && !reducedMotion) {
      punto.visivo.tick(t);
    }
  }
  gsap.ticker.add(frame);

  const mm = gsap.matchMedia();
  mm.add({
    orizzontale: '(min-width: 761px) and (prefers-reduced-motion: no-preference)',
    pila: '(max-width: 760px), (prefers-reduced-motion: reduce)',
  }, (c) => {
    if (c.conditions.orizzontale) {
      modo = 'orizzontale';
      sezione.classList.remove('is-pila', 'is-statico');
      carta.style.clipPath = '';
      misura();
      fasi.forEach((f) => f.applica(0, true));
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        // parte un poco prima del pin: chi arriva dal menu trova il foglio già quasi aperto
        scrollTrigger: { trigger: sezione, start: 'top 40%', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true },
      });
      tl.fromTo(carta, { clipPath: CHIUSO }, { clipPath: APERTO, duration: 0.12, ease: 'power2.inOut' }, 0)
        .fromTo(apre, { v: 0.12 }, { v: 1, duration: 0.11, ease: 'power1.inOut' }, 0)
        .fromTo(head, { yPercent: 70, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.07, stagger: 0.015, ease: 'power3.out' }, 0.04)
        .fromTo(track, { x: () => G.x0 }, { x: () => G.x0 - G.corsa, duration: 0.78 }, 0.12)
        .fromTo(carta, { clipPath: APERTO }, { clipPath: FINE, duration: 0.07, ease: 'power2.in', immediateRender: false }, 0.93);
      const onRefresh = () => misura();
      ScrollTrigger.addEventListener('refreshInit', onRefresh);
      return () => {
        ScrollTrigger.removeEventListener('refreshInit', onRefresh);
        gsap.set(track, { clearProps: 'transform' });
        gsap.set(carta, { clearProps: 'clipPath' });
      };
    }

    // pila verticale
    modo = 'pila';
    sezione.classList.add('is-pila');
    misura();
    if (reducedMotion) {
      sezione.classList.add('is-statico');
      fasi.forEach((f) => { f.applica(1, true); f.el.style.clipPath = 'none'; });
      if (punto) punto.visivo.tick(2);
      return () => sezione.classList.remove('is-pila', 'is-statico');
    }
    fasi.forEach((f) => {
      f.applica(0, true);
      ScrollTrigger.create({
        trigger: f.el, start: 'top 94%', end: 'top 34%', scrub: 0.5,
        onUpdate: (s) => f.applica(s.progress),
        onToggle: (s) => { f.inVista = s.isActive || s.progress > 0; },
      });
    });
    if (punto) ScrollTrigger.create({ trigger: punto.el, start: 'top bottom', end: 'bottom top', onToggle: (s) => { punto.inVista = s.isActive; } });
    // ingresso e uscita del foglio: una carta con gli angoli tondi che si allarga a tutto schermo e poi si richiude
    const bordo = { e: 1, u: 0 };
    const ritaglia = () => {
      const v = Math.max(bordo.e, bordo.u);
      carta.style.clipPath = `inset(0px ${(v * 16).toFixed(1)}px 0px ${(v * 16).toFixed(1)}px round ${(v * 36).toFixed(1)}px)`;
    };
    ScrollTrigger.create({ trigger: sezione, start: 'top bottom', end: 'top 12%', scrub: true, onUpdate: (s) => { bordo.e = 1 - s.progress; ritaglia(); } });
    ScrollTrigger.create({ trigger: sezione, start: 'bottom 88%', end: 'bottom top', scrub: true, onUpdate: (s) => { bordo.u = s.progress; ritaglia(); } });
    ritaglia();
    gsap.from(head, { y: 28, opacity: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: sezione, start: 'top 75%', toggleActions: 'play none none reverse' } });
    return () => { sezione.classList.remove('is-pila'); carta.style.clipPath = ''; };
  });

  addEventListener('load', misura);
  return null;
}
