// Effetti dell'auto: fiamme dai quattro scarichi e fumo (scarico e gomme).
// Le fiamme sono coni additivi attaccati alla carrozzeria; il fumo è un insieme di sprite che restano
// nel mondo (la strada scorre, quindi scivolano indietro alla velocità dell'auto).
import * as THREE from 'three';

const flameVert = /* glsl */`
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const flameFrag = /* glsl */`
  uniform vec3 uCore, uEdge; uniform float uAlpha, uTime, uSeed;
  varying vec2 vUv;
  float hash(float n) { return fract(sin(n) * 43758.5453); }
  void main() {
    // vUv.y: 0 alla bocca dello scarico, 1 in punta; tremolio lungo la fiamma
    float y = vUv.y;
    float flick = 0.75 + 0.25 * sin(uTime * 63.0 + uSeed * 9.0 + y * 14.0);
    float body = (1.0 - y) * flick;
    vec3 col = mix(uCore, uEdge, smoothstep(0.05, 0.75, y));
    float a = body * uAlpha * (0.6 + 0.4 * hash(floor(uTime * 40.0) + uSeed));
    gl_FragColor = vec4(col * (1.2 + body), a);
  }`;

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function smokeTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  // tre macchie sovrapposte: bordi irregolari, meno "pallino"
  for (const [x, y, r, a] of [[64, 64, 60, 0.5], [50, 58, 38, 0.35], [78, 72, 34, 0.3]]) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  }
  return new THREE.CanvasTexture(c);
}

const COLORS = {
  pop: { core: new THREE.Color('#fff3c4'), edge: new THREE.Color('#ff5a1f') },
  // il boost brucia nei due colori del logo: blu all'interno, rosso in punta
  boost: { core: new THREE.Color('#d8e0ff'), edge: new THREE.Color('#2438d9') },
  boostAlt: { core: new THREE.Color('#ffd0d8'), edge: new THREE.Color('#ff304f') },
};

/** Fiamme: tips = posizioni locali (nel gruppo `parent`) delle bocche di scarico. */
export function createFlames(parent, tips) {
  const glowTex = glowTexture();
  const geo = new THREE.ConeGeometry(0.1, 1, 14, 1, true);
  geo.translate(0, 0.5, 0);            // base alla bocca (origine), punta verso +Y
  geo.rotateZ(Math.PI / 2);            // +Y diventa -X: la fiamma esce dietro l'auto
  // nel cono la UV y vale 0 alla base e 1 in punta, come si aspetta lo shader

  const items = tips.map((p, i) => {
    const mat = new THREE.ShaderMaterial({
      uniforms: { uCore: { value: new THREE.Color() }, uEdge: { value: new THREE.Color() }, uAlpha: { value: 0 }, uTime: { value: 0 }, uSeed: { value: i * 1.7 } },
      vertexShader: flameVert, fragmentShader: flameFrag,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    });
    const cone = new THREE.Mesh(geo, mat);
    cone.position.copy(p);
    cone.renderOrder = 3;
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ff7a3a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.position.copy(p).add(new THREE.Vector3(-0.08, 0, 0));
    glow.scale.setScalar(0.5);
    parent.add(cone, glow);
    return { cone, glow, mat, level: 0, kind: 'pop', len: 0.5 };
  });

  // luce della fiammata sulla strada e sul paraurti
  const light = new THREE.PointLight('#ff6a2a', 0, 6, 2);
  light.position.copy(tips[0]).setZ((tips[0].z + tips[tips.length - 1].z) / 2).add(new THREE.Vector3(-0.6, 0.1, 0));
  parent.add(light);

  const pending = [];
  return {
    /** Una fiammata da tutti gli scarichi dopo `delay` secondi. */
    burst(delay = 0, kind = 'pop', power = 1) { pending.push({ at: delay, kind, power }); },
    /** Fiamma continua (boost): level 0..1. */
    sustain(level, t) {
      if (level <= 0) return;
      items.forEach((it, i) => {
        const alt = (Math.floor(t * 9) + i) % 2 === 0;
        it.kind = alt ? 'boostAlt' : 'boost';
        it.level = Math.max(it.level, level * (0.75 + Math.random() * 0.25));
        it.len = 0.9 + level * 1.2;
      });
    },
    update(dt, t) {
      for (let k = pending.length - 1; k >= 0; k--) {
        pending[k].at -= dt;
        if (pending[k].at <= 0) {
          const { kind, power } = pending[k];
          items.forEach((it) => { if (Math.random() < 0.85) { it.level = power; it.kind = kind; it.len = 0.7 + Math.random() * 0.8 * power; } });
          pending.splice(k, 1);
        }
      }
      let max = 0, col = COLORS.pop.edge;
      items.forEach((it) => {
        const c = COLORS[it.kind];
        it.mat.uniforms.uCore.value.copy(c.core);
        it.mat.uniforms.uEdge.value.copy(c.edge);
        it.mat.uniforms.uAlpha.value = Math.min(1, it.level * 1.3);
        it.mat.uniforms.uTime.value = t;
        const l = it.len * (0.85 + Math.random() * 0.3) * Math.max(0.05, it.level);
        it.cone.scale.set(l, 0.7 + it.level * 0.6, 0.7 + it.level * 0.6);
        it.cone.visible = it.level > 0.01;
        it.glow.material.color.copy(c.edge);
        it.glow.material.opacity = it.level * 0.9;
        it.glow.scale.setScalar(0.45 + it.level * 0.8);
        if (it.level > max) { max = it.level; col = c.edge; }
        it.level = Math.max(0, it.level - dt * (it.kind === 'pop' ? 6 : 5));
      });
      light.color.copy(col);
      light.intensity = max * 9;
    },
  };
}

/** Fumo: pool di sprite riciclati. */
export function createSmoke(scene, count = 70) {
  const tex = smokeTexture();
  const pool = [];
  for (let i = 0; i < count; i++) {
    const m = new THREE.SpriteMaterial({ map: tex, color: '#c9ccd6', transparent: true, opacity: 0, depthWrite: false });
    const s = new THREE.Sprite(m);
    s.visible = false;
    scene.add(s);
    pool.push({ s, life: 0, max: 1, vel: new THREE.Vector3(), grow: 1, alpha: 0.4 });
  }
  let next = 0;
  return {
    emit(pos, { vel = [0, 0.3, 0], size = 0.3, grow = 1.5, life = 1.4, alpha = 0.35, color = '#c9ccd6' } = {}) {
      const p = pool[next]; next = (next + 1) % count;
      p.s.position.copy(pos);
      p.vel.set(vel[0] + (Math.random() - 0.5) * 0.4, vel[1] + Math.random() * 0.2, vel[2] + (Math.random() - 0.5) * 0.4);
      p.s.scale.setScalar(size);
      p.s.material.color.set(color);
      p.s.material.rotation = Math.random() * Math.PI * 2;
      p.life = p.max = life * (0.8 + Math.random() * 0.4);
      p.grow = grow; p.alpha = alpha;
      p.s.visible = true;
    },
    /** worldSpeed: unità al secondo con cui la strada scorre verso -X. */
    update(dt, worldSpeed) {
      for (const p of pool) {
        if (p.life <= 0) continue;
        p.life -= dt;
        if (p.life <= 0) { p.s.visible = false; continue; }
        const k = p.life / p.max;
        p.s.position.addScaledVector(p.vel, dt);
        p.s.position.x -= worldSpeed * dt;
        p.vel.multiplyScalar(1 - dt * 0.8);
        p.s.scale.multiplyScalar(1 + p.grow * dt);
        p.s.material.opacity = p.alpha * Math.min(1, (1 - k) * 6) * k;
      }
    },
  };
}

/** Aloni dei fari e dei fanali: sprite additivi sulle lampade, visibili solo se non coperti dalla carrozzeria. */
export function createLampGlows(parent, lamps) {
  const tex = glowTexture();
  const items = lamps.map((l) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: tex, color: l.color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    }));
    s.position.copy(l.pos); s.scale.setScalar(l.size); s.renderOrder = 4;
    parent.add(s);
    return { s, base: l.size, kind: l.kind };
  });
  return {
    /** head, tail: 0..1 */
    update(head, tail) {
      for (const it of items) {
        const v = it.kind === 'head' ? head : tail;
        it.s.material.opacity = Math.min(1, v);
        it.s.scale.setScalar(it.base * (0.85 + 0.3 * v));
      }
    },
  };
}
