// «Trafila la tua pasta»: il disco di bronzo, i fili che escono, il coltello, i pezzi che cadono sul telaio.
import * as THREE from 'three';
import { FORMATI, geometria, texturePasta, fascio, creaDisco } from './pasta.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), RAD = Math.PI / 180;
const TILT = 34 * RAD;                                          // il disco guarda in avanti e un po' in basso
const NORM = new THREE.Vector3(0, -Math.sin(TILT), Math.cos(TILT)), YL = new THREE.Vector3(0, Math.cos(TILT), Math.sin(TILT)), XL = new THREE.Vector3(1, 0, 0);
const PHI = Math.PI / 2 - TILT;                                 // dalla normale alla verticale
const DY = 4.3, PIANO = -4.0, CZ = 2.5;                        // quota del disco, del telaio, centro del telaio

export function creaTrafila(canvas, { mobile, ridotto, onStato = () => {}, onCaduta = () => {}, onTelaio = () => {} } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.5));
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 1, 80);

  /* luce: una finestra calda alle spalle, un pannello chiaro davanti */
  {
    const s = new THREE.Scene(), pan = (w, h, x, y, z, c, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying float y; void main(){ y = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying float y; void main(){ gl_FragColor = vec4(mix(vec3(0.62, 0.45, 0.27), vec3(0.95, 0.86, 0.72), smoothstep(-0.8, 0.4, y)), 1.0); }' })));
    pan(9, 12, 9, 7, -7, '#ffdfae', 5); pan(9, 9, -9, 7, 8, '#fff6ea', 3.6); pan(5, 5, 8, -2, 9, '#ffeccb', 1.8); pan(13, 7, -2, -9, 4.5, '#fff0d6', 2.4); pan(3, 9, 5.5, -8, 5, '#2a1a0c', 1); pan(12, 1.4, 0, -8.6, 2.2, '#2a1a0c', 1); pan(1.4, 12, 2.5, -4, 11, '#fff5e6', 4);
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(s, 0.02).texture; pm.dispose();
  }
  scene.environmentIntensity = 0.44;
  const sole = new THREE.DirectionalLight(0xfff0d2, 3.3); sole.position.set(6.5, 11.5, 7.5); sole.target.position.set(0, -1, 1.5); sole.castShadow = true;
  sole.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048); Object.assign(sole.shadow.camera, { left: -14, right: 14, top: 12, bottom: -12, near: 1, far: 36 }); sole.shadow.bias = -0.0006; sole.shadow.normalBias = 0.025; sole.shadow.radius = 7;
  const contro = new THREE.DirectionalLight(0xffca8a, 1.8); contro.position.set(5, 6, -9); scene.add(sole, sole.target, contro);

  /* telaio: cornice di legno e rete chiara, come quelli da essiccazione */
  let W = 6.6, D = 3.3; const telaio = new THREE.Group(); scene.add(telaio);
  const legnoT = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#e4cda6'; x.fillRect(0, 0, 512, 64); for (let i = 0; i < 150; i++) { x.strokeStyle = `rgba(${120 + Math.random() * 50},${78 + Math.random() * 30},40,${0.06 + Math.random() * 0.14})`; x.lineWidth = 0.6 + Math.random() * 1.6; const y = Math.random() * 64; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(170, y + Math.random() * 8 - 4, 340, y + Math.random() * 8 - 4, 512, y); x.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })();
  const reteT = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#cdb68c'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const v = (i + j) % 2; x.fillStyle = v ? '#f6ead0' : '#ecdcb9'; v ? x.fillRect(i * 16 + 1, j * 16 + 3, 15, 10) : x.fillRect(i * 16 + 3, j * 16 + 1, 10, 15); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
  const legno = new THREE.MeshStandardMaterial({ map: legnoT, color: 0xe6d9c8, roughness: 0.72 }), rete = new THREE.MeshStandardMaterial({ map: reteT, color: 0xf1ebe0, bumpMap: reteT, bumpScale: 1.5, roughness: 0.95 });
  function faiTelaio() {
    telaio.children.forEach((c) => c.geometry.dispose()); telaio.clear(); reteT.repeat.set(W * 3.4, D * 3.4);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, D * 2).rotateX(-Math.PI / 2), rete); f.position.set(0, PIANO, CZ); f.receiveShadow = true; telaio.add(f);
    const asse = (w, h, d, x, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), legno); m.position.set(x, PIANO + h / 2 - 0.35, z); m.castShadow = m.receiveShadow = true; telaio.add(m); };
    asse(W * 2 + 0.7, 0.95, 0.35, 0, CZ - D - 0.17); asse(W * 2 + 0.7, 0.95, 0.35, 0, CZ + D + 0.17); asse(0.35, 0.95, D * 2, -W - 0.17, CZ); asse(0.35, 0.95, D * 2, W + 0.17, CZ);
  }
  const suolo = new THREE.Mesh(new THREE.PlaneGeometry(60, 30).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: 0x2c4358, opacity: 0.2 })); suolo.position.y = PIANO - 0.36; suolo.receiveShadow = true; scene.add(suolo);

  /* dischi e testa della pressa */
  const testa = new THREE.Group(); testa.position.set(0, DY, 0); testa.rotation.x = TILT; scene.add(testa);
  const coltello = new THREE.Group(); {
    const lama = new THREE.Shape([[0, -0.1], [3.55, -0.2], [3.7, 0.06], [3.5, 0.2], [0, 0.16]].map(([a, b]) => new THREE.Vector2(a, b)));
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(lama, { depth: 0.03, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.02, bevelSegments: 2 }), new THREE.MeshStandardMaterial({ color: 0xdfe3e6, metalness: 1, roughness: 0.24, envMap: scene.environment, envMapIntensity: 1.1 }));
    m.castShadow = true; coltello.add(m); coltello.position.z = 0.16; coltello.visible = false; testa.add(coltello);
  }
  const tex = texturePasta(), geo = {}, fili = {}, mucchi = {}, dischi = {};
  let nome = null, disco = null, cambio = null;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), V = new THREE.Vector3(), V2 = new THREE.Vector3(), ZZ = new THREE.Vector3(0, 0, 1), UNO = new THREE.Vector3(1, 1, 1);
  const baseFili = new THREE.Matrix4().makeBasis(XL, YL, NORM);
  function prepara(n, scritta) {
    if (geo[n]) return; const f = FORMATI[n]; geo[n] = geometria(n, mobile ? 2 : 1);
    const a = fili[n] = fascio(n, geo[n], tex, f.fori.length, { mezzo: false }); a.count = f.fori.length; a.visible = false;
    f.fori.forEach(([x, y], k) => { V.set(0, DY, 0).addScaledVector(XL, x).addScaledVector(YL, y).addScaledVector(NORM, 0.04); M.copy(baseFili).setPosition(V); a.setMatrixAt(k, M); });
    const b = mucchi[n] = fascio(n, geometria(n, mobile ? 3 : 2), tex, f.tetto, { mezzo: true, leggero: true }); scene.add(a, b);
    dischi[n] = creaDisco(n, scritta); dischi[n].visible = false; dischi[n].traverse((o) => { if (o.material?.metalness === 1) { o.material.envMap = scene.environment; o.material.envMapIntensity = 1.5; } }); testa.add(dischi[n]);
  }

  /* ───────── fisica: ogni pezzo è una fila di sfere tenute rigide; collisioni a griglia, chi si ferma dorme ───────── */
  let corpi = [], spostaTelaio = 0, vTelaio = 0, cambioTelaio = 0, pieno = 0;
  const griglia = new Map(), CELLA = 1.9, chiave = (x, z) => ((Math.floor(x / CELLA) + 64) << 8) | (Math.floor(z / CELLA) + 64);
  function nasce(n, i, L, centro, asse, vel, fase, curva) {
    const f = FORMATI[n], r = f.r, lungo = r < 0.2, m = lungo ? 6 : clamp(Math.ceil((L - r) / (r * 1.5)) + 1, 2, 7), h = Math.max(L / 2 - r * (lungo ? 0 : 0.6), r * 0.25);
    const p = new Float32Array(m * 3), o = new Float32Array(m * 3), t = new Float32Array(m);
    for (let k = 0; k < m; k++) { t[k] = -h + (2 * h * k) / (m - 1); for (let a = 0; a < 3; a++) { const c = centro.getComponent(a) + asse.getComponent(a) * t[k]; p[k * 3 + a] = c; o[k * 3 + a] = c - vel.getComponent(a) * PASSO + (Math.random() - 0.5) * 0.018 * (k / (m - 1) - 0.5) * 2; } }
    const q = new THREE.Quaternion().setFromRotationMatrix(M.makeBasis(XL, V.crossVectors(asse, XL).normalize(), asse));
    corpi.push({ n, i, L, r, m, p, o, t, h, q, asse: asse.clone(), dorme: false, fermo: 0, fase, curva, eta: 0, chiuso: 0, tocco: false, sch: n === 'pacchero' ? 0.86 + Math.random() * 0.1 : 1 });
  }
  const PASSO = 1 / 240;
  function passo() {
    griglia.clear();
    for (const b of corpi) for (let k = 0; k < b.m; k++) { const c = chiave(b.p[k * 3], b.p[k * 3 + 2]); let l = griglia.get(c); if (!l) griglia.set(c, (l = [])); l.push(b, k); }
    for (const b of corpi) {
      if (b.dorme) continue; const { p, o, m, r, t } = b;
      for (let k = 0; k < m * 3; k += 3) {
        for (let a = 0; a < 3; a++) { const v = (p[k + a] - o[k + a]) * 0.9992; o[k + a] = p[k + a]; p[k + a] += clamp(v, -0.12, 0.12) + (a === 1 ? -26 * PASSO * PASSO : 0); }
      }
      let contatti = 0;
      for (let k = 0; k < m; k++) {
        const j = k * 3, cx = Math.floor(p[j] / CELLA), cz = Math.floor(p[j + 2] / CELLA);
        for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
          const l = griglia.get(((cx + dx + 64) << 8) | (cz + dz + 64)); if (!l) continue;
          for (let e = 0; e < l.length; e += 2) {
            const c = l[e]; if (c === b) continue; const g = l[e + 1] * 3, R = r + c.r;
            const x = p[j] - c.p[g], y = p[j + 1] - c.p[g + 1]; if (y > R || y < -R || x > R || x < -R) continue; const z = p[j + 2] - c.p[g + 2], d2 = x * x + y * y + z * z;
            if (d2 >= R * R || d2 < 1e-8) continue; const d = Math.sqrt(d2), w = c.dorme ? 1 : 0.5, s = Math.min(((R - d) / d) * w, 0.12 / d) * 0.6;
            p[j] += x * s; p[j + 1] += y * s; p[j + 2] += z * s; if (!c.dorme) { c.p[g] -= x * s; c.p[g + 1] -= y * s; c.p[g + 2] -= z * s; } contatti++;
            const at = 0.05; for (let a = 0; a < 3; a++) o[j + a] += (p[j + a] - o[j + a]) * at;
          }
        }
        if (p[j + 1] < PIANO + r) { p[j + 1] = PIANO + r; const vy = p[j + 1] - o[j + 1]; o[j + 1] = p[j + 1] + Math.min(0, vy) * 0.22; o[j] += (p[j] - o[j]) * 0.1; o[j + 2] += (p[j + 2] - o[j + 2]) * 0.1; contatti++; if (!b.tocco) { b.tocco = true; onCaduta(b.n, p[j]); } }
        if (p[j + 1] < PIANO + 2.6) { const X = W - r * 0.9, Z = D - r * 0.9; if (Math.abs(p[j]) > X) p[j] += (Math.sign(p[j]) * X - p[j]) * 0.3; if (Math.abs(p[j + 2] - CZ) > Z) p[j + 2] += (CZ + Math.sign(p[j + 2] - CZ) * Z - p[j + 2]) * 0.3; }
      }
      b.contatti = contatti;
      // rigidità: centro e asse migliori, poi le sfere tornano in fila
      let x = 0, y = 0, z = 0, ax = 0, ay = 0, az = 0; for (let k = 0; k < m; k++) { const j = k * 3; x += p[j]; y += p[j + 1]; z += p[j + 2]; ax += p[j] * t[k]; ay += p[j + 1] * t[k]; az += p[j + 2] * t[k]; }
      x /= m; y /= m; z /= m; const d = Math.hypot(ax, ay, az) || 1; ax /= d; ay /= d; az /= d;
      for (let k = 0; k < m; k++) { const j = k * 3; p[j] = x + ax * t[k]; p[j + 1] = y + ay * t[k]; p[j + 2] = z + az * t[k]; }
      V2.set(ax, ay, az); Q2.setFromUnitVectors(b.asse, V2); b.q.premultiply(Q2); b.asse.copy(V2);
      if (contatti) { const vx = x - (o[0] + o[m * 3 - 3]) / 2, vz = z - (o[2] + o[m * 3 - 1]) / 2, rot = (vz * ax - vx * az) / r * 0.8; if (Math.abs(rot) > 1e-5) { Q2.setFromAxisAngle(b.asse, clamp(rot, -0.05, 0.05)); b.q.premultiply(Q2); } }
      let mv = 0; for (let k = 0; k < m * 3; k++) mv = Math.max(mv, Math.abs(p[k] - o[k])); b.eta += PASSO;
      if (contatti && mv < 0.0022) { if (++b.fermo > 60) b.dorme = true; } else b.fermo = Math.max(0, b.fermo - 1);
      if (contatti && b.eta > 1.2) for (let k = 0; k < m * 3; k++) o[k] += (p[k] - o[k]) * (b.eta > 3 ? 0.3 : 0.04);
      if (b.eta > 5 && contatti) b.dorme = true;
    }
  }

  /* ───────── stato del gesto ───────── */
  let L = 0, v = 0, spinge = false, avviso = false, taglio = 0, sx = 0, sy = 0, vsx = 0, vsy = 0, sporco = 4, attivo = false, tempo = 0, coda = [];
  const fase = Array.from({ length: 40 }, () => Math.random() * 6);
  const polv = (() => {                                         // semola che si alza a ogni taglio
    const n = mobile ? 90 : 240, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3).fill(-99), a = new Float32Array(n); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('vita', new THREE.BufferAttribute(a, 1));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { s: { value: 1 } }, vertexShader: 'attribute float vita; varying float a; uniform float s; void main(){ a = vita; vec4 q = modelViewMatrix * vec4(position, 1.0); gl_PointSize = s * (1.4 + 1.6 * fract(position.x * 7.3)) * 22.0 / -q.z; gl_Position = projectionMatrix * q; }', fragmentShader: 'varying float a; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(1.0, 0.83, 0.42, smoothstep(0.5, 0.2, d) * clamp(a, 0.0, 1.0) * 0.9); }' });
    const o = new THREE.Points(g, m); o.frustumCulled = false; scene.add(o); return { n, p, a, o, m, v: new Float32Array(n * 3), i: 0 };
  })();
  const sbuffa = (x, y, z, q, f) => { for (let k = 0; k < q; k++) { const i = polv.i = (polv.i + 1) % polv.n, j = i * 3; polv.p[j] = x + (Math.random() - 0.5) * 1.2; polv.p[j + 1] = y + (Math.random() - 0.5) * 0.4; polv.p[j + 2] = z + (Math.random() - 0.5) * 0.6; polv.v[j] = (Math.random() - 0.5) * f; polv.v[j + 1] = Math.random() * f * 0.35 - 0.3; polv.v[j + 2] = (Math.random() - 0.2) * f * 0.6; polv.a[i] = 0.5 + Math.random() * 1.3; } };
  const misura = () => ({ nome, cm: L * FORMATI[nome].cm, L, pieno: L >= FORMATI[nome].Lmax - 0.02, corto: L < FORMATI[nome].min });

  function scegli(n, scritta, subito) {
    if (n === nome) return; if (nome && L > 0.05) taglia(true); prepara(n, scritta);
    const via = disco; nome = n; disco = dischi[n]; L = 0; v = 0; avviso = false; Object.values(fili).forEach((f) => (f.visible = false));
    if (!via || subito || ridotto) { if (via) via.visible = false; disco.visible = true; disco.position.set(0, 0, 0); disco.rotation.set(0, 0, 0); cambio = null; } else { Object.values(dischi).forEach((d) => (d.visible = d === via)); cambio = { via, t: 0 }; }
    sporco = 4; onStato(misura());
  }
  function spingi(on) { spinge = on; if (on && L >= FORMATI[nome].Lmax - 0.02) onStato(misura()); sporco = 4; }
  const lunghezza = (k) => { const f = FORMATI[nome]; return Math.max(0, L - (f.r < 0.2 ? (Math.sin(fase[k]) * 0.5 + 0.5) * Math.min(0.55, L * 0.12) : Math.sin(fase[k]) * 0.02)); };
  const piega = (l) => { const f = FORMATI[nome]; return 1 / (f.piega + 9 / (0.35 + l)); };
  function taglia(forza) {
    const f = FORMATI[nome]; if (cambio || cambioTelaio || (L < f.min && !forza) || L < 0.3) return false;
    const n = f.fori.length; let vol = 0;
    if (corpi.filter((b) => b.n === nome).length + n > f.tetto) return cambiaTelaio(), false;
    f.fori.forEach(([x, y], k) => {
      const l = lunghezza(k), kk = piega(l), fm = Math.min((l / 2) * kk, PHI), r = 1 / kk, resto = Math.max(l / 2 - PHI * r, 0);
      const cy = -r * (1 - Math.cos(fm)) - resto * Math.sin(fm), cz = r * Math.sin(fm) + resto * Math.cos(fm), w = Math.pow(l * 0.5 * 0.14, 1.7);
      const c = V.set(0, DY, 0).addScaledVector(XL, x + sx * w).addScaledVector(YL, y + cy + sy * w).addScaledVector(NORM, cz + 0.05).clone();
      const as = new THREE.Vector3().addScaledVector(YL, -Math.sin(fm)).addScaledVector(NORM, Math.cos(fm)).normalize(), lungo = f.r < 0.2;
      const lato = lungo ? (k % 2 ? 1 : -1) * (2 + Math.random() * 2) : (Math.random() - 0.5) * 1.6;
      nasce(nome, k, l, c, as, new THREE.Vector3(lato * 0.5, -1.5 - Math.random(), lungo ? 0.2 : (Math.random() - 0.3) * 1.2), fase[k], lungo ? 0.02 + Math.random() * 0.1 : Math.min(kk * 0.7, 0.09));
      const b = corpi[corpi.length - 1]; if (lungo) for (let j = 0; j < b.m; j++) b.o[j * 3] -= lato * 0.0035 * (b.t[j] / b.h); else { for (let j = 0; j < b.m; j++) b.o[j * 3] -= (Math.random() - 0.5) * 0.004 * (b.t[j] / b.h); }
      vol += l * f.r * f.r * 3.6; fase[k] = Math.random() * 6;
    });
    pieno += vol; const m = misura(); L = 0; v = 0; avviso = false; vsx += (Math.random() - 0.5) * 2; taglio = 1; coltello.visible = true;
    V.set(0, DY, 0).addScaledVector(NORM, 0.5); sbuffa(V.x, V.y - 0.6, V.z, mobile ? 26 : 70, 2.6); sporco = 4; onStato({ ...m, tagliato: true, pezzi: n }); return true;
  }
  function cambiaTelaio() { if (cambioTelaio || !corpi.length) return; cambioTelaio = 1; vTelaio = 0; onTelaio(true); sporco = 4; }

  function inquadra() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h;
    const stretto = w / h < 1.25, W2 = stretto ? 3.9 : 5.9; if (W2 !== W || !telaio.children.length) { W = W2; D = stretto ? 3.1 : 3.2; faiTelaio(); }
    // sul largo la scena sta a destra dei comandi, sullo stretto al centro
    const spazio = stretto ? 1 : 0.62, serveW = (stretto ? 9.2 : 14.2) / (w * spazio / h), alto = Math.max(stretto ? 14.8 : 13.9, serveW), dist = alto / 2 / Math.tan(14 * RAD);
    const mira = stretto ? 0.95 : 1.05; camera.position.set(0, mira + dist * 0.17, dist); camera.lookAt(0, mira, 1); if (stretto) camera.clearViewOffset(); else camera.setViewOffset(w, h, -w * 0.185, 0, w, h); camera.updateProjectionMatrix();
    polv.m.uniforms.s.value = renderer.getPixelRatio() * (h / 700) * 1.6; sporco = 4;
  }
  const oss = new ResizeObserver(inquadra); oss.observe(canvas);

  function scrivi() {
    const f = FORMATI[nome], a = fili[nome]; a.visible = L > 0.03 && !cambio;
    if (a.visible) { const { A, B } = a.userData; for (let k = 0; k < f.fori.length; k++) { const l = lunghezza(k); A.setXYZW(k, l, f.r < 0.2 ? fase[k] : 0, piega(l), PHI); B.setXYZW(k, sx + Math.sin(tempo * 1.7 + fase[k]) * 0.12 * (f.r < 0.2 ? 2 : 0.4), sy + Math.cos(tempo * 1.3 + fase[k]) * 0.08, 0, 1); } A.needsUpdate = B.needsUpdate = true; }
    const conta = {}; for (const n in mucchi) conta[n] = 0;
    for (const b of corpi) {
      const im = mucchi[b.n], k = conta[b.n]++; if (k >= FORMATI[b.n].tetto) continue; const e = b.m * 3 - 3; b.chiuso = Math.min(1, b.eta / 0.35);
      V.set((b.p[0] + b.p[e]) / 2 + spostaTelaio, (b.p[1] + b.p[e + 1]) / 2, (b.p[2] + b.p[e + 2]) / 2); im.setMatrixAt(k, M.compose(V, b.q, UNO)); im.userData.A.setXYZW(k, b.L, b.r < 0.2 ? b.fase : 0, b.curva, 0); im.userData.B.setXYZW(k, 0, 0, b.chiuso, b.tocco ? b.sch : 1);
    }
    for (const n in mucchi) { const im = mucchi[n]; im.count = Math.min(conta[n], FORMATI[n].tetto); im.visible = im.count > 0; im.instanceMatrix.needsUpdate = im.userData.A.needsUpdate = im.userData.B.needsUpdate = true; }
  }

  let resto = 0;
  function fotogramma(dt) {
    if (!attivo || !nome) return; const lungoDt = Math.min(dt, 0.25); dt = Math.min(dt, 0.05); tempo += dt; const f = FORMATI[nome];
    if (cambio) { cambio.t += lungoDt / 0.62; const c = cambio, t = c.t; if (t < 1) { const e = t * t; c.via.position.y = e * 9; c.via.rotation.z = e * 2.4; } else { c.via.visible = false; disco.visible = true; const e = 1 - Math.pow(1 - Math.min(1, t - 1), 3); disco.position.y = (1 - e) * 9; disco.rotation.z = (1 - e) * -2.4; if (t >= 2) { c.via.position.y = 0; c.via.rotation.z = 0; disco.position.y = disco.rotation.z = 0; cambio = null; vsy += 3; } } sporco = 2; }
    const pu = spinge && !cambio && !cambioTelaio && L < f.Lmax; v += ((pu ? f.passo : 0) - v) * Math.min(1, lungoDt * (pu ? 5 : 16));
    if (v > 0.004) { L = Math.min(f.Lmax, L + v * lungoDt); sporco = 3; const m = misura(); if (m.pieno && !avviso) avviso = true; onStato({ ...m, esce: true }); if (Math.random() < 0.3) sbuffa((Math.random() - 0.5) * 4, DY - 0.5, 1, 1, 0.6); }
    if (L > 0.05) { vsx += (-sx * 34 - vsx * 1.6) * dt; vsy += (-sy * 34 - vsy * 1.8) * dt; sx += vsx * dt; sy += vsy * dt; sporco = Math.max(sporco, 1); }
    if (taglio) { taglio -= lungoDt / 0.34; coltello.rotation.z = Math.PI * 0.75 - (1 - Math.max(0, taglio)) * Math.PI * 1.5; if (taglio <= 0) { taglio = 0; coltello.visible = false; } sporco = 2; }
    if (corpi.some((b) => !b.dorme)) { resto = Math.min(resto + dt, 0.05); let g = 0; while (resto > PASSO && g++ < 12) { passo(); resto -= PASSO; } sporco = 2; }
    else if (pieno > W * D * 3.4 && !cambioTelaio && corpi.length) cambiaTelaio();
    if (cambioTelaio) {
      vTelaio += lungoDt * 26; spostaTelaio += (cambioTelaio === 1 ? vTelaio : 0) * lungoDt;
      if (cambioTelaio === 1 && spostaTelaio > 26) { corpi = []; pieno = 0; spostaTelaio = -26; cambioTelaio = 2; }
      if (cambioTelaio === 2) { spostaTelaio += (0 - spostaTelaio) * Math.min(1, lungoDt * 5); if (spostaTelaio > -0.02) { spostaTelaio = 0; cambioTelaio = 0; onTelaio(false); } }
      telaio.position.x = spostaTelaio; sporco = 2;
    }
    let vive = false; for (let i = 0; i < polv.n; i++) if (polv.a[i] > 0) { vive = true; const j = i * 3; polv.a[i] -= dt; polv.v[j] *= 0.98; polv.v[j + 1] -= 0.5 * dt; polv.v[j + 2] *= 0.98; for (let a = 0; a < 3; a++) polv.p[j + a] += polv.v[j + a] * dt; }
    if (vive) { polv.o.geometry.attributes.position.needsUpdate = polv.o.geometry.attributes.vita.needsUpdate = true; sporco = Math.max(sporco, 1); }
    if (sporco > 0) { sporco--; scrivi(); renderer.render(scene, camera); }
  }
  return {
    scegli, spingi, taglia, cambiaTelaio, fotogramma, inquadra, prepara,
    attiva: (a) => { attivo = a; if (a) { inquadra(); } else spinge = false; }, tocca: (dx) => { vsx += clamp(dx * 0.05, -3, 3); },
    get stato() { return { ...misura(), corpi: corpi.length, svegli: corpi.filter((b) => !b.dorme).length, cambio: !!cambio, telaio: cambioTelaio }; },
    prova: (n, scritta, l, volte = 1) => { scegli(n, scritta, true); for (let i = 0; i < volte; i++) { L = l; taglia(true); for (let k = 0; k < 500; k++) passo(); } sporco = 4; }, lungo: (l) => { L = l; sporco = 4; },
  };
}
