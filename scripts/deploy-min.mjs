#!/usr/bin/env node
// Copia di pubblicazione compressa di un sito: il sorgente leggibile resta in sites/<slug>/,
// su Netlify va solo la copia in .deploy/<slug>/ (JS e CSS minificati, HTML senza commenti,
// niente file di lavoro come README.md ed EFFECTS.md).
//
// Uso:   node scripts/deploy-min.mjs <slug>
// Poi:   pubblicare la cartella .deploy/<slug>/ (il comando di deploy va lanciato da lì dentro).
//
// La minificazione rende il codice difficile da leggere e riusare, non impossibile da copiare:
// tutto ciò che il browser esegue resta scaricabile.

import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const slug = process.argv[2];
if (!slug) { console.error('uso: node scripts/deploy-min.mjs <slug>'); process.exit(1); }
const src = join(ROOT, 'sites', slug);
const out = join(ROOT, '.deploy', slug);
if (!existsSync(join(src, 'index.html'))) { console.error(`sites/${slug}/index.html non esiste`); process.exit(1); }

// 1. copia pulita, senza file di lavoro
const SKIP = (name) => name.startsWith('.') || name.endsWith('.md');
rmSync(out, { recursive: true, force: true });
cpSync(src, out, { recursive: true, filter: (p) => p === src || !SKIP(p.split(/[\\/]/).pop()) });

// 2. elenco dei file da comprimere (i .min.* sono già compressi)
const files = [];
(function walk(d) {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(m?js|css)$/.test(n) && !/\.min\./.test(n)) files.push(p);
  }
})(out);

// 3. esbuild file per file, senza bundle: import, importmap e percorsi restano identici.
//    Le note di licenza delle librerie (/*! … */, @license) restano.
const before = files.reduce((s, f) => s + statSync(f).size, 0);
if (files.length) {
  execFileSync('npx', ['-y', 'esbuild@0.24.2', ...files.map((f) => relative(out, f)),
    '--minify', '--legal-comments=inline', '--log-level=warning',
    `--outdir=${out}`, `--outbase=${out}`, '--allow-overwrite'], { cwd: out, stdio: 'inherit' });
}
const after = files.reduce((s, f) => s + statSync(f).size, 0);

// 4. HTML: via i commenti e gli a capo con rientro (gli spazi tra le parole restano; <pre> intatto)
let htmlB = 0, htmlA = 0;
for (const f of readdirSync(out).filter((n) => n.endsWith('.html')).map((n) => join(out, n))) {
  const s = readFileSync(f, 'utf8');
  htmlB += s.length;
  const parts = s.split(/(<pre[\s\S]*?<\/pre>|<textarea[\s\S]*?<\/textarea>)/i);
  const min = parts.map((p, i) => (i % 2 ? p : p.replace(/<!--(?!\[)[\s\S]*?-->/g, '').replace(/\n\s+/g, '\n').replace(/\n{2,}/g, '\n'))).join('');
  htmlA += min.length;
  writeFileSync(f, min);
}

const kb = (n) => `${(n / 1024).toFixed(0)} KB`;
console.log(`.deploy/${slug}: ${files.length} file JS/CSS ${kb(before)} → ${kb(after)}, HTML ${kb(htmlB)} → ${kb(htmlA)}`);
