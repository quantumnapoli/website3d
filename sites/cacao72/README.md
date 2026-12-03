# CACAO 72 — The Dark Matter

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità), `docs/BRIEF.md` (regole operative) e
> `docs/IMMERSIVE-10.md` (prompt completo della collezione e differenze: brand immaginari, CTA a `<dialog>`).

## Prompt del progetto

Categoria 6 del prompt "Immersive Web Experiences — Creative Studio" (testo completo in `docs/IMMERSIVE-10.md`):

> 6. CACAO 72 — Cioccolato
>
> Concept: The Dark Matter
>
> Una fava di cacao monumentale si apre davanti alla telecamera.
>
> Al suo interno nasce un universo di particelle, frammenti di cacao e cioccolato liquido. La telecamera attraversa una cascata di cioccolato, entra in un vortice viscoso e segue la materia mentre si solidifica formando una tavoletta perfetta.
>
> Il packaging si materializza intorno al prodotto.
>
> Estetica premium, macrofotografia, materiali estremamente realistici.

## Dati del progetto

- **Brand**: CACAO 72 — cioccolateria immaginaria; la tavoletta fondente al 72 %. **Brand immaginario**: nomi, prodotti e dati sono di fantasia.
- **Settore** (`sector` in `sites.json`): `food`
- **Sito ufficiale**: nessuno (brand immaginario).
- **Pubblico / obiettivo**: Pubblico premium, gourmet: piacere sensoriale, macrofotografia.
- **Materiali**: generati con Higgsfield in `sites/cacao72/media/` (`key-start`, `key-end`, `detail-1`, `detail-2`, `hero.mp4`,
  `hero-mobile.mp4`), originali in `raw/keyframes/`, `raw/details/`, `raw/videos/` (non versionati).
- **Informazioni verificate**: non applicabile. Vietato inventare clienti reali, certificazioni, premi o risultati commerciali.

## Concept

- **Idea portante**: La materia oscura: da una fava monumentale nasce un universo che diventa cioccolato liquido, vortice e infine una tavoletta perfetta.
- **Prodotto eroe**: Tavoletta fondente con rilievo esagonale lucido, incarto in carta testurizzata cacao con interno in lamina di rame.
- **Processo raccontato dallo scroll**: Fava che si apre → universo di fave e granella → cascata e vortice di cioccolato → solidificazione nel rilievo esagonale → packaging.
- **Particelle**: Polvere di cacao e granella che cadono lentamente.
- **Morphing / trasformazione**: Superficie di cioccolato liquido in shader (riflessi speculari, flusso di noise, increspature al puntatore) che con lo scroll si solidifica nel rilievo esagonale.
- **Palette e font**: cacao black `#120A07` · brown `#3B2016` · copper `#C07A4A` · cream `#F2E6D6`. Font: **Gloock** + **Sora**.
- **Linguaggio visivo**: Macro, caldo, liquido: forme morbide, gocciolature SVG, motivo esagonale della tavoletta come griglia, luce rame.
- **Navigazione**: Wordmark "CACAO 72" con il 72 in rame a sinistra; pillola crema "Acquista" a destra; voci di menu sottili al centro.
- **Scena Three.js**: Piano di cioccolato liquido Three.js con shader (lucido, flussi viscosi, ripple al puntatore) che si trasforma in griglia esagonale solida; polvere di cacao.
- **Effetti GSAP dal catalogo** (`docs/gsap/README.md`): 007 rotating_circle_scroll (ruota delle note di degustazione), 038 horizontal_gallery_sync (con scaleX), 005 staggered_word_reveal.
- **Call to action**: Sì: "Acquista la tavoletta" (nav e finale), "Note di degustazione" a metà. `<dialog>` concept.

## Video

- **Generatore**: Higgsfield, modello **MAGI-2** (`magi_2`), 12 s, 1080p, `generate_audio: false`, 30 crediti.
- **Keyframe**: `gpt_image_2_6_flare` high 2K 16:9 (2,25 crediti l'uno). Prima il frame finale (design del prodotto),
  poi il frame iniziale generato con il finale come `image_references`, per coerenza di prodotto, set e luce.
- **Job Higgsfield**: start `db13b98c` · end `e09cf6ab` · video `e1472100`.
- **Piano sequenza**: un'unica ripresa continua da 12 s che copre 0-2 / 2-5 / 5-9 / 9-12 s del prompt, nessun montaggio.
- **Nessun testo nei frame**.

Master video prompt (inglese, inviato a MAGI-2 con start frame + end frame):

```text
Single continuous shot, one uninterrupted 12-second take. No cuts, no transitions, no dissolves, no crossfades, no fades, no scene changes. Premium chocolate commercial, extreme macro photography realism, physically based rendering, realistic viscous fluid simulation, warm copper rim light and soft cream top key for the whole clip, deep warm brown-black space. 0-2s: a monumental cacao pod with a ridged ochre-burgundy husk floats in front of the camera; its glowing seam cracks. 2-5s: the pod slowly splits open along its length, the husk halves rotate away and from inside a universe of cacao beans, nibs, cocoa dust and fine particles bursts out in slow motion; the camera pushes in through the opening. 5-9s: the camera dives into a cascade of glossy liquid dark chocolate pouring in thick folds, travels through a slow viscous vortex of molten chocolate with mirror-like highlights, and follows the matter as it flows and settles into a hexagonal relief shape, cooling and solidifying with a tempered gloss. 9-12s: the camera pulls back to reveal a perfect thick dark chocolate bar with hexagonal faceted relief, floating slightly tilted, as a luxurious deep cacao-brown textured paper wrap with copper foil lining folds and materializes around it, a thin ribbon of chocolate still curling in the air. Premium, slow, sensual pace, continuous camera motion, consistent geometry, realistic materials, no flickering, no random objects. No text, no letters, no logos, no labels, no embossed words, no watermark.
```

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| hero | sequenza completa del concept | vedi sopra | 12,24 s | 30 | OK; a 8,5 s il vortice si solidifica fisicamente nel rilievo esagonale (trasformazione di materia, non dissolvenza) | `media/hero.mp4` (16:9, all-intra 1280 px, 24 fps), `media/hero-mobile.mp4` (ritaglio centrale 3:4, 720×960, all-intra) |

- **Integrazione**: scrub di `currentTime` (video all-intra: ogni fotogramma è un keyframe, seek istantaneo in avanti e indietro).
  Su mobile verticale si usa `hero-mobile.mp4`. `prefers-reduced-motion`: niente scrub, si mostra `hero-end.jpg` con il testo.
- **Verifica desktop e mobile**: fluidità dello scroll su entrambi.

## Storyboard

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | Hero | 520vh pin | video scrub (12 s) sull'86 % del pin | THE DARK MATTER, didascalie per fase + timecode | sipario di cioccolato con gocciolature SVG che copre lo schermo |
| 2 | Origine | 270vh pin | polvere di cacao e granella 3D (shader), camera in dolly | staggered word reveal (005) | — |
| 3 | La materia | 430vh pin | shader liquido (ripple al puntatore) → vortice → rilievo esagonale | fasi: fluido · vortice · tempera | zoom-through: esagono brown che si espande + camera che scende sulla superficie |
| 4 | Degustazione | 380vh pin | ruota rotante (007) con 6 card (`detail-1/2` + ritagli dal video) | 6 note di fantasia, intensità a esagoni | rotazione |
| 4b | Metodo | 420vh pin (desktop) | galleria orizzontale sincronizzata (038, indicatore in `scaleX`) | 5 passaggi di fantasia | gocciolature brown dall'alto |
| 5 | La tavoletta | normale | `key-end`, trascina per inclinare (molla) + 4 hotspot | scheda prodotto concept | maschera `circle()` crema |
| 6 | Finale | 100vh | `hero-end` | CTA | maschera `inset()` che si apre + gocce crema |

Derivati locali in `img/` (webp da `detail-*`, `key-*`, `hero-end` e fotogrammi del master video, nessuna nuova generazione).

## Esperienza v2 (loading, musica, HD)

- **Loader**: progresso reale in byte con `preload()` (video hero leggero 16:9 o 3:4 + poster HD, font; in movimento
  ridotto il fermo finale HD); il video si monta come blob. Un filo di cioccolato cola al centro di uno stampo della
  tavoletta: le celle esagonali si riempiono dal punto di caduta verso i bordi e prendono il lucido una alla volta;
  il contatore Gloock va da 00 a 72 (la percentuale di cacao) seguendo il progresso, l'etichetta e le quattro tappe in
  basso seguono la storia del video (Fava · Colata · Vortice · Tempera). A fine carico un riflesso attraversa la
  tavoletta ("Pronta da spezzare"). Timeout di sicurezza 12 s. Porta d'ingresso "Entra con musica" / "Entra in
  silenzio" (`enterGate`), poi uscita coreografata: la tavoletta si spezza in esagoni che cadono, il velo di cioccolato
  risale colando sulla hero e solo allora entrano THE DARK MATTER, nav, binario e suggerimento. Movimento ridotto:
  uscita breve, nessuna coreografia.
- **Musica**: `media/music.mp3` (originale, royalty-free) a volume 0,45, pulsante "Musica" nella nav accanto ad
  "Acquista" (cerchio con sole barre su mobile, versione scura sulla sezione crema); si abbassa (duck) mentre è aperto
  il dialogo concept.
- **HD**: dopo l'ingresso `upgradeVideo` sostituisce il video con `media/hd/hero.mp4` (1080p) o `hd/hero-mobile.mp4`
  (1080×1440), entrambi all-intra, allo stesso fotogramma; poster HD; `hd/hero-end.jpg` nel fermo della hero e nel
  finale (sostituisce `img/hero-end.webp`, rimosso). Rigenerate dagli originali in `raw/`: `img/step-*.webp` (1600×900
  dai fotogrammi del master 1080p), `note-2/3/6` (864×1080 dal master), `note-1/5` (896×1120 da `detail-1/2`), `note-4`
  (896×1120 da `cacao72-start.png`), `bar.webp` (2200×1244 da `cacao72-end.png`), webp q90-91. Il rumore della
  superficie Three.js ora ha mipmap e anisotropia massima (il piano si guarda di taglio).
- **Animazioni**: etichette di sezione che si aprono come una colata, parole della Materia lettera per lettera a ogni
  fase, esagoni di intensità delle note che si accendono in sequenza, tavoletta che sale e punti rame che pulsano dentro,
  scheda prodotto riga per riga, CTA finali che cadono in posizione come gocce.

## Checklist (da `docs/PROMPT-BASE.md`)

- [x] Video di background fotorealistico, scroll-driven (MAGI-2, piano sequenza, nessun testo nei frame)
- [x] Scena Three.js narrativa con camera movement
- [x] Parallax multilivello (≥ 3 piani)
- [x] Morphing
- [x] Transizioni non banali tra le scene
- [x] Reveal tipografici
- [x] Almeno una sezione pinned
- [x] Illuminazione dinamica e profondità
- [x] Effetti particellari
- [x] Microinterazioni (cursore, hover, puntatore)
- [x] Sezione prodotto interattiva
- [ ] 60 FPS desktop, fluidità dello scroll su mobile verificata, fallback senza WebGL — fallback senza WebGL verificato;
  60 fps non verificabile qui (solo GPU software, vedi sotto), nessuna prova su hardware reale
- [x] Caricamento ottimizzato e pesi entro i limiti
- [x] `prefers-reduced-motion`
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`)
- [x] Screenshot desktop e mobile controllati (`scripts/shots.mjs`)

## Stato e note

- Stato: **sviluppato, test locali OK** (`test-sites` PASS, 0 errori, 0 404).
- URL: https://cacao72-immersive-concept.netlify.app
- Regia:
  - Loader: vedi "Esperienza v2" (stampo della tavoletta, contatore 00 → 72 sul progresso reale, porta d'ingresso con
    musica); ingresso della hero dopo la porta (velo nero, zoom del video, lettere di THE DARK MATTER).
  - Hero 520vh pinnata: scrub del master (un seek per frame, mai durante `seeking`, solo con la sezione in vista), 4 didascalie
    sulle fasi 0-0,17 / 0,17-0,42 / 0,42-0,75 / 0,75-1, timecode 00:00-00:12; alla fine un sipario di cioccolato con gocce SVG copre lo schermo.
  - Three.js: polvere di cacao (additiva) e granella (sprite irregolari) che cadono in shader; superficie di cioccolato in
    `ShaderMaterial` (rumore periodico precalcolato con derivate esatte, riflessi da softbox crema/rame, fresnel, nebbia),
    increspature al puntatore/tocco (raycast sul piano) e gocce automatiche, vortice, poi fronte di solidificazione nel
    rilievo esagonale. Camera a keyframe sullo scroll (dolly nella polvere → picchiata → orbita → vista dall'alto → tuffo nella cella).
    Luce che ruota con scroll e puntatore e cambia colore (crema → rame nel vortice → più fredda in tempera).
  - Effetti dal catalogo riscritti: 005 (parole dell'Origine), 007 (ruota delle note, arco ±25°), 038 (metodo orizzontale con
    indicatore in `scaleX` e parallax interno, solo ≥ 900 px; su mobile lista verticale).
  - Transizioni: sipario a gocce, zoom-through esagonale, gocce brown sul Metodo, maschera `circle()` crema sulla Tavoletta,
    maschera `inset()` + gocce crema sul Finale.
  - Microinterazioni: cursore a goccia che si allunga con la velocità, pulsanti magnetici, pillola che "cola" in hover,
    parallax col puntatore su 4 piani (griglia esagonale, "72" gigante, intestazione, testo) + camera 3D.
  - Prodotto: tavoletta inclinabile a trascinamento (mouse e dito, `touch-action: pan-y`) con ritorno a molla, frecce da tastiera,
    4 hotspot con scheda testuale. Scheda prodotto dichiarata di fantasia.
  - CTA: "Acquista" (nav), "Note di degustazione" (metà), "Acquista la tavoletta" (scheda e finale) → `<dialog>` concept (Esc, focus di ritorno).
  - Nav: wordmark con 72 in rame, voci sottili al centro con indicatore esagonale, pillola crema (scura sulla sezione crema);
    sotto 900 px menu a schermo intero con gocce.
- Verifiche: screenshot desktop/mobile di tutte le sezioni guardati; dialog (focus, Esc), menu mobile, reduced motion
  (still `hero-end`, niente pin/scrub, 3D statico) e senza WebGL (immagine statica al posto della superficie) provati con Playwright.
- Prestazioni (`scripts/perf.mjs`, GPU software, macchina condivisa con altri agenti): prima dell'ottimizzazione 3,8 fps desktop /
  6,1 mobile; dopo (rumore in texture invece di simplex, gradienti analitici, ciclo solo sulle increspature vive, sprite limitati,
  risoluzione dinamica 0,36-1× della superficie) **25,1 fps desktop / 36,4 mobile**, long task ancora presenti (≈30 s cumulati
  desktop). Fuori dalla scena 3D le sezioni girano a 50-60 fps. Il collo di bottiglia è la superficie in shader su GPU software.
- Peso: ~6,3 MB desktop (video 4,5 MB), ~3,9 MB mobile prima dell'ingresso; dopo l'ingresso si scarica in background
  il video HD (23,9 MB desktop, 15 MB mobile). Immagini in `img/` rigenerate a qualità alta (35-340 KB l'una).
- Problemi noti: sotto GPU software la risoluzione dinamica abbassa la nitidezza della superficie (su GPU reale resta piena);
  `python3 -m http.server` non gestisce le richieste Range, quindi lo scrub del video non avanza: per i test locali si è usato
  un server con Range (come quello di `test-sites.mjs`).
- Autovalutazione (1-10): impatto visivo 9 · originalità 9 · fedeltà al brand 9 · animazioni 9 · qualità media 9 ·
  fluidità scroll 7 (misurata solo su GPU software) · mobile 9 · prestazioni 7 · storytelling 9 · qualità complessiva 9.
