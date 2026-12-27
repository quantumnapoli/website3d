// La sala: pista d'acero con riflesso, facciata ad archi, lettere smaltate, palla marmorizzata, braccio e raccoglitore.
import * as THREE from 'three';
import { toCreasedNormals } from './_shared/vendor/three-addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from './_shared/vendor/three-addons/geometries/RoundedBoxGeometry.js';
import { LETTERE, ALTEZZA } from './lettere.js';
import { PISTA, PALLA, SPESSORE, BIRILLO, PROFILO, ALTO_BIRILLO } from './fisica.js';
import { geoScarpa, pelle, geoStella, geoPalloncino } from './oggetti.js';

const BORDO = PISTA.mezza + PISTA.canale;
const TINTE = { corallo: 0xcb4438, bianco: 0xfffaf0, panna: 0xf6e7cb, celeste: 0x7cc4de, blu: 0x1c4f7c, acero: 0xe8b878, miele: 0xf0b548 };
/** Un assetto di colori per ogni tiro: stessa sala, luce che gira dal mattino al tramonto. */
export const ASSETTI = [
  { muro: 'corallo', arco: 'panna', arco2: 'celeste', arco3: 'corallo', tenda: 'celeste', faccia: 'bianco', fianco: 'corallo', fascia: 'corallo', sole: [-9, 15, 10], luce: 0xfff1dc, forza: 2.7 },
  { muro: 'celeste', arco: 'panna', arco2: 'corallo', arco3: 'panna', tenda: 'corallo', faccia: 'bianco', fianco: 'blu', fascia: 'blu', sole: [-5, 17, 9], luce: 0xfff8ea, forza: 2.8 },
  { muro: 'panna', arco: 'corallo', arco2: 'panna', arco3: 'celeste', tenda: 'celeste', faccia: 'corallo', fianco: 'panna', fascia: 'panna', sole: [2, 17, 11], luce: 0xfffaf0, forza: 2.7 },
  { muro: 'corallo', arco: 'celeste', arco2: 'panna', arco3: 'corallo', tenda: 'panna', faccia: 'corallo', fianco: 'blu', fascia: 'panna', sole: [8, 14, 10], luce: 0xfff3dc, forza: 2.7 },
  { muro: 'miele', arco: 'corallo', arco2: 'panna', arco3: 'miele', tenda: 'corallo', faccia: 'bianco', fianco: 'corallo', fascia: 'corallo', sole: [11, 10, 11], luce: 0xffdfb4, forza: 2.9 },
  { muro: 'corallo', arco: 'panna', arco2: 'miele', arco3: 'corallo', tenda: 'celeste', faccia: 'bianco', fianco: 'corallo', fascia: 'corallo', sole: [12, 9, 12], luce: 0xffd7a6, forza: 3 },
];

export function creaScena(canvas, { mobile, qualita }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(TINTE.panna);
  const camera = new THREE.PerspectiveCamera(34, 1, 0.3, 90);

  /* ---------- luce ---------- */
  scene.environment = ambiente(renderer);
  scene.environmentIntensity = 0.5;
  scene.add(new THREE.HemisphereLight(0xffffff, 0xe0a878, 0.6));
  const sole = new THREE.DirectionalLight(0xffffff, 2.6);
  sole.castShadow = true;
  sole.shadow.mapSize.setScalar(mobile ? 1024 : 2048);
  Object.assign(sole.shadow.camera, { left: -15, right: 15, top: 14, bottom: -14, near: 2, far: 60 });
  sole.shadow.radius = mobile ? 2.5 : 4; sole.shadow.bias = -0.0006; sole.shadow.normalBias = 0.035;
  sole.target.position.set(0, 0, -9);
  scene.add(sole, sole.target);

  /* ---------- pista ---------- */
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 0 });
  const uRif = { tRif: { value: rt.texture }, mRif: { value: new THREE.Matrix4() }, kRif: { value: 1 } };
  const specchia = (mat, forza) => {
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, uRif);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 mRif; varying vec4 vRif;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvRif = mRif * modelMatrix * vec4(transformed, 1.0);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tRif; uniform float kRif; varying vec4 vRif;')
        .replace('#include <opaque_fragment>', `
          vec2 rq = vRif.xy / vRif.w;
          vec3 rc = vec3(0.0); float rw = 0.0;
          for (int i = -3; i <= 3; i++) { float fi = float(i); float w = exp(-fi * fi * 0.16);
            rc += w * textureLod(tRif, clamp(rq + vec2(0.0008 * fi, 0.0052 * fi), 0.002, 0.998), 1.6).rgb; rw += w; }
          rc /= rw;
          float fre = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 2.4);
          outgoingLight = mix(outgoingLight, rc, clamp(${forza.toFixed(2)} * (0.24 + 0.9 * fre), 0.0, 0.86) * kRif);
          #include <opaque_fragment>`);
    };
    return mat;
  };
  const lz = PISTA.inizio - PISTA.fondo;
  const legno = specchia(new THREE.MeshStandardMaterial({ map: acero(renderer, mobile), roughness: 0.42, envMapIntensity: 0.55 }), 0.72);
  const pista = new THREE.Mesh(new THREE.BoxGeometry(PISTA.mezza * 2, 0.5, lz), legno);
  pista.position.set(0, -0.25, (PISTA.inizio + PISTA.fondo) / 2);
  pista.receiveShadow = true;
  scene.add(pista);

  const M = {};
  const opaco = (nome, r = 0.62) => (M[nome] = new THREE.MeshStandardMaterial({ roughness: r, envMapIntensity: 0.7 }));
  const smalto = (nome) => (M[nome] = new THREE.MeshPhysicalMaterial({ roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.07, envMapIntensity: 0.9 }));
  opaco('muro', 0.8); opaco('arco', 0.55); opaco('arco2', 0.55); opaco('arco3', 0.55); opaco('tenda', 0.85);
  const fisso = (c, r = 0.5) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  const add = (g, m, x = 0, y = 0, z = 0, { ombra = true, riceve = true, padre = scene } = {}) => {
    const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = ombra; o.receiveShadow = riceve; padre.add(o); return o;
  };

  // canali: mezzi tubi lucidi
  const canale = new THREE.CylinderGeometry(PISTA.canale / 2, PISTA.canale / 2, lz, 20, 1, true, -Math.PI / 2, Math.PI);
  canale.rotateX(Math.PI / 2);
  const matCanale = new THREE.MeshPhysicalMaterial({ color: TINTE.blu, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.12, side: THREE.DoubleSide });
  const panna = fisso(TINTE.panna, 0.4);
  const terra = specchia(fisso(0xf2dfbf, 0.45), 0.42);
  const terre = [];
  for (const s of [-1, 1]) {
    const c = add(canale, matCanale, s * (PISTA.mezza + PISTA.canale / 2), 0.02, (PISTA.inizio + PISTA.fondo) / 2, { ombra: false });
    c.scale.y = 0.78;
    add(new RoundedBoxGeometry(0.5, 0.5, lz, 4, 0.16), M.arco, s * (BORDO + 0.24), 0.12, (PISTA.inizio + PISTA.fondo) / 2);
    terre.push(add(new THREE.PlaneGeometry(30, lz + 12).rotateX(-Math.PI / 2), terra, s * (BORDO + 15.4), 0, (PISTA.inizio + PISTA.fondo) / 2 + 6, { ombra: false }));
  }
  // fiancate: un quarto d'arco che scende verso chi tira
  const ala = new THREE.Shape(); ala.moveTo(0, 0); ala.lineTo(0, 4.4); ala.absellipse(0, 0, 8.6, 4.4, Math.PI / 2, 0, true); ala.lineTo(0, 0);
  const gAla = new THREE.ExtrudeGeometry(ala, { depth: 0.36, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3, curveSegments: 48 });
  gAla.rotateY(-Math.PI / 2); // la x della forma diventa z
  const ala2 = new THREE.Shape(); ala2.moveTo(0, 0); ala2.lineTo(0, 3.1); ala2.absellipse(0, 0, 6, 3.1, Math.PI / 2, 0, true);
  const gAla2 = new THREE.ExtrudeGeometry(ala2, { depth: 0.12, bevelEnabled: false, curveSegments: 40 }); gAla2.rotateY(-Math.PI / 2);
  for (const s of [-1, 1]) {
    add(gAla, M.arco, s * (BORDO + 0.3) + 0.18, 0.1, PISTA.fondo - 0.2);
    add(gAla2, M.arco2, s * (BORDO + 0.02) + 0.06, 0.1, PISTA.fondo - 0.2);
  }

  /* ---------- facciata ---------- */
  const facciata = new THREE.Group(); scene.add(facciata);
  /** Sui telefoni l'architrave sale: sopra le lettere resta la tenda, dove si legge il testo. */
  const alzaFacciata = (si) => { facciata.position.y = si ? 3.5 : 0; };
  const zF = PISTA.fondo - 0.35, hA = 4.35;
  const muro = new THREE.Shape(); muro.moveTo(-34, -5); muro.lineTo(34, -5); muro.lineTo(34, 26); muro.lineTo(-34, 26);
  const vano = new THREE.Path(); vano.moveTo(-BORDO, -4.99); vano.lineTo(-BORDO, hA); vano.lineTo(BORDO, hA); vano.lineTo(BORDO, -4.99); muro.holes.push(vano);
  add(new THREE.ShapeGeometry(muro), M.muro, 0, 0, zF, { ombra: false, padre: facciata });
  const semi = (rx, ry, prof) => { const f = new THREE.Shape(); f.moveTo(rx, 0); f.absellipse(0, 0, rx, ry, 0, Math.PI, false); f.lineTo(rx, 0);
    return new THREE.ExtrudeGeometry(f, { depth: prof, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 3, curveSegments: 72 }); };
  add(semi(12.2, 9.4, 0.3), M.arco, 0, hA + 0.55, zF, { padre: facciata });
  add(semi(8.9, 6.9, 0.3), M.arco2, 0, hA + 0.55, zF + 0.4, { padre: facciata });
  add(semi(5.7, 4.4, 0.3), M.arco3, 0, hA + 0.55, zF + 0.8, { padre: facciata });
  add(new RoundedBoxGeometry(BORDO * 2 + 1.4, 0.62, 1.7, 5, 0.22), M.arco, 0, hA + 0.27, zF + 0.6, { padre: facciata });
  // cerchi grandi ai lati, come nella foto della pista
  for (const s of [-1, 1]) { const c = add(new THREE.CylinderGeometry(4.6, 4.6, 0.3, 72).rotateX(Math.PI / 2), M.arco, s * 19.5, 5.4, zF + 0.1, { padre: facciata }); const d = add(new THREE.CylinderGeometry(2.7, 2.7, 0.3, 64).rotateX(Math.PI / 2), M.arco2, s * 19.5, 5.4, zF + 0.35, { padre: facciata }); c.name = d.name = 'cerchio'; }
  // tenda a pieghe in fondo alla buca
  const gT = new THREE.PlaneGeometry(BORDO * 2 + 1, 18, 220, 1); const pt = gT.attributes.position;
  for (let i = 0; i < pt.count; i++) pt.setZ(i, Math.sin(pt.getX(i) * 5.2) * 0.16 + Math.sin(pt.getX(i) * 1.7) * 0.08);
  gT.computeVertexNormals();
  add(gT, M.tenda, 0, 5, -21, { ombra: false });
  add(new THREE.BoxGeometry(BORDO * 2, 0.2, 5), fisso(0x5b2a22, 0.95), 0, -3.8, -19.8, { ombra: false });

  /* ---------- lettere ---------- */
  smalto('faccia'); smalto('fianco');
  const uFascia = { cFascia: { value: new THREE.Color() } };
  M.faccia.onBeforeCompile = (sh) => { // le due righe sul collo, come sui birilli veri
    Object.assign(sh.uniforms, uFascia);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvY = position.y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vY; uniform vec3 cFascia;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float fw = fwidth(vY); float b1 = smoothstep(fw, -fw, abs(vY - 1.56) - 0.062), b2 = smoothstep(fw, -fw, abs(vY - 1.36) - 0.062);
        diffuseColor.rgb = mix(diffuseColor.rgb, cFascia, max(b1, b2));`);
  };
  const geo = {};
  // il birillo vero: bianco lucido con le due righe rosse sul collo, uguale in ogni tiro
  const gBirillo = new THREE.LatheGeometry(new THREE.SplineCurve(PROFILO.map(([y, r]) => new THREE.Vector2(r, y))).getPoints(mobile ? 60 : 90).map((v, i, a) => { v.x = i === a.length - 1 ? 0 : Math.max(0, v.x); return v; }), mobile ? 32 : 48);
  const mBirillo = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1 });
  mBirillo.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvY = position.y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vY;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float fw = fwidth(vY) + 1e-5; float b1 = smoothstep(fw, -fw, abs(vY - 1.845) - 0.05), b2 = smoothstep(fw, -fw, abs(vY - 1.655) - 0.05), b3 = smoothstep(fw, -fw, vY - 0.05);
        diffuseColor.rgb = mix(mix(diffuseColor.rgb, vec3(0.62, 0.035, 0.02), max(b1, b2)), vec3(0.35, 0.3, 0.26), b3);`);
  };
  const geometria = (ch) => (geo[ch] ??= ch === BIRILLO ? gBirillo : estrudi(LETTERE[ch]));
  const pool = [], mLettera = [M.faccia, M.fianco]; // dieci oggetti riciclati
  for (let i = 0; i < 10; i++) { const o = new THREE.Mesh(geometria('A'), mLettera); o.castShadow = o.receiveShadow = true; o.matrixAutoUpdate = false; o.visible = false; scene.add(o); pool.push(o); }

  /* ---------- palla ---------- */
  const palla = new THREE.Mesh(new THREE.SphereGeometry(PALLA.r, 72, 48), marmo());
  palla.castShadow = true; palla.visible = false; scene.add(palla);

  /* ---------- oggetti che galleggiano attorno al titolo ---------- */
  const lucido = (c, r = 0.25) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1 });
  const gBirilloC = gBirillo.clone().translate(0, -ALTO_BIRILLO * 0.44, 0); // origine nel baricentro
  gBirilloC.userData.giu = ALTO_BIRILLO * 0.44;
  const mBirilloC = mBirillo.clone(); mBirilloC.onBeforeCompile = (sh) => { mBirillo.onBeforeCompile(sh); sh.vertexShader = sh.vertexShader.replace('vY = position.y;', `vY = position.y + ${(ALTO_BIRILLO * 0.44).toFixed(4)};`); }; mBirilloC.customProgramCacheKey = () => 'birillo-centrato';
  const gPalla = new THREE.SphereGeometry(1, 56, 40), mPalle = { corallo: marmo([0.42, 0.025, 0.015], [0.86, 0.13, 0.05], [1, 0.62, 0.2]), miele: marmo([0.72, 0.26, 0.02], [0.98, 0.55, 0.08], [0.8, 0.16, 0.03]), celeste: marmo([0.07, 0.36, 0.52], [0.3, 0.68, 0.82], [0.95, 0.9, 0.8]) };
  const gScarpa = geoScarpa(THREE), mScarpe = { corallo: pelle(THREE, '#cf3322'), blu: pelle(THREE, '#2f82bd') };
  const gStella = geoStella(THREE), gPalloncino = geoPalloncino(THREE);
  const mTinte = {}; const tinta = (c) => (mTinte[c] ??= lucido({ corallo: 0xd8412d, miele: 0xf2ac2e, celeste: 0x62b7d8, panna: 0xfff1d6, rosa: 0xf08a9c, blu: 0x1c4f7c }[c]));
  const galleggianti = new THREE.Group(); scene.add(galleggianti);
  function faiOggetto({ tipo, tinta: c = 'corallo', s = 1 }) {
    const o = tipo === 'birillo' ? new THREE.Mesh(gBirilloC, mBirilloC) : tipo === 'palla' ? new THREE.Mesh(gPalla, mPalle[c]) : tipo === 'scarpa' ? new THREE.Mesh(gScarpa, mScarpe[c]) : tipo === 'palloncino' ? new THREE.Mesh(gPalloncino, tinta(c)) : new THREE.Mesh(gStella, tinta(c));
    o.scale.setScalar(s); o.castShadow = true; o.receiveShadow = tipo !== 'palloncino'; galleggianti.add(o); return o;
  }
  const svuotaOggetti = () => galleggianti.clear();

  /* ---------- braccio spazzatore ---------- */
  const braccio = new THREE.Group(); scene.add(braccio);
  smalto('braccio').color.set(TINTE.corallo);
  const bianco = new THREE.MeshPhysicalMaterial({ color: TINTE.panna, roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.1 });
  const acciaio = new THREE.MeshStandardMaterial({ color: 0xd9dde0, metalness: 0.9, roughness: 0.25 });
  add(new RoundedBoxGeometry(PISTA.mezza * 2 - 0.1, 1.5, 0.32, 5, 0.14), M.braccio, 0, 0.86, 0, { padre: braccio });
  add(new RoundedBoxGeometry(PISTA.mezza * 2 - 0.9, 0.26, 0.36, 4, 0.12), bianco, 0, 1.1, 0, { padre: braccio });
  for (const s of [-1, 1]) {
    add(new RoundedBoxGeometry(PISTA.canale - 0.16, 1.9, 0.32, 5, 0.14), M.braccio, s * (PISTA.mezza + PISTA.canale / 2), 0.6, 0, { padre: braccio });
    add(new THREE.CylinderGeometry(0.13, 0.13, 14, 14), acciaio, s * (PISTA.mezza - 0.6), 8.4, 0, { padre: braccio });
  }
  add(new THREE.CylinderGeometry(0.11, 0.11, BORDO * 2 - 0.3, 14).rotateZ(Math.PI / 2), acciaio, 0, 1.36, 0, { padre: braccio });
  const nDischi = 7; for (let i = 0; i < nDischi; i++) add(new THREE.CylinderGeometry(0.34, 0.34, 0.4, 32).rotateX(Math.PI / 2), i % 2 ? matCeleste() : bianco, (i - (nDischi - 1) / 2) * 1.95, 0.62, 0, { padre: braccio, ombra: false });
  function matCeleste() { return (M._cel ??= new THREE.MeshPhysicalMaterial({ color: TINTE.celeste, roughness: 0.35, clearcoat: 1 })); }

  /* ---------- raccoglitore ---------- */
  const trave = new THREE.Group(); scene.add(trave);
  add(new RoundedBoxGeometry(BORDO * 2 - 0.6, 0.7, 7.4, 5, 0.3), bianco, 0, 0.35, -13, { padre: trave });
  add(new RoundedBoxGeometry(BORDO * 2 - 0.5, 0.24, 7.5, 4, 0.1), M.braccio, 0, 0.42, -13, { padre: trave });
  const asta = new THREE.CylinderGeometry(0.07, 0.07, 1, 10).translate(0, -0.5, 0), ventosa = new THREE.CylinderGeometry(0.16, 0.36, 0.3, 24);
  const aste = [];
  for (let i = 0; i < 10; i++) { const a = add(asta, acciaio, 0, 0, 0, { padre: trave }), v = add(ventosa, M.braccio, 0, 0, 0, { padre: trave }); aste.push([a, v]); }

  /* ---------- mira ---------- */
  const punta = new THREE.Shape(); punta.moveTo(0, 0.34); punta.lineTo(0.3, -0.18); punta.lineTo(0, -0.04); punta.lineTo(-0.3, -0.18);
  const mira = new THREE.InstancedMesh(new THREE.ShapeGeometry(punta).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: TINTE.corallo, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }), 9);
  mira.visible = false; mira.frustumCulled = false; scene.add(mira);

  /* ---------- coriandoli: i cerchietti che restano quando si buca la carta ---------- */
  const NC = mobile ? 90 : 190;
  const cori = new THREE.InstancedMesh(new THREE.CircleGeometry(0.13, 14), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6 }), NC);
  const stato = Array.from({ length: NC }, () => ({ v: new THREE.Vector3(), p: new THREE.Vector3(0, -50, 0), a: new THREE.Vector3(), w: new THREE.Vector3(), vita: 0, s: 1 }));
  const pal = ['corallo', 'panna', 'celeste', 'miele', 'blu'].map((k) => new THREE.Color(TINTE[k]));
  for (let i = 0; i < NC; i++) cori.setColorAt(i, pal[i % pal.length]);
  cori.visible = false; cori.frustumCulled = false; scene.add(cori);
  let prossimo = 0;
  const tmp = new THREE.Object3D();
  function spara(n, x, y, z, forza, larghezza = 1) {
    for (let i = 0; i < Math.min(n, NC); i++) { const c = stato[prossimo++ % NC];
      c.p.set(x + (Math.random() - 0.5) * larghezza, y + Math.random() * 0.4, z + (Math.random() - 0.5) * 0.6);
      c.v.set((Math.random() - 0.5) * 9, 3 + Math.random() * 8, (Math.random() - 0.3) * 7).multiplyScalar(forza);
      c.w.set(Math.random() * 12 - 6, Math.random() * 12 - 6, Math.random() * 12 - 6); c.vita = 2.2 + Math.random() * 1.6; c.s = 0.7 + Math.random() * 0.9; }
    cori.visible = true;
  }
  /** Coriandoli fermi a mezz'aria finché non si tira. */
  function sospendi(punti) {
    punti.slice(0, NC).forEach((p, i) => { const c = stato[i]; c.p.set(...p); c.base = p[1]; c.v.set(0, 0, 0); c.a.set(i * 1.7, i * 2.3, i); c.w.set(0.3 + (i % 5) * 0.12, 0.2 + (i % 3) * 0.2, 0); c.vita = 9; c.s = 0.75 + (i % 4) * 0.22; c.sospeso = true; });
    prossimo = punti.length; cori.visible = true;
  }
  const lasciaCadere = () => stato.forEach((c) => { if (!c.sospeso) return; c.sospeso = false; c.v.set((Math.random() - 0.5) * 3, 2 + Math.random() * 2, -3 - Math.random() * 3); c.w.multiplyScalar(9); c.vita = 2.4 + Math.random(); });
  const togliSospesi = () => stato.forEach((c) => { if (c.sospeso) { c.sospeso = false; c.vita = 0; } });
  let tempoC = 0;
  function coriandoli(dt) {
    if (!cori.visible) return false;
    let vivi = 0; tempoC += dt;
    stato.forEach((c, i) => {
      if (c.sospeso) { vivi++; c.p.y = c.base + Math.sin(tempoC * 0.9 + i) * 0.12; c.a.addScaledVector(c.w, dt); }
      else if (c.vita > 0) { vivi++; c.vita -= dt; c.v.y -= 9 * dt; c.v.multiplyScalar(1 - 1.7 * dt); c.p.addScaledVector(c.v, dt); c.a.addScaledVector(c.w, dt); if (c.p.y < 0.02) { c.p.y = 0.02; c.v.set(0, 0, 0); c.w.set(0, 0, 0); c.a.set(-Math.PI / 2, 0, c.a.z); } }
      tmp.position.copy(c.p); tmp.rotation.set(c.a.x, c.a.y, c.a.z); tmp.scale.setScalar(c.vita > 0 ? c.s * Math.min(1, c.vita * 3) : 0.0001); tmp.updateMatrix(); cori.setMatrixAt(i, tmp.matrix);
    });
    cori.instanceMatrix.needsUpdate = true;
    if (!vivi) cori.visible = false;
    return vivi > 0;
  }

  /* ---------- colori ---------- */
  function vesti(i) {
    const a = ASSETTI[i];
    for (const k of ['muro', 'arco', 'arco2', 'arco3', 'tenda', 'faccia', 'fianco']) M[k].color.set(TINTE[a[k]]);
    uFascia.cFascia.value.set(TINTE[a.fascia]);
    sole.position.set(a.sole[0], a.sole[1], a.sole[2] - 9 + 9); sole.color.set(a.luce); sole.intensity = a.forza;
    M.tenda.emissive.set(TINTE[a.tenda]); M.tenda.emissiveIntensity = i ? 0.3 : 0.62; // in apertura il titolo si legge sulla tenda
    scene.background.set(TINTE[a.muro]);
  }
  vesti(0);

  /* ---------- riflesso ---------- */
  const cr = new THREE.PerspectiveCamera(), piano = new THREE.Plane(), v4 = new THREE.Vector4(), q4 = new THREE.Vector4();
  const dir = new THREE.Vector3(), bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  const nascosti = [pista, mira, ...terre];
  function rifletti() {
    camera.updateMatrixWorld(); camera.getWorldDirection(dir);
    cr.position.set(camera.position.x, -camera.position.y, camera.position.z);
    cr.up.set(0, -1, 0); cr.lookAt(cr.position.x + dir.x, cr.position.y - dir.y, cr.position.z + dir.z);
    cr.updateMatrixWorld(); cr.projectionMatrix.copy(camera.projectionMatrix);
    uRif.mRif.value.copy(bias).multiply(cr.projectionMatrix).multiply(cr.matrixWorldInverse);
    piano.set(new THREE.Vector3(0, 1, 0), 0.02).applyMatrix4(cr.matrixWorldInverse);
    v4.set(piano.normal.x, piano.normal.y, piano.normal.z, piano.constant);
    const e = cr.projectionMatrix.elements;
    q4.set((Math.sign(v4.x) + e[8]) / e[0], (Math.sign(v4.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    v4.multiplyScalar(2 / v4.dot(q4)); e[2] = v4.x; e[6] = v4.y; e[10] = v4.z + 1; e[14] = v4.w;
    nascosti.forEach((o) => { o.userData.v = o.visible; o.visible = false; });
    const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping;
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cr); renderer.setRenderTarget(null);
    renderer.toneMapping = tm;
    nascosti.forEach((o) => { o.visible = o.userData.v; });
  }

  let dpr = 1, W = 1, H = 1, riflesso = true;
  function misura(w, h) {
    W = w; H = h; dpr = Math.min(window.devicePixelRatio || 1, qualita.dpr);
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const k = qualita.riflesso; rt.setSize(Math.max(8, Math.round(w * dpr * k)), Math.max(8, Math.round(h * dpr * k)));
  }
  function disegna() {
    renderer.shadowMap.needsUpdate = true;
    riflesso = qualita.riflesso > 0; uRif.kRif.value = riflesso ? 1 : 0;
    if (riflesso) rifletti();
    renderer.render(scene, camera);
  }
  const mostraLettera = (i, ch) => { const o = pool[i]; o.geometry = geometria(ch); o.material = ch === BIRILLO ? mBirillo : mLettera; o.visible = true; return o; };

  return { THREE, renderer, scene, camera, sole, pool, palla, braccio, trave, aste, mira, vesti, misura, disegna, spara, coriandoli, mostraLettera, ALTEZZA, alzaFacciata, faiOggetto, svuotaOggetti, galleggianti, sospendi, lasciaCadere, togliSospesi,
    async prepara(lettere) { for (const c of lettere) { geometria(c); await new Promise((r) => setTimeout(r)); } vesti(0); const prova = ['birillo', 'palla', 'scarpa', 'stella'].map((tipo) => faiOggetto({ tipo })); pool[0].material = mBirillo; pool[0].visible = pool[1].visible = true; await renderer.compileAsync(scene, camera); prova.forEach((o) => o.removeFromParent()); pool.forEach((o) => { o.visible = false; }); } };
}

/* ---------- geometrie e texture ---------- */
function estrudi(G) {
  const f = new THREE.Shape(G.forma.map((p) => new THREE.Vector2(...p)));
  for (const h of G.fori) f.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(...p))));
  const sm = 0.1;
  // il corpo rientra di uno smusso: la sagoma finale coincide con i collisori
  const g = new THREE.ExtrudeGeometry(f, { depth: SPESSORE - sm * 2, bevelEnabled: true, bevelSize: sm, bevelOffset: -sm, bevelThickness: sm, bevelSegments: 6, curveSegments: 1 });
  g.translate(0, 0, -SPESSORE / 2 + sm);
  const c = toCreasedNormals(g, 0.62); c.clearGroups();
  // solo la faccia piana resta chiara: smusso e fianco, nell'altro colore, fanno da contorno e tengono nitida la lettera
  const p = c.attributes.position, piatta = SPESSORE / 2 - 0.004, A = [], B = [];
  for (let i = 0; i < p.count; i += 3) { const f = Math.min(Math.abs(p.getZ(i)), Math.abs(p.getZ(i + 1)), Math.abs(p.getZ(i + 2))) >= piatta; (f ? A : B).push(i, i + 1, i + 2); }
  c.setIndex([...A, ...B]); c.addGroup(0, A.length, 0); c.addGroup(A.length, B.length, 1);
  return c;
}

function acero(renderer, mobile) {
  const S = mobile ? 1024 : 2048, c = document.createElement('canvas'); c.width = S; c.height = S; const x = c.getContext('2d');
  let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const N = 34, w = S / N; // doghe
  x.fillStyle = '#e2ae6c'; x.fillRect(0, 0, S, S);
  for (let i = 0; i < N; i++) {
    let y = -r() * S * 0.4;
    while (y < S) {
      const h = S * (0.28 + r() * 0.3), L = 63 + r() * 9, sat = 58 + r() * 12;
      x.fillStyle = `hsl(${31 + r() * 5} ${sat}% ${L}%)`; x.fillRect(i * w, y, w + 1, h);
      x.save(); x.beginPath(); x.rect(i * w, y, w, h); x.clip();
      for (let k = 0; k < 9; k++) { const gx = i * w + r() * w, a = 0.03 + r() * 0.07; x.strokeStyle = `rgba(128,72,24,${a})`; x.lineWidth = 0.6 + r() * 1.6; x.beginPath(); x.moveTo(gx, y); x.bezierCurveTo(gx + (r() - 0.5) * w * 0.5, y + h * 0.3, gx + (r() - 0.5) * w * 0.5, y + h * 0.6, gx + (r() - 0.5) * w * 0.3, y + h); x.stroke(); }
      x.restore();
      x.fillStyle = 'rgba(96,52,18,.42)'; x.fillRect(i * w, y, w, Math.max(1, S / 1400)); y += h;
    }
    x.fillStyle = 'rgba(104,58,20,.38)'; x.fillRect(i * w, 0, Math.max(1, S / 1300), S);
  }
  // segni di mira: v = 0 in fondo alla pista (alto della texture)
  const lz = PISTA.inizio - PISTA.fondo, Y = (z) => ((z - PISTA.fondo) / lz) * S, X = (m) => ((m + PISTA.mezza) / (PISTA.mezza * 2)) * S, ux = S / (PISTA.mezza * 2), uz = S / lz;
  x.fillStyle = '#c2331f';
  for (let i = -3; i <= 3; i++) { const cx = X(i * 1.75), cy = Y(-6.1 + Math.abs(i) * 0.55); x.beginPath(); x.moveTo(cx, cy - 0.5 * uz); x.lineTo(cx + 0.2 * ux, cy + 0.3 * uz); x.lineTo(cx, cy + 0.14 * uz); x.lineTo(cx - 0.2 * ux, cy + 0.3 * uz); x.fill(); }
  x.fillRect(0, Y(PISTA.fallo) - 0.05 * uz, S, 0.1 * uz);
  x.fillStyle = '#1c4f7c'; for (let i = -4; i <= 4; i++) { if (!i) continue; x.beginPath(); x.ellipse(X(i * 1.4), Y(-1.9), 0.09 * ux, 0.09 * uz, 0, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
}

function marmo(c1 = [0.012, 0.085, 0.23], c2 = [0.05, 0.33, 0.62], c3 = [0.72, 0.07, 0.03]) {
  const V = (c) => `vec3(${c.map((n) => n.toFixed(3)).join(',')})`;
  const m = new THREE.MeshPhysicalMaterial({ roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.1 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = normalize(position);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vO;
      float h3(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
      float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
        return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
      float fb(vec3 p){ return .55*n3(p)+.28*n3(p*2.1+3.1)+.17*n3(p*4.3+7.7); }
      float foro(vec3 d, vec3 c){ return acos(clamp(dot(d, normalize(c)), -1., 1.)); }`)
      .replace('#include <color_fragment>', `
      vec3 q = vO * 1.7; float a = fb(q + 5.), b = fb(q + 4. * a + 9.); float ve = fb(q * 1.3 + 3.4 * b);
      vec3 col = mix(${V(c1)}, ${V(c2)}, smoothstep(.3,.62,ve));
      col = mix(col, vec3(.93,.86,.72), smoothstep(.045,.0,abs(b-.5)) * .9);
      col = mix(col, ${V(c3)}, smoothstep(.61,.7,ve) * .85);
      float f1 = foro(vO, vec3(-.17,.93,.42)) - .098, f2 = foro(vO, vec3(.17,.93,.42)) - .098, f3 = foro(vO, vec3(0.,.72,.82)) - .125;
      float fo = min(f1, min(f2, f3));
      col = mix(col, vec3(.93,.86,.72), smoothstep(.034,.026,fo));
      float buio = smoothstep(.004,-.006,fo); col = mix(col, vec3(.012), buio);
      diffuseColor.rgb = col;`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat *= 1. - buio; material.specularColor *= 1. - buio;');
  };
  m.customProgramCacheKey = () => `marmo${c1}${c2}`;
  return m;
}

/** Ambiente per i riflessi: una sala chiara con finestre grandi, costruita e buttata via subito. */
function ambiente(renderer) {
  const s = new THREE.Scene(), B = THREE.MeshBasicMaterial;
  const luce = (c, k) => new B({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide });
  const stanza = new THREE.Mesh(new THREE.BoxGeometry(40, 18, 50), [luce(0xf3dcbc, 0.75), luce(0xf3dcbc, 0.8), luce(0xfff3e0, 0.95), luce(0xd9a469, 0.6), luce(0xe9d3b2, 0.8), luce(0xdf5a45, 0.7)].map((m) => { m.side = THREE.BackSide; return m; }));
  stanza.position.y = 7; s.add(stanza);
  const pan = (w, h, x, y, z, ry, rx, k, c = 0xffffff) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), luce(c, k)); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); s.add(m); };
  for (let i = 0; i < 4; i++) pan(6.4, 9, -19.6, 8, -15 + i * 8.5, Math.PI / 2, 0, 7, 0xeaf6ff); // finestre a sinistra
  pan(26, 3, 0, 15.6, 2, 0, Math.PI / 2, 5, 0xfff4e2); pan(26, 3, 0, 15.6, -10, 0, Math.PI / 2, 4, 0xfff4e2);
  pan(12, 7, 12, 9, 24.5, 0, 0, 3.2, 0xfff0dc);
  const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, 0.02).texture; g.dispose();
  s.traverse((o) => { o.geometry?.dispose(); });
  return t;
}
