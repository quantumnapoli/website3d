// Albora: buio, si tira la cordicella, la stanza si accende. Il cursore scalda o raffredda la luce, poi la testa si apre.
import { THREE, gsap, fermo, lim, mix, fra, $, avvia, pose } from './_shared/engine/prodotto/scena.js';
import { creaLampada } from './prodotto.js';
const C = (h) => new THREE.Color(h);
avvia({ fov: 24, ombra: 3.4, luci: [[-7, 2, -3, 0.7, 9, 14], [7, 2, -4, 0.5, 9, 9], [0, 8, -2, 7, 0.8, 5], [-6, 2, 5, 1, 6, 0.6]], crea: async (S, avanza) => {
  const { scene, cam, r, tel } = S, F = (o) => new THREE.MeshPhysicalMaterial(o), rosa = '#ee6f93';
  const M = { pelle: F({ color: '#f57ba2', roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.2 }), bianco: F({ color: '#fff4f0', roughness: 0.6 }), alu: F({ color: '#d9dce0', metalness: 1, roughness: 0.3 }), piastra: F({ color: '#f3efe8', roughness: 0.5 }), ottone: F({ color: '#e9b45c', metalness: 1, roughness: 0.22 }), led: F({ color: '#ffd76a', emissive: '#ffb24a', roughness: 0.4 }), diff: F({ color: '#fff7ee', emissive: '#ffcf96', roughness: 0.5, transparent: true, side: THREE.DoubleSide }) };
  M.ottone.envMap = M.alu.envMap = S.neutro; const L = creaLampada(M, tel); await avanza(0.7); scene.add(L.g); S.studio('#1a0a12'); r.shadowMap.autoUpdate = true;
  /* stanza rotonda: pavimento che sale nella parete, un colore solo da ogni lato */
  const pr = [new THREE.Vector2(0.001, 0), new THREE.Vector2(4, 0), new THREE.Vector2(9, 0), new THREE.Vector2(14, 0)]; for (let i = 1; i <= 30; i++) { const a = i / 30 * Math.PI / 2; pr.push(new THREE.Vector2(14 + Math.sin(a) * 5, 5 - Math.cos(a) * 5)); } pr.push(new THREE.Vector2(19, 26)); const gs = new THREE.LatheGeometry(pr.reverse(), 96); const ms = new THREE.MeshLambertMaterial({ color: '#ff9fc0' }), stanza = new THREE.Mesh(gs, ms); stanza.receiveShadow = true; scene.add(stanza);
  /* luci: il faro dentro la cupola e il rimbalzo della stanza */
  const faro = new THREE.SpotLight('#ffd0a0', 0, 14, 1.12, 0.75, 1.1); faro.castShadow = true; faro.shadow.mapSize.setScalar(tel ? 1024 : 2048); faro.shadow.bias = -0.0008; faro.shadow.normalBias = 0.02; faro.shadow.radius = 6; faro.shadow.camera.near = 0.25; L.testa.add(faro, faro.target); faro.position.set(0, -0.5, 0); faro.target.position.set(0, -3, 0); const aria = new THREE.HemisphereLight('#fff', '#ffc4d6', 0); scene.add(aria); const parete = new THREE.PointLight('#fff', 0, 30, 1.2); parete.position.set(-2.4, 3.4, 4.5); scene.add(parete);
  L.guscio.children.forEach((m) => { m.castShadow = false; }); L.diff.children[0].receiveShadow = false; L.ghiera.children[0].castShadow = false; L.diss.children.concat(L.led.children).forEach((m) => { m.castShadow = false; }); S.sole.intensity = 0; S.sole.castShadow = false;
  /* interruttore */
  const st = { on: 0, tiro: 0, acc: false, mano: false }, bt = $('#tira'), html = document.documentElement, meta = $('meta[name=theme-color]');
  const accendi = (v, mano) => { if (mano) st.mano = true; if (v === st.acc) return; st.acc = v; bt.setAttribute('aria-pressed', v); bt.textContent = v ? 'Spegni' : 'Tira il filo'; meta.content = v ? '#f58db0' : '#000000'; html.style.setProperty('--fondo', v ? '#f58db0' : '#000000'); if (fermo) { st.on = +v; return; } gsap.timeline().to(st, { tiro: 1, duration: 0.16, ease: 'power2.out', overwrite: true }).to(st, { tiro: 0, duration: 1.1, ease: 'elastic.out(1,.25)' }); gsap.to(st, v ? { on: 1, duration: 1.5, delay: 0.14, ease: 'power3.out' } : { on: 0, duration: 0.5, delay: 0.14, ease: 'power2.in' }); };
  bt.onclick = () => accendi(!st.acc, true); const ray = new THREE.Raycaster(), p3 = new THREE.Vector3(); addEventListener('click', (e) => { if (S.t > 1.9 || e.target.closest('a,button,input,form')) return; L.palla.getWorldPosition(p3); p3.project(cam); const x = (p3.x + 1) / 2 * S.W, y = (1 - p3.y) / 2 * S.H; if (Math.hypot(e.clientX - x, e.clientY - y) < 90) accendi(!st.acc, true); });
  const ora = $('#ora'), cal = $('#calore'); let k = 0.22, kv = 0.22; const NOMI = [[0.15, 'Luce da camino'], [0.4, 'Luce da tramonto'], [0.65, 'Luce da ufficio'], [0.88, 'Luce da mezzogiorno'], [2, 'Luce da frigorifero']]; cal.oninput = () => { k = cal.value / 100; ora.textContent = NOMI.find((n) => k < n[0])[1]; cal.setAttribute('aria-valuetext', ora.textContent); accendi(true); }; const caldo = C('#ff9b4a'), medio = C('#ffe2c4'), freddo = C('#c3dcff'), cl = C('#fff');
  let K = []; const fai = () => { const v = S.stretto(); K = [
    [0, { d: v ? 15 : 9.6, x: v ? 0.62 : -0.35, y: v ? 1.05 : 1.42, a: 0.42, e: 0.03 }], [1, { d: v ? 14.5 : 10.4, x: v ? 0.5 : -0.1, y: v ? 1.05 : 1.5, a: 0.1, e: 0.06 }], [1.8, { d: v ? 14 : 10, x: 0.5, y: v ? 1.05 : 1.5, a: -0.35, e: 0.06 }],
    [2.25, { d: v ? 10.5 : 7.6, x: v ? 1.0 : 0.75, y: v ? 1.1 : 1.45, a: -0.5, e: -0.02 }], [2.8, { d: v ? 10.5 : 7.6, x: v ? 1.0 : 0.75, y: v ? 1.1 : 1.45, a: 0.35, e: -0.1 }], [3.1, { d: v ? 14.5 : 10.4, x: v ? 0.5 : 0.85, y: v ? 1.0 : 1.35, a: 0.3, e: 0.05 }], [4, { d: v ? 14.5 : 10.4, x: v ? 0.5 : 0.85, y: v ? 1.0 : 1.35, a: 0.1, e: 0.05 }]]; }; fai(); addEventListener('resize', fai);
  let cls = null;
  return (t, tt, dt, pt) => {
    /* chi scorre senza tirare il filo trova la luce accesa; in fondo si spegne da sola */
    if (t > 0.62 && t < 3.3 && !st.acc) accendi(true); else if (t >= 3.5 && st.acc) accendi(false); else if (t < 0.3 && st.acc && !st.mano) accendi(false);
    const on = st.on, c = pose(K, t), a = c.a + pt.rot * 0.7 + pt.sx * 0.12, e = c.e + pt.sy * -0.05; if ((on > 0.4) !== cls) { cls = on > 0.4; html.classList.toggle('accesa', cls); }
    cam.position.set(c.x + Math.sin(a) * Math.cos(e) * c.d, Math.max(0.12, c.y + Math.sin(e) * c.d), Math.cos(a) * Math.cos(e) * c.d); cam.lookAt(c.x, c.y, 0);
    kv += (k - kv) * (1 - Math.exp(-dt * 6)); kv < 0.5 ? cl.lerpColors(caldo, medio, kv * 2) : cl.lerpColors(medio, freddo, kv * 2 - 1);
    faro.color.copy(cl); faro.intensity = on * 40; aria.color.copy(cl).lerp(C('#fff'), 0.72); aria.intensity = on * 2.7; parete.color.copy(cl); parete.intensity = on * 9; M.led.emissive.copy(cl); M.led.emissiveIntensity = 0.05 + on * 1.6; M.diff.emissive.copy(cl); M.diff.emissiveIntensity = on * 0.95;
    scene.environmentIntensity = mix(1.15, 0.55, on); M.ottone.envMapIntensity = M.alu.envMapIntensity = 0.3 + on * 0.75; scene.background.set(0x000000).lerp(C(rosa), on);
    /* apertura */
    const o = fra(t, 2.0, 2.35) * (1 - fra(t, 2.78, 3.02)); L.diss.position.y = -o * 0.5; L.led.position.y = -o * 0.7; L.diff.position.y = -o * 0.8; L.ghiera.position.y = -o * 1.0; L.led.rotation.y = o * 1.2; M.diff.opacity = 1 - o * 0.45;
    L.corda.scale.y = 1 + st.tiro * 0.22; L.corda.rotation.z = (fermo ? 0 : Math.sin(tt * 1.7) * 0.025) + pt.sx * 0.05; L.corda.position.y = -0.56 - o * 1.0; L.palla.scale.y = 1 / L.corda.scale.y; L.testa.rotation.z = 0.1 - st.tiro * 0.035;
    S.r.render(scene, cam);
  };
} });
