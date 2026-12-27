# ORBITA — Cinque oggetti in orbita

Sito 8 della **Flat Depth Collection Vol. 03**. Valgono `docs/COLLECTION-VOL3.md` (deroghe della collezione), poi
`docs/PROMPT-BASE.md` e `docs/BRIEF.md`.

## Prompt del progetto

Testuale, da `docs/COLLECTION-VOL3.md` (committente, 19/12/2026):

> Sì, sono diversi effetti, in realtà. Dovrebbero essere due o tre siti diversi. Sicuramente fai l'effetto del corridoio nel nuovo sito. Te ne giro altri.

> Per ognuno di questi devi ripropormi un'alternativa con lo stesso stile, ma con effetti che simulino il 3D. Se serve, crea delle immagini che poi puoi girare. Non so se generare video, ma non credo.
>
> Deve essere tutto molto flat, con effetti che sembrano uscire dallo schermo. Questi sono i riferimenti. Creami una decina di nuovi siti.

Riferimento assegnato (solo studio, non è nella repo): carosello di pannelli verticali su fondo grigio chiarissimo, piegato a
clessidra come un nastro su un cilindro visto da dentro, titolo sottile che cambia colore lettera per lettera.

## Dati del progetto

- **Brand**: ORBITA, brand di fantasia. Una piccola casa che pubblica una collezione l'anno di cinque oggetti per la casa.
- **Settore** (`sector` in `sites.json`): `design`
- **Sito ufficiale**: nessuno (brand di fantasia, nessun link esterno).
- **Pubblico / obiettivo**: dimostrare la meccanica "nastro curvo" su un catalogo corto di oggetti.
- **Materiali forniti**: nessuno. Logo in SVG (ellisse con un punto in orbita), immagini generate.
- **Informazioni verificate**: nessuna, tutto è di fantasia e dichiarato nella `concept-note`. Niente premi, clienti, numeri.

## Concept

- **Idea portante**: la collezione è un nastro chiuso che gira. Piatto al centro, ai bordi dello schermo si piega verso chi
  guarda e si allarga; visto dall'alto è un anello.
- **Protagonista**: il nastro (WebGL). Dieci pannelli (i cinque oggetti, due volte) con angoli arrotondati.
- **Meccanica pseudo-3D**: Three.js con piani suddivisi e uno shader di vertice. La coordinata lungo il nastro `u` decide la
  profondità: oltre la zona piatta `z` cresce come potenza della distanza dal centro e la camera prospettica ingrandisce
  il nastro (profilo a clessidra). Lo stesso shader mappa `u` su un angolo e disegna l'anello piatto; un solo parametro
  fa il morphing nastro/anello. Colori non tonemappati, nessuna luce: resta piatto. La stessa matematica è duplicata
  in JS per sapere dove sta ogni pannello sullo schermo (colore delle lettere, etichette, tocco, apertura della scheda).
  Scelto WebGL e non CSS 3D perché la curva è continua dentro il singolo pannello (in CSS ogni pannello resterebbe un
  rettangolo rigido) e il morphing ad anello non si può fare con `rotateY`.
- **Piani**: dietro la fotografia che scorre dentro il pannello, in mezzo il nastro, davanti titolo ed etichette che si
  muovono di più con il puntatore. Nella scheda: testo, fotografia che sborda, dettaglio con ombra.
- **Palette e font**: grigio `#efeff1`, nero `#111112`, e i fondi delle fotografie (ocra, nero, vermiglio, cobalto, verde
  bosco). Hanken Grotesk 200/300 per i titoli, 500 maiuscolo spaziato per le etichette.
- **Call to action**: nessuna vendita. "Apri la scheda" e "Torna al nastro" restano dentro la pagina.

## Video

Nessuno (deroga Vol. 03).

## Immagini generate (Higgsfield, `gpt_image_2_6_flare`, quality high, 1k)

Otto immagini in un solo batch, circa 20 crediti in tutto (stima del brief: il costo esatto non è stato letto dal saldo).
Tutti i prompt chiudono con "no text, no letters, no logo, no brand marks, no watermark".

| file | formato | prompt (sintesi) |
|---|---|---|
| `media/perno.webp` | 2:3 | sedia in tubo d'acciaio nero e multistrato tinto nero, tre quarti, fondo ocra pieno |
| `media/faro.webp` | 2:3 | lampada da tavolo a cupola smaltata panna, accesa, fondo nero pieno |
| `media/gemello.webp` | 2:3 | vaso in ceramica bianca opaca a due bulbi, fondo vermiglio pieno |
| `media/riga.webp` | 2:3 | coperta di lana avorio con banda ruggine appesa a un tondino, fondo blu cobalto |
| `media/conca.webp` | 2:3 | ciotola larga in frassino, vista dall'alto di tre quarti, fondo verde bosco |
| `media/perno-dettaglio.webp` | 4:3 | macro del giunto gamba/seduta con rivetti |
| `media/riga-dettaglio.webp` | 4:3 | macro della trama a spina e delle frange |
| `media/gemello-dettaglio.webp` | 4:3 | macro del collo del vaso con i segni del tornio |

Per Faro e Conca il dettaglio della scheda è un ritaglio ingrandito della fotografia principale (CSS). `media/thumb.jpg` è
uno screenshot del sito (scena del nastro).

## Storyboard

| # | Scena (`id`) | Scroll | Nastro | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | Hero (`hero`) | 100 vh | entra piatto e veloce, si piega e rallenta; poi deriva da solo; si trascina | titolo sottile sopra i pannelli, ogni lettera prende il colore del pannello che ha dietro | il titolo sale e lascia il nastro, che resta fermo |
| 2 | Nastro (`nastro`) | pinnata, 560 vh in scrub | si ferma su ognuno dei cinque oggetti e riparte; trascinamento con inerzia e aggancio; click o tocco sul pannello centrale apre la scheda | nome dell'oggetto sopra i pannelli, didascalia in maiuscoletto sotto | il nastro sale con la pagina |
| 2b | Scheda aperta (overlay) | nessuno | il pannello centrale si stacca, viene avanti e si allarga a tutto schermo | nome gigante che entra nella fotografia e cambia colore dove la tocca | ritorno nel nastro alla chiusura |
| 3 | Scheda (`scheda`) | scorre | coperto | testo a sinistra, fotografia più alta della sezione che sborda sopra, dettaglio inclinato con ombra che scorre più veloce | la fotografia entra prima della sezione |
| 4 | Anello (`anello`) | pinnata, 320 vh | lo stesso nastro visto dall'alto: anello piatto che ruota con lo scroll; l'elenco porta davanti l'oggetto scelto | titolo e elenco dei cinque oggetti | l'anello si riapre in nastro |
| 5 | Finale (`fine`) | 100 vh | nastro grande, più curvo, tagliato dal bordo basso, torna a derivare | "Il giro ricomincia." | fine |

## Checklist (adattata alle deroghe Vol. 03)

- [x] Flat: colori pieni, nessun gradiente decorativo, nessun vetro; ombra solo sotto il dettaglio staccato dal foglio
- [x] Meccanica pseudo-3D in scrub su sezione pinnata, con puntatore e variante touch (trascinamento, tocco, deriva a riposo)
- [x] Almeno tre piani a velocità diverse
- [x] Morphing (nastro, anello, nastro)
- [x] Reveal tipografici e microinterazioni (cursore, sollevamento del pannello sotto il puntatore, bottoni)
- [x] Fallback senza WebGL: fila piatta scorrevole con le stesse schede (`?nowebgl` per provarlo)
- [x] `prefers-reduced-motion`: nessuna deriva, nessun ingresso animato, pagina completa
- [x] Nessun video, nessun link esterno, `noindex`, `concept-note`
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`: PASS)
- [x] Screenshot desktop e mobile controllati (`scripts/shots.mjs`, due giri e più)
- [ ] Fluidità misurata su dispositivi reali: non verificata (solo Chromium headless con SwiftShader)

## Stato e note

- Stato: wip, non pubblicato.
- URL: nessuno.
- Autovalutazione: la piega a clessidra è il punto forte e regge su desktop e mobile; il colore lettera per lettera
  funziona su hero, nastro e scheda. Punti deboli: le fotografie sono a 688×1024, quindi i pannelli ai bordi (ingranditi
  fino a circa 1,4 volte) e la scheda a tutto schermo su monitor grandi sono un po' morbidi; il titolo passa sopra
  l'oggetto in alcuni pannelli (il tondino della coperta) e lì si legge meno; nell'anello le fotografie sono deformate a
  spicchio (voluto, ma è una lettura grafica più che fotografica); il finale riusa il nastro senza un'idea nuova forte.

## Passata wow e 3D reale (dicembre 2026)

Richieste del committente: apertura memorabile, scene meno statiche, loader e interfaccia come un'unica cosa, oggetti 3D
che sembrino veri. Crediti Higgsfield spesi in questa passata: **0** (scontorni fatti in locale, 3D in codice).

### Apertura (loader → hero, un'unica sequenza)

Il nastro è già nel canvas mentre il sito carica: è schiacciato fino a diventare una linea (l'orbita), e un punto rosso la
percorre colorandola con le tinte dei pannelli man mano che sale il contatore (font, cinque scontorni, tre dettagli, WebGL).
A 100% la linea si stringe, poi si srotola in altezza e diventa il nastro, che parte a tutta velocità mentre la camera vola
da fuori fin dentro l'anello e frena sull'hero. Ogni elemento del loader diventa un elemento della pagina:

| Elemento del loader | Elemento dell'interfaccia |
|---|---|
| linea dell'orbita (WebGL) | nastro dell'hero: stessa geometria, stesso canvas |
| punto rosso sull'orbita | punto rosso del logo nella nav (vola con un arco e si posa) |
| contatore `100` | numero «05 oggetti sul nastro» in basso a sinistra (vola, si stringe, le cifre ruotano) |
| «Collezione 01 · cinque oggetti» | «Collezione 01» a destra nella nav (il resto si stacca) |
| «Tocca per saltare» | «Trascina il nastro, oppure scorri» sotto il nastro |
| fondo del loader | fondo dell'hero (lo stesso, mai coperto) |

Il logo si apre attorno al punto appena arrivato, le voci della nav si staccano dal logo, il titolo sale da dietro il nastro
e il testo esce dal suo bordo inferiore. Si salta con un tocco, un tasto o uno scroll; tetto 6 s sul caricamento, `is-ready`
al termine (failsafe a 8 s). Con `prefers-reduced-motion` restano gli stessi legami in 0,45 s senza la corsa del nastro;
senza WebGL l'orbita disegnata in SVG si stringe fino a diventare il logo.

### Scene

- **Nastro**: non più una striscia piatta deformata ma dieci pannelli veri su un cilindro, con una camera prospettica
  dentro l'anello. Ogni pannello ha tre strati (fondo a tinta piena, ombra, oggetto scontornato) e l'oggetto esce dal
  pannello quando arriva al centro. Trascinando, i pannelli si piegano, restano indietro e si allungano con la velocità,
  la camera si inclina, il titolo si inclina con loro; al rilascio c'è inerzia e aggancio.
- **Scheda**: il pannello centrale lascia il nastro e diventa la fotografia della sezione. «Apri la scheda» srotola un
  foglio da due rulli ai lati del pannello (shader) mentre la fotografia ruota e cresce fino a diventare la pagina.
- **Oggetti 3D nella scheda**: Gemello, Faro e Conca girano davvero (trascinamento con inerzia, rotazione legata allo
  scroll, «Avvicina» per il dettaglio, «Seziona» per vaso e ciotola, «Spegni/Accendi» per la lampada).
- **Anello**: la camera esce e guarda l'anello da fuori e dall'alto; si fa girare e si lancia, l'elenco porta davanti
  l'oggetto scelto. Poi i pannelli si aprono a corolla.
- **Finale**: l'anello torna la linea dell'apertura e i cinque oggetti scontornati le orbitano attorno, davanti e dietro
  al titolo «Il giro ricomincia.» (sezione sticky dentro `#anello`).

### 3D: come è fatto

- `main.js`: anello di pannelli in Three.js con shader propri (piatti: è la pagina, resta grafica).
- `objects3d.js`: tre solidi di rotazione costruiti in codice (LatheGeometry, 96 segmenti, parete con spessore e labbro
  arrotondato), nessun modello esterno: 0 KB di asset 3D. Resa reale:
  `MeshPhysicalMaterial`, luce d'ambiente `RoomEnvironment` filtrata con `PMREMGenerator`, `ACESFilmicToneMapping`,
  uscita sRGB, luce direzionale con ombra morbida (`PCFSoftShadowMap` su `ShadowMaterial`) più macchia di contatto.
  - Gemello: gres opaco (roughness 0,82, sheen leggero), segni del tornio e puntinatura in colore e in rilievo,
    raggio leggermente irregolare.
  - Conca: frassino oliato (venatura in colore e in rilievo, clearcoat sottile).
  - Faro: acciaio smaltato a forno (clearcoat pieno), cupola con spessore vero, interno emissivo e luce puntiforme
    che si spegne davvero.
- Perno (sedia) e Riga (coperta) restano fotografie scontornate: non sono solidi di rotazione.
- DPR massimo 2 (1,5 su mobile); il visore disegna solo quando qualcosa si muove ed è in vista.
- Scontorni `media/*-cut.webp` ricavati in locale dalle fotografie già generate (chiave colore del fondo).
- Addon usato: `three/addons/environments/RoomEnvironment.js` (import map in `index.html`).
