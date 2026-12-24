# Caseificio Filabianca

Sito dimostrativo pronto da adattare. Il marchio è inventato; formaggi, pezzature, giorni e laboratorio sono esempi.

## Prompt del progetto

> Il tuo sito è il n. 6: slug `filabianca`, CASEIFICIO FILABIANCA (nome da verificare sul web prima di partire), mozzarella, burrata e formaggi freschi fatti ogni mattina, con vendita e laboratorio. Scena forte: la pasta calda che fila, si tira, diventa treccia e finisce nel siero; il latte che versa come transizione fra le sezioni. Gesto: tirare la pasta e intrecciare la treccia, o mozzare la mozzarella (scegli quello che viene più bello e credibile). Fondo pulito e luminoso, bianco del latte contro un colore pieno scelto da te, niente rustico, legno o quadretti.

## Dati del progetto

- **Settore**: caseificio, vendita al banco e laboratorio (`food`)
- **Obiettivo**: ordinare e ritirare al banco, prenotare una mattina in laboratorio, richieste dei locali
- **Nome**: cercato sul web il 24/12/2026, nessun caseificio trovato con questo nome (c'è «Rivabianca», diverso). Non è una verifica di marchio registrato.
- **Da sostituire prima di vendere**: indirizzo, orari, telefono, pezzature, prezzi, regole del laboratorio, invio del modulo.

Per capire come lavora il settore ho letto i risultati di ricerca (non le pagine intere) di: https://www.gamberorosso.it, https://www.scattidigusto.it, https://www.tasteatlas.com, https://www.cittameridiane.it. Nessun testo o nome è stato ripreso.

## Concept

- **Idea**: il bianco del latte contro il rosso del pomodoro. Il latte cade dall'alto e porta da una sezione all'altra.
- **Percorso**: treccia enorme; il latte copre tutto; la pasta fila (ripresa vera, una striscia che si apre a tutto schermo); il latte scola; si tira e si intreccia; la treccia si tuffa nel siero; al banco una goccia colorata apre fior di latte, treccia e burrata; altri formaggi; laboratorio; ordine.
- **Gesto**: trascinare a destra e a sinistra (mouse o dito), frecce sinistra e destra, oppure «Passa un capo». Lo scroll non si blocca e, se nessuno gioca, chiude da solo la treccia.
- **Colori**: pomodoro `#d8391b`, latte `#fdfcfa`, scuro `#3a0f07`, basilico `#0f6b43`, olio `#f6bd1b`.
- **Carattere**: Varela Round 400 (SIL Open Font License), in `fonts/`.
- **Call to action**: «Ordina e ritira», verso il modulo dimostrativo. Non invia niente.

## Tecnica

GSAP e Lenis da `_shared/vendor`. `latte.js` è uno shader WebGL che disegna il latte; senza WebGL le sezioni cambiano senza la colata. `main.js` tiene in memoria solo i fotogrammi vicini. Con `prefers-reduced-motion` la pagina è completa con immagini ferme e la treccia si fa comunque con i pulsanti.

La treccia da intrecciare è generata al computer (40 fotogrammi, `scripts/v6-render/filabianca/`). Tutto il resto del cibo è fotografato o ripreso.

## Materiale Envato

Licenze di progetto «Caseificio Filabianca», 24/12/2026: 1 video e 3 foto. Niente musica, niente immagini generate con l'AI.

| Titolo | Autore | Pagina | Licenza |
|---|---|---|---|
| Workers Manipulate Cheese Material in Bright Factory (video) | francescosgura | https://app.envato.com/stock-video/0144a661-6287-44a2-90e0-3a3c6de31d2f | e39a7590-19ee-4197-ab26-60aab05653dc |
| Fresh braided mozzarella cheese held in two hands | sedrik2007 | https://app.envato.com/photos/cf5aa5bf-09ff-4a7a-a388-673ae2091dd0 | c81f0fa4-1959-432b-ab50-3a501bf8ee50 |
| Fresh Burrata Cheese on a Plate With Filling | katrinshine | https://app.envato.com/photos/bcb85040-582b-4339-a176-b64741abbd62 | 2acec477-bed3-4ef9-b93b-58c36c91a2b9 |
| Fresh Buffalo Mozzarella Cheese on White Background | gresei | https://app.envato.com/photos/f5f74cc9-a9c3-46db-b536-1951ab58bff5 | ba3008de-147f-43fa-b99b-1c4cbee40d33 |

Il titolo della ripresa in inglese parla anche di caciocavallo: è la stessa filatura della pasta filata. La foto della palla è di mozzarella di bufala e nel sito rappresenta il fior di latte: da sostituire con una foto del cliente.

`scripts/check-video.sh` sulla ripresa intera non trova tagli né dissolvenze, ma segnala salti sospetti fra 6,08 e 6,84 s (braccia veloci). Il sito usa solo i primi 5,68 s.
