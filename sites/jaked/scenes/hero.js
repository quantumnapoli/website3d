// 01 — MORE THAN SKIN · BREAK THE SURFACE
// Le tre clip in piano sequenza (blocco → tuffo → macro del tessuto) sono disegnate in WebGL su un quad:
// distorsione ottica al puntatore, attraversamento della superficie, linee di flusso sott'acqua,
// titolo compositato "dietro" l'atleta (maschera di luminanza) e match cut finale: il tessuto del video
// si sfila nella trama 3D reale di J-LAB.
import * as THREE from 'three';
import { fullscreenQuad, videoTexture, isMobile, reducedMotion } from '../lib/gl.js';
import { noise, cover } from '../shaders/common.js';

const frag = /* glsl */`
precision highp float;
uniform sampler2D uTex; uniform sampler2D uTitle;
uniform float uTexAspect, uViewAspect, uTime, uMouseAmt, uSurface, uUnder, uFlow, uReveal, uTitleOn, uTitleOut, uTitleMask, uFocus, uZoom, uIntro;
uniform vec2 uMouse; uniform vec3 uOff; uniform vec3 uSkin; uniform vec3 uIce;
varying vec2 vUv;
${noise}
${cover}
float luma(vec3 c){ return dot(c, vec3(.299,.587,.114)); }
void main(){
  vec2 uv = vUv;
  // ingresso: onda d'urto circolare che parte dal centro (il tuffo che rompe la superficie)
  vec2 ic = vUv - .5; ic.x *= uViewAspect; float ir = length(ic);
  float front = (1. - uIntro) * 1.25;
  float ring = exp(-pow((ir - front) * 7., 2.)) * smoothstep(0., .15, uIntro);
  vec2 idir = ic / (ir + 1e-4); idir.x /= uViewAspect;
  uv -= idir * ring * .05;
  uv += idir * sin(ir * 46. - uTime * 7.) * .006 * uIntro * smoothstep(front + .1, front - .2, ir);
  vec2 d = uv - uMouse; d.x *= uViewAspect;
  float dist = length(d);
  float rip = sin(dist*70. - uTime*5.) * exp(-dist*10.) * uMouseAmt;
  uv += (d/(dist+1e-4)) * rip * .0035;
  float wob = (.25 + uUnder) * .0035;
  uv += (vec2(vnoise(uv*5. + uTime*.25), vnoise(uv*5. - uTime*.21)) - .5) * wob;
  // attraversamento della superficie: banda rifrangente che sale nello schermo
  float bandY = uSurface + .025*sin(uv.x*11. + uTime*1.7) + .012*sin(uv.x*27. - uTime*2.3);
  float band = step(.001, uSurface) * step(uSurface, .999) * exp(-pow((uv.y - bandY)*16., 2.));
  uv.y += band * .035; uv.x += band * .008 * sin(uv.y*60.);
  // lenta spinta in avanti della camera: il primo piano sequenza è quasi fermo
  vec2 cuv = coverUV((uv - .5) / (uZoom * (1. + uIntro * .22)) + .5, uViewAspect, uTexAspect, uFocus);
  float ca = band*.006 + uUnder*.0012 + ring*.012;
  vec3 col;
  col.r = texture2D(uTex, cuv + vec2(ca, 0.)).r;
  col.g = texture2D(uTex, cuv).g;
  col.b = texture2D(uTex, cuv - vec2(ca, 0.)).b;
  col += vec3(.55,.85,1.) * band * .22;
  col += vec3(.6,.9,1.) * ring * .28;
  col *= 1. - uIntro * .35;
  // linee luminose che descrivono il moto dell'acqua intorno al corpo
  float fl = 0.;
  for (int k = 0; k < 4; k++) {
    float fk = float(k);
    float y0 = .44 + fk*.045 + .035*sin(uv.x*3.2 + uTime*.7 + fk*1.7) + .015*sin(uv.x*9. - uTime + fk);
    float line = exp(-pow((uv.y - y0)*(260. + fk*40.), 2.));
    float run = smoothstep(.0, .5, fract(uv.x*.6 - uTime*.18 + fk*.27)) * smoothstep(1., .55, fract(uv.x*.6 - uTime*.18 + fk*.27));
    fl += line * run * smoothstep(.05, .35, uv.x) * smoothstep(.98, .7, uv.x);
  }
  col += vec3(.35,.85,1.) * fl * uFlow * .55;
  // vignettatura e profondità
  vec2 vv = vUv - .5; col *= 1. - dot(vv, vv) * .55;
  // titolo compositato: ogni riga ha il suo piano di profondità (canali R,G,B) e passa dietro l'atleta
  vec2 tuv = vUv;
  float tR = texture2D(uTitle, tuv - vec2(uOff.x, 0.)).r;
  float tG = texture2D(uTitle, tuv - vec2(uOff.y, 0.)).g;
  float tB = texture2D(uTitle, tuv - vec2(uOff.z, 0.)).b;
  float L = luma(texture2D(uTex, coverUV((vUv - .5) / (uZoom * (1. + uIntro * .22)) + .5, uViewAspect, uTexAspect, uFocus)).rgb);
  float behind = 1. - smoothstep(.1, .26, L) * uTitleMask;
  // uscita con maschera fluida
  float fluid = fbm(vUv*vec2(3.,5.) + vec2(uTime*.12, 0.)) + (1. - vUv.y)*.35;
  float outM = smoothstep(uTitleOut - .06, uTitleOut + .06, fluid);
  float tIce = max(tR, tG) * behind * outM * uTitleOn;
  float tOr = tB * behind * outM * uTitleOn;
  col = mix(col, uIce, tIce);
  col = mix(col, uSkin, tOr);
  // match cut: il tessuto si sfila lungo la trama e lascia vedere le fibre 3D
  vec2 g = vUv * vec2(uViewAspect, 1.) * 46.;
  float weave = abs(sin(g.x) * sin(g.y));
  float m = fbm(vUv*4.) * .55 + weave * .45;
  // opaco dove la trama non è ancora sfilata (m sopra la soglia), trasparente dove la soglia è passata:
  // i buchi si aprono e si allargano con uReveal, senza mai richiudersi
  float alpha = smoothstep(uReveal - .1, uReveal + .02, m * 1.1);
  alpha = uReveal <= 0. ? 1. : alpha;
  gl_FragColor = vec4(col, alpha);
  #include <colorspace_fragment>
}`;

const vert = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

/** Texture del titolo: MORE nel canale R, THAN in G, SKIN. in B, disegnati dove li impagina l'HTML. */
function titleTexture(lines) {
  const W = window.innerWidth, H = window.innerHeight;
  const c = document.createElement('canvas');
  const scale = Math.min(2, window.devicePixelRatio || 1);
  c.width = Math.round(W * scale); c.height = Math.round(H * scale);
  const ctx = c.getContext('2d');
  ctx.scale(scale, scale);
  ctx.globalCompositeOperation = 'lighter';
  const chans = ['#ff0000', '#00ff00', '#0000ff'];
  // posizioni relative al riquadro pinnato: il titolo si può ricostruire (resize, DPR adattivo) anche a pagina scorsa altrove
  const pin = lines[0] && lines[0].closest('.skin__pin');
  const o = pin ? pin.getBoundingClientRect() : { top: 0, left: 0 };
  lines.forEach((span, i) => {
    const cs = getComputedStyle(span);
    const b = span.getBoundingClientRect();
    const r = { top: b.top - o.top, left: b.left - o.left, height: b.height };
    ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
    const m = ctx.measureText(span.textContent);
    const fa = m.fontBoundingBoxAscent ?? m.actualBoundingBoxAscent, fd = m.fontBoundingBoxDescent ?? m.actualBoundingBoxDescent;
    const baseline = r.top + (r.height - (fa + fd)) / 2 + fa;
    ctx.fillStyle = chans[i];
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(span.textContent, r.left, baseline);
  });
  const t = new THREE.CanvasTexture(c);
  t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
  return t;
}

export function mountHero(gl, { section, chain }) {
  const texes = chain.videos.map((v) => videoTexture(v));
  const lines = [...section.querySelectorAll('.skin__line > span')];
  const u = {
    uTex: { value: texes[0] }, uTitle: { value: null },
    uTexAspect: { value: 16 / 9 }, uViewAspect: { value: 1 }, uTime: { value: 0 },
    uMouse: { value: new THREE.Vector2(0.5, 0.5) }, uMouseAmt: { value: 0 },
    uSurface: { value: 0 }, uUnder: { value: 0 }, uFlow: { value: 0 }, uReveal: { value: 0 },
    uTitleOn: { value: 0 }, uTitleOut: { value: -0.2 }, uTitleMask: { value: 0 },
    uOff: { value: new THREE.Vector3() }, uZoom: { value: 1 }, uIntro: { value: 0 }, uFocus: { value: isMobile ? 0.7 : 0.5 },
    uSkin: { value: new THREE.Color('#F36B10') },
    uIce: { value: new THREE.Color('#F4F7FA') },
  };
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: vert, fragmentShader: frag, transparent: true, depthTest: false, depthWrite: false });
  const quad = fullscreenQuad(mat);

  // gocce e microbolle: particelle con un ruolo (profondità in superficie, bolle sott'acqua)
  const count = isMobile ? 140 : 420;
  const pg = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3), seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 2.4; pos[i * 3 + 1] = Math.random(); pos[i * 3 + 2] = Math.random();
    seed[i] = Math.random();
  }
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  pg.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const pu = { uTime: { value: 0 }, uDrops: { value: 1 }, uBubbles: { value: 0 }, uAspect: { value: 1 }, uPx: { value: 1 } };
  const pmat = new THREE.ShaderMaterial({
    uniforms: pu, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      attribute float seed; uniform float uTime, uDrops, uBubbles, uAspect, uPx; varying float vA; varying float vB;
      void main(){
        float z = position.z;
        // gocce: derivano lente vicino alla camera; bolle: salgono con oscillazione
        float rise = fract(position.y + uTime*(.03 + seed*.05)*(.4 + uBubbles*2.2));
        vec2 p = vec2(position.x + sin(uTime*.6 + seed*20.)*.02*(1.+uBubbles*2.), rise*2.2 - 1.1);
        p.x /= max(uAspect, .6);
        gl_Position = vec4(p, 0., 1.);
        float s = mix(1.5, 7., z*z) * (.6 + uBubbles*.7);
        gl_PointSize = s * uPx;
        vA = (uDrops*(.25 + .5*z) + uBubbles*(.35 + .5*seed)) * smoothstep(0., .15, rise) * smoothstep(1., .8, rise);
        vB = uBubbles;
      }`,
    fragmentShader: /* glsl */`
      varying float vA; varying float vB;
      void main(){
        vec2 c = gl_PointCoord - .5; float r = length(c);
        float disc = smoothstep(.5, .32, r);
        float ring = smoothstep(.5, .42, r) * smoothstep(.28, .4, r);
        float a = mix(disc*.55, ring + disc*.12, vB);
        gl_FragColor = vec4(vec3(.75,.92,1.) * a * vA, a*vA);
      }`,
  });
  const pts = new THREE.Points(pg, pmat);
  pts.frustumCulled = false;
  quad.scene.add(pts);

  let titleReady = false;
  function buildTitle() {
    if (u.uTitle.value) u.uTitle.value.dispose();
    u.uTitle.value = titleTexture(lines);
    titleReady = true;
  }

  const layer = {
    order: 10, active: true,
    resize(w, h) {
      u.uViewAspect.value = w / h; pu.uAspect.value = w / h; pu.uPx.value = gl.renderer.getPixelRatio();
      if (titleReady) buildTitle();
    },
    update(t, dt, p) {
      u.uTime.value = t; pu.uTime.value = t;
      // la texture segue la clip che ha già un fotogramma (state.shown), non quella appena richiesta
      const v = chain.videos[chain.state.shown];
      u.uTex.value = texes[chain.state.shown];
      if (v.videoWidth) u.uTexAspect.value = v.videoWidth / v.videoHeight;
      if (!reducedMotion) {
        u.uMouse.value.set(p.sx * 0.5 + 0.5, p.sy * 0.5 + 0.5);
        const sp = Math.min(1, Math.hypot(p.vx, p.vy) * 12);
        u.uMouseAmt.value += (sp - u.uMouseAmt.value) * 0.05;
      }
    },
    render(r) { r.render(quad.scene, quad.camera); },
  };
  gl.add(layer);

  /** p: avanzamento 0..1 della sequenza pinnata */
  function setProgress(p) {
    const ph = (a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
    // Fase 1-2: il titolo si separa in piani e scivola dietro il corpo; poi esce con maschera fluida
    const s1 = ph(0.0, 0.3);
    u.uOff.value.set(s1 * 0.1, s1 * 0.17, s1 * 0.26);
    u.uZoom.value = 1 + ph(0.0, 0.46) * 0.07;
    u.uTitleMask.value = ph(0.0, 0.06);
    u.uTitleOut.value = -0.2 + ph(0.2, 0.4) * 1.5;
    // Fase 3: tuffo e attraversamento della superficie
    const s3 = ph(0.46, 0.62);
    u.uSurface.value = s3 > 0 && s3 < 1 ? s3 * 1.1 - 0.05 : 0;
    u.uUnder.value = ph(0.5, 0.62);
    pu.uDrops.value = 1 - ph(0.35, 0.5);
    pu.uBubbles.value = ph(0.5, 0.6) * (1 - ph(0.86, 0.95));
    // Fase 4: linee di flusso
    u.uFlow.value = ph(0.64, 0.7) * (1 - ph(0.84, 0.9));
    // Fase 5: match cut verso J-LAB
    u.uReveal.value = ph(0.9, 1.0) * 1.3;
  }

  return {
    layer, setProgress,
    /** 1 = appena dietro il loader, 0 = ingresso finito */
    setIntro(v) { u.uIntro.value = v; },
    enableTitle() { buildTitle(); u.uTitleOn.value = 1; section.classList.add('gl-title'); },
    dispose() { texes.forEach((t) => t.dispose()); mat.dispose(); pmat.dispose(); pg.dispose(); gl.remove(layer); },
  };
}
