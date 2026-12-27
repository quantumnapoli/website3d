# SONDA — dentro il corpo, granello per granello

Tredicesimo sito della **Flat Depth Collection Vol. 03** (`docs/COLLECTION-VOL3.md`). Brand di fantasia.

## Prompt del progetto

Richiesta del committente (testuale), con il video di riferimento
https://pub-1e5b4001b36b47e28e6a2fb775966a79.r2.dev/previews/somata.mp4 :

> possiamo rifarlo?

Il riferimento è il sito di una clinica di diagnostica per immagini (13,5 s, 1280×760): tre sezioni a schermo pieno
(cuore, polmoni, cervello), organi fatti di particelle fittissime come sabbia scolpita, il cursore che disgrega la superficie,
organi che si disfano e si ricompongono tra una sezione e l'altra, un piccolo monitor scuro con la «sezione dal vivo» sotto il
cursore, cornice chiara con angoli a scalini. Indicazione del coordinatore: un sito **ispirato** al riferimento ma originale,
con nome, logo, testi e colori propri, senza copiare il layout al pixel.

## Dati del progetto

- **Brand**: SONDA (di fantasia): centro di diagnostica per immagini.
- **Settore** (`sector`): `health`.
- **Sito ufficiale**: nessuno. Nessun link esterno.
- **Informazioni verificate**: solo dati anatomici generali, dichiarati come valori medi «circa»:
  circa 100.000 battiti al giorno; frequenza a riposo di un adulto tra 60 e 100 battiti al minuto; circa 6 litri di capacità
  polmonare totale; polmone destro con tre lobi e sinistro con due; il cervello è circa il 2% del peso corporeo e usa circa il
  20% dell'energia a riposo. Le descrizioni di risonanza, TC ed ecografia sono generali.
- **Niente dati inventati**: nessun indirizzo, prezzo, medico, orario o recensione. La sezione «Il centro» e la nota in fondo
  dicono che il centro non esiste e che i numeri non sono indicazioni cliniche.

## Concept

- **Idea portante**: la diagnostica per immagini vede il corpo a fette. Qui gli organi sono fatti di sabbia: il puntatore li
  sfiora e i granelli si sollevano, il monitor mostra la fetta all'altezza del puntatore, lo scroll li sgretola e ne compone un altro.
- **Differenze dal riferimento**: nome, logo (anello con linea di scansione e punto che pulsa), testi, palette
  (terracotta e indaco su rosa argilla; ottanio su azzurro acqua; cobalto e magenta su sabbia), tipografia (Onest + Martian Mono),
  numeri e titoli diversi, pulsante «Avvia la scansione» che fa davvero passare la scansione sull'organo, traccia di fondo che
  cambia natura (ECG, respiro, onde cerebrali), organi che germogliano dal loro punto d'origine.
- **Call to action**: nessuna conversione (il centro non esiste). «Il centro» nella nav porta alla sezione che lo dichiara;
  «Avvia la scansione» è un'azione sulla pagina; «Ricomincia dal cuore» riporta su.
- **Palette e font**: carta `#f5f1ec`, inchiostro `#1c1720`; scene `#f1dcd2`, `#d4e2e3`, `#eae1cd`. Onest 300/400/500, Martian Mono.

## Il 3D

Un solo canvas WebGL (Three.js r170 da `_shared`), una `THREE.Points` per organo con `ShaderMaterial` proprio (`js/punti.js`).

### Come sono fatti gli organi (procedurali, 0 crediti)

Le forme sono funzioni distanza con segno scritte in `tools/genera-organi.mjs` (si lancia a mano con Node; la pagina legge
solo i `.bin`). Il generatore cerca prima, su una griglia grossolana, le celle vicine alla superficie; dentro quelle campiona
per rifiuto un guscio di spessore costante (distanza stimata |d|/|∇d|, così le pareti ripide dei solchi ricevono tanti granelli
quanto il resto), proietta ogni punto sulla superficie con passi di Newton, lo affonda un poco (spessore della sabbia) o, per il 6% dei punti, lo stacca verso l'esterno
(bordo che sfrangia), calcola normale e **occlusione ambientale** campionando la SDF lungo la normale (pieghe scure) e la
parte anatomica; nei solchi l'occlusione è rinforzata dalla loro profondità. 110.000 punti per organo, mescolati, 10 byte a punto (1,1 MB per organo).

| Organo | Costruzione |
|---|---|
| Cuore | cono inclinato con l'apice in basso a destra di chi guarda (la sinistra del paziente): ventricolo sinistro più lungo e spesso che fa la punta, ventricolo destro più corto che lo avvolge davanti e sale nel cono arterioso; atri e auricole a orecchio con bordo festonato e superficie increspata; solco coronarico e solchi interventricolari incisi, con un cordone di grasso epicardico un po' bitorzoluto e l'arteria in rilievo; rami coronarici che camminano sulla superficie verso l'apice, si dividono e si assottigliano (rilievi, non tubi); leggeri fasci muscolari elicoidali. Vasi organici: curve con un raggio per punto di controllo e piccole bozze, raccordati al corpo con unione morbida (ogni gruppo di vasi si raccorda al corpo, non agli altri vasi): aorta con bulbo, arco e tre tronchi sovraortici che si assottigliano; tronco polmonare davanti all'aorta che si biforca sotto l'arco; vena cava superiore con la brachiocefalica sinistra; vene polmonari |
| Polmoni | due lobi da ellissoidi rastremati verso l'apice, parete mediale appiattita, base concava sul diaframma, incisura cardiaca a sinistra, scissure (tre lobi a destra, due a sinistra); impronta dell'albero bronchiale come solchi ramificati; trachea ad anelli e bronchi principali |
| Cervello | ellissoide deformato con lobi frontale, temporale e occipitale, fondo appiattito, scissura longitudinale profonda tra gli emisferi e scissura laterale (di Silvio) scolpite nella forma. Circonvoluzioni da un **motivo di Turing** calcolato sulla superficie: equazione di Swift-Hohenberg su circa 19.000 punti a disco di Poisson (laplaciano su grafo simmetrico, passo semi-implicito con gradiente coniugato, circa 3 s), con numero d'onda che varia piano (le strisce si piegano e si biforcano) e una forzante che tiene solchi il solco centrale e la scissura laterale, così i giri vicini corrono paralleli a loro. Ne escono giri a vermicello di larghezza quasi costante; il profilo a S dà dorsi arrotondati e solchi stretti e profondi. Cervelletto con lamelle parallele fitte e scissura orizzontale; ponte e tronco encefalico lisci |

Non si è usato Higgsfield `generate_3d`: il cuore procedurale regge e serve diviso in parti (colori, battito, monitor).
**Crediti Higgsfield spesi: 0.**

### Shader

- punti di dimensione variabile, luce diffusa avvolgente + bordo, occlusione per punto, granelli chiari sparsi;
- granelli sul retro nascosti (niente puntini scuri tra quelli davanti);
- **pennello**: scia di 12 punti del puntatore con età; raggio d'azione, soffio verso l'esterno e verso la camera, colore che
  schiarisce in nuvola, ritorno a molla (inviluppo con piccola oscillazione);
- **composizione** e **disfacimento** guidati da un unico progresso ciascuno: il cuore sale dalla polvere (caricamento),
  polmoni e cervello germogliano dalla trachea e dal tronco encefalico; il disfacimento parte dall'alto e cola a filamenti;
- **vita**: battito (ventricoli dopo l'onda R, atri prima) sincronizzato con l'ECG disegnato sullo sfondo (66 bpm),
  respiro a 12 atti al minuto, attività luminosa che scorre sulla corteccia;
- **linea di scansione** orizzontale: segue il puntatore sopra l'organo, altrimenti va su e giù da sola; il pulsante la fa
  passare dal basso all'alto.

### Monitor «sezione dal vivo» (`js/monitor.js`)

Canvas 2D. I punti dell'organo sono ordinati per altezza al caricamento; a ogni aggiornamento (circa 30 al secondo) si prende
con ricerca binaria la fascia sottile all'altezza della scansione, si disegnano i punti visti dall'alto (piano trasversale)
ruotati come l'organo, e si somma un alone sfocato. Il nome della parte viene da una mappa per fasce di altezza (e lato).
Il pulsante pausa ferma battito, respiro, scansione automatica, traccia e pennello automatico.

### Prestazioni

DPR massimo 2 (1,5 su mobile), 110.000 punti su desktop e 45.000 su mobile, qualità adattiva (meno punti e meno pixel se i
fotogrammi restano lenti), un solo ciclo `gsap.ticker`, niente rendering quando la scena è uscita dallo schermo, organi non
in vista spenti. Gli altri due organi si scaricano dopo il cuore, in sequenza.

## Scroll e UI

- `#organi` contiene la scena (`#stage`, pinned con ScrollTrigger) e tre binari da 260vh (`#cuore`, `#polmoni`, `#cervello`),
  ognuno con il suo trigger in scrub che fa girare l'organo.
- Tra un binario e l'altro: l'organo si sgretola, il successivo germoglia (il cervello comincia mentre i polmoni stanno ancora
  colando, così il passaggio non lascia lo schermo vuoto), il fondo sfuma al nuovo colore, la traccia passa da
  ECG a respiro a onde cerebrali. La cornice (SVG, `js/cornice.js`) chiude la tacca a scalini e la riapre sul lato della nuova
  scena; titolo per righe in maschera, etichette, pulsante e numero si ricompongono; il monitor si chiude e riapre sull'altro lato.
- Touch: tocca e trascina per il pennello; a riposo pennello automatico lento. Il monitor segue la linea di scansione.
- `prefers-reduced-motion`: niente disfacimenti né smooth scroll, cambi diretti, animazioni in pausa (riavviabili dal pulsante).
- `?nowebgl` / senza WebGL: `data-no-webgl` su `<body>`, immagini statiche degli organi (catture del 3D,
  `media/still-*.webp`, modalità `?capture=n`) ritagliate dalla stessa cornice, monitor nascosto.

### Il loader diventa la UI

| Elemento del loader | Elemento della UI |
|---|---|
| Contatore 0→100 (byte reali del cuore + font) in basso a destra | Numero della scena: a 100 entra «.000» e diventa «100.000» |
| Etichetta «caricamento del modello» | Didascalia «battiti al giorno, circa» (scorre via e rientra) |
| Granelli che arrivano in streaming e salgono dalla polvere | Il cuore stesso (stessa nuvola, stesso canvas) |
| Fronte di costruzione | Linea di scansione che resta e continua a scorrere |
| Monitor in «calibrazione N%» sui punti già arrivati | Monitor «sezione dal vivo» con il nome della parte |
| Card a tinta piena senza tacche | Cornice che apre la tacca a scalini per titolo e pulsante |
| Logo con punto che pulsa | Logo della nav; le voci escono da sotto la riga |
| «Salta l'apertura» | Salta al 100% appena i dati ci sono |

## Verifiche

- `NODE_PATH=$(npm root -g) node scripts/test-sites.mjs --only=sonda` → PASS.
- Screenshot desktop 1440×900 e mobile 390×844, pellicola dell'apertura, primi piani col pennello e monitor, passaggi,
  fallback `?nowebgl`, movimento ridotto.
- Non è in `sites.json` (il test non lo richiede): da aggiungere al momento della pubblicazione con `collection: "vol-03"`,
  `sector: "health"`, colori `bg #f1dcd2`, `fg #1c1720`, `accent #a3343b`.

## Limiti noti

- In questo container WebGL gira su GPU software: la fluidità reale non è misurata.
- Le forme restano stilizzate: il cuore ha ventricoli, auricole, solchi e coronarie credibili ma non è un modello anatomico
  misurato; le circonvoluzioni sono un motivo di Turing guidato da due solchi principali, non la mappa vera dei giri.
- Il motivo di Turing dipende dal seme (`SH_SEED`, predefinito 42): rigenerando con altri parametri (`SH_WL`, `SH_R`, `SH_T`,
  `SH_QV`, `SH_QF`) cambia il disegno dei giri; `SH_PGM=file.pgm` scrive l'immagine del campo per controllarlo.
- Il generatore rigenera anche i polmoni se non si indica l'organo: `node tools/genera-organi.mjs 110000 cuore,cervello` per
  lasciarli come sono (il campionatore nuovo li disporrebbe in modo leggermente diverso).
- I nomi delle parti nel monitor vengono da fasce di altezza: indicativi, non anatomicamente esatti in ogni punto.
