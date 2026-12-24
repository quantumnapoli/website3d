// Timpano: il guscio si scioglie sotto il dito, una lama di luce lo toglie, i pezzi si separano, si entra dal gommino.
import { THREE, gsap, ScrollTrigger, fermo, lim, mix, fra, liscia, $, $$, creaScena, orologio, pose, scorri } from './scena.js';
import { creaAuricolare, creaCustodia, piste, fori, BECCO } from './prodotto.js';
const html = document.documentElement, V3 = THREE.Vector3, C = (h) => new THREE.Color(h);
const TINTE = [['Smeraldo', '#06864f', '#0ba566'], ['Mandarino', '#d23f0a', '#f2581c'], ['Oltremare', '#2746e8', '#3557ff'], ['Prugna', '#7a1f4f', '#8f2a60'], ['Grafite', '#2a2c30', '#3a3d43']];
const NOMI = ['Calotta', 'Antenna', 'Microfoni', 'Batteria', 'Scheda', 'Magnete', 'Bobina', 'Membrana', 'Guscio', 'Griglia', 'Gommino'];
NOMI.forEach((n, i) => { const e = document.createElement('li'); e.textContent = n; if (i % 2) e.className = 'su'; $('#nomi').append(e); });
const avanza = (x) => { $('#attesa i').style.transform = `scaleX(${x})`; }, respiro = () => new Promise((r) => setTimeout(r, 0));

async function via() {
  avanza(0.2); const S = creaScena({ fov: 26 }), { scene, cam, U, tel, W: _ } = S; await respiro();
  const F = (o) => new THREE.MeshPhysicalMaterial(o), st = (o) => new THREE.MeshStandardMaterial(o);
  const M = {
    guscio: S.taglia(F({ color: TINTE[0][2], roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.04 })), fodera: F({ color: TINTE[0][2], roughness: 0.55 }), gomma: S.taglia(F({ color: TINTE[0][2], roughness: 0.62, sheen: 0.5, sheenRoughness: 0.5, sheenColor: C('#ffffff') }), { lama: false }),
    acciaio: st({ color: '#e4e6ea', metalness: 1, roughness: 0.24 }), oro: st({ color: '#f1b65c', metalness: 1, roughness: 0.24 }), rame: st({ color: '#f08a56', metalness: 1, roughness: 0.2 }), membrana: F({ color: '#f3b877', metalness: 0.9, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.2, side: THREE.DoubleSide }),
    scheda: F({ map: piste(), roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.15 }), bordo: st({ color: '#20332c', roughness: 0.6 }), chip: F({ color: '#15171a', roughness: 0.35, clearcoat: 0.3 }), ceramica: st({ color: '#d9c4a0', roughness: 0.4, metalness: 0.3 }), film: F({ color: '#1b1410', roughness: 0.3, clearcoat: 0.6 }), buio: st({ color: '#0a0a0b', roughness: 0.6 }), accento: F({ color: TINTE[0][2], roughness: 0.3, clearcoat: 1 }),
    griglia: st({ color: '#c9ccd2', metalness: 1, roughness: 0.35, alphaMap: fori(), alphaTest: 0.5, transparent: true, side: THREE.DoubleSide }), interno: F({ color: TINTE[0][2], roughness: 0.4 }), pozzo: F({ color: TINTE[0][2], roughness: 0.6, side: THREE.DoubleSide }), led: new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }) };
  for (const n of ['acciaio', 'oro', 'rame', 'membrana', 'griglia', 'scheda', 'chip', 'film', 'ceramica']) M[n].envMap = S.neutro; avanza(0.45); await respiro(); const a = creaAuricolare(M, tel); avanza(0.65); await respiro(); const b = creaAuricolare(M, tel); avanza(0.8); await respiro(); const cu = creaCustodia(M, tel); avanza(0.9); await respiro();
  for (const x of [a, b]) { for (const n of ['calotta', 'guscio']) { const m = new THREE.Mesh(x.P[n].children[0].geometry, S.spettro); m.renderOrder = 5; x.P[n].add(m); x['s' + n] = m; } x.q = new THREE.Group(); x.q.add(x.g); scene.add(x.q); }
  b.g.scale.x = -1; scene.add(cu.g);
  /* il becco del secondo è specchiato: il verso delle facce lo sistema three dalla matrice */
  const ORD = ['calotta', 'antenna', 'anello', 'pila', 'scheda', 'magnete', 'bobina', 'altoparlante', 'guscio', 'griglia', 'gommino'];
  const DY = { calotta: 2.75, antenna: 2.25, anello: 1.72, pila: 1.3, scheda: 0.72, magnete: 0.3, bobina: -0.06, altoparlante: -0.52, guscio: -1.45, griglia: -1.9, gommino: -2.55 }, yc = { calotta: 0.62, antenna: 0.5, anello: 0.4, pila: 0.24, scheda: 0.05, magnete: -0.08, bobina: -0.2, altoparlante: -0.25, guscio: -0.4, griglia: -1.3, gommino: -1.3 };
  const RG = [1, 1, 1.05, 0.7, 0.82, 0.95, 0.62, 0.78, 1, 0.42, 0.66];
  const li = $$('#nomi li');

  /* pose nel tempo di scorrimento. x,y in frazioni di mezza vista; d = distanza della camera */
  const lato = () => S.W < S.H * 0.8; let K = [];
  const costruisci = () => { const v = lato(); K = [
    [0, { ax: v ? -0.12 : 0.02, ay: v ? 0.1 : -0.03, ad: v ? 14 : 7.7, rx: 0.5, ry: -0.35, rz: -0.85, bx: v ? 0.6 : 1.3, by: v ? 0.74 : 0.3, bz: -3.2, brx: 1.05, bry: 0.45, brz: 0.3, bs: 1 }],
    [0.9, { ax: 0, ay: v ? 0.08 : 0.04, ad: v ? 13.5 : 7.4, rx: 0.12, ry: 0.35, rz: -1.35, bx: 3.4, by: 1.6, bz: -2, brx: 1.4, bry: 0.8, brz: 0.6, bs: 1 }],
    [1.9, { ax: 0, ay: v ? 0.08 : 0.04, ad: v ? 13.5 : 7.4, rx: 0.3, ry: 0.75, rz: -1.45, bx: 3.6, by: 1.8, bz: -2, brx: 1.4, bry: 0.8, brz: 0.6, bs: 1 }],
    [2.35, { ax: v ? 0.04 : -0.02, ay: v ? 0.12 : 0.07, ad: v ? 24 : 13.6, rx: v ? 0.42 : 0.42, ry: 0.5, rz: v ? 0.12 : -1.45, bx: 3.6, by: 1.8, bz: -2, brx: 1.4, bry: 0.8, brz: 0.6, bs: 1 }],
    [2.72, { ax: v ? 0.04 : -0.02, ay: v ? 0.12 : 0.07, ad: v ? 24 : 13.6, rx: v ? 0.62 : 0.6, ry: 1.0, rz: v ? 0.12 : -1.5, bx: 3.6, by: 1.8, bz: -2, brx: 1.4, bry: 0.8, brz: 0.6, bs: 1 }],
    [3.1, { ax: 0, ay: 0, ad: v ? 13 : 8, rx: -1.0, ry: 0, rz: -0.3, bx: 3.6, by: 1.8, bz: -2, brx: 1.4, bry: 0.8, brz: 0.6, bs: 1 }],
    [4, { ax: 0, ay: 0, ad: 8, rx: -1.0, ry: 0, rz: -0.3, bx: 3.6, by: 1.8, bz: -2, brx: 1.4, bry: 0.8, brz: 0.6, bs: 1 }]]; };
  costruisci(); addEventListener('resize', costruisci);

  let tin = 0; const cf = C(TINTE[0][1]), cg = C(TINTE[0][2]), buioC = C('#060809'), tmp = new THREE.Color();
  const passo = orologio($$('.s')), q1 = new THREE.Quaternion(), v1 = new V3(), v2 = new V3(), v3 = new V3(), su = new V3(0, 1, 0), camP = new V3(), camQ = new THREE.Quaternion();
  const testi = $$('.q').map((e) => ({ e, da: +e.dataset.da, a: +e.dataset.a, on: null, r: $$('h1,h2,p.nota,.tinte,form', e) }));

  /* puntatore: mouse o dito; se nessuno tocca, la macchia gira da sola */
  const pt = { x: -999, y: -999, x0: -999, y0: -999, t: -9, vivo: false }; const muovi = (e) => { if (!pt.vivo || performance.now() - pt.t > 600) { pt.x0 = e.clientX; pt.y0 = e.clientY; } pt.x = e.clientX; pt.y = e.clientY; pt.t = performance.now(); pt.vivo = true; };
  addEventListener('pointermove', muovi, { passive: true }); addEventListener('pointerdown', muovi, { passive: true });
  const giro = (t) => [S.W * (0.5 + (lato() ? 0.2 : 0.085) * Math.cos(t * 0.8)), S.H * ((lato() ? 0.42 : 0.5) + (lato() ? 0.09 : 0.15) * Math.sin(t * 1.15))]; let gp = giro(0);

  const larg = (d) => { const h = Math.tan(cam.fov * Math.PI / 360) * d; return [h * cam.aspect, h]; };
  let ys = scrollY, tp = performance.now(), tt = 0; const Y = () => scrollY; S.forza = null;
  function fotogramma() {
    const ora = performance.now(), dt = Math.min(0.05, (ora - tp) / 1000); tp = ora; tt += dt; if (document.hidden) return; S.ritmo?.();
    const t = S.forza ?? passo(Y()), k = pose(K, Math.min(t, 4)), v = lato(), T = fra(t, 3.08, 3.8), caso = t > 3.93;
    const e = fra(t, 2.0, 2.36) * (1 - fra(t, 2.72, 3.02)), bu = fra(t, 0.35, 0.95) * (1 - fra(t, 1.82, 2.1)), scuroT = fra(t, 3.2, 3.5);
    /* lama: sale dal gommino alla calotta, poi il guscio torna mentre si aprono i pezzi */
    U.uL.value = mix(-1.7, 1.1, lim((t - 1.0) / 0.55)) * (t < 1.75 ? 1 : 1) - (t > 1.75 ? fra(t, 1.78, 2.05) * 2.9 : 0); U.uGf.value = Math.min(fra(t, 0.97, 1.04), 1 - fra(t, 2.0, 2.08)); S.spettro.uniforms.k.value = U.uGf.value;
    const m = lim(1 - fra(t, 0.5, 0.95)) + (t > 4.0 ? 0 : fra(t, 2.95, 3) * 0); U.uMs.value = m;
    /* fondo e luce */
    tmp.copy(cf).lerp(buioC, Math.max(bu, scuroT * (t < 3.95 ? 1 : 0))); scene.background.copy(tmp); scene.environmentIntensity = mix(1, 0.42, bu); S.sole.intensity = mix(1.7, 0.5, bu); for (const n of ['acciaio', 'oro', 'rame', 'membrana', 'griglia']) M[n].envMapIntensity = mix(1, 0.6, bu); $('.testa').style.opacity = 1 - fra(t, 3.3, 3.4) * (1 - fra(t, 3.95, 4.05));
    /* auricolari */
    a.q.visible = true; cam.position.set(0, 0, 10); cam.quaternion.identity(); cam.fov = 26; cam.clearViewOffset(); const [w, h] = larg(10);
    cam.near = 0.1;
    if (t < 3.95) {
      const s = 10 / k.ad * 1; a.q.scale.setScalar(s); a.q.position.set(k.ax * w, k.ay * h, 0); const osc = fermo ? 0 : Math.sin(tt * 0.6) * 0.05 * (1 - T); a.q.rotation.set(k.rx + osc, k.ry + osc * 0.8 + (pt.vivo && !fermo ? (pt.x / S.W - 0.5) * 0.16 * (1 - T) * (t < 0.6) : 0), k.rz);
      b.q.visible = t < 1; b.q.scale.setScalar(10 / k.ad); b.q.position.set(k.bx * w * 0.62, k.by * h * 0.8, k.bz); b.q.rotation.set(k.brx - osc, k.bry, k.brz); cu.g.visible = false; for (const o of [a, b]) for (const n of ['griglia', 'gommino', 'guscio']) o.P[n].visible = true;
      for (const n of ORD) { a.P[n].position.y = DY[n] * e; }
      a.g.position.y = 0.3 * (1 - e) - 0.1 * e; b.g.position.y = 0.3; for (const n of ORD) { b.P[n].position.y = 0; }
      /* tuffo: la camera entra dal gommino e si ferma davanti alla membrana */
      if (T > 0) {
        a.q.updateMatrixWorld(true); const asse = v1.set(Math.sin(BECCO.a), -Math.cos(BECCO.a), 0), P0 = v2.copy(BECCO.p).addScaledVector(asse, 1.3), P1 = new V3().copy(BECCO.p).addScaledVector(asse, -0.05), P2 = new V3(0, -0.93, 0);
        const f = T, p = f < 0.5 ? P0.lerp(P1, f / 0.5) : new V3().copy(P1).lerp(P2, (f - 0.5) / 0.5), g = a.g; g.localToWorld(p); const mira = g.localToWorld(v3.set(0, -0.3, 0)); const m4 = new THREE.Matrix4().lookAt(p, mira, su); camQ.setFromRotationMatrix(m4); const z = liscia(T / 0.45);
        cam.position.lerp(p, z); cam.quaternion.slerp(camQ, z); cam.near = 0.01; cam.fov = mix(26, v ? 96 : 78, fra(T, 0.3, 1)); { const f = fra(T, 0.45, 1); cam.setViewOffset(S.W, S.H, v ? 0 : -0.24 * S.W * f, v ? 0.1 * S.H * f : 0, S.W, S.H); } M.griglia.opacity = 1 - fra(T, 0.38, 0.5); a.P.griglia.children[0].visible = M.griglia.opacity > 0.02; a.P.altoparlante.children[1].position.y = fermo ? 0 : Math.sin(tt * 46) * 0.006 * fra(T, 0.6, 1);
      } else { a.P.griglia.children[0].visible = true; M.griglia.opacity = 1; }
    } else {
      const c = t - 4, giu = fra(c, 0.38, 0.66), chi = fra(c, 0.68, 0.9), s = (v ? 0.35 : 0.7) * mix(1, 1.02, chi), gy = fermo ? 0 : tt * 0.0; cu.g.visible = true; a.q.visible = b.q.visible = true; a.P.griglia.children[0].visible = true; M.griglia.opacity = 1;
      cu.g.scale.setScalar(s); const R = [mix(0.62, 0.32, chi), mix(-0.5, -0.32, liscia(c)) + (pt.vivo && !fermo ? (pt.x / S.W - 0.5) * 0.25 : 0), 0], cy = (v ? 0.06 : -0.12) * h; cu.g.rotation.set(...R); cu.g.position.set(0, cy + mix(-0.35, v ? 0.4 : 1.3, chi) * s, 0); cu.cerniera.rotation.x = mix(-1.75, 0, chi); cu.g.updateMatrixWorld(true);
      [[a, -1.2, -1], [b, 1.2, 1]].forEach(([o, x, d]) => { for (const n of ORD) { o.P[n].position.y = 0; } for (const n of ['griglia', 'gommino', 'guscio']) o.P[n].visible = giu < 0.93; o.g.position.y = 0; const alto = 1 - giu, os = fermo ? 0 : Math.sin(tt * 0.9 + d) * 0.06 * alto; v1.set(x + d * alto * 0.35, mix(-0.42, 1.95, alto) + os, alto * 0.35); cu.g.localToWorld(v1); o.q.position.copy(v1); o.q.scale.setScalar(s); o.q.rotation.set(R[0] + alto * 0.55, R[1] + d * alto * 0.5, d * alto * -0.35); });
      M.led.color.set(c > 0.9 ? '#ffffff' : '#ffffff').multiplyScalar(c > 0.88 && !fermo ? 0.6 + 0.4 * Math.sin(tt * 2.4) : 0.9);
    }
    cam.updateProjectionMatrix();
    /* vela: la membrana si apre a cerchio nel colore della custodia */
    const ve = fra(t, 3.84, 3.95) , vf = fra(t, 3.955, 4.12); const V = $('#vela'); V.style.opacity = 1 - vf; V.style.clipPath = `circle(${(t > 3.84 && t < 4.13 ? ve : 0) * 130}% at ${v ? '50% 40%' : '74% 50%'})`; V.style.background = TINTE[tin][1];
    /* macchia */
    if (m > 0.01) { if (!pt.vivo || ora - pt.t > 2600) { const n = giro(fermo ? 1.2 : tt); S.macchia(n[0], n[1], gp[0], gp[1], tel ? 0.075 : 0.115, 1, dt); gp = n; } else { const l = Math.hypot(pt.x - pt.x0, pt.y - pt.y0); S.macchia(pt.x, pt.y, pt.x0, pt.y0, (tel ? 0.075 : 0.12) + Math.min(0.05, l / S.H * 0.2), ora - pt.t < 1200 ? 1 : 0, dt); pt.x0 = pt.x; pt.y0 = pt.y; gp = giro(fermo ? 1.2 : tt); } }
    S.r.render(scene, cam);
    /* nomi dei pezzi */
    const vn = fra(t, 2.3, 2.42) * (1 - fra(t, 2.68, 2.76)); li.forEach((l, i) => { const n = ORD[i]; l.style.opacity = vn; if (vn < 0.01) return; const g = a.P[n]; v1.set(i > 8 ? BECCO.p.x : 0, yc[n], 0); g.localToWorld(v1); v1.project(cam); let x = (v1.x + 1) / 2 * S.W, y = (1 - v1.y) / 2 * S.H; if (v) { l.style.transform = `translate(${S.W * 0.5 + 96}px,${y}px) translateY(-50%)`; } else { const off = RG[i] * S.H / (2 * Math.tan(13 * Math.PI / 180) * k.ad) + 34; l.style.transform = `translate(${x}px,${y + (i % 2 ? -off : off)}px) translate(-50%,-50%)`; } });
    for (const q of testi) { const on = t >= q.da && t <= q.a; if (on === q.on) continue; const primo = q.on === null; q.on = on; if (fermo) { gsap.set(q.e, { autoAlpha: +on }); gsap.set(q.r, { clearProps: 'all' }); continue; } gsap.to(q.e, { autoAlpha: +on, duration: on ? 0.5 : 0.3, overwrite: true }); if (on) gsap.fromTo(q.r, { y: 40 }, { y: 0, duration: 0.9, ease: 'power4.out', stagger: 0.07, overwrite: true, delay: primo ? 0.2 : 0 }); }
  }

  /* colori */
  const applica = (i, sub) => { tin = i; const [n, f, g] = TINTE[i]; $('#nomecolore').textContent = n; $$('#tinte button').forEach((x, j) => { x.setAttribute('aria-checked', j === i); x.tabIndex = j === i ? 0 : -1; }); html.style.setProperty('--fondo', f); $('meta[name=theme-color]').content = f; const A = cf.clone(), B = C(f), G = cg.clone(), H = C(g), o = { k: 0 }, met = () => { cf.lerpColors(A, B, o.k); cg.lerpColors(G, H, o.k); for (const m of ['guscio', 'gomma', 'accento', 'interno']) M[m].color.copy(cg); M.fodera.color.copy(cg).multiplyScalar(0.55); M.pozzo.color.copy(cg).multiplyScalar(0.8); U.uG.value.copy(cg).lerp(C('#ffffff'), 0.35); }; S.studio(f); if (sub || fermo) { o.k = 1; met(); } else gsap.to(o, { k: 1, duration: 0.8, ease: 'power2.inOut', onUpdate: met }); };
  TINTE.forEach(([n, f, g], i) => { const x = document.createElement('button'); x.type = 'button'; x.setAttribute('role', 'radio'); x.setAttribute('aria-label', n); x.style.setProperty('--c', g); x.onclick = () => applica(i); $('#tinte').append(x); });
  $('#tinte').addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); applica((tin + d + TINTE.length) % TINTE.length); $$('#tinte button')[tin].focus(); } });
  applica(0, true); scorri(); S.r.compile(scene, cam); window.__t = S; fotogramma(); avanza(1); html.classList.remove('attesa');
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (s) => $('.nome').setAttribute('data-p', s.progress.toFixed(2)) }); gsap.ticker.add(fotogramma);
}

$('#modulo').addEventListener('submit', (e) => { e.preventDefault(); const m = $('#mail'), ok = m.checkValidity() && m.value; $('#esito').textContent = ok ? 'Ci siamo. Questa è una demo: la tua email non è stata inviata.' : 'Scrivi un indirizzo email completo, per esempio nome@esempio.it.'; m.setAttribute('aria-invalid', !ok); if (!ok) m.focus(); });
const senza = () => { html.classList.add('senza'); html.classList.remove('attesa'); const i = new Image(); i.id = 'fermo'; i.alt = ''; i.src = 'media/fermo.webp'; document.body.prepend(i); };
let gl = null; try { gl = document.createElement('canvas').getContext('webgl2'); } catch {} if (gl) via().catch((e) => { console.error(e); senza(); }); else senza();
