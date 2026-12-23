# MANTECA, gelateria artigianale

> Sito della **Flat Depth Collection Vol. 03** (`docs/COLLECTION-VOL3.md`): brand di fantasia, niente video,
> profondità simulata con foto scontornate. Valgono anche `docs/PROMPT-BASE.md` e `docs/BRIEF.md`.

## Prompt del progetto

Prompt del committente, testuale:

```
https://pub-1e5b4001b36b47e28e6a2fb775966a79.r2.dev/previews/coldfront.mp4 RIfacciamo anche questo per le gelaterie
```

e, nel messaggio successivo:

```
bastano le prime 3 sezioni, , poi capiamo se fare il sito intero
poi anche la gelateria
```

Indicazioni operative della prima versione, in sintesi (superate dalla seconda):
- alternativa **originale** al riferimento: niente nome, testi o grafica del sito di riferimento;
- al posto del cono americano e delle "previsioni del tempo", il gelato italiano in coppetta mantecato con la
  spatola e il **calendario della stagione**: sei gusti, sei mesi;
- solo le prime tre sezioni (loader, apertura, gusti); il resto si decide dopo;
- nessun prezzo inventato e nessun finto ordine.

### Prompt della seconda versione (23/12/2026)

Testuale, la parte che riguarda questo sito:

```
tuffo , pila e manteca dobbiamo modificarli
Manteca: Devi migliorare le transizioni e poi devi fare una home di presentazione, cioè una hero che spacca. Poi, scorrendo, ci sono tutti i gusti e per ogni gusto si apre la singola pagina.
Devi entrare nell'ottica che vendiamo siti wow che sono riconoscibili subito. Non possiamo scrivere frasi a cazzo. "il gelato si fa girando" no
Però c'è sempre una hero fatta bene, dove gli elementi magari fluttuano e c'è una frase che ti fa capire di che stiamo parlando.
```

## Dati del progetto

- **Brand**: Manteca, di fantasia, sempre accompagnato dal descrittore «Gelateria artigianale».
- **Settore**: `food` (gelateria). Nessun sito ufficiale (concept).
- **Materiali**: 6 coni, 12 ingredienti e 6 foto ravvicinate del gelato (`media/macro-*.webp`), generati con Higgsfield.
- **Niente di inventato**: nessun prezzo, indirizzo, orario, premio o anno. Allergeni ricavati solo dagli ingredienti scritti,
  con nota «esempio dimostrativo». La prenotazione è dimostrativa e lo dice; non parte nessun dato.
- **Musica**: assente. **CTA**: «Scopri i gusti», «Scopri la fragola» (uno per gusto), «Vieni a trovarci».
- Il titolo non dice «un gusto nuovo ogni mese» perché i gusti sono sei: «Gelato artigianale con ingredienti di stagione».

## Storyboard

**Home (`index.html`)**

| Scena | Cosa succede |
|---|---|
| Apertura | I sei coni salgono e si aprono a ventaglio, piantati nel gelato alla fragola; 12 ingredienti esplodono dal centro e restano sospesi dietro ai coni; parola MANTECA dietro. Passando sopra un cono si alza; il clic apre la sua pagina. |
| Onda | Allo scroll il gelato monta dal basso, inghiotte ventaglio e parola e copre lo schermo. |
| I sei gusti | Per ogni gusto: colore, parola, cono, ingredienti, frase e pulsante. Cambio: il cono viene lanciato via ruotando, gli ingredienti sono risucchiati, il gelato del gusto nuovo copre tutto, poi cola via verso l'alto a gocce e scopre il colore nuovo; il cono nuovo cade e rimbalza. Tutto dipende dallo scroll, quindi è reversibile. |
| Tutti i gusti | Vetrina di sei vaschette con il cono che spunta. |
| Come lo facciamo | Mantecatore visto dall'alto: cadono le fragole, la miscela liquida gira e diventa gelato. Quattro passi. |
| Cono, coppetta, vaschetta | Tre composizioni con le stesse foto. |
| Vieni a trovarci | Scelta del gusto: cono e gelato cambiano. Dichiarata dimostrativa. |

**Pagine dei gusti (`gusti/<id>/index.html`)**: gelato a tutto schermo con cono gigante; il gelato cola via, il cono va al centro e
i suoi ingredienti escono con i richiami («Com'è fatto»); un gesto diverso per gusto; sapore, scheda, allergeni, due abbinamenti,
gusto precedente e successivo.

| Gusto | Gesto |
|---|---|
| Fragola | la lama passa e la fragola si apre in due |
| Albicocca | lo sciroppo scende e riempie il cuore del frutto |
| Menta | le foglie cadono ondeggiando nel latte |
| Fico | il fico si apre come un libro |
| Nocciola | la nocciola rotola e lascia la granella |
| Fondente | il blocco si spezza e si scioglie nella pozza |

**Passaggio tra le pagine**: il cono cliccato si stacca e vola nella posa della nuova pagina mentre il gelato sale e copre lo schermo;
sotto si scambia l'HTML. Indietro fa il percorso inverso e riporta al punto di scroll.

## Tecnica

- `gusti.js`: tutti i testi e i dati. `tools/genera.mjs` scrive home e sei pagine: **dopo ogni modifica ai testi**
  `node sites/manteca/tools/genera.mjs`. Non modificare a mano gli HTML. `tools/` non è pubblicata (`netlify.toml`).
- `onda.js`: gelato in WebGL2 senza librerie. Un piano a tutto schermo con sagoma a distanza (gobbe sopra, gocce sotto), labbro
  con luce e ombra portata. Senza WebGL2: due div con `clip-path`. DPR max 1,5 (1,25 su telefono).
- `vasca.js`: mantecatore (la stessa foto, da sfumata e attorcigliata a nitida).
- `home.js`, `gusto.js`: le due regie. `main.js`: avvio, History API, volo del cono. `util.js`: misure e pose condivise.
- Ogni pagina è HTML vero, raggiungibile e ricaricabile da sola; se il caricamento interno fallisce si naviga normalmente.
- Movimento ridotto: niente galleggiamento, rotazioni o voli; passaggi immediati.

## Checklist

- [x] Prova dei tre secondi: nome, attività, prodotto e ingredienti nella prima schermata, desktop e mobile.
- [x] Ingredienti mai davanti alle palline nell'apertura; nessun testo coperto.
- [x] Sei pagine: accesso diretto desktop e mobile; ricarica, Indietro, Avanti, gusto successivo, «Tutti i gusti» (provati su menta e fico).
- [x] `scripts/test-sites.mjs --only=manteca`: PASS, console pulita, nessun 404.
- [x] Movimento ridotto e assenza di WebGL provati con screenshot.
- [x] `media/thumb.jpg` rifatta dalla nuova apertura.

## Autovalutazione

Impatto 9, originalità 9, chiarezza 9,5, animazioni 9, qualità immagini 9, mobile 8,5, storytelling 9, prestazioni non giudicabili qui.

Non verificato: `scripts/perf.mjs` (non ha finito entro 100 s sulla macchina condivisa), fluidità su hardware reale e su telefoni veri (qui la GPU è software), Safari e Firefox, lettore di schermo.
Limiti: la coppetta è una foto di gelato su un bicchiere disegnato in SVG; lo sciroppo dell'albicocca è disegnato, non fotografico;
acqua, zucchero, latte e limone compaiono solo come testo perché non c'è una loro foto.
