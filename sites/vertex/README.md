# VERTEX — Building the Impossible

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità), `docs/BRIEF.md` (regole operative) e
> `docs/IMMERSIVE-10.md` (prompt completo della collezione e differenze: brand immaginari, CTA a `<dialog>`).

## Prompt del progetto

Categoria 1 del prompt "Immersive Web Experiences — Creative Studio" (testo completo in `docs/IMMERSIVE-10.md`):

> 1. VERTEX — Costruzioni
>
> Concept: Building the Impossible
>
> Un terreno completamente vuoto, immerso in un paesaggio monumentale. La terra si apre, emergono le fondamenta, strutture metalliche si sollevano dal sottosuolo, colonne e travi si assemblano nello spazio, i piani crescono verticalmente, migliaia di pannelli di vetro si agganciano alla struttura.
>
> La telecamera ruota intorno all'edificio mentre questo prende vita, trasformandosi in un capolavoro architettonico futuristico.
>
> L'illuminazione passa gradualmente dall'alba alla sera. Nell'ultimo frame l'edificio è completo, illuminato e circondato da una città contemporanea.

## Dati del progetto

- **Brand**: VERTEX — impresa di costruzioni immaginaria specializzata in architetture verticali complesse. **Brand immaginario**: nomi, prodotti e dati sono di fantasia.
- **Settore** (`sector` in `sites.json`): `construction`
- **Sito ufficiale**: nessuno (brand immaginario).
- **Pubblico / obiettivo**: Developer, studi di architettura, investitori: deve trasmettere precisione ingegneristica e ambizione.
- **Materiali**: generati con Higgsfield in `sites/vertex/media/` (`key-start`, `key-end`, `detail-1`, `detail-2`, `hero.mp4`,
  `hero-mobile.mp4`), originali in `raw/keyframes/`, `raw/details/`, `raw/videos/` (non versionati).
- **Informazioni verificate**: non applicabile. Vietato inventare clienti reali, certificazioni, premi o risultati commerciali.

## Concept

- **Idea portante**: Lo scroll è il cantiere: la pagina parte da un terreno vuoto e finisce con una torre accesa in una città. Il visitatore "costruisce" scorrendo.
- **Prodotto eroe**: Torre a diagrid elicoidale in acciaio grafite e vetro, coronamento con linea arancio segnale.
- **Processo raccontato dallo scroll**: Terreno vuoto all'alba → scavo e fondazioni → struttura in acciaio → migliaia di pannelli di vetro → torre accesa al crepuscolo in una città.
- **Particelle**: Polvere di cantiere e scintille di saldatura (arancio) che salgono con la struttura.
- **Morphing / trasformazione**: Blueprint → solido: la torre Three.js nasce come disegno tecnico (linee) e si riempie di travi e vetri piano per piano; quote dimensionali SVG che si disegnano con lo scroll.
- **Palette e font**: graphite `#121417` · bone `#E9E6DF` · signal orange `#FF5A1F` · steel `#8C949C`. Font: **Archivo** (asse width, titoli espansi 125 %, 800) + **JetBrains Mono** (quote, coordinate, etichette).
- **Linguaggio visivo**: Disegno tecnico e cantiere: griglia millimetrata sottile, crocini di registro, coordinate, linee di quota che si tracciano, numerazione dei piani. Titoli espansi e pesanti, molto spazio.
- **Navigazione**: Rail verticale a sinistra a forma di **altimetro**: contatore dei piani che sale con lo scroll (00 → 64) e tacche per sezione cliccabili; in alto a destra pulsante "Avvia un progetto". Mobile: barra in basso con contatore e menu a tendina.
- **Scena Three.js**: Torre procedurale (InstancedMesh di travi diagonali + pannelli vetro) che si costruisce piano per piano legata allo scroll nella sezione pinnata "Il sistema"; camera in orbita; luce che passa da alba a crepuscolo (colore cielo, direzionale, emissive delle finestre). Prima linee (wireframe arancio) poi solido.
- **Effetti GSAP dal catalogo** (`docs/gsap/README.md`): 006 paragraph_highlight (manifesto), 011 horizontal_scroll (capacità), 046 letter_shuffle_reveal (numeri piani), SVG stroke per le quote.
- **Call to action**: Sì. Primaria sempre visibile "Avvia un progetto"; metà pagina "Scopri il metodo"; finale "Costruiamo il tuo impossibile" + "Parla con un ingegnere". Aprono un `<dialog>` concept (nessun form).

## Video

- **Generatore**: Higgsfield, modello **MAGI-2** (`magi_2`), 12 s, 1080p, `generate_audio: false`, 30 crediti.
- **Keyframe**: `gpt_image_2_6_flare` high 2K 16:9 (2,25 crediti l'uno). Prima il frame finale (design del prodotto),
  poi il frame iniziale generato con il finale come `image_references`, per coerenza di prodotto, set e luce.
- **Job Higgsfield**: start `cbb25c04` · end `55f176cf` · video `1b49b2aa`.
- **Piano sequenza**: un'unica ripresa continua da 12 s che copre 0-2 / 2-5 / 5-9 / 9-12 s del prompt, nessun montaggio.
- **Nessun testo nei frame**.

Master video prompt (inglese, inviato a MAGI-2 con start frame + end frame):

```text
Single continuous shot, one uninterrupted 12-second take. No cuts, no transitions, no dissolves, no crossfades, no fades, no scene changes. Photorealistic architectural CGI, high-end commercial film quality, physically based rendering, global illumination, volumetric light. The camera performs one slow, constant orbit of about 70 degrees to the right around the center of a vast elevated plateau framed by monumental mountain ridges, rising gently from 20 m to 40 m height, always looking at the same central point. 0-2s: magnetic opening on the empty plateau of raw earth at cold pale dawn, low mist, a few survey stakes; the ground starts to tremble and dust lifts. 2-5s: the earth splits open along straight lines, concrete foundations and graphite steel piles rise from the ground, steel columns and beams lift from the subsoil and lock together in mid-air with mechanical precision, sunlight warms to golden morning. 5-9s: the twisting diagrid tower grows floor by floor upward at accelerating pace, thousands of glass curtain-wall panels fly in and click onto the frame in waves, reflecting the moving sun; around the base a contemporary low-rise city of glass and concrete assembles itself; the light travels continuously from golden afternoon to sunset. 9-12s: the motion settles, the completed twisting skyscraper stands at blue-hour dusk, warm amber interior lights switching on floor by floor, a thin signal-orange light line glowing at the crown, the city lit around it. Consistent tower geometry, consistent mountains, smooth constant camera motion, realistic physics and inertia, temporal consistency, no flickering, no unintended morphing, no random objects. Clear sky above the tower. No text, no letters, no numbers, no logos, no signage, no watermark, no people.
```

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| hero | sequenza completa del concept | vedi sopra | 12,24 s | 30 | nessun taglio; "dissolvenza" segnalata a 9,2 s = cambio di luce continuo tramonto → blu (verificato fotogramma per fotogramma): OK | `media/hero.mp4` (16:9, all-intra 1280 px, 24 fps), `media/hero-mobile.mp4` (ritaglio centrale 3:4, 720×960, all-intra) |

- **Integrazione**: scrub di `currentTime` (video all-intra: ogni fotogramma è un keyframe, seek istantaneo in avanti e indietro).
  Su mobile verticale si usa `hero-mobile.mp4`. `prefers-reduced-motion`: niente scrub, si mostra `hero-end.jpg` con il testo.
- **Verifica desktop e mobile**: fluidità dello scroll su entrambi.

## Storyboard

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | Hero | 0-900vh pin (800 su mobile) | video scrub `hero.mp4` (12 s) | titolo "Building the Impossible" che emerge da una maschera al livello del suolo; 4 didascalie tecniche legate alle fasi del video | wipe orizzontale arancio |
| 2 | Manifesto | 150vh pin | polvere 3D | paragraph highlight | linee di quota |
| 3 | Il sistema | 400vh pin | torre Three.js che si costruisce, orbita camera, luce alba→sera | fasi: Scavo · Fondazioni · Struttura · Involucro | zoom-through nella facciata |
| 4 | Capacità | scroll orizzontale | immagini `detail-1/2`, key-start | card tecniche con quote | maschera a tendina |
| 5 | Metodo | normale | — | timeline con 5 step | cambio colore pieno → bone |
| 6 | La torre (modello) | 100vh | torre Three.js interattiva: trascinamento, vista Blueprint/Struttura/Completa, luce Alba/Giorno/Crepuscolo, 3 hotspot | titolo + configuratore | maschera circolare dal basso sul canvas |
| 7 | Coronamento (finale) | 100vh | `hero-end.jpg` | CTA grande + contatore 64 (046) | maschera inset che si apre |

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
- [ ] 60 FPS desktop, fluidità dello scroll su mobile verificata, fallback senza WebGL (fallback senza WebGL verificato; fps misurati solo su GPU software, vedi note)
- [x] Caricamento ottimizzato e pesi entro i limiti
- [x] `prefers-reduced-motion`
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`)
- [x] Screenshot desktop e mobile controllati (`scripts/shots.mjs`)

## Stato e note

- Stato: sviluppato, test locali OK (`test-sites` PASS desktop e mobile, nessun errore, nessun 404, 64 ScrollTrigger).
- URL: https://vertex-immersive-concept.netlify.app
- File: `index.html`, `style.css`, `main.js` (regia, scroll, navigazione, interazioni), `tower.js` (scena Three.js).
- Regia realizzata:
  - **Loader** con progresso reale (font, video, poster) che si apre come la terra: due metà che si separano lungo una linea arancio.
  - **Hero** pinnata 500vh: scrub di `hero.mp4`/`hero-mobile.mp4` (un seek per frame, mai durante `seeking`, nessun seek fuori sezione);
    titolo che emerge e poi riaffonda sotto la linea di suolo ±0,00; 4 didascalie sulle fasi 0-0.17 / 0.17-0.42 / 0.42-0.75 / 0.75-1;
    HUD tecnico (ora alba→crepuscolo, quota, avanzamento), barra delle fasi; wipe orizzontale arancio in uscita.
  - **Manifesto** pinnato 160vh: paragraph highlight (006) con parole che affondano e si accendono; polvere 3D e scintille sul canvas.
  - **Quota**: linee di quota SVG che si disegnano + "Il sistema" con letter shuffle (046).
  - **Il sistema** pinnato 400vh: torre procedurale (InstancedMesh di 588 travi diagrid, 64 solai, 1.536 lastre, interni accesi per piano)
    che nasce come blueprint arancio (LineSegments con drawRange dal basso + anello di scansione) e si riempie d'acciaio e vetro;
    scavo con lastre del terreno che sprofondano, pali e platea che salgono, città che cresce, scintille di saldatura sul fronte;
    camera in orbita che sale con la torre; cielo, sole, nebbia, matcap e luci da alba a crepuscolo; zoom-through nella facciata.
  - **Capacità**: scroll orizzontale pinnato (011) con lettere del titolo che si assestano, card con parallax interno, maschera di
    apertura, quote SVG che si disegnano, tilt al puntatore; CTA "Scopri il metodo".
  - **Metodo**: tendina a 6 lamelle che rivela il fondo bone, asse che si disegna, 5 passaggi, numeri fantasma in parallax.
  - **La torre**: configuratore interattivo (drag con inerzia, frecce da tastiera, vista e luce animate, 3 hotspot), rivelato da una
    maschera circolare sul canvas.
  - **Coronamento**: `hero-end.jpg` con maschera inset, CTA "Costruiamo il tuo impossibile" e "Parla con un ingegnere".
  - **Navigazione**: altimetro a sinistra (contatore piani 00→64, metri, ago, tacche cliccabili per sezione); su mobile barra in basso
    con contatore, sezione corrente e menu a tendina. CTA "Avvia un progetto" sempre visibile. Tutte le CTA aprono il `<dialog>` concept.
  - **Microinterazioni**: mirino a tutto schermo con coordinate, pulsanti magnetici, parallax del puntatore su 4 piani nella hero.
- Fluidità: canvas spento fuori da manifesto/sistema/torre (`setActive(false)` + `visibility:hidden`); niente PMREM (costava 4-8 s
  per frame su GPU software): riflessi in matcap ridisegnati per fascia oraria; finestre della città in shader; risoluzione dinamica
  del canvas se il frame supera ~30 ms; nessun `backdrop-filter`, nessun `mix-blend-mode`; particelle ridotte a ~1/3 su mobile.
- Misure: `perf.mjs` (GPU software SwiftShader, con altri agenti in parallelo sulla stessa macchina) 12,9 fps medi, seek medio 64 ms.
  Valori pessimistici: la fluidità reale a 60 fps su laptop e su telefono **non è verificata** su hardware vero.
- Reduced motion verificato: niente pin né scrub, `hero-end.jpg` al posto del video, sezioni in flusso, torre 3D statica e accesa.
- Senza WebGL verificato: `key-end.webp` nel sistema, `detail-1.webp` nella torre, comandi 3D nascosti.
- Nota test: `python3 -m http.server` non supporta le richieste Range, quindi il video non si sposta negli screenshot fatti con quel
  server; per `shots.mjs` è stato usato un server statico con Range (come quelli di `test-sites.mjs` e `perf.mjs`). Netlify le supporta.
- Peso al primo caricamento (desktop): ~5,7 MB di media + ~0,8 MB di librerie.
- Autovalutazione (1-10): impatto visivo 9 · originalità 9 · fedeltà al brand 9 · animazioni 9 · qualità media 9 · fluidità scroll 8
  (da confermare su hardware reale) · mobile 9 · prestazioni 8 · storytelling 9 · qualità complessiva 9.

## Esperienza v2 (loading, musica, HD)

- **Loader "rilievo del lotto"**: avanzamento reale in byte (`preload()` di `hero.mp4`/`hero-mobile.mp4` + poster HD); il
  prospetto tecnico della torre (profilo, 16 solai, diagrid, quota +268,80) si traccia dal basso con la percentuale, una linea di
  scansione arancio segue il piano in costruzione, contatori piano 00→64 / quota / %, lettere di VERTEX che salgono dal suolo.
  Il video hero è assegnato come URL blob (tutto in memoria: scrub fluido da subito). Timeout di sicurezza 12 s.
- **Porta d'ingresso** con "Entra con musica" / "Entra in silenzio" (pulsanti quadrati del brand); **uscita coreografata**: il
  disegno si accende d'arancio, la linea di suolo si traccia, la terra si apre in due e parte l'intro della hero (titolo,
  crocini, HUD, altimetro, header). Reduced motion: uscita in dissolvenza breve.
- **Musica**: `media/music.mp3` (originale, royalty-free) a volume 0,45, pulsante "Audio" con equalizzatore nell'header (solo icona
  su mobile); volume abbassato mentre è aperto il dialog delle CTA.
- **HD**: dopo l'ingresso `upgradeVideo()` sostituisce il video con `media/hd/hero.mp4` (1920) o `hero-mobile.mp4` (1080×1440);
  poster HD, `hd/hero-end.jpg` (1920) per reduced motion e coronamento; key/detail già a piena risoluzione (2688 / 1792×2240,
  attributi `width/height` aggiornati); matcap della torre a 256 px.
- **Animazioni**: etichette di sezione che si tracciano come quote, crocini e griglia del manifesto, ingresso a cascata del
  configuratore, contatori dei passaggi del metodo, nodi che scattano, inclinazione delle card capacità con la velocità di scroll.
- Verifica: `test-sites` PASS (desktop e mobile, zero errori); screenshot loader/porta/hero/scroll desktop 1440×900 e mobile
  390×844; audio in riproduzione dopo "Entra con musica", toggle che lo spegne, `video.dataset.hd === '1'`; reduced motion OK.

## Revisione v3 (richiesta del committente)

> https://vertex-immersive-concept.netlify.app/
>
> questo devi allungare la parte dell'hero con il vide (il video mi semrba che era piàù lungo) o e poi nel secondo blocco c'è un glitch
>
> fai effetti più wow nella parte iniziale  del sito

- **Hero più lunga**: pin da 500vh a **900vh** (800vh su mobile). Il video (12,24 s) occupa l'86 % della sezione e arriva
  all'ultimo fotogramma; poi una pausa sulla torre accesa e il passaggio. Prima il wipe copriva gli ultimi fotogrammi.
- **Glitch del manifesto risolto**: l'ingresso del paragrafo successivo partiva mentre il precedente stava ancora uscendo, e le
  righe si sovrapponevano; il primo paragrafo entrava con un tween a tempo che poteva finire dopo l'uscita scrubbata e
  riportarlo in vista. Ora ogni paragrafo esce del tutto (verso l'alto) prima che entri il successivo, e l'ingresso del primo è
  legato allo scroll. Pin del manifesto da 160 a 210vh.
- **Passaggio hero → manifesto**: il wipe arancio copre, dietro compare un fondo identico al manifesto (graphite + griglia), poi
  il wipe si ritira a destra. Niente più pannello arancio pieno che sale con lo scroll.
- **Effetti nuovi nella hero**: livella laser arancio che sale con la torre e segna la quota (+0,0 → +268,8 m); scintille di
  saldatura e pulviscolo dell'alba su canvas 2D (più fitti in fondazioni ed elevazione); numero di fase gigante a contorno con
  letter shuffle (00-03); push-in lento della camera sul video; didascalie che si aprono a maschera; intro con lettere del
  titolo in rotazione 3D e sfocatura, video che esce da una sovraesposizione, HUD che si traccia.
- Verifica: `test-sites --only=vertex` PASS; sequenze di screenshot desktop 1440×900 e mobile 390×844 ogni mezzo schermo su
  hero e manifesto; reduced motion invariato e senza errori.
