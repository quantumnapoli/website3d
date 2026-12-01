# GRAVITY — Zero-G Showroom

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative).
> Brand immaginario, come la collezione Immersive-10 (`docs/IMMERSIVE-10.md`): CTA a `<dialog>` concept, nota "brand immaginario" nel footer.

## Prompt del progetto

> Allora, nello stesso modo che hai creato questi, mi servirebbe crearne altri... diciamo un po' più "effetto wow". Quindi mi servirebbe: uno sul sneakers, quindi già l'avevi creato, però soprattutto in 3D. Senza magari con smontaggio, ma in realtà con movimento di camera che possa essere effetto wow, o magari con diverse paia di scarpe che si muovono all'interno di uno spazio, dove c'è la possibilità anche di muoversi in 3D. Quindi di far girare le scarpe. Quindi ci serve una hero con 4-5 paia di scarpe fatti bene, magari proprio Nike, o 5 modelli diversi, vedi tu.

## Decisioni sul prompt

- **Niente Nike**: è un marchio reale; la repo vieta dati e loghi di brand reali e un sito che imita Nike sarebbe
  un'impersonificazione. Si usa il brand immaginario **GRAVITY** (già presente in `sites/gravity/`, concept
  "Defy Physics") con **5 modelli originali** disegnati per questo sito, senza loghi.
- **Niente smontaggio**: diversamente da `sites/gravity/`, la scarpa resta intera. Il "wow" sta nei movimenti di
  camera e nella possibilità di muoversi nello spazio e girare le scarpe.
- **Modelli 3D veri** (GLB con materiali PBR), non procedurali: immagine di riferimento GPT Image 2.6 Flare →
  modello 3D Tripo H3.1 su Higgsfield → ottimizzazione con `gltf-transform` (texture WebP, compressione meshopt).
- **Video**: PROMPT-BASE chiede almeno un video scroll-driven; qui è un intermezzo secondario (macro dei materiali),
  il protagonista resta il 3D in tempo reale.

## Dati del progetto

- **Brand**: GRAVITY — brand immaginario di sneaker. **Nomi, modelli e dati sono di fantasia.**
- **Settore** (`sector` in `sites.json`): `fashion`
- **Sito ufficiale**: nessuno (brand immaginario).
- **Pubblico / obiettivo**: sneakerhead e pubblico sportivo-tech; far esplorare la collezione come in uno showroom a gravità zero.
- **Materiali**: generati con Higgsfield. Riferimenti in `raw/sneakers/` (non versionati), modelli in `sites/gravity3d/models/`.
- **Informazioni verificate**: non applicabile. Vietato inventare prezzi, clienti reali, premi, certificazioni, risultati.

### I 5 modelli (nomi di fantasia)

| # | Nome | Tipo | Materiali | Riferimento Higgsfield | Modello 3D |
|---|---|---|---|---|---|
| 1 | G-0 ORBIT | runner sperimentale | maglia ice-white, gabbia cobalto lucida, intersuola lattice con accento infrarosso | `2f7c92c8` | `48de6d95` |
| 2 | G-1 PULSE | basket high-top | pelle nera martellata, tallone e striscia infrarossi, suola fumé traslucida | `2643a054` | `255d6c0f` |
| 3 | G-2 DRIFT | runner retrò chunky | suede crema, mesh grigia, nabuk sabbia, intersuola a onde | `792791ad` | `d2efef01` |
| 4 | G-3 TERRA | trail | ripstop oliva, lacci a levetta volt, suola a tasselli | `957db66c` | `b50d726b` |
| 5 | G-4 HALO | court minimal | pelle bianca, punta forata, suola ghiaccio traslucida | `017b86b2` | `3cd1f99e` |

## Concept

- **Idea portante**: uno showroom a gravità zero. Cinque sneaker sospese nel buio come una costellazione; lo scroll
  è la macchina da presa che vola fra loro, e in ogni momento si può prendere una scarpa e girarla.
- **Prodotto eroe**: le 5 sneaker GLB, illuminate con environment PBR, rim light colorata per modello e ombre morbide.
- **Processo raccontato dallo scroll**: costellazione → volo verso ciascun modello (5 capitoli con movimenti di camera
  diversi: dolly-in, orbita, crane, rollio, passaggio radente) → intermezzo video dei materiali → line-up finale
  in cui si sceglie la propria scarpa.
- **Interazione 3D**: trascinare per ruotare la scena / la scarpa; click o tap su una scarpa = la camera vola
  in modalità "ispeziona" (rotazione libera 360°, zoom limitato, Esc o "Chiudi" per tornare); variante touch e tastiera.
- **Particelle**: pulviscolo in gravità zero che reagisce al puntatore; scie luminose durante i passaggi veloci.
- **Palette e font**: void navy `#050A1F` · cobalt `#1E3CFF` · ice `#EEF3FF` · infrared `#FF4D1A` (coerente con GRAVITY);
  ogni modello porta il suo colore d'accento nella luce. Font: scelta dello sviluppatore, display largo + mono.
- **Call to action**: sì, "Pre-ordina il drop" (nav e finale) → `<dialog>` concept senza form.

## Video

- **Generatore**: Higgsfield, modello **MAGI-2** (`magi_2`), 12 s, `generate_audio: false`, massimo 30 crediti.
- **Una sola clip**, intermezzo "Materiali" fra il capitolo 5 e il line-up finale, scrubbata dallo scroll in una sezione pinned.
- **Scena**: la G-0 ORBIT (stessa scarpa del modello 3D, riferimento immagine `2f7c92c8`) sospesa nella camera a gravità
  zero blu notte. Macro continua: la camera parte radente sulle fibre della maglia ice-white, scorre lungo la gabbia
  cobalto lucida, scende nel lattice dell'intersuola che brilla infrarosso dall'interno, poi arretra fino a mostrare la
  scarpa intera che ruota lenta. **Niente smontaggio**, la scarpa resta intera.
- **Keyframe**: start frame `gpt_image_2_6_flare` 16:9 con il riferimento `2f7c92c8` in `image_references`.
- **File attesi** in `sites/gravity3d/media/`: `lab.mp4`, `lab-mobile.mp4`, `lab-poster.jpg`, `lab-mobile-poster.jpg`.
- **Piano sequenza**, nessun testo nei frame, verifica con `scripts/check-video.sh`.

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| `lab` (job `656671bd-0530-4c38-b029-6780030da603`, `magi_2`, 1080p, 1° tentativo) | Materiali G-0 ORBIT: macro radente sulla maglia → gabbia cobalto → lattice infrarosso → arretra alla scarpa intera che ruota lenta | piano sequenza, camera che scivola sulle fibre, segue la gabbia, scende nell'intersuola che brilla, poi arretra senza fermarsi; scarpa intera e invariata; camera a gravità zero blu notte, key cobalto da sinistra, rim infrarosso, pulviscolo; nessun testo/logo | 12,24 s (finale 12,25 s, 24 fps) | 30 video + 6,75 keyframe | OK: 0 tagli, 0 salti, 0 dissolvenze; contact sheet e controllo fitto 7-10 s senza fantasmi, scarpa fedele, nessun testo | `media/lab.mp4` 1280×720 all-intra 5,0 MB · `media/lab-mobile.mp4` 720×406 all-intra 2,1 MB · `media/lab-poster.jpg` 1280×720 78 KB · `media/lab-mobile-poster.jpg` 720×406 37 KB |

Dettagli di generazione:
- **Keyframe** (`gpt_image_2_6_flare`, high, 2k, 16:9, `image_references` = `2f7c92c8`): scarpa intera nella camera blu notte
  `95c35800-d44c-4b34-9752-866065caece4`; macro avampiede con la stessa luce `699d9629-a00d-4dd5-acd4-5548ecb9ea5c`
  (riferimenti: `95c35800` + `2f7c92c8`); una prima macro `26410375-b6aa-4da3-83ac-9909c4f7b328` scartata perché
  specchiata rispetto all'inquadratura finale (punta a sinistra). Originali in `raw/gravity3d/lab-*-key*.png`.
- **Video**: inviati `699d9629` come `start_image` e `95c35800` come `end_image`, ma il job li ha registrati come
  `reference_images`. Il primo fotogramma è quindi una macro radente sulle fibre generata dal modello, non il keyframe;
  il finale coincide con il design di riferimento (vedi `raw/gravity3d/check-src/lab-src-last.jpg`). Il risultato
  corrisponde alla regia prevista, quindi la clip è stata tenuta.
- **Prompt esatto**: "Single continuous shot, one uninterrupted take. No cuts, no transitions, no dissolves, no crossfades,
  no fades to black, no scene changes. The camera begins extremely close to the exact sneaker from the start frame,
  gliding slowly just above the ice-white engineered knit so the interlaced fibers pass through the focal plane, then
  drifts left along the glossy cobalt-blue sculpted cage, its specular highlights sliding across the curved surface, then
  sinks down to the white lattice midsole where the infrared-orange cells glow brighter from within. Without stopping,
  the camera smoothly pulls back and away, revealing the whole sneaker floating weightless, intact and unchanged, slowly
  rotating in place. The shoe never comes apart and never changes shape, materials or colors. Same location, same lighting
  setup for the whole clip: dark midnight-navy zero-gravity chamber, cool cobalt-blue key light from the upper left, warm
  infrared-orange rim light from behind, light haze, fine dust particles drifting slowly. Photorealistic, cinematic macro
  product photography, shallow depth of field, smooth constant motion. No text, no letters, no numbers, no captions, no
  logos, no watermark, no signage." (`generate_audio: false`, `enhance_prompt: false`)
- **Tempi utili per lo scrub**: 0-2,5 s maglia; 2,5-6 s gabbia cobalto; 6-8,5 s lattice infrarosso; 8,5-10,5 s arretramento;
  10,5-12,2 s scarpa intera che ruota lenta (ultimo fotogramma: scarpa di 3/4, punta a destra, centrata).
- **Crediti totali**: 36,75 (video 30 + 3 keyframe da 2,25). Nessuna clip rigenerata.
- Sorgente 1920×1080 25 fps in `raw/gravity3d/lab-src.mp4`; versioni GOP pre-intra in `raw/gravity3d/media-gop/`.

## Storyboard (realizzato)

Un solo mondo 3D a tutto schermo (canvas fisso, `world.js`) e una regia in `main.js`. Lo scroll non muove una timeline
a sezioni: viene convertito in un **tempo di racconto T** (nodi misurati sul DOM a ogni `refresh` di ScrollTrigger) e la
camera è una funzione pura di T, quindi tornando indietro si ritrova la stessa scena.

| T | Sezione | Camera | Scarpe e luce | Testo HTML |
|---|---|---|---|---|
| 0 | `#hero` (100svh) | Orbita libera intorno alla costellazione: trascinamento con inerzia (orizzontale su touch, `touch-action: pan-y`), parallax del puntatore, giroscopio dove concesso | 5 sneaker sospese a pentagramma (colonna a zig-zag su schermi verticali), ruotano e fluttuano; hover = la scarpa si solleva e si accende | Wordmark GRAVITY **dietro** il canvas (le scarpe ci passano davanti), testo, elenco di 5 pulsanti "Ispeziona" |
| intro | caricamento | La camera arriva da lontano con rollio e si posa sulla composizione | Le scarpe arrivano dalla profondità ruotando su sé stesse, scie di velocità | Wordmark lettera per lettera, poi UI |
| 0→1 | volo | Curva sollevata verso G-0, virata | La costellazione si allarga (×2,3): lo showroom diventa attraversabile | Hero esce |
| 1→2 | `#orbit` · G-0 ORBIT | **Dolly zoom (vertigo)**: da 7,5 a 1,5 di distanza con FOV 13°→62°, la scarpa resta della stessa misura e lo showroom si stira dietro | Rim cobalto, fondale cobalto | "Shot 01 / 05 · Dolly zoom", nome a lettere, tipo, materiali visibili, "Ispeziona in 360°" |
| 3→4 | `#pulse` · G-1 PULSE | **Orbita di 180°** dal fianco esterno, passando dal tallone infrarosso, fino al lato interno | Rim e fondale infrarossi | idem, testo a destra |
| 5→6 | `#drift` · G-2 DRIFT | **Crane** dall'alto (lacci) fino sotto la suola (intersuola a onde) | Rim sabbia | testo a sinistra |
| 7→8 | `#terra` · G-3 TERRA | **Carrellata con rollio controllato** (−26° → +19°) lungo il fianco | Rim volt | testo a destra |
| 9→10 | `#halo` · G-4 HALO | **Passaggio radente** dalla punta forata al tallone a pochi centimetri dalla tomaia, poi arretra di 3/4 | Rim ghiaccio | testo a sinistra |
| voli | fra i capitoli | Curve di Bézier sollevate, la mira gira in anticipo, virata proporzionale allo spostamento laterale | **Scie di velocità** orientate sul moto reale della camera; le altre scarpe restano nello spazio (nebbia) | il pin del capitolo scorre via come un wipe |
| 10→11 | `#materiali` (380vh) | — (canvas spento mentre il video copre lo schermo) | — | Iris `clip-path` che si apre sul video, video scrubbato a tutto schermo con maschere sfumate, 3 didascalie sincronizzate ai tempi della clip |
| 11 | `#lineup` (220vh) | Fissa sul carosello | Le scarpe volano dal loro posto nello showroom al **carosello 3D**; il pulviscolo si ricompone in un anello orbitale (morph); la selezionata gira e si illumina | "Scegli la tua orbita.", frecce, nome/tipo (`aria-live`), CTA "Pre-ordina il drop", "Ispeziona in 360°" |

**Ispezione 360°** (da hero, capitoli, line-up, tastiera): la camera vola sulla scarpa, le altre si allontanano piano,
trascinamento = rotazione libera su due assi con inerzia, rotella/pizzico/`+` `−` = zoom limitato, frecce = rotazione,
`Esc` o "Chiudi" per tornare. Il pannello HTML è un `role="dialog"` modale con focus intrappolato e focus restituito al
pulsante d'origine; lo scroll è bloccato durante l'ispezione e riparte alla chiusura.

**Line-up**: frecce, trascinamento con inerzia e aggancio, tastiera (frecce sul carosello focalizzato, Invio = ispeziona),
tap su una scarpa laterale = la porta davanti, trascinamento sulla scarpa centrale = la fa girare.

## Scelte tecniche

- **Normalizzazione dei GLB** (`world.js`): rotazione d'origine per modello (G-1 PULSE ruotata di 30°, le altre di 90°),
  verifica automatica della punta (più bassa del tallone, altrimenti +180°), centro nel bounding box, lunghezza 1.
  Verificata con un render di controllo da 4 angoli (lato, alto, fronte, 3/4): tutte con punta a +X e suola in basso.
- **Luce**: `RoomEnvironment` + PMREM, ACES, luce chiave solidale alla camera (leggermente tinta col colore del modello),
  luce dall'alto, emisferica. **Rim light** per modello come fresnel colorato iniettato nel `MeshStandardMaterial`
  (`onBeforeCompile`), più forte sul modello del capitolo e in hover. Nebbia blu notte per allontanare le altre scarpe.
- **Ombre**: pad di levitazione sotto ogni scarpa (texture radiale: ombra morbida al centro, alone del colore d'accento),
  si restringe e sbiadisce quando la scarpa si solleva. Nessuna shadow map. Niente bloom (scelta per le prestazioni).
- **Pulviscolo**: `ShaderMaterial` a punti additivi, deriva lenta, spinto via dal puntatore (raggio nello spazio mondo alla
  profondità del soggetto), dimensione limitata contro l'overdraw; 1100 punti desktop, 380 mobile.
- **Qualità adattiva**: densità di pixel a gradini (1,5 → 0,65 desktop, 1,25 → 0,65 mobile) e meno pulviscolo se il
  tempo medio di frame supera 24 ms; risale sotto i 15 ms. Il canvas va in `visibility: hidden` mentre il video copre lo
  schermo (il motore salta il render). Il video si carica solo quando la sezione si avvicina.
- **Raycast** su box invisibili (non sui 55k triangoli di ogni scarpa).
- **Font**: Anybody (variabile, larghezza 150% per i titoli, 100-125% per il testo) + DM Mono. Nessuno dei due è
  usato in altri siti della repo.
- **Fallback senza WebGL**: `media/shoe-g0…g4.webp` (render dai GLB con Playwright, sfondo trasparente, 30-42 KB),
  in griglia nella hero e nella line-up, una per capitolo; caricate `lazy` solo in quel caso.
- **Movimento ridotto**: niente intro, niente smooth scroll, camera statica per capitolo (tagli netti), nessuna
  rotazione idle, video fermo sul poster, testi visibili senza animazione.
- `media/og.jpg` (1200×630) e `media/thumb.jpg` (900×1125, 4:5) sono screenshot del render reale.

## Effetti GSAP usati

Dal catalogo `docs/gsap/README.md`, riscritti nel `main.js`:
- **028 draggable_carousel_rotate** → carosello della line-up portato in 3D: trascinamento con inerzia e aggancio,
  frecce e tastiera; su touch funziona con lo stesso codice a pointer events (`touch-action: pan-y`).
- **005 staggered_word_reveal / 009 sentence_reveal** → reveal dei capitoli (nome lettera per lettera, poi tipo,
  testo, materiali, pulsante) in scrub, pilotato dal tempo di racconto T invece che da un trigger per elemento.
- **022 text_disappear_scroll** → uscita del testo a fine capitolo.
- Propri: iris `clip-path` sul video, wipe del loader, CTA magnetiche (solo puntatore fine), cursore con etichetta
  contestuale ("Ispeziona", "Trascina", "Ruota", "Scegli"), timeline di didascalie del video in scrub.

## Checklist PROMPT-BASE (spuntato solo ciò che è stato verificato)

- [x] Regia propria, tipografia e palette dal concept
- [x] Scroll storytelling 3D: lo scroll è la camera (T), verificato avanti e indietro (stessa inquadratura al ritorno, differenza solo nel pulviscolo e nella fluttuazione)
- [x] Video Higgsfield integrato senza riquadri (iris che si apre a tutto schermo, bordi sfumati)
- [x] Video scrubbato dallo scroll (`scrubVideo`, fotogrammi diversi verificati a 30% e 70% della sezione, desktop e mobile)
- [x] Scena Three.js protagonista (5 GLB PBR)
- [x] Parallax multilivello: wordmark sotto il canvas, scarpe a profondità diverse, pulviscolo, fondali; puntatore sulla camera
- [x] Camera movement 3D: 5 movimenti diversi + voli, verificati negli screenshot
- [x] Morphing: il pulviscolo si ricompone nell'anello orbitale della line-up
- [x] Transizioni non a dissolvenza: voli con scie, wipe dei pin, iris sul video, wipe del loader
- [x] Reveal tipografici (lettere, righe, uscita)
- [x] Sezioni pinned con timeline in scrub (capitoli, intermezzo video, line-up)
- [x] Illuminazione dinamica: rim e luce chiave per modello, fondali che cambiano colore, nebbia
- [x] Particelle a tema (pulviscolo a gravità zero, scie di velocità visibili nei passaggi)
- [x] Microinterazioni: hover 3D, cursore con etichetta, CTA magnetiche, orbita col trascinamento
- [ ] 60 FPS: **non verificato** (ambiente senza GPU: SwiftShader misura ~5 fps desktop, ~7 fps mobile, dominati dai ~275k triangoli delle 5 scarpe; il vecchio `sites/gravity/` misura 17,6 fps nello stesso ambiente)
- [x] Loader con avanzamento reale (byte scaricati dei 5 GLB)
- [x] Mobile dedicato verificato (390×844 touch): scarpe grandi, scroll verticale libero nella hero, trascinamento orizzontale che ruota, tap = ispezione, swipe sulla line-up
- [x] Senza WebGL: fallback con immagini statiche verificato (desktop e mobile, 0 errori)
- [x] `prefers-reduced-motion` verificato (camera statica per capitolo, video sul poster)
- [x] Tastiera: elenco "Ispeziona" → ispezione con focus sul nome, frecce, Tab intrappolato, Esc con focus restituito
- [x] `test-sites.mjs`: PASS, 0 errori, 0 404 (desktop e mobile)

## Autovalutazione

| Criterio | Voto | Nota |
|---|---|---|
| Impatto visivo | 9 | Wordmark sotto le scarpe, costellazione vera in PBR, vertigo e radente reggono a schermo |
| Originalità | 8,5 | Showroom navigabile + 5 movimenti di camera distinti; il carosello finale è più convenzionale |
| Fedeltà al concept | 9 | Nessun dato inventato, solo materiali visibili e nomi di fantasia |
| Animazioni | 8,5 | Camera e voli fluidi negli screenshot; le timeline testuali sono sobrie |
| Qualità media | 8 | GLB convincenti a distanza media; nel passaggio radente le texture 1024 si ammorbidiscono |
| Fluidità scroll | non verificata | Nessuna GPU nell'ambiente; scroll e camera smorzati, render spento sotto il video |
| Mobile | 8,5 | Composizione dedicata verticale, scarpe grandi; il video mobile (720×406 orizzontale) è molto ritagliato in verticale |
| Prestazioni | 7 | 3 MB di modelli, qualità adattiva; 275k triangoli totali sono leggeri per una GPU vera ma pesanti per SwiftShader |
| Storytelling | 8,5 | Costellazione → 5 shot → materia → scelta |
| Complessivo | 8,5 | Sotto 9 su originalità e qualità media: margine in un secondo giro (LOD/texture 2K per il radente, bloom selettivo) |

## Stato e note

- Stato: pubblicato il 01/12/2026 su Netlify (progetto `gravity-zero-g-showroom`), voce in `sites.json` (collection `standalone`).
- URL: https://gravity-zero-g-showroom.netlify.app
- Revisione prima del deploy: test-sites PASS, screenshot desktop/mobile controllati, ispezione 360° (apertura, rotazione fino alla suola, Esc, scroll che riprende) verificata.
- URL pubblico non verificabile da questo ambiente (rete che blocca *.netlify.app): deploy "ready" secondo Netlify.
- Aperti: `media/lab.mp4` pesa 5,2 MB (il BRIEF indica ≤ 4 MB per i video non hero); fps su hardware reale da misurare.
