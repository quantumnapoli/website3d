// Scarica da TMDB i 5000 film più votati (con locandina) in italiano e le loro locandine.
// Uscita: tools/cache/films-raw.json + tools/cache/posters/<tmdbId>.jpg. Poi: python3 tools/build_atlas.py
//
// Uso (dalla cartella del sito):
//   TMDB_TOKEN=<token v4 di lettura> node tools/build-data.mjs [--count=5000]
// Nell'ambiente cloud il token può essere iniettato dal proxy: allora TMDB_TOKEN può mancare.
//
// Requisiti di rete: api.themoviedb.org, image.tmdb.org.
import { mkdirSync, existsSync, writeFileSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
const COUNT = Number(args.count || 5000);
const site = resolve(import.meta.dirname, '..');
const cache = join(site, 'tools', 'cache');
const posters = join(cache, 'posters');
mkdirSync(posters, { recursive: true });

const API = 'https://api.themoviedb.org/3';
const headers = { accept: 'application/json', Authorization: `Bearer ${process.env.TMDB_TOKEN || 'iniettato-dal-proxy'}` };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function api(path, params = {}) {
  const url = new URL(API + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(url, { headers });
    if (res.status === 429) { await sleep(1000 * (attempt + 1)); continue; }
    if (!res.ok) throw new Error(`${res.status} ${url.pathname}: ${await res.text()}`);
    return res.json();
  }
  throw new Error('troppi tentativi: ' + url);
}

const genres = (await api('/genre/movie/list', { language: 'it-IT' })).genres;
console.log('generi:', genres.length);

const films = [];
const seen = new Set();
for (let page = 1; films.length < COUNT && page <= 500; page++) {
  const d = await api('/discover/movie', {
    language: 'it-IT', sort_by: 'vote_count.desc', include_adult: 'false', include_video: 'false', page,
  });
  for (const m of d.results) {
    if (!m.poster_path || seen.has(m.id)) continue;
    seen.add(m.id);
    films.push({
      id: m.id, title: m.title, original_title: m.original_title, overview: m.overview,
      release_date: m.release_date, genre_ids: m.genre_ids, vote_average: m.vote_average,
      vote_count: m.vote_count, popularity: m.popularity, poster_path: m.poster_path,
    });
    if (films.length >= COUNT) break;
  }
  if (page % 25 === 0) console.log('pagina', page, 'film', films.length);
}
console.log('film raccolti:', films.length);
writeFileSync(join(cache, 'films-raw.json'), JSON.stringify({ fetched: new Date().toISOString(), genres, films }));

// locandine w185 (bastano per l'atlante basso e per la cache a 128x192)
let done = 0, fail = 0;
const queue = films.filter((f) => !existsSync(join(posters, `${f.id}.jpg`)));
async function worker() {
  while (queue.length) {
    const f = queue.shift();
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch(`https://image.tmdb.org/t/p/w185${f.poster_path}`);
        if (!res.ok) throw new Error(res.status);
        await writeFile(join(posters, `${f.id}.jpg`), Buffer.from(await res.arrayBuffer()));
        break;
      } catch (e) { if (attempt === 2) { fail++; console.warn('locandina mancante', f.id, e.message); } else await sleep(500); }
    }
    if (++done % 250 === 0) console.log('locandine', done, '/', films.length);
  }
}
await Promise.all(Array.from({ length: 12 }, worker));
console.log('fatto. locandine scaricate:', done - fail, 'fallite:', fail);
