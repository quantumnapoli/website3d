# ABYSS — Born from the Ocean

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità), `docs/BRIEF.md` (regole operative) e
> `docs/IMMERSIVE-10.md` (prompt completo della collezione e differenze: brand immaginari, CTA a `<dialog>`).

## Prompt del progetto

Categoria 7 del prompt "Immersive Web Experiences — Creative Studio" (testo completo in `docs/IMMERSIVE-10.md`):

> 7. ABYSS — Nautica
>
> Concept: Born from the Ocean
>
> La telecamera viaggia sotto la superficie dell'oceano, tra correnti, bolle e raggi di luce.
>
> Dal fondale emerge una struttura metallica che si trasforma nello scafo di uno yacht futuristico. I componenti si assemblano mentre l'imbarcazione risale verso la superficie.
>
> Lo yacht rompe la superficie dell'acqua, emerge completamente e accelera verso l'orizzonte.
>
> L'ultimo frame mostra l'imbarcazione in mare aperto, con una prospettiva cinematografica monumentale.

## Dati del progetto

- **Brand**: ABYSS — cantiere nautico immaginario; lo yacht concept si chiama ABYSS 48. **Brand immaginario**: nomi, prodotti e dati sono di fantasia.
- **Settore** (`sector` in `sites.json`): `nautical`
- **Sito ufficiale**: nessuno (brand immaginario).
- **Pubblico / obiettivo**: Armatori e appassionati di nautica: ingegneria, mare, monumentalità.
- **Materiali**: generati con Higgsfield in `sites/abyss/media/` (`key-start`, `key-end`, `detail-1`, `detail-2`, `hero.mp4`,
  `hero-mobile.mp4`), originali in `raw/keyframes/`, `raw/details/`, `raw/videos/` (non versionati).
- **Informazioni verificate**: non applicabile. Vietato inventare clienti reali, certificazioni, premi o risultati commerciali.

## Concept

- **Idea portante**: Una risalita: lo scroll porta dal fondale alla superficie, dove nasce lo yacht.
- **Prodotto eroe**: Superyacht con scafo a lama in titanio, fasce di vetro scuro, linee di luce ciano bioluminescente.
- **Processo raccontato dallo scroll**: Fondale e raggi di luce → frammenti metallici che si assemblano nello scafo → risalita → rottura della superficie → mare aperto.
- **Particelle**: Bolle che salgono (instanced) e sospensione marina.
- **Morphing / trasformazione**: Scafo procedurale Three.js assemblato da piastre che arrivano dal buio e si incastrano; transizione attraverso la superficie dell'acqua in shader.
- **Palette e font**: abyss `#020B14` · navy `#0A2540` · titanium `#9AA4AD` · cyan `#33F0FF` · foam `#F2F6F8`. Font: **Syne** + **Geist Mono**.
- **Linguaggio visivo**: Profondimetro e sonar: la pagina è una risalita da −3000 m a 0 m, i colori schiariscono, cerchi sonar, linee di livello batimetriche.
- **Navigazione**: Profondimetro a destra (profondità in metri legata allo scroll, tacche per sezione); wordmark a sinistra; CTA "Prova in mare".
- **Scena Three.js**: Scena subacquea: caustiche in shader, bolle, raggi divini, scafo che si assembla nella sezione pinnata; attraversamento della superficie verso il finale.
- **Effetti GSAP dal catalogo** (`docs/gsap/README.md`): 011 horizontal_scroll (galleria), 009 sentence_reveal, hotspot sonar (tap/hover) sulla scheda tecnica.
- **Call to action**: Sì: "Prenota una prova in mare" (nav e finale), "Scheda tecnica" a metà. `<dialog>` concept.

## Video

- **Generatore**: Higgsfield, modello **MAGI-2** (`magi_2`), 12 s, 1080p, `generate_audio: false`, 30 crediti.
- **Keyframe**: `gpt_image_2_6_flare` high 2K 16:9 (2,25 crediti l'uno). Prima il frame finale (design del prodotto),
  poi il frame iniziale generato con il finale come `image_references`, per coerenza di prodotto, set e luce.
- **Job Higgsfield**: start `3f8068c8` · end `bd12a1c5` · video v1 `a7360d94` (scartato) · v2 `58f1f121`.
- **Piano sequenza**: un'unica ripresa continua da 12 s che copre 0-2 / 2-5 / 5-9 / 9-12 s del prompt, nessun montaggio.
- **Nessun testo nei frame**.

Master video prompt della v2 (inglese, inviato a MAGI-2 con il solo start frame: con l'end frame la v1 sfumava tra sott'acqua e superficie):

```text
Single continuous shot, one uninterrupted 12-second take filmed by one camera that never stops and never cuts. No cuts, no dissolves, no crossfades, no double exposure, no fades, no scene changes. Photorealistic CGI, high-end commercial film quality, realistic water simulation, volumetric light. 0-2s: deep underwater in the open ocean, god rays piercing from the silver surface above, bubbles rising, particles drifting in the current; the camera glides forward over the dark seafloor toward angular titanium-grey metallic fragments with thin bioluminescent cyan light lines. 2-5s: the fragments lift off the seafloor, kicking up sand, and lock together in front of the camera into the long knife-like hull of a futuristic superyacht with dark glass bands and cyan light lines. 5-9s: the completed hull rises steadily toward the bright surface and the camera rises with it at the same speed, following it closely from the side through columns of bubbles, the water getting brighter. 9-12s: the camera physically breaks through the water surface together with the yacht: for a moment the waterline crosses the lens with droplets on the glass, then the camera is just above the waves; the yacht bursts out in a massive splash of white spray and accelerates away toward the horizon across the deep navy open sea, leaving a white wake under an overcast silver sky with a shaft of sunlight, low monumental three-quarter view. The same yacht from start to end, consistent hull design, smooth continuous camera motion, realistic splash physics, no flickering, no random objects. No text, no letters, no logos, no hull numbers, no flags, no watermark, no people.
```

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| hero | sequenza completa del concept | vedi sopra | 12,24 s | 30 | v1 SCARTATA: dissolvenza reale a 9,4 s tra yacht subacqueo e superficie. v2 (solo start frame, passaggio fisico della camera attraverso la linea d'acqua): un picco a 9,08 s = la linea d'acqua che attraversa l'obiettivo, ripresa continua: OK | `media/hero.mp4` (16:9, all-intra 1280 px, 24 fps), `media/hero-mobile.mp4` (ritaglio centrale 3:4, 720×960, all-intra) |

- **Integrazione**: scrub di `currentTime` (video all-intra: ogni fotogramma è un keyframe, seek istantaneo in avanti e indietro).
  Su mobile verticale si usa `hero-mobile.mp4`. `prefers-reduced-motion`: niente scrub, si mostra `hero-end.jpg` con il testo.
- **Verifica desktop e mobile**: fluidità dello scroll su entrambi.

## Storyboard

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | Hero | 0-500vh pin | video scrub (12 s) | BORN FROM THE OCEAN, profondità che diminuisce | superficie dell'acqua |
| 2 | Profondità | 150vh | bolle 3D | sentence reveal | — |
| 3 | Assemblaggio | 350vh pin | scafo Three.js che si assembla | fasi | risalita |
| 4 | Scheda | normale | sonar con hotspot, `detail-2` | dati concept dichiarati come tali | — |
| 5 | Mare aperto | scroll orizzontale | `detail-1`, key-end | didascalie | onda |
| 6 | Finale | 100vh | `hero-end.jpg` | CTA | — |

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
- [ ] 60 FPS desktop, fluidità dello scroll su mobile verificata, fallback senza WebGL — fallback verificato; fps misurati solo su GPU software (vedi note), 60 fps su hardware reale da confermare
- [x] Caricamento ottimizzato e pesi entro i limiti
- [x] `prefers-reduced-motion`
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`)
- [x] Screenshot desktop e mobile controllati (`scripts/shots.mjs`)

## Stato e note

- Stato: **sviluppato, test locali OK** (`test-sites` PASS desktop e mobile, 0 errori console, 0 risorse 404).
- URL: https://abyss-immersive-concept.netlify.app

### Cosa c'è (regia)

| # | Sezione (`id`) | Scroll | Cosa succede |
|---|---|---|---|
| 1 | `#hero` | pin 520vh | `hero.mp4` (o `hero-mobile.mp4` in verticale) in scrub bidirezionale sull'86% del pin: un seek per frame, mai durante `seeking`, nessun seek fuori dall'hero. Quattro fasi di testo sincronizzate (0-0.17 / 0.17-0.42 / 0.42-0.75 / 0.75-1 del video). Wordmark che entra lettera per lettera e si scioglie verso l'alto come bolle; anelli sonar. Nel restante 14% **immersione in shader**: la linea d'acqua sale dal basso e copre il video (canvas WebGL trasparente sopra il layer video). |
| 2 | `#profondita` | pin 340vh | Effetto **009 sentence_reveal** riscritto ("Torniamo giù." → "Qui nasce ogni ABYSS."). La camera 3D affonda da −30 a −3000 m: la luce si spegne, raggi divini che svaniscono, neve marina e bolle che salgono (parallax naturale), le piastre dello scafo intraviste nel buio. |
| 3 | `#assemblaggio` | pin 430vh | **Scafo procedurale ABYSS 48** (Three.js, shader propri): ~375 piastre che arrivano dal buio ruotando e si incastrano (bordi ciano in viaggio, lampo all'aggancio), scansione sonar che corre sullo scafo, linee di luce che si accendono da poppa a prua, poi lo scafo si stacca dal fondale. Camera in orbita, key light che ruota e cambia colore, caustiche, ombra di contatto sul fondale. Contatore piastre e quattro passi di testo. |
| 4 | `#scheda` | normale | Sonar SVG con sweep (gira solo quando la sezione è a schermo) e **4 hotspot** (hover, tap, focus da tastiera; pingano quando passa lo sweep) con pannello `aria-live`; `detail-2` con tilt; dati concept dichiarati come tali; CTA "Scheda tecnica". Tre piani di parallax (scroll + puntatore) più il fondo 3D. |
| 5 | `#superficie` | 260vh sticky | **Attraversamento della superficie in shader**: la linea d'acqua (rifrazione, menisco) scende sull'obiettivo, cielo coperto e mare sopra, gocce sul vetro; la quota arriva a 0 m e il tema dell'interfaccia passa al chiaro. |
| 6 | `#mare-aperto` | pin orizzontale | Effetto **011 horizontal_scroll** riscritto: "Mare / aperto" con lettere che si assestano (elastic), `detail-1` e `key-end` con parallax interno, didascalie su un terzo piano. |
| 7 | `#finale` | 110vh | Onda SVG che cresce e cambia forma (morph dei path) sul bordo, `hero-end` con parallax, CTA "Prenota una prova in mare". |

- **Navigazione**: wordmark a sinistra, CTA "Prova in mare" a destra, **profondimetro** fisso a destra: indicatore che sale con la
  pagina (la pagina è una risalita), quota live in metri, zona oceanica (batipelagica, mesopelagica, epipelagica) e pressione
  (1 bar ogni 10 m), tacche cliccabili per sezione (le sezioni pinnate si raggiungono tramite lo spacer). Su mobile: rail
  sottile, quota nella barra in alto che apre l'"Indice delle quote" (`<dialog>` a tutto schermo).
- **CTA**: tutte aprono il `<dialog>` concept (focus sul pulsante Chiudi, Esc, click fuori, focus restituito al pulsante).
- **Microinterazioni**: cursore-reticolo sonar con ping al click (variante touch: ping al tocco sul sonar), pulsanti magnetici,
  tilt sulla foto, parallax del puntatore su video, anelli e wordmark.
- **Movimento ridotto**: niente pin, scrub, smooth scroll né video (`hero-end` con i testi), 3D statico (scafo assemblato,
  render fermo dopo pochi frame), galleria in colonna. **Senza WebGL**: `noWebGLFallback()`, `key-start` come fondo di
  abisso e cantiere, gradiente sulla superficie. Entrambi verificati con screenshot.
- **Media**: derivati webp creati localmente (`key-end-1600`, `key-start-1600`, `detail-1-900`, `detail-2-900`, `hero-end`):
  nessuna immagine supera 2× la dimensione mostrata, tutte < 400 KB, `loading="lazy"` sotto la piega.
- **Fluidità**: canvas spento (`setActive(false)` + `visibility:hidden`) durante il video e dopo la superficie; fondo shader a
  mezza risoluzione (0,45× su mobile); particelle mobile ≤ 1/3 (70 bolle, 320 punti contro 220/950); solo transform/opacity
  animati; nessun `backdrop-filter`, nessun `mix-blend-mode`.
- **Perf** (`scripts/perf.mjs`, SwiftShader, valori pessimistici): desktop 7,1 fps (noir27 sulla stessa macchina: 8,1),
  mobile 25,4 fps (noir27: 19), seek video medio 190 ms desktop / 43 ms mobile. Nelle sezioni 3D il costo è dominato dalla
  rilettura del canvas della GPU software; sezioni senza 3D a 60 fps. 60 fps su hardware reale non ancora verificati.
- **Problemi noti**: nessun bloccante. Su desktop la metà dello schermo con l'aria (sole e cielo) è uno shader, non il video:
  è coerente con `hero-end` ma meno ricca del fotogramma reale.

### Autovalutazione (`docs/BRIEF.md` §8)

| Criterio | Voto |
|---|---|
| Impatto visivo | 9 |
| Originalità | 9 |
| Fedeltà al brand | 9 |
| Animazioni | 9 |
| Qualità media | 9 |
| Fluidità scroll | 8 (misurata solo su GPU software) |
| Mobile | 9 |
| Prestazioni | 8 |
| Storytelling | 9 |
| Qualità complessiva | 9 |

## Esperienza v2 (loading, musica, HD)

- **Loading "la discesa"**: avanzamento reale in byte con `preload()` (video hero leggero, poster HD, font, pesati
  0,82/0,10/0,08): la quota scende da 0 a −3000 m, l'anello sonar si chiude con la percentuale, il wordmark ABYSS si
  compone lettera per lettera, la luce della superficie si spegne, neve marina e linee batimetriche in movimento, registro
  di bordo con l'avanzamento di ogni file. Il video riceve l'URL blob (scrub tutto in memoria). Timeout di sicurezza 12 s.
- **Porta d'ingresso** "Entra con musica" / "Entra in silenzio" (`enterGate`), poi **uscita coreografata** (GSAP): il
  wordmark si scioglie in bolle, il sonar esplode, il pannello sale con il bordo d'onda che passa sull'obiettivo e scopre
  la hero; l'intro della hero (wordmark, kicker decodificato, nav, profondimetro) parte solo adesso. Movimento ridotto: dissolvenza breve.
- **Musica**: `media/music.mp3` (originale, in loop) a volume 0,45; pulsante "Suono" nella nav (solo icona su mobile),
  tema chiaro sopra la superficie; la musica si abbassa (`duck`) mentre è aperto un dialog.
- **HD**: dopo l'ingresso `upgradeVideo()` passa a `media/hd/hero.mp4` (1920) o `hero-mobile.mp4` (1080×1440); poster HD;
  `hero-end` HD nel finale e nel movimento ridotto; foto a piena risoluzione (`key-start/key-end.webp` 2688 px,
  `detail-1/2.webp` 1792×2240) al posto dei derivati 900/1600 (rimasti in `media/` ma non più usati). La scena Three.js è
  procedurale: nessuna texture immagine da filtrare.
- **Animazioni**: titoli delle fasi hero e dei passi del cantiere a maschera parola per parola (scrub), etichette mono che si
  "decodificano" come strumenti, disco sonar che si accende ruotando, foto della prua che si apre dal basso, righe della scheda
  in sequenza, introduzione del mare aperto per parole, frase della superficie per caratteri, CTA finale.
- **Verifica**: `test-sites` PASS; Playwright desktop 1440×900 e mobile 390×844 con rete rallentata (loader al 40%), porta
  d'ingresso, audio in riproduzione dopo il click e spento dal toggle, `video.dataset.hd === '1'`, screenshot su 8 punti di scroll.
