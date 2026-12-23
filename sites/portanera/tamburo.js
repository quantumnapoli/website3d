// Il tamburo della tostatrice visto dall'oblò: chicchi veri nella fisica (tre piani di profondità), lamiera, fiamma e fumo.
import * as THREE from 'three';
import { geometriaChicco, materialeChicco, creaManciata, ambiente } from './chicchi.js';
import { PRIMO, SECONDO, CENERE } from './tostatura.js';

const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sfuma = (v, a, b) => { const t = lim((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const BORDO = 1, MEZZO = 1.3; // raggio del tamburo e mezzo lato inquadrato

export function creaTamburo(canvas, { mobile = false, suCrack = () => {}, calmo = false } = {}) {
  const rend = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const dpr = Math.min(devicePixelRatio || 1, mobile ? 1.25 : 1.5); rend.setPixelRatio(dpr); rend.setClearColor(0, 0);
  rend.toneMapping = THREE.ACESFilmicToneMapping; rend.toneMappingExposure = 1.25; rend.shadowMap.enabled = true; rend.shadowMap.type = THREE.PCFSoftShadowMap;
  const scena = new THREE.Scene(), DIST = 6.2, cam = new THREE.PerspectiveCamera(2 * Math.atan(MEZZO / DIST) * 180 / Math.PI, 1, 0.5, 20); cam.position.set(0, 0, DIST);
  const env = ambiente(rend); scena.environment = env; scena.environmentIntensity = 0.75;

  // --- lamiera del tamburo ---
  const FONDO = -0.55, tamburo = new THREE.Group(); scena.add(tamburo);
  const uCaldo = { value: 0 }, uT = { value: 0 }, uFumo = { value: 0 }, uCenere = { value: 0 };
  const lamiera = (tipo) => { const m = new THREE.MeshStandardMaterial({ color: tipo ? '#2c2622' : '#35302b', metalness: 0.75, roughness: 0.52, side: THREE.BackSide });
    if (!tipo) m.side = THREE.FrontSide;
    m.onBeforeCompile = (s) => { s.uniforms.uCaldo = uCaldo;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ; uniform float uCaldo; float hh(float x){return fract(sin(x*127.1)*43758.5);} float vv(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(hh(i),hh(i+1.),f);}')
        .replace('#include <roughnessmap_fragment>', `float rr=${tipo ? 'vQ.y*60.' : 'length(vQ.xy)*90.'}; float spazz=vv(rr)*.6+vv(rr*2.7)*.4; float roughnessFactor=.36+spazz*.34; diffuseColor.rgb*=.62+spazz*.5;`)
        .replace('#include <emissivemap_fragment>', tipo ? 'totalEmissiveRadiance+=vec3(1.,.27,.05)*uCaldo*.05;' : `
          { vec2 g=vQ.xy*15.; g.x+=mod(floor(g.y),2.)*.5; vec2 f=fract(g)-.5; vec2 cc=(floor(g)+.5); cc.x-=mod(floor(g.y),2.)*.5; float R=length(cc/15.);
            float px=fwidth(g.y); float buco=(1.-smoothstep(.17-px,.17+px,length(f)))*step(R,.93)*step(.18,R);
            diffuseColor.rgb*=1.-buco*.93; totalEmissiveRadiance+=vec3(1.,.30,.06)*uCaldo*(buco*.62+.035); }`); };
    return m; };
  const fondo = new THREE.Mesh(new THREE.CircleGeometry(1.04, 96), lamiera(0)); fondo.position.z = FONDO; fondo.receiveShadow = true; tamburo.add(fondo);
  const parete = new THREE.Mesh(new THREE.CylinderGeometry(1.03, 1.03, 0.98, 96, 1, true), lamiera(1)); parete.rotation.x = Math.PI / 2; parete.position.z = -0.06; parete.receiveShadow = true; tamburo.add(parete);
  const metallo = new THREE.MeshStandardMaterial({ color: '#3a332d', metalness: 0.8, roughness: 0.42 });
  for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.022, 0.9), metallo), a = i * Math.PI / 2 + 0.4; p.position.set(Math.cos(a) * 0.965, Math.sin(a) * 0.965, -0.08); p.rotation.z = a; p.castShadow = p.receiveShadow = true; tamburo.add(p); }
  const perno = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.1, 40), metallo); perno.rotation.x = Math.PI / 2; perno.position.z = FONDO + 0.05; tamburo.add(perno);
  // cornice dell'oblò: ghisa smaltata, tornita
  const prof = [[1.0, 0.30], [1.0, 0.41], [1.012, 0.43], [1.04, 0.437], [1.115, 0.437], [1.135, 0.427], [1.143, 0.40], [1.143, 0.2]].map((q) => new THREE.Vector2(...q));
  const cornice = new THREE.Mesh(new THREE.LatheGeometry(prof, 128), new THREE.MeshStandardMaterial({ color: '#0e0d0c', metalness: 0.25, roughness: 0.38, side: THREE.DoubleSide })); cornice.rotation.x = Math.PI / 2; cornice.scale.set(0.93, 1, 0.93); scena.add(cornice);
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6, v = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.019, 0.02, 20), new THREE.MeshStandardMaterial({ color: '#8b847a', metalness: 0.9, roughness: 0.35 })); v.rotation.x = Math.PI / 2; v.position.set(Math.cos(a) * 1.003, Math.sin(a) * 1.003, 0.44); scena.add(v); }

  // --- luci ---
  const sole = new THREE.DirectionalLight('#ffe6c8', 3.0); sole.position.set(-2.2, 3.2, 4.2); sole.castShadow = true; sole.shadow.mapSize.set(mobile ? 768 : 1280, mobile ? 768 : 1280);
  Object.assign(sole.shadow.camera, { left: -1.15, right: 1.15, top: 1.15, bottom: -1.15, near: 1, far: 10 }); sole.shadow.radius = 3; sole.shadow.bias = -0.0015; sole.shadow.normalBias = 0.006; scena.add(sole);
  const brace = new THREE.PointLight('#ff6a1e', 0, 3.2, 1.6); brace.position.set(0.1, -0.75, -0.42); scena.add(brace);

  // --- chicchi ---
  const PIANI = [-0.33, -0.1, 0.13], PER = mobile ? 36 : 46, N = PER * 3, LUNGO = mobile ? 0.142 : 0.128, RAG = LUNGO * 0.8;
  const geo = geometriaChicco(mobile ? 36 : 48, mobile ? 20 : 26), { mesh, dato } = creaManciata(N, geo, materialeChicco({ env, envIntensity: 0.85 }));
  mesh.castShadow = mesh.receiveShadow = true; scena.add(mesh);
  const C = Array.from({ length: N }, (_, i) => ({ x: 0, y: 0, vx: 0, vy: 0, z: PIANI[Math.floor(i / PER)] + (Math.random() - 0.5) * 0.07, wz: 0, w: new THREE.Vector3(), q: new THREE.Quaternion().random(), s: 0, su: 1, attesa: 0,
    seme: Math.random(), scop: PRIMO + 0.004 + 0.12 * Math.pow(Math.random(), 0.8), scop2: SECONDO + 0.01 + 0.1 * Math.random(), n: 0 }));
  let p = 0, vista = 0, omega = 0.5, fiamma = 0, premuto = false, fumo = 0, primoGiro = true;

  function versa() {
    C.forEach((c, i) => { const k = i % PER; c.x = (Math.random() - 0.5) * 0.5 - 0.1; c.y = 0.62 + Math.random() * 0.25; c.vx = (Math.random() - 0.5) * 0.4; c.vy = -1.2 - Math.random(); c.s = 0; c.attesa = k * 0.026 + Math.random() * 0.05; c.w.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(14); });
    primoGiro = false;
  }
  const passoFisica = (dt) => {
    const g = 4.6, att = 1 - Math.exp(-dt * 26);
    for (const c of C) { if (c.attesa > 0) { c.attesa -= dt; continue; } c.s = Math.min(1, c.s + dt * 9); c.vy -= g * dt; c.vx *= 1 - 0.25 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.n = 0; }
    for (let q = 0; q < 3; q++) { const a = q * PER, b = a + PER;
      for (let i = a; i < b; i++) { const A = C[i]; if (A.attesa > 0) continue;
        for (let j = i + 1; j < b; j++) { const B = C[j]; if (B.attesa > 0) continue; const dx = B.x - A.x, dy = B.y - A.y, d2 = dx * dx + dy * dy, m = RAG * (A.gr + B.gr); if (d2 >= m * m || d2 < 1e-9) continue;
          const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, o = (m - d) * 0.42; A.x -= nx * o; A.y -= ny * o; B.x += nx * o; B.y += ny * o; A.n++; B.n++;
          const vn = (B.vx - A.vx) * nx + (B.vy - A.vy) * ny; if (vn < 0) { const f = vn * 0.56; A.vx += nx * f; A.vy += ny * f; B.vx -= nx * f; B.vy -= ny * f; }
          const tx = -ny, ty = nx, vt = ((B.vx - A.vx) * tx + (B.vy - A.vy) * ty) * 0.09; A.vx += tx * vt; A.vy += ty * vt; B.vx -= tx * vt; B.vy -= ty * vt; } }
      for (let i = a; i < b; i++) { const c = C[i]; if (c.attesa > 0) continue; const r = Math.hypot(c.x, c.y), M = BORDO - RAG * c.gr * 0.95; if (r <= M) continue;
        const nx = c.x / r, ny = c.y / r; c.x = nx * M; c.y = ny * M; c.n++; const vn = c.vx * nx + c.vy * ny; if (vn > 0) { c.vx -= nx * vn * 1.15; c.vy -= ny * vn * 1.15; }
        const tx = -ny, ty = nx, vt = c.vx * tx + c.vy * ty, dv = (omega * M - vt) * att; c.vx += tx * dv; c.vy += ty * dv; } }
  };
  const M4 = new THREE.Matrix4(), S = new THREE.Vector3(), P = new THREE.Vector3(), dq = new THREE.Quaternion(), asse = new THREE.Vector3();

  // --- fumo ---
  const fumoM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { uT, uFumo, uCenere }, vertexShader: 'varying vec2 v; void main(){v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 v; uniform float uT,uFumo,uCenere; float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){return n(p)*.55+n(p*2.1+4.)*.29+n(p*4.3+9.)*.16;}
      void main(){ vec2 p=v; float t=uT; vec2 w=vec2(fb(p*1.6+vec2(0.,-t*.42)),fb(p*1.6+vec2(5.2,-t*.36)))-.5; vec2 q=vec2(p.x*2.1,p.y*1.05-t*.55)+w*1.9;
        float d=smoothstep(.44,.86,fb(q)+(uFumo-.6)*.10); float r=length(p); float dentro=1.-smoothstep(.88,.99,r); 
        float fuori=(1.-dentro)*smoothstep(-.1,.75,p.y)*(1.-smoothstep(1.0,1.27,p.y))*(1.-smoothstep(.2,.85,abs(p.x)))*smoothstep(.55,1.,uFumo);
        float a=d*uFumo*(dentro*(.22+.42*smoothstep(-.7,.9,p.y))+fuori*.42); vec3 c=mix(vec3(.80,.74,.67),vec3(.34,.32,.31),uCenere); c=mix(c,c*.72,1.-dentro);
        gl_FragColor=vec4(c,a*.9); }` });
  const fumoP = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), fumoM); fumoP.position.z = 0; fumoP.renderOrder = 5; scena.add(fumoP);
  // riflesso del vetro
  const vetro = new THREE.Mesh(new THREE.CircleGeometry(0.985, 80), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, vertexShader: 'varying vec2 v; void main(){v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 v; void main(){ float r=length(v); float a=smoothstep(.80,.985,r)*.35; float l=smoothstep(.90,.93,r)*(1.-smoothstep(.945,.96,r))*smoothstep(.25,.95,dot(normalize(v),normalize(vec2(-.62,.78)))); gl_FragColor=vec4(vec3(l*1.0),max(a*(1.-l),l*.28)); }' })); vetro.renderOrder = 6; vetro.scale.setScalar(0.93); vetro.position.z = 0.42; scena.add(vetro);

  function misura() { const w = canvas.clientWidth || 500; rend.setSize(w, w, false); }
  misura();

  let acc = 0;
  function passo(dt, t) {
    dt = Math.min(dt, 0.05); uT.value = t;
    vista += (p - vista) * (1 - Math.exp(-dt * 7));
    const meta = premuto ? 1.75 : 0.4; omega += (meta - omega) * (1 - Math.exp(-dt * 2.2)); if (calmo) omega = premuto ? 0.6 : 0;
    fiamma += ((premuto ? 1 : 0) - fiamma) * (1 - Math.exp(-dt * (premuto ? 2 : 0.9)));
    uCaldo.value = 0.16 + fiamma * (0.75 + 0.25 * p) * (0.93 + 0.07 * Math.sin(t * 17) * Math.sin(t * 7.3)); brace.intensity = 0.25 + fiamma * 2.4 * (0.9 + 0.1 * Math.sin(t * 13));
    fumo += ((premuto ? sfuma(vista, 0.42, 0.92) * 0.95 : sfuma(vista, 0.55, 1) * 0.42) + sfuma(vista, CENERE - 0.02, 1) * 0.4 - fumo) * (1 - Math.exp(-dt * 1.3)); uFumo.value = lim(fumo, 0, 1.25); uCenere.value = sfuma(vista, CENERE - 0.03, 1) * 0.85;
    tamburo.rotation.z += omega * dt;
    let cr = 0; for (const c of C) {
      c.gr = 0.86 + 0.14 * sfuma(vista, c.scop - 0.02, c.scop + 0.02) + 0.03 * (c.seme - 0.5);
      if (premuto && c.att !== undefined && c.att < c.scop && vista >= c.scop) { c.vy += 1.5 + Math.random() * 1.5; c.vx += (Math.random() - 0.5) * 1.8; c.w.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(30); cr++; }
      if (premuto && c.att < c.scop2 && vista >= c.scop2) { c.vy += 0.6 + Math.random() * 0.7; c.vx += (Math.random() - 0.5) * 0.8; if (Math.random() < 0.6) cr += 0.6; }
      c.att = vista;
    }
    if (cr) suCrack(Math.min(3, cr), vista >= SECONDO);
    acc += dt; const h = 1 / 120; let k = 0; while (acc > h && k++ < 6) { passoFisica(h); acc -= h; } if (k >= 6) acc = 0;
    for (let i = 0; i < N; i++) { const c = C[i], v = Math.hypot(c.vx, c.vy);
      c.wz += ((c.n ? omega * 0.9 : c.wz) - c.wz) * 0.1; const freno = Math.exp(-dt * (c.n ? 5 : 0.4)); c.w.multiplyScalar(freno); if (c.n && v > 0.5) { c.w.x += c.vy * 0.5 * dt * 30; c.w.y += -c.vx * 0.5 * dt * 30; }
      asse.set(c.w.x, c.w.y, c.w.z + c.wz); const a = asse.length() * dt; if (a > 1e-5) { dq.setFromAxisAngle(asse.normalize(), a); c.q.premultiply(dq); }
      P.set(c.x, c.y, c.z); S.setScalar(LUNGO * c.gr * Math.max(0.0001, c.s)); M4.compose(P, c.q, S); mesh.setMatrixAt(i, M4);
      // ombra propria: più in fondo e più in mezzo al mucchio, più scuro
      const om = lim((0.13 - c.z) * 0.55 + (c.n > 4 ? 0.18 : 0) + lim(-c.y - 0.55) * 0.35); dato.setXYZ(i, lim(vista + (c.seme - 0.5) * 0.06 * sfuma(vista, 0.05, 0.4)), c.seme, om); }
    mesh.instanceMatrix.needsUpdate = true; dato.needsUpdate = true;
  }
  return { misura, passo, disegna: () => rend.render(scena, cam), versa, imposta: (v) => { p = v; }, subito: (v) => { p = vista = v; C.forEach((c) => { c.att = v; }); }, premi: (v) => { premuto = v; }, get versato() { return !primoGiro; }, get p() { return p; } };
}
