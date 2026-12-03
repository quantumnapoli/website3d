'use client';

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { CAN, getCanGeometry } from '@/lib/canGeometry';
import { applyLabel, disposeCanMaterials, makeCanMaterials } from '@/lib/canMaterials';
import { COUNT, FLAVOURS } from '@/lib/flavours';
import { pointer, type Quality } from '@/lib/fx';
import { getLabelTextures, loadLabelFonts } from '@/lib/label';
import { sheetFx, sheetLine } from '@/lib/sheet';
import { Studio } from './Lighting';

// La lattina della scheda prodotto: un secondo canvas trasparente, fermo finché la scheda è chiusa.
// Le quattro lattine stanno tutte nello stesso punto; se ne vede una, oppure due durante un taglio:
// quella che entra da un lato della linea, quella che esce dall'altro. Il piano di taglio passa per
// l'occhio della camera e per la linea disegnata in CSS, quindi colore e lattina cambiano a registro.

const rad = THREE.MathUtils.degToRad;
const FOV = 20;
const ELEVATION = rad(9);
// luce fissa da sinistra, come negli scatti di prodotto: ombra corta verso destra
const SUN = new THREE.Vector3(Math.cos(0.9) * Math.sin(-0.75), Math.sin(0.9), Math.cos(0.9) * Math.cos(-0.75));
const OFF = 1e5; // piano che non toglie nulla
const UP = new THREE.Vector3(0, 1, 0);

const SHADOW_VERT = /* glsl */ `
#include <clipping_planes_pars_vertex>
varying vec2 vWorld;
void main(){
  #include <begin_vertex>
  vWorld = (modelMatrix * vec4(transformed, 1.0)).xz;
  #include <project_vertex>
  #include <clipping_planes_vertex>
}
`;

// stessa ombra analitica del palco (vedi Floor.tsx), per una lattina sola
const SHADOW_FRAG = /* glsl */ `
#include <clipping_planes_pars_fragment>
uniform vec3 uSun;
uniform float uLift;
uniform float uRadius;
uniform float uTall;
uniform vec3 uColor;
uniform float uStrength;
varying vec2 vWorld;

void main(){
  #include <clipping_planes_fragment>
  vec2 slope = uSun.xz / uSun.y;
  vec2 a = -slope * uLift;
  vec2 b = -slope * (uLift + uTall);
  vec2 pa = vWorld - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  float d = length(pa - ba * h) - uRadius;
  float soft = 0.01 + 0.05 * (uLift + uTall * h);
  float shade = 1.0 - smoothstep(-soft, soft, d);
  shade *= mix(1.0, 0.62, h) / (1.0 + 0.55 * uLift);
  float c = 1.0 - smoothstep(uRadius - 0.07, uRadius + 0.2, length(vWorld));
  c *= 0.5 * (1.0 - smoothstep(0.0, 0.3, uLift));
  gl_FragColor = vec4(uColor, max(shade, c) * uStrength);
}
`;

function Viewer({ quality }: { quality: Quality }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const advance = useThree((s) => s.advance);
  const groups = useRef<(THREE.Group | null)[]>([]);
  const shadow = useRef<THREE.Mesh>(null);
  // vero durante il riscaldamento: tutte le lattine visibili, così texture e shader sono già pronti
  const warm = useRef(false);
  const state = useRef({ x: 0, y: 0, time: 0 });

  const geo = useMemo(() => getCanGeometry(quality.segments), [quality.segments]);
  const floor = useMemo(() => new THREE.PlaneGeometry(16, 12).rotateX(-Math.PI / 2), []);
  const planes = useMemo(
    () => ({
      cans: FLAVOURS.map(() => new THREE.Plane(UP.clone(), OFF)),
      shadow: new THREE.Plane(UP.clone(), OFF),
      // lato di chi entra e lato di chi esce, ricalcolati a ogni frame del taglio
      enter: new THREE.Plane(UP.clone(), OFF),
      leave: new THREE.Plane(UP.clone(), OFF),
    }),
    [],
  );
  const tmp = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), n: new THREE.Vector3() }), []);
  const mats = useMemo(() => FLAVOURS.map((f, i) => makeCanMaterials(f, [planes.cans[i]])), [planes]);
  const shadowMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SHADOW_VERT,
        fragmentShader: SHADOW_FRAG,
        transparent: true,
        depthWrite: false,
        clipping: true,
        clippingPlanes: [planes.shadow],
        uniforms: {
          uSun: { value: SUN },
          uLift: { value: 0 },
          uRadius: { value: CAN.R * 0.985 },
          uTall: { value: CAN.H },
          uColor: { value: new THREE.Color(0.075, 0.03, 0.09) },
          uStrength: { value: 0.3 },
        },
      }),
    [planes],
  );

  // etichette (le stesse texture del palco, vedi lib/label), poi due frame a vuoto: ambiente, shader e
  // texture si preparano adesso e non al primo taglio
  useEffect(() => {
    let alive = true;
    loadLabelFonts().then(() => {
      if (!alive) return;
      const aniso = Math.min(8, gl.capabilities.getMaxAnisotropy());
      FLAVOURS.forEach((f, i) => applyLabel(mats[i], getLabelTextures(f, quality.labelWidth, aniso)));
      warm.current = true;
      advance(performance.now(), false);
      advance(performance.now(), false);
      warm.current = false;
    });
    return () => {
      alive = false;
    };
  }, [gl, mats, quality.labelWidth, advance]);

  useEffect(
    () => () => {
      mats.forEach(disposeCanMaterials);
      shadowMat.dispose();
      floor.dispose();
    },
    [mats, shadowMat, floor],
  );

  useFrame((three, delta) => {
    const dt = Math.min(delta, 0.05);
    const s = state.current;
    s.time += dt;
    const camera = three.camera as THREE.PerspectiveCamera;
    const aspect = three.size.width / three.size.height;

    // inquadratura: la lattina occupa una frazione fissa dell'altezza. Su schermo largo sta al centro,
    // tra i due blocchi di testo; su mobile sta in alto, sopra il pannello dei dettagli (vedi sheet.css)
    const mobile = three.size.width < 900;
    const frac = mobile ? Math.min(0.41, 1.1 * aspect) : Math.min(0.6, 0.472 * aspect);
    const centre = mobile ? 0.36 : 0.565;
    const tanV = Math.tan(rad(FOV) / 2);
    const r = CAN.H / (2 * tanV * frac);
    const ty = CAN.H / 2 - ((1 - 2 * centre) * r * tanV) / Math.cos(ELEVATION);
    camera.position.set(0, ty + Math.sin(ELEVATION) * r, Math.cos(ELEVATION) * r);
    camera.lookAt(0, ty, 0);
    camera.updateMatrixWorld();

    // puntatore smorzato: la lattina lo segue di qualche grado
    const k = 1 - Math.exp(-dt * 4.5);
    s.x += ((quality.reducedMotion ? 0 : pointer.x) - s.x) * k;
    s.y += ((quality.reducedMotion ? 0 : pointer.y) - s.y) * k;

    // inerzia dopo il trascinamento
    if (!sheetFx.dragging && !sheetFx.cutting) {
      sheetFx.spin += sheetFx.velocity * dt;
      sheetFx.velocity *= Math.exp(-dt * 2.6);
    }

    // linea di taglio e piani: passano per l'occhio e per la linea sullo schermo
    sheetLine(aspect);
    const { current, incoming, cutting } = sheetFx;
    if (cutting) {
      tmp.a.set(sheetFx.top * 2 - 1, 1, 0.5).unproject(camera).sub(camera.position);
      tmp.b.set(sheetFx.bottom * 2 - 1, -1, 0.5).unproject(camera).sub(camera.position);
      tmp.n.crossVectors(tmp.a, tmp.b).normalize(); // punta a sinistra della linea
      if (sheetFx.dir < 0) tmp.n.negate(); // ora punta verso il lato di chi entra
      planes.enter.normal.copy(tmp.n);
      planes.enter.constant = -tmp.n.dot(camera.position);
      planes.leave.normal.copy(tmp.n).negate();
      planes.leave.constant = -planes.enter.constant;
    }
    const none = (p: THREE.Plane) => {
      p.normal.copy(UP);
      p.constant = OFF;
    };

    const switching = cutting && current >= 0 && incoming >= 0;
    // durante un cambio le due lattine saltano insieme: sono lo stesso oggetto con due vesti
    const hop = switching && !quality.reducedMotion ? 0.3 * Math.sin(Math.PI * sheetFx.p) : 0;
    const sway = quality.reducedMotion ? 0 : Math.sin(s.time * 0.55) * 0.28;
    let any = false;
    for (let i = 0; i < COUNT; i++) {
      const g = groups.current[i];
      if (!g) continue;
      const on = warm.current || i === current || i === incoming;
      g.visible = on;
      if (cutting && i === incoming) planes.cans[i].copy(planes.enter);
      else if (cutting && i === current) planes.cans[i].copy(planes.leave);
      else none(planes.cans[i]);
      if (!on) continue;
      any = true;
      g.position.set(0, CAN.H / 2 + hop, 0);
      g.rotation.set(-s.y * 0.05, 0.3 + sheetFx.spin + sway + s.x * 0.25, -s.x * 0.03);
    }

    // l'ombra è una sola (le due lattine coincidono); in apertura e chiusura resta dal lato della scheda
    if (shadow.current) shadow.current.visible = any;
    shadowMat.uniforms.uLift.value = hop;
    if (cutting && current < 0) planes.shadow.copy(planes.enter);
    else if (cutting && incoming < 0) planes.shadow.copy(planes.leave);
    else none(planes.shadow);

    scene.environmentRotation.y = 0.4 + s.x * 0.5;

    // i ritagli CSS si ridisegnano qui, nello stesso frame del canvas
    sheetFx.paint?.();
  }, -1);

  return (
    <>
      <directionalLight position={[SUN.x * 12, SUN.y * 12, SUN.z * 12]} color="#fffaf0" intensity={1.5} />
      <directionalLight position={[0, 3, 12]} color="#ffffff" intensity={0.25} />
      <mesh ref={shadow} geometry={floor} material={shadowMat} renderOrder={-1} frustumCulled={false} />
      {FLAVOURS.map((f, i) => (
        <group
          key={f.id}
          ref={(el) => {
            if (el) el.rotation.order = 'ZXY';
            groups.current[i] = el;
          }}
        >
          <mesh geometry={geo.body} material={mats[i].body} />
          <mesh geometry={geo.seam} material={mats[i].lid} />
          <mesh geometry={geo.lid} material={mats[i].lid} />
          <mesh geometry={geo.score} material={mats[i].score} />
          <mesh geometry={geo.tab} material={mats[i].alu} />
          <mesh geometry={geo.rivet} material={mats[i].alu} />
        </group>
      ))}
    </>
  );
}

type Props = {
  quality: Quality;
  /** vero mentre la scheda è aperta: solo allora il canvas renderizza */
  active: boolean;
};

export default function ProductViewer({ quality, active }: Props) {
  useEffect(() => {
    sheetFx.live = active;
    return () => {
      sheetFx.live = false;
    };
  }, [active]);

  return (
    <Canvas
      className="sheet__canvas !absolute inset-0"
      style={{ pointerEvents: 'none' }}
      frameloop={active ? 'always' : 'never'}
      dpr={Math.min(quality.dpr[1], typeof window === 'undefined' ? 1 : window.devicePixelRatio)}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance', stencil: false, toneMapping: THREE.NeutralToneMapping }}
      camera={{ fov: FOV, near: 0.5, far: 80, position: [0, 2, 11] }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0);
        gl.localClippingEnabled = true;
      }}
    >
      <Studio mobile={quality.mobile} />
      <Viewer quality={quality} />
    </Canvas>
  );
}
