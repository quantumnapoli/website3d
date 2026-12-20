// La slitta e le renne: costruite in codice, con la corsa delle zampe animata.
import * as THREE from 'three';
import { V, glowSprite } from './world.js';

export function buildSleigh() {
  const root = new THREE.Group();
  const lacquer = new THREE.MeshPhysicalMaterial({ color: 0x5a0f18, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd8a64c, roughness: 0.25, metalness: 1 });
  const velvet = new THREE.MeshPhysicalMaterial({ color: 0x1d2a4a, roughness: 0.7, sheen: 1, sheenColor: new THREE.Color(0x6f86c4) });
  const wood = new THREE.MeshStandardMaterial({ color: 0x3b2616, roughness: 0.8 });

  // fianco a ricciolo: profilo estruso
  const side = new THREE.Shape();
  side.moveTo(-1.4, 0.35);
  side.lineTo(1.0, 0.35);
  side.bezierCurveTo(1.5, 0.35, 1.75, 0.7, 1.6, 1.05);
  side.bezierCurveTo(1.5, 1.3, 1.2, 1.25, 1.25, 1.0);
  side.bezierCurveTo(1.3, 0.85, 1.05, 0.8, 0.9, 0.95);
  side.lineTo(-0.6, 0.95);
  side.bezierCurveTo(-0.9, 1.6, -1.3, 1.7, -1.5, 1.5);
  side.bezierCurveTo(-1.65, 1.3, -1.55, 0.6, -1.4, 0.35);
  const sideGeo = new THREE.ExtrudeGeometry(side, { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 20 });
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(sideGeo, lacquer);
    m.position.z = s * 0.62 - 0.04;
    root.add(m);
    // filo d'oro lungo il bordo
    const edge = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(side.getPoints(40).slice(0, -1).map((p) => V(p.x, p.y, 0)), true), 120, 0.022, 6, true), gold);
    edge.position.z = s * (0.62 + 0.05);
    root.add(edge);
    // pattino
    const run = new THREE.CatmullRomCurve3([V(-1.5, 0.12, 0), V(0.6, 0.02, 0), V(1.55, 0.08, 0), V(2.05, 0.4, 0), V(2.0, 0.8, 0), V(1.75, 0.75, 0)]);
    const runner = new THREE.Mesh(new THREE.TubeGeometry(run, 60, 0.045, 8), gold);
    runner.position.z = s * 0.55;
    root.add(runner);
    for (const x of [-1, 0, 1]) {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.33, 8), gold);
      st.position.set(x, 0.2, s * 0.55); root.add(st);
    }
  }
  const floor = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 1.2), wood); floor.position.set(-0.2, 0.4, 0); root.add(floor);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.35, 1.15), velvet); seat.position.set(-0.85, 0.65, 0); root.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.75, 1.15), velvet); back.position.set(-1.3, 1.0, 0); root.add(back);
  const front = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 1.2), lacquer); front.position.set(0.95, 0.7, 0); root.add(front);
  // il sacco dei doni
  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 14), new THREE.MeshStandardMaterial({ color: 0x8a7558, roughness: 1 }));
  sack.scale.set(1, 1.15, 0.9); sack.position.set(-0.6, 1.15, 0); root.add(sack);
  // la lanterna di prua: la luce del viaggio
  const lantern = glowSprite(0xffc87a, 1.3, 1);
  lantern.position.set(1.8, 1.15, 0);
  root.add(lantern);
  const lamp = new THREE.PointLight(0xffb468, 6, 10, 1.5); lamp.position.copy(lantern.position); root.add(lamp);
  // campanella d'oro sulla prua (interattiva nella scuderia)
  const bell = new THREE.Group();
  const bellGeo = new THREE.LatheGeometry([[0.001, 0.0], [0.13, 0.0], [0.12, 0.05], [0.08, 0.14], [0.06, 0.22], [0.001, 0.24]].map(([x, y]) => new THREE.Vector2(x, y)), 24);
  const bellMesh = new THREE.Mesh(bellGeo, gold); bellMesh.rotation.x = Math.PI; bellMesh.position.y = 0.24; bell.add(bellMesh);
  bell.position.set(1.62, 0.78, 0); root.add(bell);
  root.userData = { bell: bellMesh, lantern };
  return { root, bell, lantern, lamp };
}

/** Una renna stilizzata: corpo, collo, testa, palchi, quattro zampe snodate. */
function reindeer(fur, dark, antlerMat) {
  const r = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.75, 8, 16), fur); body.rotation.z = Math.PI / 2; body.position.y = 1.05; r.add(body);
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.29, 16, 12), new THREE.MeshStandardMaterial({ color: 0xd8cbb4, roughness: 1 })); chest.position.set(0.42, 1.02, 0); chest.scale.set(1, 1.05, 0.95); r.add(chest);
  const neck = new THREE.Group(); neck.position.set(0.5, 1.2, 0); r.add(neck);
  const nk = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.42, 6, 10), fur); nk.position.set(0.12, 0.2, 0); nk.rotation.z = -0.6; neck.add(nk);
  const head = new THREE.Group(); head.position.set(0.3, 0.48, 0); neck.add(head);
  const hd = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.22, 6, 10), fur); hd.rotation.z = Math.PI / 2 - 0.4; hd.position.x = 0.1; head.add(hd);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), dark); nose.position.set(0.26, -0.07, 0); head.add(nose);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), dark); eye.position.set(0.1, 0.04, s * 0.08); head.add(eye);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.13, 6), fur); ear.position.set(-0.02, 0.08, s * 0.1); ear.rotation.x = s * 1.1; head.add(ear);
    const curve = new THREE.CatmullRomCurve3([V(-0.02, 0.08, s * 0.05), V(-0.08, 0.3, s * 0.12), V(-0.02, 0.48, s * 0.2), V(-0.12, 0.6, s * 0.24)]);
    head.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.018, 5), antlerMat));
    const tine = new THREE.CatmullRomCurve3([V(-0.07, 0.28, s * 0.11), V(0.05, 0.38, s * 0.14), V(0.1, 0.46, s * 0.15)]);
    head.add(new THREE.Mesh(new THREE.TubeGeometry(tine, 8, 0.014, 5), antlerMat));
    const tine2 = new THREE.CatmullRomCurve3([V(-0.03, 0.46, s * 0.19), V(0.06, 0.56, s * 0.21)]);
    head.add(new THREE.Mesh(new THREE.TubeGeometry(tine2, 6, 0.012, 5), antlerMat));
  }
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshStandardMaterial({ color: 0xe8e0d0 })); tail.position.set(-0.62, 1.15, 0); r.add(tail);
  const legs = [];
  for (const [x, z] of [[0.38, 0.13], [0.38, -0.13], [-0.4, 0.13], [-0.4, -0.13]]) {
    const hip = new THREE.Group(); hip.position.set(x, 0.95, z); r.add(hip);
    const up = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.32, 4, 8), fur); up.position.y = -0.22; hip.add(up);
    const knee = new THREE.Group(); knee.position.y = -0.42; hip.add(knee);
    const lo = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.34, 4, 8), fur); lo.position.y = -0.2; knee.add(lo);
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.06, 8), dark); hoof.position.y = -0.42; knee.add(hoof);
    legs.push({ hip, knee, front: x > 0 });
  }
  r.userData = { legs, neck, body };
  return r;
}

export function buildTeam() {
  const fur = new THREE.MeshStandardMaterial({ color: 0x7a5a40, roughness: 1 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x15100d, roughness: 0.4 });
  const antler = new THREE.MeshStandardMaterial({ color: 0xcdbb98, roughness: 0.8 });
  const harness = new THREE.MeshStandardMaterial({ color: 0x5a0f18, roughness: 0.5 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd8a64c, roughness: 0.25, metalness: 1 });
  const team = new THREE.Group();
  const deer = [];
  for (let i = 0; i < 4; i++) {
    const d = reindeer(fur, dark, antler);
    const row = i >> 1, col = i % 2;
    d.position.set(2.9 + row * 1.6, 0, (col ? 1 : -1) * 0.45);
    // finimenti: una fascia con le campanelle
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.03, 6, 20), harness); band.position.set(0.25, 1.05, 0); band.rotation.y = Math.PI / 2; d.add(band);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), gold); b.position.set(0.25, 0.76, 0); d.add(b);
    team.add(d);
    deer.push(d);
  }
  // redini
  const reins = [];
  for (const z of [-0.45, 0.45]) {
    const curve = new THREE.CatmullRomCurve3([V(0.95, 1.0, z * 0.6), V(2.0, 1.05, z), V(3.15, 1.1, z), V(4.75, 1.12, z)]);
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.015, 5), harness);
    team.add(m); reins.push(m);
  }
  const run = (time, speed = 1, air = 0) => {
    deer.forEach((d, i) => {
      const ph = time * 7 * speed + i * 0.8;
      d.userData.legs.forEach((l, j) => {
        const o = ph + (l.front ? 0 : Math.PI) + (j % 2) * 0.5;
        const sw = Math.sin(o) * 0.7 * speed;
        // in volo le zampe si raccolgono in un galoppo sospeso
        l.hip.rotation.z = sw * (1 - air * 0.4) + (l.front ? -air * 0.5 : air * 0.6);
        l.knee.rotation.z = (Math.max(0, -Math.cos(o)) * 1.1 * speed) * (l.front ? -1 : 1) - (l.front ? air * 0.6 : -air * 0.4);
      });
      d.position.y = Math.abs(Math.sin(ph)) * 0.08 * speed;
      d.userData.neck.rotation.z = Math.sin(ph) * 0.06 * speed;
    });
  };
  return { team, deer, run };
}
