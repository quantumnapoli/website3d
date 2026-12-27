// Catena di rendering: riflessi planari → scena in HDR (MSAA) → mosso per pixel → bagliori → stampa finale.
// Il mosso usa la profondità: si ricostruisce il punto nel mondo e lo si riproietta con la telecamera del fotogramma
// prima; le auto (scatole note) si muovono con sé stesse e restano nitide. Funziona anche a schermo diviso e in foto.
import * as THREE from 'three';
import { G, GLSL, useCamera } from './globals.js';
import { surfaceUniforms, NO_REFLECT } from './surface.js';
export { NO_REFLECT };

const VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

export function createPipeline(renderer, scene, { mobile = false } = {}) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const quad = new THREE.Mesh(tri); quad.frustumCulled = false;
  const qs = new THREE.Scene(); qs.add(quad);
  const mat = (fs, uniforms, o = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 vUv;\n' + fs, uniforms, depthTest: false, depthWrite: false, ...o });
  const pass = (m, target) => { quad.material = m; renderer.setRenderTarget(target); renderer.render(qs, cam); };

  const opt = { samples: mobile ? 2 : 4, reflect: mobile ? 0 : .5, blur: mobile ? 0 : 1, bloom: 1, rays: 1 };
  const HF = { type: THREE.HalfFloatType, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter };
  let W = 0, H = 0, rtS, rtB, rtR, mips = [], rtG;
  function dispose() { [rtS, rtB, rtR, rtG, ...mips].forEach((r) => r && r.dispose()); mips = []; }
  function size(w, h) {
    w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
    if (w === W && h === H) return;
    dispose(); W = w; H = h;
    rtS = new THREE.WebGLRenderTarget(w, h, { ...HF, samples: opt.samples, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) });
    if (opt.blur) rtB = new THREE.WebGLRenderTarget(w, h, { ...HF, depthBuffer: false }); else rtB = null;
    if (opt.reflect) rtR = new THREE.WebGLRenderTarget(Math.round(w * opt.reflect), Math.round(h * opt.reflect), { ...HF, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true }); else rtR = null;
    let mw = w, mh = h;
    for (let i = 0; i < (mobile ? 5 : 6); i++) { mw = Math.max(2, mw >> 1); mh = Math.max(2, mh >> 1); mips.push(new THREE.WebGLRenderTarget(mw, mh, { ...HF, depthBuffer: false })); }
    rtG = new THREE.WebGLRenderTarget(Math.max(2, w >> 2), Math.max(2, h >> 2), { ...HF, depthBuffer: false });
  }

  // ---- mosso e contorni del disegno tecnico ----------------------------------------------------
  const blurMat = mat(/* glsl */`
    uniform sampler2D tC, tD; uniform mat4 uInv, uPrev; uniform vec4 uBox[4]; uniform vec4 uDel[4]; uniform float uK; uniform vec2 uPx;
    ${GLSL}
    vec3 wpos(vec2 uv, float z) { vec4 p = uInv * vec4(vec3(uv, z) * 2. - 1., 1.); return p.xyz / p.w; }
    float inCar(vec3 w, out vec3 dl) {
      dl = vec3(0.);
      for (int i = 0; i < 4; i++) {
        vec3 d = w - vec3(uBox[i].x, uDel[i].w, uBox[i].y); vec2 f = uBox[i].zw;
        if (abs(dot(d.xz, f)) < 2.75 && abs(dot(d.xz, vec2(f.y, -f.x))) < 1.25 && d.y > .05 && d.y < 1.9) { dl = uDel[i].xyz; return 1.; }
      }
      return 0.;
    }
    void main() {
      float z = texture2D(tD, vUv).r; vec3 w = wpos(vUv, z); vec3 dl; float car = inCar(w, dl);
      vec4 c0 = texture2D(tC, vUv);
      vec4 q = uPrev * vec4(w - dl, 1.); vec2 v = (vUv - (q.xy / q.w * .5 + .5)) * uK;
      if (car > .5) v *= .25;
      float l = length(v / uPx), mx = 46.; if (l > mx) v *= mx / l;
      vec3 a = c0.rgb; float n = 1.;
      if (l > .8) {
        float j = tbHash(gl_FragCoord.xy + fract(gTime) * 61.) - .5;
        for (int i = 0; i < 9; i++) {
          vec2 u = vUv + v * ((float(i) + .5 + j) / 9. - .5);
          vec3 x; float k = inCar(wpos(u, texture2D(tD, u).r), x);
          float g = k == car ? 1. : 0.;
          a += min(texture2D(tC, u).rgb, vec3(30.)) * g; n += g;
        }
      }
      a /= n;
      // disegno tecnico: contorni dalle discontinuità della profondità
      float bp = mix(uG[6].z, uG[5].z, tbMask(w));
      if (bp > .01) {
        float d0 = 1. / max(1. - z, 1e-6), e = 0.;
        e += abs(1. / max(1. - texture2D(tD, vUv + vec2(uPx.x, 0.)).r, 1e-6) + 1. / max(1. - texture2D(tD, vUv - vec2(uPx.x, 0.)).r, 1e-6) - 2. * d0);
        e += abs(1. / max(1. - texture2D(tD, vUv + vec2(0., uPx.y)).r, 1e-6) + 1. / max(1. - texture2D(tD, vUv - vec2(0., uPx.y)).r, 1e-6) - 2. * d0);
        a += vec3(.22, .62, 1.6) * smoothstep(.012, .05, e / d0) * bp * .85 * exp(-distance(w, gCam) * .006) * step(z, .99999);
      }
      gl_FragColor = vec4(a, 1.);
    }`, {
    uG: { value: G }, tC: { value: null }, tD: { value: null }, uInv: { value: new THREE.Matrix4() }, uPrev: { value: new THREE.Matrix4() }, uK: { value: .5 }, uPx: { value: new THREE.Vector2() },
    uBox: { value: new Float32Array(16).fill(1e5) }, uDel: { value: new Float32Array(16) },
  });

  // ---- bagliori: catena di dimezzamenti e risalite --------------------------------------------
  const down = mat(/* glsl */`
    uniform sampler2D tC; uniform vec2 uPx; uniform float uFirst;
    vec3 s(vec2 o) { vec3 c = min(texture2D(tC, vUv + o * uPx).rgb, vec3(60.)); if (uFirst > .5) { float b = max(c.r, max(c.g, c.b)); c *= max(b - .85, 0.) / max(b, 1e-4); c /= 1. + b * .06; } return c; }
    void main() {
      vec3 a = s(vec2(0.)) * .125 + (s(vec2(-1., -1.)) + s(vec2(1., -1.)) + s(vec2(-1., 1.)) + s(vec2(1., 1.))) * .125
        + (s(vec2(-2., 0.)) + s(vec2(2., 0.)) + s(vec2(0., -2.)) + s(vec2(0., 2.))) * .0625 + (s(vec2(-2., -2.)) + s(vec2(2., -2.)) + s(vec2(-2., 2.)) + s(vec2(2., 2.))) * .03125;
      gl_FragColor = vec4(a, 1.);
    }`, { tC: { value: null }, uPx: { value: new THREE.Vector2() }, uFirst: { value: 0 } });
  const up = mat(/* glsl */`
    uniform sampler2D tC; uniform vec2 uPx; uniform float uK;
    void main() {
      vec3 a = texture2D(tC, vUv).rgb * 4.;
      a += (texture2D(tC, vUv + vec2(uPx.x, 0.)).rgb + texture2D(tC, vUv - vec2(uPx.x, 0.)).rgb + texture2D(tC, vUv + vec2(0., uPx.y)).rgb + texture2D(tC, vUv - vec2(0., uPx.y)).rgb) * 2.;
      a += texture2D(tC, vUv + uPx).rgb + texture2D(tC, vUv - uPx).rgb + texture2D(tC, vUv + uPx * vec2(1., -1.)).rgb + texture2D(tC, vUv + uPx * vec2(-1., 1.)).rgb;
      gl_FragColor = vec4(a / 16. * uK, 1.);
    }`, { tC: { value: null }, uPx: { value: new THREE.Vector2() }, uK: { value: 1 } }, { blending: THREE.AdditiveBlending, transparent: true });
  // raggi del sole: sfocatura radiale della parte luminosa, dal punto in cui sta il sole
  const rays = mat(/* glsl */`
    uniform sampler2D tC; uniform vec2 uSun;
    void main() { vec2 d = (uSun - vUv) / 22.; vec2 u = vUv; vec3 a = vec3(0.); float w = 1.; for (int i = 0; i < 22; i++) { u += d; a += min(texture2D(tC, u).rgb, vec3(3.)) * w; w *= .925; } gl_FragColor = vec4(a / 12., 1.); }`,
  { tC: { value: null }, uSun: { value: new THREE.Vector2() } });

  // ---- stampa finale -------------------------------------------------------------------------
  const final = mat(/* glsl */`
    uniform sampler2D tC, tBl, tRay; uniform vec3 uGrade; uniform vec4 uLook; uniform vec4 uFx; uniform vec2 uRes; uniform float uRay;
    ${GLSL}
    vec3 aces(vec3 v) {
      v = mat3(.59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777) * v;
      vec3 a = v * (v + .0245786) - .000090537, b = v * (.983729 * v + .4329510) + .238081;
      return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * (a / b), 0., 1.);
    }
    // gocce sull'obiettivo: griglia che scivola, ogni goccia rifrange l'immagine
    vec2 drops(vec2 uv, float t, float k) {
      vec2 o = vec2(0.); float asp = uRes.x / uRes.y;
      for (int l = 0; l < 2; l++) {
        float sc = l == 0 ? 7. : 13.; vec2 p = uv * vec2(asp, 1.) * sc; float cx = floor(p.x); float sp = tbHash(vec2(cx, float(l)));
        p.y += t * (.12 + sp * .35) * (l == 0 ? 1. : .5) + sp * 9.; vec2 id = vec2(cx, floor(p.y)); vec2 f = fract(p) - .5; float h = tbHash(id + float(l) * 17.);
        if (h > 1. - k * .34) { vec2 c = f - (vec2(tbHash(id + 1.), tbHash(id + 2.)) - .5) * .5; float r = .05 + .13 * tbHash(id + 3.); c.y *= .78; float d = length(c); o += c / r * smoothstep(r, r * .5, d) * .016; }
      }
      return o;
    }
    void main() {
      vec2 uv = vUv; vec2 c = uv - .5;
      if (uFx.x > .01) uv -= drops(vUv, gTime, uFx.x) * smoothstep(.05, .5, length(c));
      // aberrazione ai bordi, cresce con velocità e urti
      vec2 ca = c * dot(c, c) * (.004 + uFx.y * .022);
      vec3 col = vec3(texture2D(tC, uv + ca).r, texture2D(tC, uv).g, texture2D(tC, uv - ca).b);
      vec3 bl = texture2D(tBl, uv).rgb;
      col = max(col, 0.) + bl * uFx.z;
      if (uRay > .001) col += texture2D(tRay, uv).rgb * uRay * vec3(1., .72, .42);
      col *= uLook.x * uGrade;
      col *= 1. - smoothstep(.35, 1.05, length(c * vec2(1., .85)) * 1.25) * .55;
      col = aces(col * 1.0);
      float l = dot(col, vec3(.2126, .7152, .0722)); col = mix(vec3(l), col, uLook.y);
      col = clamp((col - .18) * uLook.z + .18, 0., 1.);
      col = mix(col * 12.92, 1.055 * pow(col, vec3(1. / 2.4)) - .055, step(.0031308, col));
      col += (tbHash(gl_FragCoord.xy + fract(gTime * 7.1) * 311.) - .5) * (.022 + .018 * (1. - l));
      col = mix(col, vec3(1.), uFx.w);
      gl_FragColor = vec4(col, 1.);
    }`, { uG: { value: G }, tC: { value: null }, tBl: { value: null }, tRay: { value: null }, uGrade: { value: new THREE.Vector3(1, 1, 1) }, uLook: { value: new THREE.Vector4(1, 1, 1, 0) }, uFx: { value: new THREE.Vector4() }, uRes: { value: new THREE.Vector2() }, uRay: { value: 0 } });

  // ---- telecamera specchiata sotto la strada ---------------------------------------------------
  const mir = new THREE.PerspectiveCamera(), pv = new THREE.Vector3(), dv = new THREE.Vector3(), uv3 = new THREE.Vector3();
  const bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  mir.layers.set(0);
  function reflect(camera) {
    camera.updateMatrixWorld();
    pv.setFromMatrixPosition(camera.matrixWorld); camera.getWorldDirection(dv); uv3.setFromMatrixColumn(camera.matrixWorld, 1);
    mir.position.set(pv.x, -pv.y, pv.z); mir.up.set(-uv3.x, uv3.y, -uv3.z);
    mir.lookAt(pv.x + dv.x * 10, -pv.y - dv.y * 10, pv.z + dv.z * 10);
    mir.near = camera.near; mir.far = 330; mir.fov = camera.fov; mir.aspect = camera.aspect; mir.updateProjectionMatrix();
    mir.updateMatrixWorld();
    surfaceUniforms.uReflectM.value.copy(bias).multiply(mir.projectionMatrix).multiply(mir.matrixWorldInverse);
    useCamera(mir);
    renderer.setRenderTarget(rtR); renderer.clear(); renderer.render(scene, mir);
  }

  const prev = new Map();                 // telecamera → matrice del fotogramma prima
  const boxes = [0, 1, 2, 3].map(() => ({ x: 0, y: 0, z: 0, ok: false }));
  const vp = new THREE.Matrix4(), sv = new THREE.Vector3();
  const stats = { calls: 0, triangles: 0 };

  return {
    opt, stats,
    /** cambia qualità: i bersagli si rifanno al prossimo fotogramma */
    configure(o) { Object.assign(opt, o); W = H = 0; },
    /** posizione delle auto nel fotogramma (per lasciarle nitide): una volta sola per fotogramma */
    cars(list) {
      for (let i = 0; i < 4; i++) {
        const c = list[i], b = boxes[i], B = blurMat.uniforms.uBox.value, D = blurMat.uniforms.uDel.value;
        if (!c) { B.set([1e5, 1e5, 1, 0], i * 4); b.ok = false; continue; }
        B.set([c.x, c.z, Math.cos(c.h), -Math.sin(c.h)], i * 4);
        const j = b.ok && Math.hypot(c.x - b.x, c.z - b.z) < 12;
        D.set([j ? c.x - b.x : 0, j ? (c.y || 0) - b.y : 0, j ? c.z - b.z : 0, c.y || 0], i * 4);
        b.x = c.x; b.y = c.y || 0; b.z = c.z; b.ok = true;
      }
    },
    /** view: [x, y, w, h] in pixel CSS; look: valori del mondo; o: { wet, blur, shake, drops, flash } */
    render(camera, view, look, o = {}) {
      const pr = renderer.getPixelRatio(); size(view[2] * pr, view[3] * pr);
      renderer.setScissorTest(false);
      const info = renderer.info; info.autoReset = false; info.reset();
      const useR = !!rtR && o.wet > .02;
      surfaceUniforms.uReflectK.value = 0;
      const shadowAuto = renderer.shadowMap.autoUpdate;
      if (useR) { reflect(camera); surfaceUniforms.uReflect.value = rtR.texture; surfaceUniforms.uReflectK.value = 1; renderer.shadowMap.autoUpdate = false; }
      useCamera(camera);
      renderer.setRenderTarget(rtS); renderer.clear(); renderer.render(scene, camera);
      renderer.shadowMap.autoUpdate = shadowAuto;
      surfaceUniforms.uReflect.value = null;
      stats.calls = info.render.calls; stats.triangles = info.render.triangles;
      let src = rtS.texture;
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      const pm = prev.get(camera) || vp.clone();
      if (rtB && (o.blur > .01 || o.print > .01)) {
        const u = blurMat.uniforms; u.tC.value = src; u.tD.value = rtS.depthTexture; u.uInv.value.copy(vp).invert(); u.uPrev.value.copy(pm); u.uK.value = o.blur || 0; u.uPx.value.set(1 / W, 1 / H);
        pass(blurMat, rtB); src = rtB.texture;
      }
      pm.copy(vp); prev.set(camera, pm);
      // bagliori
      down.uniforms.uFirst.value = 1; let s = src, sw = W, sh = H;
      for (const m of mips) { down.uniforms.tC.value = s; down.uniforms.uPx.value.set(1 / sw, 1 / sh); pass(down, m); down.uniforms.uFirst.value = 0; s = m.texture; sw = m.width; sh = m.height; }
      const ac = renderer.autoClear; renderer.autoClear = false;
      for (let i = mips.length - 1; i > 0; i--) { up.uniforms.tC.value = mips[i].texture; up.uniforms.uPx.value.set(1 / mips[i].width, 1 / mips[i].height); up.uniforms.uK.value = .92; pass(up, mips[i - 1]); }
      renderer.autoClear = ac;
      // raggi del sole
      let ray = 0;
      if (opt.rays && look.sunI > 2) {
        sv.set(...look.sun).normalize().multiplyScalar(1000).add(camera.position).project(camera);
        const on = sv.z < 1 ? Math.max(0, 1 - Math.max(0, Math.hypot(sv.x, sv.y) - .6) / .9) : 0;
        if (on > .01) { rays.uniforms.tC.value = mips[1].texture; rays.uniforms.uSun.value.set(sv.x * .5 + .5, sv.y * .5 + .5); pass(rays, rtG); ray = on * .5; }
      }
      const f = final.uniforms;
      f.tC.value = src; f.tBl.value = mips[0].texture; f.tRay.value = rtG.texture; f.uRay.value = ray;
      f.uGrade.value.set(...look.grade); f.uLook.value.set(look.exposure, look.sat, look.contrast, 0);
      f.uFx.value.set(o.drops || 0, o.shake || 0, .16 * opt.bloom, o.flash || 0); f.uRes.value.set(W, H);
      renderer.setRenderTarget(null);
      renderer.setViewport(...view); renderer.setScissor(...view); renderer.setScissorTest(true);
      quad.material = final; renderer.autoClear = false; renderer.render(qs, cam); renderer.autoClear = ac;
      renderer.setScissorTest(false);
    },
  };
}
