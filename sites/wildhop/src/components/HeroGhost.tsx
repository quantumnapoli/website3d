'use client';

import { useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import { sampleCamera } from '@/lib/camera';
import { CAN } from '@/lib/canGeometry';
import { FLAVOURS } from '@/lib/flavours';
import { topSpacing } from '@/lib/fx';
import { LAMP_Y, hero } from '@/lib/hero';

// Il caricamento è la hero stessa. Prima che il 3D sia pronto la pagina mostra già il titolo e le quattro
// lattine viste dall'alto, disegnate in piatto (SVG) esattamente dove compariranno quelle vere. Ogni
// coperchio si riempie quando un passo reale del caricamento è finito (pagina avviata, motore 3D scaricato,
// etichette disegnate, shader compilati); quella che aspetta pulsa. Quando la scena è pronta il canvas
// si accende sopra i disegni, che spariscono: le lattine non si spostano di un pixel.
//
// Prima che il JavaScript parta le posizioni vengono dal CSS (formula approssimata, vedi site.css); appena
// parte si ricalcolano con la stessa camera della scena.

type Props = { step: number };

export function HeroGhost({ step }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const cans = useRef<(HTMLDivElement | null)[]>([]);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const cam = new THREE.PerspectiveCamera(10, 1, 0.5, 500);
    const v = { pos: new THREE.Vector3(), target: new THREE.Vector3(), up: new THREE.Vector3(), p: new THREE.Vector3() };
    const place = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || !h) return;
      const aspect = w / h;
      const s = sampleCamera(0, 1, 0, aspect, aspect < 0.8 ? 0.7 : 0.76, v.pos, v.target, v.up);
      cam.fov = s.fov;
      cam.aspect = aspect;
      cam.updateProjectionMatrix();
      cam.position.copy(v.pos);
      cam.up.copy(v.up);
      cam.lookAt(v.target);
      cam.rotateZ(s.roll);
      cam.updateMatrixWorld();
      const toPx = (x: number, y: number, z: number) => {
        v.p.set(x, y, z).project(cam);
        return [(v.p.x * 0.5 + 0.5) * w, (0.5 - v.p.y * 0.5) * h];
      };
      for (let i = 0; i < FLAVOURS.length; i++) {
        const node = cans.current[i];
        if (!node) continue;
        const x = (i - 1.5) * topSpacing(aspect);
        const [cx, cy] = toPx(x, CAN.H, 0);
        const [ex] = toPx(x + CAN.R, CAN.H, 0);
        const [fx0, fy0] = toPx(x, 0, 0);
        const [fx1] = toPx(x + 1, 0, 0);
        // ombra della lampada ferma sopra il tavolo (stessa posizione iniziale di lib/hero.ts)
        const dx = x - hero.lamp.x;
        const dz = -hero.lamp.z;
        const len = (Math.hypot(dx, dz) * CAN.H) / (LAMP_Y - CAN.H);
        const unit = fx1 - fx0; // pixel per unità a terra
        node.style.setProperty('--x', `${cx.toFixed(1)}px`);
        node.style.setProperty('--y', `${cy.toFixed(1)}px`);
        node.style.setProperty('--r', `${(ex - cx).toFixed(2)}px`);
        node.style.setProperty('--fx', `${(fx0 - cx).toFixed(1)}px`);
        node.style.setProperty('--fy', `${(fy0 - cy).toFixed(1)}px`);
        node.style.setProperty('--sl', `${(len * unit).toFixed(1)}px`);
        node.style.setProperty('--sa', `${Math.atan2(dz, dx).toFixed(3)}rad`);
      }
      el.dataset.placed = 'true';
    };
    // le transizioni si accendono solo ora: al primo disegno nessun coperchio cambia stato sotto gli occhi
    requestAnimationFrame(() => {
      el.dataset.live = 'true';
    });
    place();
    const ro = new ResizeObserver(place);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={root} className="ghost" aria-hidden="true">
      {FLAVOURS.map((f, i) => (
        <div
          key={f.id}
          ref={(n) => {
            cans.current[i] = n;
          }}
          className="ghost__can"
          data-on={step > i}
          data-next={step === i}
          style={{ ['--c' as string]: f.color, ['--i' as string]: i }}
        >
          <span className="ghost__shadow" />
          <svg className="ghost__lid" viewBox="-50 -50 100 100">
            <circle className="ghost__ring" r="48.5" />
            {/* vuoto anche senza CSS: l'attributo vale finché il foglio di stile non prende il comando */}
            <g className="ghost__fill" transform="scale(0)">
              <circle r="50" fill="var(--c)" />
              <circle r="41" className="ghost__panel" />
              <ellipse cx="0" cy="15" rx="12" ry="12.5" className="ghost__score" />
              <rect x="-8.5" y="-27" width="17" height="33" rx="8.5" fill="#fff" />
              <rect x="-4.5" y="-22" width="9" height="9" rx="4.5" className="ghost__hole" />
            </g>
          </svg>
        </div>
      ))}
    </div>
  );
}
