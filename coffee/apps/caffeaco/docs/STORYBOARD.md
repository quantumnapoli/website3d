# Caffè ACO — The Coffee Voyage · storyboard e produzione

## Sequenza principale (15 s, 6 beat del committente)
Montaggio: 4 clip MAGI-2 da 4,24 s a keyframe condivisi (clip n termina sul keyframe da cui parte la n+1), unite con dissolvenze
di 0,5 s (`xfade`, "dissolvenze in nebbia") e tagliate a 15,0 s → `raw/coffee/caffeaco/gen/voyage-h.mp4` (16:9) e `voyage-v.mp4` (9:16).

| Beat | Tempo | Immagine | Didascalia (citazione ufficiale) |
|---|---|---|---|
| 1 Alba sul porto di Genova | 0–2,5 s | nebbia, gru, Lanterna, bitta con cima | "Il mare, la città e il suo porto…" |
| 2 Una nave attraversa | 2,5–4 s | scafo d'acciaio che scorre, pallet di sacchi di iuta | "…l'arrivo delle navi da mondi lontani…" |
| 3 La camera segue un sacco | 4–7 s | push-in sui sacchi, si passa la porta | "…i sacchi di iuta con dentro il caffè a chicchi…" |
| 4 Verso la lavorazione | 7–9 s | sacco aperto sul banco, luce blu → ambra, tostatrice sfocata | "…i chicchi duri e verdi, tramite il calore e il costante movimento…" |
| 5 Macro dei chicchi | 9–12 s | chicchi tostati nella vasca di raffreddamento | "…diventassero più grandi, marroni, leggeri, friabili." |
| 6 Preparazione dell'espresso | 12–15 s | espresso con crema nella tazzina decorata (dal design delle tazzine ACO ufficiali) | "Si emozionava ogni volta che il caffè scendeva dalla macchina espresso." |
| Chiusura (compositing) | ultimo 16 % del pin | packshot ufficiali Bar / Extrabar / 100% Arabica salgono sull'ultimo fotogramma | "Approdo · Ovada" |

Frame iniziale: `public/seq/voyage/desktop/poster.webp` (= K0). Frame finale: K4 + compositing dei pack ufficiali.

## Mappa dello scroll
| Sezione | id | Scroll | Regia |
|---|---|---|---|
| 00 Partenza | `#partenza` | pin 650 vh, scrub 0.35 | sequenza 0→84 % del pin; titolo in dissolvenza 2–9 %; nebbia 0–44 %; grading freddo→caldo 38–63 %; 6 didascalie a slot di 14 %; veil + pack 80–100 % |
| 01 Diario di bordo | `#diario` | pin = larghezza traccia − viewport | traccia e rotta traslano insieme; rotta disegnata 0→100 %; prua sul tracciato; leg che si accendono all'80 % del viewport; parallasse delle foto |
| 02 Torrefazione | `#torrefazione` | pin 180 vh (140 mobile) | `--warm` 0→1; clip-path fessura→pieno; termometro 5600→3200 K; titolo a 45 % |
| 03 Manifesto di carico | `#carico` | flusso + oblò sticky | titolo a parole; oblò ruota −8°→8°; collo attivo = quello al 60 % del viewport; manifesto filtrabile |
| 04 Mondo Bar | `#bar` | flusso | collage a 3 velocità (8/26/44 %); servizi in ingresso |
| 05 Con il tuo logo | `#marchio` | flusso | titolo in carrellata ±30 %; reveal circolare |
| 06 Approdo | `#approdo` | flusso | foto ufficiale espresso in zoom-out; citazione parola per parola; dock contatti |

## Riferimenti caricati (media_import_url)
| Media id | Origine |
|---|---|
| d2f3820d-5e1c-413b-a763-429ebddc6a19 | tazzine ACO su chicchi (foto ufficiale `796b08_a1b9c5…`) |
| aea0ad49-bf1a-4195-9b72-d99ee3ba61e9 | sacco di iuta con chicchi (`796b08_f12329…`) |
| 792c0f46-6a25-4b45-861e-e7bf30025700 | Miscela Bar su sacchi (`796b08_77a069…`) — importato, non usato |
| 99dc24a3-1078-44c7-b32f-3134e2dbda8b | vasca di raffreddamento (`796b08_33b05a…`) |
| abee4e59-3bbd-44d3-b45f-9730e053b44d | packshot Extrabar su bianco (`796b08_d1a040…`) |

## Keyframe — `gpt_image_2_6_flare`, quality high, 2k (2,25 crediti l'uno)
Prompt comune di stile: "Photoreal documentary film still … 35mm anamorphic … muted marine palette … film grain. No people, no text, no logos".

| K | Job 16:9 | Job 9:16 | Prompt (sintesi fedele) | Riferimenti |
|---|---|---|---|---|
| K0 | 322dfd6f-d397-4291-9763-0f27710cd0a0 | 4a600c56-c874-4deb-97e3-d03741301125 | Dawn over the old commercial port of Genoa, thick low sea fog, silhouettes of harbour cranes and stacked containers, Lanterna lighthouse faint on its promontory, cold blue-grey light with thin warm sunrise line; foreground wet cast-iron mooring bollard with hemp rope | — / K0 16:9 |
| K1 | 26fed499-411a-4356-9b9d-a1f44c67adf3 | ace2e5a9-2775-480e-bece-332c1366ed93 | Dark weathered steel hull of a large cargo ship glides across the frame close to the quay; wooden pallet of burlap jute coffee sacks beaded with dew, coiled rope; no readable stencils | iuta ufficiale / K1 |
| K2 | 88c3e32d-b00a-4954-8035-9fb72b07b27a | 00114834-c89b-4f73-8a9d-7424bbfba6ae | Single burlap sack opened with green beans on a worn workbench inside a small artisan roastery; light from cold blue doorway to warm amber; roaster drum out of focus | iuta ufficiale / K2 |
| K3 | d40560ee-a9c7-43d5-a77a-1a7f9a920bb2 | 4908e880-c453-4639-bb47-8af5f29f1b57 | Macro of freshly roasted beans swirling in a perforated steel cooling tray with rotating arm, warm steam, amber bokeh | vasca ufficiale / K3 |
| K4 | 41766466-af03-48e8-a4d2-dac81ddfb698 | afab8785-1985-477b-b398-874d3cd0e425 | The exact white porcelain cup with brown coffee-plant illustration from the reference, on a steel drip tray; espresso with hazelnut crema pours from the portafilter | tazzine ufficiali / K4 + tazzine |

Controllo con Read: nessun testo storpiato; tazzina fedele al decoro ufficiale (foglie e fiori marroni); nessuna persona.

## Clip video — `magi_2`, 1080p, 4 s, `generate_audio: false` (10 crediti l'una)
| Clip | Job 16:9 | Job 9:16 | start → end | Prompt (sintesi) |
|---|---|---|---|---|
| A | cb1baeb2-d78d-4f94-af71-1419f4302360 | ab7e569c-ddd3-4fe3-add9-162ce01381c4 | K0 → K1 | dolly laterale sulla banchina; la nave entra da sinistra e passa vicina; la camera si ferma sul pallet di sacchi |
| B | 02681ced-2e4e-4ca4-b31a-758e1424dcaa | 7a1be9d0-11ed-4eba-8a63-ba950cd3fed5 | K1 → K2 | push-in e follow di un sacco attraverso la porta di una piccola torrefazione; luce blu → ambra |
| C | f2f15f0e-39a6-4720-9dcd-c8138a43ce09 | 563baae0-ce9f-46f8-b211-99469cac668c | K2 → K3 | la camera scende nel sacco di crudo e prosegue nella vasca con chicchi tostati |
| D | 9269bf54-c49c-4a65-81a9-0f85bb7fb7c4 | 194fd44e-316a-4cd2-9dab-6f204970e617 | K3 → K4 | dai chicchi alla macchina espresso: estrazione nella tazzina decorata, push-in lento |

Mobile: sequenza verticale nativa 9:16 (stessi prompt, keyframe ricomposti) perché il crop centrale del 16:9 perdeva la nave e la
tazzina. Ottimizzazione: `make-seq.sh caffeaco voyage-h.mp4 voyage desktop 12 1280` (180 fotogrammi, 11 MB) e
`QUALITY=50 make-seq.sh caffeaco voyage-v.mp4 voyage mobile 10 600` (150 fotogrammi, 6,9 MB).

## Altri asset
- Scontorno Extrabar: `remove_background` job e2b62ddd-40e5-443e-937f-4c727965759c (packshot ufficiale, nessuna alterazione del pack).
- Still CGI nel diario: K1 16:9 (`public/media/cgi-quay.webp`, etichettato "CGI · rappresentazione del ricordo").
- Portfolio: `cover.webp` (K1 9:16 + logo ufficiale), `preview.mp4` (primi 8 s della sequenza, 604 KB), `logo.png` (logo ufficiale 2025).

## Crediti Higgsfield
| Voce | Q.tà | Unitario | Totale |
|---|---|---|---|
| Keyframe GPT Image 2.6 Flare high 2k | 10 | 2,25 | 22,5 |
| Clip MAGI-2 4 s 1080p | 8 | 10 | 80 |
| Remove background (1 immagine) | 1 | — (non quotabile; ≤ 1 credito stimato) | ≤ 1 |
| **Totale** | | | **≈ 103,5 crediti** (budget 300) |
Nessuna generazione ripetuta o scartata.
