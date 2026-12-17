// 9. CONTATTI — "Facciamo (muovere) il tuo."
// Due effetti della libreria riscritti per 2Buttons:
// - 160 pioggia di carte: quando la sezione entra, le carte dei lavori (una InstancedMesh, un atlas con le nove foto)
//   cadono ruotando e si posano ai lati del titolo e del pannello. Ogni carta ha una "casa" in coordinate della sezione;
//   il bersaglio di ogni fotogramma è casa + parallasse (le vicine corrono più della pagina) + deriva lenta + spinta
//   del puntatore + repulsione dai rettangoli del testo, e la carta lo insegue con una molla poco smorzata.
//   Le carte lontane sono più piccole, sfocate (mipmap) e velate di notte. Le carte più in basso cadono quando la loro
//   casa entra nello schermo, così la pioggia accompagna anche il pannello.
// - 159 passi che ricolorano il pannello: il configuratore del brief in tre passi più l'anteprima; a ogni passo un
//   nuovo fondo si apre a cerchio dal pulsante premuto (clip-path), lo stepper segna il punto, il riepilogo è aria-live.
// Nessun dato viene inviato: il brief si apre nel client di posta (mailto) oppure si copia negli appunti.
import { sectionGL, imgTexture, isMobile } from './util.js';

const SETTORI = ['Food e locali', 'Ospitalità', 'Moda e design', 'Casa e arredo', 'Tecnologia', 'Cultura ed eventi', 'Agenzia (partnership)', 'Altro'];
const SERVE = ['Sito completo', 'Landing o lancio', 'Product experience', 'Brand experience', 'Cultural experience', 'Digital activation'];
const QUANDO = ['Appena possibile', 'Entro tre mesi', 'Sto esplorando'];
const PASSI = ['Settore', 'Cosa serve', 'Due righe', 'Il brief'];

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const liscio = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function init(ctx) {
  const sezione = document.querySelector('#contatti');
  if (!sezione) return null;
  const finePointer = !isMobile && matchMedia('(pointer: fine)').matches && !ctx.reducedMotion;

  titolo(ctx, sezione);
  configuratore(ctx, sezione, finePointer);
  if (ctx.webgl) {
    try { pioggia(ctx, sezione); } catch (err) { document.documentElement.classList.add('contatti-senza-gl'); }
  }
  return null;
}

/* ------------------------------------------------------------------ titolo */
function titolo(ctx, sezione) {
  const { gsap, ScrollTrigger, reducedMotion } = ctx;
  const righe = sezione.querySelectorAll('.contatti__riga-in');
  const intro = sezione.querySelector('.contatti__intro');
  const eyebrow = sezione.querySelector('.contatti__testa .eyebrow');
  const em = sezione.querySelector('.contatti__titolo em');

  // "muovere" si muove davvero: le lettere ondeggiano piano (solo transform, ferme fuori vista)
  let onda = null;
  if (em && !reducedMotion) {
    const parola = em.textContent;
    em.textContent = '';
    [...parola].forEach((ch) => {
      const s = document.createElement('span');
      s.className = 'contatti__l';
      s.textContent = ch;
      em.appendChild(s);
    });
    onda = gsap.to(em.children, {
      yPercent: -9, rotate: -5, duration: 0.95, ease: 'sine.inOut',
      stagger: { each: 0.09, yoyo: true, repeat: -1 }, paused: true,
    });
    ScrollTrigger.create({ trigger: sezione.querySelector('.contatti__testa'), start: 'top bottom', end: 'bottom top', onToggle: (s) => (s.isActive ? onda.play() : onda.pause()) });
  }

  if (reducedMotion) return;
  gsap.set(righe, { yPercent: 108 });
  gsap.set([eyebrow, intro], { autoAlpha: 0, y: 24 });
  ScrollTrigger.create({
    trigger: sezione, start: 'top 62%', once: true,
    onEnter: () => {
      gsap.to(eyebrow, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'expo.out' });
      gsap.to(righe, { yPercent: 0, duration: 1.35, ease: 'expo.out', stagger: 0.11, delay: 0.1 });
      gsap.to(intro, { autoAlpha: 1, y: 0, duration: 1.1, ease: 'expo.out', delay: 0.55 });
    },
  });
}

/* ------------------------------------------------------------------ configuratore del brief (159) */
function configuratore(ctx, sezione, finePointer) {
  const { gsap, ScrollTrigger, reducedMotion, BRAND } = ctx;
  const form = sezione.querySelector('[data-brief]');
  if (!form) return;
  const email = (ctx.CONTATTO_EMAIL || '').trim();

  const chips = (nome, voci, tipo) => voci.map((v, i) => `
    <label class="chip" data-hover><input type="${tipo}" name="${nome}" value="${esc(v)}" id="brief-${nome}-${i}"><span class="chip__testo">${esc(v)}</span></label>`).join('');

  form.innerHTML = `
    <div class="brief__fondi" aria-hidden="true">${PASSI.map((_, k) => `<i class="brief__fondo brief__fondo--${k}"></i>`).join('')}</div>
    <div class="brief__testa">
      <ol class="brief__passi" aria-label="Passi del brief">
        ${PASSI.map((p, k) => `<li><button type="button" class="brief__passo" data-vai="${k}" data-hover${k === 0 ? ' aria-current="step"' : ''}><span class="brief__passo-n">0${k + 1}</span><span class="brief__passo-nome">${p}</span></button></li>`).join('')}
      </ol>
      <p class="brief__conta" aria-hidden="true"><span data-conta>01</span> / 04</p>
    </div>
    <div class="brief__corpo">
      <div class="brief__step" data-step="0" role="radiogroup" aria-labelledby="brief-d0">
        <div class="brief__lato">
          <h3 class="brief__domanda" id="brief-d0" tabindex="-1"><span class="brief__anim">In che <span class="paren">(<em>settore</em>)</span> lavori?</span></h3>
          <p class="brief__aiuto brief__anim">Una sola scelta: ci serve per capire il pubblico.</p>
        </div>
        <div class="brief__chips brief__anim">${chips('settore', SETTORI, 'radio')}</div>
      </div>
      <div class="brief__step" data-step="1" role="group" aria-labelledby="brief-d1">
        <div class="brief__lato">
          <h3 class="brief__domanda" id="brief-d1" tabindex="-1"><span class="brief__anim">Cosa ti <span class="paren">(<em>serve</em>)</span>?</span></h3>
          <p class="brief__aiuto brief__anim">Anche più di una cosa.</p>
        </div>
        <div class="brief__chips brief__anim">${chips('serve', SERVE, 'checkbox')}</div>
      </div>
      <div class="brief__step" data-step="2" role="group" aria-labelledby="brief-d2">
        <div class="brief__lato">
          <h3 class="brief__domanda" id="brief-d2" tabindex="-1"><span class="brief__anim">Due <span class="paren">(<em>righe</em>)</span> su di te.</span></h3>
          <p class="brief__aiuto brief__anim">Bastano poche parole: il resto lo chiediamo noi.</p>
        </div>
        <div class="brief__destra">
          <div class="campo brief__anim">
            <label class="campo__label" for="brief-nome">Nome o azienda</label>
            <input class="campo__input" id="brief-nome" name="nome" type="text" autocomplete="organization" maxlength="120" placeholder="Come ti chiami, per chi lavori">
          </div>
          <div class="campo brief__anim">
            <label class="campo__label" for="brief-messaggio">Il progetto in breve</label>
            <textarea class="campo__input campo__area" id="brief-messaggio" name="messaggio" rows="2" maxlength="1200" placeholder="Cosa vendi, a chi, cosa vorresti che si ricordasse"></textarea>
          </div>
          <fieldset class="brief__quando brief__anim">
            <legend class="campo__label">Quando vorresti partire?</legend>
            <div class="brief__chips">${chips('quando', QUANDO, 'radio')}</div>
          </fieldset>
        </div>
      </div>
      <div class="brief__step brief__step--fine" data-step="3" role="group" aria-labelledby="brief-d3">
        <div class="brief__lato">
          <h3 class="brief__domanda" id="brief-d3" tabindex="-1"><span class="brief__anim">Ecco il tuo <span class="paren">(<em>brief</em>)</span>.</span></h3>
          <p class="brief__aiuto brief__anim">${email ? 'Si apre nella tua email già compilato: controllalo e invialo tu.' : 'Copialo e mandalo dove preferisci: da questa pagina non parte nulla.'}</p>
          <div class="brief__azioni brief__anim">
            ${email
              ? `<a class="brief__btn brief__btn--invia" data-invia data-magnete href="mailto:${esc(email)}"><span class="brief__btn-in">Apri nella tua email <span aria-hidden="true">→</span></span></a>`
              : `<button type="button" class="brief__btn brief__btn--invia" data-copia data-magnete><span class="brief__btn-in">Copia il brief</span></button>`}
            <p class="brief__stato" data-stato role="status" aria-live="polite"></p>
          </div>
          ${email ? '' : '<p class="brief__nota brief__anim">L\'indirizzo email dello studio non è ancora configurato: copia il brief e invialo dove preferisci.</p>'}
        </div>
        <pre class="brief__anteprima brief__anim" data-anteprima tabindex="0" aria-label="Anteprima del brief"></pre>
      </div>
    </div>
    <div class="brief__barra">
      <p class="brief__riepilogo" data-riepilogo aria-live="polite"></p>
      <div class="brief__nav">
        <button type="button" class="brief__btn brief__btn--linea" data-indietro data-magnete><span class="brief__btn-in"><span aria-hidden="true">←</span> Indietro</span></button>
        <button type="button" class="brief__btn brief__btn--pieno" data-avanti data-magnete><span class="brief__btn-in">Avanti <span aria-hidden="true">→</span></span></button>
      </div>
    </div>`;
  form.classList.add('is-pronto');

  const $ = (s) => form.querySelector(s);
  const $$ = (s) => [...form.querySelectorAll(s)];
  const steps = $$('.brief__step');
  const fondi = $$('.brief__fondo');
  const bottoniPasso = $$('.brief__passo');
  const conta = $('[data-conta]');
  const riepilogo = $('[data-riepilogo]');
  const anteprima = $('[data-anteprima]');
  const stato = $('[data-stato]');
  const avanti = $('[data-avanti]');
  const indietro = $('[data-indietro]');
  const nome = $('#brief-nome');
  const messaggio = $('#brief-messaggio');

  let attuale = 0;
  const valori = () => ({
    settore: (form.querySelector('input[name="settore"]:checked') || {}).value || '',
    serve: $$('input[name="serve"]:checked').map((i) => i.value),
    quando: (form.querySelector('input[name="quando"]:checked') || {}).value || '',
    nome: nome.value.trim(),
    messaggio: messaggio.value.trim(),
  });

  function testoBrief() {
    const v = valori();
    const r = [
      `Ciao ${BRAND},`,
      'vorrei parlarvi di un progetto.',
      '',
      `Settore: ${v.settore || 'da definire'}`,
      `Cosa serve: ${v.serve.length ? v.serve.join(', ') : 'da definire'}`,
      `Quando: ${v.quando || 'da definire'}`,
    ];
    if (v.nome) r.push(`Nome o azienda: ${v.nome}`);
    if (v.messaggio) r.push('', 'Il progetto in breve:', v.messaggio);
    r.push('', 'A presto.');
    return r.join('\n');
  }
  const oggetto = () => {
    const v = valori();
    return `Brief per ${BRAND}${v.settore ? ` · ${v.settore}` : ''}${v.nome ? ` · ${v.nome}` : ''}`;
  };

  // riepilogo in basso, letto dagli screen reader a ogni scelta
  function aggiornaRiepilogo() {
    if (attuale === 3) {
      riepilogo.textContent = 'Nessun dato viene inviato da questa pagina.';
      riepilogo.classList.add('is-vuoto');
      return;
    }
    const v = valori();
    const pezzi = [v.settore, v.serve.join(', '), v.quando].filter(Boolean);
    riepilogo.textContent = pezzi.length ? pezzi.join(' · ') : 'Il riepilogo si compone mentre scegli.';
    riepilogo.classList.toggle('is-vuoto', !pezzi.length);
  }
  form.addEventListener('change', aggiornaRiepilogo);
  form.addEventListener('input', () => { if (attuale === 3) aggiornaAnteprima(); });
  aggiornaRiepilogo();

  function aggiornaAnteprima() {
    anteprima.textContent = testoBrief();
    const invia = $('[data-invia]');
    if (invia) invia.href = `mailto:${email}?subject=${encodeURIComponent(oggetto())}&body=${encodeURIComponent(testoBrief())}`;
  }

  // copia negli appunti: API moderna, poi select + execCommand, poi selezione a mano
  const copia = $('[data-copia]');
  if (copia) {
    copia.addEventListener('click', async () => {
      const testo = testoBrief();
      let ok = false;
      try {
        if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(testo); ok = true; }
      } catch (e) { ok = false; }
      if (!ok) {
        const ta = document.createElement('textarea');
        ta.value = testo;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;';
        document.body.appendChild(ta);
        ta.select();
        try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
        ta.remove();
      }
      if (ok) {
        stato.textContent = 'Brief copiato negli appunti.';
        copia.classList.add('is-fatto');
        copia.querySelector('.brief__btn-in').textContent = 'Copiato';
        setTimeout(() => { copia.classList.remove('is-fatto'); copia.querySelector('.brief__btn-in').textContent = 'Copia di nuovo'; }, 2400);
      } else {
        stato.textContent = 'Non riesco a copiare da qui: il testo è selezionato, copialo a mano.';
        const sel = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(anteprima);
        sel.removeAllRanges();
        sel.addRange(range);
      }
    });
  }

  /* passi */
  let zFondo = 1;
  const corpo = $('.brief__corpo');
  steps.forEach((s, k) => {
    if (k !== 0) { s.inert = true; gsap.set(s, { autoAlpha: 0 }); } else s.classList.add('is-attivo');
  });
  // il pannello è alto quanto il passo attivo (gli altri escono dal flusso): niente vuoti, l'altezza si raccorda
  fondi.forEach((f, k) => gsap.set(f, { clipPath: k === 0 ? 'circle(150% at 50% 50%)' : 'circle(0% at 50% 50%)' }));
  form.dataset.passo = '0';

  function aggiornaComandi() {
    bottoniPasso.forEach((b, k) => {
      if (k === attuale) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      b.classList.toggle('is-fatto', k < attuale);
    });
    conta.textContent = `0${attuale + 1}`;
    indietro.classList.toggle('is-nascosto', attuale === 0);
    indietro.disabled = attuale === 0;
    avanti.classList.toggle('is-nascosto', attuale === steps.length - 1);
    avanti.disabled = attuale === steps.length - 1;
    const etichetta = avanti.querySelector('.brief__btn-in');
    etichetta.innerHTML = attuale === steps.length - 2 ? 'Vedi il brief <span aria-hidden="true">→</span>' : 'Avanti <span aria-hidden="true">→</span>';
  }
  aggiornaComandi();

  function vai(k, origine) {
    k = clamp(k, 0, steps.length - 1);
    if (k === attuale) return;
    const dir = k > attuale ? 1 : -1;
    const da = steps[attuale];
    const a = steps[k];
    attuale = k;
    if (k === 3) aggiornaAnteprima();
    stato.textContent = '';

    // nuovo fondo che si apre a cerchio dal pulsante premuto
    const rf = form.getBoundingClientRect();
    let x = rf.width / 2, y = rf.height / 2;
    if (origine) {
      const ro = origine.getBoundingClientRect();
      x = ro.left + ro.width / 2 - rf.left;
      y = ro.top + ro.height / 2 - rf.top;
    }
    const R = Math.hypot(Math.max(x, rf.width - x), Math.max(y, rf.height - y)) + 4;
    const fondo = fondi[k];
    fondo.style.zIndex = String(++zFondo);
    form.dataset.passo = String(k);

    da.inert = true;
    a.inert = false;
    const h0 = corpo.offsetHeight;
    da.classList.remove('is-attivo');
    a.classList.add('is-attivo');
    const h1 = corpo.offsetHeight;
    if (h1 !== h0) {
      if (reducedMotion) ScrollTrigger.refresh();
      else gsap.fromTo(corpo, { height: h0 }, { height: h1, duration: 0.7, ease: 'expo.inOut', overwrite: true, clearProps: 'height', onComplete: () => ScrollTrigger.refresh() });
    }
    if (reducedMotion) {
      gsap.set(fondo, { clipPath: `circle(${R}px at ${x}px ${y}px)` });
      fondi.forEach((f) => { if (f !== fondo) gsap.set(f, { clipPath: 'circle(0px at 50% 50%)' }); });
      gsap.set(da, { autoAlpha: 0 });
      gsap.set(a, { autoAlpha: 1 });
    } else {
      gsap.fromTo(fondo, { clipPath: `circle(0px at ${x}px ${y}px)` }, {
        clipPath: `circle(${R}px at ${x}px ${y}px)`, duration: 0.95, ease: 'expo.inOut', overwrite: true,
        // i fondi rimasti sotto si chiudono: niente aloni di colore negli angoli arrotondati
        onComplete: () => fondi.forEach((f) => { if (f !== fondo) gsap.set(f, { clipPath: 'circle(0px at 50% 50%)' }); }),
      });
      gsap.to(da, { autoAlpha: 0, y: -22 * dir, duration: 0.32, ease: 'power2.in', overwrite: true });
      gsap.set(a, { autoAlpha: 1, y: 0 });
      gsap.fromTo(a.querySelectorAll('.brief__anim'), { autoAlpha: 0, y: 34 * dir }, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'expo.out', stagger: 0.06, delay: 0.28, overwrite: true });
    }
    aggiornaComandi();
    aggiornaRiepilogo();
    const titoloPasso = a.querySelector('.brief__domanda');
    if (titoloPasso) titoloPasso.focus({ preventScroll: true });
  }

  avanti.addEventListener('click', () => vai(attuale + 1, avanti));
  indietro.addEventListener('click', () => vai(attuale - 1, indietro));
  bottoniPasso.forEach((b, k) => b.addEventListener('click', () => vai(k, b)));
  form.addEventListener('submit', (e) => { e.preventDefault(); if (attuale < steps.length - 1) vai(attuale + 1, avanti); });
  // Invio su un chip = avanti (tastiera)
  form.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('.chip input')) { e.preventDefault(); e.target.click(); vai(attuale + 1, avanti); }
  });

  // bottoni magnetici, solo con mouse
  if (finePointer) $$('[data-magnete]').forEach((el) => magnete(gsap, el));

  // ingresso del pannello
  if (!reducedMotion) {
    gsap.set(form, { y: 80, autoAlpha: 0 });
    ScrollTrigger.create({
      trigger: form, start: 'top 88%', once: true,
      onEnter: () => gsap.to(form, { y: 0, autoAlpha: 1, duration: 1.3, ease: 'expo.out' }),
    });
  }
}

function magnete(gsap, el, forza = 0.32) {
  const dentro = el.querySelector('.brief__btn-in') || el;
  const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3' });
  const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3' });
  const xi = gsap.quickTo(dentro, 'x', { duration: 0.6, ease: 'power3' });
  const yi = gsap.quickTo(dentro, 'y', { duration: 0.6, ease: 'power3' });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2 - gsap.getProperty(el, 'x');
    const cy = r.top + r.height / 2 - gsap.getProperty(el, 'y');
    const dx = e.clientX - cx, dy = e.clientY - cy;
    xTo(dx * forza); yTo(dy * forza);
    xi(dx * forza * 0.45); yi(dy * forza * 0.45);
  });
  el.addEventListener('pointerleave', () => { xTo(0); yTo(0); xi(0); yi(0); });
}

/* ------------------------------------------------------------------ pioggia di carte (160) */
function pioggia(ctx, sezione) {
  const { THREE, gsap, ScrollTrigger, reducedMotion, LAVORI } = ctx;
  const canvas = sezione.querySelector('.contatti__gl');
  const testa = sezione.querySelector('.contatti__testa');
  const form = sezione.querySelector('[data-brief]');
  const glx = sectionGL({ canvas, section: sezione, clearAlpha: 0 });
  const { renderer } = glx;

  const glInfo = renderer.getContext();
  let software = false;
  try {
    const ext = glInfo.getExtension('WEBGL_debug_renderer_info');
    software = /swiftshader|llvmpipe|software|basic render/i.test(ext ? glInfo.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '');
  } catch (e) { /* nome non disponibile */ }

  const scena = new THREE.Scene();
  const FOV = 30;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 6000);
  let D = 1000; // distanza della camera: 1 unità del piano z = 0 vale 1 pixel

  // atlas 3×3 con margini ripetuti (servono alla sfocatura dei mipmap)
  const FOTO = LAVORI.slice(0, 9);
  const CW = isMobile ? 240 : 360, CH = isMobile ? 320 : 480, M = isMobile ? 18 : 26;
  const AW = 3 * (CW + 2 * M), AH = 3 * (CH + 2 * M);

  const N_MAX = isMobile ? 20 : 52;
  const geo = new THREE.PlaneGeometry(0.75, 1);
  const aCella = new THREE.InstancedBufferAttribute(new Float32Array(N_MAX * 2), 2);
  const aFx = new THREE.InstancedBufferAttribute(new Float32Array(N_MAX * 4), 4);
  aCella.setUsage(THREE.DynamicDrawUsage);
  aFx.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aCella', aCella);
  geo.setAttribute('aFx', aFx);

  const materiale = new THREE.ShaderMaterial({
    uniforms: {
      uAtlas: { value: null },
      uCella: { value: new THREE.Vector2(CW / AW, CH / AH) },
      uFondo: { value: new THREE.Color(0x0b0b0d) },
      uRaggio: { value: 0.03 },
      uNebbia: { value: 0.5 },
      uSfoca: { value: 3.0 },
    },
    vertexShader: /* glsl */ `
      attribute vec2 aCella;
      attribute vec4 aFx;
      varying vec2 vUv;
      varying vec2 vCella;
      varying vec4 vFx;
      void main() {
        vUv = uv;
        vCella = aCella;
        vFx = aFx;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uAtlas;
      uniform vec2 uCella;
      uniform vec3 uFondo;
      uniform float uRaggio;
      uniform float uNebbia;
      uniform float uSfoca;
      varying vec2 vUv;
      varying vec2 vCella;
      varying vec4 vFx; // xy separazione cromatica, z opacità, w profondità 0 (vicino) .. 1 (lontano)
      float bordo(vec2 uv) {
        vec2 p = (uv - 0.5) * vec2(0.75, 1.0);
        vec2 b = vec2(0.375, 0.5) - uRaggio;
        vec2 q = abs(p) - b;
        return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRaggio;
      }
      float maschera(vec2 uv, float morbido) {
        float d = bordo(uv);
        float aa = fwidth(d) * 0.85 + morbido;
        return 1.0 - smoothstep(-aa, aa, d);
      }
      vec3 foto(vec2 uv, float bias) {
        uv = clamp(uv, 0.004, 0.996);
        return texture2D(uAtlas, vCella + uv * uCella, bias).rgb;
      }
      void main() {
        vec2 uv = vUv;
        if (!gl_FrontFacing) uv.x = 1.0 - uv.x;
        float lontano = vFx.w;
        float sf = lontano * lontano;
        float bias = sf * uSfoca;
        float morbido = sf * 0.022;
        vec2 o = vFx.xy;
        float aR = maschera(uv + o, morbido);
        float aG = maschera(uv, morbido);
        float aB = maschera(uv - o, morbido);
        vec3 c = vec3(foto(uv + o, bias).r, foto(uv, bias).g, foto(uv - o, bias).b);
        float d = bordo(uv);
        // filo chiaro sul bordo, come la carta di una stampa
        c = mix(c, vec3(0.95, 0.93, 0.89), (1.0 - smoothstep(0.0, 0.006, -d)) * 0.55 * (1.0 - sf));
        // retro: carta scura
        if (!gl_FrontFacing) c = mix(c * 0.5, vec3(0.20, 0.19, 0.18), 0.7);
        c = mix(c, uFondo, lontano * uNebbia);
        vec3 a = vec3(aR, aG, aB);
        float A = max(aG, max(aR, aB));
        vec3 col = c * a + uFondo * (A - a);
        float al = vFx.z * (1.0 - lontano * 0.3);
        gl_FragColor = vec4(col * al, A * al);
        if (gl_FragColor.a < 0.003) discard;
      }
    `,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });

  const mesh = new THREE.InstancedMesh(geo, materiale, N_MAX);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.count = 0;
  scena.add(mesh);

  /* ---------- impaginazione: case delle carte in coordinate della sezione ---------- */
  const K = 7; // x y z, rx ry rz, scala
  const stato = new Float32Array(N_MAX * K);
  const vel = new Float32Array(N_MAX * K);
  const meta = new Float32Array(N_MAX * K);
  const celle = new Float32Array(N_MAX * 2);
  const carte = [];
  let n = 0;
  const L = { w: 1, h: 1, vh: innerHeight, base: 120 };
  const Z_VICINO = 110, Z_LONTANO = -640;
  // rettangoli da non coprire (relativi alla sezione): testo con margine pieno, pannello con margine negativo
  let testi = [];
  let pannello = { x0: 0, x1: 0, y0: 0, y1: 0 };
  let seme = 160;
  const caso = () => ((seme = (seme * 16807) % 2147483647) / 2147483647);

  function misura() {
    const rs = sezione.getBoundingClientRect();
    const rel = (el) => {
      const r = el.getBoundingClientRect();
      return { x0: r.left - rs.left, x1: r.right - rs.left, y0: r.top - rs.top, y1: r.bottom - rs.top };
    };
    testi = [...testa.querySelectorAll('.eyebrow, .contatti__riga, .contatti__intro')].map(rel);
    pannello = rel(form);
    // il pannello può essere ancora spostato dalla sua entrata (y): si toglie lo spostamento
    const dy = Number(gsap.getProperty(form, 'y')) || 0;
    pannello.y0 -= dy; pannello.y1 -= dy;
    L.altezza = rs.height;
  }

  function semina() {
    seme = 160;
    misura();
    const W = L.w;
    const H = L.altezza;
    const cella = L.base * (isMobile ? 1.05 : 1.12);
    const x0 = -W * 0.05, x1 = W * 1.05;
    const y0 = -L.base * 0.2, y1 = H - L.base * 0.6;
    const colonne = Math.max(3, Math.round((x1 - x0) / cella));
    const righe = Math.max(4, Math.round((y1 - y0) / cella));
    const cw = (x1 - x0) / colonne, ch = (y1 - y0) / righe;
    const nuove = [];
    for (let j = 0; j < righe; j++) {
      for (let i = 0; i < colonne; i++) {
        const hx = x0 + (i + 0.5 + (caso() - 0.5) * 0.8) * cw;
        const hy = y0 + (j + 0.5 + (caso() - 0.5) * 0.8) * ch;
        const z = mix(Z_LONTANO, Z_VICINO, Math.pow(caso(), 0.95));
        const pr = D / (D - z);
        const larg = L.base * (0.78 + caso() * 0.42);
        const mezzaW = larg * 0.5 * pr, mezzaH = (larg / 0.75) * 0.5 * pr;
        const rr = [caso(), caso(), caso(), caso(), caso(), caso()];
        const marg = isMobile ? 10 : 22;
        const tocca = testi.some((r) => hx > r.x0 - mezzaW - marg && hx < r.x1 + mezzaW + marg && hy > r.y0 - mezzaH - marg && hy < r.y1 + mezzaH + marg);
        if (tocca) continue;
        // dietro il pannello solo a cavallo del bordo (metà carta fuori), mai nascosta del tutto
        const p = pannello;
        if (hx > p.x0 + mezzaW * 0.1 && hx < p.x1 - mezzaW * 0.1 && hy > p.y0 + mezzaH * 0.1 && hy < p.y1 - mezzaH * 0.1) continue;
        nuove.push({ hx, hy, z, pr, larg, r: rr });
      }
    }
    for (let i = nuove.length - 1; i > 0; i--) {
      const k = Math.floor(caso() * (i + 1));
      [nuove[i], nuove[k]] = [nuove[k], nuove[i]];
    }
    const limite = Math.min(N_MAX, software ? Math.round(N_MAX * 0.7) : N_MAX);
    const scelte = nuove.slice(0, limite);
    scelte.forEach((s, i) => { s.foto = i % FOTO.length; });
    scelte.sort((a, b) => a.z - b.z); // dal fondo verso la camera
    const vecchie = carte.slice();
    carte.length = 0;
    scelte.forEach((s, i) => {
      carte.push({
        ...s,
        par: 1 + (s.pr - 1) * 1.8, // parallasse esagerata
        rx: (s.r[2] - 0.5) * 0.5,
        ry: (s.r[3] - 0.5) * 0.6,
        rz: (s.r[4] - 0.5) * 0.7,
        ritardo: s.r[5] * 0.9,
        durata: 1.2 + (1 - s.pr) * 1.8 + s.r[1] * 0.4,
        fase: s.r[0] * Math.PI * 2,
        inizio: vecchie[i] ? vecchie[i].inizio : -1,
        alfa: vecchie[i] ? vecchie[i].alfa : 0,
      });
    });
    n = carte.length;
    for (let i = 0; i < n; i++) {
      const f = carte[i].foto;
      celle[i * 2] = ((f % 3) * (CW + 2 * M) + M) / AW;
      celle[i * 2 + 1] = 1 - (Math.floor(f / 3) * (CH + 2 * M) + M + CH) / AH;
    }
    // dopo un ridimensionamento le carte già cadute raggiungono la nuova casa con la loro molla (niente salti)
  }

  // stato iniziale di una carta: sopra lo schermo e ruotata (oppure già a casa)
  function posa(i, aCasa) {
    const ca = carte[i];
    const o = i * K;
    const rs = sezioneTop;
    const sx = aCasa ? ca.hx : ca.hx + (ca.r[2] - 0.5) * 200;
    const sy = aCasa ? ca.hy + rs - canvasTop : -L.h * (0.2 + ca.r[3] * 0.5) - ca.larg;
    const k = (D - ca.z) / D;
    stato[o] = (sx - L.w / 2) * k;
    stato[o + 1] = -(sy - L.h / 2) * k;
    stato[o + 2] = ca.z;
    stato[o + 3] = ca.rx + (aCasa ? 0 : (ca.r[4] - 0.5) * 2.4);
    stato[o + 4] = ca.ry + (aCasa ? 0 : (ca.r[5] - 0.5) * 2.4);
    stato[o + 5] = ca.rz + (aCasa ? 0 : (ca.r[0] - 0.5) * 3.2);
    stato[o + 6] = ca.larg / 0.75;
    for (let q = 0; q < K; q++) vel[o + q] = 0;
  }

  /* ---------- molle (passo fisso 1/240 s) ---------- */
  const OM = (Math.PI * 2) / 0.62, ZETA = 0.42, PASSO = 1 / 240;
  let accumulo = 0;
  function molle(dt) {
    accumulo += Math.min(dt, 1 / 12);
    const kk = OM * OM, cc = 2 * ZETA * OM;
    while (accumulo >= PASSO) {
      accumulo -= PASSO;
      for (let j = 0, m = n * K; j < m; j++) {
        const acc = kk * (meta[j] - stato[j]) - cc * vel[j];
        vel[j] += acc * PASSO;
        stato[j] += vel[j] * PASSO;
      }
    }
  }

  /* ---------- puntatore: mouse e dito ---------- */
  const punt = { x: -9999, y: -9999, forza: 0, bersaglio: 0, ultimo: 0 };
  const segna = (x, y) => { punt.x = x; punt.y = y; punt.bersaglio = 1; punt.ultimo = performance.now(); };
  sezione.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') segna(e.clientX, e.clientY); }, { passive: true });
  sezione.addEventListener('pointerleave', () => { punt.bersaglio = 0; });
  sezione.addEventListener('touchstart', (e) => { const t = e.touches[0]; if (t) segna(t.clientX, t.clientY); }, { passive: true });
  sezione.addEventListener('touchmove', (e) => { const t = e.touches[0]; if (t) segna(t.clientX, t.clientY); }, { passive: true });
  const tocco = matchMedia('(pointer: coarse)').matches;

  /* ---------- la pioggia parte quando la sezione entra ---------- */
  let piovuto = false;
  let tempo = 0;
  ScrollTrigger.create({
    trigger: sezione, start: 'top 72%', once: true,
    onEnter: () => { piovuto = true; },
  });

  /* ---------- ciclo ---------- */
  const mat = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scala = new THREE.Vector3();
  const eul = new THREE.Euler();
  const R3 = [0, 0, 0];
  let sezioneTop = 0, canvasTop = 0;
  let pronto = false;

  glx.onResize((w, h) => {
    L.w = w; L.h = h; L.vh = innerHeight;
    camera.aspect = w / h;
    D = h / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    camera.position.set(0, 0, D);
    camera.near = 10;
    camera.far = D + 2000;
    camera.updateProjectionMatrix();
    L.base = isMobile ? clamp(w * 0.2, 62, 92) : clamp(w * 0.082, 92, 138);
    if (pronto) rimisura();
  });

  glx.onFrame((_t, dt) => {
    if (!pronto) return;
    tempo += dt;
    sezioneTop = sezione.getBoundingClientRect().top;
    canvasTop = canvas.getBoundingClientRect().top;
    if (!piovuto) { mesh.count = 0; renderer.render(scena, camera); return; }

    punt.forza += (punt.bersaglio - punt.forza) * Math.min(1, dt * 6);
    if (tocco && punt.bersaglio && performance.now() - punt.ultimo > 1400) punt.bersaglio = 0;
    const raggio = isMobile ? 130 : 230;
    const spinta = isMobile ? 90 : 190;
    const vh = L.vh;
    const deriva = reducedMotion ? 0 : 1;

    for (let i = 0; i < n; i++) {
      const ca = carte[i];
      const o = i * K;
      // la carta comincia a cadere quando la sua casa entra nello schermo
      if (ca.inizio < 0) {
        if (ca.hy + sezioneTop < vh * 1.05) {
          ca.inizio = tempo + (reducedMotion ? 0 : ca.ritardo);
          posa(i, reducedMotion);
        } else continue;
      }
      const tl = reducedMotion ? 1 : clamp((tempo - ca.inizio) / ca.durata);
      const f = 1 - Math.pow(1 - tl, 2.4);

      // posizione sullo schermo: casa + parallasse (esatta quando la casa è al centro dello schermo) + deriva
      const yCasa = ca.hy + sezioneTop;
      let sx = ca.hx + Math.sin(tempo * 0.37 + ca.fase) * 12 * ca.pr * deriva;
      let sy = yCasa + (ca.par - 1) * (yCasa - vh / 2) + Math.cos(tempo * 0.29 + ca.fase * 1.3) * 10 * ca.pr * deriva;
      let rx = ca.rx + Math.sin(tempo * 0.5 + ca.fase) * 0.05 * deriva;
      let ry = ca.ry + Math.cos(tempo * 0.43 + ca.fase) * 0.06 * deriva;
      let rz = ca.rz + Math.sin(tempo * 0.31 + ca.fase * 0.7) * 0.03 * deriva;
      if (f < 1) {
        const sy0 = -ca.larg * 1.6 - (ca.r[3] * 0.4) * vh;
        sx = mix(ca.hx + (ca.r[2] - 0.5) * 200, sx, f);
        sy = mix(sy0, sy, f);
        const e = 1 - f;
        rx += e * (ca.r[4] - 0.5) * 2.4;
        ry += e * (ca.r[5] - 0.5) * 2.4;
        rz += e * (ca.r[0] - 0.5) * 3.2 + Math.sin(tl * 7 + ca.fase) * 0.25 * e;
      }

      // spinta del puntatore: la carta si scosta e si inclina
      if (punt.forza > 0.001) {
        const dx = sx - punt.x, dy = sy - punt.y;
        const dist = Math.hypot(dx, dy) || 1;
        const r2 = raggio * (0.7 + ca.pr * 0.3);
        if (dist < r2) {
          const k = Math.pow(1 - dist / r2, 2) * spinta * punt.forza * ca.pr;
          sx += (dx / dist) * k;
          sy += (dy / dist) * k;
          ry += (dx / dist) * k * 0.004;
          rx += (dy / dist) * k * 0.004;
        }
      }

      // repulsione dai testi, per ultima: nemmeno il puntatore spinge una carta sopra le parole
      const mw = ca.larg * 0.5 * ca.pr + (isMobile ? 8 : 18);
      const mh = (ca.larg / 0.75) * 0.5 * ca.pr + (isMobile ? 8 : 18);
      for (let q = 0; q < testi.length; q++) {
        const r = testi[q];
        const cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2 + sezioneTop;
        const bx = (r.x1 - r.x0) / 2 + mw, by = (r.y1 - r.y0) / 2 + mh;
        const qx = Math.abs(sx - cx) - bx, qy = Math.abs(sy - cy) - by;
        if (qx < 0 && qy < 0) {
          // dentro: esce dal lato più vicino, con un passaggio morbido
          if (qx > qy) sx += Math.sign(sx - cx || 1) * -qx;
          else sy += Math.sign(sy - cy || 1) * -qy;
        }
      }

      const kz = (D - ca.z) / D;
      const syC = sy - canvasTop;
      meta[o] = (sx - L.w / 2) * kz;
      meta[o + 1] = -(syC - L.h / 2) * kz;
      meta[o + 2] = ca.z;
      R3[0] = rx; R3[1] = ry; R3[2] = rz;
      for (let q = 0; q < 3; q++) {
        const giro = Math.round((stato[o + 3 + q] - R3[q]) / (Math.PI * 2));
        if (giro) stato[o + 3 + q] -= giro * Math.PI * 2;
        meta[o + 3 + q] = R3[q];
      }
      meta[o + 6] = ca.larg / 0.75;
      ca.alfa = mix(ca.alfa, liscio(0, 0.12, tl), Math.min(1, dt * 8));
      if (reducedMotion) { for (let q = 0; q < K; q++) stato[o + q] = meta[o + q]; ca.alfa = 1; }
    }
    if (!reducedMotion) molle(dt);

    let s = 0;
    for (let i = 0; i < n; i++) {
      const ca = carte[i];
      if (ca.inizio < 0 || ca.alfa < 0.003) continue;
      const o = i * K;
      pos.set(stato[o], stato[o + 1], stato[o + 2]);
      eul.set(stato[o + 3], stato[o + 4], stato[o + 5], 'XYZ');
      quat.setFromEuler(eul);
      scala.setScalar(stato[o + 6]);
      mat.compose(pos, quat, scala);
      mat.toArray(mesh.instanceMatrix.array, s * 16);
      // separazione cromatica dalla velocità sullo schermo
      const larg = ca.larg * ca.pr;
      let ox = ((vel[o] * ca.pr) / 60) * 0.3 / larg;
      let oy = ((vel[o + 1] * ca.pr) / 60) * 0.3 / larg;
      const lun = Math.hypot(ox, oy), max = 0.024;
      if (lun > max) { ox *= max / lun; oy *= max / lun; }
      const cr = Math.cos(-stato[o + 5]), sr = Math.sin(-stato[o + 5]);
      aFx.array[s * 4] = ox * cr - oy * sr;
      aFx.array[s * 4 + 1] = ox * sr + oy * cr;
      aFx.array[s * 4 + 2] = ca.alfa;
      aFx.array[s * 4 + 3] = clamp((Z_VICINO - 40 - ca.z) / (Z_VICINO - 40 - Z_LONTANO));
      aCella.array[s * 2] = celle[i * 2];
      aCella.array[s * 2 + 1] = celle[i * 2 + 1];
      s++;
    }
    mesh.count = s;
    mesh.instanceMatrix.needsUpdate = true;
    aFx.needsUpdate = true;
    aCella.needsUpdate = true;
    renderer.render(scena, camera);
  });

  // atlas dalle immagini dei lavori (versione piccola: sono carte, non schermate)
  Promise.all(FOTO.map((l) => imgTexture(l.img, { small: true }))).then((texs) => {
    const cv = document.createElement('canvas');
    cv.width = AW;
    cv.height = AH;
    const g = cv.getContext('2d');
    g.fillStyle = '#1a1a1d';
    g.fillRect(0, 0, AW, AH);
    texs.forEach((t, i) => {
      if (!t || !t.image) return;
      const x = (i % 3) * (CW + 2 * M), y = Math.floor(i / 3) * (CH + 2 * M);
      g.drawImage(t.image, x, y, CW + 2 * M, CH + 2 * M);
      g.drawImage(t.image, x + M, y + M, CW, CH);
      t.dispose();
    });
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.NoColorSpace;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    materiale.uniforms.uAtlas.value = tex;
    firma = calcolaFirma();
    semina();
    renderer.compile(scena, camera);
    pronto = true;
  });

  // il layout delle altre sezioni può cambiare: si rimisura ai refresh (le case sono relative alla sezione)
  // si risemina solo se cambia la larghezza o la posizione dei testi: il pannello che cambia altezza tra un passo
  // e l'altro non deve rimescolare le carte
  let attesa;
  let firma = '';
  const calcolaFirma = () => {
    misura();
    return [L.w, ...testi.map((r) => `${Math.round(r.x0)},${Math.round(r.y0)},${Math.round(r.x1)},${Math.round(r.y1)}`)].join('|');
  };
  const rimisura = () => {
    clearTimeout(attesa);
    attesa = setTimeout(() => {
      if (!pronto) return;
      const f = calcolaFirma();
      if (f !== firma) { firma = f; semina(); }
    }, 150);
  };
  ScrollTrigger.addEventListener('refresh', rimisura);
  if (document.fonts) document.fonts.ready.then(rimisura);
}
