# Colatura: il nastro liquido che scopre l'inchiostro

Replica, per disegno ed effetto, del riferimento n. 86 scelto dal committente (vedi `docs/REPLICHE.md`).

## Prompt del progetto

> Mi dai la lista di tutti i video di questi siti? Mi scarichi e io ti dico quale voglio replicare e tu li replichi uguali.
> Perché la differenza sta anche nel design: se tu compri gli effetti, ma non compri il design, la roba che fai fa cagare.

> ma nooo, non dovevi fare gli stessi elementi proprio, doveva essere l'immagine figa con lo sfondo unico, ma non puoi fare anche
> gli stessi personaggi

> Passa a Ink Reveal

## Dati del progetto

- **Brand**: Colatura, studio di fantasia. Nessun dato reale, nessun recapito.
- **Settore**: `design`
- **Materiali forniti**: solo il video di riferimento, che resta fuori dalla repo.
- **Che cosa è uguale**: impaginazione, misure e peso dei testi, parola gigante in Inter Black, colori di fondo, larghezza e durata del
  nastro, coda che sfuma, ombra lilla in ritardo, lettere bianche che si spostano con la velocità, gocce che si staccano e scivolano,
  puntino in negativo.
- **Che cosa è nostro**: nome, testi in italiano, codice, l'inchiostro, le due schermate in più con la marea che le collega, la mano
  automatica quando nessuno tocca niente, la versione per telefono con la parola spezzata in sillabe.

## Come è fatto

- `style.css`: ogni misura è in `--u`, un pixel del riferimento (1920 di larghezza). I testi piccoli non scendono sotto gli 11 px.
- `inchiostro.js`: due passate WebGL2, senza Three.js. La prima, su una tela piccola, calcola la distanza dal bordo di nastro, ombra,
  gocce e marea; la seconda, a piena risoluzione, riempie il bordo con l'inchiostro e con le lettere bianche. Per questo il bordo resta
  netto e il costo basso.
- `main.js`: punti del puntatore con la loro età, gocce, lettere, marea legata allo scroll, navigazione. Sul telefono, mentre la pagina
  scorre, la posizione del dito si ricava dallo scorrimento, perché il browser manda pochi eventi. Quando sullo schermo non c'è niente
  di bagnato il disegno si ferma.
- `media/luce-N.webp`, `tinta-N.webp`, `moto-N.webp`: luce, tinta e velocità dell'inchiostro. I colori non sono nell'immagine: li
  mette `main.js` con le tavolozze, quindi cambiare palette è una riga.
- `media/inter.woff2`: Inter 6.0.0, licenza OFL 1.1.

## L'inchiostro

Nessuna foto e nessun credito: è una simulazione di fluido in 3D fatta da noi (`scripts/inchiostro/`). Dodici getti di colore entrano in
una vasca di 172 × 136 × 50 celle; poi, per ogni punto dell'immagine, si risale la corrente fino al getto da cui è partito, così i
filamenti restano nitidi, e una luce dall'alto attraversa il volume. Le tre schermate sono tre istanti della stessa vasca.

## Comandi

Mouse o dito per stendere l'inchiostro. Scroll, tasti freccia e pagina, menu, pillola e "Sfoglia" per cambiare schermata.

## Deroghe a `docs/PROMPT-BASE.md`

Niente video: il riferimento non ne ha e la richiesta è "uguale". La call to action è la pillola del riferimento e porta alla schermata
successiva.

## Verifiche

- [x] Confronto affiancato con il riferimento, ripercorrendo lo stesso tracciato del puntatore agli stessi istanti
- [x] `scripts/test-sites.mjs --only=colatura`
- [x] Rotella, tasti, menu, pillola, link diretto a una schermata, swipe lenti e veloci, movimento ridotto, senza WebGL, senza JavaScript
- [x] 15 formati da 320 × 568 a 2560 × 1080: nessuna sovrapposizione, testo minimo 11 px
- [ ] Fluidità su un telefono e su una scheda grafica veri (qui il browser di prova disegna via software)
