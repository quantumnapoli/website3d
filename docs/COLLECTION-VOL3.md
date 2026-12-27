# Flat Depth Collection Vol. 03 — prompt del committente e regole della collezione

Dieci siti **piatti con profondità simulata**: grafica flat, tipografia grande, e oggetti che sembrano uscire dallo schermo.
Ogni sito parte da un riferimento passato dal committente (pin Pinterest) e ne propone un'alternativa nello stesso stile,
con un brand di fantasia e una meccanica pseudo-3D propria.

## Prompt del committente (testuale, 19/12/2026)

Sul primo riferimento (corridoio wireframe):

> Sì, sono diversi effetti, in realtà. Dovrebbero essere due o tre siti diversi. Sicuramente fai l'effetto del corridoio nel nuovo sito. Te ne giro altri.

Sugli altri nove:

> Per ognuno di questi devi ripropormi un'alternativa con lo stesso stile, ma con effetti che simulino il 3D. Se serve, crea delle immagini che poi puoi girare. Non so se generare video, ma non credo.
>
> Deve essere tutto molto flat, con effetti che sembrano uscire dallo schermo. Questi sono i riferimenti. Creami una decina di nuovi siti.

## Come questo prompt si concilia con le regole della repo

Precedenza (CLAUDE.md): README del progetto > PROMPT-BASE > BRIEF. Questo è il prompt di progetto dei siti della collezione, quindi vince
dove contraddice le regole generali.

| Regola generale | Decisione per Vol. 03 | Motivo |
|---|---|---|
| Video Higgsfield MAGI-2 obbligatorio, scroll-driven (PROMPT-BASE, BRIEF §4-5) | **Nessun video** | "Non so se generare video, ma non credo" |
| Scena Three.js narrativa obbligatoria | **Pagina piatta, oggetto 3D reale**: impaginazione flat a piani; il prodotto eroe di ogni sito è un modello Three.js procedurale con materiali fisici (vedi «Terza passata») | prima "effetti che simulino il 3D", poi "li devi fare 3d reali" |
| Foto e logo ufficiali del brand (BRIEF §2) | Brand **di fantasia**, logo originale in SVG/tipografia. Immagini generate con Higgsfield (`gpt_image_2_6_flare`) quando servono | "Se serve, crea delle immagini che poi puoi girare" |
| Link al sito ufficiale, CTA (BRIEF §2, §12.2) | Nessun link esterno. La CTA, se c'è, porta a una sezione della pagina | Brand di fantasia senza sito |
| Nessun dato inventato | Vale: niente premi, clienti reali, indirizzi, numeri commerciali spacciati per veri. Nomi di prodotto e prezzi di fantasia sono ammessi solo se il sito dichiara in `concept-note` che il brand è di fantasia | CLAUDE.md |
| Particelle, illuminazione dinamica, morphing (PROMPT-BASE) | Facoltativi: si usano se servono al concept, non come lista da spuntare | Il prompt chiede flat |

Restano obbligatori: nessun build step, testi in italiano, GSAP + ScrollTrigger, almeno una sezione pinned in scrub, reveal
tipografici, microinterazioni con variante touch, desktop e mobile verificati con screenshot guardati uno per uno,
`prefers-reduced-motion`, zero errori in console e zero 404, `<meta name="robots" content="noindex">`, nessun link al portfolio.

## Terza passata: 3D reale e loader che diventa la UI (19/12/2026)

Richieste del committente dopo la revisione: «li devi fare 3d reali» (bottiglie, poi tutti i prodotti) e «migliorare
l'integrazione tra il loading e l'UI». Da qui valgono per tutti i siti della collezione:

- **Oggetto eroe in Three.js**, costruito in codice (niente GLB): `MeshPhysicalMaterial` (trasmissione, clearcoat, sheen dove
  servono), `RoomEnvironment` + PMREM, tone mapping ACES o Neutral, ombre morbide o di contatto. Un solo canvas, render solo
  quando cambia qualcosa, DPR massimo 2 (1,5 su mobile). La pagina intorno resta piatta e grafica.
- **Fallback** `?nowebgl` / senza WebGL: pagina completa con immagini; in quel caso `main.js` mette `data-no-webgl` su `<body>`.
- **Loader → UI**: ogni elemento del caricamento diventa un elemento dell'interfaccia (contatore, barra, oggetto, testo),
  senza dissolvenze tra due mondi né fotogrammi vuoti. Il README di ogni sito riporta la tabella «elemento del loader → elemento della UI».
- Addon condivisi in `shared/vendor/three-addons/`: `RoomEnvironment`, `RoundedBoxGeometry`, `MarchingCubes`,
  `BufferGeometryUtils`, `GLTFLoader`, `meshopt_decoder`.
- Crediti Higgsfield: tetto 25 per sito; `generate_3d` (30 crediti) quindi non si usa.

## Cosa vuol dire "flat con profondità"

1. **Flat**: colori pieni, niente gradienti decorativi, niente vetro, niente ombre diffuse ovunque. L'ombra si usa solo dove
   spiega una distanza (l'oggetto è staccato dal foglio).
2. **Esce dallo schermo**: almeno un elemento per scena rompe la cornice che lo contiene (sborda dal riquadro, passa davanti a
   una lettera e dietro a un'altra, proietta un'ombra sul layout) e si muove più del resto con puntatore e scroll.
3. **Piani leggibili**: almeno tre piani (dietro, foglio, davanti) con velocità diverse. Il piano davanti è quello che si muove di più.
4. **Ruotare le immagini**: gli oggetti ritagliati (PNG/WebP con trasparenza) si inclinano, ruotano e scalano; dove aiuta, più
   viste dello stesso oggetto generate come fotogrammi di una rotazione e scambiate con lo scroll o il trascinamento.
5. **Touch**: ogni effetto legato al mouse ha la variante touch (trascinamento, tocco, movimento autonomo a riposo).

## Motore condiviso

`shared/engine/flat/index.js` (nuovo, solo aggiunte; non importa Three.js):

| Funzione | Ruolo |
|---|---|
| `smoothScroll()` | Lenis sincronizzato con ScrollTrigger |
| `createPointer()` | Puntatore normalizzato e ammorbidito (`sx`, `sy`), tocco, movimento autonomo a riposo su touch, `onFrame` |
| `depthLayers(root, pointer)` | `[data-depth="n"]`: n > 0 davanti, n < 0 dietro; transform diretta o variabili `--dx/--dy` |
| `tilt(el, opts)` | Inclinazione di una superficie verso il puntatore, locale o globale |
| `splitText`, `autoReveal` | `[data-split]`, `[data-reveal]` |
| `progress(trigger, fn, opts)` | Progresso 0..1 di una sezione (anche `pin: true`) |
| `boot`, `preload`, `customCursor` | Loader con avanzamento reale, precaricamento immagini, cursore |
| `clamp`, `lerp`, `span`, `ease`, `isMobile`, `finePointer`, `reducedMotion` | Utilità |

I siti senza canvas WebGL mettono `data-no-webgl` su `<body>` (lo riconosce `scripts/test-sites.mjs`).

## I dodici siti

Riferimenti: i pin sono stati scaricati solo per studio (non entrano nella repo). Nomi dei brand, testi, loghi e immagini sono originali.

| # | Sito | Cartella | Settore | Riferimento | Meccanica pseudo-3D |
|---|---|---|---|---|---|
| 1 | VANO | `sites/vano` | galleria di arte digitale | corridoio wireframe con opere su pareti, soffitto e pavimento | corridoio in prospettiva percorso con lo scroll, opere che vengono in primo piano, tema chiaro/scuro |
| 2 | PILA | `sites/pila` | studio di web design | mazzo di schermate in prospettiva che si sfogliano, blocchi pastello | pila di schermate inclinate che si ribaltano una a una verso chi guarda |
| 3 | TONDO | `sites/tondo` | sedute imbottite | parola gigante arrotondata con la poltrona in mezzo alle lettere, cornice con tacche | la poltrona sta davanti a una lettera e dietro a un'altra, ruota per viste e sborda dalla cornice |
| 4 | ECO | `sites/eco` | cuffie | tre lettere enormi, disco di colore, persona ritagliata che le attraversa | sandwich di piani: lettere, disco, figura; la figura esce dal foglio verso chi guarda |
| 5 | NUVOLA | `sites/nuvola` | bevande vegetali | lettering che cola, bottiglia inclinata tra le parole, schizzi | la bottiglia ruota tra le parole, gocce e schizzi su piani diversi |
| 6 | MAZZO | `sites/mazzo` | portfolio di un motion designer | titolo deformato con rettangolo pieno, ventaglio di carte che gira | ruota di carte con spessore e ombra, titolo che si piega al passaggio |
| 7 | FUCINA | `sites/fucina` | piattaforma per creativi | bento neo-brutalista con forme 3D che escono dal riquadro | forme gonfie ritagliate che sbordano dalle celle e proiettano ombra sul layout |
| 8 | ORBITA | `sites/orbita` | collezione di oggetti | nastro di pannelli alti che si curva a clessidra | nastro curvo: i pannelli si piegano ai bordi come su un cilindro visto da dentro |
| 9 | LUME | `sites/lume` | carta di pagamento | fondo nero, serif grande, file di carte in piedi in prospettiva | file di carte in piedi che si alzano al passaggio, la scelta viene in primo piano |
| 10 | PIEGA | `sites/piega` | bici pieghevoli | carosello di prodotti su bianco, la scheda si alza e diventa configuratore | il prodotto scelto si stacca dal foglio su un pannello pieno che si allarga a configuratore |
| 11 | BRINA | `sites/brina` | tè frizzante | bottiglia sdraiata al centro tra i titoli | bottiglia 3D in vetro che gira, si rialza e si stappa |
| 12 | MINIMA | `sites/minima` | microcar d'epoca | slider di auto davanti al proprio nome | auto 3D che sfilano tra le lettere, cambiano il colore della sala e si aprono |

Ogni sito ha il proprio `README.md` con concept, storyboard, immagini generate (prompt, crediti) e autovalutazione.
In `sites.json` hanno `"collection": "vol-03"`.

## Immagini generate (Higgsfield)

- Modello `gpt_image_2_6_flare`, `quality: "high"`. Oggetti da ritagliare: `background: "transparent"`, `output_format: "png"`,
  prompt con soggetto intero, isolato, luce morbida frontale, **nessun testo, logo o marchio**. Poi conversione in WebP con alfa.
- Nessuna persona riconoscibile o somigliante a persone reali. Nessun marchio esistente sugli oggetti.
- Tetto: 8 immagini per sito (circa 20 crediti). Pesi: ogni immagine ≤ 400 KB, larghezza al massimo 2× quella mostrata.
- Obbligatoria `media/thumb.jpg` (4:5, 900×1125) per il portfolio: uno screenshot del sito, non un'immagine generata a parte.

## Verifiche

```bash
node scripts/sync-shared.mjs <slug>
NODE_PATH=$(npm root -g) node scripts/test-sites.mjs --only=<slug>
python3 -m http.server <porta> -d sites/<slug> &
NODE_PATH=$(npm root -g) node scripts/shots.mjs http://localhost:<porta>/ <cartella> desktop,mobile
```
