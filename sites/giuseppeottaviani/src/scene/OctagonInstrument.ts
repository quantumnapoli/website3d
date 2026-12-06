import * as THREE from 'three';
import { createGlowTexture, createSegment, createSegmentMaterials, RIN, ROUT, type Segment, type SegmentMaterials } from './segment';
import { clamp, expoOut, polygon, T8 } from './math';
import { createMembrane } from './fx';

export type InstrumentState = {
  assembly: number; // 0 = retracted into the centre, 1 = assembled
  explode: number; // 0..1 radial opening (world chapter)
  tiltX: number; // radians: 0 instrument, PI/2 portal
  stage: number; // 0..1 stage proportions
  led: number; // 0..1
  resonance: number; // 0..1 from audio
  time: number;
};

/** The persistent object: eight independent keyboard modules on an octagonal plan. */
export class OctagonInstrument {
  readonly group = new THREE.Group(); // tilt pivot
  readonly body = new THREE.Group();
  readonly segments: Segment[] = [];
  readonly materials: SegmentMaterials;
  private rings: THREE.LineLoop[] = [];
  private core: THREE.Mesh;
  private platform: THREE.Mesh;
  private plinth: THREE.Mesh;
  readonly membrane = createMembrane();

  constructor() {
    const glowTex = createGlowTexture();
    this.materials = createSegmentMaterials(glowTex);
    this.group.add(this.body);
    this.body.add(this.membrane.mesh);

    for (let i = 0; i < 8; i++) {
      const s = createSegment(i, this.materials);
      this.segments.push(s);
      this.body.add(s.root);
    }

    // central platform where the performer stands (flat sides aligned to the modules)
    const circ = (RIN - 0.06) / Math.cos(Math.PI / 8);
    const pg = new THREE.CylinderGeometry(circ, circ, 0.08, 8, 1, false, Math.PI / 8);
    this.platform = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ color: 0x0c0d0f, metalness: 0.7, roughness: 0.22 }));
    this.platform.position.y = 0.04;
    this.platform.receiveShadow = true;
    this.body.add(this.platform);

    // stage plinth (appears in the performance chapter)
    const outerCirc = (ROUT + 0.9) / Math.cos(Math.PI / 8);
    const plg = new THREE.CylinderGeometry(outerCirc, outerCirc * 1.02, 0.5, 8, 1, false, Math.PI / 8);
    this.plinth = new THREE.Mesh(plg, new THREE.MeshStandardMaterial({ color: 0x111215, metalness: 0.5, roughness: 0.6 }));
    this.plinth.position.y = -0.25;
    this.plinth.receiveShadow = true;
    this.plinth.visible = false;
    this.body.add(this.plinth);

    // three concentric octagons, each rotated by 22.5° — inner layers
    [RIN - 0.35, RIN - 0.85, RIN - 1.35].forEach((r, i) => {
      const pts = polygon(8, r / Math.cos(Math.PI / 8), Math.PI / 8 + (i % 2) * (Math.PI / 8));
      const geo = new THREE.BufferGeometry().setFromPoints(pts.map(([x, z]) => new THREE.Vector3(x, 0.085 + i * 0.002, z)));
      const ring = new THREE.LineLoop(geo, new THREE.LineBasicMaterial({ color: 0xa4a6aa, transparent: true, opacity: 0.55 - i * 0.12 }));
      this.rings.push(ring);
      this.body.add(ring);
    });

    // the only blue in the scene: the live core
    this.core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.075, 0),
      new THREE.MeshBasicMaterial({ color: 0x426cff, toneMapped: false })
    );
    this.core.position.y = 0.32;
    this.body.add(this.core);
  }

  update(s: InstrumentState) {
    const stageScale = 1 + 0.3 * s.stage;
    this.body.scale.setScalar(stageScale);
    this.group.rotation.x = s.tiltX;

    const ledLevel = clamp(s.led * (0.85 + 0.15 * Math.sin(s.time * 1.13)) + s.resonance * 0.22, 0, 1.2);
    this.materials.led.color.setScalar(0.3 + ledLevel * 1.7); // HDR: only emitters reach the bloom threshold
    this.materials.glow.opacity = 0.06 + 0.22 * ledLevel * s.assembly;

    for (const seg of this.segments) {
      const k = seg.index;
      // staggered assembly: module k arrives 75 ms of progress after module k-1
      const a = expoOut(clamp(s.assembly * 1.55 - k * 0.07));
      const pull = 1 - a;
      const m = seg.mover;
      const open = s.explode;
      const sc = (0.04 + 0.96 * a) * (1 - open * 0.9);
      m.scale.set(sc, sc, sc);
      // retract: slides to the centre and sinks under the plane
      const radial = -RIN * 0.92 * pull + open * 6.2;
      m.position.set(0, -0.6 * pull - open * 0.1, radial);
      m.rotation.x = -open * 0.32;
      m.visible = a > 0.02 && open < 0.97;
      seg.screen.emissiveIntensity = 0.2 + 0.35 * ledLevel;
    }

    const ringVis = clamp(s.assembly * 1.4 - 0.2) * (1 - s.explode);
    this.rings.forEach((r, i) => {
      (r.material as THREE.LineBasicMaterial).opacity = (0.55 - i * 0.12) * ringVis;
      r.rotation.y = s.resonance * 0.03 * (i % 2 ? 1 : -1);
    });
    this.platform.visible = s.assembly > 0.05;
    this.platform.scale.setScalar(0.2 + 0.8 * expoOut(clamp(s.assembly * 1.3)));
    this.plinth.visible = s.stage > 0.02;
    this.plinth.scale.set(1, Math.max(0.001, s.stage), 1);
    this.plinth.position.y = -0.25 * s.stage;
    this.core.scale.setScalar(0.6 + s.resonance * 1.4 + 0.15 * Math.sin(s.time * 2.1));
    this.core.rotation.y = s.time * 0.4;
    this.core.visible = s.explode < 0.5;
  }

  setShadows(on: boolean) {
    this.body.traverse((o) => {
      if ((o as THREE.Mesh).isMesh && (o as THREE.Mesh).material !== this.materials.glow) {
        (o as THREE.Mesh).castShadow = on && !(o as THREE.Mesh).geometry.type.startsWith('Plane');
      }
    });
  }

  static get outerTangent() { return ROUT * T8; }
}
