import { cp, mkdir, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const root = import.meta.dirname;
const source = join(root, 'sites');
const available = (await readdir(source, { withFileTypes: true }))
  .filter(entry => entry.isDirectory())
  .map(entry => entry.name)
  .sort();
const requested = process.argv.slice(2);
const sites = requested.length ? [...new Set(requested)] : available;
for (const slug of sites) {
  if (!available.includes(slug)) throw new Error(`Sito sconosciuto: ${slug}`);
  if (!(await stat(join(source, slug, 'index.html'))).isFile()) {
    throw new Error(`Homepage mancante: ${slug}`);
  }
}

await Promise.all(sites.map(async slug => {
  const destination = join(root, 'dist', slug);
  await rm(destination, { recursive: true, force: true });
  await mkdir(destination, { recursive: true });
  await cp(join(source, slug), destination, { recursive: true });
  await cp(join(root, 'shared'), join(destination, '_shared'), { recursive: true });
  await writeFile(join(destination, 'netlify.toml'), '[build]\npublish = "."\n');
  console.log(`Pronto: coffee/dist/${slug}`);
}));
