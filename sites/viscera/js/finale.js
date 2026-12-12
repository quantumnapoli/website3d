// VISCERA — finale: l'organismo raggiunge la forma definitiva, si dilata, si dissolve in particelle
// bioluminescenti che si ricompongono nel logo. Il logo è disegnato su un canvas (marchio + wordmark,
// gli stessi tracciati dell'intestazione) e campionato: ogni particella riceve un pixel come bersaglio.
// In verticale il marchio sta sopra il wordmark; in orizzontale gli sta accanto.
import * as THREE from 'three';
import { quality, rng, clamp01 } from '../_shared/engine/vol3/index.js';
import { finaleVertex, finaleFragment } from './shaders/particles.glsl.js';
import { MARK, WORD, WORD_W, WORD_H, MARK_W, MARK_H } from './brand.js';

/** Campiona il logo: restituisce punti [x, y] centrati, in unità dove la larghezza totale vale 1. */
function sampleLogo(stacked) {
  const cv = document.createElement('canvas');
  const W = stacked ? 1000 : 1400, H = stacked ? 560 : 300;
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
  const mark = new Path2D(MARK), word = new Path2D(WORD);
  const ms = 250 / MARK_H;
  let mx, my, wx, wy, ws, lw;
  if (stacked) {
    ws = (W - 40) / WORD_W; lw = 9 / ws * 1.3;
    mx = (W - MARK_W * ms) / 2; my = 10; wx = 20; wy = 250 + 10 + 110;
  } else {
    const wordH = 150; ws = wordH / WORD_H; lw = 9 / ws * 1.2;
    const total = MARK_W * ms + 120 + WORD_W * ws, x0 = (W - total) / 2;
    mx = x0; my = (H - 250) / 2; wx = x0 + MARK_W * ms + 120; wy = (H - wordH) / 2;
  }
  const pts = [];
  // il marchio è una campitura piena, le lettere sono tratti: campionato più rado, così la luce delle
  // particelle (additiva) resta uniforme tra marchio e parola e i nuclei non si chiudono nel bagliore
  const pass = (draw, step) => {
    g.clearRect(0, 0, W, H);
    draw();
    const img = g.getImageData(0, 0, W, H).data;
    for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) if (img[(y * W + x) * 4 + 3] > 128) pts.push(x, y);
  };
  pass(() => { g.save(); g.translate(mx, my); g.scale(ms, ms); g.fill(mark, 'evenodd'); g.restore(); }, 3);
  pass(() => { g.save(); g.translate(wx, wy); g.scale(ws, ws); g.lineWidth = lw; g.stroke(word); g.restore(); }, 2);
  let minX = W, maxX = 0, minY = H, maxY = 0;
  for (let i = 0; i < pts.length; i += 2) {
    const x = pts[i], y = pts[i + 1];
    if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
  }
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, span = maxX - minX || 1;
  const out = new Float32Array(pts.length);
  for (let i = 0; i < pts.length; i += 2) { out[i] = (pts[i] - cx) / span; out[i + 1] = -(pts[i + 1] - cy) / span; }
  cv.width = cv.height = 1;       // il canvas non serve più: si libera la sua memoria
  return out;
}

export async function create({ stage, dir }, { organism }) {
  const R = rng(97);
  const N = Math.round(40000 * quality.count);
  const target = new Float32Array(N * 3), seed = new Float32Array(N * 4), dummy = new Float32Array(N * 3);
  for (let i = 0; i < N * 4; i++) seed[i] = R();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(dummy, 3));
  geo.setAttribute('aTarget', new THREE.BufferAttribute(target, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));

  const debug = { progress: 0, particles: N, stacked: false, fit: 1 };
  let width = 12.6;                               // larghezza del logo nel mondo

  /** Assegna a ogni particella il suo punto del logo. Si rifà quando lo schermo passa da verticale a orizzontale. */
  function layout(stacked) {
    const T = rng(211);
    width = stacked ? 10.4 : 12.6;
    const logo = sampleLogo(stacked);
    const nl = logo.length / 2;
    for (let i = 0; i < N; i++) {
      if (T() < 0.88 && nl) {
        const k = Math.floor(T() * nl) * 2;
        target[i * 3] = (logo[k] + (T() - 0.5) * 0.0016) * width;
        target[i * 3 + 1] = (logo[k + 1] + (T() - 0.5) * 0.0016) * width;
        target[i * 3 + 2] = (T() - 0.5) * 0.22;
      } else {
        // pulviscolo: un alone largo e rado attorno al logo
        const a = T() * Math.PI * 2, rr = 5 + T() * T() * 16;
        target[i * 3] = Math.cos(a) * rr * 1.5; target[i * 3 + 1] = Math.sin(a) * rr * 0.6; target[i * 3 + 2] = -6 + T() * 9;
      }
    }
    geo.attributes.aTarget.needsUpdate = true;
    debug.stacked = stacked;
  }
  layout(stage.size.aspect < 0.8);
  stage.onResize((sz) => { const st = sz.aspect < 0.8; if (st !== debug.stacked) layout(st); });

  const U = {
    uCells: organism.uniforms.uCells, uCount: organism.uniforms.uCount,
    uProg: { value: 0 }, uTime: { value: 0 }, uScale: { value: 1000 }, uMotion: { value: 1 }, uFit: { value: 1 },
    // più particelle, meno luce ciascuna: il logo ha la stessa esposizione a ogni livello di qualità
    uGain: { value: Math.pow(Math.min(1.3, Math.max(0.5, 22000 / N)), 0.6) },
  };
  const points = new THREE.Points(geo, new THREE.ShaderMaterial({
    vertexShader: finaleVertex({ maxCells: organism.colony.N }), fragmentShader: finaleFragment, uniforms: U,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false,
  }));
  points.frustumCulled = false;
  const group = new THREE.Scene();
  group.add(points);
  group.visible = false;

  function update(p, t, dt, pointer, cam) {
    const x = dir.finaleState(p).x;
    // a metà battuta il logo è composto: la seconda metà è tutta per leggerlo e ricominciare
    const prog = clamp01((x - 0.03) / 0.47);
    group.visible = prog > 0;
    U.uProg.value = prog;
    U.uTime.value = t;
    U.uMotion.value = stage.motion < 1 ? 0.35 : 1;
    const tan = Math.tan((cam.fov * Math.PI) / 360);
    U.uScale.value = stage.size.ph / (2 * tan);
    // il logo non esce mai dal quadro, qualunque sia il rapporto dello schermo
    const visible = 2 * cam.position.length() * tan * stage.size.aspect;
    U.uFit.value = Math.min(1, (0.84 * visible) / width);
    debug.progress = +prog.toFixed(3);
    debug.fit = +U.uFit.value.toFixed(3);
  }

  return { name: 'finale', space: 'organism', material: null, group, update, debug };
}
