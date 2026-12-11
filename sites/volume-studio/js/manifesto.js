// 3. MANIFESTO — effetto 156 (mazzo di carte che attraversa la frase) riscritto in 3D, con il reveal parola per
// parola dello 006 e un'onda di carta che porta alla sezione Servizi.
//
// Profondità vera: il mazzo vive in un'unica scena three.js disegnata su due tele, una sotto e una sopra la frase
// (che resta testo HTML). La tela "dietro" scarta i frammenti con z > 0, quella "davanti" quelli con z < 0: il piano
// z = 0 è il piano della frase, quindi una carta inclinata che lo attraversa è per metà davanti e per metà dietro
// le righe. Dove la carta taglia il piano compare un filo vermiglio.
import { sectionGL, imgTexture, damp } from './util.js';

const VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vW;
  varying vec3 vN;
  void main() {
    vUv = uv;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz;
    vN = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const FRAG = /* glsl */ `
  uniform sampler2D uTex;
  uniform float uLato;     // -1: tela dietro (tiene z < 0) · +1: tela davanti (tiene z > 0)
  uniform float uGlint;
  uniform vec3 uNotte;
  uniform vec3 uRetro;
  uniform vec3 uAccento;
  varying vec2 vUv;
  varying vec3 vW;
  varying vec3 vN;
  float sdBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }
  void main() {
    if (vW.z * uLato < 0.0) discard;
    vec2 q = (vUv - 0.5) * vec2(0.75, 1.0);
    float d = sdBox(q, vec2(0.375, 0.5), 0.032);
    float aa = fwidth(d) * 1.2;
    float alfa = 1.0 - smoothstep(-aa, aa, d);
    if (alfa < 0.01) discard;
    vec3 n = normalize(vN);
    vec3 L = normalize(vec3(-0.35, 0.5, 1.0));
    vec3 col;
    if (gl_FrontFacing) {
      col = texture2D(uTex, vUv).rgb;
      col *= 0.7 + 0.34 * max(dot(n, L), 0.0);
      // riflesso che scorre sulla carta mentre il mazzo si muove
      float g = vUv.x * 0.8 + vUv.y * 0.6 - uGlint;
      col += vec3(1.0, 0.94, 0.86) * exp(-g * g * 36.0) * 0.14;
    } else {
      col = uRetro * (0.55 + 0.45 * max(dot(-n, L), 0.0));
    }
    // filo chiaro sul bordo
    col = mix(col, vec3(0.93, 0.91, 0.87), smoothstep(-0.007, 0.0, d) * 0.4);
    // il taglio sul piano della frase
    // (largo circa due pixel a schermo, anche quando la carta è quasi parallela al piano)
    float fz = max(fwidth(vW.z), 1e-4);
    float taglio = 1.0 - smoothstep(fz * 0.8, fz * 2.2, abs(vW.z));
    col = mix(col, uAccento, taglio * 0.95);
    // le carte lontane affondano nella notte
    float lontano = smoothstep(-2.5, -15.0, vW.z);
    col = mix(col, uNotte, lontano * 0.78);
    gl_FragColor = vec4(col, alfa);
    #include <colorspace_fragment>
  }
`;

export function init(ctx) {
  const { THREE, gsap, reducedMotion, webgl, LAVORI } = ctx;
  const section = document.querySelector('#manifesto');
  if (!section) return null;
  const sticky = section.querySelector('.manifesto__sticky');
  const copy = section.querySelector('.manifesto__copy');
  const frase = section.querySelector('.manifesto__frase');
  const testo = section.querySelector('.manifesto__testo');
  const onda = section.querySelector('.manifesto__onda');
  const mq = window.matchMedia('(max-width: 760px)');

  // ---------- onda: copia della frase in inchiostro (prima di dividere le parole) ----------
  const copia = copy.cloneNode(true);
  copia.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
  onda.appendChild(copia);

  // ---------- parole (effetto 006): ogni parola in uno span, la parentesi resta un blocco unico ----------
  const parole = [];
  const avvolgi = (node) => {
    [...node.childNodes].forEach((ch) => {
      if (ch.nodeType === 3) {
        const pezzi = ch.textContent.split(/(\s+)/);
        const frag = document.createDocumentFragment();
        pezzi.forEach((t) => {
          if (!t) return;
          if (/^\s+$/.test(t)) { frag.appendChild(document.createTextNode(t)); return; }
          const s = document.createElement('span');
          s.className = 'mw';
          s.textContent = t;
          parole.push(s);
          frag.appendChild(s);
        });
        ch.replaceWith(frag);
      } else if (ch.nodeType === 1) {
        if (ch.classList.contains('paren')) { ch.classList.add('mw'); parole.push(ch); } else avvolgi(ch);
      }
    });
  };
  avvolgi(frase);

  // ---------- regia del testo: parole accese con lo scroll, poi il testo secondario ----------
  // L'avanzamento si legge dal riquadro della sezione a ogni fotogramma (non dalle posizioni salvate di
  // ScrollTrigger): resta giusto anche se le sezioni sopra cambiano altezza dopo il caricamento.
  let tl = null;
  if (reducedMotion) {
    gsap.set(parole, { opacity: 1 });
  } else {
    tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
    const inizio = 0.04, fine = 0.5;
    tl.fromTo(parole, { opacity: 0.13 }, { opacity: 1, duration: 0.07, stagger: (fine - inizio) / Math.max(1, parole.length - 1) }, inizio);
    tl.fromTo(testo, { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 0.1, ease: 'power2.out' }, 0.56);
    tl.set({}, {}, 1);
    tl.progress(0);
  }

  // ---------- avanzamento della sezione (seguito con un po' d'inerzia: su touch lo scroll arriva a scatti) ----------
  // p: 0 quando la sezione arriva in cima, 1 quando sta per andarsene · w: parte prima (cima della sezione al 35%)
  const st = { p: 0, ps: 0, w: 0, ws: 0 };
  const leggi = () => {
    const r = section.getBoundingClientRect();
    const vh = window.innerHeight;
    const corsa = Math.max(1, r.height - vh);
    st.p = Math.min(1, Math.max(0, -r.top / corsa));
    st.w = Math.min(1, Math.max(0, (vh * 0.35 - r.top) / Math.max(1, r.height - vh * 0.65)));
  };

  // ---------- onda di carta (clip-path che sale ondeggiando) ----------
  const PUNTI = 40;
  let ondaPrima = -1;
  function disegnaOnda(t, tempo) {
    if (t <= 0) {
      if (ondaPrima !== 0) { onda.style.visibility = 'hidden'; ondaPrima = 0; }
      return;
    }
    onda.style.visibility = 'visible';
    const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const base = 112 - e * 126; // in % dell'altezza
    const amp = Math.sin(Math.PI * Math.min(1, e * 1.05)) * (mq.matches ? 6 : 9);
    let s = 'polygon(0% 100%, 100% 100%';
    for (let k = PUNTI; k >= 0; k--) {
      const x = k / PUNTI;
      const y = base + amp * (0.62 * Math.sin(x * 7.2 + tempo * 1.1 + e * 5) + 0.38 * Math.sin(x * 13.5 - tempo * 0.8));
      s += `, ${(x * 100).toFixed(2)}% ${y.toFixed(2)}%`;
    }
    onda.style.clipPath = s + ')';
    ondaPrima = t;
  }

  let visibile = false;
  new IntersectionObserver(([en]) => { visibile = en.isIntersecting; }, { rootMargin: '10% 0px' }).observe(section);
  let tPrec = performance.now();
  gsap.ticker.add(() => {
    const ora = performance.now();
    const dt = Math.min(0.05, (ora - tPrec) / 1000);
    tPrec = ora;
    if (!visibile) return;
    leggi();
    st.ps = damp(st.ps, st.p, 9, dt);
    if (tl) {
      const prima = st.ws;
      st.ws = damp(st.ws, st.w, 7, dt);
      if (Math.abs(st.ws - prima) > 1e-5) tl.progress(st.ws);
    }
    const t = Math.min(1, Math.max(0, (st.ps - 0.8) / 0.2));
    if (t > 0 || ondaPrima !== 0) disegnaOnda(t, ora / 1000);
  });

  if (!webgl) return null;

  // ================================================================================================
  // il mazzo in 3D
  // ================================================================================================
  const dietro = sectionGL({ canvas: section.querySelector('.manifesto__gl--dietro'), section });
  const davanti = sectionGL({ canvas: section.querySelector('.manifesto__gl--davanti'), section });

  const scena = new THREE.Scene();
  const FOV = 35;
  const MEZZA_H = 5; // metà dell'altezza visibile sul piano z = 0
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  const D = MEZZA_H / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  camera.position.set(0, 0, D);

  const lato = { value: -1 };
  const glint = { value: 0 };
  const notte = new THREE.Color('#0B0B0D');
  const retro = new THREE.Color('#1d1c20');
  const accento = new THREE.Color('#FF4D2E');
  const geo = new THREE.PlaneGeometry(0.75, 1, 1, 1);
  const mazzo = new THREE.Group();
  scena.add(mazzo);

  const NC = mq.matches ? 5 : 7;
  const carte = [];
  for (let i = 0; i < NC; i++) {
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      side: THREE.DoubleSide,
      transparent: true,
      uniforms: {
        uTex: { value: null }, uLato: lato, uGlint: glint,
        uNotte: { value: notte }, uRetro: { value: retro }, uAccento: { value: accento },
      },
    });
    const m = new THREE.Mesh(geo, mat);
    m.visible = false;
    m.renderOrder = i;
    mazzo.add(m);
    carte.push(m);
  }
  const immagini = LAVORI.slice(0, 9).filter((_, k) => k !== 5 && k !== 7).slice(0, NC);
  Promise.all(immagini.map((l) => imgTexture(l.img, { small: true }))).then((tex) => {
    tex.forEach((t, i) => { if (t) { carte[i].material.uniforms.uTex.value = t; carte[i].visible = true; } });
  });

  // percorso del mazzo: da lontano al centro (la carta con cui finisce il video), poi avanti e indietro
  // attraverso il piano della frase, infine esce verso chi guarda
  const curva = new THREE.CatmullRomCurve3([], false, 'centripetal');
  const vis = { A: 8, h: 3.8, mobile: false };
  function costruisciCurva() {
    const A = vis.A;
    const m = vis.mobile;
    const P = m
      ? [[0, -0.4, -16], [-0.3 * A, 1.4, -1.6], [0.2 * A, -0.4, 1.1], [-0.12 * A, -1.6, -1.2], [0.22 * A, 0.5, 1.0], [0.05 * A, -1.0, 3.6], [-0.4 * A, 5.5, 9]]
      : [[0, -0.5, -16], [-0.42 * A, 0.6, -1.6], [-0.14 * A, -0.45, 1.1], [0.16 * A, 0.4, -1.3], [0.42 * A, -0.3, 0.9], [0.32 * A, 0.4, 3.4], [-0.45 * A, 4.6, 9.5]];
    curva.points = P.map(([x, y, z]) => new THREE.Vector3(x, y, z));
    curva.updateArcLengths();
  }
  dietro.onResize((w, h) => {
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    vis.mobile = mq.matches;
    vis.A = MEZZA_H * camera.aspect;
    vis.h = vis.mobile ? Math.min(3, vis.A * 0.92) : 3.8;
    costruisciCurva();
  });

  // puntatore: il mazzo si sposta appena verso il mouse (solo desktop)
  const punta = { x: 0, y: 0, sx: 0, sy: 0 };
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    punta.x = (e.clientX / window.innerWidth) * 2 - 1;
    punta.y = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  const _p = new THREE.Vector3();
  const liscio = (x) => x * x * (3 - 2 * x);
  dietro.onFrame((t, dt) => {
    punta.sx = damp(punta.sx, punta.x, 3, dt);
    punta.sy = damp(punta.sy, punta.y, 3, dt);
    // il mazzo fa il suo giro nell'86% della sezione; dall'80% sale l'onda e lo copre mentre esce
    const q = reducedMotion ? 0.42 : Math.min(1, Math.max(0, st.ps / 0.86));
    const qe = q * 0.7 + liscio(q) * 0.3;
    curva.getPointAt(Math.min(1, qe), _p);
    const tempo = reducedMotion ? 0 : t;
    mazzo.position.set(_p.x + punta.sx * 0.35, _p.y - punta.sy * 0.25 + Math.sin(tempo * 0.9) * 0.06, _p.z);
    mazzo.rotation.set(
      Math.sin(q * Math.PI * 1.4) * 0.2 - 0.06 + punta.sy * 0.05,
      Math.sin(q * Math.PI * 2.2) * 0.62 + punta.sx * 0.08,
      -0.42 + q * 0.82 + Math.sin(q * Math.PI * 3) * 0.12,
    );
    // ventaglio: chiuso all'ingresso, si apre attraversando la frase, respira e si richiude prima di uscire
    let apri = Math.pow(Math.sin(Math.PI * Math.min(1, q * 1.08)), 1.2) * (0.86 + 0.14 * Math.cos(q * Math.PI * 6));
    if (reducedMotion) {
      // movimento ridotto: il mazzo resta fermo, aperto, dietro la frase sul lato destro
      mazzo.position.set(vis.A * (vis.mobile ? 0.25 : 0.5), vis.mobile ? -2.2 : -0.4, -3);
      mazzo.rotation.set(0, -0.2, 0.12);
      apri = 0.8;
    }
    const h = vis.h;
    const L = h * 0.92;
    const passo = (vis.mobile ? 0.2 : 0.17) * apri;
    for (let i = 0; i < NC; i++) {
      const c = i - (NC - 1) / 2;
      const phi = -c * passo;
      const m = carte[i];
      m.position.set(-L * Math.sin(phi), L * (Math.cos(phi) - 1), c * 0.05 + c * (vis.mobile ? 0.5 : 0.72) * apri);
      m.rotation.set(0, c * 0.05 * apri, phi);
      const s = h * (1 + apri * 0.02 * Math.abs(c));
      m.scale.set(s, s, 1);
    }
    glint.value = -0.5 + ((q * 2.2 + tempo * 0.03) % 1) * 2.4;
    // fuori campo dopo l'uscita: niente disegno
    mazzo.visible = q < 0.995;

    lato.value = -1;
    dietro.renderer.render(scena, camera);
    lato.value = 1;
    davanti.renderer.render(scena, camera);
  });

  return null;
}
