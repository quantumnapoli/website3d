# BrasCafè — Storyboard, prompt e produzione (Higgsfield)

> ## Revisione del 30/11/2026 — hero: video MAGI-2 da 10 s scelto dal committente; finale: piano sequenza MiniMax H3
> **Hero «filiera».** Il montaggio di clip concatenate è sostituito da **un unico video MAGI-2 da 10 s** (job `e6fe823f-a4f8-43b0-bac9-daa927664deb`, 1080p 16:9, muto, 25 fps)
> prodotto dal committente su Higgsfield: piantagione → ciliegia → chicco verde → tostatura → macinatura → espresso. Sorgente: `raw/coffee/brascafe/h3/magi-user-10s.mp4`.
> - Desktop: 150 fotogrammi WebP 1280×720 a 15 fps (4,0 MB) in `public/seq/hero-magi/desktop/`.
> - Mobile: **ritaglio centrale 9:16** dello stesso video (720×1278, 3,2 MB), perché esiste solo la versione orizzontale.
> - Beat tornati a 6 (testi in `lib/content.ts`), tempi riallineati ai 10 s; pin più lungo (620 % desktop, 520 % mobile); la «luce che si scalda» accompagna la tostatura.
> - Anteprima portfolio: `preview.mp4` = 8 s dal video (×1,25); copertina = chicco verde dentro la ciliegia aperta + logo.
>
> **Finale «espresso».** La sequenza con tazzina sovrapposta è sostituita da un piano sequenza **MiniMax H3** da 8 s, partito dal keyframe K4 (media `3825d05f-…` / `c43471b6-…`),
> job scelti `f7061773-78bb-4591-bd2f-6de5cb22d7ac` (16:9) e `a776bc82-032e-49ee-8580-5b390dae2525` (9:16); 120 fotogrammi a 15 fps in `public/seq/tazzina-h3/`.
>
> **Storico di questa revisione.** Un primo hero MiniMax H3 (job `e09982e0…` desktop, `ad5e6168…` mobile; piantagione → ramo → ciliegie) è stato pubblicato e poi sostituito dal video MAGI-2 sopra.
> In tutto sono state generate 8 clip MiniMax H3 (128 crediti, oltre il budget indicato dal committente per un solo video). Le cartelle hanno nomi nuovi di proposito:
> `/seq/*` ha cache di 7 giorni e con i vecchi nomi i visitatori già passati vedevano i fotogrammi precedenti.
> Le sezioni qui sotto (§1 e seguenti) descrivono il metodo originale, mantenute come storico.

## 1. Sequenza principale «filiera» — 6 beat (storyboard del committente)

| Beat | Contenuto | Clip | Tempo nella sequenza | Overlay sincronizzato (progresso pin) |
|---|---|---|---|---|
| 1 | Alba su una piantagione (rappresentazione) | A | 0 – 2,0 s | «01 Alba sulla piantagione» + nota botanica |
| 2 | Avvicinamento a una pianta di caffè | A | 2,0 – 4 s | «02 La pianta» |
| 3 | Macro di una ciliegia | B | 4 – 6 s | «03 La ciliegia» |
| 4 | Rivelazione del chicco (ciliegia che si apre, due semi nel pergamino) | B→C | 6 – 8 s | «04 Il chicco» |
| 5 | Trasformazione attraverso la tostatura (i semi cadono nel tamburo e scuriscono) | C | 8 – 11,5 s | «05 La tostatura», luce che si scalda |
| 6 | Preparazione dell'espresso nella tazzina ufficiale | D | 11,5 – 14,8 s | «06 La tazzina» → il fotogramma si chiude in un «seme», entra il marchio + CTA |

Metodo: 4 clip MAGI-2 concatenate. Desktop: **concatenamento reale** (start di ogni clip = ultimo fotogramma reale della
precedente, estratto con ffmpeg e caricato con `media_upload`). Mobile 9:16: A e B concatenate; C e D generate in parallelo
dai keyframe verticali condivisi (per i tempi di coda) e unite con dissolvenza di 3 fotogrammi.
Montaggio: concat → accelerazione ×0,88 (16,9 s → ~14,8 s) → `make-seq.sh` (WebP).

### Keyframe (GPT Image 2.6 Flare, 2,25 crediti l'uno)
| Id | Job id 16:9 | Job id 9:16 | Prompt (sintesi; testo completo nel job) |
|---|---|---|---|
| K0 alba | `9c744f4c-ff0e-413b-b2bc-ccb9236b913a` | `a802794a-2d80-424d-a7c2-72536921648c` | «Photorealistic cinematic nature-documentary frame, ARRI Alexa 65, 35mm. Dawn over a coffee plantation on steep rolling tropical hills: rows of glossy dark-green coffee shrubs… low mist… sun rising… a few red coffee cherries… No people, no buildings, no text, no logos» |
| K1 pianta | `cf631b28-d296-4bc6-ae3a-dc7f5e626ab8` | `ab198926-8faa-4af4-b676-a1d041bfc278` | «100mm macro… a single coffee plant branch (Coffea arabica) heavy with clusters of glossy ripe crimson and some still-green cherries… dew… backlit by golden dawn sun… bokeh of misty rows» |
| K2 ciliegia/chicco | `7f52101b-76ba-4221-bc56-403c2e1fdfc9` | `117411da-b595-450d-8f1e-57a6aaa027a4` | «Extreme macro… one ripe crimson coffee cherry… skin split open to reveal the two pale ivory-green coffee seeds… thin translucent parchment… mucilage… dew» |
| K3 tostatura | `2ba9abd3-0fd9-4fd4-9f0f-0afe30764b19` | `3529676e-9a3a-4a22-9616-180f4e1bb765` | «Inside a traditional stainless-steel drum coffee roaster… beans tumbling mid-air… gradient of roast from pale green to chestnut brown… wisps of smoke… brushed steel paddles» |
| K4 espresso (frame finale) | `71ca6446-a47b-4e37-81a2-5363fd30cbd9` | `8f3a2588-1470-40c2-981f-1eb71b40e0ba` | «Espresso being made: two glossy streams… into **the exact white porcelain espresso cup from the reference photo (same shape, same logo band 'Bras cafè' exactly as in the reference)**… walnut counter… warm side light» + ref tazzina ufficiale |

Frame iniziale = K0 (poster `public/seq/filiera/{desktop,mobile}/poster.webp`); frame finale = K4 (anche `public/media/finale*.webp`).

### Clip MAGI-2 (4 s, 10 crediti l'una)
| Clip | Job id | Start → End | Prompt video (sintesi) | Esito |
|---|---|---|---|---|
| A 16:9 | `2e16d751-d9e4-4a5c-b430-048a1b69dc17` | K0 → K1 | «slow, smooth, motivated camera move… glides forward and down into the rows… approaching a single branch… mist drifting… sun flaring… continuous single take» | ok, continua |
| A 9:16 (1ª) | `237c5a97-5940-48be-9f9f-fed8937f9d88` | K0m → K1m | idem verticale | **scartata**: stacco netto a 1,5 s |
| A 9:16 (2ª) | `92213c34-3973-4b11-b32c-d4199869da37` | K0m → K1m | «ONE continuous uninterrupted camera move with no cuts… dollies forward through the leaves» | ok (passaggio tra le foglie) |
| B 16:9 | `f8c0b527-f472-47db-a4e1-763a556ca3ea` | ultimo frame A (`3f4820af-…`) → K2 | «pushes in on the cluster… a single crimson cherry fills the frame… skin gently splits open revealing the two pale seeds» | ok (morph breve a 2,4 s) |
| B 9:16 | `9053c287-6f1e-4439-9f81-fe0d1cdaa512` | ultimo frame A-m (`164a3c4b-…`) → K2m | idem verticale | ok |
| C 16:9 | `75cb1ac7-dfbf-46d4-8ee6-6ff3109d8a51` | ultimo frame B (`f49ce562-…`) → K3 | «the seeds slip free and become raw green beans falling in slow motion… daylight turning into the amber glow of fire… tumble into a rotating stainless-steel drum… progressively darken» | ok, transizione continua |
| C 9:16 | `4437cfad-c7ba-44ca-ad13-88fbb05018cf` | K2m → K3m | idem verticale | ok (unita a B-m con dissolvenza 0,16 s) |
| D 16:9 | `da9a6921-0e79-47d1-8b01-24f65771729c` | ultimo frame C (`f633e490-…`) → K4 | «roasted beans swirl… smoke and amber light dissolve into a dark warm espresso bar: two streams pour into a white cup with a small dark logo band… golden crema» | ok, logo della tazzina fedele nel finale |
| D 9:16 | `d4e96fc5-9fe9-4c29-9557-6004ff5c6ee9` | K3m → K4m | idem verticale | ok (dissolvenza 0,16 s con C-m) |

Sequenza secondaria «espresso» (finale `#contatti`): ricavata dalla clip D (desktop e verticale), scrubbata mentre
l'immagine cresce da un'ellisse-seme; montata solo quando il finale è vicino (IntersectionObserver).

### Still per il sito (GPT Image 2.6 Flare)
| Uso | Job id | Prompt (sintesi) |
|---|---|---|
| Doppio binario I · fiore | `535465c3-c5bd-4d17-a780-540e09ca02e2` | «botanical macro… white star-shaped coffee blossoms… dew… dawn backlight» |
| Doppio binario II · essiccazione | `45f7d331-0e64-4d10-ae1c-19379890d0d4` | «from above: harvested ripe red coffee cherries spread to dry on a raised mesh drying bed» |
| Doppio binario III · pergamino | `cb1f9db9-f94f-4d23-b0eb-41ba99133216` | «parchment coffee and hulled raw green beans spilling from a plain undyed jute sack (no print, no text)» |
| Stabilimento · foglia (passaggio di luce) | `dfc9bef8-f4c8-4b62-a7fe-6dceee41f034` | «waxy coffee leaf with fine veins, dew drops, warm dawn light» |
| Doppio binario IV · tostatura | `3f55b3a9-3dea-4c11-a5b2-1ff768f25a83` | «roasted chestnut beans next to raw pale-green beans on dark stone» |

## 2. Sezioni del sito e intervalli di scroll (desktop; mobile tra parentesi)

| # | Sezione | Pin / scrub | Intervallo | Coreografia |
|---|---|---|---|---|
| 1 | `#pianta` hero | pin `+=460%` (`+=380%`), scrub 0.4 | 0 → 88% = fotogrammi 0→fine; 88→100% fermo | intro sfuma (0,012–0,07), 6 didascalie ai beat, gradazione calda in tostatura, clip-path → «seme» (90–99%), firma + CTA (93%) |
| 2 | `#ciliegia` doppio binario | scrub per riga (top 88% → top 30%) | 4 righe | ellisse organica che si apre (CGI) / inset fotografico (documento), nodo-foglia, stelo SVG disegnato (top 65% → bottom 70%) |
| 3 | `#chicco` | trigger/scrub | contatore 30, semi d'origine, foto in ellisse con parallax, stelo cronologia | |
| 4 | `#tostatura` | pin `+=230%` (`+=170%`), scrub 0.5 | 0,08–0,5 foglia → fessura; 0,34–0,72 cucitura di luce; 0,5–0,84 acciaio a scatti (`steps(12)`); 0,76 titolo | poi contatori `steps(28)`, wipe fasi `steps(10)` |
| 5 | `#tazzina` | scrub | pelle calda che si apre (top bottom → top 20%), packshot lungo la scala, Flip ai filtri | |
| 6 | `#brascafe` | scrub | foto in arco che si apre, stelo dei 4 passi | |
| 7 | `#private-label` | scrub | foto in ellisse, icone disegnate | |
| 8 | `#contatti` | scrub (top bottom → bottom bottom) | sequenza «espresso» + ellisse che cresce + titolo parola per parola | |

## 3. Crediti spesi (stima dai listini restituiti da Higgsfield)
- 15 immagini × 2,25 = **33,75**
- 9 clip MAGI-2 × 10 = **90** (inclusa la clip verticale scartata)
- **Totale ≈ 123,75 crediti** (budget 300).

## 4. Asset finali
| Asset | File | Specifiche |
|---|---|---|
| Sequenza principale desktop | `public/seq/filiera/desktop/` | 147 fotogrammi WebP 1280×720, 10 fps, q66, 9,8 MB, 14,7 s |
| Sequenza principale mobile (9:16 dedicata) | `public/seq/filiera/mobile/` | 131 fotogrammi WebP 600×1066, 9 fps, q52, 6,1 MB, 14,6 s |
| Sequenza «espresso» (finale) | `public/seq/espresso/{desktop,mobile}/` | 42 fotogrammi 1280×720 (2,5 MB) / 720×1280 (2,0 MB), caricata solo vicino al finale |
| Anteprima portfolio | `public/portfolio/preview.mp4` | 7,7 s (sequenza ×1,9), 720 px, 0,9 MB |
| Copertina portfolio | `public/portfolio/cover.webp` / `.jpg` | 900×1125 da K2 verticale + logo ufficiale |
| Sorgenti montate | `raw/coffee/brascafe/vid/filiera-{d,m}.mp4` | 1920×1080 e 1080×1920, 25 fps |
