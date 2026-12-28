// Serve in locale un sito che ha funzioni Netlify (sites/<slug>/netlify/functions) con un archivio Blobs di prova.
// uso: node scripts/server-funzioni.mjs <slug> [porta] [cartella-dati]   (prima: npm install dentro sites/<slug>)
// Serve solo per le prove: i dati stanno in una cartella temporanea.
import { createServer } from 'node:http';
import { readFileSync, readdirSync, existsSync, statSync, mkdtempSync } from 'node:fs';
import { join, resolve, extname, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';

const [slug, porta = '4180', dati] = process.argv.slice(2);
if (!slug) throw new Error('uso: node scripts/server-funzioni.mjs <slug> [porta] [cartella-dati]');
const sito = resolve(import.meta.dirname, '..', 'sites', slug);
const { BlobsServer } = await import(pathToFileURL(join(sito, 'node_modules/@netlify/blobs/dist/server.js')));

// l'emulatore controlla l'etag e scrive in due passi: in coda, le scritture diventano atomiche come in produzione
class ArchivioDiProva extends BlobsServer {
  coda = Promise.resolve();
  put(req) { const r = this.coda.then(() => super.put(req)); this.coda = r.catch(() => {}); return r; }
}
const archivio = new ArchivioDiProva({ directory: dati ?? mkdtempSync(join(tmpdir(), 'blobs-')), token: 'prova' });
const { port } = await archivio.start();
const indirizzo = `http://localhost:${port}`;
process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(JSON.stringify({ edgeURL: indirizzo, uncachedEdgeURL: indirizzo, token: 'prova', siteID: 'prova' })).toString('base64');

const dir = join(sito, 'netlify/functions');
const funzioni = await Promise.all(readdirSync(dir).filter((f) => f.endsWith('.mjs')).map((f) => import(pathToFileURL(join(dir, f)))));
const elenco = (v) => [v ?? []].flat();
const combacia = (modello, via) => (modello.endsWith('/*') ? via.startsWith(modello.slice(0, -1)) : modello === via);
const scegli = (via) => funzioni.find((m) => elenco(m.config.path).some((p) => combacia(p, via)) && !elenco(m.config.excludedPath).some((p) => combacia(p, via)));

const TIPI = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp4': 'video/mp4' };

createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const m = scegli(url.pathname);
  if (m) {
    const pezzi = []; for await (const p of req) pezzi.push(p);
    const richiesta = new Request(url, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(pezzi) });
    const r = await m.default(richiesta, { waitUntil: (p) => p.catch((e) => console.error(e)), site: {} });
    res.writeHead(r.status, Object.fromEntries(r.headers));
    return res.end(Buffer.from(await r.arrayBuffer()));
  }
  let f = join(sito, decodeURIComponent(url.pathname));
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
  if (!f.startsWith(sito + sep) || /[/\\](node_modules|netlify)[/\\]/.test(f.slice(sito.length)) || !existsSync(f)) { res.writeHead(404); return res.end('404'); }
  res.writeHead(200, { 'content-type': TIPI[extname(f)] ?? 'application/octet-stream' });
  res.end(readFileSync(f));
}).listen(Number(porta), '127.0.0.1', () => console.log(`${slug} su http://127.0.0.1:${porta}`));
