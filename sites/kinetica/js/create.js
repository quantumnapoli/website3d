// Sala 06 — Atelier. CREATE YOUR OWN SCULPTURE.
// La scultura è la stessa classe usata nella sala d'ingresso: qui i suoi parametri sono nelle mani del
// visitatore. Il pannello è HTML vero (range, radio, pulsanti con etichetta), quindi funziona da tastiera e con
// gli screen reader. L'esportazione ridisegna la sala senza interfaccia a 1600 × 1740 px, la compone su un
// canvas 2D con la didascalia da catalogo e scarica un PNG di 1600 × 2000 px.
// Il modulo arriva con import() quando ci si avvicina alla sala.
import * as THREE from 'three';
import { Sculpture, FORM, FINISH, TINT } from './sculpture.js';
import { HEX } from './config.js';

const DIST = { sphere: 'Sfera', ring: 'Anello', helix: 'Elica', phyllotaxis: 'Fillotassi', ribbon: 'Nastro', noise: 'Rumore' };
const BEH = { respiro: [1, 0, 0, 0], onda: [0.25, 1, 0, 0], orbita: [0.2, 0, 1, 0], sciame: [0.15, 0, 0, 1] };
const BEH_LABEL = { respiro: 'Respiro', onda: 'Onda', orbita: 'Orbita', sciame: 'Sciame' };
const EXPORT_W = 1600, EXPORT_H = 2000, STRIP = 260;

let stored = null;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/** Numero dell'opera: sei cifre esadecimali ricavate da tutti i parametri (FNV-1a). Stessi parametri, stesso numero. */
function workNumber(p) {
  const str = [p.count, p.sym, p.twist, p.dist, p.finish, p.tint, p.speed.toFixed(2), p.beh, p.salt].join('|');
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return ((h >>> 0) & 0xffffff).toString(16).toUpperCase().padStart(6, '0');
}

export function createAtelier(ctx, room, gallery) {
  const { stage, gsap, kin } = ctx;
  const { renderer, scene, camera } = stage;
  const MAX = kin.CREATE_MAX;
  const group = new THREE.Group();
  const panel = $('[data-panel]');

  // i parametri sopravvivono al rilascio del modulo: tornando nella sala si ritrova la propria scultura
  const params = stored || { count: Math.min(480, MAX), sym: 6, twist: 40, dist: 'sphere', finish: 'lucido', tint: 'acciaio', speed: 1, beh: 'respiro', salt: 1 };
  stored = params;
  const sc = new Sculpture({ max: MAX, count: params.count, scale: 3, elem: [0.54, 0.125, 0.035], form: FORM[params.dist] });
  sc.mesh.position.set(0, 5.6, 0);
  group.add(sc.mesh);

  const mix = { v: 1 };
  const beh = new THREE.Vector4(...BEH[params.beh]);
  const tintTo = new THREE.Color();
  const debug = { ...params, number: '', formA: FORM[params.dist], formB: FORM[params.dist], mix: 1, uCount: params.count, exports: 0, last: null, max: MAX };

  // ——— dai parametri alla scultura ———
  function apply(changed) {
    sc.setCount(params.count);
    sc.uniforms.uSym.value = params.sym;
    sc.uniforms.uTwist.value = THREE.MathUtils.degToRad(params.twist);
    sc.uniforms.uSeed.value = 1 + (params.salt % 97) * 0.37;
    sc.setFinish(params.finish);
    tintTo.copy(TINT[params.tint].color);
    if (changed === 'tint') gsap.to(sc.material.color, { r: tintTo.r, g: tintTo.g, b: tintTo.b, duration: 0.45, overwrite: true });
    else sc.material.color.copy(tintTo);
    if (changed === 'dist') {
      // la distribuzione non scatta: le barre migrano dalla forma che avevano a quella nuova
      const from = mix.v > 0.5 ? sc.uniforms.uFormB.value : sc.uniforms.uFormA.value;
      sc.setForms(from, FORM[params.dist], 0);
      mix.v = 0;
      gsap.to(mix, { v: 1, duration: stage.motion < 1 ? 0.01 : 1.5, ease: 'power2.inOut', overwrite: true });
    }
    const number = workNumber(params);
    Object.assign(debug, params, { number, formA: sc.uniforms.uFormA.value, formB: sc.uniforms.uFormB.value, uCount: sc.uniforms.uCount.value });
    const seedEl = $('[data-seed]', panel);
    if (seedEl) seedEl.textContent = number;
    return number;
  }

  // ——— dal pannello ai parametri ———
  const fmt = {
    count: (v) => String(v),
    sym: (v) => String(v),
    twist: (v) => `${v}°`,
    speed: (v) => `${v.toFixed(1).replace('.', ',')}×`,
  };
  const outs = Object.fromEntries($$('[data-out]', panel).map((el) => [el.dataset.out, el]));
  const input = (name) => panel.elements[name];
  const setOut = (k) => { if (outs[k]) outs[k].textContent = fmt[k](params[k]); };
  const countEl = input('count');
  countEl.max = String(MAX);

  /** Scrive i parametri nei controlli (dopo "Casuale" o al primo avvio). */
  function syncInputs() {
    for (const k of ['count', 'sym', 'twist', 'speed']) { input(k).value = String(params[k]); setOut(k); }
    for (const k of ['dist', 'finish', 'tint', 'beh']) for (const r of $$(`input[name="${k}"]`, panel)) r.checked = r.value === params[k];
  }

  function onInput(e) {
    const t = e.target;
    if (!t || !t.name) return;
    const k = t.name;
    if (k === 'count' || k === 'sym' || k === 'twist') params[k] = Math.round(Number(t.value));
    else if (k === 'speed') params[k] = Number(t.value);
    else if (t.type === 'radio') { if (!t.checked) return; params[k] = t.value; }
    else return;
    if (outs[k]) setOut(k);
    apply(k);
    status('');
  }
  panel.addEventListener('input', onInput);

  const statusEl = $('[data-status]', panel);
  function status(text) { if (statusEl) statusEl.textContent = text; }

  // "Casuale": tutti i parametri, con un nuovo seme per le distribuzioni pseudo-casuali
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  function randomize() {
    params.count = Math.round(60 + Math.random() * (MAX - 60));
    params.sym = 1 + Math.floor(Math.random() * 12);
    params.twist = Math.round(-180 + Math.random() * 360);
    let d = pick(Object.keys(DIST));
    if (d === params.dist) d = pick(Object.keys(DIST).filter((x) => x !== params.dist));
    params.dist = d;
    params.finish = pick(Object.keys(FINISH));
    params.tint = pick(Object.keys(TINT));
    params.speed = Math.round((0.3 + Math.random() * 1.5) * 20) / 20;
    params.beh = pick(Object.keys(BEH));
    params.salt = 1 + Math.floor(Math.random() * 9973);
    syncInputs();
    apply('dist');
    apply('tint');
    status('');
  }
  const randomBtn = $('[data-random]', panel);
  randomBtn.addEventListener('click', randomize);

  // sopra il pannello il puntatore regola i controlli, non sposta le barre
  let overPanel = false;
  const onEnter = () => { overPanel = true; }, onLeave = () => { overPanel = false; };
  panel.addEventListener('pointerenter', onEnter);
  panel.addEventListener('pointerleave', onLeave);

  // schede (telefoni): un parametro alla volta
  const tabs = $$('[data-tab]', panel), fields = $$('[data-field]', panel);
  function showTab(name) {
    tabs.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tab === name)));
    fields.forEach((f) => f.classList.toggle('is-active', f.dataset.field === name));
  }
  const onTab = (e) => { const b = e.target.closest('[data-tab]'); if (b) showTab(b.dataset.tab); };
  $('[data-tabs]', panel).addEventListener('click', onTab);

  // ——— esportazione PNG ———
  const exportBtn = $('[data-export]', panel);
  let exporting = false;

  function drawCaption(c2, number, y0) {
    const ink = HEX.graphite, m = 72;
    c2.fillStyle = HEX.ivory;
    c2.fillRect(0, y0, EXPORT_W, STRIP);
    c2.fillStyle = ink;
    c2.fillRect(m, y0 + 44, EXPORT_W - m * 2, 2);
    // marchio: un quadrato in tre rotazioni
    c2.strokeStyle = ink; c2.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      c2.save(); c2.translate(m + 34, y0 + 122); c2.rotate(i * Math.PI / 6); c2.strokeRect(-24, -24, 48, 48); c2.restore();
    }
    c2.textBaseline = 'alphabetic';
    c2.font = '800 58px Geist, Helvetica, Arial, sans-serif';
    if ('letterSpacing' in c2) c2.letterSpacing = '-2px';
    c2.fillText('KINETICA', m + 88, y0 + 142);
    if ('letterSpacing' in c2) c2.letterSpacing = '0px';
    c2.font = '500 22px "Geist Mono", ui-monospace, monospace';
    c2.fillText(`SCULTURA N. ${number}`, m, y0 + 206);
    // parametri, in due righe allineate a destra
    c2.textAlign = 'right';
    const l1 = `${params.count} ELEMENTI  /  SIMMETRIA ${params.sym}  /  ROTAZIONE ${params.twist}°  /  ${DIST[params.dist].toUpperCase()}`;
    const l2 = `${FINISH[params.finish].label.toUpperCase()}  /  ${TINT[params.tint].label.toUpperCase()}  /  ${BEH_LABEL[params.beh].toUpperCase()}  /  ${fmt.speed(params.speed)}`;
    c2.fillText(l1, EXPORT_W - m, y0 + 112);
    c2.fillText(l2, EXPORT_W - m, y0 + 146);
    c2.fillStyle = '#5c5e62';
    c2.fillText('GENERATA DAL VISITATORE NELLA SALA 06', EXPORT_W - m, y0 + 206);
    c2.textAlign = 'left';
  }

  async function exportPNG() {
    if (exporting) return null;
    exporting = true;
    exportBtn.disabled = true;
    status('Sto preparando il PNG…');
    await ctx.nextFrame();
    const number = apply();
    const W = EXPORT_W, RH = EXPORT_H - STRIP;
    const post = kin.post;
    const target = new THREE.WebGLRenderTarget(W, RH, { depthBuffer: false });
    const pixels = new Uint8Array(W * RH * 4);
    // camera da catalogo: frontale, fuori dalla parete d'ingresso (che è a una sola faccia, quindi non si vede)
    const saved = { pos: camera.position.clone(), quat: camera.quaternion.clone(), up: camera.up.clone(), fov: camera.fov, aspect: camera.aspect, near: camera.near };
    let name = null;
    try {
      camera.clearViewOffset();
      camera.position.set(0, 5.5, 16.4).applyMatrix4(room.matrix);
      camera.up.copy(room.up);
      camera.lookAt(new THREE.Vector3(0, 5.6, 0).applyMatrix4(room.matrix));
      camera.fov = 37; camera.aspect = W / RH; camera.near = 0.1;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld(true);
      post.setSize(W, RH);
      gallery.prepass(1);
      renderer.setRenderTarget(post.target);
      renderer.render(scene, camera);
      post.finish(target);
      // lettura asincrona (PBO): non blocca la GPU in attesa dei pixel
      const read = renderer.readRenderTargetPixelsAsync(target, 0, 0, W, RH, pixels);
      // la scena torna subito com'era: i fotogrammi che passano durante la lettura sono quelli normali
      post.setSize(stage.size.pw, stage.size.ph);
      camera.position.copy(saved.pos); camera.quaternion.copy(saved.quat); camera.up.copy(saved.up);
      camera.fov = saved.fov; camera.aspect = saved.aspect; camera.near = saved.near;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld(true);
      kin.rig.lastShift = '';
      await read;

      const canvas = document.createElement('canvas');
      canvas.width = W; canvas.height = EXPORT_H;
      const c2 = canvas.getContext('2d');
      const img = c2.createImageData(W, RH);
      // il target ha l'origine in basso: le righe si copiano capovolte
      for (let y = 0; y < RH; y++) img.data.set(pixels.subarray((RH - 1 - y) * W * 4, (RH - y) * W * 4), y * W * 4);
      c2.putImageData(img, 0, 0);
      drawCaption(c2, number, RH);
      const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
      name = `kinetica-${number.toLowerCase()}.png`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 8000);
      debug.exports++;
      debug.last = { name, width: W, height: EXPORT_H, bytes: blob.size };
      status(`PNG scaricato: ${name}, ${W} × ${EXPORT_H} px.`);
    } catch (err) {
      post.setSize(stage.size.pw, stage.size.ph);
      status('Esportazione non riuscita su questo dispositivo.');
      debug.last = { error: String(err && err.message || err) };
    } finally {
      target.dispose();
      exporting = false;
      exportBtn.disabled = false;
    }
    return name;
  }
  const onExport = () => { exportPNG(); };
  exportBtn.addEventListener('click', onExport);

  syncInputs();
  showTab('count');
  apply();

  return {
    group, debug,
    shadow: { center: [0, 0], size: 15, strength: 0.42 },
    exportPNG, randomize,
    update(local, t, dt, pointer, isCurrent) {
      sc.uniforms.uMix.value = mix.v;
      debug.mix = mix.v;
      // il comportamento cambia in dissolvenza tra i quattro pesi
      const b = BEH[params.beh], k = Math.min(1, dt * 3.5);
      beh.x += (b[0] - beh.x) * k; beh.y += (b[1] - beh.y) * k; beh.z += (b[2] - beh.z) * k; beh.w += (b[3] - beh.w) * k;
      sc.uniforms.uBehave.value.copy(beh);
      sc.tick(dt * params.speed * stage.motion);
      sc.mesh.rotation.y = sc.time * 0.09;
      sc.pointerPush(camera, pointer, isCurrent && pointer.inside && !overPanel, dt);
    },
    dispose() {
      panel.removeEventListener('input', onInput);
      panel.removeEventListener('pointerenter', onEnter);
      panel.removeEventListener('pointerleave', onLeave);
      randomBtn.removeEventListener('click', randomize);
      exportBtn.removeEventListener('click', onExport);
      $('[data-tabs]', panel).removeEventListener('click', onTab);
      gsap.killTweensOf(mix); gsap.killTweensOf(sc.material.color);
      sc.dispose();
    },
  };
}
