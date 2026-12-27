// Quattrogambe: le sedie volano attorno alla scritta che corre, poi cadono in pila; se ne aggiungono altre a mano.
import { THREE, gsap, fermo, lim, mix, fra, liscia, $, avvia, pose, tinte } from './_shared/engine/prodotto/scena.js';
import { creaSedia, parola } from './prodotto.js';
const C = (h) => new THREE.Color(h), TINTE = [['Pomodoro', '#ff4a26', '#b9a4ff'], ['Menta', '#1fb387', '#ffc2d4'], ['Limone', '#ffcf1f', '#7fb8ff'], ['Notte', '#2b1a6b', '#ffb46b']];
const NUM = ['', 'Una', 'Due', 'Tre', 'Quattro', 'Cinque', 'Sei', 'Sette', 'Otto', 'Nove', 'Dieci', 'Undici', 'Dodici'];
/* rimbalzo della caduta */
const rimb = (x) => { x = lim(x); const n = 7.5625, d = 2.75; return x < 1 / d ? n * x * x : x < 2 / d ? n * (x -= 1.5 / d) * x + 0.75 : x < 2.5 / d ? n * (x -= 2.25 / d) * x + 0.9375 : n * (x -= 2.625 / d) * x + 0.984375; };
avvia({ fov: 24, ombra: 4.4, luci: [[0, 8, 2, 9, 5, 7], [-7, 2, 3, 2.4, 8, 6], [7, 0, 2, 1.4, 9, 4], [0, -7, 2, 12, 6, 1.2, 1], [2, 4, 8, 5, 3, 1.6], [0, 1, -8, 12, 5, 2]], crea: async (S, avanza) => {
  const { scene, cam, tel } = S, ge = creaSedia(tel); await avanza(0.5); try { await document.fonts.load('700 400px "Funnel Display"'); } catch {} S.studio('#b9a4ff'); scene.environmentIntensity = 0.9; S.sole.intensity = 2.1;
  const mat = TINTE.map(([, c]) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.38, clearcoat: 0.35, clearcoatRoughness: 0.3 }));
  const sedia = (i) => { const p = new THREE.Group(), m = new THREE.Mesh(ge, mat[i % 4]); m.castShadow = m.receiveShadow = true; m.position.y = -0.87; p.add(m); p.userData.m = m; return p; };
  /* scritta: una parola per piano, tutte in fila */
  const mondo = new THREE.Group(); scene.add(mondo); const riga = new THREE.Group(); mondo.add(riga); let L = 0; const H0 = 3.3; for (const w of ['Niente viti,', 'niente colla,', 'niente attrezzi']) { const p = parola(w, '#1b1040', H0); p.position.x = L + p.userData.w / 2; L += p.userData.w + 0.62; riga.add(p); }
  /* sedie in volo: x lungo la scritta, y, profondità, colore, giro */
  const V = [[-2.75, -0.05, 2.7, 0, 0.5], [-0.2, 1.15, -2.6, 2, 3.1], [0.75, -0.75, 0.9, 1, 5.2], ...Array.from({ length: 13 }, (_, i) => [3.4 + i * (L - 3.6) / 12.4, [0.95, -0.95, 0.75, -0.5, 0.3][i % 5], [-3.2, 1.9, 1.1, -3, 2.4, 0.9][i % 6], (i + 3) % 4, i * 2.1 + 0.6])].map(([x, y, z, c, r]) => { const s = sedia(c); Object.assign(s.userData, { x, y, z, r }); mondo.add(s); return s; });
  /* pila */
  const pila = new THREE.Group(); scene.add(pila); const P = []; for (let i = 0; i < 12; i++) { const s = sedia(i); s.userData.k = 0; pila.add(s); P.push(s); } let extra = 0; const om = new THREE.ShadowMaterial({ opacity: 0.2, color: '#1b1040' }), pav = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), om); pav.receiveShadow = true; pila.add(pav);
  const bt = $('#piu'), conta = $('#conta'), scrivi = () => { const n = 5 + extra; conta.textContent = n === 12 ? 'Dodici, meglio fermarsi' : `${NUM[n]} nello spazio di una`; bt.textContent = n === 12 ? 'Ricomincia' : 'Aggiungine una'; };
  let scossa = 0; bt.onclick = () => { if (extra === 7) { P.slice(5).forEach((s, j) => gsap.to(s.userData, { k: 0, duration: fermo ? 0 : 0.5, delay: fermo ? 0 : (6 - j) * 0.05, ease: 'power2.in' })); extra = 0; } else { const s = P[5 + extra]; extra++; gsap.to(s.userData, { k: 1, duration: fermo ? 0 : 0.9, ease: 'none', overwrite: true }); gsap.delayedCall(0.33, () => { scossa = 1; }); } scrivi(); };
  /* sedia finale a scelta di colore */
  const una = sedia(0); una.userData.m.material = mat[0].clone(); scene.add(una); const fc = C('#b9a4ff'), base = C('#b9a4ff'), sc = C('#b9a4ff'); tinte($('#tinte'), TINTE.map((t) => [t[0], t[1]]), (i, sub) => { const [n, c, f] = TINTE[i]; $('#nomecolore').textContent = n; const a = una.userData.m.material.color, A = a.clone(), B = C(c), D = fc.clone(), E = C(f), o = { k: 0 }, v = () => { a.lerpColors(A, B, o.k); fc.lerpColors(D, E, o.k); }; if (sub || fermo) { o.k = 1; v(); } else { gsap.to(o, { k: 1, duration: 0.7, onUpdate: v }); gsap.fromTo(una.userData, { g: -6.2832 }, { g: 0, duration: 1.3, ease: 'power3.out' }); } }); una.userData.g = 0;
  let alt = 0; const meta = $('meta[name=theme-color]'); let ultimo = '';
  return (t, tt, dt, pt) => {
    const v = S.stretto(), [W, H] = S.larg(12), a = lim(t / 1.02), via = fra(t, 0.98, 1.12), fine = fra(t, 1.82, 2.0), scala = v ? 0.82 : 1;
    /* scritta e sedie corrono insieme: la profondità dà le velocità diverse */
    mondo.visible = t < 1.14; mondo.scale.setScalar(scala); const da = v ? 1.05 : W * 0.86 + 0.2, x = mix(da, -(L * scala) - W * 1.5 - 1, a); riga.position.set(0, 0.06, 0); mondo.position.set(x, v ? 0.5 : 0.25, 0); riga.position.x = v ? 1.4 : 0.6;
    for (const s of V) { const u = s.userData, o = fermo ? 0 : Math.sin(tt * 0.7 + u.r * 3) * 0.09; s.position.set(u.x + (v ? 1.35 : 0), u.y + o, u.z); s.rotation.set(0.24 + Math.sin(u.r) * 0.3 - pt.sy * 0.12, u.r + a * 3.4 + pt.rot * (u.z > 0 ? 1 : 0.5) + pt.sx * 0.3 + (fermo ? 0 : tt * 0.12), Math.cos(u.r * 2) * 0.3); }
    /* pila: cinque cadono con lo scroll, le altre con il pulsante */
    pila.visible = t > 0.9 && t < 1.995; const n = 5 + extra; alt += (Math.max(0, n - 6) - alt) * (1 - Math.exp(-dt * 4)); scossa *= Math.exp(-dt * 6);
    P.forEach((s, i) => { const k = i < 5 ? lim((t - 1.04 - i * 0.055) / 0.16) : s.userData.k, r = fermo ? +(k > 0.5) : rimb(k); s.visible = k > 0; s.position.set(0, 0.87 + i * 0.155 + (1 - r) * 7, -i * 0.012); s.rotation.y = (1 - r) * 0.6; s.rotation.z = scossa * Math.sin(tt * 30 + i) * 0.006 * i; });
    pila.position.set(v ? 0 : 1.1 * (1 - fine), -1.95, fine * -0.01); pila.rotation.y = -0.62 + (t > 1.1 ? pt.rot : 0) + pt.sx * 0.2 + (t - 1.2) * 1.1; pila.position.y = (v ? -1.0 : -1.95) - fine * H * 3; pila.scale.setScalar(v ? 0.84 : 1.12);
    /* finale */
    una.visible = t > 1.8; const e = fra(t, 1.86, 2.08); una.position.set(v ? 0 : 0.2, mix(H * 2.4, v ? 0.75 : 0.15, e) + (fermo ? 0 : Math.sin(tt * 0.9) * 0.05), v ? 0 : 3.2); una.rotation.set(0.2 - pt.sy * 0.1, -0.6 + una.userData.g + pt.rot + pt.sx * 0.3 + (1 - e) * 3 + (fermo ? 0 : Math.sin(tt * 0.4) * 0.15), 0.12);
    const d = 12 + alt * (v ? 0.3 : 0.12); cam.position.set(0, 0.9 * via * (1 - fine) + alt * 0.12 + (pila.visible && !fine ? 0.9 : 0) * via, d); cam.lookAt(0, (0.12 + alt * 0.11) * via * (1 - fine), 0);
    S.sole.position.set(-3.2, 7, 5.5); sc.lerpColors(base, fc, fine); scene.background.copy(sc); const h = '#' + sc.getHexString(); if (h !== ultimo) { ultimo = h; meta.content = h; document.documentElement.style.setProperty('--fondo', h); } S.r.render(scene, cam);
  };
} });
