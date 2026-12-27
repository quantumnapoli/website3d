// NOTTE EXPRESS — il paesaggio che corre.
// Ogni panorama è diviso in tre piani (preparati fuori linea dalle foto in media/): "far" = cielo, sole o luna, mare,
// montagne: sta fermo, come succede davvero dal treno; "mid" = pini, case, colline o abeti, con trasparenza e giunta già
// risolta; "near" = siepi e neve in primo piano, già mosse. A questi lo shader aggiunge pali, fili e gallerie.
import * as THREE from 'three';

export const ORE = {
  tramonto: { hor: 0.587, mid: 0.105, near: 0.62, cielo: [1.0, 0.56, 0.27], refl: 0.06 },
  notte: { hor: 0.555, mid: 0.022, near: 0.8, cielo: [0.24, 0.42, 0.82], refl: 0.09 },
  alba: { hor: 0.5, mid: 0.15, near: 0.75, cielo: [1.0, 0.67, 0.66], refl: 0.05 },
};
const NEARV = { tramonto: 216 / 686, notte: 216 / 686, alba: 126 / 686 };

// uniform condivisi tra il fondo esterno e i vetri delle carrozze: un solo aggiornamento per fotogramma
export const U = {
  tFar: { value: null }, tMid: { value: null }, tNear: { value: null },
  uHor: { value: 0.58 }, uVMid: { value: 0 }, uVNear: { value: 0 }, uVPole: { value: 0 }, uNearH: { value: 0.3 },
  uTint: { value: new THREE.Color(1, 1, 1) }, uTun: { value: 0 }, uShut: { value: 1 }, uTime: { value: 0 },
};

export const GLSL_PAESAGGIO = /* glsl */`
uniform sampler2D tFar, tMid, tNear;
uniform float uHor, uVMid, uVNear, uVPole, uNearH, uTun, uShut, uTime;
uniform vec3 uTint;
float h11(float p){ return fract(sin(p * 91.345) * 47453.5453); }
// uv: coordinate dell'immagine (v verso l'alto); lift alza la siepe quando il bordo inferiore è coperto dal terreno
vec3 paesaggio(vec2 uv, float lift){
  vec3 c = texture2D(tFar, uv).rgb;
  float sh = 0.0016 * uShut;
  vec4 m = vec4(0.0);
  for (int i = 0; i < 3; i++) m += texture2D(tMid, vec2(uv.x - uVMid + (float(i) - 1.0) * sh, clamp(uv.y, 0.004, 0.995)));
  m /= 3.0;
  c = mix(c, m.rgb, m.a);
  // pali e fili: i fili scendono e risalgono tra un palo e l'altro
  float px = uv.x * 0.8 - uVPole, id = floor(px), f = fract(px) - 0.5;
  float sag = 4.0 * f * f;
  float wy = uHor + 0.255 + sag * 0.055, wy2 = wy - 0.035 - sag * 0.012;
  float w = 0.0017;
  float wires = max(smoothstep(w, 0.0, abs(uv.y - wy)), smoothstep(w, 0.0, abs(uv.y - wy2)) * 0.8);
  c = mix(c, c * 0.32, wires * 0.75);
  float e = abs(fract(px + 0.5) - 0.5), bl = (0.0028 + 0.0075 * uShut) * (lift > 0.0 ? 0.6 : 1.0);
  float pole = smoothstep(bl + 0.004, bl * 0.2, e) * step(uv.y, uHor + 0.318);
  pole = max(pole, smoothstep(0.017 + bl, 0.012, e) * smoothstep(0.006, 0.003, abs(uv.y - uHor - 0.302)) * 0.9);
  c = mix(c, vec3(0.035, 0.03, 0.035), pole * mix(0.92, lift > 0.0 ? 0.34 : 0.5, uShut));
  // siepe in primo piano
  float nv = (uv.y - lift) / uNearH;
  if (nv < 1.0) { vec4 n = texture2D(tNear, vec2(uv.x * 1.0 - uVNear, clamp(nv, 0.01, 0.99))); c = mix(c, n.rgb, n.a); }
  c *= uTint;
  // galleria: la bocca attraversa il finestrino, dentro passano le lampade
  if (uTun > 0.001 && uTun < 2.999) {
    float edgeIn = (uTun) * 1.5 - 0.3, edgeOut = (uTun - 2.0) * 1.5 - 0.3;
    float inside = smoothstep(edgeIn, edgeIn - 0.05, uv.x) * (1.0 - smoothstep(edgeOut, edgeOut - 0.05, uv.x));
    float lx = fract(uv.x * 0.42 - uVPole * 1.3) - 0.5;
    float lamp = exp(-lx * lx * 160.0) * exp(-pow((uv.y - 0.66) * 26.0, 2.0));
    float glow = exp(-lx * lx * 22.0) * exp(-pow((uv.y - 0.62) * 5.0, 2.0));
    float rough = texture2D(tNear, vec2(uv.x * 0.6 - uVNear, 0.15 + uv.y * 0.3)).g;
    vec3 t = vec3(0.007, 0.006, 0.007) + vec3(0.022, 0.017, 0.013) * rough + vec3(1.0, 0.62, 0.26) * (lamp * 0.9 + glow * 0.045);
    c = mix(c, t, inside);
  }
  return c;
}`;

export function caricaOre(nomi, suf, load, aniso) {
  const set = {};
  return Promise.all(nomi.map(async (n) => {
    const [far, mid, near] = await Promise.all(['far', 'mid', 'near'].map((k) => load(`media/${n}-${k}${suf}.webp`)));
    far.wrapS = THREE.MirroredRepeatWrapping; mid.wrapS = near.wrapS = THREE.RepeatWrapping;
    [far, mid, near].forEach((t) => { t.anisotropy = aniso; });
    set[n] = { far, mid, near };
  })).then(() => set);
}
let ora = '';
export function usaOra(set, n) {
  if (ora === n || !set[n]) return;
  ora = n;
  U.tFar.value = set[n].far; U.tMid.value = set[n].mid; U.tNear.value = set[n].near;
  U.uHor.value = ORE[n].hor; U.uNearH.value = NEARV[n];
}
export const oraAttuale = () => ora;

/** Avanza il paesaggio: v = velocità 0..1. */
export function corri(dt, v) {
  const o = ORE[ora]; if (!o) return;
  U.uVMid.value = (U.uVMid.value + dt * v * o.mid) % 1;
  U.uVNear.value = (U.uVNear.value + dt * v * o.near) % 1000;
  U.uVPole.value = (U.uVPole.value + dt * v * 0.62) % 1000;
  U.uShut.value = Math.min(1, v);
  U.uTime.value += dt;
}

/** Fondo esterno: triangolo a tutto schermo, il raggio di vista decide il punto del panorama. */
export function creaFondo() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...U, uInvP: { value: new THREE.Matrix4() }, uCamW: { value: new THREE.Matrix4() }, uK: { value: 0.62 }, uYaw: { value: 0 }, uLift: { value: 0.13 }, uClip: { value: -9 }, uRes: { value: new THREE.Vector2(1, 1) } },
    vertexShader: 'varying vec2 vN; void main(){ vN = position.xy; gl_Position = vec4(position.xy, 0.9999, 1.0); }',
    fragmentShader: /* glsl */`
      ${GLSL_PAESAGGIO}
      uniform mat4 uInvP, uCamW; uniform float uK, uYaw, uLift, uClip; varying vec2 vN;
      void main(){
        if (vN.x < uClip) discard;
        vec4 v = uInvP * vec4(vN, 1.0, 1.0); vec3 d = normalize((uCamW * vec4(v.xyz / v.w, 0.0)).xyz);
        float az = atan(d.x, -d.z), el = d.y / length(d.xz);
        vec2 uv = vec2(0.5 + (az + uYaw) * uK, uHor + el * uK * 2.33);
        uv.y = uv.y > 0.985 ? 0.985 - (uv.y - 0.985) * 0.35 : uv.y;
        gl_FragColor = vec4(paesaggio(uv, uLift), 1.0);
        #include <colorspace_fragment>
      }`,
    depthTest: false, depthWrite: false, toneMapped: false,
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = -20;
  m.onBeforeRender = (r, s, cam) => { mat.uniforms.uInvP.value.copy(cam.projectionMatrixInverse); mat.uniforms.uCamW.value.copy(cam.matrixWorld); };
  return m;
}

/* ───────── interni fotografici ───────── */
export const FOTO = { w: 1920, h: 1086, scala: 2.0 / 1089 };
export const FW = FOTO.w * FOTO.scala, FH = FOTO.h * FOTO.scala;
// riquadro del vetro e lampade, in pixel della foto
export const STANZE = {
  ristorante: { vetro: [347, 1572, 89, 596], canale: 0, lampade: [[962, 490, 200], [165, 215, 210], [1755, 215, 210]], ora: 'tramonto' },
  bar: { vetro: [396, 1524, 143, 645], canale: 1, lampade: [[106, 245, 230], [1812, 245, 230]], ora: 'notte' },
  cabina: { vetro: [476, 1565, 83, 587], canale: 2, lampade: [[350, 325, 230], [106, 350, 90]], ora: 'alba' },
};

export function creaStanza(nome, foto, prof, lite) {
  const S = STANZE[nome], g = new THREE.Group();
  const [x0, x1, y0, y1] = S.vetro;
  const cx = ((x0 + x1) / 2 - FOTO.w / 2) * FOTO.scala, cy = (FOTO.h / 2 - (y0 + y1) / 2) * FOTO.scala;
  const ww = (x1 - x0) * FOTO.scala, wh = (y1 - y0) * FOTO.scala;
  foto.anisotropy = 4;
  const lamp = S.lampade.map((l) => new THREE.Vector3(l[0] / FOTO.w, 1 - l[1] / FOTO.h, l[2] / FOTO.w));
  while (lamp.length < 3) lamp.push(new THREE.Vector3(-9, -9, 0.1));
  const su = {
    tFoto: { value: foto }, tProf: { value: prof }, uCan: { value: new THREE.Vector3(+(S.canale === 0), +(S.canale === 1), +(S.canale === 2)) },
    uPar: { value: new THREE.Vector2() }, uL: { value: 1 }, uCielo: { value: new THREE.Color(1, 0.6, 0.3) }, uLuce: { value: 1 }, uLamp: { value: lamp },
  };
  const muro = new THREE.Mesh(new THREE.PlaneGeometry(FW, FH), new THREE.ShaderMaterial({
    uniforms: su,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`
      uniform sampler2D tFoto, tProf; uniform vec3 uCan, uCielo; uniform vec2 uPar; uniform float uL, uLuce; uniform vec3 uLamp[3];
      varying vec2 vUv;
      void main(){
        float d = dot(texture2D(tProf, vUv).rgb, uCan);
        d = dot(texture2D(tProf, vUv - uPar * d).rgb, uCan);
        vec2 uv = clamp(vUv - uPar * d, 0.001, 0.999);
        vec4 t = texture2D(tFoto, uv);
        if (t.a < 0.02) discard;
        vec3 c = t.rgb; float lum = dot(c, vec3(0.3, 0.55, 0.15));
        // luce che entra dal vetro: forte vicino al finestrino, cade verso il basso
        vec2 q = (vUv - vec2(0.5, 0.42)) * vec2(1.25, 1.5);
        float win = exp(-dot(q, q) * 3.2) * uLuce;
        // lampade spente: la foto perde il caldo, le alte luci si comprimono e resta la luce di fuori
        float la = 0.0; for (int i = 0; i < 3; i++){ vec2 e = (vUv - uLamp[i].xy) * vec2(1.0, 0.566) / uLamp[i].z; la += exp(-dot(e, e) * 3.0); }
        vec3 off = c / (1.0 + lum * 5.0) * vec3(0.62, 0.8, 1.15);
        off = mix(off, vec3(dot(off, vec3(0.34))) * vec3(0.3, 0.29, 0.31), clamp(la, 0.0, 1.0));
        off = off * (0.13 + uCielo * (0.5 + 1.7 * win));
        vec3 on = c * (1.0 + uCielo * win * 0.22);
        gl_FragColor = vec4(mix(off, on, uL), t.a);
        #include <colorspace_fragment>
      }`,
    transparent: true, toneMapped: false,
  }));
  muro.renderOrder = 6;
  g.add(muro);

  const gu = {
    ...U, tFoto: su.tFoto, uB: { value: 0 }, uC: { value: new THREE.Vector3() }, uHalf: { value: new THREE.Vector2(ww / 2, wh / 2) },
    uRefl: { value: 0.06 }, uL: su.uL, uCielo: su.uCielo, uK: { value: 0.66 }, uDx: { value: 0 }, uAn: { value: 0 }, uCen: { value: nome === 'bar' ? 0.6 : 0.5 },
  };
  const vetro = new THREE.Mesh(new THREE.PlaneGeometry(ww + 0.05, wh + 0.05), new THREE.ShaderMaterial({
    uniforms: gu,
    vertexShader: 'varying vec3 vW; varying vec2 vP; void main(){ vP = position.xy; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */`
      ${GLSL_PAESAGGIO}
      uniform sampler2D tFoto; uniform float uB, uRefl, uL, uK, uDx, uCen, uAn; uniform vec3 uC, uCielo; uniform vec2 uHalf;
      varying vec3 vW; varying vec2 vP;
      void main(){
        vec3 d = vW - cameraPosition; vec3 dc = uC - cameraPosition;
        float az = atan(d.x, -d.z), el = d.y / length(d.xz) - dc.y / length(vec2(0.0, dc.z));
        vec2 uv = vec2(0.5 + (az + uDx) * uK, uCen + el * uK * 2.33);
        vec3 c = paesaggio(uv, 0.0);
        // riflesso dell'interno sul vetro: la stessa stanza, rovesciata e lontana
        vec2 p = vP / uHalf;
        vec2 r = vec2(0.5 - p.x * 0.40 - d.x * 0.02, 0.47 + p.y * 0.40);
        vec4 fr = texture2D(tFoto, r, 1.6); vec4 fr2 = texture2D(tFoto, r + vec2(0.006, 0.0), 2.4);
        vec3 rf = (fr.rgb * fr.a + fr2.rgb * fr2.a) * 0.5;
        float tin = smoothstep(0.75, 1.1, uTun) * (1.0 - smoothstep(1.95, 2.25, uTun));
        c += rf * (uRefl + tin * 0.34) * (0.12 + 0.88 * uL);
        // profondità del telaio: ombra lungo il bordo
        vec2 b = uHalf - abs(vP); float ao = smoothstep(0.0, 0.10, b.x) * smoothstep(0.0, 0.075, b.y);
        c *= mix(0.38, 1.0, ao);
        // tendina di lino a pieghe
        float y01 = (uHalf.y - vP.y) / (uHalf.y * 2.0);
        float edge = uB;
        if (uB > 0.001) {
          float s = y01 - edge;
          float sh = smoothstep(0.10, 0.0, s) * step(0.0, s); c *= 1.0 - sh * 0.45 * step(s, 0.10);
          if (s < 0.0) {
            float pl = vP.x * 46.0 + sin(vP.y * 7.0) * 0.12; float fo = 0.5 + 0.5 * sin(pl), fo2 = 0.5 + 0.5 * sin(pl * 0.31 + 1.0);
            float we = h11(floor(vP.x * 900.0) + floor(vP.y * 900.0) * 57.0);
            vec3 lino = vec3(0.60, 0.49, 0.35) * (0.62 + 0.38 * fo) * (0.88 + 0.12 * fo2) * (0.97 + 0.05 * we);
            float inside = 1.0 - tin;
            vec3 back = (uCielo * 0.55 * uTint) * (0.45 + 0.55 * fo) * inside * (0.8 + 0.35 * exp(-dot(p, p) * 1.2));
            c = lino * (0.10 + 0.55 * uL) * vec3(1.0, 0.86, 0.66) + lino * back * 1.6;
            c *= mix(0.55, 1.0, ao);
          }
          // asta d'ottone e anello
          float bar = abs(s) - 0.016;
          if (bar < 0.0) { float k = s / 0.016; vec3 ot = vec3(0.62, 0.38, 0.12) * (0.25 + 1.1 * pow(max(0.0, 1.0 - abs(k + 0.35)), 1.6)); c = ot * (0.25 + 0.9 * uL) + vec3(1.0, 0.85, 0.55) * pow(max(0.0, 1.0 - abs(k + 0.4) * 1.6), 6.0) * 0.55; }
          vec2 rg = vec2(vP.x - uAn, (s - 0.066) * uHalf.y * 2.0); float ring = abs(length(rg) - 0.034) - 0.0065;
          float aa = fwidth(ring); float ra = 1.0 - smoothstep(-aa, aa, ring);
          c = mix(c, vec3(0.72, 0.45, 0.15) * (0.5 + 0.9 * clamp(-rg.y * 22.0 + 0.4, 0.0, 1.0)) * (0.3 + 0.8 * uL), ra);
        }
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
    toneMapped: false,
  }));
  vetro.position.set(cx, cy, -0.012); vetro.renderOrder = 5;
  g.add(vetro);
  g.userData = { nome, cx, cy, ww, wh, su, gu, lampade: S.lampade.map((l) => [(l[0] - FOTO.w / 2) * FOTO.scala, (FOTO.h / 2 - l[1]) * FOTO.scala]) };
  return g;
}
