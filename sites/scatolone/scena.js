// SCATOLONE: la scatola in WebGL. Cartone vero (foto) verniciato, mobili fotografati, ombre vere.
// Tutto è una funzione di due numeri: ap (apertura iniziale) e p (avanzamento dello scroll).
import * as T from 'three';
import { clamp, lerp, span, ease } from './_shared/engine/flat/index.js';

export const C = { blu: '#2b3ae8', rosa: '#ff9dc6', giallo: '#ffcf1a', inchiostro: '#14164f' };
const S = 0.06, WIN = '#8fd8ff';

const immagine = (u) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = (src, rip) => { const t = new T.Texture(src); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (rip) t.wrapS = t.wrapT = T.RepeatWrapping; t.needsUpdate = true; return t; };

// foto, stanza (indice), x 0..1 nella stanza, z, altezza, ordine di partenza
const ARREDO = {
  largo: { W: 6.5, H: 3.86, D: 2.4, stanze: [
    { x0: -3.25, x1: 0.62, y0: -1.93, y1: -0.03, c: '#ffd22e', cose: [['pianta', 0.14, -2.05, 1.72], ['bianco', 0.37, -1.4, 1.22], ['tavolino', 0.45, -0.55, 0.52], ['uovo', 0.84, -1.35, 1.6]], fin: [0.68, 0.95, 0.62, 0.5] },
    { x0: 0.68, x1: 3.25, y0: -1.93, y1: -0.03, c: '#ff7d5c', cose: [['verde', 0.8, -1.7, 1.28], ['agave', 0.8, -1.69, 0.36, 1.27], ['azzurra', 0.37, -1.15, 0.86], ['pouf', 0.7, -0.5, 0.42]], fin: [0.2, 1.05, 0.62, 0.45] },
    { x0: -3.25, x1: -0.98, y0: 0.03, y1: 1.93, c: '#b7a4ff', cose: [['paravento', 0.13, -1.8, 1.6], ['toletta', 0.48, -1.75, 1.42], ['sgabello', 0.52, -0.95, 0.5], ['specchio', 0.79, -2.1, 1.3]], fin: [] },
    { x0: -0.92, x1: 3.25, y0: 0.03, y1: 1.93, c: '#46d3bf', cose: [['erba', 0.13, -2.05, 1.45], ['scuro', 0.36, -1.45, 1.02], ['quadro', 0.67, -2.0, 0.84], ['gialla', 0.8, -1.05, 1.24]], fin: [0.16, 0.85, 0.8, 0.45] },
  ] },
  alto: { W: 3.7, H: 5.2, D: 2.2, stanze: [
    { x0: -1.85, x1: 1.85, y0: -2.6, y1: -0.9, c: '#ffd22e', cose: [['pianta', 0.13, -1.95, 1.6], ['bianco', 0.4, -1.35, 1.16], ['tavolino', 0.5, -0.5, 0.48], ['gialla', 0.86, -1.1, 1.2]], fin: [0.7, 0.95, 0.6, 0.5] },
    { x0: -1.85, x1: 1.85, y0: -0.84, y1: 0.87, c: '#ff7d5c', cose: [['verde', 0.82, -1.6, 1.28], ['agave', 0.82, -1.59, 0.36, 1.27], ['azzurra', 0.34, -1.1, 0.98], ['pouf', 0.66, -0.5, 0.42]], fin: [0.24, 1.1, 0.7, 0.5] },
    { x0: -1.85, x1: 1.85, y0: 0.93, y1: 2.6, c: '#46d3bf', cose: [['erba', 0.12, -1.95, 1.35], ['scuro', 0.42, -1.4, 0.98], ['quadro', 0.9, -1.9, 0.8], ['uovo', 0.86, -1.1, 1.5]], fin: [0.4, 1.1, 0.62, 0.4] },
  ] },
};

export async function creaScatola(cv, { alto, dpr }) {
  const A = alto ? ARREDO.alto : ARREDO.largo, { W, H, D } = A, L = (alto ? W : H) / 2;
  const nomi = [...new Set(A.stanze.flatMap((s) => s.cose.map((c) => c[0])).concat('scatola-media', 'scatola-piccola', 'scatola-grande'))];
  const foto = Object.fromEntries(await Promise.all(nomi.map(async (n) => [n, await immagine(`media/${n}.webp`)])));
  const [cart] = await Promise.all([immagine('media/cartone.webp'), document.fonts.load('700 80px Parkinsans')]);

  const R = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'high-performance' });
  R.setPixelRatio(dpr); R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.NoToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  const sc = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 0.1, 80), box = new T.Group(); sc.add(box);

  /* ── cartone: grezzo e verniciato (stessa grana) ── */
  const N = 768, kraft = tex(cart, true);
  const vern = (() => { const [c, x] = tela(N, N); x.drawImage(cart, 0, 0, N, N); const d = x.getImageData(0, 0, N, N), p = d.data; for (let i = 0; i < p.length; i += 4) { const k = i / 4, col = k % N, l = (p[i] * 0.35 + p[i + 1] * 0.65); const v = 243 + (l - 188) * 1.15 - 3.2 * (0.5 + 0.5 * Math.cos(col / N * Math.PI * 2 * 48)); p[i] = p[i + 1] = p[i + 2] = v; } x.putImageData(d, 0, 0); return tex(c, true); })();
  const onda = (() => { const [c, x] = tela(256, 64); x.fillStyle = '#8a6748'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#4b3524'; x.fillRect(0, 9, 256, 46); x.lineWidth = 8; x.strokeStyle = '#c79f77'; x.beginPath(); for (let i = -8; i <= 264; i += 2) x.lineTo(i, 32 + 21 * Math.sin(i / 64 * Math.PI * 2)); x.stroke(); x.fillStyle = '#d5ad84'; x.fillRect(0, 0, 256, 10); x.fillRect(0, 54, 256, 10); return tex(c, true); })();
  const mat = (map, color = '#ffffff', o = {}) => new T.MeshStandardMaterial({ map, color, roughness: 0.92, metalness: 0, ...o });
  const mKraft = mat(kraft), mOnda = mat(onda), mRosa = mat(vern, C.rosa);

  // lastra di cartone: le facce sottili hanno l'onda, le altre la grana in scala
  const lastra = (w, h, d, dentro, fuori) => {
    const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv, pos = g.attributes.position, nor = g.attributes.normal, dim = [w, h, d], sott = dim.indexOf(Math.min(w, h, d));
    for (let i = 0; i < uv.count; i++) { const n = [nor.getX(i), nor.getY(i), nor.getZ(i)].map(Math.abs), k = n.indexOf(Math.max(...n)), P = [pos.getX(i), pos.getY(i), pos.getZ(i)], ass = [0, 1, 2].filter((a) => a !== k);
      if (k === sott) uv.setXY(i, P[ass[0]] * 0.42 + 0.3, P[ass[1]] * 0.42 + 0.1); else { const lungo = ass.find((a) => a !== sott); uv.setXY(i, P[lungo] * 3.4, P[sott] / dim[sott] + 0.5); } }
    const ms = Array(6).fill(mOnda); ms[sott * 2] = fuori; ms[sott * 2 + 1] = dentro; const m = new T.Mesh(g, ms); m.castShadow = m.receiveShadow = true; return m;
  };
  /* ── stampe a inchiostro ── */
  const grana = (x, w, h, q = 0.1) => { const d = x.getImageData(0, 0, w, h), p = d.data; let s = 7; for (let i = 3; i < p.length; i += 4) if (p[i]) { s = (s * 16807) % 2147483647; const r = s / 2147483647; p[i] *= r < q * 0.12 ? 0.45 : 1 - r * q; } x.putImageData(d, 0, 0); };
  const decal = (w, h, disegna, px = 200) => { const [c, x] = tela(Math.round(w * px), Math.round(h * px)); x.scale(px, px); disegna(x, w, h); x.setTransform(1, 0, 0, 1, 0, 0); grana(x, c.width, c.height); const m = new T.Mesh(new T.PlaneGeometry(w, h), mat(tex(c), '#ffffff', { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, side: T.DoubleSide })); m.receiveShadow = true; return m; };
  const scritta = (t, dim, col = C.blu, peso = 700) => (x, w, h) => { x.fillStyle = col; x.font = `${peso} ${dim}px Parkinsans`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; const m = x.measureText(t); const k = Math.min(1, (w * 0.985) / m.width); x.translate(w / 2, h * 0.5); x.scale(k, k); x.fillText(t, 0, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); };
  const segni = (col, giu) => (x, w, H0) => { // frecce in su, bicchiere, ombrello: i segni che stanno sulle scatole vere
    x.strokeStyle = x.fillStyle = col; x.lineWidth = 0.045; x.lineJoin = 'round'; x.lineCap = 'round'; const h = giu ? w * 0.98 : H0, u = h, q = (i) => { x.save(); if (giu) x.translate(0.03, i * u * 1.12); else x.translate(i * u * 1.12 + 0.03, 0); x.strokeRect(0, 0.03, u * 0.95, u - 0.06); };
    q(0); for (const k of [0.3, 0.65]) { x.beginPath(); x.moveTo(u * k, u * 0.72); x.lineTo(u * k, u * 0.3); x.stroke(); x.beginPath(); x.moveTo(u * (k - 0.13), u * 0.4); x.lineTo(u * k, u * 0.17); x.lineTo(u * (k + 0.13), u * 0.4); x.fill(); } x.fillRect(u * 0.15, u * 0.78, u * 0.65, 0.05); x.restore();
    q(1); x.beginPath(); x.moveTo(u * 0.26, u * 0.18); x.lineTo(u * 0.7, u * 0.18); x.quadraticCurveTo(u * 0.7, u * 0.52, u * 0.48, u * 0.54); x.quadraticCurveTo(u * 0.26, u * 0.52, u * 0.26, u * 0.18); x.fill(); x.fillRect(u * 0.46, u * 0.5, 0.045, u * 0.3); x.fillRect(u * 0.3, u * 0.78, u * 0.36, 0.05); x.restore();
    q(2); x.beginPath(); x.arc(u * 0.48, u * 0.52, u * 0.32, Math.PI, 0); x.fill(); x.beginPath(); x.moveTo(u * 0.48, u * 0.3); x.lineTo(u * 0.48, u * 0.76); x.arc(u * 0.55, u * 0.76, u * 0.07, Math.PI, 0, true); x.stroke(); x.restore(); };

  let _o;
  /* ── corpo ── */
  const muro = (w, h, d, x, y, z, dentro = mRosa, fuori = mKraft) => { const m = lastra(w, h, d, dentro, fuori); m.position.set(x, y, z); box.add(m); return m; };
  muro(S, H + S * 2, D, W / 2 + S / 2, 0, -D / 2); const sx = muro(S, H + S * 2, D, -W / 2 - S / 2, 0, -D / 2); sx.material = [mRosa, mKraft, ...sx.material.slice(2)];
  muro(W, S, D, 0, H / 2 + S / 2, -D / 2); const giu = muro(W, S, D, 0, -H / 2 - S / 2, -D / 2); giu.material = [mOnda, mOnda, mKraft, mKraft, mOnda, mOnda];
  muro(W + S * 2, H + S * 2, S, 0, 0, -D - S / 2, mKraft, mKraft);
  if (alto) { for (const y of [-0.87, 0.9]) muro(W, S, D - 0.03, 0, y, -D / 2 - 0.015, mKraft, mKraft); }
  else { muro(W, S, D - 0.03, 0, 0, -D / 2 - 0.015, mKraft, mKraft); muro(S, 1.9, D - 0.05, 0.65, -0.98, -D / 2 - 0.02); muro(S, 1.9, D - 0.05, -0.95, 0.98, -D / 2 - 0.02); }

  /* ── stanze: pareti con penombra negli angoli, finestre, mobili ── */
  const cose = [], scatole = [];
  const parete = (w, h, col, map, k = 1) => { const g = new T.PlaneGeometry(w, h, 14, 14), p = g.attributes.position, uv = g.attributes.uv, c = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), d = (a) => 1 - Math.exp(-a * 3.1); const q = lerp(1 - 0.4 * k, 1, d(w / 2 - Math.abs(x)) * d(h / 2 - Math.abs(y))); c.push(q, q * (0.985 + 0.015 * q), q); uv.setXY(i, x * 0.42 + w, y * 0.42 + h); } g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); const m = new T.Mesh(g, mat(map, col, { vertexColors: true })); m.receiveShadow = true; box.add(m); return m; };
  A.stanze.forEach((s, si) => {
    const w = s.x1 - s.x0, h = s.y1 - s.y0, cx = (s.x0 + s.x1) / 2, cy = (s.y0 + s.y1) / 2, e = 0.004;
    parete(w, h, s.c, vern).position.set(cx, cy, -D + e);
    let m = parete(D, h, s.c, vern); m.rotation.y = Math.PI / 2; m.position.set(s.x0 + e, cy, -D / 2 - 0.03); m = parete(D, h, s.c, vern); m.rotation.y = -Math.PI / 2; m.position.set(s.x1 - e, cy, -D / 2 - 0.03);
    m = parete(w, D, '#ffffff', kraft, 0.8); m.rotation.x = -Math.PI / 2; m.position.set(cx, s.y0 + e, -D / 2 - 0.03); m = parete(w, D, '#fff4ea', vern, 0.7); m.rotation.x = Math.PI / 2; m.position.set(cx, s.y1 - e, -D / 2 - 0.03);
    if (s.fin.length) { // finestra tagliata nel cartone, con il battente piegato
      const [fx, fy, fw, fh] = [s.x0 + w * s.fin[0], s.y0 + s.fin[1] + s.fin[3] * 0.35, s.fin[2], s.fin[3] * 1.35];
      const v = decal(fw, fh, (x, a, b) => { x.fillStyle = WIN; x.fillRect(0, 0, a, b); x.fillStyle = '#ffffff'; for (const [q, r, z] of [[0.25, 0.62, 0.09], [0.36, 0.56, 0.12], [0.5, 0.63, 0.08], [0.78, 0.3, 0.06], [0.86, 0.27, 0.07]]) { x.beginPath(); x.arc(a * q, b * r, z, 0, 7); x.fill(); } x.fillStyle = 'rgba(80,50,30,.55)'; x.fillRect(0, 0, a, 0.035); x.fillRect(0, 0, 0.03, b); x.fillStyle = '#d5ad84'; x.fillRect(0, b - 0.03, a, 0.03); x.fillRect(a - 0.028, 0, 0.028, b); }, 260); v.position.set(fx, fy, -D + 0.012); box.add(v);
      for (const l of [-1, 1]) { const b = new T.Group(), q = lastra(fw / 2, fh, 0.03, mat(vern, '#fff0dc'), mat(vern, '#fff0dc')); q.position.x = l * fw / 4; b.add(q); b.position.set(fx + l * fw / 2, fy, -D + 0.03); b.rotation.y = -l * 0.75; box.add(b); }
    }
    s.cose.forEach(([n, u, z, hh, su = 0], i) => {
      const im = foto[n], ww = hh * im.width / im.height, g = new T.PlaneGeometry(ww, hh); g.translate(0, hh / 2, 0);
      const t = tex(im), me = new T.Mesh(g, new T.MeshBasicMaterial({ map: t, alphaTest: 0.35, side: T.DoubleSide, color: '#fbf7f4' })); me.castShadow = true;
      if (n === 'pianta' || n === 'erba') me.material.alphaTest = 0.22;
      const q = new T.Group(); q.add(me); q.position.set(s.x0 + w * u, s.y0 + 0.006 + su, z); box.add(q);
      const omb = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: ombra(), transparent: true, depthWrite: false, opacity: 0.62 })); omb.rotation.x = -Math.PI / 2; omb.scale.set(ww * 1.12, Math.min(0.7, ww * 0.42), 1); omb.position.set(0, 0.006, -0.02); if (!su) q.add(omb);
      cose.push({ q, me, omb, x: q.position.x, y: q.position.y, z, hh, ww, s: si, i, k: cose.length });
    });
    // le scatole che arrivano nella stanza
    const quante = alto ? [['scatola-media', 0.3, 0.72], ['scatola-piccola', 0.68, 0.6]] : w > 3 ? [['scatola-grande', 0.24, 0.9], ['scatola-media', 0.52, 0.74], ['scatola-piccola', 0.78, 0.6]] : [['scatola-media', 0.34, 0.68], ['scatola-piccola', 0.7, 0.58]];
    quante.forEach(([n, u, hh], i) => { const im = foto[n], ww = hh * im.width / im.height, g = new T.PlaneGeometry(ww, hh); g.translate(0, hh / 2, 0); const me = new T.Mesh(g, new T.MeshBasicMaterial({ map: tex(im), alphaTest: 0.4, color: '#fffaf5' })); me.castShadow = true; const q = new T.Group(); q.add(me); q.position.set(s.x0 + w * u, s.y0 + 0.006, -0.42 - i * 0.02); q.visible = false; box.add(q); scatole.push({ q, x: q.position.x, y: q.position.y, z: q.position.z, s: si, i, k: scatole.length, hh }); });
  });
  function ombra() { if (_o) return _o; const [c, x] = tela(128, 128), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(40,20,30,.85)'); g.addColorStop(0.45, 'rgba(40,20,30,.42)'); g.addColorStop(1, 'rgba(40,20,30,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return (_o = tex(c)); }

  /* ── le quattro falde ── */
  const falda = (w, h, ax, dx, dy) => { const g = new T.Group(), m = lastra(w, h, S * 0.9, mRosa, mKraft); m.position.set(dx, dy, 0); g.add(m); box.add(g); g.asse = ax; return g; };
  const fG = falda(W, L, 'x', 0, L / 2), fS = falda(W, L, 'x', 0, -L / 2), fL = falda(L, H, 'y', L / 2, 0), fR = falda(L, H, 'y', -L / 2, 0);
  fG.position.set(0, -H / 2, S); fS.position.set(0, H / 2, S); fL.position.set(-W / 2, 0, 0); fR.position.set(W / 2, 0, 0);
  const int = (g, m, x, y, rz) => { m.rotation.set(Math.PI, 0, rz || 0); m.position.set(x, y, -S * 0.45 - 0.004); g.add(m); };
  const nome = decal(W * 0.955, L * 0.74, scritta('Scatolone', L * (alto ? 0.62 : 0.92)), alto ? 320 : 250); int(fG, nome, 0, L * (alto ? 0.4 : 0.5));
  { const m = decal(0.62, 2.12, segni(C.blu, true)); m.rotation.set(0, Math.PI, 0); m.position.set(-L * 0.5, 0, -S * 0.45 - 0.004); m.visible = !alto; fR.add(m); }
  { const m = decal(3.2, 0.3, scritta('Alto. Se leggete questa riga al contrario, girate la scatola.', 0.16, C.blu, 500)); m.rotation.set(0, Math.PI, Math.PI); m.position.set(0, -L * 0.62, -S * 0.45 - 0.004); fS.add(m); }
  // fuori: stampe sul cartone grezzo
  { const m = decal(W * 0.62, L * 0.55, scritta('Scatolone', L * 0.62, C.blu)); m.position.set(-W * 0.13, L * 0.42, S * 0.45 + 0.004); fG.add(m); const q = decal(1.9, 0.55, segni(C.blu)); q.position.set(W / 2 - 1.15, -L * (alto ? 0.8 : 0.5), S * 0.45 + 0.004); fS.add(q);
    const e = decal(1.5, 0.95, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 1.5, 0.95); x.fillStyle = C.rosa; x.fillRect(0, 0, 1.5, 0.2); x.fillStyle = C.inchiostro; x.font = '700 .13px Parkinsans'; x.fillText('Da: casa vecchia', 0.1, 0.43); x.fillText('A: casa nuova', 0.1, 0.62); x.fillRect(0.1, 0.72, 1.3, 0.025); x.font = '500 .09px Parkinsans'; x.fillText('Contenuto: tutto', 0.1, 0.86); }, 260); e.position.set(-W / 2 + 1.15, -L * (alto ? 0.36 : 0.48), S * 0.45 + 0.004); e.rotation.z = 0.05; fS.add(e); }
  /* nastro */
  const nastro = new T.Mesh(new T.PlaneGeometry(1, 0.44), new T.MeshStandardMaterial({ color: C.giallo, roughness: 0.32, transparent: true, opacity: 0.96 })); nastro.position.set(0, 0, S * 1.5 + 0.01); nastro.receiveShadow = true; box.add(nastro);

  /* ── luce ── */
  sc.add(new T.HemisphereLight('#ffffff', '#ffe9f0', 2.1));
  const sole = new T.DirectionalLight('#fff6ea', 2.0); sole.position.set(-3.4, 5.2, 9); sole.castShadow = true; sole.shadow.mapSize.set(2048, 2048); sole.shadow.bias = -0.0006; sole.shadow.normalBias = 0.02; sole.shadow.radius = 6;
  Object.assign(sole.shadow.camera, { left: -6.5, right: 6.5, top: 6, bottom: -6, near: 1, far: 24 }); sc.add(sole);

  A.stanze.forEach((s) => { const l = new T.PointLight('#fff4e2', 2.6, 4.5, 1.1); l.position.set((s.x0 + s.x1) / 2, lerp(s.y0, s.y1, 0.72), -0.55); box.add(l); });

  /* ── regia ── */
  let VW = 1, VH = 1, base = 11, yBase = 0;
  const misura = (w, h) => { VW = w; VH = h; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); const tan = Math.tan(16 * Math.PI / 180), a = w / h; base = alto ? Math.max((W * 1.13) / (2 * tan * a), 9.8 / (2 * tan)) : Math.max(6.25 / (2 * tan), 10.4 / (2 * tan * a)); const vis = 2 * base * tan; yBase = alto ? vis * 0.118 : 0.5; };
  const visita = alto ? [0, 1, 2] : [0, 1, 3];
  // p: finestre di tempo per ogni stanza
  const TEMPI = [[0.1, 0.27], [0.29, 0.44], [0.46, 0.61]];
  const posa = (s) => { const w = s.x1 - s.x0, h = s.y1 - s.y0, tan = Math.tan(16 * Math.PI / 180), a = VW / VH, d = alto ? (w * 1.04) / (2 * tan * a) : Math.max((h * 1.12) / (2 * tan), (w * 1.0) / (2 * tan * a)); const lat = alto ? 0 : 0; return [(s.x0 + s.x1) / 2 + lat, (s.y0 + s.y1) / 2, Math.max(d, 1.2) - (alto ? 0.4 : 0.55)]; };
  const mira = new T.Vector3(), occhio = new T.Vector3();
  const disegna = (p, ap, pt, tempo) => {
    // percorso della camera: dentro, stanza per stanza, poi fuori
    const casa = [0, -yBase, base], tappe = [[0, casa], [0.035, casa]]; visita.forEach((v, i) => { const q = posa(A.stanze[v]); tappe.push([TEMPI[i][0] + 0.035, q], [TEMPI[i][1] - 0.01, q]); }); const fuori = [0, 0, base * 1.13]; tappe.push([0.71, fuori], [1.01, fuori]);
    let k = 0; while (k < tappe.length - 2 && p > tappe[k + 1][0]) k++; const [a, A0] = tappe[k], [b, B0] = tappe[k + 1], u = ease(span(p, a, b)); const m = [0, 1, 2].map((j) => lerp(A0[j], B0[j], u)); const arco = k > 1 && k < tappe.length - 3 && A0 !== B0 ? Math.sin(u * Math.PI) * 1.1 : 0;
    const vic = clamp(m[2] / base), am = 0.42 * vic + 0.1;
    mira.set(m[0], m[1], alto ? -0.6 : -0.7); occhio.set(m[0] + pt.sx * am, m[1] - pt.sy * am * 0.6 + 0.16 * vic, m[2] + arco); cam.position.copy(occhio); cam.lookAt(mira);
    // falde: apertura all'inizio, chiusura alla fine
    const o = (n, t0) => ease(clamp((ap - t0) / 0.5)), c1 = ease(span(p, 0.72, 0.785)), c2 = ease(span(p, 0.765, 0.83)), resp = Math.sin(tempo * 0.9) * 0.012;
    const g = (gradi, a0, ch) => (gradi * Math.PI / 180 + resp) * a0 * (1 - ch); const balzo = (t) => 1 + 0.07 * Math.sin(clamp(t) * Math.PI);
    fG.rotation.x = g(alto ? 146 : 143, o(0, 0) * balzo(o(0, 0)), c2) + 0.001; fS.rotation.x = -g(128, o(0, 0.06) * balzo(o(0, 0.06)), c2); fL.rotation.y = -g(128, o(0, 0.22) * balzo(o(0, 0.22)), c1); fR.rotation.y = g(128, o(0, 0.28) * balzo(o(0, 0.28)), c1);
    // mobili: si alzano come in un libro pop-up, poi finiscono nelle scatole
    for (const c of cose) {
      const su = clamp((ap - 0.55 - c.k * 0.018) / 0.32), el = su < 1 ? 1 - Math.pow(1 - su, 3) * Math.cos(su * 7.5) : 1; let v = visita.indexOf(c.s), via;
      if (v < 0) via = span(p, 0.47 + c.i * 0.012, 0.53 + c.i * 0.012); else { const [t0, t1] = TEMPI[v], d = t1 - t0; via = span(p, t0 + d * (0.5 + c.i * 0.075), t0 + d * (0.72 + c.i * 0.075)); }
      const b = scatole.filter((s) => s.s === c.s), d = b[c.i % b.length], e = ease(via), arcY = Math.sin(e * Math.PI) * 0.35; c.q.rotation.x = -Math.PI / 2 * (1 - el);
      c.q.position.set(lerp(c.x, d.x, e), lerp(c.y, d.y + d.hh * 0.35, e) + arcY, lerp(c.z, d.z - 0.1, e)); const z = lerp(1, 0.12, e * e); c.q.scale.setScalar(z); c.me.rotation.z = e * (c.i % 2 ? -0.5 : 0.5); c.omb.material.opacity = 0.62 * el * (1 - clamp(via * 3)); c.q.visible = via < 1 && su > 0;
    }
    for (const s of scatole) {
      const v = visita.indexOf(s.s), [t0, t1] = v < 0 ? [0.44, 0.56] : TEMPI[v], d = t1 - t0, en = span(p, t0 + d * (0.36 + s.i * 0.05), t0 + d * (0.52 + s.i * 0.05)), us = span(p, 0.6 + ((s.k * 5) % 9) * 0.007, 0.70 + ((s.k * 5) % 9) * 0.007), e = 1 - Math.pow(1 - en, 3), w = us * us;
      s.q.visible = en > 0 && us < 1; const dir = s.x / (W / 2) + (s.k % 2 ? 0.35 : -0.35); s.q.position.set(s.x + dir * w * 3.4, s.y + (1 - e) * 1.4 * (en < 1 ? 1 : 0) + Math.sin(us * Math.PI) * 0.9 - w * 0.5, s.z + w * (base + 2)); s.q.rotation.z = (1 - e) * 0.35 * (s.k % 2 ? 1 : -1) + w * dir * 0.6; s.q.scale.setScalar(Math.max(0.01, e)); }
    // nastro, giro della scatola chiusa, caduta verso il camion
    const n = ease(span(p, 0.835, 0.895)), LN = W + S * 2; nastro.visible = n > 0; nastro.scale.x = Math.max(0.001, LN * n); nastro.position.x = -LN / 2 + LN * n / 2;
    const gira = ease(span(p, 0.88, 0.955)), cade = span(p, 0.945, 1); box.rotation.set(gira * 0.2, -gira * 0.62, cade * 0.12); const pic = lerp(1, 0.72, gira); box.scale.setScalar(pic); box.position.set(0, -cade * cade * base * 0.95 + Math.sin(tempo * 0.8) * 0.02 + Math.sin(span(p, 0.93, 0.97) * Math.PI) * 0.18, gira * D * 0.4);
    R.render(sc, cam);
  };
  return { misura, disegna, R };
}
