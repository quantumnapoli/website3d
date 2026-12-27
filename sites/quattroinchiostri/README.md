# Tipografia Quattroinchiostri

Tipografia che stampa biglietti, cataloghi, manifesti e confezioni per aziende e privati. Sito n. 20 della Collection Vol. 06. Settore: `print` (stampa).

## Prompt del committente (testuale)

> Il tuo sito è il n. 20: slug `quattroinchiostri`, la tipografia (nome completo, scena e gesto di partenza in docs/COLLECTION-VOL6.md; nome da verificare sul web prima di partire). NESSUN render finale Cycles: la coda è piena. Lavora con WebGL/canvas (retino vero, sovrapposizione sottrattiva di ciano, magenta, giallo e nero, inchiostro che si stende) e con foto o una ripresa vere Envato (rulli, carta, stampati). Scena forte: una foto splendida nasce dai quattro colori che passano uno dopo l'altro con lo scroll, partendo da un punto di retino enorme e arretrando fino al manifesto finito. Gesto: mettere a registro le quattro lastre fuori posto trascinandole, finché l'immagine diventa nitida; mouse, dito, tastiera. Sezioni concrete: biglietti, cataloghi, manifesti, confezioni, carte, come mandare il file, preventivo dimostrativo. Si deve capire subito che è una tipografia che stampa per aziende e privati.

## Concept

- **Apertura.** Quattro rulli entrano da destra uno dopo l'altro e stampano un'ara: prima ciano, poi magenta, giallo e nero. Si fermano a sinistra e lasciano vedere i quattro passaggi insieme. In basso fluttuano un biglietto, un catalogo e una scatola.
- **Scena forte.** Un rullo copre tutto di ciano: è un solo punto di retino. Lo scroll arretra senza stacchi mentre passano magenta, giallo e nero, fino al manifesto 70 × 100 affisso in strada.
- **Gesto.** Le quattro lastre sono fuori posto. Si trascinano le croci di registro (mouse, dito) o si usano le frecce (Maiuscole per i passi piccoli). Con il mouse si può trascinare anche la foto. Vicino al punto giusto la lastra si aggancia.
- **Passaggi.** Un rullo verticale stende il fondo della sezione seguente: giallo, ciano, nero, rosa. I pulsanti hanno i segni di taglio, sotto il menu c'è la scala dei colori di controllo.
- **Sezioni.** Macchina (offset e digitale), biglietti, cataloghi, manifesti, scatole che si piegano dalla fustella, carte con lente, come preparare il file, preventivo con il foglio macchina.
- **Carattere.** Instrument Sans (OFL), pesi 400 e 600: gli incavi negli angoli ricordano quelli che si lasciano per l'inchiostro.
- **Colori.** Carta `#fafaf8`, nero `#171717`, ciano `#00a5e3`, magenta `#e6007c`, giallo `#ffec00`.

## Come sono fatte le immagini

- **Retino.** Shader WebGL2 (`stampa.js`): ciano 15°, magenta 75°, giallo 0°, nero 45°, sovrapposizione sottrattiva. Quando il punto è troppo piccolo per lo schermo passa al tono continuo.
- **Lastre.** Ogni foto è separata in quattro immagini grigie da `scripts/v6-render/quattroinchiostri/lastre.py`. È una separazione semplificata, senza profilo ICC.
- **Rulli, lente, carta, scatola e catalogo.** Disegnati da shader e CSS. Nessun render Blender.
- **Ritocchi.** Sfondo del camaleonte prolungato in alto, fondo dell'ara pulito, testo di esempio sul manifesto. Nessuno strumento generativo.
- `media/fermo-*.webp` e `media/thumb.jpg` sono fotogrammi del sito.

## Fonti e licenze (Envato, progetto «TIPOGRAFIA QUATTROINCHIOSTRI»)

| Contenuto | Autore | Licenza | Pagina |
|---|---|---|---|
| Foto «Vibrant Scarlet Macaw Flying on a White Background» | Lifeonwhite | 59b3e8c9-4820-45f1-98b7-febd28c2a701 | https://app.envato.com/photos/a4e058cc-6e28-49ab-b1a1-f1ccde09480e |
| Foto «Colorful Chameleon Close Up Portrait Exotic Wildlife» | akportfolio24 | 872f72f1-a951-4ab2-965f-0007e9885db8 | https://app.envato.com/photos/eb30261b-7752-4b7d-9377-11c8e006e0a2 |
| Foto «Blank White Sign on Building in a City» | shiwork | f92470d2-1180-42b0-a703-2683aba7e8fe | https://app.envato.com/photos/114acd3c-14e3-400c-a6df-e78ef84d56a7 |
| Video «Industrial Offset Printing Machine Rapidly Processing Colorful Posters» | voffka23 | e5fb1e40-c7ce-4c1d-9b5b-73abc08eb846 | https://app.envato.com/stock-video/fdde16a3-993d-484d-bbc0-a6a7ac6fa348 |

Musica: nessuna.

## Dati

- **Nome**: cercato sul web il 24/12/2026, nessun omonimo fra i risultati (il più vicino è «NostroInchiostro», stampa a caratteri mobili, Roma). Non è una verifica nel registro dei marchi.
- **Calcoli del preventivo**: resa sul foglio 70 × 100, numero di fogli e peso sono calcolati davvero. L'altezza della pila è una stima. Mancano gli scarti di avviamento e il prezzo.
- **Regole per il file** (3 mm, 300 punti per pollice, CMYK, caratteri incorporati): usuali nel settore, prese da riassunti di ricerca e non da pagine lette per intero. Vanno confermate dalla tipografia, come le grammature.
- **Esempi di fantasia**: nomi sui biglietti, manifesti, catalogo, scatola. Servizi e lavorazioni descritti sono ipotesi. Mancano indirizzo, telefono e orari.
- Il modulo è dimostrativo e non invia nulla.

## Verifica

- [x] Prima schermata: attività, prodotto e frase concreta
- [x] 1440×810, 1366×640, 1920×1080, 820×1180, 390×844
- [x] Gesto con mouse, tocco e tastiera; la rotella resta libera
- [x] Ripresa in piano sequenza (`check-video.sh`)
- [x] Movimento ridotto: pagina completa a immagini fisse
- [x] Nessuno scroll orizzontale, nessun errore in console, `test-sites.mjs` superato
- [ ] Fluidità su telefoni e schede grafiche veri: qui solo WebGL via software
- [ ] Dati reali del cliente
