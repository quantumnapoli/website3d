import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { OctagonInstrument } from './OctagonInstrument';
import { Frequency } from './frequency';
import { Gallery, type GalleryItem } from './gallery';
import { WorldMap, type Place } from './world';
import { buildArchitecture, DEFAULT_PARAMS, weight, type ArchParams, type Architecture } from './architecture';
import { CameraController } from './CameraController';
import { QualityManager } from './QualityManager';
import { Particles } from './particles';
import { Beams, createBackdrop } from './fx';
import { createPost, type Post } from './post';
import { newState, stateAt, type WorldState } from './states';
import { clamp, damp } from './math';
import { audio } from '@/audio/AudioEngine';

export type SceneMode = 'experience' | 'studio';

export type FrameInfo = {
  p: number;
  state: WorldState;
  labels: { x: number; y: number; visible: boolean }[];
};

export type SceneOptions = {
  mode: SceneMode;
  mobile: boolean;
  reducedMotion: boolean;
  gallery?: GalleryItem[];
  places?: Place[];
  centre?: { lat: number; lon: number };
  backdrop?: string;
  onFrame?: (info: FrameInfo) => void;
};

/**
 * Owns the renderer, the persistent world and the single render loop.
 * Chapters never create their own scenes: they move this one.
 */
export class SceneManager {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly cam = new CameraController();
  readonly instrument = new OctagonInstrument();
  readonly frequency = new Frequency();
  readonly quality: QualityManager;
  /** resolves after the first rendered frame (and the backdrop photograph, when there is one) */
  readonly ready: Promise<void>;
  private gallery?: Gallery;
  private world?: WorldMap;
  private particles?: Particles;
  private beams = new Beams();
  private backdrop?: ReturnType<typeof createBackdrop>;
  private post: Post | null = null;
  private arch: Architecture | null = null;
  private archOut: { a: Architecture; t: number } | null = null;
  private archIn = 1;
  private archRoot = new THREE.Group();
  private key: THREE.DirectionalLight;
  private rim: THREE.DirectionalLight;
  private floor: THREE.Mesh;
  private state = newState();
  private p = 0; // playhead, already smoothed by the motion controller
  private lastP = 0;
  private speed = 0; // |dp/dt| smoothed
  private raf = 0;
  private last = performance.now();
  private time = 0;
  private running = true;
  private visible = true;
  private controls?: OrbitControls;
  private intro = 0; // 0..1 entrance
  private introOn = false;
  private resonance = 0;
  private flash = 0;
  private studioParams: ArchParams = DEFAULT_PARAMS;
  private labelVec = new THREE.Vector3();
  private fog: THREE.FogExp2;
  private onFrame?: (i: FrameInfo) => void;
  private ro: ResizeObserver;
  private waveReader = (out: Float32Array) => audio?.waveform(out) ?? false;

  constructor(private canvas: HTMLCanvasElement, private opts: SceneOptions) {
    this.quality = new QualityManager(opts.mobile);
    const q = this.quality.quality;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(q.dpr);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = q.shadows;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene.background = new THREE.Color(0x08090b);
    this.onFrame = opts.onFrame;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const env = new RoomEnvironment();
    this.scene.environment = pmrem.fromScene(env, 0.035).texture;
    this.scene.environmentIntensity = 0.9;
    env.dispose?.();
    pmrem.dispose();
    this.fog = new THREE.FogExp2(0x08090b, 0);
    this.scene.fog = this.fog;

    // white, architectural light: one high key, one cold rim, a little sky
    this.key = new THREE.DirectionalLight(0xfff8ef, 3.2);
    this.key.position.set(-6, 12, 6);
    this.key.castShadow = q.shadows;
    this.key.shadow.mapSize.set(q.shadowSize, q.shadowSize);
    const sc = this.key.shadow.camera;
    sc.left = -9; sc.right = 9; sc.top = 9; sc.bottom = -9; sc.near = 1; sc.far = 40;
    this.key.shadow.bias = -0.0004;
    this.key.shadow.normalBias = 0.02;
    this.key.shadow.radius = 4;
    this.rim = new THREE.DirectionalLight(0xdfe7ff, 1.1);
    this.rim.position.set(8, 4, -8);
    this.scene.add(this.key, this.key.target, this.rim, new THREE.HemisphereLight(0xf1f0ec, 0x08090b, 0.25));

    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: 0.42, depthWrite: false }));
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.receiveShadow = true;
    this.floor.renderOrder = -1;
    this.scene.add(this.floor);

    this.scene.add(this.cam.camera, this.instrument.group, this.frequency.group, this.archRoot, this.beams.group);
    if (opts.gallery) {
      this.gallery = new Gallery(opts.gallery);
      this.scene.add(this.gallery.group);
    }
    if (opts.places && opts.centre) {
      this.world = new WorldMap(opts.centre, opts.places);
      this.scene.add(this.world.group);
    }

    let backdropLoaded: Promise<void> = Promise.resolve();
    if (opts.mode === 'experience') {
      this.particles = new Particles(opts.mobile ? 3200 : 9000, this.gallery?.specs ?? [], WorldMap.RADIUS);
      this.scene.add(this.particles.points);
      if (opts.backdrop) {
        backdropLoaded = new Promise((res) => {
          this.backdrop = createBackdrop(opts.backdrop!, res);
          this.cam.camera.add(this.backdrop.mesh);
        });
      }
    }

    if (opts.mode === 'studio') {
      this.controls = new OrbitControls(this.cam.camera, canvas);
      this.controls.enableDamping = true;
      this.controls.dampingFactor = 0.07;
      this.controls.minDistance = 8;
      this.controls.maxDistance = 34;
      this.controls.maxPolarAngle = Math.PI * 0.49;
      this.controls.target.set(0, 1.2, 0);
      this.cam.camera.position.set(14, 11, 17);
      this.controls.enablePan = false;
      this.controls.autoRotate = !opts.reducedMotion;
      this.controls.autoRotateSpeed = 0.35;
      this.controls.addEventListener('start', () => { if (this.controls) this.controls.autoRotate = false; });
      this.controls.update();
      this.introOn = true;
    }
    this.cam.mobile = opts.mobile && opts.mode === 'experience';
    this.cam.parallax = opts.reducedMotion ? 0 : 1;
    if (opts.reducedMotion) { this.intro = 1; this.introOn = true; }

    this.buildPost();
    this.quality.onChange = (nq) => {
      this.renderer.setPixelRatio(nq.dpr);
      this.renderer.shadowMap.enabled = nq.shadows;
      this.key.castShadow = nq.shadows;
      if (this.key.shadow.map) { this.key.shadow.map.dispose(); (this.key.shadow as any).map = null; }
      this.key.shadow.mapSize.set(nq.shadowSize, nq.shadowSize);
      if (nq.level === 0 && this.post) { this.post.dispose(); this.post = null; }
      this.resize();
    };

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
    this.resize();
    document.addEventListener('visibilitychange', this.onVisibility);
    this.loop = this.loop.bind(this);
    let firstFrame!: () => void;
    const first = new Promise<void>((r) => (firstFrame = r));
    this.firstFrame = firstFrame;
    this.ready = Promise.all([first, backdropLoaded]).then(() => undefined);
    this.raf = requestAnimationFrame(this.loop);
  }

  private firstFrame: (() => void) | null = null;

  private buildPost() {
    try {
      this.post = createPost(this.renderer, this.scene, this.cam.camera, this.opts.mobile);
    } catch {
      this.post = null; // float render targets unavailable: plain render
    }
  }

  private onVisibility = () => {
    this.visible = document.visibilityState === 'visible';
    this.last = performance.now();
  };

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.post?.setSize(w, h, this.renderer.getPixelRatio());
    this.cam.setSize(w, h);
  }

  setPointer(nx: number, ny: number) {
    this.cam.setPointer(nx, ny);
  }

  /** playhead in chapter units 0..8 (the motion controller owns the smoothing) */
  setPlayhead(p: number) {
    this.p = p;
  }

  /** start the entrance (LEDs, light, dolly) — called when the curtain opens */
  start() {
    this.introOn = true;
  }

  /** one-frame burst of light (portal crossing, match-cut) */
  pulse(amount = 0.6) {
    this.flash = Math.max(this.flash, amount);
  }

  setRunning(on: boolean) {
    this.running = on;
    this.last = performance.now();
  }

  setArchitecture(p: ArchParams) {
    this.studioParams = p;
    const next = buildArchitecture(p);
    if (this.archOut) {
      this.archRoot.remove(this.archOut.a.group);
      this.archOut.a.dispose();
    }
    if (this.arch) this.archOut = { a: this.arch, t: 1 };
    this.arch = next;
    this.archIn = this.opts.reducedMotion ? 1 : 0;
    this.archRoot.add(next.group);
  }

  /** Project the world map places to screen (for HTML labels). */
  private labels(): FrameInfo['labels'] {
    if (!this.world || this.state.map < 0.4) return [];
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    return this.world.places.map((pl) => {
      this.labelVec.copy(pl.pos).setY(0.6).applyMatrix4(this.world!.group.matrixWorld).project(this.cam.camera);
      return { x: (this.labelVec.x * 0.5 + 0.5) * w, y: (-this.labelVec.y * 0.5 + 0.5) * h, visible: this.labelVec.z < 1 };
    });
  }

  private loop(now: number) {
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    if (!this.running || !this.visible) return;
    this.time += dt;
    this.quality.sample(dt);

    // entrance: 1800 ms timeline (see docs/08), starts when the curtain opens
    if (this.introOn) this.intro = Math.min(1, this.intro + dt / 1.8);
    const ledIntro = clamp((this.intro - 0.15) / 0.4);
    const lightIntro = clamp(this.intro / 0.5);
    const camIntro = 1 - Math.pow(1 - clamp(this.intro), 3);

    const p = this.p;
    this.speed = damp(this.speed, Math.min(1, Math.abs(p - this.lastP) / Math.max(dt, 1e-3) * 0.9), 8, dt);
    this.lastP = p;
    const s = this.opts.mode === 'studio' ? this.studioState() : stateAt(p, this.state);

    // resonance: audio level when sound is on
    const lv = audio?.levels(8);
    this.resonance = damp(this.resonance, lv?.rms ? Math.min(1, Math.pow(Math.min(1, lv.rms * 1.8), 1.5)) : 0, 10, dt);
    const beat = audio?.beat() ?? this.time * 2;
    const kick = audio?.playing ? Math.pow(1 - (beat % 1), 4) * Math.min(1, (lv?.bands[0] ?? 0) * 1.6) : 0;

    this.instrument.update({
      assembly: s.assembly, explode: s.explode, tiltX: s.tiltX, stage: s.stage,
      led: s.led * ledIntro, resonance: this.resonance, time: this.time,
    });
    // the threshold glows while the instrument stands as a portal and the camera is still outside
    const portal = clamp((s.tiltX - 0.9) / 0.6) * clamp((s.cam[2] + 2) / 6) * (1 - s.stage);
    this.instrument.membrane.update(portal * (0.5 + 0.5 * clamp(1 - s.cam[2] / 14)), this.time);

    this.frequency.update(s.freq, s.split, this.time, this.resonance, this.waveReader);
    this.gallery?.update(s.gallery, clamp(p - 3, 0, 1) * ((this.opts.gallery?.length ?? 1) - 1), this.time);
    this.world?.update(s.map);
    this.beams.update(clamp((s.stage - 0.55) / 0.4) * (1 - s.matchCut * 0.5) * (1 - s.studio), this.time, beat, 1 + 0.3 * s.stage);

    const h = this.canvas.clientHeight || 800;
    this.particles?.update(p, this.time, this.resonance, this.speed, (h / 900) * this.renderer.getPixelRatio(), (0.45 + 0.4 * clamp(p / 0.6)) * lightIntro * (1 - s.matchCut * 0.7));

    // studio architecture: grows in (Assemble), the previous one sinks (Collapse)
    const studioVis = s.studio;
    this.archRoot.visible = studioVis > 0.01;
    if (this.arch) {
      this.archIn = Math.min(1, this.archIn + dt / 1.1);
      const e = 1 - Math.pow(1 - this.archIn, 4);
      this.arch.group.scale.set(1, Math.max(0.001, e * studioVis), 1);
      this.arch.tick(this.time, beat, this.studioParams.level);
      this.fog.density = damp(this.fog.density, this.arch.fog * studioVis, 3, dt);
    }
    if (this.archOut) {
      this.archOut.t -= dt / 0.6;
      this.archOut.a.group.scale.set(1, Math.max(0.001, this.archOut.t), 1);
      if (this.archOut.t <= 0) {
        this.archRoot.remove(this.archOut.a.group);
        this.archOut.a.dispose();
        this.archOut = null;
      }
    }

    // light follows the pointer a little and breathes with the kick
    const ps = this.cam.pointerSmoothed;
    this.key.intensity = 2.9 * lightIntro * (1 + kick * 0.1);
    this.key.position.set(-6 + ps.x * 0.6, 12, 6 - ps.y * 0.6);
    this.rim.intensity = 1.1 * lightIntro + this.resonance * 0.3;
    this.floor.visible = s.tiltX < 0.2 && s.gallery < 0.5;

    if (this.controls) {
      this.controls.update();
      this.cam.camera.setViewOffset(this.canvas.clientWidth || 1, this.canvas.clientHeight || 1, 0, 0, this.canvas.clientWidth || 1, this.canvas.clientHeight || 1);
      this.cam.camera.updateProjectionMatrix();
    } else {
      // entrance dolly: distance ×1.22 → ×1
      const k = 1 + 0.22 * (1 - camIntro) * (1 - clamp(p));
      if (k !== 1) {
        s.cam = [s.target[0] + (s.cam[0] - s.target[0]) * k, s.target[1] + (s.cam[1] - s.target[1]) * k, s.target[2] + (s.cam[2] - s.target[2]) * k];
      }
      if (this.opts.mobile) this.mobileFraming(s);
      // the stage shakes a hair on every kick
      if (s.stage > 0.5 && kick > 0.01 && !this.opts.reducedMotion) s.cam[1] += kick * 0.035 * s.stage;
      this.cam.apply(s, dt);
    }
    this.backdrop?.update(s.heroPhoto * 0.5 * lightIntro, this.time, this.cam.camera.fov, this.opts.mobile ? 0.62 : 0.9);

    // finishing pass
    this.flash = Math.max(0, this.flash - dt * 2.2);
    if (this.post) {
      const u = this.post.final.uniforms;
      // crossing the threshold: the lens stretches
      const cross = this.opts.mode === 'experience' ? Math.exp(-Math.pow((p - 2.78) / 0.09, 2)) : 0;
      u.uCA.value = this.opts.reducedMotion ? 0 : Math.min(0.03, this.speed * 0.004 + cross * 0.03 + this.flash * 0.012);
      u.uZoom.value = this.opts.reducedMotion ? 0 : cross * 0.22 + this.speed * 0.02;
      u.uFlash.value = this.flash * 0.9 + cross * 0.25;
      u.uTime.value = this.time;
      this.post.bloom.strength = 0.4 + this.resonance * 0.1 + cross * 0.7 + s.stage * 0.1;
      this.post.composer.render(dt);
    } else {
      this.renderer.render(this.scene, this.cam.camera);
    }
    if (this.firstFrame) { this.firstFrame(); this.firstFrame = null; }
    this.onFrame?.({ p, state: s, labels: this.labels() });
  }

  /** Autonomous mobile composition: plan view in the hero, wider shots elsewhere (not a scaled desktop). */
  private mobileFraming(s: WorldState) {
    const inTunnel = s.gallery > 0.2 || s.tiltX > 0.6;
    const k = inTunnel ? 1 : s.map > 0.5 ? 1.25 : 1.55;
    s.cam = [s.target[0] + (s.cam[0] - s.target[0]) * k, s.target[1] + (s.cam[1] - s.target[1]) * k, s.target[2] + (s.cam[2] - s.target[2]) * k];
    const hero = clamp(1 - this.p * 1.4);
    if (hero > 0) {
      const top: [number, number, number] = [2.6, 25, 13.5];
      s.cam = [s.cam[0] + (top[0] - s.cam[0]) * hero, s.cam[1] + (top[1] - s.cam[1]) * hero, s.cam[2] + (top[2] - s.cam[2]) * hero];
    }
    s.fov = Math.max(s.fov, inTunnel ? 58 : 36);
    s.frameX = 0.2 * hero;
  }

  private studioState(): WorldState {
    const s = this.state;
    Object.assign(s, { assembly: 1, explode: 0, tiltX: 0, stage: 0.15 * weight(this.studioParams, 1), led: 0.8, freq: 0, split: 1, gallery: 0, map: 0, studio: 1, heroPhoto: 0, matchCut: 0, fov: 34, frameX: 0, frameY: 0 });
    return s;
  }

  /** Synchronous capture for the poster (render + read in the same task). */
  capture(width: number, height: number): HTMLCanvasElement {
    const prevSize = new THREE.Vector2();
    this.renderer.getSize(prevSize);
    const prevDpr = this.renderer.getPixelRatio();
    const cam = this.cam.camera;
    const prevAspect = cam.aspect;
    this.renderer.setPixelRatio(2); // supersampled: the direct render has no MSAA
    this.renderer.setSize(width, height, false);
    cam.clearViewOffset();
    cam.aspect = width / height;
    cam.updateProjectionMatrix();
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.scene, cam);
    const out = document.createElement('canvas');
    out.width = width; out.height = height;
    out.getContext('2d')!.drawImage(this.renderer.domElement, 0, 0, width, height);
    this.renderer.setPixelRatio(prevDpr);
    this.renderer.setSize(prevSize.x, prevSize.y, false);
    cam.aspect = prevAspect;
    cam.updateProjectionMatrix();
    return out;
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.controls?.dispose();
    this.arch?.dispose();
    this.post?.dispose();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose()); else mat?.dispose();
    });
    this.renderer.dispose();
  }
}
