// Schermi del loft: monitor con il codice vero del sito, monitor di anteprima, schermo del set (portfolio)
// e CRT del cabinato (esperimenti, con il video vero dello scroll dei siti). Tutto aggiornato solo quando serve.
import * as THREE from 'three';
import { COLORS } from './loft.js';

const FONT = '"Helvena", "Helvetica Neue", Arial, sans-serif';

// Risoluzione dei canvas degli schermi. Ogni aggiornamento ricarica l'intero canvas sulla GPU (dal thread principale):
// su telefono, dove lo schermo 3D occupa al massimo ~500 pixel reali, basta la risoluzione semplice (un quarto dei
// byte a ogni caricamento). La imposta main.js prima di creare gli schermi
export const SCREEN = { scale: 2, aniso: 16 };

/* ---------- monitor 1: il codice di questo sito che si scrive da solo ---------- */
export async function codeScreen() {
  const W = 640, H = 384;
  // canvas al doppio della risoluzione: il testo del codice resta leggibile anche da vicino
  const cv = document.createElement('canvas'); cv.width = W * SCREEN.scale; cv.height = H * SCREEN.scale;
  const ctx = cv.getContext('2d'); ctx.scale(SCREEN.scale, SCREEN.scale);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = SCREEN.aniso;
  let src = '';
  try { src = await (await fetch('loft.js')).text(); } catch { src = '// two buttons\nexport const studio = { mind: "code", strategy: "plan" };\n'; }
  const lines = src.split('\n').filter((l) => l.trim().length).map((l) => l.replace(/\t/g, '  ').slice(0, 64));
  let line = 0, ch = 0, acc = 0, flash = 0;
  const shown = [];
  const kw = /\b(const|let|function|return|export|import|from|new|if|for|of|await|async)\b/g;
  function color(l) {
    if (/^\s*\/\//.test(l)) return '#6d7385';
    if (kw.test(l)) { kw.lastIndex = 0; return '#ff7b84'; }
    if (/['"`]/.test(l)) return '#9fb3ff';
    return '#e8e6e0';
  }
  function draw() {
    ctx.fillStyle = '#0b0c10'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#15161c'; ctx.fillRect(0, 0, W, 26);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(16 + i * 16, 13, 5, 0, Math.PI * 2); ctx.fill(); });
    ctx.fillStyle = '#9a9cab'; ctx.font = `400 13px ${FONT}`; ctx.fillText('loft.js — two buttons', 70, 17);
    ctx.font = '400 14px ui-monospace, Menlo, Consolas, monospace';
    const rows = shown.slice(-19);
    rows.forEach((l, i) => {
      ctx.fillStyle = '#3c3f4c'; ctx.fillText(String(line - rows.length + i + 1).padStart(3, ' '), 8, 46 + i * 18);
      ctx.fillStyle = color(l); ctx.fillText(l, 44, 46 + i * 18);
    });
    if (flash > 0) { ctx.fillStyle = `rgba(255,255,255,${flash * 0.25})`; ctx.fillRect(0, 0, W, H); }
    tex.needsUpdate = true;
  }
  draw();
  return {
    texture: tex,
    /** speed: caratteri al secondo. */
    update(dt, speed = 60) {
      acc += dt * speed;
      let changed = flash > 0;
      flash = Math.max(0, flash - dt * 2);
      while (acc >= 1) {
        acc -= 1;
        const l = lines[line % lines.length];
        if (!shown.length || ch === 0) shown.push('');
        shown[shown.length - 1] = l.slice(0, ch + 1);
        ch++;
        if (ch >= l.length) { ch = 0; line++; if (shown.length > 60) shown.splice(0, 30); }
        changed = true;
      }
      if (changed) draw();
    },
    run() { flash = 1; acc += 220; },
  };
}

/* ---------- monitor 2: anteprima con un cubo di pixel in wireframe e la timeline ---------- */
export function previewScreen() {
  const W = 640, H = 384;
  const cv = document.createElement('canvas'); cv.width = W * SCREEN.scale; cv.height = H * SCREEN.scale;
  const ctx = cv.getContext('2d'); ctx.scale(SCREEN.scale, SCREEN.scale);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = SCREEN.aniso;
  let boost = 0;
  const verts = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) verts.push([x, y, z]);
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  function draw(t) {
    ctx.fillStyle = '#0b0c10'; ctx.fillRect(0, 0, W, H);
    // griglia prospettica
    ctx.strokeStyle = 'rgba(120,130,170,.18)'; ctx.lineWidth = 1;
    for (let i = -10; i <= 10; i++) { ctx.beginPath(); ctx.moveTo(W / 2 + i * 14, 210); ctx.lineTo(W / 2 + i * 60, H - 40); ctx.stroke(); }
    for (let j = 0; j < 7; j++) { const y = 210 + Math.pow(j / 6, 1.8) * (H - 250); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    const a = t * (0.6 + boost * 2), b = t * 0.37;
    const pr = verts.map(([x, y, z]) => {
      const x1 = x * Math.cos(a) - z * Math.sin(a), z1 = x * Math.sin(a) + z * Math.cos(a);
      const y1 = y * Math.cos(b) - z1 * Math.sin(b), z2 = y * Math.sin(b) + z1 * Math.cos(b);
      const s = 300 / (z2 + 4.2) * (1 + boost * 0.25);
      return [W / 2 + x1 * s * 0.55, 170 + y1 * s * 0.55];
    });
    ctx.lineWidth = 2;
    edges.forEach(([i, j], k) => { ctx.strokeStyle = k % 2 ? COLORS.blue : COLORS.red; ctx.beginPath(); ctx.moveTo(...pr[i]); ctx.lineTo(...pr[j]); ctx.stroke(); });
    pr.forEach(([x, y]) => { ctx.fillStyle = '#fff'; ctx.fillRect(x - 2, y - 2, 4, 4); });
    // timeline
    ctx.fillStyle = '#15161c'; ctx.fillRect(0, H - 40, W, 40);
    const p = (t * 0.12) % 1;
    for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#2a3a7a' : '#6a1d27'; ctx.fillRect(12 + i * 104, H - 30, 96, 8); ctx.fillStyle = i % 3 ? '#2b2d38' : '#3b5ad8'; ctx.fillRect(12 + i * 104 + 20, H - 18, 60, 6); }
    ctx.fillStyle = '#fff'; ctx.fillRect(12 + p * (W - 24), H - 36, 2, 30);
    if (boost > 0.02) { ctx.fillStyle = `rgba(52,97,255,${boost * 0.2})`; ctx.fillRect(0, 0, W, H); }
    tex.needsUpdate = true;
  }
  return { texture: tex, update(t, dt) { boost = Math.max(0, boost - dt * 0.8); draw(t); }, run() { boost = 1; } };
}

/* ---------- schermo del set: prima la copertina vera del sito, poi il video dello stesso sito che scorre ---------- */
export function workScreen(renderer) {
  const loader = new THREE.TextureLoader();
  const cache = new Map();
  const mat = new THREE.ShaderMaterial({
    uniforms: { uA: { value: null }, uB: { value: null }, uMix: { value: 1 }, uTime: { value: 0 }, uOn: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`
      uniform sampler2D uA; uniform sampler2D uB; uniform float uMix; uniform float uTime; uniform float uOn; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        // carrellata lenta: 6 % di zoom che respira
        vec2 uv = (vUv - 0.5) * (0.94 + 0.03 * sin(uTime * 0.25)) + 0.5;
        // passaggio a rumore tra un lavoro e il successivo
        float n = h(floor(vUv * vec2(64.0, 40.0)));
        float mx = uMix * 1.18 - 0.09;            // a fine corsa ogni tessera è passata del tutto
        float m = smoothstep(n - 0.08, n + 0.08, mx);
        vec3 a = texture2D(uA, uv).rgb, b = texture2D(uB, uv).rgb;
        vec3 c = mix(a, b, m);
        float edge = smoothstep(0.1, 0.0, abs(n - mx)) * (1.0 - step(0.999, uMix)) * step(0.001, uMix);
        c += edge * vec3(0.9);
        c *= 0.92 + 0.08 * sin(vUv.y * 900.0);
        gl_FragColor = vec4(c * uOn, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;
  mat.uniforms.uA.value = black; mat.uniforms.uB.value = black;
  const get = (url) => {
    if (!cache.has(url)) cache.set(url, new Promise((res) => loader.load(url, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); res(t); }, undefined, () => res(black))));
    return cache.get(url);
  };
  // un solo elemento video, riusato da un lavoro all'altro: parte quando la copertina è già sullo schermo
  const video = document.createElement('video');
  video.muted = true; video.loop = true; video.playsInline = true; video.preload = 'none';
  video.setAttribute('muted', ''); video.setAttribute('playsinline', '');
  const vtex = new THREE.VideoTexture(video); vtex.colorSpace = THREE.SRGBColorSpace;
  const st = { mix: 1 };
  let token = 0, last = black, want = false;
  return {
    material: mat,
    video,
    async show(item, gsap) {
      const my = ++token;
      const url = typeof item === 'string' ? item : item.cover;
      const t = await get(url);
      if (my !== token) return;
      // si esce sempre da un'immagine ferma (la copertina di prima), mai dal video che sta per cambiare
      mat.uniforms.uA.value = last === black ? t : last;
      mat.uniforms.uB.value = t; last = t;
      video.pause(); want = false;
      if (item.video) {
        video.src = item.video;
        const go = () => { video.removeEventListener('playing', go); if (my !== token) return; mat.uniforms.uB.value = vtex; };
        video.addEventListener('playing', go);
        want = true;
        video.play().catch(() => { /* autoplay negato: resta la copertina */ });
      }
      st.mix = 0; mat.uniforms.uMix.value = 0;
      gsap.killTweensOf(st);
      gsap.to(st, { mix: 1, duration: 0.9, ease: 'power2.inOut', onUpdate: () => { mat.uniforms.uMix.value = st.mix; } });
    },
    preload(urls) { urls.forEach(get); },
    // lontano dal set il video si ferma, tornando riparte
    play(on) { if (!want) return; if (on && video.paused) video.play().catch(() => {}); else if (!on && !video.paused) video.pause(); },
    update(t, on) { mat.uniforms.uTime.value = t; mat.uniforms.uOn.value += (on - mat.uniforms.uOn.value) * 0.08; },
  };
}

/* ---------- CRT del cabinato: video vero dei concept, pixelato, con righe e curvatura ---------- */
export function crtScreen() {
  const video = document.createElement('video');
  video.muted = true; video.loop = true; video.playsInline = true; video.preload = 'none'; video.crossOrigin = 'anonymous';
  video.setAttribute('muted', ''); video.setAttribute('playsinline', '');
  const vtex = new THREE.VideoTexture(video); vtex.colorSpace = THREE.SRGBColorSpace;
  const loader = new THREE.TextureLoader();
  const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTex: { value: black }, uTime: { value: 0 }, uOn: { value: 0 }, uGlitch: { value: 0 }, uRes: { value: new THREE.Vector2(160, 100) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`
      uniform sampler2D uTex; uniform float uTime; uniform float uOn; uniform float uGlitch; uniform vec2 uRes; varying vec2 vUv;
      float h(float x){ return fract(sin(x * 12.9898) * 43758.5453); }
      void main(){
        vec2 p = vUv * 2.0 - 1.0;
        p *= 1.0 + 0.08 * dot(p, p);            // curvatura del tubo
        vec2 uv = p * 0.5 + 0.5;
        if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
        float row = floor(uv.y * uRes.y);
        uv.x += (h(row + floor(uTime * 20.0)) - 0.5) * 0.06 * uGlitch;
        vec2 q = (floor(uv * uRes) + 0.5) / uRes;  // pixel grossi
        vec3 c = vec3(texture2D(uTex, q + vec2(0.003 * uGlitch, 0.0)).r, texture2D(uTex, q).g, texture2D(uTex, q - vec2(0.003 * uGlitch, 0.0)).b);
        c *= 0.7 + 0.3 * sin(uv.y * uRes.y * 6.2832);
        c *= 1.0 - 0.6 * dot(p * 0.7, p * 0.7);
        c += 0.03 * h(uv.x * 91.0 + uv.y * 37.0 + uTime);
        gl_FragColor = vec4(c * 1.25 * uOn, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const st = { g: 0 };
  let token = 0;
  return {
    material: mat,
    video,
    async show(item, gsap) {
      const my = ++token;
      st.g = 1; gsap.killTweensOf(st);
      gsap.to(st, { g: 0, duration: 0.7, ease: 'power2.out', onUpdate: () => { mat.uniforms.uGlitch.value = st.g; } });
      if (item.video) {
        video.src = item.video;
        try { await video.play(); } catch { /* autoplay negato: resta la copertina */ }
        if (my !== token) return;
        mat.uniforms.uTex.value = vtex;
      } else {
        video.pause(); video.removeAttribute('src'); video.load();
        loader.load(item.cover, (t) => { if (my !== token) return; t.colorSpace = THREE.SRGBColorSpace; mat.uniforms.uTex.value = t; });
      }
    },
    pause() { video.pause(); },
    resume() { if (video.src && video.paused) video.play().catch(() => {}); },
    update(t, on) { mat.uniforms.uTime.value = t; mat.uniforms.uOn.value += (on - mat.uniforms.uOn.value) * 0.08; },
  };
}

/* ---------- monitor della scrivania di montaggio (set video e podcast): la sigla Two Buttons che gira in loop ---------- */
// i due bottoni cadono e si premono, il nome si scrive, sotto scorre la forma d'onda della registrazione
export function identScreen() {
  const W = 600, H = 360;
  const cv = document.createElement('canvas'); cv.width = W * SCREEN.scale; cv.height = H * SCREEN.scale;
  const ctx = cv.getContext('2d'); ctx.scale(SCREEN.scale, SCREEN.scale);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = SCREEN.aniso;
  const LOOP = 7;
  const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
  const bounce = (x) => { x = Math.min(1, Math.max(0, x)); return 1 - Math.abs(Math.cos(x * Math.PI * 2.5)) * Math.pow(1 - x, 2.2); };
  const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
  function draw(t) {
    const u = t % LOOP;
    ctx.fillStyle = '#0c0d12'; ctx.fillRect(0, 0, W, H);
    // i due bottoni: cadono uno dopo l'altro, poi si premono a turno
    const cy = 138, R = 44;
    [[W / 2 - 58, COLORS.red, 0.1], [W / 2 + 58, COLORS.blue, 0.4]].forEach(([x, col, d], i) => {
      const k = bounce((u - d) / 1.1);
      const out = 1 - ease((u - (LOOP - 0.6)) / 0.5);
      const press = Math.max(0, Math.sin((u - 2.6 - i * 0.55) * 5.2)) * (u > 2.6 + i * 0.55 && u < 3.2 + i * 0.55 ? 1 : 0);
      const y = -80 + (cy + 80) * k;
      const r = R * (1 - press * 0.12) * out;
      if (r <= 0.5) return;
      ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.ellipse(x, cy + R + 10, r * 0.9 * k, 6 * k, 0, 0, 7); ctx.fill();
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.beginPath(); ctx.ellipse(x - r * 0.3, y - r * 0.36, r * 0.34, r * 0.2, -0.5, 0, 7); ctx.fill();
      if (press > 0.05) { ctx.strokeStyle = col; ctx.globalAlpha = 1 - press; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, r + 8 + press * 26, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
    });
    // il nome si scrive da sinistra
    const name = 'Two Buttons';
    const n = Math.floor(ease((u - 1.3) / 1.1) * name.length + 0.001);
    const fade = 1 - ease((u - (LOOP - 0.6)) / 0.5);
    ctx.font = `400 62px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    const full = ctx.measureText(name).width;
    ctx.textAlign = 'left'; ctx.fillStyle = `rgba(255,255,255,${fade})`;
    ctx.fillText(name.slice(0, n), W / 2 - full / 2, 258);
    if (n < name.length && u > 1.3 && Math.floor(u * 6) % 2) ctx.fillRect(W / 2 - full / 2 + ctx.measureText(name.slice(0, n)).width + 4, 212, 3, 48);
    // forma d'onda della registrazione e puntino REC
    const bars = 64, bw = (W - 80) / bars;
    for (let i = 0; i < bars; i++) {
      const a = 0.25 + 0.75 * Math.abs(Math.sin(t * 2.2 + i * 0.5) * Math.sin(t * 1.3 + i * 0.17)) * (0.5 + 0.5 * hash(i + Math.floor(t * 7)));
      const hgt = 4 + a * 30;
      ctx.fillStyle = i % 2 ? 'rgba(74,118,255,.9)' : 'rgba(255,255,255,.75)';
      ctx.fillRect(40 + i * bw, 316 - hgt / 2, bw - 2.5, hgt);
    }
    if (Math.floor(t * 1.6) % 2) { ctx.fillStyle = COLORS.red; ctx.beginPath(); ctx.arc(34, 30, 7, 0, 7); ctx.fill(); }
    const s = Math.floor(t) % 3600;
    ctx.font = '600 16px ui-monospace, Menlo, monospace'; ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.textAlign = 'left';
    ctx.fillText(`REC  ${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`, 50, 36);
    tex.needsUpdate = true;
  }
  draw(3.4);
  return { texture: tex, update(t) { draw(t); } };
}
