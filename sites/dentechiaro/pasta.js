// La striscia di dentifricio: un tubo di geometria vera (Three.js) lungo un percorso, che si allunga con lo scroll.
import * as THREE from './_shared/vendor/three.module.min.js';
import { RoomEnvironment } from './_shared/vendor/three-addons/environments/RoomEnvironment.js';

export class Pasta {
  constructor(cv, dpr) {
    this.cv = cv; const r = this.r = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'high-performance' }); r.setPixelRatio(Math.min(devicePixelRatio, dpr)); r.setClearColor(0, 0); r.toneMapping = THREE.NoToneMapping;
    this.sc = new THREE.Scene(); const pm = new THREE.PMREMGenerator(r); this.sc.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; this.sc.environmentIntensity = 0.5; pm.dispose();
    this.cam = new THREE.OrthographicCamera(0, 1, 0, -1, -2000, 2000); const l = new THREE.DirectionalLight(0xffffff, 1.9); l.position.set(-0.6, 0.8, 0.75); this.sc.add(l, new THREE.HemisphereLight(0xffffff, 0x9fd8bd, 0.55));
    const c = document.createElement('canvas'); c.width = 512; c.height = 4; const x = c.getContext('2d'); x.fillStyle = '#fffaf2'; x.fillRect(0, 0, 512, 4);
    [[40, 52, '#ff5f9e'], [212, 52, '#12a06a'], [384, 52, '#ff5f9e']].forEach(([a, w, k]) => { x.fillStyle = k; x.fillRect(a, 0, w, 4); });
    const t = this.tx = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    this.mat = new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.16 });
    this.om = new THREE.MeshBasicMaterial({ color: 0x043021, transparent: true, opacity: 0.17, depthWrite: false });
  }
  misura(W, H, punti, R) {
    this.W = W; this.H = H; this.r.setSize(W, H, false); this.cam.right = W; this.cam.bottom = -H; this.cam.updateProjectionMatrix(); this.R = R;
    const P = punti.map(([x, y]) => new THREE.Vector3(x, -y, R)); const u = punti.at(-1); // in fondo un ricciolo che sale
    for (let i = 1; i <= 26; i++) { const q = i / 26, a = q * Math.PI * 4.2, rr = R * 1.55 * (1 - q); P.push(new THREE.Vector3(u[0] + Math.sin(a) * rr, -u[1] - R * 1.1 + Math.cos(a) * rr * 0.8 + q * R * 1.6, R + q * R * 4.2)); }
    this.curva = new THREE.CatmullRomCurve3(P, false, 'centripetal'); this.curva.arcLengthDivisions = 900; this.lung = this.curva.getLength();
    this.N = Math.min(2200, Math.round(this.lung / (R * 0.17))); this.M = 22; const { N, M } = this, pts = this.curva.getSpacedPoints(N), pos = new Float32Array((N + 1) * (M + 1) * 3), nor = new Float32Array(pos.length), uv = new Float32Array((N + 1) * (M + 1) * 2), idx = [];
    const t = new THREE.Vector3(), n = new THREE.Vector3(), b = new THREE.Vector3(), z = new THREE.Vector3(0, 0, 1); let k = 0, j = 0;
    for (let i = 0; i <= N; i++) { t.copy(pts[Math.min(N, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize(); b.crossVectors(z, t).normalize(); n.crossVectors(t, b).normalize(); const s = i / N * this.lung / R; const g = R * (1 + 0.045 * Math.sin(s * 1.7) + 0.035 * Math.sin(s * 0.63 + 1) + 0.02 * Math.sin(s * 4.1)) * (i > N - 26 ? Math.sqrt(Math.max(0, (N - i) / 26)) * 0.96 + 0.04 : i < 6 ? Math.sqrt(1 - (1 - i / 6) ** 2) + 0.001 : 1);
      for (let m = 0; m <= M; m++) { const a = m / M * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), st = 1 + 0.03 * Math.sin(a * 5 + s * 0.3); const nx = b.x * ca + n.x * sa, ny = b.y * ca + n.y * sa, nz = b.z * ca + n.z * sa; pos[k] = pts[i].x + nx * g * st; pos[k + 1] = pts[i].y + ny * g * st; pos[k + 2] = pts[i].z + nz * g * st; nor[k] = nx; nor[k + 1] = ny; nor[k + 2] = nz; k += 3; uv[j++] = m / M + s * 0.018; uv[j++] = 0.5; } }
    for (let i = 0; i < N; i++) for (let m = 0; m < M; m++) { const a = i * (M + 1) + m, c = a + M + 1; idx.push(a, a + 1, c, c, a + 1, c + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    if (this.g) { this.g.dispose(); this.sc.remove(this.tubo, this.ombra, this.punta); } this.g = g; this.mat.side = this.om.side = THREE.DoubleSide; this.tubo = new THREE.Mesh(g, this.mat);
    this.ombra = new THREE.Mesh(g, this.om); this.ombra.scale.z = 0.0001; this.ombra.position.set(R * 0.34, -R * 0.42, -50); this.om.depthFunc = THREE.LessDepth; this.om.depthWrite = true;
    this.punta = new THREE.Mesh(new THREE.SphereGeometry(R * 0.99, 24, 16), new THREE.MeshPhysicalMaterial({ color: 0xfffaf2, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.16 })); [this.tubo, this.ombra].forEach((m) => { m.frustumCulled = false; }); this.sc.add(this.ombra, this.tubo, this.punta);
    /* tabella altezza → tratto, per far seguire la punta allo scroll */
    this.tab = pts.map((p) => -p.y); for (let i = 1; i < this.tab.length; i++) this.tab[i] = Math.max(this.tab[i], this.tab[i - 1]); this.pts = pts;
  }
  /* y = altezza (px nella sezione) a cui deve arrivare la punta */
  indice(y) { let a = 0, b = this.N; while (b - a > 1) { const m = (a + b) >> 1; if (this.tab[m] < y) a = m; else b = m; } return a + Math.min(1, Math.max(0, (y - this.tab[a]) / Math.max(0.01, this.tab[b] - this.tab[a]))); }
  disegna(i, scrollY) { const k = Math.max(0, Math.min(this.N, Math.floor(i))); this.g.setDrawRange(0, k * this.M * 6); const p = this.pts[k]; this.punta.position.copy(p); const fin = k > this.N - 24; this.punta.scale.setScalar(fin ? 0.3 : 1); if (fin) this.punta.position.copy(this.pts[this.N - 2]); this.punta.visible = k > 0; this.cam.position.set(0, -scrollY, 0); this.r.render(this.sc, this.cam); return p; }
}
