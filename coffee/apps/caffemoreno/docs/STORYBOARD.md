# Caffè Moreno · Napoli Energy — Storyboard e produzione video

## Sequenza principale (15,0 s) — 6 beat del committente

| Beat | Tempo video | Progresso sequenza | Immagine | Didascalia |
|---|---|---|---|---|
| 1 Una goccia di espresso cade nel buio | 0–1,8 s | 0–0,12 | goccia rim-lit rosso su nero | "Una goccia nel buio" |
| 2 Il liquido genera un'onda | 1,8–5,4 s | 0,12–0,36 | splash/onda a corona | "L'onda" |
| 3 L'onda si trasforma in un vortice | 5,4–8 s | 0,36–0,53 | l'onda ruota e sale | "Il vortice" |
| 4 Il vortice assume la silhouette del Vesuvio | 8–10,2 s | 0,53–0,68 | montagna di espresso con colonna a spirale | "Vesuvio" |
| 5 La camera attraversa il caffè | 10,2–12,7 s | 0,68–0,85 | tunnel/vortice di liquido | "Dentro il caffè" |
| 6 Appare il packaging originale | 12,7–15 s | 0,85–1 | latta Top Espresso in un anello di espresso + **compositing packshot ufficiale** | "Top Espresso" |

Il packaging generato (keyframe K3 con la foto ufficiale come `image_references`) è risultato fedele (wordmark, "TOP ESPRESSO", tazzina,
skyline, claim). Per sicurezza il beat 6 chiude comunque con il **packshot ufficiale** scontornato che sale sopra l'ultimo fotogramma
oscurato, su una lama rossa diagonale (timeline 0,885–1).

## Sito — sezioni e intervalli di scroll

| # | Sezione | Scroll | Regia |
|---|---|---|---|
| 01 | `#top` Hero | pin +600% (mobile +520%), scrub 0,35 | frame 0→1 su 0–0,88 timeline; titolo esplode 0–0,1; 6 didascalie; compositing 0,885–1 |
| 02 | `#napoli` Identità | libero | marquee velocity, split diagonale che si apre, parole a raffica, contatori |
| 03 | `#storia` | libero, scrub 0,5 | 6 bande che entrano da lati alterni (xPercent ±55, rotate ±3) e si sovrappongono |
| 04 | `#energia` | pin +240% (mobile +190%) | wipe rosso 0,06–0,36, lettere esplodono 0,14–0,36, copy 0,34–0,58, wipe blu 0,72–0,94 |
| 05 | `#processo` | libero (aside sticky) | step che sbattono da destra, parallax chicchi, contatori capacità |
| 06 | `#catalogo` | pin = larghezza traccia, scrub 0,6 | traslazione orizzontale, skewX da velocità, drag mouse→scroll, chip per linea |
| 07 | `#cultura` | libero, scrub | maschera circle 16%→75%, video vortice scrubbato all-intra |
| 08 | `#horeca` | scrub 0,5 | metà B2C/B2B che si urtano; contatti; export 60 |
| 09 | `#finale` | libero | marquee incrociati, packshot ufficiale, CTA, concept-note |

## Prompt immagini (gpt_image_2_6_flare · high · 2k)

Comuni: *photorealistic CGI, hard saturated crimson red rim light (#CC1421), faint cobalt blue kicker, deep black background, film grain, high contrast, no text, no logos, no people*.

| Id | Formato | Prompt (sintesi) | Job id |
|---|---|---|---|
| K0 | 16:9 | single glossy drop of dark espresso falling through absolute black void, crema sheen… | 4d4f0777-fa71-4f5b-84fc-f9e50a62beba |
| K1 | 16:9 | drop hits a dark pool: powerful curling wave of liquid coffee, golden crema edges, droplets… | 4bafeb57-9929-420d-b764-87e65f609c1b |
| K2 | 16:9 | spiral vortex of liquid espresso rises from a coffee sea and solidifies into the silhouette of Mount Vesuvius (twin profile with Monte Somma)… | 3cdf5724-ea10-44dd-9ffd-ac3838320060 |
| K3 | 16:9 | **image_references = foto ufficiale latta** · "the exact red coffee tin from the reference photo (same lettering, TOP ESPRESSO, cup illustration, Naples skyline, IL VERO ESPRESSO NAPOLETANO)… ring of swirling espresso… do not change or add any text" | a52a8302-49f9-46b3-94fc-3bcc819369b7 |
| K0–K3 | 9:16 | stessi prompt in verticale | 7d5f4bcb-ecc9-4a6d-b8f7-0b65e26cbc82 · d5c53030-3b4e-43b7-b23c-35456744d4f9 · 00160aaf-4f69-4c31-8dba-6101a312e5d9 · 481b2442-7c16-41b9-af7c-a11f282ead79 |
| street | 16:9 | narrow street in historic Naples at night, wet basalt paving, red neon/cold blue, scooter light trails, no people/text, no postcard | db84b9f4-61fb-49d8-8511-e17a11e4baa5 |
| pour | 4:5 | espresso pouring from portafilter into white cup, tiger-striped crema, red/blue light | 6983a4f0-665b-4ff1-a535-71fed3de19f6 |
| beans | 16:9 | dark roasted beans tumbling through black void, motion blur, red/blue light | e367f1fb-6021-4dac-bdc8-a6f13e7b117b |

Riferimenti caricati (media_upload): latta Top Espresso `21c8c7b8-cb2b-46b5-bcf3-cd6fb9841dd5`, busta Gran Miscela Bar `be4b3f10-0eed-4e6f-9cb0-4fe03aba2489`.

Frame iniziale = K0 (`public/seq/hero/{desktop,mobile}/poster.webp`); frame finale = K3 (tin) + compositing.

## Prompt video (magi_2 · 1080p · 5 s · audio off · start_image + end_image)

| Clip | Start → End | Prompt (sintesi) | Job 16:9 | Job 9:16 |
|---|---|---|---|---|
| A | K0 → K1 | the drop falls and splashes into a dark still pool; impact rises into a curling wave; slow tilt down | fe3b76b5-b0a0-4d17-82b6-8e71997ec04b | 2789492d-d2bf-45ac-a435-373764a264e6 |
| B | K1 → K2 | the wave twists into a spinning vortex that rises and grows into a mountain of espresso shaped like Vesuvius; camera pulls back | 021b493d-86b0-496f-b84d-6ecfd262c231 | 999e8887-1771-4863-82e9-8c144d1136df |
| C | K2 → K3 | camera flies forward and plunges through the swirling coffee, bursts out in black space and settles on the red tin; label unchanged | 5d1a2f24-be68-43e2-b01a-e96bc93bff58 | d7b32d1b-eaf8-47fa-acc7-2b10e1ca8661 |

Montaggio: le tre clip sono state generate in parallelo a keyframe condivisi; le giunte (ultimo fotogramma di A ≈ K1, di B ≈ K2) sono state
controllate a confronto e unite con `xfade` da 0,3 s → 15,0 s (`raw/coffee/caffemoreno/video/hero-{d,m}.mp4`).
Mobile: **sequenza 9:16 generata nativamente** (il crop centrale del 16:9 tagliava goccia e onda).

## Ottimizzazione

- `make-seq.sh caffemoreno hero-d.mp4 hero desktop 12 1280` → 180 fotogrammi 1280×720, 8,7 MB.
- `QUALITY=66 make-seq.sh … hero mobile 10 720` → 150 fotogrammi 720×1280, 6,4 MB.
- `make-media.sh`: napoli-notte (1600), chicchi (1600), estrazione (800×1000), vortice.mp4 (all-intra, 2,6 s da clip C, 572 KB), preview portfolio (620 KB).
- Packshot ufficiali scontornati (PIL, flood-fill per i fondi bianchi) → `public/products/*.webp` (22–56 KB).

## Crediti Higgsfield

| Voce | Quantità | Costo unitario | Totale |
|---|---|---|---|
| gpt_image_2_6_flare high 2k | 11 | 2,25 | 24,75 |
| magi_2 1080p 5 s | 6 | 12,5 | 75 |
| **Totale** | | | **99,75 crediti** (budget 300) |

Nessuna generazione ripetuta o scartata. (Il saldo dell'account è condiviso con gli altri siti in parallelo: il totale è calcolato dai costi unitari quotati da `estimate_*_cost`.)
