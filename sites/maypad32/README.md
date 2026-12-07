# MAYPAD32 — Molten Pad

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative).

## Prompt del progetto

> Rifacendo da questo template di Molten, aggiornalo con questo nuovo.
> se serve prendi informazioni da qui https://madaboutyou.it/maypad32/

Materiali allegati dal committente:
- `molten-ink-template-v3_1.zip` (template React/Vite "Molten Ink" di Kedhareswer Naidu, licenza MIT), copia in `raw/maypad32/molten-template/`;
- tavola tecnica della console (viste fronte, retro, lati, alto, basso, quote 145 × 70 × ~20 mm): `raw/maypad32/ref/blueprint-committente.jpg`;
- foto della scheda PRG32 con lo schermo di avvio "PRG32 RISC-V · Retro gaming & coding": `raw/maypad32/ref/pcb-prg32-committente.jpg`.

## Dati del progetto

- **Brand**: MAYPAD32 (MAY Srl, Napoli)
- **Settore** (`sector` in `sites.json`): `electronics`
- **Sito ufficiale**: https://madaboutyou.it/maypad32/
- **Pubblico / obiettivo**: maker, studenti e appassionati di retro gaming che vogliono una console da programmare.
- **Materiali forniti**: vedi sopra; logo e foto ufficiale scaricati dal sito in `raw/maypad32/ref/`,
  copie ottimizzate in `sites/maypad32/media/brand/` e `sites/maypad32/media/official/`.
- **Informazioni verificate**:
  - dal sito ufficiale (pagina in gran parte su testo segnaposto del tema WordPress, ignorato):
    titolo "Harness the Power of RISC-V", frase "Unlock a new era of possibilities with ESP32 by the unique LCD console
    design of MAYPAD32", pulsante "start now…", logo "MAYpad32" (font Microgramma), foto della scheda;
  - dal footer di madaboutyou.it: "MAY Srl Naples - Italy";
  - dalla tavola del committente: joystick digitale "5D Rocket", 2 pulsanti azione (A, B), 2 speaker in basso,
    display 2,4" ILI9341, PCB 145 × 70 mm, spessore ~20 mm, USB-C (alimentazione e ricarica) sul lato alto,
    tasti dorsali L e R, quattro viti sul retro;
  - dalla foto della scheda: "Made for PRG32 · Retro gaming & coding", 4 pulsanti A-B-C-D sulla scheda,
    joystick, display su supporto rosso, due pulsanti sotto lo schermo, marchio "MAY".
  - Non usati perché non verificabili o segnaposto: contatori ("120+ Award", "25+ Year…"), testimonianze, prezzi,
    link "Buy Now" (punta al venditore del tema WordPress).

## Concept

- **Idea portante**: il template Molten Ink (loader a punti, wordmark enorme con parola scritta a mano, inchiostro
  liquido che diventa cromo sulle lettere, showreel che si apre, manifesto sotto un bordo curvo, griglia con blob
  liquido, footer con firma) riletto come una console: il loader è lo schermo LCD che si accende pixel dopo pixel,
  il "giallo caldo" diventa il blu della scheda, l'inchiostro nero scorre sul wordmark MAYpad32.
- **Prodotto eroe**: la console MAYPAD32 in Three.js procedurale (guscio grigio dalla tavola del committente),
  con la vera scheda PRG32 dentro.
- **Processo raccontato dallo scroll**: accensione → la console fluttua → showreel → le viste della tavola tecnica
  (fronte, lato, retro, alto) con le quote → il guscio diventa trasparente e mostra la scheda → anatomia dei componenti → start now.
- **Particelle**: pixel quadrati nei colori della scheda (blu, rosso, giallo, magenta).
- **Morphing / trasformazione**: il guscio grigio si fa vetro (raggi X) e rivela la scheda blu; i punti del loader
  si fondono in strisce e allagano lo schermo.
- **Palette e font**: blu scheda `#1747c4`, nero `#0b0b10`, grigio logo `#e4e4e4`, gradiente logo `#6a00ff → #ff00ff`,
  rosso supporto display `#e8321e`, giallo joystick `#f5b700`. Font: Orbitron (il sito ufficiale lo usa; vicino al
  Microgramma del logo, commerciale) + Chakra Petch per i testi.
- **Call to action**: sì, una sola: "Start now" (testo del pulsante ufficiale) → sito ufficiale, in nav e nel finale.

## Video

- **Generatore**: Higgsfield, modello **MAGI-2** (`magi_2`).
- **Scene video previste**:
  1. `reel` — showreel scrubbato nel pannello che si apre: la console grigia della tavola, schermo acceso di luce
     viola/magenta astratta (nessuna scritta), su fondo blu scheda; la camera orbita lenta e si avvicina in un'unica ripresa.
- **Piano sequenza**: ogni clip è un'unica ripresa continua, niente tagli né dissolvenze.
- **Generati da**: subagente `regista-video`.
- **Nessun testo nei frame**: pulsanti senza lettere, schermo senza scritte.

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| keyframe | console di tre quarti dall'alto, campo largo, centrata | `gpt_image_2_6_flare` 2k, refs: viste fronte e 3/4 ritagliate dalla tavola (lettere A/B coperte) + scheda PRG32 (scritte coperte); guscio grigio, schermo a gradiente viola/magenta/blu, fondo blu scheda, rim magenta, haze, nessun testo | — | 4,5 (2 immagini: la prima troppo stretta per il dolly-in, scartata) | — | `raw/maypad32/gen/keyframe-reel-wide.png`, `media/thumb.jpg` |
| `reel` | showreel: orbita lenta ~40° verso il fronte + dolly-in fino al primo piano di joystick e schermo | `magi_2`, start dal keyframe, `generate_audio: false`, 16:9: "single continuous shot… orbit ~40° toward its front while dollying in… console rigid, blank buttons… same backdrop and lighting… no text" | 10 s | 25 | OK al 1° tentativo: nessun taglio, salto o dissolvenza; contact sheet controllato (una ripresa, nessun testo/logo, forma stabile) | `media/reel.mp4` (all-intra 1280×720, 24 fps, 2,5 MB), `media/reel-poster.jpg/.webp`, `media/preview.mp4` (720 px, 0,4 MB) |

Crediti totali: 29,5 (budget 60). Nessuna clip rigenerata. Originale 1080p in `raw/maypad32/gen/reel-v1.mp4`.
Nota mobile: in ritaglio verticale 9:16 centrato la prima metà mostra tutta la console, la seconda metà (dolly-in) solo lo schermo.

## Storyboard

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 0 | Loader | — | shader: schermo nero, 5 punti a X, griglia di pixel che si fonde in strisce e allaga di blu | — | il loader sfuma sull'hero |
| 1 | Hero | 0-100svh | console 3D fluttuante, inchiostro nero metaball che segue il puntatore e fa cromo le lettere | MAY + "pad32" che si scrive | — |
| 2 | Showreel | pin 200svh | video MAGI-2 scrubbato | "Retro gaming & coding" | il pannello si apre da card a pieno schermo (clip-path) |
| 3 | Manifesto | — | — | righe che salgono | bordo curvo che si gonfia con lo scroll |
| 4 | Viste | pin | la console ruota nelle viste della tavola; il guscio diventa vetro e mostra la scheda; pixel particellari | quote 145 / 70 / ~20 mm | — |
| 5 | Anatomia | — | blob liquido che scopre le tessere colorate | nome componente sulla tessera | — |
| 6 | Start now | — | inchiostro magenta che segue il puntatore e cola dal blob | firma gigante | — |

## Checklist (da `docs/PROMPT-BASE.md`)

- [x] Video di background fotorealistico, scroll-driven (MAGI-2, piano sequenza, nessun testo nei frame): `reel` nello showreel
- [x] Scena Three.js narrativa con camera movement: console procedurale dalla tavola; nell'hero fluttua e segue il puntatore,
      nelle Viste ruota tra fronte, lato, retro, alto e dentro con la camera che orbita e si avvicina
- [x] Parallax multilivello (≥ 3 piani): inchiostro, wordmark, console 3D, pixel in profondità; video scalato nel pannello
- [x] Morphing: il guscio si fa vetro e rivela la scheda PRG32; i pixel del loader si fondono in strisce e allagano lo schermo
- [x] Transizioni non banali tra le scene: pannello che si apre (clip-path), bordo curvo che si gonfia, cambio pieno blu → nero → blu
- [x] Reveal tipografici: "pad32" che si scrive, righe del manifesto che salgono, split del titolo Anatomia, passi delle Viste
- [x] Almeno una sezione pinned: showreel (sticky) e Viste (ScrollTrigger in scrub)
- [x] Illuminazione dinamica e profondità: luce rim che cambia colore a ogni vista, luce dello schermo, ombra di contatto
- [x] Effetti particellari: pixel quadrati nei colori della scheda
- [x] Microinterazioni: cursore custom, inchiostro che segue puntatore e dito, blob dell'Anatomia, hover su pill e icone, console che segue il puntatore
- [ ] 60 FPS desktop verificati su hardware reale (misurato solo su GPU software); fluidità mobile verificata in emulazione; fallback senza WebGL (foto della scheda)
      `scripts/perf.mjs` (GPU software, valori pessimistici): prima 10,5 fps e 804 long task; dopo il disegno limitato al riquadro
      dei blob (scissor) e la densità 1,25× degli strati liquidi, 26,8 fps, p95 66,6 ms, 266 long task, seek medio 21 ms.
- [x] Caricamento ottimizzato e pesi entro i limiti: sito 3,3 MB (video 2,5 MB all-intra)
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`: PASS)
- [x] Screenshot desktop (1440×900) e mobile (390×844) controllati

## Note sul porting del template

- Il template è React + Vite + Tailwind: qui è riscritto in JS statico senza build (`molten.js`), come vogliono le regole della repo.
  Restano il loader, la pennellata d'apertura, l'inchiostro che fa cromo le lettere, lo showreel, il manifesto, la griglia col blob e il finale.
- Il "gadget" in PNG del template è diventato la console 3D; la maschera del cromo tiene conto dello skew del wordmark.
- Il guanto del footer del template non è stato portato (nessun equivalente verificabile nel brand).
- Font: Orbitron (usato dal sito ufficiale) al posto del Microgramma del logo, che è commerciale; Chakra Petch per i testi.

## Stato e note

- Stato: online (Netlify `maypad32-3d-concept`, test remoto `scripts/test-sites.mjs --remote`: PASS)
- URL: https://maypad32-3d-concept.netlify.app
- Autovalutazione (1-10): impatto visivo 9, originalità 9, fedeltà al brand 8 (pochi contenuti ufficiali: il sito del brand è
  in gran parte testo segnaposto), animazioni 9, qualità media 8, fluidità scroll 8, mobile 8, prestazioni 8, storytelling 9,
  complessiva 9.
