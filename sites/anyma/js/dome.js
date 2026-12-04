// Lo schermo della Sphere visto da dentro: una sfera rovesciata ad altissima densità (come il 16K vero),
// i cui LED si distinguono solo da vicino; dalle gradinate l'immagine è continua.
// Il contenuto è generativo: un occhio realistico (sclera con capillari, iride a fibre, riflessi umidi) che si apre
// e muove lo sguardo, la pupilla che si dilata fino a diventare un tunnel di anelli, poi lo schermo si spegne cella per cella.
// Modalità cinema (tasto "Play on the dome"): il video ufficiale della Sphere (uVid) scorre sui LED, avvolto attorno
// al pubblico e riempie la cupola a 360°: 180° davanti al palco, il resto a specchio, lo zenit nel colore medio del cielo.
// Lo sguardo segue il puntatore (uGaze, con saccadi decise in main.js); al clic sull'occhio la palpebra batte (uBlink)
// e la pupilla si stringe per la luce (uFlinch).
import * as THREE from 'three';
import { SNOISE, HASH } from './glsl.js';

export function createDome(radius = 12) {
  const u = {
    uL: { value: 0 }, uTime: { value: 0 }, uOn: { value: 0 }, uGain: { value: 0 }, uVid: { value: null }, uVidK: { value: 0 },
    uGaze: { value: new THREE.Vector2() }, uGazeK: { value: 0 }, uBlink: { value: 0 }, uFlinch: { value: 0 },
    uBlue: { value: new THREE.Color('#2bb2fc') }, uSteel: { value: new THREE.Color('#c0ccda') },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`
      uniform float uL, uTime, uOn, uGain, uVidK, uGazeK, uBlink, uFlinch;
      uniform vec2 uGaze;
      uniform vec3 uBlue, uSteel;
      uniform sampler2D uVid;
      varying vec3 vDir;
      ${SNOISE}
      ${HASH}
      const float PI = 3.14159265;
      vec3 content(vec3 d, vec2 cell){
        float t = uTime;
        vec3 E = normalize(vec3(0.0, 0.3, -1.0));
        vec3 X = normalize(cross(vec3(0.0, 1.0, 0.0), E));
        vec3 Y = cross(E, X);
        float front = dot(d, E);
        vec2 q = vec2(dot(d, X), dot(d, Y)) / 0.62;
        float r = length(q);
        float a = atan(q.y, q.x);
        // fondo: bande di scansione e rumore freddo
        vec3 bg = vec3(0.01, 0.02, 0.05) + uBlue * 0.05 * (0.5 + 0.5 * snoise(vec3(d * 2.5 + t * 0.05)));
        bg += uBlue * 0.12 * smoothstep(0.92, 1.0, sin(d.y * 18.0 - t * 1.4));
        // apertura delle palpebre (con un battito ogni tanto) e dilatazione
        float blink = max(smoothstep(0.985, 1.0, sin(t * 0.8)), uBlink);
        float open = smoothstep(0.04, 0.3, uL) * (1.0 - blink * 0.92);
        float dil = smoothstep(0.42, 0.72, uL);
        float upL = 0.5 * open * (1.0 - q.x * q.x) * (1.0 + 0.12 * q.x);
        float loL = -0.34 * open * (1.0 - q.x * q.x);
        float inEye = step(q.y, upL) * step(loL, q.y) * step(abs(q.x), 1.0) * step(0.0, front);
        // lo sguardo: da solo si sposta piano; col puntatore lo insegue (con un tremito minimo, come un occhio vero)
        vec2 drift = vec2(sin(t * 0.37) * 0.07, cos(t * 0.29) * 0.025);
        vec2 look = uGaze + vec2(sin(t * 23.0), cos(t * 19.0)) * 0.003;
        vec2 ic = mix(drift, look, uGazeK) * (1.0 - dil);
        r = length(q - ic);
        a = atan(q.y - ic.y, q.x - ic.x);
        float pupilR = mix(0.12, 2.4, dil * dil) * (1.0 + 0.04 * sin(t * 1.7)) * (1.0 - 0.5 * uFlinch * (1.0 - dil));
        float irisR = max(0.36, pupilR + 0.25);
        // sclera: bianco caldo, più scura verso gli angoli (la curvatura del bulbo), capillari e angoli rosati
        vec3 scl = vec3(0.86, 0.84, 0.82) * (1.0 - 0.6 * smoothstep(0.25, 1.0, abs(q.x)));
        float vn = snoise(vec3(q * 9.0, 3.0));
        float veins = smoothstep(0.9, 0.98, 1.0 - abs(vn)) * smoothstep(0.35, 0.95, abs(q.x - ic.x));
        scl = mix(scl, vec3(0.7, 0.22, 0.2), veins * 0.4);
        scl = mix(scl, vec3(0.78, 0.42, 0.42), smoothstep(0.8, 0.98, abs(q.x)) * 0.55);
        // iride: fibre radiali, collaretto chiaro, cripte scure, anello limbare
        float rr = clamp((r - pupilR) / max(irisR - pupilR, 0.001), 0.0, 1.0);
        float fib = 0.5 + 0.5 * (snoise(vec3(a * 14.0, r * 3.0, 1.0)) * 0.6 + snoise(vec3(a * 42.0, r * 9.0, 2.0)) * 0.4);
        vec3 iris = mix(vec3(0.55, 0.86, 1.0) * 1.15, uBlue * 0.85, smoothstep(0.0, 0.9, rr));
        iris = mix(iris, uSteel * 1.15, smoothstep(0.24, 0.31, rr) * smoothstep(0.42, 0.33, rr) * 0.55);
        iris *= 0.5 + 0.7 * fib;
        iris *= 1.0 - 0.35 * smoothstep(0.55, 0.9, snoise(vec3(q * 18.0, 5.0)));
        iris *= 1.0 - 0.8 * smoothstep(0.8, 1.0, rr);
        vec3 eye = mix(scl, iris, step(r, irisR));
        eye = mix(eye, vec3(0.004), smoothstep(pupilR + 0.008, pupilR - 0.008, r));
        // ombra della palpebra superiore sul bulbo, riflessi umidi (finestra morbida e punto)
        eye *= mix(0.3, 1.0, smoothstep(0.0, 0.2, upL - q.y));
        eye += vec3(1.15) * smoothstep(0.075, 0.035, length((q - ic - vec2(-0.12, 0.12)) * vec2(1.0, 1.35))) * (1.0 - dil);
        eye += vec3(0.8) * smoothstep(0.025, 0.0, length(q - ic - vec2(0.11, -0.085))) * (1.0 - dil);
        vec3 col = mix(bg, eye, inEye);
        // bordo bagnato della palpebra inferiore e linea delle ciglia
        float rim = step(abs(q.x), 1.0) * step(0.0, front);
        col += vec3(0.7, 0.85, 1.0) * rim * (exp(-abs(q.y - loL) * 90.0) * 0.5 + exp(-abs(q.y - upL) * 60.0) * 0.35) * smoothstep(0.0, 0.1, open);
        // tunnel: dentro la pupilla dilatata, anelli che corrono verso chi guarda
        float ang = acos(clamp(front, -1.0, 1.0));
        float rings = smoothstep(0.55, 1.0, sin(ang * 26.0 + t * 4.0 + sin(atan(dot(d, Y), dot(d, X)) * 3.0) * 0.6));
        vec3 tun = mix(uBlue, vec3(1.0), rings * 0.6) * rings * (0.5 + 0.5 * ang / PI) * 1.4;
        col = mix(col, tun + bg * 0.4, smoothstep(0.6, 0.78, uL) * (1.0 - step(0.0, front) * step(r, pupilR) * (1.0 - dil)));
        // spegnimento: le celle si chiudono in ordine casuale
        float off = smoothstep(0.82, 0.97, uL);
        col *= step(off, hash21(cell) * 0.98 + 0.01);
        return col;
      }
      void main(){
        vec3 d = normalize(vDir);
        float lat = asin(clamp(d.y, -1.0, 1.0));
        float lon = atan(d.x, -d.z);
        vec2 cs = vec2(PI / 640.0);
        vec2 g = vec2(lon, lat) / cs;
        vec2 cell = floor(g);
        vec2 f = fract(g) - 0.5;
        vec2 cc = (cell + 0.5) * cs;
        vec3 cd = vec3(cos(cc.y) * sin(cc.x), sin(cc.y), -cos(cc.y) * cos(cc.x));
        // il film riempie tutta la cupola, a 360°: davanti al palco 180° di film, dietro lo stesso film a specchio
        // (si raccorda senza salti a ±90° e alle spalle); verso lo zenit sfuma nel colore medio della parte alta
        // del fotogramma, così i pixel non convergono a ventaglio nel polo
        float vk = uVidK;
        vec3 col = vk > 0.999 ? vec3(0.0) : content(cd, cell);
        if (vk > 0.001) {
          // video campionato al centro della cella: ogni LED mostra un pixel, come sullo schermo vero
          float vu = cc.x / PI + 0.5;
          vu = 1.0 - abs(mod(vu, 2.0) - 1.0);
          float vv = clamp((cc.y + 0.3) / 1.87, 0.0, 1.0);
          vec3 vid = texture2D(uVid, vec2(vu, vv)).rgb;
          float pw = smoothstep(0.86, 1.4, cc.y);
          if (pw > 0.001) {
            vec3 top = vec3(0.0);
            for (int i = 0; i < 12; i++) top += texture2D(uVid, vec2((float(i) + 0.5) / 12.0, 0.86)).rgb;
            vid = mix(vid, top / 12.0, pw);
          }
          // sotto l'orizzonte del palco lo schermo sfuma nel buio
          vid *= smoothstep(-0.34, -0.2, cc.y);
          col = mix(col, vid * 1.15, vk);
        }
        // punti LED visibili solo da vicino; da lontano la loro media (niente moiré)
        float px = max(fwidth(g.x), fwidth(g.y));
        float dotm = smoothstep(0.5, 0.28, length(f));
        col = col * mix(dotm * 1.2 + 0.05, 0.78, smoothstep(0.2, 0.6, px));
        gl_FragColor = vec4(col * uOn * (1.0 + uGain), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 96, 64), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -5;
  mesh.userData.u = u;
  return mesh;
}
