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
- **Logo**: quello ufficiale di ravino.it (`media/logo.png`, il tondo con i due archi), con la scritta RAVINO in Bodoni Moda; usato in intestazione, preloader, footer e favicon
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

- **Idea portante**: la regia di Era Residence (racconto in capitoli, sezioni pinned, chiusura sul contatto) resa
  propria da Ravino: **ogni capitolo ha un colore del giardino** e lo sfondo si trasforma con lo scroll da uno all'altro.
  Seconda versione, su richiesta del committente: "ora lo dobbiamo staccare da quello che era l'altro".
- **Prodotto eroe**: la villa bianca con le arcate e la piscina, e il parco botanico.
- **Palette**: tutti pastello della stessa gradazione (richiesta del committente: "colori pastello che non spaccano l'occhio"),
  fusi da `initPaint()` in `main.js` tramite `--paint` / `--ink`: azzurro mare `#c6dbe0`, salvia `#cfdacb`, sabbia `#ece2cf`,
  cipria `#ecd7d1`, glicine `#dcd7e8`, burro `#f0e6c2`, calce `#f3f1e9`; testo sempre inchiostro `#13211c`.
  Il verde cactus `#15372c` resta solo per preloader, menu, footer e sotto le foto.
- **Font** (Google Fonts): **Kalnia** largo e in minuscolo per i titoli (l'opposto del maiuscolo condensato di Era),
  **Newsreader** corsivo per la parola accento, **Schibsted Grotesk** per testi ed etichette.
- **Call to action**: sì. "Prenota" in header, bottoni circolari "Prenota ora / direttamente / il soggiorno" verso
  il booking engine ufficiale; "Tutte le tipologie" verso la pagina camere di ravino.it.

## Deroghe a PROMPT-BASE (decise dal committente)

- **Niente Higgsfield**: nessun video né immagine generata ("non generare nulla con higgsfield").
- **Niente WebGL / Three.js / particelle**: il sito di riferimento non li usa e il committente chiede di replicarne
  la regia. `scripts/test-sites.mjs` segnala quindi il canvas `#gl` assente: è voluto.

## Storyboard

| # | Scena | Colore | Transizione |
|---|---|---|---|
| 0 | Preloader verde con logo, "Forio · d'Ischia", linea di progresso | cactus | lettere che ruotano, poi **cinque persiane** nei colori del giardino salgono in sequenza e si riaprono dall'alto sull'hero, che scala da 1,3 a 1 |
| 1 | Hero "Villa Ravino / Ischia" sulla piscina | foto | pinned: le lettere del nome si **disperdono come foglie** (word scatter, catalogo 029), titolo e foto salgono, poi zoom ×2 |
| 2 | "Tre ragioni per scegliere Ravino" | mare | il **pannello** sale stretto e con angoli tondi e si allarga a tutto schermo; **marquee su due righe opposte** legato allo scroll (catalogo 024) |
| 3 | Tre ragioni: Parco botanico, Piscine termali, Il belvedere | salvia → mare → cipria | pinned: il fondo cambia colore a ogni ragione; foto in una grande **finestra ovale**, cambio a iris **legato allo scroll** (niente animazioni a tempo); **tre tastini** 01–03 portano a ogni ragione; alla fine l'ovale si allarga a tutto schermo |
| 4 | Citazione di Luca D'Ambra | foto | le parole **si accendono una a una** con lo scroll (paragraph highlight, catalogo 006) |
| 5 | Concept + "Il tuo rifugio segreto" + "Tra la villa e il parco, solo pochi passi" | calce → burro → sabbia | scorrimento orizzontale pinned, il colore cambia a ogni pannello; righe del titolo in direzioni opposte; **rotta dritta** Napoli → Forio che si riempie con lo scroll, il simbolo viaggia e le tappe si accendono (su mobile è verticale) |
| 6 | La scia del traghetto verso Ischia | foto | foschia nel colore del capitolo che si dissolve, zoom 1,18 → 1 |
| 7 | Unità abitative (slider) | mare | frecce/swipe/tastiera, cambio con una **tenda di colore** diversa per ogni alloggio |
| 8 | Monolocali, appartamenti e camere | mare | testo a righe |
| 9 | Piscine (schede) | foto | pinned e più lungo (520vh): le quattro foto si alternano con un **taglio obliquo** legato allo scroll, le schede si accendono; solo dopo l'ultima foto zoom e dissolvenza verso il capitolo successivo |
| 10 | "Lo spazio per vivere" | calce | pannello che si apre, collage con parallax opposti, riquadro ad arco azzurro |
| 11 | Giardini Ravino | salvia | un **cerchio** si apre nel colore e diventa il parco a tutto schermo, la foto ruota e scala; il titolo sta sotto l'intestazione, mai sopra il logo |
| 12 | Saletta Moby Dick, Cactus Lounge Café, Eventi, Anima green | glicine | su desktop una **scheda con la foto del luogo** e il testo segue il cursore; su mobile il tocco apre la voce a fisarmonica con foto e testo |
| 13 | Prenota direttamente | foto | foto a tutto schermo pinned |
| 14 | Footer | cactus | la foto della CTA si stringe in una **cartolina inclinata** con angoli tondi e sale, il contatto scala in primo piano |

Fisso a schermo: marchio "Ravino" con il simbolo che ruota, menu a tutto schermo che si apre **a cerchio dall'angolo**
in verde cactus, **indicatore di capitolo** in basso a sinistra (numero, avanzamento, nome che scorre),
colore del chrome che segue l'inchiostro del capitolo. Su mobile l'indicatore di capitolo è nascosto per non coprire i testi;
lo slider cambia foto solo con uno swipe orizzontale nato sulla foto (tap e scroll non la cambiano).

## Checklist

- [x] Regia del riferimento mantenuta, transizioni proprie (persiane, iris, pannelli, marquee, cerchio, tenda di colore, cartolina)
- [x] Colori di capitolo che si fondono con lo scroll
- [x] Reveal tipografici (lettere, righe mascherate, linee)
- [x] Sezioni pinned (hero, tre ragioni, orizzontale, piscine, giardini, CTA)
- [x] Parallax multilivello (hero titolo/foto, collage, immagini)
- [x] Microinterazioni: magnetismo, hover sui link, tooltip, menu, indicatore di capitolo
- [x] Mobile: orizzontale diventa verticale, finestre del giardino sostituite da un clip, slider con swipe
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs --only=ravino`)
- [x] Screenshot desktop e mobile controllati
- [ ] Deroghe: niente video Higgsfield, niente WebGL (richiesta del committente)

## Stato e note

- Stato: pubblicato su https://villa-ravino-3d-concept.netlify.app (siteId in `sites.json`).
- Media: ~6,7 MB in tutto, JPEG progressivi.
