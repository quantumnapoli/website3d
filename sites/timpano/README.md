# TIMPANO, auricolari senza fili

Pilota della collezione Vol. 08 «Dentro il prodotto» (`docs/COLLECTION-VOL8.md`). Marchio di fantasia.

## Prompt del committente (testuale, 24/12/2026)

> Noni di creare prodotti 3D spettacolari, tipo immagina come se fossero dei prodotti degli auricolari, delle cuffiette, stile dei telefoni. Devi creare dei siti spettacolari su prodotti di design, dove l'idea è fare stile Apple, ma in realtà poi è tutto in 3D. Puoi vedere i siti di TikTok e Instagram. Ti giro dei video, te li vedi e cerchi di rifare gli stessi effetti per una decina, una ventina di siti.

Video ricevuti: `instagram.com/reel/Dg2msKPR1Ed` (visibile solo la copertina) e `vm.tiktok.com/YNWxaXasV` (visto per intero).

## Concept

Fuori un colore solo, uguale alla pagina. Dentro rame, oro e acciaio. Tutto il sito serve a guardare dentro.

| Tempo | Cosa succede | Da dove viene |
|---|---|---|
| Apertura | Una macchia liquida segue mouse o dito e scioglie il guscio | la visiera scoperta dal mouse |
| Raggi | Fondo nero, una lama di luce toglie il guscio e lascia il contorno | il camion attraversato dalla luce |
| Pezzi | Undici pezzi si separano, con il loro nome | esploso classico di prodotto |
| Suono | La camera entra dal gommino e si ferma davanti alla membrana che vibra | il tunnel dopo il camion |
| Colori | La membrana si apre a cerchio; cinque colori per pagina, auricolari e custodia | |
| Fine | Gli auricolari scendono nella custodia e si chiude il coperchio | |

## Come è fatto

- `prodotto.js`: auricolare e custodia sono geometria generata in codice, interni compresi. Nessun modello scaricato, nessuna immagine generata, niente Higgsfield.
- `scena.js`: luce da studio, maschera liquida, taglio dei gusci nello shader, contorno ai raggi X. È la base per gli altri siti della collezione.
- Font: Urbanist (SIL OFL), le sue O sono tonde come le calotte.
- Il modulo finale è una demo: non invia nulla. Nessuna specifica tecnica dichiarata, perché il prodotto non esiste.

## Checklist

- [x] Prima schermata: si vede subito che sono auricolari
- [x] Desktop e telefono, tocco compreso
- [x] Movimento ridotto, tastiera, pagina senza WebGL
- [ ] Prova su telefoni veri e Safari
