// 4. SERVIZI — effetto 152 (elenco che cambia la disposizione delle carte) riscritto per 2Buttons.
// A sinistra i sette servizi: quello attivo è grande e nero, gli altri ridotti. A destra un'unica scena three.js con
// le stesse carte dei lavori (una InstancedMesh con l'atlas delle nove foto) che a ogni servizio prende una
// disposizione coerente: storyboard, cilindro, pellicola, onda, isometria, tunnel, primo piano.
// Ogni disposizione è una funzione che restituisce la posa di ogni carta; lo scroll sceglie la coppia di pose da
// mescolare e ogni carta insegue la posa con una molla poco smorzata (passo fisso), così arriva con un piccolo rimbalzo.
import { sectionGL, damp } from './util.js';

const NV = 7;
const SOSTA = 0.55; // ogni servizio resta fermo per il 55% del suo tratto, nel resto si passa al successivo
const NOMI = ['Storyboard', 'Cilindro', 'Pellicola', 'Onda', 'Isometria', 'Tunnel', 'Primo piano'];

function posizioneVoce(pr) {
  const p = Math.min(Math.max(pr, 0) * NV, NV - 1e-4);
  const i = Math.floor(p);
  const f = p - i;
  let m = 0;
  if (i < NV - 1 && f > SOSTA) {
    const x = (f - SOSTA) / (1 - SOSTA);
    m = x * x * (3 - 2 * x);
  }
  return { i, f, m };
}

export function init(ctx) {
  const { THREE, gsap, lenis, reducedMotion, webgl, LAVORI } = ctx;
  const section = document.querySelector('#servizi');
  if (!section) return null;
  const lista = section.querySelector('.servizi__lista');
  const voci = [...section.querySelectorAll('.servizio')];
  const titoli = voci.map((li) => li.querySelector('h3'));
  const paragrafi = voci.map((li) => li.querySelector('p'));
  const bottoni = voci.map((li) => li.querySelector('.servizio__vai'));
  const contaN = section.querySelector('.servizi__conta-n');
  const barra = section.querySelector('.servizi__barra i');
  const nomeDisp = section.querySelector('[data-disposizione]');
  const mq = window.matchMedia('(max-width: 760px)');
  const S = 0.5;
  const navPassi = document.createElement('ol');
  navPassi.className = 'servizi__passi';
  navPassi.setAttribute('aria-label', 'Vai a un servizio');
  const passi = titoli.map((h, k) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = String(k + 1).padStart(2, '0');
    b.setAttribute('aria-label', `Servizio ${k + 1}: ${h.textContent.trim()}`);
    li.appendChild(b);
    navPassi.appendChild(li);
    return b;
  });
  section.querySelector('.servizi__sticky').appendChild(navPassi); // misura dei titoli non attivi

  // ---------- elenco ----------
  let desk = !mq.matches;
  let titoloH = 40;
  const pH = new Array(NV).fill(80);
  let attiva = -1;

  function disponi(a, subito) {
    const d = subito || reducedMotion ? 0 : 0.85;
    voci.forEach((li, k) => li.classList.toggle('is-attivo', k === a));
    if (desk) {
      let y = 0;
      voci.forEach((li, k) => {
        const on = k === a;
        li.style.pointerEvents = '';
        gsap.to(li, { y, opacity: 1, duration: d, ease: 'expo.out', overwrite: 'auto' });
        gsap.to(titoli[k], { scale: on ? 1 : S, duration: d, ease: 'expo.out', overwrite: 'auto' });
        gsap.to(paragrafi[k], {
          opacity: on ? 1 : 0, y: on ? 0 : 12,
          duration: on ? d * 0.8 : d * 0.3, delay: on && d ? 0.12 : 0, ease: 'power2.out', overwrite: 'auto',
        });
        y += on ? titoloH + pH[k] + 34 : titoloH * S + 18;
      });
    } else {
      voci.forEach((li, k) => {
        const on = k === a;
        li.style.pointerEvents = on ? '' : 'none';
        gsap.set(titoli[k], { scale: 1 });
        gsap.set(paragrafi[k], { opacity: 1, y: 0 });
        gsap.to(li, { y: on ? 0 : (k < a ? -22 : 22), opacity: on ? 1 : 0, duration: d * 0.7, ease: 'power3.out', overwrite: 'auto' });
      });
    }
  }

  function misuraLista() {
    desk = !mq.matches;
    lista.style.removeProperty('--fs');
    if (desk) {
      gsap.set(titoli, { scale: 1 });
      // il titolo più lungo deve stare nella colonna a misura piena
      const colW = titoli[0].clientWidth;
      let maxW = 0;
      titoli.forEach((h) => { maxW = Math.max(maxW, h.scrollWidth); });
      if (maxW > colW + 1) {
        const fs = parseFloat(getComputedStyle(titoli[0]).fontSize);
        lista.style.setProperty('--fs', `${Math.floor((fs * colW) / maxW)}px`);
      }
      titoloH = titoli[0].offsetHeight;
      paragrafi.forEach((p, k) => { pH[k] = p.offsetHeight + 16; });
    }
    disponi(Math.max(0, attiva), true);
  }

  function attiva_(a) {
    if (a === attiva) return;
    attiva = a;
    disponi(a, false);
    contaN.textContent = String(a + 1).padStart(2, '0');
    passi.forEach((b, k) => { if (k === a) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    if (nomeDisp) {
      gsap.fromTo(nomeDisp, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: reducedMotion ? 0 : 0.5, ease: 'power2.out', overwrite: true });
      nomeDisp.textContent = NOMI[a];
    }
  }

  // avanzamento letto dal riquadro della sezione a ogni fotogramma: resta giusto anche se le sezioni sopra
  // cambiano altezza dopo il caricamento (le posizioni salvate di ScrollTrigger invecchierebbero)
  const st = { p: 0 };
  const corsa = () => {
    const r = section.getBoundingClientRect();
    return { top: r.top + window.scrollY, len: Math.max(1, r.height - window.innerHeight), r };
  };
  let visibile = true;
  new IntersectionObserver(([en]) => { visibile = en.isIntersecting; }, { rootMargin: '20% 0px' }).observe(section);
  let pBarra = -1;
  gsap.ticker.add(() => {
    if (!visibile) return;
    const { len, r } = corsa();
    st.p = Math.min(1, Math.max(0, -r.top / len));
    const { i, m } = posizioneVoce(st.p);
    attiva_(m > 0.5 ? i + 1 : i);
    if (Math.abs(st.p - pBarra) > 1e-4) { barra.style.transform = `scaleX(${st.p.toFixed(4)})`; pBarra = st.p; }
  });
  attiva_(0);
  misuraLista();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(misuraLista);
  let rsT = 0;
  window.addEventListener('resize', () => { clearTimeout(rsT); rsT = setTimeout(misuraLista, 150); });

  // clic su un servizio: lo scroll va dentro la sua sosta
  const vai = (i) => {
    const { top, len } = corsa();
    const y = top + ((i + 0.22) / NV) * len;
    if (lenis) lenis.scrollTo(y, { duration: 1.4, easing: (x) => 1 - Math.pow(1 - x, 3) });
    else window.scrollTo({ top: y, behavior: reducedMotion ? 'auto' : 'smooth' });
  };
  bottoni.forEach((b, i) => b.addEventListener('click', () => vai(i)));
  // sul telefono l'elenco mostra solo il servizio attivo: sette numeri in basso per saltare agli altri
  passi.forEach((b, i) => b.addEventListener('click', () => vai(i)));

  if (!webgl) return null;
  avviaScena({ THREE, gsap, reducedMotion, LAVORI, section, st, mq }).catch((err) => {
    console.warn('[volume] servizi: scena non avviata', err);
    document.documentElement.classList.add('no-webgl');
  });
  return null;
}

function caricaImg(src) {
  return new Promise((ok, ko) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => ok(img);
    img.onerror = ko;
    img.src = src;
  });
}

async function avviaScena({ THREE, reducedMotion, LAVORI, section, st, mq }) {
  const canvas = section.querySelector('.servizi__gl');
  const gl = sectionGL({ canvas, section, margin: '35% 0px' });
  const mobile = mq.matches;

  // ---------- atlas 3×3 delle nove foto dei lavori, con un bordo di sicurezza per i mipmap ----------
  const IW = mobile ? 480 : 600, IH = mobile ? 640 : 800, PAD = 8;
  const CW = IW + PAD * 2, CH = IH + PAD * 2;
  const atlas = document.createElement('canvas');
  atlas.width = CW * 3;
  atlas.height = CH * 3;
  const c2 = atlas.getContext('2d');
  const foto = LAVORI.slice(0, 9);
  const immagini = await Promise.all(foto.map((l) => caricaImg(`${l.img}${mobile ? '-s' : ''}.webp`)));
  immagini.forEach((img, k) => {
    const x = (k % 3) * CW, y = Math.floor(k / 3) * CH;
    c2.drawImage(img, x, y, CW, CH); // allungata sotto: il bordo prende i colori del margine
    c2.drawImage(img, x + PAD, y + PAD, IW, IH);
  });
  const tex = new THREE.CanvasTexture(atlas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, gl.renderer.capabilities.getMaxAnisotropy());
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;

  // ---------- scena ----------
  const scena = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
  camera.position.set(0, 0, 20);
  const FOV_H = 2 * 20 * Math.tan(THREE.MathUtils.degToRad(15));

  const N = 24;
  // ordine delle foto sulle carte: la prima è quella del primo piano (Pubblicazione)
  const ORDINE = [1, 8, 4, 6, 3, 2, 5, 0, 7];
  const geo = new THREE.PlaneGeometry(0.75, 1, 1, 1);
  const aTile = new Float32Array(N);
  const aVel = new Float32Array(N);
  const aFilm = new Float32Array(N);
  for (let k = 0; k < N; k++) aTile[k] = ORDINE[k % 9];
  const attVel = new THREE.InstancedBufferAttribute(aVel, 1);
  const attFilm = new THREE.InstancedBufferAttribute(aFilm, 1);
  attVel.setUsage(THREE.DynamicDrawUsage);
  attFilm.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aTile', new THREE.InstancedBufferAttribute(aTile, 1));
  geo.setAttribute('aVel', attVel);
  geo.setAttribute('aFilm', attFilm);

  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: true,
    uniforms: {
      uAtlas: { value: tex },
      uCella: { value: new THREE.Vector4(CW / atlas.width, CH / atlas.height, PAD / atlas.width, PAD / atlas.height) },
      uImg: { value: new THREE.Vector2(IW / atlas.width, IH / atlas.height) },
      uFondo: { value: new THREE.Color('#ECE9E2') },
      uRetro: { value: new THREE.Color('#d9d4c9') },
      uPellicola: { value: new THREE.Color('#141417') },
      uNebbia: { value: new THREE.Vector2(23, 44) },
      uBordo: { value: new THREE.Vector2(1, 0) }, // 1/larghezza in pixel del buffer, ampiezza della sfumatura a sinistra
    },
    vertexShader: /* glsl */ `
      attribute float aTile;
      attribute float aVel;
      attribute float aFilm;
      varying vec2 vUv;
      varying float vTile;
      varying float vVel;
      varying float vFilm;
      varying vec3 vN;
      varying float vProf;
      void main() {
        vUv = uv;
        vTile = aTile;
        vVel = aVel;
        vFilm = aFilm;
        vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * vec3(0.0, 0.0, 1.0));
        vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        vProf = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uAtlas;
      uniform vec4 uCella;
      uniform vec2 uImg;
      uniform vec3 uFondo;
      uniform vec3 uRetro;
      uniform vec3 uPellicola;
      uniform vec2 uNebbia;
      uniform vec2 uBordo;
      varying vec2 vUv;
      varying float vTile;
      varying float vVel;
      varying float vFilm;
      varying vec3 vN;
      varying float vProf;
      float sdBox(vec2 p, vec2 b, float r) {
        vec2 q = abs(p) - b + r;
        return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
      }
      vec3 campiona(vec2 uv) {
        uv = clamp(uv, 0.002, 0.998);
        float t = floor(vTile + 0.5);
        vec2 cella = vec2(mod(t, 3.0), floor(t / 3.0));
        vec2 a = vec2(cella.x * uCella.x + uCella.z + uv.x * uImg.x,
                      1.0 - (cella.y * uCella.y + uCella.w + (1.0 - uv.y) * uImg.y));
        return texture2D(uAtlas, a).rgb;
      }
      void main() {
        vec2 q = (vUv - 0.5) * vec2(0.75, 1.0);
        float d = sdBox(q, vec2(0.375, 0.5), mix(0.03, 0.006, vFilm));
        float aa = fwidth(d) * 1.2;
        float alfa = 1.0 - smoothstep(-aa, aa, d);

        // pellicola: bande scure sopra e sotto con le perforazioni, la foto ritagliata nel fotogramma
        float fascia = 0.12;
        vec2 f = vec2((vUv.x - 0.03) / 0.94, (vUv.y - fascia) / (1.0 - 2.0 * fascia));
        // il fotogramma è più largo della foto (3:4): si ritaglia in altezza, senza deformare
        float af = (0.75 * 0.94) / (1.0 - 2.0 * fascia);
        vec2 uvFilm = vec2(f.x, 0.5 + (f.y - 0.5) * (0.75 / af));
        float dentro = step(0.0, f.x) * step(f.x, 1.0) * step(0.0, f.y) * step(f.y, 1.0);
        // fori: quattro per fotogramma in ogni banda
        float bandaY = vUv.y < 0.5 ? vUv.y : 1.0 - vUv.y;
        vec2 h = vec2((fract(vUv.x * 4.0) - 0.5) * 0.1875, bandaY - fascia * 0.5);
        float foro = sdBox(h, vec2(0.036, 0.024), 0.008);
        float fa = fwidth(foro) * 1.2;
        alfa *= 1.0 - vFilm * (1.0 - smoothstep(-fa, fa, foro)) * (1.0 - dentro);
        // su desktop la scena sfuma verso l'elenco: nessun taglio netto sul bordo sinistro della tela
        if (uBordo.y > 0.0) alfa *= smoothstep(0.0, uBordo.y, gl_FragCoord.x * uBordo.x);
        if (alfa < 0.01) discard;

        vec3 L = normalize(vec3(-0.3, 0.55, 1.0));
        vec3 col;
        if (gl_FrontFacing) {
          vec2 uv = mix(vUv, uvFilm, vFilm);
          // separazione cromatica leggera sulle carte veloci
          float o = min(vVel, 1.0) * 0.024;
          col = vec3(campiona(uv + vec2(o, 0.0)).r, campiona(uv).g, campiona(uv - vec2(o, 0.0)).b);
          col = mix(col, uPellicola, vFilm * (1.0 - dentro));
          col *= 0.84 + 0.2 * max(dot(normalize(vN), L), 0.0);
        } else {
          col = mix(uRetro, uPellicola, vFilm) * (0.66 + 0.34 * max(dot(-normalize(vN), L), 0.0));
        }
        // filo sottile sul bordo, appena più scuro: stacca la carta dal fondo chiaro
        col *= 1.0 - 0.16 * smoothstep(-0.006, 0.0, d);
        // lontananza: le carte in fondo sfumano nel colore della carta
        float nb = smoothstep(uNebbia.x, uNebbia.y, vProf);
        col = mix(col, uFondo, nb * 0.85);
        gl_FragColor = vec4(col, alfa);
        #include <colorspace_fragment>
      }
    `,
  });

  const mesh = new THREE.InstancedMesh(geo, mat, N);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  scena.add(mesh);

  // ---------- misure del riquadro in unità di scena ----------
  const vis = { w: 1, h: FOV_H, U: 1, mobile };
  gl.onResize((w, h) => {
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    vis.h = FOV_H;
    vis.w = FOV_H * camera.aspect;
    vis.U = Math.min(vis.w, vis.h) / 2;
    vis.mobile = mq.matches;
    mat.uniforms.uBordo.value.set(1 / (w * gl.renderer.getPixelRatio()), vis.mobile ? 0 : 0.16);
  });

  // ---------- pose: pos(3) quat(4) scala(1) pellicola(1) ----------
  const nuovaPosa = () => ({ pos: new Float32Array(N * 3), quat: new Float32Array(N * 4), sc: new Float32Array(N), film: new Float32Array(N) });
  const posaA = nuovaPosa(), posaB = nuovaPosa(), bersaglio = nuovaPosa();
  const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3();
  const _G = new THREE.Quaternion();

  function metti(P, k, x, y, z, q, s, film = 0) {
    P.pos[k * 3] = x; P.pos[k * 3 + 1] = y; P.pos[k * 3 + 2] = z;
    P.quat[k * 4] = q.x; P.quat[k * 4 + 1] = q.y; P.quat[k * 4 + 2] = q.z; P.quat[k * 4 + 3] = q.w;
    P.sc[k] = s; P.film[k] = film;
  }
  const qE = (x, y, z, ord = 'XYZ') => _q.setFromEuler(_e.set(x, y, z, ord));
  // le carte non usate si raccolgono, minuscole, dietro il centro
  const nascondi = (P, k) => metti(P, k, 0, 0, -vis.U * 0.6, qE(0, 0, 0), 0.0001);
  // gruppo: posizione locale ruotata da _G, orientamento _G × locale
  function mettiG(P, k, x, y, z, rx, ry, rz, s, film = 0) {
    _v.set(x, y, z).applyQuaternion(_G);
    _q2.setFromEuler(_e.set(rx, ry, rz));
    _q.copy(_G).multiply(_q2);
    metti(P, k, _v.x, _v.y, _v.z, _q, s, film);
  }
  const hash = (k, s) => { const x = Math.sin(k * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
  const liscio = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const altezzaPiena = (marg) => Math.min(vis.h * marg, (vis.w * marg) / 0.75);
  const ALTEZZE = [3, 1, 2, 2, 3, 1, 1, 2, 3]; // pile dell'isometria (18 carte)

  const LAYOUT = [
    // 0 · Direzione creativa: storyboard 3×3, i riquadri si leggono uno dopo l'altro
    function storyboard(P, u, t) {
      const cols = 3, rows = 3, M = 9, gap = 0.16;
      const hC = Math.min((vis.h * 0.7) / (rows + gap * (rows - 1)), (vis.w * 0.8) / (cols * 0.75 + gap * 0.75 * (cols - 1)));
      const wC = hC * 0.75;
      const px = wC * (1 + gap), py = hC + wC * gap;
      _G.setFromEuler(_e.set(-0.1 + Math.sin(t * 0.3) * 0.03, 0.28 + Math.sin(t * 0.23) * 0.05, 0.03));
      const letto = Math.floor(t * 1.1 + u * 9) % M;
      for (let k = 0; k < N; k++) {
        if (k >= M) { nascondi(P, k); continue; }
        const c = k % cols, r = Math.floor(k / cols);
        const su = k === letto ? 1 : 0;
        mettiG(P, k, (c - 1) * px, (1 - r) * py, su * vis.U * 0.16, 0, 0, (hash(k, 1) - 0.5) * 0.06, hC * (1 + su * 0.1));
      }
    },
    // 1 · Scene 3D: cilindro che ruota
    function cilindro(P, u, t) {
      const M = 12;
      const R = vis.U * (vis.mobile ? 0.72 : 0.78);
      const h = vis.U * (vis.mobile ? 0.44 : 0.48);
      _G.setFromEuler(_e.set(0.2, 0, -0.1));
      for (let k = 0; k < N; k++) {
        if (k >= M) { nascondi(P, k); continue; }
        const a = (k / M) * Math.PI * 2 + t * 0.32 + u * 1.8;
        mettiG(P, k, Math.sin(a) * R, (k % 2 ? 0.04 : -0.04) * vis.U, Math.cos(a) * R, 0, a, 0, h);
      }
    },
    // 2 · Video: nastro di pellicola che scorre su una curva
    function pellicola(P, u, t) {
      const M = 16;
      const h = vis.U * (vis.mobile ? 0.52 : 0.58);
      const passo = h * 0.75;
      const tot = M * passo;
      _G.setFromEuler(_e.set(0.3, -0.5, -0.2));
      const scorri = t * 0.5 * passo + u * passo * 3;
      const k2 = 0.07 / vis.U;
      for (let k = 0; k < N; k++) {
        if (k >= M) { nascondi(P, k); continue; }
        const x = ((((k * passo + scorri) % tot) + tot) % tot) - tot / 2;
        const z = -x * x * k2;
        const bordo = 1 - liscio(tot * 0.36, tot * 0.5, Math.abs(x));
        mettiG(P, k, x, 0, z, 0, Math.atan(2 * x * k2), 0, h * Math.max(bordo, 0.0001), 1);
      }
    },
    // 3 · Motion: un tappeto di carte attraversato da un'onda
    function onda(P, u, t) {
      const cols = vis.mobile ? 4 : 5, rows = 4, M = cols * rows;
      const h = vis.U * (vis.mobile ? 0.36 : 0.33);
      const gx = h * 0.75 * 1.24, gy = h * 1.1;
      _G.setFromEuler(_e.set(-0.9, -0.28, 0.1));
      for (let k = 0; k < N; k++) {
        if (k >= M) { nascondi(P, k); continue; }
        const c = k % cols, r = Math.floor(k / cols);
        const ph = c * 0.95 + r * 0.6 - t * 2.3 - u * 5;
        mettiG(P, k, (c - (cols - 1) / 2) * gx, (r - (rows - 1) / 2) * gy - vis.U * 0.05, Math.sin(ph) * vis.U * 0.26,
          Math.cos(ph) * 0.6, 0, 0, h);
      }
    },
    // 4 · Sviluppo: pile ordinate su una griglia isometrica, si costruiscono strato dopo strato
    function isometria(P, u, t) {
      const h = vis.U * (vis.mobile ? 0.42 : 0.4);
      const gx = h * 0.75 * 1.2, gy = h * 1.12, dz = h * 0.3;
      _G.setFromEuler(_e.set(-0.98, 0, 0.62));
      const costruite = Math.ceil(18 * (0.4 + 0.6 * Math.min(1, u * 1.7 + 0.15)));
      // ordine di costruzione: prima tutte le basi, poi il secondo piano, poi il terzo
      let k = 0;
      for (let l = 0; l < 3; l++) {
        for (let cella = 0; cella < 9; cella++) {
          if (ALTEZZE[cella] <= l) continue;
          const c = cella % 3, r = Math.floor(cella / 3);
          const on = k < costruite;
          const fl = Math.sin(t * 1.3 + cella * 0.8) * h * 0.025;
          mettiG(P, k, (c - 1) * gx, (1 - r) * gy, l * dz + fl + (on ? 0 : h * 2.2), 0, 0, 0, on ? h : 0.0001);
          k++;
        }
      }
      for (; k < N; k++) nascondi(P, k);
    },
    // 5 · Prestazioni: tunnel di pannelli lungo le pareti che corrono verso chi guarda (punto di fuga al centro)
    function tunnel(P, u, t) {
      const per = 6, anelli = 4, M = per * anelli;
      const R = vis.U * (vis.mobile ? 0.62 : 0.7), h = vis.U * 0.95;
      const prof = vis.U * 7, avanti = vis.U * 1.6;
      for (let k = 0; k < N; k++) {
        if (k >= M) { nascondi(P, k); continue; }
        const an = Math.floor(k / per), j = k % per;
        const fr = ((((an + (j % 2) * 0.5) / anelli + t * 0.16 + u * 0.5) % 1) + 1) % 1;
        const a = (j / per) * Math.PI * 2 + Math.PI / per + t * 0.05;
        const s = h * liscio(0, 0.12, fr) * (1 - liscio(0.9, 1, fr));
        // la carta giace sulla parete: lato lungo lungo l'asse del tunnel, faccia verso il centro
        metti(P, k, Math.cos(a) * R, Math.sin(a) * R, -prof + fr * (prof + avanti),
          qE(-Math.PI / 2, 0, a + Math.PI / 2, 'ZYX'), Math.max(s, 0.0001));
      }
    },
    // 6 · Pubblicazione: un'unica carta in primo piano, la pila ordinata dietro
    function primoPiano(P, u, t) {
      const h = altezzaPiena(vis.mobile ? 0.8 : 0.72);
      for (let k = 0; k < N; k++) {
        if (k === 0) {
          metti(P, k, 0, 0, vis.U * 0.1, qE(Math.sin(t * 0.45) * 0.05 - 0.02, Math.sin(t * 0.6) * 0.16, 0), h);
          continue;
        }
        if (k < 5) {
          const s = k % 2 ? 1 : -1;
          metti(P, k, s * k * h * 0.014, -k * h * 0.012, -k * vis.U * 0.05, qE(0, 0, s * k * 0.02), h * (1 - k * 0.02));
          continue;
        }
        nascondi(P, k);
      }
    },
  ];

  // ---------- molle: ω = 2π/0,6 s, smorzamento 0,42, passo fisso 1/240 s ----------
  const OM = (Math.PI * 2) / 0.6, ZETA = 0.42, PASSO = 1 / 240;
  const SM = {
    pos: new Float32Array(N * 3), vpos: new Float32Array(N * 3),
    quat: new Float32Array(N * 4), vquat: new Float32Array(N * 4),
    sc: new Float32Array(N), vsc: new Float32Array(N),
  };
  // partenza: carte sparse e invisibili, entrano nella prima disposizione quando la sezione si avvicina
  for (let k = 0; k < N; k++) {
    SM.pos[k * 3] = (hash(k, 7) - 0.5) * 20;
    SM.pos[k * 3 + 1] = (hash(k, 8) - 0.5) * 14;
    SM.pos[k * 3 + 2] = -6 - hash(k, 9) * 10;
    _q.setFromEuler(_e.set(hash(k, 4) * 3, hash(k, 5) * 3, hash(k, 6) * 3));
    _q.toArray(SM.quat, k * 4);
  }
  const molla = (x, v, b) => -OM * OM * (x - b) - 2 * ZETA * OM * v;
  function passoMolle() {
    const B = bersaglio;
    for (let i = 0; i < N * 3; i++) {
      SM.vpos[i] += molla(SM.pos[i], SM.vpos[i], B.pos[i]) * PASSO;
      SM.pos[i] += SM.vpos[i] * PASSO;
    }
    for (let k = 0; k < N; k++) {
      let dot = 0;
      for (let j = 0; j < 4; j++) dot += SM.quat[k * 4 + j] * B.quat[k * 4 + j];
      const sg = dot < 0 ? -1 : 1;
      for (let j = 0; j < 4; j++) {
        const i = k * 4 + j;
        SM.vquat[i] += molla(SM.quat[i], SM.vquat[i], B.quat[i] * sg) * PASSO;
        SM.quat[i] += SM.vquat[i] * PASSO;
      }
      SM.vsc[k] += molla(SM.sc[k], SM.vsc[k], B.sc[k]) * PASSO;
      SM.sc[k] += SM.vsc[k] * PASSO;
    }
  }
  function mescola(A, Bp, m) {
    const T = bersaglio;
    const n = 1 - m;
    for (let i = 0; i < N * 3; i++) T.pos[i] = A.pos[i] * n + Bp.pos[i] * m;
    for (let k = 0; k < N; k++) {
      _q.fromArray(A.quat, k * 4);
      _q2.fromArray(Bp.quat, k * 4);
      _q.slerp(_q2, m);
      _q.toArray(T.quat, k * 4);
      T.sc[k] = A.sc[k] * n + Bp.sc[k] * m;
      T.film[k] = A.film[k] * n + Bp.film[k] * m;
    }
  }

  // ---------- puntatore: la scena si inclina appena (solo mouse) ----------
  const punta = { x: 0, y: 0 };
  section.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    punta.x = (e.clientX / window.innerWidth) * 2 - 1;
    punta.y = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  // ---------- ciclo ----------
  const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _qq = new THREE.Quaternion();
  const prec = new Float32Array(N * 3);
  let primo = true;
  let accum = 0;
  let tScena = 0;

  gl.onFrame((t, dt) => {
    tScena += dt * (reducedMotion ? 0.25 : 1);
    const { i, f, m } = posizioneVoce(st.p);
    LAYOUT[i](posaA, f, tScena);
    if (m > 0) {
      LAYOUT[i + 1](posaB, 0, tScena);
      mescola(posaA, posaB, m);
    } else {
      mescola(posaA, posaA, 0);
    }
    // salto del bersaglio (pellicola e tunnel ricominciano il giro): la carta si sposta subito, senza attraversare la scena
    const soglia = (vis.U * 1.4) ** 2;
    for (let k = 0; k < N; k++) {
      const dx = bersaglio.pos[k * 3] - prec[k * 3], dy = bersaglio.pos[k * 3 + 1] - prec[k * 3 + 1], dz = bersaglio.pos[k * 3 + 2] - prec[k * 3 + 2];
      if (!primo && dx * dx + dy * dy + dz * dz > soglia) {
        for (let j = 0; j < 3; j++) { SM.pos[k * 3 + j] = bersaglio.pos[k * 3 + j]; SM.vpos[k * 3 + j] = 0; }
        SM.sc[k] = bersaglio.sc[k]; SM.vsc[k] = 0;
      }
    }
    prec.set(bersaglio.pos);
    primo = false;

    accum += dt;
    let passi = 0;
    while (accum >= PASSO && passi < 48) { passoMolle(); accum -= PASSO; passi++; }
    if (passi >= 48) accum = 0;

    const nv = 1 / (vis.U * 2.5);
    for (let k = 0; k < N; k++) {
      _p.fromArray(SM.pos, k * 3);
      _qq.fromArray(SM.quat, k * 4).normalize();
      const s = Math.max(0, SM.sc[k]);
      _s.set(s, s, s);
      _m.compose(_p, _qq, _s);
      mesh.setMatrixAt(k, _m);
      aFilm[k] = bersaglio.film[k];
      const vx = SM.vpos[k * 3], vy = SM.vpos[k * 3 + 1], vz = SM.vpos[k * 3 + 2];
      const v = Math.sqrt(vx * vx + vy * vy + vz * vz) * nv;
      aVel[k] = aVel[k] * 0.8 + Math.min(1, v) * 0.2;
    }
    mesh.instanceMatrix.needsUpdate = true;
    attVel.needsUpdate = true;
    attFilm.needsUpdate = true;

    mesh.rotation.y = damp(mesh.rotation.y, punta.x * 0.14, 3, dt);
    mesh.rotation.x = damp(mesh.rotation.x, punta.y * 0.08, 3, dt);
    gl.renderer.render(scena, camera);
  });
}
