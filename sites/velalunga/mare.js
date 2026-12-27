// Superficie del mare, cielo e isola.
import * as THREE from 'three';
import { GLSL_ONDE, GLSL_CIELO, uniOnde, uniCielo } from './onde.js';

const c = (h) => new THREE.Color(h);

export function creaCielo(tex) {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: uniCielo(tex),
    vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }`,
    fragmentShader: `${GLSL_CIELO} varying vec3 vD;
      void main(){ vec3 d = normalize(vD); vec3 col = cielo(d, 1.); float s = dot(d, uSole);
        col += vec3(1., .96, .86) * (smoothstep(.99982, .99995, s) * 6. + pow(max(s, 0.), 900.) * .8); gl_FragColor = vec4(col, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const g = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), m);
  g.frustumCulled = false; g.renderOrder = -2;
  return g;
}

// Griglia polare: fitta vicino alla barca, larga verso l'orizzonte.
function griglia(anelli, spicchi) {
  const pos = [], idx = [];
  for (let i = 0; i <= anelli; i++) {
    const t = i / anelli, r = 0.6 + 60 * Math.pow(t, 1.7) + 8000 * Math.pow(t, 9);
    for (let j = 0; j < spicchi; j++) { const a = (j / spicchi) * Math.PI * 2; pos.push(Math.sin(a) * r, 0, Math.cos(a) * r); }
  }
  for (let i = 0; i < anelli; i++) for (let j = 0; j < spicchi; j++) {
    const a = i * spicchi + j, b = i * spicchi + ((j + 1) % spicchi), d = a + spicchi, e = b + spicchi;
    idx.push(a, d, b, b, d, e);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  return g;
}

export function creaMare(tex, leggero) {
  const u = {
    ...uniOnde(), ...uniCielo(tex), uOff: { value: new THREE.Vector2() }, uPrua: { value: 0 }, uVel: { value: 0 },
    uFondo: { value: c('#04425f') }, uTurch: { value: c('#0fa3ad') }, uCresta: { value: c('#5fe0d2') },
  };
  const m = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: `${GLSL_ONDE} uniform vec2 uOff; uniform float uT; varying vec3 vP; varying vec3 vN; varying float vPiega; varying float vH;
      void main(){ vec3 p = position; float dist = length(p.xz); vec3 d, n; float pg; onda(p.xz + uOff, uT, dist, d, n, pg);
        p += d; vP = p; vN = n; vPiega = pg; vH = d.y; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: `${GLSL_CIELO}
      uniform vec2 uOff; uniform float uPrua, uVel; uniform vec3 uFondo, uTurch, uCresta;
      varying vec3 vP; varying vec3 vN; varying float vPiega; varying float vH;
      float semi(float z){ float t = clamp((z + 6.7) / 13.4, 0., 1.); return 2.1 * pow(sin(min(t / .6, 1.) * 1.5708), .8) * (1. - .07 * smoothstep(.6, 1., t)); }
      void main(){
        float cs = cos(uPrua), sn = sin(uPrua);
        vec2 b = vec2(cs * vP.x - sn * vP.z, sn * vP.x + cs * vP.z);         // coordinate di bordo: x dritta, y verso poppa
        float hb = semi(b.y), dentro = step(-6.75, b.y) * step(b.y, 6.7);
        if(dentro > .5 && abs(b.x) < hb * .94) discard;
        vec2 q = vP.xz + uOff; vec3 V = cameraPosition - vP; float dist = length(V); V /= dist;
        vec4 t1 = texture2D(uTex, q * .021 + vec2(.004, .017) * uT);
        vec4 t2 = texture2D(uTex, q.yx * .083 + vec2(-.021, .013) * uT);
        vec4 t3 = texture2D(uTex, q * .31 + vec2(.03, .05) * uT);
        float f1 = 1. / (1. + dist * .004), f2 = 1. / (1. + dist * .018), f3 = 1. / (1. + dist * .07);
        vec2 s = (t1.xy - .5) * .34 * f1 + (t2.yx - .5) * .42 * f2 + (t3.xy - .5) * .40 * f3 + (texture2D(uTex, q.yx * 1.13 - vec2(.05, .07) * uT).xy - .5) * .26 / (1. + dist * .22);
        vec3 N = normalize(vec3(vN.x - s.x, vN.y, vN.z - s.y));
        float nv = max(dot(N, V), .02);
        float F = .02 + .98 * pow(1. - nv, 5.); F *= mix(1., .62, smoothstep(30., 500., dist));   // da lontano le onde mostrano il fianco
        vec3 R = reflect(-V, N); R.y = abs(R.y) + .03; R = normalize(R);
        vec3 rif = cielo(R, 0.);
        float cr = smoothstep(-.35, .95, vH + (t2.b - .5) * .35);
        float sole = max(dot(N, uSole), 0.);
        vec3 acqua = mix(uFondo, uTurch, .20 + .62 * cr * (.45 + .7 * sole));
        float contro = pow(max(dot(-V, normalize(vec3(uSole.x, .05, uSole.z))), 0.), 3.);
        acqua += uCresta * (.10 + .55 * contro) * smoothstep(.25, 1.1, vH) * (1. - nv) ;
        acqua *= .62 + .55 * sole;
        vec3 col = mix(acqua, rif, F);
        float lisc = mix(260., 60., smoothstep(8., 260., dist));
        float sp = pow(max(dot(R, uSole), 0.), lisc);
        float bril = smoothstep(.45, .85, texture2D(uTex, q * .7 + vec2(.09, -.06) * uT).a + t3.b * .35);
        col += vec3(1., .95, .84) * sp * mix(2.6 * bril, .9, smoothstep(8., 120., dist));
        // schiuma: creste, baffi di prua, scia
        float tr = t2.a * .55 + texture2D(uTex, q * .19 + .3).a * .75;
        float cre = smoothstep(.20, .42, vPiega + (t1.b - .5) * .30) * f2 * .9;
        float zp = b.y + 6.7, e = abs(b.x) - hb;
        float corsa = smoothstep(1.2, 7.5, uVel);
        float lato = exp(-max(e, 0.) * mix(3.4, 1.5, corsa)) * smoothstep(-6.8, -5.2, b.y) * (1. - smoothstep(4.5, 8., b.y)) * (.35 + .65 * corsa);
        float baffo = abs(b.x) - (.5 + zp * .34), lb = .25 + zp * .055;
        float v = exp(-baffo * baffo / (lb * lb)) * step(0., zp) * exp(-zp * .045) * corsa;
        float dietro = b.y - 6.2, ls = 1.55 + dietro * .06;
        float sc = step(0., dietro) * exp(-pow(abs(b.x) / ls, 4.)) * exp(-dietro * .028) * corsa;
        float ms = clamp(max(cre, max(lato * 1.1, max(v * .95, sc))), 0., .95);
        float sch = smoothstep(.98 - ms * .85, 1.32 - ms * .72, tr) * min(1., ms * 1.6);
        col = mix(col, uCresta * .9, clamp(max(lato, max(v, sc)) * .30, 0., .4));
        col = mix(col, vec3(.97, 1., 1.) * (.70 + .38 * sole), clamp(sch * 1.25, 0., .96));
        float neb = 1. - exp(-pow(dist / 3400., 1.35));
        col = mix(col, mix(uOrizz, uMedio, .22), neb);
        gl_FragColor = vec4(col, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const g = new THREE.Mesh(leggero ? griglia(130, 180) : griglia(190, 260), m);
  g.frustumCulled = false; g.renderOrder = -1;
  return g;
}

// Isola: campo di altezze con falesia, macchia e un paese di case bianche a riva.
export function creaIsola(tex, leggero) {
  const L = 1500, P = 760, nx = leggero ? 130 : 210, nz = leggero ? 46 : 74;
  const semi = [13.7, 41.3, 77.1];
  const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const rum = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; };
  const fbm = (x, y) => { let a = 0.5, s = 0; for (let o = 0; o < 6; o++) { s += a * rum(x + semi[o % 3], y + o * 9.1); x *= 2.03; y *= 2.03; a *= 0.5; } return s; };
  const cresta = (x, y) => { let a = 0.5, s = 0; for (let o = 0; o < 5; o++) { s += a * (1 - Math.abs(rum(x + o * 7, y) * 2 - 1)); x *= 2.1; y *= 2.1; a *= 0.5; } return s; };
  const g2 = (x, z, cx, cz, sx, sz) => Math.exp(-(((x - cx) / sx) ** 2) - ((z - cz) / sz) ** 2);
  const quota = (x, z) => {
    const bordo = Math.pow(Math.abs(x) / (L * 0.47), 2.4) + Math.pow(Math.abs(z) / (P * 0.45), 2.2) + (fbm(x * 0.006, z * 0.006) - 0.5) * 0.85;
    const terra = 1 - bordo; if (terra <= 0) return -14 + Math.max(-1, terra) * 20;
    const base = 215 * g2(x, z, -210, -60, 270, 230) + 128 * g2(x, z, 330, -30, 210, 200) + 34;
    const v = base * (0.62 + 0.62 * cresta(x * 0.0052, z * 0.0052)) + (fbm(x * 0.018, z * 0.018) - 0.5) * 46;
    const falesia = Math.min(1, terra * (x > 60 && x < 300 ? 2.2 : 6.5));
    return Math.max(1.5, v * (0.25 + 0.75 * Math.min(1, terra * 1.7)) * falesia);
  };
  const g = new THREE.PlaneGeometry(L, P, nx, nz); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, quota(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  const u = { ...uniCielo(tex), uFoschia: { value: 0 } };
  const vs = `varying vec3 vN; varying vec3 vL; varying vec3 vW; void main(){ vN = normalize(mat3(modelMatrix) * normal); vL = position; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
  const coda = `float dist = length(cameraPosition - vW); float neb = 1. - exp(-pow(dist / 3400., 1.15)); neb = max(neb, uFoschia);
      col = mix(col, mix(uOrizz, uMedio, .45), neb); gl_FragColor = vec4(col, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>`;
  const terra = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: u, vertexShader: vs,
    fragmentShader: `${GLSL_CIELO} uniform float uFoschia; varying vec3 vN, vL, vW;
      void main(){ if(vL.y < -9.) discard;
        vec4 a = texture2D(uTex, vL.xz * .006), b = texture2D(uTex, vL.xz * .031), e = texture2D(uTex, vec2(vL.x * .02, vL.y * .045)), ds = texture2D(uTex, vL.xz * .11);
        vec3 N = normalize(vN + vec3(a.x - .5, 0., a.y - .5) * .9 + vec3(b.x - .5, 0., b.y - .5) * 1.1);
        float ripido = 1. - smoothstep(.45, .80, normalize(vN).y + (b.b - .5) * .35);
        vec3 roccia = mix(vec3(.50, .41, .31), vec3(.80, .71, .58), e.b) * (.82 + .36 * e.a);
        vec3 macchia = mix(vec3(.085, .135, .055), vec3(.24, .25, .11), b.b * .7 + a.b * .3) * (.65 + .8 * ds.b);
        vec3 erba = vec3(.47, .40, .22);
        float verde = (1. - ripido) * smoothstep(8., 26., vL.y + (b.b - .5) * 22.);
        vec3 col = mix(roccia, mix(erba, macchia, smoothstep(.38, .60, a.b + b.b * .25)), clamp(verde, 0., 1.));
        col = mix(col, vec3(.80, .76, .66), (1. - smoothstep(1.5, 4., vL.y)));
        float l = max(dot(N, uSole), 0.);
        col *= vec3(1.30, 1.20, 1.02) * l * 1.35 + vec3(.30, .38, .48) * (.55 + .45 * N.y);
        ${coda} }`,
  }));
  const gruppo = new THREE.Group(); gruppo.add(terra);
  // paese
  const n = leggero ? 46 : 90, casa = new THREE.BoxGeometry(1, 1, 1); casa.translate(0, 0.5, 0);
  const case_ = new THREE.InstancedMesh(casa, new THREE.ShaderMaterial({
    uniforms: u, vertexShader: `varying vec3 vN; varying vec3 vW; varying float vT; void main(){ mat4 im = modelMatrix * instanceMatrix; vN = normalize(mat3(im) * normal); vT = fract(float(gl_InstanceID) * .618); vec4 w = im * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${GLSL_CIELO} uniform float uFoschia; varying vec3 vN, vW; varying float vT;
      void main(){ vec3 N = normalize(vN); vec3 base = mix(vec3(.93, .90, .84), vec3(.90, .74, .58), step(.72, vT)); if(N.y > .5) base = mix(vec3(.72, .42, .30), vec3(.9, .88, .84), step(.4, vT));
        vec3 col = base * (max(dot(N, uSole), 0.) * vec3(1.05, .98, .88) + vec3(.34, .42, .52) * .85); ${coda} }`,
  }), n);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0); let k = 0, giri = 0;
  while (k < n && giri++ < 9000) {
    const x = 70 + 230 * h2(giri, 3.3), z = 60 + 290 * h2(giri, 8.1), y = quota(x, z);
    if (y < 2 || y > 46 || Math.abs(quota(x + 8, z) - y) > 5 || Math.abs(quota(x, z + 8) - y) > 6) continue;
    const giuq = Math.min(y, quota(x + 8, z), quota(x - 8, z), quota(x, z + 10), quota(x + 6, z + 8));
    q.setFromAxisAngle(Y, (h2(giri, 5) - 0.5) * 0.5);
    M.compose(new THREE.Vector3(x, giuq - 7, z), q, new THREE.Vector3(8 + 8 * h2(giri, 1), y - giuq + 11.5 + 4 * h2(giri, 2), 7 + 5 * h2(giri, 4)));
    case_.setMatrixAt(k++, M);
  }
  case_.count = k; case_.frustumCulled = false; gruppo.add(case_);
  gruppo.userData.u = u;
  return gruppo;
}
