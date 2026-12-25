# BORBOTTA, macchina da caffè

Collezione Vol. 08 «Dentro il prodotto» (`docs/COLLECTION-VOL8.md`). Marchio di fantasia.

## Prompt del committente (testuale)

> Noni di creare prodotti 3D spettacolari, tipo immagina come se fossero dei prodotti degli auricolari, delle cuffiette, stile dei telefoni. Devi creare dei siti spettacolari su prodotti di design, dove l'idea è fare stile Apple, ma in realtà poi è tutto in 3D. Puoi vedere i siti di TikTok e Instagram. Ti giro dei video, te li vedi e cerchi di rifare gli stessi effetti per una decina, una ventina di siti.

> il video che ti ho mandato ha tutta una serie di clip con effetti che dovremmo ricreare

## Effetto

Dal video, clip 8 (l’auto bianca): la finestra con il prodotto si allarga a tutto schermo, il prodotto ruota, la camera si tuffa su un dettaglio, poi la pagina scorre via e arriva un titolo a strati. Qui il dettaglio è il beccuccio e chi visita fa il caffè.

## Come è fatto

- `prodotto.js`: geometria generata in codice. Nessun modello scaricato, niente Higgsfield.
- `main.js`: regia del sito sopra `shared/engine/prodotto/` (luce, forme, testi a tempo, tatto, pagina senza WebGL).
- Font: Host Grotesk (SIL OFL). Tonda e compatta come la macchina.
- Il modulo finale è una demo e non invia nulla. Nessuna specifica tecnica dichiarata: il prodotto non esiste.

## Checklist

- [x] Prima schermata: si capisce subito cosa vende
- [x] Desktop e telefono, tocco compreso
- [x] Movimento ridotto, tastiera, pagina senza WebGL
- [ ] Prova su telefoni veri e Safari
