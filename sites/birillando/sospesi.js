// Gli oggetti che galleggiano attorno al titolo. Finché si guarda stanno a mezz'aria; al tiro diventano corpi rigidi,
// cadono sulla pista e finiscono nell'urto. Non contano nel punteggio.
// Posizioni dell'inquadratura (x, y da -1 a 1) più la profondità z: così restano nel quadro con ogni formato di schermo.
// [tipo, x, y, z, scala, tinta, rotazione x, y, z]
const HERO = [
  ['scarpa', -0.85, 0.24, -9, 1.12, 'corallo', 0.45, 0.35, 0.3], ['birillo', -0.7, -0.06, -7, 0.95, '', 0.2, 0, 0.45], ['palla', -0.93, -0.16, -8, 0.8, 'miele', 0.7, 0.5, 0], ['birillo', -0.5, -0.36, -3.4, 0.86, '', 0.4, 0, -0.95], ['stella', -0.64, 0.33, -10, 0.42, 'miele', 0, 0.4, 0.25], ['birillo', -0.93, -0.36, -5, 0.8, '', 0.2, 0, -0.35],
  ['birillo', 0.7, 0.2, -9, 1, '', 0.2, 0, -0.55], ['scarpa', 0.87, 0.06, -8, 1.12, 'blu', 0.45, 2.6, -0.25], ['palla', 0.92, 0.38, -11, 0.72, 'corallo', 0.7, -0.4, 0], ['birillo', 0.53, -0.34, -3.6, 0.88, '', -0.2, 0, 0.75], ['palla', 0.78, -0.26, -5, 0.68, 'celeste', 0.7, 0.3, 0], ['stella', 0.94, -0.3, -6, 0.42, 'miele', 0, -0.4, 0.1],
  ['birillo', -0.32, 0.31, -15, 0.74, '', 0.2, 0, 1.2], ['palla', 0.02, 0.3, -15, 0.46, 'corallo', 0.8, 0.2, 0], ['birillo', 0.33, 0.31, -15, 0.74, '', 0.2, 0, -1.05], ['stella', -0.13, 0.32, -15, 0.3, 'corallo', 0, 0.3, 0.2], ['stella', 0.17, 0.32, -14.5, 0.3, 'miele', 0, -0.3, -0.2],
];
const HERO_STRETTO = [
  ['birillo', -0.82, 0.2, -12, 0.9, '', 0.2, 0, 0.5], ['birillo', 0.83, 0.2, -12, 0.9, '', 0.15, 0, -0.5], ['palla', 0.66, 0.34, -14, 0.62, 'corallo', 0.7, 0.3, 0], ['scarpa', -0.7, -0.22, -5, 0.98, 'corallo', 0.5, 0.35, 0.3], ['birillo', 0.7, -0.18, -5.5, 1, '', 0.2, 0, 0.7], ['palla', -0.8, -0.44, -2.5, 0.58, 'miele', 0.7, 0.4, 0],
  ['stella', 0.05, 0.36, -14, 0.36, 'miele', 0, 0.3, 0.2], ['stella', -0.6, 0.34, -14, 0.34, 'corallo', 0, -0.3, 0.2], ['birillo', 0.8, -0.44, -2.2, 0.6, '', 0.3, 0, -0.6], ['stella', 0.3, -0.22, -5, 0.26, 'miele', 0, -0.3, 0.2],
];
const FESTA = [
  ['palloncino', -0.9, 0.2, -8, 0.9, 'corallo', 0, 0, 0.08], ['palloncino', -0.76, 0.5, -11, 0.85, 'miele', 0, 0, -0.06], ['palloncino', -0.95, 0.62, -12, 0.85, 'celeste', 0, 0, 0.1], ['palloncino', 0.91, 0.16, -8.5, 0.9, 'rosa', 0, 0, -0.08], ['palloncino', 0.78, 0.5, -11.5, 0.85, 'corallo', 0, 0, 0.06], ['palloncino', 0.94, 0.6, -12, 0.85, 'miele', 0, 0, -0.1],
  ['stella', -0.4, 0.56, -13, 0.42, 'miele', 0, 0.3, 0.2], ['stella', 0.38, 0.58, -13, 0.42, 'corallo', 0, -0.3, -0.2],
];
const FESTA_STRETTA = [['palloncino', -0.78, -0.06, -7, 0.85, 'corallo', 0, 0, 0.08], ['palloncino', -0.72, 0.6, -14, 0.8, 'miele', 0, 0, -0.06], ['palloncino', 0.8, -0.04, -7, 0.85, 'rosa', 0, 0, -0.08], ['palloncino', 0.7, 0.62, -14, 0.8, 'celeste', 0, 0, 0.06], ['stella', 0, 0.6, -14, 0.4, 'miele', 0, 0.3, 0.2]];

export function sospesi({ THREE, sc, sala, posto, stretto, mobile, ridotto }) {
  let L = [], stato = 'vuoto', t = 0; const e = new THREE.Euler(), q = new THREE.Quaternion(), v = new THREE.Vector3();
  const via = () => { sala.togliOggetti(); sc.svuotaOggetti(); sc.togliSospesi(); L = []; stato = 'vuoto'; };
  function prepara(tiro) {
    via(); const st = stretto(), lista = tiro === 0 ? (st ? HERO_STRETTO : HERO) : tiro === 3 ? (st ? FESTA_STRETTA : FESTA) : null; if (!lista) return;
    L = lista.map(([tipo, x, y, z, s, tinta, rx, ry, rz], i) => ({ tipo, s, i, base: posto(x, y, z), rot: [rx, ry, rz], m: sc.faiOggetto({ tipo, s, tinta: tinta || undefined }), p0: new THREE.Vector3(), p1: new THREE.Vector3(), q0: new THREE.Quaternion(), q1: new THREE.Quaternion() }));
    stato = 'sospesi'; t = 0; passo(0, '', { x: 0, y: 0 });
    // coriandoli a mezz'aria, sparsi ma lontani dal centro dove si legge
    const P = [], N = mobile ? 24 : 44; for (let i = 0; i < N; i++) { const l = i % 2 ? 1 : -1; P.push(posto(l * ((st ? 0.4 : 0.64) + ((i * 0.618) % 1) * (st ? 0.56 : 0.34)), -0.5 + ((i * 0.377) % 1) * 0.86, -4 - ((i * 0.753) % 1) * 10)); }
    sc.sospendi(P);
  }
  /** Avanza il galleggiamento. Restituisce true se qualcosa si muove. */
  function passo(dt, fase, punt) {
    if (stato === 'liberi') return true; if (stato !== 'sospesi') return false;
    t += dt; const T = ridotto ? 0 : t;
    for (const o of L) {
      const f = o.i * 2.39, [x, y, z] = o.base, k = ridotto ? 1 : Math.min(1, Math.max(0, (t - 0.25 - o.i * 0.05) / 0.9)), e1 = 1 - (1 - k) ** 3, vicino = (z + 14) / 14;
      o.p1.set(x + Math.sin(T * 0.5 + f) * 0.16 + punt.x * vicino * 0.55, y + Math.sin(T * 0.85 + f) * 0.24 + (1 - e1) * 7 + punt.y * vicino * 0.25, z);
      const giro = o.tipo === 'palloncino' ? 0.06 : 0.2;
      e.set(o.rot[0] + Math.sin(T * 0.6 + f) * giro, o.rot[1] + (o.tipo === 'palla' || o.tipo === 'stella' ? T * 0.35 : Math.sin(T * 0.4 + f * 2) * 0.35), o.rot[2] + Math.sin(T * 0.7 + f * 1.3) * giro); o.q1.setFromEuler(e); o.p0.copy(o.p1); o.q0.copy(o.q1);
    }
    return !ridotto;
  }
  /** Al tiro: tutto diventa pesante e parte verso il titolo. */
  function sgancia() {
    if (stato !== 'sospesi') return; stato = 'liberi'; sc.lasciaCadere();
    sala.sgancia(L.map((o) => { const [x, , z] = o.base, su = o.tipo === 'palloncino', meta = -10.5 - (o.i % 4) * 1.1, tv = 0.85; let xx = x * 0.72; if (Math.abs(xx) < 2.2) xx = Math.sign(x || 1) * 2.4;
      return { tipo: o.tipo, s: o.s, p: o.p1, q: o.q1, v: su ? { x: x * 0.12, y: 1.2, z: 0 } : { x: (xx - x) / tv, y: 1.4 + (o.i % 3) * 0.8, z: Math.min(0, (meta - z) / tv) }, w: su ? { x: 0, y: 0.4, z: 0 } : { x: -3 - (o.i % 3) * 2, y: (o.i % 5) - 2, z: ((o.i * 7) % 6) - 3 } }; }));
    fotografa(0); fotografa(1);
  }
  function fotografa(k) { if (stato !== 'liberi') return; sala.oggetti.forEach((b, i) => { const p = b.translation(), r = b.rotation(), o = L[i]; o[`p${k}`].set(p.x, p.y, p.z); o[`q${k}`].set(r.x, r.y, r.z, r.w); }); }
  function applica(k) { for (const o of L) { o.m.position.lerpVectors(o.p0, o.p1, k); o.m.quaternion.slerpQuaternions(o.q0, o.q1, k); } }
  return { prepara, passo, sgancia, fotografa, applica, via, get stato() { return stato; } };
}
