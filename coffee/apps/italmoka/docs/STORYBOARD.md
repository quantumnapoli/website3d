# Italmoka — Storyboard «Born from Fire»

## A. Sequenza principale (video CGI, 14,8 s) — 6 beat del committente

Montaggio: 3 clip MAGI-2 da 5,2 s per orientamento, generate **in parallelo** a keyframe condivisi (A: K0→K1, B: K1→K2,
C: K2→K3), unite con `xfade` di 0,4 s (stesso keyframe al taglio → raccordo invisibile) + `fade in` dal nero di 1 s
(beat 1 = oscurità assoluta). Desktop 16:9 e mobile 9:16 generati separatamente con gli stessi prompt (il crop centrale del
16:9 perdeva tamburo e tazzina).

| Beat | Tempo | Progresso scroll | Immagine | Didascalia sul sito |
|---|---|---|---|---|
| 1 Oscurità assoluta | 0–1,0 s | 0–0,07 | nero (fade-in) | titolo h1 «Nato dal fuoco» + «I · Prima, il buio.» |
| 2 Una scintilla | 1–3 s | 0,10–0,22 | scintilla che cade sul ceppo spaccato | «II · Poi una scintilla.» |
| 3 Le braci illuminano i chicchi | 3–5 s | 0,22–0,40 | le braci rivelano il mucchio di chicchi verdi | «III · Le braci svegliano il chicco verde.» |
| 4 Attraverso la tostatura | 5–9,6 s | 0,40–0,61 | camera nel tamburo di ghisa, chicchi verdi→cannella | «IV · Dentro la tostatura.» |
| 5 I chicchi scuriscono | 9,6–12 s | 0,61–0,80 | chicchi bruni, fumo, la luce si apre | «V · Il chicco scurisce, lentamente.» |
| 6 Il prodotto emerge dalla luce | 12–14,8 s | 0,80–1 | tazzina senza marchio tra chicchi scuri | «VI · E il caffè emerge dalla luce.» + chiusa «Dagli anni Venti…» |

Nota packaging: nessuna foto autentica disponibile (RESEARCH §0) → il beat 6 chiude sulla **tazzina senza marchio**, non
su una confezione. Nessun compositing di packshot.

### Keyframe (GPT Image 2.6 Flare, `quality: high`, `resolution: 2k`) — 2,25 crediti ciascuno
| Id | Job id | Formato | Prompt (sintesi fedele) |
|---|---|---|---|
| K0-d | 837b54fb-e823-4106-9467-7559494d632d | 16:9 | Absolute darkness, 97% black; a single tiny incandescent orange spark at center, hairline ember trails, faint smoke; edge of a split hardwood log barely visible; photoreal CGI macro, only spark light 2000K; no text/logos/people |
| K1-d | a0f9b82f-92cd-46f9-b602-267daadded23 | 16:9 | Macro: heap of raw green coffee beans on dark cast iron above glowing hardwood embers; orange-red under-light rims each bean; sparks, smoke, deep black |
| K2-d | 0e370f52-4c34-48f3-909f-206a7cb4d4d7 | 16:9 | Camera inside an old riveted cast-iron roasting drum over a wood fire; beans tumbling, yellow→cinnamon→light brown; flames through perforated wall; sparks, smoke, warm metal reflections |
| K3-d | 6e3bee48-c2cb-4c99-a57b-8cd725853b7e | 16:9 | Plain white espresso cup without logo, thick hazelnut crema, emerging from black into a warm golden halo, dark glossy beans, smoke, embers; 85% black |
| K0-m…K3-m | c6993912-1e12-4cf8-9b2e-4f0bc423dfba · 3659aa50-ba0f-48c1-ae8b-06a7ae9a674d · 55bbbc82-cef3-4d7e-9205-2ab14a3be935 · b504a55a-7302-41c6-8a48-45ca1e185190 | 9:16 | stessi prompt, composizione verticale |

Frame iniziale = K0 (nero/scintilla); frame finale = K3 (tazzina). File in `raw/coffee/italmoka/gen/`.

### Clip video (MAGI-2, 1080p, 5 s, `generate_audio: false`, start_image + end_image) — 12,5 crediti ciascuna
| Clip | Job id | Start → End | Prompt video |
|---|---|---|---|
| A-d | 9727b5b9-ef8c-401a-b8ae-9d5ff3da1cc6 | K0-d → K1-d | Absolute darkness. A single tiny spark ignites and drifts down onto split hardwood; embers slowly bloom, their orange light gradually revealing a heap of raw green coffee beans on cast iron. Slow steady macro push-in, sparks rising, smoke. |
| B-d | c9e6c5fe-433c-4549-bd57-ee15823c4a25 | K1-d → K2-d | Slow continuous move forward through heat shimmer and smoke into a riveted cast-iron roasting drum over a wood fire; beans start tumbling, colour shifts green→yellow→cinnamon; flames through perforations. |
| C-d | f1976cbe-d929-4d26-9c3e-40b48d0fdde6 | K2-d → K3-d | The camera glides through tumbling beans as they darken to deep glossy brown; smoke parts, a warm golden light blooms; out of the light a plain white espresso cup with crema emerges among dark beans. |
| A-m / B-m / C-m | a1e8f718-ac03-40d7-8203-33ec54f37dc1 · f403580b-8fb8-4e94-9058-27fa0fcfc8a8 · 61a0a3ce-d7e5-44cd-aea6-1b35a7922af1 | K*-m | stessi prompt, «vertical frame» |

### Ottimizzazione
- `fire-d.mp4` / `fire-m.mp4` (14,8 s) → `bash scripts/make-seq.sh italmoka … fire desktop 12 1280` → **178 fotogrammi
  1280×720, 7,7 MB**; mobile `QUALITY=60 … fire mobile 10 720` → **148 fotogrammi 720×1280, 6,4 MB**.
- `public/seq/fire/{desktop,mobile}/` + manifest + poster.
- Anteprima portfolio: 8 s da 2,5 s → `public/portfolio/preview.mp4` (684 KB).

## B. Still di sezione (GPT Image 2.6 Flare, 2k high, 2,25 crediti ciascuno)
| Uso | Job id | Formato | Prompt (sintesi) |
|---|---|---|---|
| 02 Legna (torcia) | 55d4ed4c-3fc5-4970-b959-d249c42b0932 | 16:9 | Stack of seasoned hardwood logs split by axe (oak, ash, beech, elm, holm oak), bark and rings, lit only by a nearby wood fire, deep black |
| 03 Storia (texture) | b02b0bfc-6a32-4241-9b53-bb551ce5ba31 | 16:9 | Extreme macro of hardwood embers, glowing coals, white ash, sparks |
| 04 Tostatura (pan) | e23e73f3-73e5-4c54-a624-d1ef2473b0f0 | 21:9 | Single line of beans on black slate, gradient raw green → very dark glossy; raking fire light (ritagliata a striscia 2688×550) |
| 05 Grani | a2d04fe7-a3d2-4563-979b-9c7d3c901ef6 | 4:5 | Handful of roasted beans on cast iron, ember rim light, no packaging |
| 05 Macinato | 15cd600f-bb76-43c5-a7e1-7d225dd34de5 | 4:5 | Mound of fresh moka grind on cast iron, ember rim light, no packaging |
| 05 Cialda | 4ea9658e-719c-43a0-bef5-09dc4fe43eb2 | 4:5 | Single plain unbranded paper-filter espresso pod on cast iron, no printing |
| 07 Finale | = K3-d / K3-m | — | tazzina |

## C. Crediti Higgsfield
| Voce | Quantità | Crediti |
|---|---|---|
| Keyframe GPT Image 2.6 Flare 2k high | 8 × 2,25 | 18 |
| Still di sezione | 6 × 2,25 | 13,5 |
| Clip MAGI-2 1080p 5 s | 6 × 12,5 | 75 |
| **Totale** | | **106,5** (budget ≤ 300) |
Tentativi `media_import_url` falliti (italmoka.com): 0 crediti. Nessuna generazione ripetuta.

## D. Sezioni del sito e intervalli di scroll
| # | id | Sezione | Scroll | Momento |
|---|---|---|---|---|
| 01 | `brace` | La scintilla (hero) | pin +430% desktop / +330% mobile, scrub 0.35 | sequenza 6 beat, bagliore, fade to black |
| 02 | `legna` | La legna (verificato) | pin +200% desktop; mobile senza pin, top 65% → bottom 35% | torcia radiale, 5 legni che si accendono, note |
| 03 | `casa` | Tre generazioni | scorrimento libero; miccia `scaleY` scrub | Mario → Guido e Giuseppe → Alessandro Marra; nota date |
| 04 | `tostatura` | Dal verde al bruno | pin ≈ pan×1,4 + 100vh (mobile ×2,2) | pan orizzontale + viraggio colore + fasi + origini |
| 05 | `miscele` | Miscele e formati | libero | selettore 5 miscele bar, 3 formati, CTA dopo il catalogo |
| 06 | `contatti` | Per il tuo locale | libero | 3 percorsi (horeca, su misura, casa/ufficio) + contatti reali |
| 07 | `finale` | Nato dal fuoco | sticky 175vh | iride di luce, braci, titolo, CTA forte |
