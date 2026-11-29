# PERICAFF — Storyboard, prompt, job id, crediti

## 1. Sequenza principale (SC. 1, hero pinnata) — 6 beat del committente
Durata girata: **15,6 s** (3 clip MAGI-2 da 5,2 s concatenate). Desktop 16:9 → `public/seq/hero/desktop/` (187 fotogrammi
1280×720 @12 fps, WebP q64, 9,6 MB). Mobile **9:16 generato apposta** (non crop: il crop centrale perdeva sipario e
pack) → `public/seq/hero/mobile/` (125 fotogrammi 600×1066 @8 fps, WebP q60, 5,4 MB — alleggerita da 156 fotogrammi/7,1 MB per il TBT mobile).

| Beat | Contenuto | Clip / fotogrammi | Progresso sequenza | Overlay web |
|---|---|---|---|---|
| 1 | Apertura del sipario | A (0–5,2 s) | 0,00–0,17 | cartello titoli di testa (h1 "Pericaff — Il caffè secondo passione") che si stacca a p≈0,06; ciak "SC. 1 — Ciak 1"; timecode |
| 2 | Strada romana d'epoca | fine A | 0,17–0,36 | sottotitolo 02 a stacco netto |
| 3 | Macchina da caffè in un bar | B (5,2–10,4 s) | 0,36–0,62 | sottotitolo 03 |
| 4 | Preparazione dell'espresso (solo il caffè a colori) | C inizio (stacco di montaggio B→C) | 0,62–0,76 | sottotitolo 04 |
| 5 | Dalla pellicola al presente | C centro: il pack passa dal B/N al colore | 0,76–0,90 | **bande 2.39:1 si aprono** (scaleY 1→0), HUD si spegne |
| 6 | Rivelazione del prodotto originale (Fior di Crema 1 kg) | C fine | 0,90–1,00 | carrellata del cartello con **packshot ufficiale** + CTA scheda/shop (compositing) |

Scroll: pin `end: +=420%`, `scrub: 0.35`; la sequenza arriva a 1 al 94% del pin, l'ultimo 6% tiene il fotogramma finale.
Raccordo B→C: stacco netto voluto (grammatica di montaggio: dal campo medio della macchina al dettaglio dell'erogazione).

## 2. Scene del sito e intervalli di scroll
| SC. | id | Durata scroll (desktop) | Regia |
|---|---|---|---|
| 1 | `#sc1` | 100vh + pin 420% | sequenza 6 beat |
| 2 | `#sc2` | flusso | iris `circle(6%)→75%` da top 95% a top 15%; flashback CGI scrubbato da "top bottom" a "bottom top" |
| 3 | `#sc3` | flusso | crediti in stacco netto, carrellata ±2vw |
| 4 | `#sc4` | flusso | 4 inquadrature con sviluppo B/N→colore (top 60%), carrellata ±4vw |
| 5 | `#sc5` | pin = larghezza traccia − viewport | carrellata orizzontale delle 8 locandine; packshot in parallasse ±9% |
| 6 | `#sc6` | pin 140% + flusso | "Fine primo tempo" → iris 0→80% → stacco → "Secondo tempo · Altogradimento"; provino 9 fotogrammi |
| 7 | `#sc7` | flusso | foto ufficiale sticky che si sviluppa, righe del tabellone a stacco |
| 8 | `#sc8` | flusso | biglietti in carrellate opposte (±1,5vw) |
| 9 | `#sc9` | pin = altezza rullo | titoli di coda che salgono |
Mobile: niente pin su SC. 5 (scroll orizzontale touch con snap), carrellate dimezzate; reduced-motion: nessun pin.

## 3. Keyframe (GPT Image 2.6 Flare · quality high · 2k) — 2,25 crediti cad.
Stile comune: *"Photorealistic cinematic still, 1960s Italian auteur film aesthetic, shot on 35mm black-and-white film stock,
silver-gelatin tonality, deep blacks, soft halation, fine film grain, anamorphic lens … No text, no logos, no people."*

| Idx | Frame | Formato | Job id | Prompt (sintesi) |
|---|---|---|---|---|
| 0 | K0 sipario (frame iniziale) | 16:9 | `e31b9784-9788-45b0-a10d-a3cfd75684c9` | old Roman cinema auditorium, heavy velvet curtain closed, single spotlight, empty seats, projector dust |
| 1 | K1 strada romana | 16:9 | `15891bf1-7827-4e5d-a3ce-8aea7d396cf4` | narrow Roman side street early 1960s, wet sampietrini, shutters, vintage scooter, laundry, corner bar glowing |
| 2 | K2 bar | 16:9 | `4d30605d-5a1b-4500-9da4-94f8b04a0aea` | 1960s Roman espresso bar, chrome lever machine on marble counter, steam, raking window light |
| 3 | K3 espresso | 16:9 | `b79c1374-d2cd-43d1-8b7e-a2d24f66ccfd` | macro portafilter pouring into white cup; selective color: only the coffee in natural color |
| 4 | K5 prodotto (frame finale) | 16:9 | `62844ce3-0fdf-4c77-8a57-2250f88b35e2` | "the exact coffee package from the reference photos — same bag shape, label, colors, illustrations, logo placement": Fior di Crema 1 kg on marble counter, B/N environment, only bag + coffee in color |
| 5–9 | K0, K1, K2, K3, K5 verticali | 9:16 | `67b4df52-79ab-4a9c-8192-7748d52c8dcf`, `9dbac4e9-7c2e-4319-ba45-06143d3e7a96`, `fe8d496b-8faf-490f-a834-b80455dac25b`, `7f9d01fb-05a8-4a7d-84dc-8818ab8cd3b9`, `57a7e43b-7e22-4c41-9517-2b66801a2425` | stessi prompt, "Vertical frame" |
| 10 | Tostatrice a legna (flashback) | 16:9 | `83827e65-6dfe-42e4-ae47-16a3a23c03a2` | antique wood-fired drum roaster, firewood, jute sacks; selective color only on roasted beans |

Riferimenti packaging (upload `media_upload`, `media_import_url` rifiutato dal server di pericaff.com):
`31cfa70c-9cdb-4a25-a510-4ca8848c3a48` (packshot ufficiale Fior di Crema), `d2a6b29f-85b3-4948-9ccf-6a9855ac98d0` (foto ufficiale Fior di Crema su chicchi).
Controllo fedeltà (Read): forma, colore bordeaux, illustrazioni gialle, logo PE-RI Caff e "1000 g" corretti; nessun testo storpiato.
Nota: K5 contiene una figura di barista sfocata, generica e non riconoscibile (generata).

## 4. Clip video (MAGI-2 · 1080p · 5 s · audio off) — 12,5 crediti cad.
| Idx | Clip | Start → End | Job id | Prompt (sintesi) |
|---|---|---|---|---|
| 0 | A desktop | K0 → K1 | `b27ed3e4-5029-433e-880d-3b17a91369eb` | the velvet curtain slowly parts… a Roman cobblestone street is revealed, camera glides forward through the opening |
| 1 | B desktop | K1 → K2 | `09df1cf6-25ea-4cf6-be3c-ef462d487388` | slow dolly down the street, through the open glass door, settling on the chrome lever machine with steam |
| 2 | C desktop | K3 → K5 | `fca6feee-f618-429b-b43e-d07a903798e3` | espresso streams, crema blooms in color; camera pulls back revealing the bag, color spreads onto it "as the scene shifts from old film to the present" |
| 3 | A mobile | K0v → K1v | `4ed52520-1c80-4a4a-81b5-9a58d44877dc` | idem, vertical |
| 4 | B mobile | K1v → K2v | `b0d5b78f-1852-4fd5-852e-c16c60255635` | idem, vertical |
| 5 | C mobile | K3v → K5v | `f168ddb5-0d37-488d-85ca-3c0fd9ab2707` | idem, vertical (camera pulls back and rises) |
| 6 | Flashback tostatrice | start K10 | `86f29839-fe92-4a30-971b-795a7e031a20` | beans keep cascading into the cooling tray, slow lateral dolly; only beans in color |
Montaggio: `ffmpeg concat` A+B+C (crf 16) → `make-seq.sh`. Flashback → `make-media.sh` all-intra 640 px (`public/media/roaster.mp4`, 1,1 MB) per `<ScrubVideo>`.
Il packaging nel video resta fedele; il beat 6 è comunque chiuso in compositing con il **packshot ufficiale** scontornato.

## 5. Asset portfolio
- `public/portfolio/cover.webp` 900×1125: ultimo fotogramma reale della clip C mobile, letterbox nero.
- `public/portfolio/preview.mp4` 8 s, 720 px, 765 KB: sequenza hero desktop accelerata ×1,95.
- `public/portfolio/logo.png`: logo ufficiale 300×300.

## 6. Crediti Higgsfield
| Voce | Q.tà | Costo unitario (quote ufficiale) | Totale |
|---|---|---|---|
| Keyframe GPT Image 2.6 Flare high 2k | 11 | 2,25 | 24,75 |
| Clip MAGI-2 5 s 1080p | 7 | 12,5 | 87,5 |
| **Totale** | | | **112,25 crediti** (budget 300) |
Nessuna generazione ripetuta o scartata. (Il tool `transactions` restituisce un errore di schema: il totale è calcolato dalle quote
`estimate_image_cost`/`estimate_video_cost` per gli stessi parametri.)
