import * as THREE from 'three';
import { damp } from './math';
import type { WorldState } from './states';

/** Places the camera from the chapter state, adds a damped pointer parallax and the editorial framing offset. */
export class CameraController {
  readonly camera: THREE.PerspectiveCamera;
  private pointer = new THREE.Vector2();
  private smoothPointer = new THREE.Vector2();
  private tmpPos = new THREE.Vector3();
  private tmpTarget = new THREE.Vector3();
  private width = 1;
  private height = 1;
  parallax = 1;
  /** mobile framing: object higher, centred */
  mobile = false;

  constructor() {
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
  }

  setSize(w: number, h: number) {
    this.width = w;
    this.height = h;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  setPointer(nx: number, ny: number) {
    this.pointer.set(nx, ny);
  }

  get pointerSmoothed() {
    return this.smoothPointer;
  }

  apply(s: WorldState, dt: number) {
    this.smoothPointer.x = damp(this.smoothPointer.x, this.pointer.x, 3.2, dt);
    this.smoothPointer.y = damp(this.smoothPointer.y, this.pointer.y, 3.2, dt);
    const px = this.smoothPointer.x * this.parallax, py = this.smoothPointer.y * this.parallax;
    this.tmpPos.set(...s.cam);
    this.tmpTarget.set(...s.target);
    // parallax: orbit the target by a few degrees (±2.5°), no automatic rotation
    const offset = this.tmpPos.clone().sub(this.tmpTarget);
    const sph = new THREE.Spherical().setFromVector3(offset);
    sph.theta += px * 0.044;
    sph.phi = Math.min(Math.PI - 0.01, Math.max(0.001, sph.phi - py * 0.03));
    offset.setFromSpherical(sph);
    this.camera.position.copy(this.tmpTarget).add(offset);
    // keep zenith views oriented with north up
    this.camera.up.set(0, 1, 0);
    this.camera.lookAt(this.tmpTarget);
    if (Math.abs(this.camera.fov - s.fov) > 0.01) {
      this.camera.fov = s.fov;
    }
    const fx = s.frameX;
    const fy = this.mobile ? -0.17 + s.frameY : s.frameY;
    // shift the projection, not the camera: the object moves in the frame without perspective change
    this.camera.setViewOffset(this.width, this.height, -fx * this.width, -fy * this.height, this.width, this.height);
    this.camera.updateProjectionMatrix();
  }
}
