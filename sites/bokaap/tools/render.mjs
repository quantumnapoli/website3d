// Render fuori linea della ripresa, fotogramma per fotogramma, con lo stesso motore della pagina.
// Uso:  node tools/render.mjs <cartella> [--da=0] [--a=384] [--w=1920] [--h=1080] [--passi=3] [--fps=24] [--q=offline]
// Si puo' interrompere e rilanciare: i fotogrammi gia' scritti vengono saltati. Per usare piu' processi, dare
// a ciascuno un intervallo diverso. Montaggio finale: bash tools/video.sh <cartella>
import { createServer } from 'node:http'; import { readFile, mkdir, rename, writeFile } from 'node:fs/promises'; import { existsSync } from 'node:fs'; import { join, resolve } from 'node:path'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url); let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = createRequire('/')('playwright')); }
const [dir, ...r] = process.argv.slice(2), A = { da: 0, a: 384, w: 1920, h: 1080, passi: 3, fps: 24, q: 'offline', ...Object.fromEntries(r.map(x => x.replace(/^--/, '').split('='))) }, root = resolve(import.meta.dirname, '..');
if (!dir) { console.error('manca la cartella di uscita'); process.exit(1); } await mkdir(dir, { recursive: true });
const M = { html: 'text/html', js: 'text/javascript', json: 'application/json', webp: 'image/webp', css: 'text/css' }, srv = createServer(async (q, s) => { try { const f = join(root, decodeURIComponent(q.url.split('?')[0])), b = await readFile(f); s.writeHead(200, { 'content-type': M[f.split('.').pop()] || 'application/octet-stream' }); s.end(b); } catch { s.writeHead(404); s.end(); } });
await new Promise(k => srv.listen(0, '127.0.0.1', k));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 400, height: 300 } }); p.on('pageerror', e => console.error(String(e)));
await p.goto(`http://127.0.0.1:${srv.address().port}/tools/render.html?w=${A.w}&h=${A.h}&q=${A.q}`); await p.waitForFunction('window.__ok||window.__e', null, { timeout: 180000 }); const e = await p.evaluate('window.__e'); if (e) { console.error(e); process.exit(1); }
const nome = i => join(dir, `f_${String(i).padStart(4, '0')}.jpg`); let caldo = false;
for (let i = +A.da; i < +A.a; i++) {
  if (existsSync(nome(i))) { caldo = false; continue; } const t0 = Date.now();
  // dopo un salto la storia temporale va ricostruita con qualche fotogramma di rincorsa
  if (!caldo) { for (let k = Math.min(3, i); k > 0; k--) await p.evaluate(([t, d, z]) => window.__r.frame(t, d, { passi: 1, reset: z }), [(i - k) / A.fps, 1 / A.fps, k === Math.min(3, i)]); if (!i) await p.evaluate(d => window.__r.frame(0, d, { passi: 4, reset: true }), 1 / A.fps); caldo = true; }
  const s = await p.evaluate(async ([t, d, n]) => { const R = window.__r; R.frame(t, d, { passi: n }); const a = new Uint8Array(await (await new Promise(k => R.r.domElement.toBlob(k, 'image/jpeg', .98))).arrayBuffer()); let o = ''; for (let k = 0; k < a.length; k += 32768) o += String.fromCharCode(...a.subarray(k, k + 32768)); return btoa(o); }, [i / A.fps, 1 / A.fps, +A.passi]);
  await writeFile(nome(i) + '.tmp', Buffer.from(s, 'base64')); await rename(nome(i) + '.tmp', nome(i)); console.log(i, Date.now() - t0, 'ms');
}
await b.close(); srv.close();
