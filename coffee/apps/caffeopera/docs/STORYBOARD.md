# Caffè OPERA — storyboard, prompt e produzione Higgsfield

## Video principale "Scultura liquida" (15,5 s) — 6 beat del committente

| Beat | Contenuto | Tempo nel video | Progresso sequenza | Overlay nel sito |
|---|---|---|---|---|
| I | Goccia sospesa nel cono di luce sopra il piedistallo | 0–2 s | 0.00–0.13 | "I. Goccia sospesa" |
| II | La goccia si espande | 2–4 s | 0.13–0.27 | "II. Espansione" |
| III | Il liquido crea forme scultoree (nastro/corona) | 4–6 s | 0.27–0.40 | "III. Forme scultoree" |
| IV | La camera attraversa la scultura (tunnel ambrato) | 6–10 s | 0.40–0.64 | "IV. Attraversamento" |
| V | La materia si ricompone sul piedistallo | 10–13 s | 0.64–0.84 | "V. Ricomposizione" |
| VI | Appare il prodotto originale: cialda Leonardo Qualità Oro | 13–15,5 s | 0.84–1.00 | "VI. L'opera originale" + card con **packshot ufficiale** (compositing) |

Montaggio: 3 clip MAGI-2 concatenate a fotogrammi condivisi (clip B parte dall'ultimo fotogramma reale di A, clip C dall'ultimo di B),
`ffmpeg concat` togliendo il primo fotogramma duplicato di B e C → 15,52 s, nessuno stacco.
Packaging nel beat VI: verificato fotogramma per fotogramma (logo, "più di un caffè, un'opera d'arte!", fascia argento "LEONARDO Qualità Oro"
fedeli). Per non spacciare la CGI per foto, al beat VI entra comunque una card con la **fotografia ufficiale** della cialda ("L'originale").

Mobile: **versione 9:16 dedicata** (stessi prompt con keyframe verticali), non crop, perché la scultura verticale e il piedistallo
si perdevano nel crop centrale del 16:9.

## Sezioni del sito e intervalli di scroll
| Sezione | Scroll | Animazione |
|---|---|---|
| Sala I `#ingresso` | pin `+=520%` (scrub 0.45) | 0–14%: cornice → schermo intero (clip-path inset + traslazione della scena); 10–90%: fotogrammi 0→185; beat I–VI; 90–100%: card originale |
| Sala II `#manifesto` | flusso | parole accese da `--p` (top 82% → bottom 42%); spirale: clip circle 8%→150% + parallax |
| Varco `#varco` | pin `+=160%` | dolly-in sulla porta (scala fino a coprire lo schermo), clip-path della sala buia sincronizzato alla porta |
| Sala III `#maestri` | pin = larghezza traccia | traslazione orizzontale di 5 piedistalli; per ciascuno `--k` 1→0 tra left 78% e center 52% (luce, prodotto, ombra, didascalia) + parallax `--px` |
| Sala IV `#materia` | flusso | colonne con clip-path dal basso; vetrina inset 12/18% → 0; video tazzina scrubbato (top 85% → bottom 25%) |
| Sala V `#collezione` | flusso | allestimento a gruppi (batch), filtri |
| Sala VI `#family` | flusso | 270 punti accesi da `--p` (top 80% → bottom 45%); zoom lento della foto |
| Sala VII `#visita` | flusso | rivelazione banco informazioni |
| Sala VIII `#uscita` | flusso, scrub | cono di luce, logo, motto, CTA |

## Riferimenti caricati su Higgsfield (`media_import_url`)
- `f94f23b5-dc85-456f-9ba1-9a9279244fcf` — cialda Leonardo 6000×5500 (static.wixstatic.com/media/87e009_a5e13d…)
- `153ca0d4-bf28-4367-8f27-ea5a1a4cf298` — cialda Leonardo frontale 800×1000 (87e009_faee6e…)
- `0ce91925-565c-4de5-83cd-83b427ea082e` — logo PNG (importato, non usato in generazione)

## Keyframe — `gpt_image_2_6_flare`, quality high, 2k (2,25 crediti l'uno)
| # | Job id | Formato | Prompt (sintesi; testo completo nella chiamata) |
|---|---|---|---|
| K0 | `c5958210-e5b2-4737-b90f-610f4bb06989` | 16:9 | "Photorealistic CGI, contemporary art museum interior: vast empty white gallery room… single cone of soft gallery light… white cube plinth… floating motionless: one single perfect drop of dark espresso… golden-amber crema highlight… frozen in time like an artwork… No text, no logos, no people." |
| K1 | `9f080f3c-eb24-4fbc-9642-865d0f35ccab` | 16:9 | "…the drop of espresso has expanded into a large frozen liquid sculpture: an elegant swirling ribbon and crown of glossy dark espresso with translucent amber and golden crema edges…" |
| K2 | `aac5c003-1f5e-43d5-8a59-d7b424ca6b39` | 16:9 | "Photorealistic CGI macro, camera inside a frozen liquid sculpture of espresso: curving translucent walls… organic tunnel… opening reveals the bright white gallery…" |
| K3 | `194c3d9f-85b7-4600-9a64-d09f6bb42115` | 16:9 | refs K-Leonardo: "the exact coffee pod package from the reference photos (black and silver glossy single-serve ESE pod sachet, same label, same colors, same 'caffè OPERA' logo placement, 'LEONARDO Qualità Oro'…) displayed alone on top of a minimal white cube plinth… presented like a precious artwork…" |
| K4–K7 | `13b91e61-efbe-4bed-8be4-fdb0dff45578`, `851bee22-5da6-4e96-9880-0d01a9dc007b`, `75dc2ddb-4bc0-4adf-9aeb-3b7da07e47c3`, `eeb298e5-b49b-4d47-9470-cef1785b8eb0` | 9:16 | stessi 4 prompt in versione verticale |
| K8 | `e98c4abc-e726-432b-8e9f-936f05a72a07` | 16:9 | corridoio di museo con varco su sala buia e faro su piedistallo vuoto (Varco) |
| K9 | `c32a4359-7376-4b2a-92d9-c8b9a425fa2d` | 3:4 | piedistallo vuoto sotto faro (studio, non usato: piedistalli realizzati in CSS) |
| K10 | `f43c4e42-1f7e-4f6d-8f4f-c3dac26ba113` | 16:9 | chicchi tostati a spirale su pietra bianca, faro zenitale (Sala II) |

Frame iniziale = K0 (desktop) / K4 (mobile); frame finale = K3 / K7 (packaging verificato: testo e logo fedeli, nessun testo inventato).

## Clip video — `magi_2`, 1080p, `generate_audio: false` (2,5 crediti/s)
| Clip | Job id | Formato | Start → End | Prompt (sintesi) |
|---|---|---|---|---|
| A desktop | `8d2de2f6-d2ea-459d-98ce-94cab430cd58` | 16:9, 5 s | K0 → K1 | "…single drop of espresso hangs motionless… then slowly begins to expand… swirls into an elegant floating sculpture… Very slow, solemn, controlled motion… very slow steady dolly-in…" |
| A mobile | `c94282fa-f107-4b84-b174-e4c583405d59` | 9:16, 5 s | K4 → K5 | idem verticale |
| B desktop | `91e7a44e-810b-4466-a7bd-3e3ee766c403` | 16:9, 5 s | ultimo fotogramma A (media `21dc51a7-…`) → K2 | "…the camera glides slowly and steadily forward… passes right into the sculpture… translucent organic tunnel… no cuts, no shake" |
| B mobile | `bc3c1b1b-42a3-42a8-ad57-27e5c81e41ce` | 9:16, 5 s | ultimo fotogramma A mobile (`74ccbf0b-…`) → K6 | idem |
| C desktop | `f036a0fb-ee89-445b-ad33-d8b979dcade5` | 16:9, 5 s | ultimo fotogramma B (`e40ca72e-…`) → K3 | "…camera emerges… the flowing coffee matter gently contracts, gathers and recomposes itself, condensing downward onto the white plinth… resolves into the black and silver coffee pod package…" |
| C mobile | `58276db2-86d3-431d-84a8-5aae45efdaf0` | 9:16, 5 s | ultimo fotogramma B mobile (`b8bbd740-…`) → K7 | idem |
| Tazzina | `9698c83e-1dad-4dce-b3b8-6593347b539d` | 16:9, 6 s | text-to-video | "…small white porcelain espresso cup… on a matte white stone plinth under a single soft overhead gallery spotlight. A thin glossy stream of dark espresso pours slowly… crema blooms… slow dolly in… No text, no logos, no people, no hands." |

## Crediti spesi
| Voce | Quantità | Crediti |
|---|---|---|
| Keyframe gpt_image_2_6_flare (2,25) | 11 | 24,75 |
| Clip MAGI-2 5 s (12,5) | 6 | 75,00 |
| Clip MAGI-2 6 s (15) | 1 | 15,00 |
| **Totale** | | **114,75** (budget 300) |

Nessuna generazione ripetuta o scartata.

## Asset ottimizzati
- `public/seq/opera/desktop/` 186 fotogrammi WebP 1280×720 @12 fps (7,2 MB) + poster; `public/seq/opera/mobile/` 186 fotogrammi 720×1280
  @12 fps, QUALITY 66 (6,7 MB) + poster + `poster-lq.webp` (328 B, segnaposto LQIP su mobile).
- `public/media/cup.mp4` all-intra 1280 px 24 fps (1,3 MB) per `<ScrubVideo>`, montato solo vicino alla vetrina.
- `public/media/corridor(.webp|-1100.webp)`, `spiral(.webp|-800.webp)`, packshot scontornati `pod-*.webp`, `box-india.webp`,
  23 immagini catalogo 640×800 in `media/cat/`, `familybox.webp`, `logo-opera.png`.
- Portfolio: `public/portfolio/cover.webp` (900×1125, fotogramma della scultura verticale), `preview.mp4` (sequenza completa a 2×, 7,8 s,
  0,58 MB), `logo.png`.
