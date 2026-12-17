// 5. LAVORI — galleria con cornice ferma e miniature (porting di docs/gsap/138_wearable_frame_gallery).
// Una cornice 3:4 resta al centro; dietro scorrono i lavori con un indice continuo che insegue lo scroll con una molla
// (leggera sovraelongazione) e una "sosta" morbida su ogni lavoro. Il passaggio fra due lavori non è un fade:
// il nuovo entra con una maschera che sale dal basso (filo arancio sul bordo), dentro la maschera l'immagine slitta,
// si raddrizza e rientra dallo zoom; il precedente scivola in alto e si spegne. Nome enorme lettera per lettera,
// tipo e idea in mono, contatore "03 / 09", una sola fila di miniature che passa dietro la cornice
// (a sinistra le già viste, a destra le prossime; su mobile sotto, centrata sull'attivo). Click su miniatura → scroll.
// Ingresso dalla sezione chiara: la scena scura nasce come una carta grande quanto la cornice e si apre a tutto schermo.
import { gsap, ScrollTrigger, isMobile, reducedMotion } from './util.js';

const pad = (n) => String(n).padStart(2, '0');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// sosta: la curva rallenta vicino agli interi (ogni lavoro resta fermo un attimo) senza scatti
const sosta = (x) => { const n = Math.floor(x); const f = x - n; return n + f - Math.sin(f * Math.PI * 2) / (Math.PI * 2) * 0.9; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function init(ctx) {
  const section = document.querySelector('#lavori');
  const host = section && section.querySelector('[data-lavori]');
  if (!host || !ctx.LAVORI || !ctx.LAVORI.length) return null;
  const LAVORI = ctx.LAVORI;
  const N = LAVORI.length;
  const lenis = ctx.lenis;
  const riduci = reducedMotion;
  const scena = section.querySelector('.lavori__scena');
  const big = (l) => `${l.img}${isMobile ? '-s' : ''}.webp`;
  const small = (l) => `${l.img}-s.webp`;

  // ------------------------------------------------------------ markup generato
  host.innerHTML = `
    <div class="lv-alone" aria-hidden="true">${LAVORI.map((l) => `<img src="${small(l)}" alt="" loading="lazy" decoding="async">`).join('')}</div>
    <div class="lv-cornice" data-hover>
      <div class="lv-cornice__tilt">
        <div class="lv-cornice__win">
          ${LAVORI.map((l, i) => `
          <figure class="lv-cella" data-i="${i}">
            <div class="lv-cella__media"><img src="${big(l)}" alt="${esc(l.nome)}: ${esc(l.idea.toLowerCase())}" width="900" height="1200" loading="lazy" decoding="async"></div>
            <div class="lv-cella__velo" aria-hidden="true"></div>
            ${l.url
              ? `<a class="lv-cella__link" href="${esc(l.url)}" target="_blank" rel="noopener" tabindex="-1"><span>Apri il concept</span><i aria-hidden="true">↗</i><span class="sr-only"> ${esc(l.nome)} (si apre in una nuova scheda)</span></a>`
              : ''}
          </figure>`).join('')}
          <i class="lv-cornice__filo" aria-hidden="true"></i>
        </div>
        <span class="lv-cornice__tacca lv-cornice__tacca--a" aria-hidden="true"></span>
        <span class="lv-cornice__tacca lv-cornice__tacca--b" aria-hidden="true"></span>
        <span class="lv-cornice__tacca lv-cornice__tacca--c" aria-hidden="true"></span>
        <span class="lv-cornice__tacca lv-cornice__tacca--d" aria-hidden="true"></span>
        <p class="lv-cornice__tag" aria-hidden="true"><span class="lv-cornice__tagtxt"></span></p>
      </div>
    </div>
    <div class="lv-strip">
      <div class="lv-strip__track">
        ${LAVORI.map((l, i) => `<button type="button" class="lv-thumb" data-i="${i}" aria-label="Vai al lavoro ${pad(i + 1)}: ${esc(l.nome)}"><img src="${small(l)}" alt="" loading="lazy" decoding="async"></button>`).join('')}
      </div>
    </div>
    <p class="lv-conta" aria-hidden="true"><span class="lv-conta__mask"><span class="lv-conta__cur">01</span></span><span class="lv-conta__tot">/ ${pad(N)}</span></p>
    <div class="lv-info">
      ${LAVORI.map((l, i) => `
      <div class="lv-info__item" data-i="${i}">
        <p class="lv-info__tipo"><span>${pad(i + 1)}</span>${esc(l.url ? `Concept Vol. 02 · ${l.tipo}` : l.tipo)}</p>
        <p class="lv-info__idea">${esc(l.idea)}.</p>
      </div>`).join('')}
    </div>
    <div class="lv-nomi">
      ${LAVORI.map((l, i) => `<p class="lv-nome" data-i="${i}"><span class="sr-only">${esc(l.nome)}</span><span class="lv-nome__in" aria-hidden="true">${[...l.nome].map((c, k) => `<span class="lv-nome__l" style="--i:${k}">${esc(c)}</span>`).join('')}</span></p>`).join('')}
    </div>`;

  const stage = section.querySelector('.lavori__sticky');
  const cornice = host.querySelector('.lv-cornice');
  const tilt = host.querySelector('.lv-cornice__tilt');
  const win = host.querySelector('.lv-cornice__win');
  const filo = host.querySelector('.lv-cornice__filo');
  const tagTxt = host.querySelector('.lv-cornice__tagtxt');
  const celle = [...host.querySelectorAll('.lv-cella')].map((el) => ({
    el, img: el.querySelector('img'), velo: el.querySelector('.lv-cella__velo'), link: el.querySelector('a'), vis: null,
  }));
  const aloni = [...host.querySelectorAll('.lv-alone img')];
  const track = host.querySelector('.lv-strip__track');
  const thumbs = [...host.querySelectorAll('.lv-thumb')];
  const contaCur = host.querySelector('.lv-conta__cur');
  const info = [...host.querySelectorAll('.lv-info__item')];
  const nomi = [...host.querySelectorAll('.lv-nome')];

  // ------------------------------------------------------------ geometria
  let G = { ok: false };
  function misura() {
    const SW = stage.clientWidth;
    const mobile = SW <= 760;
    const fw = cornice.offsetWidth;
    const fh = cornice.offsetHeight;
    const th = mobile ? 56 : Math.round(clamp(fh * 0.17, 64, 96));
    const tw = Math.round(th * 0.75);
    const gap = mobile ? 10 : Math.round(tw * 0.22);
    thumbs.forEach((t) => { t.style.width = `${tw}px`; t.style.height = `${th}px`; });
    // posizione della cornice nello sticky (senza trasformazioni: offset*)
    const fx = cornice.offsetLeft;
    const fy = cornice.offsetTop;
    G = { ok: true, SW, SH: stage.clientHeight, mobile, fw, fh, fx, fy, tw, th, passo: tw + gap, salto: fw / 2 + gap * 2.2 + tw / 2 };
    // la fila di miniature: a desktop a metà altezza della cornice, su mobile in fondo
    if (!mobile) track.style.top = `${Math.round(fy + fh / 2 - th / 2)}px`;
    else track.style.top = '';
    adattaNomi();
    render(true);
  }

  // i nomi devono stare su una riga: si misura la larghezza a 100px e si scala
  function adattaNomi() {
    const disp = G.SW - (G.mobile ? 36 : 2 * Math.max(18, G.SW * 0.045));
    const max = G.mobile ? Math.min(88, G.SH * 0.085) : Math.min(200, G.SH * 0.19);
    nomi.forEach((n) => {
      const inner = n.querySelector('.lv-nome__in');
      n.style.fontSize = '100px';
      const w = inner.offsetWidth || 1;
      n.style.fontSize = `${Math.floor(Math.min(max, (disp / w) * 100 * 0.98))}px`;
    });
  }

  // ------------------------------------------------------------ stato: indice continuo con molla
  let obiettivo = 0;
  let idx = 0;
  let vel = 0;
  let corrente = -1;
  let dentro = false; // la sezione è in vista: solo allora il nome attivo entra
  const tiltS = { x: 0, y: 0, tx: 0, ty: 0 };

  function render(forza) {
    if (!G.ok) return;
    // celle: maschera che sale + immagine che slitta dentro la maschera
    let filoY = -1;
    celle.forEach((c, i) => {
      const o = idx - i;
      const vis = o > -0.999 && o < 0.999;
      if (c.vis !== vis || forza) {
        c.el.style.visibility = vis ? 'visible' : 'hidden';
        c.vis = vis;
      }
      if (!vis) return;
      const px = tiltS.x * -3.2;
      const py = tiltS.y * -3.2;
      if (o < 0) {
        // in arrivo: v 0 → 1
        const v = 1 + o;
        const e = 1 - v;
        c.el.style.clipPath = `inset(${(e * 100).toFixed(3)}% 0 0 0)`;
        c.el.style.zIndex = String(10 + i);
        const s = 1.06 + e * 0.28;
        c.img.style.transform = `translate3d(${px.toFixed(2)}%, ${(py + e * 26).toFixed(3)}%, 0) rotate(${(e * -5).toFixed(3)}deg) scale(${s.toFixed(4)})`;
        c.velo.style.opacity = (e * 0.35).toFixed(3);
        if (v > 0.002 && v < 0.998) filoY = e;
      } else {
        // centrata o in uscita: o 0 → 1
        c.el.style.clipPath = 'inset(0% 0 0 0)';
        c.el.style.zIndex = String(10 + i);
        const s = 1.06 + o * 0.1;
        c.img.style.transform = `translate3d(${px.toFixed(2)}%, ${(py - o * 14).toFixed(3)}%, 0) scale(${s.toFixed(4)})`;
        c.velo.style.opacity = (o * 0.72).toFixed(3);
      }
    });
    if (filoY >= 0) {
      filo.style.opacity = '1';
      filo.style.transform = `translate3d(0, ${(filoY * G.fh).toFixed(2)}px, 0)`;
    } else filo.style.opacity = '0';

    // alone colorato dietro la cornice: dissolvenza con la distanza
    aloni.forEach((a, i) => {
      const d = Math.abs(idx - i);
      const op = d < 1 ? (1 - d) * 0.4 : 0;
      a.style.opacity = op.toFixed(3);
      a.style.visibility = op > 0.003 ? 'visible' : 'hidden';
    });

    // miniature: una fila sola che passa dietro la cornice (desktop) o sotto (mobile)
    const cx = G.SW / 2;
    thumbs.forEach((t, i) => {
      const d = i - idx;
      let x;
      let op;
      let sc;
      if (G.mobile) {
        x = cx + d * G.passo - G.tw / 2;
        const ad = Math.abs(d);
        op = clamp(1 - ad / 4.2, 0, 1) * (0.5 + 0.5 * (1 - smooth(0, 0.7, ad)));
        sc = 1 + 0.16 * (1 - smooth(0, 0.8, ad));
      } else {
        const lato = clamp(d * 1.25, -1, 1); // salta la cornice in un passo
        x = cx + d * G.passo + lato * G.salto - G.tw / 2;
        const ad = Math.abs(d);
        op = smooth(0.3, 0.95, ad) * clamp(1 - (ad - 1) / 4.5, 0, 1);
        sc = 1;
      }
      t.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0) scale(${sc.toFixed(3)})`;
      t.style.opacity = op.toFixed(3);
      t.classList.toggle('is-active', Math.round(idx) === i);
    });

    // inclinazione della cornice
    tilt.style.transform = `rotateX(${(tiltS.y * -7).toFixed(3)}deg) rotateY(${(tiltS.x * 9).toFixed(3)}deg)`;

    const k = clamp(Math.round(idx), 0, N - 1);
    if (k !== corrente) attiva(k);
  }

  // cambio discreto: nome, informazioni, contatore, etichetta, link raggiungibile
  let tlConta = null;
  function attiva(k) {
    const prima = corrente;
    corrente = k;
    const dir = prima < 0 ? 1 : (k > prima ? 1 : -1);
    nomi.forEach((n, i) => {
      n.classList.toggle('is-active', dentro && i === k);
      n.classList.toggle('is-past', i < k);
      if (i === k) n.removeAttribute('aria-hidden'); else n.setAttribute('aria-hidden', 'true');
    });
    info.forEach((n, i) => {
      n.classList.toggle('is-active', i === k);
      n.classList.toggle('is-past', i < k);
    });
    celle.forEach((c, i) => { if (c.link) c.link.tabIndex = i === k ? 0 : -1; });
    const l = LAVORI[k];
    const tag = l.url ? 'Concept Vol. 02' : 'Sperimentazione';
    if (riduci || prima < 0) {
      contaCur.textContent = pad(k + 1);
      tagTxt.textContent = tag;
      return;
    }
    if (tlConta) tlConta.kill();
    tlConta = gsap.timeline()
      .to([contaCur, tagTxt], { yPercent: -110 * dir, duration: 0.2, ease: 'power2.in', stagger: 0.03 })
      .add(() => { contaCur.textContent = pad(k + 1); tagTxt.textContent = tag; })
      .fromTo([contaCur, tagTxt], { yPercent: 110 * dir }, { yPercent: 0, duration: 0.55, ease: 'expo.out', stagger: 0.04 });
  }

  function aggiornaDentro(v) {
    if (dentro === v) return;
    dentro = v;
    nomi.forEach((n, i) => n.classList.toggle('is-active', dentro && i === corrente));
  }

  // ------------------------------------------------------------ scroll
  let progresso = 0;
  const stPin = ScrollTrigger.create({
    trigger: section,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (self) => {
      progresso = self.progress;
      const p = clamp((progresso - 0.04) / 0.88, 0, 1);
      obiettivo = sosta(p * (N - 1));
    },
  });
  ScrollTrigger.create({
    trigger: section,
    start: 'top 45%',
    end: 'bottom 30%',
    onToggle: (self) => aggiornaDentro(self.isActive),
  });

  // ingresso: la scena scura nasce grande quanto la cornice e si apre a tutto schermo sulla sezione chiara
  if (scena && !riduci) {
    const daCornice = () => {
      if (!G.ok) misura();
      const t = G.fy;
      const l = G.fx;
      const r = G.SW - (G.fx + G.fw);
      const b = G.SH - (G.fy + G.fh);
      return `inset(${t}px ${r}px ${b}px ${l}px round 4px)`;
    };
    gsap.fromTo(scena, { clipPath: daCornice }, {
      clipPath: 'inset(0px 0px 0px 0px round 0px)',
      ease: 'power2.inOut',
      immediateRender: true,
      scrollTrigger: { trigger: section, start: 'top 92%', end: 'top top', scrub: 0.6, invalidateOnRefresh: true },
    });
    // le scritte attorno salgono mentre la carta si apre
    gsap.fromTo(section.querySelectorAll('.lavori__head, .lv-conta, .lv-info, .lv-strip'), { y: 60, opacity: 0 }, {
      y: 0, opacity: 1, ease: 'power2.out', stagger: 0.04,
      scrollTrigger: { trigger: section, start: 'top 40%', end: 'top top', scrub: 0.6 },
    });
  }

  // ------------------------------------------------------------ click sulle miniature → scroll al lavoro
  const vaiA = (k) => {
    const p = 0.04 + (k / (N - 1)) * 0.88;
    const y = stPin.start + p * (stPin.end - stPin.start);
    if (lenis) lenis.scrollTo(y, { duration: riduci ? 0 : 1.2 });
    else window.scrollTo({ top: y, behavior: riduci ? 'auto' : 'smooth' });
  };
  thumbs.forEach((t, i) => t.addEventListener('click', () => vaiA(i)));
  // tastiera: frecce sulla fila di miniature
  track.addEventListener('keydown', (e) => {
    const i = thumbs.indexOf(document.activeElement);
    if (i < 0) return;
    let j = -1;
    if (e.key === 'ArrowRight') j = Math.min(N - 1, i + 1);
    else if (e.key === 'ArrowLeft') j = Math.max(0, i - 1);
    if (j >= 0) { e.preventDefault(); thumbs[j].focus({ preventScroll: true }); vaiA(j); }
  });

  // ------------------------------------------------------------ inclinazione al passaggio (solo puntatore fine)
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (fine && !riduci) {
    cornice.addEventListener('pointermove', (e) => {
      const r = cornice.getBoundingClientRect();
      tiltS.tx = clamp((e.clientX - r.left) / r.width - 0.5, -0.5, 0.5) * 2;
      tiltS.ty = clamp((e.clientY - r.top) / r.height - 0.5, -0.5, 0.5) * 2;
    });
    cornice.addEventListener('pointerleave', () => { tiltS.tx = 0; tiltS.ty = 0; });
  }

  // ------------------------------------------------------------ ciclo (ticker GSAP): molla di secondo ordine
  const OM = Math.PI * 2 * 1.4;
  const ZETA = 0.8;
  let attivo = false;
  new IntersectionObserver(([e]) => { attivo = e.isIntersecting; }, { rootMargin: '10% 0px' }).observe(section);
  gsap.ticker.add((time, deltaMs) => {
    if (!attivo || !G.ok) return;
    const dt = Math.min(deltaMs / 1000, 1 / 20);
    let muove = false;
    if (riduci) {
      const t = Math.round(obiettivo);
      if (t !== idx) { idx = t; muove = true; }
    } else {
      const passi = 3;
      const h = dt / passi;
      for (let s = 0; s < passi; s++) {
        const a = OM * OM * (obiettivo - idx) - 2 * ZETA * OM * vel;
        vel += a * h;
        idx += vel * h;
      }
      if (Math.abs(obiettivo - idx) > 1e-4 || Math.abs(vel) > 1e-4) muove = true;
    }
    const kk = 1 - Math.exp(-dt * 7);
    const dx = tiltS.tx - tiltS.x;
    const dy = tiltS.ty - tiltS.y;
    if (Math.abs(dx) > 1e-4 || Math.abs(dy) > 1e-4) {
      tiltS.x += dx * kk;
      tiltS.y += dy * kk;
      muove = true;
    }
    if (muove) render(false);
  });

  misura();
  ScrollTrigger.addEventListener('refresh', misura);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { adattaNomi(); });
  return null;
}
