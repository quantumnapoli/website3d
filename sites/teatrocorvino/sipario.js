// TEATRO CORVINO — il sipario: due teli di velluto con pieghe vere (la stoffa in più finisce nelle pieghe)
// e peso vero: ogni telo è una griglia di catene appese ai ganci, l'orlo arriva dopo la cima.
import * as THREE from 'three';

const COL = 12, RIG = 11, ALT = 10.4, G = 9.8;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

const PIEGHE = /* glsl */`
  uniform sampler2D uSim; uniform float uLato, uFuori, uDentro, uPieghe, uAlt, uAp, uAmp, uT;
  float rnd(float n){ return fract(sin(n * 127.1) * 43758.5453); }
  float noi(float x){ float i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(rnd(i), rnd(i+1.), f); }
  vec2 sim(vec2 uv){ return texture2D(uSim, vec2((uv.x*${COL - 1}.+.5)/${COL}., (uv.y*${RIG - 1}.+.5)/${RIG}.)).rg; }
  // u: dal bordo esterno (0) al bordo che si apre (1); v: dalla cima (0) all'orlo (1)
  float fase(vec2 q){ return 6.28318 * (uPieghe * q.x + (noi(q.x * uPieghe * .55 + uLato * 9.) - .5) * .85) + (noi(q.x * 9. + 3. + uLato) - .5) * 2.2 * q.y * q.y; }
  float ampiezza(vec2 q){ return uAmp * mix(.62, 1.12, noi(q.x * uPieghe * .8 + 20. + uLato * 5.)) * mix(.42, 1., smoothstep(0., .22, q.y)) * mix(.94, 1.1, q.y); }
  float profilo(float f){ return sin(f) + .16 * sin(2. * f + .7); }
  float corsa(float u){ float p = 1. + 1.5 * sin(3.14159 * clamp(uAp, 0., 1.)); return 1. - pow(1. - u, p); }
  vec3 stoffa(vec2 q){
    float f = fase(q), a = ampiezza(q), g = corsa(q.x); vec2 s = sim(vec2(q.x, q.y));
    float x = mix(uFuori, uDentro, g) + .2 * a * sin(2. * f) + s.x;
    float z = a * profilo(f) + s.y + .02 * sin(uT * .8 + q.x * 14. + q.y * 3.) * q.y;
    float y = uAlt * (1. - q.y) + .035 * sin(f * .5 + 1.) * q.y;
    return vec3(x * uLato, y, z);
  }`;

export function creaSipario({ scuro = 1 } = {}) {
  const gruppo = new THREE.Group(), comuni = {
    uAlt: { value: ALT }, uAmp: { value: 0.3 }, uPieghe: { value: 14 }, uFuori: { value: 10.5 }, uT: { value: 0 }, uAp: { value: 0 },
    uNome: { value: null }, uNomeBox: { value: new THREE.Vector4(-6, 1, 12, 6) }, uTinta: { value: new THREE.Color('#1c2fe0') }, uVernice: { value: new THREE.Color('#ffc1dc') },
    uFaro: { value: new THREE.Vector4(0, 3.4, 5.2, 1) }, uCorvo: { value: null }, uCorvoBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uCorvoZ: { value: 3 }, uCorvoOp: { value: 0 }, uLume: { value: new THREE.Vector3(-9, 5.5, 10) }, uSala: { value: 1 },
  };
  const geo = new THREE.PlaneGeometry(1, 1, 420, 34), teli = [-1, 1].map((lato) => {
    const dati = new Float32Array(COL * RIG * 4), tex = new THREE.DataTexture(dati, COL, RIG, THREE.RGBAFormat, THREE.FloatType);
    tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
    const mat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: { ...comuni, uLato: { value: lato }, uDentro: { value: 0 }, uSim: { value: tex } },
      vertexShader: PIEGHE + /* glsl */`
        varying vec3 vP, vN; varying vec2 vQ; varying float vF, vX0;
        void main(){ vec2 q = vec2(uv.x, 1. - uv.y); float e = .0011;
          vec3 p = stoffa(q), a = stoffa(q + vec2(e, 0.)), b = stoffa(q - vec2(e, 0.)), c = stoffa(q + vec2(0., .012)), d = stoffa(q - vec2(0., .012));
          vec3 n = normalize(cross(a - b, d - c)); vN = n * uLato; vP = p; vQ = q; vF = fase(q); vX0 = uLato * mix(uFuori, 0., q.x);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
      fragmentShader: PIEGHE + /* glsl */`
        uniform sampler2D uNome, uCorvo; uniform vec4 uNomeBox, uFaro, uCorvoBox; uniform vec3 uTinta, uVernice, uLume; uniform float uCorvoZ, uCorvoOp, uSala;
        varying vec3 vP, vN; varying vec2 vQ; varying float vF, vX0;
        float h2(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
        void main(){
          vec3 V = normalize(cameraPosition - vP), N = normalize(vN); if (dot(N, V) < 0.) N = -N;
          // il pelo del velluto non è mai pettinato uguale
          float pelo = n2(vec2(vX0 * 1.1, vP.y * .35)) * .6 + n2(vec2(vX0 * 5., vP.y * .9)) * .25 + n2(vec2(vX0 * 60., vP.y * 22.)) * .15;
          N = normalize(N + vec3(n2(vec2(vX0 * 90., vP.y * 34.)) - .5, n2(vec2(vX0 * 34., vP.y * 60.) + 7.) - .5, 0.) * .16);
          float f = profilo(vF), valle = smoothstep(-1.25, .9, f), ao = mix(.1, 1., valle * valle * .5 + valle * .5);
          // ombra propria: la piega vicina copre la luce che arriva di lato
          float luce = 1.; vec3 L = normalize(uLume - vP); float lat = -L.x / max(L.z, .25) * uLato;
          for (int i = 1; i <= 5; i++) { float k = float(i) * .42; float h = profilo(vF + k * sign(lat)); luce = min(luce, 1. - .8 * smoothstep(-.1, 1.1, h - f - k * .72 / max(abs(lat), .05) * .42)); }
          float dif = pow(clamp(dot(N, L) * .78 + .22, 0., 1.), 1.5), rade = pow(1. - clamp(dot(N, V), 0., 1.), 2.4);
          vec3 H = normalize(L + V); float lucido = pow(1. - abs(dot(N, H)), 3.) * .2;
          vec2 d = (vP.xy - uFaro.xy) / uFaro.z; float r = length(d), faro = smoothstep(1.12, .82, r) * (.8 + .2 * (1. - r)), alone = exp(-r * r * .75);
          float l = uSala * (.66 + .22 * alone) + faro * uFaro.w * .42;
          // ombra del corvo proiettata sulla stoffa
          if (uCorvoOp > .001) { vec3 dir = uLume - vP; float t = (uCorvoZ - vP.z) / dir.z; vec2 c = (vP.xy + dir.xy * t - uCorvoBox.xy) / uCorvoBox.zw;
            if (c.x > .01 && c.x < .99 && c.y > .01 && c.y < .99) { float o = 0.; for (int i = 0; i < 6; i++) { float w = float(i) * 1.047; o += texture2D(uCorvo, c + vec2(cos(w), sin(w)) * .006).a; } l *= 1. - .62 * uCorvoOp * o / 6.; } }
          vec2 nq = vec2((vX0 - uNomeBox.x) / uNomeBox.z, (vP.y - uNomeBox.y) / uNomeBox.w); float nome = 0.;
          if (nq.x > 0. && nq.x < 1. && nq.y > 0. && nq.y < 1.) nome = texture2D(uNome, nq).a;
          vec3 base = mix(uTinta, uVernice, nome * .97);
          float scuro = mix(1., .74, nome); float aoN = mix(ao, sqrt(ao), nome * .75);
          vec3 c = base * l * aoN * (dif * luce * 1.42 + .1) * (.82 + .36 * pelo);
          c += mix(uTinta * 1.25 + vec3(.05, .07, .16), uVernice, nome) * (rade * .5 * scuro + lucido) * l * mix(.25, 1., valle) * (.7 + .6 * pelo);
          // luci di ribalta: dal basso, rosa caldo
          float rib = exp(-vP.y * 1.05) * uSala; c += base * vec3(1.5, .55, .8) * rib * .55 * ao * clamp(N.z * .7 - N.y * .2 + .1, 0., 1.);
          // cucitura e orlo
          float orlo = smoothstep(.0, .012, abs(vQ.y - .965)); c *= mix(.62, 1., orlo); c *= mix(.35, 1., smoothstep(-.02, .28, vP.y)); c *= mix(1., .55, smoothstep(6.4, 10., vP.y));
          gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
        }`,
    });
    const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = 2; gruppo.add(m);
    const N = COL * RIG, S = { x: new Float32Array(N), vx: new Float32Array(N), z: new Float32Array(N), vz: new Float32Array(N), base: new Float32Array(COL), pronto: false };
    return { lato, m, mat, tex, dati, S, dentro: 0.0 };
  });

  const S = { gruppo, teli, comuni, apertura: 0, aperto: 6.9, presa: null, vento: [] };
  const DY = ALT / (RIG - 1), corsa = (u, ap) => 1 - (1 - u) ** (1 + 1.5 * Math.sin(Math.PI * clamp(ap)));

  /** ap: 0 chiuso, 1 aperto. presa: {lato, x, y} punto della stoffa tenuto dalla mano. */
  S.passo = (dt, t) => {
    comuni.uT.value = t; comuni.uAp.value = S.apertura; const F = comuni.uFuori.value;
    // la stoffa è lunga il doppio del telo chiuso: più è raccolta, più le pieghe sono profonde
    const chiuso = F, ora = F - S.aperto * S.apertura, passoP = ora / comuni.uPieghe.value, lungo = (chiuso * 1.32) / comuni.uPieghe.value;
    comuni.uAmp.value = Math.min(0.4, 0.235 * Math.sqrt(Math.max(0, lungo * lungo - passoP * passoP)));
    for (const T of teli) {
      const s = T.S; T.dentro = S.aperto * S.apertura - 0.14; T.mat.uniforms.uDentro.value = T.dentro; T.m.position.z = T.lato * 0.05;
      const n = Math.min(4, Math.max(1, Math.round(dt / 0.009))), h = Math.min(dt, 0.05) / n;
      for (let c = 0; c < COL; c++) { const u = c / (COL - 1), b = F + (T.dentro - F) * corsa(u, S.apertura); if (!s.pronto) for (let r = 0; r < RIG; r++) s.x[c + r * COL] = b; s.base[c] = b; }
      s.pronto = true;
      for (let k = 0; k < n; k++) for (let c = 0; c < COL; c++) {
        s.x[c] = s.base[c]; s.z[c] = 0; const u = c / (COL - 1);
        for (let r = 1; r < RIG; r++) {
          const i = c + r * COL, su = i - COL, giu = i + COL, sotto = RIG - r, w = G / DY;
          let ax = w * (sotto * (s.x[su] - s.x[i]) - (r < RIG - 1 ? (sotto - 1) * (s.x[i] - s.x[giu]) : 0)) - 2.1 * s.vx[i] - (s.x[i] - s.base[c]) * (3 + 13 * S.apertura);
          let az = w * (sotto * (s.z[su] - s.z[i]) - (r < RIG - 1 ? (sotto - 1) * (s.z[i] - s.z[giu]) : 0)) - 1.05 * s.vz[i];
          // le colonne vicine si trascinano
          const o = s.x[i] - s.base[c]; if (c) { ax += 26 * (s.x[i - 1] - s.base[c - 1] - o); az += 20 * (s.z[i - 1] - s.z[i]); } if (c < COL - 1) { ax += 26 * (s.x[i + 1] - s.base[c + 1] - o); az += 20 * (s.z[i + 1] - s.z[i]); }
          const y = ALT - r * DY;
          for (const v of S.vento) { const dx = T.lato * s.x[i] - v.x, dy = y - v.y, q = Math.exp(-(dx * dx + dy * dy) / 1.6); ax += T.lato * v.vx * q * 5; az -= v.f * q * 9; }
          if (S.presa && S.presa.lato === T.lato && u > 0.5) { const dy = y - S.presa.y, q = Math.exp(-dy * dy / 2.2) * (u - 0.5) * 2; ax += (S.presa.x * T.lato - s.x[i]) * 95 * q * u; az += (0.55 - s.z[i]) * 40 * q; }
          s.vx[i] += ax * h; s.vz[i] += az * h; s.x[i] += s.vx[i] * h; s.z[i] += s.vz[i] * h; if (s.z[i] < -0.5) { s.z[i] = -0.5; s.vz[i] *= -0.2; }
        }
      }
      for (let i = 0; i < COL * RIG; i++) { const c = i % COL, r = (i - c) / COL, su = r ? i - COL : i, giu = r < RIG - 1 ? i + COL : i, m = (v) => v[su] * 0.27 + v[i] * 0.46 + v[giu] * 0.27; T.dati[i * 4] = clamp(m(s.x) - s.base[c], -1.5, 1.5); T.dati[i * 4 + 1] = m(s.z); } for (let r = 0; r < RIG; r++) { let lim = -0.14; for (let c = COL - 1; c >= 0; c--) { const i = (c + r * COL) * 4; if (c < COL - 1) lim += 0.4 * (s.base[c] - s.base[c + 1]); const x = Math.max(lim, s.base[c] + T.dati[i]); T.dati[i] = x - s.base[c]; lim = x; } } T.tex.needsUpdate = true;
    }
    S.vento.length = 0;
  };
  return S;
}
