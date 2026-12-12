// KINETICA — ambiente per i riflessi, costruito in codice e filtrato con PMREM (niente HDRI scaricati).
// Una piccola sala astratta: pareti avorio, soffitto a pannelli luminosi (valori HDR, sono loro a dare i
// colpi di luce sull'acciaio), pavimento scuro, uno zoccolo e quattro campiture grafite (senza zone scure
// l'acciaio in una sala bianca diventa bianco). L'acciaio lucidato non ha un colore proprio: è quello che riflette.
import * as THREE from 'three';

export function createEnvironment(renderer) {
  const scene = new THREE.Scene();
  const basic = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(r, g, b), side: THREE.DoubleSide });
  const plane = (w, h, mat, pos, rot) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(...pos); m.rotation.set(...rot); scene.add(m); return m;
  };
  const W = 24, H = 12, Y0 = -5.5, Y1 = Y0 + H;
  const wall = basic(0.9, 0.875, 0.82);
  plane(W, H, wall, [0, Y0 + H / 2, -W / 2], [0, 0, 0]);
  plane(W, H, wall, [0, Y0 + H / 2, W / 2], [0, Math.PI, 0]);
  plane(W, H, wall, [-W / 2, Y0 + H / 2, 0], [0, Math.PI / 2, 0]);
  plane(W, H, wall, [W / 2, Y0 + H / 2, 0], [0, -Math.PI / 2, 0]);
  plane(W, W, basic(0.1, 0.098, 0.094), [0, Y0, 0], [-Math.PI / 2, 0, 0]);
  plane(W, W, basic(0.5, 0.49, 0.47), [0, Y1, 0], [Math.PI / 2, 0, 0]);
  // pannelli luminosi del soffitto
  const light = basic(7.5, 7.4, 7.1);
  for (let i = -2; i <= 2; i++) plane(1.7, 17, light, [i * 4.6, Y1 - 0.05, 0], [Math.PI / 2, 0, 0]);
  // zoccolo grafite e grandi campiture scure: la linea d'orizzonte e i neri che danno peso al metallo
  const dark = basic(0.012, 0.013, 0.015);
  for (const [x, z, ry] of [[0, -W / 2 + 0.05, 0], [0, W / 2 - 0.05, Math.PI], [-W / 2 + 0.05, 0, Math.PI / 2], [W / 2 - 0.05, 0, -Math.PI / 2]]) {
    plane(W, 1.2, dark, [x, Y0 + 0.6, z], [0, ry, 0]);
  }
  plane(6.5, 9, dark, [5.5, Y0 + 4.5, -W / 2 + 0.06], [0, 0, 0]);
  plane(5.5, 9, dark, [-6.5, Y0 + 4.5, W / 2 - 0.06], [0, Math.PI, 0]);
  plane(4.5, 7, dark, [-W / 2 + 0.06, Y0 + 3.5, 4], [0, Math.PI / 2, 0]);
  plane(7, 10, dark, [W / 2 - 0.06, Y0 + 5, -3], [0, -Math.PI / 2, 0]);

  const pmrem = new THREE.PMREMGenerator(renderer);
  let rt = null;
  const env = {
    texture: null,
    /**
     * Il risultato vive solo sulla GPU: si rigenera al ripristino del contesto. In quel caso (lost = true) il
     * vecchio target non si libera: i suoi oggetti appartenevano al contesto perduto e cancellarli dà solo avvisi.
     */
    generate(lost = false) {
      if (rt && !lost) rt.dispose();
      rt = pmrem.fromScene(scene, 0.03, 0.1, 100);
      env.texture = rt.texture;
      return env.texture;
    },
    dispose() { if (rt) rt.dispose(); pmrem.dispose(); },
  };
  env.generate();
  return env;
}

const _m = new THREE.Matrix4(), _e = new THREE.Euler();
/**
 * Orienta l'ambiente secondo il verticale di una sala. Three applica alla rotazione dell'ambiente gli angoli
 * di Eulero cambiati di segno: si cercano quindi gli angoli che, cambiati di segno, danno l'inversa della
 * rotazione della sala (mondo → sala).
 */
export function orientEnvironment(scene, quat) {
  _m.makeRotationFromQuaternion(quat).invert();
  _e.setFromRotationMatrix(_m, 'XYZ');
  scene.environmentRotation.set(-_e.x, -_e.y, -_e.z, 'XYZ');
}
