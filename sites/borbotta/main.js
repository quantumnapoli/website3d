// Borbotta: la finestra si allarga, la macchina gira, ci si avvicina al beccuccio e il caffè esce finché tieni premuto.
import { THREE, gsap, fermo, lim, mix, fra, liscia, $, $$, avvia, pose, tinte } from './_shared/engine/prodotto/scena.js';
import { creaMacchina } from './prodotto.js';
const C = (h) => new THREE.Color(h);
const TINTE = [['Burro', '#f5b80a', '#ffc21a'], ['Pomodoro', '#e2401f', '#f04c28'], ['Salvia', '#7f9d7c', '#8fae8b'], ['Panna', '#e6dcc8', '#f2e9d6']];
avvia({ fov: 24, ombra: 2.8, luci: [[0, 7, 2.5, 6, 2.6, 8], [-7, 1.2, 3, 1.4, 8, 8], [7, 0.8, 2, 1, 9, 6], [0, -7, 2, 10, 5, 1, 1], [3, 3.6, 8, 3.4, 1.6, 2], [0, 2, -8, 12, 4, 2]], crea: async (S, avanza) => {
  const { scene, cam, tel } = S, F = (o) => new THREE.MeshPhysicalMaterial(o), N = { envMap: S.neutro };
  try { await document.fonts.load('600 40px "Host Grotesk"'); } catch {}
  const M = { scocca: F({ color: TINTE[0][2], roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.04 }), acciaio: F({ color: '#c9ccd1', metalness: 1, roughness: 0.34, ...N }), cromo: F({ color: '#eceef1', metalness: 1, roughness: 0.1, ...N }), nero: F({ color: '#141210', roughness: 0.5 }), gomma: F({ color: '#1b1715', roughness: 0.75 }), legno: F({ color: '#6b341a', roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.25 }), rosso: F({ color: '#e0341a', roughness: 0.4 }), tazza: F({ color: '#fffdf8', roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.04, side: THREE.DoubleSide }) };
  const m = creaMacchina(M, tel); await avanza(0.8); const perno = new THREE.Group(); perno.add(m.g); scene.add(perno); S.sole.position.set(-3.2, 5.6, 5.4); S.sole.intensity = 1.9;
  /* pavimento dello stesso colore: solo l'ombra */
  const pav = new THREE.Mesh(new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.2 })); pav.position.y = -1.385; pav.receiveShadow = true; m.g.add(pav);
  const cf = C(TINTE[0][1]); let tin = 0; tinte($('#tinte'), TINTE.map((t) => [t[0], t[2]]), (i, sub) => { tin = i; const [n, f, g] = TINTE[i]; $('#nomecolore').textContent = n; const A = cf.clone(), B = C(f), G = M.scocca.color.clone(), H = C(g), o = { k: 0 }, met = () => { cf.lerpColors(A, B, o.k); M.scocca.color.lerpColors(G, H, o.k); }; S.studio(f); if (sub || fermo) { o.k = 1; met(); } else gsap.to(o, { k: 1, duration: 0.8, ease: 'power2.inOut', onUpdate: met }); });
  /* tieni premuto: il caffè esce solo mentre premi */
  const bt = $('#versa'), stato = $('#stato'); let premuto = false, liv = 0, flu = 0, detto = ''; const giu = () => { if (liv >= 1) liv = 0; premuto = true; bt.classList.add('giu'); }, su = () => { premuto = false; bt.classList.remove('giu'); }; bt.addEventListener('pointerdown', giu); for (const e of ['pointerup', 'pointercancel', 'blur']) addEventListener(e, su); bt.addEventListener('keydown', (e) => { if ([' ', 'Enter'].includes(e.key)) { e.preventDefault(); if (!e.repeat) giu(); } }); bt.addEventListener('keyup', su); bt.addEventListener('contextmenu', (e) => e.preventDefault()); const di = (s) => { if (s !== detto) { detto = s; stato.textContent = s; } };
  let K = []; const fai = () => { const v = S.stretto(); K = [
    [0, { d: v ? 14.5 : 11.4, x: 0, y: 0.12, z: 0, rx: 0.2, ry: -0.62 }], [0.95, { d: v ? 14.5 : 9.6, x: 0, y: 0.14, z: 0, rx: 0.1, ry: -0.2 }], [1.4, { d: v ? 13.6 : 9.2, x: 0, y: 0.14, z: 0, rx: 0.04, ry: 0 }],
    [2.05, { d: v ? 5.4 : 3.5, x: 0, y: v ? -0.4 : -0.43, z: 0.36, rx: 0.3, ry: 0.34 }], [2.85, { d: v ? 5.2 : 3.4, x: 0, y: v ? -0.4 : -0.45, z: 0.36, rx: 0.42, ry: 0.1 }], [3.05, { d: v ? 5.2 : 3.4, x: 0, y: v ? -0.4 : -0.45, z: 0.36, rx: 0.42, ry: 0.1 }]]; }; fai(); addEventListener('resize', fai);
  const gl = $('#gl'), testa = $('.testa'), pila = $$('.pila span'), pil = $('.pila'); let scu = null;
  return (t, tt, dt, pt) => {
    const v = S.stretto(), W = S.W, H = S.H, fin = t > 3.62, k = pose(K, Math.min(t, 3.05)), ap = fra(t, 0.12, 0.9), sale = fra(t, v ? 2.9 : 2.96, v ? 3.3 : 3.5), r = fra(t, 3.75, 4.4);
    /* finestra: margini alto, destra, basso, sinistra */
    const A = v ? [0.1, 0.05, 0.3, 0.05] : [0.13, 0.03, 0.055, 0.36], Z = v ? [0.1, 0.05, 0.5, 0.05] : [0.13, 0.03, 0.055, 0.42]; let I = fin ? Z.slice() : A.map((a) => a * (1 - ap)); const rag = fin ? 28 : 28 * (1 - ap); const ty = fin ? (1 - r) * H * 1.05 : -sale * H * 1.02;
    gl.style.clipPath = `inset(${I[0] * H}px ${I[1] * W}px ${I[2] * H}px ${I[3] * W}px round ${rag}px)`; gl.style.transform = `translate3d(0,${ty}px,0)`;
    const alta = !fin && I[0] * H < 34 && t < 3.52, s = (alta ? 1 : 0) + (alta && I[3] * W < 60 ? 2 : 0); if (s !== scu) { scu = s; $('nav', testa).classList.toggle('scuro', !!(s & 1)); $('.nome').classList.toggle('scuro', !!(s & 2)); }
    /* camera: gira attorno al punto guardato, centrata nella finestra */
    const c = fin ? { d: v ? 21 : 11.6, x: 0, y: 0.12, z: 0, rx: 0.18, ry: mix(1.2, 0.55, r) } : k, ry = c.ry + (pt.rot * (1 - fra(t, 1.5, 1.9)) * (t < 2 ? 1 : 0) + (fin ? pt.rot : 0)) + pt.sx * 0.16, rx = c.rx - pt.sy * 0.07;
    cam.position.set(c.x + Math.sin(-ry) * Math.cos(rx) * c.d, c.y + Math.sin(rx) * c.d, c.z + Math.cos(ry) * Math.cos(rx) * c.d); cam.lookAt(c.x, c.y, c.z); const vic = fin ? 0 : fra(t, 1.5, 2.0), dx = (I[3] - I[1]) / 2, dy = (I[0] - I[2]) / 2 - (v ? 0.09 * ap * (fin ? 0 : 1) : 0); cam.setViewOffset(W, H, -dx * W - (v ? 0 : vic * W * 0.0), -dy * H, W, H); cam.updateProjectionMatrix();
    S.sole.position.set(-3.2, 5.6, 5.4);
    /* caffè */
    const qui = t > 1.95 && t < 3.1; if (premuto && qui && liv < 1) liv = Math.min(1, liv + dt * 0.24); const at = premuto && qui && liv < 1; flu += ((at ? 1 : 0) - flu) * (1 - Math.exp(-dt * (at ? 9 : 5))); if (flu < 0.02) flu = 0; if (qui) di(liv >= 1 ? 'Ecco, è pronto' : at ? 'Ancora un po’' : liv > 0.05 ? 'Manca poco' : 'Il caffè lo fai tu'); bt.textContent = liv >= 1 ? 'Fanne un altro' : 'Tieni premuto';
    const lv = fin ? 0.9 : liv; m.versa(lv, flu); m.U.t.value = tt; m.ago.rotation.z = mix(2.2, -0.75, flu) + (flu > 0.5 && !fermo ? Math.sin(tt * 22) * 0.02 : 0); m.leva.rotation.x = mix(-0.35, 0.75, flu); m.manopole[0].rotation.z = -flu * 1.6; m.manopole[1].rotation.z = fra(t, 1.0, 1.4) * 0.8;
    m.g.position.x = flu && !fermo ? Math.sin(tt * 70) * 0.0012 : 0;
    /* titolo a strati */
    const pr = fra(t, 3.02, 3.5), es = fra(t, 3.62, 4); pila.forEach((e, i) => { if (i) e.style.transform = `translate3d(0,${(1 - pr) * i * (v ? 46 : 0.09 * H) - es * i * 14}px,0)`; e.style.opacity = i ? 0.9 - i * 0.2 : 1; });
    scene.background.copy(cf); S.r.render(scene, cam);
  };
} });
