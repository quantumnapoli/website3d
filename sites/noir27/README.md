# NOIR 27 — The Birth of a Scent

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità), `docs/BRIEF.md` (regole operative) e
> `docs/IMMERSIVE-10.md` (prompt completo della collezione e differenze: brand immaginari, CTA a `<dialog>`).

## Prompt del progetto

Categoria 3 del prompt "Immersive Web Experiences — Creative Studio" (testo completo in `docs/IMMERSIVE-10.md`):

> 3. NOIR 27 — Profumeria
>
> Concept: The Birth of a Scent
>
> Nel buio assoluto, una goccia di essenza rimane sospesa. La telecamera entra nella goccia e scopre un universo microscopico di petali, spezie, legni preziosi e particelle luminose.
>
> Gli ingredienti si fondono in una scultura liquida che assume progressivamente la forma di un flacone di profumo.
>
> Il vetro si solidifica, il tappo si assembla e il prodotto emerge da una superficie nera riflettente.
>
> Estetica luxury, sensoriale, sofisticata.

## Dati del progetto

- **Brand**: NOIR 27 — maison di profumeria immaginaria; la fragranza si chiama N°27. **Brand immaginario**: nomi, prodotti e dati sono di fantasia.
- **Settore** (`sector` in `sites.json`): `fragrance`
- **Sito ufficiale**: nessuno (brand immaginario).
- **Pubblico / obiettivo**: Pubblico luxury: sensorialità, mistero, lentezza.
- **Materiali**: generati con Higgsfield in `sites/noir27/media/` (`key-start`, `key-end`, `detail-1`, `detail-2`, `hero.mp4`,
  `hero-mobile.mp4`), originali in `raw/keyframes/`, `raw/details/`, `raw/videos/` (non versionati).
- **Informazioni verificate**: non applicabile. Vietato inventare clienti reali, certificazioni, premi o risultati commerciali.

## Concept

- **Idea portante**: La nascita di un profumo vista dall'interno di una goccia: dal buio assoluto agli ingredienti, fino al flacone che emerge dallo specchio nero.
- **Prodotto eroe**: Flacone monolitico sfaccettato in vetro nero fumé, essenza ambra, tappo in oro spazzolato a pietra spaccata.
- **Processo raccontato dallo scroll**: Goccia sospesa → dentro la goccia (petali, spezie, legni, luce) → scultura liquida → vetro che si solidifica → tappo → flacone sullo specchio nero.
- **Particelle**: Particelle d'oro luminose (le "note") che orbitano e cambiano colore per nota.
- **Morphing / trasformazione**: Goccia Three.js (MeshPhysicalMaterial con trasmissione, vertici deformati da noise) che si trasforma con morph target nel flacone sfaccettato.
- **Palette e font**: void `#050505` · amber `#B8752A` · gold `#D9B26F` · bone `#F3EDE4` · rose noir `#5A1626`. Font: **Bodoni Moda** (italic, alto contrasto) + **Jost** (maiuscolo spaziato).
- **Linguaggio visivo**: Asse centrale e simmetria, nero quasi totale, dettagli tipografici minuscoli ma leggibili, filetti d'oro, numerazione N°27.
- **Navigazione**: Quasi invisibile: "N°27" in alto a sinistra, una sottile linea d'oro di progresso in alto; menu (Fragranza · Note · Rituale) che appare al passaggio; CTA "Richiedi un campione".
- **Scena Three.js**: Goccia → flacone (morph target) nella sezione pinnata "La goccia"; luce che segue il puntatore; particelle d'oro. Nella sezione prodotto il flacone si ruota trascinando (pointer + touch).
- **Effetti GSAP dal catalogo** (`docs/gsap/README.md`): 006 paragraph_highlight, 009 sentence_reveal, 044 spotlight_reveal (variante touch: rivelazione a scroll), 048 rotazione prodotto.
- **Call to action**: Sì: "Richiedi un campione" (nav), "Scopri le note" a metà, finale "Scopri la fragranza". `<dialog>` concept.

## Video

- **Generatore**: Higgsfield, modello **MAGI-2** (`magi_2`), 12 s, 1080p, `generate_audio: false`, 30 crediti.
- **Keyframe**: `gpt_image_2_6_flare` high 2K 16:9 (2,25 crediti l'uno). Prima il frame finale (design del prodotto),
  poi il frame iniziale generato con il finale come `image_references`, per coerenza di prodotto, set e luce.
- **Job Higgsfield**: start `fb4ddbfb` · end `519387ba` · video `8ef5a586`.
- **Piano sequenza**: un'unica ripresa continua da 12 s che copre 0-2 / 2-5 / 5-9 / 9-12 s del prompt, nessun montaggio.
- **Nessun testo nei frame**.

Master video prompt (inglese, inviato a MAGI-2 con start frame + end frame):

```text
Single continuous shot, one uninterrupted 12-second take. No cuts, no transitions, no dissolves, no crossfades, no fades, no scene changes. Luxury perfume commercial, photorealistic CGI macro, physically based rendering, realistic refraction, caustics and reflections, controlled shallow depth of field, absolute black background and warm gold rim light for the whole clip. 0-2s: in absolute darkness a single drop of glowing amber essence hangs suspended, perfectly spherical, a rose petal and spices faintly visible inside; the camera slowly pushes in. 2-5s: the camera continues pushing in and enters the drop through its surface; inside, a microscopic amber universe: drifting dark rose petals, pink peppercorns, saffron threads, slivers of precious oud wood and tiny luminous golden particles floating in slow motion. 5-9s: the camera slowly pulls back while the ingredients spiral and melt together into a viscous liquid sculpture of amber and black that twists in the air and progressively takes the shape of a faceted monolithic perfume bottle; the liquid edges harden into thick smoked-black glass with sharp facets. 9-12s: the glass solidifies completely with amber liquid glowing inside, a heavy brushed-gold cap shaped like a split stone assembles on top from floating fragments, and the finished bottle rises upright out of a flat black liquid-mirror surface with gentle concentric ripples, a dark rose petal floating in the air. Slow, sensual, sophisticated pace, one continuous camera move, consistent geometry, no flickering, no unintended morphing, no random objects. No text, no letters, no logo, no engraving, no label, no watermark.
```

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| hero | sequenza completa del concept | vedi sopra | 12,24 s | 30 | OK, nessun taglio né dissolvenza | `media/hero.mp4` (16:9, all-intra 1280 px, 24 fps), `media/hero-mobile.mp4` (ritaglio centrale 3:4, 720×960, all-intra) |

- **Integrazione**: scrub di `currentTime` (video all-intra: ogni fotogramma è un keyframe, seek istantaneo in avanti e indietro).
  Su mobile verticale si usa `hero-mobile.mp4`. `prefers-reduced-motion`: niente scrub, si mostra `hero-end.jpg` con il testo.
- **Verifica desktop e mobile**: fluidità dello scroll su entrambi.

## Storyboard

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | Hero | 0-500vh pin | video scrub (12 s) goccia → flacone | N°27 / The Birth of a Scent, sentence reveal per fase | chiusura a iride |
| 2 | Nel buio | 150vh pin | particelle d'oro | paragraph highlight | — |
| 3 | La goccia | 300vh pin | Three.js goccia → flacone, luce al puntatore | nome della fase | zoom dentro la goccia |
| 4 | Le note | 300vh pin | `detail-1` con spotlight | testa · cuore · fondo | colore per nota |
| 5 | Il flacone | normale | flacone 3D ruotabile + `detail-2` | scheda prodotto di fantasia | riflesso |
| 6 | Finale | 100vh | `hero-end.jpg` | CTA | — |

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
