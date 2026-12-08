// I cocktail del bar: Negroni, Spritz, Gin Tonic, Hugo Spritz, Margarita, Espresso Martini, Boulevardier, Jack e Coca e Mojito, preparati davvero sul bancone dal barman.
// Il barman si gira, prende la bottiglia dalla parete, la porta sopra lo shaker (o il mixing glass, o il bicchiere),
// la inclina e versa: il getto è un cilindro sottile del colore del liquido. Poi si agita o si mescola,
// si versa nel bicchiere giusto (tumbler, highball, coppa), entra la guarnizione e il bicchiere scivola verso
// il cliente. Le ricette sono quelle classiche: niente dati inventati sullo studio.
import * as THREE from 'three';
import { GLASSES, glassGeo, glassTrim, liquidGeo, innerR, INGREDIENTS } from './models/bar.js';
import { t as tx } from './i18n.js';

export const DRINKS = [
  { id: 'negroni', name: 'Negroni', glass: 'rocks', method: 'stir', color: '#b3141d', ice: 1, garnish: 'orange', parts: [['gin', 1], ['vermouth', 1], ['bitter', 1]], recipe: tx('Gin, vermouth rosso, bitter. Mescolato, con ghiaccio e scorza d’arancia.') },
  { id: 'spritz', name: 'Spritz', glass: 'wine', method: 'build', color: '#ff5a0a', ice: 3, garnish: 'slice', parts: [['prosecco', 3], ['aperol', 2], ['soda', 1]], recipe: tx('Prosecco, Aperol, uno spruzzo di soda. Sul ghiaccio, con una fetta d’arancia.') },
  { id: 'gintonic', name: 'Gin Tonic', glass: 'highball', method: 'build', color: '#d9efe2', ice: 3, garnish: 'lime', clear: true, parts: [['gin', 1], ['tonic', 2.5]], recipe: tx('Gin e acqua tonica, tanto ghiaccio, una rondella di lime.') },
  { id: 'hugo', name: 'Hugo Spritz', glass: 'wine', method: 'build', color: '#eee9a6', ice: 3, garnish: 'mint', parts: [['prosecco', 3], ['elder', 1], ['soda', 1]], recipe: tx('Prosecco, liquore ai fiori di sambuco, uno spruzzo di soda. Sul ghiaccio, con menta fresca.') },
  { id: 'margarita', name: 'Margarita', glass: 'coupe', method: 'shake', color: '#d7e69a', ice: 0, garnish: 'lime', parts: [['tequila', 2], ['triple', 1], ['lime', 1]], recipe: tx('Tequila, triple sec, succo di lime. Shakerato, in coppa, con una rondella di lime.') },
  { id: 'espresso', name: 'Espresso Martini', glass: 'coupe', method: 'shake', color: '#1c0d06', foam: '#c8a165', ice: 0, garnish: 'beans', parts: [['vodka', 2], ['coffee', 1]], recipe: tx('Vodka, liquore al caffè e un espresso. Shakerato forte, con la sua schiuma e tre chicchi di caffè.') },
  { id: 'boulevardier', name: 'Boulevardier', glass: 'rocks', method: 'stir', color: '#8c1d1a', ice: 1, garnish: 'orange', parts: [['whisky', 1], ['vermouth', 1], ['bitter', 1]], recipe: tx('Whisky, vermouth rosso, bitter. Mescolato, con ghiaccio e scorza d’arancia.') },
  { id: 'jackcoke', name: 'Jack e Coca', glass: 'highball', method: 'build', color: '#4a2412', ice: 4, garnish: 'lime', parts: [['whisky', 1], ['cola', 3]], recipe: tx('Jack Daniel’s e Coca-Cola, tanto ghiaccio, uno spicchio di lime.') },
  { id: 'mojito', name: 'Mojito', glass: 'highball', method: 'build', color: '#e3f1d2', ice: 4, garnish: 'mint', clear: true, parts: [['rum', 2], ['lime', 1], ['soda', 2]], recipe: tx('Rum bianco, lime, zucchero di canna, soda e tanta menta. Sul ghiaccio, nel bicchiere alto.') },
];

const NOSFX = new Proxy({}, { get: () => () => {} });
export function createBar({ gsap, bar, B, M, reducedMotion = false, renderer, onServed, sfx = NOSFX }) {
  const ud = bar.userData;
  const counter = ud.counter, tools = ud.tools;
  renderer.localClippingEnabled = true;
  // mani del barman: cosa tiene (oggetto e punto di presa nel suo sistema); le legge barman.js a ogni frame
  const hands = { R: null, L: null, look: null };
  const state = { busy: false, drink: null, glass: null, tl: null, hands };
  const grab = (side, o, x = 0, y = 0, z = 0) => { hands[side] = o ? { o, p: new THREE.Vector3(x, y, z) } : null; };
  const drop = (side, o) => { if (hands[side] && (!o || hands[side].o === o)) hands[side] = null; };
  const tmp = new THREE.Vector3();

  // getto: cilindro sottile, dal collo della bottiglia al bicchiere
  const streamMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.1, transparent: true, opacity: 0.85, emissive: '#ffffff', emissiveIntensity: 0.15 });
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0045, 1, 10, 1, true).translate(0, -0.5, 0), streamMat);
  stream.visible = false; stream.castShadow = false;
  stream.userData.noAO = true;
  tools.add(stream);
  const showStream = (from, to, color) => {
    stream.visible = true;
    streamMat.color.set(color); streamMat.emissive.set(color);
    stream.position.copy(from);
    stream.scale.set(1, Math.max(0.01, from.y - to.y), 1);
  };

  const drinkGlass = B.glass.clone(); drinkGlass.opacity = 0.34;
  /* ---------- il bicchiere servito ---------- */
  function makeGlass(d) {
    const g = new THREE.Group();
    const kind = d.glass, G = GLASSES[kind];
    // il vetro del drink è più trasparente di quello delle bottiglie: il colore del cocktail deve leggersi pieno
    const shell = new THREE.Mesh(glassGeo(kind), drinkGlass);
    shell.renderOrder = 4; shell.castShadow = false;
    g.add(shell);
    glassTrim(kind, B, g);
    const plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
    const liqMat = new THREE.MeshStandardMaterial({ color: d.color, roughness: 0.12, emissive: d.color, emissiveIntensity: 0.3, side: THREE.DoubleSide, clippingPlanes: [plane], transparent: !!d.clear, opacity: d.clear ? 0.72 : 1 });
    const liq = new THREE.Mesh(liquidGeo(kind), liqMat);
    liq.renderOrder = 3;
    g.add(liq);
    const capMat = new THREE.MeshStandardMaterial({ color: d.foam || d.color, roughness: d.foam ? 0.7 : 0.08, emissive: d.foam || d.color, emissiveIntensity: d.foam ? 0.02 : 0.1, transparent: !!d.clear, opacity: d.clear ? 0.55 : 1 });
    const cap = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), capMat);
    cap.visible = false;
    g.add(cap);
    // ghiaccio
    const ice = [];
    const iceMat = new THREE.MeshPhysicalMaterial({ color: '#eaf6ff', roughness: 0.1, transparent: true, opacity: 0.6, clearcoat: 1, depthWrite: false });
    const iceSize = d.ice === 1 ? 0.05 : 0.026;
    for (let i = 0; i < d.ice; i++) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(iceSize, iceSize, iceSize), iceMat);
      c.rotation.set(Math.random(), Math.random(), Math.random());
      c.position.set(d.ice === 1 ? 0 : (Math.random() - 0.5) * 0.02, (G.from || 0.012) + iceSize * 0.6 + i * iceSize * 1.05, d.ice === 1 ? 0 : (Math.random() - 0.5) * 0.02);
      c.visible = false; c.renderOrder = 4;
      g.add(c); ice.push(c);
    }
    // guarnizione
    let garnish;
    if (d.garnish === 'lime' || d.garnish === 'slice') {
      const gr = d.garnish === 'lime' ? 0.026 : 0.031;
      garnish = new THREE.Mesh(new THREE.CylinderGeometry(gr, gr, 0.006, 24), d.garnish === 'lime' ? ud.fruitMat.lime : ud.fruitMat.orange);
      garnish.rotation.set(Math.PI / 2, 0, 0.2);
      garnish.position.set(innerR(kind, G.top) + 0.004, G.top + 0.012, 0);
    } else if (d.garnish === 'orange') {
      garnish = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.005, 6, 20, Math.PI * 1.3), ud.fruitMat.orange);
      garnish.position.set(0.01, G.top + 0.002, 0); garnish.rotation.set(Math.PI / 2, 0, 0.4);
    } else if (d.garnish === 'mint') {
      // un ciuffo di menta che esce dal bordo: foglie ovali, di verdi diversi
      garnish = new THREE.Group();
      const leafMat = [new THREE.MeshStandardMaterial({ color: '#3f9a45', roughness: 0.6 }), new THREE.MeshStandardMaterial({ color: '#5cb85a', roughness: 0.6 })];
      [[0, 0.02, 0, 0.0, 0.0], [0.016, 0.014, 0.008, -0.7, 0.5], [-0.014, 0.016, -0.008, 0.7, -0.6], [0.004, 0.032, -0.012, 0.25, 2.2], [-0.006, 0.03, 0.012, -0.3, 3.6]].forEach(([x, y, z, rz, ry], i) => {
        const lf = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 8), leafMat[i % 2]);
        lf.scale.set(0.5, 1.5, 0.12); lf.position.set(x, y, z); lf.rotation.set(0.15, ry, rz); garnish.add(lf);
      });
      garnish.position.set(0.01, G.top - 0.006, 0);
    } else {
      garnish = new THREE.Group();
      const bean = new THREE.MeshStandardMaterial({ color: '#2a160b', roughness: 0.35 });
      for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.006, 10, 8), bean); b.scale.set(1, 0.6, 1.4); b.position.set(Math.cos(i * 2.1) * 0.01, 0, Math.sin(i * 2.1) * 0.01); garnish.add(b); }
      garnish.position.set(0, G.top - 0.004, 0);
    }
    garnish.visible = false;
    g.add(garnish);
    // gripR: raggio del vetro dove lo si tiene (la mano del barman resta fuori)
    g.userData = { kind, plane, liq, cap, ice, garnish, level: 0, d, gripR: G.p[Math.max(1, G.p.length - 3)][0] };
    return g;
  }
  // livello del liquido: piano di taglio e disco della superficie
  function setLevel(gl, k) {
    const { kind, plane, cap } = gl.userData;
    const G = GLASSES[kind];
    const y0 = G.inner[0][1], y = y0 + (G.top - y0) * k;
    gl.userData.level = k;
    gl.updateMatrixWorld(true);
    tmp.set(0, y, 0).applyMatrix4(gl.matrixWorld);
    plane.constant = tmp.y; // normale (0,-1,0): tiene ciò che sta sotto y
    plane.normal.set(0, -1, 0);
    plane.constant = tmp.y;
    cap.visible = k > 0.02;
    const r = innerR(kind, y) * 0.995;
    cap.scale.set(r, 1, r);
    cap.position.y = y;
  }

  /* ---------- la sequenza ---------- */
  const wallOf = (o) => o.parent;
  // posizione nel sistema del gruppo "tools" di un punto dato in un altro gruppo
  const toTools = (obj, v) => tools.worldToLocal(obj.getWorldPosition(v));
  function pourFrom(tl, key, amount, into, intoTop, at, side = 'R') {
    const hero = ud.heroes[key];
    const small = ud.small[key];
    const obj = hero || small;
    if (!obj) return at;
    const color = (INGREDIENTS[key] && INGREDIENTS[key].liquid) || { tonic: '#e9f4f2', cola: '#3a1a0c', soda: '#eef6f8', lime: '#d8ea8a' }[key] || '#ffffff';
    const parent = wallOf(obj);
    const home = obj.userData.home.clone();
    const dur = 0.45 + Math.min(1, amount) * 0.5;
    // destinazione sopra il recipiente, nelle coordinate del genitore della bottiglia
    // la bottiglia inclinata di 2 rad: il collo finisce sopra il recipiente
    const L = obj.userData.neck || 0.12;
    const above = into.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(-Math.sin(2) * L, intoTop + 0.07 - Math.cos(2) * L, 0));
    parent.worldToLocal(above);
    const lift = home.clone(); lift.y += 0.22; lift.z += 0.12;
    // il barman allunga la mano (0,3 s) prima che la bottiglia si muova
    const g = 0.3, t0 = at + g;
    const gripY = hero ? 0.12 : (obj.userData.neck || 0.1) * 0.5;
    tl.add(() => { grab(side, obj, 0, gripY, 0); hands.look = obj; }, at)
      .add(() => sfx.bottleUp(), t0)
      .to(obj.position, { x: lift.x, y: lift.y, z: lift.z, duration: 0.35, ease: 'power2.out' }, t0)
      .to(obj.position, { x: above.x, y: above.y, z: above.z, duration: 0.55, ease: 'power2.inOut' }, t0 + 0.32)
      .add(() => { hands.look = into; }, t0 + 0.5)
      .to(obj.rotation, { z: -2.0, duration: 0.3, ease: 'power2.inOut' }, t0 + 0.8)
      .add(() => {
        // il getto parte dal collo inclinato
        const neck = obj.localToWorld(new THREE.Vector3(0, obj.userData.neck || 0.12, 0));
        const top = into.localToWorld(new THREE.Vector3(0, intoTop * 0.6, 0));
        showStream(tools.worldToLocal(neck), tools.worldToLocal(top), color);
        sfx.pour(dur);
      }, t0 + 1.1)
      .add(() => { stream.visible = false; }, t0 + 1.1 + dur)
      .to(obj.rotation, { z: 0, duration: 0.3, ease: 'power2.inOut' }, t0 + 1.05 + dur)
      .to(obj.position, { x: lift.x, y: lift.y, z: lift.z, duration: 0.5, ease: 'power2.inOut' }, t0 + 1.3 + dur)
      .add(() => drop(side, obj), t0 + 1.55 + dur)
      .to(obj.position, { x: home.x, y: home.y, z: home.z, duration: 0.4, ease: 'power2.in' }, t0 + 1.75 + dur)
      .add(() => sfx.clink((obj.position.x) * 0.3), t0 + 2.12 + dur);
    return t0 + 1.05 + dur * 0.85;
  }

  // dove mettere la base di un recipiente lungo L, inclinato di "ang", perché il beccuccio cada nel bicchiere
  const overFor = (into, top, L, ang) => into.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(-Math.sin(ang) * L, top + 0.07 - Math.cos(ang) * L, 0));
  function make(id) {
    const d = DRINKS.find((x) => x.id === id) || DRINKS[0];
    if (state.tl) state.tl.progress(1).kill();
    state.drink = d;
    // il bicchiere vecchio se ne va (le sue geometrie sono solo sue: senza dispose ne restavano una decina in memoria a ogni drink)
    if (state.glass) { const old = state.glass; gsap.to(old.position, { x: old.position.x + 0.6, duration: 0.5, ease: 'power2.in', onComplete: () => { old.removeFromParent(); old.traverse((o) => o.geometry?.dispose()); } }); gsap.to(old.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.5, ease: 'power2.in' }); }
    const gl = makeGlass(d);
    gl.position.set(0.12, ud.topY, -0.08);
    counter.add(gl);
    state.glass = gl;
    setLevel(gl, 0);
    state.busy = true;
    hands.R = hands.L = null; hands.look = gl;
    const done = () => { state.busy = false; state.tl = null; hands.R = hands.L = null; hands.look = null; if (onServed) onServed(d); };
    if (reducedMotion) {
      setLevel(gl, 0.82); gl.userData.ice.forEach((c) => { c.visible = true; }); gl.userData.garnish.visible = true;
      gl.position.set(ud.serve.x, ud.topY, ud.serve.z);
      done();
      return d;
    }
    const tl = gsap.timeline({ onComplete: done });
    state.tl = tl;
    // il bicchiere: il barman lo posa sul bancone, poi il ghiaccio
    tl.add(() => { grab('L', gl, 0, 0.05, 0); sfx.glassDown(); }, 0)
      .fromTo(gl.scale, { x: 0.01, y: 0.01, z: 0.01 }, { x: 1, y: 1, z: 1, duration: 0.45, ease: 'back.out(2)' }, 0)
      .add(() => drop('L', gl), 0.5);
    gl.userData.ice.forEach((c, i) => tl.add(() => { c.visible = true; sfx.ice(1); }, 0.35 + i * 0.12).from(c.position, { y: c.position.y + 0.18, duration: 0.35, ease: 'bounce.out' }, 0.35 + i * 0.12));
    const vessel = d.method === 'shake' ? ud.shaker : d.method === 'stir' ? ud.mixGlass : gl;
    const vTop = d.method === 'shake' ? 0.17 : d.method === 'stir' ? 0.15 : GLASSES[d.glass].top;
    let t = 0.5;
    const total = d.parts.reduce((s, [, a]) => s + a, 0);
    let poured = 0;
    // il tappo dello shaker si toglie
    if (d.method === 'shake') tl.to(ud.shaker.userData.cap.position, { x: 0.12, y: 0.0, duration: 0.4, ease: 'power2.inOut' }, 0.2);
    // la mano sinistra tiene fermo il recipiente mentre la destra versa
    const vGrip = d.method === 'shake' ? 0.07 : d.method === 'stir' ? 0.07 : 0.05;
    tl.add(() => grab('L', vessel, 0, vGrip, 0), 0.55);
    for (const [key, amount] of d.parts) {
      const end = pourFrom(tl, key, amount / 2, vessel, vTop, t);
      if (vessel === gl) { poured += amount; const k = (poured / total) * 0.82; tl.to(gl.userData, { level: k, duration: 0.45 + Math.min(1, amount / 2) * 0.5, ease: 'none', onUpdate: () => setLevel(gl, gl.userData.level) }, end - 0.3); }
      t = end + 0.25;
    }
    // agitare o mescolare
    if (d.method === 'shake') {
      const s = ud.shaker, cap = s.userData.cap;
      tl.add(() => { grab('R', s, 0, 0.24, 0); grab('L', s, 0, 0.05, 0); hands.look = null; }, t)
        .to(cap.position, { x: 0, y: 0.175, duration: 0.35, ease: 'power2.inOut' }, t)
        .add(() => sfx.ice(3), t + 0.25)
        .add(() => sfx.shake(1.3), t + 0.65)
        .to(s.position, { y: '+=0.28', duration: 0.35, ease: 'power2.out' }, t + 0.3)
        .to(s.rotation, { z: 0.35, duration: 0.09, repeat: 13, yoyo: true, ease: 'sine.inOut' }, t + 0.65)
        .to(s.position, { x: '+=0.05', duration: 0.09, repeat: 13, yoyo: true, ease: 'sine.inOut' }, t + 0.65)
        .to(s.rotation, { z: 0, duration: 0.15 }, t + 1.95);
      t += 2.1;
      // si versa nel bicchiere
      const over = overFor(gl, GLASSES[d.glass].top, 0.27, 2.1);
      s.parent.worldToLocal(over);
      const home = s.userData.home || (s.userData.home = s.position.clone().setY(0));
      tl.add(() => { drop('L', s); grab('R', s, 0, 0.09, 0); hands.look = gl; }, t)
        .to(cap.position, { x: 0.1, duration: 0.25 }, t)
        .to(s.position, { x: over.x, y: over.y, z: over.z, duration: 0.5, ease: 'power2.inOut' }, t)
        .to(s.rotation, { z: -2.1, duration: 0.3, ease: 'power2.inOut' }, t + 0.5)
        .add(() => { const neck = s.localToWorld(new THREE.Vector3(0, 0.27, 0)); const top = gl.localToWorld(new THREE.Vector3(0, GLASSES[d.glass].top * 0.7, 0)); showStream(tools.worldToLocal(neck), tools.worldToLocal(top), d.color); sfx.pour(0.9); }, t + 0.72)
        .to(gl.userData, { level: 0.86, duration: 0.9, ease: 'power1.out', onUpdate: () => setLevel(gl, gl.userData.level) }, t + 0.75)
        .add(() => { stream.visible = false; }, t + 1.65)
        .to(s.rotation, { z: 0, duration: 0.3 }, t + 1.65)
        .to(s.position, { x: home.x, y: 0, z: home.z, duration: 0.5, ease: 'power2.inOut' }, t + 1.8)
        .add(() => drop('R', s), t + 2.1)
        .add(() => sfx.clink(-0.3), t + 2.28)
        .to(cap.position, { x: 0, y: 0.175, duration: 0.3 }, t + 2.25);
      t += 2.0;
    } else if (d.method === 'stir') {
      const mg = ud.mixGlass, sp = mg.userData.spoon;
      tl.add(() => { grab('R', sp, 0, 0.12, 0); grab('L', mg, 0, 0.06, 0); hands.look = mg; sfx.stir(1.6); }, t)
        .to(sp.rotation, { y: '+=' + Math.PI * 8, duration: 1.6, ease: 'sine.inOut' }, t)
        .to(sp.position, { x: -0.015, duration: 0.2, repeat: 7, yoyo: true, ease: 'sine.inOut' }, t);
      t += 1.7;
      const over = gl.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(-0.149, GLASSES[d.glass].top + 0.11, 0));
      mg.parent.worldToLocal(over);
      const home = mg.userData.home || (mg.userData.home = mg.position.clone());
      tl.add(() => { drop('L', mg); grab('R', mg, 0, 0.08, 0); hands.look = gl; }, t)
        .to(mg.position, { x: over.x, y: over.y, z: over.z, duration: 0.5, ease: 'power2.inOut' }, t)
        .to(mg.rotation, { z: -1.6, duration: 0.3, ease: 'power2.inOut' }, t + 0.5)
        .add(() => { const lip = mg.localToWorld(new THREE.Vector3(0.05, 0.15, 0)); const top = gl.localToWorld(new THREE.Vector3(0, GLASSES[d.glass].top * 0.7, 0)); showStream(tools.worldToLocal(lip), tools.worldToLocal(top), d.color); sfx.pour(0.8); }, t + 0.7)
        .to(gl.userData, { level: 0.8, duration: 0.8, ease: 'power1.out', onUpdate: () => setLevel(gl, gl.userData.level) }, t + 0.72)
        .add(() => { stream.visible = false; }, t + 1.55)
        .to(mg.rotation, { z: 0, duration: 0.3 }, t + 1.55)
        .to(mg.position, { x: home.x, y: home.y, z: home.z, duration: 0.5, ease: 'power2.inOut' }, t + 1.7)
        .add(() => drop('R', mg), t + 2.1);
      t += 1.9;
    }
    if (d.method === 'build') {
      const mg = ud.mixGlass, sp = mg.userData.spoon;
      const sHome = sp.userData.home || (sp.userData.home = sp.position.clone());
      const G = GLASSES[d.glass];
      // il bicchiere nel sistema del mixing glass (dove vive il cucchiaio)
      const at = mg.worldToLocal(gl.getWorldPosition(new THREE.Vector3()));
      const yIn = at.y + (G.from || 0.012) + 0.165, spin = { a: 0 };
      tl.add(() => { grab('R', sp, 0, 0.12, 0); grab('L', gl, 0, (G.from || 0) + 0.05, 0); hands.look = gl; }, t)
        .to(sp.position, { y: sHome.y + 0.26, duration: 0.3, ease: 'power2.out' }, t + 0.25)
        .to(sp.position, { x: at.x, z: at.z, duration: 0.4, ease: 'power2.inOut' }, t + 0.5)
        .to(sp.position, { y: yIn, duration: 0.25, ease: 'power2.in' }, t + 0.9)
        .add(() => { sfx.stir(1.3); sfx.ice(2); }, t + 1.15)
        .to(spin, { a: Math.PI * 5, duration: 1.3, ease: 'sine.inOut', onUpdate: () => { sp.position.x = at.x + Math.cos(spin.a) * 0.012; sp.position.z = at.z + Math.sin(spin.a) * 0.012; sp.rotation.y = spin.a; } }, t + 1.15)
        .to(sp.position, { y: sHome.y + 0.26, duration: 0.25, ease: 'power2.out' }, t + 2.5)
        .to(sp.position, { x: sHome.x, z: sHome.z, duration: 0.4, ease: 'power2.inOut' }, t + 2.75)
        .to(sp.position, { y: sHome.y, duration: 0.25, ease: 'power2.in' }, t + 3.15)
        .add(() => { drop('R', sp); sfx.clink(-0.2); }, t + 3.4);
      t += 3.5;
    }
    // guarnizione e servizio
    const gar = gl.userData.garnish;
    tl.add(() => { drop('L'); grab('R', gl, 0, GLASSES[d.glass].top + 0.03, 0); hands.look = gl; }, t - 0.3)
      .add(() => { gar.visible = true; sfx.garnish(); }, t)
      .from(gar.position, { y: gar.position.y + 0.15, duration: 0.45, ease: 'bounce.out' }, t)
      .to(gl.position, { x: ud.serve.x, z: ud.serve.z, duration: 0.8, ease: 'power3.inOut' }, t + 0.4)
      .add(() => { grab('R', gl, 0, 0.05, -0.04); sfx.slide(0.8); hands.look = 'guest'; }, t + 0.4)
      .to(gl.rotation, { y: Math.PI * 0.5, duration: 0.8, ease: 'power3.inOut' }, t + 0.4)
      .add(() => { drop('R'); sfx.glassDown(); }, t + 1.2);
    return d;
  }

  return { make, state, DRINKS };
}
