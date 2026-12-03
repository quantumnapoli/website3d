'use client';

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { CAN, getCanGeometry } from '@/lib/canGeometry';
import { applyLabel, disposeCanMaterials, makeCanMaterials } from '@/lib/canMaterials';
import { COUNT, FLAVOURS } from '@/lib/flavours';
import { pointer, type Quality } from '@/lib/fx';
import { getLabelTextures, loadLabelFonts } from '@/lib/label';
import { spinFx, stepSpin } from '@/lib/spin';
import { Studio } from './Lighting';

// La giostra: terzo canvas trasparente, sopra i colori CSS della sezione. Renderizza solo mentre la
// sezione è in vista; geometria ed etichette sono le stesse del palco (cache di modulo, vedi lib/).

const rad = THREE.MathUtils.degToRad;
const FOV = 22;
const ELEVATION = rad(10);
const TAU = Math.PI * 2;
// stessa luce fissa da sinistra della scheda prodotto
const SUN = new THREE.Vector3(Math.cos(0.9) * Math.sin(-0.75), Math.sin(0.9), Math.cos(0.9) * Math.cos(-0.75));

const SHADOW_VERT = /* glsl */ `
varying vec2 vWorld;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

// ombra analitica di una lattina (come in Floor.tsx e nella scheda), centrata sulla sua base
const SHADOW_FRAG = /* glsl */ `
uniform vec3 uSun;
uniform vec2 uCenter;
uniform float uLift;
uniform float uRadius;
uniform float uTall;
uniform vec3 uColor;
uniform float uStrength;
varying vec2 vWorld;

void main(){
  vec2 p = vWorld - uCenter;
  vec2 slope = uSun.xz / uSun.y;
  vec2 a = -slope * uLift;
  vec2 b = -slope * (uLift + uTall);
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  float d = length(pa - ba * h) - uRadius;
  float soft = 0.01 + 0.05 * (uLift + uTall * h);
  float shade = 1.0 - smoothstep(-soft, soft, d);
  shade *= mix(1.0, 0.62, h) / (1.0 + 0.55 * uLift);
  float c = 1.0 - smoothstep(uRadius - 0.07, uRadius + 0.2, length(p));
  c *= 0.5 * (1.0 - smoothstep(0.0, 0.3, uLift));
  gl_FragColor = vec4(uColor, max(shade, c) * uStrength);
}
`;

type Rig = { ring: THREE.Group; tilt: THREE.Group; self: THREE.Group };

function Turntable({ quality, onPick, onHover }: Pick<Props, 'quality' | 'onPick' | 'onHover'>) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const advance = useThree((s) => s.advance);
  const rigs = useRef<(Partial<Rig> | null)[]>(FLAVOURS.map(() => ({})));
  const shadows = useRef<(THREE.Mesh | null)[]>([]);
  const state = useRef({ time: 0, px: 0, py: 0 });

  const geo = useMemo(() => getCanGeometry(quality.segments), [quality.segments]);
  const floor = useMemo(() => new THREE.PlaneGeometry(5, 5).rotateX(-Math.PI / 2), []);
  const mats = useMemo(() => FLAVOURS.map((f) => makeCanMaterials(f, [])), []);
  const shadowMats = useMemo(
    () =>
      FLAVOURS.map(
        () =>
          new THREE.ShaderMaterial({
            vertexShader: SHADOW_VERT,
            fragmentShader: SHADOW_FRAG,
            transparent: true,
            depthWrite: false,
            uniforms: {
              uSun: { value: SUN },
              uCenter: { value: new THREE.Vector2() },
              uLift: { value: 0 },
              uRadius: { value: CAN.R * 0.985 },
              uTall: { value: CAN.H },
              uColor: { value: new THREE.Color(0.075, 0.03, 0.09) },
              uStrength: { value: 0.3 },
            },
          }),
      ),
    [],
  );

  // etichette, poi due frame a vuoto: shader e texture pronti prima che la sezione arrivi in vista
  useEffect(() => {
    let alive = true;
    loadLabelFonts().then(() => {
      if (!alive) return;
      const aniso = Math.min(8, gl.capabilities.getMaxAnisotropy());
      FLAVOURS.forEach((f, i) => applyLabel(mats[i], getLabelTextures(f, quality.labelWidth, aniso)));
      advance(performance.now(), false);
      advance(performance.now(), false);
    });
    return () => {
      alive = false;
    };
  }, [gl, mats, quality.labelWidth, advance]);

  useEffect(
    () => () => {
      mats.forEach(disposeCanMaterials);
      shadowMats.forEach((m) => m.dispose());
      floor.dispose();
    },
    [mats, shadowMats, floor],
  );

  useFrame((three, delta) => {
    const dt = Math.min(delta, 0.05);
    const s = state.current;
    s.time += dt;
    stepSpin(dt);
    const still = spinFx.reduced;

    // inquadratura: la lattina davanti occupa una frazione fissa dell'altezza; su mobile le due laterali
    // restano tagliate a metà dai bordi, su schermo largo si vede tutto il piatto
    const camera = three.camera as THREE.PerspectiveCamera;
    const aspect = three.size.width / three.size.height;
    const mobile = three.size.width < 900;
    const radius = mobile ? 1.7 : 2.1;
    const frac = mobile ? Math.min(0.4, 0.8 * aspect) : Math.min(0.5, 0.42 * aspect);
    const centre = mobile ? 0.49 : 0.55;
    const tanV = Math.tan(rad(FOV) / 2);
    const r = CAN.H / (2 * tanV * frac);
    const ty = CAN.H / 2 - ((1 - 2 * centre) * r * tanV) / Math.cos(ELEVATION);
    const k = 1 - Math.exp(-dt * 4);
    s.px += ((still ? 0 : pointer.x) - s.px) * k;
    s.py += ((still ? 0 : pointer.y) - s.py) * k;
    camera.position.set(s.px * 0.45, ty + Math.sin(ELEVATION) * r + s.py * 0.25, Math.cos(ELEVATION) * r);
    camera.lookAt(0, ty, -0.2);
    camera.updateMatrixWorld();

    const a = spinFx.a;
    const f = a - Math.floor(a);
    // tra una sosta e l'altra le lattine saltano e fanno una piroetta; lanciate forte si piegano verso
    // l'esterno (forza centrifuga) e la cima resta indietro rispetto al moto
    const hop = still ? 0 : 0.3 * Math.sin(Math.PI * f);
    const turn = still ? 0 : TAU * f * f * (3 - 2 * f);
    const lean = still ? 0 : Math.min(0.2, Math.abs(spinFx.va) * 0.045);
    const lag = still ? 0 : Math.max(-0.16, Math.min(0.16, -spinFx.va * 0.04));

    for (let i = 0; i < COUNT; i++) {
      const rig = rigs.current[i];
      if (!rig?.ring || !rig.tilt || !rig.self) continue;
      const rel = ((((i - a + 2) % COUNT) + COUNT) % COUNT) - 2; // [-2, 2): 0 davanti, +1 a destra
      const theta = rel * (Math.PI / 2);
      const x = radius * Math.sin(theta);
      const z = radius * Math.cos(theta) - radius;
      const y = hop + 0.16 * spinFx.lift[i];
      const facing = Math.max(0, 1 - Math.abs(rel)); // 1 per quella davanti
      const sway = still ? 0 : Math.sin(s.time * 0.6) * 0.22 * facing;

      rig.ring.position.set(x, y, z);
      rig.ring.rotation.y = theta;
      rig.tilt.rotation.set(lean, 0, lag);
      rig.self.rotation.y = 0.3 + turn + sway + 0.4 * spinFx.lift[i];

      const sm = shadowMats[i];
      sm.uniforms.uCenter.value.set(x, z);
      sm.uniforms.uLift.value = y;
      const sh = shadows.current[i];
      if (sh) sh.position.set(x, 0, z);
    }

    scene.environmentRotation.y = 0.4 + s.px * 0.5;
    spinFx.paint?.();
  }, -1);

  const pick = (i: number) => (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 6) return; // era un trascinamento
    onPick(i);
  };
  const over = (i: number) => (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (e.pointerType !== 'mouse') return;
    spinFx.hover = i;
    onHover(true);
  };
  const out = (i: number) => () => {
    if (spinFx.hover !== i) return;
    spinFx.hover = -1;
    onHover(false);
  };

  return (
    <>
      <directionalLight position={[SUN.x * 12, SUN.y * 12, SUN.z * 12]} color="#fffaf0" intensity={1.5} />
      <directionalLight position={[0, 3, 12]} color="#ffffff" intensity={0.25} />
      {FLAVOURS.map((f, i) => (
        <mesh
          key={`s-${f.id}`}
          ref={(el) => {
            shadows.current[i] = el;
          }}
          geometry={floor}
          material={shadowMats[i]}
          renderOrder={-1}
          frustumCulled={false}
          raycast={() => null}
        />
      ))}
      {FLAVOURS.map((f, i) => (
        <group
          key={f.id}
          ref={(el) => {
            rigs.current[i]!.ring = el ?? undefined;
          }}
          onClick={pick(i)}
          onPointerOver={over(i)}
          onPointerOut={out(i)}
        >
          <group
            ref={(el) => {
              if (el) el.rotation.order = 'ZXY';
              rigs.current[i]!.tilt = el ?? undefined;
            }}
          >
            <group
              position={[0, CAN.H / 2, 0]}
              ref={(el) => {
                rigs.current[i]!.self = el ?? undefined;
              }}
            >
              <mesh geometry={geo.body} material={mats[i].body} />
              <mesh geometry={geo.seam} material={mats[i].lid} />
              <mesh geometry={geo.lid} material={mats[i].lid} />
              <mesh geometry={geo.score} material={mats[i].score} />
              <mesh geometry={geo.tab} material={mats[i].alu} />
              <mesh geometry={geo.rivet} material={mats[i].alu} />
            </group>
          </group>
        </group>
      ))}
    </>
  );
}

type Props = {
  quality: Quality;
  /** vero mentre la sezione è in vista e la scheda prodotto non la copre */
  active: boolean;
  /** tocco o clic su una lattina (non dopo un trascinamento) */
  onPick: (i: number) => void;
  /** il mouse è sopra una lattina */
  onHover: (on: boolean) => void;
};

export default function SpinCanvas({ quality, active, onPick, onHover }: Props) {
  useEffect(() => {
    spinFx.live = active;
    return () => {
      spinFx.live = false;
    };
  }, [active]);

  return (
    <Canvas
      className="spin__canvas !absolute inset-0"
      frameloop={active ? 'always' : 'never'}
      dpr={Math.min(quality.dpr[1], typeof window === 'undefined' ? 1 : window.devicePixelRatio)}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance', stencil: false, toneMapping: THREE.NeutralToneMapping }}
      camera={{ fov: FOV, near: 0.5, far: 80, position: [0, 2, 14] }}
      onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
    >
      <Studio mobile={quality.mobile} />
      <Turntable quality={quality} onPick={onPick} onHover={onHover} />
    </Canvas>
  );
}
