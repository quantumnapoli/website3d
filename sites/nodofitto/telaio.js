// «Adesso annoda tu»: un telaio di pochi nodi. Il disegno si ripete su un tappeto intero quando lo stendi.
import { Pelo } from './pelo.js';
export async function telaio({ ridotto, FILI }) {
  const $ = (s) => document.querySelector(s), gsap = window.gsap, tela = $('#telaioC'), box = tela.parentNode, ago = $('#ago'), stato = $('#telStato');
  const largo = innerWidth > 900, NX = largo ? 24 : 12, NY = 12, RX = largo ? 5 : 9, RY = 5, w = NX * RX, h = NY * RY;
  tela.setAttribute('aria-label', `Telaio di ${NX} nodi per ${NY}. Annoda con il puntatore o con la tastiera.`);
  if (matchMedia('(pointer: coarse)').matches) $('#telAiuto').textContent = 'Scegli un filo e tocca il telaio: ogni tocco è un nodo. Se strisci di lato ne leghi tanti.';
  const FI = [['fucsia', 'Fucsia', '#fff'], ['blu', 'Blu', '#fff'], ['giallo', 'Giallo', '#17224a'], ['verde', 'Verde', '#0b1126'], ['arancio', 'Arancio', '#17224a'], ['cielo', 'Cielo', '#17224a'], ['latte', 'Latte', '#17224a'], ['notte', 'Notte', '#fff']];
  const rgb = FI.map(([k]) => [1, 3, 5].map((i) => parseInt(FILI[k].slice(i, i + 2), 16))), bot = FI.map(([k, n, t], i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.style.setProperty('--c', k === 'fucsia' ? '#c81a5f' : FILI[k]); b.style.setProperty('--t', t); b.addEventListener('click', () => scegli(i)); $('#fili').append(b); return b; });
  let filo = 0; const scegli = (i) => { filo = i; bot.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); }; scegli(0);

  const N = NX * NY, col = new Int8Array(N).fill(-1), alt = new Float32Array(N), ult = new Uint8Array(N), dati = new Uint8Array(w * h * 4);
  const motivo = (i, j) => { const a = Math.abs((i % 12) - 5.5), b = Math.abs(j - 5.5), d = a + b; return d < 2 ? 2 : d < 4 ? 0 : d < 6 ? 6 : d < 7.6 ? 1 : (Math.floor(i / 12) % 2 ? 4 : 5); };
  for (let j = NY - 5; j < NY; j++) for (let i = 0; i < NX; i++) { if (j === NY - 5 && i > NX * .45) continue; col[j * NX + i] = motivo(i, j); alt[j * NX + i] = 1; }

  const foto = new Image(); foto.src = 'media/pelo.jpg'; await foto.decode();
  const T = new Pelo(tela, { w, h, foto, asse: 'x' }); Object.assign(T.s, { pav: [.95, .93, .886], tilt: .3, steso: 1e4 }); T.coppia = ['a', 'a'];
  const v = { z: 0, sporco: true, vista: false }; let cur = [Math.floor(NX * .6), NY - 6];
  const carica = () => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = (y % NY) * NX + x % NX, o = (y * w + x) * 4, c = rgb[col[n] < 0 ? (ult[n] || 7) - 1 : col[n]]; dati[o] = c[0]; dati[o + 1] = c[1]; dati[o + 2] = c[2]; dati[o + 3] = alt[n] * 255; } T.dati('a', w, h, dati); };
  const camera = () => { const W = box.clientWidth, H = box.clientHeight, k0 = Math.max(W / (NX + (largo ? .6 : .2)), H / (NY * .95)), k1 = Math.min(W * .84 / w, H * .86 / h); T.s.k = Math.exp(Math.log(k0) + (Math.log(k1) - Math.log(k0)) * v.z); T.s.tilt = .3 + .02 * v.z; const cx = ((Math.floor(RX / 2) + .5) * NX) - w / 2, cy = h / 2 - ((Math.floor(RY / 2) + .5) * NY); T.s.x = cx * (1 - v.z); T.s.y = cy * (1 - v.z); };
  const misura = () => { T.misura(box.clientWidth, box.clientHeight, Math.min(devicePixelRatio || 1, 1.5)); v.sporco = true; }; misura(); addEventListener('resize', misura);
  const ox = Math.floor(RX / 2) * NX, oy = Math.floor(RY / 2) * NY;
  const segna = () => { const a = T.schermo(ox + cur[0] - w / 2, h / 2 - oy - cur[1], 1.6), b = T.schermo(ox + cur[0] + 1 - w / 2, h / 2 - oy - cur[1] - 1, 1.6); ago.style.cssText += `;transform:translate(${a[0]}px,${a[1]}px);width:${b[0] - a[0]}px;height:${b[1] - a[1]}px`; };
  const cella = (e) => { const r = tela.getBoundingClientRect(), p = T.punta(e.clientX - r.left, e.clientY - r.top); return [((Math.floor(p[0] + w / 2) % NX) + NX) % NX, ((Math.floor(h / 2 - p[1]) % NY) + NY) % NY]; };
  const annoda = (i, j, c = filo) => { const n = j * NX + i; if (col[n] === c) return; col[n] = c; ult[n] = c + 1; alt[n] = Math.min(alt[n], .08); v.sporco = true; };
  const dice = () => { const f = col.reduce((a, c) => a + (c >= 0), 0); stato.textContent = `${FI[filo][1]}, fila ${NY - cur[1]}, nodo ${cur[0] + 1}. Annodati ${f} su ${N}.`; };

  let giu = false, ultimo = null, x0 = 0, y0 = 0, tocco = null;
  tela.addEventListener('pointerdown', (e) => { if (v.z > .1) { stendi(false); return; } if (e.pointerType === 'mouse') { giu = true; tela.setPointerCapture(e.pointerId); ultimo = cur = cella(e); annoda(...ultimo); } else { tocco = cella(e); x0 = e.clientX; y0 = e.clientY; } });
  tela.addEventListener('pointermove', (e) => { if (v.z > .1) return; if (tocco && !giu && Math.abs(e.clientX - x0) > 7) { giu = true; ultimo = tocco; annoda(...tocco); } if (!giu) return; const c = cella(e), d = Math.max(Math.abs(c[0] - ultimo[0]), Math.abs(c[1] - ultimo[1])); if (d < NX / 2) for (let i = 1; i <= d; i++) annoda(Math.round(ultimo[0] + (c[0] - ultimo[0]) * i / d), Math.round(ultimo[1] + (c[1] - ultimo[1]) * i / d)); ultimo = cur = c; });
  addEventListener('pointerup', (e) => { if (tocco && !giu && Math.hypot(e.clientX - x0, e.clientY - y0) < 9) { cur = tocco; annoda(...tocco); } giu = false; tocco = null; }); addEventListener('pointercancel', () => { giu = false; tocco = null; });
  tela.addEventListener('focus', () => { segna(); });
  tela.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (/^[1-8]$/.test(e.key)) { scegli(+e.key - 1); dice(); return; }
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); annoda(...cur); dice(); return; } if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); const n = cur[1] * NX + cur[0]; col[n] = -1; v.sporco = true; dice(); return; }
    if (d) { e.preventDefault(); cur = [Math.min(NX - 1, Math.max(0, cur[0] + d[0])), Math.min(NY - 1, Math.max(0, cur[1] + d[1]))]; segna(); dice(); }
  });
  let coda = [];
  const stendi = (si) => { const b = $('#stendi'); if (si && coda.length) { for (const c of coda) annoda(...c); coda = []; } if (si) for (let n = 0; n < N; n++) if (col[n] < 0) { col[n] = 6; ult[n] = 7; } ago.style.visibility = si ? 'hidden' : 'visible'; b.textContent = si ? 'Torna al telaio' : 'Stendi il tappeto finito'; stato.textContent = si ? 'Il tuo disegno si ripete su tutto il tappeto.' : 'Sei di nuovo al telaio.'; gsap.to(v, { z: si ? 1 : 0, duration: ridotto ? 0 : 1.9, delay: si && !ridotto ? .25 : 0, ease: 'power2.inOut', onUpdate() { v.sporco = true; }, onComplete() { v.sporco = true; } }); v.sporco = true; };
  $('#stendi').addEventListener('click', () => stendi(v.z < .5));
  $('#esempio').addEventListener('click', () => { if (v.z > .1) stendi(false); const t = Math.random() * 3 | 0, k = [0, 1, 2, 3, 4, 5, 6, 7].sort(() => Math.random() - .5); coda = []; for (let j = NY - 1; j >= 0; j--) for (let i = 0; i < NX; i++) { const a = Math.abs((i % 12) - 5.5), b = Math.abs(j - 5.5); const z = t === 0 ? Math.floor((a + b) / 2) : t === 1 ? Math.floor(Math.hypot(a, b) / 1.7) : Math.floor(((i % 12) + (j < 6 ? j : 11 - j)) / 3); coda.push([i, j, k[z % 5]]); } });
  $('#disfa').addEventListener('click', () => { coda = []; if (v.z > .1) stendi(false); col.fill(-1); v.sporco = true; stato.textContent = 'Telaio vuoto.'; });

  new IntersectionObserver(([e]) => { v.vista = e.isIntersecting; v.sporco = true; }, { rootMargin: '100px' }).observe(box);
  gsap.ticker.add((t, dt) => {
    if (!v.vista) return; if (coda.length) for (const c of coda.splice(0, Math.max(1, Math.min(24, Math.round(dt * N / 3200))))) annoda(...c);
    let mosso = false; for (let n = 0; n < N; n++) { const m = col[n] < 0 ? 0 : 1; if (alt[n] !== m) { alt[n] += (m - alt[n]) * (1 - Math.exp(-dt / 110)); if (Math.abs(m - alt[n]) < .012) alt[n] = m; mosso = true; } }
    if (mosso || v.sporco) { camera(); carica(); T.disegna(); if (v.z < .02) segna(); v.sporco = false; }
  });
  window.__tel = { v, col, stendi };
}
