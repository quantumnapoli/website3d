// esporta i pezzi: geo/<id>.json (indice) + geo/<id>.bin (vertici f32, indici u32)
import { writeFileSync } from 'fs'; import { COSTRUTTORI } from './mon.mjs'; import { MONUMENTI } from './dati.mjs';
for (const m of MONUMENTI) { if (process.argv[2] && process.argv[2] !== m.id) continue;
  const K = COSTRUTTORI[m.id](m, 0), nF = K.fasi.length, buf = [], P = []; let o = 0, nv = 0;
  const put = (a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength); buf.push(b); const r = o; o += b.length; return r; };
  for (const p of K.P) { const G = [];
    for (const [g, tono] of p.geos) { const v = g.attributes.position; nv += v.count; const ix = g.index ? new Uint32Array(g.index.array) : Uint32Array.from({ length: v.count }, (_, i) => i); G.push({ t: tono, l: g.userData.liscio ? 1 : 0, v: put(new Float32Array(v.array)), nv: v.count, i: put(ix), ni: ix.length }); }
    P.push({ G, t: (p.f + p.o * 0.98) / nF, via: p.via, leva: p.leva, perno: p.perno ? p.perno.toArray() : null }); }
  writeFileSync(`geo/${m.id}.bin`, Buffer.concat(buf)); writeFileSync(`geo/${m.id}.json`, JSON.stringify({ id: m.id, fasi: K.fasi, m, P })); console.log(m.id, P.length, nv); }
