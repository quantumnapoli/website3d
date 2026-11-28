import { access, cp, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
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

const output = join(root, 'dist');
await Promise.all(sites.filter(slug => slug !== 'portfolio').map(slug => buildSite(slug, join(output, slug))));

if (sites.includes('portfolio')) {
  const portfolio = join(output, 'portfolio');
  const brandEntries = JSON.parse(await readFile(join(root, 'brands.json'), 'utf8'));
  await buildSite('portfolio', portfolio);
  const cards = await Promise.all(brandEntries.map(async ({ slug, name, concept, color }) => {
    await buildSite(slug, join(portfolio, 'esperienze', slug));
    const href = `esperienze/${slug}/`;
    const media = href + 'media/';
    const cover = await access(join(source, slug, 'media', 'fine.webp')).then(() => true, () => false);
    const preview = await access(join(source, slug, 'media', 'film.mp4')).then(() => true, () => false);
    const artwork = cover
      ? `<a href="${href}" aria-label="Apri l’esperienza ${escapeHtml(name)}"><img src="${media}fine.webp" width="1120" height="840" loading="lazy" decoding="async" alt=""></a>`
      : `<a class="type-cover" href="${href}" aria-label="Apri l’esperienza ${escapeHtml(name)}">${escapeHtml(name)}</a>`;
    const player = preview
      ? `<video hidden muted playsinline preload="none" data-src="${media}film.mp4" aria-hidden="true"></video><button hidden type="button" data-preview>Riproduci anteprima</button>`
      : '';
    return `<li class="card" style="--scene:${color}">
        <figure>${artwork}${player}</figure>
        <div class="card-meta"><h3>${escapeHtml(name)}</h3><a href="${href}" aria-label="Visita il sito dimostrativo ${escapeHtml(name)}">Visita il sito</a>
        <p>${escapeHtml(concept)}</p></div>
      </li>`;
  }));
  const index = join(portfolio, 'index.html');
  await writeFile(index, (await readFile(index, 'utf8')).replace('<!-- CARDS -->', cards.join('\n')));
}

async function buildSite(slug, destination) {
  await rm(destination, { recursive: true, force: true });
  await mkdir(destination, { recursive: true });
  await cp(join(source, slug), destination, { recursive: true });
  await cp(join(root, 'shared'), join(destination, '_shared'), { recursive: true });
  await writeFile(join(destination, 'netlify.toml'), '[build]\npublish = "."\n');
  const index = join(destination, 'index.html');
  const page = await readFile(index, 'utf8');
  if (page.includes('<!-- FILM -->') && await hasFilm(destination)) {
    const poster = '<picture class="hero-poster"><source srcset="media/inizio-mobile.webp" media="(max-width: 660px)" width="540" height="960"><img src="media/inizio.webp" alt="" width="1120" height="630" fetchpriority="high"></picture>';
    const video = '<video class="hero-video" muted playsinline preload="none" tabindex="-1" data-film="media/film.mp4" data-mobile="media/film-mobile.mp4"></video>';
    const still = '<img src="media/fine.webp" alt="" width="1120" height="630" loading="lazy" decoding="async">';
    const integrated = page.replace('<!-- FILM -->', poster + video)
      .replaceAll('data-scene-still></figure>', 'data-scene-still data-mask>' + still + '</figure>');
    await writeFile(index, integrated);
  }
  console.log(`Pronto: ${destination.slice(root.length + 1)}`);
}

async function hasFilm(destination) {
  const required = ['film.mp4', 'film-mobile.mp4', 'inizio.webp', 'inizio-mobile.webp', 'fine.webp'];
  try {
    await Promise.all(required.map(file => access(join(destination, 'media', file))));
    return true;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return false;
  }
}

function escapeHtml(value) {
  return value.replace(/[&<>"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]);
}
