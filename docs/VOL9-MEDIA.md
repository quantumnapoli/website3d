# Vol. 09: come si producono foto e video (per gli agenti regista-video)

Leggi `docs/COLLECTION-VOL9.md` (regole comuni e la scheda dei tuoi siti). Qui c'è il metodo, provato il 27/12/2026.

## Strumenti
Higgsfield via MCP (strumenti differiti: `ToolSearch` con `select:mcp__HiggsField__generate_image_batch,mcp__HiggsField__generate_video_batch,mcp__HiggsField__jobs_wait,mcp__HiggsField__media_upload,mcp__HiggsField__media_confirm`).
- Foto: `model: "muse_image_2_0"`, `resolution: "2k"`, `aspect_ratio` "16:9" (o "9:16", "3:4", "21:9"), `use_case` "product" / "places" / "people_lifestyle" / "edit". 0,25 crediti l'una.
- Video: `model: "muse_video_2_0"`, `mode: "generate"`, `duration`, `aspect_ratio: "16:9"`. **1 credito al secondo.** 1280×720, 24 fps, 2-3 minuti di attesa.
- Riferimenti: `medias: [{"value": "<job_id>", "role": "image_references"}]`. Il `job_id` di una foto già fatta vale come riferimento: non serve caricarla.
- Nessun altro modello, nessun altro servizio a pagamento. Non chiamare gli strumenti che aprono pannelli (`show_generations`, `show_generation_by_ids`): bastano i lotti e `jobs_wait`.
- Se una chiamata va in timeout non rilanciarla alla cieca: controlla prima se il lavoro è partito.
- Il tetto di crediti del tuo gruppo è nel messaggio che ricevi: tieni il conto in `raw/<slug>/crediti.txt` e fermati prima di superarlo. Al massimo **un** rifacimento per video.

## Come scrivere i prompt (in inglese)
Foto: tipo di fotografia, soggetto con materiali precisi, luce (direzione, durezza, colore), sfondo, obiettivo, imperfezioni vere, dove sta il vuoto per il testo, poi «No text, no letters, no logos.»
Posti e persone vissuti, non da catalogo: usura, disordine credibile, pelle vera. Persone adulte di fantasia; bambini solo di spalle o lontani in contesti normali.
- **Modifica allineata** (`=kv`): «Same exact photograph, same camera, same framing, every object in the identical position and pixel-aligned. Only change: …». Funziona molto bene.
- **Stesso prodotto altrove**: riferimento = kv, «the exact <product> from the reference image: same shape, materials, proportions», poi la scena nuova.
- **Monocolore**: «seamless <colour> background of the exact same colour».
Video: «Single continuous shot, one uninterrupted take, locked camera (o il movimento). No cuts, no transitions, no fades. The video opens exactly on the reference image: … » poi l'azione fisica in ordine, velocità costante,
«Same light for the whole clip. Photorealistic. Silent. No text, no letters, no logos, no watermark.»
- Rotazione da trascinare: «rotates exactly one full 360 degree turn around its vertical axis at constant speed and ends in the starting position, camera locked».
- Da scontornare: «on a perfectly uniform pure chroma green (#00FF00) background, no shadow, no green reflections».

## Per ogni sito, in quest'ordine
1. Le chiavi che mancano; guardale prima di farle usare come riferimento. Se una è debole rifalla subito (costa 0,25): da lei dipende tutto.
2. Tutte le altre foto in uno o due lotti. 3. I video. Lancia i lavori di più siti insieme, non uno alla volta.
4. Scarica in `raw/<slug>/<nome>.png|mp4` con i nomi della scheda (`raw/` non va in git).
5. Guarda tutto con Read su provini a griglia (`python3 /tmp/claude-0/s/686941862664/scratchpad/sheet.py out.jpg <colonne> <larghezza> file…`). Scarta e rifai: lettere o loghi, mani sbagliate, prodotto che cambia forma, aria da catalogo finto.
   Coppie allineate: fondi le due foto al 50% e controlla che i bordi coincidano; se c'è uno scarto rigido di pochi pixel correggilo con una traslazione o scala, altrimenti rifai.
6. Video: `scripts/check-video.sh raw/<slug>/x.mp4 raw/<slug>/.check-x` e guarda il provino.
7. Foto finali: `python3 scripts/foto.py <slug>`. Video: `scripts/fotogrammi.sh <slug> raw/<slug>/x.mp4 <nome> 120 <no|0..1>` (per scene intere, dove sul telefono serve il ritaglio verticale, indica il centro del soggetto).
8. Scontorni su verde o bianco: PNG/webp con trasparenza pulita (niente alone verde sui bordi), stesso nome, in `media/`. Per i video su verde: fotogrammi webp con alpha nelle stesse cartelle `g/` e `p/` e `dati.json`.
9. `sites/<slug>/media/thumb.jpg` (900×1125, dal kv o dal kvp) e `sites/<slug>/media/MEDIA.md`: tabella `file | cosa mostra | job_id | allineato a | note per chi impagina (dove sta il soggetto, dove c'è vuoto, colore esatto del fondo in hex)`, più i crediti spesi.

Non toccare HTML, CSS, JS dei siti, né `shared/`, né `sites.json`. Non fare commit. Non cancellare i vecchi file in `media/`: li sostituisce chi sviluppa.
Il computer è condiviso con altri agenti: al massimo due processi ffmpeg insieme.
