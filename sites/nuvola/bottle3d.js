// NUVOLA — bottiglia di vetro e latte in 3D reale, costruiti in codice (nessun file modello, nessun credito).
// - Vetro: solido di rotazione chiuso con spessore (parete, spalla, collo, cordolo, filettatura, fondo spesso con
//   concavità), MeshPhysicalMaterial con transmission, ior 1.5, clearcoat, condensa in normal map.
// - Latte: volume chiuso dentro il vetro, tagliato da un piano che resta orizzontale (livello calcolato sul volume
//   vero della bottiglia inclinata) e ondeggia con una molla smorzata; il pelo è la faccia interna del volume.
// - Tappo in plastica con zigrinatura in geometria, anello di garanzia, etichetta a manica con spessore e bordo.
// - Versata: metaball (MarchingCubes) che escono dal collo, si staccano e si fondono; pozza con onde 3D; tazza.
// Luce: RoomEnvironment + PMREM con softbox (riflessi netti), tone mapping neutro, ombra proiettata calcolata dalla sagoma
// renderizzata (sfocata, spostata in basso a destra) più ombra di contatto. Una sola tela trasparente sopra la pagina.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const MOUTH_Y = 0.5;

/* ------------------------------------------------------------------ */
/* Profili (raggio, quota) — la bottiglia è alta 1, da -0.5 a +0.5      */
/* ------------------------------------------------------------------ */
// vetro: esterno dal centro del fondo (concavità) fino al labbro, poi interno in discesa fino al fondo spesso
const GLASS = [
  [0, -0.468], [0.05, -0.472], [0.11, -0.486], [0.156, -0.4985], [0.178, -0.4995], [0.191, -0.49], [0.197, -0.472], [0.198, -0.44],
  [0.198, -0.2], [0.198, 0.06], [0.196, 0.11], [0.186, 0.166], [0.164, 0.222], [0.136, 0.268], [0.113, 0.307], [0.1, 0.342], [0.096, 0.37],
  [0.099, 0.379], [0.108, 0.386], [0.1105, 0.394], [0.108, 0.402], [0.098, 0.408], [0.094, 0.414],
  [0.094, 0.476], [0.0975, 0.482], [0.0985, 0.491], [0.0955, 0.4975], [0.0885, 0.5], [0.0825, 0.4985],
  [0.0795, 0.492], [0.0785, 0.48], [0.0785, 0.37], [0.0845, 0.343], [0.0985, 0.308], [0.121, 0.27], [0.149, 0.225], [0.172, 0.17],
  [0.183, 0.115], [0.186, 0.06], [0.1865, -0.2], [0.1865, -0.43], [0.183, -0.444], [0.17, -0.452], [0.1, -0.449], [0, -0.445],
];
// latte: stesso interno, 3 millesimi più stretto, chiuso in cima al collo
const LIQ = [
  [0, -0.442], [0.1, -0.446], [0.168, -0.449], [0.18, -0.442], [0.1835, -0.43], [0.1835, 0.06], [0.18, 0.115], [0.169, 0.17],
  [0.146, 0.225], [0.118, 0.27], [0.0955, 0.308], [0.0815, 0.343], [0.0755, 0.37], [0.0755, 0.489], [0, 0.489],
];
const LABEL = { y0: -0.37, y1: 0.025, ri: 0.1985, ro: 0.2018 };
const CAP_C = 0.468;                                   // centro del tappo
const CAP = [[0, 0.03], [0.0985, 0.03], [0.0995, -0.04], [0.1045, -0.043], [0.1085, -0.04], [0.1095, -0.033], [0.1095, 0.033], [0.1075, 0.04], [0.1015, 0.0445], [0.085, 0.046], [0, 0.047]];
const RING = [[0.095, 0.411], [0.1025, 0.4115], [0.104, 0.415], [0.104, 0.421], [0.1025, 0.4245], [0.095, 0.425]];

function smoothProfile(pts, div) {
  const c = new THREE.CatmullRomCurve3(pts.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, 'centripetal');
  return c.getPoints((pts.length - 1) * div).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y));
}
const lathe = (pts, seg) => new THREE.LatheGeometry(pts, seg, Math.PI, Math.PI * 2);   // u = 0.5 guarda la camera

/** Vetro + filettatura del collo; uv: x = giro in unità di lunghezza, y = quota (serve alla condensa). */
function glassGeometry(seg, div) {
  const g = lathe(smoothProfile(GLASS, div), seg);
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, uv.getX(i) * 1.24, pos.getY(i) + 0.5);
  class Helix extends THREE.Curve {
    getPoint(t, v = new THREE.Vector3()) { const a = t * Math.PI * 2 * 2.3, r = 0.0952; return v.set(Math.sin(a) * r, 0.43 + t * 0.04, Math.cos(a) * r); }
  }
  const th = new THREE.TubeGeometry(new Helix(), seg * 2, 0.0034, 6, false);
  const tp = th.attributes.position, tuv = th.attributes.uv;
  for (let i = 0; i < tp.count; i++) tuv.setXY(i, 0.5, tp.getY(i) + 0.5);
  return mergeGeometries([g, th]);
}
function capGeometry(seg) {
  const g = new THREE.LatheGeometry(CAP.map(([r, y]) => new THREE.Vector2(r, y)), seg, Math.PI, Math.PI * 2);
  // zigrinatura vera: le creste spostano i vertici del fianco verso l'esterno
  const pos = g.attributes.position, N = 60;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), r = Math.hypot(x, z);
    if (r > 0.109 && Math.abs(y) < 0.0335) {
      const a = Math.atan2(x, z), k = Math.cos(a * N), bump = 0.0032 * clamp(k * 1.8 + 0.5, 0, 1) * (1 - Math.pow(Math.abs(y) / 0.0335, 6));
      const f = (r + bump) / r; pos.setX(i, x * f); pos.setZ(i, z * f);
    }
  }
  g.deleteAttribute('uv');
  const m = mergeVertices(g, 1e-5);
  m.computeVertexNormals();
  return m;
}
function labelGeometry(seg) {
  const { y0, y1, ri, ro } = LABEL;
  const g = lathe([[ri, y0], [ro - 0.0012, y0], [ro, y0 + 0.0016], [ro, y1 - 0.0016], [ro - 0.0012, y1], [ri, y1]].map(([r, y]) => new THREE.Vector2(r, y)), seg);
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setY(i, (pos.getY(i) - y0) / (y1 - y0));
  return g;
}

/** Volume del latte campionato: punti uniformi nel volume interno (per trovare il livello a bottiglia inclinata). */
function liquidSamples(n) {
  const side = LIQ.slice(1, -1).sort((a, b) => a[1] - b[1]);
  const rAt = (y) => {
    if (y <= side[0][1]) return side[0][0];
    for (let i = 1; i < side.length; i++) if (y <= side[i][1]) { const [r0, y0] = side[i - 1], [r1, y1] = side[i]; return r0 + (r1 - r0) * ((y - y0) / (y1 - y0)); }
    return side[side.length - 1][0];
  };
  const out = new Float32Array(n * 3);
  let seed = 11, k = 0;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const Y0 = -0.446, Y1 = 0.489, R = 0.184;
  while (k < n) {
    const x = (rnd() * 2 - 1) * R, z = (rnd() * 2 - 1) * R, y = Y0 + rnd() * (Y1 - Y0);
    if (Math.hypot(x, z) < rAt(y)) { out[k * 3] = x; out[k * 3 + 1] = y; out[k * 3 + 2] = z; k++; }
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Texture disegnate su canvas                                          */
/* ------------------------------------------------------------------ */
const CLOUD = 'M22 60a19 19 0 0 1-2-38A26 26 0 0 1 70 16a22 22 0 0 1 4 44Z';
const DROP = 'M20 0C24 14 40 24 40 37a20 19 0 0 1-40 0C0 24 16 14 20 0Z';

/** Etichetta a manica: fondo pieno, nuvola del marchio, nome del gusto, gocce sul retro. */
function drawLabel(c, v) {
  const W = c.width, H = c.height, x = c.getContext('2d');
  x.fillStyle = v.paper; x.fillRect(0, 0, W, H);
  x.fillStyle = v.ink; x.fillRect(0, 0, W, H * 0.035); x.fillRect(0, H * 0.965, W, H * 0.035);
  const cx = W / 2, cloud = new Path2D(CLOUD), drop = new Path2D(DROP);
  const cw = H * 0.4;
  x.save(); x.translate(cx - cw / 2, H * 0.1); x.scale(cw / 96, cw / 96); x.fillStyle = v.mark; x.fill(cloud); x.restore();
  x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  x.fillStyle = v.ink; x.font = `400 ${Math.round(H * 0.19)}px "Bagel Fat One", Figtree, sans-serif`;
  x.fillText('nuvola', cx, H * 0.59);
  x.fillStyle = v.nameCol; x.font = `400 ${Math.round(H * 0.16)}px "Bagel Fat One", Figtree, sans-serif`;
  x.fillText(v.title, cx, H * 0.79);
  x.fillStyle = v.ink; x.font = `700 ${Math.round(H * 0.05)}px Figtree, sans-serif`;
  x.fillText(v.desc.toUpperCase(), cx, H * 0.9);
  // retro: tre gocce e la frase del sito
  for (const wrap of [0, W]) {
    for (const [dx, dy, s] of [[0, 0.22, 1], [-0.045, 0.45, 0.8], [0.045, 0.45, 0.8]]) {
      const dw = H * 0.16 * s;
      x.save(); x.translate(wrap + dx * W - dw / 2, dy * H); x.scale(dw / 40, dw / 40); x.fillStyle = v.mark; x.fill(drop); x.restore();
    }
  }
  x.fillStyle = v.ink; x.font = `700 ${Math.round(H * 0.055)}px Figtree, sans-serif`;
  for (const wrap of [0, W]) { x.fillText('AGITA PRIMA', wrap, H * 0.8); x.fillText('DI VERSARE', wrap, H * 0.88); }
}

/** Condensa: goccioline come normal map (emisfere). */
function dropsNormalMap(S = 512) {
  const data = new Uint8Array(S * S * 4);
  for (let i = 0; i < S * S; i++) { data[i * 4] = 128; data[i * 4 + 1] = 128; data[i * 4 + 2] = 255; data[i * 4 + 3] = 255; }
  let seed = 5;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const sc = S / 512;
  for (let k = 0; k < 900; k++) {
    const r = (k < 60 ? 5 + rnd() * 7 : 1.4 + rnd() * 3.2) * sc, cx = rnd() * S, cy = rnd() * S, sy = 1 + rnd() * 0.25;
    for (let y = Math.floor(cy - r * sy) - 1; y <= cy + r * sy + 1; y++) {
      for (let x = Math.floor(cx - r) - 1; x <= cx + r + 1; x++) {
        const dx = (x - cx) / r, dy = (y - cy) / (r * sy), d2 = dx * dx + dy * dy;
        if (d2 >= 1) continue;
        const nz = Math.sqrt(1 - d2), X = ((x % S) + S) % S, Y = ((y % S) + S) % S, o = (Y * S + X) * 4;
        data[o] = 128 + dx * 120; data[o + 1] = 128 - dy * 120; data[o + 2] = 128 + nz * 127;
      }
    }
  }
  const t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3.4, 3.4);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
function radialTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.35, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/* ------------------------------------------------------------------ */
/* Gusti: stesso modello, liquido, tappo ed etichetta diversi           */
/* ------------------------------------------------------------------ */
export const VARIANTS = [
  { name: 'Avena', title: 'Avena', desc: "Bevanda d'avena · 1 litro", milk: '#f4e7c9', cap: '#ffd21f', paper: '#1b3bff', ink: '#fff7e6', mark: '#fff7e6', nameCol: '#ffd21f' },
  { name: 'Mandorla', title: 'Mandorla', desc: 'Bevanda di mandorla · 1 litro', milk: '#d9b388', cap: '#0a1466', paper: '#0a1466', ink: '#fff7e6', mark: '#ffd21f', nameCol: '#ffd21f' },
  { name: 'Tostata', title: 'Tostata', desc: 'Avena tostata · 1 litro', milk: '#c38a4a', cap: '#fff7e6', paper: '#ffd21f', ink: '#0a1466', mark: '#0a1466', nameCol: '#1b3bff' },
  { name: 'Barista', title: 'Barista', desc: 'Avena che monta · 1 litro', milk: '#fbf8f1', cap: '#1b3bff', paper: '#fff7e6', ink: '#0a1466', mark: '#1b3bff', nameCol: '#1b3bff' },
];

/* ------------------------------------------------------------------ */
/* Materiali                                                            */
/* ------------------------------------------------------------------ */
// onde della pozza (condivise tra superficie e fianco)
const WAVES = /* glsl */`
uniform vec4 uRip[8];
uniform vec3 uHit;
uniform float uTime;
uniform float uAmb;
float milkH( vec2 p ) {
  float h = uAmb * ( sin( p.x * 1.6 + uTime * 1.3 ) * 0.03 + sin( p.y * 2.2 - uTime * 1.05 + p.x * 0.7 ) * 0.022 + sin( p.x * 4.1 - uTime * 2.3 + p.y * 1.3 ) * 0.008 );
  for ( int i = 0; i < 8; i ++ ) {
    vec4 r = uRip[ i ];
    float age = uTime - r.z;
    if ( r.w <= 0.0 || age < 0.0 || age > 4.0 ) continue;
    float d = distance( p, r.xy ), front = age * 1.7;
    h += r.w * exp( - age * 1.2 ) * sin( d * 8.0 - age * 11.0 ) * exp( - d * 0.9 ) * ( 1.0 - smoothstep( front - 0.5, front, d ) );
  }
  float dh = distance( p, uHit.xy );
  h -= uHit.z * exp( - dh * dh * 9.0 ) * ( 0.8 + 0.2 * sin( uTime * 23.0 ) );
  h += uHit.z * 0.5 * exp( - pow( dh - 0.45, 2.0 ) * 30.0 ) * sin( dh * 10.0 - uTime * 9.0 );
  return h;
}`;

/** Vetro con transmission. La tela è trasparente: dove dietro il vetro non c'è niente la luce trasmessa diventa
 *  trasparenza vera (si vede la pagina) e restano riflessi, Fresnel e la rifrazione del latte. */
// Bordo e spessore del vetro (comune alle due versioni): il Fresnel accende il profilo (rim) e le zone dove il vetro è
// spesso (fondo, cordolo e labbro del collo) prendono un velo verde acqua un po' più coprente.
const GLASS_EDGE = /* glsl */`
  float nvNV = clamp( abs( dot( normal, normalize( vViewPosition ) ) ), 0.0, 1.0 );
  float nvF = pow( 1.0 - nvNV, 3.0 );
  float nvT = smoothstep( - 0.438, - 0.47, vOY ) + smoothstep( 0.37, 0.385, vOY ) * ( 1.0 - smoothstep( 0.405, 0.42, vOY ) ) * 0.7 + smoothstep( 0.472, 0.49, vOY ) * 0.8;
  float nvE = clamp( nvF * 0.85 + nvT * 0.55, 0.0, 1.0 );
  gl_FragColor.rgb += vec3( 0.78, 0.9, 0.93 ) * nvE * 0.34 + vec3( 1.0 ) * pow( nvF, 1.6 ) * 0.3;
  gl_FragColor.a = clamp( gl_FragColor.a + nvE * 0.24, 0.0, 1.0 );`;
function glassVertex(sh) {
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nvarying float vOY;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOY = position.y;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vOY;');
}
function glassMaterial(lite, drops) {
  const common = {
    color: 0xffffff, metalness: 0, roughness: 0.03, ior: 1.5, clearcoat: 0.35, clearcoatRoughness: 0.03,
    envMapIntensity: 0.95, specularIntensity: 1, normalMap: drops, normalScale: new THREE.Vector2(0.32, 0.32),
    // trasparente e premoltiplicato: si fonde con l'ombra che la tela disegna prima della bottiglia
    transparent: true, premultipliedAlpha: true,
  };
  if (!lite) {
    const m = new THREE.MeshPhysicalMaterial({ ...common, transmission: 1, thickness: 0.035, attenuationColor: new THREE.Color('#e2f2ea'), attenuationDistance: 0.9 });
    m.onBeforeCompile = (sh) => {
      glassVertex(sh);
      sh.fragmentShader = sh.fragmentShader.replace('material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );',
        `float nvCov = clamp( ( transmitted.a - 0.5 ) * 2.0, 0.0, 1.0 );
        transmitted.rgb = max( transmitted.rgb - ( 1.0 - nvCov ) * ( 1.0 - EnvironmentBRDF( n, v, material.specularColor, material.specularF90, material.roughness ) ), 0.0 );
        material.transmissionAlpha = mix( material.transmissionAlpha, nvCov, material.transmission );`)
        .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n' + GLASS_EDGE)
        .replace('#include <premultiplied_alpha_fragment>', '');
    };
    return m;
  }
  // versione leggera (mobile): niente secondo passaggio, trasparenza con Fresnel e riflessi pieni
  const m = new THREE.MeshPhysicalMaterial({ ...common, depthWrite: false });
  m.onBeforeCompile = (sh) => {
    glassVertex(sh);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <opaque_fragment>', `gl_FragColor = vec4( outgoingLight - totalDiffuse * 0.97, 0.06 );\n` + GLASS_EDGE)
      .replace('#include <premultiplied_alpha_fragment>', '');
  };
  return m;
}

/** Volume: i bordi della superficie (rispetto a chi guarda) scuriscono, così cilindro e spalla si leggono tondi. */
function roundShade(m, k) {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>
      gl_FragColor.rgb *= mix( ${k.toFixed(2)}, 1.0, smoothstep( 0.0, 0.62, clamp( abs( dot( normal, normalize( vViewPosition ) ) ), 0.0, 1.0 ) ) );`);
  };
  return m;
}

/** Latte: crema, poco ruvido, ior 1.33, luce che esce dal bordo (sottosuperficie simulata).
 *  Con `plane`: il volume è tagliato dal piano (pelo che resta orizzontale), le facce interne fanno da pelo. */
function milkMaterial(color, plane, lite = false) {
  const m = new THREE.MeshPhysicalMaterial({
    color, roughness: 0.26, metalness: 0, ior: 1.33, sheen: lite ? 0.25 : 0.6, sheenRoughness: 0.45, sheenColor: new THREE.Color('#ffffff'),
    clearcoat: 0.25, clearcoatRoughness: 0.2, envMapIntensity: 0.9, side: plane ? THREE.DoubleSide : THREE.FrontSide,
  });
  const u = { uN: { value: new THREE.Vector3(0, 1, 0) }, uC: { value: new THREE.Vector3() }, uH: { value: 10 }, uRip: { value: 0 }, uT: { value: 0 }, uSub: { value: new THREE.Color(color).multiplyScalar(lite ? 0.05 : 0.16) } };
  m.userData.u = u;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vWP; uniform vec3 uN; uniform vec3 uC; uniform float uH; uniform float uRip; uniform float uT; uniform vec3 uSub;`)
      .replace('#include <clipping_planes_fragment>', plane ? `#include <clipping_planes_fragment>
        vec3 nvRel = vWP - uC;
        float nvRipple = uRip * ( sin( dot( nvRel.xz, vec2( 9.0, 5.0 ) ) + uT * 6.0 ) * 0.5 + sin( dot( nvRel.xz, vec2( -4.0, 8.5 ) ) - uT * 4.3 ) * 0.5 );
        if ( dot( nvRel, uN ) > uH + nvRipple ) discard;` : '#include <clipping_planes_fragment>')
      .replace('#include <normal_fragment_begin>', plane ? `#include <normal_fragment_begin>
        if ( ! gl_FrontFacing ) { normal = normalize( ( viewMatrix * vec4( uN, 0.0 ) ).xyz ); }` : '#include <normal_fragment_begin>')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float nvRim = pow( 1.0 - clamp( abs( dot( normalize( vNormal ), normalize( vViewPosition ) ) ), 0.0, 1.0 ), 2.0 );
        totalEmissiveRadiance += uSub * ( 0.45 + nvRim * 0.4 );`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
        if ( ! gl_FrontFacing ) gl_FragColor.rgb *= 0.9;
        if ( gl_FrontFacing ) gl_FragColor.rgb *= mix( 0.66, 1.0, smoothstep( 0.0, 0.7, clamp( abs( dot( normal, normalize( vViewPosition ) ) ), 0.0, 1.0 ) ) );`);
  };
  return m;
}

/** Sagoma per l'ombra: bianco pieno (o velato per il vetro). Con `u` taglia il volume al pelo del latte, come il latte vero. */
function silMaterial(opacity = 1, u = null) {
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, side: u ? THREE.DoubleSide : THREE.FrontSide, toneMapped: false });
  if (u) {
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWP; uniform vec3 uN; uniform vec3 uC; uniform float uH;')
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif ( dot( vWP - uC, uN ) > uH ) discard;');
    };
  }
  return m;
}

/** Ombra proiettata: la sagoma della bottiglia (resa piccola, sfocata) disegnata sotto di lei, spostata in basso a destra
 *  come se la luce venisse dall'alto a sinistra, più un'ombra stretta e scura a ridosso del bordo (contatto). */
const FSQ_V = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }';
const BLUR_F = /* glsl */`
uniform sampler2D tMap; uniform vec2 uDir; varying vec2 vUv;
void main() {
  float a = 0.0;
  float w[7]; w[0] = 0.1585; w[1] = 0.1481; w[2] = 0.1207; w[3] = 0.0857; w[4] = 0.053; w[5] = 0.0286; w[6] = 0.0134;
  a += texture2D( tMap, vUv ).a * w[0];
  for ( int i = 1; i < 7; i ++ ) { a += ( texture2D( tMap, vUv + uDir * float( i ) ).a + texture2D( tMap, vUv - uDir * float( i ) ).a ) * w[i]; }
  gl_FragColor = vec4( 1.0, 1.0, 1.0, a );
}`;
const SHADOW_F = /* glsl */`
uniform sampler2D tSharp; uniform sampler2D tSoft; uniform vec2 uOffC; uniform vec2 uOffS; uniform vec2 uTx; uniform vec3 uCol; uniform float uC; uniform float uS;
varying vec2 vUv;
void main() {
  // contatto: cinque campioni ravvicinati (la sagoma è a un terzo della risoluzione, così non si vedono i gradini)
  vec2 p = vUv - uOffC;
  float c = texture2D( tSharp, p ).a * 0.28 + ( texture2D( tSharp, p + uTx ).a + texture2D( tSharp, p - uTx ).a
    + texture2D( tSharp, p + vec2( uTx.x, - uTx.y ) ).a + texture2D( tSharp, p - vec2( uTx.x, - uTx.y ) ).a ) * 0.18;
  float s = texture2D( tSoft, vUv - uOffS ).a;
  float a = 1.0 - ( 1.0 - c * uC ) * ( 1.0 - s * uS );
  gl_FragColor = vec4( uCol * a, a );
}`;

/* ------------------------------------------------------------------ */
/* Palcoscenico                                                         */
/* ------------------------------------------------------------------ */
export function createStage(canvas, { mobile = false, lite = mobile } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.NeutralToneMapping;     // tiene i colori del marchio (ACES vira il blu al viola)
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  // softbox da studio fotografico: una striscia alta davanti a sinistra (riflesso netto sul vetro, sull'etichetta e sul tappo),
  // una più stretta dietro a destra (luce di bordo) e un pannello in alto
  const strip = (w, h, x, y, z, k) => {
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide }));
    sm.position.set(x, y, z); sm.lookAt(0, y, 0); room.add(sm);
  };
  strip(1.6, 11, -5.2, 1.5, 4.2, 26);
  strip(0.9, 11, 5.6, 1, -2.6, 22);
  strip(0.7, 9, 6.2, 1, 3.4, 9);
  scene.environment = pmrem.fromScene(room, 0.02).texture;
  pmrem.dispose();
  scene.environmentRotation.set(0.15, -0.6, 0);

  const FOV = 28, CAM_Z = 10;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 80);
  camera.position.set(0, 0, CAM_Z);
  // luce chiave dall'alto a sinistra (la stessa direzione dell'ombra proiettata), controluce freddo a destra
  const key = new THREE.DirectionalLight(0xfff4e0, 2.3);
  key.position.set(-5, 6, 5);
  const rim = new THREE.DirectionalLight(0xdfe6ff, 1.9);
  rim.position.set(6, 2, -4);
  scene.add(key, rim, new THREE.HemisphereLight(0xffffff, 0x6f82ff, 0.2));

  const seg = mobile ? 56 : 96, div = mobile ? 4 : 6;
  const G = {
    glass: glassGeometry(seg, div), liquid: lathe(smoothProfile(LIQ, div), seg), cap: capGeometry(mobile ? 240 : 360),
    label: labelGeometry(seg), back: new THREE.CylinderGeometry(LABEL.ri, LABEL.ri, LABEL.y1 - LABEL.y0, seg, 1, true).translate(0, (LABEL.y0 + LABEL.y1) / 2, 0),
    ring: new THREE.LatheGeometry(RING.map(([r, y]) => new THREE.Vector2(r, y)), seg),
    shadow: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
  };
  const drops = dropsNormalMap(mobile ? 256 : 512);
  const mGlass = glassMaterial(lite, drops);
  const mBack = new THREE.MeshStandardMaterial({ color: '#f3efe6', roughness: 0.9, side: THREE.BackSide });
  const tShadow = radialTexture();
  const samples = liquidSamples(mobile ? 900 : 1400), heights = new Float32Array(samples.length / 3);

  const labels = [];
  const casters = [], silSolid = silMaterial(1);
  const bottles = VARIANTS.map((v, i) => {
    const lc = document.createElement('canvas');
    lc.width = mobile ? 1024 : 2048; lc.height = Math.round(lc.width * ((LABEL.y1 - LABEL.y0) / (Math.PI * 2 * LABEL.ro)));
    drawLabel(lc, v);
    const tLabel = new THREE.CanvasTexture(lc);
    tLabel.colorSpace = THREE.SRGBColorSpace; tLabel.anisotropy = 8; tLabel.wrapS = THREE.RepeatWrapping;
    labels.push([lc, v, tLabel]);
    const mLabel = roundShade(new THREE.MeshPhysicalMaterial({ map: tLabel, roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.08, envMapIntensity: 0.85 }), 0.6);
    const mCap = roundShade(new THREE.MeshPhysicalMaterial({ color: v.cap, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.12, envMapIntensity: 1 }), 0.62);
    const mMilk = milkMaterial(v.milk, true, lite);      // nel vetro leggero il latte si vede diretto: meno luce propria
    const group = new THREE.Group();
    group.rotation.order = 'ZXY';                       // prima gira su sé stessa (Y), poi si inclina (X), poi rolla (Z)
    const glass = new THREE.Mesh(G.glass, mGlass);
    const liquid = new THREE.Mesh(G.liquid, mMilk);
    const cap = new THREE.Mesh(G.cap, mCap);
    cap.position.y = CAP_C;
    group.add(liquid, new THREE.Mesh(G.back, mBack), new THREE.Mesh(G.label, mLabel), new THREE.Mesh(G.ring, mCap), cap, glass);
    group.visible = false;
    const shadow = new THREE.Mesh(G.shadow, new THREE.MeshBasicMaterial({ color: 0x000a30, map: tShadow, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.4 }));
    shadow.visible = false; shadow.renderOrder = -1;
    scene.add(group, shadow);
    casters.push([liquid, silMaterial(1, mMilk.userData.u)], [glass, silMaterial(0.3)]);
    group.children.forEach((o) => { if (o !== liquid && o !== glass) casters.push([o, silSolid]); });
    return {
      i, group, cap, v, liquid, shadow, mMilk, fill: 0.88, s: 1, shadowK: 1,
      slosh: { x: 0, z: 0, vx: 0, vz: 0, init: false, pos: new THREE.Vector3(), vel: new THREE.Vector3(), axis: new THREE.Vector3(0, 1, 0), ag: 0 },
    };
  });
  // l'etichetta usa i font del sito: la ridisegno quando sono pronti
  if (document.fonts) document.fonts.ready.then(() => labels.forEach(([c, v, t]) => { drawLabel(c, v); t.needsUpdate = true; }));

  /* ---------------- versata: metaball ---------------- */
  const mStream = milkMaterial(VARIANTS[0].milk, false);
  const RES = mobile ? 34 : 46;
  const mc = new MarchingCubes(RES, mStream, false, false, 60000);
  mc.isolation = 80; mc.frustumCulled = false; mc.visible = false;
  scene.add(mc);
  const parts = [];
  const stream = { bottle: null, flow: 0, acc: 0, target: null, box: { c: new THREE.Vector3(), h: 1, init: false } };

  /* ---------------- pozza: pelo con onde + fianco del colore esatto della pagina ---------------- */
  const poolW = { value: 20 };
  const poolU = { uRip: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -9, 0)) }, uHit: { value: new THREE.Vector3(0, 0, 0) }, uTime: { value: 0 }, uAmb: { value: 1 }, uW: poolW };
  const POOL_D = 9;
  const gSurf = new THREE.PlaneGeometry(1, POOL_D, mobile ? 70 : 120, mobile ? 30 : 46).rotateX(-Math.PI / 2).translate(0, 0, -POOL_D / 2);
  const mSurf = new THREE.MeshPhysicalMaterial({ color: '#f6e9cf', emissive: '#fff7e6', emissiveIntensity: 0.35, roughness: 0.14, ior: 1.33, clearcoat: 0.4, clearcoatRoughness: 0.08, sheen: 0.5, sheenColor: new THREE.Color('#ffffff'), envMapIntensity: 1 });
  mSurf.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, poolU);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uW;\n' + WAVES)
      .replace('#include <beginnormal_vertex>', `vec2 nvP = vec2( position.x * uW, position.z );
        float nvE = 0.04;
        float nvH0 = milkH( nvP ), nvHx = milkH( nvP + vec2( nvE, 0.0 ) ), nvHz = milkH( nvP + vec2( 0.0, nvE ) );
        vec3 objectNormal = normalize( vec3( - ( nvHx - nvH0 ) / nvE, 1.0, - ( nvHz - nvH0 ) / nvE ) );`)
      .replace('#include <begin_vertex>', 'vec3 transformed = vec3( position.x * uW, nvH0, position.z );');
  };
  const surf = new THREE.Mesh(gSurf, mSurf);
  surf.frustumCulled = false;
  const mSkirt = new THREE.MeshBasicMaterial({ color: '#fff7e6', toneMapped: false });
  mSkirt.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, poolU);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uW;\n' + WAVES)
      .replace('#include <begin_vertex>', 'vec3 transformed = vec3( position.x * uW, position.y + ( position.y > -0.001 ? milkH( vec2( position.x * uW, 0.0 ) ) + 0.003 : 0.0 ), position.z );');
  };
  const skirt = new THREE.Mesh(new THREE.PlaneGeometry(1, 14, mobile ? 70 : 120, 1).translate(0, -7, 0), mSkirt);
  skirt.frustumCulled = false;
  const pool = { level: 0, group: new THREE.Group(), front: 1.6, rip: 0, lastRip: -9, y: -9 };
  pool.group.add(surf, skirt);
  pool.group.visible = false;
  scene.add(pool.group);

  /* ---------------- tazza (come si usa) ---------------- */
  const CUP_OUT = [[0, -0.5], [0.3, -0.5], [0.4, -0.48], [0.47, -0.42], [0.52, -0.3], [0.55, -0.05], [0.57, 0.3], [0.58, 0.47], [0.575, 0.5], [0.555, 0.505], [0.54, 0.49],
    [0.53, 0.3], [0.51, -0.05], [0.48, -0.28], [0.43, -0.38], [0.3, -0.42], [0, -0.42]];
  const gCup = lathe(smoothProfile(CUP_OUT, div), seg);
  const handleCurve = new THREE.CubicBezierCurve3(new THREE.Vector3(0.53, 0.3, 0), new THREE.Vector3(0.98, 0.36, 0), new THREE.Vector3(0.95, -0.24, 0), new THREE.Vector3(0.5, -0.18, 0));
  const gHandle = new THREE.TubeGeometry(handleCurve, 40, 0.06, 12, false);
  const mCup = new THREE.MeshPhysicalMaterial({ color: '#0a1466', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1 });
  const cupMilkMat = milkMaterial('#fff3df', true);
  const CUP_LIQ = [[0, -0.415], [0.3, -0.415], [0.425, -0.375], [0.475, -0.28], [0.505, -0.05], [0.525, 0.3], [0.535, 0.49], [0, 0.49]];
  const cupG = new THREE.Group();
  const cupLiq = new THREE.Mesh(lathe(CUP_LIQ.map(([r, y]) => new THREE.Vector2(r, y)), seg), cupMilkMat);
  cupG.add(new THREE.Mesh(gCup, mCup), new THREE.Mesh(gHandle, mCup), cupLiq);
  const cupShadow = new THREE.Mesh(G.shadow, new THREE.MeshBasicMaterial({ color: 0x2a1c00, map: tShadow, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.35 }));
  cupG.visible = false; cupShadow.visible = false;
  scene.add(cupG, cupShadow);
  cupG.children.forEach((o) => casters.push([o, o === cupLiq ? silMaterial(1, cupMilkMat.userData.u) : silSolid]));
  casters.push([mc, silSolid]);

  /* ---------------- ombra proiettata (sagoma sfocata in tre passaggi piccoli) ---------------- */
  const rtOpt = { type: THREE.UnsignedByteType, depthBuffer: true, stencilBuffer: false };
  const rtSil = new THREE.WebGLRenderTarget(4, 4, rtOpt), rtA = new THREE.WebGLRenderTarget(4, 4, { ...rtOpt, depthBuffer: false }), rtB = rtA.clone();
  const fsq = new THREE.PlaneGeometry(2, 2), oCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mBlur = new THREE.ShaderMaterial({ vertexShader: FSQ_V, fragmentShader: BLUR_F, uniforms: { tMap: { value: null }, uDir: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false });
  const mShade = new THREE.ShaderMaterial({
    vertexShader: FSQ_V, fragmentShader: SHADOW_F, transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false,
    uniforms: { tSharp: { value: rtSil.texture }, tSoft: { value: rtB.texture }, uOffC: { value: new THREE.Vector2() }, uOffS: { value: new THREE.Vector2() }, uTx: { value: new THREE.Vector2() }, uCol: { value: new THREE.Color('#030a48') }, uC: { value: 0.5 }, uS: { value: 0.6 } },
  });
  mShade.blending = THREE.CustomBlending; mShade.blendSrc = THREE.OneFactor; mShade.blendDst = THREE.OneMinusSrcAlphaFactor;
  const qBlur = new THREE.Mesh(fsq, mBlur), qShade = new THREE.Mesh(fsq, mShade);
  qBlur.frustumCulled = qShade.frustumCulled = false;
  const sBlur = new THREE.Scene(), sShade = new THREE.Scene();
  sBlur.add(qBlur); sShade.add(qShade);
  const hidden = [];
  const cup = { on: false, fill: 0, foam: 0, rect: null, s: 1, slosh: { x: 0, z: 0, vx: 0, vz: 0 }, surfY: -9 };

  const st = { renderer, scene, camera, bottles, stream, pool, cup, W: 1, H: 1, upp: 1, visH: 1, CAM_Z, tan: Math.tan((FOV * Math.PI) / 360), time: 0, lite };
  st.resize = () => {
    const W = window.innerWidth, H = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
    renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    st.W = W; st.H = H; st.visH = 2 * CAM_Z * st.tan; st.upp = st.visH / H;
    // l'ombra si calcola a un terzo della risoluzione CSS: è morbida, non serve di più
    const sw = Math.max(8, Math.ceil(W / 3)), sh = Math.max(8, Math.ceil(H / 3));
    rtSil.setSize(sw, sh); rtA.setSize(sw, sh); rtB.setSize(sw, sh);
    st.shadowTexel = [1 / sw, 1 / sh];
  };
  st.resize();

  const D2R = Math.PI / 180;
  /** Posa in coordinate di schermo: centro e altezza in px, angoli in gradi (roll orario come in CSS).
   *  fill: livello del latte (0..1 del volume), shadow: intensità dell'ombra di contatto. */
  st.place = (b, o) => {
    const g = b.group, s = o.h * st.upp * (o.scale || 1);
    g.visible = true;
    g.position.set((o.cx - st.W / 2) * st.upp, -(o.cy - st.H / 2) * st.upp, o.z || 0);
    g.scale.set(s, s * (o.squash || 1), s);
    g.rotation.set((o.pitch || 0) * D2R, (o.spin || 0) * D2R, -(o.roll || 0) * D2R);
    b.s = s;
    if (o.fill !== undefined) b.fill = o.fill;
    b.shadowK = o.shadow === undefined ? 1 : o.shadow;
    // tappo: c da 0 (avvitato) a 1 (volato via); prima si svita (gira e sale), poi salta
    const c = o.cap || 0, unscrew = clamp(c / 0.35, 0, 1), fly = clamp((c - 0.35) / 0.65, 0, 1);
    b.cap.visible = c < 0.995;
    b.cap.position.set(fly * fly * 0.55, CAP_C + unscrew * 0.035 + fly * 0.9, fly * 0.7);
    b.cap.rotation.set(fly * 2.6, -unscrew * Math.PI * 2.4 + fly * 9, -fly * 1.9);
  };
  const v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), q = new THREE.Quaternion();
  /** Punto locale della bottiglia proiettato sullo schermo (px). */
  st.project = (b, x, y, z) => {
    b.group.updateMatrixWorld();
    v3.set(x, y, z).applyMatrix4(b.group.matrixWorld).project(camera);
    return { x: (v3.x * 0.5 + 0.5) * st.W, y: (-v3.y * 0.5 + 0.5) * st.H };
  };
  /** Da pixel dello schermo a coordinate del mondo sul piano a profondità z. */
  const toWorld = (px, py, z = 0) => {
    const d = camera.position.z - z, k = d * st.tan;
    return new THREE.Vector3(camera.position.x + ((px / st.W) * 2 - 1) * k * camera.aspect, camera.position.y + (1 - (py / st.H) * 2) * k, z);
  };
  st.toWorld = toWorld;

  /* ---------------- fisica del liquido nella bottiglia ---------------- */
  const nLocal = new THREE.Vector3(), N = new THREE.Vector3();
  function updateLiquid(b, dt) {
    const g = b.group, sl = b.slosh, u = b.mMilk.userData.u;
    g.updateMatrixWorld();
    const axis = v3.set(0, 1, 0).applyQuaternion(g.quaternion);
    const pos = v4.copy(g.position).divideScalar(Math.max(b.s, 1e-3));
    if (!sl.init) { sl.pos.copy(pos); sl.vel.set(0, 0, 0); sl.axis.copy(axis); sl.init = true; }
    const h = Math.max(dt, 1 / 240);
    const vx = (pos.x - sl.pos.x) / h, vz = (pos.z - sl.pos.z) / h;
    const ax = clamp((vx - sl.vel.x) / h, -40, 40), az = clamp((vz - sl.vel.z) / h, -40, 40);
    const wx = clamp((axis.x - sl.axis.x) / h, -12, 12), wz = clamp((axis.z - sl.axis.z) / h, -12, 12);
    sl.pos.copy(pos); sl.vel.set(vx, 0, vz); sl.axis.copy(axis);
    // molla smorzata: il pelo resta indietro quando la bottiglia accelera o si inclina, poi oscilla e si calma
    const fx = -ax * 0.012 - wx * 0.22, fz = -az * 0.012 - wz * 0.22;
    const k = 70, c = 3.2;
    sl.vx += (-k * sl.x - c * sl.vx + fx * k) * h; sl.vz += (-k * sl.z - c * sl.vz + fz * k) * h;
    sl.x = clamp(sl.x + sl.vx * h, -0.6, 0.6); sl.z = clamp(sl.z + sl.vz * h, -0.6, 0.6);
    sl.ag += (Math.min(1, Math.hypot(sl.x, sl.z) * 3 + Math.hypot(sl.vx, sl.vz) * 0.2) - sl.ag) * Math.min(1, h * 4);
    N.set(sl.x, 1, sl.z).normalize();
    // livello: il pelo sta all'altezza che lascia sotto di sé la frazione "fill" del volume, comunque sia inclinata
    q.copy(g.quaternion).invert();
    nLocal.copy(N).applyQuaternion(q);
    const n = heights.length;
    for (let i = 0; i < n; i++) heights[i] = samples[i * 3] * nLocal.x + samples[i * 3 + 1] * nLocal.y + samples[i * 3 + 2] * nLocal.z;
    heights.sort();
    const f = clamp(b.fill, 0, 1);
    b.liquid.visible = f > 0.004;
    const hl = f >= 0.999 ? 1 : heights[Math.min(n - 1, Math.floor(f * n))];
    u.uN.value.copy(N); u.uC.value.copy(g.position); u.uH.value = hl * b.s;
    u.uRip.value = (0.002 + sl.ag * 0.006) * b.s; u.uT.value = st.time;
  }

  /* ---------------- gocce e versata ---------------- */
  const GRAV = 9.5;
  function emit(x, y, z, vx, vy, vz, r) { if (parts.length < (mobile ? 80 : 130)) parts.push({ x, y, z, vx, vy, vz, r, r0: r, age: 0 }); }
  st.splash = (p, n = 6, r = 0.05) => { for (let i = 0; i < n; i++) emit(p.x, p.y, p.z, (Math.random() - 0.5) * 1.6, 1 + Math.random() * 1.6, (Math.random() - 0.5) * 0.8, r * (0.6 + Math.random() * 0.6)); };
  st.drip = (p, r = 0.05) => emit(p.x, p.y, p.z, (Math.random() - 0.5) * 0.1, -0.2, 0, r);
  function floorAt(x, z) {
    if (stream.target === 'pool' && pool.group.visible) return pool.y;
    if (stream.target === 'cup' && cup.on && cup.rect) {
      const dx = x - cupG.position.x, dz = z - cupG.position.z;
      if (Math.abs(dx) < 0.42 * cup.s && Math.abs(dz) < 0.9 * cup.s) return cup.surfY;
    }
    return camera.position.y - st.visH * 0.75;
  }
  function addRipple(x, z, amp) {
    const now = st.time;
    if (now - pool.lastRip < 0.1) return;
    pool.lastRip = now;
    pool.rip = (pool.rip + 1) % 8;
    poolU.uRip.value[pool.rip].set(x - pool.group.position.x, z - pool.group.position.z, now, amp);
  }
  function stepParts(dt) {
    const b = stream.bottle;
    if (b && stream.flow > 0.02 && b.group.visible) {
      b.group.updateMatrixWorld();
      const axis = v3.set(0, 1, 0).applyQuaternion(b.group.quaternion).normalize();
      const mouth = v4.set(0, 0.46, 0).applyMatrix4(b.group.matrixWorld);
      const s = b.s, rate = 75 * (mobile ? 0.7 : 1), sp = (0.9 + stream.flow * 0.5) * Math.sqrt(s / 3);
      const r0 = 0.036 * s * (0.55 + 0.45 * stream.flow);
      stream.acc += dt * rate;
      const nEm = Math.floor(stream.acc); stream.acc -= nEm;
      for (let i = 0; i < nEm; i++) {
        const age = (i / Math.max(1, nEm)) * dt, j = (Math.random() - 0.5) * r0 * 0.25;
        const vx = axis.x * sp + (Math.random() - 0.5) * 0.04, vy = axis.y * sp, vz = axis.z * sp;
        emit(mouth.x + vx * age + j, mouth.y + vy * age - 0.5 * GRAV * age * age, mouth.z + vz * age, vx, vy - GRAV * age, vz, r0 * (0.85 + Math.random() * 0.3));
      }
    }
    for (let k = parts.length - 1; k >= 0; k--) {
      const p = parts[k];
      p.age += dt; p.vy -= GRAV * dt;
      // verso la tazza il getto resta nel piano della tazza, così ci cade dentro e il bordo davanti lo copre
      // verso la pozza resta dietro il suo bordo davanti, che lo nasconde dove entra
      const zt = stream.target === 'cup' && cup.on ? cupG.position.z : stream.target === 'pool' ? Math.min(0, pool.front - 0.6) : null;
      if (zt !== null) p.vz += ((zt - p.z) * 8 - p.vz * 3) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      // il getto si assottiglia accelerando (portata costante)
      const sp = Math.hypot(p.vx, p.vy, p.vz);
      p.r = p.r0 * clamp(Math.sqrt(1.4 / Math.max(1.4, sp)), 0.45, 1);
      const fl = floorAt(p.x, p.z);
      if (p.y < fl) {
        if (stream.target === 'pool' && pool.group.visible) {
          addRipple(p.x, p.z, clamp(p.r * 1.2, 0.02, 0.09));
          if (p.r0 > 0.05 && Math.random() < 0.03) st.splash({ x: p.x, y: fl + 0.02, z: p.z }, 2, p.r * 0.8);
        } else if (stream.target === 'cup' && cup.on) {
          cup.slosh.vx += (Math.random() - 0.5) * 0.5; cup.slosh.vz += (Math.random() - 0.5) * 0.5;
        }
        parts[k] = parts[parts.length - 1]; parts.pop();
      }
    }
    // dove il getto entra nella pozza: un cratere che vibra e un anello d'onda
    if (stream.target === 'pool' && stream.bottle && stream.flow > 0.05) {
      let hx = 0, hz = 0, n = 0;
      for (const p of parts) if (p.y < pool.y + 0.6) { hx += p.x; hz += p.z; n++; }
      if (n) poolU.uHit.value.set(hx / n - pool.group.position.x, hz / n - pool.group.position.z, 0.08 * stream.flow);
    } else poolU.uHit.value.z *= 0.9;
  }
  const balls = [];
  function updateMC() {
    balls.length = 0;
    for (const p of parts) balls.push(p.x, p.y, p.z, p.r);
    // schiuma sulla tazza: una nuvola di bolle che cresce
    if (cup.on && cup.foam > 0.01) {
      const s = cup.s, f = cup.foam, base = cup.surfY;
      const FO = [[0, 0.1, 0, 0.27], [-0.22, 0.05, 0.05, 0.2], [0.24, 0.04, -0.02, 0.19], [0.08, 0.24, 0.04, 0.18], [-0.12, 0.2, -0.06, 0.16], [0.2, 0.18, 0.08, 0.13], [-0.3, 0.01, -0.1, 0.12], [0.32, 0.0, 0.12, 0.11], [0, 0.03, 0.25, 0.18], [0, 0.02, -0.25, 0.18]];
      for (let i = 0; i < FO.length; i++) {
        const [x, y, z, r] = FO[i], k = clamp(f * 1.4 - i * 0.04, 0, 1);
        if (k <= 0) continue;
        const wob = Math.sin(st.time * 2 + i) * 0.01;
        balls.push(cupG.position.x + x * s, base + (y * k + wob) * s, cupG.position.z + z * s, r * s * k);
      }
    }
    const nb = balls.length / 4;
    mc.visible = nb > 0;
    if (!nb) { stream.box.init = false; return; }
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < nb; i++) {
      const x = balls[i * 4], y = balls[i * 4 + 1], z = balls[i * 4 + 2], r = balls[i * 4 + 3] * 2.9;
      x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); z0 = Math.min(z0, z - r); z1 = Math.max(z1, z + r);
    }
    const bx = stream.box, half = Math.max(x1 - x0, y1 - y0, z1 - z0) / 2 * 1.08 + 0.02;
    // la scatola cresce subito e si stringe piano: meno tremolio della superficie
    if (!bx.init || half > bx.h) bx.h = half; else bx.h += (half - bx.h) * 0.08;
    bx.c.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); bx.init = true;
    mc.position.copy(bx.c); mc.scale.setScalar(bx.h);
    mc.reset();
    const sub = 12, iso = mc.isolation, k2 = 2 * bx.h;
    for (let i = 0; i < nb; i++) {
      const r = Math.max(balls[i * 4 + 3] / k2, 1.15 / RES);       // mai più sottile di una cella: niente buchi nel getto
      mc.addBall((balls[i * 4] - bx.c.x) / k2 + 0.5, (balls[i * 4 + 1] - bx.c.y) / k2 + 0.5, (balls[i * 4 + 2] - bx.c.z) / k2 + 0.5, r * r * (iso + sub), sub);
    }
    mc.update();
  }

  /* ---------------- pozza ---------------- */
  function updatePool() {
    const on = pool.level > 0.001;
    pool.group.visible = on;
    if (!on) return;
    // il bordo davanti della pozza sta all'altezza di schermo data dal livello (0 = fondo, 1 = cima)
    const zf = pool.front, d = camera.position.z - zf, py = st.H * (1 - pool.level);
    const y = camera.position.y + (1 - (py / st.H) * 2) * d * st.tan;
    pool.y = y;
    pool.group.position.set(camera.position.x, y, zf);
    poolW.value = 2 * (camera.position.z - zf + POOL_D) * st.tan * camera.aspect * 1.15 + 2;
    surf.visible = y < camera.position.y - 0.02;
  }

  /* ---------------- tazza ---------------- */
  const CUP_TILT = 0.3;
  function updateCup(dt) {
    const on = cup.on && cup.rect;
    cupG.visible = !!on; cupShadow.visible = !!on;
    if (!on) return;
    const r = cup.rect, s = r.h * st.upp;
    cup.s = s;
    const p = toWorld(r.cx, r.cy, 0);
    cupG.position.copy(p); cupG.scale.setScalar(s);
    cupG.rotation.set(CUP_TILT, -0.55, 0);
    cupShadow.position.set(p.x + 0.04 * s, p.y - 0.47 * s, p.z);
    cupShadow.scale.set(s * 1.9, 1, s * 1.1); cupShadow.rotation.x = 0.5;
    const sl = cup.slosh, h = Math.max(dt, 1 / 240);
    sl.vx += (-90 * sl.x - 4 * sl.vx) * h; sl.vz += (-90 * sl.z - 4 * sl.vz) * h;
    sl.x = clamp(sl.x + sl.vx * h, -0.25, 0.25); sl.z = clamp(sl.z + sl.vz * h, -0.25, 0.25);
    const u = cupMilkMat.userData.u;
    N.set(sl.x, 1, sl.z).normalize();
    const lv = -0.415 + cup.fill * 0.84;               // quota locale del pelo
    cupLiq.visible = cup.fill > 0.01;
    cupG.updateMatrixWorld();
    const cy = Math.cos(CUP_TILT);
    u.uN.value.copy(N); u.uC.value.copy(cupG.position); u.uH.value = lv * s * cy;
    u.uRip.value = 0.004 * s + Math.hypot(sl.vx, sl.vz) * 0.002 * s; u.uT.value = st.time;
    cup.surfY = cupG.position.y + lv * s * cy;
  }

  st.render = (dt = 1 / 60) => {
    dt = Math.min(Math.max(dt, 0), 1 / 20);
    st.time += dt;
    poolU.uTime.value = st.time;
    for (const b of bottles) {
      if (!b.group.visible) { b.shadow.visible = false; b.slosh.init = false; continue; }
      updateLiquid(b, dt);
      // ombra di contatto: sotto il fondo, sparisce se la bottiglia si inclina
      const g = b.group, axis = v3.set(0, 1, 0).applyQuaternion(g.quaternion);
      const base = v4.set(0, -0.5, 0).applyMatrix4(g.matrixWorld);
      const k = clamp((axis.y - 0.75) / 0.25, 0, 1) * b.shadowK;
      b.shadow.visible = k > 0.02;
      b.shadow.position.set(base.x + 0.02 * b.s, base.y - 0.004 * b.s, base.z);
      b.shadow.scale.set(b.s * 0.78, 1, b.s * 0.42);
      b.shadow.rotation.x = 0.35;
      b.shadow.material.opacity = 0.42 * k;
    }
    if (stream.bottle) mStream.color.set(stream.bottle.v.milk);
    updatePool();
    updateCup(dt);
    stepParts(dt);
    updateMC();
    const casting = bottles.some((b) => b.group.visible) || cupG.visible || mc.visible;
    if (!casting || st.shadowK <= 0.01) { renderer.render(scene, camera); return; }
    // 1) sagoma: solo gli oggetti che fanno ombra, in bianco (il vetro velato, il latte tagliato al pelo)
    hidden.length = 0;
    for (const o of [pool.group, cupShadow, ...bottles.map((b) => b.shadow)]) if (o.visible) { o.visible = false; hidden.push(o); }
    for (const c of casters) { c[2] = c[0].material; c[0].material = c[1]; }
    renderer.setRenderTarget(rtSil); renderer.clear(); renderer.render(scene, camera);
    for (const c of casters) c[0].material = c[2];
    for (const o of hidden) o.visible = true;
    // 2) sfocatura separabile (orizzontale, verticale)
    const [tx, ty] = st.shadowTexel, R = st.H / 900;     // raggio in proporzione allo schermo
    mBlur.uniforms.tMap.value = rtSil.texture; mBlur.uniforms.uDir.value.set(tx * 2.5 * R, 0);
    renderer.setRenderTarget(rtA); renderer.render(sBlur, oCam);
    mBlur.uniforms.tMap.value = rtA.texture; mBlur.uniforms.uDir.value.set(0, ty * 2.5 * R);
    renderer.setRenderTarget(rtB); renderer.render(sBlur, oCam);
    // 3) ombra sulla tela vuota, poi la scena sopra (il vetro trasparente lascia vedere l'ombra dietro di sé)
    const sh = mShade.uniforms, k = st.shadowK, off = st.shadowOff;
    sh.uOffC.value.set(off * 0.2 * R / st.W, -off * 0.3 * R / st.H);
    sh.uOffS.value.set(off * R / st.W, -off * 1.45 * R / st.H);
    sh.uTx.value.set(tx * 1.1, ty * 1.1);
    sh.uC.value = 0.62 * k; sh.uS.value = 0.58 * k;
    renderer.setRenderTarget(null);
    renderer.clear();
    renderer.render(sShade, oCam);
    renderer.autoClear = false;
    renderer.render(scene, camera);
    renderer.autoClear = true;
  };
  st.shadowK = 1;                                       // intensità dell'ombra proiettata (0 la spegne)
  st.shadowOff = 44;                                    // spostamento dell'ombra in px a 900 px di altezza
  st.busy = () => parts.length > 0 || pool.group.visible || cup.on;
  st.clear = () => renderer.clear();
  st.warm = () => {
    bottles.forEach((b) => { b.group.visible = true; });
    pool.group.visible = true; cupG.visible = true; mc.visible = true;
    renderer.compile(scene, camera);
    for (const c of casters) { c[2] = c[0].material; c[0].material = c[1]; }
    renderer.compile(scene, camera);
    for (const c of casters) c[0].material = c[2];
    renderer.compile(sBlur, oCam); renderer.compile(sShade, oCam);
    bottles.forEach((b) => { b.group.visible = false; });
    pool.group.visible = false; cupG.visible = false; mc.visible = false;
  };
  return st;
}
