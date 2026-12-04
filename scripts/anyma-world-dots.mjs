// Uso: in una cartella di lavoro fuori dalla repo, `npm i world-atlas@2 topojson-client d3-geo`, copiarvi questo file
// (i moduli si risolvono dalla cartella dello script) e lanciare `node anyma-world-dots.mjs 0.75 <repo>/sites/anyma/js/world-dots.js`.
// Nessuna dipendenza viene aggiunta alla repo.
// Genera la maschera a punti del mondo per il globo di anyma (js/world-dots.js).
import { readFileSync, writeFileSync } from 'fs';
import { feature } from 'topojson-client';
import { geoContains, geoBounds } from 'd3-geo';
const topo = JSON.parse(readFileSync('node_modules/world-atlas/countries-50m.json'));
const fc = feature(topo, topo.objects.countries);
const C = fc.features.filter((f) => f.properties.name !== 'Antarctica').map((f, i) => ({ f, i, b: geoBounds(f) }));
const inB = (b, lon, lat) => {
  const [[x0, y0], [x1, y1]] = b;
  if (lat < y0 - 0.01 || lat > y1 + 0.01) return false;
  if (x0 <= x1) return lon >= x0 - 0.01 && lon <= x1 + 0.01;
  return lon >= x0 - 0.01 || lon <= x1 + 0.01; // attraversa l'antimeridiano
};
const cache = new Map();
const who = (lon, lat) => {
  for (const c of C) if (inB(c.b, lon, lat) && geoContains(c.f, [lon, lat])) return c.i;
  return -1;
};
const STEP = Number(process.argv[2] || 0.75);
const NR = Math.round(180 / STEP);
const bits = [];
const land = [];
const adj = new Map();
let total = 0;
for (let r = 0; r < NR; r++) {
  const lat = -90 + (r + 0.5) * STEP;
  const nc = Math.max(1, Math.round(360 * Math.cos(lat * Math.PI / 180) / STEP));
  for (let j = 0; j < nc; j++) {
    const lon = -180 + (j + 0.5) * 360 / nc;
    total++;
    let on = 0;
    if (lat > -60) {
      const c = who(lon, lat);
      if (c >= 0) {
        // confine: un vicino a mezzo passo appartiene a un altro paese → il punto si spegne
        const d = STEP * 0.5, dl = d / Math.max(0.2, Math.cos(lat * Math.PI / 180));
        let border = false;
        for (const [x, y] of [[lon + dl, lat], [lon - dl, lat], [lon, lat + d], [lon, lat - d]]) {
          const n = who(((x + 540) % 360) - 180, y);
          if (n >= 0 && n !== c) {
            border = true;
            if (!adj.has(c)) adj.set(c, new Set()); adj.get(c).add(n);
            if (!adj.has(n)) adj.set(n, new Set()); adj.get(n).add(c);
          }
        }
        if (!border) { on = 1; land.push(c); }
      }
    }
    bits.push(on);
  }
}
// colorazione: paesi confinanti con tonalità diverse (4 toni)
const col = new Map();
const order = [...new Set(land)].sort((a, b) => (adj.get(b)?.size || 0) - (adj.get(a)?.size || 0));
for (const c of order) {
  const used = new Set([...(adj.get(c) || [])].map((n) => col.get(n)));
  let k = 0; while (used.has(k) && k < 3) k++;
  col.set(c, k);
}
const bytes = new Uint8Array(Math.ceil(bits.length / 8));
bits.forEach((b, i) => { if (b) bytes[i >> 3] |= 1 << (i & 7); });
// toni: 2 bit per punto acceso
const tones = new Uint8Array(Math.ceil(land.length / 4));
land.forEach((c, i) => { tones[i >> 2] |= col.get(c) << ((i & 3) * 2); });
const b64 = (a) => Buffer.from(a).toString('base64');
const out = `// Maschera a punti delle terre emerse, generata dai confini dei paesi di Natural Earth 1:50m (pubblico dominio,
// pacchetto world-atlas). Griglia a file di latitudine con passo ${STEP}°: in ogni fila i punti sono equidistanti.
// Un punto è acceso se cade su terraferma e non a ridosso di un confine (così gli stati restano separati da un filo scuro);
// Antartide esclusa. Per ogni punto acceso, 2 bit di tono: paesi confinanti hanno toni diversi.
// ${land.length} punti su ${total}. Rigenerabile con scripts/anyma-world-dots.mjs (vedi il README del sito).
export const STEP = ${STEP};
export const BITS = '${b64(bytes)}';
export const TONES = '${b64(tones)}';
`;
writeFileSync(process.argv[3] || 'world-dots.js', out);
console.log('land', land.length, 'total', total, 'bytes', out.length, 'countries', order.length);
