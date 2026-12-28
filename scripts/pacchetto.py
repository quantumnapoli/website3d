# Prepara la cartella da pubblicare di un sito: senza README, MEDIA.md e parti del motore che la pagina non carica.
# uso: python3 scripts/pacchetto.py <slug> <cartella-destinazione-nuova> [file da lasciare fuori, relativi al sito…]
import sys, shutil, pathlib, re
slug, dest = sys.argv[1], pathlib.Path(sys.argv[2]); src = pathlib.Path(__file__).resolve().parent.parent / 'sites' / slug
if dest.exists(): sys.exit(f'{dest} esiste già: scegli una cartella nuova')
testi = ''.join(p.read_text(errors='ignore') for p in src.glob('*') if p.suffix in ('.html', '.js', '.css'))
via = {'README.md', 'MEDIA.md', 'node_modules'}
if 'three' not in testi: via |= {'three.module.min.js', 'three-addons', 'immersive', 'prodotto', 'core.js'}
fuori = {src / x for x in sys.argv[3:]}
shutil.copytree(src, dest, ignore=lambda d, n: [x for x in n if x in via or pathlib.Path(d) / x in fuori])
n = [p for p in dest.rglob('*') if p.is_file()]; print(slug, len(n), 'file', round(sum(p.stat().st_size for p in n) / 1e6, 1), 'MB')
