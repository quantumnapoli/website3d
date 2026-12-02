// Giocatori in 3D a mezzo busto: mesh GLB generate da Higgsfield (Meshy 7, image-to-3D) a partire dalla foto
// ufficiale del giocatore. Ogni busto sta su un piedistallo davanti alla fila di figurine; uno può avere un
// fumetto HTML con il nome che lo segue sullo schermo.
import * as THREE from 'three';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';

const BUST_H = 1.1; // dalla vita alla testa, poco più del vero perché si legga a distanza [S]
const PLINTH_H = 0.6;

export function createHeroes(entries, { onReady } = {}) {
  const group = new THREE.Group();
  const loader = new GLTFLoader();
  const items = [];
  const plinthMat = new THREE.MeshStandardMaterial({ color: '#dfe5ec', roughness: 0.45, metalness: 0.1 });
  const ringMat = new THREE.MeshBasicMaterial({ color: '#37b6ea', toneMapped: false });

  for (const e of entries) {
    const holder = new THREE.Group();
    holder.position.set(e.x, 0, e.z);
    // piedistallo con filo azzurro
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, PLINTH_H, 40), plinthMat);
    plinth.position.y = PLINTH_H / 2;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.018, 8, 48), ringMat);
    ring.rotation.x = Math.PI / 2; ring.position.y = PLINTH_H;
    holder.add(plinth, ring);
    const bust = new THREE.Group();
    bust.position.y = PLINTH_H;
    holder.add(bust);
    group.add(holder);
    const item = { ...e, holder, bust, head: new THREE.Vector3(), loaded: false };
    items.push(item);
    loader.load(e.src, (gltf) => {
      const m = gltf.scene;
      m.traverse((o) => {
        if (!o.isMesh) return;
        o.userData.player = e.player;
        const mt = o.material;
        if (mt) {
          // di sera la mesh PBR resta scura: niente metallo e una quota di colore propria, come un busto illuminato
          mt.metalness = 0; mt.metalnessMap = null; mt.roughness = 0.75;
          if (mt.map) { mt.emissive = new THREE.Color('#ffffff'); mt.emissiveMap = mt.map; mt.emissiveIntensity = 0.55; }
          mt.needsUpdate = true;
        }
      });
      // normalizza: altezza del busto e base appoggiata sul piedistallo
      const box = new THREE.Box3().setFromObject(m);
      const size = box.getSize(new THREE.Vector3());
      const k = BUST_H / size.y;
      m.scale.setScalar(k);
      const c = box.getCenter(new THREE.Vector3());
      m.position.set(-c.x * k, -box.min.y * k, -c.z * k);
      bust.add(m);
      item.loaded = true;
      item.top = BUST_H;
      onReady && onReady(item);
    }, undefined, () => { holder.visible = false; });
  }

  const tmp = new THREE.Vector3();
  function update(t, camera) {
    for (const it of items) {
      // il busto ruota piano verso la camera, con un leggero ondeggiare
      if (camera) {
        it.holder.getWorldPosition(tmp);
        const target = Math.atan2(camera.position.x - tmp.x, camera.position.z - tmp.z);
        it.bust.rotation.y += (target + Math.sin(t * 0.6 + it.x) * 0.12 - it.bust.rotation.y) * 0.06;
      }
      it.holder.localToWorld(it.head.set(0, PLINTH_H + (it.top || BUST_H) + 0.25, 0));
    }
  }
  const hits = () => { const a = []; group.traverse((o) => { if (o.isMesh && o.userData.player) a.push(o); }); return a; };
  return { group, items, update, hits };
}
