# PLANETARIO VOLTASTELLA (Vol. 06, n. 36)

**Settore**: planetario. **Marchio**: di fantasia. **Categoria per l'indice**: `culture`.

## Prompt (testuale)

> Il tuo sito è il n. 36: slug `voltastella`, PLANETARIO VOLTASTELLA, planetario con spettacoli, visite per scuole e serate al telescopio.
> Scena forte: la cupola si apre e ci si trova seduti sotto un cielo vero: stelle in posizione, magnitudine e colore reali, Via Lattea credibile,
> pianeti da immagini vere di pubblico dominio NASA se raggiungibili o foto Envato. Con lo scroll la notte gira dal tramonto all'alba e si viaggia
> fino a un pianeta. Gesto: unire le stelle per disegnare la costellazione, che si rivela con il suo nome e la sua storia in due righe.
> Qui il cielo si disegna in canvas/WebGL dal codice: niente fotogrammi Cycles, salvo al massimo 4 immagini fisse. Con WebGL assente deve
> restare una pagina completa. Evita il cliché viola-neon da spazio.

Contesto: `docs/COLLECTION-VOL6.md`. Nome cercato sul web il 24/12/2026 (due ricerche): nessun planetario o osservatorio omonimo trovato.
Non è una verifica nel registro dei marchi.

## Concept

Una notte vera, dalle 20:02 alle 6:34: quella fra il 31 agosto e il 1° settembre 2027 (Luna nuova), vista da 38° N, 15° E.
Al tramonto c'è lo Scorpione, all'alba sorge Orione: è il mito stesso a fare da trama. In mezzo Cigno, Cassiopea e il viaggio verso Saturno
(occhio nudo, oculare, fotografia della sonda Cassini). Il Sole che sorge diventa lo sfondo giallo della prima sezione di giorno.

- **Colori**: petrolio `#08161d` / `#0f3440`, giallo sole `#ffd58a`, luce `#eef4f1`, celeste `#cfe3e6`.
- **Carattere**: Jost variabile (OFL, `@fontsource-variable/jost`), pesi 400 e 500. È il geometrico delle carte del cielo e, come Futura, della targa Apollo.

## Gesto

Unire le stelle cerchiate: trascinando (mouse e dito) o toccandole una alla volta; da tastiera con il pulsante «Unisci due stelle».
Se due stelle toccate non sono vicine nella figura, le linee fanno il percorso giusto. Dieci costellazioni in tutto: quattro nel racconto,
sei (Lira, Aquila, Grande Carro, Pegaso, Toro, Sagittario) si possono unire quando passano sullo schermo. Quelle unite si accendono nella mappa del finale.
Chi scorre e basta vede comunque la figura disegnarsi alla fine di ogni tappa. Il dito che non parte da una stella scorre la pagina.

## File

- `main.js` regia della notte, camera, gesto · `cielo.js` WebGL2 senza librerie (atmosfera, Via Lattea, 37.979 stelle, colline, cupola, pianeti)
- `astro.js` tempo siderale, Sole, Luna, pianeti · `sezioni.js` sezioni di giorno · `dati.js` testi · `dati/` stelle e figure generate
- `scripts/v6-render/voltastella/`: `sala.py` (Cycles, poltrone e proiettore), `dati.py` (catalogo), `media.py` e `via2.py` (foto), `cattura.mjs` e `dischi.py` (immagini fisse)

Accuratezza: elementi kepleriani medi JPL e serie corta per la Luna (controllo: il 2/8/2027 Sole e Luna coincidono, è il giorno dell'eclissi totale).
Coordinate J2000 senza precessione (circa 0,4° nel 2027). Non corretto: a occhio non si nota. Colline e luci all'orizzonte sono inventate.
Lo strumento «Che cosa si vede la sera che scegli» calcola davvero la data scelta.

## Fonti e licenze

| Cosa | Fonte | Licenza |
|---|---|---|
| Stelle e figure | HYG Database 4.1, D. Nash, github.com/astronexus/HYG-Database | CC BY-SA 4.0: vale anche per `dati/stelle.bin` e `dati/figure.js` |
| Via Lattea | «ESO - Milky Way.jpg», ESO/S. Brunier, Wikimedia Commons; stelle filtrate, tinta rielaborata | CC BY 4.0 (attribuzione nel footer) |
| Saturno | «Saturn during Equinox.jpg», NASA/JPL/Space Science Institute, Cassini, 23/7/2008, 1,1 milioni di km | pubblico dominio |
| Titano, Dione | «Titan in true color.jpg», «Dione in natural light.jpg» (PIA09861), NASA/JPL/SSI | pubblico dominio (pagina di Titano non riletta) |
| Giove | «Jupiter and its shrunken Great Red Spot.jpg», NASA, ESA, A. Simon (Hubble) | pubblico dominio; i metadati citano anche CC BY 3.0: attribuzione nel footer |
| Marte | «Mars Valles Marineris.jpeg», NASA/USGS, Viking; ombra aggiunta in basso | pubblico dominio |
| Luna | «Moon nearside LRO.jpg», NASA/GSFC/Arizona State University; schiarita | pubblico dominio |
| Scuole | Envato, «Children Exploring Science with Telescope in School», AnnaStills, app.envato.com/photos/b89af530-7de9-411f-9672-d07da0fbc886 | progetto «Planetario Voltastella», 9a03a5d5-bc1d-495c-a143-109c4794484d |
| Telescopio | Envato, «Couple Gazing at Milky Way with Telescope», oscargutzo, app.envato.com/photos/27044f4f-c96d-4a54-aa28-30168dbc6276 | progetto «Planetario Voltastella», 57ed8648-e13f-4f2e-9015-dcbcf7b3e112 |

La foto Envato del telescopio ha un cielo composito dell'autore: non è usata come dato astronomico.

## Settore: cosa si aspetta chi visita

Dai risultati di ricerca (i siti ufficiali di Planetario di Roma e Torre del Sole non erano raggiungibili dalla sessione, quindi **non letti direttamente**):
spettacoli in cupola con durata ed età, osservazione al telescopio che dipende dal meteo, visite scolastiche su prenotazione con laboratorio, arrivo in anticipo.
Risultati consultati: turismoroma.it/it/node/166243, mymemo.comune.modena.it/itinerario/19584/pdf, eventsbox.ecodibergamo.it (calendario maggio 2026).

## Senza WebGL o con movimento ridotto

La pagina nasce già completa in HTML con immagini fisse (`html.fermo`): sala, quattro costellazioni disegnate con nome e storia, Saturno, tutte le sezioni.
In questa versione il gesto non c'è e la mappa è già accesa.

## Dimostrativo

Spettacoli, durate, età, orari e regole di visita sono inventati e dichiarati nel footer. Il modulo non invia nulla.

## Verifiche (24/12/2026, Chromium con WebGL software)

- `scripts/test-sites.mjs --only=voltastella`: superato, desktop e mobile.
- Schermate riviste a 1440×810, 1366×640, 1920×1080, 820×1180, 390×844: nessuno scorrimento orizzontale, nessun errore, nessuna risorsa mancante o esterna.
- Gesto provato con mouse, tocco e tastiera; scorrimento col dito dalle zone senza stelle; modulo; movimento ridotto; WebGL assente.
- Non misurata: la fluidità su dispositivi veri. Se i fotogrammi rallentano, il cielo riduce da solo la risoluzione.
- `media/sala.webp` è un render Cycles 2200×1238 a 24 campioni; `sala-p.webp` è il ritaglio centrale della stessa immagine.
