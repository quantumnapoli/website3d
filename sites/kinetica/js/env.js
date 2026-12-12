// KINETICA — ambiente per i riflessi, costruito in codice e filtrato con PMREM (niente HDRI scaricati).
// L'acciaio lucidato non ha un colore proprio: è quello che riflette. In una sala tutta bianca rifletterebbe solo
// bianco, quindi l'ambiente ha struttura e contrasto veri: strisce di luce strette e molto più intense del resto
// (sono loro i colpi di luce che scorrono sulle barre), un soffitto in penombra tra una striscia e l'altra,
// bandiere grafite a tutta altezza sulle pareti, pavimento scuro con una pozza chiara al centro, una linea
// d'orizzonte e un solo accenno di vermiglio. Ogni barra, ruotando, attraversa passaggi netti tra chiaro e scuro.
import * as THREE from 'three';

export function createEnvironment(renderer) {
  const scene = new THREE.Scene();
  const basic = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(r, g, b), side: THREE.DoubleSide });
  const plane = (w, h, mat, pos, rot) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(...pos); m.rotation.set(...rot); scene.add(m); return m;
  };
  const W = 24, H = 12, Y0 = -5.5, Y1 = Y0 + H, Yc = Y0 + H / 2;
  // le quattro pareti: [x, z, rotazione attorno a y]
  const WALLS = [[0, -W / 2, 0], [0, W / 2, Math.PI], [-W / 2, 0, Math.PI / 2], [W / 2, 0, -Math.PI / 2]];
  const inset = (x, z, k) => [x - Math.sign(x) * k, z - Math.sign(z) * k];

  // pareti a mezza luce: più scure della sala vera, così l'acciaio si stacca dall'intonaco avorio che ha dietro
  const wall = basic(0.54, 0.525, 0.49);
  for (const [x, z, ry] of WALLS) plane(W, H, wall, [x, Yc, z], [0, ry, 0]);
  plane(W, W, basic(0.07, 0.07, 0.068), [0, Y0, 0], [-Math.PI / 2, 0, 0]);
  plane(9, 9, basic(0.3, 0.295, 0.28), [0, Y0 + 0.04, 0], [-Math.PI / 2, 0, 0]);
  plane(W, W, basic(0.3, 0.295, 0.28), [0, Y1, 0], [Math.PI / 2, 0, 0]);

  // strisce di luce del soffitto: strette, tante, molto più intense di tutto il resto
  const light = basic(11.5, 11.35, 10.95);
  for (let i = -3; i <= 3; i++) plane(0.9, 20, light, [i * 3.1, Y1 - 0.05, 0], [Math.PI / 2, 0, 0]);
  // una lama di luce verticale per parete: i riflessi laterali non restano muti
  const blade = basic(4, 3.93, 3.78);
  WALLS.forEach(([x, z, ry], k) => {
    const [bx, bz] = inset(x, z, 0.07);
    const along = (k % 2 ? -1 : 1) * 8.2;
    plane(0.5, 9.5, blade, [bx + (z !== 0 ? along : 0), Yc + 0.4, bz + (x !== 0 ? along : 0)], [0, ry, 0]);
  });

  // grafite: zoccolo (la linea d'orizzonte) e bandiere a tutta altezza, due per parete
  const dark = basic(0.012, 0.013, 0.015);
  WALLS.forEach(([x, z, ry], k) => {
    const [bx, bz] = inset(x, z, 0.05);
    plane(W, 1.3, dark, [bx, Y0 + 0.65, bz], [0, ry, 0]);
    for (const [u, w] of [[-5.6 + (k % 2) * 1.4, 4.2], [4.4 - (k % 2) * 1.8, 2.6]]) {
      plane(w, H, dark, [bx + (z !== 0 ? u : 0), Yc, bz + (x !== 0 ? u : 0)], [0, ry, 0]);
    }
  });
  // l'accenno di vermiglio del marchio: una sola bandiera stretta
  plane(1.1, 7, basic(1.05, 0.085, 0.03), [-1.2, Yc - 0.6, -W / 2 + 0.09], [0, 0, 0]);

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
      rt = pmrem.fromScene(scene, 0.02, 0.1, 100);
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
