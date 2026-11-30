// Serve sites/<slug> da Node (con supporto Range, come Netlify) e lancia scripts/shots.mjs su quel server locale.
// Uso: NODE_PATH=$(npm root -g) node scripts/shots-local.mjs <slug> <cartella-output> [desktop,mobile] ['[["id",0.5],...]']
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';
import { spawn } from 'node:child_process';
const root = resolve(import.meta.dirname, '..');
const [slug, out, vps = 'desktop,mobile', stops] = process.argv.slice(2);
const dir = join(root, 'sites', slug);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
  let f = join(dir, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
  if (!existsSync(f)) { res.writeHead(404); return res.end(); }
  const data = readFileSync(f); const type = MIME[extname(f)] || 'application/octet-stream';
  const range = req.headers.range;
  if (range) { const [s, e] = range.replace('bytes=', '').split('-'); const a = +s, b = e ? +e : data.length - 1;
    res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${a}-${b}/${data.length}`, 'Accept-Ranges': 'bytes', 'Content-Length': b - a + 1 }); return res.end(data.subarray(a, b + 1)); }
  res.writeHead(200, { 'Content-Type': type, 'Content-Length': data.length, 'Accept-Ranges': 'bytes' }); res.end(data);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/`;
const args = [join(root, 'scripts/shots.mjs'), url, out, vps]; if (stops) args.push(stops);
const p = spawn(process.execPath, args, { stdio: 'inherit', env: process.env });
p.on('exit', (c) => { server.close(); process.exit(c); });
