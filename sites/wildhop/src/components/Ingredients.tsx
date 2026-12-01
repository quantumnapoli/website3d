'use client';

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { ambient, fx, type Quality } from '@/lib/fx';
import { INGREDIENT_PATH, MATH } from '@/lib/glsl';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { patchMaterial, rng } from '@/lib/patch';

// Ingredienti procedurali, istanziati: coni di luppolo (brattee sovrapposte) e chicchi di malto.
// Escono a spirale dal vortice, orbitano attorno alla camera, convergono al centro e diventano metallo.

type Acc = { pos: number[]; col: number[] };

function appendGeometry(acc: Acc, geo: THREE.BufferGeometry, color: (y: number) => [number, number, number]) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    acc.pos.push(p.getX(i), p.getY(i), p.getZ(i));
    acc.col.push(...color(p.getY(i)));
  }
  if (g !== geo) g.dispose();
  geo.dispose();
}

function finish(acc: Acc) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(acc.pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(acc.col, 3));
  // vertici coincidenti fusi: normali lisce dentro ogni brattea, niente aspetto sfaccettato
  const merged = mergeVertices(geo, 1e-4);
  geo.dispose();
  merged.computeVertexNormals();
  return merged;
}

/** Cono di luppolo: brattee a scaglie disposte su un ovoide, più strette verso la punta. */
function buildHop() {
  const acc: Acc = { pos: [], col: [] };
  const rand = rng(31);
  const L = 1.0;
  const rows = 9;
  const perRow = 5;
  const bodyR = (t: number) => 0.34 * Math.pow(Math.sin(Math.PI * (0.07 + 0.88 * Math.min(1, Math.max(0, t)))), 0.8);
  const U = 4; // suddivisioni in larghezza
  const V = 4; // suddivisioni in lunghezza
  const dark = [0.018, 0.062, 0.006];
  const light = [0.17, 0.3, 0.035];
  for (let r = 0; r < rows; r++) {
    const t0 = (r / rows) * 0.9;
    const len = 0.3 - 0.08 * (r / rows);
    for (let k = 0; k < perRow; k++) {
      const phi0 = ((k + (r % 2) * 0.5) / perRow) * Math.PI * 2 + r * 0.21;
      const tint = 0.85 + rand() * 0.3;
      const W = (Math.PI / perRow) * 1.3;
      const grid: THREE.Vector3[][] = [];
      const cols: number[][][] = [];
      for (let iq = 0; iq <= V; iq++) {
        const q = iq / V;
        const tt = t0 + (q * len) / L;
        const y = L / 2 - tt * L;
        const w = W * (0.5 + 0.5 * Math.sin(Math.PI * Math.pow(q, 0.8))) * (1 - Math.pow(q, 3));
        grid.push([]);
        cols.push([]);
        for (let is = 0; is <= U; is++) {
          const s = (is / U) * 2 - 1;
          const ang = phi0 + s * w;
          const rad = bodyR(tt) * (0.9 + 0.2 * q) + 0.015 + 0.06 * q * q - 0.04 * s * s * (1 - q);
          grid[iq].push(new THREE.Vector3(Math.sin(ang) * rad, y, Math.cos(ang) * rad));
          const m = Math.min(1, q * 1.15 + 0.1 * (1 - Math.abs(s)));
          cols[iq].push([0, 1, 2].map((c) => (dark[c] + (light[c] - dark[c]) * m) * tint));
        }
      }
      for (let iq = 0; iq < V; iq++) {
        for (let is = 0; is < U; is++) {
          const quad = [
            [iq, is],
            [iq + 1, is],
            [iq, is + 1],
            [iq, is + 1],
            [iq + 1, is],
            [iq + 1, is + 1],
          ];
          for (const [a, b] of quad) {
            const p = grid[a][b];
            acc.pos.push(p.x, p.y, p.z);
            acc.col.push(...cols[a][b]);
          }
        }
      }
    }
  }
  // nucleo scuro (chiude le fessure tra le brattee) e picciolo
  const core = new THREE.SphereGeometry(1, 12, 10);
  core.scale(0.25, 0.47, 0.25);
  appendGeometry(acc, core, () => [0.012, 0.035, 0.004]);
  const stem = new THREE.CylinderGeometry(0.022, 0.034, 0.2, 6);
  stem.translate(0, L / 2 + 0.06, 0);
  appendGeometry(acc, stem, () => [0.05, 0.09, 0.012]);
  return finish(acc);
}

/** Chicco di malto: ellissoide appuntito con il solco ventrale. */
function buildMalt() {
  const acc: Acc = { pos: [], col: [] };
  const geo = new THREE.SphereGeometry(1, 18, 12);
  const p = geo.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const taper = 0.72 + 0.28 * (1 - Math.abs(y));
    const phi = Math.atan2(x, z);
    const crease = 1 - 0.32 * Math.exp(-Math.pow(phi / 0.42, 2)) * (1 - y * y);
    p.setXYZ(i, x * 0.43 * taper * crease, y, z * 0.36 * taper * crease);
  }
  appendGeometry(acc, geo, (y) => {
    const k = 1 - 0.35 * Math.pow(Math.abs(y), 3);
    return [0.5 * k, 0.24 * k, 0.045 * k];
  });
  return finish(acc);
}

const VERT_PARS = /* glsl */ `
attribute vec4 aSeed;
attribute vec4 aAxis; // xyz asse di rotazione, w scala
uniform float uTime;
${MATH}
${INGREDIENT_PATH}
`;

const VERT_TRANSFORM = /* glsl */ `
{
  float life;
  vec3 ip = wh_ingredient(aSeed, life);
  vec3 ax = normalize(aAxis.xyz);
  float ra = aSeed.y * 20.0 + uOrbit * (aSeed.x - 0.5) * 3.2 + uTime * 0.28 * (aSeed.z - 0.3);
  whPos = wh_rotAxis(whPos, ax, ra) * (aAxis.w * life) + ip;
  objectNormal = wh_rotAxis(objectNormal, ax, ra);
}
`;

function instanced(base: THREE.BufferGeometry, count: number, seedBase: number, scale: [number, number]) {
  const rand = rng(seedBase);
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', base.getAttribute('position'));
  geo.setAttribute('normal', base.getAttribute('normal'));
  geo.setAttribute('color', base.getAttribute('color'));
  geo.setIndex(base.getIndex());
  geo.instanceCount = count;
  const seed = new Float32Array(count * 4);
  const axis = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    seed.set([rand(), rand(), rand(), rand()], i * 4);
    axis.set([rand() - 0.5, rand() - 0.5, rand() - 0.5, scale[0] + (scale[1] - scale[0]) * rand()], i * 4);
  }
  geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4));
  geo.setAttribute('aAxis', new THREE.InstancedBufferAttribute(axis, 4));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 20);
  return geo;
}

export function Ingredients({ quality }: { quality: Quality }) {
  const objects = useMemo(() => {
    const uniforms = {
      uEmerge: { value: 0 },
      uOrbit: { value: 0 },
      uConverge: { value: 0 },
      uMetalize: { value: 0 },
      uTime: { value: 0 },
    };
    const make = (key: string, roughness: number) =>
      patchMaterial(
        new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.9 }),
        {
          key,
          uniforms,
          vertexPars: VERT_PARS,
          vertexTransform: VERT_TRANSFORM,
          fragmentPars: 'uniform float uMetalize;',
          // gli ingredienti si trasformano in metallo prima di sciogliersi in particelle
          color: 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.6, 0.62, 0.66), uMetalize);',
          roughness: 'roughnessFactor = mix(roughnessFactor, 0.22, uMetalize);',
          metalness: 'metalnessFactor = mix(metalnessFactor, 1.0, uMetalize);',
        },
      );
    const hopBase = buildHop();
    const maltBase = buildMalt();
    const hopGeo = instanced(hopBase, quality.hops, 501, [0.26, 0.5]);
    const maltGeo = instanced(maltBase, quality.malt, 777, [0.07, 0.13]);
    const hopMat = make('wh-hop', 0.62);
    const maltMat = make('wh-malt', 0.5);
    const hops = new THREE.Mesh(hopGeo, hopMat);
    const malt = new THREE.Mesh(maltGeo, maltMat);
    hops.frustumCulled = false;
    malt.frustumCulled = false;
    const group = new THREE.Group();
    group.add(hops, malt);
    return { group, uniforms, disposables: [hopBase, maltBase, hopGeo, maltGeo, hopMat, maltMat] };
  }, [quality]);

  useEffect(() => () => objects.disposables.forEach((o) => o.dispose()), [objects]);

  useFrame(() => {
    const u = objects.uniforms;
    u.uEmerge.value = fx.emerge;
    u.uOrbit.value = fx.orbit;
    u.uConverge.value = fx.converge;
    u.uMetalize.value = fx.metalize;
    u.uTime.value = ambient.time;
    objects.group.visible = fx.emerge > 0.001 && fx.converge < 0.999;
  });

  return <primitive object={objects.group} />;
}
