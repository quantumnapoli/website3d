// I cocktail del bar: sei classici, preparati davvero sul bancone.
// Le bottiglie di servizio si alzano dalla parete, volano sopra lo shaker (o il mixing glass, o il bicchiere),
// si inclinano e versano: il getto è un cilindro sottile del colore del liquido. Poi si agita o si mescola,
// si versa nel bicchiere giusto (tumbler, highball, coppa), entra la guarnizione e il bicchiere scivola verso
// il cliente. Le ricette sono quelle classiche: niente dati inventati sullo studio.
import * as THREE from 'three';
import { GLASSES, glassGeo, liquidGeo, innerR, INGREDIENTS } from './models/bar.js';

export const DRINKS = [
  { id: 'negroni', name: 'Negroni', glass: 'rocks', method: 'stir', color: '#b3141d', ice: 1, garnish: 'orange', parts: [['gin', 1], ['vermouth', 1], ['bitter', 1]], recipe: 'Gin, red vermouth, bitter. Stirred, over ice, orange peel.' },
  { id: 'gintonic', name: 'Gin & Tonic', glass: 'highball', method: 'build', color: '#e6f1ee', ice: 3, garnish: 'lime', parts: [['gin', 1], ['tonic', 2.5]], recipe: 'Gin and tonic water, lots of ice, a wheel of lime.' },
  { id: 'daiquiri', name: 'Daiquiri', glass: 'coupe', method: 'shake', color: '#eee6bf', ice: 0, garnish: 'lime', parts: [['rum', 2], ['lime', 1], ['syrup', 0.75]], recipe: 'White rum, lime juice, sugar syrup. Shaken hard, served up.' },
  { id: 'margarita', name: 'Margarita', glass: 'coupe', method: 'shake', color: '#e3e8a8', ice: 0, garnish: 'lime', parts: [['tequila', 2], ['triple', 1], ['lime', 1]], recipe: 'Tequila, triple sec, lime juice. Shaken, served up.' },
  { id: 'oldfashioned', name: 'Old Fashioned', glass: 'rocks', method: 'stir', color: '#a8561a', ice: 1, garnish: 'orange', parts: [['whisky', 2], ['syrup', 0.3], ['bitters', 0.15]], recipe: 'Whisky, a little sugar, bitters. Stirred, one big cube, orange peel.' },
  { id: 'espresso', name: 'Espresso Martini', glass: 'coupe', method: 'shake', color: '#2a140b', foam: '#c79a6e', ice: 0, garnish: 'beans', parts: [['vodka', 2], ['coffee', 1], ['espresso', 1]], recipe: 'Vodka, coffee liqueur, a fresh espresso. Shaken until it foams.' },
];

export function createBar({ gsap, bar, B, M, reducedMotion = false, renderer, onServed }) {
  const ud = bar.userData;
  const counter = ud.counter, tools = ud.tools;
  renderer.localClippingEnabled = true;
  const state = { busy: false, drink: null, glass: null, tl: null };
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

  const drinkGlass = B.glass.clone(); drinkGlass.opacity = 0.22;
  /* ---------- il bicchiere servito ---------- */
  function makeGlass(d) {
    const g = new THREE.Group();
    const kind = d.glass, G = GLASSES[kind];
    // il vetro del drink è più trasparente di quello delle bottiglie: il colore del cocktail deve leggersi pieno
    const shell = new THREE.Mesh(glassGeo(kind), drinkGlass);
    shell.renderOrder = 4; shell.castShadow = false;
    g.add(shell);
    const plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
    const liqMat = new THREE.MeshStandardMaterial({ color: d.color, roughness: 0.12, emissive: d.color, emissiveIntensity: 0.12, side: THREE.DoubleSide, clippingPlanes: [plane], transparent: d.id === 'gintonic', opacity: d.id === 'gintonic' ? 0.55 : 1 });
    const liq = new THREE.Mesh(liquidGeo(kind), liqMat);
    liq.renderOrder = 3;
    g.add(liq);
    const capMat = new THREE.MeshStandardMaterial({ color: d.foam || d.color, roughness: d.foam ? 0.7 : 0.08, emissive: d.foam || d.color, emissiveIntensity: d.foam ? 0.02 : 0.1, transparent: d.id === 'gintonic', opacity: d.id === 'gintonic' ? 0.55 : 1 });
    const cap = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), capMat);
    cap.visible = false;
    g.add(cap);
    // ghiaccio
    const ice = [];
    const iceMat = new THREE.MeshPhysicalMaterial({ color: '#f4fbff', roughness: 0.08, transparent: true, opacity: 0.32, clearcoat: 1, depthWrite: false });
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
    if (d.garnish === 'lime') {
      garnish = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.006, 24), ud.fruitMat.lime);
      garnish.rotation.set(Math.PI / 2, 0, 0.2);
      garnish.position.set(innerR(kind, G.top) + 0.004, G.top + 0.012, 0);
    } else if (d.garnish === 'orange') {
      garnish = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.005, 6, 20, Math.PI * 1.3), ud.fruitMat.orange);
      garnish.position.set(0.01, G.top + 0.002, 0); garnish.rotation.set(Math.PI / 2, 0, 0.4);
    } else {
      garnish = new THREE.Group();
      const bean = new THREE.MeshStandardMaterial({ color: '#2a160b', roughness: 0.35 });
      for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.006, 10, 8), bean); b.scale.set(1, 0.6, 1.4); b.position.set(Math.cos(i * 2.1) * 0.01, 0, Math.sin(i * 2.1) * 0.01); garnish.add(b); }
      garnish.position.set(0, G.top - 0.004, 0);
    }
    garnish.visible = false;
    g.add(garnish);
    g.userData = { kind, plane, liq, cap, ice, garnish, level: 0, d };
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
  function pourFrom(tl, key, amount, into, intoTop, at) {
    const hero = ud.heroes[key];
    const small = ud.small[key];
    const obj = hero || small;
    if (!obj) return at;
    const color = (INGREDIENTS[key] && INGREDIENTS[key].liquid) || { tonic: '#e9f4f2', syrup: '#f3e6c4', lime: '#d8ea8a', espresso: '#2a140b', bitters: '#4a1a10' }[key] || '#ffffff';
    const parent = wallOf(obj);
    const home = obj.userData.home.clone();
    const dur = 0.45 + Math.min(1, amount) * 0.5;
    // destinazione sopra il recipiente, nelle coordinate del genitore della bottiglia
    // la bottiglia inclinata di 2 rad: il collo finisce sopra il recipiente
    const L = obj.userData.neck || 0.12;
    const above = into.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(-Math.sin(2) * L, intoTop + 0.07 - Math.cos(2) * L, 0));
    parent.worldToLocal(above);
    const lift = home.clone(); lift.y += 0.22; lift.z += 0.12;
    const t0 = at;
    tl.to(obj.position, { x: lift.x, y: lift.y, z: lift.z, duration: 0.35, ease: 'power2.out' }, t0)
      .to(obj.position, { x: above.x, y: above.y, z: above.z, duration: 0.55, ease: 'power2.inOut' }, t0 + 0.32)
      .to(obj.rotation, { z: -2.0, duration: 0.3, ease: 'power2.inOut' }, t0 + 0.8)
      .add(() => {
        // il getto parte dal collo inclinato
        const neck = obj.localToWorld(new THREE.Vector3(0, obj.userData.neck || 0.12, 0));
        const top = into.localToWorld(new THREE.Vector3(0, intoTop * 0.6, 0));
        showStream(tools.worldToLocal(neck), tools.worldToLocal(top), color);
      }, t0 + 1.1)
      .add(() => { stream.visible = false; }, t0 + 1.1 + dur)
      .to(obj.rotation, { z: 0, duration: 0.3, ease: 'power2.inOut' }, t0 + 1.05 + dur)
      .to(obj.position, { x: lift.x, y: lift.y, z: lift.z, duration: 0.5, ease: 'power2.inOut' }, t0 + 1.3 + dur)
      .to(obj.position, { x: home.x, y: home.y, z: home.z, duration: 0.4, ease: 'power2.in' }, t0 + 1.75 + dur);
    return t0 + 1.05 + dur * 0.85;
  }

  // dove mettere la base di un recipiente lungo L, inclinato di "ang", perché il beccuccio cada nel bicchiere
  const overFor = (into, top, L, ang) => into.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(-Math.sin(ang) * L, top + 0.07 - Math.cos(ang) * L, 0));
  function make(id) {
    const d = DRINKS.find((x) => x.id === id) || DRINKS[0];
    if (state.tl) state.tl.progress(1).kill();
    state.drink = d;
    // il bicchiere vecchio se ne va
    if (state.glass) { const old = state.glass; gsap.to(old.position, { x: old.position.x + 0.6, duration: 0.5, ease: 'power2.in', onComplete: () => old.removeFromParent() }); gsap.to(old.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.5, ease: 'power2.in' }); }
    const gl = makeGlass(d);
    gl.position.set(0.12, ud.topY, -0.08);
    counter.add(gl);
    state.glass = gl;
    setLevel(gl, 0);
    state.busy = true;
    const done = () => { state.busy = false; state.tl = null; if (onServed) onServed(d); };
    if (reducedMotion) {
      setLevel(gl, 0.82); gl.userData.ice.forEach((c) => { c.visible = true; }); gl.userData.garnish.visible = true;
      gl.position.set(ud.serve.x, ud.topY, ud.serve.z);
      done();
      return d;
    }
    const tl = gsap.timeline({ onComplete: done });
    state.tl = tl;
    tl.fromTo(gl.scale, { x: 0.01, y: 0.01, z: 0.01 }, { x: 1, y: 1, z: 1, duration: 0.45, ease: 'back.out(2)' }, 0);
    gl.userData.ice.forEach((c, i) => tl.add(() => { c.visible = true; }, 0.35 + i * 0.12).from(c.position, { y: c.position.y + 0.18, duration: 0.35, ease: 'bounce.out' }, 0.35 + i * 0.12));
    const vessel = d.method === 'shake' ? ud.shaker : d.method === 'stir' ? ud.mixGlass : gl;
    const vTop = d.method === 'shake' ? 0.17 : d.method === 'stir' ? 0.15 : GLASSES[d.glass].top;
    let t = 0.5;
    const total = d.parts.reduce((s, [, a]) => s + a, 0);
    let poured = 0;
    // il tappo dello shaker si toglie
    if (d.method === 'shake') tl.to(ud.shaker.userData.cap.position, { x: 0.12, y: 0.0, duration: 0.4, ease: 'power2.inOut' }, 0.2);
    for (const [key, amount] of d.parts) {
      const end = pourFrom(tl, key, amount / 2, vessel, vTop, t);
      if (vessel === gl) { poured += amount; const k = (poured / total) * 0.82; tl.to(gl.userData, { level: k, duration: 0.45 + Math.min(1, amount / 2) * 0.5, ease: 'none', onUpdate: () => setLevel(gl, gl.userData.level) }, end - 0.3); }
      t = end + 0.25;
    }
    // agitare o mescolare
    if (d.method === 'shake') {
      const s = ud.shaker, cap = s.userData.cap;
      tl.to(cap.position, { x: 0, y: 0.175, duration: 0.35, ease: 'power2.inOut' }, t)
        .to(s.position, { y: '+=0.28', duration: 0.35, ease: 'power2.out' }, t + 0.3)
        .to(s.rotation, { z: 0.35, duration: 0.09, repeat: 13, yoyo: true, ease: 'sine.inOut' }, t + 0.65)
        .to(s.position, { x: '+=0.05', duration: 0.09, repeat: 13, yoyo: true, ease: 'sine.inOut' }, t + 0.65)
        .to(s.rotation, { z: 0, duration: 0.15 }, t + 1.95);
      t += 2.1;
      // si versa nel bicchiere
      const over = overFor(gl, GLASSES[d.glass].top, 0.27, 2.1);
      s.parent.worldToLocal(over);
      const home = s.userData.home || (s.userData.home = s.position.clone().setY(0));
      tl.to(cap.position, { x: 0.1, duration: 0.25 }, t)
        .to(s.position, { x: over.x, y: over.y, z: over.z, duration: 0.5, ease: 'power2.inOut' }, t)
        .to(s.rotation, { z: -2.1, duration: 0.3, ease: 'power2.inOut' }, t + 0.5)
        .add(() => { const neck = s.localToWorld(new THREE.Vector3(0, 0.27, 0)); const top = gl.localToWorld(new THREE.Vector3(0, GLASSES[d.glass].top * 0.7, 0)); showStream(tools.worldToLocal(neck), tools.worldToLocal(top), d.color); }, t + 0.72)
        .to(gl.userData, { level: 0.86, duration: 0.9, ease: 'power1.out', onUpdate: () => setLevel(gl, gl.userData.level) }, t + 0.75)
        .add(() => { stream.visible = false; }, t + 1.65)
        .to(s.rotation, { z: 0, duration: 0.3 }, t + 1.65)
        .to(s.position, { x: home.x, y: 0, z: home.z, duration: 0.5, ease: 'power2.inOut' }, t + 1.8)
        .to(cap.position, { x: 0, y: 0.175, duration: 0.3 }, t + 2.25);
      t += 2.0;
    } else if (d.method === 'stir') {
      const mg = ud.mixGlass, sp = mg.userData.spoon;
      tl.to(sp.rotation, { y: '+=' + Math.PI * 8, duration: 1.6, ease: 'sine.inOut' }, t)
        .to(sp.position, { x: -0.015, duration: 0.2, repeat: 7, yoyo: true, ease: 'sine.inOut' }, t);
      t += 1.7;
      const over = gl.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(-0.149, GLASSES[d.glass].top + 0.11, 0));
      mg.parent.worldToLocal(over);
      const home = mg.userData.home || (mg.userData.home = mg.position.clone());
      tl.to(mg.position, { x: over.x, y: over.y, z: over.z, duration: 0.5, ease: 'power2.inOut' }, t)
        .to(mg.rotation, { z: -1.6, duration: 0.3, ease: 'power2.inOut' }, t + 0.5)
        .add(() => { const lip = mg.localToWorld(new THREE.Vector3(0.05, 0.15, 0)); const top = gl.localToWorld(new THREE.Vector3(0, GLASSES[d.glass].top * 0.7, 0)); showStream(tools.worldToLocal(lip), tools.worldToLocal(top), d.color); }, t + 0.7)
        .to(gl.userData, { level: 0.8, duration: 0.8, ease: 'power1.out', onUpdate: () => setLevel(gl, gl.userData.level) }, t + 0.72)
        .add(() => { stream.visible = false; }, t + 1.55)
        .to(mg.rotation, { z: 0, duration: 0.3 }, t + 1.55)
        .to(mg.position, { x: home.x, y: home.y, z: home.z, duration: 0.5, ease: 'power2.inOut' }, t + 1.7);
      t += 1.9;
    }
    // guarnizione e servizio
    const gar = gl.userData.garnish;
    tl.add(() => { gar.visible = true; }, t)
      .from(gar.position, { y: gar.position.y + 0.15, duration: 0.45, ease: 'bounce.out' }, t)
      .to(gl.position, { x: ud.serve.x, z: ud.serve.z, duration: 0.8, ease: 'power3.inOut' }, t + 0.4)
      .to(gl.rotation, { y: Math.PI * 0.5, duration: 0.8, ease: 'power3.inOut' }, t + 0.4);
    return d;
  }

  return { make, state, DRINKS };
}
