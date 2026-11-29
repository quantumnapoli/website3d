# Italmoka — scheda di ricerca (FASE 1–2)

Data della ricerca: 29/11/2026. Concept assegnato: **BORN FROM FIRE** (Progetto 05).

## 0. Blocco di accesso al sito ufficiale (documentato)

| Tentativo | Esito |
|---|---|
| `curl https://www.italmoka.com/` | **TLS: certificato scaduto** (`SSL certificate problem: certificate has expired`). Il server presenta un certificato intestato a `webx.aruba.it` (hosting Aruba, nome non corrispondente), scaduto il 28/05/2026. La verifica TLS **non** è stata disattivata (vietato). |
| `curl http://www.italmoka.com/` | Il proxy dell'ambiente accetta solo HTTPS: `Could not resolve host`. |
| Higgsfield `media_import_url` con `https://www.italmoka.com/` e `https://italmoka.com/favicon.ico` | `URL import failed: fetch failed` (request id `71314131-1fcc-43ba-8e7d-1607dbff0e96`, `46ebad55-e033-41fa-ba26-c22575682941`): anche lato server Higgsfield il certificato non è accettato. |
| `web.archive.org`, `facebook.com` | Bloccati dal proxy dell'ambiente (403). |
| `charmenapoli.it` (tutte le varianti di URL) | HTTP 200 ma pagina "Access Denied" (protezione anti-bot): non aggirata. |
| `gnamgnamstyle.it`, `paginegialle.it` | Bloccati dal proxy (403). |
| `instagram.com/<handle>` | Pagine di login generiche: nessun profilo verificabile; non insistito. |
| `beverfood.com` (scheda torrefattore e scheda marchio) | **Raggiungibili** (testo letto integralmente). |

**Strategia adottata**: il contenuto di italmoka.com è stato letto **tramite i risultati del motore di ricerca** (WebSearch), che riportano titoli, URL e brani delle pagine ufficiali. Ogni fatto qui sotto indica l'URL ufficiale citato dal motore di ricerca, con la dicitura *(via risultati di ricerca)*. Le fonti terze sono Beverfood (lettura diretta) e Charme Napoli (via risultati di ricerca).

## 1. Identità

| Voce | Dato | Fonte |
|---|---|---|
| Ragione sociale | Italmoka S.r.l. — P.IVA 00280450636 | Beverfood, scheda torrefattore (lettura diretta) https://www.beverfood.com/torrefazione/italmoka-s-r-l |
| Titolo homepage ufficiale | «CAFFE' NAPOLETANO TOSTATO A LEGNA - ITALMOKA» | http://www.italmoka.com/ (via risultati di ricerca) |
| Sede | Via Tiberio 75/A, 80124 Napoli | Beverfood (diretta); pagina Contatti http://www.italmoka.com/contatti (via ricerca); PagineGialle (via ricerca) |
| Telefono | +39 081 239 47 00 (anche 081 593 16 64) | Beverfood (diretta); Charme Napoli (via ricerca) |
| Fax | discordante: 081 593 17 64 (Beverfood) / 081 239 78 37 (altra fonte) — **non usato nel sito** | Beverfood; risultati di ricerca |
| Email | info@italmoka.com | pagina Contatti ufficiale (via risultati di ricerca) |
| Social | Facebook `facebook.com/italmokacaffenapoli28/` citato da Charme Napoli — **non verificabile** (Facebook bloccato): non linkato. Nessun Instagram trovato. | Charme Napoli (via ricerca) |
| Logo | **Non recuperabile**: sito ufficiale irraggiungibile, Beverfood non pubblica il logo (la sua "screenshot" del sito mostra solo una scritta verde «ITALMOKA S.R.L.» su fondo bianco con una barra viola: dato insufficiente e non verificabile come identità). → Nel concept il nome è **composto in tipografia** (Bodoni Moda), dichiarato nella concept note; il logo ufficiale non è ridisegnato. |
| Font / colori istituzionali | **Non verificabili** (CSS del sito non leggibile). Possibile indizio viola/verde dalla screenshot Beverfood, non usato. → Palette derivata dal concept (brace) e dichiarata come tale. |
| Packaging | **Nessuna foto autentica verificabile** → nessun packaging nel video né nel catalogo; il video chiude sulla tazzina senza marchio; il catalogo mostra i formati (grani, macinato, cialda) con still CGI etichettati «CGI · formato, non packaging ufficiale». |

## 2. Storia (date discordanti — NON uniformate)

| Fatto | Fonte |
|---|---|
| Fondata «alla fine degli anni '20» da **Mario Marra**; prima sede in una piccola strada vicino al mare, a **Mergellina** | Charme Napoli, «Italmoka, la brezza del Golfo spinge ancora il caffè artigianale» https://www.charmenapoli.it/sapori/prodotti-tipici/italmoka-caffe-artigianale-napoletano/ (via ricerca) |
| I figli **Guido e Giuseppe** modernizzano l'azienda mantenendo la tostatura a legna | Charme Napoli (via ricerca) |
| **Alessandro Marra**, terza generazione, guida oggi l'azienda; seleziona i chicchi nel mondo, lavorazione artigianale | Charme Napoli (via ricerca) |
| «dal **1920**» | Charme Napoli, «Aroma di cialde di caffè napoletano. Italmoka dal 1920» https://www.charmenapoli.it/sapori/aroma-cialde-caffe-napoletano-italmoka-dal-1920/ e un post del blog ufficiale (via ricerca) |
| «come facciamo dal **1928**» | blog ufficiale, «L'esperienza di una torrefazione storica fa la differenza», 04/05/2026 http://www.italmoka.com/2026/05/04/lesperienza-di-una-torrefazione-storica-fa-la-differenza.html (via ricerca) |
| Il caffè Italmoka non è prodotto per la grande distribuzione, per garantirne la qualità | Charme Napoli (via ricerca) |
| Una torrefazione storica custodisce equilibri di gusto che la produzione di massa ha perso | blog ufficiale 04/05/2026 (via ricerca, parafrasi) |

**Formula usata nel sito**: «dagli anni Venti» / «fine anni Venti», con nota esplicita nella sezione 03 che riporta la discrepanza 1920 / 1928 / «fine anni Venti».

## 3. Tostatura a legna — VERIFICATA

| Evidenza | Fonte |
|---|---|
| Titolo della homepage: «Caffè napoletano tostato a legna» | http://www.italmoka.com/ (via ricerca) |
| Post «Tostare il caffè a legna è arte antica. Ecco la legna usata» (17/07/2024): a Napoli pochi torrefattori artigiani tostano ancora a legna e Italmoka è tra questi; legni duri che bruciano lenti e costanti → tostatura uniforme; **frassino, quercia, olmo, leccio, faggio**; frassino e quercia bruciano a lungo e lentamente e la corteccia dà un aroma affumicato; olmo e leccio sprigionano calore forte → gusto deciso; faggio usato da sempre; legna **stagionata e conservata** per eliminare l'umidità residua | http://www.italmoka.com/2024/07/17/tostare-il-caffe-a-legna-e-arte-antica.html (via ricerca) |
| «Il caffè tostato a legna è più buono. Ecco perché» (11/10/2023): la legna consente un controllo preciso della cottura | http://www.italmoka.com/2023/10/11/il-caffe-tostato-a-legna-e-piu-buono.html (via ricerca) |
| Altri post: «Napoli è la Culla del Caffè Tostato a Legna» (11/01/2025), «I vantaggi … della tostatura a legna» (04/05/2026), «Storia e metodi di tostatura del caffè. Carbone, gas, legna» (2017) | blog ufficiale (via ricerca) |
| Fonte terza: legna **tagliata con l'accetta**; la famiglia Marra mantiene la tostatura a legna dalla fine degli anni '20 | Charme Napoli (via ricerca) |
| Discrepanza: Charme parla di **tre** tipi di legno, il blog ufficiale ne elenca **cinque** → il sito usa i cinque del blog ufficiale | — |

**Esito**: verificato da fonte ufficiale (via risultati di ricerca) e da fonte terza → valorizzato come elemento distintivo (capitolo 02 «La legna», etichetta «verificato»). Le immagini della legna e della tostatura restano **rappresentazioni CGI**, non foto dell'impianto.

## 4. Prodotti (catalogo autentico)

| Prodotto | Dato | Fonte |
|---|---|---|
| Miscele bar (grani) | **Super Bar** 80% Arabica / 20% Robusta; **Delizia Bar** 70/30; **Special Bar** 60/40 (origini Costa Rica, Colombia, Guatemala, India, Brasile); **Martin Bar** 50/50; **Mokabon** 100% Robusta (India, Brasile). Confezioni **1 kg e 3 kg**. La pagina riporta anche prezzi al kg (20–30 €): **non mostrati** (non verificabili come attuali). | «Miscele caffè da Bar - Arabica e Robusta» http://www.italmoka.com/miscele-caffe-da-bar (via ricerca) |
| Macinato | confezioni da **250 g** (e da 1 kg secondo il titolo della pagina prodotti) | «Prodotti ITALMOKA Cialde, macinato in confezioni da 250gr e da 1 Kg» http://www.italmoka.com/prodotti-italmoka (via ricerca); Beverfood scheda marchio «grani (1-3kg), macinato (250g) e cialde» (diretta) |
| Cialde | circa **7 g**, macinato in filtro di carta biodegradabile; «espresso corposo e dall'aroma equilibrato con la caratteristica tostatura a legna» | «CIALDE - ITALMOKA» http://www.italmoka.com/cialde-italmoka (via ricerca); Charme Napoli (via ricerca). Lo standard ESE 44 mm **non è confermato** dall'azienda: non citato. |
| Miscele personalizzate | il servizio è offerto; **unica condizione: impegno di un consumo minimo garantito** (nessuna cifra) | «Miscele di caffè personalizzate» 20/07/2018 http://www.italmoka.com/2018/07/20/miscele-caffe-personalizzate.html (via ricerca) |
| Origini | Guatemala, Colombia, Costa Rica, Brasile, India; selezione dopo analisi dei campioni; i chicchi riposano nei Paesi d'origine; dall'India solo robusta; macinato e grani per bar, ristoranti e alberghi; miscele per macchine a cialde di casa/ufficio | «Produzione caffè di alta qualità tostato a legna» http://www.italmoka.com/produzione-caffe-di-alta-qualita (via ricerca) |
| Pagina «Fantasie ITALMOKA» | ricette (irish coffee, shakerato…): non usata | http://www.italmoka.com/fantasie-italmoka (via ricerca) |
| eBay | Charme (articolo datato) cita vendita su eBay: **non verificata** né linkata | Charme Napoli (via ricerca) |

## 5. B2B / B2C e canali commerciali reali

- **B2B (horeca)**: miscele bar in grani 1/3 kg, macinato per bar, ristoranti e alberghi; miscele personalizzate con consumo minimo garantito.
- **B2C**: macinato 250 g, cialde.
- **Canali usati nel sito**: telefono 081 239 47 00, email info@italmoka.com, indirizzo Via Tiberio 75/A (link Google Maps di ricerca), pagine del sito ufficiale (`http://` perché l'HTTPS ha il certificato scaduto). Nessuno shop online verificato → nessun link d'acquisto. Nessun form, nessuna raccolta dati.

## 6. Cosa NON è verificabile

Logo ufficiale e varianti; font e colori istituzionali; packaging e foto prodotto; fotografie/video dell'azienda e dell'impianto; profili social ufficiali; prezzi attuali; data di fondazione esatta (1920 vs 1928); numero di tipi di legna (3 vs 5); quantità minima per le miscele personalizzate; attualità dei post più vecchi (2016–2018).

## 7. Materiale scaricato

`raw/coffee/italmoka/pages/` (Beverfood HTML, pagine "Access Denied" di Charme), `raw/coffee/italmoka/img/bever-screenshot.jpg` (screenshot Beverfood del sito, non usato), `raw/coffee/italmoka/gen/` e `vid/` (asset generati).
