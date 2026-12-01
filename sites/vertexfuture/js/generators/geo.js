// Geometrie unitarie condivise (create una volta, poi istanziate e scalate dalle instanceMatrix).
import * as THREE from 'three';

/** Unisce geometrie non indicizzate (posizione + normale). */
export function merge(list) {
  let n = 0, ni = 0;
  list.forEach((g) => { n += g.attributes.position.count; ni += g.index.count; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), idx = new Uint16Array(ni);
  let o = 0, oi = 0;
  list.forEach((g) => {
    pos.set(g.attributes.position.array, o * 3);
    nor.set(g.attributes.normal.array, o * 3);
    g.index.array.forEach((v, k) => { idx[oi + k] = v + o; });
    oi += g.index.count;
    o += g.attributes.position.count;
  });
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  out.computeBoundingSphere();
  return out;
}

const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

let cache;
export function unitGeos() {
  if (cache) return cache;
  // box con il piede in y = 0 (cresce verso l'alto), centrato in x/z
  const boxBase = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  boxBase.deleteAttribute('uv');
  // box che cresce lungo x da 0 a 1 (parapetti), piede in y = 0
  const boxX = new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0.5, 0);
  boxX.deleteAttribute('uv');
  // trave a doppio T lungo x da 0 a 1, sezione 1×1 centrata
  const ibeam = merge([
    box(1, 0.14, 1, 0.5, 0.43, 0),
    box(1, 0.14, 1, 0.5, -0.43, 0),
    box(1, 0.72, 0.16, 0.5, 0, 0),
  ]);
  // pilastro ottagonale (mega-colonne dell'esoscheletro), piede in y = 0
  const octo = new THREE.CylinderGeometry(0.5, 0.5, 1, 8, 1).translate(0, 0.5, 0).rotateY(Math.PI / 8);
  octo.deleteAttribute('uv');
  // palo circolare
  const pile = new THREE.CylinderGeometry(0.5, 0.5, 1, 12, 1).translate(0, 0.5, 0);
  pile.deleteAttribute('uv');
  // condotto lungo x da 0 a 1
  const duct = new THREE.CylinderGeometry(0.5, 0.5, 1, 10, 1).rotateZ(Math.PI / 2).translate(0.5, 0, 0);
  duct.deleteAttribute('uv');
  // pannello di facciata con telaio: lastra + montanti in rilievo (y da 0 a 1, z spessore)
  const panel = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  panel.deleteAttribute('uv');
  // torre tonda della città
  const round = new THREE.CylinderGeometry(0.5, 0.5, 1, 20, 1).translate(0, 0.5, 0);
  round.deleteAttribute('uv');
  cache = { boxBase, boxX, ibeam, octo, pile, duct, panel, round };
  return cache;
}
