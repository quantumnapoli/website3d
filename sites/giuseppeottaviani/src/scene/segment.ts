import * as THREE from 'three';
import { T8 } from './math';

/**
 * One of the eight modules of the OTTAGON instrument.
 * Artistic reconstruction: the official stage uses eight Novation MIDI keyboards arranged
 * in an octagon (Armada Music, 2025). No CAD model was available, so the module keeps the
 * plan of the real stage (keys facing the centre, LED perimeter at the base) and invents
 * nothing about the hardware beyond what a keyboard-controller generically is.
 *
 * Local frame: +Z = radial (outward), X = tangential, Y = up.
 */
export const RIN = 2.5; // apothem of the inner edge
export const ROUT = 3.9; // apothem of the outer edge
export const H = 0.42; // body height
const GAP = 0.035;

export type SegmentMaterials = {
  alu: THREE.MeshStandardMaterial;
  carbon: THREE.MeshStandardMaterial;
  keyWhite: THREE.MeshStandardMaterial;
  keyBlack: THREE.MeshStandardMaterial;
  knob: THREE.MeshStandardMaterial;
  glass: THREE.MeshStandardMaterial;
  led: THREE.MeshBasicMaterial;
  glow: THREE.MeshBasicMaterial;
};

export function createSegmentMaterials(glowTex: THREE.Texture): SegmentMaterials {
  return {
    alu: new THREE.MeshStandardMaterial({ color: 0x55585e, metalness: 1, roughness: 0.36 }),
    carbon: new THREE.MeshStandardMaterial({ color: 0x101113, metalness: 0.6, roughness: 0.42 }),
    keyWhite: new THREE.MeshStandardMaterial({ color: 0xbfbeb9, metalness: 0, roughness: 0.34 }),
    keyBlack: new THREE.MeshStandardMaterial({ color: 0x0b0c0e, metalness: 0.2, roughness: 0.36 }),
    knob: new THREE.MeshStandardMaterial({ color: 0x2b2d31, metalness: 0.85, roughness: 0.28 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x050607, metalness: 0.4, roughness: 0.08, emissive: 0xffffff, emissiveIntensity: 0, emissiveMap: null }),
    led: new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
    glow: new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6, toneMapped: false }),
  };
}

let shared: {
  body: THREE.ExtrudeGeometry;
  deck: THREE.BufferGeometry;
  white: THREE.BoxGeometry;
  black: THREE.BoxGeometry;
  knob: THREE.CylinderGeometry;
  screw: THREE.CylinderGeometry;
  led: THREE.BoxGeometry;
  glow: THREE.PlaneGeometry;
  screen: THREE.PlaneGeometry;
} | null = null;

function trapezoid(rin: number, rout: number, inset = 0) {
  const s = new THREE.Shape();
  const a = rin * T8 - GAP - inset;
  const b = rout * T8 - GAP - inset;
  s.moveTo(-a, rin + inset);
  s.lineTo(a, rin + inset);
  s.lineTo(b, rout - inset);
  s.lineTo(-b, rout - inset);
  s.closePath();
  return s;
}

function geometries() {
  if (shared) return shared;
  const body = new THREE.ExtrudeGeometry(trapezoid(RIN, ROUT), {
    depth: H, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 2, curveSegments: 1,
  });
  body.rotateX(Math.PI / 2);
  body.translate(0, H, 0);
  // control deck: thin carbon plate on the outer half, tilted 8° toward the player
  const deck = new THREE.ExtrudeGeometry(trapezoid(RIN + 0.78, ROUT - 0.12, 0.05), { depth: 0.025, bevelEnabled: false });
  deck.rotateX(Math.PI / 2);
  const kw = 0.084;
  shared = {
    body,
    deck,
    white: new THREE.BoxGeometry(kw, 0.03, 0.42),
    black: new THREE.BoxGeometry(kw * 0.58, 0.045, 0.26),
    knob: new THREE.CylinderGeometry(0.045, 0.05, 0.07, 20),
    screw: new THREE.CylinderGeometry(0.016, 0.016, 0.008, 10),
    led: new THREE.BoxGeometry(1, 0.022, 0.022),
    glow: new THREE.PlaneGeometry(1, 1),
    screen: new THREE.PlaneGeometry(0.62, 0.16),
  };
  return shared;
}

function labelTexture(index: number) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#050607';
  g.fillRect(0, 0, 512, 128);
  g.strokeStyle = 'rgba(241,240,236,0.5)';
  g.lineWidth = 2;
  g.beginPath();
  for (let x = 0; x <= 360; x += 3) {
    const y = 64 + Math.sin(x * 0.06 + index * 0.785) * (18 + 14 * Math.sin(x * 0.013));
    if (x === 0) g.moveTo(24 + x, y); else g.lineTo(24 + x, y);
  }
  g.stroke();
  g.fillStyle = '#F1F0EC';
  g.font = '500 44px "IBM Plex Mono", monospace';
  g.textAlign = 'right';
  g.fillText(String(index + 1).padStart(2, '0'), 492, 82);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const WHITE_KEYS = 15; // two octaves + top C
const BLACK_PATTERN = [1, 1, 0, 1, 1, 1, 0]; // black key after white key i (mod 7)

export type Segment = {
  root: THREE.Group; // rotated to its octagon side
  mover: THREE.Group; // receives assembly / explode transforms
  index: number;
  screen: THREE.MeshStandardMaterial;
};

export function createSegment(index: number, m: SegmentMaterials): Segment {
  const g = geometries();
  const root = new THREE.Group();
  root.rotation.y = index * (Math.PI / 4);
  const mover = new THREE.Group();
  root.add(mover);

  const body = new THREE.Mesh(g.body, m.alu);
  body.castShadow = true;
  body.receiveShadow = true;
  mover.add(body);

  const deck = new THREE.Mesh(g.deck, m.carbon);
  deck.position.y = H + 0.022;
  deck.receiveShadow = true;
  mover.add(deck);

  // keys: centred on the tangential axis, at the inner edge, facing the player in the centre
  const keyZ = RIN + 0.3;
  const kw = 0.084;
  const span = WHITE_KEYS * (kw + 0.005);
  const whites = new THREE.InstancedMesh(g.white, m.keyWhite, WHITE_KEYS);
  const blacks = new THREE.InstancedMesh(g.black, m.keyBlack, 10);
  const o = new THREE.Object3D();
  let b = 0;
  for (let i = 0; i < WHITE_KEYS; i++) {
    const x = -span / 2 + (i + 0.5) * (kw + 0.005);
    o.position.set(x, H + 0.025, keyZ);
    o.updateMatrix();
    whites.setMatrixAt(i, o.matrix);
    if (i < WHITE_KEYS - 1 && BLACK_PATTERN[i % 7] && b < 10) {
      o.position.set(x + (kw + 0.005) / 2, H + 0.05, keyZ + 0.08);
      o.updateMatrix();
      blacks.setMatrixAt(b++, o.matrix);
    }
  }
  blacks.count = b;
  whites.castShadow = blacks.castShadow = true;
  whites.receiveShadow = true;
  mover.add(whites, blacks);

  // eight encoders — the number eight down to the detail
  const knobs = new THREE.InstancedMesh(g.knob, m.knob, 8);
  for (let i = 0; i < 8; i++) {
    o.position.set(-0.62 + i * 0.177, H + 0.07, RIN + 1.02);
    o.rotation.set(0, 0, 0);
    o.updateMatrix();
    knobs.setMatrixAt(i, o.matrix);
  }
  knobs.castShadow = true;
  mover.add(knobs);

  // screws at the four corners of the deck
  const screws = new THREE.InstancedMesh(g.screw, m.alu, 4);
  const sc = [[-(RIN + 0.86) * T8 + 0.12, RIN + 0.86], [(RIN + 0.86) * T8 - 0.12, RIN + 0.86], [-(ROUT - 0.2) * T8 + 0.14, ROUT - 0.2], [(ROUT - 0.2) * T8 - 0.14, ROUT - 0.2]];
  sc.forEach(([x, z], i) => { o.position.set(x, H + 0.05, z); o.updateMatrix(); screws.setMatrixAt(i, o.matrix); });
  mover.add(screws);

  // display with waveform + module number (serigraphy)
  const screenMat = m.glass.clone();
  const tex = labelTexture(index);
  screenMat.map = tex;
  screenMat.emissiveMap = tex;
  screenMat.emissiveIntensity = 0.55;
  const screen = new THREE.Mesh(g.screen, screenMat);
  screen.rotation.x = -Math.PI / 2;
  screen.position.set(0, H + 0.05, RIN + 1.32);
  mover.add(screen);

  // LED perimeter at the base of the outer face (like the real stage)
  const ledLen = 2 * (ROUT * T8 - GAP);
  const led = new THREE.Mesh(g.led, m.led);
  led.scale.x = ledLen;
  led.position.set(0, 0.03, ROUT + 0.02);
  mover.add(led);
  // and a fine line along the inner edge, where the player stands
  const ledIn = new THREE.Mesh(g.led, m.led);
  ledIn.scale.set(2 * (RIN * T8 - GAP) * 0.98, 0.5, 0.5);
  ledIn.position.set(0, H + 0.005, RIN + 0.02);
  mover.add(ledIn);

  // floor bounce of the LED
  const glow = new THREE.Mesh(g.glow, m.glow);
  glow.rotation.x = -Math.PI / 2;
  glow.scale.set(ledLen * 1.25, 1.4, 1);
  glow.position.set(0, 0.004, ROUT + 0.55);
  glow.renderOrder = 2;
  mover.add(glow);

  return { root, mover, index, screen: screenMat };
}

export function createGlowTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const g = c.getContext('2d')!;
  const grd = g.createLinearGradient(0, 0, 0, 128);
  grd.addColorStop(0, 'rgba(255,255,255,0.85)');
  grd.addColorStop(0.25, 'rgba(255,255,255,0.25)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 128);
  // soften the ends
  const mask = g.getImageData(0, 0, 256, 128);
  for (let x = 0; x < 256; x++) {
    const e = Math.min(1, Math.min(x, 255 - x) / 48);
    for (let y = 0; y < 128; y++) mask.data[(y * 256 + x) * 4 + 3] *= e;
  }
  g.putImageData(mask, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
