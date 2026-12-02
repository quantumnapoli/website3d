// Copia shared/ dentro ogni sito (sites/*/_shared) così ogni cartella è autonoma
// e pubblicabile su Netlify come base directory indipendente.
// Uso: node scripts/sync-shared.mjs [slug]
import { cpSync, copyFileSync, mkdirSync, existsSync, readdirSync, rmSync, statSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const shared = join(root, 'shared');
const sitesDir = join(root, 'sites');
const only = process.argv[2];

const sites = readdirSync(sitesDir).filter((d) => statSync(join(sitesDir, d)).isDirectory() && !d.startsWith('.'));
for (const s of sites) {
  if (only && s !== only) continue;
  const dest = join(sitesDir, s, '_shared');
  if (existsSync(dest)) rmSync(dest, { recursive: true });
  cpSync(shared, dest, { recursive: true });
  console.log('synced', s);
}

// Il portfolio legge sites.json
const reg = join(root, 'sites.json');
const pf = join(sitesDir, 'portfolio');
if ((!only || only === 'portfolio') && existsSync(reg) && existsSync(pf)) {
  const data = JSON.parse(readFileSync(reg, 'utf8'));
  // "lab": false = sito online ma fuori dal Lab: non va nel portfolio
  data.sites = data.sites.filter((s) => s.lab !== false);
  mkdirSync(join(pf, 'thumbs'), { recursive: true });
  for (const s of data.sites) {
    // miniatura e anteprima video per il portfolio, prese dal sito stesso
    const thumb = join(sitesDir, s.slug, 'media', 'thumb.jpg');
    const prev = join(sitesDir, s.slug, 'media', 'preview.mp4');
    if (existsSync(thumb)) { copyFileSync(thumb, join(pf, 'thumbs', `${s.slug}.jpg`)); s.thumb = `${s.slug}.jpg`; }
    if (existsSync(prev)) { copyFileSync(prev, join(pf, 'thumbs', `${s.slug}.mp4`)); s.preview = `${s.slug}.mp4`; }
  }
  writeFileSync(join(pf, 'sites.json'), JSON.stringify(data, null, 2));
  console.log('registry -> portfolio/sites.json');
}
