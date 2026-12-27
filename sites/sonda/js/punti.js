// SONDA — nuvole di punti degli organi: lettura in streaming dei .bin e materiale ShaderMaterial.
import * as THREE from 'three';

export const TRAIL = 12;

/**
 * Scarica un .bin (vedi tools/genera-organi.mjs) e lo decodifica mentre arriva.
 * onChunk(count, loadedBytes, totalBytes) a ogni pezzo: i punti sono mescolati, quindi i primi arrivati
 * sono già un campione uniforme dell'organo.
 */
export async function loadCloud(url, onChunk) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  const reader = res.body.getReader();
  let head = new Uint8Array(0), buf = null, got = 0, n = 0, decoded = 0;
  let cloud = null;
  const take = (chunk) => {
    if (!buf) {
      const h = new Uint8Array(head.length + chunk.length); h.set(head); h.set(chunk, head.length); head = h;
      if (head.length < 4) return;
      n = new DataView(head.buffer).getUint32(0, true);
      buf = new Uint8Array(4 + n * 10); buf.set(head.subarray(0, Math.min(head.length, buf.length))); got = Math.min(head.length, buf.length);
      cloud = makeCloud(n);
    } else { buf.set(chunk.subarray(0, buf.length - got), got); got += Math.min(chunk.length, buf.length - got); }
    const ready = Math.floor((got - 4) / 10);
    if (ready > decoded) { decode(buf, cloud, decoded, ready); decoded = ready; }
  };
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    take(value);
    if (cloud) onChunk?.(cloud, decoded, got, 4 + n * 10);
  }
  cloud.count = decoded;
  cloud.finish();
  return cloud;
}

function makeCloud(n) {
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), info = new Float32Array(n * 2);
  const geo = new THREE.BufferGeometry();
  const aPos = new THREE.BufferAttribute(pos, 3), aNor = new THREE.BufferAttribute(nor, 3), aInf = new THREE.BufferAttribute(info, 2);
  geo.setAttribute('position', aPos); geo.setAttribute('normal', aNor); geo.setAttribute('aInfo', aInf);
  geo.setDrawRange(0, 0);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 4);
  const cloud = {
    n, count: 0, pos, info, geo, ymin: 1e9, ymax: -1e9, xmin: 1e9, xmax: -1e9, zmin: 1e9, zmax: -1e9, order: null, ys: null,
    finish() {
      // indice ordinato per altezza: serve al monitor per prendere in fretta la fascia sotto il cursore
      const idx = new Uint32Array(this.count); for (let i = 0; i < this.count; i++) idx[i] = i;
      const yv = new Float32Array(this.count); for (let i = 0; i < this.count; i++) yv[i] = pos[i * 3 + 1];
      idx.sort((a, b) => yv[a] - yv[b]);
      this.order = idx; this.ys = new Float32Array(this.count); for (let i = 0; i < this.count; i++) this.ys[i] = yv[idx[i]];
    },
  };
  return cloud;
}

function decode(buf, c, from, to) {
  const dv = new DataView(buf.buffer);
  for (let i = from; i < to; i++) {
    const o = 4 + i * 10;
    const x = dv.getInt16(o, true) / 10000, y = dv.getInt16(o + 2, true) / 10000, z = dv.getInt16(o + 4, true) / 10000;
    c.pos[i * 3] = x; c.pos[i * 3 + 1] = y; c.pos[i * 3 + 2] = z;
    c.geo.attributes.normal.array[i * 3] = dv.getInt8(o + 6) / 127;
    c.geo.attributes.normal.array[i * 3 + 1] = dv.getInt8(o + 7) / 127;
    c.geo.attributes.normal.array[i * 3 + 2] = dv.getInt8(o + 8) / 127;
    const m = dv.getUint8(o + 9);
    c.info[i * 2] = (m >> 3) / 31; c.info[i * 2 + 1] = m & 7;
    if (y < c.ymin) c.ymin = y; if (y > c.ymax) c.ymax = y;
    if (x < c.xmin) c.xmin = x; if (x > c.xmax) c.xmax = x;
    if (z < c.zmin) c.zmin = z; if (z > c.zmax) c.zmax = z;
  }
  c.count = to;
  for (const k of ['position', 'normal', 'aInfo']) c.geo.attributes[k].needsUpdate = true;
}

const hex = (h) => { const c = parseInt(h.slice(1), 16); return new THREE.Vector3(((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255); };

const vert = /* glsl */`
  attribute vec2 aInfo;
  uniform float uTime, uBuild, uMelt, uDust, uPx, uSize, uAspect, uScanY, uScanOn, uBeat, uBeatA, uBreath, uAct, uOrgan, uYmin, uYmax, uR, uPush;
  uniform vec3 uC0, uC1, uC2, uC3, uC4, uLift, uOrigin, uOScale;
  uniform vec3 uTrail[${TRAIL}];
  varying vec3 vCol;
  varying float vA;
  float hash(vec3 p) { p = fract(p * vec3(443.897, 441.423, 437.195)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
  void main() {
    vec3 p = position;
    float ao = aInfo.x, part = aInfo.y;
    float sd = hash(position * 13.7 + 0.31);
    float sd2 = hash(position.zxy * 7.3 + 1.7);
    float h = clamp((position.y - uYmin) / (uYmax - uYmin), 0.0, 1.0);

    // vita: battito, respiro
    if (uOrgan < 0.5) {
      float k = part < 0.5 ? uBeat * 0.075 : (part < 1.5 ? uBeatA * 0.07 : (part > 3.5 ? uBeat * 0.06 : uBeat * 0.02));
      vec3 c = (part < 1.5 || part > 3.5) ? vec3(0.05, -0.25, 0.0) : vec3(0.1, 0.6, 0.0);
      p = c + (p - c) * (1.0 - k);
    } else if (uOrgan < 1.5) {
      if (part < 1.5) {
        vec3 c = vec3(part < 0.5 ? -0.55 : 0.55, -0.05, 0.0);
        p = c + (p - c) * vec3(1.0 + uBreath * 0.06, 1.0 + uBreath * 0.035, 1.0 + uBreath * 0.06);
      } else p.y += uBreath * 0.025;
    }

    // composizione: il cuore sale dalla polvere (caricamento); polmoni e cervello germogliano dal loro punto d'origine
    // (trachea, tronco encefalico) e crescono verso l'esterno
    float o = uOrgan < 0.5 ? h : clamp(length((position - uOrigin) * uOScale), 0.0, 1.0);
    float b = clamp((uBuild * 1.5 - o - 0.25 * sd) / 0.25, 0.0, 1.0);
    float be = 1.0 - pow(1.0 - b, 3.0);
    vec3 spawn;
    if (uOrgan < 0.5) {
      spawn = vec3(p.x * 1.3 + (sd - 0.5) * 0.9, uYmin - 0.12 - sd2 * 0.3, p.z * 1.3 + (sd2 - 0.5) * 0.7);
      spawn.x += sin(uTime * 0.6 + sd * 20.0) * 0.09;
      spawn.y += sin(uTime * 0.9 + sd2 * 30.0) * 0.05;
    } else {
      spawn = mix(uOrigin, p, 0.12 + 0.25 * sd) + (vec3(sd, sd2, fract(sd * 7.7)) - 0.5) * 0.35;
      spawn.y -= 0.35 * sd2;
    }
    p = mix(spawn, p, be);
    p.x += sin(b * 3.1416) * (sd - 0.5) * 0.35;

    // disfacimento: dall'alto, a filamenti che colano
    float strand = hash(floor(position * vec3(11.0, 1.0, 11.0)) + 0.5);
    float ord = (1.0 - h) * 0.62 + strand * 0.28 + sd * 0.1;
    float m = clamp((uMelt * 1.7 - ord) / 0.7, 0.0, 1.0);
    float mm = m * m;
    p.y -= mm * (1.5 + sd * 1.3 + strand * 0.8);
    p.x += sin(mm * 6.0 + strand * 20.0) * 0.12 * m;
    p.z += cos(mm * 5.0 + strand * 13.0) * 0.12 * m;

    float a = mix(uDust * (0.35 + 0.5 * sd2), 1.0, b) * (1.0 - smoothstep(0.6, 1.0, m));

    vec4 mv = modelViewMatrix * vec4(p, 1.0);

    // pennello: la scia del puntatore solleva i granelli, poi tornano a molla
    vec4 cp = projectionMatrix * mv;
    vec2 nd = cp.xy / cp.w;
    vec3 push = vec3(0.0);
    float lift = 0.0;
    for (int i = 0; i < ${TRAIL}; i++) {
      vec3 t = uTrail[i];
      if (t.z < 0.0) continue;
      vec2 d = nd - t.xy; d.x *= uAspect;
      float f = exp(-dot(d, d) / (uR * uR));
      if (f < 0.02) continue;
      float age = t.z;
      float env = (1.0 - exp(-age * 14.0)) * exp(-age * 1.5);
      float spring = env * (0.78 + 0.22 * cos(age * 9.0));
      vec2 dir = d / (length(d) + 1e-4);
      push += f * spring * vec3(dir * (0.25 + 0.75 * sd), 0.6 + sd2 * 1.1);
      lift = max(lift, f * env);
    }
    mv.xyz += push * uPush;
    mv.xyz += lift * vec3(sin(uTime * 2.1 + sd * 40.0), cos(uTime * 1.7 + sd2 * 40.0), 0.0) * 0.06 * uPush;

    // luce: diffusa avvolgente + occlusione delle pieghe + bordo
    vec3 nv = normalize(normalMatrix * normal);
    vec3 L = normalize(vec3(-0.45, 0.62, 0.66));
    float dif = max(dot(nv, L), 0.0);
    float wrap = dif * 0.78 + 0.22 * (nv.y * 0.5 + 0.5);
    float rim = pow(1.0 - max(nv.z, 0.0), 2.5);
    vec3 base = part < 0.5 ? uC0 : part < 1.5 ? uC1 : part < 2.5 ? uC2 : part < 3.5 ? uC3 : uC4;
    // il cervello ha solchi profondi: occlusione più marcata
    float occ = uOrgan > 1.5 ? mix(0.14, 1.0, pow(ao, 1.7)) : mix(0.2, 1.0, pow(ao, 1.25));
    vec3 col = base * (0.36 + 0.82 * wrap) * occ + rim * 0.1 * occ;
    col = mix(col, uLift, step(0.99, sd) * 0.45 * occ);

    // linea di scansione
    float sl = exp(-pow((position.y - uScanY) / 0.016, 2.0)) * uScanOn;
    col = mix(col, vec3(1.0, 0.98, 0.94), sl * 0.9);

    // attività che scorre sul cervello
    if (uOrgan > 1.5 && part < 0.5) {
      float w = sin(position.x * 4.2 + uTime * 1.2) * sin(position.y * 5.0 - uTime * 0.8) * sin(position.z * 3.3 + uTime * 0.5);
      col += smoothstep(0.3, 0.8, w) * pow(ao, 2.0) * uAct * vec3(0.5, 0.42, 0.85);
    }

    col = mix(col, uLift, clamp(lift * 1.15, 0.0, 0.82));
    col = mix(col, uLift, (1.0 - b) * 0.45 + m * 0.35);
    // i granelli sul retro non si vedono (evita puntini scuri tra i granelli davanti), salvo quando volano
    // (nel cervello le pareti dei solchi girate di lato restano: riempiono il fondo scuro)
    float bf = (uOrgan > 1.5 && part < 0.5) ? smoothstep(-0.85, -0.55, nv.z) : smoothstep(-0.45, -0.15, nv.z);
    a *= mix(bf, 1.0, max(max(1.0 - b, m), lift));
    vCol = col;
    vA = a;
    gl_Position = projectionMatrix * mv;
    float size = uSize * (0.55 + 1.0 * sd2) * (0.6 + 0.4 * b) * (1.0 + sl * 0.5) * (1.0 - 0.45 * m) * (1.0 + lift * 0.35);
    gl_PointSize = max(size * uPx / -mv.z, 1.0);
  }
`;

const frag = /* glsl */`
  varying vec3 vCol;
  varying float vA;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float r = dot(c, c);
    if (r > 0.25) discard;
    if (vA < 0.995) {
      float hs = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
      if (hs > vA) discard;
    }
    gl_FragColor = vec4(vCol * (1.06 - r * 0.9), 1.0);
  }
`;

export function makeMaterial(colors, lift) {
  const trail = []; for (let i = 0; i < TRAIL; i++) trail.push(new THREE.Vector3(0, 0, -1));
  const u = {
    uTime: { value: 0 }, uBuild: { value: 0 }, uMelt: { value: 0 }, uDust: { value: 0 }, uPx: { value: 400 }, uSize: { value: 0.022 },
    uAspect: { value: 1 }, uScanY: { value: 0 }, uScanOn: { value: 1 }, uBeat: { value: 0 }, uBeatA: { value: 0 }, uBreath: { value: 0 },
    uAct: { value: 1 }, uOrgan: { value: 0 }, uYmin: { value: -1 }, uYmax: { value: 1 }, uR: { value: 0.13 }, uPush: { value: 0.32 },
    uLift: { value: hex(lift) }, uTrail: { value: trail }, uOrigin: { value: new THREE.Vector3() }, uOScale: { value: new THREE.Vector3(1, 1, 1) },
  };
  colors.forEach((c, i) => { u[`uC${i}`] = { value: hex(c) }; });
  for (let i = colors.length; i < 5; i++) u[`uC${i}`] = { value: hex(colors[0]) };
  return new THREE.ShaderMaterial({ uniforms: u, vertexShader: vert, fragmentShader: frag, depthTest: true, depthWrite: true, transparent: false });
}
