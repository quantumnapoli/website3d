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
| 1 | Hero | 500vh (pin 400vh) | video scrub (12 s) goccia → flacone, polvere d'oro su un piano a parte | wordmark NOIR · 27 diviso ai lati della goccia, poi frasi per fase (009) | chiusura a iride con anello d'oro |
| 2 | Nel buio | 250vh (pin 150vh) | particelle d'oro (Three.js) che lentamente convergono | paragraph highlight (006) | — |
| 3 | La goccia | 400vh (pin 300vh) | Three.js goccia → flacone (morph target), tappo che si assembla, specchio nero, luce al puntatore | nome della fase (Sospensione · Fusione · Vetro · Sigillo) | zoom dentro l'essenza → colore pieno ambra |
| 4 | Le note | 400vh (pin 300vh) | `detail-1` con spotlight (044), particelle che cambiano colore per nota | Testa · Cuore · Fondo | colore pieno per nota |
| 5 | Il flacone | normale | flacone 3D ruotabile (drag/touch, frecce, 048 a scroll) + hotspot + `detail-2` | scheda prodotto di fantasia | riflesso |
| 6 | Finale | 100vh | `hero-end.jpg` | titolo diviso ai lati del flacone, CTA | apertura dalla linea d'orizzonte |

## Realizzazione

- **File**: `index.html`, `style.css`, `main.js` (regia, scroll, interazioni), `scene.js` (scena Three.js). Nessun build step.
- **Navigazione**: "N°27" in alto a sinistra, linea d'oro di progresso in alto, menu Fragranza · Note · Rituale che compare
  quando il puntatore passa vicino al bordo alto o quando si torna su (e col focus da tastiera), CTA "Richiedi un campione"
  sempre visibile. Su mobile: pulsante "Indice" che apre un menu a tutto schermo con apertura a iride.
- **Loader**: progresso reale sui byte del video hero (scaricato via `fetch` in streaming e servito come blob: seek istantanei
  in entrambe le direzioni anche senza richieste Range) + font. Poi l'asse d'oro si traccia e il wordmark sale ai lati della goccia (< 2 s).
- **Hero**: `currentTime` segue il pin (un seek per frame, mai durante `seeking`, nessun seek fuori dall'hero). Testi su
  0-0.17 / 0.17-0.42 / 0.42-0.75 / 0.75-1 del video, contatore "fase / secondi". Parallax a 3 piani col puntatore
  (video, polvere d'oro, testo) + spinta del video e salita della polvere a scroll.
- **Scena 3D** (`scene.js`): sfera → flacone a 9 lati irregolari e 3 fasce ruotate (27 facce, normali per faccia),
  morph target su posizioni e normali; vertici della goccia mossi da noise; ingredienti dentro la goccia (pepe rosa, petali,
  zafferano, oud) illuminati da una luce interna, che si sciolgono nell'essenza; guscio di vetro con fresnel che passa da
  perla d'ambra a vetro fumé; tappo d'ottone a pietra spaccata che si assembla da frammenti; specchio nero con onde e
  riflesso; particelle d'oro con orbite calcolate nello shader e colore per nota; ambiente PMREM procedurale (softbox e
  strisce d'oro); luce che segue il puntatore (su touch orbita da sola). Camera: dolly e orbita a scroll, poi zoom
  attraverso il flacone. Canvas spento (`setActive(false)` + `visibility:hidden`) durante hero e finale.
- **Prestazioni**: niente trasmissione fisica (raddoppiava il render della scena e rigenerava le mipmap a ogni frame):
  il vetro è un guscio con fresnel. A morph concluso il flacone usa una geometria statica "cotta" (nessun morph target);
  entrambe le varianti sono precompilate. Il flacone fuori schermo non si disegna; la maschera dello spotlight si
  ridisegna solo quando si muove; particelle 820 desktop / 260 mobile.
- **Interazione prodotto**: drag con inerzia (pointer + touch, `touch-action: pan-y` per non bloccare lo scroll verticale),
  frecce da tastiera, rotazione legata allo scroll (048), 3 hotspot proiettati dal 3D (tappo, vetro, essenza) che ruotano il
  flacone e mostrano una didascalia (`aria-live`).
- **CTA**: "Richiedi un campione" (nav e finale), "Scopri le note" (sezione note), "Scopri la fragranza" (finale): aprono un
  `<dialog>` modale (focus su "Chiudi", Esc, clic fuori, ritorno del focus al pulsante). Pulsanti ≥ 44 px, riempimento
  dal basso, magnetismo col puntatore.
- **Movimento ridotto**: nessuno smooth scroll né scrub né pin, video non scaricato e sostituito da `hero-end.jpg`, tutte le
  fasi e le note visibili, flacone 3D statico posato nelle sezioni. **Senza WebGL**: `noWebGLFallback()`, immagini statiche
  (`key-end.webp`, `detail-2.webp`) al posto della scena.
- **Pesi**: desktop ~5,7 MB (video 4,2 MB), mobile ~5,1 MB (video 3,6 MB); immagini webp ≤ 230 KB, `loading="lazy"` sotto la piega.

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
      fps misurati solo su GPU software (vedi note), 60 fps su hardware reale non verificabile da qui
- [x] Caricamento ottimizzato e pesi entro i limiti
- [x] `prefers-reduced-motion`
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`)
- [x] Screenshot desktop e mobile controllati (`scripts/shots.mjs`)

## Stato e note

- Stato: sviluppato, test locali OK (`test-sites` PASS desktop e mobile, 0 errori, 0 404).
- URL: https://noir27-immersive-concept.netlify.app
- Verifiche eseguite: screenshot `shots.mjs` desktop 1440×900 e mobile 390×844 di ogni sezione; controlli mirati su
  loader, ingresso, iride, zoom nell'essenza, drag del flacone, menu che compare, dialog (focus, Esc, ritorno del focus),
  menu mobile, `prefers-reduced-motion` e senza WebGL (nessun errore in nessuna modalità).
- Prestazioni (`perf.mjs`, Chromium headless con SwiftShader, valori pessimistici e macchina condivisa con altri agenti):
  desktop 30,6 fps, frame > 50 ms 16 %; mobile 45,5 fps, frame > 50 ms 4 %; seek video medio 7-11 ms.
  Le sezioni col flacone 3D grande sono le più costose sul renderer software (illuminazione per pixel); hero, buio, note
  e finale stanno a 40-60 fps anche lì.
- Problemi aperti: nessuno bloccante. Gli spigoli delle facce del flacone mostrano una leggera seghettatura dove le
  fasce ruotate si incontrano (visibile solo da vicino).
- Autovalutazione (`docs/BRIEF.md` §8): impatto visivo 9 · originalità 9 · fedeltà al brand/concept 9 · animazioni 9 ·
  qualità media 9 · fluidità scroll 8 · mobile 9 · prestazioni 8 · storytelling 9 · qualità complessiva 9.
  Fluidità e prestazioni a 8 perché il 60 fps è verificato solo in modo relativo (GPU software).

## Esperienza v2 (loading, musica, HD)

- **Loader "la goccia si riempie"**: avanzamento reale in byte (`preload()` di `hero.mp4`/`hero-mobile.mp4` + poster HD);
  il livello d'ambra sale nella goccia (onda animata, riflesso), l'asse d'oro si riempie sopra e sotto il blocco di testo,
  contatore %, N°27 che sale lettera per lettera, pulviscolo dorato e le tre famiglie di note (Testa, Cuore, Fondo) che si
  accendono in sequenza. Il video hero è assegnato come URL blob (scrub fluido da subito). Timeout di sicurezza 12 s.
- **Porta d'ingresso** con "Entra con musica" / "Entra in silenzio" (pulsante oro pieno e pulsante a filo); **uscita
  coreografata**: la goccia piena cade lungo l'asse fino al centro, un'onda d'oro si allarga e il buio si apre in due ante,
  poi parte l'intro della hero (asse, wordmark NOIR / 27, payoff, nav). Reduced motion: uscita in dissolvenza breve.
- **Musica**: `media/music.mp3` (originale, royalty-free) a volume 0,45, pulsante "Musica" quadrato oro nella nav (solo
  icona su mobile, dove la CTA si accorcia in "Campione"); volume abbassato mentre è aperto il dialog delle CTA.
- **HD**: dopo l'ingresso `upgradeVideo()` sostituisce il video con `media/hd/hero.mp4` (1920) o `hero-mobile.mp4`
  (1080×1440); poster HD e `hd/hero-end.jpg` per reduced motion; key/detail già a piena risoluzione (2688×1520 /
  1792×2240, attributi `width/height` aggiornati). `raw/noir27` non contiene originali migliori di quelli già in uso.
- **Animazioni**: occhielli che si stringono come una nota che arriva, schede tecniche del flacone che entrano dai lati
  verso l'asse, punti d'oro che sbocciano in cascata (classe CSS, perché posizione e opacità le scrive il render 3D),
  testo del riflesso, CTA finali in cascata.
- Verifica: `test-sites` PASS (desktop e mobile, zero errori); screenshot loader/porta/uscita/hero/scroll desktop 1440×900
  e mobile 390×844; audio in riproduzione dopo "Entra con musica", toggle che lo spegne, `video.dataset.hd === '1'`;
  reduced motion OK (uscita ~0,3 s).
