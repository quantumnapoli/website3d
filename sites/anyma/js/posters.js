// I flyer ufficiali del tour ÆDEN (pagina /tour di anyma.com, letti il 04/12/2026), nell'ordine del sito:
// prima le date in arrivo, poi quelle passate. Nella scena "Posters" orbitano attorno al globo su un anello 3D:
// un'unica InstancedMesh e un unico atlante (media/flyers/atlas.jpg, 6 × 4 celle 3:4), quindi una sola draw call.
import * as THREE from 'three';
import { GLOBE_R } from './field.js';

// date come le scrive il sito ufficiale; href solo per le date con biglietti in vendita
export const POSTERS = [
  { slug: 'abu-dhabi-4-12-2026', city: 'Abu Dhabi', date: '04.12.2026', href: 'https://www.ticketmaster.ae/event/anyma-presents-den-tickets/1331606446' },
  { slug: 'bangkok-05-12-2026', city: 'Bangkok', date: '05.12.2026', href: 'https://www.ticketmelon.com/nc/anymabkk26' },
  { slug: 'paris-12-12-2026', city: 'Paris', date: '12.12.2026', href: 'https://www.livenation.fr/anyma-tickets-adp1512248' },
  { slug: 'sao-paulo-23-12-2026', city: 'São Paulo', date: '23.12.2026', href: 'https://www.eventim.com.br/artist/anyma/' },
  { slug: 'santiago-de-chile-31-12-2026', city: 'Santiago de Chile', date: '31.12.2026', href: 'https://www.puntoticket.com/anyma-2026' },
  { slug: 'tulum-4-01-2027', city: 'Tulum', date: '04.01.2027', href: 'https://zamnatickets.com/anyma-tulum-2027/' },
  { slug: 'bogota-30-01-2027', city: 'Bogotá', date: '30.01.2027', href: 'https://web.tuboleta.com/images/Eventos/Anyma-Presenta-Aeden-Bogota/index.html' },
  { slug: 'giza-19-26-03-2027', city: 'Pyramids of Giza', date: '19 + 26.03.2027', href: 'https://www.anyma.com/giza' },
  { slug: 'munich-19-06-20-06-2027', city: 'Munich', date: '19 + 20.06.2027', href: 'https://www.anyma.com/munich' },
  { slug: 'mumbai-22-11-2026', city: 'Mumbai', date: '22.11.2026' },
  { slug: 'athens-31-10-2026', city: 'Athens', date: '31.10.2026' },
  { slug: 'sydney-17-10-2026', city: 'Sydney', date: '17.10.2026' },
  { slug: 'madrid-26-09-2025', city: 'Madrid', date: '26.09.2025' },
  { slug: 'milan-19-09-2026', city: 'Milan', date: '19.09.2026' },
  { slug: 'vancouver-29-08-2026', city: 'Vancouver', date: '29.08.2026' },
  { slug: 'mexico-city-22-08-2026', city: 'Mexico City', date: '22.08.2026' },
  { slug: 'gdansk-07-08-08-2026', city: 'Gdańsk', date: '07 + 08.08.2026' },
  { slug: 'london-27-06-2026', city: 'London', date: '27.06.2026' },
  { slug: 'london-28-06-2026', city: 'London', date: '28.06.2026' },
  { slug: 'brussels-06-06-2026', city: 'Brussels', date: '06.06.2026' },
  { slug: 'shanghai-02-05-2026', city: 'Shanghai', date: '02.05.2026' },
  { slug: 'unvrs-june', city: '[UNVRS] Ibiza', date: 'June – September 2026' },
];

const COLS = 6, ROWS = 4;
export const RING_R = 7.6;
const CW = 2.2, CH = CW * 4 / 3;

export function createPosters({ url = 'media/flyers/atlas.jpg' } = {}) {
  const N = POSTERS.length;
  const group = new THREE.Group();
  const ring = new THREE.Group();
  group.add(ring);

  const u = {
    uAtlas: { value: null }, uReady: { value: 0 }, uHot: { value: -1 }, uHotK: { value: 0 }, uTime: { value: 0 },
    uBlue: { value: new THREE.Color('#2bb2fc') },
  };
  const geo = new THREE.PlaneGeometry(CW, CH, 1, 1);
  const idx = new Float32Array(N);
  for (let i = 0; i < N; i++) idx[i] = i;
  geo.setAttribute('aIdx', new THREE.InstancedBufferAttribute(idx, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.DoubleSide,
    vertexShader: /* glsl */`
      attribute float aIdx;
      uniform float uHot, uHotK, uTime;
      varying vec2 vUv;
      varying float vIdx, vLit, vHot;
      void main(){
        vUv = uv; vIdx = aIdx;
        float hot = (abs(aIdx - uHot) < 0.5 ? 1.0 : 0.0) * uHotK;
        vHot = hot;
        vec3 p = position * (1.0 + 0.08 * hot);
        // la carta scelta si stacca dall'anello verso chi guarda e ondeggia appena
        p.z += hot * (0.35 + 0.05 * sin(uTime * 2.0 + p.y));
        vec4 wp = modelMatrix * instanceMatrix * vec4(p, 1.0);
        // luce: piena per le carte rivolte alla camera, più scure quelle di lato e dietro
        vec3 n = normalize(mat3(modelMatrix * instanceMatrix) * vec3(0.0, 0.0, 1.0));
        vLit = dot(n, normalize(cameraPosition - wp.xyz));
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uAtlas;
      uniform float uReady;
      uniform vec3 uBlue;
      varying vec2 vUv;
      varying float vIdx, vLit, vHot;
      void main(){
        // l'indice arriva interpolato (5.9999 invece di 6): si arrotonda, o la carta salta di riga a pixel alterni
        float id = floor(vIdx + 0.5);
        vec2 cell = vec2(id - ${COLS}.0 * floor(id / ${COLS}.0 + 0.001), floor(id / ${COLS}.0 + 0.001));
        float edge = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y) * 0.75);
        vec3 col;
        if (gl_FrontFacing) {
          vec2 auv = vec2((cell.x + vUv.x) / ${COLS}.0, 1.0 - (cell.y + 1.0 - vUv.y) / ${ROWS}.0);
          vec3 img = texture2D(uAtlas, auv).rgb;
          // finché l'atlante non è arrivato: una lastra blu notte con il bordo acceso
          col = mix(vec3(0.02, 0.05, 0.1), img, uReady);
          col *= mix(0.22, 1.0, smoothstep(-0.1, 0.75, vLit));
        } else {
          // retro: vetro scuro con una trama di righe, come il retro di uno schermo LED
          col = vec3(0.015, 0.03, 0.06) + uBlue * 0.05 * step(0.5, fract(vUv.y * 60.0));
        }
        // filo di luce sul bordo; sulla carta scelta diventa blu e più largo
        float rim = smoothstep(0.012 + 0.01 * vHot, 0.0, edge);
        col = mix(col, mix(vec3(0.75, 0.85, 0.95), uBlue * 1.4, vHot), rim * (0.35 + 0.65 * vHot));
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, N);
  mesh.frustumCulled = false;
  ring.add(mesh);

  // atlante: si carica solo quando la scena si avvicina (load())
  let loading = false;
  const load = () => {
    if (loading) return;
    loading = true;
    new THREE.TextureLoader().load(url, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      u.uAtlas.value = tex;
      const t0 = performance.now();
      const fade = () => { u.uReady.value = Math.min(1, (performance.now() - t0) / 700); if (u.uReady.value < 1) requestAnimationFrame(fade); };
      fade();
    });
  };

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), scl = new THREE.Vector3(), yAx = new THREE.Vector3(0, 1, 0);
  let lastVis = -1;
  /**
   * vis 0..1: le carte escono dal globo una dopo l'altra e si dispongono sull'anello.
   * turn: indice (anche frazionario) della carta portata davanti alla camera.
   */
  function update({ vis, turn, t, hot, hotK }) {
    group.visible = vis > 0.002;
    if (!group.visible) return;
    ring.rotation.y = -turn * (Math.PI * 2 / N);
    u.uTime.value = t;
    u.uHot.value = hot;
    u.uHotK.value = hotK;
    if (Math.abs(vis - lastVis) < 1e-4) return;
    lastVis = vis;
    for (let i = 0; i < N; i++) {
      // ordine d'uscita: prima la carta davanti, poi le altre a ventaglio
      const d = Math.min(i, N - i) / (N / 2);
      const k = THREE.MathUtils.clamp(vis * 1.7 - d * 0.7, 0, 1);
      const e = 1 - Math.pow(1 - k, 3);
      const a = (i / N) * Math.PI * 2;
      const r = THREE.MathUtils.lerp(GLOBE_R * 0.7, RING_R, e);
      pos.set(Math.sin(a) * r, (1 - e) * (i % 2 ? 1.2 : -1.2), Math.cos(a) * r);
      q.setFromAxisAngle(yAx, a + (1 - e) * 1.4);
      scl.setScalar(Math.max(0.0001, e));
      m4.compose(pos, q, scl);
      mesh.setMatrixAt(i, m4);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  const ray = new THREE.Raycaster();
  /** Indice della carta sotto il puntatore (coordinate normalizzate), o -1. Solo carte girate verso la camera. */
  function pick(ndc, camera) {
    if (!group.visible || lastVis < 0.6) return -1;
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObject(mesh, false);
    for (const h of hits) {
      if (h.instanceId == null) continue;
      if (h.face && h.face.normal) {
        mesh.getMatrixAt(h.instanceId, m4);
        const n = h.face.normal.clone().transformDirection(m4).transformDirection(ring.matrixWorld);
        if (n.dot(ray.ray.direction) > 0) continue; // retro
      }
      return h.instanceId;
    }
    return -1;
  }

  return { group, ring, update, pick, load, count: N };
}
