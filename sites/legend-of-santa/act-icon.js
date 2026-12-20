// Atto III · L'icona: uno studio di illustratore, fogli che volano, e la figura che si costruisce pezzo per pezzo.
import * as THREE from 'three';
import { V, rng, smooth, lerp, ease, glowSprite } from './world.js';
import { buildSanta, makeAssembler, buildLightSanta } from './santa.js';

const O = V(300, 0, 0); // lo studio è in un altro punto del mondo: ci si arriva attraverso la luce

/** Fogli disegnati a mano: colonne di righe, incisioni, schizzi della figura. Nessun testo leggibile. */
function paperTexture(kind, seed) {
  const r = rng(seed);
  const c = document.createElement('canvas');
  c.width = 256; c.height = 340;
  const g = c.getContext('2d');
  const base = ['#efe3c8', '#e8d8b6', '#f3ead6', '#e2cfa8'][kind % 4];
  g.fillStyle = base; g.fillRect(0, 0, 256, 340);
  // macchie del tempo
  for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(120,80,30,${0.03 + r() * 0.05})`; g.beginPath(); g.arc(r() * 256, r() * 340, 10 + r() * 60, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(60,40,25,.75)';
  g.fillStyle = 'rgba(60,40,25,.55)';
  if (kind === 0 || kind === 3) {
    // pagina di giornale: colonne di righe grigie
    g.fillRect(18, 18, 220, 22);
    for (let col = 0; col < 3; col++) for (let y = 56; y < 320; y += 7) { const w = 62 - r() * 12; g.fillRect(18 + col * 76, y, w, 3); }
  }
  if (kind === 1 || kind === 3) {
    // incisione: figura con barba e cappotto, a tratteggio
    const cx = kind === 3 ? 180 : 128, cy = kind === 3 ? 200 : 170, s = kind === 3 ? 0.55 : 1;
    g.save(); g.translate(cx, cy); g.scale(s, s);
    g.fillStyle = 'rgba(70,40,25,.85)';
    g.beginPath(); g.moveTo(-60, 120); g.quadraticCurveTo(-70, 10, -30, -30); g.lineTo(30, -30); g.quadraticCurveTo(70, 10, 60, 120); g.closePath(); g.fill();
    g.fillStyle = base; g.beginPath(); g.arc(0, -55, 26, 0, 7); g.fill();
    g.strokeStyle = 'rgba(70,40,25,.9)'; g.lineWidth = 2; g.beginPath(); g.arc(0, -55, 26, 0, 7); g.stroke();
    g.fillStyle = 'rgba(240,235,220,1)'; g.beginPath(); g.moveTo(-24, -45); g.quadraticCurveTo(0, 20, 24, -45); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-28, -70); g.lineTo(0, -120); g.lineTo(30, -72); g.closePath(); g.fillStyle = 'rgba(70,40,25,.85)'; g.fill();
    g.strokeStyle = 'rgba(240,230,210,.5)'; g.lineWidth = 1;
    for (let y = -20; y < 120; y += 5) { g.beginPath(); g.moveTo(-60, y); g.lineTo(60, y + 8); g.stroke(); }
    g.restore();
  }
  if (kind === 2) {
    // schizzo a matita: cerchi di costruzione e linee
    g.strokeStyle = 'rgba(50,40,35,.55)'; g.lineWidth = 1.2;
    for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(128 + (r() - 0.5) * 20, 90 + i * 22, 30 + i * 6, 14 + i * 3, 0, 0, 7); g.stroke(); }
    for (let i = 0; i < 30; i++) { g.beginPath(); const x = 40 + r() * 180, y = 40 + r() * 270; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 60, y + (r() - 0.5) * 60); g.stroke(); }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function buildIcon(ctx) {
  const group = new THREE.Group();
  group.position.copy(O);
  const r = rng(303);

  // la stanza
  const wall = new THREE.MeshStandardMaterial({ color: 0x2a2019, roughness: 0.95 });
  const room = new THREE.Mesh(new THREE.BoxGeometry(24, 12, 24), new THREE.MeshStandardMaterial({ color: 0x1d1612, roughness: 1, side: THREE.BackSide }));
  room.position.y = 6; group.add(room);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), new THREE.MeshStandardMaterial({ color: 0x2c2018, roughness: 0.7 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = 0.01; group.add(floor);
  // una finestra alta con la luce della luna
  const win = new THREE.Mesh(new THREE.PlaneGeometry(3, 5), new THREE.MeshBasicMaterial({ color: 0x31467a }));
  win.position.set(-5, 6.5, -11.95); group.add(win);
  const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.12, 5, 0.1), wall); mullion.position.set(-5, 6.5, -11.9); group.add(mullion);
  const mull2 = new THREE.Mesh(new THREE.BoxGeometry(3, 0.12, 0.1), wall); mull2.position.set(-5, 7.2, -11.9); group.add(mull2);
  // tavolo da disegno con la lampada
  const desk = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 2), new THREE.MeshStandardMaterial({ color: 0x5a3a24, roughness: 0.6 }));
  desk.position.set(4.2, 1.5, -2.5); desk.rotation.x = -0.25; desk.rotation.y = -0.4; group.add(desk);
  for (const [x, z] of [[-1.5, -0.8], [1.5, -0.8], [-1.5, 0.8], [1.5, 0.8]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.5, 0.1), new THREE.MeshStandardMaterial({ color: 0x3d281a })); leg.position.set(x, -0.75, z); desk.add(leg);
  }
  const lampGlow = glowSprite(0xffb35c, 2.4, 0.8); lampGlow.position.set(5, 3.2, -2.8); group.add(lampGlow);
  const lamp = new THREE.PointLight(0xffa553, 30, 16, 1.6); lamp.position.set(5, 3.2, -2.6); group.add(lamp);
  const spot = new THREE.SpotLight(0xfff0d8, 0, 18, 0.45, 0.6, 1.2); spot.position.set(0, 9, 3); spot.target.position.set(0, 1, 0); group.add(spot, spot.target);

  // fogli sospesi
  const tex = [0, 1, 2, 3, 1, 0].map((k, i) => paperTexture(k, 40 + i));
  const sheets = [];
  const N = ctx.mobile ? 34 : 64;
  for (let i = 0; i < N; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1), new THREE.MeshStandardMaterial({ map: tex[i % tex.length], roughness: 0.9, side: THREE.DoubleSide }));
    const a = r() * Math.PI * 2, d = 1.8 + r() * 6;
    const home = V(Math.cos(a) * d, 0.6 + r() * 5.5, Math.sin(a) * d - 1);
    m.position.copy(home);
    m.rotation.set((r() - 0.5) * 1.2, r() * 6, (r() - 0.5) * 0.8);
    m.scale.setScalar(0.8 + r() * 0.9);
    m.userData = { home, push: V(), phase: r() * 10, spin: (r() - 0.5) * 0.4 };
    group.add(m);
    sheets.push(m);
  }

  // la figura: due varianti per la prova del personaggio
  const fig = buildSanta();
  fig.root.position.set(0, 0, -1);
  fig.root.scale.setScalar(1.55);
  const assemble = makeAssembler(fig.parts);
  const light = buildLightSanta(buildSanta().parts, ctx.mobile ? 4500 : 9000);
  light.points.position.copy(fig.root.position);
  light.points.scale.copy(fig.root.scale);
  group.add(fig.root, light.points);
  // piedistallo
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.25, 0.25, 48), new THREE.MeshStandardMaterial({ color: 0x3a2a20, roughness: 0.5 }));
  ped.position.set(0, 0.12, -1); group.add(ped);

  const ray = new THREE.Raycaster();
  const v2 = new THREE.Vector2();
  const hit = V();
  const plane = new THREE.Plane();

  return {
    group,
    visibleIn(act, t) { return act === 2 || (act === 3 && t < 0.02); },
    update(t, dt, time, pointer) {
      const lightMode = ctx.variant === 'light';
      fig.root.visible = !lightMode;
      light.points.visible = lightMode;
      const build = smooth(0.14, 0.82, t);
      assemble(build);
      light.uniforms.uForm.value = build;
      light.uniforms.uTime.value = time;
      fig.root.rotation.y = lerp(-0.9, 0.35, ease(smooth(0.1, 0.95, t))) + Math.sin(time * 0.4) * 0.05;
      light.points.rotation.y = fig.root.rotation.y;
      // il fascio di luce sulla figura si accende quando arriva il rosso
      spot.intensity = smooth(0.4, 0.7, t) * 120;
      lamp.intensity = 30 + Math.sin(time * 6) * 1.5;
      // fogli: galleggiano, girano lentamente, si scostano dal puntatore
      v2.set(pointer.x, pointer.y);
      ray.setFromCamera(v2, ctx.camera);
      ctx.camera.getWorldDirection(hit);
      plane.setFromNormalAndCoplanarPoint(hit.negate(), V(O.x, 2.5, O.z - 1));
      const hasHit = ray.ray.intersectPlane(plane, hit);
      const swirl = smooth(0.8, 1, t);
      const clearK = smooth(0.1, 0.3, t) * (1 - smooth(0.84, 0.9, t));
      const fp = V(O.x, 1.8, O.z - 1);
      const sightDir = ctx.camera.position.clone().sub(fp); const sightLen = sightDir.length(); sightDir.normalize();
      for (const s of sheets) {
        const u = s.userData;
        const p = u.home.clone();
        p.y += Math.sin(time * 0.6 + u.phase) * 0.25;
        const ang = time * 0.05 + swirl * 2;
        const x = p.x * Math.cos(ang) - p.z * Math.sin(ang), z = p.x * Math.sin(ang) + p.z * Math.cos(ang);
        p.x = x; p.z = z;
        // largo alla figura: i fogli si scostano dalla linea di vista camera → figura (tranne nel tuffo finale)
        if (clearK > 0) {
          const wp = p.clone().add(O);
          const proj = Math.max(0, Math.min(1, wp.clone().sub(fp).dot(sightDir) / sightLen));
          const near = fp.clone().addScaledVector(sightDir, proj * sightLen);
          const off = wp.clone().sub(near); const dd = off.length();
          const R = 1.9;
          if (dd < R && proj > 0.02) {
            if (dd < 1e-3) off.set(1, 0, 0);
            p.addScaledVector(off.normalize(), (R - dd) * clearK);
          }
        }
        if (hasHit) {
          const wp = p.clone().add(O);
          const d = wp.distanceTo(hit);
          if (d < 2.2) u.push.add(wp.sub(hit).normalize().multiplyScalar((2.2 - d) * 0.06));
        }
        u.push.multiplyScalar(0.94);
        s.position.copy(p).add(u.push);
        s.rotation.y += dt * u.spin;
        s.rotation.z = Math.sin(time * 0.5 + u.phase) * 0.3;
      }
      const g = ctx.guide;
      g.visible = t < 0.12;
      g.pos.set(O.x, 2.6, O.z + 3 - t * 20);
      g.size = 2.4 * (1 - smooth(0, 0.12, t));
      g.power = 1;
      g.color.setHex(0xffe2b0);
      g.pulse = 0;
    },
    cam(t, out, time, pointer) {
      const k = ease(smooth(0, 0.86, t));
      const ang = lerp(0.5, -0.6, k);
      const dist = lerp(2.6, 7.6, smooth(0, 0.3, t)) - smooth(0.6, 0.86, t) * 2.2;
      out.pos.set(O.x + Math.sin(ang) * dist, lerp(2.8, 2.4, k), O.z - 1 + Math.cos(ang) * dist);
      out.look.set(O.x, lerp(2.2, 1.6, k), O.z - 1);
      // finale: la camera si tuffa in un foglio bianco
      const dive = smooth(0.88, 1, t);
      out.pos.lerp(V(O.x - 2.2, 3.6, O.z + 1.2), dive);
      out.look.lerp(V(O.x - 3.4, 3.9, O.z - 0.6), dive);
      out.pos.x += pointer.sx * 0.4; out.pos.y += pointer.sy * 0.25;
      out.fov = 40;
    },
    env(t, e) {
      e.top.setHex(0x0b0805); e.mid.setHex(0x120c08); e.bot.setHex(0x1a120c);
      e.sunCol.setRGB(0, 0, 0);
      e.stars = 0;
      e.fogColor.setHex(0x120c08);
      e.fogDensity = 0.03;
      e.snow = 0;
      e.hemiSky.setHex(0xffd9a8); e.hemiGround.setHex(0x2a1a10);
      e.hemi = 0.35;
      e.sun = 0.6; e.sunColor.setHex(0x9fb2e0);
      e.snowCover = 0;
      e.exposure = 1.05;
      e.veil = Math.max(1 - smooth(0, 0.08, t), smooth(0.93, 1, t)) * 0.97;
      e.veilColor = t < 0.5 ? 0xffe2b0 : 0xf4f1ea;
    },
  };
}
