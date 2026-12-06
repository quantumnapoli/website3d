import * as THREE from 'three';
import { clamp } from './math';

export type GalleryItem = { sides: number; tone: string };

/**
 * Chapter 04 — beyond the portal, an architecture of frames, one per release.
 * Each frame takes the geometry of its release identity (3, 4, 6, 8 or 12 sides).
 */
export class Gallery {
  readonly group = new THREE.Group();
  readonly frames: { mesh: THREE.Mesh; edge: THREE.LineLoop; z: number; mat: THREE.MeshStandardMaterial; tone: THREE.Color; sides: number; r: number; rot: number }[] = [];
  static readonly START = -9;
  static readonly STEP = 4.2;

  constructor(items: GalleryItem[]) {
    items.forEach((it, i) => {
      const r = 3.6 + (i % 3) * 0.25;
      const shape = new THREE.Shape();
      const hole = new THREE.Path();
      const phase = Math.PI / it.sides;
      for (let k = 0; k <= it.sides; k++) {
        const a = phase + (k / it.sides) * Math.PI * 2;
        const ox = Math.sin(a) * r, oy = Math.cos(a) * r;
        const ix = Math.sin(a) * (r - 0.07), iy = Math.cos(a) * (r - 0.07);
        if (k === 0) { shape.moveTo(ox, oy); hole.moveTo(ix, iy); } else { shape.lineTo(ox, oy); hole.lineTo(ix, iy); }
      }
      shape.holes.push(hole);
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.1, bevelEnabled: false });
      const mat = new THREE.MeshStandardMaterial({ color: 0x1b1d20, metalness: 0.9, roughness: 0.35, emissive: new THREE.Color(it.tone), emissiveIntensity: 0 });
      const mesh = new THREE.Mesh(geo, mat);
      const z = Gallery.START - i * Gallery.STEP;
      mesh.position.z = z;
      const rot = (i % 2) * (Math.PI / it.sides);
      mesh.rotation.z = rot;
      const edgePts: THREE.Vector3[] = [];
      for (let k = 0; k < it.sides; k++) {
        const a = phase + (k / it.sides) * Math.PI * 2;
        edgePts.push(new THREE.Vector3(Math.sin(a) * (r + 0.06), Math.cos(a) * (r + 0.06), 0.11));
      }
      const edge = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(edgePts), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, toneMapped: false }));
      mesh.add(edge);
      this.group.add(mesh);
      this.frames.push({ mesh, edge, z, mat, tone: new THREE.Color(it.tone), sides: it.sides, r, rot });
    });
  }

  /** visible 0..1, focus = index (float) of the release being looked at */
  update(visible: number, focus: number, time: number) {
    this.group.visible = visible > 0.01;
    if (!this.group.visible) return;
    this.frames.forEach((f, i) => {
      const near = clamp(1 - Math.abs(i - focus) / 1.1);
      f.mat.emissiveIntensity = near * 0.5;
      (f.edge.material as THREE.LineBasicMaterial).opacity = (0.16 + near * 0.5) * visible;
      (f.edge.material as THREE.LineBasicMaterial).color.setScalar(0.8 + near * 0.5);
      const s = 0.4 + 0.6 * visible;
      f.mesh.scale.set(s, s, 1);
      f.mesh.rotation.z = f.rot + Math.sin(time * 0.25 + i) * 0.02 + (i - focus) * 0.05;
    });
  }

  /** camera z from which release `focus` is framed */
  static cameraZ(focus: number) {
    return Gallery.START - focus * Gallery.STEP + 4.6;
  }

  get specs() {
    return this.frames.map((f) => ({ sides: f.sides, r: f.r, z: f.z, rot: f.rot }));
  }
}
