# Mazzo: manifesti che non stanno fermi

Replica, per disegno ed effetto, del riferimento n. 9 scelto dal committente (vedi `docs/REPLICHE.md`).

## Prompt del progetto

> Mi dai la lista di tutti i video di questi siti? Mi scarichi e io ti dico quale voglio replicare e tu li replichi uguali.
> Perché la differenza sta anche nel design: se tu compri gli effetti, ma non compri il design, la roba che fai fa cagare.

> ma nooo, non dovevi fare gli stessi elementi proprio, doveva essere l'immagine figa con lo sfondo unico, ma non puoi fare anche
> gli stessi personaggi

> Passa a Card Story

## Dati del progetto

- **Brand**: Mazzo, di fantasia. Nessun dato reale, nessun recapito.
- **Settore**: `design`
- **Materiali forniti**: solo il video di riferimento, che resta fuori dalla repo.
- **Che cosa è uguale**: impaginazione, misure e peso dei testi, barra di vetro, parola che scorre tra parentesi, righello a destra,
  spirale con l'angolo dei semi di girasole, ventaglio di 36 pagine, griglia inclinata, i due passaggi e i loro tempi, sfocatura che
  separa i colori verso il centro e ai bordi.
- **Che cosa è nostro**: nome, testi in italiano, codice, i nove manifesti con le loro immagini, il pulsante "Mescola", la carta che si
  pesca e viene in primo piano, il ventaglio che si gira a mano, la versione per telefono.

## Come è fatto

- `style.css`: ogni misura è in `--u`, un pixel del riferimento (1440 di larghezza).
- `carte.js`: WebGL2 senza librerie. Una sola chiamata disegna le 56 carte, che si curvano sulla scheda grafica; una seconda passata fa
  la lente, con meno campioni sui telefoni.
- `main.js`: le tre disposizioni e i passaggi. Ogni carta uscita dalla spirale prende il posto del ventaglio più vicino a dove si trova;
  poi il ventaglio fa un giro intero e le carte, superato un cancello in fondo a destra, salgono verso il piano della griglia. Due
  manifesti uguali non finiscono mai vicini, se si può evitare.
- Se la macchina rallenta, la definizione scende da sola un gradino alla volta. Nella schermata in pausa il disegno si ferma.
- `media/inter.woff2`: Inter 6.0.0, licenza OFL 1.1.

## I manifesti

Nessuna foto e nessun credito: sono scene 3D nostre, calcolate con Blender Cycles (`scripts/manifesti/`). I titoli si compongono sopra le
immagini in `scripts/manifesti/manifesti.html`, con caratteri liberi (OFL) che restano fuori dal sito perché il testo è già nell'immagine.

## Comandi

Scroll, tasti freccia e pagina, menu per cambiare schermata. Trascina per far girare il ventaglio. Nella griglia tocca una carta o premi
"Pesca una carta"; di nuovo, o Esc, per rimetterla a posto. "Ferma" blocca tutto il movimento continuo.

## Deroghe a `docs/PROMPT-BASE.md`

Niente video: il riferimento è tutto in tempo reale e la richiesta è "uguale". Le chiamate all'azione sono i due pulsanti del riferimento e
qui fanno qualcosa nella pagina, senza promettere servizi che non esistono.

## Verifiche

- [x] Confronto affiancato con il riferimento negli stessi istanti: spirale, ventaglio, griglia e i due passaggi
- [x] `scripts/test-sites.mjs --only=mazzo`
- [x] Rotella, tasti, menu, link diretto a una schermata, dito, carta pescata con clic, tocco e pulsante, Esc, "Ferma"
- [x] Cambio di formato a pagina aperta, scheda grafica persa e ritrovata, movimento ridotto, senza WebGL, senza JavaScript
- [x] 15 formati da 320 × 568 a 2560 × 1080: nessuna sovrapposizione, testo minimo 12 px
- [ ] Fluidità su un telefono e su una scheda grafica veri (qui il browser di prova disegna via software)
