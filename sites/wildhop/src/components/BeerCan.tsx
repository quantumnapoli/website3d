'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { ambient, fx, pointer, type Quality } from '@/lib/fx';
import { CAN, buildFragmentGeometry, buildLidGeometries, sampleCanSurface } from '@/lib/canGeometry';
import { buildLabelTextures, type LabelTextures } from '@/lib/label';
import { MATH, NOISE } from '@/lib/glsl';
import { patchMaterial, rng } from '@/lib/patch';

// La protagonista: una lattina interamente procedurale.
// Il corpo è fatto di centinaia di frammenti curvi che a riposo combaciano in una superficie continua;
// lo stesso vertex shader li usa per l'assemblaggio (scena 03), l'esplosione (04) e il ritorno (05).

const VERT_PARS = /* glsl */ `
attribute vec3 aCenter;
attribute vec4 aSeed;
attribute vec2 aFrag;
attribute vec3 aBary;
uniform float uBuild;
uniform float uExplode;
uniform float uTwist;
varying vec2 vCanUv;
varying vec3 vBary;
varying float vH;
varying float vSd;
${MATH}
`;

const VERT_TRANSFORM = /* glsl */ `
vCanUv = uv;
vBary = aBary;
vSd = aSeed.x;
vH = position.y / ${CAN.H.toFixed(3)} + 0.5;
{
  vec3 c = aCenter;
  vec3 axis = normalize(aSeed.xyz - 0.5 + vec3(0.0013));
  // assemblaggio: dal basso verso l'alto, ogni frammento arriva dalla nube e si posa
  float b = wh_sat((uBuild - (aFrag.x * 0.74 + aSeed.x * 0.06)) / 0.2);
  float bi = 1.0 - wh_ease(b);
  // esplosione: parte dal centro della lattina e si propaga verso base e collo
  float e = wh_sat(uExplode * 1.22 - (abs(c.y) * 0.12 + aSeed.w * 0.1));
  vec3 local = whPos - c;
  float sc = mix(1.0, 0.42, bi) * smoothstep(0.0, 0.12, b);
  float ang = bi * (5.0 + 9.0 * aSeed.z) + e * (2.5 + 8.0 * aSeed.z);
  local = wh_rotAxis(local, axis, ang) * sc;
  objectNormal = wh_rotAxis(objectNormal, axis, ang);
  float a0 = aSeed.w * WH_TAU;
  float r0 = 1.6 + 3.2 * aSeed.y;
  vec3 scatter = vec3(sin(a0) * r0, c.y * 1.6 + (aSeed.z - 0.5) * 3.0, cos(a0) * r0);
  vec3 cc = mix(c, scatter, bi);
  vec3 dir = normalize(vec3(c.x, c.y * 0.55, c.z) + vec3(0.0001));
  cc += dir * e * (1.1 + 3.3 * aSeed.y);
  // avvitamento attorno all'asse: spirale in arrivo, campo magnetico al ritorno
  float tw = bi * 3.2 + uTwist * e;
  cc = wh_rotY(cc, tw);
  local = wh_rotY(local, tw);
  objectNormal = wh_rotY(objectNormal, tw);
  whPos = cc + local;
}
`;

const FRAG_PARS = /* glsl */ `
uniform sampler2D uBaseTex;
uniform sampler2D uLogoTex;
uniform sampler2D uMaskTex;
uniform float uPaint;
uniform float uLogo;
uniform float uPulse;
uniform float uCrack;
uniform float uCondense;
varying vec2 vCanUv;
varying vec3 vBary;
varying float vH;
varying float vSd;
float whPainted;
float whFoil;
float whGloss;
float whEdge;
vec3 whArt;
${NOISE}
${MATH}
`;

const FRAG_COLOR = /* glsl */ `
{
  vec2 luv = vCanUv;
  float outside = gl_FrontFacing ? 1.0 : 0.0;
  float inPrint = smoothstep(0.0, 0.006, luv.y) * smoothstep(1.0, 0.994, luv.y);
  // il rivestimento sale dal basso con un fronte irregolare
  float pn = snoise(vec3(luv.x * 22.0, luv.y * 9.0, 1.7)) * 0.04;
  float front = uPaint * 1.14 - 0.07;
  float painted = (1.0 - smoothstep(front - 0.01, front + 0.01, luv.y + pn)) * inPrint * outside;
  whEdge = smoothstep(0.035, 0.0, abs(luv.y + pn - front)) * inPrint * outside * step(0.001, uPaint) * step(uPaint, 0.999);
  // il logo si materializza a grana
  float ln = snoise(vec3(luv.x * 64.0, luv.y * 42.0, 4.2)) * 0.5 + 0.5;
  float logoOn = smoothstep(ln * 0.8, ln * 0.8 + 0.2, uLogo);
  vec4 lg = texture2D(uLogoTex, luv) * logoOn;
  vec3 mk = texture2D(uMaskTex, luv).rgb;
  vec3 art = texture2D(uBaseTex, luv).rgb;
  art = art * (1.0 - lg.a) + lg.rgb;
  vec3 alu = vec3(0.80, 0.81, 0.83);
  diffuseColor.rgb = mix(alu, art, painted);
  whPainted = painted;
  whArt = art;
  whFoil = max(mk.r, mk.b * logoOn) * painted;
  whGloss = mk.g * painted;
}
`;

const FRAG_ROUGH = /* glsl */ `
{
  // alluminio spazzolato: micro-riflessi allungati lungo la circonferenza
  float brushed = snoise(vec3(vCanUv.x * 380.0, vCanUv.y * 5.0, 0.0)) * 0.5 + 0.5;
  float rAlu = 0.24 + 0.14 * brushed;
  float rPaint = mix(0.44, 0.17, whGloss);
  rPaint = mix(rPaint, 0.2, whFoil);
  roughnessFactor = mix(rAlu, rPaint, whPainted);
  // velo freddo di condensa
  float mist = snoise(vec3(vCanUv.x * 90.0, vCanUv.y * 60.0, 9.0)) * 0.5 + 0.5;
  roughnessFactor = mix(roughnessFactor, 0.52, uCondense * 0.3 * mist * whPainted);
}
`;

const FRAG_METAL = /* glsl */ `
metalnessFactor = mix(1.0, mix(0.14, 1.0, whFoil), whPainted);
`;

const FRAG_EMISSIVE = /* glsl */ `
{
  // impulso energetico: un anello di luce risale la superficie
  float band = exp(-pow((vH - (uPulse * 1.36 - 0.18)) / 0.045, 2.0));
  float wake = smoothstep(0.0, 0.3, (uPulse * 1.36 - 0.18) - vH) * (1.0 - uPulse);
  vec3 energy = mix(vec3(1.0, 0.42, 0.0), vec3(1.0, 0.9, 0.35), band);
  totalEmissiveRadiance += energy * (band * 6.0 + wake * 0.25);
  // l'energia filtra dalle giunzioni tra i frammenti
  float edge = min(vBary.x, min(vBary.y, vBary.z));
  float seam = smoothstep(0.05, 0.0, edge);
  float lit = mix(smoothstep(0.0, 0.3, (uPulse * 1.36 - 0.18) - vH), 1.0, uCrack * uCrack);
  totalEmissiveRadiance += vec3(1.0, 0.5, 0.04) * seam * seam * uCrack * lit * (0.25 + 5.5 * vSd * vSd);
  // i colori pieni del brand restano saturi anche in ombra
  totalEmissiveRadiance += whArt * 0.16 * whPainted * (1.0 - whFoil);
  // fronte incandescente del rivestimento
  totalEmissiveRadiance += vec3(1.0, 0.84, 0.0) * whEdge * 4.0;
}
`;

type Props = { quality: Quality; onReady: () => void };

export function BeerCan({ quality, onReady }: Props) {
  const gl = useThree((s) => s.gl);
  const [textures, setTextures] = useState<LabelTextures | null>(null);
  const root = useRef<THREE.Group>(null!);

  useEffect(() => {
    let alive = true;
    let built: LabelTextures | null = null;
    buildLabelTextures(quality.labelWidth, Math.min(8, gl.capabilities.getMaxAnisotropy())).then((t) => {
      built = t;
      if (alive) {
        setTextures(t);
        onReady();
      } else {
        Object.values(t).forEach((x) => x.dispose());
      }
    });
    return () => {
      alive = false;
      if (built) Object.values(built).forEach((x) => x.dispose());
    };
  }, [gl, quality.labelWidth, onReady]);

  const parts = useMemo(() => {
    if (!textures) return null;
    textures.logo.premultiplyAlpha = true;
    textures.logo.needsUpdate = true;

    const uniforms = {
      uBuild: { value: 0 },
      uExplode: { value: 0 },
      uTwist: { value: 0 },
      uBaseTex: { value: textures.base },
      uLogoTex: { value: textures.logo },
      uMaskTex: { value: textures.mask },
      uPaint: { value: 0 },
      uLogo: { value: 0 },
      uPulse: { value: 0 },
      uCrack: { value: 0 },
      uCondense: { value: 0 },
    };

    // --- corpo a frammenti
    const { geometry } = buildFragmentGeometry(quality.fragAround, quality.fragSub);
    const bodyMat = patchMaterial(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        metalness: 1,
        roughness: 0.3,
        clearcoat: 0.55,
        clearcoatRoughness: 0.22,
        envMapIntensity: 1.15,
        side: THREE.DoubleSide,
      }),
      {
        key: 'wh-can-body',
        uniforms,
        vertexPars: VERT_PARS,
        vertexTransform: VERT_TRANSFORM,
        fragmentPars: FRAG_PARS,
        color: FRAG_COLOR,
        roughness: FRAG_ROUGH,
        metalness: FRAG_METAL,
        emissive: FRAG_EMISSIVE,
      },
    );
    const body = new THREE.Mesh(geometry, bodyMat);
    body.frustumCulled = false;

    // --- coperchio rigido: aggraffatura, pannello, incisione, linguetta, rivetto
    const lidGeo = buildLidGeometries(quality.mobile ? 72 : 128);
    const alu = new THREE.MeshPhysicalMaterial({
      color: 0xd4d6d9,
      metalness: 1,
      roughness: 0.27,
      envMapIntensity: 1.2,
      side: THREE.DoubleSide,
    });
    const aluBright = new THREE.MeshPhysicalMaterial({
      color: 0xe6e7ea,
      metalness: 1,
      roughness: 0.16,
      envMapIntensity: 1.35,
    });
    const lidPivot = new THREE.Group(); // ruota attorno all'asse durante il ritorno
    const lid = new THREE.Group();
    const tab = new THREE.Group();
    tab.position.set(0, lidGeo.top, 0.062);
    const tabMesh = new THREE.Mesh(lidGeo.tab, aluBright);
    const rivet = new THREE.Mesh(lidGeo.rivet, aluBright);
    tabMesh.position.set(0, -lidGeo.top, -0.062);
    rivet.position.set(0, -lidGeo.top, -0.062);
    tab.add(tabMesh, rivet);
    lid.add(new THREE.Mesh(lidGeo.seam, alu), new THREE.Mesh(lidGeo.lid, alu), new THREE.Mesh(lidGeo.score, aluBright), tab);
    lidPivot.add(lid);

    // --- condensa: gocce istanziate adagiate sulla superficie
    const rand = rng(77);
    const dropGeo = new THREE.SphereGeometry(1, 10, 8);
    dropGeo.scale(1, 1, 0.42);
    const thresholds = new Float32Array(quality.condensation);
    dropGeo.setAttribute('aTh', new THREE.InstancedBufferAttribute(thresholds, 1));
    const condUniforms = { uCondense: uniforms.uCondense };
    const dropMat = patchMaterial(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        metalness: 0,
        roughness: 0.03,
        ior: 1.33,
        transparent: true,
        opacity: 0.3,
        envMapIntensity: 1.5,
        depthWrite: false,
      }),
      {
        key: 'wh-condensation',
        uniforms: condUniforms,
        vertexPars: 'attribute float aTh;\nuniform float uCondense;',
        vertexTransform: 'whPos *= smoothstep(aTh, aTh + 0.25, uCondense * 1.25);',
      },
    );
    const condensation = new THREE.InstancedMesh(dropGeo, dropMat, quality.condensation);
    condensation.frustumCulled = false;
    const m = new THREE.Matrix4();
    const x = new THREE.Vector3();
    const y = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    const scale = new THREE.Vector3();
    for (let i = 0; i < quality.condensation; i++) {
      const s = sampleCanSurface(rand, 0.2, 2.16);
      const z = s.normal;
      x.crossVectors(up, z).normalize();
      y.crossVectors(z, x).normalize();
      const size = 0.003 + 0.011 * Math.pow(rand(), 2.6);
      const drip = 1 + (rand() > 0.82 ? 0.6 + rand() * 1.4 : rand() * 0.25);
      scale.set(size, size * drip, size);
      m.makeBasis(x, y, z).scale(scale).setPosition(s.position);
      condensation.setMatrixAt(i, m);
      thresholds[i] = rand();
    }
    condensation.instanceMatrix.needsUpdate = true;
    condensation.renderOrder = 2;

    const group = new THREE.Group();
    group.add(body, lidPivot, condensation);
    return { group, body, lidPivot, lid, tab, condensation, uniforms, bodyMat, alu, aluBright, dropMat, dropGeo, geometry, lidGeo };
  }, [textures, quality]);

  useEffect(
    () => () => {
      if (!parts) return;
      parts.geometry.dispose();
      parts.dropGeo.dispose();
      Object.values(parts.lidGeo).forEach((g) => g instanceof THREE.BufferGeometry && g.dispose());
      [parts.bodyMat, parts.alu, parts.aluBright, parts.dropMat].forEach((mat) => mat.dispose());
    },
    [parts],
  );

  useFrame(() => {
    if (!parts) return;
    const u = parts.uniforms;
    u.uBuild.value = fx.build;
    u.uExplode.value = fx.explode;
    u.uTwist.value = fx.twist;
    u.uPaint.value = fx.paint;
    u.uLogo.value = fx.logo;
    u.uPulse.value = fx.pulse;
    u.uCrack.value = fx.crack;
    u.uCondense.value = fx.condense;

    parts.body.visible = fx.build > 0.001;
    parts.condensation.visible = fx.condense > 0.001;

    // coperchio: scende e si chiude; con l'esplosione salta via in blocco e poi ritorna
    const lidK = THREE.MathUtils.smoothstep(fx.lid, 0, 1);
    const e = fx.explode;
    parts.lidPivot.visible = fx.lid > 0.001;
    parts.lidPivot.rotation.y = fx.twist * e;
    parts.lid.position.set(0.5 * e, (1 - lidK) * 1.3 + e * 2.5, 0.9 * e);
    parts.lid.rotation.set((1 - lidK) * -0.9 + e * 2.4, 0, e * 1.3);
    parts.lid.scale.setScalar(0.25 + 0.75 * lidK);
    const tabK = Math.max(0.0001, fx.tab);
    parts.tab.scale.setScalar(tabK);
    parts.tab.rotation.y = (1 - fx.tab) * 2.2;

    // rotazione di regia + risposta al puntatore (non interferisce con lo scroll)
    const g = root.current;
    g.rotation.y = fx.canRot + pointer.sx * 0.22;
    g.rotation.x = -pointer.sy * 0.07;
    g.rotation.z = -pointer.sx * 0.035;
    g.position.y = Math.sin(ambient.time * 0.9) * 0.018;
  });

  return <group ref={root}>{parts && <primitive object={parts.group} />}</group>;
}
