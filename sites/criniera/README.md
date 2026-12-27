# Maneggio Criniera

Scuola di equitazione per bambini e adulti, passeggiate a cavallo e pensione per cavalli. Sito n. 35 della Collection Vol. 06. Settore: `sport` (equitazione).

## Prompt del committente (testuale)

> Il tuo sito è il n. 35: slug `criniera`, il maneggio (nome completo, scena e gesto di partenza in docs/COLLECTION-VOL6.md; nome da verificare sul web prima di partire). NESSUN render finale Cycles: la coda è piena. Costruisci tutto con riprese e foto vere Envato (cavallo al galoppo di lato o al rallentatore per lo scroll fotogramma per fotogramma, criniera in primo piano, sella e finimenti scontornati). Scena forte: il cavallo galoppa con il tuo scroll, più scorri veloce più accelera, dal passo al trotto al galoppo. Gesto secondo il documento, oppure uno migliore se lo motivi, che funzioni con mouse, dito e tastiera. Sezioni concrete: scuola per bambini e adulti, passeggiate, pensione per cavalli, prova. Niente stile western, niente seppia, niente caratteri graziati antichi: moderno, luminoso, elegante. Non alterare volti o corpi delle persone nelle foto.

## Concept

- **Apertura.** Un cavallo bianco vero, ripreso di lato e scontornato, entra al passo su campo arancio. Davanti, le tavole bianche del rettangolo di dressage portano una lettera ciascuna: C R I N I E R A. In alto la frase che dice cosa fa il maneggio.
- **Scena forte.** Lo scroll fa passare le tavole Passo, Trotto, Galoppo e cambia il colore del campo. La velocità dello scroll fa accelerare il cavallo: piano resta al passo, più svelto trotta, veloce galoppa. La falcata va sempre in avanti, anche tornando su.
- **Gesto, «Cambia andatura».** Il ferro di cavallo scorre sulla traversa in tre posizioni: mouse, dito, frecce, Inizio e Fine. Segue da solo l'andatura quando si scorre. Fuori dalla traversa la pagina scorre normalmente.
- **Zoccoli.** Sulle tavole quattro ferri si accendono con i tempi dell'andatura: quattro al passo, due in diagonale al trotto, tre al galoppo.
- **Scuola.** Un ostacolo da salto: ogni barriera è un livello. Scegliendola cambiano testo, durata e chi sta in sella.
- **Passeggiate.** Sei listelli si aprono sulla foto del gruppo; tre percorsi con profilo del terreno e ferro che lo percorre.
- **Pensione.** Lo stesso cavallo attraversa la giornata, dalle 7 alle 20: cielo, sole e ombra cambiano con l'ora.
- **Prova.** La sella cade sul cavalletto e rimbalza; cosa porti, cosa diamo noi, modulo dimostrativo.
- **Carattere.** Mona Sans (OFL), pesi 400 e 600: ha l'asse della larghezza. Le lettere del nome si allargano con la falcata, «Passo» è stretto e «Galoppo» è largo.
- **Colori.** Arancio `#f2602e`, turchese `#35b4c4` (la capezza del cavallo), giallo `#f9bf2c`, petrolio `#0d2b33`, bianco.

## Come sono fatte le immagini

- Tre riprese vere, ognuna un piano sequenza. Di ognuna si usa una falcata completa: 35 fotogrammi di passo, 25 di trotto, 28 di galoppo.
- Scontorno fotogramma per fotogramma con il modello di segmentazione BiRefNet eseguito in locale (non genera nulla: calcola solo la maschera). Poi raddrizzamento, stessa scala del busto, terreno alla stessa quota, luce uniformata. La ripresa del galoppo è specchiata, perché il cavallo andava verso sinistra. Il ciclo si chiude dissolvendo gli ultimi fotogrammi sui primi.
- Due serie: 1332 px per schermi grandi, 868 px per telefoni.
- Bambina, cavalieri e sella: foto vere, solo scontornate. Nessun ritocco a volti o corpi.
- Staccionata, terreno, ombra, polvere e fieno sono disegnati sul canvas. L'ombra è la sagoma del fotogramma stesso.
- Nessuno strumento generativo, nessun render. Script in `scripts/v6-render/criniera/`.

## Fonti e licenze (Envato, progetto «MANEGGIO CRINIERA»)

| Contenuto | Autore | Licenza | Pagina |
|---|---|---|---|
| Video «White Horse Galloping Freely in Rural Paddock» (galoppo) | video80x | 8941875d-1735-433e-b936-738ca5611447 | https://app.envato.com/stock-video/30c9ebc2-5a5c-4644-b013-81e139a3c4bf |
| Video «White Horse Walking in Corral on Farm» (passo) | video80x | c49afbee-1081-41a3-bde6-2bec96486a8c | https://app.envato.com/stock-video/7684e548-98f6-487d-968c-6920a27ce4ab |
| Video «Majestic White Horse Running Freely in Enclosure» (trotto) | video80x | b9af9c4c-6558-41f3-97dd-3bbcdb6012ac | https://app.envato.com/stock-video/cfc0b4a1-e4c3-4cdd-8771-b25166a44899 |
| Foto «Happy Young Girl Riding a Brown and White Pony Outdoors» | cynoclub | 6e1f90a3-c649-44f2-a79e-2bce25cd7552 | https://app.envato.com/photos/78c0f9fe-8087-4e3b-be81-0c8ece9da796 |
| Foto «People Riding Horses in Countryside During Daytime» | Mint_Images | f32c57e7-bdbd-4cae-a9e6-b56d21edd56a | https://app.envato.com/photos/84ea6672-c0b0-49d7-97ad-533b4c3b5955 |
| Foto «Elegant black dressage saddle isolated on white background» | cynoclub | f493f5eb-f985-472a-b826-ebb8c7b1a480 | https://app.envato.com/photos/413a646e-056e-427e-9135-172749e3748f |

I video sono tre e non uno perché nessuna ripresa trovata contiene tutte e tre le andature. Musica: nessuna.

## Dati

- **Nome**: cercato sul web il 24/12/2026, nessun maneggio o centro ippico «Criniera» fra i risultati. Non è una verifica nel registro dei marchi.
- **Veri**: tempi delle andature (passo quattro, trotto due, galoppo tre più sospensione).
- **Tipici del settore, da confermare**: pony per i più piccoli, prime lezioni alla longia, paddock quotidiano, maniscalco ogni 6–8 settimane, casco fornito dal maneggio. Vengono da conoscenza generale e dai riassunti dei risultati di ricerca; le pagine non sono state aperte.
- **Esempi**: età, durate, numero di allievi, percorsi, orari della giornata, servizi compresi. Mancano prezzi, indirizzo, telefono e orari: li fornisce il cliente.
- Il modulo è dimostrativo e non invia nulla.

## Verifica

- [x] Prima schermata: attività, cavallo e frase concreta
- [x] `scripts/test-sites.mjs --only=criniera`: superato
- [x] Schermate guardate a 1440×810, 1366×640, 1920×1080, 820×1180 e 390×844
- [x] Andatura provata con rotella (piano, media, veloce, indietro), trascinamento con mouse, dito, frecce, Inizio e Fine
- [x] Scuola, passeggiate e modulo provati; obiettivi di tocco da almeno 44 px
- [x] Le tre riprese passano `check-video.sh`: piano sequenza
- [x] Movimento ridotto: pagina completa, cavallo fermo, tavole una sotto l'altra
- [x] Nessuno scroll orizzontale, nessun errore in console
- [ ] Fluidità su telefoni veri (provata solo in Chromium senza scheda grafica)
- [ ] Dati reali del cliente
