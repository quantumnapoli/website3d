# BRUTAL — Controlled Chaos

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità), `docs/BRIEF.md` (regole operative) e
> `docs/IMMERSIVE-10.md` (prompt completo della collezione e differenze: brand immaginari, CTA a `<dialog>`).

## Prompt del progetto

Categoria 4 del prompt "Immersive Web Experiences — Creative Studio" (testo completo in `docs/IMMERSIVE-10.md`):

> 4. BRUTAL — Smash Burger
>
> Concept: Controlled Chaos
>
> Un hamburger sospeso nel vuoto esplode in una sequenza spettacolare di ingredienti.
>
> La telecamera attraversa la carne mentre cuoce, il formaggio fuso si espande come un'onda, le salse disegnano traiettorie nello spazio, il pane ruota e gli ingredienti si ricompongono violentemente.
>
> Il risultato finale è uno smash burger monumentale, iperrealistico, irresistibile.
>
> Estetica urbana, tipografia aggressiva, energia estrema.

## Dati del progetto

- **Brand**: BRUTAL — smash burger immaginario, energia urbana. **Brand immaginario**: nomi, prodotti e dati sono di fantasia.
- **Settore** (`sector` in `sites.json`): `food`
- **Sito ufficiale**: nessuno (brand immaginario).
- **Pubblico / obiettivo**: Pubblico giovane e urbano: fame immediata, energia, ironia.
- **Materiali**: generati con Higgsfield in `sites/brutal/media/` (`key-start`, `key-end`, `detail-1`, `detail-2`, `hero.mp4`,
  `hero-mobile.mp4`), originali in `raw/keyframes/`, `raw/details/`, `raw/videos/` (non versionati).
- **Informazioni verificate**: non applicabile. Vietato inventare clienti reali, certificazioni, premi o risultati commerciali.

## Concept

- **Idea portante**: Caos controllato: il burger esplode, la camera ci passa dentro mentre la carne cuoce e il formaggio fa un'onda, poi tutto si ricompone con violenza.
- **Prodotto eroe**: Smash burger doppio con bordi croccanti a pizzo, cheddar fuso, pickles, cipolla, salsa arancio bruciato, brioche al sesamo.
- **Processo raccontato dallo scroll**: Burger sospeso → esplosione → attraversamento della carne che cuoce → onda di formaggio, traiettorie di salsa → ricomposizione violenta.
- **Particelle**: Semi di sesamo e gocce di formaggio; scintille di piastra.
- **Morphing / trasformazione**: Onda di cheddar in shader (piano deformato) e strati del burger 3D che si separano e si ricompongono con il puntatore e lo scroll.
- **Palette e font**: black `#0A0A0A` · concrete `#9A9A94` · acid `#E4FF1A` · red `#FF2A00` · white. Font: **Anton** (condensato enorme) + **Space Mono**.
- **Linguaggio visivo**: Brutalista: tipografia gigante che esce dai bordi, nastri di avvertimento, sticker ruotati, grana, skew legato alla velocità dello scroll, scosse al momento dell'esplosione.
- **Navigazione**: Barra nera fissa con voci in mono tra parentesi quadre e pulsante acid "ORDINA ORA"; mobile: hamburger (ovviamente) che apre un menu a tutto schermo rosso.
- **Scena Three.js**: Burger esploso procedurale (pane lathe, polpette con displacement, cheddar con shader ondulato) nella sezione pinnata "Anatomia": lo scroll separa gli strati, il puntatore li fa oscillare; sesamo come particelle.
- **Effetti GSAP dal catalogo** (`docs/gsap/README.md`): 024 opposing_marquee, 046 letter_shuffle_reveal (nomi burger), 030 list_item_media_reveal con variante touch (menu), skew da velocità.
- **Call to action**: Sì: "Ordina ora" sempre visibile, "Vedi il menu" a metà, finale "Ordina il caos" + "Trova il truck". `<dialog>` concept.

## Video

- **Generatore**: Higgsfield, modello **MAGI-2** (`magi_2`), 12 s, 1080p, `generate_audio: false`, 30 crediti.
- **Keyframe**: `gpt_image_2_6_flare` high 2K 16:9 (2,25 crediti l'uno). Prima il frame finale (design del prodotto),
  poi il frame iniziale generato con il finale come `image_references`, per coerenza di prodotto, set e luce.
- **Job Higgsfield**: start `c021811c` · end `e10506fa` · video `e9c01c0e`.
- **Piano sequenza**: un'unica ripresa continua da 12 s che copre 0-2 / 2-5 / 5-9 / 9-12 s del prompt, nessun montaggio.
- **Nessun testo nei frame**.

Master video prompt (inglese, inviato a MAGI-2 con start frame + end frame):

```text
Single continuous shot, one uninterrupted 12-second take. No cuts, no transitions, no dissolves, no crossfades, no fades, no scene changes. Hyperrealistic food commercial CGI, macro photography, high contrast, physically based rendering, realistic fluid simulation. Same raw dark concrete void and same hard lighting setup for the whole clip: hard white top key, acid-yellow rim on one side, deep red rim on the other. 0-2s: a compact smash burger hangs motionless in the dark void, slowly rotating; a sudden shockwave. 2-5s: the burger explodes outward in spectacular slow motion into all its ingredients: brioche bun halves spin away, sesame seeds burst, pickles and onion rings fly, the beef patties separate; the camera rushes forward between the flying layers. 5-9s: the camera flies through the patties as they sear in mid-air with crispy lacy caramelized edges forming, sizzling grease vapour and sparks; molten cheddar expands like a glossy golden wave across the frame; streaks of burnt-orange sauce draw curved trajectories in space; the bun rotates around the camera. 9-12s: everything violently snaps back together with heavy impact, the camera pulls back and stops on a monumental smash burger, cheese dripping over the edges, smoke rising, a few sesame seeds and cheese droplets frozen in mid-air. Aggressive urban energy, extreme but continuous camera motion, realistic physics, consistent ingredients, no flickering, no random objects. No text, no letters, no logos, no packaging, no watermark.
```

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| hero | sequenza completa del concept | vedi sopra | 12,24 s | 30 | "taglio" a 9,04 s = ricomposizione violenta con motion blur, continua (verificata a 16 fps): OK, in linea con "si ricompongono violentemente" | `media/hero.mp4` (16:9, all-intra 1280 px, 24 fps), `media/hero-mobile.mp4` (ritaglio centrale 3:4, 720×960, all-intra) |

- **Integrazione**: scrub di `currentTime` (video all-intra: ogni fotogramma è un keyframe, seek istantaneo in avanti e indietro).
  Su mobile verticale si usa `hero-mobile.mp4`. `prefers-reduced-motion`: niente scrub, si mostra `hero-end.jpg` con il testo.
- **Verifica desktop e mobile**: fluidità dello scroll su entrambi.

## Storyboard

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | Hero | pin +450% (ScrollTrigger) | video scrub (12,24 s), 4 fasi | CONTROLLED / CHAOS gigante che esce dai bordi; le lettere esplodono con il burger (1,85 s); TUTTO SALTA. / BRUCIA E COLA. / BRUTAL. che sbatte all'impatto (9,05 s); scosse + flash su entrambi gli eventi, in avanti e indietro | tre tagli diagonali neri (bordo acid/rosso) chiudono l'inquadratura |
| 2 | Anatomia | pin +300% | burger 3D esploso, sesamo, gocce di cheddar, scintille, traiettorie di salsa, anello tipografico | SETTE STRATI. NESSUNA PIETÀ. + 7 etichette agganciate agli strati (proiezione 3D → HTML) | flash acid in ingresso e in uscita |
| 3 | Il menu | normale + pin 230vh del titolo | `key-end`, `detail-1/2`, `menu-chaos` (ritaglio dal video, 3,3 s) | marquee opposti (024), QUATTRO BURGER. ZERO DIPLOMAZIA. a lettere mescolate (046), nomi con scramble | marquee legati a velocità e verso dello scroll |
| 4 | La piastra | ~150vh | parallax a 3 piani (scroll + puntatore) | SMASH / SEAR / MELT | nastri di avvertimento + cambio a colore pieno (cemento) |
| 5 | Finale | 100vh | `hero-end.jpg` | ORDINA IL CAOS. + 2 CTA | maschera circolare che si apre con lo scroll |

### Regia tecnica (sviluppo)

- **Loader**: contatore Anton con progresso reale (font 12%, texture 3D 13%, download del video 75%), nastro di avvertimento.
  Il video hero si scarica con `fetch` in streaming e si monta come blob: è sempre "seekable" (anche senza richieste Range)
  e lo scrub non aspetta la rete. Poi il loader sale, CONTROLLED/CHAOS entrano lettera per lettera e c'è la prima scossa (< 2 s).
- **Scrub**: `currentTime` segue il progresso del pin (92% per il video, 8% per i tagli), un seek per frame al massimo,
  mai con `video.seeking`, solo con la hero attiva. HUD con timecode e fase (SOSPESO / ESPLOSIONE / PIASTRA / IMPATTO).
- **Skew da velocità**: tutti i titoli `.skew` si inclinano con la velocità dello scroll (±9°) e tornano dritti con inerzia.
- **Scena 3D** (Three.js, `sites/brutal/main.js` §2): brioche sopra `LatheGeometry` con texture procedurale lucida e 240 semi di
  sesamo istanziati sulla cupola (poi volano via); fascia salsa/cetrioli/cipolla e due polpette con bordo a pizzo (cilindri
  deformati) rivestiti con fasce ritagliate da `key-end` (`media/tex/*.webp`, MirroredRepeat senza cucitura); cetrioli e
  anelli di cipolla 3D che schizzano fuori; **due fette di cheddar in `ShaderMaterial`**: piano 96×96 con onda radiale che
  corre e colata oltre il bordo (gocce più lunghe in alcuni punti), luce calcolata con le derivate, rim acid/rosso.
  Narrazione sul pin: composto → esploso (camera in orbita e crane) → primo piano sul cheddar che fa l'onda mentre tre tubi
  di salsa si disegnano nello spazio e salgono le scintille → ricomposizione violenta (expo-in) con scossa, flash e sesamo
  che schizza → camera torna frontale. Luci acid/rosso/bianca che cambiano con lo scroll e col puntatore.
  Il canvas sta dentro la sezione e si spegne (`setActive(false)` + `visibility:hidden`) fuori scena.
- **Prodotto interattivo**: trascina per ruotare il burger (touch: `touch-action: pan-y`, quindi lo scroll verticale resta
  libero); **tieni premuto "SCHIACCIA"** (mouse, touch, Spazio/Invio) per lo smash (il burger si schiaccia e il cheddar
  cola), al rilascio esplode; le etichette A–G sono pulsanti: evidenziano e fanno vibrare lo strato.
- **Menu (030)**: su desktop l'immagine segue il puntatore e scorre dall'alto a ogni voce; su touch ogni voce ha la sua
  immagine in linea che si apre con un wipe (`clip-path: inset`) e la voce al centro dello schermo si accende in acid.
- **Navigazione**: barra nera fissa, voci mono tra quadre con scramble all'hover e voce attiva in acid, "ORDINA ORA" acid
  magnetico; mobile: un hamburger vero (pane acid, polpetta rossa) che apre il menu rosso a tutto schermo con maschera circolare.
- **CTA**: "Ordina ora" (nav, sempre visibile), "Vedi il menu" (fine hero), "Ordina il caos" e "Trova il truck" (finale):
  `<dialog>` modale con focus sul pulsante, Esc, clic fuori, ritorno del focus. Nessun form.
- **Movimento ridotto**: niente Lenis, niente pin né scrub; hero con `hero-end.jpg` e le quattro fasi impilate; burger 3D
  fermo ed esploso con le etichette. **Senza WebGL**: `noWebGLFallback()`, foto `key-end` e lista degli strati.
- **Mobile (390×844)**: `hero-mobile.mp4`, titoli impilati in alto e testo in basso, camera più lontana e burger spostato,
  etichette a destra senza linee, particelle a un terzo (sesamo 80, gocce 10, scintille 110), lista menu con immagini in linea.

## Esperienza v2 (loading, musica, HD)

- **Loader**: progresso reale in byte con `preload()` (video hero leggero 16:9 o 3:4 + poster HD, font, texture 3D);
  il video si monta come blob (scrub fluido da subito). Il numero Anton si riempie di acid dal basso, il burger si
  impila strato per strato (7 blocchi che cadono e sbattono sulla piastra), etichetta di fase con lettere mescolate.
  Timeout di sicurezza 12 s. Porta d'ingresso "ENTRA CON MUSICA" / "ENTRA IN SILENZIO" (`enterGate`), poi uscita
  coreografata: gli strati esplodono con flash rosso e scossa, i nastri scappano, tre lastre diagonali si aprono sulla
  hero. Nav, CONTROLLED/CHAOS e HUD entrano solo dopo l'ingresso. Movimento ridotto: uscita breve senza coreografia.
- **Musica**: `media/music.mp3` (originale, royalty-free) a volume 0,45, pulsante "AUDIO" nella nav (solo barre su
  mobile); si abbassa (duck) mentre è aperto il dialogo concept.
- **HD**: dopo l'ingresso `upgradeVideo` sostituisce il video con `media/hd/hero.mp4` (1080p) o `hd/hero-mobile.mp4`
  (1080×1440) allo stesso fotogramma; poster HD; `hd/hero-end.jpg` nel finale e nel movimento ridotto.
  Rigenerati dagli originali: texture del burger 3D (`media/tex/*.webp`, 2048 px da `raw/keyframes/brutal-end.png`,
  anisotropia massima anche per le texture procedurali) e `menu-chaos.webp` (864×1080 dal master 1080p).
- **Animazioni**: righe del menu che si aprono a saracinesca, foto della piastra con taglio e respiro in scrub,
  etichette mescolate all'ingresso delle sezioni, comandi dell'anatomia e CTA finali che sbattono dentro.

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
- [ ] 60 FPS desktop (non misurabile qui: solo GPU software, vedi note), fluidità dello scroll su mobile verificata solo in emulazione, fallback senza WebGL verificato
- [x] Caricamento ottimizzato e pesi entro i limiti
- [x] `prefers-reduced-motion`
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`)
- [x] Screenshot desktop e mobile controllati (`scripts/shots.mjs`)

## Stato e note

- Stato: **sviluppato, test locali OK** (`test-sites` PASS desktop + mobile, 0 errori, 0 404).
- URL: https://brutal-immersive-concept.netlify.app
- Pesi: pagina desktop ~7,1 MB (video 5,8 MB, immagini ≤ 355 KB l'una, texture 3D ~150 KB in totale); mobile usa il video da 4,6 MB.
- Verifiche fatte: screenshot desktop 1440×900 e mobile 390×844 di ogni sezione; scrub controllato a più punti
  (`currentTime` 0,66 → 1,98 → 3,97 → 7,28 → 10,59 s seguendo lo scroll); reduced motion, `<dialog>` (focus, Esc),
  menu mobile (apre, naviga, si chiude) e pagina senza WebGL controllati con Playwright.
- Perf (`scripts/perf.mjs`, 12 s, GPU software, macchina condivisa con altri agenti a load ~40): 1,3 fps, p95 4,4 s, 274 long task, seek medio 113 ms. Il dato è dominato dal carico della macchina e dal rendering WebGL su CPU, quindi non dice nulla di affidabile: la misura va rifatta a macchina scarica o su hardware vero. Lato codice: 3D spento fuori dalla sezione, un seek per frame, solo transform/opacity animati, nessun backdrop-filter, particelle a 1/3 su mobile.
- Limiti noti: i test girano su GPU software (swiftshader), quindi i 60 fps e la fluidità su un telefono vero restano da
  confermare su hardware reale. Durante il primo piano sul cheddar le etichette si fanno da parte di proposito.
- Autovalutazione (1-10, `docs/BRIEF.md` §8): impatto visivo 9 · originalità 9 · fedeltà al brand 9 · animazioni 9 ·
  qualità media 9 · fluidità scroll 8 (da confermare su hardware) · mobile 9 · prestazioni 8 · storytelling 9 · qualità complessiva 9.
