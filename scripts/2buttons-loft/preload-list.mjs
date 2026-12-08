// Elenco dei <link rel="modulepreload"> per sites/2buttons-loft/index.html: tutti i moduli raggiunti da main.js con
// import statici. Da rilanciare quando si aggiunge o si toglie un modulo, incollando il risultato in index.html.
// Uso: node scripts/2buttons-loft/preload-list.mjs
import fs from 'node:fs';
import path from 'node:path';
const root = path.join(import.meta.dirname, '../../sites/2buttons-loft');
// come l'importmap di index.html
const map = { three: './_shared/vendor/three.module.min.js', 'three/addons/': './vendor/addons/' };
const seen = new Set();
function resolve(spec, from) {
  if (spec === 'three') return path.normalize(map.three);
  if (spec.startsWith('three/addons/')) return path.normalize(map['three/addons/'] + spec.slice(13));
  if (!spec.startsWith('.')) return null;
  return path.normalize(path.join(path.dirname(from), spec));
}
function walk(file) {
  if (seen.has(file)) return;
  seen.add(file);
  const src = fs.readFileSync(path.join(root, file), 'utf8');
  for (const m of src.matchAll(/(?:^|\n|;)\s*(?:import|export)\s+(?:[^'"()]*?\s+from\s+)?['"]([^'"]+)['"]/g)) {
    const r = resolve(m[1], file);
    if (r) walk(r);
  }
}
walk('main.js');
seen.delete('main.js');
console.log([...seen].map((f) => `  <link rel="modulepreload" href="${f}">`).join('\n'));
