# APICOLTURA CERACHIARA

- **Slug**: `cerachiara` · **Settore**: `honey` · **Collezione**: V6
- **Marchio di fantasia.** Ricerca web del 24/12/2026 su «Cerachiara» e «Apicoltura Cerachiara»: nessun omonimo trovato nel settore.
  Non è una verifica nel registro dei marchi.

## Prompt del committente (testuale)

> APICOLTURA CERACHIARA (nome da verificare sul web prima di partire), mieli di fiori diversi, vendita e adozione di un'arnia. Scena forte: il miele che cola, denso e lucido, e attraversa la pagina diventando la transizione fra le sezioni; l'arnia che si apre telaio per telaio, i favi che si riempiono. Gesto: far colare il miele dal cucchiaio (tenendo premuto o inclinando), scegliendo il fiore: colore, densità e velocità cambiano. Evita il cliché giallo-nero, esagoni ovunque e api disegnate: palette e composizione tue. Niente promesse sulla salute.

## Concept

Un cucchiaio enorme entra dall'alto su un fondo lavanda e cola un filo di miele fra le lettere del nome. Scorrendo, il miele sale, piega le lettere e
riempie lo schermo; poi resta appeso sopra di noi e gocciola, scoprendo l'arnia. L'arnia si apre, escono i telaini, l'ultimo viene davanti: le
celle si riempiono e la cera le chiude. Si entra nel favo, un'altra colata scende e apre i quattro mieli.

- **Miele** (`miele.js`): shader a tutto schermo. Il liquido è un campo di distanze (filo, livello, colate); da lì spessore e curvatura.
  La pagina dietro viene rifratta e colorata secondo lo spessore, con un assorbimento diverso per ogni miele.
- **Gesto**: tieni premuto (mouse, dito, barra spaziatrice o Invio) e il cucchiaio si inclina; spostandosi di lato si versa di più o di meno.
  Trifoglio corre, melata scende piano. Al rilascio il filo si stacca. Pieno il vasetto, arrivano tappo ed etichetta. Lo scroll resta libero.
- **Adozione**: il nome scritto compare sulla targhetta dell'arnia, il colore della cassetta cambia.
- **Tipografia**: Belleza (OFL), un solo peso. Motivo: tratti che si assottigliano come un filo di miele.
- **Colori**: fondo `#cdc5f1`, testo `#2b1a3d`, accento miele `#eda32f` / `#d9790c`; ogni miele ha il colore del suo fiore.
- **Pulsanti e menu** a goccia: bordo dritto in alto, tondo in basso.

## Storyboard

| Scena | Schermate di scroll | Immagine | Passaggio |
|---|---|---|---|
| Apertura | 0–1,5 | cucchiaio, filo, fiori su più piani | il miele sale e copre |
| Dentro il miele | 1,5–2,7 | miele e bollicine | la massa scorre via e gocciola |
| Arnia | 2,7–7,4 | sequenza di 40 fotogrammi | l'ultimo telaino viene davanti |
| Favo | 7,4–10,6 | fotografia del telaino, vuoto poi pieno | si entra nel favo |
| Quattro mieli | poi | vasetti e fiori giganti, percorso orizzontale (verticale sul telefono) | una colata dal favo |
| Fallo colare | | gesto | miele vero in ripresa dal bordo alto |
| Adotta, domande, contatti | | arnia, margherite, ripresa | |

## File

`main.js` regia e sezioni · `miele.js` shader · `dati.js` mieli, tinte, angoli della targhetta · `media/arnia/g`, `media/arnia/p` fotogrammi per
schermo grande e telefono · `scripts/v6-render/cerachiara/` render e lavorazione delle immagini.
Render: dell'arnia grande sono definitivi 14 fotogrammi su 40 (uno ogni tre, dove la scena si posa quando lo scroll si ferma). Gli altri, la
sequenza per telefono, i vasetti e le quattro arnie dell'adozione sono prove a risoluzione minore (circa 450–700 px) ingrandite: la coda era occupata.
Per finirli: `finali2.sh`, `finali3.sh`, poi `codifica.py`.
Parametri di prova: `?fermo` (immagini fisse), `?senza` (senza WebGL), `?subito` (salta l'entrata).

## Fonti

I siti del settore non erano raggiungibili da questo ambiente. Visti solo i riassunti nei risultati di ricerca, per sezioni e lessico:
https://www.3bee.com/en/adotta-alveare · https://www.greenme.it/ambiente/adotta-un-arnia/ ·
https://freedome.it/attivita/apicoltore-per-un-giorno-vicino-milano/ · https://www.focus.it/ambiente/economia-del-miele-come-nasce-e-come-si-fa

Le informazioni su cristallizzazione, conservazione, melata e divieto sotto i 12 mesi sono nozioni generali: l'apicoltore deve confermarle.

## Licenze Envato (progetto «Apicoltura Cerachiara», 24/12/2026)

| Tipo | Titolo e autore | Pagina | Licenza |
|---|---|---|---|
| Video | Golden Liquid Pouring in a Clean Abstract Pattern, vkasporsky | https://app.envato.com/stock-video/64a10015-ed43-41d7-93d7-30855c9b5b49 | efaad58f-fc95-462c-8c8a-8b62dc1e5c76 |
| Foto | Drizzling Honey over Wooden Spoon with Golden Liquid, natika | https://app.envato.com/photos/60a1f5a3-0c8a-455a-b702-b4cf8ab4f9f9 | 6476509d-e634-4808-be10-9a6f3c530d9f |
| Foto | Wildflower Arrangement Isolated on White Background, africaimages | https://app.envato.com/photos/28e1f7ad-6721-432e-9785-c6f699f3aa10 | 2474de05-554c-4b93-9fad-2952e692c399 |
| Foto | Honeycomb on Wooden Frame with Honey Filling Cells, magone | https://app.envato.com/photos/4fe97987-64a2-481a-b945-9f2ed10c2193 | 060825ed-1961-4e78-a6b3-5e848073d5cc |

`scripts/check-video.sh`: piano sequenza OK, nessun taglio. Ritocchi: scontorni; il telaino vuoto è ricavato dalla stessa fotografia; il colore del miele
sul cucchiaio cambia con la scelta. Nessuna persona ritratta.

## Dati

Mieli, formato, sapori, abbinamenti, adozione e visite sono esempi. Prezzi, indirizzo, orari e telefono non ci sono: vanno forniti dal cliente.
I moduli non inviano nulla. Nessuna promessa sulla salute. `noindex`.

## Checklist

- [x] Apertura che dice subito cosa vende, prodotto grande, elementi su più piani
- [x] Scena legata allo scroll, sempre in avanti
- [x] Gesto con mouse, tocco e tastiera, senza bloccare lo scroll
- [x] `prefers-reduced-motion`: pagina completa con immagini fisse
- [x] Schermate guardate a 1440×810, 1366×640, 1920×1080, 820×1180, 390×844
- [x] Nessun errore in console, nessuno scorrimento orizzontale
- [ ] Fluidità su un telefono vero (qui solo browser simulato)
