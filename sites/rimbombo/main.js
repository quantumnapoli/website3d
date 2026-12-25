// Rimbombo: la cassa al centro del prato, i bassi che corrono nell'erba, il tessuto che si sfila, la notte.
import { THREE, fermo, lim, mix, fra, liscia, $, avvia, pose } from './_shared/engine/prodotto/scena.js';
import { creaCassa, creaPrato } from './prodotto.js';
const DZ = { retro: -1.15, scheda: -0.62, pila: -0.3, fronte: 0.35, magnete: 1.15, bobina: 1.3, cono: 1.42, anello: 1.85 };
const C = (h) => new THREE.Color(h), html = document.documentElement;
avvia({ fov: 30, ombra: 2.4, luci: [[-5, 5, -3, 3, 5, 9], [0, 7, 2, 10, 4, 3.2], [6, 2, 4, 2, 6, 3], [-6, 2, 5, 2, 6, 3.5], [0, -6, 0, 14, 14, 0.5, 1]], crea: async (S, avanza) => {
  const { scene, cam, tel } = S, cassa = creaCassa(S, tel); await avanza(0.5); const prato = creaPrato(tel), P = prato.U; await avanza(0.8); scene.add(cassa.g, prato.e, prato.t, prato.luc); S.studio('#4c9a3f'); S.sole.position.set(-4, 5.5, 2.4);
  const ORE = [[C('#1c7a3a'), C('#0d3f1c'), C('#a9d63c'), C('#fff3c4')], [C('#a8431c'), C('#3a2a10'), C('#d99a2c'), C('#ffb36a')], [C('#0a1f33'), C('#04120f'), C('#1f5a4a'), C('#5c86b8')]], ov = [C(0), C(0), C(0), C(0)];
  /* camera: posizione, punto guardato */
  let K = []; const fai = () => { const v = S.stretto(); K = v ? [
    [0, { x: 0, y: 5, z: 11, tx: 0, ty: 0.55, f: 34 }], [0.8, { x: -2, y: 2.2, z: 10.4, tx: 0, ty: 0.75, f: 36 }], [1.7, { x: 2.2, y: 1.6, z: 10, tx: 0, ty: 0.8, f: 38 }], [2.25, { x: 0.4, y: 2.9, z: 12, tx: 0, ty: 1.1, f: 38 }], [2.85, { x: -1, y: 2.5, z: 11.8, tx: 0, ty: 1.1, f: 38 }], [3.3, { x: 0, y: 3.8, z: 11, tx: 0, ty: 0.5, f: 34 }], [4, { x: 0, y: 4.8, z: 11, tx: 0, ty: 0.1, f: 34 }]] : [
    [0, { x: 0.6, y: 3.7, z: 7.2, tx: -0.15, ty: 0.72, f: 30 }], [0.8, { x: -2.4, y: 1.05, z: 5.4, tx: -0.2, ty: 1.0, f: 34 }], [1.7, { x: 2.6, y: 0.75, z: 5, tx: -0.2, ty: 1.05, f: 36 }], [2.25, { x: 0.8, y: 2.5, z: 6.6, tx: -0.3, ty: 1.15, f: 34 }], [2.85, { x: -0.7, y: 1.9, z: 6.4, tx: -0.3, ty: 1.2, f: 34 }], [3.3, { x: 0, y: 2.6, z: 7.4, tx: 0, ty: 0.9, f: 32 }], [4, { x: 0.4, y: 3.4, z: 7.6, tx: 0.1, ty: 0.75, f: 30 }]]; }; fai(); addEventListener('resize', fai);
  const vol = $('#vol'); let volume = 0.6, vd = 0.6; vol.addEventListener('input', () => { vd = vol.value / 100; });
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), piano = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.15), q = new THREE.Vector3(); let nt = 0, adesso = 0, sotto = 0; const punto = (x, y) => { v2.set(x / S.W * 2 - 1, 1 - y / S.H * 2); ray.setFromCamera(v2, cam); return ray.ray.intersectPlane(piano, q) && q.length() < 15; };
  const tocca = (e) => { if (e.target.closest?.('a,button,input,label')) return; if (punto(e.clientX, e.clientY)) P.tocchi.value[nt++ % 8].set(q.x, q.z, adesso); }; addEventListener('click', tocca);
  /* se il dispositivo fatica, prato più rado */ S.lento = () => { const g = prato.e.geometry; if (g.instanceCount > 12000) g.instanceCount = Math.floor(g.instanceCount * 0.75); };
  P.tocchi.value[nt++].set(-1.7, 0.8, 0.5);
  return (t, tt, dt, pt) => {
    adesso = tt; const k = pose(K, Math.min(t, 4)), v = S.stretto(), via = fra(t, 1.98, 2.3) * (1 - fra(t, 2.86, 3.05)), or = fra(t, 3.05, 3.4) + fra(t, 3.45, 3.8);
    volume += (vd - volume) * (1 - Math.exp(-dt * 4)); const mostra = fra(t, 0.75, 1.0) * (1 - fra(t, 1.75, 2)); const am = mix(0.42, volume, mostra) * (1 - via * 0.6);
    P.t.value = tt; P.v.value = am; P.fase.value = tt * 7.2 % 628.3185; const colpo = fermo ? 0 : Math.sin(-tt * 7.2 + 0.75 * 4.6) * am;
    const i = Math.min(1, Math.floor(or)), f = or - i; ov.forEach((c, j) => c.copy(ORE[i][j]).lerp(ORE[i + 1][j], f)); P.fondo.value.copy(ov[0]); P.neb.value.set(v ? 9 : 6, v ? 20 : 17); P.giu.value.copy(ov[1]); P.su.value.copy(ov[2]); P.sole.value.copy(ov[3]); scene.background.copy(ov[0]); const notte = lim(or - 1); P.led.value = notte; S.sole.intensity = mix(2.4, 0.8, notte); S.sole.color.copy(ov[3]); scene.environmentIntensity = mix(0.95, 0.4, notte); cassa.M.luce.color.set('#ffd9a8').multiplyScalar(mix(0.9, 1.5 + colpo, notte)); html.style.setProperty('--fondo', '#' + ov[0].getHexString());
    /* i coni pompano; i pezzi si separano lungo l'asse di chi ascolta */
    cassa.coni.forEach(([m, r]) => { m.position.z = 0.53 + colpo * 0.055 * (r > 0.2 ? 1 : 0.3); }); cassa.lati.forEach(([m, d]) => { m.position.x = d * (1.372 + colpo * 0.02); });
    for (const n in DZ) cassa.Z[n].position.z = DZ[n] * via * (v ? 0.62 : 1); cassa.Z.maniglia.position.y = 0.87 + via * 0.22; cassa.g.position.y = via * (v ? 0.6 : 0.42) + Math.abs(colpo) * 0.012; cassa.g.rotation.y = mix(v ? 0.34 : 0.42, v ? -0.62 : -0.78, via) + (pt.rot + pt.sx * 0.12) * (1 - via); cassa.g.rotation.z = colpo * 0.004;
    cam.fov = k.f; const lx = pt.sx * 0.35; cam.position.set(k.x + lx, Math.max(0.5, k.y + pt.sy * 0.25), k.z); cam.lookAt(k.tx, k.ty, 0); if (!v) { const s = mix(-0.1, -0.02, fra(t, 3, 3.4)) ; cam.setViewOffset(S.W, S.H, S.W * s * (1 + fra(t, 0.5, 0.9) * 0.4), 0, S.W, S.H); } else cam.setViewOffset(S.W, S.H, 0, S.H * mix(0.06, 0.1, fra(t, 0.6, 1)), S.W, S.H); cam.updateProjectionMatrix();
    /* la mano piega l'erba */
    const su = pt.vivo && performance.now() - pt.t < 900; sotto += ((su ? 1 : 0) - sotto) * (1 - Math.exp(-dt * 5)); if (su && punto(pt.x, pt.y)) { P.mano.value.x += (q.x - P.mano.value.x) * (sotto < 0.1 ? 1 : 0.25); P.mano.value.y += (q.z - P.mano.value.y) * (sotto < 0.1 ? 1 : 0.25); } P.mano.value.w = sotto;
    S.r.render(scene, cam);
  };
} });
