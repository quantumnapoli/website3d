# Vetro Vivo: il cubo di vetro che spezza le parole

Replica fedele, per disegno ed effetto, del riferimento n. 13 scelto dal committente (vedi `docs/REPLICHE.md`).

## Prompt del progetto

> Mi dai la lista di tutti i video di questi siti? Mi scarichi e io ti dico quale voglio replicare e tu li replichi uguali.
> Perché la differenza sta anche nel design: se tu compri gli effetti, ma non compri il design, la roba che fai fa cagare.

Scelta del committente nella pagina di selezione: **Design World** (categoria Creative di recordmee.com).

## Dati del progetto

- **Brand**: Vetro Vivo, di fantasia. Nessun dato reale, nessun recapito.
- **Settore**: `design`
- **Materiali forniti**: solo il video di riferimento, che resta fuori dalla repo.
- **Che cosa è uguale**: griglia, margini, misure e peso dei testi, colori, cubo (posizione, inclinazione, colore del vetro, frange,
  linee incise sulle facce), pulsanti, pallini, numero gigante tagliato dal bordo.
- **Che cosa è nostro**: nome, testi in italiano, codice, i quadri 08 e 09 (sfera e lastra), la versione per telefono.

## Come è fatto

- `style.css`: ogni misura è in `--u`, un pixel del riferimento (1920 × 1414). Così le proporzioni restano le stesse a ogni finestra.
- `vetro.js`: un solo shader WebGL2, senza Three.js. Il solido è un parallelepipedo smussato: cambiando semilati e raggio passa da cubo
  a sfera a lastra. Per ogni pixel si trovano la faccia davanti e quella dietro; insieme spostano la scritta, letta una volta per ogni
  lunghezza d'onda. I riflessi vengono da pannelli di luce calcolati, come in uno studio fotografico.
- `main.js`: la posizione delle righe è una funzione pura dello scroll, usata sia dall'HTML sia dalla scritta dentro il vetro, quindi le
  due non si staccano mai. Se i fotogrammi arrivano tardi la qualità scende di un livello.
- `?fermo=SECONDI` blocca il tempo alla qualità massima: serve per confrontare un fotogramma con il riferimento.

## Comandi

Scroll, frecce a schermo, tasti ← →, voci del menu, "Esplora ora". Il mouse inclina il vetro; su telefono lo si gira trascinando di lato.

## Deroghe a `docs/PROMPT-BASE.md`

Il riferimento è una sola schermata: niente video, particelle o capitoli aggiunti, perché la richiesta è "uguale".

## Verifiche

- [x] Confronto affiancato con il riferimento a 1920 × 1414
- [x] `scripts/test-sites.mjs --only=vetrovivo`
- [x] Frecce, menu, tastiera, movimento ridotto; 390 × 844, 360 × 640, 844 × 390, 768 × 1024, 2560 × 1080
- [ ] Fluidità su un telefono e su una scheda grafica veri (qui il browser di prova disegna via software)
