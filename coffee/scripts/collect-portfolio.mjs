// Raccoglie gli asset di ogni sito per la homepage portfolio.
// Da apps/<slug>/public/portfolio/{cover.webp, preview.mp4, logo.(svg|png|webp)} → apps/portfolio/public/brands/<slug>/
// e scrive apps/portfolio/data/brands.json (registro + metadati in apps/portfolio/data/meta.json + asset trovati).
import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

const root = resolve(import.meta.dirname, '..');
const reg = JSON.parse(readFileSync(join(root, 'sites.json'), 'utf8'));
const pf = join(root, 'apps', 'portfolio');
const metaFile = join(pf, 'data', 'meta.json');
const meta = existsSync(metaFile) ? JSON.parse(readFileSync(metaFile, 'utf8')) : {};
mkdirSync(join(pf, 'data'), { recursive: true });
const out = [];
for (const s of reg.sites) {
  const src = join(root, 'apps', s.slug, 'public', 'portfolio');
  const dst = join(pf, 'public', 'brands', s.slug);
  mkdirSync(dst, { recursive: true });
  const found = {};
  if (existsSync(src)) {
    for (const f of readdirSync(src)) {
      copyFileSync(join(src, f), join(dst, f));
      if (/^cover\.(webp|jpg|png)$/.test(f)) found.cover = `/brands/${s.slug}/${f}`;
      if (/^preview\.mp4$/.test(f)) found.preview = `/brands/${s.slug}/${f}`;
      if (/^logo\.(svg|png|webp)$/.test(f)) found.logo = `/brands/${s.slug}/${f}`;
      if (/^preview-poster\.(webp|jpg)$/.test(f)) found.poster = `/brands/${s.slug}/${f}`;
    }
    // miniatura leggera (360 px) per il muro della hero e l'indice: la copertina piena resta per le card
    if (found.cover) {
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', join(dst, found.cover.split('/').pop()), '-vf', 'scale=360:-2', '-quality', '70', join(dst, 'thumb.webp')]);
      found.thumb = `/brands/${s.slug}/thumb.webp`;
    }
  }
  out.push({ n: s.n, slug: s.slug, name: s.name, concept: s.concept, url: s.url, official: s.official, ...meta[s.slug], ...found });
  console.log(`${s.slug.padEnd(12)} cover:${found.cover ? '✓' : '✗'} preview:${found.preview ? '✓' : '✗'} logo:${found.logo ? '✓' : '✗'}`);
}
writeFileSync(join(pf, 'data', 'brands.json'), JSON.stringify(out, null, 2));
