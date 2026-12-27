// TEATRO CORVINO — il palcoscenico: sipario, quattro scenografie su più piani, luci, sala con le poltrone.
import * as THREE from 'three';
import { creaSipario } from './sipario.js';
import { FILE } from './posti.js';
import { clamp, lerp, span, ease } from './_shared/engine/flat/index.js';

const C = (c) => new THREE.Color(c), TAU = Math.PI * 2;
// colori di ogni allestimento: fondale (basso, alto), pavimento, faro
export const TINTE = [
  { basso: '#ff8a3c', alto: '#f0301f', terra: '#ff9ac4', key: '#fff1dc' },
  { basso: '#5ce0cf', alto: '#0a9aa6', terra: '#ff3f86', key: '#fff6ea' },
  { basso: '#ffd9c2', alto: '#ff8f8a', terra: '#ffcf2e', key: '#fff4e2' },
  { basso: '#e6d2ff', alto: '#a78bff', terra: '#12784c', key: '#fdf6ff' },
];

/* fibra del legno dipinto a rullo: una sola trama in scala di grigi, moltiplicata per il colore */
function tramaPittura() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#e9e9e9'; x.fillRect(0, 0, 512, 512);
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 900; i++) { const v = 205 + r() * 50, h = 2 + r() * 9; x.globalAlpha = 0.1; x.fillStyle = `rgb(${v},${v},${v})`; const px = r() * 560 - 40, py = r() * 512; x.fillRect(px, py, 40 + r() * 240, h); }
  x.globalAlpha = 0.07; for (let i = 0; i < 2600; i++) { x.fillStyle = r() > 0.5 ? '#fff' : '#777'; x.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.22, 0.22); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export async function creaScena(canvas, { mobile, font, foto }) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 1, 0.1, 90); scene.background = C('#120b1e');
  const trama = tramaPittura();
  const tl = new THREE.TextureLoader(), carica = async (n) => { const t = await tl.loadAsync(foto + n); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const [tCorvo, tAttore, tDanza] = await Promise.all([carica('corvo.webp'), carica('attore.webp'), carica('danza.webp')]);

  /* ---------- luci ---------- */
  const amb = new THREE.HemisphereLight('#ffffff', '#c9b8ff', 1.35); scene.add(amb);
  const key = new THREE.SpotLight('#fff1dc', 620, 44, 0.78, 0.6, 1.6); key.position.set(-6.5, 10.5, 9.5); key.target.position.set(0.5, 0.9, -2.5); key.castShadow = true;
  key.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03; key.shadow.radius = 5; key.shadow.camera.near = 4; key.shadow.camera.far = 34; scene.add(key, key.target);
  const faro = new THREE.SpotLight('#ffffff', 0, 40, 0.13, 0.35, 1.2); faro.position.set(1.5, 7.5, 15); scene.add(faro, faro.target);
  const latoS = new THREE.PointLight('#ff3f86', 60, 16, 1.7), latoD = new THREE.PointLight('#2f5bff', 60, 16, 1.7); latoS.position.set(-9, 4, -3); latoD.position.set(9, 4, -6); scene.add(latoS, latoD);

  /* ---------- fondale e pavimento ---------- */
  const ciclo = new THREE.Mesh(new THREE.PlaneGeometry(46, 26), new THREE.ShaderMaterial({
    uniforms: { a: { value: C(TINTE[0].basso) }, b: { value: C(TINTE[0].alto) }, a2: { value: C(TINTE[1].basso) }, b2: { value: C(TINTE[1].alto) }, cala: { value: 0 }, k: { value: 1 } }, depthWrite: true,
    vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 a, b, a2, b2; uniform float k, cala; varying vec2 u; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); }
      void main(){ float y = (u.y - .5) * 26. + 5.; float t = smoothstep(-.4, 8.5, y); float x = (u.x - .5) * 46., L = 17.5 - cala * 18.2, giu = step(L, y); vec3 A = mix(a, a2, giu); vec3 c = mix(A, mix(b, b2, giu), t); c *= 1. - (1. - giu) * .38 * exp(-(L - y) * 1.4) * step(.001, cala); c = mix(c, vec3(.62, .36, .16), step(abs(y - L - .06), .06) * step(.001, cala) * step(cala, .999));
        c += A * .16 * exp(-y * .75) * (1. + .35 * sin(x * 1.9)); c *= 1. - .3 * smoothstep(6., 16., abs(x)); c += (h(gl_FragCoord.xy) - .5) * .012; gl_FragColor = vec4(c * k, 1.);
        #include <colorspace_fragment>
      }`,
  })); ciclo.position.set(0, 5, -12); scene.add(ciclo);
  const terraM = new THREE.MeshStandardMaterial({ color: TINTE[0].terra, roughness: 0.62, metalness: 0, map: (() => { const t = trama.clone(); t.repeat.set(9, 5); t.needsUpdate = true; return t; })() });
  const terra = new THREE.Mesh(new THREE.PlaneGeometry(46, 40), terraM); terra.rotation.x = -Math.PI / 2; terra.position.set(0, 0, 7.6); terra.receiveShadow = true; scene.add(terra);
  const alfaTex = (dis, w = 256, h = 256) => { const c = document.createElement('canvas'); c.width = w; c.height = h; dis(c.getContext('2d'), w, h); return new THREE.CanvasTexture(c); };
  const macchia = alfaTex((x) => { const g = x.createRadialGradient(128, 128, 4, 128, 128, 126); g.addColorStop(0, 'rgba(20,5,30,.85)'); g.addColorStop(0.45, 'rgba(20,5,30,.42)'); g.addColorStop(1, 'rgba(20,5,30,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); });
  const ombra = (w, d, op = 0.7) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: macchia, transparent: true, opacity: op, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.012; m.renderOrder = 1; return m; };
  // buio in fondo al palco e sotto il sipario
  const fascia = alfaTex((x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(30,5,40,0)'); g.addColorStop(0.5, 'rgba(30,5,40,.75)'); g.addColorStop(1, 'rgba(30,5,40,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }, 8, 256);
  const sottoSip = new THREE.Mesh(new THREE.PlaneGeometry(46, 2.6), new THREE.MeshBasicMaterial({ map: fascia, transparent: true, depthWrite: false })); sottoSip.rotation.x = -Math.PI / 2; sottoSip.position.set(0, 0.014, 0.1); scene.add(sottoSip);
  // riflesso del sipario sul linoleum
  const rifl = new THREE.Mesh(new THREE.PlaneGeometry(46, 4.6), new THREE.MeshBasicMaterial({ map: alfaTex((x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }, 8, 128), color: '#2a2bd8', transparent: true, depthWrite: false })); rifl.rotation.x = -Math.PI / 2; rifl.position.set(0, 0.01, 2.4); scene.add(rifl);

  /* ---------- pezzi di scena ---------- */
  const materiali = new Map();
  const pittura = (c) => { if (!materiali.has(c)) materiali.set(c, [new THREE.MeshStandardMaterial({ color: c, map: trama, roughness: 0.92 }), new THREE.MeshStandardMaterial({ color: C(c).lerp(C('#f3d9b0'), 0.45), roughness: 0.9 })]); return materiali.get(c); };
  const estrudi = (forma, colore, s = 0.09) => { const g = new THREE.ExtrudeGeometry(forma, { depth: s, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 28 }), m = new THREE.Mesh(g, pittura(colore)); m.castShadow = m.receiveShadow = true; return m; };
  const pezzi = [];
  /** via: 'su' sale in graticcia, 'sx'/'dx' scorre in quinta. fune: ascisse delle funi (solo pezzi appesi). */
  function pezzo(show, via, x, y, z, figli, { fune, cima = 0, ritardo = 0, dondola = 0.5 } = {}) {
    const g = new THREE.Group(), dentro = new THREE.Group(); g.position.set(x, y, z); g.add(dentro); figli.forEach((f) => dentro.add(f));
    if (fune) for (const fx of fune) { const c = new THREE.Mesh(funeG, funeM); c.position.set(fx, cima + 8, 0.05); dentro.add(c); }
    scene.add(g); const p = { show, via, g, dentro, x, y, z, ritardo, dondola, k: -1, q: 0, vq: 0, ultimo: 0 }; pezzi.push(p); return p;
  }
  const funeG = new THREE.CylinderGeometry(0.014, 0.014, 16, 5), funeM = new THREE.MeshBasicMaterial({ color: '#2a1730' });
  const forma = (f) => { const s = new THREE.Shape(); f(s); return s; }, cerchio = (r, x = 0, y = 0) => forma((s) => s.absarc(x, y, r, 0, TAU));
  const morbida = (punti, chiusa = true) => { const c = new THREE.SplineCurve(punti.map((p) => new THREE.Vector2(...p))); return new THREE.Shape(c.getPoints(punti.length * 9)); };
  const rett = (w, h, r = 0.08, x = -w / 2, y = 0) => forma((s) => { s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); });
  const su = (m, z, x = 0, y = 0) => { m.position.set(x, y, z); return m; };

  /* persone e corvo: fotografie vere, appoggiate a terra, con la loro ombra */
  function figura(tex, alt, rapporto, { fronte = 1, piede = 0.5 } = {}) {
    const w = alt * rapporto, g = new THREE.Group(), geo = new THREE.PlaneGeometry(w, alt); geo.translate(w * (0.5 - piede), alt / 2, 0); if (fronte < 0) geo.scale(-1, 1, 1);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, alphaTest: 0.02, depthWrite: false })); m.renderOrder = 5;
    const o = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, colorWrite: false, depthWrite: false })); o.castShadow = true; o.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.45, side: THREE.DoubleSide });
    g.add(m, o); g.userData.m = m; return g;
  }

  /* 0 — Piove in salotto */
  { const s = 0, nuvola = (k) => forma((q) => { q.moveTo(-1.5 * k, 0); q.bezierCurveTo(-2.3 * k, 0, -2.3 * k, 1.05 * k, -1.45 * k, 1.0 * k); q.bezierCurveTo(-1.35 * k, 1.85 * k, -0.2 * k, 1.95 * k, 0.05 * k, 1.35 * k); q.bezierCurveTo(0.65 * k, 1.8 * k, 1.5 * k, 1.35 * k, 1.35 * k, 0.8 * k); q.bezierCurveTo(2.2 * k, 0.8 * k, 2.1 * k, 0, 1.4 * k, 0); q.closePath(); });
    const parete = rett(8.6, 5.3, 0.05); const buco = rett(2.1, 2.3, 0.04, -3.3, 2.05); parete.holes.push(buco);
    const righe = Array.from({ length: 8 }, (_, i) => su(estrudi(rett(0.17, 5.3, 0.02), '#ff9d00', 0.012), 0.1, i < 4 ? [-3.75, -0.7, 0.36, 1.42][i] : [2.48, 3.54, -3.75, 3.95][i - 4]));
    pezzo(s, 'dx', 1.1, 0, -8.6, [estrudi(parete, '#ffc21a'), ...righe, su(estrudi(rett(8.6, 0.34, 0.02), '#f0301f', 0.05), 0.1), su(estrudi(forma((q) => { q.moveTo(-3.45, 1.9); q.lineTo(-1.05, 1.9); q.lineTo(-1.05, 4.5); q.lineTo(-3.45, 4.5); q.closePath(); const h = new THREE.Path(); h.moveTo(-3.25, 2.1); h.lineTo(-3.25, 4.3); h.lineTo(-2.32, 4.3); h.lineTo(-2.32, 2.1); h.closePath(); const j = new THREE.Path(); j.moveTo(-2.18, 2.1); j.lineTo(-2.18, 4.3); j.lineTo(-1.25, 4.3); j.lineTo(-1.25, 2.1); j.closePath(); q.holes.push(h, j); }), '#fff3e2', 0.06), 0.1)], { ritardo: 0.05 });
    pezzo(s, 'su', 5.9, 0, -7.3, [estrudi(rett(1.9, 3.9, 0.95), '#1c2fe0'), su(estrudi(cerchio(0.09, 0.62, 1.8), '#ffc21a', 0.05), 0.1)], { fune: [-0.5, 0.5], cima: 3.8, ritardo: 0.12 });
    // divano e lampada
    const div = forma((q) => { q.moveTo(-1.9, 0.18); q.lineTo(1.9, 0.18); q.bezierCurveTo(2.25, 0.2, 2.25, 1.35, 1.85, 1.35); q.bezierCurveTo(1.6, 1.35, 1.55, 1.2, 1.5, 1.05); q.bezierCurveTo(1.5, 2.0, 1.1, 2.05, 0, 2.05); q.bezierCurveTo(-1.1, 2.05, -1.5, 2.0, -1.5, 1.05); q.bezierCurveTo(-1.55, 1.2, -1.6, 1.35, -1.85, 1.35); q.bezierCurveTo(-2.25, 1.35, -2.25, 0.2, -1.9, 0.18); });
    pezzo(s, 'sx', -4.3, 0, -6.2, [estrudi(div, '#e8327c', 0.12), su(estrudi(rett(2.9, 0.42, 0.18), '#ff7fb2', 0.1), 0.14, 0, 0.66), su(estrudi(rett(0.16, 0.2, 0.02), '#5a1030'), 0.02, -1.5), su(estrudi(rett(0.16, 0.2, 0.02), '#5a1030'), 0.02, 1.5)], { ritardo: 0.1 });
    pezzo(s, 'su', -6.2, 3.6, -5.4, [estrudi(forma((q) => { q.moveTo(-1.05, 0); q.lineTo(1.05, 0); q.lineTo(0.55, 1.25); q.lineTo(-0.55, 1.25); q.closePath(); }), '#0fa3a0'), su(estrudi(cerchio(0.3, 0, -0.08), '#fff0b8'), -0.1)], { fune: [0], cima: 1.2, dondola: 1.3 });
    // nuvole e pioggia di filo azzurro
    const gocce = []; const fili = (n, w, l, sem) => { const g = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.011, 0.011, 1, 4), new THREE.MeshBasicMaterial({ color: '#e9fbff' }), n), p = new THREE.InstancedMesh(goccia, pittura('#2a49ff')[0], n * 3), M = new THREE.Matrix4(), Q = new THREE.Quaternion(); let k = 0; p.castShadow = true;
      for (let i = 0; i < n; i++) { const x = -w / 2 + (w * (i + 0.5)) / n, L = l * (0.62 + 0.38 * Math.abs(Math.sin(i * 2.3 + sem))), z = Math.sin(i * 5.1 + sem) * 0.35; M.compose(new THREE.Vector3(x, -L / 2, z), Q, new THREE.Vector3(1, L, 1)); g.setMatrixAt(i, M); for (let j = 0; j < 3; j++) { const v = 0.8 + 0.3 * Math.sin(i * 3 + j * 7); M.compose(new THREE.Vector3(x, -L * [1, 0.66, 0.31][j] - 0.05, z), Q, new THREE.Vector3(v, v, 1)); p.setMatrixAt(k++, M); } } return [g, p]; };
    const goccia = new THREE.ExtrudeGeometry(forma((q) => { q.moveTo(0, 0.24); q.bezierCurveTo(0.03, 0.08, 0.13, 0.02, 0.13, -0.09); q.bezierCurveTo(0.13, -0.26, -0.13, -0.26, -0.13, -0.09); q.bezierCurveTo(-0.13, 0.02, -0.03, 0.08, 0, 0.24); }), { depth: 0.05, bevelEnabled: false, curveSegments: 10 }); void gocce;
    pezzo(s, 'su', 1.3, 5.75, -4.4, [estrudi(nuvola(1.15), '#ffffff'), ...fili(11, 4.2, 1.9, 1)], { fune: [-1.2, 1.2], cima: 0.8, dondola: 0.8, ritardo: 0.04 });
    pezzo(s, 'su', -3.4, 6.0, -7.0, [estrudi(nuvola(0.95), '#bfe9ff'), ...fili(8, 3.3, 3.2, 4)], { fune: [-0.9, 0.9], cima: 0.7, ritardo: 0.14 });
    pezzo(s, 'su', 6.2, 5.9, -5.4, [estrudi(nuvola(0.8), '#8fd6ff'), ...fili(7, 2.7, 1.5, 9)], { fune: [-0.8, 0.8], cima: 0.6, ritardo: 0.2 });
    const att = figura(tAttore, 4.15, 1015 / 1500); pezzo(s, 'dx', 1.45, 0, -3.1, [att, su(ombra(3.3, 1.1, 0.8), 0.1, 0, 0.012)], { ritardo: 0.02 });
  }

  /* 1 — Giallo a mezz'aria */
  { const s = 1, mezzo = (r) => forma((q) => { q.absarc(0, 0, r, 0, Math.PI); q.closePath(); }), arco = (r, sp) => forma((q) => { q.absarc(0, 0, r, 0, Math.PI, false); q.lineTo(-r + sp, 0); q.absarc(0, 0, r - sp, Math.PI, 0, true); q.closePath(); }), anello = (r, sp) => { const q = cerchio(r); const h = new THREE.Path(); h.absarc(0, 0, r - sp, 0, TAU, true); q.holes.push(h); return q; };
    pezzo(s, 'su', 0.4, 4.0, -9.6, [estrudi(cerchio(3.55), '#ff3f86')], { fune: [-1.6, 1.6], cima: 3.1, dondola: 0.4 });
    pezzo(s, 'su', -5.6, 5.4, -7.6, [estrudi(cerchio(1.75), '#1c2fe0'), su(estrudi(mezzo(1.05), '#ffffff', 0.04), 0.1, 0, -0.35)], { fune: [0], cima: 1.7, dondola: 1.2, ritardo: 0.08 });
    pezzo(s, 'su', 5.7, 5.9, -6.2, [estrudi(anello(1.5, 0.52), '#ff6a1f'), su(estrudi(cerchio(0.42), '#7a1fd0'), 0)], { fune: [0], cima: 1.45, dondola: 1.5, ritardo: 0.14 });
    pezzo(s, 'su', 3.5, 7.3, -4.4, [estrudi(cerchio(0.62), '#ffffff')], { fune: [0], cima: 0.6, dondola: 1.8, ritardo: 0.2 });
    pezzo(s, 'su', -3.2, 7.2, -4.9, [estrudi(mezzo(0.95), '#ff6a1f')], { fune: [-0.5, 0.5], cima: 0.6, dondola: 1.4, ritardo: 0.17 });
    pezzo(s, 'sx', -5.2, 0, -5.2, [estrudi(arco(1.95, 0.72), '#ff5a2a', 0.14), su(estrudi(arco(1.1, 0.5), '#ffffff', 0.12), 0.04)], { ritardo: 0.06 });
    pezzo(s, 'dx', 5.6, 0, -4.6, [estrudi(mezzo(1.5), '#7a1fd0', 0.14), su(estrudi(mezzo(0.72), '#5ce0cf', 0.06), 0.16)], { ritardo: 0.1 });
    pezzo(s, 'sx', -7.6, 0, -7.2, [estrudi(rett(1.3, 6.4, 0.65), '#7a1fd0'), su(estrudi(cerchio(0.36, 0, 5.4), '#ff9ac4', 0.05), 0.1)], { ritardo: 0.02 });
    pezzo(s, 'dx', 7.7, 0, -7.9, [estrudi(rett(1.5, 5.2, 0.75), '#ffffff')], { ritardo: 0.04 });
    pezzo(s, 'sx', 0.9, 0, -3.0, [figura(tDanza, 5.3, 1191 / 1600, { piede: 0.36 }), su(ombra(1.5, 0.6, 0.9), 0.05, 0, 0.012)], { ritardo: 0.0 });
  }

  /* 2 — Il corvo va al mare */
  const onde = [];
  { const s = 2, onda = (n, l, a, h) => forma((q) => { const L = n * l; q.moveTo(-L / 2, -1.2); q.lineTo(-L / 2, h); for (let i = 0; i < n; i++) { const x = -L / 2 + i * l; q.bezierCurveTo(x + l * 0.3, h + a * 0.1, x + l * 0.48, h + a * 1.05, x + l * 0.74, h + a); q.bezierCurveTo(x + l * 0.93, h + a * 0.92, x + l * 0.95, h + a * 0.45, x + l * 0.78, h + a * 0.4); q.bezierCurveTo(x + l * 0.8, h - a * 0.02, x + l * 0.94, h, x + l, h); } q.lineTo(L / 2, -1.2); q.closePath(); });
    pezzo(s, 'su', 4.2, 5.2, -10.2, [estrudi(cerchio(2.3), '#ffcf2e'), ...Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * TAU, m = estrudi(forma((q) => { q.moveTo(-0.3, 2.55); q.lineTo(0.3, 2.55); q.lineTo(0, 3.5); q.closePath(); }), '#ff6a1f'); m.rotation.z = a; return m; })], { fune: [-1, 1], cima: 2, dondola: 0.5 });
    const file = [['#0b2a9a', 5, 3.4, 0.95, 1.95, -9.2], ['#1c2fe0', 6, 2.9, 0.85, 1.45, -7.8], ['#0fa3b8', 7, 2.6, 0.75, 1.02, -6.2], ['#5fdccf', 8, 2.3, 0.62, 0.62, -3.6], ['#ffffff', 9, 2.0, 0.42, 0.22, -2.5]];
    file.forEach(([c, n, l, a, h, z], i) => { const p = pezzo(s, i % 2 ? 'dx' : 'sx', 0, 0, z, [estrudi(onda(n + 2, l, a, h), c, 0.1)], { ritardo: 0.03 * i, dondola: 0 }); p.onda = i; onde.push(p); });
    const scafo = forma((q) => { q.moveTo(-2.4, 1.15); q.bezierCurveTo(-2.1, 0.1, -1.5, -0.35, -0.9, -0.4); q.lineTo(1.2, -0.4); q.bezierCurveTo(1.9, -0.35, 2.5, 0.35, 2.85, 1.35); q.bezierCurveTo(1.4, 0.95, -0.9, 0.85, -2.4, 1.15); });
    const barca = pezzo(s, 'dx', 0.1, 1.05, -4.9, [estrudi(scafo, '#f0301f', 0.14), su(estrudi(forma((q) => { q.moveTo(-2.05, 0.62); q.bezierCurveTo(-0.5, 0.42, 1.2, 0.45, 2.35, 0.72); q.lineTo(2.2, 0.45); q.bezierCurveTo(1.1, 0.2, -0.5, 0.18, -1.9, 0.38); q.closePath(); }), '#ffffff', 0.03), 0.15), su(estrudi(rett(0.13, 4.6, 0.05), '#8a3a1c'), -0.12, 1.55, 0.5), su(estrudi(forma((q) => { q.moveTo(0.1, 1.5); q.bezierCurveTo(1.6, 1.7, 2.2, 2.0, 2.3, 2.25); q.bezierCurveTo(1.7, 3.6, 0.9, 4.5, 0.1, 5.0); q.closePath(); }), '#ff9ac4'), -0.1, 1.6), su(figura(tCorvo, 2.65, 1478 / 1300, { fronte: -1, piede: 0.42 }), 0.06, -0.55, 0.93)], { ritardo: 0.1, dondola: 0 }); barca.barca = true;
    // gabbiani e coda di balena
    const gabb = () => forma((q) => { q.moveTo(-0.9, 0.25); q.bezierCurveTo(-0.6, 0.62, -0.25, 0.5, 0, 0.12); q.bezierCurveTo(0.25, 0.5, 0.6, 0.62, 0.9, 0.25); q.bezierCurveTo(0.55, 0.42, 0.28, 0.25, 0, -0.2); q.bezierCurveTo(-0.28, 0.25, -0.55, 0.42, -0.9, 0.25); });
    pezzo(s, 'su', -5.4, 6.0, -5.6, [estrudi(gabb(), '#ffffff')], { fune: [0], cima: 0.2, dondola: 2 }); pezzo(s, 'su', -3.1, 7.1, -7.4, [estrudi(gabb(), '#ffffff')], { fune: [0], cima: 0.2, dondola: 1.6, ritardo: 0.1 });
    pezzo(s, 'su', -0.6, 6.7, -8.6, [estrudi(gabb(), '#1c2fe0')], { fune: [0], cima: 0.2, dondola: 1.8, ritardo: 0.16 });
    const coda = pezzo(s, 'sx', -5.6, 0, -7.0, [estrudi(forma((q) => { q.moveTo(-0.55, -0.5); q.bezierCurveTo(-0.4, 1.4, -0.3, 2.1, -0.3, 2.5); q.bezierCurveTo(-1.2, 2.5, -2.0, 3.0, -2.2, 3.9); q.bezierCurveTo(-1.3, 3.9, -0.4, 3.7, 0, 3.1); q.bezierCurveTo(0.4, 3.7, 1.3, 3.9, 2.2, 3.9); q.bezierCurveTo(2.0, 3.0, 1.2, 2.5, 0.3, 2.5); q.bezierCurveTo(0.3, 2.1, 0.4, 1.4, 0.55, -0.5); q.closePath(); }), '#7a1fd0')], { ritardo: 0.05, dondola: 0 }); coda.coda = true;
  }

  /* 3 — Il bosco a testa in giù */
  { const s = 3, chioma = (n, r, k) => forma((c) => { const P = (a, q) => [Math.cos(a) * q, Math.sin(a) * q * k], m = (i) => 1 + 0.07 * Math.sin(i * 4.1 + n); c.moveTo(...P(0, r * 0.93)); for (let i = 0; i < n; i++) { const a = (i / n) * TAU, b = ((i + 1) / n) * TAU, e = (b - a) * 0.12; c.bezierCurveTo(...P(a - e, r * 1.24 * m(i)), ...P(b + e, r * 1.24 * m(i)), ...P(b, r * 0.93)); } });
    const tronco = (h, w) => forma((q) => { q.moveTo(-w / 2, 0); q.bezierCurveTo(-w * 0.35, h * 0.4, -w * 0.5, h * 0.7, -w * 0.9, h); q.lineTo(w * 0.9, h); q.bezierCurveTo(w * 0.5, h * 0.7, w * 0.35, h * 0.4, w / 2, 0); q.closePath(); });
    const foglia = (l, w) => forma((q) => { q.moveTo(0, 0); q.bezierCurveTo(w, -l * 0.3, w * 0.8, -l * 0.8, 0, -l); q.bezierCurveTo(-w * 0.8, -l * 0.8, -w, -l * 0.3, 0, 0); });
    const albero = (x, y, z, r, c1, c2, ct, r2) => { const f = [su(estrudi(tronco(7, r * 0.42), ct, 0.12), -0.06, 0, r * 0.5), estrudi(chioma(11, r, 0.86), c1), su(estrudi(chioma(8, r * 0.55, 0.8), c2, 0.05), 0.12, r * 0.12, -r * 0.1)]; for (let i = 0; i < 5; i++) { const m = su(estrudi(foglia(r * 0.42, r * 0.13), i % 2 ? c1 : c2, 0.03), 0.18, (i - 2) * r * 0.36, -r * (0.55 + 0.2 * Math.cos(i * 2))); m.rotation.z = (i - 2) * 0.22; f.push(m); } return pezzo(s, 'su', x, y, z, f, { dondola: 0.7, ritardo: r2 }); };
    albero(-4.7, 5.0, -5.2, 2.0, '#12784c', '#7ee05a', '#ff6a1f', 0); albero(3.9, 5.75, -4.4, 1.6, '#e8327c', '#ff9ac4', '#1c2fe0', 0.08); albero(0.4, 6.3, -7.6, 1.9, '#0fa3a0', '#c8f25a', '#f0301f', 0.14); albero(7.4, 4.9, -7.8, 1.9, '#12784c', '#ffcf2e', '#7a1fd0', 0.05); albero(-8.3, 5.6, -8.4, 1.8, '#1c2fe0', '#5ce0cf', '#ff6a1f', 0.1);
    pezzo(s, 'sx', 0.9, 0, -9.9, [estrudi(forma((q) => { q.absarc(0, 0, 3.7, 0, Math.PI); q.closePath(); }), '#fff3e2'), su(estrudi(cerchio(0.42, -1.4, 1.5), '#f0dcc4', 0.03), 0.1), su(estrudi(cerchio(0.26, 0.9, 2.4), '#f0dcc4', 0.03), 0.1), su(estrudi(cerchio(0.6, 1.5, 0.9), '#f0dcc4', 0.03), 0.1)], { dondola: 0 });
    const fungo = (k, a, b) => [estrudi(forma((q) => { q.moveTo(-0.28 * k, 0); q.bezierCurveTo(-0.18 * k, 0.6 * k, -0.2 * k, 0.9 * k, -0.24 * k, 1.3 * k); q.lineTo(0.24 * k, 1.3 * k); q.bezierCurveTo(0.2 * k, 0.9 * k, 0.18 * k, 0.6 * k, 0.28 * k, 0); q.closePath(); }), '#fff3e2'), su(estrudi(forma((q) => { q.moveTo(-1.05 * k, 1.2 * k); q.bezierCurveTo(-1.0 * k, 2.5 * k, 1.0 * k, 2.5 * k, 1.05 * k, 1.2 * k); q.quadraticCurveTo(0, 1.42 * k, -1.05 * k, 1.2 * k); }), a), 0.08), ...[[-0.5, 1.72, 0.14], [0.1, 1.95, 0.19], [0.55, 1.6, 0.12]].map(([x, y, r]) => su(estrudi(cerchio(r * k, x * k, y * k), b, 0.03), 0.18))];
    pezzo(s, 'sx', -1.9, 0, -3.7, fungo(1.0, '#f0301f', '#ffffff'), { ritardo: 0.06 }); pezzo(s, 'dx', 5.9, 0, -5.3, fungo(1.45, '#ff6a1f', '#ffcf2e'), { ritardo: 0.1 }); pezzo(s, 'sx', -6.6, 0, -6.3, fungo(1.7, '#7a1fd0', '#ff9ac4'), { ritardo: 0.03 });
    // scala per salire... all'ingiù
    const scala = [su(estrudi(rett(0.13, 4.4, 0.04), '#ffcf2e'), 0, -0.42), su(estrudi(rett(0.13, 4.4, 0.04), '#ffcf2e'), 0, 0.42), ...Array.from({ length: 8 }, (_, i) => su(estrudi(rett(0.92, 0.1, 0.03), '#ffcf2e', 0.05), 0.02, 0, 0.35 + i * 0.52))], sc = pezzo(s, 'dx', 1.5, 0, -4.0, scala, { ritardo: 0.12, dondola: 0 }); sc.dentro.rotation.z = -0.13;
  }

  /* fasci di luce nella foschia */
  const fasci = [-6, -1.5, 3.4, 7].map((x, i) => { const g = new THREE.CylinderGeometry(0.16, 1.9, 13, 40, 1, true); g.translate(0, -6.5, 0); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c: { value: C('#ffffff') }, k: { value: 0 }, t: { value: 0 } },
    vertexShader: 'varying vec3 n, v; varying float y; void main(){ y = uv.y; vec4 p = modelViewMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform vec3 c; uniform float k, t; varying vec3 n, v; varying float y; void main(){ float f = pow(abs(dot(normalize(n), v)), 2.2); float a = f * pow(y, 1.5) * k * (.86 + .14 * sin(y * 9. - t * .5)); gl_FragColor = vec4(c, a); }' })); m.position.set(x, 11.5, -7 + (i % 2) * 2.4); m.renderOrder = 4; scene.add(m); return m; });

  /* ---------- sipario, corvo della prima schermata ---------- */
  const sip = creaSipario(); scene.add(sip.gruppo); sip.comuni.uCorvo.value = tCorvo;
  const corvo = figura(tCorvo, 1, 1478 / 1300, { fronte: -1, piede: 0.36 }), corvoOmbra = ombra(2.2, 0.5, 0.9); corvo.add(corvoOmbra); corvoOmbra.position.set(0.05, 0.012, 0); scene.add(corvo); corvo.children[1].castShadow = false;
  const nomeC = document.createElement('canvas'), nomeT = new THREE.CanvasTexture(nomeC); nomeT.anisotropy = 8; sip.comuni.uNome.value = nomeT;
  function scriviNome(tipo) {
    const righe = tipo === 'm' ? ['Teatro', 'Corvino'] : ['Teatro', 'Corvino'], k = 300; nomeC.width = 2048; nomeC.height = 1190; const x = nomeC.getContext('2d'); x.clearRect(0, 0, 2048, 1190); x.fillStyle = '#fff'; x.textBaseline = 'alphabetic'; x.letterSpacing = '-0.035em'; void k;
    x.font = `600 100px ${font}`; const w = x.measureText(righe[1]).width, f = (100 * 2010) / w; x.font = `600 ${f}px ${font}`; righe.forEach((r, i) => x.fillText(r, 8, f * 0.75 + i * f * 0.86)); nomeT.needsUpdate = true; return { h: 1190, w: 2048 };
  }
  document.fonts.load(`600 100px ${font}`).then(() => scriviNome()); scriviNome();

  /* ---------- la sala ---------- */
  const sala = new THREE.Group(); scene.add(sala);
  const matr = new THREE.Matrix4(), qu = new THREE.Quaternion(), asse = new THREE.Vector3(0, 1, 0);
  const nPlatea = FILE.filter((f) => !f.gal).reduce((a, f) => a + f.posti.length, 0), tot = FILE.reduce((a, f) => a + f.posti.length, 0), sch = new THREE.InstancedMesh(new THREE.ExtrudeGeometry(rett(0.58, 0.78, 0.2, -0.29, 0.38), { depth: 0.1, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 4, curveSegments: 14 }), new THREE.MeshStandardMaterial({ roughness: 0.95 }), tot), sed = new THREE.InstancedMesh(new THREE.BoxGeometry(0.56, 0.14, 0.5), new THREE.MeshStandardMaterial({ roughness: 0.95 }), tot);
  const colP = ['#1c2fe0', '#1c2fe0', '#2f49ff', '#ff3f86', '#ff6a1f', '#12784c', '#7a1fd0', '#ffcf2e'].map(C); let ip = 0; FILE.forEach((f, a) => f.posti.forEach(([x, y, z], b) => { qu.setFromAxisAngle(asse, x * 0.03); matr.compose(new THREE.Vector3(x, y, z), qu, new THREE.Vector3(1, 1, 1)); sch.setMatrixAt(ip, matr); matr.compose(new THREE.Vector3(x, y + 0.42, z - 0.24), qu, new THREE.Vector3(1, 1, 1)); sed.setMatrixAt(ip, matr); const c = colP[(a * 7 + b * 5 + ((a * b) % 3)) % colP.length]; c.multiplyScalar(1); sch.setColorAt(ip, c); sed.setColorAt(ip, c); ip++; }));
  sala.add(sch, sed);
  const muro = rett(40, 18, 0.1, -20, -3), vano = new THREE.Path(); { const w = 8.6, h = 7.5, r = 1.3; vano.moveTo(-w, -0.02); vano.lineTo(-w, h - r); vano.quadraticCurveTo(-w, h, -w + r, h); vano.lineTo(w - r, h); vano.quadraticCurveTo(w, h, w, h - r); vano.lineTo(w, -0.02); vano.closePath(); } muro.holes.push(vano);
  const muroM = new THREE.Mesh(new THREE.ExtrudeGeometry(muro, { depth: 0.6, bevelEnabled: false, curveSegments: 20 }), new THREE.MeshStandardMaterial({ color: '#ff5a2a', roughness: 0.95, map: trama })); muroM.position.z = 1.1; sala.add(muroM);
  const pavi = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshStandardMaterial({ color: '#3a1450', roughness: 1 })); pavi.rotation.x = -Math.PI / 2 - 0.129; pavi.position.set(0, 0.5, 13); sala.add(pavi);
  const fronte = new THREE.Mesh(new THREE.BoxGeometry(46, 7, 0.2), new THREE.MeshStandardMaterial({ color: '#ff3f86', emissive: '#a3144f', emissiveIntensity: 0.55, roughness: 0.9 })); fronte.position.set(0, -3.52, 3.36); scene.add(fronte);
  const palcoTerra = new THREE.Mesh(new THREE.BoxGeometry(17.2, 0.04, 2), terraM); palcoTerra.position.set(0, -0.02, 2.4); scene.add(palcoTerra); fronte.visible = palcoTerra.visible = false;
  const balc = new THREE.Mesh(new THREE.BoxGeometry(20, 1.0, 0.16), new THREE.MeshStandardMaterial({ color: '#ffcf2e', roughness: 0.9 })); balc.position.set(0, 4.35, 14.7); sala.add(balc);
  const luceSala = new THREE.PointLight('#ffd9b0', 0, 34, 1.1); luceSala.position.set(0, 9.5, 11); sala.add(luceSala);
  sala.visible = false;

  /* ---------- stato e fotogramma ---------- */
  const st = { apri: 0, scena: 0, sala: 0, posto: null, mira: { x: 0, y: 0 }, quinta: 0, faroX: 0, faroY: 3, W: 1, H: 1, spX: 0, spY: 0, vert: false, corvo: 1, strappo: 0 };
  const inq = { hero: null, show: null };
  const occhio = new THREE.Vector3(0, 2.6, 14), guarda = new THREE.Vector3(0, 2.6, 0), a = new THREE.Vector3(), b = new THREE.Vector3(), a2 = new THREE.Vector3(), b2 = new THREE.Vector3();
  function misura(W, H, dpr) {
    st.W = W; st.H = H; R.setPixelRatio(dpr); R.setSize(W, H, false); cam.aspect = W / H; st.vert = W / H < 0.9; const asp = W / H;
    // larghezza di sala inquadrata al piano del sipario
    cam.fov = 34; const t = Math.tan((34 * Math.PI) / 360), Hv = st.vert ? Math.min(6.3 / asp, 13.6) : Math.max(8.5, 14.2 / asp), z = Hv / 2 / t; st.Hv = Hv; st.Wv = Hv * asp;
    const terraY = st.vert ? 0.36 : 0.27; // quota del palco: frazione di schermo dal basso
    inq.hero = { z, y: Hv * (0.5 - terraY) }; { const zs = st.vert ? z - 1.2 : z * 0.76, H3 = 2 * t * (zs + 3.2); inq.show = { z: zs, y: H3 * (0.5 - (st.vert ? 0.42 : 0.31)) }; }
    sip.aperto = t * asp * inq.show.z * (st.vert ? 1.0 : 1.06); const fuori = st.vert ? st.Wv / 2 + 2.2 : Math.max(10.4, st.Wv / 2 + 2.4); sip.comuni.uFuori.value = fuori; sip.comuni.uPieghe.value = Math.round(fuori * (st.vert ? 1.9 : 1.35)); sip.teli.forEach((q) => { q.S.pronto = false; });
    // nome e corvo della prima schermata
    const box = sip.comuni.uNomeBox.value; if (st.vert) { const w = st.Wv * 0.9; box.set(-w / 2, Hv * 0.64 - w * 0.581 - Hv * 0.115, w, w * 0.581); st.cor = { x: st.Wv * -0.08, z: 2.2, h: Hv * 0.25 }; }
    else { const w = Math.min(st.Wv * 0.565, 8.7), alto = Hv * 0.73; box.set(st.Wv * 0.5 - w - st.Wv * 0.03, Math.max(0.55, (alto - w * 0.581) * 0.42), w, w * 0.581); const hc0 = Hv * 0.47, mezzaW = (st.Wv / 2) * (z - 3) / z; st.cor = { x: -mezzaW + 0.6 * hc0 * 1.137, z: 3, h: hc0 }; }
    corvo.scale.setScalar(st.cor.h);
    const hc = st.cor.h, wc = hc * (1478 / 1300); sip.comuni.uCorvoBox.value.set(st.cor.x + wc * 0.36, 0, -wc, hc);
  }
  const daSchermo = (nx, ny, z = 0) => { a.set(nx, ny, 0.5).unproject(cam); a.sub(cam.position).normalize(); const t = (z - cam.position.z) / a.z; return { x: cam.position.x + a.x * t, y: cam.position.y + a.y * t }; };

  const c1 = new THREE.Color(), c2 = new THREE.Color();
  function quadro(t, dt) {
    const s = clamp(st.scena, 0, 3), i = Math.min(2, Math.floor(s)), q = s - i, h = ease(clamp(st.sala));
    /* colori */
    const cm = ease(span(q, 0.25, 0.75)), A = TINTE[i], B = TINTE[i + 1], mix = (k) => c1.set(A[k]).lerp(c2.set(B[k]), cm);
    const buio = 1 - 0.32 * Math.sin(Math.PI * clamp(span(q, 0.12, 0.88))) ** 2, dietro = clamp(0.35 + sip.apertura * 1.2);
    { const U = ciclo.material.uniforms; U.a.value.set(A.basso); U.b.value.set(A.alto); U.a2.value.set(B.basso); U.b2.value.set(B.alto); U.cala.value = ease(span(q, 0.2, 0.82)); } ciclo.material.uniforms.k.value = lerp(1, 0.62, 1 - buio) * dietro; terraM.color.copy(mix('terra')).multiplyScalar(0.8); terraM.emissive.copy(terraM.color); terraM.emissiveIntensity = st.vert ? 0.62 : 0.2; key.color.copy(mix('key'));
    key.intensity = 430 * (0.35 + 0.65 * buio); amb.intensity = 1.75 * (0.7 + 0.3 * buio) * (1 - 0.25 * h);
    /* pezzi: chi entra e chi esce si incrociano a vista */
    for (const p of pezzi) {
      const d = s - p.show; let k = 0; // k: 0 in scena, 1 fuori
      if (d < 0) k = 1 - ease(span(d, -0.96 + p.ritardo, -0.32 + p.ritardo * 0.8)); else if (d > 0) k = ease(span(d, 0.16 + p.ritardo, 0.78 + p.ritardo));
      p.g.visible = k < 0.999; if (!p.g.visible) { p.ultimo = k; continue; }
      const largo = st.vert ? 0.62 : 1, fx = p.x * (st.vert && !p.onda && p.onda !== 0 ? largo : 1), v = (k - p.ultimo) / Math.max(dt, 0.008); p.ultimo = k;
      // il pezzo appeso oscilla quando la fune si ferma
      const acc = p.via === 'su' ? v * 0.55 : v * 0.9; p.vq += (-9 * p.q - 1.1 * p.vq + acc + (p.via === 'su' ? st.strappo * 3 * Math.sin(p.x * 3 + 1) : 0)) * Math.min(dt, 0.04); p.q += p.vq * Math.min(dt, 0.04);
      const qd = st.quinta * (0.35 + (p.z + 12) * 0.13);
      if (p.via === 'su') { p.g.position.set(fx + qd * 0.35, p.y + k * (11.5 - p.y * 0.2), p.z); p.dentro.rotation.z = p.dondola * (p.q * 0.07 + Math.sin(t * 0.7 + p.x) * 0.008); p.dentro.rotation.y = p.dondola * Math.sin(t * 0.45 + p.x * 2) * 0.05; }
      else { const lato = p.via === 'sx' ? -1 : 1, fuori = (st.vert ? 9 : 15) + Math.abs(p.x) * 0.3; p.g.position.set(fx + lato * k * (p.onda !== undefined ? 24 : fuori) + qd, p.y, p.z); if (p.dondola) p.dentro.rotation.x = p.q * 0.012; }
      if (p.onda !== undefined) { p.dentro.position.x = Math.sin(t * 0.62 + p.onda * 1.25) * 0.55; p.dentro.position.y = Math.sin(t * 1.24 + p.onda * 1.25) * 0.09; }
      if (p.barca) { p.dentro.position.y = Math.sin(t * 1.1) * 0.13; p.dentro.position.x = Math.sin(t * 0.55) * 0.3; p.dentro.rotation.z = Math.sin(t * 1.1 + 0.7) * 0.055; }
      if (p.coda) { p.dentro.position.y = Math.sin(t * 0.7) * 0.35 - 0.2; p.dentro.rotation.z = Math.sin(t * 0.7 + 1) * 0.06; }
    }
    st.strappo *= Math.exp(-dt * 3); st.quinta += (0 - st.quinta) * (st.tira ? 0 : Math.min(1, dt * 2.4));
    fasci.forEach((f, n) => { f.material.uniforms.k.value = 0.13 * sip.apertura * (0.6 + 0.8 * (1 - buio)) * (1 - 0.3 * h); f.material.uniforms.t.value = t; f.rotation.z = Math.sin(t * 0.22 + n * 1.7) * 0.16 + (n - 1.5) * -0.09; });
    /* seguipersona: il faro segue il puntatore */
    const fy = clamp(st.faroY, 0.3, 7), fxx = clamp(st.faroX, -8, 8); faro.target.position.set(lerp(faro.target.position.x, fxx * 1.25, Math.min(1, dt * 6)), lerp(faro.target.position.y, fy, Math.min(1, dt * 6)), -4); faro.intensity = 190 * sip.apertura * (1 - 0.5 * h);
    const F = sip.comuni.uFaro.value; F.x += (st.faroX - F.x) * Math.min(1, dt * 7); F.y += (st.faroY - F.y) * Math.min(1, dt * 7); F.z = st.vert ? 2.7 : 3.6; F.w = 1 - 0.7 * sip.apertura;
    /* sipario */
    { const d = clamp(st.apri) - sip.apertura; sip.apertura = Math.abs(d) < 0.0005 ? clamp(st.apri) : sip.apertura + clamp(d * Math.min(1, dt * 7), -dt * 1.1, dt * 1.1); } sip.passo(dt, t); const giu = 1 - sip.apertura; sottoSip.material.opacity = giu; rifl.material.opacity = giu * 0.85; sip.comuni.uCorvoOp.value = giu * st.corvo * 0.95; sip.comuni.uSala.value = lerp(1, 0.72, sip.apertura);
    /* inquadratura */
    const ap = ease(clamp(st.apri)), e = inq.hero, w = inq.show; const yy = lerp(e.y, w.y, ap); a.set(st.mira.x * 0.35, yy - st.mira.y * 0.12, lerp(e.z, w.z, ap)); b.set(st.mira.x * -0.1, yy, -3);
    if (h > 0) { const P = st.posto || { x: 0, y: 2.2, z: 13 }; a2.set(P.x + st.mira.x * 0.12, P.y + 1.3, P.z - 0.1); b2.set(P.x * 0.12 + st.mira.x * 0.4, 3.0 - st.mira.y * 0.2, -4); occhio.lerp(a2, 1); a.lerp(a2, h); b.lerp(b2, h); a.y += Math.sin(Math.PI * h) * 1.2; }
    cam.position.copy(a); cam.fov = lerp(34, st.vert ? 62 : 46, h); cam.lookAt(b); if (st.spX || st.spY) cam.setViewOffset(st.W, st.H, -st.spX * h * st.W, -st.spY * h * st.H, st.W, st.H); else cam.clearViewOffset(); cam.updateProjectionMatrix();
    sala.visible = fronte.visible = palcoTerra.visible = h > 0.02; { const gal = (st.posto?.z || 0) > 15.7 && (st.posto?.y || 0) > 2.2; sch.count = sed.count = gal ? tot : nPlatea; balc.visible = gal; } sala.position.y = -4.2 * (1 - ease(span(h, 0.02, 0.72))); luceSala.intensity = 26 * h; terra.position.z = 7.6; terra.scale.y = 1; if (h > 0.02) { terra.scale.y = 0.42; terra.position.z = -5.05; } terraM.emissiveIntensity *= 1 - 0.5 * h;
    /* corvo in proscenio: chi guarda gli passa accanto */
    corvo.visible = st.corvo > 0.01 && h < 0.02; if (corvo.visible) { const fuori = 1 - st.corvo; corvo.position.set(st.cor.x - fuori * (st.Wv * 0.8 + 3) + st.mira.x * 0.12, 0, st.cor.z + fuori * 1.5); corvo.userData.m.rotation.z = Math.sin(t * 0.9) * 0.008; corvo.userData.m.scale.y = 1 + Math.sin(t * 1.7) * 0.006; const wc = st.cor.h * (1478 / 1300); sip.comuni.uCorvoBox.value.x = corvo.position.x + wc * 0.36; }
    sip.comuni.uCorvoZ.value = corvo.position.z;
    R.render(scene, cam);
  }
  return { st, sip, quadro, misura, daSchermo, R, scriviNome, pezzi };
}
