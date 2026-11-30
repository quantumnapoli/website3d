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
| 1 | Hero | 0-500vh pin | video scrub `hero.mp4` (12 s) | titolo "Building the Impossible" che emerge da una maschera al livello del suolo; 4 didascalie tecniche legate alle fasi del video | wipe orizzontale arancio |
| 2 | Manifesto | 150vh pin | polvere 3D | paragraph highlight | linee di quota |
| 3 | Il sistema | 400vh pin | torre Three.js che si costruisce, orbita camera, luce alba→sera | fasi: Scavo · Fondazioni · Struttura · Involucro | zoom-through nella facciata |
| 4 | Capacità | scroll orizzontale | immagini `detail-1/2`, key-start | card tecniche con quote | maschera a tendina |
| 5 | Metodo | normale | — | timeline con 5 step | cambio colore pieno → bone |
| 6 | Finale | 100vh | `hero-end.jpg` / torre accesa | CTA grande | — |

## Checklist (da `docs/PROMPT-BASE.md`)

- [ ] Video di background fotorealistico, scroll-driven (MAGI-2, piano sequenza, nessun testo nei frame)
- [ ] Scena Three.js narrativa con camera movement
- [ ] Parallax multilivello (≥ 3 piani)
- [ ] Morphing
- [ ] Transizioni non banali tra le scene
- [ ] Reveal tipografici
- [ ] Almeno una sezione pinned
- [ ] Illuminazione dinamica e profondità
- [ ] Effetti particellari
- [ ] Microinterazioni (cursore, hover, puntatore)
- [ ] Sezione prodotto interattiva
- [ ] 60 FPS desktop, fluidità dello scroll su mobile verificata, fallback senza WebGL
- [ ] Caricamento ottimizzato e pesi entro i limiti
- [ ] `prefers-reduced-motion`
- [ ] Zero errori in console e zero 404 (`scripts/test-sites.mjs`)
- [ ] Screenshot desktop e mobile controllati (`scripts/shots.mjs`)

## Stato e note

- Stato: media pronti, sviluppo in corso.
- URL: non pubblicato.
- Autovalutazione: —
