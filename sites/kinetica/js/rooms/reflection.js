// Installazione 03 — Reflection. Due specchi piani affacciati e uno specchio convesso.
// Due specchi paralleli equivalgono a una fila infinita di copie della sala, alternate dritte e ribaltate:
// la copia k sta a x = 2·a·k con scala x = (−1)^k (a = metà larghezza della sala). Qui le copie si disegnano
// davvero, con la stessa camera, in un target a parte; gli specchi sono due lastre che leggono quel target
// alle proprie coordinate di schermo. La prospettiva di ogni livello è quindi esatta, e la lastra può
// deformare l'immagine (ammaccatura sotto il puntatore, respiro lento) spostando le coordinate di lettura.
// Lo specchio convesso legge invece una ripresa grandangolare fatta dal suo centro, lungo il raggio riflesso.
import * as THREE from 'three';
import { quality, scaledTarget, seg } from '../../_shared/engine/vol3/index.js';
import { Sculpture, FORM } from '../sculpture.js';
import { C } from '../config.js';

export const REFLECTION_COUNT = quality.pick(260, 200, 120);
export const REFLECTION_LEVELS = quality.pick(5, 4, 3);

const HALF = 9;                 // metà larghezza della sala: gli specchi sono a x = ±9
const MW = 14, MH = 7, MY = 4.6; // lastra: larghezza, altezza, quota del centro
const CAP = { x: -5.9, y: 5.4, r: 2.3, angle: THREE.MathUtils.degToRad(24) };

const MIRROR_VERT = /* glsl */ `
varying vec4 vClip; varying vec2 vUv;
void main(){
  vUv = uv;
  vClip = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  gl_Position = vClip;
}`;
const MIRROR_FRAG = /* glsl */ `
uniform sampler2D tMirror; uniform vec4 uDent; uniform float uTime, uBend, uLive; uniform vec2 uRes, uAsp;
varying vec4 vClip; varying vec2 vUv;
void main(){
  // vista da un'altra sala (attraverso il varco) la lastra non ha un riflesso aggiornato: resta un vetro opaco
  if (uLive < .5) { gl_FragColor = vec4(vec3(.74, .73, .705) * (.9 + .1 * vUv.y), 1.); return; }
  vec2 suv = vClip.xy / vClip.w * .5 + .5;
  // altezza della lastra deformata, in metri sulla lastra: ammaccatura del puntatore + respiro
  vec2 m = (vUv - .5) * uAsp;
  vec2 d = m - uDent.xy;
  float h = uDent.z * exp(-dot(d, d) / (uDent.w * uDent.w))
          + uBend * sin(m.x * .8 + uTime * .55) * sin(m.y * 1.05 - uTime * .4);
  // la pendenza della lastra sposta il riflesso: gradiente in coordinate di schermo
  vec2 g = vec2(dFdx(h), dFdy(h)) * uRes;
  suv = clamp(suv + g * .0021, vec2(.002), vec2(.998));
  vec3 c = texture2D(tMirror, suv).rgb;
  c *= vec3(.94, .955, .96);
  c *= 1. - .35 * min(1., length(g) * .012);
  gl_FragColor = vec4(c, 1.);
}`;

const CAP_VERT = /* glsl */ `
varying vec3 vWp; varying vec3 vWn; varying vec3 vLn;
void main(){
  vec4 wp = modelMatrix * vec4(position, 1.);
  vWp = wp.xyz;
  vWn = normalize(mat3(modelMatrix) * normal);
  vLn = normal;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const CAP_FRAG = /* glsl */ `
uniform sampler2D tCap; uniform mat4 uCapVP; uniform vec3 uCapPos; uniform float uLive;
varying vec3 vWp; varying vec3 vWn; varying vec3 vLn;
void main(){
  if (uLive < .5) { gl_FragColor = vec4(vec3(.7, .69, .665) * (.75 + .25 * vLn.z), 1.); return; }
  vec3 V = normalize(vWp - cameraPosition);
  vec3 R = reflect(V, normalize(vWn));
  vec4 q = uCapVP * vec4(uCapPos + R, 1.);
  vec2 uv = clamp(q.xy / max(q.w, 1e-3) * .5 + .5, vec2(.004), vec2(.996));
  vec3 c = texture2D(tCap, uv).rgb * vec3(.93, .95, .96);
  // bordo: la calotta si scurisce dove la normale si allontana dall'asse
  float rim = 1. - smoothstep(.905, .93, vLn.z);
  c *= 1. - .5 * rim;
  gl_FragColor = vec4(c, 1.);
}`;

// i target sopravvivono al rilascio del modulo (si ridimensionano con lo stage): si creano una volta sola
let targets = null;

const _ray = new THREE.Ray(), _ndc = new THREE.Vector3(), _hit = new THREE.Vector3(), _pl = new THREE.Plane();
const _fr = new THREE.Frustum(), _pm = new THREE.Matrix4(), _box = new THREE.Box3(), _v = new THREE.Vector3();
const _t = new THREE.Matrix4(), _s = new THREE.Matrix4(), _w = new THREE.Matrix4(), _col = new THREE.Color();

export function createReflection(ctx, room, gallery) {
  const { stage } = ctx;
  const { renderer, scene } = stage;
  const K = REFLECTION_LEVELS;
  const group = new THREE.Group();

  if (!targets) {
    // Il riflesso si legge alle coordinate di schermo: a mezza risoluzione e senza antialiasing le barre nello
    // specchio diventavano quadretti. Ora il target ha la risoluzione della scena e gli stessi campioni MSAA.
    // Le copie si disegnano con più render() sullo stesso target senza cancellarlo: con l'MSAA funziona finché
    // three non scarta il buffer multicampione dopo ogni risoluzione, cioè ovunque tranne dove l'MSAA è implicito
    // (WEBGL_multisampled_render_to_texture, GPU mobili) o su Oculus Browser: lì si resta senza campioni.
    const implicit = renderer.extensions.has('WEBGL_multisampled_render_to_texture')
      || /OculusBrowser/.test(navigator.userAgent);
    // renderer software (vedi main.js): specchi a mezza risoluzione, senza campioni
    const soft = !!(ctx.kin && ctx.kin.software);
    const samples = implicit || soft ? 0 : quality.pick(4, 4, 0);
    const CS = soft ? quality.pick(512, 512, 320) : quality.pick(1024, 1024, 448);
    targets = {
      mirror: scaledTarget(stage, soft ? quality.pick(0.6, 0.5, 0.45) : quality.pick(1, 1, 0.6), { depth: true, samples }),
      cap: new THREE.WebGLRenderTarget(CS, CS, { type: THREE.HalfFloatType, depthBuffer: true, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, samples }),
    };
  }

  // ——— la scultura: un anello con l'asse rivolto agli specchi (nei riflessi diventa un tunnel di anelli) ———
  const sc = new Sculpture({ max: REFLECTION_COUNT, scale: 2.2, elem: [0.56, 0.15, 0.04], form: FORM.ring });
  sc.uniforms.uBehave.value.set(0.4, 0.25, 0, 0);
  const holder = new THREE.Group();
  holder.position.set(0, MY, 0);
  holder.rotation.y = Math.PI / 2;
  holder.add(sc.mesh);
  group.add(holder);

  // ——— specchi piani ———
  const mirrorGeo = new THREE.PlaneGeometry(MW, MH);
  const mirrors = [-1, 1].map((side) => {
    const mat = new THREE.ShaderMaterial({
      vertexShader: MIRROR_VERT, fragmentShader: MIRROR_FRAG,
      uniforms: {
        tMirror: { value: targets.mirror.target.texture }, uDent: { value: new THREE.Vector4(0, 0, 0, 1.5) },
        uTime: { value: 0 }, uBend: { value: 0.22 }, uRes: { value: new THREE.Vector2(1, 1) }, uAsp: { value: new THREE.Vector2(MW, MH) },
        uLive: { value: 0 },
      },
    });
    const m = new THREE.Mesh(mirrorGeo, mat);
    m.position.set(side * HALF, MY, 0);
    m.rotation.y = -side * Math.PI / 2;
    m.userData.side = side;
    group.add(m);
    return m;
  });
  // cornici sottili in grafite: dicono "lastra" senza aggiungere un oggetto
  const frameGeo = new THREE.EdgesGeometry(mirrorGeo);
  const frameMat = new THREE.LineBasicMaterial({ color: C.graphite });
  for (const m of mirrors) {
    const f = new THREE.LineSegments(frameGeo, frameMat);
    f.position.copy(m.position); f.rotation.copy(m.rotation);
    f.position.x -= m.userData.side * 0.012;
    group.add(f);
  }

  // ——— specchio convesso sulla parete di fondo ———
  const Rs = CAP.r / Math.sin(CAP.angle);
  const capGeo = new THREE.SphereGeometry(Rs, 56, 14, 0, Math.PI * 2, 0, CAP.angle);
  capGeo.rotateX(Math.PI / 2);
  capGeo.translate(0, 0, -Rs * Math.cos(CAP.angle));
  const capZ = -room.size[2] / 2 + 0.02;
  // la camera della calotta resta fuori dal gruppo della sala (che viene spostato per disegnare le copie)
  const capCam = new THREE.PerspectiveCamera(138, 1, 0.25, 80);
  capCam.position.set(CAP.x, CAP.y, capZ + Rs * (1 - Math.cos(CAP.angle))).applyMatrix4(room.matrix);
  capCam.up.copy(room.up);
  capCam.lookAt(new THREE.Vector3(CAP.x, CAP.y, capZ + 10).applyMatrix4(room.matrix));
  capCam.updateMatrixWorld(true);
  const capMat = new THREE.ShaderMaterial({
    vertexShader: CAP_VERT, fragmentShader: CAP_FRAG,
    uniforms: { tCap: { value: targets.cap.texture }, uCapVP: { value: new THREE.Matrix4() }, uCapPos: { value: new THREE.Vector3() }, uLive: { value: 0 } },
  });
  capMat.uniforms.uCapVP.value.multiplyMatrices(capCam.projectionMatrix, capCam.matrixWorldInverse);
  capMat.uniforms.uCapPos.value.setFromMatrixPosition(capCam.matrixWorld);
  const cap = new THREE.Mesh(capGeo, capMat);
  cap.position.set(CAP.x, CAP.y, capZ);
  group.add(cap);
  const ringGeo = new THREE.TorusGeometry(CAP.r, 0.035, 8, 72);
  const ringMat = new THREE.MeshBasicMaterial({ color: C.graphite });
  const capRing = new THREE.Mesh(ringGeo, ringMat);
  capRing.position.set(CAP.x, CAP.y, capZ + 0.02);
  group.add(capRing);

  const dent = [{ x: 0, y: 0, k: 0 }, { x: 0, y: 0, k: 0 }];
  const debug = { count: REFLECTION_COUNT, levels: K, sides: 0, passes: 0, cap: false, dent: 0 };
  const dim = (v) => { room.shellMat.uniforms.uDim.value = v; room.floorMat.uniforms.uDim.value = v; };
  let time = 0, isCur = false;

  function visibleInFrustum(camera, mesh) {
    _pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    _fr.setFromProjectionMatrix(_pm);
    _box.setFromObject(mesh);
    return _fr.intersectsBox(_box);
  }

  // i due passaggi attaccati alla sala si vedono dai varchi: vanno spostati insieme a ogni copia
  const mine = gallery.links.filter((l) => l.A === room || l.B === room);
  const inv = new THREE.Matrix4().copy(room.matrix).invert();

  /** Disegna la sala spostata nella copia k (k = 0: la sala vera). */
  function drawCopy(k, camera) {
    const g = room.group;
    _t.makeTranslation(2 * HALF * k, 0, 0);
    _s.makeScale(Math.abs(k) % 2 ? -1 : 1, 1, 1);
    g.matrix.copy(room.matrix).multiply(_t).multiply(_s);
    g.updateMatrixWorld(true);
    _w.copy(g.matrix).multiply(inv);
    for (const l of mine) { l.mesh.matrix.copy(_w).multiply(l.frame); l.mesh.updateMatrixWorld(true); }
    const a = Math.abs(k);
    dim(Math.pow(0.9, a));
    sc.material.envMapIntensity = Math.pow(0.86, a);
    renderer.render(scene, camera);
  }

  return {
    group, debug,
    shadow: { center: [0, 0], size: 12, strength: 0.42 },
    reflect: 0.75,
    onReflect(on) { for (const m of mirrors) m.visible = !on; cap.visible = !on; },

    update(local, t, dt, pointer, isCurrent) {
      isCur = isCurrent;
      // i riflessi si disegnano solo quando la sala è quella corrente (vedi prepass)
      for (const m of mirrors) m.material.uniforms.uLive.value = isCurrent ? 1 : 0;
      capMat.uniforms.uLive.value = isCurrent ? 1 : 0;
      time += dt * stage.motion;
      // l'anello si chiude in sfera a metà percorso (davanti allo specchio convesso) e si riapre verso l'uscita
      const k = seg(local, 0.5, 0.74) * (1 - seg(local, 0.88, 1));
      sc.setForms(FORM.ring, FORM.sphere, k);
      sc.tick(dt * stage.motion);
      sc.mesh.rotation.z = sc.time * 0.14;

      // il puntatore ammacca la lastra che sta indicando
      const active = isCurrent && pointer.inside && performance.now() - pointer.moved < 4000;
      let any = 0;
      if (active) {
        _ndc.set(pointer.sx, pointer.sy, 0.5).unproject(stage.camera);
        _ray.origin.copy(stage.camera.position);
        _ray.direction.copy(_ndc).sub(stage.camera.position).normalize();
      }
      mirrors.forEach((m, i) => {
        let target = 0;
        if (active) {
          m.getWorldDirection(_v);
          _pl.setFromNormalAndCoplanarPoint(_v, m.getWorldPosition(_hit));
          if (_ray.direction.dot(_v) < 0 && _ray.intersectPlane(_pl, _hit)) {
            m.worldToLocal(_hit);
            if (Math.abs(_hit.x) < MW / 2 + 1 && Math.abs(_hit.y) < MH / 2 + 1) {
              dent[i].x += (_hit.x - dent[i].x) * Math.min(1, dt * 7);
              dent[i].y += (_hit.y - dent[i].y) * Math.min(1, dt * 7);
              target = 1;
            }
          }
        }
        dent[i].k += (target - dent[i].k) * Math.min(1, dt * 3);
        any = Math.max(any, dent[i].k);
        const u = m.material.uniforms;
        u.uDent.value.set(dent[i].x, dent[i].y, dent[i].k * 0.95, 1.5);
        u.uTime.value = time;
        u.uRes.value.set(stage.size.pw, stage.size.ph);
      });
      debug.dent = any;
    },

    /** Passate proprie della sala: la fila di copie per gli specchi piani, la ripresa grandangolare per la calotta. */
    prepass(rendererArg, camera, { only, back }) {
      if (!isCur) return;
      const linkVis = gallery.links.map((l) => l.mesh.visible);
      gallery.links.forEach((l) => { l.mesh.visible = mine.includes(l); });
      only();
      for (const m of mirrors) m.visible = false;
      cap.visible = false; capRing.visible = false;
      const auto = renderer.autoClear;
      renderer.getClearColor(_col);
      // in fondo alla fila non c'è la sala: il nero morbido di una lastra che ha esaurito la luce
      const end = Math.pow(0.9, K + 1) * 0.42;
      renderer.setClearColor(new THREE.Color().setRGB(C.ivory.r * end, C.ivory.g * end, C.ivory.b * end), 1);

      // cosa si vede davvero: si decide prima di spostare la sala (le copie cambiano le matrici)
      const seen = mirrors.map((m) => visibleInFrustum(camera, m));
      const capSeen = visibleInFrustum(camera, cap);
      debug.cap = capSeen;

      // 1. specchi piani: copie ±1…±K con la camera vera
      let sides = 0, passes = 0;
      renderer.setRenderTarget(targets.mirror.target);
      renderer.clear();
      renderer.autoClear = false;
      mirrors.forEach((m, i) => {
        if (!seen[i]) return;
        sides++;
        for (let k = 1; k <= K; k++) { drawCopy(m.userData.side * k, camera); passes++; }
      });
      debug.sides = sides; debug.passes = passes;

      // 2. calotta: la sala e le due copie più vicine riprese dal centro dello specchio convesso
      if (capSeen) {
        renderer.setRenderTarget(targets.cap);
        renderer.clear();
        const n = quality.tier === 'low' ? 0 : 1;
        for (let k = -n; k <= n; k++) drawCopy(k, capCam);
      }

      // ripristino
      room.group.matrix.copy(room.matrix);
      room.group.updateMatrixWorld(true);
      for (const l of mine) { l.mesh.matrix.copy(l.frame); l.mesh.updateMatrixWorld(true); }
      dim(1);
      sc.material.envMapIntensity = 1;
      renderer.autoClear = auto;
      renderer.setClearColor(_col, 1);
      for (const m of mirrors) m.visible = true;
      cap.visible = true; capRing.visible = true;
      gallery.links.forEach((l, i) => { l.mesh.visible = linkVis[i]; });
      back();
    },

    dispose() {
      sc.dispose();
      mirrorGeo.dispose(); frameGeo.dispose(); frameMat.dispose(); capGeo.dispose(); capMat.dispose(); ringGeo.dispose(); ringMat.dispose();
      for (const m of mirrors) m.material.dispose();
    },
  };
}
