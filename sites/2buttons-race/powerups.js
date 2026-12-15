// Power-up lungo la pista: cubi luminosi da raccogliere, un oggetto alla volta per pilota. Undici oggetti, con nomi
// presi dal mestiere di un'agenzia web (Firewall, Hotfix, Bug bomb, Lag spike…) e una riga che dice cosa fanno.
// Ogni browser decide solo per le proprie auto: online i colpi subiti li calcola il browser di chi li subisce.
import * as THREE from 'three';
import { pointAt } from './track-data.js';
import { crashKick } from './car-sim.js';
import { radialTexture } from './track.js';

export const ITEMS = {
  turbo: { name: 'Turbo', desc: 'A huge burst of speed', icon: '⚡', color: '#ffcf5a', w: 16 },
  nitro: { name: 'Nitro x3', desc: 'Three short boosts, one per press', icon: '🔥', color: '#ff8a2a', w: 10 },
  missile: { name: 'Missile', desc: 'Homes in on the car ahead', icon: '🚀', color: '#ff304f', w: 12 },
  shield: { name: 'Firewall', desc: 'Blocks every hit for 8 s', icon: '🛡', color: '#5ad1ff', w: 10 },
  oil: { name: 'Oil slick', desc: 'Drops behind you: rivals spin', icon: '💧', color: '#9a7b4f', w: 7 },
  mine: { name: 'Bug bomb', desc: 'A mine behind you: boom', icon: '💣', color: '#ff5a2a', w: 9 },
  magnet: { name: 'Magnet', desc: 'Pulls in nearby item boxes', icon: '🧲', color: '#b07bff', w: 7 },
  jump: { name: 'Jump', desc: 'Leap over traffic and holes', icon: '⤴', color: '#7cf29a', w: 9 },
  hotfix: { name: 'Hotfix', desc: 'Repairs your car instantly', icon: '🔧', color: '#2fd18c', w: 8 },
  ghost: { name: 'Ghost mode', desc: 'Drive through cars for 6 s', icon: '👻', color: '#c9d4ff', w: 7 },
  lag: { name: 'Lag spike', desc: 'Your rival slows down for 3 s', icon: '📡', color: '#ffd84a', w: 8 },
};
const ROWS = [130, 470, 940, 1370];      // s delle file di cubi (lontano da rampa e box)
const LATS = [-4, 0, 4];
const RESPAWN = 5;

function pickItem(leader, damage = 0, last = '') {
  // chi è in testa trova meno armi e più trappole, chi è rovinato trova più Hotfix; mai lo stesso oggetto due volte di fila
  const w = Object.entries(ITEMS).map(([k, v]) => [k, k === last ? 0 : v.w
    * (leader && (k === 'missile' || k === 'lag') ? 0.4 : 1) * (leader && (k === 'oil' || k === 'mine') ? 1.5 : 1)
    * (k === 'hotfix' ? (damage > 0.3 ? 3 : 0.3) : 1)]);
  let r = Math.random() * w.reduce((a, [, x]) => a + x, 0);
  for (const [k, x] of w) { r -= x; if (r <= 0) return k; }
  return 'turbo';
}

function boxTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 256, 256);
  g.addColorStop(0, '#2438d9'); g.addColorStop(1, '#ff304f');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  x.strokeStyle = 'rgba(255,255,255,0.9)'; x.lineWidth = 14; x.strokeRect(10, 10, 236, 236);
  x.fillStyle = '#ffffff'; x.font = '700 150px Gatega, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('?', 128, 140);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createPowerups(scene, T, { smoke, onEvent = () => {} }) {
  const L = T.length;
  const group = new THREE.Group();
  scene.add(group);
  const glowTex = radialTexture();
  const p = {};
  const sdiff = (a, b) => { let d = a - b; if (d > L / 2) d -= L; if (d < -L / 2) d += L; return d; };

  // ---- cubi ----------------------------------------------------------------------------------
  const boxGeo = new THREE.BoxGeometry(1.3, 1.3, 1.3);
  const boxMat = new THREE.MeshStandardMaterial({ map: boxTexture(), emissiveMap: null, emissive: '#3a3f9e', emissiveIntensity: 0.6, roughness: 0.3, metalness: 0.2, transparent: true, opacity: 0.92 });
  const boxes = [];
  ROWS.forEach((s, r) => LATS.forEach((lat, k) => {
    pointAt(T, s, lat, p);
    const m = new THREE.Mesh(boxGeo, boxMat);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#8a6dff', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.scale.setScalar(4);
    const holder = new THREE.Group(); holder.add(m, glow);
    holder.position.set(p.x, 1.2, p.z);
    group.add(holder);
    boxes.push({ s, lat, home: holder.position.clone(), obj: holder, mesh: m, off: 0, phase: r * 1.7 + k, pull: null });
  }));

  // ---- missili, chiazze d'olio, scudi, esplosioni --------------------------------------------
  const missiles = [], oils = [], booms = [];
  const missileGeo = new THREE.CylinderGeometry(0.16, 0.22, 1.5, 10); missileGeo.rotateZ(Math.PI / 2);
  const missileMat = new THREE.MeshStandardMaterial({ color: '#f3f2ee', metalness: 0.6, roughness: 0.3, emissive: '#ff304f', emissiveIntensity: 0.4 });
  const oilTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(128, 128, 10, 128, 128, 124);
    g.addColorStop(0, 'rgba(8,8,10,0.95)'); g.addColorStop(0.7, 'rgba(14,12,18,0.85)'); g.addColorStop(1, 'rgba(14,12,18,0)');
    x.fillStyle = g; x.beginPath(); x.arc(128, 128, 124, 0, Math.PI * 2); x.fill();
    // riflessi iridescenti
    for (const [c2, r] of [['rgba(255,48,79,0.35)', 70], ['rgba(36,56,217,0.35)', 50], ['rgba(90,209,255,0.25)', 30]]) {
      x.strokeStyle = c2; x.lineWidth = 6; x.beginPath(); x.arc(128 + Math.random() * 20, 128, r, 0.3, 2.4); x.stroke();
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const shieldMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uT: { value: 0 }, uA: { value: 1 } },
    vertexShader: /* glsl */`varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); vP = position; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: /* glsl */`uniform float uT; uniform float uA; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 2.2); float hex = 0.5 + 0.5*sin(vP.x*9.0+uT*3.0)*sin(vP.y*9.0-uT*2.0)*sin(vP.z*9.0);
        vec3 c = mix(vec3(0.14,0.22,0.85), vec3(0.35,0.82,1.0), f); gl_FragColor = vec4(c, (f*0.9 + hex*0.08) * uA); }`,
  });
  const shieldGeo = new THREE.SphereGeometry(1, 32, 16);
  const shields = new Map();   // player → mesh

  function boom(pos, big = 1) {
    const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ffb347', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    fl.position.copy(pos); fl.scale.setScalar(2);
    scene.add(fl);
    booms.push({ fl, t: 0, big });
    for (let k = 0; k < 10; k++) smoke.emit(pos, { size: 1.2 * big, grow: 2.5, life: 1.6, alpha: 0.35, color: k % 2 ? '#3a3a40' : '#6b6b72', vel: [(Math.random() - 0.5) * 6, 2 + Math.random() * 3, (Math.random() - 0.5) * 6] });
  }

  // ---- uso dell'oggetto ----------------------------------------------------------------------
  function use(pl, players, remote = null) {
    const c = pl.sim;
    const item = remote ? remote.item : pl.item;
    if (!item) return null;
    if (!remote) {
      // nitro: tre colpi, l'oggetto resta in mano finché non sono finiti
      if (item === 'nitro') { pl.nitroLeft = (pl.nitroLeft || 3) - 1; if (pl.nitroLeft <= 0) { pl.item = null; pl.nitroLeft = 0; } }
      else pl.item = null;
    }
    if (item === 'turbo') { c.turboT = 1.6; c.events.push('pop'); onEvent({ type: 'turbo', p: pl }); }
    if (item === 'nitro') { c.turboT = Math.max(c.turboT, 0.7); c.events.push('pop'); onEvent({ type: 'turbo', p: pl }); }
    if (item === 'jump' && !c.air && c.wreckT <= 0) { c.air = true; c.y += 0.1; c.vy = 9.5; c.rollV = 0; onEvent({ type: 'jump', p: pl }); }
    if (item === 'hotfix') { c.damage = 0; if (c.wheelOff) { c.wheelOff = ''; c.wheelT = 0; } c.events.push('repaired'); if (pl.vis) pl.vis.repair(1); onEvent({ type: 'hotfix', p: pl }); }
    if (item === 'ghost') { c.ghost = 6; onEvent({ type: 'ghost', p: pl }); }
    if (item === 'lag') {
      // colpisce tutti gli avversari (online il colpo lo applica il browser di chi lo subisce)
      for (const o of players) if (o !== pl) { if (o.sim.shield > 0) onEvent({ type: 'blocked', p: o }); else { if (o.kind !== 'remote') o.sim.slowT = 3; onEvent({ type: 'lag', p: o, from: pl }); } }
    }
    if (item === 'mine') {
      const s = remote ? remote.s : c.s - 5, lat = remote ? remote.lat : c.lat;
      dropMine(s, lat, pl);
    }
    if (item === 'shield') { c.shield = 8; onEvent({ type: 'shield', p: pl }); }
    if (item === 'magnet') { c.magnet = 6; onEvent({ type: 'magnet', p: pl }); }
    if (item === 'oil') {
      const s = remote ? remote.s : c.s - 4, lat = remote ? remote.lat : c.lat;
      dropOil(s, lat, pl);
    }
    if (item === 'missile') {
      // bersaglio: l'auto subito davanti (entro 400 m), altrimenti il missile va dritto e scoppia
      let target = remote ? (remote.target >= 0 ? players[remote.target] : null) : null;
      if (!remote) {
        let best = 400;
        for (const o of players) {
          if (o === pl) continue;
          const d = (o.progress ?? 0) - (pl.progress ?? 0);
          const ds = sdiff(o.sim.s, c.s);
          if (d > 0 && ds > 0 && ds < best) { best = ds; target = o; }
        }
      }
      const m = new THREE.Mesh(missileGeo, missileMat);
      const trail = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ff7a2f', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      trail.scale.setScalar(1.6); m.add(trail); trail.position.x = -0.9;
      scene.add(m);
      missiles.push({ owner: pl, target, s: remote ? remote.s : c.s + 2.5, lat: remote ? remote.lat : c.lat, v: Math.max(30, c.v) + 38, life: 7, mesh: m });
      onEvent({ type: 'missile', p: pl, target });
    }
    return { item, s: item === 'missile' ? c.s + 2.5 : item === 'mine' ? c.s - 5 : c.s - 4, lat: c.lat, target: item === 'missile' ? players.indexOf(missiles[missiles.length - 1].target) : -1 };
  }

  function dropOil(s, lat, owner) {
    pointAt(T, s, lat, p);
    const m = new THREE.Mesh(new THREE.CircleGeometry(2.4, 28), new THREE.MeshBasicMaterial({ map: oilTex, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(p.x, 0.04, p.z);
    m.scale.setScalar(0.2);
    scene.add(m);
    oils.push({ s, lat, owner, life: 22, grace: 1.2, mesh: m, hit: new Map() });
    onEvent({ type: 'oil', p: owner });
  }

  const mines = [];
  const mineGeo = new THREE.SphereGeometry(0.5, 16, 10);
  const mineMat = new THREE.MeshStandardMaterial({ color: '#1b1c22', metalness: 0.7, roughness: 0.3, emissive: '#ff304f', emissiveIntensity: 0 });
  function dropMine(s, lat, owner) {
    pointAt(T, s, lat, p);
    const m = new THREE.Mesh(mineGeo, mineMat);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ff304f', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.scale.setScalar(2.2); m.add(glow);
    m.position.set(p.x, 0.45, p.z);
    scene.add(m);
    mines.push({ s, lat, owner, life: 30, grace: 1.2, mesh: m, glow });
    onEvent({ type: 'mine', p: owner });
  }

  function hitCar(o, kind) {
    const c = o.sim;
    if (c.shield > 0) { onEvent({ type: 'blocked', p: o }); return; }
    if (c.ghost > 0 || c.wreckT > 0) return;
    if (o.kind === 'remote') return;   // lo decide il suo browser
    if (kind === 'mine') {
      // la mina lancia l'auto in aria: se atterra storta è distrutta
      crashKick(c, 0.9, Math.random() < 0.5 ? 1 : -1);
      c.vy = Math.max(c.vy, 9); c.v *= 0.5;
      c.impact = { x: 0, y: 0.2, z: 0, str: 1 };
      c.damage = Math.min(1, c.damage + 0.3);
    } else if (kind === 'missile') {
      crashKick(c, 0.8, Math.random() < 0.5 ? 1 : -1);
      c.v *= 0.45;
      c.impact = { x: -1.8, y: 0.7, z: (Math.random() - 0.5) * 1.4, str: 1 };
    } else {
      c.spinV += (Math.random() < 0.5 ? 1 : -1) * (5 + Math.random() * 2);
      c.v *= 0.82;
    }
    onEvent({ type: 'hit', p: o, kind });
  }

  const tmp = new THREE.Vector3();
  return {
    group,
    use,
    boom,
    /** chiazza o missile arrivati dalla rete (online) */
    remote(pl, players, msg) { use(pl, players, msg); },
    reset() {
      boxes.forEach((b) => { b.off = 0; b.pull = null; b.obj.position.copy(b.home); b.obj.visible = true; });
      missiles.splice(0).forEach((m) => scene.remove(m.mesh));
      mines.splice(0).forEach((m) => scene.remove(m.mesh));
      oils.splice(0).forEach((o) => scene.remove(o.mesh));
    },
    update(dt, t, players, { racing }) {
      // cubi: girano e galleggiano; si raccolgono passandoci sopra
      for (const b of boxes) {
        if (b.off > 0) { b.off -= dt; if (b.off <= 0) { b.obj.visible = true; b.obj.position.copy(b.home); b.obj.scale.setScalar(0.01); } continue; }
        b.obj.scale.setScalar(Math.min(1, b.obj.scale.x + dt * 3));
        b.mesh.rotation.y += dt * 1.6; b.mesh.rotation.x = Math.sin(t * 1.3 + b.phase) * 0.4;
        if (!b.pull) b.obj.position.y = b.home.y + Math.sin(t * 2 + b.phase) * 0.25;
        if (!racing) continue;
        for (const pl of players) {
          if (pl.kind === 'remote' || !pl.vis) continue;
          const c = pl.sim;
          // magnete: i cubi entro 30 m volano verso l'auto
          const dx = b.obj.position.x - c.x, dz = b.obj.position.z - c.z, d = Math.hypot(dx, dz);
          if (c.magnet > 0 && d < 30 && !b.pull) b.pull = pl;
          if (b.pull === pl) {
            b.obj.position.x -= dx * Math.min(1, dt * 6); b.obj.position.z -= dz * Math.min(1, dt * 6);
            b.obj.position.y += (1 - b.obj.position.y) * Math.min(1, dt * 6);
          }
          if (d < 2.4 && Math.abs(c.y - 0) < 3) {
            b.off = RESPAWN; b.obj.visible = false; b.pull = null;
            if (!pl.item) { pl.item = pickItem(pl.pos === 1, c.damage, pl.lastItem); pl.lastItem = pl.item; onEvent({ type: 'pickup', p: pl, item: pl.item }); }
            else { c.turboT = Math.max(c.turboT || 0, 0.5); }   // con l'oggetto già in mano: piccola spinta
            break;
          }
        }
      }
      // scudi e magneti a tempo
      for (const pl of players) {
        const c = pl.sim;
        if (c.shield > 0 && pl.kind !== 'remote') c.shield -= dt;
        if (c.magnet > 0) c.magnet -= dt;
        if (c.ghost > 0 && pl.kind !== 'remote') c.ghost -= dt;
        let sh = shields.get(pl);
        if (c.shield > 0 && pl.vis) {
          if (!sh) { sh = new THREE.Mesh(shieldGeo, shieldMat); sh.scale.set(3.1, 1.6, 1.9); sh.position.y = 0.75; shields.set(pl, sh); }
          if (sh.parent !== pl.vis.group) pl.vis.group.add(sh);
          sh.visible = true;
          shieldMat.uniforms.uT.value = t;
          shieldMat.uniforms.uA.value = c.shield < 1.5 ? 0.5 + 0.5 * Math.sin(t * 20) : 1;
        } else if (sh) sh.visible = false;
      }
      // missili: seguono la pista e stringono sul bersaglio
      for (let i = missiles.length - 1; i >= 0; i--) {
        const m = missiles[i];
        m.life -= dt;
        m.s += m.v * dt;
        if (m.target) {
          const tc = m.target.sim;
          m.lat += (tc.lat - m.lat) * Math.min(1, dt * 3);
          const ds = sdiff(tc.s, m.s);
          // test "a spazzata": a frame lenti il missile può scavalcare il bersaglio fra un passo e l'altro
          const crossed = m.prevDs !== undefined && m.prevDs > 0 && ds <= 0 && ds > -12;
          m.prevDs = ds;
          if ((Math.abs(ds) < 2.6 || crossed) && Math.abs(tc.lat - m.lat) < 2.4) {
            pointAt(T, m.s, m.lat, p); boom(tmp.set(p.x, 1, p.z), 1.2);
            hitCar(m.target, 'missile');
            scene.remove(m.mesh); missiles.splice(i, 1); continue;
          }
        }
        pointAt(T, m.s, m.lat, p);
        m.mesh.position.set(p.x, 1 + Math.sin(m.life * 30) * 0.03, p.z);
        m.mesh.rotation.y = Math.atan2(-p.tz, p.tx);
        if (Math.random() < 0.7) smoke.emit(m.mesh.position, { size: 0.4, grow: 2, life: 0.9, alpha: 0.25, color: '#9a9aa2', vel: [0, 0.3, 0] });
        if (m.life <= 0) { boom(m.mesh.position.clone(), 0.8); scene.remove(m.mesh); missiles.splice(i, 1); }
      }
      // olio: chi ci passa sopra sbanda (una volta per chiazza)
      for (let i = oils.length - 1; i >= 0; i--) {
        const o = oils[i];
        o.life -= dt; o.grace -= dt;
        o.mesh.scale.setScalar(Math.min(1, o.mesh.scale.x + dt * 3));
        if (o.life < 2) o.mesh.material.opacity = o.life / 2;
        if (o.life <= 0) { scene.remove(o.mesh); oils.splice(i, 1); continue; }
        for (const pl of players) {
          if (pl === o.owner && o.grace > 0) continue;
          const c = pl.sim;
          if (c.air || (o.hit.get(pl) || 0) > t) continue;
          if (Math.abs(sdiff(c.s, o.s)) < 2.6 + Math.abs(c.v) * dt && Math.abs(c.lat - o.lat) < 2.4) { o.hit.set(pl, t + 2); hitCar(pl, 'oil'); }
        }
      }
      // mine: lampeggiano, scoppiano quando un'auto ci passa sopra
      for (let i = mines.length - 1; i >= 0; i--) {
        const m = mines[i];
        m.life -= dt; m.grace -= dt;
        const blink = Math.sin(t * 12) > 0 ? 1 : 0.2;
        m.glow.material.opacity = blink; mineMat.emissiveIntensity = blink * 1.5;
        let gone = m.life <= 0;
        for (const pl of players) {
          if ((pl === m.owner && m.grace > 0) || gone) continue;
          const c = pl.sim;
          if (c.air && c.y > 1.2) continue;
          if (Math.abs(sdiff(c.s, m.s)) < 2.4 + Math.abs(c.v) * dt && Math.abs(c.lat - m.lat) < 2.2) { boom(m.mesh.position.clone(), 1.5); hitCar(pl, 'mine'); gone = true; }
        }
        if (gone) { scene.remove(m.mesh); mines.splice(i, 1); }
      }
      // esplosioni
      for (let i = booms.length - 1; i >= 0; i--) {
        const b = booms[i];
        b.t += dt;
        const k = b.t / 0.5;
        b.fl.scale.setScalar((2 + k * 10) * b.big);
        b.fl.material.opacity = Math.max(0, 1 - k);
        if (k >= 1) { scene.remove(b.fl); booms.splice(i, 1); }
      }
    },
  };
}
