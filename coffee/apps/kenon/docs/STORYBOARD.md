# KENON · THE TIME MACHINE — Storyboard, prompt e produzione

Il 1892 è **verificato** (RESEARCH.md §2): lo storyboard del committente è mantenuto senza modifiche di cronologia;
le scene d'epoca sono ricostruzioni CGI dichiarate.

## 1. Sequenza principale (15,1 s · 6 beat)

| Beat | Scroll del pin hero | Video (s) | Immagine | Overlay |
|---|---|---|---|---|
| 1 · Un orologio antico emerge dall'oscurità | 0–10% | 0–1,5 | orologio d'ottone nel buio | logo, H1 «Il tempo di un caffè, dal 1892.» (svanisce entro il 6%) |
| 2 · Le lancette iniziano a muoversi | 10–22% | 1,5–3,3 | lancette che accelerano, push-in | «Le lancette ripartono» · anno 1892 |
| 3 · La camera attraversa un ambiente storico | 22–40% | 3,3–6 | dissolvenza nel bar fine Ottocento in seppia (ricostruzione) | «Napoli, fine Ottocento» · Ricostruzione CGI |
| 4 · Le immagini si trasformano | 40–58% | 6–8,7 | la seppia si colora, fumo di tostatura | «La storia prende colore» · 1968 |
| 5 · Il passato lascia spazio alla produzione contemporanea | 58–80% | 8,7–12 | tostatrice moderna, chicchi nella vasca | «Arzano, la produzione» · Rappresentazione CGI |
| 6 · Il viaggio termina sul prodotto attuale | 80–100% | 12–15,1 | Karamell + Linea Bar oro su lacca, meccanismo d'ottone | «Inimitabile» · iris-out 90–100% |
Pin: `+=440%` desktop, `+=360%` mobile; fotogrammi su 0–90% del pin, ultimo 10% fermo per l'iris-out.
HUD: `BEAT 0x/06 · t s / 15 s`, rotaia con le tacche dei beat; lancette del quadrante fisso legate allo scroll.

**Fedeltà del prodotto**: il beat 6 è generato con le foto ufficiali come `image_references` e il risultato è fedele
(latta Karamell: K nera, "KARAMELL 100% Arabica", firma "Ricetta originale"; busta oro: K, "Il caffè è la nostra arte
dal 1892"). Per questo il prologo **non** sovrappone un doppione del packshot: il compositing con i **packshot
ufficiali** scontornati avviene nel capitolo V (quadrante a maschera circolare) e nella copertina del portfolio.

### Mobile
Stessa sequenza generata in **9:16** (keyframe verticali, stessi prompt adattati) perché il crop centrale del 16:9
perdeva l'orologio e i due prodotti. Esportata a 600 px, 11 fps, WebP q58 (6,7 MB). Desktop 1280 px, 12 fps, q72 (9,5 MB).

### Epilogo
Seconda sequenza `seq/clock` (primi 3,6 s del clip A, 36 fotogrammi, desktop 1,2 MB / mobile 1,3 MB) scrubbata **al
contrario**: l'orologio si riavvolge. Montata solo quando la sezione è a meno di 2 viewport.

## 2. Keyframe (Higgsfield · `gpt_image_2_6_flare`, quality high, 2k)

Riferimenti caricati con `media_import_url` dal sito ufficiale:
Karamell `dc6ce166-6bd8-42a1-90ac-8ebb20c16684` · Linea Bar oro `b209a475-356b-4c6a-9907-771a114ace28` ·
packshot gruppo `5dd20527-f0e8-4156-8023-f7c4dd01d381` · archivio Bar Vinicolo `4d808c94-cf91-410f-91c4-2b745d1041f2`.

| Key | Job 16:9 | Job 9:16 | Prompt (sintesi; testo completo sotto) |
|---|---|---|---|
| K0 frame iniziale | 7d807d79-a8ea-4b21-a8de-8ed93864ba52 | c3806c06-2b4a-4918-bff0-01f0ee2270f7 | orologio d'ottone del XIX secolo che emerge dal buio |
| K1 | 61bbd62f-223b-440d-8981-a94088bba743 | 50bf89c6-cdec-4760-af8f-d21cbc415436 | bar napoletano fine Ottocento in seppia, ispirato all'archivio (ref) |
| K2 | 7a917827-301a-44c6-b3aa-014d5f83d68c | 0e32b0b7-560e-4539-a898-1b7fa184fab1 | torrefazione contemporanea, chicchi nella vasca |
| K3 frame finale | f457cf79-16b5-4d4f-862c-7e76bc2f8fb9 | b46901ad-a2ec-49e7-83a9-dea3e7f7cf3d | latta Karamell + busta oro esatte dalle foto ufficiali (ref) |
| R-1960 (timeline) | bfa8a77a-3253-4767-9d26-c1d40b5beccf (4:5) | — | bancone anni '60 stile Ektachrome sbiadito |
| R-1968 (timeline) | 4a18ee4f-e336-4141-abbd-8dbadd1c54e7 (4:5) | — | tostatrice a legna, B/N virato seppia |

Prompt completi:
- **K0**: «Photorealistic CGI, cinematic macro still. An antique 19th-century brass clock face slowly emerging from total darkness: cream enamel dial with fine black Roman numerals, ornate blued-steel hands, bevelled antique glass with soft reflections, engraved brass bezel with patina. Single warm tungsten rim light from the upper left, deep black background occupying most of the frame, faint dust particles in the light beam, shallow depth of field, anamorphic film look, subtle film grain. The clock is centered, filling about 55% of the frame height. No text, no logos, no people.»
- **K1**: «Photorealistic CGI reconstruction, cinematic wide shot inside a late-19th-century Neapolitan coffee bar, inspired by the architecture of the storefront in the reference archive photo (dark carved wooden vitrines full of bottles, a glass globe pendant lamp, stone walls). Interior: a long marble counter, antique polished brass coffee apparatus, small porcelain cups, jute coffee sacks in the corner, warm dusty light rays through the door. The whole image is toned in warm sepia monochrome like an albumen print, soft vignette, fine film grain. Slow dolly-in perspective toward the counter. No legible text, no signage letters, no logos, no people.»
- **K2**: «Photorealistic CGI, cinematic shot of a contemporary coffee roastery: a modern stainless steel and matte black drum coffee roaster opening its door, freshly roasted dark-brown coffee beans pouring in a glossy stream into the round cooling tray where a rotating arm stirs them, light smoke and steam rising, backlit by warm amber light against a dark industrial interior with soft cool fill light. Rich natural color, deep blacks, golden highlights, shallow depth of field, anamorphic lens look. No text, no logos, no people.»
- **K3**: «Photorealistic premium product still. The exact gold coffee tin from the first reference photo (same gold metallic tin, same black K shape, same label, same colors, same logo placement) standing next to the exact black and gold coffee bag from the second reference photo (same black bag, same gold K, same label and logo placement), placed slightly right of center on a dark polished black lacquer surface with a soft reflection. Around them a few roasted coffee beans and, softly out of focus in the dark background, the golden glow of an antique brass clock mechanism with gears. Warm low-key studio lighting, golden rim light, deep black background, cinematic, shallow depth of field. Do not add any other text or logos.»
- Le versioni 9:16 usano gli stessi prompt con "vertical frame" e composizione centrata.

## 3. Clip video (Higgsfield · `magi_2`, 1080p, 5 s, `generate_audio: false`, start_image + end_image)

| Clip | Job desktop 16:9 | Job mobile 9:16 | Start → End | Prompt |
|---|---|---|---|---|
| A (beat 1–3) | a4c10d3d-916b-47f3-8e84-5a48c75fb012 | f6914aff-9258-423b-a625-7ae296b44759 | K0 → K1 | l'orologio si illumina, le lancette accelerano, push-in nel quadrante che dissolve nel bar seppia |
| B (beat 3–5) | 01b5cfb8-711e-4e3b-a668-2a2a326c6b8b | ac8fcf32-7ea0-4573-8195-e31299fb3332 | **ultimo fotogramma reale di A** (upload c2f8dfcb… / 81b70f15…) → K2 | dolly avanti nel bar, la seppia si colora, il fumo porta alla torrefazione moderna |
| C (beat 5–6) | ae32148e-74f3-4cb9-8b4a-2256dfbcb6a5 | 8e55278c-1ba7-4663-8ad0-42ff163362f8 | **ultimo fotogramma reale di B** (upload 76f3c2d9… / aef7b096…) → K3 | i chicchi si posano sulla lacca, emergono latta e busta, meccanismo d'ottone sullo sfondo |

Prompt completi (desktop; mobile con "vertical"):
- A: «Photorealistic cinematic CGI. The antique brass clock glows out of total darkness as warm light grows on its bezel. Its blued-steel hands start to move, then sweep faster and faster around the enamel dial. The camera slowly pushes in toward the center of the dial; the glass fills the frame and the dial dissolves softly into a warm sepia late-19th-century coffee bar interior, continuing the same slow forward dolly toward the marble counter. Smooth, elegant, continuous single shot, film grain. No text, no people.»
- B: «Photorealistic cinematic CGI, continuous single shot. Inside the sepia antique coffee bar, the camera keeps gliding slowly forward past the polished brass coffee apparatus; light rays shift, and the image progressively transforms: warm natural color seeps into the sepia tones, the old interior dissolves through drifting roasting smoke into a contemporary roastery where a modern stainless steel drum roaster opens and glossy roasted coffee beans pour into the round cooling tray. Smooth, elegant, motivated camera motion, film grain. No text, no people.»
- C: «Photorealistic cinematic CGI, continuous single shot. Roasted coffee beans swirl in the cooling tray; the camera glides down and across, the roastery lights dim to warm low-key darkness, the beans settle on a polished black lacquer surface and the gold coffee tin and the black-and-gold coffee bag rise into a golden rim light, while an antique brass clock mechanism glows softly out of focus behind them. The packaging stays perfectly still and sharp at the end. Slow, elegant, premium product reveal. No new text, no people.»

Montaggio: `ffmpeg` concat A + B (senza il 1° fotogramma, identico all'ultimo di A) + C (idem) → 15,52 s,
ricampionato a 15,08 s (`setpts`), poi `make-seq.sh`. Nessuno stacco visibile tra le clip.

## 4. Sezioni del sito e intervalli di scroll

| # | Sezione (`id`) | Scroll | Momento |
|---|---|---|---|
| 0 | Prologo (`prologo`) | pin +440% | sequenza 6 beat, HUD, iris-out |
| I | Le origini (`origini`) | ~1,6 vh | archivio Bar Vinicolo a tendina, "1892" gigante in parallasse |
| II | Cronologia (`cronologia`) | pin = larghezza traccia (~5 200 px) | timeline orizzontale, viraggio seppia→colore, giorno→notte |
| III | La famiglia (`famiglia`) | ~2,5 vh | foto ufficiale seppia→colore a tendina, numeri, persone citate, nota generazioni |
| IV | Il metodo (`metodo`) | ~4 vh | 4 tempi con quadrante a lancetta sticky |
| V | Il presente (`presente`) | pin +220% (mobile +160%) | spazzata della lancetta: archivio → packshot ufficiali |
| VI | Le miscele (`collezione`) | ~2–3 vh | catalogo a schede (Bar grani, Cialde & capsule, Casa, Per il bar) + CTA |
| VII | Partner (`partner`) | ~2 vh | B2B, form ufficiale, contatti, fiere 2026 |
| VIII | Epilogo (`finale`) | 1,2 vh | orologio che si riavvolge, CTA finale, nota concept |

## 5. Crediti Higgsfield
- 10 immagini `gpt_image_2_6_flare` high/2k × 2,25 = **22,5**
- 6 clip `magi_2` 5 s × 12,5 = **75**
- Import/upload: 0
- **Totale ≈ 97,5 crediti** (budget 300). Prezzi da `estimate_image_cost` / `estimate_video_cost` (29/11/2026).
  Il saldo dell'account è condiviso con gli altri 9 siti, quindi la differenza di saldo non è attribuibile solo a Kenon.
