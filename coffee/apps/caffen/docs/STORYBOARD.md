# Caffen — storyboard, prompt, job Higgsfield, crediti

## 1. Sequenza principale "Dal pacchetto alla tazzina" (15,1 s)
Costruita concatenando **4 clip MAGI-2** (4,24 s l'una, 1080p, 25 fps, senza audio) a keyframe condivisi, unite con
dissolvenze di 0,24 s (`ffmpeg xfade`) e accelerate di 1,08× → **15,1 s**. Desktop 16:9 e **mobile 9:16 generato
nativamente** (keyframe verticali con gli stessi prompt: il crop centrale del 16:9 avrebbe tagliato esplosione e
spirale). Fotogrammi: 12 fps → 181 WebP per variante (`public/seq/hero/desktop` 1280×720 q72 = 8,4 MB;
`public/seq/hero/mobile` 720×1280 q56 = 6,9 MB).

| Beat (committente) | Tempo | Frazione sequenza | Keyframe | Overlay nel sito |
|---|---|---|---|---|
| 1. Packaging originale sospeso nello spazio | 0–1,6 s | 0–0,106 | K0 | h1 "THE ARCHITECTURE / OF AROMA", lede, beat 01 Sospensione |
| 2. Avvicinamento cinematografico | 1,6–2,9 s | 0,106–0,19 | K0→K1 | il titolo esce dalle maschere; beat 02 |
| 3. Apertura e scomposizione della confezione | 2,9–4,3 s | 0,19–0,285 | K1 | beat 03 Apertura |
| 4. Esplosione controllata di chicchi | 4,3–7,4 s | 0,285–0,49 | K1→K2 | beat 04 Esplosione |
| 5. Trasformazione in caffè liquido | 7,4–11,6 s | 0,49–0,77 | K2→K3 | beat 05 Trasformazione |
| 6. Espresso perfetto | 11,6–15,1 s | 0,77–1 | K3→K4 | beat 06; poi **compositing**: targa con la foto ufficiale delle confezioni Linea Espresso Bar 1000/3000 g che sale "sul piedistallo" + CTA |

Scroll: sezione `#hero` pinnata per **600% dell'altezza viewport**, `scrub: 0.35`; i primi 84% avanzano i fotogrammi,
l'ultimo 16% tiene l'espresso e anima il compositing del packshot ufficiale (clip-path inset dal basso + quota).
Righello a 6 segmenti in basso: ogni segmento si riempie con il proprio beat.

### Prompt immagini (GPT Image 2.6 Flare, quality high, 2k)
Riferimenti (`image_references`): `f780a28d…` (prod00, pacchetto oro trasparente ufficiale) e `dc2e2b32…`
(goldenbar.jpg ufficiale); K1–K4 usano anche K0 come riferimento di continuità.
- **K0** (16:9 `0e48487e-ec1b-48ea-aa72-6932b617945c` · 9:16 `3b57819e-5c83-4a00-b34b-dc41c2a8a9df`): "Photorealistic CGI
  product photograph. The exact coffee package from the reference photos: the tall gold metallic 1000g bag 'LINEA
  ESPRESSO BAR' by CAFFEN, gold foil with thin red and silver horizontal bands…, red-bordered oval logo with the etched
  Vesuvius… 'Aroma di Napoli dal 1955', '1000g' in a red oval — same label, same colors, same logo placement, nothing
  invented. The package floats perfectly upright… above a low rectangular polished-concrete plinth, in the centre of a
  vast, silent, minimal contemporary architecture gallery: smooth warm-grey board-formed concrete walls…, one tall
  vertical slit of soft daylight… Swiss modernist calm… No added text, no people."
- **K1** (`54b6cb74-a92a-4288-a952-b8a1fca68265` · `1e945380-66f5-48b7-8055-f972d4424995`): "…same gold CAFFEN 'Linea
  Espresso Bar' package… The camera has moved in close… The top of the bag (the silver 'fascia di garanzia' seal) has
  opened and the gold foil walls are unfolding outward in clean flat planes like architectural panels, revealing glossy
  dark-roasted coffee beans that begin to rise…"
- **K2** (`711fe3d3-b6fa-48c6-9c73-ac9bbb167a92` · `aeb46aa7-3678-4178-bd5e-7c68232933ac`): "Controlled explosion frozen
  in time: hundreds of glossy dark-roasted coffee beans suspended… organised into an organic yet geometric formation — a
  perfect hovering sphere-shaped cloud of beans with concentric orbital rings, a few thin fragments of gold foil…"
- **K3** (`39954675-710c-4b7b-9eba-2b225dcad154` · `990b0d9d-9417-40a3-86ce-a49b258de1fd`): "Transformation of matter: the
  floating coffee beans are melting and fusing into liquid coffee — a glossy sculptural ribbon of dark espresso… flows in
  a smooth spiral… toward… a plain white porcelain espresso cup…"
- **K4** (`a8469aeb-6c0b-4af8-8a9a-9ed83cba35c2` · `8113ce8c-290a-45fd-a8ad-16e785755f59`): "Final still: a plain white
  porcelain espresso cup… on the centre of the low concrete plinth, holding a perfect Neapolitan espresso with thick
  hazelnut-coloured tiger-striped crema, a delicate wisp of steam… No logos on the cup…"
Verifica con Read: etichetta, bande, logo ovale, "Aroma di Napoli dal 1955" e "1000g" fedeli; il piccolo bollo
"Espresso Italiano" sul pacchetto è leggermente impreciso nel CGI → per questo il beat finale chiude con la **foto ufficiale**.

### Prompt video (MAGI-2, `start_image` → `end_image`, 4 s, 1080p, audio off)
| Clip | Desktop job | Mobile job | Prompt (sintesi) |
|---|---|---|---|
| A K0→K1 | `5bbbbcf0-6d93-4635-81e0-968ae34fe330` | `6ba42153-213d-4fc4-8c44-589813e645e5` | slow precise linear dolly-in; the silver top seal opens and the gold foil walls unfold outward in clean flat planes; beans begin to rise; label stays sharp |
| B K1→K2 | `fbf227d4-bf6a-4230-b724-1389fbecdc44` | `4d736370-17e6-44be-bd77-1ca34e7cfe95` | controlled explosion: beans burst outward, the foil dissolves into thin gold fragments, beans decelerate into a floating geometric sphere with orbital rings; slow pull back |
| C K2→K3 | `78720a0a-687c-4fb1-bd40-a030f9acb7bf` | `833628e0-bfb4-4d02-b162-b223fbd3269f` | the cloud contracts, beans melt into glossy liquid coffee twisting into a sculptural spiral ribbon flowing into a white cup on the plinth |
| D K3→K4 | `29de0e12-33de-4e8f-b2fd-1b475c55f746` | `b813664e-7db1-428e-aad3-605be36115a4` | the stream settles, the surface calms into a perfect espresso with tiger-striped crema, a wisp of steam; camera glides forward and down |
Le 8 clip sono state generate in parallelo partendo dai keyframe (non dall'ultimo fotogramma reale della clip precedente):
le giunzioni sono state controllate su strisce di fotogrammi e mascherate da dissolvenze di 6 fotogrammi.

### Asset derivati
- `public/media/finale-d.webp` / `finale-m.webp`: ultimo fotogramma reale (1920 / 900 px) per la sezione Finale.
- `public/portfolio/preview.mp4` (8 s, 720 px, 490 KB: sequenza accelerata), `cover.webp/jpg` 900×1125 (crop di K0 9:16),
  `logo.png` (logo ufficiale).

## 2. Sezioni del sito e intervalli di scroll
| # | id | Pin / durata | Regia |
|---|---|---|---|
| 00 | `hero` | pin +600 vh | sequenza 181 fotogrammi, maschere titolo, beat, righello, compositing packshot |
| 01 | `manifesto` | pin +160 vh (≥ 900 px) | finestra clip-path `inset(34% 40%)`→0 con quote L/H in px; acronimo; citazione |
| 02 | `fondamenta` | pin del prospetto, durata = larghezza traccia ×1,1 | traccia orizzontale, 19 pilastri scaleY + testi in salita, linea di terra |
| 03 | `materia` | — (scrub per step, 85%→25%) | pareti tratteggiate xPercent ±101, zoom foto 1,12→1, filo oro |
| 04 | `pianta` | pin +260 vh | draw 0→1, tilt 0→45° + scaleY 1→0,58, lift dei 15 packshot, pan/zoom, legenda attiva |
| 05 | `catalogo` | — | reveal schede clip-path, parallax interno (packshot 10→−6%, piedistallo 4→−2%) |
| 06 | `qualita` | — | titoli in maschera, griglia |
| 07 | `mondo` | — | titoli in maschera, griglia |
| 08 | `cantiere` | — | fili che si tracciano (data-draw) |
| 09 | `finale` | sticky 170 vh | pareti che si richiudono: clip-path 0 → `inset(9% 9% 22% 9%)`, titolo in maschera |

## 3. Crediti Higgsfield
| Voce | Q.tà | Costo unitario | Totale |
|---|---|---|---|
| Keyframe GPT Image 2.6 Flare (2k, high) | 10 | 2,25 | 22,5 |
| Clip MAGI-2 1080p 4 s | 8 | 10 | 80 |
| Scontorni `image_background_remover` (packshot ufficiali) | 14 | 1 | 14 |
| Import media (`media_import_url`) | 15 | 0 | 0 |
| **Totale** | | | **≈ 116,5 crediti** (budget 300) |
Costi unitari verificati con `estimate_image_cost` / `estimate_video_cost`. Il saldo dell'account è condiviso con gli
altri siti in parallelo, quindi la spesa è calcolata per job.
Job scontorni: `64974ea9…` (goldenbar), `e6c5a821…` (espresso italiano), `25254ed2…` (white), `da5679dd…` (small line),
`0d28e6fb…` (blue bar dek), `61c2806f…` (dek casa), `5c551ddc…` (vending), `a940b590…` (green), `c06ff4b0…` (assia),
`41f0161f…` (monorigine), `7b5aaaea…` (eventi), `c9fbd14b…` (lattina), `92b1e49e…` (capsule), `753b6685…` (oggi).
