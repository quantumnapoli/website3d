import * as THREE from 'three';
import { clamp, geodesic, polygon, TAU } from './math';

export type Place = { label: string; sub: string; lat: number; lon: number; kind: 'tour' | 'stage' };

const HALF_EARTH = 20015; // km, antipode

/**
 * Chapter 07 — an azimuthal-equidistant map on an octagonal disc.
 * Bearings are true; the radius grows with the square root of the distance, so the rings at
 * 1,000 · 4,000 · 9,000 · 16,000 km are equally spaced. Rings are octagons, not circles: the map obeys the same rule as the instrument.
 */
export class WorldMap {
  readonly group = new THREE.Group();
  readonly places: (Place & { pos: THREE.Vector3; pin: THREE.Mesh; arc: THREE.Line })[] = [];
  private rings: THREE.LineLoop[] = [];
  private spokes: THREE.LineSegments;
  private disc: THREE.Mesh;
  static readonly RADIUS = 7;
  /** radius ∝ √distance: equal spacing for rings at 1,000 · 4,000 · 9,000 · 16,000 km */
  static readonly RINGS_KM = [1000, 4000, 9000, 16000];
  static radius(km: number) { return Math.sqrt(km / HALF_EARTH) * WorldMap.RADIUS; }

  constructor(centre: { lat: number; lon: number }, places: Place[]) {
    const R = WorldMap.RADIUS;
    const circ = R / Math.cos(Math.PI / 8);
    this.disc = new THREE.Mesh(
      new THREE.CylinderGeometry(circ, circ, 0.04, 8, 1, false, Math.PI / 8),
      new THREE.MeshStandardMaterial({ color: 0x0a0b0d, metalness: 0.2, roughness: 0.92, transparent: true })
    );
    this.disc.position.y = -0.03;
    this.disc.receiveShadow = true;
    this.group.add(this.disc);

    for (const km of WorldMap.RINGS_KM) {
      const r = WorldMap.radius(km);
      const pts = polygon(8, r / Math.cos(Math.PI / 8)).map(([x, z]) => new THREE.Vector3(x, 0.002, z));
      const ring = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xa4a6aa, transparent: true, opacity: 0.3 }));
      this.rings.push(ring);
      this.group.add(ring);
    }
    const sp: THREE.Vector3[] = [];
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * TAU;
      sp.push(new THREE.Vector3(0, 0.002, 0), new THREE.Vector3(Math.sin(a) * circ, 0.002, -Math.cos(a) * circ));
    }
    this.spokes = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(sp), new THREE.LineBasicMaterial({ color: 0xa4a6aa, transparent: true, opacity: 0.14 }));
    this.group.add(this.spokes);

    const pinGeo = new THREE.CylinderGeometry(0.035, 0.035, 1, 8);
    places.forEach((p) => {
      const { km, bearing } = geodesic(centre.lat, centre.lon, p.lat, p.lon);
      const r = WorldMap.radius(km);
      const pos = new THREE.Vector3(Math.sin(bearing) * r, 0, -Math.cos(bearing) * r); // north = -Z
      const pin = new THREE.Mesh(pinGeo, new THREE.MeshBasicMaterial({ color: p.kind === 'tour' ? 0xf1f0ec : 0xa4a6aa, toneMapped: false }));
      pin.position.copy(pos);
      this.group.add(pin);
      // arc from the centre: height proportional to distance
      const mid = pos.clone().multiplyScalar(0.5).add(new THREE.Vector3(0, 0.4 + r * 0.22, 0));
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), mid, pos);
      const arc = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(48)), new THREE.LineBasicMaterial({ color: p.kind === 'tour' ? 0xf1f0ec : 0x6d7075, transparent: true, opacity: 0 }));
      arc.geometry.setDrawRange(0, 0);
      this.group.add(arc);
      this.places.push({ ...p, pos, pin, arc });
    });
  }

  update(v: number) {
    this.group.visible = v > 0.01;
    if (!this.group.visible) return;
    const s = 0.3 + 0.7 * v;
    this.group.scale.set(s, 1, s);
    (this.disc.material as THREE.MeshStandardMaterial).opacity = v;
    this.rings.forEach((r, i) => ((r.material as THREE.LineBasicMaterial).opacity = 0.3 * clamp(v * 2 - i * 0.2)));
    (this.spokes.material as THREE.LineBasicMaterial).opacity = 0.14 * v;
    this.places.forEach((p, i) => {
      const t = clamp(v * 1.8 - 0.5 - i * 0.04);
      p.arc.geometry.setDrawRange(0, Math.floor(49 * t));
      (p.arc.material as THREE.LineBasicMaterial).opacity = 0.55 * t;
      const h = (p.kind === 'tour' ? 0.5 : 0.28) * t;
      p.pin.scale.set(1, Math.max(0.001, h), 1);
      p.pin.position.y = h / 2;
    });
  }
}
