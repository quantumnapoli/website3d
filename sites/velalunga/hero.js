// Elementi che fluttuano davanti al video: gabbiani, gocce che rifrangono la ripresa, gran pavese che scrive il nome.
import * as THREE from 'three';
import { disegna } from './bandiere.js';

export function avviaHero({ canvas, video, poster, stretto, fermo }) {
  const rend = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  rend.setPixelRatio(Math.min(devicePixelRatio || 1, stretto ? 1.25 : 1.5)); rend.setClearColor(0, 0); rend.outputColorSpace = THREE.LinearSRGBColorSpace;
  const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(0, 1, 0, 1, -900, 900); let W = 1, H = 1;
  const P = { x: 0, y: 0, sx: 0, sy: 0 }; addEventListener('pointermove', (e) => { P.x = e.clientX / innerWidth - 0.5; P.y = e.clientY / innerHeight - 0.5; }, { passive: true });

  // ---- gran pavese
  const NOME = [...'VELALUNGA'], band = [], tc = {};
  const mat = (l) => { if (!tc[l]) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); disegna(x, l, 128); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; tc[l] = t; }
    return new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { m: { value: tc[l] }, t: { value: 0 }, f: { value: Math.random() * 6 }, s: { value: 1 } },
      vertexShader: `uniform float t,f,s; varying vec2 vU; varying float vL; void main(){ vU = uv; vec3 p = position; float u = p.y; float k = u*2.6 - t*3.1 + f + p.x*1.6; float a = u*u; p.x += sin(k)*.10*a + .05*a; float z = sin(k+.9)*.34*a; p.y *= 1. - .10*a*(.5+.5*sin(k)); vL = cos(k+.9)*a; p.x += z*.16; gl_Position = projectionMatrix*modelViewMatrix*vec4(p*vec3(s,s,1.),1.); }`,
      fragmentShader: `uniform sampler2D m; varying vec2 vU; varying float vL; void main(){ vec4 c = texture2D(m, vec2(vU.x, vU.y)); if(c.a<.4) discard; vec3 k = c.rgb*(.90 + .26*vL) + vec3(.05,.07,.09)*(1.-vL); gl_FragColor = vec4(min(k, vec3(1.)), 1.); }` }); };
  // piano 1x1 con origine in alto, y verso il basso
  const gb = new THREE.PlaneGeometry(1, 1, 8, 12); { const p = gb.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, 0.5 - p.getY(i)); }
  const fune = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(41 * 3), 3)), new THREE.LineBasicMaterial({ color: '#f4f6f4' }));
  fune.frustumCulled = false; sc.add(fune);
  NOME.forEach((l) => { const m = new THREE.Mesh(gb, mat(l)); m.frustumCulled = false; sc.add(m); band.push(m); });

  // ---- gocce: lente capovolta sul fotogramma
  const tv = new THREE.VideoTexture(video); tv.colorSpace = THREE.NoColorSpace; tv.generateMipmaps = false;
  const tp = new THREE.TextureLoader().load(poster, (t) => { t.colorSpace = THREE.NoColorSpace; });
  const uv = { src: { value: tp }, ris: { value: new THREE.Vector2() }, fr: { value: new THREE.Vector2(16, 9) }, t: { value: 0 } };
  const mg = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: uv,
    vertexShader: `attribute vec4 g; attribute float fase; varying vec2 vP; varying vec2 vC; varying float vF, vR; uniform vec2 ris; void main(){ vP = position.xy*2.; vC = g.xy; vR = g.z; vF = fase; gl_Position = projectionMatrix*viewMatrix*vec4(g.xy + position.xy*2.*g.z*vec2(1., g.w), 300., 1.); }`,
    fragmentShader: `uniform sampler2D src; uniform vec2 ris, fr; uniform float t; varying vec2 vP, vC; varying float vF, vR;
      void main(){ float a = atan(vP.y, vP.x); float R = .90 + .045*sin(a*2.+vF+t*1.3) + .03*sin(a*3.-vF*2.-t*1.7); float r = length(vP)/R; if(r>1.) discard; vec2 d = vP/R; float z = sqrt(1.-r*r);
        vec2 px = vC - d*(.30+.75*r*r)*vec2(ris.y*.22) ; float k = max(ris.x/fr.x, ris.y/fr.y); vec2 u = (px - ris*.5)/(fr*k) + .5; u = clamp(u, .002, .998);
        vec3 c = texture2D(src, vec2(u.x, 1.-u.y)).rgb; c *= mix(1.12, .50, pow(r, 5.)); c += .30*pow(r, 8.)*max(0., d.y);
        float s = smoothstep(.20,.05,length(d-vec2(-.36,-.46))) + .55*smoothstep(.55,.95,r)*smoothstep(.5,1.,dot(normalize(d+1e-4), normalize(vec2(.5,.8))))*(1.-smoothstep(.95,1.,r));
        c += s*.9; float al = smoothstep(1., 1.-2.2/max(vR,3.), r); gl_FragColor = vec4(c, al*.97); }` });
  const NG = stretto ? 12 : 22, gg = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)); const ag = new THREE.InstancedBufferAttribute(new Float32Array(NG * 4), 4), af = new THREE.InstancedBufferAttribute(new Float32Array(NG), 1);
  gg.setAttribute('g', ag); gg.setAttribute('fase', af); gg.instanceCount = NG;
  const gocce = Array.from({ length: NG }, (_, i) => { const g = (n) => { const s = Math.sin((i + 1) * n) * 43758.5; return s - Math.floor(s); }; const pr = i < 3 ? 2 : i < 9 ? 1 : 0; af.setX(i, g(3.1) * 6); let x = g(12.9), y = g(78.2); if (!stretto) { if (pr === 2) { x = [0.92, 0.47, 0.30][i]; y = [0.80, 0.92, 0.72][i]; } else if (x < 0.42 && y < 0.72) x += 0.5; } else y *= 0.6; return { x, y, r: pr === 2 ? 30 + g(5) * 22 : pr === 1 ? 12 + g(5) * 9 : 3.5 + g(5) * 5, pr, v: 0.6 + g(9.7) * 0.8, f: g(3.1) * 6 }; });
  const mgo = new THREE.Mesh(gg, mg); mgo.frustumCulled = false; sc.add(mgo);

  // ---- gabbiani: ali a due snodi, viste da sotto
  function gabbiano() {
    const n = 16, m = 5, pos = [], at = [], idx = [];
    for (const l of [-1, 1]) { const b = pos.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const s = i / n, c = j / m; pos.push(l * s, 0, 0); at.push(s, c, l); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = b + i * (m + 1) + j; idx.push(a, a + 1, a + m + 1, a + 1, a + m + 2, a + m + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('at', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(idx);
    const u = { b: { value: 0 }, op: { value: 1 } };
    const ali = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, uniforms: u,
      vertexShader: `attribute vec3 at; uniform float b; varying vec3 vA; varying float vS; void main(){ float s = at.x, l = at.z; float a1 = .30 + b*.55, a2 = -.22 + b*.35 - .25*(1.-abs(b)); float i = min(s,.42), o = max(s-.42,0.); float x = i*cos(a1) + o*cos(a1+a2), h = i*sin(a1) + o*sin(a1+a2);
        float ch = mix(.27,.235,smoothstep(0.,.42,s))*(1.-pow(max(s-.35,0.)/.65,1.7)*.90); float fr = -.10*sin(min(s/.42,1.)*1.57) + .40*pow(o/.58,1.35)*.62; vec3 p = vec3(l*x, h + .035*sin(at.y*3.14), fr + (at.y-.34)*ch); vA = at; vS = a1 + step(.42,s)*a2; gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
      fragmentShader: `varying vec3 vA; varying float vS; uniform float op; void main(){ float s = vA.x, c = vA.y; vec3 sotto = mix(vec3(.97,.98,.98), vec3(.74,.80,.85), smoothstep(.25,1.,c)*.8); vec3 k = sotto*(.86 + .16*cos(vS*1.6 + vA.z*.5)); k = mix(k, vec3(.60,.67,.73), smoothstep(.80,.98,c)*.6); k = mix(k, vec3(.13,.15,.17), smoothstep(.80,.88,s + c*.05)); gl_FragColor = vec4(k, op); }` }));
    const G = new THREE.Group(); G.add(ali);
    const cm = (col, op) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(col).convertLinearToSRGB() } }, vertexShader: `varying vec3 vN; void main(){ vN = normalize(normalMatrix*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: `uniform vec3 c; varying vec3 vN; void main(){ gl_FragColor = vec4(c*(.80 + .22*max(0., -vN.y) + .05*vN.z), 1.); }` });
    const corpo = new THREE.LatheGeometry([[0, -0.36], [0.03, -0.35], [0.055, -0.3], [0.062, -0.24], [0.085, -0.12], [0.092, 0], [0.075, 0.14], [0.045, 0.27], [0.03, 0.33], [0, 0.34]].map((p) => new THREE.Vector2(...p)), 20); corpo.rotateX(Math.PI / 2); G.add(new THREE.Mesh(corpo, cm('#f3f6f7')));
    const becco = new THREE.ConeGeometry(0.02, 0.085, 10); becco.rotateX(-Math.PI / 2); becco.translate(0, -0.005, -0.4); G.add(new THREE.Mesh(becco, cm('#f0a020')));
    const coda = new THREE.CircleGeometry(0.17, 12, Math.PI * 0.32, Math.PI * 0.36); coda.rotateX(Math.PI / 2); coda.translate(0, 0, 0.24); const cd = new THREE.Mesh(coda, cm('#e9eef0')); cd.material.side = THREE.DoubleSide; G.add(cd);
    G.userData.u = u; sc.add(G); return G;
  }
  const VOLO = stretto ? [{ x: 0.18, y: 0.40, s: 38, g: 0.5, i: -0.45, v: 0.8, p: 0.6 }, { x: 0.86, y: 0.52, s: 22, g: -0.4, i: 0.2, v: 1, p: 0.3 }]
    : [{ x: 0.415, y: 0.20, s: 74, g: 0.62, i: -0.32, v: 0.75, p: 1 }, { x: 0.055, y: 0.80, s: 0, g: 0.5, i: 0.1, v: 1, p: 0.4 }, { x: 0.36, y: 0.475, s: 24, g: -0.5, i: 0.25, v: 1.1, p: 0.35 }, { x: 0.90, y: 0.465, s: 34, g: 0.9, i: -0.2, v: 0.95, p: 0.5 }];
  const ucc = VOLO.filter((v) => v.s).map((v) => { const g = gabbiano(); g.userData.v = v; return g; });

  function misura() { W = canvas.clientWidth; H = canvas.clientHeight; if (!W) return; rend.setSize(W, H, false); cam.right = W; cam.top = 0; cam.bottom = H; cam.updateProjectionMatrix(); uv.ris.value.set(W, H); }
  misura(); addEventListener('resize', misura);
  let prog = 0, vis = true, t = 0;
  const giro = (_, ms) => {
    if (!vis || document.hidden) return; t += Math.min(ms, 60) / 1000 * (fermo ? 0 : 1); P.sx += (P.x - P.sx) * 0.05; P.sy += (P.y - P.sy) * 0.05;
    if (video.readyState >= 2 && uv.src.value !== tv) { uv.src.value = tv; } if (video.videoWidth) uv.fr.value.set(video.videoWidth, video.videoHeight);
    // bandiere lungo una catenaria
    const A = stretto ? [W * 0.30, H * 0.075] : [W * 0.712, H * 0.118], Z = stretto ? [W * 1.06, H * 0.19] : [W * 1.035, H * 0.33], dx = -P.sx * 26, dy = -P.sy * 14 - prog * H * 0.42, lato = stretto ? 25 : Math.min(44, W * 0.0262);
    const pt = (u) => [A[0] + (Z[0] - A[0]) * u + dx, A[1] + (Z[1] - A[1]) * u + Math.sin(u * Math.PI) * H * (stretto ? 0.03 : 0.05) + Math.sin(t * 1.1 + u * 5) * 3 + dy];
    const fp = fune.geometry.attributes.position; for (let i = 0; i <= 40; i++) { const q = pt(i / 40); fp.setXYZ(i, q[0], q[1], -10); } fp.needsUpdate = true;
    band.forEach((m, i) => { const u = (i + 0.75) / (NOME.length + 0.35), q = pt(u), q2 = pt(u + 0.01); m.position.set(q[0], q[1], 0); m.rotation.z = Math.atan2(q2[1] - q[1], q2[0] - q[0]) * 0.8 + Math.sin(t * 1.4 + i) * 0.03; m.material.uniforms.s.value = lato; m.material.uniforms.t.value = t; });
    gocce.forEach((g, i) => { const k = [0.25, 0.55, 1.25][g.pr], y = ((g.y + Math.sin(t * 0.23 * g.v + g.f) * 0.022 * k - prog * k * 0.9 + 0.1) % 1.2 + 1.2) % 1.2 - 0.1; ag.setXYZW(i, g.x * W + Math.sin(t * 0.4 * g.v + g.f) * 16 * k - P.sx * 60 * k, y * H - P.sy * 34 * k, g.r * (stretto ? 0.72 : 1), 1.04); }); ag.needsUpdate = true; uv.t.value = t;
    ucc.forEach((g, i) => { const v = g.userData.v, f = t * v.v; const plana = Math.max(0, Math.sin(f * 0.55 + i * 2.1)); g.userData.u.b.value = Math.sin(f * 5.2 + i) * (0.18 + 0.75 * plana) + 0.12;
      g.position.set(W * v.x + Math.sin(f * 0.31 + i) * 34 * v.p + prog * W * 0.3 * v.p - P.sx * 44 * v.p, H * v.y + Math.sin(f * 0.47 + i * 2) * 15 * v.p - prog * H * 0.5 * v.p - P.sy * 26 * v.p, 40 + i * 60); g.scale.set(v.s, -v.s, v.s); g.rotation.set(-0.95 + Math.sin(f * 0.4) * 0.1, v.g, v.i + Math.sin(f * 0.6 + i) * 0.12, 'ZXY'); });
    rend.render(sc, cam);
  };
  window.gsap.ticker.add(giro);
  return { progresso: (p) => { prog = p; }, visibile: (v) => { vis = v; } };
}
