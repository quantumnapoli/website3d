// CAPOGIRO, «Disegna il tuo giro»: il plastico dal vivo. La linea tracciata sul prospetto diventa binario, il treno la percorre.
import * as THREE from 'three';
import { gsap } from './_shared/engine/core.js';
import { costruisci, PRONTI, ZR, PASSO } from './tracciato.js';
import { creaBinario, creaTreno, INTER } from './binario.js';
import * as K from './modelli.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const caos = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const QUOTE = [0, 10, 20, 30, 40, 50];

export function creaGiro({ canvas, foglio, palco, mobile, ridotto, suStato, suDati, suCircuito }) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.25 : 1.5)); r.setClearColor(0, 0); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.1;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 0.4, 900);
  scene.add(new THREE.HemisphereLight(0xe4f3ff, 0xeadfcd, 2.15));
  const sole = new THREE.DirectionalLight(0xfff0da, 2.5); sole.position.set(-78, 118, 66); sole.castShadow = true; sole.shadow.mapSize.set(mobile ? 1536 : 3072, mobile ? 1536 : 3072);
  Object.assign(sole.shadow.camera, { left: -118, right: 118, top: 86, bottom: -78, near: 20, far: 330 }); sole.shadow.normalBias = 0.16; sole.shadow.bias = -0.0004; sole.shadow.radius = 3; scene.add(sole);

  /* ── base del plastico e arredi ── */
  const arredo = new THREE.Group(), dentro = new THREE.Group(); scene.add(arredo);
  const lastra = (w, d, ra, h, b) => { const s = new THREE.Shape(), x = -w / 2, y = -d / 2; s.moveTo(x + ra, y); s.lineTo(x + w - ra, y); s.quadraticCurveTo(x + w, y, x + w, y + ra); s.lineTo(x + w, y + d - ra); s.quadraticCurveTo(x + w, y + d, x + w - ra, y + d); s.lineTo(x + ra, y + d); s.quadraticCurveTo(x, y + d, x, y + d - ra); s.lineTo(x, y + ra); s.quadraticCurveTo(x, y, x + ra, y); const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 14 }); g.rotateX(-Math.PI / 2); return g; };
  const su = (g, m, y) => { const o = new THREE.Mesh(g, m); o.position.y = y; o.receiveShadow = true; arredo.add(o); return o; };
  su(lastra(216, 134, 46, 6, 1.2), K.M.bianco, -7.6).position.z = -8; su(lastra(207, 125, 43, 0.4, 0.2), K.M.prato, -0.65).position.z = -8;
  const viale = (x, z, w, d, ra) => { const o = su(lastra(w, d, ra, 0.08, 0.02), K.M.sentiero, 0.02); o.position.x = x; o.position.z = z; }; viale(0, 28, 176, 9, 4.4); viale(54, -50, 46, 32, 15); viale(-54, -55, 38, 26, 12); viale(3, 1.5, 25, 17, 8);
  const metti = (m, x, z, ry, dove = arredo) => { K.compatta(m); m.position.set(x, 0.1, z); m.rotation.y = ry; dove.add(m); return m; };
  const vivi = [metti(K.ruota(12.5), 60, -46, -0.32), metti(K.catene(), -54, -55, 0)]; const gi = K.giostra(6.4); vivi.push(metti(gi, 3, 1.5, 0, dentro)); arredo.add(dentro);
  const q = caos(5), gente = []; for (let i = 0; i < 120; i++) { const f = i % 4; if (f < 2) gente.push([-84 + q() * 168, 25 + q() * 7, 0.1]); else if (f === 2) gente.push([34 + q() * 42, -40 + q() * 5, 0.1]); else gente.push([-70 + q() * 34, -45 + q() * 3, 0.1]); }
  arredo.add(K.persone(gente));
  // stazione: banchina e pensilina
  const staz = new THREE.Group(); { const m = (g, mt, x, y, z) => { const o = new THREE.Mesh(g, mt); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; staz.add(o); }; m(new THREE.BoxGeometry(25, 3.2, 4), K.M.bianco, 13, 1.6, 4.2); m(new THREE.BoxGeometry(25, 3.2, 3), K.M.bianco, 13, 1.6, -3.6); m(new THREE.BoxGeometry(27, 0.45, 12.4), K.M.bianco, 13, 9.6, 0.4); m(new THREE.BoxGeometry(27.3, 0.6, 0.3), K.M.giallo, 13, 9.6, 6.6); for (const x of [2, 9.4, 16.8, 24]) { m(new THREE.CylinderGeometry(0.2, 0.2, 6.4, 10), K.M.bianco, x, 6.3, 5.6); m(new THREE.CylinderGeometry(0.2, 0.2, 6.4, 10), K.M.bianco, x, 6.3, -4.6); } K.compatta(staz); staz.add(K.persone([[4, 4, 3.2], [6, 4.6, 3.2], [9, 3.8, 3.2], [12, 4.4, 3.2], [15, 4, 3.2], [18.5, 4.7, 3.2], [21, 4, 3.2]])); scene.add(staz); }
  let boschi = null; const semi = []; for (let k = 0; k < 5000 && semi.length < (mobile ? 190 : 300); k++) { const x = -98 + q() * 196, z = -67 + q() * 118, ra = 1.3 + q() * 1.5; if (Math.hypot(Math.max(0, Math.abs(x) - 60) / 42, Math.max(0, Math.abs(z + 8) - 20) / 40) > 0.94) continue; if (Math.abs(z - 28) < 6.5 && Math.abs(x) < 91 || Math.hypot((x - 54) / 26, (z + 50) / 19) < 1 || Math.hypot((x + 54) / 21, (z + 55) / 15) < 1 || Math.hypot((x - 3) / 15, (z - 1.5) / 11) < 1) continue; if (semi.some((a) => Math.hypot(a[0] - x, a[1] - z) < (a[2] + ra) * 0.95)) continue; semi.push([x, z, ra]); }

  /* ── stato ── */
  const treno = creaTreno(); scene.add(treno.group); let c = null, bin = null, s = 0, corre = !ridotto, attesa = 0, primo = false, modo = 'esterna', nome = '', visibile = false, intro = ridotto ? 1 : 0, W = 1, H = 1, tr = 0, puliti = 0;
  const st = { svela: 1, k: 1, traccia: 0 }, da = { p: V3(), q: new THREE.Quaternion(), f: 26 }, ora = { p: V3(), q: new THREE.Quaternion(), f: 26 }, pt = { x: 0, y: 0, sx: 0, sy: 0 }, seg = V3(0, 12, 0), mm = new THREE.Matrix4(), dir = V3(), des = V3(), alto = V3(0, 1, 0), pr = { p: V3(), t: V3(), u: V3() }, pr2 = { p: V3(), t: V3(), u: V3() }, qn = new THREE.Quaternion(), poiQ = new THREE.Quaternion(), X = V3(), Z = V3(), Y = V3();
  palco.addEventListener('pointermove', (e) => { const b = palco.getBoundingClientRect(); pt.x = (e.clientX - b.left) / b.width * 2 - 1; pt.y = (e.clientY - b.top) / b.height * 2 - 1; }, { passive: true });

  function posa() {                                         // posa desiderata della camera per il modo corrente
    const ar = W / H, tele = 26 * Math.PI / 360;
    if (modo === 'disegno') { const Dv = 36.5 / Math.tan(tele); ora.p.set(0, W < 760 ? 19 : 22.5, ZR + Dv); ora.q.identity(); ora.f = 26; return; }
    if (modo === 'prima' && c) {
      const o = treno.leggi(c, s + 0.4, pr), av = treno.leggi(c, s + 5.5, pr2); ora.p.copy(o.p).addScaledVector(o.u, 2.55).addScaledVector(o.t, -0.35); Z.copy(o.t).lerp(av.t, 0.45).normalize().addScaledVector(o.u, -0.1).normalize().negate(); X.crossVectors(o.u, Z).normalize(); Y.crossVectors(Z, X); mm.makeBasis(X, Y, Z); qn.setFromRotationMatrix(mm); poiQ.slerp(qn, primo ? 1 : 0.32); primo = false; ora.q.copy(poiQ); ora.f = ar < 0.8 ? 84 : 66; return;
    }
    const largo = c ? c.x1 - c.x0 : 140, cx = c ? (c.x0 + c.x1) / 2 : 0, alt = c ? c.hMax : 40, stretto = ar < 0.95;
    const az = (stretto ? 0.62 : 0.4) + (ridotto ? 0 : Math.sin(tr * 0.09) * 0.16) + pt.sx * 0.16 + (1 - intro) * 0.75, el = lerp(0.07, stretto ? 0.36 : 0.27, intro) + pt.sy * 0.05;
    const semiL = (largo * Math.cos(az) + 48 * Math.sin(az)) / 2, tw = Math.tan(tele) * ar;
    let D = Math.max(semiL * 1.2 / tw, (alt * 0.5 + 17) / (Math.tan(tele) * (stretto ? 0.5 : 0.56))); const segue = stretto ? 0.62 : 0.12; if (stretto) D = Math.min(D, 330); D *= lerp(0.36, 1, intro);
    const tp = c ? treno.vagoni[2].position : dir.set(0, 10, 0); des.set(lerp(cx, tp.x, Math.max(segue, 1 - intro)), lerp(alt * 0.42, tp.y, Math.max(segue * 0.5, 1 - intro)), lerp(1, tp.z, Math.max(segue, 1 - intro))); seg.lerp(des, ridotto ? 1 : 0.07);
    dir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); ora.p.copy(seg).addScaledVector(dir, D); mm.lookAt(ora.p, seg, alto); ora.q.setFromRotationMatrix(mm); ora.f = 26;
  }
  function vai(m, dur = 1.5) {
    if (m === modo) return; da.p.copy(cam.position); da.q.copy(cam.quaternion); da.f = cam.fov; modo = m; if (m === 'prima') primo = true; gsap.killTweensOf(st, 'k'); st.k = 0; gsap.to(st, { k: 1, duration: ridotto ? 0.01 : dur, ease: 'power3.inOut' }); suStato(modo);
  }

  /* ── costruzione ── */
  function monta(linea, n, { mano = false, subito = false } = {}) {
    const nuovo = costruisci(linea); if (bin) { scene.remove(bin.group); bin.dispose(); }
    c = nuovo; nome = n; bin = creaBinario(c); scene.add(bin.group); staz.position.set(c.stazione.x, 0, c.stazione.z); s = c.lunghezza - 3; attesa = 0.9;
    if (boschi) { arredo.remove(boschi); boschi.children.forEach((o) => { o.geometry.dispose(); o.dispose(); }); }
    boschi = K.alberi(semi.filter(([x, z, ra]) => { for (let i = 0; i < c.n; i += 2) { const p = c.P[i]; if (Math.hypot(p[0] - x, p[2] - z) < ra + 2.7 && p[1] < ra * 3.4 + 3) return false; } return !(x > c.stazione.x - 5 && x < c.stazione.x + 31 && z > 7 && z < 24); }), mobile ? 2 : 3); arredo.add(boschi);
    dentro.visible = !c.P.some((p) => Math.hypot(p[0] - 3, p[2] - 1.5) < 9.6 && p[1] < 14);
    gsap.killTweensOf(st, 'svela'); st.svela = 0; if (ridotto || subito) st.svela = 1; else gsap.to(st, { svela: 1, duration: mano ? 2.6 : 1.9, ease: 'power2.inOut', delay: mano ? 0.25 : 0 }); bin.svela(st.svela);
    treno.posa(c, s); suCircuito(c, nome); r.shadowMap.needsUpdate = true;
  }

  /* ── disegno ── */
  const x2 = foglio.getContext('2d'); let punti = [], tratto = false, linea3 = null, dpr = 1; const ray = new THREE.Raycaster(), piano = new THREE.Plane(V3(0, 0, 1), -ZR), tmp = V3(), nd = new THREE.Vector2();
  const aSchermo = (x, y, z = ZR) => { tmp.set(x, y, z).project(cam); return [(tmp.x + 1) / 2 * W, (1 - tmp.y) / 2 * H]; };
  const aMondo = (px, py) => { nd.set(px / W * 2 - 1, 1 - py / H * 2); cam.updateMatrixWorld(); ray.setFromCamera(nd, cam); return ray.ray.intersectPlane(piano, tmp) ? [tmp.x, tmp.y] : null; };
  function disegnaFoglio() {
    const g = modo === 'disegno' ? st.k : modo === 'esterna' ? 1 - st.k : 0; const vela = modo === 'disegno' || st.fuori ? g : 0;
    if (vela < 0.004 && st.traccia < 0.004) { if (!puliti) { x2.clearRect(0, 0, foglio.width, foglio.height); puliti = 1; } return; } puliti = 0; x2.setTransform(dpr, 0, 0, dpr, 0, 0); x2.clearRect(0, 0, W, H);
    if (vela > 0.004) {
      x2.globalAlpha = vela; x2.fillStyle = 'rgba(233,246,253,.86)'; x2.fillRect(0, 0, W, H); const xl = aMondo(0, H / 2), xr = aMondo(W, H / 2); if (xl && xr) {
        x2.lineWidth = 1; x2.strokeStyle = 'rgba(23,56,79,.1)'; x2.beginPath(); for (let x = Math.ceil(xl[0] / 10) * 10; x < xr[0]; x += 10) { const a = aSchermo(x, 0), b = aSchermo(x, 54); x2.moveTo(a[0], a[1]); x2.lineTo(b[0], b[1]); } x2.stroke();
        x2.font = '500 13px "Red Hat Display", sans-serif'; x2.textBaseline = 'bottom'; for (const h of QUOTE) { const a = aSchermo(0, h); x2.strokeStyle = h ? 'rgba(23,56,79,.17)' : 'rgba(23,56,79,.7)'; x2.lineWidth = h ? 1 : 2; x2.beginPath(); x2.moveTo(0, a[1]); x2.lineTo(W, a[1]); x2.stroke(); x2.fillStyle = '#17384f'; x2.fillText(h ? `${h} m` : 'Terra', W < 700 ? 14 : 30, a[1] - 4); }
        if (!punti.length && !tratto) { const f = (performance.now() / 2600) % 1.35, es = PRONTI.forte, sc = Math.min(1, (xr[0] - xl[0]) / 128), n = Math.floor(es.length * Math.min(1, f)); if (n > 2) { x2.strokeStyle = 'rgba(255,97,72,.42)'; x2.lineWidth = 5; x2.lineCap = x2.lineJoin = 'round'; x2.setLineDash([2, 11]); x2.beginPath(); for (let i = 0; i < n; i++) { const p = aSchermo(es[i][0] * sc, 5 + es[i][1] * sc); i ? x2.lineTo(...p) : x2.moveTo(...p); } x2.stroke(); x2.setLineDash([]); } }
      } x2.globalAlpha = 1;
    }
    const L = tratto || !linea3 ? null : linea3; x2.lineCap = x2.lineJoin = 'round';
    if (tratto && punti.length > 1) { x2.strokeStyle = '#ff6148'; x2.lineWidth = 7; x2.beginPath(); punti.forEach((p, i) => (i ? x2.lineTo(...p) : x2.moveTo(...p))); x2.stroke(); }
    if (L && st.traccia > 0.004) { x2.globalAlpha = st.traccia; x2.strokeStyle = '#ff6148'; x2.lineWidth = 6; x2.beginPath(); L.forEach((p, i) => { const a = aSchermo(p[0], p[1]); i ? x2.lineTo(...a) : x2.moveTo(...a); }); x2.stroke(); x2.globalAlpha = 1; }
  }
  const locale = (e) => { const b = foglio.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  foglio.addEventListener('pointerdown', (e) => { if (modo !== 'disegno' || st.k < 0.98 || !e.isPrimary) return; e.preventDefault(); foglio.setPointerCapture(e.pointerId); tratto = true; punti = [locale(e)]; suStato('disegno', 'tratto'); });
  foglio.addEventListener('pointermove', (e) => { if (!tratto || !e.isPrimary) return; for (const k of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const p = locale(k), u = punti[punti.length - 1]; if (Math.hypot(p[0] - u[0], p[1] - u[1]) > 3) punti.push(p); } });
  const chiudi = () => { if (!tratto) return; tratto = false; const m = punti.map((p) => aMondo(...p)).filter(Boolean).map(([x, y]) => [x, clamp(y, 2, 54)]); punti = []; const l = m.reduce((a, p, i) => a + (i ? Math.hypot(p[0] - m[i - 1][0], p[1] - m[i - 1][1]) : 0), 0), largo = m.length ? Math.max(...m.map((p) => p[0])) - Math.min(...m.map((p) => p[0])) : 0; if (l < 24 || largo < 15) { suStato('disegno', 'corta'); return; } usa(m); };
  foglio.addEventListener('pointerup', chiudi); foglio.addEventListener('pointercancel', () => { tratto = false; punti = []; });
  function usa(m) { linea3 = m; st.traccia = 1; st.fuori = true; monta(m, 'mano', { mano: true }); gsap.to(st, { traccia: 0, duration: 1.1, delay: 1.3, onComplete: () => { st.fuori = false; linea3 = null; } }); corre = !ridotto || corre; vai('esterna', 2.2); }

  /* ── ciclo ── */
  function misura() { W = palco.clientWidth; H = palco.clientHeight; r.setSize(W, H, false); cam.aspect = W / H; dpr = Math.min(devicePixelRatio || 1, 2); foglio.width = W * dpr; foglio.height = H * dpr; }
  let fr = 0, giu = 0;
  function passo(dt) {
    tr += dt; fr++; pt.sx += (pt.x - pt.sx) * 0.05; pt.sy += (pt.y - pt.sy) * 0.05;
    if (c) {
      if (st.svela < 1 || bin) bin.svela(st.svela);
      let v = 0; if (corre && st.svela > 0.98 && modo !== 'disegno') { if (attesa > 0) attesa -= dt; else { const L = c.lunghezza, casa = L - 3; v = c.V[Math.floor(s / PASSO) % c.n];
        const fatta = (s - casa + L) % L, manca = (casa - s + L) % L; if (fatta < 40) v = Math.min(v, 1.2 + fatta * 0.6); else if (manca < 30) v = Math.max(0.6, Math.min(v, manca * 0.6));
        if (fatta > 40 && manca <= v * dt + 0.05) { s = casa; attesa = 2.6; suDati({ arrivo: true }); } else s = (s + v * dt) % L; } }
      treno.posa(c, s); treno.prima.forEach((o) => { o.visible = !(modo === 'prima' && st.k > 0.6); }); treno.group.visible = modo !== 'disegno' && st.svela > 0.12; bin.group.visible = modo !== 'disegno';
      const i = Math.floor(s / PASSO) % c.n; if (fr % 4 === 0 || mobile && fr % 6 === 0) suDati({ h: treno.vagoni[0].position.y, v: v * 3.6, u: s / c.lunghezza, m: v ? c.M[i] : 0, s });
    }
    if (!ridotto) vivi.forEach((o) => o.userData.anima(tr)); if (modo === 'disegno') dentro.visible = false;
    posa(); const k = st.k; if (k < 1) { cam.position.lerpVectors(da.p, ora.p, k); cam.quaternion.slerpQuaternions(da.q, ora.q, k); cam.fov = lerp(da.f, ora.f, k); } else { cam.position.copy(ora.p); cam.quaternion.copy(ora.q); cam.fov = ora.f; } cam.near = modo === 'prima' ? 0.2 : 1; giu = lerp(giu, modo === 'esterna' ? (W / H < 0.95 ? lerp(0.42, 0.025, intro) : 0.1 * intro) : 0, modo === 'disegno' && st.k > 0.97 ? 1 : 0.06); if (giu > 0.001) cam.setViewOffset(W, H, 0, -giu * H, W, H); else cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    if (fr % (mobile ? 3 : 2) === 0) r.shadowMap.needsUpdate = true;
    r.render(scene, cam); disegnaFoglio();
  }
  let ult = 0; const tic = () => { if (!visibile || document.hidden) { ult = 0; return; } const n = performance.now(), dt = ult ? Math.min(0.05, (n - ult) / 1000) : 0.016; ult = n; passo(dt); }; gsap.ticker.add(tic);
  misura(); new ResizeObserver(misura).observe(palco);
  monta(PRONTI.capogiro, 'capogiro', { subito: true }); r.compile(scene, cam);
  return {
    pronto: (n) => { if (modo === 'disegno') vai('esterna'); monta(PRONTI[n], n); if (modo === 'prima') primo = true; },
    disegna: () => { punti = []; linea3 = null; st.traccia = 0; st.fuori = true; vai('disegno', 1.3); }, annulla: () => { dentro.visible = !c.P.some((p) => Math.hypot(p[0] - 3, p[2] - 1.5) < 9.6 && p[1] < 14); vai('esterna', 1.2); },
    prima: (v) => vai(v ? 'prima' : 'esterna', 1.6), corri: (v) => { corre = v; if (v) attesa = 0; }, get corre() { return corre; }, get modo() { return modo; }, get nome() { return nome; }, get circuito() { return c; },
    intro: (v) => { intro = ridotto ? 1 : v; }, visibile: (v) => { visibile = v; }, usa, vaiA: (m) => { s = m; attesa = 0; if (modo === 'prima') primo = true; }, passo, get s() { return s; },
  };
}
