// FRANTUMA: la bottiglia. Vetro vero (trasmissione), olio con livello che sale seguendo il profilo, etichetta scritta al momento.
import * as THREE from 'three';
import { NOISE3 } from './materia.js';

const V2 = THREE.Vector2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sm = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const PROF = [[0, .05], [.42, .02], [.60, .0], [.66, .06], [.68, .16], [.68, 1.92], [.665, 2.06], [.60, 2.24], [.47, 2.42], [.31, 2.58], [.22, 2.76], [.195, 2.95], [.185, 3.42], [.235, 3.44], [.245, 3.50], [.245, 3.60], [.225, 3.64]];
const MESI = ['ottobre', 'novembre', 'dicembre'];

export class Bottiglia {
  constructor({ env, plaster, leaves, mobile, calce }) {
    this.mobile = mobile; const s = this.scene = new THREE.Scene(); s.environment = env; s.environmentIntensity = .62;
    this.camera = new THREE.PerspectiveCamera(26, 1.6, .5, 50);
    s.add(new THREE.HemisphereLight(0xe6f0ff, 0xd8d3c4, .55));
    const sun = new THREE.DirectionalLight(0xfff8ec, 4.1); sun.position.set(-4.4, 6.8, 5.4); sun.target.position.set(0, 1.2, 0); s.add(sun, sun.target); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 2.4; sun.shadow.bias = -.0005; sun.shadow.normalBias = .02; Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -4, near: 1, far: 20 });
    this.calce = calce; const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 24), calce[0]); wall.position.set(0, 6, -2.2); wall.receiveShadow = true; s.add(wall);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), calce[1]); floor.rotation.x = -Math.PI / 2; floor.position.z = 7.8; floor.receiveShadow = true; s.add(floor);
    // scritta dipinta sul muro
    this.wordTex = this.word(mobile); const wa = this.wordTex.image.width / this.wordTex.image.height; const ww = mobile ? 3.3 : 9.4;
    // stesso intonaco della macina, con le lettere dipinte dentro il colore: bordi puliti e visibili anche attraverso il vetro
    const w = { position: new THREE.Vector3(0, mobile ? 3.85 : 2.36, 0) }, box = new THREE.Vector4(0, w.position.y, ww, ww / wa), muro = new THREE.MeshStandardMaterial({ color: 0xf1f0ec, roughness: .95, envMapIntensity: .7 });
    muro.onBeforeCompile = (sh, r) => { calce[0].onBeforeCompile(sh, r); sh.uniforms.uWd = { value: this.wordTex }; sh.uniforms.uBox = { value: box }; sh.fragmentShader = sh.fragmentShader.replace('uniform float uTm;', 'uniform float uTm; uniform sampler2D uWd; uniform vec4 uBox;').replace('#include <roughnessmap_fragment>', `vec2 tw = (vWp.xy - uBox.xy) / uBox.zw + .5; vec2 tin = step(vec2(0.0), tw) * step(tw, vec2(1.0)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.0116, .0152, .004) + diffuseColor.rgb * .012, texture2D(uWd, tw).a * tin.x * tin.y);\n#include <roughnessmap_fragment>`); };
    muro.customProgramCacheKey = () => 'calce-scritta'; wall.material = muro;

    const b = this.b = new THREE.Group(); s.add(b); const pts = PROF.map(([x, y]) => new V2(x, y)); const curve = new THREE.SplineCurve(pts.slice(5)); const fine = [...pts.slice(0, 5), ...curve.getPoints(60)];
    this.glass = new THREE.Mesh(new THREE.LatheGeometry(fine, mobile ? 64 : 96), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 1, roughness: .02, ior: 1.48, thickness: .30, attenuationColor: new THREE.Color(.62, .80, .60), attenuationDistance: 1.1, envMapIntensity: 1.5, specularIntensity: 1, side: THREE.FrontSide }));
    this.glass.renderOrder = 5; b.add(this.glass);
    const cast = new THREE.Mesh(new THREE.LatheGeometry(fine, 40), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); cast.castShadow = true; b.add(cast);
    // olio: chiuso nel profilo interno, tagliato all'altezza del livello
    this.rIn = (y) => { let k = 0; for (let i = 1; i < fine.length; i++) if (y <= fine[i].y || i === fine.length - 1) { const a = fine[i - 1], c = fine[i]; k = a.x + (c.x - a.x) * clamp((y - a.y) / Math.max(1e-4, c.y - a.y)); break; } return Math.max(.02, k * .93); };
    const ip = []; for (let i = 0; i <= 90; i++) { const y = .10 + (3.2 - .10) * i / 90; ip.push(new V2(this.rIn(y), y)); } ip.unshift(new V2(0, .10));
    const u = this.u = { uF: { value: .1 }, uSig: { value: new THREE.Vector3(.9, .4, 5) }, uMud: { value: new THREE.Vector3(.25, .33, .004) }, uT: { value: 0 }, uTop: { value: 0 }, uWd: { value: this.wordTex }, uBox: { value: new THREE.Vector4(0, w.position.y, ww, ww / wa) } };
    const FR = /* glsl */`varying vec3 vN, vV, vP; uniform float uF, uT, uTop; uniform vec3 uSig, uMud; uniform sampler2D uWd; uniform vec4 uBox; ${NOISE3}
      void main(){ if (vP.y > uF + .012 * sin(vP.x * 6.0 + uT * 2.0) * (1.0 - uTop)) discard;
        vec3 N = normalize(vN), V = normalize(vV); float nv = abs(dot(N, V)); 
        float ch = mix(.25, 1.35, pow(nv, .8)); vec3 T = exp(-uSig * ch * .82);
        float side = dot(N, normalize(vec3(.75, -.25, .45))); vec3 L = vec3(1.0, .99, .93) * (.62 + .85 * smoothstep(-.1, 1.0, side) + .30 * smoothstep(.5, 1.0, dot(N, normalize(vec3(-.8, .3, .5)))));
        
        // la bottiglia piena è una lente cilindrica: il muro e le lettere dietro si vedono capovolti da destra a sinistra
        float q = clamp(N.x * 1.02, -1.0, 1.0); float bx = -(q * 1.5 + q * q * q * 2.6), by = vP.y * .94 + .16 + .03 * sin(vP.x * 5.0 + vP.y * 2.0 + uT * .4);
        vec2 tu = vec2((bx - uBox.x) / uBox.z + .5, (by - uBox.y) / uBox.w + .5); float ins = step(0.0, tu.x) * step(tu.x, 1.0) * step(0.0, tu.y) * step(tu.y, 1.0);
        float ink = texture2D(uWd, tu).a * ins; float suolo = smoothstep(.30, .16, by);
        vec3 dietro = mix(vec3(.90, .89, .85), vec3(.97), suolo) * (1.0 - .90 * ink);
        vec3 c = dietro * T * (.62 + .50 * L); c = mix(c, uMud * L * 1.25, .20);
        c += uMud * 1.5 * smoothstep(.45, .95, side) * (1.0 - .5 * ink);
        c *= mix(.30, 1.0, smoothstep(.0, .42, nv));
        c *= .92 + .16 * n3(vec3(vP.x * 2.0, vP.y * 1.6 - uT * .12, vP.z * 2.0)); c *= .82 + .22 * smoothstep(.0, 1.2, vP.y);
        c = mix(c, c * 1.7 + vec3(.05,.06,.0), smoothstep(uF - .05, uF, vP.y) * (1.0 - uTop) * .7);
        if (uTop > .5) c = exp(-uSig * .5) * 1.05;
        gl_FragColor = vec4(c, 1.0); }`;
    const VR = 'varying vec3 vN, vV, vP; void main(){ vP = (modelMatrix * vec4(position, 1.0)).xyz; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }';
    this.liq = new THREE.Mesh(new THREE.LatheGeometry(ip, 72), new THREE.ShaderMaterial({ vertexShader: VR, fragmentShader: FR, uniforms: u })); b.add(this.liq);
    this.top = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.ShaderMaterial({ vertexShader: VR, fragmentShader: FR, uniforms: { ...u, uTop: { value: 1 }, uF: { value: 99 } } })); this.top.rotation.x = -Math.PI / 2; b.add(this.top);
    // filo che entra dal collo
    this.fil = new THREE.Mesh(new THREE.CylinderGeometry(.034, .024, 1, 14, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xa3b80a, roughness: .05, clearcoat: 1, envMapIntensity: 1.4 })); b.add(this.fil);
    // tappo di sughero
    this.cork = new THREE.Mesh(new THREE.CylinderGeometry(.17, .155, .5, 28), new THREE.MeshStandardMaterial({ color: 0xa98a63, roughness: .95 })); this.cork.castShadow = true; b.add(this.cork);
    // luce verde che passa dalla bottiglia e cade sul piano
    const cg = document.createElement('canvas'); cg.width = 128; cg.height = 256; const g = cg.getContext('2d'), gr = g.createRadialGradient(64, 128, 4, 64, 128, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.45, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.save(); g.translate(0, -128); g.scale(1, 2); g.fillStyle = gr; g.fillRect(0, 0, 128, 256); g.restore();
    this.caus = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cg), color: 0xb7cf1c, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); this.caus.rotation.set(-Math.PI / 2, 0, -.69); this.caus.position.set(.72, .012, -.92); this.caus.renderOrder = 1; s.add(this.caus);
    // etichetta
    this.lc = document.createElement('canvas'); this.lc.width = 1024; this.lc.height = 880; this.lt = new THREE.CanvasTexture(this.lc); this.lt.colorSpace = THREE.SRGBColorSpace; this.lt.anisotropy = 8;
    const arc = 2.35; this.lab = new THREE.Mesh(new THREE.CylinderGeometry(.688, .688, 1.38, 60, 1, true, -arc / 2, arc), new THREE.MeshStandardMaterial({ map: this.lt, roughness: .85, transparent: true, alphaTest: .01 })); this.lab.position.y = 1.03; this.lab.renderOrder = 8; b.add(this.lab);
    this.uClip = { value: 0 }; this.lab.material.onBeforeCompile = (sh) => { sh.uniforms.uClip = this.uClip; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uClip;').replace('#include <map_fragment>', '#include <map_fragment>\n if (vMapUv.x > uClip) discard;'); };
    this.t = 0; this.fill = 0; this.set({}); this.mouth = new THREE.Vector3(); this.lk = new THREE.Vector3();
  }

  word(mobile) {
    const c = document.createElement('canvas'), g = c.getContext('2d'); const L = ['TUTTO', 'QUI', 'DENTRO']; c.width = 2048; g.font = '400 100px "Gasoek One"';
    if (mobile) { let y = 0; const sz = L.map((t) => 2048 / g.measureText(t).width * 100 * (t === 'QUI' ? .62 : 1)); c.height = sz.reduce((a, b) => a + b * .80, 0) + 60; g.fillStyle = '#1c210d'; L.forEach((t, i) => { g.font = `400 ${sz[i]}px "Gasoek One"`; y += sz[i] * .80; g.fillText(t, 0, y - sz[i] * .02); }); }
    else { // due righe: TUTTO QUI / DENTRO
      const R = ['TUTTO QUI', 'DENTRO']; const sz = R.map((t) => 2048 / g.measureText(t).width * 100); sz[1] = Math.min(sz[1], sz[0] * 1.42); c.height = sz.reduce((a, b) => a + b * .80, 0) + 40; g.fillStyle = '#1c210d'; let y = 0; R.forEach((t, i) => { g.font = `400 ${sz[i]}px "Gasoek One"`; y += sz[i] * .80; g.fillText(t, 0, y); }); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }

  /** Riscrive l'etichetta con quello che è successo davvero in questa visita. */
  set({ kind = 0, olives = 0, hands = false, olio = null }) {
    const g = this.lc.getContext('2d'), W = 1024, H = 880; g.clearRect(0, 0, W, H); g.fillStyle = '#f6f4ec'; g.fillRect(0, 0, W, H); g.fillStyle = '#1c210d'; g.textBaseline = 'alphabetic';
    const fit = (t, w, f, max) => { g.font = f.replace('#', 100); const k = Math.min(max || 999, w / g.measureText(t).width * 100); g.font = f.replace('#', k); return k; };
    const m = 70; let k = fit('FRANTUMA', W - m * 2, '400 #px "Gasoek One"'); g.save(); g.translate(m, 330); g.scale(1, 1.9); g.fillText('FRANTUMA', 0, 0); g.restore();
    g.fillRect(m, 372, W - m * 2, 12);
    k = fit(`Olio di ${MESI[kind]}`, W - m * 2, '700 #px "Familjen Grotesk"', 104); g.fillText(`Olio di ${MESI[kind]}`, m, 490);
    const d = new Date().toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
    const rows = hands ? [`Franto a mano il ${d}`, olives === 1 ? 'da te, con un’oliva' : `da te, con ${olives} olive`] : [`Franto il ${d}`, 'da te, scorrendo la pagina'];
    rows.forEach((t, i) => { fit(t, W - m * 2, '600 #px "Familjen Grotesk"', 74); g.fillText(t, m, 594 + i * 84); });
    g.beginPath(); g.ellipse(W - m - 62, 766, 48, 62, .35, 0, 7); g.fillStyle = ['#8b9f14', '#6d5140', '#2f1730'][kind]; g.fill(); g.fillStyle = '#1c210d'; g.font = '600 50px "Familjen Grotesk"'; g.fillText('Frantoio di fantasia', m, 806); this.lt.needsUpdate = true;
    if (olio) { this.u.uSig.value.set(...olio.sig); this.u.uMud.value.set(...olio.mud); const c = new THREE.Color().setRGB(...olio.sig.map((s) => Math.exp(-s * .7))); this.caus.material.color.copy(c).multiplyScalar(1.05); this.fil.material.color.copy(c).multiplyScalar(.75); }
  }

  resize(asp) {
    const c = this.camera; c.aspect = asp; if (asp < 1) { c.fov = 30; c.position.set(0, 3.0, 13.6); this.look = new THREE.Vector3(0, 2.72, 0); this.b.position.set(0, 0, 0); this.b.scale.setScalar(1); } else { c.fov = 26; c.position.set(0, 2.3, 10.4 * Math.max(1, 1.5 / asp)); this.look = new THREE.Vector3(0, 1.98, 0); }
    this.cz = c.position.z; c.updateProjectionMatrix(); c.lookAt(this.look); c.updateMatrixWorld();
  }
  mouthUv() { this.mouth.set(0, 3.62, 0).project(this.camera); return [this.mouth.x * .5 + .5, this.mouth.y * .5 + .5]; }

  update(dt, { fill, stream, label, cork, zoom = 0, px = 0, py = 0 }) {
    this.t += dt; this.u.uT.value = this.t; this.fill += (fill - this.fill) * Math.min(1, dt * 5);
    const y = .10 + 2.62 * this.fill; this.u.uF.value = this.fill > .004 ? y : -1; this.liq.visible = this.top.visible = this.fill > .004; this.top.position.y = y - .002; const r = this.rIn(y); this.top.scale.set(r, r, 1);
    const top = 6.5; this.fil.visible = stream > .02; const len = top - y; this.fil.scale.set(stream * (1 + .16 * Math.sin(this.t * 9)), len, stream); this.fil.position.set(Math.sin(this.t * 3.1) * .008, y + len / 2, 0);
    this.uClip.value = sm(label) * 1.001; this.lab.visible = label > .004; this.lab.rotation.y = (1 - sm(label)) * -1.1;
    this.cork.visible = cork > .001; this.cork.position.y = 3.50 + (1 - Math.min(1, cork * cork * 1.0)) * 3.2; this.cork.rotation.z = (1 - cork) * .5; if (cork > .97) this.cork.position.y = 3.50;
    this.caus.material.opacity = .95 * sm(this.fill * 1.2);
    this.b.rotation.y = px * .22; this.calce.forEach((m) => { m.userData.t.value = this.t; });
    const c = this.camera; c.position.x = px * .35; const z = sm(zoom), m = c.aspect < 1; c.position.y = (m ? 3.0 : 2.3) + py * .15 - z * (m ? .8 : .12); c.position.z = this.cz * (1 - z * (m ? .14 : .06)); c.lookAt(this.lk.copy(this.look).setY(this.look.y - z * (m ? 1.15 : .06)));
  }
}
