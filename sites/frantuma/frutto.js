// FRANTUMA: l'oliva grande dei tre raccolti. Matura davanti a chi guarda (verde, invaiata, nera) e fa ombra sulle lettere.
import * as THREE from 'three';
import { oliveGeo, oliveMat } from './materia.js';

export class Frutto {
  constructor({ env, mobile }) {
    const s = this.scene = new THREE.Scene(); s.environment = env; s.environmentIntensity = .75; this.mobile = mobile;
    this.camera = new THREE.PerspectiveCamera(24, 1.6, .5, 40); this.camera.position.set(0, 0, 12);
    s.add(new THREE.HemisphereLight(0xe8f1ff, 0xc9cf9a, .7));
    const k = this.sun = new THREE.DirectionalLight(0xfff8ec, 3.6); k.position.set(-4.2, 5.6, 6); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); k.shadow.radius = 3; k.shadow.bias = -.0006; Object.assign(k.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 20 }); s.add(k);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(30, 20), new THREE.ShadowMaterial({ color: 0x141a06, opacity: .30 })); wall.position.z = -1.5; wall.receiveShadow = true; s.add(wall);
    this.ripe = { value: .02 }; this.g = new THREE.Group(); s.add(this.g);
    const o = this.o = new THREE.Mesh(oliveGeo(96, 64), oliveMat({ instanced: false, detail: 2, ripe: this.ripe })); o.castShadow = true; o.receiveShadow = true; o.scale.set(1.02, 1.28, 1.02); this.g.add(o);
    // picciolo e due foglie lanceolate: verde sopra, argento sotto
    const stem = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 1.27, 0), new THREE.Vector3(.04, 1.6, .03), new THREE.Vector3(.2, 1.95, 0), new THREE.Vector3(.52, 2.24, -.1)]), 24, .045, 10), new THREE.MeshStandardMaterial({ color: 0x73803a, roughness: .7 })); stem.castShadow = true; this.g.add(stem);
    const leaf = (L, W, bend) => {
      const g = new THREE.PlaneGeometry(W, L, 10, 28), p = g.attributes.position; g.translate(0, L / 2, 0);
      for (let i = 0; i < p.count; i++) { const t = p.getY(i) / L, w = Math.pow(Math.sin(Math.PI * Math.pow(Math.min(1, Math.max(0, t)), .82)), .8), x = p.getX(i) * w; p.setXYZ(i, x, p.getY(i), -Math.abs(x) * .32 * -1 + bend * t * t); }
      g.computeVertexNormals(); return g;
    };
    const top = new THREE.MeshPhysicalMaterial({ color: 0x4c5f24, roughness: .42, clearcoat: .35, clearcoatRoughness: .3 }), under = new THREE.MeshStandardMaterial({ color: 0xa9b091, roughness: .8, side: THREE.BackSide });
    [[1.75, .44, -.6, .30, 2.0, -.5, -1.0], [1.9, .42, .7, .44, 2.15, -.2, .55]].slice(mobile ? 1 : 0).forEach(([L, W, b, x, y, z, r]) => { const g = leaf(L, W, b), h = new THREE.Group(); const a = new THREE.Mesh(g, top), c = new THREE.Mesh(g, under); a.castShadow = true; h.add(a, c); h.position.set(x, y, z * .3); h.rotation.set(-.1, .3 * r, -r); this.g.add(h); });
    this.t = 0; this.kick = 0; this.want = .02;
  }
  resize(asp) { this.camera.aspect = asp; this.camera.updateProjectionMatrix(); const m = asp < 1; this.base = m ? { s: .92, x: .15, y: .05 } : { s: 1.12, x: .25, y: -.30 }; }
  go(k) { this.want = [.02, .53, 1][k]; this.kick = 1; }
  update(dt, { p = 0, px = 0, py = 0 }) {
    this.t += dt; this.ripe.value += (this.want - this.ripe.value) * Math.min(1, dt * 2.6); this.kick *= Math.exp(-dt * 2.4);
    const b = this.base, s = b.s * (1 + .10 * this.kick * Math.sin(this.kick * 9)); this.g.scale.setScalar(s); this.g.position.set(b.x + px * .10, b.y + Math.sin(this.t * .8) * .05 + this.kick * .25, 0);
    this.g.rotation.set(.12 - py * .16, 0, .42 + Math.sin(this.t * .6) * .03 + px * .06); this.o.rotation.y = -1 + p * 5.2 + this.t * .08;
  }
}
