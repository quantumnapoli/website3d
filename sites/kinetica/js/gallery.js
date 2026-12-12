// KINETICA — la galleria: sale, passaggi, visibilità, moduli delle installazioni e passate di render-to-texture
// comuni a tutte le sale (ombra di contatto e riflesso planare del pavimento).
// Ogni sala è un gruppo con la propria matrice; l'installazione è un modulo creato quando la sala si avvicina
// e liberato quando è lontana. Si disegnano solo la sala corrente e le due adiacenti.
import * as THREE from 'three';
import { passMaterial, renderPass, scaledTarget, disposeTree, quality } from '../_shared/engine/vol3/index.js';
import { roomGeometry, corridorGeometry, roomEdges, plasterMaterial, floorMaterial } from './arch.js';
import { reflectCamera } from './rig.js';
import { C } from './config.js';

const BLUR = /* glsl */ `
uniform sampler2D tMap; uniform vec2 uDir; varying vec2 vUv;
void main(){
  // gaussiana a 9 campioni letta con 5 letture bilineari
  float s = texture2D(tMap, vUv).a * .227;
  s += (texture2D(tMap, vUv + uDir * 1.3846).a + texture2D(tMap, vUv - uDir * 1.3846).a) * .3162;
  s += (texture2D(tMap, vUv + uDir * 3.2308).a + texture2D(tMap, vUv - uDir * 3.2308).a) * .0703;
  gl_FragColor = vec4(s);
}`;

export function createGallery(ctx, layout, factories) {
  const { stage } = ctx;
  const { renderer, scene, camera } = stage;
  const { rooms, links } = layout;

  // ——— target condivisi ———
  const SH = quality.pick(256, 256, 192);
  const mkRT = () => new THREE.WebGLRenderTarget(SH, SH, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const shadowRaw = new THREE.WebGLRenderTarget(SH, SH, { depthBuffer: true, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const shadowA = mkRT(), shadowB = mkRT();
  const blur = passMaterial(BLUR, { tMap: { value: null }, uDir: { value: new THREE.Vector2() } });
  const shadowCam = new THREE.OrthographicCamera(-6, 6, 6, -6, 0.1, 30);
  shadowCam.layers.set(1);
  shadowCam.rotation.x = -Math.PI / 2;

  const refl = scaledTarget(stage, quality.pick(0.5, 0.4, 0.34), { depth: true });
  refl.target.texture.generateMipmaps = true;
  refl.target.texture.minFilter = THREE.LinearMipmapLinearFilter;
  const mirrorCam = new THREE.PerspectiveCamera();
  mirrorCam.matrixAutoUpdate = true;
  const floorPlane = new THREE.Plane();

  const shared = { tRefl: { value: refl.target.texture }, tShadow: { value: shadowA.texture }, uShadowMatrix: { value: new THREE.Matrix4() } };

  // ——— sale e passaggi ———
  const root = new THREE.Group();
  scene.add(root);
  const edgeMat = new THREE.LineBasicMaterial({ color: C.graphite, transparent: true, opacity: 0, depthWrite: false });
  rooms.forEach((room) => {
    const g = new THREE.Group();
    g.matrixAutoUpdate = false; g.matrix.copy(room.matrix);
    const geo = roomGeometry(room, room.openings || []);
    room.shellMat = plasterMaterial(room.size, { sky: room.sky || 5 });
    room.floorMat = floorMaterial(room.size, shared);
    room.shell = new THREE.Mesh(geo.shell, room.shellMat);
    room.floor = new THREE.Mesh(geo.floor, room.floorMat);
    room.edges = new THREE.LineSegments(roomEdges(room), edgeMat);
    room.edges.visible = false;
    g.add(room.shell, room.floor, room.edges);
    g.visible = false;
    room.group = g; room.module = null; room.state = 'idle';
    root.add(g);
  });
  links.forEach((l) => {
    const m = new THREE.Mesh(corridorGeometry(l.door, l.gap, l.twist), plasterMaterial([l.door, l.door, l.gap], { mode: 1, side: THREE.DoubleSide }));
    m.matrixAutoUpdate = false; m.matrix.copy(l.frame);
    m.visible = false;
    l.mesh = m;
    root.add(m);
  });
  root.updateMatrixWorld(true);

  let current = 0, reveal = 0;

  function ensure(i) {
    const room = rooms[i];
    if (!room || room.state !== 'idle' || !factories[room.id]) return;
    room.state = 'loading';
    Promise.resolve(factories[room.id](ctx, room, api)).then(async (mod) => {
      if (mod.group) {
        room.group.add(mod.group);
        room.group.updateMatrixWorld(true);
        // i programmi dell'installazione si compilano prima che la sala venga disegnata: dove il browser lo
        // consente (KHR_parallel_shader_compile) la compilazione non blocca il fotogramma
        // (la variante giusta del programma è quella per i target lineari, dove la scena viene disegnata davvero)
        const post = ctx.kin && ctx.kin.post;
        if (post && !renderer.getContext().isContextLost()) {
          mod.group.visible = false;
          try {
            const prev = renderer.getRenderTarget();
            renderer.setRenderTarget(post.target);
            // senza l'estensione compileAsync la chiederebbe comunque (three avvisa in console): si compila in modo
            // sincrono a sala ancora nascosta e si lascia passare un fotogramma
            const parallel = renderer.extensions.has('KHR_parallel_shader_compile');
            const pending = parallel
              ? renderer.compileAsync(mod.group, camera, scene)
              : (renderer.compile(mod.group, camera, scene), new Promise((r) => setTimeout(r, 0)));
            renderer.setRenderTarget(prev);
            await pending;
          } catch (e) { /* si compilerà al primo disegno */ }
          mod.group.visible = true;
        }
      }
      room.module = mod; room.state = 'ready';
    });
  }
  function release(i) {
    const room = rooms[i];
    if (!room || room.state !== 'ready' || room.keep) return;
    if (room.module.dispose) room.module.dispose();
    if (room.module.group) disposeTree(room.module.group);
    room.module = null; room.state = 'idle';
  }

  const api = {
    root, rooms, links, shared, refl, shadowTarget: shadowA,
    get current() { return current; },
    room: (id) => layout.byId[id],
    ensure,

    /** Sala corrente: visibilità di sale e passaggi, creazione e rilascio dei moduli. all = spaccato finale. */
    setCurrent(i, all = false) {
      current = i;
      for (let k = 0; k < rooms.length; k++) {
        const near = Math.abs(k - i) <= 1;
        rooms[k].group.visible = all || near;
        if (near) ensure(k); else if (Math.abs(k - i) > 2) release(k);
      }
      for (let k = 0; k < links.length; k++) links[k].mesh.visible = all || k === i || k === i - 1;
    },

    /** Spaccato finale: gli spigoli delle sale compaiono come un disegno tecnico. */
    setReveal(v) {
      if (Math.abs(v - reveal) < 0.002) return;
      reveal = v;
      edgeMat.opacity = v * 0.75;
      for (const r of rooms) r.edges.visible = v > 0.01;
    },

    update(p, t, dt, pointer, locals) {
      for (let k = 0; k < rooms.length; k++) {
        const room = rooms[k];
        if (room.state === 'ready' && room.group.visible) room.module.update(locals[k], t, dt, pointer, k === current);
      }
    },

    /** Passate di render-to-texture prima della scena: ombra di contatto, specchi della sala, riflesso del pavimento. */
    prepass(reflAmt) {
      const room = rooms[current];
      const mod = room.module;
      for (const r of rooms) { r.floorMat.uniforms.uRefl.value = 0; r.floorMat.uniforms.uShadow.value = 0; }
      const vis = rooms.map((r) => r.group.visible);
      const only = () => rooms.forEach((r, k) => { r.group.visible = k === current; });
      const back = () => rooms.forEach((r, k) => { r.group.visible = vis[k]; });

      const sh = mod && mod.shadow;
      if (sh && reflAmt > 0.01) {
        // ombra di contatto: la scultura vista dall'alto (solo il livello 1), poi due giri di sfocatura separabile
        if (shadowCam.parent !== room.group) room.group.add(shadowCam);
        const s = sh.size / 2;
        shadowCam.left = -s; shadowCam.right = s; shadowCam.top = s; shadowCam.bottom = -s;
        shadowCam.far = room.size[1] + 1;
        shadowCam.position.set(sh.center[0], room.size[1] - 0.05, sh.center[1]);
        shadowCam.updateProjectionMatrix();
        shadowCam.updateMatrix();
        shadowCam.updateWorldMatrix(true, false);
        shadowCam.matrixWorldInverse.copy(shadowCam.matrixWorld).invert();
        // matrice d'ombra nelle coordinate della sala (la camera d'ombra è figlia del gruppo della sala)
        shared.uShadowMatrix.value.multiplyMatrices(shadowCam.projectionMatrix, _mi.copy(shadowCam.matrix).invert());
        only();
        const col = renderer.getClearColor(new THREE.Color()), al = renderer.getClearAlpha();
        renderer.setClearColor(0x000000, 0);
        renderer.setRenderTarget(shadowRaw);
        renderer.clear();
        renderer.render(scene, shadowCam);
        renderer.setClearColor(col, al);
        back();
        const tx = 1 / SH;
        const pass = (src, dst, dx, dy) => { blur.uniforms.tMap.value = src.texture; blur.uniforms.uDir.value.set(dx, dy); renderPass(renderer, blur, dst); };
        pass(shadowRaw, shadowB, tx * 1.2, 0); pass(shadowB, shadowA, 0, tx * 1.2);
        pass(shadowA, shadowB, tx * 2.6, 0); pass(shadowB, shadowA, 0, tx * 2.6);
        // l'ombra di contatto deve leggersi anche sotto una scultura che riflette il pavimento
        room.floorMat.uniforms.uShadow.value = Math.min(0.72, (sh.strength ?? 0.3) * 1.45) * reflAmt;
      }

      if (mod && mod.prepass) mod.prepass(renderer, camera, { only, back });

      const amt = reflAmt * (mod && mod.reflect !== undefined ? mod.reflect : 1);
      floorPlane.normal.copy(room.up);
      floorPlane.constant = -room.up.dot(_o.setFromMatrixPosition(room.matrix));
      if (amt > 0.01 && floorPlane.distanceToPoint(camera.position) > 0.05) {
        // riflesso planare: la sala vista dalla camera specchiata rispetto al pavimento
        reflectCamera(camera, floorPlane, mirrorCam);
        only();
        room.floor.visible = false;
        const hidden = links.filter((l) => (l.A === room && l.aw === 'floor') && l.mesh.visible);
        hidden.forEach((l) => { l.mesh.visible = false; });
        if (mod && mod.onReflect) mod.onReflect(true);
        renderer.setRenderTarget(refl.target);
        renderer.clear();
        renderer.render(scene, mirrorCam);
        if (mod && mod.onReflect) mod.onReflect(false);
        hidden.forEach((l) => { l.mesh.visible = true; });
        room.floor.visible = true;
        back();
        room.floorMat.uniforms.uRefl.value = amt;
      }
      renderer.setRenderTarget(null);
    },

    restore() {
      for (const r of rooms) if (r.state === 'ready' && r.module.restore) r.module.restore();
    },
  };
  return api;
}

const _o = new THREE.Vector3(), _mi = new THREE.Matrix4();
