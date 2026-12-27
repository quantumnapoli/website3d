// Interaction controller: picking 3D con mouse e touch (tap), hover, trascinamento.
// Il canvas ha pointer-events: none (lo scroll resta nativo), quindi gli eventi si ascoltano su window
// e si ignorano quelli diretti a controlli HTML (link, pulsanti, input).
import * as THREE from 'three';

const isUI = (el) => !!(el && el.closest && el.closest('a, button, input, label, select, textarea, [data-ui]'));

export function createPicker(stage, { enabled = () => true, onHover, onPick, cursor = 'pointer' } = {}) {
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const targets = [];
  let hovered = null;
  let dirty = false;
  let down = null;
  let last = { x: 0, y: 0, type: 'mouse' };

  const toNDC = (x, y) => ndc.set((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1);

  function hit(x, y) {
    if (!targets.length) return null;
    toNDC(x, y);
    ray.setFromCamera(ndc, stage.camera);
    const list = targets.filter((t) => t.visible !== false && isVisibleDeep(t));
    const hits = ray.intersectObjects(list, true);
    if (!hits.length) return null;
    let o = hits[0].object;
    while (o && !targets.includes(o)) o = o.parent;
    return o ? { object: o, point: hits[0].point, hit: hits[0] } : null;
  }

  function isVisibleDeep(o) { while (o) { if (!o.visible) return false; o = o.parent; } return true; }

  window.addEventListener('pointermove', (e) => { last = { x: e.clientX, y: e.clientY, type: e.pointerType, target: e.target }; dirty = true; }, { passive: true });
  window.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; }, { passive: true });
  window.addEventListener('pointerup', (e) => {
    if (!down || isUI(e.target) || !enabled()) { down = null; return; }
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    const quick = performance.now() - down.t < 450;
    down = null;
    if (moved > 10 || !quick) return;
    const h = hit(e.clientX, e.clientY);
    if (h && onPick) onPick(h.object, h);
  });

  stage.onFrame(() => {
    if (!dirty) return;
    dirty = false;
    if (last.type !== 'mouse' || isUI(last.target) || !enabled()) { setHover(null); return; }
    const h = hit(last.x, last.y);
    setHover(h ? h.object : null, h);
  });

  function setHover(o, h) {
    if (o === hovered) return;
    const prev = hovered;
    hovered = o;
    document.documentElement.style.cursor = o ? cursor : '';
    document.documentElement.classList.toggle('is-picking', !!o);
    if (onHover) onHover(o, prev, h);
  }

  return {
    add: (...objs) => { targets.push(...objs); },
    remove: (o) => { const i = targets.indexOf(o); if (i >= 0) targets.splice(i, 1); },
    get hovered() { return hovered; },
    refresh: () => { dirty = true; },
  };
}

/** Trascinamento orizzontale (rotazione dei modelli). Su touch non blocca lo scroll verticale. */
export function createDrag({ enabled = () => true, onDrag, onEnd } = {}) {
  let active = null;
  window.addEventListener('pointerdown', (e) => {
    if (isUI(e.target) || !enabled()) return;
    active = { x: e.clientX, y: e.clientY, id: e.pointerId, axis: null, touch: e.pointerType !== 'mouse' };
  }, { passive: true });
  window.addEventListener('pointermove', (e) => {
    if (!active || e.pointerId !== active.id) return;
    const dx = e.clientX - active.x, dy = e.clientY - active.y;
    if (!active.axis && Math.hypot(dx, dy) > 6) active.axis = Math.abs(dx) > Math.abs(dy) * 1.3 ? 'x' : 'y';
    if (active.axis === 'x') { onDrag && onDrag(dx / window.innerWidth, dy / window.innerHeight); active.x = e.clientX; active.y = e.clientY; }
  }, { passive: true });
  const end = () => { if (active && active.axis === 'x' && onEnd) onEnd(); active = null; };
  window.addEventListener('pointerup', end, { passive: true });
  window.addEventListener('pointercancel', end, { passive: true });
}
