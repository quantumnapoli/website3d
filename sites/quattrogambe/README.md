# QUATTROGAMBE, sedia

Collezione Vol. 08 «Dentro il prodotto» (`docs/COLLECTION-VOL8.md`). Marchio di fantasia.

## Prompt del committente (testuale)

> Noni di creare prodotti 3D spettacolari, tipo immagina come se fossero dei prodotti degli auricolari, delle cuffiette, stile dei telefoni. Devi creare dei siti spettacolari su prodotti di design, dove l'idea è fare stile Apple, ma in realtà poi è tutto in 3D. Puoi vedere i siti di TikTok e Instagram. Ti giro dei video, te li vedi e cerchi di rifare gli stessi effetti per una decina, una ventina di siti.

> il video che ti ho mandato ha tutta una serie di clip con effetti che dovremmo ricreare

## Effetto

Dal video, clip 4 (la scritta gigante): il testo attraversa lo schermo in orizzontale mentre gli oggetti gli passano davanti e dietro a velocità diverse. Qui gli oggetti sono sedie vere in 3D, che si possono girare.

## Come è fatto

- `prodotto.js`: geometria generata in codice. Nessun modello scaricato, niente Higgsfield.
- `main.js`: regia del sito sopra `shared/engine/prodotto/` (luce, forme, testi a tempo, tatto, pagina senza WebGL).
- Font: Funnel Display (SIL OFL). Larga e piena, regge la scritta gigante senza diventare un poster anni Ottanta.
- Il modulo finale è una demo e non invia nulla. Nessuna specifica tecnica dichiarata: il prodotto non esiste.

## Checklist

- [x] Prima schermata: si capisce subito cosa vende
- [x] Desktop e telefono, tocco compreso
- [x] Movimento ridotto, tastiera, pagina senza WebGL
- [ ] Prova su telefoni veri e Safari
