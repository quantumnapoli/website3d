// 2. VIAGGIO — si attraversa la foto: il video di 2Buttons (fornito dal committente) guidato dallo scroll.
// - la sezione si sovrappone all'ultima schermata della hero (margin-top: -100svh) e diventa visibile solo quando la sua
//   cima tocca il bordo alto: in quel momento la hero mostra la foto-soglia a tutto schermo e il video parte dal suo
//   stesso fotogramma, quindi il passaggio non si vede;
// - scrub di viaggio-1 e viaggio-2 in sequenza, un solo video decodificato alla volta, al massimo un seek per frame e
//   mai mentre il video sta già cercando (come scrubVideo del motore, ma per due video);
// - gli ultimi 5 secondi diventano "veri": quando lo scrub arriva in fondo parte viaggio-finale a velocità reale e con
//   l'audio (se il browser lo blocca parte muto e il pulsante Audio chiede un tocco);
// - sopra: polvere dorata che reagisce alla velocità di scroll e tre didascalie piccole in basso;
// - "Guarda il video" apre il video intero in un <dialog> con i comandi del browser;
// - uscita: l'ultimo fotogramma si rimpicciolisce in una carta (clip-path inset arrotondato + scala).
import { sectionGL, sectionProgress, damp } from './util.js';

// File presenti in media/ (verificati con ls quando la sezione è stata scritta): nessuna richiesta HEAD a runtime.
// Se un file manca, metti false qui.
const VIDEO = [
  { base: 'media/viaggio-1', mobile: true },
  { base: 'media/viaggio-2', mobile: true },
];
const FPS = 24;
// punto dello scroll della sezione (0..1) in cui lo scrub finisce e parte il finale reale
const SOGLIA = 0.7;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const liscio = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

export function init(ctx) {
  const { THREE, gsap, ScrollTrigger, isMobile, reducedMotion, webgl } = ctx;
  const sezione = document.getElementById('viaggio');
  if (!sezione) return null;
  const q = (s) => sezione.querySelector(s);
  const sticky = q('.viaggio__sticky');
  const media = q('.viaggio__media');
  const vids = [...sezione.querySelectorAll('.viaggio__video')];
  const velo = q('.viaggio__velo');
  const bordo = q('.viaggio__bordo');
  const polvereCanvas = q('.viaggio__dust');
  const frasi = [...sezione.querySelectorAll('.viaggio__frase')];
  const finale = q('.viaggio__video--finale');
  const btnAudio = q('.viaggio__audio');

  filmato(q('.viaggio__film'), ctx.lenis);

  /* ---------- movimento ridotto: poster fermi e frasi in colonna ---------- */
  if (reducedMotion) {
    sezione.classList.add('viaggio--statico');
    sticky.classList.add('is-on');
    return null;
  }

  const parti = frasi.map(spezza);
  const prog = sectionProgress(sezione);

  /* ---------- visibile solo da quando la cima della sezione tocca il bordo alto ---------- */
  const dentro = (self) => { const y = self.scroll(); return y >= self.start && y <= self.end; };
  const accendi = (self) => sticky.classList.toggle('is-on', dentro(self));
  ScrollTrigger.create({
    trigger: sezione, start: 'top top', end: 'bottom top',
    onToggle: accendi, onRefresh: accendi,
  });
  // vicino alla vista: solo allora i video ricevono seek
  let vicino = false;
  const avvicina = (self) => { vicino = dentro(self); };
  ScrollTrigger.create({
    trigger: sezione, start: 'top bottom', end: 'bottom top',
    onToggle: avvicina, onRefresh: avvicina,
  });

  /* ---------- video ---------- */
  const durate = [6.7, 6.7];
  const pronti = [false, false];
  function carica(i) {
    const v = vids[i];
    if (!v || v.dataset.caricato) return;
    v.dataset.caricato = '1';
    v.muted = true;
    v.preload = 'auto';
    v.addEventListener('loadedmetadata', () => {
      if (isFinite(v.duration) && v.duration > 0) durate[i] = v.duration;
      pronti[i] = true;
      // iOS mostra i fotogrammi cercati solo dopo un play(): lo avviamo e fermiamo subito (video muto)
      const ferma = () => { v.pause(); v.currentTime = 0; };
      const pr = v.play();
      if (pr && pr.then) pr.then(ferma).catch(() => {});
      else ferma();
    }, { once: true });
    v.addEventListener('error', () => { pronti[i] = false; }, { once: true });
    v.src = `${VIDEO[i].base}${isMobile && VIDEO[i].mobile ? '-m' : ''}.mp4`;
    v.load();
  }
  // il primo video arriva quando il loader si è alzato (non rallenta il caricamento della hero)
  document.addEventListener('volume:ready', () => setTimeout(() => carica(0), 250), { once: true });
  setTimeout(() => carica(0), 7000);

  let attivo = 0;
  let vp = 0;
  const mostra = (i) => {
    vids.forEach((v, k) => v.classList.toggle('is-on', k === i));
    attivo = i;
  };
  const cerca = (v, t) => {
    if (v.readyState < 1 || v.seeking) return;
    if (Math.abs(v.currentTime - t) > 0.5 / FPS) v.currentTime = t;
  };
  gsap.ticker.add(() => {
    if (!vicino) return;
    const dt = gsap.ticker.deltaRatio() / 60;
    if (prog.p > SOGLIA * 0.8) caricaFinale();
    // isteresi: si entra nel finale alla soglia, se ne esce solo tornando un po' indietro
    if (!inFinale && prog.p >= SOGLIA) entraFinale();
    else if (inFinale && prog.p < SOGLIA - 0.015) esciFinale();
    const meta = clamp(prog.p / SOGLIA);
    // inerzia breve; un salto grande (link di navigazione) va diretto
    vp = Math.abs(meta - vp) > 0.2 ? meta : damp(vp, meta, 9, dt);
    if (vp > 0.25) carica(1); // precarica il secondo quando ci si avvicina al confine
    if (!pronti[0] && !pronti[1]) return;
    const split = durate[0] / (durate[0] + durate[1]);
    const vuole = vp < split || !pronti[1] ? 0 : 1;
    const t = vuole === 0
      ? clamp(vp / split) * durate[0]
      : clamp((vp - split) / (1 - split)) * durate[1];
    const tc = Math.min(t, durate[vuole] - 1 / FPS);
    const nuovo = vids[vuole];
    if (vuole === attivo) { cerca(nuovo, tc); return; }
    // scambio sul confine: il vecchio resta fermo sull'ultimo (o primo) fotogramma finché il nuovo non è pronto
    cerca(nuovo, tc);
    const vecchio = vids[attivo];
    cerca(vecchio, attivo === 0 ? durate[0] - 1 / FPS : 0);
    if (nuovo.readyState >= 2 && !nuovo.seeking && Math.abs(nuovo.currentTime - tc) < 0.12) mostra(vuole);
  });

  /* ---------- finale reale con l'audio ---------- */
  let audioVoluto = true;
  let inFinale = false;
  const etichetta = q('.viaggio__audio-testo');
  const aggiornaAudio = (bloccato = false) => {
    btnAudio.setAttribute('aria-pressed', String(audioVoluto));
    btnAudio.classList.toggle('is-bloccato', bloccato);
    btnAudio.classList.toggle('is-suona', inFinale && !finale.paused && !finale.muted);
    etichetta.textContent = bloccato ? "Attiva l'audio" : audioVoluto ? 'Audio attivo' : 'Audio spento';
  };
  function caricaFinale() {
    if (finale.dataset.caricato) return;
    finale.dataset.caricato = '1';
    finale.preload = 'auto';
    finale.src = `media/viaggio-finale${isMobile ? '-m' : ''}.mp4`;
    finale.load();
  }
  function avvia() {
    finale.muted = !audioVoluto;
    const pr = finale.play();
    if (!pr || !pr.then) { aggiornaAudio(); return; }
    pr.then(() => aggiornaAudio()).catch(() => {
      if (!inFinale) return;
      // niente gesto dell'utente: il browser vieta l'audio. Si parte muti e si chiede un tocco.
      finale.muted = true;
      finale.play().then(() => aggiornaAudio(audioVoluto)).catch(() => {});
    });
  }
  function entraFinale() {
    inFinale = true;
    caricaFinale();
    try { finale.currentTime = 0; } catch (e) { /* metadati non ancora arrivati */ }
    finale.classList.add('is-on');
    avvia();
  }
  function esciFinale() {
    inFinale = false;
    finale.pause();
    finale.classList.remove('is-on');
    aggiornaAudio();
  }
  btnAudio.addEventListener('click', () => {
    const bloccato = btnAudio.classList.contains('is-bloccato');
    audioVoluto = bloccato ? true : !audioVoluto;
    finale.muted = !audioVoluto;
    if (inFinale && finale.paused && !finale.ended) avvia();
    aggiornaAudio();
  });
  finale.addEventListener('ended', () => aggiornaAudio());
  // fuori dalla sezione il finale si ferma (e non riparte da solo finché non si torna alla soglia)
  ScrollTrigger.create({
    trigger: sezione, start: 'top bottom', end: 'bottom top',
    onLeave: () => { if (inFinale) esciFinale(); },
    onLeaveBack: () => { if (inFinale) esciFinale(); },
  });

  /* ---------- la carta finale: misure ---------- */
  const carta = () => {
    const W = sticky.clientWidth, H = sticky.clientHeight;
    const ch = isMobile || W < H ? Math.min(H * 0.5, (W * 0.64) / 0.75) : Math.min(H * 0.58, (W * 0.3) / 0.75);
    const cw = ch * 0.75;
    sticky.style.setProperty('--carta-w', `${cw.toFixed(1)}px`);
    sticky.style.setProperty('--carta-h', `${ch.toFixed(1)}px`);
    return { x: (W - cw) / 2, y: (H - ch) / 2 };
  };
  // il clip-path si scrive a mano (il browser normalizza "inset(0px 0px 0px 0px)" e l'interpolazione di GSAP salterebbe)
  let misure = carta();
  const uscita = { e: 0 };
  const applicaUscita = () => {
    const e = uscita.e;
    if (e <= 0.0001) { media.style.clipPath = ''; return; }
    const y = (misure.y * e).toFixed(1), x = (misure.x * e).toFixed(1);
    media.style.clipPath = `inset(${y}px ${x}px ${y}px ${x}px round ${(22 * e).toFixed(1)}px)`;
  };

  /* ---------- regia: una timeline 0..100 guidata dallo scroll della sezione ---------- */
  gsap.set(frasi, { autoAlpha: 0 });
  const W = () => sticky.clientWidth;
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: sezione, start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true },
  });
  tl.to({}, { duration: 100 }, 0);

  // velo in basso sotto le didascalie; sparisce prima del finale reale
  tl.fromTo(velo, { opacity: 0 }, { opacity: 1, duration: 5 }, 2)
    .to(velo, { opacity: 0, duration: 4 }, 64);

  // tre didascalie piccole in basso: le lettere salgono dal loro taglio, poi la frase esce verso l'alto
  const tempi = [[4, 20], [25, 41], [46, 62]];
  frasi.forEach((f, i) => {
    const [da, a] = tempi[i] || tempi[tempi.length - 1];
    tl.set(f, { autoAlpha: 1 }, da)
      .fromTo(parti[i].chars, { yPercent: 115 }, { yPercent: 0, duration: 4, stagger: 0.18, ease: 'power3.out' }, da)
      .to(f, { yPercent: -60, opacity: 0, duration: 3, ease: 'power2.in' }, a)
      .set(f, { autoAlpha: 0 }, a + 3.1);
  });

  // uscita: il fotogramma si stringe in una carta e rivela la notte; dietro, un alone dorato
  tl.fromTo(uscita, { e: 0 }, { e: 1, duration: 13, ease: 'power3.inOut', onUpdate: applicaUscita }, 86)
    .fromTo(media, { scale: 1, rotation: 0 }, { scale: 0.96, rotation: -2.5, duration: 13, ease: 'power3.inOut' }, 86)
    .fromTo(bordo, { opacity: 0, rotation: 0 }, { opacity: 1, rotation: -2.5, duration: 12, ease: 'power2.inOut' }, 88);
  window.addEventListener('resize', () => { misure = carta(); applicaUscita(); });

  /* ---------- polvere dorata ---------- */
  if (webgl && polvereCanvas) creaPolvere();

  return null;

  function creaPolvere() {
    const gl = sectionGL({ canvas: polvereCanvas, section: sezione });
    const renderer = gl.renderer;
    const scena = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 60);
    const N = isMobile ? 240 : 720;
    const semi = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) {
      semi[i * 4] = Math.random() * 2 - 1;
      semi[i * 4 + 1] = Math.random() * 2 - 1;
      semi[i * 4 + 2] = Math.random();
      semi[i * 4 + 3] = Math.random();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    geo.setAttribute('aSeme', new THREE.BufferAttribute(semi, 4));
    const U = {
      uT: { value: 0 }, uViaggio: { value: 0 }, uVel: { value: 0 }, uA: { value: 0 },
      uPx: { value: 1 }, uAsp: { value: 1 }, uOro: { value: new THREE.Color('#E9B872') },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: U,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute vec4 aSeme;
        uniform float uT;
        uniform float uViaggio;
        uniform float uVel;
        uniform float uPx;
        uniform float uAsp;
        varying float vA;
        void main() {
          // ogni granello scorre verso la camera: lo scroll è il volo
          float z = fract(aSeme.z + uViaggio + uT * 0.012);
          float prof = mix(-16.0, -0.7, z);
          float allarga = -prof * 0.52;
          vec3 p = vec3(aSeme.x * allarga * uAsp * 1.15, aSeme.y * allarga * 1.15, prof);
          p.x += sin(uT * 0.35 + aSeme.w * 31.0) * 0.18;
          p.y += cos(uT * 0.28 + aSeme.w * 17.0) * 0.14 - uT * 0.0;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = uPx * (0.45 + aSeme.w * 1.25) * (1.0 + uVel * 1.4) / -mv.z;
          vA = smoothstep(0.0, 0.3, z) * (1.0 - smoothstep(0.88, 1.0, z)) * (0.45 + 0.55 * aSeme.w);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uOro;
        uniform float uA;
        uniform float uVel;
        varying float vA;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.0, d);
          gl_FragColor = vec4(uOro * (1.0 + uVel * 0.6), a * a * vA * uA);
          #include <colorspace_fragment>
        }`,
    });
    const punti = new THREE.Points(geo, mat);
    punti.frustumCulled = false;
    scena.add(punti);

    gl.onResize((w, h) => {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      U.uAsp.value = w / h;
      U.uPx.value = h * renderer.getPixelRatio() * 0.022;
    });
    let vel = 0, viaggio = 0, vuoto = false;
    gl.onFrame((t, dt) => {
      const p = prog.p;
      const a = liscio(0.012, 0.07, p) * (1 - liscio(SOGLIA - 0.06, SOGLIA, p));
      vel = damp(vel, Math.min(1, Math.abs(prog.v) / 2400), 5, dt);
      viaggio = p * 2.4;
      U.uT.value = t;
      U.uViaggio.value = viaggio;
      U.uVel.value = vel;
      U.uA.value = a * (0.75 + vel * 0.5);
      if (a < 0.002) {
        if (!vuoto) { renderer.clear(); vuoto = true; }
        return;
      }
      vuoto = false;
      renderer.render(scena, camera);
    });
  }
}

/** "Guarda il video": il video intero in un <dialog>, caricato solo alla prima apertura. */
function filmato(btn, lenis) {
  const dlg = document.querySelector('.filmato');
  if (!btn || !dlg || typeof dlg.showModal !== 'function') { if (btn) btn.hidden = true; return; }
  const v = dlg.querySelector('.filmato__video');
  const chiudi = () => dlg.close();
  btn.addEventListener('click', () => {
    if (!v.src) v.src = 'media/2buttons-film.mp4';
    // il finale dello scroll tace mentre si guarda il video intero
    document.querySelectorAll('.viaggio__video--finale').forEach((f) => f.pause());
    dlg.showModal();
    if (lenis) lenis.stop();
    const pr = v.play();
    if (pr && pr.catch) pr.catch(() => {});
  });
  dlg.querySelector('.filmato__chiudi').addEventListener('click', chiudi);
  dlg.addEventListener('click', (e) => { if (e.target === dlg) chiudi(); });
  dlg.addEventListener('close', () => { v.pause(); if (lenis) lenis.start(); btn.focus({ preventScroll: true }); });
}

/** Divide una frase in parole e lettere (testo leggibile per i lettori di schermo in una copia nascosta). */
function spezza(p) {
  const testo = p.textContent.replace(/\s+/g, ' ').trim();
  const nodi = [...p.childNodes];
  p.textContent = '';
  const sr = document.createElement('span');
  sr.className = 'sr-only';
  sr.textContent = testo;
  const vis = document.createElement('span');
  vis.className = 'vf';
  vis.setAttribute('aria-hidden', 'true');
  const chars = [];
  const words = [];
  let em = null;
  const parola = (str, corsivo) => {
    const w = document.createElement('span');
    w.className = 'vf-w';
    const dentro = corsivo ? document.createElement('em') : w;
    if (corsivo) { w.appendChild(dentro); em = w; }
    [...str].forEach((ch) => {
      const c = document.createElement('span');
      c.className = 'vf-c';
      c.textContent = ch;
      dentro.appendChild(c);
      chars.push(c);
    });
    vis.appendChild(w);
    words.push(w);
  };
  nodi.forEach((n) => {
    if (n.nodeType === 3) {
      n.textContent.split(/(\s+)/).forEach((tok) => {
        if (!tok) return;
        if (/^\s+$/.test(tok)) vis.appendChild(document.createTextNode(' '));
        else parola(tok, false);
      });
    } else if (n.nodeType === 1) {
      parola(n.textContent, true);
    }
  });
  p.append(sr, vis);
  return { chars, words, em };
}
