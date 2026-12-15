// Mondo: cielo a gradiente, ora del giorno (notte → tramonto → giorno), pioggia e ambiente riflesso.
// L'ora è un numero 0..1 interpolato fra tre quadri; il meteo è un valore 0..1 che sfuma verso grigio e bagnato.
import * as THREE from 'three';

// quadri chiave: notte, tramonto, giorno
const KEYS = [
  { top: '#04050a', hor: '#0a0c14', fog: '#07080c', sun: '#9fb0ff', sunI: 0.9, rim: 0.6, hemi: 0.5, hemiSky: '#2b3150', env: 0.32, exp: 1.05, asphalt: 1, lamp: 1, beam: 1, city: 0.7, sheen: 0.4 },
  { top: '#2b2f6e', hor: '#ff9560', fog: '#5b4a5e', sun: '#ffb27a', sunI: 1.3, rim: 0.5, hemi: 0.9, hemiSky: '#6a5a8a', env: 0.75, exp: 1.1, asphalt: 2.6, lamp: 0.55, beam: 0.7, city: 0.25, sheen: 0.9 },
  { top: '#4f8fdc', hor: '#cfe2f3', fog: '#bdd2e4', sun: '#fff2dc', sunI: 2.6, rim: 0.35, hemi: 1.5, hemiSky: '#9cc4ee', env: 1.15, exp: 1.0, asphalt: 6, lamp: 0, beam: 0.25, city: 0, sheen: 1.2 },
];
const RAIN_GREY = new THREE.Color('#5a626d');

const skyVert = /* glsl */`
  varying vec3 vDir;
  void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const skyFrag = /* glsl */`
  uniform vec3 uTop, uHor; varying vec3 vDir;
  void main() {
    float h = clamp(vDir.y, 0.0, 1.0);
    vec3 c = mix(uHor, uTop, pow(h, 0.55));
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }`;

function skyMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() } },
    vertexShader: skyVert, fragmentShader: skyFrag, side: THREE.BackSide, depthWrite: false, fog: false,
  });
}

export function createWorld({ scene, renderer, lights, mobile }) {
  const { sun, rim, hemi, lampLights } = lights;
  const S = { tod: 0, rain: 0, rainT: 0 }; // stato: ora (0 notte, .5 tramonto, 1 giorno), pioggia attuale e obiettivo

  // cielo: sfera che segue la camera
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), skyMaterial());
  sky.renderOrder = -10; sky.frustumCulled = false;
  scene.add(sky);
  scene.background = null;

  // valori correnti derivati dall'ora e dal meteo
  const cur = {
    fog: new THREE.Color(), top: new THREE.Color(), hor: new THREE.Color(), asphalt: 1, lamp: 1, beam: 1, city: 1, sheen: 0, wet: 0, exp: 1,
  };
  const ca = new THREE.Color(), cb = new THREE.Color();
  const mix = (a, b, f) => a + (b - a) * f;

  function apply() {
    // ora → due quadri adiacenti
    const t = Math.min(0.9999, Math.max(0, S.tod)) * (KEYS.length - 1);
    const i = Math.floor(t), f = t - i, A = KEYS[i], B = KEYS[i + 1];
    const r = S.rain;
    const col = (k) => ca.set(A[k]).lerp(cb.set(B[k]), f);
    cur.top.copy(col('top')).lerp(RAIN_GREY.clone().multiplyScalar(0.25 + 0.55 * S.tod), r * 0.65);
    cur.hor.copy(col('hor')).lerp(RAIN_GREY.clone().multiplyScalar(0.3 + 0.6 * S.tod), r * 0.7);
    cur.fog.copy(col('fog')).lerp(RAIN_GREY.clone().multiplyScalar(0.25 + 0.6 * S.tod), r * 0.7);
    cur.asphalt = mix(A.asphalt, B.asphalt, f) * (1 - 0.35 * r);
    cur.lamp = mix(A.lamp, B.lamp, f);
    cur.beam = mix(A.beam, B.beam, f);
    cur.city = mix(A.city, B.city, f) * (1 - 0.5 * r);
    cur.sheen = mix(A.sheen, B.sheen, f);
    cur.wet = r;
    cur.exp = mix(A.exp, B.exp, f);

    sky.material.uniforms.uTop.value.copy(cur.top);
    sky.material.uniforms.uHor.value.copy(cur.hor);
    scene.fog.color.copy(cur.fog);
    sun.color.copy(col('sun')); sun.intensity = mix(A.sunI, B.sunI, f) * (1 - 0.45 * r);
    rim.intensity = mix(A.rim, B.rim, f) * (1 - 0.3 * r);
    hemi.intensity = mix(A.hemi, B.hemi, f);
    hemi.color.copy(col('hemiSky'));
    scene.environmentIntensity = mix(A.env, B.env, f) * (1 - 0.3 * r);
    renderer.toneMappingExposure = cur.exp;
    // il sole di giorno è più alto e meno laterale
    sun.position.set(-6 + 4 * S.tod, 10 + 6 * S.tod, 8);
  }

  // ---- ambiente riflesso: una strada procedurale con barre luminose, rigenerata quando cambia l'ora ----
  const pmrem = new THREE.PMREMGenerator(renderer);
  let envTarget = null, envKey = '';
  function buildEnvScene() {
    const e = new THREE.Scene();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(80, 24, 16), skyMaterial());
    dome.material.uniforms.uTop.value.copy(cur.top).multiplyScalar(1.0);
    dome.material.uniforms.uHor.value.copy(cur.hor).multiplyScalar(1.4);
    e.add(dome);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.03, 0.03, 0.035).multiplyScalar(cur.asphalt * 0.9) }));
    ground.position.y = -0.4; e.add(ground);
    // barre dei lampioni: lunghe righe calde sopra la strada (di giorno spente)
    const lampOn = cur.lamp * (1 - 0.6 * S.rain);
    if (lampOn > 0.02) {
      const warm = new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 7, 4.5).multiplyScalar(lampOn) });
      for (const z of [-9, 6]) for (let x = -60; x <= 60; x += 15) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(5, 0.2, 0.6), warm); b.position.set(x, 8, z); e.add(b);
      }
    }
    // due strisce al neon nei colori del logo, basse, ai lati: danno il riflesso colorato lungo le fiancate
    const neon = (c, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(70, 0.25, 0.25), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(4.5 * (0.35 + 0.65 * (1 - S.tod))) })); m.position.set(0, 1.2, z); e.add(m); };
    neon('#2438d9', -12); neon('#ff304f', 13);
    // finestra luminosa per il giorno: un grande pannello bianco dà il riflesso morbido sul cofano
    if (S.tod > 0.4) { const p = new THREE.Mesh(new THREE.PlaneGeometry(60, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(2.2 * S.tod), side: THREE.DoubleSide })); p.position.set(-10, 25, -10); p.rotation.x = Math.PI / 2.3; e.add(p); }
    return e;
  }
  function rebuildEnv() {
    const key = `${S.tod.toFixed(2)}|${S.rain.toFixed(1)}`;
    if (key === envKey) return;
    envKey = key;
    const e = buildEnvScene();
    const t = pmrem.fromScene(e, 0.03);
    if (envTarget) envTarget.dispose();
    envTarget = t;
    scene.environment = t.texture;
    e.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  }

  // ---- pioggia: segmenti che cadono attorno alla camera ----
  const N = mobile ? 360 : 800, BOX = { x: 30, y: 12, z: 20 };
  const rp = new Float32Array(N * 6), seed = [];
  for (let i = 0; i < N; i++) seed.push({ x: (Math.random() - 0.5) * BOX.x * 2, y: Math.random() * BOX.y, z: (Math.random() - 0.5) * BOX.z * 2, v: 16 + Math.random() * 8 });
  const rgeo = new THREE.BufferGeometry();
  rgeo.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  const rmat = new THREE.LineBasicMaterial({ color: '#b8c6dc', transparent: true, opacity: 0, depthWrite: false, fog: false });
  const rain = new THREE.LineSegments(rgeo, rmat);
  rain.frustumCulled = false; rain.visible = false;
  scene.add(rain);

  let envDirtyAt = 0, lastTod = -1, lastRain = -1;
  apply(); rebuildEnv();

  return {
    state: S, cur,
    setTime(t) { S.tod = Math.min(1, Math.max(0, t)); },
    setRain(on) { S.rainT = on ? 1 : 0; },
    /** worldSpeed: unità al secondo con cui la strada scorre verso -X. */
    update(dt, camera, worldSpeed, now) {
      S.rain += (S.rainT - S.rain) * Math.min(1, dt * 1.2);
      if (Math.abs(S.rainT - S.rain) < 0.01) S.rain = S.rainT;
      apply();
      sky.position.copy(camera.position);
      // l'ambiente riflesso si rigenera al massimo ogni mezzo secondo
      if ((Math.abs(S.tod - lastTod) > 0.02 || Math.abs(S.rain - lastRain) > 0.2) && now - envDirtyAt > 0.5) {
        envDirtyAt = now; lastTod = S.tod; lastRain = S.rain; rebuildEnv();
      }
      // pioggia
      rain.visible = S.rain > 0.02;
      if (rain.visible) {
        rmat.opacity = 0.38 * S.rain;
        const cx = camera.position.x, cz = camera.position.z, len = 0.7;
        for (let i = 0; i < N; i++) {
          const s = seed[i];
          s.y -= s.v * dt;
          s.x -= worldSpeed * dt;
          if (s.y < 0) { s.y += BOX.y; s.x = (Math.random() - 0.5) * BOX.x * 2; s.z = (Math.random() - 0.5) * BOX.z * 2; }
          if (s.x < -BOX.x) s.x += BOX.x * 2;
          const x = cx + s.x, z = cz + s.z, y = -0.35 + s.y;
          rp.set([x, y, z, x - worldSpeed * 0.012, y + len, z], i * 6);
        }
        rgeo.attributes.position.needsUpdate = true;
      }
    },
  };
}
