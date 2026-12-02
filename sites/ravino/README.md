# Villa Ravino — Il rifugio segreto

## Prompt del progetto

> riesci a repolicare esattamente questo sito
>
> https://www.era-residence.com/
>
> utilizzando foto e materiale di https://www.ravino.it/it
>
> deve essere molto simile, anche nelle transizioni
>
> non generare nulla con higgsfield

## Dati del progetto

- **Brand**: Hotel Residence Villa Ravino (Villa & Giardini Ravino)
- **Settore** (`sector` in `sites.json`): `hospitality`
- **Sito ufficiale**: https://www.ravino.it/it
- **Riferimento di regia**: https://www.era-residence.com/ (struttura, ritmo e transizioni; codice riscritto da zero)
- **Pubblico / obiettivo**: chi cerca un soggiorno a Ischia; prenotazione diretta sul booking engine Ericsoft del residence
- **Materiali**: tutte le foto vengono da ravino.it (`/img/...`), ridimensionate in `media/`. Nessun video o immagine generata.
- **Informazioni verificate** (da ravino.it): Via Provinciale Panza 140B, Forio d'Ischia · +39 081 997783 · info@ravino.it ·
  P.IVA 05150311214 · Instagram `villa_ravino` · Facebook `ischiaBB` · nata nei primi anni '70 · pannelli solari e fotovoltaici ·
  piscina esterna, vasca termale coperta con idromassaggio a 36° C, bagno turco, solarium vista mare, area piscine 8.00–20.00 ·
  parco botanico Giardini Ravino con la collezione di succulente più vasta e varia d'Europa · Cactus Lounge Café · saletta Moby Dick
  (antica cisterna con vista mare) · citazione di Luca D'Ambra · dotazioni e "il prezzo include" dalla pagina camere ·
  tipologie: Bilocale Prestige, Open Space Domus, Superior (nomi presi dalle foto ufficiali).

## Concept

- **Idea portante**: la stessa regia di Era Residence applicata a Ravino. Un arco che si apre sul rifugio, il racconto
  in capitoli (tre ragioni, concept, il luogo, gli alloggi, le piscine, lo spazio per vivere, i giardini) e una chiusura che si stringe sul contatto.
- **Prodotto eroe**: la villa bianca con le arcate e la piscina, e il parco botanico.
- **Palette**: verde cactus `#16302a` (al posto del bordeaux di Era), azzurro mare `#bcd2da`, crema `#f3f1e9`, inchiostro `#1b2a3d`.
- **Font** (Google Fonts, equivalenti liberi di quelli Typekit di Era): Noto Serif Display condensato (larghezza 62,5) per i titoli,
  Pinyon Script per la parola corsiva, Archivo espanso (larghezza 125) per testi ed etichette.
- **Call to action**: sì. "Prenota" in header, bottoni circolari "Prenota ora / direttamente / il soggiorno" verso
  il booking engine ufficiale; "Tutte le tipologie" verso la pagina camere di ravino.it.

## Deroghe a PROMPT-BASE (decise dal committente)

- **Niente Higgsfield**: nessun video né immagine generata ("non generare nulla con higgsfield").
- **Niente WebGL / Three.js / particelle**: il sito di riferimento non li usa e il committente chiede di replicarlo
  "esattamente". `scripts/test-sites.mjs` segnala quindi il canvas `#gl` assente: è voluto.

## Storyboard (mappa Era → Ravino)

| # | Scena | Transizione (come Era) |
|---|---|---|
| 0 | Preloader verde con logo, "Forio · d'Ischia", linea di progresso | lettere che ruotano (rotateX/rotateY), poi un **arco** sale dal fondo e si allarga fino a scoprire l'hero, che scala da 0,75 a 1 |
| 1 | Hero "Villa Ravino / Ischia" sulla piscina con le arcate | pinned 580vh: titolo e foto salgono a velocità diverse, poi la foto zooma ×2 |
| 2 | Arco azzurro "Tre ragioni per scegliere Ravino" | la cupola sale sopra l'hero; le parole sull'arco si allargano con lo scroll |
| 3 | Tre ragioni: Parco botanico, Piscine termali, Il belvedere | pinned: titolo a lettere, cambio foto "a lama" (poligono + scala), paginazione; alla fine la finestra si allarga a tutto schermo |
| 4 | Citazione di Luca D'Ambra | parallax dell'immagine, righe mascherate |
| 5 | Concept + "Il tuo rifugio segreto" + "Tra la villa e il parco, solo pochi passi" | scorrimento orizzontale pinned, righe del titolo che slittano in direzioni opposte, foto che si apre da sinistra, percorso Napoli → Forio disegnato |
| 6 | La scia del traghetto verso Ischia | foschia crema che si dissolve (al posto delle nuvole), zoom 1,18 → 1 |
| 7 | Unità abitative (slider) | frecce/swipe/tastiera, cambio "a lama", nome a lettere |
| 8 | Monolocali, appartamenti e camere | testo a righe |
| 9 | Piscine (schede) | pinned: schede che si accendono con lo scroll, foto che salgono; alla fine zoom ×2 e dissolvenza mentre sale l'arco crema |
| 10 | "Lo spazio per vivere" | arco, collage con parallax opposti, "il prezzo include" |
| 11 | Giardini Ravino | due finestre ritagliate nel crema crescono, si fondono e la cornice esplode (×2,1) sull'immagine a tutto schermo |
| 12 | Saletta Moby Dick, Cactus Lounge Café, Eventi, Anima green | tooltip che seguono il cursore |
| 13 | Prenota direttamente | foto a tutto schermo pinned |
| 14 | Footer | la foto della CTA si stringe (clip inset) e sale mentre il contatto scala in primo piano |

Fisso a schermo: badge con testo circolare, menu a tutto schermo, barra di avanzamento a sinistra, indicatore "Scroll",
colore del chrome che cambia in base alla sezione sotto (chiaro/scuro).

## Checklist

- [x] Transizioni del riferimento riprodotte (preloader ad arco, hero pinned, archi, finestre, orizzontale, chiusura sul footer)
- [x] Reveal tipografici (lettere, righe mascherate, linee)
- [x] Sezioni pinned (hero, tre ragioni, orizzontale, piscine, giardini, CTA)
- [x] Parallax multilivello (hero titolo/foto, collage, immagini)
- [x] Microinterazioni: magnetismo, hover sui link, tooltip, menu
- [x] Mobile: orizzontale diventa verticale, finestre del giardino sostituite da un clip, slider con swipe
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs --only=ravino`)
- [x] Screenshot desktop e mobile controllati
- [ ] Deroghe: niente video Higgsfield, niente WebGL (richiesta del committente)

## Stato e note

- Stato: pubblicato su https://villa-ravino-3d-concept.netlify.app (siteId in `sites.json`).
- Media: ~6,7 MB in tutto, JPEG progressivi.
