// Sezione 8 · OVUNQUE — "Su ogni (schermo)."
// Porta due effetti della libreria, riscritti e fusi in una sola regia:
// - 157 Phone Fly In Follow: un dispositivo procedurale (corpo estruso con bordo metallico smussato, vetro nero,
//   schermo con il sito di un lavoro) entra in volo ruotando, si assesta con una molla poco smorzata e poi segue il
//   puntatore (su touch oscilla da solo);
// - 155 Aspect Frame Morph: con lo scroll lo stesso dispositivo cambia formato 16:9 → 4:3 → 1:1 → 9:16
//   (schermo da scrivania → tablet → quadrato → telefono). Le misure inseguono il formato con molle, tutte le forme
//   hanno la stessa area; intorno restano le guide tratteggiate degli altri formati, quella attiva si accende.
// Lo schermo mostra lo stesso lavoro (KINETIC, concept della collezione) reimpaginato per ogni formato: stessa storia,
// inquadratura ripensata. Il passaggio tra due impaginazioni è una tendina diagonale; sul vetro scorre un riflesso.
// Il corpo si deforma senza ricostruire geometrie: i vertici di un rettangolo tondo minimo vengono spostati verso
// l'esterno per quadrante, così gli angoli restano tondi qualunque sia il formato.
import { THREE, gsap, ScrollTrigger, sectionGL } from './util.js';

const FORMATI = [
  { v: '16:9', a: 16 / 9, nome: 'Desktop' },
  { v: '4:3', a: 4 / 3, nome: 'Tablet' },
  { v: '1:1', a: 1, nome: 'Quadrato' },
  { v: '9:16', a: 9 / 16, nome: 'Telefono' },
];
const SOGLIE = [0.37, 0.56, 0.75];          // avanzamento in cui cambia formato
const CENTRI = [0.27, 0.465, 0.655, 0.88];   // dove porta un tocco sulle pillole
const formatoDa = (p) => (p < SOGLIE[0] ? 0 : p < SOGLIE[1] ? 1 : p < SOGLIE[2] ? 2 : 3);
const misure = (a) => ({ w: Math.sqrt(a), h: 1 / Math.sqrt(a) });   // area costante = 1

// misure del dispositivo (unità: area dello schermo = 1)
const R = 0.07, PROF = 0.054, BS = 0.01, BT = 0.012, CORN = 0.026, EPS = 0.004;
const RS = R - CORN * 0.75;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const liscio = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

function tondo(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

// geometria "elastica": parte da un rettangolo tondo di lato minimo w0 e sposta i vertici per quadrante
function elastica(geo, w0) {
  const pos = geo.attributes.position;
  const base = Float32Array.from(pos.array);
  return (w, h) => {
    const dx = (w - w0) / 2, dy = (h - w0) / 2;
    const a = pos.array;
    for (let i = 0; i < a.length; i += 3) {
      const x = base[i], y = base[i + 1];
      a[i] = x + (x > 0 ? dx : -dx);
      a[i + 1] = y + (y > 0 ? dy : -dy);
    }
    pos.needsUpdate = true;
  };
}

/* ---------------------------------------------------------------- lo schermo: il sito di KINETIC in 4 impaginazioni */
const DISPLAY = '"Bricolage Grotesque", Geist, system-ui, sans-serif';
const MONO = '"Geist Mono", ui-monospace, Menlo, monospace';

function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
function copri(g, img, x, y, w, h, fx = 0.5, fy = 0.5) {
  if (!img) { g.fillStyle = '#141417'; g.fillRect(x, y, w, h); return; }
  const ar = img.width / img.height, br = w / h;
  let sw = img.width, sh = img.height, sx = 0, sy = 0;
  if (ar > br) { sw = img.height * br; sx = (img.width - sw) * fx; } else { sh = img.width / br; sy = (img.height - sh) * fy; }
  g.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}
function spaziato(g, t, x, y, px, colore, spazio) {
  g.font = `500 ${px}px ${MONO}`;
  g.fillStyle = colore;
  g.textAlign = 'left';
  let cx = x;
  for (const ch of t) { g.fillText(ch, cx, y); cx += g.measureText(ch).width + spazio; }
}
function titolo(g, righe, x, y, px, passo) {
  g.font = `800 ${px}px ${DISPLAY}`;
  g.fillStyle = '#F2EFE9';
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  righe.forEach((r, i) => g.fillText(r, x, y + i * passo));
}
function bottone(g, x, y, w, h) {
  g.fillStyle = '#FF4D2E';
  rr(g, x, y, w, h, h / 2); g.fill();
  // freccia disegnata
  g.strokeStyle = '#0B0B0D'; g.lineWidth = Math.max(2, h * 0.07); g.lineCap = 'round'; g.lineJoin = 'round';
  const cx = x + w / 2, cy = y + h / 2, s = h * 0.2;
  g.beginPath(); g.moveTo(cx - s, cy); g.lineTo(cx + s, cy); g.moveTo(cx + s * 0.35, cy - s * 0.6); g.lineTo(cx + s, cy); g.lineTo(cx + s * 0.35, cy + s * 0.6); g.stroke();
}
function voci(g, x, y, u, n) {
  g.fillStyle = 'rgba(242,239,233,.42)';
  for (let i = 0; i < n; i++) { rr(g, x + i * u * 8.5, y, u * 6.5, u * 1.4, u * 0.7); g.fill(); }
}
function logo(g, x, y, px) {
  g.font = `800 ${px}px ${DISPLAY}`;
  g.fillStyle = '#F2EFE9';
  g.textAlign = 'left';
  g.fillText('KINETIC', x, y);
}

function disegnaSchermo(g, W, H, i, img) {
  g.clearRect(0, 0, W, H);
  g.fillStyle = '#0B0B0D';
  g.fillRect(0, 0, W, H);
  if (i === 0) { // 16:9: colonna di testo a sinistra, immagine a destra
    const u = H / 100;
    copri(g, img, W * 0.4, 0, W * 0.6, H, 0.5, 0.42);
    const gr = g.createLinearGradient(W * 0.4, 0, W * 0.6, 0);
    gr.addColorStop(0, 'rgba(11,11,13,1)'); gr.addColorStop(1, 'rgba(11,11,13,0)');
    g.fillStyle = gr; g.fillRect(W * 0.4, 0, W * 0.2, H);
    logo(g, W * 0.055, u * 11, u * 4.4);
    voci(g, W * 0.66, u * 8, u, 3);
    bottone(g, W * 0.86, u * 5.6, u * 10, u * 5.8);
    spaziato(g, 'FITNESS · CONCEPT', W * 0.055, u * 42, u * 2.6, '#E9B872', u * 0.5);
    titolo(g, ['Lettere che', 'si allenano'], W * 0.052, u * 58, u * 12.5, u * 12);
    bottone(g, W * 0.055, u * 78, u * 16, u * 8);
  } else if (i === 1) { // 4:3: immagine piena, titolo in basso a sinistra
    const u = H / 100;
    copri(g, img, 0, 0, W, H, 0.5, 0.4);
    const gr = g.createLinearGradient(0, H * 0.35, 0, H);
    gr.addColorStop(0, 'rgba(11,11,13,0)'); gr.addColorStop(1, 'rgba(11,11,13,.92)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    logo(g, W * 0.06, u * 9.5, u * 4.2);
    voci(g, W * 0.6, u * 6.6, u * 0.95, 3);
    spaziato(g, 'FITNESS · CONCEPT', W * 0.06, u * 61, u * 2.5, '#E9B872', u * 0.5);
    titolo(g, ['Lettere che', 'si allenano'], W * 0.057, u * 74, u * 11, u * 10.6);
    bottone(g, W * 0.8, u * 80.5, u * 14, u * 8);
  } else if (i === 2) { // 1:1: immagine sopra, fascia di testo sotto
    const u = H / 100;
    copri(g, img, 0, 0, W, H * 0.6, 0.5, 0.45);
    const gr = g.createLinearGradient(0, H * 0.4, 0, H * 0.6);
    gr.addColorStop(0, 'rgba(11,11,13,0)'); gr.addColorStop(1, 'rgba(11,11,13,1)');
    g.fillStyle = gr; g.fillRect(0, H * 0.4, W, H * 0.21);
    logo(g, W * 0.07, u * 9, u * 4.4);
    g.fillStyle = 'rgba(242,239,233,.8)';
    for (let k = 0; k < 2; k++) { rr(g, W * 0.84, u * (5.6 + k * 2.6), u * 7, u * 1.1, u * 0.55); g.fill(); }
    spaziato(g, 'FITNESS · CONCEPT', W * 0.07, u * 67, u * 2.6, '#E9B872', u * 0.5);
    titolo(g, ['Lettere che', 'si allenano'], W * 0.066, u * 78.5, u * 9.6, u * 9.4);
    bottone(g, W * 0.76, u * 82, u * 17, u * 9);
  } else { // 9:16: telefono, immagine in una carta, titolo su tre righe, bottone largo
    const u = W / 100;
    logo(g, u * 7, H * 0.075, u * 6);
    g.fillStyle = 'rgba(242,239,233,.85)';
    for (let k = 0; k < 2; k++) { rr(g, u * 80, H * 0.058 + k * u * 3.6, u * 13, u * 1.5, u * 0.75); g.fill(); }
    g.save(); rr(g, u * 5, H * 0.1, u * 90, H * 0.47, u * 5); g.clip();
    copri(g, img, u * 5, H * 0.1, u * 90, H * 0.47, 0.5, 0.45);
    g.restore();
    spaziato(g, 'FITNESS · CONCEPT', u * 7, H * 0.635, u * 3.6, '#E9B872', u * 0.6);
    titolo(g, ['Lettere', 'che si', 'allenano'], u * 6.4, H * 0.7, u * 15.5, u * 14.4);
    bottone(g, u * 5, H * 0.895, u * 90, H * 0.055);
  }
}

/* ---------------------------------------------------------------- init */
export function init(ctx) {
  const { reducedMotion, isMobile, webgl, lenis } = ctx;
  const sezione = document.querySelector('#ovunque');
  if (!sezione) return null;
  const sticky = sezione.querySelector('.ovunque__sticky');
  const canvas = sezione.querySelector('.ovunque__gl');
  const copy = sezione.querySelector('.ovunque__copy');
  const fmtEl = sezione.querySelector('[data-formato]');
  const usoEl = sezione.querySelector('.ovunque__uso');
  const pillole = [...sezione.querySelectorAll('.ovunque__pillole button')];
  const ripiego = sezione.querySelector('.ovunque__ripiego');
  const cornice = sezione.querySelector('.ovunque__cornice');
  const touch = matchMedia('(pointer: coarse)').matches;

  /* ---------- etichetta del formato: le cifre cambiano scorrendo ---------- */
  fmtEl.setAttribute('aria-hidden', 'true');
  const srFmt = document.createElement('span');
  srFmt.className = 'sr-only';
  fmtEl.after(srFmt);
  const strato = (testo) => {
    const s = document.createElement('span');
    s.className = 'fmt__strato';
    const [a, b] = testo.split(':');
    s.innerHTML = [...a].map((c) => `<span>${c}</span>`).join('') + '<span class="fmt__due">:</span>' + [...b].map((c) => `<span>${c}</span>`).join('');
    return s;
  };
  fmtEl.textContent = '';
  fmtEl.appendChild(strato(FORMATI[0].v));
  srFmt.textContent = `${FORMATI[0].v}, ${FORMATI[0].nome}`;
  function rotola(i) {
    const f = FORMATI[i];
    const vecchi = [...fmtEl.querySelectorAll('.fmt__strato')];
    const nuovo = strato(f.v);
    fmtEl.appendChild(nuovo);
    fmtEl.dataset.formato = f.v;
    srFmt.textContent = `${f.v}, ${f.nome}`;
    usoEl.textContent = f.nome;
    pillole.forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
    if (reducedMotion) { vecchi.forEach((v) => v.remove()); return; }
    gsap.fromTo(nuovo.children, { yPercent: 115 }, { yPercent: 0, duration: 0.7, ease: 'expo.out', stagger: 0.045 });
    vecchi.forEach((v) => {
      gsap.killTweensOf(v.children);
      gsap.to(v.children, { yPercent: -115, duration: 0.4, ease: 'power3.in', stagger: 0.03, onComplete: () => v.remove() });
    });
    gsap.fromTo(usoEl, { opacity: 0, x: -8 }, { opacity: 1, x: 0, duration: 0.5, ease: 'power2.out', overwrite: true });
  }

  /* ---------- il testo entra quando arriva la sezione ---------- */
  if (!reducedMotion) {
    gsap.from(copy.children, {
      y: 34, opacity: 0, duration: 1, stagger: 0.09, ease: 'power3.out',
      scrollTrigger: { trigger: sezione, start: 'top 65%', toggleActions: 'play none none reverse' },
    });
  }

  /* ---------- stato dello scroll ---------- */
  let p = 0;
  let fmt = 0;
  let cambia = () => {};
  const st = ScrollTrigger.create({
    trigger: sezione, start: 'top 55%', end: 'bottom bottom',
    onUpdate: (s) => {
      p = s.progress;
      const i = formatoDa(p);
      if (i !== fmt) { fmt = i; rotola(i); cambia(i); }
    },
  });
  pillole.forEach((b) => {
    b.setAttribute('data-hover', '');
    b.addEventListener('click', () => {
      const i = +b.dataset.fmt;
      const y = st.start + (st.end - st.start) * CENTRI[i];
      if (lenis) lenis.scrollTo(y, { duration: reducedMotion ? 0 : 1.4, immediate: reducedMotion });
      else window.scrollTo({ top: y, behavior: reducedMotion ? 'auto' : 'smooth' });
    });
  });

  /* ---------- senza WebGL: cornice CSS che cambia formato ---------- */
  function avviaRipiego() {
    sezione.classList.add('is-ripiego');
    const ritaglio = (i) => {
      const r = ripiego.getBoundingClientRect();
      const W = r.width || 1, H = r.height || 1;
      const area = Math.min(W * W / (16 / 9), H * H * (9 / 16)) * 0.92;
      const a = FORMATI[i].a;
      const w = Math.sqrt(area * a), h = w / a;
      const x = ((W - w) / 2 / W) * 100, y = ((H - h) / 2 / H) * 100;
      return `inset(${y.toFixed(2)}% ${x.toFixed(2)}% ${y.toFixed(2)}% ${x.toFixed(2)}% round 18px)`;
    };
    gsap.set(cornice, { clipPath: ritaglio(fmt) });
    cambia = (i) => gsap.to(cornice, { clipPath: ritaglio(i), duration: reducedMotion ? 0 : 0.9, ease: 'back.out(1.4)', overwrite: true });
    addEventListener('resize', () => gsap.set(cornice, { clipPath: ritaglio(fmt) }));
  }
  if (!webgl) { avviaRipiego(); return null; }

  let gl;
  try {
    gl = sectionGL({ canvas, section: sezione });
  } catch (err) {
    avviaRipiego();
    return null;
  }
  const { renderer } = gl;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(22, 1, 10, 20000);

  /* ---------- ambiente: una stanza buia con strisce di luce (oro, chiaro, vermiglio) per i riflessi ---------- */
  {
    const env = new THREE.Scene();
    env.add(new THREE.Mesh(new THREE.BoxGeometry(20, 12, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.018, 0.017, 0.016), side: THREE.BackSide })));
    const box = (w, h, c, pos, rot) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
      m.position.set(...pos); m.rotation.set(...rot); env.add(m);
    };
    box(9, 3.5, new THREE.Color(2.6, 2.45, 2.25), [0, 5.9, 1.5], [Math.PI / 2, 0, 0]);           // soffitto
    box(1.6, 9, new THREE.Color(2.2, 2.15, 2.05), [-9.9, 0.5, 2.5], [0, Math.PI / 2, 0]);         // striscia chiara a sinistra
    box(1.8, 9, new THREE.Color(2.4, 1.6, 0.85), [9.9, 0.2, 1], [0, -Math.PI / 2, 0]);             // striscia oro a destra
    box(6, 1.2, new THREE.Color(2.2, 0.55, 0.32), [0, -3.6, 9.9], [0, Math.PI, 0]);                // banda vermiglia davanti, in basso
    box(4, 1.6, new THREE.Color(0.9, 0.88, 0.85), [3, 2.6, 9.9], [0, Math.PI, 0]);                 // pannello davanti
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(env, 0.035).texture;
    pmrem.dispose();
  }
  const chiave = new THREE.DirectionalLight(0xfff1e2, 1.4);
  chiave.position.set(-1, 1.4, 1.6);
  scene.add(chiave);
  const luceAcc = new THREE.PointLight(0xff4d2e, 2.2, 0, 0);
  const luceOro = new THREE.PointLight(0xe9b872, 1.6, 0, 0);
  scene.add(luceAcc, luceOro);

  /* ---------- il dispositivo ---------- */
  const radice = new THREE.Group();       // posizione e rotazione (molle)
  radice.rotation.order = 'YXZ';
  const corpoG = new THREE.Group();       // sale un poco quando c'è il piede del monitor
  radice.add(corpoG);
  scene.add(radice);

  const metallo = new THREE.MeshPhysicalMaterial({ color: 0xb9b2a6, metalness: 1, roughness: 0.26, envMapIntensity: 1.25 });
  const vetro = new THREE.MeshPhysicalMaterial({ color: 0x050506, metalness: 0, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.1 });

  const W0 = 2 * R + 2 * EPS;
  const corpoGeo = new THREE.ExtrudeGeometry(tondo(W0 - 2 * BS, W0 - 2 * BS, R - BS), {
    depth: PROF - BT * 2, bevelEnabled: true, bevelThickness: BT, bevelSize: BS, bevelSegments: 5, curveSegments: 14,
  });
  corpoGeo.translate(0, 0, -(PROF - BT * 2) / 2);
  const corpo = new THREE.Mesh(corpoGeo, [vetro, metallo]);
  corpo.frustumCulled = false;
  corpoG.add(corpo);
  const stiraCorpo = elastica(corpoGeo, W0);

  // schermo: shader con due impaginazioni, tendina diagonale e riflesso che scorre
  const WS0 = 2 * RS + 2 * EPS;
  const schermoGeo = new THREE.ShapeGeometry(tondo(WS0, WS0, RS), 14);
  const stiraSchermo = elastica(schermoGeo, WS0);
  const piccolo = isMobile;
  const LATO = piccolo ? 640 : 1100;
  const tele = FORMATI.map((f) => {
    const c = document.createElement('canvas');
    if (f.a >= 1) { c.width = LATO; c.height = Math.round(LATO / f.a); } else { c.height = LATO; c.width = Math.round(LATO * f.a); }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return { c, g: c.getContext('2d'), t };
  });
  const uni = {
    uA: { value: tele[0].t }, uB: { value: tele[0].t },
    uAa: { value: FORMATI[0].a }, uAb: { value: FORMATI[0].a },
    uMix: { value: 1 }, uS: { value: 16 / 9 }, uSize: { value: new THREE.Vector2(1, 1) },
    uLuce: { value: 0 }, uAcceso: { value: 1 },
  };
  const schermoMat = new THREE.ShaderMaterial({
    uniforms: uni,
    vertexShader: /* glsl */`
      uniform vec2 uSize; varying vec2 vUv;
      void main(){ vUv = position.xy / uSize + 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uA, uB; uniform float uAa, uAb, uMix, uS, uLuce, uAcceso; varying vec2 vUv;
      vec2 copri(vec2 uv, float ta, float sa){
        vec2 s = vec2(1.0);
        if (sa > ta) s.y = ta / sa; else s.x = sa / ta;
        return (uv - 0.5) * s + 0.5;
      }
      void main(){
        vec2 uv = clamp(vUv, 0.0, 1.0);
        vec3 a = texture2D(uA, copri(uv, uAa, uS)).rgb;
        vec3 b = texture2D(uB, copri(uv, uAb, uS)).rgb;
        // tendina diagonale: la nuova impaginazione entra dal basso a sinistra, con un filo di luce sul bordo
        float d = uv.x * 0.72 + (1.0 - uv.y) * 0.28;
        float e = uMix * 1.24 - 0.12;
        float m = 1.0 - smoothstep(e - 0.06, e, d);
        vec3 col = mix(a, b, m);
        float filo = (smoothstep(e - 0.07, e - 0.035, d) - smoothstep(e - 0.035, e, d)) * step(0.001, uMix) * step(uMix, 0.999);
        col += vec3(1.0, 0.36, 0.2) * filo * 0.9;
        // riflesso sul vetro: una banda larga e una sottile che scorrono in diagonale
        float r = uv.x + uv.y * 0.55 - uLuce;
        col += vec3(1.0, 0.97, 0.92) * (exp(-r * r * 60.0) * 0.07 + exp(-(r - 0.14) * (r - 0.14) * 700.0) * 0.05);
        // bordo leggermente più scuro, come dietro un vetro
        vec2 q = abs(uv - 0.5) * 2.0;
        col *= 1.0 - 0.18 * pow(max(q.x, q.y), 6.0);
        gl_FragColor = vec4(col * uAcceso, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  schermoMat.toneMapped = false;
  const schermo = new THREE.Mesh(schermoGeo, schermoMat);
  schermo.position.z = PROF / 2 + 0.0008;
  schermo.frustumCulled = false;
  corpoG.add(schermo);

  // isola del telefono e fotocamera frontale degli altri formati
  const nero = new THREE.MeshBasicMaterial({ color: 0x020203 });
  const isola = new THREE.Mesh(new THREE.ShapeGeometry(tondo(0.17, 0.046, 0.023), 10), nero);
  isola.position.z = PROF / 2 + 0.0016;
  corpoG.add(isola);
  const camFront = new THREE.Mesh(new THREE.CircleGeometry(0.0075, 20), new THREE.MeshPhysicalMaterial({ color: 0x0c1020, roughness: 0.1, metalness: 0.3, clearcoat: 1 }));
  camFront.position.z = PROF / 2 + 0.0006;
  corpoG.add(camFront);

  // piede del monitor: si ritira dentro il corpo quando il formato smette di essere 16:9
  const satinato = new THREE.MeshPhysicalMaterial({ color: 0x5f5c57, metalness: 0.55, roughness: 0.42, envMapIntensity: 1.2 });
  const collo = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1, 0.028), satinato);
  const piede = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.235, 0.016, 48), satinato);
  piede.scale.z = 0.5;
  corpoG.add(collo, piede);

  // guide tratteggiate dei quattro formati (155)
  const guide = new THREE.Group();
  scene.add(guide);
  const lineeGuida = FORMATI.map((f) => {
    const { w, h } = misure(f.a);
    const punti = tondo(w + 0.07, h + 0.07, R + 0.035).getPoints(10);
    punti.push(punti[0].clone());
    const geo = new THREE.BufferGeometry().setFromPoints(punti);
    const mat = new THREE.LineDashedMaterial({ color: 0xf2efe9, dashSize: 0.022, gapSize: 0.016, transparent: true, opacity: 0.16, depthWrite: false });
    const l = new THREE.Line(geo, mat);
    l.computeLineDistances();
    guide.add(l);
    return l;
  });

  // alone caldo dietro il dispositivo
  const alone = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, color: 0xe9b872, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.renderOrder = -2;
    scene.add(m);
    return m;
  })();

  /* ---------- schermo: immagine e caratteri, poi le quattro impaginazioni ---------- */
  let foto = null;
  const ridisegna = () => tele.forEach((s, i) => { disegnaSchermo(s.g, s.c.width, s.c.height, i, foto); s.t.needsUpdate = true; });
  ridisegna();
  const im = new Image();
  im.decoding = 'async';
  im.src = `media/img/kinetic${piccolo ? '-s' : ''}.webp`;
  const fonti = document.fonts ? Promise.all([
    document.fonts.load(`800 80px ${DISPLAY}`), document.fonts.load(`500 20px ${MONO}`),
  ]).catch(() => null) : Promise.resolve();
  Promise.all([im.decode().then(() => { foto = im; }, () => null), fonti]).then(ridisegna);

  /* ---------- molle (passo fisso) ---------- */
  const OMEGA = (2 * Math.PI) / 0.62;
  const ZETA = reducedMotion ? 1 : 0.38;
  const molla = (x) => ({ x, v: 0, t: x });
  const M = {
    x: molla(0), y: molla(0), rx: molla(0), ry: molla(0), rz: molla(0),
    w: molla(misure(FORMATI[0].a).w), h: molla(misure(FORMATI[0].a).h), m: molla(1), f: molla(0),
  };
  const CHIAVI = Object.keys(M);
  const passo = (dt) => {
    for (const k of CHIAVI) {
      const s = M[k];
      const om = k === 'w' || k === 'h' ? OMEGA * 0.9 : OMEGA;
      s.v += (-om * om * (s.x - s.t) - 2 * ZETA * om * s.v) * dt;
      s.x += s.v * dt;
    }
  };

  /* ---------- cambio di formato ---------- */
  let tendina = null;
  cambia = (i) => {
    const { w, h } = misure(FORMATI[i].a);
    M.w.t = w; M.h.t = h;
    M.m.t = i === 0 ? 1 : 0;
    M.f.t = i === 3 ? 1 : 0;
    // la vecchia impaginazione è quella che si vede ora
    const vis = uni.uMix.value > 0.5;
    uni.uA.value = vis ? uni.uB.value : uni.uA.value;
    uni.uAa.value = vis ? uni.uAb.value : uni.uAa.value;
    uni.uB.value = tele[i].t;
    uni.uAb.value = FORMATI[i].a;
    if (tendina) tendina.kill();
    uni.uMix.value = 0;
    tendina = gsap.to(uni.uMix, { value: 1, duration: reducedMotion ? 0.01 : 1.05, ease: 'power2.inOut' });
  };

  /* ---------- impaginazione: dove sta il dispositivo e quanto è grande ---------- */
  const vista = { W: 1, H: 1, cx: 0, cy: 0, S: 300, fuori: 1000, stretto: false };
  function impagina(W, H) {
    vista.W = W; vista.H = H;
    vista.stretto = W <= 760;
    camera.aspect = W / H;
    const d = H / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    camera.position.set(0, 0, d);
    camera.near = Math.max(10, d * 0.2);
    camera.far = d * 3;
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    const rs = sticky.getBoundingClientRect();
    const rc = copy.getBoundingClientRect();
    let L, Rt, T, B;
    if (vista.stretto) {
      L = 14; Rt = W - 14; T = rc.bottom - rs.top + 22; B = H - 22;
    } else {
      L = Math.max(W * 0.44, rc.right - rs.left + 40); Rt = W - Math.max(28, W * 0.04); T = Math.max(84, H * 0.1); B = H - Math.max(40, H * 0.06);
    }
    const bw = Math.max(120, Rt - L), bh = Math.max(120, B - T);
    vista.S = Math.min(bw, bh) / misure(16 / 9).w * (vista.stretto ? 0.97 : 0.9);
    vista.cx = (L + Rt) / 2 - W / 2;
    vista.cy = H / 2 - (T + B) / 2;
    vista.fuori = W / 2 + vista.S * 1.1;
    radice.scale.setScalar(vista.S);
    guide.scale.setScalar(vista.S);
    alone.scale.set(vista.S * 2.6, vista.S * 2.2, 1);
    chiave.position.set(-vista.S, vista.S * 1.4, vista.S * 2);
  }
  gl.onResize(impagina);
  ScrollTrigger.addEventListener('refresh', () => impagina(gl.w, gl.h));

  /* ---------- puntatore ---------- */
  const punt = { x: 0, y: 0, ultimo: -10 };
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    punt.x = (e.clientX / innerWidth) * 2 - 1;
    punt.y = (e.clientY / innerHeight) * 2 - 1;
    punt.ultimo = performance.now() / 1000;
  }, { passive: true });

  /* ---------- bersagli dalla storia dello scroll ---------- */
  const ENTRA = [0.0, 0.24];
  function bersagli(t) {
    const e = reducedMotion ? 1 : liscio(ENTRA[0], ENTRA[1], p);
    const corsa = 1 - Math.pow(1 - liscio(ENTRA[0], ENTRA[0] + (ENTRA[1] - ENTRA[0]) * 0.75, p), 2);
    const gira = reducedMotion ? 1 : liscio(ENTRA[0] + (ENTRA[1] - ENTRA[0]) * 0.25, ENTRA[1], p);
    const S = vista.S;
    let x = lerp(vista.fuori, vista.cx, reducedMotion ? 1 : corsa);
    let y = vista.cy - (1 - e) * S * 0.35;
    // arrivo: di taglio, poi si raddrizza mostrando lo schermo; un mezzo giro in più per il volo
    let ry = lerp(-2.4, vista.stretto ? 0 : -0.2, gira);
    let rx = (1 - gira) * 0.35 + (vista.stretto ? 0.04 : 0.06);
    let rz = (1 - gira) * -0.42;
    let px = punt.x, py = punt.y;
    if (touch || t - punt.ultimo > 2.5) {
      px = reducedMotion ? 0 : Math.sin(t * 0.55) * 0.6;
      py = reducedMotion ? 0 : Math.sin(t * 0.41 + 0.9) * 0.4;
    }
    const k = e * (vista.stretto ? 0.6 : 1);
    ry += px * 0.38 * k;
    rx += py * 0.22 * k;
    x += px * S * 0.04 * e;
    y -= py * S * 0.03 * e;
    M.x.t = x; M.y.t = y; M.rx.t = rx; M.ry.t = ry; M.rz.t = rz;
    return e;
  }
  // prima posa senza molle
  impagina(gl.w, gl.h);
  bersagli(0);
  CHIAVI.forEach((k) => { M[k].x = M[k].t; });

  /* ---------- ciclo ---------- */
  let ultimoW = -1, ultimoH = -1;
  gl.onFrame((t, dt) => {
    const e = bersagli(t);
    let resto = dt;
    while (resto > 1e-6) { const h = Math.min(1 / 240, resto); passo(h); resto -= h; }

    // forma
    const w = Math.max(0.3, M.w.x), h = Math.max(0.3, M.h.x);
    if (Math.abs(w - ultimoW) > 1e-5 || Math.abs(h - ultimoH) > 1e-5) {
      ultimoW = w; ultimoH = h;
      stiraCorpo(w, h);
      const sw = w - CORN * 2, sh = h - CORN * 2;
      stiraSchermo(sw, sh);
      uni.uSize.value.set(sw, sh);
      uni.uS.value = sw / sh;
      camFront.position.y = h / 2 - CORN / 2;
      isola.position.y = sh / 2 - 0.045;
    }
    const m = clamp(M.m.x, 0, 1.2), f = clamp(M.f.x, 0, 1.2);
    const mc = Math.max(0.0001, m);
    collo.visible = piede.visible = m > 0.01;
    collo.scale.y = 0.26 * mc;
    collo.position.set(0, -h / 2 - 0.13 * mc, -0.012);
    piede.scale.set(mc, mc, mc * 0.5);
    piede.position.set(0, -h / 2 - 0.26 * mc - 0.006, -0.012);
    corpoG.position.y = 0.13 * m;
    isola.scale.setScalar(Math.max(0.0001, f));
    camFront.scale.setScalar(Math.max(0.0001, 1 - f));

    radice.position.set(M.x.x, M.y.x, 0);
    radice.rotation.set(M.rx.x, M.ry.x, M.rz.x);

    // guide e alone seguono il centro, senza ruotare
    guide.position.set(M.x.x, M.y.x, -vista.S * 0.12);
    lineeGuida.forEach((l, i) => {
      const on = i === fmt;
      const target = (on ? 0.75 : 0.14) * e;
      l.material.opacity += (target - l.material.opacity) * Math.min(1, dt * 6);
      l.material.color.setHex(on ? 0xff4d2e : 0xf2efe9);
    });
    alone.position.set(M.x.x, M.y.x, -vista.S * 0.7);
    alone.material.opacity = 0.16 * e;

    // luci che girano attorno: il bordo metallico cattura vermiglio e oro, il riflesso scorre sul vetro
    const S = vista.S;
    luceAcc.position.set(M.x.x + Math.cos(t * 0.5) * S * 1.3, M.y.x + Math.sin(t * 0.7) * S * 0.7, S * 0.8);
    luceOro.position.set(M.x.x - Math.cos(t * 0.37 + 1) * S * 1.2, M.y.x + Math.cos(t * 0.5) * S * 0.8, S * 0.9);
    uni.uLuce.value = 0.4 + Math.sin(t * 0.35) * 0.55 + M.ry.x * 0.9 + p * 0.6;

    renderer.render(scene, camera);
  });

  return null;
}
